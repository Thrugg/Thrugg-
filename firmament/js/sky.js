/* Firmament — the sky of a tradition: its beings as stars, their ties as the lines of a constellation. Drawn on a plain 2D
   canvas, only when something moves. The size of a star is its place in the stories, its colour what it is about, its shape
   what kind of being it is; the line says the tie. The same content is in the Figures list, for those who cannot see this. */
import { layout } from './layout.js';
import { meet } from './labels.js';
import { DOMAINS } from './model.js';
import { clamp, smooth } from './math.js';
import { TIEN } from './i18n.js';

export const REALM = { sky: '#f3c352', storm: '#ff6a45', water: '#74b7ea', earth: '#62c48e', life: '#ff9f90', mind: '#f6ead6', death: '#bda0dc' };
export const colourOf = b => REALM[DOMAINS[b.d[0]]];
const BONE = '#f4e7d2', TURQ = '#35c9b5', SOOT = '#140d0b', FONT = '"Firmament Serif", Georgia, serif', R = { 1: 4.6, 2: 7, 3: 10.5 };
const LINE = { child: ['#f4e7d2', 1.3, []], made: ['#f4e7d2', 1.3, [1, 5]], wed: ['#ff9f90', 1.2, []], sib: ['#d8c4a4', 1.1, [2, 4]], form: ['#74b7ea', 1.3, [9, 4]], aide: ['#d8c4a4', 1.1, [2, 4]], kin: ['#d8c4a4', 1.1, [2, 4]], foe: ['#ff6a45', 1.4, [5, 5]] };
const rng = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };

/* one star; also used by the legend and the lists */
export function star(c, k, x, y, r, col, o = {}) {
  c.fillStyle = col; c.strokeStyle = col; c.beginPath();
  if (k === 'beast') { c.lineWidth = Math.max(1.6, r * .34); c.arc(x, y, r * .84, 0, 7); c.fillStyle = o.back || SOOT; c.fill(); c.stroke(); return; }
  if (k === 'hero') { const q = r * 1.5; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, l = i % 2 ? q * .36 : q; c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); } c.closePath(); c.fill(); return; }
  if (k === 'spirit') { const q = r * 1.22; c.moveTo(x, y - q); c.lineTo(x + q, y); c.lineTo(x, y + q); c.lineTo(x - q, y); c.closePath(); c.fill(); return; }
  c.arc(x, y, r, 0, 7); c.fill(); if (k === 'first') { c.beginPath(); c.lineWidth = 1.2; c.arc(x, y, r + 3.4, 0, 7); c.stroke(); }
}

export class Sky {
  constructor({ canvas, onPick, onTouch, reduced }) {
    Object.assign(this, { el: canvas, c: canvas.getContext('2d'), onPick, onTouch, reduced, t: null, v: { x: 0, y: 0, kx: 1, ky: 1 }, to: null, vel: null, sel: null, cast: null, lang: 0, fade: 0, dirty: true, plans: new Map(), free: null });
    this.input(); addEventListener('resize', () => { if (this.t) { this.size(); this.dirty = true; } }); document.fonts?.addEventListener('loadingdone', () => { this.dirty = true; }); this.loop = this.loop.bind(this);
  }
  get on() { return !!this.t; }
  /* the plan of a tradition's sky, worked out once */
  plan(t) {
    if (this.plans.has(t.id)) return this.plans.get(t.id); const P = layout(t), N = t.beings.map(b => ({ b, ...P.get(b.id), col: colourOf(b), deg: b.ties.length })), by = new Map(N.map(n => [n.b.id, n])), xs = N.map(n => n.x), ys = N.map(n => n.y), box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    /* loose stars behind, always the same for the same tradition */
    const q = rng(t.id), w = box[2] - box[0] + 1400, h = box[3] - box[1] + 1400, dust = Array.from({ length: 420 }, () => [box[0] - 700 + q() * w, box[1] - 700 + q() * h, q(), q()]);
    const p = { N, by, box, dust, rank: [...N].sort((a, b) => b.b.m - a.b.m || b.deg - a.deg) }; this.plans.set(t.id, p); return p;
  }
  size() { const k = this.dpr = Math.min(devicePixelRatio || 1, 2.5), W = innerWidth, H = innerHeight; this.W = W; this.H = H; if (this.el.width !== Math.round(W * k) || this.el.height !== Math.round(H * k)) { this.el.width = Math.round(W * k); this.el.height = Math.round(H * k); } }
  area() { return this.free || { x: 0, y: 60, w: innerWidth, h: innerHeight - 200 }; }
  setFree(r) { const o = this.free; if (o && Math.abs(o.x - r.x) + Math.abs(o.y - r.y) + Math.abs(o.w - r.w) + Math.abs(o.h - r.h) < 2) return; this.free = r; if (this.t && !this.moved) this.aim(); }

  /* open on a tradition; disc = where the globe is, so that the night grows out of it */
  open(t, disc) {
    const back = this.closing; if (back) { this.closing = null; back.cancel(); } else if (this.t === t) return Promise.resolve(); const was = this.t; this.t = t; if (was !== t || !this.P) { this.P = this.plan(t); this.sel = null; this.cast = null; this.key = null; this.moved = false; this.size(); const f = this.whole(); const near = this.reduced ? 1 : .82; this.v = { ...f, kx: f.kx * near, ky: f.ky * near }; this.to = f; this.born = performance.now(); } this.dirty = true; if (was) return Promise.resolve();
    this.el.hidden = false; this.prev = 0; requestAnimationFrame(this.loop); const slow = disc && !this.reduced;
    if (slow) this.el.animate([{ clipPath: `circle(${disc.r}px at ${disc.x}px ${disc.y}px)` }, { clipPath: `circle(${Math.hypot(this.W, this.H)}px at ${disc.x}px ${disc.y}px)` }], { duration: 720, easing: 'cubic-bezier(.5,0,.15,1)' }); else this.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240 });
    return new Promise(ok => setTimeout(ok, slow ? 720 : 240));
  }
  close(disc) {
    if (!this.t || this.closing) return; const end = () => { if (this.closing !== a) return; this.t = null; this.el.hidden = true; this.closing = null; };
    const a = this.closing = disc && !this.reduced ? this.el.animate([{ clipPath: `circle(${Math.hypot(this.W, this.H)}px at ${disc.x}px ${disc.y}px)` }, { clipPath: `circle(${disc.r}px at ${disc.x}px ${disc.y}px)`, opacity: 1, offset: .82 }, { clipPath: `circle(${disc.r}px at ${disc.x}px ${disc.y}px)`, opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }) : this.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
    a.onfinish = () => { end(); a.cancel(); };
  }

  /* ---------- where to look ---------- */
  /* the view: x, y of the constellation in the middle of the screen, and pixels per unit across and down. The two may differ:
     a wide family is drawn taller on an upright phone, a tall one wider on a desk, so that the sky fills the window */
  fit(pts, o = {}) {
    const a = this.area(), xs = pts.map(p => p.x), ys = pts.map(p => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), q = o.stretch ?? 2.3, top = o.max ?? 1.15;
    const fx = (a.w - 2 * (o.px ?? 38)) / Math.max(1, x1 - x0), fy = (a.h - (o.py ?? 74)) / Math.max(1, y1 - y0), k = clamp(Math.min(fx, fy), .16, top), kx = clamp(fx, k, Math.min(top, k * q)), ky = clamp(fy, k, Math.min(top, k * q));
    return { kx, ky, x: (x0 + x1) / 2 - (a.x + a.w / 2 - this.W / 2) / kx, y: (y0 + y1) / 2 - (a.y + a.h / 2 - 6 - this.H / 2) / ky };
  }
  whole() { return this.fit(this.P.N); }
  /* one star in the middle, at a scale where its name and its lines can be read */
  centre(n, k, near = []) {
    /* leaning towards its relatives, as far as it can without leaving the window */
    const a = this.area(), lean = (q, room) => clamp(near.reduce((s, m) => s + m[q] - n[q], 0) / Math.max(1, near.length) * .8, -room, room);
    return { kx: k, ky: k, x: n.x + lean('x', (a.w / 2 - 70) / k) - (a.x + a.w / 2 - this.W / 2) / k, y: n.y + lean('y', (a.h / 2 - 64) / k) - (a.y + a.h / 2 - this.H / 2) / k };
  }
  aim() {
    if (this.sel) { const n = this.P.by.get(this.sel), near = n.b.ties.map(x => this.P.by.get(x.to)), f = this.fit([n, ...near], { max: 1.05, px: 48, py: 96 }); this.to = Math.min(f.kx, f.ky) < .34 ? this.centre(n, .46, near) : f; }
    else if (this.cast?.size) this.to = this.fit([...this.cast].map(i => this.P.by.get(i)), { max: 1, px: 48, py: 96 }); else this.to = this.whole();
    if (this.reduced) { this.v = { ...this.to }; this.to = null; } this.vel = null; this.dirty = true;
  }
  /* one being, or the cast of a story, or nothing: the whole sky */
  focus(sel, cast) { const k = (sel || '') + '|' + [...(cast || [])].join(); if (k === this.key && !this.moved) return; this.key = k; this.sel = sel || null; this.cast = cast ? new Set(cast.filter(i => this.P.by.has(i))) : null; this.moved = false; this.aim(); }
  nudge(k) { const a = this.area(); this.zoom(k, a.x + a.w / 2, a.y + a.h / 2, true); }
  zoom(f, x, y, soft) { const v = soft ? { ...(this.to || this.v) } : this.v, w = this.whole(), k = Math.min(v.kx, v.ky), g = clamp(k * f, Math.min(.16, Math.min(w.kx, w.ky) * .7), 2.6) / k, px = (x - this.W / 2) / v.kx + v.x, py = (y - this.H / 2) / v.ky + v.y; v.kx *= g; v.ky *= g; v.x = px - (x - this.W / 2) / v.kx; v.y = py - (y - this.H / 2) / v.ky; if (soft) this.to = v; this.moved = true; this.dirty = true; }

  /* ---------- drawing ---------- */
  loop(now) {
    if (!this.t) return; requestAnimationFrame(this.loop); if (document.hidden) { this.prev = 0; return; } const dt = Math.min(60, this.prev ? now - this.prev : 16); this.prev = now; let busy = false;
    if (this.to) { const e = 1 - Math.exp(-dt / 150), v = this.v, t = this.to; v.kx *= Math.exp(Math.log(t.kx / v.kx) * e); v.ky *= Math.exp(Math.log(t.ky / v.ky) * e); v.x += (t.x - v.x) * e; v.y += (t.y - v.y) * e; busy = true; if (Math.abs(t.kx / v.kx - 1) + Math.abs(t.ky / v.ky - 1) < .0014 && Math.hypot((t.x - v.x) * v.kx, (t.y - v.y) * v.ky) < .15) { this.v = { ...t }; this.to = null; } }
    else if (this.vel) { const w = this.vel, f = Math.exp(-dt / 320); this.v.x += w.x * dt; this.v.y += w.y * dt; w.x *= f; w.y *= f; busy = true; if (Math.hypot(w.x * this.v.kx, w.y * this.v.ky) < .006) this.vel = null; }
    const f = this.sel || this.cast ? 1 : 0; if (this.fade !== f) { this.fade += (f - this.fade) * (1 - Math.exp(-dt / 120)); if (Math.abs(f - this.fade) < .01) this.fade = f; busy = true; } if (now - this.born < 1100) busy = true;
    if (busy || this.dirty) { this.dirty = false; this.draw(now); }
  }
  draw(now) {
    const c = this.c, { x, y, kx, ky } = this.v, k = Math.sqrt(kx * ky), W = this.W, H = this.H, P = this.P, X = q => (q - x) * kx + W / 2, Y = q => (q - y) * ky + H / 2, in_ = this.reduced ? 1 : smooth(120, 900, now - this.born), dim = this.fade, A = this.area();
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.fillStyle = SOOT; c.fillRect(0, 0, W, H); c.lineCap = 'round';
    /* the circles of a star atlas around the middle of the constellation */
    const cx = X((P.box[0] + P.box[2]) / 2), cy = Y((P.box[1] + P.box[3]) / 2), rad = Math.hypot((P.box[2] - P.box[0]) * kx, (P.box[3] - P.box[1]) * ky) / 2 + 40; c.strokeStyle = '#8e2a1a'; c.lineWidth = 1; c.globalAlpha = .5; for (const f of [.34, .67, 1]) { c.beginPath(); c.arc(cx, cy, rad * f, 0, 7); c.stroke(); } c.globalAlpha = .34; c.beginPath(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.moveTo(cx + Math.cos(a) * rad * .34, cy + Math.sin(a) * rad * .34); c.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); } c.stroke();
    c.globalAlpha = .5; c.beginPath(); for (let i = 0; i < 72; i++) { const a = i * Math.PI / 36, l = i % 6 ? 5 : 10; c.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); c.lineTo(cx + Math.cos(a) * (rad + l), cy + Math.sin(a) * (rad + l)); } c.stroke();
    c.fillStyle = '#d9b48c'; for (const [dx, dy, a, s] of P.dust) { const px = X(dx), py = Y(dy); if (px < 0 || py < 0 || px > W || py > H) continue; c.globalAlpha = (.10 + a * .34) * in_; const q = .5 + s * s * 1.1; c.fillRect(px - q / 2, py - q / 2, q, q); }
    const big = clamp(.62 + k * .62, .66, 1.32), rOf = n => R[n.b.m] * big, hot = id => this.sel ? id === this.sel || P.by.get(this.sel).b.ties.some(t => t.to === id) : this.cast ? this.cast.has(id) : true;
    /* the lines stop short of the stars, as in a star chart */
    for (const l of this.t.links) {
      const a = P.by.get(l.a), b = P.by.get(l.b), on = this.sel ? l.a === this.sel || l.b === this.sel : this.cast ? this.cast.has(l.a) && this.cast.has(l.b) : false; let x0 = X(a.x), y0 = Y(a.y), x1 = X(b.x), y1 = Y(b.y); const d = Math.hypot(x1 - x0, y1 - y0), ga = rOf(a) + 4, gb = rOf(b) + 4; if (d < ga + gb + 2) continue;
      const ux = (x1 - x0) / d, uy = (y1 - y0) / d; x0 += ux * ga; y0 += uy * ga; x1 -= ux * gb; y1 -= uy * gb; const [col, w, dash] = LINE[l.type]; c.strokeStyle = col; c.lineWidth = on ? w + .7 : w * clamp(.62 + k * .6, .72, 1); c.setLineDash(dash); c.globalAlpha = in_ * (on ? .95 : (l.type === 'child' || l.type === 'wed' ? .60 : .50) * (1 - .84 * dim)) * (l.maybe ? .55 : 1); if (c.globalAlpha < .02) continue;
      c.beginPath(); if (l.type === 'wed') { for (const s of [-1.7, 1.7]) { c.moveTo(x0 - uy * s, y0 + ux * s); c.lineTo(x1 - uy * s, y1 + ux * s); } } else { c.moveTo(x0, y0); c.lineTo(x1, y1); } c.stroke();
    }
    c.setLineDash([]);
    for (const n of P.N) { const px = X(n.x), py = Y(n.y), r = rOf(n); if (px < -30 || py < -30 || px > W + 30 || py > H + 30) continue; const on = hot(n.b.id); c.globalAlpha = in_ * (on ? 1 : 1 - .74 * dim); if (n.b.id === this.sel) { c.strokeStyle = TURQ; c.lineWidth = 2.4; c.beginPath(); c.arc(px, py, r + 8, 0, 7); c.stroke(); } star(c, n.b.k, px, py, r, n.col); }
    /* names: the chosen one, its relatives, then by importance. A name stands under its star, or beside or above it when that is
       free; one that would touch another name, or hide a star, waits for a closer look */
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; const names = [], dots = P.N.map(n => [X(n.x), Y(n.y), rOf(n) + 1.5, n]);
    const order = this.sel || this.cast ? [...P.rank].sort((a, b) => (b.b.id === this.sel) - (a.b.id === this.sel) || hot(b.b.id) - hot(a.b.id)) : P.rank;
    for (const n of order) {
      const px = X(n.x), py = Y(n.y), on = hot(n.b.id), sel = n.b.id === this.sel; if (px < A.x - 40 || py < A.y - 20 || px > A.x + A.w + 40 || py > A.y + A.h + 30) continue;
      const s = (sel ? 19 : [0, 13.5, 15, 17][n.b.m]) * clamp(.86 + k * .2, .9, 1.12), font = `${sel || n.b.m === 3 ? 800 : 400} ${s.toFixed(1)}px ${FONT}`, text = Array.isArray(n.b.n) ? n.b.n[this.lang] : n.b.n; c.font = font;
      const w = c.measureText(text).width, r = rOf(n) + (n.b.k === 'first' ? 3 : 0) + (sel ? 7 : 0), h = s * .52, inX = px > A.x && px < A.x + A.w, keepIn = v => inX ? clamp(v, A.x + w / 2 + 6, Math.max(A.x + w / 2 + 6, A.x + A.w - w / 2 - 6)) : v, sides = [[0, keepIn(px), py + r + 3 + h], [1, px + r + 6 + w / 2, py], [2, px - r - 6 - w / 2, py], [3, keepIn(px), py - r - 3 - h]]; if (n.side) sides.sort((a, b) => (b[0] === n.side) - (a[0] === n.side));
      let best = null, least = 1e9; for (const [i, bx, by] of sides) { const b = [bx - w / 2, by - h, bx + w / 2, by + h]; if ((i === 1 || i === 2) && (b[0] < A.x + 4 || b[2] > A.x + A.w - 4) || names.some(o => meet(b, o.b, 5))) continue; const hid = dots.reduce((q, d) => q + (d[3] !== n && b[0] < d[0] + d[2] && b[2] > d[0] - d[2] && b[1] < d[1] + d[2] && b[3] > d[1] - d[2] ? d[2] : 0), 0); if (hid < least) { least = hid; best = { i, bx, by, b }; } if (!hid) break; }
      if (!best || least && !(sel || on && (n.b.m === 3 || dim > .5))) { n.side = 0; continue; } n.side = best.i; names.push({ text, font, x: best.bx, y: best.by, b: best.b, on, sel });
    }
    for (const q of names) { c.globalAlpha = in_ * (q.on ? 1 : .8 * (1 - .8 * dim)); if (c.globalAlpha < .05) continue; c.font = q.font; c.lineWidth = 4; c.strokeStyle = SOOT; c.strokeText(q.text, q.x, q.y); c.fillStyle = q.sel ? TURQ : BONE; c.fillText(q.text, q.x, q.y); }
    /* what the ties of the chosen one are, written on their lines where there is room */
    if (this.sel) {
      const a = P.by.get(this.sel), all = a.b.ties, plain = all.filter(t => !t.label).length < 8, kept = names.filter(q => q.on).map(q => q.b); c.font = `italic 400 13.5px ${FONT}`; c.lineWidth = 5; c.globalAlpha = dim;
      for (const t of all) { const b = P.by.get(t.to), ax = X(a.x), ay = Y(a.y), bx = X(b.x), by = Y(b.y); if (Math.hypot(ax - bx, ay - by) < 74 || !plain && !t.label && t.type !== 'form' && t.type !== 'foe') continue; const s = (t.label || TIEN[t.type][t.out ? 0 : 1])[this.lang].replace(/…,.*/, '…').replace(/d’…$/, 'de').replace(/,? ?…/, '').trim() + (t.maybe && !t.label ? ' ?' : ''), w = c.measureText(s).width, mx = ax + (bx - ax) * .54, my = ay + (by - ay) * .54, q = [mx - w / 2, my - 8, mx + w / 2, my + 8]; if (kept.some(o => meet(q, o, 2))) continue; kept.push(q); c.strokeStyle = SOOT; c.strokeText(s, mx, my); c.fillStyle = '#e8cfa6'; c.fillText(s, mx, my); }
    }
    c.globalAlpha = 1;
  }

  /* ---------- the finger ---------- */
  pick(x, y, reach = 1) { let best = 30 * reach, hit = null; const { v, W, H } = this; for (const n of this.P.N) { const d = Math.hypot((n.x - v.x) * v.kx + W / 2 - x, (n.y - v.y) * v.ky + H / 2 + 5 - y) - R[n.b.m] * .5; if (d < best) { best = d; hit = n.b.id; } } return hit; }
  input() {
    const el = this.el, P = new Map(); let pinch = null, multi = false, t0 = 0, last = 0; const touch = () => { this.dirty = true; };
    el.addEventListener('pointerdown', e => { if (!this.t || e.pointerType === 'mouse' && e.button) return; el.setPointerCapture?.(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }); this.onTouch?.(); this.vel = null; if (P.size === 1) { multi = false; t0 = last = e.timeStamp; } else { multi = true; const [a, b] = [...P.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; } });
    el.addEventListener('pointermove', e => {
      const p = P.get(e.pointerId); if (!p || !this.t) return; const dx = e.clientX - p.x, dy = e.clientY - p.y, v = this.v;
      if (P.size === 1) { if (!p.go) { if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < (e.pointerType === 'mouse' ? 4 : 9)) return; p.go = true; this.to = null; this.moved = true; } v.x -= dx / v.kx; v.y -= dy / v.ky; const dt = Math.max(4, e.timeStamp - last), w = Math.min(1, dt / 60); this.vel = { x: (this.vel?.x || 0) * (1 - w) - dx / v.kx / dt * w, y: (this.vel?.y || 0) * (1 - w) - dy / v.ky / dt * w }; this.hold = true; last = e.timeStamp; }
      else { p.x = e.clientX; p.y = e.clientY; const [a, b] = [...P.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; this.to = null; this.moved = true; if (pinch.d > 8 && d > 8) this.zoom(d / pinch.d, mx, my); v.x -= (mx - pinch.x) / v.kx; v.y -= (my - pinch.y) / v.ky; pinch = { d, x: mx, y: my }; }
      p.x = e.clientX; p.y = e.clientY; touch();
    });
    const end = e => { const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); if (P.size) { [...P.values()][0].go = true; this.vel = null; return; } if (multi || e.timeStamp - last > 90) this.vel = null; this.bound(); if (e.type === 'pointerup' && !p.go && !multi && e.timeStamp - t0 < 600 && this.t) this.onPick?.(this.pick(p.sx, p.sy, e.pointerType === 'mouse' ? .7 : 1)); touch(); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('wheel', e => { e.preventDefault(); if (this.t) this.zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 24 : 1), -240, 240) * (e.ctrlKey ? .01 : .0017)), e.clientX, e.clientY, true); }, { passive: false });
  }
  /* the constellation cannot be thrown out of the window */
  bound() { const { v, P } = this, a = this.area(), mx = a.w / 2 / v.kx * .8, my = a.h / 2 / v.ky * .8, ox = (a.x + a.w / 2 - this.W / 2) / v.kx, oy = (a.y + a.h / 2 - this.H / 2) / v.ky, x = clamp(v.x + ox, P.box[0] - mx, P.box[2] + mx) - ox, y = clamp(v.y + oy, P.box[1] - my, P.box[3] + my) - oy; if (Math.abs(x - v.x) + Math.abs(y - v.y) > 1) { this.to = { kx: v.kx, ky: v.ky, x, y }; this.vel = null; } }
}
