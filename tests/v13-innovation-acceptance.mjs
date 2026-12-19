// Liwa365 v1.2 tests (real headless Chrome, demo data): The Missing Piece, Invisible Passenger, Liwa Time Capsule,
// plus "with / without my box" and the What if? simulator.
// Checks that suggestions are verified by the finance engine, are only added on a tap, never show margins and stay
// hidden when the client has no cost data (shared pilot without the organiser PIN); that the journey comparison
// matches the engine and is re-checked when the journey is withdrawn, with no private journey detail for visitors;
// that the Time Capsule stays in this browser only, its calendar file holds no note or reference, and it can be
// deleted; Arabic wording for all of it; no horizontal scroll at 320–1440 px; reduced motion.
// Run from the repo root:  node tests/v13-innovation-acceptance.mjs
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { launch, reporter, assert } from './cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8787, SITE = `http://127.0.0.1:${PORT}/index.html`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', ROOT], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await launch({ port: 9363 });
const R = reporter('Liwa365 · v1.2: The Missing Piece, Invisible Passenger, Liwa Time Capsule, with/without my box, What if?');
const ev = s => b.evaluate(s);
const $t = sel => ev(`return document.querySelector(${JSON.stringify(sel)})?.textContent.replace(/\\s+/g, ' ') || ''`);
const click = async (sel, w = 250) => { await ev(`document.querySelector(${JSON.stringify(sel)}).click()`); await b.sleep(w); };
const size = (w, h = 844) => b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
async function fresh(url) { await b.goto(SITE); await ev(`localStorage.clear(); sessionStorage.clear()`); await b.goto('about:blank'); await b.goto(url); await b.sleep(700); }
const noScroll = () => ev(`return document.documentElement.scrollWidth <= innerWidth + 1`);
const ALLOW = 'Liwa365|WhatsApp|Safari|Chrome|Supabase|GitHub|MIT|SMS|QR|CSV|A6|PIN|SVG|PDF|iPhone|Android|iOS|Telegram|Instagram|Google|Apple|Web|Speech|README|md|docs|ics|OK';
const LEFT = (root) => `
  const ok = /^(${ALLOW})$/i;
  const vis = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { if (e.hidden || getComputedStyle(e).display === 'none') return false; } return true; };
  const clean = s => s.replace(/[\\u2066-\\u2069]/g, '').replace(/\\b(?:https?:\\/\\/)?[\\w-]+(?:\\.[\\w-]+)+(?::\\d+)?(?:\\/[\\w#?=&~.\\/-]*)?/g, ' ');
  const out = new Set(); const R0 = document.querySelector(${JSON.stringify(root)}); if (!R0) return ['ROOT MISSING ${root}'];
  const w = document.createTreeWalker(R0, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const p = n.parentElement; if (!p || p.closest('script,style,.code,[data-noi18n],#askPanel,input,textarea,.tc-msg') || !vis(p)) continue;
    const words = (clean(n.nodeValue).match(/[A-Za-z][A-Za-z0-9.\\/-]+/g) || []).map(x => x.replace(/[.\\/-]+$/, '')).filter(x => x.length > 1 && !ok.test(x)); if (words.length) out.add(n.nodeValue.trim().replace(/\\s+/g, ' ').slice(0, 200)); }
  R0.querySelectorAll('[aria-label]').forEach(el => { if (!vis(el)) return; const v = el.getAttribute('aria-label'); if (v && /[A-Za-z]{3}/.test(clean(v)) && !/[\\u0600-\\u06FF]/.test(v)) out.add('@aria-label: ' + v.slice(0, 90)); });
  return [...out];`;
const captureBlobs = `window.__blobs = []; const o = URL.createObjectURL.bind(URL); URL.createObjectURL = x => { window.__blobs.push(x); return o(x); };`;
const toDxbIntel = async () => {
  await click('#n-producer', 500);
  await ev(`const s = document.getElementById('pRun'); s.value = 'demo-dxb'; s.dispatchEvent(new Event('change', { bubbles: true }))`); await b.sleep(250);
  await click('#pt-intel', 300);
};
const sealOne = async (msg, withInterest) => {
  await ev(`window.__lw.sub('pledge')`); await b.sleep(300);
  await ev(`document.getElementById('tcOpt').open = true; document.getElementById('tcMsg').value = ${JSON.stringify(msg)}`);
  await click(withInterest ? '#btnPledge' : '#btnCapsuleOnly', 1300);
};

try {
  await size(390);

  /* ---------------- The Missing Piece ---------------- */
  await R.t('Missing Piece (run page): every suggestion is checked by the finance engine and really reaches the target; cheapest first', async () => {
    await fresh(SITE + '?lang=en&mode=demo');
    await ev(`window.__lw.openRun('demo-dxb')`); await b.sleep(300);
    await click('[data-add="demo-khalas:1"]', 300);
    const x = await ev(`const run = window.__lw.db.runs.find(r => r.id === 'demo-dxb'), res = window.__lw.db.reservations.filter(r => r.runId === run.id);
      const r = LF.missingPiece(run, res, window.__lw.db.products, { base: window.__lw.cart });
      const prods = window.__lw.db.products;
      const ok = r.options.map(o => { const items = Object.assign({}, window.__lw.cart); for (const [k, q] of Object.entries(o.items)) items[k] = (items[k] || 0) + q;
        const a = LF.compareFulfilment(run, res.concat([{ id: 'x', items, status: 'submitted' }]), prods).current; return a.viable; });
      const sorted = r.options.every((o, i, a) => i === 0 || a[i - 1].addSpend <= o.addSpend);
      return [r.state, r.options.length, ok, sorted, !!document.querySelector('#runDetail .missing-piece, .missing-piece'), document.querySelectorAll('.missing-piece .mp-opt').length]`);
    assert(x[0] === 'options' && x[1] >= 1 && x[2].every(Boolean) && x[3] && x[4] && x[5] === x[1], JSON.stringify(x));
  });
  await R.t('Missing Piece: nothing is added on its own; Preview changes nothing; Add puts the items in the box; Keep leaves the box as it is', async () => {
    await ev(`document.querySelector('.missing-piece').open = true`);
    const before = await ev(`return JSON.stringify(window.__lw.cart)`);
    await click('.missing-piece [data-mppreview]', 400);
    assert(await ev(`return JSON.stringify(window.__lw.cart)`) === before, 'preview changed the box');
    assert(/Preview only\. Nothing has been added\./.test(await $t('.missing-piece .mp-prev:not([hidden])')), 'no preview');
    const want = await ev(`return document.querySelector('.missing-piece [data-mpadd]').dataset.mpitems`);
    await click('.missing-piece [data-mpadd]', 400);
    const after = await ev(`return window.__lw.cart`);
    for (const part of want.split(',')) { const [id, q] = part.split(':'); assert((after[id] || 0) >= +q, `cart lacks ${part}: ${JSON.stringify(after)}`); }
    assert(after['demo-khalas'] === 1, JSON.stringify(after));
    // the run is now at its target with this box, so the card goes away
    assert(!(await ev(`return !!document.querySelector('.missing-piece')`)), 'still suggesting after reaching the target');
    await ev(`window.__lw.openRun('demo-dxb')`); await b.sleep(300); await click('[data-add="demo-khalas:1"]', 300);
    await click('.missing-piece [data-mpkeep]', 300);
    assert(await ev(`return !document.querySelector('.missing-piece') && JSON.stringify(window.__lw.cart) === '{"demo-khalas":1}'`), 'keep changed something');
    assert(/Kept as it is\. Nothing was added\./.test(await $t('#p-runs')), 'no keep note');
  });
  await R.t('Missing Piece shows prices only: no margins, costs or profit; "Keep my current box" is as large as "Add"; share button present', async () => {
    await ev(`window.__lw.openRun('demo-dxb')`); await b.sleep(300); await click('[data-add="demo-khalas:1"]', 300);
    await ev(`document.querySelector('.missing-piece').open = true`);
    const t = await $t('.missing-piece');
    assert(!/margin|profit|unit cost|contribution|handling/i.test(t), t);
    const x = await ev(`const k = document.querySelector('.missing-piece [data-mpkeep]').getBoundingClientRect(), a = document.querySelector('.missing-piece [data-mpadd]').getBoundingClientRect();
      return [Math.round(k.height), Math.round(a.height), !!document.querySelector('.missing-piece [data-share]')]`);
    assert(x[0] >= 40 && Math.abs(x[0] - x[1]) <= 2 && x[2], JSON.stringify(x));
  });
  await R.t('Missing Piece is hidden when the run is already at its target, closed, or when the client has no costs (shared pilot without PIN)', async () => {
    await ev(`window.__lw.openRun('demo-dxb')`); await b.sleep(300);
    for (let i = 0; i < 2; i++) await click('[data-add="demo-honey:1"]', 200);
    assert(!(await ev(`return !!document.querySelector('.missing-piece')`)), 'shown at target');
    await ev(`window.__lw.openRun('demo-dxb')`); await b.sleep(300); await click('[data-add="demo-khalas:1"]', 300);
    assert(await ev(`return !!document.querySelector('.missing-piece')`), 'missing before lock');
    await ev(`window.__lw.api.shared = true; window.__lw.db.private = false; window.__lw.openRun('demo-dxb')`); await b.sleep(300);
    await ev(`document.querySelector('[data-add="demo-khalas:1"]')?.click()`); await b.sleep(300);
    assert(!(await ev(`return !!document.querySelector('.missing-piece')`)), 'shown without cost data');
  });
  await R.t('Missing Piece on the Trip Receipt adds to the SAME reservation (no second handling fee) and only after a tap', async () => {
    await fresh(SITE + '?lang=en&mode=demo#product=demo-khalas');
    await ev(`document.querySelector('input[name=prodRun][value="demo-dxb"]').click()`); await b.sleep(150); await click('#btnProdReserve', 700);
    const n0 = await ev(`return window.__lw.db.reservations.filter(r => r.runId === 'demo-dxb' && r.status !== 'cancelled').length`);
    assert(await ev(`return !!document.querySelector('#prodDone .missing-piece')`), 'no missing piece on the receipt');
    const pct0 = await ev(`return window.__lw.journey('demo-dxb').pct`);
    await ev(`document.querySelector('#prodDone .missing-piece').open = true`);
    await click('#prodDone .missing-piece [data-mpadd]', 1000);
    const x = await ev(`const rs = window.__lw.db.reservations.filter(r => r.runId === 'demo-dxb' && r.status !== 'cancelled'); const mine = window.__lw.mine.all().find(m => m.type === 'reservation');
      const r = rs.find(y => y.id === mine.id); return [rs.length, Object.values(r.items).reduce((a, q) => a + q, 0), window.__lw.journey('demo-dxb').pct]`);
    assert(x[0] === n0 && x[1] >= 2 && x[2] >= 100 && pct0 < 100, JSON.stringify([n0, pct0, x]));
  });

  /* ---------------- Invisible Passenger ---------------- */
  await R.t('Invisible Passenger: A dedicated vs B existing journey matches the engine (incremental cost only), with space, gap and next step', async () => {
    await fresh(SITE + '?lang=en&mode=demo');
    await toDxbIntel();
    const t = await $t('#passenger');
    const e = await ev(`const run = window.__lw.db.runs.find(r => r.id === 'demo-dxb'); const c = LF.compareFulfilment(run, window.__lw.db.reservations.filter(r => r.runId === run.id), window.__lw.db.products);
      const d = c.options.find(o => o.mode === 'dedicated'), j = c.options.find(o => o.mode === 'journey'); return [d.fulfilmentCost, j.fulfilmentCost, Math.round((d.fulfilmentCost - j.fulfilmentCost) * 100) / 100]`);
    const aedS = n => 'AED ' + (Math.round(n * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });
    assert(t.includes('A · Dedicated trip') && t.includes('B · Existing journey') && t.includes('C · Courier') && t.includes('D · Wait'), t);
    assert(e[1] < e[0] && t.includes(`${aedS(e[2])} less than a dedicated trip`), JSON.stringify(e) + t.slice(0, 400));
    assert(/\d+ of 10 orders used, \d+ left/.test(t) && /Next step:/.test(t) && /Still to confirm/.test(t), t);
  });
  await R.t('Invisible Passenger: more orders than the vehicle can carry blocks the journey; the engine never plans on it', async () => {
    await ev(`window.__lw.db.runs.find(r => r.id === 'demo-dxb').journeyCapacity = 1`);
    await toDxbIntel();
    const t = await $t('#passenger');
    const blocked = await ev(`const run = window.__lw.db.runs.find(r => r.id === 'demo-dxb'); return LF.compareFulfilment(run, window.__lw.db.reservations.filter(r => r.runId === run.id), window.__lw.db.products).options.find(o => o.mode === 'journey').blocked`);
    assert(/Blocks this journey/.test(t) && /orders, but the journey has space for 1/.test(t) && blocked === true, t);
  });
  await R.t('Visitors see one neutral line about the journey, never its date, cost, note or capacity', async () => {
    await fresh(SITE + '?lang=en&mode=demo');
    await ev(`window.__lw.openRun('demo-dxb')`); await b.sleep(300);
    const t = await $t('#p-runs');
    assert(/An existing journey may help bring this run to your city\. It is not a confirmed delivery\./.test(t), t.slice(0, 300));
    assert(!/2027-01-30|family visit|Fictional example|detour|journey capacity|orders used/i.test(t), t);
  });
  await R.t('"The journey is no longer happening" (two taps) re-checks the run without it and removes the visitor line', async () => {
    await toDxbIntel();
    await click('#passenger [data-jwithdraw]', 200);
    assert(/Tap again/.test(await $t('#passenger [data-jwithdraw]')), 'no confirm step');
    await click('#passenger [data-jwithdraw]', 1200);
    const x = await ev(`const r = window.__lw.db.runs.find(r => r.id === 'demo-dxb'); return [LF.modeOf(r), !!r.journeyConfirmed, !!r.producerTravelling, !!r.journeyPublic]`);
    assert(x[0] === 'dedicated' && !x[1] && !x[2] && !x[3], JSON.stringify(x));
    assert(/Declare an existing journey/.test(await $t('#passenger')), await $t('#passenger'));
    await click('#n-visitor', 300); await ev(`window.__lw.openRun('demo-dxb')`); await b.sleep(300);
    assert(!/An existing journey may help/.test(await $t('#p-runs')), 'visitor line still shown');
  });

  /* ---------------- Liwa Time Capsule ---------------- */
  await R.t('Time Capsule with interest: note stays only in this browser (own key), never in the shared data; interest is not a reservation', async () => {
    await fresh(SITE + '?lang=en&mode=demo');
    await sealOne('Bring a box for Grandma', true);
    const x = await ev(`const caps = JSON.parse(localStorage.getItem('liwa365_capsule_demo') || '[]'); const db = localStorage.getItem('liwa365_demo_v2');
      return [caps.length, caps[0] && caps[0].msg, !!(caps[0] && caps[0].pledgeId), db.includes('Grandma'), window.__lw.db.pledges.some(p => p.id === caps[0].pledgeId), window.__lw.mine.all().filter(m => m.type === 'reservation').length]`);
    assert(x[0] === 1 && x[1] === 'Bring a box for Grandma' && x[2] && !x[3] && x[4] && x[5] === 0, JSON.stringify(x));
    const t = await $t('#tcList');
    assert(/Sealed until \w{3}, 1 Jul 20\d\d/.test(t) && /You registered non-binding interest\. It is not an order\./.test(t) && /No reservation yet/.test(t) && /No purchase/.test(t) && /not a report from a farm/.test(t), t);
    assert(!/Grandma/.test(t) && /Open it early/.test(t), 'note visible while sealed');
    await click('[data-tcpeek]', 200);
    assert(/Grandma/.test(await $t('#tcList')), 'peek failed');
  });
  await R.t('Time Capsule reminder (.ics): 1 July 09:00 UAE, valid calendar, and holds no note, reference, token or private link', async () => {
    await ev(captureBlobs);
    await click('[data-tcics]', 300);
    const ics = await ev(`return await window.__blobs[0].text()`);
    const caps = await ev(`return JSON.parse(localStorage.getItem('liwa365_capsule_demo'))`);
    const m = await ev(`return window.__lw.mine.all().find(x => x.type === 'pledge')`);
    assert(/^BEGIN:VCALENDAR\r\nVERSION:2\.0/.test(ics) && /END:VEVENT\r\nEND:VCALENDAR$/.test(ics) && /DTSTART:20\d\d0701T050000Z/.test(ics) && /SUMMARY:Open your Liwa Time Capsule/.test(ics), ics);
    assert(!ics.includes('Grandma') && !ics.includes(m.tok) && !ics.includes(m.id) && !ics.includes(caps[0].pledgeId) && !/#keep=|#run=/.test(ics), ics);
  });
  await R.t('Time Capsule without interest creates no interest; delete takes two taps and removes it from this browser', async () => {
    const p0 = await ev(`return window.__lw.db.pledges.length`);
    await sealOne('Ask about Khalas', false);
    const x = await ev(`return [window.__lw.db.pledges.length, JSON.parse(localStorage.getItem('liwa365_capsule_demo')).length]`);
    assert(x[0] === p0 && x[1] === 2, JSON.stringify([p0, x]));
    assert(/No interest registered\. This capsule is only on your phone/.test(await $t('#tcList')), await $t('#tcList'));
    await click('[data-tcdel]', 150);
    assert(/Tap again to delete it for good/.test(await $t('[data-tcdel]')), 'no confirm step');
    await click('[data-tcdel]', 300);
    assert(await ev(`return JSON.parse(localStorage.getItem('liwa365_capsule_demo')).length`) === 1, 'not deleted');
    assert(/Clearing browser data or using private browsing removes them/.test(await $t('#tcCard')), 'no storage warning');
  });
  await R.t('Time Capsule: an empty note is refused for "seal without interest"; capsules are separate for Demo and Pilot', async () => {
    await ev(`window.__lw.sub('pledge')`); await b.sleep(200);
    await ev(`document.getElementById('tcOpt').open = true; document.getElementById('tcMsg').value = ''`); await click('#btnCapsuleOnly', 300);
    assert(/Write a short note first/.test(await $t('#plBlock')), await $t('#plBlock'));
    await ev(`await window.__lw.setMode('pilot')`); await b.sleep(500); await ev(`window.__lw.sub('pledge')`); await b.sleep(200);
    assert(/No capsule yet/.test(await $t('#tcList')), await $t('#tcList'));
    await ev(`await window.__lw.setMode('demo')`); await b.sleep(500);
  });
  await R.t('Reduced motion: the capsule seal does not animate', async () => {
    await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await fresh(SITE + '?lang=en&mode=demo');
    await sealOne('Quiet', false);
    const a = await ev(`const l = document.querySelector('.tc-art.sealing .tc-lid'); return l ? getComputedStyle(l).animationName : 'no-sealing-art'`);
    assert(a === 'none', a);
    await b.send('Emulation.setEmulatedMedia', { features: [] });
  });

  /* ---------------- Phase 2: contribution visualised + What if? ---------------- */
  const reserveKhalasDxb = async (lang = '&lang=en') => {
    await fresh(SITE + `?mode=demo${lang}#product=demo-khalas`);
    await ev(`document.querySelector('input[name=prodRun][value="demo-dxb"]').click()`); await b.sleep(150); await click('#btnProdReserve', 800);
  };
  await R.t('With / without my box: same engine, toggle shows the run without the box, honest "moves from 65% to 79%"', async () => {
    await reserveKhalasDxb();
    await ev(`window.__lw.sub('mine')`); await b.sleep(300);
    await ev(`document.querySelector('details.contrib').open = true`);
    assert(/Your box moves this run from 65% to 79% of its estimated target\./.test(await $t('details.contrib')), await $t('details.contrib'));
    await click('details.contrib [data-v="without"]', 500);
    const x = await ev(`const d = document.querySelector('details.contrib'); return [d.open, d.querySelector('[data-v="without"]').getAttribute('aria-pressed'), d.querySelector('[data-v="with"]').getAttribute('aria-pressed'), /65%/.test(d.querySelector('svg').textContent)]`);
    assert(x[0] && x[1] === 'true' && x[2] === 'false' && x[3], JSON.stringify(x));
  });
  await R.t('With / without my box is honest when the run was already at its target without it', async () => {
    await ev(`const k = 'liwa365_demo_v2', db = JSON.parse(localStorage.getItem(k)); const one = db.reservations.find(r => r.runId === 'demo-dxb');
      db.reservations.push(Object.assign({}, one, { id: 'other-big', items: { 'demo-honey': 3 }, status: 'submitted' })); localStorage.setItem(k, JSON.stringify(db)); await window.__lw.reload()`); await b.sleep(400);
    await ev(`window.__lw.sub('mine')`); await b.sleep(300); await ev(`document.querySelector('details.contrib').open = true`);
    const t = await $t('details.contrib');
    assert(/already at its estimated target without your box/.test(t) && /did not decide whether the trip pays/.test(t) && !/reaches its estimated target\. The producer/.test(t), t);
  });
  await R.t('What if? simulator: closed by default, "Simulation only", matches the engine, never changes saved data, Reset returns to live', async () => {
    await fresh(SITE + '?lang=en&mode=demo');
    await toDxbIntel();
    assert(await ev(`return !document.getElementById('wiBox').open`), 'open by default');
    const before = await ev(`return JSON.stringify([localStorage.getItem('liwa365_demo_v2'), window.__lw.db.runs, window.__lw.db.reservations, window.__lw.db.products])`);
    await ev(`document.getElementById('wiBox').open = true; const r = document.getElementById('wiExtra'); r.value = 1; r.dispatchEvent(new Event('input', { bubbles: true }));
      const p = document.getElementById('wiPrice'); p.value = '10'; p.dispatchEvent(new Event('input', { bubbles: true }))`); await b.sleep(200);
    const t = await $t('#whatif');
    const want = await ev(`const run = window.__lw.db.runs.find(r => r.id === 'demo-dxb'); return LF.simulate(run, window.__lw.db.reservations.filter(r => r.runId === run.id), window.__lw.db.products.filter(p => p.season === 'now'), { extraOrders: 1, pricePct: 10, costPerKm: run.costPerKm, safetyPct: run.safetyPct, mode: LF.modeOf(run) }).pct`);
    assert(/Simulation only\. Nothing is saved, shared or sent/.test(t) && new RegExp(`Simulated\\s*Estimated target reached\\s*${want}%`).test(t) && /Live\s*Estimated target reached\s*65%/.test(t), t);
    await ev(`const c = document.getElementById('wiCpk'); c.value = '3'; c.dispatchEvent(new Event('input', { bubbles: true }))`); await b.sleep(150);
    const after = await ev(`return JSON.stringify([localStorage.getItem('liwa365_demo_v2'), window.__lw.db.runs, window.__lw.db.reservations, window.__lw.db.products])`);
    assert(after === before, 'simulation changed saved data');
    await click('#wiReset', 300);
    const y = await ev(`const cols = [...document.querySelectorAll('#wiOut .wi-col')].map(c => c.textContent.replace(/\\s+/g, ' ').replace(/^ ?(Live|Simulated)/, '')); return [cols[0] === cols[1], document.getElementById('wiExtra').value]`);
    assert(y[0] && y[1] === '0', JSON.stringify(y));
  });

  /* ---------------- Arabic + widths ---------------- */
  await R.t('Arabic: Missing Piece, Invisible Passenger and Time Capsule have no English left (demo)', async () => {
    await fresh(SITE + '?mode=demo');
    const left = [];
    await ev(`window.__lw.openRun('demo-dxb')`); await b.sleep(300); await click('[data-add="demo-khalas:1"]', 300);
    await ev(`document.querySelector('.missing-piece').open = true`); await click('.missing-piece [data-mppreview]', 400);
    left.push(...await ev(LEFT('#p-runs')));
    await toDxbIntel(); await ev(`document.querySelectorAll('#v-producer details').forEach(d => d.open = true)`); await b.sleep(150);
    await ev(`document.getElementById('wiBox').open = true; document.querySelector('.wi-more').open = true; const r = document.getElementById('wiExtra'); r.value = 2; r.dispatchEvent(new Event('input', { bubbles: true }))`); await b.sleep(150);
    left.push(...await ev(LEFT('.passenger')), ...await ev(LEFT('#pp-finance fieldset.opt')), ...await ev(LEFT('#whatif')));
    await click('#n-visitor', 300);
    await sealOne('ملاحظة', true); await sealOne('ملاحظة ٢', false);
    left.push(...await ev(LEFT('#p-pledge')));
    await click('[data-tcpeek]', 200); left.push(...await ev(LEFT('#tcCard')));
    await fresh(SITE + '?mode=demo#product=demo-khalas');
    await ev(`document.querySelector('input[name=prodRun][value="demo-dxb"]').click()`); await b.sleep(150); await click('#btnProdReserve', 700);
    await ev(`document.querySelector('#prodDone .missing-piece').open = true`); await b.sleep(150);
    left.push(...await ev(LEFT('#prodDone .missing-piece')));
    await ev(`window.__lw.sub('mine')`); await b.sleep(300); await ev(`document.querySelector('details.contrib').open = true`); await click('details.contrib [data-v="without"]', 400);
    left.push(...await ev(LEFT('details.contrib')));
    assert(left.length === 0, [...new Set(left)].slice(0, 20).join(' | '));
    assert(/القطعة الناقصة/.test(await $t('#prodDone .missing-piece')) && await ev(`return document.documentElement.dir === 'rtl'`), 'not Arabic');
  });
  await R.t('Arabic calendar file for the capsule is Arabic and still holds no note', async () => {
    await fresh(SITE + '?mode=demo'); await sealOne('سر', false); await ev(captureBlobs); await click('[data-tcics]', 300);
    const ics = await ev(`return await window.__blobs[0].text()`);
    assert(/SUMMARY:افتح كبسولة ليوا الزمنية/.test(ics) && !ics.includes('سر\\n') && !/DESCRIPTION:[^\r]*سر[^ا]/.test(ics), ics);
  });
  await R.t('No horizontal scroll at 320, 375, 390, 430, 768 and 1440 px (run page with suggestions, journey comparison, capsules), English and Arabic', async () => {
    const bad = [];
    for (const lang of ['en', 'ar']) for (const w of [320, 375, 390, 430, 768, 1440]) {
      await size(w, 900);
      await fresh(SITE + `?mode=demo${lang === 'en' ? '&lang=en' : ''}`);
      await ev(`window.__lw.openRun('demo-dxb')`); await b.sleep(250); await click('[data-add="demo-khalas:1"]', 250);
      await ev(`document.querySelector('.missing-piece').open = true`); await click('.missing-piece [data-mppreview]', 300);
      if (!(await noScroll())) bad.push(`${lang} ${w} run`);
      await toDxbIntel(); await ev(`document.getElementById('wiBox').open = true; document.querySelector('.wi-more').open = true`); await b.sleep(100); if (!(await noScroll())) bad.push(`${lang} ${w} passenger + what if`);
      await click('#n-visitor', 250); await sealOne('A note', true); await click('[data-tcpeek]', 150);
      if (!(await noScroll())) bad.push(`${lang} ${w} capsule`);
    }
    await size(390);
    assert(!bad.length, bad.join(', '));
  });
  await R.t('No uncaught JavaScript errors during the run', async () => { assert(b.errors.length === 0, b.errors.join(' | ')); });
} finally {
  const out = R.print(); await b.close(); server.kill(); process.exitCode = out.failed ? 1 : 0;
}
