/* Hub — entry point: joins the gate, the readings, the public picks and the page. */
import { S, load, setLang } from './store.js';
import { t, li } from './i18n.js';
import { createGate } from './gate.js';
import { readRows, why } from './rows.js';
import { none } from './w/kit.js';
import { panel, chip, cold, grid, countdowns, lorePick, countryPick, longDate } from './ui.js';
import { appsIn } from './apps.js';
import { berlinDay, untilMidnight, loreOf, countryOf, loreCard, countryCard } from './daily.js';
import { dayOf } from './when.js';
import { Globe } from './globe.js';

const $ = s => document.querySelector(s), TOKEN = 'thrugg-auth', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const put = (el, html) => { if (el.innerHTML !== html && el._html !== html) { el.innerHTML = html; el._html = html; } };
load();

/* ---------- words ---------- */
function words() { document.documentElement.lang = S.lang; for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t); for (const e of document.querySelectorAll('[data-aria]')) e.setAttribute('aria-label', t(e.dataset.aria)); }

/* ---------- the personal part ---------- */
/* each reader is loaded on its own, and only once somebody is signed in: if an app changes its calculations in a way that no longer fits, that
   one widget says so and the others go on */
const READERS = { nocturne: ['./w/nocturne.js', ['night']], forge: ['./w/forge.js', ['weight', 'fat', 'arena']], 'safety-net': ['./w/safety.js', ['safety']], ladder: ['./w/ladder.js', ['ladder']], sillage: ['./w/sillage.js', ['scent']], meridien: ['./w/quiz.js', []] }, mods = {};
let state = { phase: 'checking' }, gate = null, lit = false;
const readers = () => Promise.all(Object.entries(READERS).map(async ([app, [url]]) => { if (!mods[app]) try { mods[app] = await import(url); } catch (e) { mods[app] = null; } }));
function views(now) {
  if (Object.keys(READERS).some(a => !(a in mods))) return null;
  return Object.entries(READERS).flatMap(([app, [, ids]]) => { const no = () => ids.map(id => none(id, app, `../${app}/`, 'engine')); if (!mods[app]) return no(); try { return mods[app].read(state.rows[app], now, state.rows); } catch (e) { return no(); } });
}
/* Firmament does not sync: its days in a row are read from this device, only while somebody is signed in, and nothing else of it is kept */
const device = () => { try { return { firmament: { streak: JSON.parse(localStorage.getItem('firmament.v1')).streak } }; } catch (e) { return {}; } };
/* the brief, the flags and the streaks: each app adds its own, and one that fails adds nothing */
function items(now) { const d = device(); return Object.keys(READERS).flatMap(app => { try { return mods[app]?.more?.(state.rows[app], now, state.rows, d) || []; } catch (e) { return []; } }); }
function paint() {
  const now = new Date(), me = $('#me'), body = document.body, bare = cold(state); body.dataset.phase = bare ? 'out' : state.phase; body.toggleAttribute('data-cold', bare); const v = state.rows ? views(now) : null; put(me, panel(state, v, dayOf(now), v ? items(now) : [])); const cd = $('#dates'); put(cd, countdowns(now)); cd.hidden = !cd.innerHTML;
  const full = !!me.querySelector('.deck:not(.wait)'); if (full && !lit) { me.classList.add('power'); setTimeout(() => me.classList.remove('power'), 1600); } lit = full;
  const c = $('#chip'); c.hidden = state.phase !== 'in' || bare; c.querySelector('span').textContent = chip(state); c.dataset.s = state.busy ? 'busy' : state.offline || state.trouble ? 'held' : 'ok'; $('#out').hidden = !(state.phase === 'in' || state.phase === 'unsure');
  const ask = bare || state.phase === 'out', word = bare ? t('cold') : state.note ? t(state.note) : ''; $('#gate').hidden = !ask; $('#hold').hidden = state.phase !== 'checking'; const n = $('#why'); if (n.textContent !== word) n.textContent = word; n.hidden = !word; if (!ask) $('#pw').value = '';
  $('#date').textContent = longDate(now, innerWidth < 360 ? 'short' : 'long'); tick(now); globe?.wake();
}
function onState(s) { const was = state; state = s; paint(); const inside = x => x.phase === 'in' && !cold(x); if (inside(s) !== inside(was) && was.phase !== 'checking') scrollTo(0, 0); if (s.phase === 'in' && was.phase !== 'in') readers().then(() => { if (state.phase === 'in') paint(); }); }

/* ---------- the scale under the title: the 24 hours of today, and where we are ---------- */
function tick(now) { $('#now').style.left = ((now.getHours() * 60 + now.getMinutes()) / 14.4).toFixed(2) + '%'; }

/* ---------- the public part ---------- */
const json = async u => { const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }, FIRM = '../firmament/data/', day = { iso: null, lore: null, land: null };
let globe = null, timer = 0, apps = null;
async function discover() {
  const iso = berlinDay(); clearTimeout(timer); timer = setTimeout(discover, Math.min(untilMidnight() + 300, 36e5)); if (iso === day.iso && day.lore && day.land) return;
  const [lore, land] = await Promise.all([
    Promise.all([json(FIRM + 'index.json'), json(FIRM + 'creatures.json'), import('../../firmament/js/model.js')]).then(async ([ix, cr, m]) => { const key = loreOf(iso, ix, cr), id = key.slice(2); if (key[0] === 't') return loreCard(key, await json(`${FIRM}traditions/${id}.json`)); const c = cr.creatures.find(x => x.id === id); return loreCard(key, c, m.colonialOnly(cr.sources, c.s)); }).catch(() => null),
    json('../meridien/data/countries.json').then(d => { const id = countryOf(iso, d); return { ...countryCard(d.rows.find(r => r.id === id)), rows: Math.ceil((Math.max(...d.rows.map(r => r.fl ?? 0)) + 1) / 16) }; }).catch(() => null)]);
  Object.assign(day, { iso, lore, land }); showDay();
}
function showDay() {
  if (!day.iso) return; put($('#picks'), lorePick(day.lore) + countryPick(day.land)); const f = $('#picks [data-flag]'), c = day.land; if (f && c?.flag != null) f.style.backgroundPosition = `${(c.flag % 16) / 15 * 100}% ${Math.floor(c.flag / 16) / (c.rows - 1) * 100}%`;
  const pins = [day.lore && { at: day.lore.at, name: day.lore.name[li()], color: '#35c9b5', shape: 'star' }, c && { at: c.at, name: c.name[li()], color: '#ff5fa8', shape: 'ring' }].filter(Boolean); if (pins.length) globe?.setPins(pins);
}
function showApps() { if (!apps) return; put($('#apps'), grid(apps)); for (const e of document.querySelectorAll('[data-paint]')) e.style.background = e.dataset.paint; }
const listApps = () => fetch('../apps/index.html').then(r => { if (!r.ok) throw 0; return r.text(); }).then(appsIn).catch(() => []).then(a => { apps = a; showApps(); });

/* ---------- the list of apps: a panel over the page, closed until somebody opens it ---------- */
const menu = $('#menu'), list = $('#apps'), veil = $('#veil');
function showList(open, back = false) { if (open === !list.hidden) return; list.hidden = veil.hidden = !open; menu.setAttribute('aria-expanded', open); if (open) list.scrollTop = 0; if (back) menu.focus(); }
menu.onclick = () => showList(list.hidden);
list.onclick = e => { if (e.target.closest('a')) showList(false); };
document.addEventListener('click', e => { if (!e.target.closest('#menu, #apps')) showList(false); });       // the veil takes the tap, so nothing behind it opens
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !list.hidden) { e.preventDefault(); showList(false, true); } });
$('header').addEventListener('focusout', e => { if (e.relatedTarget && !e.relatedTarget.closest('#menu, #apps')) showList(false); });

/* ---------- taps ---------- */
$('#lang').onclick = () => { setLang(li() ? 'en' : 'fr'); words(); paint(); showApps(); showDay(); };
$('#out').onclick = async () => { await gate?.leave(); $('#gate h1').focus(); };
$('#chip').onclick = () => gate?.refresh(); $('#me').onclick = e => { if (e.target.closest('[data-act=refresh]')) gate?.refresh(); };
$('#form').onsubmit = async e => {
  e.preventDefault(); const f = e.target, err = $('#err'), b = $('#enter'); if (!window.supabase) return; err.textContent = ''; b.disabled = true; b.textContent = t('signingIn');
  try { await window.Cloud.signIn(f.email.value, f.password.value); await gate.check(); } catch (x) { err.textContent = x.message === 'Wrong email or password' ? t('badLogin') : why(x, navigator.onLine) === 'net' ? t('noNet') : t('loginFail', { m: x.message || '?' }); } finally { b.disabled = false; b.textContent = t('signIn'); }
};
document.addEventListener('pointerover', e => { const p = e.target.closest?.('.pick'); if (p) globe?.look(p.classList.contains('land') && globe.pins.length > 1 ? 1 : 0); });

/* ---------- start ---------- */
words(); paint(); discover(); listApps(); try { globe = new Globe($('#globe'), { reduced: calm }); showDay(); } catch (e) { $('#earth').hidden = true; }
document.fonts?.ready.then(() => globe?.wake());
async function open() {
  if (!window.supabase || !window.Cloud) { state = { phase: 'out' }; paint(); $('#err').textContent = t('noLib'); $('#enter').disabled = true; return; }
  const c = await window.Cloud.client(), token = { has: () => { try { return !!localStorage.getItem(TOKEN); } catch (e) { return false; } }, who: () => { try { return JSON.parse(localStorage.getItem(TOKEN)).user.id; } catch (e) { return null; } }, drop: () => { try { localStorage.removeItem(TOKEN); } catch (e) { /* nothing kept */ } } };
  gate = createGate({ auth: c.auth, read: uid => readRows(c, uid), token, online: () => navigator.onLine, signOut: () => window.Cloud.signOut(), onState });
  c.auth.onAuthStateChange((name, session) => { setTimeout(() => gate.event(name, session), 0); });           // never inside the library's own turn
  await gate.check();
}
open();

addEventListener('online', () => gate?.connection(true)); addEventListener('offline', () => gate?.connection(false));
addEventListener('storage', e => { if (e.key !== TOKEN && e.key !== null) return; if (e.newValue && state.phase === 'out') gate?.check(); else gate?.glance(); });
/* left for another app and come back: the figures are taken off the page on the way out, and put back only if the session is still there */
addEventListener('pagehide', () => { put($('#me'), ''); gate?.away(); }); addEventListener('pageshow', e => { if (!e.persisted) return; showList(false); gate?.glance(); paint(); gate?.refresh(); });
let last = Date.now(); document.addEventListener('visibilitychange', () => { if (document.hidden) return; gate?.glance(); paint(); discover(); if (Date.now() - last > 6e4) { last = Date.now(); state.phase === 'unsure' ? gate?.check() : gate?.refresh(); } });
setInterval(() => { if (document.hidden) return; paint(); if (state.phase === 'unsure') gate?.check(); else if (state.phase === 'in' && (state.offline || state.trouble)) gate?.refresh(); }, 3e4);

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').catch(() => { });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) return; $('#update').hidden = false; $('#update button').onclick = () => location.reload(); });
}
