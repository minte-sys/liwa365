// Liwa365 v0.6 language tests (real headless Chrome): Arabic default, Arabic / English website switch,
// Ask Liwa in Arabic, English and Hindi, read-aloud voices, cost privacy in every language, reservation flow in Arabic.
// Run from the repo root:  node tests/lang-acceptance.mjs
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { launch, reporter, assert } from './cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8775, BASE = `http://127.0.0.1:${PORT}/index.html`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', ROOT], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await launch({ port: 9345 });
const R = reporter('Liwa365 · languages (Arabic, English, Hindi)');
const ev = s => b.evaluate(s);
const $t = sel => ev(`return document.querySelector(${JSON.stringify(sel)})?.textContent || ''`);
const click = async sel => { await ev(`document.querySelector(${JSON.stringify(sel)}).click()`); await b.sleep(250); };
/** Fresh visit with NO saved language (so the default applies), optional ?query. */
async function fresh(search = '', setup = '') {
  await b.goto(BASE); await ev(`localStorage.clear(); sessionStorage.clear(); ${setup}`);
  await b.goto('about:blank'); await b.goto(BASE.replace('index.html', 'index.html' + search)); await ev(`window.__lwToday='2026-12-13T10:00:00+04:00'; await window.__lw.reload();`); await b.sleep(400);
}
const ans = (q, lang) => ev(`return window.LiwaAssist.answer(${JSON.stringify(q)}${lang ? `, {lang:'${lang}'}` : ''})`);
// Private figures in the demo (trip costs, targets, unit costs, margins) and words that only appear with costs.
const COST = /AED 376|AED 413|AED 285|AED 303|AED 448|AED 492|contribution|margin of|unit cost|production cost: AED|break-even|price hint|median|مساهمة|هامش ربح|التعادل|मुनाफ़ा AED/i;
const pctAuh = () => ev(`return window.__lw.journey('demo-auh').pct`);

try {
  await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });

  await R.t('First visit with no saved choice opens in Arabic, right to left, with an obvious "English" button', async () => {
    await fresh();
    const x = await ev(`return [document.documentElement.lang, document.documentElement.dir, document.getElementById('langBtn').textContent, document.querySelector('#t-runs span').textContent, document.title]`);
    assert(x[0] === 'ar' && x[1] === 'rtl' && x[2] === 'English' && x[3] === 'الرحلات' && /ليوا365/.test(x[4]), JSON.stringify(x));
    assert(/تذوّقته في ليوا؟ استلمه في مدينتك/.test(await $t('#p-discover')) && /سجّل اهتمامك برطب الصيف/.test(await $t('#p-discover')), 'discover not Arabic');
  });
  await R.t('One tap on "English" shows the English site exactly as before; the choice is remembered after reload', async () => {
    await click('#langBtn');
    let x = await ev(`return [document.documentElement.lang, document.documentElement.dir, document.getElementById('langBtn').textContent, document.querySelector('#t-runs span').textContent]`);
    assert(x[0] === 'en' && x[1] === 'ltr' && x[2] === 'عربي' && x[3] === 'Runs', JSON.stringify(x));
    assert(/Tasted it in Liwa\? Pick it up in your city\./.test(await $t('#p-discover')) && !/[؀-ۿ]/.test(await $t('#p-discover')), 'Arabic left on the English page');
    await b.reload(); await b.sleep(400);
    x = await ev(`return [document.documentElement.lang, localStorage.getItem('liwa365_lang')]`);
    assert(x[0] === 'en' && x[1] === 'en', JSON.stringify(x));
  });
  await R.t('?lang=en in a link (for judges) wins over a saved Arabic choice; ?lang=ar the other way', async () => {
    await fresh('?lang=en', `localStorage.setItem('liwa365_lang','ar');`);
    assert(await ev(`return document.documentElement.lang`) === 'en', 'not English');
    await fresh('?lang=ar', `localStorage.setItem('liwa365_lang','en');`);
    assert(await ev(`return document.documentElement.dir`) === 'rtl', 'not Arabic');
  });
  await R.t('Arabic pages fit 320, 390 and 1280 px without sideways scrolling', async () => {
    for (const w of [320, 390, 1280]) {
      await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: 800, deviceScaleFactor: 1, mobile: w < 700 });
      await fresh();
      for (const s of ['discover', 'runs', 'pledge', 'mine', 'wish']) { await ev(`window.__lw.sub('${s}')`); await b.sleep(150);
        const sw = await ev(`return document.documentElement.scrollWidth`); assert(sw <= w, `${w}px ${s}: ${sw}`); }
      await ev(`window.__lw.openRun('demo-auh')`); await b.sleep(200);
      assert(await ev(`return document.documentElement.scrollWidth`) <= w, w + ' run page');
    }
    await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  });
  await R.t('Live numbers stay correct in Arabic: run card % and reservations match the money engine', async () => {
    await fresh();
    const p = await pctAuh(), n = await ev(`return window.__lw.journey('demo-auh').orders`);
    const card = await ev(`return document.querySelector('#discRuns .run').textContent`);
    assert(card.includes(p + '%') && card.includes('عدد الحجوزات ' + n) && /ليوا ← أبوظبي/.test(card) && /السبت، 16 يناير 2027/.test(card), card.slice(0, 300));
  });
  await R.t('Reservation flow works in Arabic: box, submit, Arabic receipt, saved once on this phone', async () => {
    await fresh();
    await ev(`window.__lw.openRun('demo-auh')`); await b.sleep(250);
    const before = await ev(`return window.__lw.db.reservations.length`);
    await ev(`document.querySelector('#runDetail [data-add="demo-honey:1"]').click()`); await b.sleep(150);
    assert(await $t('#btnReserve') === 'أرسل الحجز', await $t('#btnReserve'));
    await click('#btnReserve'); await b.sleep(900);
    const x = await ev(`return [window.__lw.db.reservations.length, document.getElementById('resDone').textContent, document.getElementById('sealTitle').textContent, JSON.parse(localStorage.getItem('liwa365_mine_demo')).length]`);
    assert(x[0] === before + 1 && /تم إرسال الحجز/.test(x[1]) && x[2] === 'تم ختم صندوقك' && x[3] === 1, JSON.stringify(x).slice(0, 400));
    await ev(`document.getElementById('sealClose').click()`); await ev(`window.__lw.sub('mine')`); await b.sleep(200);
    assert(/حجزك: مُرسَل، غير مؤكد بعد/.test(await $t('#mineList')), await $t('#mineList'));
  });
  await R.t('Switching language while the page is open never changes data: same reservations, same %', async () => {
    const a = await ev(`return [window.__lw.db.reservations.length, window.__lw.journey('demo-auh').pct]`);
    await ev(`window.LiwaLang.set('en')`); await b.sleep(150); await ev(`window.LiwaLang.set('ar')`); await b.sleep(150);
    const c = await ev(`return [window.__lw.db.reservations.length, window.__lw.journey('demo-auh').pct]`);
    assert(JSON.stringify(a) === JSON.stringify(c), JSON.stringify([a, c]));
  });
  await R.t('Ask Liwa opens in Arabic by default; Hindi and English switches change the panel language and direction', async () => {
    await fresh(); await click('#askFab');
    let x = await ev(`const p=document.getElementById('askPanel'); return [p.lang, p.dir, document.getElementById('askTitle').textContent, document.querySelector('#askLog .msg.bot').lang]`);
    assert(x[0] === 'ar' && x[1] === 'rtl' && x[2] === 'اسأل ليوا' && x[3] === 'ar', JSON.stringify(x));
    await click('#askPanel [data-asklang="hi"]');
    x = await ev(`const p=document.getElementById('askPanel'); const m=[...document.querySelectorAll('#askLog .msg.bot')].pop(); return [p.lang, p.dir, m.lang, m.textContent.slice(0,40), document.documentElement.lang]`);
    assert(x[0] === 'hi' && x[1] === 'ltr' && x[2] === 'hi' && /[ऀ-ॿ]/.test(x[3]) && x[4] === 'en', JSON.stringify(x));
    await click('#askPanel [data-asklang="en"]');
    x = await ev(`return [document.getElementById('askPanel').lang, document.getElementById('askTitle').textContent]`);
    assert(x[0] === 'en' && x[1] === 'Ask Liwa', JSON.stringify(x));
    await click('#askClose');
  });
  await R.t('Same question in three languages gives the same live % and reservations', async () => {
    await fresh();
    const p = await pctAuh(), n = await ev(`return window.__lw.journey('demo-auh').orders`);
    const en = await ans('Is there a run to Abu Dhabi?', 'en'), ar = await ans('هل توجد رحلة إلى أبوظبي؟'), hi = await ans('क्या अबू धाबी के लिए कोई रन है?');
    assert(en.lang === 'en' && en.text.includes(p + '%') && en.text.includes(n + ' reservation'), en.text);
    assert(ar.lang === 'ar' && ar.text.includes(p + '%') && ar.text.includes('عدد الحجوزات ' + n), ar.text);
    assert(hi.lang === 'hi' && hi.text.includes(p + '%') && hi.text.includes('अबू धाबी'), hi.text);
  });
  await R.t('Script decides the answer language: Arabic script → Arabic, Devanagari → Hindi, Latin letters → English (unless Hindi is chosen)', async () => {
    const x = [await ans('كم سعر العسل؟'), await ans('शहद कितने का है?'), await ans('How much is honey?'), await ans('honey price', 'hi')];
    assert(x.map(a => a.lang).join() === 'ar,hi,en,hi', x.map(a => a.lang).join());
    assert(x.every(a => /AED 90/.test(a.text)), x.map(a => a.text).join(' | '));
  });
  await R.t('Costs stay private in all three languages (questions about costs, prices, runs, harvest, unknown)', async () => {
    const qs = { en: ['What does the trip cost?', 'What is the margin?', 'Is there a run to Abu Dhabi?', 'How much is honey?', 'When is rutab season?', 'Tell me about producers', 'xyz'],
      ar: ['ما تكلفة الرحلة؟', 'كم الربح؟', 'هل توجد رحلة إلى أبوظبي؟', 'كم سعر العسل؟', 'متى موسم الرطب؟', 'من المنتجين؟', 'سؤال غريب'],
      hi: ['ट्रिप की लागत क्या है?', 'मुनाफ़ा कितना है?', 'क्या अबू धाबी के लिए कोई रन है?', 'शहद कितने का है?', 'रुतब का मौसम कब है?', 'उत्पादक कौन हैं?', 'कुछ अजीब'] };
    const priv = { en: /private to the producers/, ar: /خاصة بالمنتجين/, hi: /निजी/ };
    for (const [l, list] of Object.entries(qs)) for (const q of list) {
      const a = await ans(q, l === 'hi' ? 'hi' : undefined);
      assert(!COST.test(a.text) && !COST.test((a.actions || []).map(x => x.label).join(' ')), `${l} "${q}": ${a.text}`);
      if (/cost|margin|تكلفة|الربح|लागत|मुनाफ़ा/.test(q)) assert(priv[l].test(a.text), `${l} cost question not private: ${a.text}`);
    }
    assert(!COST.test(await ev(`return document.getElementById('v-visitor').textContent`)), 'cost in Arabic visitor page');
  });
  await R.t('Listen buttons in Arabic speak Arabic with an Arabic voice; Hindi with a Hindi voice', async () => {
    await fresh();
    await ev(`window.__spoken=[]; speechSynthesis.getVoices=()=>[{lang:'en-GB',name:'E'},{lang:'ar-SA',name:'A'},{lang:'hi_IN',name:'H'}]; speechSynthesis.speak=u=>{window.__spoken.push([u.text,u.lang]);}; speechSynthesis.cancel=()=>{}; Object.defineProperty(speechSynthesis,'speaking',{get:()=>false, configurable:true});`);
    await ev(`window.__lw.openRun('demo-auh')`); await b.sleep(250);
    await click('#runHead .speak');
    let x = await ev(`return window.__spoken.pop()`);
    assert(x && x[1] === 'ar-SA' && /ليوا إلى أبوظبي/.test(x[0]), JSON.stringify(x));
    assert(/استمع|إيقاف/.test(await $t('#runHead .speak')), 'Listen label not Arabic');
    await ev(`window.LiwaLang.set('hi')`); await b.sleep(150);
    await click('#runHead .speak');
    x = await ev(`return window.__spoken.pop()`);
    assert(x && x[1] === 'hi_IN' && /[ऀ-ॿ]/.test(x[0]), JSON.stringify(x));
    await ev(`window.__lw.sub('pledge')`); await ev(`window.LiwaLang.set('ar')`); await b.sleep(200);
    await click('#timeline .speak');
    x = await ev(`return window.__spoken.pop()`);
    assert(x && /^الشتاء\. اكتشف وسجّل اهتمامك\. موسم المهرجان/.test(x[0]), JSON.stringify(x));
  });
  await R.t('v0.7.3 voices: natural/neural and Gulf Arabic voices are chosen first, Hindi natural voice first, slower Arabic rate; the visitor can pick another voice and it is remembered', async () => {
    await fresh();
    const V = `[{lang:'en-US',name:'Microsoft David'},{lang:'ar-EG',name:'Microsoft Hoda - Arabic (Egypt)'},{lang:'ar-SA',name:'Google العربية'},{lang:'ar-AE',name:'Microsoft Fatima Online (Natural) - Arabic (United Arab Emirates)'},{lang:'hi-IN',name:'Microsoft Kalpana - Hindi (India)'},{lang:'hi-IN',name:'Microsoft Swara Online (Natural) - Hindi (India)'},{lang:'hi-IN',name:'eSpeak Hindi'}]`;
    await ev(`window.__spoken=[]; speechSynthesis.getVoices=()=>${V}; speechSynthesis.speak=u=>{window.__spoken.push([u.text,u.lang,u.rate]);}; speechSynthesis.cancel=()=>{}; Object.defineProperty(speechSynthesis,'speaking',{get:()=>false, configurable:true});`);
    const x = await ev(`return [LiwaAssist.pickVoice('ar').name, LiwaAssist.pickVoice('hi').name]`);
    assert(/Fatima Online \(Natural\)/.test(x[0]) && /Swara Online \(Natural\)/.test(x[1]), JSON.stringify(x));
    await ev(`window.__lw.openRun('demo-auh')`); await b.sleep(200); await click('#runHead .speak');
    const s1 = await ev(`return window.__spoken.pop()`);
    assert(s1 && s1[1] === 'ar-AE' && s1[2] < 1, JSON.stringify(s1));
    await click('#askFab'); await b.sleep(150);
    const opts = await ev(`return [document.getElementById('askVPick').hidden, [...document.querySelectorAll('#askVoiceSel option')].map(o=>o.value), document.getElementById('askVoiceLbl').textContent]`);
    assert(opts[0] === false && /Fatima/.test(opts[1][0]) && /Hoda/.test(opts[1][2]) && opts[2] === 'صوت القراءة', JSON.stringify(opts));
    await ev(`const s=document.getElementById('askVoiceSel'); s.value='Google العربية'; s.dispatchEvent(new Event('change'))`);
    assert(await ev(`return LiwaAssist.pickVoice('ar').name`) === 'Google العربية' && await ev(`return localStorage.getItem('liwa365_voice_ar')`) === 'Google العربية', 'choice not remembered');
    await click('#askPanel [data-asklang="hi"]'); await b.sleep(100);
    assert(/Swara/.test(await ev(`return document.getElementById('askVoiceSel').value`)), 'Hindi picker not first natural');
    await click('#askClose');
    await ev(`window.LiwaLang.set('ar')`); await b.sleep(150);
  });
  await R.t('v0.7.4 iPhone voices: Apple joke and Eloquence voices are never chosen or offered; Premium/Enhanced first, then the standard voice (Samantha, Majed, Lekha)', async () => {
    await fresh();
    const V = `[{lang:'en-GB',name:'Rocko (English (UK))',voiceURI:'com.apple.eloquence.en-GB.Rocko'},{lang:'en-GB',name:'Eddy (English (UK))',voiceURI:'com.apple.eloquence.en-GB.Eddy'},{lang:'en-US',name:'Albert',voiceURI:'com.apple.speech.synthesis.voice.Albert'},{lang:'en-US',name:'Zarvox',voiceURI:'com.apple.speech.synthesis.voice.Zarvox'},{lang:'en-US',name:'Bubbles',voiceURI:'com.apple.speech.synthesis.voice.Bubbles'},{lang:'en-US',name:'Samantha',voiceURI:'com.apple.voice.compact.en-US.Samantha',default:true},
      {lang:'ar-001',name:'Majed',voiceURI:'com.apple.voice.compact.ar-001.Maged'},{lang:'hi-IN',name:'Lekha',voiceURI:'com.apple.voice.compact.hi-IN.Lekha'},{lang:'hi-IN',name:'Grandpa (Hindi (India))',voiceURI:'com.apple.eloquence.hi-IN.Grandpa'}]`;
    await ev(`speechSynthesis.getVoices=()=>${V};`);
    let x = await ev(`return ['en','ar','hi'].map(l=>LiwaAssist.pickVoice(l)?.name)`);
    assert(JSON.stringify(x) === '["Samantha","Majed","Lekha"]', JSON.stringify(x));
    await ev(`const v=speechSynthesis.getVoices(); speechSynthesis.getVoices=()=>v.concat([{lang:'en-US',name:'Samantha (Enhanced)',voiceURI:'com.apple.voice.enhanced.en-US.Samantha'},{lang:'ar-001',name:'Majed (Enhanced)',voiceURI:'com.apple.voice.enhanced.ar-001.Maged'},{lang:'en-GB',name:'Serena (Premium)',voiceURI:'com.apple.voice.premium.en-GB.Serena'}]);`);
    x = await ev(`return ['en','ar','hi'].map(l=>LiwaAssist.pickVoice(l)?.name)`);
    assert(JSON.stringify(x) === '["Serena (Premium)","Majed (Enhanced)","Lekha"]', JSON.stringify(x));
    await ev(`window.LiwaLang.set('en')`); await click('#askFab'); await b.sleep(150);
    const opts = await ev(`return [...document.querySelectorAll('#askVoiceSel option')].map(o=>o.value)`);
    assert(opts[0] === 'Serena (Premium)' && !opts.some(o => /Rocko|Eddy|Albert|Zarvox|Bubbles|Grandpa/.test(o)), JSON.stringify(opts));
    await click('#askClose'); await ev(`window.LiwaLang.set('ar')`); await b.sleep(150);
  });
  await R.t('No Arabic or Hindi voice on the phone: nothing is spoken and the visitor is told so in their language', async () => {
    await ev(`window.__spoken=[]; speechSynthesis.getVoices=()=>[{lang:'en-US',name:'E'}];`);
    await ev(`window.__lw.openRun('demo-auh')`); await b.sleep(200);
    await click('#runHead .speak');
    const x = await ev(`return [window.__spoken.length, document.getElementById('toast').textContent]`);
    assert(x[0] === 0 && /لا يوجد صوت العربية/.test(x[1]), JSON.stringify(x));
  });
  await R.t('Voice typing listens in the chosen language (ar-AE, hi-IN, en-GB)', async () => {
    const { identifier } = await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__langs=[]; window.SpeechRecognition = window.webkitSpeechRecognition = function(){ this.start=()=>{window.__langs.push(this.lang);}; this.stop=()=>{ this.onend && this.onend(); }; };` });
    await fresh('', `localStorage.setItem('liwa365_voice_ok','1');`);
    await click('#askFab'); await click('#askMic'); await click('#askMic');
    await click('#askPanel [data-asklang="hi"]'); await click('#askMic'); await click('#askMic');
    await click('#askPanel [data-asklang="en"]'); await click('#askMic');
    const langs = await ev(`return window.__langs`);
    assert(JSON.stringify(langs) === '["ar-AE","hi-IN","en-GB"]', JSON.stringify(langs));
    await b.send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  });
  await R.t('Producer console: tabs and headings in Arabic, with a note that detailed analysis is still English', async () => {
    await fresh(); await click('#n-producer');
    const tabs = await ev(`return [...document.querySelectorAll('.ptabs [role=tab]')].map(t=>t.textContent).join('|')`);
    assert(tabs === 'نظرة عامة|التحليل الذكي|المالية|العمليات|الحصاد', tabs);
    assert(await ev(`return !document.getElementById('langNoteProd').hidden`), 'note hidden');
    await click('#langBtn');
    assert(await ev(`return [...document.querySelectorAll('.ptabs [role=tab]')].map(t=>t.textContent).join('|')`) === 'Overview|Intelligence|Finance|Operations|Harvest', 'English tabs not restored');
    assert(await ev(`return document.getElementById('langNoteProd').hidden`), 'note visible in English');
  });
  await R.t('Switching off: ?assistant=off keeps the Arabic site working; deleting js/lang.js keeps everything English', async () => {
    await fresh('?assistant=off');
    assert(await ev(`return [document.documentElement.dir, !!document.getElementById('askFab')].join()`) === 'rtl,false', 'assistant off');
    await b.send('Network.enable', {}); await b.send('Network.setBlockedURLs', { urls: ['*js/lang.js*'] });
    await fresh();
    const x = await ev(`return [document.documentElement.lang, !!document.getElementById('langBtn'), document.querySelector('#t-runs span').textContent, document.getElementById('askTitle') ? document.getElementById('askTitle').textContent : '']`);
    assert(x[0] === 'en' && !x[1] && x[2] === 'Runs' && x[3] === 'Ask Liwa', JSON.stringify(x));
    await b.send('Network.setBlockedURLs', { urls: [] });
  });
  await R.t('No uncaught JavaScript errors during the run', async () => { assert(b.errors.length === 0, b.errors.join(' | ')); });
} finally {
  const out = R.print(); await b.close(); server.kill(); process.exitCode = out.failed ? 1 : 0;
}
