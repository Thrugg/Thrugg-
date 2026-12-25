/* Firmament offline support. The app, the land, every tradition and every creature are kept on the first visit, so everything
   works in a plane: network first, the last good copy without signal. The traditions are read from data/index.json, so adding
   one needs no change here (only a new version in V, so that phones fetch it in advance). */
const V = 'firmament-2026.12.25a';
const CORE = ['./', 'index.html', 'app.css', 'manifest.webmanifest', 'icon-192.png',
  'js/main.js', 'js/app.js', 'js/ui.js', 'js/stage.js', 'js/globe.js', 'js/sky.js', 'js/layout.js', 'js/model.js', 'js/camera.js', 'js/flight.js', 'js/view.js', 'js/labels.js', 'js/math.js', 'js/mesh.js', 'js/worker.js',
  'js/nav.js', 'js/search.js', 'js/store.js', 'js/i18n.js', 'js/coverage.js', 'js/travel.js', 'js/when.js', 'js/time.js', 'js/quiz.js', 'js/play.js', 'vendor/earcut.mjs',
  'data/index.json', 'data/land.json', 'data/creatures.json', 'data/gaps.json', 'img/relief.webp',
  'fonts/firmament-serif-regular.woff2', 'fonts/firmament-serif-italic.woff2', 'fonts/firmament-serif-bold.woff2'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(V); await c.addAll(CORE);
    const ix = await (await c.match('data/index.json')).json(); await c.addAll(ix.traditions.map(id => `data/traditions/${id}.json`));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('firmament-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(V).then(c => c.put(req, copy)); } return r; }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || Response.error())));
});
