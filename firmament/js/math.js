/* Firmament — sphere maths. The Earth is the unit sphere; z is north, x points at 0° longitude. Pure functions. */
/* how long a few lines stay on screen when they turn by themselves, in ms: a calm reading pace, between four and eleven seconds */
export const readFor = text => Math.max(4000, Math.min(11000, 1800 + String(text).length * 55));
export const RAD = Math.PI / 180, EARTH_KM = 6371.0088;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const wrap = l => ((l + 180) % 360 + 360) % 360 - 180;
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = a => { const n = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
export const vec = (lon, lat) => { const c = Math.cos(lat * RAD); return [c * Math.cos(lon * RAD), c * Math.sin(lon * RAD), Math.sin(lat * RAD)]; };
export const lonlat = v => [Math.atan2(v[1], v[0]) / RAD, Math.asin(clamp(v[2], -1, 1)) / RAD];
export const angle = (a, b) => Math.atan2(Math.hypot(...cross(a, b)), dot(a, b));      // radians, exact for tiny angles too
export const km = (a, b) => angle(vec(a[0], a[1]), vec(b[0], b[1])) * EARTH_KM;
export function slerp(a, b, t) {
  const w = angle(a, b); if (w < 1e-7) return norm([mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]);
  /* antipodes have no single great circle: go round by the side of the equator */
  if (Math.PI - w < 1e-4) { const m = norm(cross(a, Math.abs(a[2]) < .9 ? [0, 0, 1] : [1, 0, 0])); return t < .5 ? slerp(a, m, t * 2) : slerp(m, b, t * 2 - 1); }
  const s = Math.sin(w), p = Math.sin((1 - t) * w) / s, q = Math.sin(t * w) / s;
  return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q];
}
/* local axes at a point: east, north, up */
export function axes(lon, lat) { const o = lon * RAD, a = lat * RAD; return { e: [-Math.sin(o), Math.cos(o), 0], n: [-Math.sin(a) * Math.cos(o), -Math.sin(a) * Math.sin(o), Math.cos(a)], u: vec(lon, lat) }; }
/* the rotation (3 × 3, column order, as WebGL takes it) that slides a shape from one place to another with north still up:
   a rigid turn of the sphere, so its true size never changes */
export function carry(from, to) {
  const A = axes(from[0], from[1]), B = axes(to[0], to[1]), m = [];
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) m.push(B.e[r] * A.e[c] + B.n[r] * A.n[c] + B.u[r] * A.u[c]);
  return m;
}
export const apply = (m, v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
/* area of a closed lon/lat ring, km² */
export function ringKm2(r) { let s = 0; for (let i = 0; i < r.length - 1; i++) s += (r[i + 1][0] - r[i][0]) * RAD * (2 + Math.sin(r[i][1] * RAD) + Math.sin(r[i + 1][1] * RAD)); return Math.abs(s * EARTH_KM * EARTH_KM / 2); }
/* slide a shape over the sphere: where its heart goes so that the point `grip` of the shape (as it lies at `from`) comes under the
   point `to`. North stays up; the turn is rigid, so the shape keeps its true size wherever it goes */
export function slide(from, at, grip, to, max = 80) {
  const want = lonlat(to); let a = at; for (let i = 0; i < 8; i++) { const now = lonlat(apply(carry(from, a), grip)); a = [wrap(a[0] + wrap(want[0] - now[0])), Math.max(-max, Math.min(max, a[1] + want[1] - now[1]))]; } return a;
}
