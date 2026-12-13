/* Seuil service worker: network first, cache as a fallback so the app opens without signal. */
const V = 'seuil-2026.12.13c';
const CORE = ['./', 'index.html', 'app.css', 'js/main.js', 'js/ui.js', 'js/engine.js', 'js/levers.js', 'js/dec.js', 'js/history.js', '../ask.js', 'js/packs.js', 'js/charts.js', 'js/store.js', 'js/i18n.js', 'fonts/newsreader-latin.woff2', 'fonts/newsreader-latin-ext.woff2', 'fonts/inter-tight.woff2', 'fonts/ibm-plex-mono.woff2', 'manifest.webmanifest', 'icon-192.png', '../cloud.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('seuil-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
