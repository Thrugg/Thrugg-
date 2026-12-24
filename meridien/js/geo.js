/* Méridien — what is under the finger, and how far from the right answer. Works on the ring arrays made by mesh.js. Pure. */
import { RAD, EARTH_KM, vec, wrap, clamp, dot, angle } from './math.js';

/* the features of a mesh whose land contains the point (even-odd, so lakes and enclaves count as holes) */
export function at(m, lon, lat) {
  const v = vec(lon, lat);
  for (let f = 0; f < m.ids.length; f++) {
    const c = f * 4; if (m.caps[c + 3] < 3 && angle(v, [m.caps[c], m.caps[c + 1], m.caps[c + 2]]) > m.caps[c + 3] + .002) continue;
    if (inside(m, f, lon, lat)) return f;
  }
  return -1;
}
export function inside(m, f, lon, lat) {
  const { ll, rs, ps, fs } = m;
  for (let p = fs[f]; p < fs[f + 1]; p++) {
    let hit = false;
    for (let r = ps[p]; r < ps[p + 1]; r++) for (let i = rs[r], e = rs[r + 1] - 1; i < e; i++) {
      const ay = ll[2 * i + 1], by = ll[2 * i + 3]; if ((ay > lat) === (by > lat)) continue;
      const ax = ll[2 * i], bx = ll[2 * i + 2]; if (lon < ax + (lat - ay) / (by - ay) * (bx - ax)) hit = !hit;
    }
    if (hit) return true;
  }
  return false;
}
/* kilometres from a point to a feature: 0 inside, else to its nearest border */
export function kmTo(m, f, lon, lat) {
  if (inside(m, f, lon, lat)) return 0;
  const { ll, rs, ps, fs } = m, v = vec(lon, lat); let best = 9;
  for (let r = ps[fs[f]]; r < ps[fs[f + 1]]; r++) for (let i = rs[r], e = rs[r + 1] - 1; i < e; i++) {
    const a = vec(ll[2 * i], ll[2 * i + 1]), b = vec(ll[2 * i + 2], ll[2 * i + 3]);
    const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], L = x * x + y * y + z * z, t = L ? clamp(((v[0] - a[0]) * x + (v[1] - a[1]) * y + (v[2] - a[2]) * z) / L, 0, 1) : 0;
    const d = Math.hypot(v[0] - a[0] - x * t, v[1] - a[1] - y * t, v[2] - a[2] - z * t); if (d < best) best = d;
  }
  return 2 * Math.asin(Math.min(1, best / 2)) * EARTH_KM;
}
/* outline points of the part of a feature that lies inside its framing circle [lon, lat, radius°]: what a flight should frame */
export function framePoints(m, f, circle, max = 700) {
  const [s, n] = [m.outr[2 * f], m.outr[2 * f + 1]], c = vec(circle[0], circle[1]), lim = Math.cos(Math.min(180, circle[2] * 1.02 + .003) * RAD), o = [], step = Math.max(1, Math.floor(n / max));
  for (let i = s; i < s + n; i += step) { const p = [m.out[6 * i], m.out[6 * i + 1], m.out[6 * i + 2]]; if (dot(p, c) >= lim) o.push(p); }
  return o.length ? o : [c];
}
/* land area of a feature on the sphere, km² */
export function areaKm2(m, f) {
  const { ll, rs, ps, fs } = m; let t = 0;
  for (let p = fs[f]; p < fs[f + 1]; p++) for (let r = ps[p]; r < ps[p + 1]; r++) {
    let s = 0; for (let i = rs[r]; i < rs[r + 1] - 1; i++) s += (ll[2 * i + 2] - ll[2 * i]) * RAD * (2 + Math.sin(ll[2 * i + 1] * RAD) + Math.sin(ll[2 * i + 3] * RAD));
    t += (r === ps[p] ? 1 : -1) * Math.abs(s * EARTH_KM * EARTH_KM / 2);
  }
  return t;
}
export { wrap };
