/* node forge/test/health.test.mjs <path-to-fflate-umd> — checks both Apple Health import routes on synthetic data. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { File } from 'node:buffer';
import { parseShortcut, readHealthFile, summarise, looseDate, num } from '../js/health.js';
const fflate = createRequire(import.meta.url)(process.argv[2]);

// 1. number and date parsing
assert.equal(num('8,123', true), 8123); assert.equal(num('82,4 kg'), 82.4); assert.equal(num('1.234,5'), 1234.5); assert.equal(num('18 %'), 18);
assert.equal(looseDate('2026-10-30T07:12:00+01:00').date, '2026-10-30');
assert.equal(looseDate('30.10.2026, 07:12').date, '2026-10-30');
assert.equal(looseDate('30 oct. 2026 à 07:12').date, '2026-10-30');
assert.equal(looseDate('Oct 30, 2026 at 7:12 AM', false).date, '2026-10-30');

// 2. Shortcut payload with parallel blocks, German decimal commas, two weigh-ins on one day
const payload = `FORGE1
@steps
2026-10-28T00:00:00+01:00
2026-10-29T00:00:00+01:00
9.512
11.204
@kcal
2026-10-28T00:00:00+01:00
2026-10-29T00:00:00+01:00
2.810
3.050
@weight
2026-10-29T07:05:00+01:00
2026-10-29T19:40:00+01:00
92,6
93,4
@bf
2026-10-29T07:05:00+01:00
0,183`;
const s = parseShortcut(payload);
assert.equal(s.days['2026-10-28'].steps, 9512); assert.equal(s.days['2026-10-29'].kcal, 3050, 'German thousands separator in calories');
assert.equal(s.days['2026-10-29'].w, 92.6, 'earliest weigh-in of the day'); assert.equal(s.days['2026-10-29'].bf, 18.3);

// 3. export.xml in a zip, watch + phone overlapping steps, kJ energy, lb weight, workout with statistics
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<HealthData locale="fr_DE">
 <Record type="HKQuantityTypeIdentifierStepCount" sourceName="Montre Apple" unit="count" startDate="2026-10-29 08:00:00 +0100" endDate="2026-10-29 08:10:00 +0100" value="6000"/>
 <Record type="HKQuantityTypeIdentifierStepCount" sourceName="Montre Apple" unit="count" startDate="2026-10-29 18:00:00 +0100" endDate="2026-10-29 18:10:00 +0100" value="5000"/>
 <Record type="HKQuantityTypeIdentifierStepCount" sourceName="iPhone" unit="count" startDate="2026-10-29 08:00:00 +0100" endDate="2026-10-29 08:10:00 +0100" value="7000"/>
 <Record type="HKQuantityTypeIdentifierDietaryEnergyConsumed" sourceName="MyFitnessPal" unit="kJ" startDate="2026-10-29 12:00:00 +0100" endDate="2026-10-29 12:00:00 +0100" value="4184"/>
 <Record type="HKQuantityTypeIdentifierDietaryEnergyConsumed" sourceName="MyFitnessPal" unit="kJ" startDate="2026-10-29 19:00:00 +0100" endDate="2026-10-29 19:00:00 +0100" value="8368"/>
 <Record type="HKQuantityTypeIdentifierBodyMass" sourceName="Renpho" unit="lb" startDate="2026-10-29 07:01:00 +0100" endDate="2026-10-29 07:01:00 +0100" value="204.15"/>
 <Record type="HKQuantityTypeIdentifierBodyFatPercentage" sourceName="Renpho" unit="%" startDate="2026-10-29 07:01:00 +0100" endDate="2026-10-29 07:01:00 +0100" value="0.191"/>
 <Record type="HKQuantityTypeIdentifierVO2Max" sourceName="Montre Apple" unit="mL/min·kg" startDate="2026-10-28 18:00:00 +0100" endDate="2026-10-28 18:00:00 +0100" value="47.3"/>
 <Record type="HKQuantityTypeIdentifierStepCount" sourceName="Montre Apple" unit="count" startDate="2019-01-01 08:00:00 +0100" endDate="2019-01-01 08:10:00 +0100" value="99999"/>
 <Workout workoutActivityType="HKWorkoutActivityTypeTraditionalStrengthTraining" duration="62.5" durationUnit="min" sourceName="Montre Apple" startDate="2026-10-29 17:00:00 +0100" endDate="2026-10-29 18:02:30 +0100">
  <WorkoutStatistics type="HKQuantityTypeIdentifierHeartRate" startDate="2026-10-29 17:00:00 +0100" endDate="2026-10-29 18:02:30 +0100" average="128" minimum="80" maximum="170" unit="count/min"/>
  <WorkoutStatistics type="HKQuantityTypeIdentifierActiveEnergyBurned" startDate="2026-10-29 17:00:00 +0100" endDate="2026-10-29 18:02:30 +0100" sum="410" unit="kcal"/>
 </Workout>
 <Workout workoutActivityType="HKWorkoutActivityTypeRunning" duration="30" durationUnit="min" totalDistance="6" totalDistanceUnit="km" totalEnergyBurned="400" totalEnergyBurnedUnit="kcal" sourceName="Montre Apple" startDate="2026-10-27 07:00:00 +0100" endDate="2026-10-27 07:30:00 +0100"/>
</HealthData>
`;
const zipped = fflate.zipSync({ 'apple_health_export/export.xml': fflate.strToU8(xml), 'apple_health_export/export_cda.xml': fflate.strToU8('<cda/>') });
const file = new File([zipped], 'export.zip');
const r = await readHealthFile(file, { days: 3650, fflate, now: new Date('2026-10-31T12:00:00Z') });
const d = r.days['2026-10-29'];
assert.equal(d.steps, 11000, 'watch total kept over the phone total'); assert.equal(d.kcal, 3000, 'kJ converted');
assert.ok(Math.abs(d.w - 92.6) < 0.05, 'lb converted'); assert.equal(d.bf, 19.1); assert.equal(r.days['2026-10-28'].vo2, 47.3);
assert.equal(r.workouts.length, 2); assert.equal(r.workouts[0].type, 'strength'); assert.equal(r.workouts[0].hr, 128); assert.equal(r.workouts[0].kcal, 410);
assert.equal(r.workouts[1].type, 'run'); assert.equal(r.workouts[1].km, 6);
assert.equal(r.workouts[0].steps, 1250, 'steps inside the strength workout (2.5 of 10 min of a 5,000-step watch sample)');
assert.equal(r.workouts[1].steps, 0, 'no step samples during the run');
const sum = summarise(r, 32);
const st = sum.workouts.find(w => w.type === 'strength');
assert.equal(st.intensity, 'light', 'lifting at 69 % HRmax = typical session'); assert.equal(st.watchKcal, 410); assert.equal(st.spm, 20); assert.equal(st.src, 'health'); assert.equal(sum.vo2.value, 47.3); assert.ok(sum.workouts.find(w => w.type === 'run').paceKmh === 12);
const r2 = await readHealthFile(new File([zipped], 'export.zip'), { days: 180, fflate });
assert.ok(!Object.keys(r2.days).some(k => k < '2026-01-01'), 'old records skipped');
const xmlFile = new File([xml], 'export.xml'); const r3 = await readHealthFile(xmlFile, { days: 3650 }); assert.equal(r3.days['2026-10-29'].steps, 11000, 'plain export.xml also works');
// a whole export written on one line (some tools strip line breaks) parses the same way
const oneLine = xml.replace(/\n\s*/g, '');
const r4 = await readHealthFile(new File([oneLine], 'export.xml'), { days: 3650, now: new Date('2026-10-31T12:00:00Z') });
assert.equal(r4.workouts.length, 2); assert.equal(r4.workouts[0].hr, 128); assert.equal(r4.days['2026-10-29'].steps, 11000); assert.equal(r4.workouts[0].steps, 1250);
// iPhone mobility metrics: walking speed (any unit → m/s) and step length (→ cm), averaged over the last 4 weeks
{
  const { HealthAccumulator } = await import('../js/health.js');
  const acc = new HealthAccumulator(180, new Date('2026-11-01T12:00:00'));
  for (let i = 1; i <= 9; i++) {
    const d = `2026-10-${String(20 + i).padStart(2, '0')}`;
    acc.line(` <Record type="HKQuantityTypeIdentifierWalkingSpeed" sourceName="iPhone" unit="km/hr" startDate="${d} 09:00:00 +0100" endDate="${d} 09:05:00 +0100" value="${i % 2 ? 5.04 : 4.68}"/>`);
    acc.line(` <Record type="HKQuantityTypeIdentifierWalkingStepLength" sourceName="iPhone" unit="cm" startDate="${d} 09:00:00 +0100" endDate="${d} 09:05:00 +0100" value="${i % 2 ? 74 : 72}"/>`);
    acc.line(` <Record type="HKQuantityTypeIdentifierStepCount" sourceName="iPhone" unit="count" startDate="${d} 09:00:00 +0100" endDate="${d} 09:05:00 +0100" value="500"/>`);
  }
  acc.line(' <Record type="HKQuantityTypeIdentifierWalkingSpeed" sourceName="iPhone" unit="mi/hr" startDate="2026-10-30 19:00:00 +0100" endDate="2026-10-30 19:05:00 +0100" value="99"/>'); // absurd value dropped
  const res = acc.result(), sm = summarise(res, 30);
  assert.ok(Math.abs(sm.walkSpeed - 1.36) < 0.02, 'walking speed in m/s: ' + sm.walkSpeed); assert.ok(Math.abs(sm.stepLen - 73.1) < 0.2, 'step length in cm: ' + sm.stepLen);
  assert.equal(res.days['2026-10-21'].ws, undefined, 'gait metrics are not written into the daily log');
  assert.ok(parseShortcut('@steps\n2026-10-29\n9000').days['2026-10-29'].steps === 9000, 'a payload without the FORGE1 line is still read');
  assert.throws(() => parseShortcut('hello world'), /not a Forge/);
}
/* ---------- dietary fields for Foundations (fibre, sugar, saturated fat, sodium, potassium, calcium, iron, vitamin C) ---------- */
{
  const { HealthAccumulator, toMass } = await import('../js/health.js'); const { DIET } = await import('../js/data.js');
  const acc = () => new HealthAccumulator(180, new Date('2026-11-01T12:00:00'));
  const rec = (type, v, unit, { src = 'MyFitnessPal', d = '2026-10-29', h = '12' } = {}) => `<Record type="HKQuantityTypeIdentifier${type}" sourceName="${src}" unit="${unit}" startDate="${d} ${h}:00:00 +0100" endDate="${d} ${h}:00:00 +0100" value="${v}"/>`;
  const read = (...ls) => { const a = acc(); ls.forEach(l => a.line(' ' + l)); return a.result().days; };
  assert.deepEqual(Object.fromEntries(Object.entries(DIET).map(([k, x]) => [k, `Dietary${x.hk}:${x.unit}`])), { fi: 'DietaryFiber:g', su: 'DietarySugar:g', sf: 'DietaryFatSaturated:g', na: 'DietarySodium:mg', k: 'DietaryPotassium:mg', ca: 'DietaryCalcium:mg', fe: 'DietaryIron:mg', vc: 'DietaryVitaminC:mg' });
  /* every field, in grams and in milligrams, ends in its own unit */
  const val = { fi: 21.4, su: 62.3, sf: 18.9, na: 2310, k: 3120, ca: 905, fe: 12.4, vc: 84 };
  for (const [k, x] of Object.entries(DIET)) for (const u of ['g', 'mg', 'mcg', 'kg']) {
    const got = read(rec('Dietary' + x.hk, toMass(val[k], x.unit, u), u))['2026-10-29'][k]; assert.ok(Math.abs(got - val[k]) < 0.051, `${x.hk} in ${u}: ${got}`);
  }
  assert.equal(read(rec('DietarySodium', 2, 'cup')).hasOwnProperty('2026-10-29'), false, 'an unknown unit is left out, not guessed');
  /* meals of a day add up; mixed units within a day too */
  assert.equal(read(rec('DietaryFiber', 8.2, 'g', { h: '08' }), rec('DietaryFiber', 9, 'g'), rec('DietaryFiber', 4000, 'mg', { h: '19' }))['2026-10-29'].fi, 21.2);
  assert.equal(read(rec('DietarySodium', 1.1, 'g'), rec('DietarySodium', 900, 'mg', { h: '19' }))['2026-10-29'].na, 2000);
  /* two apps that wrote the same day: the larger total, never their sum */
  for (const [k, x] of Object.entries(DIET)) assert.equal(read(rec('Dietary' + x.hk, 10, x.unit), rec('Dietary' + x.hk, 6, x.unit, { h: '19' }), rec('Dietary' + x.hk, 14, x.unit, { src: 'Other app' }))['2026-10-29'][k], 16, k);
  /* missing stays missing; a total of 0 is unknown, not a fact */
  const d = read(rec('DietaryEnergyConsumed', 2100, 'kcal'), rec('DietaryFiber', 0, 'g'))['2026-10-29']; assert.equal(d.kcal, 2100); for (const k of Object.keys(DIET)) assert.equal(k in d, false, k);
  /* a food saved as one correlation: its records are written inside it and again at the top level, and count once */
  const food = [rec('DietaryEnergyConsumed', 500, 'kcal'), rec('DietaryFiber', 9, 'g'), rec('DietaryCarbohydrates', 60, 'g')], cor = ['<Correlation type="HKCorrelationTypeIdentifierFood" sourceName="Food app" startDate="2026-10-29 12:00:00 +0100">', ...food, '</Correlation>'];
  for (const ls of [[...food, ...cor], cor, [cor.join('') + food.join('')]]) { const x = read(...ls)['2026-10-29']; assert.equal(x.kcal, 500); assert.equal(x.fi, 9); assert.equal(x.c, 60); }
  assert.equal(read(...cor, rec('DietaryFiber', 9, 'g'), rec('DietaryFiber', 7, 'g', { h: '20' }))['2026-10-29'].fi, 16); // another meal saved on its own

  /* Shortcut: all eight optional sections, blocks of dates and values */
  const D = ['2026-10-28', '2026-10-29'], sec = (n, ...v) => `@${n}\n${D.map(x => x + 'T00:00:00+01:00').join('\n')}\n${v.join('\n')}`;
  const all = parseShortcut(['FORGE1', sec('kcal', '2.410', '2.380'), sec('fiber', '18,4', '22'), sec('sugar', '61', '70,2'), sec('satfat', '19', '22'), sec('sodium', '2.310', '2.845,6'), sec('potassium', '3100', '2900'), sec('calcium', '905', '1.020'), sec('iron', '11,2', '12'), sec('vitaminc', '84', '85.125')].join('\n')).days;
  assert.deepEqual(all[D[0]], { kcal: 2410, fi: 18.4, su: 61, sf: 19, na: 2310, k: 3100, ca: 905, fe: 11.2, vc: 84 }); assert.deepEqual(all[D[1]], { kcal: 2380, fi: 22, su: 70.2, sf: 22, na: 2845.6, k: 2900, ca: 1020, fe: 12, vc: 85.1 });
  /* the unit behind the value, or in the label */
  const u = parseShortcut(`@sodium\n${D.join('\n')}\n2.3 g\n2100 mg\n@iron g\n${D.join('\n')}\n0.012\n0,0141\n@vitaminc (mg)\n${D.join('\n')}\n80\n95\n@fibre mg\n2026-10-28;18400`).days;
  assert.equal(u[D[0]].na, 2300); assert.equal(u[D[1]].na, 2100); assert.equal(u[D[0]].fe, 12); assert.equal(u[D[1]].fe, 14.1); assert.equal(u[D[0]].vc, 80); assert.equal(u[D[0]].fi, 18.4);
  /* a whole section of sodium in grams without any unit: read as grams, since nobody eats 3 mg a day */
  const g = parseShortcut('@sodium\n2026-10-27\n2026-10-28\n2026-10-29\n2.31\n3.102\n1.98').days; assert.deepEqual([g['2026-10-27'].na, g[D[0]].na, g[D[1]].na], [2310, 3102, 1980]);
  /* no value, 0 or an unreadable unit: no entry */
  assert.deepEqual(parseShortcut(`@fiber\n${D.join('\n')}\n0\n19`).days, { '2026-10-29': { fi: 19 } });
  /* the new labels alone are a valid payload; @fat is still fat */
  assert.equal(parseShortcut('@fiber\n2026-10-29\n20').days['2026-10-29'].fi, 20); const f = parseShortcut('@fat\n2026-10-29\n70\n@satfat\n2026-10-29\n21').days['2026-10-29']; assert.deepEqual(f, { f: 70, sf: 21 });
  /* an old payload gives exactly the old fields */
  const old = parseShortcut(payload).days; assert.deepEqual(old, { '2026-10-28': { steps: 9512, kcal: 2810 }, '2026-10-29': { steps: 11204, kcal: 3050, w: 92.6, bf: 18.3 } });
}
console.log('health import tests passed');
