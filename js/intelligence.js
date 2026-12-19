/*
 * Liwa Intelligence: transparent decision rules on top of js/finance.js. No AI, no machine learning,
 * no invented numbers. Every recommendation says why it was made, which assumptions it uses and
 * what information is missing. Used by the producer console and tests/intelligence.test.js.
 */
(function (root) {
  const F = (typeof module !== 'undefined') ? require('./finance.js') : root.LF;
  const r2 = x => Math.round(x * 100) / 100;
  const aed = v => 'AED ' + (Math.round(v * 100) / 100).toLocaleString('en-GB', { maximumFractionDigits: 2 });
  const RANK = { ready_schedule: 100, ready_approve: 95, ready_review: 90, rescue: 85, fix_margin: 80, awaiting_reconfirm: 70, propose: 65, close: 60, seasonal: 50, emerging: 45, missing_info: 40, wait: 20, scheduled: 10 };
  const TITLE = {
    ready_schedule: 'Ready to schedule', ready_approve: 'Ready for approval', ready_review: 'Ready for review', rescue: 'Better alternative available',
    fix_margin: 'Prices do not cover costs', awaiting_reconfirm: 'Waiting for reconfirmations', propose: 'Demand could support a run', close: 'Close to the target',
    seasonal: 'Seasonal opportunity', emerging: 'Developing demand', missing_info: 'Compare other options', wait: 'Keep collecting interest', scheduled: 'Scheduled'
  };
  const TONE = { ready_schedule: 'go', ready_approve: 'go', ready_review: 'go', rescue: 'rescue', fix_margin: 'fix', awaiting_reconfirm: 'wait', propose: 'grow', close: 'grow', seasonal: 'season', emerging: 'grow', missing_info: 'info', wait: 'wait', scheduled: 'info' };

  function rec(kind, city, fields) {
    return Object.assign({ kind, city, title: TITLE[kind], headline: `${city} · ${TITLE[kind]}`, tone: TONE[kind], rank: RANK[kind], why: [], assumptions: [], missing: [], action: null }, fields);
  }

  /**
   * db = {producers, products, runs, reservations, pledges}; opts = {conversionPct (default 40), demo}
   * Returns {recs, cities, products, next}.
   */
  function recommend(db, opts = {}) {
    const conv = opts.conversionPct == null ? 40 : opts.conversionPct;
    const now = db.products.filter(p => p.season === 'now');
    const resOf = id => db.reservations.filter(r => r.runId === id);
    const recs = [];
    const baseAssumptions = run => [`no-shows ${run.noShowPct}%`, `safety margin ${run.safetyPct}%`, `vehicle cost AED ${run.costPerKm}/km`];
    const activeRuns = db.runs.filter(r => !['completed', 'cancelled'].includes(r.status));

    for (const run of activeRuns) {
      const orders = resOf(run.id);
      const a = F.analyseRun(run, orders, now), ra = F.analyseRun(run, orders, now, { onlyReconfirmed: true });
      const cmp = F.compareFulfilment(run, orders, now);
      const mode = F.MODE_TEXT[F.modeOf(run)].toLowerCase();
      const ctx = { runId: run.id, mode: F.modeOf(run), assumptions: baseAssumptions(run).concat(`fulfilment by ${mode}`) };
      const missingOpts = cmp.options.filter(o => !o.available).flatMap(o => o.missing);
      if (run.status === 'scheduled') { recs.push(rec('scheduled', run.city, Object.assign(ctx, { why: ['Scheduled by the organiser. Prepare the reconfirmed quantities on the packing list.'], action: { label: 'Open packing list', kind: 'open_ops', runId: run.id } }))); continue; }
      if (run.status === 'approved') {
        if (ra.breakEven) recs.push(rec('ready_schedule', run.city, Object.assign(ctx, { why: [`${ra.orders} reconfirmed orders cover the ${aed(ra.target)} target even if no-shows happen after preparation (expected ${aed(ra.expectedContribution)}).`, 'Arrange driver, vehicle, cool storage and pickup point, then schedule.'].concat(opts.demo ? ['Demo runs can never be scheduled.'] : []), action: { label: 'Arrange and schedule', kind: 'open_ops', runId: run.id } })));
        continue;
      }
      if (run.status === 'reconfirmation') {
        if (ra.breakEven) recs.push(rec('ready_approve', run.city, Object.assign(ctx, { why: [`${ra.orders} of ${a.orders} orders reconfirmed. Expected contribution ${aed(ra.expectedContribution)} covers the ${aed(ra.target)} target in the conservative case.`], action: { label: 'Review approval', kind: 'open_ops', runId: run.id } })));
        else recs.push(rec('awaiting_reconfirm', run.city, Object.assign(ctx, { why: [`${ra.orders} of ${a.orders} orders reconfirmed so far: ${aed(ra.expectedContribution)} of the ${aed(ra.target)} needed in the conservative case.`, 'Customers reconfirm from their own phones; nothing is sent automatically. Remind them on WhatsApp if you have been in touch.'], action: { label: 'Open run', kind: 'open_ops', runId: run.id } })));
        continue;
      }
      // collecting or producer review
      if (a.breakEven) {
        const why = [`${a.orders} active orders: expected contribution ${aed(a.expectedContribution)} covers the ${aed(a.fixed)} ${mode} cost plus the ${run.safetyPct}% safety margin (${aed(a.target)}).`, 'Estimate only. Confirm stock before customers are asked to reconfirm.'];
        if (cmp.advice === 'current_ok_better_exists') why.push(`${cmp.best.label} would leave ${aed(cmp.best.remainingAfter - cmp.current.remainingAfter)} more after fulfilment.`);
        recs.push(rec('ready_review', run.city, Object.assign(ctx, { why, action: { label: 'Confirm stock and ask to reconfirm', kind: 'open_ops', runId: run.id } })));
        continue;
      }
      if (cmp.advice === 'switch') {
        const b = cmp.best;
        recs.push(rec('rescue', run.city, Object.assign(ctx, {
          why: [`${/^[aeiou]/i.test(mode) ? "An" : "A"} ${mode} needs ${aed(a.target)} but the ${a.orders} orders are expected to contribute ${aed(a.expectedContribution)} (${aed(a.remaining)} short).`,
            `${b.label}: fulfilment ${aed(b.fulfilmentCost)}, leaving ${aed(b.remainingAfter)} after fulfilment, which meets its ${run.safetyPct}% safety margin.`],
          assumptions: ctx.assumptions.concat(b.constraints), missing: b.missing, action: { label: `Compare and switch to ${b.label.toLowerCase()}`, kind: 'rescue', runId: run.id, mode: b.mode } })));
        continue;
      }
      if (!a.available || a.recommendation === 'unviable_margin') {
        recs.push(rec('fix_margin', run.city, Object.assign(ctx, { why: [a.available ? 'After production, packaging, handling and expected no-shows, an average order is expected to lose money in this fulfilment option.' : 'The selected option has no courier quote.'], action: { label: 'Check prices and costs', kind: 'open_finance', runId: run.id } })));
        continue;
      }
      const wishes = F.demandPlan(db.pledges.filter(p => p.kind === 'wish' && p.city === run.city && p.window !== 'summer'), db.products, 100).reduce((t, r) => t + r.boxes, 0);
      const kind = a.additionalOrders != null && a.additionalOrders <= 3 ? 'close' : missingOpts.length ? 'missing_info' : 'wait';
      const why = [`${a.orders} orders: ${Math.floor(a.progress * 100 + 1e-9)}% of the ${aed(a.target)} target for ${/^[aeiou]/i.test(mode) ? 'an' : 'a'} ${mode}.` + (a.additionalOrders != null ? ` About ${a.additionalOrders} more similar order${a.additionalOrders === 1 ? '' : 's'} needed.` : '')];
      if (wishes) why.push(`${wishes} box${wishes === 1 ? '' : 'es'} of open interest for ${run.city} in "What should Liwa bring?". Those visitors have not reserved yet.`);
      if (kind === 'missing_info') why.push('No other fulfilment option has been entered, so a rescue cannot be checked.');
      recs.push(rec(kind, run.city, Object.assign(ctx, { why, missing: missingOpts, action: kind === 'missing_info' ? { label: 'Enter a journey or courier quote', kind: 'open_finance', runId: run.id } : { label: 'Invite more customers', kind: 'share', runId: run.id } })));
    }

    // Demand without a run, and seasonal demand.
    const rows = F.demandPlan(db.pledges, db.products, conv);
    const template = db.runs[0] || { oneWayKm: 230, costPerKm: 0.6, otherFixed: 100, handling: 2, safetyPct: 10, noShowPct: 10 };
    const cities = [...new Set(rows.map(r => r.city))];
    for (const city of cities) {
      const cityRows = rows.filter(r => r.city === city);
      const summer = cityRows.filter(r => r.category === 'rutab' || (r.windows.summer || 0) > 0);
      const nowRows = cityRows.filter(r => !summer.includes(r));
      const hasRun = activeRuns.some(r => r.city === city);
      if (nowRows.length && !hasRun) {
        const o = F.demandOpportunity(nowRows, city, db.products.filter(p => p.season === 'now'), template, { conversionPct: conv });
        const top = nowRows.slice().sort((x, y) => y.boxes - x.boxes).map(r => `${r.label.toLowerCase()} (${r.boxes})`).join(', ');
        recs.push(rec(o.possible ? 'propose' : 'emerging', city, {
          why: [`Open interest in ${city}: ${top} boxes. Interest is not an order.`, `At ${conv}% conversion that is about ${o.estOrders} order${o.estOrders === 1 ? '' : 's'} and ${aed(o.estContribution)} contribution against a ${aed(o.target)} dedicated-trip target.`],
          assumptions: o.assumptions, missing: o.missing, progress: o.progress,
          action: { label: o.possible ? 'Propose a run to ' + city : 'Watch this demand', kind: 'propose_run', city } }));
      }
      if (summer.length) {
        const boxes = summer.reduce((t, r) => t + r.boxes, 0);
        const o = F.demandOpportunity(summer, city, db.products.filter(p => p.season === 'summer'), template, { conversionPct: conv });
        recs.push(rec('seasonal', city, {
          why: [`${boxes} box${boxes === 1 ? '' : 'es'} of interest in summer produce for ${city}.`, o.possible ? `At ${conv}% conversion a July run could cover a dedicated trip (${aed(o.estContribution)} vs ${aed(o.target)}).` : `At ${conv}% conversion this does not yet cover a dedicated trip (${aed(o.estContribution)} vs ${aed(o.target)}).`, 'Harvest size and prices are unknown until June: reconfirm with customers then.'],
          assumptions: o.assumptions, missing: o.missing, progress: o.progress, action: { label: 'Open harvest planning', kind: 'open_harvest', city } }));
      }
    }
    recs.sort((x, y) => y.rank - x.rank || x.city.localeCompare(y.city));

    // Product demand: reservations (stronger evidence) kept apart from interest.
    const prodRows = db.products.map(p => {
      let reserved = 0, reconfirmed = 0;
      db.reservations.forEach(r => { if (r.status === 'cancelled') return; const q = (r.items || {})[p.id] || 0; reserved += q; if (r.status === 'reconfirmed') reconfirmed += q; });
      const interest = db.pledges.filter(x => x.status === 'interest' && x.productId === p.id).reduce((t, x) => t + x.qty, 0);
      return { productId: p.id, name: p.name, producerId: p.producerId, category: F.categoryOf(p), reserved, reconfirmed, interest };
    }).filter(r => r.reserved || r.interest).sort((x, y) => y.reconfirmed - x.reconfirmed || y.reserved - x.reserved || y.interest - x.interest);

    // City overview: evidence side by side, not one magic score.
    const cityNames = [...new Set(activeRuns.map(r => r.city).concat(cities))];
    const cityRows = cityNames.map(city => {
      const runs = activeRuns.filter(r => r.city === city);
      const reserved = runs.reduce((t, r) => t + resOf(r.id).filter(x => x.status !== 'cancelled').length, 0);
      const interest = rows.filter(r => r.city === city).reduce((t, r) => t + r.boxes, 0);
      const best = recs.find(x => x.city === city);
      return { city, runs: runs.length, reserved, interest, best: best ? best.title : '', rank: best ? best.rank : 0 };
    }).sort((x, y) => y.rank - x.rank || y.reserved - x.reserved || y.interest - x.interest);

    return { recs, cities: cityRows, products: prodRows, demand: rows, next: recs[0] || null, conversionPct: conv };
  }

  const api = { recommend, TITLE, RANK };
  if (typeof module !== 'undefined') module.exports = api; else root.LI = api;
})(typeof window !== 'undefined' ? window : globalThis);
