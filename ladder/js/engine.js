/* The Funds Ladder — the engine. Pure functions.
   A ladder is an ordered list of rungs, each with a target. One monthly amount is shared between the rungs by a
   rule: fill them in order, or by shares. The engine says where this month's money goes and when each rung is
   reached at that pace. */
const r2 = v => Math.round(v * 100) / 100;
const num = (v, d = 0) => { const n = Number(v); return isFinite(n) ? n : d; };

/* a rung's target: the sum of its parts when it has any */
export const targetOf = r => r.parts && r.parts.length ? r2(r.parts.reduce((a, p) => a + Math.max(0, num(p.amt)), 0)) : Math.max(0, num(r.target));
export const needOf = r => Math.max(0, r2(targetOf(r) - Math.max(0, num(r.saved))));
export const fillOf = r => { const t = targetOf(r); return t > 0 ? Math.min(1, Math.max(0, num(r.saved)) / t) : 0; };
export const isFull = r => targetOf(r) > 0 && needOf(r) <= 0;

/* Share one amount between rungs. rungs: [{ id, need, paused, pct }]. Returns { by: { id: amount }, left }. */
export function split(rungs, amount, rule = 'order') {
  const by = {}; let left = Math.max(0, r2(num(amount)));
  const open = rungs.filter(r => !r.paused && r.need > 0).map(r => ({ id: r.id, need: r.need, pct: Math.max(0, num(r.pct)) }));
  if (rule !== 'pct') {
    for (const r of open) { if (left <= 0) break; const a = Math.min(r.need, left); by[r.id] = r2(a); left = r2(left - a); }
    return { by, left };
  }
  /* by shares: a rung that fills up hands its surplus to the others, share for share */
  let act = open;
  while (left > 0.005 && act.length) {
    const tot = act.reduce((a, r) => a + r.pct, 0), w = r => tot > 0 ? r.pct / tot : 1 / act.length;
    const pool = left; let capped = false;
    for (const r of act) {
      const want = pool * w(r), a = Math.min(r.need, want);
      by[r.id] = r2((by[r.id] || 0) + a); r.need = r2(r.need - a); left = r2(left - a);
      if (a < want - 0.004) capped = true;
    }
    act = act.filter(r => r.need > 0.004 && (tot === 0 || r.pct > 0));
    if (!capped) break;
  }
  if (left < 0.01) left = 0;
  return { by, left };
}

export const addMonths = (ym, n) => { const y = Number(ym.slice(0, 4)), m = Number(ym.slice(5, 7)) - 1 + n; return `${y + Math.floor(m / 12)}-${String(((m % 12) + 12) % 12 + 1).padStart(2, '0')}`; };
export const monthsBetween = (a, b) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7));
export const thisMonth = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

/* Month by month at the same amount and rule: when is each rung reached?
   opts.infl: inflation in % a year, applied to every target (targets in today's money). A rung's own ret (% a year)
   is the expected return on what is already in it (an ETF rung grows by itself, cash at the savings rate).
   Returns { id: { share, months, when, late, perMonthForDue } }: share = this month's part; months = null when the
   rung is paused or never reached within 50 years; late = months after its date (0 or less = on time). */
export function project(rungs, monthly, rule, start = thisMonth(), opts = {}) {
  const infl = Math.max(0, num(opts.infl)) / 1200;
  const st = rungs.map(r => ({ id: r.id, target: targetOf(r), saved: Math.max(0, num(r.saved)), ret: Math.max(-50, Math.min(50, num(r.ret))) / 1200, paused: !!r.paused, pct: r.pct, done: false }));
  const needs = () => st.map(x => ({ id: x.id, need: x.done ? 0 : r2(Math.max(0, x.target - x.saved)), paused: x.paused, pct: x.pct }));
  const out = {}, rec = opts.series ? { months: [start], total: [st.reduce((a, x) => a + Math.min(x.saved, x.target || x.saved), 0)], target: [st.reduce((a, x) => a + x.target, 0)], by: Object.fromEntries(st.map(x => [x.id, [x.saved]])) } : null;
  const first = split(needs(), monthly, rule);
  for (const r of rungs) {
    const need = needOf(r), toDue = r.due ? monthsBetween(start, r.due) : null;
    out[r.id] = { share: first.by[r.id] || 0, months: need <= 0 && targetOf(r) > 0 ? 0 : null, when: need <= 0 && targetOf(r) > 0 ? start : null, late: null, perMonthForDue: r.due && need > 0 ? r2(need / Math.max(1, toDue)) : null };
  }
  for (const x of st) if (out[x.id].months === 0) x.done = true;
  let n = 0;
  while (n < 600 && st.some(x => !x.paused && !x.done && x.target > 0)) {
    n++;
    for (const x of st) { if (x.done) continue; x.target *= 1 + infl; x.saved *= 1 + x.ret; }
    const s = monthly > 0 ? split(needs(), monthly, rule) : { by: {} };
    let moved = false;
    for (const x of st) {
      if (x.done || x.paused) continue;
      if (s.by[x.id]) { x.saved += s.by[x.id]; moved = true; }
      if (x.target > 0 && x.saved >= x.target - 0.005) { x.done = true; out[x.id].months = n; out[x.id].when = addMonths(start, n); moved = true; }
      else if (x.ret > 0) moved = true;
    }
    if (rec) { rec.months.push(addMonths(start, n)); rec.total.push(r2(st.reduce((a, x) => a + x.saved, 0))); rec.target.push(r2(st.reduce((a, x) => a + x.target, 0))); for (const x of st) rec.by[x.id].push(r2(x.saved)); }
    if (!moved) break;
    if (rec && n >= (opts.horizon || 600)) break;
  }
  for (const r of rungs) { const o = out[r.id]; if (r.due && o.when) o.late = monthsBetween(r.due, o.when); else if (r.due && needOf(r) > 0) o.late = Infinity; }
  return { by: out, left: first.left, months: n, series: rec };
}

/* The next rung to work on: the first one, in order, that is neither full nor paused. */
export const nextRung = rungs => rungs.find(r => !r.paused && needOf(r) > 0) || null;

/* "812 maths": what a year of owning the car costs, and how many premium rental days the same money buys. */
export function carMaths(c) {
  const year = Math.max(0, num(c.dep)) + Math.max(0, num(c.ins)) + Math.max(0, num(c.service));
  const day = Math.max(0, num(c.day)), days = Math.max(0, num(c.days));
  return { year, rentalDays: day > 0 ? year / day : null, ownPerDay: days > 0 ? year / days : null, rentYear: day * days, saving: year - day * days };
}

/* ---------- planning answers ---------- */
const lateCount = (rungs, monthly, rule, start, opts) => { const P = project(rungs, monthly, rule, start, opts).by; return rungs.filter(r => !r.paused && r.due && P[r.id].late > 0).length; };

/* The smallest monthly amount (rounded up to 10) at which every dated rung is reached by its date, with the
   current order and rule. null when a date has already passed or nothing would do (a date this month with money missing). */
export function monthlyForDates(rungs, rule, start = thisMonth(), opts = {}) {
  const dated = rungs.filter(r => !r.paused && r.due && needOf(r) > 0);
  if (!dated.length) return 0;
  if (dated.some(r => monthsBetween(start, r.due) < 1)) return null;
  const total = rungs.reduce((a, r) => a + (r.paused ? 0 : needOf(r)), 0) * 2 + 10;
  if (lateCount(rungs, total, rule, start, opts)) return null;
  let lo = 0, hi = total;
  while (hi - lo > 10) { const mid = (lo + hi) / 2; if (lateCount(rungs, mid, rule, start, opts)) lo = mid; else hi = mid; }
  let v = Math.ceil(hi / 10) * 10;
  while (v >= 10 && !lateCount(rungs, v - 10, rule, start, opts)) v -= 10;
  return v;
}

/* In order, would moving one late rung lower on the ladder keep every date? Returns the first move that leaves no
   rung late ({ id, from, to } as indices, bottom = 0), or the one that leaves the fewest late, or null. */
export function reorderFix(rungs, monthly, rule, start = thisMonth(), opts = {}) {
  if (rule === 'pct') return null;
  const base = lateCount(rungs, monthly, rule, start, opts); if (!base) return null;
  const P = project(rungs, monthly, rule, start, opts).by;
  let best = null;
  rungs.forEach((r, i) => {
    if (r.paused || !r.due || !(P[r.id].late > 0)) return;
    for (let j = i - 1; j >= 0; j--) {
      const R = rungs.slice(); R.splice(i, 1); R.splice(j, 0, r);
      const n = lateCount(R, monthly, rule, start, opts);
      if (n < base && (!best || n < best.late || (n === best.late && i - j < best.from - best.to))) best = { id: r.id, from: i, to: j, late: n };
    }
  });
  return best;
}

/* What an extra amount a month changes: months gained on each rung that is not yet reached. */
export function whatIf(rungs, monthly, rule, delta, start = thisMonth(), opts = {}) {
  const a = project(rungs, monthly, rule, start, opts).by, b = project(rungs, Math.max(0, monthly + delta), rule, start, opts).by, out = {};
  for (const r of rungs) { const x = a[r.id], y = b[r.id]; out[r.id] = { before: x.when, after: y.when, gain: x.months != null && y.months != null ? x.months - y.months : null }; }
  return out;
}

/* The other sharing rule, rung by rung: months earlier (positive) or later (negative) than now. */
export function compareRules(rungs, monthly, rule, start = thisMonth(), opts = {}) {
  const other = rule === 'pct' ? 'order' : 'pct';
  const a = project(rungs, monthly, rule, start, opts).by, b = project(rungs, monthly, other, start, opts).by;
  return { other, by: Object.fromEntries(rungs.map(r => [r.id, a[r.id].months != null && b[r.id].months != null ? a[r.id].months - b[r.id].months : null])), late: [lateCount(rungs, monthly, rule, start, opts), lateCount(rungs, monthly, other, start, opts)] };
}

/* The real pace from the log: money put on the ladder per calendar month over the last `span` months (this month
   included only once it has an entry), the months in a row with an entry, and whether this month is done. */
export function pace(log, monthly, now = thisMonth(), span = 6) {
  const per = {}; for (const e of log || []) { const m = String(e.d).slice(0, 7); per[m] = (per[m] || 0) + (Number(e.amt) || 0); }
  const months = Object.keys(per).sort();
  if (!months.length) return { n: 0, avg: null, streak: 0, thisMonth: false, per, ratio: null, months: [] };
  const done = !!per[now], end = done ? now : addMonths(now, -1), first = months[0];
  const len = Math.max(1, Math.min(span, monthsBetween(first, end) + 1));
  let sum = 0; for (let k = 0; k < len; k++) sum += per[addMonths(end, -k)] || 0;
  let streak = 0; for (let m = end; per[m]; m = addMonths(m, -1)) streak++;
  const avg = r2(sum / len);
  return { n: months.length, avg, len, streak, thisMonth: done, per, ratio: monthly > 0 ? avg / monthly : null, months };
}

/* Ranked advice for the ladder screen: the highest priority first. Each item: { k: key, tone: 'warn'|'good'|'info', v: vars }. */
export function insights(rungs, S, start = thisMonth()) {
  const opts = { infl: S.infl }, out = [], P = project(rungs, S.monthly, S.rule, start, opts).by;
  const open = rungs.filter(r => !r.paused && needOf(r) > 0);
  if (!rungs.length) return out;
  if (!(S.monthly > 0) && open.length) out.push({ k: 'ins.noMonthly', tone: 'warn', v: {} });
  const late = open.filter(r => r.due && P[r.id].late > 0);
  if (late.length && S.monthly > 0) {
    const need = monthlyForDates(rungs, S.rule, start, opts), fix = reorderFix(rungs, S.monthly, S.rule, start, opts);
    out.push({ k: 'ins.late', tone: 'warn', v: { n: late.length, id: late[0].id, need, extra: need != null ? need - S.monthly : null } });
    if (fix) out.push({ k: fix.late === 0 ? 'ins.reorder' : 'ins.reorderPart', tone: 'info', v: { id: fix.id, to: fix.to, from: fix.from, left: fix.late }, act: 'reorder' });
    if (S.rule === 'order') { const c = compareRules(rungs, S.monthly, S.rule, start, opts); if (c.late[1] < c.late[0]) out.push({ k: 'ins.shares', tone: 'info', v: { a: c.late[0], b: c.late[1] } }); }
  }
  const safe = rungs.findIndex(r => r.kind === 'safety'), firstOpen = rungs.findIndex(r => !r.paused && needOf(r) > 0);
  if (safe > -1 && firstOpen > -1 && needOf(rungs[safe]) > 0 && safe !== firstOpen && S.rule === 'order') out.push({ k: 'ins.safetyFirst', tone: 'warn', v: { id: rungs[safe].id } });
  const pc = pace(S.log, S.monthly, start);
  if (pc.n && pc.ratio != null && pc.len >= 2 && pc.ratio < 0.85) {
    const nxt = open[0], real = nxt ? project(rungs, pc.avg, S.rule, start, opts).by[nxt.id] : null;
    out.push({ k: 'ins.paceLow', tone: 'warn', v: { avg: pc.avg, len: pc.len, id: nxt && nxt.id, at: real && real.when, plan: nxt && P[nxt.id].when } });
  }
  if (pc.n && !pc.thisMonth && open.length && S.monthly > 0) out.push({ k: 'ins.notYet', tone: 'info', v: {}, act: 'alloc' });
  if (pc.streak >= 3) out.push({ k: 'ins.streak', tone: 'good', v: { n: pc.streak } });
  const longRet = open.find(r => r.kind === 'etf' && !(Number(r.ret) > 0));
  if (longRet) out.push({ k: 'ins.ret', tone: 'info', v: { id: longRet.id } });
  const far = open.filter(r => P[r.id].months > 36);
  if (!(S.infl > 0) && far.length) out.push({ k: 'ins.infl', tone: 'info', v: { id: far[far.length - 1].id } });
  const noT = rungs.find(r => !r.paused && !(targetOf(r) > 0) && !r.link);
  if (noT) out.push({ k: 'ins.noTarget', tone: 'warn', v: { id: noT.id } });
  if (S.monthly > 0 && open.length) {
    const top = open.reduce((a, r) => (P[r.id].months ?? -1) > (P[a.id].months ?? -1) ? r : a, open[0]);
    const w = whatIf(rungs, S.monthly, S.rule, 100, start, opts)[top.id];
    if (w.gain > 0) out.push({ k: 'ins.plus100', tone: 'info', v: { id: top.id, g: w.gain } });
  }
  const full = rungs.filter(r => isFull(r));
  if (full.length) out.push({ k: 'ins.full', tone: 'good', v: { n: full.length } });
  return out;
}
