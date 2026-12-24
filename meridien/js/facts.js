/* Méridien — numbers into words. Every figure carries its year and source; what is missing stays "—". Pure. */
import { t, L } from './i18n.js';

export const locale = l => l === 'fr' ? 'fr-FR' : 'en-GB';
export const num = (v, l = L(), d = 0) => new Intl.NumberFormat(locale(l), { maximumFractionDigits: d }).format(v);
/* two or three figures that mean something: 68.6 million, 1.41 billion */
export function short(v, l = L()) {
  if (v == null) return '—'; const u = v >= 1e9 ? [1e9, 'bn'] : v >= 1e6 ? [1e6, 'm'] : null; if (!u) return num(v, l); const x = v / u[0];
  return num(x, l, x >= 100 ? 0 : x >= 10 ? 1 : 2) + ' ' + t('u.' + u[1], { n: x });
}
export const density = r => r?.pop && r?.area && r.area[0] > 0 ? r.pop[0] / r.area[0] : null;
export const dens = (v, l = L()) => v == null ? '—' : v > 0 && v < .05 ? '< ' + num(.1, l, 1) : num(v, l, v < 10 ? 1 : 0);
export const km2 = (v, l = L()) => v == null ? '—' : num(v, l, v < 10 ? 2 : 0) + ' km²';
export const money = (m, l = L()) => m == null ? '—' : short(m * 1e6, l) + ' $';
/* how many times the smaller goes into the bigger */
export function ratio(a, b) { if (!(a > 0) || !(b > 0)) return null; return a >= b ? { n: a / b, big: 0 } : { n: b / a, big: 1 }; }
export const times = (n, l = L()) => num(n >= 1000 ? +n.toPrecision(2) : n, l, n < 10 ? 1 : 0);

/* "la France" / "the United States" inside a sentence */
export const the = (r, l = L()) => (r.art?.[l] || '') + r.n[l];
export const The = (r, l = L()) => { const s = the(r, l); return s.charAt(0).toUpperCase() + s.slice(1); };
const DE = { 'le ': 'du ', 'la ': 'de la ', 'l’': 'de l’', 'les ': 'des ' };
export const of = (r, l = L()) => l === 'en' ? 'of ' + the(r, l) : (DE[r.art?.fr] || (/^[aeiouyhéèêîôâ]/i.test(r.n.fr) ? 'd’' : 'de ')) + r.n.fr;
/* the form that follows “capital”, “the size”: “of Peru” in French only, English writes the “of” itself */
export const gen = (r, l = L()) => l === 'fr' ? of(r, l) : the(r, l);
export const many = r => r.art?.fr === 'les ' ? 2 : 1;
const DANS = { 'le ': 'dans le ', 'la ': 'dans la ', 'l’': 'dans l’', 'les ': 'dans les ' };
export const into = (r, l = L()) => l === 'en' ? 'into ' + the(r, l) : (DANS[r.art?.fr] || 'dans ') + r.n.fr;

/* One surprising fact, worked out from the figures on show. Two shapes: as many people on far less (or more) land; or how many
   times it fits into a country everyone can picture. */
const KNOWN = ['USA', 'FRA', 'AUS', 'BRA', 'CAN', 'IND', 'DEU', 'ESP', 'GBR', 'JPN', 'RUS', 'CHN', 'ITA', 'MEX', 'EGY', 'NLD', 'BEL', 'CHE', 'LUX', 'POL', 'SWE', 'ZAF', 'ARG', 'DZA', 'NOR', 'PRT', 'IRL', 'GRC', 'MNG', 'ISL', 'NZL', 'KOR'];
export function scaleFact(r, row, l = L()) {
  if (!r.area) return null; const A = r.area[0], P = r.pop?.[0], refs = KNOWN.map(id => row.get(id)).filter(x => x && x.id !== r.id && x.area && x.pop);
  if (P > 1e5) {
    let best = null; for (const x of refs) { const q = ratio(A, x.area[0]); if (Math.abs(x.pop[0] / P - 1) > .12 || q.n < 9) continue; if (!best || q.n > best.q.n) best = { x, q }; }
    if (best) return { text: t(best.q.big ? 'fact.dense' : 'fact.empty', { a: the(best.x, l), n: times(best.q.n, l) }), with: best.x.id };
  }
  /* a round number of times, so that "about 15" is a fair thing to say; France and the USA first */
  const pref = l === 'fr' ? ['FRA', 'USA'] : ['USA', 'FRA'], fits = refs.map(x => ({ x, q: ratio(A, x.area[0]) })).filter(o => o.q.n >= 1.9), ok = o => o.q.n < 400;
  const pick = pref.map(id => fits.find(o => o.x.id === id && ok(o))).find(Boolean) || fits.filter(ok).sort((a, b) => Math.abs(Math.log(a.q.n / 12)) - Math.abs(Math.log(b.q.n / 12)))[0] || fits.sort((a, b) => a.q.n - b.q.n)[0]; if (!pick) return null;
  const n = times(pick.q.n, l); return { text: pick.q.big ? t('fact.fits', { X: The(r, l), into: into(pick.x, l), n, k: many(r) }) : t('fact.holds', { X: The(pick.x, l), into: into(r, l), n, k: many(pick.x) }), with: pick.x.id };
}
/* a subdivision next to a whole country of the same size, or the same number of people */
export function unitFact(u, rows, home, l = L()) {
  const near = (v, k) => { let b = null; for (const r of rows) { if (r.k !== 'c' || r.id === home || !r[k]) continue; const d = Math.abs(Math.log(r[k][0] / v)); if (!b || d < b.d) b = { r, d }; } return b && b.d < .09 ? b.r : null; };
  const a = u.area && near(u.area[0], 'area'), p = u.pop && near(u.pop[0], 'pop'); if (a && p) return t(a.id === p.id ? 'fact.uSame' : 'fact.uBoth', { a: gen(a, l), p: gen(p, l) }); if (p) return t('fact.uPop', { p: the(p, l) }); if (a) return t('fact.uArea', { a: gen(a, l) }); return null;
}
/* where a figure comes from, in a few words: "2023 · Insee" */
export function source(f) { if (!f) return ''; const n = t('src.' + f[2]); return f[1] ? f[1] + ' · ' + n : n; }
