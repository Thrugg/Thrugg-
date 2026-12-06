# The Funds Ladder — maintenance notes

Financial targets as a ladder: what comes next, when each rung is reached at the current monthly pace, whether anything misses its date, and what would fix it. First draft 14 Nov 2026; rebuilt 6 Dec 2026 with the planning answers (dates, reordering, what-if, real pace) and a new design.

## What is where

| File | What it does |
|------|--------------|
| `js/engine.js` | The sums, pure functions: how one monthly amount is shared between rungs (`split`), when each rung is reached (`project`, optionally month by month with `series`), the planning answers (`monthlyForDates`, `reorderFix`, `whatIf`, `compareRules`, `pace`, `insights`) and the own-or-rent card (`carMaths`). |
| `js/ui.js` | Every screen: Ladder, Plan, Log, Own or rent (car), Settings, and the rung, money and add sheets. |
| `js/store.js` | Saved state, the example ladder, reading Safety Net Score, backup export and import. |
| `js/i18n.js` | English and French. |
| `test/ladder.test.mjs` | `node --test ladder/test/*.mjs` — 14 checks on invented figures. |

## How it works

- A rung has a target (typed, or the sum of several lines), an amount already set aside, an optional "wanted by" month and a share.
- One monthly amount is shared by one of two rules. **One after the other:** the lowest unfinished rung takes everything it needs, the rest overflows upward. **By shares:** each open rung takes its percentage; a rung that fills up hands its surplus to the others.
- The projection repeats that month after month and gives the month each rung is reached. A rung reached after its date is flagged, with the monthly amount the dated rungs would need.
- "Put this month's amount on the ladder" applies the split to the saved amounts and records it in the Log. The last entry can be undone.
- Paused rungs are skipped. Rungs can be moved sooner or later.

## Planning answers (Dec 2026)

- **Monthly amount for the dates** (`monthlyForDates`): the smallest amount, to the nearest 10, at which no dated rung is late with the current order and rule (bisection, then stepped down by 10). `null` when a date is this month or already past.
- **Reorder fix** (`reorderFix`, fill-in-order only): tries moving each late rung to every lower position and keeps the move that leaves the fewest rungs late (the shortest move on a tie). The insight says whether it fixes every date or only some; "Move it" applies it.
- **What if** (`whatIf`): months gained per rung for an extra amount a month (Plan, slider −500 to +1,000). **Rule comparison** (`compareRules`): months earlier or later per rung with the other rule, and the late count under each.
- **Real pace** (`pace`): money logged per calendar month over the last 6 months (fewer if the log is younger), this month counted only once it has an entry; the streak is the months in a row with an entry, and an unlogged current month does not break it.
- **Insights** (`insights`), in this order: no monthly amount; rungs late (with the amount that keeps every date); the reorder fix; sharing by shares when it leaves fewer rungs late; the emergency fund not at the bottom of an in-order ladder; real pace under 85 % of the plan (with the next rung's date at that pace); this month not logged yet; a streak of 3 months or more; an ETF rung without an expected return; a rung more than 3 years away with inflation off; a rung without a target; what 100 more a month does to the top rung; rungs reached. The Ladder tab shows three, the Plan tab all.
- **Putting money on**: the sheet starts at the monthly amount and can be changed for a bonus or a short month; the preview says which rungs it reaches, and reaching one opens a short celebration sheet.

## Design (Dec 2026)

Dark by default (light follows the system): deep green-black, glass cards, emerald for money growing, gold for rungs reached, and one colour per rung (`PAL`, by its place on the ladder) shared by the ladder, the split bar, the climb chart, the timeline and its sheet. Bricolage Grotesque for display and figures, Instrument Sans for text, IBM Plex Mono for labels. The hero is always dark. Screens rise in, rings draw and bars grow on the first render and on tab changes; nothing moves under `prefers-reduced-motion`. From 980 px wide the cards form a 12-column grid. The monthly slider redraws the hero, stats, insights, split and ladder live without redrawing itself.

## Growth and inflation (Nov 2026)

- A rung can have an expected return (`ret`, % a year): each month of the projection what is already in it grows by ret/12 before this month's money is shared out. Use it for invested rungs (ETF) and cash at the savings rate.
- `S.infl` (Settings, % a year, 0 = off) grows every target by infl/12 a month in the projection, so distant targets are in today's money. The "Put this month's amount" step is unchanged: it never adds growth to the saved figures.

## Links with Safety Net Score and Gains & Greeks (Nov 2026)

- Move buffer: with its link switched on, the target is "what the move needs on the day you leave" from Safety Net's move planner (`moveNeed.through` in `safetyNetScore.v1`, written once the planner is used). What is set aside stays typed here.
- ETF core: with its link on, the saved figure is "Capital invested" from Gains & Greeks' tax desk (`gg.v1` → `p.cap`, euros). The target stays yours, and this month's money is not added to a linked balance.
- Links apply only when the currencies match.

## Link with Safety Net Score

The emergency-fund rung can read its figures from Safety Net Score on the same device: cash savings from the active profile, and the "Excellent" level as the target. Safety Net Score writes its four levels into its own saved state (`levels`) each time its score tab is drawn, so it must have been opened once since 14 Nov 2026. If the levels are missing, or the currencies differ, the amounts typed on the rung are used. The link is read-only: money allocated to that rung is logged here, and the person updates their savings in Safety Net Score.

## Own or rent (the car tab, formerly "812 maths")

Yearly loss of value + insurance + service, divided by the price of one premium rental day, gives the rental days the same money buys. With the days the person would really drive, it compares the cost per driven day. The break-even is the number of rental days the yearly cost buys; a slider sets the days you would really drive, and the saving is also given in months of the ladder. All inputs are typed by hand. The money tied up in the car is left out, which the screen says.

## Data and privacy

State is one browser key, `ladder.v1`, mirrored through `../cloud.js` under the app key `ladder` once signed in. Nothing is saved until the person changes something. The example ladder uses invented amounts, and its dates are counted from the day the app is opened, so the repository describes no real plan.

## Left for later (from the brief)

Feed the 812 card from Prüfstand's used-price model; pull the dog rung from Doodle Window's cost ledger; a house-deposit rung from Seuil.

## After a change

Run the tests, then bump `V` in `sw.js` so installed copies pick up the new files.
