/* Checks for the concierge, the member card, the journal and the posters, on invented hotels. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { concierge, member, journal, featured, countryOf, ESCAPE_MIN } from '../js/concierge.js';
import { poster, scene, monogram, hash } from '../js/poster.js';
import { t, setLang, keys } from '../js/i18n.js';

const munich = { name: 'Munich', lat: 48.1372, lon: 11.5755 };
const B = [250, 450, 800, 1500];
const H = (o) => ({ id: o.name, place: '', lat: null, lon: null, status: 'wish', ref: 0, has: {}, x: {}, nights: 0, paid: 0, from: '', ...o });
const town = H({ name: 'Town Palace', place: 'Munich, Germany', lat: 48.14, lon: 11.56, ref: 300 });
const lake = H({ name: 'Lake Sanctuary', place: 'Lucerne, Switzerland', lat: 46.99, lon: 8.38, ref: 1300 });
const peak = H({ name: 'Peak Legend', place: 'Valais, Switzerland', lat: 46.31, lon: 7.47, ref: 1700 });
const city = H({ name: 'City Maison', place: 'Prague, Czechia', lat: 50.08, lon: 14.43, ref: 220, status: 'stayed', from: '2026-03-13', nights: 2, paid: 195, x: { room: 4, service: 4, food: 3, spa: 3, pool: 3 } });
const opera = H({ name: 'Opera House', place: 'Salzburg, Austria', lat: 47.8, lon: 13.04, ref: 520, status: 'stayed', from: '2026-06-05', nights: 1, paid: 480, x: { room: 5, service: 5, food: 5, spa: 3, pool: 3 } });
const ctx = { bands: B, weights: {}, home: munich, today: '2026-12-07' };

test('the next escape leaves home: a hotel in the home town is skipped for one at least 45 minutes away', () => {
  const lines = concierge([town, lake, peak, city, opera], ctx), esc = lines.find(l => l.k.startsWith('escape'));
  assert.equal(esc.v.name, 'Lake Sanctuary'); assert.ok(esc.v.min >= ESCAPE_MIN);
  assert.equal(featured([town, lake, city], ctx).h.name, 'Lake Sanctuary');
  assert.equal(concierge([town], ctx).find(l => l.k.startsWith('escape')).v.name, 'Town Palace', 'with nothing further, the nearest still counts');
});

test('hikes nearby turn the escape line into its richer form', () => {
  const lines = concierge([lake, city], { ...ctx, near: h => h.name === 'Lake Sanctuary' ? 4 : 0 });
  const e = lines.find(l => l.k === 'escapeHikes'); assert.ok(e); assert.equal(e.v.hk, 4); assert.deepEqual(e.act, { act: 'open', id: 'Lake Sanctuary' });
});

test('six months since the last stay, a grade not yet unlocked, the best value: each line carries one tap, four at most', () => {
  const lines = concierge([town, lake, peak, city, opera], ctx);
  assert.ok(lines.length <= 4);
  const since = lines.find(l => l.k === 'since'); assert.equal(since.v.name, 'Opera House'); assert.equal(since.v.m, 6);
  const best = lines.find(l => l.k === 'best'); assert.equal(best.v.name, 'City Maison');
  for (const l of lines) assert.ok(l.act && l.act.act, l.k);
  const ranks = lines.map(l => l.rank); assert.deepEqual(ranks, [...ranks].sort((a, b) => b - a));
});

test('the summit names the closest grade-IV hotel when the escape is a different one', () => {
  const near4 = H({ name: 'Near Four', lat: 47.4, lon: 11.0, ref: 1000 });
  const lines = concierge([H({ name: 'Close Two', lat: 47.9, lon: 12.2, ref: 300 }), near4, city], ctx);
  const s = lines.find(l => l.k === 'summit'); assert.equal(s.v.g, 4); assert.equal(s.v.name, 'Near Four');
});

test('a stay ahead counts down, and leads', () => {
  const soon = H({ name: 'Soon Hotel', lat: 47, lon: 11, ref: 900, status: 'stayed', from: '2026-12-19', nights: 2 });
  const lines = concierge([soon, lake, city], ctx);
  assert.equal(lines[0].k, 'soon'); assert.equal(lines[0].v.d, 12);
  assert.equal(concierge([{ ...soon, from: '2026-12-08' }], ctx)[0].k, 'soonTomorrow');
  assert.equal(featured([soon, lake], ctx).why, 'soon');
  assert.ok(!lines.some(l => l.k === 'since'), 'no nudge while a stay is booked');
});

test('missing scores and the criterion that keeps falling short', () => {
  const bare = H({ name: 'Bare', status: 'stayed', from: '2026-10-01', ref: 400 });
  const l1 = concierge([bare, city, opera], ctx).find(l => l.k === 'unscored'); assert.equal(l1.v.n, 1); assert.deepEqual(l1.act, { act: 'edit', id: 'Bare' });
  const w = concierge([city, opera], ctx).find(l => l.k === 'weak'); assert.ok(w); assert.ok(['spa', 'pool'].includes(w.v.c)); assert.equal(w.v.a, 3);
});

test('an empty atlas asks for a first hotel; an atlas of stays only asks for a wish', () => {
  assert.equal(concierge([], ctx)[0].k, 'empty');
  assert.ok(concierge([city, opera], ctx).some(l => l.k === 'noWish'));
});

test('the member card adds up nights, countries and grades unlocked, and ignores stays still ahead', () => {
  const m = member([town, city, opera, H({ name: 'Later', place: 'Rome, Italy', ref: 2000, status: 'stayed', from: '2027-02-01', nights: 3 })], B, {}, '2026-12-07');
  assert.equal(m.nights, 3); assert.equal(m.stays, 2); assert.deepEqual(m.grades, [true, false, true, false, false]); assert.equal(m.unlocked, 2); assert.equal(m.top, 3);
  assert.equal(m.since, '2026'); assert.equal(m.memorable, 1);
  assert.equal(countryOf({ place: 'Salzburg, Austria' }), 'Austria'); assert.equal(countryOf({ place: 'Salzburg' }), '');
});

test('the journal lists every stay, earlier ones included, newest first', () => {
  const twice = { ...opera, past: [{ from: '2025-08-01', nights: 2, paid: 400, x: { room: 4 } }] };
  const j = journal([city, twice], B, {});
  assert.deepEqual(j.map(s => s.from), ['2026-06-05', '2026-03-13', '2025-08-01']);
  assert.equal(j[0].memorable, true); assert.equal(j[2].e, 80);
});

test('posters: the same hotel draws the same poster, the scene follows the pin, the monogram skips filler words', () => {
  assert.equal(poster(lake, 4), poster(lake, 4)); assert.notEqual(poster(lake, 4), poster(peak, 4));
  assert.match(poster(lake, 4), /^<svg class="poster" viewBox="0 0 400 260"/);
  assert.match(poster(lake, 4, { tall: 100 }), /viewBox="0 -100 400 360"/);
  assert.equal(scene(lake), 'alps'); assert.equal(scene(city), 'city'); assert.equal(scene({ lat: 43.55, lon: 7.12 }), 'sea'); assert.equal(scene({ lat: null, lon: null }), 'city');
  assert.equal(monogram('Hotel Sacher Salzburg'), 'SS'); assert.equal(monogram('The Grand'), 'TG'); assert.equal(monogram(''), '★');
  assert.equal(hash('a'), hash('a'));
  for (let g = 0; g <= 5; g++) assert.ok(!/NaN|undefined/.test(poster(city, g)), 'grade ' + g);
  assert.ok(!/NaN|undefined/.test(poster({ name: 'Nowhere' }, 3)));
  assert.ok(poster({ name: 'A <b>&' }, 2).includes('A&lt;') || !poster({ name: 'A <b>&' }, 2).includes('<b>&'), 'the name is escaped');
});

test('every concierge line has its words and its action label in both languages', () => {
  const k = keys(); for (const lg of ['en', 'fr']) for (const x of ['soon', 'soonTomorrow', 'escape', 'escapeHikes', 'since', 'summit', 'summitNone', 'unscored', 'best', 'allBelow', 'weak', 'empty', 'noWish']) { assert.ok(k[lg].includes('cc.' + x), lg + ' cc.' + x); assert.ok(k[lg].includes('cca.' + x), lg + ' cca.' + x); }
  setLang('en'); assert.equal(t('st.memorableOf', { n: 1, of: 2 }), '1 of 2 scored stays'); assert.equal(t('cc.since', { m: 1, name: 'X' }).includes('~1 month~ since'), true);
  setLang('fr'); assert.equal(t('hero.soon', { d: 1 }), 'Votre prochain séjour · dans 1 jour'); setLang('en');
});
