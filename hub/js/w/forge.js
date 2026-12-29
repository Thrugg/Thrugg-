/* Hub — Forge: weight and cut, DEXA-calibrated body fat, Arena. The figures come from Forge's own calculations (forge/js, read only),
   put together as in model() of forge/js/ui.js, so that both apps say the same. */
import * as C from '../../../forge/js/calc.js';
import { bodySource, mergeLogs, dxaCalibration, compAt, ANCHOR } from '../../../forge/js/renpho.js';
import { DOMAINS, FORM_DAYS, EVENTS } from '../../../forge/js/data.js';
import { isDay, fresh, ageDays, dayNum, dayOf } from '../when.js';
import { num, obj, arr, none, guard } from './kit.js';
import { gather } from '../brief.js';

const APP = 'forge', HREF = '../forge/', IDS = ['weight', 'fat', 'arena'], KG = [20, 400], LB = 2.20462;
/* only days that exist, up to today, with weights that can be true */
function tidy(days, today) {
  const o = {}; for (const [d, v] of Object.entries(obj(days))) { if (!isDay(d) || d > today || !v || typeof v !== 'object') continue; const r = { ...v, m: arr(v.m) };
    for (const [k, lo, hi] of [['w', ...KG], ['bf', 2, 75], ['fm', .5, 300], ['ffm', 5, 300]]) if (r[k] != null) { r[k] = num(r[k], lo, hi); if (r[k] === null) delete r[k]; } o[d] = r; } return o;
}
/* the weights as Forge sees them: one a day, the scale first where it is the source, and the trend through them */
function base(S, now) {
  const today = dayOf(now), p = obj(S.profile), rows = tidy(obj(S.renpho).rows, today), logs = tidy(S.logs, today), src = bodySource({ body: obj(S.body), renpho: { rows } });
  const L = mergeLogs(logs, { rows }, src), points = Object.entries(L).filter(([, v]) => v.w > 0).map(([date, v]) => ({ date, w: v.w })).sort((a, b) => a.date < b.date ? -1 : 1), series = C.trendSeries(points), lb = p.units === 'imperial';
  return { today, p, rows, src, points, series, show: kg => lb ? kg * LB : kg, unit: lb ? 'lb' : 'kg' };
}
const refused = row => !row ? 'nodata' : !row.data || !row.data.logs && !row.data.renpho && !row.data.prs ? 'unread' : row.data.demo ? 'example' : null;
export function read(row, now) {
  const all = why => IDS.map(id => none(id, APP, HREF, why)), no = refused(row); if (no) return all(no);
  const S = row.data, { today, p, rows, src, points, series, show, unit } = base(S, now), one = (id, fn) => guard(id, APP, HREF, fn), ok = (id, x) => ({ id, app: APP, href: HREF, state: 'ok', ...x });

  const weight = one('weight', () => {
    const last = points.at(-1); if (!last) return none('weight', APP, HREF, 'noweight');
    const cut = cutOf(obj(S.plan), series, today); return ok('weight', { value: show(last.w), digits: 1, unit, fresh: fresh('weighed', last.date, today), ...(cut ? { line: cut.left == null ? ['cutSince', { kg: show(cut.lost), unit, day: cut.since }] : cut.left <= 0 ? ['cutDone', { kg: show(cut.lost), unit }] : ['cut', { kg: show(cut.lost), left: show(cut.left), unit }], viz: cut.part == null ? null : { type: 'bar', part: cut.part } } : { line: null, viz: null }) });
  });

  /* as composition() in Forge: the scale is the source, a DEXA anchors it, the last reading is at most 30 days old */
  const fat = one('fat', () => {
    const scans = arr(S.scans).filter(s => s && isDay(s.date) && s.date <= today), last = Object.keys(rows).filter(d => rows[d].bf > 0).sort().pop();
    if (src !== 'renpho' || !last) return none('fat', APP, HREF, 'noscale'); const cal = dxaCalibration(rows, scans, ANCHOR.days, today); if (!cal) return none('fat', APP, HREF, 'nodexa');
    if (ageDays(last, today) > 30) return none('fat', APP, HREF, 'scaleold'); const e = compAt(rows, cal.anchors, last); if (!e || e.ffm == null || num(e.bf, 2, 75) === null) return null;
    return ok('fat', { value: e.bf, digits: 1, unit: '%', line: ['dexa', { sd: e.sd, day: e.anchor }], fresh: fresh('measured', last, today), viz: { type: 'range', at: e.bf, lo: e.bf - e.sd, hi: e.bf + e.sd } });
  });

  const arena = one('arena', () => {
    if (p.sex !== 'm' && p.sex !== 'f') return none('arena', APP, HREF, 'noarena'); const prs = arr(S.prs).filter(x => x && typeof x === 'object' && isDay(x.date) && x.date <= today && x.event in EVENTS);
    if (!prs.length) return none('arena', APP, HREF, 'noarena'); const kg = series.length ? series.at(-1).trend : null, dob = isDay(p.dob) ? p.dob : null;
    const F = C.arena(prs, { sex: p.sex, kg: kg || (p.sex === 'f' ? 62 : 80), age: C.ageAt(dob, today) ?? 30, dob }, null, today).fm.trained;
    const dom = DOMAINS.map(d => ({ d, v: num(F.dom[d], 0, 100) })), seen = dom.filter(x => x.v > 0); if (F.nDom < 3 || num(F.balance, 0, 100) === null) return none('arena', APP, HREF, 'fewdomains');
    const weak = seen.reduce((a, b) => b.v < a.v ? b : a), last = prs.map(x => x.date).sort().pop();
    return ok('arena', { value: Math.floor(F.balance), digits: 0, unit: '', line: [F.provisional ? 'weakOf' : 'weak', { dom: weak.d, v: Math.floor(weak.v), n: F.nDom, of: F.of }], fresh: fresh('tested', last, today, FORM_DAYS), viz: { type: 'domains', dom, weak: weak.d } });
  });
  return [weight, fat, arena];
}

/* Progress of a cut that was applied: on the trend, from the day it started to now, towards the goal weight if there is one. */
export function cutOf(plan, series, today) {
  if (plan.mode !== 'cut' || !isDay(plan.applied) || plan.applied > today || !series.length) return null;
  const a = [...series].reverse().find(s => s.date <= plan.applied) || series[0], now = series.at(-1); if (Math.abs(ageDays(a.date, plan.applied)) > 14 || now.date < plan.applied) return null;
  const lost = a.trend - now.trend, goal = num(plan.goalKg, ...KG), aim = goal !== null && goal < a.trend; return { since: plan.applied, lost, left: aim ? now.trend - goal : null, part: aim ? Math.max(0, Math.min(1, lost / (a.trend - goal))) : null };
}

/* ---------- the brief, the streak and the flag ---------- */
/* Off the pace: how far a week's change may be from the plan, in kg a week, before it counts as off. Forge's own rule (weeklyReview() in
   forge/js/coach.js): 40 % of the planned change, 0.15 kg at least. */
export const PACE_TOL = planned => Math.max(.15, .4 * Math.abs(planned));
export const FLAG_AGE = 3;                                    // days: a trend whose last weighing is older says nothing about now (Forge's rule too)
/* the trend at the newest weighing that is 7 to 10 days before `p`; none there, no comparison */
const weekBefore = (series, p) => { const x = [...series].reverse().find(s => ageDays(s.date, p.date) >= 7); return x && ageDays(x.date, p.date) <= 10 ? x : null; };
/* the last two weeks of the trend against the pace stored in the plan. Only a cut stores one (ratePct, % of body weight a week); for the other
   modes Forge estimates it from energy use, so there is nothing stored to compare with. */
export function offPace(S, series, today) {
  const plan = obj(S.plan), rate = num(plan.ratePct, .05, 3), safe = obj(S.safety); if (plan.mode !== 'cut' || rate === null || !isDay(plan.applied) || safe.under18 || safe.preg || safe.ed || safe.med) return null;       // with one of these four Forge plans no loss
  const c = series.at(-1); if (!c || ageDays(c.date, today) > FLAG_AGE) return null; const b = weekBefore(series, c), a = b && weekBefore(series, b); if (!a || a.date < plan.applied) return null;
  const weeks = [[a, b], [b, c]].map(([x, y]) => { const days = ageDays(x.date, y.date), planned = -rate / 100 * x.trend; return { planned: planned * days / 7, off: (y.trend - x.trend) * 7 / days - planned, tol: PACE_TOL(planned) }; });
  if (!weeks.every(w => w.off > w.tol) && !weeks.every(w => w.off < -w.tol)) return null;                      // both weeks, on the same side
  return { d: c.trend - a.trend, planned: weeks[0].planned + weeks[1].planned, days: ageDays(a.date, c.date), day: c.date };
}
export function more(row, now) {
  if (refused(row)) return []; const S = row.data, { today, points, series, show, unit } = base(S, now), last = points.at(-1), views = read(row, now), at = id => views.find(x => x.id === id);
  return gather([
    () => { const v = at('weight'); if (v.state !== 'ok') return null; const c = series.at(-1), a = weekBefore(series, c); return { at: 'brief', id: 'weight', fresh: v.fresh, x: { v: v.value, unit, ...(a ? { d: show(c.trend - a.trend), n: ageDays(a.date, c.date) } : {}) } }; },
    () => { const v = at('arena'); if (v.state !== 'ok') return null; const { dom, n, of } = v.line[1]; return { at: 'brief', id: 'arena', fresh: v.fresh, x: { v: v.value, dom, ...(v.line[0] === 'weakOf' ? { n, of } : {}) } }; },
    /* today may still come: the row goes on until the end of the day after the last weighing */
    () => { if (!last) return null; const days = new Set(points.map(p => dayNum(p.date))); let n = 0, d = dayNum(last.date); if (ageDays(last.date, today) <= 1) while (days.has(d--)) n++; return { at: 'streak', id: 'weighed', href: HREF, n, day: last.date }; },
    () => { const f = offPace(S, series, today); return f && { at: 'flag', id: 'weight', app: APP, x: { d: show(f.d), p: show(f.planned), unit, n: f.days, day: f.day } }; }
  ]);
}
