/* Firmament — from a TopoJSON file to things the graphics card and the finger understand. Runs in the worker (worker.js), in
   the page as a fallback, and in the tests. Shapes are cut into triangles in longitude/latitude, then every edge longer than
   5° is halved until it hugs the sphere; an edge shared by two shapes is always halved at the same place, so no gaps. */
import earcut from '../vendor/earcut.mjs';
import { vec, angle, norm } from './math.js';

const STEP = 5 * Math.PI / 180, DLON = 30;
const long = (ax, ay, bx, by, a, b) => Math.abs(ax - bx) > DLON || (Math.abs(ax - bx) + Math.abs(ay - by) > 4.9 && angle(a, b) > STEP);
/* edges that only exist because a flat map has sides: the 180° meridian where Russia, Fiji and Antarctica are cut, and the pole */
const seam = (ax, ay, bx, by) => (Math.abs(ax) > 179.99 && Math.abs(bx) > 179.99 && ax * bx > 0) || (ay < -89.98 && by < -89.98);

export function arcsOf(t) {
  const { scale: [sx, sy], translate: [tx, ty] } = t.transform;
  return t.arcs.map(a => { let x = 0, y = 0; const o = new Float64Array(a.length * 2); a.forEach((p, i) => { x += p[0]; y += p[1]; o[2 * i] = x * sx + tx; o[2 * i + 1] = y * sy + ty; }); return o; });
}
function ringOf(ids, arcs) {
  const r = [];
  ids.forEach((id, k) => {
    const a = arcs[id < 0 ? ~id : id], n = a.length / 2;
    for (let i = k ? 1 : 0; i < n; i++) { const j = id < 0 ? n - 1 - i : i; r.push(a[2 * j], a[2 * j + 1]); }
  });
  return r;                                                         // closed: the last point repeats the first
}
const flatArea = r => { let s = 0; for (let i = 0; i < r.length - 2; i += 2) s += r[i] * r[i + 3] - r[i + 2] * r[i + 1]; return s / 2; };

export function build(topo, name) {
  const arcs = arcsOf(topo), G = topo.objects[name].geometries, ids = G.map(g => g.id);
  const pos = [], fid = [], idx = [], tri = [], out = [], outr = [], ll = [], rs = [0], ps = [0], fs = [0], caps = [];
  const users = new Map();                                          // arc → the features that use it
  const seg = (list, ax, ay, bx, by, a, b, deep = 0) => {
    if (deep < 8 && long(ax, ay, bx, by, a, b)) { const mx = (ax + bx) / 2, my = (ay + by) / 2, m = vec(mx, my); seg(list, ax, ay, mx, my, a, m, deep + 1); seg(list, mx, my, bx, by, m, b, deep + 1); }
    else list.push(a[0], a[1], a[2], b[0], b[1], b[2]);
  };

  G.forEach((g, f) => {
    const polys = (g.type === 'Polygon' ? [g.arcs] : g.arcs || []).map(p => p.map(r => {
      for (const id of r) { const k = id < 0 ? ~id : id; if (!users.has(k)) users.set(k, new Set()); users.get(k).add(f); }
      return ringOf(r, arcs);
    }));
    const t0 = idx.length, o0 = out.length / 6;
    for (const p of polys) {
      const flat = [], holes = [];
      p.forEach((r, i) => {
        for (const v of r) ll.push(v); rs.push(ll.length / 2);
        if (i) holes.push(flat.length / 2); for (let k = 0; k < r.length - 2; k++) flat.push(r[k]);
        /* outline: outer rings anticlockwise seen from space, holes the other way, so walls know their outside */
        const ccw = flatArea(r) > 0, ok = ccw === (i === 0), n = r.length / 2;
        for (let k = 0; k < n - 1; k++) {
          const a = ok ? k : n - 1 - k, b = ok ? k + 1 : n - 2 - k, ax = r[2 * a], ay = r[2 * a + 1], bx = r[2 * b], by = r[2 * b + 1];
          if (!seam(ax, ay, bx, by)) seg(out, ax, ay, bx, by, vec(ax, ay), vec(bx, by));
        }
      });
      ps.push(rs.length - 1);
      /* triangles, refined */
      const P = flat, V = [], base = pos.length / 3, mid = new Map();
      const add = (x, y) => { P.push(x, y); const v = vec(x, y); V.push(v); pos.push(v[0], v[1], v[2]); fid.push(f); return V.length - 1; };
      const n0 = flat.length / 2; for (let i = 0; i < n0; i++) { const v = vec(P[2 * i], P[2 * i + 1]); V.push(v); pos.push(v[0], v[1], v[2]); fid.push(f); }
      const T = earcut(flat, holes, 2), stack = []; for (let i = 0; i < T.length; i += 3) stack.push(T[i], T[i + 1], T[i + 2]);
      const half = (a, b) => { const k = a < b ? a * 4194304 + b : b * 4194304 + a; let m = mid.get(k); if (m === undefined) { m = add((P[2 * a] + P[2 * b]) / 2, (P[2 * a + 1] + P[2 * b + 1]) / 2); mid.set(k, m); } return m; };
      while (stack.length) {
        const c = stack.pop(), b = stack.pop(), a = stack.pop(), L = (i, j) => long(P[2 * i], P[2 * i + 1], P[2 * j], P[2 * j + 1], V[i], V[j]), D = (i, j) => Math.hypot(P[2 * i] - P[2 * j], P[2 * i + 1] - P[2 * j + 1]);
        const ab = L(a, b), bc = L(b, c), ca = L(c, a), k = ab + bc + ca;
        if (!k) { idx.push(base + a, base + b, base + c); continue; }
        if (k === 3) { const x = half(a, b), y = half(b, c), z = half(c, a); stack.push(a, x, z, x, b, y, z, y, c, x, y, z); continue; }
        /* always the longest of the edges that need it: a needle would otherwise be cut for ever */
        const p = ab ? D(a, b) : -1, q = bc ? D(b, c) : -1, r = ca ? D(c, a) : -1;
        if (p >= q && p >= r) { const x = half(a, b); stack.push(a, x, c, x, b, c); }
        else if (q >= r) { const x = half(b, c); stack.push(a, b, x, a, x, c); }
        else { const x = half(c, a); stack.push(a, b, x, x, b, c); }
      }
    }
    fs.push(ps.length - 1); tri.push(t0, idx.length - t0); outr.push(o0, out.length / 6 - o0);
    /* a cone around the whole feature, to skip what is out of sight */
    let s = [0, 0, 0]; for (let i = 6 * o0; i < out.length; i += 6) { s[0] += out[i]; s[1] += out[i + 1]; s[2] += out[i + 2]; }
    s = norm(s); let m = 1; for (let i = 6 * o0; i < out.length; i += 6) m = Math.min(m, s[0] * out[i] + s[1] * out[i + 1] + s[2] * out[i + 2]);
    caps.push(s[0], s[1], s[2], ids[f] === 'ATA' ? Math.PI : Math.acos(Math.max(-1, m)));
  });

  /* border lines by arc, once each, grouped by area of the globe; coast (one user) and frontier (two) are drawn differently */
  const cells = new Map(), next = G.map(() => new Set());
  for (const [k, u] of users) {
    const a = arcs[k], kind = u.size > 1 ? 1 : 0, w = a.length / 2;
    if (kind) { const l = [...u]; for (const x of l) for (const y of l) if (x !== y) next[x].add(y); }
    const mx = a[2 * (w >> 1)], my = a[2 * (w >> 1) + 1], key = kind + ':' + Math.floor(mx / 30) + ':' + Math.floor(my / 30);
    if (!cells.has(key)) cells.set(key, []); const list = cells.get(key);
    for (let i = 0; i < w - 1; i++) { const ax = a[2 * i], ay = a[2 * i + 1], bx = a[2 * i + 2], by = a[2 * i + 3]; if (!seam(ax, ay, bx, by)) seg(list, ax, ay, bx, by, vec(ax, ay), vec(bx, by)); }
  }
  let nl = 0; for (const l of cells.values()) nl += l.length;
  const line = new Float32Array(nl), chunks = []; let o = 0;
  for (const [key, l] of [...cells].sort((a, b) => a[0] < b[0] ? -1 : 1)) {
    if (!l.length) continue; line.set(l, o); let s = [0, 0, 0]; for (let i = 0; i < l.length; i += 6) { s[0] += l[i]; s[1] += l[i + 1]; s[2] += l[i + 2]; }
    s = norm(s); let m = 1; for (let i = 0; i < l.length; i += 3) m = Math.min(m, s[0] * l[i] + s[1] * l[i + 1] + s[2] * l[i + 2]);
    chunks.push({ kind: +key[0], s: o / 6, n: l.length / 6, c: s, r: Math.acos(Math.max(-1, m)) }); o += l.length;
  }
  /* a tint number for each feature such that neighbours differ */
  const tint = new Uint8Array(G.length); [...G.keys()].sort((a, b) => next[b].size - next[a].size).forEach(i => { const no = new Set([...next[i]].filter(j => tint[j]).map(j => tint[j])); let c = 1 + i % 5, n = 0; while (no.has(c) && n++ < 9) c = c % 9 + 1; tint[i] = c; });

  return {
    name, ids, tint, tri: Uint32Array.from(tri), outr: Uint32Array.from(outr), chunks, line, pos: Float32Array.from(pos), fid: Uint16Array.from(fid), idx: Uint32Array.from(idx), out: Float32Array.from(out),
    ll: Float32Array.from(ll), rs: Uint32Array.from(rs), ps: Uint32Array.from(ps), fs: Uint32Array.from(fs), caps: Float32Array.from(caps)
  };
}
/* lines on their own (rivers), as segments grouped by area of the globe */
export function lines(topo, name) {
  const arcs = arcsOf(topo), cells = new Map(); for (const g of topo.objects[name].geometries) for (const l of g.type === 'LineString' ? [g.arcs] : g.arcs) for (const id of l) {
    const a = arcs[id < 0 ? ~id : id], w = a.length / 2, k = Math.floor(a[2 * (w >> 1)] / 20) + ':' + Math.floor(a[2 * (w >> 1) + 1] / 20); if (!cells.has(k)) cells.set(k, []); const o = cells.get(k);
    for (let i = 0; i < w - 1; i++) o.push(...vec(a[2 * i], a[2 * i + 1]), ...vec(a[2 * i + 2], a[2 * i + 3]));
  }
  let n = 0; for (const l of cells.values()) n += l.length; const line = new Float32Array(n), chunks = []; let o = 0;
  for (const l of cells.values()) { line.set(l, o); let s = [0, 0, 0]; for (let i = 0; i < l.length; i += 3) { s[0] += l[i]; s[1] += l[i + 1]; s[2] += l[i + 2]; } s = norm(s); let m = 1; for (let i = 0; i < l.length; i += 3) m = Math.min(m, s[0] * l[i] + s[1] * l[i + 1] + s[2] * l[i + 2]); chunks.push({ s: o / 6, n: l.length / 6, c: s, r: Math.acos(Math.max(-1, m)) }); o += l.length; }
  return { line, chunks };
}
export const buffers = m => Object.values(m).filter(v => ArrayBuffer.isView(v)).map(v => v.buffer);
