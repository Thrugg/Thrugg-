/* Méridien — the way back: globe → country → subdivision, one level at a time. Pure: what to do with the browser's history,
   given two addresses. app.js carries it out. */
export const level = h => { const m = /^#?(?:c=[A-Z]{3}(\/\w+\/\w+)?)?$/.exec(h || ''); return !m ? null : /c=/.test(h) ? (m[1] ? 2 : 1) : 0; };   // null: a comparison, a quiz
export const parent = h => level(h) === 2 ? h.replace(/\/.*$/, '') : '';
/* going to an address: the list of history steps, so that a country always lies under its subdivisions and the globe under both */
export function steps(from, to) {
  const a = level(from), b = level(to), up = parent(to);
  if (a === null && b) return [['push', ''], ...steps('', to)];
  if (b === 2) return a === 2 ? [['replace', to]] : a === 1 ? (from === up ? [['push', to]] : [['replace', up], ['push', to]]) : [['push', up], ['push', to]];
  return b === 1 && (a === 1 || a === 2) ? [['replace', to]] : [['push', to]];
}
/* the browser has just gone back from one address to another: 'show' what it says, go 'back' once more, or 'show' the right parent */
export function landing(from, to) {
  const a = level(from), b = level(to);
  if (a === 2 && b !== 0 && to !== parent(from)) return ['replace', parent(from)];
  if (a === 1 && (b === 1 || b === 2)) return ['back'];
  return ['show', to];
}
