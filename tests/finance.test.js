// Run with: node --test tests/finance.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../js/finance.js');

// Independent acceptance example (reviewer brief, 10 Dec 2026)
const products = [
  { id: 'khalas', producerId: 'A', name: 'Khalas dates 1 kg', price: 45, unitCost: 20, packaging: 3 },   // margin 22
  { id: 'honey', producerId: 'C', name: 'Sidr honey 250 g', price: 90, unitCost: 55, packaging: 4 }      // margin 31
];
const run = { id: 'r', city: 'Abu Dhabi', oneWayKm: 230, costPerKm: 0.6, otherFixed: 100, handling: 2, safetyPct: 10, noShowPct: 10,
              producerTravelling: false, detourKm: 0, courierPerOrder: null, date: '2027-01-16', time: '17:00', pickup: 'Khalifa City' };
const order = (status = 'submitted') => ({ items: { khalas: 2, honey: 1 }, status });
const orders = (n, status) => Array.from({ length: n }, () => order(status));
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.005, `${a} != ${b}`);

test('acceptance: one order = revenue 180, contribution 73, expected 65.70 (cancelled before preparation)', () => {
  const f = F.orderFigures(order().items, products, run.handling);
  assert.equal(f.sales, 180); assert.equal(f.variable, 107); assert.equal(f.contribution, 73);
  const a = F.analyseRun(run, orders(1), products);
  assert.equal(a.scenario, 'before_prep'); close(a.perOrderExpected, 65.7);
});
test('acceptance: fixed 376, target 413.60; 6 orders = 394.20 not reached; 7 orders = 459.90 reached; minimum 7', () => {
  const a6 = F.analyseRun(run, orders(6), products);
  assert.equal(a6.fixed, 376); assert.equal(a6.safetyAmount, 37.6); assert.equal(a6.target, 413.6);
  assert.equal(a6.sales, 1080); assert.equal(a6.contribution, 438); assert.equal(a6.expectedContribution, 394.2);
  assert.equal(a6.breakEven, false); assert.equal(a6.minViableOrders, 7); assert.equal(a6.remaining, 19.4); assert.equal(a6.additionalOrders, 1);
  const a7 = F.analyseRun(run, orders(7), products);
  assert.equal(a7.expectedContribution, 459.9); assert.equal(a7.breakEven, true); assert.equal(a7.additionalOrders, 0);
});
test('no-show after preparation (conservative): costs of uncollected orders are still paid', () => {
  // per order: 180 x 0.9 - 107 = 55; 7 orders = 385 < 413.6; 8 orders = 440 >= 413.6
  const a7 = F.analyseRun(run, orders(7), products, { scenario: 'after_prep' });
  assert.equal(a7.expectedContribution, 385); assert.equal(a7.expectedRevenue, 1134); assert.equal(a7.expectedVariable, 749);
  assert.equal(a7.breakEven, false); assert.equal(a7.minViableOrders, 8);
  assert.equal(F.analyseRun(run, orders(8), products, { scenario: 'after_prep' }).breakEven, true);
  // reconfirmed-only analysis uses the conservative scenario by default
  assert.equal(F.analyseRun(run, orders(7, 'reconfirmed'), products, { onlyReconfirmed: true }).scenario, 'after_prep');
  // both scenarios are always reported
  const b = F.analyseRun(run, orders(7), products);
  assert.equal(b.scenarios.before_prep.expectedContribution, 459.9); assert.equal(b.scenarios.after_prep.expectedContribution, 385);
});
test('revenue is not treated as profit', () => {
  const a = F.analyseRun(run, [{ items: { khalas: 10 }, status: 'submitted' }], products);
  assert.equal(a.sales, 450); assert.equal(a.contribution, 218);
});
test('cancelled orders do not count; cancellation lowers demand', () => {
  const o = [{ items: { honey: 1 }, status: 'submitted' }, { items: { honey: 5 }, status: 'cancelled' }];
  assert.equal(F.analyseRun(run, o, products).orders, 1);
});
test('negative contribution margin is handled (no division, no viability)', () => {
  const bad = [{ id: 'x', producerId: 'A', name: 'Loss', price: 10, unitCost: 12, packaging: 1 }];
  const a = F.analyseRun(run, [{ items: { x: 3 }, status: 'submitted' }], bad);
  assert.equal(a.recommendation, 'unviable_margin'); assert.equal(a.minViableOrders, null); assert.equal(a.additionalOrders, null); assert.equal(a.breakEven, false);
});
test('zero orders: estimate from average product, clearly labelled', () => {
  const a = F.analyseRun(run, [], products);
  assert.equal(a.orders, 0); assert.match(a.avgSource, /estimate/); assert.equal(a.breakEven, false);
  assert.equal(a.minViableOrders, Math.ceil(413.6 / ((67.5 - 41 - 2) * 0.9)));
  assert.equal(a.pooledPerOrder, null);
});
test('producer already travelling: only the detour is costed', () => {
  assert.equal(F.analyseRun(Object.assign({}, run, { producerTravelling: true, detourKm: 10 }), [], products).fixed, 112);
});
test('courier comparison uses orders expected to be collected, not all reservations', () => {
  // 8 orders, 10% no-show -> 7.2 collected; pooled = 376 / 7.2 = 52.22 (not 376 / 8 = 47)
  const a = F.analyseRun(Object.assign({}, run, { courierPerOrder: 50 }), orders(8), products);
  assert.equal(a.expectedCollected, 7.2); assert.equal(a.pooledPerOrder, 52.22); assert.equal(a.recommendation, 'courier_cheaper');
  assert.equal(F.analyseRun(Object.assign({}, run, { courierPerOrder: 60 }), orders(8), products).recommendation, 'pooled_cheaper');
});
test('missing courier quote never claims pooled delivery is cheaper', () => {
  for (const c of [null, '', undefined, 0]) {
    const a = F.analyseRun(Object.assign({}, run, { courierPerOrder: c }), orders(8), products);
    assert.equal(a.recommendation, 'pooled_no_comparison'); assert.doesNotMatch(F.RECOMMENDATION_TEXT[a.recommendation], /cheaper/);
  }
});
test('invalid financial inputs are rejected and validation never throws', () => {
  assert.ok(F.validateRun(Object.assign({}, run, { costPerKm: -1 })).length);
  assert.ok(F.validateRun(Object.assign({}, run, { oneWayKm: NaN })).length);
  assert.ok(F.validateRun(Object.assign({}, run, { otherFixed: Infinity })).length);
  assert.ok(F.validateRun(Object.assign({}, run, { handling: '2' })).length);
  assert.ok(F.validateRun(Object.assign({}, run, { noShowPct: 95 })).length);
  assert.ok(F.validateRun(Object.assign({}, run, { courierPerOrder: -5 })).length);
  assert.deepEqual(F.validateRun(run), []);
  assert.ok(F.validateRun(null).length); assert.ok(F.validateRun(undefined).length);
  assert.ok(F.validateProduct(null).length); assert.ok(F.validateProduct(undefined).length);
  assert.ok(F.validateProduct({ name: 'x', price: 0, unitCost: 1, packaging: 0 }).length);
  assert.ok(F.validateProduct({ name: 'x', price: 5, unitCost: -1, packaging: 0 }).length);
  assert.ok(F.validateProduct({ name: 'x', price: NaN, unitCost: 1, packaging: 0 }).length);
  assert.ok(F.validateProduct({ name: '', price: 5, unitCost: 1, packaging: 0 }).length);
  assert.deepEqual(F.validateProduct(products[0]), []);
});
test('empty carts, invalid quantities and oversized reservations are rejected', () => {
  assert.ok(F.validateItems({}, products).length); assert.ok(F.validateItems(null, products).length);
  assert.ok(F.validateItems({ khalas: 1.5 }, products).length);
  assert.ok(F.validateItems({ khalas: -1 }, products).length);
  assert.ok(F.validateItems({ khalas: 21 }, products).length);
  assert.ok(F.validateItems({ khalas: 20, honey: 11 }, products).length); // 31 items
  assert.ok(F.validateItems({ ghost: 1 }, products).length);
  assert.deepEqual(F.validateItems({ khalas: 2 }, products), []);
});
test('lifecycle: an unviable run cannot be sent for reconfirmation or approved', () => {
  const unviable = F.analyseRun(run, [order()], products);
  assert.equal(F.canTransition('producer_review', 'reconfirmation', { analysis: unviable, stockConfirmed: true }).ok, false);
  assert.equal(F.canTransition('reconfirmation', 'approved', { reconfirmedAnalysis: unviable }).ok, false);
  assert.equal(F.canTransition('collecting', 'approved', {}).ok, false); // no skipping
});
test('lifecycle: producer must confirm stock; demo can never schedule', () => {
  const a = F.analyseRun(run, orders(8), products);
  assert.equal(F.canTransition('producer_review', 'reconfirmation', { analysis: a, stockConfirmed: false }).ok, false);
  assert.equal(F.canTransition('producer_review', 'reconfirmation', { analysis: a, stockConfirmed: true }).ok, true);
  const ra = F.analyseRun(run, orders(8, 'reconfirmed'), products, { onlyReconfirmed: true });
  assert.equal(F.canTransition('reconfirmation', 'approved', { reconfirmedAnalysis: ra }).ok, true);
  assert.equal(F.canTransition('approved', 'scheduled', { reconfirmedAnalysis: ra, demo: true, fulfilmentArranged: true }).ok, false);
  assert.equal(F.canTransition('approved', 'scheduled', { reconfirmedAnalysis: ra, demo: false, fulfilmentArranged: false }).ok, false);
  assert.equal(F.canTransition('approved', 'scheduled', { reconfirmedAnalysis: ra, demo: false, fulfilmentArranged: true }).ok, true);
  assert.equal(F.canTransition('completed', 'cancelled', {}).ok, false);
});
test('REGRESSION: an approved run cannot be scheduled once reconfirmed orders no longer cover break-even', () => {
  // 8 reconfirmed orders were approved; 2 customers cancel -> 6 reconfirmed = 6 x 55 = 330 < 413.6
  const all = orders(8, 'reconfirmed'); all[0].status = 'cancelled'; all[1].status = 'cancelled';
  const ra = F.analyseRun(run, all, products, { onlyReconfirmed: true });
  assert.equal(ra.breakEven, false);
  const c = F.canTransition('approved', 'scheduled', { reconfirmedAnalysis: ra, demo: false, fulfilmentArranged: true });
  assert.equal(c.ok, false); assert.match(c.reason, /no longer cover/);
  // missing analysis is never treated as viable
  assert.equal(F.canTransition('approved', 'scheduled', { demo: false, fulfilmentArranged: true }).ok, false);
});
test('REGRESSION: cancellations or cost changes send a run back to review', () => {
  const all = orders(8, 'reconfirmed'); all[0].status = 'cancelled'; all[1].status = 'cancelled';
  const ctx = { analysis: F.analyseRun(run, all, products), reconfirmedAnalysis: F.analyseRun(run, all, products, { onlyReconfirmed: true }) };
  const r = F.revalidateStage('approved', ctx);
  assert.equal(r.changed, true); assert.equal(r.status, 'producer_review');
  assert.equal(F.revalidateStage('scheduled', ctx).status, 'producer_review');
  // reconfirmation stage: estimate drops below break-even after a cost increase
  const dearer = Object.assign({}, run, { costPerKm: 2 });
  const ctx2 = { analysis: F.analyseRun(dearer, orders(8), products) };
  assert.equal(F.revalidateStage('reconfirmation', ctx2).status, 'producer_review');
  // still viable: no change
  const ok = orders(9, 'reconfirmed');
  assert.equal(F.revalidateStage('approved', { analysis: F.analyseRun(run, ok, products), reconfirmedAnalysis: F.analyseRun(run, ok, products, { onlyReconfirmed: true }) }).changed, false);
});
test('only reconfirmed orders count for final approval', () => {
  const o = Array.from({ length: 8 }, (_, i) => order(i < 3 ? 'reconfirmed' : 'submitted'));
  assert.equal(F.analyseRun(run, o, products, { onlyReconfirmed: true }).orders, 3);
});
test('packing list separates demand (submitted) from quantities to prepare (reconfirmed)', () => {
  const o = [{ items: { khalas: 2, honey: 1 }, status: 'submitted' }, { items: { khalas: 1 }, status: 'reconfirmed' }, { items: { honey: 9 }, status: 'cancelled' }];
  assert.deepEqual(F.packingList(o, products), { A: { khalas: 3 }, C: { honey: 1 } });
  assert.deepEqual(F.packingList(o, products, { onlyReconfirmed: true }), { A: { khalas: 1 } });
});
test('producer shares are shown before trip cost, per producer', () => {
  const s = F.producerShares(orders(2), products);
  assert.deepEqual(s, { A: { sales: 180, contribution: 88 }, C: { sales: 180, contribution: 62 } });
});
test('harvest plan: interest vs planning estimate; withdrawn pledges ignored', () => {
  const pl = [{ city: 'Abu Dhabi', productId: 'khalas', qty: 3 }, { city: 'Abu Dhabi', productId: 'khalas', qty: 2 }, { city: 'Abu Dhabi', productId: 'khalas', qty: 4, status: 'withdrawn' }];
  const rows = F.harvestPlan(pl, products, 50);
  assert.equal(rows[0].boxes, 5); assert.equal(rows[0].pledges, 2); assert.equal(rows[0].estBoxes, 2); assert.equal(rows[0].estOrders, 1); assert.equal(rows[0].valueAtCurrentPrice, 225);
});
test('REGRESSION: harvest handling cost applies only to converted orders', () => {
  const pl = Array.from({ length: 10 }, () => ({ city: 'Abu Dhabi', productId: 'honey', qty: 1 }));
  const rows = F.harvestPlan(pl, products, 40); // 4 expected orders, 4 boxes x 31 = 124 contribution
  const o = F.cityOpportunity(rows, 'Abu Dhabi', run);
  assert.equal(o.estOrders, 4); assert.equal(o.estContribution, 124 - 4 * 2); assert.equal(o.possible, false);
  assert.equal(F.cityOpportunity(F.harvestPlan(pl, products, 0), 'Abu Dhabi', run).possible, false);
});
test('calendar entry is TENTATIVE unless scheduled', () => {
  assert.match(F.ics(run, false), /STATUS:TENTATIVE/); assert.match(F.ics(run, false), /SUMMARY:TENTATIVE/);
  assert.match(F.ics(run, true), /STATUS:CONFIRMED/);
});
test('CSV export guards against spreadsheet formula injection', () => {
  assert.equal(F.csvCell('=1+1'), "'=1+1"); assert.equal(F.csvCell('a,b'), '"a,b"');
});
