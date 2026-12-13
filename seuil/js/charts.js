/* Seuil — the two drawings: the crossing curves with the doorway at the threshold, and the comparison lines.
   Plain SVG strings, sized in real pixels so the lettering stays readable on a phone. */
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nice = (max) => { const p = Math.pow(10, Math.floor(Math.log10(max || 1))); const n = max / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; };

/* rows: engine rows (year 0…); o: { w, span, be, lo, hi, stay, horizon, short(v) → label, L: { buy, rent, stay, year, range } } */
export function crossing(rows, o) {
  const W = Math.max(280, o.w), H = Math.round(Math.min(300, Math.max(220, W * 0.56)));
  const m = { l: 6, r: 52, t: 30, b: 26 }, iw = W - m.l - m.r, ih = H - m.t - m.b;
  const pts = rows.slice(0, o.span + 1);
  const lo = Math.min(0, ...pts.map(r => Math.min(r.own, r.rent))), hi = Math.max(...pts.map(r => Math.max(r.own, r.rent)));
  const top = nice(hi), bot = lo < 0 ? -nice(-lo) : 0;
  const x = y => m.l + iw * y / o.span, y = v => m.t + ih * (1 - (v - bot) / (top - bot));
  const path = k => pts.map((r, i) => (i ? 'L' : 'M') + x(r.y).toFixed(1) + ' ' + y(r[k]).toFixed(1)).join('');
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(o.L.aria)}">`;
  /* the range of the threshold, as a soft band */
  if (o.lo <= o.span && o.hi > o.lo) { const a = x(Math.max(0, o.lo)), b = x(Math.min(o.span, o.hi)); s += `<rect class="band" x="${a.toFixed(1)}" y="${m.t}" width="${Math.max(2, b - a).toFixed(1)}" height="${ih}"/>`; }
  /* light grid: zero line and the top */
  for (const v of [bot, (top + bot) / 2, top]) s += `<line class="grid${v === 0 ? ' zero' : ''}" x1="${m.l}" x2="${m.l + iw}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text class="tick" x="${m.l + 2}" y="${(y(v) - 4).toFixed(1)}">${esc(o.short(v))}</text>`;
  /* years */
  const step = o.span <= 14 ? 2 : o.span <= 24 ? 4 : 5;
  /* the last tick carries the unit, anchored at its end so the two never collide */
  const lastT = Math.floor(o.span / step) * step;
  const lastW = (String(lastT).length + 1 + String(o.L.year).length) * 6.4;
  for (let i = 0; i <= o.span; i += step) if (i === lastT || i === 0 || x(i) < x(lastT) + 6 - lastW - 12) s += i === lastT && i > 0 ? `<text class="tick" text-anchor="end" x="${(x(i) + 6).toFixed(1)}" y="${H - 8}">${i} ${esc(o.L.year)}</text>` : `<text class="tick" text-anchor="${i === 0 ? 'start' : 'middle'}" x="${x(i).toFixed(1)}" y="${H - 8}">${i}</text>`;
  /* the stay */
  if (o.stay <= o.span) s += `<line class="stay" x1="${x(o.stay).toFixed(1)}" x2="${x(o.stay).toFixed(1)}" y1="${m.t}" y2="${m.t + ih}"/><text class="tick stayT" text-anchor="middle" x="${Math.min(W - 40, Math.max(34, x(o.stay))).toFixed(1)}" y="${m.t - 16}">${esc(o.L.stay)}</text>`;
  /* the gap between the two paths, tinted by whichever side is ahead, split exactly where they cross */
  const segs = []; let curS = null;
  for (let i = 0; i < pts.length; i++) {
    const r = pts[i], sgn = r.own >= r.rent ? 1 : -1;
    if (curS && sgn !== curS.sgn) {
      const p0 = pts[i - 1], d0 = p0.own - p0.rent, d1 = r.own - r.rent, f = d0 / (d0 - d1), xy = p0.y + f, v = p0.own + (r.own - p0.own) * f;
      curS.pts.push([xy, v, v]); segs.push(curS); curS = { sgn, pts: [[xy, v, v]] };
    }
    if (!curS) curS = { sgn, pts: [] };
    curS.pts.push([r.y, r.own, r.rent]);
  }
  if (curS) segs.push(curS);
  for (const g of segs) if (g.pts.length > 1) s += `<path class="gap ${g.sgn > 0 ? 'buy' : 'rent'}" d="${g.pts.map((q, i) => (i ? 'L' : 'M') + x(q[0]).toFixed(1) + ' ' + y(q[1]).toFixed(1)).join('')}${g.pts.slice().reverse().map(q => 'L' + x(q[0]).toFixed(1) + ' ' + y(q[2]).toFixed(1)).join('')}Z"/>`;
  s += `<path class="ln rent" pathLength="1" d="${path('rent')}"/><path class="ln buy" pathLength="1" d="${path('own')}"/>`;
  /* the doorway where the curves cross */
  if (o.be !== null && o.be <= o.span) {
    const cx = x(o.be), cy = y(pts[o.be].own), dw = 13, dh = 30, base = Math.min(m.t + ih, cy + 12);
    s += `<path class="door" d="M${(cx - dw / 2).toFixed(1)} ${base.toFixed(1)}V${(base - dh + dw / 2).toFixed(1)}a${dw / 2} ${dw / 2} 0 0 1 ${dw} 0V${base.toFixed(1)}"/><line class="sill" x1="${(cx - dw).toFixed(1)}" x2="${(cx + dw).toFixed(1)}" y1="${base.toFixed(1)}" y2="${base.toFixed(1)}"/>`;
  }
  /* names at the end of each line: the upper one above its line, the lower one below */
  const last = pts[pts.length - 1], yb = y(last.own), yr = y(last.rent), buyUp = yb <= yr;
  s += `<text class="lab buy" x="${m.l + iw + 6}" y="${(yb + (buyUp ? -8 : 18)).toFixed(1)}">${esc(o.L.buy)}</text><text class="lab rent" x="${m.l + iw + 6}" y="${(yr + (buyUp ? 18 : -8)).toFixed(1)}">${esc(o.L.rent)}</text>`;
  /* the reading line the finger moves; the screen fills it in */
  s += `<g class="scrub" hidden><line x1="0" x2="0" y1="${m.t}" y2="${m.t + ih}"/><circle class="rent" r="5"/><circle class="buy" r="5"/></g><rect class="hit" x="${m.l}" y="0" width="${iw}" height="${H}" fill="transparent"/>`;
  return s.replace('<svg class="chart"', `<svg class="chart" data-g="${[m.l, iw, o.span, top, bot, m.t, ih].join(',')}"`) + '</svg>';
}

/* SE-2 drawn: where the threshold fell in each simulated future. One column per year, a last column for "later or
   never"; years inside the stay are in the buying colour. bes: sorted threshold years (HORIZON + 1 = never). */
export function fan(bes, o) {
  const W = Math.max(280, o.w), H = 150, m = { l: 6, r: 6, t: 18, b: 24 }, iw = W - m.l - m.r, ih = H - m.t - m.b;
  const span = Math.max(o.stay + 3, Math.min(40, (bes[Math.floor(bes.length * 0.85)] || 10) + 2));
  const bins = new Array(span + 1).fill(0);   // 1…span, then index span = later or never
  for (const b of bes) bins[b > span ? span : Math.max(0, b - 1)] += 1;
  const cols = span + 1, cw = iw / (cols + 0.6), max = Math.max(1, ...bins);
  let s = `<svg class="chart fan" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(o.L.aria)}">`;
  s += `<line class="grid zero" x1="${m.l}" x2="${m.l + iw}" y1="${m.t + ih}" y2="${m.t + ih}"/>`;
  bins.forEach((n, i) => {
    if (!n) return;
    const later = i === span, h = Math.max(2, ih * n / max), x = m.l + (later ? i + 0.6 : i) * cw;
    s += `<rect class="${later ? 'never' : i + 1 <= o.stay ? 'in' : 'out'}" x="${(x + 1).toFixed(1)}" y="${(m.t + ih - h).toFixed(1)}" width="${Math.max(1.5, cw - 2).toFixed(1)}" height="${h.toFixed(1)}" rx="1.5"><title>${esc(later ? o.L.later : o.L.year + ' ' + (i + 1))}: ${n}</title></rect>`;
  });
  const sx = m.l + o.stay * cw;
  s += `<line class="stay" x1="${sx.toFixed(1)}" x2="${sx.toFixed(1)}" y1="${m.t - 4}" y2="${m.t + ih}"/><text class="tick stayT" text-anchor="${sx > W - 70 ? 'end' : 'start'}" x="${(sx + (sx > W - 70 ? -4 : 4)).toFixed(1)}" y="${m.t + 4}">${esc(o.L.stay)}</text>`;
  const step = span <= 14 ? 2 : span <= 28 ? 5 : 10;
  for (let i = step; i <= span - 3; i += step) s += `<text class="tick" text-anchor="middle" x="${(m.l + (i - 0.5) * cw).toFixed(1)}" y="${H - 7}">${i}</text>`;
  s += `<text class="tick" text-anchor="end" x="${m.l + iw}" y="${H - 7}">${esc(o.L.later)}</text>`;
  return s + '</svg>';
}

/* series: [{ name, vals: [% of price by year], cls }] — advantage of buying as a share of the price */
export function compareLines(series, o) {
  const W = Math.max(280, o.w), H = Math.round(Math.min(280, Math.max(210, W * 0.52)));
  const m = { l: 6, r: 86, t: 14, b: 26 }, iw = W - m.l - m.r, ih = H - m.t - m.b;
  const all = series.flatMap(s => s.vals.slice(0, o.span + 1));
  const top = nice(Math.max(5, ...all)), bot = -nice(Math.max(5, -Math.min(...all)));
  const x = y => m.l + iw * y / o.span, y = v => m.t + ih * (1 - (v - bot) / (top - bot));
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(o.aria)}">`;
  s += `<rect class="under" x="${m.l}" y="${y(0).toFixed(1)}" width="${iw}" height="${(m.t + ih - y(0)).toFixed(1)}"/>`;
  for (const v of [bot, 0, top]) s += `<line class="grid${v === 0 ? ' zero' : ''}" x1="${m.l}" x2="${m.l + iw}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text class="tick" x="${m.l + 2}" y="${(y(v) - 4).toFixed(1)}">${v > 0 ? '+' : ''}${v} %</text>`;
  const step = o.span <= 14 ? 2 : 5;
  for (let i = step; i <= o.span; i += step) s += `<text class="tick" text-anchor="middle" x="${x(i).toFixed(1)}" y="${H - 8}">${i}</text>`;
  /* end labels, pushed apart so they never sit on each other */
  const ends = series.map((se, i) => ({ i, y: y(se.vals[Math.min(o.span, se.vals.length - 1)]) })).sort((a, b) => a.y - b.y);
  for (let k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 14) ends[k].y = ends[k - 1].y + 14;
  series.forEach((se, i) => {
    s += `<path class="ln c${i}" d="${se.vals.slice(0, o.span + 1).map((v, k) => (k ? 'L' : 'M') + x(k).toFixed(1) + ' ' + y(v).toFixed(1)).join('')}"/>`;
    const e = ends.find(q => q.i === i);
    s += `<text class="lab c${i}" x="${m.l + iw + 6}" y="${(e.y + 4).toFixed(1)}">${esc(se.name.length > 11 ? se.name.slice(0, 10) + '…' : se.name)}</text>`;
  });
  return s + '</svg>';
}

/* The doorway: the answer drawn as an arch. The track runs up the left post, over the arch and down the right post,
   0 to `span` years. It is terracotta while renting is ahead and emerald once buying is; a brass mark is the planned
   stay, a white one the threshold. o: { w, span, be, until, stay, mini, L: { you, end } } */
export function arch(o) {
  const s = o.w / 280, f = v => (v * s).toFixed(1);
  const x0 = 38, x1 = 242, xc = 140, r = 102, yc = 132, yb = 238, V = yb - yc, A = Math.PI * r, T = 2 * V + A;
  const pt = q => {
    const d = Math.max(0, Math.min(1, q)) * T;
    if (d <= V) return [x0, yb - d, 1, 0];
    if (d <= V + A) { const th = (d - V) / r; return [xc - r * Math.cos(th), yc - r * Math.sin(th), Math.cos(th), Math.sin(th)]; }
    return [x1, yc + (d - V - A), -1, 0];
  };
  const path = `M${f(x0)} ${f(yb)}V${f(yc)}A${f(r)} ${f(r)} 0 0 1 ${f(x1)} ${f(yc)}V${f(yb)}`;
  const H = Math.round((o.mini ? 252 : 268) * s), sw = o.mini ? 22 : 15;
  const seg = (a, b, cls) => b > a ? `<path class="seg ${cls}" pathLength="1000" d="${path}" stroke-width="${f(sw)}" stroke-dasharray="${((b - a) * 1000).toFixed(1)} 2000" stroke-dashoffset="${(-a * 1000).toFixed(1)}"/>` : '';
  const fb = o.be === null ? 1 : Math.min(1, o.be / o.span), fu = o.until ? Math.min(1, o.until / o.span) : 1;
  let g = `<svg class="arch${o.mini ? ' mini' : ''}" viewBox="0 0 ${o.w} ${H}" width="${o.w}" height="${H}" aria-hidden="true">`;
  g += `<path class="trk" d="${path}" stroke-width="${f(sw)}"/>`;
  /* a tick every five years, on the inside of the track */
  if (!o.mini) for (let y = 5; y < o.span; y += 5) { const [x, yy, nx, ny] = pt(y / o.span); g += `<line class="tk" x1="${f(x + nx * 14)}" y1="${f(yy + ny * 14)}" x2="${f(x + nx * 19)}" y2="${f(yy + ny * 19)}"/>`; }
  g += seg(0, fb, 'rent') + seg(fb, fu, 'buy') + seg(fu, 1, 'rent');
  g += `<line class="sill" x1="${f(x0 - 26)}" x2="${f(x1 + 26)}" y1="${f(yb + 12)}" y2="${f(yb + 12)}" stroke-width="${f(o.mini ? 6 : 4)}"/>`;
  if (o.be !== null && o.be <= o.span) { const [x, y] = pt(fb); g += `<circle class="door" cx="${f(x)}" cy="${f(y)}" r="${f(o.mini ? 9 : 6.5)}"/>`; }
  const [sx, sy] = pt(Math.min(1, o.stay / o.span));
  g += `<circle class="you" cx="${f(sx)}" cy="${f(sy)}" r="${f(o.mini ? 13 : 9.5)}"/>`;
  if (!o.mini) {
    if (o.L.end) g += `<text class="foot" x="${f(x0)}" y="${f(yb + 30)}" text-anchor="middle">0</text><text class="foot" x="${f(x1)}" y="${f(yb + 30)}" text-anchor="middle">${esc(o.L.end)}</text>`;
  }
  return g + '</svg>';
}
