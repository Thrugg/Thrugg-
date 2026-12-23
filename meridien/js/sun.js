/* Méridien — where the Sun is overhead right now (low-precision solar coordinates of the Astronomical Almanac, good to about
   0.01°, far finer than the terminator we draw). Pure. */
import { RAD, wrap, vec } from './math.js';
export function subsolar(date = new Date()) {
  const n = date.getTime() / 864e5 - 10957.5;                       // days since noon, 1 January 2000
  const L = 280.460 + 0.9856474 * n, g = (357.528 + 0.9856003 * n) * RAD;
  const l = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * RAD, e = (23.439 - 4e-7 * n) * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) / RAD, gmst = 280.46061837 + 360.98564736629 * n;
  return { lon: wrap(ra - gmst), lat: Math.asin(Math.sin(e) * Math.sin(l)) / RAD };
}
export const sunVec = d => { const s = subsolar(d); return vec(s.lon, s.lat); };
