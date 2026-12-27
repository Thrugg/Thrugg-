# Safety Net Score — maintenance notes

Safety Net Score is a static web app (no build step) in `safety-net/`. It sizes an emergency fund to the unemployment insurance of 16 European countries. It runs everything a person owns through five crises (the Storm test) and lays out where each euro belongs (the Fortress), with one-tap moves.

No personal data belongs in this folder: the repository is public. The example profile and the test figures are invented.

## Files

| Path | What it does |
|---|---|
| `index.html` | Head, the five screens' markup and two inline scripts: the country rule set (`NETSCORE_DATA`) and the benefit engine (`NETSCORE`). `tests/engines.test.mjs` reads these two scripts by position, so they stay inline, first and second, without `src` |
| `js/storm.js` | The Storm engine, pure functions (classic script, also loadable from Node): asset tiers and layers, the five storms and their price paths, `MARKET` (rates, inflation, long-term unemployment, deposit guarantees, product names, pension release rules, tips per country), storm length, month-by-month run, fortress allocation, moves, ranked insights |
| `js/salary-data.js` | The salary board's data: 26 cities, 10 industries, tax rules of 13 countries, rents, bonus, exchange rates, price levels and the inputs of the access score. Every figure with source, date and grade; blanks are `null` with `why` |
| `js/salary.js` | The salary engine, pure functions (classic script, also loadable from Node): net pay per country, industry effect, rest after rent, months to a target, access score, sorting, filters, list of blanks |
| `js/app.js` | Interface: Score (ring, storm card, insights, inputs, levels, strategy and goals, day-by-day chart, household, history), Storm (picker, cockpit gauge, stacked chart by layer, liquidity waterfall, assumptions, AI exposure, all-storms radar), Fortress (towers, moves, what you own, where to keep it), World (compare, move planner, relocation sprints, salaries), Guide (rules, method) |
| `css/app.css` | Design system: tokens for light and dark, layer colours `--L-*`, top bar and floating tab bar, every component, motion (off with reduced motion) |
| `test/storm.test.mjs`, `test/salary.test.mjs` | `node --test safety-net/test/*.mjs` |
| `fonts/` | Served from here, no font request to another site |

After changing anything under `safety-net/`, bump `V` in `safety-net/sw.js` and add any new file to `CORE` there.

## What is stored

One object under `safetyNetScore.v1`, synced with `../cloud.js` (app key `safety-net`). Each country profile keeps `savings` (the cash total the levels use) and `reserves` (`current, instant, mmf, term, bonds, gold, equity, stocks, crypto, locked`). The four cash tiers always add up to `savings`: editing savings on the Score page moves the difference into instant access, and editing a tier on the Fortress page rewrites savings. Older saves without `reserves` count all savings as instant access. `exposure` (low, mid, high, very) and `partner.sameSector` feed the storms. `storm`, `mix`, `sub`, `tab`, `basis`, `span` and `board` are screen choices and are not synced. The Funds Ladder and the hub read `savings` and `levels`: keep those fields.

`salary` is the profile of the salary board, typed by the person and synced: `role, years, net, cur, langs, citizen, permits, degree, household, target`. It starts as an invented example (`SD.EXAMPLE`, flag `example`); the first edit removes the flag. `board` holds the industry, the sort order, the filters and the open city.

## The model in one paragraph

A storm has a length (a base number of months × a country factor from the share of long-term unemployed, × the AI exposure for the AI storms, capped at 36). It has a price path for each asset kind and an optional rise in prices. Each month, spending minus benefit and other income is drawn from the tiers in liquidity order. A sale below the pre-storm price counts as a loss, and pension money opens only where the law allows. The fortress places money by when a storm needs it: one month of bills in the current account; the first two years of the gap in instant access under the deposit guarantee; any overflow in term deposits, then a money-market fund; the third year in short bonds. What is left goes to growth, with caps on single stocks (10 %) and crypto (3 %). Moves into growth from cash, bonds or gold are listed as optional and are never applied by "Build the fortress".

## The salary board in one paragraph

Each city has a published gross range for controlling and FP&A. Years of experience pick one of its three steps (up to 3 years, 4 to 8, 9 or more). An industry multiplies it by one ratio: the US median pay of financial analysts in that industry ÷ the median in all industries. The tax functions in `js/salary.js` take off tax and contributions for one single person without church tax. The rent of about 80 m² comes off next, and the savings target ÷ what is left gives the months. The access score adds weight × points ÷ 5 over six factors and scales to 100 over the factors that have data. Never show it as a percentage or as a chance of being hired. On screen a plain number is sourced, a dotted line under it means modelled, and a dash means there is no reliable data.

Grades: A official or checked against a published result, B a good fit, C a proxy (region or country for a city, a neighbouring title, a converted figure), D weak. A result carries the worst grade of what went into it.

## Yearly update

See `RULES.md` in the repository root: the country rules in January, the `MARKET` block of `js/storm.js` and the salary board at the same time.

### Salary board: the yearly refresh

All of it happens in `js/salary-data.js`, in the second half of January, when the new salary guides and tax tables are out.

1. Run `node --test tests/*.mjs safety-net/test/*.mjs`. Everything must pass before anything is changed.
2. **Pay** (`CITIES[].pay`). Open each `url` and read the new edition: Robert Half (percentiles, by city), Hays, Michael Page, Robert Walters, then official statistics. Update the three figures, `edition`, `date`, `n` and `conf`. Keep the same job title from year to year, or say in `note` that it changed. Try the blanks again: Salzburg, Monaco. A blank stays `pay: null` with a `why`; never fill it from memory, from a neighbour city or from an average of all jobs.
3. **Open the pages themselves.** The pay ranges and rents of the first data set (December 2026) were read from search extracts, because the build environment could not open most of the sites; `www.bls.gov` also refuses automated requests, so open it in a browser. When you have opened a page, check the figure and adapt `READ_NOTE`.
4. **Industry effect** (`INDUSTRIES`, `IND_SRC`). Take the newest BLS OEWS industry tables for occupation 13-2051: the median hourly pay per industry and for all industries, same month. Replace all of them together, never one alone. If a European source with pay for this job by industry turns up, prefer it for its country and raise the grade.
5. **Tax** (`COUNTRIES[].tax`, `PLACES`, `CH_FED`). The tariff, allowances, contribution rates and ceilings of the new year, from the tax office or the law. The German tariff must equal `deTariff` in `index.html`; a test compares them. Then compare each country with one published result for the new year and write it into `check`, and renew `OECD` (Taxing Wages, `AV_RITEESSC` for a single person, from the data service linked there): the test fails when a country drifts away from it.
6. **Rent** (`CITIES[].rent`): 80 m² × the newest price per m², or the flat closest to 80 m². Keep the kind of source the same, or the cities stop being comparable.
7. **Money**: `FX` (ECB rates of one day) and `PPP` (World Bank `PA.NUS.PRVT.PP`, `https://api.worldbank.org/v2/country/DEU/indicator/PA.NUS.PRVT.PP?format=json&mrv=1`).
8. **Access score**: vacancy rates (`vac`), English index (`ef`, EF EPI), city class (`gawc`), visa pay floors (`visa`), and the head-office counts (`HUB`, query below). The weights change only if the method changes.
9. Set `ASOF` and `READ`, and move the reference figures in `test/salary.test.mjs` to the new year, each with its source in the test name or a comment. Do the hand calculation again for at least three countries.
10. Bump `V` in `sw.js`, add old and new figures to `data/changelog.md`, and list what stayed blank.

**Head-office counts.** On `https://query.wikidata.org/`, per industry: `SELECT DISTINCT ?c ?coord WHERE { VALUES ?i { wd:Q… } ?c wdt:P452 ?i ; wdt:P159 ?h ; wikibase:sitelinks ?s . ?h wdt:P625 ?coord . FILTER(?s > 0) FILTER NOT EXISTS { ?c wdt:P576 ?d } }`. Count the companies whose coordinates lie within 30 km of the city centre. Industry items used:

| Industry | Wikidata items |
|---|---|
| food | Q540912 Q11644505 Q4899370 Q107601756 Q3150593 Q12752882 Q1187656 Q12216502 |
| energy | Q862571 Q1304795 Q2151621 Q1341477 Q2316331 |
| pharma | Q507443 Q15067276 Q7108 |
| auto | Q190117 Q786820 |
| aero | Q3477363 Q392933 |
| chem | Q207652 Q1924906 Q2285982 Q4063722 |
| tech | Q880371 Q11661 Q638608 |
| finance | Q837171 Q57774188 Q806718 Q22687 Q43183 Q2518196 Q16319025 |
| retail | Q126793 Q484847 Q177777 Q651658 |
