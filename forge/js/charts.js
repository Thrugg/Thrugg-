/* Forge — small SVG charts (no library). */
const esc = s => String(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));

let gid = 0;
/* series: [{ pts: [{x, y}], cls, dash, dots, area }], band: { lo, hi }, goal: { y, label }, now: x (a "today" rule), end: label at the last point */
export function line({ series, band, goal, now, end, W = 340, H = 150, yFmt = v => v.toFixed(1), xFmt = () => '', pad = 0.6, label = '' }) {
  const all = series.flatMap(s => s.pts).concat(band ? [...band.lo, ...band.hi] : []);
  if (all.length < 2) return '';
  const xs = all.map(p => p.x), ys = all.map(p => p.y).concat(goal ? [goal.y] : []);
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (x1 === x0) x1 = x0 + 1; if (y1 - y0 < pad) { const m = (y0 + y1) / 2; y0 = m - pad / 2; y1 = m + pad / 2; }
  const span = y1 - y0; y0 -= span * 0.08; y1 += span * 0.08;
  const L = 36, R = end ? 44 : 8, T = 10, B = 22, id = 'lg' + (++gid);
  const sx = x => L + (x - x0) / (x1 - x0) * (W - L - R), sy = y => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
  const path = pts => pts.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join('');
  const ticks = [y0 + (y1 - y0) * 0.1, (y0 + y1) / 2, y1 - (y1 - y0) * 0.1];
  let g = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="a0"/><stop offset="1" class="a1"/></linearGradient></defs>`;
  g += ticks.map(v => `<line class="grid" x1="${L}" x2="${W - R}" y1="${sy(v).toFixed(1)}" y2="${sy(v).toFixed(1)}"/><text class="ax" x="${L - 6}" y="${(sy(v) + 3).toFixed(1)}" text-anchor="end">${esc(yFmt(v))}</text>`).join('');
  g += `<text class="ax" x="${L}" y="${H - 6}">${esc(xFmt(x0))}</text><text class="ax" x="${W - R}" y="${H - 6}" text-anchor="end">${esc(xFmt(x1))}</text>`;
  if (band) g += `<path class="band" d="${path(band.hi)}L${[...band.lo].reverse().map(p => `${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join('L')}Z"/>`;
  if (goal) g += `<line class="goal" x1="${L}" x2="${W - R}" y1="${sy(goal.y).toFixed(1)}" y2="${sy(goal.y).toFixed(1)}"/>${goal.label ? `<text class="goalt" x="${L + 4}" y="${(sy(goal.y) - 5).toFixed(1)}">${esc(goal.label)}</text>` : ''}`;
  if (now != null && now > x0 && now < x1) g += `<line class="now" x1="${sx(now).toFixed(1)}" x2="${sx(now).toFixed(1)}" y1="${T}" y2="${H - B}"/>`;
  for (const s of series) {
    if (s.area && s.pts.length > 1) g += `<path class="area" fill="url(#${id})" d="${path(s.pts)}L${sx(s.pts[s.pts.length - 1].x).toFixed(1)},${H - B}L${sx(s.pts[0].x).toFixed(1)},${H - B}Z"/>`;
    if (s.dots) g += s.pts.map(p => `<circle class="${s.cls || ''}" cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="${s.r || 2.2}"/>`).join('');
    else g += `<path class="ln ${s.cls || ''}" d="${path(s.pts)}"${s.dash ? ` stroke-dasharray="${s.dash === true ? '4 4' : s.dash}"` : ''}/>`;
  }
  if (end) { const s = series.find(x => !x.dots && x.cls !== 'proj') || series[0], p = s.pts[s.pts.length - 1]; g += `<circle class="endpt" cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="4.5"/><text class="endt" x="${(sx(p.x) + 8).toFixed(1)}" y="${(sy(p.y) + 4).toFixed(1)}">${esc(end)}</text>`; }
  return g + '</svg>';
}

/* A progress ring; frac may pass 1 (the ring then shows a second, hotter lap). */
export function ring(frac, { size = 150, stroke = 12, cls = '' } = {}) {
  const r = 60 - stroke / 2 - 1, c = 2 * Math.PI * r, f = Math.max(0, frac || 0), id = 'rg' + (++gid);
  const off = c * (1 - Math.min(1, f)), over = f > 1 ? c * (1 - Math.min(1, f - 1)) : null;
  return `<svg class="ringsvg ${cls}" viewBox="0 0 120 120" style="width:${size}px;height:${size}px" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="1" x2="1" y2="0"><stop offset="0" class="r0"/><stop offset=".6" class="r1"/><stop offset="1" class="r2"/></linearGradient></defs><circle class="track" cx="60" cy="60" r="${r.toFixed(1)}" stroke-width="${stroke}"/><circle class="val" cx="60" cy="60" r="${r.toFixed(1)}" stroke="url(#${id})" stroke-width="${stroke}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" style="--c:${c.toFixed(1)}"/>${over != null ? `<circle class="over" cx="60" cy="60" r="${r.toFixed(1)}" stroke-width="${stroke}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${over.toFixed(1)}"/>` : ''}</svg>`;
}

/* Small bars, newest on the right: vals [{ v, cls, label, title, tag, gap }] scaled to max; ref draws a dashed level, refs a level that
   changes along the way (one value per bar, null = none). With a fixed `max`, a taller bar is cut at the top and carries its `tag`.
   gap: nothing recorded, drawn as a dot on the base line so that it never reads as zero. */
export function bars(vals, { W = 340, H = 90, ref, refs, max, label = '' } = {}) {
  if (!vals.length) return '';
  const mx = max || Math.max(...vals.map(v => v.v || 0), ref || 0, ...(refs || []).map(x => x || 0)) * 1.08 || 1, n = vals.length, gap = 3, bw = (W - gap * (n - 1)) / n, base = H - 14, top = vals.some(v => v.tag) ? 12 : 4;
  const y = v => base - Math.min(1, v / mx) * (base - top), x = i => i * (bw + gap);
  let g = `<svg class="bars" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">`;
  vals.forEach((v, i) => {
    const h = Math.max(v.v ? 2 : 0, base - y(v.v || 0));
    if (v.gap) g += `<circle class="gap" cx="${(x(i) + bw / 2).toFixed(1)}" cy="${base - 2}" r="1.4">${v.title ? `<title>${esc(v.title)}</title>` : ''}</circle>`;
    else g += `<rect class="${v.cls || ''}" x="${x(i).toFixed(1)}" y="${(base - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(3, bw / 3).toFixed(1)}">${v.title ? `<title>${esc(v.title)}</title>` : ''}</rect>`;
    if (v.tag) g += `<text class="tag" x="${Math.min(W - 9, Math.max(9, x(i) + bw / 2)).toFixed(1)}" y="9" text-anchor="middle">${esc(v.tag)}</text>`;
    if (v.label) g += `<text class="ax" x="${(x(i) + bw / 2).toFixed(1)}" y="${H - 2}" text-anchor="${i === 0 && bw < 20 ? 'start' : i === n - 1 && bw < 20 ? 'end' : 'middle'}"${bw < 20 && (i === 0 || i === n - 1) ? ` dx="${i ? (bw / 2).toFixed(1) : (-bw / 2).toFixed(1)}"` : ''}>${esc(v.label)}</text>`;
  });
  if (ref) g += `<line class="ref" x1="0" x2="${W}" y1="${y(ref).toFixed(1)}" y2="${y(ref).toFixed(1)}"/>`;
  if (refs) { let d = '', on = false; refs.forEach((r, i) => { if (r == null) { on = false; return; } d += `${on ? 'L' : 'M'}${Math.max(0, x(i) - gap / 2).toFixed(1)},${y(r).toFixed(1)}L${Math.min(W, x(i) + bw + gap / 2).toFixed(1)},${y(r).toFixed(1)}`; on = true; }); if (d) g += `<path class="ref" fill="none" d="${d}"/>`; }
  return g + '</svg>';
}

/* vals: [{ label, v (0-100), v2 (optional second shape, e.g. a rival) }] */
export function radar(vals, W = 300, label = '') {
  const n = vals.length; if (n < 3) return '';
  const c = W / 2, r = W / 2 - 54, ang = i => -Math.PI / 2 + i * 2 * Math.PI / n;
  const pt = (i, f) => [c + Math.cos(ang(i)) * r * f, c + Math.sin(ang(i)) * r * f];
  let g = `<svg class="radar" viewBox="-34 -4 ${W + 68} ${W + 8}" role="img" aria-label="${esc(label)}">`;
  for (const f of [0.25, 0.5, 0.75, 1]) g += `<polygon class="${f === 0.5 ? 'ring mid' : 'ring'}" points="${vals.map((_, i) => pt(i, f).join(',')).join(' ')}"/>`;
  vals.forEach((_, i) => { const [x, y] = pt(i, 1); g += `<line class="spoke" x1="${c}" y1="${c}" x2="${x}" y2="${y}"/>`; });
  if (vals.some(v => v.v2 != null)) g += `<polygon class="shape2" points="${vals.map((v, i) => pt(i, Math.max(0.02, (v.v2 || 0) / 100)).join(',')).join(' ')}"/>`;
  g += `<polygon class="shape" points="${vals.map((v, i) => pt(i, Math.max(0.02, (v.v || 0) / 100)).join(',')).join(' ')}"/>`;
  vals.forEach((v, i) => { const [x, y] = pt(i, Math.max(0.02, (v.v || 0) / 100)); g += `<circle class="dot" cx="${x}" cy="${y}" r="3.5"/>`; const [lx, ly] = pt(i, 1.3); g += `<text class="rl" x="${lx}" y="${ly - 6}" text-anchor="middle" dominant-baseline="middle">${esc(v.label)}</text><text class="rv${v.v == null && v.alt != null ? ' alt' : ''}" x="${lx}" y="${ly + 13}" text-anchor="middle">${v.v == null ? (v.alt == null ? '–' : Math.floor(v.alt + 1e-9)) : Math.floor(v.v + 1e-9)}</text>`; });
  return g + '</svg>';
}

/* Horizontal percentile scale with a marker; zones: [{ to (0-1), cls }] */
export function pctBar(p, { zones = [], label = '' } = {}) {
  let from = 0, z = '';
  for (const s of zones) { z += `<span class="z ${s.cls}" style="left:${from * 100}%;width:${(s.to - from) * 100}%"></span>`; from = s.to; }
  return `<div class="pbar" aria-hidden="true">${z}<span class="mk" style="left:${Math.max(0, Math.min(1, p)) * 100}%"><b>${esc(label)}</b></span></div>`;
}

/* Stacked horizontal bar: parts [{ v, cls, label }] */
export function stack(parts) {
  const tot = parts.reduce((s, p) => s + Math.max(0, p.v), 0) || 1;
  return `<div class="stack" aria-hidden="true">${parts.map(p => `<span class="${p.cls}" style="width:${Math.max(0, p.v) / tot * 100}%" title="${esc(p.label)}"></span>`).join('')}</div>`; // the same figures follow as a list, so the bar itself is decorative
}
