/* Méridien — what every screen shares: the data, the stage, the sheet, the address bar. */
import { S } from './store.js';
import { t, L, esc } from './i18n.js';
import { entries, makeIndex } from './search.js';
import { level, steps, landing } from './nav.js';
import { openRect } from './view.js';

export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const A = { data: null, rows: [], row: new Map(), subs: new Map(), subIndex: [], index: [], stage: null, mode: 'home', flagRows: 15 };

export function useData(d) { A.data = d; A.rows = d.rows; A.row = new Map(d.rows.map(r => [r.id, r])); A.flagRows = Math.ceil((Math.max(...d.rows.map(r => r.fl ?? 0)) + 1) / 16); reindex(); }
export function reindex() { A.index = makeIndex(entries(A.rows, [...A.subs.values()])); }
/* the subdivisions of a country, from data/sub: whichever countries are listed in its index.json can be opened */
export async function loadSub(id) {
  if (A.subs.has(id)) return A.subs.get(id); const x = A.subIndex.find(s => s.id === id); if (!x) return null;
  const r = await fetch('data/sub/' + x.file); if (!r.ok) throw new Error('HTTP ' + r.status); const s = await r.json(); s.id = id; s.by = Object.fromEntries(s.levels.map(l => [l.id, new Map(s.units[l.id].map(u => [u.c, u]))])); s.mesh = {}; A.subs.set(id, s); reindex(); return s;
}
export async function subMesh(s, level) { return s.mesh[level] || (s.mesh[level] = A.stage.cut({ topo: s.topo, names: [level] }).then(m => m[0]).catch(e => { delete s.mesh[level]; throw e; })); }
export const canOpen = id => A.subIndex.some(s => s.id === id);

export const flag = (r, cls = '') => r.fl == null ? `<span class="fl no ${cls}"></span>` : `<span class="fl ${cls}" role="img" aria-hidden="true" style="background-position:${(r.fl % 16) / 15 * 100}% ${Math.floor(r.fl / 16) / (A.flagRows - 1) * 100}%"></span>`;
export const ICON = { x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>', find: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4 21 21"/></svg>', up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>', plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>', minus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>', swap: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4 4 7l3 3M4 7h13M17 20l3-3-3-3M20 17H7"/></svg>' };
export const ib = (act, icon, label, extra = '') => `<button class="btn sq" data-act="${act}" aria-label="${esc(label)}" ${extra}>${ICON[icon]}</button>`;

/* the sheet: one at a time; opening one tells the stage how much of the screen is left */
export function setMode(m) { A.mode = m; document.body.dataset.mode = m; }
export function sheet(html, acts = '', keep) {
  const el = $('#sheet'), was = el.hidden; $('#body').innerHTML = html; $('#acts').innerHTML = acts; if (!keep) { el.classList.remove('full'); $('#body').scrollTop = 0; }
  if (was || !keep) { el.hidden = true; void el.offsetWidth; el.hidden = false; } strips(el); free();
}
export function closeSheet() { $('#sheet').hidden = true; $('#body').innerHTML = ''; $('#acts').innerHTML = ''; free(); }
/* the rectangle nothing covers, in screen pixels */
const isWide = () => matchMedia('(min-width: 860px), (orientation: landscape) and (max-height: 520px)').matches;
export function freeRect() {
  const W = innerWidth, H = innerHeight, s = $('#sheet'), wide = isWide(), dock = $('#dock').offsetHeight || 0, play = A.mode === 'play', top = play ? ($('#prompt').offsetHeight || 0) + $('#prompt').offsetTop + 6 : 54 + ($('#top').offsetTop || 0);
  return openRect(W, H, top, { wide, side: s.hidden ? 0 : s.offsetLeft + s.offsetWidth, below: s.hidden || A.mode === 'search' ? dock + 14 : s.offsetHeight });
}
export function free() { if (!A.stage || !isWide() && (A.mode === 'search' || $('#sheet').classList.contains('full'))) return; A.stage.setFree(freeRect()); }

let tt; export function toast(s) { const el = $('#toast'); el.textContent = s; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 2600); }
export function shellText() { for (const e of $$('[data-i18n]')) e.textContent = t(e.dataset.i18n); for (const e of $$('[data-i18n-aria]')) e.setAttribute('aria-label', t(e.dataset.i18nAria)); for (const e of $$('[data-i18n-ph]')) e.placeholder = t(e.dataset.i18nPh); }
export const buzz = p => { try { navigator.vibrate?.(p); } catch (e) { } };
export const name = r => r.n[L()] || r.n.en || r.n.fr;
/* the address says what is on screen, so a link opens the same thing; nav.js decides what lies under it for the way back */
const here = () => location.hash === '#' ? '' : location.hash, at_ = () => history.state?.i || 0; let last = '', lastI = 0;
const write = (how, h) => { history[how + 'State']({ i: at_() + (how === 'push' ? 1 : 0) }, '', h || location.pathname + location.search); last = here(); lastI = at_(); };
export function url(h, push) { h = h ? '#' + h : ''; if (h === here()) return; if (push) for (const [how, to] of steps(here(), h)) write(how, to); else write('replace', h); }
/* a page opened from a link gets the levels above it, so that Back leads to the country, then the globe */
export function seedHistory() { const h = here(); if (!history.state && level(h)) { write('replace', ''); for (const [how, to] of steps('', h)) write(how, to); } else write('replace', h); }
/* one level up: the subdivision's country, or the globe. False when there is nothing of ours to go back to */
export function unwind() { if (!level(here()) || !at_()) return false; history.back(); return true; }
/* after the browser's own Back or Forward; true when the page should show the address */
export function landed() {
  if (!history.state) { history.replaceState({ i: lastI + 1 }, '', location.href); last = here(); lastI = at_(); return true; }      // an address typed by hand
  const i = at_(), back = i < lastI, [what, to] = back ? landing(last, here()) : ['show', here()]; if (what === 'back' && i) { lastI = i; history.back(); return false; }
  if (what === 'replace') write('replace', to); last = here(); lastI = i; return true;
}
/* rows of chips: faded where more is hidden, and the chosen one in view */
export function strips(root = document) {
  for (const s of $$('.strip', root)) { const on = $('[aria-current]', s), mark = () => { s.classList.toggle('more-l', s.scrollLeft > 4); s.classList.toggle('more-r', s.scrollLeft + s.clientWidth < s.scrollWidth - 4); }; if (on) s.scrollLeft = on.offsetLeft - (s.clientWidth - on.offsetWidth) / 2; mark(); s.onscroll = mark; }
}
export { S };
