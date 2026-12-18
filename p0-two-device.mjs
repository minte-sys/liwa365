// Liwa365 v0.7 P0 two-phone test against the REAL database code (supabase/schema.sql) on a LOCAL PostgreSQL 16,
// through tests/pg-rest-shim.mjs (a small stand-in for Supabase's REST API; every request runs as `anon`).
// Phone A scans a product QR and reserves one item; phone B (another browser profile) opens the organiser view
// with the PIN and sees it; A cancels; B sees the change. It does NOT touch the real Supabase project.
// Needs: PostgreSQL 16 running locally (see docs/testing.md), psql on PATH.  Run:  node tests/p0-two-device.mjs
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { launch, reporter, assert } from './cdp.mjs';
import { startShim } from './pg-rest-shim.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PG = { host: process.env.PGHOST || '/tmp/pg', port: +(process.env.PGPORT || 5544), user: process.env.PGUSER || 'postgres' }, DB = 'liwa_p0_two_device';
const PIN = 'test-only-pin-' + Math.random().toString(36).slice(2, 10); // throwaway, never a real PIN
const sql = (q, db = DB) => execFileSync('psql', ['-h', PG.host, '-p', String(PG.port), '-U', PG.user, '-d', db, '-v', 'ON_ERROR_STOP=1', '-qAt', '-c', q], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const sqlFile = f => execFileSync('psql', ['-h', PG.host, '-p', String(PG.port), '-U', PG.user, '-d', DB, '-v', 'ON_ERROR_STOP=1', '-q', '-f', f], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
// Fresh database: real schema + the example seed (clearly labelled placeholder producer).
sql(`drop database if exists ${DB}`, 'postgres'); sql(`create database ${DB}`, 'postgres');
try { sql(`create role anon nologin`, 'postgres'); } catch (e) { /* exists */ } try { sql(`create role authenticated nologin`, 'postgres'); } catch (e) { /* exists */ }
sqlFile(resolve(ROOT, 'supabase/schema.sql')); sqlFile(resolve(ROOT, 'supabase/seed-pilot.example.sql'));
sql(`select set_organiser_pin('${PIN}')`);

const PORT = 8793, SITE = `http://127.0.0.1:${PORT}/index.html`;
const server = await startShim({ root: ROOT, port: PORT, db: DB, pg: PG });
const A = await launch({ port: 9371 }), B = await launch({ port: 9372 }); // two separate browser profiles = two phones
const R = reporter('Liwa365 · P0 two phones, shared database (local PostgreSQL)');
for (const p of [A, B]) await p.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
const t = (p, sel) => p.evaluate(`return document.querySelector(${JSON.stringify(sel)})?.textContent || ''`);
const click = async (p, sel) => { await p.evaluate(`document.querySelector(${JSON.stringify(sel)}).click()`); await p.sleep(500); };
const dbRes = () => sql(`select coalesce(json_agg(json_build_object('id', r.id, 'status', r.status, 'run', r.run_id, 'items', (select json_object_agg(product_id, qty) from reservation_items i where i.reservation_id = r.id))), '[]') from reservations r`);
let code = '';

try {
  await R.t('Phone A (fresh, signed out) scans the Pilot product QR and lands on that product in English', async () => {
    await A.goto(SITE + '?src=qr&mode=pilot&lang=en#product=p1-honey-250g'); await A.sleep(800);
    const x = await A.evaluate(`return [window.__lw.mode, window.__lw.api.shared, document.querySelector('#product h2')?.textContent, document.getElementById('modebar').textContent]`);
    assert(x[0] === 'pilot' && x[1] === true && x[2] === 'Sidr honey, 250 g' && /shared database/.test(x[3]), JSON.stringify(x));
    assert(/Pickup place\s*Pickup point agreed with producer/.test(await t(A, '#prodSum')) && /Total\s*AED 90/.test(await t(A, '#prodSum')), await t(A, '#prodSum'));
  });
  await R.t('The QR visit is counted as an aggregate per producer (no personal data)', async () => {
    assert(sql(`select coalesce(sum(n), 0) from visit_counts where producer_id = 'producer-1' and source = 'qr'`) === '1', sql(`select coalesce(json_agg(v), '[]') from visit_counts v`));
  });
  await R.t('Phone A reserves one item: the database holds exactly that item; the reference matches', async () => {
    await click(A, '#btnProdReserve'); await A.sleep(800);
    code = await t(A, '#prodDone .code');
    const rows = JSON.parse(dbRes());
    assert(rows.length === 1 && rows[0].id.slice(0, 8).toUpperCase() === code && rows[0].status === 'submitted' && rows[0].run === 'run-auh-1' && JSON.stringify(rows[0].items) === '{"p1-honey-250g":1}', JSON.stringify(rows) + ' ' + code);
  });
  await R.t('Phone B (another profile) sees the new reservation in the public run progress, without costs', async () => {
    await B.goto(SITE + '?mode=pilot&lang=en'); await B.sleep(800);
    const x = await B.evaluate(`return [window.__lw.db.reservations.length, window.__lw.db.reservations[0]?.status, JSON.stringify(window.__lw.db.reservations[0]?.items), window.__lw.db.products.find(p=>p.id==='p1-honey-250g').unitCost]`);
    assert(x[0] === 1 && x[1] === 'submitted' && x[2] === '{}' && x[3] == null, JSON.stringify(x));
  });
  await R.t('Phone B organiser view (PIN) shows the order and the item in the packing list', async () => {
    await click(B, '#n-producer');
    await B.evaluate(`document.getElementById('unlockPin').value=${JSON.stringify(PIN)}`); await click(B, '#btnUnlock'); await B.sleep(800);
    await click(B, '#pt-ops');
    const x = await B.evaluate(`return [window.__lw.db.private, window.__lw.analyse('run-auh-1').orders, document.getElementById('packing').textContent]`);
    assert(x[0] === true && x[1] === 1 && /Sidr honey, 250 g/.test(x[2]), JSON.stringify(x).slice(0, 400));
  });
  await R.t('Phone A finds the reference in My Box and cancels; the database and phone B show the change', async () => {
    await click(A, '#prodDone [data-sub="mine"]');
    assert((await t(A, '#mineList')).includes(code), await t(A, '#mineList'));
    await click(A, '#mineList [data-cancel]'); await A.sleep(200); await click(A, '#mineList [data-cancel-yes]'); await A.sleep(800);
    assert(JSON.parse(dbRes())[0].status === 'cancelled', dbRes());
    await B.evaluate(`await window.__lw.reload()`); await B.sleep(500);
    const x = await B.evaluate(`return [window.__lw.db.reservations[0].status, window.__lw.analyse('run-auh-1').orders]`);
    assert(x[0] === 'cancelled' && x[1] === 0, JSON.stringify(x));
  });
  await R.t('Another phone cannot cancel A\'s reservation (no secret key), and a closed run refuses a new one in the database', async () => {
    const id = JSON.parse(dbRes())[0].id;
    const r = await B.evaluate(`try { return String(await window.__lw.api.cancelReservation(${JSON.stringify(id)}, 'wrong-token-aaaaaaaaaaaaaaaaaaaaaa')); } catch (e) { return 'error: ' + e.message; }`);
    assert(!/^true$/.test(r), r);
    sql(`update runs set status = 'completed' where id = 'run-auh-1'`);
    await A.goto(SITE + '?mode=pilot&lang=en#product=p1-khalas-1kg'); await A.sleep(800);
    assert(!(await A.evaluate(`return !!document.getElementById('btnProdReserve')`)) && /No run is taking reservations right now/.test(await t(A, '#product')), await t(A, '#product'));
    const direct = await A.evaluate(`try { return String(await window.__lw.api.createReservation({ id: crypto.randomUUID(), runId: 'run-auh-1', items: { 'p1-khalas-1kg': 1 }, tok: 'tok-direct-aaaaaaaaaaaaaaaaaaaaaa' })); } catch (e) { return 'error: ' + e.message; }`);
    assert(/^error/.test(direct) && JSON.parse(dbRes()).length === 1, direct);
  });
  await R.t('Same product link in Arabic on phone B', async () => {
    sql(`update runs set status = 'collecting' where id = 'run-auh-1'`);
    await B.goto(SITE + '?src=qr&mode=pilot&lang=ar#product=p1-honey-250g'); await B.sleep(800);
    assert(await B.evaluate(`return [document.documentElement.dir, document.getElementById('btnProdReserve')?.textContent].join()`) === 'rtl,احجز للاستلام', 'not Arabic');
  });
  await R.t('v0.8: A reserves in Telegram\'s browser and copies the private link; B (another browser) opens it, sees it in My Box and can cancel it in the real database', async () => {
    await A.send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Telegram-iOS/11.4' });
    await A.goto('about:blank'); await A.goto(SITE + '?src=qr&mode=pilot&lang=en#product=p1-honey-250g'); await A.sleep(800);
    await A.evaluate(`window.__clip=[]; Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.__clip.push(t); return Promise.resolve();}}, configurable:true});`);
    await click(A, '#btnProdReserve'); await A.sleep(800);
    const code2 = await t(A, '#prodDone .code');
    assert(/Telegram/.test(await t(A, '#prodDone .inapp-note')), await t(A, '#prodDone'));
    assert(!(await A.evaluate(`return !!document.querySelector('#prodDone .tripmaker')`)), 'trip maker shown in pilot');
    await click(A, '#prodDone [data-copykeep]'); const url = await A.evaluate(`return window.__clip[0]`);
    assert(/\?mode=pilot&lang=en#keep=/.test(url), url);
    await B.goto('about:blank'); await B.goto(url); await B.sleep(1000);
    const x = await B.evaluate(`return [location.hash, document.getElementById('mineNote').textContent, document.getElementById('mineList').textContent, !!document.querySelector('#mineList [data-cancel]'), document.querySelector('#mineList .pickup-card')?.textContent || '']`);
    assert(x[0] === '' && /is now in My Box in this browser/.test(x[1]) && x[2].includes(code2) && x[3] && /1 × Sidr honey, 250 g/.test(x[4]), JSON.stringify(x));
    await click(B, '#mineList [data-cancel]'); await B.sleep(200); await click(B, '#mineList [data-cancel-yes]'); await B.sleep(800);
    const row = JSON.parse(dbRes()).find(r => r.id.slice(0, 8).toUpperCase() === code2);
    assert(row && row.status === 'cancelled', dbRes());
    await A.send('Emulation.setUserAgentOverride', { userAgent: '' });
  });
  await R.t('v1.0 organiser numbers: real counts from the database (no invented figures) and a reservations CSV without names or phone numbers', async () => {
    await B.goto('about:blank'); await B.goto(SITE + '?mode=pilot&lang=en'); await B.sleep(800);
    await click(B, '#n-producer');
    if (await B.evaluate(`return !!document.getElementById('unlockPin') && !document.getElementById('unlockPin').closest('[hidden]')`)) { await B.evaluate(`document.getElementById('unlockPin').value=${JSON.stringify(PIN)}`); await click(B, '#btnUnlock'); await B.sleep(800); }
    await click(B, '#pt-ops');
    const n = await B.evaluate(`return window.__lw.pilotNumbers()`), txt = await t(B, '#pilotNumbers');
    const dbN = +sql(`select count(*) from reservations`), dbCancelled = +sql(`select count(*) from reservations where status = 'cancelled'`), dbQr = +sql(`select coalesce(sum(n), 0) from visit_counts where source = 'qr'`);
    assert(n.reservations === dbN && n.cancelled === dbCancelled && n.qr === dbQr && /Pilot: live counts from the shared database/.test(txt), JSON.stringify([n, dbN, dbCancelled, dbQr, txt.slice(0, 200)]));
    await B.evaluate(`window.__blobs=[]; const o=URL.createObjectURL; URL.createObjectURL=b=>{ window.__blobs.push(b); return o.call(URL,b); };`);
    await click(B, '#btnResCsv');
    const csv = await B.evaluate(`return await window.__blobs[0].text()`), lines = csv.trim().split(/\r?\n/);
    assert(/^reference,run,city,run_date,reservation_status,run_status,created_at,items,total_aed_on_pickup/.test(lines[0]) && lines.length === dbN + 1 && /Sidr honey, 250 g/.test(csv) && !/name|phone/i.test(lines[0]), csv);
  });
  await R.t('v1.0 offline: the phone keeps showing the last loaded runs with a dated notice; reserving still needs internet', async () => {
    await A.goto('about:blank'); await A.goto(SITE + '?mode=pilot&lang=en'); await A.sleep(800);
    const runs = await A.evaluate(`return window.__lw.db.runs.length`);
    await A.offline(true); await A.evaluate(`await window.__lw.reload()`); await A.sleep(300);
    const x = await A.evaluate(`return [document.getElementById('errBanner').hidden, document.getElementById('errBanner').textContent, window.__lw.db.runs.length, window.__lw.db.products.some(p=>p.unitCost!=null)]`);
    await A.offline(false); await A.sleep(300);
    assert(x[0] === false && /No connection to the shared database\. Showing what this phone last loaded \(.+, UAE time\)\. Reserving, cancelling and reconfirming need internet\./.test(x[1]) && x[2] === runs && runs > 0 && !x[3], JSON.stringify(x));
  });
  await R.t('No uncaught JavaScript errors on either phone', async () => { assert(A.errors.length === 0 && B.errors.length === 0, A.errors.concat(B.errors).join(' | ')); });
} finally {
  const out = R.print(); await A.close(); await B.close(); server.close(); sql(`drop database if exists ${DB}`, 'postgres'); process.exitCode = out.failed ? 1 : 0;
}
