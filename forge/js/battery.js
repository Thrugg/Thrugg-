/* Forge — the quarterly test battery, robustness screens and lean-mass ratios. Pure functions, no state.
   A battery is a set of records saved together (same `bat` id, same date, conditions recorded once). */
import { EVENTS, BATTERY, BATTERY_SLOTS, BATTERY_OPTIONAL, BATTERY_DAYS, BATTERY_OPEN, ROBUST } from './data.js';
import * as C from './calc.js';

/* All batteries, newest first: { id, date, prs: { event: record }, opt: { event: record }, cond }. Optional tests sit in
   `opt` and count for nothing else: they neither date a battery nor make one on their own. */
export function batteries(prs) {
  const by = {};
  for (const p of prs || []) if (p.bat) {
    const b = (by[p.bat] ||= { id: p.bat, date: null, prs: {}, opt: {}, cond: null });
    if (BATTERY_OPTIONAL.includes(p.event)) { b.opt[p.event] = p; continue; }
    b.prs[p.event] = p; b.cond ||= p.cond || null; if (!b.date || p.date > b.date) b.date = p.date;
  }
  return Object.values(by).filter(b => b.date).sort((a, b) => a.date < b.date ? 1 : -1);
}
const startOf = b => Object.values(b.prs).reduce((a, p) => p.date < a ? p.date : a, b.date);
/* The battery an optional test done on `date` belongs to: within BATTERY_OPEN days of its start, that test not in it yet. */
export function batteryFor(prs, event, date) {
  const b = batteries(prs).find(x => { const n = C.dayNum(date) - C.dayNum(startOf(x)); return n >= 0 && n <= BATTERY_OPEN; });
  return b && !b.opt[event] ? b.id : null;
}
/* When the next battery is due: every BATTERY_DAYS (a quarter). */
export function batteryDue(prs, td = C.today()) {
  const L = batteries(prs)[0];
  if (!L) return { never: true, due: true };
  const days = C.dayNum(td) - C.dayNum(L.date);
  return { last: L.date, days, due: days >= BATTERY_DAYS, next: C.addDays(L.date, BATTERY_DAYS), left: BATTERY_DAYS - days };
}
/* The latest battery while it can still be completed (tests missing, under BATTERY_OPEN days since it started), with the
   slots left to do. The hard endurance tests belong on another day than the sprints. */
export function batteryOpen(prs, td = C.today()) {
  const L = batteries(prs)[0]; if (!L) return null;
  const start = startOf(L), left = BATTERY_SLOTS.filter(s => !s.some(id => L.prs[id]));
  return left.length && C.dayNum(td) - C.dayNum(start) <= BATTERY_OPEN ? { id: L.id, date: start, left } : null;
}
/* One battery against the one before: each test with its change and whether the change beats measurement noise.
   Without an earlier battery, each test is compared with the person's recent results in that event. The more tests are
   compared, the higher the bar for each (sessionZ): eight coin-flips would otherwise "find" a gain every other session. */
export function batteryCompare(prs, who, bat) {
  const list = batteries(prs), i = list.findIndex(b => b.id === (bat || list[0]?.id)), cur = list[i], prev = list[i + 1];
  if (!cur) return null;
  const pairs = BATTERY.filter(id => cur.prs[id]).map(id => ({ id, now: cur.prs[id], prior: prev?.prs[id] ? [prev.prs[id]] : C.baselineOf(prs, id, cur.prs[id]), fromBattery: !!prev?.prs[id] }));
  /* optional tests: same device only, kept out of the counts; they do raise the bar, being further chances of a false gain */
  const optPairs = BATTERY_OPTIONAL.filter(id => cur.opt[id]).map(id => { const now = cur.opt[id], p = prev?.opt[id], same = p && C.deviceKey(p) === C.deviceKey(now); return { id, now, prior: same ? [p] : C.baselineOf(prs, id, now), fromBattery: !!same }; });
  const z = C.sessionZ([...pairs, ...optPairs].filter(x => x.prior.length).length);
  const row = ({ id, now, prior, fromBattery }) => { const ch = C.changeVs(id, prior, now, who, z); return { id, now, before: prior[0] || null, v: C.prValue(now).value, v0: ch ? ch.v0 : null, ch, fromBattery }; }, rows = pairs.map(row), opt = optPairs.map(row);
  const real = rows.filter(r => r.ch?.verdict === 'real').length, drop = rows.filter(r => r.ch?.verdict === 'drop').length;
  return { cur, prev, rows, opt, real, drop, z, n: BATTERY_SLOTS.length };
}
/* Value of one test across the last batteries, oldest first (for the trend columns). */
export function batteryTrend(prs, id, n = 4) {
  return batteries(prs).slice(0, n).reverse().map(b => ({ date: b.date, v: b.prs[id] ? C.prValue(b.prs[id]).value : null }));
}

/* Latest result of each robustness screen with its side-to-side picture and the one before it. */
export function robustLatest(prs) {
  const out = {};
  for (const id of ['nordic', 'hop', 'ankle', 'hip']) {
    const xs = (prs || []).filter(p => p.event === id && C.robustValue(p) != null).sort((a, b) => a.date < b.date ? 1 : -1);
    if (xs.length) out[id] = { pr: xs[0], sides: C.robustSides(xs[0], ROBUST), prev: xs[1] || null, prevSides: xs[1] ? C.robustSides(xs[1], ROBUST) : null, n: xs.length };
  }
  return out;
}

/* Lean mass from the most recent DEXA (lean soft tissue, kg). Physique and performance stay apart: these ratios are
   shown on their own and never enter Peak or Balance. */
export function dexaLean(scans, td = C.today()) {
  const s = (scans || []).filter(x => x.method === 'dxa' && (+x.lean > 0 || (+x.bf > 0 && +x.weight > 0))).sort((a, b) => a.date < b.date ? 1 : -1)[0];
  if (!s) return null;
  const lean = +s.lean > 0 ? +s.lean : +s.weight * (1 - s.bf / 100) - (+s.bmc || 0);
  return { lean, date: s.date, ago: C.dayNum(td) - C.dayNum(s.date), estimated: !(+s.lean > 0), scan: s };
}
/* Performance per kg of lean mass, from the best result of each event that has a mass-dependent figure.
   `lean` is { lean, date } (a DEXA scan) and may carry `at(date)`: the lean mass estimated on another date (the
   DEXA-calibrated scale estimate), so each result is divided by the lean mass of its own day when there is one. */
export function perLean(prs, who, lean) {
  if (!lean) return [];
  const rows = [], A = C.arena(prs, who, null), bestTrack = id => C.trackBest(prs, id);
  const push = (r, value, bw) => { const L = (lean.at && lean.at(r.date)) || lean; rows.push({ ...r, v: value / L.lean, vBw: value / bw, leanKg: L.lean, leanDate: L.date }); };
  const jump = A.best.vjump;
  if (jump) { const bw = +jump.pr.bw || who.kg, w = C.sayers(jump.r.value, bw); if (w > 0) push({ id: 'vjump', k: 'power', unit: 'W/kg', date: jump.pr.date }, w, bw); }
  if (A.best.wb6) { const b = A.best.wb6, bw = +b.pr.bw || who.kg; push({ id: 'wb6', k: 'power', unit: 'W/kg', date: b.pr.date }, b.r.value, bw); }
  for (const id of ['squat', 'deadlift', 'bench']) if (A.best[id]) { const b = A.best[id], bw = +b.pr.bw || who.kg; push({ id, k: 'strength', unit: '×', date: b.pr.date }, b.r.value, bw); }
  const tb = bestTrack('trapbar'); if (tb) { const bw = +tb.pr.bw || who.kg; push({ id: 'trapbar', k: 'strength', unit: '×', date: tb.pr.date }, tb.value, bw); }
  const im = bestTrack('imtp'); if (im) { const bw = +im.pr.bw || who.kg; push({ id: 'imtp', k: 'strength', unit: 'N/kg', date: im.pr.date }, im.value, bw); }
  return rows.map(r => ({ ...r, gap: Math.abs(C.dayNum(r.date) - C.dayNum(r.leanDate)) }));
}
