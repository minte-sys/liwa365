// Liwa365 v1.0 tests (real headless Chrome, demo data): new homepage, finished Arabic demo, Trip Receipt layout,
// privacy and pilot terms, loading state, installable app (manifest, icons, share preview, service worker offline),
// printable A6 stall card and honest organiser numbers.
// Run from the repo root:  node tests/v10-acceptance.mjs
import { spawn } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { launch, reporter, assert } from './cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8781, SITE = `http://127.0.0.1:${PORT}/index.html`, LOCAL = `http://localhost:${PORT}/index.html`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', ROOT], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await launch({ port: 9351 });
const R = reporter('Liwa365 · v1.0: homepage, Arabic demo, Trip Receipt, privacy, installable, A6 card, numbers');
const ev = s => b.evaluate(s);
const $t = sel => ev(`return document.querySelector(${JSON.stringify(sel)})?.textContent || ''`);
const click = async sel => { await ev(`document.querySelector(${JSON.stringify(sel)}).click()`); await b.sleep(250); };
async function fresh(url) { await b.goto(SITE); await ev(`localStorage.clear(); sessionStorage.clear()`); await b.goto('about:blank'); await b.goto(url); await b.sleep(600); }
/** Visible text (and labels) that still contains English words, outside the helper and the producer console. */
const LEFT = `
  const ok = /^(Safari|Chrome|Supabase|docs\\/supabase-setup\\.md|MIT|SMS|QR|CSV|A6|GitHub|Liwa365)$/;
  const vis = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { if (e.hidden || getComputedStyle(e).display === 'none') return false; } return true; };
  const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const p = n.parentElement; if (!p || p.closest('script,style,#askPanel,#askFab,.code,#v-producer,[data-noi18n]') || !vis(p)) continue;
    const words = (n.nodeValue.replace(/[\\u2066-\\u2069]/g, '').match(/[A-Za-z][A-Za-z.\\/-]+/g) || []).map(x => x.replace(/[.\\/-]+$/, '')).filter(x => !ok.test(x)); if (words.length) out.push(n.nodeValue.trim().slice(0, 90)); }
  return out;`;

try {
  await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });

  await R.t('Homepage leads with the visitor\'s job: "Tasted it in Liwa? Pick it up in your city." with the city choices directly under it, oasis behind', async () => {
    await fresh(SITE + '?lang=en');
    const x = await ev(`const h=document.querySelector('#p-discover h1'), c=document.querySelector('.hero #cityChips'), a=document.querySelector('.hero #heroArt svg');
      return [h.textContent, !!c, c.querySelectorAll('[data-city]').length, Math.round(c.getBoundingClientRect().top - h.getBoundingClientRect().bottom), !!a, getComputedStyle(document.querySelector('.hero #heroArt')).position, c.getBoundingClientRect().top < innerHeight]`);
    assert(x[0] === 'Tasted it in Liwa? Pick it up in your city.' && x[1] && x[2] === 5 && x[3] < 60 && x[4] && x[5] === 'absolute' && x[6], JSON.stringify(x));
    assert(!/A little piece of Liwa/.test(await $t('#p-discover')), 'old headline still shown');
    await click('.hero [data-city="Dubai"]');
    assert(/Al Barsha pickup point \(fictional\)/.test(await $t('#cityRun')), await $t('#cityRun'));
  });
  await R.t('Summer button only registers interest, so it says so: "Register interest in summer rutab" / "سجّل اهتمامك برطب الصيف"', async () => {
    assert(/Register interest in summer rutab/.test(await $t('.hero')) && !/Reserve next summer/.test(await $t('#p-discover')), await $t('.hero'));
    await fresh(SITE);
    assert(/تذوّقته في ليوا؟ استلمه في مدينتك\./.test(await $t('#p-discover h1')) && /سجّل اهتمامك برطب الصيف/.test(await $t('.hero')) && !/احجز رطب/.test(await $t('#p-discover')), await $t('.hero'));
  });
  await R.t('Arabic demo is finished: fictional maker, product and pickup names are Arabic on Discover, runs, product, profile and My Box', async () => {
    await fresh(SITE + '?mode=demo');
    await click('.hero [data-city="Dubai"]');
    assert(/نقطة استلام البرشاء \(خيالية\)/.test(await $t('#cityRun')), await $t('#cityRun'));
    const seen = [];
    for (const go of [`window.__lw.sub('runs')`, `window.__lw.openRun('demo-dxb')`, `window.__lw.openProduct('demo-honey')`, `window.__lw.openProducer('demo-farm-a')`, `window.__lw.sub('pledge')`, `window.__lw.sub('wish')`]) {
      await ev(go); await b.sleep(300); const l = await ev(LEFT); if (l.length) seen.push(go + ': ' + l.join(' | '));
    }
    await ev(`window.__lw.openProduct('demo-khalas')`); await b.sleep(200);
    await ev(`document.querySelector('input[name=prodRun][value="demo-dxb"]').click()`); await b.sleep(150); await click('#btnProdReserve'); await b.sleep(400);
    let l = await ev(LEFT); if (l.length) seen.push('receipt: ' + l.join(' | '));
    await ev(`window.__lw.sub('mine')`); await b.sleep(300); l = await ev(LEFT); if (l.length) seen.push('mine: ' + l.join(' | '));
    assert(seen.length === 0, seen.join('\n'));
    assert(/تمر خلاص، علبة 1 كغ/.test(await $t('#p-mine')), await $t('#p-mine'));
  });
  await R.t('Arabic names are for the fictional demo only: Pilot data is shown exactly as the producer typed it', async () => {
    await fresh(SITE + '?mode=pilot');
    const x = await ev(`const p=document.createElement('p'); p.textContent='Sidr honey, 250 g'; document.querySelector('#p-discover').appendChild(p); await new Promise(r=>setTimeout(r,80)); const t=p.textContent; p.remove(); return t`);
    assert(x === 'Sidr honey, 250 g', x);
  });
  await R.t('Trip Receipt in Arabic: two versions side by side, makers, one pickup point, equal-size buttons; Demo label; no overflow at 320 px', async () => {
    await b.send('Emulation.setDeviceMetricsOverride', { width: 320, height: 760, deviceScaleFactor: 1, mobile: true });
    await fresh(SITE + '?mode=demo#product=demo-khalas');
    await ev(`document.querySelector('input[name=prodRun][value="demo-dxb"]').click()`); await b.sleep(150); await click('#btnProdReserve'); await b.sleep(400);
    const t = await $t('#prodDone .trip-receipt');
    assert(/رحلة تجريبية · اختياري/.test(t) && /التمر فقط\s*45 درهم\s*رحلة دبي عند 79%/.test(t) && /التمر \+ عسل السدر\s*135 درهم\s*رحلة دبي عند 100%/.test(t) && /منتِج طلبك\s*مزرعة التمور أ \(خيالية\)/.test(t) && /نقطة استلام واحدة\s*دبي/.test(t), t);
    assert(await ev(`return document.documentElement.scrollWidth <= innerWidth`), 'horizontal overflow');
    await click('#prodDone [data-tmadd]'); await b.sleep(600);
    assert(/تم بلوغ الهدف\. بانتظار مراجعة المنتِج\./.test(await $t('#prodDone .trip-receipt')) && /إيصال الرحلة/.test(await $t('#prodDone .trip-receipt')), await $t('#prodDone .trip-receipt'));
    assert(await ev(`return document.documentElement.scrollWidth <= innerWidth`), 'horizontal overflow after Add');
    await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  });
  await R.t('Privacy and pilot terms: linked from Discover and About, opens from #privacy, English or Arabic with the language', async () => {
    await fresh(SITE + '?lang=en');
    await click('#n-privacy');
    let x = await ev(`const v=document.getElementById('v-privacy'); return [v.hidden, v.querySelector('.pv-en').offsetParent !== null, v.querySelector('.pv-ar').offsetParent === null, v.textContent]`);
    assert(x[0] === false && x[1] && x[2] && /no names|No names|name/i.test(x[3]) && /localStorage|this phone|this browser/i.test(x[3]), JSON.stringify(x).slice(0, 300));
    await fresh(SITE + '#privacy');
    x = await ev(`const v=document.getElementById('v-privacy'); return [v.hidden, v.querySelector('.pv-ar').offsetParent !== null, v.querySelector('.pv-en').offsetParent === null, document.querySelector('#v-privacy .pv-ar h2').textContent, document.getElementById('v-privacy').getAttribute('aria-label')]`);
    assert(x[0] === false && x[1] && x[2] && x[3] === 'الخصوصية وشروط التجربة' && x[4] === 'الخصوصية وشروط التجربة', JSON.stringify(x));
  });
  await R.t('Arabic first paint: the page is hidden only until the Arabic text is in place (class removed, never stuck)', async () => {
    await fresh(SITE);
    assert(await ev(`return !document.documentElement.classList.contains('i18n-pending') && getComputedStyle(document.querySelector('.top')).visibility === 'visible'`), 'still hidden');
    assert(/i18n-pending/.test(readFileSync(resolve(ROOT, 'js/lang.js'), 'utf8')) && /setTimeout/.test(readFileSync(resolve(ROOT, 'js/lang.js'), 'utf8')), 'no safety timeout');
  });
  await R.t('Installable: web manifest, icons, Apple tags and WhatsApp/OG share preview are present and valid', async () => {
    const m = JSON.parse(readFileSync(resolve(ROOT, 'manifest.webmanifest'), 'utf8'));
    assert(m.name && m.short_name && m.start_url && m.display === 'standalone' && m.icons.some(i => i.sizes === '512x512' && /maskable/.test(i.purpose || '')) && m.icons.every(i => existsSync(resolve(ROOT, i.src))), JSON.stringify(m));
    await fresh(SITE + '?lang=en');
    const x = await ev(`const g=s=>document.querySelector(s)?.getAttribute('content')||document.querySelector(s)?.getAttribute('href'); return [g('link[rel=manifest]'), g('link[rel=apple-touch-icon]'), g('meta[property="og:title"]'), g('meta[property="og:image"]'), g('meta[name="twitter:card"]'), g('meta[name=theme-color]')]`);
    assert(x.every(Boolean) && /og-image\.png$/.test(x[3]) && existsSync(resolve(ROOT, 'og-image.png')), JSON.stringify(x));
    const png = readFileSync(resolve(ROOT, 'og-image.png')); assert(png.readUInt32BE(16) === 1200 && png.readUInt32BE(20) === 630, 'og-image is not 1200×630');
  });
  await R.t('Offline: on localhost the service worker installs; with no signal the app still opens and My Box is still there', async () => {
    await b.goto(LOCAL + '?lang=en'); await ev(`localStorage.clear()`);
    await b.goto('about:blank'); await b.goto(LOCAL + '?lang=en#product=demo-khalas'); await b.sleep(800);
    await click('#btnProdReserve'); await b.sleep(400);
    const code = await $t('#prodDone .code');
    const ready = await ev(`const r = await Promise.race([navigator.serviceWorker.ready.then(()=>true), new Promise(r=>setTimeout(()=>r(false), 8000))]); return r`);
    assert(ready, 'service worker did not become ready');
    await b.sleep(1500);
    await b.offline(true);
    await b.goto('about:blank'); await b.goto(LOCAL + '?lang=en'); await b.sleep(800);
    await ev(`window.__lw.sub('mine')`); await b.sleep(300);
    const x = [await ev(`return document.querySelector('#p-discover h1')?.textContent`), await $t('#mineList')];
    await b.offline(false);
    assert(x[0] === 'Tasted it in Liwa? Pick it up in your city.' && x[1].includes(code), JSON.stringify(x));
    await ev(`const rs = await navigator.serviceWorker.getRegistrations(); for (const r of rs) await r.unregister(); for (const k of await caches.keys()) await caches.delete(k);`);
  });
  await R.t('Service worker never caches other sites or the shared database (same-origin GET only, network first)', async () => {
    const sw = readFileSync(resolve(ROOT, 'sw.js'), 'utf8');
    assert(/req\.method !== 'GET' \|\| url\.origin !== self\.location\.origin\) return/.test(sw) && /fetch\(req\)\.then/.test(sw), 'sw rules changed');
  });
  await R.t('Printable A6 stall card: Arabic + English, QR for that product, A6 page size, Demo label in demo', async () => {
    await fresh(SITE + '?mode=demo&lang=en');
    const d = await ev(`return window.__lw.a6CardDoc('demo-honey')`);
    assert(/@page\{size:105mm 148mm/.test(d) && /<svg/.test(d) && /[\u0600-\u06FF]/.test(d) && /Sidr honey, 250 g/.test(d) && /DEMO/.test(d) && /product=demo-honey/.test(d.replace(/&amp;/g, '&')) && /src=qr/.test(d), d.slice(0, 300));
    await click('#n-producer'); await b.sleep(300);
    assert(await ev(`return !!document.getElementById('btnQrA6')`), 'no A6 button');
  });
  await R.t('Organiser numbers in Demo are labelled as fictional, and match the data exactly (no invented figures)', async () => {
    await click('#pt-ops'); await b.sleep(200);
    const x = await ev(`const n=window.__lw.pilotNumbers(), db=window.__lw.db; return [n.reservations === db.reservations.length, n.cancelled === db.reservations.filter(r=>r.status==='cancelled').length, n.runs === db.runs.length, n.qr, document.getElementById('pilotNumbers').textContent]`);
    assert(x[0] && x[1] && x[2] && x[3] === null && /Demo: fictional sample data.*Do not quote these as real numbers\./.test(x[4]), JSON.stringify(x));
  });
  await R.t('Ask Liwa has its own colours (dark "desert night" panel, gold replies), different from the page, with readable contrast', async () => {
    await fresh(SITE + '?lang=en'); await click('#askFab'); await b.sleep(300);
    const x = await ev(`const p=getComputedStyle(document.getElementById('askPanel')).backgroundColor, body=getComputedStyle(document.body).backgroundColor, t=getComputedStyle(document.querySelector('#askPanel .ask-head h2')).color; return [p, body, t]`);
    assert(x[0] === 'rgb(28, 38, 64)' && x[0] !== x[1] && x[2] === 'rgb(248, 243, 233)', JSON.stringify(x));
  });
  await R.t('v1.0.1: every app file is loaded with a version (?v=), so a new upload never mixes with old cached files; an English headline in the Arabic page keeps its full stop at the end', async () => {
    const html = readFileSync(resolve(ROOT, 'index.html'), 'utf8');
    const refs = [...html.matchAll(/(?:src|href)="((?:js|css|data)\/[^"]+)"/g)].map(m => m[1]);
    const ver = /\?v=([\d.]+)"/.exec(html)[1];
    assert(refs.length >= 12 && refs.every(r => r.endsWith('?v=' + ver)), JSON.stringify(refs));
    await fresh(SITE);
    assert(await ev(`return getComputedStyle(document.querySelector('.hero h1')).unicodeBidi`) === 'plaintext', 'headline not isolated');
  });
  await R.t('No uncaught JavaScript errors during the run', async () => { assert(b.errors.length === 0, b.errors.join(' | ')); });
} finally {
  const out = R.print(); await b.close(); server.kill(); process.exitCode = out.failed ? 1 : 0;
}
