# Safety Net Score — maintenance notes

Safety Net Score is a static web app (no build step) in `safety-net/`. It sizes an emergency fund to the unemployment insurance of 16 European countries. It runs everything a person owns through five crises (the Storm test) and lays out where each euro belongs (the Fortress), with one-tap moves.

No personal data belongs in this folder: the repository is public. The example profile and the test figures are invented.

## Files

| Path | What it does |
|---|---|
| `index.html` | Head, the six screens' markup and two inline scripts: the country rule set (`NETSCORE_DATA`) and the benefit engine (`NETSCORE`). `tests/engines.test.mjs` reads these two scripts by position, so they stay inline, first and second, without `src` |
| `js/storm.js` | The Storm engine, pure functions (classic script, also loadable from Node): asset tiers and layers, the five storms and their price paths, `MARKET` (rates, inflation, long-term unemployment, deposit guarantees, product names, pension release rules, tips per country), storm length, month-by-month run, fortress allocation, moves, ranked insights |
| `js/salary-data.js` | The salary board's data: 44 cities, 10 industries, tax rules of 23 countries, rents, bonus, exchange rates, price levels and the inputs of the access score. Every figure with source, date and grade; blanks are `null` with `why` |
| `js/salary.js` | The salary engine, pure functions (classic script, also loadable from Node): net pay per country, industry effect, rest after rent, months to a target, access score, sorting, filters, list of blanks |
| `js/plan.js` | The plan engine, pure functions (classic script, also loadable from Node): the decision about one city (`decide`), goals with dates (`ladder`), the timing inside a month (`month`, `lengths`), and their invented examples |
| `js/status.js` | Which version of the app is running, the update banner, and how old the data on a screen is (pure functions, then the browser part) |
| `js/app.js` | Interface: Score (ring, storm card, insights, inputs, levels, strategy and goals, day-by-day chart, household, history), Storm (picker, cockpit gauge, stacked chart by layer, liquidity waterfall, assumptions, AI exposure, all-storms radar), Fortress (towers, moves, what you own, where to keep it), Plan (goals with dates, monthly timing), World (compare, move planner, relocation sprints, salaries with the city view and the decision view), Guide (rules, method) |
| `css/app.css` | Design system: tokens for light and dark, layer colours `--L-*`, top bar and floating tab bar, every component, motion (off with reduced motion) |
| `test/storm.test.mjs`, `test/salary.test.mjs`, `test/status.test.mjs`, `test/plan.test.mjs` | `node --test safety-net/test/*.mjs` |
| `fonts/` | Served from here, no font request to another site |

After changing anything under `safety-net/`, bump `V` in `safety-net/sw.js` and `VERSION` in `js/status.js` to the same text (`2026.12.31a`: date and a letter, only ever upwards; a test compares the two), and add any new file to `CORE` in `sw.js`.

## Updates and the version line

A new service worker installs and then waits; nothing in `sw.js` calls `skipWaiting()` on its own. `js/status.js` compares the version of the page with the one of the waiting worker (the worker answers `{type:'version'}`):

- same version (the page came fresh from the network, only the offline copy is behind): the worker is let in without a word;
- the page is older (left open, or opened offline): the banner "A newer version is available — tap to update". A tap sends `{type:'skip'}`, and the page reloads once when the new worker is in charge, or after four seconds if it stays silent. "×" puts the banner away; the line at the bottom of the app keeps its Update link;
- first install, or offline: nothing.

The page checks when it opens, when it comes back to the front, when the network returns, and once an hour, at most once a minute. It reloads only after a tap and at most once, so there is no way into a loop. The version is shown at the bottom of every page and in the Guide. The worker asks the browser cache to check each file (`no-cache`), otherwise an update could mix files of two versions for ten minutes. `status.js` stays the first script after the two inline ones, so a page whose other scripts fail can still be updated.

The tests play the browser with plain objects. Only a real browser shows: the worker life cycle, the installed app on iPhone and Android (which may keep a page for days), and the look of the banner.

## Dates on the screens

`<p class="stamp" data-stamp="…">` in `index.html` names what a screen shows; `DATED` in `js/app.js` ties each name to a date inside the data: `rules` = `ASOF` in the inline data, `fx` = `FX.date` there, `market` = `MARKET.asof`, `salaries` and `read` = `ASOF` and `READ` in `salary-data.js`. `data-date="…"` puts one date into a sentence. Never type such a date into the markup or into `app.js`; a test looks for it. Once a date is more than 13 months old (`LIMIT`), or cannot be read, the screen shows a warning. A date without a day counts from the last day of its month, quarter or year. The salary board also checks the date of every pay range and rent, and of the industry effect when an industry is picked.

## What is stored

One object under `safetyNetScore.v1`, synced with `../cloud.js` (app key `safety-net`). Each country profile keeps `savings` (the cash total the levels use) and `reserves` (`current, instant, mmf, term, bonds, gold, equity, stocks, crypto, locked`). The four cash tiers always add up to `savings`: editing savings on the Score page moves the difference into instant access, and editing a tier on the Fortress page rewrites savings. Older saves without `reserves` count all savings as instant access. `exposure` (low, mid, high, very) and `partner.sameSector` feed the storms. `storm`, `mix`, `sub`, `tab`, `basis`, `span` and `board` are screen choices and are not synced. The Funds Ladder and the hub read `savings` and `levels`: keep those fields.

`salary` is the profile of the salary board, typed by the person and synced: `role, sector, years, net, cur, langs, citizen, permits, degree, household, net2, target`. `net2` is the second net pay a month for a couple or a family: `null` is blank, `0` means none. It starts as an invented example (`SD.EXAMPLE`, flag `example`); the first edit removes the flag. `sector` is the current industry; a profile saved before it existed shows "not entered" and never takes over the one of the example. `board` holds the industry, the sort order, the filters, the open city, `view` (`decide` = the decision view of that city) and `move`, the draft typed there (`cost, net, rent, ess, cur`; a missing field was never touched and is filled in, `null` was emptied and stays blank).

Three keys are synced and missing until the person writes them; every one of them may be absent in an older save:

- `plan`: `city, ind, cost, net, rent, ess, cur, at`. Written only by "Use as my plan" in the decision view, removed by its Remove button.
- `goals`: `cur, fund, items, ex`. `items` is an object by id, not a list, because `../cloud.js` merges objects field by field and lists only as a whole. An item has `name, amount, date (YYYY-MM-DD), saved, monthly` and `src`, the id of a goal copied from the Strategy card. `fund` is the monthly amount for the safety net; `null` follows the Strategy card.
- `cashflow`: `cur, start, salaryDay, salary, rentDay, rent, bills, ex`. `bills` is an object by id with `name, day, amount`.

Without `goals` or `cashflow` the page shows an invented example from `js/plan.js` and stores nothing. The first edit stores it with `ex: 1`, and the page keeps saying so until the person marks it as theirs or empties it. "Add a goal" from the example starts a clean list. Nothing on the Plan screen writes to `savings`, `reserves`, `monthlySaving`, `levels` or any other field of a profile; a test looks for it. The goals of the Strategy card (`profiles[].goals`) stay where they are.

## The model in one paragraph

A storm has a length (a base number of months × a country factor from the share of long-term unemployed, × the AI exposure for the AI storms, capped at 36). It has a price path for each asset kind and an optional rise in prices. Each month, spending minus benefit and other income is drawn from the tiers in liquidity order. A sale below the pre-storm price counts as a loss, and pension money opens only where the law allows. The fortress places money by when a storm needs it: one month of bills in the current account; the first two years of the gap in instant access under the deposit guarantee; any overflow in term deposits, then a money-market fund; the third year in short bonds. What is left goes to growth, with caps on single stocks (10 %) and crypto (3 %). Moves into growth from cash, bonds or gold are listed as optional and are never applied by "Build the fortress".

## The salary board in one paragraph

Each city has a published gross range for controlling and FP&A. Years of experience pick one of its three steps (up to 3 years, 4 to 8, 9 or more). An industry multiplies it by one ratio: the US median pay of financial analysts in that industry ÷ the median in all industries. The tax functions in `js/salary.js` take off tax and contributions for one single person without church tax. The headline is this net. Where people pay a health premium themselves (`HEALTH`: Switzerland by canton, Netherlands, United States) it comes off next, then the rent of about 80 m², and the savings target ÷ what is left gives the months. Where health cover is already in taxes or contributions, or the employer has to pay it (Dubai), there is no line; a test pins that. The city view alone also shows the net with the middle of the bonus range, and three optional texts: `facts` of a city ("Good to know": Luxembourg, Zug, Oslo, Dubai, Stockholm, Hong Kong), `jobLoss` of a country the Score has no rules for (Hong Kong, Emirates), and `short`, a warning repeated on the board next to a net pay that buys little protection (same two). With a couple or children entered, the board adds one line, what is left with the second net pay (`household()` in `js/salary.js`): what is left + `net2` − a second health premium where people pay their own. The second pay is not taxed and not changed from city to city, premiums for children are not counted, and nothing else moves: net pay, tax, order and points stay those of one single person. The access score adds weight × points ÷ 5 over eight factors and scales to 100 over the factors that have data. Never show it as a percentage or as a chance of being hired. On screen a plain number is sourced, a dotted line under it means modelled, and a dash means there is no reliable data.

## The decision view

Opened by "Decide" on a row of the board or in the city view. Pay, premium, rent, rest and points are the ones of the board. The fund target is `N.compute` of the country for the pay of that city, level Good (`TARGET`), with no severance unless the person has an own profile there. Essential spending there is, in this order: typed; from the own profile of that country; the one of the active profile with the rent now replaced by the rent there, plus the health premium where the person starts to pay one; or only converted, when a rent is missing. The view says which. Months to save the target are counted twice: from what is left after rent, and after all essentials. Payback = moving cost ÷ (what is left there − (net now − rent now)), rounded up; a gain of zero or less never pays back. A country without `app` has no benefit rules: say so, show `jobLoss` where it exists, and never estimate a benefit. The second net pay is not part of it.

## Goals and monthly timing

Goals: needed a month = what is missing ÷ whole months to the date (at least one). The promises of a month are the safety net, the debt share and the goals of the Strategy card, and every goal that is not paid for yet; together they are held against `monthlySaving` of the active profile. When they do not fit, the safety net and debts come first, then goals by date. What is put aside is held against `savings`, then against everything that can be sold. The page also shows the score without the money that belongs to goals.

Timing: a month of 28, 29, 30 or 31 days. A day the month does not have moves to its last day. **On the same day rent and bills go out before the salary comes in**, the careful order; the page says so. The lowest balance is the lowest point within a day. Weekends, bank holidays and daily spending are not modelled. It must never feed the Score, the levels or the fortress.

Grades: A official or checked against a published result, B a good fit, C a proxy (region or country for a city, a neighbouring title, a converted figure), D weak. A result carries the worst grade of what went into it.

## Yearly update

See `RULES.md` in the repository root: the country rules in January, the `MARKET` block of `js/storm.js` and the salary board at the same time.

### Salary board: the yearly refresh

All of it happens in `js/salary-data.js`, in the second half of January, when the new salary guides and tax tables are out.

1. Run `node --test tests/*.mjs safety-net/test/*.mjs`. Everything must pass before anything is changed.
2. **Pay** (`CITIES[].pay`). Open each `url` and read the new edition: Robert Half (percentiles, by city), Hays, Michael Page, Robert Walters, then official statistics (Statistics Norway table 11418, Statistics Sweden SSYK 2412, the Czech ISPV for Prague), Michael Page for Zug and Dubai, LHH for Madrid. Brussels is a monthly figure × 13.92, Dubai a monthly one × 12 that the page calls yearly: check whether it still does. Rotterdam shares the national Dutch range with Amsterdam; say so as long as no guide splits them. Update the three figures, `edition`, `date`, `n` and `conf`. Keep the same job title from year to year, or say in `note` that it changed. Try the blanks again: Salzburg, Monaco. A blank stays `pay: null` with a `why`; never fill it from memory, from a neighbour city or from an average of all jobs.
3. **Open the pages themselves.** Set `opened: true` only when you saw the figure on the page; a search extract is not a check. If a page cannot be opened, set `opened: false`, start the note with "Not opened" and lower the grade by one step (C at best). Then make `READ_NOTE` say exactly what was opened. On 27 December 2026 these refused automated visits and need a normal browser: Pararius, livingease.ch, idealista, SeLoger, Domain, `www.bls.gov` and Statistics Denmark (needed for the pension share of the Copenhagen pay). On 28 December 2026 also daft.ie, the Toulouse page of SeLoger, canada.ca, regjeringen.no and mpsv.gov.cz; another source was used for each. Job titles: only "Controller" for the city itself can be a B. A neighbouring title (FP&A analyst, financial or business controller) or a step above (senior financial analyst, finance business partner) is a C at best, and the note says which it is.
4. **Industry effect** (`INDUSTRIES`, `IND_SRC`). Take the newest BLS OEWS industry tables for occupation 13-2051: the median hourly pay per industry and for all industries, same month. Replace all of them together, never one alone. If a European source with pay for this job by industry turns up, prefer it for its country and raise the grade.
5. **Tax** (`COUNTRIES[].tax`, `PLACES`, `CH_FED`). The tariff, allowances, contribution rates and ceilings of the new year, from the tax office or the law. The German tariff must equal `deTariff` in `index.html`; a test compares them. Then compare each country with one published result for the new year and write it into `check` (for the ten countries of December 2026: luxtoday.lu, income.ie, indexo.be, conta.no, the Swedish monthly table 32, anchorless.io, penize.cz (countly.cz uses an old rate), aftertaxcanada.ca, the worked examples of the Hong Kong tax office; the Emirates have nothing to compare), and renew `OECD` (Taxing Wages, `AV_RITEESSC` for a single person, from the data service linked there): the test fails when a country drifts away from it.
   Changes that are easy to miss: the Luxembourg ceiling is a yearly average, because it moves with every index step, and the temporary credit of 2026 ends; the Irish PRSI rate changes in October; the Belgian special contribution has six steps a month; the Swedish allowance and job credit follow the price base amount (`pbb`); Zug and Zurich each have their own tariff and multiplier (`PLACES`), never one for both.
6. **Health premiums** (`HEALTH`), in October to December: Federal Office of Public Health, table "mittlere Prämie pro Altersklasse", adults from 26, by canton (Zurich, Geneva, Basel-Stadt, Zug); Zorgwijzer, average basic premium; KFF Employer Health Benefits Survey, worker contribution for single coverage ÷ 12. Never add a line where health is `inside`. No figure means a `why` and no `v`: the board then marks the city as not fully comparable.
7. **Rent** (`CITIES[].rent`): 80 m² × the newest price per m², or the flat closest to 80 m². Keep the kind of source the same, or the cities stop being comparable. Middle-one rules: Singapore takes the city fringe, Hong Kong takes Kowloon (class C, 70 to 99.9 m²), Dubai the middle one of the eleven communities in the list, Oslo the plain mean of its four price zones. Luxembourg takes the mean for 70 to 89 m² (figure 5 of the report), which exists only for the whole country, so it is likely low for the city. Do not go back to the median of all adverts in the city: those flats are 55 m² on average and cost more per m².
8. **Money**: `FX` (ECB rates of one day; the dirham is not quoted, use 3.6725 per dollar) and `PPP` (World Bank `PA.NUS.PRVT.PP`, `https://api.worldbank.org/v2/country/DEU/indicator/PA.NUS.PRVT.PP?format=json&mrv=1`).
9. **Access score**: population of the commuting areas (`RIVALS.pop`, OECD functional urban areas, total population of the `F` codes; Geneva is the Swiss plus the French part; Zug is counted with Zurich, because its 30 km circle covers both; Singapore and Hong Kong from the World Bank, Dublin from Eurostat, Toronto from Statistics Canada, Dubai from the emirate), the neighbouring industries (`SECTOR.pairs`, a judgement: every pair needs its reason), vacancy rates (`vac`, Eurostat `jvs_q_r21`, B-T, not adjusted; the older dataset stops in 2025), English index (`ef`, EF EPI), city class (`gawc`), visa pay floors (`visa`), and the head-office counts (`HUB`, query below). The weights change only if the method changes.
10. Set `ASOF` and `READ`, and move the reference figures in `test/salary.test.mjs` to the new year, each with its source in the test name or a comment. Do the hand calculation again for at least three countries.
11. Bump `V` in `sw.js` and `VERSION` in `js/status.js`, add old and new figures to `data/changelog.md`, and list what stayed blank.

**Head-office counts.** On `https://query.wikidata.org/`, per industry: `SELECT DISTINCT ?c ?coord WHERE { VALUES ?i { wd:Q… } ?c wdt:P452 ?i ; wdt:P159 ?h ; wikibase:sitelinks ?s . ?h wdt:P625 ?coord . FILTER(?s > 0) FILTER NOT EXISTS { ?c wdt:P576 ?d } }`. Count the companies whose coordinates lie within 30 km of the city centre. Industry items used:

The query and the items are the same for all 44 cities. Known side effects of the circle: Zug includes Zurich, Rotterdam includes The Hague, Düsseldorf includes a part of the Ruhr.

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
