/* Méridien — entry point: the figures and a light globe first, then the full shapes; sync, links and the offline copy. */
import { load, flush, saveUi, KEY, S } from './store.js';
import { setLang, t } from './i18n.js';
import { A, $, useData, shellText, free, freeRect, loadSub, landed, seedHistory } from './app.js';
import { ACT, onPick, route, results, openSearch, choose, sunLine } from './ui.js';
import { PLAY, tapped, playing } from './play.js';
import { Stage } from './stage.js';

load(); setLang(S.lang); shellText();

function bar(msg, action, fn) {
  const el = $('#notice'); el.innerHTML = ''; const s = document.createElement('span'); s.textContent = msg; el.append(s);
  if (action) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = action; b.onclick = fn; el.append(b); } el.hidden = false; if (!action) setTimeout(() => { el.hidden = true; }, 7000);
}
window.addEventListener('app:savefail', () => bar(t('shell.saveFail')));
const json = async u => { const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };

/* the opening card (index.html) goes when the globe has drawn its first real picture */
function ready() { const el = $('#load'); if (!el || el.classList.contains('off')) return; document.body.classList.add('lit'); el.classList.add('off'); setTimeout(() => el.remove(), 800); }
/* the sheet of styles loads beside the card, not before it; nothing is measured until it is there */
const styled = () => new Promise(ok => { const l = $('#css'); if (l.media === 'all') return ok(); l.addEventListener('load', ok, { once: true }); l.addEventListener('error', ok, { once: true }); });
async function boot() {
  await styled();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let gl = true;
  if (!A.stage) try { A.stage = new Stage({ canvas: $('#globe'), labels: $('#labels'), reduced: calm, tier: S.ui.tier || 0, onPick: (h, p) => { playing() && !playing().over ? tapped(h, p) : onPick(h, p); }, onTouch: () => { if (document.activeElement === $('#q')) $('#q').blur(); } }); A.stage.lang = S.lang; A.stage.onFirst = ready; A.stage.onTier = n => { S.ui.tier = n; saveUi(); }; } catch (e) { gl = false; A.stage = null; }
  const st = A.stage;
  try { const [d, ix] = await Promise.all([json('data/countries.json'), json('data/sub/index.json'), st && st.loadWorld('lite', 'data/world-lite.json')]); useData(d); A.subIndex = ix; }
  catch (e) { $('#load').classList.add('still'); bar(t('shell.dataFail'), t('shell.retry'), () => { $('#notice').hidden = true; $('#load').classList.remove('still'); boot(); }); return; }
  if (st) { st.setRows(A.rows); st.setFree(freeRect()); st.cam.c.ox = st.cam.off.x; st.cam.c.oy = st.cam.off.y; const c = st.cam.c, home = c.d; c.lon = lon0(); if (!calm && !location.hash) { c.d = home * 1.3; c.lon += 34; st.cam.fly({ lon: c.lon - 34, lat: 18, d: home, ox: c.ox, oy: c.oy }); } st.dots(); }
  if (!gl) { ready(); bar(t('shell.noGL')); } seedHistory(); route(false);
  /* then, behind the scenes: the full shapes, light and relief, and the subdivisions for the search */
  if (st) { await Promise.allSettled([st.image('lights', 'img/lights.webp'), st.image('relief', 'img/relief.webp')]); if (!(navigator.connection?.saveData)) await st.loadWorld('world', 'data/world.json').catch(() => { }); else st.tier = Math.max(st.tier, 1); }
  for (const x of A.subIndex) await loadSub(x.id).catch(() => null); sync();
}
/* the globe opens on the person's side of the Earth, guessed from the clock's time zone alone */
const lon0 = () => Math.max(-150, Math.min(150, -new Date().getTimezoneOffset() / 4)) - (/^America/.test(tz()) ? 0 : 0);
const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } };

let mirror = null;
function sync() { window.appSync = () => { if (!window.Cloud || !window.Cloud.configured()) return; if (!mirror) mirror = window.Cloud.mirror('meridien', KEY, { ignore: ['ui'], onRemote: () => { const l = S.lang; load(); if (S.lang !== l) { setLang(S.lang); shellText(); if (A.stage) A.stage.lang = S.lang; } if (A.mode === 'home') route(true); } }); else mirror.sync(); }; if (window.Cloud) window.appSync(); }

/* ---------- the interface's own taps ---------- */
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const f = ACT[b.dataset.act] || PLAY[b.dataset.act]; if (f) f(b); });
$('#q').addEventListener('focus', () => { if (A.mode !== 'search' && A.rows.length) openSearch(); });
$('#q').addEventListener('input', results);
$('#find').addEventListener('submit', e => { e.preventDefault(); const h = $('.hit.top'); if (h) choose(h.dataset.k); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { const m = A.mode; if (m === 'search') ACT['search-close'](); else if (m === 'about') ACT['about-close'](); else if (m === 'play') PLAY.quit(); else if (m !== 'home') ACT.home(); return; }
  if (e.target.matches('input')) return; const st = A.stage;
  if (e.key === '/' && A.mode !== 'play') { e.preventDefault(); openSearch(); } else if (st && e.target === $('#globe')) { const k = { ArrowLeft: [50, 0], ArrowRight: [-50, 0], ArrowUp: [0, 50], ArrowDown: [0, -50] }[e.key]; if (k) { e.preventDefault(); st.cam.stop(); st.touched = performance.now(); st.cam.drag(k[0], k[1], 60); st.dirty = true; } else if (e.key === '+' || e.key === '=') st.nudge(.7); else if (e.key === '-') st.nudge(1.4); else if (e.key === 'Enter' || e.key === ' ') { const a = freeRect(); st.onPick(st.pick(a.x + a.w / 2, a.y + a.h / 2), {}); } }
});
/* the sheet follows the finger: up for more, down to put it away */
{ const el = $('#sheet'); let y0 = null, dy = 0, t0 = 0; const can = () => A.mode === 'country' || A.mode === 'compare' || A.mode === 'quiz' || A.mode === 'about';
  el.addEventListener('pointerdown', e => { if (!can() || e.target.closest('#acts, .strip, .seg, input') || (e.target.closest('#body') && ($('#body').scrollHeight > $('#body').clientHeight + 2) && !e.target.closest('.hd')) || innerWidth >= 860) return; y0 = e.clientY; dy = 0; t0 = e.timeStamp; });
  addEventListener('pointermove', e => { if (y0 === null) return; dy = e.clientY - y0; if (Math.abs(dy) > 6) { el.style.transform = `translateY(${dy > 0 ? dy : dy * .25}px)`; } });
  const up = e => { if (y0 === null) return; y0 = null; const v = dy / Math.max(1, e.timeStamp - t0), full = el.classList.contains('full'); if (Math.abs(dy) > 6) { el.animate([{ transform: el.style.transform }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, { capture: true }), 60); } el.style.transform = ''; if (dy > 90 || (v > .5 && dy > 30)) { if (A.mode === 'about') ACT['about-close'](); else if (full) ACT.grow(); else ACT.home(); } else if (dy < -40 && !full) ACT.grow(); };
  const stop = e => { e.stopPropagation(); e.preventDefault(); }; addEventListener('pointerup', up); addEventListener('pointercancel', up); }

const vv = window.visualViewport; if (vv) { const kb = () => { document.documentElement.style.setProperty('--kb', Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) + 'px'); }; vv.addEventListener('resize', kb); vv.addEventListener('scroll', kb); }
addEventListener('resize', () => { free(); });
addEventListener('popstate', () => { if (landed()) route(false); }); addEventListener('hashchange', () => { });
window.addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); else if (A.mode === 'home' && A.rows.length) sunLine(); });

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').catch(() => { });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) bar(t('shell.update'), t('shell.reload'), () => location.reload()); });
}
window.__meridien = A;
boot();
