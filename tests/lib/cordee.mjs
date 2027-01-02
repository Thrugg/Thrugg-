/* Cordée's own scripts in an empty page: nothing on screen, no network, and a clock that can be set.
   boot() is never called, so every test starts from what it puts in itself. */
import fs from 'node:fs';
import vm from 'node:vm';
export const ROOT = new URL('../../', import.meta.url);
export const read = p => fs.readFileSync(new URL(p, ROOT), 'utf8');
export const FILES = read('tools/build.py').match(/^JS = \[(.*)\]$/m)[1].match(/[\w.]+\.js/g);

/* An XML reader good enough for the GPX files of the tests. */
function xml(text) {
  const el = tag => ({ tag, attrs: {}, kids: [], text: '', getAttribute(k) { return this.attrs[k] ?? null; }, get textContent() { return this.text + this.kids.map(k => k.textContent).join(''); }, getElementsByTagName(t) { return this.kids.flatMap(k => [...(k.tag === t ? [k] : []), ...k.getElementsByTagName(t)]); } });
  const plain = s => s.replace(/&(lt|gt|quot|amp);/g, (_, c) => ({ lt: '<', gt: '>', quot: '"', amp: '&' }[c])), root = el('#'), up = [root];
  for (const m of text.matchAll(/<\?[^>]*>|<(\/?)([\w:]+)((?:\s+[\w:]+="[^"]*")*)\s*(\/?)>|([^<]+)/g)) {
    if (m[5] !== undefined) up.at(-1).text += plain(m[5]);
    else if (m[1]) up.pop();
    else if (m[2]) { const e = el(m[2]); for (const a of m[3].matchAll(/([\w:]+)="([^"]*)"/g)) e.attrs[a[1]] = plain(a[2]); up.at(-1).kids.push(e); if (!m[4]) up.push(e); }
  }
  return root;
}

export function app({ now = '2027-01-09T09:00:00+01:00', hikes = [], photos = {}, local = {} } = {}) {
  const t0 = Date.parse(now), store = new Map(Object.entries(local).map(([k, v]) => ['cordee.' + k, JSON.stringify(v)])), writes = [];
  class Clock extends Date { constructor(...a) { a.length ? super(...a) : super(t0); } static now() { return t0; } }
  const none = new Proxy(function () { }, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'length' ? 0 : k === Symbol.iterator ? [][Symbol.iterator] : none, apply: () => none, set: () => true });
  const window = {
    console, URL, URLSearchParams, TextEncoder, structuredClone, Intl, Date: Clock, setTimeout: () => 0, clearTimeout() { }, setInterval: () => 0, clearInterval() { },
    matchMedia: () => ({ matches: false, addEventListener() { } }), fetch: () => Promise.reject(new Error('no network in tests')), AbortController, File: class { }, Blob,
    navigator: { onLine: true }, location: { hostname: 'example.github.io', pathname: '/x/', href: 'https://example.github.io/x/', hash: '', origin: 'https://example.github.io' },
    localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => { writes.push(k); store.set(k, String(v)); }, removeItem: k => store.delete(k) },
    document: { readyState: 'loading', documentElement: { dataset: {} }, addEventListener() { }, querySelector: () => null, querySelectorAll: () => [], createElement: () => none, head: none, body: none, getElementById: () => null },
    addEventListener() { }, DOMParser: class { parseFromString(t) { return xml(t); } }, isSecureContext: true
  };
  window.window = window.self = window.globalThis = window; vm.createContext(window);
  const names = 'LS S ITEMS HK HBY HIKES DRIVE WX SNOW wxDay driveTs VERSION STALE_DAYS WEIGHT DEFAULTS F_DEFAULT Freshness Update Media Weekend UI Packs Routes Gpx GpxOut Similar Parking Backup Sync enrich rebuildHikes stripHike saveHike putItem storeItems dayParts dayScore dinMinutes yourTime pace sunTimes latestStart hhmm dogStatus dogReasons doneMap isWish inSeason lineStats loadOverview useWX PHOTOS'.split(' ');
  const get = names.map(n => `get ${n}() { return ${n}; }`).join(','), set = ['HIKES', 'DRIVE', 'WX', 'SNOW', 'wxDay', 'driveTs'].map(n => `set ${n}(v) { ${n} = v; }`).join(',');
  vm.runInContext(`let HIKES = ${JSON.stringify(hikes)}; const PHOTOS = ${JSON.stringify(photos)};\n` + FILES.map(f => read('src/js/' + f)).join('\n').replace('{{VERSION}}', '2027.01.01a') + `\n;globalThis.__app = {${get},${set}};`, window);
  const a = window.__app; a.rebuildHikes();
  return Object.assign(Object.create(a), { window, store, writes, plain: v => v === undefined ? undefined : JSON.parse(JSON.stringify(v)) });
}

/* sw.js as the browser would load it at `base`. */
export function worker(base = 'https://example.github.io/x/') {
  const self = { location: new URL('sw.js', base), addEventListener() { }, clients: {}, skipWaiting() { } }, ctx = { self, URL, Headers, Response, Request, caches: {}, fetch() { }, setTimeout };
  vm.createContext(ctx); return vm.runInContext(read('sw.js') + '\n;({ V, CORE, kind, ownPath, ownPage, tileKey })', ctx);
}
