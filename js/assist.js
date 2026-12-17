/*
 * Liwa365 "Ask Liwa" assistant and audio, in Arabic (default), English and Hindi. Optional and
 * self-contained: delete the <script src="js/assist-i18n.js"> and <script src="js/assist.js"> lines
 * in index.html, add ?assistant=off to the link, or set
 * window.LIWA_FEATURES = { assistant: false, audio: false } in config.js to switch it off.
 *
 * - The assistant is RULE-BASED: it matches keywords (English, Arabic, Hindi) and answers only from
 *   the app's live public data (runs, progress %, products, prices, this phone's own reservations)
 *   and from how Liwa365 works. No AI service, no network calls, no invented facts. The Arabic and
 *   Hindi answers are fixed sentences in js/assist-i18n.js around the same live numbers.
 *   It never shows costs, margins or price expectations, even in demo mode.
 * - Language: the choice in js/lang.js (?lang=, the saved choice, else Arabic). A question written
 *   in Arabic or Hindi script is answered in that language; a question in Latin letters is answered
 *   in English unless Hindi is selected.
 * - Audio uses the browser's built-in speech synthesis, with an Arabic, Hindi or English voice
 *   picked by the text's script. Voice typing uses the browser's speech recognition only after
 *   the visitor agrees to a notice, because in Chrome that audio is processed by Google.
 */
(function (root) {
  'use strict';
  const F = root.LIWA_FEATURES || {};
  const q = new URLSearchParams(location.search);
  const off = v => v === false || v === 'off';
  const TX = root.LiwaAssistText; // fixed wording; without it the helper does not start (audio still works)
  const ASSIST_ON = !off(F.assistant) && !off(q.get('assistant')) && !!TX;
  const AUDIO_ON = !off(F.audio) && !off(q.get('audio')) && 'speechSynthesis' in root && typeof root.SpeechSynthesisUtterance === 'function';
  const SR = root.SpeechRecognition || root.webkitSpeechRecognition;
  const VOICE_IN = ASSIST_ON && !off(F.voiceInput) && !!SR;
  const LG = root.LiwaLang || { get: () => 'en', set() {}, on() {} };
  const curLang = () => (TX && TX[LG.get()] ? LG.get() : 'en');
  const T = l => (TX ? TX[l || curLang()] || TX.en : null);
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const aed = v => 'AED ' + (Math.round(v * 100) / 100).toLocaleString('en-GB', { maximumFractionDigits: 2 });
  const LOCALE = { en: 'en-GB', ar: 'ar-AE-u-nu-latn', hi: 'hi-IN' };
  const fmtDay = (d, l) => { try { return new Date(d + 'T12:00:00+04:00').toLocaleDateString(LOCALE[l] || 'en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return d; } };
  const L = () => root.__lw; // app state (read-only use)
  const scriptLang = t => (/[\u0600-\u06FF]/.test(t) ? 'ar' : /[\u0900-\u097F]/.test(t) ? 'hi' : null);
  const ERR = { en: 'Sorry, something went wrong while reading the app data. Nothing was changed.', ar: 'عذرًا، حدث خطأ أثناء قراءة بيانات التطبيق. لم يتغير شيء.', hi: 'माफ़ कीजिए, ऐप का डेटा पढ़ते समय कुछ गड़बड़ हुई। कुछ भी नहीं बदला।' };
  const LANG_BTN = { ar: 'عربي', en: 'EN', hi: 'हिंदी' };

  /* ---------------- audio ---------------- */
  const VOICE_PREFIX = { ar: 'ar', hi: 'hi', en: 'en' };
  const UTTER_LANG = { ar: 'ar-AE', hi: 'hi-IN', en: 'en-GB' };
  let speakingBtn = null;
  /* Voice quality: the browser's own voices only (free, no keys). Natural / neural / online voices sound far more
   * native than the old desktop ones, so they rank first; then the region (Gulf Arabic, Indian Hindi). The visitor
   * can override the choice in Ask Liwa, saved per language on this phone. Quality still depends on the device. */
  const VOICE_KEY = l => 'liwa365_voice_' + l;
  const REGION = { ar: { 'ar-ae': 30, 'ar-sa': 26, 'ar-kw': 22, 'ar-qa': 22, 'ar-bh': 22, 'ar-om': 22, 'ar-jo': 10, 'ar-eg': 8 }, hi: { 'hi-in': 20 }, en: { 'en-gb': 10, 'en-ae': 12, 'en-in': 6 } };
  // v0.8: a calmer pace in every language (testers found the voice hard to follow); "Slower" in Ask Liwa slows it further.
  const SPEECH = { ar: { rate: 0.88, pitch: 1 }, hi: { rate: 0.9, pitch: 1 }, en: { rate: 0.92, pitch: 1 } };
  const SPEED_KEY = 'liwa365_speech_speed', SPEED = { normal: 1, slow: 0.82 };
  function speedOf() { let v = null; try { v = localStorage.getItem(SPEED_KEY); } catch (e) {} return SPEED[v] ? v : 'normal'; }
  /** Long text is read sentence by sentence (up to ~220 characters a time): phones cut off long utterances, and short
   *  pieces give natural pauses between sentences. Short text stays one piece. */
  function chunks(t, max = 220) {
    const parts = String(t).match(/[^.!?؟।]+[.!?؟।]*\s*/g) || [String(t)];
    const out = []; let cur = '';
    for (const p of parts) { if (cur && (cur + p).length > max) { out.push(cur.trim()); cur = ''; } cur += p; }
    if (cur.trim()) out.push(cur.trim());
    return out.length ? out : [String(t)];
  }
  const normLang = v => String(v.lang || '').toLowerCase().replace('_', '-');
  /* Apple ships joke voices (Albert, Bubbles, Zarvox…) and old Eloquence voices (Eddy, Flo, Rocko…) that sound robotic.
   * They are never chosen and never offered. */
  const NOVELTY = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|rocko|shelley|grandma|grandpa|eddy|flo|reed|sandy|deranged|hysterical|pipe organ)\b/i;
  const isNovelty = v => NOVELTY.test(String(v.name || '').trim()) || /eloquence/i.test(String(v.voiceURI || ''));
  const PLATFORM_DEFAULT = /^(samantha|daniel|karen|moira|tessa|rishi|majed|maged|tarik|laila|lekha|hamed|zariyah)\b/i; // standard iOS/macOS voices: fine, if nothing better
  function voiceScore(v, lang) {
    const n = String(v.name || ''), uri = String(v.voiceURI || ''), tag = normLang(v), both = n + ' ' + uri;
    let sc = (REGION[lang] || {})[tag] || 0;
    if (/premium/i.test(both)) sc += 80;                                            // Apple Premium (downloaded)
    else if (/enhanced/i.test(both)) sc += 70;                                      // Apple Enhanced (downloaded)
    if (/natural|neural|siri|wavenet|online/i.test(n)) sc += 60;                    // Edge "Online (Natural)" etc.
    if (/google/i.test(n)) sc += 40;                                                // Chrome's Google voices
    if (PLATFORM_DEFAULT.test(n)) sc += 15;
    if (v.default) sc += 5;
    if (/espeak|e-speak/i.test(n)) sc -= 40;                                        // robotic engines
    if (v.localService === false) sc += 5;
    return sc;
  }
  function voicesFor(lang) {
    let vs = []; try { vs = root.speechSynthesis.getVoices() || []; } catch (e) {}
    return vs.filter(v => normLang(v).startsWith(VOICE_PREFIX[lang]) && !isNovelty(v)).sort((a, b) => voiceScore(b, lang) - voiceScore(a, lang));
  }
  function pickVoice(lang) {
    const list = voicesFor(lang); if (!list.length) return null;
    let saved = null; try { saved = localStorage.getItem(VOICE_KEY(lang)); } catch (e) {}
    return (saved && list.find(v => v.name === saved)) || list[0];
  }
  /** Spoken form: arrows and dots read badly, so replace them. */
  function forSpeech(text, lang) {
    const to = { ar: ' إلى ', hi: ' से ', en: ' to ' }[lang];
    return String(text).replace(/\s*[→←]\s*/g, to).replace(/\s*·\s*/g, ', ');
  }
  /** Read text aloud on this device. Returns false if no suitable voice exists. */
  function speak(text, btn) {
    if (!AUDIO_ON || !text) return false;
    const ss = root.speechSynthesis;
    if (speakingBtn && speakingBtn === btn && ss.speaking) { ss.cancel(); setBtn(btn, false); speakingBtn = null; return true; }
    ss.cancel(); if (speakingBtn) setBtn(speakingBtn, false);
    const lang = scriptLang(text) || 'en';
    const v = pickVoice(lang);
    if (lang !== 'en' && !v) {
      const tx = T(), names = tx ? tx.langName : { ar: 'Arabic', hi: 'Hindi' };
      note(tx ? tx.t.noVoice(names[lang]) : `This phone has no ${names[lang]} voice installed, so it cannot read this aloud.`);
      return false;
    }
    const rate = Math.round(SPEECH[lang].rate * SPEED[speedOf()] * 100) / 100;
    const done = () => { if (btn) setBtn(btn, false); if (speakingBtn === (btn || null)) speakingBtn = null; };
    const parts = chunks(forSpeech(text, lang));
    speakingBtn = btn || null; if (btn) setBtn(btn, true);
    parts.forEach((part, i) => {
      const u = new root.SpeechSynthesisUtterance(part);
      if (v) { try { u.voice = v; } catch (e) { /* keep u.lang only */ } }
      u.lang = v ? v.lang : UTTER_LANG[lang]; u.rate = rate; u.pitch = SPEECH[lang].pitch;
      u.onerror = done; if (i === parts.length - 1) u.onend = done;
      ss.speak(u);
    });
    return true;
  }
  function setBtn(btn, on) {
    btn.setAttribute('aria-pressed', on);
    const s = btn.querySelector('span'); if (!s) return;
    const inPanel = !!btn.closest('#askPanel');
    const ui = inPanel && T() ? T(btn.closest('.msg') && btn.closest('.msg').lang || curLang()).ui : null;
    const site = root.LiwaSite && !inPanel ? root.LiwaSite.t : null;
    s.textContent = ui ? (on ? ui.stop : ui.listen) : site ? site(on ? 'Stop' : 'Listen') : (on ? 'Stop' : 'Listen');
  }
  function note(t) { const el = $('toast'); if (!el) return; el.textContent = t; el.classList.add('show'); clearTimeout(note._t); note._t = setTimeout(() => el.classList.remove('show'), 4500); }
  /** Page Listen buttons speak in the chosen language (Arabic or Hindi) where the words are ours. */
  function pageSpeechText(btn) {
    const l = curLang(); const tx = T(l);
    if (l === 'en' || !tx) return btn.dataset.speak;
    try {
      if (btn.dataset.speakRun) { const run = L().db.runs.find(r => r.id === btn.dataset.speakRun); if (run) return runLine(run, l).text; }
      if (btn.dataset.speakStage != null) { const i = +btn.dataset.speakStage; return `${tx.stage[i][0]}. ${tx.stage[i][1]}. ${tx.stageText[i]}`; }
      if (btn.dataset.speakSeal != null) return tx.t.seal(btn.dataset.speakSeal === '1') + ' ' + String(btn.dataset.code || '').split('').join(' ');
    } catch (e) {}
    return btn.dataset.speak; // producer stories are read as the producer wrote them
  }

  /* ---------------- knowledge: only public facts and live public data ---------------- */
  const CITY_WORDS = [
    ['Abu Dhabi', /abu ?dhabi|abudhabi|auh|أبو ?ظبي|ابو ?ظبي|अबू ?धाबी/],
    ['Al Ain', /al ?ain|\bain\b|العين|अल ?ऐन/],
    ['Dubai', /dubai|dxb|دبي|दुबई/],
    ['Sharjah / Northern Emirates', /sharjah|ajman|ras al|fujairah|umm al|northern emirates|الشارقة|عجمان|رأس الخيمة|الفجيرة|शारजाह|अजमान|उत्तरी अमीरात/],
    ['Ruwais / Madinat Zayed', /ruwais|madinat ?zayed|الرويس|مدينة زايد|रुवैस|मदीनत/]
  ];
  const CAT_WORDS = [
    ['rutab', /rutab|fresh date|رطب|रुतब|ताज़ा खजूर|ताजा खजूर/], ['dates', /\bdates?\b|khalas|tamr|تمر|تمور|خلاص|खजूर/],
    ['honey', /honey|sidr|samar|عسل|سدر|शहद/], ['syrup', /syrup|dibs|debs|دبس|सिरप|दिब्स|शीरा/],
    ['craft', /craft|sadu|weav|basket|key holder|سدو|الحرف|حرف يدوية|خوص|हस्तशिल्प|सदू|बुनाई|टोकरी/]
  ];
  // \b only works next to Latin letters, so Arabic and Hindi words are matched without it.
  const INTENTS = [
    ['greet', /^(hi|hello|hey|salam|salaam|marhaba)\b|^(مرحبا|مرحباً|السلام|أهلا|اهلا|हेलो|नमस्ते|नमस्कार)/],
    ['cost', /trip cost|cost of|margin|profit|how much does the (trip|run|delivery) cost|unit cost|production cost|تكلفة|التكلفة|هامش|ربح|أرباح|लागत|मुनाफ़ा|मुनाफा|मार्जिन/],
    ['mine', /my (reservation|order|box|booking)|reservation status|is it confirmed|am i confirmed|confirmed\?|did it work|حجزي|طلبي|صندوقي|मेरा आरक्षण|मेरी बुकिंग|मेरा ऑर्डर|मेरा बॉक्स/],
    ['cancel', /cancel|withdraw|change my|remove my|edit my|إلغاء|الغاء|ألغي|الغي|रद्द/],
    ['reconfirm', /reconfirm|confirm again|تأكيد|أؤكد|पुनः पुष्टि|दोबारा पुष्टि/],
    ['pay', /pay|payment|cash|card|price on pickup|دفع|الدفع|نقدا|نقدًا|भुगतान|नकद/],
    ['van', /van|journey|road|gate|percent|%|progress|unlock|target|how does (it|this) work|what is a run|how it works|شاحنة|الشاحنة|كيف تعمل|كيف يعمل|نسبة|वैन|प्रतिशत|कैसे काम/],
    ['harvest', /harvest|season|summer|when.*(rutab|ripe)|ripe|palm|موسم|حصاد|الحصاد|صيف|نخل|फ़सल|फसल|मौसम|गर्मी/],
    ['wish', /bring|not my city|no run|my city|request|wish|ask for|interest|تحضر|أحضر|احضر|أمنية|امنية|मेरे शहर|लाए|लाओ|इच्छा/],
    ['producers', /producer|farm|who (makes|sells)|family|kitchen|apiary|weaver|المنتجين|المنتجون|منتجين|مزرعة|مزارع|عائلة|उत्पादक|किसान|खेत/],
    ['price', /price|how much|cost|aed|dirham|بكم|سعر|أسعار|اسعار|كم ثمن|درهم|दाम|कीमत|क़ीमत|कितने|कितना/],
    ['delivery', /deliver|arrive|when will|pickup|pick up|collect|date|استلام|توصيل|متى يصل|डिलीवरी|पिकअप|कब पहुँच|कब आए/],
    ['privacy', /privacy|data|phone number|name|personal|track|خصوصية|الخصوصية|بياناتي|गोपनीयता|निजता|डेटा/],
    ['demo', /demo|fake|real|fictional|pilot|test|تجريبي|حقيقي|وهمي|डेमो|असली|नकली/],
    ['contact', /contact|whatsapp|call|message|phone the|تواصل|اتصال|واتساب|संपर्क|व्हाट्सऐप|व्हाट्सएप/],
    ['audio', /listen|audio|voice|read aloud|speak|صوت|استماع|اسمع|सुन|आवाज़|आवाज/],
    ['thanks', /thank|thanks|شكرا|شكرًا|شكراً|धन्यवाद|शुक्रिया/]
  ];
  const HOW = /how|كيف|कैसे/;

  function runsFor(city) { const st = L(); return st.db.runs.filter(r => r.city === city && !['completed', 'cancelled'].includes(r.status)); }
  const cityName = (c, l) => T(l).city[c] || c;
  const jLabel = (j, l) => (l === 'en' ? j.label : T(l).jlabel[j.key] || j.label);
  const nextText = (j, l) => (l === 'en' ? LJ.nextStepText(j) : T(l).next({ approaching: 'collecting', producer_review: 'target_reached' }[j.key] || j.key, j.additionalOrders || 0) || '');
  function runLine(r, l) {
    const j = L().journey(r.id);
    return { text: T(l).t.runLine(cityName(r.city, l), fmtDay(r.date, l), !!r.proposed, j.pct, j.orders, jLabel(j, l), nextText(j, l)), j };
  }
  const producerName = id => ((L().db.producers.find(p => p.id === id) || {}).name || 'a producer');

  /** Returns {text, actions:[{label, do}], source, lang}. Never includes costs. */
  function answer(raw, opts) {
    const asked = String(raw || '');
    const sel = (opts && opts.lang) || curLang();
    const l = scriptLang(asked) || (sel === 'hi' ? 'hi' : 'en');
    return Object.assign(answerIn(asked, l), { lang: l });
  }
  function answerIn(raw, l) {
    const tx = T(l), w = tx.t;
    const st = L(); if (!st || !st.db) return { text: w.loading, source: '' };
    const t = String(raw || '').toLowerCase().trim();
    const db = st.db, demo = st.mode === 'demo';
    const demoNote = demo ? w.demoNote : '';
    const city = (CITY_WORDS.find(([, re]) => re.test(t)) || [])[0];
    const cat = (CAT_WORDS.find(([, re]) => re.test(t)) || [])[0];
    const ref = (/\b([0-9a-f]{8})\b/i.exec(t) || [])[1];
    const intent = (INTENTS.find(([, re]) => re.test(t)) || [])[0];
    const LIVE = w.srcLive(demo);
    const resText = s => tx.res[s] || s;

    if (!t) return help(l);
    if (ref) {
      const r = LJ.findByRef(db.reservations, ref), p = r ? null : LJ.findByRef(db.pledges, ref);
      if (r) { const run = db.runs.find(x => x.id === r.runId); const ln = run ? runLine(run, l) : null;
        return { text: w.refRes(LJ.refOf(r.id), resText(r.status)) + (ln ? ' ' + ln.text : ''), actions: run ? [{ label: w.aRun, do: () => st.openRun(run.id) }] : [], source: LIVE }; }
      if (p) return { text: w.refPledge(LJ.refOf(p.id), p.kind === 'wish', cityName(p.city, l), l === 'en' ? LJ.pledgeStatusText(p.status) : (tx.pledge[p.status] || p.status)), source: LIVE };
      return { text: w.refNone(ref.toUpperCase(), demo), source: LIVE };
    }
    if (intent === 'cost') return { text: w.cost, source: w.srcHow };
    if (intent === 'greet') { const h = help(l); return Object.assign(h, { text: w.hello + w.intro + h.text }); }
    if (intent === 'thanks') return { text: w.thanks, source: '' };
    if (intent === 'mine' || intent === 'reconfirm' && !HOW.test(t)) {
      const mine = st.mine.all().filter(m => m.type === 'reservation');
      if (!mine.length) return { text: w.mineNone, actions: [{ label: w.aFind, do: () => st.sub('runs') }], source: w.srcPhoneOnly };
      const lines = mine.map(m => { const r = db.reservations.find(x => x.id === m.id), run = db.runs.find(x => x.id === m.runId);
        const s = r ? resText(r.status) : ({ en: 'not found in the current data', ar: 'غير موجود في البيانات الحالية', hi: 'मौजूदा डेटा में नहीं मिला' }[l]);
        const re = r && r.status === 'submitted' && run && run.status === 'reconfirmation' ? w.pleaseReconfirm : '';
        const stage = run ? (l === 'en' ? LF.STAGE_TEXT[run.status] : tx.jlabel[run.status] || run.status) : '';
        return w.mineLine(LJ.refOf(m.id), s, run ? cityName(run.city, l) : '', run ? L().journey(run.id).pct : 0, stage) + re; });
      return { text: lines.join(' ') + w.mineTail, actions: [{ label: w.aBox, do: () => st.sub('mine') }], source: w.srcPhone };
    }
    if (intent === 'cancel') return { text: w.cancel, actions: [{ label: w.aBox, do: () => st.sub('mine') }], source: w.srcHow };
    if (intent === 'reconfirm') return { text: w.reconfirm, actions: [{ label: w.aBox, do: () => st.sub('mine') }], source: w.srcHow };
    if (city && intent !== 'harvest') {
      const rs = runsFor(city);
      if (rs.length) return { text: rs.map(r => runLine(r, l).text).join(' ') + demoNote, actions: rs.map(r => ({ label: w.aCity(cityName(r.city, l)), do: () => st.openRun(r.id) })), source: LIVE };
      return { text: w.noRun(cityName(city, l)) + demoNote, actions: [{ label: w.aWishCity(cityName(city, l)), do: () => { try { localStorage.setItem('liwa365_city', JSON.stringify(city)); } catch (e) {} st.sub('wish'); } }], source: LIVE };
    }
    if (intent === 'harvest' || cat === 'rutab') {
      const idx = LJ.harvestStageIndex((root.__lwToday ? new Date(root.__lwToday) : new Date()).getMonth() + 1);
      const [name, title] = l === 'en' ? [LJ.HARVEST_STAGES[idx].name, LJ.HARVEST_STAGES[idx].title] : tx.stage[idx];
      const summer = db.products.filter(p => p.season === 'summer');
      return { text: w.harvest(name, title) + (summer.length ? w.summer + summer.map(p => w.summerItem(p.name, producerName(p.producerId), aed(p.price))).join('; ') + '.' : '') + demoNote, actions: [{ label: w.aHarvest, do: () => st.sub('pledge') }], source: w.srcCal };
    }
    if (intent === 'price' || cat) {
      const ps = db.products.filter(p => !cat || LF.categoryOf(p) === cat);
      if (!ps.length) return { text: w.priceNone(tx.cat[cat || 'any'] || tx.cat.any, demo), actions: [{ label: w.aWish, do: () => st.sub('wish') }], source: LIVE };
      return { text: ps.map(p => p.season === 'summer' ? w.summerItem(p.name, producerName(p.producerId), aed(p.price)) : w.priceItem(p.name, producerName(p.producerId), aed(p.price))).join('; ') + w.priceTail + demoNote, source: LIVE };
    }
    if (intent === 'van') return { text: w.van, source: w.srcHow };
    if (intent === 'wish') return { text: w.wish, actions: [{ label: w.aWish, do: () => st.sub('wish') }], source: w.srcHow };
    if (intent === 'producers') {
      const named = db.producers.find(p => t.includes(String(p.name).toLowerCase().replace(/\s*\(.*?\)/, '').trim().split(' ').slice(0, 2).join(' ')));
      if (named) return { text: `${named.name}, ${named.place || 'Liwa'}. ${named.story ? named.story + w.storyNote : w.noStory}`, actions: [{ label: w.aProfile, do: () => st.openProducer(named.id) }], source: LIVE };
      if (!db.producers.length) return { text: w.noProducers, source: LIVE };
      return { text: w.producers(demo) + db.producers.map(p => `${p.name} (${p.place || 'Liwa'})`).join('; ') + '.', actions: db.producers.slice(0, 4).map(p => ({ label: p.name.replace(/\s*\(fictional\)/, ''), do: () => st.openProducer(p.id) })), source: LIVE };
    }
    if (intent === 'pay') return { text: w.pay, source: w.srcHow };
    if (intent === 'delivery') return { text: w.delivery, source: w.srcHow };
    if (intent === 'privacy') return { text: w.privacy, source: w.srcHow };
    if (intent === 'demo') return { text: demo ? w.demoMode : w.pilotMode, source: w.srcMode };
    if (intent === 'contact') return { text: w.contact, source: w.srcHow };
    if (intent === 'audio') return { text: AUDIO_ON ? w.audioOn : w.audioOff, source: '' };
    const h = help(l); return Object.assign(h, { text: w.unknown + h.text });
  }
  function help(l) { const tx = T(l); return { text: tx.t.help, suggest: tx.sugg.slice(), source: '' }; }

  /* ---------------- chat UI ---------------- */
  const VOICE_OK_KEY = 'liwa365_voice_ok';
  let recog = null, listening = false, history = [];
  function build() {
    document.body.classList.add('assist-on');
    const fab = document.createElement('button');
    fab.type = 'button'; fab.id = 'askFab'; fab.className = 'ask-fab'; fab.setAttribute('aria-haspopup', 'dialog');
    fab.innerHTML = `<svg class="ic" aria-hidden="true"><use href="#i-chat"/></svg><span id="askFabTxt"></span>`;
    const panel = document.createElement('div');
    panel.id = 'askPanel'; panel.className = 'ask-panel'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-labelledby', 'askTitle');
    panel.innerHTML = `<div class="ask-head"><div><p class="kicker" id="askKicker"></p><h2 id="askTitle"></h2></div><button type="button" class="ask-x" id="askClose">×</button></div>
      <div class="ask-lang" role="group" aria-label="Language / اللغة / भाषा">${['ar', 'en', 'hi'].map(x => `<button type="button" class="chip" data-asklang="${x}" lang="${x}">${LANG_BTN[x]}</button>`).join('')}</div>
      <p class="fine ask-disc" id="askDisc"></p>
      <div class="ask-log" id="askLog" role="log" aria-live="polite"></div>
      <div class="ask-sugg" id="askSugg"></div>
      <form class="ask-form" id="askForm"><label class="vh" for="askIn" id="askInLbl"></label><input id="askIn" autocomplete="off" maxlength="200" dir="auto">
        ${VOICE_IN ? '<button type="button" class="ask-mic" id="askMic" aria-pressed="false"><svg class="ic" aria-hidden="true"><use href="#i-mic"/></svg></button>' : ''}
        <button type="submit" class="btn primary small" id="askSend"></button></form>
      <div class="ask-voice" id="askVoice" hidden></div>
      ${AUDIO_ON ? '<div class="ask-vpick" id="askVPick" hidden><label for="askVoiceSel" id="askVoiceLbl"></label><select id="askVoiceSel"></select><label for="askSpeedSel" id="askSpeedLbl"></label><select id="askSpeedSel"><option value="normal"></option><option value="slow"></option></select><p class="fine" id="askVoiceNote"></p></div>' : ''}`;
    document.body.appendChild(fab); document.body.appendChild(panel);
    fab.addEventListener('click', open);
    $('askClose').addEventListener('click', close);
    $('askForm').addEventListener('submit', e => { e.preventDefault(); ask($('askIn').value); });
    panel.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    panel.addEventListener('click', e => { const b = e.target.closest('[data-asklang]'); if (b) LG.set(b.dataset.asklang, { from: 'helper' }); });
    if (VOICE_IN) $('askMic').addEventListener('click', mic);
    if (AUDIO_ON) {
      $('askVoiceSel').addEventListener('change', e => { try { localStorage.setItem(VOICE_KEY(curLang()), e.target.value); } catch (er) {} });
      $('askSpeedSel').addEventListener('change', e => { try { localStorage.setItem(SPEED_KEY, e.target.value); } catch (er) {} });
      try { root.speechSynthesis.addEventListener('voiceschanged', fillVoices); } catch (e) {}
    }
    applyUi();
    LG.on((lang, o) => { applyUi(); if (!$('askPanel').hidden && !o.silent) say(Object.assign(help(curLang()), { text: T().t.hello + T().t.help }), curLang()); });
  }
  function applyUi() {
    const l = curLang(), ui = T(l).ui, p = $('askPanel'); if (!p) return;
    p.lang = l; p.dir = l === 'ar' ? 'rtl' : 'ltr';
    $('askFabTxt').textContent = ui.title; $('askFab').setAttribute('aria-label', ui.title);
    $('askKicker').textContent = ui.kicker; $('askTitle').textContent = ui.title; $('askDisc').textContent = ui.disc;
    $('askClose').setAttribute('aria-label', ui.close); $('askIn').placeholder = ui.ph; $('askInLbl').textContent = ui.ph; $('askSend').textContent = ui.ask;
    if ($('askMic')) $('askMic').setAttribute('aria-label', { en: 'Voice typing', ar: 'الكتابة الصوتية', hi: 'आवाज़ से लिखें' }[l]);
    p.querySelectorAll('[data-asklang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.asklang === l));
    if (history.length && $('askSugg').dataset.lang !== l) setSugg(T(l).sugg, l);
    fillVoices();
  }
  /** Voice picker: the voices this device has for the helper's language, best-sounding first. */
  function fillVoices() {
    const box = $('askVPick'); if (!box) return;
    const l = curLang(), ui = T(l).ui, list = voicesFor(l), cur = pickVoice(l);
    box.hidden = list.length < 1;
    $('askVoiceLbl').textContent = ui.voicePick; $('askVoiceNote').textContent = ui.voiceNote;
    const sp = $('askSpeedSel'); if (sp) { $('askSpeedLbl').textContent = ui.speed || 'Reading speed'; sp.options[0].textContent = ui.speedNormal || 'Normal'; sp.options[1].textContent = ui.speedSlow || 'Slower'; sp.value = speedOf(); }
    $('askVoiceSel').innerHTML = list.map(v => `<option value="${esc(v.name)}" ${cur && v.name === cur.name ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('');
  }
  function open() {
    $('askPanel').hidden = false; $('askFab').setAttribute('aria-expanded', 'true');
    fillVoices(); // voices often load after the page
    if (!history.length) { const l = curLang(); say(Object.assign(help(l), { text: T(l).t.hello + T(l).t.help }), l); }
    $('askIn').focus();
  }
  function close() { $('askPanel').hidden = true; $('askFab').setAttribute('aria-expanded', 'false'); if (AUDIO_ON) root.speechSynthesis.cancel(); $('askFab').focus(); }
  function ask(text) {
    text = String(text || '').trim(); if (!text) return;
    $('askIn').value = '';
    add('me', esc(text), null, null, null);
    let a; try { a = answer(text); } catch (e) { a = { text: ERR[curLang()] || ERR.en, source: '', lang: curLang() }; }
    // Writing in Arabic or Hindi script switches the helper to that language (no greeting repeat).
    if (a.lang !== 'en' && a.lang !== curLang()) LG.set(a.lang, { silent: true, from: 'helper' });
    say(a, a.lang || curLang());
  }
  function say(a, l) {
    const id = 'a' + history.length, ui = T(l).ui;
    const acts = (a.actions || []).map((x, i) => `<button type="button" class="btn ghost small" data-askact="${id}:${i}">${esc(x.label)}</button>`).join('');
    add('bot', `<p>${esc(a.text)}</p>${a.source ? `<p class="fine">${esc(a.source)}</p>` : ''}<div class="ask-acts">${acts}${AUDIO_ON ? `<button type="button" class="speak" data-speak="${esc(a.text)}" aria-label="${esc(ui.listen)}"><svg class="ic" aria-hidden="true"><use href="#i-sound"/></svg><span>${esc(ui.listen)}</span></button>` : ''}</div>`, id, a.actions, l);
    setSugg(a.suggest || [], l);
  }
  function setSugg(list, l) { const el = $('askSugg'); el.dataset.lang = l; el.innerHTML = list.map(s => `<button type="button" class="chip" data-asksugg="${esc(s)}">${esc(s)}</button>`).join(''); }
  function add(who, html, id, actions, l) {
    history.push({ who, id, actions });
    const d = document.createElement('div'); d.className = 'msg ' + who; d.innerHTML = html;
    if (l) { d.lang = l; d.dir = l === 'ar' ? 'rtl' : 'ltr'; } else d.dir = 'auto';
    $('askLog').appendChild(d); $('askLog').scrollTop = $('askLog').scrollHeight;
  }
  /* voice typing: explicit, one-time consent; nothing starts automatically */
  function mic() {
    let ok = false; try { ok = localStorage.getItem(VOICE_OK_KEY) === '1'; } catch (e) {}
    if (!ok) {
      const ui = T().ui;
      $('askVoice').hidden = false;
      $('askVoice').innerHTML = `<p class="fine">${esc(ui.voiceTxt)}</p>
        <button type="button" class="btn primary small" id="voiceYes">${esc(ui.voiceYes)}</button><button type="button" class="btn ghost small" id="voiceNo">${esc(ui.voiceNo)}</button>`;
      $('voiceYes').addEventListener('click', () => { try { localStorage.setItem(VOICE_OK_KEY, '1'); } catch (e) {} $('askVoice').hidden = true; startRecog(); });
      $('voiceNo').addEventListener('click', () => { $('askVoice').hidden = true; });
      return;
    }
    startRecog();
  }
  function startRecog() {
    if (listening && recog) { recog.stop(); return; }
    const ui = T().ui;
    try {
      recog = new SR(); recog.lang = UTTER_LANG[curLang()]; recog.interimResults = false; recog.maxAlternatives = 1;
      recog.onresult = e => { const txt = e.results[0][0].transcript; $('askIn').value = txt; ask(txt); };
      recog.onerror = e => note(e.error === 'not-allowed' ? ui.micDenied : ui.micFail);
      recog.onend = () => { listening = false; $('askMic').setAttribute('aria-pressed', 'false'); };
      recog.start(); listening = true; $('askMic').setAttribute('aria-pressed', 'true');
    } catch (e) { note(ui.micNA); }
  }

  /* ---------------- wiring ---------------- */
  if (AUDIO_ON) { document.body.classList.add('audio-on'); try { root.speechSynthesis.getVoices(); } catch (e) {} }
  document.addEventListener('click', e => {
    const sp = e.target.closest('[data-speak]'); if (sp) { speak(sp.closest('#askPanel') ? sp.dataset.speak : pageSpeechText(sp), sp); return; }
    const sg = e.target.closest('[data-asksugg]'); if (sg) { ask(sg.dataset.asksugg); return; }
    const ac = e.target.closest('[data-askact]'); if (ac) { const [id, i] = ac.dataset.askact.split(':'); const h = history.find(x => x.id === id); const a = h && h.actions && h.actions[+i]; if (a) { close(); a.do(); } }
  });
  if (ASSIST_ON) build();
  root.LiwaAssist = { answer, speak, pickVoice, chunks, lang: curLang, setLang: l => LG.set(l), enabled: { assistant: ASSIST_ON, audio: AUDIO_ON, voiceInput: VOICE_IN } };
})(window);
