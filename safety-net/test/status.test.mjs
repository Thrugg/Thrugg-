/* The update banner and the age of the data (js/status.js), and the promises sw.js makes to them.
   What needs a real browser (the worker life cycle itself, the look of the banner) is listed in MAINTAINING.md.
   Run with: node --test safety-net/test/*.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const T = require('../js/status.js'), S = require('../js/salary.js'), ST = require('../js/storm.js');
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const html = read('index.html'), appjs = read('js/app.js'), sw = read('sw.js');
const D = (() => { const s = html.match(/<script>([\s\S]*?)<\/script>/g).map(x => x.slice(8, -9)).filter(x => /NETSCORE/.test(x)); const ctx = {}; ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(s[0], ctx); vm.runInContext(s[1], ctx); return ctx.NETSCORE.DATA; })();
const day = s => new Date(s + 'T12:00:00');

/* ---------- a browser made of plain objects ---------- */
const NOW = T.VERSION, OLD = '2026.12.01a', NEW = '2027.01.20a';
function worker(v, state) { const l = []; return { v, state, got: [], postMessage(m) { this.got.push(m.type); }, addEventListener: (k, f) => l.push(f), to(s) { this.state = s; l.forEach(f => f()); } }; }
function browser({ page = NOW, active = null, waiting = null, installing = null, controlled = true, update, register } = {}) {
  const on = {}, regOn = {}, log = { reloads: 0, shown: [], timers: [], updates: 0 };
  const reg = { active, waiting, installing, addEventListener: (k, f) => { regOn[k] = f; }, update: async () => { log.updates++; if (update) return update(reg, regOn); } };
  const sw = { controller: controlled ? active : null, addEventListener: (k, f) => { on[k] = f; }, register: async () => { if (register) return register(); return reg; } };
  const app = T.follow({ sw, page, ask: async w => w.v, show: b => log.shown.push(b), reload: () => { log.reloads++; }, later: (f, ms) => log.timers.push([f, ms]) });
  return { app, reg, regOn, sw, log, take(w) { sw.controller = w; reg.active = w; reg.waiting = null; on.controllerchange(); }, banner: () => log.shown.at(-1) === true };
}
const settle = () => new Promise(r => setTimeout(r, 0));

test('Update: the page and the worker carry the same version, and it can be compared as text', () => {
  assert.equal('safetynet-' + T.VERSION, sw.match(/const V = '([^']+)'/)[1], 'bump VERSION in js/status.js and V in sw.js together');
  assert.match(T.VERSION, /^20\d\d\.\d\d\.\d\d[a-z]$/);
});
test('Update: what to do for each pair of versions', () => {
  assert.equal(T.action({ page: NOW, first: true, waiting: NEW }), 'none', 'first install: nothing to replace');
  assert.equal(T.action({ page: NOW }), 'none');
  assert.equal(T.action({ page: NOW, active: NOW }), 'none');
  assert.equal(T.action({ page: OLD, waiting: NEW, active: OLD }), 'banner');
  assert.equal(T.action({ page: NEW, waiting: NEW, active: OLD }), 'promote', 'the page came fresh from the network: only its offline copy is behind');
  assert.equal(T.action({ page: OLD, active: NEW }), 'banner', 'another tab let the new one in');
  assert.equal(T.action({ page: NEW, active: OLD }), 'none');
  assert.equal(T.action({ page: NOW, waiting: null, active: NOW }), 'banner', 'a waiting worker that gives no version is still a newer one to the browser');
  assert.equal(T.action({ page: NOW, waiting: undefined, active: null }), 'none', 'a worker from before this feature does not answer');
});
test('Update: the first install shows no banner, never reloads and asks no worker to skip', async () => {
  const w = worker(NOW, 'installing'), b = browser({ installing: w, controlled: false });
  await b.app.ready; w.to('installed'); await settle(); b.take(w); await settle();
  assert.ok(!b.log.shown.includes(true)); assert.equal(b.log.reloads, 0); assert.deepEqual(w.got, []);
});
test('Update: offline is quiet, whether the worker cannot be registered or cannot be checked', async () => {
  const a = browser({ active: worker(NOW), update: () => { throw new TypeError('Failed to fetch'); } });
  await a.app.ready; assert.equal(await a.app.check(1e6), 'offline'); assert.ok(!a.banner()); assert.equal(a.log.reloads, 0);
  const c = browser({ register: () => { throw new Error('no network'); } });
  assert.equal(await c.app.ready, 'none'); assert.equal(await c.app.check(1e6), 'none'); assert.equal(c.log.reloads, 0);
});
test('Update: a page left open gets the banner, and only a tap lets the new worker in, with one reload', async () => {
  const n = worker(NEW, 'installing');
  const b = browser({ page: OLD, active: worker(OLD), update: (reg, on) => { reg.installing = n; on.updatefound(); } });
  await b.app.ready; assert.ok(!b.banner());
  await b.app.check(1e6); b.reg.installing = null; b.reg.waiting = n; n.to('installed'); await settle();
  assert.ok(b.banner()); assert.equal(b.log.reloads, 0); assert.deepEqual(n.got, [], 'nothing happens before the tap');
  b.app.tap(); b.app.tap(); assert.deepEqual(n.got, ['skip'], 'two taps, one message'); assert.equal(b.log.reloads, 0, 'waits until the worker is in charge');
  b.take(n); await settle(); b.take(n); b.log.timers.forEach(t => t[0]()); await settle();
  assert.equal(b.log.reloads, 1, 'however many events follow, one reload');
});
test('Update: after the reload the page is the new one, so nothing starts again', async () => {
  const b = browser({ page: NEW, active: worker(NEW) }); await b.app.ready; await b.app.check(1e6);
  assert.ok(!b.banner()); assert.equal(b.log.reloads, 0);
});
test('Update: a worker that never takes over does not leave the tap without an effect', async () => {
  const b = browser({ page: OLD, active: worker(OLD), waiting: worker(NEW) }); await b.app.ready; b.app.tap();
  assert.equal(b.log.reloads, 0); assert.equal(b.log.timers.length, 1); assert.ok(b.log.timers[0][1] <= 5000); b.log.timers[0][0](); assert.equal(b.log.reloads, 1);
});
test('Update: a page opened fresh lets its own worker in without a banner and without a reload', async () => {
  const w = worker(NEW), b = browser({ page: NEW, active: worker(OLD), waiting: w }); await b.app.ready;
  assert.deepEqual(w.got, ['skip']); assert.ok(!b.banner()); b.take(w); await settle(); assert.equal(b.log.reloads, 0); assert.ok(!b.banner());
});
test('Update: a second open tab is told, not reloaded, when another tab updates', async () => {
  const b = browser({ page: OLD, active: worker(OLD) }); await b.app.ready; b.take(worker(NEW)); await settle();
  assert.equal(b.log.reloads, 0); assert.ok(b.banner()); b.app.tap(); assert.equal(b.log.reloads, 1);
});
test('Update: checks are at most one a minute', async () => {
  const b = browser({ active: worker(NOW) }); await b.app.ready; await b.app.check(1e6); await b.app.check(1e6 + 59000); assert.equal(b.log.updates, 1); await b.app.check(1e6 + 61000); assert.equal(b.log.updates, 2);
});
test('Update: the worker waits by itself, answers for its version and moves only when asked', () => {
  const on = {}, port = { sent: [], postMessage(x) { this.sent.push(x); } }; let skipped = 0, cached = null;
  const cache = { addAll: async l => { cached = l; }, put() {}, match: async () => null };
  const self = { addEventListener: (k, f) => { on[k] = f; }, skipWaiting: () => { skipped++; }, clients: { claim: async () => {} } };
  vm.runInNewContext(sw, { self, caches: { open: async () => cache, keys: async () => [], match: async () => null, delete: async () => {} }, location: { origin: 'https://x' }, Request: class { constructor(u, o) { this.u = u; this.cache = o.cache; } }, URL, Response, fetch: async () => { throw new Error('offline'); } });
  let job; on.install({ waitUntil: p => { job = p; } });
  return job.then(() => {
    assert.equal(skipped, 0, 'installing alone never takes over a page that is open');
    assert.ok(cached.every(r => r.cache === 'reload'), 'the new copy is not made from old files in the browser cache');
    on.message({ data: { type: 'version' }, ports: [port] }); assert.deepEqual(port.sent, ['safetynet-' + T.VERSION]); assert.equal(skipped, 0);
    on.message({ data: { type: 'skip' }, ports: [] }); assert.equal(skipped, 1);
    on.message({ data: null, ports: [] }); on.message({ data: { type: 'x' }, ports: [] }); assert.equal(skipped, 1);
  });
});
test('Update: every script and style of the page is in the offline copy, and the page has the banner and the version line', () => {
  const list = sw.match(/const CORE = \[([^\]]+)\]/)[1], files = [...html.matchAll(/<script src="([^"]+)"/g), ...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m => m[1]).filter(u => !/^https?:/.test(u));
  assert.ok(files.length >= 6); files.forEach(f => assert.ok(list.includes("'" + f + "'"), f));
  ['updateBar', 'verText', 'verState'].forEach(id => assert.equal(html.split('id="' + id + '"').length, 2, id));
  assert.match(html, /id="updateBar" role="status"/); assert.ok(!/serviceWorker/.test(html), 'one place registers the worker: js/status.js');
  assert.ok(!/confirm\(|alert\(/.test(read('js/status.js')), 'the banner never blocks');
});

/* ---------- how old the data is ---------- */
test('Data age: 13 months are fine, one day more is not', () => {
  assert.equal(T.isStale('2026-09-26', day('2027-10-26')), false); assert.equal(T.isStale('2026-09-26', day('2027-10-27')), true);
  assert.equal(T.isStale('2026-12-28', day('2026-12-31')), false);
  assert.equal(T.isStale('2026-01-31', day('2027-02-28')), false, 'a month without a 31st ends on its last day'); assert.equal(T.isStale('2026-01-31', day('2027-03-01')), true);
  assert.equal(T.isStale('2025-11', day('2026-12-30')), false, 'a month counts from its last day'); assert.equal(T.isStale('2025-11', day('2026-12-31')), true);
  assert.equal(T.isStale('2026-Q3', day('2027-10-30')), false); assert.equal(T.isStale('2025', day('2027-01-31')), false); assert.equal(T.isStale('2025', day('2027-02-01')), true);
  assert.equal(T.isStale('2025-Q4 to 2026-Q3', day('2027-10-30')), false, 'a span counts from its end');
  ['', null, undefined, 'soon', '2026-13', '2026-02-30', '26-01-01'].forEach(x => assert.equal(T.isStale(x, day('2026-12-31')), null, String(x)));
});
test('Data age: the line names each date, and the warning only what is too old', () => {
  const list = [{ name: 'benefit rules', date: '2026-09-26' }, { name: 'markets', date: '2026-12-07' }, { name: 'rent in X', date: '2026-12', quiet: true }];
  const a = T.stamp(list, day('2026-12-31')); assert.deepEqual([a.stale, a.warning], [false, '']); assert.equal(a.text, 'Data as of: benefit rules 26 Sep 2026 · markets 7 Dec 2026.');
  const b = T.stamp(list, day('2027-11-01')); assert.ok(b.stale); assert.match(b.warning, /^Out of date, more than 13 months old: benefit rules \(26 Sep 2026\)\. /); assert.ok(!/markets|rent/.test(b.warning));
  assert.match(T.stamp(list, day('2028-06-01')).warning, /rent in X \(Dec 2026\)/, 'a quiet date speaks up once it is old');
  const c = T.stamp([{ name: 'x', date: '' }], day('2026-12-31')); assert.ok(c.stale, 'no date is not a fresh date'); assert.match(c.warning, /x \(no date\)/);
  const many = T.stamp([{ name: 'pay', date: '2026-12-28' }].concat(...Array.from({ length: 40 }, (_, i) => ({ name: 'rent in city ' + i, date: '2025-01', quiet: true }))), day('2026-12-31'));
  assert.match(many.warning, /city 0 \(Jan 2025\), rent in city 1 \(Jan 2025\), rent in city 2 \(Jan 2025\) and 37 more\./); assert.ok(!/city/.test(many.text)); assert.ok(many.warning.length < 260);
});
test('Data age: Score, Storm, Fortress, Compare, Move, Salaries and Guide each say it, from dates that are in the data', () => {
  const need = { 'p-score': 'rules', 'p-storm': 'market', 'p-fortress': 'market', 'p-compare': 'rules', 'p-move': 'rules', 'p-salaries': 'salaries', 'p-guide': 'rules' };
  for (const [id, k] of Object.entries(need)) { const m = html.match(new RegExp('id="' + id + '"[^>]*>\\s*<p class="stamp" data-stamp="([^"]+)"')); assert.ok(m, id); assert.ok(m[1].split(' ').includes(k), id); }
  [D.ASOF, D.FX.date, ST.MARKET.asof, S.DATA.ASOF, S.DATA.READ, S.DATA.IND_SRC.date].forEach(d => assert.ok(T.dayOf(d), d));
  S.DATA.CITIES.forEach(c => [c.pay, c.rent].filter(Boolean).forEach(x => assert.ok(T.dayOf(x.date), c.k + ' ' + x.date)));
  assert.match(appjs, /rules: \{ name: 'benefit rules', date: D\.ASOF \}/); assert.match(appjs, /date: ST\.MARKET\.asof/); assert.match(appjs, /date: window\.SALARY\.DATA\.ASOF/);
});
test('Data age: none of these dates is typed into the page or the interface', () => {
  const page = html.replace(/<script>[\s\S]*?<\/script>/g, ''), t = d => { const p = T.dayOf(d), M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][p[1] - 1]; return new RegExp(p[2] + ' ' + M.slice(0, 3) + '(' + M.slice(3) + ')? ' + p[0]); };
  [D.ASOF, D.FX.date, ST.MARKET.asof, S.DATA.ASOF].forEach(d => { assert.ok(!t(d).test(page), 'index.html: ' + d); assert.ok(!t(d).test(appjs), 'app.js: ' + d); });
});
