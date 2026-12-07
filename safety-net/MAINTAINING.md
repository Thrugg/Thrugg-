# Safety Net Score — maintenance notes

Safety Net Score is a static web app (no build step) in `safety-net/`. It sizes an emergency fund to the unemployment insurance of 16 European countries. It runs everything a person owns through five crises (the Storm test) and lays out where each euro belongs (the Fortress), with one-tap moves.

No personal data belongs in this folder: the repository is public. The example profile and the test figures are invented.

## Files

| Path | What it does |
|---|---|
| `index.html` | Head, the five screens' markup and two inline scripts: the country rule set (`NETSCORE_DATA`) and the benefit engine (`NETSCORE`). `tests/engines.test.mjs` reads these two scripts by position, so they stay inline, first and second, without `src` |
| `js/storm.js` | The Storm engine, pure functions (classic script, also loadable from Node): asset tiers and layers, the five storms and their price paths, `MARKET` (rates, inflation, long-term unemployment, deposit guarantees, product names, pension release rules, tips per country), storm length, month-by-month run, fortress allocation, moves, ranked insights |
| `js/app.js` | Interface: Score (ring, storm card, insights, inputs, levels, strategy and goals, day-by-day chart, household, history), Storm (picker, cockpit gauge, stacked chart by layer, liquidity waterfall, assumptions, AI exposure, all-storms radar), Fortress (towers, moves, what you own, where to keep it), World (compare, move planner, relocation sprints), Guide (rules, method) |
| `css/app.css` | Design system: tokens for light and dark, layer colours `--L-*`, top bar and floating tab bar, every component, motion (off with reduced motion) |
| `test/storm.test.mjs` | `node --test safety-net/test/*.mjs` |
| `fonts/` | Served from here, no font request to another site |

After changing anything under `safety-net/`, bump `V` in `safety-net/sw.js` and add any new file to `CORE` there.

## What is stored

One object under `safetyNetScore.v1`, synced with `../cloud.js` (app key `safety-net`). Each country profile keeps `savings` (the cash total the levels use) and `reserves` (`current, instant, mmf, term, bonds, gold, equity, stocks, crypto, locked`). The four cash tiers always add up to `savings`: editing savings on the Score page moves the difference into instant access, and editing a tier on the Fortress page rewrites savings. Older saves without `reserves` count all savings as instant access. `exposure` (low, mid, high, very) and `partner.sameSector` feed the storms. `storm`, `mix`, `sub`, `tab`, `basis` and `span` are screen choices and are not synced. The Funds Ladder and the hub read `savings` and `levels`: keep those fields.

## The model in one paragraph

A storm has a length (a base number of months × a country factor from the share of long-term unemployed, × the AI exposure for the AI storms, capped at 36). It has a price path for each asset kind and an optional rise in prices. Each month, spending minus benefit and other income is drawn from the tiers in liquidity order. A sale below the pre-storm price counts as a loss, and pension money opens only where the law allows. The fortress places money by when a storm needs it: one month of bills in the current account; the first two years of the gap in instant access under the deposit guarantee; any overflow in term deposits, then a money-market fund; the third year in short bonds. What is left goes to growth, with caps on single stocks (10 %) and crypto (3 %). Moves into growth from cash, bonds or gold are listed as optional and are never applied by "Build the fortress".

## Yearly update

See `RULES.md` in the repository root: the country rules in January, and the `MARKET` block of `js/storm.js` at the same time.
