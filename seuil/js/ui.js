/* Seuil — every screen. Reads the state, draws HTML, handles taps through data-act and typing through data-f.
   The threshold screen reads top to bottom as: the answer (a year, a timeline, three figures and the two paths), what
   would change it (levers, one tap each, with undo), your figures (live), then the detail behind the answer. On a
   wide screen the figures sit in a column on the right and stay in view. */
import { hpiFor } from './history.js';
import { S, save, saveUi, reset, newLoc, examples, setInbox, exportBackup, importBackup } from './store.js';
import { analyse, bridge, totals, monteCarlo, HORIZON } from './engine.js';
import { levers } from './levers.js';
import { dec } from './dec.js';
import { PACKS, PACK_ORDER, PACKS_ASOF, CURRENCIES, RULE_FIELDS, rulesFor } from './packs.js';
import { crossing, compareLines, fan } from './charts.js';
import { t, setLang, lang } from './i18n.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* *bold* in a translated sentence becomes the figure that matters */
const rich = s => esc(s).replace(/\*([^*]+)\*/g, '<b>$1</b>');
const TABS = ['seuil', 'compare', 'rules', 'settings'];
const ui = { session: undefined, rulesPack: null, a: null, lv: [], lvAll: false, undo: null };
const loc = () => lang() === 'fr' ? 'fr-FR' : 'en-GB';
const nf = {};
const money = (v, cur) => { const k = loc() + cur; nf[k] = nf[k] || new Intl.NumberFormat(loc(), { style: 'currency', currency: cur, maximumFractionDigits: 0 }); return nf[k].format(Math.round(v || 0)).replace(/^-/, '−'); };
const moneyC = (v, cur) => { const k = 'c' + loc() + cur; nf[k] = nf[k] || new Intl.NumberFormat(loc(), { style: 'currency', currency: cur, notation: 'compact', maximumFractionDigits: 1 }); return Math.abs(v) < 10000 ? money(v, cur) : nf[k].format(v).replace(/^-/, '−'); };
const signed = (v, cur) => (v > 0 ? '+' : v < 0 ? '−' : '') + money(Math.abs(v), cur);
const short = v => new Intl.NumberFormat(loc(), { notation: 'compact', maximumFractionDigits: 1 }).format(v);
const pct = (v, d = 1) => new Intl.NumberFormat(loc(), { maximumFractionDigits: d, minimumFractionDigits: 0 }).format(v) + ' %';
const num1 = v => new Intl.NumberFormat(loc(), { maximumFractionDigits: 1 }).format(v);
const num2 = v => new Intl.NumberFormat(loc(), { maximumFractionDigits: 2 }).format(v);
const cur = () => S.locs.find(l => l.id === S.ui.loc) || S.locs[0] || null;
const yr = n => n > HORIZON ? t('never') : String(n);
const yrShort = n => n === null || n > HORIZON ? t('never') : t('cmp.year', { n });
const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const shown = v => v === '' || v == null ? '' : lang() === 'fr' ? String(v).replace('.', ',') : String(v);

/* chart width follows the column it sits in */
const WIDE = 1020;
const vw = () => document.documentElement.clientWidth;
const colW = () => vw() >= WIDE ? Math.min(1240, vw()) - 48 - 392 - 32 : Math.min(720, vw()) - 40;
const plotW = () => colW() - 28;

function toast(msg, undo) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button data-act="undo">${esc(t('lv.undo'))}</button>` : ''}`;
  el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => { el.classList.remove('on'); ui.undo = null; }, undo ? 6000 : 2400);
}
function sheet(html) { const d = $('#sheet'); d.innerHTML = html; if (!d.open) d.showModal(); d.scrollTop = 0; }
const closeSheet = () => { const d = $('#sheet'); if (d.open) d.close(); };

/* ---------- the answer ---------- */
function spanOf(a) { return Math.min(HORIZON, Math.max(12, Math.max(a.stay, a.be ?? 0, a.hi <= HORIZON ? a.hi : (a.be === null ? 25 : 0)) + 5)); }

function ribbon(a, span) {
  const P = v => (Math.max(0, Math.min(span, v)) / span * 100).toFixed(2);
  let bars;
  if (a.be === null) bars = `<i class="r" style="left:0;width:100%"></i>`;
  else {
    const end = a.until ? Math.min(span, a.until) : span;
    bars = `<i class="r" style="left:0;width:${P(a.be)}%"></i><i class="b" style="left:${P(a.be)}%;width:${(P(end) - P(a.be)).toFixed(2)}%"></i>${a.until && a.until < span ? `<i class="r" style="left:${P(a.until)}%;width:${(100 - P(a.until)).toFixed(2)}%"></i>` : ''}`;
  }
  const you = Math.min(span, a.stay), ahead = a.at.adv >= 0;
  return `<div class="ribbon" role="img" aria-label="${esc(t('rib.aria'))}">
<span class="pin you ${ahead ? 'buy' : 'rent'}" style="--x:${P(you)}%">${esc(t('rib.you', { n: a.stay }))}</span>
<div class="rbar">${bars}<b class="tick you" style="left:${P(you)}%"></b>${a.be !== null && a.be <= span ? `<b class="tick door" style="left:${P(a.be)}%"></b>` : ''}</div>
${a.be !== null && a.be <= span ? `<span class="pin door" style="--x:${P(a.be)}%">${esc(t('rib.door', { n: a.be }))}</span>` : ''}
<div class="rlab"><span>0</span><span>${span} ${esc(t('u.years'))}</span></div></div>`;
}

function heroHtml(l, a, mc) {
  if (!a.ok) return `<section class="hero rise"><p class="kicker">${esc(l.name || t('loc.unnamed'))}</p><h1>${esc(t('hero.empty'))}</h1><p class="sub">${esc(t('hero.emptySub'))}</p></section>`;
  let lead, n, range;
  if (a.be === null) { lead = t('v.leadRent'); n = HORIZON + t('v.plus'); range = a.lo <= HORIZON ? t('hero.neverRange', { lo: a.lo }) : t('hero.neverFirm'); }
  else {
    lead = a.be <= 1 ? t('v.leadNow') : t('v.leadBuy'); n = String(Math.max(1, a.be));
    range = a.lo === a.hi ? t('hero.rangeNone') : a.hi > HORIZON ? t('hero.rangeOpen', { lo: a.lo }) : t('hero.range', { lo: a.lo, hi: a.hi });
    if (a.until) range += ' ' + t('hero.until', { n: a.until });
  }
  const adv = a.at.adv, ahead = adv >= 0, span = spanOf(a);
  const svg = crossing(a.rows, { w: plotW(), span, be: a.be, lo: a.lo, hi: Math.min(a.hi, HORIZON), stay: a.stay, short, L: { buy: t('chart.buy'), rent: t('chart.rent'), stay: t('chart.stay', { n: a.stay }), year: t('u.years'), aria: t('chart.aria') } });
  const T = totals(l), p = Math.round(mc.pAhead * 100);
  return `<section class="hero ${ahead ? 'isBuy' : 'isRent'}">
<p class="kicker rise">${esc(l.name || t('loc.unnamed'))} · ${esc(t('pack.' + l.pack))}${l.ex ? ` · <span class="exTag">${esc(t('ex.tag'))}</span>` : ''}</p>
<div class="verdict rise" style="--d:1"><p class="lead">${esc(lead)}</p><p class="big ${a.be === null ? 'rent' : 'buy'}"><span class="n num">${esc(n)}</span><span class="u">${esc(t('v.unit', { n: a.be ?? HORIZON }))}</span></p><p class="range">${esc(range)}</p></div>
<div class="rise" style="--d:2">${ribbon(a, span)}</div>
<div class="kpis rise" style="--d:3">
<div class="kpi ${ahead ? 'buy' : 'rent'}"><span class="kl">${esc(t('kpi.at', { n: a.stay }))}</span><b class="kv num" title="${money(Math.abs(adv), l.cur)}">${moneyC(Math.abs(adv), l.cur)}</b><span class="ks">${esc(t(ahead ? 'kpi.atBuy' : 'kpi.atRent'))}</span></div>
<div class="kpi"><span class="kl">${esc(t('kpi.mc'))}</span><b class="kv num">${p} %</b><span class="meter" aria-hidden="true"><i style="width:${p}%"></i></span><span class="ks">${esc(t('kpi.mcSub', { n: mc.n }))}</span></div>
<div class="kpi"><span class="kl">${esc(t('kpi.ratio'))}</span><b class="kv num">${a.ratio === null ? '–' : num1(a.ratio)}</b><span class="ks">${T.sqm > 0 ? esc(t('kpi.ratioSub', { v: money(a.price / T.sqm, l.cur) })) : ''}</span></div></div>
<div class="plot rise" style="--d:4">${svg}</div>
<p class="readout num" id="readout" aria-live="polite">${esc(t('scrub.hint'))}</p></section>`;
}

/* ---------- what would change it ---------- */
function leverVars(l, x) {
  const v = x.v, c = l.cur, unit = v.perSqm ? '/m²' : '', y = n => yrShort(n);
  switch (x.id) {
    case 'stay': return { be: v.be, stay: t('cmp.stayV', { n: v.stay }) };
    case 'price': return { price: money(v.price, c) + unit, pct: pct(v.pct), gap: money(v.gap, c), stay: v.stay };
    case 'priceFar': case 'priceRoom': return { price: money(v.price, c) + unit, pct: pct(v.pct), stay: v.stay };
    case 'rate': case 'rateFar': case 'rateRoom': case 'rateThin': return { rate: pct(v.rate, 2), d: num2(v.d), stay: v.stay };
    case 'rateNone': return { stay: v.stay };
    case 'downMore': case 'downLess': return { share: v.share, down: money(v.down, c), gain: money(v.gain, c), rate: pct(v.rate, 2), ret: pct(v.ret, 1), stay: v.stay };
    case 'renew': return { be: y(v.be), be2: y(v.be2), d: signed(v.d, c), stay: v.stay };
    case 'minDown': return { min: v.min, have: pct(v.have, 0), usual: v.usual };
    case 'growthGap': return { gP: pct(v.gP, 2), gR: pct(v.gR, 2), n: num1(v.n), n2: num1(v.n2), stay: v.stay, be: y(v.be), be2: y(v.be2) };
    case 'retHigh': return { ret: pct(v.ret, 2), be2: y(v.be2) };
    case 'ratioHigh': case 'ratioLow': return { n: num1(v.n) };
    case 'rentLevel': return { rent: money(v.rent, c), pct: pct(v.pct, 0), stay: v.stay };
  }
  return {};
}
const LV_ICON = {
  good: '<path d="M5 12.5l4.2 4.2L19 7"/>',
  warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.2v.1"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 7.8v.1"/>'
};
function leversHtml(l, a) {
  if (!a.ok) return '';
  const L = ui.lv = levers(l, a);
  const shown_ = ui.lvAll ? L : L.slice(0, 4);
  const item = (x, i) => {
    const V = leverVars(l, x), btn = x.patch ? `<button class="btn sm try" data-act="lever" data-i="${i}">${esc(t('lv.' + x.id + '.btn', V))}</button>` : x.act === 'ask-place' ? `<button class="btn sm try" data-act="ask-place">${esc(t('lv.' + x.id + '.btn', V))}</button>` : '';
    return `<li class="lv ${x.tone} rise" style="--d:${Math.min(i, 6)}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${LV_ICON[x.tone]}</svg><div class="lt"><p class="lh">${rich(t('lv.' + x.id + '.t', V))}</p><p class="lb">${rich(t('lv.' + x.id + '.b', V))}</p>${btn}</div></li>`;
  };
  const more = L.length > 4 ? `<button class="link more" data-act="lv-all">${esc(ui.lvAll ? t('lv.less') : t('lv.more', { n: L.length - 4 }))}</button>` : '';
  return `<section class="levers"><h2 class="rise">${esc(t('lv.h'))}</h2><p class="note rise">${esc(t('lv.sub'))}</p>
${L.length ? `<ol class="lvs">${shown_.map(item).join('')}</ol>${more}` : `<p class="empty">${esc(t('lv.none'))}</p>`}</section>`;
}

/* ---------- the detail ---------- */
function bridgeHtml(l, a) {
  const rows = bridge(a.at); let run = 0; const cum = [0];
  rows.forEach(r => { run += r.v; cum.push(run); });
  const lo = Math.min(...cum), hi = Math.max(...cum), sc = v => (v - lo) / ((hi - lo) || 1) * 100;
  let c = 0;
  const body = rows.map(r => {
    const a0 = c, a1 = c + r.v; c = a1;
    const left = sc(Math.min(a0, a1)), w = Math.max(0.8, Math.abs(sc(a1) - sc(a0)));
    return `<div class="brow"><span class="bl">${esc(t('br.' + r.k))}</span><span class="bt"><i class="${r.v >= 0 ? 'pos' : 'neg'}" style="left:${left.toFixed(2)}%;width:${w.toFixed(2)}%"></i><b class="z" style="left:${sc(0).toFixed(2)}%"></b></span><span class="bv num">${signed(r.v, l.cur)}</span></div>`;
  }).join('');
  const adv = a.at.adv;
  return `<section class="card pad"><h2>${esc(t('br.title', { n: a.stay }))}</h2><p class="note">${esc(t('br.sub'))}</p>
<div class="bridge">${body}<div class="brow total"><span class="bl">${esc(t(adv >= 0 ? 'br.totalBuy' : 'br.totalRent'))}</span><span class="bt"><i class="${adv >= 0 ? 'pos' : 'neg'} solid" style="left:${sc(Math.min(0, adv)).toFixed(2)}%;width:${Math.max(0.8, Math.abs(sc(adv) - sc(0))).toFixed(2)}%"></i><b class="z" style="left:${sc(0).toFixed(2)}%"></b></span><span class="bv num">${money(Math.abs(adv), l.cur)}</span></div></div>
<p class="note">${esc(t('br.adds'))}</p></section>`;
}

/* the guesses as a tornado: each bar runs from the threshold with the guess moved down to the one with it moved up */
function tornadoHtml(a) {
  const N = HORIZON + 1, val = v => v === null ? N : v;
  const finite = [a.be, ...a.sens.flatMap(s => [s.lo, s.hi])].filter(v => v !== null);
  const cap = Math.min(N, Math.max(10, ...finite) + 4), X = v => Math.min(cap, val(v)) / cap * 100;
  const rows = a.sens.map(s => ({ s, a: Math.min(val(s.lo), val(s.hi)), b: Math.max(val(s.lo), val(s.hi)) })).sort((p, q) => (q.b - q.a) - (p.b - p.a));
  const base = a.be === null ? N : a.be;
  const body = rows.map(({ s }) => {
    const l0 = X(s.lo), h0 = X(s.hi), left = Math.min(l0, h0), w = Math.max(1.2, Math.abs(h0 - l0));
    const open = val(s.lo) > cap || val(s.hi) > cap;
    return `<div class="trow"><span class="tl">${esc(t('g.' + s.k))}</span><span class="tt"><i class="${open ? 'open' : ''}" style="left:${left.toFixed(2)}%;width:${w.toFixed(2)}%"></i><b class="base" style="left:${X(a.be).toFixed(2)}%"></b></span>
<span class="tv num">${esc(t('tor.lo', { d: num2(s.d) }))} → ${esc(yrShort(s.lo))}<br>${esc(t('tor.hi', { d: num2(s.d) }))} → ${esc(yrShort(s.hi))}</span></div>`;
  }).join('');
  return `<section class="card pad"><h2>${esc(t('tor.h'))}</h2><p class="note">${esc(t('tor.sub'))} ${esc(t('tor.base', { y: yrShort(base > HORIZON ? null : base) }))}</p><div class="tornado">${body}</div></section>`;
}

function mcHtml(l, a, mc) {
  const svg = fan(mc.bes, { w: colW() - 34, stay: mc.stay, L: { aria: t('mc.aria'), later: t('mc.later'), year: t('mc.year'), stay: t('mc.stay', { n: mc.stay }) } });
  return `<section class="card pad mc"><h2>${esc(t('mc.title'))}</h2><p class="big">${esc(t('mc.ahead', { p: Math.round(mc.pAhead * 100), n: mc.stay }))}</p>
<div class="plot">${svg}</div>
<p class="note">${esc(mc.p50 > HORIZON ? t('mc.mostNever', { p: Math.round(mc.never * 100), n: HORIZON }) : t('mc.half', { y: mc.p50, lo: mc.p10, hi: mc.p90 > HORIZON ? t('mc.never') : mc.p90 }))} ${esc(t('mc.how', { n: mc.n }))}</p></section>`;
}

function outHtml(l, a, mc) {
  if (!a.ok) return '';
  const f = a.first, R = a.rules;
  const kv = (k, v, cls = '') => `<div class="kv ${cls}"><span>${esc(k)}</span><b class="num">${v}</b></div>`;
  const pk = PACKS[l.pack] || PACKS.XX;
  return `<div class="ddh"><h2>${esc(t('dd.h'))}</h2><p class="note">${esc(t('dd.sub'))}</p></div>` + mcHtml(l, a, mc) + bridgeHtml(l, a) + tornadoHtml(a) + `
<section><h2>${esc(t('cash.title'))}</h2>
<div class="cols"><div class="card"><h3>${esc(t('cash.day'))}</h3>
${kv(t('f.down'), money(a.down, l.cur))}${kv(t('cash.fees', { p: pct(a.price ? a.fees / a.price * 100 : 0) }), money(a.fees, l.cur))}${a.reno ? kv(t('f.reno'), money(a.reno, l.cur)) : ''}${kv(t('cash.total'), money(a.upfront, l.cur), 'sum')}
<p class="note">${esc(t('cash.loan', { v: money(a.loan0, l.cur), p: pct(a.price ? a.loan0 / a.price * 100 : 0, 0) }))}${a.price && a.down / a.price * 100 < pk.minDown ? ' ' + esc(t('cash.minDown', { p: pk.minDown })) : ''}</p></div>
<div class="card"><h3>${esc(t('cash.month'))}</h3>
${kv(t('cash.interest'), money(f.interest, l.cur))}${kv(t('cash.principal'), money(f.principal, l.cur))}${kv(t('cash.upkeep'), money(f.upkeep, l.cur))}${f.tax ? kv(t('cash.tax'), money(f.tax, l.cur)) : ''}${f.relief ? kv(t('cash.relief'), money(-f.relief, l.cur)) : ''}${kv(t('cash.owner'), money(f.ownerOut, l.cur), 'sum')}${kv(t('cash.rent'), money(f.rent, l.cur), 'sum')}
<p class="note">${esc(t(R.loan === 'target' ? 'cash.loanTarget' : 'cash.loanAnnuity', { to: R.loanTo, y: R.loanYears, n: l.term }))}</p></div></div></section>
<p class="note limits">${esc(t('limits.short'))} <button class="link" data-act="tab" data-tab="rules">${esc(t('limits.more'))}</button></p>`;
}

/* ---------- your figures ---------- */
const inp = (f, v, o = {}) => `<label class="fld${o.wide ? ' wide' : ''}"><span>${esc(o.label || t('f.' + f))}</span><span class="box"><input data-f="${f}" ${o.type === 'text' ? 'type="text" maxlength="40"' : 'type="text" inputmode="decimal" autocomplete="off" enterkeyhint="done"'} value="${esc(o.type === 'text' ? v ?? '' : shown(v))}" placeholder="${esc(o.ph || '')}">${o.unit ? `<i>${esc(o.unit)}</i>` : ''}</span>${o.hint ? `<small${o.hintId ? ` id="${o.hintId}"` : ''}>${esc(o.hint)}</small>` : ''}</label>`;
const fill = (v, min, max) => ((Number(v) - min) / (max - min) * 100).toFixed(1) + '%';
const slider = (f, v, min, max, step) => `<label class="sld"><span>${esc(t('g.' + f))}</span><output data-o="${f}" class="num">${pct(Number(v), 2)}</output><input data-f="${f}" type="range" min="${min}" max="${max}" step="${step}" value="${v}" style="--p:${fill(v, min, max)}"></label>`;

/* SE-3: price and rent levels researched by Claude for this place */
let askBusy = false;
function researchHtml(l) {
  const r = l.research && l.research.data;
  const card = r ? `<div class="research"><p><b>${esc(t('ask.found', { p: r.place || l.name || '' }))}</b> ${r.price_m2 ? esc(t('ask.price', { v: money(r.price_m2, l.cur) })) : ''} ${r.rent_m2 ? esc(t('ask.rent', { v: new Intl.NumberFormat(loc(), { maximumFractionDigits: 1 }).format(r.rent_m2) + ' ' + l.cur })) : ''}</p><p class="note">${esc([r.period, t('ask.conf.' + (r.confidence || 'low')), r.note].filter(Boolean).join(' · '))}</p>${(r.sources || []).length ? `<p class="note">${r.sources.slice(0, 4).map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a>`).join(' · ')}</p>` : ''}${r.price_m2 && r.rent_m2 ? `<div class="row"><button class="btn sm" data-act="ask-use">${esc(t('ask.use'))}</button></div>` : ''}</div>` : '';
  return `<div class="row"><button class="btn sm ask" data-act="ask-place" ${askBusy ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/></svg>${esc(askBusy ? t('ask.wait') : t('ask.btn'))}</button></div>${card}`;
}
/* SE-4: the last ten years of house prices next to the price-growth guess */
function historyHtml(l) {
  const h = hpiFor(l.pack, () => { if (S.ui.tab === 'seuil') render(); });
  const g = l.research && l.research.data && typeof l.research.data.growth_10y_pct === 'number' ? l.research.data.growth_10y_pct : null;
  const bits = [];
  if (h) bits.push(t('hist.hpi', { c: t('pack.' + l.pack), v: num2(h.pct), a: h.from, b: h.to }));
  if (g !== null) bits.push(t('hist.claude', { v: num2(g) }));
  return bits.length ? `<p class="note hist">${esc(bits.join(' '))}</p>` : '';
}
function formHtml(l) {
  const p = PACKS[l.pack] || PACKS.XX, T = totals(l), R = rulesFor(l), per = l.mode === 'sqm';
  const packs = PACK_ORDER.map(k => `<option value="${k}"${k === l.pack ? ' selected' : ''}>${esc(t('pack.' + k))}</option>`).join('');
  const regions = p.regions ? `<label class="fld"><span>${esc(t('f.region'))}</span><span class="box"><select data-f="region">${p.regions.map(r => `<option value="${r[0]}"${r[0] === (l.region || p.region) ? ' selected' : ''}>${esc(r[1])} · ${pct(r[2], 2)}</option>`).join('')}</select></span></label>` : '';
  const curSel = l.pack === 'XX' ? `<label class="fld"><span>${esc(t('f.cur'))}</span><span class="box"><select data-f="cur">${CURRENCIES.map(c => `<option${c === l.cur ? ' selected' : ''}>${c}</option>`).join('')}</select></span></label>` : '';
  const u = per ? l.cur + '/m²' : l.cur;
  const rules = RULE_FIELDS.map(k => {
    const base = k === 'transfer' && p.regions ? (p.regions.find(r => r[0] === (l.region || p.region)) || [0, 0, p.transfer])[2] : p[k];
    const v = l.ov && l.ov[k] !== undefined ? l.ov[k] : '';
    if (k === 'cgtFree') return `<label class="fld"><span>${esc(t('r.cgtFree'))}</span><span class="box"><select data-ov="cgtFree"><option value=""${v === '' ? ' selected' : ''}>${esc(t('r.pack'))}: ${esc(cgtWord(p.cgtFree))}</option><option value="0"${v === 0 ? ' selected' : ''}>${esc(cgtWord(0))}</option><option value="null"${v === null ? ' selected' : ''}>${esc(cgtWord(null))}</option>${[2, 5, 10].map(n => `<option value="${n}"${v === n ? ' selected' : ''}>${esc(cgtWord(n))}</option>`).join('')}</select></span></label>`;
    return `<label class="fld"><span>${esc(t('r.' + k))}</span><span class="box"><input data-ov="${k}" type="text" inputmode="decimal" autocomplete="off" value="${esc(shown(v))}" placeholder="${esc(shown(base))}"><i>%</i></span></label>`;
  }).join('');
  const nOv = Object.keys(l.ov || {}).length;
  const P0 = T.price, auto = Math.round(P0 * R.usualDown / 100);
  return `<section class="form"><div class="fh"><h2>${esc(t('form.tune'))}</h2><p class="note">${esc(t('form.tuneSub'))}</p></div>
<div class="fgroup"><h3>${esc(t('form.home'))}</h3>
<div class="grid">${inp('name', l.name, { type: 'text', wide: 1, ph: t('f.namePh') })}
<label class="fld"><span>${esc(t('f.pack'))}</span><span class="box"><select data-f="pack">${packs}</select></span></label>${regions}${curSel}
<div class="fld wide"><span>${esc(t('f.mode'))}</span><div class="seg" role="group"><button data-act="mode" data-m="total" aria-pressed="${!per}">${esc(t('f.modeTotal'))}</button><button data-act="mode" data-m="sqm" aria-pressed="${per}">${esc(t('f.modeSqm'))}</button></div></div>
${inp('sqm', l.sqm, { unit: 'm²' })}${inp('price', l.price || '', { unit: u })}${inp('rent', l.rent || '', { unit: u, hint: t('f.rentHint') })}</div>
<p class="note derived" id="derived">${derivedText(l, T)}</p>${researchHtml(l)}</div>
<div class="fgroup"><h3>${esc(t('form.money'))}</h3>
<div class="grid">${inp('down', l.down ?? '', { unit: l.cur, ph: P0 ? String(auto) : '', hintId: 'downHint', hint: downHint(l) })}${inp('reno', l.reno || '', { unit: l.cur, hint: t('f.renoHint') })}
${inp('rate', l.rate, { unit: '%' })}${inp('fixYears', l.fixYears || '', { unit: t('u.years'), hint: t('f.fixHint') })}${Number(l.fixYears) > 0 ? inp('rate2', l.rate2 ?? '', { unit: '%', ph: shown(l.rate), hint: t('f.rate2Hint') }) : ''}${R.loan === 'annuity' ? inp('term', l.term, { unit: t('u.years') }) : ''}${inp('stay', l.stay, { unit: t('u.years'), hint: t('f.stayHint') })}</div></div>
<div class="fgroup"><h3>${esc(t('form.guess'))}</h3><p class="note">${esc(t('form.guessSub'))}</p>${historyHtml(l)}
<div class="slds">${slider('gPrice', l.gPrice, -2, 8, 0.25)}${slider('gRent', l.gRent, -2, 8, 0.25)}${slider('ret', l.ret, 0, 10, 0.25)}</div></div>
<details class="more fgroup"${S.ui.open.rules ? ' open' : ''} data-open="rules"><summary>${esc(t('form.rules'))}${nOv ? ` <em>${esc(t('form.changed', { n: nOv }))}</em>` : ''}</summary>
<p class="note">${esc(t('form.rulesSub', { p: t('pack.' + l.pack) }))}</p><div class="grid">${rules}</div>
<label class="fld wide"><span>${esc(t('r.loan'))}</span><span class="box"><select data-ov="loan"><option value="">${esc(t('r.pack'))}: ${esc(t('r.loan.' + p.loan))}</option><option value="annuity"${l.ov && l.ov.loan === 'annuity' ? ' selected' : ''}>${esc(t('r.loan.annuity'))}</option><option value="target"${l.ov && l.ov.loan === 'target' ? ' selected' : ''}>${esc(t('r.loan.target'))}</option></select></span></label>
${nOv ? `<div class="row"><button class="btn sm" data-act="ov-reset">${esc(t('form.rulesReset'))}</button></div>` : ''}</details>
<div class="row end"><button class="link danger" data-act="loc-del">${esc(t('loc.del'))}</button></div></section>`;
}
function downHint(l) { const R = rulesFor(l), auto = Math.round(totals(l).price * R.usualDown / 100); return l.down == null || l.down === '' ? t('f.downAuto', { p: R.usualDown, v: money(auto, l.cur) }) : t('f.downHint'); }
const cgtWord = v => v === null ? t('r.cgt.always') : v === 0 ? t('r.cgt.never') : t('r.cgt.after', { n: v });
function derivedText(l, T) {
  if (!(T.price > 0) || !(T.sqm > 0)) return '';
  const bits = [t('d.sqm', { v: money(T.price / T.sqm, l.cur) })];
  if (T.rent > 0) { bits.push(t('d.rentSqm', { v: new Intl.NumberFormat(loc(), { maximumFractionDigits: 1 }).format(T.rent / T.sqm) + ' ' + l.cur })); bits.push(t('d.ratio', { n: num1(T.price / (T.rent * 12)) })); }
  if (l.mode === 'sqm') bits.unshift(t('d.total', { p: money(T.price, l.cur), r: money(T.rent, l.cur) }));
  return esc(bits.join(' · '));
}

const locChips = () => `<div class="locs" role="tablist" aria-label="${esc(t('loc.aria'))}">${S.locs.map(l => `<button role="tab" data-act="loc" data-id="${l.id}" aria-selected="${l.id === (cur() || {}).id}">${esc(l.name || t('loc.unnamed'))}</button>`).join('')}<button class="add" data-act="loc-add">${esc(t('loc.add'))}</button></div>`;
const exBanner = () => S.locs.some(l => l.ex) ? `<p class="banner">${esc(t('ex.banner'))} <button class="link" data-act="ex-off">${esc(t('ex.off'))}</button></p>` : '';

function renderSeuil() {
  const l = cur();
  if (!l) return `<section class="hero empty rise"><svg class="doorway" viewBox="0 0 120 120" aria-hidden="true"><path d="M30 108V52a30 30 0 0 1 60 0v56"/><path d="M14 108h92"/></svg><h1>${esc(t('none.h1'))}</h1><p class="sub">${esc(t('none.sub'))}</p><div class="row"><button class="btn pri" data-act="loc-add">${esc(t('loc.add'))}</button><button class="btn" data-act="ex-on">${esc(t('ex.on'))}</button></div></section>`;
  const a = ui.a = analyse(l), mc = a.ok ? monteCarlo(l) : null;
  return exBanner() + locChips() + `<div class="sgrid"><div class="g-hero" id="hero">${heroHtml(l, a, mc)}</div><div class="g-lv" id="lv">${leversHtml(l, a)}</div><aside class="g-form">${formHtml(l)}</aside><div class="g-out" id="out">${a.ok ? outHtml(l, a, mc) : ''}</div></div>`;
}

/* typing only redraws the results, so the field keeps the cursor; a burst of keystrokes or a slider drag is
   worked out once it pauses (the levers and the 400 futures are a few hundred runs of the model) */
let refT = 0;
function refreshSoon() { clearTimeout(refT); refT = setTimeout(refresh, 70); }
function refresh() {
  clearTimeout(refT);
  const l = cur(); if (!l || S.ui.tab !== 'seuil') return;
  $('#main').classList.remove('anim');            // typing never replays the entrance
  const a = ui.a = analyse(l), mc = a.ok ? monteCarlo(l) : null;
  const set = (id, html) => { const e = document.getElementById(id); if (e) e.innerHTML = html; };
  set('hero', heroHtml(l, a, mc)); set('lv', leversHtml(l, a)); set('out', a.ok ? outHtml(l, a, mc) : ''); set('derived', derivedText(l, totals(l)));
  const dh = document.getElementById('downHint'); if (dh) dh.textContent = downHint(l);
  const di = document.querySelector('[data-f=down]'); if (di && document.activeElement !== di) di.placeholder = String(Math.round(totals(l).price * rulesFor(l).usualDown / 100) || '');
}

/* reading the chart with a finger */
function scrub(ev) {
  const svg = ev.target.closest && ev.target.closest('svg.chart[data-g]'); if (!svg || !ui.a || !ui.a.ok) return;
  const [ml, iw, span, top, bot, mt, ih] = svg.dataset.g.split(',').map(Number);
  const r = svg.getBoundingClientRect(), k = svg.viewBox.baseVal.width / r.width;
  const y = Math.max(0, Math.min(span, Math.round(((ev.clientX - r.left) * k - ml) / iw * span)));
  const row = ui.a.rows[y]; if (!row) return;
  const X = (ml + iw * y / span).toFixed(1), Y = v => (mt + ih * (1 - (v - bot) / (top - bot))).toFixed(1);
  const g = svg.querySelector('.scrub'); g.removeAttribute('hidden');
  const ln = g.querySelector('line'); ln.setAttribute('x1', X); ln.setAttribute('x2', X);
  const cb = g.querySelector('circle.buy'), cr = g.querySelector('circle.rent');
  cb.setAttribute('cx', X); cb.setAttribute('cy', Y(row.own)); cr.setAttribute('cx', X); cr.setAttribute('cy', Y(row.rent));
  const l = cur(), o = $('#readout');
  if (o) { o.textContent = t('scrub.read', { y, b: money(row.own, l.cur), r: money(row.rent, l.cur), w: t(row.adv >= 0 ? 'scrub.buyW' : 'scrub.rentW'), v: money(Math.abs(row.adv), l.cur) }); o.className = 'readout num on ' + (row.adv >= 0 ? 'buy' : 'rent'); }
}

/* ---------- compare ---------- */
function renderCompare() {
  if (S.locs.length < 2) return `<section class="rise"><h1>${esc(t('cmp.h1'))}</h1><p class="sub">${esc(t('cmp.need'))}</p><div class="row"><button class="btn pri" data-act="loc-add">${esc(t('loc.add'))}</button></div></section>`;
  const picked = S.locs.filter(l => S.cmp.includes(l.id)), A = picked.map(l => ({ l, a: analyse(l) })).filter(x => x.a.ok);
  const chips = `<div class="chips">${S.locs.map(l => `<button class="chip" data-act="cmp" data-id="${l.id}" aria-pressed="${S.cmp.includes(l.id)}">${esc(l.name || t('loc.unnamed'))}</button>`).join('')}</div>`;
  if (!A.length) return `<section class="rise"><h1>${esc(t('cmp.h1'))}</h1><p class="sub">${esc(t('cmp.pick'))}</p>${chips}</section>`;
  const span = Math.min(HORIZON, Math.max(15, ...A.map(x => Math.max(x.a.stay, x.a.be ?? 0) + 5)));
  const W = Math.min(980, vw() >= WIDE ? Math.min(1240, vw()) - 48 : Math.min(720, vw()) - 40);
  const svg = compareLines(A.map(x => ({ name: x.l.name || t('loc.unnamed'), vals: x.a.rows.map(r => r.adv / x.a.price * 100) })), { w: W - 28, span, aria: t('cmp.aria') });
  const row = (k, f) => `<tr><th scope="row">${esc(t(k))}</th>${A.map((x, i) => `<td class="num">${f(x, i)}</td>`).join('')}</tr>`;
  const best = Math.min(...A.map(x => x.a.be ?? 99));
  const win = A.find(x => (x.a.be ?? 99) === best && best < 99);
  const P = v => (Math.min(span, v) / span * 100).toFixed(2);
  const race = A.map((x, i) => `<div class="race rise" style="--d:${i + 1}"><span class="rn"><i class="dot c${i}"></i>${esc(x.l.name || t('loc.unnamed'))}</span><span class="rbar">${x.a.be === null ? `<i class="r" style="left:0;width:100%"></i>` : `<i class="r" style="left:0;width:${P(x.a.be)}%"></i><i class="b" style="left:${P(x.a.be)}%;width:${(100 - P(x.a.be)).toFixed(2)}%"></i>`}<b class="tick you" style="left:${P(x.a.stay)}%" title="${esc(t('cmp.stayMark', { n: x.a.stay }))}"></b></span><b class="ry num ${x.a.be === null ? 'rent' : 'buy'}">${x.a.be === null ? esc(t('never')) : x.a.be}</b></div>`).join('');
  return `<section class="rise"><h1>${esc(t('cmp.h1'))}</h1><p class="sub">${esc(t('cmp.sub'))}</p>${chips}</section>
<section class="card pad rise" style="--d:1"><h2>${esc(t('cmp.race'))}</h2><p class="lead2">${win ? rich(t('cmp.first', { n: win.l.name || t('loc.unnamed'), y: best })) : esc(t('cmp.firstNone', { n: HORIZON }))}</p><p class="note">${esc(t('cmp.raceSub'))}</p><div class="races">${race}</div><div class="rlab"><span>0</span><span>${span} ${esc(t('u.years'))}</span></div></section>
<section class="card pad rise" style="--d:2"><div class="plot">${svg}</div><p class="note cap">${esc(t('cmp.cap'))}</p></section>
<section class="rise" style="--d:3"><div class="scroll"><table class="tbl cmp"><thead><tr><th></th>${A.map((x, i) => `<th><i class="dot c${i}"></i>${esc(x.l.name || t('loc.unnamed'))}</th>`).join('')}</tr></thead><tbody>
${row('cmp.be', x => `<b class="${(x.a.be ?? 99) === best && best < 99 ? 'best' : ''}">${x.a.be === null ? esc(t('never')) : esc(t('cmp.year', { n: x.a.be }))}</b>`)}
${row('cmp.range', x => `${yr(x.a.lo)} – ${yr(x.a.hi)}`)}
${row('cmp.stay', x => esc(t('cmp.stayV', { n: x.a.stay })))}
${row('cmp.adv', x => `<span class="${x.a.at.adv >= 0 ? 'pos' : 'neg'}">${signed(x.a.at.adv, x.l.cur)}</span>`)}
${row('cmp.advPct', x => `<span class="${x.a.at.adv >= 0 ? 'pos' : 'neg'}">${(x.a.at.adv > 0 ? '+' : '') + pct(x.a.at.adv / x.a.price * 100)}</span>`)}
${row('cmp.ratio', x => num1(x.a.ratio))}
${row('cmp.fees', x => pct(x.a.fees / x.a.price * 100))}
${row('cmp.month', x => `${money(x.a.first.ownerOut, x.l.cur)}<br><small>${esc(t('cmp.vsRent', { v: money(x.a.first.rent, x.l.cur) }))}</small>`)}
</tbody></table></div><p class="note">${esc(t('cmp.note'))}</p></section>`;
}

/* ---------- rules ---------- */
function renderRules() {
  const k = ui.rulesPack || (cur() ? cur().pack : 'DE'), p = PACKS[k];
  const chips = `<div class="chips">${PACK_ORDER.map(x => `<button class="chip" data-act="rules-pack" data-k="${x}" aria-pressed="${x === k}">${esc(t('pack.' + x))}</button>`).join('')}</div>`;
  const line = (f, v) => `<tr><th scope="row">${esc(t('r.' + f))}<small>${esc(t('rx.' + f))}</small></th><td class="num">${v}</td></tr>`;
  const reg = p.regions ? `<p class="note">${esc(t('rules.regions'))} ${p.regions.map(r => `${esc(r[1])} ${pct(r[2], 2)}`).join(' · ')}</p>` : '';
  const src = p.src.length ? `<h3>${esc(t('rules.src'))}</h3><ul class="src">${p.src.map(s => `<li><a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a></li>`).join('')}</ul>` : '';
  return `<section><h1>${esc(t('rules.h1'))}</h1><p class="sub">${esc(t('rules.sub', { d: new Date(PACKS_ASOF + 'T12:00').toLocaleDateString(loc(), { day: 'numeric', month: 'long', year: 'numeric' }) }))}</p>${chips}</section>
<section><h2>${esc(t('pack.' + k))} · ${p.cur}</h2><table class="tbl rules"><tbody>
${RULE_FIELDS.filter(f => f !== 'cgtFree').map(f => line(f, pct(p[f], 3))).join('')}
${line('cgtFree', esc(cgtWord(p.cgtFree)))}
<tr><th scope="row">${esc(t('r.loan'))}<small>${esc(t('rx.loan'))}</small></th><td>${esc(t('r.loan.' + p.loan))}${p.loan === 'target' ? ` (${p.loanTo} %, ${p.loanYears} ${esc(t('u.years'))})` : ''}</td></tr>
${line('rate', pct(p.rate, 2))}${line('minDown', pct(p.minDown, 0))}${line('usualDown', pct(p.usualDown, 0))}
</tbody></table>${reg}<p class="note">${esc(t('rules.note.' + k))}</p>${src}</section>
<section><h2>${esc(t('method.h'))}</h2>${[1, 2, 3, 4, 5, 6].map(i => `<p class="note">${esc(t('method.' + i, { n: HORIZON }))}</p>`).join('')}</section>
<section><h2>${esc(t('limits.h'))}</h2>${[1, 2, 3, 4].map(i => `<p class="note">${esc(t('limits.' + i))}</p>`).join('')}</section>`;
}

/* ---------- settings ---------- */
function renderSettings() {
  const email = ui.session, on = window.Cloud && window.Cloud.configured();
  return `<section><h1>${esc(t('set.h1'))}</h1></section>
<section><h2>${esc(t('set.lang'))}</h2><div class="seg" role="group"><button data-act="lang" data-l="en" aria-pressed="${lang() === 'en'}">English</button><button data-act="lang" data-l="fr" aria-pressed="${lang() === 'fr'}">Français</button></div></section>
<section><h2>${esc(t('set.sync'))}</h2><p class="note" id="syncStatus">${esc(!on ? t('sync.none') : email ? t('sync.on', { e: email }) : t('sync.off'))}</p>${on ? `<div class="row"><button class="btn sm" data-act="sync">${esc(email ? t('sync.manage') : t('sync.signin'))}</button></div>` : ''}<p class="note">${esc(t('sync.private'))}</p></section>
<section><h2>${esc(t('set.ideas'))}</h2><p class="note">${esc(t('ideas.sub'))}</p><label class="fld wide"><span>${esc(t('ideas.link'))}</span><span class="box"><input type="url" data-inbox value="${esc(S.inbox || '')}" placeholder="https://docs.google.com/…"></span></label>${S.inbox ? `<div class="row"><a class="btn sm" href="${esc(S.inbox)}" target="_blank" rel="noopener">${esc(t('ideas.open'))}</a></div>` : ''}</section>
<section><h2>${esc(t('set.data'))}</h2><div class="row"><button class="btn sm" data-act="export">${esc(t('data.export'))}</button><label class="btn sm">${esc(t('data.import'))}<input type="file" accept="application/json,.json" data-import hidden></label></div>
<div class="row" style="margin-top:14px">${S.locs.some(l => l.ex) ? `<button class="btn sm" data-act="ex-off">${esc(t('ex.off'))}</button>` : `<button class="btn sm" data-act="ex-on">${esc(t('ex.on'))}</button>`}<button class="btn sm danger" data-act="reset">${esc(t('data.reset'))}</button></div></section>
<p class="note limits">${esc(t('limits.short'))}</p>`;
}

/* ---------- shell ---------- */
const TAB_ICON = {
  seuil: '<path d="M6 20V10a6 6 0 0 1 12 0v10"/><path d="M3 20h18"/>',
  compare: '<path d="M5 20V11M12 20V5M19 20v-6"/>',
  rules: '<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h6M9 14h6M9 18h3"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'
};
/* anim: the entrance animation runs when a screen or a place opens, never while typing or after a what-if */
export function render(anim = false) {
  document.documentElement.lang = lang();
  const tab = TABS.includes(S.ui.tab) ? S.ui.tab : 'seuil';
  $('#tabs').innerHTML = `<div class="tabbar">${TABS.map(k => `<button data-act="tab" data-tab="${k}" ${k === tab ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${TAB_ICON[k]}</svg><span>${esc(t('tab.' + k))}</span></button>`).join('')}</div>`;
  const m = $('#main');
  m.classList.toggle('anim', anim && !reduced());
  clearTimeout(render.t); if (anim) render.t = setTimeout(() => m.classList.remove('anim'), 2200);
  m.dataset.tab = tab;
  m.innerHTML = { seuil: renderSeuil, compare: renderCompare, rules: renderRules, settings: renderSettings }[tab]();
}
const go = fn => { if (document.startViewTransition && !reduced()) document.startViewTransition(fn); else fn(); };
export function refreshSession() {
  if (!window.Cloud || !window.Cloud.configured()) return;
  window.Cloud.session().then(s => { const e = s ? s.user.email : null; if (e !== ui.session) { ui.session = e; if (S.ui.tab === 'settings') render(); } }).catch(() => { });
}
const edit = fn => { const l = cur(); if (!l) return; fn(l); if (l.ex) delete l.ex; save(); };

function act(el, ev) {
  const a = el.dataset.act;
  if (a === 'tab') { if (S.ui.tab === el.dataset.tab) { window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }); return; } S.ui.tab = el.dataset.tab; saveUi(); go(() => { render(true); window.scrollTo(0, 0); }); }
  else if (a === 'loc') { if (S.ui.loc === el.dataset.id) return; S.ui.loc = el.dataset.id; ui.lvAll = false; saveUi(); go(() => render(true)); }
  else if (a === 'lever') {
    const l = cur(), x = ui.lv[Number(el.dataset.i)]; if (!l || !x || !x.patch) return;
    const before = JSON.parse(JSON.stringify(l)), label = el.textContent;
    edit(y => Object.assign(y, x.patch)); render();
    ui.undo = () => { const i = S.locs.findIndex(q => q.id === before.id); if (i < 0) return; S.locs[i] = before; save(); render(); toast(t('lv.undone')); };
    toast(t('lv.done', { x: label }), true);
  }
  else if (a === 'undo') { const f = ui.undo; ui.undo = null; if (f) f(); }
  else if (a === 'lv-all') { ui.lvAll = !ui.lvAll; const l = cur(); if (l && ui.a) { const e = document.getElementById('lv'); if (e) e.innerHTML = leversHtml(l, ui.a); } }
  else if (a === 'loc-add') sheet(`<h2>${esc(t('add.h'))}</h2><p class="note">${esc(t('add.sub'))}</p><form method="dialog" data-form="add"><label class="fld wide"><span>${esc(t('f.name'))}</span><span class="box"><input name="name" type="text" maxlength="40" required placeholder="${esc(t('f.namePh'))}"></span></label><label class="fld wide"><span>${esc(t('f.pack'))}</span><span class="box"><select name="pack">${PACK_ORDER.map(k => `<option value="${k}">${esc(t('pack.' + k))}</option>`).join('')}</select></span></label><div class="row end"><button type="button" class="btn sm" data-act="close">${esc(t('common.cancel'))}</button><button class="btn sm pri">${esc(t('add.go'))}</button></div></form>`);
  else if (a === 'close') closeSheet();
  else if (a === 'loc-del') { const l = cur(); if (!l) return; sheet(`<h2>${esc(t('del.h', { n: l.name || t('loc.unnamed') }))}</h2><p class="note">${esc(t('del.sub'))}</p><div class="row end"><button class="btn sm" data-act="close">${esc(t('common.cancel'))}</button><button class="btn sm danger" data-act="loc-del-yes">${esc(t('del.yes'))}</button></div>`); }
  else if (a === 'loc-del-yes') { const id = S.ui.loc; S.locs = S.locs.filter(l => l.id !== id); S.cmp = S.cmp.filter(x => x !== id); S.ui.loc = S.locs[0] ? S.locs[0].id : null; save(); closeSheet(); render(); }
  else if (a === 'ask-place') {
    const l = cur(); if (!l || askBusy) return;
    if (!window.Ask) { toast(t('ask.off')); return; }
    askBusy = true; render();
    window.Ask.run('place_prices', { place: l.name || '', country: t('pack.' + l.pack), currency: l.cur, size: Number(l.sqm) || 70, kind: 'flat' }, { title: t('ask.btn') })
      .then(data => { edit(x => { x.research = { d: new Date().toISOString().slice(0, 10), data }; }); })
      .catch(e => { if (e.code !== 'cancelled') toast(e.message || t('ask.off')); })
      .finally(() => { askBusy = false; render(); });
  }
  else if (a === 'ask-use') { const l = cur(); const r = l && l.research && l.research.data; if (!r) return; edit(x => { x.mode = 'sqm'; x.price = Math.round(r.price_m2); x.rent = Math.round(r.rent_m2 * 10) / 10; }); render(); toast(t('ask.used')); }
  else if (a === 'mode') { edit(l => { const T = totals(l), to = el.dataset.m; if (to === l.mode) return; const q = Math.max(1, Number(l.sqm) || 1); if (to === 'sqm') { l.price = Math.round(T.price / q * 100) / 100; l.rent = Math.round(T.rent / q * 100) / 100; } else { l.price = Math.round(T.price); l.rent = Math.round(T.rent); } l.mode = to; }); render(); }
  else if (a === 'ov-reset') { edit(l => { l.ov = {}; }); render(); }
  else if (a === 'cmp') { const id = el.dataset.id; if (S.cmp.includes(id)) S.cmp = S.cmp.filter(x => x !== id); else if (S.cmp.length >= 4) { toast(t('cmp.max')); return; } else S.cmp.push(id); save(); render(); }
  else if (a === 'rules-pack') { ui.rulesPack = el.dataset.k; render(); }
  else if (a === 'lang') { S.lang = el.dataset.l; setLang(S.lang); save(); render(); }
  else if (a === 'sync') { if (window.Cloud) window.Cloud.dialog(() => window.appSync && window.appSync()); }
  else if (a === 'ex-off') { S.locs = S.locs.filter(l => !l.ex); S.cmp = S.cmp.filter(id => S.locs.find(l => l.id === id)); S.ui.loc = S.locs[0] ? S.locs[0].id : null; save(); render(); }
  else if (a === 'ex-on') { const ex = examples(); S.locs.push(...ex); if (!S.ui.loc) S.ui.loc = ex[0].id; save(); render(); }
  else if (a === 'reset') sheet(`<h2>${esc(t('reset.h'))}</h2><p class="note">${esc(t('reset.sub'))}</p><div class="row end"><button class="btn sm" data-act="close">${esc(t('common.cancel'))}</button><button class="btn sm danger" data-act="reset-yes">${esc(t('reset.yes'))}</button></div>`);
  else if (a === 'reset-yes') { const lg = S.lang; reset(); S.lang = lg; save(true); closeSheet(); render(); }
  else if (a === 'export') { const url = URL.createObjectURL(exportBackup()), x = document.createElement('a'); x.href = url; x.download = 'seuil-' + new Date().toISOString().slice(0, 10) + '.json'; x.click(); setTimeout(() => URL.revokeObjectURL(url), 2000); }
  else if (a === 'reload') location.reload();
}

export function init() {
  document.addEventListener('click', ev => { const el = ev.target.closest('[data-act]'); if (el) act(el, ev); });
  document.addEventListener('submit', ev => {
    const f = ev.target.closest('[data-form=add]'); if (!f) return; ev.preventDefault();
    const l = newLoc(f.pack.value, f.name.value.trim()); S.locs.push(l); S.ui.loc = l.id; if (S.cmp.length < 4) S.cmp.push(l.id); S.ui.tab = 'seuil'; save(); closeSheet(); render(true); window.scrollTo(0, 0);
  });
  const onField = (ev, done) => {
    const el = ev.target;
    if (el.dataset.f) {
      const f = el.dataset.f, l = cur(); if (!l) return;
      if (f === 'pack') { edit(x => { const p = PACKS[el.value] || PACKS.XX; x.pack = el.value; x.region = p.region || null; x.cur = p.cur; x.rate = p.rate; x.term = p.term; x.ov = {}; }); render(); return; }
      if (f === 'region' || f === 'cur') { edit(x => { x[f] = el.value; }); render(); return; }
      const empty = el.value.trim() === '', v = el.type === 'range' ? Number(el.value) : dec(el.value);
      if (f !== 'name' && !empty && !isFinite(v)) return;          // half-typed ("-", "4,"): wait for the rest
      if (f === 'fixYears') { if (done) { edit(x => { x.fixYears = empty ? 0 : Math.max(0, Math.round(v)); }); render(); } return; }
      edit(x => { x[f] = f === 'name' ? el.value : empty ? (f === 'rate2' ? '' : f === 'down' ? null : 0) : v; });
      if (f === 'down' && done) { render(); return; }
      if (el.type === 'range') { const o = document.querySelector(`[data-o="${f}"]`); if (o) o.textContent = pct(v, 2); el.style.setProperty('--p', fill(v, Number(el.min), Number(el.max))); }
      if (f === 'name' && done) render(); else if (done) refresh(); else refreshSoon();
    } else if (el.dataset.ov) {
      const k = el.dataset.ov;
      const raw = el.value.trim(), v = raw === '' || k === 'loan' || raw === 'null' ? null : dec(raw);
      if (raw !== '' && k !== 'loan' && raw !== 'null' && !isFinite(v)) return;
      edit(x => { x.ov = x.ov || {}; if (raw === '') delete x.ov[k]; else x.ov[k] = k === 'loan' ? raw : raw === 'null' ? null : v; });
      if (done || el.tagName === 'SELECT') render(); else refreshSoon();
    } else if (el.dataset.inbox !== undefined && done) { setInbox(el.value.trim()); render(); }
    else if (el.dataset.import !== undefined && done && el.files[0]) { el.files[0].text().then(tx => { importBackup(tx); render(); toast(t('data.imported')); }).catch(() => toast(t('data.importFail'))); }
  };
  document.addEventListener('input', ev => onField(ev, false));
  document.addEventListener('change', ev => onField(ev, true));
  document.addEventListener('toggle', ev => { const d = ev.target; if (d.dataset && d.dataset.open) { S.ui.open[d.dataset.open] = d.open; saveUi(); } }, true);
  let rz = null, lastW = vw(); window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (vw() === lastW) return; lastW = vw(); if (S.ui.tab === 'seuil' || S.ui.tab === 'compare') { if (document.activeElement && document.activeElement.matches('input,select')) refresh(); else render(); } }, 150); });
  const main = $('#main');
  main.addEventListener('pointerdown', scrub); main.addEventListener('pointermove', ev => { if (ev.pointerType !== 'mouse' || ev.target.closest('svg.chart[data-g]')) scrub(ev); });
  $('#sheet').addEventListener('click', ev => { if (ev.target === $('#sheet')) closeSheet(); });
  render(true); refreshSession();
}
