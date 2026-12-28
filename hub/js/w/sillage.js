/* Hub — Sillage: what is worn today. Sillage works its suggestion out on the spot, from a weather forecast that stays on the device, and does not
   save it: what is saved is the bottle one logs. So this is today's logged bottle, or nothing. */
import { dayOf } from '../when.js';
import { arr, none, guard } from './kit.js';

const APP = 'sillage', HREF = '../sillage/', ID = 'scent', text = v => typeof v === 'string' ? v.trim() : '';
export function read(row, now) {
  const no = why => [none(ID, APP, HREF, why)]; if (!row) return no('nodata'); const S = row.data; if (!S || !Array.isArray(S.bottles)) return no('unread');
  return [guard(ID, APP, HREF, () => {
    const today = dayOf(now), own = S.bottles.filter(b => b && typeof b === 'object' && !b.ex && b.id != null && text(b.name)); if (!own.length) return none(ID, APP, HREF, S.bottles.length ? 'example' : 'nobottle');
    const w = arr(S.wears).filter(x => x && x.d === today).map(x => own.find(b => b.id === x.b)).filter(Boolean).pop(); if (!w) return none(ID, APP, HREF, 'nopick');
    return { id: ID, app: APP, href: HREF, state: 'ok', value: text(w.name), digits: 0, unit: '', line: text(w.house) ? ['house', { house: text(w.house) }] : null, fresh: { level: 'now', what: 'worn', day: today, ago: 0 }, viz: null };
  })];
}
