/* Run with: node forge/test/coach.test.mjs */
import assert from 'node:assert/strict';
import * as C from '../js/calc.js';
import * as K from '../js/coach.js';

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: got ${a}, expected ${b} ± ${tol}`);
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };

t('weeks start on Monday', () => {
  assert.equal(K.weekStart('2026-11-10'), '2026-11-09'); assert.equal(K.weekStart('2026-11-09'), '2026-11-09'); assert.equal(K.weekStart('2026-11-15'), '2026-11-09');
  assert.equal(K.stepsGoal(10200), 9000); assert.equal(K.stepsGoal(3000), 4000);
});
const L = {};
for (let i = 0; i < 7; i++) { const d = C.addDays('2026-11-02', i); L[d] = { w: i < 5 ? 90 - 0.1 * i : undefined, kcal: i === 3 ? 700 : 2600, steps: i < 5 ? 9500 : 4000, p: 180 }; }
t('weekly quests count habits, never body numbers', () => {
  const q = K.coreQuests(L, { stepsGoal: 9000 }, '2026-11-02');
  assert.deepEqual(q.map(x => [x.id, x.n, x.done]), [['weigh', 5, true], ['fuel', 6, true], ['move', 5, true]], 'a half-logged day does not count as a calorie day');
  const calm = K.coreQuests(L, { stepsGoal: 9000, noFood: true }, '2026-11-02');
  assert.deepEqual(calm.map(x => x.id), ['weigh', 'move'], 'calm mode drops the calorie quest');
  assert.equal(K.coreQuests(L, { stepsGoal: 9000 }, '2026-11-02', '2026-11-04')[0].n, 3, 'only days up to today');
});
t('seasons of 12 weeks from the first Monday', () => {
  const s = K.season('2026-10-30', '2026-11-10', L, { stepsGoal: 9000 });
  assert.equal(s.n, 1); assert.equal(s.week, 3); assert.equal(s.start, '2026-10-26'); assert.equal(s.end, '2027-01-17');
  assert.equal(s.weeks.length, 12); assert.equal(s.weeks[1].score, 3); assert.equal(s.weeks[2].current, true); assert.equal(s.weeks[5].score, null);
  const s2 = K.season('2026-07-01', '2026-11-10', L, { stepsGoal: 9000 });
  assert.equal(s2.n, 2); assert.ok(s2.prevStart);
  const series = C.trendSeries(Object.entries(L).filter(([, v]) => v.w).map(([date, v]) => ({ date, w: v.w })));
  const R = K.seasonRecap(s.start, s.end, { L, series, prs: [{ pr: { event: 'bench', date: '2026-11-03' }, r: { rankable: true, tier: 3 } }], ctx: { stepsGoal: 9000 }, td: '2026-11-10' });
  assert.equal(R.quests, 3); assert.equal(R.records, 1); assert.equal(R.topTier, 3); assert.ok(R.weightChange < 0);
});
t('weekly review picks one win and one adjustment', () => {
  const series = [{ date: '2026-10-28', trend: 90.5 }, { date: '2026-11-01', trend: 90.2 }, { date: '2026-11-08', trend: 89.7 }];
  let R = K.weeklyReview(L, { td: '2026-11-08', series, plan: { kcal: 2600, weeklyKg: -0.45, protein: 180 }, mode: 'cut', stepsAvg: 8000 });
  near(R.delta, -0.5, 1e-9, 'trend change over 7 days'); assert.equal(R.win, 'onPace'); assert.equal(R.adjust, 'steady'); near(R.intake, 2600, 1e-9, 'partial day left out of the mean');
  R = K.weeklyReview(L, { td: '2026-11-08', series: [{ date: '2026-11-01', trend: 90.2 }, { date: '2026-11-08', trend: 89.0 }], plan: { kcal: 2600, weeklyKg: -0.45, protein: 180 }, mode: 'cut', stepsAvg: 8000 });
  assert.equal(R.adjust, 'tooFast', 'losing much faster than planned is flagged');
  R = K.weeklyReview(L, { td: '2026-11-08', series, plan: { kcal: 2600, weeklyKg: -0.45, protein: 180 }, mode: 'cut', stepsAvg: 12000 });
  assert.equal(R.adjust, 'stepsLow', 'walking far less than the plan assumes');
  R = K.weeklyReview({}, { td: '2026-11-08', series: [], plan: null, stepsAvg: 8000 });
  assert.equal(R.any, false); assert.equal(R.adjust, 'start');
  R = K.weeklyReview(L, { td: '2026-11-08', series, plan: { kcal: 2600, weeklyKg: -0.45, protein: 180 }, mode: 'cut', stepsAvg: 8000, noFood: true });
  assert.notEqual(R.win, 'logging', 'calm mode never praises or nags about calories');
});
t('closest level-ups', () => {
  const who = { sex: 'm', kg: 80, age: 30 }, td = C.today();
  const A = C.arena([{ event: 'bench', weight: 96, reps: 1, bw: 80, date: td }, { event: 'sprint100', time: 12.0, timing: 'electronic', date: td }, { event: 'vjump', cm: 40, method: 'mat', date: td }], who, null);
  const b = K.bosses(A.best, 3);
  assert.equal(b[0].id, 'sprint100'); assert.equal(b[0].level, 'R2'); near(b[0].target, 11.94, 1e-9, 'next FFA level'); near(b[0].rel, 0.005, 0.0001, '0.5 % to go');
  assert.equal(b[1].id, 'bench'); assert.equal(b[1].tier, 3); near(b[1].target, 98, 1e-9, 'next tier');
});
t('duel codes carry scores only and survive a round trip', () => {
  const code = K.duelEncode({ name: 'Zoé', variant: 'f', peak: 87.34, balance: 70.1, dom: { strength: 81.26, speed: 64, bogus: 5 }, gl: 61.23, date: '2026-11-10' });
  assert.ok(code.startsWith('FORGE-DUEL1:'));
  const r = K.duelDecode('hey, paste this: ' + code + ' thanks');
  assert.deepEqual(r, { name: 'Zoé', variant: 'f', peak: 87.3, balance: 70.1, dom: { strength: 81.3, speed: 64 }, gl: 61.2, date: '2026-11-10' });
  assert.equal(K.duelDecode('FORGE-DUEL1:not-base64!'), null); assert.equal(K.duelDecode('hello'), null);
  const evil = 'FORGE-DUEL1:' + btoa(JSON.stringify({ n: '<img src=x onerror=alert(1)>', d: { strength: 9999, speed: 'x' }, pk: -5 })).replace(/=+$/, '');
  const e = K.duelDecode(evil); assert.equal(e.name, 'img srcx onerroralert1'); assert.equal(e.dom.strength, 100); assert.equal(e.dom.speed, undefined); assert.equal(e.peak, 0);
  const s = K.duelScore({ strength: 80, speed: 60, aerobic: 70 }, { strength: 70, speed: 60.5, power: 90 });
  assert.equal(s.rows.length, 2); assert.equal(s.mine, 1); assert.equal(s.theirs, 0, 'within one point is a draw');
});
t('healthspan bands', () => {
  assert.equal(K.vo2Band(0.2), 'low'); assert.equal(K.vo2Band(0.6), 'above'); assert.equal(K.vo2Band(0.98), 'elite');
  assert.equal(K.whtrBand(0.47), 'ok'); assert.equal(K.stanceBand(10), 'ok'); assert.equal(K.stanceBand(6), 'low');
  const g = C.gripT('m', 26); assert.equal(g.band, 'weak'); near(g.t, (26 - 51.9) / 9.9, 1e-9, 'T-score'); assert.equal(C.gripT('f', 25).band, 'ok');
});
console.log(`\n${n} test groups passed`);

/* ---------- signals (December 2026) ---------- */
{
  const K = await import('../js/coach.js'), C2 = await import('../js/calc.js'), { demoState } = await import('../js/demo.js');
  const td = C2.today();
  const base = { R: {}, plan: null, mode: null, L: {}, td };
  const ks = c => K.signals({ ...base, ...c }).map(x => x.k);
  console.assert(ks({}).length === 0, 'nothing to say without data');
  const R = { delta: -1.1, expected: -0.4, protein: 120, proteinTarget: 170, steps: 6000, stepsAssumed: 9000, sN: 7 };
  const out = K.signals({ ...base, R, plan: { ed: 7000, eaLevel: 'red', ea: 22 }, mode: 'cut' });
  if (out[0].k !== 'eaRed') throw new Error('low energy availability comes first');
  if (!out.some(x => x.k === 'tooFast' && x.v.k === 700)) throw new Error('0.7 kg/week too fast is about 700 kcal a day');
  if (!out.some(x => x.k === 'protLow' && x.tone === 'warn')) throw new Error('low protein in a cut is a warning');
  if (!out.some(x => x.k === 'stepsLow' && x.act.v === 6000)) throw new Error('steps signal offers the measured average');
  if (!ks({ R: { delta: -0.42, expected: -0.4 }, mode: 'cut', plan: { ed: 7000 } }).includes('onPace')) throw new Error('on pace');
  // resting heart rate: a week 5 bpm above the month before
  const L = {}; for (let i = 1; i <= 35; i++) L[C2.addDays(td, -i)] = { rhr: i <= 7 ? 57 : 52, w: 80 };
  const sh = K.rhrShift(L, td); if (!sh || sh.d !== 5) throw new Error('rhr shift ' + JSON.stringify(sh));
  if (!ks({ L }).includes('rhrUp')) throw new Error('rhr up signal');
  if (K.streak(L, td) !== 35) throw new Error('streak counts back from yesterday');
  // the example athlete gives a full, believable set
  const D = demoState(td);
  if (Object.keys(D.logs).length < 120 || !D.logs[td].kcal || D.logs[td].kcal > 2000) throw new Error('demo: about four months, today half logged');
  if (!(D.logs[C2.addDays(td, -1)].p > 0)) throw new Error('demo macros use the log keys p, c, f');
  console.log('ok signals');
}
