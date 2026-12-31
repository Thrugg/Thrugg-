/* Safety Net · plan engine: the decision about one city, goals with dates, and the timing inside a month.
   Pure functions, no DOM: the browser and the tests use the same code. Nothing here changes what it is given, and nothing
   here feeds back into the Score, the levels or the fortress.
   A blank stays a blank: null goes in, and null with a reason comes out. */
(function (root) {
  'use strict';
  const fin = x => typeof x === 'number' && isFinite(x);
  /** a typed amount: 0 or more, or null for blank, text and negative values */
  const amt = v => { const x = typeof v === 'string' ? (v.trim() === '' ? NaN : Number(v)) : v; return fin(x) && x >= 0 ? Math.min(x, 1e12) : null; };
  const obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});

  /* ==================== one city: fund, months, payback ==================== */
  /* Invented, like the profile they go with (SALARY_DATA.EXAMPLE). Used only while that profile is still the example. */
  const MOVE_EXAMPLE = { cost: 6000, rent: 950, cur: 'EUR' };
  const TARGET = 1; // index of "Good" in the levels of the Score: the level that covers a typical job loss

  /** The inputs of the decision view in the currency of the salary profile. A field that was never touched is undefined and is
      filled in from the profile (net) or the example (rent, cost); a field that was emptied is null and stays blank. */
  function moveInputs(SL, raw, salary) {
    const p = SL.clean(salary), d = obj(raw), from = SL.DATA.FX[d.cur] > 0 ? d.cur : p.cur, ex = k => p.example ? Math.round(SL.conv(MOVE_EXAMPLE[k], MOVE_EXAMPLE.cur, p.cur)) : null;
    const own = (k, dflt) => { if (d[k] === undefined) return dflt; const v = amt(d[k]); return v == null || from === p.cur ? v : Math.round(SL.conv(v, from, p.cur)); };
    return { cur: p.cur, cost: own('cost', ex('cost')), net: own('net', p.net > 0 ? p.net : null), rent: own('rent', ex('rent')), ess: own('ess', null), example: p.example && ['cost', 'net', 'rent'].some(k => d[k] === undefined) };
  }

  /** What one person needs a month there, in local currency, and where that figure comes from. */
  function essentials(SL, N, row, sc, inp) {
    const C = N.DATA.C, code = row.c.app, cur = row.cur, active = C[sc.code], own = sc.profiles && sc.profiles[code], out = { notes: [] };
    if (inp.ess != null) return Object.assign(out, { v: SL.conv(inp.ess, inp.cur, cur), basis: 'typed' });
    if (own && code !== sc.code && !own.converted && !own.example && Number(own.essential) > 0) return Object.assign(out, { v: Number(own.essential), basis: 'own' });
    const E = SL.conv(Math.max(0, Number(sc.profile.essential) || 0), active.cur, cur), home = SL.DATA.HEALTH[sc.code], there = row.health.state === 'line' ? row.health.v : 0;
    const paysAtHome = !!(home && home.v) || sc.code === 'CH'; // Switzerland is stored by canton
    if (inp.rent == null || !row.city.rent) return Object.assign(out, { v: E, basis: 'converted' });
    const now = SL.conv(inp.rent, inp.cur, cur); let v = E - now;
    if (v < 0) { v = E; out.notes.push('no-rent'); } // the spending on the Score is below the rent, so the rent is not in it
    v += row.city.rent.v;
    if (there && !paysAtHome) { v += there; out.notes.push('health-added'); } else if (paysAtHome) out.notes.push('health-home');
    return Object.assign(out, { v, basis: 'swapped' });
  }

  /** @param o {city, ind, salary, inputs, score: {code, profile, profiles, asm}} */
  function decide(SL, N, o) {
    const r = SL.row(o.city, o.ind || 'all', o.salary), inp = moveInputs(SL, o.inputs, o.salary), sc = o.score, code = r.c.app, home = x => x == null ? null : SL.conv(x, r.cur, r.pcur);
    const out = { row: r, inputs: inp, cur: r.cur, pcur: r.pcur, fund: null, move: null };

    /* the emergency fund there, by the method of the Score screen */
    if (!code || !N.DATA.C[code]) out.fund = { state: 'none', why: 'This app has the benefit rules of ' + N.DATA.ORDER.length + ' countries, and ' + (/^United/.test(r.c.name) ? 'the ' : '') + r.c.name + ' is not one of them. So this page gives no unemployment benefit, no emergency-fund target and no rebuild time.' };
    else if (!r.net) out.fund = { state: 'blank', why: 'The target needs a pay figure for the city. ' + r.why };
    else {
      const own = sc.profiles && sc.profiles[code], mine = own && !own.converted && !own.example ? own : null;
      const base = mine || N.convertProfile(sc.profile, N.DATA.C[sc.code].cur, r.cur), e = essentials(SL, N, r, sc, inp);
      const q = N.compute(code, Object.assign({}, base, { grossAnnual: r.gross.v, netMonthly: r.net.month, essential: e.v, severance: mine ? mine.severance : 0, taxOverride: null, netBenefitOverride: null }), sc.asm);
      const target = q.T[TARGET], spare = r.net.month - e.v;
      out.fund = { state: 'ok', code, T: q.T.slice(), target, targetHome: home(target), ess: e.v, essHome: home(e.v), basis: e.basis, notes: e.notes, example: !!sc.profile.example && e.basis !== 'typed',
        otherIncome: Math.max(0, Number(base.otherIncome) || 0), severance: mine ? Number(mine.severance) || 0 : 0, eligible: q.plan.eligible, whyNot: q.plan.eligible ? '' : q.plan.why || 'the conditions are not met', benefit: q.firstNet, benefitMonths: q.plan.eligible ? q.plan.durDays / N.DPM : 0,
        months: r.left == null ? null : SL.monthsTo(target, r.left), monthsWhy: r.left == null ? 'There is no rent figure for this city, so what is left is not known.' : '',
        spare, spareHome: home(spare), monthsSpare: SL.monthsTo(target, spare),
        conf: SL.worst([r.conf.net, e.basis === 'swapped' ? r.conf.rent : null, e.notes.includes('health-added') && r.health.h ? r.health.h.conf : null]) };
      if (!(target > 0)) out.fund.months = out.fund.monthsSpare = 0; // benefits alone cover the typical job loss
    }

    /* moving cost ÷ what the move adds a month */
    const miss = [['cost', 'the one-off moving cost'], ['net', 'your net pay now'], ['rent', 'your rent now']].filter(x => inp[x[0]] == null).map(x => x[1]);
    const now = inp.net == null || inp.rent == null ? null : inp.net - inp.rent, gain = now == null || r.leftHome == null ? null : r.leftHome - now;
    const m = out.move = { now, there: r.leftHome, gain, cost: inp.cost, months: null, state: 'blank', why: '', missing: miss, conf: r.conf.left };
    if (r.leftHome == null) m.why = r.net ? 'There is no rent figure for ' + r.city.name + ', so what is left there is not known.' : 'There is no pay figure for ' + r.city.name + ', so what is left there is not known.';
    else if (gain == null || inp.cost == null) m.why = 'Enter ' + miss.join(' and ').replace(/ and (?=.* and )/, ', ') + '.';
    if (gain != null && gain <= 0.005) { m.state = 'never'; m.why = ''; } // known without the cost: a move that adds nothing pays nothing back
    else if (gain != null && inp.cost != null) { m.state = inp.cost > 0 ? 'months' : 'now'; m.months = Math.max(0, Math.ceil(inp.cost / gain - 1e-9)); }
    return out;
  }

  /* ==================== goals with dates ==================== */
  const pad = n => String(n).padStart(2, '0');
  const iso = (y, m, d) => y + '-' + pad(m) + '-' + pad(d);
  const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  /** [y, m, d] of 2027-06-30, or of the last day of 2027-06; null for anything else */
  function day(s) {
    const x = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(String(s == null ? '' : s)); if (!x) return null;
    const y = +x[1], m = +x[2]; if (y < 1900 || m < 1 || m > 12) return null; const d = x[3] ? +x[3] : lastDay(y, m);
    return d >= 1 && d <= lastDay(y, m) ? [y, m, d] : null;
  }
  const today = now => { const n = now || new Date(); return [n.getFullYear(), n.getMonth() + 1, n.getDate()]; };
  const addMonths = (p, n) => { const i = p[0] * 12 + p[1] - 1 + n, y = Math.floor(i / 12), m = i % 12 + 1; return iso(y, m, Math.min(p[2], lastDay(y, m))); };
  /** whole months from today to a date; a date that is less than a month away still leaves room for one payment; 0 = today or past */
  function payments(date, now) {
    const a = today(now), b = day(date); if (!b) return null;
    if (iso(...b) <= iso(...a)) return 0;
    const end = b[2] === lastDay(b[0], b[1]) ? 31 : b[2]; // the 28th of February is a full month after the 31st of January
    return Math.max(1, (b[0] - a[0]) * 12 + b[1] - a[1] - (end < a[2] ? 1 : 0));
  }

  /** invented goals, dated from today so that the example never ages */
  function exampleGoals(now) {
    const t = today(now);
    return { cur: 'EUR', fund: null, ex: 1, items: {
      ex1: { name: 'Summer trip', amount: 2400, saved: 600, monthly: 225, date: addMonths(t, 8) },
      ex2: { name: 'New laptop', amount: 1500, saved: 300, monthly: 150, date: addMonths(t, 6) },
      ex3: { name: 'Home deposit', amount: 30000, saved: 4000, monthly: 300, date: addMonths(t, 60) } } };
  }
  /** what was stored, repaired: never throws, never invents an amount */
  function cleanGoals(raw) {
    const g = obj(raw), items = {};
    Object.keys(obj(g.items)).forEach(id => { const x = g.items[id]; if (!x || typeof x !== 'object') return; items[id] = { name: String(x.name == null ? '' : x.name).slice(0, 60), amount: amt(x.amount), saved: amt(x.saved), monthly: amt(x.monthly), date: day(x.date) ? iso(...day(x.date)) : '', src: x.src ? String(x.src) : '' }; });
    return { cur: typeof g.cur === 'string' ? g.cur : 'EUR', fund: amt(g.fund), ex: g.ex ? 1 : 0, items };
  }
  /** one goal on its own: what it needs a month, and whether the contribution typed gets there */
  function goal(g, now) {
    const n = payments(g.date, now), saved = g.saved || 0, pay = g.monthly || 0, o = { rest: null, payments: n, need: null, status: 'blank', gap: 0, missing: 0, lands: null };
    if (!(g.amount > 0)) return o;
    o.rest = Math.max(0, g.amount - saved);
    if (o.rest <= 0.005) { o.status = 'done'; return o; }
    if (pay > 0) { const k = Math.ceil(o.rest / pay - 1e-9); o.lands = k <= 1200 ? addMonths(today(now), k) : null; }
    if (n == null) { o.status = 'nodate'; return o; }
    if (n === 0) { o.status = 'past'; return o; }
    o.need = o.rest / n; o.gap = Math.max(0, o.need - pay); o.missing = Math.max(0, o.rest - pay * n);
    o.status = o.gap <= 0.005 ? 'ok' : 'short';
    return o;
  }
  /** All goals against the money there is. One euro, one job.
      ctx, in the currency of the goals: capacity (saved a month, null = not entered), fund (a month into the safety net), debt,
      others {n, monthly, saved} = goals kept elsewhere in the app, cash (the savings on the Score), wealth (everything that can be sold). */
  function ladder(raw, ctx, now) {
    const g = cleanGoals(raw), c = Object.assign({ capacity: null, fund: 0, debt: 0, cash: null, wealth: null }, ctx), others = Object.assign({ n: 0, monthly: 0, saved: 0 }, c.others);
    const list = Object.keys(g.items).map(id => Object.assign({ id }, g.items[id], goal(g.items[id], now)));
    list.sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999') || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
    const fund = g.fund == null ? c.fund : g.fund, live = list.filter(x => x.status !== 'done'), sum = (l, k) => l.reduce((a, x) => a + (x[k] || 0), 0);
    /* a month: the safety net and debts first, then the goals by date */
    const monthly = sum(live, 'monthly'), total = monthly + fund + c.debt + others.monthly, need = sum(live, 'need');
    let left = c.capacity == null ? null : c.capacity - fund - c.debt - others.monthly;
    list.forEach(x => { x.covered = null; if (left == null || !live.includes(x)) return; x.covered = Math.max(0, Math.min(x.monthly || 0, left)); left -= x.covered; });
    const over = c.capacity == null ? null : total - c.capacity;
    /* put aside already */
    const saved = sum(list, 'saved') + others.saved, more = c.cash == null ? null : saved - c.cash;
    return { goals: list, cur: g.cur, ex: g.ex, fund, fundTyped: g.fund != null, others, debt: c.debt,
      month: { goals: monthly, total, capacity: c.capacity, need, needAll: need + fund + c.debt + others.monthly, over, state: c.capacity == null ? 'unknown' : over > 0.5 ? 'over' : 'ok', unreached: list.filter(x => x.covered != null && (x.monthly || 0) - x.covered > 0.5) },
      saved: { total: saved, cash: c.cash, wealth: c.wealth, over: more, free: c.cash == null ? null : Math.max(0, c.cash - saved),
        state: c.cash == null ? 'unknown' : more <= 0.5 ? (saved > 0.5 ? 'shared' : 'none') : c.wealth != null && saved > c.wealth + 0.5 ? 'over' : 'assets' } };
  }

  /* ==================== timing inside a month ==================== */
  const LENGTHS = [28, 29, 30, 31];
  const exampleFlow = () => ({ cur: 'EUR', ex: 1, start: 1200, salaryDay: 27, salary: 2800, rentDay: 1, rent: 900, bills: {
    ex1: { name: 'Electricity', day: 5, amount: 90 }, ex2: { name: 'Phone and internet', day: 12, amount: 45 }, ex3: { name: 'Insurance', day: 15, amount: 260 }, ex4: { name: 'Gym', day: 31, amount: 35 } } });
  const dom = v => { const x = typeof v === 'string' ? (v.trim() === '' ? NaN : Number(v)) : v; return Number.isInteger(x) && x >= 1 && x <= 31 ? x : null; };
  function cleanFlow(raw) {
    const f = obj(raw), bills = {}, s = typeof f.start === 'string' ? (f.start.trim() === '' ? NaN : Number(f.start)) : f.start;
    Object.keys(obj(f.bills)).forEach(id => { const b = f.bills[id]; if (b && typeof b === 'object') bills[id] = { name: String(b.name == null ? '' : b.name).slice(0, 60), day: dom(b.day), amount: amt(b.amount) }; });
    return { cur: typeof f.cur === 'string' ? f.cur : 'EUR', ex: f.ex ? 1 : 0, start: fin(s) ? s : null, salaryDay: dom(f.salaryDay), salary: amt(f.salary), rentDay: dom(f.rentDay), rent: amt(f.rent), bills };
  }
  /** The balance day by day in a month of `days` days. A day the month does not have moves to its last day.
      On one day everything that goes out is booked before the salary: the careful order. */
  function month(raw, days) {
    const f = cleanFlow(raw), n = LENGTHS.includes(days) ? days : 30, ev = [], skipped = [];
    const add = (id, name, d, a, sign) => {
      if (d != null && a > 0) ev.push({ id, name, day: Math.min(d, n), asked: d, amount: sign * a });
      else if (a > 0 || (d != null && a == null)) skipped.push({ id, name, why: a > 0 ? 'no day between 1 and 31' : 'no amount' });
    };
    add('salary', 'Salary', f.salaryDay, f.salary, 1); add('rent', 'Rent', f.rentDay, f.rent, -1);
    Object.keys(f.bills).forEach(id => { const b = f.bills[id]; add(id, b.name || 'Bill without a name', b.day, b.amount, -1); });
    const o = { days: n, cur: f.cur, ex: f.ex, start: f.start, events: ev, skipped, moved: ev.filter(e => e.asked > n), rows: [], lowest: null, negative: [], end: null, change: ev.reduce((a, e) => a + e.amount, 0), need: null };
    if (f.start == null) return o;
    let bal = f.start; o.lowest = { day: 1, v: bal, before: true };
    for (let d = 1; d <= n; d++) {
      const out = ev.filter(e => e.day === d && e.amount < 0), inc = ev.filter(e => e.day === d && e.amount > 0), open = bal, low = open + out.reduce((a, e) => a + e.amount, 0);
      bal = low + inc.reduce((a, e) => a + e.amount, 0);
      if (low < o.lowest.v - 0.005) o.lowest = { day: d, v: low, before: false };
      if (low < -0.005) o.negative.push({ day: d, v: low, back: bal >= -0.005 }); // back: the salary of the same day lifts it above zero again
      o.rows.push({ day: d, open, low, close: bal, events: out.concat(inc) });
    }
    o.end = bal; o.need = f.start - o.lowest.v; // the smallest balance on day 1 that never falls below zero
    return o;
  }
  const lengths = raw => LENGTHS.map(n => month(raw, n));

  const API = { MOVE_EXAMPLE, TARGET, amt, moveInputs, decide, day, payments, addMonths, today, exampleGoals, cleanGoals, goal, ladder, LENGTHS, exampleFlow, cleanFlow, month, lengths };
  root.PLAN = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
