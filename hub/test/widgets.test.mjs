/* Hub — the widgets: right figures from good data, an empty state from anything else. node --test hub/test/widgets.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { sortOut, APPS } from '../js/rows.js';
import { cell } from '../js/ui.js';
import { S } from '../js/store.js';
import { T } from '../js/i18n.js';
import { dayOf, fresh, isDay } from '../js/when.js';
import * as forge from '../js/w/forge.js';
import * as safety from '../js/w/safety.js';
import * as nocturne from '../js/w/nocturne.js';
import * as sillage from '../js/w/sillage.js';
import * as tandem from '../js/w/tandem.js';
import { ADA, BEN, NOW, states, table } from './lib/invented.mjs';

const R = { forge, 'safety-net': safety, nocturne, sillage, tandem }, IDS = { forge: ['weight', 'fat', 'arena'], 'safety-net': ['safety'], nocturne: ['night'], sillage: ['scent'], tandem: ['cards'] }, today = dayOf(NOW);
const row = (data, at = +NOW - 36e5) => ({ data, at }), read = (app, data, now = NOW, at) => R[app].read(data === undefined ? null : row(data, at), now), by = (app, data, id, now, at) => read(app, data, now, at).find(v => v.id === id);
S.lang = 'en';

test('good data: each widget has one figure, one line and a date', () => {
  const s = states(), all = APPS.flatMap(a => read(a, s[a])); assert.deepEqual(all.map(v => v.id).sort(), Object.values(IDS).flat().sort());
  for (const v of all) { assert.equal(v.state, 'ok', v.id + ' ' + v.why); assert.equal(v.fresh.level === 'old', false, v.id); assert.ok(v.line, v.id); const h = cell(v, today); assert.match(h, /class="fig/); assert.match(h, /class="fr"/); assert.doesNotMatch(h, /undefined|NaN|null|\{\w+\}/, v.id); assert.match(h, new RegExp(`href="\\.\\./${v.app}/"`)); }
});
test('the figures are the ones in the data', () => {
  const s = states(), days = Object.keys(s.forge.logs).filter(d => s.forge.logs[d].w), scale = Object.keys(s.forge.renpho?.rows || {}); assert.ok(days.length || scale.length);
  const safe = by('safety-net', s['safety-net'], 'safety'); assert.equal(safe.value, 64); assert.ok(Math.abs(safe.line[1].n - 14200 / 1650) < 1e-9); assert.equal(safe.viz.next, 2);
  const n = by('nocturne', s.nocturne, 'night'); assert.equal(n.value, s.nocturne.nights[Object.keys(s.nocturne.nights).sort().pop()].a); assert.equal(by('tandem', s.tandem, 'cards').value, 17); assert.equal(by('sillage', s.sillage, 'scent').value, 'Encens Inventé');
  const a = by('forge', s.forge, 'arena'), weak = a.viz.dom.filter(d => d.v > 0).sort((x, y) => x.v - y.v)[0]; assert.equal(a.line[1].dom, weak.d); assert.equal(a.line[1].v, Math.floor(weak.v));
});
test('nothing saved for an app: its widgets say so', () => { for (const a of APPS) for (const v of read(a, undefined)) { assert.equal(v.state, 'none'); assert.ok(T['none.' + v.why], v.why); assert.match(cell(v, today), /class="cell none/); } });

/* every value of every app's data replaced in turn by rubbish. The rule: no crash, and a figure only if it could be true. */
const RUBBISH = [null, undefined, 'x', '', -1, 1e9, NaN, [], {}, true, [null], { a: 1 }, '2026-13-45'];
const plausible = v => { if (v.state === 'none') return !!T['none.' + v.why]; if (v.id === 'scent') return typeof v.value === 'string' && v.value.length > 0; const [lo, hi] = { weight: [20, 900], fat: [2, 75], arena: [0, 100], safety: [0, 100], night: [1, 1200], cards: [0, 1e5] }[v.id]; return Number.isFinite(v.value) && v.value >= lo && v.value <= hi; };
function* spots(o, path = [], depth = 0) { if (!o || typeof o !== 'object' || depth > 5) return; const ks = Object.keys(o), some = ks.length > 14 ? [...ks.slice(0, 2), ...ks.slice(-6)] : ks; for (const k of some) { yield [...path, k]; yield* spots(o[k], [...path, k], depth + 1); } }
for (const app of APPS) test(`${app}: any single value corrupted never breaks a widget or shows an impossible figure`, () => {
  const good = states()[app]; let n = 0; const errors = [];
  for (const p of spots(good)) for (const bad of RUBBISH) {
    /* copy only along the path, the rest is shared: readers must not change what they are given */
    const top = Array.isArray(good) ? [...good] : { ...good }; let o = top; for (const k of p.slice(0, -1)) { o[k] = Array.isArray(o[k]) ? [...o[k]] : { ...o[k] }; o = o[k]; } o[p.at(-1)] = bad; n++;
    try { const vs = read(app, top); if (vs.length !== IDS[app].length) errors.push([p.join('.'), 'views']); for (const v of vs) { if (!plausible(v)) errors.push([p.join('.'), JSON.stringify(bad), v.id, v.value ?? v.why]); if (/undefined|NaN|Infinity|Invalid/.test(cell(v, today))) errors.push([p.join('.'), JSON.stringify(bad), v.id, 'text', cell(v, today).replace(/<svg.*?<\/svg>/g, '').slice(0, 300)]); } }
    catch (e) { errors.push([p.join('.'), JSON.stringify(bad), e.message]); }
  }
  assert.ok(n > 50, 'spots ' + n); assert.deepEqual(errors.slice(0, 6), []);
});
test('whole states that make no sense: empty states only', () => {
  for (const app of APPS) for (const bad of [{}, { v: 99 }, { data: 'moved' }, { logs: 3, renpho: 'x', prs: {} }, { nights: [] }, { bottles: 'none' }, { cards: [] }, { active: 'DE' }, { active: 'DE', profiles: [] }]) for (const v of read(app, bad)) assert.equal(v.state, 'none', `${app} ${JSON.stringify(bad)} ${JSON.stringify(v.value)}`);
  for (const app of APPS) for (const v of R[app].read(row(null), NOW)) assert.equal(v.why, 'unread');
});
test('the readers leave the data as it was', () => { const s = states(); for (const a of APPS) { const was = JSON.stringify(s[a]); read(a, s[a]); assert.equal(JSON.stringify(s[a]), was, a); } });

test('older saves: a Nocturne plan with one wake time, a Safety Net without levels', () => {
  const s = states(); s.nocturne.plan = { wake: 390, gain: 15, conv: 1, base: 420 }; assert.equal(by('nocturne', s.nocturne, 'night').state, 'ok');
  delete s['safety-net'].levels; const v = by('safety-net', s['safety-net'], 'safety'); assert.equal(v.value, 64); assert.equal(v.viz, null); assert.match(cell(v, today), /Levels not saved yet/);
  s['safety-net'].levels = { c: 'FR', cur: 'EUR', t: [1, 2, 3, 4] }; assert.equal(by('safety-net', s['safety-net'], 'safety').viz, null, 'the levels of another country are not used');
});
test('an app’s own example data is never shown as somebody’s', () => {
  const s = states(); assert.ok(read('forge', { ...s.forge, demo: true }).every(v => v.why === 'example')); assert.equal(read('nocturne', { ...s.nocturne, demo: true })[0].why, 'example');
  s['safety-net'].profiles.DE.example = true; assert.equal(read('safety-net', s['safety-net'])[0].why, 'example'); s.sillage.bottles[0].ex = 1; assert.equal(read('sillage', s.sillage)[0].why, 'example');
});

test('old figures look old, and none of them speaks of today', () => {
  const s = states(9); for (const app of APPS) for (const v of read(app, s[app], NOW, +NOW - 9 * 864e5)) {
    if (v.id === 'scent') { assert.equal(v.why, 'nopick', 'the bottle of another day is not today’s'); continue; } if (v.id === 'safety') { assert.equal(v.fresh.level, 'near'); assert.match(cell(v, today), /as of June 2026, saved 8\sJun/); continue; } if (v.id === 'arena') { assert.notEqual(v.fresh.level, 'now'); continue; }
    assert.equal(v.fresh.level, 'old', v.id); const h = cell(v, today); assert.match(h, /class="cell old/, v.id); assert.doesNotMatch(h, /today|last night|Ready|Make it/, v.id); }
  const late = new Date(2026, 8, 2, 9), v = by('safety-net', states()['safety-net'], 'safety', late); assert.equal(v.fresh.level, 'old'); assert.match(cell(v, dayOf(late)), /as of June 2026/);
});
test('yesterday’s weight says "weighed yesterday"; a new day makes it old by itself', () => {
  const s = states(1); const v = by('forge', s.forge, 'weight'); assert.equal(v.fresh.ago, 1); assert.match(cell(v, today), /weighed yesterday/); assert.match(cell(v, today), /class="cell near/);
  assert.match(cell(by('forge', s.forge, 'weight', new Date(+NOW + 864e5)), dayOf(new Date(+NOW + 864e5))), /class="cell old/);
});
test('a night that is not last night has no "ready" for today', () => { const v = by('nocturne', states(1).nocturne, 'night'); assert.match(v.line[0], /^then\./); assert.equal(v.fresh.level, 'old'); assert.match(cell(v, today), /That morning/); });
test('a day in the future is ignored', () => { const s = states(); s.forge.logs['2027-01-01'] = { w: 300 }; assert.ok(by('forge', s.forge, 'weight').value < 200); assert.equal(isDay('2026-02-31'), true); assert.equal(fresh('weighed', '2026-06-20', '2026-06-17').ago, 0); });
test('words from the data cannot become markup', () => { const s = states(); s.sillage.bottles[0].name = '<img src=x onerror=alert(1)>'; s.sillage.bottles[0].house = '"><script>'; s['safety-net'].levels.cur = '<b>'; const h = cell(by('sillage', s.sillage, 'scent'), today) + cell(by('safety-net', s['safety-net'], 'safety'), today); assert.doesNotMatch(h, /<img|<script/); assert.ok(h.includes('&lt;img src=x onerror=alert(1)&gt;') && h.includes('&quot;&gt;&lt;script&gt;')); });

test('rows: only the signed-in owner’s, only the five apps', () => {
  const mixed = [...table(BEN), ...table(ADA), { owner: ADA, app: 'other', data: {} }, null, { app: 'forge', data: {} }], out = sortOut(mixed, ADA); assert.deepEqual(Object.keys(out).sort(), [...APPS].sort());
  assert.deepEqual(sortOut(table(BEN), ADA), {}); assert.deepEqual(sortOut(table(ADA), null), {}); assert.deepEqual(sortOut('x', ADA), {}); assert.equal(sortOut([{ owner: ADA, app: 'forge', data: '{bad' }], ADA).forge.data, null);
  assert.equal(sortOut([{ owner: ADA, app: 'forge', data: '{"a":1}', client_ts: 'never' }], ADA).forge.at, null);
});
