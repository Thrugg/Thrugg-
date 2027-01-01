/* Forge — Foundations: fibre, plants, digestion, supplements, blood tests. Pure functions (no DOM, no storage), tested in
   test/foundations.test.mjs. Separate pillars, never one score; nothing here diagnoses, recommends a supplement or reads a blood result.
   Two rules run through everything: a missing value is unknown, never 0, and every figure comes with the number of days behind it. */
import { dayNum, addDays, clamp, mean } from './calc.js';
import { DIET } from './data.js';
import { weekStart } from './coach.js';

export const NUTRIENTS = Object.keys(DIET);
export const median = a => { if (!a.length) return null; const x = [...a].sort((p, q) => p - q), h = x.length >> 1; return x.length % 2 ? x[h] : (x[h - 1] + x[h]) / 2; };

/* ---------- how well a day of food was logged ----------
   The cut-offs are Forge's own (MAINTAINING.md says why), except the two fibre ones, which come from real MyFitnessPal logs.
   low/floor: under half the day's target, and never under 800 kcal, a log is more often unfinished than true.
   macros: calories whose protein, carbs and fat explain under half of them are quick-add calories, which carry no fibre.
   max: a day total above this is more often a wrong database entry than a meal. */
export const QUALITY = { low: 0.5, floor: 800, macros: 0.5, fibre: 60, fibrePer1000: 25, kcal: 6000, kcalX: 3, kcalNoRef: 8000,
  max: { su: 400, sf: 150, na: 15000, k: 15000, ca: 6000, fe: 120, vc: 5000 } };
/* v: a day of mergeLogs (with _s, the source of each field); ref: the day's calorie target, else measured maintenance, else null.
   → { cls: missing | outlier | partial | complete, flags: [{ k, v, why }], why: [{ k, … }], ok }
   A value typed or confirmed in Forge is taken at its word, so it is never flagged. Nothing is changed or removed here. */
export function dayQuality(v, ref = null) {
  const Q = QUALITY, flags = [], why = [], typed = k => v?._s?.[k] === 'manual', kcal = v?.kcal > 0 ? v.kcal : null;
  const flag = (k, w, lim) => { if (!typed(k) && !flags.some(f => f.k === k)) flags.push({ k, v: v[k], why: w, lim }); };
  if (v) {
    if (v.fi > Q.fibre) flag('fi', 'high', Q.fibre); else if (kcal && v.fi / kcal * 1000 > Q.fibrePer1000) flag('fi', 'dense', Q.fibrePer1000);
    if (v.c != null && v.su > v.c * 1.1 + 5) flag('su', 'overCarbs'); // sugar is part of carbohydrates, saturated fat part of fat
    if (v.f != null && v.sf > v.f * 1.1 + 3) flag('sf', 'overFat');
    for (const [k, m] of Object.entries(Q.max)) if (v[k] > m) flag(k, 'high', m);
    if (kcal > (ref ? Math.max(Q.kcal, Q.kcalX * ref) : Q.kcalNoRef)) flag('kcal', 'high');
  }
  if (!kcal) return { cls: 'missing', flags, why: [{ k: 'noKcal' }], ok: false };
  const min = ref ? Math.max(Q.floor, Q.low * ref) : Q.floor, gone = ['p', 'c', 'f'].filter(k => v[k] == null);
  if (kcal < min) why.push({ k: 'low', kcal, min: Math.round(min) });
  if (gone.length) why.push({ k: 'noMacros', gone });
  else { const share = (4 * v.p + 4 * v.c + 9 * v.f) / kcal; if (share < Q.macros) why.push({ k: 'macroGap', pct: Math.round(100 * share) }); }
  return { cls: flags.length ? 'outlier' : why.length && !v.ok ? 'partial' : 'complete', flags, why, ok: !!v.ok };
}

/* ---------- windows, medians and their coverage ---------- */
/* Days a window needs before its median is shown as a trend: over half a week; ten days of four weeks (fibre swings about 6–7 g
   from day to day, so ten days put the median within about 3 g). */
export const ENOUGH = { 7: 4, 28: 10 };
const need = days => ENOUGH[days] ?? Math.ceil(days / 2);
/* The `days` days ending yesterday (today is never a whole day), moved `back` days into the past. Only complete days whose value for
   `k` is known count. of: length of the window; complete: complete days, whether or not they carry this nutrient. */
export function windowOf(L, k, { td, days = 7, back = 0, ref = null }) {
  const vals = []; let complete = 0;
  for (let i = days; i >= 1; i--) {
    const date = addDays(td, -(i + back)), v = L?.[date]; if (!v || dayQuality(v, ref).cls !== 'complete') continue;
    complete++; if (v[k] != null) vals.push({ date, v: v[k] });
  }
  return { k, n: vals.length, of: days, complete, median: median(vals.map(x => x.v)), enough: vals.length >= need(days), need: need(days), vals };
}
/* 7 and 28 days, each with its change on the window before it when both hold enough complete days. */
export function trendOf(L, k, { td, ref = null }) {
  const get = days => { const now = windowOf(L, k, { td, days, ref }), prev = windowOf(L, k, { td, days, back: days, ref }); return { ...now, prev, change: now.enough && prev.enough ? now.median - prev.median : null }; };
  const w7 = get(7), w28 = get(28);
  return { k, w7, w28, last: w28.vals[w28.vals.length - 1] || null };
}
export const daysOn = (w, target) => target > 0 ? w.vals.filter(x => Math.round(x.v) >= target).length : null;
/* every day of the last `days`, oldest first, for the chart and the list behind the figures */
export function dayList(L, { td, days = 28, ref = null }) {
  return Array.from({ length: days }, (_, i) => { const date = addDays(td, i - days), v = L?.[date] || null; return { date, v, q: dayQuality(v, ref) }; });
}

/* ---------- fibre ramp ----------
   From where the person is, up by at most 5 g every 14 days, and only when the target was met and digestion was fine. Stepping back is
   offered when it was not. The app proposes, the person taps: no target changes on its own. */
export const RAMP = { step: 5, every: 14, stones: [20, 25, 30, 35], top: 35, noKcalTop: 30, cap: 40, per1000: 14, met: 0.9, minDays: 7 };
/* long-term reference for this energy intake, never above 40 g */
export const fibreRef = kcal => kcal > 0 ? Math.min(RAMP.cap, Math.round(RAMP.per1000 * kcal / 1000)) : null;
/* where the ramp ends: the reference, between 20 and 35 g; 30 g without a calorie figure (or when it must stay hidden) */
export const rampTop = kcal => kcal > 0 ? clamp(fibreRef(kcal), RAMP.stones[0], RAMP.top) : RAMP.noKcalTop;
/* The next target above x: a milestone when one is within reach, else 5 g more. Never more than 5 g, never past the top. */
export function nextUp(x, top = RAMP.top) {
  const reach = Math.min(x + RAMP.step, top), stone = RAMP.stones.filter(m => m <= reach && m > x + 1.5).pop();
  return stone ?? Math.floor(reach);
}
/* First target from a baseline median: 5 g more, to the nearest gram, and no higher than 20 g for anyone under 20 g. At or past the end of
   the ramp: hold what is there. */
export const firstTarget = (base, top = RAMP.top) => base >= top ? Math.min(RAMP.cap, Math.floor(base)) : base < RAMP.stones[0] ? Math.min(RAMP.stones[0], Math.round(base + RAMP.step)) : nextUp(base, top);

/* Comfort scores (1–5) and flags of the last `days` days, today included, not before `since`. */
export const SYMPTOMS = ['bloat', 'slow', 'urgent', 'reflux'];
export function comfortOf(days, { td, n = 7, since = null, back = 0 }) {
  const list = []; for (let i = n - 1; i >= 0; i--) { const d = addDays(td, -(i + back)), x = days?.[d]; if (since && d < since) continue; if (x && (x.cf != null || x.fl?.length)) list.push({ date: d, cf: x.cf ?? null, fl: x.fl || [] }); }
  const s = list.filter(x => x.cf != null).map(x => x.cf), flags = {}; for (const x of list) for (const f of x.fl) flags[f] = (flags[f] || 0) + 1;
  const bad = list.filter(x => x.fl.some(f => SYMPTOMS.includes(f))).length;
  return { n: s.length, of: n, median: median(s), mean: s.length ? mean(s) : null, flags, marked: list.length, symptomDays: bad, list };
}

/* Where the ramp stands. → { stage, target, next, why, left, met, comfort, top }
   off · manual (own target) · paused · back (comfort poor: a step down is offered) · wait (under 14 days) · hold (why: coverage,
   adherence, ask = no check-in yet, comfort) · up (ready for `next`) · top (end of the ramp) */
export function rampState(r, { L, td, ref = null, kcal = null, days = {} }) {
  const top = rampTop(kcal), out = { stage: 'off', target: null, next: null, top };
  if (r?.manual > 0) return { ...out, stage: 'manual', target: r.manual };
  if (!r?.on || !(r.target > 0)) return out;
  out.target = r.target;
  if (r.paused) return { ...out, stage: 'paused' };
  const since = r.since || td, gone = dayNum(td) - dayNum(since);
  const wk = comfortOf(days, { td, n: 7, since }), cm = comfortOf(days, { td, n: RAMP.every, since }), low = Math.min(r.target, Math.floor(r.base || 0));
  out.comfort = cm;
  if (wk.n >= 2 && wk.median <= 2) { const b = Math.max(low, r.target - RAMP.step, 5); return b < r.target ? { ...out, stage: 'back', next: b } : { ...out, stage: 'hold', why: 'comfort' }; }
  if (r.target >= top) return { ...out, stage: 'top' };
  out.next = nextUp(r.target, top);
  if (gone < RAMP.every) return { ...out, stage: 'wait', left: RAMP.every - gone };
  const w = windowOf(L, 'fi', { td, days: RAMP.every, ref }); out.met = w;
  if (w.n < RAMP.minDays) return { ...out, stage: 'hold', why: 'coverage' };
  if (w.median < RAMP.met * r.target) return { ...out, stage: 'hold', why: 'adherence' };
  if (!cm.n) return { ...out, stage: 'hold', why: 'ask' };
  if (cm.median < 3 || (cm.marked >= 2 && cm.symptomDays >= cm.marked / 2)) return { ...out, stage: 'hold', why: 'comfort' };
  return { ...out, stage: 'up' };
}
/* One change to the ramp → the new ramp. Every new target is written down with its date (hist), for the chart and the comfort trend.
   A step up is refused unless rampState says it is due, so the 14 days and the comfort rule hold whatever the screen shows. */
export function rampDo(r, act, { td, st = null, base = null, top = RAMP.top, value = null } = {}) {
  const o = { ...r, hist: [...(r.hist || [])] }, now = () => o.manual > 0 ? o.manual : o.on ? o.target : null;
  const log = why => { const g = now(); if (g == null) return; const last = o.hist[o.hist.length - 1]; if (last?.d === td) o.hist.pop(); o.hist.push({ d: td, g, why }); };
  if (act === 'start' && base > 0) { Object.assign(o, { on: true, paused: false, base: Math.round(base * 10) / 10, target: firstTarget(base, top), since: td, manual: null }); log('start'); }
  else if (act === 'up' && st?.stage === 'up') { o.target = st.next; o.since = td; log('up'); }
  else if (act === 'back' && st?.stage === 'back') { o.target = st.next; o.since = td; log('back'); }
  else if (act === 'pause') o.paused = true;
  else if (act === 'resume') o.paused = false;
  else if (act === 'manual') {
    if (value > 0) { o.manual = clamp(Math.round(value), 5, 80); log('manual'); }
    else if (o.manual != null) { o.manual = null; if (o.on) { o.since = td; log('ramp'); } } // back on the ramp: a fresh fortnight before the next step
  } else if (act === 'stop' && now() != null) { Object.assign(o, { on: false, paused: false, target: null, since: null, manual: null }); if (o.hist[o.hist.length - 1]?.d === td) o.hist.pop(); o.hist.push({ d: td, g: null, why: 'stop' }); }
  return o;
}
/* the target that applied on a date (null before the first one) */
export const targetAt = (hist, date) => { let g = null; for (const h of hist || []) if (h.d <= date) g = h.g; return g; };

/* A week in which fibre and comfort both moved, latest first: an association to show, never a cause. */
export function moveTogether(L, days, { td, ref = null, weeks = 4 }) {
  for (let w = 0; w < weeks; w++) {
    const a = windowOf(L, 'fi', { td, days: 7, back: 7 * w, ref }), b = windowOf(L, 'fi', { td, days: 7, back: 7 * (w + 1), ref });
    const y = addDays(td, -1), ca = comfortOf(days, { td: y, n: 7, back: 7 * w }), cb = comfortOf(days, { td: y, n: 7, back: 7 * (w + 1) });
    if (!a.enough || !b.enough || ca.n < 3 || cb.n < 3) continue;
    const df = a.median - b.median, dc = ca.mean - cb.mean;
    if (Math.abs(df) >= 4 && Math.abs(dc) >= 0.7) return { from: addDays(td, -7 * (w + 1)), to: addDays(td, -7 * w - 1), f0: b.median, f1: a.median, c0: cb.mean, c1: ca.mean };
  }
  return null;
}

/* ---------- plants and vegetables ---------- */
/* One key per plant, whatever the accents, capitals or plural (tomato, Tomatoes, tomate, tomates): only for counting, never shown. */
export const plantKey = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  .map(w => w.length < 4 ? w : w.replace(/[sx]$/, '').replace(/e$/, '').replace(/y$/, 'i')).join(' ');
/* "tomato, lentils" typed into one box → added to the list, each plant once */
export function addPlants(list, text) {
  const out = [...(list || [])], seen = new Set(out.map(plantKey));
  for (const raw of String(text || '').split(/[,;\n]+/)) { const name = raw.trim().replace(/\s+/g, ' ').slice(0, 40), key = plantKey(name); if (key && !seen.has(key)) { seen.add(key); out.push(name); } }
  return out;
}
/* A week from Monday: distinct plants, vegetable portions, and how many days carry an entry. n and veg are null when nothing was entered. */
export function plantWeek(days, ws) {
  const names = new Map(); let veg = 0, vegDays = 0, plantDays = 0;
  for (let i = 0; i < 7; i++) { const x = days?.[addDays(ws, i)]; if (!x) continue; if (x.veg != null) { veg += x.veg; vegDays++; } if (x.pl?.length) { plantDays++; for (const p of x.pl) if (!names.has(plantKey(p))) names.set(plantKey(p), p); } }
  return { ws, names: [...names.values()], n: plantDays ? names.size : null, veg: vegDays ? veg : null, vegDays, plantDays };
}
export const plantWeeks = (days, td, n = 8) => Array.from({ length: n }, (_, i) => plantWeek(days, addDays(weekStart(td), -7 * (n - 1 - i))));
/* plants of the last four weeks not eaten yet this week, most frequent first: one tap instead of typing */
export function plantIdeas(days, td, max = 10) {
  const have = new Set(plantWeek(days, weekStart(td)).names.map(plantKey)), c = new Map();
  for (let i = 0; i < 28; i++) for (const p of days?.[addDays(td, -i)]?.pl || []) { const k = plantKey(p); if (!have.has(k)) { const e = c.get(k) || { p, n: 0 }; e.n++; c.set(k, e); } }
  return [...c.values()].sort((a, b) => b.n - a.n).slice(0, max).map(e => e.p);
}

/* ---------- supplements: adherence only ---------- */
export const weekday = d => (dayNum(d) + 3) % 7 + 1; // 1 = Monday … 7 = Sunday
/* taken | skipped | unknown | off (not scheduled). A mark that was made always counts, so a later change of schedule rewrites nothing. */
export function supStatus(s, date, taken) {
  const m = taken?.[date]?.[s.id]; if (m === 1) return 'taken'; if (m === 0) return 'skipped';
  if (s.start && date < s.start) return 'off';
  if (s.state === 'stopped' && (!s.stopped || date >= s.stopped)) return 'off';
  if ((s.off || []).some(o => date >= o.from && (!o.to || date < o.to))) return 'off';
  return !s.days?.length || s.days.includes(weekday(date)) ? 'unknown' : 'off';
}
/* The last n days, today only once it is marked. pct = taken of the days with an answer; days without one are counted apart, never as skipped. */
export function adherence(sups, taken, { td, days = 7 }) {
  const o = { taken: 0, skipped: 0, unknown: 0, off: 0 };
  for (const s of [].concat(sups)) for (let i = 0; i < days; i++) { const st = supStatus(s, addDays(td, -i), taken); if (i === 0 && st === 'unknown') continue; o[st]++; }
  const known = o.taken + o.skipped;
  return { ...o, known, due: known + o.unknown, pct: known ? o.taken / known : null };
}
export const supsOn = (sups, taken, date) => Object.values(sups || {}).map(s => ({ s, st: supStatus(s, date, taken) })).filter(x => x.st !== 'off');
/* active → paused → active → stopped. Each pause keeps its dates, so past adherence stays what it was. */
export function supState(s, to, td, reason = '') {
  const o = { ...s, off: (s.off || []).map(x => ({ ...x })) }, open = o.off.find(x => !x.to);
  if (to === 'active') { if (open) open.to = td; if (o.state === 'stopped' && o.stopped && o.stopped < td) o.off.push({ from: o.stopped, to: td }); delete o.stopped; delete o.stopWhy; }
  else if (to === 'paused') { if (!open) o.off.push({ from: td, to: null }); }
  else if (to === 'stopped') { if (open) open.to = td; o.stopped = td; o.stopWhy = String(reason || '').trim(); }
  o.state = to; return o;
}

/* ---------- blood tests: when it was done, when it is due ---------- */
/* One line per test name: the latest date, and the next one due. A newer test of the same name replaces the older reminder. */
export function bloodPlan(blood, td) {
  const by = new Map();
  for (const b of Object.values(blood || {}).filter(b => b?.date).sort((a, c) => a.date < c.date ? -1 : 1)) {
    const k = plantKey(b.name) || b.id, e = by.get(k) || { name: b.name, last: null, due: null };
    e.name = b.name; e.id = b.id;
    if (b.date > td) e.due = b.date; else { e.last = b.date; e.due = b.next || null; }
    by.set(k, e);
  }
  return [...by.values()].map(e => ({ ...e, inDays: e.due ? dayNum(e.due) - dayNum(td) : null })).sort((a, b) => (a.due || '9') < (b.due || '9') ? -1 : 1);
}

/* ---------- Today: at most one item ----------
   Rare things first, the daily checklist next, log coverage last. kinds in `snooze` (kind → date) stay away until that date.
   c: { td, L, ref, ramp: rampState(), sups, taken, blood, snooze, noFood } */
export const SOON = 7;
export function todayItem(c) {
  const quiet = k => c.snooze?.[k] > c.td;
  const b = quiet('blood') ? null : bloodPlan(c.blood, c.td).find(x => x.inDays != null && x.inDays <= SOON);
  if (b) return { k: 'blood', b };
  if (!quiet('ramp') && (c.ramp?.stage === 'up' || c.ramp?.stage === 'back' || (c.ramp?.stage === 'hold' && c.ramp.why === 'ask'))) return { k: 'ramp', st: c.ramp };
  const due = supsOn(c.sups, c.taken, c.td);
  if (due.some(x => x.st === 'unknown')) return { k: 'sups', due };
  /* only for someone using the ramp, and never when calorie numbers are hidden: asking for fuller food logs would be pressure there */
  if (!c.noFood && !quiet('cover') && c.ramp && !['off', 'paused'].includes(c.ramp.stage)) { const w = windowOf(c.L, 'fi', { td: c.td, days: 7, ref: c.ref }); if (!w.enough) return { k: 'cover', w }; }
  return null;
}
