// Liwa365 v1.0.2 Arabic localisation tests (real headless Chrome).
// Sweeps every visitor screen and every producer-console tab, in every run state (collecting -> completed / cancelled),
// in Demo and in Pilot (setup) mode, with Arabic chosen, and fails on any visible English word that is not on the
// small allowlist below (brand names, technical names and file names that stay in Latin letters on purpose).
// Also checks right-to-left layout, that switching language keeps the visitor's place, and the calendar files.
// Run from the repo root:  node tests/v11-l10n-acceptance.mjs
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { launch, reporter, assert } from './cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8783, SITE = `http://127.0.0.1:${PORT}/index.html`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', ROOT], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await launch({ port: 9353 });
const R = reporter('Liwa365 · v1.0.2: Arabic localisation sweep, RTL, language switch keeps state, Stay connected');
const ev = s => b.evaluate(s);

/** Allowed Latin words in Arabic mode. Everything else that is visible and English is a failure. */
const ALLOW = 'Liwa365|WhatsApp|Safari|Chrome|Supabase|GitHub|MIT|SMS|QR|CSV|A6|PIN|SVG|PDF|iPhone|Android|iOS|Telegram|Instagram|Google|Apple|Web|Speech|README|md|docs|supabase-setup|ics|OK';
const LEFT = `
  const ok = /^(${ALLOW})$/i;
  const vis = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { if (e.hidden || getComputedStyle(e).display === 'none') return false; } return true; };
  const clean = s => s.replace(/[\\u2066-\\u2069]/g, '').replace(/\\b(?:https?:\\/\\/)?[\\w-]+(?:\\.[\\w-]+)+(?::\\d+)?(?:\\/[\\w#?=&~.\\/-]*)?/g, ' ').replace(/\\b[0-9A-F]{8}\\b/g, ' ');
  const out = new Set(); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const p = n.parentElement; if (!p || p.closest('script,style,.code,[data-noi18n],#askPanel,input,textarea') || !vis(p)) continue;
    const words = (clean(n.nodeValue).match(/[A-Za-z][A-Za-z0-9.\\/-]+/g) || []).map(x => x.replace(/[.\\/-]+$/, '')).filter(x => x.length > 1 && !ok.test(x)); if (words.length) out.add(n.nodeValue.trim().replace(/\\s+/g, ' ').slice(0, 400)); }
  document.querySelectorAll('[aria-label],[placeholder],[title]').forEach(el => { if (el.closest('[data-noi18n],#askPanel') || !vis(el)) return; for (const a of ['aria-label','placeholder','title']) { const v = el.getAttribute(a); if (!v) continue; const words = (clean(v).match(/[A-Za-z][A-Za-z0-9.\\/-]+/g) || []).map(x => x.replace(/[.\\/-]+$/, '')).filter(x => x.length > 1 && !ok.test(x)); if (words.length && !/[\\u0600-\\u06FF]/.test(v)) out.add('@' + a + ': ' + v.slice(0, 80)); } });
  return [...out];`;
const found = new Map();
const grab = async where => { for (const t of await ev(LEFT)) if (!found.has(t)) found.set(t, where); };
const reset = () => found.clear();
const all = new Set();
const report = () => { for (const t of found.keys()) all.add(t); if (process.env.L10N_DUMP) writeFileSync(process.env.L10N_DUMP, JSON.stringify([...all], null, 1)); return [...found].slice(0, 25).map(([t, w]) => `${w}: "${t}"`).join('\n'); };
async function fresh(url) { await b.goto(SITE); await ev(`localStorage.clear(); sessionStorage.clear()`); await b.goto('about:blank'); await b.goto(url); await b.sleep(700); }
async function sweep(tag) {
  for (const go of [`window.__lw.sub('discover')`, `window.__lw.sub('runs')`, `window.__lw.openRun('demo-dxb')`, `window.__lw.openRun('demo-auh')`, `window.__lw.openProduct('demo-khalas')`, `window.__lw.openProduct('demo-honey')`, `window.__lw.sub('mine')`, `window.__lw.sub('pledge')`, `window.__lw.sub('wish')`, `window.__lw.openProducer('demo-apiary-c')`]) {
    await ev(go); await b.sleep(220); await ev(`document.querySelectorAll('details').forEach(d => d.open = true)`); await grab(`${tag} ${go.slice(12, 42)}`);
  }
  await ev(`document.getElementById('n-producer').click()`); await b.sleep(350);
  const runs = await ev(`const s = document.querySelector('#v-producer select'); return s ? [...s.options].map(o => o.value) : []`);
  for (const r of runs) {
    await ev(`const s = document.querySelector('#v-producer select'); s.value = ${JSON.stringify(r)}; s.dispatchEvent(new Event('change', { bubbles: true }))`); await b.sleep(220);
    for (const tab of ['overview', 'intel', 'finance', 'ops', 'harvest']) { await ev(`document.querySelector('[data-ptab="${tab}"]')?.click()`); await b.sleep(160); await ev(`document.querySelectorAll('#v-producer details').forEach(d => d.open = true)`); await grab(`${tag} producer ${r} ${tab}`); }
  }
  await ev(`document.getElementById('n-about').click()`); await b.sleep(200); await grab(`${tag} about`);
  await ev(`document.getElementById('n-visitor').click()`); await b.sleep(200);
}
const setState = st => ev(`const k = 'liwa365_demo_v2'; const db = JSON.parse(localStorage.getItem(k)); for (const r of db.runs) { r.status = ${JSON.stringify(st)};
  if (['reconfirmation','approved','scheduled'].includes(${JSON.stringify(st)})) { Object.assign(r, { costPerKm: 0, otherFixed: 0, oneWayKm: 1, detourKm: 0 }); // so the app keeps the run in this stage
    db.reservations.filter(x => x.runId === r.id && x.status !== 'cancelled').forEach((x, i) => { if (${JSON.stringify(st)} !== 'reconfirmation' || i % 2 === 0) x.status = 'reconfirmed'; }); } }
  localStorage.setItem(k, JSON.stringify(db)); await window.__lw.reload(); await new Promise(f => setTimeout(f, 300)); return window.__lw.db.runs.filter(r => r.status === ${JSON.stringify(st)}).length`);

try {
  await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });

  await R.t('Arabic opens right-to-left with Arabic headings, and no page is wider than the phone screen', async () => {
    await fresh(SITE + '?mode=demo');
    const x = await ev(`return [document.documentElement.dir, document.documentElement.lang, document.querySelector('#p-discover h1').textContent, document.documentElement.scrollWidth <= innerWidth + 1]`);
    assert(x[0] === 'rtl' && x[1] === 'ar' && /[\u0600-\u06FF]/.test(x[2]) && x[3], JSON.stringify(x));
  });

  await R.t('Collecting run (demo): every visitor screen, the receipt, My Box and all 5 producer tabs show no English outside the allowlist', async () => {
    await ev(`window.__lw.openProduct('demo-khalas')`); await b.sleep(300);
    await ev(`document.querySelector('input[name=prodRun][value="demo-dxb"]').click()`); await b.sleep(150);
    await ev(`document.getElementById('btnProdReserve').click()`); await b.sleep(600); await grab('collecting receipt');
    await sweep('collecting');
    assert(found.size === 0, report());
  });

  for (const st of ['producer_review', 'reconfirmation', 'approved', 'scheduled', 'completed', 'cancelled']) {
    await R.t(`Run state "${st}": visitor and producer screens show no English outside the allowlist`, async () => {
      reset(); const held = await setState(st); await b.sleep(300);
      assert(held >= 1, `no run stayed in state ${st}, so this state was not really checked`);
      await sweep(st);
      assert(found.size === 0, report());
    });
  }

  await R.t('Pilot mode without a database (setup steps, empty states): no English outside the allowlist', async () => {
    reset(); await ev(`await window.__lw.setMode('pilot')`); await b.sleep(400); await sweep('pilot');
    assert(found.size === 0, report());
  });

  await R.t('Switching Arabic -> English -> Arabic keeps the screen, the chosen city, the open run and My Box (no reload)', async () => {
    await fresh(SITE + '?mode=demo');
    await ev(`document.querySelector('.hero [data-city="Dubai"]').click()`); await b.sleep(250);
    await ev(`window.__lw.openProduct('demo-khalas')`); await b.sleep(300);
    await ev(`document.querySelector('input[name=prodRun][value="demo-dxb"]').click()`); await b.sleep(150);
    await ev(`document.getElementById('btnProdReserve').click()`); await b.sleep(600);
    await ev(`window.__lw.openRun('demo-dxb')`); await b.sleep(300);
    await ev(`window.__marker = 42`);
    const before = await ev(`return [location.hash, document.querySelector('.panel:not([hidden]), section:not([hidden]) [id^="p-"]')?.id || '', localStorage.getItem('liwa365_city') || '', document.querySelectorAll('#p-mine [data-ref], #p-mine .ref').length, document.getElementById('p-run')?.hidden]`);
    await ev(`window.LiwaLang.set('en')`); await b.sleep(350);
    const mid = await ev(`return [document.documentElement.dir, location.hash, window.__marker, document.getElementById('p-run')?.hidden, /[\u0600-\u06FF]/.test(document.querySelector('#p-run')?.textContent || '')]`);
    await ev(`window.LiwaLang.set('ar')`); await b.sleep(350);
    const after = await ev(`return [location.hash, document.querySelector('.panel:not([hidden]), section:not([hidden]) [id^="p-"]')?.id || '', localStorage.getItem('liwa365_city') || '', document.querySelectorAll('#p-mine [data-ref], #p-mine .ref').length, document.getElementById('p-run')?.hidden, window.__marker, document.documentElement.dir]`);
    assert(mid[0] === 'ltr' && mid[2] === 42 && mid[3] === before[4], 'English: ' + JSON.stringify(mid));
    assert(JSON.stringify(after.slice(0, 5)) === JSON.stringify(before) && after[5] === 42 && after[6] === 'rtl', JSON.stringify({ before, after }));
  });

  await R.t('English mode is unaffected: the English headline and English run status stay English', async () => {
    await fresh(SITE + '?lang=en&mode=demo');
    const x = await ev(`return [document.documentElement.dir, document.querySelector('#p-discover h1').textContent]`);
    assert(x[0] === 'ltr' && x[1] === 'Tasted it in Liwa? Pick it up in your city.', JSON.stringify(x));
  });

  // ---- P2 Stay connected (v1.0.2) ----
  const reserveDxb = async () => {
    await ev(`window.__lw.openProduct('demo-khalas')`); await b.sleep(300);
    await ev(`document.querySelector('input[name=prodRun][value="demo-dxb"]').click()`); await b.sleep(150);
    await ev(`document.getElementById('btnProdReserve').click()`); await b.sleep(600);
  };
  // Dubai is at 79% after one box; the app only lets a run move past producer review once it covers its target,
  // so the My Box tests first add the Sidr honey suggested by the Trip Receipt (79% -> 100%).
  const addHoney = async () => { await ev(`document.querySelector('#prodDone [data-tmadd]').click()`); await b.sleep(500); };
  const catchFile = () => ev(`window.__files = []; URL.createObjectURL = blob => { window.__files.push(blob); return 'data:,'; }; return 1`);
  const lastFile = () => ev(`const f = window.__files[window.__files.length - 1]; return f ? await f.text() : ''`);
  const setRun = (st, mineStatus) => ev(`const k = 'liwa365_demo_v2'; const db = JSON.parse(localStorage.getItem(k)); const r = db.runs.find(x => x.id === 'demo-dxb'); r.status = ${JSON.stringify(st)}; if (${JSON.stringify(st)} === 'scheduled') Object.assign(r, { costPerKm: 0, otherFixed: 0, oneWayKm: 1, detourKm: 0 }); // reconfirmed orders must cover the trip, or the app moves the run back
    const ids = JSON.parse(localStorage.getItem('liwa365_mine_demo') || '[]').map(m => m.id); db.reservations.filter(x => ids.includes(x.id) || (${JSON.stringify(mineStatus)} === 'reconfirmed' && x.runId === 'demo-dxb' && x.status !== 'cancelled')).forEach(x => x.status = ${JSON.stringify(mineStatus)});
    localStorage.setItem(k, JSON.stringify(db)); await window.__lw.reload(); await new Promise(r => setTimeout(r, 300)); window.__lw.sub('mine'); await new Promise(r => setTimeout(r, 300)); return ids.length`);

  await R.t('Receipt: one calendar button "Remind me to check this run" (not a pickup), and an honest "no messages, tentative" note', async () => {
    await fresh(SITE + '?lang=en&mode=demo'); await reserveDxb();
    const t = await ev(`return document.getElementById('prodDone').textContent`);
    assert(/Remind me to check this run/.test(t) && /tentative until the producer approves it/.test(t) && /sends no messages/.test(t) && !/Add tentative calendar entry/.test(t), t.slice(0, 300));
    await catchFile(); await ev(`document.querySelector('#prodDone [data-cal-check="demo-dxb"]').click()`); await b.sleep(200);
    const ics = await lastFile();
    assert(/BEGIN:VCALENDAR/.test(ics) && /STATUS:TENTATIVE/.test(ics) && /DTSTART:20270127T140000Z/.test(ics) && /#run=demo-dxb/.test(ics) && !/keep=|LOCATION:/.test(ics), ics);
  });

  await R.t('My Box shows one next step per reservation that follows the run: check → reconfirm → pickup', async () => {
    await addHoney();
    const mineKey = await ev(`return Object.keys(localStorage).filter(k => /mine/.test(k)).join(',')`);
    assert(/liwa365_mine/.test(mineKey), 'My Box storage key changed: ' + mineKey);
    await ev(`window.__lw.sub('mine')`); await b.sleep(250);
    let x = await ev(`return [...document.querySelectorAll('#mineList .stay')].map(e => e.dataset.next + '|' + e.querySelectorAll('button').length + '|' + e.textContent)`);
    assert(x.length === 1 && /^check\|1\|Next: orders close on Wed, 27 Jan 2027/.test(x[0]), JSON.stringify(x));
    assert(await setRun('reconfirmation', 'submitted') === 1);
    x = await ev(`return [...document.querySelectorAll('#mineList .stay')].map(e => e.dataset.next + '|' + e.querySelectorAll('button').length)`);
    assert(x[0] === 'reconfirm|0' && await ev(`return !!document.querySelector('#mineList [data-reconfirm]')`), JSON.stringify(x));
    // (scheduled but not reconfirmed -> no pickup entry: covered by tests/v102.test.js, the app does not keep such a run scheduled)
    await setRun('scheduled', 'reconfirmed');
    x = await ev(`return [...document.querySelectorAll('#mineList .stay')].map(e => e.dataset.next + '|' + e.textContent)`);
    assert(/^pickup\|Next: collect your box on Sat, 30 Jan 2027 · 18:00\.\s*Add pickup to my calendar$/.test(x[0]), JSON.stringify(x));
    await catchFile(); await ev(`document.querySelector('#mineList [data-cal-pickup]').click()`); await b.sleep(200);
    const ics = await lastFile();
    assert(/STATUS:CONFIRMED/.test(ics) && /DTSTART:20270130T140000Z/.test(ics) && /LOCATION:Al Barsha pickup point \(fictional\)/.test(ics) && /Pay on pickup/.test(ics) && !/keep=|~/.test(ics), ics);
    await setRun('completed', 'reconfirmed');
    assert(await ev(`return document.querySelectorAll('#mineList .stay').length`) === 0, 'completed run still shows a next step');
  });

  await R.t('Stay connected in Arabic: next step sentence and buttons are Arabic, and the pickup file is in Arabic', async () => {
    await fresh(SITE + '?mode=demo'); await reserveDxb(); await addHoney(); await ev(`window.__lw.sub('mine')`); await b.sleep(250);
    let t = await ev(`return document.querySelector('#mineList .stay').textContent`);
    assert(/الخطوة التالية: تُغلق الطلبات/.test(t) && /ذكّرني بمراجعة هذه الرحلة/.test(t) && !/[A-Za-z]{3,}/.test(t.replace(/[\u2066-\u2069]/g, '')), t);
    await setRun('scheduled', 'reconfirmed'); await b.sleep(200);
    t = await ev(`return document.querySelector('#mineList .stay').textContent`);
    assert(/استلم صندوقك/.test(t) && /أضف موعد الاستلام إلى تقويمي/.test(t), t);
    await catchFile(); await ev(`document.querySelector('#mineList [data-cal-pickup]').click()`); await b.sleep(200);
    assert(/SUMMARY:استلام صندوق ليوا · دبي/.test(await lastFile()), await lastFile());
  });


  await R.t('v1.0.3: the shared pilot\'s TEST rows read in Arabic and stay labelled as test data; English mode keeps the English labels; "·" stays between the parts', async () => {
    const seed = `localStorage.setItem('liwa365_pilot_v2', JSON.stringify({ mode: 'pilot', version: 5,
      producers: [{ id: 'test-1', name: 'TEST Producer A (not a real business)', place: 'Liwa (test)', category: 'dates' }],
      products: [{ id: 't1-khalas', producerId: 'test-1', name: 'Khalas dates, 1 kg (test)', price: 45, unitCost: 20, packaging: 3, season: 'now', category: 'dates' },
        { id: 't1-rutab', producerId: 'test-1', name: 'Fresh rutab, 2 kg (test, summer)', price: 60, unitCost: 30, packaging: 3, season: 'summer', category: 'rutab' }],
      runs: [{ id: 'test-run-auh', city: 'Abu Dhabi', pickup: 'TEST pickup point (proposed, not real)', date: '2027-01-16', time: '17:00', oneWayKm: 230, costPerKm: 0.6, otherFixed: 100, handling: 2, safetyPct: 10, noShowPct: 10, status: 'collecting', fulfilment: 'dedicated' }],
      reservations: [], pledges: [] })); return 1`;
    await b.goto(SITE); await ev(`localStorage.clear()`); await ev(seed); await b.goto('about:blank'); await b.goto(SITE + '?mode=pilot'); await b.sleep(900);
    const t = await ev(`return document.getElementById('p-discover').textContent`);
    assert(/منتج تجريبي أ \(ليس نشاطًا حقيقيًا\)/.test(t) && /تمر خلاص، 1 كغ \(تجريبي\)/.test(t) && /نقطة استلام تجريبية \(مقترحة، ليست حقيقية\)/.test(t) && /ليوا \(تجريبي\)/.test(t), t.slice(0, 400));
    assert(!/TEST Producer|Khalas dates, 1 kg|TEST pickup|Liwa \(test\)/.test(t), 'English TEST label left');
    const x = await ev(`const c = document.querySelector('.cutoff'), d = c.querySelector('.cut-date'); return [getComputedStyle(c).display, getComputedStyle(d, '::before').content, getComputedStyle(document.querySelector('.tag.summer .tag-season'), '::before').content]`);
    assert(x[0] === 'block' && x[1] === '" · "' && x[2] === '" · "', JSON.stringify(x));
    await b.goto('about:blank'); await b.goto(SITE + '?mode=pilot&lang=en'); await b.sleep(900);
    assert(/TEST Producer A \(not a real business\)/.test(await ev(`return document.getElementById('p-discover').textContent`)), 'English mode lost the English TEST label');
  });

  await R.t('No uncaught JavaScript errors during the run', async () => { assert(b.errors.length === 0, b.errors.join(' | ')); });
} finally {
  const out = R.print(); await b.close(); server.kill(); process.exitCode = out.failed ? 1 : 0;
}
