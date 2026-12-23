/* Méridien — playing: the quiz menu, a game from first question to result, and sharing it. Rules and scores are in quiz.js. */
import { S, record, save } from './store.js';
import { t, L, esc } from './i18n.js';
import { A, $, flag, ib, sheet, closeSheet, setMode, free, toast, name, url, loadSub, subMesh, buzz } from './app.js';
import { deal, MODES, ROUNDS, day, isDay, newSeed, parseLink, findPool, scoreFind, scoreCap, streakBonus, PENALTY, runTime, clock, nextStreak, liveStreak } from './quiz.js';
import { num, gen, the, locale } from './facts.js';
import { MAGENTA } from './stage.js';

const GOOD = [.42, .82, .56], BAD = [.98, .52, .32], timed = m => m === 'code' || m === 'name';
let G = null, tick = 0, free_ = false, shared = null;
export const playing = () => G;
const val = (m, v) => timed(m) ? clock(v) + ' s' : num(v, L());

export function quizMenu(h) {
  shared = parseLink(h) || null; if (shared && isDay(shared.seed) && shared.seed !== day()) shared.old = true; if (shared && !shared.old && isDay(shared.seed)) { free_ = false; shared = null; }
  leavePlay(); setMode('quiz'); $('#prompt').hidden = true; if (A.stage) { A.stage.endCompare(); A.stage.setSub(null); A.stage.home({ stay: true }); } document.title = t('shell.quiz') + ' · Méridien'; menu(); if (!shared) url('q', true);
}
function menu() {
  const today = day(), done = S.daily[today] || {}, n = liveStreak(S.streak, today), one = m => { const d = !free_ && done[m] !== undefined, b = S.best[m]; return `<button data-act="play" data-m="${m}"><span><b>${esc(t('q.' + m))}</b><small>${esc(t('q.' + m + '.d'))}</small></span><span class="go${d ? ' done' : ''}">${esc(d ? val(m, done[m]) : free_ && b !== undefined ? t('q.best', { x: val(m, b) }) : t('q.play'))}</span></button>`; };
  const top = shared ? `<div class="hd"><div><h1>${esc(t('q.shared'))}</h1><p class="under">${esc(t('q.sharedSub'))}</p></div></div><div class="modes"><button data-act="play" data-m="${shared.mode}" data-seed="${shared.seed}"><span><b>${esc(t('q.' + shared.mode))}</b><small>${esc(t('q.' + shared.mode + '.d'))}</small></span><span class="go">${esc(t('q.play'))}</span></button></div>`
    : `<div class="hd"><div><h1>${esc(t(free_ ? 'q.free' : 'q.daily'))}</h1><p class="under">${esc(free_ ? '' : n > 1 ? t('q.streak', { n }) : t('q.dailySub'))}</p></div></div><div class="seg" role="group"><button data-act="q-tab" data-f="" aria-pressed="${!free_}">${esc(t('q.daily'))}</button><button data-act="q-tab" data-f="1" aria-pressed="${free_}">${esc(t('q.free'))}</button></div><div class="modes">${MODES.filter(m => m !== 'find' || A.stage).map(one).join('')}</div>`;
  sheet(top, (shared ? `<button class="btn grow" data-act="quiz">${esc(t('q.menu'))}</button>` : '<span style="flex:1"></span>') + ib('home', 'x', t('shell.close')), true); $('#sheet').classList.remove('full');
}

export async function start(mode, seed) {
  const today = day(), daily = !seed && !free_; seed = seed || (daily ? today : newSeed()); let sub = null, deps = [];
  if (timed(mode)) { try { sub = await loadSub('FRA'); } catch (e) { return toast(t('shell.dataFail')); } deps = sub.units.dep; }
  G = { mode, seed, daily, today, qs: deal(mode, seed, { rows: A.rows, deps }), i: -1, pts: 0, row: 0, log: [], wrong: 0, deps: sub && sub.by.dep, t0: 0 }; url(`q=${mode}.${seed}`); setMode('play'); closeSheet();
  if (A.stage) {
    const st = A.stage; if (mode === 'find') { st.setAsk({ pool: new Set(findPool(A.rows).map(r => r.id)) }); st.home(); }
    else if (mode === 'cap') st.setAsk({ hide: true });
    else { const my = G; st.setAsk({ units: true }); st.select('FRA'); st.marks = []; st.dots(); subMesh(sub, 'dep').then(m => { if (G === my) { st.setSub({ id: 'FRA', level: 'dep', mesh: m, list: sub.units.dep, codes: true }); } }); }
  }
  next();
}
const now = () => performance.now();
function next() {
  clearTimeout(G.wait); G.i++; if (G.i >= G.qs.length) return result(); const q = G.q = G.qs[G.i]; G.locked = false; G.miss = 0; const st = A.stage;
  if (G.mode === 'find') {
    if (st) { st.clearPaint(); if (G.i) st.home(); } $('#sheet').hidden = true; prompt(`<div class="what"><b>${esc(name(A.row.get(q.id)))}</b><small>${esc(t('q.tapIt'))}</small></div>`);
    sheet(`<div class="ask" style="margin:0"><span style="flex:1">${esc(t('q.of', { i: G.i + 1, n: G.qs.length }))}</span></div>`, ib('quit', 'x', t('q.quit')) + `<button class="btn grow" data-act="skip">${esc(t('q.skip'))}</button>` + ib('zoom-out', 'minus', t('shell.zoomOut')) + ib('zoom-in', 'plus', t('shell.zoomIn')));
  } else if (G.mode === 'cap') {
    const r = A.row.get(q.id); if (st) { st.clearPaint(); st.ask = { hide: true }; } prompt(`${flag(r)}<div class="what"><b>${esc(name(r))}</b><small>${esc(t('q.of', { i: G.i + 1, n: G.qs.length }))}</small></div>`);
    sheet(`<div class="ask"><h2>${esc(t('q.capOf', { x: L() === 'fr' ? gen(r) : the(r) }))}</h2></div><div class="opts">${q.options.map(id => `<button data-act="answer" data-a="${id}">${esc(A.row.get(id).cap[0][L()])}</button>`).join('')}</div>`, ib('quit', 'x', t('q.quit')) + `<button class="btn grow" data-act="skip">${esc(t('q.skip'))}</button>`);
    if (st) { st.select(q.id); st.marks = []; st.dots(); }
  } else {
    const d = G.deps.get(q.id), code = G.mode === 'code'; $('#prompt').hidden = true;
    sheet(`<div class="ask"><h2 class="${code ? 'code' : ''}">${esc(code ? d.c : d.n.fr)}</h2><span>${esc(t('q.of', { i: G.i + 1, n: G.qs.length }))}</span><time>0.0</time></div><div class="opts${code ? '' : ' codes'}">${q.options.map(c => `<button data-act="answer" data-a="${c}">${esc(code ? G.deps.get(c).n.fr : c)}</button>`).join('')}</div>`, ib('quit', 'x', t('q.quit')) + `<span class="under" style="align-self:center">${esc(t(code ? 'q.which' : 'q.whichCode'))}</span>`, G.i > 0);
    if (!G.t0) { G.t0 = now(); clearInterval(tick); tick = setInterval(() => { const e = $('.ask time'); if (e && G) e.textContent = clock(runTime(now() - G.t0, G.wrong)); }, 100); }
  }
  G.at = now(); free();
}
function prompt(html) { const p = $('#prompt'); p.innerHTML = html + (G.mode === 'find' || G.mode === 'cap' ? `<div class="pts">${num(G.pts, L())}<small>${G.row > 1 ? esc(t('q.row', { n: G.row })) : esc(t('q.pts', { n: G.pts }))}</small></div>` : ''); p.hidden = false; }
const gain = p => { if (p >= 650) G.row++; else G.row = 0; const b = p >= 650 ? streakBonus(G.row) : 0; G.pts += p + b; return b; };

/* a finger on the globe during “Find the country” */
export function tapped(hit) {
  if (!G || G.mode !== 'find' || G.locked || !hit) return; G.locked = true; const st = A.stage, ms = now() - G.at, id = G.q.id, r = A.row.get(id), right = hit.id === id, km = right ? 0 : Math.max(1, st.kmTo(id, hit.lon, hit.lat)), p = scoreFind(km, ms), b = gain(p); buzz(right ? 25 : [20, 60, 20]);
  st.paint(id, GOOD); if (hit.id && !right) st.paint(hit.id, BAD); G.log.push({ id, km, p, ok: right });
  if (right) st.go(() => { const f = st.frame(st.pointsOf(id), [r.f[0], r.f[1]], { pad: .2, min: .02 }); return { ...f, d: Math.max(f.d, .16) }; }); else st.measure([hit.lon, hit.lat], id, st.nearest(id, hit.lon, hit.lat));
  verdict(right, right ? t('q.onIt') : t('q.off', { km: num(km < 10 ? km : Math.round(km / 5) * 5, L()) }), right ? '' : t('q.youTapped', { x: hit.id ? the(A.row.get(hit.id)) : t('q.unknown') }) + '. ' + t('q.itIs', { x: the(r) }) + '.', p, b);
}
function verdict(ok, head, sub, p, b) {
  prompt($('#prompt').innerHTML.replace(/<div class="pts">.*$/s, '')); sheet(`<div class="said ${ok ? 'ok' : ''}"><h2>${esc(head)}</h2><b>+${num(p + b, L())}</b></div><p class="under">${esc([sub, b ? t('q.bonus', { n: b }) : ''].filter(Boolean).join(' '))}</p>`, ib('quit', 'x', t('q.quit')) + `<button class="btn main" data-act="next">${esc(t(G.i + 1 < G.qs.length ? 'q.next' : 'q.finish'))}</button>`, true); $('[data-act=next]')?.focus({ preventScroll: true });
}
export function skip() {
  if (!G || G.locked) return; G.locked = true; const st = A.stage, id = G.q.id, r = A.row.get(id);
  if (G.mode === 'find') { gain(0); G.log.push({ id, km: null, p: 0, ok: false }); st.paint(id, MAGENTA.map(x => x * .8 + .2)); st.go(() => { const f = st.frame(st.pointsOf(id), [r.f[0], r.f[1]], { pad: .2, min: .02 }); return { ...f, d: Math.max(f.d, .3) }; }); verdict(false, t('q.itIs', { x: the(r) }), '', 0, 0); }
  else if (G.mode === 'cap') answerCap(null, null);
}
function answerCap(id, el) {
  const q = G.q, r = A.row.get(q.id), ok = id === q.id, p = scoreCap(ok, now() - G.at), b = gain(p), c = r.cap[0], st = A.stage; G.log.push({ id: q.id, p, ok, said: id }); buzz(ok ? 25 : [20, 60, 20]); $('.opts').classList.add('over'); if (el && !ok) el.classList.add('no'); for (const x of document.querySelectorAll('.opts button')) if (x.dataset.a === q.id) x.classList.add('ok');
  prompt($('#prompt').innerHTML.replace(/<div class="pts">.*$/s, '')); $('.ask h2').textContent = ok ? t('q.right') + (b ? ', ' + t('q.bonus', { n: b }) : '') : t('q.wasCap', { x: c[L()] }); $('.ask').insertAdjacentHTML('beforeend', `<span>+${num(p + b, L())}</span>`); $('#acts').innerHTML = ib('quit', 'x', t('q.quit')) + `<button class="btn main" data-act="next">${esc(t(G.i + 1 < G.qs.length ? 'q.next' : 'q.finish'))}</button>`;
  if (st) { st.marks = [{ v: ll(c.p), text: c[L()] }]; st.ask = { hide: true, marks: true }; st.dots(); st.dirty = true; }
}
const ll = p => { const a = p[1] * Math.PI / 180, o = p[0] * Math.PI / 180; return [Math.cos(a) * Math.cos(o), Math.cos(a) * Math.sin(o), Math.sin(a)]; };
export function answer(el) {
  if (!G || G.locked) return; const a = el.dataset.a, q = G.q; if (G.mode === 'cap') { G.locked = true; return answerCap(a, el); }
  /* the speedrun: a wrong tap costs five seconds and the right answer still has to be found */
  if (a !== q.id) { if (el.classList.contains('no')) return; el.classList.add('no'); G.wrong++; G.miss++; buzz([20, 60, 20]); const e = $('.ask time'); e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); setTimeout(() => e.classList.remove('hit'), 500); return; }
  G.locked = true; el.classList.add('ok'); $('.opts').classList.add('over'); G.log.push({ id: q.id, ok: !G.miss }); A.stage?.paint('u:' + q.id, G.miss ? BAD : GOOD); buzz(15); if (G.i + 1 >= G.qs.length) { G.end = now() - G.t0; clearInterval(tick); } G.wait = setTimeout(next, G.miss ? 650 : 260);
}

function result() {
  const m = G.mode, v = timed(m) ? Math.round(runTime(G.end, G.wrong)) : G.pts, today = G.daily ? G.today : null, first = today && S.daily[today]?.[m] === undefined, rec = record(m, v, today); if (first) { S.streak = nextStreak(S.streak, today); save(); } G.v = v; G.over = true; $('#prompt').hidden = true; setMode('quiz'); clearInterval(tick);
  const st = A.stage; if (st) { if (m === 'find') { st.clearPaint(); for (const x of G.log) st.paint(x.id, x.ok ? GOOD : BAD); st.home(); } else if (m === 'cap') { st.marks = []; st.setAsk({ hide: true }); for (const x of G.log) st.paint(x.id, x.ok ? GOOD : BAD); st.home(); } }
  const line = x => { if (timed(m)) { const d = G.deps.get(x.id); return x.ok ? '' : `<li><span>${esc(d.n.fr)}</span><b class="n">${d.c}</b></li>`; } const r = A.row.get(x.id); return `<li><span>${esc(name(r))}${m === 'cap' ? ` <span class="under">${esc(r.cap[0][L()])}</span>` : x.km ? ` <span class="under">${esc(t('q.off', { km: num(Math.round(x.km), L()) }))}</span>` : ''}</span><b class="${x.ok ? '' : 'n'}">${num(x.p, L())}</b></li>`; };
  sheet(`<p class="under">${esc(t('q.' + m))}${G.daily ? ', ' + esc(t('q.daily').toLowerCase()) : ''}</p><p class="score">${timed(m) ? clock(v) + '<small>s</small>' : num(v, L()) + `<small>${esc(t('q.pts', { n: v }))}</small>`}</p><p class="under">${rec ? `<span class="rec">${esc(t('q.record'))}</span> ` : ''}${timed(m) ? esc(G.wrong ? t('q.errors', { n: G.wrong }) + ' (+' + num(G.wrong * PENALTY / 1000) + ' s)' : t('q.noErrors')) : ''}</p><ul class="log">${G.log.map(line).join('')}</ul>`,
    ib('quit', 'x', t('shell.close')) + `<button class="btn grow" data-act="again">${esc(t('q.again'))}</button><button class="btn main" data-act="share">${esc(t('q.share'))}</button>`);
}
export function shareText(g = G) {
  const sq = x => g.mode === 'find' ? x.ok ? '🟩' : x.km !== null && x.km < 800 ? '🟨' : '🟥' : x.ok ? '🟩' : '🟥', d = g.daily ? new Date(g.today + 'T12:00:00').toLocaleDateString(locale(L()), { day: 'numeric', month: 'long' }) : '';
  return `${t(g.daily ? 'q.shareDaily' : 'q.shareText', { m: t('q.' + g.mode), d })}\n${val(g.mode, g.v)}${timed(g.mode) ? '' : ' ' + t('q.pts', { n: g.v })}\n${g.log.map(sq).join('').replace(/((?:..){10})(?=.)/gu, '$1\n')}`;
}
async function share() { const text = shareText(), link = location.origin + location.pathname + `#q=${G.mode}.${G.seed}`; try { if (navigator.share) { await navigator.share({ text, url: link }); return; } } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(text + '\n' + link); toast(t('q.copied')); } catch (e) { window.prompt('', link); } }
export function leavePlay() { clearInterval(tick); if (G) { clearTimeout(G.wait); G = null; if (A.stage) { A.stage.marks = []; A.stage.setAsk(null); A.stage.clearPaint(); A.stage.sel = null; A.stage.setSub(null); } } }
export const PLAY = {
  play: e => start(e.dataset.m, e.dataset.seed), 'q-tab': e => { free_ = !!e.dataset.f; menu(); }, skip, answer, next: () => next(), quit: () => { leavePlay(); quizMenu(); }, again: () => { const m = G.mode; free_ = true; leavePlay(); start(m); }, share, 'zoom-in': () => A.stage.nudge(.55), 'zoom-out': () => A.stage.nudge(1.8)
};
