/* Firmament — every screen. route() reads the address and shows it; nothing here knows any tradition by name. */
import { A, $, S, sheet, closeSheet, setMode, free, url, here, icon, ib, toast, shellText, strips } from './app.js';
import { t, li, L, D, say, esc, DOM, REALMN, PARTN, KINDN, TIEN, TIEH, tieWords, VOICEN, LIFEN, PLACEDN } from './i18n.js';
import { DOMAINS, KINDS, PARTS, REALMS, VOICES, counts, siblings, sizeOf, keyOf, placesIn } from './model.js';
import { REALM, colourOf } from './sky.js';
import { search } from './search.js';
import { save, remember } from './store.js';
import { drawCoverage } from './coverage.js';
import { hub } from './nav.js';
import { timeline, pickTime, leaveTime, halt, TIMES } from './time.js';
import { journey, hold, leave, TRAVEL } from './travel.js';
import { quiz, quizMenu, drop, tapped, PLAY } from './play.js';

/* ---------- small pieces ---------- */
const P4 = 'M12 0C12.8 7.4 16.6 11.2 24 12 16.6 12.8 12.8 16.6 12 24 11.2 16.6 7.4 12.8 0 12 7.4 11.2 11.2 7.4 12 0Z';
export const mark = tier => `<svg class="mk m${tier}" viewBox="0 0 24 24" aria-hidden="true">${tier === 3 ? '<path d="M12 5l7 7-7 7-7-7z"/>' : `<path d="${P4}"/>${tier === 1 ? `<path d="${P4}" transform="rotate(45 12 12) translate(3.4 3.4) scale(.717)"/>` : ''}`}</svg>`;
/* a figure's own star: the shape of its kind, the colour of what it is about */
const SH = { first: '<circle cx="12" cy="12" r="5.6"/><circle cx="12" cy="12" r="9.6" fill="none" stroke="currentColor" stroke-width="1.6"/>', elder: '<circle cx="12" cy="12" r="7"/>', god: '<circle cx="12" cy="12" r="7"/>', spirit: '<path d="M12 3l9 9-9 9-9-9z"/>', hero: '<path d="M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/>', beast: '<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="3.2"/>' };
export const dotOf = (k, col) => `<svg class="fg" viewBox="0 0 24 24" aria-hidden="true" style="color:${col}">${SH[k]}</svg>`;
const flagMark = x => x.flag ? `<svg class="cf" viewBox="0 0 24 24" role="img" aria-label="${esc(t('flagB'))}"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16z" class="f"/></svg>` : '';
export const tierName = n => `${t('tier')} ${n} · ${t('tier' + n)}`;
const tier = n => `<span class="tag">${mark(n)}${tierName(n)}</span>`;
const life = l => `<span class="tag life ${l}"><i></i>${L(LIFEN[l])}</span>`;
export const chip = (h, html, cls = '') => `<button class="chip ${cls}" data-go="${h}">${html}</button>`;
export const row = (h, glyph, name, under, x) => `<li><button class="row" data-go="${h}">${glyph}<span><b>${name}</b><small>${under}</small></span>${x ? flagMark(x) : ''}</button></li>`;
export const sec = (title, html, cls = '') => html ? `<section class="${cls}"><h3>${title}</h3>${html}</section>` : '';
export const para = v => `<p>${L(v)}</p>`;
const alts = b => [...(b.o ? [`<span lang="und">${esc(b.o)}</span>`] : []), ...(b.alt || []).map(say).filter(n => n !== b.o && n !== say(b.n)).map(esc)].join(' · ');
export const flagBox = x => x.flag ? `<p class="flagged">${flagMark(x)}<span><b>${t('flagB')}.</b> ${t(x.flag === 'told' ? 'flagO' : 'flagX')}</span></p>` : '';
export const src = (s, locs = []) => `${s.a ? L(s.a) + ', ' : ''}<cite>${s.u ? `<a href="${esc(s.u)}" target="_blank" rel="noopener">${L(s.t)}</a>` : L(s.t)}</cite>${locs.length ? ', ' + esc(placesIn(s, locs, li())) : ''}${s.y ? `, ${D(s.y)}` : ''}`;
/* the sources of one entry, with the exact place and whose voice each one is */
export const cites = (S_, refs) => { const by = new Map(); for (const r of refs) { const k = keyOf(r), loc = r.slice(k.length + 1); by.set(k, [...(by.get(k) || []), loc].filter(Boolean)); } return `<ul class="src">${[...by].map(([k, l]) => `<li>${src(S_[k], l)} <em>${L(VOICEN[S_[k].k])}</em></li>`).join('')}</ul>`; };
export const head = (h1, tags, under = '') => `<div class="hd"><div class="tags">${tags}</div><h1>${h1}</h1>${under ? `<p class="under">${under}</p>` : ''}</div>`;
export const nameOf = x => L(x.n);
/* somewhere new: its first page. Back, and closing the search, find a tradition as it was left */
let fresh = null; export const go = (h, push = true) => { fresh = h; if (url(h, push)) route(); };

/* ---------- which world is in front ---------- */
export function earth() { document.body.classList.remove('insky'); if (A.stage) { A.stage.asleep = false; A.stage.dirty = true; } if (A.sky?.on) A.sky.close(A.stage?.disc()); }
function heaven(T, sel, cast) { const coming = !document.body.classList.contains('insky'); document.body.classList.add('insky'); const d = coming ? A.stage?.disc() : null; A.sky.open(T, d).then(() => { if (A.stage && document.body.classList.contains('insky')) A.stage.asleep = true; }); A.sky.focus(sel, cast); }

/* ---------- home ---------- */
function home() {
  setMode('home'); earth(); tiers(); key(!S.ui.key); closeSheet(); A.stage?.home({ stay: true });
}
/* what the stars mean, said on the globe itself: open on the first visit, until it is put away */
function key(open) {
  const el = $('#key'), b = $('#tools [data-act=key]'); el.hidden = !open; b.setAttribute('aria-expanded', open); if (open) el.innerHTML = `<ul>${[1, 2, 3].map(k => `<li>${mark(k)}<span>${t('key' + k)}</span></li>`).join('')}<li><i class="lit" aria-hidden="true"></i><span>${t('keyLit')}</span></li></ul>${ib('key', 'x', t('close'))}`; free();
}
/* the three tiers: what each star means, how many there are, and a switch for each */
export function tiers() {
  const n = counts(A.T, A.C.creatures), N = { 1: n[1].traditions, 2: n[2].traditions, 3: n[3].total }, on = shown();
  $('#tiers').innerHTML = [1, 2, 3].map(k => `<button data-act="tier" data-n="${k}" aria-pressed="${on.has(k)}" aria-label="${esc(t('showTier', k))}">${mark(k)}<span><b>${t('tier')} ${k}</b><small>${t(k === 3 ? 'tier3s' : 'tier' + k)} <i>${N[k]}</i></small></span></button>`).join(''); flat(on);
}
const shown = () => A.stage?.show || A.show;
/* without WebGL 2 (js/main.js puts #flat in the place of the globe): the flat map, and under it everything the chosen tiers hold */
function flat(on) {
  const el = $('#flat'), sig = [S.lang, ...on, A.T.length, A.C.creatures.length].join(); if (!el || el.dataset.sig === sig) return; el.dataset.sig = sig; const T = A.T.filter(x => on.has(x.tier)), C = on.has(3) ? A.C.creatures : [];
  el.innerHTML = `<canvas aria-hidden="true"></canvas><p>${t('noGL')}</p>${T.length ? allT(T) : ''}${C.length ? allC(C) : ''}`; drawCoverage($('canvas', el), T, C, []).catch(() => $('canvas', el)?.remove());
}

/* ---------- a tradition ---------- */
const kept = {};                                                    // the tab and the scroll of the last tradition, for the way back only
function tradition(T, o = {}) {
  setMode('tradition'); earth(); remember('#t=' + T.id); const k = kept.id === T.id && !o.fresh ? kept : Object.assign(kept, { id: T.id, tab: 'overview', top: 0, full: false }), tab = o.tab || k.tab; if (o.tab) { k.tab = o.tab; k.top = 0; }
  const mine = A.C.creatures.filter(c => c.t === T.id), bar = ['overview', 'figures', 'stories', 'sources'].map(x => `<button role="tab" data-act="tab" data-tab="${x}" aria-selected="${x === tab}">${t(x)}</button>`).join('');
  const body = { overview: () => overview(T, mine), figures: () => figures(T), stories: () => stories(T), sources: () => sources(T) }[tab]();
  const j = T.journeys, acts = `<button class="btn main" data-go="#t=${T.id}/sky"><span>${t('openSky')}<small>${t('nFig', T.beings.length)}</small></span></button>${j.length ? `<button class="btn" data-go="#t=${T.id}/${j[0].id}">${t('journey')}</button>` : ''}${ib('home', 'x', t('close'))}`;
  sheet(`${head(nameOf(T), tier(T.tier) + life(T.life), L(T.place))}<div class="seg" role="tablist">${bar}</div><div role="tabpanel">${body}</div>`, acts, o.tab ? { keep: true } : { top: k.top, full: k.full }); if (o.tab) $('#body').scrollTop = 0;
  if (!o.tab) A.stage?.select('#t=' + T.id, mine.map(c => '#c=' + c.id));
}
function overview(T, mine) {
  const flagged = T.beings.filter(b => b.flag).length + T.stories.filter(s => s.flag).length, all = T.beings.length + T.stories.length;
  return `<p class="lede">${L(T.intro)}</p>${sec(t('today'), T.today && para(T.today), 'now')}
  <dl class="facts"><div><dt>${t('people')}</dt><dd>${L(T.people)}</dd></div><div><dt>${t('when')}</dt><dd>${L(T.when)}</dd></div><div class="w"><dt>${t('region')}</dt><dd>${L(T.region)}</dd></div>${T.call ? `<div class="w"><dt>${t('call')}</dt><dd><i>${esc(T.call[0])}</i>, ${esc(say(T.call.slice(1)))}</dd></div>` : ''}</dl>
  ${sec(t('care'), T.care && para(T.care))}${sec(t('gap'), para(T.gap))}${sec(t('evidence'), para(T.evidence) + (flagged ? `<p class="flagged">${flagMark({ flag: true })}<span>${t('flagT', flagged, all).replace(/ ?:$/, '.')}</span></p>` : ''))}
  ${mine.length ? sec(t('related'), `<ul class="rows">${mine.map(c => row('#c=' + c.id, dotOf('spirit', REALM[DOMAINS[c.d[0]]]), nameOf(c), L(c.r), c)).join('')}</ul>`) : ''}`;
}
const byKind = T => KINDS.map(k => [k, T.beings.filter(b => b.k === k).sort((a, b) => b.m - a.m || say(a.n).localeCompare(say(b.n), S.lang))]).filter(g => g[1].length);
const figures = T => byKind(T).map(([k, l]) => sec(`${L(T.groups?.[k] || KINDN[k])} <i>${l.length}</i>`, `<ul class="rows">${l.map(b => row(`#t=${T.id}/${b.id}`, dotOf(b.k, colourOf(b)), nameOf(b), L(b.r), b)).join('')}</ul>`)).join('');
const stories = T => `${T.journeys.length ? sec(t('journey'), `<ul class="rows">${T.journeys.map(j => row(`#t=${T.id}/${j.id}`, `<span class="nr">${icon('next')}</span>`, nameOf(j), t('stops', j.stops.length), j)).join('')}</ul>`) : ''}${sec(t('stories'), `<ul class="rows">${T.stories.map(s => row(`#t=${T.id}/${s.id}`, '<span class="nr"></span>', nameOf(s), esc(s.w.map(i => say(T.by.get(i).n)).slice(0, 4).join(', ')), s)).join('')}</ul>`)}`;
const sources = T => `${para(T.evidence)}${VOICES.map(v => { const l = Object.values(T.sources).filter(s => s.k === v); return l.length ? sec(L(VOICEN[v]), `<ul class="src">${l.map(s => `<li>${src(s)}</li>`).join('')}</ul>`) : ''; }).join('')}`;

/* ---------- its sky ---------- */
function skyOf(T) {
  setMode('sky', true); heaven(T);
  sheet(`<div class="hd line"><div><h1>${nameOf(T)}</h1><p class="under">${t('tapStar', T.beings.length)}</p></div>${mark(T.tier)}</div>`, `<button class="btn main" data-act="legend">${t('legend')}</button>${ib('up', 'x', t('toEarth'))}`);
}
function legend() {
  const line = (d, col, w = 1.6, two) => `<svg class="ln" viewBox="0 0 44 12" aria-hidden="true" style="color:${col}">${two ? `<path d="M2 4h40M2 8h40" stroke-width="1.3"/>` : `<path d="M2 6h40" stroke-width="${w}" stroke-dasharray="${d}"/>`}</svg>`;
  $('#body').insertAdjacentHTML('beforeend', `<div class="legend"><p>${t('legendSize')}</p><h3>${t('legendCol')}</h3><ul>${REALMS.map(r => `<li>${dotOf('god', REALM[r])}${L(REALMN[r])}</li>`).join('')}</ul><h3>${t('legendShape')}</h3><ul>${KINDS.filter(k => A.sky.t.beings.some(b => b.k === k)).map(k => `<li>${dotOf(k, '#f4e7d2')}${L(A.sky.t.groups?.[k] || KINDN[k])}</li>`).join('')}</ul><h3>${t('legendLine')}</h3><ul><li>${line('', '#f4e7d2')}${t('lineChild')}</li><li>${line('', '#ff9f90', 1, true)}${t('lineWed')}</li><li>${line('2 4', '#d8c4a4')}${t('lineAide')}</li><li>${line('9 4', '#74b7ea')}${t('lineForm')}</li><li>${line('5 5', '#ff6a45')}${t('lineFoe')}</li></ul><p>${t('lineMaybe').replace(/^./, c => c.toUpperCase())}.</p></div>`);
}

/* ---------- one being ---------- */
const TIED = { child: ['parents', 'children'], wed: ['partners', 'partners'], sib: ['siblings', 'siblings'], made: ['made', 'made'], form: ['form', 'form'], aide: ['aide', 'aide'], kin: ['aide', 'aide'], foe: ['foe', 'foe'] };
function being(T, b) {
  setMode('being', true); remember(`#t=${T.id}/${b.id}`); heaven(T, b.id); const G = new Map(), put = (g, id, words, maybe) => { if (!G.has(g)) G.set(g, []); G.get(g).push([id, words, maybe]); };
  for (const x of b.ties) { const g = TIED[x.type][x.out ? 0 : 1]; put(g, x.to, x.label || (['parents', 'children', 'partners', 'siblings', 'foe'].includes(g) ? '' : TIEN[x.type][x.out ? 0 : 1]), x.maybe && !x.label); }
  for (const id of siblings(T, b.id)) if (!G.get('siblings')?.some(e => e[0] === id)) put('siblings', id, '');
  const small = s => s && `<small>${esc(s)}</small>`, tie = ([id, words, maybe]) => { const o = T.by.get(id), [a, n, z] = tieWords(words, say(o.n)); return chip(`#t=${T.id}/${id}`, `${dotOf(o.k, colourOf(o))}<span>${small(a)}${esc(n)}${small(z)}${maybe ? small(` (${t('maybe')})`) : ''}</span>`); };
  const ties = Object.keys(TIEH).filter(g => G.has(g)).map(g => `<dt>${L(TIEH[g])}</dt><dd>${G.get(g).map(tie).join('')}</dd>`).join('');
  const S_ = [...T.stories, ...T.journeys].filter(x => x.w?.includes(b.id));
  sheet(`${head(nameOf(b), `<span class="tag">${dotOf(b.k, colourOf(b))}${L(T.n)} · ${L(T.groups?.[b.k] || KINDN[b.k])}</span>`, [L(b.r), alts(b)].filter(Boolean).join('<br>'))}<p class="lede">${L(b.x)}</p>${b.v ? sec(t('variants'), para(b.v)) : ''}${flagBox(b)}${ties ? `<dl class="ties">${ties}</dl>` : ''}
  ${S_.length ? sec(t('inStories'), `<div class="chips">${S_.map(s => chip(`#t=${T.id}/${s.id}`, nameOf(s))).join('')}</div>`) : ''}${sec(t('about_'), `<div class="chips">${b.d.map(d => chip('#d=' + d, L(DOM[d]))).join('')}</div>`)}${sec(t('sources'), cites(T.sources, b.s))}`, `<button class="btn main" data-go="#t=${T.id}/sky">${t('whole')}</button>${ib('up', 'x', t('close'))}`);
}

/* ---------- a story ---------- */
function story(T, s) {
  setMode('story', true); remember(`#t=${T.id}/${s.id}`); heaven(T, null, s.w);
  sheet(`${head(nameOf(s), `<span class="tag">${L(T.n)} · ${t('story')}</span>`)}<p class="lede">${L(s.x)}</p>${s.v ? sec(t('variants'), para(s.v)) : ''}${flagBox(s)}${sec(t('cast'), `<div class="chips">${s.w.map(i => T.by.get(i)).map(b => chip(`#t=${T.id}/${b.id}`, `${dotOf(b.k, colourOf(b))}<span>${nameOf(b)}</span>`)).join('')}</div>`)}${sec(t('sources'), cites(T.sources, s.s))}`, `<button class="btn main" data-go="#t=${T.id}/sky">${t('whole')}</button>${ib('up', 'x', t('close'))}`);
}

/* ---------- a creature or spirit ---------- */
function creature(c) {
  setMode('creature'); earth(); remember('#c=' + c.id); const T = c.t && A.by.get(c.t);
  sheet(`${head(nameOf(c), tier(3) + (c.life === 'living' ? life('living') : ''), [L(c.r), alts(c)].filter(Boolean).join('<br>'))}<p class="lede">${L(c.x)}</p>${sec(t('variants'), para(c.v))}${flagBox(c)}
  <dl class="facts"><div><dt>${t('tradition')}</dt><dd>${L(c.of)}</dd></div><div><dt>${t('region')}</dt><dd>${L(c.region)}</dd></div></dl>${sec(t('where'), `<ul class="pins">${c.pins.map(p => `<li>${mark(3)}${L(p[2])}</li>`).join('')}</ul>`)}${sec(t('about_'), `<div class="chips">${c.d.map(d => chip('#d=' + d, L(DOM[d]))).join('')}</div>`)}${sec(t('sources'), cites(A.C.sources, c.s))}`, `${T ? `<button class="btn main" data-go="#t=${T.id}">${L([`${say(T.n)}: ${t('belongs').toLowerCase()}`, `${say(T.n)} : ${t('belongs').toLowerCase()}`])}</button>` : ''}${ib('home', 'x', t('close'), T ? '' : 'style="margin-left:auto"')}`);
  A.stage?.select('#c=' + c.id, T ? ['#t=' + T.id] : []);
}

/* ---------- a theme, across peoples but never mixing them ---------- */
function theme(d) {
  setMode('theme'); earth(); const G = A.T.map(T => [T, T.beings.filter(b => b.d.includes(d)).sort((a, b) => b.m - a.m)]).filter(g => g[1].length), C = A.C.creatures.filter(c => c.d.includes(d)), n = G.reduce((s, g) => s + g[1].length, 0);
  sheet(`${head(L(DOM[d]), `<span class="tag">${t('theme')}</span>`, t('themeN', n, G.length))}<div class="strip">${Object.keys(DOM).filter(k => A.T.some(T => T.beings.some(b => b.d.includes(k)))).map(k => `<button data-act="theme" data-d="${k}" ${k === d ? 'aria-current="true"' : ''}>${L(DOM[k])}</button>`).join('')}</div>${G.map(([T, l]) => sec(`${mark(T.tier)}${nameOf(T)}`, `<ul class="rows">${l.map(b => row(`#t=${T.id}/${b.id}`, dotOf(b.k, REALM[DOMAINS[d]]), nameOf(b), L(b.r), b)).join('')}</ul>`)).join('')}${C.length ? sec(`${mark(3)}${t('themeC')}`, `<ul class="rows">${C.map(c => row('#c=' + c.id, dotOf('spirit', REALM[DOMAINS[d]]), nameOf(c), L(c.of), c)).join('')}</ul>`) : ''}`, ib('home', 'x', t('close'), 'style="margin-left:auto"'));
  A.stage?.mark([...G.map(g => '#t=' + g[0].id), ...C.map(c => '#c=' + c.id)]);
}

/* ---------- search ---------- */
const hit = (e, top) => {
  const u = { tradition: () => [mark(e.t.tier), nameOf(e.t), `${tierName(e.t.tier)} · ${L(e.t.people)}`], being: () => [dotOf(e.x.k, colourOf(e.x)), nameOf(e.x), `${L(e.t.n)} · ${L(e.x.r)}`], story: () => ['<span class="nr"></span>', nameOf(e.x), `${L(e.t.n)} · ${t('story')}`], journey: () => [`<span class="nr">${icon('next')}</span>`, nameOf(e.x), `${L(e.t.n)} · ${t('journey')}, ${t('stops', e.x.stops.length)}`], stop: () => [`<span class="nr">${icon('next')}</span>`, L(e.stop.n), `${L(e.t.n)} · ${nameOf(e.x)}`], creature: () => [mark(3), nameOf(e.x), `${t('tier3')} · ${L(e.x.of)}`], theme: () => ['<span class="nr"></span>', L(DOM[e.d]), t('theme')] }[e.type]();
  return `<li><button class="row ${top ? 'top' : ''}" data-go="${e.key}">${u[0]}<span><b>${u[1]}</b><small>${u[2]}</small></span></button></li>`;
};
/* every tradition, every creature, by part of the world and then by name */
const byName = (a, b) => say(a.n).localeCompare(say(b.n), S.lang), byPart = (list, f) => PARTS.map(p => { const l = list.filter(x => x.part === p).sort(byName); return l.length ? `<h4>${L(PARTN[p])}</h4><ul class="rows">${l.map(f).join('')}</ul>` : ''; }).join('');
const allT = list => sec(t('allT'), byPart(list, T => hit({ type: 'tradition', key: '#t=' + T.id, t: T }))), allC = list => sec(t('allC'), byPart(list, c => hit({ type: 'creature', key: '#c=' + c.id, x: c })));
export function openSearch() { if (A.mode === 'search') return; hold(); halt(); setMode('search', false); $('.x[data-act=search-close]').hidden = false; earth(); results(); if (document.activeElement !== $('#q')) $('#q').focus(); }
export function results() {
  const q = $('#q').value.trim(); if (A.mode !== 'search') return; const themes = () => sec(t('themes'), `<div class="chips">${['sun', 'storm', 'sea', 'love', 'trickster', 'death', 'creation', 'harvest', 'war', 'music'].filter(d => A.T.some(T => T.beings.some(b => b.d.includes(d)))).map(d => chip('#d=' + d, L(DOM[d]))).join('')}</div>`);
  if (q) { const l = search(A.index, q, 30), said = esc(li() ? `« ${q} »` : `“${q}”`); return sheet(!l.length ? `<div class="none" role="status"><h2>${t('none', said)}</h2><p>${t('noneX')}</p></div>${themes()}` : `${l.near ? `<p class="none" role="status">${t('nearX', said)}</p>` : ''}<ul class="rows res">${(l.near ? l.slice(0, 5) : l).map((e, i) => hit(e, !i && !l.near)).join('')}</ul>`); }
  const find = k => A.index.find(x => x.e.key === k)?.e, rec = S.recent.map(find).filter(Boolean).slice(0, 4);
  sheet(`${rec.length ? sec(t('recent'), `<ul class="rows">${rec.map(e => hit(e)).join('')}</ul>`) : ''}${themes()}${allT(A.T)}${allC(A.C.creatures)}`);
}
export function choose(h) { $('#q').blur(); $('#q').value = ''; endSearch(); fresh = h; if (h === here()) route(); else go(h); }
function endSearch() { $('.x[data-act=search-close]').hidden = true; $('#q').value = ''; $('#q').blur(); }

/* ---------- about, with the coverage map ---------- */
function about() {
  setMode('about'); earth(); const n = counts(A.T, A.C.creatures), G = A.G.gaps, mong = A.T.find(T => T.id === 'mongolian'), by = mong && sizeOf(mong), list = k => PARTS.map(p => { const l = A.T.filter(T => T.tier === k && T.part === p); return l.map(T => { const z = sizeOf(T); return row('#t=' + T.id, mark(k), nameOf(T), `${L(PARTN[p])} · ${t('aRow', z.beings, z.stories, z.journeys)}`); }).join(''); }).join('');
  sheet(`<div class="hd"><h1>${t('aTitle')}</h1></div><div class="seg" role="group" aria-label="${esc(t('aLang'))}"><button data-act="lang" data-l="fr" aria-pressed="${S.lang === 'fr'}" lang="fr">Français</button><button data-act="lang" data-l="en" aria-pressed="${S.lang === 'en'}" lang="en">English</button></div><p class="lede">${t('aLead')}</p>
  ${sec(t('aMap'), `<div class="pan" id="covers"><canvas id="cover" role="img" aria-label="${esc(t('aMapAlt', n[1].traditions, n[2].traditions, n[3].total, G.length))}"></canvas></div><div class="mapbar"><p id="covered" aria-live="polite">${t('aMapTap')}</p><button class="chip" data-act="map-size" aria-pressed="false">${t('aMapBig')}</button></div><p class="key"><span>${mark(1)}${t('tier1')}</span><span>${mark(2)}${t('tier2')}</span><span>${mark(3)}${t('tier3s')}</span><span><svg class="mk ring" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.5"/></svg>${t('aGapKey')}</span></p>`)}
  <section><h3>${t('aIn')}</h3><h4>${mark(1)}${tierName(1)}</h4><p>${t('aT1', n[1].traditions, n[1].total)}</p><ul class="rows">${list(1)}</ul><h4>${mark(2)}${tierName(2)}</h4><p>${t('aT2', n[2].traditions, n[2].total)}</p><ul class="rows">${list(2)}</ul><h4>${mark(3)}${tierName(3)}</h4><p>${t('aT3', n[3].total)}</p><div class="chips">${[...A.C.creatures].sort(byName).map(c => chip('#c=' + c.id, nameOf(c))).join('')}</div></section>
  ${sec(t('aGaps'), `<p>${t('aGapsX')}</p>${PARTS.map(p => { const l = G.filter(g => g.part === p); return l.length ? `<h4>${L(PARTN[p])}</h4><dl class="gaps">${l.map(g => `<dt>${nameOf(g)}</dt><dd>${L(g.why)}</dd>`).join('')}</dl>` : ''; }).join('')}`)}
  ${by ? sec(t('aMong'), `<p>${t('aMongX', by.beings, by.stories)}</p>`) : ''}
  ${sec(t('aVoice'), `<p>${t('aVoiceX')}</p><dl class="gaps">${[['own', 'vOwn'], ['community', 'vCom'], ['near', 'vNear'], ['told', 'vTold'], ['colonial', 'vCol'], ['study', 'vStu']].map(([k, w]) => `<dt>${L(VOICEN[k])}</dt><dd>${t(w)}</dd>`).join('')}</dl><p class="flagged">${flagMark({ flag: true })}<span>${t('aFlag')}</span></p>`)}
  ${sec(t('aCheck'), `<p>${t('aCheckX')}</p>`)}${sec(t('aTime'), `<p>${t('aTimeX')}</p>`)}${sec(t('aQuiz'), `<p>${t('aQuizX')}</p>`)}${sec(t('aLiving'), `<p>${t('aLivingX')}</p>`)}${sec(t('aWrong'), `<p>${t('aWrongX')}</p>`)}
  ${sec(t('aData'), `<p>${t('aDataX')}</p><p>${t('aDate', A.updated && new Date(A.updated + 'T12:00').toLocaleDateString(S.lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }))}</p>`)}`, ib('up', 'x', t('close'), 'style="margin-left:auto"'), { full: true });
  cover(G);
}
/* the coverage map: it opens whole, as wide as the panel; the button makes it larger, to be moved with a finger. A tap says what
   a mark is and opens it */
function cover(G, big = false) {
  const el = $('#cover'), box = el.parentElement, W = big ? Math.max(860, Math.min(1500, box.clientWidth * 2)) : box.clientWidth; el.style.width = W + 'px';
  drawCoverage(el, A.T, A.C.creatures, G, { names: true, lang: li() }).then(marks => {
    if (!big) { el.style.width = '100%'; el.style.height = 'auto'; } box.scrollLeft = big ? W * .52 - box.clientWidth / 2 : 0; strips(); el.onclick = e => {
      const r = el.getBoundingClientRect(), k = W / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k, m = marks.map(m => [Math.hypot(m.x - x, m.y - y) - m.r, m]).sort((a, b) => a[0] - b[0])[0]; if (!m || m[0] > 16) return; const o = m[1].of;
      $('#covered').innerHTML = m[1].key ? chip(m[1].key, `${mark(o.tier || 3)}<span>${nameOf(o)}</span>`) : `<b>${nameOf(o)}</b> ${L(o.why)}`; };
  }).catch(() => $('#covers')?.remove());
}

/* ---------- the address → a screen ---------- */
export function route() {
  const h = here(); let m; if (!h.startsWith('#time')) leaveTime(); if (!h.startsWith('#q')) drop(); if (A.mode === 'tradition') { kept.top = $('#body').scrollTop; kept.full = $('#sheet').classList.contains('full'); } if (A.mode === 'search') endSearch(); const isNew = fresh === h; fresh = null; leave(h);
  if (!h) return home(); if (h === '#about') return about(); if ((m = /^#time(?:=(-?\d+))?$/.exec(h))) return timeline(m[1] === undefined ? NaN : +m[1]);
  if (h === '#q') return quizMenu(); if (h.startsWith('#q=')) return quiz(h);
  if ((m = /^#d=(\w+)$/.exec(h)) && DOM[m[1]]) return theme(m[1]);
  if ((m = /^#c=([\w-]+)$/.exec(h)) && A.C.by.has(m[1])) return creature(A.C.by.get(m[1]));
  if ((m = /^#t=([\w-]+)(?:\/([\w-]+)(?:\.(\d+))?)?$/.exec(h)) && A.by.has(m[1])) { const T = A.by.get(m[1]), x = m[2]; if (!x) return tradition(T, { fresh: isNew }); if (x === 'sky') return skyOf(T); if (T.by.has(x)) return being(T, T.by.get(x)); if (T.sby.has(x)) return story(T, T.sby.get(x)); if (T.jby.has(x)) { const j = T.jby.get(x); return journey(T, j, Math.max(0, Math.min(j.stops.length, +m[3] || 0))); } }
  toast(t('notFound')); url('', false); home();
}
/* a finger on the globe */
export function onGlobe() { hold(); halt(); }
/* a tap on the globe */
export function onPick(p) { if (A.mode === 'search') { ACT['search-close'](); return; } if (A.mode === 'time') { if (p) pickTime(p.key); return; } if (A.mode === 'play') return tapped(p); if (A.mode === 'quiz') return; if (p?.key?.startsWith('stop:')) { const m = /^(#t=[\w-]+\/[\w-]+)/.exec(here()); return go(m[1] + '.' + (+p.key.slice(5) + 1), false); } if (p?.key) { if (p.key !== here()) go(p.key); } else if (A.mode === 'home' && !S.ui.hint && p) { S.ui.hint = 1; save(); toast(t('hint')); } }
/* a tap on the sky */
export function onStar(id) { const T = A.sky.t; if (id) go(`#t=${T.id}/${id}`); else if (A.mode === 'being' || A.mode === 'story') go(`#t=${T.id}/sky`); }
/* one level up: from a being to its sky or its tradition, from there to the globe */
const up = () => { const h = here(), u = history.state?.u; if (history.state?.i && u !== undefined) return history.back(); const k = h.indexOf('/'); go(k > 0 ? h.slice(0, k) : '', false); };

export const ACT = {
  home: () => { if (hub(history.state?.u || '')) history.back(); else go(''); }, up, find: openSearch, key: () => { const open = $('#key').hidden; S.ui.key = 1; save(); key(open); }, ...TRAVEL, ...TIMES, ...PLAY, about: () => go('#about'), legend: b => { const el = $('.legend'); if (el) el.remove(); else legend(); $('#sheet').classList.toggle('tall', !el); b.setAttribute('aria-expanded', !el); free(); },
  tab: b => tradition(A.by.get(kept.id), { tab: b.dataset.tab }), theme: b => go('#d=' + b.dataset.d), 'search-close': () => { endSearch(); route(); },
  'map-size': b => { const big = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', big); b.textContent = t(big ? 'aMapFit' : 'aMapBig'); cover(A.G.gaps, big); },
  tier: b => { const n = +b.dataset.n, s = new Set(shown()); if (s.has(n) && s.size === 1) [1, 2, 3].forEach(k => s.add(k)); else if (s.has(n)) s.delete(n); else s.add(n); A.show = s; A.stage?.setShow(s); tiers(); },
  lang: b => { S.lang = b.dataset.l; save(); shellText(); tiers(); const y = $('#body').scrollTop; about(); $('#body').scrollTop = y; },
  grow: () => { const s = $('#sheet'); s.classList.toggle('full'); if (!s.classList.contains('full')) { $('#body').scrollTop = 0; free(); } }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return; const h = b.dataset.go; if (A.mode === 'search') choose(h); else go(h); });
