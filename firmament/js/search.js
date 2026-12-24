/* Firmament — finding a being, a story, a creature or a tradition by any of its names, in either language or in its own script,
   with accents and typos forgiven. Pure. */
export const fold = s => String(s || '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/ß/g, 'ss').replace(/[łƚ]/g, 'l').replace(/ø/g, 'o').replace(/[đð]/g, 'd').replace(/þ/g, 'th').replace(/ı/g, 'i').replace(/ŋ/g, 'n').replace(/ɔ/g, 'o').replace(/ɛ/g, 'e').replace(/[ʻʼʾʿ’‘'ʔ]/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const ART = /^(the|la|le|les|l|el) (?=.{3})/;
/* names written in other scripts are compared as they are */
const raw = s => String(s || '').toLowerCase().normalize('NFC').trim(), other = s => /[^\u0000-\u024f\u0250-\u036f\u1e00-\u1eff\u2000-\u206f]/.test(s);
/* slips that turn a into b, one whole word into another (two letters swapped count once); gives up above max */
export function typo(a, b, max) {
  const n = a.length, m = b.length; if (Math.abs(n - m) > max) return max + 1; let pp = null, p = Array.from({ length: m + 1 }, (_, j) => j);
  for (let i = 1; i <= n; i++) {
    const c = [i]; let lo = i;
    for (let j = 1; j <= m; j++) { let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (pp && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, pp[j - 2] + 1); c[j] = v; if (v < lo) lo = v; }
    if (lo > max) return max + 1; pp = p; p = c;
  }
  return p[m];
}
const swapped = (a, b) => a.length === b.length && [...a].sort().join('') === [...b].sort().join('');
/* entries: { key, names: [[text, weight 0–1, soft]], boost } → an index. A soft name (a role, a people, a place) helps to find
   something by what is said about it; it never counts as the thing's own name and is never guessed at */
export const makeIndex = entries => entries.map(e => ({ e, names: e.names.filter(n => n[0]).map(([s, w, soft]) => { const full = fold(s), f = full.replace(ART, ''); return { f, full, raw: other(s) ? raw(s) : '', w: w ?? 1, soft, words: f.split(' ') }; }) }));

/* how a name answers what was typed, in classes that never mix: 5 the name itself · 4 it begins so · 3 one of its words begins so ·
   2 said about it · 1 inside a word. Within a class, the closer in length the better */
function rank(q, n) {
  const f = n.f; if (!f) return 0; const close = Math.min(.9, Math.abs(f.length - q.length) * .02);
  if (n.soft) return (q.length > 3 ? n.words.some(w => w.startsWith(q)) || q.includes(' ') && (' ' + f).includes(' ' + q) : n.words.includes(q)) ? 2.95 - close : 0;
  if (f === q || n.full === q) return 5.95; if (f.startsWith(q) || n.full.startsWith(q)) return 4.95 - close;
  if (n.words.some(w => w.startsWith(q)) || q.includes(' ') && q.split(' ').every(x => n.words.some(y => y.startsWith(x)))) return 3.95 - close;
  return q.length > 4 && f.includes(q) ? 1.95 - close : 0;
}
/* a misspelt name: the whole of it or one whole word, the same first letter, one slip (two from eight letters on). Four letters are
   too few to guess from, unless two of them are only swapped */
function guess(q, n) {
  if (n.soft || !n.f || q.length < 4) return 0; const max = q.length >= 8 ? 2 : 1; let best = 9;
  for (const w of n.words.length > 1 ? [n.f, ...n.words] : n.words) { if (w[0] !== q[0] || w.length < 4) continue; const d = typo(q, w, max); if (d <= max && (q.length > 4 && w.length > 4 || swapped(q, w)) && d < best) best = d + (w === n.f ? 0 : .3); }
  return best > 8 ? 0 : 5 - best;
}
/* → the entries found, the best first. When nothing carries what was typed, the nearest spellings, and the list says so: .near */
export function search(index, text, limit = 24) {
  const q = fold(text).replace(ART, ''), r = raw(text), run = f => index.map(x => { let s = 0; for (const n of x.names) { const k = f(n); if (k) s = Math.max(s, k + n.w * .04); } return { e: x.e, s }; }).filter(o => o.s);
  const sorted = l => l.sort((a, b) => Math.floor(b.s) - Math.floor(a.s) || (b.s + (b.e.boost || 0) * .1) - (a.s + (a.e.boost || 0) * .1) || (a.e.key < b.e.key ? -1 : 1)).slice(0, limit).map(o => o.e); if (!r) return [];
  if (other(text)) return sorted(run(n => n.raw === r ? 5 : n.raw && n.raw.includes(r) ? 4 : 0)); if (!q) return [];
  const found = run(n => rank(q, n)); if (found.length) return sorted(found); return Object.assign(sorted(run(n => guess(q, n))), { near: true });
}
/* everything that can be found. themes: { sea: [en, fr] … } */
export function entries(traditions, creatures, themes = {}) {
  /* alt: other names, shown on the page; also: words that only help to find it. Each is a string, or a pair where the languages differ */
  const two = v => Array.isArray(v) ? v : [v], more = b => [...(b.alt || []).flatMap(two).map(s => [s, .97]), ...(b.also || []).flatMap(two).map(s => [s, .94, 1])], o = [];
  for (const [d, n] of Object.entries(themes)) o.push({ key: '#d=' + d, type: 'theme', d, names: two(n).map(s => [s, .99]), boost: 3 });
  for (const t of traditions) {
    o.push({ key: '#t=' + t.id, type: 'tradition', t, names: [...two(t.n).map(s => [s]), ...more(t), ...two(t.people).map(s => [s, .8, 1]), ...two(t.place).map(s => [s, .6, 1])], boost: 8 });
    for (const b of t.beings) o.push({ key: `#t=${t.id}/${b.id}`, type: 'being', t, x: b, names: [...two(b.n).map(s => [s]), ...more(b), [b.o, .97], ...two(b.r).map(s => [s, .62, 1])], boost: b.m * 1.2 + (t.tier === 1 ? .6 : 0) });
    for (const s of t.stories) o.push({ key: `#t=${t.id}/${s.id}`, type: 'story', t, x: s, names: two(s.n).map(n => [n, .92]) });
    for (const j of t.journeys) { o.push({ key: `#t=${t.id}/${j.id}`, type: 'journey', t, x: j, names: two(j.n).map(n => [n, .92]), boost: .5 }); j.stops.forEach((s, i) => o.push({ key: `#t=${t.id}/${j.id}.${i + 1}`, type: 'stop', t, x: j, stop: s, names: two(s.n).map(n => [n, .7, 1]) })); }
  }
  for (const c of creatures) o.push({ key: '#c=' + c.id, type: 'creature', x: c, names: [...two(c.n).map(s => [s]), ...more(c), [c.o, .97], ...two(c.of).map(s => [s, .62, 1]), ...two(c.r).map(s => [s, .6, 1])], boost: 2 });
  return o;
}
