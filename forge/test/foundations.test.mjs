/* node forge/test/foundations.test.mjs — Foundations: day quality, medians and coverage, fibre ramp, plants, comfort, supplements,
   blood tests, the Today item, and the store (round trip, old states, manual values against re-imports). All data invented. */
import assert from 'node:assert/strict';
import { addDays, today } from '../js/calc.js';
import * as F from '../js/foundations.js';
import { mergeLogs } from '../js/renpho.js';

const td = '2026-06-18'; // a Thursday
let groups = 0; const group = (name, fn) => { const r = fn(); groups++; return r; };
const eat = (kcal, x = {}) => ({ kcal, p: Math.round(kcal * 0.25 / 4), c: Math.round(kcal * 0.45 / 4), f: Math.round(kcal * 0.3 / 9), ...x });
const src = (v, s = 'health') => ({ ...v, _s: Object.fromEntries(Object.keys(v).map(k => [k, s])) });
/* vals: fibre of the days ending yesterday, newest last; null = a full day without fibre, undefined = no log at all */
const logsOf = (vals, { kcal = 2200, back = 0, ...x } = {}) => Object.fromEntries(vals.map((v, i) => [addDays(td, i - vals.length - back), v]).filter(([, v]) => v !== undefined).map(([d, v]) => [d, src(eat(kcal, { ...x, ...(v == null ? {} : { fi: v }) }))]));

group('a day of food: missing, partial, complete', () => {
  const q = (v, ref = 2400) => F.dayQuality(v && src(v), ref);
  assert.equal(F.dayQuality(null, 2400).cls, 'missing'); assert.equal(F.dayQuality(undefined).cls, 'missing');
  assert.equal(q({ w: 80, steps: 9000 }).cls, 'missing'); // a weigh-in is not a day of food
  assert.equal(q({ fi: 12 }).cls, 'missing'); assert.deepEqual(q({ fi: 12 }).why, [{ k: 'noKcal' }]); // fibre without energy
  assert.equal(q(eat(2300, { fi: 24 })).cls, 'complete');
  const low = q(eat(900, { fi: 9 })); assert.equal(low.cls, 'partial'); assert.deepEqual(low.why, [{ k: 'low', kcal: 900, min: 1200 }]);
  assert.equal(q(eat(1250), 2400).cls, 'complete'); // over half the target: small, but a day
  assert.equal(q(eat(850), null).cls, 'complete'); assert.equal(q(eat(750), null).cls, 'partial'); // no target: only the 800 kcal floor
  assert.equal(q(eat(750), 1400).why[0].min, 800); // the floor holds for a small target too
  const gone = q({ kcal: 2100, p: 120, fi: 20 }); assert.equal(gone.cls, 'partial'); assert.deepEqual(gone.why, [{ k: 'noMacros', gone: ['c', 'f'] }]);
  const quick = q({ kcal: 2200, p: 60, c: 60, f: 20 }); assert.equal(quick.cls, 'partial'); assert.equal(quick.why[0].k, 'macroGap'); assert.equal(quick.why[0].pct, 30);
  assert.equal(q({ kcal: 2600, p: 110, c: 210, f: 70 }).cls, 'complete'); // 600 kcal unexplained (drinks): still a day
  /* the person says the small day was the whole day */
  const ok = F.dayQuality({ ...src(eat(900, { fi: 9 })), ok: 1 }, 2400); assert.equal(ok.cls, 'complete'); assert.equal(ok.ok, true); assert.equal(ok.why.length, 1);
});

group('implausible values are flagged, kept, and settled by a typed value', () => {
  const day = (fi, kcal = 2600) => src(eat(kcal, { fi }));
  for (const [fi, kcal, why] of [[64, 3000, 'high'], [80, 4200, 'high'], [60.1, 4000, 'high'], [52, 2000, 'dense'], [30, 1100, 'dense']]) {
    const v = day(fi, kcal), q = F.dayQuality(v, 2400); assert.equal(q.cls, 'outlier', `${fi} g in ${kcal} kcal`); assert.equal(q.flags[0].k, 'fi'); assert.equal(q.flags[0].why, why); assert.equal(q.flags[0].v, fi); assert.equal(v.fi, fi);
  }
  for (const [fi, kcal] of [[60, 3000], [50, 2000], [42, 2600]]) assert.equal(F.dayQuality(day(fi, kcal), 2400).cls, 'complete', `${fi} g in ${kcal} kcal`);
  /* confirmed or corrected by hand: counts */
  const v = day(64, 2600); v._s.fi = 'manual'; assert.equal(F.dayQuality(v, 2400).cls, 'complete');
  /* "my whole day" does not settle a flagged nutrient */
  assert.equal(F.dayQuality({ ...day(64), ok: 1 }, 2400).cls, 'outlier');
  /* 64 g on an unfinished day is flagged, not waved through as partial */
  assert.equal(F.dayQuality(day(64, 700), 2400).cls, 'outlier');
  const kinds = (x, kcal = 2400) => F.dayQuality(src(eat(kcal, x)), 2400).flags.map(f => `${f.k}:${f.why}`);
  assert.deepEqual(kinds({ c: 200, su: 260 }), ['su:overCarbs']); assert.deepEqual(kinds({ f: 60, sf: 90 }), ['sf:overFat']);
  assert.deepEqual(kinds({ na: 21000 }), ['na:high']); assert.deepEqual(kinds({ na: 3200, k: 4100, ca: 1100, fe: 14, vc: 120, su: 80, sf: 25 }), []);
  assert.deepEqual(kinds({}, 9000), ['kcal:high']); assert.deepEqual(F.dayQuality(src(eat(7000)), null).flags, []);
});

group('medians, coverage and comparison', () => {
  /* 14 days: 11 complete, one partial, one missing, one outlier */
  const vals = [18, 17, 21, 16, 18, 19, 64, 15, 20, undefined, 18, 22, 18, 17], L = logsOf(vals);
  L[addDays(td, -4)] = src(eat(700, { fi: 3 }));
  const w = F.windowOf(L, 'fi', { td, days: 14, ref: 2400 });
  assert.equal(w.of, 14); assert.equal(w.complete, 11); assert.equal(w.n, 11); assert.equal(w.median, 18); assert.ok(!w.vals.some(x => x.v === 64 || x.v === 3));
  /* a missing day is not zero: same median with and without the gap */
  assert.equal(F.windowOf(logsOf([20, undefined, 20, undefined, 20, 20, 20]), 'fi', { td, days: 7 }).median, 20);
  /* today never counts; a complete day without fibre counts as complete, not as 0 g */
  const now = { ...logsOf([10, 10, 10, null, 10, 10, null]), [td]: src(eat(2400, { fi: 40 })) }, n = F.windowOf(now, 'fi', { td, days: 7 });
  assert.equal(n.median, 10); assert.equal(n.n, 5); assert.equal(n.complete, 7); assert.ok(n.enough);
  /* too thin: 3 of 7, 9 of 28 */
  assert.equal(F.windowOf(logsOf([10, 10, 10]), 'fi', { td, days: 7 }).enough, false); assert.equal(F.windowOf(logsOf(Array(4).fill(10)), 'fi', { td, days: 7 }).enough, true);
  assert.equal(F.windowOf(logsOf(Array(9).fill(10)), 'fi', { td, days: 28 }).enough, false); assert.equal(F.windowOf(logsOf(Array(10).fill(10)), 'fi', { td, days: 28 }).enough, true);
  const none = F.windowOf({}, 'fi', { td, days: 7 }); assert.equal(none.median, null); assert.equal(none.n, 0);
  /* a change only when both windows are covered */
  const both = F.trendOf(logsOf([12, 12, 12, 13, 12, 12, 12, 20, 20, 20, 20, 20, 20, 21]), 'fi', { td }); assert.equal(both.w7.change, 8); assert.equal(both.w28.change, null); assert.equal(both.last.v, 21); assert.equal(both.last.date, addDays(td, -1));
  assert.equal(F.trendOf(logsOf([12, undefined, undefined, 13, undefined, undefined, 12, 20, 20, 20, 20, 20, 20, 20]), 'fi', { td }).w7.change, null);
  /* medians, not means, and even counts */
  assert.equal(F.median([1, 2, 3, 100]), 2.5); assert.equal(F.median([]), null);
  assert.equal(F.daysOn(w, 20), 3); assert.equal(F.daysOn(w, null), null);
  const list = F.dayList(L, { td, days: 14, ref: 2400 }); assert.equal(list.length, 14); assert.equal(list[13].date, addDays(td, -1)); assert.deepEqual([...new Set(list.map(x => x.q.cls))].sort(), ['complete', 'missing', 'outlier', 'partial']);
});

group('fibre targets: baseline, steps, reference', () => {
  for (const [b, want] of [[8, 13], [12.4, 17], [14, 19], [14.6, 20], [15, 20], [18, 20], [19.5, 20], [20, 25], [22, 25], [28, 30], [31, 35]]) assert.equal(F.firstTarget(b), want, `from ${b}`);
  for (let b = 3; b < 20; b += 0.3) { const g = F.firstTarget(b); assert.ok(g <= 20 && g <= b + 5.5 && g > b, `${b} → ${g}`); }
  assert.equal(F.firstTarget(38), 38); assert.equal(F.firstTarget(46), 40); // already past the ramp: hold, never ask for less than a practical 40 g
  for (let x = 10, seen = []; ;) { const n = F.nextUp(x); assert.ok(n - x <= 5 && n > x); seen.push(n); x = n; if (x >= 35) { assert.deepEqual(seen, [15, 20, 25, 30, 35]); break; } }
  assert.equal(F.nextUp(25, 28), 28); // ends at the person's own reference
  assert.equal(F.fibreRef(2000), 28); assert.equal(F.fibreRef(2400), 34); assert.equal(F.fibreRef(3600), 40); assert.equal(F.fibreRef(null), null);
  assert.equal(F.rampTop(3600), 35); assert.equal(F.rampTop(1200), 20); assert.equal(F.rampTop(null), 30);
});

group('fibre ramp: 14 days, adherence and comfort decide', () => {
  const fine = (n, cf = 4, fl) => Object.fromEntries(Array.from({ length: n }, (_, i) => [addDays(td, -i), { cf, ...(fl ? { fl } : {}) }]));
  const r = F.rampDo({ on: false, paused: false, base: null, target: null, since: null, manual: null, hist: [] }, 'start', { td: addDays(td, -14), base: 14.4 });
  assert.equal(r.target, 19); assert.equal(r.base, 14.4); assert.deepEqual(r.hist, [{ d: addDays(td, -14), g: 19, why: 'start' }]);
  const on = Array(14).fill(20), st = (o = {}) => F.rampState({ ...r, ...o.r }, { L: logsOf(o.vals || on), td: o.td || td, kcal: 2600, ref: 2600, days: o.days ?? fine(10) });
  let s = st(); assert.equal(s.stage, 'up'); assert.equal(s.next, 24);
  const up = F.rampDo(r, 'up', { td, st: s }); assert.equal(up.target, 24); assert.equal(up.since, td); assert.equal(up.hist.length, 2);
  /* straight after a step: 14 more days, whatever the numbers say; the second tap does nothing */
  const s2 = F.rampState(up, { L: logsOf(Array(14).fill(40)), td, kcal: 2600, ref: 2600, days: fine(10) }); assert.equal(s2.stage, 'wait'); assert.equal(s2.left, 14);
  assert.equal(F.rampDo(up, 'up', { td, st: s2 }).target, 24);
  assert.equal(st({ r: { since: addDays(td, -13) } }).stage, 'wait'); assert.equal(st({ r: { since: addDays(td, -13) } }).left, 1);
  /* every step up is at most 5 g */
  for (const target of [13, 17, 19, 20, 25, 30]) { const x = st({ r: { target }, vals: Array(14).fill(target) }); assert.equal(x.stage, 'up'); assert.ok(x.next - target <= 5); }
  /* held: too few complete days, target not met, no check-in, poor comfort, frequent symptoms */
  assert.deepEqual([st({ vals: Array(6).fill(20) }).why, st({ vals: Array(14).fill(15) }).why, st({ days: {} }).why], ['coverage', 'adherence', 'ask']);
  assert.equal(st({ days: Object.fromEntries([8, 9, 10].map(i => [addDays(td, -i), { cf: 2 }])) }).why, 'comfort');
  assert.equal(st({ days: fine(6, 4, ['bloat']) }).why, 'comfort'); assert.equal(st({ days: fine(6, 4, ['fine']) }).stage, 'up');
  /* poor in the last 7 days: a step back is offered, even inside the 14 days; never under the starting point */
  s = st({ days: fine(3, 2), r: { target: 25, since: addDays(td, -4) } }); assert.equal(s.stage, 'back'); assert.equal(s.next, 20);
  const back = F.rampDo({ ...r, target: 25, since: addDays(td, -4) }, 'back', { td, st: s }); assert.equal(back.target, 20); assert.equal(back.since, td); assert.equal(back.hist.at(-1).why, 'back');
  assert.equal(st({ days: fine(3, 1), r: { target: 16, since: addDays(td, -4) } }).next, 14);
  assert.equal(st({ days: fine(3, 1), r: { target: 14, since: addDays(td, -20) } }).why, 'comfort');
  /* check-ins from before the last change do not speak for the new target */
  assert.equal(st({ days: Object.fromEntries([16, 17, 18].map(i => [addDays(td, -i), { cf: 1 }])) }).why, 'ask');
  /* the top: no further step */
  assert.equal(st({ r: { target: 35 }, vals: Array(14).fill(36) }).stage, 'top');
  assert.equal(F.rampState({ ...r, target: 30 }, { L: {}, td, kcal: null, days: {} }).stage, 'top'); // no calorie figure: ends at 30 g
  /* pause, resume, own target, back to the ramp, stop */
  const p = F.rampDo(r, 'pause', { td }); assert.equal(F.rampState(p, { L: logsOf(on), td, kcal: 2600, days: fine(9) }).stage, 'paused'); assert.equal(F.rampDo(p, 'up', { td, st: { stage: 'paused' } }).target, 19);
  assert.equal(F.rampState(F.rampDo(p, 'resume', { td }), { L: logsOf(on), td, kcal: 2600, ref: 2600, days: fine(9) }).stage, 'up');
  const m = F.rampDo(r, 'manual', { td, value: 42 }); s = F.rampState(m, { L: {}, td, days: fine(3, 1) }); assert.equal(s.stage, 'manual'); assert.equal(s.target, 42); assert.equal(m.hist.at(-1).g, 42);
  const again = F.rampDo(m, 'manual', { td, value: null }); assert.equal(again.manual, null); assert.equal(again.target, 19); assert.equal(again.since, td); assert.equal(again.hist.at(-1).g, 19);
  assert.equal(F.rampDo(r, 'manual', { td, value: 500 }).manual, 80);
  const off = F.rampDo(r, 'stop', { td }); assert.equal(F.rampState(off, { L: {}, td }).stage, 'off'); assert.equal(F.targetAt(off.hist, td), null); assert.equal(F.targetAt(off.hist, addDays(td, -1)), 19);
  assert.equal(r.target, 19); assert.equal(r.hist.length, 1); // the input is never changed
  assert.equal(F.targetAt(up.hist, addDays(td, -20)), null); assert.equal(F.targetAt(up.hist, addDays(td, -1)), 19); assert.equal(F.targetAt(up.hist, td), 24);
  assert.equal(F.rampState(null, { L: {}, td }).stage, 'off');
});

group('comfort beside fibre: an association, only with enough of both', () => {
  const L = logsOf([20, 20, 21, 20, 20, 19, 20, 30, 30, 31, 30, 30, 29, 30], { kcal: 2600 });
  const days = Object.fromEntries([...[1, 2, 3, 5].map(i => [addDays(td, -i), { cf: 2 }]), ...[8, 9, 10, 12].map(i => [addDays(td, -i), { cf: 4 }])]);
  const m = F.moveTogether(L, days, { td, ref: 2600 }); assert.equal(m.f0, 20); assert.equal(m.f1, 30); assert.equal(m.c0, 4); assert.equal(m.c1, 2); assert.equal(m.from, addDays(td, -7));
  assert.equal(F.moveTogether(L, { [addDays(td, -1)]: { cf: 1 } }, { td }), null); assert.equal(F.moveTogether(logsOf(Array(14).fill(20)), days, { td }), null);
  const c = F.comfortOf({ [td]: { cf: 5, fl: ['fine'] }, [addDays(td, -2)]: { fl: ['bloat', 'slow'] }, [addDays(td, -3)]: { veg: 2 } }, { td, n: 7 }); assert.equal(c.n, 1); assert.equal(c.marked, 2); assert.equal(c.symptomDays, 1); assert.equal(c.flags.bloat, 1);
});

group('plants: one each, whatever the spelling', () => {
  for (const [a, b] of [['tomato', 'Tomatoes'], ['Tomate', 'tomates'], ['berry', 'berries'], ['haricots verts', 'Haricot vert'], ['Épinard', 'epinards'], ['chou-fleur', 'chou fleur'], ['bœuf', 'boeuf']]) assert.equal(F.plantKey(a), F.plantKey(b), `${a} = ${b}`);
  for (const [a, b] of [['tomato', 'potato'], ['pea', 'pear'], ['lentil', 'lemon'], ['chickpea', 'pea']]) assert.notEqual(F.plantKey(a), F.plantKey(b));
  assert.deepEqual(F.addPlants(['Tomato'], 'tomatoes, Lentils ;  lentil\nkale, ,'), ['Tomato', 'Lentils', 'kale']);
  assert.equal(F.plantKey(' ,; '), ''); assert.deepEqual(F.addPlants(null, ''), []);
  /* a Monday-based week; the same plant on two days counts once; no entry = unknown, 0 entered = 0 */
  const mon = '2026-06-15', days = { [mon]: { pl: ['tomato', 'oats'], veg: 2 }, '2026-06-16': { pl: ['Tomatoes', 'kale'], veg: 0 }, '2026-06-17': { cf: 4 }, '2026-06-14': { pl: ['rice'], veg: 9 } };
  const w = F.plantWeek(days, mon); assert.equal(w.n, 3); assert.equal(w.veg, 2); assert.equal(w.vegDays, 2); assert.equal(w.plantDays, 2);
  const weeks = F.plantWeeks(days, td); assert.equal(weeks.length, 8); assert.equal(weeks[7].n, 3); assert.equal(weeks[6].n, 1); assert.equal(weeks[0].n, null); assert.equal(weeks[0].veg, null);
  assert.deepEqual(F.plantIdeas({ ...days, '2026-06-10': { pl: ['rice', 'leek'] } }, td), ['rice', 'leek']);
});

group('supplements: taken, skipped, not scheduled, unknown', () => {
  assert.equal(F.weekday('2026-06-15'), 1); assert.equal(F.weekday('2026-06-21'), 7);
  const s = { id: 'a', name: 'Example A', days: [1, 2, 3, 4, 5, 6, 7], start: addDays(td, -30), state: 'active' }, D = i => addDays(td, -i);
  const taken = { [D(1)]: { a: 1 }, [D(2)]: { a: 1 }, [D(3)]: { a: 0 }, [D(5)]: { a: 1 } };
  const w = F.adherence(s, taken, { td, days: 7 }); // D0 open, D4 and D6 not recorded
  assert.deepEqual([w.taken, w.skipped, w.unknown, w.off, w.known, w.due], [3, 1, 2, 0, 4, 6]); assert.equal(w.pct, 0.75);
  assert.equal(F.adherence(s, {}, { td }).pct, null); // nothing recorded: no percentage, not 0 %
  assert.equal(F.adherence(s, { [td]: { a: 1 } }, { td }).taken, 1);
  const wk = { ...s, id: 'b', days: [1, 3, 5] }; // Monday, Wednesday, Friday
  assert.equal(F.supStatus(wk, '2026-06-16', {}), 'off'); assert.equal(F.supStatus(wk, '2026-06-17', {}), 'unknown'); assert.equal(F.supStatus(wk, '2026-06-16', { '2026-06-16': { b: 1 } }), 'taken');
  const b = F.adherence(wk, { '2026-06-17': { b: 1 } }, { td, days: 7 }); assert.deepEqual([b.taken, b.unknown, b.off], [1, 2, 4]);
  const all = F.adherence([s, wk], { ...taken, '2026-06-17': { a: 1, b: 0 } }, { td, days: 7 }); assert.deepEqual([all.taken, all.skipped], [3, 2]);
  assert.equal(F.supStatus({ ...s, start: D(3) }, D(4), {}), 'off');
  /* pause, resume, stop: earlier days keep their meaning */
  let x = F.supState(s, 'paused', D(10)); assert.equal(F.supStatus(x, D(11), {}), 'unknown'); assert.equal(F.supStatus(x, D(2), {}), 'off');
  x = F.supState(x, 'active', D(5)); assert.equal(F.supStatus(x, D(6), {}), 'off'); assert.equal(F.supStatus(x, D(5), {}), 'unknown');
  x = F.supState(x, 'stopped', D(2), ' ran out '); assert.equal(x.stopWhy, 'ran out'); assert.equal(F.supStatus(x, D(1), {}), 'off'); assert.equal(F.supStatus(x, D(3), {}), 'unknown');
  x = F.supState(x, 'active', td); assert.equal(F.supStatus(x, D(1), {}), 'off'); assert.equal(F.supStatus(x, td, {}), 'unknown'); assert.equal(x.stopWhy, undefined); assert.equal(s.off, undefined);
  assert.deepEqual(F.supsOn({ a: s, b: wk }, {}, '2026-06-16').map(y => y.s.id), ['a']);
});

group('blood tests: last and next, per name', () => {
  const B = { 1: { id: '1', date: '2025-12-01', name: 'Example panel', next: '2026-06-01' }, 2: { id: '2', date: '2026-06-02', name: 'example Panel', next: '2026-12-02' }, 3: { id: '3', date: '2026-01-10', name: 'Other', next: '2026-06-20' }, 4: { id: '4', date: '2026-09-01', name: 'Planned' } };
  const P = F.bloodPlan(B, td); assert.deepEqual(P.map(x => [x.name, x.last, x.due]), [['Other', '2026-01-10', '2026-06-20'], ['Planned', null, '2026-09-01'], ['example Panel', '2026-06-02', '2026-12-02']]); assert.equal(P[0].inDays, 2);
  assert.deepEqual(F.bloodPlan({}, td), []); assert.deepEqual(F.bloodPlan(undefined, td), []);
});

group('Today: one item at most, in order, and quiet in calm mode', () => {
  const s = { a: { id: 'a', name: 'A', days: [], state: 'active' } }, base = { td, L: {}, ref: 2400, ramp: { stage: 'off' }, sups: {}, taken: {}, blood: {}, snooze: {} };
  assert.equal(F.todayItem(base), null);
  const due = { b: { id: 'b', date: '2026-01-01', name: 'P', next: addDays(td, 5) } }, up = { stage: 'up', target: 20, next: 25 };
  assert.equal(F.todayItem({ ...base, sups: s, blood: due, ramp: up }).k, 'blood'); assert.equal(F.todayItem({ ...base, sups: s, blood: due, ramp: up, snooze: { blood: addDays(td, 7) } }).k, 'ramp');
  assert.equal(F.todayItem({ ...base, blood: due, snooze: { blood: td } }).k, 'blood'); // the week is over
  assert.equal(F.todayItem({ ...base, sups: s, ramp: up, snooze: { ramp: addDays(td, 2) } }).k, 'sups'); assert.equal(F.todayItem({ ...base, sups: s, taken: { [td]: { a: 0 } } }), null);
  assert.equal(F.todayItem({ ...base, blood: { b: { ...due.b, next: addDays(td, 30) } } }), null);
  const wait = { stage: 'wait', target: 20 }; assert.equal(F.todayItem({ ...base, ramp: wait }).k, 'cover'); assert.equal(F.todayItem({ ...base, ramp: wait, noFood: true }), null); assert.equal(F.todayItem({ ...base, ramp: wait, L: logsOf(Array(7).fill(20)) }), null);
});

/* ---------- the store: needs a browser's localStorage and window ---------- */
const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
globalThis.window = { dispatchEvent() { } }; globalThis.CustomEvent ??= class { constructor(t) { this.type = t; } };
if (!globalThis.navigator) globalThis.navigator = { language: 'en-GB' };
const St = await import('../js/store.js');
const key = St.KEY;

group('a state saved before Foundations loads unchanged, with empty collections', () => {
  const old = { v: 2, profile: { lang: 'fr', units: 'metric', name: '', sex: 'f', dob: '1990-01-01', cm: 170, variant: 'classic', onboarded: true }, logs: { '2026-06-01': { w: 64.2, kcal: 2100, p: 120, m: ['w'] } }, prs: [{ id: 'x', event: 'bench', weight: 50, reps: 3, date: '2026-05-01' }], tapes: [], scans: [], photos: [], meta: { created: '2026-01-01', seen: 'old' } };
  mem[key] = JSON.stringify(old); St.load();
  assert.deepEqual(St.S.logs, old.logs); assert.deepEqual(St.S.prs, old.prs); assert.equal(St.S.profile.cm, 170);
  assert.deepEqual(St.S.fnd, { ramp: { on: false, paused: false, base: null, target: null, since: null, manual: null, hist: [] }, days: {}, sups: {}, taken: {}, blood: {}, snooze: {} });
  /* and every calculation runs on it */
  assert.equal(F.rampState(St.S.fnd.ramp, { L: St.S.logs, td }).stage, 'off'); assert.equal(F.plantWeek(St.S.fnd.days, '2026-06-15').n, null);
  /* a state with only part of the collections */
  mem[key] = JSON.stringify({ ...old, fnd: { days: { '2026-06-02': { cf: 4 } } } }); St.load(); assert.equal(St.S.fnd.days['2026-06-02'].cf, 4); assert.deepEqual(St.S.fnd.sups, {}); assert.equal(St.S.fnd.ramp.on, false);
});

group('a typed value beats later imports; clearing it lets the import back in; a re-import replaces', () => {
  St.reset(); const d = '2026-06-10', L = () => mergeLogs(St.S.logs, null, 'logs')[d];
  St.logDay(d, eat(2300, { fi: 72, na: 3100 }), 'health'); assert.equal(F.dayQuality(L(), 2400).cls, 'outlier'); assert.equal(St.S.logs[d].fi, 72);
  St.logDay(d, { fi: 70 }, 'health'); assert.equal(L().fi, 70); assert.equal(L()._s.fi, 'health'); // same day, same field: replaced, not added
  St.logDay(d, { fi: 22 }); St.logDay(d, { fi: 72, na: 2900 }, 'health'); assert.equal(L().fi, 22); assert.equal(L()._s.fi, 'manual'); assert.equal(L().na, 2900); assert.equal(F.dayQuality(L(), 2400).cls, 'complete');
  St.logDay(d, { fi: '' }); assert.equal(L().fi, undefined); St.logDay(d, { fi: 71 }, 'health'); assert.equal(L().fi, 71); assert.equal(L()._s.fi, 'health');
  /* confirming = typing the same number: it then counts and is kept */
  St.logDay(d, { fi: 71 }); St.logDay(d, { fi: 12 }, 'health'); assert.equal(L().fi, 71); assert.equal(F.dayQuality(L(), 2400).cls, 'complete');
  /* an import that lacks a nutrient neither clears it nor writes 0 */
  St.logDay(d, { kcal: 2310 }, 'health'); assert.equal(L().na, 2900); assert.equal(L().k, undefined);
  /* "my whole day" */
  const s = '2026-06-11'; St.logDay(s, eat(700, { fi: 6 }), 'health'); const q = () => F.dayQuality(mergeLogs(St.S.logs, null, 'logs')[s], 2400).cls; assert.equal(q(), 'partial'); St.confirmDay(s); assert.equal(q(), 'complete'); St.confirmDay(s, false); assert.equal(q(), 'partial');
  St.confirmDay('2020-01-01'); assert.equal(St.S.logs['2020-01-01'], undefined);
});

/* filled by hand, one of everything */
function fill() {
  St.reset(); St.logDay('2026-06-12', eat(2200, { fi: 21, su: 60, sf: 20, na: 2500, k: 3000, ca: 900, fe: 11, vc: 80 }), 'health'); St.confirmDay('2026-06-12');
  St.checkDay('2026-06-12', { cf: 4, fl: ['fine'], veg: 3, pl: ['oats', 'kale'], cn: 'note', vn: 'soup' });
  St.upsertFnd('sups', { id: 's1', name: 'Example A', dose: '5', unit: 'g', why: 'own reason', time: 'any', days: [1, 2, 3, 4, 5, 6, 7], start: '2026-06-01', review: null, test: 'b1', state: 'active', off: [] });
  St.markSup('2026-06-12', 's1', 1); St.markSup('2026-06-13', 's1', 0);
  St.upsertFnd('blood', { id: 'b1', date: '2026-05-01', name: 'Example panel', next: '2026-11-01', note: '', vals: [{ n: 'Marker X', v: '1,20', u: 'mg/dL', ref: '0,7 – 1,3' }] });
  St.S.fnd.ramp = F.rampDo(St.S.fnd.ramp, 'start', { td: '2026-06-12', base: 14.2 }); St.save(true);
}
await group('backup: everything comes back; a partial file only adds', async () => {
  fill(); const before = JSON.parse(JSON.stringify(St.S)), file = await (await St.exportBackup(false)).text();
  St.reset(); assert.deepEqual(St.S.fnd.days, {}); assert.equal(await St.importBackup(file), 'replace');
  assert.deepEqual(St.S.fnd, before.fnd); assert.deepEqual(St.S.logs, before.logs); assert.deepEqual(JSON.parse(mem[key]).fnd, before.fnd);
  assert.deepEqual(St.S.fnd.blood.b1.vals, [{ n: 'Marker X', v: '1,20', u: 'mg/dL', ref: '0,7 – 1,3' }]); // exactly as typed
  /* partial file */
  const part = { forgeMerge: 1, fnd: { sups: { s1: { id: 's1', name: 'Changed' }, s2: { id: 's2', name: 'Example B' } }, blood: { b2: { id: 'b2', date: '2026-04-01', name: 'Other' } }, days: { '2026-06-12': { cf: 1, x: 1 }, '2026-06-20': { veg: 2 }, bad: { cf: 3 } }, taken: { '2026-06-13': { s1: 1, s2: 1 } }, ramp: { on: true, target: 30, since: '2026-01-01' } } };
  assert.equal(await St.importBackup(JSON.stringify(part)), 'merge'); const f = St.S.fnd;
  assert.equal(f.sups.s1.name, 'Example A'); assert.equal(f.sups.s2.name, 'Example B'); assert.ok(f.blood.b1 && f.blood.b2); assert.equal(f.days['2026-06-12'].cf, 4); assert.equal(f.days['2026-06-20'].veg, 2); assert.equal(f.days.bad, undefined);
  assert.deepEqual(f.taken['2026-06-13'], { s1: 0, s2: 1 }); assert.equal(f.ramp.target, before.fnd.ramp.target);
  /* an older partial file without Foundations, and an old full backup */
  assert.equal(await St.importBackup(JSON.stringify({ forgeMerge: 1, scans: [] })), 'merge'); assert.ok(St.S.fnd.sups.s1);
  const oldFull = JSON.parse(file); delete oldFull.state.fnd; await St.importBackup(JSON.stringify(oldFull)); assert.deepEqual(St.S.fnd.sups, {}); assert.equal(St.S.fnd.ramp.on, false);
});
group('removing and clearing leave nothing behind', () => {
  fill(); St.removeFnd('sups', 's1'); assert.deepEqual(St.S.fnd.sups, {}); assert.deepEqual(St.S.fnd.taken, {});
  St.checkDay('2026-06-12', { cf: null, fl: [], veg: null, pl: [], cn: '', vn: '' }); assert.deepEqual(St.S.fnd.days, {});
  St.checkDay('2026-06-12', { veg: 0 }); assert.equal(St.S.fnd.days['2026-06-12'].veg, 0); // 0 portions typed is an answer
  St.markSup('2026-06-12', 'z', 1); St.markSup('2026-06-12', 'z', null); assert.deepEqual(St.S.fnd.taken, {});
});
assert.ok(today());
console.log(`${groups} test groups passed`);
