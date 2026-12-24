/* Firmament — the shape of a flight. Pure.
   The path is van Wijk & Nuij's "smooth and efficient" zoom-and-pan (2003): the camera climbs just enough to see where it is
   going, so far places arc high and neighbours barely lift, and the ground always seems to pass at the same speed. Over it, a
   weighted clock: a push that builds, then a long glide to rest. The lean, the framing and the raised country follow on their
   own springs (camera.js, globe.js), a beat behind: that overlap is what makes it feel like mass rather than a slider. */
import { vec, lonlat, slerp, angle, clamp, wrap } from './math.js';

const RHO = 1.36, K = .5;                       // how willing to climb; how wide a view one unit of distance gives
/* minimum-jerk clock, skewed so the way out is brisk and the arrival long */
export const glide = t => { const x = 1 - Math.pow(1 - clamp(t, 0, 1), 1.55); return x * x * x * (10 + x * (6 * x - 15)); };

export function plan(a, b, opts = {}) {
  const A = vec(a.lon, a.lat), B = vec(b.lon, b.lat), O = angle(A, B), w0 = a.d * K, w1 = b.d * K, r2 = RHO * RHO;
  const zoom = O < 1e-4 || O < Math.min(w0, w1) * .02; let S, u, w;
  if (zoom) { S = Math.abs(Math.log(w1 / w0)) / RHO; const s = w1 < w0 ? -1 : 1; u = x => S ? x / S : 1; w = x => w0 * Math.exp(s * RHO * x); }
  else {
    const b0 = (w1 * w1 - w0 * w0 + r2 * r2 * O * O) / (2 * w0 * r2 * O), b1 = (w1 * w1 - w0 * w0 - r2 * r2 * O * O) / (2 * w1 * r2 * O);
    const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1); S = (r1 - r0) / RHO;
    const c0 = Math.cosh(r0), s0 = Math.sinh(r0);
    u = x => (w0 / r2 * c0 * Math.tanh(RHO * x + r0) - w0 / r2 * s0) / O; w = x => w0 * c0 / Math.cosh(RHO * x + r0);
  }
  /* never so high that the Earth turns into a marble */
  const knee = Math.max(a.d, b.d, 1.9), cap = d => d <= knee ? d : knee + (d - knee) / (1 + (d - knee) / .9);
  const T = opts.fast ? 420 : clamp(960 + 690 * S, 1100, 4400), side = Math.sign(wrap(b.lon - a.lon)) || 1, bank = clamp(O / 1.1, 0, 1) * .105 * side;
  return {
    T, S, O,
    at(ms) {
      const t = clamp(ms / T, 0, 1), e = glide(t), s = e * S; let p;
      if (t >= 1) return { lon: b.lon, lat: b.lat, d: b.d, bank: 0, e: 1, done: true };
      if (t <= 0) p = [a.lon, a.lat]; else p = lonlat(slerp(A, B, clamp(u(s), 0, 1)));
      /* the wing dips into the turn and levels out before arrival */
      const v = (glide(t + .01) - glide(t - .01)) / .02;
      return { lon: p[0], lat: p[1], d: cap(w(s) / K), bank: bank * clamp(v / 2.6, 0, 1), e, done: false };
    }
  };
}
