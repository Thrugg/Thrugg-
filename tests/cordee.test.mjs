/* Cordée: scoring, filters, freshness, pictures, offline packs, service worker, logo. Every hike, name and figure here is invented.
   Run with: node --test tests/*.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { app, worker, read, ROOT, FILES } from './lib/cordee.mjs';

const hike = (id, o = {}) => ({ id, n: 'Invented ' + id, ar: 'Area ' + id, rg: 'Nowhere', c: 'AT', p: [[47.3, 11.3], [47.32, 11.33]], hi: 1, tk: 'peak', ty: 'out', km: 8, up: 600, mx: 1700, lo: 1100, g: 'moderate', sc: 'T2', tg: ['views'], ss: [1, 12], d: { r: 'free', t: 'ok', src: 'rule' }, b: 'Invented.', ref: ['https://example.org/route'], ad: '2026-11-15', ...o });
const DAYS = ['2027-01-09', '2027-01-10', '2027-01-11'], CLEAR = { code: [0, 0, 0], tx: [8, 8, 8], tn: [0, 0, 0], ps: [0, 0, 0], pp: [0, 0, 0], sun: [28000, 28000, 28000], gust: [15, 15, 15] };
const at = iso => Date.parse(iso + '+01:00');
function ready(hikes, o = {}) {   // Saturday 9 January 2027, nine o'clock, everything known
  const a = app({ now: '2027-01-09T07:00:00+01:00', hikes, local: { settings: { dogName: 'Rex' } }, ...o });
  a.WX = { ts: at('2027-01-09T06:00:00'), days: DAYS, by: Object.fromEntries(hikes.map(h => [h.id, structuredClone(CLEAR)])) };
  a.SNOW = { ts: at('2027-01-09T05:00:00'), by: Object.fromEntries(hikes.map(h => [h.id, 0])) };
  a.DRIVE = Object.fromEntries(hikes.map(h => [h.id, 60])); a.driveTs = at('2027-01-08T10:00:00');
  return a;
}
const row = (p, k) => p.work.find(w => w.k === k);
const assess = (a, id = 'a', day = '2027-01-10') => a.Weekend.assess(a.HBY[id], day, a.Weekend.context(new a.window.Date()));

/* ---- weather ---- */
test('day score: a clear calm day is 100, every deduction is named, and they add up', () => {
  const a = app(); assert.equal(a.dayScore(CLEAR, 0), 100);
  const bad = { ...CLEAR, code: [63], pp: [80], ps: [9], sun: [0], gust: [70], tx: [-8] }, p = a.dayParts(bad, 0);
  assert.ok(p.score < 35); assert.ok(p.parts.length >= 4); assert.equal(p.score, Math.round(Math.max(0, Math.min(100, 100 + p.parts.reduce((t, x) => t + x[1], 0)))));
});
test('day score: one missing value means no score, never a neutral one', () => {
  const a = app();
  for (const k of ['code', 'pp', 'ps', 'sun', 'gust', 'tx']) { const w = { ...CLEAR, [k]: [null, 0, 0] }, p = a.dayParts(w, 0); assert.equal(p.score, null, k); assert.equal(p.missing.length, 1, k); assert.equal(a.dayScore(w, 1) != null, true); }
  assert.equal(a.dayScore(undefined, 0), null); assert.equal(a.dayScore(CLEAR, -1), null);
});
test('a kept forecast drops the days that have passed', () => {
  const a = app({ now: '2027-01-10T09:00:00+01:00' }); a.useWX({ v: 2, ts: at('2027-01-09T06:00:00'), days: DAYS, by: { a: CLEAR } });
  assert.equal(a.WX.days[a.wxDay], '2027-01-10');
});

/* ---- times ---- */
test('walking time: DIN 33466, and your own pace learned from three timed hikes', () => {
  const a = app({ hikes: [hike('a')] }), h = a.HBY.a;
  assert.equal(Math.round(a.dinMinutes(8, 600, 600)), 252);   // 2 h flat, 2 h up and 1 h 12 down: the longer part (3 h 12) plus half of the shorter
  assert.equal(a.pace().auto, false); assert.equal(a.yourTime(h) % 5, 0);
  for (const i of [1, 2, 3]) a.putItem('log:' + i, 'log', { hike: 'a', date: '2026-10-0' + i, dur: Math.round(h.din * .75), who: [0], km: 8, up: 600, dn: 600 });
  assert.equal(a.pace().auto, true); assert.ok(Math.abs(a.pace().f - .75) < .02);
});
test('daylight: sun times are right for known places, and the latest start keeps an hour before sunset', () => {
  const a = app(), near = (got, want, m) => assert.ok(Math.abs(got - want) <= 3, `${m}: ${a.hhmm(got)}`);
  const w = a.sunTimes('2027-01-02', 48.137, 11.575); near(w.rise, 8 * 60 + 4, 'sunrise in January'); near(w.set, 16 * 60 + 31, 'sunset in January');
  const s = a.sunTimes('2026-06-21', 48.137, 11.575); near(s.rise, 5 * 60 + 13, 'sunrise in June, summer time'); near(s.set, 21 * 60 + 17, 'sunset in June, summer time');
  const b = ready([hike('a')]), p = assess(b), sun = b.sunTimes('2027-01-10', 47.3, 11.3);
  assert.ok(p.why.some(x => x.startsWith('Leave the car by ' + b.hhmm(sun.set - 60 - b.yourTime(b.HBY.a)))), p.why.join('; '));
});

/* ---- dog ---- */
test('dog: verdicts and reasons; a rule nobody noted stays unknown', () => {
  const a = app({ hikes: [hike('ok'), hike('ban', { d: { r: 'banned', t: 'ok' } }), hike('ladder', { d: { r: 'free', t: 'no' } }), hike('care', { d: { r: 'leash', t: 'care' } })] }), st = id => a.dogStatus(a.HBY[id]).s;
  assert.deepEqual(['ok', 'ban', 'ladder', 'care'].map(st), ['good', 'no', 'no', 'care']);
  a.putItem('hike:my-1', 'hike', a.plain(hike('x', { id: undefined, d: {} }))); a.rebuildHikes();
  assert.equal(st('my-1'), 'unknown'); assert.match(a.dogReasons(a.HBY['my-1']).map(x => x[1]).join(' '), /Nobody has noted/);
  a.saveHike(a.HBY['my-1'], { d: { r: 'leash', t: 'ok', src: 'gen' } }); a.rebuildHikes(); assert.notEqual(st('my-1'), 'unknown');
});

/* ---- filters and similar hikes ---- */
const shown = (a, f) => { a.UI.state.f = { ...a.plain(a.F_DEFAULT), ...f }; return a.plain(a.UI.compute().map(h => h.id)).sort(); };
test('filters: distance, grade, dog, status and search', () => {
  const a = app({ hikes: [hike('a', { km: 4 }), hike('b', { g: 'hard', d: { r: 'banned', t: 'ok' } }), hike('c', { km: 15, n: 'Blue tarn', tg: ['lake'] })] });
  assert.deepEqual(shown(a, {}), ['a', 'b', 'c']); assert.deepEqual(shown(a, { dog: 'allowed' }), ['a', 'c']);
  a.UI.state.q = 'tarn'; assert.deepEqual(shown(a, {}), ['c']); a.UI.state.q = '';
  a.putItem('log:1', 'log', { hike: 'a', date: '2026-10-01' }); assert.deepEqual(shown(a, { status: 'done' }), ['a']); assert.deepEqual(shown(a, { status: 'todo' }), ['b', 'c']);
});
test('exposure: "no serious exposure" drops only what is known to be serious; unknown goes only when asked', () => {
  const r = 'https://example.org/route', a = app({ hikes: [hike('none', { ex: 0, exr: r }), hike('some', { ex: 1, exr: r }), hike('airy', { ex: 2, exr: r }), hike('unsaid')] });
  assert.deepEqual(shown(a, { ex: true }), ['none', 'some', 'unsaid']); assert.deepEqual(shown(a, { ex: true, exKnown: true }), ['none', 'some']); assert.deepEqual(shown(a, { exKnown: true }), ['airy', 'none', 'some', 'unsaid']);
  assert.match(a.UI.detailHTML(a.HBY.unsaid), /Exposure: not known/); assert.match(a.UI.detailHTML(a.HBY.airy), /Serious exposure/);
  a.UI.state.f = { ...a.plain(a.F_DEFAULT), ex: true }; assert.match(a.UI.row(a.HBY.unsaid, {}), /exposure not known/);
});
test('more like this: the same area, grade and features rank first, and never the hike itself', () => {
  const a = app({ hikes: [hike('a', { ar: 'X', tg: ['lake', 'swim'] }), hike('twin', { ar: 'X', tg: ['lake', 'swim'], p: [[47.31, 11.3], [47.33, 11.33]] }), hike('far', { p: [[46.1, 8.1], [46.2, 8.2]], g: 'expert', km: 20, up: 2000, tg: ['viaferrata'] })] }), s = a.plain(a.Similar.to(a.HBY.a).map(x => x.id || x.h.id));
  assert.equal(s[0], 'twin'); assert.ok(!s.includes('a'));
});

/* ---- GPX ---- */
test('GPX: a route written by the app reads back the same', () => {
  const a = app({ hikes: [hike('a', { n: 'Peak <A> & "B"' })] }), h = a.HBY.a, c = Array.from({ length: 30 }, (_, i) => [11.3 + i * .001, 47.3 + i * .0007, 1100 + i * 20]);
  a.putItem('route:a', 'route', { c, wk: a.Routes.key(h), src: 'gpx', ts: 1 });
  const t = a.Gpx.parse(a.GpxOut.text(h)); assert.equal(t.name, h.n); assert.deepEqual(a.plain(t.c.map(p => p.slice(0, 2).map(x => +x.toFixed(6)))), c.map(p => p.slice(0, 2).map(x => +x.toFixed(6))));
  assert.ok(Math.abs(t.km - a.lineStats(c).km) < .01); assert.ok(Math.abs(t.asc - 580) < 90);
  assert.throws(() => a.Gpx.parse('<gpx></gpx>'), /No track points/);
});

/* ---- this weekend ---- */
test('weekend: which days are meant', () => {
  const a = app(), d = (s, m) => a.plain(a.Weekend.days(new Date(s), m));
  assert.deepEqual(d('2027-01-06T10:00'), ['2027-01-09', '2027-01-10']); assert.deepEqual(d('2027-01-06T10:00', 'today'), ['2027-01-06']);
  assert.deepEqual(d('2027-01-09T10:00'), ['2027-01-09', '2027-01-10']); assert.deepEqual(d('2027-01-10T10:00'), ['2027-01-10']); assert.deepEqual(d('2027-01-10T16:00'), ['2027-01-16', '2027-01-17']);
});
test('weekend: with everything known the points are the sum of the working, each with its source', () => {
  const a = ready([hike('a', { pk: [{ n: 'P', p: [47.3, 11.3], f: '5 € a day', x: 'Booking required' }], ck: '2027-01-02', ex: 0, exr: 'https://example.org/route' })]), p = assess(a);
  assert.equal(Object.values(a.plain(a.WEIGHT)).reduce((x, y) => x + y), 100);
  assert.equal(p.pts, Math.round(p.work.reduce((t, w) => t + (w.pts || 0), 0))); assert.equal(p.max, 100); assert.deepEqual(a.plain(p.unknown), []); assert.deepEqual(a.plain(p.blockers), []);
  for (const w of p.work) assert.ok(w.src, w.k + ' says where it comes from'); assert.match(row(p, 'wx').src, /Open-Meteo, forecast of/);
  assert.match(p.notes.join(' '), /Booking required/);
});
test('weekend: a missing input leaves out its clause, earns nothing and is named', () => {
  const base = assess(ready([hike('a')])), cases = {
    weather: [a => { a.WX = null; }, 'wx', /weather at the top/i, /Weather: no forecast/],
    'weather without gusts': [a => { a.WX.by.a.gust = [null, null, null]; }, 'wx', /weather at the top/i, /the forecast has no .*gust/i],
    'old weather': [a => { a.WX.ts -= 60 * 36e5; }, 'wx', /weather at the top/i, /too old/],
    snow: [a => { a.SNOW = null; }, 'snow', /snow at the top/i, /Snow at the top/],
    'old snow': [a => { a.SNOW.ts -= 100 * 36e5; }, 'snow', /snow at the top/i, /Snow at the top/]
  };
  for (const [name, [spoil, k, clause, unknown]] of Object.entries(cases)) {
    const a = ready([hike('a')]); spoil(a); const p = assess(a);
    assert.equal(row(p, k).pts, null, name); assert.ok(!p.why.some(x => clause.test(x)), name + ': ' + p.why); assert.match(p.unknown.join(' | '), unknown, name);
    assert.ok(p.pts < base.pts, name + ' must not score like a good value'); assert.equal(p.max, 100 - a.WEIGHT[k], name);
    assert.match(a.Weekend.card(p), /not counted/);
  }
  const u = assess(ready([hike('a', { pk: undefined })])); assert.match(u.unknown.join(' | '), /Exposure/); assert.match(u.unknown.join(' | '), /no car park researched/); assert.match(u.unknown.join(' | '), /Figures not re-checked/);
  const f = assess(ready([hike('a', { pk: [{ n: 'P' }] })])); assert.match(f.unknown.join(' | '), /Parking: fee, whether it must be booked/);
  const e = ready([hike('a')]); e.DRIVE = {}; assert.match(assess(e).why.join(' '), /only an estimate/);
});
test('weekend: what speaks against a hike is said, counts before the points, and hides nothing', () => {
  const a = ready([hike('snowy'), hike('closed', { ss: [6, 9] }), hike('banned', { d: { r: 'banned', t: 'ok', src: 'rule' } }), hike('long', { km: 30, up: 2400 }), hike('good', { g: 'expert' })]); a.SNOW.by.snowy = 40; a.DRIVE.good = 230;
  for (const [id, re] of [['snowy', /40 cm of snow.*model estimate/], ['closed', /Out of season/], ['banned', /published rule/], ['long', /Not enough daylight/]]) assert.match(assess(a, id).blockers.join(' '), re, id);
  const P = a.Weekend.picks(a.HK, ['2027-01-09', '2027-01-10'], a.Weekend.context(new a.window.Date())); assert.equal(P.length, 3); assert.equal(P[0].h.id, 'good', 'nothing against it beats more points, whatever the grade');
  const twin = ready([hike('a', { ar: 'X' }), hike('b', { ar: 'X' }), hike('c', { ar: 'Y' })]); assert.equal(twin.Weekend.picks(twin.HK, ['2027-01-10'], twin.Weekend.context(new twin.window.Date())).length, 2, 'one per area');
});
test('weekend: without any forecast the page says so and still ranks', () => {
  const a = ready([hike('a'), hike('b')]); a.WX = null; a.Weekend.wxState = 'failed'; const html = a.Weekend.html(new a.window.Date());
  assert.match(html, /Weather unavailable/); assert.match(html, /Invented a/); assert.ok(!/undefined|NaN|null/.test(html));
});

/* ---- freshness ---- */
test('freshness: the stamp comes from the catalogue, the warning after 60 days', () => {
  const a = app(), L = [hike('a', { ad: '2026-11-02' }), hike('b', { ad: '2026-11-15' })], i = d => a.Freshness.info(L, d);
  assert.equal(i('2027-01-14').stale, false); assert.equal(a.Freshness.warning(i('2027-01-14')), ''); assert.equal(i('2027-01-15').stale, true); assert.match(a.Freshness.warning(i('2027-01-15')), /15 Nov 2026/);
  assert.match(a.Freshness.line(i('2027-01-02')), /^2 hikes in the catalogue · last added or re-checked 15 Nov 2026$/);
  assert.equal(a.Freshness.info([...L, hike('c', { ck: '2027-01-10' })], '2027-01-15').date, '2027-01-10'); assert.equal(a.Freshness.info([hike('a', { ad: undefined })], '2027-01-15').stale, true);
});
test('freshness: each hike says when it was checked, or plainly that it was not', () => {
  const a = app(); assert.match(a.Freshness.hike(hike('a', { ck: '2027-01-10' })), /^Checked on 10 Jan 2027/); assert.match(a.Freshness.hike(hike('a')), /^Not yet re-checked/); assert.match(a.Freshness.hike(hike('a', { ref: undefined })), /^Not yet re-checked: no source/);
});
test('no text promises hikes on a schedule any more', () => {
  for (const f of ['README.md', 'MAINTAINING.md', 'data/requests.md', 'data/inbox.md', 'src/body.html', ...FILES.map(x => 'src/js/' + x)]) { const t = read(f).split('\n').filter(l => !/Prisme|Écurie|Forge|Nocturne|Tandem/.test(l)).join('\n'); assert.doesNotMatch(t, /every Monday|Monday morning|Monday update|next update\b|New hikes every week|weekly update/i, f); }
});

/* ---- update banner ---- */
test('update banner: quiet on a first visit and offline, one tap, one reload', async () => {
  const a = app(), act = o => a.Update.action({ page: '2027.01.01a', ...o });
  assert.equal(act({ first: true }), 'none'); assert.equal(act({ waiting: '2027.02.01a' }), 'banner'); assert.equal(act({ waiting: '2027.01.01a' }), 'promote'); assert.equal(act({ active: '2027.02.01a' }), 'banner'); assert.equal(act({ active: '2027.01.01a' }), 'none');
  let changed, reloads = 0, shown = [], sent = [], online = true; const waiting = { postMessage: m => sent.push(m.type) };
  const sw = { controller: { v: '2027.01.01a' }, addEventListener: (n, f) => { changed = f; }, register: async () => ({ waiting, active: {}, installing: null, addEventListener() { }, update: async () => { if (!online) throw new Error('offline'); } }) };
  const u = a.Update.follow({ sw, page: '2027.01.01a', ask: async w => w === waiting ? '2027.02.01a' : w.v, show: x => shown.push(x), reload: () => reloads++, later() { } });
  await u.ready; assert.deepEqual(shown, [true]); online = false; assert.equal(await u.check(1e6), 'offline'); assert.deepEqual(shown, [true]);
  u.tap(); u.tap(); assert.deepEqual(sent, ['skip']); assert.equal(reloads, 0); changed(); changed(); assert.equal(reloads, 1);
});

/* ---- pictures ---- */
test('pictures: every hike has a credited photo or a poster from its own line, never nothing', () => {
  const hikes = JSON.parse(read('data/hikes.json')), photos = JSON.parse(read('data/photos.json')), by = JSON.parse(read('data/routes.json')).by, a = app({ hikes, photos });
  let n = 0;
  for (const h of a.HK) {
    const html = a.Media.hero(h); if (photos[h.id]) { n++; const p = photos[h.id]; assert.match(html, /https:\/\/(thumb|upload)\.wikimedia\.org\/wikipedia\/commons\//); assert.ok(html.includes('File:') && html.includes(p.l) && p.a && p.x, h.id); assert.match(html, /alt="[^"]+"/); assert.match(a.Media.thumb(h), /loading="lazy"/); }
    else { assert.match(html, /<svg class="poster"/); assert.ok(by[h.id], h.id + ' has a line to draw'); }
  }
  assert.equal(n, Object.keys(photos).length);
});
test('posters: drawn from the line, in the right order, there and back', () => {
  const a = app({ hikes: [hike('a')] }), h = a.HBY.a; assert.match(a.Media.poster(h, true), /no photo and no route line yet/);
  a.putItem('route:a', 'route', { c: Array.from({ length: 20 }, (_, i) => [11.3 + i * .0016, 47.3 + i * .00105, 1100 + i * 30]), wk: a.Routes.key(h), src: 'gpx', ts: 1 });
  const p = a.Media.profile(h); assert.equal(p.min, 1100); assert.equal(p.max, 1670); assert.ok(Math.abs(p.goal.x - .5) < .03); assert.equal(p.pts[0].e, p.pts.at(-1).e); assert.match(a.Media.poster(h, true), /1,670 m/);
});

/* ---- offline pack ---- */
test('offline pack: ready only when everything is there, else it names what is missing', () => {
  const a = app({ hikes: [hike('a')] }), h = a.HBY.a, now = Date.parse('2027-01-09T09:00:00Z'), full = { keys: ['x', 'y'], wk: a.Routes.key(h), line: { c: [] }, pk: [], osm: [], wx: { ts: now, top: { daily: { time: DAYS } } } }, ok = { gone: 0, toc: true, shell: true, now };
  const j = (p, o) => a.plain(a.Packs.judge(h, { ...full, ...p }, { ...ok, ...o, missing: [] }));
  assert.deepEqual(j(), { s: 'ready', missing: [] });
  for (const [p, o, re] of [[{}, { gone: 1 }, /1 of 2 map tiles/], [{}, { shell: false }, /the app itself/], [{ line: null }, {}, /traced line/], [{ wk: 'old' }, {}, /changed after/], [{ wx: null }, {}, /the forecast/], [{}, { now: now + 9 * 864e5 }, /run out/], [{ osm: null }, {}, /car parks/]]) { const r = j(p, o); assert.equal(r.s, 'partial'); assert.match(r.missing.join(), re); }
});
test('offline pack: the area covers the route, and only the two open map sources are kept', () => {
  const a = app({ hikes: [hike('a')] }), h = a.HBY.a, b = a.Packs.box(h), p = a.Packs.plan(h); for (const [la, lo] of h.p) assert.ok(la > b.s && la < b.n && lo > b.w && lo < b.e);
  const z14 = p.V.filter(c => c[0] === 14); assert.ok(z14.length >= 4); assert.ok(p.n < 1500 && p.mb > 1 && p.mb < 80, `${p.n} tiles, ${p.mb} MB`); assert.ok(Math.max(...p.D.map(c => c[0])) <= 13);
  assert.doesNotMatch(read('src/js/offline.js'), /arcgis|opentopomap\.org|geo\.admin|waymarkedtrails\.org/);
});

/* ---- service worker ---- */
test('service worker: answers for Cordée only, never for another app on this site', () => {
  const w = worker(), B = 'https://example.github.io/x/', k = (u, from = B, m = 'GET', mode) => w.kind(new URL(u, B).href, m, from, mode);
  const apps = fs.readdirSync(ROOT, { withFileTypes: true }).filter(d => d.isDirectory() && fs.existsSync(new URL(d.name + '/index.html', ROOT))).map(d => d.name); assert.ok(apps.length > 15);
  for (const d of apps) { assert.equal(k(d + '/', ''), '', d); assert.equal(k(d + '/index.html', B + d + '/'), ''); assert.equal(k(d + '/sw.js'), ''); assert.equal(k('cloud.js', B + d + '/'), '', d + ' loads the shared file itself'); assert.equal(k('data/hikes.json', B + d + '/'), ''); assert.equal(k('https://api.open-meteo.com/v1/forecast', B + d + '/'), ''); }
  for (const u of ['./', 'index.html', 'data/hikes.json', 'data/routes.json', 'cloud.js', 'vendor/maplibre-gl.js', 'fonts/fonts.css', 'icon-192.png']) assert.equal(k(u), 'own', u);
  for (const u of ['README.md', 'data/changelog.md', 'src/body.html', 'sw.js']) assert.equal(k(u), '', u);
  assert.equal(k('./', B, 'POST'), '');
});
test('service worker: keeps only the map sources that allow it, and no sync or search traffic', () => {
  const w = worker(), B = 'https://example.github.io/x/', k = (u, mode) => w.kind(u, 'GET', B, mode);
  assert.equal(k('https://tiles.openfreemap.org/planet'), 'tilejson'); assert.equal(k('https://tiles.openfreemap.org/planet/2027/5/1/1.pbf'), 'tile'); assert.equal(k('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/5/1/1.png'), 'tile');
  assert.equal(w.tileKey('https://tiles.openfreemap.org/planet/2027/5/1/1.pbf'), 'https://tiles.openfreemap.org/planet/any/5/1/1.pbf');
  for (const u of ['https://a.tile.opentopomap.org/5/1/1.png', 'https://server.arcgisonline.com/x', 'https://wmts.geo.admin.ch/x', 'https://tile.waymarkedtrails.org/hiking/5/1/1.png', 'https://example.supabase.co/rest/v1/cordee_items', 'https://nominatim.openstreetmap.org/search', 'https://brouter.de/brouter', 'https://s3.amazonaws.com/other/x']) assert.equal(k(u), '', u);
  assert.equal(w.kind('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/5/1/1.png', 'GET', 'blob:https://example.github.io/1234'), 'tile', 'the map’s helper threads ask from a blob: address');
  assert.equal(w.ownPage('blob:https://example.github.io/1234'), 'maybe'); assert.equal(k('https://upload.wikimedia.org/wikipedia/commons/a/ab/X.jpg', 'cors'), 'photo'); assert.equal(k('https://upload.wikimedia.org/wikipedia/commons/a/ab/X.jpg', 'no-cors'), '');
  for (const f of w.CORE) if (f !== './') assert.ok(fs.existsSync(new URL(f, ROOT)), f + ' exists, or the install would fail');
});

/* ---- logo, manifest, page ---- */
const KNOTS = [[92, 392, 40, '#4E9BB8'], [272, 258, 40, '#D97B96'], [404, 140, 34, '#F3F5F1']];
test('logo: the given geometry and colours, every knot inside the circle a phone may cut', () => {
  const svg = read('src/logo/cordee.svg'); assert.match(svg, /viewBox="0 0 512 512"/); assert.ok(svg.includes('M92 392 C170 300 220 330 272 258 C320 192 360 196 404 140')); assert.ok(svg.includes('0,512 0,360 170,210 260,300 380,150 512,300 512,512')); assert.ok(svg.includes('0,512 170,210 260,300 380,150 512,512'));
  const [, tx, ty, k] = svg.match(/translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)/).map(Number);
  for (const [x, y, r, col] of KNOTS) { assert.ok(svg.includes(`<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>`)); assert.ok(Math.hypot(x * k + tx - 256, y * k + ty - 256) + r * k <= 512 * .4, `knot at ${x},${y}`); }
  const mark = read('index.html').match(/<svg class="mark"[\s\S]*?<\/svg>/)[0]; for (const s of svg.replace(/<!--[\s\S]*?-->/g, '').match(/<(?:rect|polygon|g|path|circle)[^>]*>/g)) assert.ok(mark.includes(s), 'the header shows the same: ' + s);
});
test('icons: drawn from today’s logo, in the right sizes, named in the manifest, and not the same as the apps page', () => {
  const size = f => { const b = fs.readFileSync(new URL(f, ROOT)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; }, M = JSON.parse(read('manifest.webmanifest'));
  for (const n of [180, 192, 512]) assert.deepEqual(size(`icon-${n}.png`), [n, n]); for (const n of [180, 192]) { assert.deepEqual(size(`apps/icon-${n}.png`), [n, n]); assert.ok(!fs.readFileSync(new URL(`apps/icon-${n}.png`, ROOT)).equals(fs.readFileSync(new URL(`icon-${n}.png`, ROOT)))); }
  for (const i of M.icons) assert.deepEqual(size(i.src).join('x'), i.sizes); assert.ok(M.icons.some(i => /maskable/.test(i.purpose) && i.sizes === '512x512')); assert.equal(M.theme_color, '#1B2A32'); assert.equal(M.start_url, './'); assert.equal(M.scope, './');
  execFileSync('python3', ['-c', 'import sys; sys.path.insert(0, "tools"); import icons; [sys.exit(o + " is older than " + s) for s, outs in icons.LOGOS.items() for o in outs if icons.drawn_from(icons.ROOT / o) != icons.fingerprint(icons.ROOT / s)]'], { cwd: ROOT });
});
test('the published page is built from today’s sources and loads no script from another site', () => {
  const html = read('index.html'); for (const f of FILES) assert.ok(html.includes(read('src/js/' + f).replace('{{VERSION}}', read('sw.js').match(/const V = 'cordee-([^']+)'/)[1]).trim()), f + ': run python3 tools/build.py');
  assert.ok(html.includes(read('src/styles.css').trim())); assert.doesNotMatch(html, /\{\{[A-Z]+\}\}/); for (const t of html.match(/<(?:script|link)\b[^>]*(?:src|href)="[^"]*"[^>]*>/g)) assert.doesNotMatch(t, /(?:src|href)="(?:https?:)?\/\//);
  assert.doesNotMatch(read('cloud.js'), /jsdelivr/);
});
const lum = h => h.match(/\w\w/g).map(x => parseInt(x, 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((t, c, i) => t + c * [.2126, .7152, .0722][i], 0), ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
test('contrast: small text reaches WCAG AA (4.5) on every ground, light and dark', () => {
  const css = read('src/styles.css'), blocks = [css.match(/:root\{([\s\S]*?)\}/)[1], css.match(/:root\[data-theme="dark"\]\{([\s\S]*?)\}/)[1], css.match(/:root:not\(\[data-theme="light"\]\)\{([\s\S]*?)\}/)[1]];
  for (const b of blocks) {
    const v = n => b.match(new RegExp(`--${n}:(#[0-9A-Fa-f]{6})`))[1], dark = lum(v('surface')) < .2;
    for (const ink of ['ink', 'ink-2', 'ink-3', 'lake-ink', 'good-ink', 'warn-ink', 'bad-ink', 'gold-ink', 'glow-ink']) for (const g of ['surface', 'surface-2', 'paper', ...(ink.startsWith('ink') ? ['lake-soft'] : [])]) assert.ok(ratio(v(ink), v(g)) >= 4.5, `${ink} on ${g} ${dark ? 'dark' : 'light'}: ${ratio(v(ink), v(g)).toFixed(2)}`);
    for (const [t, g] of [[v('on-easy'), 'easy'], [v('on-hard'), 'hard'], [v('on-easy'), 'good'], [v('on-hard'), 'bad'], ['#2A1E00', 'moderate'], ['#2A1E00', 'warn'], ['#FFFFFF', 'expert'], ['#2B0A14', 'glow']]) assert.ok(ratio(t, v(g)) >= 4.5, `text on ${g}: ${ratio(t, v(g)).toFixed(2)}`);
  }
});

/* ---- what people have entered ---- */
const ENTERED = {
  'log:1': { k: 'log', u: '2026-08-01T10:00:00.000Z', d: { hike: 'a', date: '2026-07-31', dur: 200, who: [0, 1], dog: true, rating: 4, note: 'Invented note', km: 8.1, up: 610, dn: 610, photos: [{ id: 'ph1', w: 10, h: 10 }] } },
  'mark:b': { k: 'mark', u: '2026-08-02T10:00:00.000Z', d: { wish: true } },
  'hike:a': { k: 'hike', u: '2026-08-03T10:00:00.000Z', d: { n: 'Our name for it', up: 650 } },
  'hike:my-1': { k: 'hike', u: '2026-08-04T10:00:00.000Z', d: { n: 'Invented own hike', ar: 'My hikes', c: 'DE', p: [[47.6, 11.4], [47.61, 11.42]], hi: 1, ty: 'out', km: 5, up: 300, mx: 1200, lo: 900, g: 'easy', sc: '', tg: [], ss: [5, 10], d: { r: 'free', t: 'ok' }, b: '' } },
  'route:my-1': { k: 'route', u: '2026-08-05T10:00:00.000Z', d: { c: [[11.4, 47.6, 900], [11.42, 47.61, 1200]], wk: '[[47.6,11.4],[47.61,11.42]]|out', src: 'gpx', ts: 5 } },
  'log:2': { k: 'log', u: '2026-08-06T10:00:00.000Z', x: true, d: null },
  'cfg:settings': { k: 'cfg', u: '2026-08-07T10:00:00.000Z', d: { names: ['One', 'Two'], dogName: 'Rex' } }
};
test('entries: logbook, bucket list, edits, own hikes and lines are read as they are and not rewritten', () => {
  const before = JSON.stringify(ENTERED), a = app({ hikes: [hike('a'), hike('b')], local: { items: ENTERED, settings: { names: ['One', 'Two'], dogName: 'Rex' } } });
  assert.equal(a.store.get('cordee.items'), before, 'opening the app writes nothing'); a.storeItems(); assert.equal(a.store.get('cordee.items'), before, 'nor does saving');
  assert.equal(a.HBY.a.n, 'Our name for it'); assert.equal(a.HBY.a.up, 650); assert.ok(a.HBY['my-1'].custom); assert.ok(a.isWish('b')); assert.equal(a.doneMap().a[0].note, 'Invented note'); assert.equal(a.plain(a.Routes.cached(a.HBY['my-1']).c).length, 2);
  a.saveHike(a.HBY['my-1'], { b: 'Changed' }); assert.deepEqual(a.plain(a.ITEMS['hike:my-1'].d.d), { r: 'free', t: 'ok' }, 'an edit elsewhere leaves the dog fields as they were');
  assert.deepEqual([...new Set(Object.values(a.plain(a.ITEMS)).map(v => v.k))].sort(), ['cfg', 'hike', 'log', 'mark', 'route']);
});
test('catalogue: no hike id ever disappears, and the build check refuses guessed exposure', () => {
  const ids = new Set(JSON.parse(read('data/hikes.json')).map(h => h.id)); for (const id of read('tests/fixtures/hike-ids.txt').trim().split('\n')) assert.ok(ids.has(id), id + ' is gone; logbooks may point at it');
  const py = `import sys, json; sys.path.insert(0, "tools"); import build\nbase = json.loads((build.DATA / "hikes.json").read_text())[-1]; base["ref"] = ["https://example.org/a"]\nfor k in ("ck", "ex", "exn", "exr"): base.pop(k, None)\nprint(json.dumps([len(build.check([{**base, **x}])[0]) for x in json.load(sys.stdin)]))`;
  const r = 'https://example.org/a', out = JSON.parse(execFileSync('python3', ['-c', py], { cwd: ROOT, input: JSON.stringify([{}, { ex: 1, exr: r, exn: 'Invented' }, { ck: '2026-12-01' }, { ex: 1 }, { ex: 3, exr: r }, { ex: 1, exr: 'https://example.org/other' }, { exn: 'x' }, { ck: '2099-01-01' }, { ck: 'soon' }]) }).toString());
  assert.deepEqual(out.map(n => n > 0), [false, false, false, true, true, true, true, true, true]);
});
