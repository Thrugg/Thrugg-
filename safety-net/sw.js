/* Offline support: the network is tried first, and the last good copy is used when there is no signal.
   A new version installs and then waits. The page lets it in (js/status.js): silently when the page is already the new one,
   after a tap on the banner when it is older. V and VERSION in js/status.js are the same text, bumped together. */
const V = 'safetynet-2026.12.31b';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', '../cloud.js', 'fonts/fonts.css', 'css/app.css', 'js/status.js', 'js/storm.js', 'js/salary-data.js', 'js/salary.js', 'js/plan.js', 'js/app.js'];
/* The browser's own cache can hold a file for ten minutes after a new version is out. It is asked to check each time, or an
   update could mix old and new files. A page request may not be copied with options, so it is made again from its address. */
const fresh = r => new URL(r.url).origin !== location.origin ? fetch(r) : r.mode === 'navigate' ? fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(r, { cache: 'no-cache' });
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('safetynet-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('message', e => {
  const t = e.data && e.data.type;
  if (t === 'version' && e.ports[0]) e.ports[0].postMessage(V);
  else if (t === 'skip') self.skipWaiting();
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  const lib = u.hostname === 'cdn.jsdelivr.net' || u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';
  if (e.request.method !== 'GET' || (u.origin !== location.origin && !lib)) return;
  const opts = { ignoreSearch: u.origin === location.origin };
  e.respondWith(fresh(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.open(V).then(c => c.match(e.request, opts)).then(r => r || caches.match(e.request, opts)).then(r => r || Response.error())));
});
