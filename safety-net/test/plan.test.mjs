/* The plan engine (js/plan.js): the decision about one city, goals with dates, and the timing inside a month.
   Every profile and amount here is invented. Run with: node --test safety-net/test/*.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const P = require('../js/plan.js'), SL = require('../js/salary.js'), ST = require('../js/storm.js');
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), html = read('index.html'), appjs = read('js/app.js');
const N = (() => {
  const s = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).filter(x => /NETSCORE/.test(x));
  const ctx = {}; ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(s[0], ctx); vm.runInContext(s[1], ctx); return ctx.NETSCORE;
})();
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} got ${a}, expected ${b} ± ${tol}`);
const ME = { grossAnnual: 55000, netMonthly: 3000, essential: 2000, otherIncome: 0, savings: 8000, monthlySaving: 500, age: 35, years: 10, children: 0, deTaxClass: '1', dkMemberYears: 1, seMemberMonths: 12, beCategory: 'isole', taxOverride: null, netBenefitOverride: null };
const SAL = { net: 3000, cur: 'EUR', years: 5, target: 15000, langs: ['en', 'de'], citizen: 'eu', permits: [], sector: 'auto', household: 'single' };
const INP = { cost: 6000, net: 3000, rent: 950, cur: 'EUR' };
const go = (city, o = {}) => P.decide(SL, N, { city, ind: 'all', salary: SAL, inputs: INP, score: { code: 'DE', profile: ME, profiles: { DE: ME }, asm: N.DEFAULT_ASSUMPTIONS, ...o.score }, ...Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'score')) });
const freeze = o => { if (o && typeof o === 'object') { Object.freeze(o); Object.values(o).forEach(freeze); } return o; };

/* ---------- one city ---------- */
test('Decision: pay, premium, rent, rest and points are the ones of the board, for every city and industry', () => {
  for (const c of SL.DATA.CITIES) for (const ind of ['all', 'pharma', 'retail']) { const d = go(c.k, { ind }), r = SL.row(c.k, ind, SAL); assert.deepEqual(JSON.stringify(d.row), JSON.stringify(r), c.k); if (r.leftHome != null) near(d.move.gain, r.leftHome - 2050, 1e-9, c.k); }
});
test('Decision: the fund target is the level Good of the Score, for the pay and the rent of that city', () => {
  const d = go('muc'), F = d.fund, r = d.row, ess = 2000 - 950 + r.city.rent.v;
  assert.equal(F.basis, 'swapped'); near(F.ess, ess, 1e-9);
  const q = N.compute('DE', { ...ME, grossAnnual: r.gross.v, netMonthly: r.net.month, essential: ess, severance: 0 }, N.DEFAULT_ASSUMPTIONS);
  assert.deepEqual([...F.T], [...q.T]); assert.equal(F.target, q.T[1]); assert.equal(F.months, Math.ceil(q.T[1] / r.left)); assert.equal(F.monthsSpare, Math.ceil(q.T[1] / (r.net.month - ess)));
  assert.ok(F.monthsSpare >= F.months, 'after food and the rest it takes longer');
});
test('Decision: every country with benefit rules gets a target in its own currency; the others get a reason and no number', () => {
  let yes = 0, no = 0;
  for (const c of SL.DATA.CITIES) {
    const d = go(c.k), F = d.fund, app = SL.DATA.COUNTRIES[c.cc].app;
    if (!app) { no++; assert.equal(F.state, 'none', c.k); assert.match(F.why, /not one of them/); ['target', 'T', 'benefit', 'months', 'monthsSpare', 'ess'].forEach(k => assert.equal(F[k], undefined, c.k + ' ' + k)); }
    else if (!c.pay) { assert.equal(F.state, 'blank'); assert.match(F.why, /needs a pay figure/); }
    else { yes++; assert.equal(F.state, 'ok', c.k); assert.equal(d.cur, N.DATA.C[app].cur); assert.ok(F.target > 0 && F.T.length === 5, c.k); assert.match(F.conf, /^[ABCD]$/); }
  }
  assert.ok(yes >= 20 && no >= 10, yes + ' / ' + no);
  ['dxb', 'hkg', 'sin', 'nyc'].forEach(k => { const d = go(k); assert.equal(d.fund.state, 'none', k); assert.ok(['months', 'never'].includes(d.move.state), 'the payback needs no benefit rules'); });
});
test('Payback: moving cost ÷ what the move adds a month, rounded up to whole months', () => {
  const d = go('muc'), g = d.row.leftHome - (3000 - 950); near(d.move.gain, g, 1e-9); assert.equal(d.move.state, 'months'); assert.equal(d.move.months, Math.ceil(6000 / g));
  assert.equal(go('muc', { inputs: { ...INP, cost: g } }).move.months, 1); assert.equal(go('muc', { inputs: { ...INP, cost: g + 1 } }).move.months, 2);
  const z = go('muc', { inputs: { ...INP, cost: 0 } }).move; assert.deepEqual([z.state, z.months], ['now', 0]);
});
test('Payback: a move that leaves less never pays back, whatever it costs, and even before the cost is typed', () => {
  const m = go('par').move; assert.ok(m.gain < 0); assert.deepEqual([m.state, m.months], ['never', null]);
  assert.equal(go('par', { inputs: { ...INP, cost: null } }).move.state, 'never'); assert.equal(go('par', { inputs: { ...INP, cost: 0 } }).move.state, 'never');
  const same = go('muc', { inputs: { ...INP, net: go('muc').row.leftHome + 950 } }).move; near(same.gain, 0, 1e-6); assert.equal(same.state, 'never');
});
test('Payback: blank inputs stay blank and are named; a city without pay or rent says so', () => {
  const say = i => { const m = go('muc', { inputs: { cur: 'EUR', cost: null, net: null, rent: null, ...i } }).move; assert.deepEqual([m.state, m.months], ['blank', null]); return m.why; };
  assert.equal(say({}), 'Enter the one-off moving cost, your net pay now and your rent now.'); assert.equal(say({ cost: 1, net: 1 }), 'Enter your rent now.'); assert.equal(say({ net: 3000, rent: 900 }), 'Enter the one-off moving cost.');
  assert.match(say({ cost: 5, net: 'abc', rent: -4 }), /net pay now and your rent now/, 'text and a negative amount are blanks, not zeros');
  assert.match(go('szg').move.why, /no pay figure for Salzburg/); assert.equal(go('szg').move.gain, null);
});
test('Decision: essentials are typed, from the own profile there, swapped, or only converted, and always say which', () => {
  assert.equal(go('muc', { inputs: { ...INP, ess: 1800 } }).fund.ess, 1800); assert.equal(go('muc', { inputs: { ...INP, ess: 1800 } }).fund.basis, 'typed');
  const own = go('vie', { score: { profiles: { DE: ME, AT: { ...ME, essential: 1777, severance: 4000 } } } }).fund; assert.deepEqual([own.basis, own.ess, own.severance], ['own', 1777, 4000]);
  assert.notEqual(go('vie', { score: { profiles: { DE: ME, AT: { ...ME, essential: 1777, converted: 'DE' } } } }).fund.basis, 'own', 'a profile that was only converted is not the person’s own');
  const c = go('muc', { inputs: { ...INP, rent: null } }).fund; assert.deepEqual([c.basis, c.ess], ['converted', 2000]);
  const low = go('muc', { inputs: { ...INP, rent: 2500 } }).fund; assert.ok(low.notes.includes('no-rent')); near(low.ess, 2000 + go('muc').row.city.rent.v, 1e-9);
  const z = go('zrh'); assert.ok(z.fund.notes.includes('health-added')); near(z.fund.ess, SL.conv(2000 - 950, 'EUR', 'CHF') + z.row.city.rent.v + z.row.health.v, 1e-6);
});
test('Decision: the grade is never better than the weakest figure behind it', () => {
  for (const k of ['muc', 'zrh', 'waw', 'lux', 'dub']) { const d = go(k), i = g => 'ABCD'.indexOf(g); assert.ok(i(d.move.conf) >= i(d.row.conf.net) && i(d.move.conf) >= i(d.row.conf.rent), k); assert.ok(i(d.fund.conf) >= i(d.row.conf.net) && i(d.fund.conf) >= i(d.row.conf.rent), k); }
});
test('Decision: it changes nothing it is given, so a look at a city never touches a profile', () => {
  const me = freeze(JSON.parse(JSON.stringify(ME))), sal = freeze(JSON.parse(JSON.stringify(SAL))), inputs = freeze({ ...INP });
  for (const c of SL.DATA.CITIES) P.decide(SL, N, { city: c.k, ind: 'chem', salary: sal, inputs, score: { code: 'DE', profile: me, profiles: freeze({ DE: me }), asm: N.DEFAULT_ASSUMPTIONS } });
});
test('Decision inputs: the example is invented and only for the example; amounts follow the currency', () => {
  const e = P.moveInputs(SL, {}, SL.DATA.EXAMPLE); assert.deepEqual([e.cost, e.net, e.rent, e.example], [6000, 3000, 950, true]);
  const r = P.moveInputs(SL, {}, { ...SAL, net: 4100 }); assert.deepEqual([r.cost, r.net, r.rent, r.example], [null, 4100, null, false], 'a real profile gets no invented rent or cost');
  const f = P.moveInputs(SL, { cost: 1000, rent: null, cur: 'EUR' }, { ...SAL, cur: 'CHF' }); assert.equal(f.cost, Math.round(SL.conv(1000, 'EUR', 'CHF'))); assert.equal(f.rent, null);
  [null, 'x', [], 5, { cost: {}, cur: 'date' }].forEach(x => assert.doesNotThrow(() => go('muc', { inputs: x })));
});
test('Decision on screen: one button from each row, a draft that is not synced, and a plan written only by its own button', () => {
  assert.match(appjs, /data-sldecide="' \+ r\.k/); assert.match(html, /ignore:\[[^\]]*"board"/); assert.ok(!/ignore:\[[^\]]*"(plan|goals|cashflow)"/.test(html), 'plan, goals and timing are synced');
  assert.equal(appjs.match(/S\.plan = \{/g).length, 1); assert.match(appjs, /d\.planset != null\) \{[^\n]*S\.plan = \{/); assert.match(appjs, /Not a chance of being hired/);
  ['sdCost', 'sdNet', 'sdRent', 'sdEss'].forEach(id => assert.match(html, new RegExp('<label for="' + id + '">')));
});

/* ---------- goals ---------- */
const at = s => new Date(s + 'T12:00:00'), NOW = at('2026-12-31'), one = (g, now) => P.goal({ name: 'x', amount: 1200, saved: 0, monthly: 0, date: '2027-12-31', ...g }, now || NOW);
const G = (items, o = {}) => ({ cur: 'EUR', fund: null, items, ...o });
test('Goals: whole months to a date, at least one while it lies ahead', () => {
  const n = (d, now) => P.payments(d, at(now));
  assert.equal(n('2027-12-31', '2026-12-31'), 12); assert.equal(n('2027-01-15', '2026-12-31'), 1); assert.equal(n('2027-02-28', '2027-01-31'), 1, 'the end of February is a full month after the end of January');
  assert.equal(n('2028-02-29', '2027-02-28'), 12); assert.equal(n('2027-03-14', '2027-01-15'), 1); assert.equal(n('2027-03-15', '2027-01-15'), 2);
  assert.equal(n('2027-06', '2027-01-31'), 5, 'a month without a day means its end'); assert.equal(n('2026-12-31', '2026-12-31'), 0); assert.equal(n('2020-01-01', '2026-12-31'), 0);
  ['', null, '2027-02-30', '2027-13-01', 'soon'].forEach(x => assert.equal(P.payments(x, NOW), null, String(x)));
});
test('Goals: the amount needed a month, on track or short, and when it would be ready', () => {
  const a = one({ monthly: 100 }); assert.deepEqual([a.need, a.status, a.gap, a.missing], [100, 'ok', 0, 0]);
  const b = one({ monthly: 60 }); assert.deepEqual([b.need, b.status, b.gap, b.missing, b.lands], [100, 'short', 40, 480, '2028-08-31']);
  assert.equal(one({ saved: 600, monthly: 50 }).status, 'ok'); assert.equal(one({ saved: 1200 }).status, 'done'); assert.equal(one({ saved: 1500 }).status, 'done');
  assert.equal(one({ monthly: 99.99 }).status, 'short'); assert.equal(one({ amount: 1000, monthly: 83.34 }).status, 'ok');
  assert.equal(one({ date: '2026-12-31' }).status, 'past'); assert.equal(one({ date: '' }).status, 'nodate'); assert.equal(one({ date: '' }).need, null); assert.equal(one({ amount: null }).status, 'blank'); assert.equal(one({ amount: 0 }).status, 'blank'); assert.equal(one({}).lands, null);
});
test('Goals: money promised twice is found, and the goals it does not reach are named', () => {
  const items = { a: { name: 'Trip', amount: 1200, saved: 0, monthly: 200, date: '2027-06-30' }, b: { name: 'Car', amount: 9000, saved: 0, monthly: 300, date: '2029-06-30' } };
  const x = P.ladder(G(items), { capacity: 500, fund: 125 }, NOW); assert.equal(x.month.total, 625); assert.equal(x.month.over, 125); assert.equal(x.month.state, 'over');
  assert.deepEqual(x.goals.map(g => [g.name, g.covered]), [['Trip', 200], ['Car', 175]], 'the nearest date first'); assert.deepEqual(x.month.unreached.map(g => g.name), ['Car']);
  assert.equal(P.ladder(G(items), { capacity: 625, fund: 125 }, NOW).month.state, 'ok'); assert.equal(P.ladder(G(items, { fund: 0 }), { capacity: 500, fund: 125 }, NOW).month.state, 'ok', 'a typed safety-net share wins');
  const none = P.ladder(G(items), { capacity: null }, NOW); assert.equal(none.month.state, 'unknown'); assert.equal(none.goals[0].covered, null);
  const deep = P.ladder(G(items), { capacity: 100, fund: 125 }, NOW); assert.deepEqual(deep.goals.map(g => g.covered), [0, 0], 'never negative');
});
test('Goals: one that is paid for frees its payment; one without an amount or past its date still holds it', () => {
  const m = o => P.ladder(G({ a: { name: 'A', amount: 100, saved: 0, monthly: 50, date: '2027-12-31', ...o } }), { capacity: 500 }, NOW).month.total;
  assert.equal(m({}), 50); assert.equal(m({ saved: 100 }), 0); assert.equal(m({ amount: null }), 50); assert.equal(m({ date: '2026-01-01' }), 50);
});
test('Goals: the same savings cannot stand behind two goals', () => {
  const two = (s1, s2) => G({ a: { name: 'A', amount: 9000, saved: s1, monthly: 0, date: '' }, b: { name: 'B', amount: 9000, saved: s2, monthly: 0, date: '' } }), s = (g, c) => P.ladder(g, { capacity: 1, cash: 8000, wealth: 20000, ...c }, NOW).saved;
  const a = s(two(3000, 1000)); assert.deepEqual([a.state, a.total, a.free], ['shared', 4000, 4000], 'fits, but the safety net counts it as well');
  const b = s(two(6000, 6000)); assert.deepEqual([b.state, b.over, b.free], ['assets', 4000, 0]); const c = s(two(9000, 12000)); assert.equal(c.state, 'over'); assert.equal(c.total - c.wealth, 1000);
  assert.equal(s(two(0, 0)).state, 'none'); assert.equal(s(two(5000, 3000)).state, 'shared', 'exactly all of it still fits');
  assert.equal(s(two(5000, 2000), { others: { n: 1, monthly: 0, saved: 2000 } }).state, 'assets', 'goals of the Strategy card count too');
});
test('Goals: the Strategy card, debts and the safety net share the same monthly saving', () => {
  const x = P.ladder(G({}), { capacity: 500, fund: 100, debt: 300, others: { n: 2, monthly: 150, saved: 0 } }, NOW); assert.equal(x.month.total, 550); assert.equal(x.month.over, 50);
  const st = N.strategy(N.compute('DE', { ...ME, goals: [{ id: 'z', kind: 'trip', name: 'T', amount: 2400, saved: 0, date: '2027-12' }] }, N.DEFAULT_ASSUMPTIONS), { ...ME, goals: [{ id: 'z', kind: 'trip', name: 'T', amount: 2400, saved: 0, date: '2027-12' }] }, { now: NOW });
  assert.ok(st.split.net + st.split.goals <= 500 + 1e-9, 'what the page takes from the Strategy card never exceeds the saving by itself');
});
test('Goals: the example is invented, dated from today, and shows a conflict', () => {
  const e = P.exampleGoals(at('2030-05-31')); assert.equal(e.ex, 1); Object.values(e.items).forEach(g => assert.ok(g.date > '2030-05-31', g.date));
  const l = P.ladder(P.exampleGoals(NOW), { capacity: 500, fund: 125, cash: 8000, wealth: 30000 }, NOW); assert.equal(l.month.state, 'over'); assert.ok(l.goals.some(g => g.status === 'ok') && l.goals.some(g => g.status === 'short'));
});
test('Goals and timing: damaged or missing data loads as blanks and never throws', () => {
  for (const x of [undefined, null, 5, 'x', [], { items: null }, { items: [1, 2] }, { items: { a: null, b: 3, c: { name: 7, amount: 'x', saved: -3, monthly: NaN, date: '2027-02-31' } } }]) { const l = P.ladder(x, {}, NOW); assert.equal(l.month.state, 'unknown'); l.goals.forEach(g => assert.equal(g.status, 'blank')); }
  for (const x of [undefined, null, 5, [], { bills: 3 }, { bills: { a: null, b: { day: 99, amount: 'x' } }, start: 'x' }]) assert.equal(P.month(x, 30).lowest, null);
  assert.equal(P.month({ start: 10, bills: { a: null, b: { day: 99, amount: 5 } } }, 30).lowest.v, 10);
});
test('An older save without the new keys loads, and the new pages never write to a profile', () => {
  const load = appjs.match(/function load\(\) \{[\s\S]*?\n  \}/)[0]; assert.ok(!/goals|cashflow|plan/.test(load.replace(/UIDEF/g, '')), 'nothing is demanded of the save'); assert.match(appjs, /sub: \{ plan: 'goals', world: 'compare', guide: 'rules' \}/); assert.match(load, /Object\.assign\(u\.sub, o\.sub \|\| \{\}\)/, 'and the new page gets its default');
  const part = appjs.slice(appjs.indexOf('// ---------- goals with dates ----------'), appjs.indexOf('// ---------- navigation ----------')); assert.ok(part.length > 5000);
  assert.ok(!/setReserves|\.savings\s*=[^=]|\.levels\b|S\.profiles\[[^\]]+\]\s*=|monthlySaving\s*=[^=]/.test(part), 'savings, levels and profiles are only read');
});

/* ---------- timing inside a month ---------- */
const F = o => ({ cur: 'EUR', start: 1000, salaryDay: 27, salary: 2000, rentDay: 1, rent: 800, bills: {}, ...o });
test('Timing: the lowest balance, its day and the end of the month, worked by hand', () => {
  const m = P.month(F({ bills: { a: { name: 'Power', day: 5, amount: 90 }, b: { name: 'Insurance', day: 15, amount: 160 } } }), 30);
  assert.deepEqual([m.lowest.day, m.lowest.v, m.end, m.change, m.need], [15, -50, 1950, 950, 1050]); assert.deepEqual(m.negative.map(x => x.day), [15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27]);
  assert.equal(P.month(F({ start: 1050, bills: { a: { day: 5, amount: 90 }, b: { day: 15, amount: 160 } } }), 30).negative.length, 0, 'the amount it asks for on day 1 is enough'); assert.equal(m.rows.length, 30);
});
test('Timing: on the same day rent and bills go out before the salary comes in, and the page says so', () => {
  const m = P.month(F({ start: 500, salaryDay: 1 }), 30); assert.deepEqual([m.rows[0].low, m.rows[0].close], [-300, 1700]); assert.deepEqual(m.negative, [{ day: 1, v: -300, back: true }]); assert.equal(m.lowest.v, -300);
  assert.match(html, /Same day: rent and bills go out before the salary comes in\./); assert.match(appjs, /Rent and bills go out before the salary of the same day/);
});
test('Timing: February and other short months move days 29 to 31 to the last day', () => {
  const f = F({ salaryDay: 31, bills: { gym: { name: 'Gym', day: 31, amount: 35 }, x: { name: 'X', day: 29, amount: 10 } } });
  for (const [n, moved] of [[28, 3], [29, 2], [30, 2], [31, 0]]) { const m = P.month(f, n); assert.equal(m.rows.length, n); assert.equal(m.moved.length, moved, n + ' days'); assert.equal(m.end, 1000 - 800 - 45 + 2000, 'nothing is lost or paid twice'); assert.equal(m.rows[n - 1].events.length, n < 30 ? 3 : 2); }
  const feb = P.month(f, 28); assert.deepEqual([feb.lowest.day, feb.lowest.v], [28, 155]); assert.deepEqual(P.lengths(f).map(m => m.days), [28, 29, 30, 31]);
});
test('Timing: a short month can be the one that goes below zero', () => {
  const f = F({ start: 850, salaryDay: 28, bills: { a: { name: 'Loan', day: 30, amount: 60 } } }); assert.deepEqual(P.lengths(f).map(m => m.negative.length), [1, 0, 0, 0]); assert.deepEqual(P.month(f, 28).negative, [{ day: 28, v: -10, back: true }]);
});
test('Timing: starting overdrawn, no payments, and lines that cannot be used', () => {
  const o = P.month(F({ start: -100 }), 30); assert.equal(o.negative[0].day, 1); assert.equal(P.month(F({ start: -100, salary: null, rent: null }), 28).lowest.before, true); assert.equal(P.month(F({ start: -100, salary: null, rent: null }), 28).negative.length, 28);
  const e = P.month({ start: 300 }, 31); assert.deepEqual([e.lowest.v, e.lowest.before, e.end, e.events.length], [300, true, 300, 0]);
  const s = P.month(F({ bills: { a: { name: 'A', day: 32, amount: 5 }, b: { name: 'B', day: 1.5, amount: 5 }, c: { name: 'C', day: 3, amount: null }, d: { name: 'D', day: 4, amount: -9 }, e: { name: '', day: null, amount: null }, f: { name: 'F', day: 6, amount: 0 } } }), 30);
  assert.deepEqual(s.skipped.map(x => [x.name, x.why]), [['A', 'no day between 1 and 31'], ['B', 'no day between 1 and 31'], ['C', 'no amount'], ['D', 'no amount']]); assert.equal(s.events.length, 2);
});
test('Timing: it reaches neither the score, nor the levels, nor the fortress', () => {
  const run = extra => { const p = { ...ME, reserves: { current: 2500, instant: 5500, equity: 18000, stocks: 4000 } }, r = N.compute('DE', p, N.DEFAULT_ASSUMPTIONS); extra(); const a = ST.analyse(N, 'DE', p, N.DEFAULT_ASSUMPTIONS, 'recession'); return JSON.stringify([r.T, r.score, a.fortress.target, p]); };
  assert.equal(run(() => {}), run(() => { P.lengths(P.exampleFlow()); P.ladder(P.exampleGoals(NOW), { capacity: 500, cash: 8000 }, NOW); }));
  const src = read('js/plan.js'); assert.ok(!/localStorage|document\.|S\.profiles/.test(src), 'a pure engine'); assert.ok(!/S\.(cashflow|goals|plan)\b/.test(html + read('js/storm.js')), 'the Score and Storm engines do not know these keys');
});
test('Timing and goals on screen: every field has a label, and the pages are reachable by tab and address', () => {
  const page = html.slice(html.indexOf('id="p-plan"'), html.indexOf('id="p-guide"')); [...page.matchAll(/<input[^>]*id="([^"]+)"/g)].forEach(m => assert.ok(page.includes('<label for="' + m[1] + '">'), m[1]));
  assert.match(html, /id="tab-plan" aria-controls="p-plan"/); assert.match(appjs, /TABS = \['score', 'storm', 'fortress', 'plan', 'world', 'guide'\]/); assert.match(appjs, /goals: 'plan', cashflow: 'plan'/);
  assert.ok(Object.values(P.exampleFlow().bills).every(b => b.amount > 0)); assert.ok(P.month(P.exampleFlow(), 30).negative.length > 0, 'the example shows what the page is for');
});
