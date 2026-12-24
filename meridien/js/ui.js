/* Méridien — the screens: home, search, a country, a subdivision, the comparison, about. The quizzes are in play.js. */
import { S, save, saveUi, remember, reset } from './store.js';
import { t, L, setLang, esc, rich } from './i18n.js';
import { A, $, $$, flag, ib, sheet, closeSheet, setMode, free, toast, shellText, name, url, loadSub, subMesh, canOpen, reindex, unwind, strips } from './app.js';
import { search } from './search.js';
import { num, short, density, dens, km2, money, ratio, times, the, The, gen, into, many, scaleFact, unitFact, source, locale } from './facts.js';
import { subsolar } from './sun.js';
import { at } from './geo.js';
import { quizMenu, leavePlay } from './play.js';

const V = { id: null, unit: null, level: null, cmp: null, pickFor: null, back: null, seen: null };
export const view = V;
const small = f => f ? `<small>${esc(source(f))}</small>` : `<small>${esc(t('f.none'))}</small>`;
const cell = (k, v, sub = '', wide) => `<div${wide ? ' class="w"' : ''}><dt>${esc(k)}</dt><dd>${v}${sub}</dd></div>`;
const listOf = a => new Intl.ListFormat(locale(L()), { type: 'conjunction' }).format(a);

/* ---------- home ---------- */
export function home(o = {}) {
  V.id = V.unit = V.level = V.cmp = V.seen = null; setMode('home'); closeSheet(); $('#prompt').hidden = true; blurSearch(); url('', o.push); document.title = 'Méridien'; if (A.stage) { A.stage.endCompare(); A.stage.setSub(null); A.stage.home(o); } sunLine();
}
/* where the Sun stands straight overhead at this moment */
export function sunLine() {
  const s = subsolar(), st = A.stage, m = st && (st.m.lite || st.m.world), f = m ? at(m, s.lon, s.lat) : -1, r = f >= 0 && A.row.get(m.ids[f]); const d = (v, p, n) => num(Math.abs(v), L(), 0) + '° ' + (v >= 0 ? p : n);
  $('#sun').textContent = r ? t('sun.over', { x: name(r) }) : t('sun.sea', { lat: d(s.lat, 'N', 'S'), lon: d(s.lon, 'E', L() === 'fr' ? 'O' : 'W') });
}
setInterval(() => { if (A.mode === 'home' && !document.hidden && A.rows.length) sunLine(); }, 60000);

/* ---------- a country ---------- */
export function openCountry(id, o = {}) {
  const r = A.row.get(id); if (!r) return home(); Object.assign(V, { id, unit: null, cmp: null }); if (V.subOf !== id) V.level = null; blurSearch(); setMode('country'); $('#prompt').hidden = true;
  sheet(countryHtml(r), countryActs(r)); url('c=' + id, o.push !== false); document.title = name(r) + ' · Méridien'; if (!o.quiet) remember('c:' + id);
  if (A.stage) { A.stage.endCompare(); if (A.stage.sub && A.stage.sub.id !== id) A.stage.setSub(null); A.stage.select(id); } if (canOpen(id)) openInside(id);
}
const countryActs = r => ib('search', 'find', t('shell.search')) + `<button class="btn grow" data-act="compare-with" data-id="${r.id}">${esc(t('c.with'))}</button>` + ib('home', 'x', t('shell.close'));
function countryHtml(r) {
  const l = L(), D = A.data, caps = r.cap || [], cur = r.cur || [], langs = (r.lang || []).map(c => D.lang[c]?.[l] || c), fact = scaleFact(r, A.row, l), reg = r.reg && D.reg[r.reg]?.[l];
  const capHtml = caps.length ? caps.map(c => esc(c[l] || c.en) + (c.role ? `<small>${esc(t('role.' + c.role))}</small>` : '')).join('') : '—';
  return `<div class="hd">${flag(r)}<div><h1${name(r).length > 19 ? ' class="long"' : ''}>${esc(name(r))}</h1><p class="under">${esc([r.k !== 'c' ? t('k.' + r.k) : '', reg].filter(Boolean).join(', '))}</p></div></div>
  <dl class="facts">${cell(t(caps.length > 1 ? 'f.capitals' : 'f.capital'), capHtml)}${cell(t('f.pop'), r.pop ? num(r.pop[0]) : '—', small(r.pop))}${cell(t('f.area'), r.area ? km2(r.area[0]) : '—', small(r.area))}${cell(t('f.density'), density(r) == null ? '—' : dens(density(r)), density(r) == null ? '' : `<small>${esc(t('f.perkm'))}</small>`)}</dl>
  ${canOpen(r.id) ? `<div id="inside">${insideHtml(r.id)}</div>` : ''}${fact ? `<p class="lede">${esc(fact.text)}</p>` : ''}
  <dl class="facts">${cell(t('f.cur', { n: cur.length || 1 }), cur.length ? cur.map(c => esc(D.cur[c]?.[l] || c) + ` <small>${esc(c)}</small>`).join('') : '—')}${cell(t('f.lang', { n: langs.length || 1 }), langs.length ? esc(listOf(langs)) + (r.lr ? `<small>${esc(t('f.more', { n: r.lr }))}</small>` : '') : '—')}</dl>
  ${r.note ? `<p class="note">${esc(r.note[l])}</p>` : ''}`;
}

/* ---------- inside a country ---------- */
const lname = (lv, n) => { const x = lv.name[L()] || lv.name.en; return n === 1 ? x[0] : x[1]; };
function insideHtml(id) {
  const s = A.subs.get(id), ix = A.subIndex.find(x => x.id === id); if (!s) return `<div class="seg" aria-hidden="true">${Object.values(ix.n).map(n => `<button disabled>${n}</button>`).join('')}</div>`;
  const lv = V.level || s.levels[0].id; return `<div class="seg" role="group">${s.levels.map(x => `<button data-act="level" data-l="${x.id}" aria-pressed="${x.id === lv}">${ix.n[x.id]} ${esc(lname(x, 2).toLocaleLowerCase(L()) === 'länder' ? 'Länder' : lname(x, 2).toLowerCase())}</button>`).join('')}</div>${strip(s, lv, s.units[lv])}`;
}
const inCodes = us => us.slice().sort((a, b) => a.c.localeCompare(b.c, 'en', { numeric: false }));
const strip = (s, lv, us) => { const codes = s.id === 'FRA' && lv === 'dep', l = L(); return `<div class="strip">${(codes ? inCodes(us) : us.slice().sort((a, b) => a.n[l].localeCompare(b.n[l], l))).map(u => `<button data-act="unit" data-u="${u.c}" data-l="${lv}"${V.seen?.id === s.id && V.seen[lv] === u.c ? ' aria-current="true"' : ''}>${codes ? `<b>${u.c}</b> ` : ''}${esc(u.n[l])}</button>`).join('')}</div>`; };
async function openInside(id, level) {
  let s; try { s = await loadSub(id); } catch (e) { return; } if (V.id !== id) return; V.subOf = id; V.level = level || V.level || s.levels[0].id; const box = $('#inside'); if (box && !V.unit) { box.innerHTML = insideHtml(id); strips(box); free(); }
  if (!A.stage) return; const lv = V.level, mesh = await subMesh(s, lv); if (V.id !== id || V.level !== lv || V.cmp) return; A.stage.setSub({ id, mesh, list: s.units[lv], codes: id === 'FRA' && lv === 'dep' }); return s;
}
export async function openUnit(id, level, code, o = {}) {
  if (V.id !== id || V.cmp) { V.id = id; V.cmp = null; V.unit = code; if (A.stage) { A.stage.endCompare(); A.stage.sel = { id }; } } V.unit = code; blurSearch();
  let s; try { s = await loadSub(id); } catch (e) { s = null; } if (V.id !== id) return; const lv = level && s?.by[level] ? level : s?.levels.at(-1).id, u = s?.by[lv]?.get(code); if (!u) return openCountry(id, o);
  V.unit = code; V.level = lv; V.subOf = id; saw(s, lv, u); setMode('country'); $('#prompt').hidden = true; sheet(unitHtml(s, lv, u), unitActs(s, u)); url(`c=${id}/${lv}/${code}`, o.push !== false); document.title = u.n[L()] + ' · Méridien'; remember(`u:${id}:${lv}:${code}`);
  if (A.stage) { if (A.stage.sub?.id !== id || A.stage.sub.level !== lv) { const mesh = await subMesh(s, lv); if (V.unit !== code || V.id !== id) return; A.stage.setSub({ id, level: lv, mesh, list: s.units[lv], codes: id === 'FRA' && lv === 'dep' }); } A.stage.sel = { id }; A.stage.selectUnit(u); }
}
/* the subdivisions last looked at stay marked in their rows of chips; a department only as long as its region is the one on screen */
function saw(s, lv, u) { const old = V.seen?.id === s.id ? V.seen : { id: s.id }, below = s.levels[s.levels.findIndex(x => x.id === lv) + 1]?.id; if (below && !u.sub?.includes(old[below])) delete old[below]; V.seen = { ...old, [lv]: u.c }; }
const unitActs = (s, u) => ib('home', 'up', t('shell.back')) + ib('search', 'find', t('shell.search')) + `<button class="btn grow" data-act="country" data-id="${s.id}">${esc(name(A.row.get(s.id)))}</button>` + ib('home', 'x', t('shell.close'));
function unitHtml(s, lv, u) {
  const l = L(), i = s.levels.findIndex(x => x.id === lv), L0 = s.levels[i], up = u.up && s.levels[i - 1] && s.by[s.levels[i - 1].id].get(u.up), kids = u.sub && s.levels[i + 1], fact = unitFact(u, A.rows, s.id, l), caps = u.cap || [], home = name(A.row.get(s.id)), showCode = u.c && !(s.id === 'POL');
  return `<div class="hd">${showCode ? `<span class="badge">${esc(u.c)}</span>` : ''}<div><h1${u.n[l].length > 19 ? ' class="long"' : ''}>${esc(u.n[l])}</h1><p class="under">${esc(u.x ? home : `${lname(L0, 1)}, ${up ? up.n[l] : home}`)}</p></div></div>
  <dl class="facts">${cell(s.capital[l], caps.length ? caps.map(c => esc(c[l] || c.fr || c.en)).join('<br>') : '—')}${cell(t('f.pop'), u.pop ? num(u.pop[0]) : '—', small(u.pop))}${cell(t('f.area'), u.area ? km2(u.area[0]) : '—', small(u.area))}${cell(t('f.density'), density(u) == null ? '—' : dens(density(u)), density(u) == null ? '' : `<small>${esc(t('f.perkm'))}</small>`)}
  ${u.loc ? cell(t('f.native'), esc(u.loc)) : ''}${showCode ? '' : cell(t('f.code'), esc(u.c))}${up ? cell(t('f.inRegion'), `<button class="link" data-act="unit" data-l="${s.levels[i - 1].id}" data-u="${up.c}">${esc(up.n[l])}</button>`) : ''}</dl>
  ${fact ? `<p class="lede">${esc(fact)}</p>` : ''}${kids ? `<p class="under" style="margin-top:14px">${esc(lname(kids, 2))}</p>${strip(s, kids.id, u.sub.map(c => s.by[kids.id].get(c)).filter(Boolean))}` : ''}${u.note ? `<p class="note">${esc(u.note[l])}</p>` : ''}`;
}

/* ---------- search ---------- */
let hits = [];
export function openSearch(pickFor) {
  V.pickFor = pickFor || null; if (A.mode !== 'search') V.back = A.mode; setMode('search'); $('#prompt').hidden = true; const q = $('#q'); q.value = ''; $('#find .x').hidden = false; results(); q.focus({ preventScroll: true });
  if (A.subIndex.length > A.subs.size) Promise.all(A.subIndex.map(x => loadSub(x.id).catch(() => null))).then(() => { if (A.mode === 'search') results(); });
}
function blurSearch() { $('#find .x').hidden = true; $('#q').value = ''; $('#q').blur(); }
export function closeSearch() { blurSearch(); V.pickFor = null; const b = V.back; V.back = null; if (b === 'compare' && V.cmp) compare(...V.cmp, { push: false }); else if (V.unit) openUnit(V.id, V.level, V.unit, { push: false }); else if (V.id) openCountry(V.id, { push: false }); else home({ stay: true }); }
function hitHtml(key, top, by) {
  const p = key.split(':'), l = L(); if (p[0] === 'c') { const r = A.row.get(p[1]); if (!r) return ''; const cap = by && (r.cap || []).find(c => c[l] !== r.n[l] && [c.en, c.fr].some(x => x.toLowerCase().includes(by.slice(0, 4))) && !r.n[l].toLowerCase().includes(by.slice(0, 4))); return `<li><button class="hit${top ? ' top' : ''}" data-act="hit" data-k="${key}">${flag(r, 's')}<div><b>${esc(name(r))}</b><span>${esc(cap ? cap[l] + ', ' + low1(t('se.capitalOf', { x: gen(r) })) : [r.k !== 'c' ? t('k.' + r.k) : '', r.reg ? A.data.reg[r.reg]?.[l] : ''].filter(Boolean).join(', '))}</span></div></button></li>`; }
  const s = A.subs.get(p[1]), u = s?.by[p[2]]?.get(p[3]); if (!u) return ''; const lv = s.levels.find(x => x.id === p[2]); return `<li><button class="hit${top ? ' top' : ''}" data-act="hit" data-k="${key}"><span class="code">${esc(s.id === 'POL' ? '' : u.c)}</span><div><b>${esc(u.n[l])}</b><span>${esc([u.x ? '' : lname(lv, 1), name(A.row.get(s.id)), u.cap?.[0]?.[l] || ''].filter(Boolean).join(', '))}</span></div></button></li>`;
}
const low1 = s => s.charAt(0).toLowerCase() + s.slice(1);
export function results() {
  const q = $('#q').value.trim(), only = V.pickFor; let html;
  if (q) { hits = search(A.index, q, 24).filter(h => !only || (h.key[0] === 'c' && h.key !== 'c:' + only.id && h.e.r.area)).slice(0, 7); html = hits.length ? `<ul class="res">${hits.map((h, i) => hitHtml(h.key, !i, h.by)).join('')}</ul>` : `<p class="none">${esc(t('se.none'))}</p>`; }
  else {
    hits = []; const rec = S.recent.filter(k => !only || k[0] === 'c' && k !== 'c:' + only.id).slice(0, only ? 4 : 3), open = only ? ['USA', 'FRA', 'BRA', 'RUS', 'AUS', 'DEU'].filter(x => x !== only.id && !rec.includes('c:' + x)).slice(0, 5 - rec.length) : A.subIndex.map(s => s.id).filter(x => !rec.includes('c:' + x));
    const tip = only && `<p class="sub">${esc((only.id ? t('se.with', { x: the(A.row.get(only.id)) }) : t('se.first')) + ' ')}(${esc(t('se.tapGlobe'))})</p>`;
    html = `${only ? '' : `<div class="strip" style="margin:4px 0 0;padding:2px 14px 8px"><button data-act="lucky">${esc(t('se.lucky'))}</button></div>`}${only ? tip : ''}<ul class="res">${[...rec, ...open.map(x => 'c:' + x)].map(k => hitHtml(k)).join('')}</ul>`;
  }
  sheet(html, '', true); $('#sheet').classList.remove('full'); const b = $('#body'); b.scrollTop = 0;
}
export function choose(key) {
  const p = key.split(':'), pf = V.pickFor; if (pf && p[0] === 'c') { V.pickFor = null; V.back = null; if (!pf.id) return openSearch({ id: p[1] }); return compare(...(pf.slot === 1 ? [pf.id, p[1]] : pf.slot === 0 ? [p[1], pf.id] : [pf.id, p[1]])); }
  V.pickFor = null; V.back = null; p[0] === 'c' ? openCountry(p[1]) : openUnit(p[1], p[2], p[3]);
}

/* ---------- true-scale comparison ---------- */
export function compare(a, b, o = {}) {
  const X = A.row.get(a), Y = A.row.get(b); if (!X || !Y || a === b) return home(); Object.assign(V, { id: null, unit: null, cmp: [a, b] }); blurSearch(); setMode('compare'); $('#prompt').hidden = true; sheet(compareHtml(X, Y), ib('search', 'find', t('shell.search')) + `<button class="btn grow" data-act="swap">${esc(t('c.swap'))}</button>` + ib('home', 'x', t('shell.close')));
  url(`cmp=${a},${b}`, o.push !== false); document.title = `${name(X)} / ${name(Y)} · Méridien`; if (A.stage) { A.stage.setSub(null); A.stage.endCompare(); A.stage.compare(a, b); }
}
export function scaleLine(X, Y, l = L()) {
  const q = X.area && Y.area && ratio(X.area[0], Y.area[0]); if (!q) return ''; if (q.n < 1.03) return t('c.same', { A: The(X, l), b: the(Y, l) }); const [s, g] = q.big === 0 ? [Y, X] : [X, Y]; return t('c.fits', { A: The(s, l), into: into(g, l), n: times(q.n, l), k: many(s) });
}
function compareHtml(X, Y) {
  const l = L(), row = (k, vx, vy, fmt, sx, sy) => { const q = ratio(vx, vy), tag = i => q && q.big === i && q.n >= 1.05 ? `<em>${esc(t('c.times', { n: times(q.n, l) }))}</em>` : ''; return `<tr><th colspan="2" scope="rowgroup">${esc(k)}</th></tr><tr><td>${vx == null ? '—' : esc(fmt(vx))}${tag(0)}${sx || ''}</td><td>${vy == null ? '—' : esc(fmt(vy))}${tag(1)}${sy || ''}</td></tr>`; };
  const s = f => f ? `<small>${esc(source(f))}</small>` : '', dx = density(X), dy = density(Y), per = r => r.gdp && r.pop ? r.gdp[0] * 1e6 / r.pop[0] : null;
  return `<div class="pair"><button data-act="cmp-pick" data-slot="0" aria-label="${esc(name(X))}. ${esc(t('c.change'))}">${flag(X)}<span>${esc(name(X))}</span></button><button data-act="cmp-pick" data-slot="1" aria-label="${esc(name(Y))}. ${esc(t('c.change'))}">${flag(Y)}<span>${esc(name(Y))}</span></button></div>
  <p class="big">${rich(scaleLine(X, Y, l))}</p>${A.stage ? `<p class="under">${esc(t('c.drag'))}</p>` : ''}${[X, Y].filter(far).map(r => `<p class="under">${esc(t('c.main', { x: gen(r, l) }))}</p>`).join('')}
  <table class="cmp">${row(t('f.area'), X.area?.[0], Y.area?.[0], v => km2(v, l), s(X.area), s(Y.area))}${row(t('f.pop'), X.pop?.[0], Y.pop?.[0], v => short(v, l), s(X.pop), s(Y.pop))}${row(t('f.density'), dx, dy, v => dens(v, l) + ' ' + t('f.perkm'))}${row(t('f.gdp'), X.gdp?.[0], Y.gdp?.[0], v => money(v, l), s(X.gdp), s(Y.gdp))}${sameYears(X, Y) ? row(t('f.gdpHead'), per(X), per(Y), v => num(v, l) + ' $') : ''}</table>
  <p class="note">${esc(t('c.gdpNote'))}</p>`;
}
/* GDP per person is only shown when both figures of both countries are of about the same year */
const sameYears = (...r) => r.every(x => x.gdp && x.pop && Math.abs(x.gdp[1] - x.pop[1]) <= 1);
/* countries with territories more than 50° away: outside the outline that is moved (stage.js, subset) and off the screen */
const far = r => ['FRA', 'NLD'].includes(r.id);

/* ---------- about and settings ---------- */
let sure = 0;
export function about() {
  setMode('about'); $('#prompt').hidden = true; blurSearch(); const l = L(), D = A.data, wb = !!D.src.wb, date = d => new Date(d + 'T12:00:00').toLocaleDateString(locale(l), { day: 'numeric', month: 'long', year: 'numeric' }), p = (h, k, v) => `<h3>${esc(t('a.' + h))}</h3><p>${rich(t('a.' + k, v))}</p>`;
  sheet(`<div class="txt"><h2>${esc(t('a.h'))}</h2><p>${esc(t('a.asof', { d: date(D.built) }))} ${esc(t('a.offline'))}</p>
  <h3>${esc(t('a.lang'))}</h3><div class="seg" role="group" style="margin-top:6px"><button data-act="lang" data-l="fr" aria-pressed="${l === 'fr'}" lang="fr">Français</button><button data-act="lang" data-l="en" aria-pressed="${l === 'en'}" lang="en">English</button></div>
  ${p('borders', 'borders.p', { v: D.src.ne.v })}${p('pop', 'pop.p', { src: t(wb ? 'a.popWb' : 'a.popWd') })}${p('sub', 'sub.p', { y: D.src.insee.year, de: t(D.src.laender ? 'src.laender' : 'src.wd'), pl: t(D.src.gus ? 'src.gus' : 'a.plWd') })}${p('gdp', 'gdp.p', { src: t(wb ? 'src.wb' : 'src.ne') })}${p('sun', 'sun.p')}${p('pics', 'pics.p', { v: D.src.cldr.v })}${p('quiz', 'quiz.p')}
  <h3>${esc(t('a.detail'))}</h3><p>${esc(t('a.q' + (A.stage?.tier || 0)))}. ${esc(t('a.detail.p'))}</p>
  <h3>${esc(t('a.scores'))}</h3><p>${esc(t(window.Cloud?.status === 'ok' ? 'a.synced' : 'a.sync'))}</p>${window.Cloud?.configured() ? `<button class="btn" data-act="sync">${esc(t('a.signin'))}</button> ` : ''}<button class="btn" data-act="reset">${esc(t('a.reset'))}</button></div>`, `<button class="btn main" data-act="about-close">${esc(t('shell.close'))}</button>`);
  $('#sheet').classList.add('full');
}

/* ---------- taps ---------- */
export const ACT = {
  about, home: () => unwind() || (V.unit ? openCountry(V.id) : home({ push: true })), quiz: () => quizMenu(), search: () => openSearch(), 'search-close': closeSearch, lucky: () => { const c = A.rows.filter(r => r.k === 'c'); openCountry(c[Math.floor(Math.random() * c.length)].id); },
  compare: () => openSearch({ id: null }), 'compare-with': e => openSearch({ id: e.dataset.id }), 'cmp-pick': e => { const k = +e.dataset.slot; openSearch({ id: V.cmp[1 - k], slot: k === 0 ? 0 : 1 }); }, swap: () => compare(V.cmp[1], V.cmp[0]),
  country: e => V.unit && e.dataset.id === V.id ? ACT.home() : openCountry(e.dataset.id), hit: e => choose(e.dataset.k), unit: e => openUnit(V.id, e.dataset.l, e.dataset.u),
  level: e => { V.level = e.dataset.l; openInside(V.id, V.level); },
  grow: () => { const s = $('#sheet'); s.classList.toggle('full'); if (!s.classList.contains('full')) { $('#body').scrollTop = 0; free(); } },
  'about-close': () => { $('#sheet').classList.remove('full'); route(true); },
  lang: e => { S.lang = e.dataset.l; setLang(S.lang); save(); if (A.stage) { A.stage.lang = S.lang; A.stage.labels.clear(); A.stage.dirty = true; } shellText(); sunLine(); about(); },
  sync: () => window.Cloud?.dialog(() => { window.appSync?.(); if (A.mode === 'about') about(); }),
  reset: e => { if (Date.now() - sure > 4000) { sure = Date.now(); e.textContent = t('a.resetSure'); return; } sure = 0; reset(); toast(t('a.resetDone')); about(); }
};
/* a tap on the globe outside the games */
export function onPick(hit) {
  if (A.mode === 'search') { if (V.pickFor && hit?.id) return choose('c:' + hit.id); $('#q').blur(); if (hit?.id) { V.back = null; V.pickFor = null; return openCountry(hit.id); } return closeSearch(); }
  if (!hit?.id) { if (A.mode === 'home' || A.mode === 'about') return; return A.mode === 'country' ? ACT.home() : undefined; }
  if (A.mode === 'compare') return; if (hit.unit) return V.unit === hit.unit ? undefined : openUnit(hit.id, V.level, hit.unit); if (hit.id === V.id && !V.unit) return; openCountry(hit.id);
}
/* open what the address says */
export function route(soft) {
  const h = location.hash; let m; if (soft && A.mode === 'play') return; leavePlay();
  if ((m = /^#cmp=([A-Z]{3}),([A-Z]{3})$/.exec(h))) return compare(m[1], m[2], { push: false }); if ((m = /^#c=([A-Z]{3})(?:\/(\w+)\/(\w+))?$/.exec(h))) return m[3] ? openUnit(m[1], m[2], m[3], { push: false }) : openCountry(m[1], { push: false }); if (/^#q/.test(h)) return quizMenu(h); home({ stay: soft });
}
export { reindex, saveUi, $$ };
