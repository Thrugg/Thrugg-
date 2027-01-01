/* Forge — screens. Vanilla JS: each screen is a function of the derived model; inputs bind to state paths. */
import { sleepBetween } from './links.js';
import { S, save, set, upsert, remove, logDay, uid, storeImage, getPhoto, delPhoto, exportBackup, importBackup, reset, clearPhotos, replace, confirmDay, checkDay, markSup, upsertFnd, removeFnd } from './store.js';
import { demoState } from './demo.js';
import * as C from './calc.js';
import * as F from './foundations.js';
import { CATALOGUE, INTENSITIES, EVENTS, TIERS, TIER_P, DOMAINS, SOURCES, DATA_VERSION, HELPLINES, FORM_DAYS, BATTERY, BATTERY_SLOTS, ROBUST, DIET } from './data.js';
import * as B from './battery.js';
const LEAN_KEY = 'lean';
import { t, setLang, getLang, nf, df } from './i18n.js';
import { line, radar, pctBar, stack, ring, bars } from './charts.js';
import { parseShortcut, readHealthFile, summarise, num } from './health.js';
import { analyse, editor, measure } from './photo.js';
import { parseRenphoCsv, mergeRenpho, mergeLogs, bodySource, renphoStats, dxaCalibration, bfHistory, compAt, compSeries, scanCheck, tapeCheck, ANCHOR } from './renpho.js';
import { weekStart, coreQuests, stepsGoal, season, seasonRecap, weeklyReview, bosses, duelEncode, duelDecode, duelScore, vo2Band, whtrBand, stanceBand, SEASON_WEEKS, signals, rhrShift } from './coach.js';
export const VERSION = '2027.01.01a';

const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
let tab = 'today', previewMode = null, ob = null, bfRange = 180;
const ui = { photoUrls: {}, open: {}, rival: null, lens: 'trained' };

/* ---------- units ---------- */
const imp = () => S.profile.units === 'imperial';
const kgShow = v => v == null ? null : imp() ? v * 2.20462 : v, kgRead = v => v == null || v === '' ? null : imp() ? +v / 2.20462 : +v, kgU = () => imp() ? 'lb' : 'kg';
const cmShow = v => v == null ? null : imp() ? v / 2.54 : v, cmRead = v => v == null || v === '' ? null : imp() ? +v * 2.54 : +v, cmU = () => imp() ? 'in' : 'cm';
const r2 = v => v == null ? '' : Math.round(v * 100) / 100; // scans are typed from a report: keep its decimals
const r1 = v => v == null ? '' : Math.round(v * 10) / 10;
export const fmtTime = s => { if (s == null || !isFinite(s)) return '–'; if (s < 60) return s.toFixed(s < 30 ? 2 : 1); if (s >= 3600) { const h = Math.floor(s / 3600), m = Math.floor((s - 3600 * h) / 60), r = Math.round(s - 3600 * h - 60 * m); return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`; } const m = Math.floor(s / 60), r = s - 60 * m; return s >= 600 ? `${m}:${String(Math.round(r)).padStart(2, '0')}` : `${m}:${r.toFixed(1).padStart(4, '0')}`; };
export const dec = v => v == null ? v : String(v).trim().replace(/\s/g, '').replace(',', '.');
export const parseTime = str => { if (str == null || str === '') return null; const s = String(str).trim().replace(',', '.'); let m = s.match(/^(\d+):(\d{2}):(\d{2}(?:\.\d+)?)$/); if (m) return +m[1] * 3600 + +m[2] * 60 + +m[3]; m = s.match(/^(\d+):(\d{1,2}(?:\.\d+)?)$/); return m ? +m[1] * 60 + +m[2] : (isFinite(+s) ? +s : null); };

/* ---------- small builders ---------- */
const field = (label, input, hint) => `<label class="field"><span>${label}</span>${input}${hint ? `<small>${hint}</small>` : ''}</label>`;
const numIn = (bind, val, { conv, step = 'any', ph = '', unit } = {}) => `<div class="inp">${'<input type="text" inputmode="decimal" autocomplete="off" data-step="' + step + '" data-bind="' + bind + '"' + (conv ? ` data-conv="${conv}"` : '') + ` value="${val ?? ''}" placeholder="${ph}">`}${unit ? `<em>${unit}</em>` : ''}</div>`;
const selIn = (bind, val, opts, attrs = '') => `<select data-bind="${bind}" ${attrs}>${opts.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(val) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
const chk = (bind, val, label) => `<label class="chk"><input type="checkbox" data-bind="${bind}"${val ? ' checked' : ''}><span>${label}</span></label>`;
const card = (title, body, cls = '') => `<section class="card rise ${cls}">${title ? `<h2>${title}</h2>` : ''}${body}</section>`;
const chip = (txt, cls = '') => `<span class="chip ${cls}">${esc(txt)}</span>`;
const how = (title, body, key = title) => `<details class="how" data-k="${esc(key)}"${ui.open[key] ? ' open' : ''}><summary>${title}</summary><div>${body}</div></details>`;
/* Progress as a bar of steel being heated: the colour at the tip runs from dull red to white-hot as it fills. */
const heat = frac => { const p = C.clamp(frac || 0, 0, 1) * 100; return `<div class="prog${p >= 90 ? ' hot' : ''}" role="img" aria-label="${Math.round(p)} %"><i style="width:${p}%;background-size:${p > 1 ? 10000 / p : 10000}% 100%"></i></div>`; };
const notches = (n, goal) => `<span class="notch" aria-hidden="true">${Array.from({ length: goal }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
const median = a => { const x = [...a].sort((p, q) => p - q); return x.length % 2 ? x[x.length >> 1] : (x[x.length / 2 - 1] + x[x.length / 2]) / 2; };
const signed = (v, d = 2) => (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d);
const confChip = c => chip(`${t('common.confidence')}: ${t('common.conf.' + c)}`, 'c-' + c);
const tierName = i => { const ti = TIERS[i]; const k = S.profile.variant === 'f' && ti.f ? ti.f : ti.id; return t('tier.' + k); };
const tierBadge = i => `<span class="tier t${i}">${esc(tierName(i)[0])}</span>`;
const toast = msg => { const el = $('#toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600); };
const rnd = (v, s) => Math.round(v / s) * s;

/* ---------- derived model ---------- */
function navyOffset() {
  const pairs = [];
  for (const s of S.scans.filter(x => x.method === 'dxa' && x.bf)) for (const tp of S.tapes) if (Math.abs(C.dayNum(s.date) - C.dayNum(tp.date)) <= 14) { const nv = C.bfNavy(S.profile.sex, S.profile.cm, tp.neck, tp.waist, tp.hip); if (nv != null) pairs.push(s.bf - nv); }
  return pairs.length ? { v: 0.7 * C.mean(pairs), n: pairs.length } : null;
}
export function photoCal() {
  for (const ph of [...S.photos].filter(x => x.result?.raw).sort((a, b) => a.date < b.date ? 1 : -1)) {
    const tp = S.tapes.find(x => Math.abs(C.dayNum(x.date) - C.dayNum(ph.date)) <= 7);
    if (tp?.waist) return { waist: tp.waist / ph.result.raw.waist, neck: tp.neck ? tp.neck / ph.result.raw.neck : 1, hip: tp.hip ? tp.hip / ph.result.raw.hip : 1, date: tp.date };
  }
  return null;
}
function bodyFat(kg, age, L, comp) {
  const p = S.profile, td = C.today(), items = [], stale = [];
  const anchorDates = new Set((comp?.cal.anchors || []).map(a => a.date));
  const within = (d, n) => d && C.dayNum(td) - C.dayNum(d) <= n;
  const scans = [...S.scans].filter(s => s.bf).sort((a, b) => a.date < b.date ? 1 : -1);
  /* a DEXA that anchors the scale is already inside the calibrated estimate: listed, not counted twice */
  scans.slice(0, 4).forEach((s, i) => anchorDates.has(s.date) && s.method === 'dxa' ? stale.push({ method: s.method, value: s.bf, date: s.date, anchor: true }) : (i === 0 && within(s.date, 30) ? items : stale).push({ method: s.method, value: s.bf, sd: C.BF_SD[s.method] || 4.5, date: s.date }));
  const biaAll = Object.entries(L).filter(([d, v]) => v.bf > 0 && within(d, 30)).sort();
  if (biaAll.length) { const lastD = biaAll[biaAll.length - 1][0], wk = biaAll.filter(([d]) => C.dayNum(lastD) - C.dayNum(d) < 7); const isR = L[lastD]._s?.bf === 'renpho', cal = isR && comp ? comp : null;
    items.push({ method: 'bia', value: cal ? cal.bf : median(wk.map(([, v]) => v.bf)), sd: cal ? cal.sd : C.BF_SD.bia, date: lastD, n: cal ? cal.n : wk.length, renpho: isR, cal, raw: cal ? cal.raw.bf : null }); }
  const tape = [...S.tapes].sort((a, b) => a.date < b.date ? 1 : -1)[0];
  if (tape && p.cm) {
    const off = navyOffset(), arr = within(tape.date, 30) ? items : stale;
    const nv = C.bfNavy(p.sex, p.cm, tape.neck, tape.waist, tape.hip), rf = C.bfRFM(p.sex, p.cm, tape.waist);
    if (nv != null) arr.push({ method: 'navy', value: nv + (off?.v || 0), sd: off ? 3.0 : C.BF_SD.navy, date: tape.date, cal: !!off });
    if (rf != null) arr.push({ method: 'rfm', value: rf, sd: C.BF_SD.rfm, date: tape.date });
  }
  const ph = [...S.photos].filter(x => x.result && !x.result.cropped).sort((a, b) => a.date < b.date ? 1 : -1)[0];
  if (ph) { const arr = within(ph.date, 30) ? items : stale; const sd = ph.result.calibrated ? 4.2 : C.BF_SD.navy_photo; if (ph.result.navy) arr.push({ method: 'navy_photo', value: ph.result.navy, sd, date: ph.date }); if (ph.result.rfm) arr.push({ method: 'rfm_photo', value: ph.result.rfm, sd, date: ph.date }); }
  if (p.bfSelf && within(p.bfSelfDate, 60)) items.push({ method: 'visual', value: +p.bfSelf, sd: C.BF_SD.visual, date: p.bfSelfDate });
  let usable = items.length > 0;
  if (!items.length && kg && p.cm && p.sex) { const tr = (S.activity.years || 0) >= 1; items.push({ method: 'deurenberg', value: C.bfDeurenberg(p.sex, C.bmi(kg, p.cm), age), sd: tr ? C.BF_SD.deurenberg_trained : C.BF_SD.deurenberg, date: td, fallback: true }); }
  return { ens: C.bfEnsemble(items), usable, stale };
}
/* The DEXA-anchored scale estimate (renpho.js) for the latest scale reading, when the body source is the scale, a DEXA
   anchors it and the latest reading is under 30 days old. src: 'dxa' within a week of the scan, else 'dxaCal'. */
function composition(src) {
  if (src !== 'renpho') return null;
  const rows = S.renpho.rows, td = C.today(), cal = dxaCalibration(rows, S.scans, ANCHOR.days, td); if (!cal) return null;
  const last = Object.keys(rows).filter(d => rows[d].bf > 0).sort().pop();
  if (!last || C.dayNum(td) - C.dayNum(last) > 30) return null;
  const e = compAt(rows, cal.anchors, last);
  return e && e.ffm != null ? { ...e, src: e.days <= ANCHOR.days && cal.anchors.length === 1 ? 'dxa' : 'dxaCal', cal,
    tape: tapeCheck(S.tapes, cal, e, x => C.bfNavy(S.profile.sex, S.profile.cm, x.neck, x.waist, x.hip)) } : null;
}
/* Where a fat-free mass without a DEXA anchor comes from: the method carrying most weight in the ensemble. */
function ffmSource(bfx) {
  const top = (bfx.ens?.items || []).reduce((a, b) => !a || (b.weight || 0) > (a.weight || 0) ? b : a, null);
  return !top ? 'est' : top.method === 'dxa' ? 'dxa' : top.method === 'bia' || top.method === 'bia_pro' ? 'scale' : 'est';
}
export function model(modeOverride) {
  const p = S.profile, a = S.activity, age = C.ageAt(p.dob) ?? 30;
  const src = bodySource(S), L = mergeLogs(S.logs, S.renpho, src);
  const series = C.trendSeries(Object.entries(L).filter(([, v]) => v.w > 0).map(([date, v]) => ({ date, w: v.w })));
  const kg = series.length ? series[series.length - 1].trend : null;
  const comp = composition(src), bfx = bodyFat(kg, age, L, comp);
  /* With a DEXA anchor, body fat, fat mass and fat-free mass come straight from the calibrated scale estimate
     (fat-free mass = mass − corrected fat mass); otherwise from the ensemble of methods applied to the trend weight. */
  const ensBf = bfx.usable ? bfx.ens?.value ?? null : null, bf = comp ? comp.bf : ensBf, bfSd = comp ? comp.sd : bfx.usable ? bfx.ens?.sd ?? null : null;
  const ffm = comp ? comp.ffm : bf != null && kg ? kg * (1 - bf / 100) : null, fmKg = comp ? comp.fm : bf != null && kg ? kg * bf / 100 : (kg ? kg * (p.sex === 'm' ? 0.2 : 0.3) : null);
  const ffmInfo = ffm == null ? null : comp ? { src: comp.src, sd: comp.ffmSd, date: comp.date, phase: comp.phase, lean: comp.lean, leanSrc: comp.src }
    : { src: ffmSource(bfx), sd: kg * (bfSd || 3) / 100, date: bfx.ens?.items?.[0]?.date || C.today() };
  const ok = !!(p.sex && p.cm && kg && p.dob);
  const blockDeficit = !!(S.safety.under18 || S.safety.preg || S.safety.ed || S.safety.med);
  const out = { p, a, age, series, kg, bfx, bf, bfSd, ffm, fmKg, ffmInfo, comp, ok, blockDeficit, L, src };
  out.bmiV = kg && p.cm ? C.bmi(kg, p.cm) : null;
  if (ok) {
    const pred = C.predictTdee({ sex: p.sex, kg, cm: p.cm, age, ffm, bfSd, trainingYears: a.years, stepsAvg: a.stepsAvg, stepsIncludeWorkouts: a.stepsInc, strideCm: a.strideCm, walkSpeed: a.walkSpeed, flightsAvg: a.flights, occupation: a.occupation, sleepH: a.sleepH, workouts: a.workouts });
    const obs = C.adaptiveTdee(L, { fmKg, trained: pred.trained, phaseStart: S.plan.applied });
    const tdee = C.blend(pred.tdee, pred.sd, obs);
    const rec = C.recommendMode({ sex: p.sex, bf, bfSd, ffmiN: ffm ? C.ffmiNorm(ffm, p.cm) : null, trainingYears: a.years, bmiV: out.bmiV, blockDeficit });
    const mode = modeOverride || S.plan.mode || rec.mode;
    const plan = C.makePlan({ mode, ratePct: S.plan.ratePct, tdee: tdee.value, kg, cm: p.cm, ffm, fmKg, sex: p.sex, trained: pred.trained, exerciseDay: pred.exercise + pred.epoc, rmr: pred.rmr.value, fatPct: S.plan.fatPct, meals: S.plan.meals, trainingYears: a.years, blockDeficit, customKcal: S.plan.customKcal, slow: rec.slow && mode === 'bulk', bfSd });
    Object.assign(out, { pred, obs, tdee, rec, mode, plan });
  }
  out.leanP = bf != null && !S.safety.ed && !S.safety.under18 && p.sex ? 1 - C.pctFromAnchors(bf, C.bfAnchors(p.sex, age).A) : null;
  out.who = { sex: p.sex || 'm', kg: kg || (p.sex === 'f' ? 62 : 80), age, dob: p.dob || null };
  out.ar = p.sex ? C.arena(S.prs, out.who, out.leanP) : null;
  out.noFood = !!(S.safety.ed || p.calm); // calm mode: no calorie numbers on Today, no calorie quest
  out.cctx = { stepsGoal: stepsGoal(a.stepsAvg), noFood: out.noFood };
  return out;
}

const readJSON = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
/* ---------- shared pieces ---------- */
function workoutsEditor() {
  const types = Object.entries(CATALOGUE).map(([id, c]) => [id, c[getLang()]]);
  const ws = S.activity.workouts;
  return `<div class="wlist">${ws.map((w, i) => {
    const c = CATALOGUE[w.type] || CATALOGUE.other, b = `activity.workouts.${i}.`;
    const extra = c.pace ? field(t('fuel.pace'), numIn(b + 'paceKmh', w.paceKmh, { ph: '10' })) : c.watts ? field(t('fuel.watts'), numIn(b + 'watts', w.watts, { ph: '150' })) : '';
    const lbl = c.lift ? 'fuel.intS.' : 'fuel.int.';
    const hint = w.src === 'cordee' ? `<p class="xs muted">${t('links.fromCordee', { n: w.n || 0 })}</p>` : w.src === 'health' ? `<p class="xs muted">${t('fuel.fromHealthNote')}${w.watchKcal ? ' · ' + t('fuel.watchSession', { k: nf(w.watchKcal) }) : ''}${w.spm != null ? ' · ' + t('fuel.spm', { s: nf(w.spm) }) : ''}</p>` : '';
    return `<div class="wrow">${field(t('fuel.type'), selIn(b + 'type', w.type, types))}<div class="g3">${field(t('fuel.minutes'), numIn(b + 'minutes', w.minutes, { step: 5 }))}${field(t('fuel.per'), numIn(b + 'perWeek', w.perWeek, { step: 0.5 }))}${extra}</div>${field(t('fuel.intensity'), selIn(b + 'intensity', w.intensity, INTENSITIES.map(k => [k, t(lbl + k)])))}${hint}<button class="lnk danger" data-act="wdel" data-i="${i}">${t('common.del')}</button></div>`;
  }).join('')}</div><button class="btn ghost" data-act="wadd">+ ${t('ob.addWorkout')}</button>`;
}
/* the week of training at a glance; the full editor folds away under it */
function sessionSummary() {
  const ws = S.activity.workouts; if (!ws.length) return `<p class="muted">${t('fuel.noSessions')}</p>`;
  const mins = ws.reduce((a, w) => a + (+w.minutes || 0) * (+w.perWeek || 0), 0);
  return `<ul class="sess">${ws.map(w => `<li><b>${esc((CATALOGUE[w.type] || CATALOGUE.other)[getLang()])}</b><span>${t('fuel.sessLine', { n: nf(+w.perWeek || 0, (+w.perWeek || 0) % 1 ? 1 : 0), m: nf(+w.minutes || 0) })}</span></li>`).join('')}</ul><p class="muted xs">${t('fuel.sessTotal', { h: nf(mins / 60, 1) })}</p>`;
}
const kcalBand = tdee => `${nf(rnd(tdee.value - tdee.sd, 50))}–${nf(rnd(tdee.value + tdee.sd, 50))}`;

/* ---------- TODAY ---------- */
const lastOf = list => [...list].sort((a, b) => a.date < b.date ? 1 : -1)[0];
const daysSince = d => d ? C.dayNum(C.today()) - C.dayNum(d) : Infinity;
const tipOff = k => { try { return localStorage.getItem('forge.tip.' + k) === '1'; } catch (e) { return false; } };
function installTip() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone;
  if (!ios || standalone || tipOff('install')) return '';
  return `<section class="card note"><h2>${t('today.installT')}</h2><p>${t('today.install')}</p><button class="btn ghost sm" data-act="tipoff" data-k="install">${t('common.gotIt')}</button></section>`;
}
function seasonStrip(se) {
  return `<button class="season" data-act="season"><span>${t('season.label', { n: se.n, w: se.week, m: SEASON_WEEKS })}</span><span class="pips" aria-hidden="true">${se.weeks.map(w => `<i class="${w.score == null ? 'fut' : 's' + Math.round(3 * w.score / (w.of || 3))}${w.current ? ' cur' : ''}"></i>`).join('')}</span></button>`;
}
function sideQuest(M, td) {
  const best = M.ar?.best || {}, bs = bosses(best, 1);
  if (bs.length && bs[0].rel <= 0.06) { const b = bs[0]; return { act: 'event', attrs: `data-id="${b.id}"`, text: t('quest.boss', { ev: t('arena.ev.' + b.id), v: fmtVal(b.id, b.target), to: b.level ? 'FFA ' + b.level : tierName(b.tier)[0] }) }; }
  const old = Object.values(best).filter(b => daysSince(b.pr.date) > 365).sort((x, y) => x.pr.date < y.pr.date ? -1 : 1)[0];
  if (old) return { act: 'event', attrs: `data-id="${old.pr.event}"`, text: t('quest.retest', { ev: t('arena.ev.' + old.pr.event), d: df(old.pr.date, { month: 'short', year: 'numeric' }) }) };
  if (daysSince(lastOf(S.tapes)?.date) > 7) return { act: 'tape', attrs: '', text: t('quest.tape') };
  if (daysSince(lastOf(S.vitals)?.date) > 90) return { act: 'vitals', attrs: '', text: t('quest.vitals') };
  if (daysSince(lastOf(S.photos)?.date) > 28) return { act: 'tab', attrs: 'data-tab="physique"', text: t('quest.photo') };
  return null;
}
function questCard(M, td) {
  const ws = weekStart(td), q = coreQuests(M.L, M.cctx, ws, td), left = 7 - (C.dayNum(td) - C.dayNum(ws));
  let h = `<ul class="quests">${q.map(x => `<li class="${x.done ? 'done' : ''}"><div><b>${t('quest.' + x.id, { n: nf(x.steps) })}</b><small>${x.done ? t('quest.done') : t('quest.prog', { n: Math.min(x.n, x.goal), g: x.goal })}</small></div>${notches(x.n, x.goal)}</li>`).join('')}</ul>`;
  const side = sideQuest(M, td);
  if (side) h += `<div class="side" data-act="${side.act}" ${side.attrs}><small>${t('quest.side')}</small><b>${side.text}</b></div>`;
  return card(t('quest.title'), `<p class="muted xs">${t(left === 1 ? 'quest.lead1' : 'quest.lead', { d: left })}</p>` + h, 'questc');
}
function reviewCard(M, td) {
  const R = weeklyReview(M.L, { td, series: M.series, plan: S.plan.mode && M.plan ? M.plan : null, mode: S.plan.mode ? M.mode : null, stepsAvg: S.activity.stepsAvg, noFood: M.noFood });
  if (!R.any) return '';
  const kgS = v => `${signed(kgShow(v))} ${kgU()}`, tiles = [], dm = { day: 'numeric', month: 'short' };
  if (R.delta != null) tiles.push([t('review.trend'), `${signed(kgShow(R.delta))}<i> ${kgU()}</i>`, R.expected != null && Math.abs(R.expected) > 0.01 ? t('review.plan', { v: kgS(R.expected) }) : t('review.noPlan')]);
  if (!M.noFood && R.intake != null) tiles.push([t('review.intake'), nf(rnd(R.intake, 10)), R.target ? t('review.target', { v: nf(rnd(R.target, 10)), n: R.kN }) : t('review.days', { n: R.kN })]);
  if (R.steps != null) tiles.push([t('review.steps'), nf(rnd(R.steps, 100)), t('review.assumed', { v: nf(R.stepsAssumed) })]);
  const P = M.pred, dk = P && R.steps != null && R.stepsAssumed ? Math.abs(R.steps - R.stepsAssumed) * C.strideM(S.profile.sex, S.profile.cm, S.activity.strideCm) / 1000 * M.kg * P.kcalPerKgKm / 0.9 : 0;
  const vars = { s: nf(rnd(R.steps || 0, 100)), a: nf(R.stepsAssumed || 0), k: nf(rnd(dk, 10)), d: R.delta != null ? kgS(R.delta) : '', e: R.expected != null ? kgS(R.expected) : '', i: nf(rnd(R.intake || 0, 10)), tg: nf(rnd(R.target || 0, 10)) };
  const sl = sleepBetween(readJSON('nocturne.v1'), R.from, R.to);
  if (sl) tiles.push([t('links.sleep'), `${Math.floor(sl.avg / 60)} h ${String(sl.avg % 60).padStart(2, '0')}`, sl.short ? t('links.short', { n: sl.short, of: sl.nights }) : t('links.nights', { n: sl.nights })]);
  const sleepNote = sl && sl.short >= 3 ? `<p class="rv">${t('links.shortNote', { n: sl.short })}</p>` : '';
  const fix = (R.adjust === 'stepsLow' || R.adjust === 'stepsHigh') ? `<button class="btn ghost sm" data-act="usesteps" data-v="${Math.round(R.steps / 100) * 100}">${t('review.useSteps', { s: vars.s })}</button>` : '';
  return card(t('review.title'), `<p class="muted xs">${df(R.from, dm)} – ${df(R.to, dm)}</p>${tiles.length ? `<div class="tiles">${tiles.map(([l, v, sub]) => `<div><span>${l}</span><b>${v}</b><small>${sub}</small></div>`).join('')}</div>` : ''}${R.win ? `<p class="rv win"><b>${t('review.winL')}</b> ${t('review.win.' + R.win, vars)}</p>` : ''}<p class="rv adj"><b>${t('review.adjL')}</b> ${t('review.adj.' + R.adjust, vars)}</p>${fix}${sleepNote}`);
}
/* ---------- signals: one sentence each, with the numbers set in gold ---------- */
const rich = s => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/~([^~]+)~/g, '<b class="fig">$1</b>');
const SIG_IC = { good: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', warn: '<path d="M12 7v6M12 16.5v.5"/>', bad: '<path d="M12 7v6M12 16.5v.5"/>', info: '<path d="M12 11v6M12 7.5v.5"/>' };
function signalsCard(M, td, R, sl) {
  if (!M.ok) return '';
  let eta = null;
  const goal = S.plan.goalKg, pl = M.plan;
  if (goal > 0 && pl && pl.ed && S.plan.mode) eta = C.etaWeeks({ kg: M.kg, goal, tdee: M.tdee.value, sd: M.tdee.sd, kcal: pl.kcal, ed: pl.ed, kPerKg: M.pred.kPerKg });
  const list = signals({ R, plan: S.plan.mode ? pl : null, mode: S.plan.mode ? M.mode : null, eta, goal, sleep: sl, L: M.L, td, obs: M.obs, pred: M.pred, best: M.ar?.best, status: M.ar?.status, battery: M.ar ? B.batteryDue(S.prs, td) : null, rescan: S.safety.ed ? null : M.comp?.cal.rescan, noFood: M.noFood }).filter(x => !(M.noFood && /^(ea|tdee)/.test(x.k))).slice(0, 6);
  if (!list.length) return '';
  const kgS = v => `${signed(kgShow(v))} ${kgU()}`, wd = w => df(C.addDays(td, Math.round(w * 7)), { day: 'numeric', month: 'short' }), hm = m => `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
  const fmt = x => { const v = x.v; switch (x.k) {
    case 'onPace': case 'tooFast': case 'slow': case 'bulkFast': case 'bulkSlow': return { d: kgS(v.d), e: kgS(v.e), k: nf(v.k) };
    case 'eta': return { g: `${nf(kgShow(v.g), 1)} ${kgU()}`, mid: wd(v.mid), lo: v.lo != null ? wd(v.lo) : '…', hi: v.hi != null ? wd(v.hi) : t('fuel.etaOpen') };
    case 'protOk': case 'protLow': return { p: nf(v.p), t: nf(v.t), g: nf(v.g) };
    case 'stepsLow': case 'stepsHigh': return { s: nf(v.s), a: nf(v.a) };
    case 'sleepOk': return { m: hm(v.m) };
    case 'rhrUp': case 'rhrDown': return { d: nf(Math.abs(v.d)), now: nf(v.now), base: nf(v.base) };
    case 'tdeeHigh': case 'tdeeLow': return { o: nf(v.o), f: nf(v.f) };
    case 'boss': return { ev: t('arena.ev.' + v.id), v: fmtVal(v.id, v.target), to: v.level ? 'FFA ' + v.level : tierName(v.tier)[0] };
    case 'retestDue': return { n: v.n, list: v.list.slice(0, 4).map(id => t('arena.ev.' + id)).join(', ') + (v.list.length > 4 ? '…' : '') };
    case 'batteryDue': return { days: v.days };
    case 'rescanKg': return { w: `${nf(kgShow(Math.abs(v.dW)), 1)} ${kgU()}` };
    case 'rescanDays': return { n: Math.round(v.days / 30.44) };
    default: return v; } };
  const btn = x => { const a = x.act; if (!a) return '';
    if (a.act === 'usesteps') return `<button class="btn ghost sm" data-act="usesteps" data-v="${a.v}">${t('review.useSteps', { s: nf(a.v) })}</button>`;
    if (a.act === 'event') return `<button class="lnk go" data-act="event" data-id="${a.id}">${t('sig.act.event')}</button>`;
    if (a.act === 'battery') return `<button class="lnk go" data-act="battery">${t('sig.act.battery')}</button>`;
    return `<button class="lnk go" data-act="tab" data-tab="${a.tab}">${t('sig.act.' + a.tab)}</button>`; };
  const key = x => x.k === 'retestDue' && x.v.n === 1 ? 'retestDue1' : x.k === 'batteryDue' && x.v.never ? 'batteryNever' : x.k;
  const good = list.filter(x => x.tone === 'good').length, warn = list.filter(x => x.tone === 'warn' || x.tone === 'bad').length;
  return `<section class="card sigc rise"><div class="ch"><div><p class="eyebrow">${t('sig.k')}</p><h2>${t('sig.title')}</h2></div><span class="sigsum">${warn ? `<span><i class="warn"></i>${t('sig.nWarn', { n: warn })}</span>` : ''}${good ? `<span><i class="good"></i>${t('sig.nGood', { n: good })}</span>` : ''}</span></div><ul class="sig">${list.map(x => `<li class="${x.tone}"><span class="si" aria-hidden="true"><svg viewBox="0 0 24 24">${SIG_IC[x.tone]}</svg></span><div><p>${rich(t('sig.' + key(x), fmt(x)))}</p>${btn(x)}</div></li>`).join('')}</ul></section>`;
}

/* ---------- TODAY ---------- */
function todayHero(M, td, log) {
  const pl = M.plan, on = M.plan && S.plan.mode;
  if (!on) return `<section class="card hero th rise"><p class="eyebrow">${t('th.k')}</p><h2 class="big">${rich(t('th.noPlanH'))}</h2><p class="muted">${t('today.noPlan')}</p><button class="btn pri" data-act="tab" data-tab="fuel">${t('today.setPlan')}</button></section>`;
  const rate = M.mode === 'maintain' ? t('fuel.mode.maintain') : `${t('fuel.mode.' + M.mode)} · ${signed(pl.weeklyPct, 2)} %${t('common.perWeek')}`;
  if (M.noFood) {
    const p = log.p || 0;
    return `<section class="card hero th rise"><p class="eyebrow">${t('th.k')} · ${esc(rate)}</p><div class="thg"><div class="thr">${ring(p / pl.protein, { size: 148 })}<div class="in"><b data-count="${Math.round(p)}">${nf(p)}</b><small>${t('th.ofP', { g: nf(rnd(pl.protein, 5)) })}</small></div></div><div class="thm"><p class="muted">${t('today.calm')}</p></div></div></section>`;
  }
  const eaten = log.kcal || 0, left = pl.kcal - eaten, frac = eaten / pl.kcal;
  const mac = [['p', 'protein', pl.protein], ['c', 'carbs', pl.carbs], ['f', 'fat', pl.fat]].map(([k, n, g]) => { const got = log[k] || 0, f = C.clamp(got / g, 0, 1.2); return `<div class="mb ${k}"><div class="mbh"><span>${t('today.' + n)}</span><b>${eaten ? `${nf(got)}<i> / ${nf(rnd(g, 5))} g</i>` : `${nf(rnd(g, 5))}<i> g</i>`}</b></div><div class="mbb"><i style="width:${Math.min(100, f * 100)}%"></i></div></div>`; }).join('');
  const center = eaten ? (left >= 0 ? `<b data-count="${Math.round(left)}">${nf(rnd(left, 10))}</b><small>${t('th.left')}</small>` : `<b class="over">+${nf(rnd(-left, 10))}</b><small>${t('th.over')}</small>`) : `<b data-count="${Math.round(pl.kcal)}">${nf(rnd(pl.kcal, 10))}</b><small>${t('th.toEat')}</small>`;
  const sub = eaten ? t('th.eaten', { e: nf(eaten), t: nf(rnd(pl.kcal, 10)) }) : t('th.nothing');
  const rpToday = log._s?.w === 'renpho';
  const wIn = rpToday ? `<div class="field"><span>${t('today.weight')} (${kgU()})</span><div class="kpi sm">${nf(kgShow(log.w), 2)}</div></div>` : field(`${t('today.weight')} (${kgU()})`, numIn('logtoday.w', r1(kgShow(log.w)), { conv: 'kg' }));
  return `<section class="card hero th rise"><div class="thtop"><p class="eyebrow">${t('th.k')} · ${esc(rate)}</p>${M.tdee.source === 'blended' ? `<span class="pill">${t('th.adaptive')}</span>` : ''}</div>
    <div class="thg"><div class="thr">${ring(frac, { size: 156 })}<div class="in">${center}</div></div><div class="thm"><p class="thsub">${esc(sub)}</p>${mac}</div></div>
    <div class="thq">${wIn}${field(`${t('today.intake')} (kcal)`, numIn('logtoday.kcal', log.kcal, { step: 10 }))}<button class="btn ghost sm" data-act="paste">${t('today.paste')}</button></div></section>`;
}
function todayStrip(M, td) {
  const tiles = [];
  if (M.series.length) {
    const wkAgo = M.series.filter(s => C.dayNum(s.date) <= C.dayNum(td) - 7).pop(), ch = wkAgo ? M.kg - wkAgo.trend : null;
    tiles.push(`<div class="st"><span>${t('strip.trend')}</span><b><em data-count10="${Math.round(kgShow(M.kg) * 10)}">${nf(kgShow(M.kg), 1)}</em><i> ${kgU()}</i></b><small class="${ch == null ? '' : (S.plan.mode === 'bulk' ? ch > 0 : ch < 0) ? 'up' : 'flat'}">${ch != null ? `${signed(kgShow(ch))} ${kgU()} ${t('today.week')}` : t('strip.noWeek')}</small></div>`);
  }
  if (M.tdee && !M.noFood) tiles.push(`<div class="st"><span>${t('today.maintenance')}</span><b><em data-count="${rnd(M.tdee.value, 10)}">${nf(rnd(M.tdee.value, 10))}</em><i> kcal</i></b><small>± ${nf(rnd(M.tdee.sd, 10))} · ${t('common.conf.' + C.confidence(M.tdee.sd)).toLowerCase()}</small></div>`);
  if (M.bf != null && !S.safety.ed) tiles.push(`<div class="st"><span>${t('strip.bf')}</span><b><em>${nf(M.bf, 1)}</em><i> %</i></b><small>${t('strip.ffm', { v: nf(kgShow(M.ffm), 1), sd: nf(kgShow(M.ffmInfo.sd), 1), u: kgU(), s: t('phys.comp.srcS.' + M.ffmInfo.src) })}</small></div>`);
  const tp = M.ar ? M.ar.fm.trained.peak ?? M.ar.peak : null;
  if (tp != null) tiles.push(`<div class="st go2" data-act="tab" data-tab="arena"><span>${t('today.peak')}</span><b><em data-count="${Math.floor(tp)}">${sc(tp)}</em></b><small>${rangeTiers(M.ar.fm.trained.peakRange)}</small></div>`);
  return tiles.length ? `<div class="strip rise">${tiles.join('')}</div>` : '';
}
function trendCard(M, td) {
  if (!M.series.length) return card(t('today.trend'), `<p class="muted">${t('today.noWeight')}</p>`, 'trendc');
  const n = ui.trendN || 56, x0 = C.dayNum(td) - n, last = M.series.filter(s => C.dayNum(s.date) > x0);
  const xy = (arr, k) => arr.map(s => ({ x: C.dayNum(s.date), y: kgShow(s[k]) }));
  const ser = [{ pts: xy(last, 'w'), dots: true, cls: 'raw' }, { pts: xy(last, 'trend'), cls: 'trend', area: true }];
  const wk = S.plan.mode && M.plan && M.mode !== 'maintain' ? M.plan.weeklyKg : 0, goal = S.plan.goalKg > 0 ? S.plan.goalKg : null;
  let projTxt = '';
  if (wk) { const ahead = Math.round(n / 4), x = C.dayNum(td); let end = M.kg + wk * ahead / 7; if (goal && (goal - M.kg) * wk > 0 && (end - goal) * wk > 0) end = goal; ser.push({ pts: [{ x, y: kgShow(M.kg) }, { x: x + Math.abs((end - M.kg) / wk * 7), y: kgShow(end) }], cls: 'proj', dash: '2 5' }); projTxt = `<span><i class="lp"></i>${t('trend.proj')}</span>`; }
  const xFmt = x => df(new Date(x * 864e5).toISOString().slice(0, 10), { day: 'numeric', month: 'short' });
  const seg = `<div class="seg sm mini">${[28, 56, 112].map(d => `<button data-act="trendn" data-n="${d}" class="${n === d ? 'on' : ''}">${t('trend.d', { n: d })}</button>`).join('')}</div>`;
  const chart = line({ series: ser, goal: goal ? { y: kgShow(goal), label: t('trend.goal', { v: nf(kgShow(goal), 1) }) } : null, now: wk ? C.dayNum(td) : null, end: nf(kgShow(M.kg), 1), ...(innerWidth >= 980 ? { W: 760, H: 250 } : { W: 400, H: 190 }), label: t('today.trendAlt', { a: nf(kgShow(last[0].trend), 1), b: nf(kgShow(M.kg), 1), u: kgU(), n: last.length }), xFmt });
  return `<section class="card trendc wide rise"><div class="ch"><div><p class="eyebrow">${t('today.trend')}</p><h2>${rich(t('trend.h', { c: signed(kgShow(M.kg - last[0].trend), 1), u: kgU(), n: Math.round(C.dayNum(td) - C.dayNum(last[0].date)) }))}</h2></div>${seg}</div>${chart}<p class="legend flow"><span><i class="ld"></i>${t('trend.raw')}</span><span><i class="lt"></i>${t('trend.line')}</span>${projTxt}${goal ? `<span><i class="lg"></i>${t('trend.goalL')}</span>` : ''}</p><p class="muted xs">${t('today.trendNote')}</p></section>`;
}
function screenToday(M) {
  const p = S.profile, td = C.today(), log = M.L[td] || {};
  const se = season(S.meta.created, td, M.L, M.cctx);
  const R = weeklyReview(M.L, { td, series: M.series, plan: S.plan.mode && M.plan ? M.plan : null, mode: S.plan.mode ? M.mode : null, stepsAvg: S.activity.stepsAvg, noFood: M.noFood });
  const sl = sleepBetween(readJSON('nocturne.v1'), R.from, R.to);
  const hr = new Date().getHours(), greet = t(hr < 5 ? 'th.night' : hr < 12 ? 'th.morning' : hr < 18 ? 'th.afternoon' : 'th.evening');
  let h = `<header class="hdr rise"><p class="eyebrow">${esc(df(td, { weekday: 'long', day: 'numeric', month: 'long' }))}</p><h1>${p.name ? esc(greet + ', ' + p.name) : esc(greet)}</h1>${seasonStrip(se)}</header>`;
  if (S.demo) h += `<div class="demo rise"><span>${t('demo.on')}</span><button class="btn sm" data-act="demooff">${t('demo.clear')}</button></div>`;
  h += installTip();
  h += todayHero(M, td, log);
  h += todayStrip(M, td);
  h += signalsCard(M, td, R, sl);
  h += foundToday(M, td);
  h += trendCard(M, td);
  h += questCard(M, td);
  h += reviewCard(M, td);
  // set-up steps: things done once, or imports that have gone stale
  const todo = [];
  if (!S.demo) {
    if (M.src === 'renpho') { if (daysSince(S.renpho.imported) > 7) todo.push(['today.t_renpho', 'settings']); }
    else if (!log.w) todo.push(['today.t_weigh']);
    if (daysSince(S.health.last) > 7) todo.push(['today.t_health', 'settings']);
    if (!M.noFood && !Object.entries(M.L).some(([d, v]) => d > C.addDays(td, -7) && v.kcal)) todo.push(['today.t_mfp', 'settings']);
    if (daysSince(lastOf(S.photos)?.date) > 120) todo.push(['today.t_photoFirst', 'physique']);
    if (!M.bfx.usable && !S.safety.ed) todo.push(['today.t_bf', 'physique']);
    if (!S.prs.length) todo.push(['today.t_pr', 'arena']);
  }
  if (todo.length) h += card(t('today.todo'), `<ul class="todo">${todo.map(([k, tb]) => `<li${tb ? ` class="go" data-act="tab" data-tab="${tb}"` : ''}>${t(k)}</li>`).join('')}</ul>`, 'rise');
  return h;
}

/* ---------- FUEL ---------- */
function screenFuel(M0) {
  if (ui.fuelView === 'found') return screenFoundations(M0);
  if (!M0.ok) return `<header class="hdr"><h1>${t('tab.fuel')}</h1>${fuelNav()}</header>` + card('', `<p class="muted">${t('today.noWeight')}</p>`);
  const mode = previewMode || S.plan.mode || M0.rec.mode, M = mode === M0.mode ? M0 : model(mode), P = M.pred, pl = M.plan, a = S.activity;
  let h = `<header class="hdr"><h1>${t('tab.fuel')}</h1>${fuelNav()}</header>`;
  h += card(t('fuel.maint'), `<div class="kpi">${nf(rnd(M.tdee.value, 10))}<small> kcal</small></div><p class="muted">${t('fuel.band68')}: ${kcalBand(M.tdee)}<br>${t('fuel.band95')}: ${nf(rnd(M.tdee.value - 1.96 * M.tdee.sd, 50))}–${nf(rnd(M.tdee.value + 1.96 * M.tdee.sd, 50))}</p><p>${chip(t('fuel.src.' + M.tdee.source))} ${confChip(C.confidence(M.tdee.sd))}</p>`, 'hero');
  const parts = [['rmr', P.rmr.value, 'k1'], ['neat', P.neat, 'k2'], ['steps', P.stepsKcal, 'k3'], ['flights', P.flightsKcal, 'k3'], ['ex', P.exercise, 'k4'], ['epoc', P.epoc, 'k4'], ['tef', P.tef, 'k5']].filter(x => x[1] > 0.5);
  const rmrNames = { mifflin: 'Mifflin-St Jeor', katch: 'Katch-McArdle', cunningham: 'Cunningham', tinsleyFFM: 'Tinsley (FFM)', tinsleyBW: 'Tinsley (weight)', tenHaafFFM: 'ten Haaf (FFM)', tenHaafBW: 'ten Haaf (weight)' };
  h += card(t('fuel.breakdown'), stack(parts.map(([k, v, cls]) => ({ v, cls, label: t('fuel.c_' + k) }))) + `<dl class="brk">${parts.map(([k, v, cls]) => `<dt><i class="${cls}"></i>${t('fuel.c_' + k)}</dt><dd>${nf(rnd(v, 5))}</dd>` + (k === 'rmr' ? (M.src === 'renpho' ? rpBmr() : '') + `<dd class="sub">${t('fuel.rmrMethod', { m: P.rmr.parts.map(([e, w]) => `${rmrNames[e]} ${Math.round(w * 100)} %`).join(', ') })}</dd>` + (M.ffm && M.ffmInfo && P.rmr.parts.some(([e]) => /FFM|katch|cunningham/.test(e)) ? `<dd class="sub">${t('fuel.rmrFfm', { v: nf(kgShow(M.ffm), 1), sd: nf(kgShow(M.ffmInfo.sd), 1), u: kgU(), s: t('phys.comp.src.' + M.ffmInfo.src) })}</dd>` : '') : k === 'steps' ? `<dd class="sub">${t('fuel.stepsDetail', { steps: nf(P.steps), km: nf(P.km, 1), c: nf(P.kcalPerKgKm, 2), v: nf((a.walkSpeed || 1.25) * 3.6, 1) })}</dd>` : k === 'ex' ? P.items.map(i => `<dd class="sub">${esc(CATALOGUE[i.type]?.[getLang()] || i.type)}: ${nf(i.kcalDay)} kcal${t('common.perDay')} · ${nf(i.session)} ${t('fuel.perSession')} · ${i.method === 'pace' ? 'ACSM' : `${i.met} MET (${i.code})`}${i.watch ? ` · <b class="${i.session > 1.25 * i.watch ? 'warnTxt' : ''}">${t('fuel.watchCmp', { k: nf(i.watch) })}</b>` : ''}</dd>`).join('') + (P.items.some(i => i.watch && i.session > 1.25 * i.watch) ? `<dd class="sub warnTxt">${t('fuel.watchHigh')}</dd>` : '') : '')).join('')}</dl>` + how(t('common.how'), `<p>${t('fuel.howText')}</p><p><a href="${SOURCES.compendium.url}" target="_blank" rel="noopener">${esc(SOURCES.compendium.name)}</a><br><a href="${SOURCES.walk.url}" target="_blank" rel="noopener">${esc(SOURCES.walk.name)}</a></p>`));
  h += card(t('fuel.activity'), `<div class="g2">${field(t('fuel.stepsAvg'), numIn('activity.stepsAvg', a.stepsAvg, { step: 100 }))}${field(t('ob.occupation'), selIn('activity.occupation', a.occupation, ['desk', 'mixed', 'standing', 'manual'].map(k => [k, t('ob.occ.' + k)])))}${field(t('ob.sleep'), numIn('activity.sleepH', a.sleepH, { step: 0.5 }))}${field(t('ob.years'), numIn('activity.years', a.years, { step: 0.5 }))}</div>${chk('activity.stepsInc', a.stepsInc, t('fuel.stepsInc'))}${how(t('fuel.fine'), `${field(t('fuel.flights'), numIn('activity.flights', a.flights, { step: 1 }))}${field(`${t('fuel.stride')} (cm)`, numIn('activity.strideCm', a.strideCm, { ph: nf(C.strideM(S.profile.sex, S.profile.cm) * 100) }), t('fuel.strideHint'))}${field(`${t('fuel.walkSpeed')} (km/h)`, numIn('activity.walkSpeed', a.walkSpeed ? r1(a.walkSpeed * 3.6) : '', { conv: 'kmh', ph: '4.5', step: 0.1 }), t('fuel.walkSpeedHint'))}`, 'fine')}<h3>${t('fuel.sessions')}</h3>${sessionSummary()}${how(t('fuel.editSessions'), workoutsEditor(), 'sessions')}`);
  // plan
  const modes = ['cut', 'recomp', 'maintain', 'bulk', 'custom'];
  let ph = `<div class="rec"><b>${t('fuel.rec')}: ${t('fuel.mode.' + M.rec.mode)}${M.rec.slow ? ` (${t('fuel.slow')})` : ''}</b><p>${t('fuel.reason.' + M.rec.reason)}</p>${M.rec.near ? `<p class="muted xs">${t('fuel.near', { v: nf(M.bf, 1), sd: nf(M.bfSd, 1), x: nf(M.rec.near), m: t('fuel.mode.' + M.rec.other) })}</p>` : ''}</div>`;
  ph += `<div class="seg">${modes.map(m => `<button data-act="mode" data-m="${m}" class="${m === mode ? 'on' : ''}"${M.blockDeficit && (m === 'cut' || m === 'recomp') ? ' disabled' : ''}>${t('fuel.mode.' + m)}</button>`).join('')}</div>`;
  if (mode === 'cut') ph += field(t('fuel.rate'), `<div class="seg sm">${[0.25, 0.5, 0.75, 1.0].map(r => `<button data-act="rate" data-r="${r}" class="${r === S.plan.ratePct ? 'on' : ''}">${nf(r, 2)} %</button>`).join('')}</div>`);
  if (mode === 'custom') ph += field(t('fuel.custom'), numIn('plan.customKcal', S.plan.customKcal, { step: 10, ph: nf(rnd(M.tdee.value, 10)) }));
  ph += `<div class="g2">${field(t('fuel.fatPct'), selIn('plan.fatPct', S.plan.fatPct, [20, 25, 30, 35].map(x => [x, x + ' %'])))}${field(t('fuel.meals'), selIn('plan.meals', S.plan.meals, [3, 4, 5].map(x => [x, x])))}</div>`;
  ph += `<div class="result"><p class="eyebrow">${t('fuel.target')}</p><div class="kpi">${nf(rnd(pl.kcal, 10))}<small> kcal</small></div><div class="macros">${[['protein', pl.protein, 'p'], ['carbs', pl.carbs, 'c'], ['fat', pl.fat, 'f']].map(([k, g, cls]) => `<div class="mac ${cls}"><b>${nf(rnd(g, 5))} g</b><span>${t('today.' + k)}</span></div>`).join('')}</div><p class="muted">${t('fuel.perMeal', { g: nf(pl.perMeal), gkg: nf(pl.perMealPerKg, 2) })}</p>`;
  if (pl.weeklyKg) ph += `<p>${t('fuel.change')}: <b>${signed(kgShow(pl.weeklyKg))} ${kgU()}${t('common.perWeek')}</b> (${signed(pl.weeklyPct)} %)</p>`;
  if (pl.ea != null) {
    const ck = S.meta.checkin, flagged = ck && ck.n > 0 && daysSince(ck.date) <= 14;
    ph += `<div class="ea ${pl.eaLevel}"><span>${t('fuel.ea')}</span><b>${nf(pl.ea, 0)}</b><small>${t('fuel.eaRange', { lo: nf(pl.eaLo, 0), hi: nf(pl.eaHi, 0) })} ${t('fuel.eaL.' + pl.eaLevel + (pl.eaLevel === 'amber' ? '_' + S.profile.sex : ''))}</small><small>${t('fuel.eaHow', { k: nf(rnd(pl.kcal, 10)), x: nf(rnd(M.pred.exercise + M.pred.epoc, 10)), f: nf(M.ffm, 1) })}</small>${flagged ? `<small class="warnTxt">${t('fuel.checkinFlag', { d: df(ck.date, { day: 'numeric', month: 'short' }), n: ck.n })}</small>` : ''}${pl.eaLevel !== 'ok' || pl.delta < 0 ? `<button class="lnk" data-act="checkin">${t('fuel.checkin')}</button>` : ''}</div>`;
  }
  if (pl.flags.length) ph += `<ul class="flags">${pl.flags.map(f => `<li>${t('fuel.flags.' + f, { min: nf(rnd(pl.minKcal, 10)) })}</li>`).join('')}</ul>`;
  if (mode === 'cut') ph += `<p class="tip">${t('fuel.dietBreak')}</p>`;
  if (mode === 'bulk') { const y = a.years || 0; ph += `<p class="tip">${t('fuel.bulkNote', { lo: y >= 3 ? '0.1' : '0.25', hi: y >= 3 ? '0.25' : '0.5' })}</p>`; }
  if (mode !== 'maintain' && pl.ed) {
    const pr = C.project({ kg: M.kg, tdee: M.tdee.value, sd: M.tdee.sd, kcal: pl.kcal, ed: pl.ed, kPerKg: P.kPerKg });
    const xy = arr => arr.map(p => ({ x: p.wk, y: kgShow(p.w) }));
    ph += `<p class="eyebrow">${t('fuel.projection')}</p>${line({ series: [{ pts: xy(pr.mid), cls: 'trend' }], band: { lo: xy(pr.lo), hi: xy(pr.hi) }, label: t('fuel.projAlt', { a: nf(kgShow(M.kg), 1), b: nf(kgShow(pr.mid[16].w), 1), lo: nf(kgShow(Math.min(pr.lo[16].w, pr.hi[16].w)), 1), hi: nf(kgShow(Math.max(pr.lo[16].w, pr.hi[16].w)), 1), u: kgU() }), xFmt: x => (getLang() === 'fr' ? 'sem. ' : 'wk ') + x })}<p class="muted xs">${t('fuel.projNote')}</p>`;
  }
  { // what if: a goal weight with its date range, and the effect of walking more or less
    const goal = S.plan.goalKg; let eta = '';
    if (goal > 0 && pl.ed) {
      const e = C.etaWeeks({ kg: M.kg, goal, tdee: M.tdee.value, sd: M.tdee.sd, kcal: pl.kcal, ed: pl.ed, kPerKg: P.kPerKg });
      const dt = w => df(C.addDays(C.today(), Math.round(w * 7)), { day: 'numeric', month: 'short', year: 'numeric' });
      eta = `<p class="tip">${e ? t('fuel.eta', { g: `${nf(kgShow(goal), 1)} ${kgU()}`, d: dt(e.mid), lo: e.lo != null ? dt(e.lo) : '…', hi: e.hi != null ? dt(e.hi) : t('fuel.etaOpen') }) : t('fuel.etaNo')}</p>`;
    } else if (goal > 0) eta = `<p class="tip">${t('fuel.etaNo')}</p>`;
    ph += how(t('fuel.whatif'), `${field(`${t('fuel.goal')} (${kgU()})`, numIn('plan.goalKg', r1(kgShow(goal)), { conv: 'kg', ph: nf(kgShow(M.kg), 0) }))}${eta}<label class="field"><span>${t('fuel.wiSteps')}</span><input type="range" id="wiSteps" min="-4000" max="6000" step="500" value="0" data-k="${(C.strideM(S.profile.sex, S.profile.cm, a.strideCm) / 1000 * M.kg * P.kcalPerKgKm / 0.9).toFixed(5)}" data-ed="${Math.round(pl.ed || C.energyDensity(M.fmKg, P.trained, -1))}"></label><p id="wiOut" class="muted">${t('fuel.wiHint')}</p>`, 'whatif');
  }
  ph += `</div>` + (S.plan.mode === mode ? chip(t('fuel.applied'), 'ok') : `<button class="btn pri" data-act="apply" data-m="${mode}"${pl.blocked ? ' disabled' : ''}>${t('fuel.apply')}</button>`);
  h += card(t('fuel.plan'), ph);
  // learning
  const o = M.obs;
  let lh = `<p class="muted">${t('fuel.learnLead')}</p>`;
  if (o.ok) {
    const r = M.tdee.ratio, dm = { day: 'numeric', month: 'short' };
    lh += `<div class="tiles"><div><span>${t('fuel.lMeasured')}</span><b>${nf(rnd(o.tdee, 10))}</b><small>± ${nf(rnd(o.sd, 10))} kcal</small></div><div><span>${t('fuel.lFormula')}</span><b>${nf(rnd(P.tdee, 10))}</b><small>± ${nf(rnd(P.sd, 10))} kcal</small></div><div><span>${t('fuel.lRatio')}</span><b>${nf(r * 100)} %</b><small>${t('fuel.lRatioS')}</small></div></div>`;
    lh += `<p>${t('fuel.learnOk', { a: df(o.from, dm), b: df(o.to, dm), i: nf(rnd(o.intake, 10)), k: o.nK, slope: signed(kgShow(o.slopeKgWk)) + ' ' + kgU() })}</p><p class="tip">${t(r < 0.9 ? 'fuel.ratioLow' : r > 1.1 ? 'fuel.ratioHigh' : 'fuel.ratioOk', { p: nf(Math.abs(1 - r) * 100) })}</p>`;
    { const dk = -o.slopeKgWk / 7 * o.ed; lh += `<p class="muted xs">${t('fuel.learnCalc', { i: nf(rnd(o.intake, 10)), sg: dk >= 0 ? '+' : '−', d: nf(rnd(Math.abs(dk), 10)), s: signed(kgShow(o.slopeKgWk)) + ' ' + kgU(), e: nf(rnd(o.ed, 10)), v: nf(rnd(o.tdee, 10)) })}</p>`; }
    if (o.nPartial) lh += `<p class="muted xs">${t('fuel.partial', { n: o.nPartial })}</p>`;
    if (o.water) lh += `<p class="muted xs">${t('fuel.water.' + o.water, { d: df(S.plan.applied, dm) })}</p>`;
    lh += `<p class="muted xs">${t('fuel.learnWeight', { pct: nf((M.tdee.wObs || 0) * 100) })}</p>`;
  } else {
    const need = [[t('fuel.nSpan'), o.span, 14], [t('fuel.nWeigh'), o.nW, 4], [t('fuel.nKcal'), o.nK, o.need.intakeDays]];
    lh += `<ul class="needs">${need.map(([l, n, g]) => `<li><span>${l}</span><b>${Math.min(n, g)} / ${g}</b>${heat(n / g)}</li>`).join('')}</ul>`;
  }
  lh += how(t('fuel.learnHow'), `<p>${t('fuel.learnHowText')}</p>`);
  h += card(t('fuel.learn'), lh);
  // log
  const days = Object.entries(M.L).sort((x, y) => x[0] < y[0] ? 1 : -1).slice(0, 14);
  const tag = (v, k) => v._s?.[k] ? `<i class="src s-${v._s[k]}">${{ renpho: 'R', health: 'H', manual: '✎' }[v._s[k]]}</i>` : '';
  const tr = Object.fromEntries(M.series.map(s => [s.date, s.trend]));
  const k28 = Object.entries(M.L).filter(([d, v]) => d > C.addDays(C.today(), -28) && v.kcal); const kImp = k28.filter(([, v]) => v._s?.kcal !== 'manual').length;
  const nutV = ui.logView === 'nut', X = fndCtx(M0);
  const tbl = nutV ? nutLog(days, X, tag) : `<table class="tbl"><thead><tr><th>${t('common.date')}</th><th>${kgU()}</th><th>${t('today.trend')}</th><th>kcal</th><th>${t('fuel.steps')}</th></tr></thead><tbody>${days.map(([d, v]) => `<tr data-act="logedit" data-d="${d}"><td class="nw">${df(d, { day: 'numeric', month: 'short' })}</td><td>${v.w ? nf(kgShow(v.w), 1) + tag(v, 'w') : '–'}</td><td>${tr[d] ? nf(kgShow(tr[d]), 1) : '–'}</td><td>${v.kcal ? nf(v.kcal) + tag(v, 'kcal') : '–'}</td><td>${v.steps ? nf(v.steps) + tag(v, 'steps') : '–'}</td></tr>`).join('')}</tbody></table>`;
  h += card(t('fuel.log'), `<p class="xs muted">${t('fuel.kcalSrc', { n: kImp, m: k28.length - kImp })}</p>` + (days.length ? `<div class="seg sm">${[['basic', 'logBasic'], ['nut', 'logNut']].map(([v, k]) => `<button data-act="logview" data-v="${v}" class="${nutV === (v === 'nut') ? 'on' : ''}" aria-pressed="${nutV === (v === 'nut')}">${t('fuel.' + k)}</button>`).join('')}</div>${tbl}<p class="xs muted">${t('fuel.srcLegend')}</p>` : `<p class="muted">${t('fuel.noLog')}</p>`) + `<button class="btn ghost" data-act="logedit" data-d="${C.today()}"${nutV ? ' data-nut="1"' : ''}>${t('fuel.addEntry')}</button>`);
  return h;
}

/* ---------- FOUNDATIONS (second view of Fuel) ----------
   Calculations live in foundations.js. Here: one check-in for the day, then one card per pillar. Calorie figures pass through kcal(),
   which is empty in calm mode, so none can slip in through fibre per 1,000 kcal or the reasons a day does not count. */
const dS = d => df(d, { day: 'numeric', month: 'short' });
const NUT_DEC = { fe: 1 };
const cl = () => getLang() === 'fr' ? '\u00a0: ' : ': '; // the colon, with its space in French
const nut = (k, v) => `${nf(v, NUT_DEC[k] || 0)} ${DIET[k]?.unit || 'g'}`;
const fT = (k, v) => t('found.' + k, v), fR = (k, v) => rich(fT(k, v));
function fndCtx(M) {
  const td = C.today(), ref = S.plan.mode && M.plan ? M.plan.kcal : M.tdee?.value ?? null, kcal = M.noFood ? null : ref;
  return { td, ref, kcal, no: M.noFood, L: M.L, ramp: F.rampState(S.fnd.ramp, { L: M.L, td, ref, kcal, days: S.fnd.days }) };
}
const covTxt = w => w.n === 1 ? fT('cov1', { m: w.of }) : w.n ? fT('cov', { n: w.n, m: w.of }) : fT('cov0', { m: w.of });
const fSrc = ids => `<p class="muted xs">${ids.map(x => `<a href="${SOURCES[x].url}" target="_blank" rel="noopener">${esc(SOURCES[x].name)}</a>`).join('<br>')}</p>`;
/* chart box close to its real width on screen, so the labels keep their size; half: a card that takes half the desktop grid */
const barBox = (h, share = 1) => { const w = innerWidth >= 980 ? Math.round(1100 * share) : Math.min(600, Math.max(280, innerWidth - 72)); return { W: w, H: w > 700 ? h + 40 : h }; };
const scoreBtns = (d, cur) => `<div class="score5" role="group" aria-label="${fT('ck.comfort')}">${[1, 2, 3, 4, 5].map(n => `<button data-act="cf" data-d="${d}" data-v="${n}" class="${cur === n ? 'on' : ''}" aria-pressed="${cur === n}" aria-label="${fT('ck.score', { n })}">${n}</button>`).join('')}</div><p class="ends"><span>${fT('ck.lo')}</span><span>${fT('ck.hi')}</span></p>`;
const supLine = s => [[s.dose, s.unit].filter(Boolean).join(' '), s.time && s.time !== 'any' ? fT('sup.tm.' + s.time) : ''].filter(Boolean).map(esc).join(' · ');
const supRows = (due, d) => `<ul class="sups">${due.map(({ s, st }) => `<li><div><b>${esc(s.name)}</b><small>${supLine(s)}</small></div><div class="yn" role="group" aria-label="${esc(s.name)}">${[[1, 'taken'], [0, 'skipped']].map(([v, k]) => `<button data-act="sup" data-id="${esc(s.id)}" data-d="${d}" data-v="${v}" class="${k}${st === k ? ' on' : ''}" aria-pressed="${st === k}">${fT('sup.' + k)}</button>`).join('')}</div></li>`).join('')}</ul>`;

function checkinCard(X) {
  const d = ui.fday && ui.fday < X.td ? ui.fday : X.td, x = S.fnd.days[d] || {}, due = F.supsOn(S.fnd.sups, S.fnd.taken, d);
  const ideas = F.plantIdeas(S.fnd.days, d).slice(0, 8), any = Object.keys(S.fnd.sups).length;
  let h = `<div class="dstep"><button data-act="fday" data-n="-1" aria-label="${fT('ck.prev')}">‹</button><b>${d === X.td ? fT('ck.today') : esc(df(d, { weekday: 'short', day: 'numeric', month: 'short' }))}</b><button data-act="fday" data-n="1" aria-label="${fT('ck.next')}"${d === X.td ? ' disabled' : ''}>›</button></div>`;
  if (any) h += `<h3>${fT('ck.sups')}</h3>${due.length ? supRows(due, d) : `<p class="muted xs">${fT('sup.none2')}</p>`}`;
  h += `<h3>${fT('ck.comfort')}</h3>${scoreBtns(d, x.cf)}<div class="uchips" role="group" aria-label="${fT('ck.flags')}">${['fine', ...F.SYMPTOMS].map(k => { const on = !!x.fl?.includes(k); return `<button class="pchip${on ? ' on' : ''}" data-act="fl" data-d="${d}" data-v="${k}" aria-pressed="${on}">${fT('fl.' + k)}</button>`; }).join('')}</div>`;
  h += `<div class="vrow"><div><h3>${fT('ck.veg')}</h3><small class="muted">${fT('ck.vegH')}</small></div><div class="vstep"><button data-act="veg" data-d="${d}" data-n="-1" aria-label="${fT('ck.less')}">−</button><b aria-live="polite">${x.veg == null ? '–' : nf(x.veg)}</b><button data-act="veg" data-d="${d}" data-n="1" aria-label="${fT('ck.more')}">+</button></div></div>`;
  h += `<h3>${fT('ck.plants')}</h3>${x.pl?.length ? `<div class="uchips got">${x.pl.map((p, i) => `<button class="pchip on" data-act="plantdel" data-d="${d}" data-i="${i}" aria-label="${esc(fT('ck.plantDel', { p }))}">${esc(p)}<i aria-hidden="true">×</i></button>`).join('')}</div>` : ''}<div class="addrow"><input type="text" id="plantIn" data-d="${d}" list="plantList" autocomplete="off" autocapitalize="off" maxlength="200" aria-label="${fT('ck.plants')}" placeholder="${esc(fT('ck.plantPh'))}"><button class="btn ghost" data-act="plantadd">${fT('ck.plantAdd')}</button></div><datalist id="plantList">${fT('plantList').map(p => `<option value="${esc(p)}">`).join('')}</datalist>${ideas.length ? `<p class="muted xs ideas">${fT('ck.again')}</p><div class="uchips">${ideas.map(p => `<button class="pchip" data-act="plantpick" data-d="${d}" data-p="${esc(p)}">+ ${esc(p)}</button>`).join('')}</div>` : `<p class="muted xs">${fT('ck.plantsH')}</p>`}`;
  h += how(fT('ck.note') + (x.cn || x.vn ? ' ✎' : ''), `${field(fT('ck.noteD'), `<input type="text" data-fn="cn" data-d="${d}" maxlength="300" value="${esc(x.cn || '')}">`)}${field(fT('ck.noteV'), `<input type="text" data-fn="vn" data-d="${d}" maxlength="300" value="${esc(x.vn || '')}">`)}`, 'fnotes');
  return `<section class="card rise" id="f-day"><h2>${fT('ck.title')}</h2><p class="muted xs">${fT('ck.hint')}</p>${h}</section>`;
}

/* Why a day does not count, in words. In calm mode the same reasons come without any calorie figure. */
function qWhy(q, v, X) {
  return q.why.map(w => w.k === 'low' ? (X.no ? fT('q.lowNo') : fT('q.low', { k: nf(w.kcal), m: nf(rnd(w.min, 10)) })) : w.k === 'noMacros' ? fT('q.noMacros', { x: w.gone.map(k => t('today.' + { p: 'protein', c: 'carbs', f: 'fat' }[k]).toLowerCase()).join(', ') }) : w.k === 'macroGap' ? (X.no ? fT('q.macroGapNo') : fT('q.macroGap', { p: w.pct })) : '').filter(Boolean).join(' ');
}
function flagTxt(x, f, X) {
  if (f.k === 'kcal' && X.no) return esc(fT('q.kcalNo', { d: dS(x.date) }));
  const why = f.why === 'dense' ? (X.no ? fT('q.denseNo') : fT('q.dense', { k: nf(x.v.kcal) })) : fT('q.' + f.why);
  return `${fR('q.flagL', { d: dS(x.date), v: f.k === 'kcal' ? nf(f.v) + ' kcal' : nut(f.k, f.v), n: fT('n.' + f.k).toLowerCase() })} ${esc(why)}`;
}
function rampBlock(X, base) {
  const R = S.fnd.ramp, s = X.ramp, top = s.top, btn = (a, txt, cls = 'pri') => `<button class="btn ${cls}" data-act="ramp" data-v="${a}">${txt}</button>`;
  let txt = '', act = '', path = '';
  if (s.stage === 'off') {
    if (!base.enough) txt = esc(fT('ramp.need', { n: base.n }));
    else { const g = F.firstTarget(base.median, top), done = base.median >= top; txt = fR(done ? 'ramp.startTop' : 'ramp.start', { b: nf(base.median), n: base.n, g }); act = btn('start', fT('ramp.startB', { g })); }
  } else {
    const v = { g: nf(s.target), x: s.next, d: s.left, n: s.met?.n, m: nf(s.met?.median) };
    txt = fR('ramp.' + (s.stage === 'hold' ? s.why : s.stage === 'wait' && s.left === 1 ? 'wait1' : s.stage), v);
    if (s.stage === 'up') act = btn('up', fT('ramp.upB', { g: s.next })); else if (s.stage === 'back') act = btn('back', fT('ramp.backB', { g: s.next })); else if (s.stage === 'paused') act = btn('resume', fT('ramp.resume'));
    if (s.stage !== 'manual') {
      const past = [Math.round(R.base)], ahead = []; for (const e of R.hist) if (e.g != null && e.why !== 'manual' && e.g > past[past.length - 1] && e.g < s.target) past.push(e.g);
      for (let g = s.target; g < top && ahead.length < 6;) { g = F.nextUp(g, top); ahead.push(g); }
      path = `<ol class="rpath" aria-label="${fT('ramp.path')}">${past.filter(g => g > 0 && g < s.target).map(g => `<li class="was">${g}</li>`).join('')}<li class="on" aria-current="step"><b>${nf(s.target)} g</b></li>${ahead.map(g => `<li>${g}</li>`).join('')}</ol>`;
    }
  }
  const set = `${field(fT('ramp.own'), `<input type="text" inputmode="numeric" id="fibreOwn" value="${R.manual ?? ''}">`, fT('ramp.ownH'))}${s.stage === 'off' ? '' : `<div class="row wrap">${s.stage === 'paused' || s.stage === 'manual' ? '' : btn('pause', fT('ramp.pause'), 'ghost sm')}${btn('stop', fT('ramp.stop'), 'ghost sm')}</div>`}`;
  return `<div class="rampb"><h3>${fT('ramp.title')}</h3>${path}<p>${txt}</p>${act}<p class="muted xs">${X.kcal ? fT('ramp.ref', { g: nf(F.fibreRef(X.kcal)) }) : fT('ramp.refNo')}</p>${how(fT('ramp.settings'), set, 'framp')}</div>`;
}
const delta = (v, k) => { const p = 10 ** (NUT_DEC[k] || 0), r = Math.round(v * p) / p; return r ? `${signed(r, NUT_DEC[k] || 0)} ${DIET[k].unit}` : fT('same'); }; // never "−0 g"
const chg = (w, k) => w.change == null ? '' : fT('vsPrev', { d: delta(w.change, k), m: w.of });
function fibreCard(X, list) {
  const T = F.trendOf(X.L, 'fi', X), on = X.ramp.target, title = `<h2>${fT('fibre.title')}</h2>`;
  if (!list.some(x => x.v?.fi != null)) return `<section class="card hero rise" id="f-fibre">${title}<p><b>${fT('fibre.empty')}</b></p><p class="muted">${fT('fibre.emptyT')}</p><ol class="guide">${fT('fibre.emptyA').map(x => `<li>${esc(x)}</li>`).join('')}</ol><p class="muted">${fT('fibre.emptyB')}</p><div class="row wrap"><button class="btn pri" data-act="tab" data-tab="settings">${fT('fibre.setup')}</button><button class="btn ghost" data-act="logedit" data-d="${X.td}" data-nut="1">${fT('fibre.typeIt')}</button></div>${X.ramp.stage === 'off' ? '' : rampBlock(X, T.w28)}</section>`;
  const w = T.w7, hit = on ? F.daysOn(T.w28, on) : null;
  let h = w.enough ? `<div class="kpi">${nf(w.median)}<small> ${fT('fibre.perDay')}</small></div><p class="muted">${fT('median')} · ${covTxt(w)}${w.change != null ? `<br>${chg(w, 'fi')}` : ''}</p>` : `<p class="nokpi">${fT('fibre.noKpi')}</p><p class="muted">${fT('fibre.noKpiT', { n: w.n })}</p>`;
  h += `<div class="tiles"><div><span>${fT('d28')}</span><b>${T.w28.enough ? `${nf(T.w28.median)}<i> g</i>` : '–'}</b><small>${T.w28.enough ? fT('median') + ' · ' : ''}${fT('covS', { n: T.w28.n, m: 28 })}${T.w28.complete > T.w28.n ? '<br>' + fT('covNo', { x: T.w28.complete - T.w28.n }) : ''}${T.w28.change != null ? '<br>' + fT('vsS', { d: delta(T.w28.change, 'fi') }) : ''}</small></div><div><span>${on ? fT('fibre.on', { g: nf(on) }) : fT('ramp.title')}</span><b>${hit == null ? '–' : fT('fibre.onV', { n: hit, m: T.w28.n })}</b><small>${hit == null ? fT('fibre.onNo') : fT('fibre.onS')}</small></div><div><span>${fT('fibre.last')}</span><b>${T.last ? `${nf(T.last.v)}<i> g</i>` : '–'}</b><small>${T.last ? dS(T.last.date) : fT('cov0', { m: 28 })}</small></div></div>`;
  /* 28 bars: a day without a value is a dot, never a zero; flagged days keep their number but are cut at the top of the scale */
  const full = list.filter(x => x.q.cls === 'complete' && x.v.fi != null).map(x => x.v.fi), refs = X.ramp.stage === 'off' ? null : list.map(x => F.targetAt(S.fnd.ramp.hist, x.date)), mx = Math.max(30, ...full, ...(refs || []).map(x => x || 0)) * 1.1;
  const seen = new Set(), vals = list.map((x, i) => { const lab = i === 0 || i === 14 || i === list.length - 1 ? dS(x.date) : ''; if (x.v?.fi == null) { seen.add('gap'); return { gap: true, label: lab, title: dS(x.date) + cl() + fT('fibre.lg.gap') }; } const c = x.q.cls === 'complete' ? 'full' : x.q.cls === 'outlier' ? 'out' : 'part'; seen.add(c); return { v: x.v.fi, cls: c, label: lab, title: `${dS(x.date)}${cl()}${nf(x.v.fi)} g, ${fT('fibre.lg.' + c)}`, tag: x.v.fi > mx ? nf(x.v.fi) : '' }; });
  h += `${bars(vals, { ...barBox(130), max: mx, refs, label: fT('fibre.chart') })}<p class="legend flow fl">${['full', 'part', 'out', 'gap'].filter(k => seen.has(k)).map(k => `<span><i class="b-${k}"></i>${fT('fibre.lg.' + k)}</span>`).join('')}${refs?.some(Boolean) ? `<span><i class="b-ref"></i>${fT('fibre.lg.target')}</span>` : ''}</p>`;
  const fl = list.filter(x => x.q.flags.length).reverse().flatMap(x => x.q.flags.map(f => [x, f]));
  if (fl.length) h += `<div class="qbox"><h3>${fT('q.flagT')}</h3>${fl.slice(0, 3).map(([x, f]) => `<p>${flagTxt(x, f, X)}</p><div class="row wrap"><button class="btn ghost sm" data-act="fkeep" data-d="${x.date}" data-k="${f.k}">${fT('q.keep')}</button><button class="btn ghost sm" data-act="logedit" data-d="${x.date}" data-nut="1">${fT('q.fix')}</button></div>`).join('')}${fl.length > 3 ? `<p class="muted xs">${fT('q.more', { n: fl.length - 3 })}</p>` : ''}<p class="muted xs">${fT('q.note')}</p></div>`;
  h += rampBlock(X, T.w28);
  const part = list.filter(x => x.q.cls === 'partial' || (x.q.ok && x.q.why.length && x.q.cls === 'complete')).reverse(), miss = list.filter(x => x.q.cls === 'missing').reverse();
  h += how(fT('q.title'), part.length || miss.length || fl.length ? `<ul class="qd">${part.map(x => `<li><div><b>${dS(x.date)}</b> ${chip(fT('q.' + x.q.cls), x.q.cls === 'complete' ? 'ok' : '')}${x.v.fi != null ? `<em>${nut('fi', x.v.fi)}</em>` : ''}</div><p>${esc(x.q.cls === 'complete' ? fT('q.okd') : qWhy(x.q, x.v, X))}</p><button class="lnk" data-act="okday" data-d="${x.date}" data-v="${x.q.ok ? 0 : 1}">${fT(x.q.ok ? 'q.undo' : 'q.count')}</button></li>`).join('')}</ul>${miss.length ? `<p>${esc(fT('q.missingL', { d: miss.map(x => dS(x.date)).join(', ') }))}</p>` : ''}` : `<p>${fT('q.all')}</p>`, 'fdays');
  h += how(fT('tips.title'), `<ul>${fT('tips.items').map(x => `<li>${esc(x)}</li>`).join('')}</ul>${fSrc(X.no ? ['fibreEfsa'] : ['fibreDri', 'fibreEfsa'])}`, 'ftips');
  return `<section class="card hero rise" id="f-fibre">${title}${h}</section>`;
}
function plantsCard(X) {
  const W = F.plantWeeks(S.fnd.days, X.td), now = W[W.length - 1], some = W.some(w => w.n != null || w.veg != null), lab = (w, i) => i === 0 || i === W.length - 1 ? dS(w.ws) : '';
  if (!some) return card(fT('plants.title'), `<p class="muted">${fT('plants.empty')}</p>`);
  const ch = (k, ttl) => W.some(w => w[k] != null) ? `<p class="eyebrow">${fT(ttl)}</p>${bars(W.map((w, i) => w[k] == null ? { gap: true, label: lab(w, i), title: fT('plants.wk', { d: dS(w.ws), v: fT('plants.noEntry') }) } : { v: w[k], tag: nf(w[k]), cls: i < W.length - 1 ? 'past' : 'full', label: lab(w, i), title: fT('plants.wk', { d: dS(w.ws), v: nf(w[k]) }) }), { ...barBox(84, 0.5), label: fT(ttl) })}` : '';
  return card(fT('plants.title'), `<div class="tiles"><div><span>${fT('plants.div')}</span><b>${now.n ?? '–'}</b><small>${now.n == null ? fT('plants.none') : fT('plants.divS')}</small></div><div><span>${fT('plants.veg')}</span><b>${now.veg ?? '–'}</b><small>${now.veg == null ? fT('plants.none') : now.vegDays === 1 ? fT('plants.vegS1') : fT('plants.vegS', { n: now.vegDays })}</small></div></div>${now.names.length ? `<p class="names">${now.names.map(esc).join(' · ')}</p>` : ''}${ch('n', 'plants.trendP')}${ch('veg', 'plants.trendV')}<p class="muted xs">${fT('plants.lead')}</p>`);
}
function digestionCard(X) {
  const D = S.fnd.days, a = F.comfortOf(D, { td: X.td, n: 7 }), b = F.comfortOf(D, { td: X.td, n: 28 });
  if (!b.marked) return card(fT('dig.title'), `<p class="muted">${fT('dig.empty')}</p>`);
  const tile = (c, l) => `<div><span>${fT(l)}</span><b>${c.median == null ? '–' : `${nf(c.median, c.median % 1 ? 1 : 0)}<i> ${fT('dig.of5')}</i>`}</b><small>${c.n ? `${fT('median')} · ${c.n === 1 ? fT('dig.n1') : fT('dig.n', { n: c.n })}` : fT('dig.n0')}</small></div>`;
  const y = C.addDays(X.td, -1), rows = [0, 1, 2, 3].map(w => ({ to: C.addDays(y, -7 * w), f: F.windowOf(X.L, 'fi', { td: X.td, days: 7, back: 7 * w, ref: X.ref }), c: F.comfortOf(D, { td: y, n: 7, back: 7 * w }) }));
  const g = d => S.fnd.ramp.hist.length ? F.targetAt(S.fnd.ramp.hist, d) : null, m = F.moveTogether(X.L, D, { td: X.td, ref: X.ref }), fl = Object.entries(b.flags).filter(([k]) => k !== 'fine').sort((p, q) => q[1] - p[1]);
  const vals = Array.from({ length: 28 }, (_, i) => { const d = C.addDays(X.td, i - 27), x = D[d], l = i === 0 || i === 27 ? dS(d) : ''; return x?.cf == null ? { gap: true, label: l } : { v: x.cf, cls: 'cf' + (x.fl?.some(f => F.SYMPTOMS.includes(f)) ? ' sym' : ''), label: l, title: `${dS(d)}${cl()}${x.cf} ${fT('dig.of5')}${x.fl?.length ? ' · ' + x.fl.map(f => fT('fl.' + f)).join(', ') : ''}` }; });
  let h = `<div class="tiles">${tile(a, 'dig.s7')}${tile(b, 'dig.s28')}</div>${bars(vals, { ...barBox(74, 0.5), max: 5, label: fT('dig.chart') })}<p class="legend flow fl"><span><i class="b-cf"></i>${fT('dig.lgC')}</span>${vals.some(v => / sym/.test(v.cls)) ? `<span><i class="b-sym"></i>${fT('dig.lgS')}</span>` : ''}</p>`;
  if (fl.length) h += `<p class="muted xs">${fT('dig.flags')}${cl()}${fl.map(([k, n]) => `${fT('fl.' + k)} ${n}×`).join(' · ')}</p>`;
  h += `<h3>${fT('dig.table')}</h3><table class="tbl nut"><thead><tr><th>${fT('dig.wk')}</th><th>${fT('fibre.title')}</th><th>${fT('dig.target')}</th><th>${fT('dig.comfort')}</th></tr></thead><tbody>${rows.map(r => `<tr><td>${dS(C.addDays(r.to, -6))}<small>– ${dS(r.to)}</small></td><td>${r.f.enough ? nut('fi', r.f.median) : '–'}<small>${fT('dShort', { n: r.f.n, m: 7 })}</small></td><td>${g(r.to) ? nut('fi', g(r.to)) : '–'}</td><td>${r.c.n ? nf(r.c.mean, 1) : '–'}<small>${fT('dShort', { n: r.c.n, m: 7 })}</small></td></tr>`).join('')}</tbody></table>`;
  if (m) h += `<p class="tip">${esc(fT('dig.move', { a: nf(m.c0, 1), b: nf(m.c1, 1), x: nf(m.f0), y: nf(m.f1) }))} ${esc(fT('dig.notCause'))}</p>`;
  return card(fT('dig.title'), h + `<p class="muted xs">${fT('dig.care')}</p>`);
}
function adhLine(list, label) {
  const one = (days, l) => { const a = F.adherence(list, S.fnd.taken, { td: C.today(), days }); return `<div><span>${fT(l)}</span><b>${a.pct == null ? '–' : `${nf(a.pct * 100)}<i> %</i>`}</b><small>${a.pct == null ? fT('sup.adhNone') : fT(label ? 'sup.adhA' : 'sup.adhS', { t: a.taken, k: a.known })}${a.unknown ? `<br>${fT('sup.unk', { n: a.unknown })}` : ''}</small></div>`; };
  return `${label ? `<h3>${label}</h3>` : ''}<div class="tiles">${one(7, 'd7')}${one(28, 'd28')}</div>`;
}
function supsCard(X) {
  const all = Object.values(S.fnd.sups), act = all.filter(s => s.state === 'active'), rest = all.filter(s => s.state !== 'active');
  const wd = s => !s.days?.length || s.days.length === 7 ? fT('sup.every') : s.days.map(n => df(C.addDays('2026-01-04', n), { weekday: 'short' })).join(', '); // 5 January 2026 is a Monday
  const row = s => { const rv = s.review ? s.review <= X.td ? `<p class="warnTxt xs">${fT('sup.reviewDue', { d: dS(s.review) })}</p>` : `<p class="muted xs">${fT('sup.reviewOn', { d: dS(s.review) })}</p>` : ''; return `<div class="supc"><div class="evh" data-act="supedit" data-id="${esc(s.id)}"><span>${esc(s.name)}</span><span class="go lnk">${t('common.edit')}</span></div><p class="muted xs">${[supLine(s), esc(wd(s)), s.state === 'stopped' ? fT('sup.stoppedOn', { d: dS(s.stopped) }) : s.start ? fT('sup.since', { d: df(s.start) }) : '', s.state === 'paused' ? fT('sup.st.paused') : ''].filter(Boolean).join(' · ')}</p>${s.why ? `<p class="muted xs">${getLang() === 'fr' ? `« ${esc(s.why)} »` : `“${esc(s.why)}”`}</p>` : ''}${s.state === 'stopped' && s.stopWhy ? `<p class="muted xs">${fT('sup.stopWhy')}${cl()}${esc(s.stopWhy)}</p>` : ''}${rv}${adhLine(s)}</div>`; };
  return `<section class="card rise" id="f-sups"><h2>${fT('sup.title')}</h2><p class="muted">${fT('sup.lead')}</p>${!all.length ? `<p>${fT('sup.empty')}</p>` : ''}${act.map(row).join('')}${act.length > 1 ? adhLine(act, fT('sup.all')) : ''}${rest.length ? how(fT('sup.rest') + ` (${rest.length})`, rest.map(row).join(''), 'fsuprest') : ''}<button class="btn ghost" data-act="supedit">${fT('sup.add')}</button>${all.length ? how(fT('sup.how'), `<p>${fT('sup.howT')}</p>`, 'fsuphow') : ''}</section>`;
}
function nutCard(X, keys, title, lead, none) {
  const T = keys.map(k => F.trendOf(X.L, k, X)).filter(x => x.w28.n || x.w7.n || Object.entries(X.L).some(([d, v]) => d > C.addDays(X.td, -28) && v[x.k] != null));
  if (!T.length) return card(title, `<p class="muted">${none}</p><p class="muted xs">${fT('nut.how')}</p>`);
  const cell = (w, k) => `<td>${w.enough ? `<b>${nut(k, w.median)}</b>` : '–'}<small>${fT('dShort', { n: w.n, m: w.of })}</small>${w.change != null ? `<small>${delta(w.change, k)}</small>` : ''}</td>`;
  return card(title, `<p class="muted">${lead}</p><table class="tbl nut"><thead><tr><th>${fT('nut.w')}</th><th>${fT('d7')}</th><th>${fT('d28')}</th></tr></thead><tbody>${T.map(x => `<tr><td>${fT('n.' + x.k)}${x.last ? `<small>${fT('nut.latest', { v: nut(x.k, x.last.v), d: dS(x.last.date) })}</small>` : ''}</td>${cell(x.w7, x.k)}${cell(x.w28, x.k)}</tr>`).join('')}</tbody></table><p class="muted xs">${fT('nut.cap')}</p>`);
}
function bloodCard(X) {
  const all = Object.values(S.fnd.blood).sort((a, b) => a.date < b.date ? 1 : -1), P = F.bloodPlan(S.fnd.blood, X.td);
  const h = P.length ? `<table class="tbl nut"><thead><tr><th>${fT('blood.name')}</th><th>${fT('blood.last')}</th><th>${fT('blood.due')}</th></tr></thead><tbody>${P.map(p => `<tr><td>${esc(p.name)}</td><td>${p.last ? df(p.last) : '–'}</td><td${p.inDays != null && p.inDays <= F.SOON ? ' class="warnTxt"' : ''}>${p.due ? (p.inDays < 0 ? fT('blood.over', { d: df(p.due) }) : df(p.due)) : fT('blood.none')}</td></tr>`).join('')}</tbody></table>${how(`${fT('blood.list')} (${all.length})`, `<ul class="qd">${all.map(b => `<li data-act="bloodedit" data-id="${esc(b.id)}"><div><b>${df(b.date)}</b> <span>${esc(b.name)}</span></div>${b.note ? `<p>${esc(b.note)}</p>` : ''}${b.vals?.length ? `<dl class="vals">${b.vals.map(x => `<dt>${esc(x.n)}</dt><dd>${esc([x.v, x.u].filter(Boolean).join(' '))}${x.ref ? `<small>${esc(x.ref)}</small>` : ''}</dd>`).join('')}</dl><p class="muted xs">${fT('blood.typed')}</p>` : ''}</li>`).join('')}</ul>`, 'fblood')}` : `<p>${fT('blood.empty')}</p>`;
  return `<section class="card rise" id="f-blood"><h2>${fT('blood.title')}</h2><p class="muted">${fT('blood.lead')}</p>${h}<button class="btn ghost" data-act="bloodedit">${fT('blood.add')}</button><p class="muted xs">${fT('blood.talk')}</p></section>`;
}
function recoveryCard(X) {
  const sl = sleepBetween(readJSON('nocturne.v1'), C.addDays(X.td, -7), X.td), r = rhrShift(X.L, X.td), v = rhrShift(X.L, X.td, 'hrv'), hm = m => `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`, tile = (a, b, c) => `<div><span>${a}</span><b>${b}</b><small>${c}</small></div>`;
  const ti = [sl && tile(fT('rec.sleep'), hm(sl.avg), fT('rec.sleepS', { n: sl.nights })), r && tile(fT('rec.rhr'), `${nf(r.now)}<i> ${fT('rec.bpm')}</i>`, fT('rec.s', { b: nf(r.base) })), v && tile(fT('rec.hrv'), `${nf(v.now)}<i> ${fT('rec.ms')}</i>`, fT('rec.s', { b: nf(v.base) }))].filter(Boolean);
  return card(fT('rec.title'), `<p class="muted">${ti.length ? fT('rec.lead') : fT('rec.none')}</p>${ti.length ? `<div class="tiles">${ti.join('')}</div>` : ''}<button class="lnk go tall" data-act="tab" data-tab="physique">${fT('rec.toHs')}</button>${sl ? `<br><a class="lnk go tall" href="../nocturne/">${fT('rec.toNoc')}</a>` : ''}`);
}
const fuelNav = () => `<div class="seg fseg" role="group" aria-label="${fT('nav')}">${[['plan', 'navPlan'], ['found', 'navFound']].map(([v, k]) => `<button data-act="fview" data-v="${v}" class="${(ui.fuelView || 'plan') === v ? 'on' : ''}" aria-pressed="${(ui.fuelView || 'plan') === v}">${fT(k)}</button>`).join('')}</div>`;
function screenFoundations(M) {
  const X = fndCtx(M), list = F.dayList(M.L, { ...X, days: 28 });
  return `<header class="hdr"><h1>${t('tab.fuel')}</h1>${fuelNav()}<p class="muted">${fT('lead')}</p></header>`
    + checkinCard(X) + fibreCard(X, list) + plantsCard(X) + digestionCard(X) + supsCard(X)
    + nutCard(X, ['su', 'sf', 'na', 'k'], fT('fq.title'), fT('fq.lead'), fT('fq.none')) + nutCard(X, ['ca', 'fe', 'vc'], fT('mi.title'), fT('mi.lead'), fT('mi.none'))
    + bloodCard(X) + recoveryCard(X) + card('', how(fT('how'), `<ul>${fT(X.no ? 'howNo' : 'howT').map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="muted xs">${t('set.disclaimer')}</p>`, 'fhow'), 'howc');
}
/* Today: one Foundations item at most, and only when there is something to do (order in foundations.js, todayItem). */
function foundToday(M, td) {
  const X = fndCtx(M), it = F.todayItem({ td, L: M.L, ref: X.ref, ramp: X.ramp, sups: S.fnd.sups, taken: S.fnd.taken, blood: S.fnd.blood, snooze: S.fnd.snooze, noFood: M.noFood }); if (!it) return '';
  const open = (to, txt = fT('today.open')) => `<button class="lnk go" data-act="found" data-to="${to}">${txt}</button>`, later = k => `<button class="btn ghost sm" data-act="snooze" data-k="${k}">${fT('today.later')}</button>`;
  let h = '';
  if (it.k === 'blood') h = `<p>${fR(it.b.inDays < 0 ? 'today.bloodOver' : 'today.blood', { n: it.b.name.replace(/[*~]/g, ''), d: dS(it.b.due) })}</p><div class="row wrap"><button class="btn ghost sm" data-act="found" data-to="f-blood">${fT('today.bloodB')}</button>${later('blood')}</div>`;
  else if (it.k === 'ramp') {
    const s = it.st, v = { g: nf(s.target), x: s.next };
    h = s.stage === 'hold' ? `<p>${fR('today.ask', v)}</p>${scoreBtns(td, S.fnd.days[td]?.cf)}<div class="row wrap">${later('ramp')}</div>` : `<p>${fR('today.' + s.stage, v)}</p><div class="row wrap"><button class="btn pri sm" data-act="ramp" data-v="${s.stage}">${fT(s.stage === 'up' ? 'ramp.upB' : 'ramp.backB', { g: s.next })}</button>${later('ramp')}</div>`;
  } else if (it.k === 'sups') h = `<h2>${it.due.length === 1 ? fT('today.sups1') : fT('today.sups')}</h2>${supRows(it.due, td)}`;
  else h = `<p>${fR('today.cover', { n: it.w.n })}</p><div class="row wrap"><button class="btn ghost sm" data-act="found" data-to="f-fibre">${fT('today.coverB')}</button>${later('cover')}</div>`;
  return `<section class="card rise foundc"><p class="eyebrow">${fT('today.k')}</p>${h}${it.k === 'sups' || it.k === 'ramp' ? open(it.k === 'sups' ? 'f-day' : 'f-fibre') : ''}</section>`;
}
/* The daily log's second page: what the food app brought in besides calories, with its source and whether the day counts. */
function nutLog(days, X, tag) {
  const has = days.filter(([, v]) => Object.keys(DIET).some(k => v[k] != null));
  if (!has.length) return `<p class="muted">${t('fuel.logNutNone')}</p>`;
  return `<ul class="nlog">${days.map(([d, v]) => { const q = F.dayQuality(v, X.ref), ks = Object.keys(DIET).filter(k => v[k] != null); return `<li data-act="logedit" data-d="${d}" data-nut="1"><div><b>${dS(d)}</b>${d < X.td ? `<span class="schip q-${q.cls}">${fT('q.' + q.cls)}</span>` : ''}</div>${ks.length ? `<p>${ks.map(k => `<span${q.flags.some(f => f.k === k) ? ' class="warnTxt"' : ''}><i>${fT('n.' + k)}</i> ${nut(k, v[k])}${tag(v, k)}</span>`).join('')}</p>` : '<p>–</p>'}</li>`; }).join('')}</ul>`;
}
/* ---------- Foundations sheets ---------- */
function supSheet(id) {
  const s = S.fnd.sups[id] || { days: [1, 2, 3, 4, 5, 6, 7], start: C.today(), state: 'active', time: 'any' }, tests = Object.values(S.fnd.blood).sort((a, b) => a.date < b.date ? 1 : -1), inp = (k, v, x = '') => `<input type="text" name="${k}" value="${esc(v || '')}" maxlength="120" autocomplete="off" ${x}>`;
  sheet(`<h2>${fT(id ? 'sup.edit' : 'sup.add')}</h2><p class="muted xs">${fT('sup.lead')}</p>${field(fT('sup.name'), inp('name', s.name, `placeholder="${esc(fT('sup.namePh'))}"`))}<div class="g2">${field(fT('sup.dose'), inp('dose', s.dose))}${field(fT('sup.unit'), inp('unit', s.unit, `placeholder="${esc(fT('sup.unitPh'))}"`))}</div>${field(fT('sup.why'), inp('why', s.why, `placeholder="${esc(fT('sup.whyPh'))}"`))}${field(fT('sup.time'), `<select name="time">${['any', 'morning', 'meal', 'training', 'evening'].map(k => `<option value="${k}"${s.time === k ? ' selected' : ''}>${fT('sup.tm.' + k)}</option>`).join('')}</select>`)}
    <fieldset class="dayset"><legend>${fT('sup.days')}</legend>${[1, 2, 3, 4, 5, 6, 7].map(n => `<label><input type="checkbox" name="d${n}"${s.days.includes(n) ? ' checked' : ''} aria-label="${df(C.addDays('2026-01-04', n), { weekday: 'long' })}"><span>${df(C.addDays('2026-01-04', n), { weekday: 'narrow' })}</span></label>`).join('')}</fieldset>
    <div class="g2">${field(fT('sup.start'), `<input type="date" name="start" value="${s.start || ''}">`)}${field(`${fT('sup.review')} <i>(${t('common.optional')})</i>`, `<input type="date" name="review" value="${s.review || ''}">`)}</div>${tests.length ? field(`${fT('sup.test')} <i>(${t('common.optional')})</i>`, `<select name="test"><option value="">${fT('sup.none')}</option>${tests.map(b => `<option value="${esc(b.id)}"${s.test === b.id ? ' selected' : ''}>${esc(b.name)} · ${df(b.date)}</option>`).join('')}</select>`) : ''}
    ${id ? `<div class="field"><span>${fT('sup.state')}</span><div class="seg" role="radiogroup">${['active', 'paused', 'stopped'].map(k => `<label><input type="radio" name="state" value="${k}"${s.state === k ? ' checked' : ''}><span>${fT('sup.st.' + k)}</span></label>`).join('')}</div></div><div data-stop${s.state === 'stopped' ? '' : ' hidden'}>${field(`${fT('sup.stopWhy')} <i>(${t('common.optional')})</i>`, inp('stopWhy', s.stopWhy))}</div>` : ''}<p class="err" role="alert"></p><div class="row">${id ? `<button class="lnk danger" data-del>${t('common.del')}</button>` : ''}<button class="btn ghost" data-close>${t('common.cancel')}</button><button class="btn pri" data-save>${t('common.save')}</button></div>`, d => {
    const f = d.querySelector('form'), q = k => (f.elements[k]?.value || '').trim();
    d.querySelectorAll('[name=state]').forEach(r => r.onchange = () => { d.querySelector('[data-stop]').hidden = f.elements.state.value !== 'stopped'; });
    d.querySelector('[data-del]')?.addEventListener('click', e => { e.preventDefault(); if (!confirm(fT('sup.del'))) return; removeFnd('sups', id); d.close(); render(); });
    d.querySelector('[data-save]').onclick = e => {
      e.preventDefault(); const days = [1, 2, 3, 4, 5, 6, 7].filter(n => f.elements['d' + n].checked), err = !q('name') ? 'needName' : !days.length ? 'needDay' : null;
      if (err) { d.querySelector('.err').textContent = fT('sup.' + err); return; }
      let o = { ...s, id: s.id || uid(), name: q('name'), dose: q('dose'), unit: q('unit'), why: q('why'), time: q('time'), days, start: q('start') || null, review: q('review') || null, test: q('test') || null };
      const to = id ? f.elements.state.value : 'active'; if (to !== s.state) o = F.supState(o, to, C.today(), q('stopWhy')); else if (to === 'stopped') o.stopWhy = q('stopWhy');
      upsertFnd('sups', o); d.close(); render(); toast(t('common.saved'));
    };
  });
}
function bloodSheet(id) {
  const b = S.fnd.blood[id] || { date: C.today(), vals: [] }, row = (x = {}) => `<div class="vrow4">${[['n', 'm'], ['v', 'v'], ['u', 'u'], ['ref', 'ref']].map(([k, l]) => `<label class="field"><span>${fT('blood.' + l)}</span><input type="text" data-v="${k}" autocomplete="off" maxlength="80" value="${esc(x[k] || '')}"></label>`).join('')}</div>`;
  sheet(`<h2>${fT(id ? 'blood.edit' : 'blood.add')}</h2><div class="g2">${field(fT('blood.date'), `<input type="date" name="date" value="${b.date}">`)}${field(`${fT('blood.next')} <i>(${t('common.optional')})</i>`, `<input type="date" name="next" value="${b.next || ''}">`)}</div><p class="muted xs">${fT('blood.nextH')}</p>${field(fT('blood.name'), `<input type="text" name="name" maxlength="80" autocomplete="off" placeholder="${esc(fT('blood.namePh'))}" value="${esc(b.name || '')}">`)}${field(`${fT('blood.note')} <i>(${t('common.optional')})</i>`, `<input type="text" name="note" maxlength="300" value="${esc(b.note || '')}">`)}<details class="how"${b.vals?.length ? ' open' : ''}><summary>${fT('blood.vals')}</summary><div><p>${fT('blood.valsH')}</p><div id="bvals">${(b.vals || []).map(row).join('')}</div><button class="btn ghost sm" data-addval>${fT('blood.addVal')}</button></div></details><p class="err" role="alert"></p><div class="row">${id ? `<button class="lnk danger" data-del>${t('common.del')}</button>` : ''}<button class="btn ghost" data-close>${t('common.cancel')}</button><button class="btn pri" data-save>${t('common.save')}</button></div>`, d => {
    const f = d.querySelector('form'), box = d.querySelector('#bvals');
    d.querySelector('[data-addval]').onclick = e => { e.preventDefault(); box.insertAdjacentHTML('beforeend', row()); box.lastElementChild.querySelector('input').focus(); };
    d.querySelector('[data-del]')?.addEventListener('click', e => { e.preventDefault(); if (!confirm(fT('blood.del'))) return; removeFnd('blood', id); d.close(); render(); });
    d.querySelector('[data-save]').onclick = e => {
      e.preventDefault(); const name = f.elements.name.value.trim(); if (!name) { d.querySelector('.err').textContent = fT('blood.needName'); return; }
      const vals = [...box.children].map(r => Object.fromEntries([...r.querySelectorAll('[data-v]')].map(i => [i.dataset.v, i.value]))).filter(x => Object.values(x).some(v => v.trim())); // kept exactly as typed
      upsertFnd('blood', { id: b.id || uid(), date: f.elements.date.value || C.today(), name, next: f.elements.next.value || null, note: f.elements.note.value.trim(), vals }); d.close(); render(); toast(t('common.saved'));
    };
  });
}
/* ---------- Foundations actions ---------- */
/* Render, then put the focus back on the same control: several taps in a row stay possible from the keyboard. */
function rerender() {
  const a = document.activeElement?.closest?.('#main [data-act]'), sel = a && Object.entries(a.dataset).map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join('');
  render(); if (sel) $(sel, $('#main'))?.focus({ preventScroll: true });
}
function addPlant(focus) {
  const el = $('#plantIn'); if (!el || !el.value.trim()) return; const d = el.dataset.d;
  checkDay(d, { pl: F.addPlants(S.fnd.days[d]?.pl, el.value) }); el.value = ''; render(); if (focus) $('#plantIn')?.focus({ preventScroll: true });
}
function rampAct(v, value) {
  const X = fndCtx(model()), w = F.windowOf(X.L, 'fi', { ...X, days: 28 });
  S.fnd.ramp = F.rampDo(S.fnd.ramp, v, { td: X.td, st: X.ramp, base: w.enough ? w.median : null, top: F.rampTop(X.kcal), value }); delete S.fnd.snooze.ramp; save(); rerender();
  const g = F.rampState(S.fnd.ramp, { L: X.L, td: X.td }).target; if (v !== 'pause') toast(g ? fT('ramp.saved', { g }) : fT('ramp.cleared'));
}
const FOUND_ACTS = {
  fview: el => { ui.fuelView = el.dataset.v; previewMode = null; rerender(); },
  found: el => { ui.fuelView = 'found'; ui.anchor = el.dataset.to; go('fuel'); },
  fday: el => { const d = C.addDays(ui.fday || C.today(), +el.dataset.n); ui.fday = d >= C.today() ? null : d; rerender(); },
  sup: el => { const { id, d, v } = el.dataset; markSup(d, id, S.fnd.taken[d]?.[id] === +v ? null : +v); rerender(); },
  cf: el => { const { d, v } = el.dataset; checkDay(d, { cf: S.fnd.days[d]?.cf === +v ? null : +v }); rerender(); },
  fl: el => { const { d, v } = el.dataset, cur = S.fnd.days[d]?.fl || []; checkDay(d, { fl: cur.includes(v) ? cur.filter(x => x !== v) : v === 'fine' ? ['fine'] : [...cur.filter(x => x !== 'fine'), v] }); rerender(); },
  veg: el => { const { d, n } = el.dataset, cur = S.fnd.days[d]?.veg; checkDay(d, { veg: cur == null ? (+n > 0 ? 1 : 0) : cur + +n < 0 ? null : Math.min(30, cur + +n) }); rerender(); },
  plantadd: () => addPlant(true), plantpick: el => { const { d, p } = el.dataset; checkDay(d, { pl: F.addPlants(S.fnd.days[d]?.pl, p) }); rerender(); },
  plantdel: el => { const { d, i } = el.dataset; checkDay(d, { pl: (S.fnd.days[d]?.pl || []).filter((_, j) => j !== +i) }); rerender(); },
  fkeep: el => { const { d, k } = el.dataset, v = S.logs[d]?.[k]; if (v == null) return; logDay(d, { [k]: v }); save(); render(); toast(fT('q.kept')); },
  okday: el => { confirmDay(el.dataset.d, el.dataset.v === '1'); rerender(); },
  ramp: el => rampAct(el.dataset.v), snooze: el => { S.fnd.snooze[el.dataset.k] = C.addDays(C.today(), 7); save(); render(); },
  supedit: el => supSheet(el.dataset.id), bloodedit: el => bloodSheet(el.dataset.id), logview: el => { ui.logView = el.dataset.v; rerender(); }
};

/* ---------- PHYSIQUE ---------- */
/* Fat-free mass with its source and band, wherever it is shown. */
function ffmLine(M) {
  if (!M.ffm || !M.ffmInfo) return '';
  const I = M.ffmInfo, kg = v => nf(kgShow(v), 1);
  return `<div class="kv ffm"><span>${t('phys.comp.ffm')}</span><b>${kg(M.ffm)} ± ${kg(I.sd)} ${kgU()}</b><small>${t('phys.comp.src.' + I.src)}${I.lean ? ' · ' + t('phys.comp.lean', { v: kg(I.lean), u: kgU() }) : ''}${I.phase === 'pre' ? ' · ' + t('phys.comp.pre') : ''}</small></div>`;
}
function screenPhysique(M) {
  const p = S.profile; let h = `<header class="hdr"><h1>${t('tab.physique')}</h1></header>`;
  const E = M.bfx.ens, Cp = M.comp;
  if (E && !S.safety.ed) {
    const lo = Math.max(3, E.lo), hi = E.hi;
    const sq = M.src === 'renpho' ? renphoStats(S.renpho.rows)?.latest?.subq : null;
    /* with a DEXA anchor the headline is the calibrated estimate and its band; otherwise the ensemble */
    const head = Cp ? `<div class="kpi">${nf(Cp.bf, 1)}<small> %</small></div><p>${t('phys.comp.band', { lo: nf(Cp.lo, 1), hi: nf(Cp.hi, 1), sd: nf(Cp.sd, 1) })}</p><p class="muted xs">${t('phys.comp.how.' + Cp.src, { d: df(Cp.cal.dxaDate), n: Cp.n, r: nf(Cp.raw.bf, 1) })}</p>`
      : `<div class="kpi">${nf(E.value, 1)}<small> %</small></div><p>${t('phys.bfRange', { lo: nf(lo, 0), hi: nf(hi, 0) })}</p>`;
    const sdH = Cp ? Cp.sd : E.sd;
    h += card(t('phys.bf'), `${head}${ffmLine(M)}${sq != null ? `<p class="muted">${t('phys.subqLine', { v: nf(sq, 1) })}</p>` : ''}${confChip(sdH < 2.5 ? 'high' : sdH < 4 ? 'medium' : 'low')}
      <h3>${t('phys.methods')}</h3><ul class="meth">${E.items.map(i => `<li><span>${i.renpho ? (i.cal ? (i.cal.mode === 'fm' ? t('phys.m.biaRenphoCal', { n: i.n, b: signed(-kgShow(i.cal.cal.bias), 1) + ' ' + kgU(), r: nf(i.raw, 1) }) : t('phys.m.biaRenphoCalPct', { n: i.n, o: signed(i.cal.cal.offset, 1), r: nf(i.raw, 1) })) : t('phys.m.biaRenpho', { n: i.n })) : t('phys.m.' + i.method)}${i.cal ? ' ✓' : ''}</span><b>${nf(i.value, 1)} %</b><small>±${nf(i.sd * 1.96, 1)} · ${df(i.date)} · ${t('phys.weight')} ${Math.round(i.weight * 100)} %</small></li>`).join('')}${M.bfx.stale.map(i => `<li class="stale"><span>${t('phys.m.' + i.method)}</span><b>${nf(i.value, 1)} %</b><small>${df(i.date)} · ${t(i.anchor ? 'phys.comp.anchorK' : 'phys.stale')}</small></li>`).join('')}</ul>`, 'hero');
  } else if (!S.safety.ed) h += card(t('phys.bf'), `<p class="muted">${t('phys.bfNone')}</p>`, 'hero');
  if (!S.safety.ed) h += bfHistoryCard(M);
  // comparisons
  if (p.sex && !S.safety.ed && !S.safety.under18) {
    let cmp = '';
    if (M.bf != null) {
      const an = C.bfAnchors(p.sex, M.age), pc = C.pctFromAnchors(M.bf, an.A), leaner = (1 - pc) * 100;
      cmp += `<p><b>${t('phys.vsAdults', { p: leaner > 99 ? '99+' : nf(leaner), sex: t('sexPl.' + p.sex), a: an.band, b: an.band + 4 })}</b></p>${pctBar(1 - pc, { zones: [{ to: 0.25, cls: 'zb' }, { to: 0.5, cls: 'zm' }, { to: 0.75, cls: 'zg' }, { to: 1, cls: 'zp' }], label: nf(M.bf, 1) + ' %' })}<p class="muted xs">${t('phys.vsSrc')}</p>`;
    }
    if (M.ffm) { const v = C.ffmiNorm(M.ffm, p.cm), dv = M.ffmInfo.sd / (p.cm / 100) ** 2; cmp += `<div class="kv"><span>${t('phys.ffmi')}</span><b>${t('phys.ffmiText', { v: nf(v, 1) })} ± ${nf(dv, 1)}</b><small>${t('phys.comp.ffmiSrc', { s: t('phys.comp.src.' + M.ffmInfo.src), ffm: nf(kgShow(M.ffm), 1) + ' ' + kgU() })} ${p.sex === 'm' ? t('phys.ffmiRef') : t('phys.ffmiRefF')}</small></div>`; }
    const tape = [...S.tapes].sort((a, b) => a.date < b.date ? 1 : -1)[0];
    if (tape?.waist && p.cm) { const r = C.whtr(tape.waist, p.cm); cmp += `<div class="kv"><span>${t('phys.whtr')}</span><b>${t('phys.whtrText', { v: nf(r, 2), band: t('phys.whtrBand.' + (r < 0.5 ? 'ok' : r < 0.6 ? 'mid' : 'high')) })}</b></div>`; }
    const dxa = [...S.scans].filter(s => s.method === 'dxa' && s.alm).sort((a, b) => a.date < b.date ? 1 : -1)[0];
    if (dxa) cmp += `<div class="kv"><span>${t('phys.almi')}</span><b>${t('phys.almiText', { v: nf(dxa.alm / (p.cm / 100) ** 2, 1), d: df(dxa.date) })}</b></div>`;
    if (M.bmiV) { const lean = S.scans.find(s => s.method === 'dxa' && s.weight && s.bf && C.bmi(s.weight, p.cm) >= 25 && s.bf < (p.sex === 'm' ? 20 : 28)); cmp += `<div class="kv"><span>${t('phys.bmi')}</span><small>${t('phys.bmiText', { v: nf(M.bmiV, 1) })}${lean ? ' ' + t('phys.bmiDxa', { d: df(lean.date), b: nf(C.bmi(lean.weight, p.cm), 1), f: nf(lean.bf, 1) }) : ''}</small></div>`; }
    if (cmp) h += card(t('phys.compare'), cmp);
  }
  h += healthspanCard(M);
  if (M.src === 'renpho') h += smartScaleCard();
  // photos
  const photos = [...S.photos].sort((a, b) => a.date < b.date ? 1 : -1);
  h += card(t('phys.photos'), `<p class="muted xs">${t('phys.photoOnDevice')}</p>${how(t('phys.photoHow'), `<div class="poses">${poseSvg('front')}${poseSvg('side')}${poseSvg('back')}</div><dl class="proto">${t('phys.protocol').map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`)}<div class="gal">${photos.map(ph => `<button class="ph" data-act="photo" data-id="${ph.id}"><img data-photo="${ph.id}:front" alt=""><span>${df(ph.date)}${ph.ref ? ' · ' + esc(ph.ref) : ''}${ph.result ? ` · ${ph.result.cropped ? '⚠ ' : ''}${nf(ph.result.navy, 1)} %` : ''}</span></button>`).join('')}</div><button class="btn pri" data-act="photonew">${t('phys.photoNew')}</button>`);
  // tape
  const tapes = [...S.tapes].sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 6);
  h += card(t('phys.tape'), `${how(t('phys.tapeHow'), `<ol>${t('phys.tapeSteps').map(s => `<li>${esc(s)}</li>`).join('')}</ol>`)}${tapes.length ? `<table class="tbl"><thead><tr><th>${t('common.date')}</th><th>${t('phys.neck')}</th><th>${t('phys.waist').split(' (')[0]}</th><th>${t('phys.hip').split(' (')[0]}</th></tr></thead><tbody>${tapes.map(x => `<tr data-act="tape" data-id="${x.id}"><td>${df(x.date, { day: 'numeric', month: 'short' })}</td><td>${nf(cmShow(x.neck), 1)}</td><td>${nf(cmShow(x.waist), 1)}</td><td>${x.hip ? nf(cmShow(x.hip), 1) : '–'}</td></tr>`).join('')}</tbody></table>` : ''}<button class="btn ghost" data-act="tape">${t('phys.tapeAdd')}</button>`);
  // scans
  const scans = [...S.scans].sort((a, b) => a.date < b.date ? 1 : -1);
  h += card(t('phys.scans'), `${scans.map(s => `<div class="kv clickable" data-act="scan" data-id="${s.id}"><span>${t('phys.m.' + s.method)} · ${df(s.date)}</span><b>${nf(s.bf, 1)} %</b><small>${s.weight ? nf(kgShow(s.weight), 1) + ' ' + kgU() : ''}${s.lean ? ` · ${t('phys.leanShort')} ${nf(kgShow(s.lean), 1)}` : ''}${s.vat ? ` · VAT ${nf(s.vat)} g` : ''}</small></div>`).join('')}<button class="btn ghost" data-act="scan">${t('phys.scanAdd')}</button>`);
  if (M.series.length > 1) { const last = M.series.slice(-120); h += card(t('phys.history'), line({ series: [{ pts: last.map(s => ({ x: C.dayNum(s.date), y: kgShow(s.w) })), dots: true, cls: 'raw' }, { pts: last.map(s => ({ x: C.dayNum(s.date), y: kgShow(s.trend) })), cls: 'trend' }], xFmt: x => df(new Date(x * 864e5).toISOString().slice(0, 10), { day: 'numeric', month: 'short' }) })); }
  return h;
}
function healthspanCard(M) {
  const p = S.profile, v = lastOf(S.vitals || []), td = C.today(), tiles = [];
  const tile = (label, value, band, cls, act) => tiles.push(`<div class="hs ${cls || ''}"${act ? ` data-act="${act}"` : ''}><span>${label}</span><b>${value}</b><small>${band}</small></div>`);
  const cl = { low: 'bad', below: 'mid', above: 'ok', high: 'ok', elite: 'ok', ok: 'ok', mid: 'mid', weak: 'bad' };
  /* fitness today: the best aerobic result in form, else the most recent one with its date (never a record from years ago) */
  const aer = ['vo2', 'run5k', 'run10k', 'run21k', 'run42k'].map(k => M.ar?.now[k]).filter(Boolean).sort((a, b) => (a.ago > FORM_DAYS) - (b.ago > FORM_DAYS) || (a.ago > FORM_DAYS ? a.ago - b.ago : b.r.p - a.r.p))[0];
  if (aer) { const b = vo2Band(aer.r.p); tile(t('hs.vo2'), aer.pr.event === 'vo2' ? nf(aer.r.value, 1) : fmtVal(aer.pr.event, aer.r.value), t('hs.vo2B.' + b) + (aer.ago > FORM_DAYS ? ' · ' + df(aer.last) : ''), cl[b]); }
  else tile(t('hs.vo2'), '–', t('hs.addArena'), 'empty', 'pradd');
  if (v?.grip && p.sex) { const g = C.gripT(p.sex, v.grip); tile(t('hs.grip'), `${nf(kgShow(v.grip), 1)} ${kgU()}`, t('hs.gripB.' + g.band, { t: signed(g.t, 1) }), cl[g.band === 'low' ? 'mid' : g.band], 'vitals'); }
  else tile(t('hs.grip'), '–', t('hs.add'), 'empty', 'vitals');
  if (v?.stance != null) { const b = stanceBand(v.stance); tile(t('hs.stance'), v.stance >= 10 ? '10 s' : `${nf(v.stance)} s`, t('hs.stanceB.' + b), cl[b === 'low' ? 'weak' : b], 'vitals'); }
  else tile(t('hs.stance'), '–', t('hs.add'), 'empty', 'vitals');
  const tape = lastOf(S.tapes);
  if (tape?.waist && p.cm) { const r = C.whtr(tape.waist, p.cm), b = whtrBand(r); tile(t('hs.whtr'), nf(r, 2), t('hs.whtrB.' + b), cl[b === 'high' ? 'weak' : b], 'tape'); }
  else tile(t('hs.whtr'), '–', t('hs.addTape'), 'empty', 'tape');
  const rh = Object.entries(M.L).filter(([d, x]) => d > C.addDays(td, -14) && x.rhr > 0).map(([, x]) => x.rhr);
  tile(t('hs.rhr'), rh.length ? `${nf(C.mean(rh))}` : '–', rh.length ? t('hs.rhrB', { n: rh.length }) : t('hs.rhrNone'), rh.length ? '' : 'empty');
  return card(t('hs.title'), `<p class="muted">${t('hs.lead')}</p><div class="hsgrid">${tiles.join('')}</div>${v ? `<p class="muted xs">${t('hs.last', { d: df(v.date) })}</p>` : ''}<button class="btn ghost sm" data-act="vitals">${t('hs.check')}</button><br><button class="lnk go" data-act="found" data-to="">${t('hs.toFound')}</button>${how(t('hs.why'), `<ul>${t('hs.evidence').map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="muted xs">${[SOURCES.mandsager, SOURCES.dodds, SOURCES.araujo].map(x => `<a href="${x.url}" target="_blank" rel="noopener">${esc(x.name)}</a>`).join('<br>')}</p>`, 'hswhy')}`);
}
function vitalsSheet() {
  sheet(`<h2>${t('hs.check')}</h2>${field(t('common.date'), `<input type="date" name="date" value="${C.today()}">`)}${field(`${t('hs.grip')} (${kgU()})`, `<input type="text" inputmode="decimal" name="grip">`, t('hs.gripHow'))}${field(t('hs.stanceIn'), `<input type="number" step="1" min="0" max="10" inputmode="numeric" name="stance">`, t('hs.stanceHow'))}<div class="row"><button class="btn ghost" data-close>${t('common.cancel')}</button><button class="btn pri" data-save>${t('common.save')}</button></div>`, d => {
    const f = d.querySelector('form');
    d.querySelector('[data-save]').onclick = e => {
      e.preventDefault(); const g = fv(f, 'grip'), st = fv(f, 'stance'); if (g == null && st == null) { d.close(); return; }
      const prev = lastOf(S.vitals || []) || {}, o = { id: uid(), date: fv(f, 'date') || C.today(), grip: g != null ? kgRead(g) : prev.grip ?? null, stance: st != null ? C.clamp(+st, 0, 10) : prev.stance ?? null };
      if (o.grip != null && !(o.grip > 3 && o.grip < 120)) { toast(t('arena.badEntry')); return; }
      upsert('vitals', o); d.close(); render(); toast(t('common.saved'));
    };
  });
}
function poseSvg(kind) {
  const body = kind === 'side'
    ? '<ellipse cx="50" cy="16" rx="8" ry="9"/><path d="M46 25h9l3 20-2 14 2 22-3 34h-6l-1-30-2 30h-6l1-36-2-20 3-14z"/><path d="M47 33l14 8-2 4-13-6z"/>'
    : '<ellipse cx="50" cy="16" rx="8" ry="9"/><path d="M40 27h20l4 24-3 10 2 22-4 33h-6l-2-30-2 30h-6l-4-33 2-22-3-10z"/><path d="M40 29l-12 26 3 2 12-22zM60 29l12 26-3 2-12-22z"/>';
  return `<figure><svg viewBox="0 0 100 124" class="pose">${body}<line x1="18" x2="82" y1="57" y2="57" class="g"/></svg><figcaption>${t('phys.' + kind)}</figcaption></figure>`;
}

/* ---------- ARENA ---------- */
const EVENT_GROUPS = { strength: ['bench', 'squat', 'deadlift', 'ohp', 'grip', 'trapbar', 'imtp'], explosive: ['vjump', 'sljump', 'rsi', 'wb6', 'ab6', 'mbthrow'], speed: ['sprint10', 'sprint30', 'fly10', 'sprint60', 'sprint100', 'sprint200', 'sprint400', 'curve', 'cod505'], power: ['row100', 'row200', 'row250', 'row500', 'row1min', 'bike1000', 'ski500', 'row2k', 'yoyo'], aerobic: ['vo2', 'run5k', 'run10k', 'run21k', 'run42k'], upper: ['pullups', 'pushups'] };
const ROBUST_IDS = ['nordic', 'hop', 'ankle', 'hip'];
/* Wattbike: ranked as a 1,000 m-equivalent time internally, always shown as the watts held for that time. */
const bikeW = sec => Math.round(0.35 / (sec / 1000) ** 3);
/* Curve peak speed: stored in km/h, shown in mph for imperial units. */
const spdU = () => imp() ? 'mph' : 'km/h', spdShow = kmh => imp() ? kmh / 1.609344 : kmh, spdRead = v => v == null || v === '' ? null : (imp() ? +String(v).replace(',', '.') * 1.609344 : +String(v).replace(',', '.'));
const curveExtra = kmh => t('arena.curveEq', { ms: nf(kmh / 3.6, 2), s: nf(30 / (kmh / 3.6), 2) });
const fmtVal = (id, v) => {
  if (v == null || !isFinite(v)) return '–';
  const k = EVENTS[id].kind;
  if (id === 'curve') return `${nf(spdShow(v), 1)} ${spdU()}`;
  if (EVENTS[id].kind === 'wbpeak') return `${nf(v)} W`;
  if (id === 'mbthrow') return `${nf(v, 2)} m`;
  if (id === 'yoyo') return `${nf(v)} m`;
  if (id === 'imtp' || id === 'nordic') return `${nf(v)} N`;
  if (id === 'rsi') return nf(v, 2);
  if (id === 'hop') return `${nf(v)} %`;
  if (id === 'ankle') return `${nf(cmShow(v), 1)} ${cmU()}`;
  if (id === 'hip') return `${nf(v)}°`;
  if (id === 'trapbar' || k === 'lift' || k === 'grip') return `${nf(kgShow(v), 1)} ${kgU()}`;
  if (id === 'bike1000') return `${nf(bikeW(v))} W`;
  if (k === 'ljump' || k === 'jump') return `${nf(cmShow(v), cmU() === 'cm' && k === 'ljump' ? 0 : 1)} ${cmU()}`;
  if (k === 'rowtime') return `${nf(v)} m`;
  if (k === 'vo2') return `${nf(v, 1)}`;
  if (k === 'reps') return `${nf(v)} ${t('arena.repsU')}`;
  if (k === 'fly' || id === 'sprint10' || id === 'sprint30' || id === 'cod505') return `${nf(v, 2)} s`;
  return fmtTime(v);
};
/* A change in the event's own units, sign = better (+) or worse (−). */
const fmtGain = (id, d) => {
  const k = EVENTS[id].kind, s = d > 0 ? '+' : d < 0 ? '−' : '±', a = Math.abs(d);
  if (C.lowerBetter(id)) return `${s}${a >= 60 ? fmtTime(a) : nf(a, a < 1 ? 2 : 1) + ' s'}`;
  if (id === 'trapbar' || k === 'lift' || k === 'grip') return `${s}${nf(kgShow(a), 1)} ${kgU()}`;
  if (k === 'jump' || k === 'ljump' || id === 'ankle') return `${s}${nf(cmShow(a), 1)} ${cmU()}`;
  if (k === 'reps') return `${s}${nf(a, a < 1 ? 1 : 0)} ${t('arena.repsU')}`;
  if (id === 'curve') return `${s}${nf(spdShow(a), 1)} ${spdU()}`;
  if (id === 'rsi') return `${s}${nf(a, 2)}`;
  if (id === 'mbthrow') return `${s}${nf(a, 2)} m`;
  if (k === 'vo2') return `${s}${nf(a, 1)}`;
  return `${s}${nf(a)} ${{ wb6: 'W', ab6: 'W', imtp: 'N', nordic: 'N', yoyo: 'm', row1min: 'm', hop: '%', hip: '°' }[id] || ''}`.trim();
};
/* one side of a bilateral screen, in its raw unit (the hop summary is a %, its sides are distances) */
const sideVal = (id, v) => id === 'hop' ? `${nf(cmShow(v), cmU() === 'cm' ? 0 : 1)} ${cmU()}` : fmtVal(id, v);
const fmtNoise = (id, x) => fmtGain(id, x).replace(/^[+−±]/, '±');
/* Verdict chip for a change: real gain, inside the noise, real drop. */
const verdictChip = (id, ch) => ch ? `<span class="vchip v-${ch.verdict}" title="${esc(t('arena.noiseT', { n: fmtNoise(id, ch.bar) }))}">${t('arena.vd.' + ch.verdict, { d: fmtGain(id, ch.d), n: fmtNoise(id, ch.bar) })}</span>` : '';
const confBadge = cf => cf && (cf.recorded || cf.c < 1) ? `<span class="cbadge c-${cf.level}" title="${esc(cf.f.map(x => t('arena.cf.' + x.k)).join(' · ') || t('arena.cf.clean'))}">${t('arena.conf.' + cf.level)}</span>` : '';
const statusChip = s => s ? `<span class="schip s-${s}">${t('arena.st.' + s)}</span>` : '';
const popLabel = pops => (pops || []).map(p => t('arena.pop.' + p)).join(' · ');

/* Tracked events (no adult reference data): best result, progress against the previous best, never a tier. */
function trackRow(id, M) {
  const b = C.trackBest(S.prs, id), name = t('arena.ev.' + id);
  if (!b) return `<div class="ev empty" data-act="event" data-id="${id}"><span>${name}</span><small>${t('arena.trackNone')}</small></div>`;
  const bw = +b.pr.bw || M.who.kg;
  const extra = id === 'wb6' ? `${nf(b.value / bw, 1)} W/kg` : id === 'curve' ? curveExtra(b.value) : id === 'mbthrow' ? t('arena.ballN', { kg: nf(+b.pr.ball || 0) })
    : id === 'yoyo' ? t('arena.yoyoVo2', { v: nf(b.value * 0.0084 + 36.4, 1) }) : id === 'imtp' ? `${nf(b.value / bw, 1)} N/kg` : id === 'rsi' ? t('arena.rsiAt', { h: nf(+b.pr.drop || 30) }) : id === 'cod505' && b.pr.l > 0 && b.pr.r > 0 ? t('arena.codSides', { l: nf(+b.pr.l, 2), r: nf(+b.pr.r, 2), g: nf(Math.abs(b.pr.l - b.pr.r), 2) }) : id === 'trapbar' ? t('arena.trapE1', { w: nf(kgShow(+b.pr.weight), 1), r: b.pr.reps || 1, u: kgU() }) : '';
  const ch = C.changeVs(id, C.baselineOf(S.prs, id, b.last), b.last, M.who);
  const cf = C.prConf(b.pr), stale = daysSince(b.last.date) > FORM_DAYS;
  return `<div class="ev" data-act="event" data-id="${id}"><div class="evh"><span>${name}</span><span class="chip">${t('arena.tracked')}</span></div><div class="evv"><b>${fmtVal(id, b.value)}</b><small>${df(b.pr.date)}</small>${confBadge(cf)}${stale ? statusChip('history') : ''}</div><div class="evp">${extra}${ch ? ` ${b.last !== b.pr ? t('arena.lastIs', { v: fmtVal(id, C.prValue(b.last).value) }) + ' ' : ''}${verdictChip(id, ch)}` : ''}</div></div>`;
}
function rankedRow(id, M, A, cnt) {
  const sex = S.profile.sex, b = A.best[id], r = b.r, counted = !!cnt[id];
  const lvlTxt = r.nextLevel && r.nextLevel.kmh != null ? (r.tier >= 7 || Math.abs(r.nextLevel.kmh - r.next) > 0.05 ? t('arena.next', { gap: `+${nf(Math.max(0.1, spdShow(r.nextLevel.kmh - r.value)), 1)} ${spdU()}`, tier: 'FFA ' + r.nextLevel.name }) + '. ' : '') : r.nextLevel && (r.tier >= 7 || Math.abs(r.nextLevel.time - r.next) > 0.005) ? t('arena.next', { gap: `−${(r.value - r.nextLevel.time).toFixed(2)} s`, tier: 'FFA ' + r.nextLevel.name }) + '. ' : '';
  const nextTxt = lvlTxt + (r.tier < 7 ? t('arena.next', { gap: gapTxt(id, r), tier: tierName(r.tier + 1)[0] }) : t('arena.top'));
  const ev = EVENTS[id];
  const desc = r.wbEq ? t(id === 'ab6' ? 'arena.ab6Rank' : 'arena.wb6Rank', { leg: nf(r.wbEq.legW), wkg: nf(r.value / (+b.pr.bw || M.who.kg), 1), t: fmtTime(r.wbEq.time), w: nf(Math.round(r.wbEq.watts1k)) })
    : ev.kind === 'fly' ? t('arena.flyRank', { ms: nf(r.ms, 2), t: nf(r.eq60, 2), l: r.level ? 'FFA ' + r.level : t('arena.ffaBelow') })
    : r.eq60 != null ? t('arena.curveRank', { t: nf(r.eq60, 2), l: r.level ? 'FFA ' + r.level : t('arena.ffaBelow'), ms: nf(r.value / 3.6, 2) })
    : r.open != null ? t(r.factor < 0.9995 ? 'arena.ffaAge' : 'arena.ffa', { l: r.level ? 'FFA ' + r.level : t('arena.ffaBelow'), o: fmtTime(r.open), k: nf(r.factor, 4), pts: nf(r.points) })
    : ev.kind === 'row2k' ? t('arena.row2kRank', { p: topPct(r.p) })
    : ev.low ? t('arena.vsLow', { p: topPct(r.p), sex: t('sexPl.' + sex) }) : ev.pop === 'gen' ? t('arena.vsAge', { p: topPct(r.p), sex: t('sexPl.' + sex) }) : `${t('arena.vsPart', { p: topPct(r.p) })}. ${t('arena.vsAll', { p: topPct(r.pop.mid), lo: topPct(r.pop.hi), hi: topPct(r.pop.lo), sex: t('sexPl.' + sex) })}`;
  const sayersTxt = id === 'vjump' && C.sayers(r.value, M.who.kg) > 0 ? `<div class="evp">${t('arena.sayers', { w: nf(rnd(C.sayers(r.value, M.who.kg), 10)), wkg: nf(C.sayers(r.value, M.who.kg) / M.who.kg, 1), se: nf(C.SAYERS_SEE) })}</div>` : '';
  const fam = !counted ? (() => { if (ev.domain === 'aerobic') return `<div class="famnote">${t('arena.famAero')}</div>`; const twin = Object.keys(A.best).find(x => x !== id && cnt[x] && EVENTS[x].domain === ev.domain && EVENTS[x].fam === ev.fam); return twin ? `<div class="famnote">${t('arena.famSkip', { ev: t('arena.ev.' + twin) })}</div>` : `<div class="famnote">${t('arena.famTop3')}</div>`; })() : '';
  const N = A.now[id], formTxt = N && (N.n > 1 || N.pr !== b.pr) ? `<div class="evp">${t(N.n > 1 ? 'arena.formNowN' : 'arena.formNow', { v: fmtVal(id, N.r.value), n: N.n, d: df(N.last) })} ${tierBadge(N.r.tier)}</div>` : '';
  const extrapTxt = r.extrap ? `<small class="muted">${t('arena.extrap')}</small>` : '';
  return `<div class="ev${counted ? '' : ' nc'}" data-act="event" data-id="${id}"><div class="evh"><span>${t('arena.ev.' + id)}</span>${tierBadge(r.tier)}</div><div class="evv"><b>${fmtVal(id, r.value)}</b><small>${df(b.pr.date)}</small>${statusChip(b.status)}${confBadge(b.conf)}</div><div class="evp">${desc}</div>${extrapTxt}${sayersTxt}${formTxt}${fam}${heat(progress(r))}<small class="muted">${nextTxt}</small></div>`;
}
/* The tiers a 90 % range touches: one badge when it stays inside a tier, the two ends when it does not. */
const rangeTiers = R => { if (!R) return ''; const a = C.scoreTier(R[0]), b = C.scoreTier(R[1]); return a === b ? tierBadge(a) : `${tierBadge(a)}<span class="tdash">–</span>${tierBadge(b)}`; };
const rangeTxt = R => R ? t('arena.range', { lo: sc(R[0]), hi: sc(R[1]) }) : '';
const oldAreas = (F, doms) => doms.filter(d => F.stale[d]);
/* Overall score block: the current level with its 90 % range, lifetime best under it. A tier is only given when the whole
   range sits inside it. Against all adults there is no tier: the ladder is defined among people who do the events. */
function overallBlock(label, v, R, life, text, lens, { prov = '', old = [] } = {}) {
  const tail = prov ? `<p class="prov">${prov}</p>` : '';
  if (v == null) return `<div class="score"><p class="eyebrow">${label}</p><div class="kpi">–</div>${tail}<small>${text}</small></div>`;
  const sub = `<p class="ovsub">${old.length ? `<span class="schip s-due">${t('arena.oldIn', { l: old.map(d => t('arena.domS.' + d)).join(', ') })}</span>` : `<span class="schip s-form">${t('arena.formK')}</span>`} ${life != null ? t('arena.bestEver', { v: sc(life) }) : ''}</p>`;
  const top = `<div class="score"><p class="eyebrow">${label}</p><div class="kpi">${sc(v)}</div><p class="rng">${rangeTxt(R)}</p>`;
  if (lens === 'gen') return `${top}${sub}<p class="flav">${t('arena.genTop', { p: topPct(v / 100) })}</p>${tail}<small>${text}</small></div>`;
  const ti = C.scoreTier(v), one = !R || C.scoreTier(R[0]) === C.scoreTier(R[1]), nxt = ti < 7 ? TIER_P[ti] * 100 : null, lo = ti ? TIER_P[ti - 1] * 100 : 0;
  const nextTxt = one ? `${heat(nxt ? (v - lo) / (nxt - lo) : 1)}<small class="nxt">${nxt ? (g => t(g === 1 ? 'arena.toNext1' : 'arena.toNext', { gap: nf(g), tier: tierName(ti + 1)[0] }))(Math.max(1, nxt - Math.floor(v + 1e-9))) : t('arena.top')}</small>` : '';
  return `${top}<p class="tiers">${rangeTiers(R) || tierBadge(ti)}</p>${sub}${nextTxt}${tail}<small>${text}</small></div>`;
}
function batteryCard(M) {
  const due = B.batteryDue(S.prs), open = B.batteryOpen(S.prs), cmp = B.batteryCompare(S.prs, M.who);
  let h = `<p class="muted xs">${t('arena.batLead')}</p>`;
  h += due.never ? `<p><b>${t('arena.batNever')}</b></p>` : `<p><b>${due.due ? t('arena.batDue', { d: df(due.last) }) : t('arena.batNext', { d: df(due.next), n: due.left })}</b></p>`;
  if (cmp) {
    const rows = cmp.rows.map(r => `<tr data-act="event" data-id="${r.id}"><td>${t('arena.ev.' + r.id)}</td><td class="num muted">${r.v0 != null ? fmtVal(r.id, r.v0) : '–'}</td><td class="num"><b>${fmtVal(r.id, r.v)}</b></td><td>${r.ch ? `<span class="vchip v-${r.ch.verdict}" title="${esc(t('arena.noiseT', { n: fmtNoise(r.id, r.ch.bar) }))}">${fmtGain(r.id, r.ch.d)}</span>` : `<span class="vchip v-first">${t('arena.vd.first')}</span>`}</td></tr>`).join('');
    h += `<p class="xs muted">${t(cmp.prev ? 'arena.batVsPrev' : 'arena.batVsBest', { d: df(cmp.cur.date), p: cmp.prev ? df(cmp.prev.date) : '' })}${cmp.cur.cond ? ' · ' + condLine(cmp.cur.cond) : ''}</p><table class="tbl bat"><thead><tr><th>${t('arena.batTest')}</th><th>${t('arena.batBefore')}</th><th>${t('arena.batNow')}</th><th>${t('arena.batChange')}</th></tr></thead><tbody>${rows}</tbody></table>`;
    if (cmp.rows.some(r => r.ch)) h += `<p class="xs legend flow"><span><i class="vk v-real"></i>${t('arena.vk.real')}</span><span><i class="vk v-noise"></i>${t('arena.vk.noise')}</span><span><i class="vk v-drop"></i>${t('arena.vk.drop')}</span></p><p class="tip">${t('arena.batSum', { r: cmp.real, d: cmp.drop, n: cmp.rows.filter(r => r.ch).length })}</p>`;
    if (B.batteries(S.prs).length >= 2) h += batteryTrendTable(M);
  }
  if (open) h += `<p class="xs muted">${t('arena.batOpen', { l: open.left.map(s => t('arena.ev.' + s[0])).join(', ') })}</p>`;
  h += `<button class="btn ${due.due || open ? 'pri' : 'ghost'} sm" data-act="battery">${t(open ? 'arena.batGoOn' : 'arena.batStart')}</button>`;
  h += how(t('arena.batHow'), `<ol class="steps">${t('arena.batSteps').map(x => `<li>${esc(x)}</li>`).join('')}</ol><p class="xs muted">${t('arena.batWhy')}</p>`, 'battery');
  return card(t('arena.batTitle'), h, 'batc');
}
function batteryTrendTable() {
  const L = B.batteries(S.prs).slice(0, 4).reverse(), ids = BATTERY.filter(id => L.some(b => b.prs[id]));
  return how(t('arena.batTrend'), `<div class="tscroll"><table class="tbl"><thead><tr><th></th>${L.map(b => `<th class="num">${df(b.date, { month: 'short', year: '2-digit' })}</th>`).join('')}</tr></thead><tbody>${ids.map(id => `<tr><td>${t('arena.ev.' + id)}</td>${L.map(b => `<td class="num">${b.prs[id] ? fmtVal(id, C.prValue(b.prs[id]).value) : '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`, 'battrend');
}
const condLine = c => [c.surface ? t('arena.sf.' + c.surface) : null, c.timing ? t('arena.t.' + c.timing) : null, c.att ? t('arena.attN', { n: c.att >= 3 ? '3+' : c.att }) : null, c.rested === false ? t('arena.cf.tired') : c.rested ? t('arena.restedY') : null, c.fasted ? t('arena.fastedY') : null].filter(Boolean).join(' · ');
function robustCard(M) {
  const R = B.robustLatest(S.prs);
  const row = id => {
    const x = R[id]; if (!x) return `<button class="uchip" data-act="event" data-id="${id}">${t('arena.ev.' + id)}</button>`;
    const s = x.sides, p = x.pr;
    const sideTxt = id === 'hip' ? t('arena.hipSides', { il: nf(s.ir[0]), ir: nf(s.ir[1]), el: nf(s.er[0]), er: nf(s.er[1]) })   : t('arena.sides', { l: sideVal(id, s.l), r: sideVal(id, s.r) });
    const main = id === 'hop' ? t('arena.lsi', { v: nf(s.lsi) }) : id === 'hip' ? t('arena.gapDeg', { v: nf(s.gap) }) : t('arena.gapMain', { g: sideVal(id, s.gap), p: nf(s.pct) });
    const flag = s.flag ? `<span class="schip s-due">${t('arena.rflag.' + id)}</span>` : `<span class="schip s-form">${t('arena.rok')}</span>`;
    return `<div class="ev" data-act="event" data-id="${id}"><div class="evh"><span>${t('arena.ev.' + id)}</span>${flag}</div><div class="evv"><b>${main}</b><small>${df(p.date)}</small></div><div class="evp">${sideTxt}${s.low ? ' · ' + t('arena.nordicLow') : ''}</div></div>`;
  };
  const done = ROBUST_IDS.filter(id => R[id]), open = ROBUST_IDS.filter(id => !R[id]);
  return card(`<span class="dh">${t('arena.robTitle')}</span><span class="chip">${t('arena.tracked')}</span>`, `<p class="muted xs">${t('arena.robLead')}</p>` + done.map(row).join('') + (open.length ? `<div class="untested"><small>${t(done.length ? 'arena.untested' : 'arena.untestedAll')}</small><div class="uchips">${open.map(row).join('')}</div></div>` : ''), 'domc robc' + (done.length ? '' : ' bare'));
}
/* Lean mass for the per-kg ratios: the DEXA-calibrated scale estimate when there is one (and the lean mass on each
   result's own date), else the latest DEXA scan. */
function leanSource(M) {
  const rows = S.renpho.rows || {}, cal = M.src === 'renpho' ? dxaCalibration(rows, S.scans) : null;
  if (cal && cal.anchors.some(a => a.dxa.bmc)) {
    const days = Object.keys(rows).filter(d => rows[d].bf > 0).sort();
    const at = d => {
      const k = days.filter(x => Math.abs(C.dayNum(x) - C.dayNum(d)) <= 14).sort((a, b) => Math.abs(C.dayNum(a) - C.dayNum(d)) - Math.abs(C.dayNum(b) - C.dayNum(d)))[0];
      const e = k ? compAt(rows, cal.anchors, k) : null;
      return e?.lean ? { lean: e.lean, date: k, sd: e.ffmSd, phase: e.phase } : null;
    };
    const cur = days.length ? at(days[days.length - 1]) : null;
    if (cur) return { ...cur, ago: C.dayNum(C.today()) - C.dayNum(cur.date), src: M.comp?.src || 'dxaCal', anchor: cal.dxaDate, at };
  }
  const L = B.dexaLean(S.scans);
  return L ? { ...L, src: 'dxa' } : null;
}
function leanCard(M) {
  const L = leanSource(M);
  if (!L) return card(t('arena.leanMassT'), `<p class="muted">${t('arena.leanNone')}</p><button class="btn ghost sm" data-act="scan">${t('arena.leanAdd')}</button>`, 'leanc');
  const rows = B.perLean(S.prs, M.who, L);
  const body = rows.length ? `<table class="tbl"><thead><tr><th></th><th class="num">${t('arena.perLean')}</th><th class="num">${t('arena.perBw')}</th></tr></thead><tbody>${rows.map(r => `<tr data-act="event" data-id="${r.id}"><td>${t('arena.lm.' + r.id)}${r.gap > 120 ? ` <span class="schip s-history" title="${esc(t('arena.leanGapT'))}">${t('arena.leanGap', { n: Math.round(r.gap / 30.44) })}</span>` : ''}</td><td class="num"><b>${r.unit === '×' ? '×' + nf(r.v, 2) : nf(r.v, 1) + ' ' + r.unit}</b></td><td class="num muted">${r.unit === '×' ? '×' + nf(r.vBw, 2) : nf(r.vBw, 1) + ' ' + r.unit}</td></tr>`).join('')}</tbody></table>` : `<p class="muted">${t('arena.leanNoPerf')}</p>`;
  const lead = L.at ? t('arena.leanLeadCal', { kg: `${nf(kgShow(L.lean), 1)} ± ${nf(kgShow(L.sd), 1)} ${kgU()}`, d: df(L.date), a: df(L.anchor) }) : t('arena.leanLead', { kg: `${nf(kgShow(L.lean), 1)} ${kgU()}`, d: df(L.date) }) + (L.ago > 180 ? ' ' + t('arena.leanOld') : '');
  return card(t('arena.leanMassT'), `<p class="muted xs">${lead}</p>${body}<p class="xs muted">${t('arena.leanNote')}</p>`, 'leanc');
}
function screenArena(M) {
  const A = M.ar, sex = S.profile.sex, lens = ui.lens || 'trained';
  let h = `<header class="hdr"><h1>${t('arena.title')}</h1><p class="muted">${t('arena.lead')}</p></header>`;
  if (!sex) return h + card('', `<p class="muted">${t('ob.you')}</p>`);
  const F = A.fm[lens], Lt = A.lt[lens];
  const domVals = DOMAINS.map(d => ({ label: t('arena.domS.' + d), name: t('arena.dom.' + d), v: F.dom[d] ?? null, life: Lt.dom[d] ?? null, d }));
  let top = `<div class="seg sm lens" role="group" aria-label="${esc(t('arena.lensL'))}"><button data-act="lens" data-v="trained" class="${lens === 'trained' ? 'on' : ''}" aria-pressed="${lens === 'trained'}">${t('arena.lensT')}</button><button data-act="lens" data-v="gen" class="${lens === 'gen' ? 'on' : ''}" aria-pressed="${lens === 'gen'}">${t('arena.lensG')}</button></div>`;
  const nOf = { n: F.nDom, of: F.of };
  top += `<div class="g2">${overallBlock(t('arena.peak'), F.peak, F.peakRange, Lt.peak, t('arena.peakShort'), lens, { prov: F.peak != null && F.peakProvisional ? t(F.nDom < F.of ? 'arena.peakProv' : 'arena.peakPartial', nOf) : '', old: oldAreas(F, F.peakOf) })}${overallBlock(t('arena.balance'), F.balance, F.balanceRange, Lt.balance, t('arena.balanceShort'), lens, { prov: F.provisional && F.balance != null ? t('arena.provisional', nOf) : '', old: oldAreas(F, DOMAINS) })}</div>`;
  const rivals = S.rivals || [], rv = rivals.find(x => x.id === ui.rival) || null;
  /* Duel codes carry best-ever scores against trained people: compare like with like. */
  top += radar(domVals.map(x => rv ? { ...x, v: A.lt.trained.dom[x.d] ?? null, v2: rv.dom[x.d] ?? null } : { ...x, v2: x.life, alt: x.life }), 300, t('arena.radarAlt', { s: domVals.map(x => `${x.name} ${x.v == null ? '–' : sc(x.v)}`).join(', ') }));
  top += rv ? `<p class="legend"><i class="me"></i>${esc(S.profile.name || t('duel.you'))}<i class="them"></i>${esc(rv.name)}</p>` : `<p class="legend"><i class="me"></i>${t('arena.lgForm')}<i class="them"></i>${t('arena.lgLife')}</p>`;
  top += `<p class="xs muted lensnote">${t(lens === 'gen' ? 'arena.lensNoteG' : 'arena.lensNoteT')}</p>`;
  if (A.lean != null) top += `<div class="kv"><span>${t('arena.leanTitle')}</span><b>${nf(A.lean)}</b><small>${t('arena.leanText')}</small></div>`;
  const spans = R => R && C.scoreTier(R[0]) !== C.scoreTier(R[1]);
  if (lens === 'trained' && (spans(F.peakRange) || spans(F.balanceRange))) top += `<p class="muted xs">${t('arena.tierSpan')}</p>`;
  if (F.nDom && F.missing.length) top += `<p class="tip">${t('arena.untestedTip', { l: F.missing.map(d => t('arena.dom.' + d)).join(', ') })}</p>`;
  const bal = F.balance, D = F.dom;
  if (bal != null) {
    /* the limiter: the domain whose next tier lifts the weighted Balance most (a half-weight domain lifts it half as much) */
    const present = domVals.map(x => ({ ...x, v: D[x.d] ?? null })).filter(x => x.v != null);
    const lift = x => { const nextP = TIER_P.find(b => b * 100 > x.v); return C.balanceOf({ ...D, [x.d]: Math.max(x.v, (nextP || 0.999) * 100) }); };
    const weak = present.reduce((a, b) => lift(b) > lift(a) ? b : a), nb = lift(weak);
    top += lens === 'gen' ? `<p class="tip">${t('arena.limiterG', { d: weak.name, a: sc(bal), b: sc(nb) })}</p>` : `<p class="tip">${t('arena.limiter', { d: weak.name, a: sc(bal), b: sc(nb), tier: tierName(C.scoreTier(nb))[0] })}</p>`;
  } else if (F.nDom < 3) top += `<p class="muted">${t('arena.needMore')}</p>`;
  top += how(t('arena.howScores'), `<p>${t('arena.peakText')} ${t('arena.balanceText')} ${t('arena.gapText')}</p><p>${t('arena.famText')}</p><p>${t('arena.formText')}</p><p>${t('arena.lensText')}</p><p>${t('arena.confText')}</p><p>${t('arena.overallNote')}</p>`, 'scores');
  h += card('', top, 'hero arh');
  h += batteryCard(M);
  { // closest level-ups
    const bs = bosses(A.best, 3);
    if (bs.length) h += card(t('arena.bosses'), `<p class="muted xs">${t('arena.bossesLead')}</p>` + bs.map(b => `<div class="ev boss" data-act="event" data-id="${b.id}"><div class="evh"><span>${t('arena.ev.' + b.id)}</span>${b.level ? `<span class="lvl">FFA ${b.level}</span>` : tierBadge(b.tier)}</div><div class="evv"><b>${fmtVal(b.id, b.target)}</b><small>${t('arena.bossGap', { now: fmtVal(b.id, b.value), p: nf(Math.max(0.1, b.rel * 100), 1) })}</small></div></div>`).join(''));
  }
  h += duelCard(M);
  for (const [dom, ids] of Object.entries(EVENT_GROUPS)) {
    const has = id => EVENTS[id].kind === 'track' ? !!C.trackBest(S.prs, id) : !!A.best[id];
    const done = ids.filter(has), open = ids.filter(id => !has(id));
    const openRow = open.length ? `<div class="untested"><small>${t(done.length ? 'arena.untested' : 'arena.untestedAll')}</small><div class="uchips">${open.map(id => `<button class="uchip" data-act="event" data-id="${id}">${t('arena.ev.' + id)}</button>`).join('')}</div></div>` : '';
    const v = F.dom[dom], lv = Lt.dom[dom], old = F.stale[dom], pops = A.pops[dom];
    const head = `<span class="dh">${t('arena.dom.' + dom)}</span>` + (v != null ? `<span class="dsw"><span class="dscore">${sc(v)}</span> ${lens === 'trained' ? rangeTiers(F.range[dom]) : ''}</span>` : '');
    const meta = v != null ? `<p class="dmeta">${old ? `<span class="schip s-due">${t(old.all ? 'arena.noForm' : 'arena.partOld', { d: df(C.addDays(C.today(), -old.ago)) })}</span>` : `<span class="schip s-form">${t('arena.formK')}</span>`} ${rangeTxt(F.range[dom])} · ${t('arena.bestEver', { v: sc(lv) })}${F.partial[dom] ? ` · <span class="schip s-due">${t('arena.partial', { l: F.partial[dom].map(f => t('arena.famOf.' + f)).join(', ') })}</span>` : ''}${pops ? ` · <span class="popl">${t('arena.vs')} ${popLabel(pops)}</span>` : ''}${Lt.fams[dom] > 1 ? ` · ${t('arena.famN', { n: Math.min(3, Lt.fams[dom]), of: Lt.fams[dom] })}` : ''}</p>${pops?.includes('athletes') && lens === 'trained' ? `<p class="xs tip">${t('arena.eliteNote')}</p>` : ''}` : lens === 'gen' && Lt.of < DOMAINS.length && A.lt.trained.dom[dom] != null ? `<p class="dmeta">${t('arena.noPopData')}</p>` : '';
    h += card(head, meta + done.map(id => EVENTS[id].kind === 'track' ? trackRow(id, M) : rankedRow(id, M, A, (v != null ? F : A.fm.trained).counted)).join('') + openRow + (dom === 'strength' && (A.gl || A.benchGl) ? `<div class="kv"><span>${t('arena.glTitle')}</span><b>${A.gl ? t('arena.glTotal', { tot: `${nf(kgShow(A.gl.total), 1)} ${kgU()}`, bw: `${nf(kgShow(A.gl.bw), 1)} ${kgU()}`, pts: nf(A.gl.points, 1) }) : t('arena.glBench', { pts: nf(A.benchGl, 1) })}</b><small>${t('arena.glText', { c: t('arena.ageClass.' + C.ageClass(M.age)) })}${A.gl && A.benchGl ? ' ' + t('arena.glBench', { pts: nf(A.benchGl, 1) }) + '.' : ''}</small></div>` : '') + `<button class="btn ghost sm" data-act="pradd" data-dom="${dom}">${t('arena.add')}</button>`, 'domc' + (done.length ? '' : ' bare'));
  }
  h += robustCard(M);
  h += leanCard(M);
  h += card(t('arena.ladder'), `<div class="tierrow">${TIERS.map((_, i) => tierBadge(i)).join('')}</div>${how(t('arena.ladderOpen'), `<ol class="ladder">${TIERS.map((_, i) => `<li>${tierBadge(i)}<span>${esc(tierName(i)[1])}</span><small>${t('tier.band')[i]}</small></li>`).reverse().join('')}</ol><p class="muted xs">${t('arena.ladderNote')}</p>`, 'ladder')}${field(t('arena.variant'), selIn('profile.variant', S.profile.variant, [['classic', t('set.variant.classic')], ['f', t('set.variant.f')]]))}`);
  h += card(t('arena.calc'), `<div class="g2">${field(`${t('arena.weightKg')} (${kgU()})`, `<input type="text" inputmode="decimal" id="c1w" value="100">`)}${field(t('arena.reps'), `<input type="number" inputmode="numeric" id="c1r" value="5">`)}</div><p id="c1o" class="kpi sm"></p>`);
  return h;
}
const sc = v => nf(Math.floor(v + 1e-9)); // scores shown rounded down so the number, its tier and the gap agree
const topPct = p => { const x = (1 - p) * 100; return x < 0.1 ? '0.1' : x < 1 ? nf(x, 1) : nf(x); };
function gapTxt(id, r) {
  const k = EVENTS[id].kind;
  if (k === 'lift' || k === 'grip') return `+${nf(kgShow(r.next - r.value), 1)} ${kgU()}`;
  if (k === 'rowtime') return `+${nf(r.next - r.value)} m`;
  if (k === 'vo2') return `+${nf(r.next - r.value, 1)}`;
  if (k === 'jump' || k === 'ljump') return `+${nf(cmShow(r.next - r.value), 1)} ${cmU()}`;
  if (k === 'reps') return `+${Math.max(1, Math.ceil(r.next - r.value))} ${t('arena.repsU')}`;
  if (id === 'bike1000') return `+${nf(Math.max(1, bikeW(r.next) - bikeW(r.value)))} W`;
  if (k === 'curve') return `+${nf(Math.max(0.1, spdShow(r.next - r.value)), 1)} ${spdU()}`;
  if (k === 'wbpeak') return `+${nf(Math.max(1, Math.ceil(r.next - r.value)))} W`;
  const d = r.value - r.next; return d >= 60 ? `−${fmtTime(d)}` : `−${nf(d, d >= 10 ? 1 : 2)} s`;
}
function progress(r) { if (r.tier >= 7) return 1; const lo = r.tier ? C.invcdf(TIER_P[r.tier - 1]) : C.invcdf(0.005), hi = C.invcdf(TIER_P[r.tier]); return C.clamp((C.invcdf(r.p) - lo) / (hi - lo), 0, 1); }

/* ---------- SETTINGS ---------- */
function screenSettings(M) {
  const p = S.profile; let h = `<header class="hdr"><h1>${t('tab.settings')}</h1></header>`;
  h += card(t('set.profile'), `<div class="g2">${field(t('set.language'), selIn('profile.lang', p.lang, [['en', 'English'], ['fr', 'Français']]))}${field(t('set.units'), selIn('profile.units', p.units, [['metric', t('units.metric')], ['imperial', t('units.imperial')]]))}${field(t('ob.name'), `<input type="text" data-bind="profile.name" value="${esc(p.name)}">`)}${field(t('sex.m') + ' / ' + t('sex.f'), selIn('profile.sex', p.sex || '', [['', '–'], ['m', t('sex.m')], ['f', t('sex.f')]]))}${field(t('ob.dob'), `<input type="date" data-bind="profile.dob" value="${p.dob || ''}">`)}${field(`${t('ob.height')} (${cmU()})`, numIn('profile.cm', r1(cmShow(p.cm)), { conv: 'cm' }))}</div>${chk('profile.calm', p.calm, t('set.calm'))}<p class="muted xs">${t('set.calmHint')}</p>`);
  h += card(t('set.sync'), `<p class="muted">${t('set.syncLead')}</p><table class="tbl srcmap"><tbody><tr><th>${t('set.syncYes')}</th><td>${t('set.syncYesList')}</td></tr><tr><th>${t('set.syncNo')}</th><td>${t('set.syncNoList')}</td></tr></tbody></table>${chk('meta.syncConsent', S.meta.syncConsent, t('set.syncConsent'))}<p id="syncStatus" class="chip">${t('set.syncOff')}</p><div class="row wrap"><button class="btn pri" data-act="signin"${S.meta.syncConsent ? '' : ' disabled'}>${t('set.signIn')}</button><button class="btn ghost" data-act="signup"${S.meta.syncConsent ? '' : ' disabled'}>${t('set.signUp')}</button><button class="btn ghost" data-act="signout" hidden>${t('set.signOut')}</button></div><p class="muted xs">${t('set.syncDelete')}</p>`);
  { const k28 = Object.entries(M.L).filter(([d, v]) => d > C.addDays(C.today(), -28) && v.kcal && v._s?.kcal !== 'manual').map(([d]) => d).sort();
    const fi28 = Object.entries(M.L).filter(([d, v]) => d > C.addDays(C.today(), -28) && v.fi != null && v._s?.fi !== 'manual').map(([d]) => d).sort();
    h += card(t('set.mfp'), `<p class="muted">${t('set.mfpLead')}</p><ol class="guide">${t('set.mfpSteps').map(s => `<li>${esc(s)}</li>`).join('')}</ol><p class="chip ${k28.length >= 20 ? 'ok' : ''}">${k28.length ? t('set.mfpStatus', { n: k28.length, d: df(k28[k28.length - 1]) }) : t('set.mfpNone')}</p>${k28.length ? `<p class="chip ${fi28.length ? 'ok' : ''}">${fi28.length ? t('set.mfpFibre', { n: fi28.length, d: df(fi28[fi28.length - 1]) }) : t('set.mfpFibreNo')}</p>` : ''}`, 'mfp'); }
  h += card(t('set.health'), `<p class="muted">${t('set.healthLead')}</p>${S.health.last ? `<p class="xs muted">${t('set.hLast', { d: df(S.health.last) })}</p>` : ''}
    <h3>${t('set.hQuick')}</h3><p class="muted">${t('set.hQuickLead')}</p>${how(t('set.guide'), `<ol class="guide">${t('set.guideSteps').map(s => `<li>${esc(s).replace(/\n/g, '<br>')}</li>`).join('')}</ol><p class="muted xs">${t('set.guideNote')}</p>${M.src === 'renpho' ? `<p class="muted xs">${t('set.guideRenpho')}</p>` : ''}`)}<div class="row wrap"><button class="btn ghost" data-act="paste">${t('set.hPaste')}</button><button class="btn ghost" data-act="pastebox">${t('set.hPasteBox')}</button></div>
    <h3>${t('set.hFull')}</h3><p class="muted">${t('set.hFullLead')}</p><label class="btn pri file">${t('set.hChoose')}<input type="file" id="hkfile" accept=".zip,.xml,.txt,application/zip,text/xml,text/plain" hidden></label><p id="hkprog" class="muted"></p>`);
  h += renphoCard(M);
  h += card(t('set.data'), `<div class="row wrap"><button class="btn ghost" data-act="export">${t('set.export')}</button><label class="btn ghost file">${t('set.import')}<input type="file" id="bkfile" accept=".json,application/json" hidden></label>${S.demo ? `<button class="btn ghost" data-act="demooff">${t('demo.clear')}</button>` : ''}<button class="btn danger" data-act="wipe">${t('set.wipe')}</button></div>`);
  h += card(t('set.safety'), `${chk('safety.under18', S.safety.under18, t('ob.s_under18'))}${chk('safety.preg', S.safety.preg, t('ob.s_preg'))}${chk('safety.ed', S.safety.ed, t('ob.s_ed'))}${chk('safety.med', S.safety.med, t('ob.s_med'))}<h3>${t('set.helpTitle')}</h3><p>${HELPLINES.de.name}: <a href="tel:+49221892031">${HELPLINES.de.phone}</a> (${HELPLINES.de.hours}) · <a href="${HELPLINES.de.url}" target="_blank" rel="noopener">${HELPLINES.de.url.replace('https://', '')}</a></p><p>${HELPLINES.fr.name}: <a href="${HELPLINES.fr.url}" target="_blank" rel="noopener">${HELPLINES.fr.url.replace('https://www.', '')}</a></p>`);
  h += card(t('set.sources'), `<ul class="src">${Object.values(SOURCES).map(s => `<li><b>${s.url ? `<a href="${s.url}" target="_blank" rel="noopener">${esc(s.name)}</a>` : esc(s.name)}</b>${s.pop ? `<span>${esc(s.pop[getLang()] || s.pop.en)}</span>` : ''}${s.conf ? confChip(s.conf) : ''}</li>`).join('')}</ul><p class="muted xs">${t('set.dataVer', { v: DATA_VERSION })}</p>`);
  h += card(t('set.about'), `<p class="muted">${t('set.disclaimer')}</p><p class="muted xs">Forge ${VERSION}</p><button class="lnk" data-act="whatsnew">${t('new.title')}</button>`);
  return h;
}

/* ---------- onboarding ---------- */
function screenOnboarding() {
  const p = S.profile, n = ob.step, total = 5, a = S.activity;
  const steps = [
    () => `<div class="brand"><div class="logo">F</div><h1>${t('app')}</h1><p>${t('tag')}</p></div>${field(t('set.language'), selIn('profile.lang', p.lang, [['en', 'English'], ['fr', 'Français']]))}${field(t('set.units'), selIn('profile.units', p.units, [['metric', t('units.metric')], ['imperial', t('units.imperial')]]))}<button class="btn pri big" data-act="obnext">${t('ob.start')}</button><button class="btn ghost big" data-act="demo">${t('demo.try')}</button><p class="muted xs center">${t('demo.tryNote')}</p><label class="lnk file">${t('ob.restore')}<input type="file" id="bkfile" accept=".json,application/json" hidden></label>`,
    () => `<h2>${t('ob.you')}</h2>${field(t('ob.name') + ` <i>(${t('common.optional')})</i>`, `<input type="text" data-bind="profile.name" value="${esc(p.name)}">`)}${field(t('sex.m') + ' / ' + t('sex.f'), `<div class="seg">${['m', 'f'].map(s => `<button data-act="sex" data-s="${s}" class="${p.sex === s ? 'on' : ''}">${t('sex.' + s)}</button>`).join('')}</div>`, t('sex.why'))}${field(t('ob.dob'), `<input type="date" data-bind="profile.dob" value="${p.dob || ''}">`)}<div class="g2">${field(`${t('ob.height')} (${cmU()})`, numIn('profile.cm', r1(cmShow(p.cm)), { conv: 'cm' }))}${field(`${t('ob.weight')} (${kgU()})`, numIn('logtoday.w', r1(kgShow(S.logs[C.today()]?.w)), { conv: 'kg' }))}</div>`,
    () => `<h2>${t('ob.safety')}</h2><p class="muted">${t('ob.safetyLead')}</p>${chk('safety.under18', S.safety.under18, t('ob.s_under18'))}${chk('safety.preg', S.safety.preg, t('ob.s_preg'))}${chk('safety.ed', S.safety.ed, t('ob.s_ed'))}${chk('safety.med', S.safety.med, t('ob.s_med'))}`,
    () => `<h2>${t('ob.week')}</h2><p class="muted">${t('ob.weekLead')}</p>${field(t('ob.steps'), numIn('activity.stepsAvg', a.stepsAvg, { step: 100 }), t('ob.stepsHint'))}<div class="g2">${field(t('ob.occupation'), selIn('activity.occupation', a.occupation, ['desk', 'mixed', 'standing', 'manual'].map(k => [k, t('ob.occ.' + k)])))}${field(t('ob.sleep'), numIn('activity.sleepH', a.sleepH, { step: 0.5 }))}</div>${field(t('ob.years'), numIn('activity.years', a.years, { step: 0.5 }))}<h3>${t('ob.workouts')}</h3>${workoutsEditor()}`,
    () => `<h2>${t('ob.bfTitle')}</h2><p class="muted">${t('ob.bfLead')}</p>${S.safety.ed ? '' : field(t('ob.bfNow') + ' (%)', numIn('profile.bfSelf', p.bfSelf, { step: 0.5 }))}`
  ];
  const err = ob.err ? `<p class="err">${esc(ob.err)}</p>` : '';
  return `<div class="obw">${n ? `<p class="eyebrow">${t('ob.step', { n, m: total - 1 })}</p>` : ''}${steps[n]()}${err}${n ? `<div class="row"><button class="btn ghost" data-act="obback">${t('common.back')}</button><button class="btn pri" data-act="obnext">${n === total - 1 ? t('ob.finish') : t('common.next')}</button></div>` : ''}</div>`;
}

/* ---------- Renpho ---------- */
function rpBmr() {
  const st = renphoStats(S.renpho.rows); const b = st?.latest?.bmr;
  return b ? `<dd class="sub">${t('fuel.rpBmr', { v: nf(b), d: df(st.last, { day: 'numeric', month: 'short' }) })}</dd>` : '';
}
function heightNote() {
  const h = S.renpho.height, cm = S.profile.cm;
  return h && cm && Math.abs(h - cm) >= 1.5 ? `<p class="flagline">${t('set.rpHeight', { r: nf(h), f: nf(cm) })}</p>` : '';
}
function renphoCard(M) {
  const R = S.renpho, keys = Object.keys(R.rows || {}).sort();
  const status = keys.length ? `<p class="chip ${R.imported && C.dayNum(C.today()) - C.dayNum(R.imported) <= 7 ? 'ok' : ''}">${t('set.rpStatus', { n: keys.length, a: df(keys[0], { day: 'numeric', month: 'short' }), b: df(keys[keys.length - 1]), d: df(R.imported) })}</p>` : `<p class="chip">${t('set.rpNone')}</p>`;
  const rule = `<table class="tbl srcmap"><tbody><tr><th>${t('set.rpFromR')}</th><td>${t('set.rpFromRList')}</td></tr><tr><th>${t('set.rpFromH')}</th><td>${t('set.rpFromHList')}</td></tr><tr><th>${t('set.rpFromM')}</th><td>${t('set.rpFromMList')}</td></tr></tbody></table>`;
  return card(t('set.rp'), `<p class="muted">${t('set.rpLead')}</p>${how(t('set.rpHow'), `<ol class="guide">${t('set.rpSteps').map(x => `<li>${esc(x)}</li>`).join('')}</ol>`)}
    <label class="btn pri file">${t('set.rpChoose')}<input type="file" id="rpfile" accept=".csv,text/csv,text/comma-separated-values" hidden></label>${status}${heightNote()}
    ${field(t('set.rpSource'), selIn('body.source', S.body.source || 'auto', [['auto', t('set.rpSrc.auto')], ['renpho', t('set.rpSrc.renpho')], ['health', t('set.rpSrc.health')]]), t('set.rpNow', { s: t('set.rpSrc.' + M.src) }))}
    ${M.src === 'renpho' ? rule : ''}${keys.length ? `<button class="lnk danger" data-act="rpclear">${t('set.rpClear')}</button>` : ''}`);
}
async function importRenpho(file) {
  try {
    const parsed = parseRenphoCsv(await file.text());
    S.renpho.rows = mergeRenpho(S.renpho, parsed);
    Object.assign(S.renpho, { imported: C.today(), file: file.name, height: parsed.heightCm ? Math.round(parsed.heightCm * 10) / 10 : S.renpho.height });
    save(); render();
    toast(t('set.rpDone', { n: parsed.days, r: parsed.readings }) + (parsed.dupes ? ' ' + t('set.rpDupes', { d: parsed.dupes }) : ''));
  } catch (e) { toast(t('set.rpErr.' + (e.code || 'other'))); }
}
function smartScaleCard() {
  const st = renphoStats(S.renpho.rows); if (!st) return '';
  const L = st.latest, P = st.prev, kg = v => `${nf(kgShow(v), 1)} ${kgU()}`, kg2 = v => `${nf(kgShow(v), 2)} ${kgU()}`, pct = v => `${nf(v, 1)} %`;
  const cal = dxaCalibration(S.renpho.rows, S.scans);
  /* with a DEXA anchor the scale's own body fat, fat mass and fat-free mass are shown raw; the calculations use the calibrated estimate */
  const rows = [['w', 'today.weight', kg2], ['bf', cal ? 'phys.rp.bfRaw' : 'phys.rp.bfTotal', pct], ['fm', cal ? 'phys.rp.fmRaw' : 'phys.rp.fm', kg], ['ffm', cal ? 'phys.rp.ffmRaw' : 'phys.rp.ffm', kg], ['sm', 'phys.rp.sm', kg], ['mus', 'phys.rp.mus', kg], ['waterPct', 'phys.rp.water', pct], ['bone', 'phys.rp.bone', kg], ['protPct', 'phys.rp.prot', pct], ['bmr', 'phys.rp.bmr', v => nf(v) + ' kcal'], ['mage', 'phys.rp.mage', v => nf(v)]]
    .filter(([k]) => L[k] != null);
  const dec = { w: 2, vis: 0, bmr: 0, mage: 0 };
  const delta = (k, f) => { if (!P || P[k] == null) return '–'; const step = 10 ** -(dec[k] ?? 1), d = Math.round((L[k] - P[k]) / step) * step; if (Math.abs(d) < step / 2) return '0'; return (d > 0 ? '+' : '−') + f(Math.abs(d)); };
  // headline: subcutaneous fat (the visible part) with its change and its fixed share of total body fat
  let head = '';
  if (L.subq != null) {
    const ks = Object.keys(S.renpho.rows).filter(d => C.dayNum(d) >= C.dayNum(st.last) - 90 && S.renpho.rows[d].subq != null && S.renpho.rows[d].bf > 0);
    const rs = ks.map(d => S.renpho.rows[d].subq / S.renpho.rows[d].bf), share = rs.length >= 8 && Math.max(...rs) - Math.min(...rs) < 0.03 ? C.mean(rs) : null;
    head = `<p class="eyebrow">${t('phys.rp.subqHead')}</p><div class="kpi">${nf(L.subq, 1)}<small> %</small></div>${P?.subq != null ? `<p class="muted">${delta('subq', pct) === '0' ? t('phys.rp.same') : delta('subq', pct)} ${t('phys.rp.change', { d: df(st.ref, { day: 'numeric', month: 'short' }) })}</p>` : ''}<p class="muted xs">${t('phys.rp.subqLead')}${share ? ' ' + t('phys.rp.subqShare', { k: nf(share * 100) }) : ''}</p>`;
  }
  const resc = cal?.rescan ? `<p class="tip warn">${cal.rescan.k === 'kg' ? t('phys.rp.rescanKg', { w: kg(Math.abs(cal.rescan.dW)), sd: nf(cal.sd, 1) }) : t('phys.rp.rescanDays', { n: Math.round(cal.rescan.days / 30.44) })}</p>` : '', tc = model().comp?.tape;
  const tapeLine = tc ? `<p class="${tc.flag ? 'tip warn' : 'muted xs'}">${t(tc.flag ? 'phys.rp.tapeOff' : 'phys.rp.tapeOk', { a: signed(tc.dScale, 1), b: signed(tc.dTape, 1) })}</p>` : '';
  const calLine = cal ? `<p class="tip">${calText(cal)}</p>${resc}${tapeLine}${cal.drift ? `<p class="muted xs">${driftText(cal.drift)}</p>` : ''}` : `<p class="muted xs">${t('phys.rp.calOff')}</p>`;
  let note = '';
  if (st.rWeightFat != null && st.rWeightFat > 0.9) note = `<p class="tip">${t('phys.rp.lockstep', { r: nf(st.rWeightFat, 2), f: nf(st.fatPerKg, 2), l: nf(st.lostSplit, 2) })}</p>`;
  return card(t('phys.rp.title'), `<p class="muted xs">${t('phys.rp.lead', { d: df(st.last), t: esc((L.t || '').slice(0, 5)) })}</p>${head}<table class="tbl"><thead><tr><th></th><th>${t('phys.rp.latest')}</th><th>${P ? t('phys.rp.change', { d: df(st.ref, { day: 'numeric', month: 'short' }) }) : ''}</th></tr></thead><tbody>${rows.map(([k, lbl, f]) => `<tr><td>${t(lbl)}</td><td>${f(L[k])}</td><td>${delta(k, f)}</td></tr>`).join('')}</tbody></table>${calLine}${note}${heightNote()}<p class="muted xs">${t('phys.rp.caveat')}</p>`);
}

/* How the scale is anchored on the DEXA, in words. */
function calText(cal) {
  const kg = v => `${nf(kgShow(v), 1)} ${kgU()}`;
  const base = cal.mode === 'fm'
    ? t('phys.rp.calFm', { d: df(cal.dxaDate), r: nf(cal.renphoBf, 1), x: nf(cal.dxaBf, 1), rf: kg(cal.renphoFm), xf: kg(cal.dxaFm), b: (cal.bias > 0 ? '−' : '+') + kg(Math.abs(cal.bias)) })
    : t('phys.rp.calOn', { d: df(cal.dxaDate), r: nf(cal.renphoBf, 1), x: nf(cal.dxaBf, 1), o: (cal.offset > 0 ? '+' : '−') + nf(Math.abs(cal.offset), 1) });
  const mass = Math.abs(cal.massOff) >= 0.3 ? ' ' + t(cal.massOff < 0 ? 'phys.rp.massLow' : 'phys.rp.massHigh', { m: kg(Math.abs(cal.massOff)) }) : '';
  const learned = cal.anchors.length > 1 && cal.mode === 'fm' ? ' ' + t('phys.rp.learned', { n: cal.anchors.length, s: signed(cal.slope, 2) }) : '';
  return `${base}${mass}${learned} ${t('phys.rp.calBand', { sd: nf(cal.sd, 1) })}`;
}
const driftText = D => t(D.within ? 'phys.rp.driftIn' : 'phys.rp.driftOut', { d: df(D.date), p: df(D.prev), e: nf(D.est, 1), x: nf(D.dxa, 1), dd: signed(D.d, 1), f: D.dFm != null ? signed(kgShow(D.dFm), 1) + ' ' + kgU() : '–', sd: nf(D.bar, 1) });

/* Body fat over time: daily readings (Renpho first, then typed, then Apple Health), smoothed trend, scans, weekly means. */
function bfHistoryCard(M) {
  const cal = M.src === 'renpho' ? dxaCalibration(S.renpho.rows, S.scans) : null;
  /* scale readings become the DEXA-anchored estimate (backcast before the first scan); the raw readings stay stored */
  const corr = cal ? new Map(compSeries(S.renpho.rows, cal.anchors).map(e => [e.date, e])) : null;
  const H = bfHistory(M.L, corr ? { corr } : {});
  if (!H) return '';
  const dm = { day: 'numeric', month: 'short' }, L = H.last;
  if (H.pts.length < 2) return card(t('phys.bfh.title'), `<p class="muted">${t('phys.bfh.one', { v: nf(L.bf, 1), d: df(L.d) })}</p>`);
  const pt = v => `${signed(v, 1)} ${t('phys.bfh.pts')}`, kgs = v => `${signed(kgShow(v), 1)} ${kgU()}`;
  const tile = (k, c) => c ? `<div><span>${t('phys.bfh.' + k)}</span><b>${pt(c.bf)}</b>${c.fm != null ? `<small>${t('phys.bfh.fm')} ${kgs(c.fm)} · ${t('phys.bfh.lean')} ${kgs(c.lean)}</small>` : ''}</div>` : '';
  const tiles = tile('c30', H.ch30) + tile('c90', H.ch90) + tile('c365', H.ch365);
  const from = bfRange ? L.x - bfRange : -Infinity, shown = H.pts.filter(p => p.x >= from);
  const scans = S.scans.filter(s => s.bf > 0 && s.date && C.dayNum(s.date) >= from).map(s => ({ x: C.dayNum(s.date), y: +s.bf }));
  const seg = `<div class="seg sm">${[[90, 'r90'], [180, 'r180'], [365, 'r365'], [0, 'rAll']].map(([v, k]) => `<button class="${bfRange === v ? 'on' : ''}" data-act="bfrange" data-v="${v}">${t('phys.bfh.' + k)}</button>`).join('')}</div>`;
  let chart = '', legend = '';
  if (shown.length > 1) {
    const xFmt = x => df(new Date(x * 864e5).toISOString().slice(0, 10), dm), label = t('phys.bfh.alt', { a: nf(shown[0].trend, 1), b: nf(L.trend, 1), n: shown.length });
    if (corr) {
      /* three series kept apart: raw scale readings (grey dots), the corrected trend (solid; dashed before the first
         DEXA) with its band, and the DEXA scans (large dots) */
      const rawPts = shown.filter(p => p.src === 'renpho').map(p => ({ x: p.x, y: p.raw }));
      const pre = shown.filter(p => p.phase === 'pre'), post = shown.filter(p => p.phase !== 'pre');
      const T = p => ({ x: p.x, y: p.trend }), banded = shown.filter(p => p.sd != null);
      const series = [{ pts: rawPts, dots: true, cls: 'raw', r: 1.9 }];
      if (pre.length) series.push({ pts: (post.length ? [...pre, post[0]] : pre).map(T), cls: 'trend pre', dash: '5 4' });
      if (post.length) series.push({ pts: post.map(T), cls: 'trend' });
      series.push({ pts: scans, dots: true, cls: 'dxa', r: 5 });
      chart = line({ series, band: banded.length > 1 ? { lo: banded.map(p => ({ x: p.x, y: p.trend - p.sd })), hi: banded.map(p => ({ x: p.x, y: p.trend + p.sd })) } : null, yFmt: v => v.toFixed(1) + '%', label, xFmt });
      legend = `<p class="xs legend flow"><span><i class="ld"></i>${t('phys.bfh.lgRaw')}</span><span><i class="lt"></i>${t('phys.bfh.lgCal')}</span>${pre.length ? `<span><i class="lpre"></i>${t('phys.bfh.lgPre')}</span>` : ''}<span><i class="lband"></i>${t('phys.bfh.lgBand')}</span><span><i class="ldxa"></i>${t('phys.bfh.lgDxa')}</span></p>`;
    } else chart = line({ series: [{ pts: shown.map(p => ({ x: p.x, y: p.bf })), dots: true, cls: 'raw' }, { pts: shown.map(p => ({ x: p.x, y: p.trend })), cls: 'trend' }, { pts: scans, dots: true, cls: 'scan', r: 4.5 }], yFmt: v => v.toFixed(1) + '%', label, xFmt });
  }
  const c = H.ch90?.fm != null ? H.ch90 : H.ch30?.fm != null ? H.ch30 : null;
  const split = c ? `<p>${t('phys.bfh.split', { n: c.days, w: kgs(c.fm + c.lean), f: kgs(c.fm), l: kgs(c.lean) })}</p>` : '';
  const rate = H.ratePerWeek == null ? '' : Math.abs(H.ratePerWeek) < 0.05 ? t('phys.bfh.rateFlat') : t('phys.bfh.rate', { v: signed(H.ratePerWeek, 2) });
  const wks = H.weeks.slice(-8).reverse(), all = H.weeks;
  const wTbl = `<h3>${t('phys.bfh.weeks')}</h3><table class="tbl"><thead><tr><th>${t('phys.bfh.weekOf')}</th><th>${t('phys.bfh.mean')}</th><th>${t('phys.bfh.vsPrev')}</th><th>${t('phys.bfh.n')}</th></tr></thead><tbody>${wks.map(w => { const i = all.indexOf(w), p = i > 0 ? all[i - 1] : null; return `<tr><td>${df(w.start, dm)}</td><td>${nf(w.mean, 1)} %</td><td>${p ? signed(w.mean - p.mean, 1) : '–'}</td><td>${w.n}</td></tr>`; }).join('')}</tbody></table>`;
  const src = Object.entries(H.counts).filter(([, n]) => n).map(([k, n]) => t('phys.bfh.src' + { renpho: 'R', manual: 'M', health: 'H' }[k], { n })).join(', ');
  return card(t('phys.bfh.title'), `<p class="eyebrow">${t('phys.bfh.now')}</p><div class="kpi">${nf(L.trend, 1)}<small> %</small></div><p class="muted">${L.sd != null ? t('phys.bfh.lastCal', { v: nf(L.bf, 1), sd: nf(L.sd, 1), r: nf(L.raw, 1), d: df(L.d) }) : t('phys.bfh.last', { v: nf(L.bf, 1), d: df(L.d) })}</p>${tiles ? `<div class="bfh-ch">${tiles}</div>` : ''}${seg}${chart}${legend}<p class="muted xs">${t(corr ? 'phys.bfh.noteCal' : 'phys.bfh.note')}</p>${rate || split ? `<p>${rate} ${t('phys.bfh.lowest', { v: nf(H.lowest.trend, 1), d: df(H.lowest.d) })}</p>` : ''}${split}${wTbl}<p class="muted xs">${t('phys.bfh.src', { n: H.pts.length, s: src })}${cal ? ' ' + t('phys.bfh.calA', { d: df(cal.dxaDate) }) : ''}</p>`);
}

/* ---------- sheets ---------- */
function sheet(html, mount) {
  const d = $('#sheet'); d.innerHTML = `<form method="dialog" class="sh">${html}</form>`; d.showModal();
  d.querySelectorAll('[data-close]').forEach(b => b.onclick = e => { e.preventDefault(); d.close(); });
  if (mount) mount(d); a11y(d); return d;
}
/* Decimal fields are text fields with the decimal keypad, so a comma (French and most European keypads) works as well as a point. */
const fv = (f, k) => { const e = f.elements[k], v = e?.value; return v === '' || v == null ? null : e.inputMode === 'decimal' ? dec(v) : v; };
/* One day of the log. Only fields whose text changed are written: saving a weight must not mark the imported calories and fibre of that
   day as typed (they would then win over every later import), and opening an empty day must not clear another one. */
const LOG_FIELDS = ['w', 'kcal', 'p', 'c', 'f', 'steps', ...Object.keys(DIET)], WHOLE = new Set(['kcal', 'steps', 'na', 'k', 'ca']); // "2,300" is two thousand three hundred in these
function logSheet(date, nutOpen) {
  const L = model().L, rp = d => L[d]?._s?.w === 'renpho', shown = (d, k) => k === 'w' ? r1(kgShow(rp(d) ? L[d].w : S.logs[d]?.w)) : S.logs[d]?.[k] ?? '';
  const inp = (k, whole) => `<input type="text" inputmode="${whole ? 'numeric' : 'decimal'}" autocomplete="off" name="${k}">`;
  sheet(`<h2>${t('fuel.addEntry')}</h2>${field(t('common.date'), `<input type="date" name="d" value="${date}" max="${C.today()}">`)}<div class="g2">${field(`${t('today.weight')} (${kgU()})`, inp('w'), `<span data-rp>${t('fuel.rpLocked')}</span>`)}${field('kcal', inp('kcal', 1))}${field(t('fuel.protein'), inp('p'))}${field(t('fuel.carbs'), inp('c'))}${field(t('fuel.fat'), inp('f'))}${field(t('fuel.steps'), inp('steps', 1))}</div><details class="how"${nutOpen ? ' open' : ''}><summary>${t('fuel.moreFields')}</summary><div><div class="g2">${Object.entries(DIET).map(([k, x]) => field(`${t('found.n.' + k)} (${x.unit})`, inp(k))).join('')}</div><p class="xs">${t('fuel.moreHint')}</p></div></details><p class="err" role="alert"></p><div class="row"><button class="btn ghost" data-close>${t('common.cancel')}</button><button class="btn pri" data-save>${t('common.save')}</button></div>`, d => {
    const f = d.querySelector('form'), E = f.elements, was = {};
    const load = (day, keep) => { for (const k of LOG_FIELDS) { const v = String(shown(day, k)), edited = keep && E[k].value !== was[k]; was[k] = v; if (!edited) E[k].value = v; } E.w.disabled = rp(day); d.querySelector('[data-rp]').parentNode.style.display = rp(day) ? '' : 'none'; };
    load(date); E.d.onchange = () => load(E.d.value || date, true);
    d.querySelector('[data-save]').onclick = e => {
      e.preventDefault(); const day = E.d.value || date, o = {};
      for (const k of LOG_FIELDS) { if (E[k].disabled || E[k].value.trim() === was[k]) continue; const x = E[k].value.trim(), v = x === '' ? '' : WHOLE.has(k) && /^\d{1,3}([.,\s]\d{3})+$/.test(x) ? num(x, true) : +dec(x); if (v !== '' && !(v >= 0)) { d.querySelector('.err').textContent = t('fuel.badNum'); E[k].focus(); return; } o[k] = k === 'w' && v !== '' ? kgRead(v) : v; }
      if (Object.keys(o).length) { logDay(day, o); save(); } d.close(); render(); toast(t('common.saved'));
    };
  });
}
function tapeSheet(id) {
  const x = S.tapes.find(y => y.id === id) || { date: C.today() };
  const inp = k => field(`${t('phys.' + k)} (${cmU()})`, `<input type="text" inputmode="decimal" name="${k}" value="${r1(cmShow(x[k]))}">`);
  sheet(`<h2>${t('phys.tapeAdd')}</h2>${field(t('common.date'), `<input type="date" name="date" value="${x.date}">`)}<div class="g2">${['neck', 'waist', 'hip', 'chest', 'arm', 'thigh', 'calf'].map(inp).join('')}</div><div class="row">${id ? `<button class="btn danger" data-del>${t('common.del')}</button>` : ''}<button class="btn ghost" data-close>${t('common.cancel')}</button><button class="btn pri" data-save>${t('common.save')}</button></div>`, d => {
    const f = d.querySelector('form');
    d.querySelector('[data-save]').onclick = e => { e.preventDefault(); const o = { id: x.id || uid(), date: fv(f, 'date') || C.today() }; for (const k of ['neck', 'waist', 'hip', 'chest', 'arm', 'thigh', 'calf']) { const v = fv(f, k); if (v != null) o[k] = cmRead(v); } upsert('tapes', o); d.close(); render(); toast(t('common.saved')); };
    d.querySelector('[data-del]')?.addEventListener('click', e => { e.preventDefault(); if (confirm(t('common.confirmDel'))) { remove('tapes', id); d.close(); render(); } });
  });
}
function scanSheet(id) {
  const x = S.scans.find(y => y.id === id) || { date: C.today(), method: 'dxa' };
  const kgF = (k, lbl) => field(`${lbl} (${kgU()})`, `<input type="text" inputmode="decimal" name="${k}" value="${r2(kgShow(x[k]))}">`);
  sheet(`<h2>${t('phys.scanAdd')}</h2><div class="g2">${field(t('common.date'), `<input type="date" name="date" value="${x.date}">`)}${field(t('phys.scanMethod'), `<select name="method">${['dxa', 'bodpod', 'bia_pro', 'bia'].map(m => `<option value="${m}"${m === x.method ? ' selected' : ''}>${t('phys.m.' + m)}</option>`).join('')}</select>`)}${field(t('phys.fatPct'), `<input type="text" inputmode="decimal" name="bf" value="${x.bf ?? ''}">`)}${kgF('weight', t('today.weight'))}${kgF('fm', t('phys.fatKg'))}${kgF('lean', t('phys.lean').replace(' (kg)', ''))}${kgF('bmc', t('phys.bmc').replace(' (kg)', ''))}${kgF('alm', t('phys.alm').replace(' (kg)', ''))}${field(t('phys.vat'), `<input type="text" inputmode="decimal" name="vat" value="${x.vat ?? ''}">`)}</div><p class="muted xs">${t('phys.scanHint')}</p><div class="row">${id ? `<button class="btn danger" data-del>${t('common.del')}</button>` : ''}<button class="btn ghost" data-close>${t('common.cancel')}</button><button class="btn pri" data-save>${t('common.save')}</button></div>`, d => {
    const f = d.querySelector('form');
    d.querySelector('[data-save]').onclick = e => { e.preventDefault(); const o = { ...x, id: x.id || uid(), date: fv(f, 'date'), method: fv(f, 'method'), bf: fv(f, 'bf') == null ? null : +fv(f, 'bf'), vat: fv(f, 'vat') == null ? null : +fv(f, 'vat') }; for (const k of ['weight', 'fm', 'lean', 'bmc', 'alm']) o[k] = fv(f, k) == null ? null : kgRead(fv(f, k));
      const ck = o.method === 'dxa' ? scanCheck(o) : null;
      if (ck && !ck.ok && !confirm(t('phys.scanGap', { a: nf(ck.bf, 1), b: nf(o.bf, 1), m: `${nf(kgShow(ck.mass), 1)} ${kgU()}` }))) return;
      upsert('scans', o); d.close(); render();
      /* a new DEXA re-anchors the scale: say how far the previous estimate had drifted */
      const cal = o.method === 'dxa' ? dxaCalibration(S.renpho?.rows || {}, S.scans) : null, D = cal?.drifts.find(x => x.date === o.date);
      toast(D ? t('phys.rp.reanchored', { e: nf(D.est, 1), x: nf(D.dxa, 1), dd: signed(D.d, 1) }) : cal && cal.dxaDate === o.date ? t('phys.rp.anchored', { x: nf(o.bf, 1) }) : t('common.saved')); };
    d.querySelector('[data-del]')?.addEventListener('click', e => { e.preventDefault(); if (confirm(t('common.confirmDel'))) { remove('scans', id); d.close(); render(); } });
  });
}
/* Conditions: recorded once per record (or once per battery). They set the record's confidence. */
const TIMED = new Set(['sprint60', 'sprint100', 'sprint200', 'sprint400', 'fly10', 'sprint10', 'sprint30', 'cod505']);
function condFields(id, open) {
  const ev = id ? EVENTS[id] : null, timed = !id || TIMED.has(id), opt = (v, l) => `<option value="${v}">${l}</option>`;
  const sel = (name, opts) => `<select name="${name}">${opt('', '—')}${opts}</select>`;
  let h = `<div class="g3">${field(t('arena.att'), sel('att', [1, 2, 3].map(n => opt(n, n === 3 ? '3+' : n)).join('')))}${field(t('arena.rested'), sel('rested', opt('1', t('common.yes')) + opt('0', t('common.no'))))}${field(t('arena.fasted'), sel('fasted', opt('1', t('common.yes')) + opt('0', t('common.no'))))}</div>`;
  if (timed) h += `<div class="g2">${field(t('arena.surface'), sel('surface', ['track', 'indoor', 'turf', 'grass', 'road'].map(x => opt(x, t('arena.sf.' + x))).join('')))}${!id || ['fly10', 'sprint10', 'sprint30', 'cod505'].includes(id) ? field(t('arena.timing'), `<select name="timing"><option value="">${t('arena.choose')}</option>${['electronic', 'app', 'hand'].map(x => opt(x, t('arena.t.' + x))).join('')}</select>`) : ''}</div>`;
  /* the timing field lives here for these events and must be filled in: do not hide it */
  return `<details class="how cond"${open || ['fly10', 'sprint10', 'sprint30', 'cod505'].includes(id) ? ' open' : ''}><summary>${t('arena.condT')}</summary><div><p class="xs muted">${t('arena.condLead')}</p>${h}</div></details>`;
}
const readCond = f => { const o = {}, a = fv(f, 'att'), r = fv(f, 'rested'), fa = fv(f, 'fasted'), su = fv(f, 'surface'); if (a) o.att = +a; if (r) o.rested = r === '1'; if (fa) o.fasted = fa === '1'; if (su) o.surface = su; return o; };
const decN = v => v == null || v === '' ? null : +String(v).replace(',', '.');
function prBody(id) {
  const k = EVENTS[id].kind, bwF = () => field(`${t('arena.bwThen')} (${kgU()})`, `<input type="text" inputmode="decimal" name="bw" value="${r1(kgShow(model().kg))}">`);
  const sides = (unit, ph) => `<div class="g2">${field(`${t('arena.left')} (${unit})`, `<input type="text" inputmode="decimal" name="l" placeholder="${ph}" required>`)}${field(`${t('arena.right')} (${unit})`, `<input type="text" inputmode="decimal" name="r" placeholder="${ph}" required>`)}</div>`;
  const howP = `<p class="xs muted">${t('arena.how.' + id)}</p>`;
  if (k === 'lift' || id === 'trapbar') return `<div class="g3">${field(`${t('arena.weightKg')} (${kgU()})`, `<input type="text" inputmode="decimal" name="weight" required>`)}${field(t('arena.reps'), `<input type="number" name="reps" value="1" min="1" max="20">`)}${field(t('arena.rir'), `<input type="number" name="rir" value="0" min="0" max="5">`)}</div>${bwF()}${id === 'trapbar' ? howP : ''}`;
  if (k === 'sprint') return `${field(t('arena.time'), `<input type="text" inputmode="decimal" name="time" placeholder="12.34" required>`)}<div class="g2">${field(t('arena.timing'), `<select name="timing"><option value="">${t('arena.choose')}</option>${['electronic', 'hand', 'gps'].map(x => `<option value="${x}">${t('arena.t.' + x)}</option>`).join('')}</select>`)}${field(t('arena.wind'), `<input type="text" inputmode="decimal" name="wind">`)}</div>`;
  if (id === 'fly10') return `<div class="g2">${field(t('arena.time'), `<input type="text" inputmode="decimal" name="time" placeholder="1.05" required>`)}${field(t('arena.wind'), `<input type="text" inputmode="decimal" name="wind">`)}</div>${howP}`;
  if (id === 'sprint10' || id === 'sprint30') return `<div class="g2">${field(t('arena.time'), `<input type="text" inputmode="decimal" name="time" placeholder="${id === 'sprint10' ? '1.85' : '4.30'}" required>`)}${field(t('arena.wind'), `<input type="text" inputmode="decimal" name="wind">`)}</div>${howP}`;
  if (id === 'cod505') return `${sides('s', '2.45')}${howP}`;
  if (k === 'row' || k === 'row2k') return `${field(t('arena.time'), `<input type="text" inputmode="decimal" name="time" placeholder="${id === 'row500' ? '1:32.0' : id === 'row2k' ? '7:05.0' : '17.5'}" required>`)}${id === 'row2k' ? howP : ''}`;
  if (k === 'rowtime') return field(t('arena.meters'), `<input type="number" name="meters" required>`);
  if (k === 'erg' && id === 'bike1000') return `<div class="g2">${field(t('arena.avgW'), `<input type="number" inputmode="numeric" name="watts" min="60" max="2600" placeholder="420" required>`)}${field(t('arena.dur'), `<input type="text" inputmode="decimal" name="dur" placeholder="1:40" required>`)}</div><p class="xs muted" id="wbOut">${t('arena.wbHow')}</p>`;
  if (k === 'erg') return field(t('arena.time'), `<input type="text" inputmode="decimal" name="time" placeholder="1:45.0" required>`);
  if (k === 'race') return field(t('arena.timeLong'), `<input type="text" inputmode="decimal" name="time" placeholder="${{ run5k: '22:30', run10k: '47:00', run21k: '1:45:00', run42k: '3:45:00' }[id] || '47:00'}" required>`);
  if (k === 'grip') return `${field(`${t('arena.gripKg')} (${kgU()})`, `<input type="text" inputmode="decimal" name="kg" required>`)}<p class="xs muted">${t('arena.how.grip')}</p>`;
  if (k === 'jump') return `${field(`${t('arena.cm')} (${cmU()})`, `<input type="text" inputmode="decimal" name="cm" required>`)}${field(t('arena.jumpMethod'), `<select name="method"><option value="">${t('arena.choose')}</option>${['mat', 'plate', 'app', 'reach'].map(x => `<option value="${x}">${t('arena.jm.' + x)}</option>`).join('')}</select>`)}<p class="xs muted">${t('arena.jumpHow')}</p>`;
  if (k === 'ljump') return `${field(`${t('arena.dist')} (${cmU()})`, `<input type="text" inputmode="decimal" name="cm" required>`)}<p class="xs muted">${t('arena.how.sljump')}</p>`;
  if (k === 'wbpeak') return `<div class="g2">${field(t('arena.peakW'), `<input type="number" inputmode="numeric" name="watts" min="100" max="${Math.round(2700 * (EVENTS[id].leg || 1))}" required>`)}${bwF()}</div><p class="xs muted">${t('arena.how.' + id)}</p>`;
  if (id === 'curve') return `${field(`${t('arena.peakSpd')} (${spdU()})`, `<input type="text" inputmode="decimal" name="kmh" placeholder="${imp() ? '19.5' : '31.5'}" required>`)}<p class="xs muted">${t('arena.how.curve')}</p>`;
  if (id === 'mbthrow') return `<div class="g2">${field(t('arena.distM'), `<input type="text" inputmode="decimal" name="meters" placeholder="4.80" required>`)}${field(t('arena.ball'), `<select name="ball">${[2, 3, 4, 5].map(x => `<option value="${x}"${x === (model().who.sex === 'm' ? 4 : 3) ? ' selected' : ''}>${x} kg</option>`).join('')}</select>`)}</div><p class="xs muted">${t('arena.how.mbthrow')}</p>`;
  if (k === 'reps') return `<div class="g2">${field(t('arena.repsMax'), `<input type="number" inputmode="numeric" name="reps" min="1" required>`)}${bwF()}</div><p class="xs muted">${t('arena.repsHow.' + id)}</p>`;
  if (id === 'yoyo') return `${field(t('arena.yoyoM'), `<input type="number" inputmode="numeric" name="meters" placeholder="1640" required>`)}${howP}`;
  if (id === 'imtp') return `<div class="g2">${field(t('arena.imtpN'), `<input type="number" inputmode="numeric" name="n" placeholder="3200" required>`)}${bwF()}</div>${howP}`;
  if (id === 'rsi') return `<div class="g3">${field(`${t('arena.rsiCm')} (cm)`, `<input type="text" inputmode="decimal" name="cm" placeholder="32" required>`)}${field(t('arena.rsiGct'), `<input type="number" inputmode="numeric" name="gct" placeholder="210" required>`)}${field(t('arena.rsiDrop'), `<input type="number" inputmode="numeric" name="drop" value="30">`)}</div>${howP}`;
  if (id === 'nordic') return `${sides('N', '320')}${howP}`;
  if (id === 'hop') return `${sides(cmU(), '180')}${howP}`;
  if (id === 'ankle') return `${sides(cmU(), '11.5')}${howP}`;
  if (id === 'hip') return `<p class="xs"><b>${t('arena.hipIr')}</b></p><div class="g2">${field(`${t('arena.left')} (°)`, `<input type="number" inputmode="numeric" name="irl" required>`)}${field(`${t('arena.right')} (°)`, `<input type="number" inputmode="numeric" name="irr" required>`)}</div><p class="xs"><b>${t('arena.hipEr')}</b></p><div class="g2">${field(`${t('arena.left')} (°)`, `<input type="number" inputmode="numeric" name="erl" required>`)}${field(`${t('arena.right')} (°)`, `<input type="number" inputmode="numeric" name="err" required>`)}</div>${howP}`;
  return `${field(t('arena.method'), `<select name="method"><option value="">${t('arena.choose')}</option>${['lab', 'cycle', 'watch', 'cooper', 'beep'].map(x => `<option value="${x}">${t('arena.vm.' + x)}</option>`).join('')}</select>`)}<div class="g2">${field(t('arena.value'), `<input type="text" inputmode="decimal" name="value">`)}${field(t('arena.cooperM'), `<input type="number" name="meters">`)}</div><div class="g2">${field(t('arena.beepLevel'), `<input type="number" inputmode="numeric" name="level" min="1" max="21">`)}${field(t('arena.beepShuttle'), `<input type="number" inputmode="numeric" name="shuttle" min="0" max="16">`)}</div><p class="xs muted">${t('arena.vmHow')}</p>`;
}
/* Read one event's fields from a form into a record. `p` prefixes the field names (battery rows). */
function readPr(f, id, p = '') {
  const k = EVENTS[id].kind, g = n => fv(f, p + n), pr = {};
  const kgIn = n => kgRead(g(n)), cmIn = n => cmRead(g(n));
  if (k === 'lift' || id === 'trapbar') Object.assign(pr, { weight: kgIn('weight'), reps: +g('reps') || 1, rir: +g('rir') || 0, bw: g('bw') != null ? kgIn('bw') : kgRead(r1(kgShow(model().kg))) });
  else if (k === 'sprint') Object.assign(pr, { time: parseTime(g('time')), timing: g('timing'), wind: decN(g('wind')) });
  else if (id === 'fly10' || id === 'sprint10' || id === 'sprint30') Object.assign(pr, { time: parseTime(g('time')), wind: decN(g('wind')) });
  else if (id === 'cod505') Object.assign(pr, { l: decN(g('l')), r: decN(g('r')) });
  else if (id === 'bike1000') Object.assign(pr, { machine: 'wattbike', watts: +g('watts'), dur: parseTime(g('dur')) });
  else if (k === 'row' || k === 'row2k' || k === 'erg' || k === 'race') pr.time = parseTime(g('time'));
  else if (k === 'jump') Object.assign(pr, { cm: cmIn('cm'), method: g('method') });
  else if (k === 'ljump') pr.cm = cmIn('cm');
  else if (EVENTS[id].kind === 'wbpeak') Object.assign(pr, { watts: +g('watts'), bw: kgIn('bw') });
  else if (id === 'curve') pr.kmh = spdRead(g('kmh'));
  else if (id === 'mbthrow') Object.assign(pr, { meters: decN(g('meters')), ball: +g('ball') });
  else if (id === 'yoyo') pr.meters = decN(g('meters'));
  else if (id === 'imtp') Object.assign(pr, { n: decN(g('n')), bw: g('bw') != null ? kgIn('bw') : kgRead(r1(kgShow(model().kg))) });
  else if (id === 'rsi') Object.assign(pr, { cm: decN(g('cm')), gct: decN(g('gct')), drop: decN(g('drop')) || 30 });
  else if (id === 'hop' || id === 'ankle') Object.assign(pr, { l: cmIn('l'), r: cmIn('r') });
  else if (id === 'nordic') Object.assign(pr, { l: decN(g('l')), r: decN(g('r')) });
  else if (id === 'hip') Object.assign(pr, { irl: decN(g('irl')), irr: decN(g('irr')), erl: decN(g('erl')), err: decN(g('err')) });
  else if (k === 'reps') Object.assign(pr, { reps: +g('reps'), bw: kgIn('bw') });
  else if (k === 'rowtime') pr.meters = +g('meters');
  else if (k === 'grip') pr.kg = kgIn('kg');
  else Object.assign(pr, { method: g('method'), value: decN(g('value')), meters: decN(g('meters')), level: g('level') == null ? null : +g('level'), shuttle: g('shuttle') == null ? null : +g('shuttle') });
  return pr;
}
/* How a result was measured has to be said: a stopwatch and a light gate, or a watch and a lab, are not the same test. */
const missHow = (id, pr) => (['jump', 'vo2'].includes(EVENTS[id].kind) && !pr.method) || (TIMED.has(id) && !pr.timing);
/* After saving: does the new result differ from the recent level (median of up to three earlier test days) by more than noise? */
const changeNow = (id, pr, who) => EVENTS[id].kind === 'robust' ? null : C.changeVs(id, C.baselineOf(S.prs, id, pr), pr, who);
function noiseToast(id, ch) {
  if (!ch) return t('common.saved');
  return t('arena.toast.' + ch.verdict, { d: fmtGain(id, ch.d), n: fmtNoise(id, ch.bar) });
}
const bestPrOf = id => { const xs = S.prs.filter(p => p.event === id && C.prValue(p).value > 0); if (!xs.length) return null; const lb = C.lowerBetter(id); return xs.reduce((a, b) => (lb ? C.prValue(b).value < C.prValue(a).value : C.prValue(b).value > C.prValue(a).value) ? b : a); };
function prSheet(eventId, dom) {
  const ids = eventId ? [eventId] : (EVENT_GROUPS[dom] || (dom === 'robust' ? ROBUST_IDS : Object.keys(EVENTS)));
  const ev0 = ids[0];
  sheet(`<h2>${t('arena.add')}</h2>${field(t('arena.event'), `<select name="event">${ids.map(id => `<option value="${id}">${t('arena.ev.' + id)}</option>`).join('')}</select>`)}<div id="prbody">${prBody(ev0)}</div><div id="prcond">${EVENTS[ev0].kind === 'robust' ? '' : condFields(ev0)}</div>${field(t('common.date'), `<input type="date" name="date" value="${C.today()}">`)}<div class="row"><button class="btn ghost" data-close>${t('common.cancel')}</button><button class="btn pri" data-save>${t('common.save')}</button></div>`, d => {
    const f = d.querySelector('form');
    const wire = () => {
      const out = $('#wbOut', d);
      if (out) { const upd = () => { const w = +fv(f, 'watts'), du = parseTime(fv(f, 'dur')), q = C.wattbikeEquiv(w, du); out.textContent = q ? t(q.ratio < 0.75 || q.ratio > 1.33 ? 'arena.wbFar' : 'arena.wbEq', { t: fmtTime(q.time), w: nf(Math.round(q.watts1k)), wkg: nf(q.watts1k / model().kg, 1) }) : t('arena.wbHow'); }; f.elements.watts.oninput = upd; f.elements.dur.oninput = upd; }
    };
    wire();
    f.elements.event.onchange = () => { const id = f.elements.event.value; $('#prbody', d).innerHTML = prBody(id); $('#prcond', d).innerHTML = EVENTS[id].kind === 'robust' ? '' : condFields(id); wire(); };
    d.querySelector('[data-save]').onclick = e => {
      e.preventDefault(); const id = fv(f, 'event'), pr = { id: uid(), event: id, date: fv(f, 'date') || C.today(), ...readPr(f, id), ...readCond(f) };
      const tm = fv(f, 'timing'); if (tm && !pr.timing) pr.timing = tm;
      if (missHow(id, pr)) { toast(t('arena.sayHow')); return; }
      const r = C.prValue(pr); if (!(r.value > 0)) { toast(t('arena.badEntry')); return; }
      if (!C.plausible(pr, model().who.sex)) { toast(t('arena.implausible')); return; }
      const who = model().who, before = model().ar?.best[id]?.r.tier ?? -1, now = C.evaluatePR(pr, who), ch = changeNow(id, pr, who);
      upsert('prs', pr); d.close(); render();
      if (now.rankable && now.tier > before) levelUp(id, now, before, ch); else toast(noiseToast(id, ch));
    };
  });
}
/* The quarterly battery: every test of the session in one form, conditions entered once. */
function batterySheet() {
  /* a battery of the last two weeks with tests missing is continued, not started again */
  const open = B.batteryOpen(S.prs), slots = open ? open.left : BATTERY_SLOTS;
  const inner = id => prBody(id).replace(/name="(\w+)"/g, `name="${id}_$1"`).replace(/ required/g, '').replace(/<p class="xs muted"[^>]*>.*?<\/p>/g, '');
  const body = slots.map((s, i) => s.length === 1 ? `<fieldset class="batrow"><legend>${t('arena.ev.' + s[0])}</legend>${inner(s[0])}</fieldset>`
    : `<fieldset class="batrow"><legend>${t(s[0] === 'squat' ? 'arena.batStrength' : 'arena.dom.aerobic')}</legend><div class="seg sm" role="radiogroup">${s.map((x, j) => `<label><input type="radio" name="slot${i}" value="${x}"${j === 0 ? ' checked' : ''}><span>${t('arena.ev.' + x)}</span></label>`).join('')}</div><div id="slotb${i}">${inner(s[0])}</div></fieldset>`).join('');
  sheet(`<h2>${t('arena.batTitle')}</h2><p class="muted xs">${open ? t('arena.batContinue', { d: df(open.date) }) + ' ' : ''}${t('arena.batSheetLead')}</p>${field(t('common.date'), `<input type="date" name="date" value="${C.today()}">`)}${condFields(null, true)}${body}<div class="row"><button class="btn ghost" data-close>${t('common.cancel')}</button><button class="btn pri" data-save>${t('arena.batSave')}</button></div>`, d => {
    const f = d.querySelector('form');
    slots.forEach((_, i) => d.querySelectorAll(`input[name=slot${i}]`).forEach(x => x.onchange = () => { $('#slotb' + i, d).innerHTML = inner(x.value); }));
    d.querySelector('[data-save]').onclick = e => {
      e.preventDefault();
      const date = fv(f, 'date') || C.today(), cond = readCond(f), timing = fv(f, 'timing'), bat = open ? open.id : uid(), who = model().who, out = [], bad = [], how = [];
      if (timing) cond.timing = timing;
      const ids = slots.map((s, i) => s.length === 1 ? s[0] : f.elements['slot' + i].value);
      for (const id of ids) {
        const pr = { id: uid(), event: id, date, bat, cond, ...readPr(f, id, id + '_'), ...cond };
        if (!(C.prValue(pr).value > 0)) continue; // left empty
        if (missHow(id, pr)) { how.push(t('arena.ev.' + id)); continue; }
        if (!C.plausible(pr, who.sex)) { bad.push(t('arena.ev.' + id)); continue; }
        out.push(pr);
      }
      if (how.length) { toast(t('arena.sayHowL', { list: how.join(', ') })); return; }
      if (bad.length) { toast(t('arena.batBad', { list: bad.join(', ') })); return; }
      if (!out.length) { toast(t('arena.badEntry')); return; }
      for (const pr of out) upsert('prs', pr);
      d.close(); render(); toast(t('arena.batSaved', { n: out.length }));
    };
  });
}
function historyList(id, who, best) {
  const prs = S.prs.filter(p => p.event === id).sort((a, b) => a.date < b.date ? 1 : -1);
  if (!prs.length) return `<p class="muted">${t('arena.none')}</p>`;
  return `<ul class="hist">${prs.map(p => {
    const r = EVENTS[id].kind === 'track' || EVENTS[id].kind === 'robust' ? { value: C.prValue(p).value } : C.evaluatePR(p, who), ch = changeNow(id, p, who), cf = C.prConf(p);
    const extra = EVENTS[id].kind === 'robust' ? robustTxt(id, p) : EVENTS[id].kind === 'wbpeak' ? `${nf(r.value / (+p.bw || who.kg), 1)} W/kg${r.wbEq ? ' · ' + t('arena.wb6Eq', { t: fmtTime(r.wbEq.time), w: nf(Math.round(r.wbEq.watts1k)) }) : ''}` : id === 'curve' ? `${nf(r.value / 3.6, 2)} m/s${r.eq60 ? ' · ' + t('arena.curveEq60', { t: nf(r.eq60, 2) }) : ''}` : id === 'mbthrow' ? t('arena.ballN', { kg: nf(+p.ball || 0) }) : id === 'rsi' ? t('arena.rsiAt', { h: nf(+p.drop || 30) }) : r.note ? `${p.machine === 'wattbike' ? `${t('arena.wbDid', { w: nf(p.watts), t: fmtTime(p.dur) })} · ` : ''}${t('arena.note.' + r.note, { t: fmtTime(r.value), w: fmtVal(id, r.value) })}` : r.est ? t('arena.note.est') : '';
    return `<li><span>${df(p.date)}${p.bat ? ` <span class="schip s-bat">${t('arena.batK')}</span>` : ''}</span><b>${r.value ? fmtVal(id, r.value) : '–'}</b>${r.rankable ? tierBadge(r.tier) : ''}${r.level ? `<span class="lvl">FFA ${r.level}</span>` : ''}${best && p.id === best.id ? `<span class="chip ok">${t('arena.best')}</span>` : ''}${confBadge(cf)}${ch ? verdictChip(id, ch) : ''}${extra ? `<small>${extra}</small>` : ''}<button class="lnk danger x" data-delpr="${p.id}" aria-label="${t('common.del')}">×</button></li>`;
  }).join('')}</ul>`;
}
const robustTxt = (id, p) => { const s = C.robustSides(p, ROBUST); if (!s) return ''; return id === 'hip' ? t('arena.hipSides', { il: nf(s.ir[0]), ir: nf(s.ir[1]), el: nf(s.er[0]), er: nf(s.er[1]) }) : t('arena.sides', { l: sideVal(id, s.l), r: sideVal(id, s.r) }) + (id === 'hop' ? ' · ' + t('arena.lsi', { v: nf(s.lsi) }) : ' · ' + t('arena.gapPct', { g: sideVal(id, s.gap), p: nf(s.pct) })); };
const noiseBox = (id, who) => {
  const best = bestPrOf(id); if (!best) return '';
  const v = C.prValue(best).value, te = C.noiseOf(best, v), swc = C.swcOf(id, who);
  return `<p class="xs noise">${t('arena.noiseBox', { te: fmtNoise(id, te), bar: fmtNoise(id, Math.max(swc || 0, C.Z_ONE * Math.SQRT2 * te)) })}${swc ? ' ' + t('arena.swcBox', { s: fmtNoise(id, swc) }) : ''}</p>`;
};
const srcLine = (src, ev) => `<p class="xs muted">${t('common.source')}: ${src.url ? `<a href="${src.url}" target="_blank" rel="noopener">${esc(src.name)}</a>` : esc(src.name)}${ev?.kind === 'sprint' ? `, <a href="${SOURCES.wma.url}" target="_blank" rel="noopener">${esc(SOURCES.wma.name)}</a>` : ''}. ${esc(src.pop?.[getLang()] || '')} ${confChip(src.conf)}</p>`;
function trackSheet(id) {
  const M = model(), who = M.who, ev = EVENTS[id], src = SOURCES[ev.src], robust = ev.kind === 'robust';
  const tipsKey = t('arena.tips.' + id), tips = Array.isArray(tipsKey) ? tipsKey : [];
  sheet(`<h2>${t('arena.ev.' + id)}</h2><p><span class="chip">${t('arena.tracked')}</span></p><p class="muted">${t(robust ? 'arena.robWhy' : 'arena.trackWhy')}</p>
    <h3>${t('arena.protocol')}</h3><p>${t('arena.how.' + id)}</p>${robust ? '' : noiseBox(id, who)}
    <h3>${t('arena.history')}</h3>${historyList(id, who, robust ? null : C.trackBest(S.prs, id)?.pr)}
    ${tips.length ? `<h3>${t('arena.improveTrack')}</h3><ul>${tips.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
    ${srcLine(src)}
    <div class="row"><button class="btn ghost" data-close>${t('common.close')}</button><button class="btn pri" data-addpr>${t('arena.add')}</button></div>`, d => {
    d.querySelectorAll('[data-delpr]').forEach(x => x.onclick = e => { e.preventDefault(); if (confirm(t('common.confirmDel'))) { remove('prs', x.dataset.delpr); d.close(); render(); } });
    d.querySelector('[data-addpr]').onclick = e => { e.preventDefault(); d.close(); prSheet(id); };
  });
}
function eventSheet(id) {
  if (EVENTS[id].kind === 'track' || EVENTS[id].kind === 'robust') return trackSheet(id);
  const M = model(), who = M.who, an = C.anchorsFor(id, { sex: who.sex, bw: who.kg, age: C.ageOn(who, C.today()) }), ev = EVENTS[id], src = SOURCES[ev.src];
  const rows = TIERS.map((_, i) => { const v = i === 0 ? null : an.dec(C.valueAtP(TIER_P[i - 1], an.A)); return `<tr><td>${tierBadge(i)}</td><td>${v == null ? '–' : (id === 'bike1000' ? `≥ ${fmtVal(id, v)}<br><small class="muted">${t('arena.wbFor', { t: fmtTime(v) })}</small>` : (an.lowerBetter ? '≤ ' : '≥ ') + fmtVal(id, v))}</td><td class="muted">${t(['sprint', 'curve', 'fly'].includes(ev.kind) ? 'tier.ffa' : 'tier.band')[i]}</td></tr>`; }).reverse().join('');
  const tipKey = { wbpeak: 'wb6', curve: 'curve', fly: 'sprint', lift: 'lift', sprint: 'sprint', vo2: 'vo2', race: 'vo2', jump: 'jump', ljump: 'ljump', reps: 'reps', erg: 'erg', grip: 'grip', row2k: 'row' }[ev.kind] || 'row', tipK = id === 'bike1000' ? 'wattbike' : id === 'ab6' ? 'ab6' : tipKey;
  const b = M.ar.best[id], famTxt = t('arena.famOf.' + ev.fam), popTxt = t('arena.pop.' + ev.pop);
  sheet(`<h2>${t('arena.ev.' + id)}</h2><p class="xs"><span class="chip">${t('arena.vs')} ${popTxt}</span><span class="chip">${t('arena.famK', { f: famTxt })}</span>${b ? statusChip(b.status) : ''}</p><h3>${t('arena.standards')}</h3><p class="muted xs">${ev.kind === 'lift' || ev.kind === 'reps' ? `${t('arena.bwThen')}: ${nf(kgShow(who.kg), 1)} ${kgU()}, ` : ''}${t('sex.' + who.sex)}${['vo2', 'sprint', 'curve', 'fly', 'jump', 'ljump', 'race', 'grip'].includes(ev.kind) ? `, ${t('arena.ageN', { a: who.age })}` : ''}${ev.kind === 'sprint' && an.factor < 0.9995 ? `. ${t('arena.ffaStd', { k: nf(an.factor, 4) })}` : ''}</p>${id === 'bike1000' ? `<p class="xs muted">${t('arena.wbStd')}</p>` : ''}${ev.low ? `<p class="xs muted">${t('arena.lowStd')}</p>` : ''}${ev.kind === 'ljump' ? `<p class="xs muted">${t('arena.how.sljump')}</p>` : ''}${ev.kind === 'curve' ? `<p class="xs muted">${t('arena.curveStd', { r: nf(C.CURVE.ratio * 100) })}</p>` : ''}${ev.kind === 'fly' ? `<p class="xs muted">${t('arena.how.fly10')}</p>` : ''}${ev.kind === 'row2k' ? `<p class="xs muted">${t('arena.how.row2k')}</p>` : ''}${ev.kind === 'wbpeak' ? `<p class="xs muted">${t(`arena.${id}Std`)}</p><p class="xs muted">${t('arena.how.' + id)}</p>` : ''}<table class="tbl std">${rows}</table>
    ${noiseBox(id, who)}
    <h3>${t('arena.history')}</h3>${historyList(id, who, b?.pr)}
    <h3>${t('arena.improve')}</h3><ul>${t('arena.tips.' + tipK).map(s => `<li>${esc(s)}</li>`).join('')}</ul>
    ${srcLine(src, ev).replace('</p>', `${ev.src === 'c2m' ? ' · ' + t('arena.note.modelled') : ''}${an.clampedBw ? ' · ' + t('arena.note.clampedBw') : ''}</p>`)}
    <div class="row"><button class="btn ghost" data-close>${t('common.close')}</button><button class="btn pri" data-addpr>${t('arena.add')}</button></div>`, d => {
    d.querySelectorAll('[data-delpr]').forEach(x => x.onclick = e => { e.preventDefault(); if (confirm(t('common.confirmDel'))) { remove('prs', x.dataset.delpr); d.close(); render(); } });
    d.querySelector('[data-addpr]').onclick = e => { e.preventDefault(); d.close(); prSheet(id); };
  });
}
async function photoUrl(key) { if (ui.photoUrls[key]) return ui.photoUrls[key]; const b = await getPhoto(key).catch(() => null); if (!b) return null; return ui.photoUrls[key] = URL.createObjectURL(b); }
function photoNewSheet() {
  const id = uid();
  sheet(`<h2>${t('phys.photoNew')}</h2><p class="muted xs">${t('phys.photoOnDevice')}</p>${field(t('common.date'), `<input type="date" name="date" value="${C.today()}">`)}<div class="pick">${['front', 'side', 'back'].map(k => `<label class="pk"><input type="file" accept="image/*" capture="environment" name="${k}" hidden><span class="pv" data-pv="${k}">${poseSvg(k)}</span><b>${t('phys.' + k)}</b></label>`).join('')}</div><div class="row"><button class="btn ghost" data-close>${t('common.cancel')}</button><button class="btn pri" data-save>${t('common.save')}</button></div>`, d => {
    const f = d.querySelector('form');
    f.querySelectorAll('input[type=file]').forEach(inp => inp.onchange = () => { const file = inp.files[0]; if (file) d.querySelector(`[data-pv="${inp.name}"]`).innerHTML = `<img src="${URL.createObjectURL(file)}" alt="">`; });
    d.querySelector('[data-save]').onclick = async e => {
      e.preventDefault(); const poses = [];
      for (const k of ['front', 'side', 'back']) { const file = f.elements[k].files[0]; if (file) { await storeImage(`${id}:${k}`, file); poses.push(k); } }
      if (!poses.length) { d.close(); return; }
      upsert('photos', { id, date: fv(f, 'date') || C.today(), poses }); d.close(); render(); photoSheet(id);
    };
  });
}
async function photoSheet(id) {
  const ph = S.photos.find(x => x.id === id); if (!ph) return;
  const urls = {}; for (const k of ph.poses || []) urls[k] = await photoUrl(`${id}:${k}`);
  const others = S.photos.filter(x => x.id !== id).sort((a, b) => a.date < b.date ? 1 : -1);
  const res = ph.result;
  sheet(`<h2>${df(ph.date)}${ph.ref ? ` · ${esc(ph.ref)}` : ''}</h2><div class="phs">${(ph.poses || []).map(k => urls[k] ? `<figure><img src="${urls[k]}" alt=""><figcaption>${t('phys.' + k)}</figcaption></figure>` : `<figure class="miss"><span>${t('phys.photoElsewhere')}</span></figure>`).join('')}</div>
    ${res ? `<p>${t('phys.measured', { u: cmU(), w: nf(cmShow(res.cm.waist), 1), n: nf(cmShow(res.cm.neck), 1), h: S.profile.sex === 'f' ? `, ${t('phys.hip').split(' (')[0].toLowerCase()} ${nf(cmShow(res.cm.hip), 1)} ${cmU()}` : '' })} → Navy ${nf(res.navy, 1)} %, RFM ${nf(res.rfm, 1)} %</p>` : ''}
    <div id="edit"></div><p id="mres" class="muted"></p>
    ${others.length ? field(t('phys.compareWith'), `<select id="cmp"><option value="">–</option>${others.map(o => `<option value="${o.id}">${df(o.date)}${o.ref ? ' · ' + esc(o.ref) : ''}</option>`).join('')}</select>`) + '<div id="cmpv" class="phs"></div>' : ''}
    <div class="row wrap"><button class="btn danger" data-del>${t('common.del')}</button><button class="btn ghost" data-close>${t('common.close')}</button>${urls.front && urls.side ? `<button class="btn pri" data-measure>${t('phys.measure')}</button>` : ''}</div>`, d => {
    d.querySelector('[data-del]').onclick = async e => { e.preventDefault(); if (!confirm(t('common.confirmDel'))) return; for (const k of ph.poses || []) await delPhoto(`${id}:${k}`).catch(() => { }); remove('photos', id); d.close(); render(); };
    const cmp = d.querySelector('#cmp'); if (cmp) cmp.onchange = async () => { const o = S.photos.find(x => x.id === cmp.value); const box = d.querySelector('#cmpv'); if (!o) { box.innerHTML = ''; return; } let html = ''; for (const k of o.poses || []) { const u = await photoUrl(`${o.id}:${k}`); html += u ? `<figure><img src="${u}" alt=""><figcaption>${df(o.date)} · ${t('phys.' + k)}</figcaption></figure>` : ''; } box.innerHTML = html; };
    const mb = d.querySelector('[data-measure]');
    if (mb) mb.onclick = async e => {
      e.preventDefault(); mb.disabled = true; const out = d.querySelector('#mres'); out.textContent = t('phys.measuring');
      const load = u => new Promise((r, j) => { const im = new Image(); im.onload = () => r(im); im.onerror = j; im.src = u; });
      const imgs = { front: await load(urls.front), side: await load(urls.side) };
      const a = await analyse(imgs, S.profile.sex);
      const cal = photoCal() || {};
      const show = m => { const r = measure(m.front, m.side, S.profile.cm, S.profile.sex, cal); if (!r) return; out.innerHTML = `${a.cropped ? `<b class="err">${t('phys.cropped')}</b><br>` : ''}${a.auto ? '' : t('phys.measureFail') + '<br>'}${t('phys.measureManual')}<br><b>${t('phys.measured', { u: cmU(), w: nf(cmShow(r.cm.waist), 1), n: nf(cmShow(r.cm.neck), 1), h: S.profile.sex === 'f' ? `, ${t('phys.hip').split(' (')[0].toLowerCase()} ${nf(cmShow(r.cm.hip), 1)} ${cmU()}` : '' })}</b> → Navy ${nf(r.navy, 1)} % · RFM ${nf(r.rfm, 1)} %<br><small>${cal.waist ? t('phys.calibrate', { d: df(cal.date) }) : t('phys.uncal')}</small>`; };
      editor(d.querySelector('#edit'), urls, a, show); show(a);
      mb.textContent = t('common.save'); mb.disabled = false;
      mb.onclick = ev => { ev.preventDefault(); const raw = measure(a.front, a.side, S.profile.cm, S.profile.sex, {}); const r = measure(a.front, a.side, S.profile.cm, S.profile.sex, cal); ph.result = { raw: raw.cm, cm: r.cm, navy: r.navy, rfm: r.rfm, calibrated: !!cal.waist, auto: a.auto, cropped: !!(a.cropped && !(a.front.limAdj || a.side.limAdj)) }; ph.model = { front: a.front, side: a.side }; save(); d.close(); render(); toast(t('common.saved')); };
    };
  });
}

/* ---------- duels, seasons, check-in, level-up, what's new ---------- */
function duelCard(M) {
  const A = M.ar, rivals = S.rivals || [];
  let h = `<p class="muted">${t('duel.lead')}</p>`;
  for (const r of rivals) {
    const sc2 = duelScore(A.dom, r.dom), on = ui.rival === r.id;
    h += `<div class="duel${on ? ' on' : ''}"><div class="evh" data-act="rival" data-id="${r.id}"><span>${esc(r.name)}${r.peak != null ? ` ${tierBadge(C.scoreTier(r.peak))}` : ''}</span><b>${sc2.rows.length ? t('duel.score', { a: sc2.mine, b: sc2.theirs }) : t('duel.noCommon')}</b></div>${on ? `<table class="tbl cmp"><thead><tr><th></th><th>${esc(S.profile.name || t('duel.you'))}</th><th>${esc(r.name)}</th></tr></thead><tbody>${DOMAINS.map(k => { const a = A.dom[k], b = r.dom[k]; return a == null && b == null ? '' : `<tr><td>${t('arena.dom.' + k)}</td><td class="${a != null && b != null && a - b >= 1 ? 'lead' : ''}">${a == null ? '–' : sc(a)}</td><td class="${a != null && b != null && b - a >= 1 ? 'lead' : ''}">${b == null ? '–' : sc(b)}</td></tr>`; }).join('')}${A.gl && r.gl ? `<tr><td>${t('duel.gl')}</td><td class="${A.gl.points > r.gl ? 'lead' : ''}">${nf(A.gl.points, 1)}</td><td class="${r.gl > A.gl.points ? 'lead' : ''}">${nf(r.gl, 1)}</td></tr>` : ''}</tbody></table><p class="muted xs">${r.date ? t('duel.asOf', { d: df(r.date) }) + ' ' : ''}${t('duel.fair')}</p><button class="lnk danger" data-act="rivaldel" data-id="${r.id}">${t('duel.remove')}</button>` : ''}</div>`;
  }
  h += `<div class="row wrap"><button class="btn ghost sm" data-act="duelshare"${A.nDom ? '' : ' disabled'}>${t('duel.share')}</button><button class="btn ghost sm" data-act="dueladd">${t('duel.add')}</button></div>`;
  return card(t('duel.title'), h);
}
function duelShareSheet() {
  const M = model(), A = M.ar, code = duelEncode({ name: S.profile.name, variant: S.profile.variant, peak: A.peak, balance: A.balance, dom: A.dom, gl: A.gl?.points, date: C.today() });
  sheet(`<h2>${t('duel.share')}</h2><p class="muted">${t('duel.shareLead')}</p><textarea readonly rows="4" id="duelcode" aria-label="${t('duel.code')}">${esc(code)}</textarea><div class="row wrap"><button class="btn ghost" data-close>${t('common.close')}</button><button class="btn ghost" data-copy>${t('duel.copy')}</button>${navigator.share ? `<button class="btn pri" data-share>${t('duel.send')}</button>` : ''}</div>`, d => {
    d.querySelector('[data-copy]').onclick = async e => { e.preventDefault(); try { await navigator.clipboard.writeText(code); toast(t('duel.copied')); } catch (err) { d.querySelector('#duelcode').select(); } };
    d.querySelector('[data-share]')?.addEventListener('click', e => { e.preventDefault(); navigator.share({ text: t('duel.msg', { n: S.profile.name || 'Forge' }) + '\n' + code }).catch(() => { }); });
  });
}
function duelAddSheet() {
  sheet(`<h2>${t('duel.add')}</h2><p class="muted">${t('duel.addLead')}</p><textarea rows="4" name="code" placeholder="FORGE-DUEL1:…" aria-label="${t('duel.code')}"></textarea><p class="err" id="duelerr"></p><div class="row"><button class="btn ghost" data-close>${t('common.cancel')}</button><button class="btn pri" data-save>${t('common.add')}</button></div>`, d => {
    d.querySelector('[data-save]').onclick = e => {
      e.preventDefault(); const r = duelDecode(d.querySelector('textarea').value);
      if (!r) { d.querySelector('#duelerr').textContent = t('duel.bad'); return; }
      S.rivals = (S.rivals || []).filter(x => x.name.toLowerCase() !== r.name.toLowerCase()); const id = uid(); S.rivals.push({ id, ...r }); ui.rival = id; save(); d.close(); render(); toast(t('duel.added', { n: r.name }));
    };
  });
}
function seasonSheet() {
  const M = model(), td = C.today(), se = season(S.meta.created, td, M.L, M.cctx);
  const prs = S.prs.map(pr => ({ pr, r: C.evaluatePR(pr, M.who) }));
  const block = (title, a, b, live) => {
    const R = seasonRecap(a, b, { L: M.L, series: M.series, prs, ctx: M.cctx, td });
    const rows = [[t('season.quests'), `${R.quests} / ${R.questsOf}`], [t('season.days'), nf(R.daysLogged)], [t('season.weigh'), nf(R.weighIns)]];
    if (R.weightChange != null) rows.push([t('season.weight'), `${signed(kgShow(R.weightChange), 1)} ${kgU()}`]);
    rows.push([t('season.records'), R.records ? t('season.recordsV', { n: R.records, e: R.events }) : '–']);
    return `<h3>${title}</h3><p class="muted xs">${df(a, { day: 'numeric', month: 'short' })} – ${df(b)}${live ? ` (${t('season.live', { w: se.week, m: SEASON_WEEKS })})` : ''}</p><dl class="brk">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>${R.topTier >= 0 ? `<p>${t('season.best')} ${tierBadge(R.topTier)}</p>` : ''}`;
  };
  sheet(`<h2>${t('season.title', { n: se.n })}</h2><p class="muted">${t('season.lead')}</p><div class="pips big" aria-hidden="true">${se.weeks.map(w => `<i class="${w.score == null ? 'fut' : 's' + Math.round(3 * w.score / (w.of || 3))}${w.current ? ' cur' : ''}"></i>`).join('')}</div><p class="muted xs">${t('season.pips')}</p>${block(t('season.this'), se.start, se.end, true)}${se.prevStart ? block(t('season.prev', { n: se.n - 1 }), se.prevStart, C.addDays(se.start, -1), false) : ''}<div class="row"><button class="btn pri" data-close>${t('common.close')}</button></div>`);
}
function checkinSheet() {
  const qs = ['tired', 'ill', 'libido', 'mood', 'perf'].concat(S.profile.sex === 'f' ? ['cycle'] : []);
  sheet(`<h2>${t('ck.title')}</h2><p class="muted">${t('ck.lead')}</p>${qs.map(k => `<label class="chk"><input type="checkbox" name="${k}"><span>${t('ck.q.' + k + (k === 'libido' ? '_' + (S.profile.sex || 'm') : ''))}</span></label>`).join('')}<div id="ckout"></div><div class="row"><button class="btn ghost" data-close>${t('common.close')}</button><button class="btn pri" data-save>${t('ck.save')}</button></div><p class="muted xs">${t('ck.src')} <a href="${SOURCES.reds.url}" target="_blank" rel="noopener">${esc(SOURCES.reds.name)}</a></p>`, d => {
    d.querySelector('[data-save]').onclick = e => {
      e.preventDefault(); const n = qs.filter(k => d.querySelector(`[name=${k}]`).checked).length;
      S.meta.checkin = { date: C.today(), n }; save();
      d.querySelector('#ckout').innerHTML = `<p class="tip ${n ? 'warn' : ''}">${t(n >= 2 ? 'ck.two' : n === 1 ? 'ck.one' : 'ck.none')}</p>`;
      const b = d.querySelector('[data-save]'); b.textContent = t('common.done'); b.onclick = ev => { ev.preventDefault(); d.close(); render(); };
    };
  });
}
/* The one moment of theatre: a new tier is struck like a hot plate and cools to its colour. */
function levelUp(id, r, before, ch) {
  const lvl = r.level ? ` · FFA ${r.level}` : '';
  sheet(`<div class="strike"><p class="muted">${t('lvl.kicker', { ev: t('arena.ev.' + id) })}</p><h2 class="plate t${r.tier}"><span>${esc(tierName(r.tier)[0])}</span></h2><p class="flav">${esc(tierName(r.tier)[1])}</p><p><b>${fmtVal(id, r.value)}</b>${lvl}</p><p class="muted">${before >= 0 ? t('lvl.from', { a: tierName(before)[0] }) : t('lvl.first')}${r.tier < 7 ? ' ' + t('arena.next', { gap: gapTxt(id, r), tier: tierName(r.tier + 1)[0] }) + '.' : ''}</p>${ch ? `<p>${verdictChip(id, ch)}</p>${ch.verdict === 'noise' ? `<p class="muted xs">${t('arena.lvlNoise')}</p>` : ''}` : ''}<button class="btn pri big" data-close>${t('lvl.ok')}</button></div>`);
}
function whatsNewSheet() {
  sheet(`<h2>${t('new.title')}</h2><p class="muted">${t('new.lead')}</p><ul class="news">${t('new.items').map(([a, b]) => `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ul><div class="row"><button class="btn pri" data-close>${t('common.gotIt')}</button></div>`);
}

/* ---------- Apple Health ---------- */
function applyHealth(res) {
  let n = 0;
  for (const [d, v] of Object.entries(res.days)) { logDay(d, v, 'health'); n++; }
  S.health.last = C.today(); save();
  const sm = summarise(res, C.ageAt(S.profile.dob), C.today()), a = S.activity, offers = [];
  if (sm.stepsAvg && Math.abs(sm.stepsAvg - (a.stepsAvg || 0)) > 300) offers.push(['steps', t('set.hApplySteps', { v: nf(sm.stepsAvg), o: nf(a.stepsAvg || 0) }), () => { a.stepsAvg = sm.stepsAvg; }]);
  if (sm.workouts.length) offers.push(['workouts', t('set.hApplyWorkouts', { n: sm.workouts.length }), () => { a.workouts = sm.workouts; }]);
  if (sm.walkSpeed && Math.abs(sm.walkSpeed - (a.walkSpeed || 0)) > 0.03) offers.push(['speed', t('set.hApplySpeed', { v: nf(sm.walkSpeed * 3.6, 1) }), () => { a.walkSpeed = sm.walkSpeed; }]);
  if (sm.stepLen && Math.abs(sm.stepLen - (a.strideCm || 0)) > 1) offers.push(['stride', t('set.hApplyStride', { v: nf(sm.stepLen), o: nf(C.strideM(S.profile.sex, S.profile.cm) * 100) }), () => { a.strideCm = Math.round(sm.stepLen); }]);
  if (sm.vo2 && !S.prs.some(p => p.event === 'vo2' && p.date === sm.vo2.date)) offers.push(['vo2', t('set.hApplyVo2', { v: nf(sm.vo2.value, 1) }), () => { S.prs.push({ id: uid(), event: 'vo2', method: 'watch', value: sm.vo2.value, date: sm.vo2.date }); }]);
  const done = n || res.workouts.length ? t('set.hDone', { d: n, w: res.workouts.length }) : t('set.hNone');
  render();
  if (!offers.length) { toast(done); return; }
  setTimeout(() => sheet(`<h2>${t('set.hOffer')}</h2><p class="muted">${done}</p>${offers.map(([k, label]) => `<label class="chk"><input type="checkbox" name="${k}" checked><span>${label}</span></label>`).join('')}<div class="row"><button class="btn ghost" data-close>${t('common.skip')}</button><button class="btn pri" data-save>${t('set.hUse')}</button></div>`, d => {
    d.querySelector('[data-save]').onclick = e => { e.preventDefault(); for (const [k, , fn] of offers) if (d.querySelector(`[name=${k}]`).checked) fn(); save(); d.close(); render(); toast(t('common.saved')); };
  }), 200);
}
const dayFirst = () => getLang() === 'fr' || /de|fr/i.test(navigator.language);
async function pasteShortcut() {
  let txt = null;
  try { txt = await navigator.clipboard.readText(); } catch (e) { return pasteBox(t('set.hClipBlocked')); }
  try { applyHealth(parseShortcut(txt, dayFirst())); } catch (e) { pasteBox(t('set.hNotForge')); }
}
function pasteBox(msg) {
  sheet(`<h2>${t('set.hPasteBox')}</h2>${msg ? `<p class="tip warn">${esc(msg)}</p>` : ''}<p class="muted">${t('set.hPasteBoxLead')}</p><textarea rows="7" name="txt" placeholder="FORGE1&#10;@steps&#10;…" aria-label="${t('set.hPasteBox')}"></textarea><p class="err" id="pberr"></p><div class="row"><button class="btn ghost" data-close>${t('common.cancel')}</button><button class="btn pri" data-save>${t('set.hImport')}</button></div>`, d => {
    d.querySelector('[data-save]').onclick = e => { e.preventDefault(); try { const res = parseShortcut(d.querySelector('textarea').value, dayFirst()); d.close(); applyHealth(res); } catch (err) { d.querySelector('#pberr').textContent = t('set.hNotForge'); } };
  });
}
export function importFromHash() {
  const m = location.hash.match(/[#&]hk=([^&]+)/); if (!m) return;
  try { applyHealth(parseShortcut(decodeURIComponent(m[1]))); } catch (e) { toast(t('set.hErr', { e: e.message })); }
  history.replaceState(null, '', location.pathname);
}

/* ---------- events ---------- */
function onClick(e) {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act;
  if (el.tagName === 'BUTTON') e.preventDefault();
  if (FOUND_ACTS[a]) return FOUND_ACTS[a](el);
  const acts = {
    tab: () => { if (el.dataset.tab === 'fuel' && !el.closest('#tabs')) ui.fuelView = 'plan'; go(el.dataset.tab); }, // links to the plan open the plan
    wadd: () => { S.activity.workouts.push({ type: 'strength', minutes: 60, perWeek: 3, intensity: 'light' }); save(); render(); },
    wdel: () => { S.activity.workouts.splice(+el.dataset.i, 1); save(); render(); },
    mode: () => { previewMode = el.dataset.m; render(); },
    rate: () => { S.plan.ratePct = +el.dataset.r; save(); render(); },
    apply: () => { S.plan.mode = el.dataset.m; S.plan.applied = C.today(); previewMode = null; save(); render(); toast(t('fuel.appliedToast')); },
    logedit: () => logSheet(el.dataset.d, el.dataset.nut), tape: () => tapeSheet(el.dataset.id), scan: () => scanSheet(el.dataset.id),
    photonew: () => photoNewSheet(), photo: () => photoSheet(el.dataset.id),
    pradd: () => prSheet(null, el.dataset.dom), event: () => eventSheet(el.dataset.id),
    lens: () => { ui.lens = el.dataset.v; render(); }, battery: () => batterySheet(),
    paste: () => pasteShortcut(),
    sex: () => { S.profile.sex = el.dataset.s; save(); render(); },
    obnext: () => obMove(1), obback: () => obMove(-1),
    export: async () => { const b = await exportBackup(true); const u = URL.createObjectURL(b); const x = document.createElement('a'); x.href = u; x.download = `forge-backup-${C.today()}.json`; x.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); },
    wipe: () => wipeFlow(),
    signin: () => window.Cloud?.dialog(() => render()),
    signout: async () => { await window.Cloud?.signOut(); render(); },
    signup: () => signupSheet(),
    bfrange: () => { bfRange = +el.dataset.v; render(); },
    rpclear: () => { if (!confirm(t('set.rpClearConfirm'))) return; S.renpho = { rows: {}, imported: null, file: null, height: null }; save(); render(); },
    pastebox: () => pasteBox(), vitals: () => vitalsSheet(), season: () => seasonSheet(), checkin: () => checkinSheet(), whatsnew: () => whatsNewSheet(),
    duelshare: () => duelShareSheet(), dueladd: () => duelAddSheet(),
    rival: () => { ui.rival = ui.rival === el.dataset.id ? null : el.dataset.id; render(); },
    rivaldel: () => { if (!confirm(t('common.confirmDel'))) return; S.rivals = (S.rivals || []).filter(x => x.id !== el.dataset.id); ui.rival = null; save(); render(); },
    usesteps: () => { S.activity.stepsAvg = +el.dataset.v; save(); render(); toast(t('common.saved')); },
    tipoff: () => { try { localStorage.setItem('forge.tip.' + el.dataset.k, '1'); } catch (e) { } render(); },
    reload: () => location.reload(),
    trendn: () => { ui.trendN = +el.dataset.n; render(); },
    demo: () => { const x = demoState(C.today(), S.profile.lang); x.profile.units = S.profile.units; x.meta.seen = VERSION; replace(x); ob = null; tab = 'today'; render(true); window.scrollTo(0, 0); },
    demooff: () => { if (!confirm(t('demo.confirm'))) return; const lang = S.profile.lang, units = S.profile.units; reset(); S.profile.lang = lang; S.profile.units = units; save(true); ob = { step: 0 }; tab = 'today'; render(); window.scrollTo(0, 0); }
  };
  acts[a]?.();
}
/* Deleting while signed in would also blank the account (the newest edit wins the sync) and then every other device,
   so the choice is made explicit. "This device only" signs out first and forgets the sync marker, so a later
   sign-in pulls the account's copy back instead of overwriting it with the empty state. */
async function wipeFlow() {
  const s = await window.Cloud?.session().catch(() => null);
  const clear = async () => { await clearPhotos().catch(() => { }); reset(); ob = { step: 0 }; };
  const forget = () => { try { localStorage.removeItem('cloud.meta.forge'); } catch (e) { } };
  if (!s) { if (!confirm(t('set.wipeConfirm'))) return; await clear(); forget(); render(); return; }
  sheet(`<h2>${t('set.wipeT')}</h2><p class="muted">${t('set.wipeLead')}</p><button class="btn ghost big" data-dev>${t('set.wipeDevice')}</button><p class="muted xs">${t('set.wipeDeviceH')}</p><button class="btn danger big" data-all>${t('set.wipeAll')}</button><p class="muted xs">${t('set.wipeAllH')}</p><div class="row"><button class="btn ghost" data-close>${t('common.cancel')}</button></div>`, d => {
    d.querySelector('[data-dev]').onclick = async e => { e.preventDefault(); await window.Cloud.signOut(); await clear(); forget(); d.close(); render(); };
    d.querySelector('[data-all]').onclick = async e => { e.preventDefault(); if (!confirm(t('set.wipeAllH'))) return; await clear(); d.close(); render(); };
  });
}
function signupSheet() {
  sheet(`<h2>${t('set.signUp')}</h2>${field(t('set.email'), '<input type="email" name="e" autocomplete="username" required>')}${field(t('set.password'), '<input type="password" name="p" minlength="8" autocomplete="new-password" required>')}<p class="err" id="suerr"></p><div class="row"><button class="btn ghost" data-close>${t('common.cancel')}</button><button class="btn pri" data-save>${t('set.signUp')}</button></div>`, d => {
    d.querySelector('[data-save]').onclick = async e => {
      e.preventDefault(); const f = d.querySelector('form'), out = d.querySelector('#suerr');
      try { const c = await window.Cloud.client(); const { data, error } = await c.auth.signUp({ email: f.e.value.trim(), password: f.p.value }); if (error) throw error; out.textContent = data.session ? t('common.saved') : t('set.checkInbox'); if (data.session) { d.close(); render(); } }
      catch (err) { out.textContent = /not allowed|disabled/i.test(err.message) ? t('set.signupsOff') : err.message; }
    };
  });
}
function onChangeEv(e) {
  const el = e.target;
  if (el.id === 'wiSteps') return;
  if (el.id === 'hkfile' && el.files[0]) return /\.txt$/i.test(el.files[0].name) ? el.files[0].text().then(x => applyHealth(parseShortcut(x, dayFirst()))).catch(() => toast(t('set.hNotForge'))) : importHealthFile(el.files[0]);
  if (el.id === 'rpfile' && el.files[0]) return importRenpho(el.files[0]);
  if (el.id === 'bkfile' && el.files[0]) return el.files[0].text().then(importBackup).then(kind => { setLang(S.profile.lang); toast(t('set.imported')); if (ob && kind === 'merge') ob.step = 1; render(); }).catch(err => toast(t('set.hErr', { e: err.message })));
  if (el.id === 'c1w' || el.id === 'c1r') return calc1rm();
  if (el.id === 'plantIn') return addPlant();
  if (el.id === 'fibreOwn') { const x = el.value.trim(), v = x === '' ? null : +dec(x); return v == null || v > 0 ? rampAct('manual', v) : toast(t('fuel.badNum')); }
  if (el.dataset?.fn) return checkDay(el.dataset.d, { [el.dataset.fn]: el.value.trim() });
  const b = el.dataset?.bind; if (!b) return;
  let v = el.type === 'checkbox' ? el.checked : el.value;
  if (el.type === 'number' || el.inputMode === 'decimal') { v = v === '' ? null : +dec(v); if (!Number.isFinite(v)) v = null; }
  if (el.dataset.conv === 'kg') v = kgRead(v); else if (el.dataset.conv === 'cm') v = cmRead(v); else if (el.dataset.conv === 'kmh') v = v == null ? null : C.clamp(v / 3.6, 0.7, 1.9);
  if (b.startsWith('logtoday.')) { logDay(C.today(), { [b.split('.')[1]]: v ?? '' }); save(); }
  else {
    if (/\.(perWeek|minutes|paceKmh|watts)$/.test(b) || b === 'plan.fatPct' || b === 'plan.meals') v = v == null ? null : +v;
    set(b, v);
    if (b === 'profile.bfSelf') set('profile.bfSelfDate', C.today());
    if (b === 'profile.lang') setLang(v);
    if (b.endsWith('.type')) { const w = S.activity.workouts[+b.split('.')[2]]; delete w.paceKmh; delete w.watts; save(); }
  }
  render();
}
function calc1rm() { const w = +dec($('#c1w')?.value), r = +$('#c1r')?.value, o = $('#c1o'); if (!o) return; const e1 = C.e1rm(w, r); o.textContent = e1 && r <= 10 ? t('arena.calcText', { w: nf(w, 1), r, v: nf(e1.value, 1) }) : '–'; }
async function importHealthFile(file) {
  const out = $('#hkprog');
  try { const res = await readHealthFile(file, { days: 180, onProgress: p => { if (out) out.textContent = t('set.hReading', { p: Math.round(p * 100) }); } }); if (out) out.textContent = ''; applyHealth(res); }
  catch (e) { if (out) out.textContent = e.code === 'noExport' ? t('set.hNoExport') : t('set.hErr', { e: e.message || e }); }
}
function obMove(d) {
  const p = S.profile;
  if (d > 0 && ob.step === 1) { if (!p.sex || !p.dob || !p.cm || !S.logs[C.today()]?.w) { ob.err = `${t('sex.m')}/${t('sex.f')}, ${t('ob.dob')}, ${t('ob.height')}, ${t('ob.weight')}`; render(); return; } }
  ob.err = null; ob.step += d;
  if (ob.step >= 5) { S.profile.onboarded = true; S.meta.seen = VERSION; save(true); ob = null; tab = 'today'; navigator.storage?.persist?.().catch(() => { }); }
  render();
}

/* ---------- shell ---------- */
const SCREENS = { today: screenToday, fuel: screenFuel, physique: screenPhysique, arena: screenArena, settings: screenSettings };
const scrolls = {};
const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function go(name) {
  scrolls[tab] = window.scrollY; const same = name === tab; tab = name; previewMode = null;
  const to = ui.anchor; ui.anchor = null; ui.fday = null; // the check-in opens on today each time
  const run = () => { render(!same); window.scrollTo(0, same || to != null ? 0 : scrolls[name] || 0); if (to) document.getElementById(to)?.scrollIntoView(); };
  if (!same && document.startViewTransition && !calmMotion()) document.startViewTransition(run); else run();
}
let firstPaint = true;
/* numbers count up once, on arrival; a re-render from typing never animates */
function animate(main) {
  main.classList.remove('anim'); void main.offsetWidth; main.classList.add('anim');
  const fmt = new Intl.NumberFormat(getLang() === 'fr' ? 'fr-FR' : 'en-GB');
  main.querySelectorAll('[data-count],[data-count10]').forEach(el => { const ten = el.dataset.count10 != null, to = +(ten ? el.dataset.count10 : el.dataset.count), final = el.textContent, t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / 900), e = 1 - Math.pow(1 - k, 3); el.textContent = k < 1 ? (ten ? nf(to * e / 10, 1) : fmt.format(Math.round(to * e))) : final; if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); });
}
export function render(anim) {
  const main = $('#main');
  if (!S.profile.onboarded) { ob ||= { step: 0 }; document.body.classList.add('onb'); main.innerHTML = screenOnboarding(); return; }
  document.body.classList.remove('onb');
  let html; try { html = SCREENS[tab](model()); } catch (err) { console.error(err); html = card('Error', `<pre>${esc(err.stack || err)}</pre>`); }
  main.innerHTML = html; a11y(main);
  if ((anim || firstPaint) && !calmMotion()) animate(main); else main.classList.remove('anim');
  firstPaint = false;
  document.querySelectorAll('#tabs button').forEach(b => { const on = b.dataset.tab === tab; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  document.querySelectorAll('#tabs [data-l]').forEach(s => s.textContent = t('tab.' + s.dataset.l));
  main.querySelectorAll('img[data-photo]').forEach(async im => { const u = await photoUrl(im.dataset.photo); if (u) im.src = u; else im.replaceWith(Object.assign(document.createElement('span'), { className: 'miss', textContent: t('phys.photoElsewhere') })); });
  if (tab === 'arena') calc1rm();
  if (tab === 'settings') paintSync();
}
/* Anything clickable that is not a real button becomes reachable and operable from the keyboard. */
function a11y(root) { root.querySelectorAll('[data-act]:not(button):not(a):not(input)').forEach(el => { el.setAttribute('role', 'button'); el.tabIndex = 0; }); }
function whatIf(el) {
  const n = +el.value, k = +el.dataset.k, ed = +el.dataset.ed, out = $('#wiOut'); if (!out) return;
  if (!n) { out.textContent = t('fuel.wiHint'); return; }
  const kc = Math.abs(n * k);
  out.textContent = t(n > 0 ? 'fuel.wiMore' : 'fuel.wiLess', { s: nf(Math.abs(n)), k: nf(rnd(kc, 5)), w: nf(kgShow(kc * 7 / ed), 2), u: kgU() });
}
export function paintSync() {
  const el = $('#syncStatus'); if (!el || !window.Cloud) return;
  window.Cloud.session().then(s => { el.textContent = s ? t('set.syncOn', { e: s.user.email }) : t('set.syncOff'); el.className = 'chip ' + (s ? 'ok' : '');
    for (const [a, on] of [['signin', !s], ['signup', !s], ['signout', !!s]]) { const b = document.querySelector(`[data-act=${a}]`); if (b) b.hidden = !on; } // only what applies
    if (s && !S.meta.syncConsent) { S.meta.syncConsent = true; save(); render(); } // signed in before the consent box existed
  }).catch(() => { });
}
export function init() {
  setLang(S.profile.lang);
  document.addEventListener('click', onClick);
  document.addEventListener('change', onChangeEv);
  document.addEventListener('input', e => { if (e.target.id === 'wiSteps') whatIf(e.target); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'plantIn') { e.preventDefault(); return addPlant(true); } if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[role=button][data-act]')) { e.preventDefault(); e.target.click(); } });
  document.addEventListener('toggle', e => { if (e.target.matches?.('details.how')) ui.open[e.target.dataset.k] = e.target.open; }, true);
  $('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') e.target.close(); });
  importFromHash();
  render();
  if (S.profile.onboarded) {
    navigator.storage?.persist?.().catch(() => { });
    if (S.meta.seen !== VERSION) { S.meta.seen = VERSION; save(); whatsNewSheet(); }
  }
}
