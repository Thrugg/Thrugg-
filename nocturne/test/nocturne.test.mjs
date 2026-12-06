/* node --test nocturne/test/*.mjs   — the coach, the engine and the Health import, on invented data only. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { File } from 'node:buffer';
import * as S from '../js/sleep.js';
import { hkTime, SleepAccumulator, readHealthFile, mergeNights } from '../js/health.js';
import { readFileSync } from 'node:fs';
/* the zip library is a browser script; load it here without tripping over this folder's "type": "module" */
const fflate = (() => { const m = { exports: {} }; new Function('module', 'exports', 'require', readFileSync(new URL('../vendor/fflate.min.js', import.meta.url), 'utf8'))(m, m.exports, createRequire(import.meta.url)); return m.exports; })();

const i18nKeys = (await import('../js/i18n.js')).keys().en;
const T = 'HKCategoryTypeIdentifierSleepAnalysis', V = 'HKCategoryValueSleepAnalysis';
const rec = (src, value, start, end, tz) => ` <Record type="${T}" sourceName="${src}" sourceVersion="11.1" creationDate="${end} +0100" startDate="${start} +0100" endDate="${end} +0100" value="${V}${value}"${tz ? `>\n  <MetadataEntry key="HKTimeZone" value="${tz}"/>\n </Record>` : '/>'}`;
const wrap = body => `<?xml version="1.0" encoding="UTF-8"?>\n<HealthData locale="fr_DE">\n <ExportDate value="2026-11-13 06:30:00 +0100"/>\n <Record type="HKQuantityTypeIdentifierStepCount" sourceName="iPhone" unit="count" startDate="2026-11-10 08:00:00 +0100" endDate="2026-11-10 08:10:00 +0100" value="900"/>\n${body}\n</HealthData>\n`;

/* Night of 10 Nov: watch with stages (23:40 → 06:30, awake 03:00–03:20), phone in bed 23:20 → 06:40, and a second
   app that recorded the same sleep as one block. Asleep = 410 − 20 = 390, in bed = 440. */
const N10 = [
  rec('Montre d&apos;exemple', 'AsleepCore', '2026-11-09 23:40:00', '2026-11-10 01:10:00', 'Europe/Berlin'),
  rec('Montre d&apos;exemple', 'AsleepDeep', '2026-11-10 01:10:00', '2026-11-10 02:00:00', 'Europe/Berlin'),
  rec('Montre d&apos;exemple', 'AsleepREM', '2026-11-10 02:00:00', '2026-11-10 03:00:00', 'Europe/Berlin'),
  rec('Montre d&apos;exemple', 'Awake', '2026-11-10 03:00:00', '2026-11-10 03:20:00', 'Europe/Berlin'),
  rec('Montre d&apos;exemple', 'AsleepCore', '2026-11-10 03:20:00', '2026-11-10 06:30:00', 'Europe/Berlin'),
  rec('iPhone', 'InBed', '2026-11-09 23:20:00', '2026-11-10 06:40:00', 'Europe/Berlin'),
  rec('Other app', 'AsleepUnspecified', '2026-11-09 23:30:00', '2026-11-10 06:35:00')
];
/* Night of 11 Nov: watch only, no "in bed" (00:30 → 06:00), then a 30-minute nap at 14:00, away from home. */
const N11 = [
  rec('Montre d&apos;exemple', 'AsleepCore', '2026-11-11 00:30:00', '2026-11-11 06:00:00', 'Europe/Lisbon'),
  rec('Montre d&apos;exemple', 'AsleepCore', '2026-11-11 14:00:00', '2026-11-11 14:30:00', 'Europe/Lisbon')
];
/* Night of 12 Nov: phone "in bed" only — no sleep was tracked. */
const N12 = [rec('iPhone', 'InBed', '2026-11-11 23:50:00', '2026-11-12 06:45:00')];
const XML = wrap([...N10, ...N11, ...N12].join('\n'));

test('Health dates', () => {
  assert.deepEqual(hkTime('2026-11-10 01:00:00 +0100'), { t: Date.UTC(2026, 10, 10, 0, 0, 0) / 1000, o: 3600 });
  assert.equal(hkTime('2026-07-01 00:30:00 -0430').o, -16200);
  assert.equal(hkTime('nonsense'), null);
});

test('one night from watch, phone and a second app', () => {
  const acc = new SleepAccumulator(); acc.scan(XML); const { nights, stats } = acc.result();
  const n = nights['2026-11-10'];
  assert.equal(n.src, "Montre d'exemple", 'the staged source is used, and its name is unescaped');
  assert.equal(n.on, -20); assert.equal(n.off, 390); assert.equal(n.a, 390); assert.equal(n.w, 20);
  assert.equal(n.b, 440); assert.equal(n.m, 1); assert.equal(n.bs, -40);
  assert.deepEqual(n.d, [280, 50, 60]);
  assert.deepEqual(n.s, [[-20, 180], [200, 390]]);
  assert.equal(n.a + n.w, n.off - n.on, 'asleep + awake = onset → wake');
  assert.equal(n.z, undefined, 'home time zone is not stored');
  const m = nights['2026-11-11'];
  assert.equal(m.a, 330); assert.equal(m.n, 30, 'the nap is kept apart from the night'); assert.equal(m.b, 330); assert.equal(m.m, undefined);
  assert.equal(m.z, 'Europe/Lisbon');
  assert.equal(nights['2026-11-12'], undefined); assert.equal(stats.bedOnly, 1); assert.equal(stats.n, 2);
});

test('export.zip and export.xml give the same nights; a French export name is read; old nights are skipped', async () => {
  const direct = new SleepAccumulator(); direct.scan(XML);
  const zipped = fflate.zipSync({ 'apple_health_export/export_cda.xml': fflate.strToU8(`<cda>${T}</cda>`), 'apple_health_export/exportation.xml': fflate.strToU8(XML), 'apple_health_export/workout-routes/a.gpx': fflate.strToU8('<gpx/>') });
  let last = 0;
  const viaZip = await readHealthFile(new File([zipped], 'export.zip'), { fflate, slice: 97, onProgress: p => { assert.ok(p >= last); last = p; } });
  assert.equal(last, 1);
  assert.deepEqual(viaZip.nights, direct.result().nights);
  const viaXml = await readHealthFile(new File([XML], 'export.xml'), { slice: 211 });
  assert.deepEqual(viaXml.nights, viaZip.nights);
  const recent = await readHealthFile(new File([XML], 'export.xml'), { since: '2026-11-11' });
  assert.deepEqual(Object.keys(recent.nights), ['2026-11-11']);
  await assert.rejects(readHealthFile(new File([fflate.zipSync({ 'notes.txt': fflate.strToU8('x') })], 'a.zip'), { fflate }), e => e.code === 'noExport');
  await assert.rejects(readHealthFile(new File([wrap('')], 'export.xml'), {}), e => e.code === 'noSleep');
});

test('importing again adds only what is new', () => {
  const acc = new SleepAccumulator(); acc.scan(XML); const first = acc.result().nights;
  const a = mergeNights({}, first); assert.deepEqual([a.added, a.updated, a.same], [2, 0, 0]);
  const b = mergeNights(a.nights, first); assert.deepEqual([b.added, b.updated, b.same], [0, 0, 2]); assert.deepEqual(b.nights, a.nights);
  const more = new SleepAccumulator(); more.scan(wrap([...N11, rec('Montre d&apos;exemple', 'AsleepCore', '2026-11-11 06:20:00', '2026-11-11 07:00:00'), rec('Montre d&apos;exemple', 'AsleepCore', '2026-11-13 00:00:00', '2026-11-13 06:00:00')].join('\n')));
  const c = mergeNights(a.nights, more.result().nights);
  assert.deepEqual([c.added, c.updated, c.same], [1, 1, 0]);
  assert.equal(Object.keys(c.nights).length, 3, 'the night missing from the second file is kept');
  assert.equal(c.nights['2026-11-11'].a, 370, 'a night cut off at the first export is completed');
});

test('rounding keeps the total', () => {
  assert.deepEqual(S.roundToSum([10.4, 10.4, 10.4], 31), [11, 10, 10]);
  assert.deepEqual(S.roundToSum([-2.5, 3.2, 100.3], 101), [-2, 3, 100]);
  for (let k = 0; k < 200; k++) { const xs = Array.from({ length: 1 + k % 9 }, (_, i) => Math.sin(k * 7 + i) * 90); const tot = Math.round(xs.reduce((a, b) => a + b, 0)); const r = S.roundToSum(xs, tot); assert.equal(r.reduce((a, b) => a + b, 0), tot); r.forEach((v, i) => assert.ok(Math.abs(v - xs[i]) < 1)); }
});

test('Sleep Regularity Index', () => {
  const night = (on, off) => ({ a: off - on, b: off - on, on, off, w: 0, s: [[on, off]] });
  const same = { '2026-11-01': night(0, 480), '2026-11-02': night(0, 480), '2026-11-03': night(0, 480) };
  assert.equal(S.sri(same, S.range('2026-11-03', 3)).value, 100);
  const shifted = { '2026-11-01': night(0, 480), '2026-11-02': night(60, 540) };   // 120 of 1,440 minutes differ
  assert.ok(Math.abs(S.sri(shifted, S.range('2026-11-02', 2)).value - (-100 + 200 * 1320 / 1440)) < 1e-9);
  const opposite = { '2026-11-01': night(-360, 360), '2026-11-02': night(360, 1080) };
  assert.equal(S.sri(opposite, S.range('2026-11-02', 2)).value, -100);
  const gap = { '2026-11-01': night(0, 480), '2026-11-03': night(0, 480) };
  assert.deepEqual(S.sri(gap, S.range('2026-11-03', 3)), { pairs: 0, value: null }, 'a missing day is not counted as a day awake');
});


/* ---------- the coach (Dec 2026) ---------- */
import * as C from '../js/coach.js';
const nt = (a, on = -30, extra = {}) => ({ a, b: a + 20, on, off: on + a + 15, w: 15, s: [[on, on + a + 15]], m: 1, bs: on - 10, ...extra });
const steady = (end, days, a, on = -30) => Object.fromEntries(S.range(end, days).map(d => [d, nt(a, on)]));

test('a night on plan is never asked what got in the way', () => {
  const usual = { on: -30, off: 450 };
  const j = C.judge(nt(505), 480, usual);                                 // 8 h 25 against a goal of 8 h
  assert.equal(j.status, 'ahead'); assert.equal(j.ask, false);
  assert.equal(C.judge(nt(470), 480, usual).status, 'on', '10 min under is inside the margin');
  assert.equal(C.judge(nt(470), 480, usual).ask, false);
  assert.equal(C.judge(nt(461), 480, usual).ask, false, '19 min under: still on plan');
  const short = C.judge(nt(450), 480, usual); assert.equal(short.status, 'short'); assert.equal(short.ask, true);
  assert.equal(C.judge(nt(400), 480, usual).status, 'rough');
  const broken = C.judge({ ...nt(490), w: 60 }, 480, usual); assert.equal(broken.flags.broken, true); assert.equal(broken.ask, false, 'broken but the goal was met: flagged, not asked');
  assert.equal(C.judge({ ...nt(470), w: 60 }, 480, usual).ask, true, 'broken and under the goal asks');
  const lateButLong = C.judge(nt(500, 60), 480, usual); assert.equal(lateButLong.flags.late, true); assert.equal(lateButLong.ask, false, 'late but the goal was met: no question');
  assert.equal(C.judge(nt(470, 60), 480, usual).ask, true, 'late and under the goal asks');
  assert.ok(j.score >= 85 && j.score <= 100); assert.ok(C.judge(nt(330), 480, usual).score < 55);
  assert.equal(C.scoreBand(90), 'great'); assert.equal(C.scoreBand(60), 'fair');
});

test('the glide path climbs by steps from the trend, never to the need at once', () => {
  const need = 510, start = '2026-11-02';
  const nights = steady('2026-11-01', 14, 420);                           // 7 h for two weeks before the plan
  const g0 = C.glide(nights, { start: null, pace: 'steady' }, need, '2026-11-01');
  assert.equal(g0.started, false); assert.equal(g0.goal, 435, 'before the plan: two-week level + one step'); assert.equal(g0.eta, 5);
  // week 1 reached (440 ≥ 435 − 10), week 2 close (430 vs 450), week 3 missed (400 vs 450)
  Object.assign(nights, steady('2026-11-08', 7, 440), steady('2026-11-15', 7, 430), steady('2026-11-22', 7, 400));
  const g = C.glide(nights, { start, pace: 'steady', l0: 420 }, need, '2026-11-25');
  assert.deepEqual(g.weeks.map(w => [w.goal, w.status]), [[435, 'reached'], [450, 'close'], [450, 'missed'], [435, 'now']], 'a missed week eases the goal back one step');
  const g2 = C.glide(nights, { start, pace: 'steady', l0: 420 }, need, '2026-11-30');
  assert.equal(g2.goal, 435, 'no nights yet in week 5: the goal holds'); assert.equal(g2.week.daysLeft, 7);
  // a far miss never goes below the starting level
  const bad = { ...nights, ...steady('2026-11-22', 7, 300) };   // a week at 5 h
  assert.equal(C.glide(bad, { start, pace: 'steady', l0: 420 }, need, '2026-11-30').goal, 435);
  // few nights hold the goal; the goal never passes the need
  const thin = { ...steady('2026-11-01', 14, 420), '2026-11-03': nt(500), '2026-11-04': nt(500) };
  assert.equal(C.glide(thin, { start, pace: 'steady', l0: 420 }, need, '2026-11-10').weeks[0].status, 'thin');
  const high = steady('2026-12-20', 70, 520);
  const gh = C.glide(high, { start: '2026-10-20', pace: 'bold', l0: 480 }, need, '2026-12-20');
  assert.equal(gh.goal, need); assert.equal(gh.eta, 0);
  assert.equal(C.goalOf(nights, { start, pace: 'steady' }, need, g2, '2026-11-05'), 435, 'a night is judged against its own week'); assert.equal(C.goalOf(nights, { start, pace: 'steady' }, need, g2, '2026-11-10'), 450);
});

test('a new user is judged against their own nights, not the final need', () => {
  const nights = { '2026-12-04': nt(484), '2026-12-05': nt(442), '2026-12-06': nt(531) };
  const g = C.glide(nights, { start: null, pace: 'steady' }, 510, '2026-12-06');
  assert.equal(g.level, null, 'fewer than five nights: no two-week level yet');
  assert.equal(g.goal, 500, 'the goal is their average plus a step');
  assert.equal(C.goalOf(nights, {}, 510, g, '2026-12-05'), 500);
  assert.notEqual(C.judge(nights['2026-12-04'], 500, null).status, 'rough');
});

test('debt and readiness read realistically', () => {
  const need = 510;
  assert.equal(C.debt(steady('2026-11-30', 14, 435), need, '2026-11-30').band, 'high', '75 min a night under');
  const m = C.debt(steady('2026-11-30', 14, 480), need, '2026-11-30'); assert.equal(m.band, 'moderate'); assert.equal(m.perNight, 30);
  assert.equal(C.debt(steady('2026-11-30', 14, 505), need, '2026-11-30').band, 'low');
  assert.equal(C.debt(steady('2026-11-30', 4, 300), need, '2026-11-30'), null, 'under five nights: no figure');
  const over = C.debt({ ...steady('2026-11-30', 14, 480), '2026-11-30': nt(600) }, need, '2026-11-30');
  assert.ok(over.perNight > 20 && over.perNight < 30, 'one long night pays back only half its surplus');
  // readiness against this week's goal, not the final need: a steady 7 h on a 7 h 15 goal is fine
  assert.equal(C.readiness(steady('2026-11-30', 7, 420), '2026-11-30', 435, null).level, 'go');
  assert.equal(C.readiness({ ...steady('2026-11-30', 7, 420), '2026-11-30': nt(340) }, '2026-11-30', 435, null).level, 'easy');
  assert.equal(C.readiness({ ...steady('2026-11-30', 7, 420), '2026-11-30': nt(385) }, '2026-11-30', 435, null).level, 'steady');
});

test('tonight: lights out counted back, never more than 30 min earlier than usual', () => {
  const nights = steady('2026-11-30', 28, 420, -30);                     // in bed 23:20, 7 h asleep, efficiency 420/440
  const plan = { wake: { work: 420, weekend: 480, off: null }, wind: 45 };
  const x = C.tonight(nights, plan, [], 510, 435, '2026-12-01', '2026-11-30');
  assert.equal(x.type, 'work'); assert.equal(x.wake, 420); assert.equal(x.aim, 435);
  assert.equal(x.lights, C.round5(420 - 435 / (420 / 440))); assert.equal(x.capped, false);
  const far = C.tonight(nights, plan, [], 510, 500, '2026-12-01', '2026-11-30');
  assert.equal(far.capped, true); assert.equal(far.lights, -40 - 30, 'usual 23:20, tonight 22:50 at the earliest'); assert.ok(far.full < far.lights);
  const hard = C.tonight(nights, plan, [], 510, 435, '2026-12-01', '2026-11-30', { hard: true });
  assert.equal(hard.aim, 450); assert.ok(hard.lights < x.lights);
  assert.equal(x.wind, x.lights - 45); assert.equal(x.caffeine, x.lights - 480);
  assert.equal(C.tonight(nights, plan, [], 510, 435, '2026-12-05', '2026-11-30').wake, 480, 'Saturday uses the weekend alarm');
});

test('patterns, nights that stood out, and the coach’s findings', () => {
  const { nights, tags, hard, start } = S.demo('2026-12-06');
  const pt = C.patterns(nights, tags, '2026-12-06');
  assert.ok(pt.causes.length >= 2); assert.ok(pt.causes[0].perWeek >= pt.causes[1].perWeek); assert.ok(pt.causes.every(c => c.n >= 2));
  assert.equal(pt.week.length, 7);
  const plan = { start, pace: 'steady', l0: C.levelBefore(nights, start) };
  const g = C.glide(nights, plan, 510, '2026-12-06');
  const odd = C.irregular(nights, tags, '2026-12-06', d => C.goalOf(nights, plan, 510, g, d), { days: 28, hard });
  assert.ok(odd.length > 0); for (const o of odd) { assert.ok(o.kinds.length); if (!o.untagged) assert.ok(o.reasons.length); }
  const ins = C.insights({ nights, tags, end: '2026-12-06', need: 510, load: 'heavy', plan, g, off: [] });
  assert.ok(ins.items.length >= 5); assert.ok(ins.items.every((x, i, a) => !i || a[i - 1].level >= x.level), 'most important first');
  assert.ok(ins.items.some(x => x.k === 'trendUp'), 'the demo athlete is improving');
});

test('the example athlete: a gradual, realistic climb', () => {
  const { nights, start } = S.demo('2026-12-06');
  const l0 = C.levelBefore(nights, start), g = C.glide(nights, { start, pace: 'steady', l0 }, 510, '2026-12-06');
  assert.ok(l0 > 380 && l0 < 440); assert.ok(g.goal > l0 + 30 && g.goal < 510);
  assert.ok(g.weeks.every((w, i, a) => !i || Math.abs(w.goal - a[i - 1].goal) <= 15), 'never more than one step a week');
  const tr = C.trend(nights, '2026-12-06'); assert.ok(tr.change28 > 20);
  assert.notEqual(C.debt(nights, 510, '2026-12-06').band, 'high');
});

test('morning date and kinds of day', () => {
  assert.equal(S.morningOf(new Date(2026, 10, 13, 7, 30)), '2026-11-13');
  assert.equal(S.morningOf(new Date(2026, 10, 14, 1, 15)), '2026-11-13');
  assert.equal(S.addDays('2026-03-01', -1), '2026-02-28'); assert.equal(S.diffDays('2026-11-13', '2026-10-30'), 14);
  const off = [{ a: '2026-11-02', b: '2026-11-06' }];
  assert.equal(S.dayType('2026-11-13', off), 'work'); assert.equal(S.dayType('2026-11-14', off), 'weekend'); assert.equal(S.dayType('2026-11-04', off), 'off');
  const night = (on, off2, a) => ({ a, b: off2 - on + 10, on, off: off2, w: off2 - on - a, s: [[on, off2]], m: 1, bs: on - 10 });
  const nights = {};
  for (const d of S.range('2026-11-13', 28)) { const ty = S.dayType(d, off); nights[d] = ty === 'work' ? night(30, 410, 365) : ty === 'weekend' ? night(100, 520, 400) : night(60, 540, 460); }
  assert.equal(S.timing(nights, S.range('2026-11-13', 28), off).midFree, S.median([...Array(8).fill(310), ...Array(5).fill(300)]), 'time off counts as free days');
});

test('older saves move to the new plan, and keep their nights', async () => {
  const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  mem['nocturne.v1'] = JSON.stringify({ v: 1, target: 480, activity: 'very', nights: { '2026-11-01': nt(420) }, tags: { '2026-11-01': { t: ['screen'] } }, plan: { wake: 400, gain: 50, conv: 0.65, base: { work: {} }, start: '2026-10-01', wind: 60 }, ui: { tab: 'bridge', span: 28 } });
  const st = await import('../js/store.js'); const s = st.load();
  assert.equal(s.plan.start, null); assert.equal(s.plan.gain, undefined); assert.equal(s.plan.pace, 'steady'); assert.equal(s.plan.wind, 60);
  assert.deepEqual(s.plan.wake, { work: 400, weekend: null, off: null }); assert.equal(s.activity, 'elite'); assert.equal(s.ui.tab, 'tonight');
  assert.equal(s.nights['2026-11-01'].a, 420); assert.deepEqual(s.tags['2026-11-01'].t, ['screen']); assert.deepEqual(s.hard, {});
});

test('every text used on screen exists in English and in French', async () => {
  const { keys } = await import('../js/i18n.js');
  const { en, fr } = keys();
  assert.deepEqual([...en].sort(), [...fr].sort(), 'same keys in both languages');
  const src = readFileSync(new URL('../js/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
  const used = [...src.matchAll(/\bt\('([a-zA-Z0-9._]+)'[,)]/g)].map(m => m[1]);
  assert.ok(used.length > 150);
  for (const k of used) assert.ok(en.includes(k), 'missing text: ' + k);
  const dyn = [...S.CAUSES.map(c => 'cause.' + c), ...['ahead', 'on', 'short', 'rough'].map(s => 'st.' + s), ...['exact', 'ahead', 'on', 'short', 'rough'].map(s => 'v.' + s),
    ...S.TYPES.map(x => 'type.' + x), ...['go', 'steady', 'easy'].map(x => 'rd.' + x + '.t'), ...['lastVeryShort', 'threeShort', 'lastShort', 'threeBelow', 'debtHigh'].map(x => 'rd.why.' + x),
    ...Object.keys(C.PACES).map(x => 'pace.' + x), ...['reached', 'close', 'missed', 'thin'].map(x => 'gl.st.' + x), ...['low', 'moderate', 'high'].flatMap(x => ['debt.' + x, 'debt.b.' + x]),
    ...['caffeine', 'meal', 'screens', 'wind', 'lights'].flatMap(x => ['ev.' + x, 'ev.' + x + 'S']), ...['open', 'tilt', 'air', 'hot'].flatMap(x => ['win.' + x + '.t', 'win.' + x + '.b']),
    ...S.CAUSES.map(c => 'ift.' + c), ...[7, 28, 90, 365].map(n => 'span.' + n), ...['low', 'mid', 'high'].map(x => 'st.sri.' + x), ...['short', 'rough', 'late', 'broken', 'early'].map(x => 'kind.' + x),
    ...['zone', 'hard', 'napDay', 'napEve', 'weekend', 'clean'].map(x => 'why.' + x), ...['deep', 'core', 'rem', 'awake'].map(x => 'stg.' + x), ...['late', 'early', 'broken'].map(x => 'fl.' + x),
    ...C.LOADS.flatMap(x => ['act.' + x, 'act.' + x + '.d']), ...S.TYPES.map(x => 'ps.wake.' + x), ...['gradual', 'extension', 'naps', 'caffeine', 'regularity', 'midnight', 'testo'].flatMap(x => ['pb.' + x + '.t', 'pb.' + x + '.1', 'pb.' + x + '.2']),
    ...['trendUp', 'trendDown', 'trendFlat', 'trendUpS', 'trendDownS', 'trendFlatS', 'needLow', 'sriLow', 'sriMid', 'sriHigh', 'onsetWide', 'onsetTight', 'jetlag', 'jetlagNeg', 'lateAthlete', 'effLow', 'effGood', 'cause', 'week_reached', 'week_close', 'week_missed', 'week_thin'].flatMap(x => ['in.' + x + '.t', 'in.' + x + '.b']),
    ...[1, 2, 3, 4].map(i => 'imp.how' + i), ...[1, 2, 3, 4].map(i => 'gl.how' + i), ...['f1', 'f2', 'f3'].flatMap(x => [x + '.t', x + '.b']), ...['tonight', 'trends', 'journal', 'coach', 'settings'].map(x => 'tab.' + x), 'hard.on', 'hard.off'];
  for (const k of dyn) assert.ok(en.includes(k), 'missing text: ' + k);
});

/* ---------- other apps and the evening (Nov 2026) ---------- */
import { forgeLoad, ifThenStreak, windowAdvice } from '../js/links.js';
test('training load from Forge, if-then streak, window advice', () => {
  const f = w => ({ profile: { onboarded: true }, activity: { workouts: w } });
  assert.equal(forgeLoad(f([{ minutes: 60, perWeek: 2, intensity: 'moderate' }])).load, 'light');
  assert.equal(forgeLoad(f([{ minutes: 60, perWeek: 4, intensity: 'moderate' }])).load, 'regular');
  assert.equal(forgeLoad(f([{ minutes: 75, perWeek: 5, intensity: 'vigorous' }])).load, 'heavy');
  assert.equal(forgeLoad(f([{ minutes: 90, perWeek: 7, intensity: 'vigorous' }])).load, 'elite');
  assert.equal(forgeLoad({ profile: { onboarded: false }, activity: { workouts: [] } }), null);
  const add = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  assert.equal(ifThenStreak({ '2026-11-14': 1, '2026-11-15': 1 }, '2026-11-16', add), 2, 'tonight not ticked yet: the streak still counts');
  assert.equal(ifThenStreak({ '2026-11-14': 1, '2026-11-16': 1 }, '2026-11-16', add), 1);
  const hours = (vals) => ({ time: vals.map((_, i) => `2026-11-${i < 3 ? '16' : '17'}T${String((21 + i) % 24).padStart(2, '0')}:00`), temperature_2m: vals });
  assert.equal(windowAdvice(hours([15, 14, 13, 12, 12, 13]), '2026-11-16').k, 'open');
  assert.equal(windowAdvice(hours([6, 4, 3, 2, 2, 2]), '2026-11-16').k, 'air');
  assert.equal(windowAdvice(hours([24, 23, 22, 21, 21, 22]), '2026-11-16').k, 'hot');
  assert.equal(windowAdvice({ time: [], temperature_2m: [] }, '2026-11-16'), null);
});
