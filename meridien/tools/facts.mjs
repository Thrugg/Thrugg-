/* Snapshots + libraries → data/countries.json and data/sub/*.json. Every figure is [value, year, source code]; a figure no
   source gives is null and the app shows "—". Nothing is typed in by hand here. */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { feature } from 'topojson-client';
import { CACHE, DRILL, MINOR, PARTIAL, OBSERVERS, UN_ALIAS, NE_VERSION, NE_POV, isoId } from './config.mjs';
import { csv } from './fetch.mjs';
import { ringKm2 } from './geo-lib.mjs';
import { articleFr, articleEn, NAME, ALIAS, NOTE, CAPITALS, NO_CAPITAL } from './words.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)), OUT = join(HERE, '../data');
const J = p => JSON.parse(readFileSync(p, 'utf8')), snap = n => existsSync(join(HERE, 'snapshot', n + '.json')) ? J(join(HERE, 'snapshot', n + '.json')) : null;
const lib = p => J(join(HERE, 'node_modules', p));
const group = (rows, k = 'i') => { const m = new Map(); for (const r of rows) m.set(r[k], [...(m.get(r[k]) || []), r]); return m; };
const warn = (...a) => console.log('  !', ...a);

/* ---------- shapes: where to look and how wide ---------- */
const rad = Math.PI / 180, vec = ([x, y]) => [Math.cos(y * rad) * Math.cos(x * rad), Math.cos(y * rad) * Math.sin(x * rad), Math.sin(y * rad)];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const n = Math.hypot(...a); return a.map(v => v / n); }, ang = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) / rad;
function cap(pts) {                       // near-minimal bounding cap (Ritter's method on the sphere)
  let c = unit(pts.reduce((s, p) => [s[0] + p[0], s[1] + p[1], s[2] + p[2]], [0, 0, 0])), r = 0;
  for (let k = 0; k < 400; k++) { let far = null, d = -1; for (const p of pts) { const a = ang(c, p); if (a > d) { d = a; far = p; } } r = d; const s = .5 / (k + 2); c = unit(c.map((v, i) => v + (far[i] - v) * s)); }
  for (const p of pts) r = Math.max(r, ang(c, p));
  return { c, r };
}
/* The part of a country the camera frames: its largest landmass plus the islands around it, not the far territories
   (metropolitan France, the contiguous United States). WHOLE keeps countries that really are two or more parts. */
const WHOLE = new Set(['MYS', 'IDN', 'PHL', 'JPN', 'NZL', 'KIR', 'FSM', 'SYC', 'GNQ', 'FJI', 'VUT', 'SLB', 'TUV', 'MHL', 'PLW', 'COK', 'BHS', 'CPV', 'MDV', 'MNP', 'PYF', 'TON', 'COM', 'STP', 'ATG', 'TTO', 'VCT', 'KNA', 'FRO', 'FLK', 'PSE', 'OMN', 'AGO', 'BRN', 'DNK', 'GRC', 'ITA', 'GBR', 'WSM', 'ASM', 'TCA', 'CYM', 'VGB', 'VIR', 'AZE']);
const ONLY_MAIN = new Set(['USA', 'FRA', 'NOR', 'NLD', 'ECU', 'CHL', 'ZAF', 'AUS', 'PRT', 'ESP', 'CRI', 'COL']);
function frame(geom, id) {
  const ps = (geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates).map(p => ({ a: ringKm2(p[0]), v: p[0].map(vec) })).sort((a, b) => b.a - a.a);
  let use = [ps[0]], k = cap(ps[0].v);
  for (const p of ps.slice(1)) {
    const gap = Math.min(...p.v.filter((_, i) => i % 3 === 0).map(v => ang(k.c, v))) - k.r;
    const near = gap < Math.min(6, Math.max(.6, k.r * .35)), big = p.a > ps[0].a * .05;
    if (WHOLE.has(id) || (near && !(ONLY_MAIN.has(id) && gap > 2)) || (big && gap < 6 && !ONLY_MAIN.has(id))) { use.push(p); k = cap(use.flatMap(u => u.v)); }
  }
  const lon = Math.atan2(k.c[1], k.c[0]) / rad, lat = Math.asin(k.c[2]) / rad;
  return [+lon.toFixed(3), +lat.toFixed(3), +Math.max(k.r, .004).toFixed(3)];
}

/* ---------- libraries ---------- */
const cldr = (l, f, k) => lib(`cldr-localenames-full/main/${l}/${f}.json`).main[l].localeDisplayNames[k];
const TERR = { en: cldr('en', 'territories', 'territories'), fr: cldr('fr', 'territories', 'territories') }, LANG = { en: cldr('en', 'languages', 'languages'), fr: cldr('fr', 'languages', 'languages') };
const CURR = Object.fromEntries(['en', 'fr'].map(l => [l, lib(`cldr-numbers-full/main/${l}/currencies.json`).main[l].numbers.currencies]));
const INFO = lib('cldr-core/supplemental/territoryInfo.json').supplemental.territoryInfo, REGION = lib('cldr-core/supplemental/currencyData.json').supplemental.currencyData.region;
const CONT = lib('cldr-core/supplemental/territoryContainment.json').supplemental.territoryContainment;
const SUB = ['155', '151', '039', '154', '005', '029', '013', '021', '053', '054', '057', '061', '030', '034', '035', '143', '145', '011', '014', '015', '017', '018'];
const regionOf = a2 => SUB.find(r => CONT[r] && CONT[r]._contains.includes(a2)) || null;
const clean = (s, l) => l === 'en' ? s.replace(/ & /g, ' and ').replace(/\bSt\. /g, 'Saint ').replace(/ SAR China$/, '') : s;
const low = s => s.charAt(0).toLowerCase() + s.slice(1);

/* ---------- countries ---------- */
const C = snap('wd-countries'), P = snap('wd-population'), WB = snap('worldbank');
const popWD = group(P.pop), capWD = group(C.cap), areaWD = group(C.area), langWD = group(C.lang), place = new Map(C.place.map(x => [x.i, x])), un = new Set(C.un);
for (const [q, a] of Object.entries(UN_ALIAS)) if (un.has(q)) un.add(csv('countries').find(x => isoId(x.ADM0_A3) === a).WIKIDATAID);
const co = s => { const m = /Point\(([-\d.]+) ([-\d.]+)\)/.exec(s || ''); return m ? [+(+m[1]).toFixed(3), +(+m[2]).toFixed(3)] : null; };
const spot = (p, id) => ({ en: p.en || p.mul, fr: p.fr || p.mul || p.en, p: co(p.co) });
const thisYear = new Date().getFullYear();
/* the statement editors marked as preferred, else the most recent one */
const latest = rows => (rows || []).filter(r => +r.date.slice(0, 4) <= thisYear).sort((a, b) => (b.rank === 'Preferred') - (a.rank === 'Preferred') || b.date.localeCompare(a.date))[0];
const UNIT = { Q712226: 1, Q232291: 2.589988, Q35852: .01, Q25343: 1e-6 };
/* an area statement is used only if it agrees with the drawn shape: this throws out sea areas and typing errors */
function areaOf(rows, drawn) {
  const l = (rows || []).filter(r => UNIT[r.unit]).map(r => [+r.v * UNIT[r.unit], r.rank === 'Preferred']).sort((a, b) => b[1] - a[1]);
  const [lo, hi] = drawn < 60 ? [.02, 3.2] : drawn < 2000 ? [.35, 3.2] : [.62, 1.3];   // tiny states are drawn roughly
  const ok = l.filter(([v]) => v > 0 && (drawn < 1 || (v / drawn > lo && v / drawn < hi)));
  const best = ok.filter(x => x[1] === (ok[0] || [])[1]).sort((a, b) => Math.abs(Math.log(a[0] / drawn)) - Math.abs(Math.log(b[0] / drawn)))[0];
  return best ? +best[0].toFixed(best[0] < 100 ? 2 : 0) : null;
}
const world = J(join(OUT, 'world.json')), shapes = new Map(feature(world, world.objects.c).features.map(f => [f.id, f.geometry]));
const rows = [], usedCur = new Set(), usedLang = new Set(), usedReg = new Set();
for (const x of csv('countries')) {
  const id = isoId(x.ADM0_A3), a2 = x.ISO_A2_EH !== '-99' ? x.ISO_A2_EH : id === 'XKX' ? 'XK' : null, q = x.WIKIDATAID, g = shapes.get(id);
  const k = MINOR.has(x.ADM0_A3) ? 'x' : un.has(q) ? 'c' : OBSERVERS.has(id) ? 'o' : PARTIAL.has(id) ? 's' : 't';
  const n = k === 'x' ? { en: x.NAME_EN, fr: x.NAME_FR.charAt(0).toUpperCase() + x.NAME_FR.slice(1) } : NAME[id] || { en: clean(TERR.en[a2 + '-alt-short'] && ['HK', 'MO', 'PS', 'TF', 'HM', 'IO', 'PN'].includes(a2) ? TERR.en[a2 + '-alt-short'] : TERR.en[a2], 'en'), fr: ['HK', 'MO', 'PS'].includes(a2) ? TERR.fr[a2 + '-alt-short'] : TERR.fr[a2] };
  const o = { id, a2: k === 'x' ? null : a2, k, n, f: frame(g, id), l: [+(+x.LABEL_X).toFixed(2), +(+x.LABEL_Y).toFixed(2)], m: +x.MAPCOLOR7 };
  if (k === 'x') { rows.push({ ...o, art: { en: '', fr: '' }, alt: [], cap: null, pop: null, gdp: null, area: x.KM2 > 1 ? [Math.round(x.KM2), null, 'geo'] : null, cur: [], lang: [], reg: null }); continue; }
  o.art = { en: articleEn(n.en), fr: articleFr(n.fr) };
  const alt = new Set([x.NAME, x.NAME_LONG, x.NAME_EN, x.NAME_FR, x.FORMAL_EN, TERR.en[a2 + '-alt-variant'], TERR.fr[a2 + '-alt-variant'], ...(ALIAS[id] || [])].filter(Boolean).filter(s => s !== n.en && s !== n.fr)); o.alt = [...alt];
  /* capitals: those still in force; where there are several, the order and roles are in words.mjs */
  let caps = (capWD.get(q) || []).filter(r => !r.end); if (caps.some(r => r.rank === 'Preferred')) caps = caps.filter(r => r.rank === 'Preferred');
  caps = [...new Map(caps.map(r => [r.c, place.get(r.c)])).values()].filter(p => p && (p.en || p.mul)).map(p => spot(p));
  if (CAPITALS[id]) caps = CAPITALS[id].map(([nm, role]) => { const p = (capWD.get(q) || []).map(r => spot(place.get(r.c))).find(s => s.en === nm); if (!p) warn(id, 'no source for capital', nm); return p && { ...p, role }; }).filter(Boolean);
  if (!caps.length && !NO_CAPITAL.has(id)) caps = csv('places').filter(p => isoId(p.ADM0_A3) === id && /capital$/.test(p.FEATURECLA) && /^Admin-0/.test(p.FEATURECLA)).map(p => ({ en: p.NAME_EN, fr: p.NAME_FR, p: [+p.LONGITUDE.toFixed(3), +p.LATITUDE.toFixed(3)] }));
  o.cap = caps.length ? caps : null; if (caps.length > 1 && !CAPITALS[id]) warn(id, 'several capitals', caps.map(c => c.en).join(', '));
  /* figures */
  const wb = (t, id2 = id) => WB && WB[t].rows[id2], wd = latest(popWD.get(q)), ne = +x.POP_EST > 0 ? [Math.round(+x.POP_EST), +x.POP_YEAR, 'ne'] : null;
  const wdp = wd ? [Math.round(+wd.v), +wd.date.slice(0, 4), 'wd'] : null;
  o.pop = wb('pop') ? [...wb('pop'), 'wb'] : wdp && (!ne || wdp[1] >= ne[1]) ? wdp : ne;
  o.gdp = wb('gdp') ? [Math.round(wb('gdp')[0] / 1e6), wb('gdp')[1], 'wb'] : +x.GDP_MD > 0 && +x.GDP_YEAR >= 2010 && +x.POP_EST > 0 ? [+x.GDP_MD, +x.GDP_YEAR, 'ne'] : null;
  const a = areaOf(areaWD.get(q), x.KM2); o.area = a ? [a, null, 'wd'] : x.KM2 > 1 ? [Math.round(x.KM2), null, 'geo'] : null; if (!a) warn(id, 'area measured on the map', Math.round(x.KM2), (areaWD.get(q) || []).map(r => r.v).join('/'));
  /* currencies and languages in force */
  o.cur = (REGION[a2] || []).flatMap(e => Object.entries(e)).filter(([, v]) => !v._to && v._tender !== 'false').map(([c]) => c); o.cur.forEach(c => usedCur.add(c));
  const L = Object.entries((INFO[a2] || {}).languagePopulation || {}), gone = new Set((langWD.get(q) || []).filter(r => r.end).map(r => r.code)), still = new Set((langWD.get(q) || []).filter(r => !r.end).map(r => r.code));
  const by = s => L.filter(([c, v]) => v._officialStatus === s && !(gone.has(c) && !still.has(c))).sort((p, r) => r[1]._populationPercent - p[1]._populationPercent).map(([c]) => c);
  o.lang = [...by('official'), ...by('de_facto_official')].filter(c => c !== 'gsw');   // Swiss German: the spoken form of an official language already listed
  if (!o.lang.length) o.lang = [...still].filter(c => LANG.en[c]).slice(0, 4);
  o.lang = [...new Set(o.lang.map(c => c.split('_')[0]))]; o.lang.forEach(c => usedLang.add(c)); o.lr = by('official_regional').length || undefined;
  o.reg = regionOf(a2); if (o.reg) usedReg.add(o.reg); else warn(id, 'no region');
  if (NOTE[id]) o.note = NOTE[id];
  if (!o.pop) warn(id, 'population null'); if (!o.cap) warn(id, 'capital null');
  rows.push(o);
}
rows.sort((a, b) => a.id.localeCompare(b.id));

/* flags: position in the sprite, in id order (images.mjs uses the same order) */
rows.filter(r => r.k !== 'x').forEach((r, i) => { r.fl = i; });

/* ---------- subdivisions ---------- */
const U = snap('wd-units'), F = snap('wd-france'), GUS = snap('gus');
const uName = new Map(U.name.map(x => [x.i, x])), uPop = group(U.pop), uCap = group(U.cap), uArea = group(U.area), uPlace = new Map(U.place.map(x => [x.i, x])), uSeat = group(U.seat);
const cog = p => lib(`@etalab/decoupage-administratif/data/${p}.json`), communes = cog('communes').filter(c => c.type === 'commune-actuelle'), commune = new Map(communes.map(c => [c.code, c]));
const seatFR = new Map(F.seat.map(x => [x.insee, co(x.co)]));
const INSEE_YEAR = 2023;   // "Populations de référence 2023", in force since 1 January 2026
/* the statistical offices' joint table: name, km², population */
const LAND = (() => { const f = join(CACHE, 'laender.html'); if (!existsSync(f)) return null; return J(join(HERE, 'snapshot/laender.json')); })();
const { unitCode } = await import('./units.mjs');
const admin1 = csv('admin1'), index = [];
for (const [k, c] of Object.entries(DRILL)) {
  const topo = J(join(CACHE, `sub-${k}.json`)), units = {}, fine = c.levels.at(-1), src = admin1.filter(x => x.iso_a2 === k), geo = Object.fromEntries(c.levels.map(l => [l, new Map(feature(topo, topo.objects[l]).features.map(f => [f.id, f.geometry]))]));
  units[fine] = src.map(x => {
    const code = unitCode(k, x.iso_3166_2), q = x.wikidataid, nm = uName.get(q) || {}, g = geo[fine].get(code), u = { c: code };
    const wdp = latest(uPop.get(q)), a = areaOf(uArea.get(q), x.KM2);
    u.pop = wdp ? [Math.round(+wdp.v), +wdp.date.slice(0, 4), 'wd'] : null; u.area = a ? [a, null, 'wd'] : [Math.round(x.KM2), null, 'geo'];
    if (k === 'FR') {
      const d = cog('departements').find(y => y.code === code), here = communes.filter(y => y.departement === code), seat = commune.get(d.chefLieu);
      u.n = { en: { 973: 'French Guiana', 974: 'Réunion' }[code] || d.nom, fr: d.nom }; u.up = d.region;
      u.cap = [{ en: seat.nom, fr: seat.nom, p: seatFR.get(d.chefLieu) }];
      const sum = here.reduce((s, y) => s + (y.population || 0), 0);
      /* Mayotte's communes still carry the 2017 census; INSEE's own later estimate is used and dated */
      if (code !== '976') u.pop = [sum, INSEE_YEAR, 'insee']; else u.pop = wdp && +wdp.date.slice(0, 4) > 2017 ? [Math.round(+wdp.v), +wdp.date.slice(0, 4), 'inseewd'] : [sum, 2017, 'insee'];
      if (code === '69') { u.area = [Math.round(x.KM2), null, 'geo']; u.note = { en: 'Code 69 covers the Rhône department and the Lyon Metropolis, separate authorities since 2015.', fr: 'Le code 69 réunit le département du Rhône et la Métropole de Lyon, deux collectivités distinctes depuis 2015.' }; }
      if (code === '75') u.note = { en: 'Both a city and a department.', fr: 'À la fois commune et département.' };
    } else {
      const strip = s => (s || nm.mul || '').replace(/ Voivodeship$/, '').replace(/^voïvodie (de la |de |d['’])/i, '').replace(/^land de /i, '');
      u.n = { en: strip(nm.en), fr: strip(nm.fr) };
      if (c.local && nm[c.local]) { const l = nm[c.local].replace(/^województwo /, '').replace(/^Freie Hansestadt /, ''); if (l !== u.n.en) u.loc = l; }
      const by = k === 'PL' && (uSeat.get(q) || []).length > 1 ? uSeat.get(q) : (() => { const r = (uCap.get(q) || []).filter(y => !y.end); return r.some(y => y.rank === 'Preferred') ? r.filter(y => y.rank === 'Preferred') : r; })();
      u.cap = [...new Map(by.map(y => [y.c, spot(uPlace.get(y.c))])).values()].sort((a, b) => a.en.localeCompare(b.en)); if (!u.cap.length) u.cap = null;
      if (code === 'DC') { u.cap = null; u.note = { en: 'Federal district and seat of government: not one of the 50 states.', fr: 'District fédéral et siège du gouvernement : ne compte pas parmi les 50 États.' }; u.x = 1; }
      if (k === 'DE' && !u.cap) { u.cap = [{ en: u.n.en, fr: u.n.fr, p: [+(+x.longitude).toFixed(3), +(+x.latitude).toFixed(3)] }]; u.note = { en: 'City-state: the city is the Land.', fr: 'Ville-État : la ville est le Land.' }; }
      if (k === 'PL' && u.cap && u.cap.length > 1) u.note = { en: 'Two seats: the governor’s and the assembly’s.', fr: 'Deux sièges : celui du voïvode et celui de la diète.' };
      if (k === 'DE' && LAND) { const r = LAND.rows.find(y => y[0] === (nm.de || '').replace(/^Freie Hansestadt /, '')); if (r) { u.area = [r[1], null, 'laender']; u.pop = [r[2], LAND.year, 'laender']; } else warn('no Länder row', nm.de); }
      if (k === 'PL' && GUS) { const r = GUS.pop.rows.find(y => y[1].toLowerCase() === (nm.pl || '').replace(/^województwo /, '').toLowerCase()); if (r) u.pop = [r[2], GUS.pop.year, 'gus']; else warn('no GUS row', nm.pl); }
    }
    u.f = frame(g, k + code); u.l = [+(+x.longitude).toFixed(3), +(+x.latitude).toFixed(3)];
    if (!u.pop) warn(k, code, 'population null'); if (!u.cap && code !== 'DC') warn(k, code, 'capital null');
    return u;
  }).sort((a, b) => a.c.localeCompare(b.c));
  if (k === 'FR') units.reg = cog('regions').filter(r => geo.reg.has(r.code)).map(r => {
    const d = units.dep.filter(u => u.up === r.code), nm = F.reg.find(y => y.insee === r.code), seat = commune.get(r.chefLieu), same = new Set(d.map(u => u.pop[1])).size === 1;
    const f = frame(geo.reg.get(r.code), 'FRreg');
    return { c: r.code, n: { en: r.code === '04' ? 'Réunion' : nm.en || nm.mul, fr: r.nom }, cap: [{ en: seat.nom, fr: seat.nom, p: seatFR.get(r.chefLieu) }], pop: [d.reduce((s, u) => s + u.pop[0], 0), Math.max(...d.map(u => u.pop[1])), d.length === 1 ? d[0].pop[2] : 'insee'], area: [Math.round(d.reduce((s, u) => s + u.area[0], 0)), null, d.length === 1 ? d[0].area[2] : 'sum'], sub: d.map(u => u.c), f, l: [f[0], f[1]] };
  }).sort((a, b) => a.c.localeCompare(b.c));
  const file = { id: c.id, levels: c.levels.map(l => ({ id: l, name: c.names[l] })), capital: c.capital, units, topo };
  const s = JSON.stringify(file); writeFileSync(join(OUT, 'sub', k + '.json'), s);
  index.push({ id: c.id, file: k + '.json', n: Object.fromEntries(c.levels.map(l => [l, units[l].filter(u => !u.x).length])) });
  console.log('sub/' + k + '.json', c.levels.map(l => l + ' ' + units[l].length).join(', '), (zlib.gzipSync(s, { level: 9 }).length / 1024).toFixed(0) + ' KB gz');
}
writeFileSync(join(OUT, 'sub/index.json'), JSON.stringify(index, null, 1) + '\n');

const names = (set, T) => Object.fromEntries([...set].sort().map(c => [c, { en: T('en', c), fr: T('fr', c) }]));
const out = {
  v: 1, built: new Date().toISOString().slice(0, 10),
  src: { ne: { v: NE_VERSION, pov: NE_POV }, wd: { asOf: C.asOf }, wb: WB ? { asOf: WB.asOf, updated: WB.pop.updated } : null, cldr: { v: lib('cldr-core/package.json').version }, insee: { year: INSEE_YEAR, cog: lib('@etalab/decoupage-administratif/package.json').version }, gus: GUS ? { asOf: GUS.asOf, year: GUS.pop.year } : null, laender: LAND ? { asOf: LAND.asOf, year: LAND.year } : null },
  cur: names(usedCur, (l, c) => (CURR[l][c] || {}).displayName || c), lang: names(usedLang, (l, c) => LANG[l][c] || c), reg: names(usedReg, (l, c) => TERR[l][c].replace(/^région /, '')), rows
};
const s = JSON.stringify(out).replace(/\},\{"id"/g, '},\n{"id"'); writeFileSync(join(OUT, 'countries.json'), s);
console.log('countries.json', rows.length, 'rows', (zlib.gzipSync(s, { level: 9 }).length / 1024).toFixed(0) + ' KB gz', Object.entries(rows.reduce((m, r) => (m[r.k] = (m[r.k] || 0) + 1, m), {})).join(' '));
