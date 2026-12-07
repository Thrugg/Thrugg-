/* Grand Tour — adding a hotel without typing it in. Three sources, all free and keyless, all called from the browser:
   1. Photon (OpenStreetMap search as you type, photon.komoot.io) finds the hotel and its position.
   2. Nominatim (OpenStreetMap) gives what the map knows about it: stars, website, pool, sauna, parking, dogs.
   3. Overpass (OpenStreetMap) looks inside the hotel's grounds for a pool, a sauna or spa, a gym, a car park.
   Booking.com and Expedia have no public API and refuse calls from other sites, so a link from them is read for the
   hotel's name and town, and the season rate comes from Claude (ask.js, task hotel_fill), which looks there.
   Everything that parses is pure and tested in node; the fetches take a fetch function so tests can stub them. */

const titleCase = s => s.replace(/(^|[\s&(/])(\p{L})/gu, (_, a, c) => a + c.toUpperCase());
const words = s => decodeURIComponent(String(s || '')).replace(/\+/g, ' ').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
const COUNTRY = { ch: 'Switzerland', at: 'Austria', de: 'Germany', it: 'Italy', fr: 'France', es: 'Spain', pt: 'Portugal', gb: 'United Kingdom', uk: 'United Kingdom', nl: 'Netherlands', be: 'Belgium', cz: 'Czechia', hr: 'Croatia', si: 'Slovenia', gr: 'Greece', mc: 'Monaco', li: 'Liechtenstein', lu: 'Luxembourg', dk: 'Denmark', se: 'Sweden', no: 'Norway', pl: 'Poland', hu: 'Hungary', ie: 'Ireland', mt: 'Malta', tr: 'Türkiye', ae: 'United Arab Emirates', us: 'United States', ma: 'Morocco' };

/* a pasted link or text → what to search for. Never fetches the link. */
export function parseLink(text) {
  const raw = String(text || '').trim(); if (!raw) return null;
  const m = raw.match(/https?:\/\/[^\s<>"]+/i);
  if (!m) return { q: raw.slice(0, 120), source: 'text' };
  let u; try { u = new URL(m[0]); } catch (e) { return { q: raw.slice(0, 120), source: 'text' }; }
  const host = u.hostname.replace(/^www\./, '').toLowerCase(), path = u.pathname;
  const out = (name, town, country, source, extra = {}) => { name = name ? titleCase(words(name)) : ''; town = town ? titleCase(words(town)) : ''; return { q: [name, town].filter(Boolean).join(', ') || raw.slice(0, 120), name, town, country: country || '', source, url: u.href, ...extra }; };
  /* booking.com/hotel/ch/burgenstock-hotel-amp-alpine-spa.en-gb.html */
  let x = host.includes('booking.') && path.match(/\/hotel\/([a-z]{2})\/([^/.]+)/i);
  if (x) return out(x[2].replace(/-amp-/g, '-&-'), '', COUNTRY[x[1].toLowerCase()] || '', 'booking');
  /* expedia.de/Luzern-Hotels-Burgenstock-Hotel-Alpine-Spa.h1234567.Hotel-Information */
  x = /expedia\.|hotels\.com|travelocity|orbitz/.test(host) && path.match(/\/([^/]+?)-(?:Hotels|Hotel|Hôtels|Hoteles|Alberghi)-([^/]+?)\.h\d+\./i);
  if (x) return out(x[2], x[1], '', host.includes('hotels.com') ? 'hotels' : 'expedia');
  /* hotels.com/ho123456/burgenstock-hotel-alpine-spa-obburgen-switzerland/ */
  x = host.includes('hotels.com') && path.match(/\/ho\d+\/([^/]+)/i);
  if (x) return out(x[1], '', '', 'hotels');
  /* tripadvisor.de/Hotel_Review-g188090-d1234-Reviews-Burgenstock_Hotel_Alpine_Spa-Obburgen_Canton_of_Nidwalden.html */
  x = host.includes('tripadvisor.') && path.match(/Reviews-([^-]+)-([^.]+)\.html/i);
  if (x) return out(x[1], x[2].split('_').slice(0, 1).join(' ').replace(/_/g, ' '), '', 'tripadvisor');
  /* google.com/maps/place/Bürgenstock+Hotel/@46.99,8.37,17z */
  x = /google\.|goo\.gl/.test(host) && path.match(/\/place\/([^/]+)(?:\/@(-?\d+\.\d+),(-?\d+\.\d+))?/);
  if (x) return out(x[1], '', '', 'google', x[2] ? { lat: Number(x[2]), lon: Number(x[3]) } : {});
  /* a short link (maps.app.goo.gl, booking.com/Share-…) cannot be opened from here */
  if (/goo\.gl|app\.goo|booking\.com\/Share|expe\.app|bit\.ly/.test(host + path)) return { q: '', source: 'short', url: u.href };
  /* the hotel's own site: its domain is usually its name */
  const base = host.split('.').slice(-2, -1)[0] || host;
  return out(base.replace(/(hotel|resort)s?$/i, ' $1'), '', '', 'site');
}

/* ---------- Photon: search as you type ---------- */
const HOTELISH = new Set(['hotel', 'resort', 'motel', 'guest_house', 'chalet', 'apartment', 'hostel', 'spa']);
export function photonUrl(q, lang, near) {
  const p = new URLSearchParams({ q: String(q).slice(0, 120), limit: '10' });
  if (['en', 'fr', 'de'].includes(lang)) p.set('lang', lang);
  if (near && isFinite(near.lat) && isFinite(near.lon)) { p.set('lat', Number(near.lat).toFixed(3)); p.set('lon', Number(near.lon).toFixed(3)); }
  return 'https://photon.komoot.io/api/?' + p;
}
export function parsePhoton(json) {
  const feats = (json && Array.isArray(json.features)) ? json.features : [], seen = new Set(), out = [];
  for (const f of feats) {
    const p = f.properties || {}, c = (f.geometry && f.geometry.coordinates) || [];
    if (!p.name || !isFinite(c[0]) || !isFinite(c[1])) continue;
    const hotel = (p.osm_key === 'tourism' && HOTELISH.has(p.osm_value)) || (p.osm_key === 'leisure' && p.osm_value === 'resort') || (p.osm_key === 'amenity' && p.osm_value === 'spa');
    const town = p.city || p.town || p.village || p.locality || p.district || p.county || p.state || '';
    const key = (p.name + '|' + town).toLowerCase(); if (seen.has(key)) continue; seen.add(key);
    out.push({ name: p.name, town, country: p.country || '', cc: (p.countrycode || '').toLowerCase(), lat: Math.round(c[1] * 1e5) / 1e5, lon: Math.round(c[0] * 1e5) / 1e5, osm: p.osm_type && p.osm_id ? { type: String(p.osm_type)[0].toUpperCase(), id: p.osm_id } : null, kind: p.osm_value || '', hotel });
  }
  return out.sort((a, b) => (b.hotel ? 1 : 0) - (a.hotel ? 1 : 0)).slice(0, 7);
}

/* ---------- Nominatim: what the map says about the hotel ---------- */
export const nominatimUrl = (osm, lang) => `https://nominatim.openstreetmap.org/lookup?format=jsonv2&extratags=1&addressdetails=1&accept-language=${lang === 'fr' ? 'fr' : 'en'}&osm_ids=${osm.type}${osm.id}`;
const yes = v => v != null && !/^(no|none|0|false)$/i.test(String(v));
const no = v => v != null && /^(no|none|false)$/i.test(String(v));
export function parseExtra(json) {
  const r = Array.isArray(json) ? json[0] : json; if (!r) return null;
  const tg = r.extratags || {}, has = {}, notHas = {};
  const pick = (k, keys) => { for (const key of keys) { if (yes(tg[key])) { has[k] = true; return; } if (no(tg[key])) notHas[k] = true; } };
  pick('pool', ['swimming_pool', 'pool', 'leisure:swimming_pool', 'amenity:swimming_pool']);
  pick('sauna', ['sauna', 'spa', 'leisure:sauna', 'amenity:spa', 'wellness']);
  pick('gym', ['fitness_centre', 'gym', 'leisure:fitness_centre', 'fitness']);
  pick('parking', ['parking', 'amenity:parking', 'parking:fee']);
  pick('dog', ['dog', 'pets', 'pets_allowed', 'dogs']);
  const stars = parseInt(String(tg.stars || '').replace(/[^\d]/g, ''), 10);
  const a = r.address || {};
  return { stars: stars >= 1 && stars <= 7 ? stars : null, website: tg.website || tg['contact:website'] || '', rooms: Number(tg.rooms) || null, has, notHas,
    town: a.city || a.town || a.village || a.municipality || a.county || '', country: a.country || '' };
}

/* ---------- Overpass: what lies inside the grounds ---------- */
export function overpassQuery(osm, lat, lon) {
  const kinds = ['nwr(area.a)[leisure=swimming_pool]', 'nwr(area.a)[leisure=sauna]', 'nwr(area.a)[amenity=spa]', 'nwr(area.a)[leisure=fitness_centre]', 'nwr(area.a)[amenity=parking]'];
  if (osm && (osm.type === 'W' || osm.type === 'R')) return `[out:json][timeout:12];${osm.type === 'W' ? 'way' : 'rel'}(${osm.id});map_to_area->.a;(${kinds.join(';')};);out tags 40;`;
  /* a hotel drawn as a point: only what touches it, and never a car park (the city's own) */
  if (lat !== null && lon !== null && lat !== '' && isFinite(lat) && isFinite(lon)) return `[out:json][timeout:12];(nwr(around:45,${lat},${lon})[leisure=swimming_pool];nwr(around:45,${lat},${lon})[leisure=sauna];nwr(around:45,${lat},${lon})[leisure=fitness_centre];);out tags 40;`;
  return null;
}
export const overpassUrl = q => 'https://overpass-api.de/api/interpreter?data=' + encodeURIComponent(q);
export function parseOverpass(json) {
  const has = {};
  for (const e of (json && json.elements) || []) {
    const tg = e.tags || {};
    if (tg.leisure === 'swimming_pool') has.pool = true;
    if (tg.leisure === 'sauna' || tg.amenity === 'spa' || tg.amenity === 'public_bath' || tg.sauna === 'yes') has.sauna = true;
    if (tg.leisure === 'fitness_centre' || tg.sport === 'fitness') has.gym = true;
    if (tg.amenity === 'parking') has.parking = true;
  }
  return has;
}

/* ---------- the whole lookup for one picked result ---------- */
async function getJson(fetchFn, url, ms = 9000) {
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, t = ctl ? setTimeout(() => ctl.abort(), ms) : null;
  try { const r = await fetchFn(url, ctl ? { signal: ctl.signal } : undefined); if (!r.ok) throw new Error('http ' + r.status); return await r.json(); }
  finally { if (t) clearTimeout(t); }
}
export async function search(q, { lang, near, fetchFn = fetch } = {}) {
  try { return parsePhoton(await getJson(fetchFn, photonUrl(q, lang, near))); }
  catch (e) {
    /* Photon down: Nominatim's own search, slower and without typing ahead */
    const j = await getJson(fetchFn, `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=${lang === 'fr' ? 'fr' : 'en'}&q=${encodeURIComponent(q)}`);
    return (Array.isArray(j) ? j : []).map(x => ({ name: x.name || String(x.display_name || '').split(',')[0], town: String(x.display_name || '').split(',').slice(1, 2).join('').trim(), country: String(x.display_name || '').split(',').pop().trim(), cc: '', lat: Number(x.lat), lon: Number(x.lon), osm: x.osm_type ? { type: x.osm_type[0].toUpperCase(), id: x.osm_id } : null, kind: x.type || '', hotel: x.category === 'tourism' })).filter(x => isFinite(x.lat) && isFinite(x.lon));
  }
}
/* details: each source is optional; whatever answers is kept, and each step is reported through onStep */
export async function details(pick, { lang, fetchFn = fetch, onStep = () => { } } = {}) {
  const out = { has: {}, notHas: {}, stars: null, website: '', town: pick.town, country: pick.country };
  if (pick.osm) {
    try { const x = parseExtra(await getJson(fetchFn, nominatimUrl(pick.osm, lang))); if (x) { Object.assign(out.has, x.has); Object.assign(out.notHas, x.notHas); out.stars = x.stars; out.website = x.website; out.town = x.town || out.town; out.country = x.country || out.country; } onStep('osm', true); }
    catch (e) { onStep('osm', false); }
  }
  const q = overpassQuery(pick.osm, pick.lat, pick.lon);
  if (q) { try { const h = parseOverpass(await getJson(fetchFn, overpassUrl(q), 13000)); for (const k in h) if (!out.notHas[k]) out.has[k] = true; onStep('grounds', true); } catch (e) { onStep('grounds', false); } }
  return out;
}
/* the drive from home by road (OSRM), in minutes, or null */
export async function driveMin(home, lat, lon, fetchFn = fetch) {
  try { const j = await getJson(fetchFn, `https://router.project-osrm.org/route/v1/driving/${home.lon},${home.lat};${lon},${lat}?overview=false`); const s = j && j.routes && j.routes[0] && j.routes[0].duration; return s > 0 ? Math.round(s / 60) : null; }
  catch (e) { return null; }
}
/* "Obbürgen, Switzerland" from what we have */
export const placeOf = (town, country) => [town, country].filter(Boolean).join(', ');
