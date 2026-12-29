/* Two accounts on one device: what cloud.js must never do. All names and figures are invented.
   Run with: node --test tests/*.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { browser, database, tick, token } from './lib/browser.mjs';

const FORGE = { id: 'forge', key: 'forge.v1', remote: true, blank: { v: 1, logs: {} } };            // shows newer data by itself
const SCORE = { id: 'safety-net', key: 'safetyNetScore.v1', opts: { ignore: ['tab'] }, blank: { v: 1, tab: 'score', profiles: {} } };   // reloads instead
const ADA = { v: 1, logs: { '2026-12-01': { w: 81.5 }, '2026-12-02': { w: 81.2 } } }, BEN = { v: 1, logs: { '2026-11-20': { w: 64 } } };
const day = 864e5, put = (srv, owner, app, data, client_ts = '2026-12-01T08:00:00.000Z') => srv.app_state.push({ owner, app, data: structuredClone(data), client_ts, updated_at: client_ts });
const nothingOf = (text, ...marks) => marks.forEach(m => assert.ok(!text.includes(m), 'found ' + m + ' in: ' + text.slice(0, 400)));
/* no request of one account may ever have named the other one */
const straight = srv => srv.log.forEach(l => { if (l.kind === 'read' && l.table === 'app_state') assert.ok(l.filters.some(([k, v]) => k === 'owner' && v === l.as), 'a read without its owner'); });
async function adaAtHome(app = FORGE, data = ADA) {
  const srv = database(), b = browser(srv), tab = b.open(app);
  await tab.signIn('ada'); tab.edit(() => data); await tab.sync();
  return { srv, b, tab };
}

/* ---- one account: as before ---- */
test('same account: edits go up, come back after signing out and in, and nothing is moved or reloaded', async () => {
  const { srv, b, tab } = await adaAtHome(), reloads = tab.reloads;
  assert.deepEqual(srv.row('ada', 'forge'), ADA);
  await tab.signOut();
  assert.deepEqual(b.raw('forge.v1'), ADA, 'signing out leaves the data on the device, as before');
  tab.edit(s => { s.logs['2026-12-03'] = { w: 81 }; return s; });      // typed while signed out
  await tab.signIn('ada');
  assert.equal(srv.row('ada', 'forge').logs['2026-12-03'].w, 81);
  assert.equal(tab.reloads, reloads, 'no reload for the same account');
  assert.ok(![...b.local.keys()].some(k => k.startsWith('cloud.kept.')), 'nothing was put away');
  straight(srv);
});
test('same account on two devices: changes of both sides still meet', async () => {
  const { srv, tab: phone } = await adaAtHome(), mac = browser(srv).open(FORGE); await mac.signIn('ada');
  assert.deepEqual(mac.state, ADA);
  phone.edit(s => { s.logs.a = { w: 1 }; return s; }); mac.edit(s => { s.logs.b = { w: 2 }; return s; });
  await phone.sync(); await mac.sync(); await phone.sync();
  assert.deepEqual(Object.keys(srv.row('ada', 'forge').logs).sort(), ['2026-12-01', '2026-12-02', 'a', 'b']); assert.deepEqual(phone.state, mac.state);
});
test('the first sign-in on a device that was used without an account keeps what was typed', async () => {
  const srv = database(), tab = browser(srv).open(FORGE); tab.edit(() => ADA); await tab.signIn('ada');
  assert.deepEqual(srv.row('ada', 'forge'), ADA); assert.equal(tab.reloads, 0);
});

/* ---- a second account ---- */
for (const app of [FORGE, SCORE]) test(`second account, ${app.id}: gets its own empty state, and the first account's row is untouched`, async () => {
  const mine = app === FORGE ? ADA : { v: 1, tab: 'score', profiles: { DE: { savings: 14200 } } }, mark = app === FORGE ? '81.5' : '14200';
  const { srv, b, tab } = await adaAtHome(app, mine), before = srv.row('ada', app.id), writes = srv.wrote('ada');
  await tab.signOut(); await tab.signIn('ben');
  assert.deepEqual(tab.state, app.blank, 'the page starts empty');
  nothingOf(b.visible(), mark); nothingOf(JSON.stringify(srv.app_state.filter(r => r.owner === 'ben')), mark);
  assert.deepEqual(srv.row('ada', app.id), before); assert.equal(srv.wrote('ada'), writes);
  tab.edit(s => ({ ...s, own: 'ben' })); await tab.sync();
  assert.equal(srv.row('ben', app.id).own, 'ben'); nothingOf(JSON.stringify(srv.row('ben', app.id)), mark);
  assert.deepEqual(srv.row('ada', app.id), before); straight(srv);
});
test('second account with data of its own: sees that, unmixed, although the first one left unsynced changes', async () => {
  const { srv, b, tab } = await adaAtHome(); put(srv, 'ben', 'forge', BEN);
  srv.online = false; tab.edit(s => { s.logs['2026-12-03'] = { w: 80.9 }; return s; }); await tab.sync(); srv.online = true;
  await tab.signOut(); await tab.signIn('ben');
  assert.deepEqual(tab.state, BEN); assert.deepEqual(srv.row('ben', 'forge'), BEN); nothingOf(b.visible(), '81.5', '80.9');
  assert.equal(srv.row('ada', 'forge').logs['2026-12-03'], undefined, 'and nothing went up in the wrong name');
});
test('switching back restores the first account whole: also what was never uploaded, and the screen fields', async () => {
  const { srv, b, tab } = await adaAtHome(SCORE, { v: 1, tab: 'compare', profiles: { DE: { savings: 14200 } } });
  srv.online = false; tab.edit(s => { s.profiles.FR = { savings: 9000 }; return s; }); await tab.sync(); srv.online = true;
  const left = b.raw('safetyNetScore.v1');
  await tab.signOut(); await tab.signIn('ben'); tab.edit(s => ({ ...s, profiles: { NO: { savings: 77700 } } })); await tab.sync();
  await tab.signOut(); await tab.signIn('ada');
  assert.deepEqual(tab.state, left); assert.deepEqual(b.raw('safetyNetScore.v1'), left); nothingOf(b.visible(), '77700');
  assert.deepEqual(srv.row('ada', 'safety-net'), { v: 1, profiles: { DE: { savings: 14200 }, FR: { savings: 9000 } } }, 'the unsynced change is uploaded now');
  assert.deepEqual(srv.row('ben', 'safety-net').profiles, { NO: { savings: 77700 } });
  await tab.signOut(); await tab.signIn('ben'); assert.deepEqual(tab.state.profiles, { NO: { savings: 77700 } }, 'and the second one too');
});
test('switching back without a connection still gives the first account its data', async () => {
  const { srv, tab } = await adaAtHome(); await tab.signOut(); await tab.signIn('ben'); await tab.signOut();
  srv.online = false; await tab.signIn('ada'); assert.deepEqual(tab.state, ADA);
});
test('back to the first account when its row is newer: the page reloads and starts from it', async () => {
  const { srv, tab } = await adaAtHome(SCORE, { v: 1, tab: 'score', profiles: { DE: { savings: 1 } } });
  const ts = srv.app_state[0].client_ts, mac = browser(srv).open(SCORE); await mac.signIn('ada');
  await tab.signOut(); await tab.signIn('ben'); await tab.signOut();
  mac.edit(s => { s.profiles.DE.savings = 2; return s; }); await mac.sync(); assert.notEqual(srv.app_state.find(r => r.owner === 'ada').client_ts, ts);
  await tab.signIn('ada'); assert.equal(tab.state.profiles.DE.savings, 2);
});
test('all apps change hands together, with what they keep outside the account', async () => {
  const { b, tab } = await adaAtHome();
  const extra = { 'gg.v1': '{"a":"ADA1"}', 'hub.inbox': 'https://ADA2', 'tandem.partner': '{"a":"ADA3"}', 'nocturne.v1': '{"a":"ADA4"}', 'nocturne.sync': '0', 'cordee.items': '{"x":{"d":"ADA5","dirty":true}}', 'cordee.settings': '{"names":["ADA6",""]}', 'cordee.trace': '["ADA7"]' };
  for (const [k, v] of Object.entries(extra)) tab.ls().setItem(k, v);
  tab.ls().setItem('tandem.dev', 'device-1');
  await tab.signOut(); await tab.signIn('ben');
  nothingOf(b.visible(), 'ADA'); assert.equal(b.local.get('nocturne.sync'), undefined, 'whether to sync sleep is asked again');
  assert.equal(b.local.get('tandem.dev'), 'device-1', 'what belongs to the device stays');
  await tab.signOut(); await tab.signIn('ada');
  for (const [k, v] of Object.entries(extra)) assert.equal(b.local.get(k), v, k);
});
test('a page without sync (apps list, year) that opens first finds nothing of the other account', async () => {
  const { b, tab } = await adaAtHome(); await tab.signOut(); tab.close();
  b.local.set('thrugg-auth', JSON.stringify({ access_token: token('ben'), user: { id: 'ben' } }));    // signed in on a page that only looks
  const seen = b.open(null).ls(); assert.equal(seen.getItem('forge.v1'), null); nothingOf(b.visible(), '81.5');
});
test('a page that only looks (Hub) moves nothing and is never reloaded', async () => {
  const { b, tab } = await adaAtHome(); await tab.signOut();
  const before = [...b.local].filter(([k]) => k !== 'thrugg-auth'), hub = b.open(null, { lookOnly: true }); await hub.Cloud.client(); await hub.signIn('ben');
  b.open(null, { lookOnly: true }); await tick();                       // and again, now that the second account is signed in
  assert.deepEqual([...b.local].filter(([k]) => k !== 'thrugg-auth'), before); assert.equal(hub.reloads, 0);
});

/* ---- several tabs, and bad moments ---- */
test('a tab still open for the first account can write nothing after the switch, and starts again', async () => {
  const { srv, b, tab } = await adaAtHome(), old = b.open(FORGE); await tick(); const stuck = old.page;
  assert.deepEqual(old.state, ADA); stuck.touched = true; stuck.state.logs.late = { w: 81.5 };
  await tab.signOut(); await tab.Cloud.signIn('ben@example.test', 'x');
  stuck.save(); await tick(20);
  assert.equal(old.reloads, 1, 'the other tab was sent back to the start'); assert.deepEqual(old.state, FORGE.blank);
  nothingOf(b.visible(), '81.5'); nothingOf(JSON.stringify(srv.app_state.filter(r => r.owner === 'ben')), '81.5');
});
test('the account changes between reading and writing: the database refuses, and nothing is mixed', async () => {
  for (const moment of ['read', 'write']) {
    const { srv, b, tab } = await adaAtHome(), before = srv.row('ada', 'forge'); put(srv, 'ben', 'forge', BEN);
    const other = b.open(null, { lookOnly: true }); let once = true;                                   // the sign-in changes, and no page has reacted yet
    srv.before = async kind => { if (kind === moment && once) { once = false; await other.Cloud.signIn('ben@example.test', 'x'); } };
    tab.edit(s => { s.logs.mid = { w: 80 }; return s; }); await tab.sync(); await tick(20); await tab.sync();
    assert.deepEqual(srv.row('ben', 'forge'), BEN, moment); assert.deepEqual(srv.row('ada', 'forge'), before, moment); assert.deepEqual(tab.state, BEN, moment);
    await tab.signIn('ada'); assert.equal(srv.row('ada', 'forge').logs.mid.w, 80, 'the change waited for its owner');
  }
});
test('the account changes in another tab while newer data is on its way: it does not land in the second account', async () => {
  const { srv, b, tab } = await adaAtHome(), other = b.open(null); let once = true;
  srv.app_state = []; put(srv, 'ada', 'forge', { v: 1, logs: { fresh: { w: 79.9 } } }, new Date(Date.now() + 1000).toISOString());
  srv.after = async kind => { if (kind === 'read' && once) { once = false; await other.Cloud.signIn('ben@example.test', 'x'); } };
  await tab.page.mirror.sync(); nothingOf(b.visible(), '79.9', '81.5'); await tick(20); await tab.sync();
  nothingOf(b.visible(), '79.9', '81.5'); nothingOf(JSON.stringify(srv.app_state.filter(r => r.owner === 'ben')), '79.9', '81.5'); assert.deepEqual(tab.state, FORGE.blank);
});
test('even if the database gave out everybody\'s rows, only the account\'s own are taken', async () => {
  const { srv, b, tab } = await adaAtHome(); srv.leaky = true; await tab.signOut(); await tab.signIn('ben');
  assert.deepEqual(tab.state, FORGE.blank); nothingOf(b.visible(), '81.5');
  srv.cordee_items.push({ id: 'log:1', owner: 'ada', kind: 'log', data: 'ADA walk', deleted: false, client_ts: '2026-12-01T00:00:00.000Z', updated_at: '2026-12-02T00:00:00.000Z' });
  const c = cordee(b); await c.run(); assert.match(c.page.Sync.msg, /^Synced/); assert.deepEqual(c.items(), {});
});
test('no room to put the first account away: the second is not let in, and nothing is lost', async () => {
  const { srv, b, tab } = await adaAtHome(); srv.online = false; tab.edit(s => { s.logs.big = 'x'.repeat(5000); return s; }); await tab.sync(); srv.online = true;
  await tab.signOut(); const all = [...b.local]; b.quota = all.reduce((n, [k, v]) => n + k.length + v.length, 0) + 'thrugg-auth'.length + 158 + 10;   // the sign-in itself fits, moving things does not
  await assert.rejects(tab.Cloud.signIn('ben@example.test', 'x'), /no room/); await tick();
  assert.equal(b.who(), null); assert.deepEqual([...b.local].sort(), all.sort()); assert.equal(srv.row('ben', 'forge'), undefined);
  await tab.sync(); assert.match(tab.Cloud.msg, /no room/, 'and it says why');
});
test('little room: copies that are safely in the account make way for what is not', async () => {
  const { srv, b, tab } = await adaAtHome(FORGE, { v: 1, logs: { big: 'x'.repeat(5000) } }); tab.ls().setItem('hub.inbox', 'https://link.example');
  await tab.signOut(); b.quota = [...b.local].reduce((n, [k, v]) => n + k.length + v.length, 0) + 'thrugg-auth'.length + 158 + 10;
  await tab.signIn('ben'); assert.equal(b.who(), 'ben'); await tab.signOut(); b.quota = Infinity; await tab.signIn('ada');
  assert.equal(b.local.get('hub.inbox'), 'https://link.example'); assert.equal(tab.state.logs.big.length, 5000, 'back from the account'); assert.equal(srv.row('ada', 'forge').logs.big.length, 5000);
});
test('little room, an app that shows newer data by reloading: the page does start from the account\'s copy again', async () => {
  const srv = database(), b = browser(srv), mine = { v: 1, profiles: { DE: { savings: 14200, note: 'x'.repeat(3000) } } }; put(srv, 'ada', 'safety-net', mine);
  const tab = b.open(SCORE); await tab.signIn('ada'); assert.equal(tab.state.profiles.DE.savings, 14200); await tab.signOut();
  b.quota = [...b.local].reduce((n, [k, v]) => n + k.length + v.length, 0) + 'thrugg-auth'.length + 158 + 10;
  await tab.signIn('ben'); assert.deepEqual(tab.state, SCORE.blank); await tab.signOut(); b.quota = Infinity;
  assert.ok(!b.local.has('cloud.kept.ada.safetyNetScore.v1')); await tab.signIn('ada'); assert.equal(tab.state.profiles.DE.savings, 14200);
});
test('photo stores: the first account keeps the original one, another gets its own', async () => {
  const { tab } = await adaAtHome(); assert.equal(tab.Cloud.db('forge-photos'), 'forge-photos');
  await tab.signOut(); assert.equal(tab.Cloud.db('forge-photos'), 'forge-photos');
  await tab.signIn('ben'); assert.equal(tab.Cloud.db('forge-photos'), 'forge-photos~ben');
  await tab.signOut(); await tab.signIn('ada'); assert.equal(tab.Cloud.db('forge-photos'), 'forge-photos');
});

/* ---- devices that synced before accounts were told apart ---- */
const T0 = Date.parse('2026-12-10T08:00:00Z');
function before(srv, { edited, ts = new Date(T0).toISOString() } = {}) {   // a device as the old cloud.js left it
  const b = browser(srv); b.local.set('forge.v1', JSON.stringify(edited || ADA)); b.local.set('cloud.base.forge', JSON.stringify(ADA)); b.local.set('cloud.meta.forge', JSON.stringify({ synced: true, ts })); return b;
}
const hold = (b, id, since) => b.local.set('thrugg-auth', JSON.stringify({ access_token: token(id, since), user: { id, email: id + '@example.test' } }));
const edited = { v: 1, logs: { ...ADA.logs, '2026-12-11': { w: 80.7 } } };
test('old device, same account: unsynced changes go up as before', async () => {
  for (const [why, since, ts] of [['the stamps match', T0 + 5 * day, T0], ['signed in long before the last sync', T0 - 30 * day, T0 + 3 * day]]) {
    const srv = database(); put(srv, 'ada', 'forge', why.startsWith('the') ? ADA : { ...ADA, more: 1 }, new Date(ts).toISOString());
    const b = before(srv, { edited }); hold(b, 'ada', since); const tab = b.open(FORGE); await tick(20);
    assert.equal(srv.row('ada', 'forge').logs['2026-12-11'].w, 80.7, why); assert.equal(tab.reloads, 0, why); assert.equal(b.raw('cloud.meta.forge').uid, 'ada');
  }
});
test('old device from before field-by-field merging (no last shared copy): the stamp alone shows whose it is', async () => {
  const srv = database(); put(srv, 'ada', 'forge', { ...ADA, note: 'as saved' }, new Date(T0).toISOString());
  const b = before(srv, { edited }); b.local.delete('cloud.base.forge'); hold(b, 'ada', T0 + 5 * day); const tab = b.open(FORGE); await tick(20);
  assert.equal(srv.row('ada', 'forge').logs['2026-12-11'].w, 80.7); assert.equal(tab.reloads, 0);
});
test('old device, another account signed in: nothing goes up, and it returns to its owner later', async () => {
  for (const own of [null, BEN]) {
    const srv = database(); put(srv, 'ada', 'forge', ADA, new Date(T0).toISOString()); if (own) put(srv, 'ben', 'forge', own);
    const b = before(srv, { edited }); hold(b, 'ben', T0 + 5 * day); const tab = b.open(FORGE); await tick(30); await tab.sync();
    nothingOf(JSON.stringify(srv.app_state.filter(r => r.owner === 'ben')), '81.5', '80.7'); nothingOf(b.visible(), '81.5', '80.7'); assert.deepEqual(tab.state, own || FORGE.blank);
    await tab.signOut(); await tab.signIn('ada'); await tick(20); await tab.sync();
    assert.equal(tab.state.logs['2026-12-11'].w, 80.7); assert.equal(srv.row('ada', 'forge').logs['2026-12-11'].w, 80.7, 'the first account has its unsynced change back');
  }
});

/* ---- Cordée has its own sync ---- */
const EXTRAS = fs.readFileSync(new URL('../src/js/extras.js', import.meta.url), 'utf8'), SYNC = EXTRAS.slice(EXTRAS.indexOf('const Sync = {'), EXTRAS.indexOf('/* ───────────── Boot'));
function cordee(b) {
  const tab = b.open(null), first = tab.page;
  tab.start = () => {
    const page = tab.page, ls = page.ctx.localStorage, LS = { get: (k, d) => { const v = ls.getItem('cordee.' + k); return v == null ? d : JSON.parse(v); }, set: (k, v) => { ls.setItem('cordee.' + k, JSON.stringify(v)); return true; } };
    const ITEMS = LS.get('items', {}), no = () => { };
    page.ITEMS = ITEMS; page.save = () => LS.set('items', ITEMS); page.touched = true;
    page.put = (id, d) => { ITEMS[id] = { k: 'log', d, x: false, u: new Date().toISOString(), dirty: true }; page.save(); };
    page.Sync = new Function('window', 'Cloud', 'LS', 'ITEMS', 'S', 'debounce', 'storeItems', 'applyCloudSettings', 'rebuildHikes', 'UI', 'Album', '$', 'setTimeout', 'document', SYNC + ';return Sync;')(page.ctx, page.Cloud, LS, ITEMS, { sync: {} }, f => f, page.save, no, no, { refresh: no, state: {} }, { upload: no, render: no }, () => null, no, { addEventListener: no });
  };
  tab.start();
  tab.run = async () => { if (!tab.page.Sync) tab.start(); await tab.page.Sync.run(); await tick(15); if (!tab.page.Sync) { tab.start(); await tab.page.Sync.run(); await tick(15); } if (!tab.page.Sync) tab.start(); };
  tab.as = async id => { if (tab.Cloud.status) await tab.Cloud.signOut(); await tab.Cloud.signIn(id + '@example.test', 'x'); await tick(15); await tab.run(); };
  tab.items = () => Object.fromEntries(Object.entries(tab.page.ITEMS).map(([k, v]) => [k, v.d]));
  return tab;
}
test('Cordée: a second account starts empty, saves its own under the same names, and the first gets everything back', async () => {
  const srv = database(), b = browser(srv), tab = cordee(b); await tab.as('ada');
  tab.page.put('cfg:settings', 'ADA home'); tab.page.put('log:1', 'ADA walk'); await tab.run();
  srv.online = false; tab.page.put('log:2', 'ADA unsynced'); await tab.run(); srv.online = true; const ada = tab.items();
  await tab.as('ben'); assert.deepEqual(tab.items(), {}); nothingOf(b.visible(), 'ADA');
  tab.page.put('cfg:settings', 'BEN home'); tab.page.put('log:9', 'BEN walk'); await tab.run();
  assert.match(tab.page.Sync.msg, /^Synced/); const rows = who => srv.cordee_items.filter(r => r.owner === who).map(r => r.data).sort();
  assert.deepEqual(rows('ben'), ['BEN home', 'BEN walk']); assert.deepEqual(rows('ada'), ['ADA home', 'ADA walk']);
  const second = cordee(browser(srv)); await second.as('ben'); assert.deepEqual(second.items(), { 'cfg:settings': 'BEN home', 'log:9': 'BEN walk' }, 'also on another device');
  await tab.as('ada'); assert.deepEqual(tab.items(), ada); await tab.run(); assert.deepEqual(rows('ada'), ['ADA home', 'ADA unsynced', 'ADA walk']); assert.deepEqual(rows('ben'), ['BEN home', 'BEN walk']);
});
test('Cordée, old device: the same account goes on as before; another one gets nothing, and the owner gets it back', async () => {
  const old = (srv, who) => { const b = browser(srv), u = '2026-12-01T00:00:00.000Z'; b.local.set('cordee.items', JSON.stringify({ 'log:1': { k: 'log', d: 'ADA walk', x: false, u, dirty: false }, 'log:2': { k: 'log', d: 'ADA unsynced', x: false, u, dirty: true } })); b.local.set('cordee.lastPull', '"2026-12-02T00:00:00.000Z"'); hold(b, who, T0); return b; };
  const table = () => { const srv = database(); srv.cordee_items.push({ id: 'log:1', owner: 'ada', kind: 'log', data: 'ADA walk', deleted: false, client_ts: '2026-12-01T00:00:00.000Z', updated_at: '2026-12-02T00:00:00.000Z' }); return srv; };
  let srv = table(), tab = cordee(old(srv, 'ada')); await tab.run();
  assert.equal(srv.cordee_items.filter(r => r.owner === 'ada').length, 2); assert.equal(tab.reloads, 0);
  srv = table(); const b = old(srv, 'ben'); tab = cordee(b); await tab.run();
  assert.deepEqual(tab.items(), {}); nothingOf(b.visible(), 'ADA'); assert.equal(srv.cordee_items.filter(r => r.owner === 'ben').length, 0);
  await tab.as('ada'); assert.deepEqual(tab.items(), { 'log:1': 'ADA walk', 'log:2': 'ADA unsynced' }); assert.equal(srv.cordee_items.filter(r => r.owner === 'ada').length, 2);
});

/* ---- nothing forgotten ---- */
test('every key the apps keep in the browser is known as personal or as the device\'s own', () => {
  const DEVICE = ['thrugg-auth', 'cordee-auth', 'tandem.dev', 'seuil.hpi', 'safetyNet.fx', 'firmament.v1', 'hub.v1'];        // sign-in, a device number, public figures; Firmament has no account; Hub keeps only the language
  const root = fileURLToPath(new URL('..', import.meta.url)), files = [], personal = browser(database()).open(null).Cloud.personal;
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (/^(\.|node_modules|vendor|test|tests|tools|supabase|data)/.test(e.name)) continue; const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(js|html)$/.test(e.name) && !p.endsWith('/cloud.js')) files.push(p); } })(root);
  let n = 0;
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8'), found = new Set();
    for (const m of src.matchAll(/localStorage\.(?:get|set|remove)Item\(\s*(?:(['"`])([^'"`]+)\1( *\+)?|([A-Z_]+)\b)/g)) {
      if (m[2]) found.add(m[3] ? m[2] + '*' : m[2]);
      else { const say = new RegExp(`\\b${m[4]} *= *['"]([^'"]+)['"]`), store = path.join(path.dirname(f), 'store.js'), c = src.match(say) || fs.existsSync(store) && fs.readFileSync(store, 'utf8').match(say); assert.ok(c, `${m[4]} in ${f}`); found.add(c[1]); }
    }
    for (const k of found) { n++; assert.ok(personal(k.replace('*', 'x')) || DEVICE.includes(k) || k === 'forge.tip.*', `${k} in ${path.relative(root, f)}: list it in cloud.js, or here if it is the device's own`); }
    for (const m of src.matchAll(/Cloud\.mirror\(\s*['"]([^'"]+)['"],\s*(?:['"]([^'"]+)['"]|KEY)/g)) if (m[2]) assert.ok(personal(m[2]), m[2]);
  }
  assert.ok(n > 40, 'the search found ' + n);
});
test('every photo store is opened by the name of its account, and every page that reads the apps\' data loads cloud.js first', () => {
  const at = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
  for (const p of ['forge/js/store.js', 'revelateur/js/library.js', 'passeport/js/camera.js', 'src/js/album.js', 'apps/index.html', 'year/index.html']) { const s = at(p); for (const m of s.matchAll(/indexedDB\.open\(([^;]*)/g)) assert.ok(/Cloud/.test(m[1]) || /^store\)/.test(m[1]), p); assert.match(s, /indexedDB\.open\(/); assert.match(s, /Cloud\??\.db/); }
  for (const p of ['apps/index.html', 'year/index.html']) { const s = at(p); assert.ok(s.indexOf('src="../cloud.js"') > 0 && s.indexOf('src="../cloud.js"') < s.indexOf('localStorage'), p); }
});
