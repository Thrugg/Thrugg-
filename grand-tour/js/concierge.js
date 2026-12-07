/* Grand Tour — the concierge. Reads the atlas and says, in at most four lines, what is worth doing next:
   the stay coming up, the escape within reach, the grade not yet unlocked, the stay that gave the most, the
   criterion that keeps falling short, the scores still missing. Each line carries one tap. Pure: no DOM, no clock
   of its own (today comes in), tested in node. The words are in i18n.js under cc.* */
import { CRITERIA, MEMORABLE, gradeOf, experience, valueOf, driveOf, hasPin, staysOf, scoredCount } from './engine.js';

/* an escape means leaving home: the nearest wish at least this far, else the nearest at all */
export const ESCAPE_MIN = 45;
const day = s => { const d = new Date(String(s) + 'T12:00:00Z'); return isNaN(d) ? null : Math.round(d.getTime() / 864e5); };
const num = v => { const n = Number(v); return isFinite(n) ? n : 0; };

/* the country is the last part of the place ("Salzburg, Austria" → "Austria") */
export const countryOf = h => { const p = String(h.place || '').split(',').map(s => s.trim()).filter(Boolean); return p.length > 1 ? p[p.length - 1] : ''; };

/* every stay, newest first, flattened across hotels (the journal) */
export function journal(hotels, bands, weights) {
  const out = [];
  for (const h of hotels) { const g = gradeOf(h, bands); for (const s of staysOf(h)) { const e = experience(s, weights); out.push({ id: h.id, name: h.name, place: h.place, g, from: s.from || '', nights: num(s.nights), paid: num(s.paid), e, v: e === null || !g ? null : valueOf({ ...h, ...s, status: 'stayed' }, bands, weights), memorable: e !== null && e >= MEMORABLE, latest: !!s.latest }); } }
  return out.sort((a, b) => String(b.from).localeCompare(String(a.from)));
}

/* the member card: what the tour adds up to */
export function member(hotels, bands, weights, today) {
  const j = journal(hotels, bands, weights).filter(s => !s.from || day(s.from) <= day(today));
  const grades = [1, 2, 3, 4, 5].map(g => j.some(s => s.g === g));
  const countries = new Set(hotels.filter(h => h.status === 'stayed').map(countryOf).filter(Boolean));
  const dated = j.filter(s => s.from).map(s => s.from).sort();
  const top = grades.lastIndexOf(true) + 1;
  return { stays: j.length, nights: j.reduce((a, s) => a + s.nights, 0), countries: countries.size, grades, unlocked: grades.filter(Boolean).length, top, memorable: j.filter(s => s.memorable).reduce((a, s) => a + s.nights, 0), since: dated.length ? dated[0].slice(0, 4) : '' };
}

/* the lines. ctx: { bands, weights, home, today: 'YYYY-MM-DD', near: h => number of hikes close by (optional) } */
export function concierge(hotels, ctx) {
  const { bands, weights, home, today } = ctx, near = ctx.near || (() => 0), T = day(today), out = [];
  const wish = hotels.filter(h => h.status !== 'stayed'), stayed = hotels.filter(h => h.status === 'stayed');
  const drive = h => (driveOf(h, home) || { min: Infinity }).min;
  const byDrive = list => list.filter(hasPin).sort((a, b) => drive(a) - drive(b));

  /* a stay ahead: the countdown */
  const ahead = stayed.filter(h => h.from && day(h.from) > T).sort((a, b) => day(a.from) - day(b.from))[0];
  if (ahead) { const d = day(ahead.from) - T; out.push({ k: d === 1 ? 'soonTomorrow' : 'soon', tone: 'gold', rank: 100, v: { name: ahead.name, d, n: num(ahead.nights) }, act: { act: 'open', id: ahead.id } }); }

  /* the escape within reach: the nearest wish, with what is around it */
  const reach = byDrive(wish), next = reach.find(h => drive(h) >= ESCAPE_MIN) || reach[0];
  if (next && !(ahead && ahead.id === next.id)) {
    const hk = near(next), g = gradeOf(next, bands);
    out.push({ k: hk >= 2 ? 'escapeHikes' : 'escape', tone: 'gold', rank: 80, v: { name: next.name, min: drive(next), g, hk }, act: { act: 'open', id: next.id } });
  }

  /* the time since the last stay: a nudge after three months */
  const last = stayed.filter(h => h.from && day(h.from) <= T).map(h => ({ h, d: T - day(h.from) })).sort((a, b) => a.d - b.d)[0];
  if (last && last.d >= 90 && !ahead) out.push({ k: 'since', tone: 'warm', rank: 75, v: { name: last.h.name, m: Math.floor(last.d / 30.4) }, act: next ? { act: 'open', id: next.id } : { act: 'add' } });

  /* the summit: the first of grades IV and V not yet stayed at, and the closest hotel that would unlock it */
  const got = new Set(); for (const h of stayed) { const g = gradeOf(h, bands); if (g) got.add(g); }
  for (const g of [4, 5]) {
    if (got.has(g)) continue;
    const c = byDrive(wish.filter(h => gradeOf(h, bands) === g))[0];
    if (c && !(next && next.id === c.id)) out.push({ k: 'summit', tone: 'gold', rank: 65, v: { g, name: c.name, min: drive(c) }, act: { act: 'open', id: c.id } });
    else if (!c && hotels.length >= 3) out.push({ k: 'summitNone', tone: 'warm', rank: 30, v: { g }, act: { act: 'ideas' } });
    break;
  }

  /* scores still missing: the ranking is only as good as them */
  const unscored = stayed.filter(h => (!h.from || day(h.from) <= T) && scoredCount(h) === 0);
  if (unscored.length) out.push({ k: 'unscored', tone: 'warm', rank: 60, v: { n: unscored.length, name: unscored[0].name }, act: { act: 'edit', id: unscored[0].id } });

  /* the stay that gave the most for its grade */
  const ranked = stayed.map(h => ({ h, v: valueOf(h, bands, weights) })).filter(x => x.v !== null).sort((a, b) => b.v - a.v);
  if (ranked.length && ranked[0].v > 0) out.push({ k: 'best', tone: 'good', rank: 50, v: { name: ranked[0].h.name, d: Math.round(ranked[0].v), g: gradeOf(ranked[0].h, bands) }, act: { act: 'open', id: ranked[0].h.id } });
  else if (ranked.length && ranked[0].v <= 0) out.push({ k: 'allBelow', tone: 'warm', rank: 45, v: { n: ranked.length }, act: { act: 'tab', tab: 'carnet' } });

  /* the criterion that keeps falling short, over two scored stays or more */
  const sums = {}; let scored = 0;
  for (const h of stayed) for (const s of staysOf(h)) { if (!scoredCount(s)) continue; scored++; for (const k of CRITERIA) { const v = num(s.x && s.x[k]); if (v >= 1 && v <= 5) { sums[k] = sums[k] || [0, 0]; sums[k][0] += v; sums[k][1]++; } } }
  if (scored >= 2) {
    const avg = Object.entries(sums).filter(([, [, n]]) => n >= 2).map(([k, [s, n]]) => ({ k, a: s / n })).sort((a, b) => a.a - b.a);
    if (avg.length >= 3 && avg[0].a < 3.6 && avg[avg.length - 1].a - avg[0].a >= .8) out.push({ k: 'weak', tone: 'warm', rank: 40, v: { c: avg[0].k, a: Math.round(avg[0].a * 10) / 10, top: avg[avg.length - 1].k }, act: { act: 'tab', tab: 'ladder' } });
  }

  if (!hotels.length) out.push({ k: 'empty', tone: 'gold', rank: 100, v: {}, act: { act: 'add' } });
  else if (!wish.length) out.push({ k: 'noWish', tone: 'warm', rank: 55, v: {}, act: { act: 'ideas' } });
  return out.sort((a, b) => b.rank - a.rank).slice(0, 4);
}

/* the hotel the Atlas opens on: the stay coming up, else the nearest wish, else the best stay */
export function featured(hotels, ctx) {
  const { bands, weights, home, today } = ctx, T = day(today);
  const ahead = hotels.filter(h => h.status === 'stayed' && h.from && day(h.from) > T).sort((a, b) => day(a.from) - day(b.from))[0];
  if (ahead) return { h: ahead, why: 'soon', d: day(ahead.from) - T };
  const wish = hotels.filter(h => h.status !== 'stayed' && hasPin(h)).sort((a, b) => (driveOf(a, home) || { min: 1e9 }).min - (driveOf(b, home) || { min: 1e9 }).min);
  if (wish.length) return { h: wish.find(h => (driveOf(h, home) || { min: 0 }).min >= ESCAPE_MIN) || wish[0], why: 'escape' };
  const best = hotels.filter(h => h.status === 'stayed').map(h => ({ h, e: experience(h, weights) ?? -1 })).sort((a, b) => b.e - a.e)[0];
  if (best) return { h: best.h, why: 'best' };
  return hotels[0] ? { h: hotels[0], why: 'any' } : null;
}
