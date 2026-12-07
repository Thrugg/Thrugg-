/* Grand Tour — every screen. Reads the state, draws HTML, handles taps through data-act. */
import { CANDIDATES, CANDIDATES_ASOF } from './candidates.js';
import { staysOf, newStay, fitPar, hikesNear, usePar, PAR_DEFAULT } from './engine.js';
import { S, save, saveUi, reset, blank, examples, setInbox, exportBackup, importBackup } from './store.js';
import { NUMERALS, DEFAULT_NAMES, DEFAULT_BANDS, CRITERIA, FACILITIES, PAR, MEMORABLE, gradeOf, gradeSource, gradeFromRate, experience, scoredCount, valueOf, km, driveOf, hasPin, applyFilters, stats, ranking, cleanBands, fmtDrive } from './engine.js';
import { compass, valueChart, realMap } from './atlas.js';
import { poster } from './poster.js';
import { concierge, member, journal, featured } from './concierge.js';
import { parseLink, search as findHotels, details as hotelDetails, driveMin, placeOf } from './lookup.js';
import { t, setLang, lang } from './i18n.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TABS = ['atlas', 'carnet', 'ladder', 'settings'], CURS = ['EUR', 'CHF', 'GBP', 'USD', 'DKK', 'PLN', 'CZK'];
const ui = { session: undefined, draft: null, map: null, finding: false, found: null, jrAll: false, add: null };
const loc = () => lang() === 'fr' ? 'fr-FR' : 'en-GB';
const nf = {};
const money = v => { const k = loc() + S.cur; nf[k] = nf[k] || new Intl.NumberFormat(loc(), { style: 'currency', currency: S.cur, maximumFractionDigits: 0 }); return nf[k].format(Math.round(v || 0)); };
const sg = v => (v >= 0 ? '+' : '−') + Math.abs(Math.round(v));
const monthOf = d => d ? new Date(d + 'T12:00').toLocaleDateString(loc(), { month: 'short', year: 'numeric' }) : '';
const width = () => Math.min(640, document.documentElement.clientWidth) - 40;
const ctx = () => ({ bands: S.bands, home: S.home });
const gname = g => S.names[g - 1] || DEFAULT_NAMES[g - 1];
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600); }
function sheet(html) { const d = $('#sheet'); d.innerHTML = html; if (!d.open) d.showModal(); d.scrollTop = 0; }
const closeSheet = () => { const d = $('#sheet'); if (d.open) d.close(); ui.draft = null; ui.found = null; ui.add = null; };

/* the embossed plate: five stars, the numeral, the grade's name */
const plate = (g, big) => `<span class="plate${big ? ' big' : ''}${g ? ' g' + g : ' g0'}" aria-label="${g ? esc(t('plate.aria', { n: NUMERALS[g - 1], name: gname(g) })) : esc(t('plate.none'))}"><i aria-hidden="true">★★★★★</i><b aria-hidden="true">${g ? NUMERALS[g - 1] : '–'}</b>${big ? `<em aria-hidden="true">${g ? esc(gname(g)) : esc(t('plate.none'))}</em>` : ''}</span>`;
const bandText = g => g === 1 ? t('band.under', { v: money(S.bands[0]) }) : g === 5 ? t('band.over', { v: money(S.bands[3]) }) : t('band.between', { a: money(S.bands[g - 2]), b: money(S.bands[g - 1]) });
const driveText = h => { const d = driveOf(h, S.home); return !d ? '' : d.min < 15 ? t('drive.here', { home: S.home.name }) : t(d.est ? 'drive.est' : 'drive.real', { v: fmtDrive(d.min), home: S.home.name }); };

/* *bold* and ~gold figure~ in the concierge's lines */
const rich = str => esc(str).replace(/\*([^*]+)\*/g, '<b>$1</b>').replace(/~([^~]+)~/g, '<em class="fig">$1</em>');
const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const awayText = h => { const d = driveOf(h, S.home); return !d ? '' : d.min < 15 ? t('drive.here', { home: S.home.name }) : t(d.est ? 'drive.awayEst' : 'drive.away', { v: fmtDrive(d.min), home: S.home.name }); };
const art = (h, g, o = {}) => poster(h, g, { label: o.label || '', uid: o.uid || '', crest: o.crest, frame: o.frame, tall: o.tall });
const nf0 = v => new Intl.NumberFormat(loc()).format(Math.round(v || 0));

/* ---------- atlas ---------- */
function shown() { return applyFilters(S.hotels, S.ui.f, ctx()); }
function sorted(list) {
  const by = S.ui.sort, key = h => by === 'grade' ? -(gradeOf(h, S.bands) || 0) : by === 'value' ? -(valueOf(h, S.bands, S.weights) ?? -999) : by === 'name' ? 0 : (driveOf(h, S.home) || { min: 1e9 }).min;
  return [...list].sort((a, b) => key(a) - key(b) || a.name.localeCompare(b.name));
}
const pins = list => list.filter(hasPin).map(h => ({ id: h.id, name: h.name, lat: Number(h.lat), lon: Number(h.lon), min: (driveOf(h, S.home) || { min: 0 }).min, grade: gradeOf(h, S.bands), stayed: h.status === 'stayed' }));
/* GT-2: Cordée's catalogue, read once (same site) */
let HIKES = null;
function loadHikes() { if (HIKES) return; HIKES = []; fetch('../data/hikes.json').then(r => r.ok ? r.json() : []).then(j => { HIKES = Array.isArray(j) ? j : []; if (S.ui.tab === 'atlas' && !$('#sheet').open) render(); }).catch(() => { }); }
const nearOf = h => HIKES && HIKES.length ? hikesNear(h, HIKES, 30) : [];
/* GT-4: hotel ideas from Claude, kept for the session */
let ideas = null, ideasBusy = false;
function ideasHtml() {
  const rows = ideas ? (ideas.hotels || []).map((x, i) => { const on = S.hotels.some(h => h.name.toLowerCase() === String(x.name).toLowerCase()); return `<div class="idea"><span><b class="hname">${esc(x.name)}</b><small>${esc([x.town, x.country].filter(Boolean).join(', '))}${x.drive_h ? ' · ' + esc(t('idea.drive', { h: x.drive_h })) : ''}${x.rate ? ' · ' + esc(t('idea.rate', { v: money(x.rate), s: x.season || '' })) : ''}</small><small>${esc(x.why || '')}</small></span>${on ? `<small class="onlist">${esc(t('idea.listed'))}</small>` : `<button class="btn sm" data-act="idea-add" data-i="${i}">${esc(t('idea.add'))}</button>`}</div>`; }).join('') : '';
  return `<section class="card ideas"><h3>${esc(t('idea.h'))}</h3><p class="note">${esc(t('idea.sub'))}</p><div class="row"><button class="btn sm" data-act="ideas" ${ideasBusy ? 'disabled' : ''}>${esc(ideasBusy ? t('idea.wait') : t('idea.btn'))}</button></div>${rows}</section>`;
}
function candHtml() {
  const list = CANDIDATES.filter(c => !S.hotels.some(h => h.name.toLowerCase() === c.name.toLowerCase())).slice(0, 6);
  if (!list.length) return '';
  return `<section class="card ideas"><h3>${esc(t('cand.h'))}</h3><p class="note">${esc(t('cand.sub', { d: CANDIDATES_ASOF || '' }))}</p>${list.map(c => `<div class="idea"><span><b class="hname">${esc(c.name)}</b><small>${esc(c.place)}${c.ref ? ' · ' + esc(t('idea.rate', { v: money(c.ref), s: c.season || '' })) : ''}</small>${c.why ? `<small>${esc(c.why)}</small>` : ''}</span><button class="btn sm" data-act="cand-add" data-n="${esc(c.name)}">${esc(t('idea.add'))}</button></div>`).join('')}</section>`;
}
function weekendHtml() {
  if (!HIKES || !HIKES.length) return '';
  const top = S.hotels.map(h => ({ h, near: nearOf(h) })).filter(x => x.near.length >= 2).sort((a, b) => (a.h.status === 'wish' ? 0 : 1) - (b.h.status === 'wish' ? 0 : 1) || b.near.length - a.near.length).slice(0, 3);
  if (!top.length) return '';
  return `<section class="card weekend"><h3>${esc(t('wk.h'))}</h3>${top.map(x => `<button class="wkrow" data-act="open" data-id="${x.h.id}"><b>${esc(x.h.name)}</b><small>${esc(t('wk.line', { n: x.near.length, d: x.near.filter(y => y.dog).length, a: x.near[0].h.n }))}</small></button>`).join('')}</section>`;
}
function cardHtml(h) {
  const g = gradeOf(h, S.bands), e = experience(h, S.weights), v = valueOf(h, S.bands, S.weights), bits = [];
  if (e !== null) bits.push(`<span class="exp">${esc(t('card.exp', { n: Math.round(e) }))}</span>`);
  if (v !== null) bits.push(`<span class="${v >= 0 ? 'up' : 'down'}">${esc(t('card.value', { v: sg(v) }))}</span>`);
  const nh = nearOf(h); if (nh.length) bits.push(esc(t('card.hikes', { n: nh.length })));
  const has = FACILITIES.filter(k => h.has && h.has[k]).map(k => `<i>${esc(t('has.' + k))}</i>`).join('');
  const st = h.status === 'stayed' ? (h.from ? t('card.stayedOn', { m: monthOf(h.from) }) : t('card.stayed')) : t('card.wish');
  return `<button class="pcard" data-act="open" data-id="${h.id}"><span class="pc-art">${art(h, g, { uid: 'c' })}<span class="pc-st ${h.status === 'stayed' ? 'on' : ''}">${esc(st)}</span></span>
<span class="pc-body">${plate(g)}${g ? `<span class="pc-g">${esc(gname(g))}</span>` : ''}<b class="hname">${esc(h.name || t('hotel.unnamed'))}</b><span class="hplace">${esc([h.place, awayText(h)].filter(Boolean).join(' · '))}</span>${bits.length ? `<span class="hmeta">${bits.join(' · ')}</span>` : ''}${has ? `<span class="tags">${has}</span>` : ''}</span></button>`;
}
function filtersHtml() {
  const f = S.ui.f, chip = (act, val, label, on) => `<button class="chip" data-act="${act}" data-v="${val}" aria-pressed="${on}">${label}</button>`;
  return `<div class="filters"><div class="chips">${['all', 'stayed', 'wish'].map(k => chip('f-status', k, esc(t('f.' + k)), f.status === k)).join('')}</div>
<div class="chips">${[1, 2, 3, 4, 5].map(g => chip('f-grade', g, `<b class="rn">${NUMERALS[g - 1]}</b>`, f.grades.includes(g))).join('')}<span class="sep"></span>${['pool', 'sauna', 'parking', 'dog'].map(k => chip('f-has', k, esc(t('has.' + k)), !!f[k])).join('')}</div>
<div class="selrow"><label><span>${esc(t('f.drive', { home: S.home.name }))}</span><select data-f="drive">${[0, 2, 4, 6, 8].map(n => `<option value="${n}"${Number(f.drive) === n ? ' selected' : ''}>${n ? esc(t('f.within', { n })) : esc(t('f.any'))}</option>`).join('')}</select></label><label><span>${esc(t('sort.by'))}</span><select data-f="sort">${['drive', 'grade', 'value', 'name'].map(k => `<option value="${k}"${S.ui.sort === k ? ' selected' : ''}>${esc(t('sort.' + k))}</option>`).join('')}</select></label></div></div>`;
}
function stageHtml(list) {
  const p = pins(list);
  if (S.ui.view === 'map') return `<div id="map" class="map"></div><p class="note cap">${esc(t('map.cap'))}</p>`;
  return `<div class="stage">${compass(p, { w: width(), home: S.home, L: { n: t('c.n'), e: t('c.e'), s: t('c.s'), w: t('c.w'), aria: t('c.aria', { home: S.home.name }), hours: n => t('c.hours', { n }) } })}</div><p class="note cap">${esc(t('c.cap', { home: S.home.name }))}${list.length > p.length ? ' ' + esc(t('c.unpinned', { n: list.length - p.length })) : ''}</p>`;
}
function heroHtml() {
  const c = { bands: S.bands, weights: S.weights, home: S.home, today: todayIso() }, f = featured(S.hotels, c); if (!f) return '';
  const h = f.h, g = gradeOf(h, S.bands), k = f.why === 'soon' ? t('hero.soon', { d: f.d }) : t('hero.' + f.why);
  const has = FACILITIES.filter(x => h.has && h.has[x]).slice(0, 4).map(x => `<i>${esc(t('has.' + x))}</i>`).join('');
  return `<button class="hero rise ${g >= 4 ? 'night' : 'day'}" data-act="open" data-id="${h.id}" aria-label="${esc(k + ': ' + h.name)}"><span class="hero-art">${art(h, g, { uid: 'h', crest: false, frame: false, tall: 170 })}</span><span class="hero-veil"></span>
<span class="hero-txt"><span class="hero-top"><span class="eyebrow">${esc(k)}</span>${plate(g)}</span><span class="hero-name">${esc(h.name)}</span><span class="hero-place">${esc([h.place, awayText(h)].filter(Boolean).join(' · '))}</span></span>
${has ? `<span class="hero-tags">${has}</span>` : ''}</button>`;
}
function conciergeHtml() {
  const lines = concierge(S.hotels, { bands: S.bands, weights: S.weights, home: S.home, today: todayIso(), near: h => nearOf(h).length });
  if (!lines.length) return '';
  const hr = new Date().getHours(), when = t(hr < 12 ? 'cc.morning' : hr < 18 ? 'cc.afternoon' : 'cc.evening');
  const vars = x => { const h = x.act.id && S.hotels.find(y => y.id === x.act.id), v = { ...x.v };
    if (v.min !== undefined && h) v.drive = awayText(h); if (v.g) { v.gn = NUMERALS[v.g - 1]; v.gname = gname(v.g); } if (v.c) { v.c = t('x.' + v.c); v.top = t('x.' + v.top).toLowerCase(); }
    if (v.a !== undefined) v.a = new Intl.NumberFormat(loc(), { maximumFractionDigits: 1 }).format(v.a); return v; };
  const btn = x => { const a = x.act; return `<button class="cc-go" data-act="${a.act}"${a.id ? ` data-id="${a.id}"` : ''}${a.tab ? ` data-tab="${a.tab}"` : ''}>${esc(t('cca.' + x.k))}<span aria-hidden="true">→</span></button>`; };
  return `<section class="cc rise"><div class="cc-head"><span class="cc-bell" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 17h14M6.5 17a5.5 5.5 0 0 1 11 0M12 9.6V8M10.6 8h2.8M3.5 19.5h17"/></svg></span><div><p class="eyebrow">${esc(t('cc.k'))}</p><h2>${esc(t('cc.h', { when }))}</h2></div></div>
<ul class="cc-list">${lines.map(x => `<li class="${x.tone}"><p>${rich(t('cc.' + x.k, vars(x)))}</p>${btn(x)}</li>`).join('')}</ul></section>`;
}
function stripHtml() {
  const st = stats(S.hotels, S.bands, S.weights), m = member(S.hotels, S.bands, S.weights, todayIso());
  const tile = (k, n, extra = '', act = '') => `<div class="st"${act}><span>${esc(k)}</span><b><em data-count="${n}">${nf0(n)}</em>${extra}</b></div>`;
  return `<div class="strip rise">${tile(t('strip.stays'), st.visits, '', ' data-act="tab" data-tab="carnet" role="button" tabindex="0"')}${tile(t('strip.wishes'), st.wishes)}${tile(t('strip.nights'), st.nights)}<div class="st" data-act="tab" data-tab="ladder" role="button" tabindex="0"><span>${esc(t('strip.grades'))}</span><b><em data-count="${m.unlocked}">${m.unlocked}</em><i> ${esc(t('strip.of5'))}</i></b><span class="pips" aria-hidden="true">${m.grades.map((x, i) => `<i class="${x ? 'on' : ''}">${NUMERALS[i]}</i>`).join('')}</span></div></div>`;
}
function renderAtlas() {
  const list = sorted(shown());
  const ex = S.hotels.some(h => h.ex) ? `<p class="banner rise">${esc(t('ex.banner'))} <button class="link" data-act="ex-off">${esc(t('ex.off'))}</button></p>` : '';
  if (!S.hotels.length) return `<section class="lead empty rise"><div class="empty-art">${art({ name: 'Grand Tour', lat: 46.5, lon: 9.8 }, 5, { crest: false })}</div><p class="eyebrow">${esc(t('cc.k'))}</p><h1>${esc(t('empty.h1'))}</h1><p class="sub">${esc(t('empty.sub'))}</p><div class="row"><button class="btn pri" data-act="add">${esc(t('hotel.add'))}</button><button class="btn" data-act="ex-on">${esc(t('ex.on'))}</button></div></section>`;
  const date = new Date().toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long' });
  return `${ex}<p class="dateline rise">${esc(t('hero.date', { date, n: S.hotels.length }))}</p><div class="bento atlas">${heroHtml()}${conciergeHtml()}${stripHtml()}
<section class="stagec rise"><div class="sec-head"><div><p class="eyebrow">${esc(t('stage.k', { home: S.home.name }))}</p><h2>${esc(t('atlas.h1', { a: stats(S.hotels, S.bands, S.weights).stays, b: stats(S.hotels, S.bands, S.weights).wishes }))}</h2></div>
<div class="seg" role="group" aria-label="${esc(t('view.aria'))}"><button data-act="view" data-v="compass" aria-pressed="${S.ui.view !== 'map'}">${esc(t('view.compass'))}</button><button data-act="view" data-v="map" aria-pressed="${S.ui.view === 'map'}">${esc(t('view.map'))}</button></div></div><div id="stage">${stageHtml(list)}</div></section>
<section class="colc rise"><div class="sec-head"><div><p class="eyebrow">${esc(t('col.k'))}</p><h2>${esc(t('col.h'))}</h2></div><button class="btn sm pri" data-act="add">${esc(t('hotel.add'))}</button></div>${filtersHtml()}
<p class="count">${esc(t('list.count', { n: list.length, of: S.hotels.length }))}</p><div class="pgrid">${list.length ? list.map(cardHtml).join('') : `<p class="sub">${esc(t('list.none'))}</p>`}</div></section>
<div class="extras">${weekendHtml()}${candHtml()}${ideasHtml()}</div></div>`;
}
function mountMap() {
  if (ui.map) { try { ui.map.remove(); } catch (e) { } ui.map = null; }
  const el = $('#map'); if (!el || S.ui.tab !== 'atlas' || S.ui.view !== 'map') return;
  realMap(el, pins(shown()), S.home, id => openHotel(id)).then(m => { ui.map = m; }).catch(() => { S.ui.view = 'compass'; saveUi(); render(); toast(t('map.fail')); });
}

/* ---------- one hotel ---------- */
function openHotel(id) {
  const h = S.hotels.find(x => x.id === id); if (!h) return;
  const g = gradeOf(h, S.bands), src = gradeSource(h), e = experience(h, S.weights), v = valueOf(h, S.bands, S.weights);
  const why = !g ? t('grade.none') : src === 'own' ? t('grade.own') : src === 'ref' ? t('grade.ref', { v: money(h.ref), band: bandText(g) }) : t('grade.paid', { v: money(h.paid), band: bandText(g) });
  const has = FACILITIES.filter(k => h.has && h.has[k]).map(k => `<i>${esc(t('has.' + k))}</i>`).join('');
  let stay = '';
  const ahead = h.status === 'stayed' && h.from && h.from > todayIso();
  if (h.status === 'stayed') {
    const facts = [h.from ? new Date(h.from + 'T12:00').toLocaleDateString(loc(), { day: 'numeric', month: 'long', year: 'numeric' }) : '', h.nights ? t('stay.nights', { n: h.nights }) : '', h.who ? t('stay.with', { who: h.who }) : '', h.paid ? t('stay.paid', { v: money(h.paid) }) : ''].filter(Boolean).join(' · ');
    const bars = CRITERIA.map(k => { const s = Number(h.x && h.x[k]) || 0; return s ? `<div class="sbar"><span>${esc(t('x.' + k))}</span><span class="track"><i style="width:${s * 20}%"></i></span><b>${s}</b></div>` : ''; }).join('');
    stay = `<h3>${esc(t('stay.h'))}</h3>${facts ? `<p class="sub">${esc(facts)}</p>` : ''}${bars ? `<div class="sbars">${bars}</div>` : ahead ? '' : `<p class="note">${esc(t('stay.noScores'))}</p>`}
${e !== null ? `<p class="verdict ${v >= 0 ? 'up' : 'down'}">${esc(t(v >= 0 ? 'value.up' : 'value.down', { e: Math.round(e), par: PAR[g - 1], g: gname(g), d: Math.abs(Math.round(v)) }))}${e >= MEMORABLE ? ' ' + esc(t('value.memorable')) : ''}</p>` : ''}`;
  }
  sheet(`<div class="cover">${art(h, g, { uid: 's', crest: false, tall: 40 })}<span class="cover-veil"></span><div class="cover-txt"><span class="eyebrow">${esc((g ? gname(g) + ' · ' : '') + (ahead ? t('sheet.ahead', { d: Math.round((new Date(h.from + 'T12:00') - new Date(todayIso() + 'T12:00')) / 864e5) }) : t(h.status === 'stayed' ? 'sheet.stayed' : 'sheet.wish')))}</span><h2 class="hname">${esc(h.name || t('hotel.unnamed'))}</h2><p>${esc(h.place || '')}</p></div><span class="cover-plate">${plate(g, true)}</span><button class="cover-x" data-act="close" aria-label="${esc(t('common.close'))}">×</button></div>
<p class="note">${esc(why)}</p>${driveText(h) ? `<p class="note">${esc(driveText(h))}</p>` : hasPin(h) ? '' : `<p class="note">${esc(t('pin.none'))}</p>`}
${has ? `<p class="tags">${has}</p>` : ''}${stay}${pastHtml(h)}${nearHtml(h)}${h.note ? `<h3>${esc(t('f.note'))}</h3><p class="sub pre">${esc(h.note)}</p>` : ''}
<div class="row end"><button class="btn sm" data-act="close">${esc(t('common.close'))}</button>${h.status === 'stayed' ? `<button class="btn sm" data-act="stay-new" data-id="${h.id}">${esc(t('stay.another'))}</button>` : ''}${h.status === 'wish' ? `<button class="btn sm" data-act="edit" data-id="${h.id}" data-stayed="1">${esc(t('hotel.stayedNow'))}</button>` : ''}<button class="btn sm pri" data-act="edit" data-id="${h.id}">${esc(t('common.edit'))}</button></div>`);
}

function pastHtml(h) {
  const past = (h.past || []).slice().sort((a, b) => String(b.from || '').localeCompare(String(a.from || '')));
  if (!past.length) return '';
  return `<h3>${esc(t('stay.earlier', { n: past.length }))}</h3><div class="lately">${past.map(p => { const e = experience(p, S.weights); return `<div class="lrow"><span>${esc(p.from ? new Date(p.from + 'T12:00').toLocaleDateString(loc(), { month: 'short', year: 'numeric' }) : '–')}</span><b>${esc([p.nights ? t('stay.nights', { n: p.nights }) : '', p.paid ? t('stay.paid', { v: money(p.paid) }) : '', e !== null ? t('card.exp', { n: Math.round(e) }) : ''].filter(Boolean).join(' · '))}</b></div>`; }).join('')}</div>`;
}
function nearHtml(h) {
  const n = nearOf(h); if (!n.length) return '';
  return `<h3>${esc(t('near.h', { n: n.length }))}</h3><div class="lately">${n.slice(0, 5).map(x => `<div class="lrow"><span>${esc(x.h.n)}${x.dog ? ' · ' + esc(t('near.dog')) : ''}</span><b>${esc(t('near.min', { m: x.min }))}</b></div>`).join('')}</div><p class="note"><a href="../">${esc(t('near.open'))}</a></p>`;
}
function editSheet() {
  const d = ui.draft, isNew = !S.hotels.find(x => x.id === d.id), stayed = d.status === 'stayed';
  const inp = (k, o = {}) => `<label class="fld${o.wide ? ' wide' : ''}"><span>${esc(t('f.' + k))}</span><span class="box"><input data-d="${k}" type="${o.type || 'text'}" ${o.type === 'number' ? `inputmode="decimal" min="0" step="${o.step || 1}"` : o.type === 'date' ? '' : 'maxlength="80"'} value="${esc(d[k] || (o.type === 'number' ? '' : ''))}" placeholder="${esc(o.ph || '')}">${o.unit ? `<i>${esc(o.unit)}</i>` : ''}</span>${o.hint ? `<small>${esc(o.hint)}</small>` : ''}</label>`;
  const auto = gradeFromRate(d.ref, S.bands) ?? gradeFromRate(d.paid, S.bands);
  const found = ui.found ? `<div class="found">${ui.found.length ? ui.found.map((r, i) => `<button type="button" class="pick" data-act="pick" data-i="${i}">${esc(r.name)}</button>`).join('') : `<p class="note">${esc(t('pin.notFound'))}</p>`}</div>` : '';
  const pinLine = hasPin(d) ? t('pin.set', { v: driveText(d) || `${Number(d.lat).toFixed(3)}, ${Number(d.lon).toFixed(3)}` }) : t('pin.none');
  sheet(`<h2>${esc(t(isNew ? 'edit.new' : 'edit.h'))}</h2>
<div class="grid">${inp('name', { wide: 1, ph: t('f.namePh') })}${inp('place', { wide: 1, ph: t('f.placePh') })}
<div class="fld wide pinbox"><div class="row"><button type="button" class="btn sm" data-act="find" ${ui.finding ? 'disabled' : ''}>${esc(t(ui.finding ? 'pin.finding' : 'pin.find'))}</button><span class="note" id="pinLine">${esc(pinLine)}</span></div>${found}
<details class="more"><summary>${esc(t('pin.manual'))}</summary><div class="grid">${inp('lat', { type: 'number', step: 'any' })}${inp('lon', { type: 'number', step: 'any' })}${inp('drive', { type: 'number', unit: 'min', hint: t('f.driveHint') })}</div></details></div>
<div class="fld wide"><span>${esc(t('f.status'))}</span><div class="seg" role="group"><button type="button" data-act="d-status" data-v="wish" aria-pressed="${!stayed}">${esc(t('f.wish'))}</button><button type="button" data-act="d-status" data-v="stayed" aria-pressed="${stayed}">${esc(t('f.stayed'))}</button></div></div>
${inp('ref', { type: 'number', step: 10, unit: S.cur, hint: t('f.refHint') })}
<label class="fld"><span>${esc(t('f.grade'))}</span><span class="box"><select data-d="gradeOv"><option value="">${esc(auto ? t('f.gradeAuto', { n: NUMERALS[auto - 1], name: gname(auto) }) : t('f.gradeAutoNone'))}</option>${[1, 2, 3, 4, 5].map(g => `<option value="${g}"${Number(d.gradeOv) === g ? ' selected' : ''}>${NUMERALS[g - 1]} · ${esc(gname(g))}</option>`).join('')}</select></span><small>${esc(t('f.gradeHint'))}</small></label>
<div class="fld wide"><span>${esc(t('f.has'))}</span><div class="chips">${FACILITIES.map(k => `<button type="button" class="chip" data-act="d-has" data-v="${k}" aria-pressed="${!!(d.has && d.has[k])}">${esc(t('has.' + k))}</button>`).join('')}</div></div></div>
<div class="stayform"${stayed ? '' : ' hidden'}><h3>${esc(t('stay.h'))}</h3><div class="grid">${inp('from', { type: 'date' })}${inp('nights', { type: 'number' })}${inp('who', { ph: t('f.whoPh') })}${inp('paid', { type: 'number', step: 10, unit: S.cur, hint: t('f.paidHint') })}</div>
<h3>${esc(t('x.h'))}</h3><p class="note">${esc(t('x.sub'))}</p><div class="scores">${CRITERIA.map(k => `<div class="srow"><span>${esc(t('x.' + k))}</span><div class="sc" role="group" aria-label="${esc(t('x.' + k))}">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-act="d-x" data-k="${k}" data-n="${n}" aria-pressed="${Number(d.x && d.x[k]) === n}">${n}</button>`).join('')}</div></div>`).join('')}</div></div>
<label class="fld wide" style="margin-top:14px"><span>${esc(t('f.note'))}</span><textarea data-d="note" rows="2" maxlength="600">${esc(d.note || '')}</textarea></label>
<div class="row end">${isNew ? '<span></span>' : `<button type="button" class="link danger" data-act="del">${esc(t('edit.del'))}</button>`}<span class="row"><button type="button" class="btn sm" data-act="close">${esc(t('common.cancel'))}</button><button type="button" class="btn sm pri" data-act="save-hotel">${esc(t('common.save'))}</button></span></div>`);
}
/* look a place up by name (OpenStreetMap), then ask for the drive from home (OSRM) */
async function findPin() {
  const d = ui.draft, q = [d.name, d.place].filter(Boolean).join(', '); if (!q.trim()) { toast(t('pin.needName')); return; }
  ui.finding = true; ui.found = null; editSheet();
  try {
    const r = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=4&accept-language=' + lang() + '&q=' + encodeURIComponent(q)), j = r.ok ? await r.json() : [];
    let list = j; if (!list.length && d.place) { const r2 = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=4&accept-language=' + lang() + '&q=' + encodeURIComponent(d.place)); list = r2.ok ? await r2.json() : []; }
    ui.found = list.map(x => ({ name: x.display_name, lat: Number(x.lat), lon: Number(x.lon) })).filter(x => isFinite(x.lat) && isFinite(x.lon));
  } catch (e) { ui.found = null; toast(t('pin.offline')); }
  ui.finding = false; if (ui.draft === d) editSheet();
}
async function pick(i) {
  const d = ui.draft, r = ui.found && ui.found[i]; if (!d || !r) return;
  d.lat = Math.round(r.lat * 1e5) / 1e5; d.lon = Math.round(r.lon * 1e5) / 1e5; d.drive = 0; ui.found = null;
  if (!d.place) d.place = r.name.split(',').slice(-3).map(s => s.trim()).filter((s, k, a) => k === 0 || k === a.length - 1).join(', ');
  editSheet();
  try {
    const u = `https://router.project-osrm.org/route/v1/driving/${S.home.lon},${S.home.lat};${d.lon},${d.lat}?overview=false`, j = await (await fetch(u)).json();
    const sec = j && j.routes && j.routes[0] && j.routes[0].duration;
    if (sec > 0 && ui.draft === d) { d.drive = Math.round(sec / 60); const el = $('#pinLine'); if (el) el.textContent = t('pin.set', { v: driveText(d) }); const f = document.querySelector('[data-d=drive]'); if (f) f.value = d.drive; }
  } catch (e) { /* the estimate from the straight-line distance stays */ }
}


/* ---------- adding a hotel: search, pick, and the rest fills itself ---------- */
const IC = {
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
  hotel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20.5V8l8-4.5L20 8v12.5M9 20.5v-5h6v5M8 10.5h.01M12 10.5h.01M16 10.5h.01M8 13.5h.01M16 13.5h.01"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/></svg>'
};
function addSheet(text) {
  ui.add = { q: '', res: null, busy: false, err: '', link: null, seq: 0 };
  sheet(`<div class="add-head"><p class="eyebrow">${esc(t('add.k'))}</p><h2>${esc(t('add.h'))}</h2><p class="note">${esc(t('add.sub'))}</p></div>
<div class="search">${IC.search}<input id="addQ" type="search" autocomplete="off" autocapitalize="words" enterkeyhint="search" maxlength="400" placeholder="${esc(t('add.ph'))}" aria-label="${esc(t('add.h'))}"><button type="button" class="btn sm" data-act="add-paste">${esc(t('add.paste'))}</button></div>
<div id="addRes" aria-live="polite"></div>
<div class="add-alt"><button type="button" class="alt" data-act="add-claude"><span class="alt-ic">✦</span><span><b>${esc(t('add.claudeH'))}</b><small>${esc(t('add.claudeSub'))}</small></span></button>
<button type="button" class="link" data-act="add-manual">${esc(t('add.manual'))}</button><button type="button" class="link" data-act="close">${esc(t('common.cancel'))}</button></div>`);
  const q = $('#addQ'); q.addEventListener('input', () => addQuery(q.value)); q.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); addQuery(q.value, true); } });
  if (text) { q.value = text; addQuery(text, true); } else setTimeout(() => q.focus(), 60);
  paintRes();
}
function addQuery(text, now) {
  const a = ui.add; if (!a) return;
  const L = parseLink(text); a.link = L && L.source !== 'text' ? L : null;
  const q = L ? L.q : ''; clearTimeout(addQuery.t);
  if (L && L.source === 'short') { a.res = null; a.err = 'short'; paintRes(); return; }
  if (!q || q.length < 3) { a.res = null; a.err = ''; a.busy = false; paintRes(); return; }
  a.busy = true; a.err = ''; paintRes();
  addQuery.t = setTimeout(async () => {
    const my = ++a.seq;
    try {
      let res = await findHotels(q, { lang: lang(), near: L && isFinite(L.lat) ? { lat: L.lat, lon: L.lon } : S.home });
      if (!res.length && L && L.name && L.town) res = await findHotels(L.name, { lang: lang(), near: S.home });
      if (ui.add !== a || my !== a.seq) return;
      a.res = res; a.err = res.length ? '' : 'none';
    } catch (e) { if (ui.add !== a || my !== a.seq) return; a.res = null; a.err = 'offline'; }
    a.busy = false; paintRes();
  }, now ? 0 : 320);
}
function paintRes() {
  const a = ui.add, el = $('#addRes'); if (!a || !el) return;
  const from = a.link && a.link.source !== 'short' ? `<p class="from">${esc(t('add.from.' + a.link.source, { q: a.link.q }))}</p>` : '';
  if (a.busy && !a.res) { el.innerHTML = from + `<div class="res-load"><i></i><i></i><i></i></div>`; return; }
  if (a.err) { el.innerHTML = from + `<p class="note res-msg">${esc(t('add.err.' + a.err))}</p>`; return; }
  if (!a.res) { el.innerHTML = from; return; }
  el.innerHTML = from + `<div class="res-list${a.busy ? ' busy' : ''}">${a.res.map((r, i) => { const d = driveOf(r, S.home), own = S.hotels.find(h => h.name.toLowerCase() === r.name.toLowerCase());
    return `<button type="button" class="res${own ? ' own' : ''}" ${own ? `data-act="open" data-id="${own.id}"` : `data-act="add-pick" data-i="${i}"`}><span class="res-ic${r.hotel ? ' h' : ''}">${r.hotel ? IC.hotel : IC.pin}</span><span class="res-t"><b>${esc(r.name)}</b><small>${esc([placeOf(r.town, r.country), d ? t('drive.awayEst', { v: fmtDrive(d.min), home: S.home.name }) : ''].filter(Boolean).join(' · '))}</small></span>${own ? `<em>${esc(t('add.own'))}</em>` : r.hotel ? `<em>${esc(t('add.hotel'))}</em>` : ''}</button>`; }).join('')}</div>`;
}
/* the found hotel: what came back, what is still coming, and one button to complete it */
const STEP_KEYS = ['loc', 'drive', 'osm', 'grounds', 'claude'];
function addStart(draft, steps, src) {
  ui.draft = draft; ui.draft.has = ui.draft.has || {}; ui.draft.x = ui.draft.x || {};
  ui.add = { ...(ui.add || {}), steps, touched: new Set(), src: src || null, stars: null, web: '' };
  foundSheet();
}
function foundSheet() {
  const d = ui.draft, a = ui.add, g = gradeOf(d, S.bands);
  sheet(`<div class="cover found-cover" id="fCover">${coverInner(d, g)}</div>
<ul class="steps" id="fSteps">${stepsHtml()}</ul>
<div id="fClaude">${claudeBox()}</div>
<div class="grid">${''}<label class="fld wide"><span>${esc(t('f.name'))}</span><span class="box"><input data-d="name" type="text" maxlength="80" value="${esc(d.name)}"></span></label>
<label class="fld"><span>${esc(t('f.ref'))}</span><span class="box"><input data-d="ref" type="number" inputmode="decimal" min="0" step="10" value="${d.ref ? esc(d.ref) : ''}" placeholder="${esc(t('add.refPh'))}"><i>${esc(S.cur)}</i></span><small id="gPrev">${esc(gradePrev(d))}</small></label>
<div class="fld"><span>${esc(t('f.status'))}</span><div class="seg" role="group"><button type="button" data-act="d-status" data-v="wish" aria-pressed="${d.status !== 'stayed'}">${esc(t('f.wish'))}</button><button type="button" data-act="d-status" data-v="stayed" aria-pressed="${d.status === 'stayed'}">${esc(t('f.stayed'))}</button></div></div>
<div class="fld wide"><span>${esc(t('f.has'))}</span><div class="chips" id="fHas">${hasChips(d)}</div></div></div>
<div class="row end"><button type="button" class="link" data-act="add-more">${esc(t('add.more'))}</button><span class="row"><button type="button" class="btn sm" data-act="close">${esc(t('common.cancel'))}</button><button type="button" class="btn sm pri" data-act="add-save">${esc(t('add.save'))}</button></span></div>`);
}
const coverInner = (d, g) => `${art(d, g, { uid: 'f', crest: false, tall: 30 })}<span class="cover-veil"></span><div class="cover-txt"><span class="eyebrow">${esc(g ? t('add.coverK', { n: NUMERALS[g - 1], name: gname(g) }) : t('add.k'))}</span><h2 class="hname">${esc(d.name || t('hotel.unnamed'))}</h2><p>${esc([d.place, awayText(d)].filter(Boolean).join(' · '))}</p></div>${g ? `<span class="cover-plate">${plate(g, true)}</span>` : ''}<button class="cover-x" data-act="close" aria-label="${esc(t('common.close'))}">×</button>`;
const hasChips = d => FACILITIES.map(k => `<button type="button" class="chip" data-act="d-has" data-v="${k}" aria-pressed="${!!(d.has && d.has[k])}">${esc(t('has.' + k))}</button>`).join('');
const gradePrev = d => { const g = gradeFromRate(d.ref, S.bands); return g ? t('add.gradeIs', { n: NUMERALS[g - 1], name: gname(g) }) : t('f.refHint'); };
function stepsHtml() {
  const a = ui.add, d = ui.draft, st = a.steps, has = FACILITIES.filter(k => d.has[k]).map(k => t('has.' + k).toLowerCase());
  const line = (k, txt) => { const v = st[k]; if (!v) return ''; return `<li class="${v}"><span class="sic" aria-hidden="true">${v === 'ok' ? '✓' : v === 'busy' ? '' : v === 'todo' ? '○' : '–'}</span><span>${txt}</span></li>`; };
  return line('loc', esc(t('add.st.loc', { p: d.place || '–' })) + (a.src ? ` <small>${esc(t('add.src.' + a.src))}</small>` : ''))
    + line('drive', esc(st.drive === 'ok' ? t('add.st.drive', { v: awayText(d) }) : st.drive === 'busy' ? t('add.st.driveBusy', { home: S.home.name }) : t('add.st.driveEst', { v: awayText(d) || '–' })))
    + line('osm', esc(st.osm === 'busy' ? t('add.st.osmBusy') : st.osm === 'ok' ? (a.stars ? t('add.st.stars', { n: a.stars }) + ' · ' : '') + (has.length ? t('add.st.has', { list: has.join(', ') }) : t('add.st.osmNone')) : t('add.st.osmFail')))
    + line('grounds', esc(st.grounds === 'busy' ? t('add.st.groundsBusy') : st.grounds === 'ok' ? t('add.st.grounds') : t('add.st.groundsFail')))
    + line('claude', esc(st.claude === 'ok' ? t('add.st.claudeOk', { v: d.ref ? money(d.ref) : '–' }) : t('add.st.claudeTodo')));
}
const claudeBox = () => ui.add.steps.claude === 'ok' ? '' : `<div class="claudebox"><span class="alt-ic">✦</span><div><b>${esc(t('add.cbH'))}</b><p>${esc(t('add.cbSub'))}</p><button type="button" class="btn sm pri" data-act="add-claude">${esc(t('add.cbBtn'))}</button></div></div>`;
function repaintFound() {
  const d = ui.draft; if (!d || !ui.add || !ui.add.steps || !$('#fSteps')) return;
  $('#fSteps').innerHTML = stepsHtml(); $('#fCover').innerHTML = coverInner(d, gradeOf(d, S.bands)); $('#fHas').innerHTML = hasChips(d); $('#fClaude').innerHTML = claudeBox();
  const f = n => document.querySelector(`#sheet [data-d=${n}]`); if (f('name') && document.activeElement !== f('name')) f('name').value = d.name || ''; if (f('ref') && document.activeElement !== f('ref')) f('ref').value = d.ref || ''; const gp = $('#gPrev'); if (gp) gp.textContent = gradePrev(d);
}
async function addPick(r) {
  const d = { ...blank(), name: r.name, place: placeOf(r.town, r.country), lat: r.lat, lon: r.lon, drive: 0 };
  if (ui.add && ui.add.link && ui.add.link.url) d.note = ui.add.link.url;
  const src = ui.add && ui.add.link ? ui.add.link.source : null;
  addStart(d, { loc: 'ok', drive: 'busy', osm: r.osm ? 'busy' : null, grounds: 'busy', claude: 'todo' }, src);
  const mine = ui.draft, set = (k, v) => { if (ui.draft === mine && ui.add && ui.add.steps) { ui.add.steps[k] = v; repaintFound(); } };
  driveMin(S.home, r.lat, r.lon).then(m => { if (ui.draft !== mine) return; if (m) mine.drive = m; set('drive', m ? 'ok' : 'est'); });
  hotelDetails(r, { lang: lang(), onStep: (k, ok) => { if (!ok) set(k, 'fail'); } }).then(x => {
    if (ui.draft !== mine) return;
    for (const k of FACILITIES) if (x.has[k] && !ui.add.touched.has(k)) mine.has[k] = true;
    if (x.stars) ui.add.stars = x.stars; if (x.website) ui.add.web = x.website;
    if (x.town || x.country) mine.place = placeOf(x.town || r.town, x.country || r.country);
    if (ui.add.steps.osm === 'busy') ui.add.steps.osm = 'ok'; if (ui.add.steps.grounds === 'busy') ui.add.steps.grounds = 'ok'; repaintFound();
  });
}
/* Claude's answer from Booking.com, Expedia and the official site, laid over the draft */
function applyFill(d, x) {
  if (!x) return;
  if (x.name && x.found !== false) d.name = String(x.name).slice(0, 80);
  if (x.town || x.country) d.place = placeOf(x.town, x.country);
  if (!hasPin(d) && isFinite(x.lat) && isFinite(x.lon) && x.lat !== null) { d.lat = Math.round(x.lat * 1e5) / 1e5; d.lon = Math.round(x.lon * 1e5) / 1e5; }
  if (Number(x.rate) > 0) d.ref = Math.round(Number(x.rate));
  else if (Number(x.rate_low) > 0) d.ref = Math.round(Number(x.rate_low));
  const map = { pool: 'pool', sauna: 'sauna', parking: 'parking', gym: 'gym' };
  for (const k in map) if (x[k] === true) d.has[map[k]] = true; else if (x[k] === false && !(ui.add && ui.add.touched && ui.add.touched.has(map[k]))) delete d.has[map[k]];
  if (x.dogs === 'welcome' || x.dogs === 'some rooms') d.has.dog = true; else if (x.dogs === 'no') delete d.has.dog;
  const lines = [x.stars ? t('add.n.stars', { n: x.stars }) : '', x.season ? t('add.n.season', { s: x.season }) : '', x.dogs === 'some rooms' ? t('add.n.dogsSome') : '', x.booking_url || '', x.expedia_url || '', x.website || '', x.found === false && x.note ? x.note : ''].filter(Boolean);
  if (lines.length) d.note = [...new Set([...(d.note ? String(d.note).split('\n') : []), ...lines])].join('\n').slice(0, 600);
}
function askFill(d) {
  if (!window.Ask) { toast(t('idea.off')); return; }
  window.Ask.run('hotel_fill', { name: d.name, place: d.place, lat: d.lat, lon: d.lon, url: ui.add && ui.add.link && ui.add.link.url, home: S.home, cur: S.cur }, { title: t('add.cbBtn') })
    .then(x => {
      if (x && x.found === false) { toast(x.note || t('add.err.none')); if (!ui.add || !ui.add.steps) return; }
      const wasPinned = hasPin(d); applyFill(d, x);
      if (!ui.add || !ui.add.steps) addStart(d, { loc: hasPin(d) ? 'ok' : null, drive: hasPin(d) ? 'busy' : null, osm: null, grounds: null, claude: 'ok' }, 'claude');
      else { ui.add.steps.claude = 'ok'; if (!wasPinned && hasPin(d)) { ui.add.steps.loc = 'ok'; ui.add.steps.drive = 'busy'; } foundSheet(); }
      if (ui.add.steps.drive === 'busy') driveMin(S.home, d.lat, d.lon).then(m => { if (ui.draft !== d) return; if (m) d.drive = m; ui.add.steps.drive = m ? 'ok' : 'est'; repaintFound(); });
    }).catch(e => { if (e.code !== 'cancelled') toast(e.message || t('idea.off')); });
}
/* one place where a draft becomes a hotel */
function commitDraft(d) {
  if (!String(d.name || '').trim()) { toast(t('edit.needName')); return null; }
  d.name = d.name.trim(); delete d.ex; for (const k of ['ref', 'paid', 'nights', 'drive']) d[k] = Math.max(0, Number(d[k]) || 0);
  d.lat = d.lat === '' || d.lat === null || !isFinite(Number(d.lat)) ? null : Number(d.lat); d.lon = d.lon === '' || d.lon === null || !isFinite(Number(d.lon)) ? null : Number(d.lon);
  d.gradeOv = Number(d.gradeOv) >= 1 ? Number(d.gradeOv) : null;
  const i = S.hotels.findIndex(x => x.id === d.id); if (i >= 0) S.hotels[i] = d; else S.hotels.push(d);
  save(); return d;
}

/* ---------- carnet: the stays in figures ---------- */
function ring(e, v, size = 46) {
  if (e === null) return `<span class="ring none" style="--s:${size}px">–</span>`;
  const r = size / 2 - 4, c = 2 * Math.PI * r;
  return `<span class="ring ${v === null ? '' : v >= 0 ? 'up' : 'down'}" style="--s:${size}px"><svg viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="tr"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="val" style="--c:${c.toFixed(1)}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - e / 100)).toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg><b>${Math.round(e)}</b></span>`;
}
function memberHtml() {
  const m = member(S.hotels, S.bands, S.weights, todayIso()), tier = m.top ? t('mc.tier', { name: gname(m.top) }) : t('mc.tierNone');
  const nextG = m.top && m.top < 5 ? m.top + 1 : m.grades.findIndex(x => !x) + 1;
  return `<div class="mcol rise"><div class="mcard" role="img" aria-label="${esc(t('mc.aria', { tier, nights: m.nights, grades: m.unlocked }))}"><span class="mc-sheen" aria-hidden="true"></span>
<div class="mc-top"><span class="mc-brand"><i>★</i>${esc(t('mc.brand'))}</span><span class="mc-club">${esc(t('mc.club'))}</span></div>
<div class="mc-mid"><span class="mc-chip" aria-hidden="true"></span><span class="mc-tier">${esc(tier)}</span></div>
<div class="mc-grades" aria-hidden="true">${m.grades.map((x, i) => `<i class="${x ? 'on' : ''}">${NUMERALS[i]}</i>`).join('')}</div>
<div class="mc-stats"><span><b data-count="${m.nights}">${m.nights}</b><small>${esc(t('mc.nights'))}</small></span><span><b data-count="${m.countries}">${m.countries}</b><small>${esc(t('mc.countries', { n: m.countries }))}</small></span><span><b data-count="${m.memorable}">${m.memorable}</b><small>${esc(t('mc.memorable'))}</small></span></div>
<div class="mc-foot"><span>${m.since ? esc(t('mc.since', { y: m.since })) : ''}</span><span class="mc-no">№ ${String(m.stays).padStart(3, '0')}</span></div></div>
<p class="mc-next">${esc(m.unlocked === 5 ? t('mc.top') : t('mc.next', { name: gname(nextG), n: NUMERALS[nextG - 1] }))}</p></div>`;
}
function journalHtml() {
  const j = journal(S.hotels, S.bands, S.weights), T = todayIso(); if (!j.length) return '';
  const rows = (ui.jrAll ? j : j.slice(0, 6)).map(x => {
    const ahead = x.from && x.from > T, d = x.from ? new Date(x.from + 'T12:00') : null, h = S.hotels.find(y => y.id === x.id);
    const facts = [x.place, x.nights ? t('stay.nights', { n: x.nights }) : '', x.paid ? t('stay.paid', { v: money(x.paid) }) : ''].filter(Boolean).join(' · ');
    return `<li class="${ahead ? 'ahead' : ''}"><button data-act="open" data-id="${x.id}"><span class="jd">${d ? `<b>${esc(d.toLocaleDateString(loc(), { month: 'short' }).replace('.', ''))}</b><small>${d.getFullYear()}</small>` : `<small>${esc(t('jr.nodate'))}</small>`}</span>
<span class="jthumb">${art(h || x, x.g, { uid: 'j' + x.from, crest: false, frame: false })}</span><span class="jmain"><b class="hname">${esc(x.name)}</b><small>${esc(facts)}</small>${ahead ? `<em class="jtag">${esc(t('jr.ahead'))}</em>` : x.memorable ? `<em class="jtag gold">${esc(t('jr.mem'))}</em>` : x.e === null ? `<em class="jtag dim">${esc(t('jr.noScore'))}</em>` : x.v !== null ? `<em class="jtag ${x.v >= 0 ? 'up' : 'down'}">${esc(t('jr.par', { v: sg(x.v) }))}</em>` : ''}</span>${ring(x.e, x.v)}</button></li>`;
  }).join('');
  return `<section class="jcol rise"><div class="sec-head"><div><p class="eyebrow">${esc(t('jr.k'))}</p><h2>${esc(t('jr.h'))}</h2></div></div><ol class="journal">${rows}</ol>${!ui.jrAll && j.length > 6 ? `<button class="link more" data-act="jr-all">${esc(t('jr.more', { n: j.length }))}</button>` : ''}</section>`;
}
function renderCarnet() {
  const st = stats(S.hotels, S.bands, S.weights), rk = ranking(S.hotels, S.bands, S.weights);
  if (!st.stays) return `<section class="lead rise"><h1>${esc(t('carnet.h1'))}</h1><p class="sub">${esc(t('carnet.empty'))}</p></section><div class="bento carnet">${memberHtml()}</div>`;
  const tile = (k, v, note, n) => `<div class="tile"><span>${esc(k)}</span><b${n !== undefined ? ` data-count="${n}"` : ''}>${v}</b>${note ? `<small>${esc(note)}</small>` : ''}</div>`;
  const best = rk[0], worst = rk.length > 1 ? rk[rk.length - 1] : null;
  const head = st.perMemorable !== null ? t('carnet.lead', { v: money(st.perMemorable) }) : t('carnet.leadNone');
  const chart = rk.length ? `<section class="vcol rise"><div class="sec-head"><div><p class="eyebrow">${esc(t('rank.k'))}</p><h2>${esc(t('value.h'))}</h2></div></div><p class="note">${esc(t('value.sub'))}</p><div class="stage">${valueChart(rk.map(x => ({ name: x.h.name, g: x.g, e: x.e })), { w: Math.min(width(), 560), names: S.names, L: { par: t('value.par'), aria: t('value.aria') } })}</div>
<div class="rank">${rk.map(x => `<button class="rrow" data-act="open" data-id="${x.h.id}">${plate(x.g)}<span class="rname">${esc(x.h.name)}<small>${esc(t('rank.line', { e: Math.round(x.e), par: PAR[x.g - 1] }))}</small></span><b class="${x.v >= 0 ? 'up' : 'down'}">${sg(x.v)}</b></button>`).join('')}</div>
${best && best.v > 0 ? `<p class="callout">${esc(t('rank.best', { name: best.h.name, g: gname(best.g), d: Math.round(best.v) }))}${worst && worst.v < 0 ? ' ' + esc(t('rank.worst', { name: worst.h.name, d: Math.abs(Math.round(worst.v)) })) : ''}</p>` : ''}</section>` : `<section class="vcol rise"><p class="note">${esc(t('carnet.noScores'))}</p></section>`;
  return `${S.hotels.some(h => h.ex) ? `<p class="banner rise">${esc(t('ex.banner'))} <button class="link" data-act="ex-off">${esc(t('ex.off'))}</button></p>` : ''}<section class="lead rise"><p class="eyebrow">${esc(t('carnet.k'))}</p><h1>${esc(head)}</h1><p class="sub">${esc(t('carnet.sub', { n: MEMORABLE }))}</p></section>
<div class="bento carnet">${memberHtml()}${journalHtml()}
<section class="figc rise"><div class="sec-head"><div><p class="eyebrow">${esc(t('fig.k'))}</p></div></div><div class="tiles">${tile(t('st.stays'), st.visits, '', st.visits)}${tile(t('st.nights'), st.nights, '', st.nights)}${tile(t('st.spent'), money(st.spent))}${tile(t('st.perNight'), st.perNight !== null ? money(st.perNight) : '–')}${tile(t('st.memorable'), st.memNights, t('st.memorableOf', { n: st.memStays, of: st.rated }), st.memNights)}${tile(t('st.wishes'), st.wishes, '', st.wishes)}</div></section>${chart}</div>`;
}
/* ---------- the ladder of grades ---------- */
function renderLadder() {
  const rows = [5, 4, 3, 2, 1].map(g => {
    const hs = S.hotels.filter(h => gradeOf(h, S.bands) === g);
    const sample = hs.find(hasPin) || hs[0] || { name: gname(g), lat: g % 2 ? 46.6 : 48.2, lon: g % 2 ? 9.5 : 11.6 };
    return `<div class="grow rise g${g}"><span class="gart">${art(sample, g, { uid: 'l', crest: false, frame: false })}</span>${plate(g, true)}<div class="gmain"><p class="gband">${esc(bandText(g))}</p><p class="note">${esc(t('ladder.par', { n: PAR[g - 1] }))}</p>${hs.length ? `<div class="ghotels">${hs.map(h => `<button class="link" data-act="open" data-id="${h.id}">${esc(h.name)}</button>`).join('')}</div>` : `<p class="note">${esc(t('ladder.noneYet'))}</p>`}</div></div>`;
  }).join('');
  const ungraded = S.hotels.filter(h => !gradeOf(h, S.bands));
  return `<section class="lead"><p class="kicker">${esc(t('ladder.k'))}</p><h1>${esc(t('ladder.h1'))}</h1><p class="sub">${esc(t('ladder.sub'))}</p></section>
<section class="grades">${rows}</section>${ungraded.length ? `<p class="note">${esc(t('ladder.ungraded', { n: ungraded.length }))}</p>` : ''}
<div class="row actions"><button class="btn" data-act="bands">${esc(t('ladder.edit'))}</button></div>${parHtml()}
<section><h2>${esc(t('w.h'))}</h2><p class="note">${esc(t('w.sub'))}</p><div class="weights">${CRITERIA.map(k => `<label><span>${esc(t('x.' + k))}</span><select data-w="${k}">${[0, 1, 2, 3].map(n => `<option value="${n}"${(S.weights[k] === undefined ? 1 : Number(S.weights[k])) === n ? ' selected' : ''}>${esc(t('w.' + n))}</option>`).join('')}</select></label>`).join('')}</div></section>
<section><h2>${esc(t('cal.h'))}</h2><p class="note">${esc(t('cal.1'))}</p><p class="note">${esc(t('cal.2'))}</p><p class="note">${esc(t('cal.3'))}</p></section>`;
}
function parHtml() {
  const fit = fitPar(S.hotels, S.bands, S.weights), own = Array.isArray(S.par);
  return `<section class="parfit"><h2>${esc(t('par.h'))}</h2><p class="note">${esc(own ? t('par.own', { p: S.par.join(' · ') }) : t('par.def', { p: PAR_DEFAULT.join(' · ') }))}</p>${fit ? `<p class="note">${esc(t('par.fit', { n: fit.n, p: fit.par.join(' · ') }))}</p><div class="row"><button class="btn sm" data-act="par-use" data-p="${fit.par.join(',')}">${esc(t('par.use'))}</button></div>` : `<p class="note">${esc(t('par.need'))}</p>`}${own ? `<div class="row"><button class="link" data-act="par-reset">${esc(t('par.reset'))}</button></div>` : ''}</section>`;
}
function bandsSheet() {
  sheet(`<h2>${esc(t('bands.h'))}</h2><p class="note">${esc(t('bands.sub'))}</p><form data-form="bands" class="bandform" novalidate>${[1, 2, 3, 4, 5].map(g => `<div class="brow"><b class="rn">${NUMERALS[g - 1]}</b><input name="n${g}" type="text" maxlength="24" value="${esc(S.names[g - 1])}" aria-label="${esc(t('bands.name', { n: NUMERALS[g - 1] }))}">${g < 5 ? `<span class="box"><input name="b${g}" type="number" inputmode="decimal" min="0" step="any" value="${S.bands[g - 1]}" aria-label="${esc(t('bands.limit', { n: NUMERALS[g - 1] }))}"><i>${S.cur}</i></span>` : `<span class="note">${esc(t('bands.above'))}</span>`}</div>`).join('')}
<p class="note">${esc(t('bands.note'))}</p><div class="row end"><button type="button" class="link" data-act="bands-reset">${esc(t('bands.reset'))}</button><span class="row"><button type="button" class="btn sm" data-act="close">${esc(t('common.cancel'))}</button><button class="btn sm pri">${esc(t('common.save'))}</button></span></div></form>`);
}

/* ---------- settings ---------- */
function renderSettings() {
  const email = ui.session, on = window.Cloud && window.Cloud.configured();
  return `<section class="lead"><h1>${esc(t('set.h1'))}</h1></section>
<section><h2>${esc(t('set.lang'))}</h2><div class="seg" role="group"><button data-act="lang" data-l="en" aria-pressed="${lang() === 'en'}">English</button><button data-act="lang" data-l="fr" aria-pressed="${lang() === 'fr'}">Français</button></div></section>
<section><h2>${esc(t('set.home'))}</h2><p class="note">${esc(t('home.sub'))}</p><div class="grid"><label class="fld wide"><span>${esc(t('home.name'))}</span><span class="box"><input data-home="name" type="text" maxlength="40" value="${esc(S.home.name)}"></span></label><label class="fld"><span>${esc(t('f.lat'))}</span><span class="box"><input data-home="lat" type="number" inputmode="decimal" step="any" value="${S.home.lat}"></span></label><label class="fld"><span>${esc(t('f.lon'))}</span><span class="box"><input data-home="lon" type="number" inputmode="decimal" step="any" value="${S.home.lon}"></span></label></div><div class="row" style="margin-top:10px"><button class="btn sm" data-act="home-find">${esc(t('home.find'))}</button></div></section>
<section><h2>${esc(t('set.cur'))}</h2><p class="note">${esc(t('cur.sub'))}</p><label class="fld"><span class="box"><select data-f="cur" aria-label="${esc(t('set.cur'))}">${CURS.map(c => `<option${c === S.cur ? ' selected' : ''}>${c}</option>`).join('')}</select></span></label></section>
<section><h2>${esc(t('set.sync'))}</h2><p class="note">${esc(!on ? t('sync.none') : email ? t('sync.on', { e: email }) : t('sync.off'))}</p>${on ? `<div class="row"><button class="btn sm" data-act="sync">${esc(email ? t('sync.manage') : t('sync.signin'))}</button></div>` : ''}<p class="note">${esc(t('sync.private'))}</p></section>
<section><h2>${esc(t('set.ideas'))}</h2><p class="note">${esc(t('ideas.sub'))}</p><label class="fld wide"><span>${esc(t('ideas.link'))}</span><span class="box"><input type="url" data-inbox value="${esc(S.inbox || '')}" placeholder="https://docs.google.com/…"></span></label>${S.inbox ? `<div class="row" style="margin-top:10px"><a class="btn sm" href="${esc(S.inbox)}" target="_blank" rel="noopener">${esc(t('ideas.open'))}</a></div>` : ''}</section>
<section><h2>${esc(t('set.data'))}</h2><div class="row"><button class="btn sm" data-act="export">${esc(t('data.export'))}</button><label class="btn sm">${esc(t('data.import'))}<input type="file" accept="application/json,.json" data-import hidden></label></div>
<div class="row" style="margin-top:14px">${S.hotels.some(h => h.ex) ? `<button class="btn sm" data-act="ex-off">${esc(t('ex.off'))}</button>` : `<button class="btn sm" data-act="ex-on">${esc(t('ex.on'))}</button>`}<button class="btn sm danger" data-act="reset">${esc(t('data.reset'))}</button></div></section>
<p class="note">${esc(t('credits'))}</p>`;
}

/* ---------- shell ---------- */
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let firstPaint = true;
/* rise and count up once, on arrival; a redraw from a filter or a field never animates */
function animate(main) {
  main.classList.remove('anim'); void main.offsetWidth; main.classList.add('anim');
  main.querySelectorAll('[data-count]').forEach(el => { const to = +el.dataset.count, final = el.textContent, t0 = performance.now(); if (!(to > 0)) return;
    const step = now => { const k = Math.min(1, (now - t0) / 1000), e = 1 - Math.pow(1 - k, 3); el.textContent = k < 1 ? nf0(to * e) : final; if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); });
}
export function render(anim) {
  usePar(S.par); loadHikes();
  document.documentElement.lang = lang();
  const tab = TABS.includes(S.ui.tab) ? S.ui.tab : 'atlas', main = $('#main');
  document.body.dataset.tab = tab;
  $('#tabs').innerHTML = TABS.map(k => `<button data-act="tab" data-tab="${k}" ${k === tab ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${TAB_IC[k]}</svg><span>${esc(t('tab.' + k))}</span></button>`).join('');
  main.innerHTML = { atlas: renderAtlas, carnet: renderCarnet, ladder: renderLadder, settings: renderSettings }[tab]();
  if ((anim || firstPaint) && !calm()) animate(main); else main.classList.remove('anim');
  firstPaint = false;
  mountMap();
}
const TAB_IC = {
  atlas: '<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5 13.4 13.4 8.5 15.5 10.6 10.6Z"/>',
  carnet: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M9 3.5v17M12 8h4M12 11.5h4"/>',
  ladder: '<path d="M12 3.5l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4L4.2 9.2l5.4-.8Z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M6 18l1.6-1.6M16.4 7.6 18 6"/>'
};
function refreshAtlas() { render(); }
export function refreshSession() {
  if (!window.Cloud || !window.Cloud.configured()) return;
  window.Cloud.session().then(s => { const e = s ? s.user.email : null; if (e !== ui.session) { ui.session = e; if (S.ui.tab === 'settings') render(); } }).catch(() => { });
}
const startEdit = (h, stayed) => { ui.draft = JSON.parse(JSON.stringify(h)); ui.draft.has = ui.draft.has || {}; ui.draft.x = ui.draft.x || {}; if (stayed) ui.draft.status = 'stayed'; ui.found = null; editSheet(); };

function act(el) {
  const a = el.dataset.act, f = S.ui.f, d = ui.draft;
  if (a === 'tab') { const same = S.ui.tab === el.dataset.tab; S.ui.tab = el.dataset.tab; saveUi(); const run = () => { render(!same); window.scrollTo(0, 0); }; if (!same && document.startViewTransition && !calm()) document.startViewTransition(run); else run(); }
  else if (a === 'jr-all') { ui.jrAll = true; render(); }
  else if (a === 'close') closeSheet();
  else if (a === 'open') openHotel(el.dataset.id);
  else if (a === 'add') addSheet();
  else if (a === 'add-paste') { (navigator.clipboard && navigator.clipboard.readText ? navigator.clipboard.readText() : Promise.reject()).then(tx => { const q = $('#addQ'); if (q && tx) { q.value = tx.trim(); addQuery(q.value, true); } }).catch(() => { toast(t('add.pasteFail')); const q = $('#addQ'); if (q) q.focus(); }); }
  else if (a === 'add-pick') { const r = ui.add && ui.add.res && ui.add.res[Number(el.dataset.i)]; if (r) addPick(r); }
  else if (a === 'add-manual') { const q = $('#addQ'), L = q && parseLink(q.value); startEdit({ ...blank(), name: L ? (L.name || L.q) : '' }); }
  else if (a === 'add-claude') { if (d && ui.add && ui.add.steps) askFill(d); else { const q = $('#addQ'), L = q && parseLink(q.value); const nm = L ? (L.name || L.q) : ''; if (!nm && !(L && L.url)) { toast(t('add.needName')); if (q) q.focus(); return; } askFill({ ...blank(), name: nm, place: L && L.town ? placeOf(L.town, L.country) : (L && L.country) || '', has: {}, x: {}, note: L && L.url ? L.url : '' }); } }
  else if (a === 'add-more' && d) editSheet();
  else if (a === 'add-save' && d) { const h = commitDraft(d); if (!h) return; const stayed = h.status === 'stayed'; closeSheet(); render(); if (stayed) { startEdit(h, true); toast(t('add.savedStay')); } else { toast(t('add.saved', { name: h.name })); } }
  else if (a === 'edit') { const h = S.hotels.find(x => x.id === el.dataset.id); if (h) startEdit(h, !!el.dataset.stayed); }
  else if (a === 'view') { S.ui.view = el.dataset.v; saveUi(); render(); }
  else if (a === 'f-status') { f.status = el.dataset.v; saveUi(); refreshAtlas(); }
  else if (a === 'f-grade') { const g = Number(el.dataset.v); f.grades = f.grades.includes(g) ? f.grades.filter(x => x !== g) : [...f.grades, g]; saveUi(); refreshAtlas(); }
  else if (a === 'f-has') { f[el.dataset.v] = !f[el.dataset.v]; saveUi(); refreshAtlas(); }
  else if (a === 'd-status' && d) { d.status = el.dataset.v; el.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === el)); const sf = $('#sheet .stayform'); if (sf) sf.hidden = d.status !== 'stayed'; }
  else if (a === 'd-has' && d) { d.has[el.dataset.v] = !d.has[el.dataset.v]; el.setAttribute('aria-pressed', !!d.has[el.dataset.v]); if (ui.add && ui.add.touched) ui.add.touched.add(el.dataset.v); }
  else if (a === 'd-x' && d) { const k = el.dataset.k, n = Number(el.dataset.n); d.x[k] = Number(d.x[k]) === n ? 0 : n; el.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.n) === d.x[k])); }
  else if (a === 'find' && d) findPin();
  else if (a === 'pick' && d) pick(Number(el.dataset.i));
  else if (a === 'save-hotel' && d) {
    if (!commitDraft(d)) return;
    closeSheet(); render();
  }
  else if (a === 'del' && d) { if (el.dataset.sure) { S.hotels = S.hotels.filter(x => x.id !== d.id); save(); closeSheet(); render(); } else { el.dataset.sure = '1'; el.textContent = t('edit.delSure'); } }
  else if (a === 'stay-new') { const i = S.hotels.findIndex(x => x.id === el.dataset.id); if (i < 0) return; S.hotels[i] = newStay(S.hotels[i]); save(); startEdit(S.hotels[i], true); }
  else if (a === 'par-use') { S.par = el.dataset.p.split(',').map(Number); save(); render(); }
  else if (a === 'par-reset') { delete S.par; save(); render(); }
  else if (a === 'ideas') {
    if (S.ui.tab !== 'atlas' || !document.querySelector('.ideas [data-act=ideas]')) { S.ui.tab = 'atlas'; saveUi(); render(); }
    if (ideasBusy) return; if (!window.Ask) { toast(t('idea.off')); return; }
    ideasBusy = true; render();
    window.Ask.run('hotel_suggest', { home: S.home, maxDrive: 5, weights: Object.fromEntries(CRITERIA.map(k => [k, S.weights[k] === undefined ? 1 : Number(S.weights[k])])), bands: S.bands.map((b, i) => `${NUMERALS[i]} < ${b}`), exclude: S.hotels.map(h => h.name) }, { title: t('idea.btn') })
      .then(d => { ideas = d; }).catch(e => { if (e.code !== 'cancelled') toast(e.message || t('idea.off')); }).finally(() => { ideasBusy = false; render(); });
  }
  else if (a === 'cand-add') { const c = CANDIDATES.find(x => x.name === el.dataset.n); if (!c) return; S.hotels.push({ ...blank(), name: c.name, place: c.place, lat: c.lat ?? null, lon: c.lon ?? null, ref: c.ref || 0, has: { ...(c.has || {}) }, note: c.why || '' }); save(); render(); toast(t('idea.added')); }
  else if (a === 'idea-add') {
    const x = ideas && ideas.hotels && ideas.hotels[Number(el.dataset.i)]; if (!x) return;
    const map = { pool: 'pool', spa: 'sauna', parking: 'parking', gym: 'gym', dog: 'dog' }, has = {};
    for (const k of x.strong || []) if (map[k]) has[map[k]] = true; if (x.dogs === 'welcome' || x.dogs === 'some rooms') has.dog = true;
    S.hotels.push({ ...blank(), name: x.name, place: [x.town, x.country].filter(Boolean).join(', '), lat: x.lat ?? null, lon: x.lon ?? null, ref: Math.round(x.rate || 0), has, note: x.why || '' });
    save(); render(); toast(t('idea.added'));
  }
  else if (a === 'bands') bandsSheet();
  else if (a === 'bands-reset') { S.names = [...DEFAULT_NAMES]; S.bands = [...DEFAULT_BANDS]; save(); closeSheet(); render(); }
  else if (a === 'home-find') { const q = S.home.name; if (!q) return; fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=' + encodeURIComponent(q)).then(r => r.json()).then(j => { if (j && j[0]) { S.home.lat = Math.round(Number(j[0].lat) * 1e4) / 1e4; S.home.lon = Math.round(Number(j[0].lon) * 1e4) / 1e4; S.hotels.forEach(h => { h.drive = 0; }); save(); render(); toast(t('home.found')); } else toast(t('pin.notFound')); }).catch(() => toast(t('pin.offline'))); }
  else if (a === 'lang') { S.lang = el.dataset.l; setLang(S.lang); save(); render(); }
  else if (a === 'sync') { if (window.Cloud) window.Cloud.dialog(() => window.appSync && window.appSync()); }
  else if (a === 'ex-off') { S.hotels = S.hotels.filter(x => !x.ex); save(); render(); }
  else if (a === 'ex-on') { S.hotels.push(...examples()); save(); render(); }
  else if (a === 'reset') sheet(`<h2>${esc(t('reset.h'))}</h2><p class="note">${esc(t('reset.sub'))}</p><div class="row end"><button class="btn sm" data-act="close">${esc(t('common.cancel'))}</button><button class="btn sm danger" data-act="reset-yes">${esc(t('reset.yes'))}</button></div>`);
  else if (a === 'reset-yes') { const lg = S.lang; reset(); S.lang = lg; save(true); closeSheet(); render(); }
  else if (a === 'export') { const url = URL.createObjectURL(exportBackup()), x = document.createElement('a'); x.href = url; x.download = 'grand-tour-' + new Date().toISOString().slice(0, 10) + '.json'; x.click(); setTimeout(() => URL.revokeObjectURL(url), 2000); }
  else if (a === 'reload') location.reload();
}

export function init() {
  document.addEventListener('click', ev => { const el = ev.target.closest('[data-act]'); if (el && !el.disabled) act(el); });
  document.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('g[data-act], [role=button][data-act]')) { ev.preventDefault(); act(ev.target); } });
  document.addEventListener('submit', ev => {
    const fm = ev.target.closest('[data-form=bands]'); if (!fm) return; ev.preventDefault();
    const b = cleanBands([1, 2, 3, 4].map(g => fm['b' + g].value)); if (!b) { toast(t('bands.bad')); return; }
    S.bands = b; S.names = [1, 2, 3, 4, 5].map(g => fm['n' + g].value.trim() || DEFAULT_NAMES[g - 1]); save(); closeSheet(); render();
  });
  const onField = (ev, done) => {
    const el = ev.target, d = ui.draft;
    if (el.dataset.d && d) { d[el.dataset.d] = el.value; if (el.dataset.d === 'ref' && $('#gPrev')) $('#gPrev').textContent = gradePrev(d); if (el.dataset.d === 'lat' || el.dataset.d === 'lon') { d.drive = 0; const f = document.querySelector('[data-d=drive]'); if (f) f.value = ''; } }
    else if (el.dataset.f === 'drive' && done) { S.ui.f.drive = Number(el.value); saveUi(); refreshAtlas(); }
    else if (el.dataset.f === 'sort' && done) { S.ui.sort = el.value; saveUi(); refreshAtlas(); }
    else if (el.dataset.f === 'cur' && done) { S.cur = el.value; save(); render(); }
    else if (el.dataset.w && done) { S.weights[el.dataset.w] = Number(el.value); save(); }
    else if (el.dataset.home) { const k = el.dataset.home; S.home[k] = k === 'name' ? el.value : Number(el.value) || 0; if (k !== 'name') S.hotels.forEach(h => { h.drive = 0; }); save(); }
    else if (el.dataset.inbox !== undefined && done) { setInbox(el.value.trim()); render(); }
    else if (el.dataset.import !== undefined && done && el.files[0]) { el.files[0].text().then(tx => { importBackup(tx); setLang(S.lang); render(); toast(t('data.imported')); }).catch(() => toast(t('data.importFail'))); }
  };
  document.addEventListener('input', ev => onField(ev, false));
  document.addEventListener('change', ev => onField(ev, true));
  let rz = null, lastW = document.documentElement.clientWidth;
  window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { const w = document.documentElement.clientWidth; if (w !== lastW && !$('#sheet').open && (S.ui.tab === 'atlas' || S.ui.tab === 'carnet')) { lastW = w; render(); } }, 150); });
  $('#sheet').addEventListener('click', ev => { if (ev.target === $('#sheet')) closeSheet(); });
  $('#sheet').addEventListener('close', () => { ui.draft = null; ui.found = null; ui.add = null; });
  render(); refreshSession();
  /* shared from another app (Android share sheet) or opened as ?add=…: straight into the search */
  try { const sp = new URLSearchParams(location.search), shared = [sp.get('url'), sp.get('text'), sp.get('title'), sp.get('add')].filter(Boolean); if (shared.length) { history.replaceState(null, '', location.pathname); const link = shared.find(x => /https?:\/\//.test(x)); addSheet(link || shared.join(' ')); } } catch (e) { }
}
