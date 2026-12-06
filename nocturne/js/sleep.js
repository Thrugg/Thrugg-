/* Nocturne — the engine. Pure functions, no DOM, no storage. Every duration is in whole minutes.

   A night is named after the date you wake up on. Its window runs from 18:00 the evening before to 18:00 that day,
   and clock positions are minutes from midnight of the wake date (23:30 the evening before = −30).

   Stored night: { a, b, on, off, w, s, n?, m?, bs?, d?, src?, z? }
     a   minutes asleep in the main sleep            b   minutes in bed
     on  sleep onset            off final wake       w   minutes awake between the two
     s   every asleep interval in the window [[start, end], …] (naps included; used for regularity)
     n   minutes asleep outside the main sleep       m   1 when "in bed" was recorded, absent when b is only onset → wake
     bs  start of time in bed (when m)               d   [core, deep, REM] minutes when the source records stages
     src source name                                 z   time zone of the night when it differs from the usual one */

export const CAUSES = ['winddown', 'screen', 'training', 'social', 'travel', 'dog', 'other'];
export const CLEAN = 'clean';
export const WIN0 = -360, WIN1 = 1080;          // 18:00 → 18:00
export const SESSION_GAP = 120;                 // asleep stretches less than 2 h apart belong to one sleep
export const LATENCY = 15;                      // minutes assumed to fall asleep when "in bed" was not recorded

/* ---------- dates ---------- */
const DAY_MS = 864e5;
export const toMs = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
export const iso = ms => new Date(ms).toISOString().slice(0, 10);
export const addDays = (d, n) => iso(toMs(d) + n * DAY_MS);
export const diffDays = (a, b) => Math.round((toMs(a) - toMs(b)) / DAY_MS);
export const localDate = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
/* The night you tag "this morning" is the one that ended today; until 03:00 the day before still counts as today. */
export const morningOf = (now = new Date()) => localDate(new Date(now.getTime() - 3 * 36e5));
export const range = (end, n) => Array.from({ length: n }, (_, i) => addDays(end, i - n + 1));
export const lastNight = nights => Object.keys(nights).sort().pop() || null;

/* ---------- small maths ---------- */
const sum = xs => xs.reduce((a, b) => a + b, 0);
export const mean = xs => xs.length ? sum(xs) / xs.length : null;
export const median = xs => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
export const sd = xs => { if (xs.length < 2) return null; const m = mean(xs); return Math.sqrt(sum(xs.map(x => (x - m) ** 2)) / (xs.length - 1)); };

/* Round a list to whole numbers that add up exactly to `total` (largest remainders get the spare units).
   The bridge is shown in whole minutes, and a bridge whose bars do not add up to its gap is not a bridge. */
export function roundToSum(values, total) {
  const fl = values.map(Math.floor); let spare = total - sum(fl);
  const order = values.map((v, i) => [v - fl[i], i]).sort((x, y) => y[0] - x[0] || x[1] - y[1]);
  const out = [...fl];
  for (let k = 0; spare > 0 && order.length; k = (k + 1) % order.length, spare--) out[order[k][1]]++;
  for (let k = order.length - 1; spare < 0 && order.length; k = (k - 1 + order.length) % order.length, spare++) out[order[k][1]]--;
  return out;
}

/* ---------- intervals ---------- */
export function union(list) {
  const s = list.filter(x => x[1] > x[0]).map(x => [x[0], x[1]]).sort((p, q) => p[0] - q[0]); const out = [];
  for (const x of s) { const l = out[out.length - 1]; if (l && x[0] <= l[1]) l[1] = Math.max(l[1], x[1]); else out.push(x); }
  return out;
}
const len = list => sum(list.map(x => x[1] - x[0]));
const clip = (list, a, b) => list.map(x => [Math.max(x[0], a), Math.min(x[1], b)]).filter(x => x[1] > x[0]);

/* ---------- from raw Health samples to one night ----------
   raw = { o: offset seconds of the export's clock, tz, src: { name: { as: [[t0, t1, stage]], aw: [[t0, t1]], ib: [[t0, t1]] } } }
   with times in epoch seconds. Returns a stored night, or { bedOnly: true } when nothing recorded sleep itself. */
export function buildNight(date, raw) {
  const mid = toMs(date) / 60000;
  const rel = t => Math.round((t + raw.o) / 60) - mid;
  const toRel = list => union(list.map(x => [rel(x[0]), rel(x[1])]));
  // one source per night, so a watch and an app recording the same sleep are never added together
  let best = null;
  for (const [name, s] of Object.entries(raw.src)) {
    if (!s.as.length) continue;
    const u = toRel(s.as), total = len(u), staged = s.as.some(x => x[2] > 0);
    if (!total) continue;
    const c = { name, s, u, total, staged };
    if (!best) best = c;
    else if (c.staged !== best.staged) { const st = c.staged ? c : best, un = c.staged ? best : c; best = st.total >= 0.5 * un.total ? st : un; }
    else if (c.total > best.total) best = c;
  }
  if (!best) return { bedOnly: true };
  // the main sleep: the cluster of asleep stretches with the most sleep in it
  const sessions = [];
  for (const x of best.u) { const l = sessions[sessions.length - 1]; if (l && x[0] - l[l.length - 1][1] <= SESSION_GAP) l.push(x); else sessions.push([x]); }
  const main = sessions.reduce((p, c) => len(c) > len(p) ? c : p);
  const on = main[0][0], off = main[main.length - 1][1], a = len(main);
  const night = { a, b: off - on, on, off, w: off - on - a, s: best.u, src: best.name };
  const naps = len(best.u) - a; if (naps > 0) night.n = naps;
  // time in bed: every source's "in bed" samples near the main sleep, merged with the sleep itself
  const ib = clip(toRel(Object.values(raw.src).flatMap(s => s.ib)), on - 180, off + 90).filter(x => x[1] > on - 180 && x[0] < off + 90);
  const near = ib.filter(x => x[1] >= on - 30 && x[0] <= off + 30);
  if (near.length) { const u = union([...ib, [on, off]]); night.b = len(u); night.m = 1; night.bs = u[0][0]; }
  if (best.staged) {
    const d = [0, 0, 0];
    const t0 = (on + mid) * 60 - raw.o, t1 = (off + mid) * 60 - raw.o;
    for (const x of best.s.as) if (x[2] > 0) d[x[2] - 1] += Math.max(0, Math.min(x[1], t1) - Math.max(x[0], t0)) / 60;
    night.d = d.map(Math.round);
  }
  if (raw.tz) night.z = raw.tz;
  return night;
}

/* ---------- the numbers ---------- */
/* Sleep Regularity Index (Phillips et al. 2017): the chance of being in the same state, asleep or awake, at two moments
   24 h apart, rescaled so 100 is the same sleep every day and 0 is random. Only pairs of consecutive days that both
   have data count. */
const bitmap = n => { const m = new Uint8Array(WIN1 - WIN0); for (const [a, b] of n.s) for (let i = Math.max(a, WIN0); i < Math.min(b, WIN1); i++) m[i - WIN0] = 1; return m; };
export function sri(nights, dates) {
  let same = 0, pairs = 0, prev = null, prevDate = null;
  for (const d of dates) {
    const n = nights[d]; if (!n) { prev = null; continue; }
    const m = bitmap(n);
    if (prev && diffDays(d, prevDate) === 1) { pairs++; for (let i = 0; i < m.length; i++) if (m[i] === prev[i]) same++; }
    prev = m; prevDate = d;
  }
  return { pairs, value: pairs ? -100 + 200 * same / (pairs * (WIN1 - WIN0)) : null };
}

export function summary(nights, dates, target) {
  const ds = dates.filter(d => nights[d]), ns = ds.map(d => nights[d]);
  if (!ns.length) return { n: 0, of: dates.length };
  const a = mean(ns.map(n => n.a)), b = mean(ns.map(n => n.b));
  return {
    n: ns.length, of: dates.length, a, b, conv: sum(ns.map(n => n.a)) / sum(ns.map(n => n.b)),
    measured: ns.filter(n => n.m).length, hit: ns.filter(n => n.a >= target).length,
    onSd: sd(ns.map(n => n.on)), onMin: Math.min(...ns.map(n => n.on)), onMax: Math.max(...ns.map(n => n.on)), onMed: median(ns.map(n => n.on)),
    offSd: sd(ns.map(n => n.off)), offMed: median(ns.map(n => n.off)),
    sri: sri(nights, dates)
  };
}

/* ---------- tags ---------- */
export const isClean = t => !!t && Array.isArray(t.t) && t.t.includes(CLEAN);
export const causesOf = t => (t && Array.isArray(t.t) ? t.t.filter(c => CAUSES.includes(c)) : []);

/* ---------- kinds of day ----------
   A night is named after the day you wake up on: a workday, a weekend day, or time off (date ranges the person
   enters: holidays, leave, public holidays). Each kind has its own wake time in the plan. */
export const TYPES = ['work', 'weekend', 'off'];
const weekendDay = d => { const w = new Date(toMs(d)).getUTCDay(); return w === 0 || w === 6; };
export const dayType = (d, off = []) => (off || []).some(r => d >= r.a && d <= r.b) ? 'off' : weekendDay(d) ? 'weekend' : 'work';
export const tonightWake = (now = new Date()) => localDate(new Date(now.getTime() + 9 * 36e5));   // from 15:00 on, "tonight" ends tomorrow

/* Median onset, wake and mid-sleep, and the difference of mid-sleep between free days (weekend or time off) and
   workdays ("social jetlag"), once there are 3 workdays and 2 free days. */
export const SRI_REF = [74, 81, 86];            // UK Biobank quartiles (Windred 2024)
export function timing(nights, dates, off = []) {
  const isFree = d => dayType(d, off) !== 'work';
  const ds = dates.filter(d => nights[d]); if (!ds.length) return null;
  const mid = d => (nights[d].on + nights[d].off) / 2;
  const work = ds.filter(d => !isFree(d)), free = ds.filter(isFree);
  const mw = median(work.map(mid)), mf = median(free.map(mid));
  return { n: ds.length, onMed: median(ds.map(d => nights[d].on)), offMed: median(ds.map(d => nights[d].off)), mid: median(ds.map(mid)),
    midWork: mw, midFree: mf, jetlag: work.length >= 3 && free.length >= 2 ? mf - mw : null,
    late: ds.filter(d => nights[d].on >= 0).length };
}

/* ---------- example nights (invented; the repository is public) ----------
   Twelve weeks of an athlete who trains five or six times a week: four weeks of habit (about 6 h 55 on workdays, later
   and longer at weekends), then a glide path started at week five that climbs by small steps. Short nights carry a
   cause, the way a person would answer the morning question; good nights carry nothing. */
export function demo(today, count = 84) {
  let x = 20261206; const rnd = () => { x |= 0; x = x + 0x6D2B79F5 | 0; let t = Math.imul(x ^ x >>> 15, 1 | x); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.2;
  const nights = {}, tags = {}, hard = {};
  const start = addDays(today, -(count - 29));
  range(today, count).forEach((d, i) => {
    const eve = new Date(toMs(addDays(d, -1))).getUTCDay(), wake = new Date(toMs(d)).getUTCDay(), weekend = wake === 0 || wake === 6;
    if ([1, 3, 6].includes(eve) || (eve === 4 && rnd() < 0.5)) hard[addDays(d, -1)] = 1;
    if (rnd() < 0.04 && i < count - 6) return;                                 // the odd night without the watch
    const weeksIn = Math.max(0, (i - 28) / 7), gainNow = Math.min(70, weeksIn * 11);   // the plan's effect, slowly
    const cs = [];
    if (eve === 5 && rnd() < 0.55) cs.push('social');
    if (eve === 6 && rnd() < 0.25) cs.push('social');
    if ((eve === 2 || eve === 4) && rnd() < 0.3) cs.push('training');
    if (rnd() < (i < 28 ? 0.18 : 0.08)) cs.push('screen');
    if (rnd() < 0.05) cs.push('winddown');
    if (rnd() < 0.02 && i > 10) cs.push('travel');
    const late = (cs.includes('social') ? 95 : 0) + (cs.includes('training') ? 35 : 0) + (cs.includes('screen') ? 32 : 0) + (cs.includes('winddown') ? 25 : 0) + (cs.includes('travel') ? 60 : 0);
    const bed0 = weekend ? -5 : -35;                                              // lights out 23:55 / 23:25 before the plan
    const bs = Math.round(bed0 - gainNow * 1.05 + late + gauss() * 12), lat = Math.round(7 + rnd() * 12), on = bs + lat;
    const off = Math.round((weekend ? 470 : 405) + (cs.includes('social') ? 25 : 0) + gauss() * (weekend ? 20 : 7));
    const cuts = 2 + Math.floor(rnd() * 3), s = []; let t = on, w = 0;
    const brk = cs.includes('training') || rnd() < 0.06;                         // a restless night now and then
    for (let k = 0; k < cuts; k++) { const stop = Math.round(on + (off - on) * (k + 1) / (cuts + 1) + gauss() * 15), g = Math.round((brk ? 10 : 3) + rnd() * (brk ? 18 : 8)); if (stop - t < 20) continue; s.push([t, stop]); t = stop + g; w += g; }
    s.push([t, off]);
    const a = off - on - w, deep = Math.round(a * (0.14 + rnd() * 0.05 + (hard[addDays(d, -1)] ? 0.02 : 0))), rem = Math.round(a * (0.2 + rnd() * 0.05));
    nights[d] = { a, b: off + Math.round(3 + rnd() * 8) - bs, on, off, w, s, m: 1, bs, d: [a - deep - rem, deep, rem], src: 'Example watch' };
    if (cs.length && i < count - 1) tags[d] = { t: cs };
  });
  return { nights, tags, hard, start };
}
