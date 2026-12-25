/* Firmament — entry point: the land first, then the traditions, whose stars come out one after the other as they arrive. */
import { load, save, S } from './store.js';
import { t } from './i18n.js';
import { A, $, shellText, free, freeRect, landed, seedHistory, notice, refresh, isWide } from './app.js';
import { ACT, onPick, onGlobe, onStar, route, results, openSearch, choose, tiers } from './ui.js';
import { prepare, prepareCreatures } from './model.js';
import { Stage } from './stage.js';
import { Sky } from './sky.js';

load(); shellText();
const json = async u => { const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
/* the opening card (index.html) goes when the globe has drawn its first real picture */
const step = p => { const el = $('#load .bar b'); if (el) el.style.transform = `scaleX(${p})`; };
function ready() { step(1); const el = $('#load'); if (!el || el.classList.contains('off')) return; document.body.classList.add('lit'); el.classList.add('off'); setTimeout(() => el.remove(), 800); }
/* the sheet of styles loads beside the card, not before it; nothing is measured until it is there */
const styled = () => new Promise(ok => { const l = $('#css'); if (l.media === 'all') return ok(); l.addEventListener('load', ok, { once: true }); l.addEventListener('error', ok, { once: true }); });
/* the globe opens on the person's side of the Earth, guessed from the clock's time zone alone */
const lon0 = () => Math.max(-150, Math.min(150, -new Date().getTimezoneOffset() / 4));

/* no graphics, or no more of them: the flat map and the list stand where the globe was */
function noGlobe() { A.stage = null; const el = document.createElement('div'); el.id = 'flat'; $('#globe')?.replaceWith(el); }

async function boot() {
  step(.12); await styled(); step(.24); const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, blur = () => { if (document.activeElement === $('#q')) $('#q').blur(); };
  if (!A.sky) { A.sky = new Sky({ canvas: $('#sky'), reduced: calm, onPick: onStar, onTouch: blur }); }
  if (!A.stage) try { A.stage = new Stage({ canvas: $('#globe'), labels: $('#labels'), reduced: calm, tier: S.ui.tier || 0, onPick, onTouch: () => { blur(); onGlobe(); } }); A.stage.onTier = n => { S.ui.tier = n; save(); }; A.stage.onGone = () => { noGlobe(); ready(); tiers(); if (A.booted) route(); }; } catch (e) { noGlobe(); }
  shellText(); const st = A.stage; let ix;
  try { [ix] = await Promise.all([json('data/index.json'), st && st.load('data/land.json', step)]); }
  catch (e) { $('#load').classList.add('still'); notice(t('loadFail'), t('retry'), () => { $('#notice').hidden = true; $('#load').classList.remove('still'); boot(); }); return; }
  if (st) { st.onFirst = ready; st.dirty = true; st.setFree(freeRect()); const c = st.cam.c, d = c.d; c.ox = st.cam.off.x; c.oy = st.cam.off.y; c.lon = lon0(); if (!calm && !location.hash) { c.d = d * 1.3; c.lon += 34; st.cam.fly({ lon: c.lon - 34, lat: 18, d, ox: c.ox, oy: c.oy }); } st.image('img/relief.webp').catch(() => { }); } else ready();
  A.updated = ix.updated; const slots = ix.traditions.map(() => null), lost = []; let timer = 0; const show = () => { timer = 0; A.T = slots.filter(Boolean); refresh(); tiers(); };
  const jobs = [...ix.traditions.map((id, i) => json(`data/traditions/${id}.json`).then(x => { slots[i] = prepare(x); timer = timer || setTimeout(show, 60); }, () => lost.push(id))), json('data/creatures.json').then(x => { A.C = prepareCreatures(x); timer = timer || setTimeout(show, 60); }, () => lost.push('creatures')), json('data/gaps.json').then(x => { A.G = x; }, () => { })];
  await Promise.all(jobs); clearTimeout(timer); show(); if (lost.length) notice(t('someFail', lost.join(', ')), t('retry'), () => location.reload());
  A.booted = true; A.whole = !lost.length; seedHistory(); route(); document.body.dataset.ready = '1';
}

/* ---------- the interface's own taps ---------- */
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; ACT[b.dataset.act]?.(b); });
$('#q').addEventListener('focus', () => { if (A.booted) openSearch(); });
$('#q').addEventListener('input', () => { results(); $('#body').scrollTop = 0; });
$('#find').addEventListener('submit', e => { e.preventDefault(); const h = $('.row.top'); if (h) choose(h.dataset.go); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (A.mode === 'search') ACT['search-close'](); else if (A.mode !== 'home') ACT.up(); return; }
  if (e.key === ' ' && A.mode === 'journey' && !e.target.closest('button, a, input')) { e.preventDefault(); ACT.play(); return; }
  if (e.target.matches('input')) return; const st = A.stage;
  if (e.key === '/') { e.preventDefault(); openSearch(); } else if (st && e.target === $('#globe')) { const k = { ArrowLeft: [50, 0], ArrowRight: [-50, 0], ArrowUp: [0, 50], ArrowDown: [0, -50] }[e.key]; if (k) { e.preventDefault(); st.cam.stop(); st.touched = performance.now(); st.cam.drag(k[0], k[1], 60); st.dirty = true; } else if (e.key === '+' || e.key === '=') st.nudge(.7); else if (e.key === '-') st.nudge(1.4); else if (e.key === 'Enter' || e.key === ' ') { const a = freeRect(); onPick(st.pick(a.x + a.w / 2, a.y + a.h / 2, 2)); } }
  else if (e.target === $('#sky')) { if (e.key === '+' || e.key === '=') A.sky.nudge(1.4); else if (e.key === '-') A.sky.nudge(.7); }
});
/* the sheet follows the finger: up for more, down to put it away; reading on makes it grow */
{ const el = $('#sheet'), body = $('#body'); let y0 = null, dy = 0, t0 = 0; const can = () => !['home', 'search'].includes(A.mode) && !isWide();
  el.addEventListener('pointerdown', e => { if (!can() || e.target.closest('#acts, .strip, input') || (e.target.closest('#body') && body.scrollHeight > body.clientHeight + 2 && !e.target.closest('.hd'))) return; y0 = e.clientY; dy = 0; t0 = e.timeStamp; });
  addEventListener('pointermove', e => { if (y0 === null) return; dy = e.clientY - y0; if (Math.abs(dy) > 6) el.style.transform = `translateY(${dy > 0 ? dy : dy * .25}px)`; });
  const stop = e => { e.stopPropagation(); e.preventDefault(); }, up = e => { if (y0 === null) return; y0 = null; const v = dy / Math.max(1, e.timeStamp - t0), full = el.classList.contains('full'); if (Math.abs(dy) > 6) { el.animate([{ transform: el.style.transform }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }); addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, { capture: true }), 60); } el.style.transform = ''; if (dy > 90 || (v > .5 && dy > 30)) { if (full && A.mode !== 'about') ACT.grow(); else ACT.up(); } else if (dy < -40 && !full && body.scrollHeight > body.clientHeight + 2) ACT.grow(); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  body.addEventListener('scroll', () => { if (can() && !el.classList.contains('full') && A.mode !== 'sky' && body.scrollTop > 26 && body.scrollHeight - body.clientHeight > 90) el.classList.add('full'); }, { passive: true }); }

const vv = window.visualViewport; if (vv) { const kb = () => { document.documentElement.style.setProperty('--kb', Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) + 'px'); }; vv.addEventListener('resize', kb); vv.addEventListener('scroll', kb); }
addEventListener('resize', () => free()); addEventListener('popstate', () => { if (A.booted && landed()) route(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').catch(() => { });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) notice(t('update'), t('reload'), () => location.reload()); });
}
window.__firmament = A;
boot();
