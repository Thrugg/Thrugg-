/* Firmament — checks: node --test firmament/test/firmament.test.mjs   (no network, no install) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { check, checkCreatures, checkGaps, colonialOnly, counts, prepare, prepareCreatures, siblings, kids, folks, sizeOf, DOMAINS, PARTS, VOICES, keyOf, bare, placesIn, PARTS_OF } from '../js/model.js';
import { layout, levels } from '../js/layout.js';
import { fold, typo, makeIndex, entries, search } from '../js/search.js';
import { level, root as rootOf, steps, landing, hub } from '../js/nav.js';
import { vec, lonlat, angle, slerp, wrap, readFor } from '../js/math.js';
import { look, project, unproject, frame, homeD, pitchFor, openRect, limbFade, centre } from '../js/view.js';
import { Camera } from '../js/camera.js';
import { meet, apart, arrange, boxOf } from '../js/labels.js';
import { dashOf } from '../js/globe.js';
import { START, NOW, placeOf, yearAt, yearText, spanText, lightOf, isNear, allTexts, whereAt, dateSources, checkTime } from '../js/when.js';
import { MODES, ROUNDS, rng, day, isDay, parseLink, stock, deal, past, pastFr, scoreOne, scorePlace, offBy, streakBonus, nextStreak, liveStreak, squares, pack, revive } from '../js/quiz.js';
import { Stage, mend } from '../js/stage.js';
import { build, lines } from '../js/mesh.js';
import { S, record } from '../js/store.js';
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

test('search: nonsense finds nothing instead of something at random', () => {
  for (const q of ['qwertyuiop', 'zzzzz', 'xkcdqv', 'asdfgh', 'blorptang', 'wibblefrotz', '12345', '???', 'gfhdjsk']) assert.deepEqual(find(q), [], `${q} → ${find(q).join(' ')}`);
  const r = rng('nonsense'), pick = s => s[Math.floor(r() * s.length)]; let hits = 0; for (let i = 0; i < 600; i++) { let w = ''; const n = 3 + Math.floor(r() * 2); for (let k = 0; k < n; k++) w += pick('bcdfghjklmnprstvwz') + pick('aeiou'); if (find(w).length) hits++; } assert.ok(hits <= 30, `${hits} of 600 made-up words find something`);
});
test('search: an exact name comes first, before names that only begin with it or contain it', () => {
  const late = []; for (const e of entries(T, C.creatures, DOM)) for (const n of e.names.filter(n => (n[1] ?? 1) === 1 && !n[2]).map(n => fold(n[0])).filter(n => n.length > 2)) { const got = search(index, n, 40), at = got.findIndex(x => x.key === e.key), soft = got.slice(0, Math.max(0, at)).find(x => !x.names.some(m => fold(m[0]).replace(/^(the|le|la|les|l) /, '') === n.replace(/^(the|le|la|les|l) /, ''))); if (at < 0 || soft) late.push(`${n}: ${e.key} after ${soft?.key}`); } assert.deepEqual(late.slice(0, 5), []);
});

/* ---------- the way back ---------- */
test('Back: globe, tradition, its sky, one being, one level at a time', () => {
  assert.deepEqual(['', '#t=greek', '#c=jinn', '#d=sea', '#about', '#t=greek/sky', '#t=greek/zeus', '#t=greek/odyssey.3', '#zz=1'].map(level), [0, 1, 1, 1, null, 2, 3, 3, null]); assert.equal(rootOf('#t=greek/zeus'), '#t=greek');
  assert.deepEqual(steps('', '#t=greek/zeus'), [['push', '#t=greek'], ['push', '#t=greek/zeus']]); assert.deepEqual(steps('#t=greek/sky', '#t=greek/zeus'), [['push', '#t=greek/zeus']]); assert.deepEqual(steps('#t=greek/zeus', '#t=greek/hera'), [['replace', '#t=greek/hera']]); assert.deepEqual(steps('#t=greek/zeus', '#t=norse/odin'), [['replace', '#t=norse'], ['push', '#t=norse/odin']]);
  assert.deepEqual(landing('#t=greek/zeus', '#t=greek/sky'), ['show', '#t=greek/sky']); assert.deepEqual(landing('#t=greek/zeus', ''), ['show', '']);
});

test('Back: from the timeline or a quiz, one step back leads to the same year or the same answer', () => {
  for (const h of ['#time', '#time=-700', '#q', '#q=symbol.2026-12-24']) assert.ok(hub(h), h); for (const h of ['', '#t=greek', '#about']) assert.ok(!hub(h), h); assert.deepEqual(['#time=-700', '#q', '#q=place.abc'].map(level), [1, 1, 2]);
  assert.deepEqual(steps('#q=symbol.abc', '#t=greek/zeus'), [['push', '#t=greek/zeus']]); assert.deepEqual(steps('#time=-700', '#t=greek'), [['push', '#t=greek']]); assert.deepEqual(steps('', '#q=figure.abc'), [['push', '#q'], ['push', '#q=figure.abc']]);
});

/* ---------- the timeline ---------- */
test('timeline: the bar runs from 3000 BCE to today, and a year put on it is read back as itself', () => {
  assert.equal(START, -3000); assert.equal(placeOf(START), 0); assert.equal(placeOf(NOW), 1); assert.equal(yearAt(0), START); assert.equal(yearAt(1), NOW); let was = -Infinity; for (let i = 0; i <= 1000; i++) { const y = yearAt(i / 1000); assert.ok(y >= was && y !== 0, `${i}: ${y}`); was = y; }
  for (const y of [-2500, -700, 1220, 1555, 1849, 2000]) near(yearAt(placeOf(y)), y, 10); assert.deepEqual([yearText(-700), yearText(-700, 1), yearText(1555), spanText([-800, -600]), spanText([-10, 20], 1)], ['700 BCE', '700 av. J.-C.', '1555', '800–600 BCE', '10 av. J.-C.–20 apr. J.-C.']);
});
test('timeline: living traditions stay lit to today; past ones go out; revived ones come back', () => {
  for (const t of T) { const [f, s] = lightOf(t.time, NOW); if (t.life === 'historic') { assert.equal(f, 0, t.id); assert.equal(s, 'after', t.id); } else assert.ok(f > 0 && s !== 'after', `${t.id}: ${s}`); if (t.life === 'living') { assert.ok(!t.time.to, t.id); for (let y = t.time.from[1]; y < NOW; y += 25) if (y) assert.equal(lightOf(t.time, y)[0], 1, `${t.id} ${y}`); } assert.equal(lightOf(t.time, t.time.from[0] - 1)[0], 0, t.id); }
  const n = by.get('norse').time; assert.equal(lightOf(n, 1600)[0], 0); assert.equal(lightOf(n, NOW)[1], 'again'); const e = { from: [-800, -600] }; assert.ok(lightOf(e, -700)[0] > 0 && lightOf(e, -700)[0] < 1, 'inside a span of doubt the light is partial');
});
test('timeline: every date is a span with a source; the key texts of the brief stand at their time', () => {
  assert.deepEqual(RAW.flatMap(checkTime), []); const all = allTexts(T), text = re => { const x = all.find(e => [e.x.n].flat().some(n => re.test(n))); assert.ok(x, String(re)); return x.x; }; assert.ok(all.length >= 100, `${all.length} texts`);
  for (const [re, a, b] of [[/Gilgamesh/, -2200, -600], [/Iliad/, -800, -550], [/Odyssey/, -800, -550], [/Popol Vuh/, 1540, 1720], [/Poetic Edda/, 1200, 1300], [/Secret History/, 1228, 1264], [/Kojiki/, 711, 712]]) { const [y, z] = text(re).y; assert.ok(y >= a && z <= b, `${re}: ${y} to ${z}`); }
  for (const { T: t, x } of all) { assert.ok(isNear(x, x.y[0]) && isNear(x, x.y[1]), `${t.id}: ${[x.n].flat()[0]}`); for (const s of [...dateSources(x.d), ...dateSources(t.time.d)]) assert.match(s.u, /^https:\/\//); }
  const bad = { ...RAW[0], time: { from: [5, -5], x: ['a', 'b'], d: '' }, texts: [] }; assert.ok(checkTime(bad).length >= 3, 'a wrong date, a missing source and missing texts are all named');
  const at = whereAt(all, placeOf(-1700)); assert.ok(at && angle(vec(...at), vec(44, 32)) < .6, 'around 1700 BCE the globe looks towards Mesopotamia');
});

/* ---------- the quizzes ---------- */
const POOLS = stock(T, C), games = (m, n) => Array.from({ length: n }, (_, i) => deal(m, 's' + i, POOLS));
test('quiz: ten questions, never twice the same tradition, and the same seed gives the same game', () => {
  for (const m of MODES) for (const [i, g] of games(m, 150).entries()) { assert.equal(g.length, ROUNDS, `${m} s${i}`); const h = g.map(q => q.x.T ? q.x.T.id : q.x.key); assert.equal(new Set(h).size, ROUNDS, `${m} s${i}: ${h}`); }
  for (const m of MODES) { const k = g => g.map(q => [q.x.key, ...(q.options || []).map(o => o.key)].join()).join('|'); assert.equal(k(deal(m, '2026-12-24', POOLS)), k(deal(m, '2026-12-24', stock(T, C)))); assert.notEqual(k(deal(m, '2026-12-24', POOLS)), k(deal(m, '2026-12-25', POOLS))); }
});
test('quiz: every question comes from an entry with a source, and the answer can name it', () => { for (const m of MODES) for (const x of POOLS[m]) { const s = x.T ? x.T.sources : C.sources; assert.ok(x.b.s.length, x.key); for (const r of x.b.s) assert.ok(s[keyOf(r)]?.t, `${x.key}: ${r}`); } });
test('quiz: four different names, one right, and no wrong answer that would also be right', () => {
  for (const m of ['symbol', 'figure']) for (const g of games(m, 150)) for (const { x, options } of g) {
    assert.equal(options.length, 4); assert.equal(options.filter(o => o === x).length, 1); for (const l of [0, 1]) assert.equal(new Set(options.map(o => fold([o.b.n].flat().at(l) ?? o.b.n))).size, 4, x.key);
    for (const o of options.filter(o => o !== x)) if (m === 'symbol') { assert.ok(!o.b.d.some(d => x.b.d.includes(d)), `${x.key} and ${o.key} are about the same thing`); for (const w of x.sign) assert.ok(!o.of.has(w), `${x.key}: “${w}” is also in ${o.key}`); } else { assert.equal(o.T, x.T); for (const w of x.role) assert.ok(!o.role.has(w), `${x.key}: “${w}” is also in ${o.key}`); }
  }
});
test('quiz: a clue never gives the name away', () => {
  for (const [m, f] of [['symbol', 'sym'], ['figure', 'r']]) for (const x of POOLS[m]) for (const l of [0, 1]) { const c = fold(x.b[f][l]).split(' '); for (const n of [x.b.n, ...(x.b.alt || [])].flat()) assert.ok(!(fold(n).length > 2 && c.includes(fold(n))), `${x.key}: ${n} in “${x.b[f][l]}”`); }
});
test('quiz: a living or revived tradition is never asked about in the past tense', () => {
  for (const s of [['The god who gave his hand', 'Le dieu qui a donné sa main'], ['The hero who climbed to heaven', 'Le héros qui monta au ciel'], ['He lived in a shell', 'Il vivait dans une coquille'], ['The smith who forged the Sun', 'Le forgeron qui façonna le Soleil'], ['She was a river', 'Elle était une rivière'], ['He put his life into one arrow', 'Il mit sa vie dans une flèche'], ['She taught weaving', 'Elle enseigna le tissage']]) assert.ok(past(s) && pastFr(s[1]), s.join(' / '));
  for (const s of [['Messenger at the crossroads', 'Messager du carrefour'], ['Elephant-headed lord of beginnings', 'Seigneur des commencements, à tête d’éléphant'], ['The sea and all that swims', 'La mer et tout ce qui y nage'], ['The best of the gods, first to die', 'Le meilleur des dieux, le premier à mourir']]) assert.ok(!past(s), s.join(' / '));
  for (const x of POOLS.figure) if (x.T.life !== 'historic') { assert.ok(!past(x.b.r), `${x.key}: ${x.b.r}`); assert.doesNotMatch(x.b.r.join(' / '), /\b(was|were|had|did|became|used to)\b|\b(était|étaient|avait|avaient|fut|furent|eut)\b/i, x.key); } for (const x of POOLS.symbol) if (x.T.life !== 'historic') assert.ok(!pastFr(x.b.sym[1]), `${x.key}: ${x.b.sym}`);
  /* what the game itself says around a question, in both languages */
  const ui = Object.fromEntries(keys()); for (const k of ['symbolQ', 'symbolX', 'figureQ', 'figureX', 'placeQ', 'placeX']) assert.ok(!pastFr(ui[k][1]) && !/\b(was|were|had|did)\b/i.test(ui[k][0]), ui[k].join(' / '));
});
test('quiz: sacred things that are not signs to guess at are not asked about', () => { for (const k of ['lakota/ptesan', 'haudenosaunee/peacemaker', 'yoruba/egungun']) assert.ok(!POOLS.symbol.some(x => x.key === k), k); });
test('quiz: a tap inside the region is right; beside it counts by distance; far away nothing', () => {
  const x = POOLS.place.find(x => x.key === 'greek/zeus'), y = POOLS.place.find(x => x.key === 'egyptian/thoth'); for (const p of POOLS.place) { const [la, lo] = p.T ? p.T.spots[0] : p.c.pins[0]; assert.equal(offBy(p, lo, la).km, 0, p.key); } assert.ok(offBy(x, 23, 38).km === 0 && offBy(y, 23, 38).km > 300);
  assert.equal(scorePlace(0, 0), 1000); assert.equal(scorePlace(0, 60000), 700); near(scorePlace(800, 0), 325, 1); assert.equal(scorePlace(7000, 0), 0); assert.equal(scorePlace(NaN, 0), 0); assert.ok(scorePlace(50, 0) < 700, 'beside is never worth as much as inside'); assert.equal(scoreOne(true, 4000), 1000); assert.equal(scoreOne(true, 30000), 700); assert.equal(scoreOne(false, 0), 0);
});
test('quiz: links, days in a row, the first game of the day counts, squares to share', () => {
  assert.deepEqual(parseLink('#q=figure.2026-12-24'), { mode: 'figure', seed: '2026-12-24' }); for (const h of ['#q', '#q=other.abc', '#q=figure.', '#q=figure.a b', '']) assert.equal(parseLink(h), null, h); assert.ok(isDay(day())); assert.ok(!isDay('k3x9z'));
  assert.deepEqual(nextStreak({ last: '2026-12-31', n: 4 }, '2027-01-01'), { last: '2027-01-01', n: 5 }); assert.deepEqual(nextStreak({ last: '2026-12-29', n: 4 }, '2027-01-01'), { last: '2027-01-01', n: 1 }); assert.deepEqual(nextStreak({ last: '2027-01-01', n: 5 }, '2027-01-01'), { last: '2027-01-01', n: 5 }); assert.equal(liveStreak({ last: '2026-12-30', n: 4 }, '2027-01-01'), 0); assert.deepEqual([1, 3, 9].map(streakBonus), [0, 50, 200]);
  record('symbol', 500, '2026-12-24'); assert.equal(record('symbol', 900, '2026-12-24'), true); assert.equal(S.daily['2026-12-24'].symbol, 500); assert.equal(S.best.symbol, 900); for (let i = 0; i < 70; i++) record('place', i, day(new Date(2027, 0, 1 + i))); assert.equal(Object.keys(S.daily).length, 60); S.daily = {}; S.best = {};
  assert.equal(squares([{ ok: true, km: 0 }, { ok: false, km: 300 }, { ok: false, km: 3000 }, { ok: false, km: null }]), '🟩🟨🟥🟥');
});

/* ---------- the globe ---------- */
test('quiz: a game left half way comes back at the same question, a finished one stays finished; another day, other questions or damage start afresh', () => {
  const pools = stock(T, C); for (const mode of MODES) {
    const seed = '2026-12-25', qs = deal(mode, seed, pools), log = qs.slice(0, 4).map((q, k) => ({ x: q.x, ok: k % 2 === 0, km: null, p: k * 100 })), said = { ok: false, p: 0, plus: 0, km: 900, tap: [1, 2], near: [3, 4], way: [{}] };
    const kept = g => JSON.parse(JSON.stringify(pack(g))), g = { seed, qs, i: 4, pts: 600, row: 1, log, said: null, over: false }, r = kept(g), back = revive(r, seed, deal(mode, seed, stock(T, C)));
    assert.deepEqual({ ...back }, { i: 4, over: false, said: null, pts: 600, row: 1, log }); assert.deepEqual(revive(kept({ ...g, i: 3, said }), seed, qs).said, (({ way, ...a }) => a)(said));
    const done = revive(kept({ ...g, i: ROUNDS, over: true, log: qs.map(q => ({ x: q.x, ok: true, km: null, p: 900 })) }), seed, qs); assert.ok(done.over && done.log.length === ROUNDS);
    assert.equal(revive(r, '2026-12-26', deal(mode, '2026-12-26', pools)), null); assert.equal(revive(r, seed, qs.slice().reverse()), null); assert.equal(revive(undefined, seed, qs), null);
    for (const bad of [{ i: 5 }, { i: 11 }, { log: null }, { pts: null }, { over: true }]) assert.equal(revive({ ...r, ...bad }, seed, qs), null, JSON.stringify(bad)); }
});
test('globe: when the graphics are lost the red ground never stays alone: the globe is built again, or the flat map takes over', () => {
  assert.equal(mend(0, 0), 'wait'); assert.equal(mend(600, 0), 'renew'); assert.equal(mend(1e6, 3), 'flat'); const keep = { document: globalThis.document, raf: globalThis.requestAnimationFrame };
  try { globalThis.document = { hidden: false }; let next = null; globalThis.requestAnimationFrame = f => { next = f; };
    for (const works of [true, false]) { let now = 1000, gone = 0; const clock = performance.now; performance.now = () => now; try {
      const s = Object.assign(Object.create(Stage.prototype), { g: { gl: { isContextLost: () => true } }, tries: 0, losses: 0, mended: -1e9, tier: 0, asleep: true, labels: { root: { hidden: false } }, glow() { }, restar() { }, onGone() { gone++; } });
      s.renew = function () { this.tries++; if (works) { this.g = { gl: { isContextLost: () => false } }; this.refill(); } }; s.loop = s.loop.bind(s); next = s.loop;
      let t = 0; for (; t < 12000 && next; t += 16) { const f = next; next = null; now += 16; f(now); if (t < 100) assert.ok(s.lost && s.labels.root.hidden, 'a loss nobody announced is noticed'); if (works && !s.lost) break; }
      assert.ok(works ? !s.lost && !s.labels.root.hidden && !gone && t < 1000 : gone === 1 && s.over && t < 6000, `${works} ${t}`); if (works) { for (let k = 0; k < 4; k++) { now += 50; s.drop(); assert.equal(s.tries, 0); s.refill(); } s.drop(); assert.equal(mend(0, s.tries), 'flat', 'a globe that keeps dying is given up'); } } finally { performance.now = clock; } }
  } finally { globalThis.document = keep.document; globalThis.requestAnimationFrame = keep.raf; }
});
test('sources: a bare number always says what it counts, in both languages; numbers with a point stand alone', () => {
  const id = T.find(t => t.id === 'yoruba').sources.id; assert.equal(placesIn(id, ['8'], 0), 'ch.\u00a08'); assert.equal(placesIn(id, ['8'], 1), 'chap.\u00a08'); assert.equal(placesIn({ p: 'book' }, ['3', '5–7', '3', '6.32'], 0), 'books\u00a03, 5–7; 6.32'); assert.equal(placesIn({}, ['1.571–594'], 0), '1.571–594');
  assert.ok(bare('8') && bare('30B, 125') && !bare('12.39–54') && !bare('Yasna 44')); assert.ok(Object.values(PARTS_OF).every(u => u.length === 4 && u.every(x => / $/.test(x))));
  const one = structuredClone(T.find(t => t.id === 'yoruba')); delete one.sources.id.p; assert.ok(check(one).some(m => /bare number/.test(m)));
});
test('globe: a point projected and picked again is the same point; the far side is hidden', () => {
  const W = 390, H = 844; for (const [lon, lat, d] of [[2, 48, 2.2], [139, 35, .4], [-157, 21, .15], [174, -41, 1.1]]) { const v = look({ lon, lat, d, pitch: pitchFor(d), bear: 0 }, W, H), p = vec(lon + 1.5, lat + 1), s = project(v, p), q = unproject(v, s[0], s[1]); assert.ok(s[2]); assert.ok(angle(p, q) < 1e-6); assert.equal(project(v, vec(lon + 180, -lat))[2], false); }
  assert.deepEqual(lonlat(vec(12.5, 41.9)).map(x => +x.toFixed(6)), [12.5, 41.9]); assert.equal(wrap(190), -170); near(angle(slerp(vec(0, 0), vec(90, 0), .5), vec(45, 0)), 0, 1e-9);
});
test('globe: every tradition and every creature fits the free part of a small phone, a large one and a desk', () => {
  for (const [W, H, wide] of [[320, 568, false], [390, 844, false], [1280, 800, true]]) { const r = openRect(W, H, 54, wide ? { wide, side: 422 } : { below: Math.min(H * .52, 470) }); for (const t of T) { const c = frame([vec(t.at[1], t.at[0]), ...[0, 90, 180, 270].map(b => vec(t.at[1] + 6 * Math.cos(b), t.at[0] + 6 * Math.sin(b)))], [t.at[1], t.at[0]], W, H, r, { min: .3 }), p = project(look(c, W, H), vec(t.at[1], t.at[0])); assert.ok(p[2] && p[0] > r.x && p[0] < r.x + r.w && p[1] > r.y - 4 && p[1] < r.y + r.h + 4, `${t.id} on ${W}×${H}: ${p}`); } }
});
test('globe: names fade before the limb and never sit on each other', () => { const v = look({ lon: 0, lat: 0, d: homeD(390, 844), pitch: 0, bear: 0 }, 390, 844); near(limbFade(v, vec(0, 0)), 1, 1e-9); assert.equal(limbFade(v, vec(88, 0)), 0); assert.ok(meet([0, 0, 10, 10], [5, 5, 20, 20], 0)); assert.ok(!meet([0, 0, 10, 10], [30, 0, 40, 10], 4)); assert.equal(typeof apart, 'function'); });
test('globe: a tradition opened from anywhere stands in the middle of the free part of the screen', () => {
  for (const [W, H, wide] of [[320, 568, false], [390, 844, false], [1280, 800, true]]) { const r = openRect(W, H, 54, wide ? { wide, side: 422 } : { below: Math.min(H * .52, 470) }); for (const t of T) { const at = [t.at[1], t.at[0]], c = centre(t.spots.map(([a, o]) => vec(o, a)), at, W, H, r, { min: .3 }), p = project(look(c, W, H), vec(...at)); assert.ok(p[2], t.id); near(p[0], r.x + r.w / 2, r.w * .12, `${t.id} ${W}: across`); near(p[1], r.y + r.h / 2, r.h * .2, `${t.id} ${W}: down`); } }
});
test('names: no two on each other, none cut by the edge, none gone at the limb; a creature never costs a tradition its name', () => {
  const W = 390, H = 844, stars = [...T.map(t => ({ key: t.id, tier: t.tier, r: t.tier === 1 ? 11 : 8, v: vec(t.at[1], t.at[0]), text: [t.n].flat()[0] })), ...C.creatures.flatMap(c => c.pins.slice(0, 1).map(p => ({ key: 'c:' + c.id, tier: 3, r: 5, v: vec(p[1], p[0]), text: [c.n].flat()[0] })))]; let named = 0, seen = 0;
  for (const d of [3.4, 2.2, 1.1, .5]) for (let lon = -180; lon < 180; lon += 20) for (const lat of [-20, 20, 45]) {
    const v = look({ lon, lat, d, pitch: pitchFor(d), bear: 0 }, W, H), dots = stars.map(s => ({ s, p: project(v, s.v) })).filter(x => x.p[2]).map(({ s, p }) => ({ key: s.key, p, r: s.r, tier: s.tier })), keep = arrange(stars.map(s => ({ ...s, size: s.tier === 1 ? 17 : s.tier === 2 ? 15.5 : 13.5, font: 'serif' })), v, 26, { x: 0, y: 54, w: W, h: 500 }, dots, (s, f) => s.length * +/(\d+\.?\d*)px/.exec(f)[1] * .5), B = [...keep.values()].map(it => ({ it, b: boxOf(it, project(v, it.v)) })); named += B.length; seen++;
    for (const [i, { it, b }] of B.entries()) { assert.ok(b[0] >= 0 && b[2] <= W, `${it.key} is cut`); assert.ok(limbFade(v, it.v) > .28, `${it.key} at the limb`); for (const o of B.slice(i + 1)) assert.ok(!meet(b, o.b, 0), `${it.key} on ${o.it.key}`); if (it.tier === 3) for (const o of dots.filter(o => o.tier < 3)) assert.ok(!(b[0] < o.p[0] && b[2] > o.p[0] && b[1] < o.p[1] && b[3] > o.p[1]), `${it.key} covers the star of ${o.key}`); }
  } assert.ok(named / seen > 4, 'and there are names at all');
  const v = look({ lon: 0, lat: 0, d: 1, pitch: 0, bear: 0 }, W, H), two = [{ key: 'deep', tier: 1, r: 9, v: vec(0, 0), text: 'Deep tradition', size: 17, font: 'serif' }, ...[0, 1, 2, 3, 4, 5].map(i => ({ key: 'near' + i, tier: 2, r: 9, v: vec(Math.cos(i) * 1.5, Math.sin(i) * 1.5), text: 'A neighbour', size: 17, font: 'serif' }))]; assert.ok(arrange(two, v, 9, { x: 0, y: 0, w: W, h: H }).has('deep'), 'in a crowd the deeper tradition keeps its name');
});
test('journeys: dashes keep their length on the screen at every height', () => { for (let e = -14; e < 4; e += .13) { const want = 2 ** e, [l, mix_] = dashOf(want); assert.ok(l <= want && want < l * 2, `${want}: ${l}`); assert.ok(mix_ >= 0 && mix_ <= 1); } });
test('journeys: a stop stays long enough to be read, and never too long', () => { assert.equal(readFor(''), 4000); assert.equal(readFor('x'.repeat(5000)), 11000); assert.ok(readFor('x'.repeat(120)) > readFor('x'.repeat(60))); for (const t of T) for (const j of t.journeys) for (const s of j.stops) for (const l of s.x) assert.ok(l.length * 45 < readFor(l) + 3000, `${t.id}/${j.id}: ${l.length} letters in ${readFor(l)} ms`); });
test('camera: a flight arrives where it was sent, and a reduced-motion jump is immediate', () => { const c = new Camera(); c.resize(390, 844); c.spin.on = false; c.fly({ lon: 100, lat: 20, d: .5, ox: 0, oy: 0 }, { jump: true }); c.update(16); near(c.c.lon, 100, .01); near(c.c.d, .5, .01); c.fly({ lon: -60, lat: -10, d: 1, ox: 0, oy: 0 }); for (let i = 0; i < 600; i++) c.update(16); near(wrap(c.c.lon), -60, .2); near(c.c.d, 1, .02); });
test('land: triangles cover the sphere’s land, no border lines, rivers there', () => { const L = json('data/land.json'), m = build(L, 'land'), r = lines(L, 'rivers'); assert.ok(m && r); assert.ok(read('js/stage.js').includes("g.land('land')") && !/borders?'/.test(read('js/stage.js'))); });

test('names: the look of a name on the globe is not touched by a style meant for a page', () => { const css = read('app.css'), stage = read('js/stage.js'); for (const c of ['hot', 'low', 'said', 't1', 't3']) { if (c.length > 2) assert.match(stage, new RegExp(`\\b${c}\\b`), `${c} is still a class of names`); assert.doesNotMatch(css, new RegExp(`(^|[\\s,}])\\.${c}(?![\\w-])`, 'm'), c); } });

/* ---------- what is shipped ---------- */
const sw = read('sw.js'), core = [...sw.slice(sw.indexOf('const CORE'), sw.indexOf('];')).matchAll(/'([^']+)'/g)].map(m => m[1]).filter(f => f !== './'), all = [...core, ...IX.traditions.map(id => `data/traditions/${id}.json`)];
test('offline: the service worker keeps every file the app loads, and every file it keeps exists', () => {
  for (const f of all) assert.ok(existsSync(new URL(f, root)), f); for (const f of readdirSync(new URL('js/', root))) assert.ok(core.includes('js/' + f), `js/${f} is not kept offline`); for (const f of readdirSync(new URL('fonts/', root)).filter(f => /woff2$/.test(f))) assert.ok(core.includes('fonts/' + f), f); assert.match(sw, /const V = 'firmament-\d{4}\.\d\d\.\d\d[a-z]?'/); assert.match(IX.updated, /^\d{4}-\d\d-\d\d$/);
});
test('payload: the whole atlas, everything included, stays under 1.5 MB compressed (the limit is 3 MB)', () => { const kb = all.reduce((s, f) => { const b = readFileSync(new URL(f, root)); return s + (/\.(webp|png|woff2)$/.test(f) ? b.length : gzipSync(b, { level: 6 }).length); }, 0) / 1024; assert.ok(kb < 1536, `${kb.toFixed(0)} KB`); });
test('counts: what the app and the report say is counted from the files', () => { const n = counts(T, C.creatures); assert.ok(n[1].traditions >= 10 && n[2].traditions >= 18 && n[3].total >= 50); assert.equal(n[3].total, C.creatures.length); assert.equal(n[1].total, T.filter(t => t.tier === 1).reduce((s, t) => s + sizeOf(t).total, 0)); });
