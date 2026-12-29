/* Hub — which dots of the globe stand on land: node hub/tools/land.mjs > hub/js/land.js
   The dots are spread evenly over the sphere (a golden-angle spiral, see at() in js/globe.js); this keeps one bit for each, from the outlines
   Méridien ships (Natural Earth, public domain). Only needed again if the number of dots changes. */
import { readFileSync } from 'node:fs';
import { N, at } from '../js/dots.js';
const w = JSON.parse(readFileSync(new URL('../../meridien/data/world-lite.json', import.meta.url), 'utf8')), { scale: k, translate: o } = w.transform;
const arcs = w.arcs.map(a => { let x = 0, y = 0; return a.map(([dx, dy]) => [(x += dx) * k[0] + o[0], (y += dy) * k[1] + o[1]]); }), arc = i => i < 0 ? [...arcs[~i]].reverse() : arcs[i];
const rings = Object.values(w.objects).flatMap(c => c.geometries).flatMap(g => g.type === 'Polygon' ? [g.arcs] : g.arcs || []).map(p => p.map(r => r.flatMap(arc)));
const box = rings.map(p => p[0].reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [999, 999, -999, -999]));
const inside = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [d, e] = r[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const bits = new Uint8Array(Math.ceil(N / 8)); let n = 0;
for (let i = 0; i < N; i++) { const [x, y] = at(i); if (rings.some((p, q) => x >= box[q][0] && x <= box[q][2] && y >= box[q][1] && y <= box[q][3] && inside(x, y, p[0]) && !p.slice(1).some(h => inside(x, y, h)))) { bits[i >> 3] |= 1 << (i & 7); n++; } }
console.error(`${n} of ${N} dots on land (${(100 * n / N).toFixed(1)} %)`);
console.log(`/* Hub — made by tools/land.mjs from Natural Earth outlines (public domain): one bit per dot of the globe, set where there is land. */\nexport const LAND = '${Buffer.from(bits).toString('base64')}';`);
