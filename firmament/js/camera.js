/* Firmament — the camera as a thing with weight: flights (flight.js), the finger, inertia, the idle turn.
   One object holds where it is; update(dt) moves it and says whether anything moved. No DOM here, so the tests can fly it. */
import { clamp, wrap, RAD, lonlat } from './math.js';
import { look, focal, pitchFor, homeD, unproject } from './view.js';
import { plan } from './flight.js';

const TURN = 3.4;                                                   // idle turn, degrees a second at the home distance
const ease = (dt, tau) => 1 - Math.exp(-dt / tau);

export class Camera {
  constructor(W = 390, H = 844) { this.W = W; this.H = H; this.c = { lon: 12, lat: 20, d: homeD(W, H), pitch: 0, bear: 0, ox: 0, oy: 0 }; this.off = { x: 0, y: 0 }; this.flight = null; this.spin = { on: true, k: 1 }; this.vel = { lon: 0, lat: 0, z: 0 }; this.held = 0; this.zoomTo = null; this.seen = null; this.still = false; }
  view() { return look(this.c, this.W, this.H); }
  resize(W, H) { const h = homeD(this.W, this.H), atHome = Math.abs(this.c.d / h - 1) < .02; this.W = W; this.H = H; if (atHome) this.c.d = homeD(W, H); }
  limits() { return [.0024, homeD(this.W, this.H) * 1.35]; }

  /* goal: { lon, lat, d, ox, oy } */
  fly(goal, opts = {}) {
    const c = this.c, v = this.speed(); this.zoomTo = null; this.vel = { lon: 0, lat: 0, z: 0 }; this.spin.k = 0;
    this.off = { x: goal.ox || 0, y: goal.oy || 0 };
    if (opts.jump) { Object.assign(c, { lon: goal.lon, lat: goal.lat, d: goal.d, pitch: pitchFor(goal.d), bear: 0, ox: this.off.x, oy: this.off.y }); this.flight = null; this.seen = null; return Promise.resolve(true); }
    this.flight?.done(false);
    return new Promise(done => { this.flight = { p: plan(c, goal, opts), t: 0, v, ox: c.ox, oy: c.oy, bear: c.bear, done, onland: opts.onland, landed: false }; });
  }
  /* 0 on the ground … 1 arrived; the raised country listens to this */
  get progress() { return this.flight ? this.flight.t / this.flight.p.T : 1; }
  speed() { const f = this.flight; if (f && this.last) return this.last; return { lon: this.vel.lon - (this.spinning ? this.turn() * this.spin.k : 0), lat: this.vel.lat, z: this.vel.z }; }
  turn() { return TURN * clamp(this.c.d / homeD(this.W, this.H), .02, 1); }
  stop() { if (this.flight) { this.flight.done(false); this.flight = null; } this.zoomTo = null; }

  grab() { this.stop(); this.held++; this.vel = { lon: 0, lat: 0, z: 0 }; this.spin.k = 0; }
  /* the ground under the finger moves with it: exact at the middle of the globe, held back near its edge */
  drag(dx, dy, dt) {
    const c = this.c, k = c.d / focal(this.W, this.H) / RAD, reach = Math.min(k, 90 / (Math.min(this.W, this.H) * .5)), o = -dx * reach / Math.max(.3, Math.cos(c.lat * RAD)), a = dy * reach / Math.cos(c.pitch);
    c.lon = wrap(c.lon + o); c.lat = clamp(c.lat + a, -84, 84); const w = ease(Math.max(dt, 4), 45), s = 1000 / Math.max(dt, 4);
    this.vel.lon += (o * s - this.vel.lon) * w; this.vel.lat += (a * s - this.vel.lat) * w;
  }
  /* zoom by a factor while the point under (x, y) stays where it is */
  zoom(k, x, y) {
    const c = this.c, [lo, hi] = this.limits(), p = unproject(this.view(), x, y); c.d = clamp(c.d * k, lo * .8, hi * 1.08);
    if (!p) return; const q = unproject(this.view(), x, y); if (!q) return; const a = lonlat(p), b = lonlat(q), o = wrap(a[0] - b[0]), l = a[1] - b[1];
    if (Math.abs(o) < 40) c.lon = wrap(c.lon + o); c.lat = clamp(c.lat + l, -84, 84);
  }
  release(idleMs = 0) { this.held = Math.max(0, this.held - 1); if (idleMs > 90) this.vel = { lon: 0, lat: 0, z: 0 }; const m = 260 * clamp(this.c.d / 3, .004, 1); this.vel.lon = clamp(this.vel.lon, -m * 1.6, m * 1.6); this.vel.lat = clamp(this.vel.lat, -m, m); }
  wheel(k, x, y) { const [lo, hi] = this.limits(); this.stop(); this.zoomTo = { d: clamp((this.zoomTo?.d || this.c.d) * k, lo, hi), x, y }; }

  update(dt) {
    const c = this.c, before = [c.lon, c.lat, c.d, c.pitch, c.ox, c.oy, c.bear]; dt = Math.min(dt, 60); const s = dt / 1000;
    if (this.flight) {
      const f = this.flight; f.t += dt; const q = f.p.at(f.t), u = f.t / 1000, carry = u * Math.exp(-u / .28) * (1 - q.e);      // what the globe was doing when the flight began fades into it
      const px = c.lon, py = c.lat, pz = Math.log(c.d);
      c.lon = wrap(q.lon + f.v.lon * carry); c.lat = clamp(q.lat + f.v.lat * carry, -86, 86); c.d = q.d * Math.exp(clamp(f.v.z * carry, -1, 1)); c.bear = q.bank + f.bear * (1 - q.e);
      if (s) this.last = { lon: clamp(wrap(c.lon - px) / s, -200, 200), lat: (c.lat - py) / s, z: (Math.log(c.d) - pz) / s };
      c.ox = f.ox + (this.off.x - f.ox) * q.e; c.oy = f.oy + (this.off.y - f.oy) * q.e;
      if (!f.landed && f.t > f.p.T * .56) { f.landed = true; f.onland?.(); }
      if (q.done) { this.flight = null; this.last = null; this.vel = { lon: 0, lat: 0, z: 0 }; c.bear = 0; f.done(true); }
    } else {
      this.last = null; const k = ease(dt, 130); c.ox += (this.off.x - c.ox) * k; c.oy += (this.off.y - c.oy) * k; c.bear *= 1 - ease(dt, 120);
      if (Math.abs(this.off.x - c.ox) + Math.abs(this.off.y - c.oy) < .05) { c.ox = this.off.x; c.oy = this.off.y; }
      if (!this.held) {
        const v = this.vel, tau = 300 + 260 * clamp(c.d / 3, 0, 1);
        if (v.lon || v.lat) { c.lon = wrap(c.lon + v.lon * s); c.lat = clamp(c.lat + v.lat * s, -84, 84); const f = Math.exp(-dt / tau); v.lon *= f; v.lat *= f; if (Math.hypot(v.lon, v.lat) < .5 * this.turn() * .1) v.lon = v.lat = 0; }
        if (this.zoomTo) { const z = this.zoomTo, r = Math.log(z.d / c.d) * ease(dt, 95); this.zoom(Math.exp(r), z.x, z.y); if (Math.abs(Math.log(z.d / c.d)) < .002) this.zoomTo = null; }
        const [lo, hi] = this.limits(); if (c.d > hi) c.d += (hi - c.d) * ease(dt, 90); else if (c.d < lo) c.d += (lo - c.d) * ease(dt, 90);
        if (this.spinning) { this.spin.k += (1 - this.spin.k) * ease(dt, 900); c.lon = wrap(c.lon - this.turn() * this.spin.k * s); const h = homeD(this.W, this.H), e = ease(dt, 2600) * this.spin.k; c.lat += (18 - c.lat) * e; c.d += (h - c.d) * e; }
      }
    }
    /* the lean follows a beat behind the descent */
    const goal = pitchFor(c.d); c.pitch += (goal - c.pitch) * ease(dt, this.flight ? 190 : 120); if (Math.abs(goal - c.pitch) < 1e-5) c.pitch = goal;
    const now = [c.lon, c.lat, c.d, c.pitch, c.ox, c.oy, c.bear], eps = c.d * 1e-6; return now.some((x, i) => Math.abs(x - before[i]) > (i < 3 ? eps : 1e-6));
  }
  get spinning() { return this.spin.on && !this.held && !this.flight; }
}
