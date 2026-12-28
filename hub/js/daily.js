/* Hub — the two discoveries of the day. Pure: the date in Berlin decides, nothing else, so everybody sees the same two
   all day long and they change together at midnight there. Each list is gone through in a shuffled order, one entry a day,
   and shuffled anew when it has been seen once: no entry comes back before all the others have had their day. */
const DAY = 864e5, ZONE = 'Europe/Berlin';
const parts = new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });
export function berlinDay(now = new Date()) { const p = Object.fromEntries(parts.formatToParts(now).map(x => [x.type, x.value])); return `${p.year}-${p.month}-${p.day}`; }
export const dayNo = iso => Math.round(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / DAY);
/* milliseconds until the date changes in Berlin (summer time included: the change is looked for, not computed) */
export function untilMidnight(now = new Date()) {
  const t = now.getTime(), d = berlinDay(now); let a = 0, b = 26 * 36e5;
  while (b - a > 1) { const m = Math.floor((a + b) / 2); if (berlinDay(new Date(t + m)) === d) a = m; else b = m; } return b;
}
export function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return (h ^ h >>> 16) >>> 0; }
const shuffled = (ids, salt, round) => ids.map(id => [hash(`${salt}:${round}:${id}`), id]).sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1)).map(x => x[1]);
function orderOf(ids, salt, round) { const o = shuffled(ids, salt, round), n = o.length; if (n > 1 && o[0] === shuffled(ids, salt, round - 1)[n - 1]) [o[0], o[1]] = [o[1], o[0]]; return o; }   // never the same one two days running
export function pick(ids, salt, iso) { const n = ids.length; if (!n) return null; const d = dayNo(iso), round = Math.floor(d / n); return orderOf(ids, salt, round)[d - round * n]; }

/* Firmament: every tradition and every creature. Méridien: its countries as its own "find it" quiz counts them, 193 member states and
   two observers of the United Nations (kinds c and o in data/countries.json). */
export const loreIds = (index, creatures) => [...index.traditions.map(id => 't=' + id), ...creatures.creatures.map(c => 'c=' + c.id)];
export const countryIds = data => data.rows.filter(r => r.k === 'c' || r.k === 'o').map(r => r.id);
export const loreOf = (iso, index, creatures) => pick(loreIds(index, creatures), 'firmament', iso);
export const countryOf = (iso, data) => pick(countryIds(data), 'meridien', iso);

const two = v => Array.isArray(v) ? v : [v, v];
/* what the page shows of an entry; places are [longitude, latitude] */
export function loreCard(key, entry, flag) {
  const c = key[0] === 'c';
  return { href: '../firmament/#' + key, kind: c ? 'creature' : 'tradition', name: two(entry.n), of: two(c ? entry.of : entry.people), line: two(c ? entry.r : entry.region), flag: !!flag, at: c ? [entry.pins[0][1], entry.pins[0][0]] : [entry.at[1], entry.at[0]] };
}
export const countryCard = r => ({ href: '../meridien/#c=' + r.id, name: [r.n.en, r.n.fr], cap: (r.cap || []).map(c => [c.en, c.fr]), pop: r.pop ? [r.pop[0], r.pop[1]] : null, flag: r.fl ?? null, at: r.l || [r.f[0], r.f[1]] });
