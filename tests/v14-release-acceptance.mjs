// Liwa365 v1.3 final-release tests (real headless Chrome, demo data):
// home page ("From Liwa, with love" products first, one main action, 3 steps, harvest, vision line),
// "Two families. One journey." only when a second family really helps, the producer's "This journey at a glance"
// matching the finance engine, My Box secondary actions folded, the Demo-only 60-second tour (6 steps, Previous / Next /
// Exit, two-tap restart, never in Pilot), Arabic for all of it, and no sideways scroll at 320–1440 px in both languages.
// Run from the repo root:  node tests/v14-release-acceptance.mjs
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { launch, reporter, assert } from './cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8795, SITE = `http://127.0.0.1:${PORT}/index.html`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', ROOT], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await launch({ port: 9365 });
const R = reporter('Liwa365 · v1.3 final release: home page, Two families, journey at a glance, My Box, 60-second tour');
const ev = s => b.evaluate(s);
const $t = sel => ev(`return document.querySelector(${JSON.stringify(sel)})?.textContent.replace(/\\s+/g, ' ') || ''`);
const click = async (sel, w = 250) => { const ok = await ev(`const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true`); assert(ok, 'missing ' + sel); await b.sleep(w); };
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
const reserveKhalasDubai = async () => {
  await ev(`document.querySelector('input[name=prodRun][value="demo-dxb"]').click()`); await b.sleep(150); await click('#btnProdReserve', 900);
};
const toDxbOverview = async () => {
  await click('#n-producer', 500);
  await ev(`const s = document.getElementById('pRun'); s.value = 'demo-dxb'; s.dispatchEvent(new Event('change', { bubbles: true }))`); await b.sleep(300);
};

try {
  await size(390);

  /* ---------------- home page ---------------- */
  await R.t('Home page order: hero with city choice, then "From Liwa, with love" products, 3 steps, runs, producers, harvest, wish, vision line', async () => {
    await fresh(SITE + '?lang=en&mode=demo');
    const order = await ev(`const ids = ['#p-discover .hero h1', '#cityChips', '.love #discProducts', '.how3 .how-steps', '#discRuns', '#discProducers', '.harvest-teaser', '.wish-teaser', '#p-discover .vision'];
      const ys = ids.map(s => { const e = document.querySelector(s); return e ? e.getBoundingClientRect().top + scrollY : -1; }); return ys`);
    assert(order.every(y => y >= 0) && order.every((y, i) => i === 0 || y > order[i - 1]), JSON.stringify(order));
    const t = await $t('#p-discover');
    assert(/From Liwa, with love/.test(t) && /Not a shop\. A shared journey\./.test(t) && /Come back for the summer harvest/.test(t) && /A festival may last a few weeks\. The opportunity it creates for a Liwa family should last all 365 days\./.test(t), t.slice(0, 500));
    assert(await ev(`return document.querySelectorAll('#p-discover .hero .btn.primary').length === 0 && document.querySelectorAll('.how-steps li').length === 3`), 'hero has competing primary buttons or how-steps not 3');
    // honest: no cheaper / guaranteed / exclusive claim anywhere on the home page
    assert(!/cheaper|guarantee[ds]?\b|exclusive|best price/i.test(t.replace(/does not claim they are lower/, '')), 'marketing claim found');
  });
  await R.t('Product grid: every active product with art, maker, price and availability from the real runs; a card opens its product page', async () => {
    const n = await ev(`return [document.querySelectorAll('#discProducts .love-card').length, window.__lw.db.products.filter(p => p.active !== false).length]`);
    assert(n[0] === n[1] && n[0] > 0, JSON.stringify(n));
    const c = await ev(`const k = [...document.querySelectorAll('#discProducts .love-card')].find(x => x.querySelector('[data-product="demo-khalas"]'));
      return [!!k.querySelector('svg, img'), k.querySelector('.love-maker').textContent, k.querySelector('.love-price').textContent, k.querySelector('.love-av').textContent]`);
    const open = await ev(`const now = window.__lw.db.runs.filter(r => ['collecting', 'producer_review', 'reconfirmation', 'approved', 'scheduled'].includes(r.status) && !r.proposed).length; return now`);
    assert(c[0] && /Date farm A/.test(c[1]) && /AED 45/.test(c[2]) && (/open trip/.test(c[3]) || /Next trip to/.test(c[3])), JSON.stringify([c, open]));
    const summer = await ev(`const k = document.querySelector('#discProducts .love-card.summer'); return k ? k.textContent.replace(/\\s+/g, ' ') : ''`);
    assert(/estimated/.test(summer) && /Summer harvest · register interest/.test(summer), summer);
    await click('#discProducts [data-product="demo-khalas"]', 500);
    assert(await ev(`return !document.getElementById('p-product').hidden`), 'product page did not open');
  });
  await R.t('Choosing a city puts the next trip to that city on the product cards', async () => {
    await fresh(SITE + '?lang=en&mode=demo');
    await click('[data-city="Dubai"]', 300);
    const av = await ev(`return [...document.querySelectorAll('#discProducts .love-card:not(.summer) .love-av')].map(x => x.textContent)`);
    assert(av.length && av.every(x => /^Next trip to Dubai: \w{3}, \d{1,2} \w{3} \d{4}$/.test(x)), JSON.stringify(av));
  });

  /* ---------------- Two families ---------------- */
  await R.t('"Two families. One journey." appears on the Trip Receipt when the suggested product is from another family; the receipt still offers an equal "keep" choice', async () => {
    await fresh(SITE + '?lang=en&mode=demo#product=demo-khalas'); await reserveKhalasDubai();
    const t = await $t('#prodDone .tripmaker');
    const eng = await ev(`const m = window.__lw.mine.all()[0]; const tm = LF.tripMaker(window.__lw.db.runs.find(r => r.id === 'demo-dxb'), window.__lw.db.reservations.filter(r => r.runId === 'demo-dxb'), window.__lw.db.products, m.id);
      return [tm.product.producerId, window.__lw.db.products.find(p => p.id === 'demo-khalas').producerId, tm.beforePct, tm.afterPct]`);
    assert(eng[0] !== eng[1] && /Two families\. One journey\./.test(t) && /Keep my dates only/.test(t), JSON.stringify(eng) + t.slice(0, 300));
    await click('#prodDone [data-tmadd]', 700);
    const d = await $t('#prodDone');
    assert(/Two families\. One journey\./.test(d) && /Products from two Liwa families can now travel together to Dubai, subject to the producer's review and your reconfirmation\./.test(d) && !/you unlocked|you made it happen/i.test(d), d.slice(0, 600));
  });
  await R.t('No "two families can now travel" claim when the run was already at its target before the visitor\'s box', async () => {
    await fresh(SITE + '?lang=en&mode=demo');
    // fill the Dubai run first with someone else's honey, so it is already viable
    await ev(`window.__lw.openRun('demo-dxb')`); await b.sleep(400); await click('#runDetail [data-add="demo-honey:1"]', 600); await click('#runDetail [data-add="demo-honey:1"]', 600);
    await click('#btnReserve', 900);
    const pct = await ev(`return window.__lw.journey('demo-dxb').pct`);
    await ev(`window.__lw.mine.clear()`); // the honey belongs to another visitor: this phone has no reservation yet
    await ev(`window.__lw.openProduct('demo-khalas')`); await b.sleep(300); await reserveKhalasDubai();
    const d = await $t('#prodDone');
    assert(pct >= 100 && !/can now travel together/.test(d), JSON.stringify([pct, d.slice(0, 400)]));
  });

  /* ---------------- producer glance ---------------- */
  await R.t('Producer "This journey at a glance": reservations, what to prepare, worth it, what blocks it and next step, with figures from the engine', async () => {
    await fresh(SITE + '?lang=en&mode=demo'); await toDxbOverview();
    const t = await $t('#ovGlance');
    const e = await ev(`const a = window.__lw.analyse('demo-dxb'); const res = window.__lw.db.reservations.filter(r => r.runId === 'demo-dxb' && r.status !== 'cancelled');
      const aed = n => 'AED ' + (Math.round(n * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });
      return [res.length, a.breakEven, aed(Math.round((a.target - a.expectedContribution) * 100) / 100), aed(a.expectedRevenue), aed(a.expectedContribution), aed(a.target), a.additionalOrders]`);
    assert(/This journey at a glance/.test(t) && t.includes('Reservations' + e[0]) && /To prepare\d+ × /.test(t) && /Worth the trip\?/.test(t) && /What is holding it back/.test(t) && /Next step:/.test(t), t);
    assert(e[1] === false && t.includes(`Not yet: ${e[2]} short of the target.`) && t.includes(`About ${e[6]} more similar order`), JSON.stringify(e) + t);
    assert(t.includes(e[3]) && t.includes(e[4]) && t.includes(e[5]) && /None of this is income until the run is completed/.test(t), t);
    assert(await ev(`return !document.querySelector('#ovGlance details.gl-more').open`), 'breakdown should start folded');
  });
  await R.t('Glance next-step button opens the right tab; the glance is hidden for a locked shared pilot', async () => {
    await click('#ovGlance [data-ptab]', 400);
    assert(await ev(`return document.getElementById('pt-intel').getAttribute('aria-selected') === 'true'`), 'did not open the transport comparison');
    await ev(`window.__lw.api.shared = true; window.__lw.db.private = false`); await click('#n-visitor', 200); await click('#n-producer', 400);
    assert((await $t('#ovGlance')) === '', 'glance shown without cost data');
  });

  /* ---------------- My Box ---------------- */
  await R.t('My Box: one next step stays visible; View run and Cancel reservation are folded under "More options", and cancel still needs two taps', async () => {
    await fresh(SITE + '?lang=en&mode=demo#product=demo-khalas'); await reserveKhalasDubai();
    await ev(`window.__lw.sub('mine')`); await b.sleep(300);
    const s = await ev(`const li = document.querySelector('#mineList li.mine'); const d = li.querySelector('details.more-acts');
      return [!!li.querySelector('.stay'), !!d, d && !d.open, !!(d && d.querySelector('[data-cancel]')), !!(d && d.querySelector('[data-run]'))]`);
    assert(s.every(Boolean), JSON.stringify(s));
    await ev(`document.querySelector('#mineList details.more-acts').open = true`); await b.sleep(100);
    const n = await ev(`return window.__lw.db.reservations.filter(r => r.status !== 'cancelled').length`);
    await click('#mineList [data-cancel]', 250);
    assert(await ev(`return window.__lw.db.reservations.filter(r => r.status !== 'cancelled').length`) === n, 'cancelled on one tap');
    await click('#mineList [data-cancel-no]', 250);
    assert(await ev(`return document.querySelector('#mineList details.more-acts').open && document.activeElement.matches('[data-cancel]')`), 'fold closed or focus lost after "keep"');
  });

  /* ---------------- tour ---------------- */
  await R.t('Tour: Demo only. The entry is hidden in Pilot, and #tour does nothing there', async () => {
    await fresh(SITE + '?lang=en&mode=pilot#tour');
    assert(await ev(`return document.querySelector('.tour-entry').hidden && document.getElementById('tour').hidden && window.__lw.tourStep === -1`), 'tour visible in pilot');
    await fresh(SITE + '?lang=en&mode=demo');
    assert(await ev(`return !document.querySelector('.tour-entry').hidden`), 'tour entry missing in demo');
  });
  await R.t('Tour: six steps on the real screens, Previous / Next / Exit, one demo reservation only after "Reserve for me"', async () => {
    await click('#btnTour', 600);
    const steps = [];
    for (let i = 0; i < 6; i++) {
      const s = await ev(`return [window.__lw.tourStep, document.getElementById('tourTitle').textContent, document.getElementById('tourNext').textContent, document.getElementById('tourPrev').disabled,
        document.body.dataset.view, document.body.dataset.panel, window.__lw.db.reservations.length, document.activeElement.id]`);
      steps.push(s);
      if (i < 5) { await click('#tourNext', i === 1 ? 1400 : 700); }
    }
    const titles = steps.map(s => s[1]);
    assert(JSON.stringify(titles) === JSON.stringify(['Discover a Liwa product', 'Reserve for pickup in Dubai', 'The Missing Piece', 'Two families. One journey.', 'What the producer sees', 'Come back for the summer harvest']), JSON.stringify(titles));
    assert(steps[0][3] === true && steps[1][2] === 'Reserve for me' && steps[5][2] === 'Finish' && steps[0][7] === 'tourTitle', JSON.stringify(steps));
    assert(steps[0][5] === 'product' && steps[4][4] === 'producer' && steps[5][5] === 'pledge', JSON.stringify(steps));
    assert(steps[1][6] === steps[0][6] && steps[2][6] === steps[0][6] + 1 && steps[5][6] === steps[0][6] + 1, 'reservations: ' + JSON.stringify(steps.map(s => s[6])));
    assert(await ev(`return !!document.querySelector('#prodDone .missing-piece, #prodDone .tripmaker')`), 'receipt not shown');
    await click('#tourPrev', 600);
    assert(await ev(`return window.__lw.tourStep === 4 && document.body.dataset.view === 'producer'`), 'Previous failed');
    await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`); await b.sleep(200);
    assert(await ev(`return window.__lw.tourStep === -1 && document.getElementById('tour').hidden`), 'Escape did not exit');
  });
  await R.t('Tour: "Restart demonstration" asks twice, then restores the original demo data and My Box', async () => {
    await ev(`window.__lw.tour(0)`); await b.sleep(500);
    const before = await ev(`return [window.__lw.mine.all().length, window.__lw.journey('demo-dxb').pct]`);
    await click('#tourRestart', 300);
    const mid = await ev(`return [window.__lw.mine.all().length, document.getElementById('tourRestart').textContent]`);
    await click('#tourRestart', 1200);
    const after = await ev(`return [window.__lw.mine.all().length, window.__lw.journey('demo-dxb').pct, window.__lw.tourStep]`);
    assert(before[0] === 1 && mid[0] === 1 && /Tap again/.test(mid[1]) && after[0] === 0 && after[1] === 65 && after[2] === 0, JSON.stringify([before, mid, after]));
    await click('#tourExit', 200);
  });

  /* ---------------- v1.3.1 regression: tour vs the real demo state ---------------- */
  const tourInfo = () => ev(`return [window.__lw.tourStep, document.getElementById('tour').hidden, document.getElementById('tourTitle')?.textContent || '', document.getElementById('tour').textContent.replace(/\\s+/g, ' '),
    window.__lw.mine.all().length, window.__lw.db.reservations.filter(r => r.runId === 'demo-dxb' && r.status !== 'cancelled').length, window.__lw.journey('demo-dxb').pct]`);
  const waitFor = async (js, ms = 6000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(`return !!(${js})`)) return Date.now() - t0; await b.sleep(50); } return -1; };
  await R.t('Regression: with an existing Dubai reservation (trip at 100%) the tour does not start its story; it explains why and offers a two-tap restart, and "keep" erases nothing', async () => {
    await fresh(SITE + '?lang=en&mode=demo#product=demo-khalas'); await reserveKhalasDubai();
    await click('#prodDone [data-tmadd]', 800); // the reviewer's case: Dubai already at 100% with this phone's box
    const before = await tourInfo();
    await ev(`window.__lw.sub('discover')`); await b.sleep(200); await click('#btnTour', 500);
    const x = await tourInfo();
    assert(before[6] >= 100 && x[0] === -2 && !x[1] && x[2] === 'This demo already has changes' && /already has a reservation on the Dubai trip/.test(x[3]) && !/Missing Piece|Two families/.test(x[3]), JSON.stringify([before, x]));
    assert(x[4] === before[4] && x[5] === before[5] && x[6] === before[6], 'state changed by opening the tour');
    await click('#tourCancel', 300);
    const y = await tourInfo();
    assert(y[0] === -1 && y[1] && y[4] === before[4] && y[5] === before[5] && y[6] === before[6], 'keep changed data: ' + JSON.stringify(y));
    await click('#btnTour', 400); await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`); await b.sleep(200);
    const z = await tourInfo(); assert(z[0] === -1 && z[1] && z[4] === before[4], JSON.stringify(z));
  });
  await R.t('Regression: restart from the check needs two taps, then the tour starts at step 1 on the original demo (Dubai 65%, no reservation)', async () => {
    await click('#btnTour', 400);
    await click('#tourRestart', 300);
    const mid = await tourInfo();
    assert(mid[0] === -2 && mid[4] === 1 && /Tap again/.test(await $t('#tourRestart')), JSON.stringify(mid));
    await click('#tourRestart', 200);
    assert(await waitFor(`window.__lw.tourStep === 0`) >= 0, 'restart did not reach step 1');
    const after = await tourInfo();
    assert(after[2] === 'Discover a Liwa product' && after[4] === 0 && after[6] === 65, JSON.stringify(after));
    await click('#tourExit', 200);
  });
  await R.t('Regression: Dubai already at 100% from other visitors (none from this phone) also stops the story before step 1', async () => {
    await fresh(SITE + '?lang=en&mode=demo');
    await ev(`window.__lw.openRun('demo-dxb')`); await b.sleep(400); await click('#runDetail [data-add="demo-honey:1"]', 600); await click('#runDetail [data-add="demo-honey:1"]', 600);
    await click('#btnReserve', 900); await ev(`window.__lw.mine.clear()`);
    await ev(`window.__lw.sub('discover')`); await b.sleep(200); await click('#btnTour', 500);
    const x = await tourInfo();
    assert(x[6] >= 100 && x[4] === 0 && x[0] === -2 && /already at its estimated target/.test(x[3]), JSON.stringify(x));
    await click('#tourCancel', 200);
  });
  await R.t('Regression: step 2 moves on only once the reservation really exists; a failed reservation keeps the tour on step 2 with a clear note', async () => {
    await fresh(SITE + '?lang=en&mode=demo'); await click('#btnTour', 500); await click('#tourNext', 500);
    await ev(`window.__lw.__orig = window.__lw.api.createReservation; window.__lw.api.createReservation = async () => { throw new Error('Network error (test)'); }`);
    await ev(`document.getElementById('tourNext').click()`);
    await waitFor(`!document.getElementById('tourNext').disabled && document.querySelector('#tour .tour-warn')`);
    const f = await tourInfo();
    assert(f[0] === 1 && /did not go through/.test(f[3]) && f[4] === 0, JSON.stringify(f));
    await ev(`window.__lw.api.createReservation = window.__lw.__orig`);
    const n0 = await ev(`return window.__lw.db.reservations.length`);
    await ev(`document.getElementById('tourNext').click()`); // no fixed sleep: poll for step 3
    const ms = await waitFor(`window.__lw.tourStep === 2`);
    const ok = await ev(`const m = window.__lw.mine.all().find(x => x.type === 'reservation'); return [!!m && window.__lw.db.reservations.some(r => r.id === m.id && r.runId === 'demo-dxb'), window.__lw.db.reservations.length]`);
    assert(ms >= 0 && ok[0] && ok[1] === n0 + 1 && !(await ev(`return !!document.querySelector('#tour .tour-warn')`)), JSON.stringify([ms, ok, n0]));
  });
  await R.t('Regression: each step describes the real state; Previous to step 2 shows "Next" (no second reservation); a repeated tour asks for a restart', async () => {
    const s3 = await tourInfo();
    assert(/suggests the cheapest real products/.test(s3[3]) && await ev(`return !!document.querySelector('#prodDone .missing-piece')`), s3[3]);
    await click('#tourPrev', 500);
    const s2 = await tourInfo();
    assert(s2[0] === 1 && /Your Dubai reservation is made/.test(s2[3]) && (await $t('#tourNext')) === 'Next', JSON.stringify(s2));
    const n = s2[5]; await click('#tourNext', 600);
    assert((await tourInfo())[5] === n, 'a second reservation was made');
    await click('#tourNext', 500); await click('#prodDone [data-tmadd]', 900); await click('#tourPrev', 400); await click('#tourNext', 500);
    const s4 = await tourInfo();
    const hasTm = await ev(`return !!document.querySelector('#prodDone .tripmaker [data-tmadd]')`);
    assert(s4[6] >= 100 && (hasTm || !/can bring the Dubai trip to its estimated target/.test(s4[3])), JSON.stringify([hasTm, s4]));
    await click('#tourExit', 200); await ev(`window.__lw.sub('discover')`); await b.sleep(200);
    await click('#btnTour', 400);
    assert((await tourInfo())[0] === -2, 'repeated tour started the story on changed data');
    await click('#tourCancel', 200);
  });
  await R.t('Regression: the tour never runs on Pilot data, even when started by the hook', async () => {
    await fresh(SITE + '?lang=en&mode=pilot');
    await ev(`window.__lw.tour(0)`); await b.sleep(300);
    assert(await ev(`return window.__lw.tourStep === -1 && document.getElementById('tour').hidden`), 'tour opened in pilot');
  });

  /* ---------------- Arabic ---------------- */
  await R.t('Arabic: home page, product grid, Trip Receipt with Two families, producer glance, My Box and every tour step have no English left', async () => {
    await fresh(SITE + '?mode=demo');
    await ev(`document.querySelectorAll('#p-discover details').forEach(d => d.open = true)`);
    const left = [];
    left.push(...(await ev(LEFT('#p-discover'))).map(x => 'home: ' + x));
    assert(/من ليوا، مع الحب/.test(await $t('#p-discover')) && /أسرتان\. رحلة واحدة\./.test(await ev(`return 'أسرتان. رحلة واحدة.'`)), 'Arabic headings missing');
    await ev(`window.__lw.openProduct('demo-khalas')`); await b.sleep(300); await reserveKhalasDubai();
    left.push(...(await ev(LEFT('#prodDone'))).map(x => 'receipt: ' + x));
    assert(/أسرتان\. رحلة واحدة\./.test(await $t('#prodDone')), 'Two families not in Arabic');
    await click('#prodDone [data-tmadd]', 700);
    left.push(...(await ev(LEFT('#prodDone'))).map(x => 'receipt after add: ' + x));
    await ev(`window.__lw.sub('mine')`); await b.sleep(300); await ev(`document.querySelectorAll('#mineList details').forEach(d => d.open = true)`); await b.sleep(100);
    left.push(...(await ev(LEFT('#mineList'))).map(x => 'my box: ' + x));
    await toDxbOverview(); await ev(`document.querySelector('#ovGlance details').open = true`);
    left.push(...(await ev(LEFT('#ovGlance'))).map(x => 'glance: ' + x));
    await click('#n-visitor', 300); await ev(`window.__lw.tour(0)`); await b.sleep(600);
    left.push(...(await ev(LEFT('#tour'))).map(x => 'tour check: ' + x));
    assert(/هذا العرض التجريبي فيه تغييرات بالفعل/.test(await $t('#tour')), 'Arabic tour check missing');
    await click('#tourRestart', 200); await click('#tourRestart', 1500);
    for (let i = 0; i < 6; i++) { left.push(...(await ev(LEFT('#tour'))).map(x => 'tour ' + (i + 1) + ': ' + x)); if (i < 5) await click('#tourNext', i === 1 ? 1400 : 700); }
    left.push(...(await ev(LEFT('#tour'))).map(x => 'tour end: ' + x));
    const tt = await $t('#tour'); await click('#tourExit', 200);
    assert(!left.length, left.join(' | '));
    assert(/الخطوة 6 من 6/.test(tt) && /إنهاء/.test(tt), tt);
  });
  await R.t('Switching language keeps the place: the product page and the tour step survive a switch, and the tour panel is re-worded', async () => {
    await fresh(SITE + '?lang=en&mode=demo');
    await ev(`window.__lw.tour(0)`); await b.sleep(500); await click('#tourNext', 700);
    await click('#langBtn', 600);
    const st = await ev(`return [document.documentElement.lang, document.body.dataset.panel, window.__lw.tourStep, document.getElementById('tourTitle').textContent]`);
    assert(st[0] === 'ar' && st[1] === 'product' && st[2] === 1 && st[3] === 'احجز للاستلام في دبي', JSON.stringify(st));
    await click('#langBtn', 600);
    const en = await ev(`return [document.documentElement.lang, window.__lw.tourStep, document.getElementById('tourTitle').textContent]`);
    assert(en[0] === 'en' && en[1] === 1 && en[2] === 'Reserve for pickup in Dubai', JSON.stringify(en));
    await click('#tourExit', 150);
  });

  /* ---------------- layout ---------------- */
  await R.t('No sideways scroll at 320, 375, 390, 430, 768, 1024, 1280 and 1440 px in English and Arabic (home, receipt, glance, tour)', async () => {
    const bad = [];
    for (const lang of ['en', 'ar']) for (const w of [320, 375, 390, 430, 768, 1024, 1280, 1440]) {
      await size(w, 900);
      await fresh(SITE + `?mode=demo${lang === 'en' ? '&lang=en' : ''}`);
      await ev(`document.querySelectorAll('#p-discover details').forEach(d => d.open = true)`);
      if (!(await noScroll())) bad.push(`${lang} ${w} home`);
      await ev(`window.__lw.tour(0)`); await b.sleep(400); await click('#tourNext', 600); await click('#tourNext', 1400);
      if (!(await noScroll())) bad.push(`${lang} ${w} receipt + tour`);
      const fits = await ev(`const r = document.getElementById('tour').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight`);
      if (!fits) bad.push(`${lang} ${w} tour panel off-screen`);
      await click('#tourExit', 150); await toDxbOverview(); await ev(`document.querySelector('#ovGlance details').open = true`);
      if (!(await noScroll())) bad.push(`${lang} ${w} glance`);
    }
    await size(390);
    assert(!bad.length, bad.join(', '));
  });
  await R.t('Reduced motion: the tour moves without smooth scrolling or panel animation', async () => {
    await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await fresh(SITE + '?lang=en&mode=demo'); await ev(`window.__lw.tour(0)`); await b.sleep(300);
    const an = await ev(`return getComputedStyle(document.getElementById('tour')).animationName`);
    await b.send('Emulation.setEmulatedMedia', { features: [] });
    assert(an === 'none', an);
    await click('#tourExit', 150);
  });
  await R.t('No uncaught JavaScript errors during the run', async () => { assert(b.errors.length === 0, b.errors.join(' | ')); });
} finally {
  const out = R.print(); await b.close(); server.kill(); process.exitCode = out.failed ? 1 : 0;
}
