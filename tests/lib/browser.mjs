/* A small stand-in for a browser with several tabs and for the database behind the apps, shared by the account tests.
   The storage survives reloads and is seen by every tab; a reload lets the old page save once more on its way out, as a
   real one does; the database lets an account read and write its own rows only, like the policies in tools/supabase-setup.sql
   (leaky: as if those policies were missing for reading). */
import fs from 'node:fs';
import vm from 'node:vm';

const SRC = fs.readFileSync(new URL('../../cloud.js', import.meta.url), 'utf8');
const copy = o => o === undefined ? undefined : JSON.parse(JSON.stringify(o));
export const tick = (ms = 5) => new Promise(r => setTimeout(r, ms));
export const REFUSED = { code: '42501', message: 'new row violates row-level security policy' };

export function database() {
  const db = { app_state: [], cordee_items: [], log: [], online: true, leaky: false, before: null, after: null, clock: 0 };
  const keyOf = { app_state: r => r.owner + '|' + r.app, cordee_items: r => r.id };
  /* who: the account of the sign-in that the browser holds when the request leaves */
  db.from = (who, table) => {
    const q = { table, filters: [], gt: null }, seen = () => db[table].filter(r => (db.leaky || r.owner === who()) && q.filters.every(([k, v]) => r[k] === v) && (!q.gt || r[q.gt[0]] > q.gt[1]));
    const go = async (kind, fn) => { if (db.before) await db.before(kind, table); if (!db.online) return { data: null, error: { message: 'offline' } }; db.log.push({ kind, table, as: who(), filters: copy(q.filters) }); const out = fn(); if (db.after) await db.after(kind, table); return out; };
    const api = {
      eq(k, v) { q.filters.push([k, v]); return api; }, gt(k, v) { q.gt = [k, v]; return api; }, order() { return api; },
      maybeSingle: () => go('read', () => { const rows = seen(); return rows.length > 1 ? { data: null, error: { message: 'more than one row' } } : { data: rows[0] ? copy(rows[0]) : null, error: null }; }),
      range: (a, b) => go('read', () => ({ data: copy(seen().slice(a, b + 1)), error: null }))
    };
    return {
      select: () => api,
      upsert: rows => go('write', () => {
        const list = [].concat(rows).map(r => ({ ...copy(r), owner: r.owner === undefined ? who() : r.owner }));
        for (const r of list) { const old = db[table].find(o => keyOf[table](o) === keyOf[table](r)); if (r.owner !== who() || !who() || (old && old.owner !== who())) return { error: REFUSED }; }
        for (const r of list) { r.updated_at = new Date(Date.UTC(2026, 11, 29) + (db.clock += 1000)).toISOString(); db[table] = db[table].filter(o => keyOf[table](o) !== keyOf[table](r)).concat(r); }
        return { error: null };
      })
    };
  };
  db.row = (who, app) => copy((db.app_state.find(r => r.owner === who && r.app === app) || {}).data);
  db.wrote = who => db.log.filter(l => l.kind === 'write' && l.as === who).length;
  return db;
}

export function browser(db, { quota = Infinity } = {}) {
  const local = new Map(), tabs = new Set(), b = { local, tabs, quota };
  const size = () => [...local].reduce((n, [k, v]) => n + k.length + v.length, 0);
  const session = () => { const s = local.get('thrugg-auth'); return s ? JSON.parse(s) : null; };
  const who = () => { const s = session(); return s ? s.user.id : null; };
  b.raw = k => local.has(k) ? JSON.parse(local.get(k)) : null;
  b.who = who;
  /* what any page can find about someone outside the put-away copies */
  b.visible = () => [...local].filter(([k]) => !k.startsWith('cloud.kept.') && k !== 'thrugg-auth' && k !== 'cloud.device').map(([k, v]) => k + '=' + v).join('\n');

  /* app: { id, key, opts, remote, blank }: remote = the app has its own way to show newer data; without it the page reloads */
  b.open = (app = null, { lookOnly = false, sign = Date.now() } = {}) => {
    const sess = new Map(), tab = { reloads: 0, open: true, page: null }; tabs.add(tab);
    const load = () => {
      const heard = {}, authHeard = [];
      class Storage {
        constructor(m, shared) { Object.defineProperty(this, 'm', { value: m }); Object.defineProperty(this, 'shared', { value: shared }); }
        getItem(k) { return this.m.has(String(k)) ? this.m.get(String(k)) : null; }
        key(i) { return [...this.m.keys()][i] ?? null; }
        get length() { return this.m.size; }
        setItem(k, v) { k = String(k); v = String(v); if (this.shared && size() - (this.m.has(k) ? k.length + this.m.get(k).length : 0) + k.length + v.length > b.quota) throw new Error('QuotaExceededError'); const was = this.m.get(k); this.m.set(k, v); if (this.shared && was !== v) tell(k); }
        removeItem(k) { k = String(k); if (this.m.delete(k) && this.shared) tell(k); }
      }
      const put = Storage.prototype.setItem;                    // the library's own writes are not the apps' writes
      const page = { heard, dead: false }, tell = k => { for (const t of tabs) if (t !== tab && t.open) setTimeout(() => !t.page.dead && (t.page.heard.storage || []).forEach(f => f({ key: k })), 0); };
      const localStorage = new Storage(local, true), sessionStorage = new Storage(sess, false);
      const auth = {
        async getSession() { return { data: { session: session() } }; },
        onAuthStateChange(f) { authHeard.push(f); },
        async signInWithPassword({ email }) { const id = email.split('@')[0], s = { access_token: token(id, sign), user: { id, email } }; local.delete('thrugg-auth'); put.call(localStorage, 'thrugg-auth', JSON.stringify(s)); authHeard.forEach(f => f('SIGNED_IN', s)); return { data: { user: s.user, session: s }, error: null }; },
        async signOut() { local.delete('thrugg-auth'); tell('thrugg-auth'); authHeard.forEach(f => f('SIGNED_OUT', null)); return {}; }
      };
      const el = () => ({ dataset: {}, style: {}, setAttribute() { }, appendChild() { }, querySelector: () => el(), querySelectorAll: () => [], showModal() { }, close() { } });
      const document = { readyState: 'complete', visibilityState: 'visible', currentScript: { hasAttribute: a => lookOnly && a === 'data-read-only' }, addEventListener() { }, getElementById: () => el(), createElement: el, head: el(), body: el() };
      const ctx = { Storage, localStorage, sessionStorage, document, console, setTimeout, clearTimeout, Date, JSON, Promise, Set, Map, Object, String, Array, Error, Math, RegExp, atob };
      ctx.location = { reload() { tab.reloads++; if (tab.reloads > 20) throw new Error('reloads for ever'); setTimeout(() => { leave(page); load(); }, 0); } };
      ctx.window = ctx; ctx.addEventListener = (n, f) => (heard[n] = heard[n] || []).push(f);
      ctx.supabase = { createClient: () => ({ auth, from: t => db.from(who, t) }) };
      vm.createContext(ctx); vm.runInContext(SRC, ctx);
      page.ctx = ctx; page.Cloud = ctx.Cloud; tab.page = page;
      if (app) {
        const read = () => { const s = localStorage.getItem(app.key); page.state = s == null ? copy(app.blank ?? null) : JSON.parse(s); };
        read(); page.first = copy(page.state);
        page.save = () => { if (page.state != null) localStorage.setItem(app.key, JSON.stringify(page.state)); };
        if (app.sync !== false) page.mirror = ctx.Cloud.mirror(app.id, app.key, { ...app.opts, ...(app.remote ? { onRemote: read } : {}) });
      }
    };
    /* a page on its way out saves what it has in memory */
    const leave = page => { if (page.save && page.touched) page.save(); page.dead = true; };
    load();
    Object.defineProperties(tab, { Cloud: { get: () => tab.page.Cloud }, state: { get: () => copy(tab.page.state) } });
    return Object.assign(tab, {
      ls: () => tab.page.ctx.localStorage,
      edit(fn) { tab.page.state = fn(copy(tab.page.state)); tab.page.touched = true; tab.page.save(); },
      async sync() { await tab.page.mirror.sync(); await tick(); },
      async signIn(id) { await tab.page.Cloud.signIn(id + '@example.test', 'x'); await tick(); if (tab.page.mirror) await tab.sync(); await tick(); },
      async signOut() { await tab.page.Cloud.signOut(); await tick(); },
      close() { leave(tab.page); tab.open = false; tabs.delete(tab); }
    });
  };
  return b;
}
export const token = (id, since) => 'x.' + Buffer.from(JSON.stringify({ sub: id, amr: since ? [{ method: 'password', timestamp: Math.floor(since / 1000) }] : [] })).toString('base64url') + '.x';
