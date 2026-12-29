/* Hub — the gate: in every state but "signed in and read", not one figure. node --test hub/test/gate.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGate } from '../js/gate.js';
import { readRows, why } from '../js/rows.js';
import { panel, chip, cold } from '../js/ui.js';
import { S } from '../js/store.js';
import { dayOf } from '../js/when.js';
import * as forge from '../js/w/forge.js';
import * as safety from '../js/w/safety.js';
import * as nocturne from '../js/w/nocturne.js';
import * as sillage from '../js/w/sillage.js';
import * as ladder from '../js/w/ladder.js';
import * as quiz from '../js/w/quiz.js';
import { ADA, BEN, NOW, table } from './lib/invented.mjs';

S.lang = 'en';
const views = rows => rows && [...nocturne.read(rows.nocturne, NOW), ...forge.read(rows.forge, NOW), ...safety.read(rows['safety-net'], NOW), ...ladder.read(rows.ladder, NOW, rows), ...sillage.read(rows.sillage, NOW)];
const items = r => r ? [...nocturne.more(r.nocturne, NOW), ...forge.more(r.forge, NOW), ...safety.more(r['safety-net'], NOW), ...ladder.more(r.ladder, NOW), ...quiz.more(r.meridien, NOW, r, { firmament: { streak: { n: 5, last: dayOf(NOW) } } })] : [];
const draw = s => panel(s, views(s.rows), dayOf(NOW), items(s.rows)) + chip(s), FIGURE = /class="(?:brief|flags|streaks)"|Safety Net 64|slept|days of|Encens|3,500|Dog, first|Maison|14,200|7 h \d\d|class="cell (now|near|old)|class="deck"|class="deck held"/;
const session = id => ({ access_token: 't-' + id, user: { id, email: (id === ADA ? 'ada' : 'ben') + '@example.test' } }), tick = () => new Promise(r => setTimeout(r, 0));
const E = (name, message, x = {}) => Object.assign(new Error(message), { name, ...x }), NET = () => E('AuthRetryableFetchError', 'Failed to fetch', { status: 0 }), GONE = () => E('AuthApiError', 'Session not found', { status: 403, code: 'session_not_found' });
/* a small stand-in for the library, the table and the device */
function world({ who = null, rows = table(ADA), online = true } = {}) {
  const w = { token: who && session(who), rows, online, seen: [], calls: [], user: null, readFails: null, refresh: null, sessionError: null, holdRead: null };
  const auth = {
    getSession: async () => w.sessionError ? { data: { session: null }, error: w.sessionError } : { data: { session: w.token }, error: null },
    getUser: async () => { w.calls.push('user'); if (!w.online) return { data: {}, error: NET() }; return w.user ? w.user() : { data: { user: w.token?.user }, error: null }; },
    refreshSession: async () => { w.calls.push('refresh'); return w.refresh ? w.refresh() : { data: { session: null }, error: GONE() }; }, signOut: async () => { w.calls.push('signOut-local'); w.token = null; return { error: null }; } };
  /* the table as row-level security should leave it, unless w.leaky */
  const client = { from: t => { const q = { eq: {}, select: () => ({ eq: (k, v) => { q.eq[k] = v; return { in: async () => { w.calls.push('read ' + t); const all = w.rows; if (w.holdRead) await w.holdRead; if (!w.online) return { data: null, error: E('TypeError', 'Failed to fetch') }; if (w.readFails) return { data: null, error: w.readFails }; return { data: w.leaky ? all : all.filter(r => r.owner === v), error: null }; } }; } }) }; return q; } };
  w.gate = createGate({ auth, read: uid => readRows(client, uid), token: { has: () => !!w.token, who: () => w.token?.user?.id ?? null, drop: () => { w.token = null; } }, online: () => w.online, signOut: async () => { w.calls.push('signOut'); if (w.stall) await new Promise(() => { }); if (!w.online) throw NET(); w.token = null; }, onState: s => { w.seen.push(s); w.html = draw(s); }, now: () => +NOW, patience: 400 }); return w;
}
const clean = (w, msg) => { const s = w.gate.state(); assert.equal(s.rows, null, msg); assert.doesNotMatch(draw(s), FIGURE, msg); assert.equal(s.phase === 'in' ? '' : draw(s).replace(/<div class="note">.*<\/div>/s, ''), '', msg); };
async function signedIn(o = {}) { const w = world({ who: ADA, ...o }); await w.gate.check(); return w; }

test('the check itself works: signed in, the figures are there', async () => { const w = await signedIn(); assert.equal(w.gate.state().phase, 'in'); assert.match(w.html, FIGURE); assert.match(w.html, /Encens Inventé/); for (const x of ['class="brief"', 'Safety Net 64', 'slept ', 'class="flags"', 'class="streaks"', '<b>12</b>', 'Firmament’s quiz']) assert.ok(w.html.includes(x), x); });
test('before the first answer: nothing', () => { const w = world({ who: ADA }); assert.equal(draw(w.gate.state()), ''); });
test('signed out: sign-in, no figure, and the table is never asked', async () => { const w = world(); await w.gate.check(); assert.equal(w.gate.state().phase, 'out'); assert.equal(w.gate.state().note, null); clean(w); assert.deepEqual(w.calls, []); });
test('between sign-in and the first reading: the empty frame only', async () => { const w = world({ who: ADA }); let go; w.holdRead = new Promise(r => { go = r; }); const p = w.gate.check(); await tick(); assert.equal(w.gate.state().phase, 'in'); clean(w); go(); await p; assert.match(w.html, FIGURE); });

test('another account: an empty state, never the owner’s figures', async () => { const w = world({ who: BEN }); await w.gate.check(); assert.equal(w.gate.state().phase, 'in'); assert.deepEqual(w.gate.state().rows, {}); assert.match(w.html, /Nothing saved in this account/); assert.match(w.html, /ben@example\.test/); for (const s of w.seen) assert.doesNotMatch(draw(s), FIGURE); });
test('another account, and a database that leaks every row: still an empty state', async () => { const w = world({ who: BEN }); w.leaky = true; await w.gate.check(); assert.deepEqual(w.gate.state().rows, {}); for (const s of w.seen) assert.doesNotMatch(draw(s), FIGURE); });
test('the account changes while the page is open: the first one’s figures go before anything else happens', async () => {
  const w = await signedIn(); w.token = session(BEN); const n = w.seen.length; await w.gate.event('SIGNED_IN', w.token); for (const s of w.seen.slice(n)) assert.doesNotMatch(draw(s), FIGURE); assert.equal(w.gate.state().uid, BEN); assert.deepEqual(w.gate.state().rows, {});
});
test('the account changed in another tab and no event came: noticed on return, and by the next reading; the new account stays signed in', async () => {
  const a = await signedIn(); a.token = session(BEN); const n = a.seen.length; await a.gate.glance(); for (const s of a.seen.slice(n)) assert.doesNotMatch(draw(s), FIGURE); assert.equal(a.gate.state().uid, BEN);
  const b = await signedIn(); b.token = session(BEN); await b.gate.refresh(); assert.equal(b.gate.state().uid, BEN); assert.deepEqual(b.gate.state().rows, {}); assert.ok(b.token); assert.ok(!b.calls.some(c => c.startsWith('signOut')));
});

test('sign-out: figures gone at once, before the server answers, and the token with them', async () => { const w = await signedIn(), p = w.gate.leave(); clean(w, 'at once'); await p; assert.equal(w.gate.state().phase, 'out'); assert.equal(w.token, null); });
test('sign-out without a connection still removes the token', async () => { const w = await signedIn(); w.online = false; const p = w.gate.leave(); assert.equal(w.token, null, 'at once'); await p; clean(w); await w.gate.check(); assert.equal(w.gate.state().phase, 'out'); });
test('the page is closed before the server has answered the sign-out: the token does not stay behind; closed without a sign-out, it does', async () => { const w = await signedIn(); w.gate.away(); assert.ok(w.token); w.stall = true; w.gate.leave(); clean(w); assert.ok(w.token); w.gate.away(); assert.equal(w.token, null); });
test('sign-out while a reading is on its way: the late answer is thrown away', async () => { const w = await signedIn(); let go; w.holdRead = new Promise(r => { go = r; }); const p = w.gate.refresh(); await tick(); await w.gate.leave(); const n = w.seen.length; go(); await p; await tick(); assert.equal(w.seen.length, n); clean(w); });
test('sign-out in another app or tab', async () => { const w = await signedIn(); w.token = null; w.gate.event('SIGNED_OUT', null); clean(w); assert.equal(w.gate.state().note, 'ended'); const v = await signedIn(); v.token = null; v.gate.glance(); clean(v); assert.equal(v.gate.state().phase, 'out'); });

test('session ended on the server: one try to renew it, then the sign-in with the reason, and no figure left', async () => {
  const w = await signedIn(); w.user = () => ({ data: {}, error: GONE() }); await w.gate.refresh(); assert.equal(w.gate.state().phase, 'out'); assert.equal(w.gate.state().note, 'ended'); assert.equal(w.token, null); clean(w); assert.equal(w.calls.filter(c => c === 'refresh').length, 1);
});
test('the table answers "JWT expired": renewed in silence when that works, sign-in when it does not', async () => {
  const w = await signedIn(); w.readFails = { code: 'PGRST303', message: 'JWT expired' }; w.refresh = () => { w.readFails = null; return { data: { session: session(ADA) }, error: null }; }; await w.gate.refresh(); assert.equal(w.gate.state().phase, 'in'); assert.match(w.html, FIGURE);
  w.readFails = { code: 'PGRST303', message: 'JWT expired' }; w.refresh = null; await w.gate.refresh(); clean(w); assert.equal(w.gate.state().phase, 'out');
  const v = await signedIn(); v.readFails = { code: 'PGRST303', message: 'JWT expired' }; v.refresh = () => ({ data: { session: session(ADA) }, error: null }); await v.gate.refresh(); assert.equal(v.gate.state().phase, 'out', 'renewed but still refused: it ends, it does not loop'); clean(v);
});
test('an expired session on load, refused by the server', async () => { const w = world({ who: ADA }); w.sessionError = GONE(); await w.gate.check(); assert.equal(w.gate.state().phase, 'out'); clean(w); assert.equal(w.calls.length, 0); });

test('opened offline, session that cannot be confirmed: the sign-in, no figure, the token stays', async () => { const w = world({ who: ADA, online: false }); w.sessionError = NET(); await w.gate.check(); assert.equal(w.gate.state().phase, 'unsure'); clean(w); assert.ok(cold(w.gate.state())); assert.equal(w.html, ''); assert.ok(w.token); w.online = true; w.sessionError = null; await w.gate.connection(true); assert.equal(w.gate.state().phase, 'in'); assert.match(w.html, FIGURE); });
test('opened offline with a session still valid: the sign-in, no figure, since none is kept; the figures come by themselves with the connection', async () => {
  const w = world({ who: ADA, online: false }); await w.gate.check(); assert.equal(w.gate.state().phase, 'in'); clean(w); assert.ok(cold(w.gate.state())); assert.equal(w.html, '');
  w.online = true; await w.gate.connection(true); assert.ok(!cold(w.gate.state())); assert.match(w.html, FIGURE); });
test('opened offline, then signed in by hand once there is a connection the browser did not announce', async () => {
  const w = world({ who: ADA, online: false }); await w.gate.check(); w.online = true; w.token = session(ADA); await w.gate.check(); assert.match(w.html, FIGURE);
  const x = world({ who: ADA, online: false }); await x.gate.check(); x.online = true; x.token = session(BEN); await x.gate.check(); assert.equal(x.gate.state().uid, BEN); assert.doesNotMatch(x.html, FIGURE); assert.match(x.html, /Nothing saved in this account/); });
test('the connection drops while figures are shown: they stay, marked, and are gone after a sign-out or a new start', async () => {
  const w = await signedIn(); w.online = false; w.gate.connection(false); assert.ok(!cold(w.gate.state())); assert.match(w.html, /class="deck held"/);
  await w.gate.leave(); clean(w); assert.equal(w.html, ''); const again = world({ who: ADA, online: false }); await again.gate.check(); clean(again); });
test('the connection drops while the page is open: the figures stay, marked with the time of the last reading', async () => { const w = await signedIn(); w.online = false; w.gate.connection(false); assert.match(w.html, /class="deck held"/); assert.match(w.html, /Offline\. These are the figures of the last reading, 09:30/); await w.gate.refresh(); assert.match(w.html, /class="deck held"/); w.online = true; await w.gate.connection(true); assert.doesNotMatch(w.html, /held/); });
test('the database breaks: said so, last reading kept and marked; at the first reading, no figure', async () => { const w = await signedIn(); w.readFails = { code: 'XX000', message: 'internal' }; await w.gate.refresh(); assert.match(w.html, /did not answer as expected/); assert.match(w.html, /class="deck held"/); const v = world({ who: ADA }); v.readFails = { code: '42501', message: 'permission denied' }; await v.gate.check(); clean(v); assert.match(v.html, /Could not read your figures/); });
test('the connection comes back while a reading is still failing: read again at once, not half a minute later', async () => {
  const w = world({ who: ADA }); let fail; const slow = new Promise(r => { fail = r; }); w.user = () => slow.then(() => ({ data: {}, error: NET() }));
  const first = w.gate.check(); await tick(); assert.equal(w.gate.state().busy, true); w.gate.connection(true); w.user = null; fail(); await first; await tick(); assert.match(w.html, FIGURE); });
test('no session to be had: the page knows at once, although the reading is still trying', async () => {
  const w = world({ who: ADA, online: false }); w.holdRead = new Promise(() => { }); const t = Date.now(); await w.gate.check(); assert.ok(Date.now() - t < 200); assert.equal(w.gate.state().busy, false); assert.ok(cold(w.gate.state())); });
test('a server that never answers does not hang the page', async () => { const w = await signedIn(); w.holdRead = new Promise(() => { }); await w.gate.refresh(); assert.equal(w.gate.state().busy, false); assert.equal(w.gate.state().offline, true); });
test('reasons', () => { assert.equal(why({ code: 'PGRST301' }), 'expired'); assert.equal(why(E('AuthSessionMissingError', 'Auth session missing!', { status: 400 })), 'expired'); assert.equal(why(E('AuthApiError', 'rate', { status: 429 })), 'other'); assert.equal(why(new TypeError('Load failed')), 'net'); assert.equal(why({ code: '42501', message: 'permission denied' }), 'other'); });
