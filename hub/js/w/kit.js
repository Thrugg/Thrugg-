/* Hub — what the widget readers share. A reader gets { data, at } of one app and the moment, and gives back a list of views:
     { id, app, href, state: 'ok', value, unit, line, fresh, viz }   a figure that can be shown
     { id, app, href, state: 'none', why }                          no figure, and the reason
   value is a number or a name, never a sentence; line is [key, values] for i18n.js. A reader never guesses: what is missing, invented
   (an app's own example data) or unreadable gives 'none'. */
export const num = (v, lo = -Infinity, hi = Infinity) => { const n = typeof v === 'number' ? v : typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v.trim()) ? +v : NaN; return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };
export const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
export const arr = v => Array.isArray(v) ? v : [];
export const none = (id, app, href, why) => ({ id, app, href, state: 'none', why });
/* one broken widget must not take its neighbours down */
export const guard = (id, app, href, fn) => { try { return fn() || none(id, app, href, 'unread'); } catch (e) { return none(id, app, href, 'unread'); } };
