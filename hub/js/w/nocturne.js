/* Hub — Nocturne: last night against its goal, and what it means for training today. Worked out by Nocturne's own coach (nocturne/js, read only),
   in the order of model() in nocturne/js/ui.js. Readiness is about one morning: when last night is not there yet, the last known night is
   shown as what it is, an older night, and its readiness is told in the past ("that morning"), never as today's. */
import { glide, goalOf, debt, readiness, tonight, PACES } from '../../../nocturne/js/coach.js';
import { morningOf, addDays } from '../../../nocturne/js/sleep.js';
import { isDay, fresh, ageDays, dayOf } from '../when.js';
import { num, obj, arr, none, guard } from './kit.js';
import { gather } from '../brief.js';

const APP = 'nocturne', HREF = '../nocturne/', ID = 'night';
/* older saves had one wake time and another plan: as migrate() in nocturne/js/store.js */
function planOf(x) { const p = { wind: 45, ...obj(x) }; if (typeof p.wake === 'number' || p.wake == null) p.wake = { work: p.wake ?? null, weekend: null, off: null }; if ('gain' in p || 'conv' in p || 'base' in p) { p.start = null; p.l0 = null; } if (!PACES[p.pace]) p.pace = 'steady'; if (p.start != null && !isDay(p.start)) p.start = null; return p; }
const refused = row => { if (!row) return 'nosync'; const S = row.data; return !S || !S.nights || typeof S.nights !== 'object' || Array.isArray(S.nights) ? 'unread' : S.demo ? 'example' : null; };
function base(S, now) {
  const today = dayOf(now), nights = {}; for (const [d, n] of Object.entries(S.nights)) if (isDay(d) && d <= today && n && num(n.a, 1, 1200) !== null && num(n.on) !== null && num(n.off) !== null) nights[d] = { w: 0, ...n };
  const end = Object.keys(nights).sort().pop(), stored = num(S.target, 180, 840), need = stored ?? 510, plan = planOf(S.plan), g = glide(nights, plan, need, today), morning = morningOf(now);
  return { nights, end, stored, need, plan, morning, isLast: end >= morning, goalAt: d => num(goalOf(nights, plan, need, g, d), 120, 900) };
}
export function read(row, now) {
  const no = refused(row); if (no) return [none(ID, APP, HREF, no)];
  return [guard(ID, APP, HREF, () => {
    const { nights, end, need, morning, isLast, goalAt } = base(row.data, now); if (!end) return none(ID, APP, HREF, 'nonight');
    const goal = goalAt(end); if (goal === null) return null; const a = nights[end].a, r = readiness(nights, end, goal, debt(nights, need, end)); if (!r) return null;
    return { id: ID, app: APP, href: HREF, state: 'ok', value: a, digits: 0, unit: 'min', line: [(isLast ? 'ready.' : 'then.') + r.level, { goal }], fresh: isLast ? { level: 'now', what: 'night', day: end, ago: 0 } : fresh('night', end, morning, 0), viz: { type: 'ring', part: a / goal } };
  })];
}

/* ---------- the brief, the streak and the flag ---------- */
/* Sleep debt: minutes a night under the stored target, over 14 nights, from which it is flagged. This is where Nocturne itself starts to call
   the debt high (debt() in nocturne/js/coach.js: recent nights weigh more, a longer night pays back half). */
export const DEBT_FLAG = 50, FLAG_AGE = 3;                    // FLAG_AGE: days since the last night on file; older says nothing about now
/* the day tonight ends on, as wakeDate() in nocturne/js/ui.js: before five in the morning it is still the same night */
const wakeDay = now => now.getHours() < 5 ? dayOf(now) : addDays(dayOf(now), 1);
export function more(row, now) {
  if (refused(row)) return []; const S = row.data, { nights, end, stored, need, plan, morning, isLast, goalAt } = base(S, now); if (!end) return [];
  return gather([
    () => {
      if (!isLast) return null; const x = { a: nights[end].a }, wd = wakeDay(now), goal = goalAt(wd), off = arr(S.off).filter(r => r && isDay(r.a) && isDay(r.b));
      const wind = num(plan.wind, 0, 240) ?? 45, wake = Object.fromEntries(['work', 'weekend', 'off'].map(k => [k, num(obj(plan.wake)[k], 0, 1439)])), tn = goal === null ? null : tonight(nights, { ...plan, wind, wake }, off, need, goal, wd, end, { hard: !!obj(S.hard)[addDays(wd, -1)], debt: debt(nights, need, end) }), out = num(tn?.lights, -720, 1440);
      return { at: 'brief', id: 'sleep', fresh: { level: 'now', what: 'night', day: end, ago: 0 }, x: out === null ? x : { ...x, out } };
    },
    /* nights in a row that met their own goal, back from the last one on file. A night that is not on file ends the row; when the newest is
       older than yesterday's there is no row to speak of, and nothing is said. */
    () => {
      if (ageDays(end, morning) > 1) return null; let n = 0, d = end; const met = d => { const g = goalAt(d); return g !== null && nights[d].a >= g; };
      while (nights[d] && met(d)) { n++; d = addDays(d, -1); } return { at: 'streak', id: 'goal', href: HREF, n, day: n ? end : Object.keys(nights).sort().reverse().find(met) ?? null };
    },
    () => { if (stored === null || ageDays(end, morning) > FLAG_AGE) return null; const d = debt(nights, stored, end); return d && d.perNight >= DEBT_FLAG ? { at: 'flag', id: 'sleep', app: APP, x: { p: d.perNight, need: stored, n: d.n, day: end } } : null; }
  ]);
}
