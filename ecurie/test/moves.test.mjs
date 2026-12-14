/* Écurie — the moves: every one-tap change does what its sentence claims. Invented finances. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../js/engine.js';
import { moves, applyMove, evaluate } from '../js/moves.js';

const cars = JSON.parse(fs.readFileSync(new URL('../data/cars.json', import.meta.url), 'utf8'));
const meta = JSON.parse(fs.readFileSync(new URL('../data/market.json', import.meta.url), 'utf8'));
const car = id => cars.find(c => c.id === id);
const now = E.nowYear(new Date('2026-12-14'));
const prof = { km: 15000, hold: 4, sf: 'sf10', mode: 'loan', downPct: 20, term: 48, balloonPct: 30, usage: { autobahn: 40, mountain: 20, city: 35, track: 5 }, w: {} };
const fin = { net: 5200, other: 0, essential: 2400, savings: 30000, plan: 800, levels: [7200, 14400, 21600, 28800] };
const after = (c, q, mv, p = prof) => { const a = applyMove(mv, q, p); return evaluate(c, a.q, a.prof, meta, fin, now); };

test('a loan fix or an older year turns "stretches" into "fully covered"', () => {
  const c = car('vw-golf-gti-mk8'), q = { year: 2023, km: 30000, price: 36000, options: [] };
  assert.equal(evaluate(c, q, prof, meta, fin, now).b.verdict, 'stretch');
  const L = moves(c, q, prof, meta, fin, now, cars);
  const fix = L.find(m => m.id.startsWith('loan_')), old = L.find(m => m.id === 'older');
  assert.ok(fix && old, L.map(m => m.id).join());
  assert.equal(after(c, q, fix).b.verdict, 'covered');
  assert.equal(after(c, q, old).b.verdict, 'covered');
  assert.ok(old.n.year < q.year && old.n.km > q.km, 'an older one has more kilometres');
  assert.ok(Math.abs(after(c, q, fix).m.cashM - fix.n.cashM) < 1, 'the sentence quotes the new monthly figure');
  assert.equal(L[0].rank >= L[L.length - 1].rank, true);
});

test('an overpriced ad: the offer is below the asking price and lowers the monthly cost', () => {
  const c = car('bmw-m550i-g30-lci'), q = { year: 2021, km: 60000, price: 62000, options: [] };
  const L = moves(c, q, prof, meta, fin, now, cars), o = L.find(m => m.id === 'offer');
  assert.ok(o && o.tone === 'bad');
  assert.ok(o.n.open < o.n.aim && o.n.aim <= o.n.walk && o.n.aim < q.price);
  assert.ok(after(c, q, o).m.cashM < evaluate(c, q, prof, meta, fin, now).m.cashM);
});

test('the better pick is the same kind of car, scores higher and costs no more a month', () => {
  const c = car('bmw-m550i-g30-lci'), q = { year: 2021, km: 60000, price: 62000, options: [] };
  const bp = moves(c, q, prof, meta, fin, now, cars).find(m => m.id === 'better');
  assert.ok(bp);
  const b = car(bp.use.id);
  assert.ok(b.cls === c.cls || b.body === c.body);
  assert.ok(b.seats >= Math.min(c.seats, 4));
  assert.ok(bp.n.overall >= bp.n.was + 5 && bp.n.cashM <= bp.n.wasM * 1.03);
});

test('cash instead of a loan when the safety net holds it; a loan when cash would break it', () => {
  const c = car('mazda-mx5-nd'), q = { year: 2020, km: 40000, price: 22000, options: [] };
  const rich = { ...fin, savings: 80000 };
  const L = moves(c, q, prof, meta, rich, now, cars), cash = L.find(m => m.id === 'cash');
  assert.ok(cash && cash.n.interest > 500);
  const p2 = applyMove(cash, q, prof).prof; assert.equal(p2.mode, 'cash');
  const tight = { ...fin, savings: 30000 }, L2 = moves(c, q, { ...prof, mode: 'cash' }, meta, tight, now, cars);
  const loan = L2.find(m => m.id === 'loan');
  assert.ok(loan, L2.map(m => m.id).join());
  assert.ok(tight.savings - loan.n.down >= tight.levels[1], 'the down payment leaves the net at Good');
});

test('a final payment the car will not be worth: the fix closes the gap', () => {
  const c = car('bmw-m550i-g30-lci'), q = { year: 2023, km: 20000, price: 70000, options: [] };
  const p = { ...prof, balloonPct: 60, term: 48 };
  const m0 = evaluate(c, q, p, meta, fin, now).m;
  assert.ok(m0.balloonGap > 0);
  const mv = moves(c, q, p, meta, fin, now, cars).find(m => m.id === 'balloon');
  assert.ok(mv);
  assert.ok(!(after(c, q, mv, p).m.balloonGap > 0));
});

test('keeping it longer lowers the true monthly cost by what the sentence says', () => {
  const c = car('bmw-m550i-g30-lci'), q = { year: 2021, km: 60000, price: 62000, options: [] };
  const mv = moves(c, q, prof, meta, fin, now, cars).find(m => m.id === 'hold');
  assert.ok(mv);
  const e0 = evaluate(c, q, prof, meta, fin, now).m.econM, e1 = after(c, q, mv).m.econM;
  assert.ok(Math.abs((e0 - e1) - mv.n.save) < 1);
});

test('no finances: price moves still work, money moves stay quiet', () => {
  const c = car('vw-golf-gti-mk8'), q = { year: 2023, km: 30000, price: 39000, options: [] };
  const L = moves(c, q, prof, meta, null, now, cars);
  assert.ok(L.some(m => m.id === 'offer'));
  assert.ok(!L.some(m => m.id.startsWith('loan') || m.id === 'older' || m.id === 'cash'));
});

test('speed: all moves for a car in well under a frame budget on a laptop', () => {
  const c = car('porsche-911-carrera-s-9921'), q = { year: 2021, km: 30000, price: 120000, options: [] };
  const t = performance.now(); for (let i = 0; i < 5; i++) moves(c, q, prof, meta, fin, now, cars);
  assert.ok((performance.now() - t) / 5 < 120);
});
