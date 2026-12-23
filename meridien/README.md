# Méridien

A 3D globe that shows the Earth as it is right now: the real line between day and night, city lights on the dark side, a thin rim of air. Tap or search a country and the camera flies there; the country rises, glows, and its figures open. France, the United States, Germany and Poland open further, into their regions, departments, states, Länder and voivodeships. Two countries can be laid over each other at true scale, and four short quizzes keep the names and the French department codes fresh. French and English. Works offline once opened.

Live: https://thrugg.github.io/Thrugg-/meridien/ · Checks: `node --test meridien/test/meridien.test.mjs`

No framework and no build step for the app: plain JavaScript modules, WebGL 2, one small library (earcut, to cut outlines into triangles).

## Where the data comes from

Every figure in the app shows its year and its source. Where no source gives a figure, the app shows "—".

| What | Source |
|---|---|
| Borders and coastlines | [Natural Earth](https://www.naturalearthdata.com) 5.1.1, scale 1:10 million, **French point-of-view edition**, simplified. Borders follow that dataset's conventions: Crimea in Ukraine, Golan in Syria, Western Sahara inside Morocco, Cyprus and Somalia whole; Kosovo, Taiwan and Palestine drawn apart. The one line that chooses the edition is `NE_POV` in `tools/config.mjs`. |
| Country population | [World Bank](https://data.worldbank.org), World Development Indicators (CC BY 4.0), 2025 for all it covers; Wikidata or Natural Earth for the 21 territories and states it leaves out (Taiwan, Vatican…) |
| GDP | World Bank, current US dollars, 2025 for almost all; Natural Earth's older figure for some territories |
| Capitals, areas | [Wikidata](https://www.wikidata.org); an area measured on the map is marked "measured on the map". World Bank areas are not used: for some countries they count the sea. |
| Currencies, languages, country names, regions | [Unicode CLDR](https://cldr.unicode.org) 49 |
| French regions and departments | Insee: official codes, chefs-lieux and reference populations 2023, through `@etalab/decoupage-administratif` 6.1.0; Mayotte: Insee's 2024 estimate, read on Wikidata |
| US states | 2020 census, read on Wikidata |
| German Länder | Statistische Ämter des Bundes und der Länder, population 2025 (census 2022 base), area 2023 |
| Polish voivodeships | Wikidata where it has a figure (7), else the World Bank's regional table of 2016 (9), so the years differ. `npm run fetch gus` then `npm run build` replaces them all with Statistics Poland's latest year; its service refused on the build day (daily limit reached) |
| Flags | [flag-icons](https://github.com/lipis/flag-icons) 7.9.0 (MIT) |
| City lights, relief | NASA Black Marble (public domain) and Natural Earth shaded relief |

The exact answers received from these services are kept in `tools/snapshot/`, so a figure in the app can be traced and the build gives the same result tomorrow.

## Add a country that opens into its subdivisions

Only data changes; the app reads whatever is listed in `data/sub/index.json`. This was tried with Austria: one entry, two commands, and it appeared in search, on the globe and in the panel.

1. Add one entry to `DRILL` in `tools/config.mjs`. For Austria:
   ```js
   AT: { id: 'AUT', detail: 500, island: 3, levels: ['lan'], names: { lan: { en: ['Land', 'Länder'], fr: ['Land', 'Länder'] } }, capital: { en: 'Capital', fr: 'Capitale' }, codes: 'iso', local: 'de' },
   ```
   The key is the two-letter country code, `id` the three-letter one, `detail` the finest outline kept, in metres, and `local` the language of the local names (leave it out if the English name is enough).
2. In `tools/`, run `npm install`, then `npm run fetch` (asks each source in turn), then `npm run build`.
3. Read the lines that start with `!`: they name every figure or capital the sources do not give (for Austria: Vienna, which is its own capital). Such a gap shows as "—" until a source is added in `tools/facts.mjs`.
4. Run the checks: they test any country in the list (one outline per unit, capital inside its unit, a year and source on each figure). Then change `V` in `sw.js`, so phones fetch the new version.

How the app is put together, and what to be careful with: [MAINTAINING.md](MAINTAINING.md).
