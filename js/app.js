/* Liwa365 user interface. Money and lifecycle rules: js/finance.js. Storage: js/data.js. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const aed = v => 'AED ' + (Math.round(v * 100) / 100).toLocaleString('en-GB', { maximumFractionDigits: 2 });
  const fmtDay = d => { try { return new Date(d + 'T12:00:00+04:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return d; } };
  const MODE_KEY = 'liwa365_mode';
  const Art = window.LiwaArt, LJ = window.LJ;

  let mode = LiwaData.safeStore.get(MODE_KEY) === 'pilot' ? 'pilot' : 'demo';
  { const qm = new URLSearchParams(location.search).get('mode'); if (qm === 'pilot' || qm === 'demo') mode = qm; } // product and QR links carry the mode they were made in
  let api = null, db = null, mine = null;
  let openRunId = null, cart = {}, pendingId = null, busy = false, pledgePendingId = null;

  function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 3500); }
  function block(id, list) { const el = $(id); el.innerHTML = list && list.length ? '<ul>' + list.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : ''; }
  function err(msg) { const b = $('errBanner'); b.hidden = !msg; b.textContent = msg || ''; }
  const prodOf = id => db.products.find(p => p.id === id);
  const producerName = id => (db.producers.find(p => p.id === id) || {}).name || id;
  const resOf = runId => db.reservations.filter(r => r.runId === runId);
  // Shared pilot without the organiser PIN: costs are not readable, so use the database's aggregate progress.
  const locked = () => api && api.shared && !db.private;
  const analyse = (run, opts) => {
    if (locked()) { const s = run.serverProgress || {}; return { orders: s.orders || 0, progress: Number(s.progress) || 0, breakEven: !!s.break_even, additionalOrders: s.additional_orders, serverOnly: true }; }
    return LF.analyseRun(run, resOf(run.id), db.products.filter(p => p.season === 'now'), opts);
  };
  let organiserPin = ''; // kept in memory only, never stored
  const WINDOW_TEXT = { now: 'as soon as possible', spring: 'spring', summer: 'summer harvest', any: 'any time' };

  /* ---------------- mode ---------------- */
  async function setMode(m) {
    if (m !== 'demo' && tourStep !== -1) tourEnd();
    mode = m; LiwaData.safeStore.set(MODE_KEY, m);
    api = LiwaData.makeAdapter(m); mine = LiwaData.Mine(m);
    $('m-demo').setAttribute('aria-pressed', m === 'demo'); $('m-pilot').setAttribute('aria-pressed', m === 'pilot');
    const bar = $('modebar'); bar.className = 'modebar ' + m;
    bar.textContent = m === 'demo' ? 'DEMO MODE · fictional producers, prices and orders · not real demand'
      : api.shared ? 'PILOT MODE · real test data · shared database' : 'PILOT MODE · real test data · saved on this device only (shared database not set up)';
    openRunId = null; cart = {}; organiserPin = ''; pledgePendingId = null;
    $('runDetail').hidden = true; $('runList').hidden = false; $('runsIntro').hidden = false; $('resDone').hidden = true; previewStage = null; block('resBlock', null); $('plDone').textContent = '';
    await reload();
  }
  /* v1.0 clean states: shared pilot data is kept as a read-only snapshot on this phone, so runs and My Box still show
     without signal. Only public data is kept (never costs, never the organiser's unlocked view). */
  const SNAP_KEY = 'liwa365_pilot_snapshot';
  let offlineSince = null;
  const timeOf = iso => { try { return new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dubai' }); } catch (e) { return iso; } };
  async function reload() {
    const first = !db || db.mode !== (api && api.mode);
    if (first && api.shared) { const n = $('loadNote'); if (n) n.hidden = false; }
    try {
      db = await api.load(); err(null); offlineSince = null;
      if (api.shared && !db.private) LiwaData.safeStore.set(SNAP_KEY, { at: new Date().toISOString(), db });
    } catch (e) {
      const snap = api.shared ? LiwaData.safeStore.get(SNAP_KEY) : null;
      if (snap && snap.db) {
        db = snap.db; offlineSince = snap.at;
        err(`No connection to the shared database. Showing what this phone last loaded (${timeOf(snap.at)}, UAE time). Reserving, cancelling and reconfirming need internet.`);
      } else {
        db = { producers: [], products: [], runs: [], reservations: [], pledges: [] };
        err(navigator.onLine === false ? 'You are offline. Connect to the internet to see the runs. Your My Box list is still saved on this phone.'
          : 'Could not load data: ' + e.message + (api.shared ? ' Check your internet connection and try again.' : ''));
      }
    }
    { const n = $('loadNote'); if (n) n.hidden = true; }
    if (!LiwaData.safeStore.ok) err('This browser is blocking storage (private mode?). Data may not be saved.');
    if (api.shared && organiserPin) { try { db = await api.unlock(db, organiserPin); } catch (e) { organiserPin = ''; toast(e.message); } }
    if (!api.shared && await enforceViability()) { db = await api.load(); }
    recoverPending();
    renderAll();
  }
  /** Local modes: re-check every run after cancellations, reconfirmations and cost changes.
      (The shared database does this itself in cancel_reservation and its cost triggers.) */
  async function enforceViability() {
    let changed = false;
    for (const run of db.runs) {
      const r = LF.revalidateStage(run.status, { analysis: analyse(run), reconfirmedAnalysis: analyse(run, { onlyReconfirmed: true }) });
      if (r.changed) { await api.setRunStatus(run.id, r.status, undefined, { note: r.reason }); changed = true; }
    }
    return changed;
  }
  /** If a submission's response was lost but the database has it, keep ownership on this device. */
  function recoverPending() {
    const pend = mine.pending();
    for (const kind of ['reservation', 'pledge']) {
      const x = pend[kind]; if (!x) continue;
      const found = (kind === 'reservation' ? db.reservations : db.pledges).some(r => r.id === x.id);
      if (found) { if (!mine.all().some(m => m.id === x.id)) mine.add(Object.assign({ type: kind, createdAt: new Date().toISOString(), recovered: true }, x)); mine.setPending(kind, null); }
    }
  }
  function renderAll() {
    renderDiscover(); renderRuns(); if (openRunId) renderRunDetail(); renderPledgeForm(); renderPledgeStats(); renderHarvestJourney(); renderMine(); renderWish(); if (curPanel === 'profile' && profileId) renderProfile(profileId); if (curPanel === 'product' && !busy) renderProduct();
    if (!$('v-producer').hidden) renderProducer();
    if (receiptId && !$('resDone').hidden) renderReceipt();
    placeRoutes();
  }

  /* ---------------- navigation ---------------- */
  const PANELS = ['discover', 'runs', 'pledge', 'mine', 'wish', 'profile', 'product'];
  let curPanel = 'discover';
  function go(v) {
    ['visitor', 'producer', 'about', 'privacy'].forEach(x => { $('v-' + x).hidden = x !== v; const n = $('n-' + x); if (n) n.setAttribute('aria-current', x === v ? 'page' : 'false'); });
    document.body.dataset.view = v;
    $('visNav').hidden = v === 'producer';
    if (v === 'producer') renderProducer();
    if (v === 'visitor') placeRoutes();
    window.scrollTo(0, 0);
  }
  function sub(t) {
    if ($('v-visitor').hidden) go('visitor');
    curPanel = t; document.body.dataset.panel = t;
    PANELS.forEach(x => { $('p-' + x).hidden = x !== t; const tb = $('t-' + x); if (tb) tb.setAttribute('aria-current', x === t ? 'page' : 'false'); });
    if (t === 'mine') renderMine();
    if (t === 'pledge') renderHarvestJourney();
    if (t === 'wish') renderWish();
    placeRoutes();
  }
  /** Put every visible van on its road (measured after layout). */
  function placeRoutes() { requestAnimationFrame(() => document.querySelectorAll('svg.route').forEach(svg => { if (svg.getClientRects().length) Art.placeRoute(svg); })); }

  /* ---------------- visitor: discover ---------------- */
  const visibleRuns = () => db.runs.filter(r => r.status !== 'cancelled' || resOf(r.id).length);
  const CITY_KEY = 'liwa365_city';
  function renderCityPick() {
    const cur = LiwaData.safeStore.get(CITY_KEY);
    $('cityChips').innerHTML = LF.CITIES.map(c => `<button type="button" class="chip" data-city="${esc(c)}" aria-pressed="${c === cur}">${esc(c)}</button>`).join('');
    if (!cur) { $('cityRun').innerHTML = '<p class="muted">Choose your city to see its run, or tell Liwa what you would like.</p>'; return; }
    const runs = visibleRuns().filter(r => r.city === cur && !['completed', 'cancelled'].includes(r.status));
    $('cityRun').innerHTML = runs.length ? runs.map(r => runCard(r, true)).join('')
      : `<div class="empty-state">${Art.icon('i-route')}<p><b>No run to ${esc(cur)} yet.</b></p><p class="muted">Tell producers what you want. When enough people in ${esc(cur)} ask, a producer can propose a run.</p><button type="button" class="btn primary small" data-sub="wish" data-wcity="${esc(cur)}">What should Liwa bring to ${esc(cur)}?</button></div>`;
  }
  /** Real participation per producer in this dataset: active reservations that include their products, plus interest boxes. */
  function participation() {
    const n = {};
    db.producers.forEach(p => { n[p.id] = 0; });
    db.reservations.forEach(r => { if (r.status === 'cancelled') return; const seen = new Set(Object.keys(r.items || {}).map(id => (prodOf(id) || {}).producerId).filter(Boolean)); seen.forEach(pid => { n[pid] = (n[pid] || 0) + 1; }); });
    db.pledges.forEach(x => { if (x.status !== 'interest') return; const pr = x.productId && prodOf(x.productId); if (pr) n[pr.producerId] = (n[pr.producerId] || 0) + x.qty; });
    return n;
  }
  function renderOasis() {
    const n = participation();
    $('oasisArt').innerHTML = Art.oasis(db.producers.map(p => ({ id: p.id, name: p.name, n: n[p.id] || 0 })));
    const res = db.reservations.filter(r => r.status !== 'cancelled').length, pl = db.pledges.filter(x => x.status === 'interest' && x.kind !== 'wish').length, wi = db.pledges.filter(x => x.status === 'interest' && x.kind === 'wish').length;
    $('oasisNote').textContent = (db.producers.length ? `${db.producers.length} producer${db.producers.length === 1 ? '' : 's'} · ${res} active reservation${res === 1 ? '' : 's'} · ${pl} harvest interest${pl === 1 ? '' : 's'} · ${wi} city wish${wi === 1 ? '' : 'es'}. ` : 'No producers have joined this pilot yet. ')
      + (mode === 'demo' ? 'Demo: producers and participants are fictional. ' : '') + 'An illustration of activity in this app: no real trees are planted.';
  }
  function renderDiscover() {
    renderCityPick(); renderOasis(); renderLove();
    const te = document.querySelector('.tour-entry'); if (te) te.hidden = mode !== 'demo';
    const runs = visibleRuns().filter(r => !['completed', 'cancelled'].includes(r.status)).slice(0, 3);
    $('discRuns').innerHTML = runs.length ? runs.map(r => runCard(r, true)).join('')
      : `<div class="empty-state">${Art.icon('i-route')}<p><b>No runs yet.</b></p><p class="muted">${mode === 'pilot' ? 'A producer or organiser adds real runs in the producer console first.' : 'Switch to Demo to see how runs work.'}</p></div>`;
    const idx = LJ.harvestStageIndex(today().getMonth() + 1), st = LJ.HARVEST_STAGES[idx];
    $('teaserArt').innerHTML = Art.seasonPalm(idx);
    $('teaserKicker').textContent = `Now, by the calendar: ${st.name} · ${st.title}`;
    $('prodNote').textContent = mode === 'demo' ? 'Demo producers are fictional placeholders, drawn as monograms. Real producers appear only in pilot mode, with their permission.'
      : db.producers.length ? 'Producers who agreed to take part in the pilot.' : '';
    $('discProducers').innerHTML = db.producers.length ? db.producers.map(pr => {
      const ps = db.products.filter(p => p.producerId === pr.id);
      return `<div class="producer">${Art.monogram(pr.name)}<div><b>${esc(pr.name)}</b><span class="fine">${esc(pr.place || '')}</span>
        <div class="tags">${ps.map(p => `<span class="tag ${p.season === 'summer' ? 'summer' : ''}"><span class="tag-name">${esc(p.name)}</span>${p.season === 'summer' ? '<span class="tag-season">summer</span>' : ''}</span>`).join('')}</div>
        <button type="button" class="linkbtn" data-producer="${esc(pr.id)}">Meet the producer</button></div></div>`;
    }).join('') : `<div class="empty-state">${Art.icon('i-store')}<p><b>No producers yet.</b></p><p class="muted">In pilot mode, producers are added in the producer console, only with their permission.</p></div>`;
  }
  /** v1.3 "From Liwa, with love": products first, before any delivery maths. Only what the current mode's data has. */
  function renderLove() {
    const el = $('discProducts'); if (!el) return;
    const list = db.products.filter(p => p.active !== false).sort((a, b) => (a.season === 'summer') - (b.season === 'summer'));
    const open = openRunsNow(), city = LiwaData.safeStore.get(CITY_KEY);
    if (!list.length) { el.innerHTML = `<div class="empty-state">${Art.icon('i-box')}<p><b>No products yet.</b></p><p class="muted">${mode === 'pilot' ? 'Products appear here once a producer adds them, with their permission.' : 'Switch to Demo to see example products.'}</p></div>`; return; }
    el.innerHTML = list.map(p => {
      const summer = p.season === 'summer', pr = db.producers.find(x => x.id === p.producerId);
      const mine = city && open.find(r => r.city === city);
      const av = summer ? 'Summer harvest · register interest' : !open.length ? 'No trip open right now' : mine ? `Next trip to ${mine.city}: ${fmtDay(mine.date)}` : `On ${open.length} open trip${open.length === 1 ? '' : 's'}`;
      return `<article class="love-card${summer ? ' summer' : ''}">
        <button type="button" class="love-media" data-product="${esc(p.id)}" aria-label="${esc(p.name)}">${bigArt(summer ? 'rutab' : LJ.productKind(p.name), 'card')}</button>
        <div class="love-body"><p class="love-maker"><span>${esc(pr ? pr.name : producerName(p.producerId))}</span>${pr && pr.place ? ` · <span>${esc(pr.place)}</span>` : ''}</p>
          <h3><button type="button" class="linkbtn love-name" data-product="${esc(p.id)}">${esc(p.name)}</button></h3>
          <p class="love-price">${summer ? '<span class="est">estimated</span> ' : ''}<b>${aed(p.price)}</b></p>
          <p class="love-av">${esc(av)}</p></div></article>`;
    }).join('');
  }
  /** v1.1: the large editorial product illustration (js/art-products.js), or the small icon if that file is missing. */
  const bigArt = (kind, size) => (window.LiwaProductArt ? window.LiwaProductArt.productHero(kind, { size, label: size === 'hero' }) : Art.productArt(kind));
  const today = () => (window.__lwToday ? new Date(window.__lwToday) : new Date());

  /* ---------------- visitor: runs (Unlock the Liwa Journey) ---------------- */
  /** "Orders close in X days" (v0.8.1). The date is the run's own deadline or 3 days before the run. */
  function cutoffHtml(run, tag) {
    const c = LJ.cutoffState(run, today()); if (!c) return '';
    const T = tag || 'p';
    return `<${T} class="cutoff ${c.key}">${Art.icon('i-cal')}<span class="cut-txt">${esc(c.text)}</span>${c.key === 'passed' ? '' : `<span class="cut-date">${fmtDay(c.date)}</span>`}</${T}>`;
  }
  /** "Remind me when rutab is in season" (v0.8.1): saved on the visitor's own phone; Liwa365 sends nothing. */
  function remindHtml(pid) {
    return `<div class="remind"><p><b>Remind me when rutab is in season</b></p>
      <p class="fine">Liwa365 does not collect phone numbers or send messages. Save the reminder on your own phone instead: a calendar alert on 1 July, or a WhatsApp note to yourself.</p>
      <div class="run-actions"><button type="button" class="btn ghost small" data-remind-ics="${esc(pid || '')}">${Art.icon('i-cal')} Add to my calendar (1 July)</button>
      <button type="button" class="btn ghost small" data-remind-wa="${esc(pid || '')}">${Art.icon('i-share')} Send myself a WhatsApp note</button></div></div>`;
  }
  function remind(kind, pid) {
    const p = pid ? prodOf(pid) : null, city = LiwaData.safeStore.get(CITY_KEY) || '';
    const r = LJ.seasonReminder(p, city, p ? productUrl(p.id, 'link', true) : location.origin + location.pathname, today());
    if (kind === 'ics') { download('liwa-rutab-season-reminder.ics', r.ics, 'text/calendar'); toast('Calendar reminder saved. Open the file to add it to your calendar.'); }
    else window.open(r.whatsapp, '_blank', 'noopener');
  }
  function runCard(run, compact) {
    const a = analyse(run), j = LJ.journeyState(run, a);
    return `<article class="card run${compact ? ' compact' : ''} tone-${j.tone}" aria-label="Run Liwa to ${esc(run.city)}">
      <div class="run-top"><div><p class="kicker">${fmtDay(run.date)} · ${esc(run.time)}</p><h3>Liwa → ${esc(run.city)}</h3></div><span class="pill ${j.key}">${esc(j.label)}</span></div>
      ${Art.route(run, j, { key: (compact ? 'd-' : 'l-') + run.id })}
      <p class="run-meta"><b class="pct">${j.pct}%</b> of the estimated target · ${j.orders} reservation${j.orders === 1 ? '' : 's'}</p>
      ${cutoffHtml(run)}
      ${compact ? '' : `<p class="muted">${esc(LJ.nextStepText(j))}</p>`}
      <p class="fine">${run.status === 'scheduled' ? 'Scheduled by the organiser.' : 'Not a confirmed delivery.'} ${run.proposed ? '<b>Proposed run:</b> date and pickup are not agreed yet.' : ''} Pickup: ${esc(run.pickup)}</p>
      <div class="run-actions"><button type="button" class="btn primary small" data-run="${esc(run.id)}">${j.open ? 'Build a box for this run' : 'View this run'}</button>
        ${compact ? '' : `<button type="button" class="btn ghost small" data-share="${esc(run.id)}">${Art.icon('i-share')} Invite your city</button>`}</div>
    </article>`;
  }
  function renderRuns() {
    const runs = visibleRuns();
    if (!runs.length) { $('runList').innerHTML = `<div class="card empty-state">${Art.icon('i-route')}<p><b>No runs yet.</b></p><p class="muted">${mode === 'pilot' ? 'In pilot mode, a producer or organiser must add real products and a run first (Producers → Pilot setup).' : ''}</p></div>`; return; }
    $('runList').innerHTML = runs.map(r => runCard(r, false)).join('');
  }
  function shareUrl(run) { return location.origin + location.pathname + '#run=' + encodeURIComponent(run.id); }
  async function shareRun(id) {
    const run = db.runs.find(r => r.id === id); if (!run) return;
    const j = LJ.journeyState(run, analyse(run)), url = shareUrl(run), text = LJ.shareText(run, j, url);
    if (navigator.share) { try { await navigator.share({ title: 'Liwa365 · Liwa → ' + run.city, text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
  }
  function openRun(id, startItems) {
    sub('runs');
    openRunId = id; cart = {}; prevItems = 0; prevQty = {}; block('resBlock', null); delete mpKept['run:' + id]; delete mpOpen['run:' + id];
    const pend = mine.pending().reservation;
    if (pend && pend.runId === id) { cart = Object.assign({}, pend.items); }
    else if (startItems) cart = Object.assign({}, startItems); // from a product page: start the box with that item
    $('runList').hidden = true; $('runsIntro').hidden = true; $('runDetail').hidden = false; $('resDone').hidden = true; $('btnReserve').disabled = false;
    $('btnReserve').textContent = pend && pend.runId === id ? 'Retry submission (safe, no duplicate)' : 'Submit reservation';
    if (pend && pend.runId === id) block('resBlock', ['Your last submission may not have reached the database. Tap “Retry submission”: it reuses the same reservation code, so nothing is added twice.']);
    renderRunDetail(); window.scrollTo(0, 0);
  }
  /** Tell returning visitors honestly when progress fell (cancellations or a cost change). */
  function progressNote(run, j) {
    const k = 'liwa365_' + mode + '_seen', seen = LiwaData.safeStore.get(k) || {}, prev = seen[run.id];
    seen[run.id] = j.pct; LiwaData.safeStore.set(k, seen);
    return prev != null && j.pct < prev ? `<p class="block">Progress went down from ${prev}% to ${j.pct}% since you last looked, because of cancellations or a change in the producer's costs or delivery option.</p>` : '';
  }
  async function copyLink(url) {
    try { await navigator.clipboard.writeText(url); toast('Link copied.'); }
    catch (e) { window.prompt('Copy this link:', url); }
  }
  /* ---------------- keeping a reservation when switching browser (v0.8) ---------------- */
  const IN_APP = LJ.inAppBrowser(navigator.userAgent);
  const PROMISE = 'Reserve now. No payment today. If the run goes ahead, you\u2019ll be asked to reconfirm.';
  const keepUrl = m => LJ.keepLink(location.origin + location.pathname, mode, m, window.LiwaLang ? window.LiwaLang.site() : null);
  /** Copy text; where the app's browser blocks copying, show the text selected so it can be copied by hand. */
  async function copyText(text, okMsg, fieldId) {
    try { await navigator.clipboard.writeText(text); toast(okMsg); return true; }
    catch (e) {
      const f = fieldId && $(fieldId);
      if (f) { f.hidden = false; f.focus(); f.select(); toast('Copying is blocked here. The text is selected: press and hold, then Copy.'); }
      else window.prompt('Copy this:', text);
      return false;
    }
  }
  /** Copy the reference, and move My Box to another browser with a private link (needs this phone's secret key). */
  function keepTools(m) {
    if (!m || !m.tok) return '';
    const code = LJ.refOf(m.id), fid = 'keep_' + String(m.id).replace(/[^0-9a-z]/gi, '');
    return `<div class="keep">
      ${IN_APP ? `<p class="callout inapp-note">You are in an app's own browser (Telegram, Instagram, WhatsApp…). Your box is saved only here. Copy your private link and open it in Safari or Chrome to keep it.</p>` : ''}
      <div class="run-actions"><button type="button" class="btn ghost small" data-copyref="${esc(code)}">${Art.icon('i-link')} Copy your reference</button>
      <button type="button" class="btn ${IN_APP ? 'primary' : 'ghost'} small" data-copykeep="${esc(fid)}">Copy private link for Safari or Chrome</button></div>
      <input class="keep-url" id="${esc(fid)}" readonly value="${esc(keepUrl(m))}" aria-label="Private link" hidden>
      <p class="fine">Opening the private link in another browser adds this to My Box there, so you can check, reconfirm or cancel it. Anyone with the link can do the same, so keep it to yourself.</p></div>`;
  }
  /** Add a reservation or interest from a private link to My Box in THIS browser. Returns 'added' | 'have' | 'missing'. */
  async function claimKeep(k) {
    if (k.mode && k.mode !== mode) await setMode(k.mode);
    const r = db.reservations.find(x => x.id === k.id), p = r ? null : db.pledges.find(x => x.id === k.id);
    if (!r && !p) return 'missing';
    const have = mine.all().find(x => x.id === k.id);
    if (have && have.tok) return 'have';
    const items = Object.keys(k.items || {}).length ? k.items : (r && r.items) || {};
    const entry = r ? { type: 'reservation', id: k.id, tok: k.tok, runId: r.runId, items, createdAt: r.createdAt || new Date().toISOString(), sharedAt: null, recovered: true }
      : { type: p.kind === 'wish' ? 'wish' : 'pledge', id: k.id, tok: k.tok, city: p.city, productId: p.productId, category: p.category, qty: p.qty, createdAt: p.createdAt || new Date().toISOString(), recovered: true };
    if (have) mine.update(k.id, Object.assign(entry, { viewOnly: false })); else mine.add(entry);
    return 'added';
  }
  function keepMessage(res, id) {
    const code = LJ.refOf(id);
    return res === 'added' ? `Reservation ${code} is now in My Box in this browser. You can check, reconfirm or cancel it here.`
      : res === 'have' ? `Reservation ${code} is already in My Box in this browser.`
      : 'This private link is not for a reservation in the current data. Nothing was added.';
  }
  function closeRun() { openRunId = null; $('runDetail').hidden = true; $('runList').hidden = false; $('runsIntro').hidden = false; renderRuns(); placeRoutes(); }
  function renderRunDetail() {
    const run = db.runs.find(r => r.id === openRunId); if (!run) return closeRun();
    const a = analyse(run), j = LJ.journeyState(run, a), open = j.open;
    const waText = LJ.shareText(run, j, shareUrl(run));
    $('runHead').innerHTML = `<div class="run-top"><div><p class="kicker">${fmtDay(run.date)} · ${esc(run.time)}</p><h2 class="display">Liwa → ${esc(run.city)}</h2></div><span class="pill ${j.key}">${esc(j.label)}</span></div>
      ${Art.route(run, j, { key: 'h-' + run.id, big: true })}
      <div class="j-figs"><div><b>${j.pct}%</b><span>of the estimated target</span></div><div><b>${j.orders}</b><span>reservation${j.orders === 1 ? '' : 's'} so far</span></div>
        <div><b>${j.needsProducer ? 'Needed' : 'Done'}</b><span>producer approval</span></div><div><b>${j.needsReconfirm ? 'Needed' : 'Done'}</b><span>customer reconfirmation</span></div></div>
      ${cutoffHtml(run)}${LJ.cutoffState(run, today()) ? `<p class="fine">Orders close ${LJ.CUTOFF_DAYS} days before the run, so producers have time to pick, pack and confirm stock.</p>` : ''}
      <p class="next">${esc(LJ.nextStepText(j))} <button type="button" class="speak" data-speak-run="${esc(run.id)}" data-speak="${esc(`Liwa to ${run.city}. ${j.pct} percent of the estimated target. ${j.label}. ${LJ.nextStepText(j)}`)}" aria-label="Listen">${Art.icon('i-sound')}<span>Listen</span></button></p>
      <p class="fine">The van shows <b>financial progress</b> toward the estimated cost of the trip. It is not a vehicle location.${j.pct >= 100 && j.needsProducer ? ' 100% means the estimated target only: producer approval, stock and your reconfirmation are still needed.' : ''}${run.proposed ? ' Proposed date: not confirmed.' : ''}</p>
      <ol class="milestones" aria-label="Milestones">${j.milestones.map(m => `<li class="${m.done ? 'done' : ''}">${m.done ? Art.icon('i-check') : Art.icon('i-lock')}<span>${esc(m.label)}</span></li>`).join('')}</ol>
      <p class="fine">Pickup: ${esc(run.pickup)}. Submitting is not a purchase. The run only goes ahead after producer approval and your reconfirmation. Percentages are estimates from the producer's costs, which stay private.</p>
      <div class="run-actions"><a class="btn ghost small" href="https://wa.me/?text=${encodeURIComponent(waText)}" target="_blank" rel="noopener" id="inviteWa">${Art.icon('i-share')} Invite others in ${esc(run.city)}</a>
        <button type="button" class="btn ghost small" data-share="${esc(run.id)}">Share link</button><button type="button" class="btn ghost small" data-copy="${esc(shareUrl(run))}">${Art.icon('i-link')} Copy link</button></div>
      ${progressNote(run, j)}
      ${(run.journeyPublic && (run.journeyConfirmed || run.producerTravelling) || run.journeyHint) && ['collecting', 'producer_review'].includes(run.status) ? '<p class="jhint">An existing journey may help bring this run to your city. It is not a confirmed delivery.</p>' : ''}`;
    const now = db.products.filter(p => p.season === 'now');
    const byProducer = db.producers.filter(pr => now.some(p => p.producerId === pr.id));
    $('prodList').innerHTML = byProducer.map(pr => `<div class="pgroup"><div class="pgroup-h">${Art.monogram(pr.name)}<div><b>${esc(pr.name)}</b><span class="fine">${esc(pr.place || '')}</span></div></div>` +
      now.filter(p => p.producerId === pr.id).map(p => `<div class="item${cart[p.id] ? ' in' : ''}" id="row_${esc(p.id)}">${bigArt(LJ.productKind(p.name), 'card')}<div class="nm">${esc(p.name)}<small>${aed(p.price)} · ${open ? 'available for this run' : 'run closed to new reservations'}</small></div>
        <div class="ctr"><button type="button" data-add="${esc(p.id)}:-1" aria-label="Fewer ${esc(p.name)}" ${open ? '' : 'disabled'}>−</button><output id="c_${esc(p.id)}" aria-label="Quantity of ${esc(p.name)}">${cart[p.id] || 0}</output><button type="button" data-add="${esc(p.id)}:1" aria-label="More ${esc(p.name)}" ${open ? '' : 'disabled'}>+</button></div></div>`).join('') + '</div>').join('')
      || '<p class="muted">No products on this run yet.</p>';
    renderTotal();
    $('btnReserve').hidden = !open; $('reserveNote').hidden = !open;
    if (!open) block('resBlock', ['This run is no longer taking new reservations.']);
    placeRoutes();
  }
  let prevItems = 0, prevQty = {}, lastAdd = null;
  function renderTotal() {
    const s = LJ.boxSummary(cart, db.products.filter(p => p.season === 'now'));
    const names = {}; s.producerIds.forEach(pid => { names[pid] = producerName(pid); });
    // v1.1: the 2.5D Liwa Box (js/box.js); the old flat box stays as the fallback if that file is missing
    const B = window.LiwaBox, el = $('boxArt'), before = B ? B.positions(el) : null, chg = lastAdd; lastAdd = null;
    el.innerHTML = B ? B.render(s, { names, prevQty }) : Art.box(s, prevQty, { names });
    if (B) B.animateChange(el, before, chg && chg.d > 0 && (prevQty[chg.id] || 0) === 0 ? { added: chg.id, fromEl: chg.el } : null);
    prevQty = Object.assign({}, cart); prevItems = s.items;
    const sticky = $('boxSticky'); if (sticky) { sticky.hidden = !s.items; sticky.innerHTML = `<span><b>${s.items}</b> item${s.items === 1 ? '' : 's'} · <b>${s.producers}</b> producer${s.producers === 1 ? '' : 's'} · <b>${aed(s.total)}</b></span><button type="button" class="btn primary small" data-gores="1">Review &amp; submit</button>`; }
    $('boxStats').innerHTML = `<div><b>${s.items}</b><span>item${s.items === 1 ? '' : 's'}</span></div><div><b id="boxProducers">${s.producers}</b><span>producer${s.producers === 1 ? '' : 's'}</span></div><div><b>${aed(s.total)}</b><span>estimate</span></div>`;
    $('total').textContent = aed(s.total);
    const mpRun = openRunId && db.runs.find(r => r.id === openRunId), mp = $('missingPiece');
    if (mp) mp.innerHTML = mpRun ? missingPieceHtml(mpRun, { key: 'run:' + mpRun.id }) : '';
  }
  function addToCart(id, d) {
    const q = Math.max(0, Math.min(LF.LIMITS.qty[1], (cart[id] || 0) + d)); if (q) cart[id] = q; else delete cart[id];
    $('c_' + id).textContent = q; const row = $('row_' + id); if (row) row.classList.toggle('in', q > 0);
    renderTotal();
  }

  const OPEN_STATUSES = ['collecting', 'producer_review']; // the only stages that accept reservations (also enforced by the data layer and SQL)
  const RES_LABELS = { idle: 'Submit reservation', retry: 'Retry submission (safe, no duplicate)' };
  /**
   * The one reservation path for the run page box AND the single-product page. Same pending-key retry,
   * same one-reservation-per-phone-per-run rule, same data adapter. Returns {id, code, jBefore, jNow, runNow} or null.
   */
  async function placeReservation(run, items, show, btn, labels) {
    if (!run || !OPEN_STATUSES.includes(run.status)) { show(['This run is no longer taking reservations.']); return null; }
    const errors = LF.validateItems(items, db.products.filter(p => p.season === 'now'));
    if (errors.length) { show(errors); return null; }
    let pend = mine.pending().reservation;
    if (!pend || pend.runId !== run.id) {
      const active = mine.all().find(m => m.type === 'reservation' && m.runId === run.id && (db.reservations.find(r => r.id === m.id) || {}).status !== 'cancelled' && db.reservations.some(r => r.id === m.id));
      if (active) { show([`This phone already has reservation ${active.id.slice(0, 8).toUpperCase()} on this run. To change it, cancel it in My Box first.`]); return null; }
      pend = { id: LiwaData.uuid(), tok: LiwaData.token(), runId: run.id, items: Object.assign({}, items) };
    } else pend.items = Object.assign({}, items);
    try { mine.setPending('reservation', pend); } catch (e) { show([e.message]); return null; }
    show(null); busy = true; btn.disabled = true; btn.textContent = 'Submitting…';
    const jBefore = LJ.journeyState(run, analyse(run));
    const { id, tok } = pend;
    try {
      const r = await api.createReservation({ id, runId: run.id, items: Object.assign({}, items), tok });
      if (r === 'exists') toast('Already received. Nothing was added twice.');
      if (!mine.all().some(m => m.id === id)) mine.add({ type: 'reservation', id, tok, runId: run.id, items: Object.assign({}, items), createdAt: new Date().toISOString(), sharedAt: null });
      mine.setPending('reservation', null);
      await reload();
      const runNow = db.runs.find(r => r.id === run.id) || run;
      return { id, code: LJ.refOf(id), jBefore, jNow: LJ.journeyState(runNow, analyse(runNow)), runNow };
    } catch (e) {
      if (/no longer taking reservations|not taking reservations|unknown run/i.test(e.message)) { // a definite refusal: retrying cannot help
        mine.setPending('reservation', null); busy = false; btn.hidden = true;
        show(['This run is no longer taking reservations. Nothing was reserved. Reload the page to see the runs that are open now, or register interest.']);
        return null;
      }
      show([e.message + ' Your reservation code is kept on this phone; tap “Retry submission” when you have signal. It will not be added twice.']);
      busy = false; btn.disabled = false; btn.textContent = labels.retry;
      return null;
    }
  }
  async function reserve() {
    if (busy) return;
    const run = db.runs.find(r => r.id === openRunId);
    const sent = Object.assign({}, cart);
    const out = await placeReservation(run, sent, l => block('resBlock', l), $('btnReserve'), RES_LABELS);
    if (!out) return;
    const { id, code, jBefore, jNow, runNow } = out;
    const sum = LJ.boxSummary(sent, db.products.filter(p => p.season === 'now'));
    receiptId = id; renderReceipt();
    cart = {}; prevItems = 0; prevQty = {}; renderRunDetail(); playSeal(code, sum, runNow, jBefore, jNow); $('resDone').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    busy = false; $('btnReserve').disabled = false; $('btnReserve').textContent = RES_LABELS.idle;
  }

  /** The receipt under the run page box. Rebuilt from this phone's entry, so it follows the demo add-on. */
  let receiptId = null;
  function renderReceipt() {
    const el = $('resDone'), m = receiptId && mine.all().find(x => x.id === receiptId);
    const run = m && db.runs.find(r => r.id === m.runId);
    if (!m || !run) { el.hidden = true; return; }
    const id = m.id, code = LJ.refOf(id), sum = LJ.boxSummary(m.items || {}, db.products.filter(p => p.season === 'now'));
    const jNow = LJ.journeyState(run, analyse(run));
    const lines = sum.lines.map(l => `${l.qty} x ${l.name}`).join('\n');
    const msg = `Liwa365 reservation ${code} (not yet confirmed)\nRun: Liwa to ${run.city}, ${fmtDay(run.date)} ${run.time}\nPickup: ${run.pickup}\n${lines}\nTotal on pickup: ${aed(sum.total)}\nNo payment today. If the run goes ahead, I will be asked to reconfirm.`;
    el.hidden = false;
    el.innerHTML = `<div class="rc-head">${Art.logo()}<div><p class="kicker">Community participation receipt</p><h3 class="display">Your box is on the journey</h3></div></div>
      <p><b>Reservation submitted.</b> Code <b class="code">${esc(code)}</b>. Status: <b>submitted, not yet confirmed</b>.</p>
      <p class="promise">${esc(PROMISE)}</p>
      <dl class="rc">
        <div><dt>Run</dt><dd>Liwa → ${esc(run.city)}, ${fmtDay(run.date)} · ${esc(run.pickup)}</dd></div>
        <div><dt>In your box</dt><dd>${sum.lines.map(l => `${l.qty} × ${esc(l.name)}`).join('<br>')}</dd></div>
        <div><dt>Producers you are supporting</dt><dd>${sum.producers} (${sum.producerIds.map(pid => esc(producerName(pid))).join(', ')})</dd></div>
        <div><dt>Potential purchase value</dt><dd>${aed(sum.total)} <span class="fine">paid on pickup only if the run goes ahead. It is not income for any producer until the run is completed.</span></dd></div>
        <div><dt>The run now</dt><dd>${jNow.pct}% of the estimated target · ${esc(jNow.label)}</dd></div>
      </dl>
      ${tripMakerHtml(id)}
      ${receiptPiece(run, id)}
      <p class="muted">Next: the producer reviews the run. If it goes ahead you will be asked to reconfirm in “My Box”. Nothing is sent to you automatically, so keep your code.</p>
      ${keepTools(m)}
      <div class="run-actions"><a class="btn primary small" id="waShare" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Share reservation via WhatsApp</a>
      <button type="button" class="btn ghost small" data-share="${esc(run.id)}">${Art.icon('i-share')} Invite others to this run</button>
      ${checkBtn(run, 'icsBtn')}${window.LiwaPostcard ? `<button type="button" class="btn ghost small" data-postcard="${esc(id)}">Make a postcard</button>` : ''}</div>
      <div class="postcard-wrap" id="pcWrap" hidden></div>
      <p class="fine">No pickup date goes in your calendar yet: the run is tentative until the producer approves it and you reconfirm. Liwa365 sends no messages.</p>`;
    $('waShare').addEventListener('click', () => mine.update(id, { sharedAt: new Date().toISOString() }));
    placeRoutes();
  }

  /** v1.1 Living Postcard: city, products, makers and the honest run status only (never the code, token or private link). */
  function showPostcard(resId) {
    const m = mine.all().find(x => x.id === resId), run = m && db.runs.find(r => r.id === m.runId), w = $('pcWrap'); if (!m || !run || !w) return;
    const sum = LJ.boxSummary(m.items || {}, db.products.filter(p => p.season === 'now')), j = LJ.journeyState(run, analyse(run));
    const svg = window.LiwaPostcard.svg({ city: run.city, pct: j.pct, products: sum.lines.map(l => `${l.qty} × ${l.name}`), makers: sum.producerIds.map(producerName) });
    w._svg = svg; w.hidden = false;
    w.innerHTML = `<div class="postcard">${svg}</div><p class="fine">Your postcard shows no reservation code or private link. It is a keepsake, not a confirmation.</p>
      <button type="button" class="btn primary small" data-pcsave>Save picture</button>`;
    w.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
  }

  /* ---------------- v1.2 The Missing Piece ----------------
   * Small additions that would bring a run to its estimated target, each checked by recomputing the whole run
   * (LF.missingPiece → compareFulfilment). Needs the run's costs, so it appears in Demo and for the organiser;
   * pilot visitors without the PIN keep the server's "about N more orders" message (costs stay private). */
  const mpKept = {}, mpOpen = {};
  const mpSig = items => Object.keys(items).sort().map(id => id + ':' + items[id]).join(',');
  const mpLine = o => o.lines.map(l => `<span class="mp-l">${l.qty} × ${esc(l.name)}</span>`).join('<span class="mp-or" aria-hidden="true">+</span>');
  function mpAnalysis(run, extraOrderItems, orderId) {
    const base = resOf(run.id), items = extraOrderItems;
    const orders = orderId ? base.map(o => (o.id === orderId ? Object.assign({}, o, { items }) : o)) : base.concat([{ id: '__preview__', items, status: 'submitted' }]);
    return LF.compareFulfilment(run, orders, nowProducts()).current.analysis;
  }
  /** On a receipt (demo): other verified ways to close the gap, collapsed so it never pushes; the trip-maker suggestion above is not repeated. */
  function receiptPiece(run, id) {
    if (mode !== 'demo' || tmAdded[id] || !api || !api.addItemDemo) return '';
    return missingPieceHtml(run, { key: 'res:' + id, orderId: id, exclude: (LF.tripMaker(run, resOf(run.id), db.products, id) || { product: {} }).product.id });
  }
  function missingPieceHtml(run, ctx) {
    if (locked() || !run || mpKept[ctx.key]) return '';
    const r = LF.missingPiece(run, resOf(run.id), db.products, ctx.orderId ? { orderId: ctx.orderId } : { base: cart });
    if (r.state === 'closed' || r.state === 'unavailable' || r.state === 'reached') return '';
    const opts = (ctx.exclude ? r.options.filter(o => !(Object.keys(o.items).length === 1 && o.items[ctx.exclude] === 1)) : r.options);
    const large = opts.length && opts[0].addSpend > 150;
    const open = ctx.open || mpOpen[ctx.key] ? ' open' : '';
    const body = !opts.length ? `<p>No small addition from this run's products closes the gap right now. Sharing the run with others is the honest way forward.</p>`
      : `<p>${ctx.orderId ? 'Any one of these, added to your reservation, would also bring the run to its estimated target.' : 'Any one of these would bring the run to its estimated target.'} Each was checked against the run's full numbers.</p>
        ${large ? '<p class="fine">That is a large addition. Inviting others to the run is usually the better way.</p>' : ''}
        <ol class="mp-list">${opts.map((o, i) => `<li class="mp-opt">
          <div class="mp-what">${mpLine(o)}</div>
          <dl class="mp-nums"><div><dt>Extra</dt><dd>${aed(o.addSpend)}</dd></div><div><dt>${ctx.orderId ? 'Your reservation' : 'Your box'}</dt><dd>${aed(o.newBoxTotal)}</dd></div><div><dt>The run would be at</dt><dd>${o.afterPct}%</dd></div>${o.newProducers ? `<div><dt>Makers new to your box</dt><dd>${o.newProducers}</dd></div>` : ''}</dl>
          <div class="mp-act"><button type="button" class="btn ghost small" data-mppreview="${esc(ctx.key)}" data-mpi="${i}" data-mpitems="${esc(mpSig(o.items))}" aria-expanded="false">Preview</button>
          <button type="button" class="btn primary small" data-mpadd="${esc(ctx.key)}" data-mpi="${i}" data-mpitems="${esc(mpSig(o.items))}">${ctx.orderId ? 'Add to my reservation' : 'Add to my box'}</button></div>
          <div class="mp-prev" hidden></div></li>`).join('')}</ol>`;
    return `<details class="card missing-piece" data-mpkey="${esc(ctx.key)}"${open}><summary><span class="kicker">The missing piece</span><b>${ctx.orderId ? 'Other ways to close the gap' : 'What would bring this run to its target?'}</b></summary>
      ${body}
      <p class="fine">It is still an estimate: the producer reviews the run before anything is confirmed. Nothing is added unless you tap Add.</p>
      <div class="mp-foot"><button type="button" class="btn ghost small" data-mpkeep="${esc(ctx.key)}">Keep my current box</button><button type="button" class="btn ghost small" data-share="${esc(run.id)}">${Art.icon('i-share')} Invite someone to this run</button></div></details>`;
  }
  function mpState(key) {
    // key: 'run:<runId>' (new reservation built from the cart) or 'res:<reservationId>' (add to an existing reservation, demo)
    const [kind, id] = key.split(':');
    if (kind === 'run') { const run = db.runs.find(r => r.id === id); return run && { run, r: LF.missingPiece(run, resOf(run.id), db.products, { base: cart }) }; }
    const res = db.reservations.find(x => x.id === id), run = res && db.runs.find(r => r.id === res.runId);
    return run && { run, res, r: LF.missingPiece(run, resOf(run.id), db.products, { orderId: id }) };
  }
  function mpOption(key, i, btn) {
    const st = mpState(key); if (!st) return null;
    // the list on screen may be older than the data: use only an option with exactly the same items, recomputed now
    const o = st.r.options.find(x => mpSig(x.items) === btn.dataset.mpitems) || null;
    return o ? Object.assign({ key }, st, { o }) : null;
  }
  function mpPreview(key, i, btn) {
    const x = mpOption(key, i, btn), box = btn.closest('.mp-opt').querySelector('.mp-prev');
    if (!x) { toast('This suggestion no longer applies. Nothing was changed.'); renderTotal(); return; }
    if (!box.hidden) { box.hidden = true; btn.setAttribute('aria-expanded', 'false'); return; }
    const items = Object.assign({}, x.res ? x.res.items : cart); for (const [id, q] of Object.entries(x.o.items)) items[id] = (items[id] || 0) + q;
    const j0 = LJ.journeyState(x.run, analyse(x.run)), j1 = LJ.journeyState(x.run, mpAnalysis(x.run, items, x.res && x.res.id));
    box.innerHTML = `${Art.route(x.run, j1, { key: 'mp-' + key + '-' + i, from: j0.markerT })}<p class="fine">Preview only. Nothing has been added.</p>`;
    box.hidden = false; btn.setAttribute('aria-expanded', 'true'); placeRoutes();
  }
  async function mpAdd(key, i, btn) {
    if (busy) return;
    const x = mpOption(key, i, btn);
    if (!x) { toast('This suggestion no longer applies. Nothing was changed.'); renderTotal(); refreshReceipts(); return; }
    if (!x.res) { // run page: put the items in the box; the visitor still reviews and submits
      for (const [id, q] of Object.entries(x.o.items)) cart[id] = (cart[id] || 0) + q;
      renderRunDetail(); toast('Added to your box. Review it, then submit when you are ready.'); return;
    }
    const m = mine.all().find(y => y.id === x.res.id); if (!m || mode !== 'demo' || !api.addItemDemo) return;
    busy = true; btn.disabled = true;
    const jBefore = LJ.journeyState(x.run, analyse(x.run)); let ok = true; const added = {};
    try { for (const [id, q] of Object.entries(x.o.items)) for (let k = 0; k < q && ok; k++) { ok = await api.addItemDemo(x.res.id, m.tok, id); if (ok) added[id] = (added[id] || 0) + 1; } } catch (e) { ok = false; toast(e.message); }
    if (Object.keys(added).length) { const items = Object.assign({}, m.items); for (const [id, q] of Object.entries(added)) items[id] = (items[id] || 0) + q; mine.update(x.res.id, { items });
      const mi = trMine(x.res.items); tmAdded[x.res.id] = { name: x.o.lines.map(l => `${l.qty} × ${l.name}`).join(' + '), fromT: jBefore.markerT, beforePct: jBefore.pct, t: null, mineLabel: mi.label, mineProducer: mi.producerId }; }
    if (!ok) toast('That change is not possible at this stage. Nothing more was changed.');
    busy = false; await reload();
    const done = document.querySelector('.tripmaker.done'); if (done) { done.setAttribute('tabindex', '-1'); done.focus(); }
  }

  /* ---------------- "The box that makes the trip possible" (demo runs only) ---------------- */
  const tmAdded = {}, tmDismissed = {};
  const TM_HEAD = { honey: 'This honey could make the trip possible', dates: 'These dates could make the trip possible', syrup: 'This date syrup could make the trip possible',
    craft: 'This craft piece could make the trip possible', rutab: 'This rutab could make the trip possible', other: 'This item could make the trip possible' };
  /** One optional suggestion on a receipt: an in-stock item from another maker that brings the run to its estimated target.
   *  Same engine as Smart Rescue (LF.tripMaker). Demo mode only; hidden as soon as it no longer applies. */
  /* v1.0 Trip Receipt: the same suggestion, shown as two versions of the same route side by side, two makers whose
   * routes meet at one pickup point, and (after Add) the van waiting at the gate. Demo only; same numbers as LF.tripMaker. */
  const TR_CAT = { dates: 'Dates', syrup: 'Date syrup', honey: 'Honey', craft: 'Sadu craft', rutab: 'Rutab' };
  const shortName = p => String((p && p.name) || '').split(',')[0].trim();
  function trMine(items) {
    const ps = Object.keys(items || {}).map(prodOf).filter(Boolean), cats = [...new Set(ps.map(p => LF.categoryOf(p)))];
    return { label: cats.length === 1 && TR_CAT[cats[0]] ? TR_CAT[cats[0]] : 'Your box', producerId: ps.length ? ps[0].producerId : null };
  }
  function trMakers(run, mineP, addP, added) {
    const card = (id, who, what, cls) => { const pr = db.producers.find(x => x.id === id) || { name: producerName(id), place: '' };
      return `<div class="tr-maker ${cls}"><span class="tr-who">${esc(who)}</span><b>${esc(pr.name)}</b>${pr.place ? `<span class="fine">${esc(pr.place)}</span>` : ''}<span class="tr-what">${esc(what)}</span></div>`; };
    return `<div class="tr-meet">
      <div class="tr-makers">${card(mineP.producerId, 'Your maker', mineP.what, 'a')}${card(addP.producerId, 'Another Liwa maker', shortName(addP), 'b' + (added ? '' : ' pending'))}</div>
      ${trMergeArt(added)}
      <p class="tr-pin"><span class="tr-who">One pickup point</span><b>${esc(run.city)}</b><span class="fine">${esc(run.pickup || '')}</span></p></div>`;
  }
  /** v1.1: two farm tracks meet on one road to one pickup point (illustration; the second track is dashed until added). */
  function trMergeArt(added) {
    const S = window.LiwaScene, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const A = 'M70,4 C70,34 112,36 150,58', B = 'M230,4 C230,34 188,36 150,58', M = 'M150,58 L150,80';
    const palms = S ? [[54, 22, 20, 3], [84, 20, 15, 4], [246, 22, 20, 6], [216, 20, 15, 7]].map(([x, y, h, sd]) => S.palm(x, y, h, { seed: sd, flat: '#7E8A5E' })).join('') : '';
    const parcel = (d, delay) => still ? '' : `<g class="tr-parcel"><rect x="-4" y="-3.4" width="8" height="6.8" rx="1" fill="#C89B63" stroke="#8C5E2E" stroke-width=".7"/><path d="M0,-3.4 v6.8" stroke="#214E3B" stroke-width="1.3"/><animateMotion dur="1.6s" begin="${delay}s" fill="freeze" path="${d} L150,80" keyTimes="0;1" keyPoints="0;1" calcMode="spline" keySplines=".4 0 .2 1"/></g>`;
    return `<svg class="tr-merge${added ? ' added' : ''}" viewBox="0 0 300 92" aria-hidden="true" focusable="false">
      <path d="M0,40 C60,30 110,44 150,40 S250,30 300,40 V92 H0 Z" fill="#F1D3A2" opacity=".55"/>${palms}
      <path class="tr-bed" d="${A}"/><path class="tr-bed" d="${B}"/><path class="tr-bed" d="${M}"/>
      <path class="tr-a" pathLength="1" d="${A}"/><path class="tr-b${added ? ' grow' : ' dash'}" pathLength="1" d="${B}"/><path class="tr-m" pathLength="1" d="${M}"/>
      ${parcel(A, 0.2)}${added ? parcel(B, 0.5) : ''}
      <g transform="translate(150 84)"><path d="M0,6 C-6,-1 -7,-4 -7,-7 a7,7 0 0 1 14,0 c0,3 -1,6 -7,13 Z" transform="translate(0 -8)" fill="#214E3B"/><use href="#star8" x="-4" y="-19" width="8" height="8" style="color:#C5A059"/></g>
    </svg>`;
  }
  function trCompare(run, t, mineLabel, added) {
    const col = (title, total, pct, cls) => `<div class="tr-col ${cls}"><span class="tr-t">${esc(title)}</span><b class="tr-aed">${aed(total)}</b>
      <span class="tr-run">${esc(run.city)} run at ${pct}%</span><div class="mini" aria-hidden="true"><i style="width:${Math.min(100, pct)}%"></i></div></div>`;
    return `<div class="tr-compare">${col(mineLabel + ' only', t.oldTotal, t.beforePct, added ? 'was' : 'now')}${col(mineLabel + ' + ' + shortName(t.product), t.newTotal, t.afterPct, added ? 'now chosen' : 'after')}</div>`;
  }
  /** One optional suggestion on a receipt: an in-stock item from another maker that brings the run to its estimated target.
   *  Same engine as Smart Rescue (LF.tripMaker). Demo mode only; hidden as soon as it no longer applies. */
  function tripMakerHtml(resId) {
    if (mode !== 'demo' || !api || typeof api.addItemDemo !== 'function') return '';
    const m = mine.all().find(x => x.id === resId); if (!m || !m.tok) return '';
    const r = db.reservations.find(x => x.id === resId), run = r && db.runs.find(x => x.id === r.runId);
    if (!run) return '';
    if (tmAdded[resId]) {
      const a = tmAdded[resId], j = LJ.journeyState(run, analyse(run)), reached = j.pct >= 100;
      const two = a.mineProducer && a.t && a.t.product && a.t.product.producerId !== a.mineProducer;
      return `<div class="tripmaker trip-receipt done" role="status"><p class="kicker">Demo · fictional makers and numbers</p>
        ${two ? '<p class="tr-sig">Two families. One journey.</p>' : ''}
        <h4>Trip receipt</h4>
        ${a.t ? trCompare(run, a.t, a.mineLabel, true) : ''}
        ${a.t ? trMakers(run, { producerId: a.mineProducer, what: a.mineLabel }, a.t.product, true) : ''}
        <p><b>Added: 1 × ${esc(a.name)}.</b></p>
        ${Art.route(run, j, { key: 'tm-' + resId, from: a.fromT })}
        <p class="tr-gate">${reached ? 'Target reached. Awaiting producer review.' : esc(j.label)}</p>
        <p class="tm-ba-line">${a.beforePct}% → ${j.pct}% of the estimated target</p>
        ${two && reached && a.beforePct < 100 ? `<p class="tr-two">Products from two Liwa families can now travel together to ${esc(run.city)}, subject to the producer's review and your reconfirmation.</p>` : ''}
        <p class="tr-idea">One purchase from one Liwa maker can help another maker’s order reach the city.</p>
        <p class="fine">Pickup isn\u2019t confirmed until the organiser approves it. No payment today.</p>
        <p class="fine">Demo only: fictional makers and numbers, and no real van. In the pilot, a reservation cannot be changed this way yet.</p></div>`;
    }
    if (tmDismissed[resId]) return `<p class="fine tm-kept" role="status">Kept as it is. Nothing was added.</p>`;
    const t = LF.tripMaker(run, resOf(run.id), db.products, resId); if (!t) return '';
    const p = t.product, head = TM_HEAD[LF.categoryOf(p)] || TM_HEAD.other, mi = trMine(r.items);
    const keep = mi.label === 'Your box' ? 'Keep my box as it is' : `Keep my ${mi.label.toLowerCase()} only`;
    return `<div class="tripmaker trip-receipt" id="tm-${esc(resId)}"><p class="kicker">Demo run · optional</p>
      ${mi.producerId && mi.producerId !== p.producerId ? '<p class="tr-sig">Two families. One journey.</p>' : ''}
      <h4>${esc(head)}</h4>
      <p>Add 1 × ${esc(p.name)} from ${esc(producerName(p.producerId))}, another Liwa maker, to bring this run to its minimum.</p>
      ${trCompare(run, t, mi.label, false)}
      ${trMakers(run, { producerId: mi.producerId, what: mi.label }, p, false)}
      <p class="fine">Your reservation stays as it is unless you tap Add. Pickup isn\u2019t confirmed until the organiser approves it. No payment today.</p>
      <div class="tr-actions"><button type="button" class="btn primary" data-tmadd="${esc(resId)}" data-tmprod="${esc(p.id)}">Add ${esc(shortName(p))} to my box</button><button type="button" class="btn keep" data-tmno="${esc(resId)}">${esc(keep)}</button></div></div>`;
  }
  function refreshReceipts() { if (receiptId && !$('resDone').hidden) renderReceipt(); if (curPanel === 'product' && !busy) renderProduct(); }
  async function tmAdd(resId, pid, btn) {
    if (busy) return;
    const m = mine.all().find(x => x.id === resId), r = db.reservations.find(x => x.id === resId), run = r && db.runs.find(x => x.id === r.runId);
    const t = run && LF.tripMaker(run, resOf(run.id), db.products, resId);
    if (!m || !t || t.product.id !== pid) { toast('This suggestion no longer applies. Nothing was changed.'); refreshReceipts(); return; }
    busy = true; btn.disabled = true;
    const jBefore = LJ.journeyState(run, analyse(run));
    try {
      const ok = await api.addItemDemo(resId, m.tok, pid);
      if (ok) { mine.update(resId, { items: Object.assign({}, m.items, { [pid]: ((m.items || {})[pid] || 0) + 1 }) }); const mi = trMine(r.items); tmAdded[resId] = { name: t.product.name, fromT: jBefore.markerT, beforePct: jBefore.pct, t, mineLabel: mi.label, mineProducer: mi.producerId }; }
      else toast('That change is not possible at this stage. Nothing was changed.');
    } catch (e) { toast(e.message); }
    busy = false; await reload();
    const box = document.querySelector('.tripmaker.done'); if (box) { box.setAttribute('tabindex', '-1'); box.focus(); }
  }

  /* ---------------- Pack, Seal & Join (only after the reservation was saved) ---------------- */
  let sealTimer = null, sealFinish = null;
  function playSeal(code, sum, run, jBefore, jNow) {
    const ov = $('sealOv'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const unlocked = jBefore.pct < 100 && jNow.pct >= 100;
    const B = window.LiwaBox, names = {}; sum.producerIds.forEach(pid => { names[pid] = producerName(pid); });
    $('sealArt').innerHTML = B ? B.sealed(code, sum.producers, sum, { names }) : Art.sealedBox(code, sum.producers);
    if (B) { if (sealFinish) sealFinish(); sealFinish = B.playSeal($('sealArt')); }
    $('sealTitle').textContent = 'Your box is sealed';
    $('sealStep').textContent = `Pack · Seal · Join · reference ${code}`;
    $('sealJoin').innerHTML = `<p><b>${sum.items} item${sum.items === 1 ? '' : 's'} from ${sum.producers} producer${sum.producers === 1 ? '' : 's'}</b>, saved as reservation <b class="code">${esc(code)}</b>.</p>
      ${Art.route(run, jNow, { key: 'seal-' + run.id, from: jBefore.markerT })}
      <p class="join-msg">Your reservation has brought Liwa a little closer to your city.</p><p class="fine seal-honest">The sealed box means your reservation is saved. Nothing has been packed, paid for or sent.</p><button type="button" class="speak" data-speak-seal="${unlocked ? 1 : 0}" data-code="${esc(code)}" data-speak="${esc(`Your box is sealed. Reservation ${code.split('').join(' ')}. Your reservation has brought Liwa a little closer to your city. ${unlocked ? 'The estimated target is reached, but this is not a confirmed delivery yet.' : ''}`)}" aria-label="Listen">${Art.icon('i-sound')}<span>Listen</span></button>
      <p class="fine">${jBefore.pct}% → ${jNow.pct}% of the estimated target.</p>
      ${unlocked ? `<p class="milestone"><b>The estimated target is reached.</b> This is not a confirmed delivery yet: the producer must review and confirm stock, then everyone reconfirms and the organiser approves.</p>` : ''}`;
    ov.hidden = false; ov.classList.toggle('still', reduce); ov.classList.remove('done'); void ov.offsetWidth; ov.classList.add('play');
    $('sealClose').focus();
    placeRoutes();
    clearTimeout(sealTimer); if (!unlocked) sealTimer = setTimeout(closeSeal, reduce ? 6000 : 7000);
  }
  function closeSeal() { clearTimeout(sealTimer); if (sealFinish) { sealFinish(); sealFinish = null; } const ov = $('sealOv'); if (ov.hidden) return; ov.hidden = true; ov.classList.remove('play'); const rd = $('resDone'); if (rd && !rd.hidden) { rd.setAttribute('tabindex', '-1'); rd.focus(); } }

  /* ---------------- visitor: "What should Liwa bring to your city?" ---------------- */
  let wishCat = null, wishCity = null;
  function renderWish() {
    if (!$('wCity')) return;
    const keepCity = wishCity || $('wCity').value || LiwaData.safeStore.get(CITY_KEY) || LF.CITIES[0];
    $('wCity').innerHTML = LF.CITIES.map(c => `<option ${c === keepCity ? 'selected' : ''}>${esc(c)}</option>`).join('');
    $('wCats').innerHTML = Object.entries(LF.CATEGORIES).map(([k, l]) => `<button type="button" class="chip" data-wcat="${k}" aria-pressed="${k === wishCat}">${Art.productArt(k === 'other' ? 'gift' : k)}${esc(l)}</button>`).join('');
    const keepP = $('wProduct').value;
    const ps = db.products.filter(p => !wishCat || LF.categoryOf(p) === wishCat);
    $('wProduct').innerHTML = '<option value="">Any producer</option>' + ps.map(p => `<option value="${esc(p.id)}" ${p.id === keepP ? 'selected' : ''}>${esc(p.name)} · ${esc(producerName(p.producerId))}</option>`).join('');
    if (!$('wQty').options.length) $('wQty').innerHTML = Array.from({ length: 20 }, (_, i) => `<option>${i + 1}</option>`).join('');
    const city = $('wCity').value;
    const rows = LF.demandPlan(db.pledges.filter(x => x.kind === 'wish' && x.status === 'interest' && x.city === city), db.products, 100);
    $('wStats').innerHTML = rows.length ? `<p class="muted">${esc(city)}:</p><ul class="wlist">${rows.map(r => `<li>${Art.productArt(r.category === 'other' ? 'gift' : r.category)}<span><b>${esc(r.label)}</b> · ${r.boxes} box${r.boxes === 1 ? '' : 'es'} from ${r.entries} ${r.entries === 1 ? 'person' : 'people'}</span></li>`).join('')}</ul><p class="fine">Interest only, not orders. Price expectations are not shown publicly.${mode === 'demo' ? ' Demo interest is fictional.' : ''}</p>`
      : `<p class="muted">Nobody in ${esc(city)} has asked yet. Be the first.</p>`;
  }
  async function wish() {
    if (busy) return;
    const city = $('wCity').value, productId = $('wProduct').value || null, qty = parseInt($('wQty').value, 10), window_ = $('wWindow').value, ph = $('wPrice').value.trim();
    const category = productId ? LF.categoryOf(prodOf(productId)) : wishCat;
    const price = ph === '' ? null : Number(ph);
    fieldErr('wPrice', price != null && !(price >= 1 && price <= 5000) ? 'Enter an amount from 1 to 5,000, or leave it empty.' : '');
    $('wCats').classList.toggle('invalid', !category);
    if (!category) return block('wBlock', ['Choose what you would like (a category or a product).']);
    if (price != null && !(price >= 1 && price <= 5000)) return block('wBlock', ['Check the price you expect.']);
    let pend = mine.pending().wish;
    if (!pend || pend.city !== city || pend.category !== category || pend.productId !== productId) pend = { id: LiwaData.uuid(), tok: LiwaData.token(), city, category, productId };
    pend.qty = qty;
    try { mine.setPending('wish', pend); } catch (e) { return block('wBlock', [e.message]); }
    block('wBlock', null); busy = true; $('btnWish').disabled = true;
    try {
      const r = await api.createWish({ id: pend.id, city, category, productId, qty, window: window_, priceHint: price, tok: pend.tok });
      if (!mine.all().some(m => m.id === pend.id)) mine.add({ type: 'wish', id: pend.id, tok: pend.tok, city, category, productId, qty, window: window_, createdAt: new Date().toISOString() });
      mine.setPending('wish', null);
      if (r === 'exists') toast('Already received. Nothing was added twice.');
      wishCity = city; await reload();
      $('wDone').innerHTML = `<p class="ok">Interest sent: ${qty} × ${esc(productId ? prodOf(productId).name : LF.CATEGORIES[category])} for ${esc(city)}. Reference <b class="code">${esc(LJ.refOf(pend.id))}</b>. This is not a reservation; you can withdraw it in My Box.</p>`;
    } catch (e) { block('wBlock', [e.message + ' Your interest is kept on this phone; try again, it will not be added twice.']); }
    busy = false; $('btnWish').disabled = false;
  }

  /* ---------------- visitor: producer profile ---------------- */
  let profileId = null;
  function openProducer(id) { profileId = id; sub('profile'); renderProfile(id); window.scrollTo(0, 0); }
  function renderProfile(id) {
    const pr = db.producers.find(p => p.id === id);
    if (!pr) { $('profile').innerHTML = `<div class="card empty-state"><p><b>Producer not found.</b></p><p class="muted">This link may be from ${mode === 'demo' ? 'pilot' : 'demo'} mode, or the producer has left the pilot.</p></div>`; return; }
    const ps = db.products.filter(p => p.producerId === id), nowP = ps.filter(p => p.season === 'now'), sumP = ps.filter(p => p.season === 'summer');
    const saved = mine.saved().includes(id);
    const runs = visibleRuns().filter(r => ['collecting', 'producer_review'].includes(r.status));
    const photo = pr.photoUrl && /^https:\/\//.test(pr.photoUrl) ? `<img class="pphoto" src="${esc(pr.photoUrl)}" alt="Photo approved by ${esc(pr.name)}">` : Art.monogram(pr.name);
    $('profile').innerHTML = `<article class="card profile">
      <div class="prof-head">${photo}<div><p class="kicker">${esc(LF.CATEGORIES[pr.category] || 'Liwa producer')}</p><h2 class="display">${esc(pr.name)}</h2><p class="muted">${esc(pr.place || 'Liwa')}</p></div></div>
      <p class="story">${pr.story ? esc(pr.story) : '<span class="muted">This producer has not added their story yet.</span>'}</p>${pr.story ? `<button type="button" class="speak" data-speak="${esc(pr.name + '. ' + pr.story)}" aria-label="Listen to the story">${Art.icon('i-sound')}<span>Listen</span></button>` : ''}
      ${pr.seasons ? `<p class="fine"><b>Seasons:</b> ${esc(pr.seasons)}</p>` : ''}
      <div class="run-actions"><button type="button" class="btn ${saved ? 'ghost' : 'primary'} small" data-save-producer="${esc(id)}" aria-pressed="${saved}">${saved ? 'Saved on this phone' : 'Save this producer'}</button>
        <button type="button" class="btn ghost small" data-copy="${esc(profileUrl(id, 'link'))}">${Art.icon('i-link')} Copy link</button></div>
      <p class="fine">Saving keeps the producer on this phone only. Liwa365 does not send messages.</p></article>
      <div class="card"><h3>Available now</h3>${nowP.length ? `<ul class="catalog">${nowP.map(p => `<li>${bigArt(LJ.productKind(p.name), 'card')}<span><button type="button" class="linkbtn" data-product="${esc(p.id)}">${esc(p.name)}</button></span><b>${aed(p.price)}</b></li>`).join('')}</ul>` : '<p class="muted">Nothing listed for now.</p>'}
        ${runs.length && nowP.length ? `<p class="muted">Add these to a shared box on an open run:</p><div class="run-actions">${runs.map(r => `<button type="button" class="btn ghost small" data-run="${esc(r.id)}">Liwa → ${esc(r.city)}${r.proposed ? ' (proposed)' : ''}</button>`).join('')}</div>` : ''}</div>
      ${sumP.length ? `<div class="card"><h3>Next harvest</h3><ul class="catalog">${sumP.map(p => `<li>${bigArt('rutab', 'card')}<span><button type="button" class="linkbtn" data-product="${esc(p.id)}">${esc(p.name)}</button></span><b>estimated ${aed(p.price)}</b></li>`).join('')}</ul><p class="fine">Estimated prices, confirmed at harvest.</p><button type="button" class="btn date small" data-sub="pledge">Follow the harvest</button></div>` : ''}
      <div class="card"><h3>Live in a city without a run?</h3><p class="muted">Tell Liwa what you would like from ${esc(pr.name)}.</p><button type="button" class="btn ghost small" data-sub="wish" data-wcat-set="${esc(pr.category || '')}">What should Liwa bring to your city?</button></div>
      ${mode === 'demo' ? '<p class="fine center">Demo: this producer, story and prices are fictional.</p>' : ''}`;
  }

  /* ---------------- visitor: one product (the stall QR lands here) ---------------- */
  // Link: <site>/?src=qr[&mode=pilot]#product=<id>. The visitor reserves just this item on one open run,
  // or registers interest when no run accepts reservations. Uses the same reservation path as the box.
  let productId = null, productRunId = null, productQty = 1, productDone = null;
  function productUrl(pid, src, withLang) {
    const q = new URLSearchParams(); if (src) q.set('src', src); if (mode === 'pilot') q.set('mode', 'pilot');
    if (withLang && window.LiwaLang) q.set('lang', window.LiwaLang.site());
    const qs = q.toString(); return location.origin + location.pathname + (qs ? '?' + qs : '') + '#product=' + encodeURIComponent(pid);
  }
  function openProduct(id) { if (productId !== id) { productRunId = null; productQty = 1; productDone = null; } productId = id; sub('product'); renderProduct(); window.scrollTo(0, 0); }
  const openRunsNow = () => db.runs.filter(r => OPEN_STATUSES.includes(r.status));
  function activeResOn(runId) { return mine.all().find(m => m.type === 'reservation' && m.runId === runId && db.reservations.some(r => r.id === m.id && r.status !== 'cancelled')); }
  /** The pack size the visitor sees is the one in the product name (e.g. "250 g"); the packed weight is only a fallback. */
  function packSize(p) {
    const m = /(\d+(?:[.,]\d+)?)\s?(kg|g|ml|l)\b/i.exec(p.name || '');
    if (m) return esc(m[1] + ' ' + m[2].toLowerCase());
    return p.weightG ? `About ${esc(p.weightG)} g packed` : 'As in the product name';
  }
  let prodIO = null;
  function renderProduct() {
    if (prodIO) { prodIO.disconnect(); prodIO = null; }
    const el = $('product'); if (!el) return;
    const p = productId && prodOf(productId);
    if (!p) {
      const other = mode === 'demo' ? 'pilot' : 'demo';
      el.innerHTML = `<div class="card empty-state">${Art.icon('i-box')}<p><b>This product is not available here.</b></p>
        <p class="muted">It is not in the current ${mode === 'demo' ? 'demo' : 'pilot'} data. The link may be for ${other} mode, or the producer may have removed the product. Nothing was reserved.</p>
        <div class="run-actions center"><button type="button" class="btn primary small" id="prodOtherMode">Look in ${other === 'pilot' ? 'Pilot' : 'Demo'} mode</button>
        <button type="button" class="btn ghost small" data-sub="runs">Find a run</button><button type="button" class="btn ghost small" data-sub="wish">What should Liwa bring to your city?</button></div></div>`;
      $('prodOtherMode').addEventListener('click', async () => { await setMode(other); openProduct(productId); });
      return;
    }
    const pr = db.producers.find(x => x.id === p.producerId) || { id: p.producerId, name: producerName(p.producerId) };
    const summer = p.season === 'summer';
    const runs = summer ? [] : openRunsNow();
    if (runs.length && !runs.some(r => r.id === productRunId)) {
      const city = LiwaData.safeStore.get(CITY_KEY);
      productRunId = (runs.find(r => r.city === city) || runs[0]).id;
    }
    const run = runs.find(r => r.id === productRunId) || null;
    // v0.8.1: lead with what makes the product real: photo, pack size, price, the named maker, and where to pick it up.
    const okUrl = u => typeof u === 'string' && /^https:\/\//.test(u);
    const photo = okUrl(p.photoUrl) ? { src: p.photoUrl, cap: 'Photo of this product from the maker' } : okUrl(pr.photoUrl) ? { src: pr.photoUrl, cap: `Photo from ${pr.name}` } : null;
    const media = photo ? `<figure class="prod-media photo"><img src="${esc(photo.src)}" alt="${esc(p.name)}" loading="eager"><figcaption class="fine">${esc(photo.cap)}</figcaption></figure>`
      : `<figure class="prod-media art">${bigArt(LJ.productKind(p.name), 'hero')}<figcaption class="fine">Illustration, not a photo of the product</figcaption></figure>`;
    const pickupRow = summer ? '<span>Summer harvest: register interest now</span>' : run ? `<span>${esc(run.city)}</span> · <span>${fmtDay(run.date)}</span>` : '<span>No run open right now</span>';
    const facts = `<dl class="pfacts">
        <div><dt>Pack</dt><dd><b>${packSize(p)}</b></dd></div>
        <div><dt>Price</dt><dd><b>${summer ? 'estimated ' + aed(p.price) + ', confirmed at harvest' : aed(p.price)}</b></dd></div>
        <div><dt>Made by</dt><dd><button type="button" class="linkbtn" data-producer="${esc(pr.id)}">${esc(pr.name)}</button>${pr.place ? ` · ${esc(pr.place)}` : ''}</dd></div>
        <div><dt>Pickup in</dt><dd>${pickupRow}</dd></div>
      </dl>`;
    const head = `<article class="card product-card">${media}<div class="prod-head"><div><p class="kicker">${esc(LF.CATEGORIES[LF.categoryOf(p)] || 'Liwa product')}</p><h2 class="display">${esc(p.name)}</h2></div></div>${facts}
      ${mode === 'demo' ? '<p class="fine tag-demo">Demo: fictional product, maker and price.</p>' : '<p class="fine tag-demo">Pilot: test data entered by the organiser.</p>'}</article>`;
    let action;
    if (productDone) {
      const d = productDone, m = mine.all().find(x => x.id === d.id), dRun = db.runs.find(r => r.id === d.runId);
      const its = (m && m.items) || { [p.id]: d.qty }, sum = LJ.boxSummary(its, db.products);
      const jd = dRun ? LJ.journeyState(dRun, analyse(dRun)) : { pct: d.pct, label: d.label };
      action = `<div class="card prod-done" id="prodDone" tabindex="-1"><p class="kicker">Reservation submitted</p><h3>Your reference: <b class="code">${esc(d.code)}</b></h3>
        <p>Status: <b>submitted, not yet confirmed</b>. ${sum.lines.map(l => `${l.qty} × ${esc(l.name)}`).join(' + ')} · ${aed(sum.total)} to pay on pickup, only if the run goes ahead.</p>
        <p class="fine">Liwa → ${esc(d.city)} · ${jd.pct}% of the estimated target · ${esc(jd.label)}</p>
        <p class="promise">${esc(PROMISE)}</p>
        ${tripMakerHtml(d.id)}
        ${dRun ? receiptPiece(dRun, d.id) : ''}
        ${keepTools(m)}
        <p class="muted">Find it again in <b>My Box</b> on this phone, where you can also cancel it, or type the reference under “Find my reservation”. Nothing is sent to you automatically, so keep the reference.</p>
        <div class="run-actions"><button type="button" class="btn primary small" data-sub="mine">Open My Box</button><button type="button" class="btn ghost small" data-run="${esc(d.runId)}">View the run</button>${dRun ? checkBtn(dRun) : ''}</div>
        <p class="fine">No pickup date goes in your calendar yet: the run is tentative until the producer approves it and you reconfirm. Liwa365 sends no messages.</p></div>`;
    } else if (run) {
      const j = LJ.journeyState(run, analyse(run)), total = Math.round(productQty * p.price * 100) / 100;
      const pickupKnown = run.pickup && !run.proposed;
      const have = activeResOn(run.id);
      action = `<div class="card prod-reserve"><h3>Reserve for pickup</h3>
        ${runs.length > 1 ? `<fieldset class="runpick"><legend>Pickup city</legend>${runs.map(r => `<label class="opt"><input type="radio" name="prodRun" value="${esc(r.id)}" ${r.id === run.id ? 'checked' : ''}> <span>Liwa → ${esc(r.city)} · ${fmtDay(r.date)}${r.proposed ? ' (proposed)' : ''}</span></label>`).join('')}</fieldset>` : ''}
        <div class="qtyrow"><span>Quantity</span><div class="ctr"><button type="button" id="prodMinus" aria-label="Fewer ${esc(p.name)}" ${productQty <= 1 ? 'disabled' : ''}>−</button><output id="prodQty" aria-label="Quantity of ${esc(p.name)}">${productQty}</output><button type="button" id="prodPlus" aria-label="More ${esc(p.name)}" ${productQty >= 10 ? 'disabled' : ''}>+</button></div></div>
        <dl class="rc prodsum" id="prodSum">
          <div><dt>Total</dt><dd><b id="prodTotal">${aed(total)}</b> <span class="fine">paid to the producer on pickup, only if the run goes ahead</span></dd></div>
          <div><dt>Pickup city</dt><dd>${esc(run.city)}</dd></div>
          <div><dt>Pickup place</dt><dd>${pickupKnown ? esc(run.pickup) : '<b>Location not yet confirmed</b>'}</dd></div>
          <div><dt>Date</dt><dd>${fmtDay(run.date)}${run.time ? ' · ' + esc(run.time) : ''}${run.proposed ? ' <b>(proposed, not confirmed)</b>' : ''}</dd></div>
          <div><dt>Run status now</dt><dd>${esc(j.label)} · ${j.pct}% of the estimated target</dd></div>
          ${LJ.cutoffState(run, today()) ? `<div><dt>Order deadline</dt>${cutoffHtml(run, 'dd')}</div>` : ''}
        </dl>
        <p class="promise">${esc(PROMISE)}</p>
        <ul class="provisional"><li><b>Not a payment.</b> Nothing is paid in the app.</li><li><b>Not a pickup confirmation.</b> ${esc(LJ.nextStepText(j))} If it goes ahead, you reconfirm in My Box.</li></ul>
        <div id="prodBlock"></div>
        ${have ? `<p class="callout">This phone already has reservation <b class="code">${esc(LJ.refOf(have.id))}</b> on this run. To change it, cancel it in My Box first, or add products to it from the run page.</p><div class="run-actions"><button type="button" class="btn primary small" data-sub="mine">Open My Box</button></div>`
          : `<button type="button" class="btn primary big" id="btnProdReserve">Reserve for pickup</button>`}
        <p class="fine">No name, phone number or payment is collected. <button type="button" class="linkbtn" data-run="${esc(run.id)}" data-with-product="${esc(p.id)}" data-with-qty="${productQty}" id="prodToBox">Add other products to the same run</button></p></div>`;
    } else {
      action = `<div class="card prod-reserve"><h3>${summer ? 'Next summer’s harvest' : 'No run is taking reservations right now'}</h3>
        <p class="muted">${summer ? 'This product is picked in summer, so it cannot be reserved yet. Register interest so the producer sees demand before the harvest.' : 'You cannot reserve this item today. Register interest so producers see demand in your city; enough interest can lead to a proposed run.'} Interest is not an order and not a reservation, and nobody contacts you automatically.</p>
        <button type="button" class="btn primary big" id="btnProdInterest">Register interest</button>${summer ? remindHtml(p.id) : ''}</div>`;
    }
    const showBar = !productDone && run && !activeResOn(run.id);
    const bar = showBar ? `<div class="prod-sticky" id="prodSticky"><span><b>${aed(Math.round(productQty * p.price * 100) / 100)}</b> · ${productQty} × ${esc(p.name)}</span><button type="button" class="btn primary small" id="prodStickyGo">Review &amp; reserve</button></div>` : '';
    el.innerHTML = head + action + `<p class="center"><button type="button" class="btn ghost small" data-copy="${esc(productUrl(p.id, 'link', true))}">${Art.icon('i-link')} Copy link</button></p>` + bar;
    if (showBar && $('btnProdReserve')) {
      const st = $('prodSticky');
      $('prodStickyGo').addEventListener('click', () => { $('prodSum').scrollIntoView({ block: 'start' }); $('btnProdReserve').focus({ preventScroll: true }); });
      if ('IntersectionObserver' in window) { prodIO = new IntersectionObserver(es => { st.hidden = es[es.length - 1].isIntersecting; }); prodIO.observe($('btnProdReserve')); }
    }
    el.querySelectorAll('input[name=prodRun]').forEach(r => r.addEventListener('change', () => { productRunId = r.value; renderProduct(); }));
    if ($('prodMinus')) { $('prodMinus').addEventListener('click', () => { productQty = Math.max(1, productQty - 1); renderProduct(); }); $('prodPlus').addEventListener('click', () => { productQty = Math.min(10, productQty + 1); renderProduct(); }); }
    if ($('btnProdReserve')) $('btnProdReserve').addEventListener('click', () => reserveProduct(p, run));
    if ($('btnProdInterest')) $('btnProdInterest').addEventListener('click', () => {
      if (summer) { sub('pledge'); renderPledgeForm(); $('plProduct').value = p.id; $('plProduct').focus(); }
      else { wishCat = LF.categoryOf(p); sub('wish'); $('wProduct').value = p.id; $('wProduct').focus(); }
    });
    if (productDone && $('prodDone') && !document.querySelector('#prodDone .tripmaker.done')) $('prodDone').focus();
  }
  async function reserveProduct(p, run) {
    if (busy) return;
    const items = { [p.id]: productQty };
    const out = await placeReservation(db.runs.find(r => r.id === run.id), items, l => block('prodBlock', l), $('btnProdReserve'), { idle: 'Reserve for pickup', retry: 'Retry reservation (safe, no duplicate)' });
    if (!out) return; // placeReservation shows why, and a safe retry label when sending failed
    productDone = { id: out.id, code: out.code, qty: productQty, total: Math.round(productQty * p.price * 100) / 100, city: out.runNow.city, runId: out.runNow.id, pct: out.jNow.pct, label: out.jNow.label };
    busy = false; renderProduct();
  }

  /* ---------------- visitor: pledges ---------------- */
  function renderPledgeForm() {
    const summer = db.products.filter(p => p.season === 'summer');
    $('plProduct').innerHTML = summer.map(p => `<option value="${esc(p.id)}">${esc(p.name)} · ${esc(producerName(p.producerId))} · estimated ${aed(p.price)}, confirmed at harvest</option>`).join('');
    $('btnPledge').disabled = !summer.length;
    if (!summer.length) $('plDone').textContent = mode === 'pilot' ? 'No summer products have been added by a producer yet.' : '';
  }
  function renderPledgeStats() {
    const rows = LF.harvestPlan(db.pledges, db.products, 100);
    $('plStats').innerHTML = rows.length ? '<table><tr><th>City</th><th>Product</th><th class="n">Boxes of interest</th></tr>' + rows.map(r => `<tr><td>${esc(r.city)}</td><td>${esc(r.product)}</td><td class="n">${r.boxes}</td></tr>`).join('') + '</table><p class="fine">Interest only. Not orders.</p>' : '<p class="muted">No interest registered yet.</p>';
  }
  async function pledge() {
    if (busy) return;
    const productId = $('plProduct').value, qty = parseInt($('plQty').value, 10), city = $('plCity').value;
    fieldErr('plProduct', productId ? '' : 'Choose a product.');
    if (!productId) return block('plBlock', ['Choose a product.']);
    if (!(qty >= 1 && qty <= 10)) return block('plBlock', ['Choose between 1 and 10 boxes.']);
    const same = mine.all().find(m => m.type === 'pledge' && m.productId === productId && m.city === city && (db.pledges.find(x => x.id === m.id) || {}).status === 'interest');
    let pend = mine.pending().pledge;
    if (same && !(pend && pend.productId === productId && pend.city === city)) return block('plBlock', ['This phone already registered interest for this product and city. Withdraw it in My Box to change the amount.']);
    if (!pend || pend.productId !== productId || pend.city !== city) pend = { id: LiwaData.uuid(), tok: LiwaData.token(), city, productId, qty };
    pend.qty = qty;
    try { mine.setPending('pledge', pend); } catch (e) { return block('plBlock', [e.message]); }
    block('plBlock', null); busy = true; $('btnPledge').disabled = true;
    const { id, tok } = pend;
    try {
      const r = await api.createPledge({ id, city, productId, qty, tok });
      if (!mine.all().some(m => m.id === id)) mine.add({ type: 'pledge', id, tok, city, productId, qty, createdAt: new Date().toISOString() });
      mine.setPending('pledge', null);
      if (r === 'exists') toast('Already received. Nothing was added twice.');
      await reload();
      $('plDone').textContent = `Interest registered: ${qty} × ${prodOf(productId).name} for ${city}. This is not an order. You can withdraw it in My Box.`;
      if ($('plRemind')) $('plRemind').innerHTML = remindHtml(productId);
      if ($('tcMsg').value.trim()) sealCapsule(id);
    } catch (e) { block('plBlock', [e.message]); }
    busy = false; $('btnPledge').disabled = false;
  }

  /* ---------------- Liwa Time Capsule (v1.2): local only ---------------- */
  const TC_KEY = () => 'liwa365_capsule_' + mode;
  let tcNew = null, tcPeek = {};
  const capsules = () => { const v = LiwaData.safeStore.get(TC_KEY()); return Array.isArray(v) ? v : []; };
  function sealCapsule(pledgeId) {
    const list = capsules();
    if (list.length >= LJ.CAPSULE_MAX) return block('plBlock', [`This phone already holds ${LJ.CAPSULE_MAX} time capsules. Delete one first.`]);
    let c;
    try { c = LJ.makeCapsule({ id: LiwaData.uuid(), productId: $('plProduct').value, city: $('plCity').value, msg: $('tcMsg').value, pledgeId }, today()); }
    catch (e) { return block('plBlock', [e.message]); }
    list.push(c);
    if (!LiwaData.safeStore.set(TC_KEY(), list)) return block('plBlock', ['This browser could not save the capsule (storage full or blocked).']);
    block('plBlock', null); tcNew = c.id; $('tcMsg').value = ''; $('tcOpt').open = false;
    renderCapsules(); toast(pledgeId ? 'Interest registered and your capsule is sealed on this phone.' : 'Capsule sealed on this phone. No interest was registered.');
    const el = document.querySelector(`[data-tc="${c.id}"]`); if (el) el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function capsuleOnly() {
    if (!$('tcMsg').value.trim()) { fieldErr('tcMsg', 'Write a short note first.'); return block('plBlock', ['Write a short note first.']); }
    fieldErr('tcMsg', ''); sealCapsule(null);
  }
  function renderCapsules() {
    const el = $('tcList'); if (!el) return;
    const list = capsules(), t = today(), idx = LJ.harvestStageIndex(t.getMonth() + 1);
    if (!list.length) { el.innerHTML = '<p class="muted">No capsule yet. Add a note when you register interest above, or seal one on its own. It stays on this phone until the season.</p>'; return; }
    const myRes = mine.all().filter(m => m.type === 'reservation').map(m => { const r = db.reservations.find(x => x.id === m.id), run = r && db.runs.find(x => x.id === r.runId); return r ? { items: r.items || {}, status: r.status, runStatus: run ? run.status : null } : null; }).filter(Boolean);
    el.innerHTML = `<ul class="list tc-list">${list.map(c => {
      const p = prodOf(c.productId), st = LJ.capsuleState(c, t), pl = c.pledgeId ? db.pledges.find(x => x.id === c.pledgeId) : null;
      const lad = LJ.capsuleLadder(c, { product: p, pledge: pl, reservations: myRes.filter(r => r.items[c.productId] > 0) });
      const showMsg = !st.sealed || tcPeek[c.id];
      return `<li class="tc-item" data-tc="${esc(c.id)}">${Art.capsule({ sealed: !showMsg, anim: tcNew === c.id })}
        <div class="tc-body"><b>${esc(p ? p.name : 'A product no longer listed')}</b>${p ? ` · ${esc(producerName(p.producerId))}` : ''} · ${esc(c.city)}
          <p class="fine">${st.sealed ? `Sealed until ${fmtDay(new Date(st.opensOn.getTime() + 4 * 3600e3).toISOString().slice(0, 10))}, the usual start of the rutab season (${st.days} day${st.days === 1 ? '' : 's'} left).` : 'Open: the rutab season has started.'}</p>
          <div class="stagedots" aria-label="Calendar stage ${idx + 1} of 5">${LJ.HARVEST_STAGES.map((s, i) => `<i class="${i <= idx ? 'on' : ''}" title="${esc(s.name)}"></i>`).join('')}</div>
          ${showMsg ? `<blockquote class="tc-msg">${c.msg ? esc(c.msg) : '<i>No note written.</i>'}</blockquote>` : `<button type="button" class="linkbtn" data-tcpeek="${esc(c.id)}">Open it early</button>`}
          <ul class="tc-ladder">${lad.map(l => `<li class="${l.on ? 'on' : ''}"><span aria-hidden="true">${l.on ? Art.icon('i-check') : '○'}</span><span>${esc(l.text)}</span></li>`).join('')}</ul>
          <div class="run-actions"><button type="button" class="btn ghost small" data-tcics="${esc(c.id)}">${Art.icon('i-cal')} Remind me to open it</button>
            <button type="button" class="btn ghost small" data-tcdel="${esc(c.id)}">Delete this capsule</button></div></div></li>`;
    }).join('')}</ul>
      <p class="fine">Time capsules live only in this browser: no account, email or phone, and nothing is uploaded. Clearing browser data or using private browsing removes them. The reminder file holds no note and no reference.</p>`;
    tcNew = null;
  }
  function capsuleIcs(id) {
    const c = capsules().find(x => x.id === id); if (!c) return;
    download('liwa-time-capsule.ics', LJ.capsuleIcs(c, prodOf(c.productId), location.origin + location.pathname, today(), document.documentElement.lang === 'ar'), 'text/calendar');
    toast('Reminder saved. Open the file to add it to your calendar.');
  }
  function capsuleDel(btn) {
    if (btn.dataset.sure !== '1') { btn.dataset.sure = '1'; btn.textContent = 'Tap again to delete it for good'; return; }
    LiwaData.safeStore.set(TC_KEY(), capsules().filter(x => x.id !== btn.dataset.tcdel)); delete tcPeek[btn.dataset.tcdel];
    toast('Capsule deleted from this phone.'); renderCapsules();
  }

  /* ---------------- visitor: my items ---------------- */
  const mOpen = {}; // My Box: which "More options" folds are open
  let confirmCancel = null; // id of the reservation whose cancel needs a second tap
  function renderMine() {
    const items = mine.all();
    $('mineList').innerHTML = items.length ? items.map(m => {
      if (m.type === 'wish') {
        const p = db.pledges.find(x => x.id === m.id), st = p ? p.status : 'unknown';
        return `<li class="mine pledge">${Art.productArt(m.category === 'other' ? 'gift' : (m.category || 'gift'))}<div><b>City wish</b> · ${m.qty} × ${esc(m.productId && prodOf(m.productId) ? prodOf(m.productId).name : LF.CATEGORIES[m.category] || m.category)} · ${esc(m.city)}
          <br><span class="fine">Reference <b class="code">${esc(LJ.refOf(m.id))}</b> · ${st === 'interest' ? 'interest sent (not a reservation)' : esc(st)}</span>
          ${st === 'interest' && m.tok ? `<br><button type="button" class="btn ghost small" data-withdraw="${esc(m.id)}">Withdraw</button>` : ''}${keepDetails(m)}</div></li>`;
      }
      if (m.type === 'pledge') {
        const p = db.pledges.find(x => x.id === m.id), st = p ? p.status : 'unknown';
        return `<li class="mine pledge">${Art.productArt('rutab')}<div><b>Harvest interest</b> · ${m.qty} × ${esc(prodOf(m.productId) ? prodOf(m.productId).name : m.productId)} · ${esc(m.city)}
          <br><span class="fine">Reference <b class="code">${esc(LJ.refOf(m.id))}</b> · Status: ${st === 'interest' ? 'interest registered (not an order)' : esc(st)}</span>
          ${st === 'interest' && m.tok ? `<br><button type="button" class="btn ghost small" data-withdraw="${esc(m.id)}">Withdraw</button>` : ''}${keepDetails(m)}</div></li>`;
      }
      const r = db.reservations.find(x => x.id === m.id), run = db.runs.find(x => x.id === m.runId);
      const st = r ? r.status : 'unknown', rs = run ? run.status : 'unknown';
      const j = run ? LJ.journeyState(run, analyse(run)) : null;
      const label = { submitted: 'Submitted, not yet confirmed', reconfirmed: 'Reconfirmed by you', cancelled: 'Cancelled' }[st] || 'Not found';
      const own = !!m.tok, canRe = own && st === 'submitted' && rs === 'reconfirmation', canCancel = own && st !== 'cancelled' && !['completed', 'cancelled'].includes(rs);
      const n = Object.values(m.items || {}).reduce((t, q) => t + q, 0);
      return `<li class="mine${canRe ? ' attention' : ''}">${Art.productArt('gift')}<div><b class="code">${esc(LJ.refOf(m.id))}</b> · Liwa → ${esc(run ? run.city : '?')}${run ? ', ' + fmtDay(run.date) : ''}${n ? ` · ${n} item${n === 1 ? '' : 's'}` : ''}
        <br><span class="fine">Your reservation: ${esc(label)}${m.sharedAt ? ' · WhatsApp share opened' : ''} · Run: ${esc(run ? LF.STAGE_TEXT[rs] : 'unknown')}</span>
        ${j && st !== 'cancelled' ? `<div class="mini" aria-hidden="true"><i style="width:${j.pct}%"></i></div><span class="fine">${j.pct}% of the estimated target · ${esc(j.label)}</span>` : ''}
        ${contribHtml(m, r, run)}
        ${stayHtml(m, r, run)}
        ${canRe ? `<p class="callout">The producer has reviewed this run. Please reconfirm if you still want your box, or cancel.</p><button type="button" class="btn primary small" data-reconfirm="${esc(m.id)}">Reconfirm: I still want this</button>` : ''}
        ${canCancel && confirmCancel === m.id ? `<div class="confirm-row" role="group" aria-label="Cancel this reservation?"><p><b>Cancel this reservation?</b> The producer will no longer count it.</p><button type="button" class="btn danger small" data-cancel-yes="${esc(m.id)}">Yes, cancel</button><button type="button" class="btn ghost small" data-cancel-no="${esc(m.id)}">Keep it</button></div>` : ''}
        ${!own ? '<p class="fine">View only. To reconfirm or cancel in this browser, open your private link here.</p>' : ''}
        ${pickupCard(m, r, run)}
        ${(canCancel && confirmCancel !== m.id) || run ? `<details class="more-acts" data-mid="${esc(m.id)}"${mOpen[m.id] ? ' open' : ''}><summary>More options</summary><div class="run-actions">${run ? `<button type="button" class="btn ghost small" data-run="${esc(run.id)}">View run</button>` : ''}${canCancel && confirmCancel !== m.id ? `<button type="button" class="btn ghost small" data-cancel="${esc(m.id)}">Cancel reservation</button>` : ''}</div></details>` : ''}${keepDetails(m)}</div></li>`;
    }).join('') : `<li class="empty-state">${Art.icon('i-box')}<p><b>Your box is empty.</b></p><p class="muted">Reservations and harvest interest made on this phone appear here.</p><button type="button" class="btn primary small" data-sub="runs">Find a run</button></li>`;
  }
  /* v1.2 Contribution visualised: the same run with and without this box, same engine; honest when it was already enough. */
  const cView = {}, cOpen = {};
  function contribHtml(m, r, run) {
    if (locked() || !r || !run || r.status === 'cancelled' || !['collecting', 'producer_review', 'reconfirmation'].includes(run.status)) return '';
    const c = LF.contribution(run, resOf(run.id), nowProducts(), m.id); if (!c) return '';
    const v = cView[m.id] || 'with', j = LJ.journeyState(run, v === 'with' ? c.with : c.without);
    const text = { made_it: `Without your box this run was at ${c.withoutPct}%. With it, it reaches its estimated target. The producer still reviews it before anything is confirmed.`,
      already: `This run was already at its estimated target without your box (${c.withoutPct}%). Your box adds to what Liwa makers sell on this trip, but it did not decide whether the trip pays.`,
      closer: `Your box moves this run from ${c.withoutPct}% to ${c.withPct}% of its estimated target.`,
      none: 'Your box does not change the percentage of the estimated target.' }[c.kind];
    return `<details class="contrib" data-cid="${esc(m.id)}"${cOpen[m.id] ? ' open' : ''}><summary>What your box changes</summary>
      <div class="seg" role="group" aria-label="Show the run"><button type="button" class="btn small ${v === 'with' ? 'primary' : 'ghost'}" data-cview="${esc(m.id)}" data-v="with" aria-pressed="${v === 'with'}">With my box</button><button type="button" class="btn small ${v === 'without' ? 'primary' : 'ghost'}" data-cview="${esc(m.id)}" data-v="without" aria-pressed="${v === 'without'}">Without my box</button></div>
      ${Art.route(run, j, { key: 'cv-' + m.id + '-' + v })}
      <p>${esc(text)}</p><p class="fine">The same estimate the producer sees. Reaching the target is not a delivery promise.</p></details>`;
  }
  function keepDetails(m) { return m.tok ? `<details class="keepd"${IN_APP ? ' open' : ''}><summary>Copy reference or open in another browser</summary>${keepTools(m)}</details>` : ''; }
  /* v1.0.2 "Stay connected": one next step per reservation, and at most one calendar button.
   * Before the order deadline: a "check this run" alert. Pickup entry only when scheduled with a real date, time and place. */
  const siteUrl = () => location.origin + location.pathname;
  const lang = () => (window.LiwaLang ? window.LiwaLang.site() : 'en');
  function checkBtn(run, idAttr) {
    const f = LJ.followUp(null, run, today()); if (!f || f.key !== 'check') return '';
    return `<button type="button" class="btn ghost small" ${idAttr ? `id="${idAttr}" ` : ''}data-cal-check="${esc(run.id)}">${Art.icon('i-cal')} Remind me to check this run</button>`;
  }
  const NEXT = {
    check: f => `Next: orders close on ${fmtDay(f.date)}. Come back that evening to see if the run reached its target.`,
    wait: () => 'Next: nothing to do now. Check back here. Liwa365 sends no messages.',
    reconfirm: () => 'Next: reconfirm below, or cancel.',
    pickup: f => `Next: collect your box on ${fmtDay(f.date)} · ${f.time}.`,
    wait_details: () => 'Next: the organiser is setting the exact time and place. Check back here.',
    ask_org: () => 'Next: you did not reconfirm, so your box may not be packed. Ask the organiser.'
  };
  function stayHtml(m, r, run) {
    const f = LJ.followUp(r || { status: 'submitted' }, run, today()); if (!f) return '';
    const btn = f.key === 'check' ? checkBtn(run) : f.key === 'pickup' ? `<button type="button" class="btn ghost small" data-cal-pickup="${esc(m.id)}">${Art.icon('i-cal')} Add pickup to my calendar</button>` : '';
    return `<div class="stay" data-next="${f.key}"><p class="stay-next">${esc(NEXT[f.key](f))}</p>${btn}</div>`;
  }
  function calCheck(runId) {
    const run = db.runs.find(x => x.id === runId); const c = run && LJ.checkRunReminder(run, siteUrl(), lang(), today()); if (!c) return;
    download(c.file, c.ics, 'text/calendar'); toast('Calendar reminder saved. Open the file to add it to your calendar.');
  }
  function calPickup(mid) {
    const m = mine.all().find(x => x.id === mid); if (!m) return;
    const r = db.reservations.find(x => x.id === mid), run = db.runs.find(x => x.id === m.runId);
    const its = m.items && Object.keys(m.items).length ? m.items : (r && r.items) || {};
    const c = run && LJ.pickupReminder(run, r, LJ.boxSummary(its, db.products).lines, siteUrl(), lang(), today()); if (!c) return;
    download(c.file, c.ics, 'text/calendar'); toast('Pickup saved to a calendar file. Open it to add it to your calendar.');
  }
  /** REKO-style pickup card: where, when, what to collect, and is it confirmed? */
  function pickupCard(m, r, run) {
    if (!run) return '';
    const ps = LJ.pickupState(r || null, run); if (ps.key === 'cancelled') return '';
    const its = m && m.items && Object.keys(m.items).length ? m.items : (r && r.items && Object.keys(r.items).length ? r.items : null);
    const sum = its ? LJ.boxSummary(its, db.products) : null;
    return `<div class="pickup-card ${ps.confirmed ? 'yes' : 'no'}"><p class="kicker">Pickup card</p><dl>
      <div><dt>Where</dt><dd><span>${esc(run.city)}</span> · ${run.pickup && !run.proposed ? `<span>${esc(run.pickup)}</span>` : '<b>Location not yet confirmed</b>'}</dd></div>
      <div><dt>When</dt><dd>${fmtDay(run.date)}${run.time ? ' · ' + esc(run.time) : ''}${run.proposed ? ' <b>(proposed, not confirmed)</b>' : ''}</dd></div>
      <div><dt>What to collect</dt><dd>${sum && sum.lines.length ? sum.lines.map(l => `${l.qty} × ${esc(l.name)}`).join('<br>') + `<br><span class="fine">Pay on pickup: ${aed(sum.total)}</span>` : 'Listed on the phone that made the reservation.'}</dd></div>
      <div><dt>Confirmed?</dt><dd class="pc-state">${esc(ps.text)}</dd></div></dl></div>`;
  }
  function lookup() {
    const ref = $('refInput').value, out = $('lookupOut');
    const k = LJ.parseKeep(ref);
    if (k) { claimKeep(k).then(res => { out.innerHTML = `<p class="${res === 'missing' ? 'block' : 'ok'}">${esc(keepMessage(res, k.id))}</p>`; $('refInput').value = ''; renderMine(); }); return; }
    if (/keep=/.test(ref)) { out.innerHTML = '<p class="block">This private link is incomplete. Copy the whole link again.</p>'; return; }
    const r = LJ.findByRef(db.reservations, ref), p = r ? null : LJ.findByRef(db.pledges, ref);
    if (!r && !p) { out.innerHTML = `<p class="block">${String(ref).trim().replace(/[^0-9a-z]/gi, '').length < 8 ? 'Enter all 8 characters of the reference.' : 'No reservation or harvest interest with that reference in the current ' + (mode === 'demo' ? 'demo' : 'pilot') + ' data.'}</p>`; return; }
    if (r) {
      const run = db.runs.find(x => x.id === r.runId), j = run ? LJ.journeyState(run, analyse(run)) : null;
      const inBox = mine.all().some(x => x.id === r.id);
      out.innerHTML = `<div class="found"><p><b class="code">${esc(LJ.refOf(r.id))}</b> · reservation · ${esc({ submitted: 'submitted, not yet confirmed', reconfirmed: 'reconfirmed', cancelled: 'cancelled' }[r.status] || r.status)}</p>
        ${run ? `<p class="fine">Liwa → ${esc(run.city)}, ${fmtDay(run.date)} · ${j.pct}% of the estimated target · ${esc(j.label)}</p>${pickupCard(null, r, run)}<button type="button" class="linkbtn" data-run="${esc(run.id)}">View run</button>` : ''}
        ${inBox ? '<p class="fine">This reservation is already in My Box in this browser.</p>' : `<p class="fine">To reconfirm or cancel from this browser, paste your private link above instead of the reference. Without it you can only follow the status.</p><button type="button" class="btn ghost small" data-keepview="${esc(r.id)}">Follow it in My Box (view only)</button>`}</div>`;
    } else {
      const prod = prodOf(p.productId), idx = LJ.harvestStageIndex(today().getMonth() + 1);
      out.innerHTML = `<div class="found"><p><b class="code">${esc(LJ.refOf(p.id))}</b> · harvest interest · ${esc(LJ.pledgeStatusText(p.status))}</p>
        <p class="fine">${p.qty} × ${esc(prod ? prod.name : 'product')} · ${esc(p.city)} · calendar stage now: ${esc(LJ.HARVEST_STAGES[idx].name)}</p><button type="button" class="linkbtn" data-sub="pledge">Open the harvest journey</button></div>`;
    }
  }

  /* ---------------- visitor: From Palm to Home ---------------- */
  let previewStage = null;
  function renderSaved() {
    const ids = mine.saved().filter(id => db.producers.some(p => p.id === id)), el = $('savedProd'); if (!el) return;
    if (!ids.length) { el.innerHTML = '<p class="muted">Save a producer from their profile to keep them here: their harvest window, open runs and any updates they publish.</p>'; return; }
    const runs = visibleRuns().filter(r => ['collecting', 'producer_review'].includes(r.status));
    const needRe = mine.all().filter(m => m.type === 'reservation' && (db.reservations.find(r => r.id === m.id) || {}).status === 'submitted' && (db.runs.find(r => r.id === m.runId) || {}).status === 'reconfirmation');
    el.innerHTML = (needRe.length ? `<p class="callout">You have ${needRe.length} reservation${needRe.length === 1 ? '' : 's'} to reconfirm. <button type="button" class="linkbtn" data-sub="mine">Open My Box</button></p>` : '') + `<ul class="list">${ids.map(id => {
      const pr = db.producers.find(p => p.id === id), sumP = db.products.filter(p => p.producerId === id && p.season === 'summer');
      return `<li class="mine">${Art.monogram(pr.name)}<div><b>${esc(pr.name)}</b><br><span class="fine">${pr.seasons ? 'Seasons (from the producer): ' + esc(pr.seasons) : 'No season information yet.'}${sumP.length ? ' · harvest products: ' + sumP.map(p => esc(p.name)).join(', ') : ''}</span>
        <br><span class="fine">Open runs you could add their products to: ${runs.length ? runs.map(r => esc(r.city)).join(', ') : 'none right now'} · Producer updates: none published in this version.</span>
        <br><button type="button" class="linkbtn" data-producer="${esc(id)}">View profile</button></div></li>`; }).join('')}</ul>`;
  }
  function renderHarvestJourney() {
    renderSaved(); renderCapsules();
    const t = today(), idx = LJ.harvestStageIndex(t.getMonth() + 1), show = previewStage == null ? idx : previewStage;
    $('seasonArt').innerHTML = Art.seasonPalm(show);
    $('seasonNow').innerHTML = `Today, ${esc(t.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }))}: by the calendar, <b>${esc(LJ.HARVEST_STAGES[idx].name)}</b>. Estimated rutab harvest window: roughly late June to August, depending on variety and farm.${previewStage != null && previewStage !== idx ? ` <span class="tag">Previewing: ${esc(LJ.HARVEST_STAGES[show].name)}</span>` : ''}`;
    $('timeline').innerHTML = LJ.HARVEST_STAGES.map((s, i) => `<li class="${i < idx ? 'done' : i === idx ? 'now' : ''}${i === show ? ' shown' : ''}">
      <button type="button" data-stage="${i}" aria-pressed="${i === show}"><span class="dot" aria-hidden="true">${i < idx ? Art.icon('i-check') : i + 1}</span><span><b>${esc(s.name)}</b> <span class="when">${esc(s.when)}</span><br><span class="tt">${esc(s.title)}</span>${i === idx ? ' <span class="tag now">Now</span>' : ''}</span></button>
      ${i === show ? `<p>${esc(s.text)} <button type="button" class="speak" data-speak-stage="${i}" data-speak="${esc(`${s.name}. ${s.title}. ${s.text}`)}" aria-label="Listen">${Art.icon('i-sound')}<span>Listen</span></button></p>` : ''}</li>`).join('');
    const mineP = mine.all().filter(m => m.type === 'pledge');
    $('myHarvest').innerHTML = mineP.length ? `<ul class="list">${mineP.map(m => {
      const p = db.pledges.find(x => x.id === m.id), st = p ? p.status : 'unknown';
      return `<li class="mine pledge">${Art.productArt('rutab')}<div><b>${m.qty} × ${esc(prodOf(m.productId) ? prodOf(m.productId).name : m.productId)}</b> · ${esc(m.city)}
        <br><span class="fine">Reference <b class="code">${esc(LJ.refOf(m.id))}</b> · ${esc(LJ.pledgeStatusText(st))}</span>
        <div class="stagedots" aria-label="Calendar stage ${idx + 1} of 5">${LJ.HARVEST_STAGES.map((s, i) => `<i class="${i <= idx ? 'on' : ''}" title="${esc(s.name)}"></i>`).join('')}</div>
        <span class="fine">Producer updates: none. This version has no farm update feature; prices and quantities are confirmed only at harvest.</span>
        ${st === 'interest' ? `<br><button type="button" class="btn ghost small" data-withdraw="${esc(m.id)}">Withdraw</button>` : ''}</div></li>`;
    }).join('')}</ul>` : '<p class="muted">No harvest interest from this phone yet. Register below, then come back here or look up your reference in My Box.</p>';
  }

  async function act(kind, id) {
    const m = mine.all().find(x => x.id === id); if (!m) return;
    try {
      const ok = kind === 'cancel' ? await api.cancelReservation(id, m.tok) : kind === 'reconfirm' ? await api.reconfirmReservation(id, m.tok) : await api.withdrawPledge(id, m.tok);
      toast(ok ? { cancel: 'Reservation cancelled.', reconfirm: 'Reservation reconfirmed.', withdraw: 'Interest withdrawn.' }[kind] : 'That change is not possible at this stage.');
      if (ok && kind === 'withdraw') { $('plDone').textContent = ''; if ($('wDone')) $('wDone').innerHTML = ''; }
      await reload();
    } catch (e) { toast(e.message); }
  }

  /* ---------------- producer ---------------- */
  const FIELDS = ['oneWayKm', 'costPerKm', 'otherFixed', 'handling', 'safetyPct', 'noShowPct', 'courierPerOrder', 'detourKm', 'journeyExtra', 'journeyCapacity'];
  const OPTIONAL = ['courierPerOrder', 'journeyExtra', 'journeyCapacity'];
  const PTABS = ['overview', 'intel', 'finance', 'ops', 'harvest'];
  let ptab = 'overview', lastIntel = null, shareMethod = 'equal', manualShares = {}, proposeCity = null;
  const nowProducts = () => db.products.filter(p => p.season === 'now');
  function showPTab(t, focusId) {
    ptab = PTABS.includes(t) ? t : 'overview';
    PTABS.forEach(x => { $('pp-' + x).hidden = x !== ptab; $('pt-' + x).setAttribute('aria-selected', x === ptab); $('pt-' + x).tabIndex = x === ptab ? 0 : -1; });
    const fe = focusId && $(focusId);
    if (fe) { const d = fe.closest('details'); if (d) d.open = true; fe.scrollIntoView({ block: 'center' }); if (/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(fe.tagName)) { try { fe.focus({ preventScroll: true }); } catch (e) {} } }
  }
  function curRun() { return db.runs.find(r => r.id === $('pRun').value) || db.runs[0]; }
  function selectRun(id) { if (id && db.runs.some(r => r.id === id)) { $('pRun').value = id; renderProducer(); } }
  function renderProducer() {
    const sel = $('pRun'), keep = sel.value;
    sel.innerHTML = db.runs.map(r => `<option value="${esc(r.id)}">Liwa → ${esc(r.city)}, ${fmtDay(r.date)}${r.proposed ? ' (proposed)' : ''}</option>`).join('');
    if (keep && db.runs.some(r => r.id === keep)) sel.value = keep;
    const run = curRun();
    renderSetup(); renderQrCards(); renderNumbers();
    if (locked()) {
      $('decision').innerHTML = `<div class="verdict locked">${Art.icon('i-lock')}<div><p class="kicker">Private</p><h3>Unlock the producer view</h3><p class="muted">Costs, margins and packing lists are private. They are only sent by the database after the organiser PIN is checked.</p></div></div>
        <label class="lbl" for="unlockPin">Organiser PIN</label><input id="unlockPin" type="password" autocomplete="off"><button type="button" class="btn primary small" id="btnUnlock">Unlock producer view</button><p class="block" id="unlockBlock"></p>`;
      ['viability', 'packing', 'passenger', 'whatif', 'rescue', 'recs', 'fairShare', 'wishes'].forEach(id => { $(id).innerHTML = '<p class="muted">Locked. Unlock on the Overview tab.</p>'; }); $('ovGlance').innerHTML = '';
      $('ovNext').innerHTML = '<p class="kicker">Next best action</p><p class="muted">Recommendations use private costs, so they appear after the organiser PIN is checked.</p>'; $('ovCities').innerHTML = '';
      $('stage').innerHTML = run ? `<p class="muted">Stage: <b>${esc(LF.STAGE_TEXT[run.status])}</b>${run.statusNote ? ' · ' + esc(run.statusNote) : ''}</p>` : '';
      $('btnUnlock').addEventListener('click', async () => { organiserPin = $('unlockPin').value; await reload(); if (locked()) $('unlockBlock').textContent = 'Not unlocked.'; });
      renderHarvest(); return;
    }
    lastIntel = window.LI ? LI.recommend(db, { conversionPct: convPct(), demo: mode === 'demo' }) : null;
    renderOverview(lastIntel); renderRecs(lastIntel); renderWishes(lastIntel);
    if (!run) {
      $('decision').innerHTML = `<div class="verdict">${Art.icon('i-route')}<div><h3>No runs yet</h3><p class="muted">${db.producers.length ? 'Create a run under Operations → Pilot setup, or propose one from visitor demand on the Intelligence tab.' : 'Start with the guided setup under Operations.'}</p></div></div>`;
      ['stage', 'viability', 'packing', 'passenger', 'whatif', 'rescue', 'fairShare'].forEach(id => { $(id).innerHTML = '<p class="muted">No runs yet.</p>'; }); $('ovGlance').innerHTML = '';
    } else { renderGlance(run); renderDecision(run); renderStage(run); renderViability(run); fillCosts(run); renderPacking(run); renderPassenger(run); renderWhatIf(run); renderRescue(run); renderFairShare(run); }
    renderHarvest();
  }
  const convPct = () => { const c = Number($('conv').value); return c >= 0 && c <= 100 ? c : 40; };

  /* ----- Overview: what opportunity, is it worthwhile, what next ----- */
  function recAction(r, i) { return r.action ? `<button type="button" class="btn ${i === 0 ? 'primary' : 'ghost'} small" data-recact="${i}">${esc(r.action.label)}</button>` : ''; }
  function renderOverview(I) {
    if (mode === 'pilot' && !db.producers.length) {
      $('ovNext').innerHTML = `<p class="kicker">Getting started</p><h3>Set up your first producer</h3><p>Five short steps: profile, first product, costs and availability, explore demand, then create or join a run. Your progress is saved on this device.</p><button type="button" class="btn primary" data-ptab="ops" data-focus="setupCard">Start the guided setup</button>`;
    } else if (!I || !I.next) {
      $('ovNext').innerHTML = `<p class="kicker">Next best action</p><h3>Nothing needs a decision right now</h3><p class="muted">No active runs or open interest yet. Share a producer's QR card at the festival or ask visitors what Liwa should bring to their city.</p>`;
    } else {
      const n = I.next, worth = n.tone === 'go' ? 'Yes, on the current estimate.' : n.tone === 'rescue' ? 'Not as planned, but a confirmed alternative works.' : n.tone === 'fix' ? 'No: prices do not cover costs.' : n.tone === 'season' ? 'Possibly later: it depends on the harvest and reconfirmation.' : 'Not yet.';
      $('ovNext').innerHTML = `<p class="kicker">Across all runs · next best action</p><h3>${esc(n.headline)}</h3>
        <dl class="qa"><dt>What opportunity?</dt><dd>${esc(n.why[0] || '')}</dd><dt>Is it worthwhile?</dt><dd>${esc(worth)}${n.why[1] ? ' ' + esc(n.why[1]) : ''}</dd><dt>What next?</dt><dd>${recAction(n, 0) || 'No action needed.'}</dd></dl>
        ${I.recs.length > 1 ? `<p class="fine">${I.recs.length - 1} more recommendation${I.recs.length === 2 ? '' : 's'} on the <button type="button" class="linkish" data-ptab="intel">Intelligence tab</button>.</p>` : ''}`;
    }
    if (!I || !I.cities.length) { $('ovCities').innerHTML = '<p class="muted">No city has runs or interest yet.</p>'; return; }
    $('ovCities').innerHTML = `<table class="cities"><tr><th>City</th><th class="n">Runs</th><th class="n">Reserved</th><th class="n">Interest</th></tr>
      ${I.cities.map(c => `<tr><td><b>${esc(c.city)}</b><span class="fine">${esc(c.best || 'No recommendation')}</span></td><td class="n">${c.runs}</td><td class="n">${c.reserved}</td><td class="n">${c.interest}</td></tr>`).join('')}</table><p class="fine">Reserved = active reservations. Interest = boxes of non-binding interest (harvest pledges and city wishes).</p>`;
  }
  function recCard(r, i) {
    const list = (t, xs) => xs && xs.length ? `<details class="more"><summary>${t} (${xs.length})</summary><ul>${xs.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : '';
    return `<article class="rec-card tone-${r.tone}"><p class="kicker">${esc(r.city)}</p><h4>${esc(r.title)}</h4><ul class="why">${r.why.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      ${list('Assumptions', r.assumptions)}${list('Missing information', r.missing)}${recAction(r, i)}</article>`;
  }
  function renderRecs(I) {
    if (!I || !I.recs.length) { $('recs').innerHTML = '<p class="muted">No recommendations yet: there are no active runs or visitor interest.</p>'; return; }
    $('recs').innerHTML = `<div class="rec-list">${I.recs.map(recCard).join('')}</div>`;
  }
  async function doRecAction(i) {
    const r = lastIntel && lastIntel.recs[i]; if (!r || !r.action) return;
    const a = r.action;
    if (a.runId) selectRun(a.runId);
    if (a.kind === 'open_ops') showPTab('ops');
    else if (a.kind === 'open_finance') showPTab('finance');
    else if (a.kind === 'rescue') showPTab('intel', 'rescue');
    else if (a.kind === 'share') shareRun(a.runId);
    else if (a.kind === 'open_harvest') showPTab('harvest');
    else if (a.kind === 'propose_run') { proposeCity = a.city; renderWishes(lastIntel); showPTab('intel', 'wishes'); }
    window.scrollTo(0, 0);
  }

  /* ----- Smart Rescue ----- */
  /* ----- v1.2 Invisible Passenger: an existing journey vs a dedicated trip (same engine as Smart Rescue) ----- */
  function renderPassenger(run) {
    const cmp = LF.compareFulfilment(run, resOf(run.id), nowProducts()), k = LF.journeyCheck(run, resOf(run.id), db.products);
    const ded = cmp.options.find(o => o.mode === 'dedicated'), jo = cmp.options.find(o => o.mode === 'journey'), co = cmp.options.find(o => o.mode === 'courier');
    const closed = ['completed', 'cancelled'].includes(run.status), ro = api.shared && !db.private;
    if (!k.declared) { $('passenger').innerHTML = `<p>Sometimes a producer or a trusted partner already drives to ${esc(run.city)} for another reason. Then only the extra costs of the detour count, not a whole trip.</p>
      <p class="fine">A dedicated trip for this run is estimated at ${aed(ded.fulfilmentCost)} before the safety margin. Declare a journey only if it will happen anyway.</p>
      ${closed || ro ? '' : '<button type="button" class="btn ghost small" data-ptab="finance" data-focus="f-journeyConfirmed">Declare an existing journey</button>'}`; return; }
    const saving = Math.round((ded.fulfilmentCost - jo.fulfilmentCost) * 100) / 100;
    const res = o => !o.available ? 'Not entered' : o.blocked ? 'Blocked' : o.viable ? 'Covers its target' : `${aed(Math.max(0, o.target - o.contributionBefore))} short of its target`;
    const scale = Math.max(1, ded.target, jo.target, ded.contributionBefore);
    const bar = (o, cls, nm) => `<div class="pp-bar ${cls}" role="img" aria-label="${nm}: cost with safety margin ${aed(o.target)}; expected contribution ${aed(o.contributionBefore)}"><i class="cost" style="width:${(Math.max(0, o.target) / scale * 100).toFixed(1)}%"></i><i class="have" style="width:${(Math.max(0, o.contributionBefore) / scale * 100).toFixed(1)}%"></i></div>`;
    const next = saving < 0 && !jo.current ? 'The existing journey costs more than a dedicated trip here. Keep the dedicated trip unless the producer has another reason.'
      : jo.viable && !jo.current ? 'Review the existing journey option below and switch if the producer agrees.'
      : jo.viable && jo.current ? (k.ready ? 'The run is planned on the existing journey. Keep checking that it still happens.' : 'Planned on the existing journey. Confirm the missing details before approval.')
      : jo.blocked ? 'Fix what blocks the journey, or use another option.'
      : 'Even with the journey the run is short. Wait for more reservations or invite others.';
    $('passenger').innerHTML = `<div class="pp-grid">
        <article class="pp-opt"><h4>A · Dedicated trip</h4>${bar(ded, 'ded', 'Dedicated trip')}<dl><div><dt>Trip cost</dt><dd>${aed(ded.fulfilmentCost)}</dd></div><div><dt>With safety margin</dt><dd>${aed(ded.target)}</dd></div><div><dt>Result</dt><dd>${esc(res(ded))}</dd></div></dl></article>
        <article class="pp-opt good"><h4>B · Existing journey</h4>${bar(jo, 'jo', 'Existing journey')}<dl><div><dt>Extra cost only</dt><dd>${aed(jo.fulfilmentCost)}</dd></div><div><dt>With safety margin</dt><dd>${aed(jo.target)}</dd></div><div><dt>Result</dt><dd>${esc(res(jo))}</dd></div></dl></article>
      </div>
      <p class="fine">Striped bar: cost including the safety margin. Green bar: expected contribution from the reservations so far.</p>
      <dl class="pp-facts"><div><dt>Cost difference</dt><dd>${saving > 0 ? `${aed(saving)} less than a dedicated trip` : saving < 0 ? `${aed(-saving)} more than a dedicated trip` : 'Same cost as a dedicated trip'}</dd></div>
        <div><dt>Expected contribution now</dt><dd>${aed(jo.contributionBefore)}</dd></div>
        <div><dt>Space on the journey</dt><dd>${k.spaceLeft == null ? 'not entered' : `${k.orders} of ${Number(run.journeyCapacity)} orders used, ${k.spaceLeft} left`}</dd></div>
        <div><dt>C · Courier</dt><dd>${esc(res(co))}</dd></div><div><dt>D · Wait</dt><dd>${cmp.wait.additionalOrders == null ? 'more similar orders would not close the gap' : `about ${cmp.wait.additionalOrders} more similar orders`}</dd></div></dl>
      ${k.blocks.length ? `<p class="pp-h">Blocks this journey</p><ul class="miss">${k.blocks.map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
      ${k.todo.length ? `<p class="pp-h">Still to confirm</p><ul class="cons">${k.todo.map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : '<p class="fine">All journey details entered.</p>'}
      <p class="pp-next"><b>Next step:</b> ${esc(next)}</p>
      <p class="fine">A planned journey is never treated as guaranteed. Only its extra costs count, and only because it happens anyway. Visitors never see its date, cost or details${run.journeyPublic ? '; they see one line saying an existing journey may help' : ''}.</p>
      ${closed || ro ? '' : `<div class="run-actions"><button type="button" class="btn ghost small" data-ptab="finance" data-focus="f-journeyDate">Edit journey details</button><button type="button" class="btn ghost small" data-jwithdraw="${esc(run.id)}">The journey is no longer happening</button></div><p class="block" id="passBlock" role="alert"></p>`}`;
  }
  /* ---------------- v1.3 "This journey at a glance": five answers before any detail ---------------- */
  function renderGlance(run) {
    const res = resOf(run.id).filter(o => o.status !== 'cancelled'), a = analyse(run), P = nowProducts();
    const recon = res.filter(o => o.status === 'reconfirmed').length, closed = ['completed', 'cancelled'].includes(run.status);
    const pk = LF.packingList(res, db.products), lines = [];
    Object.values(pk).forEach(m => Object.entries(m).forEach(([id, q]) => lines.push(`${q} × ${(prodOf(id) || { name: id }).name}`)));
    const gap = Math.round((a.target - a.expectedContribution) * 100) / 100;
    const worth = !res.length ? 'No reservations yet, so there is nothing to compare.' : a.breakEven ? `Yes, on current estimates: ${aed(-gap)} above the target, safety margin included.` : `Not yet: ${aed(gap)} short of the target.`;
    const hold = { collecting: a.breakEven ? 'Nothing on the numbers. It needs your review of stock.' : a.additionalOrders == null ? 'At these prices more orders would not cover the trip. Check costs or another transport option.' : `About ${a.additionalOrders} more similar order${a.additionalOrders === 1 ? ' is' : 's are'} needed.`,
      producer_review: 'Waiting for your decision on stock.', reconfirmation: `Waiting for customers to reconfirm (${recon} of ${res.length}).`,
      approved: 'It needs a date, time and pickup point before it can be scheduled.', scheduled: 'Nothing. It is scheduled.', completed: 'This run is finished.', cancelled: 'This run was cancelled.' }[run.status] || '';
    const next = closed ? null : run.status === 'collecting' && !a.breakEven ? ['Wait for more reservations, or compare transport options.', 'intel', 'passenger', 'Compare transport options']
      : run.status === 'scheduled' ? ['Prepare the boxes from the packing list.', 'ops', 'packing', 'Open the packing list']
      : run.status === 'reconfirmation' ? ['Check who has reconfirmed, then approve if the numbers still work.', 'ops', 'stage', 'Open operations']
      : run.status === 'approved' ? ['Schedule the run with a pickup time and place.', 'ops', 'stage', 'Open operations']
      : ['Check stock and decide whether the run goes ahead.', 'ops', 'stage', 'Open operations'];
    const cmp = LF.compareFulfilment(run, resOf(run.id), P), ded = cmp.options.find(o => o.mode === 'dedicated'), jo = cmp.options.find(o => o.mode === 'journey');
    const save = jo && jo.available && !jo.blocked && ded ? Math.round((ded.fulfilmentCost - jo.fulfilmentCost) * 100) / 100 : 0;
    $('ovGlance').innerHTML = `<p class="kicker">This journey at a glance</p>
      <h3 class="display">Liwa → ${esc(run.city)}</h3><p class="muted"><span>${fmtDay(run.date)}</span> · <span>${esc(LF.STAGE_TEXT[run.status] || run.status)}</span></p>
      <dl class="gl">
        <div><dt>Reservations</dt><dd>${res.length}${res.length ? ` <span class="fine">(${recon} reconfirmed)</span>` : ''}</dd></div>
        <div><dt>To prepare</dt><dd>${lines.length ? lines.slice(0, 4).map(l => `<span class="gl-item">${esc(l)}</span>`).join('') + (lines.length > 4 ? ` <span class="fine">+${lines.length - 4} more</span>` : '') : 'Nothing yet'}</dd></div>
        <div><dt>Worth the trip?</dt><dd>${esc(worth)}</dd></div>
        <div><dt>What is holding it back</dt><dd>${esc(hold)}</dd></div>
      </dl>
      ${save > 0 && !jo.current ? `<p class="gl-tip">Using the existing journey entered for this run would cost ${aed(save)} less than a dedicated trip.</p>` : ''}
      ${next ? `<p class="gl-next"><b>Next step:</b> ${esc(next[0])}</p><button type="button" class="btn primary small" data-ptab="${next[1]}" data-focus="${next[2]}">${esc(next[3])}</button>` : ''}
      <details class="gl-more"><summary>How this is worked out</summary>
        <dl class="gl gl-nums"><div><dt>What customers would pay</dt><dd>${aed(a.expectedRevenue)}</dd></div><div><dt>Product, packaging and handling</dt><dd>${aed(a.expectedVariable)}</dd></div>
        <div><dt>Left to cover the trip (contribution)</dt><dd>${aed(a.expectedContribution)}</dd></div><div><dt>Transport cost</dt><dd>${aed(a.fixed)}</dd></div><div><dt>Safety margin</dt><dd>${aed(a.safetyAmount)}</dd></div><div><dt>Target</dt><dd>${aed(a.target)}</dd></div></dl>
        <p class="fine">Expected figures already allow for ${esc(run.noShowPct)}% no-shows. None of this is income until the run is completed and customers have paid at pickup.</p></details>`;
  }
  /* ---------------- "What if?" simulator (v1.2): copies only, nothing saved ---------------- */
  let wi = null, wiOpen = false;
  const WI_PRICES = [-20, -15, -10, -5, 0, 5, 10, 15, 20];
  function wiDefaults(run) { return { runId: run.id, extraOrders: 0, pricePct: 0, costPerKm: run.costPerKm, safetyPct: run.safetyPct, mode: LF.modeOf(run) }; }
  function renderWhatIf(run) {
    if (!wi || wi.runId !== run.id) wi = wiDefaults(run);
    const modes = LF.MODES.filter(m => LF.modeAvailable(run, m));
    const ML = { dedicated: 'Dedicated trip', journey: 'Existing journey', courier: 'Courier' };
    $('whatif').innerHTML = `<details class="whatif-d" id="wiBox"${wiOpen ? ' open' : ''}><summary><span class="kicker">What if? · Simulation only</span><b>Try changes without touching the real run</b></summary>
      <p class="sim-note">Simulation only. Nothing is saved, shared or sent, and visitors never see it. It uses the same break-even engine as the live numbers.</p>
      <div class="grid2">
        <label for="wiExtra">Extra similar orders: <output id="wiExtraOut" for="wiExtra">${wi.extraOrders}</output><input type="range" id="wiExtra" min="0" max="20" step="1" value="${wi.extraOrders}"></label>
        <label>Price change for every product<select id="wiPrice">${WI_PRICES.map(v => `<option value="${v}"${v === wi.pricePct ? ' selected' : ''}>${v > 0 ? '+' : ''}${v}%</option>`).join('')}</select></label>
      </div>
      <details class="wi-more"><summary>More assumptions</summary><div class="grid2">
        <label>Vehicle cost per km (AED)<input type="number" id="wiCpk" min="0" max="20" step="0.05" value="${esc(wi.costPerKm)}"></label>
        <label>Safety margin (%)<input type="number" id="wiSafety" min="0" max="100" step="1" value="${esc(wi.safetyPct)}"></label>
        <label>Fulfilment<select id="wiMode">${modes.map(m => `<option value="${m}"${m === wi.mode ? ' selected' : ''}>${ML[m]}</option>`).join('')}</select></label>
      </div></details>
      <div id="wiOut" aria-live="polite"></div>
      <button type="button" class="btn ghost small" id="wiReset">Reset to the live numbers</button></details>`;
    const read = () => { wi.extraOrders = +$('wiExtra').value; wi.pricePct = +$('wiPrice').value; wi.costPerKm = $('wiCpk').value; wi.safetyPct = $('wiSafety').value; wi.mode = $('wiMode').value; $('wiExtraOut').textContent = wi.extraOrders; wiOutput(run); };
    ['wiExtra', 'wiPrice', 'wiCpk', 'wiSafety', 'wiMode'].forEach(id => $(id).addEventListener('input', read));
    $('wiBox').addEventListener('toggle', () => { wiOpen = $('wiBox').open; });
    $('wiReset').addEventListener('click', () => { wi = wiDefaults(run); renderWhatIf(run); toast('Back to the live numbers. Nothing was changed.'); });
    wiOutput(run);
  }
  function wiOutput(run) {
    const P = nowProducts(), live = LF.simulate(run, resOf(run.id), P, {}), sim = LF.simulate(run, resOf(run.id), P, wi);
    const col = (h, x) => `<article class="wi-col"><h4>${h}</h4><dl>
      <div><dt>Estimated target reached</dt><dd>${x.pct}%</dd></div>
      <div><dt>Orders</dt><dd>${x.orders}</dd></div>
      <div><dt>Expected contribution</dt><dd>${aed(x.analysis.expectedContribution)}</dd></div>
      <div><dt>Cost with safety margin</dt><dd>${aed(x.analysis.target)}</dd></div>
      <div><dt>Result</dt><dd>${!x.available ? 'Not available for this run' : x.viable ? 'Covers its target' : `${aed(Math.max(0, x.gap))} short of its target`}</dd></div></dl></article>`;
    $('wiOut').innerHTML = `<div class="wi-grid">${col('Live', live)}${col('Simulated', sim)}</div>
      <p class="fine">${sim.extraOrders ? `Extra orders repeat this run's own reservations in turn. ` : ''}A simulation is not a forecast: real orders, prices and costs decide.</p>`;
  }
  async function withdrawJourney(btn) {
    const run = curRun(); if (!run) return;
    if (btn.dataset.sure !== '1') { btn.dataset.sure = '1'; btn.textContent = 'Tap again to remove the journey and re-check the run'; return; }
    const p = Object.assign({}, run, { journeyConfirmed: false, producerTravelling: false, journeyPublic: false });
    try {
      await api.saveRun(p, organiserPin);
      if (LF.modeOf(run) === 'journey') await api.setFulfilment(run.id, 'dedicated', organiserPin).catch(() => null);
      toast('Journey removed. The run was re-checked with the remaining options.'); await reload(); showPTab('intel');
    } catch (e) { const b = $('passBlock'); if (b) b.textContent = e.message; }
  }
  function renderRescue(run) {
    const cmp = LF.compareFulfilment(run, resOf(run.id), nowProducts());
    const late = ['reconfirmation', 'approved', 'scheduled'].includes(run.status), closed = ['completed', 'cancelled'].includes(run.status);
    const scale = Math.max(1, ...cmp.options.filter(o => o.available).map(o => Math.max(o.contributionBefore, o.fulfilmentCost + o.safetyAmount)));
    const pctW = v => (Math.max(0, v) / scale * 100).toFixed(2) + '%';
    const ADVICE = {
      current_ok: 'The current option covers its target. No change needed.',
      current_ok_better_exists: `The current option works, but ${cmp.best ? cmp.best.label.toLowerCase() : ''} would leave more after fulfilment.`,
      switch: `The current option does not cover its target. ${cmp.best ? cmp.best.label : ''} does, with its safety margin.`,
      missing_info: 'No entered option covers its target. Enter a confirmed journey or a courier quote to compare more options.',
      wait: 'No option covers its target yet. Waiting for more demand is the honest choice.'
    };
    const opt = o => {
      const short = o.available && o.remainingAfter < o.safetyAmount;
      const state = !o.available ? 'Not entered' : o.blocked ? 'Blocked' : o.viable ? 'Covers its target' : 'Short of its target';
      const bar = o.available ? `<div class="rbar" role="img" aria-label="Contribution ${aed(o.contributionBefore)}; fulfilment ${aed(o.fulfilmentCost)}; safety ${aed(o.safetyAmount)}">
          <i class="f" style="width:${pctW(Math.min(o.fulfilmentCost, o.contributionBefore))}"></i><i class="s" style="width:${pctW(Math.min(o.safetyAmount, Math.max(0, o.contributionBefore - o.fulfilmentCost)))}"></i><i class="l" style="width:${pctW(o.contributionBefore - o.fulfilmentCost - o.safetyAmount)}"></i>
          ${o.fulfilmentCost + o.safetyAmount > o.contributionBefore ? `<i class="gap" style="width:${pctW(o.fulfilmentCost + o.safetyAmount - Math.max(0, o.contributionBefore))}"></i>` : ''}</div>` : '';
      const m = (k, v, cls) => `<div class="m ${cls || ''}"><span>${k}</span><b>${v}</b></div>`;
      return `<article class="ropt ${o.current ? 'cur' : ''} ${o.viable ? 'ok' : o.available ? 'short' : 'na'}" data-mode="${o.mode}">
        <header><h4>${esc(o.label)}</h4><span class="pill">${o.current ? 'Current · ' : ''}${state}</span></header>
        ${o.available ? `${bar}<div class="metrics">
          ${m('Expected revenue', aed(o.expectedRevenue))}${m('Production, packaging, handling', aed(o.variable))}
          ${m('Contribution before fulfilment', aed(o.contributionBefore))}${m('Fulfilment cost', aed(o.fulfilmentCost))}
          ${m(`Safety margin (${run.safetyPct}%)`, aed(o.safetyAmount))}${m('Left after fulfilment', aed(o.remainingAfter), o.remainingAfter < 0 ? 'neg' : short ? 'warn' : 'pos')}
          ${m('Fulfilment cost per collected order', o.costPerFulfilledOrder == null ? '–' : aed(o.costPerFulfilledOrder))}
          ${m('More similar orders needed', o.viable ? 'none' : o.additionalOrders == null ? (o.mode === 'courier' ? 'more orders do not help: each loses money' : 'not possible') : o.additionalOrders)}</div>` : ''}
        ${o.constraints.length ? `<ul class="cons">${o.constraints.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
        ${o.missing.length ? `<ul class="miss">${o.missing.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
        ${!o.available ? '<button type="button" class="btn ghost small" data-ptab="finance" data-focus="btnSaveCosts">Enter this option</button>'
          : !o.current && !closed && !o.blocked ? `<button type="button" class="btn ${cmp.best && cmp.best.mode === o.mode ? 'primary' : 'ghost'} small" data-switch="${o.mode}">Switch to ${esc(o.label.toLowerCase())}</button>` : ''}
      </article>`;
    };
    const w = cmp.wait;
    $('rescue').innerHTML = `<p class="rescue-advice ${cmp.advice}"><b>${esc(ADVICE[cmp.advice])}</b></p>
      <div class="legend"><span><i class="f"></i>fulfilment</span><span><i class="s"></i>safety margin</span><span><i class="l"></i>left after both</span><span><i class="gap"></i>shortfall</span></div>
      <div class="rescue-grid">${cmp.options.map(opt).join('')}
        <article class="ropt wait"><header><h4>Wait for more demand</h4><span class="pill">No cost now</span></header>
          <p>${w.additionalOrders == null ? 'More orders of this kind would not close the gap with the current option.' : `About ${w.additionalOrders} more similar order${w.additionalOrders === 1 ? '' : 's'} for the current option.`} Visitors may lose interest while waiting; do not promise a date.</p></article></div>
      ${late ? '<p class="block">This run is past producer review. Switching changes the terms customers agreed to, so it goes back to producer review and every reconfirmation is reset.</p>' : ''}
      <p class="block" id="rescueBlock" role="alert"></p>
      <p class="fine">Options appear only when they have been entered for this run: an existing journey only when the producer confirms it, a courier only with a real quote. Courier cost assumes every active order is shipped.</p>`;
  }
  async function switchFulfilment(modeName, btn) {
    const run = curRun(); if (!run) return;
    const c = LF.fulfilmentChange(run, modeName);
    if (!c.ok) { $('rescueBlock').textContent = c.reason; return; }
    if (c.resetReconfirmations && btn.dataset.sure !== '1') { btn.dataset.sure = '1'; btn.textContent = 'Tap again: back to review, reconfirmations reset'; return; }
    try { await api.setFulfilment(run.id, modeName, organiserPin); toast(c.note || 'Fulfilment updated.'); await reload(); showPTab('intel'); }
    catch (e) { $('rescueBlock').textContent = e.message; }
  }

  /* ----- Reverse marketplace demand (producer side) ----- */
  function renderWishes(I) {
    const wishes = db.pledges.filter(p => p.kind === 'wish' && p.status === 'interest');
    const rows = LF.demandPlan(wishes, db.products, 100);
    const table = rows.length ? `<div class="tscroll"><table><tr><th>City</th><th>What</th><th class="n">Boxes</th><th class="n">People</th><th>When</th><th class="n">Price hint (median)</th></tr>
      ${rows.map(r => `<tr><td>${esc(r.city)}</td><td>${esc(r.label)}</td><td class="n">${r.boxes}</td><td class="n">${r.entries}</td><td>${esc(Object.entries(r.windows).filter(([, n]) => n).map(([k, n]) => `${WINDOW_TEXT[k] || k} ${n}`).join(', '))}</td><td class="n">${r.priceHintMedian == null ? '–' : aed(r.priceHintMedian)}</td></tr>`).join('')}</table></div>` : '<p class="muted">No visitor has asked for anything yet.</p>';
    const cities = [...new Set(rows.map(r => r.city))];
    const city = proposeCity && cities.includes(proposeCity) ? proposeCity : cities[0];
    const form = cities.length ? `<details class="edit" ${proposeCity ? 'open' : ''}><summary>Propose a run from this demand</summary>
      <p class="muted">A proposed run starts collecting real reservations. It still needs producer review, customer reconfirmation and approval. Interest does not become a reservation automatically.</p>
      <div class="grid2"><label>City<select id="pr-city">${cities.map(c => `<option ${c === city ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
      <label>Proposed date<input id="pr-date" type="date"></label>
      <label>One-way km (approximate)<input id="pr-km" type="number" value="${LF.CITY_KM[city] || 230}"></label>
      <label>Pickup point<input id="pr-pickup" maxlength="120" value="Proposed pickup point, to be agreed"></label></div>
      <div class="block" id="prBlock" role="alert"></div><button type="button" class="btn ghost small" id="pr-save">Create proposed run</button></details>` : '';
    $('wishes').innerHTML = table + form;
    if ($('pr-city')) $('pr-city').addEventListener('change', () => { $('pr-km').value = LF.CITY_KM[$('pr-city').value] || 230; });
    if ($('pr-save')) $('pr-save').addEventListener('click', proposeRun);
  }
  async function proposeRun() {
    const city = $('pr-city').value, tmpl = db.runs[0] || {};
    const run = { id: slug(city), city, pickup: $('pr-pickup').value.trim(), date: $('pr-date').value, time: '17:00', oneWayKm: Number($('pr-km').value), costPerKm: tmpl.costPerKm || 0.6, otherFixed: tmpl.otherFixed == null ? 100 : tmpl.otherFixed, handling: tmpl.handling == null ? 2 : tmpl.handling, safetyPct: 10, noShowPct: 10, producerTravelling: false, detourKm: 0, courierPerOrder: null, status: 'collecting', proposed: true };
    const e = LF.validateRun(run); if (!run.pickup) e.push('Pickup point is required.'); if (!/^\d{4}-\d{2}-\d{2}$/.test(run.date)) e.push('Choose a proposed date.'); else if (run.date <= today()) e.push('Choose a date in the future.');
    if (e.length) return block('prBlock', e);
    try { await api.saveRun(run, organiserPin); proposeCity = null; toast('Proposed run created. Share it so visitors can reserve.'); await reload(); selectRun(run.id); showPTab('finance'); }
    catch (x) { block('prBlock', [x.message]); }
  }

  /** The one business question first: is this run viable, and what has to happen before it proceeds? */
  function renderDecision(run) {
    const a = analyse(run), ra = analyse(run, { onlyReconfirmed: true });
    const idx = LF.STAGES.indexOf(run.status), next = LF.STAGES[idx + 1];
    const late = ['reconfirmation', 'approved', 'scheduled'].includes(run.status);
    let cls, head, sub;
    if (['completed', 'cancelled'].includes(run.status)) { cls = 'closed'; head = run.status === 'completed' ? 'Run completed' : 'Run cancelled'; sub = 'No further decisions for this run.'; }
    else if (a.recommendation === 'unviable_margin') { cls = 'bad'; head = 'Not viable: each order loses money'; sub = LF.RECOMMENDATION_TEXT.unviable_margin; }
    else if (late) {
      cls = ra.breakEven ? 'good' : 'warn';
      head = ra.breakEven ? 'Viable on reconfirmed orders' : 'Reconfirmed orders do not cover the trip yet';
      sub = `${ra.orders} reconfirmed of ${a.orders} active orders. Expected contribution if no-shows happen after preparation: ${aed(ra.expectedContribution)} of ${aed(ra.target)} needed.`;
    } else if (a.breakEven) { cls = 'good'; head = 'Viable on the current estimate'; sub = `Expected contribution ${aed(a.expectedContribution)} covers the ${aed(a.target)} target (fulfilment cost plus ${run.safetyPct}% safety margin). An estimate, not guaranteed profit.`; }
    else { cls = 'warn'; head = 'Not viable yet'; sub = `${aed(a.remaining)} of contribution still needed${a.additionalOrders != null ? `, about ${a.additionalOrders} more similar order${a.additionalOrders === 1 ? '' : 's'}` : ''}. Do not promise delivery.`; }
    let todo = '';
    if (next && !['completed', 'cancelled'].includes(run.status)) {
      const c = LF.canTransition(run.status, next, { analysis: a, reconfirmedAnalysis: ra, demo: mode === 'demo', stockConfirmed: false, fulfilmentArranged: false });
      const needsTick = next === 'reconfirmation' || next === 'scheduled';
      todo = `<div class="todo"><p class="kicker">Before it can proceed</p><p><b>Next stage: ${esc(LF.STAGE_TEXT[next])}.</b> ${c.ok ? 'Ready when you are (Operations tab).' : esc(c.reason)}${!c.ok && needsTick && /confirm|arranged/i.test(c.reason) ? ' Tick the confirmation under Operations → Lifecycle.' : ''}</p></div>`;
    }
    const pct = Math.floor((late ? ra.progress : a.progress) * 100 + 1e-9); // same rounding as the visitor journey
    const k = (v, l, cls2) => `<div class="kpi ${cls2 || ''}"><b>${v}</b><span>${l}</span></div>`;
    $('decision').innerHTML = `<div class="verdict ${cls}">${Art.icon(cls === 'good' ? 'i-check' : 'i-route')}<div><p class="kicker">Liwa → ${esc(run.city)} · ${esc(LF.STAGE_TEXT[run.status])} · ${esc(LF.MODE_TEXT[LF.modeOf(run)])}${run.proposed ? ' · proposed run' : ''}</p><h3>${esc(head)}</h3><p>${esc(sub)}</p></div></div>
      <div class="bullet" role="img" aria-label="${pct}% of the break-even target"><i style="width:${Math.min(100, pct)}%"></i><span class="tick"></span></div>
      <p class="fine">${pct}% of the break-even target (${late ? 'reconfirmed orders, conservative scenario B' : 'all active orders, scenario A'}). The marker is 100%.</p>
      ${todo}
      <div class="kpis">${k(a.orders, 'active orders')}${k(ra.orders, 'reconfirmed')}${k(aed(late ? ra.expectedContribution : a.expectedContribution), 'expected contribution', (late ? ra.expectedContribution : a.expectedContribution) < 0 ? 'neg' : '')}${k(aed(a.target), 'break-even target')}${k(aed(a.fixed), 'fulfilment cost')}${k(aed(a.remaining), 'still needed (A)')}</div>`;
  }
  function fixedText(run, a) {
    const m = LF.modeOf(run);
    if (m === 'courier') return `courier ${aed(run.courierPerOrder)} × ${a.orders} orders`;
    if (m === 'journey') return `existing journey: detour ${run.detourKm * 2} km × ${aed(run.costPerKm)} + ${aed(run.journeyExtra == null || run.journeyExtra === '' ? run.otherFixed : run.journeyExtra)}`;
    return `dedicated trip: ${run.oneWayKm * 2} km × ${aed(run.costPerKm)} + ${aed(run.otherFixed)}`;
  }
  function renderViability(run) {
    const a = analyse(run), ra = analyse(run, { onlyReconfirmed: true });
    const A = a.scenarios.before_prep, B = a.scenarios.after_prep;
    const row = (k, v, cls) => `<tr><td>${k}</td><td class="n ${cls || ''}">${v}</td></tr>`;
    $('viability').innerHTML = `<div class="rec ${a.recommendation}">${esc(LF.RECOMMENDATION_TEXT[a.recommendation])}</div>
      <div class="tscroll"><table>
        ${row('Active reservations (submitted + reconfirmed)', a.orders)}
        ${row('Sales revenue if every order is collected (not profit)', aed(a.sales))}
        ${row('Variable costs (production, packaging, handling)', aed(a.variable))}
        ${row('Contribution margin (revenue − variable costs)', aed(a.contribution))}
        ${row(`Expected collected revenue (${run.noShowPct}% no-shows)`, aed(a.expectedRevenue))}
        ${row(`Expected contribution, A: drop-outs cancel before preparation`, aed(A.expectedContribution), A.expectedContribution < 0 ? 'neg' : '')}
        ${row(`Expected contribution, B: no-shows after preparation (conservative)`, aed(B.expectedContribution), B.expectedContribution < 0 ? 'neg' : '')}
        ${row(`Fulfilment cost (${esc(fixedText(run, a))})`, aed(a.fixed))}
        ${row(`Safety margin (${run.safetyPct}%)`, aed(a.safetyAmount))}
        ${row('Break-even target (fulfilment cost + safety margin)', aed(a.target))}
        ${row('Still needed to reach the target (scenario A)', aed(a.remaining))}
        ${row(`Expected contribution per order (${esc(a.avgSource)})`, aed(a.perOrderExpected))}
        ${row('Minimum viable similar orders (A)', a.minViableOrders == null ? 'not possible' : a.minViableOrders)}
        ${row('Estimated net contribution after fulfilment (A; not guaranteed profit)', aed(a.netAfterTrip), a.netAfterTrip < 0 ? 'neg' : '')}
        ${row(`Reconfirmed orders: ${ra.orders} · expected contribution (B)`, aed(ra.expectedContribution), ra.breakEven ? '' : 'neg')}
        ${row('Fulfilment cost per order expected to be collected', a.pooledPerOrder == null ? '–' : aed(a.pooledPerOrder))}
        ${row('Courier quote per order (entered)', run.courierPerOrder == null || run.courierPerOrder === '' ? 'not entered, no comparison' : aed(run.courierPerOrder))}
      </table></div>
      <p class="fine">Scenario A is used to decide whether to ask customers to reconfirm. Approval and scheduling use scenario B with reconfirmed orders only. These are estimates from the costs entered; they are not guaranteed profit. The cost is not split between producers automatically: agree a split under Fair Share before approving.</p>`;
  }

  /* ----- Fair Share ----- */
  function renderFairShare(run) {
    const fs = LF.fairShare(run, resOf(run.id), nowProducts(), shareMethod, { manual: manualShares });
    const methods = Object.entries(LF.SHARE_METHODS).map(([k, l]) => `<button type="button" class="chip" data-share-method="${k}" aria-pressed="${k === shareMethod}">${esc(l)}</button>`).join('');
    if (!fs.rows.length) { $('fairShare').innerHTML = `<div class="chips" role="group" aria-label="Split method">${methods}</div><p class="muted">No active orders yet, so there is nothing to split.</p>`; return; }
    const cell = (v, neg) => `<td class="n ${neg ? 'neg' : ''}">${v == null ? '–' : aed(v)}</td>`;
    const manualIn = r => `<td class="n"><label class="vh" for="ms-${esc(r.producerId)}">Agreed % for ${esc(producerName(r.producerId))}</label><input class="pct" id="ms-${esc(r.producerId)}" data-manual="${esc(r.producerId)}" type="number" min="0" max="100" step="1" value="${manualShares[r.producerId] == null ? '' : esc(manualShares[r.producerId])}"></td>`;
    const neg = fs.rows.filter(r => r.negative);
    $('fairShare').innerHTML = `<div class="chips" role="group" aria-label="Split method">${methods}</div>
      <p class="muted">Shared cost to divide: <b>${aed(fs.shared)}</b> (${esc(LF.MODE_TEXT[fs.mode].toLowerCase())} ${aed(fs.fulfilmentCost)} plus handling for orders expected to be collected).</p>
      ${fs.available ? '' : `<p class="block">${esc(fs.reason)}</p>`}
      <div class="tscroll"><table class="share"><tr><th>Producer</th>${shareMethod === 'manual' ? '<th class="n">Agreed %</th>' : ''}<th class="n">Expected revenue</th><th class="n">Variable cost</th><th class="n">Contribution</th><th class="n">Allocated cost</th><th class="n">Remaining</th></tr>
        ${fs.rows.map(r => `<tr class="${r.negative ? 'negrow' : ''}"><td>${esc(producerName(r.producerId))}</td>${shareMethod === 'manual' ? manualIn(r) : ''}${cell(r.revenue)}${cell(r.variable)}${cell(r.contribution, r.contribution < 0)}${cell(r.allocated)}${cell(r.remaining, r.negative)}</tr>`).join('')}
        <tr class="tot"><td>Total</td>${shareMethod === 'manual' ? '<td></td>' : ''}${cell(fs.totals.revenue)}${cell(fs.totals.variable)}${cell(fs.totals.contribution)}${cell(fs.totals.allocated)}${cell(fs.totals.remaining, fs.totals.remaining < 0)}</tr></table></div>
      ${fs.available ? `<p class="fine">Allocated total ${aed(fs.totals.allocated)} = shared cost ${aed(fs.shared)} (rounded to the fils, remainder given to the largest fractions).</p>` : ''}
      ${neg.length ? `<p class="block">With this split, ${neg.map(r => esc(producerName(r.producerId))).join(' and ')} would carry more cost than their products contribute. Discuss before approving; another method or a manual agreement may suit better.</p>` : ''}
      <p class="fine">Figures use expected no-shows (scenario A). ${shareMethod === 'weight' ? 'Weight uses each product\'s packed weight as entered.' : ''}</p>`;
  }

  function renderStage(run) {
    const a = analyse(run), ra = analyse(run, { onlyReconfirmed: true });
    const idx = LF.STAGES.indexOf(run.status);
    const next = LF.STAGES[idx + 1];
    const needsStock = next === 'reconfirmation', needsFulfil = next === 'scheduled';
    const ctx = { analysis: a, reconfirmedAnalysis: ra, demo: mode === 'demo', stockConfirmed: !!($('stockOk') && $('stockOk').checked), fulfilmentArranged: !!($('fulfilOk') && $('fulfilOk').checked) };
    const can = next ? LF.canTransition(run.status, next, ctx) : { ok: false, reason: 'This run is closed.' };
    $('stage').innerHTML = `${run.statusNote ? `<p class="block">${esc(run.statusNote)}</p>` : ''}<ol class="stages">${LF.STAGES.map((s, i) => `<li class="${run.status === 'cancelled' ? '' : i < idx ? 'done' : i === idx ? 'now' : ''}">${esc(LF.STAGE_TEXT[s])}${s === 'collecting' && run.status === 'collecting' && a.breakEven ? ' · estimated break-even reached' : ''}</li>`).join('')}${run.status === 'cancelled' ? '<li class="now">Cancelled</li>' : ''}</ol>
      ${['reconfirmation', 'approved', 'scheduled'].includes(run.status) ? `<p class="muted">Reconfirmed: ${ra.orders} of ${a.orders} active orders · expected contribution if no-shows happen after preparation ${aed(ra.expectedContribution)} of ${aed(ra.target)} needed.</p>` : ''}
      ${needsStock ? '<label class="check"><input type="checkbox" id="stockOk"> I (producer) confirm these products will be available in these quantities</label>' : ''}
      ${needsFulfil ? `<label class="check"><input type="checkbox" id="fulfilOk"> ${LF.modeOf(run) === 'courier' ? 'Courier booking, packaging and customer addresses are arranged' : LF.modeOf(run) === 'journey' ? 'The existing journey is confirmed, with space, cool storage and the pickup point arranged' : 'Driver, vehicle, cool storage and pickup point are arranged'}</label>` : ''}

      ${next && run.status !== 'cancelled' ? `<button type="button" class="btn primary" id="btnNext" ${can.ok ? '' : 'aria-disabled="true"'}>Move to: ${esc(LF.STAGE_TEXT[next])}</button>
        <p class="block" id="stageBlock">${can.ok ? '' : esc(can.reason)}</p>` : ''}
      ${!['completed', 'cancelled'].includes(run.status) ? '<button type="button" class="btn ghost small" id="btnCancelRun">Cancel this run</button>' : ''}`;
    ['stockOk', 'fulfilOk'].forEach(id => { const el = $(id); if (el) el.addEventListener('change', () => { const c2 = LF.canTransition(run.status, next, Object.assign(ctx, { stockConfirmed: !!($('stockOk') && $('stockOk').checked), fulfilmentArranged: !!($('fulfilOk') && $('fulfilOk').checked) })); $('btnNext').setAttribute('aria-disabled', !c2.ok); $('stageBlock').textContent = c2.ok ? '' : c2.reason; }); });
    const bn = $('btnNext');
    if (bn) bn.addEventListener('click', async () => {
      const c2 = LF.canTransition(run.status, next, Object.assign(ctx, { stockConfirmed: !!($('stockOk') && $('stockOk').checked), fulfilmentArranged: !!($('fulfilOk') && $('fulfilOk').checked) }));
      if (!c2.ok) { $('stageBlock').textContent = c2.reason; return; }
      try { await api.setRunStatus(run.id, next, organiserPin, { stockConfirmed: !!($('stockOk') && $('stockOk').checked), fulfilmentArranged: !!($('fulfilOk') && $('fulfilOk').checked) }); toast('Run moved to: ' + LF.STAGE_TEXT[next]); await reload(); }
      catch (e) { $('stageBlock').textContent = e.message; }
    });
    const bc = $('btnCancelRun');
    if (bc) bc.addEventListener('click', async () => {
      if (bc.dataset.sure !== '1') { bc.dataset.sure = '1'; bc.textContent = 'Tap again to cancel the run'; return; }
      try { await api.setRunStatus(run.id, 'cancelled', organiserPin); toast('Run cancelled.'); await reload(); } catch (e) { toast(e.message); }
    });
  }
  function fillCosts(run) {
    FIELDS.forEach(f => { const el = $('f-' + f); el.value = run[f] == null ? '' : run[f]; el.removeAttribute('aria-invalid'); });
    $('f-journeyConfirmed').checked = !!(run.journeyConfirmed || run.producerTravelling); $('f-journeyNote').value = run.journeyNote || ''; block('costBlock', null);
    $('f-journeyDate').value = run.journeyDate || ''; $('f-journeyCool').value = run.journeyCool === true ? 'yes' : run.journeyCool === false ? 'no' : ''; $('f-journeyPublic').checked = !!run.journeyPublic;
    const ro = api.shared && !db.private; FIELDS.concat(['journeyConfirmed', 'journeyNote', 'journeyDate', 'journeyCool', 'journeyPublic']).forEach(f => { $('f-' + f).disabled = ro; }); $('btnSaveCosts').hidden = ro;
  }
  async function saveCosts() {
    const run = curRun(); if (!run) return;
    const p = Object.assign({}, run);
    FIELDS.forEach(f => { const v = $('f-' + f).value.trim(); p[f] = v === '' ? (OPTIONAL.includes(f) ? null : (f === 'detourKm' ? 0 : NaN)) : Number(v); });
    p.journeyConfirmed = $('f-journeyConfirmed').checked; p.journeyNote = $('f-journeyNote').value.trim() || null;
    if (!p.journeyConfirmed) p.producerTravelling = false;
    p.journeyDate = $('f-journeyDate').value || null; p.journeyCool = { yes: true, no: false }[$('f-journeyCool').value]; if (p.journeyCool === undefined) p.journeyCool = null;
    p.journeyPublic = p.journeyConfirmed && $('f-journeyPublic').checked;
    const e = LF.validateRun(p);
    FIELDS.forEach(f => $('f-' + f).setAttribute('aria-invalid', e.some(x => x.toLowerCase().includes(labelOf(f))) ? 'true' : 'false'));
    if (e.length) return block('costBlock', e);
    block('costBlock', null);
    // An option that is no longer entered cannot stay selected: fall back to a dedicated trip (a material change).
    const was = LF.modeOf(run), stillOk = LF.modeAvailable(p, was);
    if (!stillOk) p.fulfilment = was;
    try {
      await api.saveRun(p, organiserPin);
      if (!stillOk) { await api.setFulfilment(run.id, 'dedicated', organiserPin); toast('Saved. The selected option was removed, so the run uses a dedicated trip again.'); }
      else toast('Trip costs saved.');
      await reload();
    } catch (x) { block('costBlock', [x.message]); }
  }
  function labelOf(f) { return { oneWayKm: 'one-way', costPerKm: 'per km', otherFixed: 'other fixed', handling: 'handling', safetyPct: 'safety', noShowPct: 'no-show', courierPerOrder: 'courier', detourKm: 'detour', journeyExtra: 'journey', journeyCapacity: 'capacity' }[f]; }
  function renderPacking(run) {
    const dem = LF.packingList(resOf(run.id), db.products), prep = LF.packingList(resOf(run.id), db.products, { onlyReconfirmed: true });
    const ids = Object.keys(dem);
    $('packing').innerHTML = ids.length ? `<p class="fine">Prepare only the “reconfirmed” quantities. “Submitted” is demand that has not been reconfirmed yet.</p>` + ids.map(pid => `<p><b>${esc(producerName(pid))}</b></p><table><tr><th>Product</th><th class="n">Submitted + reconfirmed</th><th class="n">Reconfirmed (prepare)</th></tr>${Object.entries(dem[pid]).map(([id, q]) => `<tr><td>${esc(prodOf(id).name)}</td><td class="n">${q}</td><td class="n">${(prep[pid] || {})[id] || 0}</td></tr>`).join('')}</table>`).join('') : '<p class="muted">No active reservations.</p>';
  }
  function packCsv() {
    const run = curRun(); if (!run || locked()) return;
    const dem = LF.packingList(resOf(run.id), db.products), prep = LF.packingList(resOf(run.id), db.products, { onlyReconfirmed: true });
    const rows = [['run', 'date', 'pickup', 'producer', 'product', 'submitted_plus_reconfirmed', 'reconfirmed_to_prepare']];
    Object.entries(dem).forEach(([pid, items]) => Object.entries(items).forEach(([id, q]) => rows.push([run.city, run.date, run.pickup, producerName(pid), prodOf(id).name, q, (prep[pid] || {})[id] || 0])));
    download(`liwa365-packing-${run.id}.csv`, LF.toCSV(rows), 'text/csv');
  }
  function renderHarvest() {
    const conv = Number($('conv').value);
    if (!(conv >= 0 && conv <= 100)) { $('harvest').innerHTML = '<p class="block">Enter a percentage from 0 to 100.</p>'; return; }
    const rows = LF.harvestPlan(db.pledges, db.products, conv);
    const interestBoxes = rows.reduce((t, r) => t + r.boxes, 0), estBoxes = rows.reduce((t, r) => t + r.estBoxes, 0);
    const reconf = db.reservations.filter(r => r.status === 'reconfirmed').length;
    const appr = db.runs.filter(r => ['approved', 'scheduled'].includes(r.status)).length, done = db.runs.filter(r => r.status === 'completed').length;
    const ladder = `<table><tr><td>1. Non-binding interest (summer pledges)</td><td class="n">${interestBoxes} boxes</td></tr><tr><td>2. Planning estimate at ${conv}% conversion (assumption)</td><td class="n">${estBoxes} boxes</td></tr>
      <tr><td>3. Reconfirmed orders (all runs)</td><td class="n">${reconf}</td></tr><tr><td>4. Approved or scheduled runs</td><td class="n">${appr}</td></tr><tr><td>5. Completed runs</td><td class="n">${done}</td></tr></table>
      <p class="fine">Only step 5 is real activity, and payment happens outside the app, so completed sales are not recorded here. Interest and estimates are not revenue.</p>`;
    if (!rows.length) { $('harvest').innerHTML = ladder + '<p class="muted">No harvest interest yet.</p>'; return; }
    const tmpl = db.runs[0] || { oneWayKm: 230, costPerKm: 0.6, otherFixed: 100, handling: 2, safetyPct: 10 };
    const cities = [...new Set(rows.map(r => r.city))];
    $('harvest').innerHTML = ladder + `<div class="tscroll"><table><tr><th>City</th><th>Product</th><th class="n">Interest</th><th class="n">Planning estimate</th><th class="n">Value at today's estimated price</th></tr>
      ${rows.map(r => `<tr><td>${esc(r.city)}</td><td>${esc(r.product)}</td><td class="n">${r.boxes} box${r.boxes === 1 ? '' : 'es'} (${r.pledges})</td><td class="n">${r.estBoxes}</td><td class="n">${aed(r.estValue)}</td></tr>`).join('')}</table></div>
      <p><b>Possible summer runs</b> (at ${conv}% conversion, approximate distances):</p><ul>${cities.map(c => {
        const o = LF.cityOpportunity(rows, c, Object.assign({}, tmpl, { oneWayKm: LF.CITY_KM[c] || tmpl.oneWayKm, producerTravelling: false, fulfilment: 'dedicated' }));
        return locked() ? `<li>${esc(c)}: unlock the producer view to compare with trip costs.</li>` : `<li>${esc(c)}: about ${o.estOrders} orders, estimated contribution ${aed(o.estContribution)} vs trip target ${aed(o.target)} → ${o.possible ? '<b>a run may be possible; reconfirm demand in June</b>' : 'not enough interest yet'}</li>`;
      }).join('')}</ul><p class="fine">December interest does not become July revenue automatically. Harvest size, product availability, prices, food-safety packaging, no-shows, courier options and trips the producer already plans all change the picture. Reconfirm in June before planning any run.</p>`;
  }

  /* ----- QR cards: Festival-to-Forever ----- */
  function profileUrl(pid, src) { return location.origin + location.pathname + (src ? '?src=' + src : '') + '#producer=' + encodeURIComponent(pid); }
  function qrSvg(text, size) {
    if (typeof qrcode !== 'function') return '<p class="block">QR library missing.</p>';
    const q = qrcode(0, 'M'); q.addData(text); q.make();
    const n = q.getModuleCount(), m = 4, d = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d.push(`M${c + m} ${r + m}h1v1h-1z`);
    return `<svg class="qr" viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" width="${size}" height="${size}" role="img" aria-label="QR code to the product page" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d.join('')}" fill="#242D26"/></svg>`;
  }
  // Festival QR cards: one card per PRODUCT, so a scan lands on the exact item the visitor tasted.
  function qrCardHtml(pd) {
    const pr = db.producers.find(x => x.id === pd.producerId) || { name: producerName(pd.producerId), place: '' };
    const url = productUrl(pd.id, 'qr');
    return `<div class="qrcard" id="qr-${esc(pd.id)}"><div class="qr-top">${Art.logo()}<span>Liwa365</span></div>
      <p class="qr-name">${esc(pd.name)}</p><p class="qr-place">${esc(pr.name)}${pr.place ? ' · ' + esc(pr.place) : ''}</p>
      <h4>Tasted it here? Get it again in your city.</h4><p class="qr-tag">Scan to reserve for pickup in your city. Nothing to pay now.</p>
      ${qrSvg(url, 168)}<p class="qr-url">${esc(url.replace(/^https?:\/\//, ''))}</p>${mode === 'demo' ? '<p class="qr-demo">DEMO · fictional product</p>' : ''}</div>`;
  }

  /* ---------------- v1.0 organiser: honest numbers and reservations CSV ---------------- */
  /** Counts straight from the loaded data. Nothing is estimated or rounded up. */
  function pilotNumbers() {
    const res = db.reservations || [], pl = db.pledges || [];
    const items = res.filter(r => r.status !== 'cancelled').reduce((t, r) => t + Object.values(r.items || {}).reduce((a, q) => a + q, 0), 0);
    const itemsKnown = !locked();
    const visits = db.visits || [];
    const v = src => visits.filter(x => x.source === src).reduce((t, x) => t + (Number(x.n) || 0), 0);
    return {
      reservations: res.length, active: res.filter(r => r.status === 'submitted' || r.status === 'reconfirmed').length,
      reconfirmed: res.filter(r => r.status === 'reconfirmed').length, cancelled: res.filter(r => r.status === 'cancelled').length,
      items: itemsKnown ? items : null,
      harvest: pl.filter(p => p.kind !== 'wish' && p.status === 'interest').length, wishes: pl.filter(p => p.kind === 'wish' && p.status === 'interest').length,
      qr: api.shared && db.private ? v('qr') : null, links: api.shared && db.private ? v('link') : null,
      runs: db.runs.length, producers: db.producers.length
    };
  }
  function renderNumbers() {
    const el = $('pilotNumbers'); if (!el) return;
    const n = pilotNumbers(), cell = (k, v, note) => `<div><b>${v == null ? '–' : v}</b><span>${esc(k)}</span>${note ? `<small>${esc(note)}</small>` : ''}</div>`;
    const where = mode === 'demo' ? 'Demo: fictional sample data, plus anything added on this device. Do not quote these as real numbers.'
      : api.shared ? 'Pilot: live counts from the shared database, at the moment this page loaded.' : 'Pilot on this device only (no shared database set up).';
    el.innerHTML = `<p class="fine numbers-src ${mode}">${esc(where)}</p>
      <div class="numbers">${cell('reservations made', n.reservations)}${cell('active now', n.active)}${cell('reconfirmed', n.reconfirmed)}${cell('cancelled', n.cancelled)}
      ${cell('items in active reservations', n.items, n.items == null ? 'unlock to see' : '')}${cell('harvest interests', n.harvest)}${cell('city wishes', n.wishes)}
      ${cell('QR scans', n.qr, n.qr == null ? (api.shared ? 'unlock to see' : 'counted only in the shared pilot') : 'one per phone per visit')}${cell('link visits', n.links, n.links == null ? '' : 'product and profile links')}
      ${cell('runs', n.runs)}${cell('producers', n.producers)}</div>
      <div class="row"><button type="button" class="btn ghost small" id="btnResCsv">Download reservations (CSV)</button><button type="button" class="btn ghost small" id="btnNumCsv">Download these numbers (CSV)</button></div>
      <p class="fine">The reservations file has no names or phone numbers, because Liwa365 never collects them. ${locked() ? 'Items and amounts are only included after the organiser PIN is checked.' : ''}</p>`;
    $('btnResCsv').addEventListener('click', resCsv); $('btnNumCsv').addEventListener('click', () => {
      const x = pilotNumbers(), stamp = new Date().toISOString();
      download(`liwa365-${mode}-numbers.csv`, LF.toCSV([['measure', 'value', 'mode', 'counted_at']].concat(Object.entries(x).map(([k, v]) => [k, v == null ? 'not available' : v, mode, stamp]))), 'text/csv');
    });
  }
  function resCsv() {
    const rows = [['reference', 'run', 'city', 'run_date', 'reservation_status', 'run_status', 'created_at', 'items', 'total_aed_on_pickup']];
    for (const r of db.reservations || []) {
      const run = db.runs.find(x => x.id === r.runId) || {}, its = r.items || {}, known = Object.keys(its).length > 0;
      const total = known ? Object.entries(its).reduce((t, [id, q]) => t + q * ((prodOf(id) || {}).price || 0), 0) : null;
      rows.push([LJ.refOf(r.id), r.runId, run.city || '', run.date || '', r.status, run.status || '', r.createdAt || '',
        known ? Object.entries(its).map(([id, q]) => `${q} x ${(prodOf(id) || {}).name || id}`).join('; ') : (locked() ? 'locked' : ''), total == null ? '' : Math.round(total * 100) / 100]);
    }
    download(`liwa365-${mode}-reservations.csv`, LF.toCSV(rows), 'text/csv');
  }
  /* ---------------- v1.0 printable A6 stall card (Arabic + English) ---------------- */
  function a6CardDoc(pd) {
    const pr = db.producers.find(x => x.id === pd.producerId) || { name: producerName(pd.producerId), place: '' };
    const url = productUrl(pd.id, 'qr'), base = location.origin + location.pathname.replace(/[^/]*$/, '');
    const pack = packSize(pd).replace(/<[^>]+>/g, '');
    return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Liwa365 card · ${esc(pd.name)}</title><style>
@font-face{font-family:Manrope;src:url(${base}fonts/manrope-latin-wght-normal.woff2) format('woff2');font-weight:200 800}
@font-face{font-family:Playfair;src:url(${base}fonts/playfair-display-latin-600-normal.woff2) format('woff2');font-weight:600}
@page{size:105mm 148mm;margin:0}html,body{margin:0;padding:0;background:#fff}
.card{box-sizing:border-box;width:105mm;height:148mm;padding:7mm 7mm 5mm;border:2.2mm solid #C5A059;background:#F8F3E9;font-family:Manrope,system-ui,sans-serif;color:#242D26;display:flex;flex-direction:column;align-items:center;text-align:center}
.top{display:flex;align-items:center;gap:2mm;font-weight:800;color:#214E3B;font-size:11pt}.top svg{width:8mm;height:8mm}
.name{font-family:Playfair,Georgia,serif;font-weight:600;font-size:16pt;line-height:1.1;margin:2.5mm 0 1mm;color:#214E3B}
.maker{font-size:8.5pt;color:#555D52;margin:0}.facts{font-size:9pt;font-weight:800;margin:1mm 0 0}
.ar{font-family:"Noto Naskh Arabic","Geeza Pro","Segoe UI",Tahoma,sans-serif;direction:rtl}
.h-ar{font-size:14pt;font-weight:700;color:#214E3B;margin:3mm 0 0}.h-en{font-family:Playfair,Georgia,serif;font-style:italic;font-size:11pt;color:#214E3B;margin:.5mm 0 2mm}
.qr{width:52mm;height:52mm;display:block}.qr svg{width:52mm;height:52mm;display:block}
.s-ar{font-size:10pt;margin:2mm 0 0}.s-en{font-size:8.5pt;margin:.5mm 0 0}
.url{font-size:6pt;color:#555D52;margin-top:auto;word-break:break-all}.demo{font-size:8pt;font-weight:800;color:#5B4A8A;margin:1mm 0 0}
</style></head><body><div class="card">
<div class="top">${Art.logo()}<span>Liwa365 · <bdi class="ar">ليوا365</bdi></span></div>
<p class="name">${esc(pd.name)}</p><p class="maker">${esc(pr.name)}${pr.place ? ' · ' + esc(pr.place) : ''}</p>
<p class="facts">${esc(pack)} · ${pd.season === 'summer' ? 'est. ' : ''}${aed(pd.price)}</p>
<p class="h-ar ar">تذوقته هنا؟ احصل عليه مجددًا في مدينتك.</p><p class="h-en">Tasted it here? Get it again in your city.</p>
<div class="qr">${qrSvg(url, 200)}</div>
<p class="s-ar ar">امسح الرمز واحجز للاستلام في مدينتك. لا دفع اليوم.</p><p class="s-en">Scan to reserve for pickup in your city. No payment today.</p>
${mode === 'demo' ? '<p class="demo">DEMO · fictional product · تجريبي</p>' : ''}<p class="url">${esc(url.replace(/^https?:\/\//, ''))}</p>
</div></body></html>`;
  }
  function printA6(pd) {
    const w = window.open('', '_blank'); if (!w) { toast('Allow pop-ups to print the card.'); return; }
    w.document.open(); w.document.write(a6CardDoc(pd)); w.document.close();
    w.addEventListener('load', () => setTimeout(() => { try { w.focus(); w.print(); } catch (e) { /* ignore */ } }, 300));
  }
  function renderQrCards() {
    if (!db.products.length) { $('qrCards').innerHTML = '<p class="muted">Add a producer and a product first.</p>'; return; }
    const counts = db.visits || [];
    $('qrCards').innerHTML = `<label class="lbl" for="qrSel">Product</label><select id="qrSel">${db.products.map(p => `<option value="${esc(p.id)}">${esc(p.name)} · ${esc(producerName(p.producerId))}</option>`).join('')}</select>
      <div id="qrPreview"></div><div class="row"><button type="button" class="btn primary small" id="btnQrA6">Print A6 card (Arabic + English)</button><button type="button" class="btn ghost small" id="btnQrPrint">Print card</button><button type="button" class="btn ghost small" id="btnQrSvg">Download card (SVG)</button></div>
      <p class="fine">Each card opens that product's page${mode === 'pilot' ? ' in Pilot mode' : ''}. Scans counted: ${api.shared ? (db.private ? counts.filter(v => v.source === 'qr').reduce((t, v) => t + v.n, 0) + ' QR visits in total (daily totals per producer only, no personal data)' : 'unlock to see totals') : 'only in the shared pilot (this device does not count visits)'}.</p>`;
    const show = () => { const p = prodOf($('qrSel').value); $('qrPreview').innerHTML = p ? qrCardHtml(p) : ''; };
    $('qrSel').addEventListener('change', show); show();
    $('btnQrA6').addEventListener('click', () => { const p = prodOf($('qrSel').value); if (p) printA6(p); });
    $('btnQrPrint').addEventListener('click', () => { document.body.classList.add('printing-qr'); window.print(); setTimeout(() => document.body.classList.remove('printing-qr'), 500); });
    $('btnQrSvg').addEventListener('click', () => {
      const p = prodOf($('qrSel').value); if (!p) return;
      const pr = db.producers.find(x => x.id === p.producerId) || { name: producerName(p.producerId), place: '' };
      const url = productUrl(p.id, 'qr'), qr = qrSvg(url, 200).replace(/<svg class="qr"[^>]*>/, '<g transform="translate(100 300)"><svg viewBox="' + /viewBox="([^"]+)"/.exec(qrSvg(url, 200))[1] + '" width="200" height="200">').replace(/<\/svg>$/, '</svg></g>');
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600"><rect width="400" height="600" fill="#F8F3E9"/><rect x="12" y="12" width="376" height="576" fill="none" stroke="#C5A059" stroke-width="2"/>
        <text x="200" y="60" text-anchor="middle" font-family="Georgia,serif" font-size="22" fill="#214E3B">Liwa365</text>
        <text x="200" y="130" text-anchor="middle" font-family="Georgia,serif" font-size="22" fill="#242D26">${esc(p.name)}</text>
        <text x="200" y="158" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#555D52">${esc(pr.name)}</text>
        <text x="200" y="220" text-anchor="middle" font-family="Georgia,serif" font-size="20" font-style="italic" fill="#214E3B">Tasted it here? Get it again in your city.</text>
        <text x="200" y="252" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#242D26">Scan to reserve for pickup. Nothing to pay now.</text>
        ${qr}<text x="200" y="540" text-anchor="middle" font-family="sans-serif" font-size="10" fill="#555D52">${esc(url.replace(/^https?:\/\//, ''))}</text>${mode === 'demo' ? '<text x="200" y="566" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#5B4A8A">DEMO · fictional product</text>' : ''}</svg>`;
      download(`liwa365-card-${p.id}.svg`, svg, 'image/svg+xml');
    });
  }

  /* ----- Pilot setup: guided onboarding ----- */
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) + '-' + Date.now().toString(36);
  const OB_KEY = () => 'liwa365_' + mode + '_onboarding';
  function obSteps() {
    const has = { producer: db.producers.length > 0, product: db.products.length > 0, costs: db.products.some(p => p.unitCost > 0 || p.unitCost === 0) && db.products.length > 0, run: db.runs.length > 0 };
    const seen = LiwaData.safeStore.get(OB_KEY()) || {};
    return [
      { k: 'profile', t: 'Producer profile', done: has.producer },
      { k: 'product', t: 'First product', done: has.product },
      { k: 'costs', t: 'Costs and availability', done: has.product && !!seen.costs },
      { k: 'demand', t: 'Explore demand', done: !!seen.demand },
      { k: 'run', t: 'Create or join a run', done: has.run }
    ];
  }
  function fieldErr(id, msg) { const el = $(id); if (!el) return; el.setAttribute('aria-invalid', msg ? 'true' : 'false'); let e = $(id + '-err'); if (!e) { e = document.createElement('p'); e.className = 'ferr'; e.id = id + '-err'; el.insertAdjacentElement('afterend', e); el.setAttribute('aria-describedby', e.id); } e.textContent = msg || ''; }
  function renderSetup() {
    if (mode === 'demo') { $('setup').innerHTML = '<p class="muted">Demo data is fictional and fixed. You can reset it to the original state.</p><button type="button" class="btn ghost small" id="btnResetDemo">Reset demo data</button>'; $('btnResetDemo').addEventListener('click', async () => { await api.reset(); mine.clear(); await reload(); toast('Demo data reset.'); }); return; }
    if (api.shared && !db.private) { $('setup').innerHTML = '<p class="muted">Shared pilot: unlock with the organiser PIN (Overview tab) to add producers, products and runs. Only add real details with the producer\'s permission.</p>'; return; }
    const steps = obSteps(), done = steps.filter(s => s.done).length;
    const draft = LiwaData.safeStore.get(OB_KEY() + '_draft') || {};
    const v = k => esc(draft[k] || '');
    $('setup').innerHTML = `<p class="muted">${api.shared ? 'Shared pilot (unlocked).' : 'Pilot on this device only. To share across phones, set up Supabase (docs/supabase-setup.md).'} Add only real details, with the producer's permission. Unfinished entries are kept on this device so you can resume.</p>
      <div class="ob-progress" role="progressbar" aria-valuemin="0" aria-valuemax="5" aria-valuenow="${done}" aria-label="Setup progress"><i style="width:${done * 20}%"></i></div>
      <ol class="ob-steps">${steps.map((s, i) => `<li class="${s.done ? 'done' : ''}"><span>${i + 1}</span>${esc(s.t)}</li>`).join('')}</ol>
      <details class="edit" ${!steps[0].done ? 'open' : ''}><summary>1. ${steps[0].done ? 'Add another producer' : 'Producer profile'}</summary>
        <label class="lbl" for="sp-name">Producer or business name</label><input id="sp-name" maxlength="80" value="${v('sp-name')}">
        <label class="lbl" for="sp-place">Place (e.g. Liwa, Mezaira'a)</label><input id="sp-place" maxlength="80" value="${v('sp-place')}">
        <label class="lbl" for="sp-cat">Main category</label><select id="sp-cat">${Object.entries(LF.CATEGORIES).map(([k, l]) => `<option value="${k}" ${draft['sp-cat'] === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
        <label class="lbl" for="sp-story">Their story, in their own words (optional)</label><textarea id="sp-story" maxlength="600" rows="3">${v('sp-story')}</textarea>
        <label class="lbl" for="sp-seasons">Seasons (optional, e.g. "Rutab in July")</label><input id="sp-seasons" maxlength="120" value="${v('sp-seasons')}">
        <button type="button" class="btn ghost small" id="sp-save">Save producer</button></details>
      <details class="edit" ${steps[0].done && !steps[1].done ? 'open' : ''}><summary>2–3. Add a product with its costs</summary>
        <label class="lbl" for="sq-prod">Producer</label><select id="sq-prod">${db.producers.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select>
        <label class="lbl" for="sq-name">Product name and size (e.g. "Khalas dates, 1 kg")</label><input id="sq-name" maxlength="80" value="${v('sq-name')}">
        <div class="grid2"><label>Price to customers (AED)<input id="sq-price" type="number" step="0.5" value="${v('sq-price')}"></label><label>Production cost per item (AED)<input id="sq-cost" type="number" step="0.5" value="${v('sq-cost')}"></label><label>Packaging per item (AED)<input id="sq-pack" type="number" step="0.5" value="${v('sq-pack')}"></label>
        <label>Packed weight (g, optional)<input id="sq-weight" type="number" step="10" value="${v('sq-weight')}"></label>
        <label>Available<select id="sq-season"><option value="now">Now</option><option value="summer">Summer harvest</option></select></label></div>
        <p class="fine">Costs stay private to producers and the organiser. Visitors only see the price.</p>
        <button type="button" class="btn ghost small" id="sq-save">Save product</button></details>
      <details class="edit" ${steps[1].done && !steps[3].done ? 'open' : ''}><summary>4. Explore demand</summary>
        <p class="muted">See what visitors asked Liwa to bring and which cities look promising on the Intelligence tab.</p><button type="button" class="btn ghost small" id="ob-demand">Open Intelligence</button></details>
      <details class="edit" ${steps[1].done && !steps[4].done ? 'open' : ''}><summary>5. Create or join a run</summary><div class="grid2"><label>City<select id="sr-city">${LF.CITIES.map(c => `<option>${esc(c)}</option>`).join('')}</select></label>
        <label>Date<input id="sr-date" type="date" value="${v('sr-date')}"></label><label>Time<input id="sr-time" type="time" value="17:00"></label><label>One-way km<input id="sr-km" type="number" value="230"></label></div>
        <label class="lbl" for="sr-pickup">Pickup point</label><input id="sr-pickup" maxlength="120" value="${v('sr-pickup')}">
        <p class="fine">To join a run another producer already has, add your products and tell the organiser; the box lets visitors mix producers on the same run.</p>
        <button type="button" class="btn ghost small" id="sr-save">Add run</button></details>
      <div class="block" id="setupBlock" role="alert"></div>
      ${api.shared ? '' : '<button type="button" class="btn ghost small" id="btnResetPilot">Delete all pilot data on this device</button>'}`;
    // save-and-resume: keep unfinished typing on this device
    $('setup').oninput = e => { if (!e.target.id || /^s[pqr]-/.test(e.target.id) === false) return; const d = LiwaData.safeStore.get(OB_KEY() + '_draft') || {}; d[e.target.id] = e.target.value; LiwaData.safeStore.set(OB_KEY() + '_draft', d); };
    const clearDraft = prefix => { const d = LiwaData.safeStore.get(OB_KEY() + '_draft') || {}; Object.keys(d).forEach(k => { if (k.startsWith(prefix)) delete d[k]; }); LiwaData.safeStore.set(OB_KEY() + '_draft', d); };
    const mark = k => { const s = LiwaData.safeStore.get(OB_KEY()) || {}; s[k] = true; LiwaData.safeStore.set(OB_KEY(), s); };
    $('sp-save').addEventListener('click', async () => {
      const n = $('sp-name').value.trim(); fieldErr('sp-name', n ? '' : 'Enter the producer\'s name.'); if (!n) return;
      try { await api.saveProducer({ id: slug(n), name: n, place: $('sp-place').value.trim(), category: $('sp-cat').value, story: $('sp-story').value.trim() || null, seasons: $('sp-seasons').value.trim() || null }, organiserPin); clearDraft('sp-'); block('setupBlock', null); toast('Producer saved.'); await reload(); }
      catch (x) { block('setupBlock', [x.message]); }
    });
    $('sq-save').addEventListener('click', async () => {
      const w = $('sq-weight').value.trim();
      const p = { id: slug($('sq-name').value || 'product'), producerId: $('sq-prod').value, name: $('sq-name').value.trim(), price: Number($('sq-price').value), unitCost: Number($('sq-cost').value), packaging: Number($('sq-pack').value || 0), season: $('sq-season').value, weightG: w === '' ? null : Number(w) };
      p.category = LF.categoryOf(p);
      const e = LF.validateProduct(p);
      fieldErr('sq-name', p.name ? '' : 'Enter a product name.');
      fieldErr('sq-price', e.find(x => /price/i.test(x)) || '');
      fieldErr('sq-cost', e.find(x => /cost/i.test(x) && !/packag/i.test(x)) || '');
      fieldErr('sq-pack', e.find(x => /packag/i.test(x)) || '');
      fieldErr('sq-weight', e.find(x => /weight/i.test(x)) || '');
      if (!p.producerId) e.push('Add a producer first.'); if (e.length) return block('setupBlock', e);
      try { await api.saveProduct(p, organiserPin); mark('costs'); clearDraft('sq-'); block('setupBlock', null); toast('Product saved.'); await reload(); }
      catch (x) { block('setupBlock', [x.message]); }
    });
    $('ob-demand').addEventListener('click', () => { mark('demand'); renderSetup(); showPTab('intel'); });
    $('sr-save').addEventListener('click', async () => {
      const run = { id: slug($('sr-city').value), city: $('sr-city').value, pickup: $('sr-pickup').value.trim(), date: $('sr-date').value, time: $('sr-time').value || '17:00', oneWayKm: Number($('sr-km').value), costPerKm: 0.6, otherFixed: 100, handling: 2, safetyPct: 10, noShowPct: 10, producerTravelling: false, detourKm: 0, courierPerOrder: null, status: 'collecting' };
      const e = LF.validateRun(run);
      fieldErr('sr-pickup', run.pickup ? '' : 'Enter a pickup point.'); fieldErr('sr-date', /^\d{4}-\d{2}-\d{2}$/.test(run.date) ? '' : 'Choose a date.');
      if (!run.pickup) e.push('Pickup point is required.'); if (!/^\d{4}-\d{2}-\d{2}$/.test(run.date)) e.push('Choose a date.');
      if (e.length) return block('setupBlock', e);
      try { await api.saveRun(run, organiserPin); clearDraft('sr-'); block('setupBlock', null); toast('Run added. Check its costs on the Finance tab.'); await reload(); }
      catch (x) { block('setupBlock', [x.message]); }
    });
    if ($('btnResetPilot')) $('btnResetPilot').addEventListener('click', async e => { const b = e.target; if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Tap again to delete all pilot data on this device'; return; } await api.reset(); mine.clear(); LiwaData.safeStore.del(OB_KEY()); LiwaData.safeStore.del(OB_KEY() + '_draft'); await reload(); toast('Pilot data on this device deleted.'); });
  }

  function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }

  /* ---------------- events ---------------- */
  function bind() {
    document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
    document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go)));
    $('btnTour').addEventListener('click', () => tourGo(0, true));
    $('btnLookup').addEventListener('click', lookup);
    $('refInput').addEventListener('keydown', e => { if (e.key === 'Enter') lookup(); });
    $('runBack').addEventListener('click', closeRun);
    $('btnReserve').addEventListener('click', reserve);
    $('btnPledge').addEventListener('click', pledge);
    $('btnCapsuleOnly').addEventListener('click', capsuleOnly);
    $('btnWish').addEventListener('click', wish);
    $('wCity').addEventListener('change', () => { wishCity = $('wCity').value; renderWish(); });
    $('sealClose').addEventListener('click', closeSeal); $('sealSkip').addEventListener('click', () => { $('sealOv').classList.add('still'); placeRoutes(); clearTimeout(sealTimer); closeSeal(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('sealOv').hidden) closeSeal(); if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.opalm')) { e.preventDefault(); openProducer(e.target.dataset.producer); } });
    $('pRun').addEventListener('change', renderProducer);
    $('btnSaveCosts').addEventListener('click', saveCosts);
    $('btnPackCsv').addEventListener('click', packCsv);
    $('conv').addEventListener('input', renderHarvest);
    $('fairShare').addEventListener('change', e => { const id = e.target.dataset.manual; if (!id) return; manualShares[id] = e.target.value === '' ? null : Number(e.target.value); const r = curRun(); if (r) { renderFairShare(r); const el = $('ms-' + id); if (el) el.focus(); } });
    document.querySelector('.ptabs').addEventListener('keydown', e => { const i = PTABS.indexOf(ptab); if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = PTABS[(i + (e.key === 'ArrowRight' ? 1 : PTABS.length - 1)) % PTABS.length]; showPTab(n); $('pt-' + n).focus(); e.preventDefault(); } });
    document.addEventListener('toggle', e => { const d = e.target; if (d && d.matches && d.matches('details.missing-piece')) mpOpen[d.dataset.mpkey] = d.open; if (d && d.matches && d.matches('details.contrib')) cOpen[d.dataset.cid] = d.open; }, true);
    document.addEventListener('click', e => {
      const t = e.target.closest('[data-cview],[data-jwithdraw],[data-tcpeek],[data-tcics],[data-tcdel],[data-mpadd],[data-mppreview],[data-mpkeep],[data-postcard],[data-pcsave],[data-cal-check],[data-cal-pickup],[data-run],[data-add],[data-cancel],[data-cancel-yes],[data-cancel-no],[data-reconfirm],[data-withdraw],[data-sub],[data-share],[data-stage],[data-ptab],[data-recact],[data-switch],[data-share-method],[data-producer],[data-copy],[data-save-producer],[data-city],[data-wcat],[data-gores],[data-product],[data-copyref],[data-copykeep],[data-tmadd],[data-tmno],[data-keepview],[data-remind-ics],[data-remind-wa]'); if (!t) return;
      if (t.dataset.calCheck) return calCheck(t.dataset.calCheck);
      if (t.dataset.calPickup) return calPickup(t.dataset.calPickup);
      if (t.dataset.remindIcs !== undefined) return remind('ics', t.dataset.remindIcs);
      if (t.dataset.remindWa !== undefined) return remind('wa', t.dataset.remindWa);
      if (t.dataset.copyref) return copyText(t.dataset.copyref, 'Reference copied.');
      if (t.dataset.copykeep) { const f = $(t.dataset.copykeep); return f && copyText(f.value, 'Private link copied. Paste it in Safari or Chrome.', t.dataset.copykeep); }
      if (t.dataset.tmadd) return tmAdd(t.dataset.tmadd, t.dataset.tmprod, t);
      if (t.dataset.tmno) { tmDismissed[t.dataset.tmno] = true; refreshReceipts(); return; }
      if (t.dataset.keepview) { const r = db.reservations.find(x => x.id === t.dataset.keepview); if (r && !mine.all().some(x => x.id === r.id)) mine.add({ type: 'reservation', id: r.id, runId: r.runId, items: Object.assign({}, r.items || {}), createdAt: r.createdAt || new Date().toISOString(), viewOnly: true }); $('lookupOut').innerHTML = ''; renderMine(); toast('Added to My Box (view only).'); return; }
      if (t.dataset.product) return openProduct(t.dataset.product);
      if (t.dataset.producer) return openProducer(t.dataset.producer);
      if (t.dataset.copy) return copyLink(t.dataset.copy);
      if (t.dataset.saveProducer) { const on = mine.toggleSaved(t.dataset.saveProducer); toast(on ? 'Saved on this phone.' : 'Removed from saved producers.'); renderProfile(t.dataset.saveProducer); renderHarvestJourney(); return; }
      if (t.dataset.city) { LiwaData.safeStore.set(CITY_KEY, t.dataset.city); wishCity = null; renderCityPick(); renderLove(); placeRoutes(); return; }
      if (t.dataset.wcat) { wishCat = wishCat === t.dataset.wcat ? null : t.dataset.wcat; $('wCats').classList.remove('invalid'); renderWish(); return; }
      if (t.dataset.postcard) { showPostcard(t.dataset.postcard); return; }
      if (t.dataset.jwithdraw) { withdrawJourney(t); return; }
      if (t.dataset.mpadd) { mpAdd(t.dataset.mpadd, +t.dataset.mpi, t); return; }
      if (t.dataset.mppreview) { mpPreview(t.dataset.mppreview, +t.dataset.mpi, t); return; }
      if (t.dataset.mpkeep) { mpKept[t.dataset.mpkeep] = true; const d = t.closest('.missing-piece'); if (d) d.outerHTML = '<p class="fine mp-kept" role="status">Kept as it is. Nothing was added.</p>'; return; }
      if (t.dataset.pcsave != null) { const w = $('pcWrap'); if (w && w._svg) window.LiwaPostcard.save(w._svg); return; }
      if (t.dataset.gores) { $('btnReserve').scrollIntoView({ block: 'center' }); $('btnReserve').focus(); return; }
      if (t.dataset.wcity) wishCity = t.dataset.wcity;
      if (t.dataset.wcatSet !== undefined && LF.CATEGORIES[t.dataset.wcatSet]) wishCat = t.dataset.wcatSet;
      if (t.dataset.ptab) { showPTab(t.dataset.ptab, t.dataset.focus); if (t.dataset.focus === 'btnSaveCosts') document.querySelector('#pp-finance details.edit').open = true; return; }
      if (t.dataset.recact) return doRecAction(+t.dataset.recact);
      if (t.dataset.switch) return switchFulfilment(t.dataset.switch, t);
      if (t.dataset.shareMethod) { shareMethod = t.dataset.shareMethod; const r = curRun(); if (r && !locked()) renderFairShare(r); return; }
      if (t.dataset.sub) { if (t.dataset.sub === 'runs' && openRunId) closeRun(); sub(t.dataset.sub); window.scrollTo(0, 0); }
      if (t.dataset.share) shareRun(t.dataset.share);
      if (t.dataset.stage) { previewStage = +t.dataset.stage; renderHarvestJourney(); }
      if (t.dataset.cview) { cView[t.dataset.cview] = t.dataset.v; cOpen[t.dataset.cview] = true; renderMine(); placeRoutes(); const nb = document.querySelector(`[data-cview="${t.dataset.cview}"][data-v="${t.dataset.v}"]`); if (nb) nb.focus(); return; }
      if (t.dataset.tcpeek) { tcPeek[t.dataset.tcpeek] = true; renderCapsules(); return; }
      if (t.dataset.tcics) { capsuleIcs(t.dataset.tcics); return; }
      if (t.dataset.tcdel) { capsuleDel(t); return; }
      if (t.dataset.run) openRun(t.dataset.run, t.dataset.withProduct ? { [t.dataset.withProduct]: +t.dataset.withQty || 1 } : undefined);
      if (t.dataset.add) { const [id, d] = t.dataset.add.split(':'); const row = $('row_' + id); lastAdd = { id, d: +d, el: row && row.querySelector('.pa-hero, .pa') }; addToCart(id, +d); }
      if (t.dataset.cancel) { confirmCancel = t.dataset.cancel; renderMine(); const k = document.querySelector(`[data-cancel-no="${CSS.escape(confirmCancel)}"]`); if (k) k.focus(); }
      if (t.dataset.cancelNo) { const id = t.dataset.cancelNo; confirmCancel = null; mOpen[id] = true; renderMine(); const c = document.querySelector(`[data-cancel="${CSS.escape(id)}"]`); if (c) c.focus(); }
      if (t.dataset.cancelYes) { confirmCancel = null; act('cancel', t.dataset.cancelYes); }
      if (t.dataset.reconfirm) act('reconfirm', t.dataset.reconfirm);
      if (t.dataset.withdraw) act('withdraw', t.dataset.withdraw);
    });
  }
  if (window.LiwaLang) window.LiwaLang.on(() => { if (curPanel === 'product' && !busy) renderProduct();
    // v1.1: the drawings paint a few words (Liwa, the gate sign, the box) in the site language, so redraw them
    if (!busy) { renderDiscover(); renderRuns(); if (openRunId) renderRunDetail(); if (receiptId && !$('resDone').hidden) renderReceipt(); placeRoutes(); } }); // links on the product page carry the current language
  /* ---------------- v1.3 "Take a 60-second tour" (Demo only) ----------------
     Six steps that drive the real screens. It never runs in Pilot, never pays or sends anything, and its only change is
     the one demo reservation the visitor asks for in step 2. "Restart demonstration" asks twice before it erases. */
  let tourStep = -1, tourBusy = false, tourNote = '';
  const reduceMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tourScroll = el => { if (el) window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - 120), behavior: reduceMotion() ? 'auto' : 'smooth' }); };
  const TOUR_RUN = 'demo-dxb', TOUR_PRODUCT = 'demo-khalas';
  /** v1.3.1: what the demo looks like right now, read from the real data (never from what the tour assumes). */
  function tourState() {
    const run = db.runs.find(r => r.id === TOUR_RUN);
    const mineRes = mine.all().filter(m => m.type === 'reservation' && m.runId === TOUR_RUN)
      .filter(m => { const r = db.reservations.find(x => x.id === m.id); return r && r.status !== 'cancelled'; });
    const pct = run ? LJ.journeyState(run, analyse(run)).pct : 0;
    const own = productDone && productDone.runId === TOUR_RUN && mineRes.some(m => m.id === productDone.id);
    return { run, mineRes, pct, own, product: prodOf(TOUR_PRODUCT) };
  }
  /** Why the six-step story cannot be told on this phone's demo data as it is ('' = it can). */
  function tourProblem() {
    const t = tourState();
    if (!t.run || !t.product) return 'The demo data on this phone is missing the Dubai trip or the Khalas dates.';
    if (t.mineRes.length) return 'This phone already has a reservation on the Dubai trip, so the tour cannot show a new one being made.';
    if (t.pct >= 100) return 'The Dubai trip is already at its estimated target, so the tour cannot show how one more product helps it get there.';
    if (t.run.status !== 'collecting') return 'The Dubai trip is no longer taking reservations in this demo.';
    return '';
  }
  const TOUR = [
    { t: 'Discover a Liwa product', d: () => 'A visitor tasted Khalas dates at the festival and scanned the stall card. This is the same product, from the same family.',
      run() { openProduct(TOUR_PRODUCT); } },
    { t: 'Reserve for pickup in Dubai',
      d: () => (tourState().own ? 'Your Dubai reservation is made. Nothing was paid: you pay the producer at pickup, only if the trip goes ahead.' : 'Choose the Dubai trip and reserve. Nothing is paid today: you pay the producer at pickup, only if the trip goes ahead.'),
      next: () => (tourState().own ? 'Next' : 'Reserve for me'),
      run() { if (productId !== TOUR_PRODUCT) openProduct(TOUR_PRODUCT); const q = () => document.querySelector(`input[name=prodRun][value="${TOUR_RUN}"]`); if (q() && !productDone) q().click(); const r = q(); tourScroll(productDone ? $('prodDone') : (r && (r.closest('label') || r)) || $('btnProdReserve')); },
      /* Reserve through the same code as the button, then check the reservation really exists before moving on. */
      async leave() {
        if (tourState().own) return true;
        const p = prodOf(TOUR_PRODUCT), run = db.runs.find(r => r.id === TOUR_RUN);
        if (!p || !run || productId !== TOUR_PRODUCT) return false;
        productRunId = TOUR_RUN;
        await reserveProduct(p, run);
        return !!tourState().own;
      } },
    { t: 'The Missing Piece',
      d: () => (document.querySelector('#prodDone .missing-piece') ? 'The app checks what this trip still needs and suggests the cheapest real products that would close the gap. Nothing is added unless you tap.'
        : 'With your box the Dubai trip already reaches its estimated target, so there is no missing piece to suggest. The producer still reviews it before anything is confirmed.'),
      run() { const m = document.querySelector('#prodDone .missing-piece'); if (m) m.open = true; tourScroll(m || $('prodDone')); } },
    { t: 'Two families. One journey.',
      d: () => (document.querySelector('#prodDone .tripmaker [data-tmadd]') && tourState().pct < 100 ? 'One more product from another Liwa family can bring the Dubai trip to its estimated target. Keeping only your dates is an equal choice.'
        : 'No second product is suggested here, because the Dubai trip already reaches its estimated target with the boxes it has.'),
      run() { tourScroll(document.querySelector('#prodDone .tripmaker') || $('prodDone')); } },
    { t: 'What the producer sees', d: () => 'Five answers first: reservations, what to prepare, whether the trip is worth it, what holds it back, and the next step. The transport comparison shows the Invisible Passenger: an existing journey costs only its detour.',
      run() { go('producer'); selectRun(TOUR_RUN); showPTab('overview'); tourScroll($('ovGlance')); } },
    { t: 'Come back for the summer harvest', d: () => 'Register interest in summer rutab at no cost, and seal a note in a time capsule that opens on 1 July on this phone.',
      run() { sub('pledge'); const c = $('tcOpt'); if (c) { c.open = true; tourScroll(c); } else window.scrollTo(0, 0); } }
  ];
  const restartBtn = () => '<p class="tour-reset"><button type="button" class="linkbtn" id="tourRestart">Restart demonstration</button></p>';
  function tourHtml() {
    const s = TOUR[tourStep], last = tourStep === TOUR.length - 1, n = TOUR.length;
    const changed = mine.all().length > 0;
    return `<div class="tour-in"><div class="tour-top"><p class="kicker">Step ${tourStep + 1} of ${n}</p>
      <button type="button" class="tour-x" id="tourExit" aria-label="Exit the tour">×</button></div>
      <h2 id="tourTitle" tabindex="-1">${esc(s.t)}</h2><p>${esc(s.d())}</p>
      ${tourNote ? `<p class="tour-warn" role="alert">${esc(tourNote)}</p>` : ''}
      ${tourStep === 4 ? '<p><button type="button" class="linkbtn" id="tourPass">See the Invisible Passenger</button></p>' : ''}
      <div class="tour-nav"><button type="button" class="btn ghost small" id="tourPrev"${tourStep === 0 ? ' disabled' : ''}>Previous</button>
        <button type="button" class="btn primary small" id="tourNext">${last ? 'Finish' : esc(s.next ? s.next() : 'Next')}</button></div>
      ${changed ? restartBtn() : ''}
      <p class="fine">Demo only: fictional producers and numbers. Nothing is paid or sent.</p></div>`;
  }
  /** Shown instead of step 1 when the demo data would make the story untrue. Nothing is erased without two taps. */
  function tourCheckHtml(why) {
    return `<div class="tour-in"><div class="tour-top"><p class="kicker">Before the tour</p>
      <button type="button" class="tour-x" id="tourExit" aria-label="Exit the tour">×</button></div>
      <h2 id="tourTitle" tabindex="-1">This demo already has changes</h2><p>${esc(why)}</p>
      <p>Restart the demonstration to follow the tour from the start. This erases only your demo changes on this phone. Pilot data is never touched.</p>
      <div class="tour-nav"><button type="button" class="btn ghost small" id="tourCancel">Keep my demo and exit</button>
        <button type="button" class="btn primary small" id="tourRestart">Restart demonstration</button></div>
      <p class="fine">Demo only: fictional producers and numbers. Nothing is paid or sent.</p></div>`;
  }
  function bindRestart() {
    if (!$('tourRestart')) return;
    $('tourRestart').addEventListener('click', async e => {
      const b = e.currentTarget; if (tourBusy) return;
      if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Tap again to erase your demo changes on this phone'; return; }
      if (mode !== 'demo') { tourEnd(); return; }
      tourBusy = true;
      try { await api.reset(); mine.clear(); productDone = null; productId = null; productRunId = null; productQty = 1; await reload(); }
      finally { tourBusy = false; }
      toast('Demonstration restarted. The demo data is back to its original state.'); tourStep = -1; tourGo(0, true);
    });
  }
  async function tourGo(i, focus) {
    if (mode !== 'demo' || tourBusy) { if (mode !== 'demo') tourEnd(); return; }
    const box = $('tour');
    if (tourStep < 0 && i === 0) { // starting (or restarting): check the real demo state first
      const why = tourProblem();
      if (why) {
        tourStep = -2; box.hidden = false; document.body.classList.add('touring'); box.innerHTML = tourCheckHtml(why);
        $('tourExit').addEventListener('click', tourEnd); $('tourCancel').addEventListener('click', tourEnd); bindRestart();
        if (focus) { try { $('tourTitle').focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
        return;
      }
    }
    if (tourStep === -2) return;
    tourNote = '';
    if (tourStep >= 0 && i > tourStep && TOUR[tourStep].leave) {
      tourBusy = true; const nb = $('tourNext'); if (nb) nb.disabled = true;
      let ok = false; try { ok = await TOUR[tourStep].leave(); } catch (e) { ok = false; } finally { tourBusy = false; }
      if (!ok) { tourNote = 'The reservation did not go through, so the tour stays on this step. The message on the page says why.'; i = tourStep; }
    }
    if (mode !== 'demo') { tourEnd(); return; }
    tourStep = Math.max(0, Math.min(TOUR.length - 1, i));
    box.hidden = false; document.body.classList.add('touring');
    TOUR[tourStep].run();
    box.innerHTML = tourHtml();
    $('tourExit').addEventListener('click', tourEnd);
    $('tourPrev').addEventListener('click', () => tourGo(tourStep - 1, true));
    $('tourNext').addEventListener('click', () => (tourStep === TOUR.length - 1 ? tourEnd() : tourGo(tourStep + 1, true)));
    if ($('tourPass')) $('tourPass').addEventListener('click', () => showPTab('intel', 'passenger'));
    bindRestart();
    if (focus) { try { $('tourTitle').focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }
  function tourEnd() {
    const box = $('tour'); if (box) { box.hidden = true; box.innerHTML = ''; }
    document.body.classList.remove('touring'); tourStep = -1; tourNote = '';
    const b = $('btnTour'); if (b && !$('v-visitor').hidden) { try { b.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && tourStep !== -1) tourEnd(); });
  document.addEventListener('toggle', e => { const d = e.target; if (d && d.classList && d.classList.contains('more-acts')) mOpen[d.dataset.mid] = d.open; }, true);

  window.__lw = { tour: i => tourGo(i || 0, true), tourProblem: () => tourProblem(), tourEnd: () => tourEnd(), get tourStep() { return tourStep; }, a6CardDoc: id => a6CardDoc(prodOf(id)), pilotNumbers: () => pilotNumbers(), sub, openRun, openProducer, openProduct, productUrl, get mine() { return mine; }, get db() { return db; }, get mode() { return mode; }, get api() { return api; }, setMode, reload, analyse: id => analyse(db.runs.find(r => r.id === id)), journey: id => { const r = db.runs.find(x => x.id === id); return LJ.journeyState(r, analyse(r)); }, get cart() { return cart; } };
  document.body.insertAdjacentHTML('afterbegin', Art.SYMBOLS);
  $('logoSlot').innerHTML = Art.logo(); $('heroArt').innerHTML = window.LiwaScene ? window.LiwaScene.hero() : Art.hero();
  bind(); go('visitor'); sub('discover');
  setMode(mode).then(async () => { // shared invite link: #run=<id>
    if (location.hash === '#privacy') go('privacy');
    if (location.hash === '#tour' && mode === 'demo') tourGo(0, true);
    const km = /^#keep=/.test(location.hash) ? LJ.parseKeep(location.hash) : null;
    if (km) { // private link from another browser: add to My Box here, then take the secret out of the address bar
      const res = await claimKeep(km);
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
      sub('mine'); renderMine(); $('mineNote').innerHTML = `<p class="${res === 'missing' ? 'block' : 'ok'}">${esc(keepMessage(res, km.id))}</p>`; window.scrollTo(0, 0);
    }
    const m = /^#run=(.+)$/.exec(location.hash); if (m && db.runs.some(r => r.id === decodeURIComponent(m[1]))) openRun(decodeURIComponent(m[1]));
    const qp = /^#product=(.+)$/.exec(location.hash);
    if (qp) { const id = decodeURIComponent(qp[1]); openProduct(id);
      const src = new URLSearchParams(location.search).get('src'), pr = prodOf(id); // aggregate count per producer only, once per tab session
      if ((src === 'qr' || src === 'link') && pr) { const k = 'liwa365_visit_' + pr.producerId; try { if (!sessionStorage.getItem(k)) { sessionStorage.setItem(k, '1'); api.logVisit(pr.producerId, src); } } catch (e) { /* ignore */ } } }
    const pm = /^#producer=(.+)$/.exec(location.hash);
    if (pm) { const id = decodeURIComponent(pm[1]); openProducer(id);
      const src = new URLSearchParams(location.search).get('src'); // aggregate count only: no personal data, once per tab session
      if ((src === 'qr' || src === 'link') && db.producers.some(p => p.id === id)) { const k = 'liwa365_visit_' + id; try { if (!sessionStorage.getItem(k)) { sessionStorage.setItem(k, '1'); api.logVisit(id, src); } } catch (e) { /* ignore */ } } }
  });
  // v1.0: installable app and offline opening (sw.js, network first). Off with ?sw=off.
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && new URLSearchParams(location.search).get('sw') !== 'off') {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => null));
  }
  // v1.0: say so when the phone loses or regains signal.
  window.addEventListener('offline', () => toast('You are offline. What is on screen stays; changes need internet.'));
  window.addEventListener('online', () => { toast('Back online.'); if (api && api.shared && !busy) reload(); });
  // Shared pilot: refresh demand when the page becomes visible again and every 60 s while open.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && api && api.shared && !busy) reload(); });
  setInterval(() => { if (!document.hidden && api && api.shared && !busy) reload(); }, 60000);
})();
