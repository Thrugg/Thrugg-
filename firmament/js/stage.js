/* Firmament — the stage: the globe, the camera and the finger put together. The interface tells it which stars there are and
   what to light; it answers with onPick. It draws only when something moves. */
import { Globe } from './globe.js';
import { Camera } from './camera.js';
import { Labels } from './labels.js';
import { frame, centre, project, unproject, homeD, round } from './view.js';
import { RAD, vec, lonlat, angle, clamp, slerp, smooth, dot, norm } from './math.js';
import { build, lines } from './mesh.js';

export const TURQ = [.21, .79, .71, 1], BONE = [.957, .906, .824, 1], GOLD = [1, .85, .60, 1], INK = [.078, .050, .043, 1];
const KM = 6371, falloff = a => 1 - smooth(.25, 1.35, a);
/* the size of a star, in pixels, by tier: a glance tells how much there is behind it */
const SIZE = { 1: 15.5, 2: 11.5, 3: 6.2 }, SHAPE = { 1: 0, 2: 1, 3: 2 };
export const placeVec = at => vec(at[1], at[0]);
/* a ring of points at `km` around a place, to frame a region */
export function around(at, km, n = 10) { const a = at[0] * RAD, o = at[1] * RAD, d = km / KM; return Array.from({ length: n }, (_, i) => { const b = i / n * 2 * Math.PI, la = Math.asin(Math.sin(a) * Math.cos(d) + Math.cos(a) * Math.sin(d) * Math.cos(b)); return vec((o + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(a), Math.cos(d) - Math.sin(a) * Math.sin(la))) / RAD, la / RAD); }); }

/* The browser can take the graphics away at any moment (little memory, a page left in the background). Without them only the red
   ground of the page is left, so this never waits for long: after `ms` without graphics and `tries` attempts, 'wait' a little for
   the browser to give them back, 'renew' the globe on a fresh canvas, or 'flat': give up, and the flat map takes its place */
const WAITS = [500, 2000, 5000];
export const mend = (ms, tries) => tries >= WAITS.length ? 'flat' : ms >= WAITS[tries] ? 'renew' : 'wait';

export class Stage {
  constructor({ canvas, labels, onPick, onTouch, reduced, tier = 0 }) {
    this.canvas = canvas; this.g = new Globe(canvas); this.cam = new Camera(); this.labels = new Labels(labels); this.onPick = onPick; this.onTouch = onTouch; this.reduced = reduced; this.tier = tier;
    this.places = []; this.show = new Set([1, 2, 3]); this.sel = null; this.lamps = []; this.dim = 0; this.trip = null; this.touched = -1e9; this.dirty = true; this.slow = 0; this.ema = 16; this.lang = 0; this.free = null; this.stars = []; this.pop = 1;
    this.attach(canvas); this.fitCanvas(); if (reduced) this.cam.spin.on = false; this.tries = 0; this.losses = 0; this.mended = -1e9; window.addEventListener('resize', () => { this.fitCanvas(); this.namedAt = 0; });
    this.loop = this.loop.bind(this); requestAnimationFrame(this.loop); document.addEventListener('visibilitychange', () => { if (!document.hidden) { this.prev = 0; this.dirty = true; } });
  }

  /* ---------- losing the graphics, and getting them back ---------- */
  attach(el) {
    this.input(el); el.addEventListener('webglcontextlost', e => { e.preventDefault(); if (el === this.canvas) this.drop(); });
    el.addEventListener('webglcontextrestored', () => { if (el !== this.canvas || !this.lost) return; try { Object.assign(this.g, { meshes: {}, lines: {}, tex: {}, paths: {} }); this.g.init(); if (!this.g.gl.isContextLost()) this.refill(); } catch (e) { /* mend() goes on trying */ } });
  }
  /* the names go with the globe: they would hang in the air */
  drop() { if (this.lost || this.over) return; this.lost = true; this.lostAt = performance.now(); /* again within seconds: draw it lighter, and after five times stop trying */ const soon = this.lostAt - this.mended < 20000; this.losses = soon ? this.losses + 1 : 1; this.tries = this.losses > 5 ? WAITS.length : 0; if (soon && this.tier < 3) this.onTier?.(++this.tier); this.labels.root.hidden = true; }
  refill() { this.lost = false; this.mended = performance.now(); this.labels.root.hidden = false; if (this.land) this.upload(); if (this.relief) this.g.setImage('relief', this.relief); this.glow(); this.restar(); if (this.trip) this.route(); this.dirty = true; }
  renew() {
    const old = this.canvas, el = old.cloneNode(false); this.tries++; try { const g = new Globe(el); if (g.gl.isContextLost()) return; this.g = g; } catch (e) { return; }
    const had = document.activeElement === old; old.replaceWith(el); this.canvas = el; this.attach(el); this.g.resize(this.W, this.H, this.dpr()); this.refill(); if (had) el.focus({ preventScroll: true });
  }

  /* ---------- loading ---------- */
  async load(url, step = () => { }) {
    /* fetched here, so that the page's preload is used; unpacked and cut in the worker, or here if there is none */
    const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); const text = await r.text(); let out; step(.62);
    try { out = await new Promise((ok, no) => { const w = new Worker(new URL('worker.js', import.meta.url), { type: 'module' }), end = f => v => { w.terminate(); f(v); }; w.onmessage = e => e.data.error ? end(no)(new Error(e.data.error)) : end(ok)(e.data.out); w.onerror = () => end(no)(new Error('worker')); w.postMessage(text); }); }
    catch (e) { const t = JSON.parse(text); out = { land: build(t, 'land'), rivers: lines(t, 'rivers') }; }
    this.land = out; step(.88); this.upload(); this.dirty = true;
  }
  upload() { this.g.setMesh('land', this.land.land); this.g.setLines('rivers', this.land.rivers); }
  async image(url) { const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); this.relief = b; this.g.setImage('relief', b); this.dirty = true; }

  /* ---------- what there is: { key, tier, at: [lat, lon], n: [en, fr], spots: [[lat, lon, km]…] } ---------- */
  setPlaces(list) { this.places = list.map(p => ({ ...p, v: placeVec(p.at) })); this.glow(); this.restar(); this.dirty = true; }
  /* a quiz asks for a place: no star, no name, no light on the land gives it away; only what is chosen shows */
  blind(on) { if (!!this.hidden === !!on) return; this.hidden = !!on; this.glow(); this.restar(); }
  setShow(tiers) { this.show = new Set(tiers); this.glow(); this.restar(); this.dirty = true; }
  /* the light over everything covered, as a small map of the world; on the timeline, over what is alive in that year */
  glow() {
    const age = this.lit?.light, Z = age ? 1 : 2, W = 360 * Z, H = 180 * Z, px = new Uint8Array(W * H); this.dirty = true;
    for (const p of this.places) if (this.hidden ? false : age ? age.get(p.key) : this.show.has(p.tier)) for (const [la, lo, r] of p.spots || [[...p.at, 210]]) {
      const c = vec(lo, la), R = r / KM, up = R * 1.35 / RAD, k = age ? age.get(p.key) : p.tier === 3 ? .55 : 1, y0 = Math.max(0, Math.floor((90 - la - up) * Z)), y1 = Math.min(H - 1, Math.ceil((90 - la + up) * Z));
      for (let y = y0; y <= y1; y++) { const lat = 90 - (y + .5) / Z, w = Math.min(180, up / Math.max(.02, Math.cos(lat * RAD))), x0 = Math.floor((lo - w + 180) * Z), x1 = Math.ceil((lo + w + 180) * Z); for (let x = x0; x <= x1 && x < x0 + W; x++) { const X = (x % W + W) % W, a = Math.hypot(...vec((X + .5) / Z - 180, lat).map((q, i) => q - c[i])) / R, f = 255 * k * falloff(a); if (f > px[y * W + X]) px[y * W + X] = f; } }
    }
    this.g.setGlow(W, H, px);
  }
  /* lamps over the chosen region, faded in; those of the last choice fade out */
  lightUp(spots) { for (const l of this.lamps) l.to = 0; for (const [la, lo, r] of (spots || []).slice(0, 14)) this.lamps.push({ v: vec(lo, la), r: r / KM, a: 0, to: 1 }); this.dirty = true; }

  /* ---------- size ---------- */
  dpr() { return Math.min(window.devicePixelRatio || 1, [2.5, 2, 1.5, 1.15][this.tier] || 1); }
  fitCanvas() { const r = this.canvas.getBoundingClientRect(), W = r.width || innerWidth, H = r.height || innerHeight; if (W !== this.W || H !== this.H || this.g.dpr !== this.dpr()) { this.W = W; this.H = H; this.box = r; this.cam.resize(W, H); this.g.resize(W, H, this.dpr()); this.dirty = true; } }
  /* the part of the screen no panel covers; what is shown is framed inside it */
  setFree(rect, refit = true) {
    const o = this.free; if (o && Math.abs(o.x - rect.x) + Math.abs(o.y - rect.y) + Math.abs(o.w - rect.w) + Math.abs(o.h - rect.h) < 2) return; this.free = rect;
    if (refit && this.goal && !this.touchedSince) { if (this.cam.flight) { const g = this.goal(); this.cam.off = { x: g.ox || 0, y: g.oy || 0 }; } else this.go(this.goal, { settle: true }); }
    else if (!this.goal) this.cam.off = this.homeOff();
  }
  homeOff() { const f = this.free; return f ? { x: f.x + f.w / 2 - this.W / 2, y: clamp(f.y + f.h / 2 - this.H / 2, -this.H * .3, this.H * .1) } : { x: 0, y: 0 }; }
  area() { return this.free || { x: 0, y: 0, w: this.W, h: this.H }; }
  /* where the globe is on the screen: its middle and its radius, for the sky that opens out of it */
  disc() { const c = this.cam.c; return { x: this.W / 2 + c.ox, y: this.H / 2 + c.oy, r: this.cam.view().f / Math.sqrt((1 + c.d) ** 2 - 1) }; }

  /* ---------- flights ---------- */
  /* goal is a function, so that the same view can be framed again when the panel or the screen changes size */
  go(goal, o = {}) {
    const g = goal(); this.goal = goal; this.touchedSince = false; this.cam.spin.on = false; this.dirty = true;
    if (this.reduced || this.asleep) { if (!this.asleep) this.canvas.animate?.([{ opacity: .25 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); return this.cam.fly(g, { jump: true }); }
    return this.cam.fly(g, { fast: o.settle });
  }
  frame(points, at, o) { return frame(points, at, this.W, this.H, this.area(), { min: .1, ...o }); }
  /* look towards a place on the whole globe, unless it is already well in sight */
  face([lon, lat], o = {}) { const c = this.cam.c, v = this.cam.view(); this.toward = null; if (!o.always && round(v, vec(lon, lat)) < .5) return; this.dirty = true; this.cam.fly({ lon, lat: clamp(lat, -32, 38), d: c.d, ox: this.cam.off.x, oy: this.cam.off.y }, { jump: this.reduced || this.asleep }); }
  /* turn there slowly while something plays, until a finger takes the globe; null: stop */
  follow(to) { if (to && !this.toward) this.touchedSince = false; this.toward = to && !this.reduced && !this.touchedSince ? to : null; }
  drift(dt) { if (!this.toward) return false; if (this.touchedSince || this.cam.flight) { if (this.touchedSince) this.toward = null; return false; } const c = this.cam.c, k = 1 - Math.exp(-dt / 1100), top = .032 * dt, dl = ((this.toward[0] - c.lon + 540) % 360 + 360) % 360 - 180, db = clamp(this.toward[1], -32, 38) - c.lat; if (Math.abs(dl) + Math.abs(db) < .05) return false; c.lon += clamp(dl * k, -top, top); c.lat += clamp(db * k, -top, top); return true; }
  home(o = {}) {
    this.sel = null; this.goal = null; this.trip = null; this.lightUp([]); this.restar(); this.touched = performance.now() - 2500; this.cam.off = this.homeOff(); const c = this.cam.c, H = homeD(this.W, this.H);
    if (o.stay && c.d > H * .5 && !o.at) return Promise.resolve(); const g = { lon: o.at ? o.at[0] : c.lon, lat: clamp(o.at ? o.at[1] : c.lat, -32, 38), d: H, ox: this.cam.off.x, oy: this.cam.off.y }; this.dirty = true; return this.cam.fly(g, { jump: this.reduced || this.asleep });
  }
  /* a tradition or a creature: light its region and fly there. kin: other keys that stay bright */
  select(key, kin = []) {
    const P = this.places.filter(p => p.key === key); if (!P.length) return; this.trip = null; this.sel = { key, kin: new Set(kin) }; this.pop = 0; const spots = P.flatMap(p => p.spots || [[...p.at, 260]]); this.lightUp(spots); this.restar();
    /* one star: always in the middle, with the lands around it; what lies across an ocean (a diaspora) is lit but not framed */
    const c = P[0].v, near = spots.filter(s => angle(vec(s[1], s[0]), c) < (P.length > 1 ? .8 : .62)), pts = [c, ...near.flatMap(s => around(s, s[2]))], one = [P[0].at[1], P[0].at[0]]; if (P.length < 2) return this.go(() => centre(pts, one, this.W, this.H, this.area(), { pad: .06, min: .42 }));
    let m = [0, 0, 0]; for (const p of pts) m = m.map((x, i) => x + p[i]); const at = lonlat(norm(m)); return this.go(() => this.frame(pts, at, { pad: .1, min: .3 }));
  }

  /* one year of the timeline. light: key → 0 to 1; sub: key → [en, fr], the texts of that time; at: the chosen star. Only the stars
     change here, so it can follow a finger; glow() lights the land afterwards. null: back to the whole atlas */
  era(light, sub, at) { const was = this.lit; if (!light) this.toward = null; this.lit = light && { light, sub, at }; this.touched = performance.now(); this.restar(); if (!light && was || light && !was) this.glow(); }

  /* several traditions at once (a theme): their stars stay bright, their hearts are lit, the globe stays where it is */
  mark(keys) { this.trip = null; this.goal = null; this.sel = { key: null, kin: new Set(keys) }; this.lightUp(this.places.filter(p => this.sel.kin.has(p.key) && p.tier < 3).map(p => p.spots[0])); this.restar(); const c = this.cam.c, H = homeD(this.W, this.H); this.cam.off = this.homeOff(); if (c.d < H * .8) this.cam.fly({ lon: c.lon, lat: clamp(c.lat, -32, 38), d: H, ox: this.cam.off.x, oy: this.cam.off.y }, { jump: this.reduced }); this.dirty = true; }

  /* ---------- a journey: stops [{ at, n, c }] ---------- */
  journey(stops, i) {
    if (this.trip?.stops !== stops) { this.lightUp([]); this.trip = { stops, i: -1 }; } this.sel = null; this.trip.i = i; this.route(); this.restar();
    const S = stops.map((s, k) => ({ ...s, k })).filter(s => s.at), here = S.filter(s => s.k <= i).at(-1) || S[0], j = S.indexOf(here), pts = [S[j - 1], here, S[j + 1]].filter(Boolean), far = pts.filter(s => angle(placeVec(s.at), placeVec(here.at)) < .9);
    this.lightUp([[...here.at, 170]]); return this.go(() => this.frame(i < 0 ? S.map(s => placeVec(s.at)) : far.flatMap(s => around(s.at, s === here ? 120 : 40, 6)), i < 0 ? lonlat(norm(S.map(s => placeVec(s.at)).reduce((a, b) => a.map((x, k) => x + b[k])))) : [here.at[1], here.at[0]], { pad: .14, min: .12 }));
  }
  route() {
    /* behind you a drawn line, ahead of you a dashed one; a stop nobody can place leaves a gap */
    const { stops, i } = this.trip, done = [], next = []; let last = null;
    stops.forEach((s, k) => { if (!s.at) { last = null; return; } const v = placeVec(s.at); if (last) { const n = Math.max(6, Math.ceil(angle(last, v) / .012)); for (let j = 0; j <= n; j++) (k <= i ? done : next).push(slerp(last, v, j / n)); (k <= i ? done : next).push(null); } last = v; });
    this.trip.line = [...done, ...next]; this.g.setPath('done', done); this.g.setPath('next', next);
  }

  /* ---------- the stars ---------- */
  /* which stars fit at this height: the chosen one, then tier 1, 2, 3; one that would sit on another waits for a closer look */
  restar() {
    if (this.trip) { const { stops, i } = this.trip; this.stars = stops.map((s, k) => s.at && { key: 'stop:' + k, v: placeVec(s.at), n: s.n, k, r: k === i ? 13 : 5.6, tier: 0, hot: k === i, shape: k === i ? 0 : s.c === 'sure' ? 3 : 4, c: k === i ? TURQ : k < i ? GOLD : BONE, a: k <= i ? 1 : .8 }).filter(Boolean); this.push(); return; }
    const E = this.lit, v = this.cam.view(), px = v.f / v.d, near = 1 + .28 * (1 - smooth(.25, 2.4, this.cam.c.d)), kept = [], out = []; this.starAt = this.cam.c.d;
    const L = E ? this.places.filter(p => E.light.has(p.key)).sort((a, b) => (b.key === E.at) - (a.key === E.at) || E.light.get(b.key) - E.light.get(a.key) || a.tier - b.tier) : this.places.filter(p => p.key === this.sel?.key || !this.hidden && this.show.has(p.tier)).sort((a, b) => (b.key === this.sel?.key) - (a.key === this.sel?.key) || a.tier - b.tier);
    if (E) { for (const p of L) { const f = E.light.get(p.key), hot = p.key === E.at, r = SIZE[p.tier] * near * (.62 + .38 * f) * (hot ? 1.2 : 1); if (!f && kept.some(q => Math.acos(clamp(dot(q.v, p.v), -1, 1)) < (r + q.r) * .6 / px)) continue; kept.push({ v: p.v, r }); const c = hot ? TURQ : p.tier === 1 ? GOLD : BONE; out.push({ ...p, r, shape: SHAPE[p.tier], hot, c: f ? c : [.62, .42, .33, 1], a: f ? .4 + .6 * f : .5, f, sub: E.sub.get(p.key) }); } this.stars = out; this.push(); return; }
    for (const p of L) {
      const hot = p.key === this.sel?.key, kin = this.sel?.kin.has(p.key), r = SIZE[p.tier] * near * (hot ? 1 + .25 * this.pop : 1), min = q => (r + q.r) * (p.tier === 3 && q.tier === 3 ? 1.15 : .74) / px;
      if (!hot && kept.some(q => Math.acos(clamp(dot(q.v, p.v), -1, 1)) < min(q))) continue; const low = this.sel && !hot && !kin; kept.push({ v: p.v, r, tier: p.tier });
      out.push({ ...p, r: low ? r * .8 : r, shape: SHAPE[p.tier], hot, c: hot ? TURQ : p.tier === 1 ? GOLD : BONE, a: low ? .5 : 1, low });
    }
    this.stars = out; this.push();
  }
  push() { this.ink(); this.namedAt = 0; this.dirty = true; }
  ink() { this.g.setDots('stars', [...this.stars].reverse().map(s => ({ v: s.v, r: s.r, c: [s.c[0], s.c[1], s.c[2], s.a * (s.under ? .16 : 1)], s: s.shape, hot: s.hot }))); }
  /* a small star that lies under the name of a tradition steps back, so that the name can be read */
  veil(v) { const B = this.labels.boxes(v); let changed = false; for (const s of this.stars) { if (s.tier !== 3 || s.hot) continue; const p = project(v, s.v), r = s.r * .5, u = p[2] && B.some(b => b.tier < 3 && b.key !== s.key && p[0] + r > b.box[0] && p[0] - r < b.box[2] && p[1] + r > b.box[1] && p[1] - r < b.box[3]); if (!!s.under !== !!u) { s.under = u; changed = true; } } if (changed) { this.ink(); this.dirty = true; } }

  /* ---------- drawing ---------- */
  draw() {
    const g = this.g, c = this.cam.c, v = this.cam.view(), near = 1 - smooth(.12, 1.1, c.d); this.v = v;
    g.begin(v, { dim: this.dim, lamps: this.lamps.filter(l => l.a > .004).map(l => ({ v: l.v, r: l.r, a: l.a })) }); g.sky(1 - .4 * near); g.land('land');
    g.river('rivers', [.05, .032, .028, .30 + .45 * near], .7 + .7 * near); g.coast('land', [.05, .032, .028, .85], 1);
    if (this.trip) { g.path('next', [.957, .906, .824, .8], 1.8, { lift: .001, dash: 12 }); g.path('done', [1, .72, .36, .55], 12, { glow: true, lift: .001 }); g.path('done', GOLD, 2.4, { lift: .001 }); }
    g.points('stars');
  }
  loop(now) {
    if (this.over) return; requestAnimationFrame(this.loop); if (!this.lost && this.g.gl.isContextLost()) this.drop();
    if (this.lost && !document.hidden) { const what = mend(performance.now() - this.lostAt, this.tries); if (what === 'renew') this.renew(); else if (what === 'flat') { this.over = true; this.onGone?.(); return; } }
    if (document.hidden || this.lost || this.asleep) { this.prev = 0; return; } const dt = this.prev ? now - this.prev : 16; this.prev = now;
    if (!this.reduced) this.cam.spin.on = !this.sel && !this.trip && !this.quiet && now - this.touched > 7000;
    const s = Math.min(dt, 60) / 1000; let busy = this.cam.update(dt); if (this.drift(dt)) busy = true;
    if (this.pop < 1) { this.pop = Math.min(1, this.pop + s / .5); if (!this.trip) this.restar(); busy = true; }
    for (const l of this.lamps) if (l.a !== l.to) { l.a += (l.to - l.a) * (1 - Math.exp(-dt / 260)); if (Math.abs(l.to - l.a) < .004) l.a = l.to; busy = true; } if (this.lamps.some(l => !l.to && !l.a)) this.lamps = this.lamps.filter(l => l.to || l.a);
    const d = this.sel || this.trip ? 1 : 0; if (this.dim !== d) { this.dim += (d - this.dim) * (1 - Math.exp(-dt / 220)); if (Math.abs(d - this.dim) < .004) this.dim = d; busy = true; }
    if (!this.trip && this.starAt && Math.abs(Math.log(this.cam.c.d / this.starAt)) > .05) this.restar();
    const lab = this.labels.busy; if (!busy && !this.dirty && !lab) { if (this.wasBusy) { this.wasBusy = false; this.nameThings(); } return; }
    this.wasBusy = true; this.dirty = false; this.draw(); if (this.onFirst && this.land) { this.onFirst(); this.onFirst = null; }
    if (now - (this.namedAt || 0) > (this.cam.flight ? 240 : 170)) this.nameThings(now); else this.labels.place(this.v);
    this.pace(dt, busy);
  }
  /* slower than 50 frames a second for a while: draw fewer pixels rather than stutter */
  pace(dt, busy) { if (!busy || dt > 120) { this.slow = 0; return; } this.ema += (dt - this.ema) * .08; this.slow = this.ema > 21 ? this.slow + 1 : Math.max(0, this.slow - 2); if (this.slow > 45 && this.tier < 3 && !this.noTier) { this.tier++; this.slow = 0; this.ema = 16; this.fitCanvas(); this.onTier?.(this.tier); } }

  nameThings(now = performance.now()) {
    this.namedAt = now; const v = this.v || this.cam.view(), a = this.area(), items = [], F = 'Firmament Serif, Georgia, serif';
    if (this.trip) { const i = this.trip.i, L = [...this.stars].sort((x, y) => Math.abs(x.k - i) - Math.abs(y.k - i)); for (const s of L) items.push({ key: s.key, text: s.n[this.lang], v: s.v, cls: s.hot ? 'hot' : '', size: s.hot ? 18 : 14, font: F, weight: s.hot ? 800 : 400, r: s.r * (s.hot ? 1.15 : 1), must: s.hot ? 2 : 0 }); this.labels.choose(items, v, 20, a, [...this.dots(v), ...this.trace(v)]); return; }
    if (this.lit) { for (const s of [...this.stars].sort((x, y) => !!y.hot - !!x.hot || !!y.sub - !!x.sub || x.tier - y.tier)) if (s.f || s.hot) items.push({ key: s.key, text: s.n[this.lang], sub: s.sub?.[this.lang], v: s.v, cls: (s.hot ? 'hot' : `t${s.tier}`) + (s.sub ? ' said' : ''), size: s.hot ? 18 : [0, 16, 14.5][s.tier], font: F, weight: s.hot || s.tier === 1 ? 800 : 400, r: s.r, tier: s.tier, must: s.hot ? 2 : 0 }); this.labels.choose(items, v, 18, a, this.dots(v)); return; }
    const seen = new Set(); for (const s of this.stars) { if (seen.has(s.key)) continue; seen.add(s.key); items.push({ key: s.key, text: s.n[this.lang], v: s.v, cls: `t${s.tier}` + (s.hot ? ' hot' : s.low ? ' low' : ''), size: s.hot ? 19 : [0, 16, 14.5, 13][s.tier], font: F, weight: s.hot || s.tier === 1 ? 800 : 400, r: s.r, tier: s.tier, must: s.hot ? 2 : s.tier === 1 ? 1 : 0 }); }
    this.labels.choose(items, v, this.W < 700 ? (this.sel ? 9 : 16) : 40, a, this.dots(v)); this.veil(v);
  }

  /* every star as a disc on the screen, for the names to keep off */
  dots(v) { return this.stars.map(s => ({ key: s.key, tier: s.tier, p: project(v, s.v), r: s.r * (s.tier === 3 ? .95 : .72) })).filter(d => d.p[2]); }
  /* the drawn route as a string of small points: the names of the stops take the side where it does not run, when there is one */
  trace(v) { const k = Math.max(1, Math.round(9 / (.012 * v.f / v.d))), o = []; (this.trip.line || []).forEach((p, i) => { if (p && i % k === 0) { const q = project(v, p); if (q[2]) o.push({ p: q, r: 2, soft: true }); } }); return o; }

  /* ---------- the finger ---------- */
  /* the star under it, or the tradition whose land it touched; and the point itself, at: [lon, lat] */
  pick(x, y, reach = 1) {
    const v = this.cam.view(); let hit = null, best = 1e9;
    for (const s of this.stars) { const p = project(v, s.v); if (!p[2]) continue; const d = Math.hypot(p[0] - x, p[1] - y) - s.r * .5, lim = (s.tier === 3 ? 17 : 22) * reach; if (d < lim && d < best) { best = d; hit = s; } }
    const q = unproject(v, x, y), at = q && lonlat(q); if (hit) return { key: hit.key, at }; if (!q) return null; if (this.trip || this.hidden) return { at }; let near = null, k = 1;
    for (const p of this.places) if (p.tier < 3 && (this.lit || this.show.has(p.tier))) for (const [la, lo, r] of p.spots) { const a = angle(vec(lo, la), q) * KM / r; if (a < k) { k = a; near = p; } }
    return near ? { key: near.key, at } : { at };
  }
  input(el) {
    const P = new Map(); let pinch = null, t0 = 0, last = 0, multi = false; const XY = e => [e.clientX - (this.box?.left || 0), e.clientY - (this.box?.top || 0)], touch = () => { this.touched = performance.now(); this.dirty = true; };
    el.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button) return; el.setPointerCapture?.(e.pointerId); const [x, y] = XY(e); P.set(e.pointerId, { x, y, sx: x, sy: y }); touch(); this.onTouch?.();
      if (P.size === 1) { multi = false; t0 = last = e.timeStamp; this.cam.grab(); } else if (P.size === 2) { multi = true; const [a, b] = [...P.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
    });
    el.addEventListener('pointermove', e => {
      const p = P.get(e.pointerId); if (!p) return; const [x, y] = XY(e), dx = x - p.x, dy = y - p.y; touch();
      if (P.size === 1) { if (!p.go) { if (Math.hypot(x - p.sx, y - p.sy) < (e.pointerType === 'mouse' ? 4 : 9)) return; p.go = true; p.x = x; p.y = y; last = e.timeStamp; this.touchedSince = true; return; } this.cam.drag(dx, dy, e.timeStamp - last); last = e.timeStamp; }
      else if (P.size === 2) { p.x = x; p.y = y; const [a, b] = [...P.values()], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2; this.touchedSince = true; if (pinch.d > 8 && d > 8) this.cam.zoom(pinch.d / d, cx, cy); this.cam.drag(cx - pinch.x, cy - pinch.y, 16); pinch = { d, x: cx, y: cy }; }
      p.x = x; p.y = y;
    });
    const end = e => {
      const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); touch(); if (P.size) { const q = [...P.values()][0]; q.go = true; last = e.timeStamp; this.cam.vel = { lon: 0, lat: 0, z: 0 }; return; }
      this.cam.release(e.timeStamp - last); if (multi) this.cam.vel = { lon: 0, lat: 0, z: 0 };
      if (e.type === 'pointerup' && !p.go && !multi && e.timeStamp - t0 < 600) this.onPick?.(this.pick(p.sx, p.sy, e.pointerType === 'mouse' ? .7 : 1));
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('wheel', e => { e.preventDefault(); touch(); this.touchedSince = true; const [x, y] = XY(e); this.cam.wheel(Math.exp(clamp(e.deltaY * (e.deltaMode ? 24 : 1), -240, 240) * (e.ctrlKey ? .01 : .0017)), x, y); }, { passive: false });
  }
  nudge(k) { this.touched = performance.now(); this.touchedSince = true; const a = this.area(); this.cam.wheel(k, a.x + a.w / 2, a.y + a.h / 2); this.dirty = true; }
}
