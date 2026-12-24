/* Firmament — what is remembered, on this device only: the language, the last pages opened, how fine the globe is drawn. */
export const KEY = 'firmament.v1';
const lang0 = () => ((typeof navigator !== 'undefined' && navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en');
const DEF = () => ({ v: 1, lang: lang0(), recent: [], ui: { tier: 0, hint: 0 } });
export let S = DEF();
export function load() { try { const x = JSON.parse(localStorage.getItem(KEY)); if (x && x.v === 1) { const d = DEF(); S = { ...d, ...x, recent: Array.isArray(x.recent) ? x.recent : [], ui: { ...d.ui, ...(x.ui || {}) } }; } } catch (e) { S = DEF(); } return S; }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private browsing: nothing to remember, nothing lost */ } }
export function remember(key) { S.recent = [key, ...S.recent.filter(k => k !== key)].slice(0, 6); save(); }
