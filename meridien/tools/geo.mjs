/* Natural Earth shapes → data/world.json (full), data/world-lite.json (first paint and slow phones) and the outlines in
   data/sub (merged with the facts by facts.mjs). TopoJSON, so neighbours share one border and never gap. */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { feature, mergeArcs } from 'topojson-client';
import { CACHE, DRILL, isoId } from './config.mjs';
import { neDir } from './fetch.mjs';
import { ringKm2 } from './geo-lib.mjs';
import { unitCode } from './units.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)), OUT = join(HERE, '../data'); mkdirSync(join(OUT, 'sub'), { recursive: true });
const shp = k => join(neDir(k), readdirSync(neDir(k)).find(f => f.endsWith('.shp')));
const ms = (...a) => execFileSync(join(HERE, 'node_modules/.bin/mapshaper'), a, { stdio: ['ignore', 'ignore', 'pipe'] });

/* Drop islets below `km2`, but always keep a country's largest island and any that is a real share of it (Kiribati, Tuvalu…). */
function dropIslets(t, layer, km2, share) {
  const f = feature(t, t.objects[layer]).features;
  t.objects[layer].geometries.forEach((g, i) => {
    if (!g.type) throw new Error('empty shape ' + g.id);
    if (g.type !== 'MultiPolygon') return;
    const a = f[i].geometry.coordinates.map(p => ringKm2(p[0])), tot = a.reduce((x, y) => x + y, 0), mx = Math.max(...a);
    g.arcs = g.arcs.filter((_, k) => a[k] === mx || a[k] >= km2 || a[k] >= share * tot);
  });
  const used = new Map(), arcs = [];
  const at = i => { const k = i < 0 ? ~i : i; if (!used.has(k)) { used.set(k, arcs.length); arcs.push(t.arcs[k]); } const n = used.get(k); return i < 0 ? ~n : n; };
  const walk = x => Array.isArray(x) ? x.map(walk) : at(x);
  for (const o of Object.values(t.objects)) for (const g of o.geometries) g.arcs = walk(g.arcs);
  t.arcs = arcs; return t;
}
const tidy = (t, layer) => ({ type: 'Topology', transform: t.transform, arcs: t.arcs, objects: Object.fromEntries(Object.entries(t.objects).map(([k, o]) => [k, { type: 'GeometryCollection', geometries: o.geometries.map(g => ({ type: g.type, id: isoId(g.id), arcs: g.arcs })) }])) });
const write = (name, o) => { const s = JSON.stringify(o); writeFileSync(join(OUT, name), s); console.log(name.padEnd(18), (s.length / 1024).toFixed(0).padStart(5) + ' KB', (zlib.gzipSync(s, { level: 9 }).length / 1024).toFixed(0).padStart(4) + ' KB gz', o.arcs ? o.arcs.reduce((n, a) => n + a.length, 0) + ' points' : ''); };

function world(name, div, max, min, km2, q) {
  const tmp = join(CACHE, name + '.tmp.json');
  /* the simplification follows the size of the country: Luxembourg keeps 150 m of detail, Russia 2.5 km */
  ms(shp('countries'), '-filter-fields', 'ADM0_A3', '-simplify', 'weighted', 'keep-shapes', 'variable', `interval=Math.max(${min},Math.min(${max},Math.sqrt(this.area)/${div}))`, '-rename-layers', 'c', '-o', tmp, 'format=topojson', 'quantization=' + q, 'id-field=ADM0_A3');
  write(name, tidy(dropIslets(JSON.parse(readFileSync(tmp, 'utf8')), 'c', km2, .01)));
}
world('world.json', 330, 2500, 40, 25, 5e5);
world('world-lite.json', 80, 14000, 120, 900, 4e5);

/* subdivisions: the finest level comes from the dataset, the level above (French régions) is dissolved from it */
const cog = p => JSON.parse(readFileSync(join(HERE, 'node_modules/@etalab/decoupage-administratif/data', p + '.json'), 'utf8'));
for (const [k, c] of Object.entries(DRILL)) {
  const tmp = join(CACHE, 'sub-' + k + '.tmp.json'), fine = c.levels.at(-1);
  ms(shp('admin1'), '-filter', `iso_a2=='${k}'`, '-each', 'id=iso_3166_2', '-filter-fields', 'id', '-simplify', 'weighted', 'keep-shapes', 'variable', `interval=Math.max(60,Math.min(${c.detail},Math.sqrt(this.area)/150))`, '-rename-layers', fine, '-o', tmp, 'format=topojson', 'quantization=1000000', 'id-field=id');
  const t = dropIslets(JSON.parse(readFileSync(tmp, 'utf8')), fine, c.island, .02);
  for (const g of t.objects[fine].geometries) g.id = unitCode(k, g.id);
  if (k === 'FR') {
    const reg = new Map(cog('departements').map(d => [d.code, d.region])), by = new Map();
    for (const g of t.objects.dep.geometries) { const r = reg.get(g.id); by.set(r, [...(by.get(r) || []), g]); }
    t.objects = { reg: { type: 'GeometryCollection', geometries: [...by].map(([id, gs]) => ({ ...mergeArcs(t, gs), id })) }, dep: t.objects.dep };
  }
  writeFileSync(join(CACHE, `sub-${k}.json`), JSON.stringify(tidy(t))); console.log('subdivisions', k, Object.entries(t.objects).map(([l, o]) => l + ' ' + o.geometries.length).join(', '));
}
