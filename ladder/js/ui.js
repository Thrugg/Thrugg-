/* The Funds Ladder — every screen. Reads the state, draws HTML, handles taps through data-act.
   Four questions lead every screen: what is next, when do I get there, is anything off track, what would fix it. */
import { S, save, saveUi, reset, uid, examples, readSafety, readMove, readGG, readCar, setInbox, exportBackup, importBackup } from './store.js';
import { targetOf, needOf, fillOf, isFull, split, project, nextRung, carMaths, thisMonth, addMonths, monthsBetween, monthlyForDates, whatIf, compareRules, pace, insights } from './engine.js';
import { t, setLang, lang } from './i18n.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TABS = ['ladder', 'plan', 'log', 'car', 'settings'], CURS = ['EUR', 'CHF', 'DKK', 'PLN', 'NOK', 'GBP', 'USD'];
const KINDS = ['safety', 'move', 'dog', 'events', 'etf', 'car', 'custom'];
/* one colour per rung, by its place on the ladder: the same colour in the ladder, the split bar and the charts */
const PAL = ['#34d399', '#38bdf8', '#a78bfa', '#f472b6', '#fbbf24', '#a3e635', '#fb923c', '#2dd4bf', '#818cf8', '#f87171'];
const ui = { session: undefined, edit: null, delta: 200, alloc: null, insAll: false };
const loc = () => lang() === 'fr' ? 'fr-FR' : 'en-GB';
const nf = {};
const fmt = (k, o) => (nf[k] = nf[k] || new Intl.NumberFormat(loc(), o));
const money = v => fmt(loc() + S.cur, { style: 'currency', currency: S.cur, maximumFractionDigits: 0 }).format(Math.round(v || 0)).replace(/^-/, '−');
const moneyC = v => fmt(loc() + S.cur + 'c', { style: 'currency', currency: S.cur, notation: 'compact', maximumFractionDigits: 1 }).format(v || 0);
const pct = v => fmt(loc() + 'p', { style: 'percent', maximumFractionDigits: 0 }).format(v || 0);
const one = v => fmt(loc() + '1', { maximumFractionDigits: 1 }).format(v);
const ymDate = ym => new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1, 1);
const month = ym => ym ? ymDate(ym).toLocaleDateString(loc(), { month: 'short', year: 'numeric' }) : '–';
const monthLong = ym => ymDate(ym).toLocaleDateString(loc(), { month: 'long' });
const day = d => new Date(d + 'T12:00').toLocaleDateString(loc(), { day: 'numeric', month: 'short', year: 'numeric' });
/* "in 4 months", "in 2 years 3 months" */
const span = n => { if (n == null) return '–'; if (n <= 0) return t('span.now'); const y = Math.floor(n / 12), m = n % 12; return y ? (m ? t('span.ym', { y, m }) : t('span.y', { y })) : t('span.m', { m }); };
/* *word* turns into the display italic accent, ~figure~ into the gradient figure */
const rich = s => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/~([^~]+)~/g, '<span class="gold num">$1</span>');

const IC = {
  ladder: '<path d="M7 21 9 3M15 21l2-18M7.6 16h8.2M8.1 11h8.2M8.6 6h8.2"/>',
  plan: '<path d="M3 20h18M5 16l4-5 4 3 6-8"/><circle cx="19" cy="6" r="1.4"/>',
  log: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  car: '<path d="M3 14l2-5a2 2 0 0 1 1.9-1.4h10.2A2 2 0 0 1 19 9l2 5v4h-2.5M5.5 18H3v-4M8 18h8"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2.5 12h3M18.5 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  warn: '<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17h.01"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', pause: '<path d="M9 5v14M15 5v14"/>', play: '<path d="m8 5 11 7-11 7z"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>'
};
const ic = (k, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;

function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600); }
function sheet(html) { const d = $('#sheet'); d.innerHTML = `<div class="grab" aria-hidden="true"></div><button class="sheet-x" data-act="close" aria-label="${esc(t('common.close'))}">${ic('x')}</button>${html}`; if (!d.open) d.showModal(); d.scrollTop = 0; }
const closeSheet = () => { const d = $('#sheet'); if (d.open) d.close(); ui.edit = null; ui.alloc = null; };

const kindName = k => t('kind.' + (KINDS.includes(k) ? k : 'custom'));
const nameOf = r => { if (!r) return ''; if (r.name) return r.name; if (r.kind === 'car' && r.link) { const c = readCar(); if (c && c.name) return t('kind.carEc', { n: c.name }); } return kindName(r.kind); };
const byId = id => S.rungs.find(r => r.id === id);
const colorOf = id => PAL[Math.max(0, S.rungs.findIndex(r => r.id === id)) % PAL.length];
const partLabel = (r, p, i) => p.label || (r.kind === 'move' && i < 3 ? t('move.p' + i) : t('part.n', { n: i + 1 }));
/* rungs fed by another app on this device */
function eff(r) {
  if (r.kind === 'safety' && r.link) { const sn = readSafety(); if (sn && (!sn.cur || sn.cur === S.cur)) return { ...r, parts: null, saved: sn.saved, target: sn.target || r.target, linked: true, levels: !!sn.target, from: 'sn' }; }
  if (r.kind === 'move' && r.link) { const mv = readMove(); if (mv && mv.cur === S.cur) return { ...r, parts: null, target: mv.target, linkedT: true, from: 'sn' }; }
  if (r.kind === 'etf' && r.link) { const g = readGG(); if (g && g.cur === S.cur) return { ...r, saved: g.saved, linked: true, from: 'gg' }; }
  if (r.kind === 'car' && r.link) { const c = readCar(); if (c && c.cur === S.cur) return { ...r, parts: null, target: c.target, linkedT: true, from: 'ec' }; }
  return r;
}
const effRungs = () => S.rungs.map(eff);
const savedOf = r => Math.max(0, Number(r.saved) || 0);

/* everything a screen needs, computed once per render */
function model() {
  const R = effRungs(), start = thisMonth(), opts = { infl: S.infl };
  const P = project(R, S.monthly, S.rule, start, opts), nxt = nextRung(R), pc = pace(S.log, S.monthly, start);
  const open = R.filter(r => !r.paused && needOf(r) > 0);
  const last = open.reduce((a, r) => { const m = P.by[r.id].months; return m != null && (!a || m > P.by[a.id].months) ? r : a; }, null);
  const totalT = R.reduce((a, r) => a + targetOf(r), 0), totalS = R.reduce((a, r) => a + Math.min(targetOf(r), savedOf(r)), 0);
  const late = open.filter(r => r.due && P.by[r.id].late > 0);
  return { R, start, opts, P, nxt, pc, open, last, totalT, totalS, late, ins: insights(R, S, start) };
}

/* ---------- pieces ---------- */
const head = (eyebrow, title, extra = '') => `<div class="head"><div><p class="eyebrow">${esc(eyebrow)}</p><h2>${rich(title)}</h2></div>${extra}</div>`;
const card = (cls, body) => `<section class="card ${cls} rise">${body}</section>`;
let ringN = 0;
function ring(frac, color, size = 132, label = '') {
  const id = 'rg' + (++ringN), R = 52, C = 2 * Math.PI * R, off = C * (1 - Math.max(0, Math.min(1, frac)));
  return `<div class="ring" style="--sz:${size}px"><svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="var(--gold)"/></linearGradient></defs><circle class="track" cx="60" cy="60" r="${R}"/><circle class="val" stroke="url(#${id})" cx="60" cy="60" r="${R}" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" style="--c:${C.toFixed(1)}"/></svg><div class="in"><b class="num" data-count="${Math.round(frac * 100)}">${Math.round(frac * 100)}</b><small>%</small>${label ? `<span>${esc(label)}</span>` : ''}</div></div>`;
}
function dueChip(r, p) {
  if (!r.due || isFull(r)) return '';
  if (p.late === Infinity) return `<span class="pill late">${esc(t('chip.miss', { m: month(r.due) }))}</span>`;
  if (p.late > 0) return `<span class="pill late">${esc(t('chip.late', { n: p.late }))}</span>`;
  return `<span class="pill ok">${esc(t('chip.onTime', { m: month(r.due) }))}</span>`;
}

/* ---------- ladder ---------- */
function hero(M) {
  const { R, P, nxt } = M;
  const actions = `<div class="hero-cta">${allocBtn(M)}</div>`;
  if (!R.length) return `<section class="hero rise"><p class="eyebrow">${esc(t('next.k'))}</p><h1>${rich(t('hero.none'))}</h1><p class="lead">${esc(t('next.noneSub'))}</p><div class="hero-cta"><button class="btn pri" data-act="rung-add">${ic('plus')}${esc(t('rung.add'))}</button></div></section>`;
  if (!nxt) return `<section class="hero rise done"><p class="eyebrow">${esc(t('next.k'))}</p><div class="trophy">${ic('trophy')}</div><h1>${rich(t('hero.done'))}</h1><p class="lead">${esc(t('next.doneSub'))}</p><div class="hero-cta"><button class="btn pri" data-act="rung-add">${ic('plus')}${esc(t('rung.add'))}</button></div></section>`;
  const p = P.by[nxt.id], k = R.indexOf(nxt), c = colorOf(nxt.id);
  const after = M.open.filter(r => r.id !== nxt.id && P.by[r.id].when).sort((a, b) => P.by[a.id].months - P.by[b.id].months).slice(0, 3);
  const side = after.length ? `<aside class="hero-side"><p class="eyebrow">${esc(t('hero.then'))}</p><ol>${after.map(r => `<li style="--rc:${colorOf(r.id)}"><i></i><span>${esc(nameOf(r))}</span><b class="num">${esc(month(P.by[r.id].when))}</b></li>`).join('')}</ol></aside>` : '';
  const when = p.when ? `<p class="when">${rich(t('hero.when', { s: span(p.months), m: month(p.when) }))}</p>` : `<p class="when">${esc(t('next.noPace'))}</p>`;
  return `<section class="hero rise" style="--rc:${c}">
  <p class="eyebrow">${esc(t('hero.k', { n: k + 1, of: R.length }))}</p>
  <h1>${esc(nameOf(nxt))}</h1><div class="hero-grid">${ring(fillOf(nxt), c)}<div class="hero-txt"><p class="big num"><span data-money="${needOf(nxt)}">${money(needOf(nxt))}</span><small>${esc(t('hero.toGo'))}</small></p>${when}<div class="pills">${dueChip(nxt, p)}${p.share > 0 ? `<span class="pill mute">${esc(t('chip.share', { v: money(p.share) }))}</span>` : ''}</div></div></div>
  <div class="hero-bar"><span>${money(savedOf(nxt))}</span><i><b style="width:${(fillOf(nxt) * 100).toFixed(1)}%"></b></i><span>${money(targetOf(nxt))}</span></div>
  ${actions}${side}</section>`;
}
function allocBtn(M) {
  if (!(S.monthly > 0) || !M.nxt) return '';
  return M.pc.thisMonth
    ? `<span class="done-chip">${ic('check')}${esc(t('alloc.doneMonth', { m: monthLong(M.start) }))}</span><button class="btn ghost sm" data-act="alloc">${esc(t('alloc.extra'))}</button>`
    : `<button class="btn pri" data-act="alloc">${esc(t('alloc.cta', { v: money(S.monthly) }))}${ic('arrow')}</button>`;
}
function stats(M) {
  const { totalS, totalT, last, P, pc } = M;
  return `<div class="stats rise">
  <div class="stat"><span class="k">${esc(t('st.climbed'))}</span><b class="num">${money(totalS)}</b><span class="s">${esc(t('st.climbedS', { p: pct(totalT ? totalS / totalT : 0), t: money(totalT) }))}</span></div>
  <div class="stat"><span class="k">${esc(t('st.top'))}</span><b class="num">${last ? month(P.by[last.id].when) : '–'}</b><span class="s">${esc(last ? span(P.by[last.id].months) : t('st.topNone'))}</span></div>
  <div class="stat"><span class="k">${esc(t('st.pace'))}</span><b class="num">${pc.avg != null ? money(pc.avg) : money(S.monthly)}</b><span class="s">${esc(pc.avg != null ? t('st.paceS', { n: pc.len }) : t('st.paceS0'))}</span></div>
  <div class="stat"><span class="k">${esc(t('st.streak'))}</span><b class="num">${pc.streak}</b><span class="s">${esc(t('st.streakS', { n: pc.streak }))}</span></div></div>`;
}
function rungRow(r, i, M) {
  const p = M.P.by[r.id], full = isFull(r), tgt = targetOf(r), cur = M.nxt && M.nxt.id === r.id, c = colorOf(r.id);
  let meta;
  if (r.paused) meta = `<span class="pill mute">${ic('pause')}${esc(t('rung.paused'))}</span>`;
  else if (full) meta = `<span class="pill gold">${ic('check')}${esc(t('rung.full'))}</span>`;
  else meta = `${p.when ? `<span class="eta">${esc(month(p.when))}</span>` : tgt > 0 ? `<span class="pill late">${esc(t('rung.never'))}</span>` : ''}${dueChip(r, p)}${p.share > 0 ? `<span class="pill mute">+${money(p.share)}</span>` : ''}`;
  const tags = `${r.linked || r.linkedT ? `<span class="tag">${ic('link')}${esc(t(r.from === 'gg' ? 'rung.linkedGG' : r.from === 'ec' ? 'rung.linkedEc' : 'rung.linked'))}</span>` : ''}${Number(r.ret) > 0 ? `<span class="tag">${esc(t('rung.ret', { r: one(r.ret) }))}</span>` : ''}`;
  return `<button class="rung${full ? ' full' : ''}${cur ? ' cur' : ''}${r.paused ? ' paused' : ''}" data-act="rung" data-id="${r.id}" style="--rc:${c}" aria-label="${esc(nameOf(r))}">
  <span class="rn num">${full ? ic('check') : i + 1}</span>
  <span class="rb"><span class="rt"><b>${esc(nameOf(r))}</b><span class="amt num">${money(savedOf(r))}<small> / ${tgt > 0 ? money(tgt) : '—'}</small></span></span>
  <span class="bar"><i style="width:${(fillOf(r) * 100).toFixed(1)}%"></i></span>
  <span class="rm">${meta}${tags}</span></span>${cur ? `<span class="here">${esc(t('rung.here'))}</span>` : ''}</button>`;
}
function ladderCard(M) {
  const { R } = M;
  if (!R.length) return '';
  return card('ladder-card', `${head(t('wall.k', { n: R.length }), t('wall.t'), `<button class="btn sm" data-act="rung-add">${ic('plus')}${esc(t('rung.addShort'))}</button>`)}
  <div class="ladder"><span class="rail l"></span><span class="rail r"></span>${R.map((r, i) => rungRow(r, i, M)).reverse().join('')}</div>
  <p class="ground">${ic('flag')}${esc(t('wall.ground'))}</p>`);
}
function insText(x) {
  const v = x.v, r = v.id ? byId(v.id) : null, n = nameOf(r);
  const P = x._P;
  switch (x.k) {
    case 'ins.late': { const p = P && r ? P.by[r.id] : null; return [t('ins.late.t', { n: v.n }), (p && p.late !== Infinity ? t('ins.late.b', { name: n, l: p.late, m: month(r.due) }) : t('ins.late.b0', { name: n })) + ' ' + (v.need != null ? t('ins.late.need', { need: money(v.need), extra: money(v.extra) }) : t('ins.late.none'))]; }
    case 'ins.reorder': case 'ins.reorderPart': { const o = S.rungs[v.to]; return [t('ins.reorder.t'), t(x.k === 'ins.reorder' ? 'ins.reorder.b' : 'ins.reorderPart.b', { name: n, other: nameOf(o), m: money(S.monthly), left: v.left, n: (x._late || 0) })]; }
    case 'ins.shares': return [t('ins.shares.t'), t('ins.shares.b', { a: v.a, b: v.b })];
    case 'ins.safetyFirst': return [t('ins.safety.t'), t('ins.safety.b', { name: n })];
    case 'ins.paceLow': return [t('ins.pace.t'), t('ins.pace.b', { avg: money(v.avg), n: v.len, m: money(S.monthly) }) + (v.at && v.plan && v.at !== v.plan ? ' ' + t('ins.pace.b2', { name: n, at: month(v.at), plan: month(v.plan) }) : '')];
    case 'ins.notYet': return [t('ins.notYet.t', { m: monthLong(thisMonth()) }), t('ins.notYet.b', { v: money(S.monthly) })];
    case 'ins.streak': return [t('ins.streak.t', { n: v.n }), t('ins.streak.b')];
    case 'ins.ret': return [t('ins.ret.t'), t('ins.ret.b', { name: n })];
    case 'ins.infl': return [t('ins.infl.t'), t('ins.infl.b', { name: n })];
    case 'ins.noTarget': return [t('ins.noTarget.t', { name: n }), t('ins.noTarget.b')];
    case 'ins.plus100': return [t('ins.plus.t', { v: money(100) }), t('ins.plus.b', { name: n, g: v.g })];
    case 'ins.full': return [t('ins.full.t', { n: v.n }), t('ins.full.b')];
    case 'ins.noMonthly': return [t('ins.noMonthly.t'), t('ins.noMonthly.b')];
  }
  return ['', ''];
}
function insAction(x) {
  const v = x.v;
  if (x.k === 'ins.reorder' || x.k === 'ins.reorderPart') return `<button class="btn sm pri" data-act="reorder" data-id="${v.id}" data-to="${v.to}">${esc(t('ins.reorder.go'))}</button>`;
  if (x.k === 'ins.shares') return `<button class="btn sm" data-act="rule" data-r="pct">${esc(t('ins.shares.go'))}</button>`;
  if (x.k === 'ins.safetyFirst') return `<button class="btn sm pri" data-act="reorder" data-id="${v.id}" data-to="0">${esc(t('ins.safety.go'))}</button>`;
  if (x.k === 'ins.notYet') return `<button class="btn sm pri" data-act="alloc">${esc(t('ins.notYet.go'))}</button>`;
  if (x.k === 'ins.ret' || x.k === 'ins.noTarget') return `<button class="btn sm" data-act="rung" data-id="${v.id}">${esc(t('ins.open'))}</button>`;
  if (x.k === 'ins.infl') return `<button class="btn sm" data-act="infl2">${esc(t('ins.infl.go'))}</button>`;
  if (x.k === 'ins.noMonthly') return `<button class="btn sm" data-act="focus-monthly">${esc(t('ins.noMonthly.go'))}</button>`;
  return '';
}
function insightsCard(M, max, cls = 'ins-card') {
  const all = M.ins.map(x => ({ ...x, _P: M.P, _late: M.late.length }));
  if (!all.length) return '';
  const shown = ui.insAll || !max ? all : all.slice(0, max);
  return card(cls, `${head(t('ins.k'), t('ins.h'))}<ul class="ins">${shown.map(x => { const [a, b] = insText(x); return `<li class="${x.tone}"><span class="dot">${ic(x.tone === 'warn' ? 'warn' : x.tone === 'good' ? 'check' : 'spark')}</span><div><b>${esc(a)}</b><p>${esc(b)}</p>${insAction(x) ? `<div class="row">${insAction(x)}</div>` : ''}</div></li>`; }).join('')}</ul>${max && all.length > max && !ui.insAll ? `<button class="more" data-act="ins-all">${esc(t('ins.more', { n: all.length - max }))}</button>` : ''}`);
}
function splitBar(by, amount) {
  const ids = Object.keys(by).filter(id => by[id] > 0); if (!ids.length || !(amount > 0)) return '';
  return `<div class="split" role="img" aria-label="${esc(t('split.aria'))}">${ids.map(id => `<i style="flex:${by[id]};background:${colorOf(id)}" title="${esc(nameOf(byId(id)))}"></i>`).join('')}</div><ul class="legend">${ids.map(id => `<li><i style="background:${colorOf(id)}"></i><span>${esc(nameOf(byId(id)))}</span><b class="num">${money(by[id])}</b></li>`).join('')}</ul>`;
}
function paceCard(M) {
  return card('pace-card', `${head(t('pace.k'), t('pace.t'))}
  <div class="money-in"><label for="monthly" class="sr">${esc(t('pace.monthly'))}</label><input id="monthly" data-f="monthly" type="number" inputmode="decimal" min="0" step="50" value="${S.monthly || ''}" placeholder="0"><span>${esc(S.cur)} ${esc(t('pace.perMonth'))}</span></div>
  <input type="range" class="slider" data-f="monthlyR" min="0" max="${Math.max(3000, Math.ceil(S.monthly * 2 / 500) * 500)}" step="50" value="${S.monthly}" aria-label="${esc(t('pace.monthly'))}">
  <div class="seg" role="group" aria-label="${esc(t('pace.rule'))}"><button data-act="rule" data-r="order" aria-pressed="${S.rule === 'order'}">${esc(t('pace.order'))}</button><button data-act="rule" data-r="pct" aria-pressed="${S.rule === 'pct'}">${esc(t('pace.pct'))}</button></div>
  <p class="note">${esc(t(S.rule === 'order' ? 'pace.orderS' : 'pace.pctS'))}</p>
  <div id="splitBox">${splitBox(M)}</div>`);
}
function splitBox(M) {
  const s = split(M.R.map(r => ({ id: r.id, need: needOf(r), paused: r.paused, pct: r.pct })), S.monthly, S.rule);
  return `<p class="label">${esc(t('split.h'))}</p>${splitBar(s.by, S.monthly) || `<p class="note">${esc(t('split.none'))}</p>`}${s.left > 0 ? `<p class="note">${esc(t('alloc.leftN', { v: money(s.left) }))}</p>` : ''}`;
}
/* while the monthly slider moves: redraw what depends on it, never the slider itself */
function liveLadder() {
  if (S.ui.tab !== 'ladder') return;
  const M = model(), swap = (sel, html) => { const el = $(sel); if (el && html) { const d = document.createElement('div'); d.innerHTML = html; el.replaceWith(d.firstElementChild); } };
  swap('.hero', hero(M)); swap('.stats', stats(M)); swap('.ladder-card', ladderCard(M)); swap('.ins-card', insightsCard(M, 3));
  const b = $('#splitBox'); if (b) b.innerHTML = splitBox(M);
  const n = $('#monthly'); if (n && document.activeElement !== n) n.value = S.monthly || '';
}
function renderLadder() {
  const M = model();
  const ex = S.rungs.some(r => r.ex) ? `<div class="banner rise"><span>${esc(t('ex.banner'))}</span><button class="btn sm" data-act="ex-off">${esc(t('ex.off'))}</button></div>` : '';
  return `${ex}${hero(M)}${M.R.length ? stats(M) : ''}<div class="bento">${insightsCard(M, 3)}${paceCard(M)}${ladderCard(M)}</div><p class="foot">${esc(t('ladder.note'))}</p>`;
}

/* ---------- plan ---------- */
const W = () => Math.min(1000, Math.max(300, ($('#main') ? $('#main').clientWidth : 360) - 2 * 22 - (innerWidth >= 980 ? 0 : 0)));
function climbChart(M) {
  const H0 = 120, P = project(M.R, S.monthly, S.rule, M.start, { ...M.opts, series: true, horizon: H0 }).series;
  const n = P.months.length; if (n < 2) return '';
  const w = W(), h = w < 500 ? 220 : 280, L = 46, Rr = 12, T = 16, B = 26;
  const top = Math.max(...P.target, ...P.total) * 1.06 || 1;
  const x = i => L + (w - L - Rr) * i / (n - 1), y = v => T + (h - T - B) * (1 - v / top);
  const ids = M.R.map(r => r.id), acc = new Array(n).fill(0);
  let s = `<svg class="chart" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(t('climb.t'))}">`;
  for (let k = 0; k <= 4; k++) { const v = top * k / 4, yy = y(v).toFixed(1); s += `<line class="grid" x1="${L}" x2="${w - Rr}" y1="${yy}" y2="${yy}"/><text x="${L - 8}" y="${(+yy + 3.5).toFixed(1)}" text-anchor="end">${esc(moneyC(v))}</text>`; }
  const every = Math.max(1, Math.round(n / (w < 500 ? 4 : 7)));
  for (let i = 0; i < n; i += every) s += `<text x="${x(i).toFixed(1)}" y="${h - 7}" text-anchor="middle">${esc(month(P.months[i]))}</text>`;
  for (const id of ids) {
    const lo = acc.slice(), hi = acc.map((a, i) => a + Math.min(P.by[id][i], Infinity));
    hi.forEach((v, i) => acc[i] = v);
    let d = `M${x(0).toFixed(1)} ${y(hi[0]).toFixed(1)}`; for (let i = 1; i < n; i++) d += `L${x(i).toFixed(1)} ${y(hi[i]).toFixed(1)}`;
    for (let i = n - 1; i >= 0; i--) d += `L${x(i).toFixed(1)} ${y(lo[i]).toFixed(1)}`;
    s += `<path class="area" d="${d}Z" style="fill:${colorOf(id)}"/>`;
  }
  let tl = ''; P.target.forEach((v, i) => tl += (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1));
  s += `<path class="tline" d="${tl}"/><text class="tlabel" x="${L + 6}" y="${(y(P.target[0]) - 7).toFixed(1)}">${esc(t('climb.target', { v: moneyC(P.target[P.target.length - 1]) }))}</text>`;
  /* a gold dot where each rung is reached */
  for (const r of M.R) { const p = M.P.by[r.id]; if (!p.months || p.months >= n) continue; s += `<circle class="ms" cx="${x(p.months).toFixed(1)}" cy="${y(P.total[p.months]).toFixed(1)}" r="4.5" style="stroke:${colorOf(r.id)}"><title>${esc(nameOf(r) + ' · ' + month(p.when))}</title></circle>`; }
  s += `<line class="now" x1="${L}" x2="${L}" y1="${T}" y2="${h - B}"/>`;
  return s + '</svg>' + (M.last && M.P.by[M.last.id].months > H0 ? `<p class="note">${esc(t('climb.cut', { y: 10 }))}</p>` : '');
}
function timelineCard(M) {
  const rows = M.R.filter(r => !r.paused && targetOf(r) > 0);
  if (!rows.length) return '';
  const ends = rows.map(r => M.P.by[r.id].months ?? 0).concat(rows.map(r => r.due ? monthsBetween(M.start, r.due) : 0));
  const total = Math.max(6, Math.min(120, Math.max(...ends) + 2));
  const ser = project(M.R, S.monthly, S.rule, M.start, { ...M.opts, series: true, horizon: total }).series;
  const pos = m => `${(Math.max(0, Math.min(total, m)) / total * 100).toFixed(2)}%`;
  const years = []; for (let k = 0; k <= total; k++) { const m = addMonths(M.start, k); if (m.endsWith('-01')) years.push([k, m.slice(0, 4)]); }
  return card('wide', `${head(t('tl.k'), t('tl.t'))}<p class="note">${esc(t('tl.s'))}</p>
  <div class="tl"><div class="tl-axis">${years.map(([k, y]) => `<span style="left:${pos(k)}">${y}</span>`).join('')}</div>
  ${rows.map(r => {
    const p = M.P.by[r.id], arr = ser.by[r.id], first = arr ? Math.max(0, arr.findIndex((v, i) => i > 0 && v > arr[i - 1]) - 1) : 0;
    const end = p.months == null ? total : p.months, full = isFull(r);
    const due = r.due ? monthsBetween(M.start, r.due) : null;
    return `<button class="tl-row" data-act="rung" data-id="${r.id}"><span class="tl-name"><i style="background:${colorOf(r.id)}"></i>${esc(nameOf(r))}</span><span class="tl-track">${full ? `<span class="tl-done">${ic('check')}</span>` : `<span class="tl-bar${p.months == null ? ' open' : ''}${p.late > 0 ? ' late' : ''}" style="left:${pos(first)};width:calc(${pos(end)} - ${pos(first)});--rc:${colorOf(r.id)}"></span>`}${due != null && due >= 0 && due <= total && !full ? `<span class="tl-due${p.late > 0 ? ' late' : ''}" style="left:${pos(due)}" title="${esc(t('tl.due', { m: month(r.due) }))}"></span>` : ''}</span><span class="tl-when num">${full ? esc(t('rung.full')) : esc(month(p.when))}</span></button>`;
  }).join('')}</div>
  <div class="legend inline"><span><i class="bar"></i>${esc(t('tl.leg.bar'))}</span><span><i class="dia"></i>${esc(t('tl.leg.due'))}</span><span><i class="dia late"></i>${esc(t('tl.leg.late'))}</span></div>`);
}
function whatIfCard(M) {
  const open = M.open; if (!open.length || !(S.monthly >= 0)) return '';
  return card('wif-card', `${head(t('wif.k'), t('wif.t'))}<p class="note">${esc(t('wif.s'))}</p>
  <div class="wif-top"><input type="range" class="slider" data-f="delta" min="-${Math.min(500, Math.floor(S.monthly / 50) * 50)}" max="1000" step="50" value="${ui.delta}" aria-label="${esc(t('wif.t'))}"><b class="num" id="wifV">${ui.delta >= 0 ? '+' : '−'}${money(Math.abs(ui.delta))}</b></div>
  <div id="wif">${whatIfRows(M)}</div>`);
}
function whatIfRows(M) {
  const w = whatIf(M.R, S.monthly, S.rule, ui.delta, M.start, M.opts), open = M.open;
  return `<p class="wif-sum">${rich(t('wif.sum', { v: money(S.monthly + ui.delta) }))}</p><ul class="wif">${open.map(r => { const x = w[r.id]; const g = x.gain; return `<li><i style="background:${colorOf(r.id)}"></i><span>${esc(nameOf(r))}</span><span class="num mute">${esc(month(x.after))}</span><b class="num ${g > 0 ? 'up' : g < 0 ? 'down' : ''}">${g == null ? '–' : g === 0 ? '=' : (g > 0 ? '−' : '+') + t('wif.mo', { n: Math.abs(g) })}</b></li>`; }).join('')}</ul>`;
}
function datesCard(M) {
  const need = monthlyForDates(M.R, S.rule, M.start, M.opts), dated = M.open.filter(r => r.due);
  const cmp = compareRules(M.R, S.monthly, S.rule, M.start, M.opts);
  const diffs = M.open.filter(r => cmp.by[r.id]);
  let body = '';
  if (!dated.length) body = `<p class="sub">${esc(t('dates.none'))}</p>`;
  else if (need == null) body = `<p class="big2 num warn">–</p><p class="sub">${esc(t('dates.impossible'))}</p>`;
  else body = `<p class="big2 num ${need > S.monthly ? 'warn' : 'ok'}">${money(need)}<small>${esc(t('pace.perMonth'))}</small></p><p class="sub">${esc(need > S.monthly ? t('dates.more', { v: money(need - S.monthly), n: dated.length }) : t('dates.ok', { v: money(S.monthly - need), n: dated.length }))}</p>${need > S.monthly ? `<div class="row"><button class="btn sm" data-act="set-monthly" data-v="${need}">${esc(t('dates.use', { v: money(need) }))}</button></div>` : ''}`;
  return card('half', `${head(t('dates.k'), t('dates.t'))}${body}
  ${diffs.length ? `<div class="divider"></div><p class="label">${esc(t('cmp.h', { r: t(cmp.other === 'pct' ? 'pace.pct' : 'pace.order') }))}</p><ul class="wif">${diffs.map(r => { const d = cmp.by[r.id]; return `<li><i style="background:${colorOf(r.id)}"></i><span>${esc(nameOf(r))}</span><span></span><b class="num ${d > 0 ? 'up' : 'down'}">${(d > 0 ? '−' : '+') + t('wif.mo', { n: Math.abs(d) })}</b></li>`; }).join('')}</ul><p class="note">${esc(t('cmp.s', { a: cmp.late[0], b: cmp.late[1] }))}</p>` : ''}`);
}
function renderPlan() {
  const M = model();
  if (!M.R.length) return `<section class="intro rise"><p class="eyebrow">${esc(t('tab.plan'))}</p><h1>${rich(t('plan.h1'))}</h1><p class="lead">${esc(t('next.noneSub'))}</p></section>`;
  return `<section class="intro rise"><p class="eyebrow">${esc(t('plan.k', { m: money(S.monthly) }))}</p><h1>${rich(t('plan.h1'))}</h1><p class="lead">${esc(M.last ? t('plan.lead', { m: month(M.P.by[M.last.id].when), s: span(M.P.by[M.last.id].months), t: money(M.totalT - M.totalS) }) : t('plan.leadDone'))}</p></section>
  <div class="bento">${card('wide', `${head(t('climb.k'), t('climb.t'))}<p class="note">${esc(t('climb.s'))}</p>${climbChart(M)}<ul class="legend flow">${M.R.map(r => `<li><i style="background:${colorOf(r.id)}"></i><span>${esc(nameOf(r))}</span></li>`).join('')}</ul>`)}
  ${timelineCard(M)}${whatIfCard(M)}${datesCard(M)}${insightsCard(M, 0, 'wide')}</div><p class="foot">${esc(t('ladder.note'))}</p>`;
}

/* ---------- rung sheet ---------- */
function rungSheet(id) {
  const r = byId(id); if (!r) return;
  ui.edit = id;
  const i = S.rungs.indexOf(r), e = eff(r), hasParts = r.parts && r.parts.length, M = model(), p = M.P.by[r.id];
  const linkBox = (use, text, href, open) => `<div class="linkbox"><label class="chk"><input type="checkbox" data-rf="link" ${r.link ? 'checked' : ''}> <span>${esc(use)}</span></label><p class="note">${esc(text)} <a href="${href}">${esc(open)}</a></p></div>`;
  let lb = '';
  if (r.kind === 'safety') { const sn = readSafety(); lb = linkBox(t('link.use'), !r.link ? t('link.off') : !sn ? t('link.none') : e.linked ? (e.levels ? t('link.on', { s: money(e.saved), t: money(e.target) }) : t('link.onNoLevel', { s: money(e.saved) })) : t('link.cur'), '../safety-net/', t('link.open')); }
  else if (r.kind === 'move') { const mv = readMove(); lb = linkBox(t('link.useMove'), !r.link ? t('link.offMove') : !mv ? t('link.noneMove') : mv.cur !== S.cur ? t('link.cur') : t('link.onMove', { t: money(mv.target), g: money(mv.good) }), '../safety-net/', t('link.open')); }
  else if (r.kind === 'etf') { const gg = readGG(); lb = linkBox(t('link.useGG'), !r.link ? t('link.offGG') : !gg ? t('link.noneGG') : gg.cur !== S.cur ? t('link.cur') : t('link.onGG', { s: money(gg.saved) }), '../gains-greeks/', t('link.openGG')); }
  else if (r.kind === 'car') { const ec = readCar(); lb = linkBox(t('link.useEc'), !r.link ? t('link.offEc') : !ec ? t('link.noneEc') : ec.cur !== S.cur ? t('link.cur') : t('link.onEc', { t: money(ec.target), n: ec.name }), '../ecurie/', t('link.openEc')); }
  const parts = hasParts ? `<div class="parts">${r.parts.map((q, k) => `<div class="prow"><input type="text" maxlength="40" data-pf="label" data-k="${k}" value="${esc(q.label || '')}" placeholder="${esc(partLabel(r, q, k))}" aria-label="${esc(t('part.label'))}"><input type="number" inputmode="decimal" min="0" step="50" data-pf="amt" data-k="${k}" value="${q.amt || ''}" aria-label="${esc(t('part.amt'))}"><button class="x" data-act="part-del" data-k="${k}" aria-label="${esc(t('part.del'))}">${ic('x')}</button></div>`).join('')}<p class="note">${esc(t('part.sum', { v: money(targetOf(r)) }))}</p></div>` : '';
  const sum = isFull(e) ? t('sheet.full') : p.when ? t('sheet.when', { m: month(p.when), s: span(p.months) }) : t('sheet.never');
  sheet(`<div class="sh-head" style="--rc:${colorOf(r.id)}">${ring(fillOf(e), colorOf(r.id), 84)}<div><p class="eyebrow">${esc(t('edit.h', { n: i + 1 }))}</p><h2>${esc(nameOf(r))}</h2><p class="sub">${esc(money(savedOf(e)))} / ${esc(targetOf(e) > 0 ? money(targetOf(e)) : '—')} · ${esc(sum)}</p></div></div>
  <div class="grid"><label class="fld wide"><span>${esc(t('f.name'))}</span><input type="text" maxlength="40" data-rf="name" value="${esc(r.name || '')}" placeholder="${esc(kindName(r.kind))}"></label>
  ${lb ? `<div class="wide">${lb}</div>` : ''}
  ${e.linked && e.from === 'sn' ? '' : `${e.linkedT ? '' : hasParts ? `<div class="fld wide"><span>${esc(t('f.parts'))}</span>${parts}<div class="row"><button class="btn sm" data-act="part-add">${ic('plus')}${esc(t('part.add'))}</button></div></div>` : `<label class="fld"><span>${esc(t('f.target'))}</span><span class="box"><input type="number" inputmode="decimal" min="0" step="100" data-rf="target" value="${r.target || ''}"><i>${S.cur}</i></span></label>`}
  ${e.linked ? '' : `<label class="fld"><span>${esc(t('f.saved'))}</span><span class="box"><input type="number" inputmode="decimal" min="0" step="50" data-rf="saved" value="${r.saved || ''}"><i>${S.cur}</i></span></label>`}`}
  <label class="fld"><span>${esc(t('f.due'))}</span><input type="month" data-rf="due" value="${esc(r.due || '')}"><small>${esc(t('f.dueHint'))}</small></label>
  <label class="fld"><span>${esc(t('f.ret'))}</span><span class="box"><input type="number" inputmode="decimal" min="0" max="20" step="0.5" data-rf="ret" value="${r.ret || ''}" placeholder="0"><i>%</i></span><small>${esc(t('f.retHint'))}</small></label>
  ${S.rule === 'pct' ? `<label class="fld"><span>${esc(t('f.pct'))}</span><span class="box"><input type="number" inputmode="decimal" min="0" max="100" step="5" data-rf="pct" value="${r.pct ?? ''}"><i>%</i></span><small>${esc(t('f.pctHint'))}</small></label>` : ''}</div>
  ${!e.linked && !e.linkedT && !hasParts ? `<button class="link" data-act="part-add">${esc(t('part.start'))}</button>` : ''}
  <div class="row tools"><button class="btn sm" data-act="rung-down" ${i <= 0 ? 'disabled' : ''}>${ic('down')}${esc(t('edit.down'))}</button><button class="btn sm" data-act="rung-up" ${i >= S.rungs.length - 1 ? 'disabled' : ''}>${ic('up')}${esc(t('edit.up'))}</button><button class="btn sm" data-act="rung-pause">${ic(r.paused ? 'play' : 'pause')}${esc(t(r.paused ? 'edit.resume' : 'edit.pause'))}</button></div>
  <div class="row end"><button class="link danger" data-act="rung-del">${esc(t('edit.del'))}</button><button class="btn pri" data-act="close">${esc(t('common.done'))}</button></div>`);
}

/* ---------- putting money on the ladder ---------- */
function allocPreview() {
  const R = effRungs(), amt = ui.alloc, s = split(R.map(r => ({ id: r.id, need: needOf(r), paused: r.paused, pct: r.pct })), amt, S.rule);
  const after = R.filter(r => s.by[r.id] && needOf(r) - s.by[r.id] <= 0.005);
  return `${splitBar(s.by, amt) || `<p class="note">${esc(t('alloc.nothing'))}</p>`}${s.left > 0 ? `<p class="note">${esc(t('alloc.leftN', { v: money(s.left) }))}</p>` : ''}
  ${after.length ? `<p class="callout good">${ic('trophy')}${esc(t('alloc.reach', { n: after.map(nameOf).join(', ') }))}</p>` : ''}
  ${R.some(r => r.linked && s.by[r.id]) ? `<p class="note">${esc(t('alloc.linkedNote'))}</p>` : ''}`;
}
function allocSheet() {
  ui.alloc = S.monthly;
  sheet(`<p class="eyebrow">${esc(t('alloc.k', { m: monthLong(thisMonth()) }))}</p><h2>${esc(t('alloc.h2'))}</h2>
  <div class="money-in"><input data-f="alloc" type="number" inputmode="decimal" min="0" step="50" value="${S.monthly}" aria-label="${esc(t('alloc.amt'))}"><span>${esc(S.cur)}</span></div>
  <p class="note">${esc(t(S.rule === 'order' ? 'alloc.subOrder' : 'alloc.subPct'))} ${esc(t('alloc.oneOff'))}</p>
  <div id="allocPrev">${allocPreview()}</div>
  <div class="row end"><button class="btn" data-act="close">${esc(t('common.cancel'))}</button><button class="btn pri" data-act="alloc-yes">${ic('check')}${esc(t('alloc.yes'))}</button></div>`);
}
function allocate() {
  const R = effRungs(), amt = ui.alloc ?? S.monthly, s = split(R.map(r => ({ id: r.id, need: needOf(r), paused: r.paused, pct: r.pct })), amt, S.rule);
  const names = {}; let put = 0; const reached = [];
  for (const r of R) { const a = s.by[r.id]; if (!a) continue; names[r.id] = nameOf(r); put += a; if (needOf(r) - a <= 0.005) reached.push(nameOf(r)); if (!r.linked) { const o = byId(r.id); o.saved = Math.round((savedOf(o) + a) * 100) / 100; } }
  if (!put) return;
  S.rungs.forEach(r => { delete r.ex; });
  S.log.unshift({ id: uid(), d: new Date().toISOString().slice(0, 10), amt: Math.round(put * 100) / 100, by: s.by, names, linked: R.filter(r => r.linked && s.by[r.id]).map(r => r.id) });
  S.log = S.log.slice(0, 240); save(); closeSheet(); render(true);
  if (reached.length) celebrate(reached); else toast(t('alloc.done', { v: money(put) }));
}
function celebrate(names) {
  sheet(`<div class="celebrate"><div class="burst">${ic('trophy')}</div><p class="eyebrow">${esc(t('cel.k'))}</p><h2>${esc(names.join(' · '))}</h2><p class="sub">${esc(t('cel.s'))}</p><div class="row end"><button class="btn pri" data-act="close">${esc(t('cel.go'))}</button></div></div>`);
}

/* ---------- log ---------- */
function monthsChart(M) {
  const n = 12, ms = Array.from({ length: n }, (_, k) => addMonths(M.start, k - n + 1)), vals = ms.map(m => M.pc.per[m] || 0);
  const w = W(), h = 170, L = 6, Rr = 6, T = 22, B = 24, top = Math.max(S.monthly, ...vals) * 1.15 || 1, slot = (w - L - Rr) / n, bw = Math.min(30, slot * .62);
  const y = v => T + (h - T - B) * (1 - v / top);
  let s = `<svg class="chart" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(t('log.chart'))}">`;
  ms.forEach((m, i) => {
    const cx = L + slot * (i + .5), v = vals[i];
    s += `<text x="${cx.toFixed(1)}" y="${h - 7}" text-anchor="middle">${esc(ymDate(m).toLocaleDateString(loc(), { month: 'narrow' }))}</text>`;
    if (v > 0) { const y0 = y(v), rr = Math.min(6, bw / 2); s += `<path class="mbar${v >= S.monthly * .98 ? ' hit' : ''}" d="M${(cx - bw / 2).toFixed(1)} ${y(0).toFixed(1)}V${(y0 + rr).toFixed(1)}q0 ${-rr} ${rr} ${-rr}h${(bw - 2 * rr).toFixed(1)}q${rr} 0 ${rr} ${rr}V${y(0).toFixed(1)}z"><title>${esc(month(m) + ' · ' + money(v))}</title></path>`; }
    else s += `<rect class="mgap" x="${(cx - bw / 2).toFixed(1)}" y="${(y(0) - 3).toFixed(1)}" width="${bw.toFixed(1)}" height="3" rx="1.5"/>`;
  });
  if (S.monthly > 0) s += `<line class="plan" x1="${L}" x2="${w - Rr}" y1="${y(S.monthly).toFixed(1)}" y2="${y(S.monthly).toFixed(1)}"/><text class="tlabel" x="${L + 2}" y="${(y(S.monthly) - 6).toFixed(1)}">${esc(t('log.plan', { v: money(S.monthly) }))}</text>`;
  return s + '</svg>';
}
function renderLog() {
  const M = model();
  if (!S.log.length) return `<section class="intro rise"><p class="eyebrow">${esc(t('tab.log'))}</p><h1>${rich(t('log.h1'))}</h1><p class="lead">${esc(t('log.empty'))}</p>${S.monthly > 0 && M.nxt ? `<div class="row"><button class="btn pri" data-act="alloc">${esc(t('alloc.cta', { v: money(S.monthly) }))}${ic('arrow')}</button></div>` : ''}</section>`;
  const tot = S.log.reduce((a, e) => a + e.amt, 0), groups = {};
  S.log.forEach((e, i) => { const y = e.d.slice(0, 4); (groups[y] = groups[y] || []).push([e, i]); });
  return `<section class="intro rise"><p class="eyebrow">${esc(t('log.k', { n: S.log.length }))}</p><h1>${rich(t('log.h1'))}</h1><p class="lead">${esc(t('log.sub', { n: S.log.length, v: money(tot) }))}</p></section>
  <div class="stats rise"><div class="stat"><span class="k">${esc(t('log.total'))}</span><b class="num">${money(tot)}</b><span class="s">${esc(t('log.since', { d: day(S.log[S.log.length - 1].d) }))}</span></div><div class="stat"><span class="k">${esc(t('st.pace'))}</span><b class="num">${money(M.pc.avg)}</b><span class="s">${esc(M.pc.ratio != null ? t('log.vsPlan', { p: pct(M.pc.ratio) }) : '')}</span></div><div class="stat"><span class="k">${esc(t('st.streak'))}</span><b class="num">${M.pc.streak}</b><span class="s">${esc(t('st.streakS', { n: M.pc.streak }))}</span></div><div class="stat"><span class="k">${esc(t('log.thisM'))}</span><b class="num">${M.pc.thisMonth ? ic('check', 'okc') : '–'}</b><span class="s">${esc(M.pc.thisMonth ? t('log.thisMy', { v: money(M.pc.per[M.start]) }) : t('log.thisMn'))}</span></div></div>
  <div class="bento">${card('wide', `${head(t('log.ck'), t('log.ct'))}${monthsChart(M)}`)}
  ${card('wide', Object.keys(groups).sort().reverse().map(y => `<p class="label">${y}</p><ul class="entries">${groups[y].map(([e, i]) => `<li><div class="en-top"><b>${esc(day(e.d))}</b><b class="num">${money(e.amt)}</b></div>${splitBar(Object.fromEntries(Object.entries(e.by).filter(([id]) => byId(id))), e.amt)}${Object.keys(e.by).some(id => !byId(id)) ? `<p class="note">${esc(Object.entries(e.by).filter(([id]) => !byId(id)).map(([id, a]) => `${(e.names && e.names[id]) || t('kind.custom')} ${money(a)}`).join(' · '))}</p>` : ''}${i === 0 ? `<div class="row end"><button class="btn sm ghost" data-act="undo">${ic('undo')}${esc(t('log.undo'))}</button></div>` : ''}</li>`).join('')}</ul>`).join(''))}</div>`;
}

/* ---------- own or rent ---------- */
function carOut() {
  const m = carMaths(S.car), c = S.car;
  if (!(m.year > 0) || m.rentalDays === null) return `<p class="eyebrow">${esc(t('car.k'))}</p><h1>${rich(t('car.h0'))}</h1><p class="lead">${esc(t('car.need'))}</p>`;
  const rentWins = m.saving >= 0, mx = Math.max(m.year, m.rentYear) || 1, ladderMonths = S.monthly > 0 ? Math.abs(m.saving) / S.monthly : null;
  return `<p class="eyebrow">${esc(t('car.k'))}</p><h1>${rich(t('car.h1', { n: one(m.rentalDays) }))}</h1><p class="lead">${esc(t('car.sub', { v: money(m.year), d: money(c.day) }))}</p>
  <div class="vs"><div class="vs-row"><span>${esc(t('car.own'))}</span><i><b class="own" style="width:${(m.year / mx * 100).toFixed(1)}%"></b></i><b class="num">${money(m.year)}</b></div><div class="vs-row"><span>${esc(t('car.rent'))}</span><i><b class="rent" style="width:${(m.rentYear / mx * 100).toFixed(1)}%"></b></i><b class="num">${money(m.rentYear)}</b></div></div>
  ${m.ownPerDay !== null ? `<div class="duo"><div><span class="k">${esc(t('car.own'))}</span><b class="num">${money(m.ownPerDay)}</b><span class="s">${esc(t('car.perDay'))}</span></div><div><span class="k">${esc(t('car.rent'))}</span><b class="num">${money(c.day)}</b><span class="s">${esc(t('car.perDay'))}</span></div><div><span class="k">${esc(t('car.even'))}</span><b class="num">${one(m.rentalDays)}</b><span class="s">${esc(t('car.evenS'))}</span></div></div>
  <p class="callout ${rentWins ? 'good' : ''}">${esc(rentWins ? t('car.verdictRent', { d: one(c.days), v: money(m.saving) }) : t('car.verdictOwn', { d: one(c.days), v: money(-m.saving) }))}${ladderMonths != null && rentWins ? ' ' + esc(t('car.ladder', { n: one(ladderMonths) })) : ''}</p>` : ''}`;
}
function renderCar() {
  const c = S.car, f = (k, step) => `<label class="fld"><span>${esc(t('car.f.' + k))}</span><span class="box"><input data-cf="${k}" type="number" inputmode="decimal" min="0" step="${step}" value="${c[k] || ''}"><i>${k === 'days' ? esc(t('car.u.days')) : S.cur}</i></span></label>`;
  return `${c.ex ? `<div class="banner rise"><span>${esc(t('car.ex'))}</span></div>` : ''}<section class="hero car rise" id="carOut">${carOut()}</section>
  <div class="bento">${card('half', `${head(t('car.dk'), t('car.dt'))}<input type="range" class="slider" data-cf="daysR" min="0" max="60" step="1" value="${c.days || 0}" aria-label="${esc(t('car.f.days'))}"><p class="note">${esc(t('car.dS'))}</p>`)}
  ${card('half', `${head(t('car.ik'), t('car.inputs'))}<div class="grid">${f('dep', 500)}${f('ins', 100)}${f('service', 100)}${f('day', 50)}${f('days', 1)}</div><p class="note">${esc(t('car.note'))}</p>`)}</div>`;
}

/* ---------- settings ---------- */
function renderSettings() {
  const email = ui.session, on = window.Cloud && window.Cloud.configured();
  return `<section class="intro rise"><p class="eyebrow">${esc(t('set.k'))}</p><h1>${rich(t('set.h1'))}</h1></section><div class="bento">
  ${card('half', `${head(t('set.k1'), t('set.lang'))}<div class="seg" role="group"><button data-act="lang" data-l="en" aria-pressed="${lang() === 'en'}">English</button><button data-act="lang" data-l="fr" aria-pressed="${lang() === 'fr'}">Français</button></div>
  <p class="label">${esc(t('set.cur'))}</p><select data-f="cur" aria-label="${esc(t('set.cur'))}">${CURS.map(c => `<option${c === S.cur ? ' selected' : ''}>${c}</option>`).join('')}</select>
  <p class="label">${esc(t('set.infl'))}</p><label class="fld"><span class="box"><input type="number" inputmode="decimal" min="0" max="10" step="0.5" data-f="infl" value="${S.infl || ''}" placeholder="0" aria-label="${esc(t('set.infl'))}"><i>%</i></span></label><p class="note">${esc(t('infl.sub'))}</p>`)}
  ${card('half', `${head(t('set.k2'), t('set.sync'))}<p class="sub">${esc(!on ? t('sync.none') : email ? t('sync.on', { e: email }) : t('sync.off'))}</p>${on ? `<div class="row"><button class="btn sm" data-act="sync">${esc(email ? t('sync.manage') : t('sync.signin'))}</button></div>` : ''}<p class="note">${esc(t('sync.private'))}</p>`)}
  ${card('half', `${head(t('set.k3'), t('set.ideas'))}<p class="note">${esc(t('ideas.sub'))}</p><label class="fld wide"><span>${esc(t('ideas.link'))}</span><input type="url" data-inbox value="${esc(S.inbox || '')}" placeholder="https://docs.google.com/…"></label>${S.inbox ? `<div class="row"><a class="btn sm" href="${esc(S.inbox)}" target="_blank" rel="noopener">${esc(t('ideas.open'))}</a></div>` : ''}`)}
  ${card('half', `${head(t('set.k4'), t('set.data'))}<div class="row"><button class="btn sm" data-act="export">${esc(t('data.export'))}</button><label class="btn sm">${esc(t('data.import'))}<input type="file" accept="application/json,.json" data-import hidden></label></div>
  <div class="row">${S.rungs.some(r => r.ex) ? `<button class="btn sm" data-act="ex-off">${esc(t('ex.off'))}</button>` : `<button class="btn sm" data-act="ex-on">${esc(t('ex.on'))}</button>`}<button class="btn sm danger" data-act="reset">${esc(t('data.reset'))}</button></div>`)}</div>
  <p class="foot">${esc(t('ladder.note'))}</p>`;
}

/* ---------- shell ---------- */
let first = true;
export function render(anim) {
  document.documentElement.lang = lang();
  const tab = TABS.includes(S.ui.tab) ? S.ui.tab : 'ladder';
  $('#tabs').innerHTML = `<div class="tabs-in">${TABS.map(k => `<button data-act="tab" data-tab="${k}" ${k === tab ? 'aria-current="page"' : ''}>${ic(k)}<span>${esc(t('tab.' + k))}</span></button>`).join('')}</div>`;
  const main = $('#main');
  main.innerHTML = { ladder: renderLadder, plan: renderPlan, log: renderLog, car: renderCar, settings: renderSettings }[tab]();
  if ((anim || first) && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    main.classList.remove('anim'); void main.offsetWidth; main.classList.add('anim');
    main.querySelectorAll('[data-count]').forEach(el => { const to = Number(el.dataset.count), t0 = performance.now(); const step = now => { const k = Math.min(1, (now - t0) / 900), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); });
  } else main.classList.remove('anim');
  first = false;
}
export function refreshSession() {
  if (!window.Cloud || !window.Cloud.configured()) return;
  window.Cloud.session().then(s => { const e = s ? s.user.email : null; if (e !== ui.session) { ui.session = e; if (S.ui.tab === 'settings') render(); } }).catch(() => { });
}
const editing = () => byId(ui.edit);
const touch = r => { if (r) delete r.ex; save(); };
const go = fn => { if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(fn); else fn(); };

function act(el) {
  const a = el.dataset.act, r = editing(), i = r ? S.rungs.indexOf(r) : -1;
  if (a === 'tab') { if (S.ui.tab === el.dataset.tab) return; S.ui.tab = el.dataset.tab; saveUi(); go(() => { render(true); window.scrollTo(0, 0); }); }
  else if (a === 'close') { closeSheet(); render(); }
  else if (a === 'rule') { S.rule = el.dataset.r; save(); render(); }
  else if (a === 'rung') rungSheet(el.dataset.id);
  else if (a === 'rung-add') sheet(`<p class="eyebrow">${esc(t('add.k'))}</p><h2>${esc(t('add.h'))}</h2><form method="dialog" data-form="add" class="grid" novalidate><div class="fld wide"><span>${esc(t('f.kind'))}</span><div class="kinds">${KINDS.map((k, n) => `<label class="kind"><input type="radio" name="kind" value="${k}"${k === 'custom' ? ' checked' : ''}><span>${esc(kindName(k))}</span></label>`).join('')}</div></div><label class="fld wide"><span>${esc(t('f.name'))}</span><input name="name" type="text" maxlength="40" placeholder="${esc(t('f.namePh'))}"></label><label class="fld"><span>${esc(t('f.target'))}</span><span class="box"><input name="target" type="number" inputmode="decimal" min="0" step="100"><i>${S.cur}</i></span></label><label class="fld"><span>${esc(t('f.due'))}</span><input name="due" type="month"></label><div class="row end wide"><button type="button" class="btn" data-act="close">${esc(t('common.cancel'))}</button><button class="btn pri">${ic('plus')}${esc(t('add.go'))}</button></div></form>`);
  else if (a === 'rung-up' && r && i < S.rungs.length - 1) { S.rungs.splice(i, 1); S.rungs.splice(i + 1, 0, r); touch(r); rungSheet(r.id); }
  else if (a === 'rung-down' && r && i > 0) { S.rungs.splice(i, 1); S.rungs.splice(i - 1, 0, r); touch(r); rungSheet(r.id); }
  else if (a === 'rung-pause' && r) { r.paused = !r.paused; touch(r); rungSheet(r.id); }
  else if (a === 'rung-del' && r) { S.rungs = S.rungs.filter(x => x !== r); save(); closeSheet(); render(); toast(t('edit.deleted')); }
  else if (a === 'part-add' && r) { r.parts = r.parts && r.parts.length ? r.parts : (r.target > 0 ? [{ id: uid(), label: '', amt: r.target }] : []); r.parts.push({ id: uid(), label: '', amt: 0 }); touch(r); rungSheet(r.id); }
  else if (a === 'part-del' && r) { r.parts.splice(Number(el.dataset.k), 1); if (!r.parts.length) r.parts = null; touch(r); rungSheet(r.id); }
  else if (a === 'reorder') { const x = byId(el.dataset.id), to = Number(el.dataset.to); if (!x) return; S.rungs.splice(S.rungs.indexOf(x), 1); S.rungs.splice(to, 0, x); touch(x); go(() => render(true)); toast(t('ins.moved', { n: nameOf(x) })); }
  else if (a === 'infl2') { S.infl = 2; save(); render(); toast(t('ins.infl.done')); }
  else if (a === 'set-monthly') { S.monthly = Number(el.dataset.v) || S.monthly; save(); render(); }
  else if (a === 'focus-monthly') { S.ui.tab = 'ladder'; render(); const x = $('#monthly'); if (x) { x.focus(); x.scrollIntoView({ block: 'center' }); } }
  else if (a === 'ins-all') { ui.insAll = true; render(); }
  else if (a === 'alloc') allocSheet();
  else if (a === 'alloc-yes') allocate();
  else if (a === 'undo') { const e = S.log[0]; if (!e) return; for (const [id, amt] of Object.entries(e.by)) { if ((e.linked || []).includes(id)) continue; const x = byId(id); if (x) x.saved = Math.max(0, Math.round((savedOf(x) - amt) * 100) / 100); } S.log.shift(); save(); render(); toast(t('log.undone')); }
  else if (a === 'lang') { S.lang = el.dataset.l; setLang(S.lang); save(); render(); }
  else if (a === 'sync') { if (window.Cloud) window.Cloud.dialog(() => window.appSync && window.appSync()); }
  else if (a === 'ex-off') { S.rungs = S.rungs.filter(x => !x.ex); save(); render(); }
  else if (a === 'ex-on') { S.rungs.push(...examples()); save(); render(); }
  else if (a === 'reset') sheet(`<h2>${esc(t('reset.h'))}</h2><p class="sub">${esc(t('reset.sub'))}</p><div class="row end"><button class="btn" data-act="close">${esc(t('common.cancel'))}</button><button class="btn danger" data-act="reset-yes">${esc(t('reset.yes'))}</button></div>`);
  else if (a === 'reset-yes') { const lg = S.lang; reset(); S.lang = lg; save(true); closeSheet(); render(); }
  else if (a === 'export') { const url = URL.createObjectURL(exportBackup()), x = document.createElement('a'); x.href = url; x.download = 'funds-ladder-' + new Date().toISOString().slice(0, 10) + '.json'; x.click(); setTimeout(() => URL.revokeObjectURL(url), 2000); }
  else if (a === 'reload') location.reload();
}

export function init() {
  document.addEventListener('click', ev => { const el = ev.target.closest('[data-act]'); if (el && !el.disabled) act(el); });
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-form=add]'); if (!f) return; ev.preventDefault();
    const kind = (f.querySelector('input[name=kind]:checked') || {}).value || 'custom';
    S.rungs.push({ id: uid(), kind, name: f.name.value.trim(), target: Math.max(0, Number(f.target.value) || 0), saved: 0, due: f.due.value || null, pct: 10, link: kind === 'safety' });
    save(); closeSheet(); render(true); toast(t('add.done'));
  });
  let tm = null;
  const later = fn => { clearTimeout(tm); tm = setTimeout(fn, 160); };
  const onField = (ev, done) => {
    const el = ev.target, r = editing();
    if (el.dataset.f === 'monthly' || el.dataset.f === 'monthlyR') {
      S.monthly = Math.max(0, Number(el.value) || 0); save();
      const other = el.dataset.f === 'monthly' ? $('[data-f=monthlyR]') : $('#monthly'); if (other) other.value = S.monthly;
      if (el.dataset.f === 'monthlyR') liveLadder(); else later(liveLadder);
    }
    else if (el.dataset.f === 'delta') { ui.delta = Number(el.value) || 0; $('#wifV').textContent = (ui.delta >= 0 ? '+' : '−') + money(Math.abs(ui.delta)); $('#wif').innerHTML = whatIfRows(model()); }
    else if (el.dataset.f === 'alloc') { ui.alloc = Math.max(0, Number(el.value) || 0); $('#allocPrev').innerHTML = allocPreview(); }
    else if (el.dataset.f === 'cur' && done) { S.cur = el.value; save(); render(); }
    else if (el.dataset.f === 'infl') { S.infl = Math.min(10, Math.max(0, Number(el.value) || 0)); save(); if (done) render(); }
    else if (el.dataset.rf && r) {
      const k = el.dataset.rf;
      if (k === 'link') { r.link = el.checked; touch(r); rungSheet(r.id); return; }
      r[k] = k === 'name' ? el.value : k === 'due' ? (el.value || null) : Math.max(0, Number(el.value) || 0); touch(r);
    }
    else if (el.dataset.pf && r && r.parts) { const p = r.parts[Number(el.dataset.k)]; if (!p) return; p[el.dataset.pf] = el.dataset.pf === 'label' ? el.value : Math.max(0, Number(el.value) || 0); touch(r); if (done && el.dataset.pf === 'amt') rungSheet(r.id); }
    else if (el.dataset.cf) {
      const k = el.dataset.cf === 'daysR' ? 'days' : el.dataset.cf;
      S.car[k] = Math.max(0, Number(el.value) || 0); delete S.car.ex; save();
      const o = $('#carOut'); if (o) o.innerHTML = carOut();
      const twin = el.dataset.cf === 'daysR' ? $('[data-cf=days]') : el.dataset.cf === 'days' ? $('[data-cf=daysR]') : null; if (twin) twin.value = S.car.days;
    }
    else if (el.dataset.inbox !== undefined && done) { setInbox(el.value.trim()); render(); }
    else if (el.dataset.import !== undefined && done && el.files[0]) { el.files[0].text().then(tx => { importBackup(tx); setLang(S.lang); render(); toast(t('data.imported')); }).catch(() => toast(t('data.importFail'))); }
  };
  document.addEventListener('input', ev => onField(ev, false));
  document.addEventListener('change', ev => onField(ev, true));
  $('#sheet').addEventListener('close', () => { if (ui.edit) { ui.edit = null; render(); } });
  $('#sheet').addEventListener('click', ev => { if (ev.target === $('#sheet')) { closeSheet(); render(); } });
  window.addEventListener('storage', ev => { if (ev.key === 'safetyNetScore.v1' && S.ui.tab === 'ladder' && !$('#sheet').open) render(); });
  let rw = innerWidth; window.addEventListener('resize', () => { if (Math.abs(innerWidth - rw) > 40) { rw = innerWidth; later(() => render()); } });
  render(true); refreshSession();
}
