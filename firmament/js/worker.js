/* Firmament — the land is unpacked and cut into triangles here, off the page's own thread, so the globe never drops a frame. */
import { build, lines, buffers } from './mesh.js';
self.onmessage = e => {
  try { const t = JSON.parse(e.data), land = build(t, 'land'), rivers = lines(t, 'rivers'); self.postMessage({ out: { land, rivers } }, [...buffers(land), rivers.line.buffer]); }
  catch (err) { self.postMessage({ error: String(err && err.message || err) }); }
};
