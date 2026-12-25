/* Firmament — playing: the quiz menu, a game from its first question to its result, and sharing it. What is asked and what it is
   worth is decided in quiz.js. Every answer shows the entry it comes from, with its sources. */
import { A, $, sheet, setMode, here, ib, icon, toast } from './app.js';
import { t, li, L, say, esc, num, DOM, KINDN, VOICEN } from './i18n.js';
import { S, record, save } from './store.js';
import { chip, cites, dotOf, earth, flagBox, go, nameOf, sec, src } from './ui.js';
import { colourOf, REALM } from './sky.js';
import { DOMAINS, keyOf } from './model.js';
import { MODES, ROUNDS, day, deal, isDay, liveStreak, newSeed, nextStreak, offBy, pack, parseLink, revive, scoreOne, scorePlace, squares, stock, streakBonus } from './quiz.js';

let G = null, P = null, free = false, ready = '';                   // the game, the questions there are, the tab, the address of a game just asked for
const pools = () => P && P.of === A.T ? P : P = Object.assign(stock(A.T, A.C), { of: A.T });
const spot = x => x.T ? '#t=' + x.T.id : '#c=' + x.c.id, page = x => x.T ? `#t=${x.T.id}/${x.b.id}` : '#c=' + x.c.id, glyph = x => x.T ? dotOf(x.b.k, colourOf(x.b)) : dotOf('spirit', REALM[DOMAINS[x.b.d[0]]]);
const modes = () => MODES.filter(m => m !== 'place' || A.stage), points = n => t('pts', num(n), n), clue = (m, x) => m === 'symbol' ? say(x.b.sym).replace(/^./, c => c.toUpperCase()) : say(x.b.r);

/* ---------- the menu ---------- */
export function quizMenu() {
  drop(); G = null; setMode('quiz'); earth(); A.stage?.home({ stay: true }); const today = day(), done = S.daily[today] || {}, n = liveStreak(S.streak, today), row = m => { const r = S.run[m], d = !free && done[m] !== undefined, mid = !free && !d && r?.seed === today && !r.over; return `<button data-act="q-start" data-m="${m}"><span><b>${t(m + 'Q')}</b><small>${d ? t('doneQ') : mid ? t('midQ', Math.min(ROUNDS, r.i + (r.said ? 2 : 1)), ROUNDS) : t(m + 'X')}</small></span><i class="${d ? 'done' : ''}">${d ? icon('check') + num(done[m]) : mid ? t('goOn') : free && S.best[m] !== undefined ? t('best', num(S.best[m])) : t('begin')}</i></button>`; };
  sheet(`<div class="hd"><h1>${t('quiz')}</h1></div><p class="streak${n ? ' on' : ''}"><b>${n ? t('inRow', n) : t('streak0')}</b> <span>${t(!n ? 'streakGo' : S.streak.last === today ? 'streakOk' : 'streakKeep')}</span></p><div class="seg" role="group"><button data-act="q-tab" aria-pressed="${!free}">${t('daily')}</button><button data-act="q-tab" data-f="1" aria-pressed="${free}">${t('freeQ')}</button></div>
    <div class="modes">${modes().map(row).join('')}</div><p class="under">${t(free ? 'freeX' : 'dailyX')}. ${t('quizX')}</p>`, ib('home', 'x', t('close'), 'style="margin-left:auto"'));
}
/* the address of a game. A game under way goes on where it stood; a link from a friend waits for a tap, because time counts */
export function quiz(h) {
  const q = parseLink(h); if (!q || !modes().includes(q.mode)) { go('#q', false); return; }
  if (G?.mode === q.mode && G.seed === q.seed) { if (!G.over && !G.said) G.at = -1e9; return show(); }
  const go1 = ready === h; ready = ''; if (resume(q)) return show(); if (go1) return start(q); G = null; setMode('quiz'); earth(); A.stage?.home({ stay: true }); const old = isDay(q.seed) && q.seed !== day() ? new Date(q.seed + 'T12:00').toLocaleDateString(li() ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long' }) : '';
  sheet(`<div class="hd"><span class="tag">${old ? t('dailyOf', old) : isDay(q.seed) ? t('daily') : t('shared')}</span><h1>${t(q.mode + 'Q')}</h1><p class="under">${t(q.mode + 'X')}</p></div><p class="lede">${t('sharedX', ROUNDS)}</p>`, `<button class="btn main" data-act="q-start" data-m="${q.mode}" data-seed="${q.seed}">${t('begin')}</button>${ib('q-quit', 'x', t('close'))}`);
}
/* today's challenge is played once: what was finished shows its result, what was left goes on at the same question */
function resume({ mode, seed }) {
  if (seed !== day()) return false; const score = S.daily[seed]?.[mode], qs = A.whole && S.run[mode]?.seed === seed ? deal(mode, seed, pools()) : [], old = revive(S.run[mode], seed, qs);
  if (old && (old.over || score === undefined)) { G = { mode, seed, daily: seed, qs, at: -1e9, ...old }; return true; }
  if (score === undefined) return false; G = { mode, seed, daily: seed, qs: [], i: 0, pts: score, row: 0, log: [], said: null, over: true }; return true;
}
const keep = () => { if (G.daily) { S.run[G.mode] = pack(G); save(); } };
/* the same seed asks the same questions only where the whole atlas is there to ask from */
function start({ mode, seed }) { if (!A.whole) { toast(t(A.booted ? 'notWhole' : 'notYet')); go('#q', false); return; } G = { mode, seed, daily: seed === day() ? seed : null, qs: deal(mode, seed, pools()), i: 0, pts: 0, row: 0, log: [], said: null, at: performance.now() }; keep(); show(); }
/* leaving the screen of a game: the globe gets its stars back */
export function drop() { A.stage?.blind(false); }

/* ---------- one question ---------- */
function show() { if (G.over) result(); else if (G.said) told(); else ask(); }
const line = () => `<p class="tally"><span>${t('nOf', G.i + 1, G.qs.length)}</span><span>${points(G.pts)}</span>${G.row > 1 ? `<span>${t('rowOf', G.row)}</span>` : ''}</p>`;
function ask() {
  const { mode, i } = G, { x, options } = G.qs[i], st = A.stage, skip = `<button class="btn" data-act="q-say" style="flex:1">${t('dunno')}</button>`; setMode('play'); earth();
  if (mode === 'place') {
    sheet(`${line()}<div class="ask"><h3>${t('placeQ')}</h3><h1>${nameOf(x.b)}</h1><p class="under">${[x.T ? L(KINDN[x.b.k]) : t('tier3s'), ...x.b.d.slice(0, 3).map(d => L(DOM[d]))].join(' · ')}</p></div>`, ib('q-quit', 'x', t('quit')) + skip);
    st.blind(true); st.home();
  } else {
    const same = mode === 'figure'; st?.blind(false);
    sheet(`${line()}<div class="ask"><h3>${t(mode + 'Q')}</h3><h2>${esc(clue(mode, x))}</h2>${same ? `<p class="under">${L(x.T.n)} · ${x.b.d.map(d => L(DOM[d])).join(' · ')}</p>` : ''}</div><div class="opts">${options.map(o => `<button data-act="q-say" data-k="${o.key}"><b>${nameOf(o.b)}</b>${same ? '' : `<small>${L(o.T.n)}</small>`}</button>`).join('')}</div>`, ib('q-quit', 'x', t('quit')) + skip, { step: true });
    if (same) st?.select('#t=' + x.T.id); else st?.home({ stay: true });
  }
  $('#body').setAttribute('aria-live', 'polite');
}
/* an answer: { key } a name, { at: [lon, lat] } a tap on the globe, nothing for "I don’t know" */
function answer(a) {
  if (!G || G.over || G.said) return; const { x } = G.qs[G.i], ms = performance.now() - G.at, place = G.mode === 'place', off = place && a.at ? offBy(x, ...a.at) : null, km = off ? Math.round(off.km) : null, ok = place ? km === 0 : a.key === x.key, p = place ? off ? scorePlace(off.km, ms) : 0 : scoreOne(ok, ms);
  G.row = ok || p >= 550 ? G.row + 1 : 0; const plus = ok ? streakBonus(G.row) : 0; G.pts += p + plus; G.said = { ok, p, plus, km, key: a.key, tap: a.at, near: off?.at }; G.log.push({ x, ok, km, p: p + plus }); try { navigator.vibrate?.(ok ? 25 : [20, 60, 20]); } catch (e) { /* no motor */ } keep(); told();
}
/* the source in one line, high enough on the card to be seen without scrolling; the full list stands under the text */
const cite = (S_, ref) => `${src(S_[keyOf(ref)], [ref.slice(keyOf(ref).length + 1)].filter(Boolean))} <em>(${say(VOICEN[S_[keyOf(ref)].k]).replace(/^./, c => c.toLowerCase())})</em>`;
/* the answer and where it comes from: the entry itself, whose voice it is, the exact place in the book */
function told() {
  const { x } = G.qs[G.i], { ok, p, plus, km, key, tap, near } = G.said, o = key && !ok && G.qs[G.i].options.find(o => o.key === key), st = A.stage, own = x.T ? x.T.sources : A.C.sources, more = new Set(x.b.s.map(keyOf)).size, last = G.i + 1 >= G.qs.length; setMode('play'); earth();
  sheet(`<p class="verdict ${ok ? 'ok' : ''}"><b>${ok ? t(km === null ? 'right' : 'onIt') : o ? t('notX', nameOf(o.b)) : km ? t('offKm', num(km)) : t('answer')}</b><i>+${num(p)}${plus ? `<small> +${plus} ${t('rowOf', G.row)}</small>` : ''}</i></p>
    <div class="hd"><h1>${nameOf(x.b)}</h1><p class="under">${x.T ? `${L(x.T.n)} · ${L(x.b.r)}` : `${L(x.c.of)} · ${L(x.b.r)}`}</p></div><p class="from">${t('source')} ${cite(own, x.b.s[0])}${more > 1 ? ` <span>${t('andMore', more - 1)}</span>` : ''}</p>${G.mode === 'symbol' ? `<p class="sign">${esc(clue('symbol', x))}</p>` : ''}${G.mode === 'place' ? `<p class="sign">${x.T ? L(x.T.region) : x.c.pins.map(q => L(q[2])).join(' · ')}</p>` : ''}<p class="lede">${L(x.b.x)}</p>${flagBox(x.b)}${sec(t('sources'), cites(own, x.b.s))}<div class="chips">${chip(page(x), `${glyph(x)}<span>${t('entry')}</span>`)}</div>`,
    ib('q-quit', 'x', t('quit')) + `<button class="btn main" data-act="q-next">${t(last ? 'seeRes' : 'nextQ')}</button>`, { step: true });
  if (!st) return; if (G.mode !== 'place') { st.blind(false); st.select(spot(x)); return; }
  if (ok || !tap) st.select(spot(x)); else { st.journey(G.said.way = G.said.way || [{ at: [tap[1], tap[0]], n: [t('yours'), t('yours')], c: 'open' }, { at: near, n: [say(x.b.n), say(x.b.n)], c: 'sure' }], 1); }
}
function next() { if (!G?.said) return; G.said = null; G.i++; if (G.i >= G.qs.length) { G.over = true; const v = G.pts, first = G.daily && S.daily[G.daily]?.[G.mode] === undefined; G.best = record(G.mode, v, G.daily); if (first) { S.streak = nextStreak(S.streak, G.daily); save(); } } else G.at = performance.now(); keep(); show(); }

/* ---------- the result ---------- */
function result() {
  const { mode, log, pts } = G, days = G.daily ? liveStreak(S.streak, G.daily) : 0, st = A.stage; setMode('quiz'); earth();
  sheet(`<div class="hd"><span class="tag">${t(mode + 'Q')}${G.daily ? ` · ${t('daily')}` : ''}</span><h1 class="score">${points(pts)}</h1><p class="under">${[log.length && t('nRight', log.filter(l => l.ok).length, log.length), G.best && t('record'), days && t('inRow', days)].filter(Boolean).join(' · ')}</p>${G.daily ? `<p class="under">${t('doneX')}</p>` : ''}</div>${log.length ? `<p class="squares" aria-hidden="true">${squares(log)}</p>` : ''}
    <ul class="rows">${log.map(({ x, ok, km, p }) => `<li><button class="row" data-go="${page(x)}">${glyph(x)}<span><b>${nameOf(x.b)}</b><small>${mode === 'place' ? [L(x.T ? x.T.n : x.c.of), km ? t('offKm', num(km)) : ''].filter(Boolean).join(' · ') : esc(clue(mode, x))}</small></span><i class="${ok ? 'ok' : ''}">${num(p)}</i></button></li>`).join('')}</ul>`,
    `${ib('q-quit', 'x', t('close'))}<button class="btn" data-act="q-start" data-m="${mode}" data-new="1">${t(G.daily ? 'freeQ' : 'againQ')}</button><button class="btn main" data-act="q-share">${t('share')}</button>`);
  st?.blind(false); st?.mark(log.map(l => spot(l.x)));
}
export const shareText = g => `Firmament · ${t(g.mode + 'Q')}${g.daily ? ` · ${new Date(g.daily + 'T12:00').toLocaleDateString(li() ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long' })}` : ''}\n${points(g.pts)}${g.log.length ? '\n' + squares(g.log) : ''}`;
async function share() {
  const text = shareText(G), link = `${location.origin}${location.pathname}#q=${G.mode}.${G.seed}`; try { if (navigator.share) { await navigator.share({ text, url: link }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(`${text}\n${link}`); toast(t('copied')); } catch (e) { window.prompt(t('share'), link); }
}

/* a finger on the globe */
export function tapped(p) { if (G?.mode === 'place' && !G.said && !G.over && p?.at) answer({ at: p.at }); }
export const PLAY = {
  quiz: () => go('#q'), 'q-tab': b => { free = !!b.dataset.f; quizMenu(); }, 'q-quit': () => go('#q', here() !== '#q'),
  'q-start': b => { const seed = b.dataset.seed || (free || b.dataset.new ? newSeed() : day()), h = `#q=${b.dataset.m}.${seed}`; G = null; ready = h; if (h === here()) quiz(h); else go(h, here() === '#q'); },
  'q-say': b => { if (G) answer({ key: b.dataset.k }); }, 'q-next': next, 'q-share': share
};
