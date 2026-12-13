// Run with: node --test tests/rescue.test.js
// Smart Rescue, Fair Share, demand aggregation and Liwa Intelligence (all on js/finance.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../js/finance.js');
const I = require('../js/intelligence.js');

const products = [
  { id: 'khalas', producerId: 'A', name: 'Khalas dates 1 kg', price: 45, unitCost: 20, packaging: 3, season: 'now', weightG: 1100 },
  { id: 'honey', producerId: 'C', name: 'Sidr honey 250 g', price: 90, unitCost: 55, packaging: 4, season: 'now', weightG: 400 },
  { id: 'sadu', producerId: 'D', name: 'Sadu key holder', price: 35, unitCost: 15, packaging: 1, season: 'now' },
  { id: 'rutab', producerId: 'A', name: 'Fresh rutab 2 kg', price: 70, unitCost: 35, packaging: 5, season: 'summer' }
];
const base = { id: 'r', city: 'Abu Dhabi', oneWayKm: 230, costPerKm: 0.6, otherFixed: 100, handling: 2, safetyPct: 10, noShowPct: 10,
  producerTravelling: false, detourKm: 0, courierPerOrder: null, status: 'collecting', date: '2027-01-16', time: '17:00', pickup: 'X' };
const run = extra => Object.assign({}, base, extra);
const six = Array.from({ length: 6 }, () => ({ items: { khalas: 2, honey: 1 }, status: 'submitted' }));
// The brief's illustrative example: journey = 15 km detour x 2 x 0.6 + 62 = 80; courier 25 x 6 = 150.
const brief = run({ journeyConfirmed: true, detourKm: 15, journeyExtra: 62, courierPerOrder: 25 });
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.005, `${a} != ${b}`);

test('Smart Rescue reproduces the illustrative table (394.20 before fulfilment)', () => {
  const c = F.compareFulfilment(brief, six, products);
  const by = m => c.options.find(o => o.mode === m);
  close(by('dedicated').contributionBefore, 394.2); close(by('dedicated').fulfilmentCost, 376); close(by('dedicated').remainingAfter, 18.2);
  close(by('journey').fulfilmentCost, 80); close(by('journey').remainingAfter, 314.2);
  close(by('courier').fulfilmentCost, 150); close(by('courier').remainingAfter, 244.2);
  assert.equal(by('dedicated').viable, false);  // 394.20 < 413.60 (376 + 10%)
  assert.equal(by('journey').viable, true); assert.equal(by('courier').viable, true);
  assert.equal(c.advice, 'switch'); assert.equal(c.best.mode, 'journey');
});
test('options that were not entered are never recommended; missing information is listed', () => {
  const c = F.compareFulfilment(run({}), six, products);
  assert.equal(c.options.find(o => o.mode === 'journey').available, false);
  assert.equal(c.options.find(o => o.mode === 'courier').available, false);
  assert.equal(c.best, null); assert.equal(c.advice, 'missing_info');
  assert.ok(c.options.flatMap(o => o.missing).some(m => /courier quote/.test(m)));
});
test('journey capacity is an operational constraint that blocks an otherwise viable option', () => {
  const c = F.compareFulfilment(Object.assign({}, brief, { journeyCapacity: 4 }), six, products);
  const j = c.options.find(o => o.mode === 'journey');
  assert.equal(j.blocked, true); assert.equal(j.viable, false); assert.equal(c.best.mode, 'courier');
});
test('courier: perishable products and missing addresses are flagged', () => {
  const c = F.compareFulfilment(brief, [{ items: { rutab: 1 }, status: 'submitted' }], products);
  const k = c.options.find(o => o.mode === 'courier');
  assert.ok(k.constraints.some(x => /cool transport/.test(x))); assert.ok(k.constraints.some(x => /address/.test(x)));
});
test('courier economics are per order: a loss-making order is not rescued by more orders', () => {
  const a = F.analyseRun(run({ fulfilment: 'courier', courierPerOrder: 40 }), [{ items: { sadu: 1 }, status: 'submitted' }], products);
  // sadu contribution 35-16-2 = 17 x 0.9 = 15.3 < 40 x 1.1
  assert.equal(a.breakEven, false); assert.equal(a.additionalOrders, null); assert.equal(a.recommendation, 'unviable_margin');
});
test('the run\'s selected mode drives analyseRun (one engine for every screen)', () => {
  const j = F.analyseRun(Object.assign({}, brief, { fulfilment: 'journey' }), six, products);
  close(j.fixed, 80); close(j.target, 88); assert.equal(j.breakEven, true);
  const legacy = F.analyseRun(run({ producerTravelling: true, detourKm: 10 }), [], products);
  close(legacy.fixed, 112); // unchanged behaviour: detour + other fixed costs
});
test('switching fulfilment is a material change: late runs go back to review and need reconfirmation', () => {
  const late = F.fulfilmentChange(Object.assign({}, brief, { status: 'approved' }), 'courier');
  assert.equal(late.status, 'producer_review'); assert.equal(late.resetReconfirmations, true); assert.match(late.note, /reconfirm/);
  const early = F.fulfilmentChange(Object.assign({}, brief, { status: 'collecting' }), 'journey');
  assert.equal(early.status, 'collecting'); assert.equal(early.resetReconfirmations, false);
  assert.equal(F.fulfilmentChange(run({}), 'courier').ok, false); // not entered
  assert.equal(F.fulfilmentChange(Object.assign({}, brief, { status: 'completed' }), 'journey').ok, false);
});
test('reaching the target never schedules: lifecycle gates are unchanged in every mode', () => {
  const r = Object.assign({}, brief, { fulfilment: 'journey' });
  const a = F.analyseRun(r, six, products), ra = F.analyseRun(r, six, products, { onlyReconfirmed: true });
  assert.equal(F.canTransition('collecting', 'scheduled', { analysis: a, reconfirmedAnalysis: ra }).ok, false);
  assert.equal(F.canTransition('producer_review', 'reconfirmation', { analysis: a, reconfirmedAnalysis: ra, stockConfirmed: false }).ok, false);
});
test('allocate(): parts always add up exactly, including rounding', () => {
  for (const [t, w] of [[100, [1, 1, 1]], [376, [3, 7, 11]], [0.05, [1, 1, 1]], [413.6, [0.3, 0.3, 0.4]]]) {
    const parts = F.allocate(t, w); assert.equal(Math.round(parts.reduce((a, b) => a + b, 0) * 100), Math.round(t * 100));
  }
  assert.deepEqual(F.allocate(100, [1, 1, 1]), [33.34, 33.33, 33.33]);
});
test('Fair Share: totals reconcile with the run; negative producers are flagged; methods differ', () => {
  const orders = [{ items: { khalas: 2, honey: 1, sadu: 1 }, status: 'submitted' }, { items: { khalas: 1, sadu: 2 }, status: 'submitted' }];
  const r = run({});
  const a = F.analyseRun(r, orders, products);
  for (const m of ['equal', 'contribution', 'quantity']) {
    const s = F.fairShare(r, orders, products, m);
    assert.ok(s.available, m);
    close(s.totals.allocated, s.shared);
    close(s.totals.remaining, a.expectedContribution - a.fixed);  // same engine, same total
  }
  const eq = F.fairShare(r, orders, products, 'equal');
  assert.ok(eq.rows.some(x => x.negative), 'small producer should go negative on an equal split of a 376 trip');
  assert.notDeepEqual(eq.rows.map(x => x.allocated), F.fairShare(r, orders, products, 'contribution').rows.map(x => x.allocated));
});
test('Fair Share: weight needs every weight; manual needs 100%', () => {
  const orders = [{ items: { khalas: 1, sadu: 1 }, status: 'submitted' }];
  const w = F.fairShare(run({}), orders, products, 'weight'); assert.equal(w.available, false); assert.match(w.reason, /Weight is missing/);
  assert.equal(F.fairShare(run({}), orders, products, 'manual', { manual: { A: 50, D: 40 } }).available, false);
  const m = F.fairShare(run({}), orders, products, 'manual', { manual: { A: 70, D: 30 } });
  assert.ok(m.available); close(m.totals.allocated, m.shared);
});
test('demand: wishes and harvest pledges aggregate by city and category; withdrawn ignored; never orders', () => {
  const pledges = [
    { kind: 'wish', city: 'Dubai', category: 'rutab', qty: 2, window: 'summer', status: 'interest' },
    { kind: 'wish', city: 'Dubai', category: 'rutab', qty: 3, window: 'summer', status: 'interest', priceHint: 60 },
    { city: 'Dubai', productId: 'rutab', qty: 1, status: 'interest' },
    { kind: 'wish', city: 'Al Ain', category: 'craft', qty: 4, window: 'now', status: 'interest' },
    { kind: 'wish', city: 'Al Ain', category: 'craft', qty: 9, window: 'now', status: 'withdrawn' }
  ];
  const rows = F.demandPlan(pledges, products, 50);
  const d = rows.find(r => r.city === 'Dubai' && r.category === 'rutab');
  assert.equal(d.boxes, 6); assert.equal(d.wishes, 2); assert.equal(d.harvest, 1); assert.equal(d.estBoxes, 3); assert.equal(d.priceHintMedian, 60);
  assert.equal(rows.find(r => r.city === 'Al Ain').boxes, 4);
  // harvest planning ignores wishes, so the two features never double count
  assert.equal(F.harvestPlan(pledges, products, 100).reduce((t, r) => t + r.boxes, 0), 1);
});
test('demand opportunity uses catalogue margins and says when nobody offers a category', () => {
  const rows = F.demandPlan([{ kind: 'wish', city: 'Al Ain', category: 'syrup', qty: 5, window: 'now', status: 'interest' }], products, 100);
  const o = F.demandOpportunity(rows, 'Al Ain', products, base, { conversionPct: 100 });
  assert.equal(o.possible, false); assert.ok(o.missing.some(m => /No participating producer offers date syrup/.test(m)));
});
test('Intelligence: rescue, review-ready, seasonal and emerging demand, each with reasons', () => {
  const db = {
    products, producers: [],
    runs: [Object.assign({}, brief, { id: 'auh' }), run({ id: 'aan', city: 'Al Ain' })],
    reservations: six.map((o, i) => Object.assign({ id: 'a' + i, runId: 'auh' }, o)).concat(
      Array.from({ length: 12 }, (_, i) => ({ id: 'b' + i, runId: 'aan', items: { honey: 2, khalas: 2 }, status: 'submitted' }))),
    pledges: [{ kind: 'wish', city: 'Dubai', category: 'honey', qty: 10, window: 'now', status: 'interest' },
      { city: 'Al Ain', productId: 'rutab', qty: 6, status: 'interest' }]
  };
  const out = I.recommend(db, { conversionPct: 50 });
  const k = (city, kind) => out.recs.find(r => r.city === city && r.kind === kind);
  const rescue = k('Abu Dhabi', 'rescue');
  assert.ok(rescue, JSON.stringify(out.recs.map(r => r.headline)));
  assert.equal(rescue.action.mode, 'journey'); assert.ok(rescue.why.length >= 2);
  assert.ok(k('Al Ain', 'ready_review'));
  assert.ok(k('Al Ain', 'seasonal') && k('Al Ain', 'seasonal').why.some(w => /reconfirm/.test(w)));
  const dubai = out.recs.find(r => r.city === 'Dubai');
  assert.ok(dubai && ['propose', 'emerging'].includes(dubai.kind) && dubai.why[0].includes('not an order'));
  assert.equal(out.next.kind, 'ready_review'); // highest-ranked action first
  assert.ok(out.products[0].reserved > 0);
});
test('Intelligence: no fulfilment alternatives entered means "missing info", never an invented rescue', () => {
  const db = { products, producers: [], runs: [run({ id: 'x' })], reservations: six.slice(0, 2).map((o, i) => Object.assign({ id: 'c' + i, runId: 'x' }, o)), pledges: [] };
  const r = I.recommend(db).recs[0];
  assert.equal(r.kind, 'missing_info'); assert.ok(r.missing.length >= 2);
});
