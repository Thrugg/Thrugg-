/* Storm engine: stress tests on everything a person owns, and the fortress mix.
   Run with: node --test safety-net/test/*.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const S = require('../js/storm.js');
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const N = (() => {
  const s = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).filter(x => /NETSCORE/.test(x));
  const ctx = {}; ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(s[0], ctx); vm.runInContext(s[1], ctx); return ctx.NETSCORE;
})();
const EX = { grossAnnual: 55000, netMonthly: 3000, essential: 2000, otherIncome: 0, savings: 8000, monthlySaving: 500, age: 35, years: 10, children: 0, deTaxClass: '1', dkMemberYears: 1, seMemberMonths: 12, beCategory: 'isole', taxOverride: null, netBenefitOverride: null };
const flat = (n, v) => Array.from({ length: n }, () => v);

test('Storm: every country of the score has market data, a guarantee, product names and a pension rule', () => {
  for (const c of N.DATA.ORDER) {
    const m = S.market(c);
    assert.ok(m, c);
    assert.equal(m.cur, N.DATA.C[c].cur, `${c} currency`);
    assert.ok(m.dgs > 0 && m.dgsName, `${c} guarantee`);
    assert.ok(isFinite(m.cb) && isFinite(m.inflation) && isFinite(m.yieldInstant), `${c} rates`);
    assert.ok(m.ltu > 0 && m.ltu < 100, `${c} long-term unemployment`);
    for (const k of S.KEYS) assert.ok(m.names[k], `${c} name for ${k}`);
    assert.ok(['none', 'after', 'afterBenefits'].includes(m.locked.rule) && m.locked.text, `${c} pension rule`);
  }
  // guarantees in other currencies sit near the EU's 100,000 € (Norway and the UK are higher by law)
  for (const c of ['CH', 'DK', 'SE', 'PL']) {
    const eur = S.market(c).dgs / N.DATA.FX[S.market(c).cur];
    assert.ok(eur > 90000 && eur < 115000, `${c}: ${eur}`);
  }
  assert.equal(S.market('UK').dgs, 120000);
  assert.equal(S.market('FR').yieldInstant, 1.7);
});

test('Storm: length follows the labour market and the AI exposure, within 1 to 36 months', () => {
  assert.equal(S.stormLength('typical', 'IT', 'very', 6), 6, 'the ordinary job loss is the Good level search');
  assert.equal(S.stormLength('aiburst', 'DE', 'mid', 6), 18, 'Germany is the reference');
  assert.ok(S.stormLength('aiburst', 'IT', 'mid') > S.stormLength('aiburst', 'DE', 'mid'));
  assert.ok(S.stormLength('aiburst', 'DK', 'mid') < S.stormLength('aiburst', 'DE', 'mid'));
  assert.ok(S.stormLength('aishift', 'DE', 'very') > S.stormLength('aishift', 'DE', 'low'));
  assert.equal(S.stormLength('energy', 'DE', 'very'), S.stormLength('energy', 'DE', 'low'), 'AI exposure does not change the energy shock');
  for (const c of N.DATA.ORDER) for (const s of S.STORMS) for (const e of Object.keys(S.EXPOSURE)) {
    const n = S.stormLength(s, c, e, 6); assert.ok(n >= 1 && n <= 36, `${c} ${s.k} ${e}: ${n}`);
  }
  assert.ok(Math.abs(S.meanSearch(27.2) - 9.2) < 0.1);
});

test('Storm: price paths start at the first fall, bottom at the worst month and recover', () => {
  const s = S.STORM.aiburst, p = s.path.equity;
  assert.ok(Math.abs(S.price('equity', 0, s) - (1 - p[0])) < 1e-9);
  assert.ok(Math.abs(S.price('equity', p[2], s) - (1 - p[1])) < 1e-9);
  assert.ok(Math.abs(S.price('equity', p[2] + p[3], s) - 1) < 1e-9);
  assert.ok(Math.abs(S.worst('equity', s, 36) - 0.5) < 1e-9);
  assert.equal(S.price('cash', 7, s), 1);
  assert.ok(S.price('gold', 12, s) > 1, 'gold rises in the AI bubble storm');
  assert.ok(S.price('bonds', 9, S.STORM.energy) < 1, 'bonds fall with shares in an energy shock');
  for (const st of S.STORMS) for (const k of ['equity', 'stocks', 'crypto']) assert.ok(S.worst('stocks', st, 36) <= S.worst('equity', st, 36), `${st.k}: single stocks fall at least as far as the world`);
});

test('Storm run: cash is spent first, shares last, and selling low is counted as a loss', () => {
  const st = S.STORM.aiburst;
  const r = S.run({ storm: st, search: 12, reserves: { current: 1000, instant: 5000, equity: 20000 }, need: flat(60, 1000), income: flat(60, 0) });
  assert.equal(r.drawn.current, 1000);
  assert.equal(r.drawn.instant, 5000);
  assert.ok(Math.abs(r.drawn.equity - 6000) < 1e-6, 'the rest of 12,000 comes from shares');
  assert.equal(r.firstShare, 6);
  assert.ok(r.loss > 0 && r.lossBy.equity === r.loss);
  assert.ok(r.survives && r.runway > 12);
  // all cash: no loss, runway equals months of cash
  const c = S.run({ storm: st, search: 12, reserves: { instant: 9500 }, need: flat(60, 1000), income: flat(60, 0) });
  assert.equal(c.loss, 0);
  assert.ok(Math.abs(c.runway - 9.5) < 1e-9);
  assert.equal(c.survives, false);
  assert.ok(Math.abs(c.shortfall - 2500) < 1e-6);
  // a benefit above the need is saved, so the runway is endless
  const b = S.run({ storm: st, search: 12, reserves: {}, need: flat(60, 1000), income: flat(60, 1200) });
  assert.equal(b.runway, Infinity);
  assert.ok(b.survives);
});

test('Storm run: the surprise bill and severance land in month one; term deposits pay a small penalty', () => {
  const st = S.STORM.typical;
  const a = S.run({ storm: st, search: 6, reserves: { instant: 3000 }, need: flat(60, 0), income: flat(60, 0), shock: 2000, lump: 500 });
  assert.equal(a.drawn.instant, 1500);
  const t = S.run({ storm: st, search: 6, reserves: { term: 1010 }, need: flat(60, 1000), income: flat(60, 0) });
  assert.ok(t.loss > 9 && t.loss < 11);
});

test('Storm run: pension savings open only where the law allows', () => {
  const st = S.STORM.aishift;
  const base = { storm: st, search: 24, reserves: { instant: 12000, locked: 50000 }, need: flat(60, 1000), income: flat(60, 0) };
  const none = S.run({ ...base, locked: S.market('DE').locked });
  assert.equal(none.drawn.locked, 0);
  assert.ok(Math.abs(none.runway - 12) < 1e-9);
  const it = S.run({ ...base, locked: S.market('IT').locked });
  assert.ok(it.drawn.locked > 0 && it.survives, 'Italy: half the fondo pensione after 12 months');
  const fr = S.run({ ...base, locked: S.market('FR').locked, benefitEnd: 18 });
  assert.ok(Math.abs(fr.runway - 12) < 1e-9, 'France: the PER opens only once the benefit has ended');
  const fr2 = S.run({ ...base, locked: S.market('FR').locked, benefitEnd: 10 });
  assert.ok(fr2.survives);
});

test('Storm from a profile: benefits follow the NETSCORE plan, end on time, and a partner in the same sector is hit too', () => {
  const inp = S.fromProfile(N, 'DE', EX, {}, 'aiburst');
  const pl = N.plan('DE', EX);
  assert.ok(Math.abs(inp.benefit[3] - pl.phases[0].net) < pl.phases[0].net * 0.05, 'a full month pays the monthly benefit');
  assert.equal(inp.benefitEnd, 13, '12 months of ALG I, paid 15 days late');
  const total = inp.benefit.reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(total - pl.phases[0].net * 12) < 5, 'nothing is lost to the payment delay');
  const hh = { ...EX, partner: { on: true, grossAnnual: 45000, netMonthly: 2500, age: 32, years: 5, deTaxClass: '1', severance: 0 } };
  const apart = S.fromProfile(N, 'DE', hh, {}, 'aiburst'), same = S.fromProfile(N, 'DE', { ...hh, partner: { ...hh.partner, sameSector: true } }, {}, 'aiburst');
  assert.ok(apart.income[2] > same.income[2], 'the partner’s pay stops in the same-sector storm');
  assert.ok(same.partnerHit && !apart.partnerHit);
  const ord = S.fromProfile(N, 'DE', { ...hh, partner: { ...hh.partner, sameSector: true } }, {}, 'typical');
  assert.equal(ord.partnerHit, false, 'an ordinary job loss hits one person');
  const en = S.fromProfile(N, 'DE', EX, {}, 'energy');
  assert.ok(Math.abs(en.need[0] - 2000 * 1.08) < 1e-9);
});

test('Fortress: pays the storm from cash in time order, respects the guarantee and caps concentration', () => {
  const gaps = flat(30, 1000);
  const f = S.fortress({ reserves: { current: 500, instant: 5000, equity: 100000, stocks: 30000, crypto: 10000 }, gaps, search: 30, E: 2000, shock: 2000, dgs: 100000 });
  const T = f.target;
  assert.equal(T.current, 2000);
  assert.equal(T.current + T.instant, 2000 + 12000 + 12000, 'two years of gaps plus the surprise bill');
  assert.equal(T.bonds, 6000, 'months 25 to 30 in short bonds');
  const W = 145500;
  assert.ok(Math.abs(S.liquid(T) - W) < 1e-6, 'nothing is created or lost');
  assert.ok(T.stocks <= 0.1 * W + 1e-6 && T.crypto <= 0.03 * W + 1e-6);
  assert.ok(T.gold > 0 && T.equity > 0);
  // above the guarantee the excess goes to a money-market fund
  const g = S.fortress({ reserves: { instant: 300000 }, gaps: flat(24, 6000), search: 24, E: 6000, shock: 6000, dgs: 100000 });
  assert.ok(g.target.current + g.target.instant <= 100000 + 1e-6);
  assert.ok(g.target.mmf > 0);
  // too little: everything stays in cash and the shortfall is reported
  const s = S.fortress({ reserves: { instant: 3000, equity: 2000 }, gaps: flat(12, 1000), search: 12, E: 2000, shock: 2000, dgs: 100000 });
  assert.equal(s.target.equity, 0);
  assert.ok(s.short > 0);
});

test('Moves: turn today’s mix into the target without creating money, and applying them all reaches it', () => {
  const now = S.normReserves({ current: 9000, instant: 1000, equity: 40000, stocks: 20000 });
  const target = S.normReserves({ current: 2000, instant: 20000, equity: 42000, stocks: 6000 });
  const mv = S.moves(now, target);
  let r = now; mv.forEach(m => { r = S.applyMove(r, m); });
  for (const k of S.KEYS) assert.ok(Math.abs(r[k] - target[k]) <= 1, k);
  assert.ok(mv.every(m => m.amount > 0 && m.from !== m.to));
  assert.equal(mv.find(m => m.from === 'current').to, 'instant', 'idle current-account cash goes to savings first');
  assert.ok(mv.filter(m => m.kind === 'grow').every(m => S.CASH.includes(m.from)));
});

test('Cash tiers stay in step with the score’s savings figure', () => {
  const r = S.reservesOf({ savings: 8000 });
  assert.equal(r.instant, 8000);
  assert.equal(S.cashOf(S.setCash({ current: 1000, instant: 2000, mmf: 3000 }, 9000)), 9000);
  const down = S.setCash({ current: 1000, instant: 2000, mmf: 3000, equity: 5000 }, 1500);
  assert.equal(S.cashOf(down), 1500);
  assert.equal(down.equity, 5000, 'investments are never touched');
  assert.equal(down.instant, 0);
});

test('Analyse and radar: all five storms for every country, with finite results, and the fortress never does worse', () => {
  const pr = { ...EX, reserves: { current: 3000, instant: 5000, equity: 30000, stocks: 6000, crypto: 2000, locked: 20000 }, exposure: 'high' };
  for (const c of N.DATA.ORDER) {
    const p = N.convertProfile(pr, 'EUR', N.DATA.C[c].cur);
    p.reserves = Object.fromEntries(Object.entries(pr.reserves).map(([k, v]) => [k, v * N.DATA.FX[N.DATA.C[c].cur]]));
    const all = S.radar(N, c, p, {});
    assert.equal(all.length, 5);
    for (const a of all) {
      assert.ok(a.search >= 1 && a.search <= 36, `${c} ${a.storm.k}`);
      assert.ok(isFinite(a.now.loss) && a.now.loss >= 0);
      assert.ok(a.after.loss <= a.now.loss + 1, `${c} ${a.storm.k}: fortress loss ${a.after.loss} vs ${a.now.loss}`);
      const rw = x => Math.min(a.search, x.runway);
      assert.ok(rw(a.after) >= rw(a.now) - 0.05, `${c} ${a.storm.k}: fortress runway ${a.after.runway} vs ${a.now.runway}`);
      assert.ok(a.after.survives || !a.now.survives, `${c} ${a.storm.k}`);
    }
    const fmt = x => String(Math.round(x));
    const ins = S.insights({ a: all[3], all, pr: p, fmt, E: p.essential });
    assert.ok(ins.length > 0 && ins.every(i => i.t && i.tone), c);
  }
});

test('Insights: idle cash, the guarantee and concentration each come with a one-tap move', () => {
  const pr = { ...EX, essential: 2000, reserves: { current: 15000, instant: 110000, stocks: 70000, equity: 60000 }, exposure: 'mid' };
  const all = S.radar(N, 'DE', pr, {});
  const ins = S.insights({ a: all[3], all, pr, fmt: x => String(Math.round(x)), E: 2000 });
  const by = Object.fromEntries(ins.map(i => [i.k, i]));
  assert.equal(by.idle.act.move.from, 'current');
  assert.equal(by.dgs.act.move.to, 'mmf');
  assert.equal(by.stocks.act.move.to, 'equity');
  assert.ok(by.extra, 'more cash than the longest storm needs');
  for (const i of ins) if (i.act && i.act.move) assert.ok(i.act.move.amount > 0, i.k);
});

test('Converting a profile to another country converts what you own too', () => {
  const p = N.convertProfile({ ...EX, reserves: { instant: 10000, equity: 20000 } }, 'EUR', 'CHF');
  assert.equal(p.reserves.instant, Math.round(10000 * N.DATA.FX.CHF));
  assert.equal(p.reserves.equity, Math.round(20000 * N.DATA.FX.CHF));
});
