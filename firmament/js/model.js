/* Firmament — the data model. Pure: no page, no network, so the app, the tests and tools/check.mjs all read the files the same
   way. A text is a pair [English, French]; a name may be one string when both languages share it. Nothing here names a
   tradition: adding one is a new file in data/traditions/ and its id in data/index.json. */

/* what a being is about → the realm that gives its star a colour */
import { checkTime } from './when.js';
export const REALMS = ['sky', 'storm', 'water', 'earth', 'life', 'mind', 'death'];
export const DOMAINS = {
  sky: 'sky', sun: 'sky', moon: 'sky', stars: 'sky', light: 'sky', king: 'sky',
  storm: 'storm', war: 'storm', fire: 'storm', wind: 'storm',
  sea: 'water', water: 'water', rain: 'water',
  earth: 'earth', harvest: 'earth', wild: 'earth', mountain: 'earth',
  love: 'life', birth: 'life', home: 'life', healing: 'life', feast: 'life', creation: 'life', wealth: 'life',
  wisdom: 'mind', craft: 'mind', fate: 'mind', justice: 'mind', trickster: 'mind', music: 'mind', road: 'mind', magic: 'mind',
  death: 'death', night: 'death', sickness: 'death'
};
export const KINDS = ['first', 'elder', 'god', 'spirit', 'hero', 'beast'];
export const PARTS = ['africa', 'europe', 'west-asia', 'south-asia', 'east-asia', 'southeast-asia', 'oceania', 'north-america', 'caribbean', 'mesoamerica', 'south-america', 'arctic'];
export const LIVES = ['living', 'historic', 'revived'];
/* who speaks in a source: the tradition itself · its community today · an outside witness of the time · the people's own words,
   but spoken or written under colonial rule · an outsider recording under colonial rule · later research */
export const VOICES = ['own', 'community', 'near', 'told', 'colonial', 'study'];
export const TIES = ['child', 'wed', 'sib', 'made', 'form', 'aide', 'kin', 'foe'];
export const PLACED = ['sure', 'trad', 'open'];

export const pair = v => Array.isArray(v) ? v : [v, v];
export const keyOf = ref => ref.split(' ')[0];
export const voices = (sources, refs) => new Set((refs || []).map(r => sources[keyOf(r)]?.k).filter(Boolean));
/* known only from the colonial period? '' no · 'told' yes, though in the people's own words · 'colonial' yes, and only through
   outsiders. Later research does not lift the flag: it rests on the same records. */
export const colonialOnly = (sources, refs) => { const v = voices(sources, refs); return v.has('own') || v.has('community') || v.has('near') ? '' : v.has('told') ? 'told' : v.has('colonial') ? 'colonial' : ''; };

/* a tradition file, ready to use: ids resolved, every tie readable from both ends */
export function prepare(t) {
  t.by = new Map(t.beings.map(b => [b.id, b])); t.links = []; const have = new Set();
  for (const b of t.beings) { b.ties = []; b.t = t; b.flag = colonialOnly(t.sources, b.s); }
  for (const b of t.beings) for (const [ty, id, label, back] of b.rel || []) {
    const type = ty.replace('?', ''), o = t.by.get(id); if (!o || !TIES.includes(type)) continue; const maybe = ty.endsWith('?') || undefined;
    const k = type === 'child' ? 'child:' + b.id + ':' + id : type + ':' + [b.id, id].sort().join(':'); if (have.has(k)) continue; have.add(k);
    t.links.push({ a: b.id, b: id, type, maybe }); b.ties.push({ to: id, type, out: true, label, maybe }); o.ties.push({ to: b.id, type, out: false, label: back, maybe });
  }
  /* children of the same parents are brothers and sisters without anyone having to write it */
  t.stories = t.stories || []; t.journeys = t.journeys || []; t.sby = new Map(t.stories.map(s => [s.id, s])); t.jby = new Map(t.journeys.map(j => [j.id, j]));
  for (const x of [...t.stories, ...t.journeys]) { x.t = t; x.flag = colonialOnly(t.sources, x.s); }
  t.flagged = t.beings.filter(b => b.flag).length + t.stories.filter(s => s.flag).length; t.flag = t.beings.length > 0 && t.flagged / (t.beings.length + t.stories.length) > .5;
  return t;
}
export const kids = (t, id) => t.links.filter(l => l.type === 'child' && l.b === id).map(l => l.a);
export const folks = (t, id) => t.links.filter(l => l.type === 'child' && l.a === id).map(l => l.b);
export function siblings(t, id) {
  const mine = t.links.filter(l => l.type === 'child' && l.a === id && !l.maybe).map(l => l.b), out = new Set();
  for (const p of mine) for (const l of t.links) if (l.type === 'child' && l.b === p && !l.maybe && l.a !== id) out.add(l.a);
  for (const l of t.links) if (l.type === 'sib') { if (l.a === id) out.add(l.b); if (l.b === id) out.add(l.a); } return [...out];
}
export function prepareCreatures(f) { f.by = new Map(f.creatures.map(c => [c.id, c])); for (const c of f.creatures) { c.f = f; c.flag = colonialOnly(f.sources, c.s); } return f; }

/* how much there is: one line per tradition, one total per tier */
export const sizeOf = t => ({ beings: t.beings.length, stories: (t.stories || []).length, journeys: (t.journeys || []).length, sources: Object.keys(t.sources).length, total: t.beings.length + (t.stories || []).length + (t.journeys || []).length });
export function counts(traditions, creatures) {
  const rows = traditions.map(t => ({ id: t.id, tier: t.tier, n: t.n, ...sizeOf(t) })), sum = tier => rows.filter(r => r.tier === tier).reduce((s, r) => ({ traditions: s.traditions + 1, beings: s.beings + r.beings, stories: s.stories + r.stories, journeys: s.journeys + r.journeys, total: s.total + r.total }), { traditions: 0, beings: 0, stories: 0, journeys: 0, total: 0 });
  return { rows, 1: sum(1), 2: sum(2), 3: { creatures: creatures.length, total: creatures.length } };
}

/* ---------- what a file must hold ---------- */
const text = v => Array.isArray(v) && v.length === 2 && v.every(s => typeof s === 'string' && s.trim());
const label = v => typeof v === 'string' && v.trim() || text(v);
const spot = p => Array.isArray(p) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180 && p[0] !== p[1];
/* a bare number after a title says nothing ("Belief 8, 1962"): the source tells what it counts (p), one of these, in English and
   French, one and several. Numbers with a point (Iliad 1.571) are the usual way to quote and stand alone */
export const PARTS_OF = { ch: ['ch. ', 'ch. ', 'chap. ', 'chap. '], book: ['book ', 'books ', 'livre ', 'livres '], line: ['line ', 'lines ', 'vers ', 'vers '], stanza: ['stanza ', 'stanzas ', 'strophe ', 'strophes '], tablet: ['tablet ', 'tablets ', 'tablette ', 'tablettes '], canto: ['canto ', 'cantos ', 'chant ', 'chants '], para: ['§ ', '§§ ', '§ ', '§§ '], spell: ['spell ', 'spells ', 'formule ', 'formules '], hymn: ['hymn ', 'hymns ', 'hymne ', 'hymnes '], ode: ['ode ', 'odes ', 'ode ', 'odes '], part: ['part ', 'parts ', 'partie ', 'parties '], branch: ['branch ', 'branches ', 'branche ', 'branches '], plate: ['plate ', 'plates ', 'planche ', 'planches '], tale: ['tale ', 'tales ', 'conte ', 'contes '], vol: ['vol. ', 'vol. ', 'vol. ', 'vol. '], year: ['year ', 'years ', 'année ', 'années '], sura: ['sura ', 'suras ', 'sourate ', 'sourates '] };
export const bare = loc => /^\d+(?!\d*\.)/.test(loc);
/* the places in one source, ready to print: "ch. 8", "books 3, 5–7; 6.32" */
export function placesIn(s, locs, fr) {
  const all = [...new Set(locs)], num = all.filter(bare).join(', '), u = PARTS_OF[s.p]; return [num && u ? u[(fr ? 2 : 0) + (/\d[A-Z]?(–|, )\d/.test(num) ? 1 : 0)].replace(' ', '\u00a0') + num : num, ...all.filter(l => !bare(l))].filter(Boolean).join('; ').replace('appendix', fr ? 'appendice' : 'appendix');
}
export function checkSources(src, say) {
  if (!src || !Object.keys(src).length) say('no sources');
  for (const [k, s] of Object.entries(src || {})) {
    if (!s.t) say(`source ${k}: no title`); if (!s.y) say(`source ${k}: no date`); if (!VOICES.includes(s.k)) say(`source ${k}: voice "${s.k}" is not one of ${VOICES.join(', ')}`);
    if (s.p && !PARTS_OF[s.p]) say(`source ${k}: unknown part "${s.p}" (p)`); if (s.u && !/^https:\/\//.test(s.u)) say(`source ${k}: link must start with https://`); if (/\s/.test(k)) say(`source ${k}: no spaces in a key`);
  }
}
const cites = (src, refs, who, say) => { if (!Array.isArray(refs) || !refs.length) return say(`${who}: no source`); for (const r of refs) { const s = src?.[keyOf(r)]; if (!s) say(`${who}: unknown source "${keyOf(r)}"`); else if (bare(r.slice(keyOf(r).length + 1)) && !s.p) say(`${who}: "${r}" is a bare number, and source "${keyOf(r)}" does not say of what (p)`); } };

/* other names and search words: a list of strings, or of [English, French] pairs */
const names = (b, say, who) => { for (const k of ['alt', 'also']) if (b[k] && (!Array.isArray(b[k]) || b[k].some(a => !label(a)))) say(`${who}${k}: a list of names, each a string or an [English, French] pair`); };
/* everything wrong with a tradition file, in words; an empty list means it can go in */
export function check(t) {
  const out = [], say = s => out.push(`${t.id || '?'}: ${s}`), ids = new Set();
  if (!/^[a-z][a-z0-9-]*$/.test(t.id || '')) say('id must be lower-case letters, digits and dashes'); if (t.tier !== 1 && t.tier !== 2) say('tier must be 1 or 2');
  for (const k of ['n', 'place']) if (!label(t[k])) say(`${k}: missing, or not in both languages`);
  for (const k of ['people', 'region', 'when', 'intro', 'evidence', 'gap']) if (!text(t[k])) say(`${k}: missing, or not in both languages`);
  names(t, say, ''); if (!PARTS.includes(t.part)) say(`part "${t.part}" is not one of ${PARTS.join(', ')}`); if (!LIVES.includes(t.life)) say(`life "${t.life}" is not one of ${LIVES.join(', ')}`);
  if (t.life === 'living' && !text(t.today)) say('a living tradition says who lives it today ("today")'); if (t.care && !text(t.care)) say('care: not in both languages');
  if (!spot(t.at)) say('at: not a [latitude, longitude]'); if (!Array.isArray(t.spots) || !t.spots.length || t.spots.some(s => !spot(s) || !(s[2] > 0))) say('spots: a list of [latitude, longitude, radius in km]');
  checkSources(t.sources, say); const used = new Set(); const cite = (refs, who) => { cites(t.sources, refs, who, say); (refs || []).forEach(r => used.add(keyOf(r))); };
  for (const b of t.beings || []) {
    const who = `being ${b.id}`; if (!/^[a-z][a-z0-9-]*$/.test(b.id || '')) say(`${who}: bad id`); if (ids.has(b.id)) say(`${who}: twice`); ids.add(b.id);
    names(b, say, `${who}: `); if (!label(b.n)) say(`${who}: name`); if (!text(b.r)) say(`${who}: role not in both languages`); if (!text(b.x)) say(`${who}: text not in both languages`); if (b.v && !text(b.v)) say(`${who}: variant not in both languages`);
    if (b.sym) { if (!text(b.sym)) say(`${who}: sign (sym) not in both languages`); else for (const l of [0, 1]) if (b.sym[l].length > 60) say(`${who}: sign (sym) longer than 60 characters`); }
    if (!KINDS.includes(b.k)) say(`${who}: kind "${b.k}"`); if (!b.d?.length || b.d.some(d => !DOMAINS[d])) say(`${who}: domains ${b.d}`); if (![1, 2, 3].includes(b.m)) say(`${who}: size m is 1, 2 or 3`); cite(b.s, who);
  }
  for (const b of t.beings || []) for (const r of b.rel || []) { if (!TIES.includes(String(r[0]).replace('?', ''))) say(`being ${b.id}: tie "${r[0]}"`); if (!ids.has(r[1])) say(`being ${b.id}: tied to unknown "${r[1]}"`); if (r[1] === b.id) say(`being ${b.id}: tied to itself`); if (r.length > 2 && !(text(r[2]) && text(r[3]))) say(`being ${b.id}: the tie with ${r[1]} needs its words for both directions, each in both languages`); }
  const seen = new Set();
  for (const x of t.stories || []) { const who = `story ${x.id}`; if (seen.has(x.id) || ids.has(x.id)) say(`${who}: id already used`); seen.add(x.id); if (!label(x.n) || !text(x.x)) say(`${who}: name or text`); cite(x.s, who); for (const w of x.w || []) if (!ids.has(w)) say(`${who}: unknown being "${w}"`); }
  for (const j of t.journeys || []) {
    const who = `journey ${j.id}`; if (seen.has(j.id) || ids.has(j.id)) say(`${who}: id already used`); seen.add(j.id); if (!label(j.n) || !text(j.x)) say(`${who}: name or text`); cite(j.s, who); for (const w of j.w || []) if (!ids.has(w)) say(`${who}: unknown being "${w}"`);
    if (!(j.stops?.length >= 3)) say(`${who}: at least three stops`);
    (j.stops || []).forEach((s, i) => { const w = `${who}, stop ${i + 1}`; if (!label(s.n) || !text(s.x)) say(`${w}: name or text`); if (!PLACED.includes(s.c)) say(`${w}: c is ${PLACED.join(', ')}`); if (s.at ? !spot(s.at) : s.c !== 'open') say(`${w}: position`); if (s.s) cite(s.s, w); });
  }
  for (const s of checkTime(t)) say(s.slice(String(t.id).length + 1).replace(/^: /, ''));
  if (t.tier === 1) { if (!(t.journeys || []).length) say('tier 1 needs a journey'); if (!(t.beings || []).some(b => b.rel?.length)) say('tier 1 needs ties between its beings'); }
  for (const k of Object.keys(t.sources || {})) if (!used.has(k)) say(`source ${k} is listed but never cited`);
  return out;
}
export function checkCreatures(f, traditions = new Set()) {
  const out = [], say = s => out.push('creatures: ' + s), ids = new Set(), used = new Set(); checkSources(f.sources, say);
  for (const c of f.creatures || []) {
    const who = c.id; if (!/^[a-z][a-z0-9-]*$/.test(c.id || '') || ids.has(c.id)) say(`${who}: bad or repeated id`); ids.add(c.id);
    names(c, say, `${who}: `); if (!label(c.n)) say(`${who}: name`); for (const k of ['of', 'region', 'r', 'x', 'v']) if (!text(c[k])) say(`${who}: ${k} not in both languages`);
    if (!PARTS.includes(c.part)) say(`${who}: part`); if (!LIVES.includes(c.life)) say(`${who}: life`); if (!c.d?.length || c.d.some(d => !DOMAINS[d])) say(`${who}: domains`);
    if (!c.pins?.length || c.pins.some(p => !spot(p) || !label(p[2]))) say(`${who}: pins are [latitude, longitude, place]`); if (c.t && traditions.size && !traditions.has(c.t)) say(`${who}: unknown tradition ${c.t}`);
    cites(f.sources, c.s, who, say); (c.s || []).forEach(r => used.add(keyOf(r)));
  }
  for (const k of Object.keys(f.sources || {})) if (!used.has(k)) say(`source ${k} is listed but never cited`);
  return out;
}
export function checkGaps(g) { const out = []; for (const x of g.gaps || []) { if (!label(x.n) || !text(x.why)) out.push(`gap ${JSON.stringify(x.n)}: name or reason not in both languages`); if (!spot(x.at)) out.push(`gap ${JSON.stringify(x.n)}: position`); if (!PARTS.includes(x.part)) out.push(`gap ${JSON.stringify(x.n)}: part`); } return out; }
