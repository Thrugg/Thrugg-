/* Safety Net · which copy of the app is running, and how old its data is.
   Pure functions first (also loadable from Node), then the part that listens to the service worker. It runs before the
   other scripts and does not need them, so a page that fails to start can still be updated. */
(function (root) {
  'use strict';
  /* The same text as V in sw.js without "safetynet-". Bump both together (a test compares them), and only ever upwards:
     year.month.day and a letter, so that the later version is also the later text. */
  const VERSION = '2026.12.31a';
  const LIMIT = 13; // months after which dated figures count as out of date

  /* ---------- how old the data is ---------- */
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  /** The last day a written date can mean, as [y, m, d]: 2026-12-28, 2026-12, 2026-Q3 or 2026; the end of "2025-Q4 to 2026-Q3".
      null for anything else. */
  function dayOf(s) {
    const m = /^(\d{4})(?:-(?:Q([1-4])|(\d{2})(?:-(\d{2}))?))?$/.exec(String(s == null ? '' : s).split(' to ').pop()); if (!m) return null;
    const y = +m[1], mo = m[3] ? +m[3] : m[2] ? m[2] * 3 : 12, end = mo >= 1 && mo <= 12 ? new Date(Date.UTC(y, mo, 0)).getUTCDate() : 0, d = m[4] ? +m[4] : end;
    return d >= 1 && d <= end ? [y, mo, d] : null;
  }
  const label = s => { const p = dayOf(s), t = String(s).split(' to ').pop(); if (!p) return 'no date'; return t.length === 10 ? p[2] + ' ' + MON[p[1] - 1] + ' ' + p[0] : t.length === 7 && t[5] !== 'Q' ? MON[p[1] - 1] + ' ' + p[0] : t.length === 7 ? t.slice(5) + ' ' + p[0] : t; };
  /** true when more than `limit` months have passed since the date, null when the date cannot be read */
  function isStale(date, now, limit) {
    const p = dayOf(date); if (!p) return null;
    const n = now || new Date(), i = p[0] * 12 + p[1] - 1 + (limit == null ? LIMIT : limit), y = Math.floor(i / 12), m = i % 12;
    const last = Date.UTC(y, m, Math.min(p[2], new Date(Date.UTC(y, m + 1, 0)).getUTCDate()));
    return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) > last;
  }
  /** One line for a screen: what its data is and from when. list: [{name, date, quiet}]. A quiet entry is named only in the
      warning, once it is out of date, and at most three of them. A date that cannot be read counts as out of date. */
  function stamp(list, now) {
    const late = list.filter(x => isStale(x.date, now) !== false), t = x => x.name + (dayOf(x.date) ? ' (' + label(x.date) + ')' : ' (no date)');
    const quiet = late.filter(x => x.quiet), names = late.filter(x => !x.quiet).concat(quiet.slice(0, 3)).map(t);
    if (quiet.length > 3) names.push((quiet.length - 3) + ' more');
    return { stale: late.length > 0, text: 'Data as of: ' + list.filter(x => !x.quiet).map(x => x.name + ' ' + label(x.date)).join(' · ') + '.',
      warning: late.length ? 'Out of date, more than ' + LIMIT + ' months old: ' + names.join(', ').replace(/, ([^,]*)$/, ' and $1') + '. Look for newer figures before you use them.' : '' };
  }

  /* ---------- a newer copy ----------
     Pages come from the network first, so a page opened online is new while its worker still waits: then the worker is let in
     without a word. Only a page that is older than a worker (left open for days, or opened offline) gets the banner. */
  /** o.page: version of this page. o.waiting, o.active: version of a worker that waits or is in charge; undefined = there is none,
      null = it did not answer. o.first: nothing was installed before. */
  function action(o) {
    if (o.first) return 'none';
    if (o.waiting !== undefined) return o.waiting === null || o.waiting > o.page ? 'banner' : o.waiting === o.page ? 'promote' : 'none';
    return o.active && o.active > o.page ? 'banner' : 'none';
  }
  /** Follows the service worker of this page. Everything it touches is handed in, so the tests can play a browser.
      It reloads only after a tap and at most once in the life of a page: there is no way into a loop. */
  function follow(o) {
    const sw = o.sw, later = o.later || ((f, ms) => setTimeout(f, ms));
    let reg = null, tapped = false, gone = false, last = -Infinity;
    const go = () => { if (!gone) { gone = true; o.reload(); } };
    const look = async () => {
      if (!reg || tapped) return 'none';
      const w = reg.waiting, a = sw.controller || reg.active, first = !a;
      const act = action({ page: o.page, first, waiting: w ? await o.ask(w) : undefined, active: a ? await o.ask(a) : undefined });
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
  }

  const API = { VERSION, LIMIT, dayOf, label, isStale, stamp, action, follow };
  root.STATUS = API;
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  /* ---------- in the browser ---------- */
  const bar = document.getElementById('updateBar'), foot = document.getElementById('verState');
  let ctl = null, put = false;
  const btn = (text, name, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; if (name) b.setAttribute('aria-label', name); b.addEventListener('click', fn); return b; };
  const show = on => {
    if (foot) { foot.textContent = ''; if (on) foot.append(' · a newer version is ready ', btn('Update', 'Update to the newer version', () => ctl.tap())); }
    if (!bar || on === put) return; put = on; bar.textContent = '';   // once put away with "Later" it stays away until the app is opened again; the line at the bottom stays
    if (on) bar.append(btn('A newer version is available — tap to update', '', () => { bar.classList.add('busy'); ctl.tap(); }), btn('×', 'Later', () => { bar.textContent = ''; }));
  };
  const ask = w => new Promise(res => {
    const c = new MessageChannel(), t = setTimeout(() => res(null), 1500);
    c.port1.onmessage = e => { clearTimeout(t); res(String(e.data || '').replace(/^safetynet-/, '') || null); };
    try { w.postMessage({ type: 'version' }, [c.port2]); } catch (e) { res(null); }
  });
  if ('serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:') {
    ctl = follow({ sw: navigator.serviceWorker, page: VERSION, ask, show, reload: () => location.reload() });
    const check = () => ctl.check(Date.now());
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
    window.addEventListener('online', check); setInterval(check, 36e5);
  }
})(typeof window !== 'undefined' ? window : globalThis);
