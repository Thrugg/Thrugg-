/* Run with: node forge/test/form.test.mjs — movement families, reference populations, current form, record
   confidence, measurement noise, the new events, the quarterly battery, robustness screens and lean-mass ratios. */
import assert from 'node:assert/strict';
import * as C from '../js/calc.js';
import * as B from '../js/battery.js';
import * as AB from '../js/airbike.js';
import { scanParts } from '../js/renpho.js';
import { EVENTS, DOMAINS, BATTERY, BATTERY_SLOTS, BATTERY_OPTIONAL, BATTERY_DAYS, BATTERY_OPEN, ROBUST, FORM_DAYS } from '../js/data.js';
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
    if (!['track', 'robust', 'personal'].includes(e.kind)) assert.ok(['gen', 'trained', 'athletes'].includes(e.pop), id + ' pop');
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
  assert.equal(A.lt.gen.dom.speed, undefined, 'no data on all adults for sprints: left out, not guessed'); assert.equal(A.lt.gen.of, 5);
});

t('current form: the last 180 days, lifetime best kept apart, re-test flags', () => {
  assert.equal(FORM_DAYS, 180);
  const xs = [pr('sprint100', { time: 11.6, timing: 'electronic' }, 400), pr('sprint100', { time: 12.2, timing: 'electronic' }, 30), pr('squat', { weight: 170, reps: 1 }, 250)];
  const A = C.arena(xs, man, null, TD);
  assert.equal(A.best.sprint100.pr.time, 11.6, 'lifetime best is the old run');
  assert.equal(A.form.sprint100.pr.time, 12.2, 'form is the recent run');
  assert.ok(A.fm.trained.dom.speed < A.lt.trained.dom.speed);
  assert.equal(A.status.sprint100, 'form');
  assert.equal(A.status.squat, 'due', 'nothing newer in the family after 180 days');
  assert.equal(A.fm.trained.dom.strength, A.lt.trained.dom.strength, 'the last known level is carried');
  assert.deepEqual(A.fm.trained.stale.strength, { ids: ['squat'], ago: 250, all: true }); assert.equal(A.fm.trained.stale.speed, undefined);
  assert.equal(C.arena([...xs, pr('deadlift', { weight: 190, reps: 1 }, 20)], man, null, TD).status.squat, 'history', 'a recent deadlift covers the squat family');
  const A2 = C.arena([pr('sprint60', { time: 7.4, timing: 'electronic' }, 200)], man, null, TD);
  assert.equal(A2.status.sprint60, 'due', 'speed is due after six months');
  /* the coach turns due events into one signal */
  const s = signals({ status: A2.status, best: A2.best, battery: { never: true, due: true } }).map(x => x.k);
  assert.ok(s.includes('retestDue') && s.includes('batteryDue'), JSON.stringify(s));
  assert.ok(!signals({ status: { bench: 'form', squat: 'history' }, best: A.best }).some(x => x.k === 'retestDue'), 'nothing due, no signal');
});

t('confidence: weaknesses and unrecorded conditions widen the range, never move a score', () => {
  const bare = C.prConf(pr('sprint100', { time: 12 }));
  assert.ok(bare.c < 1 && bare.f.some(f => f.k === 'unrec'), 'nothing recorded is not perfect');
  const clean = C.prConf(pr('sprint100', { time: 12, timing: 'electronic', att: 3, rested: true, surface: 'track', wind: 1.2 }));
  assert.equal(clean.c, 1); assert.equal(clean.level, 'high'); assert.ok(clean.recorded);
  const hand = C.prConf(pr('sprint100', { time: 12, timing: 'hand', att: 1 }));
  assert.ok(Math.abs(hand.c - 0.75 * 0.85) < 1e-9); assert.equal(hand.level, 'low');
  assert.ok(C.prConf(pr('sprint100', { time: 12, wind: 3.1, surface: 'track' })).f.some(f => f.k === 'wind'));
  assert.ok(C.prConf(pr('vjump', { cm: 50, method: 'reach' })).c < C.prConf(pr('vjump', { cm: 50, method: 'mat' })).c);
  assert.ok(C.prConf(pr('squat', { weight: 140, reps: 8 })).c < C.prConf(pr('squat', { weight: 160, reps: 1 })).c);
  assert.ok(C.prConf(pr('vo2', { method: 'watch', value: 55 })).c <= 0.6);
  /* tagging a weak squat as shaky must not lift strength: it only widens the range */
  const A = x => C.arena([pr('bench', { weight: 140, reps: 1, att: 3, rested: true }), pr('squat', { weight: 120, reps: 1, ...x })], man, null, TD).fm.trained;
  const firm = A({ att: 3, rested: true }), shaky = A({ att: 1, rested: false });
  assert.equal(shaky.dom.strength, firm.dom.strength);
  assert.ok(shaky.range.strength[0] < firm.range.strength[0] && shaky.range.strength[1] > firm.range.strength[1]);
});

t('noise and the smallest worthwhile change: 0.01 s is not a PR', () => {
  const a = pr('sprint100', { time: 12.00, timing: 'electronic' }, 60), b = pr('sprint100', { time: 11.99, timing: 'electronic' }, 5);
  assert.equal(C.changeOf('sprint100', a, b, man).verdict, 'noise');
  const c = pr('sprint100', { time: 11.55, timing: 'electronic' }, 5);
  assert.equal(C.changeOf('sprint100', a, c, man).verdict, 'real');
  assert.equal(C.changeOf('sprint100', c, a, man).verdict, 'drop');
  assert.equal(C.changeOf('sprint100', a, { ...a, id: 'z' }, man).verdict, 'same');
  /* hand timing widens the band */
  const h = pr('sprint100', { time: 11.55, timing: 'hand' }, 5);
  assert.ok(C.changeOf('sprint100', a, h, man).bar > C.changeOf('sprint100', a, c, man).bar);
  assert.ok(C.noiseOf(h, 11.7) > 0.08);
  /* SWC = 0.2 × the reference spread, positive for ranked events, none for tracked ones */
  assert.ok(C.swcOf('vjump', man) > 0.5 && C.swcOf('vjump', man) < 3, String(C.swcOf('vjump', man)));
  assert.equal(C.swcOf('sprint10', man), null);
  /* lower is better for times, including tracked times */
  assert.ok(C.lowerBetter('sprint10') && C.lowerBetter('cod505') && C.lowerBetter('row2k') && !C.lowerBetter('vjump') && !C.lowerBetter('yoyo'));
  const g = C.changeOf('sprint10', pr('sprint10', { time: 1.90 }), pr('sprint10', { time: 1.70 }), man);
  assert.equal(g.verdict, 'real'); assert.ok(Math.abs(g.d - 0.2) < 1e-9);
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
  const prs = [...mk('qa', 98, { j: 58, s: 1.86, t: 200 }), ...mk('qb', 6, { j: 58.5, s: 1.70, t: 240 })];
  const L = B.batteries(prs);
  assert.equal(L.length, 2); assert.equal(L[0].id, 'qb'); assert.equal(Object.keys(L[0].prs).length, 3);
  const due = B.batteryDue(prs, TD);
  assert.equal(due.due, false); assert.equal(due.left, BATTERY_DAYS - 6);
  assert.equal(B.batteryDue(prs, C.addDays(TD, 90)).due, true);
  const cmp = B.batteryCompare(prs, man);
  const v = Object.fromEntries(cmp.rows.map(r => [r.id, r.ch.verdict]));
  assert.equal(v.vjump, 'noise'); assert.equal(v.sprint10, 'real'); assert.equal(v.trapbar, 'real');
  assert.ok(cmp.rows.every(r => r.fromBattery));
  assert.equal(cmp.real, 2); assert.equal(cmp.n, BATTERY_SLOTS.length);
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

/* ---------- the audit of 21 December 2026: one test per finding ---------- */
const full = d => [pr('squat', { weight: 160, reps: 1 }, d.s ?? 20), pr('bench', { weight: 115, reps: 1 }, 20), pr('sprint60', { time: 7.6, timing: 'electronic' }, 20), pr('row500', { time: 90 }, 20),
  pr('vjump', { cm: 55, method: 'mat' }, 20), pr('pullups', { reps: 14 }, 20), pr('pushups', { reps: 40 }, 20), pr('run5k', { time: 1700 }, d.r ?? 20)];
t('ageing never raises a score: a weak run passing 180 days keeps counting', () => {
  const at = r => C.arena(full({ r }), man, null, TD).fm.trained;
  const a = at(179), b = at(181), c = at(900);
  assert.equal(b.balance, a.balance); assert.equal(c.balance, a.balance); assert.equal(b.nDom, 6);
  assert.equal(a.stale.aerobic, undefined); assert.equal(b.stale.aerobic.ago, 181);
  /* inside a domain too: a weak squat growing old must not lift strength */
  for (const d of [179, 181, 400]) assert.equal(C.arena(full({ s: d }), man, null, TD).dom.strength, C.arena(full({}), man, null, TD).dom.strength);
  /* several results of one event: only the day the newest one was set matters, not today */
  const xs = [pr('run5k', { time: 1300 }, 170), pr('run5k', { time: 1500 }, 60)], dom = t => C.arena(xs, man, null, t).fm.trained.dom.aerobic;
  assert.equal(dom(TD), dom(C.addDays(TD, 15))); assert.equal(dom(TD), dom(C.addDays(TD, 200)));
});
t('form is the usual level: middle of the last three test days, best try of each day', () => {
  const j = (cm, d) => pr('vjump', { cm, method: 'mat' }, d);
  const A = C.arena([j(62, 90), j(54, 60), j(55, 30), j(52, 10), j(56, 10)], man, null, TD);
  assert.equal(A.now.vjump.r.value, 55); assert.equal(A.now.vjump.n, 3); assert.equal(A.best.vjump.r.value, 62);
  assert.equal(C.arena([j(50, 40), j(56, 10)], man, null, TD).now.vjump.r.value, 53, 'two days: their mean');
});
t('ranges: hold the score, widen with weak data and with untested domains', () => {
  const F = C.arena(full({}), man, null, TD).fm.trained;
  for (const d of DOMAINS) assert.ok(F.range[d][0] < F.dom[d] && F.range[d][1] > F.dom[d], d);
  assert.ok(F.balanceRange[0] < F.balance && F.balance < F.balanceRange[1] && F.peakRange[0] < F.peak && F.peak < F.peakRange[1]);
  assert.equal(F.provisional, false); assert.equal(F.peakProvisional, false); assert.deepEqual(F.partial, {});
  /* the two assumptions of the lens dominate the jump range; a barbell lift does not need the lens */
  assert.ok(F.range.explosive[1] - F.range.explosive[0] > 25); assert.ok(F.range.strength[1] - F.range.strength[0] < 30);
  const w = xs => { const G = C.arena(xs, man, null, TD).fm.trained; return G.balanceRange[1] - G.balanceRange[0]; };
  assert.ok(w(full({}).slice(0, 4)) > w(full({})), 'three domains leave Balance wider than six');
  const P = C.arena([pr('bench', { weight: 130, reps: 1 }), pr('sprint60', { time: 7.6, timing: 'electronic' })], man, null, TD).fm.trained;
  assert.deepEqual(P.partial.strength, ['lower']); assert.ok(P.peakProvisional && P.provisional);
  const wide = m => { const r = C.arena([pr('vo2', { method: m, value: 50 })], man, null, TD).fm.trained.range.aerobic; return r[1] - r[0]; };
  assert.ok(wide('watch') > wide('lab'), 'a watch VO2max is less sure than a lab one');
});
t('a battery alone reaches every domain, and can be finished within two weeks', () => {
  assert.deepEqual([...new Set(BATTERY.filter(id => EVENTS[id].kind !== 'track').map(id => EVENTS[id].domain))].sort(), [...DOMAINS].sort());
  assert.equal(new Set(BATTERY).size, BATTERY.length);
  const prs = [pr('vjump', { cm: 58, method: 'mat', bat: 'b' }, 6), pr('deadlift', { weight: 180, reps: 1, bat: 'b' }, 6)], o = B.batteryOpen(prs, TD);
  assert.equal(o.id, 'b'); assert.equal(o.left.length, BATTERY_SLOTS.length - 2, 'a deadlift fills the squat slot');
  assert.equal(B.batteryOpen(prs, C.addDays(TD, BATTERY_OPEN - 5)), null); assert.equal(B.batteryOpen([], TD), null);
});
t('false alarms stay near their stated rate, against a recent baseline', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, g = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
  const id = 'squat', te = C.noiseOf(pr(id, { weight: 150, reps: 1 }), 150), lift = d => pr(id, { weight: 150 + te * g(), reps: 1 }, d), N = 4000;
  let up = 0, down = 0, session = 0;
  for (let i = 0; i < N; i++) { const v = C.changeVs(id, [lift(30), lift(60), lift(90)], lift(1), man).verdict; up += v === 'real'; down += v === 'drop'; }
  assert.ok(up / N < 0.065 && down / N < 0.065, `gain ${up / N}, drop ${down / N}`);
  const z = C.sessionZ(12); for (let i = 0; i < N / 4; i++) { let hit = false; for (let j = 0; j < 12; j++) if (C.changeVs(id, [lift(90)], lift(1), man, z).verdict === 'real') hit = true; session += hit; }
  assert.ok(session / (N / 4) < 0.13, 'whole battery: ' + session / (N / 4));
  assert.equal(C.sessionZ(1), C.Z_ONE);
  /* baseline: earlier test days only, same ball weight, newest three */
  const cur = pr('mbthrow', { meters: 14, ball: 4 }, 1), b = C.baselineOf([cur, pr('mbthrow', { meters: 13, ball: 4 }, 30), pr('mbthrow', { meters: 18, ball: 2 }, 20), pr('mbthrow', { meters: 12, ball: 4 }, 500)], 'mbthrow', cur);
  assert.equal(b.length, 1);
});
t('1RM estimate: reps in reserve stop at ten in total', () => {
  const v = (reps, rir) => C.prValue(pr('squat', { weight: 100, reps, rir })).value;
  assert.equal(v(10, 5), v(10, 0)); assert.equal(v(8, 5), v(10, 0)); assert.ok(v(5, 2) > v(5, 0));
  assert.equal(C.prValue(pr('squat', { weight: 100, reps: 12 })).rankable, false);
  assert.ok(C.noiseOf(pr('squat', { weight: 100, reps: 10 }), v(10, 0)) / v(10, 0) > C.noiseOf(pr('squat', { weight: 130, reps: 1 }), 130) / 130);
});
t('age: a birthday does not move a score, and results are ranked at the age they were set', () => {
  const p = (age, x = { method: 'lab', value: 45 }) => C.evaluatePR(pr('vo2', x), { ...man, age }).p;
  assert.ok(Math.abs(p(40.01) - p(39.99)) < 0.005); assert.ok(p(45) > p(35));
  const J = age => C.evaluatePR(pr('vjump', { cm: 50, method: 'mat' }), { ...man, age }).p; assert.ok(Math.abs(J(30.01) - J(29.99)) < 0.005);
  const bf = age => C.pctFromAnchors(20, C.bfAnchors('m', age).A); assert.ok(Math.abs(bf(40.01) - bf(39.99)) < 0.005);
  const who = { ...man, dob: '1980-06-01', age: 46.5 }, at = d => C.evaluatePR({ event: 'vo2', method: 'lab', value: 45, date: d }, who).p;
  assert.ok(at('2010-06-01') < at('2026-06-01')); assert.equal(C.ageOn({ age: 40 }, TD), 40);
});
t('goal advice: a close call is named as one', () => {
  const o = { sex: 'm', trainingYears: 5, bmiV: 25 };
  const a = C.recommendMode({ ...o, bf: 14.6, bfSd: 1.8 }); assert.equal(a.mode, 'bulk'); assert.equal(a.near, 15); assert.equal(a.other, 'cut');
  assert.equal(C.recommendMode({ ...o, bf: 12.5, bfSd: 1.8 }).near, undefined); assert.equal(C.recommendMode({ ...o, bf: 14.6 }).near, undefined);
});

/* ---------- AssaultBike: provisional personal benchmark ---------- */
const ab = (event, value, d, x = {}) => pr(event, { value, device: 'AssaultBike', seat: '7', ...(event === 'ab10' ? { capture: 'filmed' } : {}), att: 3, rested: true, ...x }, d);

t('AssaultBike: W/kg of fat-free mass and of bodyweight, hidden when not known', () => {
  const p = ab('ab10', 1050, 5, { bw: 84, ffm: 70 });
  assert.equal(AB.ratios(p).ffm, 15); assert.equal(AB.ratios(p).bw, 12.5);
  assert.deepEqual(AB.ratios({ ...p, ffm: null }), { ffm: null, bw: 12.5 });
  assert.deepEqual(AB.ratios(ab('ab30', 21, 5, { bw: 84, ffm: 70 })), { ffm: null, bw: null }); // calories never become watts
});

t('AssaultBike: the body snapshot is that of the test date and DEXA-anchored, or absent', () => {
  const series = [{ date: ago(40), trend: 86 }, { date: ago(5), trend: 84 }];
  const scan = { method: 'dxa', date: ago(30), kg: 85, bf: 16, lean: 68, bmc: 3.4, fat: 13.6 };
  const s = AB.snapshotAt(ago(5), { series, scans: [scan] });
  assert.equal(s.bw, 84); assert.equal(s.ffmSrc, 'dxa'); assert.equal(s.ffmDate, ago(30)); assert.equal(s.ffm, Math.round(scanParts(scan).ffm * 100) / 100);
  assert.equal(AB.snapshotAt(ago(40), { series, scans: [scan] }).bw, 86);
  assert.equal(AB.snapshotAt(ago(5), { series, scans: [{ ...scan, method: 'bia' }] }).ffm, null);
  assert.equal(AB.snapshotAt(ago(5), { series, rows: { [ago(5)]: { kg: 84, bf: 15 } } }).ffm, null); // scale body fat without a DEXA
  assert.equal(AB.snapshotAt(TD, { series, scans: [{ ...scan, date: ago(200) }] }).ffm, null); // too old
  assert.deepEqual(AB.snapshotAt(TD), { bw: null, ffm: null, ffmSrc: null, ffmDate: null });
});

t('AssaultBike: adding entries changes nothing in the Arena result (Peak, Balance, areas, coverage)', () => {
  const base = [pr('bench', { weight: 100, reps: 1, bw: 82 }), pr('vjump', { cm: 50, method: 'mat' }), pr('row2k', { time: 430 }), pr('sprint100', { time: 12.5, timing: 'electronic', surface: 'track', wind: 0 })];
  const extra = [ab('ab10', 1800, 1), ab('ab30', 40, 1), pr('ab6', { watts: 1900, bw: 82 }, 1)];
  const data = x => JSON.parse(JSON.stringify(x)); // every number in the result; its scale functions are new objects on each call
  assert.deepEqual(data(C.arena([...base, ...extra], man)), data(C.arena(base, man)));
  const A = C.arena(base, man); assert.ok(A.fm.trained.peak != null || A.fm.trained.dom.strength != null); // the comparison is not empty
  const none = C.arena(extra, man), empty = C.arena([], man); assert.deepEqual(data(none), data(empty));
  for (const id of ['ab10', 'ab30', 'ab6']) {
    assert.ok(!DOMAINS.includes(EVENTS[id].domain)); assert.equal(C.swcOf(id, man), null);
    const r = C.evaluatePR(extra.find(p => p.event === id), man); assert.equal(r.rankable, false); assert.equal(r.tier, undefined); assert.equal(r.p, undefined);
  }
});

t('AssaultBike: one trend per device and per protocol, never merged', () => {
  const L = [ab('ab10', 1000, 40), ab('ab10', 1010, 20), ab('ab10', 1400, 10, { device: 'Echo Bike' }), ab('ab30', 20, 5), pr('ab6', { watts: 1300, bw: 82 }, 30)];
  const T = AB.trends(L, 'ab10', man); assert.deepEqual(T.map(x => x.device), ['Echo Bike', 'AssaultBike']);
  assert.equal(T[0].form, 1400); assert.equal(T[0].ch, null); // first test on that bike: nothing to compare with
  assert.equal(T[1].form, 1005); assert.equal(T[1].ch.v0, 1000);
  assert.equal(AB.trends([...L, ab('ab10', 1020, 1, { device: ' assault bike ' })], 'ab10', man).length, 2); // spelling does not split a trend
  assert.equal(AB.trends(L, 'ab30', man)[0].form, 20); assert.equal(AB.trends(L, 'ab6', man)[0].form, 1300);
  const other = ab('ab10', 1500, 0, { device: 'Echo Bike' }); assert.deepEqual(C.baselineOf(L, 'ab10', other).map(p => p.value), [1400]);
});

t('AssaultBike: form is the median of the last three test days', () => {
  const L = [ab('ab10', 1500, 60), ab('ab10', 1000, 30), ab('ab10', 1040, 20), ab('ab10', 990, 10), ab('ab10', 1020, 10)];
  const T = AB.trends(L, 'ab10', man)[0]; assert.equal(T.n, 3); assert.equal(T.form, 1020); // days 1020, 1040, 1000; the old 1500 is history
  assert.equal(AB.trends(L.slice(1, 3), 'ab10', man)[0].form, 1020); // two days: their mean
  const old = AB.trends([ab('ab10', 1500, FORM_DAYS + 20), ab('ab10', 1000, 5)], 'ab10', man)[0]; assert.equal(old.n, 1); assert.equal(old.form, 1000);
  const same = AB.trends([ab('ab10', 1000, 5), ab('ab10', 1300, 5, { capture: 'eyeballed' })], 'ab10', man)[0]; assert.equal(same.form, 1000); // filmed wins the day
});

t('AssaultBike: noise thresholds, wider when the peak was read by eye or nobody noted how', () => {
  const bar = (id, v0, v1, x) => C.changeVs(id, [ab(id, v0, 30, x)], ab(id, v1, 1, x), man);
  const film = bar('ab10', 1000, 1130), eye = bar('ab10', 1000, 1130, { capture: 'eyeballed' }), unk = bar('ab10', 1000, 1130, { capture: undefined });
  assert.equal(film.verdict, 'real'); assert.equal(eye.verdict, 'noise'); assert.ok(Math.abs(eye.bar / film.bar - 2) < 1e-9); assert.equal(unk.bar, eye.bar);
  assert.equal(bar('ab10', 1000, 1100).verdict, 'noise');
  assert.equal(bar('ab30', 20, 22).verdict, 'noise'); assert.equal(bar('ab30', 20, 23.5).verdict, 'real');
  assert.ok(C.plausible(ab('ab10', 1500, 1), 'm') && !C.plausible(ab('ab10', 9000, 1), 'm') && !C.plausible(ab('ab30', 200, 1), 'm'));
});

t('AssaultBike: optional in the battery; skipping it leaves nothing open, doing it alone starts nothing', () => {
  const full = BATTERY_SLOTS.map(s => pr(s[0], { bat: 'b1' }, 5)), some = full.slice(0, 5), opt = ab('ab10', 1000, 3, { bat: 'b1' });
  assert.ok(!BATTERY_OPTIONAL.some(id => BATTERY.includes(id)));
  assert.equal(B.batteryOpen(full, TD), null); // complete without it
  assert.deepEqual(B.batteryOpen([...some, opt], TD), B.batteryOpen(some, TD)); assert.deepEqual(B.batteryDue([...full, opt], TD), B.batteryDue(full, TD));
  assert.equal(B.batteries([ab('ab10', 1000, 3, { bat: 'lone' })]).length, 0); assert.equal(B.batteryDue([ab('ab10', 1000, 3, { bat: 'lone' })], TD).never, true);
  assert.equal(B.batteryFor(full, 'ab10', ago(0)), 'b1'); assert.equal(B.batteryFor([...full, opt], 'ab10', ago(0)), null);
  assert.equal(B.batteryFor(full, 'ab10', C.addDays(TD, BATTERY_OPEN)), null); assert.equal(B.batteryFor(full, 'ab10', ago(9)), null);
  const jump = (cm, bat, d) => pr('vjump', { cm, method: 'mat', bat }, d), two = [jump(48, 'a', 100), jump(50, 'b', 5)];
  const a = B.batteryCompare(two, man), b = B.batteryCompare([...two, ab('ab10', 900, 99, { bat: 'a', device: 'Echo Bike' }), ab('ab10', 1300, 4, { bat: 'b' })], man);
  assert.equal(b.n, a.n); assert.equal(b.rows.length, a.rows.length); assert.equal(b.opt.length, 1); assert.equal(b.opt[0].ch, null); // other device last time
});

{
  const old = { v: 2, profile: { sex: 'm' }, prs: [{ id: 'o1', event: 'ab6', date: ago(3), watts: 1200, bw: 80 }, { id: 'o2', event: 'wb6', date: ago(9), watts: 900, bw: 80 }] }, copy = structuredClone(old);
  const mem = { 'forge.v1': JSON.stringify(old) }; globalThis.localStorage = { getItem: x => mem[x] ?? null, setItem: (x, v) => { mem[x] = v; } }; globalThis.window ??= { dispatchEvent() {} };
  const st = await import('../js/store.js');
  st.load(); assert.deepEqual(st.S.prs, copy.prs);
  st.replaceAll(structuredClone(old)); assert.deepEqual(st.S.prs, copy.prs); // the path a synced copy or a backup takes
  const x = AB.trends(st.S.prs, 'ab6', man)[0]; assert.equal(x.form, 1200); assert.equal(x.device, 'AssaultBike'); assert.deepEqual(AB.ratios(x.last), { ffm: null, bw: 15 });
  assert.equal(AB.trends(st.S.prs, 'ab10', man).length, 0); assert.ok(C.arena(st.S.prs, man).best.wb6); assert.ok(!C.arena(st.S.prs, man).best.ab6);
  st.upsert('prs', { ...ab('ab10', 1100, 1), id: 'new1' }); st.save(true); st.load(); assert.equal(st.S.prs.length, 3); assert.deepEqual(st.S.prs.find(p => p.id === 'o1'), copy.prs[0]);
  n++; console.log('ok Data saved before this benchmark loads unchanged, the short-lived graded record included');
}

console.log(`\n${n} groups passed`);
