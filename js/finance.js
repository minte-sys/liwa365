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
    handling: [0, 200], safetyPct: [0, 100], noShowPct: [0, 90], courierPerOrder: [0, 500], journeyExtra: [0, 5000], journeyCapacity: [1, 500], weightG: [1, 50000]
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
    if (p.producerTravelling || p.journeyConfirmed) chk('detourKm', 'Detour distance (km)');
    if (!blank(p.courierPerOrder)) chk('courierPerOrder', 'Courier cost per order (AED)');
    if (!blank(p.journeyExtra)) chk('journeyExtra', 'Extra costs of the existing journey (AED)');
    if (!blank(p.journeyCapacity)) chk('journeyCapacity', 'Space on the existing journey (orders)');
    if (!blank(p.fulfilment) && !MODES.includes(p.fulfilment)) e.push('Unknown fulfilment option.');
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
    if (!blank(p.weightG) && !inRange(Number(p.weightG), LIMITS.weightG)) e.push('Packed weight must be between 1 and 50,000 grams, or left empty.');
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

  /* ---------------- fulfilment modes ----------------
   * dedicated : a trip made only for this run.    cost = round-trip km x cost/km + other fixed costs
   * journey   : joining a trip that a producer ALREADY makes (entered and confirmed by the producer).
   *             cost = detour km x 2 x cost/km + journey extra costs (or other fixed costs if none entered)
   * courier   : a courier quote per order (entered). cost = quote x every active order (conservative:
   *             assumes every active order is handed to the courier, even if later not collected)
   * In every mode: target = fulfilment cost x (1 + safety %), viable when expected contribution >= target.
   */
  const MODES = ['dedicated', 'journey', 'courier'];
  const MODE_TEXT = { dedicated: 'Dedicated trip', journey: 'Existing producer journey', courier: 'Courier', wait: 'Wait for more demand' };
  function modeOf(run) { return run && MODES.includes(run.fulfilment) ? run.fulfilment : (run && run.producerTravelling ? 'journey' : 'dedicated'); }
  const courierQuote = run => (!blank(run.courierPerOrder) && Number.isFinite(Number(run.courierPerOrder)) && Number(run.courierPerOrder) > 0) ? Number(run.courierPerOrder) : null;
  /** Is a fulfilment mode available for this run? Only options the producer entered or confirmed. */
  function modeAvailable(run, mode) {
    if (mode === 'dedicated') return true;
    if (mode === 'journey') return !!(run.journeyConfirmed || run.producerTravelling);
    if (mode === 'courier') return courierQuote(run) !== null;
    return false;
  }
  /** Fixed (per-run) fulfilment cost. Courier has no fixed part. */
  function fixedCost(run, mode) {
    mode = mode || modeOf(run);
    if (mode === 'courier') return 0;
    if (mode === 'journey') return r2((run.detourKm || 0) * 2 * run.costPerKm + (blank(run.journeyExtra) ? run.otherFixed : Number(run.journeyExtra)));
    return r2(run.oneWayKm * 2 * run.costPerKm + run.otherFixed);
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
   * opts.mode: evaluate a fulfilment mode other than the run's current one (Smart Rescue).
   * "expectedContribution" is the contribution BEFORE fulfilment; "fixed" is the fulfilment cost.
   */
  function analyseRun(run, orders, products, opts = {}) {
    const scenario = opts.scenario || (opts.onlyReconfirmed ? 'after_prep' : 'before_prep');
    const mode = opts.mode || modeOf(run);
    const active = (orders || []).filter(o => o.status !== 'cancelled' && (!opts.onlyReconfirmed || o.status === 'reconfirmed'));
    const figs = active.map(o => orderFigures(o.items, products, run.handling));
    const n = figs.length;
    const keep = 1 - run.noShowPct / 100;
    const sales = r2(figs.reduce((a, f) => a + f.sales, 0));
    const variable = r2(figs.reduce((a, f) => a + f.variable, 0));
    const contribution = r2(sales - variable);
    const scen = { before_prep: scenarioFigures(sales, variable, keep, 'before_prep'), after_prep: scenarioFigures(sales, variable, keep, 'after_prep') };
    const { expectedRevenue, expectedVariable, expectedContribution } = scen[scenario];
    const quote = courierQuote(run);
    const courierMode = mode === 'courier';
    const fixed = courierMode ? r2((quote || 0) * n) : fixedCost(run, mode);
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
    // Courier: every extra order also adds its quote (plus safety margin) to the target.
    const perOrderNet = courierMode ? perOrderExpected - (quote || 0) * (1 + run.safetyPct / 100) : perOrderExpected;
    const available = courierMode ? quote !== null : true;
    const marginOk = available && perOrderNet > 0;
    const minViableOrders = !marginOk ? null : courierMode ? 1 : Math.ceil(target / perOrderExpected - 1e-9);
    const remaining = r2(Math.max(0, target - expectedContribution));
    const additionalOrders = remaining === 0 && n > 0 ? 0 : (!marginOk ? null : courierMode ? (n > 0 ? null : 1) : Math.ceil(remaining / perOrderExpected - 1e-9));
    const breakEven = n > 0 && marginOk && expectedContribution >= target;
    const netAfterTrip = r2(expectedContribution - fixed);
    // Fulfilment cost per order expected to be collected (like-for-like with a courier quote).
    const expectedCollected = r2(n * keep);
    const pooledPerOrder = expectedCollected > 0 ? r2(fixed / expectedCollected) : null;
    const courier = quote;
    let recommendation;
    if (!marginOk) recommendation = courierMode && !available ? 'missing_quote' : 'unviable_margin';
    else if (!breakEven) recommendation = 'collecting';
    else if (courierMode) recommendation = 'courier_mode';
    else if (courier === null) recommendation = 'pooled_no_comparison';
    else if (courier < pooledPerOrder) recommendation = 'courier_cheaper';
    else recommendation = 'pooled_cheaper';
    const progress = target > 0 ? Math.max(0, Math.min(1, expectedContribution / target)) : (breakEven ? 1 : 0);
    return { scenario, mode, available, orders: n, sales, variable, contribution, expectedRevenue, expectedVariable, expectedContribution, scenarios: scen,
             fixed, fulfilmentCost: fixed, safetyAmount, target, avgContribution: r2(avgSales - avgVariable), perOrderExpected: r2(perOrderExpected), perOrderNet: r2(perOrderNet), avgSource,
             minViableOrders, remaining, additionalOrders, breakEven, netAfterTrip, expectedCollected, pooledPerOrder, courier, recommendation, progress };
  }

  /* ---------------- Smart Rescue: compare fulfilment options ---------------- */
  const isPerishable = p => !!p && (p.perishable === true || p.season === 'summer' || /rutab|fresh/i.test(p.name || ''));
  /**
   * Compare every fulfilment option for the same orders with the same engine.
   * Only options the producer entered or confirmed are "available"; others are listed with what is missing.
   * Returns {options:[...], wait, current, best, advice}.
   */
  function compareFulfilment(run, orders, products, opts = {}) {
    const cur = modeOf(run);
    const active = (orders || []).filter(o => o.status !== 'cancelled' && (!opts.onlyReconfirmed || o.status === 'reconfirmed'));
    const used = new Set(); active.forEach(o => Object.keys(o.items || {}).forEach(id => used.add(id)));
    const perishable = [...used].some(id => isPerishable(products.find(p => p.id === id)));
    const options = MODES.map(mode => {
      const available = modeAvailable(run, mode);
      const a = analyseRun(run, orders, products, Object.assign({}, opts, { mode }));
      const missing = [], constraints = [];
      let blocked = false;
      if (mode === 'dedicated') constraints.push(`Needs a driver and vehicle for the full round trip (about ${Math.round(run.oneWayKm * 2)} km).`);
      if (mode === 'journey') {
        if (!available) missing.push('No existing journey entered. Add one only if you or another producer already drives to this city.');
        else {
          constraints.push(run.journeyNote ? `Depends on the existing journey: ${run.journeyNote}.` : 'Depends on the existing journey happening as planned.');
          if (!blank(run.journeyCapacity) && Number(run.journeyCapacity) > 0) {
            constraints.push(`Space for about ${Number(run.journeyCapacity)} orders.`);
            if (a.orders > Number(run.journeyCapacity)) { blocked = true; constraints.push(`There are ${a.orders} orders, more than the journey can carry.`); }
          }
          if (blank(run.journeyExtra)) missing.push('No separate costs entered for the journey, so the run\'s other fixed costs are used.');
          if (run.journeyCool === false && perishable) { blocked = true; constraints.push('Fresh products need cool transport, and this vehicle has none.'); }
          if (!blank(run.journeyDate) && run.date && run.journeyDate > run.date) { blocked = true; constraints.push('The journey leaves after the run\'s pickup date.'); }
        }
      }
      if (mode === 'courier') {
        if (!available) missing.push('No courier quote entered. Ask a courier for a per-parcel price to Liwa365\'s pickup city.');
        else {
          constraints.push('Door delivery needs each customer\'s address. Liwa365 does not collect addresses, so customers share them with the producer directly.');
          if (perishable) constraints.push('Includes fresh or perishable products: confirm the courier offers cool transport.');
        }
      }
      return { mode, label: MODE_TEXT[mode], current: mode === cur, available, blocked, missing, constraints,
        orders: a.orders, expectedRevenue: a.expectedRevenue, variable: a.expectedVariable, contributionBefore: a.expectedContribution,
        fulfilmentCost: a.fixed, safetyAmount: a.safetyAmount, target: a.target, remainingAfter: a.netAfterTrip,
        costPerFulfilledOrder: a.pooledPerOrder, additionalOrders: a.additionalOrders, marginOk: a.perOrderNet > 0,
        viable: available && !blocked && a.breakEven, analysis: a };
    });
    const current = options.find(o => o.current);
    const wait = { mode: 'wait', label: MODE_TEXT.wait, additionalOrders: current.analysis.additionalOrders, orders: current.orders };
    const viable = options.filter(o => o.viable).sort((x, y) => y.remainingAfter - x.remainingAfter);
    const best = viable[0] || null;
    let advice;
    if (current.viable) advice = best && best.mode !== current.mode && best.remainingAfter > current.remainingAfter + 0.005 ? 'current_ok_better_exists' : 'current_ok';
    else if (best) advice = 'switch';
    else if (options.some(o => !o.available)) advice = 'missing_info';
    else advice = 'wait';
    return { options, wait, current, best, advice, perishable };
  }
  /** What changes when a run's fulfilment terms change. Material change: re-review and reconfirm. */
  function fulfilmentChange(run, newMode) {
    if (!MODES.includes(newMode)) return { ok: false, reason: 'Unknown fulfilment option.' };
    if (!modeAvailable(run, newMode)) return { ok: false, reason: 'That option has not been entered or confirmed for this run.' };
    if (['completed', 'cancelled'].includes(run.status)) return { ok: false, reason: 'This run is closed.' };
    const cur = modeOf(run);
    if (cur === newMode) return { ok: true, changed: false, status: run.status, resetReconfirmations: false };
    const late = ['reconfirmation', 'approved', 'scheduled'].includes(run.status);
    return { ok: true, changed: true, status: late ? 'producer_review' : run.status, resetReconfirmations: late,
      note: `Fulfilment changed from ${MODE_TEXT[cur].toLowerCase()} to ${MODE_TEXT[newMode].toLowerCase()}.` + (late ? ' The producer must review again and customers must reconfirm under the new terms.' : '') };
  }

  const RECOMMENDATION_TEXT = {
    missing_quote: 'No courier quote has been entered for this run.',
    courier_mode: 'With the courier quote entered, the expected contribution covers the courier cost and safety margin. Ready for producer review. This is an estimate, not guaranteed profit.',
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
    collecting: 'Taking reservations',
    producer_review: 'Awaiting producer review',
    reconfirmation: 'Customers asked to reconfirm',
    approved: 'Approved by the organiser',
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
      if (p.status === 'withdrawn' || p.kind === 'wish') continue; // "What should Liwa bring" wishes: see demandPlan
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


  /* ---------------- Fair Share: dividing shared fulfilment costs ---------------- */
  /** Split `total` (AED) by non-negative weights in whole fils so the parts always add up exactly. */
  function allocate(total, weights) {
    const cents = Math.round(total * 100), sum = weights.reduce((a, w) => a + w, 0);
    if (!(sum > 0)) return weights.map(() => 0);
    const raw = weights.map(w => cents * w / sum), base = raw.map(Math.floor);
    let left = cents - base.reduce((a, b) => a + b, 0);
    raw.map((r, i) => [r - base[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([, i]) => { if (left > 0) { base[i] += 1; left -= 1; } });
    return base.map(c => c / 100);
  }
  const SHARE_METHODS = { equal: 'Equal split', contribution: 'By contribution', quantity: 'By number of items', weight: 'By weight', manual: 'Manually agreed' };
  /**
   * Fair Share. Expected figures (scenario A, all active orders) per producer, and the shared fulfilment
   * cost (trip or courier + handling) allocated by `method`. No method is "the fair one": producers agree.
   * opts.manual = {producerId: percent} for 'manual'. Products need weightG for 'weight'.
   */
  function fairShare(run, orders, products, method, opts = {}) {
    const a = analyseRun(run, orders, products, { mode: opts.mode });
    const keep = 1 - run.noShowPct / 100;
    const per = {};
    for (const o of orders || []) {
      if (o.status === 'cancelled') continue;
      for (const [id, q] of Object.entries(o.items || {})) {
        const p = products.find(x => x.id === id); if (!p || !q) continue;
        const r = per[p.producerId] = per[p.producerId] || { producerId: p.producerId, revenue: 0, variable: 0, items: 0, weight: 0, weightKnown: true };
        r.revenue += q * p.price * keep; r.variable += q * (p.unitCost + p.packaging) * keep; r.items += q;
        if (Number(p.weightG) > 0) r.weight += q * Number(p.weightG); else r.weightKnown = false;
      }
    }
    const rows = Object.values(per).map(r => Object.assign(r, { revenue: r2(r.revenue), variable: r2(r.variable), contribution: r2(r.revenue - r.variable) }));
    const shared = r2(a.fixed + a.orders * run.handling * keep);
    let weights = null, reason = '';
    if (!rows.length) reason = 'No active orders yet.';
    else if (method === 'equal') weights = rows.map(() => 1);
    else if (method === 'contribution') { weights = rows.map(r => Math.max(0, r.contribution)); if (!weights.some(w => w > 0)) { weights = null; reason = 'No producer has a positive contribution to divide by.'; } }
    else if (method === 'quantity') weights = rows.map(r => r.items);
    else if (method === 'weight') { const miss = rows.filter(r => !r.weightKnown); if (miss.length) reason = 'Weight is missing for some products. Enter each product\'s packed weight first.'; else weights = rows.map(r => r.weight); }
    else if (method === 'manual') {
      const m = opts.manual || {}, pcts = rows.map(r => Number(m[r.producerId]));
      const tot = pcts.reduce((x, y) => x + (Number.isFinite(y) ? y : NaN), 0);
      if (pcts.some(x => !Number.isFinite(x) || x < 0)) reason = 'Enter a percentage of 0 or more for every producer.';
      else if (Math.abs(tot - 100) > 0.001) reason = `The agreed percentages add up to ${r2(tot)}%, not 100%.`;
      else weights = pcts;
    } else reason = 'Unknown method.';
    const alloc = weights ? allocate(shared, weights) : rows.map(() => null);
    rows.forEach((r, i) => { r.allocated = alloc[i]; r.remaining = alloc[i] == null ? null : r2(r.contribution - alloc[i]); r.negative = r.remaining != null && r.remaining < 0; });
    const totals = { revenue: r2(rows.reduce((t, r) => t + r.revenue, 0)), variable: r2(rows.reduce((t, r) => t + r.variable, 0)), contribution: r2(rows.reduce((t, r) => t + r.contribution, 0)),
      allocated: weights ? r2(alloc.reduce((t, x) => t + x, 0)) : null };
    totals.remaining = weights ? r2(totals.contribution - totals.allocated) : null;
    return { method, label: SHARE_METHODS[method], available: !!weights, reason, rows, shared, totals, mode: a.mode, fulfilmentCost: a.fixed };
  }

  /* ---------------- "What should Liwa bring to your city?" demand ---------------- */
  const CATEGORIES = { dates: 'Dates', rutab: 'Fresh rutab', honey: 'Honey', syrup: 'Date syrup (dibs)', craft: 'Crafts', other: 'Other local products' };
  /** Category of a product (explicit field, else from its name). */
  function categoryOf(p) {
    if (p && typeof p === 'object' && CATEGORIES[p.category]) return p.category;
    const n = String(p && typeof p === 'object' ? p.name : p || '').toLowerCase();
    if (/rutab|fresh date/.test(n)) return 'rutab';
    if (/honey|sidr|samar/.test(n)) return 'honey';
    if (/dibs|syrup|debs/.test(n)) return 'syrup';
    if (/sadu|weav|craft|basket|khoos|palm.?leaf|key holder/.test(n)) return 'craft';
    if (/date|khalas|khenaizi|fard|lulu|tamr/.test(n)) return 'dates';
    return 'other';
  }
  // Approximate one-way road distances from Liwa (km). Planning estimates only.
  const CITY_KM = { 'Abu Dhabi': 230, 'Al Ain': 290, 'Dubai': 340, 'Sharjah / Northern Emirates': 370, 'Ruwais / Madinat Zayed': 110 };
  const CITIES = Object.keys(CITY_KM);
  /**
   * Aggregate open purchase interest (wishes AND harvest pledges) by city and category.
   * Interest is never an order: rows carry counts only, plus a planning estimate at conversionPct.
   */
  function demandPlan(pledges, products, conversionPct) {
    const keep = Math.max(0, Math.min(100, conversionPct)) / 100;
    const map = new Map();
    for (const p of pledges || []) {
      if (p.status !== 'interest') continue;
      const prod = p.productId ? products.find(x => x.id === p.productId) : null;
      const cat = p.category && CATEGORIES[p.category] ? p.category : prod ? categoryOf(prod) : 'other';
      const k = p.city + '|' + cat;
      const r = map.get(k) || { city: p.city, category: cat, label: CATEGORIES[cat], entries: 0, boxes: 0, harvest: 0, wishes: 0, windows: {}, priceHints: [] };
      r.entries += 1; r.boxes += p.qty; if (p.kind === 'wish') r.wishes += 1; else r.harvest += 1;
      const w = p.window || (prod && prod.season === 'summer' ? 'summer' : 'any'); r.windows[w] = (r.windows[w] || 0) + p.qty;
      if (Number(p.priceHint) > 0) r.priceHints.push(Number(p.priceHint));
      map.set(k, r);
    }
    return [...map.values()].map(r => {
      const ph = r.priceHints.slice().sort((a, b) => a - b);
      const median = ph.length ? (ph.length % 2 ? ph[(ph.length - 1) / 2] : (ph[ph.length / 2 - 1] + ph[ph.length / 2]) / 2) : null;
      return Object.assign(r, { estBoxes: Math.floor(r.boxes * keep), estOrders: Math.floor(r.entries * keep), priceHintMedian: median, priceHints: undefined });
    }).sort((a, b) => b.boxes - a.boxes || a.city.localeCompare(b.city));
  }
  /**
   * Could a dedicated run to `city` pay for itself if this interest converts? Uses the catalogue's own
   * margins per category (no invented prices) and the same target formula as analyseRun.
   */
  function demandOpportunity(rows, city, products, template, opts = {}) {
    const mine = rows.filter(r => r.city === city);
    const missing = [], assumptions = [`${opts.conversionPct != null ? opts.conversionPct : '?'}% of interest becomes real orders (your assumption)`, `approximate distance ${CITY_KM[city] || template.oneWayKm} km one way`];
    let estContribution = 0, estOrders = 0, boxes = 0;
    for (const r of mine) {
      const offered = products.filter(p => categoryOf(p) === r.category && Number.isFinite(p.unitCost));
      if (!offered.length) { missing.push(`No participating producer offers ${r.label.toLowerCase()} yet (${r.boxes} box${r.boxes === 1 ? '' : 'es'} of interest).`); continue; }
      const margin = offered.reduce((t, p) => t + unitMargin(p), 0) / offered.length;
      estContribution += r.estBoxes * margin; estOrders += r.estOrders; boxes += r.boxes;
    }
    const run = Object.assign({}, template, { oneWayKm: CITY_KM[city] || template.oneWayKm, fulfilment: 'dedicated', producerTravelling: false });
    const target = r2(fixedCost(run, 'dedicated') * (1 + run.safetyPct / 100));
    const net = r2(estContribution - estOrders * run.handling);
    return { city, boxes, estOrders, estContribution: net, target, possible: estOrders > 0 && net >= target, progress: target > 0 ? Math.max(0, Math.min(1, net / target)) : 0, missing, assumptions };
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


  /* ---------------- "The box that makes the trip possible" ----------------
   * After a visitor's reservation, is there ONE extra item from ANOTHER Liwa maker that would bring the run to its
   * estimated target? Same engine as Smart Rescue (compareFulfilment → analyseRun with the run's current option,
   * including journey capacity), so the visitor screen and the producer screen cannot disagree.
   * Returns null when it does not apply: run not open, reservation missing or cancelled, target already reached,
   * or no single in-stock item from another maker closes the gap. Otherwise the cheapest item that does.
   * Pure: never changes the orders it is given. */
  function tripMaker(run, orders, products, orderId) {
    if (!run || !['collecting', 'producer_review'].includes(run.status)) return null;
    const mine = (orders || []).find(o => o.id === orderId && o.status !== 'cancelled');
    if (!mine || !mine.items || !Object.keys(mine.items).length) return null;
    const now = (products || []).filter(p => p.season === 'now' && p.active !== false);
    const before = compareFulfilment(run, orders, now).current;
    if (before.viable || !before.available) return null;
    const inBox = new Set(Object.keys(mine.items).map(id => (now.find(p => p.id === id) || {}).producerId).filter(Boolean));
    const qtyMax = LIMITS.qty[1];
    const fits = [];
    for (const p of now) {
      if (inBox.has(p.producerId)) continue;                       // from another maker only
      if (p.stock != null && !(Number(p.stock) > 0)) continue;     // out of stock, when stock is known
      if ((mine.items[p.id] || 0) + 1 > qtyMax) continue;
      const items = Object.assign({}, mine.items, { [p.id]: (mine.items[p.id] || 0) + 1 });
      const after = compareFulfilment(run, orders.map(o => (o === mine ? Object.assign({}, o, { items }) : o)), now).current;
      if (after.viable) fits.push({ product: p, after });
    }
    if (!fits.length) return null;
    fits.sort((x, y) => x.product.price - y.product.price || y.after.remainingAfter - x.after.remainingAfter);
    const best = fits[0], oldTotal = orderFigures(mine.items, now, 0).sales;
    const pctOf = a => Math.floor(Math.max(0, Math.min(1, a.progress)) * 100 + 1e-9);
    return {
      product: best.product, producerId: best.product.producerId, mode: before.mode,
      beforePct: pctOf(before.analysis), afterPct: pctOf(best.after.analysis),
      gapBefore: before.analysis.remaining, oldTotal, addPrice: r2(best.product.price), newTotal: r2(oldTotal + best.product.price),
      alternatives: fits.length - 1
    };
  }

  /* ---------------- The Missing Piece (v1.2) ----------------
   * Which SMALL additions would bring a run to its estimated target? Every candidate is checked by recomputing the
   * whole run with compareFulfilment (same engine, same option, journey capacity included); nothing is estimated by
   * division. Two contexts:
   *   opts.orderId : add to that existing reservation (its handling cost is already counted, not charged again)
   *   otherwise    : a NEW reservation made of opts.base (the visitor's current box, may be empty) + the addition
   *                  (one handling cost for that one new order).
   * Search (bounded): one product × 1..6, or two products × 1..3 each, from in-stock "now" products
   * (at most 12 cheapest), respecting known stock, 20 per product and 30 items per reservation.
   * Returns customer-safe figures only (items, prices, totals, % of the estimated target): no costs or margins.
   * Pure: never changes the orders or products it is given. */
  function missingPiece(run, orders, products, opts = {}) {
    const closed = !run || !['collecting', 'producer_review'].includes(run.status);
    if (closed) return { state: 'closed', options: [] };
    const now = (products || []).filter(p => p.season === 'now' && p.active !== false);
    const byId = id => now.find(p => p.id === id);
    const mineIdx = opts.orderId ? (orders || []).findIndex(o => o.id === opts.orderId && o.status !== 'cancelled') : -1;
    if (opts.orderId && mineIdx < 0) return { state: 'closed', options: [] };
    const baseItems = mineIdx >= 0 ? Object.assign({}, orders[mineIdx].items) : Object.assign({}, opts.base || {});
    const withItems = items => {
      if (mineIdx >= 0) return orders.map((o, i) => (i === mineIdx ? Object.assign({}, o, { items }) : o));
      return Object.keys(items).length ? orders.concat([{ id: '__missing_piece__', items, status: 'submitted' }]) : orders.slice();
    };
    const pctOf = a => Math.floor(Math.max(0, Math.min(1, a.progress)) * 100 + 1e-9);
    const before = compareFulfilment(run, withItems(baseItems), now).current;
    const out = { state: 'options', mode: before.mode, beforePct: pctOf(before.analysis), baseTotal: orderFigures(baseItems, now, 0).sales, options: [], checked: 0 };
    if (!before.available) return Object.assign(out, { state: 'unavailable' });
    if (before.viable) return Object.assign(out, { state: 'reached' });
    // stock still free (when the producer entered stock): stock minus what active reservations already hold
    const held = {}; (orders || []).forEach(o => { if (o.status !== 'cancelled') Object.entries(o.items || {}).forEach(([id, q]) => { held[id] = (held[id] || 0) + q; }); });
    const free = p => (p.stock == null || p.stock === '' ? Infinity : Math.max(0, Number(p.stock) - (held[p.id] || 0)));
    const baseCount = Object.values(baseItems).reduce((a, q) => a + q, 0);
    const pool = now.filter(p => free(p) > 0 && (baseItems[p.id] || 0) < LIMITS.qty[1]).sort((a, b) => a.price - b.price || a.id.localeCompare(b.id)).slice(0, 12);
    const fitsLimits = add => {
      let n = baseCount;
      for (const [id, q] of Object.entries(add)) { const p = byId(id); if ((baseItems[id] || 0) + q > LIMITS.qty[1] || q > free(p)) return false; n += q; }
      return n <= 30;
    };
    const test = add => {
      if (!fitsLimits(add)) return null;
      const items = Object.assign({}, baseItems); for (const [id, q] of Object.entries(add)) items[id] = (items[id] || 0) + q;
      out.checked++;
      const after = compareFulfilment(run, withItems(items), now).current;
      return after.viable ? after : null;
    };
    const found = [];
    const push = (add, after) => {
      const lines = Object.entries(add).map(([id, qty]) => ({ id, name: byId(id).name, qty, price: r2(byId(id).price) }));
      const addSpend = r2(lines.reduce((t, l) => t + l.qty * l.price, 0));
      const prodIds = [...new Set(lines.map(l => byId(l.id).producerId))];
      const inBox = new Set(Object.keys(baseItems).map(id => (byId(id) || {}).producerId).filter(Boolean));
      found.push({ items: add, lines, addSpend, itemCount: lines.reduce((t, l) => t + l.qty, 0), newBoxTotal: r2(out.baseTotal + addSpend), afterPct: pctOf(after.analysis),
        producerIds: prodIds, newProducers: prodIds.filter(id => !inBox.has(id)).length });
    };
    // singles: the smallest quantity of one product that closes the gap
    for (const p of pool) for (let q = 1; q <= 6; q++) { const a = test({ [p.id]: q }); if (a) { push({ [p.id]: q }, a); break; } }
    // pairs: two different products, 1..3 each, kept only when it is minimal (removing one unit of either breaks it)
    for (let i = 0; i < pool.length; i++) for (let j = i + 1; j < pool.length; j++) {
      const A = pool[i].id, B = pool[j].id;
      for (let qa = 1; qa <= 3; qa++) for (let qb = 1; qb <= 3; qb++) {
        const add = { [A]: qa, [B]: qb }, a = test(add); if (!a) continue;
        const smallerA = qa > 1 ? test({ [A]: qa - 1, [B]: qb }) : test({ [B]: qb });
        const smallerB = qb > 1 ? test({ [A]: qa, [B]: qb - 1 }) : test({ [A]: qa });
        if (!smallerA && !smallerB) push(add, a);
        qb = 4; // larger qb with the same qa only costs more
      }
    }
    // rank: least extra spend, then fewer items, then more local makers taking part; then pick varied options
    found.sort((x, y) => x.addSpend - y.addSpend || x.itemCount - y.itemCount || y.newProducers - x.newProducers || x.lines.length - y.lines.length);
    const seen = new Set(), max = opts.max || 3;
    for (const f of found) {
      const key = Object.keys(f.items).sort().join('+'); if (seen.has(key)) continue;
      // avoid three variations of the same product: each option should use a product set not already shown
      seen.add(key); out.options.push(f); if (out.options.length >= max) break;
    }
    if (!out.options.length) out.state = 'none';
    return out;
  }

  /* ---------------- Invisible Passenger (v1.2): an existing journey ----------------
   * What is still unconfirmed or blocking before an existing journey can carry this run.
   * Only uses fields the producer or organiser entered. Never treats a planned journey as guaranteed. */
  function journeyCheck(run, orders, products) {
    const active = (orders || []).filter(o => o.status !== 'cancelled');
    const items = active.reduce((t, o) => t + Object.values(o.items || {}).reduce((a, q) => a + q, 0), 0);
    const used = new Set(); active.forEach(o => Object.keys(o.items || {}).forEach(id => used.add(id)));
    const perishable = [...used].some(id => isPerishable((products || []).find(p => p.id === id)));
    const declared = !!(run.journeyConfirmed || run.producerTravelling);
    const todo = [], blocks = [];
    if (!declared) return { declared, todo: ['No existing journey has been declared for this run.'], blocks, ready: false, orders: active.length, items, perishable };
    if (blank(run.journeyCapacity)) todo.push('How many orders the vehicle can carry.');
    else if (active.length > Number(run.journeyCapacity)) blocks.push(`${active.length} orders, but the journey has space for ${Number(run.journeyCapacity)}.`);
    if (blank(run.journeyExtra)) todo.push('The extra costs of using the journey (fuel for the detour, time, collection).');
    if (!(Number(run.detourKm) >= 0) || blank(run.detourKm)) todo.push('The extra detour distance.');
    if (blank(run.journeyDate)) todo.push('The departure date of the journey.');
    else if (run.date && run.journeyDate > run.date) blocks.push('The journey leaves after the run\'s pickup date.');
    if (perishable && run.journeyCool !== true) (run.journeyCool === false ? blocks : todo).push(run.journeyCool === false ? 'Fresh products need cool transport, and this vehicle has none.' : 'Whether the vehicle can keep fresh products cool.');
    return { declared, todo, blocks, ready: !todo.length && !blocks.length, orders: active.length, items, perishable,
      spaceLeft: blank(run.journeyCapacity) ? null : Math.max(0, Number(run.journeyCapacity) - active.length) };
  }

  /* ---------------- Contribution visualised (v1.2) ----------------
   * The same run, same engine, with and without one reservation. kind:
   *   made_it  - short without this box, at the estimated target with it
   *   already  - already at the target without it (said honestly, no "you made it happen")
   *   closer   - moved the run closer but not to the target
   *   none     - no change in the percentage                                   */
  function contribution(run, orders, products, orderId) {
    const all = (orders || []).filter(o => o.status !== 'cancelled'), mine = all.find(o => o.id === orderId);
    if (!run || !mine) return null;
    const pct = a => Math.floor(Math.max(0, Math.min(1, a.progress)) * 100 + 1e-9);
    const w = analyseRun(run, all, products), others = all.filter(o => o.id !== orderId), wo = analyseRun(run, others, products);
    const withPct = pct(w), withoutPct = others.length ? pct(wo) : 0, withoutViable = others.length > 0 && wo.breakEven;
    const kind = withoutViable ? 'already' : w.breakEven ? 'made_it' : withPct > withoutPct ? 'closer' : 'none';
    return { kind, withPct, withoutPct, points: withPct - withoutPct, withViable: !!w.breakEven, withoutViable, with: w, without: wo };
  }

  /* ---------------- "What if?" producer simulator (v1.2) ----------------
   * Pure: works on copies and returns numbers; never saves. s = { extraOrders, pricePct, costPerKm, safetyPct, mode }.
   * Extra orders repeat the run's own reservations in turn (or one of the first product when there are none). */
  function simulate(run, orders, products, s) {
    s = s || {};
    const num = (v, lo, hi) => (v === '' || v == null || !Number.isFinite(Number(v)) ? null : Math.max(lo, Math.min(hi, Number(v))));
    const r = Object.assign({}, run), pricePct = num(s.pricePct, -50, 50) || 0;
    const cpk = num(s.costPerKm, 0, 20), sp = num(s.safetyPct, 0, 100), extra = Math.floor(num(s.extraOrders, 0, 50) || 0);
    if (cpk != null) r.costPerKm = cpk;
    if (sp != null) r.safetyPct = sp;
    if (s.mode && MODES.includes(s.mode)) r.fulfilment = s.mode;
    const ps = (products || []).map(p => Object.assign({}, p, { price: r2(p.price * (1 + pricePct / 100)) }));
    const active = (orders || []).filter(o => o.status !== 'cancelled').map(o => ({ id: o.id, status: o.status, items: Object.assign({}, o.items) }));
    const tmpl = active.length ? active.map(o => o.items) : (ps[0] ? [{ [ps[0].id]: 1 }] : []);
    for (let i = 0; i < extra && tmpl.length; i++) active.push({ id: 'sim-' + i, status: 'submitted', items: Object.assign({}, tmpl[i % tmpl.length]) });
    const a = analyseRun(r, active, ps), mode = modeOf(r);
    return { mode, available: modeAvailable(r, mode), orders: active.length, extraOrders: extra, pricePct, analysis: a,
      pct: Math.floor(Math.max(0, Math.min(1, a.progress)) * 100 + 1e-9), viable: !!a.breakEven && modeAvailable(r, mode), gap: r2(a.target - a.expectedContribution) };
  }

  const api = { contribution, simulate, missingPiece, journeyCheck, tripMaker, MODES, MODE_TEXT, modeOf, modeAvailable, compareFulfilment, fulfilmentChange, isPerishable, allocate, SHARE_METHODS, fairShare, CATEGORIES, categoryOf, CITY_KM, CITIES, demandPlan, demandOpportunity,
                LIMITS, SCENARIOS, producerShares, revalidateStage, validateRun, validateProduct, validateItems, unitMargin, orderFigures, fixedCost, analyseRun, RECOMMENDATION_TEXT,
                STAGES, STAGE_TEXT, canTransition, harvestPlan, cityOpportunity, ics, toCSV, csvCell, packingList };
  if (typeof module !== 'undefined') module.exports = api; else root.LF = api;
})(typeof window !== 'undefined' ? window : globalThis);
