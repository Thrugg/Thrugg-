/* Hub — the dotted Earth: where today's two discoveries are, under the daylight of this very moment. A plain 2D canvas; about 2600 dots
   on land, one bit each (land.js). It turns to one place, rests, turns to the other. It draws only while it is on screen, and holds still
   when the person asked for less motion. */
import { N, at } from './dots.js';
import { LAND } from './land.js';
import { subsolar } from '../../meridien/js/sun.js';

const RAD = Math.PI / 180, vec = (lon, lat) => [Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)], ease = x => x < .5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2, near = d => ((d + 540) % 360) - 180;
export const REST = 5200, FLY = 2600;
/* the way from one place to the next, the short way round */
export const along = (a, b, k) => [a[0] + near(b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
export function landDots() { const raw = atob(LAND), out = []; for (let i = 0; i < N; i++) if (raw.charCodeAt(i >> 3) >> (i & 7) & 1) out.push(...vec(...at(i))); return new Float32Array(out); }

export class Globe {
  constructor(canvas, { reduced = false } = {}) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.reduced = reduced; this.P = landDots(); this.pins = []; this.view = [10, 24]; this.from = [70, 10]; this.i = 0; this.t0 = 0; this.seen = false; this.raf = 0; this.sun = [0, 0, 1]; this.sunAt = 0; this.frames = 0;
    new IntersectionObserver(e => { this.seen = e.at(-1).isIntersecting; this.wake(); }).observe(canvas); const ro = new ResizeObserver(() => { this.size(); this.wake(); }); ro.observe(canvas); ro.observe(canvas.parentElement); document.addEventListener('visibilitychange', () => this.wake()); this.size();
  }
  size() { const r = this.c.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); this.w = r.width; this.h = r.height; this.k = k; const cut = r.height ? 1 - this.c.parentElement.clientHeight / r.height : 0; this.lift = cut > .05 ? Math.asin(Math.min(.8, cut)) / RAD : 0; const W = Math.round(r.width * k), H = Math.round(r.height * k); if (W && (this.c.width !== W || this.c.height !== H)) { this.c.width = W; this.c.height = H; } }
  /* pins: { at: [lon, lat], color, name, shape: 'star' | 'ring' } */
  setPins(p) { this.pins = p.map(x => ({ ...x, v: vec(...x.at) })); this.from = this.view; this.i = 0; this.t0 = performance.now(); this.wake(); }
  look(i) { if (!this.pins[i] || this.i === i) return; this.from = this.view; this.i = i; this.t0 = performance.now(); this.wake(); }
  wake() { if (this.raf || !this.seen || document.hidden || !this.w) return; const go = t => { this.raf = 0; if (!this.seen || document.hidden) return; this.draw(t); if (!this.reduced) this.raf = requestAnimationFrame(go); }; this.raf = requestAnimationFrame(go); }
  draw(t) {
    this.frames++; const p = this.pins[this.i], goal = p ? [p.at[0], this.lift ? Math.max(-80, p.at[1] - this.lift) : Math.max(-38, Math.min(48, p.at[1] * .75 + 6))] : [t / 160 % 360, 18];   // when only the top of the Earth shows (signed out), the place is brought to the middle of that part
    if (this.reduced || !p) this.view = goal; else { const e = t - this.t0; this.view = along(this.from, goal, ease(Math.min(1, e / FLY))); if (e > FLY) this.view = [this.view[0] + Math.sin((e - FLY) / 1900) * 3, this.view[1]]; if (e > FLY + REST && this.pins.length > 1) { this.from = this.view; this.i = (this.i + 1) % this.pins.length; this.t0 = t; } }
    if (Date.now() - this.sunAt > 3e4) { const s = subsolar(new Date()); this.sun = vec(s.lon, s.lat); this.sunAt = Date.now(); }
    const { g, k, w, h, P } = this, R = Math.min(w, h) / 2 - 15, X = w / 2, Y = h / 2, a = -this.view[0] * RAD, b = this.view[1] * RAD, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), S = this.sun;
    const turn = v => { const x = v[0] * ca + v[2] * sa, z = v[2] * ca - v[0] * sa; return [x, v[1] * cb - z * sb, z * cb + v[1] * sb]; };
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h);
    const s = turn(S), sea = g.createRadialGradient(X + s[0] * R * .7, Y - s[1] * R * .7, R * .05, X, Y, R); if (s[2] > -.35) { sea.addColorStop(0, '#16304a'); sea.addColorStop(1, '#0a1220'); } else { sea.addColorStop(0, '#0b1424'); sea.addColorStop(1, '#070c16'); } g.fillStyle = sea; g.beginPath(); g.arc(X, Y, R, 0, 7); g.fill();
    /* the scale bar of Méridien bent round the Earth: 24 steps of 15 degrees, one for each hour */
    g.lineWidth = 4; for (let i = 0; i < 24; i++) { g.strokeStyle = i % 2 ? '#f5edda' : '#2a3040'; g.beginPath(); const o = (this.view[0] * -RAD + i * 15 * RAD); g.arc(X, Y, R + 7, o, o + 15 * RAD); g.stroke(); }
    /* land: four brightnesses, from night to noon, so that the dots go out in four strokes and not in thousands */
    const lots = [new Path2D(), new Path2D(), new Path2D(), new Path2D()], q = R / 105;
    for (let i = 0; i < P.length; i += 3) { const px = P[i], py = P[i + 1], pz = P[i + 2], z0 = pz * ca - px * sa, z = z0 * cb + py * sb; if (z < .04) continue; const x = px * ca + pz * sa, y = py * cb - z0 * sb, d = px * S[0] + py * S[1] + pz * S[2], r = q * (.62 + .62 * z); lots[d < -.1 ? 0 : d < .08 ? 1 : d < .45 ? 2 : 3].rect(X + x * R - r, Y - y * R - r, 2 * r, 2 * r); }
    ['#3d4a66', '#8a7f78', '#d9ceb4', '#fbf4e2'].forEach((c, i) => { g.fillStyle = c; g.fill(lots[i]); });
    this.pins.forEach((p, i) => { const v = turn(p.v); if (v[2] < .02) return; const x = X + v[0] * R, y = Y - v[1] * R, on = i === this.i;
      if (on && !this.reduced) { const e = (t % 2400) / 2400; g.globalAlpha = 1 - e; g.strokeStyle = p.color; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 7 + 22 * e, 0, 7); g.stroke(); g.globalAlpha = 1; }
      g.fillStyle = p.color; g.strokeStyle = '#04060b'; g.lineWidth = 2; g.beginPath(); if (p.shape === 'star') { for (let j = 0; j < 8; j++) { const r = j % 2 ? 3.4 : 10, o = j * Math.PI / 4; g[j ? 'lineTo' : 'moveTo'](x + r * Math.sin(o), y - r * Math.cos(o)); } g.closePath(); } else g.arc(x, y, 6, 0, 7); g.stroke(); g.fill();
      if (on || this.reduced) { g.font = '400 18px Marcellus, serif'; const wide = g.measureText(p.name).width, left = x + 14 + wide > w - 4 ? Math.max(4, x - 14 - wide) : x + 14; g.lineWidth = 5; g.strokeStyle = '#04060bd9'; g.lineJoin = 'round'; g.strokeText(p.name, left, y + 6); g.fillStyle = '#f5edda'; g.fillText(p.name, left, y + 6); } });
  }
}
