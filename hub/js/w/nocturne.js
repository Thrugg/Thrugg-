/* Hub — Nocturne: last night against its goal, and what it means for training today. Worked out by Nocturne's own coach (nocturne/js, read only),
   in the order of model() in nocturne/js/ui.js. Readiness is about one morning: when last night is not there yet, the last known night is
   shown as what it is, an older night, and its readiness is told in the past ("that morning"), never as today's. */
import { glide, goalOf, debt, readiness, PACES } from '../../../nocturne/js/coach.js';
import { morningOf } from '../../../nocturne/js/sleep.js';
import { isDay, fresh, dayOf } from '../when.js';
import { num, obj, none, guard } from './kit.js';

const APP = 'nocturne', HREF = '../nocturne/', ID = 'night';
/* older saves had one wake time and another plan: as migrate() in nocturne/js/store.js */
function planOf(x) { const p = { wind: 45, ...obj(x) }; if (typeof p.wake === 'number' || p.wake == null) p.wake = { work: p.wake ?? null, weekend: null, off: null }; if ('gain' in p || 'conv' in p || 'base' in p) { p.start = null; p.l0 = null; } if (!PACES[p.pace]) p.pace = 'steady'; if (p.start != null && !isDay(p.start)) p.start = null; return p; }
export function read(row, now) {
  const no = why => [none(ID, APP, HREF, why)]; if (!row) return no('nosync'); const S = row.data; if (!S || !S.nights || typeof S.nights !== 'object' || Array.isArray(S.nights)) return no('unread'); if (S.demo) return no('example');
  return [guard(ID, APP, HREF, () => {
    const today = dayOf(now), nights = {}; for (const [d, n] of Object.entries(S.nights)) if (isDay(d) && d <= today && n && num(n.a, 1, 1200) !== null && num(n.on) !== null && num(n.off) !== null) nights[d] = { w: 0, ...n };
    const end = Object.keys(nights).sort().pop(); if (!end) return none(ID, APP, HREF, 'nonight');
    const need = num(S.target, 180, 840) ?? 510, plan = planOf(S.plan), g = glide(nights, plan, need, today), goal = num(goalOf(nights, plan, need, g, end), 120, 900); if (goal === null) return null;
    const morning = morningOf(now), isLast = end >= morning, a = nights[end].a, r = readiness(nights, end, goal, debt(nights, need, end)); if (!r) return null;
    return { id: ID, app: APP, href: HREF, state: 'ok', value: a, digits: 0, unit: 'min', line: [(isLast ? 'ready.' : 'then.') + r.level, { goal }], fresh: isLast ? { level: 'now', what: 'night', day: end, ago: 0 } : fresh('night', end, morning, 0), viz: { type: 'ring', part: a / goal } };
  })];
}
