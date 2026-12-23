/* Méridien — the games: what is asked, from a seed, and what an answer is worth. The same seed gives the same questions on
   every phone. Pure. */
import { fold } from './search.js';

export function hash(s) { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^ h >>> 16) >>> 0; }
export function rng(seed) { let a = hash(String(seed)); return () => { a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
export const shuffle = (a, r) => { const o = a.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
export const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const isDay = s => /^\d{4}-\d\d-\d\d$/.test(s);
export const newSeed = () => Array.from({ length: 5 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join('');
export const MODES = ['find', 'cap', 'code', 'name'];
export const ROUNDS = { find: 10, cap: 10, code: 20, name: 20 };
/* links: #q=find.2026-12-24 or #q=code.x7k2p */
export const parseLink = h => { const m = /^#q=(find|cap|code|name)\.([a-z0-9-]{3,24})$/.exec(h || ''); return m ? { mode: m[1], seed: m[2] } : null; };

const byId = (a, b) => a.id < b.id ? -1 : 1;
/* the 193 member states of the United Nations and its two observers */
export const findPool = rows => rows.filter(r => r.k === 'c' || r.k === 'o').sort(byId);
/* capitals that can be asked fairly: one capital, not in dispute, and not given away by the country's own name */
export const capPool = rows => rows.filter(r => {
  if (r.k !== 'c' || !r.cap || r.cap.length !== 1 || r.cap[0].role || r.id === 'ISR') return false;
  return ['en', 'fr'].every(l => { const c = fold(r.cap[0][l]).split(' ')[0], n = fold(r.n[l]); return !n.split(' ').includes(c) && !(c.length > 4 && n.startsWith(c.slice(0, 5))); });
}).sort(byId);

/* from well known to little known, so the first questions warm up and the last ones bite */
const ladder = (pool, r, plan) => { const s = pool.slice().sort((a, b) => (b.fame ?? 0) - (a.fame ?? 0) || (a.id < b.id ? -1 : 1)), n = s.length, o = []; let from = 0; for (const [share, take] of plan) { const to = Math.round(n * share); o.push(...shuffle(s.slice(from, to), r).slice(0, take)); from = to; } return o; };
export const fame = r => (r.pop ? Math.log10(Math.max(1, r.pop[0])) : 0) + .55 * (r.area ? Math.log10(Math.max(1, r.area[0])) : 0);

export function deal(mode, seed, { rows, deps }) {
  const r = rng(mode + '·' + seed);
  if (mode === 'find') return ladder(findPool(rows).map(x => ({ id: x.id, fame: fame(x) })), r, [[.25, 4], [.6, 4], [1, 2]]).map(x => ({ id: x.id }));
  if (mode === 'cap') {
    const pool = capPool(rows), row = new Map(pool.map(x => [x.id, x]));
    return ladder(pool.map(x => ({ id: x.id, fame: fame(x) })), r, [[.3, 4], [.65, 4], [1, 2]]).map(({ id }) => {
      const me = row.get(id), others = pool.filter(x => x.id !== id), near = shuffle(others.filter(x => x.reg === me.reg), r).slice(0, 3), rest = shuffle(others.filter(x => !near.includes(x)), r);
      return { id, options: shuffle([id, ...[...near, ...rest].slice(0, 3).map(x => x.id)], r) };
    });
  }
  /* départements: wrong answers are neighbours in the numbering or start with the same letter, never obvious */
  const all = deps.slice().sort((a, b) => a.c < b.c ? -1 : 1), i0 = new Map(all.map((d, i) => [d.c, i]));
  return shuffle(all, r).slice(0, ROUNDS[mode]).map(d => {
    const i = i0.get(d.c), close = all.filter((x, j) => x !== d && Math.abs(j - i) <= 6), same = all.filter(x => x !== d && x.n.fr[0] === d.n.fr[0]);
    const w = [...new Set([...shuffle(mode === 'code' ? same : close, r).slice(0, 2), ...shuffle(close, r), ...shuffle(all.filter(x => x !== d), r)])].slice(0, 3); return { id: d.c, options: shuffle([d.c, ...w.map(x => x.c)], r) };
  });
}

/* Find the country: 1,000 points at best. On the country: 700, plus up to 300 for speed (all of it under 2 s, none after 20 s).
   Beside it: by distance only, half lost every 800 km, nothing beyond 6,000 km. */
export const speed = ms => Math.max(0, Math.min(1, (20000 - ms) / 18000));
export function scoreFind(km, ms) { if (!(km >= 0)) return 0; if (km < 1) return Math.round(700 + 300 * speed(ms)); return km > 6000 ? 0 : Math.round(650 * Math.pow(.5, km / 800)); }
export const scoreCap = (right, ms) => right ? Math.round(700 + 300 * Math.max(0, Math.min(1, (12000 - ms) / 10500))) : 0;
/* three in a row or more: 50 extra a time, up to 200 */
export const streakBonus = n => n < 3 ? 0 : Math.min(200, (n - 2) * 50);
export const PENALTY = 5000;                                        // a wrong code costs five seconds
export const runTime = (ms, wrong) => ms + wrong * PENALTY;
export const clock = ms => { const s = ms / 1000, m = Math.floor(s / 60); return (m ? m + ':' + String(Math.floor(s % 60)).padStart(2, '0') : String(Math.floor(s))) + '.' + Math.floor(s * 10 % 10); };
/* consecutive days with a finished daily challenge */
export function nextStreak(prev, today) { if (prev?.last === today) return prev; const y = new Date(today + 'T12:00:00'); y.setDate(y.getDate() - 1); return { last: today, n: prev && prev.last === day(y) ? prev.n + 1 : 1 }; }
export const liveStreak = (s, today) => { if (!s) return 0; const y = new Date(today + 'T12:00:00'); y.setDate(y.getDate() - 1); return s.last === today || s.last === day(y) ? s.n : 0; };
