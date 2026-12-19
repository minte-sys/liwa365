/*
 * Liwa365 service worker (v1.0): makes the site installable and lets it open without signal.
 * Network first: when online you always get the newest files, so a new upload to GitHub shows at once.
 * Only when the network fails does it answer from the copy saved on this phone.
 * It only handles this site's own files. Requests to the shared database (Supabase) are never cached here;
 * the app keeps its own read-only snapshot of public run data for offline viewing (see js/app.js, SNAP_KEY).
 */
const CACHE = 'liwa365-v1.1.1';
const SHELL = ['./', 'index.html', 'css/app.css', 'config.js', 'js/lang.js', 'data/demo.js', 'js/finance.js', 'js/art-assets.js', 'js/art-products.js', 'js/box.js', 'js/scene.js', 'js/postcard.js', 'js/journey.js', 'js/intelligence.js',
  'js/vendor/qrcode.js', 'js/art.js', 'js/data.js', 'js/app.js', 'js/i18n-site.js', 'js/assist-i18n.js', 'js/assist.js', 'icon.svg', 'manifest.webmanifest',
  'fonts/manrope-latin-wght-normal.woff2', 'fonts/manrope-latin-ext-wght-normal.woff2', 'fonts/playfair-display-latin-600-normal.woff2', 'fonts/playfair-display-latin-400-italic.woff2',
  'icons/icon-192.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('liwa365-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return; // never touch the database or other sites
  e.respondWith(fetch(req).then(res => {
    if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined)).then(r => r || Response.error())));
});
