/* Écurie — moves: what would make this car a better deal for you, each one a change you can make with one tap.
   Pure functions on top of engine.js. Every move carries the numbers its sentence uses and a patch (to the typed car
   or to the profile) whose effect the tests check: a move that says "fully covered" must give a covered verdict. */
import * as E from './engine.js';

const num = (v, d = 0) => { const x = Number(v); return isFinite(x) ? x : d; };
const r100 = v => Math.round(v / 100) * 100;
const with_ = (o, p) => ({ ...o, ...p });

/* one full evaluation: the scores, the monthly picture and the burden for a typed car and a profile */
export function evaluate(car, q, prof, meta, fin, now) {
  const sc = E.scores(car, q, prof, meta, fin, now);
  return { sc, m: sc.m, b: sc.detail.burden, overall: sc.overall };
}

/* the safety net after paying `out` from savings: at least Good (or three months of essentials without levels) */
function netHolds(fin, out) {
  const s = num(fin.savings) - out;
  if (Array.isArray(fin.levels) && fin.levels[1] > 0) return s >= fin.levels[1];
  return s >= 3 * num(fin.essential);
}

/* the newest model year of this car whose verdict is "covered", the mileage growing at the typical pace */
function olderCovered(car, q, prof, meta, fin, now) {
  const first = car.years ? car.years[0] : q.year - 8;
  for (let k = 1; k <= 8 && q.year - k >= first; k++) {
    const y = q.year - k, km = Math.round((num(q.km) + k * E.KM_PER_YEAR_TYPICAL) / 1000) * 1000;
    const q2 = { ...q, year: y, km, price: null };
    const ev = evaluate(car, q2, prof, meta, fin, now);
    if (ev.b && ev.b.verdict === 'covered') return { year: y, km, price: E.priceCheck(car, q2, now).fair, cashM: ev.m.cashM, ev };
  }
  return null;
}

/* the cheapest change of loan terms that makes the verdict "covered", one setting at a time */
function loanFix(car, q, prof, meta, fin, now, base) {
  const out = [];
  for (const term of [60, 72, 84]) if (term > num(prof.term, 48)) out.push({ prof: { term } });
  for (let d = num(prof.downPct, 20) + 5; d <= 60; d += 5) out.push({ prof: { downPct: d } });
  for (let b = num(prof.balloonPct, 30) + 5; b <= 50; b += 5) out.push({ prof: { balloonPct: b } });
  let best = null;
  for (const c of out) {
    const p2 = with_(prof, c.prof), ev = evaluate(car, q, p2, meta, fin, now);
    if (!ev.b || ev.b.verdict !== 'covered') continue;
    /* the true monthly cost decides; a final payment the car will not be worth is not a fix */
    if (ev.m.balloonGap > 0) continue;
    if (!best || ev.m.econM < best.ev.m.econM) best = { ...c, ev };
  }
  return best;
}

/* the asking price at which this car would be covered (bisection on the price) */
function coveredPrice(car, q, prof, meta, fin, now, hi) {
  const ok = p => { const ev = evaluate(car, { ...q, price: p }, prof, meta, fin, now); return ev.b && ev.b.verdict === 'covered'; };
  let lo = 1000; if (!ok(lo)) return null;
  for (let i = 0; i < 22; i++) { const mid = (lo + hi) / 2; if (ok(mid)) lo = mid; else hi = mid; }
  return Math.floor(lo / 500) * 500;
}

/* a better car for about the same money: higher Écurie score, no more cash a month, from the checked list */
export function betterPick(car, q, prof, meta, fin, now, cars, base) {
  const fair0 = E.priceCheck(car, q, now).fair, cash0 = base.m.cashM;
  let best = null;
  for (const c of cars || []) {
    if (!c || c.id === car.id || c.status === 'estimated') continue;
    /* the same kind of car: same class, or the same body with at least as many seats (no roadster for a saloon buyer) */
    if (c.cls !== car.cls && c.body !== car.body) continue;
    if (num(c.seats, 4) < Math.min(num(car.seats, 4), 4)) continue;
    if (`${c.make} ${c.model}` === `${car.make} ${car.model}`) continue;
    const y = Math.min(Math.max(q.year, c.years[0]), c.onSale ? Math.floor(now) : c.years[1]);
    const age = Math.max(0, now - (y + 0.5)), km = Math.round(Math.max(num(q.km), age * E.KM_PER_YEAR_TYPICAL * 0.8) / 1000) * 1000;
    const q2 = { year: y, km, ps: c.ps, price: null, options: [] };
    const fair = E.priceCheck(c, q2, now).fair;
    if (fair > fair0 * 1.15 || fair < fair0 * 0.5) continue;
    const ev = evaluate(c, q2, prof, meta, fin, now);
    if (ev.overall == null || base.overall == null) continue;
    if (ev.overall < base.overall + 5 || ev.m.cashM > cash0 * 1.03) continue;
    if (base.b && ev.b && ['covered', 'stretch', 'not'].indexOf(ev.b.verdict) > ['covered', 'stretch', 'not'].indexOf(base.b.verdict)) continue;
    const gain = ev.overall - base.overall + (cash0 - ev.m.cashM) / 40;
    if (!best || gain > best.gain) best = { car: c, q: q2, fair, ev, gain };
  }
  return best;
}

/* every move that applies, most useful first */
export function moves(car, q, prof, meta, fin, now = E.nowYear(), cars = []) {
  const base = evaluate(car, q, prof, meta, fin, now), m = base.m, b = base.b, pc = E.priceCheck(car, q, now), cv = m.curve;
  const L = [];
  const add = (o, rank) => L.push({ rank, ...o });

  /* the price: what to offer, or why it is cheap */
  if (pc.asking && (pc.verdict === 'high' || pc.verdict === 'over' || (pc.verdict === 'fair' && pc.asking > pc.aim + 300))) {
    const at = with_(q, { price: pc.aim }), ev = evaluate(car, at, prof, meta, fin, now);
    add({ id: 'offer', tone: pc.verdict === 'over' ? 'bad' : 'warn', icon: 'tag', n: { open: pc.open, aim: pc.aim, walk: pc.walk, asking: pc.asking, over: pc.asking - pc.fair, saveM: m.cashM - ev.m.cashM, fair: pc.fair }, patch: { q: { price: pc.aim } } }, pc.verdict === 'over' ? 95 : 80);
  } else if (pc.asking && pc.verdict === 'low') {
    add({ id: 'cheap', tone: 'warn', icon: 'alert', n: { under: pc.fair - pc.asking, fair: pc.fair }, goto: 'check' }, 70);
  }

  if (fin && b) {
    /* not fully covered: change the loan, pay a lower price, or look one or two years older */
    if (b.verdict !== 'covered') {
      const fx = m.mode === 'loan' ? loanFix(car, q, prof, meta, fin, now, base) : null;
      if (fx) {
        const k = Object.keys(fx.prof)[0];
        add({ id: 'loan_' + k, tone: 'good', icon: 'bank', n: { v: fx.prof[k], cashM: fx.ev.m.cashM, was: m.cashM, interest: (fx.ev.m.interestTotal || 0) - (m.interestTotal || 0), down: fx.ev.m.down }, patch: { prof: fx.prof } }, 100);
      }
      const old = olderCovered(car, q, prof, meta, fin, now);
      if (old) add({ id: 'older', tone: 'good', icon: 'calendar', n: { year: old.year, km: old.km, price: old.price, cashM: old.cashM, was: m.cashM }, patch: { q: { year: old.year, km: old.km, price: null } } }, fx ? 85 : 98);
      if (!fx && !old) {
        const cp = coveredPrice(car, q, prof, meta, fin, now, m.price);
        if (cp && cp >= m.price * 0.4) add({ id: 'maxPrice', tone: 'warn', icon: 'tag', n: { price: cp, now: m.price }, patch: { q: { price: cp } } }, 90);
        else add({ id: 'outOfReach', tone: 'bad', icon: 'alert', n: { cashM: m.cashM, room: b.room } }, 90);
      }
    }
    /* cash or loan: interest you could save, or a safety net you could keep */
    if (m.mode === 'loan' && netHolds(fin, m.price) && (m.interestTotal || 0) > 500) {
      const ev = evaluate(car, q, with_(prof, { mode: 'cash' }), meta, fin, now);
      if (ev.b && ev.b.verdict !== 'not') add({ id: 'cash', tone: 'good', icon: 'coins', n: { interest: m.interestTotal, cashM: ev.m.cashM, was: m.cashM }, patch: { prof: { mode: 'cash' } } }, 60);
    } else if (m.mode === 'cash' && !netHolds(fin, m.price)) {
      const p2 = with_(prof, { mode: 'loan' }), ev = evaluate(car, q, p2, meta, fin, now);
      if (ev.b && netHolds(fin, ev.m.down)) add({ id: 'loan', tone: 'warn', icon: 'shield', n: { down: ev.m.down, cashM: ev.m.cashM, interest: ev.m.interestTotal || 0 }, patch: { prof: { mode: 'loan' } } }, 75);
    }
  }

  /* a final payment the car will not be worth when it falls due */
  if (m.mode === 'loan' && m.balloonGap > 0) {
    let fix = null;
    for (let bp = num(m.balloonPct) - 5; bp >= 0; bp -= 5) { const ev = evaluate(car, q, with_(prof, { balloonPct: bp }), meta, fin, now); if (!(ev.m.balloonGap > 0)) { fix = { bp, ev }; break; } }
    if (fix) add({ id: 'balloon', tone: 'warn', icon: 'flag', n: { gap: m.balloonGap, bp: fix.bp, was: m.balloonPct, cashM: fix.ev.m.cashM, wasM: m.cashM, value: m.valueAtEnd, balloon: m.balloon }, patch: { prof: { balloonPct: fix.bp } } }, 88);
  }

  /* a younger car than the sweet spot: the same model a few years older loses far less a month */
  if (cv.sweet && !cv.collector && cv.age0 < cv.sweet.from - 0.5 && !L.some(x => x.id === 'older')) {
    const k = Math.max(1, Math.round(cv.sweet.from - cv.age0)), y = q.year - k;
    if (!car.years || y >= car.years[0]) {
      const q2 = { ...q, year: y, km: Math.round((num(q.km) + k * E.KM_PER_YEAR_TYPICAL) / 1000) * 1000, price: null };
      const ev = evaluate(car, q2, prof, meta, fin, now), save = (m.deprM + m.interestM) - (ev.m.deprM + ev.m.interestM);
      if (save > 40) add({ id: 'sweet', tone: 'good', icon: 'calendar', n: { year: y, km: q2.km, save, from: cv.sweet.from, price: E.priceCheck(car, q2, now).fair }, patch: { q: { year: y, km: q2.km, price: null } } }, 72);
    }
  }

  /* keeping it longer: the yearly loss slows, so the true monthly cost falls */
  if (num(prof.hold, 4) <= 6) {
    const h = num(prof.hold, 4) + 2, ev = evaluate(car, q, with_(prof, { hold: h }), meta, fin, now), save = m.econM - ev.m.econM;
    if (save > Math.max(60, m.econM * 0.08)) add({ id: 'hold', tone: 'good', icon: 'clock', n: { hold: h, was: num(prof.hold, 4), save, econ: ev.m.econM }, patch: { prof: { hold: h } } }, 55);
  }

  /* a mileage step while you own it: selling just before keeps that share */
  const st = (cv.steps || [])[0];
  if (st && st.years >= 1 && st.years < num(prof.hold, 4)) add({ id: 'step', tone: 'info', icon: 'gauge', n: { km: st.km, years: st.years, amount: st.amount, hold: Math.floor(st.years * 2) / 2 }, patch: { prof: { hold: Math.max(1, Math.floor(st.years)) } } }, 50);

  /* the same money, a better car */
  const bp = betterPick(car, q, prof, meta, fin, now, cars, base);
  if (bp) add({ id: 'better', tone: 'good', icon: 'swap', n: { name: `${bp.car.make} ${bp.car.model}`, year: bp.q.year, km: bp.q.km, overall: bp.ev.overall, was: base.overall, cashM: bp.ev.m.cashM, wasM: m.cashM, fair: bp.fair }, use: { id: bp.car.id, year: bp.q.year, km: bp.q.km, ps: bp.car.ps } }, 65);

  /* reliability: a warranty or a full history is worth asking for on a car that needs it */
  const rel = base.sc.detail.rel, o = new Set(q.options || []);
  if (rel.score < 55 && !o.has('warranty')) {
    const ev = evaluate(car, with_(q, { options: [...o, 'warranty'] }), prof, meta, fin, now);
    add({ id: 'warranty', tone: 'info', icon: 'shield', n: { rel: rel.score, to: ev.sc.rel }, patch: { q: { options: [...o, 'warranty'] } } }, 45);
  }

  return L.sort((a, b) => b.rank - a.rank);
}

/* apply a move to a typed car and a profile (copies) */
export function applyMove(mv, q, prof) {
  const p = mv.patch || {};
  return { q: { ...q, ...(p.q || {}) }, prof: { ...prof, ...(p.prof || {}) } };
}
export { r100 };
