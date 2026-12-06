/* Forge — an invented athlete, so a new person can see every screen filled before typing anything.
   Nothing here describes a real person. Dates are counted back from today, so the example never goes stale.
   A seeded random generator keeps the example identical from one opening to the next. */
import { today, addDays } from './calc.js';

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const gauss = r => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const r1 = v => Math.round(v * 10) / 10;

export function demoState(td = today(), lang = 'en') {
  const r = rng(20261206), days = 126, logs = {};
  const start = addDays(td, -days + 1), applied = addDays(td, -84);
  /* twelve weeks of a 0.5 %/week cut after six weeks at maintenance: about 86.4 kg down to 82.6 kg */
  for (let i = 0; i < days; i++) {
    const d = addDays(start, i), cut = i >= days - 84, k = cut ? (i - (days - 84)) / 84 : 0;
    const trend = 86.4 - 0.15 * (i / 42) - 3.6 * k, wd = new Date(d + 'T12:00:00Z').getUTCDay();
    const L = {};
    if (r() < 0.86) L.w = r1(trend + gauss(r) * 0.42 + (wd === 1 ? 0.35 : 0));
    if (r() < 0.9) L.kcal = Math.round((cut ? 2390 : 2900) + gauss(r) * 190 + (wd === 6 ? 380 : 0));
    if (L.kcal) { L.p = Math.round(172 + gauss(r) * 14); L.f = Math.round(70 + gauss(r) * 8); L.c = Math.max(80, Math.round((L.kcal - L.p * 4 - L.f * 9) / 4)); }
    L.steps = Math.max(3500, Math.round(9600 + gauss(r) * 2600 - (wd === 0 ? 2500 : 0)));
    L.rhr = Math.round(53 - 2 * k + gauss(r) * 1.8);
    L.hrv = Math.round(68 + 6 * k + gauss(r) * 9);
    L._s = Object.fromEntries(Object.keys(L).map(key => [key, 'health']));
    logs[d] = L;
  }
  /* today is half-way through: breakfast and lunch logged, steps still climbing */
  logs[td] = { w: r1(82.6 + gauss(r) * 0.2), kcal: 1310, p: 104, c: 128, f: 36, steps: 5840, rhr: 51, hrv: 74 };
  logs[td]._s = Object.fromEntries(Object.keys(logs[td]).map(key => [key, 'health']));
  const tapes = [0, 28, 56, 84, 112].map((o, j) => ({ id: 'dt' + j, date: addDays(start, o + 6), neck: 39.5 - j * 0.1, waist: r1(87.5 - j * 1.15), hip: r1(99 - j * 0.6), chest: r1(106 - j * 0.3), arm: r1(38.5 - j * 0.1), thigh: r1(60 - j * 0.3) }));
  const scans = [{ id: 'ds0', date: addDays(td, -24), method: 'dxa', bf: 15.4, weight: 83.4, lean: 67.1, bmc: 3.4, alm: 31.2, vat: 420 }];
  const pr = (id, event, ago, x) => ({ id, event, date: addDays(td, -ago), ...x });
  const prs = [
    pr('p1', 'bench', 200, { weight: 105, reps: 3, rir: 0, bw: 85.5 }), pr('p2', 'bench', 18, { weight: 110, reps: 3, rir: 1, bw: 83.0 }),
    pr('p3', 'squat', 33, { weight: 150, reps: 3, rir: 1, bw: 83.8 }), pr('p4', 'deadlift', 47, { weight: 185, reps: 3, rir: 1, bw: 84.2 }),
    pr('p5', 'ohp', 61, { weight: 70, reps: 3, rir: 0, bw: 84.6 }), pr('p6', 'sprint100', 75, { time: 11.92, timing: 'electronic', wind: 1.1 }),
    pr('p7', 'sprint60', 404, { time: 7.48, timing: 'electronic', wind: 0 }), pr('p8', 'row500', 39, { time: 91.4 }),
    pr('p9', 'vjump', 54, { cm: 61, method: 'mat' }), pr('p10', 'pullups', 26, { reps: 17, bw: 83.4 }),
    pr('p11', 'vo2', 12, { method: 'watch', value: 53 }), pr('p12', 'run10k', 96, { time: 2615 }), pr('p13', 'grip', 40, { kg: 57 })
  ];
  return {
    v: 2, demo: true,
    profile: { lang, units: 'metric', name: '', sex: 'm', dob: addDays(td, -Math.round(31.4 * 365.25)), cm: 183, variant: 'classic', onboarded: true },
    safety: { under18: false, preg: false, ed: false, med: false },
    activity: { stepsAvg: 9200, stepsInc: true, flights: 6, strideCm: null, occupation: 'desk', sleepH: 7.5, years: 6, walkSpeed: 1.36,
      workouts: [{ type: 'strength', minutes: 70, perWeek: 4, intensity: 'moderate' }, { type: 'sprint', minutes: 50, perWeek: 2, intensity: 'vigorous' }, { type: 'run', minutes: 40, perWeek: 1, intensity: 'moderate', paceKmh: 11.5 }, { type: 'padel', minutes: 90, perWeek: 1, intensity: 'moderate' }] },
    body: { source: 'auto' }, renpho: { rows: {}, imported: null, file: null, height: null },
    plan: { mode: 'cut', ratePct: 0.5, fatPct: 25, meals: 4, customKcal: null, applied, goalKg: 80 },
    logs, tapes, scans, photos: [], prs, vitals: [{ id: 'dv0', date: addDays(td, -40), grip: 57, stance: 10 }], rivals: [],
    health: { last: addDays(td, -1) }, meta: { created: addDays(td, -days + 1), seen: null, syncConsent: false, checkin: null }
  };
}
