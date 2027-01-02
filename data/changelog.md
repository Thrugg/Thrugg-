# What's new

The newest update is at the top. Hikes added in an update show a **New** badge in the app for 30 days, and the list can be sorted by *Recently added*.

## 2 Jan 2027 · Cordée: this weekend, offline per hike, and honest dates

Cordée, version 2027.01.02a. No hike was added or removed, and no distance, ascent, time or grade changed. Logbook, bucket list, own hikes, routes and photos stay as they are.

- **This weekend.** The app opens on up to three picks for the coming Saturday and Sunday, or for today. Each says why, what speaks against it and what is not known. The points are out of 100 and open to show how they add up. What is missing earns nothing. The full list is right below.
- **Back where you were.** Closing a hike brings back the place in the list, the filters and the map, with the hike you looked at marked.
- **Dates.** The app promised new hikes every Monday, which has not been true since November. That promise is gone. The list says when a hike was last added or re-checked, and warns after 60 days. Each hike says under Sources when it was checked, or that it was not.
- **Pictures.** 102 hikes have a photo of their goal from Wikimedia Commons with its author and licence, 64 a poster drawn from their own line.
- **Exposure**, separate from the grade, with its source and a filter. Known for 11 hikes, where a source already linked says it in words. Serious: Ellmauer Halt, the Wilder Kaiser crossing, Tegernseer Hütte (direct path). Some: Schellschlicht, Gleirschklamm, Kramerspitz loop, Zugspitzplatt to Ehrwald, Schützensteig. None: Schneibstein, Carl-von-Stahl-Haus, Hirschhörnlkopf. All others say "not known".
- **Prepare offline** on each hike keeps its map area, terrain, line, GPX, car parks, forecast and daylight times on the device, and says what is missing if it could not get everything.
- **Map.** A legend, hikes close together shown as one number, short credits, names on the buttons when you hold them, larger buttons and darker small text.
- **Settings** start with names, dog, home (picked on the map), pace and theme. The rest is under Advanced. The version is at the bottom.
- **Updates.** A bar says when a newer version is ready: one tap, one reload.
- New logo. The apps page has its own.
- Custom hikes no longer count as dog-friendly when nobody said so: the rule was filled in by the app itself. They now say "not known" until you set it.

## 31 Dec 2026 (2) · Safety Net: decide on a city, goals, monthly timing

Safety Net Score. A new page, **Plan**, between Fortress and World, and a decision view on the salary board.

- **Decide on a city.** Each row of World › Salaries has a "Decide" button. It shows pay, health premium, rent, what is left and the access points, then two answers. Does the move pay for itself: the moving cost ÷ what is left more each month than now. And how big your safety net has to be there, by the method of the Score, with the months to save it. All amounts you type can be changed; a result carries the weakest grade of what went into it.
- For countries without benefit rules in the app (the Emirates, Hong Kong, Singapore, the United States, Australia, Canada, Czechia, Monaco) it says so and gives no target. Salzburg and Monaco have no pay figure, so they stay blank.
- "Use as my plan" keeps one city at the top of the board. Until then it is a draft on the device, and your profile never changes.
- **Goals.** Goals with an amount, a date, what is put aside and a monthly payment. Each says what it needs a month and whether it gets there. The page adds up all promises, with your safety net, and says when a euro is promised twice. It also shows your score without the money that belongs to goals.
- **Monthly timing.** Salary, rent and bills on their days: the lowest balance and its day, the days below zero, for months of 28 to 31 days. On the same day bills go out before the salary comes in. It changes nothing in the Score.
- No existing figure changed.

## 31 Dec 2026 · Safety Net: four corrections

Safety Net Score.

- **Updates.** When a newer version is out while the app is open, a bar says "A newer version is available — tap to update". One tap, one reload. The version is at the bottom of every page and in the Guide.
- **Dates.** Score, Storm, Fortress, World and the Guide say from when their data is. The date comes from the data itself. After 13 months a warning appears. It already does for the pay range of Milan (November 2025) and for the industry effect (May 2023).
- **Rent in Luxembourg** 3,128 → 2,152 € for 80 m². The old figure used the median of all adverts in the city (39.1 € per m²), and those flats are 55 m² on average. The new one is the mean for flats of 70 to 89 m² (26.9 € per m²) from figure 5 of the same report, opened on 31 December. It covers the whole country, so it is likely low for the city. Grade C, as before. Left after rent in the middle step: 1,100 → 2,076 €.
- **Household on the salary board** now does something: for a couple or a family, enter the second net pay and every city also shows what is left with it. Tax stays that of one single person.
- No other figure changed.

## 29 Dec 2026 · Two accounts on one device

All synced apps. Signing in with a second account in a browser that held a first account's data could copy that data into the second account, or mix the two.

- Each account now has its own data on a device. The first one's is put away when another signs in and comes back when it returns, with changes that were not uploaded yet. Photos too.
- With one account nothing changes.
- Cordée: a second account can now save its own names and settings; until now the database refused them.
- After this update, reload pages that were still open, and open the apps first with the account you use most: photos already on the device go to the account that is signed in then.
- `tools/check-accounts.sql` shows whether data was already copied. It only reads.

## 28 Dec 2026 · Salaries: 18 more cities

Safety Net Score, World › Salaries: 44 cities instead of 26.

- New: Luxembourg, Dublin, Brussels, Zug, Oslo, Houston, Dubai, Düsseldorf, Stockholm, Madrid, Lyon, Toulouse, Prague, Toronto, Hong Kong, Rotterdam, Stuttgart and Berlin. All 18 pay ranges and rents were read on the source page. Most pay ranges are grade C: a neighbouring title, or a national range for a city.
- Ten new tax models, each compared with a published result: Luxembourg, Ireland, Belgium, Norway, Sweden (matches the official monthly table to the krona), Spain (Madrid), Czechia, Canada (Ontario), Hong Kong and the Emirates (no tax, so nothing to compare). Eight of them also with the OECD.
- Zug has its own tariff and multiplier: about half the income tax of Zurich on the same pay.
- "Good to know" in six cities: wage indexation and living across the border in Luxembourg; no pension, end-of-service payment, health insurance duty and the small job-loss insurance in Dubai; provident fund and no unemployment insurance in Hong Kong; what the pay figure leaves out in Oslo and Stockholm; why Zug is cheap to tax and dear to rent.
- Money can also be shown in NOK, SEK, CZK, CAD, HKD and AED. New languages in the profile: Norwegian, Swedish, Spanish and Czech.
- The figures of the 26 earlier cities did not change.

## 27 Dec 2026 (2) · Salaries checked at the source

Safety Net Score, World › Salaries. The source pages were opened one by one.

- All 24 pay pages opened. Four cities had a newer edition: Munich 62,150 / 83,055 / 100,853 → 64,975 / 84,750 / 101,700 €; Frankfurt 60,500 / 80,850 / 98,175 → 63,250 / 82,500 / 99,000 €; Paris 57,750 / 68,250 / 78,750 → 59,400 / 70,200 / 81,000 €; Bordeaux 49,500 / 58,500 / 67,500 → 52,470 / 62,010 / 71,550 €. The other 20 are confirmed.
- 16 of 25 rents opened and confirmed. The other nine sit on five sites that refuse automated visits, as do the US industry statistics: those figures are marked "Not opened" and graded lower. So is the pension share in the Danish pay figure.
- Pay for a senior or neighbouring job title is now graded C at best and says so.
- New line: the health premium you pay yourself in Switzerland (477 to 611 CHF), the Netherlands (173 €) and the United States (139 $). What is left after rent and the months to your target now start after it. The headline stays net pay.
- Access score: two new factors, change of industry (enter your current one in the profile) and competition (head offices per million people), and new weights. Scores moved for every city.
- Cities with a bonus figure also show the net including a typical bonus.
- "All cities" returns to the top of the board, titles stop below the bar at the top, and each sort order says how it works.

## 27 Dec 2026 · Salaries

Safety Net Score: a new page under World, **Salaries**. It compares what one job (controlling and FP&A in a multinational) pays in 26 cities.

- Net pay a month comes first: one single person, no church tax, bonus shown apart. Below it, what is left after the rent of about 80 m² and the months to a savings target you set.
- Sort by net pay, by what is left after rent, by access or by confidence. Pick an industry, or show only the cities where you are free to work.
- Every city opens with the calculation line by line, the sources with date and grade, the assumptions, the access score factor by factor, and what happens there if you lose the job.
- Plain numbers are sourced, numbers with a dotted line are modelled, a dash means there is no reliable data. Salzburg and Monaco have no published pay range and stay blank. Industry pay is always modelled, from US statistics.
- The profile starts as an invented example. What you type is saved with the rest of the app.
- The tax maths was compared with OECD Taxing Wages. The pay ranges and rents were read from search results, not from the pages themselves: open the source before you rely on one.

## 15 Nov 2026 · 166 hikes

- From our own trail-sign photos around the Jenner (Hinterbrand, Vorderbrand, Jennerbahn middle and top stations, Königsbachalm, Mitterkaseralm).
- Added, Berchtesgaden: Gotzenalm from Hinterbrand via the Priesbergalm (hard), Carl-von-Stahl-Haus from Hinterbrand, Schneibstein from Hinterbrand via the Stahlhaus, Kleine Reibn over the Schneibstein and the Seeleinsee (hard), Schützensteig via ferrata on the Kleiner Jenner (expert, A/B), Speicherteich loop at the Jenner Mittelstation (easy).
- Already in the app from the same signs: Jenner via the Königsbachalm, Jenner from Hinterbrand via the Wasserfallalm (Mitterkaseralm), Jenner to the Mittelstation via the Schneibsteinhaus.

## 10 Nov 2026 (5) · Fifth batch: every country checked

Gains & Greeks: the 29 countries marked "To verify" were checked against 2026-dated sources (tax authorities, PwC Tax Summaries, KPMG, local firms). All 38 are now marked verified. What changed in the numbers:

- Australia: 2026-27 brackets (the 16 % band is now 15 %); note on the Budget proposal to replace the 50 % discount from July 2027.
- Canada: 2026 federal + Ontario brackets (lowest federal rate 14 %).
- Chile: foreign shares now taxed at the global complementary scale in UTA (up to 40 %) instead of the 10 % rate, which only covers Chilean shares with market presence.
- Colombia: short-held gains use the real art. 241 table in UVT 2026 instead of a flat 28 %; foreign dividends at the same table.
- Costa Rica: territorial system, so foreign gains and dividends are untaxed (was 15 %).
- Czechia: the CZK 40m cap on the 3-year exemption is gone from 2026.
- Iceland: ISK 300,000 allowance shared by gains and dividends; losses do not carry forward.
- Israel: 3 % surtax plus 2 % on capital income above ILS 721,560, worked out on your income; losses carry forward.
- Latvia: 3 % extra on yearly income above €200,000.
- Lithuania: 2026 reform. Gains stack on your income at 20 / 25 / 32 %, shares held over 5 years pay 15 %, €500 exemption.
- Luxembourg: the exact 2026 class-1 tariff (23 bands) and the 9 % solidarity rate above €150,000.
- Mexico: 10 % for shares listed in Mexico or on the SIC, also through a foreign broker; derivatives at the 2026 annual table.
- Slovakia: 2026 brackets, €500 exemption, 16 % health insurance on taxable gains, dividends 10 %.
- Türkiye: 2026 progressive brackets instead of a flat 30 % estimate.
- Greece, Hungary, Slovenia: "(verify)" removed; notes on non-UCITS funds (Greece) and the 13 % social contribution on dividends (Hungary).
- Austria, Estonia, Finland, Italy, Japan, Korea, New Zealand, Portugal, Spain, Sweden, United Kingdom, United States: figures confirmed unchanged; sources updated.

## 10 Nov 2026 (4) · Fourth batch

- Safety Net Score: **Household**. Add a partner who shares the budget: the fund needed if you lose your job, if your partner loses theirs, or both at once, against your joint savings.
- Cordée: route lines are now traced on GitHub every week and published in `data/routes.json`; the app uses them first. The build warns when a hike's distance or ascent disagrees with its traced line.
- Gains & Greeks: live prices in the options lab on every device, through a `quote` function in your Supabase project (one-time setup in the README).

## 10 Nov 2026 (3) · Third batch

- Safety Net Score: **Move planner** tab. Pick the country you move to, your last paid day and your first paid day there: it shows what the gap costs, what covers you at each step, the fund to have on the day you leave, and what to save per month until then.
- Gains & Greeks: **Tax years** on the Tax desk. Keep each year's result and start the next year with the loss carry-forwards filled in (worked out for Germany).
- All apps page: one live line per app (hikes logged this year, your safety score, days left for year-end tax moves).
- Weekly Cordée update: from now on it also repairs 5 to 10 older hikes per run (sources, route anchors, car parks, dog rule) until every hike is sourced.

## 10 Nov 2026 (2) · Second batch

- Cordée: **Weekend pick** at the top of the Weather tab (three hikes for Saturday or Sunday, one per area, weighing forecast, drive, snow, season, the dog and what is not done yet); **Year in review** in the Logbook (totals, records, new areas, photos, and the flyover of that year).
- Safety Net Score: **Progress**, one point a month with the score trend and the month you reach the next level.
- Gains & Greeks: **Before 31 December** on the Tax desk: unused allowance, the two loss pots, January cash for the fund prepayment, open short options, and what to set aside (detailed for Germany).

## 10 Nov 2026 · All apps

- Sync (Safety Net Score, Gains & Greeks, Forge): devices are now merged field by field. A phone with old numbers can no longer replace newer ones, and the open tab or filter no longer counts as a change.
- Offline: Cordée, Safety Net Score and Gains & Greeks now open without signal. Cordée keeps the map areas you have looked at (default style and terrain), the catalogue and the last forecast.
- Cordée: **Follow me** shows your position on the route with distance and climb to go; snow depth at the top of every hike and a **Snow-free now** filter; the latest time to leave the car for the daylight of the day; a visible warning if the device cannot save; badges stay once earned; dog advice follows the dog size in Settings.
- Safety Net Score: optional severance amount; a notice when the rules are from last year; the text about where your data is kept is corrected.
- Gains & Greeks: the comparison ranks the verified countries and lists the others separately; a Swiss loss year no longer shows a tax saving; the six shared exchange rates now match Safety Net Score.
- New: automatic checks (`tests/`) and a yearly rule update in January (`RULES.md`).

## 9 Nov 2026 · 160 hikes

- From our own trail-sign photos around the Jochberg and the Kesselberg (Walchensee) and a screenshot of the signpost at the Axamer Lizum car park.
- Added, Walchensee & Kochelsee: Jochberg loop via the Jocheralm and Sachenbach, Hirschhörnlkopf from Jachenau via the Pfundalm and Kotalm, Rabenkopf from Pessenbach via the Staffelalm, Lovis-Corinth-Weg at Urfeld.
- Added, Innsbruck: Nockspitze (Saile) from Axamer Lizum over the Halsl, Birgitzköpfl round from Axamer Lizum, Ampferstein & Marchreisenspitze over the Lustige-Bergler-Steig (expert).
- Already in the app from the same signs: Jochberg, Herzogstand, Tutzinger Hütte (on the Benediktenwand hike).
- Changed: Kesselberg parking fee updated to the Kochel municipal ticket (€8 per day; the old €2 Kurbeitrag no longer applies to hikers) on Jochberg and Herzogstand from Kesselberg.

## 8 Nov 2026 · 153 hikes

- From our Hikes List spreadsheet (2 new rows).
- Added, Garmisch & Zugspitze: Kramerspitz loop via St. Martin and the Stepbergalm (the full round; the out-and-back Kramerspitz stays).
- Added, Zugspitz Arena (Ehrwald): Zugspitzplatt to the Ehrwalder Alm over the Gatterl, the Knorrhütte–Ehrwald stage as a day walk with the lifts at both ends.

## 4 Nov 2026 (3) · Parking

- New: select a hike and its car parks appear around the start as P icons with their names, with Waze, Google Maps and Apple Maps links (also in the new Parking section of the hike). Directions now goes to the main car park.
- 125 hikes have researched car parks with fees and access rules (Braies and Tovel bookings, Auronzo, Eng and Schlegeis toll roads, Vilsalpsee closure, Swiss valley stations…); 37 positions are checked against the operator or a route description. For lift and boat hikes it's the valley station (Täsch for Zermatt, Stechelberg for Mürren, Königssee for the boats).
- The car parks mapped on OpenStreetMap near the start are added for every hike and move approximate points onto the mapped car park, so new hikes get parking automatically.

## 4 Nov 2026 (2) · 151 hikes

- From our Hikes List spreadsheet (first batch, 32 rows).
- Added, Berchtesgaden & Ramsau: Malerwinkel loop, Wimbachklamm & Wimbachschloss, Kühroint & Archenkanzel from Hammerstiel, St. Bartholomä to the Eiskapelle, Halsalm loop, Ramsau to the Hintersee through the Zauberwald, Jenner from Hinterbrand via the Wasserfallalm, Jenner to the Mittelstation via the Schneibsteinhaus.
- Added, Innsbruck and Karwendel: Hafelekarspitze & down to the Seegrube, Höttinger Bild & Rauschbrunnen, Gleirschklamm loop from Scharnitz, Bärenkopf via the Bärenbadalm and Weißenbachsattel.
- Added, elsewhere: Stuiben falls, Frauenbrünnele & Kleiner Plansee from Reutte; Rigi Panorama Trail; Unterer Gaisalpsee, Rubihorn, and the Oytal on the Dr.-Hohenadel-Weg (Allgäu); Seebensee from the Ehrwalder Almbahn.
- Changed: Jenner is now "Jenner via the Königsbachalm" with its route points; Obersee & Fischunkelalm gets route points and sources.

## 4 Nov 2026 · 133 hikes

- From our own trail-sign photos (Wochenbrunner Alm, Griesen, the Partnach at Garmisch): every destination on the signs that wasn't in the app yet.
- Added, Wilder Kaiser: Wilder Kaiser crossing via the Ellmauer Tor and Steinerne Rinne (one way to the Griesner Alm), Ellmauer Halt via the Gamsängersteig, Kopftörl from the Gruttenhütte, Gruttenhütte round from Ellmau via the Riedlhütte, Spatlahner gorge to the Wochenbrunner Alm, Baumgartenköpfl & Gaudeamushütte.
- Added, Garmisch & Zugspitze: Schellschlicht from Griesen, Friederspitz from the Ochsenhütte car park, Reintalangerhütte through the Partnachklamm, Schachen through the Reintal and Oberreintal.
- Already in the app from the same signs: Gruttenhütte, Gaudeamushütte, Ellmauer Tor, Stripsenjochhaus, Schachen from Elmau, Zugspitze via Reintal.

## 3 Nov 2026 · 123 hikes

- Added: Soleleitungsweg: Zipfhäusl to Söldenköpfl (Berchtesgaden & Ramsau), Stripsenjochhaus from the Griesner Alm and Walleralm from the Hintersteiner See (Wilder Kaiser), Frauensee loop from Lechaschau (Reutte), Tegernseer Hütte & Roßstein from Bayerwald (Tegernsee), Hexenseen & Hexenseehütte from Lazid (Serfaus-Fiss-Ladis).
- Changed: no existing hikes; the wish list was empty.

## 29 Oct 2026 · 117 hikes

- Added: Schönjöchl from Fiss, Schönjöchl from the Schönjochbahn (Serfaus-Fiss-Ladis, Tyrol).
- Changed: Vorderer Gosausee is now the full lake circuit from the Gasthof Gosausee.
- First version on GitHub Pages, with weekly additions.
