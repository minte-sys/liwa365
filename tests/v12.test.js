// Run with: node --test tests/v12.test.js
// v1.2 innovations: The Missing Piece (verified combinations) and Invisible Passenger (existing journey checks).
const test = require('node:test');
const assert = require('node:assert/strict');
const LF = require('../js/finance.js');
const D = require('../data/demo.js');

const clone = x => JSON.parse(JSON.stringify(x));
const dxb = () => clone(D.runs.find(r => r.id === 'demo-dxb'));
const resOf = id => clone(D.reservations.filter(r => r.runId === id));
const products = () => clone(D.products);
const viableWith = (run, orders, prods) => LF.compareFulfilment(run, orders, prods.filter(p => p.season === 'now')).current.viable;

test('Missing Piece (new reservation): every option, when actually added, reaches the target; the run is not reached before', () => {
  const run = dxb(), orders = resOf(run.id), P = products();
  const r = LF.missingPiece(run, orders, P, {});
  assert.equal(r.state, 'options'); assert.ok(r.options.length >= 1 && r.options.length <= 3);
  assert.equal(viableWith(run, orders, P), false);
  for (const o of r.options) {
    assert.ok(viableWith(run, orders.concat([{ id: 'x', items: o.items, status: 'submitted' }]), P), JSON.stringify(o.items));
    assert.equal(o.afterPct, 100);
  }
});
test('Missing Piece (add to my reservation): handling is not charged twice; options verified on the same reservation', () => {
  const run = dxb(), P = products(), mine = { id: 'm1', runId: run.id, items: { 'demo-khalas': 1 }, status: 'submitted' };
  const orders = resOf(run.id).concat([mine]);
  const r = LF.missingPiece(run, orders, P, { orderId: 'm1' });
  assert.equal(r.state, 'options'); assert.equal(r.beforePct, 79);
  for (const o of r.options) {
    const items = Object.assign({}, mine.items); for (const [id, q] of Object.entries(o.items)) items[id] = (items[id] || 0) + q;
    assert.ok(viableWith(run, orders.map(x => (x.id === 'm1' ? Object.assign({}, x, { items }) : x)), P));
    assert.equal(o.newBoxTotal, 45 + o.addSpend);
  }
  // Adding to an existing order must be at least as cheap as making a separate new order (no second handling cost)
  const sep = LF.missingPiece(run, orders, P, {});
  assert.ok(r.options[0].addSpend <= sep.options[0].addSpend);
});
test('Missing Piece: minimal (removing one unit breaks it) and sorted by extra spend', () => {
  const run = dxb(), orders = resOf(run.id), P = products();
  const r = LF.missingPiece(run, orders, P, {});
  for (let i = 1; i < r.options.length; i++) assert.ok(r.options[i - 1].addSpend <= r.options[i].addSpend);
  for (const o of r.options) for (const id of Object.keys(o.items)) {
    const less = Object.assign({}, o.items); less[id] -= 1; if (!less[id]) delete less[id];
    if (Object.keys(less).length) assert.equal(viableWith(run, orders.concat([{ id: 'x', items: less, status: 'submitted' }]), P), false, JSON.stringify(less));
  }
});
test('Missing Piece: known stock is respected (stock minus what reservations already hold)', () => {
  const run = dxb(), orders = resOf(run.id), P = products();
  P.forEach(p => { p.stock = 0; }); P.find(p => p.id === 'demo-khalas').stock = 3; // 2 already reserved -> 1 left
  const r = LF.missingPiece(run, orders, P, {});
  for (const o of r.options) { assert.deepEqual(Object.keys(o.items), ['demo-khalas']); assert.ok(o.items['demo-khalas'] <= 1); }
  assert.equal(r.state, 'none'); // one khalas is not enough
});
test('Missing Piece: products that lose money never help; if nothing works it says so honestly', () => {
  const run = dxb(), orders = resOf(run.id), P = products();
  P.forEach(p => { p.unitCost = p.price; }); // every item now has a negative contribution
  const r = LF.missingPiece(run, orders, P, {});
  assert.equal(r.state, 'none'); assert.equal(r.options.length, 0);
});
test('Missing Piece: nothing is suggested when the run already reaches its target or is closed', () => {
  const run = dxb(), P = products(), orders = resOf(run.id).concat([{ id: 'big', items: { 'demo-honey': 3 }, status: 'submitted' }]);
  assert.equal(LF.missingPiece(run, orders, P, {}).state, 'reached');
  assert.equal(LF.missingPiece(Object.assign(run, { status: 'approved' }), orders, P, {}).state, 'closed');
});
test('Missing Piece: journey capacity is a hard limit for a new reservation but not for adding to an existing one', () => {
  const run = dxb(), P = products(), orders = resOf(run.id);
  run.journeyCapacity = orders.length; // full: a new order would exceed it
  assert.equal(LF.missingPiece(run, orders, P, {}).state, 'none');
  const mine = { id: 'm1', runId: run.id, items: { 'demo-khalas': 1 }, status: 'submitted' };
  run.journeyCapacity = orders.length + 1;
  assert.equal(LF.missingPiece(run, orders.concat([mine]), P, { orderId: 'm1' }).state, 'options');
});
test('Missing Piece: customer-facing result contains no costs or margins, and the input is not changed', () => {
  const run = dxb(), orders = resOf(run.id), P = products(), before = JSON.stringify([run, orders, P]);
  const r = LF.missingPiece(run, orders, P, {});
  const txt = JSON.stringify(r);
  assert.ok(!/unitCost|packaging|margin|contribution|remaining|target|fixed|safety/i.test(txt), txt.slice(0, 200));
  assert.equal(JSON.stringify([run, orders, P]), before);
});
test('Invisible Passenger: only incremental costs, and the dedicated trip is far dearer for the same orders', () => {
  const run = dxb(), orders = resOf(run.id), P = products().filter(p => p.season === 'now');
  const c = LF.compareFulfilment(run, orders, P), j = c.options.find(o => o.mode === 'journey'), d = c.options.find(o => o.mode === 'dedicated');
  assert.equal(j.fulfilmentCost, Math.round((15 * 2 * 0.6 + 100) * 100) / 100); // detour both ways + other fixed (no journey extra entered)
  assert.equal(d.fulfilmentCost, 340 * 2 * 0.6 + 100);
  assert.ok(d.fulfilmentCost > j.fulfilmentCost);
});
test('Invisible Passenger: capacity, cool transport and date are checked; incomplete details are listed', () => {
  const run = dxb(), P = products(), orders = resOf(run.id);
  Object.assign(run, { journeyCapacity: null, journeyDate: null, journeyExtra: null }); // a journey declared with details still missing
  let k = LF.journeyCheck(run, orders, P);
  assert.equal(k.declared, true); assert.equal(k.ready, false);
  assert.ok(k.todo.some(t => /how many orders/i.test(t)) && k.todo.some(t => /departure date/i.test(t)));
  Object.assign(run, { journeyCapacity: 1, journeyExtra: 20, journeyDate: '2027-01-29' });
  k = LF.journeyCheck(run, orders, P); assert.ok(k.blocks.some(b => /space for 1/.test(b)));
  const c = LF.compareFulfilment(run, orders, P.filter(p => p.season === 'now')).options.find(o => o.mode === 'journey');
  assert.equal(c.blocked, true); assert.equal(c.viable, false); // capacity cannot be exceeded
  run.journeyCapacity = 10; run.journeyDate = '2027-02-02';
  assert.ok(LF.compareFulfilment(run, orders, P.filter(p => p.season === 'now')).options.find(o => o.mode === 'journey').blocked, 'journey after the pickup date');
  run.journeyDate = '2027-01-29';
  k = LF.journeyCheck(run, orders, P); assert.equal(k.ready, true); assert.equal(k.spaceLeft, 8);
});
test('Invisible Passenger: fresh products block a journey without cool transport', () => {
  const run = dxb(), P = products(), orders = [{ id: 'f', items: { 'demo-rutab2': 1 }, status: 'submitted' }];
  P.find(p => p.id === 'demo-rutab2').season = 'now';
  run.journeyCool = false;
  const j = LF.compareFulfilment(run, orders, P.filter(p => p.season === 'now')).options.find(o => o.mode === 'journey');
  assert.equal(j.blocked, true);
});
test('Invisible Passenger: when the journey is withdrawn the run cannot stay on it (re-assessed as dedicated)', () => {
  const run = dxb(); run.fulfilment = 'journey'; run.status = 'reconfirmation';
  run.journeyConfirmed = false; run.producerTravelling = false;
  assert.equal(LF.modeAvailable(run, 'journey'), false);
  const ch = LF.fulfilmentChange(run, 'dedicated');
  assert.equal(ch.ok, true); assert.equal(ch.status, 'producer_review'); assert.equal(ch.resetReconfirmations, true);
});

/* ---------------- Phase 2: contribution visualised + What-if simulator ---------------- */
const NOW = () => products().filter(p => p.season === 'now');
test('Contribution: with/without uses the same engine; "made_it" only when the box really closes the gap', () => {
  const run = dxb(), mine = { id: 'm1', runId: run.id, items: { 'demo-khalas': 1, 'demo-honey': 1 }, status: 'submitted' };
  const c = LF.contribution(run, resOf(run.id).concat([mine]), NOW(), 'm1');
  assert.equal(c.kind, 'made_it'); assert.equal(c.withoutPct, 65); assert.equal(c.withPct, 100);
  assert.equal(c.withoutPct, Math.floor(LF.analyseRun(run, resOf(run.id), NOW()).progress * 100 + 1e-9));
  const small = LF.contribution(run, resOf(run.id).concat([{ id: 'm2', items: { 'demo-khalas': 1 }, status: 'submitted' }]), NOW(), 'm2');
  assert.equal(small.kind, 'closer'); assert.equal(small.withPct, 79);
});
test('Contribution: honest "already" when the run was at its target without this box', () => {
  const run = dxb(), big = { id: 'b', items: { 'demo-honey': 3 }, status: 'submitted' }, mine = { id: 'm1', items: { 'demo-khalas': 1 }, status: 'submitted' };
  const c = LF.contribution(run, resOf(run.id).concat([big, mine]), NOW(), 'm1');
  assert.equal(c.kind, 'already'); assert.equal(c.withoutViable, true);
  assert.equal(LF.contribution(run, resOf(run.id), NOW(), 'nope'), null);
  const cancelled = LF.contribution(run, resOf(run.id).concat([Object.assign({}, mine, { status: 'cancelled' })]), NOW(), 'm1');
  assert.equal(cancelled, null);
});
test('Simulator: no input = the live numbers; never changes its inputs', () => {
  const run = dxb(), orders = resOf(run.id), P = NOW(), before = JSON.stringify([run, orders, P]);
  const s = LF.simulate(run, orders, P, {});
  assert.equal(s.pct, Math.floor(LF.analyseRun(run, orders, P).progress * 100 + 1e-9));
  LF.simulate(run, orders, P, { extraOrders: 9, pricePct: 20, costPerKm: 0.1, safetyPct: 0, mode: 'dedicated' });
  assert.equal(JSON.stringify([run, orders, P]), before);
});
test('Simulator: extra similar orders and higher prices move the run up; higher costs move it down; values are clamped', () => {
  const run = dxb(), orders = resOf(run.id), P = NOW(), base = LF.simulate(run, orders, P, {}).pct;
  assert.ok(LF.simulate(run, orders, P, { extraOrders: 2 }).pct > base);
  assert.ok(LF.simulate(run, orders, P, { pricePct: 20 }).pct > base);
  assert.ok(LF.simulate(run, orders, P, { costPerKm: 3 }).pct <= base);
  const c = LF.simulate(run, orders, P, { extraOrders: 999, pricePct: 900, safetyPct: -5 });
  assert.equal(c.extraOrders, 50); assert.equal(c.pricePct, 50); assert.equal(c.analysis.safetyAmount, 0);
  const ded = LF.simulate(run, orders, P, { mode: 'dedicated' });
  assert.equal(ded.mode, 'dedicated'); assert.ok(ded.analysis.target > LF.simulate(run, orders, P, { mode: 'journey' }).analysis.target);
  const noQuote = Object.assign(dxb(), { courierPerOrder: null });
  assert.equal(LF.simulate(noQuote, orders, P, { mode: 'courier' }).available, false);
  assert.equal(LF.simulate(noQuote, orders, P, { mode: 'courier' }).viable, false);
});
