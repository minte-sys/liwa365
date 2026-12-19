/*
 * Liwa365 data layer. Two interchangeable adapters with the same methods:
 *   LocalAdapter    - demo data or pilot data kept in THIS browser only (separate keys).
 *   SupabaseAdapter - pilot data shared across phones (needs config.js; see docs/supabase-setup.md).
 * Reservations and pledges are anonymous. The device keeps a secret token per item so only it
 * can cancel, reconfirm or withdraw; only a SHA-256 hash of the token is stored with the item.
 */
(function (root) {
  const clone = o => JSON.parse(JSON.stringify(o));
  function uuid() { return (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = crypto.getRandomValues(new Uint8Array(1))[0] % 16; return (c === 'x' ? r : (r & 3) | 8).toString(16); })); }
  function token() { return Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, '0')).join(''); }
  async function sha256(s) { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return Array.from(new Uint8Array(d), b => b.toString(16).padStart(2, '0')).join(''); }

  const safeStore = {
    ok: true,
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { this.ok = false; return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { this.ok = false; return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  /* ---------------- local ---------------- */
  function LocalAdapter(mode) {
    const KEY = 'liwa365_' + mode + '_v2';
    const initial = () => mode === 'demo' ? Object.assign(clone(typeof LIWA_DEMO !== 'undefined' ? LIWA_DEMO : root.LIWA_DEMO), { mode: 'demo' })
      : { mode: 'pilot', producers: [], products: [], runs: [], reservations: [], pledges: [] };
    let db = safeStore.get(KEY) || initial();
    // v0.5: add new demo fields (profiles, journeys, wishes) to demo data saved by an older version.
    if (mode === 'demo' && (db.version || 0) < 5 && root.LIWA_DEMO) {
      const D = root.LIWA_DEMO;
      db.producers = db.producers.map(p => Object.assign({}, p, (({ category, story, seasons }) => ({ category, story, seasons }))(D.producers.find(x => x.id === p.id) || {})));
      db.products = db.products.map(p => Object.assign({}, p, (({ category, weightG }) => ({ category, weightG }))(D.products.find(x => x.id === p.id) || {})));
      db.runs = db.runs.map(r => { const d = D.runs.find(x => x.id === r.id) || {}; return Object.assign({}, r, (({ journeyConfirmed, journeyExtra, journeyCapacity, journeyNote }) => ({ journeyConfirmed, journeyExtra, journeyCapacity, journeyNote }))(d)); });
      for (const w of D.pledges.filter(x => x.kind === 'wish')) if (!db.pledges.some(x => x.id === w.id)) db.pledges.push(clone(w));
      db.version = 5; safeStore.set(KEY, db);
    }
    if (mode === 'demo' && db.version === 5 && root.LIWA_DEMO) {
      db.runs = db.runs.map(r => { const d = root.LIWA_DEMO.runs.find(x => x.id === r.id) || {}; return Object.assign({}, r, (({ journeyConfirmed, journeyCapacity, journeyNote, journeyDate, journeyCool, journeyPublic }) => ({ journeyConfirmed, journeyCapacity, journeyNote, journeyDate, journeyCool, journeyPublic }))(d)); });
      db.version = 6; safeStore.set(KEY, db);
    }
    const save = () => { if (!safeStore.set(KEY, db)) throw new Error('This browser could not save data (storage full or blocked).'); };
    const fresh = () => { db = safeStore.get(KEY) || db; }; // pick up changes made in another tab
    const adapter = {
      kind: 'local', mode, shared: false,
      async load() { fresh(); return clone(db); },
      async createReservation({ id, runId, items, tok }) { fresh();
        const dup = db.reservations.find(r => r.id === id);
        if (dup) { if (dup.tokenHash === await sha256(tok)) return 'exists'; throw new Error('This reservation ID is already used.'); }
        const run = db.runs.find(r => r.id === runId);
        if (!run) throw new Error('Unknown run.');
        if (!['collecting', 'producer_review'].includes(run.status)) throw new Error('This run is no longer taking reservations.');
        db.reservations.push({ id, runId, items, status: 'submitted', createdAt: new Date().toISOString(), tokenHash: await sha256(tok) });
        save(); return 'created';
      },
      async cancelReservation(id, tok) { fresh();
        const r = db.reservations.find(x => x.id === id); if (!r || r.tokenHash !== await sha256(tok) || r.status === 'cancelled') return false;
        const run = db.runs.find(x => x.id === r.runId); if (run && ['completed', 'cancelled'].includes(run.status)) return false;
        r.status = 'cancelled'; save(); return true;
      },
      /** DEMO ONLY ("the box that makes the trip possible"): add one item to this phone's own reservation.
          Same token check as cancel. Fictional data on this device only; the shared pilot database has no such function. */
      async addItemDemo(id, tok, productId) { fresh();
        if (mode !== 'demo') throw new Error('Only available in demo mode.');
        const r = db.reservations.find(x => x.id === id); if (!r || r.tokenHash !== await sha256(tok) || r.status !== 'submitted') return false;
        const run = db.runs.find(x => x.id === r.runId); if (!run || !['collecting', 'producer_review'].includes(run.status)) return false;
        const p = db.products.find(x => x.id === productId && x.season === 'now'); if (!p) return false;
        r.items = Object.assign({}, r.items, { [productId]: (r.items[productId] || 0) + 1 }); save(); return true;
      },
      async reconfirmReservation(id, tok) { fresh();
        const r = db.reservations.find(x => x.id === id); if (!r || r.tokenHash !== await sha256(tok) || r.status !== 'submitted') return false;
        const run = db.runs.find(x => x.id === r.runId); if (!run || run.status !== 'reconfirmation') return false;
        r.status = 'reconfirmed'; save(); return true;
      },
      async createPledge({ id, city, productId, qty, tok }) { fresh();
        const dup = db.pledges.find(p => p.id === id);
        if (dup) { if (dup.tokenHash === await sha256(tok)) return 'exists'; throw new Error('This pledge ID is already used.'); }
        const prod = db.products.find(p => p.id === productId && p.season === 'summer'); if (!prod) throw new Error('Unknown summer product.');
        db.pledges.push({ id, city, productId, qty, status: 'interest', createdAt: new Date().toISOString(), tokenHash: await sha256(tok) });
        save(); return 'created';
      },
      async createWish({ id, city, category, productId, qty, window, priceHint, tok }) { fresh();
        const dup = db.pledges.find(p => p.id === id);
        if (dup) { if (dup.tokenHash === await sha256(tok)) return 'exists'; throw new Error('This interest ID is already used.'); }
        if (productId && !db.products.some(p => p.id === productId)) throw new Error('Unknown product.');
        if (!productId && !category) throw new Error('Choose a product or a category.');
        db.pledges.push({ id, kind: 'wish', city, category: category || null, productId: productId || null, qty, window: window || 'any', priceHint: priceHint || null, status: 'interest', createdAt: new Date().toISOString(), tokenHash: await sha256(tok) });
        save(); return 'created';
      },
      async setFulfilment(runId, newMode) { fresh();
        const r = db.runs.find(x => x.id === runId); if (!r) throw new Error('Unknown run.');
        const c = root.LF.fulfilmentChange(r, newMode); if (!c.ok) throw new Error(c.reason);
        if (!c.changed) return r.status;
        r.fulfilment = newMode; r.producerTravelling = newMode === 'journey'; r.status = c.status; r.statusNote = c.note;
        if (c.resetReconfirmations) { db.reservations.forEach(x => { if (x.runId === runId && x.status === 'reconfirmed') x.status = 'submitted'; }); r.stockConfirmedAt = null; r.fulfilmentArrangedAt = null; }
        save(); return r.status;
      },
      async logVisit() { /* local mode: no shared counter */ },
      async withdrawPledge(id, tok) { fresh();
        const p = db.pledges.find(x => x.id === id); if (!p || p.tokenHash !== await sha256(tok) || p.status !== 'interest') return false;
        p.status = 'withdrawn'; save(); return true;
      },
      async setRunStatus(runId, status, pin, flags = {}) { fresh(); const r = db.runs.find(x => x.id === runId); if (!r) throw new Error('Unknown run.');
        r.status = status; r.statusNote = flags.note || null;
        if (flags.stockConfirmed) r.stockConfirmedAt = new Date().toISOString();
        if (flags.fulfilmentArranged) r.fulfilmentArrangedAt = new Date().toISOString();
        save(); return status; },
      async saveRun(run) { fresh(); const i = db.runs.findIndex(x => x.id === run.id); if (i >= 0) db.runs[i] = Object.assign(db.runs[i], run); else db.runs.push(Object.assign({ status: 'collecting' }, run));
        // v1.2: an existing journey that is withdrawn cannot stay selected, and the public hint goes with it (same rule as organiser_save_run)
        const r = db.runs[i >= 0 ? i : db.runs.length - 1];
        if (!r.journeyConfirmed && !r.producerTravelling) r.journeyPublic = false;
        if (r.fulfilment === 'journey' && !root.LF.modeAvailable(r, 'journey')) { r.producerTravelling = false; r.fulfilment = 'journey'; const c = root.LF.fulfilmentChange(Object.assign({}, r, { journeyConfirmed: true }), 'dedicated');
          r.fulfilment = 'dedicated'; if (c.ok && c.changed) { r.status = c.status; r.statusNote = 'The existing journey was withdrawn. ' + (c.resetReconfirmations ? 'The producer must review again and customers must reconfirm.' : 'The run is now planned as a dedicated trip.'); if (c.resetReconfirmations) db.reservations.forEach(x => { if (x.runId === r.id && x.status === 'reconfirmed') x.status = 'submitted'; }); } }
        save(); },
      async saveProduct(p) { fresh(); const i = db.products.findIndex(x => x.id === p.id); if (i >= 0) db.products[i] = p; else db.products.push(p); save(); },
      async saveProducer(p) { fresh(); const i = db.producers.findIndex(x => x.id === p.id); if (i >= 0) db.producers[i] = p; else db.producers.push(p); save(); },
      async reset() { db = initial(); save(); }
    };
    if (mode !== 'demo') delete adapter.addItemDemo; // pilot data can never be changed this way
    return adapter;
  }

  /* ---------------- Supabase (REST, no SDK) ---------------- */
  function SupabaseAdapter(url, anonKey) {
    const base = url.replace(/\/+$/, '');
    // New publishable keys (sb_publishable_…) go only in the apikey header; a legacy anon JWT (eyJ…) also as Bearer.
    const H = Object.assign({ apikey: anonKey, 'Content-Type': 'application/json' }, /^eyJ/.test(anonKey) ? { Authorization: 'Bearer ' + anonKey } : {});
    async function get(path) { const r = await fetch(base + '/rest/v1/' + path, { headers: H }); if (!r.ok) throw new Error('Database read failed (' + r.status + ')'); return r.json(); }
    async function rpc(fn, body) {
      const r = await fetch(base + '/rest/v1/rpc/' + fn, { method: 'POST', headers: H, body: JSON.stringify(body) });
      const t = await r.text(); let j; try { j = JSON.parse(t); } catch (e) { j = t; }
      if (!r.ok) throw new Error((j && j.message) || 'Database write failed (' + r.status + ')');
      return j;
    }
    const num = v => v == null ? v : Number(v);
    return {
      kind: 'supabase', mode: 'pilot', shared: true,
      async load() {
        let hints = new Set();
        // Public data only: no costs, no reservation items, no token hashes (enforced by database privileges).
        const [producers, products, runs, res, pledges, progress] = await Promise.all([
          get('producers?select=id,name,place,category,story,seasons,photo_url'),
          get('products?select=id,producer_id,name,price,season,active,category,weight_g&active=eq.true'),
          get('runs?select=id,city,pickup,run_date,run_time,status,status_note,fulfilment,proposed&order=run_date'),
          get('reservations?select=id,run_id,status,created_at'),
          get('pledges?select=id,city,product_id,qty,status,created_at,kind,category,window'),
          rpc('public_run_progress', {}),
          rpc('public_journey_hints', {}).catch(() => []) // v1.2: only after supabase/migration-v1.2-invisible-passenger.sql; before that, no hints
        ]).then(a => { hints = new Set((Array.isArray(a[6]) ? a[6] : []).map(x => (typeof x === 'string' ? x : x && (x.public_journey_hints || x.id)))); return a.slice(0, 6); });
        return {
          mode: 'pilot', private: false,
          producers: producers.map(p => ({ id: p.id, name: p.name, place: p.place, category: p.category, story: p.story, seasons: p.seasons, photoUrl: p.photo_url })),
          products: products.map(p => ({ id: p.id, producerId: p.producer_id, name: p.name, price: num(p.price), unitCost: null, packaging: null, season: p.season, category: p.category, weightG: p.weight_g })),
          runs: runs.map(r => ({ id: r.id, city: r.city, pickup: r.pickup, date: r.run_date, time: r.run_time, status: r.status, statusNote: r.status_note, fulfilment: r.fulfilment, proposed: !!r.proposed,
            serverProgress: (progress || []).find(x => x.run_id === r.id) || null, journeyHint: hints.has(r.id) })),
          reservations: res.map(r => ({ id: r.id, runId: r.run_id, status: r.status, createdAt: r.created_at, items: {} })),
          pledges: pledges.map(p => ({ id: p.id, city: p.city, productId: p.product_id, qty: p.qty, status: p.status, createdAt: p.created_at, kind: p.kind, category: p.category, window: p.window }))
        };
      },
      /** Organiser only: merge private costs and reservation items into a loaded db. */
      async unlock(db, pin) {
        const d = await rpc('organiser_data', { p_pin: pin });
        if (!d || d.denied) throw new Error('Wrong organiser PIN, or locked for 15 minutes after 5 wrong attempts.');
        const out = JSON.parse(JSON.stringify(db)); out.private = true;
        for (const c of d.products) { const p = out.products.find(x => x.id === c.id); if (p) { p.unitCost = num(c.unit_cost); p.packaging = num(c.packaging); } }
        for (const c of d.runs) { const r = out.runs.find(x => x.id === c.id); if (r) Object.assign(r, { oneWayKm: num(c.one_way_km), costPerKm: num(c.cost_per_km), otherFixed: num(c.other_fixed), handling: num(c.handling), safetyPct: num(c.safety_pct), noShowPct: num(c.no_show_pct), producerTravelling: c.producer_travelling, detourKm: num(c.detour_km), courierPerOrder: num(c.courier_per_order), stockConfirmedAt: c.stock_confirmed_at, journeyConfirmed: !!c.journey_confirmed, journeyExtra: num(c.journey_extra), journeyCapacity: num(c.journey_capacity), journeyNote: c.journey_note, journeyDate: c.journey_date || null, journeyCool: c.journey_cool == null ? null : !!c.journey_cool, journeyPublic: !!c.journey_public }); }
        for (const c of d.pledges || []) { const x = out.pledges.find(y => y.id === c.id); if (x) x.priceHint = num(c.price_hint); }
        out.visits = d.visits || [];
        for (const i of d.items) { const r = out.reservations.find(x => x.id === i.reservation_id); if (r) r.items[i.product_id] = i.qty; }
        return out;
      },
      createReservation: ({ id, runId, items, tok }) => rpc('create_reservation', { p_id: id, p_run: runId, p_items: Object.entries(items).map(([product_id, qty]) => ({ product_id, qty })), p_token: tok }),
      cancelReservation: (id, tok) => rpc('cancel_reservation', { p_id: id, p_token: tok }),
      reconfirmReservation: (id, tok) => rpc('reconfirm_reservation', { p_id: id, p_token: tok }),
      createPledge: ({ id, city, productId, qty, tok }) => rpc('create_pledge', { p_id: id, p_city: city, p_product: productId, p_qty: qty, p_token: tok }),
      withdrawPledge: (id, tok) => rpc('withdraw_pledge', { p_id: id, p_token: tok }),
      async setRunStatus(runId, status, pin, flags = {}) {
        const r = await rpc('set_run_status', { p_run: runId, p_status: status, p_pin: pin || '', p_stock_confirmed: !!flags.stockConfirmed, p_fulfilment_arranged: !!flags.fulfilmentArranged });
        if (r === 'denied') throw new Error('Wrong organiser PIN, or locked for 15 minutes after 5 wrong attempts.');
        return r;
      },
      createWish: ({ id, city, category, productId, qty, window, priceHint, tok }) => rpc('create_wish', { p_id: id, p_city: city, p_category: category || null, p_product: productId || null, p_qty: qty, p_window: window || 'any', p_price_hint: priceHint || null, p_token: tok }),
      logVisit: (producerId, source) => rpc('log_visit', { p_producer: producerId, p_source: source || 'qr' }).catch(() => null),
      async setFulfilment(runId, mode, pin) { const r = await rpc('organiser_set_fulfilment', { p_pin: pin || '', p_run: runId, p_mode: mode }); if (r === 'denied') throw new Error('Wrong organiser PIN, or locked for 15 minutes after 5 wrong attempts.'); return r; },
      async saveRun(run, pin) {
        const r = await rpc('organiser_save_run', { p_pin: pin || '', p: { id: run.id, city: run.city, pickup: run.pickup, run_date: run.date, run_time: run.time, one_way_km: run.oneWayKm, cost_per_km: run.costPerKm,
          other_fixed: run.otherFixed, handling: run.handling, safety_pct: run.safetyPct, no_show_pct: run.noShowPct, detour_km: run.detourKm || 0, courier_per_order: run.courierPerOrder == null ? '' : run.courierPerOrder,
          journey_confirmed: !!run.journeyConfirmed, journey_extra: run.journeyExtra == null ? '' : run.journeyExtra, journey_capacity: run.journeyCapacity == null ? '' : run.journeyCapacity, journey_note: run.journeyNote || '', proposed: !!run.proposed,
          journey_date: run.journeyDate || '', journey_cool: run.journeyCool == null ? '' : !!run.journeyCool, journey_public: !!run.journeyPublic } });
        if (r === 'denied') throw new Error('Unlock the producer view with the organiser PIN first.'); return r;
      },
      async saveProduct(p, pin) {
        const r = await rpc('organiser_save_product', { p_pin: pin || '', p: { id: p.id, producer_id: p.producerId, name: p.name, price: p.price, unit_cost: p.unitCost, packaging: p.packaging, season: p.season, active: p.active !== false, category: p.category || null, weight_g: p.weightG == null ? '' : p.weightG } });
        if (r === 'denied') throw new Error('Unlock the producer view with the organiser PIN first.'); return r;
      },
      async saveProducer(p, pin) {
        const r = await rpc('organiser_save_producer', { p_pin: pin || '', p: { id: p.id, name: p.name, place: p.place, category: p.category || null, story: p.story || null, seasons: p.seasons || null, photo_url: p.photoUrl || '' } });
        if (r === 'denied') throw new Error('Unlock the producer view with the organiser PIN first.'); return r;
      },
      async reset() { throw new Error('Shared pilot data cannot be reset from the app.'); }
    };
  }

  /* ---------------- this device's own items ---------------- */
  function Mine(mode) {
    const KEY = 'liwa365_mine_' + mode;
    return {
      all() { return safeStore.get(KEY) || []; },
      add(x) { const a = this.all(); a.unshift(x); safeStore.set(KEY, a); },
      update(id, patch) { const a = this.all(); const i = a.findIndex(x => x.id === id); if (i >= 0) { a[i] = Object.assign(a[i], patch); safeStore.set(KEY, a); } },
      clear() { safeStore.del(KEY); safeStore.del(KEY + '_pending'); safeStore.del(KEY + '_saved'); },
      /* Producers this visitor saved to reconnect with later (this device only). */
      saved() { return safeStore.get(KEY + '_saved') || []; },
      toggleSaved(id) { const a = this.saved(); const i = a.indexOf(id); if (i >= 0) a.splice(i, 1); else a.unshift(id); safeStore.set(KEY + '_saved', a); return i < 0; },
      /* A submission is saved here (with its secret token) BEFORE it is sent, so a retry after a
         lost network response reuses the same ID and token and recovers ownership. */
      pending() { return safeStore.get(KEY + '_pending') || {}; },
      setPending(kind, x) { const p = this.pending(); if (x) p[kind] = x; else delete p[kind]; if (!safeStore.set(KEY + '_pending', p)) throw new Error('This browser could not save the reservation key (storage full or blocked). Nothing was sent.'); }
    };
  }

  function makeAdapter(mode) {
    const c = root.LIWA_CONFIG || {};
    if (mode === 'pilot' && c.SUPABASE_URL && c.SUPABASE_ANON_KEY) return SupabaseAdapter(c.SUPABASE_URL, c.SUPABASE_ANON_KEY);
    return LocalAdapter(mode);
  }
  root.LiwaData = { makeAdapter, LocalAdapter, SupabaseAdapter, Mine, uuid, token, sha256, safeStore };
})(window);
