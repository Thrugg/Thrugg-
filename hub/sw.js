/* Hub offline support: the shell, the list of apps with their icons, and everything the two discoveries of the day are drawn from, so that they
   work on a plane on any date. Network first, the last good copy without signal.
   Personal figures never come through here: only requests to this site are answered or kept, and the figures come from the Supabase
   project, which is another address. The calculations of the other apps (js/w/) are kept as they are used. */
const V = 'hub-2026.12.29c';
const CORE = ['./', 'index.html', 'app.css', 'manifest.webmanifest', 'icon-192.png', 'vendor/supabase.js', '../cloud.js',
  'js/main.js', 'js/store.js', 'js/i18n.js', 'js/gate.js', 'js/rows.js', 'js/ui.js', 'js/brief.js', 'js/countdowns.js', 'js/apps.js', 'js/daily.js', 'js/when.js', 'js/globe.js', 'js/dots.js', 'js/land.js', 'js/w/kit.js',
  '../apps/index.html', '../meridien/js/sun.js', '../meridien/js/math.js', '../meridien/data/countries.json', '../meridien/img/flags.webp', '../firmament/js/model.js', '../firmament/js/when.js', '../firmament/js/math.js', '../firmament/data/index.json', '../firmament/data/creatures.json',
  '../meridien/fonts/marcellus-latin.woff2', '../meridien/fonts/marcellus-latin-ext.woff2', '../meridien/fonts/archivo-latin.woff2', '../meridien/fonts/archivo-latin-ext.woff2'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(V); await c.addAll(CORE);
    const ix = await (await c.match('../firmament/data/index.json')).json(), list = await (await c.match('../apps/index.html')).text();
    await c.addAll([...ix.traditions.map(id => `../firmament/data/traditions/${id}.json`), ...new Set([...list.matchAll(/<img src="(\.\.\/[\w./-]+\.png)"/g)].map(m => m[1]))]);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('hub-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(V).then(c => c.put(req, copy)); } return r; }).catch(() => caches.open(V).then(c => c.match(req, { ignoreSearch: true })).then(r => r || Response.error())));
});
