/* Méridien — the shapes are unpacked and cut here, off the page's own thread, so the globe never drops a frame for them. */
import { build, buffers } from './mesh.js';
self.onmessage = async e => {
  const { id, url, names, topo } = e.data;
  try {
    let t = topo; if (!t) { const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); t = await r.json(); }
    const out = (names || Object.keys(t.objects)).map(n => build(t, n));
    self.postMessage({ id, out }, out.flatMap(buffers));
  } catch (err) { self.postMessage({ id, error: String(err && err.message || err) }); }
};
