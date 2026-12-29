/* Hub — the dates being counted down to. Pure. They say when, never how much, so they may show signed out.
   Days are Berlin's: a date is "today" from midnight to midnight there, and gone the day after. */
import { berlinDay, dayNo } from './daily.js';

/* Written by hand. id: the word in i18n.js (cd.<id>) · day: the date in Berlin · at: the hour there, when there is one.
   Of several dates with the same id only the next one shows. */
export const DATES = [
  { id: 'flagship', day: '2027-03-31' },                       // decision about the flagship
  { id: 'review', day: '2027-03-28', at: '11:00' },            // quarterly reviews of 2027, 11:00 Europe/Berlin
  { id: 'review', day: '2027-06-27', at: '11:00' },
  { id: 'review', day: '2027-09-26', at: '11:00' },
  { id: 'review', day: '2027-12-26', at: '11:00' },
  { id: 'lease', day: '2028-03-31', month: true }              // the lease ends in March 2028; no day was given, so its last one counts
];
/* the ones still ahead, nearest first: { id, day, at, month, n } with n = days left, 0 on the day itself */
export function ahead(now = new Date(), dates = DATES) {
  const today = dayNo(berlinDay(now)), seen = new Set();
  return dates.map(d => ({ ...d, n: dayNo(d.day) - today })).filter(d => d.n >= 0).sort((a, b) => a.n - b.n).filter(d => !seen.has(d.id) && seen.add(d.id));
}
