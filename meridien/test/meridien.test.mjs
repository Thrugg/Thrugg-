/* Méridien — checks: node --test meridien/test/meridien.test.mjs   (no network, no install) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { build, buffers } from '../js/mesh.js';
import { at, kmTo, areaKm2, framePoints } from '../js/geo.js';
import { vec, lonlat, km, angle, slerp, carry, slide, apply, wrap, dot } from '../js/math.js';
import { subsolar } from '../js/sun.js';
import { look, project, unproject, frame, liftOf, homeD, pitchFor, openRect, limbFade, round } from '../js/view.js';
import { apart, presence } from '../js/labels.js';
import { level, parent, steps, landing } from '../js/nav.js';
import { plan, glide } from '../js/flight.js';
import { Camera } from '../js/camera.js';
import { fold, typo, makeIndex, entries, search } from '../js/search.js';
import { ratio, times, density, scaleFact, unitFact, short, of, into, source } from '../js/facts.js';
import * as Q from '../js/quiz.js';
import { DICTS, setLang, t } from '../js/i18n.js';

const root = new URL('../', import.meta.url), read = p => readFileSync(new URL(p, root), 'utf8'), json = p => JSON.parse(read(p));
const D = json('data/countries.json'), rows = D.rows, row = new Map(rows.map(r => [r.id, r])), IX = json('data/sub/index.json'), SUB = Object.fromEntries(IX.map(x => [x.id, { ...json('data/sub/' + x.file), id: x.id }]));
const world = build(json('data/world.json'), 'c'), lite = build(json('data/world-lite.json'), 'c'), fi = new Map(world.ids.map((id, i) => [id, i])), hit = (lon, lat, m = world) => m.ids[at(m, lon, lat)] ?? null;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} ${a} ≠ ${b} (±${tol})`), subs = Object.values(SUB), dep = SUB.FRA.units.dep, code = c => dep.find(d => d.c === c);

/* ---------- the figures ---------- */
test('countries: 193 UN members, 2 observers, unique codes, a name in both languages', () => {
  assert.equal(rows.filter(r => r.k === 'c').length, 193); assert.deepEqual(rows.filter(r => r.k === 'o').map(r => r.id).sort(), ['PSE', 'VAT']); assert.equal(new Set(rows.map(r => r.id)).size, rows.length);
  for (const r of rows) { assert.ok(r.n.en && r.n.fr, r.id); assert.match(r.id, /^[A-Z]{3}$/); assert.ok('cotsx'.includes(r.k), r.id); }
});
test('countries: capital, population, area and GDP are there or explicitly null, with year and source', () => {
  for (const r of rows) {
    for (const k of ['cap', 'pop', 'gdp', 'area']) assert.ok(k in r, `${r.id} has no ${k} field`);
    if (r.cap) for (const c of r.cap) { assert.ok(c.en && c.fr, r.id); assert.equal(c.p.length, 2); }
    for (const k of ['pop', 'gdp']) if (r[k]) { const [v, y, s] = r[k]; assert.ok(v >= 0 && Number.isFinite(v), r.id + k); assert.ok(y >= 2009 && y <= new Date(D.built).getFullYear(), `${r.id} ${k} ${y}`); assert.notEqual(t('src.' + s), 'src.' + s, `${r.id} ${k}: unknown source ${s}`); }
    if (r.area) { assert.ok(r.area[0] > 0, r.id); assert.notEqual(t('src.' + r.area[2]), 'src.' + r.area[2]); }
  }
  const un = rows.filter(r => r.k === 'c'); assert.deepEqual(un.filter(r => !r.cap || !r.pop || !r.area).map(r => r.id), [], 'every UN member has a capital, a population and an area');
});
test('capitals lie inside their own country (or within 25 km of its simplified outline)', () => {
  const off = []; for (const r of rows) for (const c of r.cap || []) { const d = kmTo(world, fi.get(r.id), ...c.p); if (d > 25) off.push(`${r.id} ${c.en} ${d.toFixed(0)} km`); } assert.deepEqual(off, []);
});
test('known figures, to catch a shifted table', () => {
  const cap = (id, l = 'en') => row.get(id).cap.map(c => c[l]); assert.deepEqual(cap('FRA'), ['Paris']); assert.deepEqual(cap('AUS'), ['Canberra']); assert.deepEqual(cap('GBR', 'fr'), ['Londres']); assert.deepEqual(cap('KAZ'), ['Astana']); assert.equal(cap('ZAF').length, 3);
  near(row.get('FRA').pop[0] / 1e6, 68, 2); near(row.get('IND').pop[0] / 1e9, 1.4, .1); near(row.get('USA').area[0] / 1e6, 9.6, .4); near(row.get('MCO').area[0], 2, .2); assert.equal(row.get('CHE').cur[0], 'CHF'); assert.deepEqual(row.get('BRA').lang, ['pt']);
});
test('drawn areas agree with the stated ones', () => {
  const odd = []; for (const r of rows) { if (!r.area || r.area[0] < 20000 || r.id === 'ATA') continue; const q = areaKm2(world, fi.get(r.id)) / r.area[0]; if (q < .8 || q > 1.12) odd.push(r.id + ' ' + q.toFixed(2)); }
  /* Morocco is drawn with Western Sahara in this edition of the dataset; its stated area is without */
  assert.ok(odd.every(x => /^(MAR|ESH|SOM|CYP|ISR|UKR|RUS|FRA|GBR|NOR|IND|PAK|CHN)/.test(x)), odd.join(', ')); assert.ok(odd.length <= 4, odd.join(', '));
});

/* ---------- subdivisions ---------- */
test('France: the 101 départements with their codes, the 18 régions, a chef-lieu and a population each', () => {
  const want = [...Array.from({ length: 95 }, (_, i) => String(i + 1).padStart(2, '0')).filter(c => c !== '20'), '2A', '2B', '971', '972', '973', '974', '976'].sort(); assert.equal(want.length, 101); assert.deepEqual(dep.map(d => d.c).sort(), want); assert.equal(SUB.FRA.units.reg.length, 18);
  for (const d of dep) { assert.ok(d.cap?.length === 1 && d.cap[0].fr, d.c); assert.ok(d.pop?.[0] > 70000, d.c); assert.ok(d.area?.[0] > 100, d.c); assert.ok(SUB.FRA.units.reg.some(r => r.c === d.up), d.c); }
  const is = (c, n, l, r) => { const d = code(c); assert.deepEqual([d.n.fr, d.cap[0].fr, SUB.FRA.units.reg.find(x => x.c === d.up).n.fr], [n, l, r]); };
  is('75', 'Paris', 'Paris', 'Île-de-France'); is('92', 'Hauts-de-Seine', 'Nanterre', 'Île-de-France'); is('2A', 'Corse-du-Sud', 'Ajaccio', 'Corse'); is('2B', 'Haute-Corse', 'Bastia', 'Corse');
  is('971', 'Guadeloupe', 'Basse-Terre', 'Guadeloupe'); is('972', 'Martinique', 'Fort-de-France', 'Martinique'); is('973', 'Guyane', 'Cayenne', 'Guyane'); is('974', 'La Réunion', 'Saint-Denis', 'La Réunion'); is('976', 'Mayotte', 'Mamoudzou', 'Mayotte'); is('69', 'Rhône', 'Lyon', 'Auvergne-Rhône-Alpes');
  assert.equal(code('75').pop[0], 2103778); assert.equal(code('92').pop[0], 1654712); assert.equal(dep.some(d => d.c === '20' || d.c === '975'), false);
});
test('United States: 50 states with a capital, and the District of Columbia apart', () => {
  const u = SUB.USA.units.sta, st = u.filter(s => !s.x), dc = u.filter(s => s.x); assert.equal(st.length, 50); assert.deepEqual(dc.map(s => s.c), ['DC']); assert.equal(IX.find(x => x.id === 'USA').n.sta, 50); for (const s of st) assert.ok(s.cap?.[0]?.en && s.pop && s.area, s.c);
  const cap = c => st.find(s => s.c === c).cap[0].en; assert.deepEqual(['CA', 'NY', 'TX', 'AK', 'HI', 'FL'].map(cap), ['Sacramento', 'Albany', 'Austin', 'Juneau', 'Honolulu', 'Tallahassee']);
});
test('Germany 16 Länder, Poland 16 voivodeships, capitals included', () => {
  const de = SUB.DEU.units.lan, pl = SUB.POL.units.woj; assert.equal(de.length, 16); assert.equal(pl.length, 16); const cap = (l, n) => l.find(x => x.n.en === n || x.loc === n)?.cap?.map(c => c.en);
  assert.deepEqual(cap(de, 'Bavaria'), ['Munich']); assert.deepEqual(cap(de, 'Hesse'), ['Wiesbaden']); assert.deepEqual(cap(pl, 'mazowieckie'), ['Warsaw']); assert.equal(cap(pl, 'kujawsko-pomorskie').length, 2); assert.equal(cap(pl, 'lubuskie').length, 2);
});
test('subdivisions: any country listed in data/sub/index.json is complete (adding one is data only)', () => {
  assert.deepEqual(readdirSync(new URL('data/sub/', root)).sort(), ['index.json', ...IX.map(x => x.file)].sort());
  for (const s of subs) {
    assert.ok(row.has(s.id) && s.capital.en && s.capital.fr, s.id);
    for (const l of s.levels) {
      const us = s.units[l.id], m = build(s.topo, l.id); assert.equal(l.name.en.length, 2); assert.equal(l.name.fr.length, 2); assert.equal(us.filter(u => !u.x).length, IX.find(x => x.id === s.id).n[l.id]); assert.deepEqual([...m.ids].sort(), us.map(u => u.c).sort(), s.id + ' ' + l.id + ': one outline per unit');
      for (const u of us) { assert.ok(u.n.en && u.n.fr && u.f.length === 3 && 'pop' in u && 'area' in u && 'cap' in u, u.c); for (const k of ['pop', 'area']) if (u[k]) assert.notEqual(t('src.' + u[k][2]), 'src.' + u[k][2]); for (const c of u.cap || []) if (c.p) { const d = kmTo(m, m.ids.indexOf(u.c), ...c.p); assert.ok(d < 8, `${s.id} ${u.c} ${c.en} is ${d.toFixed(0)} km outside`); } }
    }
  }
});
test('subdivisions add up to their country, within the years between two counts', () => { for (const s of subs) for (const l of s.levels) { const us = s.units[l.id]; assert.ok(us.every(u => u.pop), s.id); near(us.reduce((n, u) => n + u.pop[0], 0) / row.get(s.id).pop[0], 1, .05, s.id + ' ' + l.id); if (s.id !== 'USA') near(us.reduce((n, u) => n + u.area[0], 0) / row.get(s.id).area[0], 1, .03, s.id + ' area'); } });
test('nothing in the app names a drill-down country except for display habits', () => { for (const f of ['stage.js', 'mesh.js', 'geo.js', 'app.js', 'search.js']) assert.doesNotMatch(read('js/' + f), /'(DEU|POL|USA)'/, f); });

/* ---------- search ---------- */
const idx = makeIndex(entries(rows, subs)), first = q => search(idx, q)[0]?.key;
test('search: English and French names, accents or not', () => {
  for (const [q, id] of [['Germany', 'DEU'], ['Allemagne', 'DEU'], ['allemagn', 'DEU'], ['etats unis', 'USA'], ['États-Unis', 'USA'], ['usa', 'USA'], ['united states', 'USA'], ['royaume uni', 'GBR'], ['uk', 'GBR'], ['Angleterre', 'GBR'], ['cote d ivoire', 'CIV'], ['ivory coast', 'CIV'], ['Coree du sud', 'KOR'], ['south korea', 'KOR'], ['Birmanie', 'MMR'], ['Pays-Bas', 'NLD'], ['holland', 'NLD'], ['the netherlands', 'NLD'], ['swaziland', 'SWZ'], ['tchequie', 'CZE'], ['Suisse', 'CHE'], ['Türkiye', 'TUR'], ['turquie', 'TUR'], ['vatican', 'VAT']]) assert.equal(first(q), 'c:' + id, q);
});
test('search: typos are forgiven', () => { for (const [q, id] of [['Germnay', 'DEU'], ['allemange', 'DEU'], ['Kirgizstan', 'KGZ'], ['philipines', 'PHL'], ['Azerbaijen', 'AZE'], ['equador', 'ECU'], ['marrocco', 'MAR'], ['portugual', 'PRT']]) assert.equal(first(q), 'c:' + id, q); assert.equal(typo('ab', 'ba', 1), 1); assert.equal(search(idx, 'xqzxqz').length, 0); assert.equal(search(idx, '   ').length, 0); });
test('search: every country is found first by its own name in both languages', () => { const bad = []; for (const r of rows) for (const l of ['en', 'fr']) { const k = search(idx, r.n[l]).slice(0, 2).map(h => h.key); if (!k.includes('c:' + r.id)) bad.push(`${r.n[l]} → ${k}`); } assert.deepEqual(bad, []); });
test('search: capitals, codes and subdivisions', () => { assert.equal(first('75'), 'u:FRA:dep:75'); assert.equal(first('2a'), 'u:FRA:dep:2A'); assert.equal(first('974'), 'u:FRA:dep:974'); assert.equal(first('canberra'), 'c:AUS'); assert.equal(first('Bavaria'), 'u:DEU:lan:BY'); assert.equal(first('Bayern'), 'u:DEU:lan:BY'); assert.equal(first('texas'), 'u:USA:sta:TX'); assert.equal(first('hauts de seine'), 'u:FRA:dep:92'); assert.ok(first('mazowieckie').startsWith('u:POL')); assert.equal(fold('Œuvre à Łódź'), 'oeuvre a lodz'); });

test('search: a name or a code typed in full comes before every partial match, in both languages', () => {
  for (const [q, id] of [['France', 'FRA'], ['france', 'FRA'], ['FR', 'FRA'], ['FRA', 'FRA'], ['Guinée', 'GIN'], ['Guinea', 'GIN'], ['Niger', 'NER'], ['Congo', 'COG'], ['Inde', 'IND'], ['India', 'IND'], ['Dominica', 'DMA'], ['Dominique', 'DMA'], ['Samoa', 'WSM'], ['Soudan', 'SDN'], ['Sudan', 'SDN'], ['Georgia', 'GEO'], ['Géorgie', 'GEO']]) assert.equal(first(q), 'c:' + id, q);
  const key = s => fold(s), ents = entries(rows, subs), full = new Map(ents.map(e => [e.key, new Set((e.r ? [e.r.n.en, e.r.n.fr, e.r.a2, e.r.id, ...(e.r.alt || [])] : [e.u.n.en, e.u.n.fr, e.u.loc, e.lv === e.sub.levels.at(-1).id ? e.u.c : '']).filter(Boolean).map(key))]));
  for (const q of [...rows.flatMap(r => [r.n.en, r.n.fr, r.a2, r.id]), ...subs.flatMap(s => Object.values(s.units).flat().flatMap(u => [u.n.en, u.n.fr]))].filter(Boolean)) { const got = search(idx, q, 20).map(h => full.get(h.key).has(key(q))), n = got.lastIndexOf(true); assert.ok(n >= 0, q + ' is not found'); assert.ok(got.slice(0, n).every(Boolean), `${q}: a partial match stands above an exact one`); }
  assert.doesNotMatch(read('app.css'), /column-reverse/, 'the first result is drawn first');
});

/* ---------- scale and facts ---------- */
test('ratio: the smaller into the bigger, either way round, never by zero', () => {
  assert.deepEqual(ratio(10, 5), { n: 2, big: 0 }); assert.deepEqual(ratio(5, 10), { n: 2, big: 1 }); assert.equal(ratio(0, 3), null); assert.equal(ratio(3, null), null); const q = ratio(row.get('FRA').area[0], row.get('USA').area[0]); near(q.n, row.get('USA').area[0] / row.get('FRA').area[0], 1e-9); near(q.n, 15, 1.5); assert.equal(times(15.27, 'en'), '15'); assert.equal(times(2.345, 'fr'), '2,3'); assert.equal(density({ pop: null, area: [1] }), null); near(density(row.get('MCO')), 19000, 2500);
});
test('true scale: sliding a country over another never changes its size', () => {
  const m = carry([2.5, 46.5], [-98, 39]), f = fi.get('FRA'), pts = framePoints(world, f, row.get('FRA').f, 60), moved = pts.map(p => apply(m, p)); for (let i = 1; i < pts.length; i++) near(angle(moved[0], moved[i]), angle(pts[0], pts[i]), 1e-6); const c = lonlat(apply(m, vec(2.5, 46.5))); near(c[0], -98, 1e-6); near(c[1], 39, 1e-6);
  const up = lonlat(apply(m, vec(2.5, 47.5))); near(up[0], -98, 1e-6, 'north stays up'); near(up[1], 40, 1e-6);
});
test('facts: true to the figures, in both languages', () => {
  for (const l of ['en', 'fr']) { setLang(l); let n = 0; for (const r of rows) { const f = scaleFact(r, row, l); if (!f) continue; n++; assert.doesNotMatch(f.text, /[{}[\]|]|undefined|NaN/, r.id + ' ' + f.text); const q = ratio(r.area[0], row.get(f.with).area[0]); assert.ok(f.text.includes(times(q.n, l)), `${r.id}: ${f.text}`); } assert.ok(n > 230); for (const s of subs) for (const u of Object.values(s.units).flat()) { const f = unitFact(u, rows, s.id, l); if (f) assert.doesNotMatch(f, /[{}[\]|]|undefined/, f); } }
  setLang('fr'); assert.equal(scaleFact(row.get('FRA'), row, 'fr').text, 'La France tient environ 15 fois dans les États-Unis.'); assert.equal(of(row.get('PER'), 'fr'), 'du Pérou'); assert.equal(of(row.get('USA'), 'fr'), 'des États-Unis'); assert.equal(into(row.get('ITA'), 'fr'), 'dans l’Italie'); setLang('en'); assert.equal(short(1.41e9, 'en').replace(/\s/g, ' '), '1.41 billion'); assert.equal(short(null), '—'); setLang('fr'); assert.equal(source([1, 2023, 'insee']), '2023 · Insee');
});

/* ---------- quiz ---------- */
const ctx = { rows, deps: dep };
test('quiz: the same seed deals the same game, another seed another one', () => { for (const m of Q.MODES) { const a = Q.deal(m, '2026-12-24', ctx), b = Q.deal(m, '2026-12-24', { rows: [...rows].reverse(), deps: [...dep].reverse() }), c = Q.deal(m, '2026-12-25', ctx); assert.deepEqual(a, b, m); assert.notDeepEqual(a, c, m); assert.equal(a.length, Q.ROUNDS[m]); assert.equal(new Set(a.map(q => q.id)).size, a.length); if (m !== 'find') for (const q of a) { assert.equal(new Set(q.options).size, 4); assert.ok(q.options.includes(q.id)); } } });
test('quiz: every département can come up, and no capital question answers itself', () => { const seen = new Set(); for (let i = 0; i < 120; i++) for (const q of Q.deal('code', 's' + i, ctx)) seen.add(q.id); assert.equal(seen.size, 101); const p = Q.capPool(rows).map(r => r.id); assert.ok(p.length > 140, String(p.length)); for (const id of ['MEX', 'LUX', 'SGP', 'ZAF', 'BOL', 'ISR', 'GTM', 'DZA', 'TUN']) assert.ok(!p.includes(id), id); for (const id of ['FRA', 'AUS', 'CAN', 'PER']) assert.ok(p.includes(id), id); assert.equal(Q.findPool(rows).length, 195); });
test('quiz: scoring by distance and time', () => {
  assert.equal(Q.scoreFind(0, 1500), 1000); assert.equal(Q.scoreFind(0, 60000), 700); assert.ok(Q.scoreFind(0, 8000) < Q.scoreFind(0, 4000)); assert.equal(Q.scoreFind(800, 100), 325); assert.equal(Q.scoreFind(7000, 0), 0); assert.equal(Q.scoreFind(NaN, 0), 0); let last = 701; for (let d = 1; d < 6500; d += 50) { const s = Q.scoreFind(d, 0); assert.ok(s <= last && s < 700); last = s; } assert.equal(Q.scoreCap(false, 0), 0); assert.equal(Q.scoreCap(true, 1000), 1000); assert.equal(Q.scoreCap(true, 99999), 700); assert.deepEqual([1, 2, 3, 4, 6, 20].map(Q.streakBonus), [0, 0, 50, 100, 200, 200]); assert.equal(Q.runTime(30000, 2), 40000); assert.equal(Q.clock(65430), '1:05.4'); assert.equal(Q.clock(9870), '9.8');
});
test('quiz: links and day streaks', () => { assert.deepEqual(Q.parseLink('#q=find.2026-12-24'), { mode: 'find', seed: '2026-12-24' }); assert.equal(Q.parseLink('#q=hack.x'), null); assert.equal(Q.parseLink('#q=find.<b>'), null); assert.match(Q.newSeed(), /^[a-z0-9]{5}$/); let s = Q.nextStreak(null, '2026-12-31'); s = Q.nextStreak(s, '2027-01-01'); assert.deepEqual(s, { last: '2027-01-01', n: 2 }); assert.equal(Q.nextStreak(s, '2027-01-01').n, 2); assert.equal(Q.nextStreak(s, '2027-01-04').n, 1); assert.equal(Q.liveStreak(s, '2027-01-02'), 2); assert.equal(Q.liveStreak(s, '2027-01-03'), 0); });

/* ---------- the globe's geometry ---------- */
test('taps: known places fall in the right country, small ones included', () => {
  for (const [lon, lat, id] of [[2.35, 48.85, 'FRA'], [-74, 40.9, 'USA'], [12.4534, 41.9029, 'VAT'], [28.2, -29.5, 'LSO'], [-176, 66.8, 'RUS'], [0, -89, 'ATA'], [0, 0, null], [178, -17.8, 'FJI'], [7.42, 43.74, 'MCO'], [6.13, 49.6, 'LUX'], [-52.3, 4.5, 'FRA'], [55.5, -21.1, 'FRA'], [103.82, 1.35, 'SGP'], [34.1, 45.2, 'UKR'], [33.4, 35.3, 'CYP']]) assert.equal(hit(lon, lat), id, `${lon},${lat}`);
  near(kmTo(world, fi.get('FRA'), -.12, 51.5), 138, 8); assert.equal(kmTo(world, fi.get('FRA'), 2, 47), 0); assert.ok(kmTo(world, fi.get('RUS'), -165, 65.5) < 250, 'across the 180° meridian'); assert.deepEqual([...lite.ids].sort(), [...world.ids].sort());
});
test('mesh: triangles cover each country once, no edge longer than 5° or so, and the buffers can be handed over', () => {
  for (const m of [world, lite]) { assert.equal(m.tri.length, 2 * m.ids.length); let end = 0; for (let f = 0; f < m.ids.length; f++) { assert.equal(m.tri[2 * f], end); end += m.tri[2 * f + 1]; assert.ok(m.tri[2 * f + 1] >= 3, m.ids[f]); assert.ok(m.outr[2 * f + 1] >= 3, m.ids[f]); } assert.equal(end, m.idx.length); let far = 0; for (let i = 0; i < m.line.length; i += 6) far = Math.max(far, angle([m.line[i], m.line[i + 1], m.line[i + 2]], [m.line[i + 3], m.line[i + 4], m.line[i + 5]])); assert.ok(far < .1, String(far)); assert.equal(new Set(buffers(m)).size, buffers(m).length); }
});
test('camera: screen to globe and back', () => { const v = look({ lon: 10, lat: 45, d: .6, pitch: .3, bear: .05, ox: 12, oy: -80 }, 390, 844); for (const [x, y] of [[195, 340], [60, 200], [330, 500]]) { const p = unproject(v, x, y), q = project(v, p); near(q[0], x, 1e-6); near(q[1], y, 1e-6); assert.ok(q[2]); } const c = project(v, vec(10, 45)); near(c[0], 207, 1e-6); near(c[1], 342, 1e-6); assert.equal(unproject(look({ lon: 0, lat: 0, d: 3.6, pitch: 0, bear: 0 }, 390, 844), 5, 5), null); });
test('framing: every country and subdivision sits inside the free part of the screen, clear of the panel', () => {
  const bad = []; for (const [W, H] of [[390, 844], [375, 667], [430, 932]]) {
    const rect = { x: 0, y: 54, w: W, h: H - 54 - Math.min(.49 * H, 430) - 8 }, check = (name, pts, f) => { const c = frame(pts, [f[0], f[1]], W, H, rect), v = look(c, W, H); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of pts) { const q = project(v, p, 1 + liftOf(c.d)); if (!q[2]) continue; x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } if (x0 < rect.x - 1 || x1 > rect.x + rect.w + 1 || y0 < rect.y - 20 || y1 > rect.y + rect.h + 1) bad.push(`${name} ${W}×${H}: ${[x0, x1, y0, y1].map(Math.round)}`); };
    for (const r of rows) check(r.id, framePoints(world, fi.get(r.id), r.f, 250), r.f); if (W === 390) for (const s of subs) for (const l of s.levels) { const m = build(s.topo, l.id); for (const u of s.units[l.id]) check(s.id + u.c, framePoints(m, m.ids.indexOf(u.c), u.f, 150), u.f); }
  } assert.deepEqual(bad, []);
});
test('flight: starts and ends exactly, climbs for far places, never jerks, lands softly', () => {
  const fr = { lon: 2.7, lat: 45.2, d: .45 }, jp = { lon: 138, lat: 37, d: .7 }, p = plan(fr, jp), a = p.at(0), z = p.at(p.T); near(a.lon, 2.7, 1e-6); near(a.d, .45, 1e-6); assert.deepEqual([z.lon, z.lat, z.d, z.bank], [138, 37, .7, 0]);
  let top = 0, v0 = null, jump = 0, prev = null; const n = 240; for (let i = 0; i <= n; i++) { const q = p.at(p.T * i / n); top = Math.max(top, q.d); if (prev) { const v = angle(vec(prev.lon, prev.lat), vec(q.lon, q.lat)) / Math.max(q.d, .1); if (v0 !== null) jump = Math.max(jump, Math.abs(v - v0)); v0 = v; } prev = q; } assert.ok(top > 1.5 && top < 3.2, 'height ' + top); assert.ok(jump < .012, 'speed changes smoothly ' + jump);
  assert.ok(plan(fr, { lon: 10, lat: 51, d: .4 }).T < p.T); let up = 0; const s = plan(fr, { lon: 10, lat: 51, d: .4 }); for (let i = 0; i <= 50; i++) up = Math.max(up, s.at(s.T * i / 50).d); assert.ok(up < .7, 'neighbours barely lift'); assert.equal(glide(0), 0); assert.equal(glide(1), 1); assert.ok(glide(.7) > .9, 'long settle'); for (const [q, r] of [[0, 180], [179, -179]]) { const w = plan({ lon: q, lat: 0, d: 1 }, { lon: r, lat: 0, d: 1 }); for (let i = 0; i <= 20; i++) assert.ok(Object.values(w.at(w.T * i / 20)).every(x => typeof x === 'boolean' || Number.isFinite(x))); }
});
test('camera: flies, can be caught in mid-air, turns when idle, stops when held', async () => {
  const c = new Camera(390, 844); const lon = c.c.lon; for (let i = 0; i < 60; i++) c.update(16.7); assert.ok(wrap(c.c.lon - lon) < -.5, 'turns like the Earth, eastwards'); const f = c.fly({ lon: 100, lat: 10, d: .5, ox: 0, oy: -100 }); for (let i = 0; i < 30; i++) c.update(16.7); c.grab(); assert.equal(await f, false); const l = c.c.lon; for (let i = 0; i < 30; i++) c.update(16.7); assert.equal(c.c.lon, l); c.release(); c.spin.on = false; const g = c.fly({ lon: 100, lat: 10, d: .5, ox: 0, oy: -100 }); for (let i = 0; i < 400; i++) c.update(16.7); assert.equal(await g, true); near(c.c.lon, 100, 1e-6); near(c.c.oy, -100, .01); near(c.c.pitch, pitchFor(.5), 1e-3);
});
test('camera: a flick keeps turning and dies away; a slow release does not', () => { const c = new Camera(390, 844); c.spin.on = false; c.grab(); for (let i = 0; i < 6; i++) { c.drag(14, 0, 16.7); c.update(16.7); } c.release(10); const a = c.c.lon; for (let i = 0; i < 20; i++) c.update(16.7); const b = c.c.lon; assert.ok(b < a - 5, 'it goes on: ' + (b - a)); for (let i = 0; i < 400; i++) c.update(16.7); const e = c.c.lon; c.update(16.7); assert.equal(c.c.lon, e); c.grab(); c.drag(14, 0, 16.7); c.release(200); const h = c.c.lon; c.update(16.7); assert.equal(c.c.lon, h); });
test('sun: over the tropics at the solstices, over the equator at the equinox, at noon in Greenwich', () => { const j = subsolar(new Date('2026-06-21T12:00Z')), d = subsolar(new Date('2026-12-21T12:00Z')), m = subsolar(new Date('2026-03-20T14:46Z')); near(j.lat, 23.44, .02); near(d.lat, -23.44, .02); near(m.lat, 0, .03); near(j.lon, 0, 2.1); near(subsolar(new Date('2026-06-21T18:00Z')).lon, -90, 2.1); });
test('maths: distances and great circles', () => { near(km([2.35, 48.86], [-.13, 51.51]), 343, 3); near(km([179, 0], [-179, 0]), 222.4, 1); const p = slerp(vec(0, 0), vec(90, 0), .5); near(lonlat(p)[0], 45, 1e-9); near(Math.hypot(...slerp(vec(0, 0), vec(180, 0), .3)), 1, 1e-9); near(dot(p, p), 1, 1e-12); });

/* ---------- names, places, the way back ---------- */
test('compare: the outline follows the finger exactly and keeps its true size at any latitude', () => {
  for (const [id, on] of [['FRA', [-98, 39]], ['GRL', [20, 5]], ['BRA', [100, 60]], ['LUX', [10, 51]]]) {
    const f = row.get(id).f, from = [f[0], f[1]], pts = framePoints(world, fi.get(id), f), heart = vec(...from), size = pts.map(p => angle(heart, p)), grip = slerp(heart, pts[0], .4); let at_ = on;
    for (const lat of [-79, -60, -23, 0, 35, 52, 70, 79]) for (const lon of [-179, -40, 0, 120]) {
      const goal = apply(carry(from, [lon, lat]), grip); at_ = slide(from, at_, grip, goal); const M = carry(from, at_); near(angle(apply(M, grip), goal), 0, 2e-3, `${id} under the finger at ${lat}`);
      const h = apply(M, heart); pts.forEach((p, i) => near(angle(h, apply(M, p)), size[i], 1e-6, `${id} at ${lat}`)); for (let i = 1; i < pts.length; i++) near(angle(apply(M, pts[i - 1]), apply(M, pts[i])), angle(pts[i - 1], pts[i]), 1e-6);
    }
    assert.ok(Math.abs(slide(from, at_, grip, vec(0, 90))[1]) <= 80, 'never over the pole');
  }
});
test('labels: names are full in the middle of the globe, fade towards the limb and are gone before it', () => {
  for (const [W, H] of [[390, 844], [1280, 800]]) for (const d of [homeD(W, H), 1, .3]) {
    const v = look({ lon: 0, lat: 0, d, pitch: 0, bear: 0 }, W, H), edge = Math.acos(1 / (1 + d)) * 180 / Math.PI; let last = 1; near(round(v, vec(0, 0)), 0, 1e-6); near(round(v, vec(edge, 0)), 1, 1e-6); assert.equal(limbFade(v, vec(edge * .5, 0)), 1);
    for (let k = 0; k <= 1.2; k += .02) { const p = vec(edge * k, 0), f = limbFade(v, p); assert.ok(f <= last + 1e-9); last = f; if (k > .86) assert.equal(f, 0); const q = project(v, p); if (q[2]) assert.ok(presence(v, p, q, 80) <= f, 'a long name goes sooner'); if (q[2] && !unproject(v, q[0] + 40, q[1])) assert.equal(presence(v, p, q, 80), 0, 'no letter over the limb'); }
  }
});
test('labels: when two would touch, the first (the larger country) stays and the other waits', () => {
  assert.deepEqual(apart([[0, 0, 50, 10], [40, 5, 90, 15], [60, 0, 90, 10], null, [49, 11, 59, 20]]), [true, false, true, false, true]); assert.deepEqual(apart([[0, 0, 50, 10], [53, 0, 90, 10]], 6), [true, false]); assert.deepEqual(apart([[0, 0, 50, 10], [53, 0, 90, 10]]), [true, true]);
  const big = [...rows].filter(r => r.area && r.k !== 'x').sort((a, b) => b.area[0] - a.area[0]), shown = d => { const v = look({ lon: 14, lat: 49, d, pitch: pitchFor(d), bear: 0 }, 1280, 800), box = big.map(r => { const p = project(v, vec(...r.l)); return p[2] && p[0] > 0 && p[0] < 1280 && p[1] > 0 && p[1] < 800 ? [p[0] - r.n.en.length * 3.2, p[1] - 8, p[0] + r.n.en.length * 3.2, p[1] + 8] : null; }), ok = apart(box, 6), on = box.filter((_, i) => ok[i]); for (const a of on) for (const b of on) assert.ok(a === b || a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1]); box.forEach((b, i) => { if (b && !ok[i]) assert.ok(box.some((o, j) => j < i && ok[j]), 'only a larger one hides it'); }); return new Set(big.filter((_, i) => ok[i]).map(r => r.id)); };
  const far = shown(homeD(1280, 800)), near_ = shown(.25); assert.ok(far.has('DEU') || far.has('POL')); for (const id of ['CZE', 'AUT', 'HUN', 'SVK']) assert.ok(near_.has(id), id + ' appears when closer'); assert.ok(['CZE', 'AUT', 'HUN', 'SVK'].some(id => !far.has(id)));
});
test('layout: the globe is centred when no panel is open, and beside or above the panel otherwise', () => {
  for (const [W, H] of [[1280, 800], [1920, 1080], [844, 390]]) { const r = openRect(W, H, 54, { wide: true }); assert.equal(r.x + r.w / 2, W / 2); const s = openRect(W, H, 54, { wide: true, side: 394 }); assert.ok(s.x > 394 && s.x + s.w <= W); }
  const p = openRect(390, 844, 54, { below: 400 }); assert.equal(p.x + p.w / 2, 195); assert.ok(p.y + p.h <= 444);
});
test('way back: subdivision → country → globe, one level at a time, from anywhere', () => {
  assert.deepEqual(['', '#c=FRA', '#c=FRA/dep/75', '#cmp=FRA,BRA', '#q'].map(level), [0, 1, 2, null, null]); assert.equal(parent('#c=FRA/dep/75'), '#c=FRA'); assert.equal(parent('#c=FRA'), '');
  /* a small browser: a list of addresses and a place in it */
  const go = (B, to) => { for (const [how, h] of steps(B.at(-1), to)) how === 'push' ? B.push(h) : B[B.length - 1] = h; return B; }, back = B => { const from = B.pop(); if (!B.length) return null; const [what, to] = landing(from, B.at(-1)); if (what === 'back') return back([...B.slice(0, -1), from]); if (what === 'replace') B[B.length - 1] = to; return B; };
  const trips = [['#c=FRA/dep/75'], ['#c=FRA', '#c=FRA/dep/75'], ['#c=DEU', '#c=FRA/dep/75'], ['#c=FRA', '#c=FRA/reg/11', '#c=FRA/dep/75'], ['#c=DEU/lan/BY', '#c=FRA/dep/75'], ['#cmp=FRA,BRA', '#c=FRA/dep/75'], ['#q', '#c=FRA', '#c=FRA/dep/75'], ['#c=USA/sta/TX', '#c=FRA', '#c=FRA/dep/13', '#c=FRA/dep/75']];
  for (const t_ of trips) { let B = ['']; for (const h of t_) B = go(B, h); assert.equal(B.at(-1), '#c=FRA/dep/75'); B = back(B); assert.equal(B.at(-1), '#c=FRA', t_.join(' ')); B = back(B); assert.equal(B.at(-1), '', t_.join(' ')); }
});

/* ---------- the app as shipped ---------- */
test('opening card: written into the page, ahead of every other file, and removed in every outcome', () => {
  const h = read('index.html'), m = read('js/main.js'); assert.match(h, /<style>[^]*#load\{[^]*prefers-reduced-motion[^]*<\/style>[^]*<link rel="stylesheet"/); assert.match(h, /<body[^>]*>\s*<div id="load"[^]*Méridien/); assert.match(h, /id="css" media="print" onload="this\.media='all'"/);
  for (const s of h.match(/<script[^>]*src[^>]*>/g)) assert.match(s, /defer|type="module"/, 'nothing holds the card back'); assert.match(m, /onFirst = ready/); assert.match(m, /if \(!gl\) \{ ready\(\)/); assert.match(m, /classList\.add\('still'\)/);
});
test('chips: a row shows that it scrolls and which one is chosen', () => { const c = read('app.css'), a = read('js/app.js'); assert.match(c, /\.strip \{[^}]*mask-image[^}]*\}/); assert.match(c, /scroll-snap-type/); assert.match(c, /\.strip \[aria-current\]/); assert.match(a, /s\.scrollLeft = on\.offsetLeft/); });
test('texts: the same keys in French and English, and every key used exists', () => { const a = Object.keys(DICTS.en).sort(); assert.deepEqual(a, Object.keys(DICTS.fr).sort()); const src = readdirSync(new URL('js/', root)).map(f => read('js/' + f)).join('\n') + read('index.html'); for (const m of src.matchAll(/\bt\('([a-z]+\.[\w.]+)'(?=[,)])/gi)) if (!m[1].endsWith('.')) assert.ok(DICTS.en[m[1]], m[1]); for (const m of src.matchAll(/data-i18n(?:-\w+)?="([^"]+)"/g)) assert.ok(DICTS.en[m[1]], m[1]); setLang('fr'); assert.equal(t('q.errors', { n: 1 }), '1 erreur'); });
test('offline: the service worker lists every file the app loads', () => { const sw = read('sw.js'), core = [...sw.matchAll(/'([^']+\.(?:js|mjs|css|json|webp|woff2|png|html|webmanifest))'/g)].map(m => m[1]); for (const f of core) assert.ok(existsSync(new URL(f, root)), f); for (const f of readdirSync(new URL('js/', root))) assert.ok(core.includes('js/' + f), 'js/' + f); for (const d of ['img', 'fonts']) for (const f of readdirSync(new URL(d + '/', root))) if (!f.endsWith('.txt')) assert.ok(core.includes(`${d}/${f}`), f); assert.match(sw, /const V = 'meridien-\d{4}\.\d\d\.\d\d[a-z]'/); });
test('payload: the whole first load stays under 3 MB compressed', () => { const core = [...read('sw.js').matchAll(/'((?!\.\.)[^']+\.(?:js|mjs|css|json|webp|woff2|png|html|webmanifest))'/g)].map(m => m[1]).filter((f, i, a) => a.indexOf(f) === i), all = [...core, ...IX.map(x => 'data/sub/' + x.file)]; let n = 0; for (const f of all) { const b = readFileSync(new URL(f, root)); n += /\.(webp|woff2|png)$/.test(f) ? b.length : gzipSync(b, { level: 6 }).length; } console.log(`# first load, everything kept offline: ${(n / 1048576).toFixed(2)} MB compressed`); assert.ok(n < 3 * 1048576, String(n)); assert.ok(statSync(new URL('data/world-lite.json', root)).size < 400e3); });
