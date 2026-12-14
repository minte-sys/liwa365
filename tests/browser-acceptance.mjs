// Liwa365 browser acceptance tests (real headless Chrome).
// Run from the repo root:  node tests/browser-acceptance.mjs
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { launch, reporter, assert } from './cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8766, URL = `http://127.0.0.1:${PORT}/index.html?lang=en`; // English: the tests check English wording
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', ROOT], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await launch({ port: 9334 });
const R = reporter('Liwa365 · browser acceptance tests');
const $ = (sel, prop = 'textContent') => b.evaluate(`return document.querySelector(${JSON.stringify(sel)})?.${prop}`);
const click = async sel => { await b.evaluate(`document.querySelector(${JSON.stringify(sel)}).click()`); await b.sleep(250); };
const an = id => b.evaluate(`return window.__lw.analyse('${id}')`);
const resCount = id => b.evaluate(`return window.__lw.db.reservations.filter(r=>r.runId==='${id}' && r.status!=='cancelled').length`);
async function producer(runId) { await click('#n-producer'); await b.evaluate(`const s=document.getElementById('pRun'); s.value='${runId}'; s.dispatchEvent(new Event('change'));`); await b.sleep(200); }
// Another visitor's phone: create a reservation directly through the data layer (fresh id and token).
const otherVisitor = (runId, items, status) => b.evaluate(`const api=window.LiwaData.makeAdapter(window.__lw.mode); const id=window.LiwaData.uuid();
  await api.createReservation({id,runId:'${runId}',items:${JSON.stringify(items)},tok:window.LiwaData.token()}); await window.__lw.reload(); return id;`);
async function reserveOn(runId, items) {
  await click('#n-visitor'); await click('#t-runs');
  if (!(await b.evaluate(`return document.getElementById('runDetail').hidden`))) await click('#runBack');
  await click(`[data-run="${runId}"]`);
  for (const [id, q] of Object.entries(items)) for (let i = 0; i < q; i++) await b.evaluate(`document.querySelector('[data-add="${id}:1"]').click()`);
  await click('#btnReserve'); await b.sleep(300);
}

try {
  await b.goto(URL);
  await R.t('Loads in DEMO mode with a visible demo banner and no console errors', async () => {
    assert(/DEMO MODE/.test(await $('#modebar')), 'banner'); assert(b.errors.length === 0, b.errors.join(' | '));
  });
  await R.t('No name or phone number is requested anywhere', async () => {
    const n = await b.evaluate(`return document.querySelectorAll('input[type=tel], input[autocomplete=tel], input[autocomplete=given-name]').length`);
    assert(n === 0, n + ' personal-data inputs');
  });
  await R.t('Runs say "not a confirmed delivery" while collecting', async () => { assert(/Not a confirmed delivery/.test(await $('#runList')), 'missing'); });
  await R.t('Empty cart cannot be reserved', async () => {
    await click('[data-run="demo-auh"]'); const before = await resCount('demo-auh'); await click('#btnReserve');
    assert(/at least one product/.test(await $('#resBlock')), 'no message'); assert(await resCount('demo-auh') === before, 'reserved');
  });
  await R.t('Break-even figures match the hand calculation for the demo Abu Dhabi run', async () => {
    const a = await an('demo-auh');
    // 6 demo orders: contributions 73+36+60+32+64+52 = 317; x0.9 = 285.3; target 376 x 1.1 = 413.6
    assert(a.contribution === 317 && a.expectedContribution === 285.3 && a.target === 413.6 && a.remaining === 128.3, JSON.stringify(a));
    assert(a.additionalOrders === 3 && a.breakEven === false, 'additional ' + a.additionalOrders);
  });
  await R.t('Reservation is submitted with a code and "not yet confirmed" status', async () => {
    const before = await resCount('demo-auh');
    await reserveOn('demo-auh', { 'demo-honey': 2 });
    assert(await resCount('demo-auh') === before + 1, 'not stored'); const t = await $('#resDone');
    assert(/not yet confirmed/.test(t) && /Share reservation via WhatsApp/.test(t) && /tentative/i.test(t), t.slice(0, 120));
  });
  await R.t('Double-tapping submit does not create duplicates', async () => {
    await click('#runBack'); await click('[data-run="demo-dxb"]');
    await b.evaluate(`document.querySelector('[data-add="demo-khalas:1"]').click()`);
    const before = await resCount('demo-dxb');
    await b.evaluate(`const x=document.getElementById('btnReserve'); x.click(); x.click(); x.click();`); await b.sleep(600);
    assert(await resCount('demo-dxb') === before + 1, `${before} -> ${await resCount('demo-dxb')}`);
  });
  await R.t('A second reservation on the same run from the same phone is blocked', async () => {
    const before = await resCount('demo-auh');
    await reserveOn('demo-auh', { 'demo-khalas': 1 });
    assert(await resCount('demo-auh') === before && /already has reservation/.test(await $('#resBlock')), await $('#resBlock'));
  });
  await R.t('REGRESSION: lost network response — retry reuses the same ID and token, no duplicate, ownership kept', async () => {
    await b.evaluate(`const api=window.__lw.api; window.__orig=api.createReservation; api.createReservation=async x=>{ await window.__orig(x); throw new Error('Network connection lost.'); };`);
    const dbCount = () => b.evaluate(`return (await window.__lw.api.load()).reservations.filter(r=>r.runId==='demo-aan' && r.status!=='cancelled').length`);
    const before = await dbCount();
    await reserveOn('demo-aan', { 'demo-dibs': 1 });
    const pend = await b.evaluate(`return JSON.parse(localStorage.getItem('liwa365_mine_demo_pending')||'{}').reservation`);
    assert(pend && pend.id && pend.tok, 'pending key not saved before sending');
    assert(await dbCount() === before + 1, 'first attempt not stored on the database side');
    assert(/Retry/.test(await $('#btnReserve')), await $('#btnReserve'));
    await b.evaluate(`window.__lw.api.createReservation=window.__orig;`);
    await click('#btnReserve'); await b.sleep(300);
    assert(await dbCount() === before + 1, 'retry created a duplicate');
    const mineHas = await b.evaluate(`return JSON.parse(localStorage.getItem('liwa365_mine_demo')).some(m=>m.id==='${pend.id}' && m.tok==='${pend.tok}')`);
    assert(mineHas, 'ownership token lost');
    const ok = await b.evaluate(`return await window.__lw.api.cancelReservation('${pend.id}','${pend.tok}')`);
    assert(ok === true, 'could not cancel with recovered token'); await b.evaluate('await window.__lw.reload()');
  });
  await R.t('Switching mode while a run is open closes it cleanly', async () => {
    await click('#n-visitor'); await click('#t-runs');
    if (!(await b.evaluate(`return document.getElementById('runDetail').hidden`))) await click('#runBack');
    await click('[data-run="demo-auh"]'); await click('#m-pilot'); await b.sleep(300);
    const st = await b.evaluate(`return [document.getElementById('runDetail').hidden, document.getElementById('runList').hidden]`);
    assert(st[0] === true && st[1] === false, JSON.stringify(st));
    await click('#m-demo'); await b.sleep(300);
  });
  await R.t('Same reservation ID sent twice is stored once (idempotent)', async () => {
    const r = await b.evaluate(`const api=window.LiwaData.makeAdapter('demo'); const id='dup-test-1';
      const a=await api.createReservation({id,runId:'demo-auh',items:{'demo-dibs':1},tok:'t'.repeat(30)}); const c=await api.createReservation({id,runId:'demo-auh',items:{'demo-dibs':1},tok:'t'.repeat(30)});
      const n=(await api.load()).reservations.filter(x=>x.id===id).length; return [a,c,n];`);
    assert(r[0] === 'created' && r[1] === 'exists' && r[2] === 1, JSON.stringify(r));
    const bad = await b.evaluate(`const api=window.LiwaData.makeAdapter('demo'); try { await api.createReservation({id:'dup-test-1',runId:'demo-auh',items:{'demo-dibs':1},tok:'x'.repeat(30)}); return 'accepted'; } catch(e) { return 'rejected'; }`);
    assert(bad === 'rejected', 'same id with another token was accepted');
    await b.evaluate('await window.__lw.reload()');
  });
  await R.t('Invalid financial inputs are rejected and not saved', async () => {
    await producer('demo-auh'); await b.evaluate(`document.querySelector('details.edit').open=true; document.getElementById('f-costPerKm').value='-1';`);
    await click('#btnSaveCosts'); assert(/cost per km/i.test(await $('#costBlock')), await $('#costBlock'));
    assert((await b.evaluate(`return window.__lw.db.runs.find(r=>r.id==='demo-auh').costPerKm`)) === 0.6, 'saved bad value');
  });
  await R.t('Financially unviable run cannot be sent for reconfirmation', async () => {
    await producer('demo-aan'); await click('#btnNext'); // collecting -> producer_review (has orders)
    assert(await b.evaluate(`return window.__lw.db.runs.find(r=>r.id==='demo-aan').status`) === 'producer_review', 'not in review');
    await b.evaluate(`document.getElementById('stockOk').click()`); await click('#btnNext');
    assert(await b.evaluate(`return window.__lw.db.runs.find(r=>r.id==='demo-aan').status`) === 'producer_review', 'moved on');
    assert(/break-even/.test(await $('#stageBlock')), await $('#stageBlock'));
  });
  await R.t('Viable run still needs the producer to confirm stock', async () => {
    await otherVisitor('demo-auh', { 'demo-honey': 1, 'demo-khalas': 2 }); await otherVisitor('demo-auh', { 'demo-khalas': 3 });
    const a = await an('demo-auh'); assert(a.breakEven, 'not viable yet: ' + a.expectedContribution + '/' + a.target);
    await producer('demo-auh'); await click('#btnNext'); // -> producer_review
    await click('#btnNext'); // without stock confirmation
    assert(await b.evaluate(`return window.__lw.db.runs.find(r=>r.id==='demo-auh').status`) === 'producer_review', 'moved without stock ok');
    await b.evaluate(`document.getElementById('stockOk').click()`); await click('#btnNext');
    assert(await b.evaluate(`return window.__lw.db.runs.find(r=>r.id==='demo-auh').status`) === 'reconfirmation', 'not in reconfirmation');
  });
  await R.t('Approval needs reconfirmed orders to reach break-even', async () => {
    await click('#btnNext'); assert(await b.evaluate(`return window.__lw.db.runs.find(r=>r.id==='demo-auh').status`) === 'reconfirmation', 'approved too early');
    assert(/Reconfirmed orders/.test(await $('#stageBlock')), await $('#stageBlock'));
  });
  await R.t('Customer can reconfirm their own reservation', async () => {
    await click('#n-visitor'); await click('#t-mine'); await click('[data-reconfirm]');
    assert(await b.evaluate(`return window.__lw.db.reservations.filter(r=>r.status==='reconfirmed').length`) === 1, 'not reconfirmed');
  });
  await R.t('Customer cancellation updates demand', async () => {
    const all = () => b.evaluate(`return window.__lw.db.reservations.filter(r=>r.status!=='cancelled').length`);
    const before = await all(); await click('[data-cancel]'); assert(await all() === before, 'cancelled without the second tap'); await click('[data-cancel-yes]'); assert(await all() === before - 1, 'count unchanged');
  });
  await R.t('Packing list shows submitted demand and reconfirmed quantities to prepare separately', async () => {
    await producer('demo-auh');
    const ok = await b.evaluate(`const db=window.__lw.db; const exp={}; db.reservations.filter(r=>r.runId==='demo-auh'&&r.status!=='cancelled').forEach(r=>Object.entries(r.items).forEach(([k,q])=>exp[k]=(exp[k]||0)+q));
      const shown={}, prep={}; document.querySelectorAll('#packing tr').forEach(tr=>{ if (tr.querySelector('th')) return; const p=db.products.find(x=>x.name===tr.cells[0].textContent); shown[p.id]=+tr.cells[1].textContent; prep[p.id]=+tr.cells[2].textContent;});
      const expPrep={}; db.reservations.filter(r=>r.runId==='demo-auh'&&r.status==='reconfirmed').forEach(r=>Object.entries(r.items).forEach(([k,q])=>expPrep[k]=(expPrep[k]||0)+q));
      if (Object.entries(prep).some(([k,q])=>q!==(expPrep[k]||0))) return false;
      return JSON.stringify(exp)===JSON.stringify(Object.fromEntries(Object.keys(exp).map(k=>[k,shown[k]])))`);
    assert(ok, 'mismatch');
  });
  await R.t('Demo data can never schedule a delivery', async () => {
    // Make demo-dxb genuinely viable and approved (6 reconfirmed honey orders), so only the demo rule can block it.
    await b.evaluate(`const k='liwa365_demo_v2'; const d=JSON.parse(localStorage.getItem(k)); d.runs.find(r=>r.id==='demo-dxb').status='approved';
      for (let i=0;i<6;i++) d.reservations.push({id:'dxb-ok-'+i, runId:'demo-dxb', items:{'demo-honey':2}, status:'reconfirmed', tokenHash:'x'});
      localStorage.setItem(k, JSON.stringify(d)); await window.__lw.reload();`);
    assert(await b.evaluate(`return window.__lw.db.runs.find(r=>r.id==='demo-dxb').status`) === 'approved', 'setup: not approved');
    await producer('demo-dxb'); await b.evaluate(`document.getElementById('fulfilOk').click()`); await click('#btnNext');
    assert(await b.evaluate(`return window.__lw.db.runs.find(r=>r.id==='demo-dxb').status`) === 'approved', 'scheduled!');
    assert(/Demo data can never schedule/.test(await $('#stageBlock')), await $('#stageBlock'));
  });
  await R.t('Harvest planning separates interest, estimate, reconfirmed orders, approved runs and completed runs', async () => {
    const t = await $('#harvest');
    assert(/Non-binding interest/.test(t) && /Planning estimate/.test(t) && /Reconfirmed orders/.test(t) && /Approved or scheduled runs/.test(t) && /Completed runs/.test(t) && /does not become July revenue/.test(t), t.slice(0, 200));
  });
  await R.t('Viability shows both no-show scenarios, safety margin and per-producer note', async () => {
    await producer('demo-auh'); const t = await $('#viability');
    assert(/scenario|A: drop-outs/.test(t) && /B: no-shows after preparation/.test(t) && /Safety margin/.test(t) && /not split between producers/.test(t) && /not guaranteed profit/.test(t), t.slice(0, 200));
  });
  await R.t('Missing courier quote is shown as "no comparison", never as cheaper', async () => {
    const r = await b.evaluate(`const k='liwa365_demo_v2'; const d=JSON.parse(localStorage.getItem(k)); const run=d.runs.find(r=>r.id==='demo-auh'); run.courierPerOrder=null;
      for (let i=0;i<6;i++) d.reservations.push({id:'auh-extra-'+i, runId:'demo-auh', items:{'demo-honey':2}, status:'submitted', tokenHash:'x'});
      localStorage.setItem(k, JSON.stringify(d)); await window.__lw.reload(); return window.__lw.analyse('demo-auh').recommendation;`);
    assert(r === 'pooled_no_comparison', r);
  });
  await R.t('REGRESSION (pilot): approved run that loses reconfirmed orders returns to review and cannot be scheduled', async () => {
    await click('#m-pilot'); await b.sleep(300);
    const res = await b.evaluate(`const k='liwa365_pilot_v2'; const tokHash=await window.LiwaData.sha256('tok-regression-0000000000000');
      const d={mode:'pilot', producers:[{id:'pa',name:'P A',place:'Liwa'},{id:'pc',name:'P C',place:'Liwa'}],
        products:[{id:'kh',producerId:'pa',name:'Khalas 1 kg',price:45,unitCost:20,packaging:3,season:'now'},{id:'ho',producerId:'pc',name:'Honey 250 g',price:90,unitCost:55,packaging:4,season:'now'}],
        runs:[{id:'reg',city:'Abu Dhabi',pickup:'Test',date:'2027-02-06',time:'17:00',oneWayKm:230,costPerKm:0.6,otherFixed:100,handling:2,safetyPct:10,noShowPct:10,producerTravelling:false,detourKm:0,courierPerOrder:null,status:'approved'}],
        reservations:[], pledges:[]};
      for (let i=0;i<8;i++) d.reservations.push({id:'reg-'+i, runId:'reg', items:{kh:2,ho:1}, status:'reconfirmed', tokenHash: i===0 ? tokHash : 'x'});
      localStorage.setItem(k, JSON.stringify(d)); await window.__lw.reload();
      const s1=window.__lw.db.runs[0].status;
      await window.__lw.api.cancelReservation('reg-0','tok-regression-0000000000000'); await window.__lw.reload();
      return [s1, window.__lw.db.runs[0].status, window.__lw.db.runs[0].statusNote || ''];`);
    assert(res[0] === 'approved', 'setup: 8 reconfirmed should stay approved, got ' + res[0]);
    assert(res[1] === 'reconfirmation' && /no longer cover/.test(res[2]), JSON.stringify(res));
    await producer('reg'); assert(/no longer cover/.test(await $('#stage')), 'note not shown');
    await b.evaluate(`localStorage.removeItem('liwa365_pilot_v2'); localStorage.removeItem('liwa365_mine_pilot');`);
    await click('#m-demo'); await b.sleep(300);
  });
  await R.t('Harvest interest: same product and city twice from one phone is blocked; withdraw works', async () => {
    await click('#n-visitor'); await click('#t-pledge');
    const n = () => b.evaluate(`return window.__lw.db.pledges.filter(p=>p.status==='interest').length`);
    const before = await n();
    await b.evaluate(`document.getElementById('plQty').value='2'; document.getElementById('plCity').value='Al Ain';`); await click('#btnPledge'); await b.sleep(300);
    assert(await n() === before + 1, 'first pledge not stored');
    await b.evaluate(`document.getElementById('plQty').value='3'; document.getElementById('plCity').value='Al Ain';`); await click('#btnPledge'); await b.sleep(300);
    assert(await n() === before + 1 && /already registered interest/.test(await $('#plBlock')), await $('#plBlock'));
    await click('#t-mine'); await click('[data-withdraw]'); assert(await n() === before, 'withdraw failed');
  });
  await R.t('Pilot data is separate from demo data', async () => {
    const demoRes = await b.evaluate('return window.__lw.db.reservations.length');
    await click('#m-pilot'); await b.sleep(300);
    assert(/PILOT MODE/.test(await $('#modebar')) && /this device only/.test(await $('#modebar')), await $('#modebar'));
    assert(await b.evaluate('return window.__lw.db.reservations.length') === 0 && await b.evaluate('return window.__lw.db.runs.length') === 0, 'pilot not empty');
    await click('#m-demo'); await b.sleep(300);
    assert(await b.evaluate('return window.__lw.db.reservations.length') === demoRes, 'demo changed');
  });
  await R.t('Pilot setup: add producer, product, run, then reserve; demo unaffected', async () => {
    await click('#m-pilot'); await click('#n-producer');
    await b.evaluate(`document.querySelectorAll('#setup details').forEach(d=>d.open=true); document.getElementById('sp-name').value='Test producer'; document.getElementById('sp-place').value='Liwa';`);
    await click('#sp-save'); await b.evaluate(`document.querySelectorAll('#setup details').forEach(d=>d.open=true);`);
    await b.evaluate(`document.getElementById('sq-name').value='Test dates 1 kg'; document.getElementById('sq-price').value='40'; document.getElementById('sq-cost').value='18'; document.getElementById('sq-pack').value='2';`);
    await click('#sq-save'); await b.evaluate(`document.querySelectorAll('#setup details').forEach(d=>d.open=true);`);
    await b.evaluate(`document.getElementById('sr-date').value='2027-02-06'; document.getElementById('sr-pickup').value='Test pickup';`);
    await click('#sr-save');
    const db = await b.evaluate('return window.__lw.db');
    assert(db.producers.length === 1 && db.products.length === 1 && db.runs.length === 1, JSON.stringify([db.producers.length, db.products.length, db.runs.length]));
    const prodId = db.products[0].id, runId = db.runs[0].id;
    await reserveOn(runId, { [prodId]: 2 });
    assert(await b.evaluate('return window.__lw.db.reservations.length') === 1, 'pilot reservation missing');
    await click('#m-demo'); await b.sleep(300);
    assert(!(await b.evaluate(`return window.__lw.db.runs.some(r=>r.id==='${runId}')`)), 'pilot run leaked into demo');
  });
  await R.t('Reset demo data restores the fixed demo dataset', async () => {
    await click('#n-producer'); await click('#btnResetDemo'); await b.sleep(300);
    const a = await an('demo-auh'); assert(a.orders === 6 && a.contribution === 317, JSON.stringify([a.orders, a.contribution]));
  });
  await R.t('Shared-mode adapter against a MOCKED Supabase API: public load has no costs; PIN unlock merges them; wrong PIN refused', async () => {
    const r = await b.evaluate(`const calls=[]; const o=window.fetch;
      const J=(x)=>new Response(JSON.stringify(x),{status:200,headers:{'Content-Type':'application/json'}});
      window.fetch=async (url,opt={})=>{ const u=String(url); calls.push([u, opt.body||'']);
        if(u.includes('/rest/v1/producers')) return J([{id:'pa',name:'P A',place:'Liwa'}]);
        if(u.includes('/rest/v1/products')) return J([{id:'kh',producer_id:'pa',name:'Khalas',price:'45',season:'now',active:true}]);
        if(u.includes('/rest/v1/runs')) return J([{id:'r1',city:'Abu Dhabi',pickup:'X',run_date:'2027-01-16',run_time:'17:00',status:'collecting',status_note:null}]);
        if(u.includes('/rest/v1/reservations')) return J([{id:'00000000-0000-0000-0000-000000000001',run_id:'r1',status:'submitted',created_at:'2026-12-10'}]);
        if(u.includes('/rest/v1/pledges')) return J([]);
        if(u.includes('/rpc/public_run_progress')) return J([{run_id:'r1',orders:1,reconfirmed:0,progress:0.16,break_even:false,additional_orders:6}]);
        if(u.includes('/rpc/organiser_data')) { const pin=JSON.parse(opt.body).p_pin; return J(pin==='good-pin-123'?{products:[{id:'kh',unit_cost:20,packaging:3}],runs:[{id:'r1',one_way_km:230,cost_per_km:0.6,other_fixed:100,handling:2,safety_pct:10,no_show_pct:10,producer_travelling:false,detour_km:0,courier_per_order:null}],items:[{reservation_id:'00000000-0000-0000-0000-000000000001',product_id:'kh',qty:2}]}:{denied:true}); }
        if(u.includes('/rpc/set_run_status')) return J('denied');
        return new Response('not found',{status:404}); };
      try {
        const api=window.LiwaData.SupabaseAdapter('https://example.supabase.co','public-anon-key');
        const db=await api.load();
        const pub={cost:db.products[0].unitCost, items:Object.keys(db.reservations[0].items).length, prog:db.runs[0].serverProgress.progress, costCols: calls.some(c=>/unit_cost|packaging|cost_per_km|token_hash/.test(c[0]))};
        let wrong='accepted'; try { await api.unlock(db,'bad'); } catch(e){ wrong='refused'; }
        const u=await api.unlock(db,'good-pin-123');
        const a=window.LF.analyseRun(u.runs[0], u.reservations, u.products);
        let st='accepted'; try { await api.setRunStatus('r1','producer_review','bad'); } catch(e){ st='refused'; }
        return {pub, wrong, unlockedCost:u.products[0].unitCost, items:u.reservations[0].items.kh, fixed:a.fixed, st};
      } finally { window.fetch=o; }`);
    assert(r.pub.cost === null && r.pub.items === 0 && r.pub.prog === 0.16 && r.pub.costCols === false, JSON.stringify(r.pub));
    assert(r.wrong === 'refused' && r.unlockedCost === 20 && r.items === 2 && r.fixed === 376 && r.st === 'refused', JSON.stringify(r));
    return 'network mocked in the browser; not a real Supabase project';
  });
  R.skip('Shared demand across two browsers (Supabase)', 'Needs a Supabase project that only the owner can create; SQL security tested on local PostgreSQL instead (supabase/test-schema.sql)');
  await R.t('No uncaught JavaScript errors during the run', async () => { assert(b.errors.length === 0, b.errors.join(' | ')); });
} finally {
  const out = R.print(); await b.close(); server.kill(); process.exitCode = out.failed ? 1 : 0;
}
