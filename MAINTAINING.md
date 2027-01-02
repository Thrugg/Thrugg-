# Adding hikes to Cordée

This is the rulebook for anyone, person or Claude, who adds or repairs hikes. Nothing runs on a schedule: an update happens when someone starts one. The catalogue is `data/hikes.json`, one hike per line. The app reads that file directly, so a correct line is all a new hike needs; `python3 tools/build.py` checks every line and also rebuilds `index.html`.

## An update, step by step

0. **Our inbox.** Trail-sign photos, route screenshots and spreadsheet rows we drop into the "Cordée hikes inbox" Drive folder are listed in `data/inbox.md` once handled, so only new ones get researched. Every destination on a sign becomes a hike unless it is already in the app (then say so). The photos themselves never go into this repository.

1. **Wish list first.** Read `data/requests.md`. Every line under **Waiting** gets handled first: add the hike (or the best-known version of it, plus an easier variant when one is popular), or say why not. Then move the line to **Done** with the date and the name it got in the app.
2. **Then grow the catalogue by 6 hikes.** Pick from the ideas list at the bottom, or from good gaps you find. Cover at least two countries. Order of preference:
   - places close to areas already loved: Eibsee and Garmisch, Tegernsee, Ramsau and Berchtesgaden, Wilder Kaiser, Reutte and the Tannheimer Tal;
   - classic, signposted hikes within about 2.5 hours' drive of Munich;
   - famous mountain and lake hikes further away (Switzerland, the Dolomites, Salzburg, Hohe Tauern).
   - Mix the grades: roughly two easy, two moderate, one or two hard, and an expert one now and then.
   - **And repair 5 to 10 older hikes.** Many hikes added before November 2026 have no `ref`, no `pq`, no researched `pk`, and a dog rule that is only a general judgement. Take the 5 to 10 oldest hikes in `data/hikes.json` that still lack `ref`, and bring them up to the standard of a new hike: check distance, ascent, highest point, time and grade against two sources and correct them, then add `ref`, `pq`, `pk`, and a sourced dog rule (`d.src`) where a published rule exists. Set `ck` to the day of the check. Work in file order so none is skipped, never change an `id`, and list the repaired hikes with any corrected figure in the changelog. Stop this step once every hike has `ref`.
3. **No duplicates.** Before adding, search `data/hikes.json` for the place names. A different route to the same summit is fine if it is a distinct, well-known route (different start, or a loop instead of out-and-back). The build warns when two hikes share both their start and their top.
4. **Research each hike** from at least two sources, and put one to three of them in `ref`. Research its car parks as well (`pk`, see **Parking**). Good sources: official tourism boards, the Alpine clubs (alpenvereinaktiv.com, sac-cas.ch, cai.it), Outdooractive, Bergfex, hikr.org, the hut's own website, Wikipedia for coordinates and elevations.
5. **Check and build:** `python3 tools/build.py`. Fix every error. Read the warnings and fix them unless they are clearly fine.
6. **Record it:** add a section at the top of `data/changelog.md` (date, hike count, what was added or changed).
7. **Commit and push** to `main` with a message like `Hikes: +7 (Hexenseen, Taubensee, …)`. GitHub Pages publishes within a minute or two.

Route lines are traced by GitHub (see "Routes traced on GitHub" in the README), not by this update: don't trace routes yourself. Once a hike has a traced line, `python3 tools/build.py` warns when its `km` or `up` disagrees with that line by more than about 20 %. Treat those warnings in the repair step: check the figure against the sources and fix either the figure or the route points.

After `python3 tools/build.py`, if `src/` or `sw.js` changed, bump the version text `V` in `sw.js`, then build again: phones then offer the new page, and the version at the bottom of Settings follows it. A new letter at the end for a second version on one day. A hikes-only update needs no bump: the catalogue is always fetched fresh when there is signal.

Never delete a hike or change an `id`: logbook entries point at ids. If a hike is wrong, fix its fields; if a trail has closed, keep the hike and say so at the start of `b`. Don't touch `src/` unless a build is broken. Keep personal names out of the repository: it is public.

## One hike, field by field

Example (the Seebensee line from the catalogue, plus the fields new hikes should have):

```json
{"id":"seebensee","n":"Seebensee & Coburger Hütte","ar":"Zugspitz Arena (Ehrwald)","rg":"Tyrol","c":"AT","p":[[47.3965,10.935],[47.36847,10.9345],[47.36001,10.93353]],"pq":["Talstation Ehrwalder Almbahn","Seebensee","Coburger Hütte"],"hi":2,"tn":"Coburger Hütte","tk":"hut","ty":"out","km":12.5,"up":950,"mx":1927,"lo":1100,"g":"moderate","sc":"T2","tg":["lake","hut","views","cablecar"],"ss":[6,10],"d":{"r":"free","t":"ok","cow":1,"h2o":1,"n":"Cattle at the Ehrwalder Alm; lakes for a drink and a swim."},"lf":"Ehrwalder Almbahn saves 500 m.","b":"Seebensee mirrors the Zugspitze; the Drachensee and its hut sit one step higher.","ref":["https://www.zugspitzarena.com/…"],"ad":"2026-11-02"}
```

| Field | Meaning |
|---|---|
| `id` | Unique, lowercase with dashes, never changed later. |
| `n` | Name as people say it: "Schrecksee from Hinterstein", "Lago di Sorapis". |
| `ar` | Area. Reuse an existing area name when it fits (the logbook counts hikes per area); create a new one only for a new valley or region. |
| `rg` | State or region: Bavaria, Tyrol, Salzburg, Upper Austria, Vorarlberg, Carinthia, Styria, a Swiss canton region (Bernese Oberland, Valais, Graubünden…), South Tyrol, Trentino, Veneto, Lombardy. |
| `c` | `DE`, `AT`, `CH` or `IT`. |
| `p` | Waypoints `[lat, lon]` in order, 5 decimals. First = trailhead (car park, station or lift). Add the summit, hut or lake, and one or two points that fix the route (a pass, the far shore of a lake). For a loop, don't repeat the start at the end. For one-way hikes, end where the lift or bus is. |
| `pq` | One OpenStreetMap-style name per waypoint (or `null`). The app looks each name up near the given point and moves the waypoint onto it before tracing the route, so slightly rough coordinates still give a correct line. Always fill it for new hikes. |
| `hi` | Index in `p` of the main goal (summit, hut, lake). Weather "at the top" uses this point. |
| `tn`, `tk` | Name and kind of the main goal: `peak`, `hut`, `lake`, `pass`, `view`, `ridge`, `fall`, `gorge`. For `peak`, `hut` and `pass`, the app also snaps the goal onto the OSM feature named `tn`. |
| `ty` | `loop`, `out` (there and back) or `trav` (one way, lift or bus back). |
| `km` | Total distance as walked (round trip for `out`), rounded to 0.5. |
| `up` | Total ascent in metres, rounded to 10. `dn` (descent) only for `trav`. |
| `mx`, `lo` | Highest point and trailhead elevation in metres. |
| `g`, `sc` | Difficulty, graded by the hardest section (table below), and the local scale. |
| `tg` | Tags: `lake` `swim` `summit` `hut` `waterfall` `gorge` `ridge` `views` `glacier` `larch` `family` `history` `cablecar` `boat`, plus `train` `castle` `meadow` `viaferrata`. `family` means genuinely easy-going. |
| `ss` | Season `[first month, last month]` when the route is normally snow-free and huts or lifts run. |
| `d` | Dog, for a medium-size dog: `r` = `free` / `leash` / `banned`; `t` = `ok` / `care` / `no` (ladders, chains, scrambles or grated stairs = `no`; exposed, narrow, scree = `care`); `cow: 1` if cattle graze on the route in summer; `h2o: 1` if there is water for the dog; `n` = one short practical note; `src: "rule"` only when a published dog rule is linked in `ref`. Known rules: dogs banned in the Swiss National Park; leash in Berchtesgaden National Park and the Karwendel nature park; muzzle on Italian lifts and the Königssee boats. |
| `lf` | Optional practical line: lift or boat, toll road, bus back, closures. |
| `b` | One or two sentences on why it's worth it. Plain, specific, no hype. |
| `ref` | One to three https links to the sources used. |
| `ck` | Date the figures were last checked against the sources in `ref` (`YYYY-MM-DD`, never in the future). Needs `ref`. Only set it after really checking: the app shows it. Without it the page says "Not yet re-checked". |
| `ex`, `exr`, `exn` | Exposure: `ex` = `0` none, `1` some, `2` serious. `exr` = the page that says so, which must also be in `ref`. `exn` = its words in short. Only from a source that says it in words: never from the grade, the map or the look of a photo. Leave all three out when nothing is said; the app then shows "not known". |
| `ad` | Date the hike was added (`YYYY-MM-DD`). The app shows a **New** badge for 30 days and a "new hikes" strip. |
| `pk` | Car parks, 1 to 4, the one people drive to first (see **Parking** below). |

**Difficulty**

| Cordée | Switzerland (SAC) | Austria and Bavaria | Italy (CAI) |
|---|---|---|---|
| easy | T1, yellow trail | valley and blue trails | T |
| moderate | T2, red-white | red mountain trails | E |
| hard | T3, demanding red-white | red to black, sure-footed | EE |
| expert | T4–T6, blue-white | black, alpine routes | EE+, EEA (via ferrata) |

**Parking.** Every new hike gets `pk`: the car parks you actually drive to for it, the main one first. Each is `{"n": name, "p": [lat, lon], "v": 1, "f": fee, "x": note, "r": role, "s": source}`:
- `n` exactly as Google Maps, Waze or OpenStreetMap name it ("Wanderparkplatz Hammerstiel", "Parcheggio Lago di Braies P4").
- `p` the car park itself (not the village or the summit). Add `v: 1` only when the position comes from a source that gives the car park's coordinates (the operator, the tourism board, alpenvereinaktiv, hoehenrausch, bergtour-online and similar) and put that page in `s`. Without `v`, the position is a hint: the app moves it onto the matching car park mapped on OpenStreetMap. Leave `p` out if you only know the name.
- `f` fee in a few words ("€6 per day", "Toll road €7 incl. parking", "Free"), and any booking rule or road closure in `x`. Fees change often: take the newest official figure.
- `r` only when it isn't the start: `valley` (lift or boat hikes: the valley station where you leave the car, e.g. Täsch for Zermatt, Stechelberg for Mürren), `finish` (one-way hikes where a second car is left at the end), `alt` (another good option).
In the app, the car parks appear as P icons with their names around the selected hike, with Waze, Google Maps and Apple Maps links; the car parks mapped on OpenStreetMap nearby are added automatically.

**Coordinates.** Take summit, hut and lake positions from Wikipedia, Wikidata or the hut's website, and car parks from the tourism board or the trail description. Trailhead elevations come from the same source or from the nearest village. If you can open `https://nominatim.openstreetmap.org/search?q=NAME&format=jsonv2`, use it to confirm; if not, the `pq` names let the app correct the points.

## Photos

`data/photos.json` holds at most one photo per hike, from Wikimedia Commons. A hike without one shows a poster drawn from its line, which is fine. A wrong photo is not.

- The photo shows the goal itself (the summit, lake, hut, gorge or the trail), not something near it. Look at it before you add it.
- On its file page, copy the author and the licence. Accepted: CC BY, CC BY-SA, CC0, public domain, or "Attribution". Not accepted: NC or ND licences, GFDL only, or a file without a named author.
- Fields: `f` file name as on Commons, `u` the end of its address on upload.wikimedia.org (`a/ab/Name.jpg`), `w` and `h` size of the original (at least 780 wide), `a` author, `l` licence, `lu` address of the licence, `x` what it shows, for people who can't see it.
- `python3 tools/build.py` checks all of it except what is in the picture.

## Logo and icons

Change `src/logo/cordee.svg` (or `apps.svg`) and run `python3 tools/build.py`, which draws the icons again when a logo changed (this needs Pillow). Keep every knot inside the circle of 40 % of the width that Android may cut out; a test checks it.

## Ideas not yet in the app

Strike an idea out (or delete the line) when it is added.

**Near the favourite areas**
- Ramsau: ~~Soleleitungsweg (easy balcony path)~~, Taubensee, ~~Halsalm~~
- Berchtesgaden: Kärlingerhaus and Funtensee via the Saugasse, Toter Mann, Untersberg (Berchtesgadener Hochthron), Predigtstuhl from Bad Reichenhall
- Wilder Kaiser: ~~Stripsenjochhaus from the Griesner Alm~~, ~~Walleralm~~, Brentenjoch, ~~Steinerne Rinne (expert)~~
- Reutte: ~~Frauensee~~ and Urisee, Gehrenspitze from the Reuttener Seilbahn, Gaichtspitze
- Tegernsee and Schliersee: ~~Roß- and Buchstein with the Tegernseer Hütte~~, Setzberg, Brecherspitz, Jägerkamp, Spitzingsee circuit
- Garmisch and Eibsee: Kreuzeck and Osterfelderkopf, Krottenkopf, Grainau to the Riessersee
- Walchensee and Kochel: ~~Rabenkopf~~, Lainbach waterfalls, Walchensee shore walk

**Bavaria**
- Chiemgau: Hochfelln, Hochgern, Geigelstein, Taubensee at Reit im Winkl
- Allgäu: Nebelhorn and the Seealpsee in the Oytal, Hochgrat ridge, Grünten, ~~Gaisalpsee~~, Rappensee hut
- Füssen: Tegelberg, Alatsee, Pöllat gorge
- Bayrischzell: Tatzelwurm waterfalls

**Austria**
- Serfaus-Fiss-Ladis: ~~Hexenseen from Serfaus~~, Furgler
- Pitztal and Kaunertal: Rifflsee, Gepatschhaus
- Stubai: Wilde Wasser Weg to the Grawa waterfall, Pinnistal to the Karalm, Starkenburger Hütte
- Zillertal: Berliner Hütte, Schlegeis reservoir to the Pfitscher Joch
- Achensee and Karwendel: ~~Bärenkopf~~, Seeberg- and Seekarspitze ridge, Dalfaz waterfall, Hallerangerhaus, Falkenhütte, Karwendelhaus
- Kitzbühel: Kitzbüheler Horn, Schwarzsee
- Arlberg and Lech: Formarinsee and the Freiburger Hütte, Spullersee
- Montafon and Silvretta: Silvretta reservoir to the Wiesbadener Hütte
- Salzkammergut: Altausseer See circuit, Loser, Grundlsee–Toplitzsee–Kammersee, Laudachsee, Traunstein (hard), Langbathseen, Feuerkogel
- Salzburg and Hohe Tauern: Innergschlöss (Venediger), Pasterze and Gamsgrube at the Grossglockner, Gasteiner Höhenweg, Bockhartsee, Mooserboden reservoir
- Carinthia: Weissensee shore, Dobratsch

**Switzerland**
- Lucerne: Pilatus, Bürgenstock Felsenweg
- Bernese Oberland: Blausee, Gemmi Pass (Leukerbad to Kandersteg), Lauenensee, Brienzer Rothorn
- Valais: Saas-Fee Gemsweg, Mattmark reservoir
- Ticino: Val Verzasca, Lago Ritom and the Piora lakes
- Eastern Switzerland: Säntis, Quinten on the Walensee, Flumserberg seven lakes
- Engadin: Silsersee to Val Fex, Lej da Staz, Lago Bianco at the Bernina

**Italy**
- South Tyrol: Geisler Alm in Val di Funes, Lago di Dobbiaco, Lago di Anterselva, Reschensee circuit, Rifugio Firenze
- Cortina: Lagazuoi, Lago di Limides, Lago Antorno, Lago Coldai under the Civetta
- Fassa and Pale: Val Venegia, Rifugio Rosetta, Marmolada and Lago di Fedaia
- Brenta and Ortler: Lago di Molveno, Rifugio Tuckett, Rifugio Payer
- Lakes: Monte Brione at Riva, Cascata del Varone
