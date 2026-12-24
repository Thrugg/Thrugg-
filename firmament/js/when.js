/* Firmament — time: the scale of the timeline, years written out, and what is known to be alive in a given year. Pure.
   A year is a number: -700 is 700 BCE, 8 is 8 CE, and there is no year 0. A date is a pair [earliest, latest]: where scholars
   disagree, or where a thing took centuries, the two are far apart. */
import { clamp, vec, lonlat } from './math.js';

export const START = -3000, NOW = new Date().getFullYear();
/* the last thousand years hold most of the writing, so they get more of the bar */
const MARKS = [[START, 0], [-2000, .12], [-1000, .26], [1, .43], [1000, .60], [1500, .75], [1800, .87], [NOW, 1]];
export const TICKS = MARKS;
const between = (v, from, to) => { let i = 1; while (i < MARKS.length - 1 && v > MARKS[i][from]) i++; const a = MARKS[i - 1], b = MARKS[i]; return a[to] + (b[to] - a[to]) * clamp((v - a[from]) / (b[from] - a[from]), 0, 1); };
/* year → place on the bar, 0 to 1, and back; a finger cannot aim at one year in five thousand, so the years are rounded */
export const placeOf = y => between(y, 0, 1);
export function yearAt(x) { const y = between(clamp(x, 0, 1), 1, 0), step = y < 1000 ? 10 : y < 1800 ? 5 : 1, r = Math.round(y / step) * step; return r === 0 ? 1 : clamp(r, START, NOW); }

/* years in words. lang: 0 English, 1 French */
export const yearText = (y, lang = 0) => y < 0 ? `${-y} ${lang ? 'av. J.-C.' : 'BCE'}` : y < 1000 ? `${y} ${lang ? 'apr. J.-C.' : 'CE'}` : String(y);
export function spanText([a, b], lang = 0) { if (a === b) return yearText(a, lang); if (a < 0 && b < 0) return `${-a}–${yearText(b, lang)}`; if (a > 0) return `${a}–${yearText(b, lang)}`; return `${yearText(a, lang)}–${yearText(b, lang)}`; }

/* how a tradition stands in a year, from its `time`: { from: [a, b], to: [c, d], again: [e, f] }. No `to`: alive today.
   → [light 0–1, state]. Inside a span of doubt the light is partial: that is what a range means */
const rise = (y, [a, b]) => y < a ? 0 : y >= b ? 1 : .3 + .5 * (y - a) / (b - a), fall = (y, [c, d]) => y <= c ? 1 : y >= d ? 0 : .8 - .5 * (y - c) / (d - c);
export function lightOf(time, y) {
  const up = rise(y, time.from), down = time.to ? fall(y, time.to) : 1, back = time.again ? rise(y, time.again) : 0;
  if (back > Math.min(up, down)) return [back, 'again']; const f = Math.min(up, down); return [f, !up ? 'before' : !down ? 'after' : up < 1 ? 'dawn' : down < 1 ? 'dusk' : 'lit'];
}
/* a text is near a year when the year falls in its span, or so close that a finger could not tell them apart */
export const NEAR = .011;
export const isNear = (text, y) => { const x = placeOf(y); return x > placeOf(text.y[0]) - NEAR && x < placeOf(text.y[1]) + NEAR; };
/* every text of every tradition, the oldest first */
export const allTexts = traditions => traditions.flatMap(T => (T.texts || []).map((x, i) => ({ T, x, id: `${T.id}.${i}`, mid: (placeOf(x.y[0]) + placeOf(x.y[1])) / 2 }))).sort((a, b) => a.mid - b.mid || (a.id < b.id ? -1 : 1));

/* where on Earth the texts of that time come from, as one direction to look in: [lon, lat], or null when they pull every way */
export function whereAt(list, x, width = .05) {
  let m = [0, 0, 0], all = 0; for (const e of list) { const w = Math.exp(-(((e.mid - x) / width) ** 2)), v = vec(e.T.at[1], e.T.at[0]); all += w; m = m.map((q, i) => q + v[i] * w); }
  const n = Math.hypot(...m); return n < all * .12 || n < 1e-9 ? null : lonlat(m.map(q => q / n));
}

/* where a date was read: the name of an article of the English Wikipedia, or { t, u } for another page; or a list of these */
export const dateSources = d => (Array.isArray(d) ? d : [d]).map(d => typeof d === 'string' ? { t: d, u: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(d.replace(/ /g, '_')).replace(/%2C/g, ','), w: 1 } : d);
/* what is wrong with the dates of a tradition file, if anything */
export function checkTime(T) {
  const bad = [], pair = (p, at) => { if (!Array.isArray(p) || p.length !== 2 || !p.every(n => Number.isInteger(n) && n !== 0)) bad.push(`${T.id} ${at}: needs [earliest, latest], whole years, no year 0`); else if (p[0] > p[1]) bad.push(`${T.id} ${at}: the earliest year comes first`); else if (p[1] > NOW) bad.push(`${T.id} ${at}: in the future`); };
  const src = (d, at) => { if (!d || !d.length && Array.isArray(d) || !dateSources(d).every(s => s?.t && String(s.t).trim() && /^https:\/\//.test(s.u || ''))) bad.push(`${T.id} ${at}: says no source for its date (d)`); }, both = (x, at) => { if (!Array.isArray(x) || x.length !== 2 || !x[0]?.trim() || !x[1]?.trim()) bad.push(`${T.id} ${at}: needs both languages`); };
  const m = T.time; if (!m) return [`${T.id}: no dates (time)`]; pair(m.from, 'time.from'); both(m.x, 'time.x'); src(m.d, 'time');
  if (T.life === 'living' ? m.to || m.again : !m.to) bad.push(`${T.id}: ${T.life === 'living' ? 'a living tradition has no end' : 'a historic tradition needs time.to'}`); if (m.to) { pair(m.to, 'time.to'); if (m.to[0] < m.from[1]) bad.push(`${T.id}: ends before it begins`); }
  if (T.life === 'revived' && !m.again) bad.push(`${T.id}: revived, but since when? (time.again)`); if (T.life !== 'revived' && m.again) bad.push(`${T.id}: time.again is for revived traditions`); if (m.again) pair(m.again, 'time.again');
  if (!T.texts?.length) bad.push(`${T.id}: no texts`); (T.texts || []).forEach((x, i) => { const at = `text ${i + 1}`; if (!x.n || Array.isArray(x.n) && x.n.length !== 2) bad.push(`${T.id} ${at}: no name`); pair(x.y, at); src(x.d, at); if (x.x) both(x.x, at); if (!T.sources?.[x.s]) bad.push(`${T.id} ${at}: ${x.s} is not one of its sources`); });
  return bad;
}
