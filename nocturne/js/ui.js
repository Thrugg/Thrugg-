/* Nocturne — every screen. Reads the state, asks the coach (coach.js) what it means, draws HTML, and handles taps
   through data-act attributes. Five screens: Tonight, Trends, Journal, Coach, Settings. */
import { forgeLoad, ifThenStreak, windowAdvice, placeGuess } from './links.js';
import { S, save, reset, syncChoice, setSyncChoice, exportBackup, importBackup } from './store.js';
import * as E from './sleep.js';
import * as C from './coach.js';
import { readHealthFile, mergeNights, sinceDate } from './health.js';
import { durationChart, actogram, weekChart, ring } from './charts.js';
import { t, setLang, lang } from './i18n.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* translated text with *one accent word* in the serif italic */
const rich = s => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/~([^~]+)~/g, '<span class="grad-text num">$1</span>');
const ui = { session: undefined, busy: false, shown: 6, askOpen: false, animate: true, queue: [] };
export const TABS = ['tonight', 'trends', 'journal', 'coach', 'settings'];
const SPANS = [7, 28, 90, 365];
const today = () => E.localDate();
/* the night that starts this evening ends tomorrow; until 05:00 the current night still ends today */
const wakeDate = (now = new Date()) => now.getHours() < 5 ? E.localDate(now) : E.addDays(E.localDate(now), 1);
const isEvening = (now = new Date()) => now.getHours() >= 15 || now.getHours() < 5;

/* ---------- words and figures ---------- */
export const dur = m => { m = Math.round(m); const neg = m < 0; m = Math.abs(m); const h = Math.floor(m / 60), r = m % 60; return (neg ? '−' : '') + (h ? `${h} h ${String(r).padStart(2, '0')}` : `${r} min`); };
const signed = m => { m = Math.round(m); return m === 0 ? '±0' : (m > 0 ? '+' : '−') + dur(Math.abs(m)); };
const short = m => { m = Math.round(m); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
const durBig = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? `${h}<small>h</small>${String(r).padStart(2, '0')}` : `${r}<small>min</small>`; };
export const clock = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const loc = () => lang() === 'fr' ? 'fr-FR' : 'en-GB';
const dfmt = (d, o) => new Intl.DateTimeFormat(loc(), { timeZone: 'UTC', ...o }).format(new Date(d + 'T00:00:00Z'));
const day = d => dfmt(d, { weekday: 'short', day: 'numeric', month: 'short' });
const nightLabel = d => `${dfmt(E.addDays(d, -1), { weekday: 'short', day: 'numeric' })} → ${dfmt(d, { weekday: 'short', day: 'numeric' })}`;
const WD = () => Array.from({ length: 7 }, (_, wd) => dfmt(E.addDays('2023-01-01', wd), { weekday: 'short' }));   // 1 Jan 2023 was a Sunday
const tagWords = tg => E.isClean(tg) ? t('cause.clean') : E.causesOf(tg).map(c => t('cause.' + c)).join(', ');
const hasTag = d => E.isClean(S.tags[d]) || E.causesOf(S.tags[d]).length > 0;
const readJSON = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const statusOf = (a, goal) => { const x = a - goal; return x >= 0 ? 'ahead' : x > -C.TOL ? 'on' : x > -60 ? 'short' : 'rough'; };
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2400); }
function sheet(html, after) { const d = $('#sheet'); d.innerHTML = `<div class="grab" aria-hidden="true"></div>${html}`; if (!d.open) d.showModal(); after && after(d); }
const closeSheet = () => { const d = $('#sheet'); if (d.open) d.close(); ui.queue = []; };
const sheetHead = title => `<div class="sheet-head"><h2>${rich(title)}</h2><button class="x" data-act="close" aria-label="${esc(t('common.close'))}">${ic('x')}</button></div>`;
/* chart width: the card's inner width at this screen size (cards are 22 px padded; on wide screens some sit two by two) */
const cw = (half = false) => { const vw = Math.min(1120, document.documentElement.clientWidth), inner = vw - 40; return Math.floor((half && vw >= 980 ? (inner - 14) / 2 : inner) - 46); };

/* ---------- icons (24 px, stroked) ---------- */
const ICONS = {
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  chart: '<path d="M4 4v16h16"/><path d="M8 15l3.5-4 3 2.5L20 7"/>',
  journal: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  coach: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/>',
  bolt: '<path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12z"/>',
  coffee: '<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M12 3v3"/>',
  meal: '<path d="M7 3v18M4.5 3v5a2.5 2.5 0 0 0 5 0V3M17 21V3c-2.2 1.6-3.3 4.4-3.3 8H17"/>',
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  bulb: '<path d="M9 18h6M10 21.5h4M12 2.5a6.5 6.5 0 0 0-3.8 11.8c.5.4.8 1 .8 1.7h6c0-.7.3-1.3.8-1.7A6.5 6.5 0 0 0 12 2.5z"/>',
  bed: '<path d="M3 19v-8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8M3 15h18M7 9V7a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 12 7v2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  window: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 3v18M4 12h16"/>',
  check: '<path d="M20 6.5L9.5 17 4 11.5"/>',
  up: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  down: '<path d="M3 7l6 6 4-4 8 8"/><path d="M15 17h6v-6"/>',
  flat: '<path d="M3 12h17M14 6l6 6-6 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  wave: '<path d="M2 12c2.5-6 5-6 7.5 0s5 6 7.5 0c1.2-3 2.8-4.2 5-3"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  winddown: '<path d="M9 18h6M10 21.5h4M12 2.5a6.5 6.5 0 0 0-3.8 11.8c.5.4.8 1 .8 1.7h6c0-.7.3-1.3.8-1.7A6.5 6.5 0 0 0 12 2.5z"/>',
  screen: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  training: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  social: '<path d="M7 3h10l-1.2 7.5a3.8 3.8 0 0 1-7.6 0zM12 14.5V21M8.5 21h7"/>',
  travel: '<path d="M10.5 13.5L3 11l1.2-2 8 1 4-4.8a2 2 0 0 1 3 2.6l-4.6 4.2 1 8-2 1.2-2.6-7.4z"/>',
  dog: '<circle cx="6.5" cy="9.5" r="1.7"/><circle cx="10" cy="5.5" r="1.7"/><circle cx="14.5" cy="5.5" r="1.7"/><circle cx="18" cy="9.5" r="1.7"/><path d="M7.5 17.5c0-3 2-5.5 4.5-5.5s4.5 2.5 4.5 5.5c0 2-2 2.5-4.5 2s-4.5.5-4.5-2z"/>',
  other: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  clean: '<path d="M20 6.5L9.5 17 4 11.5"/>',
  logo: '<path d="M21 13.6A9 9 0 1 1 10.4 3a7 7 0 0 0 10.6 10.6z"/><circle cx="17.5" cy="5.5" r="1" fill="currentColor" stroke="none"/>'
};
const ic = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k] || ''}</svg>`;

/* ---------- the model for this render ---------- */
let M = null;
function model() {
  const end = E.lastNight(S.nights), fl = forgeLoad(readJSON('forge.v1'));
  const load = S.activity === 'forge' ? (fl ? fl.load : 'regular') : (C.LOADS.includes(S.activity) ? S.activity : 'regular');
  const need = S.target, g = C.glide(S.nights, S.plan, need, today());
  const goalAt = d => C.goalOf(S.nights, S.plan, need, g, d);
  const dbt = end ? C.debt(S.nights, need, end) : null;
  let tn = null;
  if (end) { const wd = wakeDate(); tn = C.tonight(S.nights, S.plan, S.off, need, goalAt(wd), wd, end, { hard: !!S.hard[E.addDays(wd, -1)], debt: dbt }); tn.date = wd; }
  return { end, fl, load, need, g, goalAt, dbt, tn };
}
function judgeNight(d) {
  const n = S.nights[d]; if (!n) return null;
  const goal = M.goalAt(d), usual = C.usualBefore(S.nights, d);
  return { n, goal, usual, j: C.judge(n, goal, usual) };
}
const verdict = x => t('v.' + (x.j.status === 'ahead' && x.j.delta < 5 ? 'exact' : x.j.status), { d: dur(Math.abs(x.j.delta)), goal: dur(x.goal) });
function flagLines(x) {
  const out = [], n = x.n;
  if (x.j.flags.late) out.push(t('fl.late.s', { on: clock(n.on), m: dur(n.on - x.usual.on) }));
  if (x.j.flags.early) out.push(t('fl.early.s', { off: clock(n.off), m: dur(x.usual.off - n.off) }));
  if (x.j.flags.broken) out.push(x.j.eff != null && x.j.eff < 0.8 && n.w < 45 ? t('fl.eff.s', { p: Math.round(x.j.eff * 100) }) : t('fl.broken.s', { w: dur(n.w) }));
  return out;
}
const flagPills = x => Object.entries(x.j.flags).filter(([, v]) => v).map(([k]) => `<span class="pill mute">${esc(t('fl.' + k))}</span>`).join('');

/* ---------- shared pieces ---------- */
function timeline(n) {
  const b0 = n.m && n.bs != null ? n.bs : n.on, b1 = Math.max(n.off, b0 + n.b);
  const A = Math.floor((Math.min(b0, n.on) - 20) / 60) * 60, B = Math.ceil((b1 + 20) / 60) * 60;
  const p = m => ((m - A) / (B - A) * 100).toFixed(2) + '%', w = (a, b) => ((b - a) / (B - A) * 100).toFixed(2) + '%';
  const main = n.s.filter(([a, b]) => b > n.on - 1 && a < n.off + 1);
  let h = `<i class="b" style="left:${p(b0)};width:${w(b0, b1)}"></i>`;
  main.forEach(([a, b], i) => { h += `<i class="s" style="left:${p(a)};width:${w(a, b)}"></i>`; if (i && a > main[i - 1][1]) h += `<i class="w" style="left:${p(main[i - 1][1])};width:${w(main[i - 1][1], a)}"></i>`; });
  const step = B - A > 600 ? 180 : 120, ticks = []; for (let m = A; m <= B; m += step) ticks.push(clock(m));
  return `<div class="timeline" role="img" aria-label="${esc(t('n.timeT'))}: ${clock(n.on)} → ${clock(n.off)}"><div class="tl-bar">${h}</div><div class="tl-ax">${ticks.map(x => `<span>${x}</span>`).join('')}</div></div>`;
}
function stagesBar(n) {
  if (!n.d) return '';
  const [core, deep, rem] = n.d, parts = [['deep', deep], ['core', core], ['rem', rem], ['awake', n.w]], tot = parts.reduce((a, x) => a + x[1], 0) || 1;
  return `<div class="stages" role="img" aria-label="${esc(t('stg.t'))}">${parts.map(([k, v]) => `<i class="${k}" style="width:${(v / tot * 100).toFixed(1)}%"></i>`).join('')}</div><div class="legend">${parts.map(([k, v]) => `<span><i style="background:var(--${k === 'awake' ? 'wake' : k})"></i>${esc(t('stg.' + k))} ${dur(v)}</span>`).join('')}</div>`;
}
function chips(date) {
  const cur = S.tags[date]?.t || [];
  let h = `<div class="chips">${E.CAUSES.map(c => `<button class="chip" data-act="tag" data-d="${date}" data-k="${c}" aria-pressed="${cur.includes(c)}">${ic(c)}${esc(t('cause.' + c))}</button>`).join('')}<button class="chip clean" data-act="tag" data-d="${date}" data-k="clean" aria-pressed="${cur.includes(E.CLEAN)}">${ic('clean')}${esc(t('cause.clean'))}</button></div>`;
  if (cur.includes('other')) h += `<input type="text" data-note="${date}" maxlength="80" placeholder="${esc(t('tag.notePh'))}" value="${esc(S.tags[date]?.n || '')}" aria-label="${esc(t('tag.notePh'))}">`;
  return h;
}
function toggleTag(date, k) {
  const cur = S.tags[date]?.t || []; let next;
  if (k === E.CLEAN) next = cur.includes(E.CLEAN) ? [] : [E.CLEAN];
  else { next = cur.filter(x => x !== E.CLEAN); next = next.includes(k) ? next.filter(x => x !== k) : [...next, k]; }
  if (!next.length) delete S.tags[date];
  else { const n = next.includes('other') ? S.tags[date]?.n : null; S.tags[date] = n ? { t: next, n } : { t: next }; }
  save();
}
const seg = (act, opts, cur, aria) => `<div class="seg" role="group" aria-label="${esc(aria)}">${opts.map(([v, l]) => `<button data-act="${act}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${esc(l)}</button>`).join('')}</div>`;
const card = (cls, inner) => `<section class="card ${cls}">${inner}</section>`;
const head = (eyebrow, title, right = '') => `<div class="card-head"><div>${eyebrow ? `<p class="eyebrow">${esc(eyebrow)}</p>` : ''}<h2>${rich(title)}</h2></div>${right}</div>`;
const needData = () => `<section class="hero intro"><p class="eyebrow">${esc(t('need.eyebrow'))}</p><h1>${rich(t('need.h1'))}</h1><p class="sub">${esc(t('need.sub'))}</p><div class="row" style="margin-top:20px"><button class="btn pri" data-act="import-open">${esc(t('imp.cta'))}</button><button class="btn" data-act="demo">${esc(t('in0.demo'))}</button></div></section>`;
function syncAsk() {
  if (!ui.session || syncChoice() != null) return '';
  return `<div class="banner"><span>${esc(t('sync.ask', { e: ui.session }))}</span><span class="row"><button class="btn sm pri" data-act="sync-yes">${esc(t('sync.yes'))}</button><button class="btn sm" data-act="sync-no">${esc(t('sync.no'))}</button></span></div>`;
}
const demoBanner = () => S.demo ? `<div class="banner"><span>${esc(t('demo.banner'))}</span><button class="btn sm" data-act="import-open">${esc(t('imp.cta'))}</button></div>` : '';

/* ---------- Tonight ---------- */
function intro() {
  const feats = [['f1', 'up', 'var(--violet)'], ['f2', 'check', 'var(--mint)'], ['f3', 'bolt', 'var(--amber)']];
  return `<section class="hero intro"><p class="eyebrow">${esc(t('in0.eyebrow'))}</p><h1>${rich(t('in0.h1'))}</h1><p class="sub" style="max-width:560px">${esc(t('in0.sub'))}</p><div class="row" style="margin-top:22px"><button class="btn pri" data-act="import-open">${esc(t('imp.cta'))}</button><button class="btn" data-act="demo">${esc(t('in0.demo'))}</button></div></section>
  ${syncAsk()}<div class="features">${feats.map(([k, i, c]) => `<div class="feature" style="--c:${c}"><div class="ic">${ic(i)}</div><h3>${rich(t(k + '.t'))}</h3><p>${esc(t(k + '.b'))}</p></div>`).join('')}</div>
  ${card('', `${head(t('imp.T'), t('imp.howT'))}<ol class="steps">${[1, 2, 3, 4].map(i => `<li>${esc(t('imp.how' + i))}</li>`).join('')}</ol><p class="note">${esc(t('imp.private'))}</p>`)}`;
}
function heroNight() {
  const d = M.end, x = judgeNight(d), n = x.n, j = x.j, isLast = d === E.morningOf(), age = E.diffDays(E.morningOf(), d);
  const figs = [[`${clock(n.on)} → ${clock(n.off)}`, t('h.f.window')], [dur(n.w), t('h.f.awake')], [j.eff != null ? Math.round(j.eff * 100) + ' %' : '–', t('h.f.eff')], [dur(x.goal), t('h.f.goal')]];
  const fl = flagLines(x);
  return `<section class="hero"><p class="eyebrow">${esc((isLast ? t('h.last') : t('h.latest')) + ' · ' + nightLabel(d))}</p><div class="hero-grid">${ring(j.score, t('score'))}<div>
    <div class="big">${durBig(n.a)}</div>
    <div class="pills" style="margin-top:12px"><span class="pill ${j.status}">${esc(t('st.' + j.status))}</span>${flagPills(x)}${!isLast && age > 1 ? `<span class="pill short">${esc(t('h.due', { n: age }))}</span>` : ''}</div></div></div>
    <p class="sub" style="margin:18px 0 0">${rich(verdict(x))}${fl.length ? ' ' + esc(fl.join(' ')) : ''}</p>
    <div class="hero-figs">${figs.map(([b, s]) => `<div><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('')}</div>
    ${timeline(n)}${stagesBar(n)}
    <div class="row" style="margin-top:18px"><button class="btn sm" data-act="night" data-d="${d}">${esc(t('h.details'))}</button>${j.ask ? '' : `<button class="btn sm" data-act="night" data-d="${d}">${ic('plus')}${esc(t('h.note'))}</button>`}</div></section>`;
}
function heroTonight(asCard = false) {
  const x = M.tn, wd = x.date, eve = E.addDays(wd, -1);
  const shift = x.shift == null ? '' : x.shift >= 5 ? t('to.earlier', { m: dur(x.shift), u: clock(x.usualBed) }) : x.shift <= -5 ? t('to.later', { u: clock(x.usualBed) }) : t('to.usual');
  const sub = [t('to.sub', { aim: dur(x.aim), wake: clock(x.wake), type: t('type.' + x.type).toLowerCase() }), shift, x.extra ? t('to.extra', { m: x.extra }) : ''].filter(Boolean).join(' ');
  const sched = `<div class="sched"><div><b>${clock(x.wind)}</b><span>${esc(t('to.wind'))}</span></div><div class="key"><b>${clock(x.lights)}</b><span>${esc(t('to.lights'))}</span></div><div><b>${clock(x.wake)}</b><span>${esc(t('to.wake'))}</span></div></div>`;
  const hard = `<label class="switch" style="margin-top:18px"><span><b style="display:block;font-weight:600">${esc(t('hard.t'))}</b><span class="note">${esc(t('hard.s'))}</span></span><input type="checkbox" data-set="hard" data-d="${eve}"${S.hard[eve] ? ' checked' : ''}><span class="knob"></span></label>`;
  const capped = x.capped ? `<p class="note" style="margin-top:12px">${esc(t('to.capped', { full: clock(x.full), u: clock(x.usualBed), t: clock(x.lights) }))}</p>` : '';
  if (asCard) return card('half', `${head(t('h.tonight') + ' · ' + t('type.' + x.type), t('to.h2', { t: clock(x.lights) }))}<p class="sub">${esc(sub)}</p>${sched}${hard}${capped}`);
  return `<section class="hero"><p class="eyebrow">${esc(t('h.tonight') + ' · ' + nightLabel(wd) + ' · ' + t('type.' + x.type))}</p><h1>${rich(t('to.h1', { t: clock(x.lights) }))}</h1><p class="sub" style="max-width:620px">${esc(sub)}</p>${sched}${hard}${capped}</section>`;
}
function lastNightCard() {
  const x = judgeNight(M.end); if (!x) return '';
  return card('half', `<button class="night" data-act="night" data-d="${M.end}" style="border:0;padding:0;background:none"><span class="sc ${C.scoreBand(x.j.score)}">${x.j.score}</span><span class="d">${esc((M.end === E.morningOf() ? t('h.last') : t('h.latest')) + ' · ' + nightLabel(M.end))}</span><span class="a">${dur(x.n.a)}</span><span class="tg" style="grid-column:2/-1"><span class="g ${x.j.status}">${esc(t('st.' + x.j.status))}</span> · ${esc(verdict(x).replace(/[*~]/g, ''))}</span></button>`);
}
/* The morning question, only when it is a real question: last night fell short, was broken up, or started an hour late.
   A night on plan is never asked "what got in the way". Last night is often not imported yet (imports are weekly):
   then the card offers a note without presuming anything went wrong. */
function askCard() {
  const d = E.morningOf(), n = S.nights[d], tagged = hasTag(d);
  const done = () => card('', `<div class="affirm"><div class="ic">${ic('check')}</div><div style="flex:1"><h3>${esc(t('ask.done'))}</h3><p class="note" style="margin:0">${esc(tagWords(S.tags[d]))}${S.tags[d]?.n ? ` (${esc(S.tags[d].n)})` : ''}</p></div><button class="link" data-act="ask-open">${esc(t('common.change'))}</button></div>`);
  if (n) {
    const x = judgeNight(d); if (!x.j.ask) return '';
    if (tagged && !ui.askOpen) return done();
    return card('', `${head(nightLabel(d), t('ask.t'))}<p class="sub">${esc(t('ask.sub', { a: dur(n.a), d: dur(-x.j.delta), goal: dur(x.goal) }))}</p>${chips(d)}${tagged ? `<div class="row" style="margin-top:16px"><button class="btn sm pri" data-act="ask-done">${esc(t('common.done'))}</button></div>` : ''}`);
  }
  if (tagged && !ui.askOpen) return done();
  if (!ui.askOpen) return `<div class="banner"><span><b style="color:var(--text)">${esc(t('ask.pend.t'))}</b> ${esc(t('ask.pend.b'))}</span><button class="btn sm" data-act="ask-open">${ic('plus')}${esc(t('ask.pend.btn'))}</button></div>`;
  return card('', `${head(nightLabel(d), t('ask.pend.q'))}<p class="sub">${esc(t('ask.pend.sub'))}</p>${chips(d)}<div class="row" style="margin-top:16px"><button class="btn sm pri" data-act="ask-done">${esc(t('common.done'))}</button></div>`);
}
function readinessCard() {
  const r = C.readiness(S.nights, M.end, M.goalAt(M.end), M.dbt); if (!r) return '';
  const age = E.diffDays(E.morningOf(), M.end);
  const why = r.why.map(k => t('rd.why.' + k, { avg3: dur(r.avg3 ?? r.last), d: dur(Math.max(0, M.goalAt(M.end) - r.last)) }));
  const body = r.level === 'go' ? t('rd.go.b', { avg3: dur(r.avg3 ?? r.last) }) : why.join(' ');
  return card('third', `<p class="eyebrow">${esc(t('rd.eyebrow'))}</p><div class="ready ${r.level}"><div class="lamp">${ic('bolt')}</div><div><h2 style="margin:0">${rich(t('rd.' + r.level + '.t'))}</h2></div></div><p class="sub" style="margin-top:14px">${esc(body)}</p>${r.level !== 'go' ? `<p class="note">${esc(t('rd.nap'))}</p>` : ''}${age > 1 ? `<p class="note">${esc(t('rd.stale', { d: day(M.end) }))}</p>` : ''}`);
}
function glideCard(cls = 'two3') {
  const g = M.g, tr = C.trend(S.nights, M.end), need = M.need;
  const paceSeg = seg('pace', Object.keys(C.PACES).map(k => [k, t('pace.' + k)]), S.plan.pace, t('ps.pace'));
  if (!g.started) {
    const level = g.level;
    const lead = level == null ? t('gl.leadNone') : g.goal >= need && level >= need ? t('gl.atNeed', { level: dur(level), need: dur(need) }) : t('gl.lead', { level: dur(level), goal: dur(g.goal), pace: g.pace, need: dur(need), eta: g.eta });
    return card(cls, `${head(t('gl.eyebrow'), t('gl.t0'))}<p class="sub">${esc(lead)}</p>${level != null ? track(level, g.goal, need, tr && tr.n7 ? tr.avg7 : null) : ''}<div class="row" style="margin-top:6px">${paceSeg}</div><div class="row" style="margin-top:16px"><button class="btn pri" data-act="plan-start"${startLevel() == null ? ' disabled' : ''}>${esc(t('gl.start'))}</button></div>${howGlide()}`);
  }
  const w = g.week, done = g.weeks.filter(x => x.status !== 'now').slice(-11);
  const sofar = w.n ? t('gl.sofar', { n: w.n, avg: dur(w.avg), left: w.daysLeft }) : t('gl.sofar0', { left: w.daysLeft });
  return card(cls, `${head(t('gl.eyebrow') + ' · ' + t('gl.weekN', { k: w.k + 1 }), t('gl.t', { goal: dur(w.goal) }))}<p class="sub">${esc(sofar)} ${esc(g.eta ? t('gl.eta', { need: dur(need), eta: g.eta }) : t('gl.etaDone'))}</p>
    ${track(g.level, w.goal, need, tr && tr.n7 ? tr.avg7 : null)}
    <div class="weeks" aria-label="${esc(t('gl.legend'))}">${done.map(x => `<i class="${x.status}" title="${esc(t('gl.st.' + x.status) + ' · ' + dur(x.goal) + (x.n ? ' · ' + dur(x.avg) : ''))}">${x.k + 1}</i>`).join('')}<i class="now">${w.k + 1}</i></div>
    <div class="legend"><span><i style="background:var(--ok)"></i>${esc(t('gl.st.reached'))}</span><span><i style="background:var(--amber)"></i>${esc(t('gl.st.close'))}</span><span><i style="background:var(--coral)"></i>${esc(t('gl.st.missed'))}</span><span><i style="background:var(--faint)"></i>${esc(t('gl.st.thin'))}</span></div>${howGlide()}`);
}
function track(start, goal, need, you) {
  const lo = Math.min(start, you ?? start) - 10, hi = need + 10, x = v => Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100)).toFixed(1) + '%';
  return `<div class="glide-track" role="img" aria-label="${esc(t('gl.aria', { s: dur(start), g: dur(goal), n: dur(need) }))}"><i class="fill" style="width:${x(goal)}"></i><i class="mk" style="left:${x(start)}"></i><i class="mk" style="left:${x(need)}"></i>${you != null ? `<i class="mk you" style="left:${x(you)}"></i>` : ''}
    <span class="lb t" style="left:${x(goal)}">${esc(t('gl.goalLb', { v: dur(goal) }))}</span><span class="lb b" style="left:${x(start)}">${esc(dur(start))}</span><span class="lb b" style="left:${x(need)}">${esc(t('gl.needLb', { v: dur(need) }))}</span></div>${you != null ? `<p class="note" style="margin:0 0 12px">${esc(t('gl.you', { v: dur(you) }))}</p>` : ''}`;
}
const howGlide = () => `<details><summary>${esc(t('gl.howT'))}</summary><ul>${[1, 2, 3, 4].map(i => `<li>${esc(t('gl.how' + i, { tol: C.TOL }))}</li>`).join('')}</ul></details>`;
const startLevel = () => M.end ? (C.levelBefore(S.nights, E.addDays(M.end, 1), 14, 5) ?? C.levelBefore(S.nights, E.addDays(M.end, 1), 28, 3)) : null;
function debtCard() {
  const b = M.dbt; if (!b) return '';
  const pos = Math.min(100, b.perNight / 90 * 100).toFixed(1);
  return card('half', `${head(t('debt.eyebrow'), t('debt.t', { v: dur(b.min) }), `<span class="pill ${b.band}">${esc(t('debt.' + b.band))}</span>`)}
    <div class="glide-track" style="margin:18px 4px 26px;background:linear-gradient(90deg,color-mix(in srgb,var(--mint) 45%,transparent) 0 22%,color-mix(in srgb,var(--amber) 45%,transparent) 22% 55%,color-mix(in srgb,var(--coral) 45%,transparent) 55%)"><i class="mk you" style="left:${pos}%"></i><span class="lb b" style="left:${pos}%">${esc(t('debt.per', { p: dur(b.perNight) }))}</span></div>
    <p class="sub">${esc(t('debt.b.' + b.band, { p: dur(b.perNight), need: dur(M.need), n: b.n }))}</p>`);
}
function todoCard() {
  const odd = C.irregular(S.nights, S.tags, M.end, M.goalAt, { days: 14, hard: S.hard }).filter(o => o.untagged && o.j.ask && o.d !== E.morningOf());
  if (!odd.length) return '';
  return card('half', `${head(t('todo.eyebrow'), t('todo.t', { n: odd.length }))}<p class="sub">${esc(t('todo.b'))}</p><div class="pills" style="margin:4px 0 16px">${odd.slice(0, 6).map(o => `<span class="pill ${o.kinds[0] === 'rough' ? 'rough' : o.kinds[0] === 'short' ? 'short' : 'mute'}">${esc(dfmt(o.d, { weekday: 'short', day: 'numeric' }))}</span>`).join('')}</div><button class="btn sm pri" data-act="review" data-q="${odd.map(o => o.d).join(',')}">${esc(t('todo.btn'))}${ic('arrow')}</button>`);
}
/* the evening's runway, counted back from tonight's lights-out */
let wx = null, wxTried = '';
function weather() {
  const tdy = today();
  if (!wx || wx.d !== tdy) {
    try { const c = JSON.parse(localStorage.getItem('nocturne.wx')); if (c && c.d === tdy) wx = c; } catch (e) { }
    if ((!wx || wx.d !== tdy) && wxTried !== tdy) {
      wxTried = tdy; const pl = placeGuess();
      fetch(`https://api.open-meteo.com/v1/forecast?latitude=${pl.lat}&longitude=${pl.lon}&hourly=temperature_2m&timezone=auto&forecast_days=2`).then(r => r.ok ? r.json() : null).then(j => {
        const a = j && windowAdvice(j.hourly, tdy); if (!a) return;
        wx = { d: tdy, ...a, place: pl.name }; try { localStorage.setItem('nocturne.wx', JSON.stringify(wx)); } catch (e) { }
        if (S.ui.tab === 'tonight' && !$('#sheet').open) render();
      }).catch(() => { });
    }
  }
  return wx && wx.d === tdy ? wx : null;
}
function runwayCard() {
  const x = M.tn, w = weather();
  const rows = [['coffee', 'caffeine', x.caffeine], ['meal', 'meal', x.meal], ['phone', 'screens', x.screens], ['bulb', 'wind', x.wind], ['moon', 'lights', x.lights]];
  let li = rows.map(([i, k, m]) => `<li><span class="ic">${ic(i)}</span><span>${esc(t('ev.' + k))}<small>${esc(t('ev.' + k + 'S'))}</small></span><b>${clock(m)}</b></li>`).join('');
  if (w) li += `<li><span class="ic">${ic('window')}</span><span>${esc(t('win.' + w.k + '.t', { min: w.min }))}<small>${esc(t('win.' + w.k + '.b', { min: w.min, eve: w.eve }))} ${esc(t('win.src', { p: w.place || '' }))}</small></span><b>${w.min}°</b></li>`;
  return card('half', `${head(t('ev.eyebrow'), t('ev.t'))}<ul class="checklist">${li}</ul>`);
}
function ifThenCard() {
  const pt = C.patterns(S.nights, S.tags, M.end); const top = pt && pt.causes[0];
  if (!top || top.perWeek < 20) return '';
  const tdy = today(), streak = ifThenStreak(S.ifthen, tdy, E.addDays);
  return card('half', `${head(t('ift.eyebrow'), t('ift.h'))}<p class="sub">${esc(t('ift.why', { c: t('cause.' + top.c), m: dur(-top.impact), w: dur(top.perWeek) }))}</p><p style="font:600 18px/1.4 var(--sans);letter-spacing:-.015em;margin:14px 0 16px">${esc(t('ift.' + top.c))}</p><label class="switch"><span>${esc(t('ift.done'))}</span><input type="checkbox" data-set="ifthen"${S.ifthen && S.ifthen[tdy] ? ' checked' : ''}><span class="knob"></span></label>${streak > 1 ? `<p class="note" style="margin-top:10px">${esc(t('ift.streak', { n: streak }))}</p>` : ''}`);
}
function renderTonight() {
  if (!M.end) return intro();
  const out = [demoBanner(), syncAsk()];
  if (isEvening()) out.push(heroTonight(), runwayCard(), lastNightCard(), askCard(), ifThenCard(), glideCard('two3'), readinessCard(), debtCard(), todoCard());
  else out.push(heroNight(), askCard(), glideCard('two3'), readinessCard(), heroTonight(true), runwayCard(), ifThenCard(), debtCard(), todoCard());
  return out.filter(Boolean).join('');
}

/* ---------- Trends ---------- */
function ewmaSeries(dates) {
  const out = {}; let ew = null, prev = null;
  for (let d = E.addDays(dates[0], -42); d <= dates[dates.length - 1]; d = E.addDays(d, 1)) { const n = S.nights[d]; if (n) { ew = ew == null ? n.a : ew + (1 - 0.5 ** (E.diffDays(d, prev) / 7)) * (n.a - ew); prev = d; } out[d] = ew; }
  return dates.map(d => out[d]);
}
function renderTrends() {
  if (!M.end) return needData();
  const span = SPANS.includes(S.ui.span) ? S.ui.span : 28, dates = E.range(M.end, span), ds = dates.filter(d => S.nights[d]);
  const prev = E.range(E.addDays(M.end, -span), span).filter(d => S.nights[d]);
  const avg = E.mean(ds.map(d => S.nights[d].a)), pavg = prev.length >= 3 ? E.mean(prev.map(d => S.nights[d].a)) : null;
  const ew = ewmaSeries(dates), reg = E.sri(S.nights, dates), sri = reg.pairs >= 4 ? Math.round(reg.value) : null;
  const goals = Object.fromEntries(ds.map(d => [d, M.goalAt(d)]));
  const hits = ds.filter(d => S.nights[d].a - goals[d] > -C.TOL).length;
  const dl = pavg == null ? '' : `<span class="delta ${avg - pavg >= 5 ? 'up' : avg - pavg <= -5 ? 'down' : 'flat'}">${signed(avg - pavg)}</span> `;
  const sriBand = sri == null ? '' : sri < E.SRI_REF[0] ? 'low' : sri < E.SRI_REF[1] ? 'mid' : 'high';
  let h = `<section><p class="eyebrow">${esc(t('tr.eyebrow', { n: ds.length, of: dates.length }))}</p><h1>${rich(t('tr.h1'))}</h1><div class="row" style="justify-content:space-between"><span class="sub">${esc(day(dates[0]))} – ${esc(day(M.end))}</span>${seg('span', SPANS.map(n => [n, t('span.' + n)]), span, t('span.aria'))}</div></section>`;
  h += `<div class="stats">
    <div class="stat"><span class="k">${esc(t('st.avg'))}</span><b>${durBig(avg)}</b><span class="s">${dl}${esc(pavg == null ? t('st.avgS0') : t('st.avgS', { v: dur(pavg) }))}</span></div>
    <div class="stat"><span class="k">${esc(t('st.trend'))}</span><b>${durBig(ew[ew.length - 1] ?? avg)}</b><span class="s">${esc(t('st.trendS'))}</span></div>
    <div class="stat"><span class="k">${esc(t('st.goal'))}</span><b><span data-count="${Math.round(hits / ds.length * 100)}">${Math.round(hits / ds.length * 100)}</span><small>%</small></b><span class="s">${esc(t('st.goalS', { h: hits, n: ds.length }))}</span></div>
    <div class="stat"><span class="k">${esc(t('st.sri'))}</span><b>${sri != null ? `<span data-count="${sri}">${sri}</span><small>/100</small>` : '–'}</b><span class="s">${esc(sri != null ? t('st.sri.' + sriBand) : t('st.sriNone'))}</span></div></div>`;
  // night by night (or week by week over a year)
  let rows, line, weekly = span > 90;
  /* a new user: the charts start at the first night rather than showing weeks of nothing */
  const first = Math.max(0, Math.min(dates.findIndex(d => S.nights[d]), dates.length - 7)), cd = dates.slice(first);
  if (!weekly) {
    rows = cd.map(d => { const n = S.nights[d], goal = goals[d] ?? M.goalAt(d); return { d, a: n ? n.a : null, goal, status: n ? statusOf(n.a, goal) : '', tap: true, title: n ? `${day(d)} · ${dur(n.a)}` : '' }; });
    line = ew.slice(first);
  } else {
    rows = []; line = [];
    for (let k = Math.floor(span / 7) - 1; k >= 0; k--) {
      const wk = E.range(E.addDays(M.end, -7 * k), 7), xs = wk.filter(d => S.nights[d]), goal = E.mean(wk.map(d => M.goalAt(d)));
      const a = xs.length ? E.mean(xs.map(d => S.nights[d].a)) : null;
      rows.push({ d: wk[0], a, goal, status: a == null ? '' : statusOf(a, goal) }); line.push(ew[dates.indexOf(wk[6])] ?? null);
    }
    const fw = Math.max(0, Math.min(rows.findIndex(r => r.a != null), rows.length - 8));
    rows = rows.slice(fw); line = line.slice(fw);
  }
  const leg = `<div class="legend"><span><i style="background:var(--ok)"></i>${esc(t('st.ahead'))}</span><span><i style="background:var(--on)"></i>${esc(t('st.on'))}</span><span><i style="background:var(--short)"></i>${esc(t('st.short'))}</span><span><i style="background:var(--rough)"></i>${esc(t('st.rough'))}</span><span><i class="l" style="background:var(--grad)"></i>${esc(t('leg.trend'))}</span><span><i class="l" style="background:var(--text)"></i>${esc(t('leg.goal'))}</span><span style="color:var(--text-2)"><i class="d"></i>${esc(t('leg.need'))}</span></div>`;
  h += card('', `${head(t(weekly ? 'ch.dur.eyebrowW' : 'ch.dur.eyebrow'), t('ch.dur.t'))}<p class="note">${esc(t(weekly ? 'ch.dur.sW' : 'ch.dur.s'))}</p>${durationChart({ rows, line, need: M.need, width: cw(), lang: loc(), weekly, fmt: { dur }, labels: { aria: t('ch.dur.t'), need: t('leg.needV', { v: dur(M.need) }) } })}${leg}`);
  // rhythm
  const shown = cd.slice(-Math.min(span, 28)), tm = E.timing(S.nights, dates, S.off), onSd = E.sd(ds.map(d => S.nights[d].on));
  h += card('half', `${head(t('ch.rh.eyebrow'), t('ch.rh.t', { on: clock(tm.onMed), off: clock(tm.offMed) }))}<p class="note">${esc(t('ch.rh.s'))}</p>${actogram({ nights: S.nights, dates: shown, width: cw(true), lang: loc(), band: M.tn ? { from: M.tn.lights, to: M.tn.wake } : null, label: t('ch.rh.t', { on: clock(tm.onMed), off: clock(tm.offMed) }) })}
    <div class="legend"><span><i style="background:var(--violet)"></i>${esc(t('leg.asleep'))}</span><span><i style="background:color-mix(in srgb,var(--text) 14%,transparent)"></i>${esc(t('leg.bed'))}</span>${M.tn ? `<span><i style="background:color-mix(in srgb,var(--mint) 30%,transparent)"></i>${esc(t('leg.plan', { a: clock(M.tn.lights), b: clock(M.tn.wake) }))}</span>` : ''}</div>
    <p class="note" style="margin-top:12px">${esc(t('ch.rh.n', { sd: Math.round(onSd ?? 0), late: tm.late, n: tm.n }))}${tm.jetlag != null ? ' ' + esc(t('ch.rh.jl', { v: dur(Math.abs(tm.jetlag)) })) : ''}</p>`);
  // the week
  const pt = C.patterns(S.nights, S.tags, M.end, Math.max(56, Math.min(span, 112)));
  if (pt) {
    const wk = pt.week.filter(x => x.a != null), lo = wk.reduce((p, c) => !p || c.a < p.a ? c : p, null), hi = wk.reduce((p, c) => !p || c.a > p.a ? c : p, null);
    h += card('half', `${head(t('ch.wk.eyebrow', { w: Math.round(pt.days / 7) }), t('ch.wk.t'))}<p class="note">${esc(t('ch.wk.s'))}</p>${weekChart({ week: pt.week, width: cw(true), names: WD(), goal: M.goalAt(M.end), fmt: { short }, label: t('ch.wk.t') })}${lo && hi && hi.a - lo.a >= 20 ? `<p class="note" style="margin-top:10px">${esc(t('ch.wk.n', { lo: WD()[lo.wd], la: dur(lo.a), hi: WD()[hi.wd], ha: dur(hi.a), d: dur(hi.a - lo.a) }))}</p>` : ''}`);
    // what costs sleep
    const costs = pt.causes.filter(c => c.impact < -5), max = Math.max(1, ...costs.map(c => c.perWeek));
    h += card('half', `${head(t('ch.cost.eyebrow', { w: Math.round(pt.days / 7) }), t('ch.cost.t'))}<p class="note">${esc(t('ch.cost.s', { a: dur(pt.refA), n: pt.refN }))}</p>${costs.length ? `<div class="costs" style="margin-top:14px">${costs.map(c => `<div class="cost"><div class="top"><span>${esc(t('cause.' + c.c))}</span><b>${esc(t('cost.week', { w: dur(c.perWeek) }))}</b></div><div class="bar"><i style="width:${(c.perWeek / max * 100).toFixed(1)}%"></i></div><small>${esc(t('cost.line', { impact: dur(-c.impact), n: c.n }))}${c.delay >= 15 ? ' · ' + esc(t('cost.delay', { m: dur(c.delay) })) : ''}</small></div>`).join('')}</div>` : `<p class="sub" style="margin-top:12px">${esc(t('cost.none'))}</p>`}${pt.tagged < pt.n / 3 ? `<p class="note" style="margin-top:12px">${esc(t('cost.few', { t: pt.tagged, n: pt.n }))}</p>` : ''}`);
  }
  // nights that stood out
  const odd = C.irregular(S.nights, S.tags, M.end, M.goalAt, { days: Math.min(span, 28), hard: S.hard });
  h += card('half', `${head(t('odd.eyebrow', { n: Math.min(span, 28) }), t('odd.t'))}${odd.length ? `<ul class="odd">${odd.slice(0, 10).map(o => { const n = S.nights[o.d]; return `<li><button data-act="night" data-d="${o.d}"><span class="d">${esc(nightLabel(o.d))}</span><span class="a g ${o.j.status}">${dur(n.a)}</span><span class="r">${o.kinds.map(k => `<span class="pill ${k === 'rough' || k === 'short' ? k : 'mute'}">${esc(t('kind.' + k))}</span>`).join('')}<span>${o.reasons.length ? esc(o.reasons.map(r => t(r)).join(' · ')) : o.j.ask ? `<span style="color:var(--amber)">${esc(t('odd.add'))}</span>` : ''}</span></span></button></li>`; }).join('')}</ul>` : `<div class="affirm" style="margin-top:8px"><div class="ic">${ic('check')}</div><p class="sub" style="margin:0">${esc(t('odd.none'))}</p></div>`}`);
  // stages
  const st = ds.filter(d => S.nights[d].d);
  if (st.length >= 3) {
    const sumD = [0, 0, 0], aw = E.mean(st.map(d => S.nights[d].w)); st.forEach(d => S.nights[d].d.forEach((v, i) => sumD[i] += v));
    const fake = { d: sumD.map(v => v / st.length), w: aw }, tot = fake.d.reduce((a, b) => a + b, 0);
    h += card('half', `${head(t('stg.eyebrow', { n: st.length }), t('stg.t'))}${stagesBar(fake)}<p class="note" style="margin-top:12px">${esc(t('stg.s', { deep: Math.round(fake.d[1] / tot * 100), rem: Math.round(fake.d[2] / tot * 100) }))}</p>`);
  }
  return h;
}

/* ---------- Journal ---------- */
const mondayOf = d => E.addDays(d, -((new Date(E.toMs(d)).getUTCDay() + 6) % 7));
function renderJournal() {
  if (!M.end) return needData();
  const all = [...new Set([...Object.keys(S.nights), ...Object.keys(S.tags).filter(hasTag)])].sort().reverse();
  const weeks = []; for (const d of all) { const m = mondayOf(d); let w = weeks[weeks.length - 1]; if (!w || w.m !== m) weeks.push(w = { m, ds: [] }); w.ds.push(d); }
  const todo = Object.keys(S.nights).filter(d => d >= E.addDays(M.end, -27) && !hasTag(d) && judgeNight(d).j.ask).length;
  let h = `<section><p class="eyebrow">${esc(t('j.eyebrow', { n: Object.keys(S.nights).length }))}</p><h1>${rich(t('j.h1'))}</h1><p class="sub">${esc(todo ? t('j.sub', { u: todo }) : t('j.sub0'))}</p></section><section>`;
  for (const w of weeks.slice(0, ui.shown)) {
    const ns = w.ds.filter(d => S.nights[d]), avg = E.mean(ns.map(d => S.nights[d].a)), goal = ns.length ? E.mean(ns.map(d => M.goalAt(d))) : null;
    h += `<div class="wk"><div class="wk-h"><b>${esc(t('j.week', { d: dfmt(w.m, { day: 'numeric', month: 'short' }) }))}</b><span>${ns.length ? esc(t('j.weekAvg', { a: dur(avg), g: dur(goal) })) : ''}</span></div><ul class="nights">`;
    for (const d of w.ds) {
      const x = judgeNight(d), tg = S.tags[d];
      if (!x) { h += `<li><button class="night" data-act="night" data-d="${d}"><span class="sc none">–</span><span class="d">${esc(nightLabel(d))}</span><span class="a">–</span><span class="tg">${esc(t('j.waiting'))}${hasTag(d) ? ' · ' + esc(tagWords(tg)) : ''}</span></button></li>`; continue; }
      const n = x.n, L = -240, R = 720, p = m => Math.max(0, Math.min(100, (m - L) / (R - L) * 100)).toFixed(1);
      const tagTxt = hasTag(d) ? esc(tagWords(tg)) + (tg.n ? ` (${esc(tg.n)})` : '') : x.j.ask ? `<span style="color:var(--amber)">${esc(t('j.tag'))}</span>` : '';
      h += `<li><button class="night" data-act="night" data-d="${d}"><span class="sc ${C.scoreBand(x.j.score)}">${x.j.score}</span><span class="d">${esc(nightLabel(d))}</span><span class="a">${dur(n.a)}</span><span class="mini" aria-hidden="true"><i style="left:${p(n.on)}%;width:${(p(n.off) - p(n.on)).toFixed(1)}%"></i></span><span class="g ${x.j.status}">${signed(x.j.delta)}</span>${tagTxt ? `<span class="tg">${tagTxt}</span>` : ''}</button></li>`;
    }
    h += '</ul></div>';
  }
  if (weeks.length > ui.shown) h += `<div class="row" style="margin-top:18px;justify-content:center"><button class="btn sm" data-act="more">${esc(t('j.more'))}</button></div>`;
  return h + '</section>';
}
function nightSheet(d) {
  const x = judgeNight(d);
  let h = sheetHead(nightLabel(d));
  if (x) {
    const n = x.n, j = x.j, fl = flagLines(x);
    h += `<div class="row" style="gap:16px;align-items:center;flex-wrap:nowrap">${ring(j.score, t('score'), 'sm')}<div><div class="big" style="font-size:56px">${durBig(n.a)}</div><div class="pills" style="margin-top:8px"><span class="pill ${j.status}">${esc(t('st.' + j.status))}</span>${flagPills(x)}</div></div></div>`;
    h += `<p class="sub" style="margin-top:14px">${rich(verdict(x))}${fl.length ? ' ' + esc(fl.join(' ')) : ''}</p>${timeline(n)}${stagesBar(n)}`;
    const rows = [[t('n.clock'), `${clock(n.on)} → ${clock(n.off)}`], [t('n.inbed'), dur(n.b) + (n.m ? '' : ' *')], [t('n.awake'), dur(n.w)], [t('n.eff'), Math.round(n.a / n.b * 100) + ' %'], [t('n.goal'), dur(x.goal)]];
    if (n.n) rows.push([t('n.naps'), dur(n.n)]);
    if (S.hard[E.addDays(d, -1)]) rows.push([t('n.hard'), t('n.yes')]);
    if (n.src) rows.push([t('n.src'), n.src]);
    if (n.z) rows.push([t('n.zone'), n.z]);
    h += `<dl class="kv" style="margin-top:18px">${rows.map(r => `<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl><p class="note" style="margin-top:12px">${esc(t('n.parts', j.parts))}${n.m ? '' : ' * ' + esc(t('n.noBed'))}</p>`;
    h += `<h3 style="margin-top:20px">${esc(t(j.ask ? 'n.ask' : 'n.note'))}</h3>`;
  } else h += `<p class="sub">${esc(t('n.none'))}</p><h3 style="margin-top:16px">${esc(t('n.note'))}</h3>`;
  h += chips(d);
  const rest = ui.queue.filter(q => q !== d);
  h += `<div class="row" style="margin-top:20px">${rest.length ? `<button class="btn pri" data-act="queue-next" data-d="${d}">${esc(t('n.next', { n: rest.length }))}${ic('arrow')}</button>` : `<button class="btn pri" data-act="close">${esc(t('common.done'))}</button>`}</div>`;
  sheet(h); ui.sheetNight = d;
}

/* ---------- Coach ---------- */
const SOURCES = [
  ['Kitamura et al., Sci Rep 2016', 'https://doi.org/10.1038/srep35812'],
  ['Van Dongen et al., Sleep 2003', 'https://doi.org/10.1093/sleep/26.2.117'],
  ['Mah et al., Sleep 2011', 'https://doi.org/10.5665/SLEEP.1132'],
  ['Sargent et al., Int J Sports Physiol Perform 2021', 'https://doi.org/10.1123/ijspp.2020-0896'],
  ['Walsh et al., Br J Sports Med 2021', 'https://doi.org/10.1136/bjsports-2020-102025'],
  ['Lastella et al., Nat Sci Sleep 2021', 'https://doi.org/10.2147/NSS.S315556'],
  ['Drake et al., J Clin Sleep Med 2013', 'https://doi.org/10.5664/jcsm.3170'],
  ['Phillips et al., Sci Rep 2017', 'https://doi.org/10.1038/s41598-017-03171-4'],
  ['Windred et al., Sleep 2024', 'https://doi.org/10.1093/sleep/zsad253'],
  ['Leproult & Van Cauter, JAMA 2011', 'https://doi.org/10.1001/jama.2011.710'],
  ['Nikbakhtian et al., Eur Heart J Digit Health 2021', 'https://doi.org/10.1093/ehjdh/ztab088']
];
const INS_ICON = { trendUp: 'up', trendDown: 'down', trendFlat: 'flat', needLow: 'target', sriLow: 'wave', sriMid: 'wave', sriHigh: 'wave', onsetWide: 'clock', onsetTight: 'clock', jetlag: 'globe', lateAthlete: 'moon', effLow: 'bed', effGood: 'bed', week_reached: 'check', week_close: 'target', week_missed: 'target', week_thin: 'target' };
function insightHTML(it) {
  const v = {
    v: it.v, a28: it.a28 != null ? dur(it.a28) : '', p28: it.p28 != null ? dur(it.p28) : '', d: dur(Math.abs(it.v || 0)), need: dur(M.need), sug: dur(it.v || 0),
    load: t('act.' + M.load).toLowerCase(), q1: E.SRI_REF[0], q2: E.SRI_REF[1], med: it.med != null ? clock(it.med) : '',
    cause: it.cause ? t('cause.' + it.cause).toLowerCase() : '', impact: dur(it.impact || 0), perWeek: dur(it.perWeek || 0), n: it.n, goal: it.goal != null ? dur(it.goal) : '', avg: it.avg != null ? dur(it.avg) : ''
  };
  const key = it.k === 'jetlag' && it.v < 0 ? 'jetlagNeg' : (it.k.startsWith('trend') && it.p28 == null ? it.k + 'S' : it.k);
  const go = it.k === 'needLow' ? `<button class="btn sm go" data-act="need-use" data-v="${it.v}">${esc(t('co.useNeed', { v: dur(it.v) }))}</button>`
    : it.k === 'cause' ? `<button class="btn sm go" data-act="tab" data-tab="tonight">${esc(t('co.goIfThen'))}${ic('arrow')}</button>`
    : it.k === 'trendDown' ? `<button class="btn sm go" data-act="tab" data-tab="trends">${esc(t('co.goTrends'))}${ic('arrow')}</button>` : '';
  return `<li class="insight l${it.level}"><span class="ic">${ic(it.k === 'cause' ? it.cause : INS_ICON[it.k] || 'coach')}</span><div><h3>${rich(t('in.' + key + '.t', v))}</h3><p>${esc(t('in.' + key + '.b', v))}</p>${go}</div></li>`;
}
function medianWake(type) {
  const ns = E.range(M.end, 28).filter(d => S.nights[d] && E.dayType(d, S.off) === type).map(d => S.nights[d].off);
  return ns.length ? C.round5(E.median(ns)) : type === 'work' ? 420 : 480;
}
function renderCoach() {
  if (!M.end) return needData();
  const ins = C.insights({ nights: S.nights, tags: S.tags, end: M.end, need: M.need, load: M.load, plan: S.plan, g: M.g, off: S.off });
  const top = ins && ins.items.filter(x => x.level === 2).length;
  let h = `<section><p class="eyebrow">${esc(t('co.eyebrow', { to: day(M.end) }))}</p><h1>${rich(t('co.h1'))}</h1><p class="sub">${esc(!ins ? t('co.few') : top ? t('co.sub2', { n: top }) : t('co.sub0'))}</p></section>`;
  if (ins) h += `<ul class="insights">${ins.items.map(insightHTML).join('')}</ul>`;
  // training load and need
  const fl = M.fl, sug = C.NEEDS[M.load];
  const loads = C.LOADS.map(k => [k, t('act.' + k)]).concat(fl ? [['forge', t('act.forge')]] : []);
  h += card('half', `${head(t('ld.eyebrow'), t('ld.t'))}<p class="sub">${esc(t('ld.s'))}</p>${seg('activity', loads, S.activity, t('ld.t'))}<p class="note" style="margin-top:12px">${S.activity === 'forge' && fl ? esc(t('act.forge.d', { h: String(fl.hours).replace('.', lang() === 'fr' ? ',' : '.'), l: t('act.' + fl.load).toLowerCase() })) + ' ' : ''}${esc(t('act.' + M.load + '.d', { h: C.LOAD_HOURS[M.load] }))}</p>`);
  h += card('half', `${head(t('need.eyebrow2'), t('need.t'))}<label class="field"><span>${esc(t('need.f'))}<b>${dur(S.target)}</b></span><input type="range" data-set="target" min="420" max="600" step="15" value="${S.target}" style="--p:${((S.target - 420) / 180 * 100).toFixed(0)}%"></label><p class="note" style="margin-top:8px">${esc(t('need.sug', { v: dur(sug), l: t('act.' + M.load).toLowerCase() }))}${S.target !== sug ? ` <button class="link" data-act="need-use" data-v="${sug}">${esc(t('co.useNeed', { v: dur(sug) }))}</button>` : ''}</p><details><summary>${esc(t('need.howT'))}</summary><p>${esc(t('need.how1'))}</p><p>${esc(t('need.how2'))}</p></details>`);
  // plan settings
  const g = M.g;
  h += card('half', `${head(t('ps.eyebrow'), t('ps.t'))}${g.started ? `<p class="sub">${esc(t('ps.started', { d: day(g.start), v: dur(g.level) }))}</p>` : `<p class="sub">${esc(t('ps.notStarted'))}</p>`}
    <div class="field"><span>${esc(t('ps.pace'))}</span>${seg('pace', Object.keys(C.PACES).map(k => [k, t('pace.' + k)]), S.plan.pace, t('ps.pace'))}</div>
    ${E.TYPES.map(k => `<label class="field"><span>${esc(t('ps.wake.' + k))}</span><input type="time" data-plan="wake" data-type="${k}" value="${clock(S.plan.wake[k] ?? medianWake(k))}" step="300"></label>`).join('')}
    <label class="field"><span>${esc(t('ps.wind'))}</span><select data-plan="wind">${[30, 45, 60, 90].map(v => `<option value="${v}"${S.plan.wind === v ? ' selected' : ''}>${v} min</option>`).join('')}</select></label>
    <p class="note" style="margin-top:12px">${esc(t('ps.wakeNote'))}</p>
    <div class="row" style="margin-top:14px">${g.started ? `<button class="btn sm" data-act="plan-start">${esc(t('ps.restart'))}</button><button class="btn sm" data-act="plan-stop">${esc(t('ps.stop'))}</button>` : `<button class="btn sm pri" data-act="plan-start"${startLevel() == null ? ' disabled' : ''}>${esc(t('gl.start'))}</button>`}</div>`);
  const offs = [...S.off].sort((x, y) => y.a.localeCompare(x.a));
  h += card('half', `${head(t('off.eyebrow'), t('off.t'))}<p class="sub">${esc(t('off.s'))}</p>${offs.length ? `<dl class="kv">${offs.map(r => `<dt>${esc(day(r.a))} → ${esc(day(r.b))}</dt><dd><button class="link" data-act="off-del" data-a="${r.a}" data-b="${r.b}">${esc(t('off.del'))}</button></dd>`).join('')}</dl>` : `<p class="note">${esc(t('off.none'))}</p>`}
    <div class="row" style="align-items:flex-end"><label class="field" style="flex:1 1 120px;min-width:0"><span>${esc(t('off.from'))}</span><input type="date" id="offA"></label><label class="field" style="flex:1 1 120px;min-width:0"><span>${esc(t('off.to'))}</span><input type="date" id="offB"></label><button class="btn sm" data-act="off-add">${esc(t('off.add'))}</button></div>`);
  // playbook
  h += card('', `${head(t('pb.eyebrow'), t('pb.t'))}${['gradual', 'extension', 'naps', 'caffeine', 'regularity', 'midnight', 'testo'].map(k => `<details><summary>${esc(t('pb.' + k + '.t'))}</summary><p>${esc(t('pb.' + k + '.1'))}</p><p>${esc(t('pb.' + k + '.2'))}</p></details>`).join('')}
    <details><summary>${esc(t('pb.src'))}</summary><ul class="src">${SOURCES.map(([n, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(n)}</a></li>`).join('')}</ul><p>${esc(t('pb.srcNote'))}</p></details>`);
  return h;
}

/* ---------- Settings ---------- */
function renderSettings() {
  const im = S.imp, cloud = !!window.Cloud && window.Cloud.configured(), choice = syncChoice();
  let h = `<section><p class="eyebrow">Nocturne</p><h1>${rich(t('set.h1'))}</h1></section>`;
  h += card('half', `${head(t('set.dataEyebrow'), t('imp.T'))}<p class="sub">${esc(im ? t('imp.last', { d: dfmt(im.at.slice(0, 10), { day: 'numeric', month: 'long' }), n: im.n, first: day(im.first), last: day(im.last) }) : t('imp.never'))}</p><p class="note">${esc(t('imp.again'))}</p><div class="row" style="margin-top:12px"><button class="btn pri" data-act="import-open">${esc(t('imp.cta'))}</button></div>`);
  h += card('half', `${head(t('set.lookEyebrow'), t('set.lookT'))}<label class="field"><span>${esc(t('set.lang'))}</span><select data-set="lang"><option value="en"${S.lang === 'en' ? ' selected' : ''}>English</option><option value="fr"${S.lang === 'fr' ? ' selected' : ''}>Français</option></select></label><label class="field"><span>${esc(t('set.theme'))}</span><select data-set="theme"><option value="night"${S.theme === 'night' ? ' selected' : ''}>${esc(t('set.night'))}</option><option value="day"${S.theme === 'day' ? ' selected' : ''}>${esc(t('set.day'))}</option></select></label><p class="note" style="margin-top:12px">${esc(t('set.late'))}</p>`);
  if (cloud) h += card('half', `${head(t('set.syncEyebrow'), t('sync.T'))}<p class="sub">${esc(t('sync.lead'))}</p><label class="switch"><span>${esc(t('sync.consent'))}</span><input type="checkbox" data-set="sync"${choice === '1' ? ' checked' : ''}><span class="knob"></span></label><p class="note" id="syncStatus" style="margin-top:12px">${esc(ui.session ? t('sync.on', { e: ui.session }) : t('sync.off'))}${choice === '1' && ui.cloudMsg ? ' · ' + esc(ui.cloudMsg) : ''}</p><div class="row"><button class="btn sm" data-act="signin"${choice === '1' ? '' : ' disabled'}>${esc(ui.session ? t('sync.account') : t('sync.signIn'))}</button>${ui.session ? '' : `<button class="btn sm" data-act="signup"${choice === '1' ? '' : ' disabled'}>${esc(t('sync.signUp'))}</button>`}</div>`);
  h += card('half', `${head(t('set.dataEyebrow'), t('set.dataT'))}<div class="row"><button class="btn sm" data-act="backup">${esc(t('set.backup'))}</button><label class="btn sm pick">${esc(t('set.restore'))}<input type="file" data-file="backup" hidden></label>${S.demo ? `<button class="btn sm" data-act="demo-off">${esc(t('demo.off'))}</button>` : Object.keys(S.nights).length ? '' : `<button class="btn sm" data-act="demo">${esc(t('in0.demo'))}</button>`}<button class="btn sm" data-act="wipe" style="color:var(--coral)">${esc(t('set.wipe'))}</button></div><p class="note" style="margin-top:12px">${esc(t('set.dataNote'))}</p>`);
  h += card('', `${head(t('set.aboutEyebrow'), t('about.T'))}<p class="note">${esc(t('about.1'))}</p><p class="note">${esc(t('about.2'))}</p><p class="note">${esc(t('about.4'))}</p><p class="note">${esc(t('about.3'))}</p>`);
  return h;
}

/* ---------- import ---------- */
/* The picker is a real file input inside a label, placed inside the sheet. A hidden input elsewhere on the page,
   opened from code, does not open on an iPhone while a sheet is up (everything outside the sheet is inert).
   No "accept" filter either: iOS greys out files it cannot match to a type, and the content is checked anyway. */
const pickBtn = () => `<label class="btn pri pick">${esc(t('imp.pick'))}<input type="file" data-file="health" hidden></label>`;
const NOPLAN = { start: null, l0: null };
function importSheet() {
  sheet(`${sheetHead(t('imp.T'))}<ol class="steps">${[1, 2, 3, 4].map(i => `<li>${esc(t('imp.how' + i))}</li>`).join('')}</ol><p class="note">${esc(t('imp.private'))} ${esc(t('imp.again'))}</p><p class="err" id="impErr"></p><div class="row">${pickBtn()}</div>`);
}
async function runImport(file) {
  if (ui.busy) return; ui.busy = true; ui.impAt = 0;
  sheet(`<h2>${esc(t('imp.reading'))}</h2><p class="sub" id="impMsg">${esc(file.name)} · ${(file.size / 1048576).toFixed(file.size > 1e7 ? 0 : 1)} MB</p><progress id="impBar" max="1" value="0"></progress><p class="note" id="impCount" style="margin-top:10px">${esc(t('imp.keepOpen'))}</p>`);
  let lock = null; try { lock = await navigator.wakeLock?.request('screen'); } catch (e) { }
  try {
    const bar = $('#impBar'), cnt = $('#impCount');
    const res = await readHealthFile(file, { since: sinceDate(today()), onProgress: (p, n) => { ui.impAt = p; bar.value = p; cnt.textContent = t('imp.progress', { p: Math.round(p * 100), n: n.toLocaleString(loc()) }); } });
    if (S.demo) { S.nights = {}; S.tags = {}; S.hard = {}; S.plan = { ...S.plan, ...NOPLAN }; S.demo = false; }
    const m = mergeNights(S.nights, res.nights); S.nights = m.nights;
    S.imp = { at: new Date().toISOString(), n: res.stats.n, first: res.stats.first, last: res.stats.last, added: m.added, updated: m.updated, bedOnly: res.stats.bedOnly };
    save(true); ui.animate = true; render();
    const src = Object.entries(res.stats.sources).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} (${v})`).join(', ');
    sheet(`<h2>${esc(t('imp.doneT', { n: m.added }))}</h2><dl class="kv"><dt>${esc(t('imp.rFound'))}</dt><dd>${res.stats.n}</dd><dt>${esc(t('imp.rRange'))}</dt><dd>${esc(day(res.stats.first))} → ${esc(day(res.stats.last))}</dd><dt>${esc(t('imp.rNew'))}</dt><dd>${m.added}</dd><dt>${esc(t('imp.rUpd'))}</dt><dd>${m.updated}</dd><dt>${esc(t('imp.rSame'))}</dt><dd>${m.same}</dd>${res.stats.bedOnly ? `<dt>${esc(t('imp.rBedOnly'))}</dt><dd>${res.stats.bedOnly}</dd>` : ''}</dl><p class="note" style="margin-top:12px">${esc(t('imp.rSrc', { s: src }))}</p><div class="row" style="margin-top:16px"><button class="btn pri" data-act="close">${esc(t('common.done'))}</button></div>`);
  } catch (e) {
    console.warn(e);
    const detail = e.code ? '' : `${file.name} · ${(file.size / 1048576).toFixed(1)} MB · ${Math.round((ui.impAt || 0) * 100)} % · ${e.name || 'Error'}: ${e.message || e}`;
    sheet(`${sheetHead(t('imp.failT'))}<p class="sub">${esc(e.code === 'noExport' ? t('imp.errZip') : e.code === 'noSleep' ? t('imp.errSleep') : t('imp.errRead'))}</p>${detail ? `<p class="note">${esc(t('imp.errDetail'))} ${esc(detail)}</p>` : ''}<div class="row">${pickBtn()}</div>`);
  } finally { ui.busy = false; try { lock?.release(); } catch (e) { } }
}

/* ---------- shell ---------- */
const TAB_ICON = { tonight: 'moon', trends: 'chart', journal: 'journal', coach: 'coach', settings: 'gear' };
function paintChrome() {
  document.documentElement.lang = S.lang;
  const h = new Date().getHours(), late = h >= 21 || h < 5;
  document.documentElement.toggleAttribute('data-late', late);
  document.documentElement.dataset.theme = late ? 'night' : S.theme;
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#05060b';
  $('#tabs').innerHTML = TABS.map(k => `<button data-act="tab" data-tab="${k}"${S.ui.tab === k ? ' aria-current="page"' : ''}>${ic(TAB_ICON[k])}<span>${esc(t('tab.' + k))}</span></button>`).join('');
  const mark = $('.mark'); if (mark && !mark.querySelector('svg')) mark.insertAdjacentHTML('afterbegin', ic('logo'));
  const end = E.lastNight(S.nights), chip = $('#impChip');
  if (!end || S.demo) { chip.hidden = true; }
  else { const age = E.diffDays(E.morningOf(), end); chip.hidden = false; chip.classList.toggle('due', age >= 7); chip.innerHTML = `<i class="dot"></i>${esc(age >= 7 ? t('chip.due', { n: age }) : t('chip.to', { d: dfmt(end, { day: 'numeric', month: 'short' }) }))}`; }
}
/* numbers that count up once, when a screen opens */
function countUp(root) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.querySelectorAll('[data-count]').forEach(el => {
    const to = +el.dataset.count, t0 = performance.now(), D = 900;
    const step = now => { const k = Math.min(1, (now - t0) / D), e = 1 - (1 - k) ** 3; el.textContent = Math.round(to * e); if (k < 1) requestAnimationFrame(step); };
    el.textContent = '0'; requestAnimationFrame(step);
  });
}
const RENDER = { tonight: renderTonight, trends: renderTrends, journal: renderJournal, coach: renderCoach, settings: renderSettings };
export function render() {
  setLang(S.lang); paintChrome();
  M = model();
  const tab = TABS.includes(S.ui.tab) ? S.ui.tab : 'tonight', main = $('#main');
  main.innerHTML = `<div class="view">${RENDER[tab]()}</div>`;
  main.classList.toggle('anim', ui.animate);
  [...main.querySelector('.view').children].forEach((el, i) => { el.classList.add('rise'); el.style.setProperty('--i', Math.min(i, 8)); });
  if (ui.animate) countUp(main);
  ui.animate = false;
}
export function refreshSession() {
  if (!window.Cloud || !window.Cloud.configured()) { ui.session = null; return; }
  /* the sync library is only fetched when this device syncs, or is already signed in through another app of the hub */
  let known = false; try { known = !!localStorage.getItem('thrugg-auth'); } catch (e) { }
  if (syncChoice() !== '1' && !known) { ui.session = null; return; }
  window.Cloud.session().then(s => { const e = s ? s.user.email : null, was = ui.session; ui.session = e; ui.cloudMsg = window.Cloud.status === 'off' ? '' : window.Cloud.msg; if (e !== was || S.ui.tab === 'settings') { const st = $('#syncStatus'); if (e !== was || !st) render(); else st.textContent = (e ? t('sync.on', { e }) : t('sync.off')) + (syncChoice() === '1' && ui.cloudMsg ? ' · ' + ui.cloudMsg : ''); } }).catch(() => { ui.session = null; });
}
function go(tab) {
  const run = () => { S.ui.tab = tab; ui.askOpen = false; ui.animate = true; save(); render(); window.scrollTo(0, 0); };
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(run); else run();
}
function wipeSheet() {
  const synced = ui.session && syncChoice() === '1';
  sheet(`${sheetHead(t('wipe.T'))}<p class="sub">${esc(synced ? t('wipe.leadSync') : t('wipe.lead'))}</p><div class="row">${synced ? `<button class="btn" data-act="wipe-device">${esc(t('wipe.device'))}</button><button class="btn" data-act="wipe-all">${esc(t('wipe.all'))}</button>` : `<button class="btn" data-act="wipe-all" style="color:var(--coral)">${esc(t('wipe.yes'))}</button>`}</div>${synced ? `<p class="note" style="margin-top:12px">${esc(t('wipe.note'))}</p>` : ''}`);
}
function signUpSheet() {
  sheet(`<form method="dialog">${sheetHead(t('sync.signUp'))}<label class="field"><span>${esc(t('sync.email'))}</span><input type="email" name="e" autocomplete="username" required style="width:100%"></label><label class="field"><span>${esc(t('sync.password'))}</span><input type="password" name="p" minlength="8" autocomplete="new-password" required style="width:100%"></label><p class="err" id="suErr"></p><div class="row"><button class="btn pri">${esc(t('sync.signUp'))}</button></div></form>`, d => {
    const f = d.querySelector('form');
    f.onsubmit = async ev => {
      ev.preventDefault(); const out = $('#suErr'); out.textContent = '…';
      try { const c = await window.Cloud.client(); const { data, error } = await c.auth.signUp({ email: f.e.value.trim(), password: f.p.value }); if (error) throw error; if (data.session) { closeSheet(); window.nocturneSync?.(); refreshSession(); } else out.textContent = t('sync.checkInbox'); }
      catch (e) { out.textContent = e.message || String(e); }
    };
  });
}
function startPlan() {
  const l0 = startLevel(); if (l0 == null) return;
  S.plan = { ...S.plan, start: today(), l0: Math.round(l0) }; save(); ui.animate = true; render(); toast(t('gl.started'));
}

const acts = {
  tab: el => go(el.dataset.tab),
  span: el => { S.ui.span = +el.dataset.v; save(); render(); },
  activity: el => { S.activity = el.dataset.v; save(); render(); },
  pace: el => { S.plan = { ...S.plan, pace: el.dataset.v }; save(); render(); },
  'need-use': el => { S.target = +el.dataset.v; save(); render(); toast(t('need.set', { v: dur(S.target) })); },
  tag: el => { toggleTag(el.dataset.d, el.dataset.k); if ($('#sheet').open) { const q = ui.queue; render(); nightSheet(el.dataset.d); ui.queue = q; } else { ui.askOpen = true; render(); } },
  'ask-open': () => { ui.askOpen = true; render(); },
  'ask-done': () => { ui.askOpen = false; render(); toast(t('ask.saved')); },
  night: el => { ui.queue = []; nightSheet(el.dataset.d); },
  review: el => { ui.queue = el.dataset.q.split(','); nightSheet(ui.queue[0]); },
  'queue-next': el => { ui.queue = ui.queue.filter(q => q !== el.dataset.d); render(); if (ui.queue.length) nightSheet(ui.queue[0]); else closeSheet(); },
  more: () => { ui.shown += 8; render(); },
  close: () => { closeSheet(); render(); },
  'import-open': () => importSheet(),
  demo: () => { const d = E.demo(today()); S.nights = d.nights; S.tags = d.tags; S.hard = d.hard; S.demo = true; S.imp = null; S.plan = { ...S.plan, start: d.start, l0: Math.round(C.levelBefore(d.nights, d.start)) }; save(); go('tonight'); },
  'demo-off': () => { S.nights = {}; S.tags = {}; S.hard = {}; S.demo = false; S.plan = { ...S.plan, ...NOPLAN }; save(); go('tonight'); },
  'plan-start': () => startPlan(),
  'plan-stop': () => { S.plan = { ...S.plan, ...NOPLAN }; save(); render(); },
  'off-add': () => { const a = $('#offA').value, b = $('#offB').value || a; if (!a || b < a) return toast(t('off.bad')); S.off = [...S.off.filter(r => !(r.a === a && r.b === b)), { a, b }]; save(); render(); },
  'off-del': el => { S.off = S.off.filter(r => !(r.a === el.dataset.a && r.b === el.dataset.b)); save(); render(); },
  backup: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(exportBackup()); a.download = `nocturne-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); },
  wipe: () => wipeSheet(),
  'wipe-all': () => { reset(); closeSheet(); go('tonight'); toast(t('wipe.done')); },
  'wipe-device': async () => { try { sessionStorage.setItem('nocturne.wipe', '1'); } catch (e) { } setSyncChoice('0'); location.reload(); },
  'sync-yes': () => { setSyncChoice('1'); window.nocturneSync?.(); render(); },
  'sync-no': () => { setSyncChoice('0'); render(); },
  signin: () => window.Cloud.dialog(() => { window.nocturneSync?.(); refreshSession(); }),
  signup: () => signUpSheet(),
  reload: () => location.reload()
};
export function init() {
  document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (!el || el.disabled) return; const fn = acts[el.dataset.act]; if (fn) { e.preventDefault(); fn(el); } });
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.dataset.note) { const tg = S.tags[el.dataset.note]; if (tg) { if (el.value.trim()) tg.n = el.value.trim(); else delete tg.n; save(); } }
    else if (el.dataset.set === 'target') { el.closest('label').querySelector('b').textContent = dur(+el.value); el.style.setProperty('--p', ((+el.value - 420) / 180 * 100).toFixed(0) + '%'); }
  });
  document.addEventListener('change', e => {
    const el = e.target;
    if (el.dataset.file === 'health') { if (el.files[0]) runImport(el.files[0]); return; }
    if (el.dataset.file === 'backup') { const f = el.files[0]; if (f) f.text().then(x => { importBackup(x); render(); toast(t('set.restored')); }).catch(() => toast(t('set.restoreFail'))); el.value = ''; return; }
    if (el.dataset.plan) {
      const k = el.dataset.plan, p = { ...S.plan, wake: { ...S.plan.wake } };
      if (k === 'wake') { const [h, m] = el.value.split(':').map(Number); if (Number.isFinite(h)) p.wake[el.dataset.type] = h * 60 + (m || 0); }
      else p[k] = +el.value;
      S.plan = p; save(); render();
    } else if (el.dataset.set === 'target') { S.target = +el.value; save(); render(); }
    else if (el.dataset.set === 'lang') { S.lang = el.value; save(); render(); }
    else if (el.dataset.set === 'theme') { S.theme = el.value; save(); render(); }
    else if (el.dataset.set === 'hard') { S.hard = { ...S.hard }; if (el.checked) S.hard[el.dataset.d] = 1; else delete S.hard[el.dataset.d]; save(); render(); toast(t(el.checked ? 'hard.on' : 'hard.off')); }
    else if (el.dataset.set === 'ifthen') { const d = today(); S.ifthen = { ...(S.ifthen || {}) }; if (el.checked) S.ifthen[d] = 1; else delete S.ifthen[d]; save(); render(); }
    else if (el.dataset.set === 'sync') { if (el.checked) { setSyncChoice('1'); window.nocturneSync?.(); render(); } else { setSyncChoice('0'); location.reload(); } }
  });
  $('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet' && !ui.busy) { closeSheet(); render(); } });
  $('#sheet').addEventListener('cancel', e => { if (ui.busy) e.preventDefault(); else ui.queue = []; });
  let rz = null, lastW = innerWidth; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (innerWidth !== lastW && S.ui.tab === 'trends') { lastW = innerWidth; render(); } }, 200); });
  setInterval(() => { paintChrome(); if (!$('#sheet').open && S.ui.tab === 'tonight') render(); }, 5 * 60 * 1000);   // the 15:00 and 21:00 switches without a reload
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !$('#sheet').open) render(); });
  render(); refreshSession();
}
