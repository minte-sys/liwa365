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
    const save = () => { if (!safeStore.set(KEY, db)) throw new Error('This browser could not save data (storage full or blocked).'); };
    const fresh = () => { db = safeStore.get(KEY) || db; }; // pick up changes made in another tab
    return {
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
      async withdrawPledge(id, tok) { fresh();
        const p = db.pledges.find(x => x.id === id); if (!p || p.tokenHash !== await sha256(tok) || p.status !== 'interest') return false;
        p.status = 'withdrawn'; save(); return true;
      },
      async setRunStatus(runId, status, pin, flags = {}) { fresh(); const r = db.runs.find(x => x.id === runId); if (!r) throw new Error('Unknown run.');
        r.status = status; r.statusNote = flags.note || null;
        if (flags.stockConfirmed) r.stockConfirmedAt = new Date().toISOString();
        if (flags.fulfilmentArranged) r.fulfilmentArrangedAt = new Date().toISOString();
        save(); return status; },
      async saveRun(run) { fresh(); const i = db.runs.findIndex(x => x.id === run.id); if (i >= 0) db.runs[i] = Object.assign(db.runs[i], run); else db.runs.push(Object.assign({ status: 'collecting' }, run)); save(); },
      async saveProduct(p) { fresh(); const i = db.products.findIndex(x => x.id === p.id); if (i >= 0) db.products[i] = p; else db.products.push(p); save(); },
      async saveProducer(p) { fresh(); const i = db.producers.findIndex(x => x.id === p.id); if (i >= 0) db.producers[i] = p; else db.producers.push(p); save(); },
      async reset() { db = initial(); save(); }
    };
  }

  /* ---------------- Supabase (REST, no SDK) ---------------- */
  function SupabaseAdapter(url, anonKey) {
    const base = url.replace(/\/+$/, '');
    const H = { apikey: anonKey, Authorization: 'Bearer ' + anonKey, 'Content-Type': 'application/json' };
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
        // Public data only: no costs, no reservation items, no token hashes (enforced by database privileges).
        const [producers, products, runs, res, pledges, progress] = await Promise.all([
          get('producers?select=id,name,place'),
          get('products?select=id,producer_id,name,price,season,active&active=eq.true'),
          get('runs?select=id,city,pickup,run_date,run_time,status,status_note&order=run_date'),
          get('reservations?select=id,run_id,status,created_at'),
          get('pledges?select=id,city,product_id,qty,status,created_at'),
          rpc('public_run_progress', {})
        ]);
        return {
          mode: 'pilot', private: false,
          producers,
          products: products.map(p => ({ id: p.id, producerId: p.producer_id, name: p.name, price: num(p.price), unitCost: null, packaging: null, season: p.season })),
          runs: runs.map(r => ({ id: r.id, city: r.city, pickup: r.pickup, date: r.run_date, time: r.run_time, status: r.status, statusNote: r.status_note,
            serverProgress: (progress || []).find(x => x.run_id === r.id) || null })),
          reservations: res.map(r => ({ id: r.id, runId: r.run_id, status: r.status, createdAt: r.created_at, items: {} })),
          pledges: pledges.map(p => ({ id: p.id, city: p.city, productId: p.product_id, qty: p.qty, status: p.status, createdAt: p.created_at }))
        };
      },
      /** Organiser only: merge private costs and reservation items into a loaded db. */
      async unlock(db, pin) {
        const d = await rpc('organiser_data', { p_pin: pin });
        if (!d || d.denied) throw new Error('Wrong organiser PIN, or locked for 15 minutes after 5 wrong attempts.');
        const out = JSON.parse(JSON.stringify(db)); out.private = true;
        for (const c of d.products) { const p = out.products.find(x => x.id === c.id); if (p) { p.unitCost = num(c.unit_cost); p.packaging = num(c.packaging); } }
        for (const c of d.runs) { const r = out.runs.find(x => x.id === c.id); if (r) Object.assign(r, { oneWayKm: num(c.one_way_km), costPerKm: num(c.cost_per_km), otherFixed: num(c.other_fixed), handling: num(c.handling), safetyPct: num(c.safety_pct), noShowPct: num(c.no_show_pct), producerTravelling: c.producer_travelling, detourKm: num(c.detour_km), courierPerOrder: num(c.courier_per_order), stockConfirmedAt: c.stock_confirmed_at }); }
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
      async saveRun() { throw new Error('In shared pilot mode, add or edit runs in the Supabase Table Editor (organiser only).'); },
      async saveProduct() { throw new Error('In shared pilot mode, add or edit products in the Supabase Table Editor (organiser only).'); },
      async saveProducer() { throw new Error('In shared pilot mode, add producers in the Supabase Table Editor (organiser only).'); },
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
      clear() { safeStore.del(KEY); safeStore.del(KEY + '_pending'); },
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
