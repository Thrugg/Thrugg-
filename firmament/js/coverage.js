/* Firmament — the coverage map of the About page: the whole world flat, what the atlas covers lit, its known gaps as open
   circles. Drawn from the same data as the globe, so it can never say something else. */
import { arcsOf } from './mesh.js';
import { RAD, clamp } from './math.js';
import { meet } from './labels.js';
const TOP = 84, LOW = -57, WEST = -169;                             // cut in the Bering Strait, so that neither Aotearoa nor Chukotka is torn
let land = null;
async function shapes() { if (land) return land; const r = await fetch('data/land.json'); if (!r.ok) throw new Error('HTTP ' + r.status); const t = await r.json(), arcs = arcsOf(t); land = t.objects.land.geometries.filter(g => g.id !== 'ATA').flatMap(g => (g.type === 'Polygon' ? [g.arcs] : g.arcs).flat()).map(ring => ring.flatMap(id => { const a = arcs[id < 0 ? ~id : id], o = []; for (let i = 0; i < a.length; i += 2) { const j = id < 0 ? a.length - 2 - i : i; o.push([a[j], a[j + 1]]); } return o; })); return land; }
function star4(c, x, y, r) { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, l = i % 2 ? r * .34 : r; c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); } c.closePath(); }
/* → what stands where, for a tap: [{ x, y, r, key, of }]. names: write the traditions' names, the deeper first, where there is room */
export async function drawCoverage(el, traditions, creatures, gaps, { names = false, lang = 0 } = {}) {
  const rings = await shapes(), W = el.clientWidth || 340, H = Math.round(W * (TOP - LOW) / 360), k = Math.min(devicePixelRatio || 1, 3); el.width = W * k; el.height = H * k; el.style.height = H + 'px'; const c = el.getContext('2d'); c.scale(k, k);
  const marks = [], X = lon => (lon - WEST) / 360 * W, at = lon => X(lon < WEST ? lon + 360 : lon), Y = lat => (TOP - lat) / 360 * W; c.fillStyle = '#140d0b'; c.fillRect(0, 0, W, H);
  c.beginPath(); for (const r of rings) for (const o of [0, 360]) { r.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](X(a + o), Y(b))); c.closePath(); } c.fillStyle = '#5f2215'; c.fill('evenodd');
  /* light on the regions, over land and sea alike */
  c.save(); c.globalCompositeOperation = 'lighter'; for (const t of traditions) for (const [la, lo, r] of t.spots) { const ry = r * 1.2 / 111.2 / 360 * W, rx = ry / Math.max(.25, Math.cos(la * RAD)); for (const o of [-360, 0, 360]) { const x = X(lo + o), y = Y(la); if (x + rx < 0 || x - rx > W) continue; c.save(); c.translate(x, y); c.scale(rx / ry, 1); const g = c.createRadialGradient(0, 0, 0, 0, 0, ry); g.addColorStop(0, t.tier === 1 ? '#a85a2a' : '#7c3f20'); g.addColorStop(1, '#0000'); c.fillStyle = g; c.fillRect(-ry, -ry, 2 * ry, 2 * ry); c.restore(); } } c.restore();
  const s = clamp(W / 360, .9, 1.9); c.strokeStyle = '#f4e7d2'; c.lineWidth = 1.2; for (const g of gaps) { c.beginPath(); c.arc(at(g.at[1]), Y(g.at[0]), 3.1 * s, 0, 7); c.stroke(); marks.push({ x: at(g.at[1]), y: Y(g.at[0]), r: 3, of: g }); }
  c.fillStyle = '#ff9f70'; for (const x of creatures) for (const p of x.pins) { const r = 2.1 * s, a = at(p[1]), b = Y(p[0]); c.beginPath(); c.moveTo(a, b - r); c.lineTo(a + r, b); c.lineTo(a, b + r); c.lineTo(a - r, b); c.closePath(); c.fill(); marks.push({ x: a, y: b, r: 1, key: '#c=' + x.id, of: x }); }
  for (const t of [...traditions].sort((a, b) => b.tier - a.tier)) { const x = at(t.at[1]), y = Y(t.at[0]), r = (t.tier === 1 ? 8 : 5.6) * s; c.fillStyle = '#140d0b'; star4(c, x, y, r + 2); c.fill(); c.fillStyle = t.tier === 1 ? '#ffd999' : '#f4e7d2'; star4(c, x, y, r); c.fill(); if (t.tier === 1) { c.save(); c.translate(x, y); c.rotate(Math.PI / 4); star4(c, 0, 0, r * .72); c.fill(); c.restore(); } marks.push({ x, y, r: r * .8, key: '#t=' + t.id, of: t }); }
  if (names) {
    await document.fonts?.load('700 14px "Firmament Serif"'); const stars = traditions.map(t => ({ t, x: at(t.at[1]), y: Y(t.at[0]), r: (t.tier === 1 ? 8 : 5.6) * s })), kept = []; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const { t, x, y, r } of stars.sort((a, b) => a.t.tier - b.t.tier)) {
      const text = Array.isArray(t.n) ? t.n[lang] : t.n; c.font = `${t.tier === 1 ? 800 : 400} ${t.tier === 1 ? 14.5 : 13.5}px "Firmament Serif", Georgia, serif`; const w = c.measureText(text).width, h = 8;
      for (const [dx, dy] of [[r + 3, 0], [-r - 3 - w, 0], [-w / 2, r + 9], [-w / 2, -r - 8], [r * .6, r + 6], [-r * .6 - w, r + 6], [r * .6, -r - 5], [-r * .6 - w, -r - 5]]) {
        const b = [x + dx, y + dy - h, x + dx + w, y + dy + h]; if (b[0] < 3 || b[2] > W - 3 || kept.some(o => meet(b, o, 3)) || stars.some(o => o.t !== t && b[0] < o.x + o.r * .7 && b[2] > o.x - o.r * .7 && b[1] < o.y + o.r * .7 && b[3] > o.y - o.r * .7)) continue;
        kept.push(b); c.lineWidth = 3.4; c.strokeStyle = '#140d0b'; c.strokeText(text, b[0], y + dy); c.fillStyle = t.tier === 1 ? '#ffe3b3' : '#f4e7d2'; c.fillText(text, b[0], y + dy); break;
      }
    }
  }
  return marks;
}
