/* Forge — AssaultBike: a provisional PERSONAL benchmark. Pure functions, no state.
   Fan-bike watts and calories are not standardised between devices and no population reference exists, so these results
   have no percentile and no tier, belong to no domain, never enter Peak or Balance and never stand in for a sprint test
   (EVENTS kind 'personal'; calc.prValue marks them unrankable, so arena() never sees them).
   Two protocols, both from a dead stop: ab10 = peak watts in 10 s, ab30 = calories in 30 s. Calories stay calories:
   there is no published console formula, so nothing here converts them to watts.
   ab6 is the short-lived graded event of 22 Dec 2026 (6–10 s, slow roll allowed). Its records are kept untouched and
   shown as a separate, closed trend: another protocol, never compared with ab10. */
import * as C from './calc.js';
import { EVENTS, FORM_DAYS } from './data.js';
import { compAt, scanParts } from './renpho.js';

export const AB_IDS = ['ab10', 'ab30'], AB_DEVICE = 'AssaultBike';
export const AB_PROTOCOL = { ab10: 'peak10', ab30: 'cal30' };
/* how far from the test date a body measurement may lie: a scale reading 14 days, a DEXA scan used directly 90 days */
export const SNAP_DAYS = { scale: 14, scan: 90 };

/* Bodyweight and DEXA-anchored fat-free mass on a test date, to be stored with the entry. Fat-free mass comes from the
   DEXA-calibrated scale reading closest to the date, else from the DEXA scan itself; without a DEXA it is null, never a
   guess from height, tape or raw scale body fat. series: weight trend [{ date, trend }]; rows + anchors: renpho.js. */
export function snapshotAt(date, { series = [], rows = {}, anchors = [], scans = [] } = {}) {
  const gap = d => Math.abs(C.dayNum(d) - C.dayNum(date)), near = (xs, max) => xs.filter(x => gap(x.date) <= max).sort((a, b) => gap(a.date) - gap(b.date))[0];
  const out = { bw: null, ffm: null, ffmSrc: null, ffmDate: null }, r2 = v => Math.round(v * 100) / 100;
  const w = near(series.filter(s => s.trend > 0), SNAP_DAYS.scale); if (w) out.bw = r2(w.trend);
  if (anchors.length) {
    const d = near(Object.keys(rows).filter(k => rows[k].bf > 0).map(k => ({ date: k })), SNAP_DAYS.scale), e = d && compAt(rows, anchors, d.date);
    if (e?.ffm > 0) return { ...out, ffm: r2(e.ffm), ffmSrc: 'dxaCal', ffmDate: d.date };
  }
  const s = near(scans.filter(x => x.method === 'dxa' && x.date), SNAP_DAYS.scan), P = s ? scanParts(s) : null;
  return P?.ffm > 0 ? { ...out, ffm: r2(P.ffm), ffmSrc: 'dxa', ffmDate: s.date } : out;
}
/* Peak watts per kg, from the snapshot stored with the entry only. null = not known, the interface leaves it out. */
export function ratios(pr) {
  const v = EVENTS[pr.event]?.unit === 'W' ? C.prValue(pr).value : null, per = kg => v > 0 && +kg > 0 ? v / kg : null;
  return { ffm: per(pr.ffm), bw: per(pr.bw) };
}
/* One trend per device, newest first. form = middle of the last three test days (two: their mean), all within FORM_DAYS
   of the newest: the Arena's rule. ch = newest day against up to three earlier days on the same device. */
export function trends(prs, id, who) {
  const by = {};
  for (const p of prs || []) if (p.event === id && C.prValue(p).value > 0) (by[C.deviceKey(p)] ||= []).push(p);
  return Object.entries(by).map(([key, xs]) => {
    const days = C.dayBests(xs, id), last = days[0], inForm = days.filter(p => C.dayNum(last.date) - C.dayNum(p.date) <= FORM_DAYS).slice(0, 3);
    return { key, device: last.device || AB_DEVICE, entries: [...xs].sort((a, b) => a.date < b.date ? 1 : -1), last, form: C.midOf(inForm.map(p => C.prValue(p).value)), n: inForm.length, ch: C.changeVs(id, C.baselineOf(xs, id, last), last, who) };
  }).sort((a, b) => a.last.date < b.last.date ? 1 : -1);
}
