// Minimal Chrome DevTools Protocol helper for the browser acceptance tests.
// No npm packages needed: uses Node 22's built-in WebSocket and fetch.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function launch({ chrome = process.env.CHROME || 'google-chrome', port = 9333 } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'cdp-'));
  const proc = spawn(chrome, ['--headless=new', '--no-sandbox', '--disable-gpu', `--remote-debugging-port=${port}`,
    `--user-data-dir=${dir}`, '--window-size=420,900', 'about:blank'], { stdio: 'ignore' });
  let targets;
  for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.some(t => t.type === 'page')) break; } catch (e) {} await sleep(200); }
  const page = targets.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map(); const listeners = [];
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); }
    else listeners.forEach(l => l(m));
  };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  const errors = [];
  listeners.push(m => {
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/open-meteo|ERR_|net::|Failed to load resource/.test(m.params.entry.text + (m.params.entry.url || ''))) errors.push(m.params.entry.text);
  });
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable'); await send('DOM.enable'); await send('Network.enable');

  async function evaluate(expr) {
    const r = await send('Runtime.evaluate', { expression: `(async()=>{ ${expr} })()`, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error('eval: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  }
  async function goto(url) {
    const loaded = new Promise(res => { const l = m => { if (m.method === 'Page.loadEventFired') { listeners.splice(listeners.indexOf(l), 1); res(); } }; listeners.push(l); });
    await send('Page.navigate', { url }); await loaded; await sleep(400);
  }
  async function reload() {
    const loaded = new Promise(res => { const l = m => { if (m.method === 'Page.loadEventFired') { listeners.splice(listeners.indexOf(l), 1); res(); } }; listeners.push(l); });
    await send('Page.reload', { ignoreCache: false }); await loaded; await sleep(500);
  }
  async function setFile(selector, path) {
    const { root } = await send('DOM.getDocument', { depth: -1 });
    const { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector });
    if (!nodeId) throw new Error('no node for ' + selector);
    await send('DOM.setFileInputFiles', { nodeId, files: [path] });
  }
  async function offline(on) {
    await send('Network.emulateNetworkConditions', { offline: on, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  }
  async function close() { try { ws.close(); } catch (e) {} proc.kill('SIGKILL'); }
  return { send, evaluate, goto, reload, setFile, offline, close, errors, sleep };
}

export function reporter(name) {
  const results = [];
  return {
    async t(title, fn) {
      if (process.env.VERBOSE) console.error('… ' + title); try { const note = await fn(); results.push({ title, status: 'PASS', note: note || '' }); }
      catch (e) { results.push({ title, status: 'FAIL', note: e.message }); }
    },
    skip(title, why) { results.push({ title, status: 'NOT RUN', note: why }); },
    print() {
      console.log(`\n${name}`);
      for (const r of results) console.log(`${r.status.padEnd(7)} ${r.title}${r.note ? '  — ' + r.note : ''}`);
      const p = results.filter(r => r.status === 'PASS').length, f = results.filter(r => r.status === 'FAIL').length;
      console.log(`\n${p} passed, ${f} failed, ${results.length - p - f} not run`);
      return { results, failed: f };
    }
  };
}
export function assert(cond, msg) { if (!cond) throw new Error(msg || 'assertion failed'); }
