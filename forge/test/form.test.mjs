/* Run with: node forge/test/form.test.mjs — movement families, reference populations, current form, record
   confidence, measurement noise, the new events, the quarterly battery, robustness screens and lean-mass ratios. */
import assert from 'node:assert/strict';
import * as C from '../js/calc.js';
import * as B from '../js/battery.js';
import { EVENTS, BATTERY, BATTERY_DAYS, ROBUST, FORM_DAYS, RETEST_DAYS } from '../js/data.js';
import { signals } from '../js/coach.js';

let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };
const man = { sex: 'm', kg: 82, age: 31 }, TD = '2026-12-16';
const ago = d => C.addDays(TD, -d);
let k = 0; const pr = (event, x, d = 10) => ({ id: 'p' + (++k), event, date: ago(d), ...x });

t('every event carries a domain, a family (ranked events) and a test–retest noise', () => {
  for (const [id, e] of Object.entries(EVENTS)) {
    assert.ok(e.domain, id);
    assert.ok(e.te > 0 && e.te < 0.2, id + ' te');
    if (e.domain !== 'robust') assert.ok(e.fam, id + ' fam');
    if (!['track', 'robust'].includes(e.kind)) assert.ok(['gen', 'trained', 'athletes'].includes(e.pop), id + ' pop');
  }
  /* bench and overhead press share a family, squat and deadlift share another, rowing distances share one */
  assert.equal(EVENTS.bench.fam, EVENTS.ohp.fam); assert.equal(EVENTS.squat.fam, EVENTS.deadlift.fam);
  assert.equal(EVENTS.row100.fam, EVENTS.row500.fam); assert.equal(EVENTS.sprint60.fam, EVENTS.sprint200.fam);
  /* acceleration and max velocity are different qualities */
  assert.notEqual(EVENTS.sprint10.fam, EVENTS.fly10.fam);
});

t('one event per movement family: three rowing variants count once', () => {
  const rows = [pr('row100', { time: 15.5 }), pr('row250', { time: 41 }), pr('row500', { time: 88 })];
  const A = C.arena(rows, man, null, TD);
  assert.equal(A.lt.trained.fams.power, 1);
  assert.equal(Object.keys(A.best).filter(id => A.best[id].counted).length, 1, 'only the best rowing result counts');
  const top = Object.values(A.best).reduce((a, b) => a.score > b.score ? a : b);
  assert.equal(A.dom.power, top.score, 'the domain is the best variant, not an average of three');
  /* a different family (bike) adds a second, independent measure */
  const A2 = C.arena([...rows, pr('bike1000', { time: 70 })], man, null, TD);
  assert.equal(A2.lt.trained.fams.power, 2);
});

t('strength: bench + overhead press count as one pressing family', () => {
  const xs = [pr('bench', { weight: 120, reps: 1 }), pr('ohp', { weight: 80, reps: 1 }), pr('squat', { weight: 160, reps: 1 })];
  const A = C.arena(xs, man, null, TD);
  assert.equal(A.lt.trained.fams.strength, 2);
  const press = ['bench', 'ohp'].filter(id => A.best[id].counted);
  assert.equal(press.length, 1, 'only one press counts');
  assert.ok(A.best.squat.counted);
});

t('population lens: trained and general scores, and the conversion between them', () => {
  /* trained-population event: the general-population score is higher (everyone, not just lifters) */
  const L = C.lensScores('bench', 0.5, 'm');
  assert.equal(L.trained, 50); assert.ok(L.gen > 80, String(L.gen));
  /* general-population event: the trained score is lower */
  const J = C.lensScores('vjump', 0.9, 'm');
  assert.equal(J.gen, 90); assert.ok(J.trained < 90, String(J.trained));
  /* genToTrained inverts popPct */
  const q = EVENTS.vjump.qt.m, p = C.genToTrained(0.9, q);
  assert.ok(Math.abs(C.popPct(p, q) - 0.9) < 1e-4);
  /* every counted event names its population per domain */
  const A = C.arena([pr('vjump', { cm: 55, method: 'mat' }), pr('sprint100', { time: 12.0, timing: 'electronic' })], man, null, TD);
  assert.deepEqual(A.pops.explosive, ['gen']); assert.deepEqual(A.pops.speed, ['athletes']);
  assert.ok(A.lt.gen.dom.speed > A.lt.trained.dom.speed, 'a club-athlete grid reads higher against all adults');
});

t('current form: the last 180 days, lifetime best kept apart, re-test flags', () => {
  assert.equal(FORM_DAYS, 180); assert.equal(RETEST_DAYS.speed, 183); assert.equal(RETEST_DAYS.strength, 365);
  const xs = [pr('sprint100', { time: 11.6, timing: 'electronic' }, 400), pr('sprint100', { time: 12.2, timing: 'electronic' }, 30), pr('squat', { weight: 170, reps: 1 }, 250)];
  const A = C.arena(xs, man, null, TD);
  assert.equal(A.best.sprint100.pr.time, 11.6, 'lifetime best is the old run');
  assert.equal(A.form.sprint100.pr.time, 12.2, 'form is the recent run');
  assert.ok(A.fm.trained.dom.speed < A.lt.trained.dom.speed);
  assert.equal(A.status.sprint100, 'form');
  assert.equal(A.status.squat, 'history', '250 days: outside form, re-test not due for strength');
  assert.equal(A.fm.trained.dom.strength, undefined, 'no strength form without a recent lift');
  const A2 = C.arena([pr('sprint60', { time: 7.4, timing: 'electronic' }, 200)], man, null, TD);
  assert.equal(A2.status.sprint60, 'due', 'speed is due after six months');
  /* the coach turns due events into one signal */
  const s = signals({ status: A2.status, best: A2.best, battery: { never: true, due: true } }).map(x => x.k);
  assert.ok(s.includes('retestDue') && s.includes('batteryDue'), JSON.stringify(s));
  assert.ok(!signals({ status: A.status, best: A.best }).some(x => x.k === 'retestDue'), 'nothing due, no signal');
});

t('confidence: recorded weaknesses lower the weight, unrecorded conditions stay neutral', () => {
  assert.equal(C.prConf(pr('sprint100', { time: 12 })).c, 1);
  const clean = C.prConf(pr('sprint100', { time: 12, timing: 'electronic', att: 3, rested: true, surface: 'track', wind: 1.2 }));
  assert.equal(clean.c, 1); assert.equal(clean.level, 'high'); assert.ok(clean.recorded);
  const hand = C.prConf(pr('sprint100', { time: 12, timing: 'hand', att: 1 }));
  assert.ok(Math.abs(hand.c - 0.75 * 0.85) < 1e-9); assert.equal(hand.level, 'low');
  assert.ok(C.prConf(pr('sprint100', { time: 12, wind: 3.1, surface: 'track' })).f.some(f => f.k === 'wind'));
  assert.ok(C.prConf(pr('vjump', { cm: 50, method: 'reach' })).c < C.prConf(pr('vjump', { cm: 50, method: 'mat' })).c);
  assert.ok(C.prConf(pr('squat', { weight: 140, reps: 8 })).c < C.prConf(pr('squat', { weight: 160, reps: 1 })).c);
  assert.ok(C.prConf(pr('vo2', { method: 'watch', value: 55 })).c <= 0.6);
  /* a low-confidence record pulls its domain less than a clean one at the same score */
  const s = (x) => C.arena([pr('bench', { weight: 140, reps: 1 }), pr('squat', { weight: 140, reps: 1, ...x })], man, null, TD).dom.strength;
  assert.ok(Math.abs(s({ reps: 1 }) - s({})) < 1e-9);
  const benchHigher = C.arena([pr('bench', { weight: 140, reps: 1 })], man, null, TD).dom.strength > C.arena([pr('squat', { weight: 140, reps: 1 })], man, null, TD).dom.strength;
  const shaky = C.arena([pr('bench', { weight: 140, reps: 1 }), pr('squat', { weight: 120, reps: 4, rir: 2 })], man, null, TD).dom.strength;
  const firm = C.arena([pr('bench', { weight: 140, reps: 1 }), pr('squat', { weight: C.e1rm(120, 6).value, reps: 1 })], man, null, TD).dom.strength;
  assert.ok(benchHigher ? shaky > firm : shaky < firm, 'the weaker shaky squat drags strength down less');
});

t('noise and the smallest worthwhile change: 0.01 s is not a PR', () => {
  const a = pr('sprint100', { time: 12.00, timing: 'electronic' }, 60), b = pr('sprint100', { time: 11.99, timing: 'electronic' }, 5);
  assert.equal(C.changeOf('sprint100', a, b, man).verdict, 'noise');
  const c = pr('sprint100', { time: 11.70, timing: 'electronic' }, 5);
  assert.equal(C.changeOf('sprint100', a, c, man).verdict, 'real');
  assert.equal(C.changeOf('sprint100', c, a, man).verdict, 'drop');
  assert.equal(C.changeOf('sprint100', a, { ...a, id: 'z' }, man).verdict, 'same');
  /* hand timing widens the band: the same 0.30 s gain is no longer a real one */
  const h = pr('sprint100', { time: 11.70, timing: 'hand' }, 5);
  assert.ok(C.changeOf('sprint100', a, h, man).bar > C.changeOf('sprint100', a, c, man).bar);
  assert.ok(C.noiseOf(h, 11.7) > 0.08);
  /* SWC = 0.2 × the reference spread, positive for ranked events, none for tracked ones */
  assert.ok(C.swcOf('vjump', man) > 0.5 && C.swcOf('vjump', man) < 3, String(C.swcOf('vjump', man)));
  assert.equal(C.swcOf('sprint10', man), null);
  /* lower is better for times, including tracked times */
  assert.ok(C.lowerBetter('sprint10') && C.lowerBetter('cod505') && C.lowerBetter('row2k') && !C.lowerBetter('vjump') && !C.lowerBetter('yoyo'));
  const g = C.changeOf('sprint10', pr('sprint10', { time: 1.90 }), pr('sprint10', { time: 1.80 }), man);
  assert.equal(g.verdict, 'real'); assert.ok(Math.abs(g.d - 0.1) < 1e-9);
});

t('flying 10 m and 2 km row: conversions and plausibility', () => {
  assert.ok(Math.abs(C.fly60(1.0) - (C.CURVE.react + C.CURVE.tau + 6)) < 1e-9);
  assert.ok(Math.abs(C.flyTime(C.fly60(0.97)) - 0.97) < 1e-9);
  assert.equal(C.paul2k(90), 400); // 1:30 per 500 m → 6:40 for 2 km
  const f = C.evaluatePR(pr('fly10', { time: 0.98, timing: 'electronic' }), man);
  assert.ok(f.rankable && f.level && f.ms > 10 && f.ms < 10.3, JSON.stringify({ l: f.level, ms: f.ms }));
  assert.equal(C.prValue(pr('fly10', { time: 0.98, timing: 'hand' })).rankable, false, 'hand-timed flying 10 m is not rankable');
  const r = C.evaluatePR(pr('row2k', { time: 409 }), man);
  assert.ok(r.rankable && r.p > 0.5 && r.p < 0.99, String(r.p));
  assert.equal(C.plausible(pr('fly10', { time: 0.6 }), 'm'), false);
  assert.equal(C.plausible(pr('row2k', { time: 300 }), 'm'), false);
  assert.equal(C.plausible(pr('row2k', { time: 409 }), 'm'), true);
  assert.equal(EVENTS.fly10.w, 0.5); assert.equal(EVENTS.row2k.w, 0.5);
});

t('tracked events: values, lower-is-better bests, plausibility, never scored', () => {
  assert.equal(C.trackValue(pr('cod505', { l: 2.45, r: 2.38 })), 2.38);
  assert.ok(Math.abs(C.trackValue(pr('rsi', { cm: 30, gct: 200 })) - 1.5) < 1e-9);
  assert.ok(C.trackValue(pr('trapbar', { weight: 200, reps: 3 })) > 200);
  const tb = C.trackBest([pr('sprint10', { time: 1.86 }, 90), pr('sprint10', { time: 1.82 }, 5), pr('sprint10', { time: 1.90 }, 200)], 'sprint10');
  assert.equal(tb.value, 1.82); assert.equal(tb.prev, 1.86);
  /* RSI compares at the same drop height only */
  const rb = C.trackBest([pr('rsi', { rsi: 2.4, drop: 40 }, 90), pr('rsi', { rsi: 1.9, drop: 30 }, 5)], 'rsi');
  assert.equal(rb.value, 1.9);
  for (const [id, x, ok] of [['sprint10', { time: 1.2 }, false], ['sprint10', { time: 1.8 }, true], ['cod505', { l: 2.3, r: 2.4 }, true], ['imtp', { n: 12000 }, false], ['yoyo', { meters: 2040 }, true], ['rsi', { rsi: 6 }, false]])
    assert.equal(C.plausible(pr(id, x), 'm'), ok, id);
  const A = C.arena([pr('sprint10', { time: 1.8 }), pr('yoyo', { meters: 2000 }), pr('nordic', { l: 340, r: 300 })], man, null, TD);
  assert.equal(Object.keys(A.best).length, 0); assert.equal(A.peak, null);
});

t('robustness screens: side-to-side flags', () => {
  const s = (event, x) => C.robustSides({ event, ...x }, ROBUST);
  assert.equal(s('hop', { l: 205, r: 188 }).flag, false); // LSI 91.7 %
  assert.equal(s('hop', { l: 205, r: 180 }).flag, true);  // 87.8 %
  assert.equal(s('nordic', { l: 345, r: 290 }).flag, true, '16 % gap');
  assert.equal(s('nordic', { l: 250, r: 245 }).low, true, 'under 256 N');
  assert.equal(s('nordic', { l: 340, r: 320 }).flag, false);
  assert.equal(s('ankle', { l: 12.5, r: 11 }).flag, false); assert.equal(s('ankle', { l: 12.5, r: 10.5 }).flag, true);
  assert.equal(s('hip', { irl: 38, irr: 31, erl: 45, err: 47 }).flag, false);
  assert.equal(s('hip', { irl: 42, irr: 30, erl: 45, err: 47 }).flag, true);
  assert.equal(C.robustValue({ event: 'hop', l: 200, r: 180 }), 90);
  const L = B.robustLatest([pr('nordic', { l: 300, r: 300 }, 100), pr('nordic', { l: 345, r: 290 }, 10)]);
  assert.equal(L.nordic.n, 2); assert.equal(L.nordic.sides.flag, true); assert.equal(L.nordic.prevSides.flag, false);
});

t('quarterly battery: grouping, due date, comparison against noise', () => {
  assert.equal(BATTERY_DAYS, 91); assert.ok(BATTERY.includes('sprint10') && BATTERY.includes('row2k') && BATTERY.includes('cod505'));
  assert.deepEqual(B.batteryDue([], TD), { never: true, due: true });
  const cond = { surface: 'indoor', timing: 'electronic', att: 3, rested: true };
  const mk = (bat, d, v) => [pr('vjump', { cm: v.j, method: 'mat', bat, cond, ...cond }, d), pr('sprint10', { time: v.s, bat, cond, ...cond }, d), pr('trapbar', { weight: v.t, reps: 1, bat, cond, ...cond }, d)];
  const prs = [...mk('qa', 98, { j: 58, s: 1.86, t: 200 }), ...mk('qb', 6, { j: 58.5, s: 1.77, t: 215 })];
  const L = B.batteries(prs);
  assert.equal(L.length, 2); assert.equal(L[0].id, 'qb'); assert.equal(Object.keys(L[0].prs).length, 3);
  const due = B.batteryDue(prs, TD);
  assert.equal(due.due, false); assert.equal(due.left, BATTERY_DAYS - 6);
  assert.equal(B.batteryDue(prs, C.addDays(TD, 90)).due, true);
  const cmp = B.batteryCompare(prs, man);
  const v = Object.fromEntries(cmp.rows.map(r => [r.id, r.ch.verdict]));
  assert.equal(v.vjump, 'noise'); assert.equal(v.sprint10, 'real'); assert.equal(v.trapbar, 'real');
  assert.ok(cmp.rows.every(r => r.fromBattery));
  assert.equal(cmp.real, 2); assert.equal(cmp.n, BATTERY.length - 1, 'trap bar or IMTP: one slot');
  assert.deepEqual(B.batteryTrend(prs, 'vjump').map(x => x.v), [58, 58.5]);
  /* the coach asks for a battery only once there is something to test against, and only when one is due */
  assert.ok(!signals({ battery: { never: true, due: true }, best: {} }).some(x => x.k === 'batteryDue'));
  const AB = C.arena([pr('squat', { weight: 160, reps: 1 })], man, null, TD).best;
  assert.ok(!signals({ battery: due, best: AB }).some(x => x.k === 'batteryDue'), 'not due yet');
  assert.ok(signals({ battery: B.batteryDue(prs, C.addDays(TD, 90)), best: AB }).some(x => x.k === 'batteryDue'), 'due after a quarter');
});

t('lean mass: per kg of lean mass from the latest DEXA, apart from the scores', () => {
  const scans = [{ method: 'dxa', date: ago(200), lean: 65 }, { method: 'dxa', date: ago(24), lean: 67.1 }, { method: 'bia', date: ago(1), lean: 70 }];
  const L = B.dexaLean(scans, TD);
  assert.equal(L.lean, 67.1); assert.equal(L.ago, 24); assert.equal(L.estimated, false);
  assert.ok(Math.abs(B.dexaLean([{ method: 'dxa', date: ago(5), weight: 80, bf: 15, bmc: 3 }], TD).lean - 65) < 1e-9);
  const prs = [pr('vjump', { cm: 61, method: 'mat', bw: 82 }), pr('squat', { weight: 168, reps: 1, bw: 82 })];
  const rows = B.perLean(prs, man, L), sq = rows.find(r => r.id === 'squat'), j = rows.find(r => r.id === 'vjump');
  assert.ok(Math.abs(sq.v - 168 / 67.1) < 1e-9 && Math.abs(sq.vBw - 168 / 82) < 1e-9);
  assert.ok(j.v > j.vBw && j.unit === 'W/kg');
  assert.deepEqual(B.perLean(prs, man, null), []);
  /* the arena scores do not move with lean mass */
  assert.deepEqual(C.arena(prs, man, null, TD).dom, C.arena(prs, man, 0.9, TD).dom);
});

console.log(`\n${n} groups passed`);
