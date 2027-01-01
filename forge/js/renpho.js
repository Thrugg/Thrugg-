/* Forge — Renpho smart-scale CSV import and the rule that decides which source feeds each daily value.

   Source rule (when the body source is Renpho):
   - Weight and body fat: the Renpho reading of that day. A value typed in Forge fills a day without a reading.
     Apple Health weight/body fat are ignored from the first Renpho day on (before it, they are kept as history).
   - Everything else (steps, calories, macros, resting HR, HRV, VO2max, workouts): typed in Forge, else Apple Health.
   - Renpho-only values (muscle, water, bone, protein, visceral and subcutaneous fat, BMR, metabolic age…) are
     read from the Renpho rows directly.
   Nothing is deleted: the merge happens when the app reads the data, so switching source is lossless. */

export const BODY_FIELDS = ['w', 'bf'];
const LB = 0.45359237;

/* Column matchers on the lower-cased header (English export; a few French/German terms as fallback). */
const COLS = [
  ['date', /^(date|datum|fecha)\b/],
  ['time', /^(time|heure|zeit|uhrzeit|hora)\b/],
  ['w', /^(weight|poids|gewicht|peso)\s*\(/],
  ['bmi', /^(bmi|imc)\b/],
  ['bf', /^(body fat percentage|body fat\s*\(%\)|masse grasse\s*\(%\)|taux de graisse|körperfett(anteil)?\s*\(%\))/],
  ['fm', /^(body fat mass|masse grasse\s*\((kg|lb)\)|fettmasse)/],
  ['smPct', /^skeletal muscle percentage/],
  ['sm', /^skeletal muscle mass/],
  ['musPct', /^muscle percentage/],
  ['mus', /^(muscle mass|masse musculaire|muskelmasse)/],
  ['bonePct', /^bone percentage/],
  ['bone', /^(bone mass|masse osseuse|knochenmasse)/],
  ['protPct', /^protein percentage/],
  ['prot', /^protein mass/],
  ['waterPct', /^(body water percentage|eau corporelle|körperwasser)/],
  ['water', /^body water mass/],
  ['ffm', /^(fat-free mass|fat free mass|lean body mass|masse maigre|fettfreie masse)/],
  ['subq', /^(subcutaneous fat|graisse sous-cutanée|unterhautfett)/],
  ['vis', /^(visceral fat|graisse viscérale|viszeralfett)/],
  ['bmr', /^(bmr|métabolisme de base|grundumsatz)/],
  ['mage', /^(metabolic age|âge métabolique|stoffwechselalter)/],
  ['whr', /^whr/]
];
export const MASS_FIELDS = ['w', 'fm', 'sm', 'mus', 'bone', 'prot', 'water', 'ffm'];

function splitCsv(text, delim) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; continue; }
    if (ch === '"') q = true;
    else if (ch === delim) { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += ch;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim() !== ''));
}
const num = s => {
  if (s == null) return null; let x = String(s).trim();
  if (!x || /^-+$/.test(x) || /^n\/?a$/i.test(x)) return null;
  if (x.includes(',')) x = x.replace(/\./g, '').replace(',', '.'); // decimal comma (semicolon-separated exports)
  const v = parseFloat(x.replace(/[^\d.\-]/g, '')); return isFinite(v) ? v : null;
};
function parseDates(cells) {
  const iso = cells.map(c => String(c).trim().match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})/));
  if (iso.every(Boolean)) return iso.map(m => `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`);
  const dmy = cells.map(c => String(c).trim().match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/));
  if (!dmy.every(Boolean)) return null;
  const monthFirst = dmy.some(m => +m[2] > 12) && !dmy.some(m => +m[1] > 12);
  return dmy.map(m => { const y = m[3].length === 2 ? '20' + m[3] : m[3]; const [d, mo] = monthFirst ? [m[2], m[1]] : [m[1], m[2]]; return `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`; });
}
const minutes = s => {
  const m = String(s || '').match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]m)?/i); if (!m) return 0;
  let h = +m[1]; const ap = (m[4] || '').toLowerCase();
  if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0;
  return h * 60 + +m[2] + (+m[3] || 0) / 60;
};

/* Returns { rows: { 'YYYY-MM-DD': {...} }, first, last, readings, dupes, heightCm, unit, columns } or throws. */
export function parseRenphoCsv(text) {
  text = String(text || '').replace(/^﻿/, '');
  const head = text.split(/\r?\n/, 1)[0] || '';
  const delim = [',', ';', '\t'].map(d => [d, head.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const table = splitCsv(text, delim);
  if (table.length < 2) throw Object.assign(new Error('empty'), { code: 'empty' });
  const hdr = table[0].map(h => h.trim().toLowerCase().replace(/\s+/g, ' '));
  const idx = {}, unitOf = {};
  hdr.forEach((h, i) => { const hit = COLS.find(([k, re]) => idx[k] == null && re.test(h)); if (hit) { idx[hit[0]] = i; unitOf[hit[0]] = (h.match(/\((kg|lb|lbs|st[^)]*|%|kcal)\)/) || [])[1] || ''; } });
  if (idx.date == null || idx.w == null) throw Object.assign(new Error('columns'), { code: 'columns' });
  if (/^st/.test(unitOf.w)) throw Object.assign(new Error('stone'), { code: 'stone' });
  const body = table.slice(1).filter(r => (r[idx.date] || '').trim());
  const dates = parseDates(body.map(r => r[idx.date]));
  if (!dates) throw Object.assign(new Error('dates'), { code: 'dates' });
  const rows = {}; let readings = 0, dupes = 0; const heights = [];
  body.forEach((r, i) => {
    const o = {};
    for (const [k] of COLS) if (k !== 'date' && k !== 'time' && idx[k] != null) {
      let v = num(r[idx[k]]); if (v == null) continue;
      if (MASS_FIELDS.includes(k) && /^lb/.test(unitOf[k])) v = Math.round(v * LB * 100) / 100;
      o[k] = v;
    }
    if (!(o.w > 20 && o.w < 400)) return;
    readings++;
    if (o.bmi > 10) heights.push(Math.sqrt(o.w / o.bmi) * 100);
    const t = idx.time != null ? String(r[idx.time]).trim() : '', d = dates[i];
    o.t = t;
    const prev = rows[d];
    if (prev) { dupes++; o.n = (prev.n || 1) + 1; if (minutes(t) >= minutes(prev.t)) { prev.n = o.n; return; } } // earliest reading of the day wins
    rows[d] = o;
  });
  const keys = Object.keys(rows).sort();
  if (!keys.length) throw Object.assign(new Error('norows'), { code: 'norows' });
  heights.sort((a, b) => a - b);
  return { rows, first: keys[0], last: keys[keys.length - 1], readings, days: keys.length, dupes, heightCm: heights.length ? heights[heights.length >> 1] : null, unit: /^lb/.test(unitOf.w) ? 'lb' : 'kg', columns: Object.keys(idx) };
}

/* New file replaces the stored readings inside the period it covers (so readings deleted in Renpho disappear),
   readings outside that period are kept. */
export function mergeRenpho(stored, parsed) {
  const rows = {};
  for (const [d, v] of Object.entries(stored?.rows || {})) if (d < parsed.first || d > parsed.last) rows[d] = v;
  Object.assign(rows, parsed.rows);
  return rows;
}

export function bodySource(S) {
  const m = S.body?.source || 'auto';
  if (m === 'renpho' || m === 'health') return m;
  return Object.keys(S.renpho?.rows || {}).length ? 'renpho' : 'health';
}

/* Daily view used by every calculation. Each day gets `_s`: the source of each field (renpho | manual | health). */
export function mergeLogs(logs, renpho, mode) {
  const rows = mode === 'renpho' ? (renpho?.rows || {}) : {};
  const first = Object.keys(rows).sort()[0] || null;
  const out = {};
  for (const d of new Set([...Object.keys(logs || {}), ...Object.keys(rows)])) {
    const raw = logs?.[d] || {}, man = raw.m || [], v = {}, s = {};
    for (const [k, x] of Object.entries(raw)) if (k !== 'm' && k !== 'ok' && x != null && x !== '') { v[k] = x; s[k] = man.includes(k) ? 'manual' : 'health'; }
    if (first) {
      const r = rows[d];
      for (const k of BODY_FIELDS) {
        if (r && r[k] != null) { v[k] = r[k]; s[k] = 'renpho'; }
        else if (s[k] === 'health' && d >= first) { delete v[k]; delete s[k]; }
      }
    }
    if (Object.keys(v).length) out[d] = { ...v, ...(raw.ok ? { ok: 1 } : {}), _s: s }; // ok: the person confirmed this as a full day of food
  }
  return out;
}

const pearson = (a, b) => {
  const n = a.length; if (n < 3) return null;
  const ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n;
  let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2; }
  return saa && sbb ? sab / Math.sqrt(saa * sbb) : null;
};
const slope = (x, y) => { const n = x.length, mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n; let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; } return sxx ? sxy / sxx : null; };
const dn = s => Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5);

/* Latest reading, change against the reading closest to 4 weeks earlier, and how closely the scale's fat estimate
   follows weight over the last 90 days. */
export function renphoStats(rows) {
  const keys = Object.keys(rows || {}).sort(); if (!keys.length) return null;
  const last = keys[keys.length - 1], L = rows[last];
  let ref = null, best = 1e9;
  for (const d of keys) { const gap = Math.abs(dn(last) - dn(d) - 28); if (dn(d) < dn(last) - 14 && gap < best && gap <= 10) { best = gap; ref = d; } }
  const recent = keys.filter(d => dn(d) >= dn(last) - 90 && rows[d].w && rows[d].fm != null && rows[d].bf != null);
  const W = recent.map(d => rows[d].w);
  return {
    last, latest: L, ref, prev: ref ? rows[ref] : null, n: recent.length,
    rWeightFat: recent.length >= 8 ? pearson(W, recent.map(d => rows[d].bf)) : null,
    fatPerKg: recent.length >= 8 ? slope(W, recent.map(d => rows[d].fm)) : null,
    lostSplit: recent.length >= 8 && recent.every(d => rows[d].ffm != null) ? slope(W, recent.map(d => rows[d].ffm)) : null
  };
}

/* ---------- DEXA-anchored body composition ----------
   A bioimpedance scale reads body fat with a personal bias (in muscular people it typically reads 4–6 points high)
   but follows changes reasonably well. A DEXA scan fixes the bias; the scale then carries the estimate forward.

   Anchor (one per DEXA scan with scale readings within `ANCHOR.days`):
   - DEXA fat mass = scan mass × scan bf %, where scan mass = (lean + BMC) ÷ (1 − bf) when lean is entered (the
     scan's own total), else the weight typed with the scan.
   - bias (kg) = mean scale fat mass of the nearby readings − DEXA fat mass. Scale fat mass is the CSV column, or
     weight × bf % when the column is absent.
   - massOff (kg) = DEXA mass − mean scale weight (clothes, food, the two machines): kept so the estimate reproduces
     the scan's own fat-free mass at the anchor. Limited to ±3 kg.
   - Fallback when the readings carry no fat mass (body fat only, no weight): the old point offset, scan bf − mean bf.
   Daily estimate at date d, from the medians of the scale readings of the 7 days ending on d:
     corrected fat mass = median fat mass − bias, mass = median weight + massOff,
     bf % = corrected fat mass ÷ mass, fat-free mass = mass − corrected fat mass, lean = fat-free mass − BMC.
   Between two anchors the bias moves linearly from one to the next; before the first anchor it is backcast
   ("estimated, pre-anchor"). Raw readings are never changed: everything is computed when read.
   Several anchors: a DEXA has its own error, so a new scan does not simply overwrite the last calibration. A small
   Kalman filter carries the bias (kg) and its slope (kg of false fat per kg of weight moved: how far the scale mistakes
   lean for fat when weight changes). One scan fixes the level; the slope starts at 0 and is learned from the second on.
   Uncertainty (1 SD, body-fat points), added in squares: the anchor's own (DEXA ±1.5, scale readings ±1 each), the
   readings behind the estimate, 0.1 a month, and the main one: `perKg` (0.3 kg of fat for every kg of weight moved
   since the anchor; 0.4 when the scale's fat simply follows weight), which shrinks as the slope is learned. perKg and
   perMonth are Forge estimates. Pre-anchor estimates carry 1 point more. */
export const ANCHOR = { days: 7, win: 7, dxaSd: 1.5, readSd: 1.0, sdMin: 1.2, preSd: 1.0, perMonth: 0.1, perKg: 0.3, perKgLock: 0.4, massMax: 3, rescanKg: 4, rescanDays: 183 };
const MONTH = 30.44;
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const median = a => { const b = [...a].sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2) : null; };
/* Fat mass of one scale reading: the CSV column, else weight × bf %. */
export const readingFm = r => r?.fm > 0 ? +r.fm : (r?.w > 0 && r?.bf > 0 ? r.w * r.bf / 100 : null);
/* The parts of a DEXA scan in kg. */
export function scanParts(s) {
  if (!(s?.bf > 0)) return null;
  const ffm0 = s.lean > 0 ? +s.lean + (+s.bmc || 0) : null;
  /* the fat mass printed on the report beats the rounded percentage, and settles what the percentage is a share of */
  const fm0 = s.fm > 0 && ffm0 ? +s.fm : null;
  const mass = fm0 ? ffm0 + fm0 : ffm0 ? ffm0 / (1 - s.bf / 100) : (s.weight > 0 ? +s.weight : null);
  const fm = fm0 || (mass ? mass * s.bf / 100 : null), bf = fm0 ? 100 * fm0 / mass : +s.bf;
  return { date: s.date, bf, mass, fm, ffm: mass ? mass - fm : null, lean: s.lean > 0 ? +s.lean : null, bmc: s.bmc > 0 ? +s.bmc : null, scan: s };
}
/* Do the parts of a scan add up? Fat ÷ (fat + lean + bone) against the percentage typed. A gap over 0.3 point means a
   typing slip, or a report whose percentage leaves bone out. null when there is nothing to compare. */
export function scanCheck(s) {
  if (!(s?.fm > 0 && s.lean > 0 && s.bf > 0)) return null;
  const mass = +s.fm + +s.lean + (+s.bmc || 0), bf = 100 * s.fm / mass;
  return { bf, mass, ok: Math.abs(bf - s.bf) <= 0.3 };
}
/* Uncertainty (1 SD, points) of the estimate: `days` and `dW` kg away from an anchor whose own uncertainty is `base`. */
export const bandSd = (days, { base = ANCHOR.dxaSd, dW = 0, mass = 80, perKg = ANCHOR.perKg, n = 0, pre = false } = {}) =>
  Math.hypot(base, ANCHOR.perMonth * Math.abs(days) / MONTH, 100 * perKg * dW / mass, n ? ANCHOR.readSd / Math.sqrt(n) : 0, pre ? ANCHOR.preSd : 0);
/* Every usable DEXA anchor, oldest first. */
export function dxaAnchors(rows, scans, maxDays = ANCHOR.days) {
  const out = [];
  for (const s of (scans || []).filter(x => x.method === 'dxa' && x.bf > 0 && x.date).sort((a, b) => a.date < b.date ? -1 : 1)) {
    const near = Object.entries(rows || {}).filter(([d, r]) => r.bf > 0 && Math.abs(dn(d) - dn(s.date)) <= maxDays);
    if (!near.length) continue;
    const P = scanParts(s), R = near.map(([, r]) => r);
    const fms = R.map(readingFm).filter(x => x != null), ws = R.filter(r => r.w > 0).map(r => +r.w), ffms = R.filter(r => r.ffm > 0).map(r => +r.ffm);
    const rFm = fms.length ? mean(fms) : null, rW = ws.length ? mean(ws) : null;
    const mode = rFm != null && P.fm != null ? 'fm' : 'pct';
    const massOff = P.mass && rW ? Math.max(-ANCHOR.massMax, Math.min(ANCHOR.massMax, P.mass - rW)) : 0;
    out.push({ date: s.date, dxa: P, n: near.length, mode, bias: mode === 'fm' ? rFm - P.fm : null, offset: P.bf - mean(R.map(r => +r.bf)),
      massOff, renphoBf: mean(R.map(r => +r.bf)), renphoFm: rFm, renphoW: rW, renphoFfm: ffms.length ? mean(ffms) : null,
      ffmGap: ffms.length && P.ffm ? mean(ffms) - P.ffm : null });
  }
  /* level and slope of the bias, scan by scan: each step uses only the scans up to it */
  const lock = (renphoStats(rows)?.rWeightFat ?? 0) > 0.9, v0 = (lock ? ANCHOR.perKgLock : ANCHOR.perKg) ** 2;
  let x = null, prev = null;
  for (const a of out) {
    const m = a.dxa.mass || a.renphoW || 80, R = (m / 100) ** 2 * (ANCHOR.dxaSd ** 2 + ANCHOR.readSd ** 2 / a.n);
    a.biasRaw = a.bias; a.lock = lock;
    if (a.mode === 'fm' && a.renphoW) {
      if (!x) x = { b: a.bias, k: 0, P: R, C: 0, V: v0 };
      else {
        const dW = a.renphoW - prev.renphoW, Q = (ANCHOR.perMonth * (dn(a.date) - dn(prev.date)) / MONTH * m / 100) ** 2;
        const b = x.b + x.k * dW, P = x.P + 2 * dW * x.C + dW * dW * x.V + Q, C = x.C + dW * x.V, y = a.bias - b, S = P + R;
        x = { b: b + P / S * y, k: x.k + C / S * y, P: P - P * P / S, C: C - C * P / S, V: x.V - C * C / S };
      }
      a.bias = x.b; prev = a;
    }
    a.slope = x ? x.k : 0; a.perKg = x ? Math.sqrt(x.V) : Math.sqrt(v0);
    a.sd0 = Math.max(ANCHOR.sdMin, 100 * Math.sqrt(x && a.mode === 'fm' && a.renphoW ? x.P : R) / m);
  }
  return out;
}
/* The scale medians of the `win` days ending on `date`. */
function windowAt(rows, date, win = ANCHOR.win) {
  const x = dn(date), R = Object.entries(rows || {}).filter(([d, r]) => r.bf > 0 && dn(d) <= x && dn(d) > x - win).map(([, r]) => r);
  if (!R.length) return null;
  const fms = R.map(readingFm).filter(v => v != null), ws = R.filter(r => r.w > 0).map(r => +r.w), ffms = R.filter(r => r.ffm > 0).map(r => +r.ffm);
  return { n: R.length, bf: median(R.map(r => +r.bf)), fm: fms.length ? median(fms) : null, w: ws.length ? median(ws) : null, ffm: ffms.length ? median(ffms) : null };
}
/* Corrected composition at `date` from the anchors (all of them, or only those on or before `upTo`). */
export function compAt(rows, anchors, date, { upTo = null } = {}) {
  const A0 = (anchors || []).filter(a => !upTo || a.date <= upTo); if (!A0.length) return null;
  const m = windowAt(rows, date); if (!m) return null;
  const x = dn(date), before = A0.filter(a => dn(a.date) <= x), after = A0.filter(a => dn(a.date) > x);
  const A = before[before.length - 1] || null, B = after[0] || null;
  const phase = A && B ? 'between' : A ? 'post' : 'pre';
  const f = A && B ? (x - dn(A.date)) / (dn(B.date) - dn(A.date)) : null, lerp = (a, b) => a + (b - a) * f;
  const pick = k => A && B ? (A[k] != null && B[k] != null ? lerp(A[k], B[k]) : null) : (A || B)[k];
  const near = !A ? B : !B ? A : (x - dn(A.date) <= dn(B.date) - x ? A : B);
  const days = Math.abs(x - dn(near.date)), dW = m.w != null && near.renphoW ? m.w - near.renphoW : 0;
  const sd = bandSd(days, { base: near.sd0, dW, mass: near.dxa.mass || m.w || 80, perKg: near.perKg, n: m.n, pre: phase === 'pre' });
  /* after the last scan (and before the first) the bias moves with weight by the learned slope; between two scans it is interpolated */
  const level = pick('bias'), bias = level != null && phase !== 'between' ? level + near.slope * dW : level, massOff = pick('massOff') || 0, bmc = near.dxa.bmc ?? (A || B).dxa.bmc;
  let bf, fm, mass = m.w != null ? m.w + massOff : null, mode;
  if (bias != null && m.fm != null && mass) { mode = 'fm'; fm = Math.max(0.03 * mass, m.fm - bias); bf = 100 * fm / mass; }
  else { mode = 'pct'; bf = m.bf + pick('offset'); fm = mass ? mass * bf / 100 : null; }
  const ffm = mass && fm != null ? mass - fm : null;
  return { date, phase, mode, bf, fm, mass, w: m.w, ffm, lean: ffm != null && bmc ? ffm - bmc : null, bmc, sd, lo: bf - sd, hi: bf + sd,
    ffmSd: mass ? mass * sd / 100 : null, n: m.n, days, dW, anchor: near.date, raw: { bf: m.bf, fm: m.fm, ffm: m.ffm } };
}
/* What the previous anchors predicted on the day of each later DEXA, against what the scan measured. */
export function anchorDrift(rows, anchors) {
  return (anchors || []).slice(1).map((a, i) => {
    const prevDate = anchors[i].date, est = compAt(rows, anchors.slice(0, i + 1), a.date);
    if (!est) return null;
    return { date: a.date, prev: prevDate, est: est.bf, estSd: est.sd, dxa: a.dxa.bf, d: a.dxa.bf - est.bf, dFm: est.fm != null && a.dxa.fm != null ? a.dxa.fm - est.fm : null, ...(bar => ({ bar, within: Math.abs(a.dxa.bf - est.bf) <= bar }))(1.645 * Math.hypot(est.sd, ANCHOR.dxaSd)) }; // both the estimate and the new scan carry error: 90 % range of their gap
  }).filter(Boolean);
}
/* Summary of the calibration in force, used by the screens. Older fields kept: offset (points), dxaDate, dxaBf,
   renphoBf, n, ageDays, sd, ffmGap. */
export function dxaCalibration(rows, scans, maxDays = ANCHOR.days, asOf = null) {
  const anchors = dxaAnchors(rows, scans, maxDays); if (!anchors.length) return null;
  const a = anchors[anchors.length - 1], lastDay = Object.keys(rows || {}).sort().pop();
  const age = Math.max(0, dn(asOf || lastDay || a.date) - dn(a.date)), drift = anchorDrift(rows, anchors);
  const cur = lastDay ? compAt(rows, anchors, lastDay) : null, dW = cur?.phase === 'post' ? cur.dW : 0;
  /* time for a new scan: the calibration is only as good as the body it was made on */
  const rescan = Math.abs(dW) >= ANCHOR.rescanKg ? { k: 'kg', dW } : age >= ANCHOR.rescanDays ? { k: 'days', days: age } : null;
  return { ...a, anchors, dW, rescan, offset: a.offset, dxaDate: a.date, dxaBf: a.dxa.bf, dxaFm: a.dxa.fm, dxaFfm: a.dxa.ffm, ageDays: age, sd: cur ? cur.sd : bandSd(age, { base: a.sd0 }), drift: drift[drift.length - 1] || null, drifts: drift };
}
/* Corrected series for every scale reading (rolling 7-day medians), oldest first: the backcast and the forecast. */
export function compSeries(rows, anchors) {
  if (!anchors?.length) return [];
  return Object.keys(rows || {}).filter(d => rows[d].bf > 0).sort().map(d => compAt(rows, anchors, d)).filter(Boolean);
}

/* Does the tape agree with the calibrated scale on the change since the scan? navy: tape → body fat %. Needs a tape within
   14 days of the anchor and one at least 30 days later, close to the estimate `est`. The level of either method cancels
   out; a gap over 3 points in the change says that one of them has drifted. */
export function tapeCheck(tapes, anchor, est, navy) {
  if (!anchor || !est || est.phase !== 'post') return null;
  const T = (tapes || []).map(x => ({ x: dn(x.date), v: navy(x) })).filter(x => x.v != null), a = dn(anchor.date), e = dn(est.date);
  const near = (d, max, ok = () => true) => T.filter(t => Math.abs(t.x - d) <= max && ok(t)).sort((p, q) => Math.abs(p.x - d) - Math.abs(q.x - d))[0];
  const t0 = near(a, 14), t1 = near(e, 21, t => t0 && t.x - t0.x >= 30); if (!t0 || !t1) return null;
  const dTape = t1.v - t0.v, dScale = est.bf - anchor.dxa.bf;
  return { dTape, dScale, gap: dScale - dTape, flag: Math.abs(dScale - dTape) > 3 };
}

/* Body-fat history from the merged daily view: one reading a day (scale, typed or Apple Health). The scale's
   readings are replaced by the DEXA-anchored estimate when `opts.corr` (a Map date → compAt result) has one, else
   shifted by `opts.offset`; the raw reading is kept on each point (`raw`), with the band (`sd`) and the `phase`. A scale reading swings one to two points with water
   from one day to the next, so the trend is smoothed exponentially (per day, so gaps count). With weight on the same
   days, the same smoothing on weight splits a change into fat mass and lean mass. */
export function bfHistory(L, opts = {}) {
  const off = opts.offset || 0, alpha = opts.alpha ?? 0.15;
  const days = Object.keys(L || {}).filter(d => L[d].bf > 2 && L[d].bf < 70).sort();
  if (!days.length) return null;
  let tr = null, wt = null, px = null, pwx = null;
  const counts = { renpho: 0, manual: 0, health: 0 };
  const pts = days.map(d => {
    const r = L[d], src = r._s?.bf || 'health', c = src === 'renpho' ? opts.corr?.get(d) : null, bf = c ? c.bf : r.bf + (src === 'renpho' ? off : 0), x = dn(d);
    counts[src] = (counts[src] || 0) + 1;
    tr = tr == null ? bf : tr + (1 - (1 - alpha) ** Math.min(60, x - px)) * (bf - tr); px = x;
    const w = r.w > 0 ? r.w : null;
    if (w) { wt = wt == null ? w : wt + (1 - (1 - alpha) ** Math.min(60, x - pwx)) * (w - wt); pwx = x; }
    const fm = wt != null ? wt * tr / 100 : null;
    return { d, x, bf, raw: r.bf, src, trend: tr, w, wTrend: wt, fm, lean: fm != null ? wt - fm : null, sd: c ? c.sd : null, phase: c ? c.phase : null };
  });
  const last = pts[pts.length - 1];
  const change = n => {
    let ref = null, best = 1e9;
    for (const p of pts) { const gap = Math.abs(last.x - p.x - n); if (p.x < last.x && gap < best && gap <= Math.max(4, n * 0.25)) { best = gap; ref = p; } }
    if (!ref) return null;
    return { from: ref.d, days: last.x - ref.x, bf: last.trend - ref.trend, fm: last.fm != null && ref.fm != null ? last.fm - ref.fm : null, lean: last.lean != null && ref.lean != null ? last.lean - ref.lean : null };
  };
  // weekly means, weeks starting on Monday
  const wk = new Map();
  for (const p of pts) { const mon = p.x - ((p.x + 3) % 7); const e = wk.get(mon) || { x: mon, sum: 0, n: 0 }; e.sum += p.bf; e.n++; wk.set(mon, e); }
  const weeks = [...wk.values()].sort((a, b) => a.x - b.x).map(e => ({ start: new Date(e.x * 864e5).toISOString().slice(0, 10), mean: e.sum / e.n, n: e.n }));
  // rate over the last four weeks, from the raw readings
  const r28 = pts.filter(p => p.x > last.x - 28);
  const ratePerWeek = r28.length >= 6 && r28[r28.length - 1].x - r28[0].x >= 14 ? slope(r28.map(p => p.x), r28.map(p => p.bf)) * 7 : null;
  const bfs = pts.map(p => p.bf);
  return { pts, last, weeks, ch30: change(30), ch90: change(90), ch365: change(365), ratePerWeek, counts, offset: off, min: Math.min(...bfs), max: Math.max(...bfs), lowest: pts.reduce((m, p) => p.trend < m.trend ? p : m, pts[0]) };
}
