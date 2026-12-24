/* Firmament — the timeline: a bar from 3000 BCE to today. The stars brighten while a tradition is known to be alive, and the key
   texts come up around their dates. Every date is a range with its source; a dark star only means that nothing dated is known. */
import { A, $, sheet, setMode, url, icon, ib } from './app.js';
import { t, li, L, D, say, esc, VOICEN } from './i18n.js';
import { START, NOW, TICKS, placeOf, yearAt, yearText, spanText, lightOf, isNear, allTexts, dateSources, whereAt } from './when.js';
import { pair } from './model.js';
import { chip, mark, nameOf, earth, src, go } from './ui.js';

const STEPS = 1000;                                                 // the bar moves in thousandths of its length
let W = null;                                                       // { y, list, open, playing, spots }
const year = y => yearText(y, li()), span = p => spanText(p, li()), key = T => '#t=' + T.id;

export function timeline(y) {
  const there = A.mode === 'time' && $('#when'); y = Math.max(START, Math.min(NOW, Number.isFinite(y) && y !== 0 ? y : W?.y ?? START)); if (there) { set(y); return; }
  halt(); setMode('time'); earth(); W = { y: null, list: allTexts(A.T), open: W?.open || null };
  sheet(`<p id="alive" class="under"></p><div class="strip texts" id="texts">${W.list.map((e, i) => `<button data-act="t-text" data-i="${i}"><b>${L(e.x.n)}</b><small>${span(e.x.y)}</small></button>`).join('')}</div><div id="when"></div>`,
    `<div class="scrub ages" id="scrub"><div class="rail" aria-hidden="true"><b></b>${TICKS.map(([v, x], i) => `<i style="left:${x * 100}%"><span>${i === TICKS.length - 1 ? t('now') : i ? Math.abs(v) : year(v)}</span></i>`).join('')}</div><input type="range" min="0" max="${STEPS}" step="1" aria-label="${esc(t('ages'))}"></div><button class="btn sq main" data-act="t-play"></button><output id="year"></output>${ib('home', 'x', t('close'))}`, { step: true });
  const r = $('#scrub input'); r.addEventListener('input', () => { halt(); set(yearAt(r.value / STEPS), true); }); r.addEventListener('change', () => settle(0));
  A.stage?.home({ at: whereAt(W.list, placeOf(y)) }); button(); set(y); detail();
}
/* everything that follows the finger: the year, the light of the stars, which texts are near. The land is lit again only once
   the finger rests (settle), because that is the slow part */
function set(y, finger) {
  if (!W || y === W.y) return; W.y = y; const r = $('#scrub input'), x = placeOf(y); if (!finger) r.value = Math.round(x * STEPS); r.setAttribute('aria-valuetext', year(y)); $('#scrub b').style.transform = `scaleX(${x})`; $('#year').textContent = year(y);
  const light = new Map(), sub = new Map(); let n = 0; for (const T of A.T) { const [f] = lightOf(T.time, y); light.set(key(T), f); if (f) n++; } $('#alive').textContent = t('alive', n, A.T.length);
  const B = $('#texts').children; if (!W.at) W.at = [...B].map(b => b.offsetLeft + b.offsetWidth / 2); let best = 0, d = 9; W.list.forEach((e, i) => { const on = isNear(e.x, y); if (on !== !!e.on) { e.on = on; B[i].classList.toggle('on', on); } if (on) { const k = key(e.T), o = sub.get(k), wide = p => placeOf(p[1]) - placeOf(p[0]); if (!o || wide(e.x.y) < wide(o.y)) sub.set(k, e.x); } const k = Math.abs(e.mid - x); if (k < d) { d = k; best = i; } });
  if (W.open?.x && isNear(W.open.x, y)) sub.set(W.open.key, W.open.x);
  if (!W.hold) $('#texts').scrollLeft = W.at[best] - $('#texts').clientWidth / 2; A.stage?.era(light, new Map([...sub].map(([k, x]) => [k, pair(x.n)])), W.open?.key); settle();
}
function settle(ms = 260) { clearTimeout(W.rest); W.rest = setTimeout(() => { if (A.mode !== 'time' || !W) return; if (!W.playing) A.stage?.glow(); url(`#time=${W.y}`, false); }, ms); }

/* the card under the texts: what was tapped, with its dates and where they come from */
const from = d => dateSources(d).map(s => `<li><a href="${esc(s.u)}" target="_blank" rel="noopener">${s.w ? `<cite>${esc(s.t)}</cite>, Wikipedia` : L(s.t)}</a> <em>${t('dateFrom')}</em></li>`).join('');
function detail() {
  const el = $('#when'), o = W.open; if (!el) return; if (!o) { el.innerHTML = `<p>${t('dark')}</p>`; return; }
  const T = o.T, m = T.time, x = o.x, open = chip(key(T), `${mark(T.tier)}<span>${nameOf(T)}</span>`);
  if (x) { const s = T.sources[x.s]; el.innerHTML = `<div class="hd"><h2>${L(x.n)}</h2><p class="under">${span(x.y)}</p></div>${x.x ? `<p>${L(x.x)}</p>` : ''}<div class="chips">${open}</div><ul class="src"><li>${src(s)} <em>${L(VOICEN[s.k])}</em></li>${from(x.d)}</ul>`; }
  else el.innerHTML = `<div class="hd"><h2>${nameOf(T)}</h2><p class="under">${m.to ? t('fromTo', span(m.from), span(m.to)) : t('fromOn', span(m.from))}${m.again ? `<br>${t('againOn', span(m.again))}` : ''}</p></div><p>${L(m.x)}</p><div class="chips">${open}${(T.texts || []).map(q => `<button class="chip" data-act="t-text" data-i="${W.list.findIndex(e => e.x === q)}">${L(q.n)}</button>`).join('')}</div><ul class="src">${from(m.d)}</ul>`;
}
/* a star was tapped. The panel stays low (it opens fully past 26 pixels), so that the star can be seen beside its dates */
export function pickTime(k) { const T = k && A.T.find(T => key(T) === k); W.open = T ? { T, key: k } : null; detail(); again(); $('#body').scrollTop = T ? 24 : 0; }
const again = () => { const y = W.y; W.y = null; set(y); };

const button = () => { const b = $('#acts [data-act=t-play]'); b.innerHTML = icon(W.playing ? 'pause' : 'play'); b.setAttribute('aria-label', t(W.playing ? 'pause' : 'play')); };
/* the five thousand years in about fifty seconds */
function play() { if (W.playing) return halt(); if (W.y >= NOW) set(START); let x = placeOf(W.y); W.playing = setInterval(() => { if (document.hidden) return halt(); x = Math.min(1, x + .0022); const y = yearAt(x); if (y > W.y) set(y); const to = whereAt(W.list, x); if (to) A.stage?.follow(to); if (x >= 1) halt(); }, 110); button(); }
export function halt() { if (!W?.playing) return; clearInterval(W.playing); W.playing = 0; A.stage?.follow(null); if (A.mode === 'time' && $('#when')) { button(); settle(0); } }
/* another page: the globe goes back to its own light */
export function leaveTime() { if (!W) return; halt(); clearTimeout(W.rest); W.at = null; W.y = W.y ?? null; if (A.stage?.lit) { A.stage.era(null); } }

export const TIMES = {
  time: () => go(`#time=${W?.y ?? START}`), 't-play': play,
  't-text': b => { halt(); const e = W.list[+b.dataset.i]; W.open = { T: e.T, x: e.x, key: key(e.T) }; const [a, z] = e.x.y; W.hold = b.closest('#texts'); if (!isNear(e.x, W.y)) set(a === z ? a : yearAt(e.mid)); else again(); W.hold = null; detail(); A.stage?.face([e.T.at[1], e.T.at[0]]); $('#body').scrollTop = 24; }
};
