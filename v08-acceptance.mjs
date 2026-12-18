// Liwa365 v0.8 tests (real headless Chrome, demo data): keep a reservation when moving from an app's browser
// (Telegram / Instagram / WhatsApp) to Safari or Chrome, "Find my reservation", the reconfirm wording, the pickup card,
// "the box that makes the trip possible" (demo only) and the calmer read-aloud.
// Run from the repo root:  node tests/v08-acceptance.mjs
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { launch, reporter, assert } from './cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8778, SITE = `http://127.0.0.1:${PORT}/index.html`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', ROOT], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await launch({ port: 9348 });
const R = reporter('Liwa365 · v0.8: keep, find, pickup card, trip maker, voice');
const ev = s => b.evaluate(s);
const $t = sel => ev(`return document.querySelector(${JSON.stringify(sel)})?.textContent || ''`);
const click = async sel => { await ev(`document.querySelector(${JSON.stringify(sel)}).click()`); await b.sleep(250); };
const PROMISE = /Reserve now\. No payment today\. If the run goes ahead, you’ll be asked to reconfirm\./;
const CLIP = `window.__clip=[]; try { Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.__clip.push(t); return Promise.resolve();}}, configurable:true}); } catch(e) {}`;
/** A phone that has never used the app. */
async function scan(query, hash, setup = '') {
  await b.goto(SITE); await ev(`localStorage.clear(); sessionStorage.clear(); ${setup}`);
  await b.goto('about:blank'); await b.goto(SITE + query + hash); await b.sleep(500); await ev(CLIP);
}
/** "Another browser" on the same demo data: this browser's My Box is emptied, the demo database is kept. */
async function otherBrowser(url) {
  await ev(`localStorage.removeItem('liwa365_mine_demo'); localStorage.removeItem('liwa365_mine_demo_pending');`);
  await b.goto('about:blank'); await b.goto(url); await b.sleep(600); await ev(CLIP);
}
async function reserveKhalasDubai() { // the demo story: dates tasted at the festival, Dubai run still short
  await ev(`document.querySelector('input[name=prodRun][value="demo-dxb"]').click()`); await b.sleep(200);
  await click('#btnProdReserve'); await b.sleep(400);
  return ev(`return JSON.parse(localStorage.getItem('liwa365_mine_demo'))[0]`);
}
async function setRun(id, js) { await ev(`const k='liwa365_demo_v2'; const db=JSON.parse(localStorage.getItem(k)); const r=db.runs.find(x=>x.id===${JSON.stringify(id)}); ${js}; localStorage.setItem(k, JSON.stringify(db)); await window.__lw.reload();`); await b.sleep(200); }

try {
  await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });

  await R.t('Reconfirm wording before reserving: product page and run page say "Reserve now. No payment today. If the run goes ahead, you’ll be asked to reconfirm."', async () => {
    await scan('?lang=en', '#product=demo-khalas');
    assert(PROMISE.test(await $t('#product .prod-reserve')), await $t('#product .prod-reserve'));
    await ev(`window.__lw.openRun('demo-auh')`); await b.sleep(200);
    assert(PROMISE.test(await $t('#reserveNote')), await $t('#reserveNote'));
  });
  await R.t('After reserving: the wording is repeated, and "Copy your reference" copies exactly the 8-character reference', async () => {
    await scan('?lang=en', '#product=demo-khalas');
    const m = await reserveKhalasDubai();
    assert(PROMISE.test(await $t('#prodDone')), await $t('#prodDone'));
    await click('#prodDone [data-copyref]');
    assert(await ev(`return window.__clip[0]`) === m.id.slice(0, 8).toUpperCase(), JSON.stringify(await ev(`return window.__clip`)));
  });
  await R.t('Private link: copied link carries the mode, language, ID, key and items; no key is shown for view-only entries', async () => {
    await click('#prodDone [data-copykeep]');
    const url = await ev(`return window.__clip[window.__clip.length-1]`), m = await ev(`return JSON.parse(localStorage.getItem('liwa365_mine_demo'))[0]`);
    assert(url.startsWith(SITE + '?mode=demo&lang=en#keep=' + m.id + '~' + m.tok + '~demo-khalas*1'), url);
  });
  await R.t('Opening the private link in another browser adds the reservation to My Box there, with Cancel; the key is removed from the address bar', async () => {
    const url = await ev(`return window.__clip[window.__clip.length-1]`), id = await ev(`return JSON.parse(localStorage.getItem('liwa365_mine_demo'))[0].id`);
    await otherBrowser(url);
    const x = await ev(`return [location.hash, document.getElementById('p-mine').hidden, document.getElementById('mineNote').textContent, document.getElementById('mineList').textContent, !!document.querySelector('#mineList [data-cancel]')]`);
    assert(x[0] === '' && x[1] === false && /is now in My Box in this browser/.test(x[2]) && x[3].includes(id.slice(0, 8).toUpperCase()) && x[4], JSON.stringify(x));
    assert(/1 × Khalas dates, 1 kg box/.test(await $t('#mineList .pickup-card')), await $t('#mineList .pickup-card'));
  });
  await R.t('The recovered key really works: Cancel from the second browser cancels the reservation (token check)', async () => {
    const id = await ev(`return JSON.parse(localStorage.getItem('liwa365_mine_demo'))[0].id`);
    await click('#mineList [data-cancel]'); await click('#mineList [data-cancel-yes]'); await b.sleep(300);
    assert(await ev(`return window.__lw.db.reservations.find(r=>r.id===${JSON.stringify(id)}).status`) === 'cancelled', 'not cancelled');
  });
  await R.t('Find my reservation by reference: status, pickup card and "Follow it in My Box (view only)" without Cancel or Reconfirm', async () => {
    await scan('?lang=en', '#product=demo-khalas'); const m = await reserveKhalasDubai();
    await ev(`localStorage.removeItem('liwa365_mine_demo')`); await ev(`window.__lw.sub('mine')`); await b.sleep(150);
    await ev(`document.getElementById('refInput').value=${JSON.stringify(m.id.slice(0, 8).toLowerCase())}`); await click('#btnLookup');
    const t = await $t('#lookupOut');
    assert(/reservation · submitted, not yet confirmed/.test(t) && /Pickup card/.test(t) && /Where\s*Dubai · Al Barsha pickup point \(fictional\)/.test(t) && /Confirmed\?\s*Not yet\./.test(t) && /paste your private link/.test(t), t);
    await click('#lookupOut [data-keepview]');
    const x = await ev(`return [document.getElementById('mineList').textContent, !!document.querySelector('#mineList [data-cancel]'), !!document.querySelector('#mineList [data-copykeep]')]`);
    assert(x[0].includes(m.id.slice(0, 8).toUpperCase()) && /View only/.test(x[0]) && !x[1] && !x[2], JSON.stringify(x));
  });
  await R.t('A broken or unknown private link is refused with a clear message, and nothing is added', async () => {
    const m = await ev(`return window.__lw.db.reservations.filter(r=>r.runId==='demo-dxb').slice(-1)[0]`), n = await ev(`return window.__lw.mine.all().length`);
    await ev(`document.getElementById('refInput').value='${SITE}?mode=demo#keep=' + ${JSON.stringify(m.id)} + '~nothex'`); await click('#btnLookup');
    assert(/incomplete/.test(await $t('#lookupOut')), await $t('#lookupOut'));
    await ev(`document.getElementById('refInput').value='${SITE}?mode=demo#keep=demo-nope~${'a'.repeat(48)}'`); await click('#btnLookup');
    assert(/not for a reservation in the current data\. Nothing was added\./.test(await $t('#lookupOut')), await $t('#lookupOut'));
    assert(await ev(`return window.__lw.mine.all().length`) === n, 'something was added');
  });
  await R.t('Full round trip with paste: reserve, copy private link, empty My Box, paste link in Find → Cancel works', async () => {
    await scan('?lang=en', '#product=demo-khalas'); const m = await reserveKhalasDubai();
    await click('#prodDone [data-copykeep]'); const url = await ev(`return window.__clip[window.__clip.length-1]`);
    await ev(`localStorage.removeItem('liwa365_mine_demo')`); await ev(`window.__lw.sub('mine')`); await b.sleep(150);
    await ev(`document.getElementById('refInput').value=${JSON.stringify(url)}`); await click('#btnLookup'); await b.sleep(200);
    assert(/is now in My Box in this browser/.test(await $t('#lookupOut')) && !!(await ev(`return !!document.querySelector('#mineList [data-cancel]')`)), await $t('#lookupOut'));
    await click('#mineList [data-cancel]'); await click('#mineList [data-cancel-yes]'); await b.sleep(300);
    assert(await ev(`return window.__lw.db.reservations.find(r=>r.id===${JSON.stringify(m.id)}).status`) === 'cancelled', 'not cancelled');
  });
  await R.t('In Telegram\'s browser: a clear notice and the private-link button is the main action (receipt and My Box)', async () => {
    await b.send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Telegram-iOS/11.4' });
    await scan('?lang=en', '#product=demo-khalas'); await reserveKhalasDubai();
    const x = await ev(`return [document.querySelector('#prodDone .inapp-note')?.textContent || '', document.querySelector('#prodDone [data-copykeep]').className]`);
    assert(/app's own browser \(Telegram, Instagram, WhatsApp…\)/.test(x[0]) && /primary/.test(x[1]), JSON.stringify(x));
    await ev(`window.__lw.sub('mine')`); await b.sleep(150);
    assert(await ev(`return document.querySelector('#mineList details.keepd').open`) === true, 'details not open in app browser');
    await b.send('Emulation.setUserAgentOverride', { userAgent: '' });
    await scan('?lang=en', '#product=demo-khalas'); await reserveKhalasDubai();
    assert(await ev(`return !document.querySelector('#prodDone .inapp-note')`), 'notice shown in a normal browser');
  });
  await R.t('Pickup card follows the run: not yet → your turn → waiting for organiser → confirmed (green) → run cancelled', async () => {
    await scan('?lang=en', '#product=demo-khalas'); await reserveKhalasDubai(); await ev(`window.__lw.sub('mine')`); await b.sleep(150);
    const st = () => ev(`return [document.querySelector('#mineList .pickup-card .pc-state')?.textContent || '', document.querySelector('#mineList .pickup-card')?.classList.contains('yes')]`);
    let x = await st(); assert(/^Not yet\. The run still needs enough orders/.test(x[0]) && !x[1], JSON.stringify(x));
    await setRun('demo-dxb', `db.reservations.push({id:'t-target', runId:'demo-dxb', items:{'demo-honey':3}, status:'reconfirmed'}); r.status='reconfirmation'; db.reservations.filter(z=>z.runId==='demo-dxb').forEach(z=>z.status='reconfirmed'); const mineId=JSON.parse(localStorage.getItem('liwa365_mine_demo'))[0].id; db.reservations.find(z=>z.id===mineId).status='submitted'`);
    x = await st(); assert(/Your turn/.test(x[0]), JSON.stringify(x));
    await click('#mineList [data-reconfirm]'); await b.sleep(300);
    x = await st(); assert(/You reconfirmed\. Now the organiser approves the run\./.test(x[0]), JSON.stringify(x));
    await setRun('demo-dxb', `r.status='scheduled'`);
    x = await st(); assert(/^Yes\. Your pickup is confirmed\./.test(x[0]) && x[1] === true, JSON.stringify(x));
    await setRun('demo-dxb', `r.status='cancelled'`);
    x = await st(); assert(/This run was cancelled\. Nothing to collect and nothing to pay\./.test(x[0]), JSON.stringify(x));
  });
  await R.t('Trip maker (demo): after 1 × Khalas on the Dubai run, one Sidr honey from another maker is suggested, 79% → 100%, total AED 45 → AED 135, before any change', async () => {
    await scan('?lang=en', '#product=demo-khalas'); const m = await reserveKhalasDubai();
    const t = await $t('#prodDone .tripmaker'), eng = await ev(`return LF.tripMaker(window.__lw.db.runs.find(r=>r.id==='demo-dxb'), window.__lw.db.reservations.filter(r=>r.runId==='demo-dxb'), window.__lw.db.products, ${JSON.stringify(m.id)})`);
    assert(/Demo run · optional/.test(t) && /This honey could make the trip possible/.test(t) && /Add 1 × Sidr honey, 250 g from Sidr apiary C \(fictional\), another Liwa maker/.test(t), t);
    assert(eng.product.id === 'demo-honey' && eng.beforePct === 79 && eng.afterPct === 100 && /Dates only\s*AED 45\s*Dubai run at 79%/.test(t) && /Dates \+ Sidr honey\s*AED 135\s*Dubai run at 100%/.test(t), JSON.stringify([eng, t]));
    // Trip Receipt: two makers whose routes meet at one pickup point; "Keep my dates only" is a full-size button next to Add
    assert(/Your maker\s*Date farm A \(fictional\)/.test(t) && /Another Liwa maker\s*Sidr apiary C \(fictional\)/.test(t) && /One pickup point\s*Dubai\s*Al Barsha pickup point \(fictional\)/.test(t), t);
    const bt = await ev(`const a=document.querySelector('#prodDone [data-tmadd]'), k=document.querySelector('#prodDone [data-tmno]'), ra=a.getBoundingClientRect(), rk=k.getBoundingClientRect(); return [a.textContent, k.textContent, Math.round(ra.width), Math.round(rk.width), Math.round(ra.height), Math.round(rk.height), k.classList.contains('small')]`);
    assert(bt[0] === 'Add Sidr honey to my box' && bt[1] === 'Keep my dates only' && bt[2] === bt[3] && bt[4] === bt[5] && bt[4] >= 44 && !bt[6], JSON.stringify(bt));
    assert(/Pickup isn’t confirmed until the organiser approves it\. No payment today\./.test(t) && !/world first|van ran/i.test(t), t);
    assert(JSON.stringify(await ev(`return window.__lw.db.reservations.find(r=>r.id===${JSON.stringify(m.id)}).items`)) === '{"demo-khalas":1}', 'reservation changed before Add');
  });
  await R.t('Trip maker: Add keeps the same reference, adds exactly one honey, and the run reaches its estimated target (not a confirmed delivery)', async () => {
    const m = await ev(`return JSON.parse(localStorage.getItem('liwa365_mine_demo'))[0]`), n = await ev(`return window.__lw.db.reservations.length`);
    await click('#prodDone [data-tmadd]'); await b.sleep(500);
    const x = await ev(`const r=window.__lw.db.reservations.find(r=>r.id===${JSON.stringify(m.id)}); return [window.__lw.db.reservations.length, r.items, r.status, window.__lw.journey('demo-dxb').pct, window.__lw.db.runs.find(r=>r.id==='demo-dxb').status, document.querySelector('#prodDone .code').textContent]`);
    assert(x[0] === n && JSON.stringify(x[1]) === '{"demo-khalas":1,"demo-honey":1}' && x[2] === 'submitted' && x[3] === 100 && x[4] === 'collecting' && x[5] === m.id.slice(0, 8).toUpperCase(), JSON.stringify(x));
    const t = await $t('#prodDone');
    assert(/Added: 1 × Sidr honey, 250 g\./.test(t) && /79% → 100% of the estimated target/.test(t) && /Target reached\. Awaiting producer review\./.test(t) && /One purchase from one Liwa maker can help another maker’s order reach the city\./.test(t) && /Dates \+ Sidr honey\s*AED 135/.test(t) && /no real van/.test(t) && /AED 135 to pay on pickup/.test(t), t);
    assert(/1 × Sidr honey, 250 g/.test(await ev(`window.__lw.sub('mine'); return document.querySelector('#mineList .pickup-card').textContent`)), 'pickup card not updated');
  });
  await R.t('Trip maker hides when it does not apply: Abu Dhabi (one item cannot close the gap), target already reached, "Keep my dates only", and Pilot mode', async () => {
    await scan('?lang=en', '#product=demo-khalas'); await click('#btnProdReserve'); await b.sleep(400); // default run: Abu Dhabi
    assert(await ev(`return !document.querySelector('#prodDone .tripmaker')`), 'shown on Abu Dhabi');
    await scan('?lang=en', '#product=demo-khalas'); await reserveKhalasDubai();
    await click('#prodDone [data-tmno]'); assert(await ev(`return !document.querySelector('#prodDone .tripmaker')`), '"Keep my dates only" did not hide it');
    assert(/Kept as it is\. Nothing was added\./.test(await $t('#prodDone')) && JSON.stringify(await ev(`return JSON.parse(localStorage.getItem('liwa365_mine_demo'))[0].items`)) === '{"demo-khalas":1}', 'keep changed the box');
    await scan('?lang=en', '#product=demo-khalas'); const m = await reserveKhalasDubai();
    await setRun('demo-dxb', `db.reservations.push({id:'test-extra', runId:'demo-dxb', items:{'demo-honey':3}, status:'submitted'})`); await ev(`window.__lw.openProduct('demo-khalas')`); await b.sleep(200);
    assert(await ev(`return !document.querySelector('#prodDone .tripmaker')`), 'shown after the target was reached');
    assert(await ev(`return typeof window.__lw.api.addItemDemo`) === 'function' && m.id, 'setup');
    await ev(`await window.__lw.setMode('pilot')`); await b.sleep(200);
    assert(await ev(`return typeof window.__lw.api.addItemDemo`) === 'undefined', 'pilot data layer can change reservations');
  });
  await R.t('Trip maker on the run page receipt too (box of 1 × Khalas on Dubai)', async () => {
    await scan('?lang=en', ''); await ev(`window.__lw.openRun('demo-dxb')`); await b.sleep(200);
    await click('[data-add="demo-khalas:1"]'); await click('#btnReserve'); await b.sleep(600); await ev(`document.getElementById('sealClose').click()`);
    const t = await $t('#resDone');
    assert(/This honey could make the trip possible/.test(t) && PROMISE.test(t) && !!(await ev(`return !!document.querySelector('#resDone [data-copykeep]')`)), t.slice(0, 500));
    await click('#resDone [data-tmadd]'); await b.sleep(500);
    assert(/Added: 1 × Sidr honey, 250 g\./.test(await $t('#resDone')) && /1 × Sidr honey, 250 g/.test(await $t('#resDone .rc')), await $t('#resDone'));
  });
  await R.t('Arabic: reconfirm wording, trip maker, private-link buttons, pickup card and Find my reservation are in Arabic', async () => {
    await scan('', '#product=demo-khalas'); await reserveKhalasDubai();
    const t = await $t('#prodDone');
    assert(/احجز الآن\. لا دفع اليوم\./.test(t) && /هذا العسل قد يجعل الرحلة ممكنة/.test(t) && /أضف عسل السدر إلى صندوقي/.test(t) && /أكتفي بالتمر فقط/.test(t) && /التمر فقط/.test(t) && /رحلة دبي عند 79%/.test(t) && /منتِج آخر من ليوا/.test(t) && /نقطة استلام البرشاء \(خيالية\)/.test(t) && /انسخ رقمك المرجعي/.test(t), t);
    await ev(`window.__lw.sub('mine')`); await b.sleep(200);
    const mb = await $t('#p-mine');
    assert(/بطاقة الاستلام/.test(mb) && /ماذا تستلم/.test(mb) && /ليس بعد\./.test(mb) && /ابحث عن حجزي/.test(mb), mb.slice(0, 600));
    const left = await ev(`const out=[]; for (const sel of ['#mineList .pickup-card dt','#mineList .pc-state','#prodDone .tripmaker h4']) document.querySelectorAll(sel).forEach(e=>{ if(!/[؀-ۿ]/.test(e.textContent)) out.push(e.textContent); }); return out`);
    assert(left.length === 0, JSON.stringify(left));
  });
  await R.t('No horizontal overflow at 320 px on the receipt with the trip maker, and on My Box with the pickup card', async () => {
    await b.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 760, deviceScaleFactor: 1, mobile: true });
    await scan('?lang=en', '#product=demo-khalas'); await reserveKhalasDubai();
    const a = await ev(`return document.documentElement.scrollWidth`);
    await ev(`window.__lw.sub('mine')`); await b.sleep(200); await ev(`document.querySelector('#mineList details.keepd').open=true`);
    const c = await ev(`return document.documentElement.scrollWidth`);
    assert(a <= 320 && c <= 320, JSON.stringify([a, c]));
    await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  });
  await R.t('Calmer read-aloud: slower default rate, a remembered "Slower" option, long text read sentence by sentence, short text in one piece', async () => {
    await scan('?lang=en', '');
    await ev(`window.__spoken=[]; speechSynthesis.getVoices=()=>[{lang:'en-GB',name:'Daniel'},{lang:'ar-001',name:'Majed'}]; speechSynthesis.speak=u=>{window.__spoken.push([u.text,u.lang,u.rate]);}; speechSynthesis.cancel=()=>{}; Object.defineProperty(speechSynthesis,'speaking',{get:()=>false, configurable:true});`);
    await ev(`window.__lw.openRun('demo-auh')`); await b.sleep(200); await click('#runHead .speak');
    const s1 = await ev(`return window.__spoken.slice()`);
    assert(s1.length >= 1 && s1.every(x => Math.abs(x[2] - 0.92) < 0.001), JSON.stringify(s1));
    await click('#askFab'); await b.sleep(150);
    const o = await ev(`return [document.getElementById('askSpeedLbl').textContent, [...document.querySelectorAll('#askSpeedSel option')].map(x=>x.textContent)]`);
    assert(o[0] === 'Reading speed' && JSON.stringify(o[1]) === '["Normal (calm)","Slower"]', JSON.stringify(o));
    await ev(`const s=document.getElementById('askSpeedSel'); s.value='slow'; s.dispatchEvent(new Event('change'))`); await click('#askClose');
    await ev(`window.__spoken=[]`); await click('#runHead .speak');
    const s2 = await ev(`return window.__spoken.slice()`);
    assert(s2.every(x => Math.abs(x[2] - 0.75) < 0.001) && await ev(`return localStorage.getItem('liwa365_speech_speed')`) === 'slow', JSON.stringify(s2));
    const ch = await ev(`return [LiwaAssist.chunks('Short one. Two.'), LiwaAssist.chunks('A'.repeat(150) + '. ' + 'B'.repeat(150) + '. ' + 'C'.repeat(30) + '.')]`);
    assert(ch[0].length === 1 && ch[1].length === 2 && ch[1].join(' ').replace(/\s/g, '').length === 333, JSON.stringify(ch.map(c => c.map(x => x.length))));
  });
  await R.t('v0.8.1 countdown: run cards, run page and product page show "Orders close in N days" with the date, from the same rule', async () => {
    await scan('?lang=en', '', `window.__lwToday='2026-12-17T10:00:00+04:00'`); await ev(`window.__lwToday='2026-12-17T10:00:00+04:00'; window.__lw.sub('runs'); await window.__lw.reload()`); await b.sleep(200);
    const cards = await ev(`return [...document.querySelectorAll('#runList .run .cutoff')].map(e=>e.textContent.trim())`);
    assert(cards.length === 3 && /^Orders close in 27 days\s*Wed, 13 Jan 2027$/.test(cards[0]), JSON.stringify(cards));
    await ev(`window.__lw.openRun('demo-auh')`); await b.sleep(200);
    assert(/Orders close in 27 days/.test(await $t('#runHead')) && /Orders close 3 days before the run/.test(await $t('#runHead')), await $t('#runHead'));
    await ev(`window.__lw.openProduct('demo-honey')`); await b.sleep(200);
    assert(/Order deadline\s*Orders close in 27 days\s*Wed, 13 Jan 2027/.test(await $t('#prodSum')), await $t('#prodSum'));
    await ev(`window.__lwToday='2027-01-13T12:00:00+04:00'; window.__lw.openProduct('demo-honey')`); await b.sleep(200);
    assert(/Orders close today at 23:59/.test(await $t('#prodSum')), await $t('#prodSum'));
    await ev(`window.__lwToday='2027-01-14T08:00:00+04:00'; window.__lw.openProduct('demo-honey')`); await b.sleep(200);
    assert(/Order deadline passed/.test(await $t('#prodSum')) && !!(await ev(`return !!document.getElementById('btnProdReserve')`)), 'passed state wrong');
    await ev(`delete window.__lwToday`);
  });
  await R.t('v0.8.1 photo first: product page opens with the picture (labelled illustration in demo, real photo when the maker has one), then pack, price, maker and pickup city', async () => {
    await scan('?lang=en', '#product=demo-honey');
    const x = await ev(`const c=document.querySelector('#product .product-card'); return [c.firstElementChild.className, c.querySelector('figcaption').textContent, [...c.querySelectorAll('.pfacts dt')].map(d=>d.textContent).join('|'), c.querySelector('.pfacts').textContent]`);
    assert(/prod-media art/.test(x[0]) && x[1] === 'Illustration, not a photo of the product' && x[2] === 'Pack|Price|Made by|Pickup in' && /Pickup in\s*Abu Dhabi · Sat, 16 Jan 2027/.test(x[3]), JSON.stringify(x));
    await ev(`const k='liwa365_demo_v2'; const db=JSON.parse(localStorage.getItem(k)) || Object.assign(JSON.parse(JSON.stringify(LIWA_DEMO)), {mode:'demo', version:5}); db.producers.find(p=>p.id==='demo-apiary-c').photoUrl='https://example.org/hive.jpg'; localStorage.setItem(k, JSON.stringify(db)); await window.__lw.reload();`); await b.sleep(200);
    const y = await ev(`const c=document.querySelector('#product .product-card'); return [c.querySelector('.prod-media img')?.getAttribute('src'), c.querySelector('figcaption').textContent]`);
    assert(y[0] === 'https://example.org/hive.jpg' && y[1] === 'Photo from Sidr apiary C (fictional)', JSON.stringify(y));
    await ev(`const k='liwa365_demo_v2'; const db=JSON.parse(localStorage.getItem(k)) || Object.assign(JSON.parse(JSON.stringify(LIWA_DEMO)), {mode:'demo', version:5}); db.producers.find(p=>p.id==='demo-apiary-c').photoUrl='javascript:alert(1)'; localStorage.setItem(k, JSON.stringify(db)); await window.__lw.reload();`); await b.sleep(200);
    assert(await ev(`return !document.querySelector('#product .prod-media img')`), 'non-https photo shown');
  });
  await R.t('v0.8.1 rutab reminder: summer product offers a calendar file and a WhatsApp note to yourself, says nothing is sent automatically; also after registering interest', async () => {
    await scan('?lang=en', '#product=demo-rutab2');
    const t = await $t('#product .remind');
    assert(/Remind me when rutab is in season/.test(t) && /does not collect phone numbers or send messages/.test(t), t);
    await ev(`window.__dl=null; const o=URL.createObjectURL; URL.createObjectURL=bl=>{ window.__blob=bl; return o.call(URL,bl); }; HTMLAnchorElement.prototype.click=function(){ window.__dl=this.download; };`);
    await click('#product [data-remind-ics]'); await b.sleep(200);
    const ics = await ev(`return [window.__dl, await window.__blob.text()]`);
    assert(ics[0] === 'liwa-rutab-season-reminder.ics' && /DTSTART:20\d\d0701T050000Z/.test(ics[1]) && /Fresh rutab\\, 2 kg/.test(ics[1]), JSON.stringify(ics).slice(0, 300));
    await ev(`window.__open=[]; window.open=(u)=>{window.__open.push(u)}`); await click('#product [data-remind-wa]');
    assert(/^https:\/\/wa\.me\/\?text=Reminder%20from%20Liwa365/.test(await ev(`return window.__open[0]`)), await ev(`return window.__open[0]`));
    assert(await ev(`return window.__lw.db.pledges.length`) === await ev(`return LIWA_DEMO.pledges.length`), 'a reminder created data');
    await click('#btnProdInterest'); await click('#btnPledge'); await b.sleep(300);
    assert(/Remind me when rutab is in season/.test(await $t('#plRemind')), await $t('#plRemind'));
  });
  await R.t('v0.8.1 Arabic: countdown, photo caption, fact labels and reminder are in Arabic', async () => {
    await scan('', '#product=demo-honey', `window.__lwToday='2026-12-17T10:00:00+04:00'`); await ev(`window.__lwToday='2026-12-17T10:00:00+04:00'; window.__lw.openProduct('demo-honey')`); await b.sleep(250);
    const t = await $t('#product');
    assert(/تُغلق الطلبات بعد 27 يومًا/.test(t) && /رسم توضيحي، وليس صورة للمنتج/.test(t) && /الاستلام في/.test(t) && /آخر موعد للطلب/.test(t), t.slice(0, 500));
    await ev(`window.__lw.openProduct('demo-rutab2')`); await b.sleep(200);
    assert(/ذكّرني عندما يحين موسم الرطب/.test(await $t('#product')) && /أضف إلى تقويمي/.test(await $t('#product')), await $t('#product .remind'));
    await ev(`delete window.__lwToday`);
  });
  await R.t('No uncaught JavaScript errors during the run', async () => { assert(b.errors.length === 0, b.errors.join(' | ')); });
} finally {
  const out = R.print(); await b.close(); server.kill(); process.exitCode = out.failed ? 1 : 0;
}
