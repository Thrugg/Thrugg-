# Seuil — maintenance notes

Rent or buy: for any place, how many years you must stay before buying wins, as a range, with every cost counted. First draft built 14 Nov 2026; the plan is to improve it from real use.

## What is where

| File | What it does |
|------|--------------|
| `js/packs.js` | Country rule packs: Germany, Switzerland, Denmark, Poland, France, and a neutral "Other country". Purchase tax by region for Germany (16 Länder) and Switzerland (10 cantons). Each value has a source link shown on the Rules tab. |
| `js/engine.js` | The model. `simulate` runs one scenario month by month for 60 years (`HORIZON`); `analyse` adds the threshold, its range and the bridge. Pure functions, no screen. |
| `js/levers.js` | What would change the answer: the price, rate and rent at which both sides are level at the planned stay (bisection on the model), the best deposit among the usual shares, the renewal risk, and checks on the guesses. Returns numbers and a patch; the words are in i18n. Pure functions. |
| `js/dec.js` | Reading a typed number: comma or point as the decimal mark, spaces between thousands ignored. |
| `js/charts.js` | The drawings: `arch` (the verdict as a doorway: the track runs up the left post, over the top and down the right post, rent-coloured until the threshold, buy-coloured after; a white door at the threshold and a brass dot at the planned stay), the crossing curves (gap tinted by the side ahead, a reading line for the finger), the simulated thresholds by year, and the comparison lines. |
| `js/ui.js` | Every screen: Verdict, Figures, Compare, Rules, Settings. |
| `js/store.js` | Saved state, the three example places, backup export and import. |
| `js/i18n.js` | English and French. |
| `test/seuil.test.mjs`, `test/levers.test.mjs` | `node --test seuil/test/*.mjs` — 24 checks on invented figures, including that every one-tap change does what its sentence claims. |

## How the answer is worked out

Two people start with the same cash. One buys; the other rents an equivalent home and invests what the buyer spent on day one (own funds, fees, works). Each month whoever pays less for housing invests the difference. For each year the model compares what each would have if they stopped there: the owner sells (selling cost, tax on the gain, loan repaid), the tenant keeps the investments after tax on gains. The threshold is the first year the owner is ahead.

The range moves four guesses one at a time (price growth ±1 point, rent growth ±1, investment return ±1.5, mortgage rate ±0.5) and keeps the earliest and latest threshold.

The bridge at the planned stay splits the difference into ten causes. They add up to the difference exactly; a test checks this for every pack and every year.

Swiss loans are modelled the Swiss way: repaid down to 65 % of the price over 15 years, then interest only. All other packs repay in full over the term.

## Renewal, simulation, research, history (Nov 2026)

- **Renewal** (`fixYears`, `rate2`): after the fixed period the rate becomes `rate2` (empty = the same rate); an annuity is recomputed for the remaining term at the new rate, a Swiss loan just pays the new interest. The one-at-a-time range moves the renewal rate with the first rate.
- **Simulation** (`monteCarlo`): 400 seeded draws; price growth ~ N(guess, 1.2 points), rent growth ~ N(guess, 1 point) correlated 0.6 with prices, return ~ N(guess, 2 points), renewal rate ~ N(guess, 1.2 points) when a fixed period is set. Shown: share of draws in which buying is ahead at the planned stay, and the 10th / 50th / 90th percentile of the threshold year.
- **Ask Claude for a place** (task `place_prices` in `../ask.js`, answered in the person's own Claude app): price and rent per m², the period they describe, a confidence word and sources, saved with the place (`research`); "Use these figures" switches the place to per-m² entry.
- **History** (`js/history.js`): Eurostat `prc_hpi_a` (all dwellings, 2015 = 100) read in the browser once a month and cached (`seuil.hpi`); average yearly growth from the latest year back ten years, shown next to the price-growth guess. Switzerland is not in Eurostat; the Claude answer's 10-year growth is shown there. Not exercised from the build machine (Eurostat is blocked there): if the site refuses the browser's request, the line simply does not appear.

## Look (v3, Dec 2026)

Deep green and brass on a cool grey page: Newsreader (serif, headings and large figures), Inter Tight (text), IBM Plex Mono (chart ticks), all in `fonts/` with their licences. Colours are tokens at the top of `app.css` (`--buy` green, `--rent` coral, `--brass`, `--hero-1/2` for the dark cards, `--s0`…`--s3` for places on Compare), each redefined for dark mode. A row of place cards sits on top of Verdict and Figures; the tab bar floats at the bottom on a phone and at the top from 1020 px.

- **Verdict**: the dark card with the arch and the threshold year counting up, the side ahead, the lead at the stay, three figures and two buttons (the first lever, every move); then the year-by-year chart, What would change it, and The detail. From 1020 px the dark card stays in view on the left.
- **Figures**: every input in four cards (the home, the money, the guesses, costs counted), with a dark live bar that keeps the answer in view while typing (sticky; a right-hand column from 1020 px). Adding a place lands here. The live bar and the place row are only redrawn when their content changes, so a tap that ends typing still lands.
- **Compare**: one dark card per place with a small arch; the first to cross wears a brass tag; tapping a card opens its verdict.

## The threshold screen (redesign, Dec 2026)

(The order below is the v2 one; v3 moved Your figures to their own tab.) Read top to bottom: the answer (the threshold year in large type, a timeline with the planned stay, three figures: the lead at the stay, the share of the 400 futures in which buying is ahead, the price in years of rent; then the two paths, which a finger can slide along to read any year), **What would change it**, **Your figures**, then **The detail** (the futures drawn year by year, the bridge, which guess matters most as a tornado, the cash side). On a screen 1020 px or wider, Your figures sit in a right-hand column that stays in view.

**Levers** (`levers(loc, analyse(loc))`), each with one tap and an undo in the toast:

| id | When | One tap |
|----|------|---------|
| `stay` | renting ahead at the stay, threshold within 40 years | plan that many years |
| `price` / `priceFar` / `priceRoom` | the price at which both are level at the stay (rounded down, so the claim holds); far = more than 40 % off; room = how much more buying still wins at | try that price |
| `rate` / `rateFar` / `rateRoom` / `rateThin` / `rateNone` | the rate at which both are level (rounded down to 0.05); far = more than 1.5 points off; thin = less than 1 point of headroom | try that rate |
| `downMore` / `downLess` | best deposit among the lender minimum, the usual share, 30, 40 and 50 %, when it gains more than 1 % of the price | use that deposit |
| `renew` | annuity loan, no fixed period set, stay over 10 years: a renewal 1 point higher after 10 years | model a 10-year fix at +1 point |
| `minDown` | own funds below the lender minimum | use the usual share |
| `growthGap` | price growth at least 1 point above rent growth: the price-to-rent ratio at the end of the stay (OECD series: it tends back to its average) | grow prices at the rent rate |
| `retHigh` | return above 7 %: world shares about 5 % real since 1900 (UBS Global Investment Returns Yearbook) | use 6 % |
| `ratioHigh` / `ratioLow` | price at least 28 years of rent (renting ahead) or at most 18 | ask Claude for local prices |
| `rentLevel` | the rent above which buying wins at the stay | ask Claude for the rent |

Decimal fields are text fields with a decimal keypad (`dec.js`): French keypads offer a comma, which a number field refuses. The live result waits 70 ms after the last keystroke; one full recalculation (threshold, range, levers, 400 futures) takes about 13 ms on a laptop.

## Yearly check (rule packs)

Once a year, and after any tax reform, re-check `js/packs.js` against the sources listed in each pack and update `PACKS_ASOF`. Points most likely to move:

- **Germany:** Grunderwerbsteuer by Land; mortgage rate.
- **Switzerland:** imputed rental value ends on 1 January 2029 (interest and upkeep deductions end with it). The pack leaves the net owner's tax at 0 for the person to fill in; from 2029 nothing needs filling in. The 20 % tax on the gain is a placeholder for the cantonal tax.
- **Denmark:** deed and mortgage-deed fees are re-set each January; property value tax thresholds.
- **Poland:** PCC exemptions; mortgage rate (it moves fastest).
- **France:** department transfer-duty rates (6.32 % or 5.81 %); flat tax on investment gains (31.4 %, same figure as Gains & Greeks).

Mortgage rates in the packs are November 2026 starting values only; the person types the rate of their own offer.

## Limits stated in the app

No free worldwide feed of prices and rents exists, so both are the person's own figures. It is a decision model, not advice. Without a fixed period the mortgage rate is held for the whole loan. Costs that tenant and owner both pay (heating, electricity) are left out.

## Data and privacy

State is one browser key, `seuil.v1`, mirrored through `../cloud.js` under the app key `seuil` once signed in. Nothing is saved until the person changes something, so a new device never uploads the examples. The three example places hold invented round figures.

## Left for later (from the brief)

A scheduled refresh of researched price and rent levels; a house-deposit rung in the Funds Ladder; link to the Relocation sprints scores; Norway pack.

## After a change

Run the tests, then bump `V` in `sw.js` so installed copies pick up the new files.

## Deposit

Each country pack has `usualDown`, the own funds lenders usually expect into the price (checked Nov 2026: Germany 20 % plus purchase costs, Switzerland 20 %, Denmark 20 % for standard terms with 5 % by law, Poland 20 % under KNF Recommendation S, France 10 %, other countries 20 %). A place whose deposit is left empty uses that share of its price (`downOf`); a typed amount, 0 included, is used as typed. Re-check `usualDown` with the yearly pack review.
