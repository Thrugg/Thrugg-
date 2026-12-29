/* Hub — words, shell, offline, and what Hub must never do. node --test hub/test/shell.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import { T, t } from '../js/i18n.js';
import { S, KEY, setLang, load } from '../js/store.js';
import { appsIn } from '../js/apps.js';
import { grid, panel } from '../js/ui.js';
const root = new URL('../', import.meta.url), read = p => readFileSync(new URL(p, root), 'utf8'), js = ['js/', 'js/w/'].flatMap(d => readdirSync(new URL(d, root)).filter(f => f.endsWith('.js')).map(f => d + f)), src = Object.fromEntries(js.map(f => [f, read(f)])), code = Object.entries(src).filter(([f]) => f !== 'js/land.js'), html = read('index.html'), sw = read('sw.js');

test('words: English and French for each, with the same values in both', () => { const vars = s => [...new Set(s.match(/\{\w+\}/g) || [])].sort(); for (const [k, v] of Object.entries(T)) { assert.equal(v.length, 2, k); assert.ok(v[0] && v[1], k); assert.deepEqual(vars(v[0]), vars(v[1]), k); assert.doesNotMatch(v.join(), /—/, k); } });
test('words: every key the code asks for exists', () => {
  const all = code.map(([, s]) => s).join('\n') + html, used = new Set([...[...all.matchAll(/\bt\('([\w.]+)'/g)].map(m => m[1]), ...[...html.matchAll(/data-(?:t|aria)="([\w.]+)"/g)].map(m => m[1])]); for (const k of used) assert.ok(k.endsWith('.') || T[k], k);
  for (const w of ['weighed', 'measured', 'tested', 'saved', 'night']) for (const d of ['today', 'yesterday', 'on']) assert.ok(T[`fresh.${w}.${d}`], w + d); for (const [f, s] of code.filter(([f]) => f.startsWith('js/w/'))) for (const m of s.matchAll(/(?:none\([^()]*?|no\(|all\()'(\w+)'\)/g)) assert.ok(T['none.' + m[1]], f + ' ' + m[1]); assert.ok(T['none.engine']);
});
test('language: the one thing kept on the device', () => {
  const kept = {}; globalThis.localStorage = { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = String(v); }, removeItem: k => { delete kept[k]; } }; setLang('fr'); assert.equal(t('signOut'), 'Se déconnecter'); assert.deepEqual(Object.keys(kept), [KEY]); assert.deepEqual(Object.keys(JSON.parse(kept[KEY])).sort(), ['lang', 'v']); S.lang = 'en'; load(); assert.equal(S.lang, 'fr'); kept[KEY] = '{broken'; load(); setLang('en'); delete globalThis.localStorage;
  const sets = code.flatMap(([f, s]) => [...s.matchAll(/localStorage\.setItem|sessionStorage|indexedDB|document\.cookie/g)].map(() => f)); assert.deepEqual(sets, ['js/store.js']);
});

test('Hub only reads: no write to the database, no syncing of another app’s state', () => {
  for (const [f, s] of code) { const c = s.replace(/\/\*[\s\S]*?\*\/|\/\/ .*$/gm, ''); assert.doesNotMatch(c, /\.(insert|upsert|update|delete|rpc|upload|storage)\s*\(|\.storage\b|\bmirror\b|\.functions\b/, f); assert.doesNotMatch(c, /\bmethod\s*:/, f); }
  assert.equal(code.flatMap(([, s]) => [...s.matchAll(/\.from\('(\w+)'\)/g)].map(m => m[1])).join(), 'app_state'); assert.match(src['js/rows.js'], /\.select\('owner,app,data,client_ts'\)\.eq\('owner', uid\)/);
});
test('no script from elsewhere; the vendored library is the one with the fingerprint', () => {
  const tags = [...html.matchAll(/<(?:script|link)\b[^>]*>/g)].map(m => m[0]); for (const x of tags) assert.doesNotMatch(x, /(?:src|href)="(?:https?:)?\/\//, x); const sri = html.match(/vendor\/supabase\.js" integrity="sha384-([^"]+)"/)[1]; assert.equal(createHash('sha384').update(readFileSync(new URL('vendor/supabase.js', root))).digest('base64'), sri);
  const csp = html.match(/Content-Security-Policy" content="([^"]+)"/)[1], url = readFileSync(new URL('../cloud.js', root), 'utf8').match(/url: '([^']+)'/)[1]; assert.match(csp, /default-src 'none'/); assert.match(csp, /script-src 'self';/); assert.ok(csp.includes(`connect-src 'self' ${url};`)); assert.doesNotMatch(csp, /unsafe|\*/);
  assert.match(html, /<script defer src="\.\.\/cloud\.js" data-read-only><\/script>/, 'cloud.js may put another account\'s data away; on this page it must only look');
  assert.doesNotMatch(html, /\sstyle="|\son\w+="|<script>|<style/); for (const [f, s] of code) assert.doesNotMatch(s, / style="| on(?:click|load|error)="/, f);
});
test('no figure, address or account in the files', () => { for (const f of ['index.html', 'sw.js', 'manifest.webmanifest', 'app.css', 'SECURITY.md', 'README.md', 'MAINTAINING.md', ...js]) assert.doesNotMatch(read(f), /[\w.+-]+@(?!example\.test)[\w-]+\.(?:com|de|fr|net|org)\b|(?!0{8}-)[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i, f); });
test('Hub is linked from nowhere', () => { for (const f of ['../apps/index.html', '../README.md', '../index.html']) assert.doesNotMatch(read(f), /href="[^"]*\bhub\/|\]\([^)]*\bhub\/|\bhub\/\)/i, f); });

test('apps: every app of the list, with its picture and name', () => { const list = read('../apps/index.html'), a = appsIn(list); assert.equal(a.length, (list.match(/<a\b[^>]*class="[^"]*app/g) || []).length || a.length); assert.ok(a.length >= 18); for (const x of a) { assert.ok(x.name && x.href); assert.ok(x.icon ? existsSync(new URL(x.icon, root)) : x.letter, x.name); } assert.equal((grid(a).match(/<li>/g) || []).length, a.length); assert.match(grid([]), /could not be read/); assert.deepEqual(appsIn('<html>changed'), []); });
test('the list of apps: a closed panel in the header, before the page, opened by a button that says so', () => {
  assert.match(html, /<button id="menu" data-aria="openApps" aria-expanded="false" aria-controls="apps">/); assert.match(html, /<nav id="apps" data-aria="apps" hidden><\/nav>/); assert.ok(html.indexOf('id="apps"') < html.indexOf('</header>')); assert.match(html, /<div id="veil" hidden><\/div>/);
  const css = read('app.css'); assert.match(css, /#apps \{ position: absolute/); assert.doesNotMatch(css, /data-phase=\w+\] #apps/, 'the same signed in and signed out');
});
test('signed out: the sign-in and the discoveries come first, the Earth after them', () => { const at = ['id="gate"', 'id="day"', 'id="earth"'].map(x => html.indexOf(x)); assert.deepEqual([...at].sort((a, b) => a - b), at); assert.doesNotMatch(read('app.css'), /order: -1/); });
test('signed out, the page itself holds no widget', () => { assert.match(html, /<section id="me" data-aria="deck"><\/section>/); assert.equal(panel({ phase: 'out' }, null, '2026-06-17'), ''); });

/* the service worker, run for real against a pretend cache and a pretend network */
function worker(online = true) {
  const stores = new Map(), on = {}, asked = [], base = 'https://site.test/Thrugg-/hub/sw.js', abs = u => new URL(typeof u === 'string' ? u : u.url, base).href, file = u => { let p = new URL(u).pathname.replace(/^\/Thrugg-\//, ''); if (!p || p.endsWith('/')) p += 'index.html'; return new URL('../' + p, root); };
  const fetch = async r => { const u = abs(r); asked.push(u); if (!w.online) throw new TypeError('offline'); const f = file(u); return existsSync(f) ? new Response(readFileSync(f)) : new Response('', { status: 404 }); };
  const cache = m => ({ addAll: async us => { for (const u of us) { const r = await fetch(u); if (!r.ok) throw new Error('missing ' + u); m.set(abs(u), r); } }, put: async (k, v) => { m.set(abs(k), v); }, match: async (k, o) => { const h = abs(k), hit = m.get(h) || (o?.ignoreSearch ? m.get(h.split('?')[0]) : null); return hit?.clone(); } });
  const caches = { open: async n => { if (!stores.has(n)) stores.set(n, new Map()); return cache(stores.get(n)); }, keys: async () => [...stores.keys()], delete: async n => stores.delete(n) }, w = { online, stores, asked };
  vm.runInNewContext(sw, { self: { addEventListener: (n, f) => { on[n] = f; }, skipWaiting: async () => { }, clients: { claim: async () => { } } }, caches, fetch, URL, Response, Promise, Set, location: new URL(base) });
  w.fire = async n => { let p; on[n]({ waitUntil: x => { p = x; } }); await p; }; w.get = async (u, method = 'GET') => { let p = null; on.fetch({ request: { url: abs(u), method }, respondWith: x => { p = x; } }); return p && await p; }; return w;
}
test('offline: after one visit the whole shell and both discoveries, for any day, are there', async () => {
  const w = worker(); await w.fire('install'); const [[name, kept]] = w.stores; assert.match(name, /^hub-\d{4}\.\d\d\.\d\d[a-z]$/); w.online = false;
  const need = ['./', './?source=home', 'index.html', 'app.css', 'vendor/supabase.js', '../cloud.js', '../apps/index.html', '../meridien/data/countries.json', '../meridien/img/flags.webp', '../firmament/data/creatures.json', ...JSON.parse(read('../firmament/data/index.json')).traditions.map(x => `../firmament/data/traditions/${x}.json`), ...appsIn(read('../apps/index.html')).filter(a => a.icon).map(a => a.icon)]; for (const u of need) assert.equal((await w.get(u)).status, 200, u);
  /* and everything the page's own scripts import, down to the last file; the calculations of the other apps come with their widget, signed in */
  const seen = new Set(), walk = u => { if (seen.has(u)) return; seen.add(u); assert.ok(kept.has(u), 'not kept: ' + u); const s = readFileSync(new URL('..' + new URL(u).pathname.replace('/Thrugg-', ''), root), 'utf8'); for (const m of s.matchAll(/(?:from|import\()\s*'(\.[^']+)'/g)) if (!m[1].startsWith('./w/') || m[1].endsWith('kit.js')) walk(new URL(m[1], u).href); }; walk('https://site.test/Thrugg-/hub/js/main.js'); assert.ok(seen.size > 14);
});
test('offline: personal figures never pass through the cache', async () => { const w = worker(); await w.fire('install'); const n = w.asked.length, url = 'https://usgsrhwnnmumsbdgcgib.supabase.co/rest/v1/app_state?select=data'; assert.equal(await w.get(url), null); assert.equal(await w.get('js/main.js', 'POST'), null); assert.equal(w.asked.length, n); for (const [, m] of w.stores) for (const k of m.keys()) assert.ok(k.startsWith('https://site.test/'), k); });
test('a new version clears Hub’s old copies and nobody else’s', async () => { const w = worker(); w.stores.set('hub-2020.01.01a', new Map()); w.stores.set('forge-1', new Map()); await w.fire('install'); await w.fire('activate'); assert.deepEqual([...w.stores.keys()].sort().map(k => k.split('-')[0]), ['forge', 'hub']); assert.ok(!w.stores.has('hub-2020.01.01a')); });
