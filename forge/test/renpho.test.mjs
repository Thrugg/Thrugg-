/* node forge/test/renpho.test.mjs — Renpho CSV import and the Renpho / Apple Health / typed source rules (synthetic data). */
import assert from 'node:assert/strict';
import { parseRenphoCsv, mergeRenpho, mergeLogs, bodySource, renphoStats } from '../js/renpho.js';
import * as C from '../js/calc.js';

const H = 'No.,Date,Time,Weight(kg),BMI,Body Fat Percentage(%),Body Fat Mass(kg),Muscle Percentage(%),Muscle Mass(kg),Skeletal Muscle Percentage(%),Skeletal Muscle Mass(kg),Bone Percentage(%),Bone Mass(kg),Protein Percentage(%),Protein Mass(kg),Body Water Percentage(%),Body Water Mass(kg),Fat-Free Mass(kg),Subcutaneous Fat(%),Visceral Fat,BMR(kcal),Metabolic Age,WHR (Waist-to-Hip Ratio),Optimal Weight(kg),Weight Level,Body Type,Target to optimal weight(kg),Target to optimal muscle mass(kg),Target to optimal fat mass(kg),Remarks';
const row = (n, d, t, w, bf) => { const fm = +(w * bf / 100).toFixed(2), ffm = +(w - fm).toFixed(2), bone = +(w * 0.041).toFixed(2); return [n, d, t, w.toFixed(2), (w / 1.8 ** 2).toFixed(1), bf, fm, 77, (ffm - bone).toFixed(2), 52.5, 40, 4.1, bone, 18.5, 14, 58.7, 46, ffm, 15.4, 9, Math.round(370 + 21.6 * ffm), 31, '--', '--', '--', '--', '--', '--', '--', '"note, with comma"'].join(','); };
// 30 days, body fat a fixed function of weight (like a typical scale), one duplicate day, one later reading that day
const lines = [H]; let n = 1;
for (let i = 29; i >= 0; i--) { const d = C.addDays('2026-10-01', i), w = 80 + Math.sin(i / 3) * 1.2 - i * 0.02, bf = +(15 + (w - 80) * 0.35).toFixed(1); lines.push(row(n++, d.replace(/-/g, '.'), '07:1' + (i % 10) + ':00', w, bf)); }
lines.push(row(n++, '2026.10.05', '06:30:00', 79.0, 14.6), row(n++, '2026.10.05', '19:45:00', 81.5, 15.5));
const p = parseRenphoCsv(lines.join('\n'));
assert.equal(p.first, '2026-10-01'); assert.equal(p.last, '2026-10-30'); assert.equal(p.days, 30); assert.equal(p.readings, 32); assert.equal(p.dupes, 2);
assert.equal(p.rows['2026-10-05'].w, 79.0, 'earliest reading of the day wins'); assert.equal(p.rows['2026-10-05'].n, 3);
assert.equal(p.rows['2026-10-05'].whr, undefined, '"--" is empty'); assert.ok(Math.abs(p.heightCm - 180) < 0.6, 'height from BMI');
assert.equal(p.unit, 'kg');

// semicolon + decimal comma export, dates day-first, pounds
const lb = 'Date;Time;Weight(lb);Body Fat Percentage(%);Fat-Free Mass(lb)\n31.10.2026;07:00;176,4;15,2;149,6\n01.11.2026;7:05 AM;175,9;15,1;149,3\n';
const q = parseRenphoCsv(lb);
assert.equal(q.first, '2026-10-31'); assert.ok(Math.abs(q.rows['2026-10-31'].w - 80.01) < 0.01, 'lb → kg'); assert.equal(q.rows['2026-11-01'].bf, 15.1); assert.equal(q.unit, 'lb');
assert.throws(() => parseRenphoCsv('a,b\n1,2'), e => e.code === 'columns');

// re-import: readings inside the new file's period are replaced (deleted ones disappear), outside kept
const stored = { rows: { '2026-09-20': { w: 81 }, '2026-10-02': { w: 99 }, '2026-10-03': { w: 98 } } };
const newer = parseRenphoCsv([H, row(1, '2026.10.02', '07:00:00', 80.4, 15.1), row(2, '2026.10.04', '07:00:00', 80.2, 15.0)].join('\n'));
const merged = mergeRenpho(stored, newer);
assert.deepEqual(Object.keys(merged).sort(), ['2026-09-20', '2026-10-02', '2026-10-04']); assert.equal(merged['2026-10-02'].w, 80.4);

// source rules
const logs = {
  '2026-09-25': { w: 82.0, bf: 21 },                       // Apple Health before the first Renpho day: kept as history
  '2026-10-01': { w: 80.9, bf: 22, steps: 12000 },         // Health on a Renpho day: Renpho weight and fat, Health steps
  '2026-10-07': { kcal: 2800, p: 180, m: ['kcal'] },       // typed calories
  '2026-10-31': { w: 80.1, steps: 9000, kcal: 2500 },      // Health weight on a day without Renpho reading: ignored
  '2026-11-02': { w: 79.8, m: ['w'] }                      // typed weight on a day without reading: kept
};
const R = { rows: p.rows };
const L = mergeLogs(logs, R, 'renpho');
assert.deepEqual(L['2026-09-25']._s, { w: 'health', bf: 'health' });
assert.equal(L['2026-10-01'].w, p.rows['2026-10-01'].w); assert.equal(L['2026-10-01']._s.w, 'renpho'); assert.equal(L['2026-10-01']._s.bf, 'renpho'); assert.equal(L['2026-10-01'].steps, 12000); assert.equal(L['2026-10-01']._s.steps, 'health');
assert.equal(L['2026-10-07'].w, p.rows['2026-10-07'].w, 'Renpho-only day appears'); assert.equal(L['2026-10-07']._s.kcal, 'manual');
assert.equal(L['2026-10-31'].w, undefined, 'Health weight inside the Renpho period is ignored'); assert.equal(L['2026-10-31'].steps, 9000);
assert.equal(L['2026-11-02'].w, 79.8); assert.equal(L['2026-11-02']._s.w, 'manual');
const LH = mergeLogs(logs, R, 'health');
assert.equal(LH['2026-10-31'].w, 80.1, 'Apple Health mode keeps Health weights'); assert.equal(LH['2026-10-07'].w, undefined, 'no Renpho values in Apple Health mode');
assert.equal(bodySource({ body: { source: 'auto' }, renpho: { rows: {} } }), 'health'); assert.equal(bodySource({ body: { source: 'auto' }, renpho: R }), 'renpho'); assert.equal(bodySource({ body: { source: 'health' }, renpho: R }), 'health');
// raw logs untouched (merge is read-only)
assert.equal(logs['2026-10-31'].w, 80.1);

// the engine runs on the merged view: one weight per day, all from one scale inside the Renpho period
const series = C.trendSeries(Object.entries(L).filter(([, v]) => v.w > 0).map(([date, v]) => ({ date, w: v.w })));
assert.equal(series.length, 32); // 30 Renpho days + 1 Health day before + 1 typed day after
const st = renphoStats(p.rows);
assert.equal(st.last, '2026-10-30'); assert.ok(st.rWeightFat > 0.95, 'lockstep detected'); assert.ok(Math.abs(st.fatPerKg + st.lostSplit - 1) < 0.02, 'fat + fat-free split sums to 1');
// DEXA calibration: only Renpho readings within 7 days of the scan count
import('../js/renpho.js').then(({ dxaCalibration }) => {
  const rowsC = { '2026-12-27': { bf: 18.9, ffm: 77.0 }, '2026-12-29': { bf: 18.7, ffm: 77.1 }, '2027-01-20': { bf: 18.0 } };
  const cal = dxaCalibration(rowsC, [{ method: 'dxa', date: '2026-12-28', bf: 16.8, lean: 74.0, bmc: 3.5 }, { method: 'dxa', date: '2025-03-10', bf: 15.0 }]);
  assert.ok(Math.abs(cal.offset - (16.8 - 18.8)) < 1e-9); assert.equal(cal.n, 2); assert.ok(Math.abs(cal.ffmGap - (77.05 - 77.5)) < 1e-9);
  assert.equal(dxaCalibration({ '2025-04-20': { bf: 17.0 } }, [{ method: 'dxa', date: '2025-03-10', bf: 15.0 }]), null, '41 days apart: not used');
  // the correction ages: ±3.5 points for 90 days, back to an uncalibrated ±6 after a year
  const scan = [{ method: 'dxa', date: '2026-12-28', bf: 16.8 }], rr = { '2026-12-28': { bf: 18.6 } };
  assert.equal(dxaCalibration(rr, scan, 7, '2027-02-01').sd, 3.5); assert.equal(dxaCalibration(rr, scan, 7, '2028-01-15').sd, 6);
  const mid = dxaCalibration(rr, scan, 7, '2027-08-10'); assert.ok(mid.sd > 4.5 && mid.sd < 5.3, 'widening in between: ' + mid.sd); assert.ok(Math.abs(mid.offset + 1.8) < 1e-9, 'the offset itself is kept');
  console.log('renpho tests passed');
});

import('../js/renpho.js').then(({ bfHistory }) => {
  // body-fat history: trend, weekly means, changes, fat/lean split and DEXA shift
  {
    assert.equal(bfHistory({}), null);
    const L = {};
    // 120 days, body fat falling 0.02 point a day with ±1 point water noise, weight falling 0.05 kg a day
    for (let i = 0; i < 120; i++) {
      const d = new Date(Date.UTC(2026, 6, 1) + i * 864e5).toISOString().slice(0, 10);
      L[d] = { bf: 22 - 0.02 * i + (i % 2 ? 1 : -1), w: 85 - 0.05 * i, _s: { bf: 'renpho', w: 'renpho' } };
    }
    L['2026-07-03']._s.bf = 'manual';
    const H = bfHistory(L);
    assert.equal(H.pts.length, 120);
    assert.equal(H.counts.renpho, 119); assert.equal(H.counts.manual, 1);
    assert.ok(Math.abs(H.ch30.bf + 0.6) < 0.25, `30-day change ${H.ch30.bf}`);
    assert.ok(Math.abs(H.ch90.bf + 1.8) < 0.3, `90-day change ${H.ch90.bf}`);
    assert.equal(H.ch365, null);
    assert.ok(H.ratePerWeek < -0.05 && H.ratePerWeek > -0.3, `rate ${H.ratePerWeek}`);
    assert.ok(H.ch90.fm < 0 && Math.abs(H.ch90.fm + H.ch90.lean - (H.last.wTrend - H.pts.find(p => p.d === H.ch90.from).wTrend)) < 1e-9);
    // the smoothed line swings far less than the raw readings
    const sw = a => Math.max(...a.slice(-14).map((v, i, x) => i ? Math.abs(v - x[i - 1]) : 0));
    assert.ok(sw(H.pts.map(p => p.trend)) < 0.5 * sw(H.pts.map(p => p.bf)));
    assert.ok(H.weeks.length >= 17 && H.weeks.every(w => w.n >= 1 && w.n <= 7));
    assert.equal(new Date(H.weeks[1].start + 'T00:00:00Z').getUTCDay(), 1, 'weeks start on Monday');
    // DEXA offset shifts scale readings only
    const S2 = bfHistory(L, { offset: 2 });
    assert.ok(Math.abs(S2.pts[5].bf - H.pts[5].bf - 2) < 1e-9);
    assert.equal(S2.pts.find(p => p.d === '2026-07-03').bf, H.pts.find(p => p.d === '2026-07-03').bf);
  }
  console.log('body-fat history ok');
});
