/* Firmament — checks the data files and says, in words, what is wrong with them. Run it after adding a tradition or a creature:
     node firmament/tools/check.mjs            what is wrong, then what the atlas holds
     node firmament/tools/check.mjs --table    the same counts as a Markdown table */
import { readFileSync, readdirSync } from 'node:fs';
import { check, checkCreatures, checkGaps, counts, prepare, prepareCreatures } from '../js/model.js';
import { WORDS } from '../js/i18n.js';
const dir = new URL('../data/', import.meta.url), json = p => JSON.parse(readFileSync(new URL(p, dir), 'utf8')), bad = [];
const ix = json('index.json'), T = ix.traditions.map(id => json(`traditions/${id}.json`)), C = json('creatures.json'), G = json('gaps.json');
for (const f of readdirSync(new URL('traditions/', dir))) if (!ix.traditions.includes(f.replace('.json', ''))) bad.push(`${f} is not listed in data/index.json`);
T.forEach((t, i) => { if (t.id !== ix.traditions[i]) bad.push(`${ix.traditions[i]}.json calls itself ${t.id}`); bad.push(...check(t)); }); bad.push(...checkCreatures(C, new Set(ix.traditions)), ...checkGaps(G));
/* a date is written once, in English; the app reads it in French word by word, so every word in it has to be one it knows */
for (const [f, src] of [...T.map(t => [t.id, t.sources]), ['creatures', C.sources]]) for (const [k, { y }] of Object.entries(src)) if (typeof y === 'string')
  for (const w of y.replace(/\d+(st|nd|rd|th|s)\b/g, '').match(/[A-Za-z]+\.?/g) || []) if (!WORDS[w] && !['in', 'the'].includes(w)) bad.push(`${f}: source ${k}: the date word "${w}" has no French. Use ${Object.keys(WORDS).join(', ')}, or write the date as [English, French]`);
T.forEach(prepare); prepareCreatures(C); const n = counts(T, C.creatures);
if (process.argv.includes('--table')) { console.log('| Tier | Tradition | Figures | Stories | Journeys | Entries | Sources |\n|---|---|---|---|---|---|---|'); for (const r of n.rows) console.log(`| ${r.tier} | ${r.n[0] && Array.isArray(r.n) ? r.n[0] : r.n} | ${r.beings} | ${r.stories} | ${r.journeys} | ${r.total} | ${r.sources} |`); }
else for (const r of n.rows) console.log(`tier ${r.tier}  ${r.id.padEnd(16)} ${String(r.beings).padStart(3)} figures ${String(r.stories).padStart(3)} stories ${String(r.journeys).padStart(2)} journeys  = ${r.total}`);
console.log(`\ntier 1: ${n[1].traditions} traditions, ${n[1].total} entries · tier 2: ${n[2].traditions} traditions, ${n[2].total} entries · tier 3: ${n[3].total} creatures and spirits`);
if (bad.length) { console.error('\n' + bad.map(b => '✗ ' + b).join('\n')); process.exit(1); } console.log('no problem found');
