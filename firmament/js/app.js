/* Firmament — what every screen shares: the data, the globe and the sky, the sheet, the address bar. */
import { S } from './store.js';
import { t, li, esc, DOM } from './i18n.js';
import { entries, makeIndex } from './search.js';
import { level, steps, landing } from './nav.js';
import { openRect } from './view.js';

export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
/* T: the traditions, in the order of data/index.json; C: the creatures file; G: the known gaps */
export const A = { T: [], by: new Map(), C: { creatures: [], sources: {}, by: new Map() }, G: { gaps: [] }, index: [], stage: null, sky: null, show: new Set([1, 2, 3]), mode: 'home', updated: '' };

const two = v => Array.isArray(v) ? v : [v, v];
/* the stars of the globe follow the data: one per tradition, one per place where a creature is told */
export function refresh() {
  A.by = new Map(A.T.map(x => [x.id, x])); A.index = makeIndex(entries(A.T, A.C.creatures, DOM));
  A.stage?.setPlaces([...A.T.map(x => ({ key: '#t=' + x.id, tier: x.tier, at: x.at, n: two(x.n), spots: x.spots })), ...A.C.creatures.flatMap(c => c.pins.map(p => ({ key: '#c=' + c.id, tier: 3, at: [p[0], p[1]], n: two(c.n) })))]);
}

/* the sheet: one at a time; opening one tells the globe or the sky how much of the screen is left */
export function setMode(m, sky = false) { A.mode = m; document.body.dataset.mode = m; document.body.classList.toggle('night', sky); $('meta[name=theme-color]').content = sky ? '#140d0b' : '#8e2a1a'; }
export function sheet(html, acts = '', o = {}) {
  const el = $('#sheet'), body = $('#body'), was = el.hidden; body.innerHTML = html; $('#acts').innerHTML = acts;
  el.classList.toggle('step', !!o.step); body.removeAttribute('aria-live'); if (!o.keep) { el.classList.toggle('full', !!o.full); body.scrollTop = o.top || 0; } if (was || !o.keep) { el.hidden = true; void el.offsetWidth; el.hidden = false; } strips(el); free();
}
export function closeSheet() { $('#sheet').hidden = true; $('#body').innerHTML = ''; $('#acts').innerHTML = ''; free(); }
export const isWide = () => matchMedia('(min-width: 860px), (orientation: landscape) and (max-height: 520px)').matches;
/* the rectangle nothing covers, in screen pixels */
export function freeRect() {
  const s = $('#sheet'), wide = isWide(), top = 54 + ($('#top').offsetTop || 0);
  return openRect(innerWidth, innerHeight, top, { wide, side: s.hidden ? 0 : s.offsetLeft + s.offsetWidth, below: s.hidden || A.mode === 'search' ? ($('#dock').offsetHeight || 0) + 14 : s.offsetHeight });
}
export function free() { if (!isWide() && (A.mode === 'search' || $('#sheet').classList.contains('full'))) return; const r = freeRect(); document.documentElement.style.setProperty('--dock', `${$('#dock').offsetHeight || 0}px`); A.stage?.setFree(r); A.sky?.setFree(r); }

let tt; export function toast(s) { const el = $('#toast'); el.textContent = s; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 2800); }
export function notice(msg, action, fn) { const el = $('#notice'); el.innerHTML = ''; const s = document.createElement('span'); s.textContent = msg; el.append(s); if (action) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = action; b.onclick = fn; el.append(b); } el.hidden = false; if (!action) setTimeout(() => { el.hidden = true; }, 7000); }
export function shellText() { document.documentElement.lang = S.lang; for (const e of $$('[data-i18n]')) e.textContent = t(e.dataset.i18n); for (const e of $$('[data-i18n-aria]')) e.setAttribute('aria-label', t(e.dataset.i18nAria)); for (const e of $$('[data-i18n-ph]')) e.placeholder = t(e.dataset.i18nPh); if (A.stage) { A.stage.lang = li(); A.stage.namedAt = 0; A.stage.dirty = true; } if (A.sky) { A.sky.lang = li(); A.sky.dirty = true; } }

/* the address says what is on screen, so a link opens the same thing; nav.js decides what lies under it for the way back */
export const here = () => location.hash === '#' ? '' : location.hash; const at_ = () => history.state?.i || 0; let last = '', lastI = 0;
const write = (how, h) => { const u = how === 'push' ? last : history.state?.u ?? ''; history[how + 'State']({ i: at_() + (how === 'push' ? 1 : 0), u }, '', h || location.pathname + location.search); last = here(); lastI = at_(); };
/* returns false when the page is already on its way there through the browser's own Back */
export function url(h, push = true) { if (h === here()) return true; if (push && at_() && history.state?.u === h && level(h) < (level(here()) ?? 1)) { history.back(); return false; } if (push) for (const [how, to] of steps(here(), h)) write(how, to); else write('replace', h); return true; }
/* a page opened from a link gets the levels above it, so that Back leads to the tradition, then the globe */
export function seedHistory() { const h = here(); last = h; if (!history.state && h) { write('replace', ''); for (const [how, to] of steps('', h)) write(how, to); } else write('replace', h); }
/* after the browser's own Back or Forward; true when the page should show the address */
export function landed() {
  if (!history.state) { history.replaceState({ i: lastI + 1, u: last }, '', location.href); last = here(); lastI = at_(); return true; }      // an address typed by hand
  const i = at_(), back = i < lastI, [what, to] = back ? landing(last, here()) : ['show', here()]; if (what === 'back' && i) { lastI = i; history.back(); return false; }
  if (what === 'replace') { last = here(); write('replace', to); } last = here(); lastI = i; return true;
}
/* rows of chips: faded where more is hidden, and the chosen one in view */
export function strips(root = document) { for (const s of $$('.strip, .pan', root)) { const on = $('[aria-current]', s), mark = () => { s.classList.toggle('more-l', s.scrollLeft > 4); s.classList.toggle('more-r', s.scrollLeft + s.clientWidth < s.scrollWidth - 4); }; if (on) s.scrollLeft = on.offsetLeft - (s.clientWidth - on.offsetWidth) / 2; mark(); s.onscroll = mark; } }
export const ICON = { x: '<path d="M6 6l12 12M18 6 6 18"/>', back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', find: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4 21 21"/>', play: '<path d="M8 5.2v13.6L19 12z" fill="currentColor"/>', pause: '<path d="M8.5 5.5v13M15.5 5.5v13" stroke-width="3.4" stroke-linecap="butt"/>', check: '<path d="M5 12.5l4.6 4.6L19 7.5"/>', again: '<path d="M5 12a7 7 0 1 0 2.3-5.2"/><path d="M7.6 3v4.2h4.2"/>' };
export const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
export const ib = (act, k, label, extra = '') => `<button class="btn sq" data-act="${act}" aria-label="${esc(label)}" ${extra}>${icon(k)}</button>`;
export { S };
