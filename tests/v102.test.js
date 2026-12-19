// Run with: node --test tests/v102.test.js
// v1.0.2 "Stay connected": one next step per reservation, and calendar files that are valid, honest and private.
const test = require('node:test');
const assert = require('node:assert/strict');
const J = require('../js/journey.js');

const base = { id: 'demo-dxb', city: 'Dubai', pickup: 'Al Barsha pickup point (fictional)', date: '2027-01-30', time: '18:00' };
const run = s => Object.assign({}, base, { status: s });
const NOW = new Date('2027-01-20T10:00:00+04:00');
const TOKEN = 'tok_SECRET_9f8e7d';
const PRIVATE = `https://minte-sys.github.io/liwa365/index.html#keep=abc~${TOKEN}~x:1`;
const lines = [{ qty: 2, name: 'Khalas dates, 1 kg box' }];

function valid(ics) {
  const L = ics.split('\r\n');
  assert.equal(L[0], 'BEGIN:VCALENDAR'); assert.equal(L[L.length - 1], 'END:VCALENDAR');
  for (const k of ['VERSION:2.0', 'BEGIN:VEVENT', 'END:VEVENT', 'BEGIN:VALARM', 'END:VALARM']) assert.ok(L.includes(k), k);
  for (const k of ['UID:', 'DTSTAMP:', 'DTSTART:', 'DTEND:', 'SUMMARY:', 'DESCRIPTION:']) assert.ok(L.some(l => l.startsWith(k)), k);
  assert.ok(L.filter(l => /^DT(START|END|STAMP):/.test(l)).every(l => /:\d{8}T\d{6}Z$/.test(l)), 'times must be UTC (Z)');
  assert.ok(!/\n(?!$)/.test(ics.replace(/\r\n/g, '')), 'no bare newlines');
  return L;
}

test('Next step follows the run and the reservation, one key each', () => {
  assert.equal(J.followUp({ status: 'submitted' }, run('collecting'), NOW).key, 'check');
  assert.equal(J.followUp({ status: 'submitted' }, run('collecting'), NOW).date, '2027-01-27');
  assert.equal(J.followUp({ status: 'submitted' }, run('collecting'), new Date('2027-01-27T19:00:00+04:00')).key, 'wait');
  assert.equal(J.followUp({ status: 'submitted' }, run('reconfirmation'), NOW).key, 'reconfirm');
  assert.equal(J.followUp({ status: 'reconfirmed' }, run('reconfirmation'), NOW).key, 'wait');
  assert.equal(J.followUp({ status: 'reconfirmed' }, run('approved'), NOW).key, 'wait_details');
  assert.equal(J.followUp({ status: 'reconfirmed' }, run('scheduled'), NOW).key, 'pickup');
  assert.equal(J.followUp({ status: 'submitted' }, run('scheduled'), NOW).key, 'ask_org');
  assert.equal(J.followUp({ status: 'cancelled' }, run('collecting'), NOW), null);
  assert.equal(J.followUp({ status: 'submitted' }, run('cancelled'), NOW), null);
  assert.equal(J.followUp({ status: 'reconfirmed' }, run('completed'), NOW), null);
});

test('Pickup entry only with a real date, time and place: missing time, missing place or proposed run give none', () => {
  const ok = { status: 'reconfirmed' };
  assert.ok(J.pickupReminder(run('scheduled'), ok, lines, PRIVATE, 'en', NOW));
  assert.equal(J.pickupReminder(Object.assign(run('scheduled'), { time: '' }), ok, lines, PRIVATE, 'en', NOW), null);
  assert.equal(J.pickupReminder(Object.assign(run('scheduled'), { pickup: ' ' }), ok, lines, PRIVATE, 'en', NOW), null);
  assert.equal(J.pickupReminder(Object.assign(run('scheduled'), { proposed: true }), ok, lines, PRIVATE, 'en', NOW), null);
  assert.equal(J.pickupReminder(run('approved'), ok, lines, PRIVATE, 'en', NOW), null);
  assert.equal(J.pickupReminder(run('scheduled'), { status: 'submitted' }, lines, PRIVATE, 'en', NOW), null);
  assert.equal(J.followUp(ok, Object.assign(run('scheduled'), { time: '' }), NOW).key, 'wait_details');
});

test('Pickup .ics: valid, UAE time converted to UTC, confirmed, place and items, alarm 2 hours before', () => {
  const c = J.pickupReminder(run('scheduled'), { status: 'reconfirmed' }, lines, PRIVATE, 'en', NOW);
  const L = valid(c.ics);
  assert.ok(L.includes('DTSTART:20270130T140000Z'), '18:00 UAE = 14:00 UTC');
  assert.ok(L.includes('DTEND:20270130T150000Z'));
  assert.ok(L.includes('STATUS:CONFIRMED'));
  assert.ok(L.includes('LOCATION:Al Barsha pickup point (fictional)'));
  assert.ok(L.includes('TRIGGER:-PT2H'));
  assert.match(c.ics, /2 × Khalas dates\\, 1 kg box/);
  assert.match(c.ics, /Pay on pickup/);
  assert.equal(c.file, 'liwa-run-demo-dxb-pickup.ics');
});

test('"Check this run" .ics: 18:00 UAE on the day orders close, tentative, says it is not a pickup', () => {
  const c = J.checkRunReminder(run('collecting'), PRIVATE, 'en', NOW);
  const L = valid(c.ics);
  assert.ok(L.includes('DTSTART:20270127T140000Z'));
  assert.ok(L.includes('STATUS:TENTATIVE'));
  assert.ok(!L.some(l => l.startsWith('LOCATION:')), 'no pickup place in a check reminder');
  assert.match(c.ics, /not a pickup and nothing is confirmed/);
  assert.match(c.ics, /Liwa365 sends no messages/);
});

test('No token, private link or reference in any calendar file: only the public #run= link', () => {
  for (const c of [J.checkRunReminder(run('collecting'), PRIVATE, 'en', NOW), J.pickupReminder(run('scheduled'), { status: 'reconfirmed' }, lines, PRIVATE, 'ar', NOW)]) {
    assert.doesNotMatch(c.ics, /keep=|tok_|SECRET|~/);
    assert.match(c.ics, /URL:https:\/\/minte-sys\.github\.io\/liwa365\/index\.html#run=demo-dxb/);
  }
  assert.equal(J.publicRunUrl(PRIVATE, { id: 'a b' }), 'https://minte-sys.github.io/liwa365/index.html#run=a%20b');
});

test('Arabic calendar text when Arabic is chosen; commas and semicolons escaped', () => {
  const c = J.pickupReminder(Object.assign(run('scheduled'), { pickup: 'Gate 2; Mall, Dubai' }), { status: 'reconfirmed' }, lines, PRIVATE, 'ar', NOW);
  assert.match(c.ics, /SUMMARY:استلام صندوق ليوا · دبي/);
  assert.match(c.ics, /الدفع عند الاستلام/);
  assert.ok(c.ics.split('\r\n').includes('LOCATION:Gate 2\\; Mall\\, Dubai'));
  assert.match(J.checkRunReminder(run('collecting'), PRIVATE, 'ar', NOW).ics, /ليوا365 لا ترسل رسائل/);
});
