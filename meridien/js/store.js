/* Méridien — what is remembered: language, scores, streak, last places looked up. One localStorage key, mirrored to the
   person's own account by the hub's cloud.js (app key "meridien"). Nothing is written until the person does something. */
export const KEY = 'meridien.v1';
const lang0 = () => ((typeof navigator !== 'undefined' && navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en');
const DEF = () => ({
  v: 1, lang: lang0(),
  best: {},                 // mode → best score (find, cap) or best time in ms (code, name)
  daily: {},                // 'YYYY-MM-DD' → { mode: score or ms }, the last 60 days
  streak: null,             // { last: 'YYYY-MM-DD', n }
  recent: [],               // the last places opened: 'c:FRA', 'u:FRA:dep:75'
  ui: { tier: 0, hint: 0 }  // stays on this device
});
export let S = DEF();
export let fresh = true;
export function load() {
  try { const raw = localStorage.getItem(KEY); if (raw) { const x = JSON.parse(raw); if (x && x.v === 1) { const d = DEF(); S = { ...d, ...x, best: x.best || {}, daily: x.daily || {}, recent: Array.isArray(x.recent) ? x.recent : [], ui: { ...d.ui, ...(x.ui || {}) } }; fresh = false; } } else { S = DEF(); fresh = true; } } catch (e) { S = DEF(); }
  return S;
}
let timer = null;
const write = () => { timer = null; try { localStorage.setItem(KEY, JSON.stringify(S)); fresh = false; } catch (e) { window.dispatchEvent(new CustomEvent('app:savefail')); } };
export function save(now) { clearTimeout(timer); if (now) write(); else timer = setTimeout(write, 250); }
export function saveUi() { if (!fresh) save(); }
export function flush() { if (timer) { clearTimeout(timer); write(); } }
export function reset() { S = { ...DEF(), lang: S.lang, ui: S.ui }; save(true); }
export function remember(key) { S.recent = [key, ...S.recent.filter(k => k !== key)].slice(0, 6); save(); }
/* a finished game; returns whether it beats the record. Lower is better for the speedrun. */
export function record(mode, value, today) {
  const low = mode === 'code' || mode === 'name', old = S.best[mode], better = old === undefined || (low ? value < old : value > old); if (better) S.best[mode] = value;
  if (today) { const d = S.daily[today] = S.daily[today] || {}; if (d[mode] === undefined) d[mode] = value; for (const k of Object.keys(S.daily).sort().slice(0, -60)) delete S.daily[k]; }
  save(); return better && old !== undefined;
}
