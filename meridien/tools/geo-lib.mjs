/* area of a lon/lat ring on the sphere, km² */
const R = 6371.0088, rad = Math.PI / 180;
export const ringKm2 = r => { let s = 0; for (let i = 0; i < r.length - 1; i++) s += (r[i + 1][0] - r[i][0]) * rad * (2 + Math.sin(r[i][1] * rad) + Math.sin(r[i + 1][1] * rad)); return Math.abs(s * R * R / 2); };
