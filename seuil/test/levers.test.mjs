/* Checks for the levers (what would change the answer), the simulated futures and number reading.
   Run with: node --test seuil/test/*.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate, analyse, monteCarlo, breakEven, HORIZON } from '../js/engine.js';
import { PACKS, PACK_ORDER } from '../js/packs.js';
import { levers, fairPrice, fairRate, fairRent, bestDown, roundPrice } from '../js/levers.js';
import { fan } from '../js/charts.js';
import { dec } from '../js/dec.js';
import { t, setLang } from '../js/i18n.js';

const base = (pack, o = {}) => ({ pack, region: PACKS[pack].region || null, cur: PACKS[pack].cur, mode: 'total', sqm: 70, price: 500000, rent: 1500, down: 100000, reno: 0, rate: PACKS[pack].rate, term: PACKS[pack].term, stay: 10, gPrice: 2, gRent: 2, ret: 5, ov: {}, ...o });
const advAt = (l, y) => simulate(l).rows[y].adv;
/* a spread of places: renting clearly ahead, close, buying clearly ahead, per m² */
const cases = PACK_ORDER.flatMap(k => [base(k), base(k, { rent: 2400 }), base(k, { rent: 900, stay: 6 }), base(k, { mode: 'sqm', price: 7000, rent: 21, stay: 12 }), base(k, { down: null, gPrice: 4, gRent: 1, ret: 8.5, stay: 15 })]);

test('fair price, rate and rent each bring the two sides level at the stay', () => {
  for (const l of cases) {
    const stay = l.stay, scale = l.mode === 'sqm' ? l.sqm : 1;
    const p = fairPrice(l, stay);
    if (p !== null) assert.ok(Math.abs(advAt({ ...l, price: p }, stay)) < 50, `${l.pack} price ${p}: ${advAt({ ...l, price: p }, stay)}`);
    const r = fairRate(l, stay);
    if (r !== null) assert.ok(Math.abs(advAt({ ...l, rate: r }, stay)) < 50, `${l.pack} rate ${r}`);
    const m = fairRent(l, stay);
    if (m !== null) assert.ok(Math.abs(advAt({ ...l, rent: m }, stay)) < 50 * scale, `${l.pack} rent ${m}`);
  }
});

test('every lever with a one-tap change does what its sentence claims', () => {
  let seen = new Set();
  for (const l of cases) {
    const a = analyse(l);
    for (const x of levers(l, a)) {
      seen.add(x.id);
      if (!x.patch) continue;
      const after = { ...l, ...x.patch }, b = analyse(after);
      if (x.id === 'stay') { assert.equal(after.stay, a.be); assert.ok(b.at.adv >= 0, 'buying ahead at the new stay'); }
      if (x.id === 'price') assert.ok(b.at.adv >= 0, `${l.pack}: at ${x.patch.price} buying wins (${b.at.adv})`);
      if (x.id === 'rate') assert.ok(b.at.adv >= 0, `${l.pack}: at ${x.patch.rate} % buying wins (${b.at.adv})`);
      if (x.id === 'downMore' || x.id === 'downLess') assert.ok(Math.abs(b.at.adv - a.at.adv - x.v.gain) < 1, 'the gain is what the deposit change gives');
      if (x.id === 'minDown') assert.equal(after.down, null);
      if (x.id === 'growthGap') assert.equal(after.gPrice, l.gRent);
      if (x.id === 'renew') { assert.equal(after.fixYears, 10); assert.ok(Math.abs(after.rate2 - l.rate - 1) < 1e-9); assert.equal(breakEven(simulate(after).rows), x.v.be2); }
    }
  }
  for (const id of ['stay', 'price', 'rate', 'priceRoom', 'renew', 'ratioHigh', 'rentLevel']) assert.ok(seen.has(id), 'some case shows ' + id);
});

test('the margins on the winning side hold: up to that price and that rate buying still wins', () => {
  for (const l of cases) {
    const a = analyse(l);
    for (const x of levers(l, a)) {
      if (x.id === 'priceRoom') assert.ok(advAt({ ...l, price: x.v.price }, l.stay) >= 0);
      if (x.id === 'rateRoom' || x.id === 'rateThin') assert.ok(advAt({ ...l, rate: x.v.rate }, l.stay) >= 0);
    }
  }
});

test('levers never contradict the answer: winning-side levers only when buying is ahead, and the reverse', () => {
  const buySide = new Set(['priceRoom', 'rateRoom', 'rateThin']), rentSide = new Set(['stay', 'price', 'priceFar', 'rate', 'rateFar', 'rateNone', 'rentLevel', 'ratioHigh']);
  for (const l of cases) {
    const a = analyse(l), ahead = a.at.adv >= 0;
    for (const x of levers(l, a)) {
      if (buySide.has(x.id)) assert.ok(ahead, x.id + ' shown while renting is ahead');
      if (rentSide.has(x.id)) assert.ok(!ahead, x.id + ' shown while buying is ahead');
    }
  }
});

test('the deposit lever picks the best of the usual shares, never below the lender minimum', () => {
  const l = base('DE', { rate: 6, ret: 3 });
  const b = bestDown(l, 10);
  assert.ok(b.share >= PACKS.DE.minDown);
  assert.equal(b.share, 50, 'an expensive loan and a poor return: put the most down');
  const c = bestDown(base('DE', { rate: 1, ret: 9 }), 10);
  assert.equal(c.share, PACKS.DE.minDown, 'a cheap loan and a strong return: the minimum');
});

test('rounding a price keeps the claim true: down to thousands, or tens per m²', () => {
  assert.equal(roundPrice(384799, false), 384000);
  assert.equal(roundPrice(65432, false), 65400);
  assert.equal(roundPrice(7019.9, true), 7010);
});

test('every lever has its sentence in English and French, and a button where it offers one', () => {
  for (const lg of ['en', 'fr']) {
    setLang(lg);
    for (const l of cases) for (const x of levers(l, analyse(l))) {
      for (const part of ['t', 'b']) assert.notEqual(t(`lv.${x.id}.${part}`), `lv.${x.id}.${part}`, `${lg} ${x.id}.${part}`);
      if (x.patch || x.act) assert.notEqual(t(`lv.${x.id}.btn`), `lv.${x.id}.btn`, `${lg} ${x.id}.btn`);
    }
  }
  setLang('en');
});

test('the simulated futures: same inputs, same answer; the drawn years are the ones summarised', () => {
  const l = base('FR');
  const a = monteCarlo(l), b = monteCarlo(l);
  assert.deepEqual(a, b);
  assert.equal(a.bes.length, a.n);
  for (let i = 1; i < a.bes.length; i++) assert.ok(a.bes[i] >= a.bes[i - 1]);
  assert.equal(a.never, a.bes.filter(v => v > HORIZON).length / a.n);
  /* the chart shows every draw once */
  const svg = fan(a.bes, { w: 360, stay: a.stay, L: { aria: 'x', later: 'later', year: 'Year', stay: 'stay' } });
  const total = [...svg.matchAll(/<title>[^<]*: (\d+)<\/title>/g)].reduce((s, m) => s + Number(m[1]), 0);
  assert.equal(total, a.n);
});

test('typed numbers: comma or point, spaces between thousands, half-typed input waits', () => {
  assert.equal(dec('3,85'), 3.85);
  assert.equal(dec('3.85'), 3.85);
  assert.equal(dec('615 000'), 615000);
  assert.equal(dec('615 000'), 615000);
  assert.equal(dec("1'250'000"), 1250000);
  assert.ok(Number.isNaN(dec('')));
  assert.ok(Number.isNaN(dec('-')));
  assert.ok(Number.isNaN(dec('abc')));
});
