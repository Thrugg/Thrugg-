/* Firmament — names on the globe. A small pool of real text elements moved with transforms: sharp at any size, readable by a
   screen reader's touch exploration off, and never more than a couple of dozen. */
import { project, unproject, limbFade } from './view.js';

/* two names that would touch, gap pixels apart sideways and a third of that up and down. boxes: [x0, y0, x1, y1] */
export const meet = (b, o, gap) => b[0] - gap < o[2] && b[2] + gap > o[0] && b[1] - gap / 3 < o[3] && b[3] + gap / 3 > o[1];
/* the first in the list keeps its place → who may show */
export function apart(boxes, gap = 0) { const kept = []; return boxes.map(b => { if (!b || kept.some(o => meet(b, o, gap))) return false; kept.push(b); return true; }); }
/* where a name can stand round a star of radius r: below, right, left, above → [dx, dy] of its middle */
export const SIDES = [(r, w, s) => [0, r * .8 + s * .5 + 4], (r, w) => [r + 4 + w / 2, 0], (r, w) => [-r - 4 - w / 2, 0], (r, w, s) => [0, -r * .8 - s * .5 - 3]];
/* how visible a name is: by the angle of its middle and of its two ends round the globe, so that no letter hangs over the limb */
export function presence(view, v, p, w) { let f = limbFade(view, v); for (const s of [-.5, .5]) { if (f <= 0) return 0; const q = unproject(view, p[0] + s * w, p[1]); f = Math.min(f, q ? limbFade(view, q) : 0); } return f; }

export class Labels {
  constructor(root) { this.root = root; this.pool = new Map(); this.free = []; this.next = 0; this.w = new Map(); this.ctx = document.createElement('canvas').getContext('2d'); document.fonts?.addEventListener('loadingdone', () => this.w.clear()); }
  width(text, font) { const k = font + text; let w = this.w.get(k); if (w === undefined) { this.ctx.font = font; w = this.ctx.measureText(text).width; this.w.set(k, w); } return w; }
  /* items: { key, text, v: [x,y,z], lift, cls, size, font, weight, r (of the star it names), must } — the most important first.
     A name stands below its star, or beside or above it when another name or another star is in the way; if there is no free
     side it is left out, unless it must be there. dots: every star on the globe, { key, p: [x, y], r } */
  choose(items, view, max, area, dots = []) {
    const keep = new Map(), kept = [];
    for (const it of items) {
      if (keep.size >= max) break; const p = project(view, it.v, 1 + (it.lift || 0)); if (!p[2] || p[0] < -20 || p[0] > view.W + 20 || p[1] < area.y - 6 || p[1] > area.y + area.h + 30) continue;
      const w = it.w = this.width(it.text, `${it.weight || 400} ${it.size}px ${it.font}`), was = this.pool.get(it.key), sides = SIDES.map((f, i) => [i, ...f(it.r || 0, w, it.size)]); if (was && !was.out) sides.sort((a, b) => (b[0] === was.it.side) - (a[0] === was.it.side));
      let best = null, least = 1e9; const inX = p[0] > 0 && p[0] < view.W; for (let [side, dx, dy] of sides) {
        if (!dx && inX) dx = Math.min(Math.max(p[0], w / 2 + 6), Math.max(w / 2 + 6, view.W - w / 2 - 6)) - p[0];              // under or over its star, but never cut by the edge
       
        const q = [p[0] + dx, p[1]]; if (presence(view, it.v, q, w) < .04) continue; const b = this.box({ ...it, dx, dy }, p); if (b[1] < area.y - 12 || (side === 1 || side === 2) && (b[0] < 6 || b[2] > view.W - 6)) continue; if (kept.some(o => meet(b, o, 6))) continue;
        const n = dots.reduce((s, d) => s + (d.key !== it.key && b[0] < d.p[0] + d.r && b[2] > d.p[0] - d.r && b[1] < d.p[1] + d.r && b[3] > d.p[1] - d.r ? d.r : 0), 0); if (n < least) { least = n; best = { side, dx, dy, b }; } if (!n) break;
      }
      if (!best || least && !it.must) continue; Object.assign(it, { side: best.side, dx: best.dx, dy: best.dy, rank: keep.size }); kept.push(best.b); keep.set(it.key, it);
    }
    for (const [k, e] of this.pool) { const it = keep.get(k); if (it) { if (e.it.text !== it.text || e.it.cls !== it.cls || e.it.size !== it.size) this.dress(e.el, it); e.it = it; e.out = 0; e.el.classList.add('on'); keep.delete(k); } else if (!e.out) { e.out = performance.now(); e.el.classList.remove('on'); } }
    for (const [k, it] of keep) { const el = this.free.pop() || this.root.appendChild(document.createElement('span')); this.dress(el, it); this.pool.set(k, { el, it, out: 0 }); }
    this.place(view); requestAnimationFrame(() => { for (const e of this.pool.values()) if (!e.out) e.el.classList.add('on'); });
  }
  box(it, p) { const x = p[0] + (it.dx || 0), y = p[1] + (it.dy || 0), h = it.size * .62; return [x - it.w / 2, y - h, x + it.w / 2, y + h]; }
  dress(el, it) { el.textContent = it.text; el.className = 'lb ' + (it.cls || ''); el.style.fontSize = it.size + 'px'; }
  place(view) {
    const now = performance.now(), on = [];
    for (const [k, e] of this.pool) {
      if (e.out && now - e.out > 260) { this.pool.delete(k); this.free.push(e.el); e.el.style.transform = 'translate(-999px,-999px)'; continue; }
      const p = project(view, e.it.v, 1 + (e.it.lift || 0)); e.el.style.visibility = p[2] ? '' : 'hidden'; const f = p[2] ? presence(view, e.it.v, [p[0] + (e.it.dx || 0), p[1]], e.it.w) : 0; if (Math.abs(f - (e.f ?? -1)) > .01 || f !== e.f && (f === 0 || f === 1)) { e.f = f; e.el.style.setProperty('--f', f.toFixed(2)); } if (p[2] && f > 0 && !e.out) on.push([e, this.box(e.it, p)]); if (p[2]) e.el.style.transform = `translate(${(p[0] + (e.it.dx || 0)).toFixed(1)}px,${(p[1] + (e.it.dy || 0)).toFixed(1)}px) translate(-50%,-50%)`;
    }
    /* the globe turns between two choices: names that have drifted together part at once */
    on.sort((a, b) => a[0].it.rank - b[0].it.rank); apart(on.map(o => o[1])).forEach((ok, i) => { if (!ok) { on[i][0].out = now; on[i][0].el.classList.remove('on'); } });
  }
  clear() { for (const [, e] of this.pool) { e.el.classList.remove('on'); if (!e.out) e.out = performance.now(); } }
  get busy() { for (const e of this.pool.values()) if (e.out) return true; return false; }
}
