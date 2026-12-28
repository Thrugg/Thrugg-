/* Hub — how old a figure is. Pure. Every figure carries the day it belongs to; its age decides how it looks:
   'now' is today's, 'near' is yesterday's or still valid, 'old' looks old. Days are the ones of the device, as in the apps. */
export const isDay = s => typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s);
export const dayOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dayNum = s => Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5);
export const ageDays = (day, today) => dayNum(today) - dayNum(day);
/* what: the word that goes with the day ("weighed", "saved"…), see i18n.js: fresh.<what>.today / .yesterday / .on */
export function fresh(what, day, today, near = 1) { const n = ageDays(day, today); return { level: n <= 0 ? 'now' : n <= near ? 'near' : 'old', what, day, ago: Math.max(0, n) }; }
