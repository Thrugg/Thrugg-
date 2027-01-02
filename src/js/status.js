/* ───────────── Which copy of the app is running, and how old the catalogue is ───────────── */
const VERSION = '{{VERSION}}';   // V in sw.js without "cordee-", written in by tools/build.py
const STALE_DAYS = 60;
const dayDiff = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5);   // whole days from a to b

/* The catalogue's age comes from the catalogue itself: the newest date on which a hike was added ("ad") or re-checked ("ck"). */
const Freshness = {
  changed(list) { return list.reduce((m, h) => [h.ad, h.ck].reduce((x, d) => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && d > x ? d : x, m), '') || null; },
  info(list, today = todayISO()) {
    const date = this.changed(list), age = date ? dayDiff(date, today) : null;
    return { date, n: list.length, age, stale: age == null || age > STALE_DAYS, ck: list.filter(h => h.ck).length };
  },
  line(i) { return `${i.n} hikes in the catalogue · ${i.date ? 'last added or re-checked ' + fmtDate(i.date, { y: true }) : 'no date in the catalogue'}`; },
  warning(i) {
    return !i.stale ? '' : i.date
      ? `Out of date, more than ${STALE_DAYS} days old: the catalogue was last changed on ${fmtDate(i.date, { y: true })}. Check closures, huts, lifts and parking fees before you go.`
      : 'The catalogue carries no date, so its age is unknown. Check closures, huts, lifts and parking fees before you go.';
  },
  /* What one hike can say about itself: re-checked on a day, or plainly not. */
  hike(h) {
    if (h.custom) return 'Your own hike: its figures are yours, not the catalogue’s.';
    const own = h.edited ? ' You changed this hike on this account, so some figures are yours.' : '';
    if (h.ck) return `Checked on ${fmtDate(h.ck, { y: true })}.${own}`;
    return (Array.isArray(h.ref) && h.ref.length ? 'Not yet re-checked since it was added.' : 'Not yet re-checked: no source is recorded for its figures.') + own;
  },
  render() {
    const el = $('#catStamp'), i = this.info(HIKES); if (!el) return;
    const warn = this.warning(i);
    el.innerHTML = `${warn ? `<p class="stale" role="note">${esc(warn)}</p>` : ''}<p class="muted">${esc(this.line(i))}</p>`;
  }
};

/* ── A newer copy ──
   The page comes from the network first, so a page opened online is new while its worker still waits: then the worker is let in
   without a word. Only a page older than a worker (left open for days, or opened offline) gets the banner. Same rules as Safety Net. */
const Update = {
  /* page: version of this page. waiting, active: version of a worker; undefined = there is none, null = it did not answer. */
  action(o) {
    if (o.first) return 'none';
    if (o.waiting !== undefined) return o.waiting === null || o.waiting > o.page ? 'banner' : o.waiting === o.page ? 'promote' : 'none';
    return o.active && o.active > o.page ? 'banner' : 'none';
  },
  /* Everything it touches is handed in, so the tests can play a browser. It reloads only after a tap, and at most once. */
  follow(o) {
    const sw = o.sw, later = o.later || ((f, ms) => setTimeout(f, ms));
    let reg = null, tapped = false, gone = false, last = -Infinity;
    const go = () => { if (!gone) { gone = true; o.reload(); } };
    const look = async () => {
      if (!reg || tapped) return 'none';
      const w = reg.waiting, a = sw.controller || reg.active;
      const act = Update.action({ page: o.page, first: !a, waiting: w ? await o.ask(w) : undefined, active: a ? await o.ask(a) : undefined });
      if (tapped) return 'none';
      if (act === 'promote') w.postMessage({ type: 'skip' });
      o.show(act === 'banner');
      return act;
    };
    const tap = () => {
      if (tapped) return; tapped = true;
      const w = reg && reg.waiting; if (!w) return go();   // another tab let the new worker in already
      w.postMessage({ type: 'skip' }); later(go, 4000);    // no word from the worker: the network has the new page anyway
    };
    const check = now => { if (!reg || now - last < 60000) return Promise.resolve('none'); last = now; return Promise.resolve(reg.update()).then(look, () => 'offline'); };
    const watch = n => { if (n) n.addEventListener('statechange', () => { if (n.state === 'installed') look(); }); };
    sw.addEventListener('controllerchange', () => { if (tapped) go(); else look(); });
    const ready = Promise.resolve(sw.register('sw.js')).then(r => { reg = r; watch(r.installing); r.addEventListener('updatefound', () => watch(r.installing)); return look(); }).catch(() => 'none');
    return { tap, check, look, ready };
  },
  ctl: null, on: false, put: false,
  show(on) {
    Update.on = on;
    const st = $('#verState'); if (st) { st.innerHTML = on ? ' · a newer version is ready <button type="button" class="btn ghost small">Update now</button>' : ''; if (on) st.querySelector('button').onclick = () => Update.ctl.tap(); }
    const bar = $('#updateBar'); if (!bar || on === Update.put) return;
    Update.put = on; bar.hidden = !on;   // once put away with × it stays away until the app is opened again; Settings keeps the line
  },
  start() {
    if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
    const ask = w => new Promise(res => {
      const c = new MessageChannel(), t = setTimeout(() => res(null), 1500);
      c.port1.onmessage = e => { clearTimeout(t); res(String(e.data || '').replace(/^cordee-/, '') || null); };
      try { w.postMessage({ type: 'version' }, [c.port2]); } catch (e) { res(null); }
    });
    $('#updateGo').onclick = () => { $('#updateBar').classList.add('busy'); this.ctl.tap(); };
    $('#updateLater').onclick = () => { $('#updateBar').hidden = true; };
    this.ctl = this.follow({ sw: navigator.serviceWorker, page: VERSION, ask, show: this.show, reload: () => location.reload() });
    const check = () => this.ctl.check(Date.now());
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
    addEventListener('online', check); setInterval(check, 36e5);
  }
};
