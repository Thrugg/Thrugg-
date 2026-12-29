/* Hub — the gate. The one place that decides whether personal figures may be on screen. No page and no network in here: both are handed in,
   so the tests can play every case (test/gate.test.mjs).

   phase   'checking'  nothing known yet                          no figures
           'out'       sign-in form (note says why, if at all)    no figures
           'unsure'    signed in on this device, but offline and the session cannot be confirmed   no figures
           'in'        signed in; rows are null until the first reading, then { app: { data, at } }
   Figures exist only as state.rows, only in phase 'in', only for state.uid. Every change of phase or account goes through wipe(), which
   drops them first and raises `turn`: an answer that was asked for in an earlier turn is thrown away when it arrives. */
import { why } from './rows.js';

export function createGate({ auth, read, token, online = () => true, signOut, onState, now = () => Date.now(), patience = 20000 }) {
  const blank = { phase: 'checking', uid: null, email: null, rows: null, at: null, offline: false, trouble: null, busy: false, note: null };
  let s = { ...blank }, turn = 0, leaving = false, had = token.has(), back = false;
  const set = x => { s = { ...s, ...x }; onState(s); }, wipe = x => { turn++; s = { ...blank, ...x }; onState(s); };

  const soon = (p, ms = patience) => { let k; return Promise.race([p, new Promise((_, no) => { k = setTimeout(() => no(new Error('timeout')), ms); })]).finally(() => clearTimeout(k)); };

  /* what the session says: nobody, somebody else than before, or the same person */
  function meet(session, error) {
    if (leaving) return; const u = session?.user;
    if (!u?.id) { const lost = had && !token.has(); if (token.has() && (error ? why(error, online()) === 'net' : !online())) { if (s.phase !== 'in') wipe({ phase: 'unsure' }); else set({ offline: true }); return; } had = false; if (s.phase !== 'out' || lost) wipe({ phase: 'out', note: lost || s.phase === 'in' ? 'ended' : null }); return; }
    had = true; if (s.phase === 'in' && s.uid === u.id) return s.rows ? undefined : refresh(); wipe({ phase: 'in', uid: u.id, email: u.email || null }); return refresh();
  }
  /* the session is over: figures first, then the token, so nothing waits for the network */
  async function expire() { wipe({ phase: 'out', note: 'ended' }); had = false; leaving = true; try { await soon(auth.signOut({ scope: 'local' }), patience / 4); } catch (e) { /* already gone */ } finally { if (token.has()) token.drop(); leaving = false; } }

  /* the server names somebody else: another tab signed in with another account. The figures go, and the new account gets its own reading. */
  async function other(id) { wipe({ phase: 'checking' }); const mine = turn, { data } = await auth.getSession().catch(() => ({})); if (mine !== turn) return; return id && data?.session?.user?.id === id ? meet(data.session) : expire(); }

  /* read again: the server confirms the session while the rows are on their way, and only both together count */
  async function refresh(retried = false) {
    if (s.phase !== 'in' || leaving) return; const mine = turn, uid = s.uid; if (s.busy && !retried) return; back = false; set({ busy: true }); let rows;
    try {
      /* a refusal by the first counts at once: the reading may go on trying for a while */
      const [who, got] = await soon(Promise.all([auth.getUser().then(r => { if (r.error) throw r.error; return r; }), read(uid)])); if (mine !== turn) return;
      if (who.data?.user?.id !== uid) return await other(who.data?.user?.id); rows = got;
    } catch (e) {
      if (mine !== turn) return; const k = why(e, online());
      if (k === 'expired') { if (!retried) { const r = await auth.refreshSession().catch(error => ({ error })); if (mine !== turn) return; if (!r.error && r.data?.session?.user?.id === uid) return refresh(true); if (r.error && why(r.error, online()) === 'net') return set({ busy: false, offline: true }); } return expire(); }
      set({ busy: false, offline: k === 'net', trouble: k === 'other' ? 'read' : null }); return back && k === 'net' ? refresh() : undefined;   // the connection came back meanwhile
    }
    set({ busy: false, rows, at: now(), offline: false, trouble: null });
  }

  return {
    state: () => s, refresh,
    /* the library's own events: its first word, a sign-in or sign-out in any tab, a renewed or refused session */
    event(name, session) { if (name === 'SIGNED_OUT') { if (!leaving && s.phase !== 'out') { had = false; wipe({ phase: 'out', note: s.phase === 'in' ? 'ended' : null }); } return; } if (session) return meet(session); },
    async check() { try { const { data, error } = await auth.getSession(); return await meet(data?.session, error); } catch (e) { return meet(null, e); } },
    /* the token can vanish or change hands without an event (another page did it, or this page comes back from the browser's memory) */
    glance() { if (s.phase !== 'in' || leaving) return; if (!token.has()) { had = false; wipe({ phase: 'out', note: 'ended' }); return; } const id = token.who(); if (id && id !== s.uid) { wipe({ phase: 'checking' }); return this.check(); } },
    /* the page is being left: a sign-out still waiting for its answer must not leave the token behind */
    away() { if (leaving && token.has()) token.drop(); },
    connection(up) { if (!up) { if (s.phase === 'in') set({ offline: true }); return; } if (s.busy) back = true; return s.phase === 'in' ? refresh() : s.phase === 'unsure' ? this.check() : undefined; },
    /* without a connection the token goes first, there is nobody to tell; with one, the server needs it to end the session, for a few seconds at most */
    async leave() { wipe({ phase: 'out' }); had = false; leaving = true; if (!online() && token.has()) token.drop(); try { await soon(signOut(), patience / 4); } catch (e) { /* offline, or no answer: the token goes all the same */ } finally { if (token.has()) token.drop(); leaving = false; } }
  };
}
