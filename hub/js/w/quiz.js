/* Hub — days in a row with a finished daily quiz: Méridien from the account, Firmament from this device, where it is the only copy (that app
   does not sync). Both keep { last: day, n } and count a day by the device's date; a row lives until the end of the day after `last`, as in
   liveStreak() of their js/quiz.js. */
import { isDay, ageDays, dayOf } from '../when.js';
import { num, obj } from './kit.js';
import { gather } from '../brief.js';
export const read = () => [];                                 // no widget
export function live(streak, today) {
  const s = obj(streak), n = num(s.n, 1, 1e5); if (n === null || !Number.isInteger(n) || !isDay(s.last) || s.last > today) return null;
  return { n: ageDays(s.last, today) <= 1 ? n : 0, day: s.last };
}
export function more(row, now, rows, device) {
  const one = (id, href, data) => () => { const s = live(obj(data).streak, dayOf(now)); return s && { at: 'streak', id, href, ...s }; };
  return gather([one('meridien', '../meridien/', row?.data), one('firmament', '../firmament/', device?.firmament)]);
}
