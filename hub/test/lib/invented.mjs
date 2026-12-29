/* Invented accounts and invented figures for the checks. Nobody's data: Forge's and Nocturne's own example people, made-up savings, a made-up
   perfume house. days = how many days ago everything was last saved. */
import { demoState } from '../../../forge/js/demo.js';
import * as NS from '../../../nocturne/js/sleep.js';
export const ADA = '11111111-1111-4111-8111-111111111111', BEN = '22222222-2222-4222-8222-222222222222';
export const NOW = new Date(2026, 5, 17, 9, 30);   // a Wednesday morning, on the clock of whatever machine runs this
export function states(days = 0, now = NOW) {
  const day = NS.addDays(NS.localDate(now), -days), forge = demoState(day), n = NS.demo(day); delete forge.demo;
  return { forge,
    'safety-net': { v: 1, active: 'DE', profiles: { DE: { savings: 14200, essential: 1650, example: false } }, history: { DE: { [day.slice(0, 7)]: { s: 64, c: 14200 } } }, levels: { c: 'DE', cur: 'EUR', t: [4100, 9800, 15600, 23400] } },
    nocturne: { v: 1, target: 510, nights: n.nights, tags: n.tags, hard: n.hard, plan: { start: n.start, pace: 'steady', l0: null, wake: { work: null, weekend: null, off: null }, wind: 45 }, off: [], demo: false },
    sillage: { v: 1, bottles: [{ id: 'b1', house: 'Maison Exemple', name: 'Encens Inventé' }], wears: [{ id: 'w1', d: day, b: 'b1' }], sprays: 6 },
    meridien: { v: 1, streak: { n: 12, last: day }, best: { find: 4321 }, daily: {} },
    ladder: { v: 1, lang: 'en', cur: 'EUR', monthly: 1000, infl: 0, rule: 'order', log: [], inbox: '', rungs: [
      { id: 'r1', kind: 'custom', name: 'Roof repair', target: 2000, saved: 2000, due: null, pct: 20 }, { id: 'r2', kind: 'dog', name: '', target: 6000, saved: 2500, due: '2027-01', pct: 40 }, { id: 'r3', kind: 'etf', name: '', target: 25000, saved: 4000, due: null, pct: 40 }] } };
}
export const table = (owner = ADA, days = 0, now = NOW) => Object.entries(states(days, now)).map(([app, data]) => ({ owner, app, data, client_ts: new Date(+now - days * 864e5 - 36e5).toISOString() }));
