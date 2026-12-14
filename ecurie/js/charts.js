/* Écurie — small SVG charts. Colours come from CSS classes, so light and dark both work. */
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const tone = s => s == null ? 'none' : s >= 75 ? 'good' : s >= 55 ? 'ok' : s >= 35 ? 'warn' : 'bad';
const k = v => Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(1).replace('.0', '') + ' M' : Math.round(v / 1000) + 'k';

/* a score ring, 0–100 */
export function ring(score, size = 76, label = '') {
  const r = 30, c = 2 * Math.PI * r, v = score == null ? 0 : Math.max(0, Math.min(100, score));
  return `<div class="ring t-${tone(score)}" style="width:${size}px;height:${size}px" role="img" aria-label="${esc(label)} ${score == null ? 'not scored' : score + ' out of 100'}">
<svg viewBox="0 0 76 76" width="${size}" height="${size}"><circle cx="38" cy="38" r="${r}" class="rg-bg"/><circle cx="38" cy="38" r="${r}" class="rg-fg" stroke-dasharray="${(c * v / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 38 38)"/></svg>
<b>${score == null ? '–' : score}</b></div>`;
}

/* the value curve: past at the car's own pace, future at your mileage; today, the end of your ownership, the buying
   sweet spot and the mileage steps */
export function valueChart(cv, year, opt = {}) {
  const W = 400, H = 220, L = 40, R = 8, T = 14, B = 28, pts = cv.pts;
  const maxA = pts[pts.length - 1].a, maxV = Math.max(...pts.map(p => p.v)) * 1.06;
  const x = a => L + (W - L - R) * a / maxA, y = v => T + (H - T - B) * (1 - v / maxV);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.a).toFixed(1)} ${y(p.v).toFixed(1)}`).join('');
  const area = `${line}L${x(maxA).toFixed(1)} ${y(0)}L${x(0)} ${y(0)}Z`;
  const step = maxV > 400000 ? 100000 : maxV > 150000 ? 50000 : maxV > 60000 ? 20000 : 10000;
  let g = ''; for (let v = step; v < maxV; v += step) g += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text x="${L - 6}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">€${k(v)}</text>`;
  let xa = ''; const every = maxA > 14 ? 3 : maxA > 8 ? 2 : 1;
  for (let a = 0; a <= maxA + 1e-9; a += every) xa += `<text x="${x(a).toFixed(1)}" y="${H - 9}" text-anchor="middle">${year + Math.round(a)}</text>`;
  const sweet = cv.sweet ? `<rect class="sweet" x="${x(cv.sweet.from).toFixed(1)}" y="${T}" width="${(x(Math.min(cv.sweet.to, maxA)) - x(cv.sweet.from)).toFixed(1)}" height="${H - T - B}"/><text class="sweet-l" x="${(x(cv.sweet.from) + 4).toFixed(1)}" y="${T + 12}">Buying sweet spot</text>` : '';
  const now = cv.age0, end = cv.age0 + cv.hold, yNow = y(cv.vNow), yEnd = y(cv.vEnd);
  const own = `<rect class="own" x="${x(now).toFixed(1)}" y="${T}" width="${(x(Math.min(end, maxA)) - x(now)).toFixed(1)}" height="${H - T - B}"/>`;
  const steps = (cv.steps || []).map(s => { const a = now + s.years; return `<line class="kmstep" x1="${x(a).toFixed(1)}" x2="${x(a).toFixed(1)}" y1="${T}" y2="${H - B}"/><text class="kmstep-l" x="${(x(a) - 4).toFixed(1)}" y="${H - B - 6}" text-anchor="end">${s.km / 1000}k km</text>`; }).join('');
  const marks = `<line class="today" x1="${x(now).toFixed(1)}" x2="${x(now).toFixed(1)}" y1="${T}" y2="${H - B}"/><circle class="dot" cx="${x(now).toFixed(1)}" cy="${yNow.toFixed(1)}" r="5.5"/>
<text class="lbl" x="${(x(now) + 8).toFixed(1)}" y="${(yNow - 8).toFixed(1)}">Today €${k(cv.vNow)}</text>
<circle class="dot end" cx="${x(end).toFixed(1)}" cy="${yEnd.toFixed(1)}" r="4.5"/><text class="lbl" x="${Math.min(x(end) + 8, W - 70).toFixed(1)}" y="${(yEnd - 8).toFixed(1)}">In ${cv.hold} yrs €${k(cv.vEnd)}</text>`;
  const logs = (opt.log || []).map(p => `<circle class="log" cx="${x(p.a).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="3.5"/>`).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opt.label || 'Value over time')}">${g}${sweet}${own}<path class="area" d="${area}"/><path class="line" d="${line}"/>${steps}${marks}${logs}<line class="ax" x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}"/>${xa}</svg>`;
}

/* one horizontal stacked bar with a legend */
export function stack(parts) {
  const tot = parts.reduce((s, p) => s + Math.max(0, p[1]), 0) || 1;
  const bar = parts.map((p, i) => `<span class="c${i}" style="width:${(Math.max(0, p[1]) / tot * 100).toFixed(2)}%"></span>`).join('');
  return `<div class="stack" aria-hidden="true">${bar}</div>`;
}
/* a 1–10 bar */
export const tenBar = (label, v, need) => `<div class="tbar${need ? ' need' : ''}"><span class="n">${esc(label)}${need ? ' <i>you need this</i>' : ''}</span><span class="t"><span style="width:${Math.max(0, Math.min(10, v)) * 10}%"></span></span><b>${v == null ? '–' : Math.round(v * 10) / 10}</b></div>`;

/* ---------- v2 (Dec 2026): the tachometer, the price bar, the cost donut ---------- */
const f1 = v => (Math.round(v * 10) / 10).toString();
const polar = (cx, cy, r, deg) => [cx + r * Math.sin(deg * Math.PI / 180), cy - r * Math.cos(deg * Math.PI / 180)];
const arcPath = (cx, cy, r, a0, a1) => { const [x0, y0] = polar(cx, cy, r, a0), [x1, y1] = polar(cx, cy, r, a1); return `M${f1(x0)} ${f1(y0)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${f1(x1)} ${f1(y1)}`; };
/* a rev counter for a score out of 100: 240 degrees, ticks every 2 points, the low zone in red, a needle that sweeps
   up from zero when the card appears (CSS), the number under the hub */
export function gauge(score, o = {}) {
  const S0 = -120, S1 = 120, cx = 120, cy = 116, R = 98, v = score == null ? 0 : Math.max(0, Math.min(100, score)), ang = S0 + (S1 - S0) * v / 100;
  const mini = !!o.mini;
  let t = '';
  for (let i = 0; i <= 100; i += mini ? 10 : 2) {
    const a = S0 + (S1 - S0) * i / 100, major = i % 10 === 0, [x0, y0] = polar(cx, cy, R - (major ? 16 : 9), a), [x1, y1] = polar(cx, cy, R - 2, a);
    t += `<line class="gt${major ? ' mj' : ''}${i < 35 ? ' red' : ''}${i <= v && score != null ? ' on' : ''}" x1="${f1(x0)}" y1="${f1(y0)}" x2="${f1(x1)}" y2="${f1(y1)}"/>`;
    if (major && !mini) { const [lx, ly] = polar(cx, cy, R - 30, a); t += `<text class="gl" x="${f1(lx)}" y="${f1(ly + 4)}" text-anchor="middle">${i / 10}</text>`; }
  }
  const [nx, ny] = polar(cx, cy, R - 20, 0);
  return `<svg class="gauge t-${tone(score)}${mini ? ' mini' : ''}" viewBox="0 0 240 ${mini ? 196 : 214}" role="img" aria-label="${esc(o.label || 'Score')}: ${score == null ? 'not scored' : score + ' out of 100'}" style="--a:${f1(ang)}deg">
<path class="g-track" d="${arcPath(cx, cy, R + 8, S0, S1)}"/>${score != null ? `<path class="g-lit" pathLength="100" stroke-dasharray="${f1(v)} 100" d="${arcPath(cx, cy, R + 8, S0, S1)}"/>` : ''}
${t}<g class="needle"${score == null ? ' hidden' : ''}><line x1="${cx}" y1="${cy + 16}" x2="${f1(nx)}" y2="${f1(ny)}"/></g><circle class="hub" cx="${cx}" cy="${cy}" r="${mini ? 10 : 9}"/>
<text class="gv" x="${cx}" y="${mini ? 182 : 186}" text-anchor="middle">${score == null ? '–' : score}</text>${!mini && o.unit ? `<text class="gu" x="${cx}" y="207" text-anchor="middle">${esc(o.unit)}</text>` : ''}</svg>`;
}

/* where the asking price sits against the fair range, with the offer to open at */
export function priceBar(p, eur) {
  const W = 360, H = 86, L = 14, Rr = 14, vals = [p.lo, p.hi, p.fair, p.asking, p.open].filter(v => v > 0);
  const lo = Math.min(...vals) * 0.95, hi = Math.max(...vals) * 1.04, x = v => L + (W - L - Rr) * (v - lo) / (hi - lo);
  const cl = v => Math.max(52, Math.min(W - 52, v));
  const tone2 = p.verdict ? { low: 'good', good: 'good', fair: 'ok', high: 'warn', over: 'bad' }[p.verdict] : 'ok';
  let s = `<rect class="pb-rail" x="${L}" y="38" width="${W - L - Rr}" height="6" rx="3"/><rect class="pb-band" x="${f1(x(p.lo))}" y="34" width="${f1(x(p.hi) - x(p.lo))}" height="14" rx="7"/>`;
  s += `<line class="pb-fair" x1="${f1(x(p.fair))}" x2="${f1(x(p.fair))}" y1="28" y2="54"/><text class="pb-l" x="${f1(cl(x(p.fair)))}" y="20" text-anchor="middle">Fair ${eur(p.fair)}</text>`;
  if (p.asking) s += `<g class="pb-ask t-${tone2}"><path d="M${f1(x(p.asking))} 52l-7 11h14z"/><text x="${f1(cl(x(p.asking)))}" y="80" text-anchor="middle">Asking ${eur(p.asking)}</text></g>`;
  if (p.asking && p.open && p.verdict !== 'low') s += `<circle class="pb-open" cx="${f1(x(p.open))}" cy="41" r="4.5"/>`;
  return `<svg class="pbar" viewBox="0 0 ${W} ${H}" role="img" aria-label="Fair range ${eur(p.lo)} to ${eur(p.hi)}${p.asking ? ', asking ' + eur(p.asking) : ''}">${s}</svg>`;
}

/* the monthly cash as a ring, the total in the middle */
export function donut(parts, total, label) {
  const tot = parts.reduce((a, p) => a + Math.max(0, p[1]), 0) || 1;
  let off = 0;
  const segs = parts.map((p, i) => { const v = Math.max(0, p[1]) / tot * 100, gap = v > 2 ? 0.8 : 0; const s = `<circle class="c${i}" cx="70" cy="70" r="54" pathLength="100" stroke-dasharray="${f1(Math.max(0, v - gap))} ${f1(100 - v + gap)}" stroke-dashoffset="${f1(-off)}" transform="rotate(-90 70 70)"/>`; off += v; return s; }).join('');
  return `<svg class="donut" viewBox="0 0 140 140" role="img" aria-label="${esc(label || '')}"><circle class="dn-bg" cx="70" cy="70" r="54"/>${segs}<text class="dn-v" x="70" y="72" text-anchor="middle">${esc(total)}</text><text class="dn-u" x="70" y="92" text-anchor="middle">a month</text></svg>`;
}
