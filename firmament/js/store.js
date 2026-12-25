/* Firmament — what is remembered, on this device only: the language, the last pages opened, how fine the globe is drawn, the
   quiz records, the days in a row, and today's games as far as they went. */
export const KEY = 'firmament.v1';
const lang0 = () => ((typeof navigator !== 'undefined' && navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en');
const DEF = () => ({ v: 1, lang: lang0(), recent: [], ui: { tier: 0, hint: 0, key: 0 }, best: {}, daily: {}, streak: { n: 0, last: '' }, run: {} });
export let S = DEF();
export function load() { try { const x = JSON.parse(localStorage.getItem(KEY)); if (x && x.v === 1) { const d = DEF(); S = { ...d, ...x, recent: Array.isArray(x.recent) ? x.recent : [], ui: { ...d.ui, ...(x.ui || {}) }, best: { ...(x.best || {}) }, daily: { ...(x.daily || {}) }, streak: { ...d.streak, ...(x.streak || {}) }, run: { ...(x.run || {}) } }; } } catch (e) { S = DEF(); } return S; }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private browsing: nothing to remember, nothing lost */ } }
/* a finished game; says whether it beats an earlier best. The first game of the day is the one that counts for the day */
export function record(mode, value, today) {
  const old = S.best[mode], better = old === undefined || value > old; if (better) S.best[mode] = value;
  if (today) { const d = S.daily[today] = S.daily[today] || {}; if (d[mode] === undefined) d[mode] = value; for (const k of Object.keys(S.daily).sort().slice(0, -60)) delete S.daily[k]; }
  save(); return better && old !== undefined;
}
export function remember(key) { S.recent = [key, ...S.recent.filter(k => k !== key)].slice(0, 6); save(); }
