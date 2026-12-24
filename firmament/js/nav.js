/* Firmament — the way back: globe → tradition → its sky → one being, one level at a time. Pure: what to do with the browser's
   history, given two addresses. app.js carries it out.
   '' the globe · #t=greek a tradition · #t=greek/sky its sky · #t=greek/zeus a being, a story or a journey (#t=greek/odyssey.3
   its third stop) · #c=kitsune a creature · #d=sea a theme · #about · #time or #time=-1200 the timeline at a year ·
   #q the quizzes, #q=symbol.k3x9 one round */
export const level = h => !h ? 0 : /^#[tcd]=[a-z0-9-]+$/.test(h) || /^#time(=-?\d+)?$/.test(h) || h === '#q' ? 1 : /^#q=[a-z]+(\.[a-z0-9-]+)?$/.test(h) ? 2 : /^#t=[a-z0-9-]+\/sky$/.test(h) ? 2 : /^#t=[a-z0-9-]+\/[a-z0-9-]+(\.\d+)?$/.test(h) ? 3 : null;
export const root = h => h.startsWith('#q') ? '#q' : h.startsWith('#time') ? '#time' : h.replace(/\/.*$/, '');
/* the timeline and the quizzes are places one comes back to: what is opened from them lies right on top of them, so that one step
   back leads to the same year or the same answer */
export const hub = h => /^#(time|q)(=|$)/.test(h);
/* going to an address: the list of history steps, so that a tradition always lies under its beings and the globe under it */
export function steps(from, to) {
  const a = level(from), b = level(to), up = root(to), on = a >= 1 && a !== null;
  if (!b) return [['push', to]]; if (hub(from) && !hub(to)) return [['push', to]];
  if (b === 1) return [[on ? 'replace' : 'push', to]];
  if (on && root(from) === up) return [[a < b ? 'push' : 'replace', to]];
  return [[on ? 'replace' : 'push', up], ['push', to]];
}
/* the browser has just gone back from one address to another: 'show' what it says, go 'back' once more, or put the right level there */
export function landing(from, to) {
  const a = level(from), b = level(to), same = root(from) === root(to);
  if (!a || !b || hub(to) && !hub(from)) return ['show', to];
  if (a === 1 || (same && b >= a)) return ['back'];
  return same ? ['show', to] : ['replace', root(from)];
}
