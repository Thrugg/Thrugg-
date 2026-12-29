/* Hub — Safety Net Score: score, savings against the four levels, runway. Read from what the app saves each time it is opened with the
   person's own numbers: history[country][month] = { s score, c savings } and levels = { c country, cur, t [Basic … Excellent] }. The score
   is not worked out again here (its engine sits inside its page), so it is the one the app showed last. It carries that month, and
   the day the app's data was last saved. */
import { dayOf } from '../when.js';
import { num, obj, arr, none, guard } from './kit.js';
import { gather } from '../brief.js';

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/, back = m => m.slice(5) === '01' ? `${m.slice(0, 4) - 1}-12` : `${m.slice(0, 5)}${String(m.slice(5) - 1).padStart(2, '0')}`;
const APP = 'safety-net', HREF = '../safety-net/', ID = 'safety';
export const RUNGS = ['basic', 'good', 'vgood', 'excellent'];
export function read(row, now) {
  const no = why => [none(ID, APP, HREF, why)]; if (!row) return no('nodata'); const S = row.data, code = S?.active; if (!S || typeof code !== 'string') return no('unread');
  const p = obj(S.profiles)[code]; if (!p || typeof p !== 'object') return no('unread'); if (p.example) return no('example');
  return [guard(ID, APP, HREF, () => {
    const H = obj(obj(S.history)[code]), today = dayOf(now), month = today.slice(0, 7), m = Object.keys(H).filter(k => MONTH.test(k) && k <= month && H[k]).sort().pop(); if (!m) return none(ID, APP, HREF, 'noscore');
    const score = num(H[m].s, 0, 100), saved = num(H[m].c, 0), cost = num(p.essential, .01), lv = obj(S.levels), t = lv.c === code ? arr(lv.t).slice(0, 4).map(x => num(x, 0)) : []; if (score === null) return none(ID, APP, HREF, 'unread');
    const rungs = saved !== null && t.length === 4 && t.every((x, i) => x !== null && x > 0 && (!i || x > t[i - 1])) ? t : null, next = rungs ? rungs.findIndex(x => saved < x) : -1, cur = /^[A-Z]{3}$/.test(lv.cur) ? lv.cur : null;
    const saveDay = row.at === null ? null : dayOf(new Date(row.at)), ago = (+month.slice(0, 4) - +m.slice(0, 4)) * 12 + +month.slice(5) - +m.slice(5), months = saved !== null && cost !== null ? saved / cost : null;
    return { id: ID, app: APP, href: HREF, state: 'ok', value: Math.floor(score), digits: 0, unit: '/100', line: months === null ? ['norunway', {}] : ['runway', { n: months }], fresh: { level: ago > 0 ? 'old' : saveDay === today ? 'now' : 'near', what: 'month', month: m, ago, day: saveDay },
      viz: rungs ? { type: 'rungs', saved, rungs, next, cur } : null };
  })];
}

/* ---------- the brief and the streak ---------- */
export function more(row, now) {
  const v = read(row, now)[0]; if (v.state !== 'ok') return []; const S = row.data, H = obj(obj(S.history)[S.active]), month = dayOf(now).slice(0, 7), c = m => num(obj(H[m]).c, 0);
  return gather([
    /* the next level at the monthly amount stored in the app, rounded up to whole months as the app does */
    () => {
      const x = { v: v.value }, z = v.viz, put = num(S.profiles[S.active].monthlySaving, .01, 1e9), gap = z && z.next >= 0 ? z.rungs[z.next] - z.saved : 0;
      return { at: 'brief', id: 'safety', fresh: v.fresh, x: !z ? x : z.next < 0 ? { ...x, top: true } : { ...x, rung: RUNGS[z.next], a: z.rungs[z.next], cur: z.cur, ...(put ? { n: Math.ceil(gap / put), put } : {}) } };
    },
    /* months in a row that ended with more savings than the month before. The current month counts once it does; until then the row stands. */
    () => {
      const up = m => c(m) !== null && c(back(m)) !== null && c(m) > c(back(m)); let m = up(month) ? month : back(month), n = 0; if (c(m) === null || c(back(m)) === null) return null;
      const end = m; while (up(m)) { n++; m = back(m); } return { at: 'streak', id: 'grew', href: HREF, n, month: n ? end : null };
    }
  ]);
}
