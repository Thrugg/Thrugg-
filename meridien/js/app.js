/* Méridien — what every screen shares: the data, the stage, the sheet, the address bar. */
import { S } from './store.js';
import { t, L, esc } from './i18n.js';
import { entries, makeIndex } from './search.js';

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
  if (was || !keep) { el.hidden = true; void el.offsetWidth; el.hidden = false; } free();
}
export function closeSheet() { $('#sheet').hidden = true; $('#body').innerHTML = ''; $('#acts').innerHTML = ''; free(); }
/* the rectangle nothing covers, in screen pixels */
export function freeRect() {
  const W = innerWidth, H = innerHeight, s = $('#sheet'), wide = matchMedia('(min-width: 860px), (orientation: landscape) and (max-height: 520px)').matches, dock = $('#dock').offsetHeight || 0, play = A.mode === 'play', top = play ? ($('#prompt').offsetHeight || 0) + $('#prompt').offsetTop + 6 : 54 + ($('#top').offsetTop || 0);
  if (wide) { const x = s.hidden && A.mode !== 'home' ? 0 : s.offsetLeft + s.offsetWidth || 394; return { x: x + 10, y: top, w: W - x - 24, h: H - top - 20 }; }
  const h = s.hidden || A.mode === 'search' ? dock + 14 : s.offsetHeight; return { x: 0, y: top, w: W, h: Math.max(120, H - top - h - 8) };
}
export function free() { if (!A.stage || A.mode === 'search' || $('#sheet').classList.contains('full') && innerWidth < 860) return; A.stage.setFree(freeRect()); }

let tt; export function toast(s) { const el = $('#toast'); el.textContent = s; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 2600); }
export function shellText() { for (const e of $$('[data-i18n]')) e.textContent = t(e.dataset.i18n); for (const e of $$('[data-i18n-aria]')) e.setAttribute('aria-label', t(e.dataset.i18nAria)); for (const e of $$('[data-i18n-ph]')) e.placeholder = t(e.dataset.i18nPh); }
export const buzz = p => { try { navigator.vibrate?.(p); } catch (e) { } };
export const name = r => r.n[L()] || r.n.en || r.n.fr;
/* the address says what is on screen, so a link opens the same thing */
export function url(h, push) { const u = h ? '#' + h : location.pathname + location.search; if (('#' + (h || '')) === (location.hash || '#')) return; history[push ? 'pushState' : 'replaceState'](null, '', u); }
export { S };
