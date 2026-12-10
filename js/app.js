/* Liwa365 user interface. Money and lifecycle rules: js/finance.js. Storage: js/data.js. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const aed = v => 'AED ' + (Math.round(v * 100) / 100).toLocaleString('en-GB', { maximumFractionDigits: 2 });
  const fmtDay = d => { try { return new Date(d + 'T12:00:00+04:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return d; } };
  const MODE_KEY = 'liwa365_mode';

  let mode = LiwaData.safeStore.get(MODE_KEY) === 'pilot' ? 'pilot' : 'demo';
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

  /* ---------------- mode ---------------- */
  async function setMode(m) {
    mode = m; LiwaData.safeStore.set(MODE_KEY, m);
    api = LiwaData.makeAdapter(m); mine = LiwaData.Mine(m);
    $('m-demo').setAttribute('aria-pressed', m === 'demo'); $('m-pilot').setAttribute('aria-pressed', m === 'pilot');
    const bar = $('modebar'); bar.className = 'modebar ' + m;
    bar.textContent = m === 'demo' ? 'DEMO MODE · fictional producers, prices and orders · not real demand'
      : api.shared ? 'PILOT MODE · real test data · shared database' : 'PILOT MODE · real test data · saved on this device only (shared database not set up)';
    openRunId = null; cart = {}; organiserPin = ''; pledgePendingId = null;
    $('runDetail').hidden = true; $('runList').hidden = false; $('resDone').hidden = true; block('resBlock', null); $('plDone').textContent = '';
    await reload();
  }
  async function reload() {
    try { db = await api.load(); err(null); }
    catch (e) { db = { producers: [], products: [], runs: [], reservations: [], pledges: [] }; err('Could not load data: ' + e.message + (api.shared ? ' Check config.js and your internet connection.' : '')); }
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
    renderRuns(); if (openRunId) renderRunDetail(); renderPledgeForm(); renderPledgeStats(); renderMine();
    if (!$('v-producer').hidden) renderProducer();
  }

  /* ---------------- navigation ---------------- */
  function go(v) {
    ['visitor', 'producer', 'about'].forEach(x => { $('v-' + x).hidden = x !== v; $('n-' + x).setAttribute('aria-current', x === v ? 'page' : 'false'); });
    if (v === 'producer') renderProducer();
    window.scrollTo(0, 0);
  }
  function sub(t) {
    ['runs', 'pledge', 'mine'].forEach(x => { $('p-' + x).hidden = x !== t; $('t-' + x).setAttribute('aria-selected', x === t); });
    if (t === 'mine') renderMine();
  }

  /* ---------------- visitor: runs ---------------- */
  function stageLabel(run, a) {
    if (run.status === 'collecting' && a.breakEven) return 'Estimated break-even reached · awaiting producer review';
    if (run.statusNote && run.status === 'producer_review') return 'Back in producer review';
    return LF.STAGE_TEXT[run.status];
  }
  function renderRuns() {
    const runs = db.runs.filter(r => r.status !== 'cancelled' || resOf(r.id).length);
    if (!runs.length) { $('runList').innerHTML = `<div class="card"><p>No runs yet.</p><p class="muted">${mode === 'pilot' ? 'In pilot mode, a producer or organiser must add real products and a run first (Producer tab → Pilot setup).' : ''}</p></div>`; return; }
    $('runList').innerHTML = runs.map(run => {
      const a = analyse(run);
      return `<button type="button" class="card run" data-run="${esc(run.id)}">
        <div class="top2"><b>Liwa → ${esc(run.city)}</b><span class="pill ${run.status}">${esc(stageLabel(run, a))}</span></div>
        <div class="muted">${fmtDay(run.date)}, ${esc(run.time)} · ${esc(run.pickup)}</div>
        <div class="bar ${a.breakEven ? 'ok' : ''}" aria-hidden="true"><i style="width:${Math.round(a.progress * 100)}%"></i></div>
        <div class="muted">${a.orders} reservation${a.orders === 1 ? '' : 's'} · ${Math.round(a.progress * 100)}% of the trip cost covered${a.breakEven ? '' : a.additionalOrders != null ? ` · about ${a.additionalOrders} more similar order${a.additionalOrders === 1 ? '' : 's'} needed (estimate)` : ''}</div>
        <div class="fine">${run.status === 'scheduled' ? 'Scheduled by the organiser.' : 'Not a confirmed delivery.'}</div>
      </button>`;
    }).join('');
  }
  function openRun(id) {
    openRunId = id; cart = {}; block('resBlock', null);
    const pend = mine.pending().reservation;
    if (pend && pend.runId === id) { cart = Object.assign({}, pend.items); }
    $('runList').hidden = true; $('runDetail').hidden = false; $('resDone').hidden = true; $('btnReserve').disabled = false;
    $('btnReserve').textContent = pend && pend.runId === id ? 'Retry submission (safe, no duplicate)' : 'Submit reservation';
    if (pend && pend.runId === id) block('resBlock', ['Your last submission may not have reached the database. Tap “Retry submission”: it reuses the same reservation code, so nothing is added twice.']);
    renderRunDetail(); window.scrollTo(0, 0);
  }
  function closeRun() { openRunId = null; $('runDetail').hidden = true; $('runList').hidden = false; renderRuns(); }
  function renderRunDetail() {
    const run = db.runs.find(r => r.id === openRunId); if (!run) return closeRun();
    const a = analyse(run), open = ['collecting', 'producer_review'].includes(run.status);
    $('runHead').innerHTML = `<h3>Liwa → ${esc(run.city)}</h3><div class="muted">${fmtDay(run.date)}, ${esc(run.time)} · ${esc(run.pickup)}</div>
      <div class="bar ${a.breakEven ? 'ok' : ''}" aria-hidden="true"><i style="width:${Math.round(a.progress * 100)}%"></i></div>
      <p><span class="pill ${run.status}">${esc(stageLabel(run, a))}</span></p>
      <p class="fine">Submitting is not a purchase. The run only goes ahead after producer approval and your reconfirmation.</p>`;
    const now = db.products.filter(p => p.season === 'now');
    const byProducer = db.producers.filter(pr => now.some(p => p.producerId === pr.id));
    $('prodList').innerHTML = byProducer.map(pr => `<div style="margin-top:8px"><b>${esc(pr.name)}</b> <span class="fine">${esc(pr.place || '')}</span>` +
      now.filter(p => p.producerId === pr.id).map(p => `<div class="item"><div class="nm">${esc(p.name)}<small>${aed(p.price)}</small></div>
        <div class="ctr"><button type="button" data-add="${esc(p.id)}:-1" aria-label="Fewer ${esc(p.name)}">−</button><output id="c_${esc(p.id)}">${cart[p.id] || 0}</output><button type="button" data-add="${esc(p.id)}:1" aria-label="More ${esc(p.name)}">+</button></div></div>`).join('') + '</div>').join('')
      || '<p class="muted">No products on this run yet.</p>';
    renderTotal();
    $('btnReserve').hidden = !open;
    if (!open) block('resBlock', ['This run is no longer taking new reservations.']);
  }
  function renderTotal() { $('total').textContent = aed(Object.entries(cart).reduce((s, [id, q]) => s + q * (prodOf(id) ? prodOf(id).price : 0), 0)); }
  function addToCart(id, d) { const q = Math.max(0, Math.min(LF.LIMITS.qty[1], (cart[id] || 0) + d)); if (q) cart[id] = q; else delete cart[id]; $('c_' + id).textContent = q; renderTotal(); }

  async function reserve() {
    if (busy) return;
    const run = db.runs.find(r => r.id === openRunId);
    const errors = LF.validateItems(cart, db.products.filter(p => p.season === 'now'));
    if (errors.length) return block('resBlock', errors);
    let pend = mine.pending().reservation;
    if (!pend || pend.runId !== run.id) {
      const active = mine.all().find(m => m.type === 'reservation' && m.runId === run.id && (db.reservations.find(r => r.id === m.id) || {}).status !== 'cancelled' && db.reservations.some(r => r.id === m.id));
      if (active) return block('resBlock', [`This phone already has reservation ${active.id.slice(0, 8).toUpperCase()} on this run. To change it, cancel it under “My reservations” first.`]);
      pend = { id: LiwaData.uuid(), tok: LiwaData.token(), runId: run.id, items: Object.assign({}, cart) };
    } else pend.items = Object.assign({}, cart);
    try { mine.setPending('reservation', pend); } catch (e) { return block('resBlock', [e.message]); }
    block('resBlock', null); busy = true; $('btnReserve').disabled = true; $('btnReserve').textContent = 'Submitting…';
    const { id, tok } = pend;
    try {
      const r = await api.createReservation({ id, runId: run.id, items: Object.assign({}, cart), tok });
      if (r === 'exists') toast('Already received. Nothing was added twice.');
      if (!mine.all().some(m => m.id === id)) mine.add({ type: 'reservation', id, tok, runId: run.id, items: Object.assign({}, cart), createdAt: new Date().toISOString(), sharedAt: null });
      mine.setPending('reservation', null);
      await reload();
      const code = id.slice(0, 8).toUpperCase();
      const lines = Object.entries(cart).map(([pid, q]) => `${q} x ${prodOf(pid).name}`).join('\n');
      const msg = `Liwa365 reservation ${code} (not yet confirmed)\nRun: Liwa to ${run.city}, ${fmtDay(run.date)} ${run.time}\nPickup: ${run.pickup}\n${lines}\nTotal on pickup: ${$('total').textContent}`;
      $('resDone').hidden = false;
      $('resDone').innerHTML = `<p><b>Reservation submitted.</b> Code <b>${esc(code)}</b>. Status: <b>submitted, not yet confirmed</b>.</p>
        <p class="muted">Next: the producer reviews the run. If it goes ahead you will be asked to reconfirm in “My reservations”. Nothing is sent to you automatically.</p>
        <a class="btn ghost" id="waShare" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Share reservation via WhatsApp</a>
        <button type="button" class="btn ghost" id="icsBtn">Add tentative calendar entry</button>`;
      $('waShare').addEventListener('click', () => mine.update(id, { sharedAt: new Date().toISOString() }));
      $('icsBtn').addEventListener('click', () => download(`liwa-run-${run.id}-tentative.ics`, LF.ics(run, run.status === 'scheduled'), 'text/calendar'));
      cart = {}; renderRunDetail();
      busy = false; $('btnReserve').disabled = false; $('btnReserve').textContent = 'Submit reservation';
    } catch (e) {
      block('resBlock', [e.message + ' Your reservation code is kept on this phone; tap “Retry submission” when you have signal. It will not be added twice.']);
      busy = false; $('btnReserve').disabled = false; $('btnReserve').textContent = 'Retry submission (safe, no duplicate)';
    }
  }

  /* ---------------- visitor: pledges ---------------- */
  function renderPledgeForm() {
    const summer = db.products.filter(p => p.season === 'summer');
    $('plProduct').innerHTML = summer.map(p => `<option value="${esc(p.id)}">${esc(p.name)} · ${esc(producerName(p.producerId))} · now ${aed(p.price)}</option>`).join('');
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
    if (!productId) return block('plBlock', ['Choose a product.']);
    if (!(qty >= 1 && qty <= 10)) return block('plBlock', ['Choose between 1 and 10 boxes.']);
    const same = mine.all().find(m => m.type === 'pledge' && m.productId === productId && m.city === city && (db.pledges.find(x => x.id === m.id) || {}).status === 'interest');
    let pend = mine.pending().pledge;
    if (same && !(pend && pend.productId === productId && pend.city === city)) return block('plBlock', ['This phone already registered interest for this product and city. Withdraw it under “My reservations” to change the amount.']);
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
      $('plDone').textContent = `Interest registered: ${qty} × ${prodOf(productId).name} for ${city}. This is not an order. You can withdraw it under “My reservations”.`;
    } catch (e) { block('plBlock', [e.message]); }
    busy = false; $('btnPledge').disabled = false;
  }

  /* ---------------- visitor: my items ---------------- */
  function renderMine() {
    const items = mine.all();
    $('mineList').innerHTML = items.length ? items.map(m => {
      if (m.type === 'pledge') {
        const p = db.pledges.find(x => x.id === m.id), st = p ? p.status : 'unknown';
        return `<li><b>Harvest interest</b> · ${m.qty} × ${esc(prodOf(m.productId) ? prodOf(m.productId).name : m.productId)} · ${esc(m.city)}<br><span class="fine">Status: ${st === 'interest' ? 'interest registered (not an order)' : esc(st)}</span>
          ${st === 'interest' ? `<br><button type="button" class="btn ghost small" data-withdraw="${esc(m.id)}">Withdraw</button>` : ''}</li>`;
      }
      const r = db.reservations.find(x => x.id === m.id), run = db.runs.find(x => x.id === m.runId);
      const st = r ? r.status : 'unknown', rs = run ? run.status : 'unknown';
      const label = { submitted: 'Submitted, not yet confirmed', reconfirmed: 'Reconfirmed by you', cancelled: 'Cancelled' }[st] || 'Not found';
      const canRe = st === 'submitted' && rs === 'reconfirmation', canCancel = st !== 'cancelled' && !['completed', 'cancelled'].includes(rs);
      return `<li><b>${esc(m.id.slice(0, 8).toUpperCase())}</b> · Liwa → ${esc(run ? run.city : '?')}${run ? ', ' + fmtDay(run.date) : ''}
        <br><span class="fine">Your reservation: ${esc(label)}${m.sharedAt ? ' · WhatsApp share opened' : ''} · Run: ${esc(run ? LF.STAGE_TEXT[rs] : 'unknown')}</span>
        ${canRe ? `<br><button type="button" class="btn primary small" data-reconfirm="${esc(m.id)}">Reconfirm: I still want this</button>` : ''}
        ${canCancel ? `<button type="button" class="btn ghost small" data-cancel="${esc(m.id)}">Cancel</button>` : ''}</li>`;
    }).join('') : '<li class="empty">Nothing on this device yet.</li>';
  }
  async function act(kind, id) {
    const m = mine.all().find(x => x.id === id); if (!m) return;
    try {
      const ok = kind === 'cancel' ? await api.cancelReservation(id, m.tok) : kind === 'reconfirm' ? await api.reconfirmReservation(id, m.tok) : await api.withdrawPledge(id, m.tok);
      toast(ok ? { cancel: 'Reservation cancelled.', reconfirm: 'Reservation reconfirmed.', withdraw: 'Interest withdrawn.' }[kind] : 'That change is not possible at this stage.');
      await reload();
    } catch (e) { toast(e.message); }
  }

  /* ---------------- producer ---------------- */
  const FIELDS = ['oneWayKm', 'costPerKm', 'otherFixed', 'handling', 'safetyPct', 'noShowPct', 'courierPerOrder', 'detourKm'];
  function curRun() { return db.runs.find(r => r.id === $('pRun').value) || db.runs[0]; }
  function renderProducer() {
    const sel = $('pRun'), keep = sel.value;
    sel.innerHTML = db.runs.map(r => `<option value="${esc(r.id)}">Liwa → ${esc(r.city)}, ${fmtDay(r.date)}</option>`).join('');
    if (keep && db.runs.some(r => r.id === keep)) sel.value = keep;
    const run = curRun();
    if (locked()) {
      $('viability').innerHTML = `<p class="muted">Costs, margins and packing lists are private. They are only sent by the database after the organiser PIN is checked.</p>
        <label class="lbl" for="unlockPin">Organiser PIN</label><input id="unlockPin" type="password" autocomplete="off"><button type="button" class="btn primary small" id="btnUnlock">Unlock producer view</button><p class="block" id="unlockBlock"></p>`;
      $('stage').innerHTML = run ? `<p class="muted">Stage: <b>${esc(LF.STAGE_TEXT[run.status])}</b>${run.statusNote ? ' · ' + esc(run.statusNote) : ''}</p>` : '';
      $('packing').innerHTML = '<p class="muted">Locked.</p>'; $('shares') && ($('shares').innerHTML = '');
      $('btnUnlock').addEventListener('click', async () => { organiserPin = $('unlockPin').value; await reload(); if (locked()) $('unlockBlock').textContent = 'Not unlocked.'; });
      renderHarvest(); renderSetup(); return;
    }
    if (!run) { $('stage').innerHTML = '<p class="muted">No runs yet.</p>'; $('viability').innerHTML = ''; $('packing').innerHTML = ''; }
    else { renderStage(run); renderViability(run); fillCosts(run); renderPacking(run); }
    renderHarvest(); renderSetup();
  }
  function renderViability(run) {
    const a = analyse(run), ra = analyse(run, { onlyReconfirmed: true });
    const A = a.scenarios.before_prep, B = a.scenarios.after_prep;
    const row = (k, v, cls) => `<tr><td>${k}</td><td class="n ${cls || ''}">${v}</td></tr>`;
    const shares = LF.producerShares(resOf(run.id), db.products);
    $('viability').innerHTML = `<div class="rec ${a.recommendation}">${esc(LF.RECOMMENDATION_TEXT[a.recommendation])}</div>
      <table>
        ${row('Active reservations (submitted + reconfirmed)', a.orders)}
        ${row('Sales revenue if every order is collected (not profit)', aed(a.sales))}
        ${row('Variable costs (production, packaging, handling)', aed(a.variable))}
        ${row('Contribution margin (revenue − variable costs)', aed(a.contribution))}
        ${row(`Expected collected revenue (${run.noShowPct}% no-shows)`, aed(a.expectedRevenue))}
        ${row(`Expected contribution, A: drop-outs cancel before preparation`, aed(A.expectedContribution), A.expectedContribution < 0 ? 'neg' : '')}
        ${row(`Expected contribution, B: no-shows after preparation (conservative)`, aed(B.expectedContribution), B.expectedContribution < 0 ? 'neg' : '')}
        ${row(`Fixed trip cost (${run.producerTravelling ? 'detour ' + run.detourKm * 2 : run.oneWayKm * 2} km × ${aed(run.costPerKm)} + ${aed(run.otherFixed)})`, aed(a.fixed))}
        ${row(`Safety margin (${run.safetyPct}%)`, aed(a.safetyAmount))}
        ${row('Break-even target (trip cost + safety margin)', aed(a.target))}
        ${row('Still needed to reach the target (scenario A)', aed(a.remaining))}
        ${row(`Expected contribution per order (${esc(a.avgSource)})`, aed(a.perOrderExpected))}
        ${row('Minimum viable similar orders (A)', a.minViableOrders == null ? 'not possible' : a.minViableOrders)}
        ${row('Estimated net contribution after the trip (A; not guaranteed profit)', aed(a.netAfterTrip), a.netAfterTrip < 0 ? 'neg' : '')}
        ${row(`Reconfirmed orders: ${ra.orders} · expected contribution (B)`, aed(ra.expectedContribution), ra.breakEven ? '' : 'neg')}
        ${row('Trip cost per order expected to be collected', a.pooledPerOrder == null ? '–' : aed(a.pooledPerOrder))}
        ${row('Courier quote per order (entered)', a.courier == null ? 'not entered, no comparison' : aed(a.courier))}
      </table>
      <p class="fine">Scenario A is used to decide whether to ask customers to reconfirm. Approval and scheduling use scenario B with reconfirmed orders only. These are estimates from the costs entered; they are not guaranteed profit.</p>
      <p><b>Per producer, before any share of the trip cost</b></p>
      <table>${Object.keys(shares).length ? Object.entries(shares).map(([pid, x]) => `<tr><td>${esc(producerName(pid))}</td><td class="n">sales ${aed(x.sales)} · margin ${aed(x.contribution)}</td></tr>`).join('') : '<tr><td>No orders yet.</td></tr>'}</table>
      <p class="fine">The trip cost is not split between producers in this version. A run that covers its cost overall does not mean every producer gains; agree the split before approving.</p>`;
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
      ${needsFulfil ? '<label class="check"><input type="checkbox" id="fulfilOk"> Driver, vehicle, cool storage and pickup point are arranged</label>' : ''}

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
    $('f-producerTravelling').checked = !!run.producerTravelling; block('costBlock', null);
    const ro = api.shared; FIELDS.forEach(f => { $('f-' + f).disabled = ro; }); $('f-producerTravelling').disabled = ro; $('btnSaveCosts').hidden = ro;
  }
  async function saveCosts() {
    const run = curRun(); if (!run) return;
    const p = Object.assign({}, run);
    FIELDS.forEach(f => { const v = $('f-' + f).value.trim(); p[f] = v === '' ? (f === 'courierPerOrder' ? null : NaN) : Number(v); });
    p.producerTravelling = $('f-producerTravelling').checked;
    const e = LF.validateRun(p);
    FIELDS.forEach(f => $('f-' + f).setAttribute('aria-invalid', e.some(x => x.toLowerCase().includes(labelOf(f))) ? 'true' : 'false'));
    if (e.length) return block('costBlock', e);
    block('costBlock', null);
    try { await api.saveRun(p); toast('Trip costs saved.'); await reload(); } catch (x) { block('costBlock', [x.message]); }
  }
  function labelOf(f) { return { oneWayKm: 'one-way', costPerKm: 'per km', otherFixed: 'other fixed', handling: 'handling', safetyPct: 'safety', noShowPct: 'no-show', courierPerOrder: 'courier', detourKm: 'detour' }[f]; }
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
    const KM = { 'Abu Dhabi': 230, 'Al Ain': 290, 'Dubai': 340, 'Sharjah / Northern Emirates': 370, 'Ruwais / Madinat Zayed': 110 };
    $('harvest').innerHTML = ladder + `<table><tr><th>City</th><th>Product</th><th class="n">Interest</th><th class="n">Planning estimate</th><th class="n">Value at today's price</th></tr>
      ${rows.map(r => `<tr><td>${esc(r.city)}</td><td>${esc(r.product)}</td><td class="n">${r.boxes} box${r.boxes === 1 ? '' : 'es'} (${r.pledges})</td><td class="n">${r.estBoxes}</td><td class="n">${aed(r.estValue)}</td></tr>`).join('')}</table>
      <p><b>Possible summer runs</b> (at ${conv}% conversion, approximate distances):</p><ul>${cities.map(c => {
        const o = LF.cityOpportunity(rows, c, Object.assign({}, tmpl, { oneWayKm: KM[c] || tmpl.oneWayKm, producerTravelling: false }));
        return locked() ? `<li>${esc(c)}: unlock the producer view to compare with trip costs.</li>` : `<li>${esc(c)}: about ${o.estOrders} orders, estimated contribution ${aed(o.estContribution)} vs trip target ${aed(o.target)} → ${o.possible ? '<b>a run may be possible; reconfirm demand in June</b>' : 'not enough interest yet'}</li>`;
      }).join('')}</ul><p class="fine">December interest does not become July revenue automatically. Harvest size, product availability, prices, food-safety packaging, no-shows, courier options and trips the producer already plans all change the picture. Reconfirm in June before planning any run.</p>`;
  }
  function renderSetup() {
    if (mode === 'demo') { $('setup').innerHTML = '<p class="muted">Demo data is fictional and fixed. You can reset it to the original state.</p><button type="button" class="btn ghost small" id="btnResetDemo">Reset demo data</button>'; $('btnResetDemo').addEventListener('click', async () => { await api.reset(); mine.clear(); await reload(); toast('Demo data reset.'); }); return; }
    if (api.shared) { $('setup').innerHTML = '<p class="muted">Shared pilot: the organiser adds producers, products and runs in the Supabase Table Editor (see docs/supabase-setup.md). Only add real details with the producer\'s permission.</p>'; return; }
    $('setup').innerHTML = `<p class="muted">Pilot on this device only. Add only real details, with the producer's permission. To share across phones, set up Supabase (docs/supabase-setup.md).</p>
      <details class="edit"><summary>Add producer</summary><label class="lbl" for="sp-name">Producer name</label><input id="sp-name" maxlength="80"><label class="lbl" for="sp-place">Place</label><input id="sp-place" maxlength="80"><button type="button" class="btn ghost small" id="sp-save">Add producer</button></details>
      <details class="edit"><summary>Add product</summary><label class="lbl" for="sq-prod">Producer</label><select id="sq-prod">${db.producers.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select>
        <label class="lbl" for="sq-name">Product name</label><input id="sq-name" maxlength="80">
        <div class="grid2"><label>Price (AED)<input id="sq-price" type="number" step="0.5"></label><label>Production cost (AED)<input id="sq-cost" type="number" step="0.5"></label><label>Packaging (AED)<input id="sq-pack" type="number" step="0.5"></label>
        <label>Season<select id="sq-season"><option value="now">Available now</option><option value="summer">Summer harvest</option></select></label></div>
        <button type="button" class="btn ghost small" id="sq-save">Add product</button></details>
      <details class="edit"><summary>Add run</summary><div class="grid2"><label>City<select id="sr-city"><option>Abu Dhabi</option><option>Al Ain</option><option>Dubai</option><option>Sharjah / Northern Emirates</option><option>Ruwais / Madinat Zayed</option></select></label>
        <label>Date<input id="sr-date" type="date"></label><label>Time<input id="sr-time" type="time" value="17:00"></label><label>One-way km<input id="sr-km" type="number" value="230"></label></div>
        <label class="lbl" for="sr-pickup">Pickup point</label><input id="sr-pickup" maxlength="120">
        <button type="button" class="btn ghost small" id="sr-save">Add run</button></details>
      <div class="block" id="setupBlock" role="alert"></div>
      <button type="button" class="btn ghost small" id="btnResetPilot">Delete all pilot data on this device</button>`;
    const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) + '-' + Date.now().toString(36);
    $('sp-save').addEventListener('click', async () => { const n = $('sp-name').value.trim(); if (!n) return block('setupBlock', ['Producer name is required.']); await api.saveProducer({ id: slug(n), name: n, place: $('sp-place').value.trim() }); block('setupBlock', null); toast('Producer added.'); await reload(); });
    $('sq-save').addEventListener('click', async () => {
      const p = { id: slug($('sq-name').value || 'product'), producerId: $('sq-prod').value, name: $('sq-name').value.trim(), price: Number($('sq-price').value), unitCost: Number($('sq-cost').value), packaging: Number($('sq-pack').value || 0), season: $('sq-season').value };
      const e = LF.validateProduct(p); if (!p.producerId) e.push('Add a producer first.'); if (e.length) return block('setupBlock', e);
      await api.saveProduct(p); block('setupBlock', null); toast('Product added.'); await reload();
    });
    $('sr-save').addEventListener('click', async () => {
      const run = { id: slug($('sr-city').value), city: $('sr-city').value, pickup: $('sr-pickup').value.trim(), date: $('sr-date').value, time: $('sr-time').value || '17:00', oneWayKm: Number($('sr-km').value), costPerKm: 0.6, otherFixed: 100, handling: 2, safetyPct: 10, noShowPct: 10, producerTravelling: false, detourKm: 0, courierPerOrder: null, status: 'collecting' };
      const e = LF.validateRun(run); if (!run.pickup) e.push('Pickup point is required.'); if (!/^\d{4}-\d{2}-\d{2}$/.test(run.date)) e.push('Choose a date.');
      if (e.length) return block('setupBlock', e);
      await api.saveRun(run); block('setupBlock', null); toast('Run added. Edit its costs above.'); await reload();
    });
    $('btnResetPilot').addEventListener('click', async e => { const b = e.target; if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Tap again to delete all pilot data on this device'; return; } await api.reset(); mine.clear(); await reload(); toast('Pilot data on this device deleted.'); });
  }

  function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }

  /* ---------------- events ---------------- */
  function bind() {
    document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
    document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go)));
    $('t-runs').addEventListener('click', () => sub('runs')); $('t-pledge').addEventListener('click', () => sub('pledge')); $('t-mine').addEventListener('click', () => sub('mine'));
    $('runBack').addEventListener('click', closeRun);
    $('btnReserve').addEventListener('click', reserve);
    $('btnPledge').addEventListener('click', pledge);
    $('pRun').addEventListener('change', renderProducer);
    $('btnSaveCosts').addEventListener('click', saveCosts);
    $('btnPackCsv').addEventListener('click', packCsv);
    $('conv').addEventListener('input', renderHarvest);
    document.addEventListener('click', e => {
      const t = e.target.closest('[data-run],[data-add],[data-cancel],[data-reconfirm],[data-withdraw]'); if (!t) return;
      if (t.dataset.run) openRun(t.dataset.run);
      if (t.dataset.add) { const [id, d] = t.dataset.add.split(':'); addToCart(id, +d); }
      if (t.dataset.cancel) act('cancel', t.dataset.cancel);
      if (t.dataset.reconfirm) act('reconfirm', t.dataset.reconfirm);
      if (t.dataset.withdraw) act('withdraw', t.dataset.withdraw);
    });
  }
  window.__lw = { get db() { return db; }, get mode() { return mode; }, get api() { return api; }, setMode, reload, analyse: id => analyse(db.runs.find(r => r.id === id)) };
  bind(); go('visitor'); setMode(mode);
  // Shared pilot: refresh demand when the page becomes visible again and every 60 s while open.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && api && api.shared && !busy) reload(); });
  setInterval(() => { if (!document.hidden && api && api.shared && !busy) reload(); }, 60000);
})();
