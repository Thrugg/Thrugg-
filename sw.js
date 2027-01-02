/* Cordée offline support.
   Only Cordée's own files are handled here. Every other app in this repository has its own folder, and most have their own
   worker: requests for their files, and requests made by their pages, pass through untouched.
   - The app, the catalogue and its libraries: the network first, the last good copy without signal.
   - The one checked photo of a hike, from Wikimedia Commons: kept once seen. Pictures from the search "near the top" are not.
   - Map tiles and terrain: kept as you look at them (newest 2,500), so an area you opened at home still draws on the trail.
     A hike prepared with "Prepare offline" has its own store, which is never trimmed (see src/js/offline.js).
   - Weather: the last forecast you loaded is shown when there is no signal, with the time it was fetched.
   Sign-in, sync, routing and place search always go to the network.
   A new version waits until the page lets it in (src/js/status.js), so it never changes an open page under your hands. */
const V = 'cordee-2027.01.02a', TILES = 'cordee-tiles-1', HERO = 'cordee-hero-1', PACK = 'cordee-pack-', TILE_MAX = 2500;
const CORE = ['./', 'index.html', 'data/hikes.json', 'data/routes.json', 'cloud.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png',
  'vendor/maplibre-gl.js', 'vendor/maplibre-gl.css', 'vendor/maplibre-contour.js', 'fonts/fonts.css',
  'fonts/barlow-latin-400-normal.woff2', 'fonts/barlow-latin-500-normal.woff2', 'fonts/barlow-latin-600-normal.woff2',
  'fonts/barlow-condensed-latin-500-normal.woff2', 'fonts/barlow-condensed-latin-600-normal.woff2',
  'fonts/spectral-latin-400-italic.woff2', 'fonts/spectral-latin-500-italic.woff2', 'fonts/spectral-latin-500-normal.woff2', 'fonts/spectral-latin-600-normal.woff2'];
const LIBS = ['cdn.jsdelivr.net'];   // the sync and text-recognition libraries
const WEATHER = ['api.open-meteo.com'];
const BASE = new URL('./', self.location).pathname;

/* ── What belongs to Cordée ── */
/* The path of one of Cordée's own files, or null: the page itself, the files in CORE, fonts/ and vendor/. */
function ownPath(pathname) {
  if (!pathname.startsWith(BASE)) return null;
  const p = pathname.slice(BASE.length);
  return p === '' || CORE.includes(p) || /^(fonts|vendor)\/[\w.-]+$/.test(p) ? p : null;
}
/* Is this the address of Cordée's page? (An address that says only the site, as the browser sends it to other sites, is "maybe".) */
function ownPage(url) {
  if (!url) return 'maybe';
  let u; try { u = new URL(url); } catch (e) { return 'maybe'; }
  if (u.protocol === 'blob:' || u.protocol === 'about:') return 'maybe';   // the map's helper threads; their address says nothing about the page they work for
  if (u.origin !== self.location.origin) return 'no';
  if (u.pathname === BASE || u.pathname === BASE + 'index.html') return 'yes';
  return u.pathname === '/' || ownPath(u.pathname) !== null ? 'maybe' : 'no'; // a library or a stylesheet of ours asking for its parts
}
/* Which of our ways to answer fits this request; '' means: not ours, leave it alone. */
function kind(url, method, referrer, mode) {
  if (method !== 'GET') return '';
  const u = new URL(url), h = u.hostname;
  if (u.origin === self.location.origin) {
    const p = ownPath(u.pathname);
    if (p === null || ownPage(referrer) === 'no' && p !== '' && p !== 'index.html') return '';
    return 'own';
  }
  if (ownPage(referrer) === 'no') return '';
  if (LIBS.includes(h)) return 'lib';
  if (WEATHER.includes(h)) return 'weather';
  if (h === 'thumb.wikimedia.org' || h === 'upload.wikimedia.org') return mode === 'cors' ? 'photo' : '';   // only the checked photos are asked for this way (src/js/media.js)
  /* Only the two sources whose terms plainly allow keeping copies: the OpenFreeMap base map (the default "Cordée" style)
     and the open terrain tiles. Satellite, OpenTopoMap, swisstopo and the trails overlay need signal. */
  if (h === 'tiles.openfreemap.org') return /^\/planet\/?$/.test(u.pathname) ? 'tilejson' : 'tile';
  if (h === 's3.amazonaws.com' && u.pathname.startsWith('/elevation-tiles-prod/')) return 'tile';
  return '';
}
/* OpenFreeMap puts the date of the map into each tile's address. Kept tiles go without it, so they are still found after the next update. */
const tileKey = url => url.replace(/^(https:\/\/tiles\.openfreemap\.org\/planet)\/[^/]+\/(\d+\/\d+\/\d+\.pbf)$/, '$1/any/$2');

/* ── Life cycle ── */
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cordee-') && k !== V && k !== TILES && k !== HERO && !k.startsWith(PACK)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => {
  const t = e.data && e.data.type;
  if (t === 'version' && e.ports[0]) e.ports[0].postMessage(V);
  else if (t === 'skip') self.skipWaiting();
});

/* ── Answers ── */
const find = async (req, opts) => (await (await caches.open(V)).match(req, opts)) || Response.error();
/* The browser's own ten-minute memory is asked to check with the server, so a new version arrives at once. */
const fresh = req => req.mode === 'navigate' ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(req, { cache: 'no-cache' });
async function own(req) {
  try {
    const r = await fresh(req);
    if (r.ok) { const copy = r.clone(), c = await caches.open(V); c.put(new URL(req.url).origin + new URL(req.url).pathname, copy).catch(() => { }); }
    return r;
  } catch (e) { return find(req, { ignoreSearch: true }); }
}
async function lib(req) {
  try { const r = await fetch(req); if (r.ok) { const copy = r.clone(); caches.open(V).then(c => c.put(req, copy)).catch(() => { }); } return r; }
  catch (e) { return find(req); }
}
/* Each kept forecast carries the time it was fetched, so the page can say how old it is. */
async function weather(req) {
  const c = await caches.open(V);
  try {
    const r = await fetch(req);
    if (r.ok) { const body = await r.clone().arrayBuffer(), h = new Headers(r.headers); h.set('x-cordee-at', String(Date.now())); h.delete('content-encoding'); h.delete('content-length'); c.put(req, new Response(body, { status: 200, headers: h })).catch(() => { }); }
    return r;
  } catch (e) { return (await c.match(req)) || Response.error(); }
}
async function photo(req) {
  const c = await caches.open(HERO), hit = await c.match(req); if (hit) return hit;
  const r = await fetch(req); if (r.ok) c.put(req, r.clone()).catch(() => { });
  return r;
}
let puts = 0;
async function trim() { const c = await caches.open(TILES), ks = await c.keys(); for (let i = 0; i < ks.length - TILE_MAX; i++) await c.delete(ks[i]); }
const packed = async key => { for (const k of await caches.keys()) if (k.startsWith(PACK)) { const hit = await (await caches.open(k)).match(key); if (hit) return hit; } return null; };
async function tile(req) {
  const key = tileKey(req.url), c = await caches.open(TILES), hit = (await c.match(key)) || (await c.match(req)); if (hit) return hit;
  const net = fetch(req).then(r => { if (r.ok) { const copy = r.clone(); c.put(key, copy).catch(() => { }); if (++puts % 200 === 0) trim(); } return r; });
  const saved = await packed(key); if (!saved) return net;
  /* a bar of signal that leads nowhere: after three seconds the prepared copy is better than waiting */
  return Promise.race([net.then(r => r.ok ? r : saved, () => saved), new Promise(res => setTimeout(() => res(saved), 3000))]);
}
/* The map's table of contents must be today's one: it names the tiles that exist. */
async function tilejson(req) {
  const c = await caches.open(TILES);
  try { const r = await fetch(req); if (r.ok) c.put(req.url, r.clone()).catch(() => { }); return r; }
  catch (e) { return (await c.match(req.url)) || (await packed(req.url)) || Response.error(); }
}
/* A helper thread is ours when one of our pages is open; the apps with a map of their own have their own worker. */
async function ours(c) {
  if (ownPage(c.url) !== 'maybe') return ownPage(c.url) === 'yes';
  return !c.url.startsWith('blob:') || (await self.clients.matchAll({ type: 'window' })).some(w => ownPage(w.url) === 'yes');
}
const ANSWER = { own, photo, lib, weather, tile, tilejson };

self.addEventListener('fetch', e => {
  const req = e.request, k = kind(req.url, req.method, req.referrer, req.mode); if (!k) return;
  if (ownPage(req.referrer) === 'yes' || req.mode === 'navigate' || new URL(req.url).origin === self.location.origin || !e.clientId) { e.respondWith(ANSWER[k](req)); return; }
  /* another site's address and no word on who asks: look which page it is before touching anything */
  e.respondWith(self.clients.get(e.clientId).then(async c => (!c || await ours(c)) ? ANSWER[k](req) : fetch(req)));
});
