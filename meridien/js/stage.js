/* Méridien — the stage: the globe, the camera and the finger put together. The interface asks it to show things
   (select, unit, compare, ask, paint); it answers with onPick. It draws only when something moves. */
import { Globe } from './globe.js';
import { Camera } from './camera.js';
import { Labels } from './labels.js';
import { frame, liftOf, project, unproject, homeD, kmPerPx } from './view.js';
import { RAD, vec, lonlat, angle, clamp, carry, apply, slide, slerp, smooth, wrap, dot } from './math.js';
import { at, inside, kmTo, framePoints } from './geo.js';
import { sunVec } from './sun.js';
import { build } from './mesh.js';

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), mixc = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
/* the tints of an old school map; neighbours never share one (mapcolor7) */
const PAL = ['#e9d8a6', '#c9d3a4', '#e7bf97', '#d8c1bb', '#b5cdb8', '#efe2c0', '#c8c0cf'].map(hex);
const SUBPAL = ['#e9d8a6', '#c9d3a4', '#e7bf97', '#d8c1bb', '#b5cdb8', '#efe2c0', '#c8c0cf', '#dccf9a', '#d3b8a0'].map(hex);
export const MAGENTA = hex('#ff2f92'), EDGE = [1, .90, .94, 1], SLATE = [.215, .275, .345];
const dim = c => { const g = (c[0] + c[1] + c[2]) / 3 * .46; return mixc([g, g, g].map((x, i) => x * .7 + c[i] * .14), SLATE, .55); };
const bright = c => c.map(x => Math.min(1, x * 1.05 + .03)), CHOSEN = hex('#f7e9c3'), chosen = c => mixc(bright(c), CHOSEN, .72);

const sizeOf = u => u.area ? Math.sqrt(u.area[0]) : u.f[2] * 100;

/* a spring for the things that rise: a touch of overshoot, then rest */
class Spring { constructor(k = 95, z = .62) { this.k = k; this.z = z; this.x = 0; this.v = 0; this.to = 0; } step(s) { const n = Math.ceil(s / .008); for (let i = 0; i < n; i++) { const h = s / n; this.v += (this.k * (this.to - this.x) - 2 * this.z * Math.sqrt(this.k) * this.v) * h; this.x += this.v * h; } if (Math.abs(this.to - this.x) < .0008 && Math.abs(this.v) < .004) { this.x = this.to; this.v = 0; } } get busy() { return this.x !== this.to || this.v !== 0; } }

export class Stage {
  constructor({ canvas, labels, onPick, onTouch, reduced, tier = 0 }) {
    this.canvas = canvas; this.g = new Globe(canvas); this.cam = new Camera(); this.labels = new Labels(labels); this.onPick = onPick; this.onTouch = onTouch; this.reduced = reduced; this.tier = tier;
    this.rows = []; this.row = new Map(); this.m = {}; this.ix = {}; this.tint = {}; this.sel = null; this.sub = null; this.over = null; this.ask = null; this.paints = new Map(); this.marks = []; this.path = null;
    this.up = new Spring(); this.up2 = new Spring(120, .6); this.focus = 0; this.subA = 0; this.overA = 0; this.quiet = false; this.touched = -1e9; this.dirty = true; this.slow = 0; this.ema = 16; this.lang = 'en'; this.clock = () => new Date();
    this.free = null; this.calls = 0; this.input(); this.fitCanvas(); if (reduced) this.cam.spin.on = false;
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.g.meshes = {}; this.g.tex = {}; this.g.init(); this.lost = false; for (const k in this.m) this.upload(k); for (const [n, i] of Object.entries(this.images || {})) this.g.setImage(n, i); this.dirty = true; });
    this.loop = this.loop.bind(this); requestAnimationFrame(this.loop); document.addEventListener('visibilitychange', () => { if (!document.hidden) { this.prev = 0; this.dirty = true; } });
  }

  /* ---------- loading ---------- */
  setRows(rows) { this.rows = rows; this.sized = null; this.byArea = null; this.bySize(); this.row = new Map(rows.map(r => [r.id, r])); this.restyle(true); }
  worker() { if (this.wk === undefined) { try { this.wk = new Worker(new URL('worker.js', import.meta.url), { type: 'module' }); this.jobs = new Map(); this.wk.onmessage = e => { const j = this.jobs.get(e.data.id); this.jobs.delete(e.data.id); if (j) e.data.error ? j.no(new Error(e.data.error)) : j.ok(e.data.out); }; this.wk.onerror = () => { const js = [...this.jobs.values()]; this.wk = null; this.jobs.clear(); js.forEach(j => j.no(new Error('worker'))); }; } catch (e) { this.wk = null; } } return this.wk; }
  async cut(msg) {
    const w = this.worker(); if (w) try { return await new Promise((ok, no) => { const id = ++this.calls; this.jobs.set(id, { ok, no }); w.postMessage({ id, ...msg }); }); } catch (e) { if (this.wk) throw e; }
    let t = msg.topo; if (!t) { const r = await fetch(msg.url); if (!r.ok) throw new Error('HTTP ' + r.status); t = await r.json(); } return (msg.names || Object.keys(t.objects)).map(n => build(t, n));
  }
  async loadWorld(key, url) { const [m] = await this.cut({ url: new URL(url, document.baseURI).href, names: ['c'] }); this.add(key, m); }
  add(key, m) { this.m[key] = m; this.ix[key] = new Map(m.ids.map((id, i) => [id, i])); const old = this.tint[key === 'world' ? 'lite' : key], n = m.ids.length; this.tint[key] = { cur: new Float32Array(4 * n), to: new Float32Array(4 * n), live: true }; this.upload(key); this.restyle(true); this.dirty = true; void old; }
  upload(key) { this.g.setMesh(key, this.m[key]); if (this.tint[key]) this.tint[key].live = true; }
  async image(name, url) { const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }).catch(() => null); if (!b) return; (this.images = this.images || {})[name] = b; this.g.setImage(name, b); this.dirty = true; }
  get base() { return this.m.world ? 'world' : 'lite'; }                       // the most detailed shapes at hand: for taps and framing
  lod() { if (!this.m.world) return 'lite'; if (!this.m.lite) return 'world'; return this.cam.c.d < (this.tier > 1 ? .5 : 1.1) ? 'world' : 'lite'; }

  /* ---------- size ---------- */
  dpr() { return Math.min(window.devicePixelRatio || 1, [2.5, 2, 1.5, 1.15][this.tier] || 1); }
  fitCanvas() { const r = this.canvas.getBoundingClientRect(), W = r.width || innerWidth, H = r.height || innerHeight; if (W !== this.W || H !== this.H || this.g.dpr !== this.dpr()) { this.W = W; this.H = H; this.box = r; this.cam.resize(W, H); this.g.resize(W, H, this.dpr()); this.dirty = true; } }
  /* the part of the screen no panel covers; what is shown is framed inside it */
  setFree(rect, refit = true) {
    const o = this.free; if (o && Math.abs(o.x - rect.x) + Math.abs(o.y - rect.y) + Math.abs(o.w - rect.w) + Math.abs(o.h - rect.h) < 2) return; this.free = rect;
    if (refit && this.goal && !this.touchedSince) { if (this.cam.flight) this.cam.off = this.offFor(this.goal()); else this.go(this.goal, { settle: true }); }
    else if (!this.goal) this.cam.off = this.homeOff();
  }
  offFor(g) { return { x: g.ox || 0, y: g.oy || 0 }; }
  homeOff() { const f = this.free; return f ? { x: f.x + f.w / 2 - this.W / 2, y: clamp(f.y + f.h / 2 - this.H / 2, -this.H * .3, this.H * .1) } : { x: 0, y: 0 }; }
  area() { return this.free || { x: 0, y: 0, w: this.W, h: this.H }; }

  /* ---------- flights ---------- */
  /* goal is a function, so that the same view can be framed again when the panel or the screen changes size */
  go(goal, o = {}) {
    const g = goal(); this.goal = goal; this.touchedSince = false; this.cam.spin.on = false; this.dirty = true;
    if (this.reduced) { this.canvas.animate?.([{ opacity: .25 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); o.onland?.(); return this.cam.fly(g, { jump: true }); }
    return this.cam.fly(g, { fast: o.settle, onland: o.onland });
  }
  frame(points, at_, o) { return frame(points, at_, this.W, this.H, this.area(), o); }
  pointsOf(id) { const r = this.row.get(id), k = this.base, f = this.ix[k]?.get(id); return f === undefined ? [vec(r.f[0], r.f[1])] : framePoints(this.m[k], f, r.f); }

  home(o = {}) {
    this.sel = null; this.goal = null; this.up.to = 0; this.up2.to = 0; this.marks = []; this.path = null; this.restyle(); this.touched = performance.now() - 2500; this.cam.off = this.homeOff(); const c = this.cam.c, H = homeD(this.W, this.H);
    if (o.stay && c.d > H * .5) return Promise.resolve(); const g = { lon: c.lon, lat: clamp(c.lat, -32, 38), d: H, ox: this.cam.off.x, oy: this.cam.off.y }; this.dirty = true; return this.cam.fly(g, { jump: this.reduced });
  }
  /* a country: fly, then it rises */
  select(id) {
    const r = this.row.get(id), same = this.sel?.id === id && !this.sel.unit; if (!same) { this.up.x *= this.sel?.id === id ? 1 : 0; this.up.v = 0; if (this.sel?.id !== id) this.up.to = 0; }
    this.sel = { id }; this.up2.to = 0; this.marks = (r.cap || []).filter(c => c.p).map(c => ({ v: vec(...c.p), text: c[this.lang] })); this.restyle(); this.dots();
    const goal = () => this.frame(this.pointsOf(id), [r.f[0], r.f[1]]); return this.go(goal, { onland: () => { if (this.sel?.id === id) this.up.to = 1; } });
  }
  /* a subdivision of the selected country */
  selectUnit(u) {
    const id = this.sel.id; this.up2.x = 0; this.up2.v = 0; this.up2.to = 0; this.sel = { id, unit: u.c }; this.up.to = 1; this.marks = (u.cap || []).filter(c => c.p).map(c => ({ v: vec(...c.p), text: c[this.lang] || c.fr || c.en })); this.restyle(); this.dots();
    const goal = () => { const f = this.ix.sub?.get(u.c); return this.frame(f === undefined ? [vec(u.f[0], u.f[1])] : framePoints(this.m.sub, f, u.f), [u.f[0], u.f[1]], { pad: .16 }); };
    return this.go(goal, { onland: () => { if (this.sel?.unit === u.c) this.up2.to = 1; } });
  }
  setSub(sub) {                                                     // { mesh, units: Map code → unit, id } or null
    if (!sub) { this.subOut = true; this.dirty = true; return; }
    this.subOut = false; if (this.sub?.mesh !== sub.mesh) { this.subA = 0; this.sub = sub; this.add('sub', sub.mesh); } this.sub = sub; this.restyle(true); this.dirty = true;
  }
  /* true-scale: the outline of a slid over b (a rigid turn of the sphere) */
  compare(a, b) {
    const A = this.row.get(a), B = this.row.get(b), k = this.base, src = this.m[k], f = this.ix[k].get(a), mini = subset(src, f, A.f, 50); this.m.over = mini; this.g.setMesh('over', mini);
    const from = [A.l[0], A.l[1]], a0 = [A.f[0], A.f[1]], pa = framePoints(src, f, A.f), b0 = [B.f[0], B.f[1]]; void from;
    this.over = { id: a, on: b, from: a0, at: b0.slice(), M: carry(a0, b0), pa }; this.overA = 0; this.sel = { id: b }; this.up2.to = 0; this.up.to = 0; this.marks = []; this.restyle(); this.dots();
    return this.go(() => this.frame([...this.pointsOf(b), ...pa.map(p => apply(this.over.M, p))], b0, { pad: .05 }), {});
  }
  endCompare() { this.over = null; this.g.drop('over'); delete this.m.over; this.dirty = true; }

  /* ---------- quiz ---------- */
  setAsk(o) { this.ask = o; this.path = null; this.g.setPath([]); this.restyle(); this.dots(); if (!o) this.paints.clear(); this.labels.clear(); this.dirty = true; }
  paint(id, c) { if (c) this.paints.set(id, c); else this.paints.delete(id); this.restyle(); }
  clearPaint() { this.paints.clear(); this.path = null; this.g.setPath([]); this.pin = null; this.restyle(); this.dots(); }
  /* the line from where the finger landed to the right answer, both in view */
  measure(from, id, near) {
    const a = vec(...from), b = vec(...near), n = 48; this.g.setPath(angle(a, b) < 1e-5 ? [] : Array.from({ length: n + 1 }, (_, i) => slerp(a, b, i / n))); this.path = true; this.pin = a; this.dots();
    const r = this.row.get(id), mid = lonlat(slerp(a, vec(r.f[0], r.f[1]), .5)); return this.go(() => this.frame([a, ...this.pointsOf(id)], mid, { pad: .12, max: homeD(this.W, this.H), min: .02 }));
  }
  /* the nearest point of a country to a place, as lon/lat */
  nearest(id, lon, lat) { const k = this.base, m = this.m[k], f = this.ix[k].get(id), p = vec(lon, lat); let best = -2, q = null; for (let i = m.outr[2 * f], e = i + m.outr[2 * f + 1]; i < e; i++) { const d = m.out[6 * i] * p[0] + m.out[6 * i + 1] * p[1] + m.out[6 * i + 2] * p[2]; if (d > best) { best = d; q = [m.out[6 * i], m.out[6 * i + 1], m.out[6 * i + 2]]; } } return lonlat(q); }
  kmTo(id, lon, lat) { const k = this.base; return kmTo(this.m[k], this.ix[k].get(id), lon, lat); }

  /* ---------- colours ---------- */
  restyle(now) {
    for (const k of ['lite', 'world', 'sub']) {
      const T = this.tint[k], m = this.m[k]; if (!T || !m) continue;
      m.ids.forEach((id, i) => {
        let c, lamp = 0;
        if (k === 'sub') { c = SUBPAL[(m.tint[i] - 1) % SUBPAL.length]; const p = this.paints.get('u:' + id); if (p) { c = p; lamp = .9; } else if (this.sel?.unit) { if (this.sel.unit === id) { c = chosen(c); lamp = 1; } else { c = mixc(dim(c), c, .08).map(x => x * .7); lamp = .45; } } else { c = this.ask?.units ? mixc(dim(c), c, .12) : bright(c); lamp = this.ask?.units ? .55 : .9; } }
        else {
          const r = this.row.get(id); c = r ? PAL[(r.m - 1) % 7] : PAL[0]; const p = this.paints.get(id), hot = this.sel?.id === id;
          if (p) { c = p; lamp = .9; } else if (this.over) { c = hot ? chosen(c) : dim(c); lamp = hot ? .8 : 0; } else if (this.sel) { c = hot ? chosen(c) : dim(c); lamp = hot ? .9 : 0; } else if (this.ask) lamp = .42;
        }
        T.to[4 * i] = c[0]; T.to[4 * i + 1] = c[1]; T.to[4 * i + 2] = c[2]; T.to[4 * i + 3] = lamp;
      });
      if (now && T.live) { let zero = true; for (let i = 0; i < T.cur.length && zero; i++) if (T.cur[i]) zero = false; if (zero) T.cur.set(T.to); } T.live = true;
    }
    this.dirty = true;
  }
  fade(dt) {
    let busy = false; const k = 1 - Math.exp(-dt / 170);
    for (const key in this.tint) { const T = this.tint[key]; if (!T.live) continue; let d = 0; for (let i = 0; i < T.cur.length; i++) { const x = T.to[i] - T.cur[i]; T.cur[i] += x * k; d = Math.max(d, Math.abs(x)); } if (d < .003) { T.cur.set(T.to); T.live = false; } this.g.setTints(key, T.cur); busy = true; }
    return busy;
  }
  /* countries too small to see at this height are drawn as a dot, as long as dots stay apart */
  dots() {
    const v = this.cam.view(), px = v.f / v.d * RAD, out = [], list = []; this.dotAt = this.cam.c.d; this.micro = []; const pool = this.ask?.pool;
    if (!this.hideDots) for (const r of this.bySize()) {
      const land = r.land * px, hot = this.sel?.id === r.id; if (land > (r.solid ? 4.5 : 9) || (pool && !pool.has(r.id)) || r.k === 'x' || (hot && r.f[2] * px > 24)) continue; const p = r.spot, sep = 13 / px * RAD;
      if (list.some(q => dot(q, p) > Math.cos(sep))) continue; list.push(p); const c = this.paints.get(r.id) || (hot ? MAGENTA : PAL[(r.m - 1) % 7]), low = this.sel && !hot && !this.paints.get(r.id); this.micro.push({ id: r.id, v: p }); out.push({ v: p, r: hot ? 5.5 : 3.6, c: [...(low ? mixc(c, SLATE, .5) : c), low ? .55 : .95] });
    }
    this.g.setDots('micro', out); this.g.setDots('marks', this.marks.map(m => ({ v: m.v, r: 4.4, c: [1, 1, 1, 1] }))); this.g.setDots('pin', this.pin ? [{ v: this.pin, r: 5, c: [1, .77, .42, 1] }] : []);
  }

  /* ---------- drawing ---------- */
  /* what is chosen: light spilling out from its edge, soft and wide, then close and bright. The shape itself is drawn over it */
  halo(key, f, c, a, lift, ground) { if (ground !== undefined) this.g.land(key, f, { lift: ground, plain: true, flat: [.02, .03, .06, 0], alpha: .72 }); this.g.outline(key, f, [...c, .50 * a], 64, { glow: true, lift }); this.g.outline(key, f, [...c, a], 24, { glow: true, lift }); }
  /* the quiz speaks the same language: an answer glows in its own colour */
  answers(k, sub, h) {
    for (const [id, c] of this.paints) {
      const u = id.startsWith('u:'), key = u ? 'sub' : k, f = u ? (sub ? this.ix.sub.get(id.slice(2)) : undefined) : this.ix[k].get(id); if (f === undefined || id === this.sel?.id) continue;
      const lift = u ? h : 0, a = u ? this.subA : 1; this.halo(key, f, c, u ? a * .55 : a, lift); this.g.land(key, f, { lift, alpha: a }); this.g.outline(key, f, [...mixc(c, [1, 1, 1], .72), .95 * a], u ? 1.4 : 2, { lift });
    }
  }
  draw() {
    const g = this.g, c = this.cam.c, v = this.cam.view(), close = 1 - smooth(.03, .9, c.d), lift = liftOf(c.d), k = this.lod(); this.v = v;
    g.begin(v, { sun: sunVec(this.clock()), night: this.ask ? .55 : 1 - .5 * close - .42 * (1 - smooth(.02, .16, c.d)), relief: smooth(.02, .22, c.d) * .85 + .15, city: (1 - .45 * close) * (1 - .5 * this.focus) });
    g.sky(this.reduced === 'plain' ? 0 : 1 - .5 * close);
    const coast = [.05, .09, .14, .62], coastN = [.36, .52, .68, .42], bord = [.13, .13, .16, .55], bordN = [.42, .55, .70, .30];
    g.land(k); g.borders(k, 0, coast, 1, { night: coastN }); g.borders(k, 1, bord, .9, { night: bordN });
    const id = this.sel?.id, f = id === undefined ? undefined : this.ix[k].get(id), sub = this.sub && this.subA > .003 && this.m.sub, h = this.up.x * lift, G = this.up.x;
    if (f !== undefined && !this.over) {
      this.halo(k, f, MAGENTA, Math.min(1, .35 + .65 * G) * (this.sel.unit ? .45 : 1), h, 0);
      if (!sub || this.subA < .999) g.land(k, f, { lift: h });
    }
    if (sub) {
      if (this.sub.id !== id) { /* on its way out */ }
      g.land('sub', -1, { lift: h, alpha: this.subA }); g.borders('sub', 1, [.10, .11, .15, .62 * this.subA], c.d < .1 ? 1.3 : 1, { lift: h });
      const u = this.sel?.unit && this.ix.sub.get(this.sel.unit); if (u !== undefined && u !== null && this.sel?.unit) {
        const h2 = h + this.up2.x * lift, q = Math.min(1, .3 + .7 * this.up2.x); this.halo('sub', u, MAGENTA, q, h2, h); g.land('sub', u, { lift: h2 }); g.outline('sub', u, EDGE, 2, { lift: h2 });
      }
    }
    if (f !== undefined && !this.over) g.outline(k, f, this.sel.unit ? [1, .97, .92, .35] : EDGE, this.sel.unit ? 1 : 2, { lift: h });
    this.answers(k, sub, h);
    if (this.over) {
      if (f !== undefined) g.outline(k, f, [1, .97, .92, .9], 1.5);
      const O = this.over, a = this.overA, H = lift * .55 * a; g.outline('over', 0, [...MAGENTA, .55 * a], 20, { M: O.M, glow: true, lift: H }); g.land('over', 0, { M: O.M, lift: H, plain: true, flat: [...MAGENTA, 1], alpha: .40 * a }); g.outline('over', 0, [1, .62, .80, a], 2, { M: O.M, lift: H });
    }
    if (this.path) { g.drawPath([1, .77, .42, .55], 9, { glow: true, lift: .001 }); g.gl.blendEquation(g.gl.FUNC_ADD); g.drawPath([1, .80, .50, 1], 1.8, { lift: .001 }); }
    g.points('micro'); g.points('pin'); if (this.marks.length && !this.over) g.points('marks', h + (this.sel?.unit ? this.up2.x * lift : 0));
  }
  loop(now) {
    requestAnimationFrame(this.loop); if (document.hidden || this.lost) return; const dt = this.prev ? now - this.prev : 16; this.prev = now;
    if (!this.m.lite && !this.m.world) { if (this.dirty) { this.dirty = false; this.cam.update(dt); this.v = this.cam.view(); this.g.begin(this.v, { sun: sunVec(this.clock()), night: 1 }); this.g.sky(1); } return; }
    if (!this.reduced) this.cam.spin.on = !this.sel && !this.ask && !this.quiet && !this.over && now - this.touched > 7000;
    const s = Math.min(dt, 60) / 1000; let busy = this.cam.update(dt);
    if (this.up.busy) { this.up.step(s); busy = true; } if (this.up2.busy) { this.up2.step(s); busy = true; }
    if (this.sub) { const to = this.subOut || this.sub.id !== this.sel?.id ? 0 : this.cam.progress > .5 || this.sel?.unit ? 1 : this.subA; if (Math.abs(to - this.subA) > .001) { this.subA += Math.sign(to - this.subA) * Math.min(Math.abs(to - this.subA), s / (to ? .42 : .22)); busy = true; } else if (!to && this.subOut) { this.sub = null; this.g.drop('sub'); delete this.m.sub; delete this.tint.sub; } }
    if (this.over && this.overA < 1 && this.cam.progress > .45) { this.overA = Math.min(1, this.overA + s / .5); busy = true; }
    const foc = this.sel ? 1 : 0; if (this.focus !== foc) { this.focus += (foc - this.focus) * (1 - Math.exp(-dt / 200)); if (Math.abs(foc - this.focus) < .004) this.focus = foc; busy = true; }
    if (this.fade(dt)) busy = true; if (this.dotAt && Math.abs(Math.log(this.cam.c.d / this.dotAt)) > .06) this.dots();
    if (now - (this.sunAt || 0) > 15000) { this.sunAt = now; busy = true; }
    const lab = this.labels.busy; if (!busy && !this.dirty && !lab) { if (this.wasBusy) { this.wasBusy = false; this.nameThings(); } return; }
    this.wasBusy = true; this.dirty = false; this.draw(); if (this.onFirst) { this.onFirst(); this.onFirst = null; }
    if (now - (this.namedAt || 0) > (this.cam.flight ? 240 : 170)) this.nameThings(now); else this.labels.place(this.v);
    this.pace(dt, busy);
  }
  /* slower than 50 frames a second for a while: draw fewer pixels, then simpler shapes, rather than stutter */
  pace(dt, busy) { if (!busy || dt > 120) { this.slow = 0; return; } this.ema += (dt - this.ema) * .08; this.slow = this.ema > 21 ? this.slow + 1 : Math.max(0, this.slow - 2); if (this.slow > 45 && this.tier < 3 && !this.noTier) { this.tier++; this.slow = 0; this.ema = 16; this.fitCanvas(); this.onTier?.(this.tier); } }

  nameThings(now = performance.now()) {
    this.namedAt = now; const v = this.v || this.cam.view(), a = this.area(), items = [], px = v.f / v.d * RAD, h = this.up.x * liftOf(this.cam.c.d), L = this.lang, sun = sunVec(this.clock()); if (this.ask && !this.ask.marks) { this.labels.choose([], v, 0, a); return; }
    const serif = 'Marcellus, serif', sans = 'Archivo, sans-serif', sel = this.sel, sub = this.sub && this.subA > .5 && this.sub.id === sel?.id;
    for (const m of this.marks) items.push({ key: 'm:' + m.text, text: m.text, v: m.v, lift: h + (sel?.unit ? this.up2.x * liftOf(this.cam.c.d) : 0), cls: 'cap', size: 13, font: sans, weight: 650, dy: 17 });
    if (this.ask) { this.labels.choose(items, v, 4, a); return; }
    if (sub) for (const u of this.sub.big || (this.sub.big = [...this.sub.list].sort((x, y) => sizeOf(y) - sizeOf(x)))) { const r = Math.max(u.lr || 0, u.f[2]) * px, hot = sel.unit === u.c; if (r < 7 || hot) continue; const name = u.n[L] || u.n.en, wide = !this.sub.codes && this.labels.width(name, `600 12px ${sans}`) < r * 1.75; items.push({ key: 'u:' + u.c, text: wide ? name : u.c, v: vec(...(u.l || u.f)), lift: h, cls: (wide ? 'un' : 'un code') + (sel.unit ? ' low' : ''), size: wide ? 12 : clamp(r * .62, 10, 15), font: sans, weight: wide ? 600 : 650, room: r * 2.1 }); }
    if (!this.over) for (const r of this.byArea || (this.byArea = [...this.rows].filter(r => r.k !== 'x').sort((x, y) => y.land - x.land))) { const R = r.f[2] * px; if (R < 9) continue; if (sel?.id === r.id) continue; items.push({ key: 'c:' + r.id, text: r.s?.[L] || r.n[L], v: vec(...r.l), cls: (sel ? 'co low' : 'co') + (!sel && r.solid && dot(vec(...r.l), sun) > .12 ? ' day' : ''), size: clamp(9.5 + R * .035, 11, 17), font: serif, room: R * 1.9 }); }
    this.labels.choose(items, v, this.W < 700 ? (sub ? 60 : 18) : (sub ? 110 : 34), a);
  }

  /* rows from large to small, sovereign states first, with what a dot or a name needs: the size of the land itself (degrees),
     whether it is one body of land or scattered islands, and where the dot goes (scattered islands: at the capital) */
  bySize() {
    return this.sized || (this.sized = [...this.rows].sort((a, b) => (a.k === 't' || a.k === 'x') - (b.k === 't' || b.k === 'x') || b.f[2] - a.f[2]).map(r => {
      const R = r.area ? Math.sqrt(r.area[0] / Math.PI) / 111 : r.f[2]; r.solid = R > .47 * r.f[2]; r.land = Math.min(R, r.f[2]); r.spot = r.solid ? vec(r.f[0], r.f[1]) : vec(...(r.cap?.[0]?.p || r.l)); return r;
    }));
  }

  /* ---------- the finger ---------- */
  pick(x, y, reach = 1) {
    const v = this.cam.view(), p = unproject(v, x, y); if (!p) return null; const [lon, lat] = lonlat(p), pt = { lon, lat }, one = this.pick1(v, lon, lat, x, y, reach); return { ...pt, ...(one || {}) };
  }
  pick1(v, lon, lat, x, y, reach) {
    const kpp = v.d / v.f * 6371, L = this.up.x * liftOf(v.d);
    if (this.sub && this.subA > .4 && this.sub.id === (this.sel?.id ?? this.sub.id)) {
      const lp = L > 0 ? unprojectAt(v, x, y, 1 + L) : null, q = lp ? lonlat(lp) : [lon, lat], f = at(this.m.sub, q[0], q[1]); if (f >= 0) return { id: this.sub.id, unit: this.m.sub.ids[f] };
      let b = 16 * reach * kpp, hit = null; for (const u of this.sub.list) { const o = angle(vec(u.f[0], u.f[1]), vec(q[0], q[1])) * 6371; if (o - u.f[2] * 111 < b) { b = o - u.f[2] * 111; hit = u.c; } } if (hit) return { id: this.sub.id, unit: hit };
    }
    const k = this.base, m = this.m[k], f = at(m, lon, lat), exact = f >= 0 ? m.ids[f] : null; let dotHit = null, dd = 24 * reach;
    for (const q of this.micro || []) { const s = project(v, q.v); if (!s[2]) continue; const o = Math.hypot(s[0] - x, s[1] - y); if (o < dd) { dd = o; dotHit = q.id; } }
    const size = id => { const r = this.row.get(id); return r ? r.land * v.f / v.d * RAD : 0; };
    if (exact && size(exact) < 9) return { id: exact }; if (dotHit && (!exact || dd < 11 || dotHit === exact)) return { id: dotHit };
    /* small ones win a near miss: over a far larger neighbour within 9 px of their border, at sea within a fingertip */
    const here = vec(lon, lat), max = (exact ? 9 : 16) * reach * kpp, big = exact ? size(exact) : 1e9; let best = max, id = null;
    for (let i = 0; i < m.ids.length; i++) { const c = 4 * i, r = this.row.get(m.ids[i]); if (i === f || !r || r.k === 'x' || (exact && size(r.id) * 3.5 > Math.min(big, 90))) continue; if (m.caps[c + 3] < 3 && angle(here, [m.caps[c], m.caps[c + 1], m.caps[c + 2]]) > m.caps[c + 3] + best / 6371) continue; const o = kmTo(m, i, lon, lat); if (o < best) { best = o; id = m.ids[i]; } }
    if (id) return { id }; if (exact) return { id: exact };
    /* between the islands of an archipelago */
    let hit = null; for (const r of this.rows) if (!r.solid && r.k !== 'x' && r.f[2] * v.f / v.d * RAD < 220 && angle(here, vec(r.f[0], r.f[1])) < r.f[2] * RAD && (!hit || r.f[2] < hit.f[2])) hit = r; return hit ? { id: hit.id } : null;
  }
  /* the point of the outline's own shape under a finger, or null; a small outline may be caught just beside its edge */
  onOver(x, y, reach = 1) { if (!this.over) return null; const v = this.cam.view(), p = unproject(v, x, y); if (!p) return null; const M = this.over.M, q = [dot([M[0], M[1], M[2]], p), dot([M[3], M[4], M[5]], p), dot([M[6], M[7], M[8]], p)], l = lonlat(q); return inside(this.m.over, 0, l[0], l[1]) || kmTo(this.m.over, 0, l[0], l[1]) < 20 * reach * kmPerPx(v) ? q : null; }
  input() {
    const el = this.canvas, P = new Map(); let pinch = null, moved = 0, t0 = 0, last = 0, over = null, grip = null, multi = false; const XY = e => [e.clientX - (this.box?.left || 0), e.clientY - (this.box?.top || 0)];
    const touch = () => { this.touched = performance.now(); this.dirty = true; };
    el.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button) return; el.setPointerCapture?.(e.pointerId); const [x, y] = XY(e); P.set(e.pointerId, { x, y, t: e.timeStamp, sx: x, sy: y }); touch(); this.onTouch?.();
      if (P.size === 1) { moved = 0; multi = false; t0 = last = e.timeStamp; grip = this.onOver(x, y, e.pointerType === 'mouse' ? .4 : 1); over = grip ? this.over : null; this.flying = !!this.cam.flight; this.cam.grab(); } else if (P.size === 2) { multi = true; over = null; const [a, b] = [...P.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
    });
    el.addEventListener('pointermove', e => {
      const p = P.get(e.pointerId); if (!p) return; const [x, y] = XY(e), dx = x - p.x, dy = y - p.y; touch();
      if (P.size === 1) {
        moved = Math.max(moved, Math.hypot(x - p.sx, y - p.sy)); const slop = e.pointerType === 'mouse' ? 4 : 9; if (moved < slop && !p.go) return; if (!p.go) { p.go = true; p.x = x; p.y = y; last = e.timeStamp; if (!over) this.touchedSince = true; return; }
        if (over) { const q = unproject(this.cam.view(), x, y); if (q) { over.at = slide(over.from, over.at, grip, q); over.M = carry(over.from, over.at); } }
        else this.cam.drag(dx, dy, e.timeStamp - last); last = e.timeStamp;
      } else if (P.size === 2) {
        p.x = x; p.y = y; const [a, b] = [...P.values()], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2; this.touchedSince = true;
        if (pinch.d > 8 && d > 8) this.cam.zoom(pinch.d / d, cx, cy); this.cam.drag(cx - pinch.x, cy - pinch.y, 16); pinch = { d, x: cx, y: cy };
      }
      p.x = x; p.y = y;
    });
    const end = e => {
      const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); touch(); if (P.size) { const q = [...P.values()][0]; q.go = true; last = e.timeStamp; this.cam.vel = { lon: 0, lat: 0, z: 0 }; return; }
      this.cam.release(over ? 1e3 : e.timeStamp - last); if (!over) { if (multi) this.cam.vel = { lon: 0, lat: 0, z: 0 }; }
      if (e.type === 'pointerup' && !p.go && !multi && e.timeStamp - t0 < 600) { const hit = this.pick(p.sx, p.sy, e.pointerType === 'mouse' ? .6 : 1); this.onPick?.(hit, { x: p.sx, y: p.sy }); } over = null;
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('wheel', e => { e.preventDefault(); touch(); this.touchedSince = true; const [x, y] = XY(e); this.cam.wheel(Math.exp(clamp(e.deltaY * (e.deltaMode ? 24 : 1), -240, 240) * (e.ctrlKey ? .01 : .0017)), x, y); }, { passive: false });
    window.addEventListener('resize', () => { this.fitCanvas(); this.namedAt = 0; });
  }
  nudge(k) { this.touched = performance.now(); this.touchedSince = true; const a = this.area(); this.cam.wheel(k, a.x + a.w / 2, a.y + a.h / 2); this.dirty = true; }
}
/* the point of a sphere of radius r under a pixel */
function unprojectAt(v, x, y, r) { const w = { ...v, eye: v.eye.map(e => e / r), d: v.d }; const p = unproject(w, x, y); return p; }
/* one country's shape on its own, without the parts farther than `deg` from its heart (France without Guiana, the USA with Alaska) */
export function subset(m, f, circle, deg) {
  const c = vec(circle[0], circle[1]), lim = Math.cos(Math.max(deg, circle[2] + 1) * RAD), near = (a, i) => a[i] * c[0] + a[i + 1] * c[1] + a[i + 2] * c[2] >= lim, idx = [], out = [], map = new Map(), pos = [];
  const v = i => { let n = map.get(i); if (n === undefined) { n = pos.length / 3; pos.push(m.pos[3 * i], m.pos[3 * i + 1], m.pos[3 * i + 2]); map.set(i, n); } return n; };
  for (let i = m.tri[2 * f], e = i + m.tri[2 * f + 1]; i < e; i += 3) { const t = [m.idx[i], m.idx[i + 1], m.idx[i + 2]]; if (t.every(k => near(m.pos, 3 * k))) idx.push(...t.map(v)); }
  for (let i = m.outr[2 * f], e = i + m.outr[2 * f + 1]; i < e; i++) if (near(m.out, 6 * i) && near(m.out, 6 * i + 3)) for (let k = 0; k < 6; k++) out.push(m.out[6 * i + k]);
  const p0 = m.fs[f], p1 = m.fs[f + 1], r0 = m.ps[p0], r1 = m.ps[p1], a = m.rs[r0], b = m.rs[r1];
  return { ids: [m.ids[f]], tint: new Uint8Array([1]), pos: Float32Array.from(pos), fid: new Uint16Array(pos.length / 3), idx: Uint32Array.from(idx), tri: Uint32Array.from([0, idx.length]), out: Float32Array.from(out), outr: Uint32Array.from([0, out.length / 6]), line: new Float32Array(0), chunks: [], caps: m.caps.slice(4 * f, 4 * f + 4), ll: m.ll.slice(2 * a, 2 * b), rs: m.rs.slice(r0, r1 + 1).map(x => x - a), ps: m.ps.slice(p0, p1 + 1).map(x => x - r0), fs: Uint32Array.from([0, p1 - p0]) };
}
