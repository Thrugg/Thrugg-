/* Écurie — the interface: Analyse (search, the report and its moves), Garage (saved cars, compare), My car, Profile.
   Look (Dec 2026): a carbon showroom for the car, a rev counter for the Écurie score, signal orange for what to do. */
import * as E from './engine.js';
import { moves as movesOf } from './moves.js';
import { carSVG } from './art.js';
import { ring, valueChart, tenBar, tone, gauge, priceBar, donut } from './charts.js';
import { S, save, saveUi, uid, blankQ, finances, readSafetyNet, readGrandTour, readSeuil, readLadder, exportBackup, importBackup, reset, setInbox } from './store.js';

const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const eur = v => v == null || !isFinite(v) ? '–' : (v < 0 ? '−' : '') + '€' + Math.abs(Math.round(v)).toLocaleString('en-GB');
const eurK = v => !isFinite(v) ? '–' : Math.abs(v) >= 100000 ? (v < 0 ? '−' : '') + '€' + Math.round(Math.abs(v) / 1000) + 'k' : Math.abs(v) >= 10000 ? (v < 0 ? '−' : '') + '€' + (Math.round(Math.abs(v) / 100) / 10).toLocaleString('en-GB') + 'k' : eur(v);
const kmf = v => Math.round(v).toLocaleString('en-GB') + ' km';
const n1 = v => (Math.round(v * 10) / 10).toLocaleString('en-GB');
const pct = v => Math.round(v * 100) + ' %';
const when = y => { if (y < 0.08) return 'now'; if (y < 0.96) { const m = Math.max(1, Math.round(y * 12)); return `in ${m} month${m === 1 ? '' : 's'}`; } const h = Math.round(y * 2) / 2; return `in ${n1(h)} year${h === 1 ? '' : 's'}`; };
const today = () => new Date().toISOString().slice(0, 10);
const CUR_YEAR = new Date().getFullYear();
/* **x** in a sentence becomes a highlighted figure */
const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b class="hi">$1</b>');
const P = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  analyse: P('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>'),
  garage: P('<path d="M3 10.5 12 4l9 6.5V20H3z"/><path d="M7 20v-6h10v6M7 17h10"/>'),
  mine: P('<path d="M4 15.5 6.2 10h11.6l2.2 5.5V19H4z"/><path d="M4 15.5h16"/><circle cx="8" cy="17.3" r=".9"/><circle cx="16" cy="17.3" r=".9"/><path d="M8 10l1.2-3h5.6L16 10"/>'),
  profile: P('<circle cx="12" cy="8" r="3.6"/><path d="M5 20c1-4 4-5.5 7-5.5s6 1.5 7 5.5"/>'),
  camera: P('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
  tag: P('<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.4"/>'),
  alert: P('<path d="M12 4 2.8 20h18.4z"/><path d="M12 10v4.5M12 17.4v.1"/>'),
  bank: P('<path d="M3 9.5 12 4l9 5.5M5 10v8M9.6 10v8M14.4 10v8M19 10v8M3 20h18"/>'),
  calendar: P('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>'),
  coins: P('<ellipse cx="9" cy="7" rx="5" ry="2.4"/><path d="M4 7v4c0 1.3 2.2 2.4 5 2.4s5-1.1 5-2.4V7"/><path d="M10 15.5c.8 1 2.6 1.5 5 1.5 2.8 0 5-1.1 5-2.4v-4c0-1.3-2.2-2.4-5-2.4"/>'),
  shield: P('<path d="M12 3.5 5 6v5.5c0 4.3 3 7.6 7 9 4-1.4 7-4.7 7-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>'),
  flag: P('<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>'),
  clock: P('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  gauge: P('<path d="M4.2 17a8.5 8.5 0 1 1 15.6 0"/><path d="m12 13 4-4"/><circle cx="12" cy="13" r="1.3"/>'),
  swap: P('<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>'),
  plus: P('<path d="M12 5v14M5 12h14"/>'),
  edit: P('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>'),
  arrow: P('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  spark: P('<path d="M12 3.5 13.8 9l5.7 1.8-5.7 1.9L12 18.5l-1.8-5.8L4.5 10.8 10.2 9z"/>'),
  heart: P('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
  check: P('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  wallet: P('<rect x="3.5" y="6" width="17" height="13" rx="2.5"/><path d="M3.5 10h17M16 14.5h1.5"/>'),
  road: P('<path d="M8 3 4 21M16 3l4 18M12 4v3M12 10.5v3M12 17v3"/>'),
  wrench: P('<path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5a4 4 0 0 1-2-2z"/>'),
  list: P('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r=".8"/><circle cx="4.5" cy="12" r=".8"/><circle cx="4.5" cy="18" r=".8"/>'),
  sliders: P('<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'),
  cloud: P('<path d="M7.5 18.5h9.5a4 4 0 0 0 .6-8 5.5 5.5 0 0 0-10.6 1.6A3.3 3.3 0 0 0 7.5 18.5z"/>'),
  euro: P('<path d="M17 6.5a6.5 6.5 0 1 0 0 11M4.5 10.5h9M4.5 13.5h8"/>'),
  trend: P('<path d="M4 7l6 6 4-4 6 6"/><path d="M20 10v5h-5"/>'),
  close: P('<path d="M6 6l12 12M18 6 6 18"/>')
};
const ic = k => ICON[k] || '';
const TABS = [['analyse', 'Analyse'], ['garage', 'Garage'], ['mine', 'My car'], ['profile', 'Profile']];
/* three cars to try from the welcome screen: an everyday hot hatch, a fast saloon, a sports car */
const TRY = [['vw-golf-gti-mk8', 2022, 45000, 'Golf GTI'], ['bmw-m340i-g20', 2022, 40000, 'BMW M340i'], ['porsche-911-carrera-s-9921', 2020, 35000, '911 Carrera S']];

let CARS = [], META = null;
export function setData(cars, meta) { CARS = cars || []; META = meta || null; }
/* cars to match against: the checked list and researched ones; estimates are rebuilt each time */
const allCars = () => [...CARS, ...Object.values(S.lookups || {}).filter(c => c.status !== 'estimated')];
const byId = id => (S.lookups || {})[id] || CARS.find(c => c.id === id) || null;
const nameOf = c => `${c.make} ${c.model}`;
const fullName = c => `${c.make} ${c.model}${c.gen && c.gen !== '—' ? ` (${c.gen})` : ''}`;
const num = v => v === '' || v == null || !isFinite(Number(v)) ? null : Number(v);
/* the typed car as the engine reads it */
const qOf = q => ({ year: num(q.year), km: Math.max(0, num(q.km) || 0), ps: num(q.ps), price: num(q.price), options: q.options || [] });
const carIn = q => ({ name: q.name, year: num(q.year), ps: num(q.ps), km: num(q.km), options: (q.options || []).map(id => E.OPT[id] ? E.OPT[id].label : id), extras: q.extras || '' });
const keyOf = q => `${q.carId}|${num(q.year)}|${num(q.km)}|${num(q.price) || 0}`;
const entryOf = q => S.garage.find(g => keyOf(g.q) === keyOf(q)) || null;
const liveKey = q => `${q.carId}|${num(q.year)}|${Math.round((num(q.km) || 0) / 10000)}`;
const liveOf = q => { const l = (S.live || {})[liveKey(q)]; return l && (Date.now() - new Date(l.at).getTime()) < 30 * 864e5 ? l : null; };

const ui = { session: null, busy: false, busyMsg: '', err: '', note: '', choice: null, ticks: {}, delSure: null, sugg: [], suggOn: -1, finEdit: false, formOpen: false, mvAll: false, undo: null, mv: [] };
export async function refreshSession() {
  if (!window.Cloud || !window.Cloud.configured()) return;
  try { const s = await window.Cloud.session(); const e = s ? s.user.email : null; if (e !== ui.session) { ui.session = e; if (S.ui.tab === 'profile') render(); } } catch (e) { }
}

/* ---------- shell ---------- */
export function render() {
  const tab = TABS.some(t => t[0] === S.ui.tab) ? S.ui.tab : 'analyse';
  $('#tabs').innerHTML = `<div class="tabbar">${TABS.map(([k, l]) => `<button data-act="tab" data-tab="${k}" ${k === tab ? 'aria-current="page"' : ''}>${ic(k)}<span>${l}</span>${k === 'garage' && S.garage.length ? `<em>${S.garage.length}</em>` : ''}</button>`).join('')}</div>`;
  const m = $('#main'); m.dataset.tab = tab;
  m.innerHTML = tab === 'analyse' ? viewAnalyse() : tab === 'garage' ? viewGarage() : tab === 'mine' ? viewMine() : viewProfile();
}
export function toast(msg, undo) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button data-act="undo">Undo</button>' : ''}`; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), undo ? 6500 : 3200);
}
function sheet(html) { const d = $('#sheet'); d.innerHTML = `<div class="sheet-in">${html}</div>`; if (!d.open) d.showModal(); }
const closeSheet = () => { const d = $('#sheet'); if (d.open) d.close(); };
const head = (k, h, sub, icon) => `<div class="shd">${icon ? `<span class="shi">${ic(icon)}</span>` : ''}<div><p class="kick">${esc(k)}</p><h2>${esc(h)}</h2>${sub ? `<p class="ssub">${sub}</p>` : ''}</div></div>`;
/* a car on the showroom floor, with its reflection */
const stage = (c, cls = '') => `<div class="stage ${cls}"><div class="spot" aria-hidden="true"></div><div class="carw">${carSVG(c, { shadow: false })}</div><div class="refl" aria-hidden="true">${carSVG(c, { shadow: false })}</div></div>`;
const plate = (y, km) => `<div class="plate" aria-label="Model year and mileage"><span class="eu"><i>★</i>D</span><span class="pt">${y} · ${Math.round(km / 1000)}k km</span></div>`;

/* ---------- Analyse ---------- */
const field = (k, label, v, o = {}) => `<div class="field"><label for="q-${k}">${label}</label><span class="box"><input id="q-${k}" data-q="${k}" type="number" inputmode="${o.dec ? 'decimal' : 'numeric'}" min="${o.min ?? 0}" ${o.max ? `max="${o.max}"` : ''} step="${o.step || 1}" value="${v ?? ''}" placeholder="${esc(o.ph || '')}">${o.unit ? `<i>${o.unit}</i>` : ''}</span></div>`;
const chip = (o, on) => `<button type="button" class="chip" data-act="opt" data-id="${o.id}" aria-pressed="${on}">${esc(o.label)}</button>`;
function searchCard() {
  const q = S.q, on = new Set(q.options);
  return `<section class="card search rise" id="search">
<div class="shead">${head('Analyse a car', 'Which car?', '', 'analyse')}${q.carId ? `<button class="iconbtn" data-act="editq" aria-label="Close the form">${ic('close')}</button>` : ''}</div>
<div class="field wide sbox"><label for="q-name">Make and model</label><span class="box big">${ic('analyse')}<input id="q-name" data-q="name" type="text" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="e.g. BMW M550i xDrive, Golf GTI, 911 Carrera S" value="${esc(q.name)}" role="combobox" aria-expanded="false" aria-controls="sugg"></span><div id="sugg" class="sugg" role="listbox" hidden></div></div>
<div class="g4">${field('year', 'Model year', q.year, { min: 1990, max: CUR_YEAR + 1, ph: String(CUR_YEAR - 4) })}${field('km', 'Mileage', q.km, { unit: 'km', step: 1000, ph: 'e.g. 60000' })}${field('ps', 'Power', q.ps, { unit: 'PS', ph: 'e.g. 300' })}${field('price', 'Asking price', q.price, { unit: '€', step: 500, ph: 'optional' })}</div>
<div class="g2"><div class="field"><label for="q-fuel">Fuel</label><span class="box"><select id="q-fuel" data-q="fuel">${[['', 'From the name'], ['petrol', 'Petrol'], ['diesel', 'Diesel'], ['hybrid', 'Hybrid'], ['phev', 'Plug-in hybrid'], ['ev', 'Electric']].map(([v, l]) => `<option value="${v}" ${q.fuel === v ? 'selected' : ''}>${l}</option>`).join('')}</select></span></div><div class="field"><label for="q-body">Body</label><span class="box"><select id="q-body" data-q="body">${[['', 'From the name'], ['hatch', 'Hatchback'], ['sedan', 'Saloon'], ['wagon', 'Estate'], ['suv', 'SUV'], ['coupe', 'Coupé'], ['roadster', 'Convertible'], ['van', 'MPV or van']].map(([v, l]) => `<option value="${v}" ${q.body === v ? 'selected' : ''}>${l}</option>`).join('')}</select></span></div></div>
<details class="opts" ${q.options.length || q.extras ? 'open' : ''}><summary><span class="sml">${ic('sliders')}Options and condition</span> <span class="cnt">${q.options.length ? `${q.options.length} chosen` : 'optional'}</span></summary>
<div class="chips">${E.OPTIONS.filter(o => !o.cond).map(o => chip(o, on.has(o.id))).join('')}</div>
<div class="sublbl">Condition</div><div class="chips">${E.OPTIONS.filter(o => o.cond).map(o => chip(o, on.has(o.id))).join('')}</div>
<div class="field wide"><label for="q-extras">Other equipment</label><span class="box"><input id="q-extras" data-q="extras" type="text" maxlength="300" value="${esc(q.extras)}" placeholder="e.g. Bowers &amp; Wilkins, soft-close doors"></span></div></details>
<div class="row"><button class="btn pri" data-act="analyse">${ic('gauge')}Analyse</button><button class="btn" data-act="ad">${ic('camera')}<span>Read an ad screenshot</span></button><input type="file" id="adfile" accept="image/*" hidden>${q.carId || q.name ? '<button class="link" data-act="newq">New search</button>' : ''}</div>
<div id="status" class="status" aria-live="polite">${statusHtml()}</div>
</section>`;
}
/* the typed car in one line, above the report: tap to change it */
function qbar() {
  const q = S.q, c = byId(q.carId);
  const bits = [c ? nameOf(c) : q.name, q.year, num(q.km) != null ? `${Math.round(num(q.km) / 1000)}k km` : '', num(q.price) ? eur(num(q.price)) : ''].filter(Boolean);
  return `<div class="qbar rise"><button class="qb" data-act="editq" aria-expanded="${ui.formOpen}">${ic('analyse')}<span>${esc(bits.join(' · '))}</span><em>${ic('edit')}Edit</em></button><button class="iconbtn" data-act="newq" aria-label="New search">${ic('plus')}</button></div>`;
}
function welcome() {
  const demo = { art: 'coupe', color: '#ff5b14', ps: 450, cls: 'sports', body: 'coupe' };
  const tries = TRY.filter(t => CARS.some(c => c.id === t[0]));
  return `<section class="hero welcome rise"><p class="eyebrow">${ic('gauge')}Car analyst · Germany</p>
<h1 class="wh">Any car, the whole truth.</h1><p class="wsub">What it is worth at its mileage, what it really costs you a month, whether your finances carry it, and the moves that make it a better deal.</p>
${stage(demo, 'big')}
${tries.length ? `<p class="trylbl">Try one</p><div class="tries">${tries.map(t => `<button class="trychip" data-act="try" data-id="${t[0]}" data-y="${t[1]}" data-km="${t[2]}">${esc(t[3])}<small>${t[1]} · ${t[2] / 1000}k km</small></button>`).join('')}</div>` : ''}
<p class="wfoot">${CARS.length} cars in the checked list · anything else is estimated, or researched by your Claude app</p></section>`;
}
function viewAnalyse() {
  const q = S.q;
  if (!q.carId) return `<div class="agrid"><div class="a-hero">${welcome()}</div><div class="a-form">${searchCard()}</div></div>`;
  return qbar() + (ui.formOpen ? searchCard() : '') + `<div id="report" class="report">${reportHtml()}</div>`;
}
function statusHtml() {
  if (ui.busy) return `<div class="busy"><span class="spin" aria-hidden="true"></span><span>${esc(ui.busyMsg)}</span></div>`;
  if (ui.err) return `<p class="err">${esc(ui.err)}</p>`;
  if (ui.choice) {
    const ms = ui.choice, q = S.q;
    const why = !ms.length ? 'Nothing in Écurie’s checked list matches that name.' : ms[0].words < 0.99 ? 'Écurie’s checked list has no car with exactly that name.' : 'The closest cars in the checked list differ in year or power.';
    return `<div class="choice"><p><b>Not an exact match.</b> ${esc(why)}</p>
${ms.length ? `<div class="alts">${ms.slice(0, 4).map(m => `<button class="alt" data-act="use" data-id="${esc(m.car.id)}"><span>${esc(fullName(m.car))}</span><small>${m.car.years[0]}–${m.car.onSale ? 'today' : m.car.years[1]} · ${m.car.ps} PS${!m.yearOk ? ' · other years' : ''}${!m.psOk && num(q.ps) ? ' · other power' : ''}</small></button>`).join('')}</div>` : ''}
<div class="row"><button class="btn pri" data-act="research">Research it now in Claude</button><button class="btn" data-act="weekly">Add to the weekly list</button></div></div>`;
  }
  if (ui.note) return `<p class="note ok">${esc(ui.note)}${ui.adFallback ? ' <button class="link" data-act="adclaude">Read it with Claude instead</button>' : ''}</p>`;
  return '';
}
const renderStatus = () => { const el = $('#status'); if (el) el.innerHTML = statusHtml(); };
const renderReport = () => { const el = $('#report'); if (el) el.innerHTML = reportHtml(); else render(); };
/* suggestions under the name field, from the checked list and earlier research */
function suggest(text) {
  const box = $('#sugg'), inp = $('#q-name'); if (!box) return;
  const ms = text.trim().length >= 2 ? E.match(allCars(), { name: text }).filter(m => m.words >= 0.5).slice(0, 6) : [];
  ui.sugg = ms; ui.suggOn = -1;
  box.hidden = !ms.length; inp.setAttribute('aria-expanded', String(!!ms.length));
  box.innerHTML = ms.map((m, i) => `<button type="button" role="option" data-act="sugg" data-i="${i}">${carSVG(m.car, { shadow: false })}<span><b>${esc(nameOf(m.car))}</b><small>${esc(m.car.gen && m.car.gen !== '—' ? m.car.gen + ' · ' : '')}${m.car.years[0]}–${m.car.onSale ? 'today' : m.car.years[1]} · ${m.car.ps} PS${m.car.status === 'researched' ? ' · researched' : ''}</small></span></button>`).join('');
}
function pickSugg(i) {
  const m = ui.sugg[i]; if (!m) return;
  const c = m.car, q = S.q;
  /* the name and, when empty, a year this variant was built; the power stays as typed so a later year can match a sibling */
  q.name = nameOf(c);
  if (!num(q.year)) q.year = c.onSale ? Math.min(CUR_YEAR, c.years[1]) : c.years[1];
  q.carId = null; ui.sugg = []; save(); render();
  const k = $('#q-km'); if (k && !num(q.km)) k.focus();
}

function fail(msg) { ui.err = msg; ui.choice = null; renderStatus(); }
function analyse() {
  const q = S.q; ui.err = ''; ui.note = ''; ui.choice = null;
  if (!q.name.trim()) return fail('Type the make and model.');
  if (!(num(q.year) >= 1990 && num(q.year) <= CUR_YEAR + 1)) return fail('Add the model year.');
  if (num(q.km) == null) return fail('Add the mileage (0 for a new car).');
  const ms = E.match(allCars(), { name: q.name, year: num(q.year), ps: num(q.ps) });
  if (ms.length && E.sure(ms[0])) return use(ms[0].car.id);
  /* not in the list: estimate it from make, power, year, fuel and body, so every car gets a report */
  const c = E.estimateCar({ name: q.name, year: num(q.year), ps: num(q.ps), fuel: q.fuel, body: q.body });
  pruneEstimates(c.id); S.lookups[c.id] = c; use(c.id);
  if (!num(q.ps)) { ui.note = 'Estimated with a typical power for this make: add the power (PS) for a closer estimate.'; renderStatus(); }
}
/* estimates are cheap to rebuild: keep only those the Analyse tab, the garage or my car still use */
function pruneEstimates(keep) {
  const used = new Set([keep, S.q.carId, ...S.garage.map(g => g.q.carId)]);
  for (const [id, c] of Object.entries(S.lookups || {})) if (c.status === 'estimated' && !used.has(id)) delete S.lookups[id];
}
function use(id) {
  S.q.carId = id; ui.formOpen = false; ui.mvAll = false; ui.choice = null; ui.err = ''; ui.ticks = {};
  const c = byId(id);
  ui.note = c && num(S.q.ps) && Math.abs(num(S.q.ps) - c.ps) / c.ps > 0.08 ? `Analysed as the ${c.ps} PS version, the closest in the list. Research the exact car with Claude for a ${num(S.q.ps)} PS record.` : '';
  save(); render();
  window.scrollTo(0, 0);
}
async function research() {
  if (!window.Ask) return fail('Asking Claude is not available here.');
  ui.busy = true; ui.err = ''; ui.choice = null; ui.busyMsg = `Waiting for Claude’s answer about the ${S.q.name} (${S.q.year})…`; renderStatus();
  try {
    const j = await window.Ask.run('car_lookup', { car: carIn(S.q) }, { title: `Research the ${S.q.name} (${S.q.year})` });
    if (!j || !j.found) ui.err = `Claude found no such car${j && j.note ? ': ' + j.note : '.'}`;
    else {
      const c = E.fromLookup(j, qOf(S.q)); if (!E.validCar(c)) throw new Error('Claude’s answer could not be used. Try again.');
      S.lookups[c.id] = c; S.q.carId = c.id; ui.note = c.note || ''; save();
    }
  } catch (e) { if (e.code !== 'cancelled') ui.err = e.message || 'Claude’s answer could not be used.'; }
  ui.busy = false; render();
}
/* the weekly list: one line for data/requests.md, which a weekly task researches into the checked list */
const REQUESTS_EDIT = 'https://github.com/Thrugg/Thrugg-/edit/main/ecurie/data/requests.md';
function weeklySheet() {
  const q = S.q, line = `- [ ] ${q.name.trim()}${num(q.year) ? `, ${num(q.year)}` : ''}${num(q.ps) ? `, ${num(q.ps)} PS` : ''} (asked on ${today()})`;
  sheet(`<div class="sheet-head"><h2>Add to the weekly list</h2><button class="x" data-act="close" aria-label="Close">×</button></div>
<p>Every Wednesday evening, the cars on this list are researched and added to Écurie’s checked list, on all your devices.</p>
<pre class="reqline">${esc(line)}</pre>
<ol class="steps"><li>Copy the line.</li><li>Open the list on GitHub (signed in) and paste it under <b>Waiting</b>.</li><li>Press <b>Commit changes</b>.</li></ol>
<div class="row"><button class="btn" data-act="reqcopy">Copy the line</button><a class="btn pri" data-act="reqopen" href="${REQUESTS_EDIT}" target="_blank" rel="noopener">Open the list</a></div>`);
  ui.reqLine = line;
}
async function copyText(t) { try { await navigator.clipboard.writeText(t); toast('Copied. Paste it under “Waiting”.'); } catch (e) { toast('Select the line and copy it.'); } }
/* an advert, read on the phone: text recognition, then the facts into the form; analysed straight away when enough was found */
const FIELD_LABEL = { name: 'make and model', year: 'year', ps: 'power', km: 'mileage', price: 'price' };
async function readAd(file) {
  ui.busy = true; ui.err = ''; ui.note = ''; ui.choice = null; ui.adFallback = false; ui.busyMsg = 'Reading the ad on your phone…'; renderStatus();
  let go = false;
  try {
    const { readAdImage } = await import('./adread.js');
    const r = await readAdImage(file, msg => { ui.busyMsg = msg; renderStatus(); });
    if (!r.found.length) { ui.err = 'No car details found in that picture. Use a screenshot that shows the title, the price and the key facts (mileage, first registration, power).'; ui.adFallback = true; ui.note = ' '; }
    else {
      const q = S.q;
      Object.assign(q, { name: r.name || q.name, year: r.year || q.year, ps: r.ps || q.ps, km: r.km ?? q.km, price: r.price || q.price, fuel: r.fuel || q.fuel, options: [...new Set([...(q.options || []), ...r.options])].filter(id => E.OPT[id]), carId: null });
      const miss = Object.keys(FIELD_LABEL).filter(k => !r.found.includes(k)).map(k => FIELD_LABEL[k]);
      ui.note = `Read from the ad: ${r.found.map(k => FIELD_LABEL[k]).join(', ')}${r.options.length ? ` and ${r.options.length} item${r.options.length === 1 ? '' : 's'} of equipment` : ''}.${miss.length ? ` Not found: ${miss.join(', ')}; fill ${miss.length === 1 ? 'it' : 'them'} in.` : ''} Check the fields.`;
      ui.adFallback = miss.length > 0; save();
      go = !!(q.name && num(q.year) && num(q.km) != null);
    }
  } catch (e) { ui.err = e.message || 'The ad could not be read.'; ui.adFallback = true; }
  ui.busy = false; render();
  if (go) { const note = ui.note, fb = ui.adFallback; analyse(); ui.note = ui.note || note; ui.adFallback = fb; renderStatus(); }
}
/* the same, through Claude, when the phone could not read everything */
async function readAdClaude() {
  if (!window.Ask) return fail('Asking Claude is not available here.');
  ui.busy = true; ui.err = ''; ui.note = ''; ui.choice = null; ui.busyMsg = 'Waiting for Claude to read the ad…'; renderStatus();
  try {
    const r = await window.Ask.run('car_ad_read', {}, { title: 'Read an ad screenshot' });
    if (!r || !r.readable) ui.err = 'Claude could not find a car advert in that picture. Try a sharper screenshot that shows the title, the price and the key facts.';
    else {
      const q = S.q, y = r.year || (r.first_reg ? Number(String(r.first_reg).slice(0, 4)) : null);
      Object.assign(q, { name: r.name || q.name, year: y || q.year, ps: r.ps || q.ps, km: r.km ?? q.km, price: r.price || q.price, options: [...new Set([...(q.options || []), ...(r.option_ids || [])])].filter(id => E.OPT[id]), extras: (r.extras || []).join(', ').slice(0, 300) || q.extras, carId: null });
      ui.note = `Filled in from the ad${r.seller && r.seller !== 'unknown' ? ` (${r.seller} seller${r.location ? ', ' + r.location : ''})` : ''}. Check the fields, then Analyse.${r.accident_free === false ? ' The ad mentions accident damage.' : ''}`;
      save();
    }
  } catch (e) { if (e.code !== 'cancelled') ui.err = e.message || 'Claude’s answer could not be used.'; }
  ui.busy = false; render();
}
async function checkLive() {
  const q = S.q, c = byId(q.carId); if (!c || !window.Ask) return;
  try {
    const r = await window.Ask.run('car_market', { car: carIn(q), variant: `${fullName(c)}, ${c.ps} PS` }, { title: 'Check live ads' });
    S.live = S.live || {}; S.live[liveKey(q)] = { ...r, at: today() }; save(); renderReport();
  } catch (e) { if (e.code !== 'cancelled') toast(e.message || 'Claude’s answer could not be used.'); }
}

/* ---------- the report ---------- */
function compute(c, q) {
  const fin = finances(), now = E.nowYear(), live = liveOf(S.q);
  const sc = E.scores(c, q, S.prof, META, fin, now), pc = E.priceCheck(c, q, now, live);
  return { fin, now, live, sc, pc, m: sc.m, cv: sc.m.curve, due: sc.m.due, fit: E.fit(c, q, S.prof), check: E.checklist(c, q) };
}
const pill = (t, txt) => `<span class="pill ${t}">${esc(txt)}</span>`;
const sourceTag = c => c.status === 'estimated' ? `<span class="tag est">Estimated</span>` : c.status === 'researched' ? `<span class="tag ai">Researched by Claude ${esc(c.checked || '')}</span>` : `<span class="tag ok">Checked list${c.checked ? ' · ' + esc(c.checked) : ''}</span>`;
const VERDICT = { covered: ['good', 'Fully covered'], stretch: ['warn', 'Covered, but it stretches'], not: ['bad', 'Not covered'] };
const PRICEV = { low: ['good', 'Below the fair range'], good: ['good', 'A good price'], fair: ['ok', 'A fair price'], high: ['warn', 'On the high side'], over: ['bad', 'Overpriced'] };
const overallWord = s => s == null ? 'Add your figures' : s >= 75 ? 'A strong choice for you' : s >= 60 ? 'A good fit, with trade-offs' : s >= 45 ? 'Mixed: read the moves' : 'A hard case for you';

function reportHtml() {
  const q0 = S.q, c = byId(q0.carId);
  if (!c) return `<section class="card"><p>This car’s record is missing on this device. Analyse it again.</p></section>`;
  const q = qOf(q0), x = compute(c, q), g = entryOf(q0);
  let mv = []; try { mv = movesOf(c, q, S.prof, META, x.fin, x.now, allCars()); } catch (e) { console.error(e); }
  ui.mv = mv;
  return `<div class="rgrid"><div class="g-hero">${hero(c, q, x, g, mv)}${c.status === 'estimated' ? estimBox(c, q) : ''}</div>
<div class="g-main">${movesHtml(c, q, x, mv)}${scoresCard(c, q, x)}</div></div>
<div class="dgrid">${cover(c, q, x)}${priceCard(c, q, x)}${valueCard(c, q, x)}${costCard(c, q, x)}${dueCard(c, q, x)}${fitCard(c, q, x)}${tripsCard(c, q, x)}${checkCard(c, q, x, g)}${specCard(c, q, x)}</div>`;
}
const reasonOf = {
  burden: x => { const b = x.sc.detail.burden; return !b ? 'Needs your figures: open Safety Net Score or fill in Profile.' : b.verdict === 'covered' ? `Fully covered: ${eur(b.cashM)} a month is ${pct(b.share)} of what is left after essentials.` : b.verdict === 'stretch' ? `It stretches: ${eur(b.cashM)} a month, ${pct(b.share)} of what is left after essentials.` : `Not covered: ${eur(b.cashM)} a month against ${eur(b.room)} left after essentials.`; },
  awe: (x, c) => c.wowNote || `${c.wow} out of 10 for public reaction.`,
  fun: (x, c) => { const f = x.sc.detail.fun; return `${n1(f.ratio)} kg per PS · ${c.drive}${c.gearbox ? ' · ' + c.gearbox : ''}`; },
  rel: (x, c) => { const r = x.sc.detail.rel; return `${r.base} of 5 on TÜV and ADAC records${r.kmPen ? `, −${r.kmPen} for the mileage` : ''}${r.agePen ? `, −${r.agePen} for the age` : ''}.`; }
};
/* an estimated car: say so, offer close cars from the checked list, and the ways to precise figures */
function estimBox(c, q) {
  const alts = E.match(allCars(), { name: S.q.name, year: q.year }).filter(m => m.words >= 0.99).slice(0, 3);
  return `<div class="estim rise"><p><b>Estimated.</b> Not in Écurie’s checked list yet, so prices, costs and scores come from ${esc(c.make)}’s price level and reliability, the power, year, fuel (${esc(c.fuel === 'ev' ? 'electric' : c.fuel)}) and body (${esc({ hatch: 'hatchback', sedan: 'saloon', wagon: 'estate', suv: 'SUV', coupe: 'coupé', roadster: 'convertible' }[c.body] || c.body)}): usually within 15 to 20 %. Fix the fuel or body if they are wrong.</p>
${alts.length ? `<p class="note">Same name in the checked list:</p><div class="alts">${alts.map(m => `<button class="alt" data-act="use" data-id="${esc(m.car.id)}"><span>${esc(fullName(m.car))}</span><small>${m.car.years[0]}–${m.car.onSale ? 'today' : m.car.years[1]} · ${m.car.ps} PS</small></button>`).join('')}</div>` : ''}
<div class="row"><button class="btn sm" data-act="research">${ic('spark')}Research it in Claude</button><button class="btn sm ghost" data-act="weekly">Add to the weekly list</button></div></div>`;
}
/* the dark showroom card: the car, the rev counter, the verdict and three figures */
function hero(c, q, x, g, mv) {
  const s = x.sc, b = s.detail.burden, saved = !!g, mine = S.mine && g && S.mine.gid === g.id, p = x.pc;
  const v = b ? VERDICT[b.verdict] : null, pv = p.asking ? PRICEV[p.verdict] : null;
  const line = [b ? `${v[1]}: ${eur(b.cashM)} a month.` : `${eur(x.m.cashM)} a month leaves your account.`, pv ? `The asking price is ${p.verdict === 'over' ? 'overpriced' : p.verdict === 'high' ? 'on the high side' : p.verdict === 'fair' ? 'fair' : p.verdict === 'good' ? 'a good price' : 'below the fair range'}.` : ''].join(' ');
  const top = mv.find(m => m.patch || m.use);
  return `<section class="hero rep rise">
<div class="h-top"><div class="h-id"><p class="h-make">${esc(c.make)}</p><h1 class="h-model${c.model.length > 14 ? ' long' : c.model.length > 10 ? ' mid' : ''}">${esc(c.model)}</h1><p class="h-sub">${esc([c.variant, c.gen !== '—' ? c.gen : '', `${c.ps}\u00a0PS`].filter(Boolean).join(' · '))}</p></div>${plate(q.year, q.km)}</div>
${stage(c)}
<div class="h-score"><div class="gwrap">${gauge(s.overall, { unit: 'Écurie score', label: 'Écurie score' })}</div>
<div class="h-verdict"><span class="vchip t-${tone(s.overall)}"><i></i>${esc(overallWord(s.overall))}</span><p class="h-line">${esc(line)}</p><p class="h-src">${sourceTag(c)}</p></div></div>
<div class="stats">
<div class="stat"><span class="sl">Fair price</span><b class="sv">${eurK(p.fair)}</b><span class="ss">${pv ? `<i class="dot t-${pv[0]}"></i>${esc(pv[1])}` : `${eurK(p.lo)} – ${eurK(p.hi)}`}</span></div>
<div class="stat"><span class="sl">From your account</span><b class="sv">${eur(x.m.cashM)}</b><span class="ss">${b ? `<i class="dot t-${v[0]}"></i>${esc(v[1].split(',')[0])}` : 'a month'}</span></div>
<div class="stat"><span class="sl">In ${x.cv.hold} years</span><b class="sv">${eurK(x.cv.vEnd)}</b><span class="ss">−${eurK(x.cv.loss)} in value</span></div></div>
<div class="ctas">${top ? `<button class="btn glow" data-act="move" data-i="${mv.indexOf(top)}">${ic(top.icon)}${esc(btnOf(top))}</button>` : ''}<button class="btn ghost${saved ? ' on' : ''}" data-act="save" ${saved ? 'disabled' : ''}>${ic(saved ? 'check' : 'garage')}${saved ? 'In your Garage' : 'Save'}</button><button class="btn ghost${mine ? ' on' : ''}" data-act="mine">${ic(mine ? 'check' : 'mine')}${mine ? 'Your car' : 'My car'}</button></div>
${c.note ? `<p class="h-note">${esc(c.note)}</p>` : ''}</section>`;
}

/* ---------- moves: the words for each one ---------- */
const MV = {
  offer: n => [`Offer **${eur(n.open)}**, settle near **${eur(n.aim)}**`, `The asking price is ${eur(n.over)} above fair for this mileage. Walk away above ${eur(n.walk)}. At ${eur(n.aim)} it takes ${eur(n.saveM)} less a month.`, `See it at ${eur(n.aim)}`],
  cheap: n => [`**${eur(n.under)}** below fair: ask why`, `Cheap cars are often cheap for a reason. Check the service history, accident damage and what falls due soon before you sign.`, 'Go to the test-drive list'],
  loan_term: n => [`A **${n.v}-month** loan makes it fully covered`, `${eur(n.cashM)} a month instead of ${eur(n.was)}, at the price of ${eur(n.interest)} more interest in total.`, `Use ${n.v} months`],
  loan_downPct: n => [`Put **${n.v} %** down: fully covered`, `${eur(n.down)} from your savings, and your safety net stays at Good or better. ${eur(n.cashM)} a month instead of ${eur(n.was)}${n.interest < 0 ? `, and ${eur(-n.interest)} less interest` : ''}.`, `Use ${n.v} % down`],
  loan_balloonPct: n => [`A **${n.v} %** final payment makes it fully covered`, `${eur(n.cashM)} a month instead of ${eur(n.was)}; the car should still be worth more than the final payment when it falls due.`, `Use ${n.v} %`],
  older: n => [`A **${n.year}** one is fully covered`, `Same model, one or more years older, about ${kmf(n.km)}: about ${eur(n.price)}, and ${eur(n.cashM)} a month instead of ${eur(n.was)}. Its steepest loss in value is behind it.`, `Analyse a ${n.year}`],
  maxPrice: n => [`Fully covered up to **${eur(n.price)}**`, `At your figures this car fits at ${eur(n.price)} or less, against ${eur(n.now)} now. Negotiate, or look for one with more kilometres.`, `See it at ${eur(n.price)}`],
  outOfReach: n => [`**Out of reach** for now`, `It takes ${eur(n.cashM)} a month against the ${eur(n.room)} left after essentials. No loan setting or older year of this model makes it fully covered.`, ''],
  cash: n => [`Pay cash and save **${eur(n.interest)}** of interest`, `Your savings keep the safety net at Good or better. ${eur(n.cashM)} a month leaves your account instead of ${eur(n.was)}.`, 'Pay cash'],
  loan: n => [`Keep your safety net: **${eur(n.down)}** down, the rest on a loan`, `Paying it all in cash takes your savings below the Good level. With a loan, ${eur(n.cashM)} a month and ${eur(n.interest)} interest in total.`, 'Use a loan'],
  balloon: n => [`The final payment is **${eur(n.gap)}** more than the car`, `When the ${eur(n.balloon)} final payment falls due, the car should be worth about ${eur(n.value)}. A ${n.bp} % final payment closes the gap: ${eur(n.cashM)} a month instead of ${eur(n.wasM)}.`, `Use ${n.bp} %`],
  sweet: n => [`A **${n.year}** loses **${eur(n.save)}** less a month`, `Cars lose most in their first ${n.from} years. The same model at about ${kmf(n.km)} costs about ${eur(n.price)}.`, `Analyse a ${n.year}`],
  hold: n => [`Keep it **${n.hold} years**: **${eur(n.save)}** a month less`, `The yearly loss slows as the car ages, so the true cost of owning it falls to ${eur(n.econ)} a month (loss in value, interest and running costs).`, `Plan ${n.hold} years`],
  step: n => [`Sell before **${Math.round(n.km / 1000)}k km**`, `You reach it in about ${n1(n.years)} years at your pace; buyers pay about ${eur(n.amount)} less past it.`, `Plan ${Math.max(1, Math.floor(n.years))} year${Math.floor(n.years) === 1 ? '' : 's'}`],
  better: n => [`**${n.name}**: ${n.overall} instead of ${n.was}`, `The same kind of car, a ${n.year} at about ${kmf(n.km)} for about ${eur(n.fair)}: ${eur(n.cashM)} a month instead of ${eur(n.wasM)}.`, 'Analyse it'],
  warranty: n => [`Ask for a **warranty**`, `Reliability ${n.rel} out of 100 goes to ${n.to} with a warranty or an approved-used programme: worth asking the seller to include one.`, 'Add a warranty']
};
const wordsOf = m => (MV[m.id] || (() => [m.id, '', '']))(m.n);
const btnOf = m => wordsOf(m)[2] || 'Try it';
function moveCard(m, i) {
  const [t, b, btn] = wordsOf(m);
  const act = m.goto ? `<button class="btn act soft" data-act="goto" data-to="${m.goto}">${esc(btn)}${ic('arrow')}</button>` : btn ? `<button class="btn act" data-act="move" data-i="${i}">${esc(btn)}</button>` : '';
  return `<article class="mv t-${m.tone} rise" style="--d:${Math.min(i, 6)}"><span class="mic">${ic(m.icon)}</span><div class="mvb"><h3>${rich(t)}</h3><p>${esc(b)}</p>${act}</div></article>`;
}
function movesHtml(c, q, x, mv) {
  const noFin = !x.fin;
  const conn = noFin ? `<article class="mv t-info rise"><span class="mic">${ic('wallet')}</span><div class="mvb"><h3>Can you <b class="hi">carry it</b>?</h3><p>Écurie judges every car against your income, essentials and savings. Enter them once in Safety Net Score, or type them in Profile.</p><div class="row"><a class="btn act" href="../safety-net/">Open Safety Net Score</a><button class="btn act soft" data-act="tab" data-tab="profile">Type them here</button></div></div></article>` : '';
  const shown = ui.mvAll ? mv : mv.slice(0, 4);
  const more = mv.length > 4 ? `<button class="btn ghost wide" data-act="mv-all">${ui.mvAll ? 'Show fewer' : `Show ${mv.length - 4} more`}</button>` : '';
  const none = !mv.length ? `<article class="mv t-good"><span class="mic">${ic('check')}</span><div class="mvb"><h3>Nothing to change</h3><p>At this price and your figures, this is about as good a deal as this car gets.</p></div></article>` : '';
  return `<section class="moves" id="moves"><p class="kick">Moves</p><h2 class="sh2">What would make it a better deal</h2><p class="ssub">Worked out on your own figures. One tap tries it; Undo puts it back.</p>${conn}${shown.map((m) => moveCard(m, mv.indexOf(m))).join('')}${none}${more}</section>`;
}
function scoresCard(c, q, x) {
  const s = x.sc;
  return `<section class="card rise" style="--d:2">${head('Four scores', 'How it scores for you', 'Weighted into the Écurie score as set in <button class="link" data-act="tab" data-tab="profile">Profile</button>.', 'gauge')}
<div class="sgrid">${E.SCORE_KEYS.map(k => `<div class="sc t-${tone(s[k])}"><div class="sg">${gauge(s[k], { mini: true, label: E.SCORE_LABEL[k] })}</div><div class="sx"><b>${E.SCORE_LABEL[k]}</b><p>${esc(reasonOf[k](x, c))}</p></div></div>`).join('')}</div></section>`;
}
function cover(c, q, x) {
  const b = x.sc.detail.burden, m = x.m, sn = readSafetyNet(), src = x.fin && x.fin.src === 'sn' ? `From Safety Net Score (${x.fin.country} profile).` : 'From the figures in your Profile.';
  const use = `<div class="use"><label class="field"><span>Your km a year</span><span class="box"><input type="number" inputmode="numeric" step="1000" min="1000" data-p="km" value="${S.prof.km}"><i>km</i></span></label><label class="field"><span>You keep it</span><span class="box"><input type="number" inputmode="numeric" step="1" min="1" max="15" data-p="hold" value="${S.prof.hold}"><i>years</i></span></label>${m.mode === 'loan' ? `<label class="field"><span>Final payment</span><span class="box"><input type="number" inputmode="numeric" step="5" min="0" max="70" data-p="balloonPct" value="${S.prof.balloonPct ?? 30}"><i>%</i></span></label>` : ''}<div class="seg" role="group" aria-label="How you pay"><button data-act="mode" data-m="loan" aria-pressed="${m.mode === 'loan'}">Loan</button><button data-act="mode" data-m="cash" aria-pressed="${m.mode === 'cash'}">Cash</button></div></div>`;
  if (!b) return `<section class="card" id="cover">${head('Is it covered?', 'Connect your finances', '', 'wallet')}${use}<p>Open <a href="../safety-net/">Safety Net Score</a> and enter your figures: Écurie reads them on this device and judges every car against them. Or type them in <button class="link" data-act="tab" data-tab="profile">Profile</button>.</p></section>`;
  const h = VERDICT[b.verdict];
  const lv = b.levels ? `<li>${m.mode === 'cash' ? 'Paying' : 'The down payment of'} ${eur(b.cashOut)} takes your savings from ${eur(b.savings)} to ${eur(b.savingsAfter)}: ${b.afterLv === b.before ? `your safety net stays at <b>${esc(b.afterName)}</b>` : `your safety net goes from <b>${esc(b.beforeName)}</b> to <b>${esc(b.afterName)}</b>`}.</li>` : `<li>${m.mode === 'cash' ? 'Paying' : 'The down payment of'} ${eur(b.cashOut)} takes your savings from ${eur(b.savings)} to ${eur(b.savingsAfter)}.${sn ? '' : ' Open Safety Net Score once to see what that does to your safety-net level.'}</li>`;
  const se = readSeuil(), hd = se ? E.homeDelay(m, x.fin, se.down) : null;
  const lad = readLadder(), target = E.ladderTarget(m), onLadder = S.ladder && S.ladder.target === target && S.ladder.name === nameOf(c);
  const share = Math.max(0, Math.min(1, b.share));
  return `<section class="card" id="cover">${head('Is it covered?', h[1], '', 'wallet')}
<div class="meter t-${h[0]}"><div class="mtr"><span style="width:${(share * 100).toFixed(1)}%"></span><i style="left:45%"></i></div><div class="mlb"><span>${eur(b.cashM)} of ${eur(b.room)} left after essentials</span><b>${pct(b.share)}</b></div></div>${use}
<ul class="facts">
<li><b>${eur(b.cashM)}</b> a month leaves your account${m.mode === 'loan' ? ` (loan ${eur(m.instalment)}, running costs ${eur(m.runM + m.extraM)})` : ' in running costs'}.</li>
<li>After the car, ${eur(b.after)} a month is left. ${b.plan > 0 ? (b.cut > 0 ? `Your savings plan of ${eur(b.plan)} a month loses <b>${eur(b.cut)}</b> a month.` : `Your savings plan of ${eur(b.plan)} a month stays whole.`) : ''}</li>
${m.mode === 'loan' && m.balloon > 0 ? `<li>After ${m.term} months a final payment (Schlussrate) of <b>${eur(m.balloon)}</b> is due. The car should then be worth about ${eur(m.valueAtEnd)}: ${m.balloonGap <= 0 ? `selling it covers the final payment with about ${eur(-m.balloonGap)} to spare.` : `<b>${eur(m.balloonGap)} short</b>, to pay from savings or a follow-up loan.`}</li>` : ''}
${lv}
${hd ? `<li>${hd.never ? `Your ${esc(se.name)} home deposit (Seuil) would no longer grow: the car takes the whole savings plan.` : hd.months > 0 ? `Your ${esc(se.name)} home deposit (Seuil) arrives about <b>${hd.months} month${hd.months === 1 ? '' : 's'} later</b>.` : `Your ${esc(se.name)} home deposit (Seuil) is not delayed.`}</li>` : ''}
</ul>
<p class="note">${esc(src)} <a href="../safety-net/">Open Safety Net Score</a></p>
<div class="row"><button class="btn sm" data-act="ladder" ${onLadder ? 'disabled' : ''}>${onLadder ? `On the Funds Ladder ✓ (${eur(target)})` : `Put the ${eur(target)} ${m.mode === 'cash' ? 'price' : 'down payment'} on the Funds Ladder`}</button></div>
${onLadder && lad && !lad.linked ? `<p class="note">In <a href="../ladder/">The Funds Ladder</a>, ${lad.hasCar ? 'open the “Supercar days” step' : 'add a target of the kind “Supercar days”'} and tick “Take the target from Écurie”: it then carries this car’s name and amount.</p>` : ''}
</section>`;
}
function priceCard(c, q, x) {
  const p = x.pc, live = x.live, cv = x.cv;
  const src = { live: `Live ads, ${live && live.at}`, market: 'Market prices in the checked list', researched: 'Claude’s research', model: 'Depreciation model (no market price for this year yet)' }[p.source];
  const v = p.asking ? PRICEV[p.verdict] : null;
  const sweet = cv.collector ? 'This model behaves like a collector’s car: values hold or rise, so there is no buying sweet spot.' : cv.sweet ? (cv.inSweet ? `At ${n1(cv.age0)} years old it is in the buying sweet spot (${cv.sweet.from} to ${cv.sweet.to} years), when the yearly loss has slowed.` : cv.age0 < cv.sweet.from ? `At ${n1(cv.age0)} years old it is still in its steepest years; the sweet spot starts at about ${cv.sweet.from} years.` : `At ${n1(cv.age0)} years old it is past the sweet spot: losses are small now, repairs weigh more.`) : '';
  return `<section class="card" id="price">${head('The price', 'Fair price for this car', '', 'tag')}
<div class="bigrow"><div><div class="bignum">${eur(p.fair)}</div><p class="note">range ${eur(p.lo)} to ${eur(p.hi)} · ${q.year} · ${kmf(q.km)}${q.options.length ? ` · ${q.options.length} option${q.options.length === 1 ? '' : 's'}` : ''}</p></div>${v ? pill(v[0], v[1]) : ''}</div>
${priceBar(p, eur)}
${p.asking ? `<div class="nego"><div><span>Open at</span><b>${eur(p.open)}</b></div><div><span>Aim for</span><b>${eur(p.aim)}</b></div><div><span>Walk away above</span><b>${eur(p.walk)}</b></div></div>` : '<p class="note">Add the asking price to see whether it is fair and what to offer.</p>'}
<p class="note">Based on: ${esc(src)}.</p>
${live ? liveHtml(live) : `<div class="row"><button class="btn sm" data-act="live">${ic('spark')}Check live ads with Claude</button></div><p class="note">Claude looks up comparable listings on mobile.de and AutoScout24 in your Claude app. The result counts for 30 days.</p>`}
${sweet ? `<p class="callout">${esc(sweet)}</p>` : ''}</section>`;
}
function liveHtml(l) {
  const rows = (l.listings || []).slice(0, 5).map(r => `<li><a href="${esc(/^https?:\/\//.test(r.url) ? r.url : '#')}" target="_blank" rel="noopener">${esc(r.title)}</a><span>${r.year || ''} · ${r.km ? kmf(r.km) : '–'} · <b>${eur(r.price)}</b></span></li>`).join('');
  return `<div class="live"><p><b>Live ads (${esc(l.at)}):</b> median ${eur(l.median)}, most between ${eur(l.lo)} and ${eur(l.hi)}, from ${l.n || 'a few'} listings${l.km_from ? ` with ${kmf(l.km_from)} to ${kmf(l.km_to)}` : ''}. ${esc(l.note || '')}</p>${rows ? `<ul class="listings">${rows}</ul>` : ''}<button class="link" data-act="live">Check again</button></div>`;
}
function valueCard(c, q, x) {
  const cv = x.cv, lossM = x.m.deprM, lossT = lossM * cv.hold * 12;
  const steps = cv.steps.map(s => `<li>Sell before <b>${kmf(s.km)}</b> (${when(s.years)}) and keep about <b>${eur(s.amount)}</b>: buyers pay noticeably less past it.</li>`).join('');
  return `<section class="card" id="value">${head('Value', 'What it will be worth', '', 'trend')}
<div class="bigrow two"><div><div class="bignum">${eur(cv.vEnd)}</div><p class="note">in ${cv.hold} years, at ${kmf(cv.kmEnd)}</p></div><div><div class="bignum sm loss">−${eur(lossT)}</div><p class="note">about ${eur(lossM)} a month</p></div></div>
${valueChart(cv, q.year, { label: `Value of this ${nameOf(c)} from new, at your mileage from today` })}
${steps ? `<ul class="facts">${steps}</ul>` : ''}
<p class="note">The loss in value is not paid each month: it is what you get back less when you sell. Before today the curve assumes the mileage built up evenly; after today it adds your ${kmf(S.prof.km)} a year.</p></section>`;
}
function costCard(c, q, x) {
  const m = x.m, r = m.run, en = r.en, unit = en.normal.unit;
  const legend = m.cashParts.map((p, i) => `<li><i class="c${i}"></i><span>${esc(p[0])}</span><b>${eur(p[1])}</b></li>`).join('');
  return `<section class="card" id="costs">${head('Costs', 'What leaves your account', `${m.mode === 'loan' ? 'Loan instalment and running costs' : 'Running costs; paid in cash, so no instalment'}, at ${kmf(S.prof.km)} a year.`, 'euro')}
<div class="dwrap">${donut(m.cashParts, eur(m.cashM), 'Monthly cash by item')}<ul class="legend">${legend}</ul></div>
<p class="note">${n1(en.normal.amt)} ${unit} normal · ${n1(en.dynamic.amt)} spirited · ${n1(en.fast.amt)} at 200 km/h per 100 km · ${esc(E.SF[S.prof.sf].label)} · Kfz-Steuer ${eur(r.tax)} a year${m.mode === 'loan' ? ` · loan: ${eur(m.down)} down, ${eur(m.instalment)} a month for ${m.term} months at ${n1(m.apr)} %${m.balloon > 0 ? `, then a final payment of ${eur(m.balloon)} (${m.balloonPct} %)` : ''}, interest ${eur(m.interestTotal)}` : ''}.</p></section>`;
}
const dueList = items => `<ul class="due">${items.map(i => `<li class="${i.extra ? 'extra' : ''}"><span class="w">${esc(when(i.in))}<small>${kmf(i.km)}</small></span><span class="it">${esc(i.item)}${i.extra ? ' <em>on top: from an option</em>' : i.specific ? ' <em>this model</em>' : ''}</span><b>${eur(i.cost)}</b></li>`).join('')}</ul>`;
function dueCard(c, q, x) {
  const d = x.due;
  return `<section class="card" id="due">${head('While you own it', 'What falls due', '', 'wrench')}
${d.items.length ? dueList(d.items) : '<p>Nothing big falls due in your years with it.</p>'}
<p class="note">From ${kmf(d.km0)} to ${kmf(d.km1)} over ${d.hold} years. Regular items are part of the yearly upkeep in the costs; the ones marked “on top” come in addition.${c.bigTicket ? ' ' + esc(c.bigTicket) : ''}</p></section>`;
}
function fitCard(c, q, x) {
  const f = x.fit.f;
  const bars = E.FIT_KEYS.map(k => tenBar(E.FIT_LABEL[k], f[k], k === 'family' && S.prof.family)).join('') + tenBar('Dog in the boot', f.dog, S.prof.dog);
  const li = (arr, cls, sym) => (arr || []).map(([t, s]) => `<li class="${cls}"><span class="sym">${sym}</span><span>${t ? `<i>${esc(E.FIT_LABEL[t] || t)}</i>` : ''}${esc(s)}</span></li>`).join('');
  return `<section class="card" id="fit">${head('Your life with it', 'Where it shines', `Your driving mix scores it <b>${n1(x.fit.drive)}</b> of 10.`, 'road')}<div class="tbars">${bars}</div>
<div class="pc"><ul>${li(c.pos, 'plus', '+')}</ul><ul>${li(c.neg, 'minus', '−')}</ul></div></section>`;
}
function tripsCard(c, q, x) {
  const gt = readGrandTour(); if (!gt) return '';
  const trips = E.roadTrips(c, S.prof, META, gt.home, gt.hotels);
  if (!trips.length) return '';
  return `<section class="card">${head('Road trips', 'To your Grand Tour wish list', '', 'flag')}
<ul class="trips">${trips.map(t => `<li><span><b>${esc(t.name)}</b><small>${esc(t.place || '')} · ${kmf(t.km)} each way${t.stops ? ` · ${t.stops} charging stop${t.stops > 1 ? 's' : ''} each way` : ''}</small></span><b>${eur(t.cost)}</b></li>`).join('')}</ul>
<p class="note">${c.fuel === 'ev' ? 'Charging' : 'Fuel'} there and back from ${esc(gt.home.name || 'home')}, mostly Autobahn. <a href="../grand-tour/">Open Grand Tour</a></p></section>`;
}
function checkCard(c, q, x, g) {
  const ticks = g ? (g.checks || {}) : ui.ticks, done = x.check.filter(i => ticks[i.id]).length;
  return `<section class="card" id="check">${head('Test drive', 'What to check', `<span class="cnt" id="chkcnt">${done} of ${x.check.length}</span> ticked`, 'list')}
<ul class="checks">${x.check.map(i => `<li><label><input type="checkbox" data-act="tick" data-id="${esc(i.id)}" ${ticks[i.id] ? 'checked' : ''}><span>${esc(i.text)}${i.from === 'model' ? ' <em>this model</em>' : ''}</span></label></li>`).join('')}</ul>
${g ? '' : '<p class="note">Save the car to your Garage to keep your ticks.</p>'}</section>`;
}
function specCard(c, q, x) {
  const en = x.m.run.en, a2 = c.a200 && c.a200.v ? `${n1(c.a200.v)} s${c.a200.kind === 'measured' ? '' : ' (est.)'}` : '–';
  const rows = [['Engine', c.engine], ['Power', `${c.ps}\u00a0PS · ${c.nm} Nm`], ['Gearbox', c.gearbox], ['Drive', c.drive], ['Weight', `${c.kg} kg · ${n1(c.kg / c.ps)} kg/PS`], ['0–100 km/h', c.acc && c.acc.claim ? `${n1(c.acc.claim)} s` : '–'], ['100–200 km/h', a2], ['Top speed', c.vmax ? `${c.vmax.v} km/h${c.vmax.limited ? ' (limited)' : ''}` : '–'], [c.fuel === 'ev' ? 'Consumption' : 'Fuel', `${n1(en.normal.amt)} ${en.normal.unit}/100 km normal`], ['Boot · seats', `${c.trunk} L · ${c.seats}`], ['CO₂ · tax', `${c.co2 || 0} g/km · ${eur(x.m.run.tax)} a year`], ['Class', E.CLASS_LABEL[c.cls]], ['Parts supply', `${c.parts} of 5${c.partsNote ? ' · ' + c.partsNote : ''}`]];
  const src = c.status === 'researched' ? (c.src || []).map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a></li>`).join('') : (c.src || []).map(s => `<li>${esc(s)}</li>`).join('');
  const quick = [['0–100', c.acc && c.acc.claim ? `${n1(c.acc.claim)}s` : '–'], ['PS', c.ps], ['Nm', c.nm || '–'], ['km/h', c.vmax ? c.vmax.v : '–']];
  return `<section class="card" id="specs">${head('Specifications', fullName(c), '', 'gauge')}
<div class="quick">${quick.map(([l, v]) => `<div><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>
<dl class="specs">${rows.filter(r => r[1]).map(r => `<div><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl>
${src ? `<details class="srcs"><summary>Sources</summary><ul>${src}</ul></details>` : ''}
${c.status === 'researched' ? '<p class="note">Researched by Claude from web sources; figures are estimates where no source gave them. <button class="link" data-act="reresearch">Research again</button></p>' : ''}</section>`;
}

/* ---------- Garage ---------- */
function rowScores(g) {
  const c = byId(g.q.carId); if (!c) return null;
  const q = qOf(g.q), fin = finances(), now = E.nowYear();
  const sc = E.scores(c, q, S.prof, META, fin, now), pc = E.priceCheck(c, q, now, (S.live || {})[liveKey(g.q)] || null);
  return { c, q, sc, pc };
}
const phead = (k, h, sub, right = '') => `<div class="phead rise"><div><p class="kick">${esc(k)}</p><h1 class="ptitle">${esc(h)}</h1>${sub ? `<p class="psub">${sub}</p>` : ''}</div>${right}</div>`;
function viewGarage() {
  if (!S.garage.length) return phead('Garage', 'Your garage', '') + `<section class="hero welcome slim rise">${stage({ art: 'sedan', color: '#3a4250', ps: 300, cls: 'sport4', body: 'sedan' })}<h2 class="wh2">No cars saved yet</h2><p class="wsub">Analyse a car and tap Save. Saved cars keep your test-drive ticks and can be compared side by side.</p><div class="ctas"><button class="btn glow" data-act="tab" data-tab="analyse">${ic('analyse')}Analyse a car</button></div></section>`;
  const sel = new Set(S.ui.cmp || []);
  const rows = S.garage.map(g => ({ g, r: rowScores(g) })).filter(x => x.r);
  const best = rows.length > 1 ? rows.reduce((a, b) => (b.r.sc.overall ?? -1) > (a.r.sc.overall ?? -1) ? b : a) : null;
  const cards = rows.map(({ g, r }, i) => {
    const { c, q, sc, pc } = r, b = sc.detail.burden, isMine = S.mine && S.mine.gid === g.id, on = sel.has(g.id);
    return `<article class="gcard rise${on ? ' sel' : ''}${best && best.g === g ? ' top' : ''}" style="--d:${Math.min(i, 6)}">${best && best.g === g ? '<span class="crown">Top score</span>' : ''}
<button class="gopen" data-act="open" data-id="${g.id}" aria-label="Open ${esc(fullName(c))}">${stage(c, 'sm')}</button>
<div class="gtop"><div class="gname"><h3>${esc(nameOf(c))}${isMine ? ' <span class="badge">My car</span>' : ''}</h3><p>${q.year} · ${kmf(q.km)} · ${q.price ? eur(q.price) : 'fair ' + eur(pc.fair)}</p></div><div class="gg">${gauge(sc.overall, { mini: true, label: 'Écurie score' })}</div></div>
<div class="mini">${E.SCORE_KEYS.map(k => `<span class="t-${tone(sc[k])}"><i><s style="width:${sc[k] ?? 0}%"></s></i><em>${esc(E.SCORE_LABEL[k].split(' ')[0].replace('Power-to-pleasure', 'Fun'))}</em><b>${sc[k] ?? '–'}</b></span>`).join('')}</div>
<div class="gfoot"><span class="gm">${eur(sc.m.cashM)}<small>a month</small></span>${b ? `<span class="vch t-${VERDICT[b.verdict][0]}"><i></i>${b.verdict === 'covered' ? 'Covered' : b.verdict === 'stretch' ? 'Stretches' : 'Not covered'}</span>` : ''}
<label class="cmpk${on ? ' on' : ''}"><input type="checkbox" data-act="cmp" data-id="${g.id}" ${on ? 'checked' : ''}>${ic(on ? 'check' : 'swap')}Compare</label><button class="link danger" data-act="gdel" data-id="${g.id}">${ui.delSure === g.id ? 'Tap again' : 'Remove'}</button></div></article>`;
  }).join('');
  const k = [...sel].filter(id => S.garage.some(g => g.id === id)).length;
  return phead('Garage', `${S.garage.length} car${S.garage.length === 1 ? '' : 's'}`, 'Tick two to four cars to compare them side by side.') + `<div class="glist">${cards}</div>
${k ? `<div class="cmpbar rise"><span>${k} selected</span><button class="btn glow" data-act="compare" ${k >= 2 ? '' : 'disabled'}>${ic('swap')}${k >= 2 ? `Compare ${k}` : 'Pick one more'}</button></div>` : ''}`;
}
function compareSheet() {
  const ids = (S.ui.cmp || []).filter(id => S.garage.some(g => g.id === id)).slice(0, 4);
  const R = ids.map(id => { const g = S.garage.find(x => x.id === id); return { g, ...rowScores(g) }; }).filter(r => r.c);
  const rows = [
    ['Écurie score', r => r.sc.overall, 'hi'], ...E.SCORE_KEYS.map(k => [E.SCORE_LABEL[k], r => r.sc[k], 'hi']),
    ['Fair price', r => r.pc.fair, 'eur'], ['Asking price', r => r.q.price, 'eur'], ['Leaves the account a month', r => r.sc.m.cashM, 'lo€'], ['Final payment', r => r.sc.m.balloon || null, 'eur'], ['Loss in value a month', r => r.sc.m.deprM, 'lo€'],
    [`Loss over ${S.prof.hold} years`, r => r.sc.m.curve.loss, 'lo€'], ['Big items due', r => r.sc.m.due.total, 'lo€'], ['Power', r => r.c.ps, 'hi', ' PS'], ['0–100 km/h', r => r.c.acc && r.c.acc.claim, 'lo', ' s'], ['kg per PS', r => Math.round(r.c.kg / r.c.ps * 100) / 100, 'lo'], ['Boot', r => r.c.trunk, 'hi', ' L']
  ];
  const cell = (v, kind, unit) => v == null ? '–' : kind.includes('€') || kind === 'eur' ? eur(v) : `${typeof v === 'number' ? n1(v) : esc(v)}${unit || ''}`;
  const wins = R.map(() => 0);
  const body = rows.map(([l, f, kind, unit]) => {
    const vs = R.map(f), ok = vs.filter(v => v != null), best = !ok.length || kind === 'eur' ? null : kind.startsWith('lo') ? Math.min(...ok) : Math.max(...ok);
    vs.forEach((v, i) => { if (best != null && v === best && ok.length > 1) wins[i]++; });
    return `<tr><th>${esc(l)}</th>${vs.map(v => `<td class="${best != null && v === best && ok.length > 1 ? 'best' : ''}">${cell(v, kind, unit)}</td>`).join('')}</tr>`;
  }).join('');
  const lead = R.reduce((a, r, i) => (r.sc.overall ?? -1) > (R[a].sc.overall ?? -1) ? i : a, 0);
  sheet(`<div class="sheet-head"><h2>Side by side</h2><button class="iconbtn" data-act="close" aria-label="Close">${ic('close')}</button></div>
<p class="lead2"><b>${esc(nameOf(R[lead].c))}</b> scores highest for you, ${R[lead].sc.overall ?? '–'} out of 100, and wins ${wins[lead]} of ${rows.length} rows.</p>
<div class="scroll-x"><table class="cmp"><thead><tr><th></th>${R.map((r, i) => `<th class="${i === lead ? 'lead' : ''}">${carSVG(r.c, { shadow: false })}<span>${esc(nameOf(r.c))}</span><small>${r.q.year} · ${Math.round(r.q.km / 1000)}k km</small></th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>
<p class="note">The best value in each row is marked.</p>`);
}

/* ---------- My car ---------- */
function viewMine() {
  const mn = S.mine, g = mn && S.garage.find(x => x.id === mn.gid), c = g && byId(g.q.carId);
  if (!mn || !g || !c) {
    const list = S.garage.map(g => { const c = byId(g.q.carId); return c ? `<li><span><b>${esc(nameOf(c))}</b><small>${g.q.year} · ${kmf(num(g.q.km) || 0)}</small></span><button class="btn sm" data-act="setmine" data-id="${g.id}">This is my car</button></li>` : ''; }).join('');
    return phead('My car', 'Follow the car you own', '') + `<section class="hero welcome slim rise">${stage({ art: 'hatch', color: '#ff5b14', ps: 250, cls: 'hot', body: 'hatch' })}<h2 class="wh2">What it is worth, what falls due, when to sell</h2><p class="wsub">Écurie tracks its value as the kilometres add up, the bills ahead, and the best moment to sell.</p><div class="ctas"><button class="btn glow" data-act="tab" data-tab="analyse">${ic('analyse')}Analyse your car</button></div></section>${list ? `<section class="card"><p class="kick">From your garage</p><ul class="pick">${list}</ul></section>` : ''}`;
  }
  const log = (mn.log || []).slice().sort((a, b) => a.d.localeCompare(b.d)), last = log[log.length - 1], kmNow = last ? last.km : num(g.q.km) || 0;
  const q = { ...qOf(g.q), km: kmNow }, now = E.nowYear(), v = E.valueAt(c, q, now), pc = E.priceCheck(c, q, now);
  const m = E.monthly(c, { ...q, price: v }, S.prof, META, now), cv = m.curve;
  const bought = num(mn.bought), diff = bought ? v - bought : null;
  const A = S.prof.km, thisYear = E.valueAt(c, q, now) - E.valueAt(c, { ...q, km: kmNow + A }, now + 1), in3 = E.valueAt(c, { ...q, km: kmNow + 3 * A }, now + 3) - E.valueAt(c, { ...q, km: kmNow + 4 * A }, now + 4);
  const next = m.due.items.filter(i => i.in <= 2);
  const sell = [];
  cv.steps.forEach(s => sell.push(['gauge', `Sell before **${kmf(s.km)}**`, `You get there ${when(s.years)} at your pace; past it buyers pay about ${eur(s.amount)} less.`]));
  const big = m.due.items.filter(i => i.cost >= 1500)[0];
  if (big) sell.push(['wrench', `**${big.item}** falls due ${when(big.in)}`, `About ${eur(big.cost)}: selling before it saves you the bill, or ask a buyer to pay for it.`]);
  const flat = thisYear <= in3 * 1.4;
  sell.push(['trend', `It loses **${eur(thisYear)}** this year`, `And about ${eur(in3)} a year in three years: ${flat ? 'the yearly loss is already flat, so keeping it longer costs mostly upkeep and what falls due.' : 'the loss is still falling, so every extra year costs less in value than the one before.'}`]);
  const logPts = log.map(l => ({ a: Math.max(0, E.dateToYear(l.d) - (q.year + 0.5)), v: E.valueAt(c, { ...q, km: l.km }, E.dateToYear(l.d)) }));
  return `<section class="hero rep rise"><div class="h-top"><div class="h-id"><p class="h-make">My car</p><h1 class="h-model${nameOf(c).length > 14 ? ' long' : nameOf(c).length > 10 ? ' mid' : ''}">${esc(nameOf(c))}</h1><p class="h-sub">${esc(c.ps + '\u00a0PS')}</p></div>${plate(q.year, kmNow)}</div>${stage(c)}
<div class="mvals"><div><span class="sl">Worth today</span><b class="bigv">${eur(v)}</b><span class="ss">range ${eurK(pc.lo)} – ${eurK(pc.hi)}</span></div>${diff != null ? `<div><span class="sl">Since you bought it</span><b class="bigv ${diff >= 0 ? 'up' : 'down'}">${diff >= 0 ? '+' : '−'}${eur(Math.abs(diff))}</b><span class="ss">paid ${eur(bought)}${mn.boughtOn ? ' in ' + esc(mn.boughtOn) : ''}</span></div>` : ''}</div>
<div class="stats"><div class="stat"><span class="sl">To run it</span><b class="sv">${eur(m.runM + m.extraM)}</b><span class="ss">a month</span></div><div class="stat"><span class="sl">Loses</span><b class="sv">${eur(m.deprM)}</b><span class="ss">a month in value</span></div><div class="stat"><span class="sl">Due in 2 years</span><b class="sv">${eurK(next.reduce((s, i) => s + i.cost, 0))}</b><span class="ss">${next.length} item${next.length === 1 ? '' : 's'}</span></div></div></section>
<section class="card rise">${head('Mileage', 'Update it now and then', 'Each update adds a dot to the value curve.', 'gauge')}
<div class="g3"><label class="field"><span>Mileage now</span><span class="box"><input type="number" inputmode="numeric" step="100" id="mine-km" value="${kmNow}"><i>km</i></span></label><label class="field"><span>You paid</span><span class="box"><input type="number" inputmode="numeric" step="500" data-mine="bought" value="${bought || ''}"><i>€</i></span></label><label class="field"><span>Bought in</span><span class="box"><input type="month" data-mine="boughtOn" value="${esc(mn.boughtOn || '')}"></span></label></div>
<div class="row"><button class="btn pri" data-act="minekm">${ic('check')}Update the mileage</button><button class="btn" data-act="open" data-id="${g.id}">Full report${ic('arrow')}</button></div></section>
<div class="dgrid">
<section class="moves">${'<p class="kick">Selling</p><h2 class="sh2">When to sell</h2>'}${sell.map(([i, t, b], k) => `<article class="mv t-info rise" style="--d:${k}"><span class="mic">${ic(i)}</span><div class="mvb"><h3>${rich(t)}</h3><p>${esc(b)}</p></div></article>`).join('')}</section>
<section class="card">${head('Value', 'Its value as the kilometres add up', '', 'trend')}${valueChart(cv, q.year, { log: logPts, label: 'Value of your car over time' })}<p class="note">Dots are your mileage updates: ${log.length} so far.</p></section>
<section class="card">${head('Next', 'Due in the next two years', '', 'wrench')}${next.length ? dueList(next) : '<p>Nothing big in the next two years.</p>'}</section></div>
<div class="row center"><button class="link danger" data-act="unmine">${ui.delSure === 'mine' ? 'Tap again: it is no longer my car' : 'It is no longer my car'}</button></div>`;
}

/* ---------- Profile ---------- */
const pnum = (k, label, v, unit, o = {}) => `<label class="field"><span>${label}</span><span class="box"><input type="number" inputmode="${o.dec ? 'decimal' : 'numeric'}" min="${o.min ?? 0}" ${o.max != null ? `max="${o.max}"` : ''} step="${o.step || 1}" data-p="${k}" value="${v ?? ''}" placeholder="${esc(o.ph || '')}">${unit ? `<i>${unit}</i>` : ''}</span>${o.hint ? `<small>${esc(o.hint)}</small>` : ''}</label>`;
function viewProfile() {
  const p = S.prof, sn = readSafetyNet(), fin = finances(), on = window.Cloud && window.Cloud.configured(), pr = E.prices(META, p);
  const snBox = sn ? `<div class="linked"><span class="lk">${ic('shield')}</span><div><p><b>Linked to Safety Net Score</b> (${esc(sn.country)} profile): net ${eur(sn.net)} a month${sn.other ? ` + ${eur(sn.other)} other` : ''}, essentials ${eur(sn.essential)}, savings ${eur(sn.savings)}, savings plan ${eur(sn.plan)} a month${sn.levels ? `, “Good” level ${eur(sn.levels[1])}` : ''}.</p><p class="note">Change them there; every car here follows. <a href="../safety-net/">Open Safety Net Score</a></p></div></div>` : `<p class="note">Safety Net Score holds no figures of yours on this device yet. <a href="../safety-net/">Open it</a> and enter them, or type them below.</p>`;
  const manual = p.finSrc === 'manual' || !sn, f = p.fin;
  return phead('Profile', 'You and your money', 'Everything here feeds every car’s scores and moves.') + `<div class="pgrid">
<section class="card rise">${head('Finances', 'Your finances', '', 'wallet')}${snBox}
${sn ? `<label class="chk"><input type="checkbox" data-act="finsrc" ${p.finSrc === 'manual' ? 'checked' : ''}> <span>Use my own figures instead</span></label>` : ''}
${manual ? `<div class="g2">${pnum('fin.net', 'Net income a month', f.net || '', '€', { step: 50 })}${pnum('fin.other', 'Other income a month', f.other || '', '€', { step: 50 })}${pnum('fin.essential', 'Essential spending a month', f.essential || '', '€', { step: 50, hint: 'Rent, food, insurance, debts: what you cannot skip.' })}${pnum('fin.plan', 'Savings plan a month', f.plan || '', '€', { step: 50 })}${pnum('fin.savings', 'Cash savings', f.savings || '', '€', { step: 500 })}</div>` : ''}
<p class="note">${fin ? 'Every car’s Financial burden and “Is it covered?” use these.' : 'Until there are figures, cars get no Financial burden score.'}</p></section>
<section class="card rise" style="--d:1">${head('Driving', 'How you drive', '', 'road')}<div class="g2">${pnum('km', 'Kilometres a year', p.km, 'km', { step: 1000, min: 1000 })}${pnum('hold', 'Years you keep a car', p.hold, 'years', { min: 1, max: 15 })}</div>
<div class="sublbl">Your mix</div>${E.USAGE_KEYS.map(k => `<label class="slider"><span>${E.FIT_LABEL[k]}</span><input type="range" min="0" max="100" step="5" data-p="usage.${k}" value="${p.usage[k]}" style="--p:${p.usage[k]}%"><output>${p.usage[k]}</output></label>`).join('')}
<div class="toggles"><label class="chk"><input type="checkbox" data-p="family" ${p.family ? 'checked' : ''}> <span>Family duty</span></label><label class="chk"><input type="checkbox" data-p="dog" ${p.dog ? 'checked' : ''}> <span>The dog comes along</span></label></div>
<div class="g2"><label class="field"><span>No-claims class</span><span class="box"><select data-p="sf">${Object.entries(E.SF).map(([k, v]) => `<option value="${k}" ${p.sf === k ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}</select></span></label>${pnum('homeShare', 'Charging at home (EV, PHEV)', p.homeShare, '%', { max: 100, step: 5 })}</div></section>
<section class="card rise" style="--d:2">${head('Paying', 'How you pay', '', 'bank')}<div class="seg" role="group" aria-label="How you pay"><button data-act="mode" data-m="loan" aria-pressed="${p.mode !== 'cash'}">Loan</button><button data-act="mode" data-m="cash" aria-pressed="${p.mode === 'cash'}">Cash</button></div>
${p.mode !== 'cash' ? `<div class="g2">${pnum('downPct', 'Down payment', p.downPct, '%', { max: 100, step: 5 })}${pnum('term', 'Term', p.term, 'months', { min: 6, max: 96, step: 6 })}${pnum('apr', 'Interest', p.apr || '', '%', { dec: true, step: 0.1, ph: String((META && META.loan && META.loan.good) || 5.9), hint: 'Empty: today’s typical good rate.' })}${pnum('balloonPct', 'Final payment (Schlussrate)', p.balloonPct ?? 30, '%', { max: 70, step: 5, hint: 'Usual in Germany: 30 to 50 % of the price. 0 pays it all off monthly.' })}</div>` : ''}</section>
<section class="card rise" style="--d:3">${head('Weights', 'What matters most', 'How the four scores weigh in the Écurie score.', 'sliders')}${E.SCORE_KEYS.map(k => `<label class="slider"><span>${E.SCORE_LABEL[k]}</span><input type="range" min="0" max="50" step="5" data-p="w.${k}" value="${p.w[k]}" style="--p:${p.w[k] * 2}%"><output>${p.w[k]}</output></label>`).join('')}</section>
<section class="card">${head('Data', 'Market data', '', 'trend')}<p class="note">Fuel ${pr.date ? `(${esc(pr.date)})` : ''}: Super E10 €${pr.e10.toFixed(3)}, Super Plus €${pr.sp98.toFixed(3)}, Diesel €${pr.diesel.toFixed(3)} a litre; electricity €${pr.home.toFixed(2)} at home, €${pr.dc.toFixed(2)} fast-charging. Loans from ${n1((META && META.loan && META.loan.good) || 5.9)} %. ${CARS.length} cars in the checked list${META && META.asOf ? `, prices as of ${esc(META.asOf)}` : ''}; ${Object.keys(S.lookups || {}).length} researched by Claude on your account.</p></section>
<section class="card">${head('Sync', 'Your devices', '', 'cloud')}<p class="note">${!on ? 'Sync is not set up on this site.' : ui.session ? `Signed in as ${esc(ui.session)}. Your garage, my car, profile and researched cars follow you to every device.` : 'Not signed in: everything stays on this device.'}</p>${on ? `<div class="row"><button class="btn sm" data-act="sync">${ic('cloud')}${ui.session ? 'Manage' : 'Sign in to sync'}</button></div>` : ''}</section>
<section class="card">${head('Backup', 'Your data', '', 'list')}<div class="row"><button class="btn sm" data-act="export">Export a backup</button><label class="btn sm">Import<input type="file" accept="application/json" data-act="import" hidden></label></div>
<div class="row"><button class="link danger" data-act="reset">${ui.delSure === 'reset' ? 'Tap again to erase Écurie on this device' : 'Erase Écurie on this device'}</button></div></section>
<section class="card">${head('Ideas', 'Ideas inbox', 'A link to a shared document where you jot ideas for the apps; every app on this site shows the same one.', 'spark')}<label class="field wide"><span class="box"><input type="url" data-act="inbox" value="${esc(S.inbox || '')}" placeholder="https://docs.google.com/…"></span></label>${S.inbox ? `<p><a href="${esc(S.inbox)}" target="_blank" rel="noopener">Open the ideas inbox</a></p>` : ''}</section></div>
<p class="note center foot">Écurie replaces Prüfstand. Germany only for now.</p>`;
}
/* ---------- one tap on a move: apply it, keep what it replaced for Undo ---------- */
function applyMoveUi(i) {
  const m = ui.mv[i]; if (!m) return;
  ui.undo = { q: JSON.parse(JSON.stringify(S.q)), prof: JSON.parse(JSON.stringify(S.prof)) };
  const [t] = wordsOf(m), label = t.replace(/\*\*/g, '');
  if (m.use) { const c = byId(m.use.id); if (!c) return; S.q = { ...blankQ(), name: nameOf(c), year: m.use.year, km: m.use.km, ps: m.use.ps }; use(m.use.id); toast(`Now: ${nameOf(c)}, ${m.use.year}.`, true); return; }
  const p = m.patch || {};
  if (p.q) Object.assign(S.q, p.q);
  if (p.prof) Object.assign(S.prof, p.prof);
  ui.mvAll = false; save(); render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  toast(`Tried: ${label}.`, true);
}

/* ---------- events ---------- */
const setPath = (obj, path, v) => { const ks = path.split('.'); let o = obj; for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]] = o[ks[i]] || {}; o[ks[ks.length - 1]] = v; };
function onClick(e) {
  const b = e.target.closest('[data-act]'); if (!b) { if (!e.target.closest('.sbox')) { const s = $('#sugg'); if (s) s.hidden = true; } return; }
  const a = b.dataset.act, id = b.dataset.id;
  if (b.tagName === 'INPUT' && b.type !== 'checkbox') return;
  if (a !== 'gdel' && a !== 'unmine' && a !== 'reset') ui.delSure = null;
  if (a === 'tab') { S.ui.tab = b.dataset.tab; saveUi(); closeSheet(); render(); window.scrollTo(0, 0); }
  else if (a === 'opt') { const o = new Set(S.q.options); o.has(id) ? o.delete(id) : o.add(id); S.q.options = [...o]; save(); b.setAttribute('aria-pressed', String(o.has(id))); const sm = $('.opts summary .cnt'); if (sm) sm.textContent = o.size ? `${o.size} chosen` : 'optional'; if (S.q.carId) renderReport(); }
  else if (a === 'analyse') analyse();
  else if (a === 'try') { const c = byId(id); if (!c) return; S.q = { ...blankQ(), name: nameOf(c), year: Number(b.dataset.y), km: Number(b.dataset.km), ps: c.ps }; use(id); }
  else if (a === 'editq') { ui.formOpen = !ui.formOpen; render(); if (ui.formOpen) { const n = $('#search'); if (n) n.scrollIntoView({ block: 'start', behavior: 'smooth' }); } }
  else if (a === 'move') applyMoveUi(Number(b.dataset.i));
  else if (a === 'undo') { if (ui.undo) { S.q = ui.undo.q; S.prof = Object.assign(S.prof, ui.undo.prof); ui.undo = null; save(); render(); toast('Put back.'); } }
  else if (a === 'goto') { const t = document.getElementById(b.dataset.to); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else if (a === 'mv-all') { ui.mvAll = !ui.mvAll; renderReport(); }
  else if (a === 'newq') { S.q = blankQ(); ui.choice = null; ui.err = ''; ui.note = ''; ui.ticks = {}; save(); render(); const n = $('#q-name'); if (n) n.focus(); }
  else if (a === 'use') use(id);
  else if (a === 'research' || a === 'reresearch') research();
  else if (a === 'sugg') pickSugg(Number(b.dataset.i));
  else if (a === 'ad') { const f = $('#adfile'); if (f) f.click(); }
  else if (a === 'adclaude') readAdClaude();
  else if (a === 'weekly') { if (!S.q.name.trim()) return fail('Type the make and model first.'); weeklySheet(); }
  else if (a === 'reqcopy' || a === 'reqopen') copyText(ui.reqLine || '');
  else if (a === 'live') checkLive();
  else if (a === 'save') { if (!entryOf(S.q)) { S.garage.unshift({ id: uid(), q: { ...S.q, options: [...S.q.options] }, added: today(), checks: { ...ui.ticks } }); save(); toast('Saved to your Garage.'); render(); } }
  else if (a === 'mine') { let g = entryOf(S.q); if (!g) { g = { id: uid(), q: { ...S.q, options: [...S.q.options] }, added: today(), checks: { ...ui.ticks } }; S.garage.unshift(g); } const c = byId(S.q.carId), q = qOf(S.q); S.mine = { gid: g.id, bought: q.price || (c ? E.priceCheck(c, q).fair : null), boughtOn: today().slice(0, 7), log: [{ d: today(), km: q.km }] }; save(); toast('Set as your car: see My car.'); render(); }
  else if (a === 'setmine') { const g = S.garage.find(x => x.id === id); if (!g) return; const c = byId(g.q.carId), q = qOf(g.q); S.mine = { gid: g.id, bought: q.price || (c ? E.priceCheck(c, q).fair : null), boughtOn: g.added ? g.added.slice(0, 7) : today().slice(0, 7), log: [{ d: today(), km: q.km }] }; save(); render(); }
  else if (a === 'unmine') { if (ui.delSure !== 'mine') { ui.delSure = 'mine'; render(); return; } S.mine = null; ui.delSure = null; save(); render(); }
  else if (a === 'minekm') { const v = num($('#mine-km').value); if (v == null) return; S.mine.log = (S.mine.log || []).filter(l => l.d !== today()).concat([{ d: today(), km: v }]); save(); toast('Mileage updated.'); render(); }
  else if (a === 'mode') { S.prof.mode = b.dataset.m; save(); render(); }
  else if (a === 'ladder') { const c = byId(S.q.carId); if (!c) return; const x = compute(c, qOf(S.q)); S.ladder = { name: nameOf(c), target: E.ladderTarget(x.m), cur: 'EUR', at: today() }; save(); toast('The Funds Ladder’s car rung can now take this target.'); renderReport(); }
  else if (a === 'open') { const g = S.garage.find(x => x.id === id); if (!g) return; S.q = { ...blankQ(), ...g.q, options: [...(g.q.options || [])] }; S.ui.tab = 'analyse'; ui.choice = null; ui.err = ''; ui.note = ''; save(); closeSheet(); render(); window.scrollTo(0, 0); }
  else if (a === 'gdel') { if (ui.delSure !== id) { ui.delSure = id; render(); return; } S.garage = S.garage.filter(g => g.id !== id); if (S.mine && S.mine.gid === id) S.mine = null; S.ui.cmp = (S.ui.cmp || []).filter(x => x !== id); ui.delSure = null; save(); render(); }
  else if (a === 'compare') compareSheet();
  else if (a === 'close') closeSheet();
  else if (a === 'sync') { if (!window.Cloud || !window.Cloud.configured()) { toast('Sync is not set up on this site.'); return; } window.Cloud.dialog(() => { window.appSync && window.appSync(); refreshSession(); }); }
  else if (a === 'export') { const url = URL.createObjectURL(exportBackup()), l = document.createElement('a'); l.href = url; l.download = `ecurie-${today()}.json`; l.click(); setTimeout(() => URL.revokeObjectURL(url), 2000); }
  else if (a === 'reset') { if (ui.delSure !== 'reset') { ui.delSure = 'reset'; render(); return; } reset(); ui.delSure = null; render(); toast('Écurie was erased on this device.'); }
}
function onInput(e) {
  const t = e.target;
  if (t.dataset.q) { const k = t.dataset.q; S.q[k] = t.type === 'number' ? num(t.value) : t.value; if (k === 'name') { S.q.carId = null; suggest(t.value); } ui.err = ''; saveUi(); return; }
  if (t.type === 'range' && t.dataset.p) { const o = t.parentElement.querySelector('output'); if (o) o.textContent = t.value; t.style.setProperty('--p', (t.value / t.max * 100) + '%'); }
}
function onChange(e) {
  const t = e.target;
  if (t.id === 'adfile') { const f = t.files && t.files[0]; t.value = ''; if (f) readAd(f); return; }
  if (t.dataset.q) {
    const k = t.dataset.q; save();
    if ((k === 'fuel' || k === 'body') && S.q.carId && (byId(S.q.carId) || {}).status === 'estimated') { analyse(); return; }
    if (['year', 'km', 'price', 'ps'].includes(k) && S.q.carId) { const c = byId(S.q.carId); if (k === 'ps' && c && num(S.q.ps) && Math.abs(num(S.q.ps) - c.ps) / c.ps > 0.08) { S.q.carId = null; render(); return; } renderReport(); }
    return;
  }
  if (t.dataset.p) {
    const k = t.dataset.p, v = t.type === 'checkbox' ? t.checked : t.tagName === 'SELECT' ? t.value : num(t.value);
    if (t.type === 'number' && v == null && !k.startsWith('fin.') && k !== 'apr') return;
    setPath(S.prof, k, t.type === 'number' && v == null ? 0 : v); save();
    if (S.ui.tab === 'analyse') renderReport(); else if (k === 'mode') render();
    return;
  }
  if (t.dataset.mine) { const k = t.dataset.mine; S.mine[k] = k === 'bought' ? num(t.value) : t.value; save(); render(); return; }
  const a = t.dataset.act;
  if (a === 'tick') { const g = entryOf(S.q), store = g ? (g.checks = g.checks || {}) : ui.ticks; store[t.dataset.id] = t.checked; if (g) save(); const h = $('#chkcnt'); if (h) { const n = t.closest('.checks').querySelectorAll('input:checked').length, tot = t.closest('.checks').querySelectorAll('input').length; h.textContent = `${n} of ${tot}`; } }
  else if (a === 'cmp') { const s = new Set(S.ui.cmp || []); t.checked ? s.add(t.dataset.id) : s.delete(t.dataset.id); if (s.size > 4) { t.checked = false; s.delete(t.dataset.id); toast('Compare up to four cars.'); } S.ui.cmp = [...s]; saveUi(); render(); }
  else if (a === 'finsrc') { S.prof.finSrc = t.checked ? 'manual' : 'auto'; save(); render(); }
  else if (a === 'inbox') { setInbox(t.value.trim()); render(); }
  else if (a === 'import') { const f = t.files && t.files[0]; if (!f) return; f.text().then(txt => { importBackup(txt); render(); toast('Backup imported.'); }).catch(err => toast(err.message || 'That file could not be read.')); }
}
function onKey(e) {
  if (e.target.id === 'q-name' && ui.sugg.length) {
    const box = $('#sugg'); if (!box || box.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); ui.suggOn = (ui.suggOn + (e.key === 'ArrowDown' ? 1 : -1) + ui.sugg.length) % ui.sugg.length; box.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === ui.suggOn)); }
    else if (e.key === 'Enter' && ui.suggOn >= 0) { e.preventDefault(); pickSugg(ui.suggOn); }
    else if (e.key === 'Escape') box.hidden = true;
  } else if (e.key === 'Enter' && e.target.dataset && e.target.dataset.q) { e.preventDefault(); e.target.blur(); analyse(); }
}
export function init() {
  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  document.addEventListener('keydown', onKey);
  /* the suggestions close as soon as another field is used, so they never cover the form */
  document.addEventListener('focusin', e => { if (!e.target.closest('.sbox')) { const s = $('#sugg'); if (s && !s.hidden) { s.hidden = true; const n = $('#q-name'); if (n) n.setAttribute('aria-expanded', 'false'); } } });
  $('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
  render(); refreshSession();
}
