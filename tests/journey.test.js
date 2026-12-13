// Run with: node --test tests/journey.test.js
// Visitor-experience rules (js/journey.js). They must only re-present js/finance.js results.
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../js/finance.js');
const J = require('../js/journey.js');

const products = [
  { id: 'khalas', producerId: 'A', name: 'Khalas dates 1 kg', price: 45, unitCost: 20, packaging: 3 },
  { id: 'stuffed', producerId: 'A', name: 'Almond-stuffed dates', price: 40, unitCost: 22, packaging: 3 },
  { id: 'honey', producerId: 'C', name: 'Sidr honey 250 g', price: 90, unitCost: 55, packaging: 4 }
];
const run = { id: 'r', city: 'Abu Dhabi', oneWayKm: 230, costPerKm: 0.6, otherFixed: 100, handling: 2, safetyPct: 10, noShowPct: 10,
  producerTravelling: false, detourKm: 0, courierPerOrder: null, date: '2027-01-16', time: '17:00', pickup: 'X', status: 'collecting' };
const orders = n => Array.from({ length: n }, () => ({ items: { khalas: 2, honey: 1 }, status: 'submitted' }));

test('journey percentage comes from the finance engine (floor, never overstated)', () => {
  for (const n of [0, 1, 3, 6, 7]) {
    const a = F.analyseRun(run, orders(n), products), j = J.journeyState(run, a);
    assert.equal(j.pct, Math.floor(a.progress * 100 + 1e-9));
    assert.equal(j.progress, a.progress);
    assert.equal(j.orders, a.orders);
  }
});
test('6 orders = 95% (394.20 / 413.60) is "approaching", not reached; marker before the gate', () => {
  const j = J.journeyState(run, F.analyseRun(run, orders(6), products));
  assert.equal(j.pct, 95); assert.equal(j.key, 'approaching');
  assert.ok(j.markerT < J.GATE); assert.equal(j.needsProducer, true); assert.equal(j.needsReconfirm, true);
});
test('reaching 100% does NOT confirm delivery: van stops at the gate, city not lit', () => {
  const a = F.analyseRun(run, orders(7), products); assert.ok(a.breakEven);
  const j = J.journeyState(run, a);
  assert.equal(j.key, 'target_reached'); assert.match(j.label, /awaiting producer review/);
  assert.equal(j.markerT, J.GATE); assert.equal(j.cityLit, false); assert.equal(j.confirmedDelivery, false); assert.equal(j.gateOpen, false);
  assert.match(J.nextStepText(j), /Nothing is confirmed/);
});
test('only lifecycle stages move the van past the gate; only scheduling lights the city', () => {
  const a = F.analyseRun(run, orders(8), products);
  const at = s => J.journeyState(Object.assign({}, run, { status: s }), a);
  assert.equal(at('producer_review').markerT, J.GATE);
  assert.ok(at('reconfirmation').markerT > J.GATE && at('reconfirmation').gateOpen);
  assert.equal(at('approved').cityLit, false);
  assert.equal(at('scheduled').cityLit, true); assert.equal(at('scheduled').confirmedDelivery, true);
  assert.equal(at('approved').needsReconfirm, false); assert.equal(at('reconfirmation').needsReconfirm, true);
});
test('a late-stage run that is no longer viable is not drawn past the gate', () => {
  const a = F.analyseRun(run, orders(2), products);
  const j = J.journeyState(Object.assign({}, run, { status: 'reconfirmation' }), a);
  assert.ok(j.markerT < J.GATE); assert.equal(j.gateOpen, false);
});
test('cancelled and completed states are honest', () => {
  const a = F.analyseRun(run, orders(8), products);
  assert.equal(J.journeyState(Object.assign({}, run, { status: 'cancelled' }), a).key, 'cancelled');
  assert.equal(J.journeyState(Object.assign({}, run, { status: 'cancelled' }), a).open, false);
  assert.equal(J.journeyState(Object.assign({}, run, { status: 'completed' }), a).label, 'Completed');
});
test('shared-database public progress (no costs) is enough to draw the journey', () => {
  const j = J.journeyState(run, { orders: 3, progress: 0.42, breakEven: false, additionalOrders: 4 });
  assert.equal(j.pct, 42); assert.equal(j.additionalOrders, 4); assert.equal(j.key, 'collecting');
});
test('box: distinct producers counted by producer ID, not by product', () => {
  const s = J.boxSummary({ khalas: 2, stuffed: 1, honey: 1 }, products);
  assert.equal(s.items, 4); assert.equal(s.producers, 2); assert.deepEqual(s.producerIds.sort(), ['A', 'C']);
  assert.equal(J.boxSummary({ khalas: 3, stuffed: 2 }, products).producers, 1);
});
test('box: total equals the finance engine sales figure; zero and unknown lines ignored', () => {
  const cart = { khalas: 2, honey: 1, stuffed: 0, ghost: 3 };
  const s = J.boxSummary(cart, products);
  assert.equal(s.total, F.orderFigures(cart, products, 0).sales); assert.equal(s.total, 180);
  assert.equal(s.lines.length, 2); assert.equal(s.items, 3);
  assert.equal(J.boxSummary({}, products).total, 0); assert.equal(J.boxSummary({}, products).producers, 0);
});
test('box: fill uses the same 30-item cap as LF.validateItems', () => {
  assert.equal(J.boxSummary({ khalas: 15 }, products).fill, 0.5);
  assert.ok(F.validateItems({ khalas: 20, honey: 11 }, products).some(e => /30 items/.test(e)));
});
test('product illustrations are chosen by name, with a neutral fallback', () => {
  assert.equal(J.productKind('Khalas dates, 1 kg box'), 'dates'); assert.equal(J.productKind('Fresh rutab, 2 kg'), 'rutab');
  assert.equal(J.productKind('Sidr honey'), 'honey'); assert.equal(J.productKind('Dibs (date syrup)'), 'syrup');
  assert.equal(J.productKind('Sadu-woven key holder'), 'craft'); assert.equal(J.productKind('Camel milk soap'), 'gift');
});
test('harvest calendar stage by month (calendar guide, not a farm report)', () => {
  const m = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(J.harvestStageIndex);
  assert.deepEqual(m, [0, 1, 1, 1, 2, 3, 4, 4, 0, 0, 0, 0]);
  assert.equal(J.HARVEST_STAGES.length, 5);
  assert.match(J.pledgeStatusText('interest'), /not an order/);
});
test('references: 8-character code, lookup is case-insensitive and needs 6+ characters', () => {
  const list = [{ id: '3f9a1c2b-0000-4000-8000-000000000000' }, { id: 'abcdef12-0000-4000-8000-000000000000' }];
  assert.equal(J.refOf(list[0].id), '3F9A1C2B');
  assert.equal(J.findByRef(list, ' 3f9a1c2b ').id, list[0].id);
  assert.equal(J.findByRef(list, 'abc'), null); assert.equal(J.findByRef(list, 'ZZZZZZZZ'), null);
});
test('share text shows progress and status only, never costs, and says nothing is due now', () => {
  const a = F.analyseRun(run, orders(3), products), j = J.journeyState(run, a);
  const t = J.shareText(run, j, 'https://example.org/#run=r');
  assert.match(t, new RegExp(j.pct + '%')); assert.match(t, /Nothing to pay now/); assert.match(t, /#run=r/);
  assert.doesNotMatch(t, /413|376|margin|cost/i);
});
