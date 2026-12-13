/*
 * Liwa365: presentation rules for the visitor experience (no DOM, no money maths of its own).
 * Every number shown on the journey, box and receipt comes from js/finance.js (LF) through these
 * helpers, so the visitor screens and the producer dashboard can never disagree.
 * Used by js/app.js and tested in tests/journey.test.js.
 */
(function (root) {
  const LFX = (typeof module !== 'undefined') ? require('./finance.js') : root.LF;

  /* Where the delivery marker sits on the illustrated route (0 = Liwa, 1 = destination city).
     The first 80 % of the road is the money: estimated contribution towards the trip target.
     At 80 % there is a gate. Reaching the gate does NOT unlock the city: only producer approval,
     customer reconfirmation and scheduling move the marker beyond it. */
  const GATE = 0.8;
  const BEYOND_GATE = { reconfirmation: 0.86, approved: 0.92, scheduled: 1, completed: 1 };
  const APPROACHING = 0.75;

  /**
   * Honest visitor-facing state of a run.
   * run: {status}; a: analysis from LF.analyseRun (or the shared database's public progress):
   *   {orders, progress (0..1), breakEven, additionalOrders}
   */
  function journeyState(run, a) {
    a = a || {};
    const progress = Math.max(0, Math.min(1, Number(a.progress) || 0));
    const pct = Math.floor(progress * 100 + 1e-9);
    const st = run && run.status;
    let key, label, tone;
    switch (st) {
      case 'cancelled': key = 'cancelled'; label = 'Cancelled'; tone = 'stop'; break;
      case 'completed': key = 'completed'; label = 'Completed'; tone = 'done'; break;
      case 'scheduled': key = 'scheduled'; label = 'Scheduled'; tone = 'done'; break;
      case 'approved': key = 'approved'; label = 'Approved · awaiting schedule'; tone = 'go'; break;
      case 'reconfirmation': key = 'reconfirmation'; label = 'Awaiting customer reconfirmation'; tone = 'wait'; break;
      case 'producer_review': key = 'producer_review'; label = 'Awaiting producer review'; tone = 'wait'; break;
      default:
        if (a.breakEven) { key = 'target_reached'; label = 'Estimated target reached · awaiting producer review'; tone = 'wait'; }
        else if (progress >= APPROACHING) { key = 'approaching'; label = 'Approaching financial viability'; tone = 'warm'; }
        else { key = 'collecting'; label = 'Collecting interest'; tone = 'warm'; }
    }
    const LATE = ['reconfirmation', 'approved', 'scheduled', 'completed'];
    const past = s => LATE.includes(st) && LATE.indexOf(st) >= LATE.indexOf(s); // run has reached stage s
    let markerT = GATE * progress;
    if (a.breakEven && BEYOND_GATE[st] != null) markerT = BEYOND_GATE[st];
    if (st === 'cancelled') markerT = GATE * progress;
    const milestones = [
      { key: 'target', label: 'Estimated target', done: !!a.breakEven || past('reconfirmation') },
      { key: 'producer', label: 'Producer review', done: past('reconfirmation') },
      { key: 'reconfirm', label: 'You reconfirm', done: past('approved') },
      { key: 'approved', label: 'Approved', done: past('approved') },
      { key: 'scheduled', label: 'Scheduled', done: past('scheduled') }
    ];
    return {
      key, label, tone, pct, progress, markerT,
      gateOpen: past('reconfirmation') && !!a.breakEven,
      cityLit: st === 'scheduled' || st === 'completed',
      open: st === 'collecting' || st === 'producer_review',
      needsProducer: st === 'collecting' || st === 'producer_review',
      needsReconfirm: ['collecting', 'producer_review', 'reconfirmation'].includes(st),
      confirmedDelivery: st === 'scheduled' || st === 'completed',
      orders: a.orders || 0,
      additionalOrders: a.breakEven ? 0 : (a.additionalOrders == null ? null : a.additionalOrders),
      milestones
    };
  }

  /** One sentence for visitors: what has to happen before this run is real. */
  function nextStepText(j) {
    switch (j.key) {
      case 'collecting': case 'approaching':
        return j.additionalOrders != null && j.additionalOrders > 0
          ? `About ${j.additionalOrders} more similar order${j.additionalOrders === 1 ? '' : 's'} would reach the estimated target. Then the producer reviews it.`
          : 'More reservations are needed before the producer can review this run.';
      case 'target_reached': case 'producer_review': return 'The producer still has to check stock and decide. Nothing is confirmed yet.';
      case 'reconfirmation': return 'Customers are being asked to reconfirm. Only reconfirmed orders count for approval.';
      case 'approved': return 'Approved by the organiser. A date, driver and pickup point still have to be scheduled.';
      case 'scheduled': return 'Scheduled. Pay on pickup at the pickup point.';
      case 'completed': return 'This run has been completed.';
      case 'cancelled': return 'This run was cancelled. Nothing is owed.';
    }
    return '';
  }

  /* ---------------- Liwa Box ---------------- */
  /** Product family for the illustration only (never used for money). */
  function productKind(name) {
    const n = String(name || '').toLowerCase();
    if (/rutab|fresh date/.test(n)) return 'rutab';
    if (/honey|sidr|samar/.test(n)) return 'honey';
    if (/dibs|syrup|debs/.test(n)) return 'syrup';
    if (/sadu|weav|craft|basket|khoos|palm.?leaf|key holder/.test(n)) return 'craft';
    if (/date|khalas|khenaizi|fard|lulu|tamr/.test(n)) return 'dates';
    return 'gift';
  }

  /**
   * Summary of the box being built. Prices come from the product catalogue; the total uses
   * LF.orderFigures (the same function the producer dashboard uses for sales).
   * producers = DISTINCT producer IDs among selected products, not the number of products.
   */
  function boxSummary(cart, products) {
    const lines = [];
    for (const [id, q] of Object.entries(cart || {})) {
      if (!q) continue;
      const p = (products || []).find(x => x.id === id); if (!p) continue;
      lines.push({ id, qty: q, name: p.name, price: p.price, producerId: p.producerId, kind: productKind(p.name), lineTotal: Math.round(q * p.price * 100) / 100 });
    }
    const items = lines.reduce((t, l) => t + l.qty, 0);
    const producerIds = [...new Set(lines.map(l => l.producerId))];
    const total = LFX.orderFigures(cart || {}, products || [], 0).sales;
    const maxItems = 30; // same cap as LF.validateItems
    return { lines, items, producers: producerIds.length, producerIds, total, maxItems, fill: Math.min(1, items / maxItems) };
  }

  /* ---------------- From Palm to Home ---------------- */
  const HARVEST_STAGES = [
    { key: 'winter', name: 'Winter', when: 'Sep – Jan', title: 'Discover and register interest',
      text: 'Festival season. You meet producers and say what you would like from the next harvest. Palms rest after the last harvest and are pruned and cleaned.' },
    { key: 'spring', name: 'Spring', when: 'Feb – Apr', title: 'Pollination and fruit set',
      text: 'Farmers pollinate the female palms by hand, usually in February and March. Small green fruit (hababouk, then kimri) starts to form.' },
    { key: 'early', name: 'Early summer', when: 'May', title: 'Fruit grows and colours',
      text: 'Bunches are thinned and supported. Fruit swells and turns yellow or red (the khalal stage).' },
    { key: 'harvest', name: 'Harvest', when: 'Jun', title: 'Rutab ripens; producers confirm',
      text: 'Fruit softens into rutab, starting with early varieties. Only now can a producer confirm what they will actually have, and at what price.' },
    { key: 'fulfil', name: 'Fulfilment', when: 'Jul – Aug', title: 'Shared city runs',
      text: 'If enough people reconfirm, a shared run can carry fresh rutab to your city. The Liwa Dates Festival usually takes place in July.' }
  ];
  /** Calendar position (not a farm report). month: 1..12 */
  function harvestStageIndex(month) {
    const m = Number(month);
    if ([2, 3, 4].includes(m)) return 1;
    if (m === 5) return 2;
    if (m === 6) return 3;
    if ([7, 8].includes(m)) return 4;
    return 0;
  }
  /** Status of one saved pledge, in plain words. */
  function pledgeStatusText(status) {
    return { interest: 'Interest registered · not an order', withdrawn: 'Withdrawn', converted: 'Turned into a reservation' }[status] || 'Not found in the current data';
  }

  /* ---------------- sharing ---------------- */
  function shareText(run, j, url) {
    return `Liwa365 · shared run Liwa → ${run.city}\n${j.pct}% of the estimated target reached · ${j.label}.\n` +
      `It only goes ahead if enough people join, the producer approves and everyone reconfirms. Nothing to pay now.\n${url}`;
  }
  /** Short public reference for a reservation or pledge ID (first 8 characters, upper case). */
  const refOf = id => String(id || '').slice(0, 8).toUpperCase();
  function findByRef(list, ref) {
    const r = String(ref || '').trim().toUpperCase().replace(/[^0-9A-Z-]/g, '');
    if (r.length < 6) return null;
    return (list || []).find(x => refOf(x.id) === r.slice(0, 8)) || null;
  }

  const api = { GATE, APPROACHING, journeyState, nextStepText, productKind, boxSummary, HARVEST_STAGES, harvestStageIndex, pledgeStatusText, shareText, refOf, findByRef };
  if (typeof module !== 'undefined') module.exports = api; else root.LJ = api;
})(typeof window !== 'undefined' ? window : globalThis);
