/* Hub — the discoveries of the day. node --test hub/test/daily.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as D from '../js/daily.js';
import { lorePick, countryPick } from '../js/ui.js';
import { S } from '../js/store.js';
const json = p => JSON.parse(readFileSync(new URL('../../' + p, import.meta.url), 'utf8')), IX = json('firmament/data/index.json'), CR = json('firmament/data/creatures.json'), CO = json('meridien/data/countries.json');
const plus = (iso, n) => new Date(Date.parse(iso + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);

test('the same day gives the same two, whatever the hour, and whoever asks', () => {
  const hours = [...Array(24)].map((_, h) => new Date(Date.UTC(2026, 11, 27, 23 + h, 30))), days = new Set(hours.map(h => D.berlinDay(h))); assert.deepEqual([...days], ['2026-12-28']);
  assert.equal(new Set(hours.map(h => D.loreOf(D.berlinDay(h), IX, CR))).size, 1); assert.equal(new Set(hours.map(h => D.countryOf(D.berlinDay(h), CO))).size, 1);
});
test('no chance and no clock in the choice', () => { const src = readFileSync(new URL('../js/daily.js', import.meta.url), 'utf8'); assert.doesNotMatch(src, /Math\.random|crypto|Date\.now/); for (let i = 0; i < 30; i++) assert.equal(D.pick(['a', 'b', 'c', 'd'], 's', plus('2026-01-01', i)), D.pick(['a', 'b', 'c', 'd'], 's', plus('2026-01-01', i))); });
test('it changes at midnight in Berlin, winter and summer', () => {
  assert.equal(D.berlinDay(new Date('2026-12-28T22:59:59Z')), '2026-12-28'); assert.equal(D.berlinDay(new Date('2026-12-28T23:00:00Z')), '2026-12-29'); assert.equal(D.berlinDay(new Date('2026-07-01T21:59:59Z')), '2026-07-01'); assert.equal(D.berlinDay(new Date('2026-07-01T22:00:00Z')), '2026-07-02');
  for (const [at, ms] of [['2026-12-28T22:00:00Z', 36e5], ['2026-03-28T23:00:00Z', 23 * 36e5], ['2026-10-24T22:00:00Z', 25 * 36e5]]) assert.equal(D.untilMidnight(new Date(at)), ms, at);   // the days of 23 and of 25 hours
});
test('every entry has its day before one comes back, and never two days running', () => {
  for (const [ids, salt] of [[D.loreIds(IX, CR), 'firmament'], [D.countryIds(CO), 'meridien']]) { const n = ids.length, r = Math.ceil(D.dayNo('2026-06-01') / n) * n, day = i => new Date((r + i) * 864e5).toISOString().slice(0, 10), seq = [...Array(3 * n)].map((_, i) => D.pick(ids, salt, day(i))); for (let k = 0; k < 3; k++) assert.equal(new Set(seq.slice(k * n, k * n + n)).size, n); seq.forEach((x, i) => i && assert.notEqual(x, seq[i - 1])); }
  assert.equal(D.countryIds(CO).length, 195); assert.equal(D.loreIds(IX, CR).length, IX.traditions.length + CR.creatures.length);
});
test('known dates, so that a change of the formula cannot pass unnoticed', () => { assert.equal(D.hash('hub'), D.hash('hub')); assert.equal(D.countryOf('2026-12-28', CO), 'URY'); assert.equal(D.loreOf('2026-12-28', IX, CR), 'c=caleuche'); });
test('every possible entry makes a complete card that points at its entry', () => {
  for (const lang of ['en', 'fr']) { S.lang = lang;
    for (const key of D.loreIds(IX, CR)) { const id = key.slice(2), e = key[0] === 't' ? json(`firmament/data/traditions/${id}.json`) : CR.creatures.find(c => c.id === id), c = D.loreCard(key, e, true), h = lorePick(c); assert.ok(h.includes(`href="../firmament/#${key}"`), key); assert.doesNotMatch(h, /undefined|NaN|null/, key); assert.ok(c.at.every(Number.isFinite) && Math.abs(c.at[0]) <= 180 && Math.abs(c.at[1]) <= 90, key); }
    for (const id of D.countryIds(CO)) { const c = D.countryCard(CO.rows.find(r => r.id === id)), h = countryPick(c); assert.ok(h.includes(`href="../meridien/#c=${id}"`), id); assert.doesNotMatch(h, /undefined|NaN|null/, id); assert.ok(c.at.every(Number.isFinite), id); assert.ok(c.flag !== null, id); } }
  assert.ok(existsSync(new URL('../../meridien/img/flags.webp', import.meta.url)));
});
test('without the data: a word, not a crash', () => { S.lang = 'en'; assert.match(lorePick(null), /comes back with the connection/); assert.match(countryPick(null), /comes back with the connection/); });
