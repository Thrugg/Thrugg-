/* Seuil — every screen. Reads the state, draws HTML, handles taps through data-act and typing through data-f.
   Verdict: the answer as a doorway (the arch fills with the years renting, then buying, is ahead; the brass mark is
   your stay), the two paths year by year, the moves that would change the answer (one tap each, with undo), then
   the detail. Figures: every input, with the verdict live at the top. Compare, Rules, Settings. */
import { hpiFor } from './history.js';
import { S, save, saveUi, reset, newLoc, examples, setInbox, exportBackup, importBackup } from './store.js';
import { analyse, bridge, totals, monteCarlo, HORIZON } from './engine.js';
import { levers } from './levers.js';
import { dec } from './dec.js';
import { PACKS, PACK_ORDER, PACKS_ASOF, CURRENCIES, RULE_FIELDS, rulesFor } from './packs.js';
import { crossing, compareLines, fan, arch } from './charts.js';
import { t, setLang, lang } from './i18n.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* *bold* in a translated sentence becomes the figure that matters */
const rich = s => esc(s).replace(/\*([^*]+)\*/g, '<b>$1</b>');
const TABS = ['seuil', 'figures', 'compare', 'rules', 'settings'];
const ui = { session: undefined, rulesPack: null, a: null, lv: [], lvAll: false, undo: null };
const loc = () => lang() === 'fr' ? 'fr-FR' : 'en-GB';
const nf = {};
const NNBSP = /\u202f/g;   // French groups thousands with a narrow space the text font lacks
const money = (v, cur) => { const k = loc() + cur; nf[k] = nf[k] || new Intl.NumberFormat(loc(), { style: 'currency', currency: cur, maximumFractionDigits: 0 }); return nf[k].format(Math.round(v || 0)).replace(NNBSP, "\u00a0").replace(/^-/, '−'); };
const moneyC = (v, cur) => { const d = Math.abs(v) >= 100000 && Math.abs(v) < 1e6 ? 0 : 1, k = 'c' + d + loc() + cur; nf[k] = nf[k] || new Intl.NumberFormat(loc(), { style: 'currency', currency: cur, notation: 'compact', maximumFractionDigits: d }); return Math.abs(v) < 10000 ? money(v, cur) : nf[k].format(v).replace(NNBSP, "\u00a0").replace(/^-/, '−'); };
const signed = (v, cur) => (v > 0 ? '+' : v < 0 ? '−' : '') + money(Math.abs(v), cur);
const short = v => new Intl.NumberFormat(loc(), { notation: 'compact', maximumFractionDigits: 1 }).format(v).replace(NNBSP, "\u00a0");
const pct = (v, d = 1) => new Intl.NumberFormat(loc(), { maximumFractionDigits: d, minimumFractionDigits: 0 }).format(v).replace(NNBSP, "\u00a0") + ' %';
const num1 = v => new Intl.NumberFormat(loc(), { maximumFractionDigits: 1 }).format(v).replace(NNBSP, "\u00a0");
const num2 = v => new Intl.NumberFormat(loc(), { maximumFractionDigits: 2 }).format(v).replace(NNBSP, "\u00a0");
const cur = () => S.locs.find(l => l.id === S.ui.loc) || S.locs[0] || null;
const yr = n => n > HORIZON ? t('never') : String(n);
const yrShort = n => n === null || n > HORIZON ? t('never') : t('cmp.year', { n });
const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const shown = v => v === '' || v == null ? '' : lang() === 'fr' ? String(v).replace('.', ',') : String(v);
const FLAG = { DE: '🇩🇪', CH: '🇨🇭', DK: '🇩🇰', PL: '🇵🇱', FR: '🇫🇷', XX: '🌍' };
const nameOf = l => l.name || t('loc.unnamed');

/* widths follow the column a drawing sits in */
const WIDE = 1020;
const vw = () => document.documentElement.clientWidth;
const pageW = () => vw() >= WIDE ? Math.min(1240, vw()) - 48 : Math.min(720, vw()) - 32;
const halfW = () => vw() >= WIDE ? (pageW() - 24) / 2 : pageW();

function toast(msg, undo) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button data-act="undo">${esc(t('lv.undo'))}</button>` : ''}`;
  el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => { el.classList.remove('on'); ui.undo = null; }, undo ? 6000 : 2400);
}
function sheet(html) { const d = $('#sheet'); d.innerHTML = html; if (!d.open) d.showModal(); d.scrollTop = 0; }
const closeSheet = () => { const d = $('#sheet'); if (d.open) d.close(); };

const ICON = {
  arch: '<path d="M6 20V10a6 6 0 0 1 12 0v10"/><path d="M3 20h18"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  bars: '<path d="M5 20V11M12 20V5M19 20v-6"/>',
  book: '<path d="M5 4h11l3 3v13H5z"/><path d="M9 10h6M9 14h6M9 18h3"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M4.2 6.5l2.1 1.2M17.7 16.3l2.1 1.2M4.2 17.5l2.1-1.2M17.7 7.7l2.1-1.2"/>',
  home: '<path d="M4 11l8-6.5 8 6.5"/><path d="M6 10v10h12V10"/><path d="M10 20v-5h4v5"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M14.8 9.2c-.6-.8-1.6-1.2-2.8-1.2-1.7 0-2.8.9-2.8 2.1 0 2.8 5.8 1.4 5.8 4 0 1.2-1.2 2.1-3 2.1-1.3 0-2.4-.5-3-1.3M12 6.5v11"/>',
  wave: '<path d="M3 15c2.5 0 2.5-6 5-6s2.5 8 5 8 2.5-10 5-10 2.5 4 3 4"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  cloud: '<path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 9.2 4.5 4.5 0 0 0 7 18z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>'
};
const ic = (k, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;

/* ---------- the verdict ---------- */
function spanOf(a) { return Math.min(HORIZON, Math.max(12, Math.max(a.stay, a.be ?? 0, a.hi <= HORIZON ? a.hi : (a.be === null ? 25 : 0)) + 5)); }
const archOf = (a, w, mini) => { const span = spanOf(a); return arch({ w, span, be: a.be, until: a.until, stay: Math.min(a.stay, span), mini, L: { you: t('arch.you', { n: a.stay }), end: span + ' ' + t('u.yShort') } }); };
const chipOf = a => a.be === null ? { cls: 'rent', txt: t('chip.rent', { n: HORIZON }) } : a.be <= 1 ? { cls: 'buy', txt: t('chip.buyNow') } : { cls: 'buy', txt: t('chip.buyStay', { n: a.be }) };

/* the places, as cards across the top */
function placesHtml() {
  const cards = S.locs.map(l => {
    const a = l.id === (cur() || {}).id && ui.a ? ui.a : analyse(l), on = l.id === (cur() || {}).id;
    const st = !a.ok ? `<span class="pst">${esc(t('pl.empty'))}</span>` : a.be === null ? `<span class="pst rent"><i></i>${esc(t('pl.rent'))}</span>` : `<span class="pst buy"><i></i>${esc(t('pl.buy', { n: a.be }))}</span>`;
    return `<button class="place${on ? ' on' : ''}" role="tab" aria-selected="${on}" data-act="loc" data-id="${l.id}"><span class="pf">${FLAG[l.pack] || FLAG.XX}</span><span class="pn">${esc(nameOf(l))}</span>${st}</button>`;
  }).join('');
  return `<div class="places" role="tablist" aria-label="${esc(t('loc.aria'))}">${cards}<button class="place add" data-act="loc-add">${ic('plus')}<span class="pn">${esc(t('pl.add'))}</span></button></div>`;
}
const exBanner = () => S.locs.some(l => l.ex) ? `<p class="banner">${ic('spark')}<span>${esc(t('ex.banner'))} <button class="link" data-act="ex-off">${esc(t('ex.off'))}</button></span></p>` : '';

function heroHtml(l, a, mc) {
  if (!a.ok) return `<section class="hero rise"><p class="eyebrow">${FLAG[l.pack] || ''} ${esc(nameOf(l))}</p><div class="archbox">${arch({ w: 240, span: 20, be: null, stay: 0, mini: false, L: { you: '', end: '' } })}<div class="archn"><span class="n">?</span></div></div><h1 class="headline">${esc(t('hero.empty'))}</h1><p class="hsub">${esc(t('hero.emptySub'))}</p><div class="ctas"><button class="btn glow" data-act="tab" data-tab="figures">${esc(t('fig.go'))}${ic('arrow')}</button></div></section>`;
  const adv = a.at.adv, ahead = adv >= 0, chip = chipOf(a), p = Math.round(mc.pAhead * 100), T = totals(l);
  let range;
  if (a.be === null) range = a.lo <= HORIZON ? t('hero.neverRange', { lo: a.lo }) : t('hero.neverFirm');
  else { range = a.lo === a.hi ? t('hero.rangeNone') : a.hi > HORIZON ? t('hero.rangeOpen', { lo: a.lo }) : t('hero.range', { lo: a.lo, hi: a.hi }); if (a.until) range += ' ' + t('hero.until', { n: a.until }); }
  const n = a.be === null ? HORIZON : Math.max(1, a.be);
  const top = ui.lv.find(x => x.patch), i = ui.lv.indexOf(top);
  return `<section class="hero ${ahead ? 'isBuy' : 'isRent'}">
<p class="eyebrow rise">${FLAG[l.pack] || ''} ${esc(nameOf(l))} · ${esc(t('pack.' + l.pack))}${l.ex ? ` · <span class="exTag">${esc(t('ex.tag'))}</span>` : ''}</p>
<div class="archbox rise" style="--d:1">${archOf(a, Math.min(300, pageW() - 40), false)}<div class="archn"><span class="n num" data-count="${n}">${n}${a.be === null ? '<sup>+</sup>' : ''}</span><span class="u">${esc(t('v.unit', { n }))}</span><span class="c">${esc(t(a.be === null ? 'arch.never' : 'arch.until'))}</span></div></div>
<p class="akey rise" style="--d:2"><span><i class="k-you"></i>${esc(t('arch.youKey', { n: a.stay }))}</span>${a.be !== null ? `<span><i class="k-door"></i>${esc(t('arch.doorKey', { n: a.be }))}</span>` : ''}</p>
<p class="chip ${chip.cls} rise" style="--d:2"><i></i>${esc(chip.txt)}</p>
<h1 class="headline rise" style="--d:2">${rich(t(ahead ? 'h.buy' : 'h.rent', { n: a.stay, v: money(Math.abs(adv), l.cur) }))}</h1>
<p class="hsub rise" style="--d:3">${esc(range)}</p>
<div class="stats rise" style="--d:3">
<div class="stat"><span class="sl">${esc(t('kpi.mc'))}</span><b class="sv num">${p} %</b><span class="meter" aria-hidden="true"><i style="width:${p}%"></i></span><span class="ss">${esc(t('kpi.mcSub', { n: mc.n }))}</span></div>
<div class="stat"><span class="sl">${esc(t('kpi.ratio'))}</span><b class="sv num">${a.ratio === null ? '–' : num1(a.ratio)}</b><span class="ss">${T.sqm > 0 ? esc(t('kpi.ratioSub', { v: money(a.price / T.sqm, l.cur) })) : ''}</span></div>
<div class="stat"><span class="sl">${esc(t('kpi.cash'))}</span><b class="sv num">${moneyC(a.upfront, l.cur)}</b><span class="ss">${esc(t('kpi.cashSub', { v: moneyC(a.first.ownerOut, l.cur) }))}</span></div></div>
<div class="ctas rise" style="--d:4">${top ? `<button class="btn glow" data-act="lever" data-i="${i}">${esc(t('lv.' + top.id + '.btn', leverVars(l, top)))}</button>` : ''}<button class="btn ghost" data-act="goto" data-to="lv">${esc(t('cta.all'))}${ic('arrow')}</button></div></section>`;
}

function chartHtml(l, a) {
  const span = spanOf(a), w = vw() >= WIDE ? halfW() - 36 : pageW() - 32;
  const svg = crossing(a.rows, { w, span, be: a.be, lo: a.lo, hi: Math.min(a.hi, HORIZON), stay: a.stay, short, L: { buy: t('chart.buy'), rent: t('chart.rent'), stay: t('chart.stay', { n: a.stay }), year: t('u.years'), aria: t('chart.aria') } });
  return `<section class="card chartcard rise" style="--d:2"><p class="kick">${esc(t('chart.k'))}</p><h2>${esc(t('chart.h'))}</h2>
<div class="legend"><span class="lg buy"><i></i>${esc(t('chart.legBuy'))}</span><span class="lg rent"><i></i>${esc(t('chart.legRent'))}</span><span class="lg band"><i></i>${esc(t('chart.legBand'))}</span></div>
<div class="plot">${svg}</div><p class="readout num" id="readout" aria-live="polite">${esc(t('scrub.hint'))}</p></section>`;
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
const LV_ICON = { good: '<path d="M5 12.5l4.2 4.2L19 7"/>', warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.2v.1"/>', info: '<path d="M4 17l5-5 4 4 7-8"/><path d="M15 8h5v5"/>' };
function leversHtml(l, a) {
  if (!a.ok) return '';
  const L = ui.lv;
  const list = ui.lvAll ? L : L.slice(0, 4);
  const item = (x, i) => {
    const V = leverVars(l, x), btn = x.patch ? `<button class="btn act" data-act="lever" data-i="${i}">${esc(t('lv.' + x.id + '.btn', V))}</button>` : x.act === 'ask-place' ? `<button class="btn act soft" data-act="ask-place">${ic('spark')}${esc(t('lv.' + x.id + '.btn', V))}</button>` : '';
    return `<li class="lv ${x.tone} rise" style="--d:${Math.min(i, 6)}"><span class="lic"><svg viewBox="0 0 24 24" aria-hidden="true">${LV_ICON[x.tone]}</svg></span><div class="lt"><p class="lh">${rich(t('lv.' + x.id + '.t', V))}</p><p class="lb">${rich(t('lv.' + x.id + '.b', V))}</p>${btn}</div></li>`;
  };
  const more = L.length > 4 ? `<button class="btn ghost2 more" data-act="lv-all">${esc(ui.lvAll ? t('lv.less') : t('lv.more', { n: L.length - 4 }))}</button>` : '';
  return `<section class="levers"><p class="kick">${esc(t('lv.k'))}</p><h2>${esc(t('lv.h'))}</h2><p class="note">${esc(t('lv.sub'))}</p>
${L.length ? `<ol class="lvs">${list.map(item).join('')}</ol>${more}` : `<p class="empty">${esc(t('lv.none'))}</p>`}</section>`;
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
  return `<section class="card"><p class="kick">${esc(t('br.k'))}</p><h2>${esc(t('br.title', { n: a.stay }))}</h2><p class="note">${esc(t('br.sub'))}</p>
<div class="bridge">${body}<div class="brow total"><span class="bl">${esc(t(adv >= 0 ? 'br.totalBuy' : 'br.totalRent'))}</span><span class="bt"><i class="${adv >= 0 ? 'pos' : 'neg'} solid" style="left:${sc(Math.min(0, adv)).toFixed(2)}%;width:${Math.max(0.8, Math.abs(sc(adv) - sc(0))).toFixed(2)}%"></i><b class="z" style="left:${sc(0).toFixed(2)}%"></b></span><span class="bv num">${money(Math.abs(adv), l.cur)}</span></div></div>
<p class="note">${esc(t('br.adds'))}</p></section>`;
}
function tornadoHtml(a) {
  const N = HORIZON + 1, val = v => v === null ? N : v;
  const finite = [a.be, ...a.sens.flatMap(s => [s.lo, s.hi])].filter(v => v !== null);
  const cap = Math.min(N, Math.max(10, ...finite) + 4), X = v => Math.min(cap, val(v)) / cap * 100;
  const rows = a.sens.map(s => ({ s, a: Math.min(val(s.lo), val(s.hi)), b: Math.max(val(s.lo), val(s.hi)) })).sort((p, q) => (q.b - q.a) - (p.b - p.a));
  const body = rows.map(({ s }) => {
    const l0 = X(s.lo), h0 = X(s.hi), left = Math.min(l0, h0), w = Math.max(1.2, Math.abs(h0 - l0)), open = val(s.lo) > cap || val(s.hi) > cap;
    return `<div class="trow"><span class="tl">${esc(t('g.' + s.k))}</span><span class="tv num">${esc(t('tor.lo', { d: num2(s.d) }))} → ${esc(yrShort(s.lo))}<br>${esc(t('tor.hi', { d: num2(s.d) }))} → ${esc(yrShort(s.hi))}</span><span class="tt"><i class="${open ? 'open' : ''}" style="left:${left.toFixed(2)}%;width:${w.toFixed(2)}%"></i><b class="base" style="left:${X(a.be).toFixed(2)}%"></b></span></div>`;
  }).join('');
  return `<section class="card"><p class="kick">${esc(t('tor.k'))}</p><h2>${esc(t('tor.h'))}</h2><p class="note">${esc(t('tor.sub'))} ${esc(t('tor.base', { y: yrShort(a.be) }))}</p><div class="tornado">${body}</div></section>`;
}
function mcHtml(l, a, mc) {
  const w = vw() >= WIDE ? halfW() - 36 : pageW() - 32;
  const svg = fan(mc.bes, { w, stay: mc.stay, L: { aria: t('mc.aria'), later: t('mc.later'), year: t('mc.year'), stay: t('mc.stay', { n: mc.stay }) } });
  return `<section class="card mc"><p class="kick">${esc(t('mc.k', { n: mc.n }))}</p><h2>${esc(t('mc.ahead', { p: Math.round(mc.pAhead * 100), n: mc.stay }))}</h2>
<div class="legend"><span class="lg buy"><i></i>${esc(t('mc.legIn', { n: mc.stay }))}</span><span class="lg rent"><i></i>${esc(t('mc.legOut'))}</span></div>
<div class="plot">${svg}</div>
<p class="note">${esc(mc.p50 > HORIZON ? t('mc.mostNever', { p: Math.round(mc.never * 100), n: HORIZON }) : t('mc.half', { y: mc.p50, lo: mc.p10, hi: mc.p90 > HORIZON ? t('mc.never') : mc.p90 }))} ${esc(t('mc.how', { n: mc.n }))}</p></section>`;
}
function cashHtml(l, a) {
  const f = a.first, R = a.rules, pk = PACKS[l.pack] || PACKS.XX;
  const kv = (k, v, cls = '') => `<div class="kv ${cls}"><span>${esc(k)}</span><b class="num">${v}</b></div>`;
  return `<section class="card"><p class="kick">${esc(t('cash.k'))}</p><h2>${esc(t('cash.title'))}</h2>
<div class="cols"><div class="sub2"><h3>${esc(t('cash.day'))}</h3>
${kv(t('f.down'), money(a.down, l.cur))}${kv(t('cash.fees', { p: pct(a.price ? a.fees / a.price * 100 : 0) }), money(a.fees, l.cur))}${a.reno ? kv(t('f.reno'), money(a.reno, l.cur)) : ''}${kv(t('cash.total'), money(a.upfront, l.cur), 'sum')}
<p class="note">${esc(t('cash.loan', { v: money(a.loan0, l.cur), p: pct(a.price ? a.loan0 / a.price * 100 : 0, 0) }))}${a.price && a.down / a.price * 100 < pk.minDown ? ' ' + esc(t('cash.minDown', { p: pk.minDown })) : ''}</p></div>
<div class="sub2"><h3>${esc(t('cash.month'))}</h3>
${kv(t('cash.interest'), money(f.interest, l.cur))}${kv(t('cash.principal'), money(f.principal, l.cur))}${kv(t('cash.upkeep'), money(f.upkeep, l.cur))}${f.tax ? kv(t('cash.tax'), money(f.tax, l.cur)) : ''}${f.relief ? kv(t('cash.relief'), money(-f.relief, l.cur)) : ''}${kv(t('cash.owner'), money(f.ownerOut, l.cur), 'sum')}${kv(t('cash.rent'), money(f.rent, l.cur), 'sum rentrow')}
<p class="note">${esc(t(R.loan === 'target' ? 'cash.loanTarget' : 'cash.loanAnnuity', { to: R.loanTo, y: R.loanYears, n: l.term }))}</p></div></div></section>`;
}
function outHtml(l, a, mc) {
  if (!a.ok) return '';
  return `<div class="ddh"><p class="kick">${esc(t('dd.k'))}</p><h2>${esc(t('dd.h'))}</h2><p class="note">${esc(t('dd.sub'))}</p></div><div class="dgrid">${mcHtml(l, a, mc)}${tornadoHtml(a)}${bridgeHtml(l, a)}${cashHtml(l, a)}</div>
<p class="note limits">${esc(t('limits.short'))} <button class="link" data-act="tab" data-tab="rules">${esc(t('limits.more'))}</button></p>`;
}

function renderSeuil() {
  const l = cur();
  if (!l) return `<section class="hero welcome rise"><div class="archbox">${arch({ w: 240, span: 20, be: 8, stay: 12, mini: false, L: { you: '', end: '' } })}</div><h1 class="headline">${esc(t('none.h1'))}</h1><p class="hsub">${esc(t('none.sub'))}</p><div class="ctas"><button class="btn glow" data-act="loc-add">${ic('plus')}${esc(t('pl.add'))}</button><button class="btn ghost" data-act="ex-on">${esc(t('ex.on'))}</button></div></section>`;
  const a = ui.a = analyse(l), mc = a.ok ? monteCarlo(l) : null;
  ui.lv = a.ok ? levers(l, a) : [];
  return placesHtml() + exBanner() + `<div class="vgrid"><div class="g-hero" id="hero">${heroHtml(l, a, mc)}</div><div class="g-chart" id="chart">${a.ok ? chartHtml(l, a) : ''}</div><div class="g-lv" id="lv">${leversHtml(l, a)}</div></div><div id="out">${a.ok ? outHtml(l, a, mc) : ''}</div>`;
}

/* ---------- your figures ---------- */
const inp = (f, v, o = {}) => `<label class="fld${o.wide ? ' wide' : ''}"><span>${esc(o.label || t('f.' + f))}</span><span class="box"><input data-f="${f}" ${o.type === 'text' ? 'type="text" maxlength="40"' : 'type="text" inputmode="decimal" autocomplete="off" enterkeyhint="done"'} value="${esc(o.type === 'text' ? v ?? '' : shown(v))}" placeholder="${esc(o.ph || '')}">${o.unit ? `<i>${esc(o.unit)}</i>` : ''}</span>${o.hint ? `<small${o.hintId ? ` id="${o.hintId}"` : ''}>${esc(o.hint)}</small>` : ''}</label>`;
const fill = (v, min, max) => ((Number(v) - min) / (max - min) * 100).toFixed(1) + '%';
const slider = (f, v, min, max, step) => `<label class="sld"><span>${esc(t('g.' + f))}</span><output data-o="${f}" class="num">${pct(Number(v), 2)}</output><input data-f="${f}" type="range" min="${min}" max="${max}" step="${step}" value="${v}" style="--p:${fill(v, min, max)}"><span class="ends"><em>${pct(min, 0)}</em><em>${pct(max, 0)}</em></span></label>`;

/* SE-3: price and rent levels researched by Claude for this place */
let askBusy = false;
function researchHtml(l) {
  const r = l.research && l.research.data;
  const card = r ? `<div class="research"><p><b>${esc(t('ask.found', { p: r.place || l.name || '' }))}</b> ${r.price_m2 ? esc(t('ask.price', { v: money(r.price_m2, l.cur) })) : ''} ${r.rent_m2 ? esc(t('ask.rent', { v: new Intl.NumberFormat(loc(), { maximumFractionDigits: 1 }).format(r.rent_m2).replace(NNBSP, "\u00a0") + ' ' + l.cur })) : ''}</p><p class="note">${esc([r.period, t('ask.conf.' + (r.confidence || 'low')), r.note].filter(Boolean).join(' · '))}</p>${(r.sources || []).length ? `<p class="note">${r.sources.slice(0, 4).map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a>`).join(' · ')}</p>` : ''}${r.price_m2 && r.rent_m2 ? `<div class="row"><button class="btn sm" data-act="ask-use">${esc(t('ask.use'))}</button></div>` : ''}</div>` : '';
  return `<div class="row"><button class="btn sm ask" data-act="ask-place" ${askBusy ? 'disabled' : ''}>${ic('spark')}${esc(askBusy ? t('ask.wait') : t('ask.btn'))}</button></div>${card}`;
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
function liveHtml(l) {
  const a = ui.a && ui.a.ok ? ui.a : null;
  if (!a) return `<div class="live empty"><span class="lvname">${esc(nameOf(l))}</span><span class="lvtag">${esc(t('hero.empty'))}</span></div>`;
  const chip = chipOf(a), ahead = a.at.adv >= 0;
  return `<div class="live ${ahead ? 'isBuy' : 'isRent'}"><div class="lva">${archOf(a, 64, true)}<b class="num">${a.be === null ? HORIZON + '+' : Math.max(1, a.be)}</b></div><div class="lvx"><span class="lvname">${FLAG[l.pack] || ''} ${esc(nameOf(l))}</span><span class="lvtag ${chip.cls}">${esc(chip.txt)}</span><span class="lvsub">${rich(t(ahead ? 'live.buy' : 'live.rent', { n: a.stay, v: moneyC(Math.abs(a.at.adv), l.cur) }))}</span></div><button class="btn sm ghost2" data-act="tab" data-tab="seuil">${esc(t('fig.see'))}</button></div>`;
}
function renderFigures() {
  const l = cur();
  if (!l) return renderSeuil();
  ui.a = analyse(l);
  const p = PACKS[l.pack] || PACKS.XX, T = totals(l), R = rulesFor(l), per = l.mode === 'sqm';
  const packs = PACK_ORDER.map(k => `<option value="${k}"${k === l.pack ? ' selected' : ''}>${FLAG[k]} ${esc(t('pack.' + k))}</option>`).join('');
  const regions = p.regions ? `<label class="fld"><span>${esc(t('f.region'))}</span><span class="box"><select data-f="region">${p.regions.map(r => `<option value="${r[0]}"${r[0] === (l.region || p.region) ? ' selected' : ''}>${esc(r[1])} · ${pct(r[2], 2)}</option>`).join('')}</select></span></label>` : '';
  const curSel = l.pack === 'XX' ? `<label class="fld"><span>${esc(t('f.cur'))}</span><span class="box"><select data-f="cur">${CURRENCIES.map(c => `<option${c === l.cur ? ' selected' : ''}>${c}</option>`).join('')}</select></span></label>` : '';
  const u = per ? l.cur + '/m²' : l.cur;
  const rules = RULE_FIELDS.map(k => {
    const base = k === 'transfer' && p.regions ? (p.regions.find(r => r[0] === (l.region || p.region)) || [0, 0, p.transfer])[2] : p[k];
    const v = l.ov && l.ov[k] !== undefined ? l.ov[k] : '';
    if (k === 'cgtFree') return `<label class="fld"><span>${esc(t('r.cgtFree'))}</span><span class="box"><select data-ov="cgtFree"><option value=""${v === '' ? ' selected' : ''}>${esc(t('r.pack'))}: ${esc(cgtWord(p.cgtFree))}</option><option value="0"${v === 0 ? ' selected' : ''}>${esc(cgtWord(0))}</option><option value="null"${v === null ? ' selected' : ''}>${esc(cgtWord(null))}</option>${[2, 5, 10].map(n => `<option value="${n}"${v === n ? ' selected' : ''}>${esc(cgtWord(n))}</option>`).join('')}</select></span></label>`;
    return `<label class="fld"><span>${esc(t('r.' + k))}</span><span class="box"><input data-ov="${k}" type="text" inputmode="decimal" autocomplete="off" value="${esc(shown(v))}" placeholder="${esc(shown(base))}"><i>%</i></span></label>`;
  }).join('');
  const nOv = Object.keys(l.ov || {}).length, auto = Math.round(T.price * R.usualDown / 100);
  const grp = (icon, h, body, d) => `<section class="card fgroup rise" style="--d:${d}"><h2 class="gh"><span class="gi">${ic(icon)}</span>${esc(h)}</h2>${body}</section>`;
  return (ui.ph = placesHtml()) + `<div class="fhead rise"><p class="kick">${esc(t('fig.k'))}</p><h1 class="ptitle">${esc(t('fig.h1'))}</h1><p class="psub">${esc(t('fig.sub'))}</p></div>
<div class="fgrid"><div class="g-live" id="live">${ui.lh = liveHtml(l)}</div><div class="g-groups">
${grp('home', t('form.home'), `<div class="grid">${inp('name', l.name, { type: 'text', wide: 1, ph: t('f.namePh') })}
<label class="fld"><span>${esc(t('f.pack'))}</span><span class="box"><select data-f="pack">${packs}</select></span></label>${regions}${curSel}
<div class="fld wide"><span>${esc(t('f.mode'))}</span><div class="seg" role="group"><button data-act="mode" data-m="total" aria-pressed="${!per}">${esc(t('f.modeTotal'))}</button><button data-act="mode" data-m="sqm" aria-pressed="${per}">${esc(t('f.modeSqm'))}</button></div></div>
${inp('sqm', l.sqm, { unit: 'm²' })}${inp('price', l.price || '', { unit: u })}${inp('rent', l.rent || '', { unit: u, hint: t('f.rentHint') })}</div>
<p class="note derived" id="derived">${derivedText(l, T)}</p>${researchHtml(l)}`, 1)}
${grp('coin', t('form.money'), `<div class="grid">${inp('down', l.down ?? '', { unit: l.cur, ph: T.price ? String(auto) : '', hintId: 'downHint', hint: downHint(l) })}${inp('reno', l.reno || '', { unit: l.cur, hint: t('f.renoHint') })}
${inp('rate', l.rate, { unit: '%' })}${inp('fixYears', l.fixYears || '', { unit: t('u.years'), hint: t('f.fixHint') })}${Number(l.fixYears) > 0 ? inp('rate2', l.rate2 ?? '', { unit: '%', ph: shown(l.rate), hint: t('f.rate2Hint') }) : ''}${R.loan === 'annuity' ? inp('term', l.term, { unit: t('u.years') }) : ''}${inp('stay', l.stay, { unit: t('u.years'), hint: t('f.stayHint') })}</div>`, 2)}
${grp('wave', t('form.guess'), `<p class="note">${esc(t('form.guessSub'))}</p>${historyHtml(l)}<div class="slds">${slider('gPrice', l.gPrice, -2, 8, 0.25)}${slider('gRent', l.gRent, -2, 8, 0.25)}${slider('ret', l.ret, 0, 10, 0.25)}</div>`, 3)}
<section class="card fgroup rise" style="--d:4"><details class="more"${S.ui.open.rules ? ' open' : ''} data-open="rules"><summary><span class="gh"><span class="gi">${ic('list')}</span>${esc(t('form.rules'))}</span>${nOv ? ` <em>${esc(t('form.changed', { n: nOv }))}</em>` : ''}</summary>
<p class="note">${esc(t('form.rulesSub', { p: t('pack.' + l.pack) }))}</p><div class="grid">${rules}</div>
<label class="fld wide"><span>${esc(t('r.loan'))}</span><span class="box"><select data-ov="loan"><option value="">${esc(t('r.pack'))}: ${esc(t('r.loan.' + p.loan))}</option><option value="annuity"${l.ov && l.ov.loan === 'annuity' ? ' selected' : ''}>${esc(t('r.loan.annuity'))}</option><option value="target"${l.ov && l.ov.loan === 'target' ? ' selected' : ''}>${esc(t('r.loan.target'))}</option></select></span></label>
${nOv ? `<div class="row"><button class="btn sm" data-act="ov-reset">${esc(t('form.rulesReset'))}</button></div>` : ''}</details></section>
<div class="row end"><button class="link danger" data-act="loc-del">${esc(t('loc.del'))}</button></div></div></div>`;
}
function downHint(l) { const R = rulesFor(l), auto = Math.round(totals(l).price * R.usualDown / 100); return l.down == null || l.down === '' ? t('f.downAuto', { p: R.usualDown, v: money(auto, l.cur) }) : t('f.downHint'); }
const cgtWord = v => v === null ? t('r.cgt.always') : v === 0 ? t('r.cgt.never') : t('r.cgt.after', { n: v });
function derivedText(l, T) {
  if (!(T.price > 0) || !(T.sqm > 0)) return '';
  const bits = [t('d.sqm', { v: money(T.price / T.sqm, l.cur) })];
  if (T.rent > 0) { bits.push(t('d.rentSqm', { v: new Intl.NumberFormat(loc(), { maximumFractionDigits: 1 }).format(T.rent / T.sqm).replace(NNBSP, "\u00a0") + ' ' + l.cur })); bits.push(t('d.ratio', { n: num1(T.price / (T.rent * 12)) })); }
  if (l.mode === 'sqm') bits.unshift(t('d.total', { p: money(T.price, l.cur), r: money(T.rent, l.cur) }));
  return esc(bits.join(' · '));
}


/* typing only redraws the results, so the field keeps the cursor; a burst of keystrokes or a slider drag is
   worked out once it pauses (the levers and the 400 futures are a few hundred runs of the model) */
let refT = 0;
function refreshSoon() { clearTimeout(refT); refT = setTimeout(refresh, 70); }
function refresh() {
  clearTimeout(refT);
  const l = cur(); if (!l) return;
  $('#main').classList.remove('anim');            // typing never replays the entrance
  const set = (id, html) => { const e = document.getElementById(id); if (e) e.innerHTML = html; };
  if (S.ui.tab === 'figures') {
    ui.a = analyse(l);
    const lh = liveHtml(l); if (ui.lh !== lh) { set('live', lh); ui.lh = lh; }   // unchanged parts stay put, so a tap that blurs a field still lands set('derived', derivedText(l, totals(l)));
    const dh = document.getElementById('downHint'); if (dh) dh.textContent = downHint(l);
    const di = document.querySelector('[data-f=down]'); if (di && document.activeElement !== di) di.placeholder = String(Math.round(totals(l).price * rulesFor(l).usualDown / 100) || '');
    const pl = document.querySelector('.places'), ph = placesHtml(); if (pl && ui.ph !== ph) { pl.outerHTML = ph; ui.ph = ph; }
    return;
  }
  if (S.ui.tab !== 'seuil') return;
  const a = ui.a = analyse(l), mc = a.ok ? monteCarlo(l) : null;
  ui.lv = a.ok ? levers(l, a) : [];
  set('hero', heroHtml(l, a, mc)); set('chart', a.ok ? chartHtml(l, a) : ''); set('lv', leversHtml(l, a)); set('out', a.ok ? outHtml(l, a, mc) : '');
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
  const head = `<div class="fhead rise"><p class="kick">${esc(t('cmp.k'))}</p><h1 class="ptitle">${esc(t('cmp.h1'))}</h1><p class="psub">${esc(t('cmp.sub'))}</p></div>`;
  if (S.locs.length < 2) return head + `<section class="card rise"><p>${esc(t('cmp.need'))}</p><div class="row"><button class="btn glow" data-act="loc-add">${ic('plus')}${esc(t('pl.add'))}</button></div></section>`;
  const A = S.locs.filter(l => S.cmp.includes(l.id)).map(l => ({ l, a: analyse(l) })).filter(x => x.a.ok);
  const picks = `<div class="chips">${S.locs.map(l => `<button class="chip" data-act="cmp" data-id="${l.id}" aria-pressed="${S.cmp.includes(l.id)}">${FLAG[l.pack] || ''} ${esc(nameOf(l))}</button>`).join('')}</div>`;
  if (!A.length) return head + `<p class="psub">${esc(t('cmp.pick'))}</p>${picks}`;
  const best = Math.min(...A.map(x => x.a.be ?? 99)), win = A.find(x => (x.a.be ?? 99) === best && best < 99);
  const cards = A.map((x, i) => {
    const chip = chipOf(x.a), w = x === win;
    return `<button class="ccard rise${w ? ' win' : ''}" style="--d:${i + 1}" data-act="loc-open" data-id="${x.l.id}"><span class="cn"><i class="dot c${i}"></i>${FLAG[x.l.pack] || ''} ${esc(nameOf(x.l))}</span><span class="ca">${archOf(x.a, 96, true)}<b class="num">${x.a.be === null ? HORIZON + '+' : Math.max(1, x.a.be)}</b></span><span class="cc ${chip.cls}">${esc(chip.txt)}</span><span class="cs num ${x.a.at.adv >= 0 ? 'pos' : 'neg'}">${esc(t('cmp.atStay', { n: x.a.stay }))} ${signed(x.a.at.adv, x.l.cur)}</span>${w ? `<span class="crown">${esc(t('cmp.firstTag'))}</span>` : ''}</button>`;
  }).join('');
  const span = Math.min(HORIZON, Math.max(15, ...A.map(x => Math.max(x.a.stay, x.a.be ?? 0) + 5)));
  const svg = compareLines(A.map(x => ({ name: nameOf(x.l), vals: x.a.rows.map(r => r.adv / x.a.price * 100) })), { w: pageW() - 36, span, aria: t('cmp.aria') });
  const row = (k, f) => `<tr><th scope="row">${esc(t(k))}</th>${A.map((x, i) => `<td class="num">${f(x, i)}</td>`).join('')}</tr>`;
  return head + picks + `<div class="ccards">${cards}</div>
<p class="lead2 rise">${win ? rich(t('cmp.first', { n: nameOf(win.l), y: best })) : esc(t('cmp.firstNone', { n: HORIZON }))}</p>
<section class="card rise" style="--d:2"><p class="kick">${esc(t('cmp.chartK'))}</p><h2>${esc(t('cmp.chartH'))}</h2><div class="plot">${svg}</div><p class="note cap">${esc(t('cmp.cap'))}</p></section>
<section class="card rise" style="--d:3"><p class="kick">${esc(t('cmp.tableK'))}</p><div class="scroll"><table class="tbl cmp"><thead><tr><th></th>${A.map((x, i) => `<th><i class="dot c${i}"></i>${esc(nameOf(x.l))}</th>`).join('')}</tr></thead><tbody>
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
  const chips = `<div class="chips">${PACK_ORDER.map(x => `<button class="chip" data-act="rules-pack" data-k="${x}" aria-pressed="${x === k}">${FLAG[x]} ${esc(t('pack.' + x))}</button>`).join('')}</div>`;
  const line = (f, v) => `<tr><th scope="row">${esc(t('r.' + f))}<small>${esc(t('rx.' + f))}</small></th><td class="num">${v}</td></tr>`;
  const reg = p.regions ? `<p class="note">${esc(t('rules.regions'))} ${p.regions.map(r => `${esc(r[1])} ${pct(r[2], 2)}`).join(' · ')}</p>` : '';
  const src = p.src.length ? `<h3>${esc(t('rules.src'))}</h3><ul class="src">${p.src.map(s => `<li><a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a></li>`).join('')}</ul>` : '';
  return `<div class="fhead rise"><p class="kick">${esc(t('rules.k'))}</p><h1 class="ptitle">${esc(t('rules.h1'))}</h1><p class="psub">${esc(t('rules.sub', { d: new Date(PACKS_ASOF + 'T12:00').toLocaleDateString(loc(), { day: 'numeric', month: 'long', year: 'numeric' }) }))}</p></div>${chips}
<section class="card rise" style="--d:1"><h2>${FLAG[k]} ${esc(t('pack.' + k))} <span class="curtag">${p.cur}</span></h2><table class="tbl rules"><tbody>
${RULE_FIELDS.filter(f => f !== 'cgtFree').map(f => line(f, pct(p[f], 3))).join('')}
<tr><th scope="row">${esc(t('r.cgtFree'))}<small>${esc(t('rx.cgtFree'))}</small></th><td class="txt">${esc(cgtWord(p.cgtFree))}</td></tr>
<tr><th scope="row">${esc(t('r.loan'))}<small>${esc(t('rx.loan'))}</small></th><td class="txt">${esc(t('r.loan.' + p.loan))}${p.loan === 'target' ? ` (${p.loanTo} %, ${p.loanYears} ${esc(t('u.years'))})` : ''}</td></tr>
${line('rate', pct(p.rate, 2))}${line('minDown', pct(p.minDown, 0))}${line('usualDown', pct(p.usualDown, 0))}
</tbody></table>${reg}<p class="note">${esc(t('rules.note.' + k))}</p>${src}</section>
<section class="card rise" style="--d:2"><p class="kick">${esc(t('method.k'))}</p><h2>${esc(t('method.h'))}</h2><ol class="steps">${[1, 2, 3, 4, 5, 6].map(i => `<li>${esc(t('method.' + i, { n: HORIZON }))}</li>`).join('')}</ol></section>
<section class="card rise" style="--d:3"><p class="kick">${esc(t('limits.k'))}</p><h2>${esc(t('limits.h'))}</h2>${[1, 2, 3, 4].map(i => `<p class="note">${esc(t('limits.' + i))}</p>`).join('')}</section>`;
}

/* ---------- settings ---------- */
function renderSettings() {
  const email = ui.session, on = window.Cloud && window.Cloud.configured();
  return `<div class="fhead rise"><p class="kick">${esc(t('set.k'))}</p><h1 class="ptitle">${esc(t('set.h1'))}</h1></div>
<section class="card rise" style="--d:1"><h2>${esc(t('set.lang'))}</h2><div class="seg" role="group"><button data-act="lang" data-l="en" aria-pressed="${lang() === 'en'}">English</button><button data-act="lang" data-l="fr" aria-pressed="${lang() === 'fr'}">Français</button></div></section>
<section class="card rise" style="--d:2"><h2>${esc(t('set.sync'))}</h2><p class="note" id="syncStatus">${esc(!on ? t('sync.none') : email ? t('sync.on', { e: email }) : t('sync.off'))}</p>${on ? `<div class="row"><button class="btn sm" data-act="sync">${ic('cloud')}${esc(email ? t('sync.manage') : t('sync.signin'))}</button></div>` : ''}<p class="note">${esc(t('sync.private'))}</p></section>
<section class="card rise" style="--d:3"><h2>${esc(t('set.ideas'))}</h2><p class="note">${esc(t('ideas.sub'))}</p><label class="fld wide"><span>${esc(t('ideas.link'))}</span><span class="box"><input type="url" data-inbox value="${esc(S.inbox || '')}" placeholder="https://docs.google.com/…"></span></label>${S.inbox ? `<div class="row"><a class="btn sm" href="${esc(S.inbox)}" target="_blank" rel="noopener">${esc(t('ideas.open'))}</a></div>` : ''}</section>
<section class="card rise" style="--d:4"><h2>${esc(t('set.data'))}</h2><div class="row"><button class="btn sm" data-act="export">${esc(t('data.export'))}</button><label class="btn sm">${esc(t('data.import'))}<input type="file" accept="application/json,.json" data-import hidden></label></div>
<div class="row" style="margin-top:12px">${S.locs.some(l => l.ex) ? `<button class="btn sm" data-act="ex-off">${esc(t('ex.off'))}</button>` : `<button class="btn sm" data-act="ex-on">${esc(t('ex.on'))}</button>`}<button class="btn sm danger" data-act="reset">${esc(t('data.reset'))}</button></div></section>
<p class="note limits">${esc(t('limits.short'))}</p>`;
}

/* ---------- shell ---------- */
const TAB_ICON = { seuil: 'arch', figures: 'sliders', compare: 'bars', rules: 'book', settings: 'gear' };
/* the big year counts up when a screen or a place opens */
function countUp() {
  document.querySelectorAll('[data-count]').forEach(el => {
    const n = Number(el.dataset.count), sup = el.querySelector('sup'), tail = sup ? sup.outerHTML : '', t0 = performance.now(), D = 900;
    const step = now => { const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 3); el.innerHTML = Math.round(n * e) + tail; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
/* anim: the entrance animation runs when a screen or a place opens, never while typing or after a what-if */
export function render(anim = false) {
  document.documentElement.lang = lang();
  const tab = TABS.includes(S.ui.tab) ? S.ui.tab : 'seuil';
  $('#tabs').innerHTML = `<div class="tabbar">${TABS.map(k => `<button data-act="tab" data-tab="${k}" ${k === tab ? 'aria-current="page"' : ''}>${ic(TAB_ICON[k])}<span>${esc(t('tab.' + k))}</span></button>`).join('')}</div>`;
  const sb = $('#syncBtn'); if (sb) sb.setAttribute('aria-label', t('set.sync'));
  const m = $('#main');
  m.classList.toggle('anim', anim && !reduced());
  clearTimeout(render.t); if (anim) render.t = setTimeout(() => m.classList.remove('anim'), 2200);
  m.dataset.tab = tab;
  m.innerHTML = { seuil: renderSeuil, figures: renderFigures, compare: renderCompare, rules: renderRules, settings: renderSettings }[tab]();
  if (anim && !reduced()) countUp();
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
  else if (a === 'loc-open') { S.ui.loc = el.dataset.id; S.ui.tab = 'seuil'; ui.lvAll = false; saveUi(); go(() => { render(true); window.scrollTo(0, 0); }); }
  else if (a === 'goto') { const e = document.getElementById(el.dataset.to); if (e) e.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }); }
  else if (a === 'lever') {
    const l = cur(), x = ui.lv[Number(el.dataset.i)]; if (!l || !x || !x.patch) return;
    const before = JSON.parse(JSON.stringify(l)), label = el.textContent;
    edit(y => Object.assign(y, x.patch)); render();
    ui.undo = () => { const i = S.locs.findIndex(q => q.id === before.id); if (i < 0) return; S.locs[i] = before; save(); render(); toast(t('lv.undone')); };
    toast(t('lv.done', { x: label }), true);
  }
  else if (a === 'undo') { const f = ui.undo; ui.undo = null; if (f) f(); }
  else if (a === 'lv-all') { ui.lvAll = !ui.lvAll; const l = cur(); if (l && ui.a) { $('#main').classList.remove('anim'); const e = document.getElementById('lv'); if (e) e.innerHTML = leversHtml(l, ui.a); } }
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
  else if (a === 'sync') { if (window.Cloud && window.Cloud.configured()) window.Cloud.dialog(() => window.appSync && window.appSync()); else toast(t('sync.none')); }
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
    const l = newLoc(f.pack.value, f.name.value.trim()); S.locs.push(l); S.ui.loc = l.id; if (S.cmp.length < 4) S.cmp.push(l.id); S.ui.tab = 'figures'; save(); closeSheet(); render(true); window.scrollTo(0, 0);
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
