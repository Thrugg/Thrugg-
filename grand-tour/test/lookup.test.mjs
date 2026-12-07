/* Checks for adding a hotel from a name or a link: link parsing, OpenStreetMap answers, the whole lookup with the
   network stubbed, and Claude's Booking.com / Expedia answer as ask.js reads it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLink, photonUrl, parsePhoton, parseExtra, overpassQuery, parseOverpass, search, details, driveMin } from '../js/lookup.js';
import '../../ask.js';

test('links from Booking.com, Expedia, Hotels.com, Tripadvisor and Google Maps give the hotel and its town', () => {
  const b = parseLink('Look: https://www.booking.com/hotel/ch/burgenstock-hotel-amp-alpine-spa.en-gb.html?aid=1&checkin=2027-01-02');
  assert.equal(b.source, 'booking'); assert.equal(b.name, 'Burgenstock Hotel & Alpine Spa'); assert.equal(b.country, 'Switzerland');
  const e = parseLink('https://www.expedia.de/Luzern-Hotels-Burgenstock-Hotel-Alpine-Spa.h1234567.Hotel-Information?chkin=1');
  assert.equal(e.source, 'expedia'); assert.equal(e.name, 'Burgenstock Hotel Alpine Spa'); assert.equal(e.town, 'Luzern'); assert.equal(e.q, 'Burgenstock Hotel Alpine Spa, Luzern');
  assert.equal(parseLink('https://de.hotels.com/ho123456/hotel-sacher-salzburg-salzburg-oesterreich/').name, 'Hotel Sacher Salzburg Salzburg Oesterreich');
  const ta = parseLink('https://www.tripadvisor.de/Hotel_Review-g188090-d264950-Reviews-Hotel_Sacher_Salzburg-Salzburg_Austrian_Alps.html');
  assert.equal(ta.name, 'Hotel Sacher Salzburg'); assert.equal(ta.town, 'Salzburg');
  const g = parseLink('https://www.google.com/maps/place/B%C3%BCrgenstock+Hotel+%26+Alpine+Spa/@46.9965,8.379,17z/data=x');
  assert.equal(g.source, 'google'); assert.equal(g.name, 'Bürgenstock Hotel & Alpine Spa'); assert.equal(g.lat, 46.9965); assert.equal(g.lon, 8.379);
  assert.equal(parseLink('https://maps.app.goo.gl/abc123').source, 'short');
  assert.equal(parseLink('https://www.schloss-elmau.de/en/').q, 'Schloss Elmau');
  assert.deepEqual(parseLink('Six Senses Crans'), { q: 'Six Senses Crans', source: 'text' });
  assert.equal(parseLink(''), null);
});

test('Photon: hotels first, duplicates dropped, the town found, home used as a bias', () => {
  const j = { features: [
    { geometry: { coordinates: [8.38, 46.99] }, properties: { name: 'Bürgenstock', osm_key: 'place', osm_value: 'village', country: 'Switzerland', state: 'Nidwalden' } },
    { geometry: { coordinates: [8.37912, 46.99652] }, properties: { name: 'Bürgenstock Hotel & Alpine Spa', osm_key: 'tourism', osm_value: 'hotel', osm_type: 'W', osm_id: 77, city: 'Obbürgen', country: 'Switzerland', countrycode: 'CH' } },
    { geometry: { coordinates: [8.37912, 46.99652] }, properties: { name: 'Bürgenstock Hotel & Alpine Spa', osm_key: 'tourism', osm_value: 'hotel', osm_type: 'N', osm_id: 78, city: 'Obbürgen' } },
    { geometry: { coordinates: [] }, properties: { name: 'Broken' } } ] };
  const r = parsePhoton(j);
  assert.equal(r.length, 2); assert.equal(r[0].name, 'Bürgenstock Hotel & Alpine Spa'); assert.equal(r[0].hotel, true); assert.deepEqual(r[0].osm, { type: 'W', id: 77 }); assert.equal(r[0].town, 'Obbürgen'); assert.equal(r[1].town, 'Nidwalden');
  const u = new URL(photonUrl('Sacher', 'fr', { lat: 48.1372, lon: 11.5755 })); assert.equal(u.searchParams.get('lang'), 'fr'); assert.equal(u.searchParams.get('lat'), '48.137');
  assert.equal(new URL(photonUrl('x', 'it')).searchParams.get('lang'), null);
});

test('the map’s tags and what lies inside the grounds become facilities', () => {
  const x = parseExtra([{ extratags: { stars: '5S', website: 'https://example.org', swimming_pool: 'indoor', sauna: 'yes', dog: 'no', 'parking:fee': 'yes' }, address: { village: 'Obbürgen', country: 'Switzerland' } }]);
  assert.equal(x.stars, 5); assert.deepEqual(x.has, { pool: true, sauna: true, parking: true }); assert.equal(x.notHas.dog, true); assert.equal(x.town, 'Obbürgen');
  assert.equal(parseExtra([]), null);
  assert.match(overpassQuery({ type: 'W', id: 5 }), /way\(5\);map_to_area/); assert.match(overpassQuery({ type: 'R', id: 9 }), /rel\(9\)/);
  assert.ok(!/parking/.test(overpassQuery({ type: 'N', id: 1 }, 47, 11)), 'a point hotel never claims the town’s car park');
  assert.equal(overpassQuery(null, null, null), null);
  assert.deepEqual(parseOverpass({ elements: [{ tags: { leisure: 'swimming_pool' } }, { tags: { amenity: 'spa' } }, { tags: { amenity: 'parking' } }] }), { pool: true, sauna: true, parking: true });
});

const stub = routes => async url => { for (const [re, body] of routes) if (re.test(url)) { if (body instanceof Error) throw body; return { ok: true, json: async () => body }; } return { ok: false, status: 404, json: async () => ({}) }; };

test('the whole lookup: search, then map details and grounds; a source that fails is skipped, not fatal', async () => {
  const f = stub([[/photon/, { features: [{ geometry: { coordinates: [8.379, 46.9965] }, properties: { name: 'Bürgenstock Hotel', osm_key: 'tourism', osm_value: 'hotel', osm_type: 'W', osm_id: 77, city: 'Obbürgen', country: 'Switzerland' } }] }],
    [/nominatim.*lookup/, [{ extratags: { stars: '5', dog: 'no' }, address: { village: 'Obbürgen', country: 'Schweiz' } }]],
    [/overpass/, { elements: [{ tags: { leisure: 'swimming_pool' } }, { tags: { leisure: 'fitness_centre' } }] }],
    [/osrm/, { routes: [{ duration: 15000 }] }]]);
  const r = await search('Bürgenstock', { lang: 'en', fetchFn: f }); assert.equal(r[0].osm.id, 77);
  const steps = []; const d = await details(r[0], { fetchFn: f, onStep: (k, ok) => steps.push(k + ok) });
  assert.equal(d.stars, 5); assert.deepEqual(d.has, { pool: true, gym: true }); assert.equal(d.country, 'Schweiz'); assert.deepEqual(steps, ['osmtrue', 'groundstrue']);
  assert.equal(await driveMin({ lat: 48.1, lon: 11.5 }, 46.99, 8.37, f), 250);
  const down = stub([[/nominatim.*lookup/, new Error('down')], [/overpass/, new Error('down')], [/osrm/, new Error('down')]]);
  const d2 = await details(r[0], { fetchFn: down, onStep: (k, ok) => steps.push(k + ok) }); assert.deepEqual(d2.has, {}); assert.ok(steps.includes('osmfalse') && steps.includes('groundsfalse'));
  assert.equal(await driveMin({ lat: 48.1, lon: 11.5 }, 46.99, 8.37, down), null);
});

test('when Photon is down, Nominatim’s own search answers', async () => {
  const f = stub([[/photon/, new Error('down')], [/nominatim.*search/, [{ name: 'Hotel Sacher Salzburg', display_name: 'Hotel Sacher Salzburg, Salzburg, Austria', lat: '47.80', lon: '13.04', osm_type: 'way', osm_id: 3, category: 'tourism', type: 'hotel' }]]]);
  const r = await search('Sacher', { fetchFn: f }); assert.equal(r[0].name, 'Hotel Sacher Salzburg'); assert.equal(r[0].country, 'Austria'); assert.deepEqual(r[0].osm, { type: 'W', id: 3 });
});

test('Claude’s Booking.com and Expedia lookup: the question names them, and the answer is read back', () => {
  const { question, parse, TASKS } = globalThis.Ask;
  const q = question('hotel_fill', { name: 'Hotel Sacher Salzburg', place: 'Salzburg, Austria', home: { name: 'Munich', lat: 48.1, lon: 11.5 }, cur: 'CHF', url: 'https://www.booking.com/hotel/at/sacher-salzburg.html' });
  assert.match(q, /Booking\.com/); assert.match(q, /Expedia/); assert.match(q, /Currency for every amount: CHF/); assert.match(q, /booking\.com\/hotel\/at/);
  assert.ok(TASKS.hotel_fill.schema.required.includes('rate'));
  const a = parse('hotel_fill', 'Here it is:\n```json\n{"found":true,"name":"Hotel Sacher Salzburg","town":"Salzburg","country":"Austria","lat":47.8,"lon":13.04,"stars":5,"rate":520,"rate_low":390,"currency":"EUR","season":"July–August","pool":false,"sauna":true,"parking":true,"gym":true,"dogs":"welcome","drive_h":1.8,"website":"https://www.sacher.com","booking_url":null,"expedia_url":null,"note":null,"sources":[]}\n```');
  assert.equal(a.rate, 520); assert.equal(a.dogs, 'welcome');
  assert.ok(question('hotel_fill', {}).length > 200, 'survives an empty input');
});
