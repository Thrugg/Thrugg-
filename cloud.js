/* Cloud save for every app on this site.
   One Supabase project and one sign-in per device; data is kept per app in the table app_state
   (Cordée keeps its finer-grained items in cordee_items). The project URL and the publishable key
   below are meant to be public: row-level security only lets a signed-in owner read their own rows.
   One browser, one account at a time: see "Whose data is on this device" below. */
(function () {
  'use strict';
  const CFG = {
    url: 'https://usgsrhwnnmumsbdgcgib.supabase.co',
    key: 'sb_publishable_J1dwK1TQB5ar7ebeplw1yA_f4a1HEt3'
  };
  /* supabase-js 2.117.3, kept in this repository next to this file (vendor/), so no other site can change it */
  const SUPA_JS = ((document.currentScript && document.currentScript.src) || '').replace(/cloud\.js.*$/, '') + 'vendor/supabase.js';
  const rawSet = Storage.prototype.setItem, rawRemove = Storage.prototype.removeItem;
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { rawSet.call(localStorage, k, v); } catch (e) { } };
  const readMeta = app => { try { return JSON.parse(lsGet('cloud.meta.' + app)) || {}; } catch (e) { return {}; } };
  const writeMeta = (app, m) => lsSet('cloud.meta.' + app, JSON.stringify(m));
  let sb = null, loading = null;
  const GONE = {};                                         // thrown when the device changed hands during a sync
  const watched = new Map();                               // localStorage key → what to do when an app writes it
  const listeners = new Set();
  const parse = s => { if (s == null) return null; try { return JSON.parse(s); } catch (e) { return s; } };
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const canon = v => isObj(v) ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}' : Array.isArray(v) ? '[' + v.map(canon).join(',') + ']' : JSON.stringify(v === undefined ? null : v);
  const same = (a, b) => canon(a) === canon(b);
  const without = (v, skip) => { if (!isObj(v) || !skip.length) return v; const o = {}; for (const k in v) if (!skip.includes(k)) o[k] = v[k]; return o; };

  /* ---- Whose data is on this device ----
     The apps keep their data in localStorage under fixed names, so a browser holds the data of one account at a time.
     cloud.device says whose: { uid, n: how many times it changed hands, was: whose the original photo stores are }.
     The first account to sign in owns what is already there, as always. When a DIFFERENT account signs in, everything
     personal of the one before is put away first, under cloud.kept.<account>., for all apps at once (they read each
     other's data), and it is given back whole when that account returns. Signing out alone changes nothing.
     Every key an app uses is either personal() or named as the device's own in tests/accounts.test.mjs. */
  const DEVICE = 'cloud.device', KEPT = 'cloud.kept.', NOBODY = '?', AUTH = 'thrugg-auth';
  const MIRRORED = { 'safety-net': 'safetyNetScore.v1', 'gains-greeks': 'gg.v1', forge: 'forge.v1', nocturne: 'nocturne.v1', seuil: 'seuil.v1', ladder: 'ladder.v1', grandtour: 'grandtour.v1', sillage: 'sillage.v1', tandem: 'tandem.v1', bridgelab: 'bridgelab.v1', revelateur: 'revelateur.v1', ecurie: 'ecurie.v1', prisme: 'prisme.v1', passeport: 'passeport.v1', meridien: 'meridien.v1' };
  const OWN = ['nocturne.sync', 'revelateur.clip', 'hub.inbox'];              // personal, and not in the account
  const FETCHED = ['tandem.partner', 'sillage.wx', 'nocturne.wx', 'cordee.drive', 'cordee.snow', 'cordee.wxov', 'cordee.dayWx'];   // personal, and can be fetched again
  const personal = k => /^(cordee|cloud\.meta|cloud\.base)\./.test(k) || Object.values(MIRRORED).includes(k) || OWN.includes(k) || FETCHED.includes(k);
  /* A page that only looks (Hub: <script src="../cloud.js" data-read-only>) moves nothing and is never sent away. */
  const LOOKS = !!(document.currentScript && document.currentScript.hasAttribute('data-read-only'));
  const allKeys = () => { try { return Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter(Boolean); } catch (e) { return []; } };
  const drop = k => { try { rawRemove.call(localStorage, k); } catch (e) { } };
  const device = () => { const d = parse(lsGet(DEVICE)); return isObj(d) ? d : {}; };
  const setDevice = d => { rawSet.call(localStorage, DEVICE, JSON.stringify(d)); if (!same(device(), d)) throw new Error('storage'); };
  const signedIn = () => { const s = parse(lsGet(AUTH)); return (s && s.user && s.user.id) || null; };
  /* What can be let go if the browser store is full: copies that are in the account to the last edit (when in doubt they
     are not), and what can be fetched again. */
  const spare = () => {
    const out = [...FETCHED], items = parse(lsGet('cordee.items'));
    for (const [app, key] of Object.entries(MIRRORED)) {
      const m = readMeta(app), base = lsGet('cloud.base.' + app);
      if (m.synced && !m.edit && Array.isArray(m.skip) && base != null && same(without(parse(lsGet(key)), m.skip), parse(base))) out.push(key, 'cloud.meta.' + app, 'cloud.base.' + app);
    }
    if (isObj(items) && lsGet('cordee.owner') != null && Object.values(items).every(v => v && v.dirty === false)) out.push('cordee.items', 'cordee.lastPull');
    return out;
  };
  /* The copy is written before the original goes. Only where the store has no room for both does the original go first,
     and it is put back if that fails too. A copy that is already there under that name is never overwritten. */
  const move = (from, to) => {
    const v = lsGet(from); if (v == null) return;
    while (lsGet(to) != null && lsGet(to) !== v) to += '~';
    const write = () => { rawSet.call(localStorage, to, v); if (lsGet(to) !== v) throw new Error('storage'); };
    try { write(); drop(from); } catch (e) { drop(from); try { write(); } catch (x) { lsSet(from, v); throw x; } }
  };
  function putAway(who, only = () => true) {
    const at = KEPT + who + '.', extra = spare(), mine = allKeys().filter(k => personal(k) && only(k)), all = () => mine.forEach(k => move(k, at + k));
    try { all(); } catch (e) {
      for (const k of mine) if (extra.includes(k)) { drop(k); drop(at + k); }
      try { all(); } catch (x) { for (const k of mine) if (lsGet(k) == null) move(at + k, k); throw x; }
    }
  }
  function giveBack(who, only = () => true) {
    const at = KEPT + who + '.';
    for (const k of allKeys()) { const name = k.slice(at.length); if (k.startsWith(at) && personal(name) && only(name) && lsGet(name) == null) move(k, name); }
  }
  /* The account that is signed in takes the device; true when the device changed hands. */
  function occupy(uid) {
    const d = device(); if (d.uid === uid) return false;
    if (!d.uid) { try { setDevice({ uid, n: d.n || 0, was: uid }); } catch (e) { } return false; }
    putAway(d.uid);
    try { setDevice({ uid, n: (d.n || 0) + 1, was: d.was }); } catch (e) { giveBack(d.uid); throw e; }
    giveBack(uid); return true;
  }
  /* This page was opened for whoever the device belonged to then. Once it has changed hands (here or in another tab) the
     page still holds that person's data in its memory: it can no longer save any of it, and starts again. */
  let left = false, refusal = '', born = 0;
  const stale = () => !LOOKS && (device().n || 0) !== born;
  const leave = () => { if (!left) { left = true; Cloud.onSwitch(); } };
  const barred = (store, k) => store === localStorage && personal(String(k)) && (left || stale());
  /* No room to put the other account's data away: rather no sign-in than data lost, or shown to the wrong person. */
  function refuse() {
    refusal = 'Signed out again: this browser holds another account\u2019s data and has no room left to put it away. Sign in with that account, or free some browser storage first.';
    drop(AUTH); if (sb) sb.auth.signOut({ scope: 'local' }).catch(() => { }); Cloud.setStatus('err', refusal);
  }

  const Cloud = {
    configured: () => !!(CFG.url && CFG.key),
    status: 'off', msg: 'Not set up',
    async client() {
      if (sb) return sb;
      if (!Cloud.configured()) return null;
      if (!window.supabase) {
        loading = loading || new Promise((res, rej) => { const s = document.createElement('script'); s.src = SUPA_JS; s.onload = res; s.onerror = () => rej(new Error('Could not load the sync library')); document.head.appendChild(s); });
        await loading;
      }
      sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'thrugg-auth' } });
      sb.auth.onAuthStateChange((name, s) => { if (s && s.user && s.user.id) Cloud.here(s.user.id); Cloud.emit(); });
      return sb;
    },
    /* May this page go on for this account? */
    here(uid) {
      if (LOOKS) return true;
      if (refusal) { if (!signedIn()) return false; refusal = ''; }   // refused a moment ago; anybody who signs in after that is tried again
      const now = signedIn() || uid;                       // what the browser holds counts, not a late word about an earlier sign-in
      try { if (!occupy(now) && !stale() && !left && now === uid) return true; } catch (e) { refuse(); return false; }
      leave(); return false;
    },
    onSwitch() { location.reload(); },
    personal,
    /* The name of a photo store: the first account keeps the original one, any other account gets its own. */
    db(name) { const d = device(); return d.uid && d.was && d.uid !== d.was ? name + '~' + d.uid : name; },
    /* Data synced before accounts were told apart (December 2026) may turn out not to be this account's, or not provably.
       It is then put away as nobody's, never merged or uploaded, and handed to the account it is shown to belong to. */
    strays: k => parse(lsGet(KEPT + NOBODY + '.' + k)),
    disown(only, who) { const d = device(); putAway(who || NOBODY, only); setDevice({ ...d, n: (d.n || 0) + 1 }); leave(); },
    reclaim(only) { const d = device(); for (const k of allKeys()) if (personal(k) && only(k) && lsGet(KEPT + NOBODY + '.' + k) != null) drop(k); giveBack(NOBODY, only); setDevice({ ...d, n: (d.n || 0) + 1, was: d.uid }); leave(); },
    async session() { const c = await Cloud.client(); if (!c) return null; const { data } = await c.auth.getSession(); return data.session || null; },
    async signIn(email, password) {
      const c = await Cloud.client(); if (!c) throw new Error('Sync is not set up yet');
      const { data, error } = await c.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Wrong email or password' : error.message);
      if (data && data.user) Cloud.here(data.user.id);
      if (refusal) throw new Error(refusal);
      Cloud.emit();
    },
    async signOut() { const c = await Cloud.client(); if (c) await c.auth.signOut(); Cloud.setStatus('off', 'Signed out'); },
    setStatus(s, msg) { Cloud.status = s; Cloud.msg = msg; Cloud.emit(); },
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    emit() { listeners.forEach(fn => { try { fn(Cloud.status, Cloud.msg); } catch (e) { } }); },

    /* Keep one localStorage key of an app in the cloud.
       Each device remembers the last copy it shared with the cloud (the "base"). On every sync the device's
       copy and the cloud's copy are both compared with that base, field by field: a field changed on one side
       only is kept, and when both sides changed the same field the later edit wins. So a phone holding old
       numbers can no longer replace newer ones, and two devices editing different fields both keep their work.
       A device that has never synced takes the cloud copy first, so a fresh phone never uploads example data.
       opts.ignore lists top-level fields that are only about the screen (open tab, filters): they stay on the
       device, never count as an edit and are never uploaded. When newer data arrives the page reloads once
       (or opts.onRemote runs) so the app starts from it.
       Every request names the account it is for: a copy is only read, merged or written when it belongs to the account
       that is signed in and that this device's data belongs to. If another tab signs in with a different account while
       a request is on its way, the database refuses it, because the name and the sign-in no longer match. */
    mirror(app, key, opts = {}) {
      const st = { app, key, timer: null, busy: false, again: false };
      const ignore = opts.ignore || [];
      const baseKey = 'cloud.base.' + app;
      const strip = v => without(v, ignore);
      const merge3 = (base, mine, theirs, mineWins) => {
        if (same(mine, theirs)) return mine;
        if (same(mine, base)) return theirs;
        if (same(theirs, base)) return mine;
        if (isObj(mine) && isObj(theirs)) {
          const o = {}, b = isObj(base) ? base : {};
          for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
            const v = merge3(b[k], mine[k], theirs[k], mineWins);
            if (v !== undefined) o[k] = v;
          }
          return o;
        }
        return mineWins ? mine : theirs;
      };
      const local = () => parse(lsGet(key));
      const getBase = () => parse(lsGet(baseKey));
      const setBase = v => { if (v == null) { try { rawRemove.call(localStorage, baseKey); } catch (e) { } } else lsSet(baseKey, JSON.stringify(v)); };
      /* write a shared copy to this device, keeping the device's own screen fields */
      const adopt = shared => {
        const cur = local(); let next = shared;
        if (isObj(shared) && isObj(cur)) { next = Object.assign({}, shared); for (const k of ignore) if (k in cur) next[k] = cur[k]; }
        if (next == null) rawRemove.call(localStorage, key); else lsSet(key, typeof next === 'string' ? next : JSON.stringify(next));
      };
      const dirty = () => { const m = readMeta(app); return m.synced ? !same(strip(local()), getBase()) : lsGet(key) != null; };
      const changed = () => {
        const m = readMeta(app);
        if (m.synced && lsGet(baseKey) != null && same(strip(local()), getBase())) return; // screen-only change, or no real change
        m.edit = new Date().toISOString(); writeMeta(app, m);
        clearTimeout(st.timer); st.timer = setTimeout(sync, 2500);
      };
      watched.set(key, changed);
      const remoteArrived = stamp => {
        if (opts.onRemote) { opts.onRemote(); return false; }
        const mark = stamp + '#' + born;
        if (sessionStorage.getItem('cloud.reloaded.' + app) === mark) return false;
        sessionStorage.setItem('cloud.reloaded.' + app, mark); location.reload(); return true;
      };
      async function sync() {
        if (!Cloud.configured()) return;
        if (st.busy) { st.again = true; return; }
        const s = await Cloud.session().catch(() => null);
        if (!s) { if (refusal) Cloud.setStatus('err', refusal); else Cloud.setStatus('off', 'Not signed in'); return; }
        const uid = s.user.id; if (!Cloud.here(uid)) return;
        const still = () => { if (left || stale() || (device().uid || uid) !== uid) throw GONE; };
        st.busy = true; clearTimeout(st.timer); st.timer = null;
        try {
          Cloud.setStatus('busy', 'Syncing…');
          const { data: row, error } = await sb.from('app_state').select('owner,data,client_ts').eq('app', app).eq('owner', uid).maybeSingle(); still();
          if (error) throw error;
          if (row && row.owner !== uid) throw new Error('the saved copy belongs to another account');
          const m = readMeta(app), mine = strip(local()), began = new Date().toISOString();
          /* finish a sync: remember the cloud's stamp, and keep the mark of an edit made while the sync was running */
          const done = ts => { const e = readMeta(app).edit; writeMeta(app, Object.assign({ synced: true, uid, skip: ignore }, ts ? { ts } : {}, e && e > began ? { edit: e } : {})); };
          /* take a shared copy onto the device, unless the person typed something while the sync was running */
          const take = v => { if (same(strip(local()), mine)) { adopt(v); return true; } st.again = true; return false; };
          const theirs = row ? strip(typeof row.data === 'string' ? parse(row.data) : row.data) : null;
          const upload = async value => {
            const ts = new Date().toISOString();
            const { error } = await sb.from('app_state').upsert({ owner: uid, app, data: value, client_ts: ts }, { onConflict: 'owner,app' }); still();
            if (error) throw error;
            setBase(value); done(ts);
          };
          /* Marks without an account are from before accounts were told apart (December 2026). The copy is this account's if
             the stamps or the contents match, or if this sign-in is older than the last synced change (by an hour, clocks
             differ). If nothing shows it and the copy holds changes the account doesn't have, it is put away. */
          const stamp = x => Date.parse(x) || 0, match = (m, base) => !!row && (stamp(m.ts) > 0 && stamp(m.ts) === stamp(row.client_ts) || base != null && same(theirs, base));
          const own = k => k === key || k === 'cloud.meta.' + app || k === baseKey;
          if (m.synced && m.uid !== uid) {
            const known = !m.uid && (match(m, getBase()) || stamp(m.ts) > since(s) + 36e5);
            if (!known && (!row || lsGet(baseKey) == null || !same(mine, getBase()))) { Cloud.disown(own, m.uid); return; }
          } else if (!m.synced && match(Cloud.strays('cloud.meta.' + app) || {}, Cloud.strays(baseKey))) { Cloud.reclaim(own); return; }
          let reload = false, msg = 'Synced';
          if (!row) { // nothing in the cloud yet
            if (mine != null) { await upload(mine); msg = 'Saved to your account'; } else done();
          } else if (!m.synced) { // first sync on this device: the cloud copy comes first
            setBase(theirs); done(row.client_ts);
            if (!same(mine, theirs)) reload = take(theirs);
          } else {
            let base = getBase();
            if (lsGet(baseKey) == null) { // installed before field-by-field merging: newest copy wins, once
              const newer = Date.parse(row.client_ts) > (m.ts ? Date.parse(m.ts) : 0);
              base = newer ? mine : theirs;
            }
            const mineCh = !same(mine, base), theirsCh = !same(theirs, base);
            if (!mineCh && !theirsCh) { setBase(theirs); done(row.client_ts); }
            else if (!mineCh) { setBase(theirs); done(row.client_ts); reload = take(theirs); }
            else if (!theirsCh) { await upload(mine); msg = 'Saved to your account'; }
            else {
              const mineWins = (m.edit ? Date.parse(m.edit) : 0) >= Date.parse(row.client_ts);
              const merged = merge3(base, mine, theirs, mineWins);
              await upload(merged); msg = 'Saved to your account';
              if (!same(merged, mine)) reload = take(merged);
            }
          }
          Cloud.setStatus('ok', msg);
          if (reload) { st.busy = false; if (remoteArrived(row ? row.client_ts : '')) return; }
        } catch (e) { if (e === GONE) { Cloud.here(uid); return; } Cloud.setStatus('err', 'Sync failed: ' + (e.message || e)); }
        finally { st.busy = false; }
        if (st.again) { st.again = false; if (dirty()) sync(); }
      }
      st.pull = sync; st.sync = sync;
      const start = () => { if (!Cloud.configured()) return; sync(); Cloud.badge(sync); };
      document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync(); else if (st.timer) sync(); });
      return st;
    },

    /* Small cloud button (bottom-left) for apps that have no settings screen of their own. */
    badge(afterSignIn) {
      if (document.getElementById('cloudBadge')) return;
      const css = document.createElement('style');
      css.textContent = `#cloudBadge{position:fixed;left:max(12px,env(safe-area-inset-left));bottom:max(12px,env(safe-area-inset-bottom));z-index:9999;display:flex;align-items:center;gap:6px;font:600 12px/1 system-ui,-apple-system,sans-serif;padding:8px 11px;border-radius:999px;border:1px solid rgba(127,127,127,.35);background:rgba(250,250,250,.92);color:#1d2a30;box-shadow:0 2px 10px rgba(0,0,0,.12);cursor:pointer;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
#cloudBadge i{width:8px;height:8px;border-radius:50%;background:#9aa4a8}#cloudBadge[data-s=ok] i{background:#2f9e5b}#cloudBadge[data-s=err] i{background:#d0453b}#cloudBadge[data-s=busy] i{background:#d99a1e}
#cloudBadge[data-s=ok] span{display:none}
@media (prefers-color-scheme:dark){#cloudBadge{background:rgba(28,34,38,.92);color:#e6eef0}}
#cloudDlg{border:0;border-radius:16px;padding:20px;max-width:340px;width:calc(100% - 32px);font:14px/1.45 system-ui,-apple-system,sans-serif;color:#1d2a30;background:#fff;box-shadow:0 20px 60px rgba(0,0,0,.3)}
#cloudDlg::backdrop{background:rgba(0,0,0,.4)}#cloudDlg h2{margin:0 0 6px;font-size:18px}#cloudDlg p{margin:0 0 12px;color:#55636a}
#cloudDlg input{display:block;width:100%;box-sizing:border-box;margin:0 0 10px;padding:10px 12px;border:1px solid #cfd8db;border-radius:10px;font:16px system-ui}
#cloudDlg .row{display:flex;gap:8px;justify-content:flex-end;margin-top:6px}#cloudDlg button{font:600 14px system-ui;padding:9px 14px;border-radius:10px;border:1px solid #cfd8db;background:#fff;color:#1d2a30;cursor:pointer}
#cloudDlg button.pri{background:#1d2a30;color:#fff;border-color:#1d2a30}#cloudDlg .err{color:#c0392b;min-height:18px;font-size:13px;margin:0 0 6px}
@media (prefers-color-scheme:dark){#cloudDlg{background:#1c2226;color:#e6eef0}#cloudDlg p{color:#a7b3b8}#cloudDlg input,#cloudDlg button{background:#262d32;color:#e6eef0;border-color:#3a444a}#cloudDlg button.pri{background:#e6eef0;color:#1c2226}}`;
      document.head.appendChild(css);
      const b = document.createElement('button');
      b.id = 'cloudBadge'; b.type = 'button'; b.innerHTML = '<i></i><span>Sign in to sync</span>';
      const paint = () => { b.dataset.s = Cloud.status; b.title = Cloud.msg; b.setAttribute('aria-label', 'Sync: ' + Cloud.msg); b.querySelector('span').textContent = Cloud.status === 'off' ? 'Sign in to sync' : Cloud.status === 'err' ? 'Sync problem' : Cloud.status === 'busy' ? 'Syncing…' : ''; };
      Cloud.on(paint); paint();
      b.onclick = () => Cloud.dialog(afterSignIn);
      document.body.appendChild(b);
    },
    async dialog(afterSignIn) {
      let d = document.getElementById('cloudDlg');
      if (!d) { d = document.createElement('dialog'); d.id = 'cloudDlg'; document.body.appendChild(d); }
      const s = await Cloud.session().catch(() => null);
      if (s) {
        d.innerHTML = `<h2>Synced</h2><p>Signed in as ${s.user.email.replace(/[<>&"]/g, '')}. Changes save automatically and appear on your other devices.</p><p class="err">${Cloud.status === 'err' ? Cloud.msg.replace(/[<>&"]/g, '') : ''}</p><div class="row"><button type="button" data-out>Sign out</button><button type="button" class="pri" data-close>Done</button></div>`;
        d.querySelector('[data-out]').onclick = async () => { await Cloud.signOut(); d.close(); };
      } else {
        d.innerHTML = `<form method="dialog"><h2>Sync your devices</h2><p>Sign in once on this device. Everything you enter is then saved to your account and kept the same on the Mac and the iPhone.</p><input name="e" type="email" autocomplete="username" placeholder="Email" required><input name="p" type="password" autocomplete="current-password" placeholder="Password" required><p class="err">${refusal}</p><div class="row"><button type="button" data-close>Later</button><button class="pri">Sign in</button></div></form>`;
        const f = d.querySelector('form');
        f.onsubmit = async ev => { ev.preventDefault(); f.querySelector('.err').textContent = 'Signing in…'; try { await Cloud.signIn(f.e.value, f.p.value); d.close(); if (afterSignIn) afterSignIn(); } catch (e) { f.querySelector('.err').textContent = e.message; } };
      }
      d.querySelectorAll('[data-close]').forEach(x => x.onclick = () => d.close());
      d.showModal();
    }
  };
  window.Cloud = Cloud;

  /* When this sign-in began: the token says it, or else the account's last sign-in anywhere. */
  function since(s) {
    try {
      const p = JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))), at = (p.amr || []).map(a => a.timestamp * 1000).filter(x => x > 0);
      if (at.length) return Math.max(...at);
    } catch (e) { }
    return Date.parse(s.user.last_sign_in_at) || Infinity;
  }

  /* Before any app on this page reads its data: somebody else may have signed in on another page. */
  if (!LOOKS) {
    const who = signedIn(); if (who) try { occupy(who); } catch (e) { refuse(); }
    born = device().n || 0;
    const look = () => { if (stale()) leave(); };
    if (window.addEventListener) { window.addEventListener('storage', look); window.addEventListener('pageshow', look); }
  }
  Storage.prototype.setItem = function (k, v) {
    if (barred(this, k)) return;
    const then = this === localStorage && watched.get(k), was = then ? lsGet(k) : null;
    rawSet.call(this, k, v); if (then && String(v) !== was) then();
  };
  Storage.prototype.removeItem = function (k) { if (barred(this, k)) return; rawRemove.call(this, k); if (this === localStorage && watched.has(k)) watched.get(k)(); };
})();
