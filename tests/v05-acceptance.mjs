// Liwa365 v0.5 acceptance tests (real headless Chrome): Intelligence, Smart Rescue, Fair Share,
// "What should Liwa bring?", proposed runs, Pack-Seal-Join, profiles, QR cards, Oasis, onboarding, privacy, mobile.
// Run from the repo root:  node tests/v05-acceptance.mjs
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { launch, reporter, assert } from './cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8771, BASE = `http://127.0.0.1:${PORT}/index.html`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', ROOT], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await launch({ port: 9341 });
const R = reporter('Liwa365 · v0.5 acceptance tests');
const ev = s => b.evaluate(s);
const $t = sel => ev(`return document.querySelector(${JSON.stringify(sel)})?.textContent || ''`);
const click = async sel => { await ev(`document.querySelector(${JSON.stringify(sel)}).click()`); await b.sleep(250); };
async function fresh(hash = '', search = '') {
  await b.goto(BASE); await ev(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem('liwa365_lang','en');`);
  await b.goto('about:blank'); await b.goto(BASE.replace('index.html', 'index.html' + search) + hash); await ev(`window.__lwToday='2026-12-13T10:00:00+04:00'; await window.__lw.reload();`); await b.sleep(300);
}
async function producer(runId, tab) {
  await click('#n-producer');
  if (runId) { await ev(`const s=document.getElementById('pRun'); s.value='${runId}'; s.dispatchEvent(new Event('change'));`); await b.sleep(150); }
  if (tab) await click('#pt-' + tab);
}
async function addItems(list) { for (const k of list) await ev(`document.querySelector('#runDetail [data-add="${k}"]').click()`); await b.sleep(150); }
const run = id => ev(`return window.__lw.db.runs.find(r=>r.id==='${id}')`);
const viewport = (w, h = 844) => b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 });
/** Edit the stored demo dataset directly (test set-up only), then reload. */
async function patchDemo(js) { await ev(`const k='liwa365_demo_v2'; const db=JSON.parse(localStorage.getItem(k)) || Object.assign(JSON.parse(JSON.stringify(LIWA_DEMO)), {mode:'demo', version:5}); ${js}; localStorage.setItem(k, JSON.stringify(db)); await window.__lw.reload();`); await b.sleep(200); }

try {
  await viewport(390);
  await fresh();

  /* ---------- Tier 1: console, Intelligence, Smart Rescue ---------- */
  await R.t('Producer console has five tabs; Overview answers: what opportunity, is it worthwhile, what next', async () => {
    await producer('demo-auh');
    const tabs = await ev(`return [...document.querySelectorAll('.ptabs [role=tab]')].map(t=>t.textContent)`);
    assert(JSON.stringify(tabs) === JSON.stringify(['Overview', 'Intelligence', 'Finance', 'Operations', 'Harvest']), JSON.stringify(tabs));
    const t = await $t('#ovNext');
    assert(/What opportunity\?/.test(t) && /Is it worthwhile\?/.test(t) && /What next\?/.test(t), t);
    assert(/Abu Dhabi · Better alternative available/.test(t), t.slice(0, 200));
  });
  await R.t('Tabs switch by click and by arrow keys; only one panel is visible', async () => {
    await click('#pt-finance');
    let vis = await ev(`return ['overview','intel','finance','ops','harvest'].filter(x=>!document.getElementById('pp-'+x).hidden)`);
    assert(JSON.stringify(vis) === '["finance"]', JSON.stringify(vis));
    await ev(`document.getElementById('pt-finance').focus(); document.querySelector('.ptabs').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}))`); await b.sleep(100);
    vis = await ev(`return [['ops', !document.getElementById('pp-ops').hidden], document.getElementById('pt-ops').getAttribute('aria-selected'), document.activeElement.id]`);
    assert(vis[0][1] === true && vis[1] === 'true' && vis[2] === 'pt-ops', JSON.stringify(vis));
  });
  await R.t('Every Intelligence recommendation shows its reasons; assumptions and missing information are listed', async () => {
    await click('#pt-intel');
    const r = await ev(`return [...document.querySelectorAll('#recs .rec-card')].map(c=>({why:c.querySelectorAll('ul.why li').length, more:[...c.querySelectorAll('details.more summary')].map(s=>s.textContent)}))`);
    assert(r.length >= 5 && r.every(x => x.why >= 1), JSON.stringify(r));
    assert(r.some(x => x.more.some(m => /Assumptions/.test(m))) && r.some(x => x.more.some(m => /Missing information/.test(m))), JSON.stringify(r));
  });
  await R.t('Smart Rescue compares dedicated, journey, courier and wait with the engine\'s numbers (fictional demo)', async () => {
    const d = await ev(`return [...document.querySelectorAll('#rescue .ropt')].map(o=>[o.dataset.mode||'wait', o.querySelector('.pill').textContent, o.innerText.replace(/\\s+/g,' ')])`);
    assert(d.length === 4, JSON.stringify(d.map(x => x[0])));
    const [ded, jou, cou, wait] = d;
    assert(ded[0] === 'dedicated' && /Current/.test(ded[1]) && /Short/.test(ded[1]) && /Fulfilment cost AED 376/.test(ded[2]) && /Left after fulfilment AED -90.7/.test(ded[2]), ded[2]);
    assert(jou[0] === 'journey' && /Covers/.test(jou[1]) && /Fulfilment cost AED 80/.test(jou[2]) && /Left after fulfilment AED 205.3/.test(jou[2]), jou[2]);
    assert(cou[0] === 'courier' && /Fulfilment cost AED 210/.test(cou[2]) && /addresses/.test(cou[2]), cou[2]);
    assert(/Wait for more demand/.test(wait[2]) && /About 3 more/.test(wait[2]), wait[2]);
    const eng = await ev(`const db=window.__lw.db; const r=db.runs.find(x=>x.id==='demo-auh'); const c=LF.compareFulfilment(r, db.reservations.filter(x=>x.runId==='demo-auh'), db.products.filter(p=>p.season==='now')); return c.options.map(o=>o.fulfilmentCost)`);
    assert(JSON.stringify(eng) === '[376,80,210]', JSON.stringify(eng));
  });
  await R.t('Switching to the journey updates finances and the visitor journey; early stage keeps its status', async () => {
    const before = await ev(`return window.__lw.journey('demo-auh').pct`);
    await click('#rescue [data-switch="journey"]'); await b.sleep(200);
    const r = await run('demo-auh'), a = await ev(`return window.__lw.analyse('demo-auh')`);
    assert(r.fulfilment === 'journey' && r.status === 'collecting' && a.fixed === 80 && a.target === 88 && a.breakEven === true, JSON.stringify([r.fulfilment, r.status, a.fixed, a.target, a.breakEven]));
    const after = await ev(`return window.__lw.journey('demo-auh').pct`);
    assert(before === 68 && after === 100, JSON.stringify([before, after]));
    assert(/Existing producer journey/.test(await $t('#decision')), 'decision mode label');
  });
  await R.t('Switching after reconfirmation is a material change: back to producer review, reconfirmations reset (two taps)', async () => {
    await fresh();
    await patchDemo(`const r=db.runs.find(x=>x.id==='demo-auh'); r.status='reconfirmation'; r.fulfilment='journey'; db.reservations.filter(x=>x.runId==='demo-auh').slice(0,3).forEach(x=>x.status='reconfirmed');`);
    await producer('demo-auh', 'intel');
    assert(/goes back to producer review/.test(await $t('#rescue')), 'warning missing');
    assert((await run('demo-auh')).status === 'reconfirmation', 'set-up: not in reconfirmation');
    await click('#rescue [data-switch="courier"]');
    assert((await run('demo-auh')).fulfilment === 'journey', 'switched on first tap');
    await click('#rescue [data-switch="courier"]'); await b.sleep(200);
    const r = await run('demo-auh'), n = await ev(`return window.__lw.db.reservations.filter(x=>x.runId==='demo-auh' && x.status==='reconfirmed').length`);
    assert(r.fulfilment === 'courier' && r.status === 'producer_review' && n === 0 && /reconfirm under the new terms/.test(r.statusNote), JSON.stringify([r.fulfilment, r.status, n, r.statusNote]));
  });
  await R.t('Options that were not entered cannot be selected; removing the selected journey falls back to a dedicated trip', async () => {
    await fresh(); await producer('demo-aan', 'intel');
    const t = await ev(`return [document.querySelector('#rescue [data-switch="journey"]'), document.querySelector('#rescue [data-switch="courier"]') != null, document.querySelector('#rescue .ropt[data-mode="journey"]').textContent]`);
    assert(t[0] === null && t[1] === true && /No existing journey entered/.test(t[2]), JSON.stringify(t));
    let err = ''; try { await ev(`await window.__lw.api.setFulfilment('demo-aan','journey')`); } catch (e) { err = String(e.message || e); }
    assert(/not been entered/.test(err), 'adapter accepted an unentered option: ' + err);
    await producer('demo-auh', 'intel'); await click('#rescue [data-switch="journey"]');
    await click('#pt-finance'); await ev(`document.querySelector('#pp-finance details.edit').open=true; document.getElementById('f-journeyConfirmed').checked=false;`); await click('#btnSaveCosts'); await b.sleep(200);
    const r = await run('demo-auh');
    assert(r.fulfilment === 'dedicated' && !r.journeyConfirmed, JSON.stringify([r.fulfilment, r.journeyConfirmed]));
  });

  /* ---------- Fair Share ---------- */
  await R.t('Fair Share: every method reconciles to the shared cost after rounding; negatives are highlighted', async () => {
    await fresh(); await producer('demo-auh', 'finance');
    for (const m of ['equal', 'contribution', 'quantity', 'weight']) {
      await click(`[data-share-method="${m}"]`);
      const x = await ev(`const db=window.__lw.db; const r=db.runs.find(x=>x.id==='demo-auh'); const fs=LF.fairShare(r, db.reservations.filter(x=>x.runId==='demo-auh'), db.products.filter(p=>p.season==='now'), '${m}'); return [fs.available, Math.round(fs.rows.reduce((t,r)=>t+r.allocated,0)*100), Math.round(fs.shared*100), document.querySelectorAll('#fairShare tr.negrow').length, fs.rows.filter(r=>r.negative).length, document.getElementById('fairShare').textContent.includes('= shared cost')]`);
      assert(x[0] && x[1] === x[2] && x[3] === x[4] && x[5], m + ' ' + JSON.stringify(x));
    }
    await click('[data-share-method="equal"]');
    assert((await ev(`return document.querySelectorAll('#fairShare tr.negrow').length`)) >= 1 && /would carry more cost than their products contribute/.test(await $t('#fairShare')), 'equal split negative not flagged');
  });
  await R.t('Fair Share manual split must total 100%; then reconciles', async () => {
    await click('[data-share-method="manual"]');
    const ids = await ev(`return [...document.querySelectorAll('#fairShare [data-manual]')].map(i=>i.dataset.manual)`);
    assert(ids.length === 4, JSON.stringify(ids));
    const set = async vals => { for (let i = 0; i < ids.length; i++) { await ev(`const el=document.querySelector('[data-manual="${ids[i]}"]'); el.value='${vals[i]}'; el.dispatchEvent(new Event('change',{bubbles:true}))`); await b.sleep(60); } };
    await set([40, 30, 20, 5]);
    assert(/add up to 95%/.test(await $t('#fairShare')), await $t('#fairShare'));
    await set([40, 30, 20, 10]);
    assert(/= shared cost/.test(await $t('#fairShare')), 'manual 100% not reconciled');
  });

  /* ---------- Reverse marketplace + proposed run ---------- */
  await R.t('"What should Liwa bring?": needs a category, saves interest (not a reservation), shows in My Box', async () => {
    await fresh(); await click('#n-visitor'); await click('.wish-teaser [data-sub="wish"]');
    await ev(`document.getElementById('wCity').value='Al Ain'; document.getElementById('wCity').dispatchEvent(new Event('change'))`);
    await click('#btnWish');
    assert(/Choose what you would like/.test(await $t('#wBlock')), 'no category accepted');
    await click('[data-wcat="honey"]'); await ev(`document.getElementById('wQty').value='3'; document.getElementById('wPrice').value='80'`);
    await click('#btnWish'); await b.sleep(200);
    const w = await ev(`return window.__lw.db.pledges.filter(p=>p.kind==='wish' && p.city==='Al Ain')`);
    assert(w.length === 1 && w[0].category === 'honey' && w[0].qty === 3 && w[0].status === 'interest', JSON.stringify(w));
    assert(/not a reservation/.test(await $t('#wDone')), await $t('#wDone'));
    assert(/Honey · 3 boxes from 1 person/.test(await $t('#wStats')) && !/80/.test(await $t('#wStats')), await $t('#wStats'));
    await click('#t-mine'); assert(/City wish/.test(await $t('#mineList')), 'not in My Box');
  });
  await R.t('Retrying the same wish never duplicates it', async () => {
    const r = await ev(`const api=window.__lw.api; const id=LiwaData.uuid(), tok=LiwaData.token(); const a=await api.createWish({id, city:'Dubai', category:'dates', qty:1, window:'any', tok}); const b2=await api.createWish({id, city:'Dubai', category:'dates', qty:1, window:'any', tok}); const db=await api.load(); return [a,b2,db.pledges.filter(p=>p.id===id).length]`);
    assert(JSON.stringify(r) === '["created","exists",1]', JSON.stringify(r));
  });
  await R.t('Producer sees aggregated wishes with the price median; withdrawn wishes drop out', async () => {
    await producer(null, 'intel');
    const t = await $t('#wishes');
    assert(/Al Ain/.test(t) && /AED 80/.test(t), t.slice(0, 300));
    const id = await ev(`return JSON.parse(localStorage.getItem('liwa365_mine_demo')).find(m=>m.type==='wish').id`);
    await click('#n-visitor'); await click('#t-mine'); await click(`[data-withdraw="${id}"]`); await b.sleep(200);
    await producer(null, 'intel');
    assert(!/Al Ain/.test(await $t('#wishes')), 'withdrawn wish still counted');
  });
  await R.t('Organiser can propose a run from demand; visitors see it labelled as proposed; it still needs review and approval', async () => {
    await ev(`document.querySelector('#wishes details.edit').open=true; document.getElementById('pr-city').value='Sharjah / Northern Emirates'; document.getElementById('pr-city').dispatchEvent(new Event('change'))`);
    await click('#pr-save'); assert(/Choose a proposed date/.test(await $t('#prBlock')), 'no date accepted');
    await ev(`document.getElementById('pr-date').value='2027-02-20'`); await click('#pr-save'); await b.sleep(200);
    const r = await ev(`return window.__lw.db.runs.find(x=>x.city==='Sharjah / Northern Emirates')`);
    assert(r && r.proposed === true && r.status === 'collecting' && r.oneWayKm === 370, JSON.stringify(r));
    await click('#n-visitor'); await click('#t-runs');
    assert(/Proposed run:/.test(await ev(`return [...document.querySelectorAll('#runList .run')].find(c=>c.textContent.includes('Sharjah')).textContent`)), 'not labelled');
  });

  /* ---------- Pack, Seal & Join ---------- */
  await R.t('Pack-Seal-Join appears only after the reservation is saved, with its real reference and producer count', async () => {
    await fresh(); await click('#t-runs'); await click('[data-run="demo-aan"]');
    await addItems(['demo-khalas:1', 'demo-honey:1', 'demo-sadu:1']); await click('#btnReserve'); await b.sleep(400);
    const x = await ev(`const m=JSON.parse(localStorage.getItem('liwa365_mine_demo'))[0]; return [document.getElementById('sealOv').hidden, document.getElementById('sealStep').textContent, m.id.slice(0,8).toUpperCase(), window.__lw.db.reservations.some(r=>r.id===m.id), document.getElementById('sealJoin').textContent]`);
    assert(x[0] === false && x[1].includes(x[2]) && x[3] === true, JSON.stringify(x.slice(0, 4)));
    assert(/3 producers/.test(x[4]) && /Your reservation has brought Liwa a little closer to your city\./.test(x[4]), x[4]);
    await click('#sealSkip'); assert(await ev(`return document.getElementById('sealOv').hidden`), 'skip did not close');
  });
  await R.t('If saving fails, nothing is sealed and the error says the reservation is kept for a safe retry', async () => {
    await click('#runBack'); await click('[data-run="demo-dxb"]'); await addItems(['demo-dibs:1']);
    await ev(`window.__lw.api.createReservation = async () => { throw new Error('Network down (test).'); }`);
    await click('#btnReserve'); await b.sleep(300);
    const x = await ev(`return [document.getElementById('sealOv').hidden, document.getElementById('resBlock').textContent]`);
    assert(x[0] === true && /Network down/.test(x[1]) && /not be added twice/.test(x[1]), JSON.stringify(x));
  });
  await R.t('Reaching the target shows the milestone and says approval and reconfirmation are still needed', async () => {
    await fresh(); await producer('demo-auh', 'intel'); await click('#rescue [data-switch="courier"]');
    await click('#n-visitor'); await click('#t-runs');
    // courier 35/order: 6 orders are viable; switch back to dedicated, then add a big order to cross 100%
    await ev(`await window.__lw.api.setFulfilment('demo-auh','dedicated'); await window.__lw.reload();`);
    await click('[data-run="demo-auh"]'); await addItems(['demo-honey:1', 'demo-honey:1', 'demo-honey:1', 'demo-honey:1', 'demo-honey:1']);
    await click('#btnReserve'); await b.sleep(400);
    const t = await $t('#sealJoin');
    assert(/The estimated target is reached/.test(t) && /not a confirmed delivery/.test(t) && /reconfirms/.test(t), t);
    assert((await run('demo-auh')).status === 'collecting', 'reaching the target changed the run status');
    await click('#sealClose');
  });
  await R.t('Reduced motion: the seal shows its final state with no animation', async () => {
    await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await fresh(); await click('#t-runs'); await click('[data-run="demo-aan"]'); await addItems(['demo-khalas:1']); await click('#btnReserve'); await b.sleep(300);
    const x = await ev(`const ov=document.getElementById('sealOv'); return [ov.classList.contains('still'), getComputedStyle(ov.querySelector('.seal')).animationName]`);
    assert(x[0] === true && x[1] === 'none', JSON.stringify(x));
    await b.send('Emulation.setEmulatedMedia', { features: [] }); await click('#sealClose');
  });

  /* ---------- Box, journey clarity, UX fixes ---------- */
  await R.t('Sticky box summary shows accurate counts on mobile; the box is not a cart page', async () => {
    await fresh(); await click('#t-runs'); await click('[data-run="demo-dxb"]'); await addItems(['demo-khalas:1', 'demo-khalas:1', 'demo-dibs:1']);
    const t = await ev(`const s=document.getElementById('boxSticky'); return [s.hidden, s.textContent.replace(/\\s+/g,' '), getComputedStyle(s).position]`);
    assert(t[0] === false && /3 items · 2 producers · AED 120/.test(t[1]) && t[2] === 'sticky', JSON.stringify(t));
  });
  await R.t('Journey explains the van is financial progress; copy-link sits next to share', async () => {
    const t = await $t('#runHead');
    assert(/financial progress/.test(t) && /not a vehicle location/.test(t), t.slice(0, 200));
    assert(await ev(`return !!document.querySelector('#runHead [data-copy]') && !!document.querySelector('#runHead [data-share]')`), 'copy link missing');
  });
  await R.t('Progress drop after a cancellation or cost change is explained to returning visitors', async () => {
    await click('#runBack'); await click('[data-run="demo-auh"]'); await click('#runBack');
    await patchDemo(`db.runs.find(x=>x.id==='demo-auh').otherFixed=200;`);
    await click('[data-run="demo-auh"]');
    assert(/Progress went down from 68% to/.test(await $t('#runHead')), await $t('#runHead'));
  });
  await R.t('Harvest prices say "estimated … confirmed at harvest"; the success message clears after withdrawing', async () => {
    await fresh(); await click('#t-pledge');
    assert(/estimated AED 70, confirmed at harvest/.test(await $t('#plProduct')) && !/now AED/.test(await $t('#plProduct')), await $t('#plProduct'));
    await click('#btnPledge'); await b.sleep(200); assert(/Interest registered/.test(await $t('#plDone')), 'no success');
    const id = await ev(`return JSON.parse(localStorage.getItem('liwa365_mine_demo'))[0].id`);
    await click(`#myHarvest [data-withdraw="${id}"]`); await b.sleep(200);
    assert((await $t('#plDone')) === '', 'success message still shown: ' + await $t('#plDone'));
  });

  /* ---------- Profiles, QR, Oasis ---------- */
  await R.t('QR link opens the producer profile; saving the producer links it into Palm to Home', async () => {
    await fresh('#producer=demo-apiary-c', '?src=qr');
    const t = await $t('#profile');
    assert(!(await ev(`return document.getElementById('p-profile').hidden`)) && /Sidr apiary C/.test(t) && /Fictional example/.test(t) && /fictional/.test(t), t.slice(0, 200));
    await click('[data-save-producer="demo-apiary-c"]');
    assert(JSON.stringify(await ev(`return JSON.parse(localStorage.getItem('liwa365_mine_demo_saved'))`)) === '["demo-apiary-c"]', 'not saved');
    await click('#t-pledge'); assert(/Sidr apiary C/.test(await $t('#savedProd')) && /Producer updates: none published/.test(await $t('#savedProd')), await $t('#savedProd'));
  });
  await R.t('Festival QR card (v0.7: one per product) has the required text and a QR code that decodes to the product page URL', async () => {
    await producer(null, 'ops');
    await ev(`const s=document.getElementById('qrSel'); s.value='demo-khalas'; s.dispatchEvent(new Event('change'))`);
    const t = await $t('#qrPreview');
    assert(/Tasted it here\? Get it again in your city\./.test(t) && /Khalas dates, 1 kg box/.test(t) && /Date farm A/.test(t) && /Liwa365/.test(t) && /DEMO/.test(t), t);
    await ev(readFileSync(resolve(ROOT, 'tests/vendor/jsQR.js'), 'utf8') + '; window.__jsQR = jsQR; return 1');
    // Draw the QR's own path straight onto a canvas (no image decoding, which differs between Chrome builds), then read it with jsQR.
    const url = await ev(`const svg=document.querySelector('#qrPreview svg.qr'); const vb=svg.viewBox.baseVal.width, S=400, k=S/vb;
      const c=document.createElement('canvas'); c.width=c.height=S; const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,S,S);
      g.setTransform(k,0,0,k,0,0); g.fillStyle='#000'; for (const p of svg.querySelectorAll('path')) g.fill(new Path2D(p.getAttribute('d')));
      const d=g.getImageData(0,0,S,S); const r=window.__jsQR(d.data,S,S); return r ? r.data : null`);
    assert(url === BASE.replace('index.html', 'index.html') + '?src=qr#product=demo-khalas', String(url));
  });
  await R.t('Living Oasis: one palm per producer, sized by real participation, with honest labels; empty pilot handled', async () => {
    await fresh();
    const x = await ev(`return [document.querySelectorAll('#oasisArt .opalm').length, window.__lw.db.producers.length, document.getElementById('oasisNote').textContent]`);
    assert(x[0] === x[1] && x[0] === 4 && /fictional/.test(x[2]) && /no real trees are planted/.test(x[2]), JSON.stringify(x));
    await ev(`document.querySelector('#oasisArt .opalm').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await b.sleep(200); assert(!(await ev(`return document.getElementById('p-profile').hidden`)), 'palm does not open profile');
    await click('#m-pilot'); await click('#t-discover');
    assert(/Waiting for the first producer/.test(await $t('#oasisArt')) && /No producers have joined/.test(await $t('#oasisNote')), await $t('#oasisNote'));
  });

  /* ---------- Onboarding ---------- */
  await R.t('Empty pilot: guided setup with progress, errors beside the input, and save-and-resume', async () => {
    await click('#n-producer');
    assert(/Start the guided setup/.test(await $t('#ovNext')), await $t('#ovNext'));
    await click('#ovNext [data-ptab="ops"]');
    assert(await ev(`return document.querySelector('.ob-progress').getAttribute('aria-valuenow')`) === '0', 'progress');
    await click('#sp-save');
    assert(/Enter the producer's name/.test(await $t('#sp-name-err')) && await ev(`return document.getElementById('sp-name').getAttribute('aria-invalid')`) === 'true', 'inline error');
    await ev(`const el=document.getElementById('sp-story'); el.value='Half-typed story'; el.dispatchEvent(new Event('input',{bubbles:true}))`);
    await click('#pt-overview'); await click('#n-visitor'); await click('#n-producer'); await click('#pt-ops');
    assert(await ev(`return document.getElementById('sp-story').value`) === 'Half-typed story', 'draft not resumed');
    await ev(`document.getElementById('sp-name').value='Pilot producer'`); await click('#sp-save'); await b.sleep(200);
    assert(await ev(`return document.querySelector('.ob-progress').getAttribute('aria-valuenow')`) === '1', 'progress did not advance');
    assert(await ev(`return document.getElementById('sp-story').value`) === '', 'draft not cleared after save');
  });

  /* ---------- Privacy and layout ---------- */
  await R.t('Visitor views never show costs, margins, fulfilment cost or price expectations', async () => {
    await fresh();
    const pages = [];
    const grab = async n => pages.push([n, await ev(`return document.getElementById('v-visitor').innerText`)]);
    await grab('discover'); await click('#t-runs'); await click('[data-run="demo-auh"]'); await grab('run');
    await click('.back[data-sub="discover"]') ; await click('[data-producer="demo-farm-a"]'); await grab('profile');
    await click('#t-discover'); await click('.wish-teaser [data-sub="wish"]'); await grab('wish');
    const bad = pages.filter(([, t]) => /contribution|unit cost|production cost|margin|AED 376|AED 413|fulfilment cost|price hint/i.test(t)).map(x => x[0]);
    assert(bad.length === 0, bad.join(', '));
  });
  for (const w of [320, 390, 768, 1280]) {
    await R.t(`No horizontal overflow at ${w}px (new panels and producer tabs)`, async () => {
      await viewport(w, 900); await fresh();
      const out = [];
      const chk = async name => { const x = await ev(`return document.documentElement.scrollWidth`); if (x > w) out.push(name + ':' + x); };
      await click('.wish-teaser [data-sub="wish"]'); await chk('wish');
      await click('#t-discover'); await click('[data-producer="demo-farm-a"]'); await chk('profile');
      await click('#n-producer'); for (const t of ['overview', 'intel', 'finance', 'ops', 'harvest']) { await click('#pt-' + t); await chk('producer-' + t); }
      assert(out.length === 0, out.join(', '));
    });
  }
  await R.t('Tap targets in the new controls are at least 40 px tall (WCAG 2.2 AA minimum is 24 px)', async () => {
    await viewport(390); await fresh(); await click('.wish-teaser [data-sub="wish"]');
    let small = await ev(`return [...document.querySelectorAll('#p-wish button, #p-wish select, #p-wish input')].filter(e=>e.getClientRects().length && e.getBoundingClientRect().height<40).map(e=>e.id||e.className)`);
    await click('#n-producer'); await click('#pt-intel');
    small = small.concat(await ev(`return [...document.querySelectorAll('.ptabs button, #rescue button, #recs .btn')].filter(e=>e.getClientRects().length && e.getBoundingClientRect().height<40).map(e=>e.id||e.textContent)`));
    assert(small.length === 0, JSON.stringify(small));
  });
  await R.t('No uncaught JavaScript errors during the run', async () => { assert(b.errors.length === 0, b.errors.join(' | ')); });
} finally {
  const out = R.print(); await b.close(); server.kill(); process.exitCode = out.failed ? 1 : 0;
}
