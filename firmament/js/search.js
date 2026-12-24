/* Firmament — finding a being, a story, a creature or a tradition by any of its names, in either language or in its own script,
   with accents and typos forgiven. Pure. */
export const fold = s => String(s || '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/ß/g, 'ss').replace(/[łƚ]/g, 'l').replace(/ø/g, 'o').replace(/[đð]/g, 'd').replace(/þ/g, 'th').replace(/ı/g, 'i').replace(/ŋ/g, 'n').replace(/ɔ/g, 'o').replace(/ɛ/g, 'e').replace(/[ʻʼʾʿ’‘'ʔ]/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const ART = /^(the|la|le|les|l|el) (?=.{3})/;
/* names written in other scripts are compared as they are */
const raw = s => String(s || '').toLowerCase().normalize('NFC').trim(), other = s => /[^\u0000-\u024f\u0250-\u036f\u1e00-\u1eff\u2000-\u206f]/.test(s);
/* edits to turn a into the beginning of b (letters swapped count once); gives up above max */
export function typo(a, b, max) {
  const n = a.length, m = Math.min(b.length, n + max); let pp = null, p = Array.from({ length: m + 1 }, (_, j) => j);
  for (let i = 1; i <= n; i++) {
    const c = [i]; let lo = i;
    for (let j = 1; j <= m; j++) { let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (pp && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, pp[j - 2] + 1); c[j] = v; if (v < lo) lo = v; }
    if (lo > max) return max + 1; pp = p; p = c;
  }
  return Math.min(...p);
}
/* the letters a word holds, as bits: a word that lacks more of the typed letters than slips are allowed is not compared further */
const bits = s => { let m = 0; for (let i = 0; i < s.length; i++) { const k = s.charCodeAt(i); if (k > 47) m |= 1 << (k > 96 ? k - 97 : 26 + k % 6); } return m; }, count = n => { let c = 0; while (n) { n &= n - 1; c++; } return c; };
/* entries: { key, names: [[text, weight 0–1]], boost } → an index */
export const makeIndex = entries => entries.map(e => ({ e, names: e.names.filter(n => n[0]).map(([s, w, soft]) => { const full = fold(s), f = full.replace(ART, ''); return { f, full, raw: other(s) ? raw(s) : '', w: w ?? 1, soft, words: f.split(' '), m: bits(f), ms: f.split(' ').map(bits) }; }) }));
function score(q, n, m) {
  const f = n.f; if (!f) return 0; if (f === q || n.full === q) return 100; if (f.startsWith(q) || n.full.startsWith(q)) return 84 - Math.min(10, (f.length - q.length) * .5);
  if (n.words.some(w => w.startsWith(q))) return 66 - Math.min(8, (f.length - q.length) * .3); if (q.includes(' ')) { const w = q.split(' '); if (w.every(x => n.words.some(y => y.startsWith(x)))) return 62; }
  if (q.length >= 3 && f.includes(q)) return 48; if (q.length < 4) return 0; const max = q.length >= 8 ? 2 : 1;
  if (count(m & ~n.m) > max) return 0;
  let d = typo(q, f, max), whole = Math.abs(f.length - q.length) <= max; if (d > max) for (let i = 0; i < n.words.length; i++) { const w = n.words[i]; if (w.length < 4 || count(m & ~n.ms[i]) > max) continue; const k = typo(q, w, max); if (k < d) { d = k; whole = Math.abs(w.length - q.length) <= max; } }
  return d <= max ? 44 - 9 * d + (whole ? 8 : 0) : 0;
}
export function search(index, text, limit = 24) {
  const q = fold(text).replace(ART, ''), m = bits(q), out = [];
  if (!q || other(text)) { const r = raw(text); if (!r) return []; for (const { e, names } of index) { const hit = names.find(n => n.raw && n.raw.includes(r)); if (hit) out.push({ e, s: hit.raw === r ? 100 : 60, x: hit.raw === r ? 1 : 0 }); } }
  else for (const { e, names } of index) { let best = 0; for (const n of names) { const s = score(q, n, m) * n.w; if (s > best) best = s; } if (best > 0) out.push({ e, s: best + (e.boost || 0), x: names.some(n => !n.soft && n.f && (n.f === q || n.full === q)) ? 1 : 0 }); }
  /* a name typed in full comes first; then the best partial matches */
  return out.sort((a, b) => b.x - a.x || b.s - a.s || (a.e.key < b.e.key ? -1 : 1)).slice(0, limit).map(o => o.e);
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
