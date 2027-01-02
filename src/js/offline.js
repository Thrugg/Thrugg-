/* ───────────── Prepare offline: everything one hike needs without signal ─────────────
   The map around the route in the default Cordée style and the 3D terrain (the two sources whose terms allow copies), the traced line,
   the GPX file, the car parks, the forecast with its time, and the daylight times. Map tiles go into a browser cache of their own per
   hike, which the service worker never trims; the rest goes into a small database, not into the logbook's storage. */
const PACK_NET = { vector: [5, 14], dem: [6, 13] };   // zoom levels kept
const PACK_KB = { vector: { 5: 300, 6: 300, 7: 300, 8: 320, 9: 220, 10: 140, 11: 80, 12: 45, 13: 25, 14: 14 }, dem: 135, glyph: 52 };   // usual sizes, measured January 2027; only for the estimate before
const GLYPH_RANGES = ['0-255', '256-511'];
const Packs = {
  busy: null, memo: {},
  name: () => window.Cloud && Cloud.db ? Cloud.db('cordee-packs') : 'cordee-packs',   // each account its own
  cacheName(id) { return 'cordee-pack-1:' + this.name() + ':' + id; },
  db() {
    return new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('This browser keeps nothing for offline use'));
      const r = indexedDB.open(window.Cloud && Cloud.db ? Cloud.db('cordee-packs') : 'cordee-packs', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('packs', { keyPath: 'id' });
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
  },
  async store(mode, f) {
    const db = await this.db();
    try { return await new Promise((res, rej) => { const t = db.transaction('packs', mode), q = f(t.objectStore('packs')); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error || new Error('Storage refused')); }); }
    finally { db.close(); }
  },
  async get(id) { if (!(id in this.memo)) this.memo[id] = await this.store('readonly', s => s.get(id)).then(r => r || null, () => null); return this.memo[id]; },

  /* ── What to save ── */
  /* The rectangle around the line, the route points and the listed car parks, with about a kilometre to spare. */
  box(h) {
    const r = Routes.cached(h), P = (r && r.c ? r.c.map(c => [c[1], c[0]]) : []).concat(h.p, (h.pk || []).filter(c => c.p && hav(c.p, h.start) < 10).map(c => c.p));
    const la = P.map(p => p[0]), lo = P.map(p => p[1]), dy = 1.1 / 111.2, dx = dy / Math.cos(la[0] * Math.PI / 180);
    return { s: Math.min(...la) - dy, n: Math.max(...la) + dy, w: Math.min(...lo) - dx, e: Math.max(...lo) + dx };
  },
  cells(b, z, ring = 0) {
    const n = 2 ** z, X = lo => Math.floor((lo + 180) / 360 * n), Y = la => Math.floor((1 - Math.asinh(Math.tan(la * Math.PI / 180)) / Math.PI) / 2 * n), out = [];
    for (let x = X(b.w) - ring; x <= X(b.e) + ring; x++) for (let y = Y(b.n) - ring; y <= Y(b.s) + ring; y++) out.push([z, x, y]);
    return out;
  },
  /* One ring more around the lower zooms, so the surroundings draw when you zoom out. */
  plan(h) {
    const b = this.box(h), V = [], D = [];
    for (let z = PACK_NET.vector[0]; z <= PACK_NET.vector[1]; z++) V.push(...this.cells(b, z, z <= 11 ? 1 : 0));
    for (let z = PACK_NET.dem[0]; z <= PACK_NET.dem[1]; z++) D.push(...this.cells(b, z, z <= 11 ? 1 : 0));
    const glyphs = [F_REG, F_BOLD, F_IT].flatMap(f => GLYPH_RANGES.map(r => GLYPHS.replace('{fontstack}', encodeURIComponent(f[0])).replace('{range}', r)));
    const kb = V.reduce((t, c) => t + PACK_KB.vector[c[0]], 0) + D.length * PACK_KB.dem + glyphs.length * PACK_KB.glyph;
    return { V, D, glyphs, n: V.length + D.length + glyphs.length, mb: kb / 1000 };
  },
  size: bytes => (bytes / 1e6 < 10 ? (bytes / 1e6).toFixed(1) : Math.round(bytes / 1e6)) + ' MB',

  /* ── Saving ── */
  async prepare(h, tell = () => { }) {
    if (this.busy) throw new Error('Another hike is being prepared'); const job = this.busy = { id: h.id, stop: false };
    try {
      const before = await this.get(h.id), undo = async () => { if (!before) await this.remove(h.id); };   // stopping a refresh leaves what was there
      const line = await Routes.get(h).catch(() => Routes.cached(h));
      const tj = await fetchT(OFM, {}, 20000).catch(() => null); if (!tj || !tj.ok) throw new Error('The map service cannot be reached. Try again with signal');
      const tjText = await tj.text(), tpl = JSON.parse(tjText).tiles[0], plan = this.plan(h), cache = await caches.open(this.cacheName(h.id));
      const put = (t, c) => t.replace('{z}', c[0]).replace('{x}', c[1]).replace('{y}', c[2]);
      const list = [...plan.V.map(c => ({ u: put(tpl, c), k: put('https://tiles.openfreemap.org/planet/any/{z}/{x}/{y}.pbf', c) })), ...plan.D.map(c => ({ u: put(TERRARIUM, c) })), ...plan.glyphs.map(u => ({ u }))];
      let bytes = 0, done = 0, full = false; const keys = list.map(t => t.k || t.u), miss = [];
      const keep = async (key, body, type) => { await cache.put(key, new Response(body, { headers: { 'content-type': type || 'application/octet-stream' } })); };
      await keep(OFM, tjText, 'application/json');
      const next = async () => {
        while (list.length && !job.stop && !full) {
          const t = list.shift(), key = t.k || t.u;
          try {
            let r = await cache.match(key);
            if (!r) { r = await fetchT(t.u, {}, 30000); if (!r.ok) throw new Error(r.status); const b = await r.arrayBuffer(); bytes += b.byteLength; try { await keep(key, b, r.headers.get('content-type')); } catch (e) { full = true; throw e; } }
            else bytes += (await r.arrayBuffer()).byteLength;
          } catch (e) { miss.push(key); }
          tell(++done, keys.length);
        }
      };
      await Promise.all(Array.from({ length: 6 }, next));
      if (job.stop) { await undo(); return null; }
      if (full) { await undo(); throw new Error('This device has no room left for it'); }
      const old = new Set([OFM, ...keys].map(k => new URL(k).href)); for (const r of await cache.keys()) if (!old.has(r.url)) await cache.delete(r);   // left over from an earlier route
      const wx = await loadDetailWx(h).catch(() => null), osm = await Parking.osm(h).catch(() => null), today = todayISO(), sun = [];
      for (let i = 0; i < 14; i++) { const d = new Date(today + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + i); const iso = d.toISOString().slice(0, 10), s = sunTimes(iso, h.start[0], h.start[1]); sun.push({ d: iso, rise: s.rise, set: s.set }); }
      const pic = Media.photo(h); if (pic) await fetchT(Media.src(pic, true), {}, 15000).then(r => r.blob(), () => 0);   // passes through the service worker, which keeps it
      const pack = { id: h.id, v: 1, ts: Date.now(), wk: Routes.key(h), line: line && line.c ? { c: line.c, src: line.src } : null, gpx: line && line.c ? GpxOut.text(h) : null, pk: h.pk || [], osm, wx: wx ? { ts: wx.ts, th: wx.th, top: wx.top } : null, sun, keys, bytes };
      await this.store('readwrite', s => s.put(pack)); this.memo[h.id] = pack;
      return pack;
    } finally { this.busy = null; }
  },
  cancel() { if (this.busy) this.busy.stop = true; },
  async remove(id) { await caches.delete(this.cacheName(id)); await this.store('readwrite', s => s.delete(id)).catch(() => { }); this.memo[id] = null; },

  /* ── What is really there, looked up each time rather than remembered ── */
  async state(h, now = Date.now()) {
    const p = await this.get(h.id); if (!p) return { s: 'none', missing: [] };
    const missing = []; let have = new Set();
    try { if (await caches.has(this.cacheName(h.id))) have = new Set((await (await caches.open(this.cacheName(h.id))).keys()).map(r => r.url)); } catch (e) { }
    const gone = p.keys.filter(k => !have.has(new URL(k).href)).length, shell = await this.shell();
    return { s: 'x', p, ...this.judge(h, p, { gone, toc: have.has(OFM), shell, now, missing }) };
  },
  /* Pure: what a pack lacks, in plain words. */
  judge(h, p, { gone, toc, shell, now, missing = [] }) {
    const last = p.wx && p.wx.top && p.wx.top.daily ? p.wx.top.daily.time.slice(-1)[0] : null, today = new Date(now - new Date(now).getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    if (!shell) missing.push('the app itself (close Cordée and open it once more with signal)');
    if (gone || !toc) missing.push(`${gone || 'some'} of ${p.keys.length} map tiles`);
    if (!p.line) missing.push('the traced line and its GPX file'); else if (p.wk !== Routes.key(h)) missing.push('the new route (it changed after you prepared this)');
    if (!p.wx) missing.push('the forecast'); else if (!last || last < today) missing.push('a forecast for today (the saved one has run out)');
    if (!p.osm) missing.push('car parks from OpenStreetMap' + (p.pk.length ? ' (the listed ones are saved)' : ''));
    return { s: missing.length ? 'partial' : 'ready', missing };
  },
  /* Does the app open without signal? Only if the service worker runs this page and has the page, the catalogue and the map library. */
  async shell() {
    try { if (!navigator.serviceWorker || !navigator.serviceWorker.controller) return false; const has = await Promise.all(['./', 'data/hikes.json', 'data/routes.json', 'vendor/maplibre-gl.js', 'cloud.js'].map(u => caches.match(new URL(u, location.href.split('#')[0]).href))); return has.every(Boolean); } catch (e) { return false; }
  },

  /* ── Used when the network does not answer ── */
  async weather(h) { const p = await this.get(h.id); return p && p.wx && p.wx.top && p.wx.top.daily.time.some(d => d >= todayISO()) ? { ...p.wx, pack: true } : null; },
  async parking(h) { const p = await this.get(h.id); return p && p.osm ? p.osm : null; },
  async line(h) { const p = await this.get(h.id); return p && p.line && p.wk === Routes.key(h) ? p.line : null; },

  /* ── The section in a hike ── */
  async render(h) {
    const box = $('#dOff'); if (!box || UI.detailId !== h.id) return;
    if (this.busy && this.busy.id === h.id) return;
    const can = window.caches && window.indexedDB && navigator.serviceWorker && window.isSecureContext;
    if (!can) { box.innerHTML = '<p class="muted">This browser, or this way of opening the app, cannot keep a hike for offline use.</p>'; return; }
    const st = await this.state(h); if (UI.detailId !== h.id || !$('#dOff')) return;
    const limits = 'For the Cordée relief map and 3D terrain only. Satellite, topo, swisstopo and the trails overlay always need signal.', p = st.p;
    const sun = p && p.sun.find(x => x.d === todayISO()), what = 'the map around the route, the line, its GPX file, the car parks, the forecast and the daylight times';
    const head = { none: ['off-none', 'Not prepared'], partial: ['off-part', 'Partly ready'], ready: ['off-ok', 'Ready offline'] }[st.s];
    box.innerHTML = `<div class="off ${head[0]}"><div class="off-head"><i aria-hidden="true"></i><b>${head[1]}</b>${p ? `<span class="muted">${this.size(p.bytes)} · saved ${esc(stampTime(p.ts))}</span>` : ''}</div>
      ${st.s === 'none' ? `<p>Saves ${what} on this device: about ${Math.max(1, Math.round(this.plan(h).mb))} MB.</p>` : ''}
      ${st.s === 'partial' ? `<p><b>Missing:</b> ${esc(st.missing.join('; '))}.</p>` : ''}
      ${p && p.wx ? `<p>Forecast of ${esc(stampTime(p.wx.ts))}, up to ${fmtDate(p.wx.top.daily.time.slice(-1)[0], { wd: true })}.${sun ? ` Today: sunrise ${hhmm(sun.rise)}, sunset ${hhmm(sun.set)}.` : ''}</p>` : ''}
      <p class="muted">${limits}${S.base !== 'cordee' ? ' You are looking at another map style now.' : ''}</p>
      <div class="off-acts"><button type="button" class="btn ${st.s === 'ready' ? 'ghost' : 'primary'} small" id="offGo">${st.s === 'none' ? 'Prepare offline' : st.s === 'partial' ? 'Get what is missing' : 'Refresh'}</button>${p ? '<button type="button" class="btn ghost small" id="offRm">Remove</button>' : ''}${S.base !== 'cordee' ? '<button type="button" class="btn ghost small" id="offBase">Use the Cordée map</button>' : ''}</div></div>`;
    $('#offGo').onclick = () => this.go(h);
    const rm = $('#offRm'); if (rm) Dlg.confirmBtn(rm, 'Tap again to remove', async () => { await this.remove(h.id); toast('Removed from this device'); this.render(h); });
    const bs = $('#offBase'); if (bs) bs.onclick = () => { setBase('cordee'); this.render(h); };
  },
  async go(h) {
    const box = $('#dOff'); if (!box) return;
    if (this.busy) return toast('Another hike is being prepared');
    box.innerHTML = '<div class="off off-busy"><div class="off-head"><i aria-hidden="true"></i><b>Saving…</b><span class="muted" id="offN" role="status"></span></div><div class="fly-bar"><i id="offBar"></i></div><div class="off-acts"><button type="button" class="btn ghost small" id="offStop">Stop</button></div></div>';
    $('#offStop').onclick = () => this.cancel();
    delete WXD[h.id + JSON.stringify(h.p) + h.mx];   // a fresh forecast, not the one from half an hour ago
    try {
      const p = await this.prepare(h, (n, of) => { if (UI.detailId === h.id && $('#offN')) { $('#offN').textContent = `${n} of ${of} map tiles`; $('#offBar').style.width = Math.round(n / of * 100) + '%'; } });
      toast(p ? h.n + ': saved on this device' : 'Stopped');
    } catch (e) { toast('Not saved: ' + e.message, 5000); }
    this.render(h);
  }
};
