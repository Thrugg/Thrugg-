/* Seuil — the levers. Pure functions on top of the engine: what would change the answer for this place, and by how
   much. Each lever is a concrete what-if (a price, a rate, a deposit, a longer stay) that the screen offers as one
   tap, with undo. Nothing here touches the screen or the storage; the words live in i18n.

   A lever: { id, tone: 'good' | 'warn' | 'info', v: { …numbers for the sentence }, patch?: { field: value }, act? } */
import { simulate, breakEven, totals, downOf, HORIZON } from './engine.js';
import { PACKS, rulesFor } from './packs.js';

const num = (v, d = 0) => { const n = Number(v); return isFinite(n) ? n : d; };
const advAt = (loc, stay) => simulate(loc).rows[stay].adv;
const with_ = (loc, patch) => ({ ...loc, ...patch });

/* Find x in [a, b] where f(x) = 0, f decreasing. Returns null if f has the same sign at both ends. */
function root(f, a, b, it = 26) {
  let fa = f(a), fb = f(b);
  if (!(fa >= 0 && fb <= 0)) return null;
  for (let i = 0; i < it; i++) { const m = (a + b) / 2, fm = f(m); if (fm >= 0) { a = m; fa = fm; } else { b = m; fb = fm; } }
  return (a + b) / 2;
}

/* Rounds a price the way a person would type it: thousands for a total, tens for a price per m². */
/* Rounded down, so the claim made with it ("at this price buying wins") still holds after rounding. */
export const roundPrice = (v, perSqm) => perSqm ? Math.floor(v / 10) * 10 : v >= 100000 ? Math.floor(v / 1000) * 1000 : Math.floor(v / 100) * 100;

/* The price (as typed: total or per m²) at which buying and renting are level at the stay. Advantage falls as the
   price rises, so a bisection on a factor of the current price finds it. null when no price in 0.2×–3× works. */
export function fairPrice(loc, stay) {
  const p = num(loc.price); if (!(p > 0)) return null;
  const f = root(k => advAt(with_(loc, { price: p * k }), stay), 0.2, 3);
  return f === null ? null : p * f;
}
/* The mortgage rate (%) at which both are level at the stay; null if even a free loan leaves renting ahead, or if
   buying stays ahead beyond 15 %. */
export function fairRate(loc, stay) {
  const r = root(x => advAt(with_(loc, { rate: x }), stay), 0, 15);
  return r;
}
/* The monthly rent (as typed) above which buying is ahead at the stay. */
export function fairRent(loc, stay) {
  const r0 = num(loc.rent); if (!(r0 > 0)) return null;
  const f = root(k => -advAt(with_(loc, { rent: r0 * k }), stay), 0.2, 4);
  return f === null ? null : r0 * f;
}

/* The deposit (share of the price among the usual choices) that leaves the buyer best placed at the stay. More down
   saves interest at the mortgage rate; less down keeps money earning the investment return, after tax. */
export function bestDown(loc, stay) {
  const R = rulesFor(loc), P = totals(loc).price; if (!(P > 0)) return null;
  const pack = PACKS[loc.pack] || PACKS.XX;
  const shares = [...new Set([pack.minDown, R.usualDown, 30, 40, 50].filter(s => s >= pack.minDown && s < 100))].sort((a, b) => a - b);
  const now = downOf(loc, R, P), nowAdv = advAt(loc, stay);
  let best = null;
  for (const s of shares) {
    const d = Math.round(P * s / 100 / 1000) * 1000, adv = advAt(with_(loc, { down: d }), stay);
    if (!best || adv > best.adv) best = { share: s, down: d, adv };
  }
  return { ...best, now, nowShare: now / P * 100, gain: best.adv - nowAdv };
}

/* The threshold year after a change */
const beOf = (loc, patch) => breakEven(simulate(with_(loc, patch)).rows);

/* All the levers worth showing for one place, most useful first. a = analyse(loc). */
export function levers(loc, a) {
  if (!a || !a.ok) return [];
  const out = [], stay = a.stay, P = a.price, adv = a.at.adv, ahead = adv >= 0, perSqm = loc.mode === 'sqm';
  const R = a.rules, pack = PACKS[loc.pack] || PACKS.XX, rate = num(loc.rate);

  /* 1. how long you would need to stay */
  if (!ahead && a.be !== null && a.be <= 40 && a.be > stay) out.push({ id: 'stay', tone: 'info', v: { be: a.be, stay }, patch: { stay: a.be } });

  /* 2. the price */
  const fp = fairPrice(loc, stay), p0 = num(loc.price);
  if (fp !== null) {
    const fpR = roundPrice(fp, perSqm), d = (fp - p0) / p0 * 100;
    if (!ahead && d > -40) out.push({ id: 'price', tone: 'info', v: { price: fpR, perSqm, pct: -d, gap: (p0 - fpR) * (perSqm ? a.sqm : 1), stay }, patch: { price: fpR } });
    else if (!ahead) out.push({ id: 'priceFar', tone: 'warn', v: { price: fpR, perSqm, pct: -d, stay } });
    else if (d > 3) out.push({ id: 'priceRoom', tone: 'good', v: { price: fpR, perSqm, pct: d, stay } });
  }

  /* 3. the mortgage rate */
  const fr = fairRate(loc, stay);
  if (fr !== null) {
    const r = Math.floor(fr * 20) / 20;   // down to 0.05, for the same reason
    if (!ahead && rate - fr > 1.5) out.push({ id: 'rateFar', tone: 'warn', v: { rate: r, d: rate - fr, stay } });
    else if (!ahead && rate - fr > 0.05) out.push({ id: 'rate', tone: 'info', v: { rate: r, d: rate - fr, stay }, patch: { rate: r } });
    else if (ahead && fr - rate > 0.05) out.push({ id: fr - rate < 1 ? 'rateThin' : 'rateRoom', tone: fr - rate < 1 ? 'warn' : 'good', v: { rate: r, d: fr - rate, stay } });
  } else if (!ahead && advAt(with_(loc, { rate: 0 }), stay) < 0) out.push({ id: 'rateNone', tone: 'warn', v: { stay } });

  /* 4. the deposit */
  const bd = bestDown(loc, stay);
  if (bd && bd.gain > P * 0.01 && Math.abs(bd.down - bd.now) >= 1000) {
    const R2 = rulesFor(loc), afterRet = num(loc.ret) * (1 - R2.invTax / 100);
    out.push({ id: bd.down > bd.now ? 'downMore' : 'downLess', tone: 'info', v: { share: bd.share, down: bd.down, gain: bd.gain, rate, ret: afterRet, stay }, patch: { down: bd.down } });
  }

  /* 5. the rate is not fixed for the whole loan: what a renewal one point higher would do */
  if (R.loan === 'annuity' && !(num(loc.fixYears) > 0) && num(loc.term) > 12 && stay > 10) {
    const be2 = beOf(loc, { fixYears: 10, rate2: rate + 1 }), adv2 = advAt(with_(loc, { fixYears: 10, rate2: rate + 1 }), stay);
    out.push({ id: 'renew', tone: 'warn', v: { be: a.be, be2, d: adv2 - adv, stay }, patch: { fixYears: 10, rate2: Math.round((rate + 1) * 100) / 100 } });
  }

  /* 6. own funds below what lenders accept */
  const downShare = a.down / P * 100;
  if (downShare + 0.01 < pack.minDown) out.push({ id: 'minDown', tone: 'warn', v: { min: pack.minDown, have: downShare, usual: R.usualDown }, patch: { down: null } });

  /* 7. prices outgrowing rents means the price-to-rent ratio keeps climbing; over long periods it has tended to drift
     back towards its average (OECD price-to-rent series) */
  const gP = num(loc.gPrice), gR = num(loc.gRent);
  if (gP - gR >= 1 && a.ratio !== null) out.push({ id: 'growthGap', tone: 'warn', v: { gP, gR, n: a.ratio, n2: a.ratio * Math.pow((1 + gP / 100) / (1 + gR / 100), stay), stay, be: a.be, be2: beOf(loc, { gPrice: gR }) }, patch: { gPrice: gR } });

  /* 8. an investment return that is hard to get after fees */
  if (num(loc.ret) > 7) out.push({ id: 'retHigh', tone: 'warn', v: { ret: num(loc.ret), be2: beOf(loc, { ret: 6 }) }, patch: { ret: 6 } });

  /* 9. price-to-rent: how many years of rent the price is */
  if (a.ratio !== null) {
    if (a.ratio >= 28 && !ahead) out.push({ id: 'ratioHigh', tone: 'warn', v: { n: a.ratio }, act: loc.research ? null : 'ask-place' });
    else if (a.ratio <= 18) out.push({ id: 'ratioLow', tone: 'good', v: { n: a.ratio } });
  }

  /* 10. the rent you would pay instead decides more than anything: above this, buying wins at the stay */
  const fRent = fairRent(loc, stay);
  if (fRent !== null && !ahead) out.push({ id: 'rentLevel', tone: 'info', v: { rent: fRent * (perSqm ? a.sqm : 1), pct: (fRent / num(loc.rent) - 1) * 100, stay }, act: loc.research ? null : 'ask-place' });

  return out;
}
