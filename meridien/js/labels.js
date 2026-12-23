/* Méridien — names on the globe. A small pool of real text elements moved with transforms: sharp at any size, readable by a
   screen reader's touch exploration off, and never more than a couple of dozen. */
import { project } from './view.js';

export class Labels {
  constructor(root) { this.root = root; this.pool = new Map(); this.free = []; this.next = 0; this.w = new Map(); this.ctx = document.createElement('canvas').getContext('2d'); }
  width(text, font) { const k = font + text; let w = this.w.get(k); if (w === undefined) { this.ctx.font = font; w = this.ctx.measureText(text).width; this.w.set(k, w); } return w; }
  /* items: { key, text, v: [x,y,z], lift, rank, cls, size, font, room (px it may take), dy } — highest rank first */
  choose(items, view, max, area) {
    const keep = new Map(), boxes = []; let n = 0;
    for (const it of items) {
      if (n >= max) break; const p = project(view, it.v, 1 + (it.lift || 0)); if (!p[2] || p[0] < -20 || p[0] > view.W + 20 || p[1] < area.y - 6 || p[1] > area.y + area.h + 30) continue;
      const w = this.width(it.text, `${it.size}px ${it.font}`), h = it.size * 1.25; if (it.room !== undefined && w > it.room) continue;
      const y = p[1] + (it.dy || 0), b = [p[0] - w / 2 - 4, y - h / 2 - 1, p[0] + w / 2 + 4, y + h / 2 + 1];
      if (boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) continue; boxes.push(b); keep.set(it.key, it); n++;
    }
    for (const [k, e] of this.pool) { const it = keep.get(k); if (it) { if (e.it.text !== it.text || e.it.cls !== it.cls || e.it.size !== it.size) this.dress(e.el, it); e.it = it; e.out = 0; e.el.classList.add('on'); keep.delete(k); } else if (!e.out) { e.out = performance.now(); e.el.classList.remove('on'); } }
    for (const [k, it] of keep) { const el = this.free.pop() || this.root.appendChild(document.createElement('span')); this.dress(el, it); this.pool.set(k, { el, it, out: 0 }); }
    this.place(view); requestAnimationFrame(() => { for (const e of this.pool.values()) if (!e.out) e.el.classList.add('on'); });
  }
  dress(el, it) { el.textContent = it.text; el.className = 'lb ' + (it.cls || ''); el.style.fontSize = it.size + 'px'; }
  place(view) {
    const now = performance.now();
    for (const [k, e] of this.pool) {
      if (e.out && now - e.out > 260) { this.pool.delete(k); this.free.push(e.el); e.el.style.transform = 'translate(-999px,-999px)'; continue; }
      const p = project(view, e.it.v, 1 + (e.it.lift || 0)); e.el.style.visibility = p[2] ? '' : 'hidden'; if (p[2]) e.el.style.transform = `translate(${p[0].toFixed(1)}px,${(p[1] + (e.it.dy || 0)).toFixed(1)}px) translate(-50%,-50%)`;
    }
  }
  clear() { for (const [, e] of this.pool) { e.el.classList.remove('on'); if (!e.out) e.out = performance.now(); } }
  get busy() { for (const e of this.pool.values()) if (e.out) return true; return false; }
}
