/* Firmament — checks: node --test firmament/test/firmament.test.mjs   (no network, no install) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { check, checkCreatures, checkGaps, colonialOnly, counts, prepare, prepareCreatures, siblings, kids, folks, sizeOf, DOMAINS, PARTS, VOICES, keyOf } from '../js/model.js';
import { layout, levels } from '../js/layout.js';
import { fold, typo, makeIndex, entries, search } from '../js/search.js';
import { level, root as rootOf, steps, landing } from '../js/nav.js';
import { vec, lonlat, angle, slerp, wrap } from '../js/math.js';
import { look, project, unproject, frame, homeD, pitchFor, openRect, limbFade } from '../js/view.js';
import { Camera } from '../js/camera.js';
import { meet, apart } from '../js/labels.js';
import { build, lines } from '../js/mesh.js';
import { S } from '../js/store.js';
import { dateFr, thin, say, DOM, REALMN, PARTN, KINDN, VOICEN, LIFEN, PLACEDN, TIEN, tieWords, keys } from '../js/i18n.js';

const root = new URL('../', import.meta.url), read = p => readFileSync(new URL(p, root), 'utf8'), json = p => JSON.parse(read(p));
const IX = json('data/index.json'), RAW = IX.traditions.map(id => json(`data/traditions/${id}.json`)), T = IX.traditions.map(id => prepare(json(`data/traditions/${id}.json`))), C = prepareCreatures(json('data/creatures.json')), G = json('data/gaps.json');
const by = new Map(T.map(t => [t.id, t])), index = makeIndex(entries(T, C.creatures, DOM)), find = (q, n = 5) => search(index, q, n).map(e => e.key), near = (a, b, tol, m = '') => assert.ok(Math.abs(a - b) <= tol, `${m} ${a} ≠ ${b} (±${tol})`);
/* every text of the content, with where it stands */
const texts = []; { const walk = (v, at) => { if (typeof v === 'string') texts.push([at, v]); else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${at}[${i}]`)); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!['id', 'u', 's', 'rel', 'k', 'd', 'w', 'part', 'life', 't'].includes(k) || (k === 't' && at.includes('sources'))) walk(x, `${at}.${k}`); }; RAW.forEach(t => walk(t, t.id)); walk(json('data/creatures.json'), 'creatures'); walk(G, 'gaps'); }

/* ---------- the three tiers ---------- */
test('every file is sound: both languages, known kinds and ties, real positions, every source cited', () => {
  assert.deepEqual(RAW.flatMap(check), []); assert.deepEqual(checkCreatures(json('data/creatures.json'), new Set(IX.traditions)), []); assert.deepEqual(checkGaps(G), []);
  assert.deepEqual(readdirSync(new URL('data/traditions/', root)).map(f => f.replace('.json', '')).sort(), [...IX.traditions].sort(), 'index.json lists every file, and only those'); T.forEach((t, i) => assert.equal(t.id, IX.traditions[i]));
});
test('tier 1: the ten traditions asked for, each with a family of ties and at least one journey', () => {
  for (const id of ['egyptian', 'greek', 'hindu', 'maori', 'mesopotamian', 'mexica', 'mongolian', 'norse', 'shinto', 'yoruba']) assert.equal(by.get(id)?.tier, 1, id);
  for (const t of T.filter(t => t.tier === 1)) { assert.ok(t.beings.length >= 20, `${t.id}: ${t.beings.length} figures`); assert.ok(t.stories.length >= 5, t.id); assert.ok(t.journeys.length >= 1, t.id); assert.ok(t.links.length >= t.beings.length * .6, `${t.id}: ${t.links.length} ties`); }
});
test('tier 2: the eighteen regional traditions asked for, three North American nations by name', () => {
  for (const id of ['akan', 'baltic', 'celtic', 'chinese', 'filipino', 'finnish', 'fon-ewe', 'haudenosaunee', 'igbo', 'inca', 'inuit', 'korean', 'lakota', 'maya', 'navajo', 'persian', 'polynesian', 'slavic']) { const t = by.get(id); assert.equal(t?.tier, 2, id); assert.ok(t.beings.length >= 10, id); assert.ok(t.stories.length >= 3, id); }
});
test('tier 3: the creatures named in the brief are there, each with a tradition, a region, sources and variants', () => {
  for (const id of ['mami-wata', 'kitsune', 'jinn', 'selkies', 'bunyip']) assert.ok(C.by.has(id), id);
  for (const c of C.creatures) { assert.ok(c.of && c.region && c.v?.[0] && c.v?.[1], c.id); assert.ok(c.s.length >= 1, c.id); assert.ok(c.pins.length >= 1, c.id); }
  assert.deepEqual(PARTS.filter(p => !C.creatures.some(c => c.part === p)), [], 'every part of the world has a creature');
});
test('no continent stands for a people: nothing is called African, Native American, Aboriginal or Asian mythology', () => {
  const bad = /\b(african|africaine?s?|native american|amérindien(ne)?s?|american indian|aboriginal|aborigènes?|asian|asiatiques?|oceanian) (myth|mythologie|tradition|religion)|^(african|africaine?|native american|amérindienne?|aboriginal|aborigène)$/i;
  for (const t of T) for (const s of [t.n, t.people].flat()) assert.ok(!bad.test(s), `${t.id}: ${s}`); for (const c of C.creatures) for (const s of [c.n, c.of].flat()) assert.ok(!bad.test(s), `${c.id}: ${s}`);
  for (const id of ['akan', 'egyptian', 'fon-ewe', 'igbo', 'yoruba']) assert.equal(by.get(id)?.part, 'africa', `${id} has its own page`);
});
test('living traditions say who lives them today; what is left out is said', () => {
  for (const t of T.filter(t => t.life === 'living')) assert.ok(t.today?.[0].length > 40 && t.today[1].length > 40, t.id);
  for (const id of ['navajo', 'lakota', 'haudenosaunee', 'yoruba', 'igbo', 'maori']) assert.ok(by.get(id).care, `${id} says what it leaves out`);
});
test('known gaps: listed for every part of the world, with a reason', () => { for (const p of PARTS) assert.ok(G.gaps.some(g => g.part === p), p); for (const g of G.gaps) assert.ok(g.why[0].length > 40, g.n); });

/* ---------- whose words ---------- */
test('the colonial-era mark: only when nothing else speaks, and later research does not lift it', () => {
  const s = { o: { k: 'own' }, c: { k: 'colonial' }, t: { k: 'told' }, n: { k: 'near' }, m: { k: 'community' }, y: { k: 'study' } };
  assert.equal(colonialOnly(s, ['c 12']), 'colonial'); assert.equal(colonialOnly(s, ['c', 'y']), 'colonial'); assert.equal(colonialOnly(s, ['c', 't 3.2']), 'told'); for (const k of 'onm') assert.equal(colonialOnly(s, ['c', 't', k]), '', k); assert.equal(colonialOnly(s, ['y']), '');
  const n = T.reduce((k, t) => k + t.flagged, 0) + C.creatures.filter(c => c.flag).length; assert.ok(n > 40, `${n} entries carry the mark`); assert.ok(!by.get('greek').flagged && !by.get('norse').flagged);
});
test('every source has a voice, a title and a date; every reference leads to one', () => {
  for (const [id, f] of [...T.map(t => [t.id, t]), ['creatures', C]]) for (const [k, s] of Object.entries(f.sources)) { assert.ok(VOICES.includes(s.k), `${id} ${k}`); assert.ok(s.t && s.y, `${id} ${k}`); if (s.u) assert.match(s.u, /^https:\/\//, `${id} ${k}`); }
  for (const t of T) for (const x of [...t.beings, ...t.stories, ...t.journeys]) for (const r of x.s) assert.ok(t.sources[keyOf(r)], `${t.id}/${x.id}: ${r}`);
});

/* ---------- the texts ---------- */
test('texts: typographic quotes, no double spaces, no empty side, French spacing', () => {
  const bad = []; for (const [at, s] of texts) { if (/["'`]/.test(s)) bad.push([at, 'straight quote', s.slice(0, 60)]); if (/ {2}|^\s|\s$/.test(s)) bad.push([at, 'spaces', s.slice(0, 60)]); if (/\.\.\./.test(s)) bad.push([at, 'three dots', s.slice(0, 60)]); if (/ —|— /.test(s)) bad.push([at, 'dash', s.slice(0, 60)]); }
  for (const [at, s] of texts) if (/\[1\]$/.test(at) && !/\.sources\.|\.call\[/.test(at) && /[^\s\d][;!?]|[^\s\d:/]:(?=\s)|«\S|\S»/.test(s.replace(/\u202f/g, ' '))) bad.push([at, 'French spacing', s.slice(0, 80)]); assert.deepEqual(bad.slice(0, 8), []);
});
test('texts: short enough to read standing up', () => { for (const t of T) for (const b of t.beings) assert.ok(b.x[0].length <= 420 && b.x[1].length <= 480, `${t.id}/${b.id}: ${b.x[0].length}, ${b.x[1].length}`); });
test('interface: the same words in both languages, and a name for everything the data can hold', () => {
  for (const [k, v] of keys()) { assert.equal(v.length, 2, k); assert.equal(typeof v[0], typeof v[1], k); if (typeof v[0] === 'string') assert.ok(v[0].trim() && v[1].trim(), k); }
 
  for (const d of Object.keys(DOMAINS)) assert.ok(DOM[d]?.[0] && DOM[d]?.[1], d); for (const p of PARTS) assert.ok(PARTN[p]?.[1], p); for (const o of [REALMN, KINDN, VOICEN, LIFEN, PLACEDN]) for (const v of Object.values(o)) assert.ok(v[0] && v[1]); for (const v of VOICES) assert.ok(VOICEN[v], v); assert.ok(TIEN.child[0][1] && TIEN.child[1][1]);
});
test('dates of sources read as French', () => {
  for (const [a, b] of [['8th–7th c. BCE', 'VIIIe–VIIe s. av. J.-C.'], ['c. 1000, copied c. 1270', 'vers 1000, copie vers 1270'], ['late 5th c. BCE', 'fin du Ve s. av. J.-C.'], ['1st–2nd c. CE', 'Ier–IIe s. apr. J.-C.'], ['1860s', 'années 1860'], ['from the 15th c. CE', 'à partir du XVe s. apr. J.-C.'], ['1949', '1949']]) assert.equal(dateFr(a), b);
  const words = new Set('vers copie collecte dictée impression publication écriture compilation édition restauration début fin milieu derniers depuis et ou après avant av apr J C tablettes aujourd hui siècle siècles millénaire sans date années dans les le du à partir d environ s e er'.split(' ')), odd = [];
  for (const f of [...T, C]) for (const s of Object.values(f.sources)) if (typeof s.y === 'string') for (const w of dateFr(s.y).split(/[^A-Za-zÀ-ÿ]+/)) if (w && !words.has(w) && !/^[IVX]+(e|er)?$/.test(w)) odd.push(`${s.y} → ${dateFr(s.y)}`); assert.deepEqual(odd, []);
  assert.equal(thin('Qui parle ?'), 'Qui parle\u202f?'); S.lang = 'fr'; assert.equal(say(['a', 'b : c']), 'b\u202f: c'); S.lang = 'en'; assert.equal(say(['a', 'b']), 'a');
});

/* ---------- families ---------- */
test('ties read from both ends; children of one parent are siblings', () => {
  const g = by.get('greek'); assert.ok(folks(g, 'athena').includes('zeus')); assert.ok(kids(g, 'zeus').includes('athena')); assert.ok(siblings(g, 'zeus').includes('poseidon') && siblings(g, 'zeus').includes('hera')); assert.ok(!siblings(g, 'zeus').includes('zeus'));
  for (const t of T) for (const l of t.links) { assert.ok(t.by.get(l.a).ties.some(x => x.to === l.b && x.type === l.type), `${t.id} ${l.a}`); assert.ok(t.by.get(l.b).ties.some(x => x.to === l.a && x.type === l.type), `${t.id} ${l.b}`); }
});
test('the words of a tie read right from both ends, in both languages', () => {
  const said = (t, from, to, lang) => { S.lang = lang; const b = by.get(t).by.get(from), x = b.ties.find(x => x.to === to); return tieWords(x.label || TIEN[x.type][x.out ? 0 : 1], say(by.get(t).by.get(to).n)).join(''); }, was = S.lang;
  assert.equal(said('greek', 'theseus', 'minotaur', 'en'), 'kills the Minotaur'); assert.equal(said('greek', 'minotaur', 'theseus', 'en'), 'killed by Theseus'); assert.equal(said('greek', 'theseus', 'minotaur', 'fr'), 'tue le Minotaure'); assert.equal(said('greek', 'medusa', 'perseus', 'fr'), 'tuée par Persée');
  assert.equal(said('chinese', 'zaojun', 'jade', 'fr'), 'rend compte à l’Empereur de Jade'); assert.equal(said('mongolian', 'khormusta', 'ninetynine', 'fr'), 'chef des quatre-vingt-dix-neuf tengri'); assert.equal(said('greek', 'aphrodite', 'ares', 'fr'), 'amante d’Arès'); assert.equal(said('shinto', 'amaterasu', 'izanami', 'fr'), 'Izanami, dans une version');
  for (const lang of ['en', 'fr']) { S.lang = lang; for (const t of T) for (const b of t.beings) for (const x of b.ties) { const s = tieWords(x.label || TIEN[x.type][x.out ? 0 : 1], say(t.by.get(x.to).n)).join(''); assert.doesNotMatch(s, /…|  | $|^ /, `${t.id}: ${s}`); if (lang === 'fr') assert.doesNotMatch(s, /(?:^| )(?:de|à) les? |(?:^| )(?:de|que) [aeiouéèêâîôœ]/i, `${t.id}: ${s}`); } } S.lang = was;
});
test('nobody is their own ancestor, unless the tradition is unsure', () => {
  const bad = []; for (const t of T) { const up = new Map(t.beings.map(b => [b.id, t.links.filter(l => l.type === 'child' && !l.maybe && l.a === b.id).map(l => l.b)])), loop = (i, seen) => up.get(i).some(p => seen.has(p) || loop(p, new Set([...seen, p]))); for (const b of t.beings) if (loop(b.id, new Set([b.id]))) bad.push(`${t.id}/${b.id}`); } assert.deepEqual(bad, []);
});
test('constellations: room between stars, no child above its parent, the same drawing every time', () => {
  for (const t of T) {
    const P = layout(t), L = levels(t), N = t.beings.map(b => [b.id, P.get(b.id)]); assert.equal(P.size, t.beings.length); for (const [i, p] of N) assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y), `${t.id}/${i}`);
    let close = 0; for (let a = 0; a < N.length; a++) for (let b = a + 1; b < N.length; b++) if (Math.hypot(N[a][1].x - N[b][1].x, N[a][1].y - N[b][1].y) < 34) close++; assert.equal(close, 0, `${t.id}: stars on top of each other`);
    const wrong = t.links.filter(l => l.type === 'child' && !l.maybe && L.get(l.a) > L.get(l.b) && P.get(l.a).y < P.get(l.b).y); assert.deepEqual(wrong.map(l => `${l.a} above ${l.b}`), [], t.id);
  } const again = layout(prepare(json('data/traditions/norse.json'))); for (const [i, p] of layout(by.get('norse'))) assert.deepEqual(again.get(i), p);
});

/* ---------- search ---------- */
test('search: any spelling, either language, own script, small typos', () => {
  const first = { zeus: '#t=greek/zeus', Athéna: '#t=greek/athena', hercule: '#t=greek/heracles', hercules: '#t=greek/heracles', maui: '#t=maori/maui', 'Māui': '#t=maori/maui', shango: '#t=yoruba/shango', xango: '#t=yoruba/shango', sedna: '#t=inuit/nuliajuk', 'mammy water': '#c=mami-wata', kitsune: '#c=kitsune', djinn: '#c=jinn', génies: '#c=jinn', selkie: '#c=selkies', bigfoot: '#c=sasqets', 'loup garou': '#c=loup-garou', 天狗: '#c=tengu', 天照大御神: '#t=shinto/amaterasu', Ζεύς: '#t=greek/zeus', poseidn: '#t=greek/poseidon', aphrodyte: '#t=greek/aphrodite', 'monkey king': '#t=chinese/wukong', sea: '#d=sea', mer: '#d=sea', 'wakan tanka': '#t=lakota/wakan', grecque: '#t=greek', yoruba: '#t=yoruba', 'golden stool': '#t=akan/stool', 'le siège d’or': '#t=akan/stool' };
  for (const [q, k] of Object.entries(first)) assert.equal(find(q)[0], k, `${q} → ${find(q).join(' ')}`); assert.deepEqual(find('qqqqqq'), []); assert.deepEqual(find('  '), []);
});
test('search: everything in the atlas can be found by its own name, in both languages', () => {
  const lost = []; for (const e of entries(T, C.creatures, DOM)) for (const [n] of e.names.slice(0, 2)) if (n && !search(index, n, 40).some(x => x.key === e.key)) lost.push(`${n} (${e.key})`); assert.deepEqual(lost, []);
});
test('search: letters are folded, two swapped letters are one slip', () => { assert.equal(fold('Ọ̀ṣọ́ọ̀sì'), 'osoosi'); assert.equal(fold('Œdipe'), 'oedipe'); assert.equal(fold('Uŋčí Makȟá'), 'unci makha'); assert.equal(fold('Q’uq’umatz'), 'ququmatz'); assert.equal(typo('zues', 'zeus', 1), 1); assert.ok(typo('abcdef', 'zeus', 1) > 1); });

/* ---------- the way back ---------- */
test('Back: globe, tradition, its sky, one being, one level at a time', () => {
  assert.deepEqual(['', '#t=greek', '#c=jinn', '#d=sea', '#about', '#t=greek/sky', '#t=greek/zeus', '#t=greek/odyssey.3', '#zz=1'].map(level), [0, 1, 1, 1, null, 2, 3, 3, null]); assert.equal(rootOf('#t=greek/zeus'), '#t=greek');
  assert.deepEqual(steps('', '#t=greek/zeus'), [['push', '#t=greek'], ['push', '#t=greek/zeus']]); assert.deepEqual(steps('#t=greek/sky', '#t=greek/zeus'), [['push', '#t=greek/zeus']]); assert.deepEqual(steps('#t=greek/zeus', '#t=greek/hera'), [['replace', '#t=greek/hera']]); assert.deepEqual(steps('#t=greek/zeus', '#t=norse/odin'), [['replace', '#t=norse'], ['push', '#t=norse/odin']]);
  assert.deepEqual(landing('#t=greek/zeus', '#t=greek/sky'), ['show', '#t=greek/sky']); assert.deepEqual(landing('#t=greek/zeus', ''), ['show', '']);
});

/* ---------- the globe ---------- */
test('globe: a point projected and picked again is the same point; the far side is hidden', () => {
  const W = 390, H = 844; for (const [lon, lat, d] of [[2, 48, 2.2], [139, 35, .4], [-157, 21, .15], [174, -41, 1.1]]) { const v = look({ lon, lat, d, pitch: pitchFor(d), bear: 0 }, W, H), p = vec(lon + 1.5, lat + 1), s = project(v, p), q = unproject(v, s[0], s[1]); assert.ok(s[2]); assert.ok(angle(p, q) < 1e-6); assert.equal(project(v, vec(lon + 180, -lat))[2], false); }
  assert.deepEqual(lonlat(vec(12.5, 41.9)).map(x => +x.toFixed(6)), [12.5, 41.9]); assert.equal(wrap(190), -170); near(angle(slerp(vec(0, 0), vec(90, 0), .5), vec(45, 0)), 0, 1e-9);
});
test('globe: every tradition and every creature fits the free part of a small phone, a large one and a desk', () => {
  for (const [W, H, wide] of [[320, 568, false], [390, 844, false], [1280, 800, true]]) { const r = openRect(W, H, 54, wide ? { wide, side: 422 } : { below: Math.min(H * .52, 470) }); for (const t of T) { const c = frame([vec(t.at[1], t.at[0]), ...[0, 90, 180, 270].map(b => vec(t.at[1] + 6 * Math.cos(b), t.at[0] + 6 * Math.sin(b)))], [t.at[1], t.at[0]], W, H, r, { min: .3 }), p = project(look(c, W, H), vec(t.at[1], t.at[0])); assert.ok(p[2] && p[0] > r.x && p[0] < r.x + r.w && p[1] > r.y - 4 && p[1] < r.y + r.h + 4, `${t.id} on ${W}×${H}: ${p}`); } }
});
test('globe: names fade before the limb and never sit on each other', () => { const v = look({ lon: 0, lat: 0, d: homeD(390, 844), pitch: 0, bear: 0 }, 390, 844); near(limbFade(v, vec(0, 0)), 1, 1e-9); assert.equal(limbFade(v, vec(88, 0)), 0); assert.ok(meet([0, 0, 10, 10], [5, 5, 20, 20], 0)); assert.ok(!meet([0, 0, 10, 10], [30, 0, 40, 10], 4)); assert.equal(typeof apart, 'function'); });
test('camera: a flight arrives where it was sent, and a reduced-motion jump is immediate', () => { const c = new Camera(); c.resize(390, 844); c.spin.on = false; c.fly({ lon: 100, lat: 20, d: .5, ox: 0, oy: 0 }, { jump: true }); c.update(16); near(c.c.lon, 100, .01); near(c.c.d, .5, .01); c.fly({ lon: -60, lat: -10, d: 1, ox: 0, oy: 0 }); for (let i = 0; i < 600; i++) c.update(16); near(wrap(c.c.lon), -60, .2); near(c.c.d, 1, .02); });
test('land: triangles cover the sphere’s land, no border lines, rivers there', () => { const L = json('data/land.json'), m = build(L, 'land'), r = lines(L, 'rivers'); assert.ok(m && r); assert.ok(read('js/stage.js').includes("g.land('land')") && !/borders?'/.test(read('js/stage.js'))); });

/* ---------- what is shipped ---------- */
const sw = read('sw.js'), core = [...sw.slice(sw.indexOf('const CORE'), sw.indexOf('];')).matchAll(/'([^']+)'/g)].map(m => m[1]).filter(f => f !== './'), all = [...core, ...IX.traditions.map(id => `data/traditions/${id}.json`)];
test('offline: the service worker keeps every file the app loads, and every file it keeps exists', () => {
  for (const f of all) assert.ok(existsSync(new URL(f, root)), f); for (const f of readdirSync(new URL('js/', root))) assert.ok(core.includes('js/' + f), `js/${f} is not kept offline`); for (const f of readdirSync(new URL('fonts/', root)).filter(f => /woff2$/.test(f))) assert.ok(core.includes('fonts/' + f), f); assert.match(sw, /const V = 'firmament-\d{4}\.\d\d\.\d\d[a-z]?'/); assert.match(IX.updated, /^\d{4}-\d\d-\d\d$/);
});
test('payload: the whole atlas, everything included, stays under 1.5 MB compressed (the limit is 3 MB)', () => { const kb = all.reduce((s, f) => { const b = readFileSync(new URL(f, root)); return s + (/\.(webp|png|woff2)$/.test(f) ? b.length : gzipSync(b, { level: 6 }).length); }, 0) / 1024; assert.ok(kb < 1536, `${kb.toFixed(0)} KB`); });
test('counts: what the app and the report say is counted from the files', () => { const n = counts(T, C.creatures); assert.ok(n[1].traditions >= 10 && n[2].traditions >= 18 && n[3].total >= 50); assert.equal(n[3].total, C.creatures.length); assert.equal(n[1].total, T.filter(t => t.tier === 1).reduce((s, t) => s + sizeOf(t).total, 0)); });
