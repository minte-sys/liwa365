/*
 * Liwa365 DEMO dataset. Every producer, product, price, run and reservation here is FICTIONAL.
 * It is deterministic (no randomness) so tests and demos always show the same numbers.
 * Demo data is stored separately from pilot data and can never schedule a real delivery.
 */
const LIWA_DEMO = {
  producers: [
    { id: 'demo-farm-a', name: 'Date farm A (fictional)', place: "Liwa, Mezaira'a" },
    { id: 'demo-kitchen-b', name: 'Home kitchen B (fictional)', place: 'Liwa, Hameem' },
    { id: 'demo-apiary-c', name: 'Sidr apiary C (fictional)', place: 'Liwa' },
    { id: 'demo-sadu-d', name: 'Sadu weaver D (fictional)', place: 'Madinat Zayed' }
  ],
  // price / unitCost / packaging are invented example figures
  products: [
    { id: 'demo-khalas', producerId: 'demo-farm-a', name: 'Khalas dates, 1 kg box', price: 45, unitCost: 20, packaging: 3, season: 'now' },
    { id: 'demo-stuffed', producerId: 'demo-farm-a', name: 'Almond-stuffed dates, 500 g', price: 40, unitCost: 22, packaging: 3, season: 'now' },
    { id: 'demo-dibs', producerId: 'demo-kitchen-b', name: 'Dibs (date syrup), 500 ml', price: 30, unitCost: 12, packaging: 2, season: 'now' },
    { id: 'demo-honey', producerId: 'demo-apiary-c', name: 'Sidr honey, 250 g', price: 90, unitCost: 55, packaging: 4, season: 'now' },
    { id: 'demo-sadu', producerId: 'demo-sadu-d', name: 'Sadu-woven key holder', price: 35, unitCost: 15, packaging: 1, season: 'now' },
    { id: 'demo-rutab2', producerId: 'demo-farm-a', name: 'Fresh rutab, 2 kg (July harvest)', price: 70, unitCost: 35, packaging: 5, season: 'summer' },
    { id: 'demo-rutab5', producerId: 'demo-farm-a', name: 'Fresh rutab, 5 kg (July harvest)', price: 160, unitCost: 85, packaging: 8, season: 'summer' }
  ],
  runs: [
    { id: 'demo-auh', city: 'Abu Dhabi', pickup: 'Khalifa City pickup point (fictional)', date: '2027-01-16', time: '17:00', oneWayKm: 230, costPerKm: 0.6, otherFixed: 100, handling: 2, safetyPct: 10, noShowPct: 10, producerTravelling: false, detourKm: 0, courierPerOrder: 35, status: 'collecting' },
    { id: 'demo-aan', city: 'Al Ain', pickup: 'Al Jimi pickup point (fictional)', date: '2027-01-23', time: '16:00', oneWayKm: 290, costPerKm: 0.6, otherFixed: 100, handling: 2, safetyPct: 10, noShowPct: 10, producerTravelling: false, detourKm: 0, courierPerOrder: 35, status: 'collecting' },
    { id: 'demo-dxb', city: 'Dubai', pickup: 'Al Barsha pickup point (fictional)', date: '2027-01-30', time: '18:00', oneWayKm: 340, costPerKm: 0.6, otherFixed: 100, handling: 2, safetyPct: 10, noShowPct: 10, producerTravelling: true, detourKm: 15, courierPerOrder: 35, status: 'collecting' }
  ],
  reservations: [
    ['demo-auh', { 'demo-khalas': 2, 'demo-honey': 1 }], ['demo-auh', { 'demo-khalas': 1, 'demo-dibs': 1 }], ['demo-auh', { 'demo-honey': 2 }],
    ['demo-auh', { 'demo-stuffed': 1, 'demo-sadu': 1 }], ['demo-auh', { 'demo-khalas': 3 }], ['demo-auh', { 'demo-dibs': 2, 'demo-khalas': 1 }],
    ['demo-aan', { 'demo-khalas': 1 }], ['demo-aan', { 'demo-honey': 1 }],
    ['demo-dxb', { 'demo-khalas': 2 }], ['demo-dxb', { 'demo-sadu': 2, 'demo-dibs': 1 }]
  ].map(([run, items], i) => ({ id: 'demo-res-' + (i + 1), runId: run, items, status: 'submitted', createdAt: '2026-12-12T10:00:00+04:00' })),
  pledges: [
    ['Abu Dhabi', 'demo-rutab2', 2], ['Abu Dhabi', 'demo-rutab2', 1], ['Abu Dhabi', 'demo-rutab5', 1], ['Abu Dhabi', 'demo-rutab2', 3],
    ['Dubai', 'demo-rutab2', 2], ['Dubai', 'demo-rutab5', 1], ['Al Ain', 'demo-rutab2', 1], ['Ruwais / Madinat Zayed', 'demo-rutab5', 2]
  ].map(([city, productId, qty], i) => ({ id: 'demo-pl-' + (i + 1), city, productId, qty, status: 'interest', createdAt: '2026-12-12T10:00:00+04:00' }))
};
if (typeof module !== 'undefined') module.exports = LIWA_DEMO;
