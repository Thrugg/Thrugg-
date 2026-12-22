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
// DEXA calibration: only Renpho readings within 7 days of the scan count (invented numbers throughout)
import('../js/renpho.js').then(R => {
  const near = (a, b, e = 1e-9, m = '') => assert.ok(Math.abs(a - b) < e, `${m} ${a} vs ${b}`);
  /* point-offset fallback: readings with body fat only (no weight, no fat-mass column) */
  const rowsC = { '2026-12-27': { bf: 18.9, ffm: 77.0 }, '2026-12-29': { bf: 18.7, ffm: 77.1 }, '2027-01-20': { bf: 18.0 } };
  const cal = R.dxaCalibration(rowsC, [{ method: 'dxa', date: '2026-12-28', bf: 16.8, lean: 74.0, bmc: 3.5 }, { method: 'dxa', date: '2025-03-10', bf: 15.0 }]);
  near(cal.offset, 16.8 - 18.8); assert.equal(cal.n, 2); near(cal.ffmGap, 77.05 - 77.5); assert.equal(cal.mode, 'pct'); assert.equal(cal.bias, null);
  assert.equal(R.dxaCalibration({ '2025-04-20': { bf: 17.0 } }, [{ method: 'dxa', date: '2025-03-10', bf: 15.0 }]), null, '41 days apart: not used');

  /* fat-mass bias: mean scale fat mass near the scan minus DEXA fat mass (scan mass × bf) */
  const scan = { method: 'dxa', date: '2026-12-10', bf: 14.0, lean: 70.0, bmc: 3.3, weight: 86.9 };
  const P = R.scanParts(scan); near(P.ffm, 73.3, 1e-9, 'DEXA FFM = lean + BMC'); near(P.mass, 73.3 / 0.86); near(P.fm, P.mass * 0.14);
  const rows = {
    '2026-12-07': { w: 86.4, bf: 19.4, fm: 16.76, ffm: 69.6 }, '2026-12-09': { w: 86.6, bf: 19.0, fm: 16.45, ffm: 70.1 },
    '2026-12-10': { w: 86.5, bf: 19.2 }, // no fat-mass column: weight × bf
    '2026-12-20': { w: 86.0, bf: 19.0, fm: 16.34, ffm: 69.7 }, '2026-12-22': { w: 85.8, bf: 18.8, fm: 16.13, ffm: 69.7 }
  };
  const frozen = JSON.stringify(rows);
  const c = R.dxaCalibration(rows, [scan], 7, '2026-12-22');
  assert.equal(c.mode, 'fm'); assert.equal(c.n, 3);
  const meanFm = (16.76 + 16.45 + 86.5 * 0.192) / 3; near(c.bias, meanFm - P.fm, 1e-9, 'bias');
  near(c.massOff, P.mass - (86.4 + 86.6 + 86.5) / 3, 1e-9, 'mass offset');
  assert.equal(R.readingFm({ w: 80, bf: 20 }), 16); assert.equal(R.readingFm({ fm: 15.5, w: 80, bf: 20 }), 15.5); assert.equal(R.readingFm({ bf: 20 }), null);

  /* daily estimate from 7-day medians; at the anchor it reproduces the scan's own fat-free mass */
  const e = R.compAt(rows, c.anchors, '2026-12-22');
  const fmMed = (16.34 + 16.13) / 2, wMed = (86.0 + 85.8) / 2, mass = wMed + c.massOff;
  near(e.fm, fmMed - c.bias, 1e-9, 'corrected fat mass'); near(e.bf, 100 * e.fm / mass, 1e-9, 'bf = corrected fm ÷ weight');
  near(e.ffm, mass - e.fm, 1e-9, 'FFM = weight − corrected fat mass'); near(e.lean, e.ffm - 3.3, 1e-9, 'lean = FFM − BMC from the scan');
  assert.equal(e.phase, 'post'); assert.equal(e.n, 2);
  const flat = { '2026-12-10': { w: 86.5, bf: 19.2, fm: 16.608 } }, cf = R.dxaCalibration(flat, [scan]), at = R.compAt(flat, cf.anchors, '2026-12-10');
  near(at.ffm, P.ffm, 1e-9, 'anchor reproduces DEXA FFM'); near(at.bf, 14.0, 1e-9, 'anchor reproduces DEXA bf'); near(at.lean, 70.0, 1e-9);
  /* the FFM fed to the metabolism equations rises with the correction: the scale's own FFM is ~3 kg low here */
  assert.ok(at.ffm - flat['2026-12-10'].w * (1 - 0.192) > 3);
  assert.equal(JSON.stringify(rows), frozen, 'raw readings are never modified');

  /* the band: DEXA ±1.5 and the scale readings behind the bias, then time and, above all, weight moved since the scan */
  near(c.anchors[0].sd0, 100 * Math.sqrt((P.mass / 100) ** 2 * (1.5 ** 2 + 1 / 3)) / P.mass, 1e-9, 'anchor uncertainty');
  near(R.bandSd(0), 1.5); assert.ok(R.bandSd(30.44 * 12) > R.bandSd(30.44 * 6)); near(R.bandSd(0, { dW: 8, mass: 80 }), Math.hypot(1.5, 3)); assert.ok(R.bandSd(0, { pre: true }) > R.bandSd(0));
  const sdAt = (days, w, n, pre) => R.bandSd(days, { base: c.anchors[0].sd0, dW: w - c.anchors[0].renphoW, mass: P.mass, perKg: c.anchors[0].perKg, n, pre });
  near(e.sd, sdAt(12, wMed, 2)); near(c.sd, e.sd, 1e-9, 'the calibration reports the band of today'); near(e.hi - e.lo, 2 * e.sd);
  const old = { ...rows, '2027-06-10': { w: 85, bf: 18.5, fm: 15.73 } }, e6 = R.compAt(old, c.anchors, '2027-06-10');
  near(e6.sd, sdAt(182, 85, 1), 1e-9, 'six months on'); assert.ok(R.compAt({ ...rows, '2027-06-10': { w: 78, bf: 16, fm: 12.5 } }, c.anchors, '2027-06-10').sd > e6.sd + 1, '8 kg lighter: much less sure');
  near(e6.ffmSd, e6.mass * e6.sd / 100, 1e-9, 'FFM band in kg follows the bf band');

  /* backcast before the anchor: labelled pre, wider band; the series covers every reading */
  const hist = { '2026-09-01': { w: 88, bf: 21.0, fm: 18.48 }, ...rows };
  const S = R.compSeries(hist, R.dxaAnchors(hist, [scan]));
  assert.equal(S.length, 6); assert.equal(S[0].phase, 'pre'); near(S[0].sd, sdAt(100, 88, 1, true)); assert.ok(S[0].sd > sdAt(100, 88, 1));
  near(S[0].fm, 18.48 - c.bias, 1e-9, 'backcast uses the same bias');

  /* re-anchoring: a second DEXA reports the drift of the previous calibration, then takes over */
  const scan2 = { method: 'dxa', date: '2027-03-10', bf: 13.0, lean: 70.5, bmc: 3.3 }, P2 = R.scanParts(scan2);
  const rows2 = { ...rows, '2027-03-08': { w: 85.0, bf: 18.0, fm: 15.30 }, '2027-03-10': { w: 85.2, bf: 18.2, fm: 15.51 }, '2027-04-10': { w: 84.6, bf: 17.8, fm: 15.06 } };
  const c2 = R.dxaCalibration(rows2, [scan, scan2]);
  assert.equal(c2.anchors.length, 2); assert.equal(c2.dxaDate, '2027-03-10');
  const before = R.compAt(rows2, c2.anchors.slice(0, 1), '2027-03-10');
  assert.ok(c2.drift && c2.drift.prev === '2026-12-10'); near(c2.drift.est, before.bf); near(c2.drift.d, 13.0 - before.bf); near(c2.drift.dFm, P2.fm - before.fm);
  assert.equal(c2.drift.within, Math.abs(13.0 - before.bf) <= 1.645 * Math.hypot(before.sd, 1.5));
  const [k1, k2] = c2.anchors, after = R.compAt(rows2, c2.anchors, '2027-04-10');
  near(after.fm, 15.06 - (k2.bias + k2.slope * (84.6 - k2.renphoW)), 1e-9, 'bias and slope after the new scan');
  /* the new scan is weighed against what the last one predicted, not swallowed whole */
  assert.ok(k2.bias > Math.min(k1.bias, k2.biasRaw) && k2.bias < Math.max(k1.bias, k2.biasRaw)); assert.ok(k2.sd0 < k1.sd0, 'two scans are surer than one'); near(k1.bias, k1.biasRaw);
  /* between two scans the bias moves linearly from one to the other */
  const mid = R.compAt(rows2, c2.anchors, '2026-12-22'), f = 12 / 90;
  near(mid.fm, (16.34 + 16.13) / 2 - (c2.anchors[0].bias + (c2.anchors[1].bias - c2.anchors[0].bias) * f), 1e-9, 'interpolated bias'); assert.equal(mid.phase, 'between');
  /* a scale that books 0.3 kg of false fat per kg of weight: the slope is learned over several scans */
  {
    const S = [], R3 = {}; let w = 85, f = 12;
    for (const [d, dw] of [['2026-03-01', 0], ['2026-09-01', 6], ['2027-03-01', -6], ['2027-09-01', 6]]) { w += dw; f += 0.4 * dw; S.push({ method: 'dxa', date: d, bf: 100 * f / w, lean: w - f - 3.3, bmc: 3.3 }); R3[d] = { w, fm: f + 5 + 0.3 * (w - 85), bf: 100 * (f + 5 + 0.3 * (w - 85)) / w }; }
    const A = R.dxaAnchors(R3, S); assert.equal(A[0].slope, 0); assert.ok(A[3].slope > 0.1 && A[3].slope <= 0.3, String(A[3].slope)); assert.ok(A[3].perKg < A[0].perKg);
  }
  /* the audit's scenarios: a year of cutting or bulking with a scale that misreads the change stays within about 1.2 SD */
  for (const [dW, real, seen] of [[6, 0.4, 0.7], [6, 0.4, 0.9], [-8, 0.85, 0.5], [-8, 0.85, 0.7]]) {
    const w0 = P.mass, f0 = P.fm + 5, rr = { '2026-12-10': { w: w0, fm: f0, bf: 100 * f0 / w0 }, '2027-06-10': { w: w0 + dW, fm: f0 + seen * dW, bf: 100 * (f0 + seen * dW) / (w0 + dW) } };
    const x = R.compAt(rr, R.dxaAnchors(rr, [scan]), '2027-06-10'), truth = 100 * (P.fm + real * dW) / (w0 + dW);
    assert.ok(Math.abs(x.bf - truth) < 1.2 * x.sd, `${dW} kg: off by ${x.bf - truth}, band ${x.sd}`);
    assert.equal(R.dxaCalibration(rr, [scan]).rescan.k, 'kg');
  }
  assert.equal(c.rescan, null);
  /* the fat mass printed on the report beats the rounded percentage; parts that do not add up are flagged */
  const q = R.scanParts({ method: 'dxa', date: '2026-12-10', bf: 14.0, fm: 11.8, lean: 70.0, bmc: 3.3 }); near(q.mass, 85.1); near(q.bf, 100 * 11.8 / 85.1); near(q.fm, 11.8);
  assert.equal(R.scanCheck({ bf: 14.0, fm: 11.93, lean: 70, bmc: 3.3 }).ok, true); assert.equal(R.scanCheck({ bf: 14.0, fm: 11.4, lean: 70, bmc: 3.3 }).ok, false); assert.equal(R.scanCheck({ bf: 14, lean: 70 }), null);
  /* tape against scale: compares changes, not levels */
  { const est = { phase: 'post', date: '2027-04-10', bf: 18 }, an = c.anchors[0], T = v => [{ date: '2026-12-12', v: 16 }, { date: '2027-04-08', v }];
    assert.equal(R.tapeCheck(T(19.5), an, est, x => x.v).flag, false); assert.equal(R.tapeCheck(T(15), an, est, x => x.v).flag, true); assert.equal(R.tapeCheck(T(15).slice(1), an, est, x => x.v), null); }
  /* RMR follows the calibrated fat-free mass: with full trust (band ≤ 4 points) the FFM equations hold three quarters
     of the trained ensemble (Tinsley 25.9, ten Haaf 22.771, Cunningham 22 kcal per kg, a quarter each) */
  import('../js/calc.js').then(C => {
    const base = { sex: 'm', kg: 90, cm: 180, age: 32, trained: true, bfSd: 1.0 };
    const d = C.rmrEnsemble({ ...base, ffm: 78.0 }).value - C.rmrEnsemble({ ...base, ffm: 74.4 }).value;
    near(d, 0.25 * (25.9 + 22.771 + 22) * 3.6, 1e-6, 'RMR gain'); assert.ok(d > 60 && d < 70);
    console.log('renpho tests passed');
  });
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
    // DEXA-anchored estimates replace scale readings, keep the raw value and carry the band
    const corr = new Map([['2026-07-10', { bf: 15.0, sd: 1.2, phase: 'post' }]]);
    const S3 = bfHistory(L, { corr }), q = S3.pts.find(p => p.d === '2026-07-10');
    assert.equal(q.bf, 15.0); assert.equal(q.raw, L['2026-07-10'].bf); assert.equal(q.sd, 1.2); assert.equal(q.phase, 'post');
    assert.equal(S3.pts.find(p => p.d === '2026-07-11').bf, H.pts.find(p => p.d === '2026-07-11').bf, 'other days untouched');
  }
  console.log('body-fat history ok');
});
