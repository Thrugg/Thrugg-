/* Méridien offline support. The app, the shapes, the figures and the pictures are all kept on the first visit, so everything
   works in a plane: network first, the last good copy without signal. The subdivision files are read from
   data/sub/index.json, so adding a country there needs no change here (only a new version in V). */
const V = 'meridien-2026.12.24a';
const CORE = ['./', 'index.html', 'app.css', 'manifest.webmanifest', 'icon-192.png', '../cloud.js',
  'js/main.js', 'js/app.js', 'js/ui.js', 'js/play.js', 'js/stage.js', 'js/globe.js', 'js/camera.js', 'js/flight.js', 'js/view.js', 'js/labels.js', 'js/math.js', 'js/sun.js', 'js/geo.js', 'js/mesh.js', 'js/nav.js', 'js/worker.js',
  'js/search.js', 'js/facts.js', 'js/quiz.js', 'js/store.js', 'js/i18n.js', 'vendor/earcut.mjs',
  'data/countries.json', 'data/world-lite.json', 'data/world.json', 'data/sub/index.json', 'img/flags.webp', 'img/lights.webp', 'img/relief.webp',
  'fonts/marcellus-latin.woff2', 'fonts/marcellus-latin-ext.woff2', 'fonts/archivo-latin.woff2', 'fonts/archivo-latin-ext.woff2'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(V); await c.addAll(CORE);
    const subs = await (await c.match('data/sub/index.json')).json(); await c.addAll(subs.map(s => 'data/sub/' + s.file));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('meridien-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(V).then(c => c.put(req, copy)); } return r; }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || Response.error())));
});
