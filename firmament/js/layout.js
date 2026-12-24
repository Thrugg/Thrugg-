/* Firmament — where each star of a constellation goes. Pure and always the same for the same file. Ancestors sit above their
   descendants; partners, enemies and helpers pull each other close; wide generations are staggered so that the whole stays
   about as tall as a phone. */
const LY = 190, SX = 92, ROW = 5;
const rnd = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; };

export function levels(t) {
  const ids = t.beings.map(b => b.id), up = new Map(ids.map(i => [i, []])), down = new Map(ids.map(i => [i, []]));
  for (const firm of [true, false]) for (const l of t.links) if ((l.type === 'child' || l.type === 'made') && !l.maybe === firm && (firm || !up.get(l.a).length)) { up.get(l.a).push(l.b); down.get(l.b).push(l.a); }
  /* longest way down from the oldest ancestor; a loop in the data is cut where it closes */
  const L = new Map(), at = new Set();
  const go = i => { if (L.has(i)) return L.get(i); if (at.has(i)) return -1; at.add(i); const v = up.get(i).length ? 1 + Math.max(...up.get(i).map(go)) : 0; at.delete(i); L.set(i, v); return v; };
  ids.forEach(go);
  /* someone without known parents stands beside their partner, or just above their children */
  for (let k = 0; k < 3; k++) for (const i of ids) if (!up.get(i).length) {
    const w = t.links.filter(l => l.type === 'wed' && (l.a === i || l.b === i)).map(l => L.get(l.a === i ? l.b : l.a)), c = down.get(i).map(x => L.get(x) - 1);
    if (w.length || c.length) L.set(i, Math.max(0, w.length ? Math.min(Math.max(...w), ...(c.length ? c : [99])) : Math.min(...c)));
  }
  for (let k = 0; k < 3; k++) for (const i of ids) if (!up.get(i).length && !down.get(i).length && !t.links.some(l => l.type === 'wed' && (l.a === i || l.b === i))) {
    const n = t.links.filter(l => l.a === i || l.b === i).map(l => L.get(l.a === i ? l.b : l.a)); if (n.length) L.set(i, Math.max(...n));
  }
  return L;
}

export function layout(t) {
  const L = levels(t), P = new Map(), near = new Map(t.beings.map(b => [b.id, []]));
  for (const l of t.links) { near.get(l.a).push(l); near.get(l.b).push(l); }
  /* families: groups with no tie between them are set apart */
  const seen = new Set(), groups = [];
  for (const b of t.beings) { if (seen.has(b.id)) continue; const g = [], st = [b.id]; seen.add(b.id); while (st.length) { const i = st.pop(); g.push(i); for (const l of near.get(i)) { const o = l.a === i ? l.b : l.a; if (!seen.has(o)) { seen.add(o); st.push(o); } } } groups.push(g); }
  groups.sort((a, b) => b.length - a.length);
  const pull = { child: 1, made: .8, wed: 1.5, sib: .9, form: .9, aide: .6, kin: .6, foe: .45 }, len = { child: 130, made: 130, wed: 92, sib: 100, form: 110, aide: 130, kin: 130, foe: 150 };

  const place = g => {
    const low = Math.min(...g.map(i => L.get(i))), by = new Map(); for (const i of g) { const v = L.get(i) - low; if (!by.has(v)) by.set(v, []); by.get(v).push(i); }
    const X = new Map(); for (const [, r] of by) r.sort().forEach((i, k) => X.set(i, k - (r.length - 1) / 2));
    /* order each generation by where its relatives stand, a few times up and down */
    for (let k = 0; k < 14; k++) for (const v of [...by.keys()].sort((a, b) => (k % 2 ? b - a : a - b))) {
      const r = by.get(v), want = new Map(r.map(i => { const n = near.get(i).map(l => [X.get(l.a === i ? l.b : l.a), pull[l.type]]); return [i, n.length ? n.reduce((s, [x, w]) => s + x * w, 0) / n.reduce((s, [, w]) => s + w, 0) : X.get(i)]; }));
      r.sort((a, b) => want.get(a) - want.get(b) || (a < b ? -1 : 1)).forEach((i, j) => X.set(i, (j - (r.length - 1) / 2) * 1));
    }
    const N = g.map(i => { const r = by.get(L.get(i) - low), n = Math.max(1, Math.ceil(r.length / ROW)), k = r.indexOf(i); return { i, x: X.get(i) * SX / n, y: 0, k, n, v: L.get(i) - low, j: rnd(i) - .5 }; }), of = new Map(N.map(n => [n.i, n]));
    /* the height of a generation grows with the rows it needs */
    let y = 0; for (const v of [...by.keys()].sort((a, b) => a - b)) { const n = Math.max(1, Math.ceil(by.get(v).length / ROW)); y += (n - 1) * 30; for (const i of by.get(v)) { const q = of.get(i); q.home = q.y = y + (q.k % n - (n - 1) / 2) * 66 + q.j * 34; } y += LY + (n - 1) * 30; }
    const E = t.links.filter(l => of.has(l.a) && of.has(l.b)).map(l => [of.get(l.a), of.get(l.b), len[l.type], pull[l.type] * (l.maybe ? .4 : 1)]);
    for (let k = 0; k < 420; k++) {
      const heat = 1 - k / 420, F = new Map(N.map(n => [n, [-n.x * .012, (n.home - n.y) * .22]]));
      for (let a = 0; a < N.length; a++) for (let b = a + 1; b < N.length; b++) { const p = N[a], q = N[b], dx = (p.x - q.x) / 1.35 || .01 * (a - b), dy = p.y - q.y, d2 = dx * dx + dy * dy + 40; if (d2 > 90000) continue; const f = 5200 / d2; F.get(p)[0] += dx * f * .12; F.get(q)[0] -= dx * f * .12; F.get(p)[1] += dy * f * .05; F.get(q)[1] -= dy * f * .05; }
      for (const [p, q, l, w] of E) { const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, f = (d - l) / d * .05 * w; F.get(p)[0] += dx * f; F.get(q)[0] -= dx * f; F.get(p)[1] += dy * f * .25; F.get(q)[1] -= dy * f * .25; }
      for (const n of N) { const [fx, fy] = F.get(n), m = 6 + 40 * heat; n.x += Math.max(-m, Math.min(m, fx)); n.y += Math.max(-m, Math.min(m, fy)); }
    }
    /* two stars of one generation trade places when that untangles the lines around them */
    const at = E.map(([p, q]) => [p, q]), mine = new Map(N.map(n => [n, at.filter(e => e.includes(n))])), side = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0;
    const knot = L_ => { let s = 0; for (const [a, b] of L_) { s += Math.hypot(a.x - b.x, a.y - b.y) * .012; for (const [c, d] of at) if (a !== c && a !== d && b !== c && b !== d && side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b)) s++; } return s; };
    for (let k = 0; k < 4; k++) { let better = false; for (let a = 0; a < N.length; a++) for (let b = a + 1; b < N.length; b++) { const p = N[a], q = N[b]; if (p.v !== q.v) continue; const S = [...new Set([...mine.get(p), ...mine.get(q)])], was = knot(S), swap = () => { [p.x, q.x] = [q.x, p.x]; [p.y, q.y] = [q.y, p.y]; }; swap(); if (knot(S) < was - .01) better = true; else swap(); } if (!better) break; }
    /* room for the names: two stars never closer than a name is wide, or a line is high */
    for (let k = 0; k < 160; k++) { let moved = false; for (let a = 0; a < N.length; a++) for (let b = a + 1; b < N.length; b++) { const p = N[a], q = N[b], dx = q.x - p.x, dy = q.y - p.y; if (Math.abs(dy) >= 46 || Math.abs(dx) >= 84) continue; const s = (84 - Math.abs(dx)) / 2 + .5, e = dx === 0 ? 1 : Math.sign(dx); p.x -= e * s; q.x += e * s; moved = true; } if (!moved) break; }
    /* a child never above its parent */
    for (let k = 0; k < 40; k++) { let moved = false; for (const l of t.links) if (l.type === 'child' && !l.maybe && of.has(l.a) && L.get(l.a) > L.get(l.b)) { const c = of.get(l.a), p = of.get(l.b); if (c.y < p.y + 30) { const m = (p.y + 30 - c.y) / 2 + .5; c.y += m; p.y -= m; moved = true; } } if (!moved) break; }
    const x0 = Math.min(...N.map(n => n.x)), x1 = Math.max(...N.map(n => n.x)), y0 = Math.min(...N.map(n => n.y)), y1 = Math.max(...N.map(n => n.y));
    return { N, x0, x1, y0, y1, w: x1 - x0, h: y1 - y0 };
  };
  const G = groups.map(place), main = G[0], W = Math.max(main ? main.w : 0, 420);
  if (main) for (const n of main.N) P.set(n.i, { x: n.x - (main.x0 + main.x1) / 2, y: n.y - main.y0 });
  /* the rest in rows underneath, like the loose stars at the foot of a chart */
  let x = 0, y = (main ? main.h : 0) + 120, row = [], high = 0; const flush = () => { const total = row.reduce((s, r) => s + r.w, 0) + 100 * (row.length - 1); let at = -total / 2; for (const r of row) { for (const n of r.N) P.set(n.i, { x: at + n.x - r.x0, y: y + n.y - r.y0 + n.j * 36 }); at += r.w + 100; } y += high + 104; row = []; x = 0; high = 0; };
  for (const g of G.slice(1)) { if (x + g.w > W && row.length) flush(); row.push(g); x += g.w + 100; high = Math.max(high, g.h); } if (row.length) flush();
  return P;
}
