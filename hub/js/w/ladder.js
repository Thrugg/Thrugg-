/* Hub — The Funds Ladder: the next rung, what is missing, and when it lands. Worked out by Ladder's own engine (ladder/js/engine.js, read
   only) from the rungs as they were last saved, the monthly amount and the sharing rule, so Hub and the app say the same.
   A rung can take figures from another app. Ladder reads those on the device; here they come from the same account (rows.js keeps nothing of
   Gains & Greeks and Écurie but the one value a rung can use). Without that value the typed one counts, as in Ladder. */
import { targetOf, needOf, fillOf, isFull, nextRung, project, pace, thisMonth, addMonths } from '../../../ladder/js/engine.js';
import { dayOf, fresh } from '../when.js';
import { num, obj, arr, none, guard } from './kit.js';
import { gather } from '../brief.js';

const APP = 'ladder', HREF = '../ladder/', ID = 'ladder', MONTH = /^\d{4}-(0[1-9]|1[0-2])$/, MAX = 1e9;
export const KINDS = ['safety', 'move', 'dog', 'events', 'etf', 'car', 'custom'];
/* one rung with the figures it takes from elsewhere; `by` is the app it depends on. The same rules as eff() in ladder/js/ui.js. */
function linked(r, cur, rows) {
  if (!r.link) return r;
  if (r.kind === 'safety' || r.kind === 'move') {
    const x = obj(rows['safety-net']?.data), p = obj(obj(x.profiles)[x.active]), by = 'safety-net';
    if (r.kind === 'move') { const m = obj(x.moveNeed), v = num(m.through, .01, MAX); return v !== null && m.cur === cur ? { ...r, parts: null, target: v, by } : r; }
    const saved = num(p.savings, 0, MAX), lv = obj(x.levels), own = lv.c === x.active && Array.isArray(lv.t), top = own ? num(lv.t[3], .01, MAX) : null; if (saved === null || p.example || own && lv.cur && lv.cur !== cur) return r;
    return { ...r, parts: null, saved, target: top ?? r.target, by, ex: top === null ? r.ex : 0 };
  }
  if (cur === 'EUR' && r.kind === 'etf') { const v = num(obj(rows['gains-greeks']?.data).cap, .01, MAX); return v === null ? r : { ...r, saved: v, by: 'gains-greeks' }; }
  if (r.kind === 'car') { const c = obj(obj(rows.ecurie?.data).ladder), v = num(c.target, .01, MAX); return v !== null && (c.cur || 'EUR') === cur ? { ...r, parts: null, target: Math.round(v), by: 'ecurie', from: typeof c.name === 'string' ? c.name : '' } : r; }
  return r;
}
/* a rung whose figures can be trusted. The engine turns rubbish into 0, which here would be a wrong number, so rubbish is stopped before it. */
const sound = r => (typeof r.id === 'string' && r.id !== '' || Number.isFinite(r.id)) && (Array.isArray(r.parts) && r.parts.length ? r.parts.every(p => p && num(p.amt, 0, MAX) !== null) : (r.parts == null || Array.isArray(r.parts)) && num(r.target, 0, MAX) !== null) && num(r.saved, 0, MAX) !== null;

/* the money logged up to this month; an entry that makes no sense is left out */
const logOf = (S, start) => arr(S.log).filter(e => e && MONTH.test(String(e.d).slice(0, 7)) && String(e.d).slice(0, 7) <= start && num(e.amt, 0, MAX) !== null);

export function read(row, now, rows = {}) {
  const no = why => [none(ID, APP, HREF, why)]; if (!row) return no('nodata'); const S = row.data; if (!S || !Array.isArray(S.rungs)) return no('unread');
  return [guard(ID, APP, HREF, () => {
    const cur = /^[A-Z]{3}$/.test(S.cur) ? S.cur : null; if (!S.rungs.length) return none(ID, APP, HREF, 'norung'); if (S.rungs.length > 200 || S.rungs.some(r => !r || typeof r !== 'object' || Array.isArray(r))) return null;
    const R = S.rungs.map(r => linked(r, cur, rows)).filter(r => !r.ex).map(r => ({ ...r, due: MONTH.test(r.due) ? r.due : null })); if (!R.length) return none(ID, APP, HREF, 'example');       // the app's invented rungs
    if (!R.every(sound) || new Set(R.map(r => String(r.id))).size !== R.length) return null;
    const n = nextRung(R); if (!n) return none(ID, APP, HREF, R.some(r => r.paused && needOf(r) > 0) ? 'rungspaused' : R.every(isFull) ? 'rungsfull' : 'norung');
    const start = thisMonth(now), monthly = num(S.monthly, 0, MAX), opts = { infl: num(S.infl, 0, 100) ?? 0 }, plan = m => project(R, m, S.rule, start, opts).by, P = monthly ? plan(monthly) : null, p = P?.[n.id];
    const land = monthly === null || monthly === 0 ? ['landNone', {}] : p.when ? ['land', { month: p.when, a: monthly }] : ['landNever', { a: monthly }];
    /* the one line under it, the most useful first: money that really goes in is well below the plan (Ladder's own threshold), then the date set for the rung, then what follows */
    const log = logOf(S, start), real = pace(log, monthly || 0, start), slow = real.n && real.len >= 2 && real.ratio !== null && real.ratio < .85, at = slow ? plan(real.avg)[n.id].when : null, late = p?.late;
    const after = P && R.filter(r => r !== n && !r.paused && needOf(r) > 0 && P[r.id].when).sort((a, b) => P[a.id].months - P[b.id].months)[0];
    const line = slow ? at ? ['paceReal', { a: real.avg, month: at }] : ['paceNone', { a: real.avg }] : n.due ? p?.when ? late > 0 ? ['dueLate', { month: n.due, n: late }] : ['dueOk', { month: n.due }] : ['due', { month: n.due }] : after ? ['thenRung', { rung: name(after), month: P[after.id].when }] : ['rungsLeft', { n: R.filter(isFull).length, of: R.length }];
    /* the figures are as old as the older of the two copies they come from; money moves by the month, so this month's still counts */
    const ats = [row.at, ...n.by ? [rows[n.by].at] : []], day = ats.includes(null) ? null : dayOf(new Date(Math.min(...ats))), f = day && fresh('saved', day, dayOf(now));
    return { id: ID, app: APP, href: HREF, state: 'ok', value: needOf(n), cur, digits: 0, unit: '', rung: name(n), target: targetOf(n), land, line, fresh: !f ? { level: 'old', what: 'savedNever' } : { ...f, level: f.ago === 0 ? 'now' : day.slice(0, 7) === start ? 'near' : 'old' }, viz: { type: 'bar', part: fillOf(n) } };
  })];
}
/* the name typed for a rung, or its kind, put into words by ui.js */
const name = r => typeof r.name === 'string' && r.name.trim() ? { own: r.name.trim() } : r.from ? { car: r.from } : { kind: KINDS.includes(r.kind) ? r.kind : 'custom' };

/* ---------- the streak and the flag ---------- */
/* Savings: flagged as soon as the monthly average really put in is under the monthly amount stored in Ladder. The amount itself is the
   threshold, nothing is taken off it. The average is Ladder's own (pace(): up to six months, a month without an entry counts as 0, the current
   one only once something is logged); under two months there is no pace yet. Compared in whole euros, as they are shown. */
export const SAVING_SPAN = 6, SAVING_MIN = 2;
export function more(row, now) {
  const S = row?.data; if (!S || !Array.isArray(S.rungs)) return []; const start = thisMonth(now), log = logOf(S, start), monthly = num(S.monthly, .01, MAX), real = pace(log, monthly || 0, start, SAVING_SPAN); if (!real.n) return [];
  const to = real.thisMonth ? start : addMonths(start, -1), cur = /^[A-Z]{3}$/.test(S.cur) ? S.cur : null, saved = row.at === null ? null : dayOf(new Date(row.at)).slice(0, 7);
  return gather([
    () => ({ at: 'streak', id: 'putin', href: HREF, n: real.streak, month: real.streak ? to : real.months.filter(m => real.per[m] > 0).pop() ?? null }),
    /* a copy from an earlier month cannot know what was put in since */
    () => monthly !== null && saved === start && real.len >= SAVING_MIN && Math.round(real.avg) < Math.round(monthly) ? { at: 'flag', id: 'saving', app: APP, x: { a: real.avg, m: monthly, cur, from: addMonths(to, 1 - real.len), to } } : null
  ]);
}
