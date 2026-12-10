/*
 * Liwa365: pure planning logic (no DOM). Used by the app and by tests/finance.test.js.
 *
 * Money model (all AED). Planning estimates, never guaranteed profit.
 *   sales (revenue) of one order   = sum(qty x price)
 *   variable cost of one order     = sum(qty x (production cost + packaging)) + handling per order
 *   contribution of one order      = sales - variable cost
 *   fixed trip cost                = round-trip km x vehicle cost per km + other fixed costs
 *                                    (if the producer already drives to that city: detour km only)
 *   safety amount                  = fixed trip cost x safety %
 *   break-even target              = fixed trip cost + safety amount
 *   keep                           = 1 - no-show %
 *   Scenario A "cancelled before preparation" (orders that drop out cost nothing):
 *       expected contribution      = contribution x keep
 *   Scenario B "no-show after preparation" (conservative: every reconfirmed order is prepared,
 *       so its production, packaging and handling costs are paid even if nobody collects it):
 *       expected contribution      = sales x keep - variable cost
 *   Estimates before reconfirmation use A (unconfirmed orders are not prepared).
 *   Approval and scheduling use B (reconfirmed orders are prepared).
 *   net contribution after trip    = expected contribution - fixed trip cost
 * Sales revenue is shown separately and is never treated as profit.
 * Run-level figures do not show whether each producer individually gains; the trip cost is not
 * allocated between producers (see producerShares and docs/finance.md).
 */
(function (root) {
  const LIMITS = {
    price: [0.01, 5000], unitCost: [0, 5000], packaging: [0, 500], qty: [1, 20],
    oneWayKm: [1, 800], detourKm: [0, 300], costPerKm: [0.05, 10], otherFixed: [0, 5000],
    handling: [0, 200], safetyPct: [0, 100], noShowPct: [0, 90], courierPerOrder: [0, 500]
  };
  const SCENARIOS = { before_prep: 'Cancelled before preparation (costs avoided)', after_prep: 'No-show after preparation (costs already paid)' };
  const r2 = x => Math.round(x * 100) / 100;

  function inRange(v, [lo, hi]) { return typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi; }
  const blank = v => v === null || v === undefined || v === '';

  /** Validate run cost inputs. Returns a list of human-readable errors (empty = ok). Never throws. */
  function validateRun(p) {
    if (!p || typeof p !== 'object') return ['Run details are missing.'];
    const e = [];
    const chk = (k, label) => { if (!inRange(p[k], LIMITS[k])) e.push(`${label} must be a number between ${LIMITS[k][0]} and ${LIMITS[k][1]}.`); };
    chk('oneWayKm', 'One-way distance (km)'); chk('costPerKm', 'Vehicle cost per km (AED)'); chk('otherFixed', 'Other fixed costs (AED)');
    chk('handling', 'Handling per order (AED)'); chk('safetyPct', 'Safety margin (%)'); chk('noShowPct', 'No-show / cancellation rate (%)');
    if (p.producerTravelling) chk('detourKm', 'Detour distance (km)');
    if (!blank(p.courierPerOrder)) chk('courierPerOrder', 'Courier cost per order (AED)');
    return e;
  }
  /** Validate a product. Never throws. */
  function validateProduct(p) {
    if (!p || typeof p !== 'object') return ['Product details are missing.'];
    const e = [];
    if (!String(p.name || '').trim()) e.push('Product name is required.');
    if (!inRange(p.price, LIMITS.price)) e.push(`Price must be a number above 0 and at most ${LIMITS.price[1]}.`);
    if (!inRange(p.unitCost, LIMITS.unitCost)) e.push('Production cost must be a number, 0 or more.');
    if (!inRange(p.packaging, LIMITS.packaging)) e.push('Packaging cost must be a number, 0 or more.');
    return e;
  }
  /** Validate an order's items against known products. Never throws. */
  function validateItems(items, products) {
    const e = [];
    if (!items || typeof items !== 'object') return ['Add at least one product.'];
    const list = Object.entries(items).filter(([, q]) => q !== 0);
    if (!list.length) e.push('Add at least one product.');
    let total = 0;
    for (const [id, q] of list) {
      if (!(products || []).some(p => p.id === id)) e.push('Unknown product.');
      if (!Number.isInteger(q) || !inRange(q, LIMITS.qty)) e.push(`Quantity must be a whole number from ${LIMITS.qty[0]} to ${LIMITS.qty[1]}.`);
      else total += q;
    }
    if (total > 30) e.push('One reservation can hold at most 30 items. Larger orders: contact the producer directly.');
    return [...new Set(e)];
  }

  function unitMargin(p) { return p.price - p.unitCost - p.packaging; }

  /** Sales, variable cost and contribution for one order. */
  function orderFigures(items, products, handling) {
    let sales = 0, variable = handling || 0;
    for (const [id, q] of Object.entries(items || {})) {
      const p = products.find(x => x.id === id); if (!p || !q) continue;
      sales += q * p.price; variable += q * (p.unitCost + p.packaging);
    }
    return { sales: r2(sales), variable: r2(variable), contribution: r2(sales - variable) };
  }

  function fixedCost(run) {
    const km = run.producerTravelling ? (run.detourKm || 0) * 2 : run.oneWayKm * 2;
    return r2(km * run.costPerKm + run.otherFixed);
  }

  function scenarioFigures(sales, variable, keep, scenario) {
    if (scenario === 'after_prep') return { expectedRevenue: r2(sales * keep), expectedVariable: r2(variable), expectedContribution: r2(sales * keep - variable) };
    return { expectedRevenue: r2(sales * keep), expectedVariable: r2(variable * keep), expectedContribution: r2((sales - variable) * keep) };
  }

  /**
   * Full viability analysis for a run.
   * orders: [{items, status}] where status 'cancelled' is ignored.
   * opts.onlyReconfirmed: count only reconfirmed orders (approval and scheduling).
   * opts.scenario: 'before_prep' | 'after_prep'. Default: after_prep when onlyReconfirmed, else before_prep.
   */
  function analyseRun(run, orders, products, opts = {}) {
    const scenario = opts.scenario || (opts.onlyReconfirmed ? 'after_prep' : 'before_prep');
    const active = (orders || []).filter(o => o.status !== 'cancelled' && (!opts.onlyReconfirmed || o.status === 'reconfirmed'));
    const figs = active.map(o => orderFigures(o.items, products, run.handling));
    const n = figs.length;
    const keep = 1 - run.noShowPct / 100;
    const sales = r2(figs.reduce((a, f) => a + f.sales, 0));
    const variable = r2(figs.reduce((a, f) => a + f.variable, 0));
    const contribution = r2(sales - variable);
    const scen = { before_prep: scenarioFigures(sales, variable, keep, 'before_prep'), after_prep: scenarioFigures(sales, variable, keep, 'after_prep') };
    const { expectedRevenue, expectedVariable, expectedContribution } = scen[scenario];
    const fixed = fixedCost(run);
    const safetyAmount = r2(fixed * run.safetyPct / 100);
    const target = r2(fixed + safetyAmount);
    // Average order: from real orders if any, else a one-average-product estimate.
    let avgSales, avgVariable, avgSource;
    if (n) { avgSales = sales / n; avgVariable = variable / n; avgSource = 'current orders'; }
    else if (products.length) {
      avgSales = products.reduce((a, p) => a + p.price, 0) / products.length;
      avgVariable = products.reduce((a, p) => a + p.unitCost + p.packaging, 0) / products.length + run.handling;
      avgSource = 'estimate: one average product per order';
    } else { avgSales = 0; avgVariable = 0; avgSource = 'no products'; }
    const perOrderExpected = scenario === 'after_prep' ? avgSales * keep - avgVariable : (avgSales - avgVariable) * keep;
    const marginOk = perOrderExpected > 0;
    const minViableOrders = marginOk ? Math.ceil(target / perOrderExpected - 1e-9) : null;
    const remaining = r2(Math.max(0, target - expectedContribution));
    const additionalOrders = remaining === 0 ? 0 : (marginOk ? Math.ceil(remaining / perOrderExpected - 1e-9) : null);
    const breakEven = n > 0 && marginOk && expectedContribution >= target;
    const netAfterTrip = r2(expectedContribution - fixed);
    // Courier comparison on a like-for-like basis: trip cost per order expected to be collected.
    const expectedCollected = r2(n * keep);
    const pooledPerOrder = expectedCollected > 0 ? r2(fixed / expectedCollected) : null;
    const courier = !blank(run.courierPerOrder) && Number.isFinite(Number(run.courierPerOrder)) && Number(run.courierPerOrder) > 0 ? Number(run.courierPerOrder) : null;
    let recommendation;
    if (!marginOk) recommendation = 'unviable_margin';
    else if (!breakEven) recommendation = 'collecting';
    else if (courier === null) recommendation = 'pooled_no_comparison';
    else if (courier < pooledPerOrder) recommendation = 'courier_cheaper';
    else recommendation = 'pooled_cheaper';
    return { scenario, orders: n, sales, variable, contribution, expectedRevenue, expectedVariable, expectedContribution, scenarios: scen,
             fixed, safetyAmount, target, avgContribution: r2(avgSales - avgVariable), perOrderExpected: r2(perOrderExpected), avgSource,
             minViableOrders, remaining, additionalOrders, breakEven, netAfterTrip, expectedCollected, pooledPerOrder, courier, recommendation,
             progress: target > 0 ? Math.max(0, Math.min(1, expectedContribution / target)) : 1 };
  }

  const RECOMMENDATION_TEXT = {
    unviable_margin: 'Each order is expected to lose money after production, packaging, handling and no-shows. Raise prices or cut costs before planning this run.',
    collecting: 'Not at break-even yet. Keep collecting interest; do not promise delivery.',
    courier_cheaper: 'The estimate reaches break-even, but the courier quote entered is cheaper than this trip per collected order. Consider the courier.',
    pooled_cheaper: 'The estimate reaches break-even and the pooled trip costs less per collected order than the courier quote entered. Ready for producer review. This is an estimate, not guaranteed profit.',
    pooled_no_comparison: 'The estimate reaches break-even. No courier quote was entered, so the trip has not been compared with a courier. Ready for producer review. This is an estimate, not guaranteed profit.'
  };

  /** Per-producer sales and contribution for one run, before any share of the trip cost. */
  function producerShares(orders, products, opts = {}) {
    const out = {};
    for (const o of orders || []) {
      if (o.status === 'cancelled' || (opts.onlyReconfirmed && o.status !== 'reconfirmed')) continue;
      for (const [id, q] of Object.entries(o.items || {})) {
        const p = products.find(x => x.id === id); if (!p || !q) continue;
        const r = out[p.producerId] = out[p.producerId] || { sales: 0, contribution: 0 };
        r.sales = r2(r.sales + q * p.price); r.contribution = r2(r.contribution + q * unitMargin(p));
      }
    }
    return out;
  }

  /* ---------------- run lifecycle ---------------- */
  const STAGES = ['collecting', 'producer_review', 'reconfirmation', 'approved', 'scheduled', 'completed'];
  const STAGE_TEXT = {
    collecting: 'Collecting purchase interest',
    producer_review: 'Awaiting producer review',
    reconfirmation: 'Customers asked to reconfirm',
    approved: 'Approved by fulfilment organiser',
    scheduled: 'Scheduled for delivery',
    completed: 'Completed',
    cancelled: 'Cancelled'
  };
  /**
   * Can the run move to `to`? ctx = {analysis, reconfirmedAnalysis, stockConfirmed, fulfilmentArranged, demo}
   *   analysis            = analyseRun(...) over all active orders (scenario A)
   *   reconfirmedAnalysis = analyseRun(..., {onlyReconfirmed:true}) (scenario B, conservative)
   * Viability is checked again at every step, including immediately before scheduling and completion.
   * Returns {ok, reason}.
   */
  function canTransition(from, to, ctx = {}) {
    if (from === 'completed' || from === 'cancelled') return { ok: false, reason: 'This run is closed.' };
    if (to === 'cancelled') return { ok: true };
    const i = STAGES.indexOf(from), j = STAGES.indexOf(to);
    if (i < 0 || j !== i + 1) return { ok: false, reason: 'Runs move one stage at a time.' };
    const a = ctx.analysis, ra = ctx.reconfirmedAnalysis;
    const reconfirmedOk = () => ra && ra.breakEven ? null : 'Reconfirmed orders no longer cover the trip cost and safety margin (conservative no-show scenario).';
    switch (to) {
      case 'producer_review':
        return a && a.orders > 0 ? { ok: true } : { ok: false, reason: 'There are no reservations to review yet.' };
      case 'reconfirmation':
        if (!a || !a.breakEven) return { ok: false, reason: 'Estimated break-even has not been reached.' };
        if (!ctx.stockConfirmed) return { ok: false, reason: 'The producer must confirm the products will be available.' };
        return { ok: true };
      case 'approved': {
        const r = reconfirmedOk(); if (r) return { ok: false, reason: r };
        return { ok: true };
      }
      case 'scheduled': {
        if (ctx.demo) return { ok: false, reason: 'Demo data can never schedule a real delivery. Switch to pilot mode.' };
        const r = reconfirmedOk(); if (r) return { ok: false, reason: r };
        if (!ctx.fulfilmentArranged) return { ok: false, reason: 'Confirm that driver, vehicle, cool storage and pickup point are arranged.' };
        return { ok: true };
      }
      case 'completed':
        return ctx.demo ? { ok: false, reason: 'Demo data cannot be completed.' } : { ok: true };
    }
    return { ok: false, reason: 'Unknown stage.' };
  }
  /**
   * Re-check a run after a cancellation, reconfirmation, price or cost change.
   * Returns {status, changed, reason}. A run that is no longer viable goes back to an earlier
   * review stage instead of continuing.
   */
  function revalidateStage(status, ctx = {}) {
    const a = ctx.analysis, ra = ctx.reconfirmedAnalysis;
    const stay = { status, changed: false, reason: '' };
    if (status === 'reconfirmation' && !(a && a.breakEven))
      return { status: 'producer_review', changed: true, reason: 'Cancellations or cost changes mean the estimate no longer reaches break-even. Returned to producer review.' };
    if ((status === 'approved' || status === 'scheduled') && !(ra && ra.breakEven)) {
      if (a && a.breakEven) return { status: 'reconfirmation', changed: true, reason: 'Reconfirmed orders no longer cover the trip. Returned to customer reconfirmation.' };
      return { status: 'producer_review', changed: true, reason: 'Orders no longer cover the trip. Returned to producer review.' };
    }
    return stay;
  }

  /* ---------------- harvest planning ---------------- */
  /**
   * pledges: [{city, productId, qty, status}] (status 'withdrawn' ignored)
   * Returns rows per city+product with interest and planning estimate at `conversionPct`.
   */
  function harvestPlan(pledges, products, conversionPct) {
    const keep = Math.max(0, Math.min(100, conversionPct)) / 100;
    const map = new Map();
    for (const p of pledges || []) {
      if (p.status === 'withdrawn') continue;
      const k = p.city + '|' + p.productId;
      const row = map.get(k) || { city: p.city, productId: p.productId, pledges: 0, boxes: 0 };
      row.pledges += 1; row.boxes += p.qty; map.set(k, row);
    }
    return [...map.values()].map(r => {
      const prod = products.find(x => x.id === r.productId);
      const price = prod ? prod.price : 0, margin = prod ? unitMargin(prod) : 0;
      const estBoxes = Math.floor(r.boxes * keep);
      return Object.assign(r, { product: prod ? prod.name : 'Unknown product', valueAtCurrentPrice: r2(r.boxes * price),
        estOrders: Math.floor(r.pledges * keep), estBoxes, estValue: r2(estBoxes * price), estContribution: r2(estBoxes * margin) });
    }).sort((a, b) => a.city.localeCompare(b.city) || b.boxes - a.boxes);
  }
  /** Is there plausibly enough summer interest in a city for one pooled run? */
  function cityOpportunity(planRows, city, runTemplate) {
    const rows = planRows.filter(r => r.city === city);
    const estContribution = r2(rows.reduce((a, r) => a + r.estContribution, 0));
    // Handling applies only to the orders expected after conversion, not to every original pledge.
    const estOrders = rows.reduce((a, r) => a + (r.estOrders != null ? r.estOrders : r.pledges), 0);
    const target = r2(fixedCost(runTemplate) * (1 + runTemplate.safetyPct / 100));
    const handlingTotal = estOrders * runTemplate.handling;
    return { city, estOrders, estContribution: r2(estContribution - handlingTotal), target, possible: estOrders > 0 && estContribution - handlingTotal >= target };
  }

  /* ---------------- misc ---------------- */
  function icsDate(d) { return d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''); }
  /** Calendar entry. Tentative unless the run is scheduled. */
  function ics(run, scheduled) {
    const start = new Date(`${run.date}T${run.time || '17:00'}:00+04:00`), end = new Date(start.getTime() + 3600e3);
    const esc = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Liwa365//Liwa Run//EN', 'BEGIN:VEVENT',
      `UID:${run.id}@liwa365`, `DTSTAMP:${icsDate(new Date())}`, `DTSTART:${icsDate(start)}`, `DTEND:${icsDate(end)}`,
      `STATUS:${scheduled ? 'CONFIRMED' : 'TENTATIVE'}`,
      `SUMMARY:${esc((scheduled ? '' : 'TENTATIVE: ') + 'Liwa Run pickup, ' + run.city)}`,
      `LOCATION:${esc(run.pickup)}`,
      `DESCRIPTION:${esc(scheduled ? 'Scheduled pickup. Pay on pickup.' : 'Not confirmed. The run only happens if the producer approves it and you reconfirm.')}`,
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }
  function csvCell(v) { let s = v == null ? '' : String(v); if (/^[=+\-@]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function toCSV(rows) { return rows.map(r => r.map(csvCell).join(',')).join('\n'); }
  /**
   * Packing list: product totals per producer.
   * opts.onlyReconfirmed = true gives the quantities to actually prepare (reconfirmed orders only);
   * otherwise all submitted and reconfirmed (not cancelled) orders, which is demand, not a packing order.
   */
  function packingList(orders, products, opts = {}) {
    const out = {};
    for (const o of orders || []) {
      if (o.status === 'cancelled' || (opts.onlyReconfirmed && o.status !== 'reconfirmed')) continue;
      for (const [id, q] of Object.entries(o.items || {})) {
        const p = products.find(x => x.id === id); if (!p || !q) continue;
        out[p.producerId] = out[p.producerId] || {}; out[p.producerId][id] = (out[p.producerId][id] || 0) + q;
      }
    }
    return out;
  }

  const api = { LIMITS, SCENARIOS, producerShares, revalidateStage, validateRun, validateProduct, validateItems, unitMargin, orderFigures, fixedCost, analyseRun, RECOMMENDATION_TEXT,
                STAGES, STAGE_TEXT, canTransition, harvestPlan, cityOpportunity, ics, toCSV, csvCell, packingList };
  if (typeof module !== 'undefined') module.exports = api; else root.LF = api;
})(typeof window !== 'undefined' ? window : globalThis);
