/* Hub — what is remembered on this device: the language. Nothing else, and never a figure. */
export const KEY = 'hub.v1';
const lang0 = () => (typeof navigator !== 'undefined' && navigator.language || 'en').toLowerCase().startsWith('fr') ? 'fr' : 'en';
export const S = { lang: lang0() };
export function load() { try { const x = JSON.parse(localStorage.getItem(KEY)); if (x && (x.lang === 'fr' || x.lang === 'en')) S.lang = x.lang; } catch (e) { /* first visit */ } return S; }
export function setLang(l) { S.lang = l === 'fr' ? 'fr' : 'en'; try { localStorage.setItem(KEY, JSON.stringify({ v: 1, lang: S.lang })); } catch (e) { /* private browsing */ } }
