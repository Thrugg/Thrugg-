/* Hub — Tandem: the cards due now, counted by Tandem's own queue (tandem/js/engine.js, read only) on the cards as they were last saved. A
   review made since on a device that has not synced is not in it, which is why the figure carries the day it was saved. */
import { buildQueue, minutesLeft } from '../../../tandem/js/engine.js';
import { dayOf, fresh } from '../when.js';
import { num, obj, arr, none, guard } from './kit.js';

const APP = 'tandem', HREF = '../tandem/', ID = 'cards';
export function read(row, now) {
  const no = why => [none(ID, APP, HREF, why)]; if (!row) return no('nodata'); const S = row.data; if (!S || !S.cards || typeof S.cards !== 'object' || Array.isArray(S.cards)) return no(S && S.setup === false ? 'notstarted' : 'unread'); if (!S.setup) return no('notstarted');
  return [guard(ID, APP, HREF, () => {
    const cards = Object.fromEntries(Object.entries(S.cards).filter(([, c]) => c && typeof c === 'object' && Number.isFinite(Date.parse(c.due))));
    if (Object.keys(S.cards).length && !Object.keys(cards).length) return null;                         // every card unreadable: another format
    const q = buildQueue({ ...S, cards, decks: obj(S.decks), own: arr(S.own).filter(c => c && c.id), newPerDay: num(S.newPerDay, 0, 200) ?? 10 }, now), n = q.due.length, f = q.fresh.length;
    return { id: ID, app: APP, href: HREF, state: 'ok', value: n, digits: 0, unit: '', line: n + f ? ['cards', { fresh: f, min: minutesLeft(q) }] : ['cardsDone', {}], fresh: row.at === null ? { level: 'old', what: 'savedNever' } : fresh('saved', dayOf(new Date(row.at)), dayOf(now)), viz: null };
  })];
}
