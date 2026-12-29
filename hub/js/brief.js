/* Hub — what stands around the widgets: the morning brief, the flags and the streaks. Pure. The readers in js/w/ each give a list of
   items (their function more()), this file only puts them in order. An item exists only when its data does; nothing is filled in here.
     { at: 'brief', id, x, fresh }        a clause; x its values, fresh the day it belongs to
     { at: 'flag', id, app, x }           numbers and the window they cover
     { at: 'streak', id, href, n, day }   n in a row, day the last one that counts (null: none is known) */
export const BRIEF = ['weight', 'arena', 'safety', 'sleep'], FLAGS = ['weight', 'sleep', 'saving'], STREAKS = ['weighed', 'goal', 'meridien', 'firmament', 'putin', 'grew'];
const pick = (items, at, order) => order.map(id => items.find(i => i.at === at && i.id === id)).filter(Boolean);
export function around(items) {
  const streaks = pick(items, 'streak', STREAKS);
  /* a clause older than its widget's window is left out, never shown as current */
  return { brief: pick(items, 'brief', BRIEF).filter(i => i.fresh.level !== 'old'), flags: pick(items, 'flag', FLAGS),
    streaks: streaks.some(i => i.id === 'putin') ? streaks.filter(i => i.id !== 'grew') : streaks };      // money logged in Ladder says it better than savings that grew
}
/* a list of small calculations; one that fails or has no data leaves no trace */
export const gather = fns => fns.map(fn => { try { return fn(); } catch (e) { return null; } }).filter(Boolean);
