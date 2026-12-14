// TEST TOOL ONLY (never deployed). A tiny stand-in for Supabase's REST API (PostgREST) in front of a LOCAL
// PostgreSQL database loaded with supabase/schema.sql, so two headless browsers ("two phones") can use the
// app's real shared-mode code against the real SQL functions and privileges. Every request runs as the
// `anon` role, like the public key on Supabase. Supports only what js/data.js calls:
//   GET /rest/v1/<table>?select=a,b&col=eq.value&order=col     POST /rest/v1/rpc/<function> {named args}
// It also serves the app's files, with a config.js that points at this server.
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json' };
const ident = s => { if (!/^[a-z_][a-z0-9_]*$/i.test(s)) throw new Error('bad identifier ' + s); return '"' + s + '"'; };
const lit = v => v === null || v === undefined ? 'NULL' : "'" + (typeof v === 'object' ? JSON.stringify(v) : String(v)).replace(/'/g, "''") + "'";

export function startShim({ root, port, db, pg = { host: '/tmp/pg', port: 5544, user: 'postgres' } }) {
  const retset = new Map();
  const psql = sql => new Promise(res => execFile('psql', ['-h', pg.host, '-p', String(pg.port), '-U', pg.user, '-d', db, '-qAt', '-v', 'ON_ERROR_STOP=1', '-c', sql],
    { maxBuffer: 1 << 24 }, (err, out, errOut) => res(err ? { error: (/ERROR:\s*(.*)/.exec(errOut) || [, errOut])[1].trim() } : { out: out.trim() })));
  async function isSet(fn) {
    if (!retset.has(fn)) { const r = await psql(`select proretset from pg_proc where proname = ${lit(fn)} limit 1`); retset.set(fn, r.out === 't'); }
    return retset.get(fn);
  }
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const send = (code, body, type = 'application/json') => { res.writeHead(code, { 'Content-Type': type, 'Access-Control-Allow-Origin': '*' }); res.end(body); };
    try {
      if (url.pathname.startsWith('/rest/v1/rpc/')) {
        const fn = url.pathname.slice('/rest/v1/rpc/'.length);
        let body = ''; for await (const c of req) body += c;
        const args = Object.entries(JSON.parse(body || '{}')).map(([k, v]) => `${ident(k)} => ${lit(v)}`).join(', ');
        const q = (await isSet(fn)) ? `select coalesce(json_agg(t), '[]'::json) from ${ident(fn)}(${args}) t` : `select to_json(${ident(fn)}(${args}))`;
        const r = await psql('set role anon; ' + q);
        return r.error ? send(400, JSON.stringify({ message: r.error })) : send(200, r.out || 'null');
      }
      if (url.pathname.startsWith('/rest/v1/')) {
        const table = url.pathname.slice('/rest/v1/'.length);
        const cols = (url.searchParams.get('select') || '*').split(',').map(c => c === '*' ? '*' : ident(c)).join(', ');
        const where = [], order = url.searchParams.get('order');
        for (const [k, v] of url.searchParams) if (k !== 'select' && k !== 'order') { const m = /^eq\.(.*)$/.exec(v); if (!m) throw new Error('only eq filters'); where.push(`${ident(k)} = ${lit(m[1])}`); }
        const q = `select coalesce(json_agg(t), '[]'::json) from (select ${cols} from ${ident(table)}${where.length ? ' where ' + where.join(' and ') : ''}${order ? ' order by ' + ident(order) : ''}) t`;
        const r = await psql('set role anon; ' + q);
        return r.error ? send(400, JSON.stringify({ message: r.error })) : send(200, r.out);
      }
      if (url.pathname === '/config.js') return send(200, `window.LIWA_CONFIG = { SUPABASE_URL: 'http://127.0.0.1:${port}', SUPABASE_ANON_KEY: 'sb_publishable_LOCAL_TEST_ONLY' };`, TYPES['.js']);
      const file = normalize(join(root, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname)));
      if (!file.startsWith(normalize(root))) return send(403, 'no');
      send(200, await readFile(file), TYPES[extname(file)] || 'application/octet-stream');
    } catch (e) { send(e.code === 'ENOENT' ? 404 : 400, JSON.stringify({ message: e.message })); }
  });
  return new Promise(r => server.listen(port, '127.0.0.1', () => r(server)));
}
