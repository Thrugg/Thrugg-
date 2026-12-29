/* Hub — the morning brief, the flags, the streaks and the countdowns. node --test hub/test/brief.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { around, BRIEF, FLAGS, STREAKS } from '../js/brief.js';
import { ahead, DATES } from '../js/countdowns.js';
import { panel, countdowns, cold } from '../js/ui.js';
import { sortOut } from '../js/rows.js';
import { S } from '../js/store.js';
import { dayOf } from '../js/when.js';
import * as forge from '../js/w/forge.js';
import * as nocturne from '../js/w/nocturne.js';
import * as safety from '../js/w/safety.js';
import * as ladder from '../js/w/ladder.js';
import * as quiz from '../js/w/quiz.js';
import { addDays } from '../../nocturne/js/sleep.js';
import * as MQ from '../../meridien/js/quiz.js';
import * as FQ from '../../firmament/js/quiz.js';
import { ADA, NOW, states } from './lib/invented.mjs';

S.lang = 'en';
const TODAY = dayOf(NOW), row = (data, at = +NOW - 36e5) => data === undefined ? undefined : { data, at }, M = { nocturne, forge, 'safety-net': safety, ladder, meridien: quiz };
const items = (s, now = NOW, at = +now - 36e5, device = {}) => { const rows = Object.fromEntries(Object.entries(s).map(([k, d]) => [k, row(d, at)])); return Object.entries(M).flatMap(([a, m]) => m.more(rows[a], now, rows, device)); };
const plain = h => h.replace(/<(?!\/?(?:li|p|ul|section)\b)[^>]+>/g, '').replace(/<[^>]+>/g, '|').replace(/\|+/g, '|').replace(/[\u00a0\u202f]/g, ' ');
const page = (s, now = NOW, at, device) => panel({ phase: 'in', uid: ADA, rows: { x: 1 } }, [], dayOf(now), items(s, now, at, device));
const brief = (s, now, at) => { const m = page(s, now, at).match(/<section class="brief".*?<\/section>/s); return m ? plain(m[0]).replaceAll('|', '') : ''; };
const flags = (s, now, at) => { const m = page(s, now, at).match(/<ul class="flags".*?<\/ul>/s); return m ? plain(m[0]) : ''; };
const streak = (list, id) => around(list).streaks.find(x => x.id === id), only = (...k) => Object.fromEntries(k.map(a => [a, states()[a]]));

/* ---- the brief ---- */
test('brief: body, money, sleep, each clause with its day', () => {
  const s = states(); s['safety-net'].profiles.DE.monthlySaving = 500;
  assert.match(brief(s), /^82\.3 kg, trend [+−]\d\.\d in \d+ days \(weighed today\) · Arena Balance \d+, weakest: [a-z -]+ \(last result .+?\) · Safety Net 64, next rung Very good at €15,600 in ~3 months at €500 a month \(as saved today\) · slept \d h \d\d last night, lights out \d\d:\d\d tonight$/);
  S.lang = 'fr'; const fr = brief(s); S.lang = 'en'; assert.match(fr, /^82,3 kg, tendance .* · Équilibre Arène .* · Safety Net 64, prochain palier Très bon à 15 600 € dans ~3 mois .* · \d h \d\d de sommeil cette nuit, extinction à \d\d:\d\d ce soir$/);
});
test('brief: a source that is missing takes its clause with it, and nothing else', () => {
  const s = states(), full = { forge: /kg|Arena/, 'safety-net': /Safety Net/, nocturne: /slept|lights/ };
  for (const [a, re] of Object.entries(full)) { const x = { ...s }; delete x[a]; assert.doesNotMatch(brief(x), re, a); for (const [b, other] of Object.entries(full)) if (b !== a) assert.match(brief(x), other, a + ' ' + b); }
  for (const bad of [null, {}, 'x', { demo: true, logs: {}, nights: {} }]) for (const a of Object.keys(full)) assert.doesNotMatch(brief({ ...s, [a]: bad }), full[a], a);
});
test('brief: nothing qualifies, no strip at all', () => { for (const s of [{}, only('ladder'), only('sillage')]) assert.equal(brief(s), ''); assert.doesNotMatch(page({}), /class="(?:brief|flags|streaks)"/); });
test('brief: what is past its window is left out, not shown as current', () => {
  const f = only('forge'), later = n => new Date(+NOW + n * 864e5); assert.match(brief(f, later(1)), /82\.3 kg.*weighed yesterday/); assert.doesNotMatch(brief(f, later(2)), /kg/); assert.match(brief(f, later(2)), /^Arena/); assert.doesNotMatch(brief(f, later(400)), /Arena/);
  const n = only('nocturne'); assert.match(brief(n), /slept/); assert.equal(brief(n, later(1)), '', 'the night before last is not last night');
  const m = only('safety-net'); assert.match(brief(m, new Date(2026, 5, 30, 23, 59)), /Safety Net 64/); assert.equal(brief(m, new Date(2026, 6, 1, 0, 1)), '', 'last month’s score');
});
test('brief: parts of a clause that have no data are left out, never filled in', () => {
  const s = states(); assert.match(brief(only('safety-net')), /^Safety Net 64, next rung Very good at €15,600 \(/, 'no monthly amount, no months'); for (const v of [0, null, -5, 'x', NaN]) { s['safety-net'].profiles.DE.monthlySaving = v; assert.doesNotMatch(brief({ 'safety-net': s['safety-net'] }), /month at|~|NaN/); }
  const bare = states()['safety-net']; delete bare.levels; assert.match(brief({ 'safety-net': bare }), /^Safety Net 64 \(/); const top = states()['safety-net']; top.history.DE['2026-06'].c = 30000; assert.match(brief({ 'safety-net': top }), /every level reached/); const one = states()['safety-net']; one.profiles.DE.monthlySaving = 1400; assert.match(brief({ 'safety-net': one }), /in ~1 month at/);
  const w = d => ({ forge: { profile: {}, prs: [], logs: d } }); assert.match(brief(w({ [TODAY]: { w: 80 } })), /^80\.0 kg \(weighed today\)$/, 'one weighing has no trend'); assert.match(brief(w({ [TODAY]: { w: 80 }, '2026-05-01': { w: 85 } })), /^80\.0 kg \(/, 'last month’s weight is no weekly change'); assert.match(brief(w({ [TODAY]: { w: 80 }, '2026-06-10': { w: 81 } })), /^80\.0 kg, trend −\d\.\d in 7 days \(/);
});
test('brief: lights out is the time Nocturne gives for tonight, before and after midnight', () => {
  const n = only('nocturne'), at = (d, h) => items(n, new Date(2026, 5, d, h, 5)).find(i => i.at === 'brief')?.x.out; assert.equal(typeof at(17, 9), 'number'); assert.equal(at(17, 9), at(17, 22)); assert.equal(at(18, 1), at(17, 22), 'half past midnight is still the same night'); assert.equal(at(18, 9), undefined);
  const thu = { nocturne: states(0, new Date(2026, 5, 18, 9)).nocturne }, on = (d, h) => items(thu, new Date(2026, 5, d, h, 5)).find(i => i.at === 'brief').x.out; thu.nocturne.plan.wake = { work: 390, weekend: 540, off: null }; assert.equal(on(19, 0), on(18, 22), 'in the night to Friday the wake time is Friday’s, not Saturday’s');
});

/* ---- streaks ---- */
const weigh = days => ({ forge: { profile: {}, prs: [], logs: Object.fromEntries(days.map(d => [addDays(TODAY, d), { w: 80 }])) } }), w = (days, now) => streak(items(weigh(days), now), 'weighed');
test('streak: weigh-ins, up to today or yesterday; a missing day ends it', () => {
  assert.equal(w([0, -1, -2]).n, 3); assert.equal(w([-1, -2]).n, 2, 'today may still come'); assert.equal(w([0, -1, -3, -4]).n, 2, 'gap day'); assert.equal(w([0]).n, 1); assert.deepEqual([w([-2, -3]).n, w([-2, -3]).day], [0, addDays(TODAY, -2)]); assert.equal(w([0, 1, 2]).n, 1, 'days ahead do not count');
  const f = weigh([0, -1, -2]); f.forge.logs[addDays(TODAY, -1)] = { kcal: 2000 }; assert.equal(streak(items(f), 'weighed').n, 1, 'a day with food only is not a weigh-in');
});
test('streak: absent data shows nothing, not zero', () => {
  assert.deepEqual(around(items({})).streaks, []); assert.equal(w([]), undefined); for (const s of [null, undefined, {}, { n: 0, last: '' }, { n: 3 }, { n: 2.5, last: TODAY }, { n: 'x', last: TODAY }, { n: 3, last: '2027-01-01' }, []]) assert.equal(quiz.live(s, TODAY), null, JSON.stringify(s));
  assert.equal(streak(items(only('ladder')), 'putin'), undefined, 'no entry in the log'); assert.doesNotMatch(page(only('ladder')), /class="streaks"/);
});
test('streak: the day changes at midnight in Berlin, summer time included', () => {
  const was = process.env.TZ; process.env.TZ = 'Europe/Berlin'; try {
    const f = days => ({ forge: { profile: {}, prs: [], logs: Object.fromEntries(days.map(d => [d, { w: 80 }])) } }), at = (iso, days) => streak(items(f(days), new Date(iso)), 'weighed').n;
    const june = ['2026-06-14', '2026-06-15', '2026-06-16']; assert.equal(at('2026-06-17T21:59:59Z', june), 3, '23:59 in Berlin, the day after the last one'); assert.equal(at('2026-06-17T22:00:00Z', june), 0, 'midnight in Berlin, 22:00 in London'); assert.equal(at('2026-06-16T22:30:00Z', [...june, '2026-06-17']), 4, 'half past midnight: today counts');
    const march = ['2026-03-27', '2026-03-28', '2026-03-29', '2026-03-30']; assert.equal(at('2026-03-30T10:00:00Z', march), 4, 'the day of 23 hours'); assert.equal(at('2026-03-31T21:59:59Z', march), 4); assert.equal(at('2026-03-31T22:00:00Z', march), 0); const oct = ['2026-10-24', '2026-10-25', '2026-10-26']; assert.equal(at('2026-10-26T22:59:59Z', oct), 3, 'the day of 25 hours'); assert.equal(at('2026-10-27T23:00:00Z', oct), 0);
    assert.equal(quiz.more(row({ streak: { n: 7, last: '2026-06-16' } }), new Date('2026-06-17T21:59:59Z'), {}, {})[0].n, 7); assert.equal(quiz.more(row({ streak: { n: 7, last: '2026-06-16' } }), new Date('2026-06-17T22:00:00Z'), {}, {})[0].n, 0);
  } finally { if (was === undefined) delete process.env.TZ; else process.env.TZ = was; }
});
test('streak: the quizzes count as their apps do; Firmament comes from the device', () => {
  for (let k = 0; k < 4; k++) { const s = { n: 9, last: addDays(TODAY, -k) }; assert.equal(quiz.live(s, TODAY).n, MQ.liveStreak(s, TODAY)); assert.equal(quiz.live(s, TODAY).n, FQ.liveStreak(s, TODAY)); }
  const d = { firmament: { streak: { n: 5, last: TODAY } } }; assert.deepEqual(items(only('meridien'), NOW, undefined, d).map(i => [i.id, i.n]), [['meridien', 12], ['firmament', 5]]); assert.match(page({}, NOW, undefined, d), /days of Firmament’s quiz, this device/); assert.deepEqual(items({}, NOW, undefined, { firmament: { streak: '<b>' } }), []);
});
/* nights of one length: 8 h asleep from 23:00, against a target of 8 h, with the plan not started */
const nights = (list, target = 480) => ({ nocturne: { v: 1, target, plan: { start: null, pace: 'steady', wake: { work: null, weekend: null, off: null }, wind: 45 }, off: [], hard: {}, tags: {}, demo: false, nights: Object.fromEntries(list.map(([d, a]) => [addDays(TODAY, d), { a, b: a + 20, on: -60, off: a - 50, w: 10, s: [[-60, a - 50]] }])) } }), g = l => streak(items(nights(l)), 'goal'), run = (n, a = 480, from = 0) => Array.from({ length: n }, (_, i) => [from - i, a]);
test('streak: nights at their goal; one short, one missing, one not in yet', () => {
  assert.equal(g(run(20)).n, 20); assert.equal(g([...run(3), [-3, 300], ...run(10, 480, -4)]).n, 3, 'a short night'); assert.equal(g([...run(3), ...run(10, 480, -4)]).n, 3, 'a night not on file'); assert.equal(g(run(6, 480, -1)).n, 6, 'last night may still come'); const zero = g([[0, 300], ...run(9, 480, -1)]); assert.deepEqual([zero.n, zero.day], [0, addDays(TODAY, -1)]); assert.equal(g(run(6, 480, -2)), undefined, 'nothing on file for two nights: nothing said');
});
test('streak: months, from Ladder’s log, or from savings that grew when the log is empty', () => {
  const l = (...m) => { const s = only('ladder'); s.ladder.log = m.map((x, i) => ({ id: 'l' + i, d: x + '-02', amt: 500 })); return s; }, p = (...m) => { const x = streak(items(l(...m)), 'putin'); return [x.n, x.month]; };
  assert.deepEqual(p('2026-06', '2026-05', '2026-04'), [3, '2026-06']); assert.deepEqual(p('2026-05', '2026-04'), [2, '2026-05'], 'this month is not over'); assert.deepEqual(p('2026-06', '2026-04'), [1, '2026-06'], 'a month without'); assert.deepEqual(p('2026-04', '2026-03'), [0, '2026-04']); assert.deepEqual(p('2026-01', '2025-12', '2026-02', '2026-03', '2026-04', '2026-05'), [6, '2026-05'], 'across the new year');
  const s = h => { const x = only('safety-net'); x['safety-net'].history.DE = Object.fromEntries(Object.entries(h).map(([m, c]) => ['2026-' + m, { s: 64, c }])); return x; }, q = h => { const x = streak(items(s(h)), 'grew'); return x && [x.n, x.month]; };
  assert.deepEqual(q({ '03': 1000, '04': 1500, '05': 2000, '06': 2500 }), [3, '2026-06']); assert.deepEqual(q({ '04': 1500, '05': 2000, '06': 2000 }), [1, '2026-05']); assert.deepEqual(q({ '04': 2500, '05': 2000, '06': 1000 }), [0, null]); assert.equal(q({ '06': 2000 }), undefined, 'one month says nothing'); assert.deepEqual(q({ '03': 1000, '05': 2000, '06': 2500 }), [1, '2026-06'], 'a month without a snapshot');
  const both = { ...s({ '05': 2000, '06': 2500 }), ...l('2026-06') }; assert.deepEqual(around(items(both)).streaks.map(x => x.id), ['putin']);
});

/* ---- flags ---- */
/* a cut of 0.5 % a week from 90 kg, and a weight that moves by `week` kg a week in the last two weeks */
const cut = (weeks, o = {}) => { const logs = {}; let kg = 90; for (let i = 34; i >= 0; i--) { logs[addDays(TODAY, -i)] = { w: +kg.toFixed(3) }; kg += (i > 14 ? -.45 : i > 7 ? weeks[0] : weeks[1]) / 7; } return { forge: { profile: { units: 'metric' }, prs: [], safety: {}, logs, plan: { mode: 'cut', ratePct: .5, applied: addDays(TODAY, -34) }, ...o } }; };
test('flag: weight off the planned pace two weeks running, with the numbers and the window', () => {
  assert.match(flags(cut([.4, .4])), /^\|Weight trend \+0\.\d kg over 14 days to 17 Jun vs planned −0\.9\|$/); assert.match(flags(cut([-1.6, -1.6])), /Weight trend −\d\.\d kg over 14 days to 17 Jun vs planned −0\.9/, 'too fast is off as well'); assert.equal(flags(cut([-.45, -.45])), '', 'on the pace');
  assert.equal(forge.PACE_TOL(-.45), .4 * .45); assert.equal(forge.PACE_TOL(-.2), .15); S.lang = 'fr'; assert.match(flags(cut([.4, .4])), /Tendance du poids \+0,\d kg sur 14 jours au 17 juin, prévu −0,9/); S.lang = 'en';
});
test('flag: the tolerance, one week alone, two weeks that disagree', () => {
  const at = xs => xs.map(([ago, trend]) => ({ date: addDays(TODAY, -ago), trend })), P = { plan: { mode: 'cut', ratePct: .5, applied: addDays(TODAY, -30) } }, f = (a, b, s = P) => forge.offPace(s, at([[14, 100], [7, 100 + a], [0, 100 + a + b]]), TODAY);   // planned −0.5 a week, tolerance 0.2
  assert.equal(f(-.31, -.31), null, 'inside'); assert.ok(f(-.29, -.29), 'outside'); assert.equal(f(-.69, -.69), null); assert.ok(f(-.72, -.72)); assert.equal(f(0, -.5), null, 'one week alone'); assert.equal(f(-.5, 0), null); assert.equal(f(0, -1), null, 'one too slow, one too fast'); const x = f(.2, .2); assert.ok(Math.abs(x.d - .4) < 1e-9 && Math.abs(x.planned + 1.001) < 1e-9 && x.days === 14);
  assert.equal(forge.offPace(P, at([[14, 100], [0, 101]]), TODAY), null, 'no weighing in between'); assert.equal(forge.offPace(P, at([[18, 100], [11, 101], [4, 102]]), TODAY), null, 'last weighing too old'); assert.ok(forge.offPace(P, at([[17, 100], [10, 101], [3, 102]]), TODAY));
  for (const plan of [{ mode: 'bulk' }, { mode: null }, { ratePct: null }, { ratePct: 'x' }, { applied: null }, { applied: addDays(TODAY, -13) }]) assert.equal(f(1, 1, { plan: { ...P.plan, ...plan } }), null, JSON.stringify(plan)); assert.ok(f(1, 1, { plan: { ...P.plan, applied: addDays(TODAY, -14) } })); assert.equal(f(1, 1, { ...P, safety: { med: true } }), null, 'Forge plans no loss then');
});
test('flag: sleep debt from 50 minutes a night under the stored target', () => {
  const d = (a, t, from = 0) => flags(nights(run(14, a, from), t)); assert.equal(nocturne.DEBT_FLAG, 50); assert.match(d(430, 480), /^\|Sleep debt over the 14 nights to 17 Jun \(14 on file, recent ones count more\): 50 min a night under the 8 h 00 target\|$/); assert.equal(d(431, 480), ''); assert.equal(d(500, 480), '');
  for (const t of [null, undefined, 'x', 0]) assert.equal(flags({ nocturne: { ...nights(run(14, 300)).nocturne, target: t } }), '', 'no stored target, no flag'); assert.match(d(400, 480, -3), /to 14 Jun/); assert.equal(d(400, 480, -4), '', 'too old'); assert.equal(flags(nights(run(4, 300))), '', 'too few nights for Nocturne');
});
test('flag: savings under the stored monthly amount', () => {
  const l = (amts, o = {}) => { const s = only('ladder'); s.ladder = { ...s.ladder, ...o, log: amts.map(([m, amt], i) => ({ id: 'l' + i, d: `2026-${m}-02`, amt })) }; return s; };
  assert.match(flags(l([['04', 998], ['05', 1000]])), /^\|Savings €999 a month on average, Apr 2026 to May 2026, vs planned €1,000\|$/); assert.equal(flags(l([['04', 999], ['05', 1000]])), '', 'the same in whole euros'); assert.match(flags(l([['03', 1000], ['05', 500]])), /Savings €500 a month on average, Mar 2026 to May 2026, vs planned €1,000/, 'a month without counts as 0'); assert.equal(flags(l([['04', 1000], ['05', 1000]])), ''); assert.equal(flags(l([['04', 700], ['05', 1300]])), ''); assert.equal(flags(l([['05', 100]])), '', 'one month is no pace yet'); assert.equal(flags(l([])), '');
  for (const monthly of [0, null, 'x']) assert.equal(flags(l([['04', 1], ['05', 1]], { monthly })), '', 'no stored amount'); assert.equal(flags(l([['04', 1], ['05', 1]]), NOW, +new Date(2026, 4, 30)), '', 'a copy of last month');
});
test('flags: no advice, no judgement, in either language', () => { const all = { ...cut([.4, .4]), ...nights(run(14, 300)), ladder: { ...states().ladder, log: [{ d: '2026-04-02', amt: 1 }, { d: '2026-05-02', amt: 1 }] } }; for (const l of ['en', 'fr']) { S.lang = l; const f = flags(all); assert.equal(f.split('|').length - 2, 3); assert.doesNotMatch(f, /should|try|must|too |good|bad|well|careful|devriez|essaye|trop|bien|mal |attention|!/i); } S.lang = 'en'; });

/* ---- countdowns ---- */
const ids = iso => ahead(new Date(iso)).map(d => [d.id, d.n]);
test('countdowns: Berlin’s midnight decides, and a past date is gone', () => {
  assert.deepEqual(ids('2026-12-29T12:00:00Z'), [['review', 89], ['flagship', 92], ['lease', 458]]);
  assert.deepEqual(ids('2027-03-27T22:59:59Z')[0], ['review', 1]); assert.deepEqual(ids('2027-03-27T23:00:00Z')[0], ['review', 0], 'midnight in Berlin'); assert.deepEqual(ids('2027-03-28T21:59:59Z')[0], ['review', 0], 'the clocks changed that day'); assert.deepEqual(ids('2027-03-28T22:00:00Z'), [['flagship', 2], ['review', 90], ['lease', 368]], 'then the next review');
  assert.deepEqual(ids('2027-03-31T21:59:59Z')[0], ['flagship', 0]); assert.ok(!ids('2027-03-31T22:00:00Z').some(x => x[0] === 'flagship')); assert.deepEqual(ids('2027-12-27T12:00:00Z'), [['lease', 95]]); assert.deepEqual(ids('2028-03-31T21:59:59Z'), [['lease', 0]]); assert.deepEqual(ids('2028-03-31T22:00:00Z'), []);
});
test('countdowns: the dates asked for, and how they read', () => {
  assert.deepEqual(DATES.map(d => d.day + (d.at ? ' ' + d.at : '')), ['2027-03-31', '2027-03-28 11:00', '2027-06-27 11:00', '2027-09-26 11:00', '2027-12-26 11:00', '2028-03-31']); const at = iso => plain(countdowns(new Date(iso)).replace(/<\/(b|span)>/g, ' '));
  assert.equal(at('2026-12-29T12:00:00Z'), '|in 89 days Quarterly review 28 Mar 2027, 11:00 Berlin|in 92 days Flagship decision 31 Mar 2027|in 458 days Lease end Mar 2028|'); assert.match(at('2027-03-30T12:00:00Z'), /\|in 1 day Flagship/); assert.match(at('2027-03-31T12:00:00Z'), /\|today Flagship/); assert.equal(countdowns(new Date('2028-04-02')), ''); S.lang = 'fr'; assert.match(at('2026-12-29T12:00:00Z'), /dans 92 jours Décision flagship 31 mars 2027/); S.lang = 'en';
});

/* ---- what must never happen ---- */
test('signed out, checking, or opened offline: no clause, no flag, no streak, even when they are handed over; the dates hold no figure', () => {
  const s = states(), x = items(s, NOW, undefined, { firmament: { streak: { n: 5, last: TODAY } } }); assert.ok(x.length > 6); for (const st of [{ phase: 'out' }, { phase: 'checking' }, { phase: 'unsure' }, { phase: 'out', uid: ADA, rows: { x: 1 } }, { phase: 'in', rows: { x: 1 } }, { phase: 'in', uid: ADA, rows: null, offline: true }]) assert.equal(panel(st, [], TODAY, x), '', JSON.stringify(st)); assert.ok(cold({ phase: 'unsure' }));
  for (const st of [{ phase: 'in', uid: ADA, rows: null }, { phase: 'in', uid: ADA, rows: {}, email: 'a' }]) assert.doesNotMatch(panel(st, [], TODAY, x), /class="(?:brief|flags|streaks)"|kg|slept|<b>\d/); assert.doesNotMatch(countdowns(NOW), /kg|€|slept|href/);
});
test('rubbish in any value: no crash, nothing impossible, and the data stays as it was', () => {
  const RUBBISH = [null, undefined, 'x', -1, 1e9, NaN, [], {}, true, '2026-13-45'], S0 = { ...states(), ladder: { ...states().ladder, log: [{ d: '2026-04-02', amt: 1 }, { d: '2026-05-02', amt: 1 }] } }, bad = []; S0['safety-net'].profiles.DE.monthlySaving = 500; const was = JSON.stringify(S0); items(S0); assert.equal(JSON.stringify(S0), was);
  function* spots(o, path = [], depth = 0) { if (!o || typeof o !== 'object' || depth > 4) return; const ks = Object.keys(o); for (const k of ks.length > 10 ? [ks[0], ...ks.slice(-3)] : ks) { yield [...path, k]; yield* spots(o[k], [...path, k], depth + 1); } }
  for (const app of Object.keys(M)) for (const p of spots(S0[app])) for (const v of RUBBISH) {
    const top = Array.isArray(S0[app]) ? [...S0[app]] : { ...S0[app] }; let o = top; for (const k of p.slice(0, -1)) { o[k] = Array.isArray(o[k]) ? [...o[k]] : { ...o[k] }; o = o[k]; } o[p.at(-1)] = v;
    try { const h = panel({ phase: 'in', uid: ADA, rows: { x: 1 } }, [], TODAY, M[app].more(row(top), NOW, {}, {})); if (/undefined|NaN|Infinity|Invalid|\{\w+\}|\bnull\b/.test(h)) bad.push([app, p.join('.'), String(v), h.match(/.{30}(?:undefined|NaN|Infinity|Invalid|null).{20}/)?.[0]]); } catch (e) { bad.push([app, p.join('.'), String(v), e.message]); }
  }
  assert.deepEqual(bad.slice(0, 5), []);
});
test('rows: of Méridien the streak alone is kept, and it is enough to show something', () => {
  const r = d => sortOut([{ owner: ADA, app: 'meridien', data: d, client_ts: '2026-06-17T08:00:00Z' }], ADA); assert.deepEqual(r(states().meridien).meridien.data, { streak: { n: 12, last: TODAY } }); assert.deepEqual(r({ best: {} }), {});
});
test('every item there can be has its place and its words', () => { const s = { ...states(), ...cut([.4, .4]), ladder: { ...states().ladder, log: [{ d: '2026-04-02', amt: 1 }, { d: '2026-05-02', amt: 1 }] } }; for (const i of items(s, NOW, undefined, { firmament: { streak: { n: 1, last: TODAY } } })) assert.ok({ brief: BRIEF, flag: FLAGS, streak: STREAKS }[i.at].includes(i.id), i.id); });
