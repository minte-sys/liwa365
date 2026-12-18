// Liwa365 v0.7 P0 tests (real headless Chrome, demo data, fresh "signed-out" phone each time):
// stall QR → product page → reserve one item → reference → My Box → cancel; closed / missing runs; English and Arabic.
// Run from the repo root:  node tests/p0-acceptance.mjs
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { launch, reporter, assert } from './cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8777, SITE = `http://127.0.0.1:${PORT}/index.html`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', ROOT], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await launch({ port: 9347 });
const R = reporter('Liwa365 · P0: stall QR to reservation');
const ev = s => b.evaluate(s);
const $t = sel => ev(`return document.querySelector(${JSON.stringify(sel)})?.textContent || ''`);
const click = async sel => { await ev(`document.querySelector(${JSON.stringify(sel)}).click()`); await b.sleep(250); };
/** A phone that has never used the app: empty storage, then open the link exactly as a QR scan would. */
async function scan(query, hash, setup = '') {
  await b.goto(SITE); await ev(`localStorage.clear(); sessionStorage.clear(); ${setup}`);
  await b.goto('about:blank'); await b.goto(SITE + query + hash); await b.sleep(500);
}
async function patchDemo(js) { await ev(`const k='liwa365_demo_v2'; const db=JSON.parse(localStorage.getItem(k)) || Object.assign(JSON.parse(JSON.stringify(LIWA_DEMO)), {mode:'demo', version:5}); ${js}; localStorage.setItem(k, JSON.stringify(db)); await window.__lw.reload();`); await b.sleep(200); }
const resCount = () => ev(`return window.__lw.db.reservations.length`);

try {
  await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });

  await R.t('English QR link (?src=qr&lang=en#product=demo-honey) opens that exact product, not the home page', async () => {
    await scan('?src=qr&lang=en', '#product=demo-honey');
    const x = await ev(`return [document.getElementById('p-product').hidden, document.getElementById('p-discover').hidden, document.querySelector('#product h2').textContent, document.documentElement.lang]`);
    assert(x[0] === false && x[1] === true && x[2] === 'Sidr honey, 250 g' && x[3] === 'en', JSON.stringify(x));
    const t = await $t('#product');
    assert(/Made by\s*Sidr apiary C \(fictional\)/.test(t) && /Pack\s*250 g/.test(t) && /AED 90/.test(t) && /Demo: fictional product, maker and price\./.test(t), t.slice(0, 400));
    assert(await ev(`return document.querySelectorAll('#product .btn.primary.big').length`) === 1, 'not exactly one main action');
  });
  await R.t('Before tapping Reserve: total, pickup city, pickup place, date, real run status and "not a payment / not a confirmation" are visible', async () => {
    const s = await $t('#prodSum'), p = await $t('#product .provisional'), pct = await ev(`return window.__lw.journey('demo-auh').pct`);
    assert(/Total\s*AED 90/.test(s) && /Pickup city\s*Abu Dhabi/.test(s) && /Pickup place\s*Khalifa City pickup point \(fictional\)/.test(s) && /Sat, 16 Jan 2027/.test(s) && new RegExp('Taking reservations · ' + pct + '% of the estimated target').test(s), s);
    assert(/Not a payment\./.test(p) && /Not a pickup confirmation\./.test(p), p);
    await click('#prodPlus'); assert(/Total\s*AED 180/.test(await $t('#prodSum')), 'total does not follow quantity'); await click('#prodMinus');
  });
  await R.t('One tap reserves just that item (no box, no helper): reference shown, one reservation with exactly that item', async () => {
    const before = await resCount();
    await click('#btnProdReserve'); await b.sleep(400);
    const x = await ev(`const r=window.__lw.db.reservations[window.__lw.db.reservations.length-1]; return [window.__lw.db.reservations.length, r.runId, r.items, r.status, document.querySelector('#prodDone .code')?.textContent, r.id.slice(0,8).toUpperCase(), !!document.getElementById('askPanel') && !document.getElementById('askPanel').hidden]`);
    assert(x[0] === before + 1 && x[1] === 'demo-auh' && JSON.stringify(x[2]) === '{"demo-honey":1}' && x[3] === 'submitted' && x[4] === x[5] && x[6] === false, JSON.stringify(x));
    assert(/Find it again in My Box/.test(await $t('#prodDone')) && /cancel/.test(await $t('#prodDone')), await $t('#prodDone'));
  });
  await R.t('The reference is in My Box and in "Look up a reference"; Cancel there cancels it', async () => {
    const code = await $t('#prodDone .code');
    await click('#prodDone [data-sub="mine"]');
    assert((await $t('#mineList')).includes(code), await $t('#mineList'));
    await ev(`document.getElementById('refInput').value=${JSON.stringify(code)}`); await click('#btnLookup');
    assert(/reservation · submitted, not yet confirmed/.test(await $t('#lookupOut')), await $t('#lookupOut'));
    await click('#mineList [data-cancel]'); await b.sleep(200); await click('#mineList [data-cancel-yes]'); await b.sleep(300);
    assert(await ev(`return window.__lw.db.reservations.find(r=>r.id.slice(0,8).toUpperCase()===${JSON.stringify(code)}).status`) === 'cancelled', 'not cancelled');
  });
  await R.t('The reservation reaches the organiser view (demo, same phone): active orders and packing list change', async () => {
    await scan('?lang=en', '#product=demo-honey');
    await click('#n-producer'); const before = await ev(`return window.__lw.analyse('demo-auh').orders`);
    await click('#n-visitor'); await ev(`window.__lw.openProduct('demo-honey')`); await b.sleep(200); await click('#btnProdReserve'); await b.sleep(400);
    await click('#n-producer'); await click('#pt-ops');
    const x = await ev(`return [window.__lw.analyse('demo-auh').orders, document.getElementById('packing').textContent]`);
    assert(x[0] === before + 1 && /Sidr honey, 250 g/.test(x[1]), JSON.stringify([before, x[0], x[1].slice(0, 300)]));
    await click('#pt-intel'); assert(/Dedicated trip/.test(await $t('#rescue')) && /Existing producer journey/.test(await $t('#rescue')) && /Wait for more demand/.test(await $t('#rescue')), 'Smart Rescue options missing');
    assert(await ev(`return window.__lw.db.runs.find(r=>r.id==='demo-auh').status`) === 'collecting', 'run moved on its own');
  });
  await R.t('Arabic QR link (no ?lang): opens the same product in Arabic, right to left, and reserves', async () => {
    await scan('?src=qr', '#product=demo-honey');
    const x = await ev(`return [document.documentElement.dir, document.querySelector('#product h2').textContent, document.getElementById('btnProdReserve').textContent, document.getElementById('prodSum').textContent]`);
    assert(x[0] === 'rtl' && x[1] === 'عسل السدر، 250 غرام' && x[2] === 'احجز للاستلام' && /المجموع/.test(x[3]) && /مدينة الاستلام\s*أبوظبي/.test(x[3]) && /مكان الاستلام/.test(x[3]), JSON.stringify(x));
    assert(/ليس دفعًا/.test(await $t('#product .provisional')) && /ليس تأكيدًا للاستلام/.test(await $t('#product .provisional')), await $t('#product .provisional'));
    const before = await resCount(); await click('#btnProdReserve'); await b.sleep(400);
    assert(await resCount() === before + 1 && /تم إرسال الحجز/.test(await $t('#prodDone')) && /رقمك المرجعي/.test(await $t('#prodDone')), await $t('#prodDone'));
  });
  await R.t('Copy link keeps the language; the link a Pilot QR card makes carries mode=pilot; ?mode=pilot opens Pilot', async () => {
    assert(/[?&]lang=ar/.test(await ev(`return document.querySelector('#product [data-copy]').dataset.copy`)), 'lang not kept');
    await ev(`window.LiwaLang.set('en')`); await b.sleep(100);
    assert(/[?&]lang=en/.test(await ev(`return document.querySelector('#product [data-copy]').dataset.copy`)), 'lang en not kept');
    await scan('?mode=pilot&lang=en', '#product=demo-honey');
    const x = await ev(`return [window.__lw.mode, window.__lw.productUrl('x','qr')]`);
    assert(x[0] === 'pilot' && /mode=pilot/.test(x[1]) && /#product=x$/.test(x[1]), JSON.stringify(x));
    assert(/This product is not available here/.test(await $t('#product')), 'demo product shown in pilot');
  });
  await R.t('Missing product: explanation, no Reserve button, useful ways forward, nothing created', async () => {
    await scan('?lang=en', '#product=does-not-exist');
    const t = await $t('#product');
    assert(/This product is not available here\./.test(t) && /Nothing was reserved/.test(t) && !(await ev(`return !!document.getElementById('btnProdReserve')`)), t);
    assert(await ev(`return ['#prodOtherMode','#product [data-sub="runs"]','#product [data-sub="wish"]'].every(s=>document.querySelector(s))`), 'fallbacks missing');
  });
  await R.t('No open run: "Register interest" goes to the city wish with this product; no reservation is made', async () => {
    await scan('?lang=en', '');
    await patchDemo(`db.runs.forEach(r=>{ r.status='completed'; })`); // 'approved' is not used: unviable approved runs are moved back to review
    const before = await resCount();
    await ev(`window.__lw.openProduct('demo-honey')`); await b.sleep(200);
    assert(!(await ev(`return !!document.getElementById('btnProdReserve')`)) && /No run is taking reservations right now/.test(await $t('#product')), await $t('#product'));
    await click('#btnProdInterest');
    const x = await ev(`return [document.getElementById('p-wish').hidden, document.getElementById('wProduct').value]`);
    assert(x[0] === false && x[1] === 'demo-honey' && await resCount() === before, JSON.stringify(x));
  });
  await R.t('Summer product: "Register interest" opens harvest interest for it, never a reservation', async () => {
    await scan('?lang=en', '#product=demo-rutab2');
    assert(/Next summer’s harvest/.test(await $t('#product')) && /estimated AED 70, confirmed at harvest/.test(await $t('#product')) && !(await ev(`return !!document.getElementById('btnProdReserve')`)), await $t('#product'));
    await click('#btnProdInterest');
    assert(await ev(`return [document.getElementById('p-pledge').hidden, document.getElementById('plProduct').value].join()`) === 'false,demo-rutab2', 'pledge not preselected');
  });
  await R.t('Run closes while the page is open: Reserve is refused by the data layer and nothing is created', async () => {
    await scan('?lang=en', '#product=demo-honey');
    const before = await resCount();
    await ev(`const k='liwa365_demo_v2'; const d=JSON.parse(localStorage.getItem(k)) || Object.assign(JSON.parse(JSON.stringify(LIWA_DEMO)), {mode:'demo', version:5}); d.runs.find(r=>r.id==='demo-auh').status='completed'; localStorage.setItem(k, JSON.stringify(d));`); // another tab closed the run; this page was not refreshed
    await click('#btnProdReserve'); await b.sleep(400);
    assert(/no longer taking reservations/.test(await $t('#product')) && await ev(`return JSON.parse(localStorage.getItem('liwa365_demo_v2')).reservations.length`) === before && await ev(`return !!JSON.parse(localStorage.getItem('liwa365_mine_demo')||'[]').length`) === false, await $t('#prodBlock'));
  });
  await R.t('Second reservation on the same run from this phone is not created; it points to My Box', async () => {
    await scan('?lang=en', '#product=demo-honey');
    await click('#btnProdReserve'); await b.sleep(400);
    await ev(`window.__lw.openProduct('demo-khalas')`); await b.sleep(200);
    assert(!(await ev(`return !!document.getElementById('btnProdReserve')`)) && /This phone already has reservation/.test(await $t('#product')), await $t('#product'));
  });
  await R.t('Lost connection: the error is shown, Retry reuses the same code, only one reservation is created', async () => {
    await scan('?lang=en', '#product=demo-khalas');
    const before = await resCount();
    await ev(`const api=window.__lw.api, real=api.createReservation; api.createReservation=async()=>{ api.createReservation=real; throw new Error('Network down.'); };`);
    await click('#btnProdReserve'); await b.sleep(300);
    const x = await ev(`return [document.getElementById('btnProdReserve').textContent, document.getElementById('prodBlock').textContent, JSON.parse(localStorage.getItem('liwa365_mine_demo_pending')||'{}').reservation?.id]`);
    assert(x[0] === 'Retry reservation (safe, no duplicate)' && /Network down/.test(x[1]) && x[2], JSON.stringify(x));
    await click('#btnProdReserve'); await b.sleep(400);
    assert(await resCount() === before + 1 && await ev(`return window.__lw.db.reservations.some(r=>r.id===${JSON.stringify(x[2])})`), 'retry did not reuse the code');
  });
  await R.t('"Add other products to the same run" opens that run with the item already in the box', async () => {
    await scan('?lang=en', '#product=demo-dibs');
    await click('#prodToBox');
    assert(await ev(`return JSON.stringify(window.__lw.cart)`) === '{"demo-dibs":1}' && !(await ev(`return document.getElementById('runDetail').hidden`)), await ev(`return JSON.stringify(window.__lw.cart)`));
  });
  await R.t('Product page fits 320 and 390 px in both languages; the main button is at least 48 px tall', async () => {
    for (const w of [320, 390]) for (const lang of ['en', 'ar']) {
      await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: 760, deviceScaleFactor: 1, mobile: true });
      await scan('?lang=' + lang, '#product=demo-honey');
      const x = await ev(`return [document.documentElement.scrollWidth, document.getElementById('btnProdReserve').getBoundingClientRect().height]`);
      assert(x[0] <= w && x[1] >= 48, `${w} ${lang} ${JSON.stringify(x)}`);
    }
    await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  });
  await R.t('UI 14 Dec: the main action is in reach on arrival (sticky bar), the helper button is hidden on this page, and the bar hides once the real button shows', async () => {
    await scan('?src=qr&lang=en', '#product=demo-honey'); await b.sleep(300);
    const x = await ev(`const s=document.getElementById('prodSticky'), r=s.getBoundingClientRect(), f=document.getElementById('askFab'); return [s.hidden, r.bottom <= innerHeight, Math.round(document.getElementById('prodStickyGo').getBoundingClientRect().height), !!(f && f.getClientRects().length), s.textContent]`);
    assert(x[0] === false && x[1] && x[2] >= 44 && x[3] === false && /AED 90 · 1 × Sidr honey, 250 g/.test(x[4]), JSON.stringify(x));
    await click('#prodStickyGo'); await b.sleep(300);
    const y = await ev(`const r=document.getElementById('btnProdReserve').getBoundingClientRect(); return [document.activeElement.id, r.top >= 0 && r.bottom <= innerHeight, document.getElementById('prodSticky').hidden, window.__lw.db.reservations.length]`);
    assert(y[0] === 'btnProdReserve' && y[1] && y[2] === true, JSON.stringify(y));
    await click('#t-mine'); assert(await ev(`return document.getElementById('askFab').getClientRects().length > 0`), 'helper button should stay on other screens');
  });
  await R.t('UI 14 Dec: the sticky bar does not reserve by itself (it only shows the summary)', async () => {
    await scan('?lang=en', '#product=demo-honey'); const before = await resCount();
    await click('#prodStickyGo'); await b.sleep(200); assert(await resCount() === before, 'sticky bar created a reservation');
  });
  await R.t('UI 14 Dec: Cancel asks once inside the page; "Keep it" keeps the reservation and focus returns to Cancel', async () => {
    await scan('?lang=en', '#product=demo-honey'); await click('#btnProdReserve'); await b.sleep(400);
    const code = await $t('#prodDone .code'); await click('#prodDone [data-sub="mine"]');
    await click('#mineList [data-cancel]');
    assert(await ev(`return document.activeElement.textContent.trim()`) === 'Keep it' && /Cancel this reservation\?/.test(await $t('#mineList')), await $t('#mineList'));
    await click('#mineList [data-cancel-no]');
    const st = await ev(`return window.__lw.db.reservations.find(r=>r.id.slice(0,8).toUpperCase()===${JSON.stringify(code)}).status`);
    assert(st === 'submitted' && await ev(`return document.activeElement.matches('[data-cancel]')`), st);
  });
  await R.t('UI 14 Dec: pack size comes from the product name; a closed run gives no "Retry" advice', async () => {
    await scan('?lang=en', '#product=demo-honey');
    assert(/Pack\s*250 g/.test(await $t('#product .pfacts')), await $t('#product .pfacts'));
    await ev(`const k='liwa365_demo_v2'; const d=JSON.parse(localStorage.getItem(k)) || Object.assign(JSON.parse(JSON.stringify(LIWA_DEMO)), {mode:'demo', version:5}); d.runs.find(r=>r.id==='demo-auh').status='completed'; localStorage.setItem(k, JSON.stringify(d));`);
    await click('#btnProdReserve'); await b.sleep(400);
    const t = await $t('#prodBlock');
    assert(/Nothing was reserved/.test(t) && !/Retry/.test(t) && await ev(`return document.getElementById('btnProdReserve').hidden`) && !(await ev(`return JSON.parse(localStorage.getItem('liwa365_mine_demo_pending')||'{}').reservation`)), t);
  });
  await R.t('UI 14 Dec Arabic: English names and amounts are isolated so they keep their order; the reference box reads right to left until typed', async () => {
    await scan('?lang=ar', '#product=demo-honey'); await click('#btnProdReserve'); await b.sleep(400);
    const line = await ev(`return document.querySelector('#prodDone h3 + p').textContent`);
    // v1.0: the fictional demo names and amounts are now Arabic; a Latin name (as in the pilot) is still isolated
    assert(line.includes('عسل السدر، 250 غرام') && line.includes('90 درهم') && !/[A-Za-z]/.test(line), line);
    const iso = await ev(`const p=document.createElement('p'); p.textContent='Photo approved by Test Maker'; document.getElementById('prodDone').appendChild(p); await new Promise(r=>setTimeout(r,80)); const t=p.textContent; p.remove(); return t`);
    assert(iso === 'صورة وافق عليها ⁨Test Maker⁩', iso);
    await click('#prodDone [data-sub="mine"]');
    const x = await ev(`const i=document.getElementById('refInput'); const a=getComputedStyle(i).direction; i.value='3F9A1C2B'; const b2=getComputedStyle(i).direction; return [i.placeholder, a, b2]`);
    assert(x[0] === 'مثال: ⁨3F9A1C2B⁩' && x[1] === 'rtl' && x[2] === 'ltr', JSON.stringify(x));
  });
  await R.t('UI 14 Dec: header buttons are at least 44 px at 320 and 390 px in both languages, with no sideways scroll', async () => {
    for (const w of [320, 390]) for (const lang of ['en', 'ar']) {
      await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: 760, deviceScaleFactor: 1, mobile: true });
      await scan('?lang=' + lang, '#product=demo-honey');
      const x = await ev(`return [document.documentElement.scrollWidth, ...[...document.querySelectorAll('.top-r button')].filter(e=>e.getClientRects().length).map(e=>Math.min(Math.round(e.getBoundingClientRect().width), Math.round(e.getBoundingClientRect().height)))]`);
      assert(x[0] <= w && x.slice(1).every(v => v >= 44), `${w} ${lang} ${JSON.stringify(x)}`);
    }
    await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  });
  await R.t('v0.7.2: the browser is told not to machine-translate (the site has its own switch); Arabic Demo/Pilot labels are distinct and not clipped at 320 px', async () => {
    await b.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 760, deviceScaleFactor: 1, mobile: true });
    await scan('', '#product=demo-honey');
    const x = await ev(`const h=document.documentElement; return [h.getAttribute('translate'), h.classList.contains('notranslate'), document.querySelector('meta[name=google]')?.content, h.lang, document.getElementById('m-demo').textContent, document.getElementById('m-pilot').textContent, ...['m-demo','m-pilot','langBtn'].map(id=>{const e=document.getElementById(id); return e.scrollWidth <= e.clientWidth + 1;}), document.documentElement.scrollWidth]`);
    assert(x[0] === 'no' && x[1] && x[2] === 'notranslate' && x[3] === 'ar' && x[4] === 'تجريبي' && x[5] === 'مباشر' && x[6] && x[7] && x[8] && x[9] <= 320, JSON.stringify(x));
    await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  });
  await R.t('v0.7.2: "How Liwa365 works" is fully Arabic in Arabic and fully English after switching', async () => {
    await scan('', '');
    await click('#n-about');
    const ar = await ev(`const out=[]; const w=document.createTreeWalker(document.querySelector('#v-about .card'), NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())){ if(n.parentElement.closest('code')) continue; const t=n.nodeValue.trim(); if(/[A-Za-z]{4,}/.test(t) && !/[؀-ۿ]/.test(t)) out.push(t); } return out`);
    assert(ar.length === 0, JSON.stringify(ar));
    await click('#langBtn');
    const en = await ev(`return document.querySelector('#v-about .card').textContent`);
    assert(!/[؀-ۿ]/.test(en) && /The van's position/.test(en) && /only when the numbers work/.test(en), en.slice(0, 200));
  });
  await R.t('No uncaught JavaScript errors during the run', async () => { assert(b.errors.length === 0, b.errors.join(' | ')); });
} finally {
  const out = R.print(); await b.close(); server.kill(); process.exitCode = out.failed ? 1 : 0;
}
