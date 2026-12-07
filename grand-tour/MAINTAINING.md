# Grand Tour — maintenance notes

A personal atlas of five-star hotels, stayed at and wished for, graded your way. First draft built 14 Nov 2026; the plan is to improve it from real use.

## What is where

| File | What it does |
|------|--------------|
| `js/engine.js` | The ladder (grade from a nightly rate), the experience score, value for the grade, distance and bearing, filters, the stay figures. Pure functions. |
| `js/poster.js` | The art-deco poster drawn for every hotel, in SVG: the grade sets the hour and the palette, the pin sets the scene, the name seeds the details. Pure, no photo fetched. |
| `js/concierge.js` | The concierge's lines (at most four, each with one tap), the hotel the Atlas opens on, the member card and the journal. Pure. |
| `js/lookup.js` | Adding a hotel from its name or a link: link parsing (Booking.com, Expedia, Hotels.com, Tripadvisor, Google Maps, the hotel's site), the OpenStreetMap search as you type (Photon, falling back to Nominatim), the map's details (Nominatim) and what lies inside the grounds (Overpass), the drive (OSRM). |
| `js/atlas.js` | The drawings: the compass plate, the value chart, and the real map (loaded only when asked for). |
| `js/ui.js` | Every screen (Atlas, Stays, Grades, Settings) and the hotel form. |
| `js/store.js` | Saved state, the five example hotels, backup export and import. |
| `js/i18n.js` | English and French. |
| `test/*.test.mjs` | `node --test grand-tour/test/*.mjs` — 31 checks on invented figures (engine, drawings, concierge, posters, adding a hotel, both languages). |

## The ladder

Five grades of five stars, from the rate a hotel asks for a standard double in its main season:

| Grade | Name | Band per night | Par |
|-------|------|----------------|-----|
| I | Maison | under €250 | 60 |
| II | Grand Hôtel | €250–450 | 68 |
| III | Palace | €450–800 | 76 |
| IV | Sanctuaire | €800–1,500 | 84 |
| V | Légende | above €1,500 | 92 |

Names and bands are his to change on the Grades tab. A hotel takes its own grade if one was picked, else the grade of its season rate, else the grade of what was paid.

**Calibration (Nov 2026).** One hotel per grade, at the rate found for its main season: NH Collection Prague Carlo IV about €220 (I), Sofitel Munich Bayerpost about €300 (II), Hotel Sacher Salzburg about €520 (III), Bürgenstock Hotel & Alpine Spa about €1,300 (IV), Six Senses Crans-Montana about €1,700 in winter (V). His three reference hotels land in grades I, IV and V. A test keeps it that way. Re-check the sample once a year: there is no free source of live hotel prices.

## Experience and value

- Eight criteria scored 1 to 5: pool, sauna and spa, parking, gym, room, service, food, dog policy. Unscored criteria are left out. Each criterion has a weight (ignore, once, double, triple) on the Grades tab.
- Experience = weighted mean × 20, out of 100.
- Value for the grade = experience minus the par of the grade. The par (60, then +8 per grade) is a convention; once he has about ten stays it could be fitted to his own scores.
- A stay scoring 80 or more is "memorable". Cost per memorable night = everything spent on stays ÷ nights of the memorable stays.

## Several stays, own par, hikes nearby, ideas (Nov 2026)

- **Several stays** (`staysOf`, `newStay`): a hotel's own stay fields hold the latest stay; "Add another stay" moves it into `h.past` and opens the form for the new one. Stats count every stay (`visits`), nights and money included. Value for the grade and the ranking still read the latest stay.
- **Own par** (`fitPar`): least-squares line through (grade, experience) of every scored stay, earlier ones included; needs 10 stays over 3 grades and a rising line. "Use my own par" saves it in `S.par`; `usePar` applies it before every render.
- **Hikes nearby** (`hikesNear`): Cordée's catalogue (`../data/hikes.json`), hike starts within a rough 30-minute drive (straight line × 1.3 at 85 km/h), with the dog rule. Weekend ideas list the hotels with the most nearby hikes, wish-list hotels first.
- **Hotel ideas from Claude** (task `hotel_suggest` in `../ask.js`, answered in the person's own Claude app): five hotels within about five hours matching the criterion weights, with season rate; "Add to my wish list" creates the hotel with its pin, rate and facilities.
- **Candidates** (`js/candidates.js`): a public list filled and re-checked by the scheduled task "Grand Tour refresh" (2 April and 2 October), which also re-checks the calibration hotels below.

## The luxury redesign (Dec 2026)

The Atlas opens on a hero poster of one hotel: the stay booked next (with a countdown), else the nearest wish at least 45 minutes from home (`ESCAPE_MIN` in `concierge.js`: an escape means leaving home), else the best stay. Grades I to III draw a day poster with dark ink, IV and V a night poster with gold light.

**The Concierge** reads the atlas and keeps the four most useful lines, ranked: a stay ahead (countdown); the next escape (with the hikes from Cordée's catalogue within half an hour); six months or more since the last stay; the first of grades IV and V not yet stayed at, with the closest hotel that would unlock it; stays waiting for scores; the stay with the most value for its grade (or none above par yet); the criterion that keeps falling short (three or more criteria scored twice, the lowest under 3.6 and 0.8 below the best); an atlas of stays only asks for a wish. Each line has one button: open the hotel, score it, the Grades tab for the weights, the Stays tab, or Claude's hotel ideas. Words are `cc.*`, buttons `cca.*`; `*bold*` and `~gold figure~` are styled.

**Posters** (`poster.js`): palettes per grade (I dawn and sage, II sand afternoon, III champagne and rose dusk, IV emerald night, V onyx and gold with a halo around the moon). Scene from the pin: Alps box (lat 45.6–47.9, lon 5.6–16.6) and the fjords get three ranges, snow, a lake and the hotel on the shore; south of 44.6° (and the Atlantic edge) a sea at golden hour with a headland, palms and a sail; elsewhere a skyline with the hotel's facade, lit windows and lamps. A seeded random from the name places the sun and shapes the ridges and roofs, so the same hotel gets the same poster on every device. The crest carries a two-letter monogram (filler words such as Hotel, The, Spa skipped). `tall` adds sky above for the hero; `frame:false` drops the deco frame on thumbnails.

**Stays** opens on the member card (nights, countries from the last part of the place, grades unlocked I–V, memorable nights, member since; stays still ahead do not count) and the journal: every stay, earlier ones included, newest first, with a poster thumbnail and an experience ring coloured by value for the grade.

Motion: sections rise and figures count up once on arrival, the hero poster drifts slowly, the member card catches one sheen of light; a redraw from a filter or a field never animates, and reduced motion turns all of it off. Tab changes use View Transitions. At 980 px and wider the Atlas and Stays become a 12-column editorial grid (hero beside the concierge, compass sticky beside the collection).

## Adding a hotel (Dec 2026)

"+ Add a hotel" opens one search box. Type a name (results come as you type, hotels first, biased towards home; a hotel already in the atlas is marked and opens instead), or paste a link: Booking.com, Expedia, Hotels.com, Tripadvisor, Google Maps (its coordinates are used) or the hotel's own site. The link itself is never fetched; its address gives the name and town. Short links (maps.app.goo.gl, booking.com/Share) cannot be read: the app says so. On Android, the installed app is also a share target (manifest `share_target`): share a page from Booking.com or Chrome to Grand Tour and the search opens with it. `?add=name` does the same.

Picking a result fills, in parallel, with a tick per source: position and place (Photon), the drive by road (OSRM), stars, website and listed facilities (Nominatim `extratags`), and a look inside the grounds for a pool, sauna or spa, gym and car park (Overpass; only for hotels mapped as an area, and never a car park for a hotel drawn as a point). Any source that fails is skipped.

Booking.com and Expedia have no public API and refuse calls from other sites, so the season rate (which sets the grade), the dog policy and any facility the map lacks come from **Complete with Claude**: task `hotel_fill` in `ask.js` asks Claude, with web search, to read the hotel's Booking.com and Expedia pages and its site, in the person's currency, and the answer fills the sheet (rate, facilities, place, position if missing; stars, season and the pages it used go into the notes). The same button is offered straight from the search box when the map finds nothing. The sheet then saves in one tap; "All the details" opens the full form, and a hotel saved as stayed opens the form for dates and scores.

## The compass and the map

- The compass is the default view and works offline: home in the middle, each hotel at its true bearing, further out the longer the drive (square-root scale, rings every two hours).
- "Map" loads MapLibre from unpkg and the OpenFreeMap "positron" style. If either fails to load, the app says so and returns to the compass.
- "Find on the map" looks the name up with OpenStreetMap Nominatim, then asks OSRM for the drive from home. Without a routed time the drive is estimated: straight-line distance × 1.3 at 85 km/h, and shown as "about".
- Not exercised from the build machine (the sandbox blocks these hosts): the real map, the place lookup and the routed drive time. Their failure paths were tested.

## Data and privacy

State is one browser key, `grandtour.v1`, mirrored through `../cloud.js` under the app key `grandtour` once signed in. Nothing is saved until he changes something. The five example hotels are real; the two example stays carry invented dates and scores.

## Left for later (from the brief)

A chapter in the year in review across the apps.

## After a change

Run the tests, then bump `V` in `sw.js` so installed copies pick up the new files.
