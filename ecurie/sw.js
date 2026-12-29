/* Écurie service worker: network first, cache as a fallback, so the garage and the checked list open without signal.
   Asking Claude needs signal. */
const V = 'ecurie-2026.12.29a';
const CORE = ['./', 'index.html', 'app.css', 'js/main.js', 'js/ui.js', 'js/engine.js', 'js/store.js', 'js/charts.js', 'js/moves.js', 'js/art.js', 'js/adread.js', 'data/cars.json', 'data/market.json', 'fonts/saira-latin.woff2', 'fonts/saira-latin-ext.woff2', 'fonts/inter-tight.woff2', 'fonts/martian-mono.woff2', 'manifest.webmanifest', 'icon-192.png', '../cloud.js', '../ask.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ecurie-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
