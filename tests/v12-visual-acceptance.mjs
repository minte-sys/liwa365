// Liwa365 v1.1 visual tests (real headless Chrome, demo data): product illustrations, the 2.5D Liwa Box and its
// animations, the sealing sequence, the golden-hour hero, the van on the road and the gate, skylines, the Trip
// Receipt merge picture and the Living Postcard (privacy). These check behaviour and honesty, not beauty.
// Run from the repo root:  node tests/v12-visual-acceptance.mjs
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { launch, reporter, assert } from './cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8785, SITE = `http://127.0.0.1:${PORT}/index.html`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', ROOT], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await launch({ port: 9361 });
const R = reporter('Liwa365 · v1.1 visuals: product art, Liwa Box, seal, hero, van and gate, skylines, Trip Receipt, postcard');
const ev = s => b.evaluate(s);
const click = async sel => { await ev(`document.querySelector(${JSON.stringify(sel)}).click()`); await b.sleep(250); };
const until = async (code, ms = 4000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(code)) return true; await b.sleep(100); } return false; };
async function fresh(q = '?lang=en') { await b.goto(SITE); await ev(`localStorage.clear(); sessionStorage.clear()`); await b.goto('about:blank'); await b.goto(SITE + q); await b.sleep(700); }
const motion = reduce => b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }] });
async function reserveDxb(items = ['demo-khalas:1']) {
  await ev(`window.__lw.openRun('demo-dxb')`); await b.sleep(300);
  for (const a of items) await ev(`document.querySelector('#runDetail [data-add="${a}"]').click()`);
  await b.sleep(200); await click('#btnReserve');
  await until(`return !document.getElementById('sealOv').hidden`);
}

try {
  await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await motion(false);

  await R.t('Product page uses the large product illustration, keeps the "not a photo" caption and adds no image unless one is configured', async () => {
    await fresh('?lang=en#product=demo-honey'); await b.sleep(400);
    const x = await ev(`const f=document.querySelector('.prod-media.art'); return [!!f, !!(f && f.querySelector('.pa-hero svg')), f ? f.textContent : '', document.querySelectorAll('.prod-media img').length, (f && f.querySelector('.pa-hero svg').outerHTML.length) || 0]`);
    assert(x[0] && x[1] && /Illustration, not a photo of the product/.test(x[2]) && x[3] === 0 && x[4] > 3000, JSON.stringify(x.slice(0, 4)));
  });
  await R.t('Illustration ids are unique on a page with many product drawings (a hidden copy cannot break another)', async () => {
    await ev(`window.__lw.openRun('demo-dxb')`); await b.sleep(400);
    const dup = await ev(`const ids=[...document.querySelectorAll('svg [id]')].map(e=>e.id); const s=new Set(); const d=ids.filter(i=>s.has(i)||!s.add(i)); return [ids.length, d.slice(0,5)]`);
    assert(dup[0] > 50 && dup[1].length === 0, JSON.stringify(dup));
  });
  await R.t('Liwa Box: empty state, then one token per product with ×N, producer stamps, and no leftovers after fast taps and removals', async () => {
    await fresh(); await ev(`window.__lw.openRun('demo-dxb')`); await b.sleep(300);
    const e = await ev(`return [document.querySelectorAll('#boxArt svg.lb2').length, document.querySelectorAll('#boxArt .tok').length, /Add products below/.test(document.getElementById('boxArt').textContent)]`);
    assert(e[0] === 1 && e[1] === 0 && e[2], JSON.stringify(e));
    await ev(`const q=a=>document.querySelector('#runDetail [data-add="'+a+'"]').click(); for (let i=0;i<5;i++) q('demo-khalas:1'); q('demo-honey:1'); q('demo-stuffed:1'); q('demo-honey:-1'); q('demo-khalas:-1');`);
    await b.sleep(1300);
    const x = await ev(`return [document.querySelectorAll('#boxArt .tok').length, document.getElementById('boxArt').textContent.includes('×4'), document.querySelectorAll('#boxArt .stamp').length, document.querySelectorAll('.fly-ghost').length, document.querySelectorAll('#boxArt .leaving').length, document.getElementById('total').textContent]`);
    assert(x[0] === 2 && x[1] && x[2] === 1 && x[3] === 0 && x[4] === 0 && x[5] === 'AED 220', JSON.stringify(x));
  });
  await R.t('Adding a product sends a picture on an arc into the box (non-blocking: the total updates at once)', async () => {
    await fresh(); await ev(`window.__lw.openRun('demo-dxb')`); await b.sleep(300);
    await ev(`document.getElementById('boxArt').scrollIntoView({block:'start'}); window.scrollBy(0,-40)`); await b.sleep(200);
    const x = await ev(`document.querySelector('#runDetail [data-add="demo-khalas:1"]').click(); await new Promise(r=>setTimeout(r,120)); return [document.querySelectorAll('.fly-ghost').length, document.getElementById('total').textContent]`);
    assert(x[1] === 'AED 45', JSON.stringify(x));
    await b.sleep(1200);
    assert(await ev(`return document.querySelectorAll('.fly-ghost').length`) === 0, 'ghost left behind');
  });
  await R.t('Sealing: lid closes, ribbon, seal and reference label; honest line "saved, nothing packed, paid or sent"; Skip shows the final state', async () => {
    await fresh(); await reserveDxb();
    const x = await ev(`const o=document.getElementById('sealOv'); return [!!o.querySelector('.lid'), o.querySelectorAll('.rb').length > 0, !!o.querySelector('.seal'), !!o.querySelector('.reflabel'), /Nothing has been packed, paid for or sent/.test(o.textContent)]`);
    assert(x.every(Boolean), JSON.stringify(x));
    await click('#sealSkip');
    assert(await ev(`return document.getElementById('sealOv').hidden`), 'overlay still open after Skip');
  });
  await R.t('Reduced motion: seal shows its final picture at once; no flying copies; hero and route animations off', async () => {
    await motion(true); await fresh(); await reserveDxb();
    const x = await ev(`const s=document.querySelector('#sealArt .reflabel'); return [s ? getComputedStyle(s).opacity : 'none', document.querySelectorAll('.fly-ghost').length]`);
    await click('#sealClose');
    await b.goto(SITE + '?lang=en'); await b.sleep(600);
    const h = await ev(`const f=document.querySelector('#heroArt .hero3 .sw'); return f ? getComputedStyle(f).animationName : 'missing'`);
    assert(x[0] === '1' && x[1] === 0 && h === 'none', JSON.stringify([x, h]));
    await motion(false);
  });
  await R.t('Golden-hour hero: farm, palms with date bunches, road and van; fronds animate gently; one accessible description', async () => {
    await fresh();
    const x = await ev(`const s=document.querySelector('#heroArt svg.hero3'); return [!!s, s.querySelectorAll('.palm2').length, s.querySelectorAll('.sw').length > 20, !!s.querySelector('.farm'), !!s.querySelector('.hero-van .wh'), s.getAttribute('role'), (s.getAttribute('aria-label')||'').length > 20, getComputedStyle(s.querySelector('.sw')).animationName]`);
    assert(x[0] && x[1] >= 5 && x[2] && x[3] && x[4] && x[5] === 'img' && x[6] && x[7] === 'frond', JSON.stringify(x));
  });
  await R.t('Van on the road: sits on the measured road, turned to the road direction, wheels turned by the distance covered', async () => {
    await fresh(); await ev(`window.__lw.sub('runs')`); await b.sleep(2400);
    const x = await ev(`const svg=document.querySelector('#runList svg.route'); const p=svg.querySelector('.rt-prog'); const L=p.getTotalLength(), t=Number(svg.dataset.t), pt=p.getPointAtLength(L*t);
      const m=/translate\\(([-\\d.]+),([-\\d.]+)\\)/.exec(svg.querySelector('.rt-van').getAttribute('transform')); const inner=svg.querySelector('.rt-van-in').getAttribute('transform'); const wh=svg.querySelector('.rt-van-in .wh').getAttribute('transform');
      const a=p.getPointAtLength(L*t-2), c=p.getPointAtLength(L*t+2), ang=Math.atan2(c.y-a.y,c.x-a.x)*180/Math.PI, rot=+(/rotate\\(([-\\d.]+)\\)/.exec(inner)||[])[1], spin=+(/rotate\\(([-\\d.]+)/.exec(wh)||[])[1];
      return [Math.abs(pt.x-m[1])<0.6 && Math.abs(pt.y-9-m[2])<0.6, Math.abs(rot - Math.max(-28,Math.min(28,ang))) < 1, Math.abs(spin - (L*t/(4.6*0.82))*180/Math.PI) < 1, t]`);
    assert(x[0] && x[1] && x[2] && x[3] > 0, JSON.stringify(x));
  });
  await R.t('Gate: at 100% before approval it stays closed with "Awaiting producer review"; the van waits at the gate', async () => {
    await fresh(); await reserveDxb(['demo-khalas:1']); await click('#sealClose');
    await until(`return !!document.querySelector('[data-tmadd]')`); await click('[data-tmadd]');
    await until(`return /Target reached\\. Awaiting producer review\\./.test(document.getElementById('resDone').textContent)`, 5000);
    await b.sleep(2200);
    const x = await ev(`const svg=document.querySelector('#resDone .trip-receipt svg.route'); return [svg.dataset.gate, svg.querySelector('.rt-gate').classList.contains('open'), /Awaiting producer review/.test(svg.querySelector('.rt-gate').textContent), +svg.dataset.t, window.LJ.GATE, svg.querySelector('.van-pct').textContent]`);
    assert(x[0] === '0' && !x[1] && x[2] && Math.abs(x[3] - x[4]) < 1e-9 && x[5] === '100%', JSON.stringify(x));
  });
  await R.t('Trip Receipt picture: two farm tracks merge to one pickup pin; the second is dashed until added, then drawn', async () => {
    await fresh(); await reserveDxb(); await click('#sealClose');
    await until(`return !!document.querySelector('.tr-merge')`);
    const a = await ev(`const s=document.querySelector('.tr-merge'); return [s.querySelectorAll('.tr-a').length, s.querySelector('.tr-b').classList.contains('dash'), s.getAttribute('aria-hidden')]`);
    await click('[data-tmadd]'); await until(`return !!document.querySelector('.trip-receipt.done .tr-merge')`, 5000);
    const c = await ev(`const s=document.querySelector('.trip-receipt.done .tr-merge'); return [s.querySelector('.tr-b').classList.contains('grow'), s.classList.contains('added')]`);
    assert(a[0] === 1 && a[1] && a[2] === 'true' && c[0] && c[1], JSON.stringify([a, c]));
  });
  await R.t('Skylines: Dubai, Abu Dhabi, Al Ain and Liwa each get their own skyline; muted until the city is reached', async () => {
    const x = await ev(`const k = c => window.LiwaArt.route({id:'x',city:c},{pct:50,label:'',markerT:.4,gateOpen:false,cityLit:false}); const lit = window.LiwaArt.route({id:'x',city:'Dubai'},{pct:100,label:'',markerT:1,gateOpen:true,cityLit:true});
      return [/sk-dubai/.test(k('Dubai')), /sk-abu-dhabi/.test(k('Abu Dhabi')), /sk-al-ain/.test(k('Al Ain')), /sk-liwa/.test(k('Ruwais / Madinat Zayed')), /#B8AE98/.test(k('Dubai')), /#214E3B/.test(lit) && /rt-gate open/.test(lit)]`);
    assert(x.every(Boolean), JSON.stringify(x));
  });
  await R.t('Living Postcard: shows city, products and honest status; never the reservation code, token or a link; saves as PNG', async () => {
    await fresh(); await reserveDxb(); await click('#sealClose');
    await click('[data-postcard]');
    const x = await ev(`const w=document.getElementById('pcWrap'), s=w._svg, code=document.querySelector('#resDone .code').textContent, m=JSON.parse(localStorage.getItem('liwa365_mine_demo'))[0];
      let got=null; const orig=HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click=function(){ got=this.download; }; const kind=await window.LiwaPostcard.save(s); HTMLAnchorElement.prototype.click=orig;
      return [!w.hidden, /From Liwa, with love\\./.test(s), /Dubai/.test(s), /Khalas/.test(s), /not confirmed yet/.test(s), s.includes(code), m.tok ? s.includes(m.tok) : false, s.includes(m.id), /https?:\\/\\/(?!www\\.w3\\.org)/.test(s) || s.includes('#keep'), kind, got]`);
    assert(x[0] && x[1] && x[2] && x[3] && x[4] && !x[5] && !x[6] && !x[7] && !x[8] && x[9] === 'png' && x[10] === 'liwa365-postcard.png', JSON.stringify(x));
  });
  await R.t('Arabic: words painted inside the box, seal, gate and postcard are Arabic', async () => {
    await fresh('?lang=ar'); await reserveDxb();
    const s = await ev(`return document.querySelector('#sealArt').textContent`);
    await click('#sealClose'); await click('[data-postcard]');
    const p = await ev(`return document.getElementById('pcWrap')._svg`);
    const e = await ev(`window.__lw.openRun('demo-auh'); await new Promise(r=>setTimeout(r,300)); return document.getElementById('boxArt').textContent`);
    assert(/منتج/.test(s) && !/PRODUCER/.test(s) && /مِن ليوا، مع الحب/.test(p) && !/From Liwa/.test(p) && /أضف منتجات من الأسفل/.test(e), JSON.stringify([s.slice(0, 60), e.slice(0, 60)]));
  });
  await R.t('Phone (320 px) and desktop (1440 px): no sideways scroll on Discover, a run and the receipt', async () => {
    for (const w of [320, 1440]) {
      await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: 844, deviceScaleFactor: 1, mobile: w < 700 });
      for (const q of ['?lang=en', '?lang=ar']) {
        await fresh(q); let o = await ev(`return document.documentElement.scrollWidth - innerWidth`); assert(o <= 1, `discover ${w} ${q}: ${o}`);
        await reserveDxb(); await click('#sealClose'); o = await ev(`return document.documentElement.scrollWidth - innerWidth`); assert(o <= 1, `receipt ${w} ${q}: ${o}`);
      }
    }
    await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  });
  await R.t('No uncaught JavaScript errors during the run', async () => { assert(b.errors.length === 0, b.errors.join(' | ')); });
} finally {
  const out = R.print(); await b.close(); server.kill(); process.exitCode = out.failed ? 1 : 0;
}
