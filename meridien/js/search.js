/* Méridien — finding a place by any of its names, in either language, with typos forgiven. Pure. */
export const fold = s => String(s || '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/ß/g, 'ss').replace(/ł/g, 'l').replace(/ø/g, 'o').replace(/đ/g, 'd').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const ART = /^(the|la|le|les|l|el|die|der|das) (?=.{3})/;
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
/* entries: { key, names: [[text, weight 0–1]], boost } → an index */
export function makeIndex(entries) {
  return entries.map(e => ({ e, names: e.names.filter(n => n[0]).map(([s, w, cap]) => { const f = fold(s).replace(ART, ''); return { f, full: fold(s), w: w ?? 1, cap, words: f.split(' ') }; }) }));
}
function score(q, n) {
  const f = n.f; if (f === q || n.full === q) return 100; if (f.startsWith(q) || n.full.startsWith(q)) return 84 - Math.min(10, (f.length - q.length) * .5);
  if (n.words.some(w => w.startsWith(q))) return 66 - Math.min(8, (f.length - q.length) * .3); if (q.includes(' ')) { const w = q.split(' '); if (w.every(x => n.words.some(y => y.startsWith(x)))) return 62; }
  if (q.length >= 3 && f.includes(q)) return 48; if (q.length < 4) return 0; const max = q.length >= 8 ? 2 : 1;
  let d = typo(q, f, max), whole = Math.abs(f.length - q.length) <= max; if (d > max) for (const w of n.words) if (w.length >= 4) { const k = typo(q, w, max); if (k < d) { d = k; whole = Math.abs(w.length - q.length) <= max; } }
  return d <= max ? 44 - 9 * d + (whole ? 8 : 0) : 0;
}
export function search(index, text, limit = 8) {
  const q = fold(text).replace(ART, ''); if (!q) return []; const out = [];
  for (const { e, names } of index) { let best = 0, by = null; for (const n of names) { const s = score(q, n) * n.w; if (s > best) { best = s; by = n; } } if (best > 0) out.push({ key: e.key, e, s: best + (e.boost || 0), by: by.full, x: names.some(n => !n.cap && (n.f === q || n.full === q)) ? e.r ? 2 : 1 : 0 }); }
  /* a name or a code typed in full comes first, countries before subdivisions; then the best partial matches */
  return out.sort((a, b) => b.x - a.x || b.s - a.s || (a.key < b.key ? -1 : 1)).slice(0, limit);
}
/* what can be searched: countries (both languages, other names, codes), their capitals, and subdivisions with their codes */
export function entries(rows, subs = []) {
  const o = [], size = r => r.pop ? Math.log10(Math.max(1, r.pop[0])) : 0;
  for (const r of rows) o.push({ key: 'c:' + r.id, r, names: [[r.n.en], [r.n.fr], ...(r.alt || []).map(a => [a, .97]), [r.a2, .9], [/^[A-Z]{3}$/.test(r.id) ? r.id : '', .9], ...(r.cap || []).flatMap(c => [[c.en, .86, true], [c.fr, .86, true]])], boost: size(r) * .55 + (r.k === 'c' ? 3 : r.k === 'x' ? -6 : 0) });
  for (const s of subs) for (const [lv, us] of Object.entries(s.units)) for (const u of us) o.push({ key: `u:${s.id}:${lv}:${u.c}`, u, sub: s, lv, names: [[u.n.en, .95], [u.n.fr, .95], [u.loc, .93], ...((lv === s.levels.at(-1).id) ? [[u.c, 1.02]] : []), ...(u.cap || []).flatMap(c => [[c.en || c.fr, .8, true]])], boost: size(u) * .4 });
  return o;
}
