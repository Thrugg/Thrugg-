/* Firmament — names on the globe. A small pool of real text elements moved with transforms: sharp at any size, readable by a
   screen reader's touch exploration off, and never more than a couple of dozen. */
import { project, unproject, limbFade } from './view.js';

/* names that would touch: the first in the list (the larger country) keeps its place. boxes: [x0, y0, x1, y1] or null → who may show */
export function apart(boxes, gap = 0) { const kept = []; return boxes.map(b => { if (!b || kept.some(o => b[0] - gap < o[2] && b[2] + gap > o[0] && b[1] - gap / 3 < o[3] && b[3] + gap / 3 > o[1])) return false; kept.push(b); return true; }); }
/* how visible a name is: by the angle of its middle and of its two ends round the globe, so that no letter hangs over the limb */
export function presence(view, v, p, w) { let f = limbFade(view, v); for (const s of [-.5, .5]) { if (f <= 0) return 0; const q = unproject(view, p[0] + s * w, p[1]); f = Math.min(f, q ? limbFade(view, q) : 0); } return f; }

export class Labels {
  constructor(root) { this.root = root; this.pool = new Map(); this.free = []; this.next = 0; this.w = new Map(); this.ctx = document.createElement('canvas').getContext('2d'); document.fonts?.addEventListener('loadingdone', () => this.w.clear()); }
  width(text, font) { const k = font + text; let w = this.w.get(k); if (w === undefined) { this.ctx.font = font; w = this.ctx.measureText(text).width; this.w.set(k, w); } return w; }
  /* items: { key, text, v: [x,y,z], lift, rank, cls, size, font, weight, room (px it may take), dy } — highest rank first */
  choose(items, view, max, area) {
    const keep = new Map(), list = [], boxes = [];
    for (const it of items) {
      const p = project(view, it.v, 1 + (it.lift || 0)); if (!p[2] || p[0] < -20 || p[0] > view.W + 20 || p[1] < area.y - 6 || p[1] > area.y + area.h + 30) continue;
      const w = this.width(it.text, `${it.weight || 400} ${it.size}px ${it.font}`); if (it.room !== undefined && w > it.room || presence(view, it.v, p, w) < .04) continue; it.w = w; list.push(it); boxes.push(this.box(it, p));
    }
    apart(boxes, 6).forEach((ok, i) => { if (ok && keep.size < max) { list[i].rank = keep.size; keep.set(list[i].key, list[i]); } });
    for (const [k, e] of this.pool) { const it = keep.get(k); if (it) { if (e.it.text !== it.text || e.it.cls !== it.cls || e.it.size !== it.size) this.dress(e.el, it); e.it = it; e.out = 0; e.el.classList.add('on'); keep.delete(k); } else if (!e.out) { e.out = performance.now(); e.el.classList.remove('on'); } }
    for (const [k, it] of keep) { const el = this.free.pop() || this.root.appendChild(document.createElement('span')); this.dress(el, it); this.pool.set(k, { el, it, out: 0 }); }
    this.place(view); requestAnimationFrame(() => { for (const e of this.pool.values()) if (!e.out) e.el.classList.add('on'); });
  }
  box(it, p) { const y = p[1] + (it.dy || 0), h = it.size * .62; return [p[0] - it.w / 2, y - h, p[0] + it.w / 2, y + h]; }
  dress(el, it) { el.textContent = it.text; el.className = 'lb ' + (it.cls || ''); el.style.fontSize = it.size + 'px'; }
  place(view) {
    const now = performance.now(), on = [];
    for (const [k, e] of this.pool) {
      if (e.out && now - e.out > 260) { this.pool.delete(k); this.free.push(e.el); e.el.style.transform = 'translate(-999px,-999px)'; continue; }
      const p = project(view, e.it.v, 1 + (e.it.lift || 0)); e.el.style.visibility = p[2] ? '' : 'hidden'; const f = p[2] ? presence(view, e.it.v, p, e.it.w) : 0; if (Math.abs(f - (e.f ?? -1)) > .01 || f !== e.f && (f === 0 || f === 1)) { e.f = f; e.el.style.setProperty('--f', f.toFixed(2)); } if (p[2] && f > 0 && !e.out) on.push([e, this.box(e.it, p)]); if (p[2]) e.el.style.transform = `translate(${p[0].toFixed(1)}px,${(p[1] + (e.it.dy || 0)).toFixed(1)}px) translate(-50%,-50%)`;
    }
    /* the globe turns between two choices: names that have drifted together part at once */
    on.sort((a, b) => a[0].it.rank - b[0].it.rank); apart(on.map(o => o[1])).forEach((ok, i) => { if (!ok) { on[i][0].out = now; on[i][0].el.classList.remove('on'); } });
  }
  clear() { for (const [, e] of this.pool) { e.el.classList.remove('on'); if (!e.out) e.out = performance.now(); } }
  get busy() { for (const e of this.pool.values()) if (e.out) return true; return false; }
}
