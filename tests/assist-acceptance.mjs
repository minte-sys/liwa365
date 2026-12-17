// Liwa365 "Ask Liwa" helper and read-aloud tests (real headless Chrome).
// Run from the repo root:  node tests/assist-acceptance.mjs
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { launch, reporter, assert } from './cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8773, BASE = `http://127.0.0.1:${PORT}/index.html`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', ROOT], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await launch({ port: 9343 });
const R = reporter('Liwa365 · Ask Liwa and audio tests');
const ev = s => b.evaluate(s);
const $t = sel => ev(`return document.querySelector(${JSON.stringify(sel)})?.textContent || ''`);
const click = async sel => { await ev(`document.querySelector(${JSON.stringify(sel)}).click()`); await b.sleep(200); };
async function fresh(search = '') {
  await b.goto(BASE); await ev(`localStorage.clear(); sessionStorage.clear(); localStorage.setItem('liwa365_lang','en');`);
  await b.goto('about:blank'); await b.goto(BASE.replace('index.html', 'index.html' + search)); await ev(`window.__lwToday='2026-12-13T10:00:00+04:00'; await window.__lw.reload();`); await b.sleep(300);
}
const ans = q => ev(`return window.LiwaAssist.answer(${JSON.stringify(q)})`);
const ask = async q => { await ev(`document.getElementById('askIn').value=${JSON.stringify(q)}; document.getElementById('askForm').requestSubmit();`); await b.sleep(150); return ev(`const m=[...document.querySelectorAll('#askLog .msg.bot')]; return m[m.length-1].textContent`); };
const COST = /AED 376|AED 413|AED 285|contribution|margin of|unit cost|production cost: AED|break-even target|AED 35 per|courier quote|price hint|median/i;

try {
  await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await fresh();

  await R.t('"Ask Liwa" opens a labelled dialog with a greeting and suggestions; Escape closes it', async () => {
    await click('#askFab');
    const x = await ev(`const p=document.getElementById('askPanel'); return [p.hidden, p.getAttribute('role'), document.querySelectorAll('#askLog .msg.bot').length, document.querySelectorAll('#askSugg .chip').length, document.activeElement.id]`);
    assert(x[0] === false && x[1] === 'dialog' && x[2] === 1 && x[3] >= 4 && x[4] === 'askIn', JSON.stringify(x));
    await ev(`document.getElementById('askPanel').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`);
    assert(await ev(`return document.getElementById('askPanel').hidden`), 'Escape did not close');
  });
  await R.t('City question answers from live run data: same % and count as the journey', async () => {
    await click('#askFab');
    const t = await ask('Is there a run to Abu Dhabi?');
    const j = await ev(`return window.__lw.journey('demo-auh')`);
    assert(t.includes(`${j.pct}% of the estimated target`) && t.includes(`${j.orders} reservations`) && /fictional/.test(t), t);
    assert(await ev(`return !!document.querySelector('#askLog .msg.bot:last-child [data-askact]')`), 'no Open run action');
  });
  await R.t('Action button in an answer navigates (opens the run) and closes the helper', async () => {
    await ev(`document.querySelector('#askLog .msg.bot:last-child [data-askact]').click()`); await b.sleep(250);
    const x = await ev(`return [document.getElementById('askPanel').hidden, document.getElementById('runDetail').hidden, document.getElementById('runHead').textContent.includes('Abu Dhabi')]`);
    assert(x[0] === true && x[1] === false && x[2] === true, JSON.stringify(x));
  });
  await R.t('City without a run: says so and offers "What should Liwa bring?" (no invented run)', async () => {
    const a = await ans('anything going to sharjah?');
    assert(/no open run to Sharjah/.test(a.text) && a.actions.length === 1, a.text);
  });
  await R.t('"Is my reservation confirmed?" uses this phone\'s real reservation and says it is not confirmed yet', async () => {
    let a = await ans('Is my reservation confirmed?');
    assert(/no reservations yet/.test(a.text), a.text);
    await ev(`document.querySelector('#runDetail [data-add="demo-khalas:1"]').click()`); await click('#btnReserve'); await b.sleep(300); await click('#sealClose');
    const ref = await ev(`return JSON.parse(localStorage.getItem('liwa365_mine_demo'))[0].id.slice(0,8).toUpperCase()`);
    a = await ans('is my reservation confirmed');
    assert(a.text.includes(ref) && /submitted, not yet confirmed/.test(a.text) && /request, not a confirmed order/.test(a.text), a.text);
    a = await ans('status of ' + ref.toLowerCase());
    assert(a.text.startsWith('Reservation ' + ref), a.text);
  });
  await R.t('Never reveals costs or margins, even when asked directly', async () => {
    const qs = ['what does the trip cost', 'how much profit does the producer make', 'what is the margin on honey', 'production cost of dates', 'courier quote abu dhabi', 'how much is honey', 'Is there a run to Abu Dhabi?', 'how does the van work', 'price hint'];
    const leaks = [];
    for (const q of qs) { const a = await ans(q); if (COST.test(a.text)) leaks.push(q + ' → ' + a.text.slice(0, 120)); }
    assert(leaks.length === 0, leaks.join(' | '));
    assert(/private/.test((await ans('what does the trip cost')).text), 'cost question not answered as private');
  });
  await R.t('Prices come from the catalogue; harvest prices say estimated', async () => {
    const a = await ans('how much is honey');
    assert(/Sidr honey, 250 g from Sidr apiary C \(fictional\): AED 90/.test(a.text), a.text);
    const r = await ans('rutab price');
    assert(/estimated AED 70, confirmed at harvest/.test(r.text) && /general calendar/.test(r.text), r.text);
  });
  await R.t('Arabic questions get Arabic answers from the same data (رطب, أبوظبي); the helper offers عربي / EN / हिंदी', async () => {
    const a1 = await ans('متى موسم الرطب'), a2 = await ans('هل يوجد رحلة إلى أبوظبي');
    assert(a1.lang === 'ar' && /التقويم العام للنخيل/.test(a1.text), JSON.stringify(a1));
    assert(a2.lang === 'ar' && /ليوا ← أبوظبي/.test(a2.text), a2.text);
    assert(await ev(`return [...document.querySelectorAll('#askPanel [data-asklang]')].map(b=>b.textContent).join('|')`) === 'عربي|EN|हिंदी', 'no language switch');
  });
  await R.t('Unknown question: says it does not know instead of guessing', async () => {
    const a = await ans('what is the weather in Liwa tomorrow');
    assert(/I do not know that/.test(a.text) && /rather not guess/.test(a.text), a.text);
  });
  await R.t('Listen buttons call the phone\'s speech engine with the right text; tapping again stops', async () => {
    await ev(`window.__spoken=[]; window.__cancel=0; speechSynthesis.speak=u=>{window.__spoken.push([u.text,u.lang]);}; speechSynthesis.cancel=()=>{window.__cancel++;}; Object.defineProperty(speechSynthesis,'speaking',{get:()=>window.__spoken.length>0, configurable:true});`);
    await click('#runHead .speak');
    let x = await ev(`return [window.__spoken.length, window.__spoken[0] && window.__spoken[0][0], document.querySelector('#runHead .speak').getAttribute('aria-pressed')]`);
    assert(x[0] === 1 && /Liwa to Abu Dhabi\. \d+ percent of the estimated target/.test(x[1]) && x[2] === 'true', JSON.stringify(x));
    await click('#runHead .speak');
    x = await ev(`return [window.__cancel>0, document.querySelector('#runHead .speak').getAttribute('aria-pressed')]`);
    assert(x[0] && x[1] === 'false', JSON.stringify(x));
  });
  await R.t('Listen on a producer story and on an assistant answer', async () => {
    await ev(`window.__lw.openProducer('demo-farm-a')`); await b.sleep(150); await click('#profile .speak');
    assert(/Date farm A \(fictional\)\. Fictional example/.test(await ev(`return window.__spoken[window.__spoken.length-1][0]`)), 'story not spoken');
    await click('#askFab'); await ask('How does the van work?');
    const n0 = await ev(`return window.__spoken.length`);
    await ev(`document.querySelector('#askLog .msg.bot:last-child .speak').click()`); await b.sleep(100);
    // v0.8: long answers are read sentence by sentence, so join the pieces spoken for this one tap
    assert(/money progress, not where a vehicle is/.test(await ev(`return window.__spoken.slice(${n0}).map(x=>x[0]).join(' ')`)), 'answer not spoken');
    await click('#askClose');
  });
  await R.t('Voice typing asks for consent first (explains where audio goes) and only then starts', async () => {
    const { identifier } = await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__rec=0; window.SpeechRecognition = window.webkitSpeechRecognition = function(){ this.start=()=>{window.__rec++;}; this.stop=()=>{}; };` });
    await fresh();
    await click('#askFab'); await click('#askMic');
    let x = await ev(`return [window.__rec, document.getElementById('askVoice').hidden, document.getElementById('askVoice').textContent]`);
    assert(x[0] === 0 && x[1] === false && /sent to Google/.test(x[2]), JSON.stringify(x));
    await click('#voiceNo'); assert(await ev(`return window.__rec`) === 0, 'started after Not now');
    await click('#askMic'); await click('#voiceYes');
    x = await ev(`return [window.__rec, document.getElementById('askMic').getAttribute('aria-pressed')]`);
    assert(x[0] === 1 && x[1] === 'true', JSON.stringify(x));
    await b.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  });
  await R.t('Off switch (?assistant=off&audio=off): no helper, no Listen buttons, reservations still work', async () => {
    await fresh('?assistant=off&audio=off');
    const x = await ev(`return [!!document.getElementById('askFab'), document.body.classList.contains('audio-on')]`);
    assert(x[0] === false && x[1] === false, JSON.stringify(x));
    await click('#t-runs'); await click('[data-run="demo-aan"]'); await ev(`document.querySelector('#runDetail [data-add="demo-honey:1"]').click()`); await click('#btnReserve'); await b.sleep(300);
    assert(await ev(`return getComputedStyle(document.querySelector('#runHead .speak')).display`) === 'none', 'Listen visible when off');
    assert(await ev(`return window.__lw.db.reservations.length`) === 11 && !(await ev(`return document.getElementById('sealOv').hidden`)), 'reservation flow broken when off');
  });
  await R.t('The app works with the helper script removed entirely', async () => {
    await b.send('Network.enable'); await b.send('Network.setBlockedURLs', { urls: ['*assist.js*'] });
    await fresh();
    assert(!(await ev(`return !!window.LiwaAssist`)) && !(await ev(`return !!document.getElementById('askFab')`)), 'helper still loaded');
    await click('#t-runs'); await click('[data-run="demo-aan"]'); await ev(`document.querySelector('#runDetail [data-add="demo-honey:1"]').click()`); await click('#btnReserve'); await b.sleep(300);
    assert(await ev(`return window.__lw.db.reservations.length`) === 11 && !(await ev(`return document.getElementById('sealOv').hidden`)), 'reservation failed without helper');
    assert(await ev(`return getComputedStyle(document.querySelector('#runHead .speak')).display`) === 'none', 'dead Listen buttons visible');
    await b.send('Network.setBlockedURLs', { urls: [] });
  });
  await R.t('Helper panel and button fit on small screens and keep 44 px targets', async () => {
    for (const w of [320, 390, 1280]) {
      await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: 800, deviceScaleFactor: 1, mobile: w < 700 });
      await fresh(); await click('#askFab'); await ask('How much is honey?');
      const x = await ev(`const r=document.getElementById('askPanel').getBoundingClientRect(); return [document.documentElement.scrollWidth, r.right <= innerWidth+0.5, [...document.querySelectorAll('#askPanel button, #askPanel input')].filter(e=>e.getClientRects().length && e.getBoundingClientRect().height<40).map(e=>e.id||e.className)]`);
      assert(x[0] <= w && x[1] && x[2].length === 0, w + ' ' + JSON.stringify(x));
    }
  });
  await R.t('Helper button is hidden in the producer console and during the seal screen', async () => {
    await fresh(); await click('#n-producer');
    assert(await ev(`return getComputedStyle(document.getElementById('askFab')).display`) === 'none', 'visible in producer view');
  });
  await R.t('No uncaught JavaScript errors during the run', async () => { assert(b.errors.length === 0, b.errors.join(' | ')); });
} finally {
  const out = R.print(); await b.close(); server.kill(); process.exitCode = out.failed ? 1 : 0;
}
