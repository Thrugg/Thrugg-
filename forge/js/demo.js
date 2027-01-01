/* Forge — an invented athlete, so a new person can see every screen filled before typing anything.
   Nothing here describes a real person. Dates are counted back from today, so the example never goes stale.
   A seeded random generator keeps the example identical from one opening to the next. */
import { today, addDays } from './calc.js';
import { weekday } from './foundations.js';

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const gauss = r => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const r1 = v => Math.round(v * 10) / 10;

/* Foundations for the example: nutrients on the log days, a fibre ramp in its second step, plants, comfort, supplements and a panel with
   neutral names. Its own generator, so the rest of the example stays what it was. Invented, like everything here. */
function foundations(logs, td, lang) {
  const r = rng(20270101), fr = lang === 'fr', D = i => addDays(td, -i), S1 = D(30), S2 = D(12), src = L => { for (const k of ['fi', 'su', 'sf', 'na', 'k', 'ca', 'fe', 'vc']) if (L[k] != null) L._s[k] = 'health'; };
  for (let i = 125; i >= 0; i--) {
    const L = logs[D(i)]; if (!L?.kcal) continue; const k = L.kcal / 2400, base = i > 30 ? 15 : i > 12 ? 20 : 24.5;
    Object.assign(L, { fi: r1(Math.max(6, (base + gauss(r) * 3) * (i ? 1 : 0.5))), su: Math.round(64 * k + gauss(r) * 12), sf: Math.round(22 * k + gauss(r) * 4), na: Math.round((2500 + gauss(r) * 420) * k), k: Math.round((3000 + gauss(r) * 380) * k) });
    if (r() < 0.8) Object.assign(L, { ca: Math.round((860 + gauss(r) * 150) * k), fe: r1(Math.max(4, 12 * k + gauss(r) * 2)), vc: Math.round(Math.max(15, 88 + gauss(r) * 30)) });
    src(L);
  }
  const put = (i, x) => { const L = logs[D(i)]; for (const [k, v] of Object.entries(x)) if (v == null) { delete L[k]; delete L._s[k]; } else { L[k] = v; L._s[k] = 'health'; } };
  const full = { kcal: 2380, p: 168, c: 248, f: 72 };
  put(5, { ...full, fi: 71.5 });                                                        // an entry logged as 100 g instead of 10: flagged
  put(9, { kcal: 940, p: 62, c: 88, f: 36, fi: 7.2 });                                  // dinner never logged: partial
  put(16, { kcal: null, p: null, c: null, f: null, fi: null, su: null, sf: null, na: null, k: null, ca: null, fe: null, vc: null }); // no food log
  const pool = fr ? ['tomate', 'avoine', 'lentilles', 'épinards', 'pomme', 'oignon', 'carotte', 'poivron', 'pois chiches', 'myrtille', 'brocoli', 'noix', 'courgette', 'quinoa', 'banane', 'ail', 'champignon', 'poire']
    : ['tomato', 'oats', 'lentils', 'spinach', 'apple', 'onion', 'carrot', 'pepper', 'chickpeas', 'blueberry', 'broccoli', 'walnut', 'courgette', 'quinoa', 'banana', 'garlic', 'mushroom', 'pear'];
  const days = {}, taken = {};
  for (let i = 55; i >= 0; i--) {
    const x = {}, more = (55 - i) / 55;
    if (r() < 0.62) x.cf = Math.min(5, Math.max(2, Math.round(4.1 - (i <= 30 && i > 25 ? 1.1 : 0) + gauss(r) * 0.55)));
    if (x.cf) x.fl = x.cf <= 3 && r() < 0.6 ? ['bloat'] : x.cf >= 4 && r() < 0.5 ? ['fine'] : undefined;
    if (r() < 0.75) { x.veg = Math.max(0, Math.round(2.4 + 1.1 * more + gauss(r) * 0.9)); x.pl = [...new Set(Array.from({ length: 2 + Math.round(r() * (1.6 + 2 * more)) }, () => pool[Math.floor(r() * r() * pool.length)]))]; }
    for (const k of Object.keys(x)) if (x[k] === undefined) delete x[k];
    if (Object.keys(x).length) days[D(i)] = x;
    if (i) { const m = {}; if (r() < 0.9) m.da = r() < 0.9 ? 1 : 0; if ([1, 3, 5].includes(weekday(D(i))) && r() < 0.85) m.db = r() < 0.8 ? 1 : 0; if (Object.keys(m).length) taken[D(i)] = m; }
  }
  delete days[td];
  const nm = s => `${fr ? 'Complément d’exemple' : 'Example supplement'} ${s}`, every = [1, 2, 3, 4, 5, 6, 7];
  return {
    ramp: { on: true, paused: false, base: 15, target: 25, since: S2, manual: null, hist: [{ d: S1, g: 20, why: 'start' }, { d: S2, g: 25, why: 'up' }] },
    days, taken, snooze: {},
    sups: { da: { id: 'da', name: nm('A'), dose: '1', unit: fr ? 'dose' : 'scoop', why: '', time: 'any', days: every, start: D(90), review: null, test: null, state: 'active' }, db: { id: 'db', name: nm('B'), dose: '1', unit: fr ? 'gélule' : 'capsule', why: '', time: 'meal', days: [1, 3, 5], start: D(60), review: addDays(td, 40), test: 'dp', state: 'active' } },
    blood: { dp: { id: 'dp', date: D(74), name: fr ? 'Bilan d’exemple' : 'Example panel', next: addDays(td, 108), note: '', vals: [] } }
  };
}

export function demoState(td = today(), lang = 'en') {
  const r = rng(20261206), days = 126, logs = {}, trends = {};
  const start = addDays(td, -days + 1), applied = addDays(td, -84);
  /* twelve weeks of a 0.5 %/week cut after six weeks at maintenance: about 86.4 kg down to 82.6 kg */
  for (let i = 0; i < days; i++) {
    const d = addDays(start, i), cut = i >= days - 84, k = cut ? (i - (days - 84)) / 84 : 0;
    const trend = 86.4 - 0.15 * (i / 42) - 3.6 * k, wd = new Date(d + 'T12:00:00Z').getUTCDay();
    const L = {}; trends[d] = trend;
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
  const fnd = foundations(logs, td, lang);
  const tapes = [0, 28, 56, 84, 112].map((o, j) => ({ id: 'dt' + j, date: addDays(start, o + 6), neck: 39.5 - j * 0.1, waist: r1(87.5 - j * 1.15), hip: r1(99 - j * 0.6), chest: r1(106 - j * 0.3), arm: r1(38.5 - j * 0.1), thigh: r1(60 - j * 0.3) }));
  const scans = [{ id: 'ds0', date: addDays(td, -24), method: 'dxa', bf: 15.4, weight: 83.4, lean: 67.1, bmc: 3.4, alm: 31.2, vat: 420 }];
  /* a smart scale for the last ten weeks: it reads body fat about 4.5 points high, as bioimpedance does in muscular
     people, and swings with water; the DEXA above anchors it. True fat mass: 12.8 kg at 83.4 kg, three quarters of
     the weight change being fat. */
  const rows = {};
  for (const [d, L] of Object.entries(logs)) {
    if (d < addDays(td, -70) || !(L.w > 0)) continue;
    const fmTrue = 12.84 + 0.75 * ((trends[d] ?? L.w) - 83.4), bf = Math.round((100 * fmTrue / L.w + 4.5 + gauss(r) * 0.7) * 10) / 10;
    rows[d] = { t: '07:1' + (d.charCodeAt(9) % 10), w: L.w, bf, fm: r1(L.w * bf / 100), ffm: r1(L.w * (1 - bf / 100)) };
  }
  const pr = (id, event, ago, x) => ({ id, event, date: addDays(td, -ago), ...x });
  const prs = [
    pr('p1', 'bench', 200, { weight: 105, reps: 3, rir: 0, bw: 85.5 }), pr('p2', 'bench', 18, { weight: 110, reps: 3, rir: 1, bw: 83.0, att: 3, rested: true }),
    pr('p3', 'squat', 33, { weight: 150, reps: 3, rir: 1, bw: 83.8 }), pr('p4', 'deadlift', 47, { weight: 185, reps: 3, rir: 1, bw: 84.2 }),
    pr('p5', 'ohp', 61, { weight: 70, reps: 3, rir: 0, bw: 84.6 }), pr('p6', 'sprint100', 75, { time: 11.92, timing: 'electronic', wind: 1.1, surface: 'track', att: 2 }),
    pr('p7', 'sprint60', 404, { time: 7.48, timing: 'electronic', wind: 0 }), pr('p8', 'row500', 39, { time: 91.4 }),
    pr('p9', 'vjump', 54, { cm: 61, method: 'mat' }), pr('p10', 'pullups', 26, { reps: 17, bw: 83.4 }),
    pr('p11', 'vo2', 12, { method: 'watch', value: 53 }), pr('p12', 'run10k', 96, { time: 2615 }), pr('p13', 'grip', 40, { kg: 57 }),
    pr('p14', 'fly10', 30, { time: 0.98, timing: 'electronic', wind: 0.4, surface: 'track', att: 3, rested: true }),
    /* robustness screens: tracked only */
    pr('r1', 'hop', 20, { l: 205, r: 188 }), pr('r2', 'nordic', 20, { l: 345, r: 290 }), pr('r3', 'ankle', 20, { l: 12.5, r: 11.0 }), pr('r4', 'hip', 20, { irl: 38, irr: 31, erl: 45, err: 47 })
  ];
  /* two quarterly batteries, same conditions */
  const cond = { surface: 'indoor', timing: 'electronic', att: 3, rested: true };
  const bat = (b, ago, x) => Object.entries(x).forEach(([event, v], i) => prs.push({ id: `${b}${i}`, event, date: addDays(td, -ago), bat: b, cond, ...cond, ...v }));
  bat('qa', 98, { vjump: { cm: 53, method: 'mat' }, sljump: { cm: 246 }, sprint10: { time: 1.86 }, sprint30: { time: 4.36 }, fly10: { time: 1.01 }, cod505: { l: 2.46, r: 2.55 }, squat: { weight: 140, reps: 3, rir: 1, bw: 85.9 }, bench: { weight: 105, reps: 3, rir: 1, bw: 85.9 }, pullups: { reps: 14, bw: 85.9 }, pushups: { reps: 38, bw: 85.9 }, row2k: { time: 418 }, run5k: { time: 1330 } });
  bat('qb', 6, { vjump: { cm: 60, method: 'mat' }, sljump: { cm: 258 }, sprint10: { time: 1.82 }, sprint30: { time: 4.15 }, fly10: { time: 0.98 }, cod505: { l: 2.41, r: 2.47 }, squat: { weight: 150, reps: 3, rir: 1, bw: 82.8 }, bench: { weight: 107.5, reps: 3, rir: 1, bw: 82.8 }, pullups: { reps: 17, bw: 82.8 }, pushups: { reps: 41, bw: 82.8 }, row2k: { time: 409 }, run5k: { time: 1292 } });
  return {
    v: 2, demo: true,
    profile: { lang, units: 'metric', name: '', sex: 'm', dob: addDays(td, -Math.round(31.4 * 365.25)), cm: 183, variant: 'classic', onboarded: true },
    safety: { under18: false, preg: false, ed: false, med: false },
    activity: { stepsAvg: 9200, stepsInc: true, flights: 6, strideCm: null, occupation: 'desk', sleepH: 7.5, years: 6, walkSpeed: 1.36,
      workouts: [{ type: 'strength', minutes: 70, perWeek: 4, intensity: 'moderate' }, { type: 'sprint', minutes: 50, perWeek: 2, intensity: 'vigorous' }, { type: 'run', minutes: 40, perWeek: 1, intensity: 'moderate', paceKmh: 11.5 }, { type: 'padel', minutes: 90, perWeek: 1, intensity: 'moderate' }] },
    body: { source: 'auto' }, renpho: { rows, imported: addDays(td, -1), file: 'renpho-example.csv', height: null },
    plan: { mode: 'cut', ratePct: 0.5, fatPct: 25, meals: 4, customKcal: null, applied, goalKg: 80 },
    logs, tapes, scans, photos: [], prs, vitals: [{ id: 'dv0', date: addDays(td, -40), grip: 57, stance: 10 }], rivals: [], fnd,
    health: { last: addDays(td, -1) }, meta: { created: addDays(td, -days + 1), seen: null, syncConsent: false, checkin: null }
  };
}
