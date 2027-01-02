# Our apps

**All apps on one page:** https://thrugg.github.io/Thrugg-/apps/

| App | What it does | Link | Sync |
|---|---|---|---|
| Cordée | Hikes in the Alps: 3D map, weather, dog filter, logbook | https://thrugg.github.io/Thrugg-/ | Yes |
| Safety Net Score | Emergency fund sized to unemployment insurance in 16 countries; a Storm test that runs everything you own (cash, funds, shares, gold, pension) through five crises, from a recession to the AI shift, sized to your country and how exposed your work is to AI; a Fortress plan for where each euro belongs, with one-tap moves; plus the monthly strategy, goals, move planner, relocation sprints and a salary board (what one job pays in 26 cities after tax and rent) | https://thrugg.github.io/Thrugg-/safety-net/ | Yes |
| Gains & Greeks | Investor tax desk, country comparison, options lab | https://thrugg.github.io/Thrugg-/gains-greeks/ | Yes |
| Forge | Your daily number with a fuel ring, weekly signals (pace against the plan, protein, steps, sleep, resting heart rate) and a projected trend; physique tracking with a body-fat history (Renpho, typed or Apple Health), records ranked from Hobbit to Olympian God | https://thrugg.github.io/Thrugg-/forge/ | Yes (photos stay on the phone) |
| Nocturne | A sleep coach for athletes: your real trend, a goal that rises by small weekly steps, verdicts with a margin, readiness, tonight’s lights-out and what costs you sleep | https://thrugg.github.io/Thrugg-/nocturne/ | Yes, once switched on in its Settings |
| Seuil | Rent or buy, for any place: the year buying wins, as a range, with every cost counted | https://thrugg.github.io/Thrugg-/seuil/ | Yes, sign in from its Settings |
| The Funds Ladder | Money targets as a ladder: what comes next, when each rung lands, what misses its date and what would fix it | https://thrugg.github.io/Thrugg-/ladder/ | Yes, sign in from its Settings |
| Grand Tour | Five-star hotels stayed at and wished for, added from a name or a Booking.com / Expedia link, each with its own art-deco poster, a concierge that suggests the next escape, a member card and a journal of stays, on a five-grade ladder with value for the grade | https://thrugg.github.io/Thrugg-/grand-tour/ | Yes, sign in from its Settings |
| Sillage | Fragrance wardrobe: today's pick from the weather, cost per wear, what to sample next | https://thrugg.github.io/Thrugg-/sillage/ | Yes, sign in from its Settings |
| Tandem | Ten minutes a day of Polish and German on one spaced-repetition engine, for two learners who check each other's language | https://thrugg.github.io/Thrugg-/tandem/ | Yes, sign in from its Settings |
| BridgeLab | A price, volume and mix bridge with sliders on an invented portfolio, and the order-of-effects trap | https://thrugg.github.io/Thrugg-/bridgelab/ | Yes, sign in from its Settings |
| Révélateur | A photo editor that analyses each photo on the phone, adjusts it for its type (portrait, landscape, food, night…) and the look it already has, then learns your taste | https://thrugg.github.io/Thrugg-/revelateur/ | Taste and presets, sign in from its Settings (photos stay on the device) |
| Écurie | Any car (typed in, or read from an ad screenshot on the phone) with its year, power, mileage and options: what it is worth, what it costs at your mileage, what falls due, whether the asking price is fair, whether your finances (Safety Net Score) carry it, and four scores out of 100. Replaces Prüfstand | https://thrugg.github.io/Thrugg-/ecurie/ | Yes, sign in from its Profile |
| Prisme | Tech advisor for Germany or France: a PC builder that picks parts for your goal and budget and checks they fit (socket, card length, cooler, power supply, balance, frame rates), ready-made PCs with a fair-price check (offers found by Claude, or read from a pasted spec list or screenshot), monitor and TV matchers (cable bandwidth, sharpness at your distance, OLED burn-in risk), shortlists for phones, headphones, soundbars, laptops and tablets, your gear with warranty and value, a price watch list, when to buy, daily headlines | https://thrugg.github.io/Thrugg-/prisme/ | Yes, sign in from its Profile |
| Passeport | Paris on a 3D map: 274 places coloured by kind and graded 1 to 5, a photo of each, the 2026 Christmas lights and events by date, car parks and a trip planner for drivers (with a ready-made Christmas fortnight by car), a briefing each day (closures on your plan, golden hour, last days of events, the nearest stamp for a badge) and a passport you stamp by validating visits with your own photos | https://thrugg.github.io/Thrugg-/passeport/ | Yes, sign in from its Settings (photos stay on the phone) |
| Méridien | The Earth in your hand: a 3D globe with the real day and night of the moment and city lights, every country with its figures (each with its year and source), the regions and departments of France with their codes, US states, German Länder and Polish voivodeships, true-scale comparison of two countries, and quizzes (find the country, capitals, department codes against the clock) with a daily challenge to share; in French and English, works offline | https://thrugg.github.io/Thrugg-/meridien/ | Yes, for the scores, sign in from its About panel |
| Firmament | An atlas of the world’s gods, spirits and stories, people by people: a globe with a star where each tradition is told, a constellation for each family of gods to tap through, journeys stop by stop, and 79 creatures pinned where they live; ten traditions in depth, eighteen regional ones, every entry with its sources and a mark on what is known only from the colonial period; in French and English, works offline | https://thrugg.github.io/Thrugg-/firmament/ | Nothing to sync |
| Our year | Every app's year on one page: hikes, hotel stays, nights, wears, records, savings, practice and photos | https://thrugg.github.io/Thrugg-/year/ | Reads what the apps saved on the device |
| Forkcast | Snap a meal, get the nutrition (opens in Claude) | https://claude.ai/artifact/5wenBM41wM6kANsCCpzwRN | In Claude |

**On the iPhone:** open a link in Safari, tap Share, then **Add to Home Screen**. It opens full-screen like an app. On a Mac, bookmark it (or in Safari, File → Add to Dock).

**Adding an app later:** put it in its own folder (like `safety-net/`), add a row to the table above and a card to `apps/index.html`. For an app copied from a claude.ai artifact, `tools/port_apps.py` adds the Home Screen icon and cloud sync.

# Cordée

A hiking app for mountain and lake hikes in Bavaria, Austria, Switzerland and the Dolomites: a 3D map, the weather at the trailhead and at the top of every hike, a dog filter, and a shared logbook of the hikes you've done.

## Saving and syncing (all apps)

Everything you enter is saved automatically on the device. Sign in once on each device (Cordée: Settings → Sync; Safety Net Score: the cloud button at the top right; Gains & Greeks: the "Sign in to sync" button at the bottom left; Forge, Nocturne, Seuil, The Funds Ladder, Grand Tour, Sillage, Tandem, BridgeLab, Révélateur, Écurie, Passeport and Méridien: in their own Settings, Profile or About panel) and the apps keep the same data on the Mac and the iPhone. On the iPhone, each app added to the Home Screen asks for the sign-in once. The sync runs on Supabase (`tools/supabase-setup.sql`, settings in `cloud.js`).

Your logbook, names, settings and inputs live in your browser and your own Supabase project, never in this repository.

Two devices are merged field by field: a change made on one device never undoes a different change made on the other, and when both changed the same field the later one wins. Which tab or filter is open stays on each device.

### Two accounts on one device

A browser holds the data of one account at a time, for all apps together, and `cloud.device` in its storage says whose. When a different account signs in, everything of the first is put away under `cloud.kept.<account>.`, nothing of it is shown, merged or uploaded, and it comes back whole, unsynced changes included, when that account returns. Photos that never leave the device are kept in one store per account. Signing out alone puts nothing away: the data stays on the device, as it always did. What is put away can still be read by someone who opens the browser's own tools, so for real privacy between two people use two browser profiles.

For whoever changes an app: a new `localStorage` key goes into the lists at the top of `cloud.js`, or into the list of the device's own keys in `tests/accounts.test.mjs`, which fails until it is in one of them. A page that reads the apps' data loads `cloud.js` before anything else. An IndexedDB store is opened by the name `Cloud.db('name')` gives.

Before 29 December 2026 the apps did not tell accounts apart, and a second account could receive the first one's data. `tools/check-accounts.sql` shows whether that happened; it only reads.

## Live prices in the options lab (one-time setup, about 5 minutes)

Gains & Greeks can fill in the last price of a symbol on any device, the phone included, through a small function in your own Supabase project. It answers only when you are signed in to sync.

1. Open your project in the Supabase dashboard → **Edge Functions** → **Deploy a new function** → **Via editor**.
2. Name it exactly `quote`.
3. Replace the example code with the content of [`supabase/functions/quote/index.ts`](supabase/functions/quote/index.ts) and press **Deploy**. Leave "Verify JWT" switched on. No keys or secrets are needed.

After that, the **Fetch** button appears in the options lab whenever you are signed in, and the price fills in when you change the symbol. Prices come from Yahoo Finance (Stooq as a fallback for US symbols) and are delayed or last close. Until the function exists, the app shows the Yahoo and TradingView links as before.

## Ask Claude (nothing to set up)

Sillage (similar fragrances, your scent profile, what to buy next), Seuil (price and rent for a place), Grand Tour (hotel ideas, and filling in a hotel from Booking.com and Expedia) and Écurie (researching a car, checking live ads, reading an ad screenshot) ask Claude through your own Claude app, on your Claude plan: no API key, no server, no extra bill. The app writes the question; you paste it into a new chat (web search on; for an ad, attach the screenshot), copy Claude's answer and paste it back, and the app fills itself in. The questions and the shape of each answer are in [`ask.js`](ask.js), checked by `tests/ask.test.mjs`.

Prisme's headlines are collected every morning by a GitHub Action ([`tools/prisme_news.mjs`](tools/prisme_news.mjs)) and its prices are refreshed every week by a scheduled task.

Écurie also has a weekly list: cars added to [`ecurie/data/requests.md`](ecurie/data/requests.md) are researched every Wednesday evening and join its checked list.

## Tandem for two (one-time setup, about 3 minutes)

Tandem works alone. To flag cards for each other, each learner signs in with their own account and one table is added to your Supabase project:

1. Supabase dashboard → **SQL Editor** → New query → paste the content of [`tandem/supabase.sql`](tandem/supabase.sql) → **Run**. Safe to run again.
2. If your partner has no account yet: **Authentication → Users → Add user** (email and password).
3. In Tandem on your phone: **Together → Create a tandem code → Send the code**. Your partner opens the link on hers, signs in, and joins.

Each learner can only write their own row, and only the two people on a code can read it. What travels: name, colour, the flagged cards, the answers, and the week's totals. Decks, review history and your own cards stay private.

## Routes traced on GitHub

The route line of every hike is traced on GitHub's machines every Tuesday night and whenever the catalogue changes (`.github/workflows/trace-routes.yml`), and published as `data/routes.json`. Phones use those lines directly, so a hike opens with its line at once and needs no routing server. A hike you edited, or a GPX you imported, keeps its own line. To run it by hand: Actions tab → **Trace hike routes** → **Run workflow**.

## Checks and the yearly rule update

`node --test tests/*.mjs` runs the checks: Cordée (scores, filters, picks, offline packs, service worker, logo, and that entries survive), sync between two simulated devices, two accounts on one device, and both finance engines against published reference figures. Run it before every change to `cloud.js`, Safety Net Score or Gains & Greeks.

Nocturne has its own checks on invented data (Health import, the glide path, verdicts, debt, readiness, tonight’s schedule, regularity index): `node --test nocturne/test/*.mjs`. Its notes are in [`nocturne/MAINTAINING.md`](nocturne/MAINTAINING.md).

Seuil, The Funds Ladder, Grand Tour, Sillage, Tandem, BridgeLab, Révélateur, Écurie and Prisme have their own checks on invented data, and Passeport, Méridien and Firmament on the data they ship: `node --test seuil/test/*.mjs ladder/test/*.mjs grand-tour/test/*.mjs sillage/test/*.mjs tandem/test/*.mjs bridgelab/test/*.mjs revelateur/test/*.mjs ecurie/test/*.mjs prisme/test/*.mjs passeport/test/*.mjs meridien/test/*.mjs firmament/test/*.mjs`. Each folder has a `MAINTAINING.md` with how it works and what to re-check: [`seuil/`](seuil/MAINTAINING.md) (country rules, once a year), [`ladder/`](ladder/MAINTAINING.md), [`grand-tour/`](grand-tour/MAINTAINING.md) (grade bands, once a year), [`sillage/`](sillage/MAINTAINING.md), [`tandem/`](tandem/MAINTAINING.md) (decks: only add cards at the end), [`bridgelab/`](bridgelab/MAINTAINING.md) (synthetic data only), [`revelateur/`](revelateur/MAINTAINING.md) (the auto rules to tune), [`ecurie/`](ecurie/MAINTAINING.md) (car list and market prices, refreshed by a scheduled task), [`prisme/`](prisme/MAINTAINING.md) (catalogue and prices, refreshed weekly), [`passeport/`](passeport/MAINTAINING.md) (the Paris guide: event dates and closures to refresh each season), [`firmament/`](firmament/MAINTAINING.md) (the fields of a tradition or a creature, and what stays out).

The rules in Safety Net Score and Gains & Greeks are updated once a year, in January: see [`RULES.md`](RULES.md).

## The catalogue: what is added, and how fresh it is

Hikes are added and corrected by hand or by Claude when someone asks for it. Nothing adds them on a schedule. The last hikes were added on 15 November 2026 (166 in all).

- The line under the hike list says how many hikes there are and when one was last added or re-checked. It is read from the catalogue itself (the newest `ad` or `ck` date). After 60 days without a change a warning appears there.
- Each hike says under **Sources** when its figures were last checked, or plainly that they were not.
- To ask for a hike: in the app, **Ask for a hike** (under the list), or add a line to [`data/requests.md`](data/requests.md). It is read the next time the catalogue is worked on.
- New hikes get a **New** badge for 30 days.
- What changed: [`data/changelog.md`](data/changelog.md).
- The rules each new hike follows: [`MAINTAINING.md`](MAINTAINING.md).

## This weekend

The app opens on up to three picks for the coming Saturday and Sunday (**Today** is one tap away in the week), from your home base. The full list with its search and filters is right below.

The points are plain arithmetic out of 100, and every pick opens to show them: weather at the top, drive, daylight, dog, season and snow, each with its source and time. An input that is missing earns nothing, is listed as unknown, and its sentence is left out. What speaks against a hike (too little daylight, out of season, snow at the top, dogs not allowed) is written on the card and puts the hike behind those with nothing against them. Nothing is hidden. When the forecast can't be loaded, the page says so and ranks on the rest.

## Pictures

A hike shows either one photo of its summit, lake, hut or gorge from Wikimedia Commons, with author and licence under it, or a poster the app draws from the elevation of its traced line. 102 hikes have a photo and 64 a poster (January 2027). The photos are listed in [`data/photos.json`](data/photos.json). They load from Wikimedia and are kept on the device once seen.

## Exposure

`ex` in the catalogue says whether a route is exposed: none, some or serious, with the source that says so. It is separate from the grade. It is filled in for 11 of the 166 hikes, where a source already linked in the catalogue says it in so many words; the others show "Exposure: not known". The filter **No serious exposure** keeps the unknown ones, marked, unless you also tick **Only hikes where that is known**.

## How it's made

- `index.html` is the whole app, built from `src/` and `data/hikes.json` by `python3 tools/build.py` (which also checks every hike). The app also reads `data/hikes.json` live, so a fix to that file shows up even before the page is rebuilt.
- Free services, no keys: map tiles from OpenFreeMap and OpenTopoMap, Esri satellite imagery and swisstopo maps, terrain from the AWS open terrain tiles, weather and elevation from Open-Meteo, routes from BRouter (FOSSGIS OSRM as fallback), drive times from the OSRM demo server, photos from Wikimedia Commons, places from Nominatim and Overpass, the trails overlay from Waymarked Trails. Map data © OpenStreetMap contributors.
- The libraries are in [`vendor/`](vendor/) with their licences: MapLibre GL, maplibre-contour, Supabase and Tesseract. Only the text recognition still fetches its engine and its English word list from jsDelivr, the first time you read a screenshot.
- The logo is [`src/logo/cordee.svg`](src/logo/cordee.svg), and the apps page has its own, [`src/logo/apps.svg`](src/logo/apps.svg). `tools/build.py` draws the icons and the mark in the header from them.
- `sw.js` answers only for Cordée's own files. The other apps on this site have their own.
- The version is at the bottom of **Settings**. When a newer one is out, a bar offers it: one tap, one reload.

## More like this, GPX out, and Forge

- **More like this**: every hike shows three similar ones you have not done (same kind of area, grade, tags, length and climb, and dog rules). The logbook adds "More like the hikes you loved", from the hikes you gave 4 or 5 stars.
- **GPX**: the GPX button on a hike sends its line (the traced or imported one) with named waypoints to a watch or a navigation app.
- **Forge** reads the hikes you log here: they count as a "Hiking" workout in its maintenance calories, with your real weekly rate, length and climbing rate.

## Your own routes

**Draw a route** (pencil button on the map, or under the hike list): search or tap the start and the finish, tap any place you pass, and the line follows the trails on OpenStreetMap. Distance, ascent, descent, signposted time, your time, the grade (from the trail difficulty tags on the map) and what's underfoot are worked out automatically; one way, out and back or loop. Turn off "Follow the trails" for a path that isn't on the map. After the hike, **Mark as done** takes the numbers from your watch, typed in or read from a screenshot of the summary (the text is recognised on the phone; nothing is uploaded).

## Parking

Select a hike and the car parks for it appear around the start as P icons with their names: the ones researched for that hike (from tourism boards, lift operators and route descriptions, with fees and access rules), plus the other car parks mapped on OpenStreetMap nearby. For lift and boat hikes it's the car park at the valley station. Tap one for Waze, Google Maps or Apple Maps; **Directions** goes to the main one. The icons disappear when no hike is selected. Where no car park has been researched, the page says so.

## Your photos

Add as many photos as you like to any day in the logbook: in **Mark as done** (or **Edit** on an entry), or with **Add photos** in the **Photos** tab. The Photos tab shows them all, grouped by hike and filterable by year; tap one to see the whole day: the hike, date, distance, ascent, your time and pace, who came, the dog, your rating and note, the weather at the top that day (Open-Meteo history), and every other photo from that outing. Photos taken on one day also fill in the date of a new entry.

Photos are made smaller on the device (about 0.3–0.6 MB each) and kept in the browser. When signed in, they are also stored privately in your Supabase project (bucket `cordee-photos`, one folder per account), so they appear on every device. This needs the photo part of `tools/supabase-setup.sql` run once (also under Settings → Photos). Photos are never put in this repository and are not in the JSON backup.

## On the trail and in winter

- **Follow me, anywhere**: the target button on the map shows where you are, even when you are not on one of the hikes. The map follows you (drag it to look around, then **Recenter**), your path is drawn in blue, and the box at the bottom shows your height, how far and how high you have walked, for how long, and the nearest hike start (tap it to open that hike). Tap the target button again, or **Stop**, to end; a walk of more than 200 m can then go straight into the logbook as a track. A walk you have not saved stays on the phone for two hours, so it carries on if the app is closed by mistake.
- **Follow me on a hike**: from a hike's page, the blue dot is shown on its route with the distance and climb still to go, and it says so when you are off the marked line. Both work while the app is open with the screen on; the phone is kept awake while they run.
- **Without signal** the app still opens with the catalogue, your logbook, the last forecast you loaded and the map areas you looked at before (default map style and 3D terrain only; satellite and the other map styles need signal). 
- **Prepare offline** (on a hike's page) keeps everything for one hike on the device: the map tiles and terrain of its area, the line, the GPX, its car parks, the forecast with its time, and the daylight times. It gives the size first, then says **Ready offline**, or **Partly ready** with what is missing, and can be removed again. Satellite, OpenTopoMap and swisstopo can't be prepared: their terms don't plainly allow it. The trails overlay needs signal too.
- **Snow**: each hike shows the snow depth at its top right now (a weather-model estimate, so a guide and not a measurement), and Find has **Snow-free at the top now**.
- **Daylight**: the forecast of a hike tells you the latest time to leave the car and still be back an hour before sunset, at your own pace.

## Good to know

- Route lines are traced on OpenStreetMap paths the first time and then cached (and synced). The app traces the rest slowly in the background so it doesn't overload the free routing server.
- The browser can't record a GPS track in the background. Record in Komoot, Strava or Apple Health and import the GPX (Logbook → Import GPX), and carry a proper offline map as well: the app only keeps the map areas you have prepared or already looked at.
- Grades, dog rules and conditions are indicative. Check signs and bulletins on the day.
