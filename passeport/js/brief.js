/* Passeport — today's briefing: the few things worth knowing before you set off, most useful first.
   Pure: everything comes in through ctx, and each line is { k, tone, v, act } that the sheet turns into one sentence
   (t('br.' + k, v)) with one tap to act on it. Tested in test/passeport.test.mjs. */
import { closedOn, hav, eventsOn } from './rules.js';
import { badges, rank, points, BRIDGES } from './stamp.js';

const SKIP_EV = ['Closure', 'Practical', 'Exhibition', 'Free day'];
const days = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5);
const near = (pos, list) => pos ? [...list].sort((a, b) => hav(pos.lat, pos.lon, a.lat, a.lon) - hav(pos.lat, pos.lon, b.lat, b.lon)) : [...list].sort((a, b) => b.i - a.i);
/* which places count for a badge, so the briefing can name the nearest one still to stamp */
const BADGE_SPOT = {
  icons: s => s.i === 5, firsts: s => s.i >= 4, bridges: s => BRIDGES.includes(s.id), museums: s => s.c === 'MU',
  gourmet: s => s.c === 'RS' || s.c === 'CF', beyond: s => s.z !== 'P'
};

/* ctx: { spots (shown), all (every spot, for badges), events, day, now (Date), pos, visits, mine, fav, trip, rainP,
          sunset (Date), night, lists: { id: Set } } */
export function brief(c) {
  const out = [], push = (k, tone, v, act, rank0) => out.push({ k, tone, v, act, rank: rank0 });
  const V = c.visits || {}, open = s => !V[s.id] && !/^closed/i.test(s.st || '') && closedOn(s, c.day).s !== 'closed';
  const dist = s => c.pos ? Math.round(hav(c.pos.lat, c.pos.lon, s.lat, s.lon)) : null;

  // 1. a trip stop that is closed today
  const tday = c.trip && c.trip.days && c.trip.days[c.day];
  const stops = (tday && tday.stops || []).map(id => c.spots.find(s => s.id === id)).filter(Boolean);
  const shut = stops.filter(s => closedOn(s, c.day).s === 'closed');
  if (shut.length) push('tripClosed', 'bad', { n: shut[0].n, more: shut.length - 1, why: closedOn(shut[0], c.day).why }, { act: 'tab', tab: 'plan' }, 0);
  else if (stops.length) { const left = stops.filter(s => !V[s.id]); if (left.length) push('tripLeft', 'info', { n: left.length, of: stops.length, first: left[0].n }, { act: 'open', id: left[0].id }, 30); }

  // 2. a must-see or a favourite closed today (worth knowing before crossing town)
  const keen = c.spots.filter(s => (c.mine && c.mine[s.id] || c.fav && c.fav[s.id]) && !V[s.id] && !stops.includes(s) && closedOn(s, c.day).s === 'closed');
  if (keen.length) push('keenClosed', 'warn', { n: keen[0].n, more: keen.length - 1, why: closedOn(keen[0], c.day).why }, { act: 'open', id: keen[0].id }, 10);

  // 3. golden hour: the 45 minutes before sunset, when the photo spots are at their best
  if (c.sunset && !c.night) {
    const mins = Math.round((c.sunset - c.now) / 6e4);
    if (mins > 0 && mins <= 150) {
      const views = c.lists && c.lists.views ? c.spots.filter(s => c.lists.views.has(s.id) && open(s) && s.z === 'P') : [];
      const best = near(c.pos, views)[0];
      const from = new Date(c.sunset.getTime() - 45 * 6e4);
      if (best) push('golden', 'gold', { from, to: c.sunset, n: best.n, d: dist(best), soon: mins <= 45 }, { act: 'open', id: best.id }, 15);
    }
  }

  // 4. something that ends within three days
  const inTown = e => { if (!e.spot) return true; const s = (c.all || c.spots).find(x => x.id === e.spot); return !s || s.z === 'P'; };
  const ending = eventsOn(c.events || [], c.day).filter(e => e.e && !SKIP_EV.includes(e.t) && days(c.day, e.e) <= 3 && (!e.spot || !V[e.spot]) && inTown(e)).sort((a, b) => (b.i || 0) - (a.i || 0) || a.e.localeCompare(b.e));
  if (ending[0]) { const e = ending[0], left = days(c.day, e.e); push(left === 0 ? 'endsToday' : 'ends', 'warn', { n: e.n, d: left, e: e.e }, e.spot ? { act: 'open', id: e.spot } : { act: 'event', id: e.id }, 12); }

  // 5. rain: indoor ideas
  if (c.rainP != null && c.rainP >= 60) push('rain', 'info', { p: c.rainP }, { act: 'list', id: 'rain' }, 20);

  // 6. the closest badge, with the nearest place that completes it
  const bs = badges(c.all || c.spots, V, c.lists || {}).filter(b => b.n < b.of && b.of - b.n <= 2 && BADGE_SPOT[b.id]);
  bs.sort((a, b) => (a.of - a.n) - (b.of - b.n) || b.n / b.of - a.n / a.of);
  for (const b of bs) {
    const cand = near(c.pos, c.spots.filter(s => BADGE_SPOT[b.id](s) && open(s) && (b.id === 'beyond' || s.z === 'P')))[0];
    if (cand) { push(b.of - b.n === 1 ? 'badge1' : 'badge2', 'gold', { b: b.id, n: cand.n, d: dist(cand), left: b.of - b.n }, { act: 'open', id: cand.id }, 25); break; }
  }

  // 7. the next rank, when one stamp is enough
  const pts = Object.entries(V).reduce((a, [id, v]) => { const s = (c.all || c.spots).find(x => x.id === id); return a + (s ? points(s, v) : 0); }, 0), r = rank(pts);
  if (r.next) { const need = r.next.at - pts, g = Math.ceil(need / 10); if (need > 0 && g <= 5) push('rank', 'gold', { need, g, r: r.next.key }, null, 40); }

  // 8. a first stamp
  if (!Object.keys(V).length) { const s = near(c.pos, c.spots.filter(x => x.i >= 4 && open(x) && x.z === 'P'))[0]; if (s) push('first', 'info', { n: s.n, d: dist(s) }, { act: 'open', id: s.id }, 35); }

  return out.sort((a, b) => a.rank - b.rank).slice(0, 4);
}
