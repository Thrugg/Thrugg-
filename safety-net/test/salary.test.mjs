/* Salary board: data hygiene, net pay against published results, industry effect, rent and target maths,
   the access score, and blanks that stay blank.
   Run with: node --test safety-net/test/*.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const S = require('../js/salary.js');
const D = S.DATA;
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const appjs = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const N = (() => {
  const s = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).filter(x => /NETSCORE/.test(x));
  const ctx = {}; ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(s[0], ctx); vm.runInContext(s[1], ctx); return ctx.NETSCORE;
})();
const city = k => S.CITY[k];
const year = (k, g, p) => S.net(city(k), g, p && S.clean(p)).year;
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} got ${a}, expected ${b} ± ${tol}`);
const GRADE = /^[ABCD]$/;

/* ---------- the data file ---------- */
test('Data: the 44 cities and 10 industries of the brief, each once', () => {
  assert.deepEqual(D.CITIES.map(c => c.name).sort(), ['Amsterdam', 'Munich', 'Frankfurt', 'Warsaw', 'Krakow', 'Zurich', 'Geneva', 'Basel', 'Milan', 'Paris', 'Bordeaux', 'London', 'Copenhagen', 'Salzburg', 'Vienna', 'Sydney', 'Melbourne', 'Perth', 'Singapore', 'New York', 'Los Angeles', 'Washington DC', 'Seattle', 'Chicago', 'Dallas', 'Monaco',
    'Luxembourg', 'Dublin', 'Brussels', 'Zug', 'Oslo', 'Houston', 'Dubai', 'Düsseldorf', 'Stockholm', 'Madrid', 'Lyon', 'Toulouse', 'Prague', 'Toronto', 'Hong Kong', 'Rotterdam', 'Stuttgart', 'Berlin'].sort());
  assert.equal(new Set(D.CITIES.map(c => c.k)).size, 44);
  assert.deepEqual(D.INDUSTRIES.map(i => i.k), ['food', 'energy', 'pharma', 'auto', 'aero', 'chem', 'tech', 'consulting', 'finance', 'retail']);
});

test('Data: every salary, rent, bonus and vacancy figure has a source, a date and a grade; every blank says why', () => {
  for (const c of D.CITIES) {
    if (c.pay) {
      assert.ok(c.pay.p25 < c.pay.p50 && c.pay.p50 < c.pay.p75, `${c.name} range`);
      assert.ok(c.pay.src && c.pay.date && c.pay.edition && c.pay.role && c.pay.basis && c.pay.scope, `${c.name} pay source`);
      assert.match(c.pay.url, /^https:\/\//, c.name); assert.match(c.pay.conf, GRADE, c.name);
    } else { assert.equal(c.pay, null, c.name); assert.ok(c.why && c.why.length > 20, `${c.name} says why`); }
    if (c.rent) { assert.ok(c.rent.v > 0 && c.rent.src && c.rent.date, `${c.name} rent source`); assert.match(c.rent.url, /^https:\/\//); assert.match(c.rent.conf, GRADE); if (c.rent.per === 'm²') near(c.rent.v, c.rent.unit * 80, 1, `${c.name} rent × 80`); }
    else assert.ok(c.rentWhy, `${c.name} says why there is no rent`);
    assert.ok(D.COUNTRIES[c.cc], c.name);
    if (['CH', 'US'].includes(c.cc)) assert.ok(D.PLACES[c.taxKey], `${c.name} tax place`);
  }
  for (const [k, c] of Object.entries(D.COUNTRIES)) {
    assert.ok(D.FX[c.cur] > 0, `${k} rate`); assert.ok(c.assume || k === 'CH', `${k} assumptions`); assert.ok(c.year >= 2026, k);
    assert.ok(k === 'CH' || c.taxSrc.every(x => x[0] && /^https:\/\//.test(x[1])), `${k} tax sources`);
    if (c.vac) assert.ok(c.vac.src && c.vac.date && GRADE.test(c.vac.conf), `${k} vacancies`);
    if (c.bonus) assert.ok(c.bonus.lo < c.bonus.hi && c.bonus.src && c.bonus.url && GRADE.test(c.bonus.conf), `${k} bonus`);
    if (c.app) { assert.ok(N.DATA.C[c.app], `${k} links to the rule set`); assert.equal(c.cur, N.DATA.C[c.app].cur); }
  }
  for (const p of Object.values(D.PLACES)) assert.ok(p.src.length && p.src.every(x => /^https:\/\//.test(x[1])), p.name);
  for (const i of D.INDUSTRIES) assert.ok(i.med > 0 && i.n > 0 && /^https:\/\/www\.bls\.gov/.test(i.url), i.name);
});

test('Data: the multiplied-out and converted ranges can be recomputed from the published figures', () => {
  assert.deepEqual([8330, 11010, 13920].map(x => x * 12), [city('waw').pay.p25, city('waw').pay.p50, city('waw').pay.p75]);
  assert.deepEqual([6810, 8860, 11760].map(x => x * 12), [city('krk').pay.p25, city('krk').pay.p50, city('krk').pay.p75]);
  assert.deepEqual([(38000 + 43000) / 2, (48000 + 56000) / 2, (60000 + 70000) / 2], [city('mil').pay.p25, city('mil').pay.p50, city('mil').pay.p75]);
  // added 28 December 2026: monthly figures of the source × 12, Brussels × 13.92
  for (const [k, m, by] of [['osl', [61670, 74580, 88000], 12], ['sto', [50700, 59500, 72000], 12], ['prg', [60909, 81228, 108982], 12], ['dxb', [25000, 30000, 35000], 12], ['bru', [4250, 5250, 6500], 13.92]])
    m.forEach((x, i) => near([city(k).pay.p25, city(k).pay.p50, city(k).pay.p75][i], x * by, 0.01, k));
  const f = 59669 / 68112, cph = city('cph').pay;
  [51914, 64768, 81146].forEach((x, i) => near([cph.p25, cph.p50, cph.p75][i], x * 12 * f, 12, 'Copenhagen without pension'));
});

test('Privacy: the example profile is invented, labelled as such and used only as a start', () => {
  assert.equal(D.EXAMPLE.example, true);
  assert.ok(D.EXAMPLE.net % 500 === 0 && D.EXAMPLE.target % 1000 === 0, 'round, made-up figures');
  assert.match(html, /id="slExample"[^>]*>[^<]*invented example/i);
  const all = fs.readFileSync(new URL('../js/salary-data.js', import.meta.url), 'utf8') + fs.readFileSync(new URL('../js/salary.js', import.meta.url), 'utf8');
  assert.doesNotMatch(all, /[\w.+-]+@[\w-]+\.\w+/, 'no e-mail address');
});

/* ---------- net pay: single, no children, no church tax ---------- */
test('Net pay, Germany: 85,000 € gives 50,675 € (deutschland-rechner.de and lohntastik.de, 2026)', () => {
  // by hand: RV 9.3 % 7,905 · AV 1.3 % 1,105 · KV 8.75 % and PV 2.4 % of 69,750 = 6,103.13 + 1,674 · income tax 17,538 · no solidarity surcharge
  near(year('muc', 85000), 50675, 1);
  const l = Object.fromEntries(S.net(city('muc'), 85000).lines);
  near(l['Pension insurance'], 7905, 0.01); near(l['Unemployment insurance'], 1105, 0.01); near(l['Health insurance'], 6103.13, 0.01); near(l['Care insurance'], 1674, 0.01);
  assert.equal(l['Solidarity surcharge'], undefined);
});
test('Net pay, Germany: the tariff is the one the unemployment engine of this app uses', () => {
  for (const x of [0, 12348, 12349, 15000, 17799, 17800, 30000, 55000, 69878, 69879, 120000, 277825, 300000]) assert.equal(S.deTariff(x, D.COUNTRIES.DE.tax.tariff), N.deTariff(x), String(x));
});
test('Net pay, United Kingdom: £72,000 gives £52,317 (2026/27)', () => {
  // by hand: 37,700 × 20 % + 21,730 × 40 % = 16,232 · NI 37,700 × 8 % + 21,730 × 2 % = 3,450.60
  near(year('lon', 72000), 72000 - 16232 - 3450.6, 0.01); near(year('lon', 72000), 52317, 1);
  // above £100,000 the allowance shrinks by 1 for every 2: at £125,140 it is gone
  const l = Object.fromEntries(S.net(city('lon'), 125140).lines); near(l['Income tax'], 37700 * 0.2 + (125140 - 37700) * 0.4, 0.01);
});
test('Net pay, Poland: the 2026 minimum wage of 4,806 zł gives 3,605.85 zł', () => {
  // by hand: ZUS 13.71 % = 658.90 · health 9 % of 4,147.10 = 373.24 · tax 12 % × (4,147.10 − 250) − 300 = 167.65, rounded to 168 on a payslip
  near(year('waw', 4806 * 12) / 12, 3605.85, 0.5);
});
test('Net pay, Netherlands: 83,000 € worked by hand from the 2026 tables', () => {
  // 38,883 × 35.75 % + 39,543 × 37.56 % + 4,574 × 49.5 % = 31,017.15 · general credit 0 above 78,426 · work credit 5,685 − 6.51 % × 37,408 = 3,249.74
  near(year('ams', 83000), 83000 - 31017.15 + 3249.74, 0.05);
});
test('Net pay, Austria: 14 × 5,000 € gives 46,429.02 € (finrechner.at, 2026)', () => near(year('szg', 70000), 46429.02, 0.01));
test('Net pay, Denmark: 50,000 kr. a month in Copenhagen gives 32,547 kr. (lonberegner.dk, 2026)', () => near(year('cph', 600000) / 12, 32547, 1));
test('Net pay, Italy: 50,000 € in Milan gives 32,568 € (calcolastipendionetto.com, 2026)', () => {
  near(year('mil', 50000), 32568, 1);
  near(S.irpef(30000, D.COUNTRIES.IT.tax), 4298.64, 0.01, 'published example, taxable 30,000 €');
});
test('Net pay, Zurich: the cantonal tariff and the whole bill match published examples', () => {
  near(S.bands(100000, D.PLACES['CH-ZH'].canton), 6170, 0.01, 'simple tax on 100,000 CHF');
  const tax = S.net(city('zrh'), 100000).lines.filter(l => / tax/.test(l[0])).reduce((a, l) => a + l[1], 0);
  near(tax, 11692, 60, 'taxmaze.ch 11,692 and lohnnetto.ch 11,739');
});
test('Net pay, New York: 140,000 $ lands within 1 % of two published calculators', () => { near(year('nyc', 140000), 94451, 945); near(year('nyc', 140000), 93934, 945); });
test('Net pay, Singapore: provident fund only for citizens and permanent residents', () => {
  near(year('sin', 95000, { citizen: 'eu', permits: [] }), 95000 - 5075, 0.01);
  const pr = S.net(city('sin'), 95000, S.clean({ citizen: 'eu', permits: ['SG'] }));
  assert.equal(pr.lines[0][0], 'Provident fund (CPF)'); near(pr.lines[0][1], 19000, 0.01);
});
test('Net pay, Geneva: the withholding table is never stretched beyond its published points', () => {
  assert.ok(S.net(city('gva'), 126140).month > 0);
  assert.equal(S.net(city('gva'), 5000 * 12), null); assert.equal(S.net(city('gva'), 20000 * 12), null);
  near(S.line(6500, [[6000, 0.099], [7000, 0.1162]]), 0.1076, 1e-9);
});
test('Net pay rises with gross pay and stays between 40 and 100 % of it, everywhere', () => {
  for (const c of D.CITIES.filter(x => x.pay)) {
    let last = 0;
    for (const k of [0.8, 0.9, 1, 1.05, 1.1]) for (const s of ['p25', 'p50', 'p75']) { /* the whole range the board can show */ const g = c.pay[s] * k, n = S.net(c, g); if (n) assert.ok(n.year > 0.4 * g && n.year < g, `${c.name} ${g}`); }
    for (let g = c.pay.p25; g <= c.pay.p75; g += (c.pay.p75 - c.pay.p25) / 20) { const n = S.net(c, g); assert.ok(n && n.year > last, `${c.name} at ${g}`); last = n.year; }
  }
});

test('Net pay against OECD Taxing Wages 2025, single person, at the average wage and at 167 % of it', () => {
  const rate = (k, g) => { const n = S.net(city(k), g); return n.off / g * 100; };
  // same definition, rules one year apart: within half a point
  for (const [cc, k] of [['DE', 'muc'], ['UK', 'lon'], ['FR', 'par'], ['AT', 'szg'], ['AU', 'syd'], ['LU', 'lux'], ['IE', 'dub'], ['BE', 'bru'], ['CZ', 'prg'], ['CA', 'tor']]) D.OECD.v[cc].gross.forEach((g, i) => near(rate(k, g), D.OECD.v[cc].rate[i], 0.5, `${cc} at ${g}`));
  // Switzerland: the OECD leaves out accident insurance and the pension fund; income tax alone was 11.65 % and 16.63 %
  D.OECD.v.CH.gross.forEach((g, i) => near(S.net(city('zrh'), g).lines.filter(l => / tax/.test(l[0])).reduce((a, l) => a + l[1], 0) / g * 100, [11.65, 16.63][i], 1, `Zurich income tax at ${g}`));
  // Poland: income tax alone was 6.61 % and 11.44 %
  D.OECD.v.PL.gross.forEach((g, i) => near(S.net(city('waw'), g).lines.find(l => l[0] === 'Income tax')[1] / g * 100, [6.61, 11.44][i], 0.02, `Poland income tax at ${g}`));
  // Norway and Spain: lower rules for 2026 (Norway), a region that taxes less (Madrid). Within 1.2 points
  for (const [cc, k] of [['NO', 'osl'], ['ES', 'mad']]) D.OECD.v[cc].gross.forEach((g, i) => { near(rate(k, g), D.OECD.v[cc].rate[i], 1.2, cc); assert.ok(D.OECD.v[cc].note); });
  // the rest differ by design (local taxes, new 2026 brackets); no gap may grow past 7 points unnoticed
  for (const [cc, k] of [['NL', 'ams'], ['IT', 'mil'], ['DK', 'cph'], ['US', 'nyc'], ['US', 'dal'], ['SE', 'sto']]) D.OECD.v[cc].gross.forEach((g, i) => { near(rate(k, g), D.OECD.v[cc].rate[i], 7, `${cc} ${k}`); assert.ok(D.OECD.v[cc].note, `${cc} explains the gap`); });
});
test('Net pay, Netherlands and Poland: published 2026 examples', () => { near(year('ams', 80000), 53914, 2, 'the source rounds each part down to whole euros'); near(year('waw', 120000) / 12, 7147.39, 0.6); });

/* ---------- the ten countries and Zug, added 28 December 2026 ---------- */
test('Net pay, Luxembourg: within 200 € a year of luxtoday.lu for 2026, always below it (a temporary credit is left out)', () => {
  for (const [g, n] of [[45000, 35931], [80000, 53916], [150000, 88861], [250000, 142500]]) { const d = n - year('lux', g); assert.ok(d > 0 && d < 200, `${g}: ${d}`); }
  // by hand at 80,000: contributions 11.55 % = 9,240 + care 1.4 % × (80,000 − 8,313.96) = 1,003.60; luxtoday has 10,245
  const l = Object.fromEntries(S.net(city('lux'), 80000).lines); near(l['Sickness insurance'] + l['Pension insurance'] + l['Care insurance'], 10243.6, 0.01);
});
test('Net pay, Ireland: 80,000 € gives 54,979 € (income.ie, 2026)', () => {
  // by hand: 44,000 × 20 % + 36,000 × 40 % − 4,000 = 19,200 · USC 60.06 + 333.76 + 1,240.32 + 796.48 = 2,430.62 · PRSI 4.2375 % = 3,390
  near(year('dub', 80000), 80000 - 19200 - 2430.62 - 3390, 0.01); near(year('dub', 80000), 54979, 1);
});
test('Net pay, Belgium: 4,500, 5,000 and 6,000 € a month (indexo.be and brutonet.com, November 2026)', () => {
  for (const [m, n] of [[4500, 2840.33], [5000, 3060.19], [6000, 3475.54]]) near(year('bru', m * 12) / 12, n, 0.5, String(m));
  // by hand, special contribution at 4,500 a month: 39.61 + 1.1 % × 400 = 44.01, as printed
  near(Object.fromEntries(S.net(city('bru'), 54000).lines)['Special social contribution'] / 12, 44.01, 0.01);
});
test('Net pay, Norway: 600,000 kr gives 455,818 kr (conta.no, 2026)', () => {
  // by hand: 22 % × (600,000 − 95,700 − 114,540) = 85,747.20 · step 1,567.40 + 4 % × 281,700 = 12,835.40 · 7.6 % = 45,600
  near(year('osl', 600000), 600000 - 85747.2 - 12835.4 - 45600, 0.01); near(year('osl', 600000), 455818, 1);
});
test('Net pay, Sweden: the official monthly table 32 of 2026, to the krona', () => {
  // table 32: 30.84 % city and region + 1.16 % burial and church, column 1, upper end of the pay step
  const c = structuredClone(D.COUNTRIES.SE), keep = D.COUNTRIES.SE; c.tax.city = 0.3084; c.tax.fee = 0.0116; D.COUNTRIES.SE = c;
  try { for (const [m, t] of [[37400, 7506], [50200, 11415], [51000, 11671], [60000, 15544], [73600, 22616], [74000, 22824]]) near(m - year('sto', m * 12) / 12, t, 1, String(m)); } finally { D.COUNTRIES.SE = keep; }
});
test('Net pay, Spain: 50,000 € in Madrid gives 36,184 € (anchorless.io, 2026)', () => near(year('mad', 50000), 36184, 10));
test('Net pay, Czechia: 80,000 Kč a month gives 61,290 Kč (penize.cz and flekni.cz, 2026)', () => {
  // by hand: 7.1 % = 5,680 · 4.5 % = 3,600 · 15 % − 2,570 = 9,430
  near(year('prg', 960000) / 12, 80000 - 5680 - 3600 - 9430, 0.01);
});
test('Net pay, Canada: 100,000 C$ in Ontario gives 74,206 C$ (aftertaxcanada.ca, 2026)', () => near(year('tor', 100000), 74206, 1));
test('Net pay, Hong Kong: 380,000 HK$ owes 21,950 HK$ (Inland Revenue Department, worked example 1, 2026/27)', () => {
  const t = D.COUNTRIES.HK.tax; near(S.bands(380000 - t.allowance, t.bands), 21950, 0.01, 'the example leaves the MPF out');
  // by hand with the MPF, 500,000: 18,000 off, 337,000 chargeable = 1,000 + 3,000 + 5,000 + 7,000 + 17 % × 137,000 = 39,290
  const l = Object.fromEntries(S.net(city('hkg'), 500000).lines); near(l['Salaries tax'], 39290, 0.01); near(l['Provident fund (MPF), your own account'], 18000, 0.01);
  near(Object.fromEntries(S.net(city('hkg'), 4000000).lines)['Salaries tax'], (4000000 - 18000) * 0.15, 0.01, 'the flat rate caps it');
});
test('Net pay, Dubai: no income tax, and the board never shows that without its price', () => {
  const n = S.net(city('dxb'), 360000); assert.ok(!n.lines.some(l => / tax/i.test(l[0]))); near(n.year, 360000 - 126, 0.01);
  const c = D.COUNTRIES.AE, all = JSON.stringify([city('dxb').facts, c.jobLoss, c.assume]);
  assert.match(c.short, /pension/); assert.match(appjs, /c\.short/); assert.match(all, /21 days of basic pay/); assert.match(all, /employer must insure you/); assert.match(all, /no benefit from the state/); assert.match(all, /at most 3 months/);
});
test('Net pay, Zug: its own tariff and multiplier, well below Zurich', () => {
  const p = D.PLACES['CH-ZG'], z = D.PLACES['CH-ZH'], tax = (k, g) => S.net(city(k), g).lines.filter(l => / tax/.test(l[0])).reduce((a, l) => a + l[1], 0);
  near(p.multiplier, 0.78 + 0.52, 1e-9); assert.notDeepEqual(p.canton, z.canton); assert.ok(tax('zug', 110000) < tax('zrh', 110000) * 0.6);
  // by hand, simple tax on 74,700: 5.50 + 22 + 56 + 120 + 169 + 203 + 232 + 360 + 1,364 + 975
  near(S.bands(74700, p.canton), 3506.5, 0.01);
  near(tax('zug', 100000), 5290, 550, 'two calculators: 5,259 and 5,321'); near(D.HEALTH['CH-ZG'].v, 324.9, 1e-9);
});
test('Special cases are said where the city is read: Luxembourg, Hong Kong, Oslo, Stockholm, Zug', () => {
  const t = k => JSON.stringify([city(k).facts, D.COUNTRIES[city(k).cc].jobLoss || '', D.COUNTRIES[city(k).cc].short || '']);
  assert.match(t('lux'), /2\.5 % by law/); assert.match(t('lux'), /assumes you live there/); assert.match(t('lux'), /across the border/);
  assert.match(t('hkg'), /MPF/); assert.match(t('hkg'), /no unemployment insurance/); assert.match(t('osl'), /pension/); assert.match(t('sto'), /31\.42 %/); assert.match(t('zug'), /130 %/);
  assert.match(appjs, /ct\.facts/); assert.match(appjs, /c\.jobLoss/);
  for (const c of D.CITIES.filter(x => x.facts)) for (const f of c.facts) assert.ok(f.length === 2 && f[1].length > 30, c.name);
  for (const x of [...D.CITIES.map(c => c.factSrc), ...Object.values(D.COUNTRIES).map(c => c.jobSrc)].filter(Boolean).flat()) assert.match(x[1], /^https:\/\//);
});
test('No city copies a neighbour: a shared pay range is always a national one, and says so', () => {
  const seen = {};
  for (const c of D.CITIES.filter(x => x.pay)) { const id = [c.cc, c.pay.p25, c.pay.p50, c.pay.p75].join(); (seen[id] = seen[id] || []).push(c); }
  const twins = Object.values(seen).filter(l => l.length > 1); assert.deepEqual(twins.map(l => l.map(c => c.k).join()).sort(), ['ams,rtm', 'syd,per'].sort());
  assert.ok(['ams', 'rtm'].every(k => city(k).pay.scope === 'country')); assert.match(city('rtm').pay.note, /same range for Amsterdam/); assert.match(city('per').pay.note, /same figures as Sydney/);
  for (const k of ['zug', 'hou', 'dus', 'str', 'ber', 'lyo', 'tls', 'rtm']) for (const c of D.CITIES) if (c.k !== k && c.rent && c.cc === city(k).cc) assert.notEqual(city(k).rent.v, c.rent.v, `${k} and ${c.k}`);
});

/* ---------- experience and industry ---------- */
test('Experience picks the published step: up to 3 years, 4 to 8, 9 and more', () => {
  assert.deepEqual([0, 3, 4, 8, 9, 30].map(y => S.bandOf(y).k), ['p25', 'p25', 'p50', 'p50', 'p75', 'p75']);
  assert.equal(S.row('muc', 'all', { years: 2 }).gross.v, 64975);
  assert.equal(S.row('muc', 'all', { years: 12 }).gross.v, 101700);
});
test('Industry: one ratio of two published medians, applied once, and marked as modelled', () => {
  const base = S.gross(city('fra'), 'p50', 'all'), pharma = S.gross(city('fra'), 'p50', 'pharma');
  assert.equal(base.v, 82500); assert.equal(base.state, 'sourced'); assert.equal(base.m, null);
  near(pharma.v, 82500 * 48.12 / 47.60, 1e-6); assert.equal(pharma.state, 'modelled'); assert.equal(pharma.base, 82500);
  assert.equal(pharma.conf, 'D', 'the American ratio is weak evidence in Germany');
  assert.equal(S.gross(city('chi'), 'p50', 'pharma').conf, 'D', 'the BLS pages could not be opened');
  near(38.07, (36.37 * 2100 + 39.70 * 2200) / 4300, 0.01, 'retail and logistics, weighted by jobs');
});
test('Ranges that the board had to convert are never called sourced', () => {
  assert.equal(S.gross(city('cph'), 'p50', 'all').state, 'modelled');
  assert.equal(S.gross(city('mil'), 'p50', 'all').state, 'modelled');
  assert.equal(S.gross(city('waw'), 'p50', 'all').state, 'sourced');
  for (const k of ['bru', 'dxb']) assert.equal(S.gross(city(k), 'p50', 'all').state, 'modelled', k);
});

/* ---------- rent, target, money ---------- */
test('After rent and months to the target', () => {
  assert.equal(S.residual(4000, 1500), 2500);
  assert.equal(S.monthsTo(15000, 2500), 6); assert.equal(S.monthsTo(15001, 2500), 7);
  assert.equal(S.monthsTo(15000, 0), Infinity); assert.equal(S.monthsTo(15000, -200), Infinity, 'rent eats the pay');
  assert.equal(S.monthsTo(0, 2500), null); assert.equal(S.monthsTo(15000, null), null);
  const r = S.row('waw', 'all', { years: 5, target: 15000, cur: 'EUR' });
  near(r.left, r.net.month - 6272, 1e-9);
  near(r.leftHome, (r.net.month - 6272) / 4.4683, 1e-9);
  assert.equal(r.months, Math.ceil(15000 / r.leftHome));
});
test('Money converts at the dated rates, both ways', () => {
  near(S.conv(100, 'EUR', 'CHF'), 93.26, 1e-9); near(S.conv(S.conv(100, 'USD', 'PLN'), 'PLN', 'USD'), 100, 1e-9);
  assert.equal(S.conv(100, 'EUR', 'XYZ'), null); assert.equal(S.conv(null, 'EUR', 'CHF'), null);
  assert.match(D.FX.date, /^\d{4}-\d{2}-\d{2}$/);
});
test('Buying power uses the price level of both countries, and is blank where one is missing', () => {
  near(S.atHomePrices('zrh', 8000, 'DE'), 8000 / 1.065544 * 0.718883, 1e-6);
  near(S.atHomePrices('muc', 4000, 'DE'), 4000, 1e-9);
  assert.equal(S.atHomePrices('mco', 4000, 'DE'), null);
  for (const c of N.DATA.ORDER) assert.ok(D.PPP.v[c] > 0, `${c} can be the home country`);
});

/* ---------- access score ---------- */
test('Access score: weights add up to 100 and the score can be redone from what is shown', () => {
  assert.equal(D.WEIGHTS.reduce((a, w) => a + w.w, 0), 100);
  for (const citizen of D.CITIZENS.map(c => c.k)) for (const ind of ['all', 'pharma', 'consulting']) for (const c of D.CITIES) {
    const a = S.access(c, ind, S.clean({ citizen, langs: ['en'], sector: 'food' }));
    assert.deepEqual(a.factors.map(f => f.k), D.WEIGHTS.map(w => w.k));
    let sum = 0, w = 0;
    for (const f of a.factors) { assert.ok(f.input && f.why, `${c.name} ${f.k} explains itself`); if (f.pts == null) continue; assert.ok(f.pts >= 0 && f.pts <= 5); sum += f.w * f.pts / 5; w += f.w; }
    assert.equal(a.score, Math.round(sum / w * 100), `${c.name} ${citizen} ${ind}`);
  }
});
test('Access score: worked example, EU citizen with English and German, chemicals to pharma, Basel', () => {
  // work 5 × 25 + language 5 × 15 + near industry 3 × 15 + hub (8 head offices) 3 × 10 + competition (8 per 0.59 million = 13.6) 5 × 10 + openings (1.6) 2 × 10 + transfer (not listed) 1 × 10 + degree 4 × 5, each ÷ 5 = 25 + 15 + 9 + 6 + 10 + 4 + 2 + 4
  const a = S.access(city('bsl'), 'pharma', S.clean({ citizen: 'eu', langs: ['en', 'de'], sector: 'chem' }));
  assert.deepEqual(a.factors.map(f => f.pts), [5, 5, 3, 3, 5, 2, 1, 4]); assert.equal(a.score, 75); assert.equal(a.rated, 8);
});
test('Access score: worked example for a new city, EU citizen with French and English, chemicals to pharma, Brussels', () => {
  // work 25 + language 15 + near industry 3 → 9 + hub (6 head offices → 3) 6 + competition (6 per 3.65 million = 1.64 → 3) 6 + openings (3.3 → 4) 8 + transfer (Alpha 4) 8 + degree 4 → 4 = 81
  const a = S.access(city('bru'), 'pharma', S.clean({ citizen: 'eu', langs: ['en', 'fr'], sector: 'chem' }));
  assert.deepEqual(a.factors.map(f => f.k + f.pts), ['auth5', 'lang5', 'sector3', 'hub3', 'rivals3', 'vac4', 'move4', 'cred4']); assert.equal(a.score, 81);
});
test('Access inputs: every city has languages, a rated or unlisted class, nine counts and a population', () => {
  for (const c of D.CITIES) {
    assert.ok(c.lang.length && c.lang.every(l => D.LANGS.some(x => x.k === l)), c.name); assert.ok(c.gawc === null || D.TRANSFER.points[c.gawc] > 0, `${c.name} ${c.gawc}`);
    assert.equal(D.HUB.v[c.k].length, D.HUB.keys.length, c.name); assert.ok(D.RIVALS.pop[c.k] > 1e5 || c.k === 'mco', c.name);
  }
});
test('Access score: work status follows passport and permits', () => {
  const st = (citizen, cc, permits = []) => S.authOf(S.clean({ citizen, permits }), cc);
  assert.equal(st('eu', 'DE'), 'free'); assert.equal(st('eu', 'CH'), 'free'); assert.equal(st('eu', 'UK'), 'sponsor'); assert.equal(st('eu', 'US'), 'quota');
  assert.equal(st('ch', 'FR'), 'free'); assert.equal(st('uk', 'DE'), 'sponsor'); assert.equal(st('us', 'CH'), 'quota');
  assert.equal(st('au', 'US'), 'treaty'); assert.equal(st('sg', 'US'), 'treaty'); assert.equal(st('eu', 'MC'), 'priority');
  for (const cc of ['LU', 'IE', 'BE', 'NO', 'SE', 'ES', 'CZ']) { assert.equal(st('eu', cc), 'free', cc); assert.equal(st('ch', cc), 'free', cc); assert.equal(st('us', cc), 'sponsor', cc); }
  assert.equal(st('uk', 'IE'), 'free'); assert.equal(st('uk', 'BE'), 'sponsor'); assert.equal(st('us', 'CA'), 'treaty'); for (const cc of ['CA', 'HK', 'AE']) assert.equal(st('eu', cc), 'sponsor', cc);
  assert.equal(st('other', 'DE'), 'sponsor'); assert.equal(st('other', 'DE', ['DE']), 'free');
});
test('Access score: a factor without data is left out of both sums, not counted as zero', () => {
  const a = S.access(city('muc'), 'consulting', S.clean({ citizen: 'eu', langs: ['en', 'de'], sector: 'tech' }));
  assert.equal(a.factors.find(f => f.k === 'hub').pts, null); assert.equal(a.factors.find(f => f.k === 'rivals').pts, null); assert.equal(a.weight, 80); assert.equal(a.rated, 6);
});
test('Access score: never a percentage or a chance of being hired, in the engine or on the screen', () => {
  for (const c of D.CITIES) for (const f of S.access(c, 'pharma', S.clean()).factors) assert.doesNotMatch(`${f.name} ${f.input} ${f.why}`, /%|probab|chance|likelihood/i, `${c.name} ${f.k}`);
  const ui = appjs.slice(appjs.indexOf('salary board'), appjs.indexOf('storm and fortress ----'));
  assert.ok(ui.length > 2000, 'found the board in app.js');
  assert.doesNotMatch(ui, /score \+ ' ?%|score\} ?%|hiring probability of|chance of being hired is/i);
});

test('Change of industry: same > neighbouring > distant, in the points and in the score', () => {
  const p = sector => S.clean({ citizen: 'eu', langs: ['en', 'de'], sector }), at = sector => S.access(city('muc'), 'food', p(sector));
  assert.deepEqual(['food', 'pharma', 'energy'].map(s => S.sectorPts(s, 'food').pts), [5, 3, 1]);
  assert.ok(at('food').score > at('pharma').score && at('pharma').score > at('energy').score);
  const keys = D.INDUSTRIES.map(i => i.k), seen = new Set();
  for (const [a, b, why] of D.SECTOR.pairs) { assert.ok(keys.includes(a) && keys.includes(b) && a !== b); assert.ok(why.length > 30, `${a}-${b} says why`); const id = [a, b].sort().join(); assert.ok(!seen.has(id), id); seen.add(id); }
  for (const a of keys) for (const b of keys) assert.equal(S.sectorPts(a, b).pts, S.sectorPts(b, a).pts, 'works both ways');
  assert.equal(S.sectorPts('', 'food').pts, null); assert.equal(S.sectorPts('food', 'all').pts, null);
  assert.equal(S.clean({ years: 7 }).sector, '', 'a profile saved earlier never inherits the invented industry'); assert.equal(S.clean(null).sector, D.EXAMPLE.sector);
});
test('Access anchor: Paris energy sits clearly below Paris FMCG for someone from FMCG, neither above 90', () => {
  for (const degree of ['', 'FR']) {
    const s = ind => S.access(city('par'), ind, S.clean({ citizen: 'eu', years: 5, langs: ['fr', 'en'], sector: 'food', degree })).score;
    assert.ok(s('energy') <= s('food') - 10, `${s('energy')} against ${s('food')}`); assert.ok(s('food') <= 90 && s('energy') <= 90);
  }
});
test('Competition: head offices per million people, redone from the published counts', () => {
  const r = S.rivals('par', 'food'); near(r.per, 29 / 13277552 * 1e6, 1e-9); assert.equal(r.pts, 3); assert.equal(S.rivals('par', 'energy').pts, 2);
  assert.equal(S.rivals('mco', 'food'), null); assert.equal(S.rivals('par', 'consulting'), null);
  for (const c of D.CITIES) assert.ok(c.k in D.RIVALS.pop, c.name);
});

/* ---------- health cover ---------- */
test('Health premium: a line only for Switzerland, the Netherlands and the United States; nothing is counted twice', () => {
  const foreign = S.clean({ citizen: 'eu', permits: [] });
  for (const c of D.CITIES) {
    const h = S.health(c, foreign), want = ['CH', 'NL', 'US'].includes(c.cc) ? 'line' : ['SG', 'MC'].includes(c.cc) ? 'blank' : 'inside';
    assert.equal(h.state, want, c.name);
    if (want === 'line') { assert.ok(h.v > 50 && h.h.src && h.h.date && h.h.year && GRADE.test(h.h.conf) && h.h.opened === true, c.name); assert.match(h.h.url, /^https:/); }
    else { assert.equal(h.v, null, c.name); assert.ok(h.why.length > 20, c.name); }
    // where a premium line exists, no health contribution may already be among the deductions
    if (c.pay && want === 'line') assert.ok(!S.net(c, c.pay.p50).lines.some(l => /^health/i.test(l[0])), c.name);
  }
  assert.ok(S.net(city('muc'), 80000).lines.some(l => l[0] === 'Health insurance'), 'Germany has it inside');
  assert.equal(S.health(city('sin'), S.clean({ citizen: 'sg' })).state, 'inside'); assert.equal(S.row('sin', 'all', { citizen: 'eu' }).comparable, false);
  near(D.HEALTH.US.v, 1672 / 12, 0.005); assert.deepEqual(['zrh', 'gva', 'bsl'].map(k => S.health(city(k)).v), [477, 610.6, 570.6]);
  assert.match(S.health(city('dxb'), foreign).why, /employer has to insure you/);
});
test('After rent and months to target start from the net after the health premium; the headline does not', () => {
  for (const c of D.CITIES.filter(x => x.pay)) {
    const r = S.row(c.k, 'all', { years: 5, target: 15000, cur: 'EUR', citizen: 'eu' }), off = r.health.v || 0;
    near(r.after, r.net.month - off, 1e-9, c.name); near(r.left, r.net.month - off - c.rent.v, 1e-9, c.name);
    near(r.netHome, S.conv(r.net.month, r.cur, 'EUR'), 1e-9, 'headline'); assert.equal(r.months, Math.ceil(15000 / r.leftHome - 1e-9));
  }
});

/* ---------- bonus ---------- */
test('Net with bonus: the middle of the range, only where a range exists, and never in the headline', () => {
  for (const c of D.CITIES.filter(x => x.pay)) {
    const r = S.row(c.k, 'all', { years: 5 }), b = D.COUNTRIES[c.cc].bonus;
    if (!b) { assert.equal(r.withBonus, null, c.name); continue; }
    near(r.withBonus.month, S.net(c, r.gross.v * (1 + (b.lo + b.hi) / 200)).month, 1e-6, c.name); assert.ok(r.withBonus.month > r.net.month);
  }
  assert.equal(S.row('muc', 'all', null).withBonus.share, 10);
});

/* ---------- what was opened ---------- */
test('Sources: a figure whose page was not opened says so and is graded C at best; so is any title but controller', () => {
  for (const c of D.CITIES) for (const x of [c.pay, c.rent].filter(Boolean)) {
    assert.equal(typeof x.opened, 'boolean', c.name);
    if (!x.opened) { assert.match(x.note, /^Not opened/, c.name); assert.match(x.conf, /[CD]/, c.name); }
  }
  for (const c of D.CITIES.filter(x => x.pay && x.pay.role !== 'Controller')) assert.match(c.pay.conf, /[CD]/, `${c.name}: ${c.pay.role}`);
  for (const c of D.CITIES.filter(x => x.rent && !x.rent.opened)) assert.ok(D.READ_NOTE.includes(c.name), `${c.name} is named in the note`);
  assert.ok(D.READ_NOTE.includes(`${D.CITIES.filter(c => c.rent && c.rent.opened).length} of the ${D.CITIES.filter(c => c.rent).length} rents`)); assert.equal(D.CITIES.filter(c => c.pay && c.pay.opened).length, 42); assert.ok(D.READ_NOTE.includes('all 42 pay ranges'));
  assert.equal(D.IND_SRC.opened, false); assert.deepEqual(D.IND_CONF, { US: 'D', other: 'D' });
});

/* ---------- blanks ---------- */
test('Blanks stay blank: no pay, no net, no residual, no months, for every industry', () => {
  for (const k of ['szg', 'mco']) for (const ind of ['all', ...D.INDUSTRIES.map(i => i.k)]) {
    const r = S.row(k, ind, null);
    assert.equal(r.state, 'missing', k); assert.ok(r.why.length > 20);
    for (const v of [r.gross.v, r.net, r.netHome, r.leftHome, r.months, r.diff, r.conf.net]) assert.equal(v, null, `${k} ${ind}`);
    assert.ok(r.access.score > 0, 'the access score does not need a salary');
  }
  assert.ok(S.row('szg', 'all', null).rentHome > 0, 'the Salzburg rent is sourced and still shown');
  assert.equal(S.gaps().cells.length, 20);
});
test('Blanks sort last whichever way the board is sorted, except by access score', () => {
  for (const sort of ['net', 'left', 'conf']) for (const ind of ['all', 'retail', 'aero']) {
    const rows = S.board(null, { sort, ind }); assert.equal(rows.length, 44);
    assert.deepEqual(rows.slice(-2).map(r => r.k).sort(), ['mco', 'szg'], sort);
  }
});
test('Sorting: by net, after rent, access and confidence', () => {
  const val = { net: r => r.netHome, left: r => r.leftHome, access: r => r.access.score };
  for (const k of Object.keys(val)) { const v = S.board(null, { sort: k }).map(val[k]).filter(x => x != null); assert.deepEqual(v, [...v].sort((a, b) => b - a), k); }
  const g = S.board(null, { sort: 'conf' }).map(r => r.conf.net).filter(Boolean); assert.deepEqual(g, [...g].sort(), 'best grade first');
  const c = S.board(null, { sort: 'conf' }).filter(r => r.net); for (let i = 1; i < c.length; i++) if (c[i].conf.net === c[i - 1].conf.net) assert.ok(c[i].netHome <= c[i - 1].netHome, 'inside one grade: by net pay');
});
test('Filters: by work status and by industry hub', () => {
  const free = S.board({ citizen: 'eu' }, { auth: 'free' }), permit = S.board({ citizen: 'eu' }, { auth: 'permit' });
  assert.equal(free.length + permit.length, 44); assert.ok(free.every(r => ['NL', 'DE', 'PL', 'CH', 'IT', 'FR', 'DK', 'AT', 'LU', 'IE', 'BE', 'NO', 'SE', 'ES', 'CZ'].includes(r.city.cc)));
  assert.equal(S.board({ citizen: 'other', permits: [] }, { auth: 'free' }).length, 0);
  const auto = S.board(null, { ind: 'auto', hub: true }).map(r => r.k); assert.ok(auto.includes('muc') && !auto.includes('bod'));
  assert.equal(S.board(null, { ind: 'consulting', hub: true }).length, 44, 'an unrated industry hides nothing');
});
test('A damaged profile is repaired instead of breaking the board', () => {
  const p = S.clean({ years: 'x', net: -5, cur: 'date', langs: 'en', citizen: 'moon', permits: ['XX', 'DE', 'DE'], degree: 'none', household: 7, target: null });
  assert.equal(p.cur, 'EUR'); assert.deepEqual(p.langs, []); assert.deepEqual(p.permits, ['DE']); assert.equal(p.citizen, 'other'); assert.equal(p.net, 0); assert.equal(p.target, 0);
  assert.equal(S.board(p, { sort: 'nonsense' }).length, 44);
});

/* ---------- wiring ---------- */
test('The board is cached for offline use and its screen choices stay on the device', () => {
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const f of ['js/salary-data.js', 'js/salary.js']) { assert.ok(sw.includes(`'${f}'`), `${f} in CORE`); assert.ok(html.includes(`src="${f}"`), `${f} loaded`); }
  assert.match(html, /ignore:\[[^\]]*"board"[^\]]*\]/);
});

/* ---------- Luxembourg: rent for the size the board uses ---------- */
test('Rent, Luxembourg: the mean for 70 to 89 m² (26.9 €, figure 5 of the report), said to be for the country and graded as a proxy', () => {
  const r = city('lux').rent; assert.equal(r.unit, 26.9); assert.equal(r.v, Math.round(26.9 * 80)); assert.equal(r.v, 2152);
  assert.equal(r.conf, 'C'); assert.equal(r.opened, true); assert.equal(r.date, '2026-09-30'); assert.match(r.src, /70 to 89 m² in the whole country/);
  ['mean', 'median', '25.1', 'low side', '45.4', '39.7'].forEach(x => assert.ok(r.note.includes(x), x));
  assert.ok(!/39\.1/.test(JSON.stringify(D.CITIES)), 'the old basis is gone');
  const x = S.row('lux', 'all', { net: 3000, cur: 'EUR', years: 5, target: 15000, household: 'single' }); near(x.left, 2076.3, 0.1); assert.equal(x.months, 8); assert.equal(x.conf.left, 'C');
});

/* ---------- household: one labelled effect ---------- */
const HH = { net: 3000, cur: 'EUR', years: 5, target: 15000, langs: ['en', 'de'], citizen: 'eu', permits: [], sector: 'auto' };
test('Household: it adds the second net pay to what is left, and moves nothing else on the board', () => {
  for (const c of D.CITIES) {
    const one = S.row(c.k, 'pharma', { ...HH, household: 'single' }), two = S.row(c.k, 'pharma', { ...HH, household: 'couple', net2: 2000 });
    assert.equal(one.household, null); const q = two.household, same = x => { const y = { ...x }; delete y.household; return JSON.stringify(y); };
    assert.equal(same(one), same(two), c.k + ': tax, net, rent, what is left, months, grades and points stay');
    if (one.leftHome == null) { assert.equal(q.left, null); assert.ok(q.why); continue; }
    near(q.left, one.leftHome + 2000 - (one.healthHome || 0), 1e-9, c.k); assert.equal(q.months, S.monthsTo(15000, q.left));
  }
});
test('Household: a blank second pay is not zero, and says what is missing', () => {
  for (const net2 of [undefined, null, '', ' ', 'abc', NaN, -5]) { const q = S.row('muc', 'all', { ...HH, household: 'couple', net2 }).household; assert.deepEqual([q.net2, q.left, q.months], [null, null, null], String(net2)); assert.match(q.why, /not entered/); }
  const z = S.row('muc', 'all', { ...HH, household: 'couple', net2: 0 }); near(z.household.left, z.leftHome, 1e-9); assert.equal(S.clean({ household: 'couple', net2: '1800' }).net2, 1800);
});
test('Household: two adults pay two premiums where people pay their own; children are not counted', () => {
  const a = S.row('zrh', 'all', { ...HH, household: 'couple', net2: 0 }); near(a.household.health2, a.healthHome, 1e-9); near(a.household.left, a.leftHome - a.healthHome, 1e-9);
  assert.equal(S.row('zrh', 'all', { ...HH, household: 'family', net2: 0 }).household.health2, null, 'with children and no second pay: one adult');
  assert.ok(S.row('zrh', 'all', { ...HH, household: 'family', net2: 1500 }).household.health2 > 0);
  assert.equal(S.row('muc', 'all', { ...HH, household: 'couple', net2: 900 }).household.health2, null, 'already in the contributions');
});
test('Household: an older profile and the example never take over a second pay', () => {
  assert.equal(S.clean().net2, null); assert.equal(S.clean({ example: true }).net2, null); assert.equal(S.clean({ household: 'couple' }).net2, null);
});
test('Household: the screen names the effect, keeps the tax note, and shows the field only when it does something', () => {
  assert.match(html, /<label for="slNet2">Second net pay a month<\/label>/); assert.match(html, /id="slHouse" data-sl="household" aria-describedby="slHouseHint"/);
  assert.match(appjs, /\$\('slNet2Wrap'\)\.hidden = !two/); assert.match(appjs, /Tax stays that of one single person/); assert.match(appjs, /\['net', 'net2', 'target'\]/, 'a new currency converts it too');
});
