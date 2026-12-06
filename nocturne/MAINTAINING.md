# Nocturne — maintenance notes

Nocturne is a static web app (no build step) in `nocturne/`. Everything runs in the browser. It is a sleep coach for athletes: it reads the sleep recorded in Apple Health, finds the person's real trend, and moves their goal up by small weekly steps (the glide path), the way training load is built. Nights are judged against that week's goal with a margin, never against the final need, and the app only asks what got in the way when a night really fell short.

No personal data belongs in this folder: the repository is public. Tests and example nights are invented.

## Files

| Path | What it does |
|---|---|
| `index.html`, `app.css` | Shell, floating glass tab bar with icons, SVG gradients, design tokens (night by default, a day palette, and a warm faded palette after 21:00) |
| `js/main.js` | Start-up, the sync switch (`../cloud.js`, app key `nocturne`, localStorage key `nocturne.v1`), service-worker notice |
| `js/sleep.js` | Pure functions on nights: one night from raw Health samples, dates, regularity index, timing, kinds of day, example nights |
| `js/coach.js` | The coach, pure functions: trend, glide path, verdict and score of a night, debt, readiness, tonight's schedule, patterns, irregular nights, ranked findings |
| `js/health.js` | Apple Health import: streaming reader for export.zip / export.xml, sleep-record accumulator, merge into stored nights |
| `js/charts.js` | SVG: night-by-night chart (bars, trend, goal steps, need), rhythm (actogram), week profile, score ring |
| `js/ui.js` | The five screens (Tonight, Trends, Journal, Coach, Settings), the night sheet, import, sync and wipe sheets |
| `js/i18n.js` | English and French. `*word*` is set in the serif italic, `~figure~` in gradient numerals. A test checks both languages have the same keys and that every key used on screen exists |
| `js/store.js` | State, save, backup, migration of older saves |
| `js/links.js` | Forge training load, if-then streak, window advice, where to ask the forecast for |
| `test/nocturne.test.mjs` | `node --test nocturne/test/*.mjs` |
| `vendor/fflate.min.js` | Zip reader (MIT), same file as Forge's |
| `fonts/inter-tight.woff2`, `fonts/instrument-serif-italic.woff2` | Inter Tight variable and Instrument Serif italic, Latin subsets (SIL OFL, `fonts/OFL-*.txt`); served from here, no font request to another site |

After changing anything under `nocturne/`, bump `V` in `nocturne/sw.js` so phones fetch the new files, and add any new file to `CORE` there.

## What is stored

One object under `nocturne.v1`:

- `nights[date]` — `date` is the day you wake up. `a` minutes asleep (main sleep), `b` minutes in bed, `on` / `off` sleep onset and final wake in minutes from midnight of that date (negative = the evening before), `w` minutes awake in between, `s` every asleep interval of the window (naps included), `n` nap minutes, `m: 1` when "in bed" was recorded (`bs` = start of time in bed), `d` `[core, deep, REM]`, `src` source name, `z` time zone when not the usual one. About 140 bytes a night. Forge, the year in review and the apps hub read this format too: do not change it.
- `tags[date]` — `{ t: [causes] or ['clean'], n: note }`. Causes: `winddown`, `screen`, `training`, `social`, `travel`, `dog`, `other`. `clean` = "nothing special" and excludes the others. A tag can exist before its night is imported.
- `hard[day]` — `1` when that day had a hard training session (the night after it aims 15 min longer).
- `plan` — `start` (date or null), `pace` (`gentle` / `steady` / `bold`), `l0` (starting level in minutes, frozen at the start), `wake = { work, weekend, off }` (minutes or null = the person's median for that kind of day), `wind` (minutes).
- `target` = the need (minutes, default 510), `activity` (`light`, `regular`, `heavy`, `elite` or `forge`), `off` (time-off ranges), `ifthen`, `lang`, `theme`, `imp` (summary of the last import), `demo`, `ui` (open tab and period; never synced).
- Older saves (`migrate` in `store.js`): the 2025 plan's `gain`, `conv` and `base` are dropped and the glide path has to be started again; wake times and wind-down are kept; `activity: 'very'` becomes `elite`; old tab names map to the new screens.

Sync is off until the person switches it on for the device (`nocturne.sync` = `1` in localStorage; Settings → Sync, or the question shown on the first screen when the device is already signed in through another app). Only then does `main.js` call `Cloud.mirror`. "Delete on this device only" is carried out at the next page load, before any sync starts, so it cannot empty the account.

## Import rules (`health.js`, `buildNight` in `sleep.js`)

- Only `HKCategoryTypeIdentifierSleepAnalysis` records are read. The file is read in 256 KB slices, unzipped as a stream, and the text is scanned for those records without splitting it into lines. Any XML at the top of the archive is read except `export_cda.xml` (a French iPhone names the file `exportation.xml`).
- A sample belongs to the night of the next morning when it starts at 18:00 or later. Nights older than 24 months are skipped (`sinceDate`).
- One source per night: the one with sleep stages when it holds at least half of the largest source's sleep, otherwise the one with the most sleep. Two sources are never added together.
- The main sleep is the group of asleep stretches less than 2 h apart (`SESSION_GAP`) with the most sleep. Other sleep in the window is a nap: kept for the regularity index, not counted in the night's figure.
- Time in bed = "in bed" samples of any source from 3 h before onset to 90 min after the final wake, merged with onset → wake. Without such samples it is onset → wake and `m` is absent.
- Nights with "in bed" samples only (no sleep tracked) are left out and counted in the import summary.
- Clock times use the offset written in the export (the time zone of the phone when the export was made). A night whose `HKTimeZone` differs from the most frequent one keeps that zone in `z`.
- Merge: nights are keyed by date. A re-import overwrites a night with the file's version (same values = unchanged, different = completed), keeps nights missing from the file, never touches tags.

## The coach (`coach.js`)

Three numbers drive everything: the **need** (Settings → Coach, with a suggestion from training load), the **trend** (what the person actually sleeps) and this week's **goal** on the glide path, between the two.

- **Trend** (`trend`): exponentially weighted average of minutes asleep with a 7-day half-life over 84 days; 7- and 28-day averages; `change28` = last 28 days − the 28 before (8 nights each), which sets the direction finding (±10 min).
- **Glide path** (`glide`): weeks of 7 days from `plan.start`. The first goal = starting level + pace (10 / 15 / 20 min), capped at the need. At the end of each week with at least 4 nights: average ≥ goal − 10 → reached, goal + pace; ≥ goal − 25 → close, goal holds; otherwise missed, goal = min(goal, max(starting level, goal − pace, average + pace)). Fewer than 4 nights → thin, goal holds. Everything is recomputed from the nights, so a late import corrects past weeks. Before a plan starts, the rolling goal is the two-week level + one step.
- **Baseline for a new user** (`baseLevel`): the 14 days before a night, or, with fewer than 5 such nights, the average of the nights around it. A first week is never judged against the final need.
- **One night** (`judge`): delta = asleep − goal. Ahead (≥ 0), on plan (within 20 min, `TOL`), short (20–60 min under), rough (an hour or more). Flags: late (onset ≥ 60 min after the usual median of the previous 28 days), early (woke ≥ 60 min before usual and under the goal), broken (≥ 45 min awake or efficiency < 80 %). It asks for a reason only when short or rough, or under the goal and also broken or late. A night that met its goal never asks; its flags still show as pills. Score /100: duration 50 (linear from goal − 2 h to the goal), timing 20, continuity 15, efficiency 15 (12 when "in bed" is not recorded).
- **Debt** (`debt`): 14 nights against the need, weights 1 down to 0.35, a surplus counts half (Kitamura 2016: one hour of debt took four days to recover). Band by the weighted shortfall per night: low < 20 min, moderate 20–50, high > 50. Shown from 5 nights.
- **Readiness** (`readiness`): against this week's goal, not the need. Easy when last night < 6 h or the 3-night average is 75 min under the goal; steady when last night is 40 min under, the 3-night average 35 min under, or the debt is high; otherwise go. A nap suggestion (Lastella 2021) comes with steady and easy.
- **Tonight** (`tonight`): wake time for the kind of day; sleep aimed = goal (+15 after a hard session, +15 with a high debt, at most need + 30); time in bed = aim ÷ the person's median efficiency (0.80–0.97, from 5 measured nights), or aim + median time awake + 15 min; lights out = wake − time in bed, never more than 30 min earlier than the usual bedtime (`full` keeps the uncapped figure for the note). Runway: last coffee 8 h before, last big meal 2 h 30, phone away 1 h, wind-down as set.
- **Patterns** (`patterns`): over 8 weeks, each cause against the nights without a cause: minutes per night, delay of onset, and minutes per week (impact × frequency). Week profile by the evening the night starts on.
- **Irregular nights** (`irregular`): short, rough, late, broken or early nights of the last 14–28 days with a reason: the person's tags first, else inferred (time-zone change, hard session the day before, a late nap the day before, an evening doze, a Friday or Saturday evening, tagged nothing special).
- **Findings** (`insights`, last 28 days): direction, need set low for the load, regularity (UK Biobank quartiles 74 / 81 / 86), onset spread (60 min), weekend shift (45 / 75 min), late onset with heavy or elite load, efficiency (85 %), costliest cause (≥ 20 min a week), last plan week. Ranked 2 = act first, 1 = watch, 0 = going well.
- **Need suggestions** (`NEEDS`): light 7 h 45, regular 8 h 15, heavy 8 h 45, elite 9 h. Judgement figures built on the 7–9 h adult recommendation, Sargent 2021 (175 elite athletes: self-assessed need 8.3 h, obtained 6.7 h), Walsh 2021 (individual figure over one rule) and Mah 2011 (sleep extension). The screen says no formula exists.
- **Sleep Regularity Index** (`sri` in `sleep.js`): Phillips et al. 2017. Minute by minute over 18:00 → 18:00, only pairs of consecutive days that both have data.

The playbook on the Coach screen quotes Kitamura 2016, Van Dongen 2003, Mah 2011, Sargent 2021, Walsh 2021, Lastella 2021, Drake 2013, Phillips 2017, Windred 2024, Nikbakhtian 2021 and Leproult 2011, each worded as a small study or an association. Update the text in `i18n.js` (`pb.*`, `in.*`) and the `SOURCES` list in `ui.js` together.

## The screens

- **Tonight** changes with the hour. Before 15:00: last night (score ring, duration, verdict, timeline, stages), the question only when the night asks for one, the glide path, readiness, tonight's schedule, the runway, the if-then, debt, nights to explain. From 15:00: tonight's lights-out leads, with the hard-session switch. When last night is not imported yet, a quiet banner offers an optional note instead of a question.
- **Trends**: 7 days, 4 weeks, 3 months or a year (weekly bars). Stats band, night-by-night chart, rhythm, week profile, cost of each cause, nights that stood out, stages.
- **Journal**: nights grouped by week with score, mini timeline and difference to the goal; a tap opens the night sheet. "Review" on Tonight walks through the nights to explain one after the other.
- **Coach**: ranked findings, training load (Forge when available), need with the suggested value, plan settings (pace, alarms by kind of day, wind-down, restart or stop), time off, playbook and sources.
- **Settings**: import, language and theme, sync, backup, about.

## Kinds of day (`dayType`)

A night is a **workday**, **weekend** or **time-off** night according to the day you wake up on: time off = wake date inside a range in `S.off` (`[{ a, b }]`, entered on the Coach screen), otherwise Saturday/Sunday = weekend, otherwise workday. Each kind has its own alarm; the weekend shift finding counts time off as free days.

## Other apps and the evening (`js/links.js`)

- **Training load from Forge**: moderate-equivalent minutes a week from Forge's workouts (light × 0.7, moderate × 1, vigorous × 1.4, very hard × 1.7): under 180 light, under 420 regular, under 720 heavy, above elite.
- **If-then for the evening** (Tonight): one implementation intention for the costliest cause of 8 weeks, shown when it costs 20 min a week or more, ticked each evening (`S.ifthen`), with the streak.
- **Open the window tonight?** (in the runway): Open-Meteo hourly temperature from 21:00 to 07:00 for Sillage's town, else Cordée's home, else Munich; above 20° warm night, 12–20° open, 5–12° tilt, below 5° air then close. Cached for the day under `nocturne.wx`.

## Not done yet

- Never run on a real iPhone or against a real Health export: the import is tested on invented archives. First real import: check the count of nights and one or two nights against the Health app.
- Naps count for regularity but not in the night's figure. Travel nights are shown on the export's clock.
- Readiness uses sleep only; Forge's training log could add acute load.
