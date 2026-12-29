/* Hub — Forge: weight and cut, DEXA-calibrated body fat, Arena. The figures come from Forge's own calculations (forge/js, read only),
   put together as in model() of forge/js/ui.js, so that both apps say the same. */
import * as C from '../../../forge/js/calc.js';
import { bodySource, mergeLogs, dxaCalibration, compAt, ANCHOR } from '../../../forge/js/renpho.js';
import { DOMAINS, FORM_DAYS, EVENTS } from '../../../forge/js/data.js';
import { isDay, fresh, ageDays, dayOf } from '../when.js';
import { num, obj, arr, none, guard } from './kit.js';

const APP = 'forge', HREF = '../forge/', IDS = ['weight', 'fat', 'arena'], KG = [20, 400], LB = 2.20462;
/* only days that exist, up to today, with weights that can be true */
function tidy(days, today) {
  const o = {}; for (const [d, v] of Object.entries(obj(days))) { if (!isDay(d) || d > today || !v || typeof v !== 'object') continue; const r = { ...v, m: arr(v.m) };
    for (const [k, lo, hi] of [['w', ...KG], ['bf', 2, 75], ['fm', .5, 300], ['ffm', 5, 300]]) if (r[k] != null) { r[k] = num(r[k], lo, hi); if (r[k] === null) delete r[k]; } o[d] = r; } return o;
}
export function read(row, now) {
  const all = why => IDS.map(id => none(id, APP, HREF, why));
  if (!row) return all('nodata'); const S = row.data; if (!S || !S.logs && !S.renpho && !S.prs) return all('unread'); if (S.demo) return all('example');
  const today = dayOf(now), p = obj(S.profile), rows = tidy(obj(S.renpho).rows, today), logs = tidy(S.logs, today), src = bodySource({ body: obj(S.body), renpho: { rows } });
  const L = mergeLogs(logs, { rows }, src), points = Object.entries(L).filter(([, v]) => v.w > 0).map(([date, v]) => ({ date, w: v.w })).sort((a, b) => a.date < b.date ? -1 : 1), series = C.trendSeries(points);
  const one = (id, fn) => guard(id, APP, HREF, fn), ok = (id, x) => ({ id, app: APP, href: HREF, state: 'ok', ...x }), lb = p.units === 'imperial', show = kg => lb ? kg * LB : kg, unit = lb ? 'lb' : 'kg';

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
