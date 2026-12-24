/* The official code of a subdivision, from Natural Earth's ISO 3166-2 key: INSEE codes for France (FR-GP → 971), postal and
   ISO codes for US states and Länder, the current TERYT-based ISO codes for voivodeships (PL-MZ → 14). */
import { readFileSync } from 'node:fs';
import { DRILL } from './config.mjs';
import { csv } from './fetch.mjs';
const FR_ISO = { GP: '971', MQ: '972', GF: '973', RE: '974', YT: '976' };
const iso = new Map(JSON.parse(readFileSync(new URL('snapshot/wd-units.json', import.meta.url), 'utf8')).iso.map(r => [r.i, r.iso]));
const item = new Map(csv('admin1').filter(x => DRILL[x.iso_a2]).map(x => [x.iso_3166_2, x.wikidataid]));
export const unitCode = (k, ne) => { const s = ne.slice(3); return k === 'FR' ? FR_ISO[s] || s : k === 'PL' ? iso.get(item.get(ne)).slice(3) : s; };
