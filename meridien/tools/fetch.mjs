/* Downloads the open sources once, and keeps the small answers as snapshots in tools/snapshot (committed, so the build can
   be repeated without network and every figure can be traced). Usage:
     node fetch.mjs            everything
     node fetch.mjs worldbank  only that step (natural-earth | wd-countries | wd-population | wd-units | wd-france | worldbank | regions | laender | gus) */
import { mkdirSync, existsSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CACHE, NE_VERSION, NE_POV, DRILL } from './config.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)), SNAP = join(HERE, 'snapshot');
mkdirSync(CACHE, { recursive: true }); mkdirSync(SNAP, { recursive: true });
const UA = { 'User-Agent': 'geo-education-data-build/1.0' };
const today = new Date().toISOString().slice(0, 10);
/* curl rather than fetch(): it honours the machine's proxy and certificate settings */
const curl = (url, args = []) => execFileSync('curl', ['-sS', '--fail', '-L', '-m', '110', '-A', UA['User-Agent'], ...args, url], { maxBuffer: 1 << 28 });
const save = (name, o) => { writeFileSync(join(SNAP, name + '.json'), JSON.stringify(o, null, 0).replace(/\},\{/g, '},\n{') + '\n'); console.log('snapshot', name); };

/* ---------- Natural Earth (public domain) ---------- */
export const NE = {
  countries: `10m_cultural/ne_10m_admin_0_countries${NE_POV}`,
  admin1: '10m_cultural/ne_10m_admin_1_states_provinces',
  places: '10m_cultural/ne_10m_populated_places',
  relief: '50m_raster/GRAY_50M_SR_OB'
};
export const neDir = k => join(CACHE, 'ne-' + k + (k === 'countries' ? NE_POV : ''));
function naturalEarth() {
  for (const [k, p] of Object.entries(NE)) {
    const dir = neDir(k); if (existsSync(dir) && readdirSync(dir).length) continue;
    mkdirSync(dir, { recursive: true });
    const url = `https://naturalearth.s3.amazonaws.com/${k === 'relief' ? '' : NE_VERSION + '/'}${p}.zip`;
    writeFileSync(join(CACHE, k + '.zip'), curl(url));
    execFileSync('unzip', ['-qo', join(CACHE, k + '.zip'), '-d', dir]); console.log('natural earth', k);
  }
}

/* ---------- Wikidata (CC0) ---------- */
const sparql = q => JSON.parse(curl('https://query.wikidata.org/sparql', ['-H', 'Accept: application/sparql-results+json', '--data-urlencode', 'query=' + q]).toString()).results.bindings
  .map(b => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.value.replace('http://www.wikidata.org/entity/', '').replace(/^http:\/\/wikiba\.se\/ontology#(\w+)Rank$/, '$1')])));
const V = ids => ids.map(i => 'wd:' + i).join(' ');
const chunk = (a, n) => a.length ? [a.slice(0, n), ...chunk(a.slice(n), n)] : [];
export function csv(k) {                      // attribute table of a Natural Earth layer
  const dir = neDir(k), shp = readdirSync(dir).find(f => f.endsWith('.shp')), out = join(CACHE, k + NE_POV + '.json');
  if (!existsSync(out)) execFileSync(join(HERE, 'node_modules/.bin/mapshaper'), [join(dir, shp), '-each', 'KM2=this.area/1e6', '-drop', 'geometry', '-o', out, 'format=json'], { stdio: ['ignore', 'ignore', 'inherit'] });
  return JSON.parse(readFileSync(out, 'utf8'));
}
const label = v => `OPTIONAL{?${v} rdfs:label ?en FILTER(lang(?en)="en")} OPTIONAL{?${v} rdfs:label ?fr FILTER(lang(?fr)="fr")} OPTIONAL{?${v} rdfs:label ?mul FILTER(lang(?mul)="mul")}`;
const items = k => k === 'c' ? csv('countries').map(x => x.WIKIDATAID).filter(x => /^Q\d+$/.test(x)) : csv('admin1').filter(x => DRILL[x.iso_a2]).map(x => x.wikidataid).filter(x => /^Q\d+$/.test(x));
/* the query service cuts long answers off after a minute: small batches, no joins on references */
const batch = (ids, n, q) => chunk(ids, n).flatMap(k => sparql(q(V(k))));
const pop = ids => batch(ids, 50, v => `SELECT ?i ?v ?date ?rank WHERE { VALUES ?i { ${v} } ?i p:P1082 ?s . ?s ps:P1082 ?v ; pq:P585 ?date ; wikibase:rank ?rank . FILTER(YEAR(?date)>=2016) FILTER(?rank != wikibase:DeprecatedRank) }`);
const area = ids => batch(ids, 130, v => `SELECT ?i ?v ?unit ?rank WHERE { VALUES ?i { ${v} } ?i p:P2046 ?s . ?s psv:P2046 [ wikibase:quantityAmount ?v ; wikibase:quantityUnit ?unit ] ; wikibase:rank ?rank . FILTER(?rank != wikibase:DeprecatedRank) }`);
const cap = ids => batch(ids, 130, v => `SELECT ?i ?c ?rank ?start ?end WHERE { VALUES ?i { ${v} } ?i p:P36 ?s . ?s ps:P36 ?c ; wikibase:rank ?rank . FILTER(?rank != wikibase:DeprecatedRank) OPTIONAL{?s pq:P580 ?start} OPTIONAL{?s pq:P582 ?end} }`);
/* names and position of places; "mul" is Wikidata's label shared by all languages (Juneau, Poznań) */
const place = ids => batch([...new Set(ids)], 200, v => `SELECT ?i ?en ?fr ?mul (SAMPLE(?p) AS ?co) WHERE { VALUES ?i { ${v} } OPTIONAL{?i wdt:P625 ?p} ${label('i')} } GROUP BY ?i ?en ?fr ?mul`);
const WD = {
  'wd-countries': () => { const c = items('c'), k = cap(c); return { cap: k, place: place(k.map(x => x.c)), area: area(c),
    lang: batch(c, 130, v => `SELECT ?i ?code ?end WHERE { VALUES ?i { ${v} } ?i p:P37 ?s . ?s ps:P37/wdt:P218 ?code . OPTIONAL{?s pq:P582 ?end} }`),
    un: sparql('SELECT ?i WHERE { ?i p:P463 ?s . ?s ps:P463 wd:Q1065 . FILTER NOT EXISTS { ?s pq:P582 ?e } FILTER NOT EXISTS { ?i wdt:P576 ?d } }').map(x => x.i) }; },
  'wd-population': () => ({ pop: pop(items('c')) }),
  'wd-units': () => { const s = items('s'), k = cap(s), pl = csv('admin1').filter(x => x.iso_a2 === 'PL').map(x => x.wikidataid);
    const seat = sparql(`SELECT DISTINCT ?i ?c WHERE { VALUES ?i { ${V(pl)} } ?c p:P1376 ?s . ?s ps:P1376 ?i . FILTER NOT EXISTS { ?s pq:P582 ?e } }`);
    return { pop: pop(s), area: area(s), cap: k, seat, place: place([...k, ...seat].map(x => x.c)),
      iso: sparql(`SELECT ?i ?iso WHERE { VALUES ?i { ${V(s)} } ?i wdt:P300 ?iso }`),
      name: batch(s, 100, v => `SELECT ?i ?en ?fr ?mul ?de ?pl WHERE { VALUES ?i { ${v} } ${label('i')} OPTIONAL{?i rdfs:label ?de FILTER(lang(?de)="de")} OPTIONAL{?i rdfs:label ?pl FILTER(lang(?pl)="pl")} }`) }; },
  'wd-france': () => { const D = p => JSON.parse(readFileSync(join(HERE, 'node_modules/@etalab/decoupage-administratif/data', p + '.json'), 'utf8'));
    const seats = [...new Set([...D('departements'), ...D('regions')].map(x => x.chefLieu).filter(Boolean))];
    return { reg: sparql(`SELECT ?i ?insee ?en ?fr ?mul WHERE { ?i wdt:P31 wd:Q36784 ; wdt:P2585 ?insee . FILTER NOT EXISTS { ?i wdt:P576 ?d } ${label('i')} }`),
      seat: sparql(`SELECT ?insee (SAMPLE(?p) AS ?co) WHERE { VALUES ?insee { ${seats.map(x => `"${x}"`).join(' ')} } ?i wdt:P374 ?insee ; wdt:P625 ?p } GROUP BY ?insee`) }; }
};

/* ---------- World Bank, World Development Indicators (CC BY 4.0) ---------- */
function worldbank() {
  const get = ind => {
    const [meta, rows] = JSON.parse(curl(`https://api.worldbank.org/v2/country/all/indicator/${ind}?format=json&per_page=20000&mrnev=1`).toString());
    return { updated: meta.lastupdated, rows: Object.fromEntries(rows.filter(r => r.countryiso3code && r.value != null).map(r => [r.countryiso3code, [r.value, +r.date]])) };
  };
  save('worldbank', { asOf: today, pop: get('SP.POP.TOTL'), gdp: get('NY.GDP.MKTP.CD') });
}
/* the bank's older table of regions (last updated 2017), only for gaps: keyed by the HASC code Natural Earth also carries (PL.MZ) */
function regions() {
  const base = 'https://api.worldbank.org/v2/sources/50/country', ids = JSON.parse(curl(base + '?format=json&per_page=5000').toString()).source[0].concept[0].variable.map(v => v.id), out = {};
  for (const [k, c] of Object.entries(DRILL)) {
    const mine = ids.filter(i => i.startsWith(c.id + '_')); if (!mine.length) continue;
    for (const r of JSON.parse(curl(`${base}/${mine.map(encodeURIComponent).join(';')}/series/SP.POP.TOTL/time/all?format=json&per_page=20000`).toString()).source.data) {
      const v = Object.fromEntries(r.variable.map(x => [x.concept, x])), h = k + '.' + (/_[A-Z]{2}\.([A-Z]{2})_/.exec(v.Country.id) || [])[1], y = +v.Time.value; if (r.value != null && (!out[h] || out[h][1] < y)) out[h] = [r.value, y];
    }
  }
  save('wb-regions', { asOf: today, rows: out });
}

/* ---------- German Länder: Statistische Ämter des Bundes und der Länder ---------- */
function laender() {
  const page = curl('https://www.statistikportal.de/de/bevoelkerung/flaeche-und-bevoelkerung').toString(), text = h => h.replace(/<[^>]+>/g, '').replace(/&nbsp;|&#160;/g, ' ').replace(/\s+/g, ' ').trim();
  const cells = [...page.matchAll(/<table[\s\S]*?<\/table>/g)].map(m => [...m[0].matchAll(/<tr[\s\S]*?<\/tr>/g)].map(r => [...r[0].matchAll(/<t[hd][\s\S]*?<\/t[hd]>/g)].map(c => text(c[0]))));
  const read = head => {   // the first table with this heading and sixteen Länder
    for (const t of cells) { const y = t.flat().find(c => /^20\d\d$/.test(c)), rows = t.filter(r => r.length > 1 && /^\d[\d\s.,]*$/.test(r[1]) && !/^(Deutschland|Bundesländer|Insgesamt)$/.test(r[0])); if (y && rows.length === 16 && t.flat().some(c => head.test(c))) return { year: +y, rows: Object.fromEntries(rows.map(r => [r[0], +r[1].replace(/[\s.]/g, '').replace(',', '.')])) }; }
    throw new Error('the page has changed: no table for ' + head);
  };
  const pop = read(/Bevölkerungsstand/), area = read(/Gebietsfläche/); save('laender', { asOf: today, year: pop.year, areaYear: area.year, rows: Object.entries(pop.rows).map(([n, v]) => [n, area.rows[n], v]) });
}
/* ---------- Polish voivodeships: GUS, Local Data Bank API ---------- */
function gus() {
  /* two questions only: the years on offer, then the last of them. The API allows 1,000 a day or so per address and answers 429
     beyond that; its Retry-After header says how long to wait */
  const ask = path => JSON.parse(curl('https://bdl.stat.gov.pl/api/v1/' + path).toString());
  const one = v => { const m = ask(`variables/${v}?format=json&lang=en`), y = Math.max(...m.years), r = ask(`data/by-variable/${v}?format=json&unit-level=2&year=${y}&page-size=20`); if (r.results?.length !== 16) throw new Error('no data for ' + v); return { year: y, rows: r.results.map(x => [x.id, x.name, x.values[0].val]) }; };
  save('gus', { asOf: today, pop: one(72305) });
}

const STEPS = { 'natural-earth': naturalEarth, ...Object.fromEntries(Object.entries(WD).map(([k, f]) => [k, () => save(k, { asOf: today, ...f() })])), worldbank, regions, laender, gus };
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const want = process.argv.slice(2); let bad = 0;
  for (const [k, f] of Object.entries(STEPS)) if (!want.length || want.includes(k)) try { f(); } catch (e) { bad++; console.error(k + ': ' + String(e.message).split('\n')[0]); }
  if (bad) process.exitCode = 1;
}
