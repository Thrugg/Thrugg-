/* Nocturne — the coach. Pure functions on the stored nights (see sleep.js); no DOM, no storage.

   The idea: sleep changes the way training does, by small, repeated steps measured against your own trend, never
   by jumping straight to the final target. Three numbers drive everything:

   - need     what you are aiming for in the end (Settings, with a suggestion from your training load)
   - trend    what you actually get: an exponentially weighted average with a one-week half-life
   - goal     this week's step on the glide path, between the two; it moves up only after a week that reached it

   A night is judged against its own goal, with a 20-minute tolerance: 8 h 25 against a goal of 8 h is a goal met,
   and nobody asks what went wrong. Only nights that fell clearly short, were broken up, or started an hour later
   than usual ask for a reason. */
import { CAUSES, isClean, causesOf, addDays, diffDays, range, mean, median, sd, dayType, sri, timing, toMs, LATENCY } from './sleep.js';

export const PACES = { gentle: 10, steady: 15, bold: 20 };   // minutes added to the goal after a week that reached it
export const TOL = 20;                                       // under the goal by less than this = on plan
export const LOADS = ['light', 'regular', 'heavy', 'elite'];
/* Suggested need by training load, minutes. Adults are advised 7–9 h; elite athletes say they need about 8.3 h
   (Sargent 2021, SD 0.9); sleep extension towards 9–10 h in bed improved sprint and shooting (Mah 2011). These are
   starting points, not measurements: the person's own target wins. */
export const NEEDS = { light: 465, regular: 495, heavy: 525, elite: 540 };
export const LOAD_HOURS = { light: '< 3', regular: '3–7', heavy: '7–12', elite: '12+' };
const STEP_CAP = 30;            // tonight's lights-out is never asked to be more than 30 min earlier than your usual
const DEBT_DAYS = 14;

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const round5 = x => Math.round(x / 5) * 5;
const nightsIn = (nights, from, to) => { const out = []; for (let d = from; d <= to; d = addDays(d, 1)) if (nights[d]) out.push([d, nights[d]]); return out; };

/* ---------- trend ---------- */
/* Average of the nights in the `days` before `d` (not counting d), when there are at least `min` of them. */
export function levelBefore(nights, d, days = 14, min = 5) {
  const xs = nightsIn(nights, addDays(d, -days), addDays(d, -1)).map(([, n]) => n.a);
  return xs.length >= min ? mean(xs) : null;
}
/* The level a night is measured against before the plan: the two weeks before it, or, while there are fewer than five
   such nights (a new user), the average of the nights around it. Never the final need: a first week of 7 h nights is
   judged against 7 h plus one step, not against 8 h 30. */
export function baseLevel(nights, d) {
  const L = levelBefore(nights, d); if (L != null) return L;
  const xs = nightsIn(nights, addDays(d, -14), addDays(d, 13)).map(([, n]) => n.a);
  return xs.length ? mean(xs) : null;
}
/* Usual onset and wake (medians) over the 28 days before d, from at least 5 nights. */
export function usualBefore(nights, d, days = 28) {
  const ns = nightsIn(nights, addDays(d, -days), addDays(d, -1)).map(([, n]) => n);
  if (ns.length < 5) return null;
  return { on: median(ns.map(n => n.on)), off: median(ns.map(n => n.off)), n: ns.length };
}
export function trend(nights, end) {
  const all = nightsIn(nights, addDays(end, -83), end);
  if (!all.length) return null;
  let ew = null, prev = null;
  const line = [];
  for (const [d, n] of all) {
    if (ew == null) ew = n.a; else ew += (1 - 0.5 ** (diffDays(d, prev) / 7)) * (n.a - ew);
    prev = d; line.push({ d, v: ew });
  }
  const win = k => all.filter(([d]) => diffDays(end, d) < k).map(([, n]) => n.a);
  const w7 = win(7), w28 = win(28), band = (lo, hi) => all.filter(([d]) => { const g = diffDays(end, d); return g >= lo && g < hi; }).map(([, n]) => n.a);
  const p7 = band(7, 14), p28 = band(28, 56);
  const r = all.filter(([d]) => diffDays(end, d) < 28);
  let slope = null;
  if (r.length >= 8) {
    const xs = r.map(([d]) => diffDays(d, end)), ys = r.map(([, n]) => n.a), mx = mean(xs), my = mean(ys);
    let num = 0, den = 0; xs.forEach((x, i) => { num += (x - mx) * (ys[i] - my); den += (x - mx) ** 2; });
    slope = den ? num / den * 7 : 0;
  }
  const change28 = w28.length >= 8 && p28.length >= 8 ? mean(w28) - mean(p28) : null;
  return { ew, line, avg7: mean(w7), n7: w7.length, avg28: mean(w28), n28: w28.length, prev7: mean(p7), prev28: mean(p28), change28, slope };
}

/* ---------- the glide path ----------
   plan = { start: 'YYYY-MM-DD' | null, pace: 'gentle' | 'steady' | 'bold', l0: minutes (frozen at the start) }
   Week k runs from start + 7k to start + 7k + 6 (by wake date). Its goal applies to the nights of that week.
   At the end of a week with at least 4 nights:
     average ≥ goal − 10 min → reached: next goal = goal + pace (up to the need)
     average ≥ goal − 25 min → close: the goal holds
     otherwise              → missed: the goal eases back towards what you managed (never below the start level)
   Weeks with fewer than 4 nights hold the goal. Everything is recomputed from the nights, so it never drifts. */
export function glide(nights, plan, need, today) {
  const pace = PACES[plan && plan.pace] || PACES.steady;
  if (!plan || !plan.start) {
    const L = levelBefore(nights, addDays(today, 1)), B = L ?? baseLevel(nights, today);
    const goal = B == null ? need : Math.min(need, round5(B + pace));
    return { started: false, pace, need, level: L, goal, weeks: [], eta: goal >= need ? 0 : Math.ceil((need - goal) / pace) };
  }
  const start = plan.start, L0 = plan.l0 ?? levelBefore(nights, start) ?? need;
  let goal = Math.min(need, Math.max(round5(L0 + pace), 0));
  const floor = Math.min(need, round5(L0));
  const weeks = [];
  let k = 0;
  for (; ; k++) {
    const from = addDays(start, 7 * k), to = addDays(from, 6);
    const ns = nightsIn(nights, from, to).map(([, n]) => n.a), avg = mean(ns);
    if (to >= today) { weeks.push({ k, from, to, goal, n: ns.length, avg, status: 'now', daysLeft: diffDays(to, today) + 1 }); break; }
    let status, next = goal;
    if (ns.length < 4) status = 'thin';
    else if (avg >= goal - 10) { status = 'reached'; next = Math.min(need, goal + pace); }
    else if (avg >= goal - 25) status = 'close';
    else { status = 'missed'; next = Math.min(goal, Math.max(floor, goal - pace, round5(avg + pace))); }
    weeks.push({ k, from, to, goal, n: ns.length, avg, status });
    goal = next;
    if (k > 520) break;
  }
  const cur = weeks[weeks.length - 1];
  return { started: true, start, pace, need, level: L0, goal: cur.goal, week: cur, weeks, eta: cur.goal >= need ? 0 : Math.ceil((need - cur.goal) / pace) };
}
/* The goal a given night was judged against: its plan week, or before the plan the rolling one (your two-week level
   plus one step, up to the need). */
export function goalOf(nights, plan, need, g, d) {
  if (g && g.started && d >= g.start) { const w = g.weeks.find(x => d >= x.from && d <= x.to); if (w) return w.goal; return g.goal; }
  const pace = PACES[plan && plan.pace] || PACES.steady, L = baseLevel(nights, d);
  return L == null ? need : Math.min(need, round5(L + pace));
}

/* ---------- one night ---------- */
/* status: ahead (goal met), on (within 20 min), short (20–60 min under), rough (an hour or more under).
   flags: late (onset an hour or more after your usual), early (woke an hour or more before your usual and fell short),
   broken (45 min or more awake, or under 80 % of the time in bed asleep). Only a real miss asks for a reason: a short
   night, or one under the goal that was also broken or late. A night that met its goal never asks. */
export function judge(n, goal, usual) {
  const delta = n.a - goal;
  const status = delta >= 0 ? 'ahead' : delta > -TOL ? 'on' : delta > -60 ? 'short' : 'rough';
  const eff = n.m && n.b ? n.a / n.b : null;
  const flags = {
    late: !!usual && n.on - usual.on >= 60,
    early: !!usual && usual.off - n.off >= 60 && delta < 0,
    broken: n.w >= 45 || (eff != null && eff < 0.8)
  };
  // a night at or over its goal never asks, whatever else happened: the pills still show it
  const ask = status === 'short' || status === 'rough' || (delta < 0 && (flags.broken || flags.late));
  // score out of 100: duration against the goal 50, timing against your usual 20, continuity 15, efficiency 15
  const parts = {
    dur: 50 * clamp((n.a - (goal - 120)) / 120, 0, 1),
    time: usual ? 20 * clamp(1 - Math.abs(n.on - usual.on) / 90, 0, 1) : 15,
    cont: 15 * clamp(1 - (n.w - 15) / 60, 0, 1),
    eff: eff != null ? 15 * clamp((eff - 0.75) / 0.17, 0, 1) : 12
  };
  const score = Math.round(parts.dur + parts.time + parts.cont + parts.eff);
  return { delta, status, flags, ask, eff, score, parts: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, Math.round(v)])) };
}
export const scoreBand = s => s >= 85 ? 'great' : s >= 70 ? 'good' : s >= 55 ? 'fair' : 'low';

/* ---------- debt ---------- */
/* Fourteen nights against the need, the most recent counting most (weight 1 down to 0.35). A night over the need
   pays back half its surplus: sleep cannot be banked one for one, and one hour of debt took about four days of
   extended sleep to recover in Kitamura 2016. The band reads the weighted shortfall per night, so a steady 7 h 15
   against an 8 h 30 need reads as what it is, a chronic gap closed by the glide path, not an emergency:
   low under 20 min a night, moderate 20–50, high above. */
export function debt(nights, need, end) {
  let tot = 0, wsum = 0, n = 0;
  for (let i = 0; i < DEBT_DAYS; i++) {
    const x = nights[addDays(end, -i)]; if (!x) continue;
    const w = 1 - i * 0.05, diff = need - x.a;
    tot += (diff > 0 ? diff : diff * 0.5) * w; wsum += w; n++;
  }
  if (n < 5) return null;
  const min = Math.max(0, Math.round(tot)), perNight = Math.max(0, tot / wsum);
  return { min, n, perNight: Math.round(perNight), band: perNight < 20 ? 'low' : perNight < 50 ? 'moderate' : 'high' };
}

/* ---------- training readiness ---------- */
/* Acute, from last night and the last three nights against this week's goal (your own trend plus one step, not the
   final need), with a high debt as a brake. 'go' = sleep supports hard training, 'steady' = train, but keep the
   hardest work for later, 'easy' = favour technique, mobility or an easy session (a nap helps). */
export function readiness(nights, end, goal, dbt) {
  const last = nights[end]; if (!last) return null;
  const a3 = nightsIn(nights, addDays(end, -2), end).map(([, n]) => n.a), avg3 = a3.length >= 2 ? mean(a3) : null;
  const why = [];
  if (last.a < 360) why.push('lastVeryShort');
  if (avg3 != null && avg3 < goal - 75) why.push('threeShort');
  let level = why.length ? 'easy' : 'go';
  if (level === 'go') {
    if (last.a < goal - 40) why.push('lastShort');
    if (avg3 != null && avg3 < goal - 35) why.push('threeBelow');
    if (dbt && dbt.band === 'high') why.push('debtHigh');
    if (why.length) level = 'steady';
  }
  return { level, why, last: last.a, avg3, n3: a3.length };
}

/* ---------- tonight ---------- */
/* plan.wake = { work, weekend, off } (minutes, null = your median for that kind of day), plan.wind (minutes).
   Lights out is counted back from the wake time: the sleep you aim for, divided by your own efficiency (asleep ÷ in
   bed, from your recorded nights), or plus your usual time awake and 15 min to fall asleep when "in bed" is not
   recorded. A hard training day adds 15 min, and so does a high debt. It is never more than 30 min
   earlier than your usual lights-out: the rest comes over the following nights. */
export function tonight(nights, plan, off, need, goal, wakeDate, end, opts = {}) {
  const type = dayType(wakeDate, off);
  const from = end ? addDays(end, -27) : addDays(wakeDate, -28), to = end || addDays(wakeDate, -1);
  const recentAll = nightsIn(nights, from, to).map(([, n]) => n);
  const same = nightsIn(nights, from, to).filter(([d]) => dayType(d, off) === type).map(([, n]) => n);
  const pool = same.length >= 3 ? same : recentAll;
  const wake = (plan.wake && plan.wake[type] != null) ? plan.wake[type] : (pool.length ? round5(median(pool.map(n => n.off))) : 420);
  const meas = recentAll.filter(n => n.m && n.b > 0);
  const eff = meas.length >= 5 ? clamp(median(meas.map(n => n.a / n.b)), 0.8, 0.97) : null;
  const extra = (opts.hard ? 15 : 0) + (opts.debt && opts.debt.band === 'high' ? 15 : 0);
  const aim = Math.min(need + 30, goal + extra);
  const awake = recentAll.length ? median(recentAll.map(n => n.w)) : 20;
  const inBed = Math.round(eff ? aim / eff : aim + awake + LATENCY);
  let lights = wake - inBed;
  const usualBed = pool.length >= 3 ? Math.round(median(pool.map(n => n.m && n.bs != null ? n.bs : n.on - LATENCY))) : null;
  let capped = false; const full = round5(lights);
  if (usualBed != null && usualBed - lights > STEP_CAP) { lights = usualBed - STEP_CAP; capped = true; }
  lights = round5(lights);
  const wind = plan.wind ?? 45;
  return {
    type, wake, aim, extra, hard: !!opts.hard, inBed: wake - lights, lights, wind: lights - wind, eff,
    usualBed, shift: usualBed == null ? null : usualBed - lights, capped, full,
    caffeine: lights - 480, meal: lights - 150, screens: lights - 60
  };
}

/* ---------- patterns ---------- */
/* What costs sleep, by cause, over `days`: each cause against the nights without any cause, in minutes per night and
   per week (impact × how often it happens). Then the week profile, by the evening the night starts on. */
export function patterns(nights, tags, end, days = 56) {
  const ds = range(end, days).filter(d => nights[d]);
  if (ds.length < 7) return null;
  const ref = ds.filter(d => !causesOf(tags[d]).length);
  const refA = ref.length >= 3 ? mean(ref.map(d => nights[d].a)) : mean(ds.map(d => nights[d].a));
  const refOn = ref.length >= 3 ? median(ref.map(d => nights[d].on)) : median(ds.map(d => nights[d].on));
  const causes = [];
  for (const c of CAUSES) {
    const nn = ds.filter(d => causesOf(tags[d]).includes(c)); if (nn.length < 2) continue;
    const impact = mean(nn.map(d => nights[d].a)) - refA, delay = median(nn.map(d => nights[d].on)) - refOn;
    causes.push({ c, n: nn.length, impact, delay, perWeek: Math.max(0, -impact) * nn.length / (days / 7), dates: nn });
  }
  causes.sort((x, y) => y.perWeek - x.perWeek);
  const week = Array.from({ length: 7 }, (_, wd) => {
    const nn = ds.filter(d => new Date(toMs(addDays(d, -1))).getUTCDay() === wd);
    return { wd, n: nn.length, a: nn.length ? mean(nn.map(d => nights[d].a)) : null, on: nn.length ? median(nn.map(d => nights[d].on)) : null };
  });
  const tagged = ds.filter(d => isClean(tags[d]) || causesOf(tags[d]).length).length;
  return { n: ds.length, days, refA, refOn, refN: ref.length, causes, week, tagged };
}

/* The nights of the last `days` that stand out, each with what probably explains it: the person's own tags first,
   then what the data shows (a Friday or Saturday evening, a time zone change, a hard training day, a nap late the
   day before or in the evening). */
export function irregular(nights, tags, end, goalFn, opts = {}) {
  const out = [];
  for (const d of range(end, opts.days || 14).reverse()) {
    const n = nights[d]; if (!n) continue;
    const j = judge(n, goalFn(d), usualBefore(nights, d));
    const kinds = [];
    if (j.status === 'short' || j.status === 'rough') kinds.push(j.status);
    if (j.flags.late) kinds.push('late');
    if (j.flags.broken) kinds.push('broken');
    if (j.flags.early) kinds.push('early');
    if (!kinds.length) continue;
    const reasons = causesOf(tags[d]).map(c => 'cause.' + c);
    const eve = new Date(toMs(addDays(d, -1))).getUTCDay();
    if (!reasons.length) {
      if (n.z) reasons.push('why.zone');
      if (opts.hard && opts.hard[addDays(d, -1)]) reasons.push('why.hard');
      const p = nights[addDays(d, -1)];
      if (p && p.s && p.s.some(x => x[0] >= 720 && x[0] > p.off)) reasons.push('why.napDay');
      if (n.s && n.s.some(x => x[1] <= n.on - 60)) reasons.push('why.napEve');
      if (eve === 5 || eve === 6) reasons.push('why.weekend');
      if (isClean(tags[d])) reasons.push('why.clean');
    }
    out.push({ d, kinds, reasons, j, untagged: !causesOf(tags[d]).length && !isClean(tags[d]) });
  }
  return out;
}

/* ---------- the coach's reading ----------
   Ranked findings: 2 = act on this first, 1 = worth watching, 0 = going well. Each carries what the screen needs. */
export function insights({ nights, tags, end, need, load, plan, g, off }) {
  const dates = range(end, 28), ds = dates.filter(d => nights[d]); if (ds.length < 5) return null;
  const tr = trend(nights, end), tm = timing(nights, dates, off), reg = sri(nights, dates), pt = patterns(nights, tags, end);
  const ns = ds.map(d => nights[d]), meas = ns.filter(n => n.m && n.b), eff = meas.length >= 5 ? meas.reduce((a, n) => a + n.a, 0) / meas.reduce((a, n) => a + n.b, 0) : null;
  const items = [];
  /* direction: the last four weeks against the four before (or the in-month slope when there is no earlier month) */
  const ch = tr.change28 != null ? tr.change28 : tr.slope != null ? tr.slope * 4 : null;
  if (ch != null) items.push({ k: ch >= 10 ? 'trendUp' : ch <= -10 ? 'trendDown' : 'trendFlat', level: ch <= -10 ? 2 : ch >= 10 ? 0 : 1, v: Math.round(ch), a28: tr.avg28, p28: tr.prev28 });
  const suggested = NEEDS[load] || NEEDS.regular;
  if (need < suggested - 15) items.push({ k: 'needLow', level: 1, v: suggested });
  if (reg.pairs >= 7) items.push({ k: reg.value < 74 ? 'sriLow' : reg.value < 81 ? 'sriMid' : 'sriHigh', level: reg.value < 74 ? 2 : reg.value < 81 ? 1 : 0, v: Math.round(reg.value) });
  const onSd = sd(ns.map(n => n.on));
  if (onSd != null) items.push({ k: onSd > 60 ? 'onsetWide' : 'onsetTight', level: onSd > 60 ? 1 : 0, v: Math.round(onSd), med: tm.onMed });
  if (tm.jetlag != null && Math.abs(tm.jetlag) >= 45) items.push({ k: 'jetlag', level: Math.abs(tm.jetlag) >= 75 ? 2 : 1, v: Math.round(tm.jetlag) });
  if (tm.onMed >= 0 && (load === 'heavy' || load === 'elite')) items.push({ k: 'lateAthlete', level: 1, med: tm.onMed });
  if (eff != null) items.push({ k: eff < 0.85 ? 'effLow' : 'effGood', level: eff < 0.85 ? 1 : 0, v: Math.round(eff * 100) });
  if (pt && pt.causes[0] && pt.causes[0].perWeek >= 20) { const c = pt.causes[0]; items.push({ k: 'cause', level: c.perWeek >= 60 ? 2 : 1, cause: c.c, impact: Math.round(-c.impact), perWeek: Math.round(c.perWeek), n: c.n }); }
  if (g && g.started && g.weeks.length > 1) {
    const done = g.weeks.filter(w => w.status !== 'now'), lastW = done[done.length - 1];
    if (lastW) items.push({ k: 'week_' + lastW.status, level: lastW.status === 'missed' ? 1 : 0, goal: lastW.goal, avg: lastW.avg, n: lastW.n });
  }
  items.sort((x, y) => y.level - x.level);
  return { items, tr, tm, reg, pt, eff };
}
