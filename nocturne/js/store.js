/* Nocturne — state and persistence. Everything lives in one localStorage key; when the person has agreed to it on
   this device, the hub's cloud.js mirrors that key to their own Supabase account (app key "nocturne").
   Nothing here is ever written to the repository. */
export const KEY = 'nocturne.v1';
export const SYNC_FLAG = 'nocturne.sync';     // '1' = this device keeps Nocturne in the account, '0' = device only

const DEF = () => ({
  v: 1,
  lang: (navigator.language || 'en').toLowerCase().startsWith('fr') ? 'fr' : 'en',
  theme: 'night',
  target: 510,                                // 8 h 30
  activity: 'regular',                        // training load: light, regular, heavy, elite, or 'forge' (read from Forge)
  ifthen: {},                                 // evening date → 1 when the if-then plan was kept that evening
  nights: {},                                 // by wake date, see sleep.js
  tags: {},                                   // by wake date: { t: ['screen', …] or ['clean'], n: 'note' }
  hard: {},                                   // day of a hard training session → 1 (the night after it gets 15 min more)
  plan: { start: null, pace: 'steady', l0: null, wake: { work: null, weekend: null, off: null }, wind: 45 },
  off: [],                                    // time off: [{ a: 'YYYY-MM-DD', b: 'YYYY-MM-DD' }], by wake date
  imp: null,                                  // last import: { at, file, n, first, last, added, updated, bedOnly, sources }
  demo: false,
  ui: { tab: 'tonight', span: 28 }              // stays on the device (see main.js)
});

export let S = DEF();
function merge(base, x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return x ?? base;
  const out = { ...base };
  for (const [k, v] of Object.entries(x)) out[k] = (base && typeof base[k] === 'object' && !Array.isArray(base[k]) && base[k] !== null && k !== 'nights' && k !== 'tags' && k !== 'hard') ? merge(base[k], v) : v;
  return out;
}
/* Older saves: a single wake time, then the earlier plan (gain, conversion, frozen starting point). The wake times and the
   wind-down are kept; the glide path starts afresh, since it measures progress differently. Old tab names map to the
   new screens. */
const TAB_MAP = { bridge: 'tonight', plan: 'tonight', numbers: 'trends', nights: 'journal', guide: 'coach' };
function migrate(x) {
  const p = x.plan || {};
  if (typeof p.wake === 'number' || p.wake == null) p.wake = { work: p.wake ?? null, weekend: null, off: null };
  if ('gain' in p || 'conv' in p || 'base' in p) { delete p.gain; delete p.conv; delete p.base; p.start = null; p.l0 = null; }
  if (!p.pace) p.pace = 'steady';
  if (p.wind == null) p.wind = 45;
  x.plan = p;
  if (!Array.isArray(x.off)) x.off = [];
  if (!x.hard || typeof x.hard !== 'object') x.hard = {};
  if (x.activity === 'very') x.activity = 'elite';
  if (x.ui && TAB_MAP[x.ui.tab]) x.ui.tab = TAB_MAP[x.ui.tab];
  return x;
}
export function load() {
  try { const raw = localStorage.getItem(KEY); S = raw ? migrate(merge(DEF(), JSON.parse(raw))) : DEF(); } catch (e) { S = DEF(); }
  return S;
}
let timer = null;
const write = () => { timer = null; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.warn('save failed', e); window.dispatchEvent(new CustomEvent('nocturne:savefail')); } };
export function save(now) { clearTimeout(timer); if (now) write(); else timer = setTimeout(write, 250); }
/* write a pending change at once (the page is being closed or put in the background) */
export function flush() { if (timer) { clearTimeout(timer); write(); } }
export function reset() { S = DEF(); save(true); }
export function replaceAll(x) { S = migrate(merge(DEF(), x)); save(true); }

export const syncChoice = () => { try { return localStorage.getItem(SYNC_FLAG); } catch (e) { return null; } };
export const setSyncChoice = v => { try { localStorage.setItem(SYNC_FLAG, v); } catch (e) { } };

export function exportBackup() { return new Blob([JSON.stringify({ nocturne: 1, exported: new Date().toISOString(), state: { ...S, ui: undefined } })], { type: 'application/json' }); }
export function importBackup(text) {
  const x = JSON.parse(text);
  if (!x || !x.nocturne || !x.state) throw new Error('Not a Nocturne file');
  replaceAll({ ...x.state, ui: S.ui });
}
