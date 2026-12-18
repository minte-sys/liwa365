// Run with: node --test tests/v08.test.js
// v0.8 rules without a browser: the trip maker (same engine as Smart Rescue), private links and the pickup card.
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../js/finance.js');
const J = require('../js/journey.js');
const D = require('../data/demo.js');

const dxb = D.runs.find(r => r.id === 'demo-dxb'), auh = D.runs.find(r => r.id === 'demo-auh');
const withMine = (runId, items, extra = []) => D.reservations.filter(r => r.runId === runId).concat([{ id: 'me', runId, items, status: 'submitted' }], extra);

test('trip maker: 1 x Khalas on the demo Dubai run -> one Sidr honey from another maker closes the gap (79% -> 100%)', () => {
  const t = F.tripMaker(dxb, withMine('demo-dxb', { 'demo-khalas': 1 }), D.products, 'me');
  assert.equal(t.product.id, 'demo-honey'); assert.equal(t.beforePct, 79); assert.equal(t.afterPct, 100);
  assert.equal(t.oldTotal, 45); assert.equal(t.newTotal, 135); assert.equal(t.addPrice, 90);
  assert.notEqual(t.producerId, 'demo-farm-a');
});
test('trip maker agrees with Smart Rescue: adding the suggested item makes the current option viable, without it it is not', () => {
  const orders = withMine('demo-dxb', { 'demo-khalas': 1 }), now = D.products.filter(p => p.season === 'now');
  const t = F.tripMaker(dxb, orders, D.products, 'me');
  assert.equal(F.compareFulfilment(dxb, orders, now).current.viable, false);
  const after = orders.map(o => (o.id === 'me' ? Object.assign({}, o, { items: { 'demo-khalas': 1, [t.product.id]: 1 } }) : o));
  assert.equal(F.compareFulfilment(dxb, after, now).current.viable, true);
});
test('trip maker never changes the orders it is given', () => {
  const orders = withMine('demo-dxb', { 'demo-khalas': 1 }), copy = JSON.stringify(orders);
  F.tripMaker(dxb, orders, D.products, 'me'); assert.equal(JSON.stringify(orders), copy);
});
test('trip maker picks the cheapest item that closes the gap, and only from makers not already in the box', () => {
  const t = F.tripMaker(dxb, withMine('demo-dxb', { 'demo-khalas': 2 }), D.products, 'me');
  assert.equal(t.product.id, 'demo-dibs'); // stuffed dates would also close it but come from the same farm
  assert.equal(t.alternatives, 2);
});
test('trip maker returns null when it does not apply', () => {
  assert.equal(F.tripMaker(auh, withMine('demo-auh', { 'demo-khalas': 1 }), D.products, 'me'), null, 'one item cannot close the Abu Dhabi gap');
  assert.equal(F.tripMaker(dxb, withMine('demo-dxb', { 'demo-khalas': 1 }, [{ id: 'x', items: { 'demo-honey': 3 }, status: 'submitted' }]), D.products, 'me'), null, 'target already reached');
  assert.equal(F.tripMaker(Object.assign({}, dxb, { status: 'reconfirmation' }), withMine('demo-dxb', { 'demo-khalas': 1 }), D.products, 'me'), null, 'run no longer open');
  const cancelled = withMine('demo-dxb', { 'demo-khalas': 1 }); cancelled[cancelled.length - 1].status = 'cancelled';
  assert.equal(F.tripMaker(dxb, cancelled, D.products, 'me'), null, 'cancelled reservation');
  assert.equal(F.tripMaker(dxb, withMine('demo-dxb', { 'demo-khalas': 1 }), D.products.map(p => (p.id === 'demo-honey' ? Object.assign({}, p, { stock: 0 }) : p)), 'me'), null, 'honey out of stock');
});
test('private link: round trip keeps ID, key, items and mode; language is optional', () => {
  const m = { id: '3f9a1c2b-0000-4000-8000-000000000000', tok: 'ab12'.repeat(12), items: { 'demo-khalas': 2, 'p x': 1 } };
  const u = J.keepLink('https://example.org/liwa365/', 'pilot', m, 'ar');
  assert.match(u, /^https:\/\/example\.org\/liwa365\/\?mode=pilot&lang=ar#keep=/);
  assert.deepEqual(J.parseKeep(u), { id: m.id, tok: m.tok, items: m.items, mode: 'pilot' });
  assert.deepEqual(J.parseKeep('#keep=' + m.id + '~' + m.tok), { id: m.id, tok: m.tok, items: {}, mode: null });
});
test('private link: broken input is refused', () => {
  for (const bad of ['', '3F9A1C2B', '#keep=abc', '#keep=abc~not-hex!', '#keep=~' + 'a'.repeat(48), '#keep=x~abc']) assert.equal(J.parseKeep(bad), null, bad);
});
test('in-app browsers are recognised (best effort); Safari and Chrome are not', () => {
  assert.ok(J.inAppBrowser('Mozilla/5.0 (iPhone) Mobile/15E148 Instagram 300.0'));
  assert.ok(J.inAppBrowser('Mozilla/5.0 (Linux; Android 14; wv) Telegram-Android/11'));
  assert.ok(J.inAppBrowser('Mozilla/5.0 (Linux; Android 14; SM-S911B Build/UP1A; wv) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36'));
  assert.ok(!J.inAppBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1'));
  assert.ok(!J.inAppBrowser('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36'));
});
test('pickup card: "confirmed" only when the run is scheduled and the buyer reconfirmed', () => {
  const st = (r, run) => J.pickupState(r && { status: r }, { status: run });
  assert.equal(st('submitted', 'collecting').confirmed, false); assert.match(st('submitted', 'collecting').text, /^Not yet\./);
  assert.equal(st('submitted', 'reconfirmation').key, 'your_turn');
  assert.equal(st('reconfirmed', 'reconfirmation').key, 'waiting_org');
  assert.equal(st('reconfirmed', 'approved').confirmed, false);
  assert.equal(st('reconfirmed', 'scheduled').confirmed, true);
  assert.equal(st('submitted', 'scheduled').confirmed, false);
  assert.equal(st('cancelled', 'scheduled').key, 'cancelled');
  assert.equal(st('submitted', 'cancelled').key, 'run_cancelled');
});

// ---------------- v0.8.1 ----------------
test('order deadline: 3 days before the run at 23:59 UAE time, counted in UAE days', () => {
  const r = { status: 'collecting', date: '2027-01-16' };
  assert.equal(J.orderCutoff(r), '2027-01-13');
  assert.equal(J.cutoffState(r, new Date('2026-12-17T10:00:00Z')).text, 'Orders close in 27 days');
  assert.equal(J.cutoffState(r, new Date('2027-01-12T10:00:00Z')).text, 'Orders close tomorrow');
  assert.equal(J.cutoffState(r, new Date('2027-01-13T19:59:00Z')).key, 'today');   // 23:59 in the UAE
  assert.equal(J.cutoffState(r, new Date('2027-01-13T20:00:30Z')).key, 'passed');  // 00:00 next day in the UAE
});
test('order deadline: a run\'s own ordersClose date wins; no countdown once the run stops taking reservations', () => {
  assert.equal(J.orderCutoff({ date: '2027-01-16', ordersClose: '2027-01-10' }), '2027-01-10');
  for (const status of ['reconfirmation', 'approved', 'scheduled', 'completed', 'cancelled']) assert.equal(J.cutoffState({ status, date: '2027-01-16' }, new Date('2026-12-17')), null, status);
  assert.equal(J.cutoffState({ status: 'collecting' }, new Date()), null, 'no date');
});
test('rutab reminder: next 1 July 09:00 UAE, calendar file with alarm, WhatsApp note to yourself, says it is not an order', () => {
  assert.equal(J.seasonStart(new Date('2026-12-17T10:00:00Z')).toISOString(), '2027-07-01T05:00:00.000Z');
  assert.equal(J.seasonStart(new Date('2027-07-02T10:00:00Z')).toISOString(), '2028-07-01T05:00:00.000Z');
  const r = J.seasonReminder({ id: 'demo-rutab2', name: 'Fresh rutab, 2 kg' }, 'Dubai', 'https://example.org/#product=demo-rutab2', new Date('2026-12-17T10:00:00Z'));
  assert.match(r.ics, /DTSTART:20270701T050000Z/); assert.match(r.ics, /BEGIN:VALARM/); assert.match(r.ics, /not an order/);
  assert.match(r.whatsapp, /^https:\/\/wa\.me\/\?text=/); assert.match(decodeURIComponent(r.whatsapp), /to Dubai: https:\/\/example\.org/);
});
