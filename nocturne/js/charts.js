/* Nocturne — charts. Plain SVG strings; colours and gradients come from app.css and the <defs> in index.html.
   Each chart is drawn at the pixel width it will be shown at, so its text stays at its real size. */
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const r1 = x => Math.round(x * 10) / 10;
const dateFmt = (lang, o) => { const f = new Intl.DateTimeFormat(lang, { timeZone: 'UTC', ...o }); return d => f.format(new Date(d + 'T00:00:00Z')); };

/* Sleep per night (or per week), with the three lines that give it meaning:
   bars  = each night against the goal it had that week, coloured by verdict
   steps = the glide path's goal, week by week (or the rolling goal before the plan)
   line  = the trend, an exponentially weighted average with a one-week half-life
   dash  = the need.
   rows: [{ d, a, goal, status, tap }] with a = null for a night without data; line: values aligned to rows. */
export function durationChart({ rows, line, need, width, lang, weekly, labels, fmt }) {
  const W = Math.max(280, Math.round(width)), H = W < 420 ? 210 : 240, left = 34, right = 10, top = 14, bottom = 24;
  const vals = rows.flatMap(r => [r.a, r.goal]).concat(line, [need]).filter(v => v != null);
  const lo = Math.min(240, Math.floor((Math.min(...vals) - 30) / 60) * 60), hi = Math.ceil((Math.max(...vals) + 20) / 60) * 60;
  const y = v => r1(top + (1 - (v - lo) / (hi - lo)) * (H - top - bottom));
  const slot = (W - left - right) / rows.length, bw = Math.max(1.5, Math.min(weekly ? 14 : 16, slot * (rows.length > 60 ? 0.7 : 0.62)));
  const cx = i => r1(left + slot * (i + 0.5));
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(labels.aria)}">`;
  for (let m = lo; m <= hi; m += 60) s += `<line class="grid" x1="${left}" x2="${W - right}" y1="${y(m)}" y2="${y(m)}"/><text x="${left - 7}" y="${y(m) + 3.5}" text-anchor="end">${m / 60} h</text>`;
  const every = Math.max(1, Math.ceil(rows.length / (W < 420 ? 6 : 9)));
  const lab = weekly && rows.length > 26 ? dateFmt(lang, { month: 'short' }) : weekly || rows.length > 10 ? dateFmt(lang, { day: 'numeric', month: 'short' }) : dateFmt(lang, { weekday: 'short' });
  rows.forEach((r, i) => {
    if ((rows.length - 1 - i) % every === 0) s += `<text x="${cx(i)}" y="${H - 6}" text-anchor="middle">${esc(lab(r.d))}</text>`;
    if (r.a == null) return;
    const y0 = y(Math.max(lo, r.a)), h = y(lo) - y0, rr = Math.min(4, bw / 2, h);
    s += `<path class="bar ${r.status}" d="M${r1(cx(i) - bw / 2)} ${y(lo)}V${r1(y0 + rr)}q0 ${-rr} ${rr} ${-rr}h${r1(bw - 2 * rr)}q${rr} 0 ${rr} ${rr}V${y(lo)}z"/>`;
  });
  // the goal, as steps
  let gp = '', prev = null;
  rows.forEach((r, i) => {
    if (r.goal == null) { prev = null; return; }
    const x0 = r1(left + slot * i), x1 = r1(left + slot * (i + 1)), yy = y(r.goal);
    gp += prev == null ? `M${x0} ${yy}H${x1}` : (prev !== yy ? `V${yy}` : '') + `H${x1}`; prev = yy;
  });
  if (gp) s += `<path class="goal" d="${gp}"/>`;
  s += `<line class="need" x1="${left}" x2="${W - right}" y1="${y(need)}" y2="${y(need)}"/><text x="${left + 6}" y="${y(need) - 6}" style="fill:var(--text-2)">${esc(labels.need)}</text>`;
  // the trend
  let lp = ''; line.forEach((v, i) => { if (v == null) return; lp += (lp ? 'L' : 'M') + `${cx(i)} ${y(v)}`; });
  if (lp) s += `<path class="trend" d="${lp}"/>`;
  rows.forEach((r, i) => { if (r.a != null && r.tap) s += `<rect class="hit" data-act="night" data-d="${r.d}" x="${r1(left + slot * i)}" y="${top}" width="${r1(slot)}" height="${H - top - bottom}"><title>${esc(r.title || '')}</title></rect>`; });
  return s + '</svg>';
}

/* One row per night from 20:00 to 12:00. Faint = in bed, bright = asleep, the shaded band = the plan's window.
   A straight left edge is a steady bedtime; a ragged one is what the regularity index measures. */
export function actogram({ nights, dates, width, lang, band, label }) {
  const X0 = -240, X1 = 720, left = 52, right = 8, rowH = dates.length > 21 ? 10 : dates.length > 10 ? 14 : 20, top = 20;
  const W = Math.max(280, Math.round(width)), H = top + rowH * dates.length + 6;
  const x = m => r1(left + (Math.max(X0, Math.min(X1, m)) - X0) / (X1 - X0) * (W - left - right));
  const lab = dateFmt(lang, rowH >= 14 ? { weekday: 'short', day: 'numeric' } : { day: 'numeric', month: 'short' });
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(label)}">`;
  if (band && band.to > band.from) s += `<rect class="band" x="${x(band.from)}" y="${top - 6}" width="${r1(x(band.to) - x(band.from))}" height="${H - top}" rx="6"/>`;
  for (let m = X0; m <= X1; m += 120) { const hr = ((m / 60) % 24 + 24) % 24; s += `<line class="grid" x1="${x(m)}" x2="${x(m)}" y1="${top - 6}" y2="${H}"/><text x="${x(m)}" y="11" text-anchor="middle">${String(hr).padStart(2, '0')}</text>`; }
  dates.forEach((d, i) => {
    const yy = top + i * rowH, n = nights[d], bh = Math.max(4, rowH - 5), y0 = r1(yy + (rowH - bh) / 2);
    if (rowH >= 14 || i % 7 === dates.length % 7 || i === dates.length - 1) s += `<text x="0" y="${r1(yy + rowH / 2 + 3.5)}">${esc(lab(d))}</text>`;
    if (!n) return;
    const b0 = n.m && n.bs != null ? n.bs : n.on, b1 = Math.max(n.off, b0 + n.b);
    s += `<rect class="act-b" x="${x(b0)}" y="${y0}" width="${Math.max(1, r1(x(b1) - x(b0)))}" height="${bh}" rx="${Math.min(3, bh / 2)}"/>`;
    for (const [a, b] of n.s) if (b > X0 && a < X1) s += `<rect class="act-s" x="${x(a)}" y="${y0}" width="${Math.max(1, r1(x(b) - x(a) - 0.6))}" height="${bh}" rx="${Math.min(3, bh / 2)}"/>`;
    s += `<rect class="hit" data-act="night" data-d="${d}" x="${left}" y="${yy}" width="${W - left - right}" height="${rowH}"><title>${esc(d)}</title></rect>`;
  });
  return s + '</svg>';
}

/* The week by the evening each night starts on, Monday to Sunday: average sleep, with the shortest evening marked. */
export function weekChart({ week, width, names, goal, fmt, label }) {
  const order = [1, 2, 3, 4, 5, 6, 0].map(wd => week[wd]);
  const W = Math.max(280, Math.round(width)), H = 170, left = 4, right = 4, top = 24, bottom = 24;
  const vals = order.filter(x => x.a != null).map(x => x.a); if (!vals.length) return '';
  const lo = Math.min(240, Math.floor((Math.min(...vals, goal) - 60) / 60) * 60), hi = Math.max(...vals, goal) + 15;
  const y = v => r1(top + (1 - (v - lo) / (hi - lo)) * (H - top - bottom));
  const slot = (W - left - right) / 7, bw = Math.min(40, slot * 0.6), min = Math.min(...vals);
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(label)}">`;
  order.forEach((x, i) => {
    const cx = r1(left + slot * (i + 0.5));
    s += `<text x="${cx}" y="${H - 6}" text-anchor="middle">${esc(names[x.wd])}</text>`;
    if (x.a == null) return;
    const y0 = y(x.a), rr = Math.min(8, bw / 2);
    s += `<path class="wbar${x.a === min ? ' min' : ''}" d="M${r1(cx - bw / 2)} ${y(lo)}V${r1(y0 + rr)}q0 ${-rr} ${rr} ${-rr}h${r1(bw - 2 * rr)}q${rr} 0 ${rr} ${rr}V${y(lo)}z"/>`;
    s += `<text x="${cx}" y="${r1(y0 - 7)}" text-anchor="middle" style="fill:var(--text);font-weight:650">${esc(fmt.short(x.a))}</text>`;
  });
  s += `<line class="goal" x1="${left}" x2="${W - right}" y1="${y(goal)}" y2="${y(goal)}" style="stroke-dasharray:2 4;opacity:.6"/>`;
  return s + '</svg>';
}

/* Score ring: a gradient arc that draws itself in. */
export function ring(score, label, cls = '') {
  const R = 52, C = r1(2 * Math.PI * R), off = r1(C * (1 - Math.max(0, Math.min(100, score)) / 100));
  return `<div class="ring ${cls}" role="img" aria-label="${esc(label)} ${score}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="track" cx="60" cy="60" r="${R}"/><circle class="val" cx="60" cy="60" r="${R}" stroke-dasharray="${C}" stroke-dashoffset="${off}" style="--c:${C}"/></svg><div class="in"><b data-count="${score}">${score}</b>${cls.includes('sm') ? '' : `<span>${esc(label)}</span>`}</div></div>`;
}
