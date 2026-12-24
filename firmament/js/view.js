/* Firmament — the camera's geometry, shared by the renderer, the labels, the taps and the tests. Pure functions.
   A camera looks at a point of the ground: { lon, lat, d (distance to it, in Earth radii), pitch, bear (radians),
   ox, oy (where that point sits, in CSS pixels from the middle of the screen) }. */
import { axes, smooth, RAD, dot, clamp } from './math.js';

const FOV = 2.005;                                                  // focal length ÷ shorter side of the screen (28° lens)
export const focal = (W, H) => FOV * Math.min(W, H, 900);
/* the closer, the more the camera leans: straight above the whole globe, about 30° over a small country */
export const pitchFor = d => 31 * RAD * (1 - smooth(.12, 1.25, d));
export const homeD = (W, H) => { const R = Math.min(W * .445, H * .33, 330), f = focal(W, H); return Math.sqrt(1 + (f / R) ** 2) - 1; };

export function look(c, W, H) {
  const { e, n, u } = axes(c.lon, c.lat), cb = Math.cos(c.bear || 0), sb = Math.sin(c.bear || 0), cp = Math.cos(c.pitch || 0), sp = Math.sin(c.pitch || 0);
  const g = [0, 1, 2].map(i => n[i] * cb + e[i] * sb), right = [0, 1, 2].map(i => e[i] * cb - n[i] * sb);
  return {
    W, H, f: focal(W, H), cx: W / 2 + (c.ox || 0), cy: H / 2 + (c.oy || 0), d: c.d, right,
    eye: [0, 1, 2].map(i => u[i] * (1 + c.d * cp) - g[i] * c.d * sp), fwd: [0, 1, 2].map(i => g[i] * sp - u[i] * cp), up: [0, 1, 2].map(i => g[i] * cp + u[i] * sp)
  };
}
/* a point of the sphere → [x, y, in front of the horizon] */
export function project(v, p, h = 1) {
  const x = p[0] * h - v.eye[0], y = p[1] * h - v.eye[1], z = p[2] * h - v.eye[2];
  const zz = x * v.fwd[0] + y * v.fwd[1] + z * v.fwd[2], k = v.f / zz;
  return [v.cx + k * (x * v.right[0] + y * v.right[1] + z * v.right[2]), v.cy - k * (x * v.up[0] + y * v.up[1] + z * v.up[2]), dot(p, v.eye) > 1 && zz > 0];
}
/* a point of the screen → the point of the sphere under it, or null in space; `near` accepts the closest limb point instead */
export function unproject(v, x, y, near) {
  const a = (x - v.cx) / v.f, b = (v.cy - y) / v.f, r = [0, 1, 2].map(i => v.fwd[i] + v.right[i] * a + v.up[i] * b), n = Math.hypot(...r); r.forEach((_, i) => { r[i] /= n; });
  const B = dot(v.eye, r), C = dot(v.eye, v.eye) - 1, D = B * B - C;
  if (D < 0) { if (!near) return null; const q = v.eye.map((e, i) => e - B * r[i]), m = Math.hypot(...q); return q.map(k => k / m); }
  const t = -B - Math.sqrt(D); return t > 0 ? v.eye.map((e, i) => e + t * r[i]) : null;
}
/* kilometres per CSS pixel at the point looked at */
export const kmPerPx = v => v.d / v.f * 6371.0088;

/* The distance (and the exact centring) that makes a set of points fill a free rectangle of the screen.
   points: unit vectors of the outline; rect: { x, y, w, h }. */
export function fit(points, at, W, H, rect, opts = {}) {
  const pad = opts.pad ?? .1, lift = opts.lift || 1, max = opts.max || 4, min = opts.min || .0012;
  const box = d => {
    const c = { lon: at[0], lat: at[1], d, pitch: pitchFor(d), bear: 0 }, v = look(c, W, H); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, seen = 0;
    for (const p of points) { const q = project(v, p, lift); if (!q[2]) continue; seen++; if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; }
    return { c, x0, x1, y0, y1, seen };
  };
  const w = rect.w * (1 - 2 * pad), h = rect.h * (1 - 2 * pad);
  let lo = Math.log(min), hi = Math.log(max);
  for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2, b = box(Math.exp(m)); if (b.seen && b.x1 - b.x0 <= w && b.y1 - b.y0 <= h && b.seen > points.length * .5) hi = m; else lo = m; }
  const b = box(Math.exp(hi)), c = b.c;
  c.ox = rect.x + rect.w / 2 - W / 2 - ((b.x0 + b.x1) / 2 - W / 2); c.oy = rect.y + rect.h / 2 - H / 2 - ((b.y0 + b.y1) / 2 - H / 2);
  c.ox = clamp(c.ox, -W, W); c.oy = clamp(c.oy, -H, H);
  return c;
}

/* The same with the place itself in the very middle of the free rectangle: every tradition is met the same way, whatever lies
   around it. The points only say how far to stand back. */
export function centre(points, at, W, H, rect, opts = {}) {
  const pad = opts.pad ?? .1, w = rect.w * (.5 - pad), h = rect.h * (.5 - pad), v = d => ({ lon: at[0], lat: at[1], d, pitch: pitchFor(d), bear: 0 });
  let lo = Math.log(opts.min || .1), hi = Math.log(Math.max(opts.min || .1, opts.max || homeD(W, H)));
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2, l = look(v(Math.exp(m)), W, H); if (points.every(p => { const q = project(l, p); return q[2] && Math.abs(q[0] - W / 2) <= w && Math.abs(q[1] - H / 2) <= h; })) hi = m; else lo = m; }
  return { ...v(Math.exp(hi)), ox: rect.x + rect.w / 2 - W / 2, oy: rect.y + rect.h / 2 - H / 2 };
}

/* how high a chosen country rises, for a camera at distance d: a few pixels, the same at every zoom */
export const liftOf = d => .013 * Math.min(d, .75);
/* the part of the screen left for the globe. wide: the paper is at the left (side = where it ends, 0 when no panel is open);
   otherwise it is at the bottom (below = its height) */
export const openRect = (W, H, top, { wide, side = 0, below = 0 }) => !wide ? { x: 0, y: top, w: W, h: Math.max(120, H - top - below - 8) } : side ? { x: side + 10, y: top, w: W - side - 24, h: H - top - 20 } : { x: 0, y: top, w: W, h: H - top - 20 };
/* how far round the globe a point is from the camera: 0 right below it, 1 on the limb, more behind */
export const round = (v, p) => { const n = Math.hypot(...v.eye); return Math.acos(clamp(dot(p, v.eye) / n, -1, 1)) / Math.acos(1 / n); };
/* names fade as they near the limb, and are gone before it */
export const limbFade = (v, p) => 1 - smooth(.64, .83, round(v, p));
/* frame something that will rise: fitted flat, then again at its raised height */
export function frame(points, at, W, H, rect, o = {}) { const p = { pad: .09, min: .0032, max: homeD(W, H), ...o }, c = fit(points, at, W, H, rect, p); return fit(points, at, W, H, rect, { ...p, lift: 1 + liftOf(c.d) }); }
