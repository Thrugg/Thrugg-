/* Forge — the quarterly test battery, robustness screens and lean-mass ratios. Pure functions, no state.
   A battery is a set of records saved together (same `bat` id, same date, conditions recorded once). */
import { EVENTS, BATTERY, BATTERY_DAYS, ROBUST } from './data.js';
import * as C from './calc.js';

/* All batteries, newest first: { id, date, prs: { event: record }, cond } */
export function batteries(prs) {
  const by = {};
  for (const p of prs || []) if (p.bat) { const b = (by[p.bat] ||= { id: p.bat, date: p.date, prs: {}, cond: p.cond || null }); b.prs[p.event] = p; if (p.date > b.date) b.date = p.date; }
  return Object.values(by).sort((a, b) => a.date < b.date ? 1 : -1);
}
/* When the next battery is due: every BATTERY_DAYS (a quarter). */
export function batteryDue(prs, td = C.today()) {
  const L = batteries(prs)[0];
  if (!L) return { never: true, due: true };
  const days = C.dayNum(td) - C.dayNum(L.date);
  return { last: L.date, days, due: days >= BATTERY_DAYS, next: C.addDays(L.date, BATTERY_DAYS), left: BATTERY_DAYS - days };
}
/* One battery against the one before: each test with its change and whether the change beats measurement noise.
   Without an earlier battery, each test is compared with the person's previous result in that event. */
export function batteryCompare(prs, who, bat) {
  const list = batteries(prs), i = list.findIndex(b => b.id === (bat || list[0]?.id)), cur = list[i], prev = list[i + 1];
  if (!cur) return null;
  const rows = BATTERY.filter(id => cur.prs[id]).map(id => {
    const now = cur.prs[id], before = prev?.prs[id] || (prs || []).filter(p => p.event === id && p.date < now.date && p.id !== now.id).sort((a, b) => a.date < b.date ? 1 : -1)[0] || null;
    return { id, now, before, v: C.prValue(now).value, v0: before ? C.prValue(before).value : null, ch: before ? C.changeOf(id, before, now, who) : null, fromBattery: !!prev?.prs[id] };
  });
  const real = rows.filter(r => r.ch?.verdict === 'real').length, drop = rows.filter(r => r.ch?.verdict === 'drop').length;
  return { cur, prev, rows, real, drop, n: BATTERY.filter(id => !(id === 'imtp' && cur.prs.trapbar) && !(id === 'trapbar' && cur.prs.imtp)).length };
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
/* Performance per kg of lean mass, from the best result of each event that has a mass-dependent figure. */
export function perLean(prs, who, lean) {
  if (!lean) return [];
  const rows = [], A = C.arena(prs, who, null), bestTrack = id => C.trackBest(prs, id);
  const jump = A.best.vjump;
  if (jump) { const bw = +jump.pr.bw || who.kg, w = C.sayers(jump.r.value, bw); if (w > 0) rows.push({ id: 'vjump', k: 'power', v: w / lean.lean, vBw: w / bw, unit: 'W/kg', date: jump.pr.date }); }
  if (A.best.wb6) { const b = A.best.wb6, bw = +b.pr.bw || who.kg; rows.push({ id: 'wb6', k: 'power', v: b.r.value / lean.lean, vBw: b.r.value / bw, unit: 'W/kg', date: b.pr.date }); }
  for (const id of ['squat', 'deadlift', 'bench']) if (A.best[id]) { const b = A.best[id], bw = +b.pr.bw || who.kg; rows.push({ id, k: 'strength', v: b.r.value / lean.lean, vBw: b.r.value / bw, unit: '×', date: b.pr.date }); }
  const tb = bestTrack('trapbar'); if (tb) { const bw = +tb.pr.bw || who.kg; rows.push({ id: 'trapbar', k: 'strength', v: tb.value / lean.lean, vBw: tb.value / bw, unit: '×', date: tb.pr.date }); }
  const im = bestTrack('imtp'); if (im) { const bw = +im.pr.bw || who.kg; rows.push({ id: 'imtp', k: 'strength', v: im.value / lean.lean, vBw: im.value / bw, unit: 'N/kg', date: im.pr.date }); }
  return rows.map(r => ({ ...r, gap: Math.abs(C.dayNum(r.date) - C.dayNum(lean.date)) }));
}
