/* Firmament — a journey: its cover, then its stops, one tap at a time or playing by itself. While it plays, the globe flies to a
   stop, the card stays long enough to be read, and the next one follows. A finger on the globe, another page or a hidden screen
   pauses it. */
import { A, $, sheet, setMode, url, icon, ib } from './app.js';
import { t, L, say, esc, PLACEDN } from './i18n.js';
import { readFor } from './math.js';
import { remember } from './store.js';
import { colourOf } from './sky.js';
import { head, sec, para, chip, cites, dotOf, nameOf, flagBox, earth, go } from './ui.js';

let J = null;                                                       // { T, j, n, on, timer }
const base = () => `#t=${J.T.id}/${J.j.id}`, plain = j => j.plain = j.plain || j.stops.map(s => ({ at: s.at, n: Array.isArray(s.n) ? s.n : [s.n, s.n], c: s.c }));

/* stop 0 is the cover */
export function journey(T, j, n) {
  if (J?.j !== j) { hold(); J = { T, j, n: 0, on: false }; } const there = A.mode === 'journey' && $('#scrub'); setMode('journey'); if (!n) return cover(); if (!there) shell(n); stop(n);
}
function cover() {
  const { T, j } = J; hold(); J.n = 0; earth(); remember(base());
  sheet(`${head(nameOf(j), `<span class="tag">${L(T.n)} · ${t('journey')}</span>`, t('stops', j.stops.length))}<p class="lede">${L(j.x)}</p>${j.note ? para(j.note) : ''}${flagBox(j)}${j.w?.length ? sec(t('cast'), `<div class="chips">${j.w.map(i => T.by.get(i)).map(b => chip(`#t=${T.id}/${b.id}`, `${dotOf(b.k, colourOf(b))}<span>${nameOf(b)}</span>`)).join('')}</div>`) : ''}${sec(t('sources'), cites(T.sources, j.s))}`,
    `<button class="btn main" data-act="play">${icon('play')}${t('play')}</button><button class="btn" data-act="stop" data-to="1">${t('byHand')}</button>${ib('up', 'x', t('close'))}`);
  A.stage?.journey(plain(j), -1);
}

/* the bar and the buttons stay while the card above them changes. Each stop on the bar wears the mark of its honesty tag */
function shell(n) {
  const S = J.j.stops, N = S.length; earth();
  sheet('', `<div class="scrub" id="scrub"><div class="rail" aria-hidden="true"><b></b><u></u>${S.map((s, k) => `<i class="${s.c}" style="left:${(k / (N - 1) * 100).toFixed(2)}%"></i>`).join('')}</div><input type="range" min="1" max="${N}" step="1" value="${n}" aria-label="${esc(t('scrub'))}"></div>
    <button class="btn sq" data-act="stop" data-by="-1" aria-label="${esc(t('prev'))}">${icon('back')}</button><button class="btn sq main" data-act="play"></button><button class="btn on" data-act="stop" data-by="1"></button>${ib('up', 'x', t('close'))}`, { step: true });
  $('#body').setAttribute('aria-live', 'polite'); const r = $('#scrub input');
  r.addEventListener('input', () => { hold(); stop(+r.value); }); r.addEventListener('change', () => url(`${base()}.${J.n}`, false));
}
function stop(n) {
  const { T, j } = J, S = j.stops, N = S.length, s = S[n - 1], body = $('#body'); J.n = n; clearTimeout(J.timer);
  body.innerHTML = `${head(nameOf(s), `<span class="tag">${nameOf(j)} · ${t('stopOf', n, N)}</span>`, `<span class="place ${s.c}"><i></i>${L(PLACEDN[s.c])}</span>`)}<p class="lede">${L(s.x)}</p>${s.s ? sec(t('sources'), cites(T.sources, s.s)) : ''}`;
  body.scrollTop = 0; $('#sheet').classList.remove('full'); const r = $('#scrub input'), next = $('#acts [data-by="1"]'), k = (n - 1) / (N - 1);
  if (+r.value !== n) r.value = n; r.setAttribute('aria-valuetext', `${t('stopOf', n, N)}: ${say(s.n)}`); $('#scrub b').style.transform = `scaleX(${k})`; document.querySelectorAll('#scrub i').forEach((e, i) => e.classList.toggle('past', i < n)); run(0);
  next.innerHTML = n < N ? `<span>${t('next')}<small>${L(S[n].n)}</small></span>` : `<span>${t('again')}</span>`; button(); A.stage?.journey(plain(j), n - 1); if (J.on) arm(readFor(say(s.x)));
}
const button = () => { const b = $('#acts [data-act=play].sq'); if (!b) return; b.innerHTML = icon(J.on ? 'pause' : 'play'); b.setAttribute('aria-label', t(J.on ? 'pause' : 'play')); };
/* the stretch to the next stop fills while this one is read */
function run(ms) { const u = $('#scrub u'); if (!u) return; const N = J.j.stops.length; u.style.transition = 'none'; u.style.left = `${(J.n - 1) / (N - 1) * 100}%`; u.style.width = `${J.n < N ? 100 / (N - 1) : 0}%`; u.style.transform = 'scaleX(0)'; if (ms) { void u.offsetWidth; u.style.transition = `transform ${ms}ms linear`; u.style.transform = 'none'; } }

/* wait for the globe to arrive, then for the reader */
function arm(ms) { clearTimeout(J.timer); const me = J, wait = () => { if (J !== me || !J.on) return; if (A.stage?.cam.flight) { J.timer = setTimeout(wait, 120); return; } run(ms); J.timer = setTimeout(on, ms); }; wait(); }
function on() { if (!J?.on) return; const n = J.n + 1; if (n > J.j.stops.length) return hold(); url(`${base()}.${n}`, false); stop(n); }
export function play() {
  if (!J || A.mode !== 'journey') return; if (J.on) return hold(); J.on = true; awake(true); const n = J.n; if (!n || n === J.j.stops.length) { go(`${base()}.1`, !n); return; } $('#sheet').classList.remove('full'); button(); arm(700);
}
export function hold() { if (!J?.on) return; J.on = false; clearTimeout(J.timer); awake(false); if ($('#scrub')) { run(0); button(); } }
/* another page: the journey stops playing */
export const leave = h => { if (J && !(h + '.').startsWith(base() + '.')) hold(); };
/* a journey takes a minute or two: the screen must not go dark in the middle, where the phone allows it */
let lock = null; async function awake(yes) { try { if (yes) { const l = await navigator.wakeLock?.request('screen'); if (J?.on) lock = l; else l?.release(); } else { lock?.release(); lock = null; } } catch (e) { /* not allowed: the journey plays all the same */ } }
document.addEventListener('visibilitychange', () => { if (document.hidden) hold(); });

export const TRAVEL = { play, stop: b => { if (!J) return; const N = J.j.stops.length, n = b.dataset.to ? +b.dataset.to : J.n + +b.dataset.by; hold(); go(n > N || n < 1 ? base() : `${base()}.${n}`, !J.n); } };
