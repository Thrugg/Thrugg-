/* Grand Tour — the poster. Every hotel gets an art-deco travel poster drawn from what the atlas knows:
   the grade sets the hour and the palette (I dawn on linen … V night in onyx and gold), the place sets the scene
   (Alps: three ranges and a lake; the south: a sea at golden hour; elsewhere: a skyline), and the name seeds the
   details so no two posters match. Pure string output, no DOM: tested in node. No photo is fetched. */

/* a small seeded random: same hotel, same poster on every device */
export function hash(s) { let h = 2166136261; for (const c of String(s || '')) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* sky top, sky low, sun, far range, mid range, near range, water, gold line, windows, night? */
export const PALETTES = [
  { sky: ['#cfd6c2', '#f3ecd9'], sun: '#e7c27a', r: ['#b4c1a8', '#8ea287', '#5f7663'], water: '#c9d3c0', gold: '#a8843f', lit: '#f6e7bf', night: false },   // 0 not graded: linen
  { sky: ['#d9dfc9', '#f6eedb'], sun: '#e9bd6c', r: ['#b7c6aa', '#8aa185', '#58735f'], water: '#cdd8c3', gold: '#a8843f', lit: '#f6e7bf', night: false },   // I Maison: dawn, sage
  { sky: ['#efd3a8', '#f8ead0'], sun: '#ec9f5a', r: ['#ddb98e', '#b98f68', '#7f5f47'], water: '#e8cfa8', gold: '#9c7434', lit: '#fff1cf', night: false },   // II Grand Hôtel: sand afternoon
  { sky: ['#e9b7ab', '#f7dfca'], sun: '#f4d89c', r: ['#cf9f9f', '#9f7389', '#674b67'], water: '#e3bdb5', gold: '#b38a4a', lit: '#ffe7b0', night: false },   // III Palace: champagne and rose dusk
  { sky: ['#0b2520', '#1f4b3e'], sun: '#ecd8a0', r: ['#24493d', '#173a30', '#0c241e'], water: '#163a31', gold: '#d2b067', lit: '#f3d68c', night: true },    // IV Sanctuaire: emerald night
  { sky: ['#070707', '#211c15'], sun: '#dcb662', r: ['#2a251d', '#1b1813', '#0e0c0a'], water: '#14110d', gold: '#d9b45f', lit: '#e9c873', night: true }     // V Légende: onyx and gold
];

/* where the poster is set, from the pin alone */
export function scene(h) {
  const la = Number(h && h.lat), lo = Number(h && h.lon);
  if (!h || h.lat === null || h.lat === '' || !isFinite(la) || !isFinite(lo)) return 'city';
  if (la > 45.6 && la < 47.9 && lo > 5.6 && lo < 16.6) return 'alps';
  if (la > 61 && lo > 4 && lo < 31) return 'alps';                                                        // the fjords
  if (la < 44.6 || (la > 50 && lo < -3)) return 'sea';                                                    // the south, the Atlantic edge
  return 'city';
}

/* the monogram on the crest: the first letters of the words that matter */
const SKIP = new Set(['hotel', 'hôtel', 'the', 'le', 'la', 'les', 'de', 'du', 'des', 'and', 'et', '&', 'spa', 'resort', 'collection', 'by', 'and', 'grand', 'palace']);
export function monogram(name) {
  const w = String(name || '').split(/[\s\-–,]+/).filter(Boolean), keep = w.filter(x => !SKIP.has(x.toLowerCase()));
  const pick = (keep.length ? keep : w).slice(0, 2).map(x => x[0]).join('').toUpperCase();
  return pick || '★';
}

const f = n => Math.round(n * 10) / 10;
function ridge(r, y0, amp, n, W, sharp) {
  const pts = [[0, y0 + (r() - .5) * amp * .4]];
  for (let i = 1; i < n; i++) { const x = (i / n) * W + (r() - .5) * (W / n) * .5; const peak = i % 2 === 1; pts.push([x, y0 - (peak ? amp * (.45 + r() * .55) : amp * (sharp ? .05 : .2) * r())]); }
  pts.push([W, y0 + (r() - .5) * amp * .4]);
  return pts;
}
const poly = pts => pts.map(p => `${f(p[0])},${f(p[1])}`).join(' ');

/* the poster itself: an <svg> that fills its box (it is cropped, never stretched) */
export function poster(h, g, o = {}) {
  const W = 400, H = 260, dy = Math.max(0, Math.round(o.tall || 0)), seed = hash((h && (h.name || h.id)) || 'x'), r = rng(seed), P = PALETTES[g >= 1 && g <= 5 ? g : 0], id = 'p' + seed.toString(36) + (o.uid || '');
  const sc = o.scene || scene(h), horizon = sc === 'city' ? 196 : 176;
  const sx = 80 + r() * 240, sy = P.night ? 34 + r() * 22 : 62 + r() * 46, sr = P.night ? 15 + r() * 7 : 30 + r() * 16;
  const out = [];
  out.push(`<svg class="poster" viewBox="0 ${-dy} ${W} ${H + dy}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${(o.label || '').replace(/"/g, '&quot;')}" xmlns="http://www.w3.org/2000/svg">`);
  out.push(`<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.sky[0]}"/><stop offset="1" stop-color="${P.sky[1]}"/></linearGradient>`
    + `<radialGradient id="${id}g" cx="${f(sx / W)}" cy="${f(sy / H)}" r=".55"><stop offset="0" stop-color="${P.sun}" stop-opacity="${P.night ? .28 : .55}"/><stop offset="1" stop-color="${P.sun}" stop-opacity="0"/></radialGradient>`
    + `<linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.water}"/><stop offset="1" stop-color="${P.r[2]}"/></linearGradient>`
    + `<linearGradient id="${id}v" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${P.night ? .35 : .18}"/></linearGradient></defs>`);
  out.push(`<rect y="${-dy}" width="${W}" height="${H + dy}" fill="url(#${id}s)"/><rect y="${-dy}" width="${W}" height="${H + dy}" fill="url(#${id}g)"/>`);
  /* stars at night, deco rays by day */
  if (P.night) { for (let i = 0; i < 26 + Math.round(dy / 8); i++) out.push(`<circle cx="${f(r() * W)}" cy="${f(r() * (horizon - 70 + dy) - dy)}" r="${f(.4 + r() * .9)}" fill="${P.lit}" opacity="${f(.35 + r() * .5)}"/>`); }
  else { const rays = []; for (let i = 0; i < 18; i++) { const a = Math.PI + (i + .5) * Math.PI / 18; rays.push(`M${f(sx + Math.cos(a) * (sr + 8))},${f(sy + Math.sin(a) * (sr + 8))}L${f(sx + Math.cos(a) * (sr + 70 + (i % 2) * 40))},${f(sy + Math.sin(a) * (sr + 70 + (i % 2) * 40))}`); } out.push(`<path d="${rays.join('')}" stroke="${P.sun}" stroke-width="1.1" opacity=".55"/>`); }
  /* the sun (or the moon) with its deco bands */
  if (P.night) out.push(`<mask id="${id}m"><rect width="${W}" height="${H}" fill="#fff"/><circle cx="${f(sx + sr * .42)}" cy="${f(sy - sr * .24)}" r="${f(sr * .84)}" fill="#000"/></mask><circle cx="${f(sx)}" cy="${f(sy)}" r="${f(sr)}" fill="${P.sun}" mask="url(#${id}m)"/>`);
  else out.push(`<circle cx="${f(sx)}" cy="${f(sy)}" r="${f(sr)}" fill="${P.sun}"/>`);
  if (!P.night) for (let i = 1; i <= 3; i++) out.push(`<rect x="${f(sx - sr)}" y="${f(sy + sr * (.18 + i * .2))}" width="${f(sr * 2)}" height="${f(1.6 + i * .5)}" fill="${P.sky[1]}" opacity=".9"/>`);
  if (g === 5) out.push(`<circle cx="${f(sx)}" cy="${f(sy)}" r="${f(sr + 9)}" fill="none" stroke="${P.gold}" stroke-width=".8" opacity=".8"/><circle cx="${f(sx)}" cy="${f(sy)}" r="${f(sr + 15)}" fill="none" stroke="${P.gold}" stroke-width=".5" opacity=".5"/>`);

  if (sc === 'alps') {
    const far = ridge(r, horizon - 34, 70, 7, W, true), mid = ridge(r, horizon - 6, 62, 6, W, true), near = ridge(r, horizon + 14, 40, 5, W, false);
    out.push(`<polygon points="0,${H} ${poly(far)} ${W},${H}" fill="${P.r[0]}"/>`);
    /* snow on the far peaks: a cap cut from each summit */
    far.forEach((p, i) => { if (i && i < far.length - 1 && p[1] < horizon - 70) { const a = far[i - 1], b = far[i + 1], k = .28; out.push(`<polygon points="${f(p[0] + (a[0] - p[0]) * k)},${f(p[1] + (a[1] - p[1]) * k)} ${f(p[0])},${f(p[1])} ${f(p[0] + (b[0] - p[0]) * k)},${f(p[1] + (b[1] - p[1]) * k)} ${f(p[0] + (b[0] - p[0]) * k * .5)},${f(p[1] + (b[1] - p[1]) * k * .75)} ${f(p[0])},${f(p[1] + 7)}" fill="${P.night ? P.lit : '#fbf6ea'}" opacity="${P.night ? .5 : .92}"/>`); } });
    out.push(`<polygon points="0,${H} ${poly(mid)} ${W},${H}" fill="${P.r[1]}"/>`);
    if (g >= 4) out.push(`<polyline points="${poly(mid)}" fill="none" stroke="${P.gold}" stroke-width=".7" opacity=".55"/>`);
    /* the lake, with the sun's road on it */
    const ly = horizon + 30;
    out.push(`<rect x="0" y="${ly}" width="${W}" height="${H - ly}" fill="url(#${id}w)"/>`);
    for (let i = 0; i < 6; i++) { const w = sr * (1.4 - i * .18); out.push(`<rect x="${f(sx - w / 2)}" y="${f(ly + 5 + i * 6)}" width="${f(w)}" height="1.4" fill="${P.sun}" opacity="${f(.75 - i * .1)}"/>`); }
    out.push(`<polygon points="0,${H} 0,${f(ly - 4)} ${f(W * .18)},${f(ly + 10)} ${f(W * .3)},${H}" fill="${P.r[2]}"/><polygon points="${W},${H} ${W},${f(ly - 14)} ${f(W * .8)},${f(ly + 6)} ${f(W * .66)},${H}" fill="${P.r[2]}"/>`);
    /* the hotel on its shore: a lit facade */
    const hx = W * .78 + r() * 20, hy = ly - 6;
    out.push(`<rect x="${f(hx - 22)}" y="${f(hy - 18)}" width="44" height="20" fill="${P.r[2]}"/><polygon points="${f(hx - 25)},${f(hy - 18)} ${f(hx)},${f(hy - 28)} ${f(hx + 25)},${f(hy - 18)}" fill="${P.r[2]}"/>`);
    for (let i = 0; i < 5; i++) out.push(`<rect x="${f(hx - 18 + i * 8)}" y="${f(hy - 13)}" width="3" height="4" fill="${P.lit}" opacity="${P.night ? .95 : .7}"/>`);
  } else if (sc === 'sea') {
    out.push(`<rect x="0" y="${horizon}" width="${W}" height="${H - horizon}" fill="url(#${id}w)"/>`);
    for (let i = 0; i < 9; i++) { const w = sr * (1.9 - i * .19); out.push(`<rect x="${f(sx - w / 2)}" y="${f(horizon + 4 + i * 7)}" width="${f(Math.max(4, w))}" height="1.5" fill="${P.sun}" opacity="${f(.8 - i * .08)}"/>`); }
    /* the headland and the hotel on it */
    const cl = r() > .5, x0 = cl ? 0 : W, d = cl ? 1 : -1;
    out.push(`<polygon points="${x0},${H} ${x0},${horizon - 46} ${f(x0 + d * 70)},${horizon - 40} ${f(x0 + d * 120)},${horizon - 12} ${f(x0 + d * 150)},${horizon + 26} ${f(x0 + d * 132)},${H}" fill="${P.r[1]}"/>`);
    const hx = x0 + d * 52;
    out.push(`<rect x="${f(hx - 26)}" y="${horizon - 70}" width="52" height="26" fill="${P.r[2]}"/><rect x="${f(hx - 14)}" y="${horizon - 82}" width="28" height="12" fill="${P.r[2]}"/>`);
    for (let i = 0; i < 6; i++) out.push(`<rect x="${f(hx - 22 + i * 8)}" y="${horizon - 64}" width="3" height="5" fill="${P.lit}" opacity="${P.night ? .95 : .7}"/>`);
    /* two palms */
    for (const px of [x0 + d * 104, x0 + d * 124]) { const ty = horizon - 8 - r() * 10; out.push(`<path d="M${f(px)},${horizon + 20} Q${f(px + d * 4)},${f(ty + 20)} ${f(px + d * 2)},${f(ty)}" stroke="${P.r[2]}" stroke-width="2.2" fill="none"/>`); for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * .62; out.push(`<path d="M${f(px + d * 2)},${f(ty)} q${f(Math.cos(a) * 9)},${f(Math.sin(a) * 9 - 4)} ${f(Math.cos(a) * 16)},${f(Math.sin(a) * 16 + 4)}" stroke="${P.r[2]}" stroke-width="1.6" fill="none"/>`); } }
    /* a sail */
    const bx = W * (cl ? .72 : .28) + r() * 30; out.push(`<polygon points="${f(bx)},${horizon + 12} ${f(bx)},${horizon - 14} ${f(bx + 11)},${horizon + 10}" fill="${P.night ? P.lit : '#fbf6ea'}" opacity=".85"/><rect x="${f(bx - 6)}" y="${horizon + 12}" width="20" height="2.5" fill="${P.r[2]}"/>`);
  } else {
    /* a far range of roofs, then the skyline: domes, spires, a clock tower */
    out.push(`<polygon points="0,${H} ${poly(ridge(r, horizon - 30, 24, 9, W, false))} ${W},${H}" fill="${P.r[0]}" opacity=".8"/>`);
    let x = -6; const bl = [];
    while (x < W) {
      const w = 18 + r() * 30, top = horizon - 20 - r() * 54, k = r();
      bl.push(`<rect x="${f(x)}" y="${f(top)}" width="${f(w)}" height="${f(H - top)}"/>`);
      if (k < .18) bl.push(`<path d="M${f(x)},${f(top)} A${f(w / 2)},${f(w / 2)} 0 0 1 ${f(x + w)},${f(top)}Z"/><rect x="${f(x + w / 2 - .8)}" y="${f(top - w / 2 - 10)}" width="1.6" height="10"/>`);
      else if (k < .32) bl.push(`<polygon points="${f(x + w * .2)},${f(top)} ${f(x + w / 2)},${f(top - 30 - r() * 20)} ${f(x + w * .8)},${f(top)}"/>`);
      else if (k < .5) bl.push(`<polygon points="${f(x - 2)},${f(top)} ${f(x + w / 2)},${f(top - 10)} ${f(x + w + 2)},${f(top)}"/>`);
      x += w + r() * 3;
    }
    out.push(`<g fill="${P.r[1]}">${bl.join('')}</g>`);
    /* the hotel: the grand facade in front, centred, with its lit windows and a flag */
    const hx = W / 2 + (r() - .5) * 90, hw = 132, ht = 66, hy = H - 46 - ht;
    out.push(`<g fill="${P.r[2]}"><rect x="${f(hx - hw / 2)}" y="${f(hy)}" width="${hw}" height="${ht + 46}"/><rect x="${f(hx - hw / 2 - 6)}" y="${f(hy - 4)}" width="${hw + 12}" height="5"/><path d="M${f(hx - 22)},${f(hy - 4)} A22,22 0 0 1 ${f(hx + 22)},${f(hy - 4)}Z"/><rect x="${f(hx - .8)}" y="${f(hy - 44)}" width="1.6" height="20"/></g>`);
    out.push(`<polygon points="${f(hx + .8)},${f(hy - 44)} ${f(hx + 14)},${f(hy - 40)} ${f(hx + .8)},${f(hy - 36)}" fill="${P.gold}"/>`);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) { const on = P.night ? r() > .25 : r() > .55; out.push(`<rect x="${f(hx - hw / 2 + 9 + i * 13.5)}" y="${f(hy + 10 + row * 17)}" width="5" height="8" fill="${on ? P.lit : P.r[1]}" opacity="${on ? (P.night ? .95 : .75) : .6}"/>`); }
    out.push(`<path d="M${f(hx - 9)},${H} v-24 a9,9 0 0 1 18,0 v24Z" fill="${P.lit}" opacity="${P.night ? .9 : .55}"/>`);
    /* lamps and the promenade */
    out.push(`<rect x="0" y="${H - 16}" width="${W}" height="16" fill="${P.r[2]}"/>`);
    for (const lx of [hx - hw / 2 - 24, hx + hw / 2 + 24]) out.push(`<rect x="${f(lx - .8)}" y="${H - 44}" width="1.6" height="28" fill="${P.r[2]}"/><circle cx="${f(lx)}" cy="${H - 46}" r="3" fill="${P.lit}"/><circle cx="${f(lx)}" cy="${H - 46}" r="9" fill="${P.lit}" opacity=".18"/>`);
  }
  /* the vignette, then the deco frame: two gold rules and corner steps */
  out.push(`<rect y="${-dy}" width="${W}" height="${H + dy}" fill="url(#${id}v)"/>`);
  const m = 10, m2 = 15;
  if (o.frame !== false) out.push(`<g fill="none" stroke="${P.gold}" opacity="${P.night ? .85 : .7}"><rect x="${m}" y="${m}" width="${W - 2 * m}" height="${H - 2 * m}" stroke-width="1.1"/><rect x="${m2}" y="${m2}" width="${W - 2 * m2}" height="${H - 2 * m2}" stroke-width=".5"/>`
    + [[m2, m2, 1, 1], [W - m2, m2, -1, 1], [m2, H - m2, 1, -1], [W - m2, H - m2, -1, -1]].map(([x0, y0, a, b]) => `<path d="M${x0},${y0 + b * 14}h${a * 6}v${-b * 8}h${a * 8}v${-b * 6}" stroke-width=".8"/>`).join('') + `</g>`);
  if (o.crest !== false) {
    const cx = W - 44, cy = 44;
    out.push(`<g><circle cx="${cx}" cy="${cy}" r="19" fill="${P.night ? '#0006' : '#fff8'}" stroke="${P.gold}" stroke-width="1"/><circle cx="${cx}" cy="${cy}" r="15.5" fill="none" stroke="${P.gold}" stroke-width=".5"/><text x="${cx}" y="${cy + 5.2}" text-anchor="middle" font-family="Cormorant Garamond, Georgia, serif" font-size="15" font-weight="600" letter-spacing=".5" fill="${P.gold}">${esc(monogram(h && h.name))}</text></g>`);
  }
  out.push('</svg>');
  return out.join('');
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
