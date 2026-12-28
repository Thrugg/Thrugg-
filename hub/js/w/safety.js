/* Hub — Safety Net Score: score, savings against the four levels, runway. Read from what the app saves each time it is opened with the
   person's own numbers: history[country][month] = { s score, c savings } and levels = { c country, cur, t [Basic … Excellent] }. The score
   is not worked out again here (its engine sits inside its page), so it is the one the app showed last. It carries that month, and
   the day the app's data was last saved. */
import { dayOf } from '../when.js';
import { num, obj, arr, none, guard } from './kit.js';

const APP = 'safety-net', HREF = '../safety-net/', ID = 'safety';
export const RUNGS = ['basic', 'good', 'vgood', 'excellent'];
export function read(row, now) {
  const no = why => [none(ID, APP, HREF, why)]; if (!row) return no('nodata'); const S = row.data, code = S?.active; if (!S || typeof code !== 'string') return no('unread');
  const p = obj(S.profiles)[code]; if (!p || typeof p !== 'object') return no('unread'); if (p.example) return no('example');
  return [guard(ID, APP, HREF, () => {
    const H = obj(obj(S.history)[code]), today = dayOf(now), month = today.slice(0, 7), m = Object.keys(H).filter(k => /^\d{4}-(0[1-9]|1[0-2])$/.test(k) && k <= month && H[k]).sort().pop(); if (!m) return none(ID, APP, HREF, 'noscore');
    const score = num(H[m].s, 0, 100), saved = num(H[m].c, 0), cost = num(p.essential, .01), lv = obj(S.levels), t = lv.c === code ? arr(lv.t).slice(0, 4).map(x => num(x, 0)) : []; if (score === null) return none(ID, APP, HREF, 'unread');
    const rungs = saved !== null && t.length === 4 && t.every((x, i) => x !== null && x > 0 && (!i || x > t[i - 1])) ? t : null, next = rungs ? rungs.findIndex(x => saved < x) : -1, cur = /^[A-Z]{3}$/.test(lv.cur) ? lv.cur : null;
    const saveDay = row.at === null ? null : dayOf(new Date(row.at)), ago = (+month.slice(0, 4) - +m.slice(0, 4)) * 12 + +month.slice(5) - +m.slice(5), months = saved !== null && cost !== null ? saved / cost : null;
    return { id: ID, app: APP, href: HREF, state: 'ok', value: Math.floor(score), digits: 0, unit: '/100', line: months === null ? ['norunway', {}] : ['runway', { n: months }], fresh: { level: ago > 0 ? 'old' : saveDay === today ? 'now' : 'near', what: 'month', month: m, ago, day: saveDay },
      viz: rungs ? { type: 'rungs', saved, rungs, next, cur } : null };
  })];
}
