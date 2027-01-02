/* ───────────── Pictures of a hike ─────────────
   Either a photo of the hike's own goal from Wikimedia Commons, whose licence and author were checked on its file page
   (data/photos.json) and are shown with it, or a poster drawn here from the elevation of the traced route. Never a picture from "somewhere near". */
const Media = {
  photo(h) { return h.custom ? null : PHOTOS[h.id] || null; },
  /* The sizes Wikimedia keeps ready: 960 px wide on top of a hike, 250 px in the list. */
  src(p, big) { const c = '.wikimedia.org/wikipedia/commons/', w = big ? 960 : 250; return p.w > w ? `https://thumb${c}thumb/${p.u}/${w}px-${p.u.split('/').pop()}` : 'https://upload' + c + p.u; },
  page: p => 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(p.f.replace(/ /g, '_')),
  credit(p) {
    return `Photo: <a href="${esc(this.page(p))}" target="_blank" rel="noopener">${esc(p.f.replace(/\.\w+$/, ''))}</a> by ${esc(p.a)}, ${p.lu ? `<a href="${esc(p.lu)}" target="_blank" rel="noopener license">${esc(p.l)}</a>` : esc(p.l)}, via Wikimedia Commons, shown smaller and cropped.`;
  },

  /* Elevation along the walk: [{x: 0..1, e: metres}] and where the goal is. Out and back is drawn as walked, there and back. */
  profile(h, n = 56) {
    const r = Routes.cached(h), c = r && r.c ? r.c.filter(q => q[2] != null) : []; if (c.length < 2) return null;
    const d = [0]; for (let i = 1; i < c.length; i++) d.push(d[i - 1] + havLL(c[i - 1], c[i]));
    const tot = d[d.length - 1]; if (!(tot > 0)) return null;
    let gi = 0, gd = 1e9; c.forEach((q, i) => { const k = hav(h.top, [q[1], q[0]]); if (k < gd) { gd = k; gi = i; } });
    const back = h.ty === 'out', m = back ? Math.ceil(n / 2) : n, P = [];
    for (let k = 0, i = 0; k <= m; k++) { const at = tot * k / m; while (i < c.length - 2 && d[i + 1] < at) i++; const w = d[i + 1] > d[i] ? (at - d[i]) / (d[i + 1] - d[i]) : 0; P.push({ x: at / tot, e: c[i][2] + (c[i + 1][2] - c[i][2]) * clamp(w, 0, 1) }); }
    const all = back ? P.map(q => ({ x: q.x / 2, e: q.e })).concat(P.slice(0, -1).reverse().map(q => ({ x: 1 - q.x / 2, e: q.e }))) : P;
    const es = all.map(q => q.e);
    return { pts: all, goal: { x: back ? d[gi] / tot / 2 : d[gi] / tot, e: c[gi][2] }, min: Math.min(...es), max: Math.max(...es), key: r.wk + '|' + (r.ts || '') + '|' + c.length, back };
  },
  cache: new Map(),
  poster(h, big) {
    const r = Routes.cached(h), key = h.id + (big ? '|b|' : '|s|') + (r ? r.wk + (r.ts || '') + r.c.length : '');
    if (this.cache.has(key)) return this.cache.get(key);
    const W = big ? 480 : 120, H = big ? 270 : 90, p = this.profile(h), bg = `<rect width="${W}" height="${H}" fill="#1B2A32"/>`;
    let svg;
    if (!p) svg = `<svg class="poster" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(h.n)}: no photo and no route line yet">${bg}<path d="M0 ${H}V${H * .72}H${W}V${H}Z" fill="#2C424E"/></svg>`;
    else {
      const span = Math.max(260, p.max - p.min), top = H * (big ? .2 : .2), base = H * (big ? .78 : .84), f = v => v.toFixed(1);
      const X = x => x * W, Y = e => base - (e - p.min) / span * (base - top);
      const line = p.pts.map((q, i) => (i ? 'L' : 'M') + f(X(q.x)) + ' ' + f(Y(q.e))).join(''), ridge = p.pts.map((q, i) => (i ? 'L' : 'M') + f(X(q.x)) + ' ' + f(Y(q.e) - H * .09)).join('');
      const s = p.pts[0], k = big ? 1 : .42, inX = x => clamp(X(x), 12 * k, W - 12 * k), dot = (x, e, r2, col) => `<circle cx="${f(inX(x))}" cy="${f(Y(e))}" r="${f(r2 * k)}" fill="${col}"/>`;
      const txt = (x, y, t, a) => `<text x="${f(x)}" y="${f(y)}" text-anchor="${a}" font-family="Barlow Condensed, sans-serif" font-weight="600" font-size="19" fill="#F3F5F1">${t}</text>`;
      const gx = X(p.goal.x), anchor = gx < 70 ? 'start' : gx > W - 70 ? 'end' : 'middle';
      svg = `<svg class="poster" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(h.n)}: poster drawn from the route’s elevation, ${nf.format(Math.round(p.min))} to ${nf.format(Math.round(p.max))} m${p.back ? ', there and back' : ''}">${bg}
        <path d="${ridge}L${W} ${H}L0 ${H}Z" fill="#2C424E"/><path d="${line}L${W} ${H}L0 ${H}Z" fill="#38505C"/><path d="${line}" fill="none" stroke="#D9A441" stroke-width="${big ? 5 : 2.6}" stroke-linejoin="round" stroke-linecap="round"/>
        ${dot(s.x, s.e, 11, '#4E9BB8')}${dot(p.goal.x, p.goal.e, 11, '#D97B96')}${big ? txt(16, H - 16, nf.format(Math.round(s.e)) + ' m', 'start') + txt(clamp(gx, 16, W - 16), Math.max(24, Y(p.goal.e) - 22), nf.format(Math.round(p.goal.e)) + ' m', anchor) : ''}</svg>`;
    }
    if (this.cache.size > 800) this.cache.clear();
    this.cache.set(key, svg); return svg;
  },

  /* The small picture in the list, in a box of fixed size so nothing moves when it arrives. */
  thumb(h) {
    const p = this.photo(h);
    return `<span class="thumb" data-pic="${esc(h.id)}">${p ? `<img src="${esc(this.src(p, false))}" width="72" height="54" crossorigin="anonymous" loading="lazy" decoding="async" alt="${esc(p.x)}">` : this.poster(h, false)}</span>`;
  },
  hero(h) {
    const p = this.photo(h);
    return `<figure class="hero"><div class="hero-box" data-pic="${esc(h.id)}" data-big="1">${p ? `<img src="${esc(this.src(p, true))}" width="${p.w}" height="${p.h}" crossorigin="anonymous" decoding="async" alt="${esc(p.x)}">` : this.poster(h, true)}</div>
      <figcaption>${p ? this.credit(p) : this.note(h)}</figcaption></figure>`;
  },
  note(h) { const p = this.profile(h); return p ? `No checked photo of this goal yet. Poster drawn from the route’s own elevation${p.back ? ', there and back' : ''}.` : 'No checked photo of this goal yet, and no route line to draw a poster from.'; },
  /* A picture that cannot be loaded (no signal, never opened before) makes room for the poster. */
  /* Posters need the route line, which arrives after the list is drawn. */
  redraw() { $$('[data-pic]').forEach(b => { const h = HBY[b.dataset.pic]; if (h && !b.querySelector('img')) b.innerHTML = this.poster(h, !!b.dataset.big); }); },
  init() {
    document.addEventListener('error', e => {
      const box = e.target && e.target.tagName === 'IMG' && e.target.closest('[data-pic]'), h = box && HBY[box.dataset.pic]; if (!h) return;
      box.innerHTML = this.poster(h, !!box.dataset.big);
      const cap = box.parentElement.querySelector('figcaption'); if (cap) cap.textContent = 'The photo could not be loaded. Poster drawn from the route’s own elevation.';
    }, true);
  }
};
