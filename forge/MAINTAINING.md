# Forge — maintenance notes

Forge is a static web app (no build step). Open `forge/` on GitHub Pages; everything runs in the browser.

## Files

| Path | What it does |
|---|---|
| `index.html`, `app.css` | Shell, floating tab bar, design tokens (dark by default, light when the device asks for it), desktop bento grid |
| `js/main.js` | Start-up, cloud sync hook (`../cloud.js`, app key `forge`, localStorage key `forge.v1`) |
| `js/ui.js` | All screens: Today, Fuel, Physique, Arena, Settings, onboarding, sheets |
| `js/calc.js` | The engine (pure functions): RMR, maintenance, adaptive maintenance, plans, body fat, percentiles, tiers, Peak/Balance |
| `js/data.js` | Benchmark packs, Compendium activity catalogue, tiers, helplines. **Every number has a source in `SOURCES`.** |
| `js/coach.js` | Pure functions for the weekly review, weekly quests, 12-week seasons, closest level-ups, duel codes, healthspan bands and the Today signals (`signals`, `rhrShift`, `streak`). Nothing extra is stored: everything is recomputed from the logs |
| `js/renpho.js` | Renpho smart-scale CSV import and the source rule that merges Renpho, Apple Health and typed values into the daily view every calculation uses |
| `js/health.js` | Apple Health import: Shortcut text payload and Health `export.zip` / `export.xml` (streamed in 4 MB slices) |
| `js/photo.js` | On-device photo measurement (MediaPipe Pose Landmarker, GPU delegate for the mask) and the marker editor |
| `js/demo.js` | The example athlete behind “Explore with an example athlete”: 18 weeks of logs (12 of them a cut), tapes, a DXA scan, records. Seeded, counted back from today, invented |
| `js/store.js` | State, persistence, photos in IndexedDB (never synced), backups |
| `js/i18n.js` | English and French text |
| `vendor/fflate.min.js` | Zip reader (fflate 0.8.2, MIT) |
| `fonts/` | Big Shoulders Display (numbers and headings) and Inter Tight (reading text), both variable, latin subset, SIL OFL, self-hosted: works offline and sends no request to Google |
| `sw.js` | Offline cache, network first. When a new version takes over, `main.js` shows a "reload" bar instead of swapping silently |
| `test/*.mjs` | `node forge/test/calc.test.mjs`, `coach.test.mjs`, `renpho.test.mjs`, `today.test.mjs`, `arena.test.mjs`, `form.test.mjs`, `links.test.mjs` and `node forge/test/health.test.mjs <path to fflate/umd/index.js>` |

## Engine (as approved in the design framework v0.9)

- **RMR**: Mifflin-St Jeor always. When body fat rests only on a smart scale or own guess (SD > 4 points), the lean-mass set gets half weight and the weight-based set the other half. Body fat known + lifting ≥ 3×/week (or ≥ 2× with ≥ 1 training year): 25 % Mifflin + 75 % mean(Tinsley-FFM, ten Haaf-FFM, Cunningham). Body fat known, untrained: mean(Mifflin, Katch-McArdle). Trained, body fat unknown: 50 % Mifflin + 25 % Tinsley-BW + 25 % ten Haaf-BW. SD = 10 %.
- **Maintenance** = (RMR + daily life + steps + stairs + workouts + after-burn) / 0.9. Daily life = awake non-exercise hours × (job MET − 1) + sleep × (0.95 − 1), all × own RMR per kg-hour (CF). Steps = net walking cost from height and speed (`walkCost`, Ludlow & Weyand 2016: VO₂ − rest = 3.85 + 5.97·V²/height ml/kg/min, 4.9 kcal per litre; 0.59 kcal/kg/km at 1.80 m and the default 1.25 m/s; the old ACSM constant 0.5 under-counted by 15–20 %). Walking speed and step length can come from the Health export (iPhone mobility metrics). Walking time is taken out of the job hours, so job and steps are not counted twice. Stride 0.415 / 0.413 × height unless measured, minus steps counted inside workouts: measured from the Health export (step samples overlapping each workout, largest source) or, without it, an estimated cadence per activity (weight training 25/min, boxing 70/min, etc.). Workouts = (MET − 1) × CF × kg × h, 2024 Compendium codes; runs with a pace = 1 kcal/kg/km. Weight-training intensity: typical session 3.5 (02054), heavy compounds 5.0 (02052), hard 6.0 (02050). From Health, lifting and sprint sessions map average heart rate with cut-offs 75/85/93 % HRmax (other activities 64/77/90 %). Apple Watch active kcal per session is shown next to Forge's figure as a cross-check (flagged when Forge is > 25 % higher), never used in the sum. After-burn 5 % of non-light sessions. SD = √(RMR SD² + (25 % × activity)²) / 0.9.
- **Trend weight**: local-linear-trend Kalman filter (level + daily slope, process noise 0.08 kg and 0.004 kg/day per day) with a Rauch–Tung–Striebel smoothing pass; scale noise learned from the person's consecutive weigh-ins (robust SD of day-to-day differences, 0.2–1.0 kg, default 0.5). It replaced a 10 % moving average that read about 0.8 kg high during a 0.6 kg/week cut.
- **Measured maintenance** (`adaptiveTdee`): last 28 days, ≥ 14-day span, ≥ 4 weigh-ins, calories on ≥ 70 % of days. Energy balance: mean logged intake − (trend at end − trend at start) / days × energy density (Forbes partition: lean share = 10.4 / (10.4 + fat kg), halved in a deficit when lifting, +0.15 in a surplus; Hall's 1,816 / 9,440 kcal/kg). Days under half the median intake count as not fully logged and are left out. If a plan began inside the window, the first 10 days after it are skipped when 14 days remain (water and glycogen), otherwise the SD is widened by 150 kcal. SD = √((ED × SE of the slope)² + SE of the intake mean² + 60²), where the intake SE includes 15 % × the share of days without a log. In simulation (noise 0.5 kg, 80 % of days weighed) its error is about 80 kcal against 115 for the earlier 28-day regression.
- **Formula vs logs** (`blend`): the measured figure is in the person's own logging units (food logs run 0–20 % under true intake in lean adults), and targets are logged the same way. The formula therefore only acts as a prior with ±12 % added for the unknown logging ratio (`LOG_UNIT_SD`), combined by inverse variance. Fuel shows the logging ratio (measured ÷ formula) with a plain reading of it.
- **Plans**: cut 0.25–1 %/week; recomp −5 %; lean bulk +15 / 10 / 5 % by training years (< 1, 1–3, > 3), slow bulk ≤ 7 % near the FFMI ceiling. Protein: cut 2.7 g/kg FFM (2.2 g/kg reference weight if FFM unknown), recomp 2.6 g/kg FFM, bulk 1.9 g/kg, maintain 2.0 g/kg; reference weight = weight at BMI 25 when BMI > 30. Fat 25 % (floor 0.5 g/kg). Energy availability = (intake − exercise) / FFM: amber < 30, blocked < 25, shown with a range (exercise ± 25 %, FFM ± body-fat SD) and sex-specific wording (IOC REDs 2023: the 30 cut-off is debated, lower in men; symptoms matter more than the number). A 30-second recovery check-in (fatigue, illness, libido, mood, performance, cycle) is offered in any deficit; two or more signs → advice to return to maintenance and see a doctor. The research suggested turning the block into a confirmation; the block was kept on purpose. Floors: never below RMR, 1,500 (men) / 1,200 (women). Safety answers switch deficits off.
- **Body fat**: inverse-variance ensemble of DXA (SD 1.5), BodPod 2.5, pro BIA 4.5, smart scale 6.0, tape US Navy 3.8 (3.0 once calibrated against a DXA within 14 days; 70 % of the offset applied), tape RFM 3.8, photo-derived Navy/RFM 4.8 (4.2 calibrated), own estimate 5.0; Deurenberg (BMI) only when nothing else exists and never used for the lean-mass equations. Inputs older than 30 days are shown but not used. A heterogeneity term widens the range when methods disagree.

## Arena

- Domains (radar, Peak, Balance): Strength, Explosive power, Speed, Power endurance, Aerobic, Upper-body endurance. Leanness is a secondary score shown apart. Aerobic keeps the best result (VO₂max and race times measure one quality); other domains average the best three movement families (see *Measuring athleticism* below).
- **Vertical jump**: CHMS cycle 5 (2016–17) countermovement jump with arm swing on a force plate, survey-weighted GAMLSS percentiles P5–P95 by 5-year band (18–19 separate). Population data. Wall-reach results are ranked with a warning.
- **Standing long jump** (added 11 Nov 2026): Adult-Fit, Marin-Jimenez et al. 2024 (Eur J Sport Sci, doi 10.1002/ejsc.12182), 410 Spanish adults 18–64 from one region. Table 1 gives mean (SD) in cm: all 143.03 (38.53), women 121.05 (28.86), men 164.37 (34.57), ages 18–34 159.64 (35.01), 35–49 146.26 (36.66), 50–64 121.41. No sex × age cells and no percentiles, so Forge models them: mean = sex mean × age-group mean / overall mean (age interpolated between group mid-points 26, 42, 57), SD = 16 % of that mean (this reproduces the paper's pooled SD for ages 18–34 once the sex gap is added back; pinned in the tests). Low confidence, so `EVENTS.sljump.w = 0.5`: the domain score is a weighted z-mean and the long jump counts half. The model is generous at the top (a 235 cm jump at 31 lands near the top 2–3 %); replace it as soon as a national adult survey with percentiles turns up (China's National Physical Fitness Surveillance tests it at 20–39 but the scoring tables were not found in a citable form).
- **Woodway Curve peak speed** (`kind: 'curve'`, Speed domain, weight 0.5): stored as `kmh`, shown in mph for imperial units. Ranked through an equivalent electronic 60 m: track top speed = belt speed ÷ `CURVE.ratio` (0.82, Forge estimate from Gonzalez 2013: active adults peak near 6.5 m/s on the Curve against about 8 m/s overground), then t60 = 0.15 s reaction + 1.2 s acceleration + 60 m ÷ top speed (gives 6.34 s at world-record top speed). That 60 m goes through the FFA grid and the age factor like a real 60 m, so tiers and FFA levels match; gaps are shown in km/h. `curve60` and `curveKmh` in `calc.js` convert both ways.
- **Wattbike 6-second peak power** (`kind: 'wbpeak'`, Explosive domain, weight 0.5): W and W/kg. Ranked through an equivalent BikeErg 1,000 m: the peak is moved along P ∝ t^−0.32 (`WB6_K`) from 6 s to the length of a 1,000 m at that power, then ranked on the Concept2 BikeErg 1,000 m table like the Wattbike max effort. Calibration: the median 1,000 m (100.5 s, 345 W) matches about 850 W for 6 s. `wb6Equiv` and `wb6FromTime` in `calc.js` convert both ways.
- **Tracked, not ranked** (`kind: 'track'`): the seated medicine-ball chest throw (metres, ball weight stored; norms only for athletes, recruits and older adults). They show a personal best and the gain on the previous best, never a tier, and never enter domain, Peak or Balance scores. Throws compare only within the ball weight of the latest throw.
- Vertical jump rows also show Sayers 1999 peak power (60.7 × cm + 45.3 × kg − 2055, SEE about 370 W) for today's bodyweight: information only.
- **Pull-ups / push-ups**: Strength Level max-rep standards by bodyweight (lb converted to kg). "< 1" stored as 0.5; tied anchors keep the highest percentile.
- **BikeErg 1,000 m, SkiErg 500 m**: Concept2 2024 (men n = 492 / 615, women n = 146 / 135), same method as the RowErg events. Confidence low for women.
  - **The bike event is Wattbike-only** (`bike1000`, label "Wattbike max effort", source `wb`). Wattbike publishes no population ranking (its leaderboards are not public by sex or weight; its training guide only has five coarse ramp-test levels), so entries (`machine: 'wattbike'`, `watts`, `dur`) are ranked through watts against the Concept2 BikeErg 1,000 m distribution: BikeErg pace P = 0.35 / (s per m)³, power moved to the equivalent duration with P ∝ t^−0.35 (`wattbikeEquiv`); efforts outside 0.75–1.33 × that duration are flagged as rough. Shown everywhere in watts. Old BikeErg-time records still rank. Wattbike Pro/Trainer read 1.5 % high on average against a calibration rig (Wainwright et al. 2017).
- **5 km / 10 km**: Daniels–Gilbert VDOT (VO₂ = −4.60 + 0.182258 v + 0.000104 v²; %max = 0.8 + 0.1894393 e^(−0.012778 t) + 0.2989558 e^(−0.1932605 t)), ranked on FRIEND by decade; the time for the next tier is solved by bisection.
- Not added (no defensible adult reference data): assault bike, power clean, front squat. 10 m, 30 m, 505, mobility and the other screens are tracked or screened since 16 Dec 2026 (see below).
- Tier lower bounds (percentile among people who do the event): 5, 20, 50, 80, 95, 99, 99.9 % → Hobbit, Gaulish Villager, Roman Legionary, Viking (Shieldmaiden), Spartan (Amazon), Saiyan, Viltrumite, Olympian God.
- Percentiles: linear in z between anchor points, end segments extended linearly beyond them.
- **Lifts**: Strength Level bodyweight tables (5/20/50/80/95 %), interpolated by bodyweight; 99 / 99.9 % extrapolated. e1RM = mean of Epley, Brzycki, Lombardi (≤ 10 reps incl. reps in reserve). With squat, bench and deadlift logged, the Strength card shows the total and its IPF GL points (classic coefficients; bench-only coefficients for the bench), with the IPF age class as a label. No age adjustment of the percentile.
- **Sprints** (60/100/200/400 m): time × WMA 2023 one-year age factor (ages 30–90, 1 below 30) = open-equivalent time, placed on the FFA performance grid (23 levels D7 → IA, `FFA` in data.js, checked against the Ligue Île-de-France 2025 rulebook). Forge tiers start at D7 (Gaulish Villager), D4, R6, IR4, N4, IB and IA (Olympian God); slower than D7 = Hobbit. The levels in between are spread evenly on the z-scale inside their tier, so the score keeps moving level by level. Shown: FFA level, open-equivalent time, next level, and decathlon/heptathlon points (a·(b − t)^1.81). No "% of all adults" for sprints: no population data exist. Hand timing +0.24 s (400 m +0.14 s); GPS times stored, never ranked. Entries beyond the world record are refused (`plausible`, all events).
- **Rowing**: Concept2 2024 rankings (25/50/75/90 %) for 100 m and 500 m on −ln(time). 200 m, 250 m and 1 minute modelled per percentile on a log-log line between 100 m and 500 m (labelled "modelled").
- **VO₂max**: FRIEND 2022 treadmill, RER ≥ 1.10, by decade (population data, so one percentile only). Cooper: (m − 504.9) / 44.73. Watch values flagged low confidence.
- **All adults**: (1 − q) · Φ(z + 1.5) + q · p, range with (1.5q, Δ 1.0) and (0.5q, Δ 2.25). q per event in `EVENTS` (Forge estimates).
- **Overall levels**: Peak, Balance and each domain score get a tier from the same ladder applied to score / 100 (`scoreTier`), with a progress bar and the points to the next tier. Scores are shown rounded down so the number, its tier and the gap agree.
- **Scores**: event score = 100 × percentile against the chosen population (no decay since 16 Dec 2026: form replaces it); domain = mean of the best 3 movement families, taken on the z-scale (`zmean`: probit of each score, mean, back to a percentile), because percentiles are not evenly spaced; Leanness = 100 × (1 − NHANES body-fat percentile), secondary. Peak = z-scale mean of the best 2 performance domains (unweighted); Balance = weighted geometric mean of all performance domains logged (≥ 3, each floored at 1; weights in *Balance weighting* below), labelled provisional while fewer than 6 domains have results. Re-test flags: see *Measuring athleticism*.

## Refreshing the benchmark data (yearly is enough)

1. Strength Level: re-read the four lift tables and the pull-up and push-up rep tables (bench, squat, deadlift, shoulder press; men and women) and replace the rows in `STRENGTH`. Update the date in `SOURCES.sl`.
2. Concept2: take the latest complete season (May–April) for RowErg 100 m and 500 m, BikeErg 1,000 m and SkiErg 500 m, men and women: the summary box gives the 90/75/50/25 % times. Update `C2` and `SOURCES.c2`.
3. Sprints: the FFA grid (`FFA`, published in the federation's and the leagues' rulebooks) and the WMA age factors (`WMA`, revised every few years). `SPRINT.wr` only feeds the sanity check on entries.
4. Bump `DATA_VERSION`, run both tests, check the Arena standards sheet for a lift and a sprint.

## Apple Health

- **Shortcut** payload: `FORGE1`, then `@steps @kcal @protein @carbs @fat @weight @bf @rhr` sections, each a block of ISO dates followed by an equal block of values (or `date;value` lines). German/French number formats are handled ("92,6", "3.050" kcal). Earliest weigh-in of a day wins. The app reads it from the clipboard (Today → Paste from Shortcut), from a text box (Settings → Paste the text by hand, also the fallback when the clipboard is blocked), from a `.txt` file, or from `#hk=<url-encoded text>` (desktop only: on an iPhone a URL opens in Safari, whose storage is separate from the Home Screen app). The `FORGE1` line is optional when a known `@section` is present.
- **Export**: walking speed and walking step length (iPhone mobility metrics) are averaged over the last 4 weeks and offered for the step-energy model; they are not written into the daily log. After an import one sheet offers every profile update (steps, sessions, speed, step length, Watch VO₂max) with checkboxes. Steps and calories take the largest source per day (watch and phone overlap), weight/body fat the earliest sample of the day, resting HR/HRV the daily mean, VO₂max the last value. Workouts read `WorkoutStatistics` (heart rate, energy, distance). Manual edits always win over imports (`m` list on a log day).

## Privacy

Photos live only in IndexedDB on the device that took them. Numbers sync through `../cloud.js` to the hub's Supabase (`app_state`, one row per user and app, row-level security). Each person signs in with their own account, after ticking an explicit consent box that lists what is synced. No personal data in this repository.

"Delete everything" while signed in would also blank the account, because the newest edit wins the sync. The app therefore asks: *this device only* (signs out, clears, and removes `cloud.meta.forge` so a later sign-in pulls the account's copy back) or *everywhere*.

Duel codes (`FORGE-DUEL1:` + base64url JSON) carry a first name and 0–100 scores only; the person shares them by hand and the receiving side clamps and sanitises every field.

## Next (v1.5 and later)

- Built-in food logger: Open Food Facts barcodes, BLS 4.0 (free since Dec 2025) and CIQUAL, saved meals, training-day vs rest-day targets.
- More events (vertical/broad jump, pull-ups, HYROX, cycling W/kg, swimming), age adjustment for lifts, Concept2 by age group.
- Sprint percentiles among all adults, if population data ever appear.
- Verified reference data still missing for: HYROX, cycling W/kg, swimming, grip centiles by age (the panel uses the young-adult T-score), masters coefficients for lifts.

## MyFitnessPal

No direct connection: MyFitnessPal writes Dietary Energy and macros to Apple Health, and Forge reads them through the Shortcut (`@kcal @protein @carbs @fat`) or the Health export. Settings → MyFitnessPal explains the setup and shows how many of the last 28 days have imported calories; Today shows yesterday's imported calories; Fuel → Daily log shows imported vs typed-in days.

## State migrations

- v2 (31 Oct 2026): weight-training sessions saved as "moderate" (5.0 MET) become "typical session" (3.5 MET).

## Renpho smart scale (since 1 Nov 2026)

- Import: Settings → Renpho smart scale → Choose Renpho CSV (the export of the Renpho Health app). Parser: comma, semicolon or tab separated, decimal commas, kg or lb (stone refused), dates `YYYY.MM.DD`, `YYYY-MM-DD` or day-first, `--` = empty. Earliest reading of a day wins; duplicates are counted. Height is derived from Renpho's BMI (median of √(weight/BMI)) and compared with Forge's profile height (warning from 1.5 cm).
- Re-import: readings inside the file's date range replace the stored ones (deletions carry over), readings outside it are kept. Stored in `S.renpho.rows`, synced like the rest of the state.
- Source rule, applied when reading (`mergeLogs`, nothing is overwritten in `S.logs`): body source `auto` = Renpho once a file is imported. Weight and body fat = Renpho reading of the day; else a value typed in Forge; Apple Health weight/body fat are ignored from the first Renpho day (kept before it). All other fields: typed in Forge, else Apple Health. Each day carries `_s` with the source of every field (shown as R / H / ✎ in Fuel → Daily log).
- Engine use: weight (trend, adaptive maintenance) and the smart-scale body fat (median of the readings in the 7 days up to the latest one, used up to 30 days, SD 6; replaced by the DEXA-anchored estimate below once a DEXA with scale readings around it exists). Renpho's BMR is shown next to Forge's resting metabolism but not used (it is Katch-McArdle on Renpho's own fat-free mass). Physique → Smart scale leads with Renpho's subcutaneous fat (with its share of total body fat when that share is constant); visceral fat is parsed but not shown. Total body fat stays the calculation input because DEXA, NHANES percentiles, FFM-based equations and energy availability all work on total fat. Other Renpho values are shown in Physique → Smart scale with the change against the reading closest to 4 weeks earlier, and a note when body fat moves in lockstep with weight (r > 0.9 over 90 days).

### DEXA-anchored body composition (since 18 Dec 2026)

Why: bioimpedance scales overestimate body fat in muscular people. In one case behind this model, a foot-to-foot scale read about 5 points (about 5 kg of fat) above a DEXA taken the same morning, and its fat-free mass was about 3.6 kg below DEXA lean + bone mineral content. That gap understates resting metabolism by roughly 65–80 kcal/day through every FFM-based equation. A scale is precise from day to day but biased, so Forge keeps the scale for its trend and takes the level from the DEXA.

All in `js/renpho.js` (`ANCHOR` constants). Raw stored readings are never modified: everything below is computed when read.

- **Anchor** (`dxaAnchors`): one per DEXA scan that has scale readings within `ANCHOR.days` (7) of it.
  - DEXA parts (`scanParts`): fat mass = scan mass × bf, where scan mass = (lean + BMC) / (1 − bf) when lean soft tissue is entered, else the weight typed with the scan. FFM = mass − fat mass.
  - **Fat-mass bias** = mean scale fat mass of those readings − DEXA fat mass. Scale fat mass is Renpho's own fat-mass column, else weight × bf.
  - **Mass offset** = DEXA mass − mean scale weight, clamped to ± 3 kg (clothes, food and the two machines). Without it, the anchor would put the DEXA fat mass on a heavier or lighter body and miss the DEXA FFM by that difference.
  - **Fallback** when the readings carry no fat mass (body fat only): the old point offset (DEXA bf − mean scale bf), mode `pct`.
- **Daily estimate** (`compAt`), from the medians of the 7 days of readings ending on the date:
  - corrected fat mass = median fat mass − bias;
  - mass = median weight + mass offset;
  - bf = corrected fat mass / mass, **FFM = mass − corrected fat mass**, lean = FFM − BMC of the anchor scan.
  - Near the anchor this reproduces the DEXA bf and FFM by construction (checked in the tests).
- **Which anchor**:
  - after the latest DEXA: that scan's bias (`post`);
  - between two DEXAs: the bias interpolated linearly in time (`between`), so a re-anchor does not create a step in the history;
  - before the first DEXA: backcast with the first scan's bias, labelled "estimated, pre-anchor" (`pre`).
- **Uncertainty band** (`bandSd`): ± 1.0 point at the anchor (± 1.5 pre-anchor), widening by 0.1 point per month from the nearest anchor. It is treated as 1 SD and fed into the ensemble's `bfSd` and into FFM (± mass × sd / 100), so the maintenance and plan ranges widen with it.
- **Re-anchoring** (`anchorDrift`): when a new DEXA is added, the estimate the previous anchors gave for that date (using only readings up to it) is compared with the scan. The drift (points and kg of fat) is shown in Physique → Smart scale and in the save toast, then the new scan becomes the anchor.
- **Ensemble**: while an anchor applies, the Renpho item carries the calibrated estimate (SD = band), and the anchor scans themselves are kept out of the ensemble so the same DEXA is not counted twice. Other DEXAs, tape and the NHANES prior still count.
- **Charts** (Physique → Body fat history): raw scale readings as small dots; the calibrated trend as a solid line, dashed before the first anchor; the band as a shaded area; DEXA scans as larger dots. The legend names all four.
- Scale readings further than 7 days from a scan never form an anchor, because scale weight and body water shift too much over a few weeks. Renpho's height setting should stay unchanged after an anchor.

### Fat-free mass as the calculation base

The FFM from the anchored estimate replaces raw scale body fat and Renpho's fat-free mass wherever FFM feeds a calculation, through `model()` in `js/ui.js` (`bf`, `bfSd`, `ffm`, `fmKg`, `ffmInfo`):

- the RMR ensemble (Tinsley, ten Haaf, Cunningham, Katch-McArdle; Mifflin has no FFM term) and so maintenance;
- FFMI and normalised FFMI (mode recommendation);
- protein targets and energy availability (per kg FFM);
- the Forbes partition in adaptive maintenance (via fat mass);
- Arena per-kg-lean ratios, where each result is divided by the lean mass on its own date (`lean.at(date)`), not today's.

Where FFM is shown (Physique hero, FFMI, Today tile, lean card), it carries its source: DEXA (within 7 days of the scan), DEXA-calibrated estimate, or scale (no anchor). It also shows ± the band. Order of magnitude: moving FFM by 3.6 kg raises the trained RMR ensemble by about 60–65 kcal/day, of which 25 % is Mifflin with no FFM term, and the FFM-only equations by about 80–95. Tests: `node forge/test/renpho.test.mjs` (invented numbers only).

## Coach layer (since 10 Nov 2026)

- **Weekly quests** (`coreQuests`): weigh in on 4 mornings, log calories on 6 days, reach 90 % of the step average on 5 days. Behaviours only, never a body number. Calm mode (Settings) or the eating-disorder flag drops the calorie quest and hides calorie numbers on Today. One side quest is picked from: closest level-up within 6 %, a record older than a year, tape, healthspan check, photos.
- **Seasons** (`season`): 12 weeks from the Monday of the week Forge was first opened (`meta.created`); the strip on Today shows one bar per week filled by quests completed; the sheet recaps this season and the previous one.
- **Weekly review** (`weeklyReview`): last 7 days against the plan; one win and one adjustment chosen by fixed priority (see the function).
- **Closest level-ups** (`bosses`): next FFA level for sprints, next tier otherwise, sorted by the relative improvement needed.
- **Healthspan panel** (Physique): VO₂max band (Mandsager 2018 groups on the FRIEND percentile), grip T-score against the young-adult peak (Dodds 2014: men 51.9 ± 9.9 kg, women 31.4 ± 6.1 kg; weak below 27 / 16 kg), 10-second one-leg stance (Araujo 2022, studied at 51–75), waist ÷ height, resting heart rate (trend only). Never merged into one figure.
- **Level-up sheet**: shown when a saved record reaches a higher tier than the previous best in that event; the only animation in the app, off under `prefers-reduced-motion`.
- **Design**: tokens in `app.css` (ash/iron light, soot/ember dark; the hero plate is always dark). Text and controls meet WCAG AA contrast; every non-button control gets `role=button` and keyboard activation in `a11y()`; charts carry a text label.

## Arena additions (November 2026)

- **Grip strength** (strength domain, `kind: 'grip'`): ranked on Dodds et al. 2014 (49,964 British adults, general population). Median by age from the points that could be checked (men 51 kg to 45, 45 kg at 60, 39 kg at 70; women 31 kg to 45, 27 kg at 60), linear between them, held flat outside so no age gets an easier standard; spread 20 % of the median. Best of six tries (three per hand), as in the reference studies. When the full centile table (PMC4256164, Table 2) can be read, replace `GRIP_AGE` with its rows.
- **Beep test** (VO₂max method `beep`): level and shuttle → final speed (8 + 0.5 × level) → Léger 1988 with age held at 18 for adults. Cooper 12-minute run stays as before.
- **Half marathon and marathon** (`run21k`, `run42k`): race time → VDOT → FRIEND by age, like 5 km and 10 km. Every race now has its road world record as the floor of the sanity check (`wr`).
- The **Test day** card was replaced on 16 Dec 2026 by the quarterly battery.
- Not added for lack of a readable reference distribution: power clean and front squat (no Strength Level tables at hand). The 2 km row is ranked since 16 Dec 2026 through Paul's law (see below).
- Checks: `node forge/test/arena.test.mjs`.

## Today and the design (December 2026)

Today answers three questions in this order: what to eat now, what this week says, where the weight is heading.

- **Hero (the anvil).** A ring of today’s food against the target with the kcal left in the middle, the three macros as bars against their targets, and the two numbers typed most often (weight, kcal) inside the same plate. Calm mode swaps the ring to protein only. No plan yet: one sentence and the button to Fuel.
- **Strip.** Trend weight with its 7-day change, maintenance with its ± band, body fat with lean mass, Peak with its tier. Each tile only appears when its number exists.
- **Signals** (`coach.signals`, tested in `coach.test.mjs`). At most six sentences, ranked: energy availability, pace against the plan (with the kcal a day that would close the gap: kg/week × energy density / 7), short sleep from Nocturne, a resting heart rate week ≥ 4 bpm above the 28 days before, protein, steps against what maintenance assumes (one tap to use the measured average), goal date, measured against formula maintenance, a level-up within 5 %, quarterly battery due (`batteryDue`, once records exist), events past their re-test date (`retestDue`), logging streak. Calm mode hides the energy and maintenance ones.
- **Trend chart.** Weigh-ins as dots, the trend as a line over a fading area, the goal as a dashed line, and the plan ahead as a dotted line from today to the goal or a quarter of the range ahead. 28, 56 or 112 days.
- Then the weekly quests, the weekly review and any set-up steps (hidden for the example athlete).

Arena keeps every tested event in full and folds the untested ones into a row of dashed chips per area; the test-day order and the tier meanings sit behind “how” toggles. Fuel shows training sessions as a short list with the full editor folded below.

Design: warm soot background lit from the top, glass plates (22 px radius, blur), the hero plate dark in every theme with a fire glow from below, ember for the plan and gold for figures worth reading (`*word*` and `~figure~` in signal strings). Numbers count up and plates rise once on arrival (`render(true)` on a tab change, never while typing); View Transitions on tab change; all of it off under `prefers-reduced-motion`. At ≥ 980 px the screen is a 12-column bento: hero 7 + signals 5, other plates in halves, the trend and the Arena hero full width.

The example athlete (`demo.js`) is written over the state in one go (`store.replace`) and marked `demo: true`. “Start with my own data” (banner on Today, button in Settings) resets everything except the language and units and goes back to onboarding.

## Measuring athleticism (16 December 2026)

Why: the Arena used to reward redundancy (three rowing distances counted as three qualities), mixed reference populations as one currency, and had no idea of current form. Code: `calc.js` (`domainsOf`, `arena`, `prConf`, `noiseOf`, `swcOf`, `changeOf`, `lensScores`, `genToTrained`), `battery.js`, `EVENTS` in `data.js`. Checks: `node forge/test/form.test.mjs`.

- **Movement families** (`EVENTS[id].fam`): bench + overhead press = presses; squat, deadlift, trap bar, mid-thigh pull = lower-body strength; grip; 60/100/200 m = sprints; 400 m = speed endurance; Woodway Curve + flying 10 m = top speed; 10/30 m = acceleration; 505 = change of direction; rowing distances = rowing; bike; ski; 2 km row + Yo-Yo = repeatability; vertical jump; horizontal jump; bike peak power; throw; reactive strength; pull; push; aerobic. A domain takes the best event of each family, then the best three families (aerobic: the single best). An event outside the counted families is shown greyed with the event that took its place.
- **Reference populations** (`EVENTS[id].pop`: `gen` = all adults, `trained` = people who do the event, `athletes` = licensed club athletes). Every score exists in both lenses: trained-population events reach all adults through `popPct` (as before); general-population events (vertical jump, long jump, grip, VO₂max, races) reach trained people by inverting `popPct` with `qt` (the share of adults who train that quality, Forge estimates: jump 10 / 7 %, grip 12 / 6 %, VO₂max and races 15 / 12 %, men / women). The Arena has a lens toggle (default: people who train it; tiers shown in that lens only); each domain card names the populations behind it, and speed carries a note that the club-athlete grid is the sharpest comparison group. Consequence: in the trained lens, jump and VO₂max scores are lower than before (they used to be general-population percentiles mixed with trained ones).
- **Form vs best ever**: form = best result per event in the last `FORM_DAYS` (180) days; headline Peak, Balance, radar and domain scores use form, with the lifetime best shown beside each and as a dashed radar outline. Re-test due after `RETEST_DAYS` (speed, explosive, power: 183 days; strength, upper body, aerobic: 365). Each ranked event carries a status chip: in form / history / re-test due. Duel codes, level-ups and quests still read lifetime scores against trained people (`arena().peak`, `.dom`), and the duel radar compares like with like. Today's Peak tile shows form.
- **Confidence per record** (`prConf`, 0.4–1): attempts (1: ×0.85, 2: ×0.93), not rested ×0.90, fasted ×0.97 (aerobic, power), hand timing ×0.75 (×0.6 on 10/30 m and 505), app timing ×0.9, wind > +2.0 m/s ×0.7, 100/200 m on a track without wind ×0.92, turf ×0.95, grass ×0.85, road ×0.9, jump by wall reach ×0.7 / phone app ×0.95, 1RM from 2–5 reps ×0.92 / 6–10 reps ×0.82, reps in reserve ×0.95, VO₂max on a bike / field test ×0.85, watch ×0.6, Wattbike conversion ×0.88 (×0.7 far from the 1,000 m length). Unrecorded conditions are neutral so old records keep their weight. The confidence multiplies the event weight inside the domain z-mean and widens the noise band.
- **Noise and the smallest worthwhile change**: typical error `noiseOf` = test–retest CV (`EVENTS[id].te`, from the reliability literature, Forge estimates where thin) × value, combined with an absolute 0.08 s for hand timing (0.03 s app), divided by √confidence. SWC (`swcOf`) = 0.2 × the reference SD (Hopkins 2004), read from the anchors between the 50th and 84th percentile. `changeOf`: gain d in the better direction; *real* when d ≥ max(SWC, 1.28 × √(TE₁² + TE₂²)), *drop* symmetrically, else *inside the noise*. Shown after saving a record (toast), in each history row, in the battery comparison and in the event sheet.
- **New ranked events**: flying 10 m (`fly10`, top speed, weight 0.5): t60 = 0.15 + 1.2 + 6 × t, then the FFA 60 m grid like the Curve; hand timing not rankable. 2 km row (`row2k`, repeatability, weight 0.5): Paul's law 2k = 4 × (t₅₀₀ + 10) moves the Concept2 500 m distribution to 2,000 m.
- **New tracked events** (`kind: 'track'`, no tier, never scored; personal best and gain against noise): 10 m and 30 m from a standing start (one run timed at both marks), 505 (each turn, best turn kept), trap-bar deadlift (e1RM), isometric mid-thigh pull (N), Yo-Yo IR1 (m; VO₂max estimate shown), drop jump RSI (height ÷ contact time, compared at the same drop height).
- **Robustness screens** (`kind: 'robust'`, own card, never part of any score; `ROBUST` thresholds): Nordic hamstring force per leg (flag under 256 N, Opar 2015, or a gap ≥ 15 %, Bourne 2015), single-leg hop for distance (limb symmetry index < 90 %, Grindem 2016), weight-bearing lunge knee-to-wall (gap ≥ 2 cm, Forge's own cut-off), hip internal/external rotation (gap ≥ 10°, Forge's own cut-off).
- **Quarterly battery** (`BATTERY`, `BATTERY_DAYS` = 91): vertical jump, broad jump, 10 / 30 m, 505, trap bar or mid-thigh pull, pull-ups, 2 km row in one sheet with shared conditions. Records carry the same `bat` id and `cond` (copied to the top-level fields so confidence reads them). The card shows the next due date, the latest battery against the previous one (gain chips coloured by verdict), the trend of the last four and a how-to. The coach raises `batteryDue` when one is due and records exist.
- **Lean mass** (`dexaLean`, `perLean`): the DEXA-anchored lean mass on the date of each result when an anchor exists (see *Fat-free mass as the calculation base*), else the latest DEXA scan (lean soft tissue, or weight × (1 − bf) − BMC): Sayers jump power, Wattbike 6 s, squat / deadlift / bench / trap bar e1RM and mid-thigh pull per kg lean, beside per kg body. A separate card; never enters Peak or Balance, so physique and performance stay apart.

## Balance weighting (since 18 Dec 2026)

- The six domains and the tier ladder are unchanged. Balance is the weighted geometric mean `exp(Σ wᵢ ln sᵢ / Σ wᵢ)` over the domains logged (≥ 3, each floored at 1), with `BALANCE_W` in `js/data.js`:
  - strength, speed, explosive, aerobic: weight 1;
  - power endurance: weight 0.5. It is equipment-bound (bike, rower, ski erg) and overlaps explosive and speed: a good sprinter scores well on the Wattbike 6 s and the 500 m row without training them;
  - upper-body endurance: weight 0.5. It is a narrow slice of strength endurance (pull-ups, push-ups, dips).
- A half-weight domain moves Balance about half as much as a full-weight one, so a weak power or upper-body score still costs points but no longer counts as much as a weak strength or aerobic score.
- Peak stays the z-scale mean of the top 2 domains, unweighted: it describes the best qualities, whatever they are.
- While fewer than 6 domains have results, Balance is labelled "provisional — X of 6 domains tested" (`arena().provisional`, `nDom`), because a geometric mean over three domains says less about balance than one over six.
- The limiter tip names the domain whose next tier lifts the weighted Balance most (`balanceOf`), so a half-weight domain is named only when its lift still wins.
- Checks: `node forge/test/arena.test.mjs`.
