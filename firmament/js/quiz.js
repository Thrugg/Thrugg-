/* Firmament — the quizzes: what is asked, from a seed, and what an answer is worth. The same seed gives the same questions on
   every phone. Pure. The seeds, the daily challenge, the streak and the scores come from Méridien (meridien/js/quiz.js), copied
   so that neither app leans on the other.
   Everything asked is taken from an entry of the atlas and leads back to it, with its sources. */
import { fold } from './search.js';
import { angle, vec } from './math.js';

export function hash(s) { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^ h >>> 16) >>> 0; }
export function rng(seed) { let a = hash(String(seed)); return () => { a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
export const shuffle = (a, r) => { const o = a.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
export const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const isDay = s => /^\d{4}-\d\d-\d\d$/.test(s);
export const newSeed = () => Array.from({ length: 5 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join('');
export const MODES = ['symbol', 'figure', 'place'];
export const ROUNDS = 10;
/* links: #q=symbol.2026-12-24 or #q=place.x7k2p */
export const parseLink = h => { const m = /^#q=(symbol|figure|place)\.([a-z0-9-]{3,24})$/.exec(h || ''); return m ? { mode: m[1], seed: m[2] } : null; };

/* ---------- a living tradition is never asked about in the past tense ---------- */
/* Does a clue speak in the past? It rather says yes once too often: a clue refused costs one question, a wrong tense costs more.
   Compounds ("elephant-headed") and a few adjectives are not verbs. */
const EN = /\b(was|were|had|did|became|began|came|went|left|led|made|brought|took|gave|held|sent|found|built|said|told|knew|ran|rode|lost|kept|stood|fell|rose|grew|threw|slew|shot|stole|taught|fought|bore|wore|drew|drove|broke|chose|spoke|swam|sang|saw|met|fed|hid|won|sold|struck|swore|forgot|got|wrote|used to|once)\b/i;
const ENED = /\b(?!(?:sacred|red|hundred|kindred|naked|crooked|seed|need|bed|breed|reed|deed|speed|weed|indeed|feathered|antlered|flayed|masked|jewelled|winged|horned)\b)[a-z]{2,}ed\b/;
const FR = /(^|[^\p{L}])((av|ét)(ait|aient)|fut|furent|eut|eurent|fit|firent|vint|vinrent|prit|prirent|mit|mirent|devint|devinrent|tint|tinrent|naquit|vécut|mourut|perdit|rendit|sortit|partit|bâtit|sut|put|voulut|but|crut|vit le jour)(?![\p{L}])/iu;
const FRV = /(^|[^\p{L}])(?!(?:fait|lait|trait|parfait|portrait|bienfait|souhait|plaît|voilà|cela|déjà|kūmara|kumara|papa|opéra|vina|chicha)(?![\p{L}]))\p{Ll}{2,}(ait|aient|èrent|irent|urent|a)(?![\p{L}])/u;
const FRP = /(^|[^\p{L}])(a|ont|s’est|se sont|est (?=n[ée]|venu|all[ée]|mort|devenu|descendu|mont[ée]|parti|sorti|tomb[ée]|rest[ée]))\s+(\p{L}+\s)?\p{L}*(é|ée|és|ées|i|is|it|u|ue|us|ert|int|ort)(?![\p{L}])/iu;
/* French sets a finished act ("mit") apart from a state ("mise"); English "-ed" does not, so a sign ("a face covered in straw") is judged by its French */
export const pastFr = fr => FR.test(fr) || FRV.test(fr) || FRP.test(fr);
export const past = ([en, fr]) => { const e = en.replace(/\b[\w’]+-\w+\b/g, ''); return EN.test(e) || ENED.test(e) || pastFr(fr); };

/* ---------- what can be asked fairly ---------- */
const two = v => Array.isArray(v) ? v : [v, v], both = v => v ? two(v).join(' ') : '';
const SMALL = new Set('with that from into they their have each over whose every which always puts beside avec dans pour dont sont elle leur cette entre quand sous apres chaque toujours celui celle ceux'.split(' '));
/* words that show the same thing */
const SAME = { serpent: 'snake', python: 'snake', couleuvre: 'snake', thunderbolt: 'lightning', foudre: 'lightning', eclair: 'lightning', archer: 'bow', arrow: 'bow', arc: 'bow', fleche: 'bow', ship: 'boat', canoe: 'boat', barque: 'boat', sunray: 'sun' };
const stem = w => { w = w.replace(/(s|x)$/, ''); return SAME[w] || w.slice(0, 7); };
const words = s => new Set(fold(s).split(/[^a-z0-9]+/).filter(w => w.length > 2 && !SMALL.has(w)).map(stem));
const meets = (a, b) => { for (const w of a) if (b.has(w)) return true; return false; };
/* does a clue give the name away? */
const tells = (x, clue) => { const c = fold(clue).split(/[^a-z0-9]+/); return [x.n, ...(x.alt || [])].some(n => two(n).some(s => fold(s).split(/[^a-z0-9]+/).some(w => w.length > 2 && !['the', 'les', 'and', 'lord', 'lady', 'king', 'great', 'mother'].includes(w) && c.some(k => k === w || w.length > 4 && k.startsWith(w))))); };

/* every figure and creature under one key, ready to be asked. A name that two entries share (Māui is told by Māori and Hawaiians)
   would have two right answers: it is not asked at all */
export function stock(traditions, creatures) {
  const all = traditions.flatMap(T => T.beings.map(b => ({ key: `${T.id}/${b.id}`, T, b, tier: T.tier, m: b.m }))), pets = creatures.creatures.map(c => ({ key: 'c:' + c.id, c, b: c, tier: 3, m: 1 })), n = new Map(), name = x => two(x.b.n).map(fold);
  for (const x of [...all, ...pets]) for (const k of new Set(name(x))) n.set(k, (n.get(k) || 0) + 1);
  const one = x => name(x).every(k => n.get(k) === 1), sort = l => l.filter(one).sort((a, b) => a.key < b.key ? -1 : 1), now = x => x.T.life !== 'historic';
  for (const x of all) { x.of = words(`${both(x.b.r)} ${both(x.b.x)} ${both(x.b.v)} ${both(x.b.sym)}`); x.role = words(both(x.b.r)); if (x.b.sym) x.sign = words(both(x.b.sym)); }
  return {
    symbol: sort(all).filter(x => x.b.sym && !tells(x.b, both(x.b.sym)) && !(now(x) && pastFr(two(x.b.sym)[1]))),
    figure: sort(all).filter(x => !tells(x.b, both(x.b.r)) && !(now(x) && past(two(x.b.r)))),
    place: sort([...all.filter(x => x.m === 3 || x.m === 2 && x.tier === 1), ...pets])
  };
}

/* from well known to little known, so the first questions warm up and the last ones bite; never twice the same tradition */
const fame = x => x.m + (x.tier === 1 ? 1.5 : 0), home = x => x.T ? x.T.id : x.key;
function climb(pool, r, plan) {
  const s = pool.slice().sort((a, b) => fame(b) - fame(a) || (a.key < b.key ? -1 : 1)), n = s.length, used = new Set(), out = []; let from = 0;
  for (const [share, take] of plan) { const to = Math.round(n * share); let k = 0; for (const x of shuffle(s.slice(from, to), r)) { if (k === take) break; if (used.has(home(x))) continue; used.add(home(x)); out.push(x); k++; } from = to; } return out;
}
const apart = (a, b) => !a.b.d.some(d => b.b.d.includes(d));
/* the wrong answers. Symbols: figures known by another sign, about other things, whose entries never mention the sign asked for.
   Figures: others of the same tradition, about other things, whose title says nothing the clue says */
const wrong = {
  symbol: (x, pool, r) => { const l = shuffle(pool.filter(o => o !== x && apart(o, x) && !meets(x.sign, o.of)), r), near = l.filter(o => o.T === x.T).slice(0, 1); return [...near, ...l.filter(o => !near.includes(o) && o.T !== x.T)]; },
  figure: (x, pool, r) => { const l = shuffle(pool.filter(o => o !== x && o.T === x.T && !meets(x.role, o.role) && !tells(o.b, both(x.b.r))), r); return [...l.filter(o => apart(o, x)), ...l.filter(o => !apart(o, x) && o.b.d[0] !== x.b.d[0])]; }
};
export function deal(mode, seed, pools) {
  const r = rng(mode + '·' + seed), pool = pools[mode];
  if (mode === 'place') { const T = pool.filter(x => x.T), C = pool.filter(x => x.c), a = climb(T, r, [[.3, 3], [1, 3]]), b = shuffle(C, r).slice(0, 4); return [a[0], a[1], b[0], a[2], b[1], a[3], b[2], a[4], b[3], a[5]].filter(Boolean).map(x => ({ x })); }
  const good = pool.good = pool.good || pool.filter(x => wrong[mode](x, pool, () => .5).length >= 3);
  return climb(good, r, [[.3, 4], [.7, 4], [1, 2]]).map(x => ({ x, options: shuffle([x, ...wrong[mode](x, pool, r).slice(0, 3)], r) }));
}

/* ---------- what an answer is worth ---------- */
/* 1,000 points at best: 700 for being right, up to 300 for speed (all of it under 4 s, none after 24 s: there are words to read) */
export const speed = ms => Math.max(0, Math.min(1, (24000 - ms) / 20000));
export const scoreOne = (right, ms) => right ? Math.round(700 + 300 * speed(ms)) : 0;
/* a tap on the globe. Where it is told: as above. Beside it: by distance only, half lost every 800 km, nothing beyond 6,000 km */
export const scorePlace = (km, ms) => !(km >= 0) || km > 6000 ? 0 : km < 1 ? scoreOne(true, ms) : Math.round(650 * Math.pow(.5, km / 800));
/* the lands of an entry: the regions of its tradition, or a circle round each place where a creature is told → [lat, lon, km] */
export const lands = x => x.T ? x.T.spots : x.c.pins.map(p => [p[0], p[1], 260]);
/* how far a tap is from the nearest of them: 0 inside → { km, at: [lat, lon] } */
export function offBy(x, lon, lat) { let best = null; for (const [a, o, r] of lands(x)) { const km = Math.max(0, angle(vec(o, a), vec(lon, lat)) * 6371 - r); if (!best || km < best.km) best = { km, at: [a, o] }; } return best; }
/* three in a row or more: 50 extra a time, up to 200 */
export const streakBonus = n => n < 3 ? 0 : Math.min(200, (n - 2) * 50);
/* consecutive days with a finished daily challenge */
const before = d => { const y = new Date(d + 'T12:00:00'); y.setDate(y.getDate() - 1); return day(y); };
export function nextStreak(prev, today) { if (prev?.last === today) return prev; return { last: today, n: prev?.n && prev.last === before(today) ? prev.n + 1 : 1 }; }
export const liveStreak = (s, today) => s?.n && (s.last === today || s.last === before(today)) ? s.n : 0;
/* the row of squares one sends to a friend */
export const squares = log => log.map(x => x.ok ? '🟩' : x.km > 0 && x.km < 800 ? '🟨' : '🟥').join('');

/* a game as it is kept on the device: which questions, how far, what was answered */
const asked = qs => qs.map(q => [q.x.key, ...(q.options || []).map(o => o.key)].join()).join('|');
export const pack = g => ({ seed: g.seed, ks: hash(asked(g.qs)), i: g.i, pts: g.pts, row: g.row, over: !!g.over, log: g.log.map(({ ok, km, p }) => ({ ok, km, p })), said: g.said && (({ way, ...a }) => a)(g.said) });
/* → the same game again, or null when it is another day's, damaged, or when the atlas has changed since and asks other questions */
export function revive(run, seed, qs) {
  if (!run || run.seed !== seed || !Array.isArray(run.log) || run.ks !== hash(asked(qs))) return null; const n = qs.length, { i, log, over } = run, said = !over && run.said || null;
  if (!Number.isInteger(i) || i < 0 || i > n || over !== (i === n) || log.length !== i + (said ? 1 : 0) || ![run.pts, run.row, ...log.map(l => l?.p)].every(Number.isFinite)) return null;
  return { i, over, said, pts: run.pts, row: run.row, log: log.map((l, k) => ({ ...l, x: qs[k].x })) };
}
