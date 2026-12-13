/*
 * Liwa365 "Ask Liwa" assistant and audio. Optional and self-contained: delete the
 * <script src="js/assist.js"> line in index.html, add ?assistant=off to the link, or set
 * window.LIWA_FEATURES = { assistant: false, audio: false } in config.js to switch it off.
 *
 * - The assistant is RULE-BASED: it matches keywords (English and some Arabic) and answers
 *   only from the app's live public data (runs, progress %, products, prices, this phone's own
 *   reservations) and from how Liwa365 works. No AI service, no network calls, no invented facts.
 *   It never shows costs, margins or price expectations, even in demo mode.
 * - Audio uses the browser's built-in speech synthesis (on the phone). Voice typing uses the
 *   browser's speech recognition only after the visitor agrees to a notice, because in Chrome
 *   that audio is processed by the browser vendor's online service.
 */
(function (root) {
  'use strict';
  const F = root.LIWA_FEATURES || {};
  const q = new URLSearchParams(location.search);
  const off = v => v === false || v === 'off';
  const ASSIST_ON = !off(F.assistant) && !off(q.get('assistant'));
  const AUDIO_ON = !off(F.audio) && !off(q.get('audio')) && 'speechSynthesis' in root && typeof root.SpeechSynthesisUtterance === 'function';
  const SR = root.SpeechRecognition || root.webkitSpeechRecognition;
  const VOICE_IN = ASSIST_ON && !off(F.voiceInput) && !!SR;
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const aed = v => 'AED ' + (Math.round(v * 100) / 100).toLocaleString('en-GB', { maximumFractionDigits: 2 });
  const fmtDay = d => { try { return new Date(d + 'T12:00:00+04:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return d; } };
  const L = () => root.__lw; // app state (read-only use)

  /* ---------------- audio ---------------- */
  const hasArabic = t => /[؀-ۿ]/.test(t);
  let speakingBtn = null;
  function pickVoice(lang) {
    const vs = root.speechSynthesis.getVoices() || [];
    return vs.find(v => v.lang && v.lang.toLowerCase().startsWith(lang)) || null;
  }
  /** Read text aloud on this device. Returns false if no suitable voice exists. */
  function speak(text, btn) {
    if (!AUDIO_ON || !text) return false;
    const ss = root.speechSynthesis;
    if (speakingBtn && speakingBtn === btn && ss.speaking) { ss.cancel(); setBtn(btn, false); speakingBtn = null; return true; }
    ss.cancel(); if (speakingBtn) setBtn(speakingBtn, false);
    const lang = hasArabic(text) ? 'ar' : 'en';
    const u = new root.SpeechSynthesisUtterance(text);
    const v = pickVoice(lang);
    if (lang === 'ar' && !v) { note('This phone has no Arabic voice installed, so it cannot read Arabic aloud.'); return false; }
    if (v) u.voice = v;
    u.lang = v ? v.lang : (lang === 'ar' ? 'ar-AE' : 'en-GB'); u.rate = 1;
    u.onend = u.onerror = () => { if (btn) setBtn(btn, false); speakingBtn = null; };
    speakingBtn = btn || null; if (btn) setBtn(btn, true);
    ss.speak(u); return true;
  }
  function setBtn(btn, on) { btn.setAttribute('aria-pressed', on); const s = btn.querySelector('span'); if (s) s.textContent = on ? 'Stop' : 'Listen'; }
  function note(t) { const el = $('toast'); if (!el) return; el.textContent = t; el.classList.add('show'); clearTimeout(note._t); note._t = setTimeout(() => el.classList.remove('show'), 3500); }

  /* ---------------- knowledge: only public facts and live public data ---------------- */
  const CITY_WORDS = [
    ['Abu Dhabi', /abu ?dhabi|abudhabi|auh|أبو ?ظبي|ابو ?ظبي/],
    ['Al Ain', /al ?ain|\bain\b|العين/],
    ['Dubai', /dubai|dxb|دبي/],
    ['Sharjah / Northern Emirates', /sharjah|ajman|ras al|fujairah|umm al|northern emirates|الشارقة|عجمان|رأس الخيمة|الفجيرة/],
    ['Ruwais / Madinat Zayed', /ruwais|madinat ?zayed|الرويس|مدينة زايد/]
  ];
  const CAT_WORDS = [
    ['rutab', /rutab|fresh date|رطب/], ['dates', /\bdates?\b|khalas|tamr|تمر|خلاص/], ['honey', /honey|sidr|samar|عسل|سدر/],
    ['syrup', /syrup|dibs|debs|دبس/], ['craft', /craft|sadu|weav|basket|key holder|سدو|حرف/]
  ];
  const INTENTS = [
    ['greet', /^(hi|hello|hey|salam|salaam|marhaba|مرحبا|السلام)\b/],
    ['cost', /trip cost|cost of|margin|profit|how much does the (trip|run|delivery) cost|unit cost|production cost|تكلفة/],
    ['mine', /my (reservation|order|box|booking)|reservation status|is it confirmed|am i confirmed|confirmed\?|did it work|حجزي|طلبي/],
    ['cancel', /cancel|withdraw|change my|remove my|edit my|إلغاء/],
    ['reconfirm', /reconfirm|confirm again|تأكيد/],
    ['pay', /pay|payment|cash|card|price on pickup|دفع/],
    ['van', /van|journey|road|gate|percent|%|progress|unlock|target|how does (it|this) work|what is a run|how it works|شاحنة|رحلة/],
    ['harvest', /harvest|season|summer|when.*(rutab|ripe)|ripe|palm|موسم|حصاد|صيف/],
    ['wish', /bring|not my city|no run|my city|request|wish|ask for|interest/],
    ['producers', /producer|farm|who (makes|sells)|family|kitchen|apiary|weaver|منتج|مزرعة/],
    ['price', /price|how much|cost|aed|dirham|بكم|سعر/],
    ['delivery', /deliver|arrive|when will|pickup|pick up|collect|date|استلام|توصيل/],
    ['privacy', /privacy|data|phone number|name|personal|track|خصوصية/],
    ['demo', /demo|fake|real|fictional|pilot|test/],
    ['contact', /contact|whatsapp|call|message|phone the|تواصل|واتساب/],
    ['audio', /listen|audio|voice|read aloud|speak|صوت/],
    ['thanks', /thank|thanks|شكرا/]
  ];
  const STATUS = { submitted: 'submitted, not yet confirmed', reconfirmed: 'reconfirmed by you', cancelled: 'cancelled' };

  function runsFor(city) { const st = L(); return st.db.runs.filter(r => r.city === city && !['completed', 'cancelled'].includes(r.status)); }
  function runLine(r) { const j = L().journey(r.id); return { text: `Liwa → ${r.city}, ${fmtDay(r.date)}${r.proposed ? ' (proposed, date not agreed yet)' : ''}: ${j.pct}% of the estimated target, ${j.orders} reservation${j.orders === 1 ? '' : 's'}. ${j.label}. ${LJ.nextStepText(j)}`, j }; }
  const producerName = id => ((L().db.producers.find(p => p.id === id) || {}).name || 'a producer');

  /** Returns {text, actions:[{label, do}], source}. Never includes costs. */
  function answer(raw) {
    const st = L(); if (!st || !st.db) return { text: 'The app is still loading. Try again in a moment.', source: '' };
    const t = String(raw || '').toLowerCase().trim();
    const db = st.db, demo = st.mode === 'demo';
    const demoNote = demo ? ' (Demo mode: producers, prices and orders are fictional.)' : '';
    const city = (CITY_WORDS.find(([, re]) => re.test(t)) || [])[0];
    const cat = (CAT_WORDS.find(([, re]) => re.test(t)) || [])[0];
    const ref = (/\b([0-9a-f]{8})\b/i.exec(t) || [])[1];
    const intent = (INTENTS.find(([, re]) => re.test(t)) || [])[0];
    const LIVE = demo ? 'From this app\'s demo data, right now.' : 'From this app\'s live pilot data, right now.';

    if (!t) return help();
    if (ref) {
      const r = LJ.findByRef(db.reservations, ref), p = r ? null : LJ.findByRef(db.pledges, ref);
      if (r) { const run = db.runs.find(x => x.id === r.runId); const l = run ? runLine(run) : null;
        return { text: `Reservation ${LJ.refOf(r.id)} is ${STATUS[r.status] || r.status}.${l ? ' ' + l.text : ''}`, actions: run ? [{ label: 'Open the run', do: () => st.openRun(run.id) }] : [], source: LIVE }; }
      if (p) return { text: `${LJ.refOf(p.id)} is ${p.kind === 'wish' ? 'a city wish' : 'harvest interest'} for ${p.city}: ${LJ.pledgeStatusText ? LJ.pledgeStatusText(p.status) : p.status}. Interest is not an order.`, source: LIVE };
      return { text: `I could not find ${ref.toUpperCase()} in the current ${demo ? 'demo' : 'pilot'} data. Check the 8 characters, or switch between Demo and Pilot.`, source: LIVE };
    }
    if (intent === 'cost') return { text: 'Trip costs, production costs and margins are private to the producers. Visitors see only the percentage of the estimated target and the number of reservations. Product prices are public.', source: 'How Liwa365 works.' };
    if (intent === 'greet') return Object.assign(help(), { text: 'Hello! I am Liwa365\'s helper. I answer from the app\'s own data and rules, not from the internet, and I do not guess. ' + help().text });
    if (intent === 'thanks') return { text: 'You are welcome. Ask me anything else about runs, products or your box.', source: '' };
    if (intent === 'mine' || intent === 'reconfirm' && !/how/.test(t)) {
      const mine = st.mine.all().filter(m => m.type === 'reservation');
      if (!mine.length) return { text: 'This phone has no reservations yet. Reservations are saved on the phone that made them.', actions: [{ label: 'Find a run', do: () => st.sub('runs') }], source: 'This phone\'s saved reservations.' };
      const lines = mine.map(m => { const r = db.reservations.find(x => x.id === m.id), run = db.runs.find(x => x.id === m.runId);
        const s = r ? (STATUS[r.status] || r.status) : 'not found in the current data';
        const re = r && r.status === 'submitted' && run && run.status === 'reconfirmation' ? ' Please reconfirm it in My Box.' : '';
        return `${LJ.refOf(m.id)}: ${s}${run ? ` · Liwa → ${run.city}, ${L().journey(run.id).pct}% of the estimated target, ${LF.STAGE_TEXT[run.status].toLowerCase()}` : ''}.${re}`; });
      return { text: lines.join(' ') + ' A reservation is a request, not a confirmed order, until the run is scheduled.', actions: [{ label: 'Open My Box', do: () => st.sub('mine') }], source: 'This phone\'s reservations and the run data.' };
    }
    if (intent === 'cancel') return { text: 'Open My Box on the phone you used. Each reservation has a Cancel button until the run is completed; harvest interest and city wishes have Withdraw. Another phone cannot change it, because only your phone holds its secret key.', actions: [{ label: 'Open My Box', do: () => st.sub('mine') }], source: 'How Liwa365 works.' };
    if (intent === 'reconfirm') return { text: 'When the producer has reviewed a run and confirmed stock, your reservation shows "Reconfirm: I still want this" in My Box. Only reconfirmed orders count for approval. Nothing is sent to you automatically, so check My Box.', actions: [{ label: 'Open My Box', do: () => st.sub('mine') }], source: 'How Liwa365 works.' };
    if (city && intent !== 'harvest') {
      const rs = runsFor(city);
      if (rs.length) return { text: rs.map(r => runLine(r).text).join(' ') + demoNote, actions: rs.map(r => ({ label: `Open Liwa → ${r.city}`, do: () => st.openRun(r.id) })), source: LIVE };
      return { text: `There is no open run to ${city} right now. You can tell producers what you would like; when enough people in ${city} ask, a producer can propose a run.${demoNote}`, actions: [{ label: `What should Liwa bring to ${city}?`, do: () => { try { localStorage.setItem('liwa365_city', JSON.stringify(city)); } catch (e) {} st.sub('wish'); } }], source: LIVE };
    }
    if (intent === 'harvest' || cat === 'rutab') {
      const idx = LJ.harvestStageIndex((root.__lwToday ? new Date(root.__lwToday) : new Date()).getMonth() + 1), s = LJ.HARVEST_STAGES[idx];
      const summer = db.products.filter(p => p.season === 'summer');
      return { text: `By the general UAE date-palm calendar it is now "${s.name}": ${s.title}. Fresh rutab is usually picked from late June to August, depending on variety and farm. This is a general calendar, not a report from a specific farm.${summer.length ? ' Summer products: ' + summer.map(p => `${p.name} from ${producerName(p.producerId)}, estimated ${aed(p.price)}, confirmed at harvest`).join('; ') + '.' : ''}${demoNote}`, actions: [{ label: 'Follow the harvest', do: () => st.sub('pledge') }], source: 'General calendar and the product list.' };
    }
    if (intent === 'price' || cat) {
      const ps = db.products.filter(p => !cat || LF.categoryOf(p) === cat);
      if (!ps.length) return { text: `No producer in this ${demo ? 'demo' : 'pilot'} offers ${cat ? LF.CATEGORIES[cat].toLowerCase() : 'products'} yet. You can ask for it in "What should Liwa bring to your city?".`, actions: [{ label: 'Tell Liwa what you want', do: () => st.sub('wish') }], source: LIVE };
      return { text: ps.map(p => `${p.name} from ${producerName(p.producerId)}: ${p.season === 'summer' ? 'estimated ' + aed(p.price) + ', confirmed at harvest' : aed(p.price)}`).join('; ') + '. You pay on pickup, only if the run goes ahead.' + demoNote, source: LIVE };
    }
    if (intent === 'van') return { text: 'The van on the road shows money progress, not where a vehicle is. It moves as reservations cover the estimated cost of the trip from Liwa. At 100% it stops at a gate: the producer still checks stock and decides, then everyone reconfirms and the organiser approves. Only then is a run scheduled.', source: 'How Liwa365 works.' };
    if (intent === 'wish') return { text: '"What should Liwa bring to your city?" lets you register what you would like, for any city, without a run. It is anonymous interest, not a reservation, and costs nothing. Producers see totals per city and can propose a run.', actions: [{ label: 'Tell Liwa what you want', do: () => st.sub('wish') }], source: 'How Liwa365 works.' };
    if (intent === 'producers') {
      const named = db.producers.find(p => t.includes(String(p.name).toLowerCase().replace(/\s*\(.*?\)/, '').trim().split(' ').slice(0, 2).join(' ')));
      if (named) return { text: `${named.name}, ${named.place || 'Liwa'}. ${named.story || 'This producer has not added their story yet.'}`, actions: [{ label: 'Open profile', do: () => st.openProducer(named.id) }], source: LIVE };
      if (!db.producers.length) return { text: 'No producers have joined this pilot yet.', source: LIVE };
      return { text: 'Producers in this ' + (demo ? 'demo (fictional)' : 'pilot') + ': ' + db.producers.map(p => `${p.name} (${p.place || 'Liwa'})`).join('; ') + '.', actions: db.producers.slice(0, 4).map(p => ({ label: p.name.replace(/\s*\(fictional\)/, ''), do: () => st.openProducer(p.id) })), source: LIVE };
    }
    if (intent === 'pay') return { text: 'Nothing is paid in the app. If a run is scheduled, you pay the producer at the pickup point. If a run does not go ahead, nothing is owed.', source: 'How Liwa365 works.' };
    if (intent === 'delivery') return { text: 'One shared trip goes to one pickup point in your city, and only after the run is scheduled. Dates are proposed until then. Ask me about your city (for example "Abu Dhabi") for the current status.', source: 'How Liwa365 works.' };
    if (intent === 'privacy') return { text: 'Liwa365 collects no name, phone number or payment. Reservations are anonymous: your phone keeps a secret key so only it can cancel or reconfirm. This helper runs on your phone and sends nothing anywhere; voice typing is optional and explained before use.', source: 'How Liwa365 works.' };
    if (intent === 'demo') return { text: demo ? 'You are in Demo mode: every producer, price and order is fictional, to show how it works. Pilot mode shows real test data.' : 'You are in Pilot mode: real test data from producers who agreed to take part.', source: 'Current mode.' };
    if (intent === 'contact') return { text: 'The app does not hold producers\' phone numbers. You can share a run or reservation on WhatsApp yourself from the run page or your receipt.', source: 'How Liwa365 works.' };
    if (intent === 'audio') return { text: AUDIO_ON ? 'Tap a Listen button to hear a run, a producer\'s story or the harvest stage read aloud by your phone. Tap again to stop.' : 'Read-aloud is not available in this browser.', source: '' };
    return Object.assign(help(), { text: 'Sorry, I do not know that, and I would rather not guess. ' + help().text });
  }
  function help() {
    return { text: 'I can tell you about runs to your city, prices, the harvest season, your reservation\'s status, how the van works, cancelling, payment and privacy.', suggest: ['Is there a run to Abu Dhabi?', 'Is my reservation confirmed?', 'When is rutab season?', 'How does the van work?', 'How much is honey?'], source: '' };
  }

  /* ---------------- chat UI ---------------- */
  const VOICE_OK_KEY = 'liwa365_voice_ok';
  let recog = null, listening = false, history = [];
  function build() {
    document.body.classList.add('assist-on');
    const fab = document.createElement('button');
    fab.type = 'button'; fab.id = 'askFab'; fab.setAttribute('aria-label', 'Ask Liwa, the helper'); fab.className = 'ask-fab'; fab.setAttribute('aria-haspopup', 'dialog');
    fab.innerHTML = `<svg class="ic" aria-hidden="true"><use href="#i-chat"/></svg><span>Ask Liwa</span>`;
    const panel = document.createElement('div');
    panel.id = 'askPanel'; panel.className = 'ask-panel'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-labelledby', 'askTitle');
    panel.innerHTML = `<div class="ask-head"><div><p class="kicker">Helper · no AI service</p><h2 id="askTitle">Ask Liwa</h2></div><button type="button" class="ask-x" id="askClose" aria-label="Close">×</button></div>
      <p class="fine ask-disc">Answers come only from this app's data and rules, and never show producers' costs. English answers; some Arabic words are understood.</p>
      <div class="ask-log" id="askLog" role="log" aria-live="polite"></div>
      <div class="ask-sugg" id="askSugg"></div>
      <form class="ask-form" id="askForm"><label class="vh" for="askIn">Your question</label><input id="askIn" autocomplete="off" maxlength="200" placeholder="Ask about runs, prices, your box…" dir="auto">
        ${VOICE_IN ? '<button type="button" class="ask-mic" id="askMic" aria-label="Voice typing" aria-pressed="false"><svg class="ic" aria-hidden="true"><use href="#i-mic"/></svg></button>' : ''}
        <button type="submit" class="btn primary small" id="askSend">Ask</button></form>
      <div class="ask-voice" id="askVoice" hidden></div>`;
    document.body.appendChild(fab); document.body.appendChild(panel);
    fab.addEventListener('click', open);
    $('askClose').addEventListener('click', close);
    $('askForm').addEventListener('submit', e => { e.preventDefault(); ask($('askIn').value); });
    panel.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    if (VOICE_IN) $('askMic').addEventListener('click', mic);
  }
  function open() {
    $('askPanel').hidden = false; $('askFab').setAttribute('aria-expanded', 'true');
    if (!history.length) say(Object.assign(help(), { text: 'Hello! ' + help().text }));
    $('askIn').focus();
  }
  function close() { $('askPanel').hidden = true; $('askFab').setAttribute('aria-expanded', 'false'); if (AUDIO_ON) root.speechSynthesis.cancel(); $('askFab').focus(); }
  function ask(text) {
    text = String(text || '').trim(); if (!text) return;
    $('askIn').value = '';
    add('me', esc(text));
    let a; try { a = answer(text); } catch (e) { a = { text: 'Sorry, something went wrong while reading the app data. Nothing was changed.', source: '' }; }
    say(a);
  }
  function say(a) {
    const id = 'a' + history.length;
    const acts = (a.actions || []).map((x, i) => `<button type="button" class="btn ghost small" data-askact="${id}:${i}">${esc(x.label)}</button>`).join('');
    add('bot', `<p>${esc(a.text)}</p>${a.source ? `<p class="fine">${esc(a.source)}</p>` : ''}<div class="ask-acts">${acts}${AUDIO_ON ? `<button type="button" class="speak" data-speak="${esc(a.text)}" aria-label="Listen to this answer"><svg class="ic" aria-hidden="true"><use href="#i-sound"/></svg><span>Listen</span></button>` : ''}</div>`, id, a.actions);
    $('askSugg').innerHTML = (a.suggest || []).map(s => `<button type="button" class="chip" data-asksugg="${esc(s)}">${esc(s)}</button>`).join('');
  }
  function add(who, html, id, actions) {
    history.push({ who, id, actions });
    const d = document.createElement('div'); d.className = 'msg ' + who; d.innerHTML = html; $('askLog').appendChild(d); $('askLog').scrollTop = $('askLog').scrollHeight;
  }
  /* voice typing: explicit, one-time consent; nothing starts automatically */
  function mic() {
    let ok = false; try { ok = localStorage.getItem(VOICE_OK_KEY) === '1'; } catch (e) {}
    if (!ok) {
      $('askVoice').hidden = false;
      $('askVoice').innerHTML = `<p class="fine">Voice typing uses your browser's speech service. In Chrome, the recording is sent to Google to be turned into text. Liwa365 itself stores nothing. You can always type instead.</p>
        <button type="button" class="btn primary small" id="voiceYes">Use voice typing</button><button type="button" class="btn ghost small" id="voiceNo">Not now</button>`;
      $('voiceYes').addEventListener('click', () => { try { localStorage.setItem(VOICE_OK_KEY, '1'); } catch (e) {} $('askVoice').hidden = true; startRecog(); });
      $('voiceNo').addEventListener('click', () => { $('askVoice').hidden = true; });
      return;
    }
    startRecog();
  }
  function startRecog() {
    if (listening && recog) { recog.stop(); return; }
    try {
      recog = new SR(); recog.lang = hasArabic($('askIn').value) ? 'ar-AE' : (navigator.language || 'en-GB'); recog.interimResults = false; recog.maxAlternatives = 1;
      recog.onresult = e => { const txt = e.results[0][0].transcript; $('askIn').value = txt; ask(txt); };
      recog.onerror = e => note(e.error === 'not-allowed' ? 'Microphone permission was refused.' : 'Voice typing did not work. Please type instead.');
      recog.onend = () => { listening = false; $('askMic').setAttribute('aria-pressed', 'false'); };
      recog.start(); listening = true; $('askMic').setAttribute('aria-pressed', 'true');
    } catch (e) { note('Voice typing is not available here. Please type instead.'); }
  }

  /* ---------------- wiring ---------------- */
  if (AUDIO_ON) { document.body.classList.add('audio-on'); try { root.speechSynthesis.getVoices(); } catch (e) {} }
  document.addEventListener('click', e => {
    const sp = e.target.closest('[data-speak]'); if (sp) { speak(sp.dataset.speak, sp); return; }
    const sg = e.target.closest('[data-asksugg]'); if (sg) { ask(sg.dataset.asksugg); return; }
    const ac = e.target.closest('[data-askact]'); if (ac) { const [id, i] = ac.dataset.askact.split(':'); const h = history.find(x => x.id === id); const a = h && h.actions && h.actions[+i]; if (a) { close(); a.do(); } }
  });
  if (ASSIST_ON) build();
  root.LiwaAssist = { answer, speak, enabled: { assistant: ASSIST_ON, audio: AUDIO_ON, voiceInput: VOICE_IN } };
})(window);
