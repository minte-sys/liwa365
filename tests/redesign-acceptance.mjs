// Liwa365 redesign acceptance tests (real headless Chrome): journey, box, harvest, receipt, privacy, layout.
// Run from the repo root:  node tests/redesign-acceptance.mjs
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { launch, reporter, assert } from './cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8767, BASE = `http://127.0.0.1:${PORT}/index.html`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', ROOT], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await launch({ port: 9335 });
const R = reporter('Liwa365 · redesign acceptance tests');
const ev = s => b.evaluate(s);
const $t = sel => ev(`return document.querySelector(${JSON.stringify(sel)})?.textContent || ''`);
const click = async sel => { await ev(`document.querySelector(${JSON.stringify(sel)}).click()`); await b.sleep(250); };
async function fresh(hash = '') {
  await b.goto(BASE); await ev(`localStorage.clear(); localStorage.setItem('liwa365_lang','en');`);
  await b.goto('about:blank'); await b.goto(BASE + hash); await ev(`window.__lwToday='2026-12-13T10:00:00+04:00'; await window.__lw.reload();`); await b.sleep(300);
}
/** Wait (up to ms) until the page expression returns something truthy; slower CI computers need more time than a laptop. */
async function until(expr, ms = 5000) { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await ev(expr); if (v) return v; await b.sleep(150); } return v; }
async function addItems(list) { for (const k of list) await ev(`document.querySelector('#runDetail [data-add="${k}"]').click()`); await b.sleep(150); }
const viewport = (w, h = 844) => b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });

try {
  await viewport(390);
  await fresh();
  await R.t('Opens on Discover with the editorial headline, tagline and no console errors', async () => {
    assert(/Tasted it in Liwa\? Pick it up in your city\./.test(await $t('#p-discover h1')), 'headline');
    assert(/One visit\. A lasting connection\./.test(await $t('.tagline')) && !!(await ev(`return document.querySelector('.hero #cityChips [data-city]')`)), 'tagline / city choices in the hero');
    assert(!(await ev(`return document.getElementById('p-discover').hidden`)), 'discover hidden');
    assert(b.errors.length === 0, b.errors.join(' | '));
  });
  await R.t('Bottom navigation is Discover · Runs · Harvest · My Box; producer access is separate (header)', async () => {
    const labels = await ev(`return [...document.querySelectorAll('#visNav button')].map(x=>x.textContent.trim())`);
    assert(JSON.stringify(labels) === JSON.stringify(['Discover', 'Runs', 'Harvest', 'My Box']), JSON.stringify(labels));
    assert(await ev(`return !document.getElementById('visNav').contains(document.getElementById('n-producer')) && document.querySelector('header').contains(document.getElementById('n-producer'))`), 'producer link not separate');
  });
  await R.t('Every journey percentage equals the finance engine (LF.analyseRun) for every run', async () => {
    const r = await ev(`await new Promise(r=>setTimeout(r,200)); return [...document.querySelectorAll('#runList .run')].map(card=>{ const id=card.querySelector('[data-run]').dataset.run; const a=window.__lw.analyse(id);
      return [id, card.querySelector('.pct').textContent, Math.floor(a.progress*100+1e-9)+'%', +card.querySelector('svg.route').dataset.t, window.__lw.journey(id).markerT]; })`);
    assert(r.length === 3, 'runs ' + r.length);
    for (const x of r) assert(x[1] === x[2] && x[3] === x[4], JSON.stringify(x));
  });
  await R.t('The van is drawn exactly on the road at the journey position (measured SVG path)', async () => {
    await click('#t-runs');
    // the van animates for 0.9 s: wait until it has stopped moving (up to 5 s on a slow computer)
    await until(`const svg=document.querySelector('#runList svg.route'); const v=svg && svg.querySelector('.rt-van').getAttribute('transform'); const same = v && v === window.__vanLast; window.__vanLast = v; return same`);
    const d = await ev(`const svg=document.querySelector('#runList svg.route'); const p=svg.querySelector('.rt-prog'); const L=p.getTotalLength(); const pt=p.getPointAtLength(L*Number(svg.dataset.t));
      const m=/translate\\(([-\\d.]+),([-\\d.]+)\\)/.exec(svg.querySelector('.rt-van').getAttribute('transform')); return [pt.x, pt.y-9, +m[1], +m[2]];`);
    assert(Math.abs(d[0] - d[2]) < 0.6 && Math.abs(d[1] - d[3]) < 0.6, JSON.stringify(d));
  });
  await R.t('Visitor screens never show costs, margins or the break-even amount', async () => {
    await click('[data-run="demo-auh"]');
    const t = await ev(`return document.getElementById('v-visitor').textContent`);
    for (const bad of ['413.6', '376', '285.3', 'margin', 'unit cost', 'Production cost', 'contribution'])
      assert(!t.toLowerCase().includes(bad.toLowerCase()), 'visitor shows: ' + bad);
  });
  await R.t('Box builder: quantities, live total and DISTINCT producer count are correct; one token per product with ×N; removal updates', async () => {
    await addItems(['demo-khalas:1', 'demo-khalas:1', 'demo-stuffed:1', 'demo-honey:1']);
    let s = await ev(`return [document.getElementById('boxProducers').textContent, document.getElementById('total').textContent, document.querySelectorAll('#boxArt .tok').length, document.getElementById('c_demo-khalas').textContent, document.getElementById('boxArt').textContent.includes('×2'), document.querySelectorAll('#boxArt .stamp').length]`);
    // khalas 2x45 + stuffed 40 + honey 90 = 220; producers: farm A (2 products) + apiary C = 2; v0.5: 3 product tokens, khalas labelled ×2, 2 producer stamps
    assert(s[0] === '2' && s[1] === 'AED 220' && s[2] === 3 && s[3] === '2' && s[4] === true && s[5] === 2, JSON.stringify(s));
    await addItems(['demo-honey:-1', 'demo-khalas:-1']);
    s = await ev(`return [document.getElementById('boxProducers').textContent, document.getElementById('total').textContent, document.querySelectorAll('#boxArt .tok').length, document.querySelector('#row_demo-honey').classList.contains('in')]`);
    assert(s[0] === '1' && s[1] === 'AED 85' && s[2] === 2 && s[3] === false, JSON.stringify(s)); // khalas ×1 + stuffed
  });
  await R.t('Box total matches what is stored and analysed (same engine)', async () => {
    const r = await ev(`const db=window.__lw.db; const cart=window.__lw.cart; return [window.LF.orderFigures(cart, db.products, 0).sales, document.getElementById('total').textContent]`);
    assert('AED ' + r[0] === r[1], JSON.stringify(r));
  });
  await R.t('Over-full box (31 items) is refused by the existing validation', async () => {
    await ev(`for (let i=0;i<20;i++) document.querySelector('#runDetail [data-add="demo-dibs:1"]').click(); for (let i=0;i<9;i++) document.querySelector('#runDetail [data-add="demo-sadu:1"]').click();`);
    const before = await ev(`return window.__lw.db.reservations.length`);
    await click('#btnReserve'); await until(`return /at most 30 items/.test(document.getElementById('resBlock').textContent)`, 3000);
    assert(/at most 30 items/.test(await $t('#resBlock')), await $t('#resBlock'));
    assert(await ev(`return window.__lw.db.reservations.length`) === before, 'stored');
  });
  await R.t('Receipt: real code, products, distinct producers, potential (not earned) value; journey advances', async () => {
    await fresh(); await click('[data-run="demo-auh"]');
    const pctBefore = await ev(`return window.__lw.journey('demo-auh').pct`);
    await addItems(['demo-khalas:1', 'demo-honey:1', 'demo-dibs:1']); await click('#btnReserve'); await until(`return !document.getElementById('resDone').hidden && /Producers you are supporting/.test(document.getElementById('resDone').textContent) && !!localStorage.getItem('liwa365_mine_demo')`);
    const t = await $t('#resDone'), id = await ev(`return JSON.parse(localStorage.getItem('liwa365_mine_demo'))[0].id`);
    assert(t.includes(id.slice(0, 8).toUpperCase()), 'code'); assert(/Producers you are supporting\s*3/.test(t), 'producers');
    assert(/AED 165/.test(t) && /not income for any producer/.test(t) && /not yet confirmed/.test(t), t.slice(0, 300));
    const pctAfter = await ev(`return window.__lw.journey('demo-auh').pct`);
    assert(pctAfter > pctBefore && t.includes(pctAfter + '% of the estimated target'), `${pctBefore} -> ${pctAfter}`);
  });
  await R.t('100% of the target does not confirm delivery: label, locked gate, unlit city, "not a confirmed delivery"', async () => {
    await ev(`const api=window.__lw.api; for (let i=0;i<3;i++) await api.createReservation({id:window.LiwaData.uuid(),runId:'demo-auh',items:{'demo-honey':2},tok:window.LiwaData.token()}); await window.__lw.reload();`);
    const j = await ev(`return window.__lw.journey('demo-auh')`);
    assert(j.pct === 100 && j.key === 'target_reached' && !j.cityLit && !j.gateOpen && !j.confirmedDelivery, JSON.stringify(j));
    await click('#runBack');
    const card = await ev(`return [...document.querySelectorAll('#runList .run')].find(c=>c.querySelector('[data-run="demo-auh"]')).textContent`);
    assert(/Estimated target reached · awaiting producer review/.test(card) && /Not a confirmed delivery/.test(card), card.slice(0, 200));
  });
  await R.t('Producer decision panel and visitor journey show the same percentage', async () => {
    await click('#n-producer'); await ev(`const s=document.getElementById('pRun'); s.value='demo-aan'; s.dispatchEvent(new Event('change'));`); await b.sleep(200);
    const d = await $t('#decision'), j = await ev(`return window.__lw.journey('demo-aan')`);
    assert(d.includes(j.pct + '% of the break-even target') && /Not viable yet/.test(d) && /Before it can proceed/.test(d), d.slice(0, 260));
  });
  await R.t('Closed run: visitors cannot add products and the reserve button is hidden', async () => {
    await ev(`const s=document.getElementById('pRun'); s.value='demo-auh'; s.dispatchEvent(new Event('change'));`); await b.sleep(150);
    await click('#btnNext'); await ev(`document.getElementById('stockOk').click()`); await click('#btnNext');
    assert(await ev(`return window.__lw.db.runs.find(r=>r.id==='demo-auh').status`) === 'reconfirmation', 'setup');
    await click('#n-visitor'); await click('[data-run="demo-auh"]');
    const r = await ev(`return [document.querySelector('#runDetail [data-add="demo-khalas:1"]').disabled, document.getElementById('btnReserve').hidden, window.__lw.journey('demo-auh')]`);
    assert(r[0] === true && r[1] === true && r[2].gateOpen && !r[2].cityLit && r[2].key === 'reconfirmation', JSON.stringify(r));
  });
  await R.t('My Box asks for reconfirmation only when the run is in reconfirmation', async () => {
    await click('#t-mine'); const t = await $t('#mineList');
    assert(/Please reconfirm/.test(t) && await ev(`return !!document.querySelector('#mineList [data-reconfirm]')`), t.slice(0, 200));
  });
  await R.t('Look up by reference: finds a reservation, rejects unknown or short (under 8 characters) references', async () => {
    const id = await ev(`return JSON.parse(localStorage.getItem('liwa365_mine_demo'))[0].id`);
    await ev(`document.getElementById('refInput').value='${id.slice(0, 8).toLowerCase()}'`); await click('#btnLookup');
    assert(/reservation/.test(await $t('#lookupOut')) && (await $t('#lookupOut')).includes(id.slice(0, 8).toUpperCase()), await $t('#lookupOut'));
    await ev(`document.getElementById('refInput').value='ZZZZZZZZ'`); await click('#btnLookup'); assert(/No reservation/.test(await $t('#lookupOut')), 'unknown');
    await ev(`document.getElementById('refInput').value='ab'`); await click('#btnLookup'); assert(/all 8 characters/.test(await $t('#lookupOut')), 'short');
    await ev(`document.getElementById('refInput').value='${id.slice(0, 6)}'`); await click('#btnLookup'); assert(/all 8 characters/.test(await $t('#lookupOut')), '6 chars must not match');
  });
  await R.t('Invite link opens WhatsApp with progress text and a deep link; the deep link opens that run', async () => {
    await click('[data-run="demo-dxb"]');
    const href = await ev(`return document.getElementById('inviteWa').href`);
    const txt = decodeURIComponent(href.split('text=')[1]);
    assert(href.startsWith('https://wa.me/?text=') && /#run=demo-dxb/.test(txt) && /% of the estimated target/.test(txt) && /Nothing to pay now/.test(txt), txt);
    await b.goto('about:blank'); await b.goto(BASE + '#run=demo-dxb'); await b.sleep(500);
    assert(!(await ev(`return document.getElementById('runDetail').hidden`)) && /Dubai/.test(await $t('#runHead')), 'deep link');
  });
  await R.t('Harvest journey: calendar stage from the date (Dec = Winter, Jul = Fulfilment), labelled as general', async () => {
    await fresh(); await click('#t-pledge');
    assert(/Winter/.test(await $t('#timeline li.now')), await $t('#timeline li.now'));
    assert(/not a report from a specific farm/.test(await $t('#p-pledge')), 'disclaimer');
    await ev(`window.__lwToday='2027-07-10T10:00:00+04:00'; document.getElementById('t-pledge').click();`); await b.sleep(150);
    assert(/Fulfilment/.test(await $t('#timeline li.now')), await $t('#timeline li.now'));
    await ev(`document.querySelector('[data-stage="1"]').click()`); await b.sleep(100);
    assert(/pollinate/.test(await $t('#timeline li.shown')) && /Previewing/.test(await $t('#seasonNow')), 'preview');
    await ev(`window.__lwToday='2026-12-13T10:00:00+04:00'`);
  });
  await R.t('Harvest pledge is non-binding, appears in "Your harvest journeys" with a reference, and can be withdrawn', async () => {
    await ev(`document.getElementById('plQty').value='2'; document.getElementById('plCity').value='Dubai';`); await click('#btnPledge'); await b.sleep(300);
    const t = await $t('#myHarvest');
    assert(/Reference/.test(t) && /not an order/.test(t) && /no farm update feature/.test(t), t.slice(0, 200));
    await ev(`document.querySelector('#myHarvest [data-withdraw]').click()`); await b.sleep(300);
    assert(/Withdrawn/.test(await $t('#myHarvest')), await $t('#myHarvest'));
  });
  await R.t('Pilot mode shows no demo producers or runs (empty states), demo data untouched', async () => {
    await click('#m-pilot'); await b.sleep(300); await click('#t-discover');
    const t = await $t('#p-discover');
    assert(!/fictional/.test(await $t('#discProducers')) && /No producers yet/.test(t) && /No runs yet/.test(t), t.slice(0, 200));
    await click('#m-demo'); await b.sleep(300);
    assert(await ev(`return window.__lw.db.producers.length`) === 4, 'demo changed');
  });
  await R.t('Reduced motion: the van is placed immediately with no animation', async () => {
    await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await fresh(); await click('#t-runs'); await b.sleep(120);
    const d = await ev(`const svg=document.querySelector('#runList svg.route'); const p=svg.querySelector('.rt-prog'); const pt=p.getPointAtLength(p.getTotalLength()*Number(svg.dataset.t)); const m=/translate\\(([-\\d.]+)/.exec(svg.querySelector('.rt-van').getAttribute('transform')); return [pt.x, +m[1]]`);
    assert(Math.abs(d[0] - d[1]) < 0.6, JSON.stringify(d));
    await b.send('Emulation.setEmulatedMedia', { features: [] });
  });
  await R.t('Fonts are self-hosted and loaded; no request leaves this site', async () => {
    const r = await ev(`await document.fonts.ready; return [document.fonts.check('600 20px "Playfair Display"'), document.fonts.check('16px Manrope'), performance.getEntriesByType('resource').map(e=>e.name).filter(u=>!u.startsWith(location.origin))]`);
    assert(r[0] && r[1] && r[2].length === 0, JSON.stringify(r));
  });
  await R.t('Every button and link in the visitor app has an accessible name; touch targets at least 40 px (WCAG 2.2 AA minimum is 24 px)', async () => {
    const r = await ev(`const bad=[], small=[]; document.querySelectorAll('#v-visitor button, #v-visitor a, #visNav button, header button').forEach(e=>{ const n=(e.getAttribute('aria-label')||e.textContent||'').trim(); if(!n) bad.push(e.outerHTML.slice(0,80));
      const r=e.getBoundingClientRect(); if (r.width && r.height && (r.height<40 || r.width<40)) small.push((e.id||e.textContent.trim()).slice(0,30)+':'+Math.round(r.width)+'x'+Math.round(r.height)); }); return {bad, small}`);
    assert(r.bad.length === 0, r.bad.join(' | ')); assert(r.small.length === 0, r.small.join(' | '));
  });
  for (const w of [320, 375, 390, 768, 1280]) {
    await R.t(`No horizontal overflow at ${w}px (Discover, run detail, Harvest, My Box, Producer)`, async () => {
      await viewport(w, 900); await fresh();
      const out = [];
      const chk = async name => { const x = await ev(`return document.documentElement.scrollWidth`); if (x > w) out.push(name + ':' + x); };
      await chk('discover'); await click('[data-run="demo-auh"]'); await addItems(['demo-khalas:1', 'demo-honey:1']); await chk('detail');
      await click('#t-pledge'); await chk('harvest'); await click('#t-mine'); await chk('mine'); await click('#n-producer'); await chk('producer');
      assert(out.length === 0, out.join(', '));
    });
  }
  await R.t('No uncaught JavaScript errors during the run', async () => { assert(b.errors.length === 0, b.errors.join(' | ')); });
} finally {
  const out = R.print(); await b.close(); server.kill(); process.exitCode = out.failed ? 1 : 0;
}
