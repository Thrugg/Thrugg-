/* Forge — interface text, English and French. t('key', {var}) */
const EN = {
  app: 'Forge', tag: 'Calories that fit how you live. Records ranked from Hobbit to Olympian God.',
  tab: { today: 'Today', fuel: 'Fuel', physique: 'Physique', arena: 'Arena', settings: 'Settings' },
  common: { save: 'Save', cancel: 'Cancel', close: 'Close', add: 'Add', edit: 'Edit', del: 'Delete', next: 'Next', back: 'Back', skip: 'Skip for now', done: 'Done', optional: 'optional', date: 'Date', kg: 'kg', cm: 'cm', kcal: 'kcal', g: 'g', yes: 'Yes', no: 'No', none: 'None yet', how: 'How it’s calculated', source: 'Source', confidence: 'Confidence', conf: { high: 'High', medium: 'Medium', low: 'Low' }, perDay: '/day', perWeek: '/week', min: 'min', more: 'More', saved: 'Saved', confirmDel: 'Delete this entry?', notMedical: 'Forge is not medical advice.' },
  units: { metric: 'Metric (kg, cm)', imperial: 'Imperial (lb, in)' },
  sexPl: { m: 'men', f: 'women' },
  sex: { m: 'Male', f: 'Female', why: 'Used by the equations and the benchmarks, which are published by biological sex.' },
  ob: {
    start: 'Get started', restore: 'Restore a Forge backup', step: 'Step {n} of {m}',
    you: 'About you', name: 'First name', dob: 'Date of birth', height: 'Height', weight: 'Weight today',
    safety: 'A few safety questions', safetyLead: 'If any applies, Forge shows maintenance only and never suggests a calorie deficit.',
    s_under18: 'I am under 18', s_preg: 'I am pregnant or breastfeeding', s_ed: 'I have or had an eating disorder', s_med: 'I have a condition or take medication that affects weight (thyroid, diabetes, GLP-1, steroids, beta-blockers)',
    week: 'Your usual week', weekLead: 'This is what makes Forge more accurate than a standard calculator. You can refine it any time under Fuel.',
    steps: 'Average daily steps', stepsHint: 'Health app → Steps → Show more data: use the 4-week average.',
    occupation: 'Job', occ: { desk: 'Desk / office', mixed: 'Mixed (some standing)', standing: 'On my feet (retail, care)', manual: 'Manual / physical' },
    sleep: 'Sleep (hours a night)', years: 'Years of regular strength training',
    workouts: 'Your training', addWorkout: 'Add a session type',
    bfTitle: 'Body fat (optional)', bfLead: 'Any recent estimate helps: a DXA scan, a smart scale, or tape measurements (Physique tab). You can skip this.',
    bfNow: 'Body fat % if you know it', finish: 'Open Forge'
  },
  today: {
    hello: 'Hello {name}', target: 'Today’s target', noPlan: 'No plan yet', setPlan: 'Set your plan', protein: 'Protein', carbs: 'Carbs', fat: 'Fat',
    quick: 'Log today', weight: 'Weight', intake: 'Calories eaten', logged: 'Logged', trend: 'Trend weight', week: 'per week', noWeight: 'Log your weight in the morning, after the bathroom, before eating.', fromMfp: 'Yesterday from MyFitnessPal (via Apple Health): {k} kcal', fromRenpho: 'From Renpho at {t}', t_renpho: 'Import this week’s Renpho file (Settings → Renpho)',
    maintenance: 'Your maintenance', arena: 'Arena', peak: 'Peak', balance: 'Balance', todo: 'Next steps',
    t_weigh: 'Weigh in today', t_health: 'Bring in your Apple Health data', t_photo: 'Photo check-in due ({d} days since the last)', t_photoFirst: 'Take your first photo check-in', t_tape: 'Tape measurements this week', t_bf: 'Add a body-fat estimate to unlock the lean-mass equations', t_pr: 'Log a personal record in the Arena', t_mfp: 'Bring in your MyFitnessPal calories (Settings → MyFitnessPal)',
    paste: 'Paste from Shortcut'
  },
  fuel: {
    maint: 'Maintenance', band68: 'Likely range', band95: '95 % range', src: { predicted: 'Predicted from your profile', blended: 'Predicted + learned from your logs' },
    breakdown: 'What makes up your day', c_rmr: 'Resting metabolism', c_neat: 'Daily life (job, sleep)', c_steps: 'Steps', c_flights: 'Stairs', c_ex: 'Workouts', c_epoc: 'After-burn', c_tef: 'Digesting food',
    stepsDetail: '{steps} steps → {km} km', rmrMethod: 'Method: {m}',
    activity: 'Your activity', stepsAvg: 'Average daily steps', stepsInc: 'My step count includes the steps of my workouts', flights: 'Floors climbed a day', stride: 'Stride length', strideHint: 'Leave empty to use your height. To measure: walk 20 steps, measure the distance, divide by 20.',
    sessions: 'Training sessions', type: 'Activity', minutes: 'Minutes', per: 'Per week', intensity: 'Intensity', pace: 'Pace (km/h)', watts: 'Average watts', fromHealth: 'Fill from Apple Health workouts',
    int: { light: 'Light — can sing', moderate: 'Moderate — can talk', vigorous: 'Hard — a few words', very: 'Very hard — no talking' },
    intS: { light: 'Typical session, full rests', moderate: 'Heavy compound lifts (squat, deadlift)', vigorous: 'Hard session, short rests', very: 'Very hard, minimal rest' },
    fromHealthNote: 'From Apple Health, last 4 weeks', watchSession: 'Apple Watch: {k} kcal per session', spm: '{s} steps/min counted during it', perSession: 'kcal per session', watchCmp: 'Watch {k}',
    watchHigh: 'For some sessions Forge is more than 25 % above your Apple Watch: check the intensity you picked.', kcalSrc: 'Last 28 days: calories from Apple Health (MyFitnessPal) on {n} days, typed in on {m}.', srcLegend: 'R Renpho · H Apple Health · ✎ typed in Forge', rpLocked: 'Renpho reading for this day: change it in the Renpho app.',
    rpBmr: 'Renpho’s own BMR: {v} kcal ({d}). Shown for comparison only: it is the Katch-McArdle formula on the scale’s fat-free mass, which Forge’s ensemble already covers.',
    plan: 'Your plan', rec: 'Recommended', why: 'Why', mode: { cut: 'Cut', recomp: 'Recomp', maintain: 'Maintain', bulk: 'Lean bulk', custom: 'Custom' },
    rate: 'Weekly loss', fatPct: 'Fat (% of calories)', meals: 'Meals a day', custom: 'Daily calories', target: 'Daily target', change: 'Expected change', perMeal: '{g} g protein per meal ({gkg} g/kg)',
    ea: 'Energy availability', eaText: '{v} kcal per kg of lean mass after training', eaOk: 'Healthy', eaAmber: 'Low — recovery and hormones suffer below 30', eaRed: 'Too low — Forge blocks plans under 25',
    reason: {
      safety: 'Your safety answers switch Forge to maintenance only.', underweight: 'Your BMI is under 18.5, so Forge does not suggest a deficit.', needBf: 'Add a body-fat estimate and Forge will recommend cut, recomp or bulk.',
      highBf: 'At this body fat a cut gives the best health and visual return.', novice: 'With less than a year of training you can build muscle while losing fat.', cutFirst: 'A cut first makes the next bulk leaner. A slow bulk is a valid choice too.',
      leanBulk: 'You are lean enough to bulk: muscle gain is the priority.', nearCeiling: 'You are near the typical drug-free muscle ceiling, so a slow bulk fits.', veryLean: 'You are very lean. Maintain or bulk, and watch sleep, mood and libido.'
    },
    flags: { safetyBlock: 'Deficits are off because of your safety answers.', belowFloor: 'This is below your resting metabolism or the absolute floor ({min} kcal). Forge will not apply it.', lowCarb: 'Under 100 g carbs: training performance may drop.', eaRed: 'Energy availability under 25. The lowest safe target for you is {min} kcal.', eaAmber: 'Energy availability under 30. Consider a slower rate or a diet break every 6–12 weeks.', fastCut: 'Faster than 1 %/week risks muscle loss.' },
    apply: 'Use this plan', applied: 'Current plan', projection: 'Projection (16 weeks)', projNote: 'Shaded: likely range from the maintenance uncertainty.',
    dietBreak: 'Plan a 1–2 week maintenance break every 6–12 weeks of cutting.', bulkNote: 'Aim for {lo}–{hi} %/week. If you gain faster, Forge will suggest trimming the surplus.',
    learn: 'Learning your real maintenance', learnLead: 'Equations miss by ±10 % for a third of people. Log weight and calories and Forge learns your true maintenance from your weight trend.',
    learnNeed: 'Need: 14+ days, 4+ weigh-ins and calories on 70 % of days. Now: {w} weigh-ins, {k} days of calories over {s} days.',
    learnOk: 'Observed from your last {s} days: {v} kcal ± {sd}. Weight trend {slope} kg/week.', learnWeight: 'Your logs now carry {pct} % of the estimate.',
    log: 'Daily log', addEntry: 'Add or edit a day', steps: 'Steps', protein: 'Protein (g)', carbs: 'Carbs (g)', fat: 'Fat (g)', noLog: 'No entries yet. Log here, or bring in Apple Health under Settings.',
    howText: 'Resting metabolism: an ensemble of published equations. Mifflin-St Jeor always; when your body fat is known and you lift 3+ times a week, 75 % comes from lean-mass equations built on athletes (Tinsley 2019, ten Haaf 2014, Cunningham 1980). Daily life: awake hours at your job’s MET level. Steps: 0.5 kcal per kg per km above rest (ACSM walking equation), minus the steps of your workouts. Workouts: (MET − 1) × your own resting rate × hours, METs from the 2024 Adult Compendium; runs with a pace use 1 kcal per kg per km. After-burn: 5 % of moderate and hard sessions. Digestion: 10 % of intake. The band combines ±10 % on resting metabolism and ±25 % on activity. Once you log, a regression of your weight trend against your intake replaces the guesswork; weight change is converted with the Forbes partition and Hall’s tissue energies.'
  },
  phys: {
    bfh: { title: 'Body fat history', now: 'Trend now', last: 'Last reading {v} % on {d}', c30: '30 days', c90: '90 days', c365: '1 year', pts: 'pts', fm: 'fat mass', lean: 'lean', rate: 'Last four weeks: {v} points a week.', rateFlat: 'Last four weeks: steady.', lowest: 'Lowest trend so far: {v} % on {d}.', weeks: 'Week by week', weekOf: 'Week of', mean: 'Average', vsPrev: 'vs week before', n: 'Readings', src: 'From {n} readings: {s}.', srcR: '{n} Renpho', srcM: '{n} typed', srcH: '{n} Apple Health', cal: 'Renpho readings are shifted by {o} points, from your DEXA.', note: 'Dots: daily readings. Line: smoothed trend. Large dots: scans (DEXA, Bod Pod…). A scale reading moves one to two points with water, salt and training from one day to the next: read the line, not single days.', split: 'Over {n} days the weight trend moved {w}: {f} of fat mass and {l} of lean mass.', alt: 'Body fat trend from {a} % to {b} % over {n} readings', r90: '3 M', r180: '6 M', r365: '1 Y', rAll: 'All', one: 'One reading so far ({v} % on {d}). The history starts with the second.' },
    bf: 'Body fat', bfRange: 'Most likely {lo}–{hi} %', bfNone: 'No estimate yet. Add tape measurements, a scan or a photo check-in.', methods: 'What it is based on', weight: 'weight', stale: 'older than 30 days — not used',
    m: { dxa: 'DXA scan', bodpod: 'BodPod', bia_pro: 'Pro bioimpedance (InBody)', bia: 'Smart scale', biaRenpho: 'Renpho scale (mean of {n} readings)', biaRenphoCal: 'Renpho scale, corrected by your DEXA ({o} points; mean of {n} readings)', navy: 'Tape: US Navy', rfm: 'Tape: Relative Fat Mass', navy_photo: 'Photo: US Navy', rfm_photo: 'Photo: Relative Fat Mass', deurenberg: 'BMI formula (Deurenberg)', visual: 'Your own estimate' },
    compare: 'How you compare', vsAdults: 'Leaner than {p} % of {sex} aged {a}–{b}', vsSrc: 'NHANES 1999–2004 DXA (Hologic), US adults. Compare with DXA results first; tape and photo estimates carry more error. European adults are leaner on average.',
    ffmi: 'Fat-free mass index', ffmiText: '{v} (normalised to 1.80 m)', ffmiRef: 'Drug-free male athletes averaged 21.8; values above ~25 are rare without drugs (Kouri 1995).', ffmiRefF: 'Reference data for women are limited.',
    whtr: 'Waist ÷ height', whtrText: '{v}: {band}', whtrBand: { ok: 'healthy (under 0.5)', mid: 'raised risk (0.5–0.6)', high: 'high risk (over 0.6)' },
    bmi: 'BMI', bmiText: '{v} — BMI cannot tell muscle from fat.', bmiDxa: 'Your DXA of {d} put you at BMI {b} (“overweight”) with {f} % fat.', almi: 'Appendicular lean mass index', almiText: '{v} kg/m² (DXA of {d})',
    tape: 'Tape measurements', tapeAdd: 'Add measurements', neck: 'Neck', waist: 'Waist (at the navel)', hip: 'Hips (widest point)', chest: 'Chest', arm: 'Upper arm', thigh: 'Thigh', calf: 'Calf',
    tapeHow: 'How to measure', tapeSteps: ['Neck: just below the Adam’s apple, tape sloping slightly down to the front.', 'Waist: horizontal at the navel, at the end of a normal breath out. Do not suck in.', 'Hips: widest point of the buttocks, feet together.', 'Snug, not compressing. Measure twice; if the two differ by more than 1 cm, measure again.', 'Same tape, same time of day, weekly.'],
    scans: 'Scans', scanAdd: 'Add a scan', scanMethod: 'Method', fatPct: 'Body fat %', lean: 'Lean mass (kg)', bmc: 'Bone mineral (kg)', alm: 'Arms + legs lean (kg)', vat: 'Visceral fat (g)',
    photos: 'Photo check-ins', photoNew: 'New check-in', photoHow: 'How to take them', front: 'Front', side: 'Side', back: 'Back', choose: 'Take or choose photo',
    photoOnDevice: 'Photos stay on this device. They are never uploaded or synced.', photoElsewhere: 'Stored on another device',
    protocol: [
      ['Clothing', 'Upper body uncovered (women: sports bra). Fitted briefs or short tights, navel and mid-thigh visible. Hair above the neck, no watch or jewellery.'],
      ['Timing', 'Morning, fasted, after the bathroom, before training. No pump, no salty dinner the night before.'],
      ['Poses', 'Front: arms 30–45° away from the body, palms forward, feet hip-width. Side: arms crossed on the chest so the waist outline is free. Back: like the front. Relaxed, normal breath out. Do not suck in or flex.'],
      ['Camera', 'Portrait, phone level, lens at navel height on a shelf or tripod, 10 s timer. 2–3 m away so head to feet fill about 80 % of the frame. Main lens, no zoom, no portrait mode.'],
      ['Place', 'Plain wall, even light from the front (window or two lamps). Avoid a single overhead light: it carves fake abs. Mark the floor so the setup is identical every time.'],
      ['Rhythm', 'Every 2–4 weeks. Tape weekly.']
    ],
    measure: 'Measure from photos', measuring: 'Detecting your outline…', measureFail: 'Automatic detection did not work. Drag the markers yourself.', measureManual: 'Drag the markers to the edges of your body, the top of your head and your heels.',
    measureNeed: 'Needs a front and a side photo with your whole body, head to heels.', cropped: 'Your head or feet touch the edge of a photo, so the scale is wrong. Retake with your whole body in the frame, or drag the blue lines to where your head and heels really are.', measured: 'From photos: waist {w} cm, neck {n} cm{h}', calibrate: 'Calibrated against your tape measurements of {d}.', uncal: 'Not calibrated yet: add tape measurements within a week of a photo check-in to calibrate.',
    compareWith: 'Compare with', reference: 'Reference', history: 'Weight history', subqLine: 'Subcutaneous fat (Renpho): {v} %. Forge’s calculations and comparisons use total body fat, which is what DEXA and the reference data measure.',
    rp: { title: 'Smart scale (Renpho)', lead: 'Latest reading {d}, {t}.', subqHead: 'Subcutaneous fat', same: 'No change', calOn: 'Calibrated on your DEXA of {d}: Renpho read {r} % that week, DEXA {x} %. Forge applies {o} points to Renpho’s total body fat in its calculations.', calOff: 'Not calibrated yet: weigh on the Renpho the morning of a DEXA (any day within a week works), add the DEXA under Scans and import the Renpho file. Forge then corrects Renpho automatically.', subqLead: 'The fat under the skin: the part that shows in the mirror.', subqShare: 'Renpho puts it at {k} % of your total body fat on every reading, so it moves exactly with the total.', bfTotal: 'Total body fat (used in calculations)', latest: 'Latest', change: 'vs {d}', bf: 'Body fat', fm: 'Fat mass', ffm: 'Fat-free mass', sm: 'Skeletal muscle', mus: 'Muscle (fat-free minus bone)', water: 'Body water', bone: 'Bone mass', prot: 'Protein', subq: 'Subcutaneous fat', vis: 'Visceral fat (Renpho index)', bmr: 'BMR (Renpho)', mage: 'Metabolic age (Renpho)',
      lockstep: 'Renpho’s body fat follows your weight almost exactly (r = {r}): of every kilo gained or lost it books {f} kg as fat and {l} kg as fat-free mass. That split comes from the scale’s formula, not a measurement: trust the weight trend, and the DEXA for composition.',
      caveat: 'Bioimpedance estimates: day-to-day changes under about 1 kg or 1 % are noise. Forge’s calculations use the weight and the body-fat figure (as a smart-scale estimate, ±6 points); the other values are shown for reference.' }
  },
  arena: {
    title: 'Arena', lead: 'Your records ranked against people who do the same thing.', peak: 'Peak', balance: 'Balance',
    peakText: 'Average of your two best domains: your ceiling.', balanceText: 'Geometric mean of every domain: it drops hard when one is weak.', gapText: 'The gap between them shows how specialised you are.',
    needMore: 'Log records in at least three domains to get a Balance score.', limiter: '{d} is holding your Balance back. Reaching the next tier there lifts Balance from {a} to {b}.', limiterUp: '{d} is holding your Balance back. Reaching the next tier there lifts Balance from {a} to {b}, and makes you {tier} overall.', toNext: '{gap} points to {tier}', toNext1: '1 point to {tier}',
    overallNote: 'Overall levels use the same ladder as single records, applied to the score: they show where your domains sit on average, not a ranking against everyone.',
    dom: { strength: 'Strength', explosive: 'Explosive power', speed: 'Speed', power: 'Power endurance', aerobic: 'Aerobic', upper: 'Upper-body endurance', lean: 'Leanness' },
    domS: { strength: 'Strength', explosive: 'Explosive', speed: 'Speed', power: 'Power end.', aerobic: 'Aerobic', upper: 'Upper body' },
    leanTitle: 'Leanness (secondary score)', leanText: 'Shown for reference. Peak and Balance measure performance only.', repsU: 'reps', timeLong: 'Time (mm:ss or h:mm:ss)', cm: 'Jump height', jumpMethod: 'Measured with',
    jm: { mat: 'Jump mat, force plate or My Jump app', reach: 'Wall reach (chalk or Vertec)' }, jumpHow: 'Countermovement jump with arm swing, best of 3–5 tries. The reference was measured on a force plate.',
    repsMax: 'Max reps in one set', repsHow: { pullups: 'From a dead hang to chin over the bar, no kipping.', pushups: 'Full range, body straight, no resting on the floor.' },
    add: 'Log a record', event: 'Event', none: 'No record yet', vsPart: 'Top {p} % of people who do this', vsAll: 'Top {p} % of all {sex} (estimate, {lo}–{hi} %)', vsAge: 'Top {p} % of {sex} your age (measured population data)', next: '{gap} to {tier}', top: 'Top tier reached',
    ev: { bench: 'Bench press', squat: 'Back squat', deadlift: 'Deadlift', ohp: 'Overhead press', sprint60: '60 m sprint', sprint100: '100 m sprint', sprint200: '200 m sprint', sprint400: '400 m sprint', row100: 'Row 100 m', row200: 'Row 200 m', row250: 'Row 250 m', row500: 'Row 500 m', row1min: 'Row 1 minute', vo2: 'VO₂max', vjump: 'Vertical jump', pullups: 'Pull-ups', pushups: 'Push-ups', bike1000: 'BikeErg 1,000 m', ski500: 'SkiErg 500 m', run5k: '5 km run', run10k: '10 km run', run21k: 'Half marathon', run42k: 'Marathon', grip: 'Grip strength' },
    weightKg: 'Weight lifted', reps: 'Reps', rir: 'Reps left in the tank', bwThen: 'Bodyweight that day', time: 'Time (s or m:ss.t)', meters: 'Metres', value: 'ml/kg/min',
    timing: 'Timing', t: { electronic: 'Electronic (gates, photocell)', hand: 'Hand stopwatch (+0.24 s)', gps: 'Watch GPS (not ranked)' }, wind: 'Tailwind (m/s)',
    method: 'Measured by', vm: { lab: 'Lab test, treadmill', cycle: 'Lab test, bike', watch: 'Apple Watch estimate', cooper: 'Cooper 12-minute run', beep: 'Beep test (20 m shuttles)' }, cooperM: 'Distance in 12 min (m)', beepLevel: 'Beep test: last level', beepShuttle: 'and shuttle in it', gripKg: 'Grip, best of six tries', vmHow: 'Cooper: run as far as you can in 12 minutes on a track. Beep test: 20 m shuttles in time with the beeps (level 1 = 8.5 km/h, +0.5 km/h a level); enter the last level and shuttle you completed. Both are converted to VO₂max with their published equations.', note: { reps: 'More than 10 reps: stored as a rep record, not converted to a 1RM.', gps: 'GPS times are not accurate enough to rank.', hand: 'Hand timing: +0.24 s added.', wind: 'Wind over 2 m/s: not record-legal.', watch: 'Watch estimates run about 6 ml/kg/min low on average (small study): low confidence.', cycle: 'Compared with treadmill norms: bike tests read lower.', cooper: 'Estimated from the Cooper test.', est: 'Estimated 1RM (mean of Epley, Brzycki, Lombardi).', clampedBw: 'Bodyweight outside the table: nearest row used.', modelled: 'Modelled between the 100 m and 500 m rankings.', vdot: 'Ranked through the VO₂max this time usually takes (VDOT); running economy matters, so it can differ from a lab test.', reach: 'Measured differently from the reference force plate: compare with care.' },
    standards: 'Standards for you', history: 'History', improve: 'How to reach the next tier', ladder: 'The ladder', variant: 'Tier names',
    calc: '1RM calculator', calcText: '{w} × {r} → about {v} kg',
    tips: {
      lift: ['Train the lift 2–3 times a week, 3–6 sets of 1–6 reps at RPE 7–9.', 'Add load whenever all sets feel RPE 8 or less; deload every 4–8 weeks.', 'Beginners progress weekly, intermediates monthly, advanced lifters over a block.'],
      sprint: ['Two speed sessions a week: 4–8 sprints of 20–60 m at full effort, full recovery (2–5 min).', 'Strength underpins speed: work toward a squat of 1.5–2× bodyweight.', 'Low-volume plyometrics (bounds, hurdle hops) and technique drills (A-skips, wall drives).'],
      row: ['Technique first: legs–body–arms, sharp catch, stroke rate 34–40 for sprints.', 'Weekly: 8 × 250 m hard with 2 min rest, and one 30-minute steady row.', 'Damper around 5–7 suits most people; check the drag factor (115–135).'],
      vo2: ['About 80 % of training easy, 20 % hard.', 'One VO₂max session a week: 4–6 × 3–4 min at 90–95 % of max heart rate.', 'One threshold session a week; raise volume by about 10 % a week at most.'],
      jump: ['Plyometrics twice a week: 3–5 sets of 3–5 maximal jumps (box jumps, depth drops), full rest.', 'Heavy squats and hip hinges build the force behind the jump: aim for a squat of 1.5–2× bodyweight.', 'Jump fresh, at the start of a session. Losing body fat raises the jump on its own.'],
      reps: ['Train the movement 2–3 times a week, sets stopped 1–2 reps short of failure.', 'Past 10–15 clean reps, add load (belt or vest) for sets of 3–6.', 'Spread several easy sets through the day (greasing the groove).'],
      erg: ['Technique first, then intervals: 8 × 30 s hard / 90 s easy.', 'Pacing: start just under target pace and sprint the last quarter.', 'One longer steady session a week builds the base these efforts rely on.'],
      lean: ['Losing 0.5–1 % of bodyweight a week keeps muscle best.', 'Protein 2.3–3.1 g per kg of lean mass while cutting.', 'Keep lifting heavy and plan diet breaks every 6–12 weeks.']
    }
  },
  tier: {
    hobbit: ['Hobbit', 'Second breakfast counts as a warm-up'], gaul: ['Gaulish Villager', 'Brave, loud, still waiting for the magic potion'], legionary: ['Roman Legionary', 'Drilled, disciplined, shows up every day'],
    viking: ['Viking', 'Rows, raids, lifts heavy things'], shieldmaiden: ['Shieldmaiden', 'Rows, raids, lifts heavy things'], spartan: ['Spartan', 'Forged in the agoge'], amazon: ['Amazon', 'Forged on the banks of the Thermodon'],
    saiyan: ['Saiyan', 'Comes back stronger after every beating'], viltrumite: ['Viltrumite', 'Nearly indestructible'], olympian: ['Olympian God', 'Beyond mortal tables'],
    band: ['Bottom 5 %', '5–20 %', '20–50 %', '50–80 %', '80–95 %', '95–99 %', 'Top 1 %', 'Top 0.1 %, world class']
  },
  set: {
    profile: 'Profile', language: 'Language', units: 'Units', variant: { classic: 'Classic names', f: 'Women’s variants (Shieldmaiden, Amazon)' },
    sync: 'Sync', syncLead: 'Your numbers sync to your own account through the apps hub’s Supabase. Photos never leave the device. Each person has their own login, so nobody sees anyone else’s data.',
    signIn: 'Sign in', signUp: 'Create an account', signOut: 'Sign out', email: 'Email', password: 'Password (8+ characters)', syncOff: 'Not signed in', checkInbox: 'Account created. If Supabase asks you to confirm, open the email, then sign in here.', signupsOff: 'New sign-ups are turned off in Supabase. Add the user under Authentication → Users, then sign in.',
    rp: 'Renpho smart scale', rpLead: 'Import the CSV export from the Renpho Health app, for example once a week. Forge then takes weight and body composition from Renpho and everything else from Apple Health.', rpHow: 'How to export',
    rpSteps: ['In the Renpho Health app, open your profile settings and use the data export (CSV). Menu names vary between app versions: it is the same export you already used.', 'Save the file to Files (or email it to yourself), then choose it here.', 'Re-importing the full file every week is safe: readings are replaced, never duplicated, and a reading deleted in Renpho disappears here too.'],
    rpChoose: 'Choose Renpho CSV', rpStatus: '{n} days of readings, {a} – {b} · imported {d}', rpNone: 'No Renpho file imported yet',
    rpHeight: 'Renpho is set to {r} cm, Forge to {f} cm. Keep Renpho’s setting as it is: changing it would shift every reading from that day on, and the DEXA calibration absorbs it. Make sure Forge’s height (Profile) is your real height.',
    rpSource: 'Weight and body composition come from', rpSrc: { auto: 'Automatic (Renpho once a file is imported)', renpho: 'Renpho file', health: 'Apple Health' }, rpNow: 'Now: {s}.',
    rpFromR: 'From Renpho', rpFromRList: 'Weight, subcutaneous and total body fat, fat mass, fat-free mass, muscle and skeletal muscle, bone, protein, body water, Renpho BMR, metabolic age.',
    rpFromH: 'From Apple Health', rpFromHList: 'Steps, workouts, calories, macros, fibre and minerals (MyFitnessPal), resting heart rate, HRV, VO₂max. Apple Health weight and body fat are ignored from your first Renpho day.',
    rpFromM: 'Typed in Forge', rpFromMList: 'Fills a day with no Renpho reading. For calories and steps it wins over Apple Health.',
    rpClear: 'Remove Renpho data', rpClearConfirm: 'Remove all Renpho readings from Forge? Your Renpho app keeps them.', rpDone: 'Renpho: {n} days imported ({r} readings).', rpDupes: '{d} extra reading(s) on the same day merged (earliest kept).',
    rpErr: { empty: 'This file is empty.', columns: 'Columns not recognised: export the CSV from the Renpho app.', dates: 'Dates not recognised.', stone: 'Weights in stone are not supported: switch Renpho to kg or lb before exporting.', norows: 'No readings found in this file.', other: 'Could not read this file.' },
    guideRenpho: 'You use the Renpho file, so Weight and Body Fat can be left out of the Shortcut: Forge ignores them anyway.',
    mfp: 'MyFitnessPal', mfpLead: 'Forge reads your MyFitnessPal calories, macros, fibre and minerals through Apple Health. There is no separate MyFitnessPal login.',
    mfpSteps: ['Health app → your picture (top right) → Apps → MyFitnessPal → allow it to write Dietary Energy, Protein, Carbohydrates and Total Fat, and for Foundations also Fiber, Sugar, Saturated Fat, Sodium, Potassium, Calcium, Iron and Vitamin C. If MyFitnessPal is not listed, open MyFitnessPal → More → Settings → Sharing & Privacy → HealthKit Sharing.', 'Keep logging in MyFitnessPal as usual. MyFitnessPal does not publish which nutrients it passes on, so look once in the Health app: Browse → Nutrition → Fiber should show entries.', 'Bring the data into Forge with the Shortcut below (daily, one tap) or the full Health export (history).', 'Calories then appear in Fuel → Daily log and feed “Learning your real maintenance”; fibre and the rest appear in Fuel → Foundations.'],
    mfpStatus: 'Calories found on {n} of the last 28 days (latest {d})', mfpNone: 'No calories imported yet',
    health: 'Apple Health', healthLead: 'Bring in steps, weight, body fat, calories, fibre and minerals from MyFitnessPal, workouts, resting heart rate and the Watch’s VO₂max. Everything stays on your phone.',
    hQuick: 'Quick sync (Shortcut)', hQuickLead: 'Five minutes to set up once, then one tap brings in the last 35 days.', hFull: 'Full history (Health export)', hFullLead: 'No setup. Health app → your picture (top right) → Export All Health Data → Export → Save to Files. Then choose the file here.',
    hChoose: 'Choose export.zip', hPaste: 'Paste from Shortcut', hReading: 'Reading {p} %…', hDone: 'Imported {d} days and {w} workouts.', hNone: 'Nothing new found.', hErr: 'Could not read this file: {e}', hNoExport: 'This zip has no export.xml. Choose the file the Health app created.',
    hApplySteps: 'Use your 4-week step average ({v})?', hApplyWorkouts: 'Replace your training sessions with the last 4 weeks from Apple Health?', hApplyVo2: 'Log the Watch VO₂max ({v}) in the Arena?', hLast: 'Last import: {d}',
    guide: 'Build the Shortcut', guideSteps: [
      'Open Shortcuts, tap +, and name the shortcut “Forge sync”.',
      'Add “Find Health Samples”. Set Type: Step Count. Start Date: is in the last 35 days. Group by: Day. Sort by: Start Date, Oldest First.',
      'Add the same action for Dietary Energy, Protein, Carbohydrates and Total Fat, each with Group by: Day.',
      'Add it again for Weight (Unit: kg) and Body Fat Percentage, with no grouping, and for Resting Heart Rate with Group by: Day.',
      'Add a “Text” action. Type FORGE1 on the first line. Then, for each search, add two lines: a label, then the variable. Labels: @steps @kcal @protein @carbs @fat @weight @bf @rhr. Under each label insert the search’s variable twice: first tap it and choose Start Date (Date Format: ISO 8601), then on the next line the same variable with Value. Example:\n@steps\n[Health Samples · Start Date]\n[Health Samples · Value]',
      'Add “Copy to Clipboard” (input: Text).',
      'Run it once and allow Health access. Then open Forge and tap “Paste from Shortcut” on Today.',
      'Optional: Share → Add to Home Screen, or add the Shortcuts widget, so the sync is one tap.'
    ],
    guideNote: 'I could not test these steps on an iPhone. If a menu is named differently on your iOS version, the full Health export always works.',
    data: 'Your data', export: 'Download backup', import: 'Restore backup', wipe: 'Delete everything on this device', wipeConfirm: 'Delete all Forge data on this device? Synced data stays in your account until you delete it there.', imported: 'Backup restored.',
    safety: 'Safety', helpTitle: 'Support for eating disorders', sources: 'Sources and method', dataVer: 'Benchmark data version {v}', about: 'About',
    disclaimer: 'Forge gives estimates for healthy adults. It is not medical advice. Talk to a doctor before big changes, especially with a medical condition.'
  }
};

const FR = {
  app: 'Forge', tag: 'Des calories adaptées à ta vie. Des records classés du Hobbit au Dieu de l’Olympe.',
  tab: { today: 'Aujourd’hui', fuel: 'Énergie', physique: 'Physique', arena: 'Arène', settings: 'Réglages' },
  common: { save: 'Enregistrer', cancel: 'Annuler', close: 'Fermer', add: 'Ajouter', edit: 'Modifier', del: 'Supprimer', next: 'Suivant', back: 'Retour', skip: 'Plus tard', done: 'Terminé', optional: 'facultatif', date: 'Date', kg: 'kg', cm: 'cm', kcal: 'kcal', g: 'g', yes: 'Oui', no: 'Non', none: 'Rien pour l’instant', how: 'Comment c’est calculé', source: 'Source', confidence: 'Fiabilité', conf: { high: 'Élevée', medium: 'Moyenne', low: 'Faible' }, perDay: '/jour', perWeek: '/semaine', min: 'min', more: 'Plus', saved: 'Enregistré', confirmDel: 'Supprimer cette entrée ?', notMedical: 'Forge ne remplace pas un avis médical.' },
  units: { metric: 'Métrique (kg, cm)', imperial: 'Impérial (lb, in)' },
  sexPl: { m: 'hommes', f: 'femmes' },
  sex: { m: 'Homme', f: 'Femme', why: 'Utilisé par les équations et les références, publiées par sexe biologique.' },
  ob: {
    start: 'Commencer', restore: 'Restaurer une sauvegarde Forge', step: 'Étape {n} sur {m}',
    you: 'À propos de toi', name: 'Prénom', dob: 'Date de naissance', height: 'Taille', weight: 'Poids aujourd’hui',
    safety: 'Quelques questions de sécurité', safetyLead: 'Si l’une s’applique, Forge affiche seulement la maintenance et ne propose jamais de déficit.',
    s_under18: 'J’ai moins de 18 ans', s_preg: 'Je suis enceinte ou j’allaite', s_ed: 'J’ai ou j’ai eu un trouble du comportement alimentaire', s_med: 'J’ai une maladie ou un traitement qui influe sur le poids (thyroïde, diabète, GLP-1, corticoïdes, bêtabloquants)',
    week: 'Ta semaine type', weekLead: 'C’est ce qui rend Forge plus précis qu’un calculateur classique. Tu peux affiner à tout moment dans Énergie.',
    steps: 'Pas moyens par jour', stepsHint: 'App Santé → Pas → Afficher plus de données : prends la moyenne sur 4 semaines.',
    occupation: 'Travail', occ: { desk: 'Bureau', mixed: 'Mixte (un peu debout)', standing: 'Debout (commerce, soins)', manual: 'Manuel / physique' },
    sleep: 'Sommeil (heures par nuit)', years: 'Années de musculation régulière',
    workouts: 'Ton entraînement', addWorkout: 'Ajouter un type de séance',
    bfTitle: 'Masse grasse (facultatif)', bfLead: 'Toute estimation récente aide : un DXA, une balance connectée ou des mesures au mètre ruban (onglet Physique). Tu peux passer.',
    bfNow: 'Masse grasse en % si tu la connais', finish: 'Ouvrir Forge'
  },
  today: {
    hello: 'Salut {name}', target: 'Objectif du jour', noPlan: 'Pas encore de plan', setPlan: 'Définir ton plan', protein: 'Protéines', carbs: 'Glucides', fat: 'Lipides',
    quick: 'Saisie du jour', weight: 'Poids', intake: 'Calories mangées', logged: 'Enregistré', trend: 'Poids tendance', week: 'par semaine', noWeight: 'Pèse-toi le matin, après les toilettes, avant de manger.', fromMfp: 'Hier depuis MyFitnessPal (via Apple Santé) : {k} kcal', fromRenpho: 'Depuis Renpho à {t}', t_renpho: 'Importer le fichier Renpho de la semaine (Réglages → Renpho)',
    maintenance: 'Ta maintenance', arena: 'Arène', peak: 'Pic', balance: 'Équilibre', todo: 'Prochaines étapes',
    t_weigh: 'Pèse-toi aujourd’hui', t_health: 'Importer tes données Apple Santé', t_photo: 'Photos de suivi à refaire ({d} jours depuis les dernières)', t_photoFirst: 'Faire tes premières photos de suivi', t_tape: 'Mensurations cette semaine', t_bf: 'Ajoute une estimation de masse grasse pour activer les équations de masse maigre', t_pr: 'Enregistre un record dans l’Arène', t_mfp: 'Importer tes calories MyFitnessPal (Réglages → MyFitnessPal)',
    paste: 'Coller depuis le Raccourci'
  },
  fuel: {
    maint: 'Maintenance', band68: 'Fourchette probable', band95: 'Fourchette à 95 %', src: { predicted: 'Calculée depuis ton profil', blended: 'Calculée + apprise de tes saisies' },
    breakdown: 'De quoi est faite ta journée', c_rmr: 'Métabolisme de repos', c_neat: 'Vie quotidienne (travail, sommeil)', c_steps: 'Pas', c_flights: 'Escaliers', c_ex: 'Entraînements', c_epoc: 'Post-combustion', c_tef: 'Digestion',
    stepsDetail: '{steps} pas → {km} km', rmrMethod: 'Méthode : {m}',
    activity: 'Ton activité', stepsAvg: 'Pas moyens par jour', stepsInc: 'Mon nombre de pas inclut ceux de mes séances', flights: 'Étages montés par jour', stride: 'Longueur de foulée', strideHint: 'Laisse vide pour utiliser ta taille. Pour mesurer : fais 20 pas, mesure la distance, divise par 20.',
    sessions: 'Séances d’entraînement', type: 'Activité', minutes: 'Minutes', per: 'Par semaine', intensity: 'Intensité', pace: 'Allure (km/h)', watts: 'Watts moyens', fromHealth: 'Remplir depuis les séances Apple Santé',
    int: { light: 'Légère — tu peux chanter', moderate: 'Modérée — tu peux parler', vigorous: 'Intense — quelques mots', very: 'Très intense — impossible de parler' },
    intS: { light: 'Séance classique, repos complets', moderate: 'Gros mouvements lourds (squat, soulevé)', vigorous: 'Séance dure, repos courts', very: 'Très dure, repos minimal' },
    fromHealthNote: 'Depuis Apple Santé, 4 dernières semaines', watchSession: 'Apple Watch : {k} kcal par séance', spm: '{s} pas/min comptés pendant la séance', perSession: 'kcal par séance', watchCmp: 'Montre {k}',
    watchHigh: 'Pour certaines séances, Forge dépasse ton Apple Watch de plus de 25 % : vérifie l’intensité choisie.', kcalSrc: '28 derniers jours : calories d’Apple Santé (MyFitnessPal) sur {n} jours, saisies à la main sur {m}.', srcLegend: 'R Renpho · H Apple Santé · ✎ saisi dans Forge', rpLocked: 'Mesure Renpho de ce jour : à modifier dans l’app Renpho.',
    rpBmr: 'Métabolisme de base selon Renpho : {v} kcal ({d}). Affiché pour comparaison : c’est la formule de Katch-McArdle appliquée à la masse non grasse de la balance, déjà couverte par l’ensemble de Forge.',
    plan: 'Ton plan', rec: 'Recommandé', why: 'Pourquoi', mode: { cut: 'Sèche', recomp: 'Recomposition', maintain: 'Maintien', bulk: 'Prise de masse', custom: 'Personnalisé' },
    rate: 'Perte par semaine', fatPct: 'Lipides (% des calories)', meals: 'Repas par jour', custom: 'Calories par jour', target: 'Objectif quotidien', change: 'Évolution attendue', perMeal: '{g} g de protéines par repas ({gkg} g/kg)',
    ea: 'Disponibilité énergétique', eaText: '{v} kcal par kg de masse maigre après l’entraînement', eaOk: 'Saine', eaAmber: 'Basse — récupération et hormones en pâtissent sous 30', eaRed: 'Trop basse — Forge bloque les plans sous 25',
    reason: {
      safety: 'Tes réponses de sécurité passent Forge en maintenance uniquement.', underweight: 'Ton IMC est sous 18,5 : Forge ne propose pas de déficit.', needBf: 'Ajoute une estimation de masse grasse et Forge recommandera sèche, recomposition ou prise de masse.',
      highBf: 'À ce taux de gras, une sèche apporte le meilleur bénéfice santé et visuel.', novice: 'Avec moins d’un an d’entraînement, tu peux prendre du muscle en perdant du gras.', cutFirst: 'Une sèche d’abord rend la prise de masse suivante plus propre. Une prise lente reste valable.',
      leanBulk: 'Tu es assez sec pour une prise de masse : priorité au muscle.', nearCeiling: 'Tu es proche du plafond musculaire naturel habituel : une prise lente convient.', veryLean: 'Tu es très sec. Maintien ou prise de masse, et surveille sommeil, humeur et libido.'
    },
    flags: { safetyBlock: 'Les déficits sont désactivés à cause de tes réponses de sécurité.', belowFloor: 'C’est sous ton métabolisme de repos ou le plancher absolu ({min} kcal). Forge ne l’appliquera pas.', lowCarb: 'Moins de 100 g de glucides : la performance peut baisser.', eaRed: 'Disponibilité énergétique sous 25. L’objectif le plus bas sans risque pour toi est {min} kcal.', eaAmber: 'Disponibilité énergétique sous 30. Envisage un rythme plus lent ou une pause tous les 6 à 12 semaines.', fastCut: 'Plus de 1 %/semaine expose à une perte de muscle.' },
    apply: 'Utiliser ce plan', applied: 'Plan actuel', projection: 'Projection (16 semaines)', projNote: 'Zone grisée : fourchette probable selon l’incertitude sur la maintenance.',
    dietBreak: 'Prévois une pause d’1 à 2 semaines à la maintenance toutes les 6 à 12 semaines de sèche.', bulkNote: 'Vise {lo}–{hi} %/semaine. Si tu prends plus vite, Forge proposera de réduire le surplus.',
    learn: 'Apprendre ta vraie maintenance', learnLead: 'Les équations se trompent de ±10 % pour un tiers des gens. Saisis poids et calories : Forge apprend ta vraie maintenance à partir de ta tendance de poids.',
    learnNeed: 'Il faut : 14 jours ou plus, 4 pesées et des calories 70 % des jours. Actuellement : {w} pesées, {k} jours de calories sur {s} jours.',
    learnOk: 'Observé sur tes {s} derniers jours : {v} kcal ± {sd}. Tendance de poids {slope} kg/semaine.', learnWeight: 'Tes saisies pèsent maintenant {pct} % de l’estimation.',
    log: 'Journal', addEntry: 'Ajouter ou modifier un jour', steps: 'Pas', protein: 'Protéines (g)', carbs: 'Glucides (g)', fat: 'Lipides (g)', noLog: 'Aucune saisie. Saisis ici, ou importe Apple Santé dans Réglages.',
    howText: 'Métabolisme de repos : un ensemble d’équations publiées. Mifflin-St Jeor toujours ; quand ta masse grasse est connue et que tu fais de la musculation 3 fois par semaine ou plus, 75 % vient d’équations de masse maigre construites sur des sportifs (Tinsley 2019, ten Haaf 2014, Cunningham 1980). Vie quotidienne : heures d’éveil au niveau MET de ton travail. Pas : 0,5 kcal par kg et par km au-dessus du repos (équation de marche ACSM), moins les pas de tes séances. Séances : (MET − 1) × ton propre métabolisme de repos × heures, MET du Compendium 2024 ; les courses avec allure utilisent 1 kcal par kg et par km. Post-combustion : 5 % des séances modérées et intenses. Digestion : 10 % des apports. La fourchette combine ±10 % sur le métabolisme de repos et ±25 % sur l’activité. Dès que tu saisis, une régression de ta tendance de poids contre tes apports remplace les hypothèses ; la variation de poids est convertie avec la répartition de Forbes et les énergies tissulaires de Hall.'
  },
  phys: {
    bfh: { title: 'Historique de la masse grasse', now: 'Tendance actuelle', last: 'Dernière mesure {v} % le {d}', c30: '30 jours', c90: '90 jours', c365: '1 an', pts: 'pts', fm: 'masse grasse', lean: 'maigre', rate: 'Quatre dernières semaines : {v} point par semaine.', rateFlat: 'Quatre dernières semaines : stable.', lowest: 'Tendance la plus basse : {v} % le {d}.', weeks: 'Semaine par semaine', weekOf: 'Semaine du', mean: 'Moyenne', vsPrev: 'vs semaine d’avant', n: 'Mesures', src: 'À partir de {n} mesures : {s}.', srcR: '{n} Renpho', srcM: '{n} saisies', srcH: '{n} Apple Santé', cal: 'Les mesures Renpho sont décalées de {o} points, d’après ton DEXA.', note: 'Points : mesures du jour. Ligne : tendance lissée. Gros points : examens (DEXA, Bod Pod…). Une balance varie d’un à deux points d’un jour à l’autre avec l’eau, le sel et l’entraînement : lis la ligne, pas les jours isolés.', split: 'Sur {n} jours, la tendance du poids a bougé de {w} : {f} de masse grasse et {l} de masse maigre.', alt: 'Tendance de masse grasse de {a} % à {b} % sur {n} mesures', r90: '3 M', r180: '6 M', r365: '1 A', rAll: 'Tout', one: 'Une seule mesure pour l’instant ({v} % le {d}). L’historique commence à la deuxième.' },
    bf: 'Masse grasse', bfRange: 'Le plus probable : {lo}–{hi} %', bfNone: 'Pas encore d’estimation. Ajoute des mensurations, un examen ou des photos.', methods: 'Sur quoi elle repose', weight: 'poids', stale: 'plus de 30 jours — non utilisé',
    m: { dxa: 'Examen DXA', bodpod: 'BodPod', bia_pro: 'Impédancemètre pro (InBody)', bia: 'Balance connectée', biaRenpho: 'Balance Renpho (moyenne de {n} mesures)', biaRenphoCal: 'Balance Renpho, corrigée par ton DEXA ({o} points ; moyenne de {n} mesures)', navy: 'Mètre ruban : US Navy', rfm: 'Mètre ruban : Relative Fat Mass', navy_photo: 'Photo : US Navy', rfm_photo: 'Photo : Relative Fat Mass', deurenberg: 'Formule IMC (Deurenberg)', visual: 'Ta propre estimation' },
    compare: 'Où tu te situes', vsAdults: 'Plus sec que {p} % des {sex} de {a} à {b} ans', vsSrc: 'DXA NHANES 1999–2004 (Hologic), adultes américains. Compare d’abord avec un DXA ; les estimations au ruban ou en photo sont moins précises. Les adultes européens sont en moyenne plus secs.',
    ffmi: 'Indice de masse non grasse (FFMI)', ffmiText: '{v} (normalisé à 1,80 m)', ffmiRef: 'Les athlètes masculins sans dopage avaient 21,8 en moyenne ; au-delà de ~25, c’est rare sans produits (Kouri 1995).', ffmiRefF: 'Les données de référence pour les femmes sont limitées.',
    whtr: 'Tour de taille ÷ taille', whtrText: '{v} : {band}', whtrBand: { ok: 'sain (sous 0,5)', mid: 'risque accru (0,5–0,6)', high: 'risque élevé (au-delà de 0,6)' },
    bmi: 'IMC', bmiText: '{v} — l’IMC ne distingue pas muscle et gras.', bmiDxa: 'Ton DXA du {d} indiquait un IMC de {b} (« surpoids ») avec {f} % de gras.', almi: 'Indice de masse maigre appendiculaire', almiText: '{v} kg/m² (DXA du {d})',
    tape: 'Mensurations', tapeAdd: 'Ajouter des mesures', neck: 'Cou', waist: 'Taille (au nombril)', hip: 'Hanches (point le plus large)', chest: 'Poitrine', arm: 'Bras', thigh: 'Cuisse', calf: 'Mollet',
    tapeHow: 'Comment mesurer', tapeSteps: ['Cou : juste sous la pomme d’Adam, ruban légèrement incliné vers l’avant.', 'Taille : horizontale au nombril, en fin d’expiration normale. Ne rentre pas le ventre.', 'Hanches : point le plus large des fesses, pieds joints.', 'Ajusté, sans serrer. Mesure deux fois ; si l’écart dépasse 1 cm, recommence.', 'Même ruban, même heure, chaque semaine.'],
    scans: 'Examens', scanAdd: 'Ajouter un examen', scanMethod: 'Méthode', fatPct: 'Masse grasse %', lean: 'Masse maigre (kg)', bmc: 'Contenu minéral osseux (kg)', alm: 'Masse maigre bras + jambes (kg)', vat: 'Graisse viscérale (g)',
    photos: 'Photos de suivi', photoNew: 'Nouvelle série', photoHow: 'Comment les prendre', front: 'Face', side: 'Profil', back: 'Dos', choose: 'Prendre ou choisir une photo',
    photoOnDevice: 'Les photos restent sur cet appareil. Elles ne sont jamais envoyées ni synchronisées.', photoElsewhere: 'Stockée sur un autre appareil',
    protocol: [
      ['Tenue', 'Haut du corps découvert (femmes : brassière). Slip ou cuissard court ajusté, nombril et mi-cuisse visibles. Cheveux au-dessus du cou, ni montre ni bijou.'],
      ['Moment', 'Le matin, à jeun, après les toilettes, avant l’entraînement. Pas de congestion, pas de dîner salé la veille.'],
      ['Poses', 'Face : bras écartés de 30–45°, paumes vers l’avant, pieds écartés à largeur de hanches. Profil : bras croisés sur la poitrine pour dégager la taille. Dos : comme de face. Relâché, fin d’expiration normale. Ne rentre pas le ventre, ne contracte pas.'],
      ['Appareil', 'Portrait, téléphone à niveau, objectif à hauteur du nombril sur une étagère ou un trépied, retardateur 10 s. 2–3 m de distance : de la tête aux pieds sur environ 80 % de l’image. Objectif principal, sans zoom ni mode portrait.'],
      ['Lieu', 'Mur uni, lumière égale de face (fenêtre ou deux lampes). Évite une seule lumière au plafond : elle dessine de faux abdos. Marque le sol pour retrouver le même cadre.'],
      ['Rythme', 'Toutes les 2 à 4 semaines. Mensurations chaque semaine.']
    ],
    measure: 'Mesurer depuis les photos', measuring: 'Détection de ta silhouette…', measureFail: 'La détection automatique n’a pas marché. Place les repères toi-même.', measureManual: 'Fais glisser les repères sur les bords du corps, le haut de la tête et les talons.',
    measureNeed: 'Il faut une photo de face et une de profil, de la tête aux talons.', cropped: 'Ta tête ou tes pieds touchent le bord d’une photo : l’échelle est fausse. Reprends la photo avec tout le corps dans le cadre, ou place les lignes bleues là où sont vraiment ta tête et tes talons.', measured: 'Depuis les photos : taille {w} cm, cou {n} cm{h}', calibrate: 'Calibré sur tes mensurations du {d}.', uncal: 'Pas encore calibré : ajoute des mensurations dans la semaine d’une série de photos.',
    compareWith: 'Comparer avec', reference: 'Référence', history: 'Historique du poids', subqLine: 'Graisse sous-cutanée (Renpho) : {v} %. Les calculs et comparaisons de Forge utilisent la masse grasse totale, celle que mesurent le DEXA et les données de référence.',
    rp: { title: 'Balance connectée (Renpho)', lead: 'Dernière mesure : {d}, {t}.', subqHead: 'Graisse sous-cutanée', same: 'Inchangé', calOn: 'Calibrée sur ton DEXA du {d} : Renpho indiquait {r} % cette semaine-là, le DEXA {x} %. Forge applique {o} points à la masse grasse totale Renpho dans ses calculs.', calOff: 'Pas encore calibrée : pèse-toi sur la Renpho le matin d’un DEXA (dans la semaine, ça marche aussi), ajoute le DEXA dans Examens et importe le fichier Renpho. Forge corrige alors Renpho automatiquement.', subqLead: 'La graisse sous la peau : celle qui se voit dans le miroir.', subqShare: 'Renpho l’estime à {k} % de ta masse grasse totale à chaque mesure : elle évolue donc exactement comme le total.', bfTotal: 'Masse grasse totale (utilisée dans les calculs)', latest: 'Dernière', change: 'vs {d}', bf: 'Masse grasse', fm: 'Masse grasse (kg)', ffm: 'Masse non grasse', sm: 'Muscle squelettique', mus: 'Muscle (masse non grasse moins os)', water: 'Eau corporelle', bone: 'Masse osseuse', prot: 'Protéines', subq: 'Graisse sous-cutanée', vis: 'Graisse viscérale (indice Renpho)', bmr: 'Métabolisme de base (Renpho)', mage: 'Âge métabolique (Renpho)',
      lockstep: 'La masse grasse Renpho suit presque exactement ton poids (r = {r}) : sur chaque kilo pris ou perdu, elle compte {f} kg de gras et {l} kg de masse non grasse. Cette répartition vient de la formule de la balance, pas d’une mesure : fie-toi à la tendance du poids, et au DEXA pour la composition.',
      caveat: 'Estimations par impédance : les variations d’un jour à l’autre sous ~1 kg ou 1 % sont du bruit. Les calculs de Forge utilisent le poids et la masse grasse (comme estimation de balance, ±6 points) ; les autres valeurs sont affichées pour info.' }
  },
  arena: {
    title: 'Arène', lead: 'Tes records comparés aux personnes qui pratiquent la même chose.', peak: 'Pic', balance: 'Équilibre',
    peakText: 'Moyenne de tes deux meilleurs domaines : ton plafond.', balanceText: 'Moyenne géométrique de tous les domaines : elle chute dès qu’un domaine est faible.', gapText: 'L’écart entre les deux montre à quel point tu es spécialisé.',
    needMore: 'Enregistre des records dans au moins trois domaines pour obtenir un score d’Équilibre.', limiter: '{d} freine ton Équilibre. Atteindre le palier suivant le ferait passer de {a} à {b}.', limiterUp: '{d} freine ton Équilibre. Atteindre le palier suivant le ferait passer de {a} à {b}, et te ferait passer {tier} au global.', toNext: '{gap} points pour {tier}', toNext1: '1 point pour {tier}',
    overallNote: 'Les niveaux globaux utilisent la même échelle que les records, appliquée au score : ils montrent où se situent tes domaines en moyenne, pas un classement face à tout le monde.',
    dom: { strength: 'Force', explosive: 'Explosivité', speed: 'Vitesse', power: 'Puissance-endurance', aerobic: 'Aérobie', upper: 'Endurance haut du corps', lean: 'Sécheresse' },
    domS: { strength: 'Force', explosive: 'Explosivité', speed: 'Vitesse', power: 'Puiss.-end.', aerobic: 'Aérobie', upper: 'Haut du corps' },
    leanTitle: 'Sécheresse (score secondaire)', leanText: 'Affichée pour info. Le Pic et l’Équilibre ne mesurent que la performance.', repsU: 'rép.', timeLong: 'Temps (mm:ss ou h:mm:ss)', cm: 'Hauteur du saut', jumpMethod: 'Mesurée avec',
    jm: { mat: 'Tapis de saut, plateforme ou appli My Jump', reach: 'Marque au mur (craie ou Vertec)' }, jumpHow: 'Saut avec contre-mouvement et élan des bras, meilleur de 3 à 5 essais. La référence a été mesurée sur plateforme de force.',
    repsMax: 'Répétitions max en une série', repsHow: { pullups: 'Bras tendus jusqu’au menton au-dessus de la barre, sans élan.', pushups: 'Amplitude complète, corps gainé, sans repos au sol.' },
    add: 'Enregistrer un record', event: 'Épreuve', none: 'Pas encore de record', vsPart: 'Top {p} % des pratiquants', vsAll: 'Top {p} % de tous les {sex} (estimation, {lo}–{hi} %)', vsAge: 'Top {p} % des {sex} de ton âge (données mesurées en population)', next: '{gap} pour {tier}', top: 'Palier maximal atteint',
    ev: { bench: 'Développé couché', squat: 'Squat', deadlift: 'Soulevé de terre', ohp: 'Développé militaire', sprint60: 'Sprint 60 m', sprint100: 'Sprint 100 m', sprint200: 'Sprint 200 m', sprint400: 'Sprint 400 m', row100: 'Rameur 100 m', row200: 'Rameur 200 m', row250: 'Rameur 250 m', row500: 'Rameur 500 m', row1min: 'Rameur 1 minute', vo2: 'VO₂max', vjump: 'Détente verticale', pullups: 'Tractions', pushups: 'Pompes', bike1000: 'BikeErg 1 000 m', ski500: 'SkiErg 500 m', run5k: 'Course 5 km', run10k: 'Course 10 km', run21k: 'Semi-marathon', run42k: 'Marathon', grip: 'Force de préhension' },
    weightKg: 'Charge', reps: 'Répétitions', rir: 'Répétitions en réserve', bwThen: 'Poids de corps ce jour-là', time: 'Temps (s ou m:ss.d)', meters: 'Mètres', value: 'ml/kg/min',
    timing: 'Chronométrage', t: { electronic: 'Électronique (cellules)', hand: 'Chrono manuel (+0,24 s)', gps: 'GPS de la montre (non classé)' }, wind: 'Vent favorable (m/s)',
    method: 'Mesurée par', vm: { lab: 'Test en labo, tapis', cycle: 'Test en labo, vélo', watch: 'Estimation Apple Watch', cooper: 'Test de Cooper (12 min)', beep: 'Test navette 20 m (Léger)' }, cooperM: 'Distance en 12 min (m)', beepLevel: 'Test navette : dernier palier', beepShuttle: 'et navette dans ce palier', gripKg: 'Préhension, meilleur des six essais', vmHow: 'Cooper : cours le plus loin possible en 12 minutes sur piste. Test navette : allers-retours de 20 m au rythme des bips (palier 1 = 8,5 km/h, +0,5 km/h par palier) ; indique le dernier palier et la dernière navette terminés. Les deux sont convertis en VO₂max avec leurs équations publiées.', note: { reps: 'Plus de 10 répétitions : enregistré comme record de répétitions, sans conversion en 1RM.', gps: 'Les temps GPS ne sont pas assez précis pour être classés.', hand: 'Chrono manuel : +0,24 s ajouté.', wind: 'Vent supérieur à 2 m/s : non homologable.', watch: 'Les estimations de la montre sont en moyenne ~6 ml/kg/min trop basses (petite étude) : fiabilité faible.', cycle: 'Comparé aux normes sur tapis : les tests sur vélo donnent moins.', cooper: 'Estimée depuis le test de Cooper.', est: '1RM estimé (moyenne Epley, Brzycki, Lombardi).', clampedBw: 'Poids de corps hors tableau : ligne la plus proche utilisée.', modelled: 'Modélisé entre les classements 100 m et 500 m.', vdot: 'Classé via la VO₂max que ce temps demande habituellement (VDOT) ; l’économie de course compte, l’écart avec un test en labo est possible.', reach: 'Mesure différente de la plateforme de référence : à comparer avec prudence.' },
    standards: 'Références pour toi', history: 'Historique', improve: 'Comment atteindre le palier suivant', ladder: 'L’échelle', variant: 'Noms des paliers',
    calc: 'Calculateur de 1RM', calcText: '{w} × {r} → environ {v} kg',
    tips: {
      lift: ['Travaille le mouvement 2 à 3 fois par semaine, 3 à 6 séries de 1 à 6 répétitions à RPE 7–9.', 'Augmente la charge dès que toutes les séries sont à RPE 8 ou moins ; décharge toutes les 4 à 8 semaines.', 'Débutant : progrès chaque semaine ; intermédiaire : chaque mois ; avancé : sur un cycle.'],
      sprint: ['Deux séances de vitesse par semaine : 4 à 8 sprints de 20 à 60 m à fond, récupération complète (2–5 min).', 'La force soutient la vitesse : vise un squat à 1,5–2 fois ton poids.', 'Pliométrie à faible volume (bonds, sauts de haies) et gammes techniques (montées de genoux, poussées au mur).'],
      row: ['La technique d’abord : jambes–buste–bras, attaque nette, cadence 34–40 en sprint.', 'Chaque semaine : 8 × 250 m intenses avec 2 min de repos, et 30 min en endurance.', 'Un réglage de 5 à 7 convient à la plupart ; vérifie le facteur de traînée (115–135).'],
      vo2: ['Environ 80 % de l’entraînement facile, 20 % intense.', 'Une séance VO₂max par semaine : 4 à 6 × 3–4 min à 90–95 % de la FC max.', 'Une séance au seuil par semaine ; augmente le volume d’environ 10 % par semaine au maximum.'],
      jump: ['Pliométrie deux fois par semaine : 3 à 5 séries de 3 à 5 sauts maximaux (box jumps, sauts en contrebas), repos complet.', 'Squats lourds et charnières de hanche donnent la force du saut : vise un squat à 1,5–2 fois ton poids.', 'Saute frais, en début de séance. Perdre du gras améliore la détente à lui seul.'],
      reps: ['Travaille le mouvement 2 à 3 fois par semaine, séries arrêtées 1 à 2 répétitions avant l’échec.', 'Au-delà de 10 à 15 répétitions propres, ajoute de la charge (ceinture ou gilet) en séries de 3 à 6.', 'Répartis plusieurs séries faciles dans la journée (« greasing the groove »).'],
      erg: ['La technique d’abord, puis des intervalles : 8 × 30 s fort / 90 s facile.', 'Allure : pars juste sous l’allure cible et sprinte le dernier quart.', 'Une séance longue et régulière par semaine construit la base dont ces efforts dépendent.'],
      lean: ['Perdre 0,5 à 1 % du poids par semaine préserve le mieux le muscle.', 'Protéines : 2,3 à 3,1 g par kg de masse maigre en sèche.', 'Continue à soulever lourd et prévois des pauses toutes les 6 à 12 semaines.']
    }
  },
  tier: {
    hobbit: ['Hobbit', 'Le second petit-déjeuner compte comme échauffement'], gaul: ['Villageois gaulois', 'Courageux, bruyant, attend toujours la potion magique'], legionary: ['Légionnaire romain', 'Discipliné, entraîné, présent chaque jour'],
    viking: ['Viking', 'Rame, pille, soulève des choses lourdes'], shieldmaiden: ['Skjaldmö', 'Rame, pille, soulève des choses lourdes'], spartan: ['Spartiate', 'Forgé dans l’agogé'], amazon: ['Amazone', 'Forgée sur les rives du Thermodon'],
    saiyan: ['Saiyan', 'Revient plus fort après chaque raclée'], viltrumite: ['Viltrumite', 'Presque indestructible'], olympian: ['Dieu de l’Olympe', 'Au-delà des tables des mortels'],
    band: ['5 % les plus bas', '5–20 %', '20–50 %', '50–80 %', '80–95 %', '95–99 %', 'Top 1 %', 'Top 0,1 %, niveau mondial']
  },
  set: {
    profile: 'Profil', language: 'Langue', units: 'Unités', variant: { classic: 'Noms classiques', f: 'Variantes féminines (Skjaldmö, Amazone)' },
    sync: 'Synchronisation', syncLead: 'Tes données se synchronisent sur ton propre compte via le Supabase du hub d’apps. Les photos ne quittent jamais l’appareil. Chacun a son propre identifiant : personne ne voit les données des autres.',
    signIn: 'Se connecter', signUp: 'Créer un compte', signOut: 'Se déconnecter', email: 'E-mail', password: 'Mot de passe (8 caractères ou plus)', syncOff: 'Non connecté', checkInbox: 'Compte créé. Si Supabase demande une confirmation, ouvre l’e-mail, puis connecte-toi ici.', signupsOff: 'Les inscriptions sont désactivées dans Supabase. Ajoute l’utilisateur dans Authentication → Users, puis connecte-toi.',
    rp: 'Balance Renpho', rpLead: 'Importe l’export CSV de l’app Renpho Health, par exemple une fois par semaine. Forge prend alors le poids et la composition corporelle de Renpho, et tout le reste d’Apple Santé.', rpHow: 'Comment exporter',
    rpSteps: ['Dans l’app Renpho Health, ouvre les réglages du profil et utilise l’export des données (CSV). Les noms de menus varient selon les versions : c’est le même export que celui que tu as déjà fait.', 'Enregistre le fichier dans Fichiers (ou envoie-le-toi par e-mail), puis choisis-le ici.', 'Réimporter le fichier complet chaque semaine ne pose aucun problème : les mesures sont remplacées, jamais dupliquées, et une mesure supprimée dans Renpho disparaît aussi ici.'],
    rpChoose: 'Choisir le CSV Renpho', rpStatus: '{n} jours de mesures, {a} – {b} · importé le {d}', rpNone: 'Aucun fichier Renpho importé',
    rpHeight: 'Renpho est réglé sur {r} cm, Forge sur {f} cm. Garde ce réglage Renpho tel quel : le changer décalerait toutes les mesures à partir de ce jour, et la calibration DEXA l’absorbe. Vérifie que la taille dans Forge (Profil) est ta vraie taille.',
    rpSource: 'Poids et composition corporelle viennent de', rpSrc: { auto: 'Automatique (Renpho dès qu’un fichier est importé)', renpho: 'Fichier Renpho', health: 'Apple Santé' }, rpNow: 'Actuellement : {s}.',
    rpFromR: 'De Renpho', rpFromRList: 'Poids, graisse sous-cutanée et masse grasse totale, masse non grasse, muscle et muscle squelettique, os, protéines, eau corporelle, métabolisme de base Renpho, âge métabolique.',
    rpFromH: 'D’Apple Santé', rpFromHList: 'Pas, séances, calories, macros, fibres et minéraux (MyFitnessPal), fréquence cardiaque au repos, VFC, VO₂max. Le poids et la masse grasse d’Apple Santé sont ignorés à partir de ton premier jour Renpho.',
    rpFromM: 'Saisi dans Forge', rpFromMList: 'Complète un jour sans mesure Renpho. Pour les calories et les pas, l’emporte sur Apple Santé.',
    rpClear: 'Supprimer les données Renpho', rpClearConfirm: 'Supprimer toutes les mesures Renpho de Forge ? L’app Renpho les conserve.', rpDone: 'Renpho : {n} jours importés ({r} mesures).', rpDupes: '{d} mesure(s) en double le même jour fusionnée(s) (la plus tôt est gardée).',
    rpErr: { empty: 'Ce fichier est vide.', columns: 'Colonnes non reconnues : exporte le CSV depuis l’app Renpho.', dates: 'Dates non reconnues.', stone: 'Les poids en stones ne sont pas pris en charge : passe Renpho en kg ou lb avant l’export.', norows: 'Aucune mesure dans ce fichier.', other: 'Impossible de lire ce fichier.' },
    guideRenpho: 'Tu utilises le fichier Renpho : Poids et Masse grasse peuvent être retirés du Raccourci, Forge les ignore de toute façon.',
    mfp: 'MyFitnessPal', mfpLead: 'Forge lit tes calories, macros, fibres et minéraux MyFitnessPal via Apple Santé. Pas besoin d’identifiant MyFitnessPal séparé.',
    mfpSteps: ['App Santé → ta photo (en haut à droite) → Apps → MyFitnessPal → autorise l’écriture de Énergie alimentaire, Protéines, Glucides et Lipides totaux, et pour Fondations aussi Fibres, Sucres, Graisses saturées, Sodium, Potassium, Calcium, Fer et Vitamine C. Si MyFitnessPal n’apparaît pas : MyFitnessPal → Plus → Réglages → Partage et confidentialité → Partage HealthKit.', 'Continue à saisir dans MyFitnessPal comme d’habitude. MyFitnessPal ne publie pas la liste des nutriments transmis : vérifie une fois dans l’app Santé que Parcourir → Nutrition → Fibres contient des entrées.', 'Importe les données dans Forge avec le Raccourci ci-dessous (chaque jour, un geste) ou l’export Santé complet (historique).', 'Les calories apparaissent alors dans Énergie → Journal et alimentent « Apprendre ta vraie maintenance » ; les fibres et le reste, dans Énergie → Fondations.'],
    mfpStatus: 'Calories trouvées sur {n} des 28 derniers jours (dernière : {d})', mfpNone: 'Aucune calorie importée pour l’instant',
    health: 'Apple Santé', healthLead: 'Importe pas, poids, masse grasse, calories, fibres et minéraux de MyFitnessPal, séances, fréquence cardiaque au repos et la VO₂max de la montre. Tout reste sur ton téléphone.',
    hQuick: 'Synchro rapide (Raccourci)', hQuickLead: 'Cinq minutes de réglage une fois, puis un geste importe les 35 derniers jours.', hFull: 'Historique complet (export Santé)', hFullLead: 'Sans réglage. App Santé → ta photo (en haut à droite) → Exporter toutes les données de santé → Exporter → Enregistrer dans Fichiers. Puis choisis le fichier ici.',
    hChoose: 'Choisir export.zip', hPaste: 'Coller depuis le Raccourci', hReading: 'Lecture {p} %…', hDone: '{d} jours et {w} séances importés.', hNone: 'Rien de nouveau.', hErr: 'Impossible de lire ce fichier : {e}', hNoExport: 'Ce zip ne contient pas export.xml. Choisis le fichier créé par l’app Santé.',
    hApplySteps: 'Utiliser ta moyenne de pas sur 4 semaines ({v}) ?', hApplyWorkouts: 'Remplacer tes séances par les 4 dernières semaines d’Apple Santé ?', hApplyVo2: 'Enregistrer la VO₂max de la montre ({v}) dans l’Arène ?', hLast: 'Dernier import : {d}',
    guide: 'Créer le Raccourci', guideSteps: [
      'Ouvre Raccourcis, touche +, et nomme le raccourci « Forge sync ».',
      'Ajoute « Rechercher des échantillons Santé ». Type : Nombre de pas. Date de début : dans les 35 derniers jours. Grouper par : Jour. Trier par : Date de début, du plus ancien au plus récent.',
      'Ajoute la même action pour Énergie alimentaire, Protéines, Glucides et Lipides totaux, chacune avec Grouper par : Jour.',
      'Ajoute-la encore pour Poids (Unité : kg) et Pourcentage de graisse corporelle, sans regroupement, et pour Fréquence cardiaque au repos avec Grouper par : Jour.',
      'Ajoute une action « Texte ». Écris FORGE1 sur la première ligne. Puis, pour chaque recherche, ajoute deux lignes : une étiquette, puis la variable. Étiquettes : @steps @kcal @protein @carbs @fat @weight @bf @rhr. Sous chaque étiquette, insère deux fois la variable de la recherche : d’abord touche-la et choisis Date de début (Format de date : ISO 8601), puis à la ligne suivante la même variable avec Valeur. Exemple :\n@steps\n[Échantillons Santé · Date de début]\n[Échantillons Santé · Valeur]',
      'Ajoute « Copier dans le presse-papiers » (entrée : Texte).',
      'Lance-le une fois et autorise l’accès à Santé. Puis ouvre Forge et touche « Coller depuis le Raccourci » dans Aujourd’hui.',
      'Facultatif : Partager → Sur l’écran d’accueil, ou ajoute le widget Raccourcis, pour une synchro en un geste.'
    ],
    guideNote: 'Je n’ai pas pu tester ces étapes sur un iPhone. Si un menu porte un autre nom sur ta version d’iOS, l’export Santé complet fonctionne toujours.',
    data: 'Tes données', export: 'Télécharger une sauvegarde', import: 'Restaurer une sauvegarde', wipe: 'Tout supprimer sur cet appareil', wipeConfirm: 'Supprimer toutes les données Forge de cet appareil ? Les données synchronisées restent sur ton compte jusqu’à ce que tu les y supprimes.', imported: 'Sauvegarde restaurée.',
    safety: 'Sécurité', helpTitle: 'Aide pour les troubles alimentaires', sources: 'Sources et méthode', dataVer: 'Version des données de référence {v}', about: 'À propos',
    disclaimer: 'Forge donne des estimations pour adultes en bonne santé. Ce n’est pas un avis médical. Parle à un médecin avant tout changement important, surtout en cas de maladie.'
  }
};

/* ---------- 2026.11: review additions and corrected strings (merged over the dictionaries above) ---------- */
const EN2 = {
  common: { gotIt: 'Got it' },
  shell: { update: 'A new version of Forge is ready.', reload: 'Reload', saveFail: 'This device refused to save. Free some storage, then download a backup under Settings.' },
  today: {
    installT: 'Put Forge on your Home Screen', install: 'Share button → Add to Home Screen. The Home Screen app keeps its data apart from Safari, so set it up there: sign in under Settings to bring your data across, or restore a backup.',
    calm: 'Calm mode is on: calorie numbers are hidden here. Your trend and habits carry the plan.', trendAlt: 'Trend weight over the last {n} weigh-ins: from {a} to {b} {u}.', trendNote: 'Dots are weigh-ins, the line is your trend: it filters out water and sits on your real weight.', openArena: 'Open the Arena'
  },
  quest: {
    title: 'This week', lead: '{d} days left. Three habits that make every number in Forge more accurate.', lead1: 'Last day of the week.',
    weigh: 'Weigh in on 4 mornings', fuel: 'Log your calories on 6 days', move: 'Reach {n} steps on 5 days', done: 'Done', prog: '{n} of {g}', side: 'Side quest',
    boss: '{ev}: {v} takes you to {to}', retest: 'Re-test your {ev}: the record dates from {d}', tape: 'Take this week’s tape measurements', vitals: 'Do a healthspan check: grip and balance, three minutes', photo: 'Photo check-in: a month since the last'
  },
  review: {
    title: 'Your week', trend: 'Trend weight', plan: 'plan {v}', noPlan: 'no plan set', intake: 'Average intake', target: 'target {v}, {n} days logged', days: '{n} days logged', steps: 'Steps a day', assumed: 'Forge assumes {v}',
    winL: 'Win', adjL: 'Next week', useSteps: 'Use {s} steps',
    win: { onPace: 'Your weight moved {d} against a plan of {e}: right on pace.', logging: 'Calories logged on nearly every day. That is what lets Forge measure your maintenance instead of guessing it.', steps: '{s} steps a day, above the {a} your plan counts on.', weighins: 'Five or more weigh-ins: your trend line is solid.', protein: 'Protein on target.', showedUp: 'You logged. Consistency beats precision.' },
    adj: {
      steady: 'Nothing to change. Keep the same rhythm.', start: 'Log a weigh-in to start the week.',
      weighMore: 'Fewer than three weigh-ins. Aim for four mornings so the trend can tell water from real change.',
      logMore: 'Calories on fewer than five days. The measured maintenance pauses until logging is back on most days.',
      tooFast: 'You lost {d} against a plan of {e}. If that holds for a second week, add 100–150 kcal: losing faster costs muscle.',
      overTarget: 'Intake averaged {i} against a target of {tg}. Tighten up, or raise the target and accept a slower pace: both are fine.',
      underTarget: 'Intake averaged {i}, well under your {tg} target. Eat up to the target: a bigger deficit does not speed up fat loss for long.',
      stepsLow: '{s} steps a day against the {a} Forge assumes. That overstates your maintenance by about {k} kcal.',
      stepsHigh: '{s} steps a day against the {a} Forge assumes. Your maintenance is about {k} kcal higher than shown.',
      patience: 'Weight moved {d} against a plan of {e}. One week proves little, since water alone shifts by a kilo or two. Change nothing unless next week says the same.'
    }
  },
  season: {
    label: 'Season {n}, week {w} of {m}', title: 'Season {n}', lead: 'Forge runs in 12-week seasons. A fresh start every quarter keeps a long project alive: across 16 trials, game-like features worked about three times better while a programme was running than months after it ended (Mazeas 2022).',
    pips: 'One bar per week, filled by the weekly habits you completed.', this: 'This season', prev: 'Season {n}', live: 'week {w} of {m}',
    quests: 'Weekly habits completed', days: 'Days with a log', weigh: 'Weigh-ins', weight: 'Trend weight', records: 'Records logged', recordsV: '{n} in {e} events', best: 'Highest tier reached:'
  },
  fuel: {
    slow: 'slow', appliedToast: 'Plan set', fine: 'Fine-tune: stairs, step length, walking speed',
    stride: 'Step length', strideHint: 'Leave empty to use your height. Your iPhone measures it (Health → Mobility → Walking Step Length), or walk 20 steps, measure the distance and divide by 20.',
    src: { predicted: 'Predicted from your profile', blended: 'Measured from your logs, starting from the formula', blendedShort: 'measured from your logs' },
    stepsDetail: '{steps} steps → {km} km at {c} kcal per kg per km ({v} km/h)',
    walkSpeed: 'Walking speed', walkSpeedHint: 'Leave empty for 4.5 km/h. Your iPhone measures it (Health → Browse → Mobility → Walking Speed) and the Health import fills it in.',
    eaRange: 'kcal per kg of lean mass after training (likely {lo}–{hi}).', eaHow: 'Worked out from your target, not your maintenance: {k} kcal target − {x} kcal of training a day, ÷ {f} kg of lean mass. The more you train, the more of the target training uses up.',
    eaL: { ok: 'Enough to train, recover and keep hormones steady.', amber_m: 'Reduced. Fine for a planned cut of a few weeks. In men problems usually start lower, and symptoms matter more than the number.', amber_f: 'Low. Under 30, a woman’s cycle, bones and recovery are at risk when it lasts: keep the cut short and watch for symptoms.', amber_null: 'Reduced: keep the cut short and watch for symptoms.', red: 'Too low. Forge does not apply plans under 25.' },
    checkin: 'Recovery check-in (30 seconds)', checkinFlag: 'Your check-in of {d} flagged {n} sign(s).',
    flags: { eaAmber: 'Energy availability under 30. Pick a slower rate or plan a maintenance break every 6–12 weeks, and do the recovery check-in every two weeks.' },
    projAlt: 'Projected weight over 16 weeks: from {a} to about {b} {u} (likely {lo}–{hi}).',
    whatif: 'What if…', goal: 'Goal weight', eta: '{g}: around {d} on this plan (between {lo} and {hi}).', etaOpen: 'much later', etaNo: 'This plan does not move toward that weight.',
    wiSteps: 'Walk more or less each day', wiHint: 'Move the slider to see what a change in daily steps is worth.',
    wiMore: '{s} more steps a day ≈ {k} kcal more maintenance: about {w} {u} more fat loss a week at the same intake, or {k} kcal more food at the same pace.',
    wiLess: '{s} fewer steps a day ≈ {k} kcal less maintenance: about {w} {u} less fat loss a week at the same intake.',
    learnLead: 'Formulas miss by ±10 % for a third of people. Your weight trend and your logged calories measure your maintenance directly.',
    lMeasured: 'Measured', lFormula: 'Formula', lRatio: 'Logging ratio', lRatioS: 'measured ÷ formula',
    learnOk: '{a} – {b}: you logged {i} kcal a day on {k} days while your trend moved {slope} a week.', learnCalc: 'How: {i} kcal eaten a day {sg} {d} kcal a day from the weight change ({s} a week × {e} kcal per kg ÷ 7) = {v} kcal maintenance.',
    ratioOk: 'Your logs and the formula agree within {p} %. A good sign for both.',
    ratioLow: 'Measured is {p} % under the formula. The usual cause is logging, not a slow metabolism: food diaries run 0–20 % under real intake even in careful, lean adults. It does not hurt your plan, because targets are set in the same “logged calories” you will keep logging.',
    ratioHigh: 'Measured is {p} % above the formula: you burn more than predicted, or log generously. Targets follow the measured figure.',
    partial: '{n} day(s) with under half your usual intake were treated as not fully logged and left out.',
    water: { trimmed: 'Your plan changed on {d}. The first 10 days after a change are mostly water and glycogen, so they are left out.', recent: 'Your plan changed on {d}. Early weight change is mostly water, so the range is wider for now.' },
    learnWeight: 'The measured figure carries {pct} % of the estimate, the formula the rest.',
    nSpan: 'Days covered', nWeigh: 'Weigh-ins', nKcal: 'Days with calories', learnHow: 'How it’s measured',
    learnHowText: 'Energy balance over the last 28 days: maintenance = average logged intake − change in trend weight × the energy in a kilo of that change (fat and lean, after Forbes and Hall). The trend comes from a Kalman filter, which does not run behind during a cut the way a moving average does. The result is in your own logging units, so the formula only serves as a starting point and fades as your logs build up.',
    howText: 'Resting metabolism: an ensemble of published equations. Mifflin-St Jeor always; when your body fat is known and you lift 3+ times a week, 75 % comes from lean-mass equations built on athletes (Tinsley 2019, ten Haaf 2014, Cunningham 1980). Daily life: awake hours at your job’s MET level. Steps: walking cost from your height and speed (Ludlow & Weyand 2016, about 0.6 kcal per kg per km above rest), minus the steps of your workouts. Workouts: (MET − 1) × your own resting rate × hours, METs from the 2024 Adult Compendium; runs with a pace use 1 kcal per kg per km. After-burn: 5 % of moderate and hard sessions. Digestion: 10 % of intake. The band combines ±10 % on resting metabolism and ±25 % on activity. Once you log, your weight trend and intake measure maintenance directly (see “Learning your real maintenance”).'
  },
  phys: {
    leanShort: 'lean', measured: 'From photos: waist {w} {u}, neck {n} {u}{h}',
    m: { biaRenpho: 'Renpho scale (median of {n} readings)', biaRenphoCal: 'Renpho scale, corrected by your DEXA ({o} points; median of {n} readings)' },
    rp: { subqLead: 'The fat under the skin: the part that shows in the mirror. A manufacturer estimate; no independent validation exists.',
      caveat: 'Bioimpedance estimates. In a 12-week validation against DEXA, a foot-to-foot scale repeated itself within 2 % yet did not track the real change in body fat. Read its trend as a weight trend, and judge fat loss by tape, photos and DEXA. Forge uses the weight, and the body-fat figure as a rough estimate (±6 points) until a DEXA anchors it: then the scale’s fat mass is corrected by the DEXA and the band starts near ±1.7 points, widening mainly when your weight moves.' }
  },
  hs: {
    title: 'Healthspan', lead: 'Five markers that say more about the next thirty years than your weight does. Each stands alone: Forge never blends them into a “biological age”.',
    vo2: 'Aerobic fitness', vo2B: { low: 'Low for your age: the group with the highest risk', below: 'Below average for your age', above: 'Above average for your age', high: 'High for your age', elite: 'Elite for your age (top 2.3 %)' }, addArena: 'Log a VO₂max or a 5 km',
    grip: 'Grip strength', gripB: { ok: 'Strong enough (T-score {t})', low: 'On the low side (T-score {t})', weak: 'Weak grip (T-score {t})' }, add: 'Add a check',
    stance: 'One-leg stance', stanceB: { ok: 'Held 10 seconds', low: 'Under 10 seconds: train your balance' }, stanceIn: 'One-leg stance: seconds held, 10 at most',
    whtr: 'Waist ÷ height', whtrB: { ok: 'Under 0.5: healthy', mid: '0.5–0.6: raised risk', high: 'Over 0.6: high risk' }, addTape: 'Add tape measurements',
    rhr: 'Resting heart rate', rhrB: 'bpm, mean of {n} days', rhrNone: 'Comes with the Apple Health import',
    last: 'Grip and balance checked on {d}.', check: 'Healthspan check', why: 'Why these five',
    evidence: [
      'Aerobic fitness: among 122,007 adults followed for 1.1 million person-years, the least fit had five times the mortality hazard of the fittest (5.04). In the same cohort coronary artery disease made a much smaller difference (1.29). Mandsager 2018.',
      'Grip strength peaks around age 30 at a median of 51 kg in men and 31 kg in women (best of all tries, 12 British studies). Forge shows your T-score against that peak; below −2.5 (27 kg for men, 16 kg for women) counts as weak grip. Dodds 2014.',
      'One-leg stance: of 1,702 adults aged 51 to 75, those who could not hold 10 seconds had 1.84 times the mortality hazard over a median of 7 years (17.5 % died, against 4.6 %). It was studied in that age group only; before 50 treat it as a balance check, not a forecast. Araujo 2022.',
      'Waist ÷ height under 0.5 is the simplest screen for the abdominal fat that matters to health.',
      'Resting heart rate is shown as a trend. A drop over months usually means better aerobic fitness; a jump of 5–10 beats over a few days often means illness or short recovery.'
    ],
    gripHow: 'Hand dynamometer, elbow bent at 90°, best of three tries with each hand. Many gyms and physiotherapists have one.',
    stanceHow: 'Barefoot, on one leg, the free foot resting against the back of the standing calf, arms at your sides, eyes ahead. Up to three tries per leg; enter the best.'
  },
  arena: {
    howScores: 'How the scores work', peakShort: 'Your ceiling: the two best domains.', balanceShort: 'Every domain counts; a weak one drags it down.',
    badEntry: 'Enter a result first.',
    tips: {
      grip: ['Heavy holds twice a week: dead hangs, farmer carries, plate pinches or thick-bar holds, 3–4 sets of 20–40 s.', 'Use the same dynamometer and position each time, and log the reading so progress is real.'],
      ljump: ['Horizontal jumps twice a week: 3–5 sets of 3 broad jumps or bounds, full rest, stick every landing.', 'Hip power drives distance: hip thrusts, Romanian deadlifts and kettlebell swings alongside your squat.', 'Technique is worth 10–20 cm: big arm swing, take off at about 30–40°, reach the heels forward on landing.'],
      wb6: ['Sprint fresh: 4–6 all-out efforts of 6 s with 3 min of rest, once or twice a week.', 'Keep the same air and magnet settings every test, or results do not compare.', 'Heavy leg strength (squat, deadlift) raises the ceiling; the short sprints teach you to use it.'],
      curve: ['Sprint fresh, once or twice a week: 4–6 all-out efforts of 6–8 s with 3 minutes of walking between them.', 'Drive the knees and push the belt back under your hips; leaning back or holding the handrails slows the belt.', 'Strength (squat, hip thrust) and jumps raise the ceiling; a winter of Curve sprints carries over to the track in spring.'],
      mbthrow: ['Explosive pressing once or twice a week: 4–5 sets of 3–5 medicine-ball chest passes or clap push-ups, full rest.', 'A stronger bench press raises the ceiling; throws with a lighter ball train the speed.', 'Always test with the same ball weight and the same wall.'],
      wattbike: ['Same air and magnet settings every time, written down, so efforts compare.', 'Pacing: settle at target watts after a hard first 10 s, hold, then empty the tank over the last 20 s.', 'Intervals: 6 × 40 s hard / 2 min easy; one longer steady ride a week builds the base.']
    },
    avgW: 'Average power (W)', dur: 'Effort length (m:ss)', wbFor: 'for {t}', wbDid: '{w} W for {t}',
    wbHow: 'Ride all-out for about 1:30–2:00 and enter the average watts and the time from the Wattbike screen. Ignore its distance.',
    wbEq: 'Ranked as {w} W held for {t} ({wkg} W/kg).',
    wbFar: 'Ranked as {w} W held for {t}. Your effort was much shorter or longer than that, so this is a rough estimate. Next time, ride for about {t}.',
    wbStd: 'Each level is the power to hold for the time shown. Wattbike publishes no ranking of its users, so Forge compares your watts with Concept2 BikeErg 1,000 m results, the closest machine with a public ranking. Watts mean the same on both: a Wattbike reads within about 2 % of a calibration rig.',
    ev: { bike1000: 'Wattbike max effort', sljump: 'Standing long jump', wb6: 'Wattbike 6-second peak power', mbthrow: 'Seated medicine-ball throw', curve: 'Woodway Curve peak speed' },
    dist: 'Distance jumped', distM: 'Distance thrown (m)', peakW: 'Peak power (W)', peakSpd: 'Peak speed', curveEq: '{ms} m/s at the peak · a flying 30 m in {s} s at that speed', curveRank: '{ms} m/s on the belt ≈ a 60 m in {t} s on the track: {l}. Estimated from peak speed, counts half in Speed.', curveEq60: '≈ 60 m in {t} s', wb6Rank: '{wkg} W/kg ≈ a BikeErg 1,000 m in {t} ({w} W). Estimated from 6-second peak power, counts half in Explosive power.', wb6Eq: '≈ BikeErg 1,000 m in {t} ({w} W)', wb6Std: 'Ranked through an equivalent BikeErg 1,000 m. Power falls as an effort gets longer: Forge moves your 6-second peak along P ∝ t^−0.32 to the length of a 1,000 m and ranks those watts against people who rank a BikeErg 1,000 m on Concept2. Watts mean the same on both machines. An estimate, so it counts half in your Explosive power score; people built for sprinting rank a little high, endurance riders a little low.', curveStd: 'Ranked through an equivalent 60 m. A curved belt reads lower than a track: Forge takes it at {r} % of your top speed on the ground, then adds 1.35 s for the start and acceleration of a 60 m. An estimate, so it counts half in your Speed score. Test as described under the Log button: peak speed from the console, after a full warm-up.', ball: 'Ball', ballN: '{kg} kg ball', best: 'best',
    tracked: 'Tracked, not ranked', trackNone: 'No result yet · tracked, not ranked', trackUp: '{d} on your previous best',
    trackWhy: 'Nobody has measured this test in the general adult population, so Forge shows your progress and gives no tier. It does not count in the scores.',
    protocol: 'How to test', improveTrack: 'How to improve it',
    vsLow: 'Top {p} % of {sex} your age (thin reference: one Spanish study, counts half)',
    lowStd: 'These levels rest on one study of 410 Spanish adults that reports averages only, so the percentiles are modelled. This event counts half as much as the vertical jump in your Explosive power score.',
    sayers: 'About {w} W peak leg power ({wkg} W/kg) by the Sayers formula, give or take {se} W.',
    how: {
      grip: 'Hand dynamometer (Jamar or similar), seated, elbow bent at 90°, wrist straight. Squeeze as hard as you can for about 3 seconds. Three tries with each hand, a minute apart; enter the best of all six, as in the reference studies.',
      sljump: 'Toes behind a line, feet shoulder-width. Swing the arms, jump forward off both feet and land on both. Measure from the line to the back of the nearest heel. Two practice jumps, then the best of three. A fall backwards does not count.',
      wb6: 'Warm up 10 minutes with two or three short sprints. Use the Wattbike 6-second peak power test, seated, following the instructions on its screen, with the air and magnet settings the bike suggests for your weight. Enter the peak watts. Best of two, three minutes apart.',
      curve: 'Warm up 10 minutes: easy running on the belt, then three build-ups to fast. Start from a split stance at the back of the curve, hands free, and sprint all-out for 6–8 seconds, staying high on the curve. Walk 3 minutes and repeat: two or three sprints. Enter the peak speed the console shows (the highest speed of the sprint), not the average.',
      mbthrow: 'Sit on the floor with your back, shoulders and head against a wall, legs straight. Hold the ball at your chest and push it away as far as you can with both hands, back staying on the wall. Measure from the wall to where the ball first lands. Best of three. Usual balls: 4 kg for men, 3 kg for women.'
    },
    note: { thin: 'Thin reference data: counts half in the domain score.', wattbike: 'counted as {w} over {t}', wattbikeFar: 'effort length far from the ranked duration: rough estimate' }, implausible: 'That would beat the world record. Check the entry: minutes and seconds, kg and lb.',
    radarAlt: 'Domain scores: {s}.', bosses: 'Closest level-ups', bossesLead: 'The next tier or level that takes the smallest improvement.', bossGap: 'now {now}, {p} % to go',
    ffa: '{l} on the French federation’s grid. {pts} combined-events points.', ffaAge: '{l} on the French federation’s grid: worth {o} at open age (age factor × {k}). {pts} combined-events points.', ffaBelow: 'Below D7', retest: 'over a year old',
    glTitle: 'Powerlifting score', glTotal: 'Total {tot} at {bw}: {pts} IPF GL points', glBench: 'Bench alone: {pts} GL points',
    glText: 'The federation’s formula removes the bodyweight advantage, so lifters of any size and either sex compare on one scale (around 100 is world class). From your estimated maxes; age class {c}.',
    ageClass: { subjunior: 'Sub-junior', junior: 'Junior', open: 'Open', m1: 'Masters 1 (40–49)', m2: 'Masters 2 (50–59)', m3: 'Masters 3 (60–69)', m4: 'Masters 4 (70+)' },
    ladderNote: 'The percent bands are among people who do the event. Sprints use the French federation’s levels instead, because no population data exist for sprint times.', ageN: 'age {a}', ffaStd: 'Times shown for your age (WMA factor × {k})',
    peakText: 'Your two best domains, averaged: your ceiling.',
    overallNote: 'Overall levels use the same ladder as single records, applied to the score. Scores are averaged on the bell-curve scale, where going from 95 to 99 counts for more than going from 50 to 54.'
  },
  tier: { ffa: ['Slower than D7', 'D7 to D5 (département)', 'D4 to D1 (département)', 'R6 to R1 (regional)', 'IR4 to IR1 (inter-regional)', 'N4 to N1 (national)', 'IB (international B)', 'IA (international A)'] },
  duel: {
    title: 'Duels', lead: 'Compare with a partner or a friend. Every score is already relative to each person’s own sex and age group, so a duel between any two people is fair.',
    you: 'You', score: 'You {a} – {b}', noCommon: 'No domain in common yet', gl: 'Powerlifting (GL points)', asOf: 'Their scores as of {d}.', fair: 'A domain counts when both of you have a score; within one point is a draw.',
    remove: 'Remove this rival', share: 'Share my duel code', add: 'Add a rival’s code',
    shareLead: 'This code holds your first name and your scores from 0 to 100. No weight, no body fat, no raw results. Send it however you like; Forge sends nothing itself.',
    code: 'Duel code', copy: 'Copy', send: 'Send', copied: 'Code copied', msg: '{n} challenges you in Forge. Paste this under Arena → Duels:', addLead: 'Paste the code your rival sent you.', bad: 'This is not a Forge duel code.', added: '{n} added'
  },
  ck: {
    title: 'Recovery check-in', lead: 'Over the last four weeks, which of these have been true? Signs like these matter more than any calorie figure.',
    q: { tired: 'Tired most days, even after a normal night', ill: 'Ill or injured more often than usual', libido_m: 'Clearly lower sex drive, or fewer morning erections', libido_f: 'Clearly lower sex drive', mood: 'Irritable, low or unusually cold', perf: 'Training performance falling for more than two weeks', cycle: 'Periods lighter, irregular or missing' },
    save: 'Check', none: 'No warning signs. Check again in two weeks while you are in a deficit.', one: 'One sign. Sleep and stress can explain it: check again in a week, and do not lower your calories in the meantime.',
    two: 'Two or more signs during a deficit point to too little energy for your training. Move to maintenance for at least two weeks. If they persist, or your periods have stopped, see a doctor, ideally in sports medicine.', src: 'Signs taken from the'
  },
  lvl: { kicker: 'New tier in {ev}', from: 'Up from {a}.', first: 'Your first ranked record here.', ok: 'Onwards' },
  new: {
    title: 'What changed in this version', lead: 'Arena now measures athleticism more honestly.',
    items: [
      ['One event per movement family', 'Bench and overhead press, three rowing distances or three sprints are one quality measured several times. Each domain now counts its best event per family, so Balance rewards range, not repetition.'],
      ['Two reference populations', 'Each domain says who it compares you with. Switch between people who train the event and all adults: both scores are now on the same footing.'],
      ['Current form and re-test flags', 'The headline scores use your last 180 days; your best ever stays alongside. Speed, explosive and power events ask for a re-test after six months, the rest after a year. The old two-year decay is gone.'],
      ['Confidence and noise', 'Record how you tested (timing, wind, surface, attempts, rested). Shakier records weigh less, and each new result tells you whether it beats measurement noise or not.'],
      ['Quarterly test battery', 'Jumps, 10 and 30 m, 505, trap bar or mid-thigh pull, pull-ups and a 2 km row in one session under recorded conditions, compared with the last one.'],
      ['New events and screens', 'Flying 10 m and 2 km row are ranked. 10 m, 30 m, 505, drop jump, Yo-Yo, trap bar and mid-thigh pull are tracked. Nordic hamstring, single-leg hop, ankle and hip mobility are injury screens, never scored. With a DEXA, strength and jump power are shown per kg of lean mass.'],
    ]
  },
  set: {
    calm: 'Calm mode: hide calorie numbers on Today', calmHint: 'Keeps the trend, protein and habits, and drops the calorie quest. Worth switching on whenever tracking starts to feel heavy.',
    syncYes: 'Synced', syncYesList: 'Profile, daily entries (weight, body composition, calories, macros, fibre, sugar, saturated fat, sodium, potassium, calcium, iron, vitamin C, steps, heart rate), Renpho readings, plan, records, tape and scan values, healthspan checks, rival scores. From Foundations: fibre target, vegetable portions and plants, digestion scores and symptoms, supplements and whether you took them, blood-test dates and any values you type, and your notes.', syncNo: 'Never synced', syncNoList: 'Photos. They stay on this device.',
    syncConsent: 'I agree to store this health data in my own account. European data-protection law treats health data as sensitive, so it needs a clear yes.',
    syncDelete: 'To erase the synced copy as well, use “Delete everything” below and choose “everywhere”.', syncOn: 'Signed in as {e}',
    wipeConfirm: 'Delete all Forge data on this device? If you sign in again later, your synced data comes back.',
    wipeT: 'Delete everything', wipeLead: 'You are signed in, so choose how far this goes.', wipeDevice: 'This device only', wipeDeviceH: 'Signs you out and clears this device. Your account keeps its copy.', wipeAll: 'Everywhere', wipeAllH: 'Clears this device and your account. Your other devices empty at their next sync. Download a backup first if in doubt.',
    hPasteBox: 'Paste the text by hand', hPasteBoxLead: 'Run the Shortcut, then press and hold in the box and choose Paste.', hImport: 'Import', hClipBlocked: 'The clipboard could not be read. Paste the text here instead.', hNotForge: 'That is not the text the Forge Shortcut produces. Run the Shortcut again, then paste.',
    hOffer: 'Update your profile from Apple Health?', hUse: 'Use the ticked values',
    hApplySteps: 'Step average: {v} a day over 4 weeks (now {o})', hApplyWorkouts: 'Training sessions: the {n} activities of the last 4 weeks', hApplyVo2: 'Arena: the Watch’s VO₂max ({v})', hApplySpeed: 'Walking speed: {v} km/h, measured by your iPhone', hApplyStride: 'Step length: {v} cm, measured by your iPhone (height formula: {o} cm)',
    guideSteps: [
      'Open Shortcuts, tap +, and name the shortcut “Forge sync”.',
      'Add “Find Health Samples”. Set Type: Step Count. Start Date: is in the last 35 days. Group by: Day. Fill Missing: off. Sort by: Start Date, Oldest First.',
      'Add the same action for Dietary Energy, Protein, Carbohydrates and Total Fat, each with Group by: Day and Fill Missing off.',
      'Optional, for Foundations: add it again for Fiber, Sugar (or Dietary Sugar), Saturated Fat, Sodium, Potassium, Calcium, Iron and Vitamin C, each with Group by: Day and Fill Missing off. Where the action offers a Unit, choose g for Fiber, Sugar and Saturated Fat, and mg for the others. You can start with Fiber alone.',
      'Add it again for Weight (Unit: kg) and Body Fat Percentage, with no grouping, and for Resting Heart Rate with Group by: Day.',
      'Add a “Text” action. Type FORGE1 on the first line. Then, for each search, add two lines: a label, then the variable. Labels: @steps @kcal @protein @carbs @fat @weight @bf @rhr, and for the optional ones @fiber @sugar @satfat @sodium @potassium @calcium @iron @vitaminc. If a mineral comes out in grams, write that after its label, for example @sodium g. Under each label insert the search’s variable twice: first tap it and choose Start Date (Date Format: ISO 8601), then on the next line the same variable with Value. Example:\n@steps\n[Health Samples · Start Date]\n[Health Samples · Value]',
      'Add “Copy to Clipboard” (input: Text).',
      'Run it once with the iPhone unlocked (Health data is encrypted while it is locked) and allow Health access. Then open Forge from its Home Screen icon and tap “Paste from Shortcut” on Today.',
      'Optional: add the Shortcuts widget, so the sync is one tap.'
    ],
    guideNote: 'I could not test these steps on an iPhone. If the paste button reports a problem, use “Paste the text by hand”; if a menu is named differently on your iOS version, the full Health export always works.'
  }
};
const FR2 = {
  common: { gotIt: 'Compris' },
  shell: { update: 'Une nouvelle version de Forge est prête.', reload: 'Recharger', saveFail: 'Cet appareil a refusé d’enregistrer. Libère de l’espace, puis télécharge une sauvegarde dans Réglages.' },
  today: {
    installT: 'Mets Forge sur ton écran d’accueil', install: 'Bouton Partager → Sur l’écran d’accueil. L’app de l’écran d’accueil garde ses données à part de Safari : configure-la là, en te connectant dans Réglages pour récupérer tes données, ou en restaurant une sauvegarde.',
    calm: 'Mode serein activé : les calories sont masquées ici. Ta tendance et tes habitudes portent le plan.', trendAlt: 'Poids tendance sur les {n} dernières pesées : de {a} à {b} {u}.', trendNote: 'Les points sont tes pesées, la ligne ta tendance : elle filtre l’eau et colle à ton poids réel.', openArena: 'Ouvrir l’Arène'
  },
  quest: {
    title: 'Cette semaine', lead: 'Encore {d} jours. Trois habitudes qui rendent chaque chiffre de Forge plus juste.', lead1: 'Dernier jour de la semaine.',
    weigh: 'Te peser 4 matins', fuel: 'Saisir tes calories 6 jours', move: 'Atteindre {n} pas 5 jours', done: 'Fait', prog: '{n} sur {g}', side: 'Quête annexe',
    boss: '{ev} : {v} te fait passer {to}', retest: 'Refais ton test {ev} : le record date de {d}', tape: 'Prends tes mesures au mètre ruban de la semaine', vitals: 'Fais un bilan longévité : poigne et équilibre, trois minutes', photo: 'Bilan photo : un mois depuis le dernier'
  },
  review: {
    title: 'Ta semaine', trend: 'Poids tendance', plan: 'plan {v}', noPlan: 'pas de plan', intake: 'Apport moyen', target: 'objectif {v}, {n} jours saisis', days: '{n} jours saisis', steps: 'Pas par jour', assumed: 'Forge suppose {v}',
    winL: 'Réussite', adjL: 'La semaine prochaine', useSteps: 'Utiliser {s} pas',
    win: { onPace: 'Ton poids a bougé de {d} pour un plan de {e} : pile dans le rythme.', logging: 'Calories saisies presque tous les jours. C’est ce qui permet à Forge de mesurer ta maintenance au lieu de la deviner.', steps: '{s} pas par jour, au-dessus des {a} sur lesquels ton plan compte.', weighins: 'Cinq pesées ou plus : ta courbe de tendance est solide.', protein: 'Protéines dans l’objectif.', showedUp: 'Tu as saisi. La régularité bat la précision.' },
    adj: {
      steady: 'Rien à changer. Garde le même rythme.', start: 'Enregistre une pesée pour lancer la semaine.',
      weighMore: 'Moins de trois pesées. Vise quatre matins pour que la tendance distingue l’eau du vrai changement.',
      logMore: 'Calories sur moins de cinq jours. La maintenance mesurée se met en pause jusqu’à ce que tu saisisses la plupart des jours.',
      tooFast: 'Tu as perdu {d} pour un plan de {e}. Si ça se confirme une deuxième semaine, ajoute 100 à 150 kcal : perdre plus vite coûte du muscle.',
      overTarget: 'Apport moyen de {i} pour un objectif de {tg}. Resserre, ou relève l’objectif et accepte un rythme plus lent : les deux se défendent.',
      underTarget: 'Apport moyen de {i}, nettement sous ton objectif de {tg}. Mange jusqu’à l’objectif : un déficit plus gros n’accélère pas longtemps la perte de gras.',
      stepsLow: '{s} pas par jour contre les {a} que Forge suppose. Ta maintenance est surestimée d’environ {k} kcal.',
      stepsHigh: '{s} pas par jour contre les {a} que Forge suppose. Ta maintenance est environ {k} kcal plus haute qu’affiché.',
      patience: 'Ton poids a bougé de {d} pour un plan de {e}. Une semaine prouve peu, l’eau seule fait varier d’un kilo ou deux. Ne change rien tant que la semaine prochaine ne dit pas la même chose.'
    }
  },
  season: {
    label: 'Saison {n}, semaine {w} sur {m}', title: 'Saison {n}', lead: 'Forge avance par saisons de 12 semaines. Un nouveau départ chaque trimestre garde un long projet vivant : sur 16 essais, les mécaniques de jeu ont agi environ trois fois plus pendant un programme que des mois après sa fin (Mazeas 2022).',
    pips: 'Une barre par semaine, remplie par les habitudes tenues.', this: 'Cette saison', prev: 'Saison {n}', live: 'semaine {w} sur {m}',
    quests: 'Habitudes hebdo tenues', days: 'Jours avec une saisie', weigh: 'Pesées', weight: 'Poids tendance', records: 'Records enregistrés', recordsV: '{n} sur {e} épreuves', best: 'Plus haut palier atteint :'
  },
  fuel: {
    slow: 'lente', appliedToast: 'Plan appliqué', fine: 'Affiner : escaliers, longueur de pas, vitesse de marche',
    stride: 'Longueur de pas', strideHint: 'Laisse vide pour utiliser ta taille. Ton iPhone la mesure (Santé → Mobilité → Longueur de pas), ou fais 20 pas, mesure la distance et divise par 20.',
    src: { predicted: 'Estimé d’après ton profil', blended: 'Mesuré d’après tes saisies, en partant de la formule', blendedShort: 'mesuré d’après tes saisies' },
    stepsDetail: '{steps} pas → {km} km à {c} kcal par kg et par km ({v} km/h)',
    walkSpeed: 'Vitesse de marche', walkSpeedHint: 'Laisse vide pour 4,5 km/h. Ton iPhone la mesure (Santé → Parcourir → Mobilité → Vitesse de marche) et l’import Santé la remplit.',
    eaRange: 'kcal par kg de masse maigre après l’entraînement (probablement {lo}–{hi}).', eaHow: 'Calculée depuis ta cible, pas ta maintenance : {k} kcal de cible − {x} kcal d’entraînement par jour, ÷ {f} kg de masse maigre. Plus tu t’entraînes, plus l’entraînement consomme de la cible.',
    eaL: { ok: 'Assez pour t’entraîner, récupérer et garder tes hormones stables.', amber_m: 'Réduite. Acceptable pour une sèche planifiée de quelques semaines. Chez l’homme les problèmes commencent en général plus bas, et les symptômes comptent plus que le chiffre.', amber_f: 'Basse. Sous 30, le cycle, les os et la récupération d’une femme sont exposés si ça dure : garde la sèche courte et surveille les symptômes.', amber_null: 'Réduite : garde la sèche courte et surveille les symptômes.', red: 'Trop basse. Forge n’applique pas de plan sous 25.' },
    checkin: 'Bilan récupération (30 secondes)', checkinFlag: 'Ton bilan du {d} a relevé {n} signe(s).',
    flags: { eaAmber: 'Disponibilité énergétique sous 30. Choisis un rythme plus lent ou prévois une pause à la maintenance toutes les 6 à 12 semaines, et fais le bilan récupération toutes les deux semaines.' },
    projAlt: 'Poids projeté sur 16 semaines : de {a} à environ {b} {u} (probablement {lo}–{hi}).',
    whatif: 'Et si…', goal: 'Poids visé', eta: '{g} : vers le {d} avec ce plan (entre le {lo} et le {hi}).', etaOpen: 'bien plus tard', etaNo: 'Ce plan ne va pas vers ce poids.',
    wiSteps: 'Marcher plus ou moins chaque jour', wiHint: 'Bouge le curseur pour voir ce que vaut un changement de pas quotidiens.',
    wiMore: '{s} pas de plus par jour ≈ {k} kcal de maintenance en plus : environ {w} {u} de gras perdu en plus par semaine à apport égal, ou {k} kcal de nourriture en plus au même rythme.',
    wiLess: '{s} pas de moins par jour ≈ {k} kcal de maintenance en moins : environ {w} {u} de gras perdu en moins par semaine à apport égal.',
    learnLead: 'Les formules se trompent de ±10 % pour un tiers des gens. Ta tendance de poids et tes calories saisies mesurent ta maintenance directement.',
    lMeasured: 'Mesuré', lFormula: 'Formule', lRatio: 'Ratio de saisie', lRatioS: 'mesuré ÷ formule',
    learnOk: '{a} – {b} : tu as saisi {i} kcal par jour sur {k} jours pendant que ta tendance bougeait de {slope} par semaine.', learnCalc: 'Calcul : {i} kcal mangées par jour {sg} {d} kcal par jour venant de l’évolution du poids ({s} par semaine × {e} kcal par kg ÷ 7) = {v} kcal de maintenance.',
    ratioOk: 'Tes saisies et la formule s’accordent à {p} % près. Bon signe pour les deux.',
    ratioLow: 'Le mesuré est {p} % sous la formule. La cause habituelle est la saisie, pas un métabolisme lent : les journaux alimentaires sont 0 à 20 % sous l’apport réel, même chez des adultes minces et soigneux. Ça ne fausse pas ton plan, car les objectifs sont fixés dans les mêmes « calories saisies » que tu continueras à saisir.',
    ratioHigh: 'Le mesuré est {p} % au-dessus de la formule : tu dépenses plus que prévu, ou tu saisis large. Les objectifs suivent le chiffre mesuré.',
    partial: '{n} jour(s) à moins de la moitié de ton apport habituel ont été considérés comme incomplets et écartés.',
    water: { trimmed: 'Ton plan a changé le {d}. Les 10 premiers jours après un changement sont surtout de l’eau et du glycogène : ils sont écartés.', recent: 'Ton plan a changé le {d}. Les premières variations sont surtout de l’eau : la fourchette est plus large pour l’instant.' },
    learnWeight: 'Le chiffre mesuré porte {pct} % de l’estimation, la formule le reste.',
    nSpan: 'Jours couverts', nWeigh: 'Pesées', nKcal: 'Jours avec calories', learnHow: 'Comment c’est mesuré',
    learnHowText: 'Bilan d’énergie sur les 28 derniers jours : maintenance = apport moyen saisi − variation du poids tendance × l’énergie d’un kilo de cette variation (gras et maigre, d’après Forbes et Hall). La tendance vient d’un filtre de Kalman, qui ne prend pas de retard pendant une sèche comme le fait une moyenne mobile. Le résultat est dans tes propres unités de saisie : la formule ne sert que de point de départ et s’efface à mesure que tes saisies s’accumulent.',
    howText: 'Métabolisme de repos : un ensemble d’équations publiées. Mifflin-St Jeor toujours ; quand ta masse grasse est connue et que tu fais de la musculation 3 fois par semaine ou plus, 75 % vient d’équations de masse maigre construites sur des sportifs (Tinsley 2019, ten Haaf 2014, Cunningham 1980). Vie quotidienne : heures d’éveil au niveau MET de ton travail. Pas : coût de la marche selon ta taille et ta vitesse (Ludlow et Weyand 2016, environ 0,6 kcal par kg et par km au-dessus du repos), moins les pas de tes séances. Séances : (MET − 1) × ton propre métabolisme de repos × heures, MET du Compendium 2024 ; les courses avec allure utilisent 1 kcal par kg et par km. Post-combustion : 5 % des séances modérées et intenses. Digestion : 10 % des apports. La fourchette combine ±10 % sur le métabolisme de repos et ±25 % sur l’activité. Dès que tu saisis, ta tendance de poids et tes apports mesurent la maintenance directement (voir « Apprendre ta vraie maintenance »).'
  },
  phys: {
    leanShort: 'maigre', measured: 'D’après les photos : taille {w} {u}, cou {n} {u}{h}',
    m: { biaRenpho: 'Balance Renpho (médiane de {n} mesures)', biaRenphoCal: 'Balance Renpho, corrigée par ton DEXA ({o} points ; médiane de {n} mesures)' },
    rp: { subqLead: 'La graisse sous la peau : celle qui se voit dans le miroir. Une estimation du fabricant ; aucune validation indépendante n’existe.',
      caveat: 'Estimations par impédance. Dans une validation de 12 semaines face au DEXA, une balance pieds-pieds se répétait à 2 % près sans suivre pour autant la vraie variation de masse grasse. Lis sa tendance comme une tendance de poids, et juge la perte de gras au mètre ruban, aux photos et au DEXA. Forge utilise le poids, et la masse grasse comme estimation grossière (±6 points) jusqu’à ce qu’un DEXA l’ancre : la masse grasse de la balance est alors corrigée par le DEXA et la fourchette part d’environ ±1,7 point, puis s’élargit surtout quand ton poids bouge.' }
  },
  hs: {
    title: 'Longévité', lead: 'Cinq repères qui en disent plus sur tes trente prochaines années que ton poids. Chacun se lit seul : Forge ne les fond jamais en un « âge biologique ».',
    vo2: 'Forme aérobie', vo2B: { low: 'Basse pour ton âge : le groupe le plus à risque', below: 'Sous la moyenne de ton âge', above: 'Au-dessus de la moyenne de ton âge', high: 'Élevée pour ton âge', elite: 'Élite pour ton âge (top 2,3 %)' }, addArena: 'Enregistre une VO₂max ou un 5 km',
    grip: 'Force de poigne', gripB: { ok: 'Assez forte (T-score {t})', low: 'Plutôt basse (T-score {t})', weak: 'Poigne faible (T-score {t})' }, add: 'Ajouter un bilan',
    stance: 'Équilibre sur un pied', stanceB: { ok: '10 secondes tenues', low: 'Moins de 10 secondes : travaille ton équilibre' }, stanceIn: 'Équilibre sur un pied : secondes tenues, 10 au plus',
    whtr: 'Tour de taille ÷ taille', whtrB: { ok: 'Sous 0,5 : sain', mid: '0,5–0,6 : risque accru', high: 'Au-dessus de 0,6 : risque élevé' }, addTape: 'Ajoute tes mesures au mètre ruban',
    rhr: 'Fréquence cardiaque au repos', rhrB: 'bpm, moyenne de {n} jours', rhrNone: 'Arrive avec l’import Apple Santé',
    last: 'Poigne et équilibre mesurés le {d}.', check: 'Bilan longévité', why: 'Pourquoi ces cinq-là',
    evidence: [
      'Forme aérobie : chez 122 007 adultes suivis pendant 1,1 million d’années-personnes, les moins en forme avaient un risque de décès cinq fois plus élevé que les plus en forme (5,04). Dans la même cohorte, la maladie coronarienne pesait bien moins (1,29). Mandsager 2018.',
      'La force de poigne culmine vers 30 ans, à une médiane de 51 kg chez l’homme et 31 kg chez la femme (meilleur de tous les essais, 12 études britanniques). Forge affiche ton T-score par rapport à ce pic ; sous −2,5 (27 kg pour un homme, 16 kg pour une femme), on parle de poigne faible. Dodds 2014.',
      'Équilibre sur un pied : sur 1 702 adultes de 51 à 75 ans, ceux qui ne tenaient pas 10 secondes avaient un risque de décès 1,84 fois plus élevé sur un suivi médian de 7 ans (17,5 % de décès contre 4,6 %). Étudié dans cette tranche d’âge seulement ; avant 50 ans, c’est un test d’équilibre, pas une prévision. Araujo 2022.',
      'Un tour de taille ÷ taille sous 0,5 est le repère le plus simple pour la graisse abdominale qui compte pour la santé.',
      'La fréquence cardiaque au repos se lit en tendance. Une baisse sur des mois signale en général une meilleure forme aérobie ; un saut de 5 à 10 battements sur quelques jours, souvent une maladie ou une récupération trop courte.'
    ],
    gripHow: 'Dynamomètre à main, coude plié à 90°, meilleur de trois essais par main. Beaucoup de salles et de kinés en ont un.',
    stanceHow: 'Pieds nus, sur une jambe, le pied libre posé contre l’arrière du mollet d’appui, bras le long du corps, regard droit devant. Jusqu’à trois essais par jambe ; saisis le meilleur.'
  },
  arena: {
    howScores: 'Comment marchent les scores', peakShort: 'Ton plafond : tes deux meilleurs domaines.', balanceShort: 'Chaque domaine compte ; un point faible le tire vers le bas.',
    badEntry: 'Saisis d’abord un résultat.',
    tips: {
      grip: ['Prises lourdes deux fois par semaine : suspensions, marche du fermier, pincées de disques ou barre épaisse, 3–4 séries de 20–40 s.', 'Même dynamomètre et même position à chaque fois, et note la valeur pour que les progrès soient réels.'],
      ljump: ['Sauts horizontaux deux fois par semaine : 3 à 5 séries de 3 sauts en longueur ou foulées bondissantes, repos complet, réception stable à chaque fois.', 'La puissance des hanches fait la distance : hip thrusts, soulevés de terre roumains et swings de kettlebell en plus du squat.', 'La technique vaut 10 à 20 cm : grand balancier des bras, décollage à environ 30–40°, talons projetés vers l’avant à la réception.'],
      wb6: ['Sprinte frais : 4 à 6 efforts maximaux de 6 s avec 3 min de repos, une ou deux fois par semaine.', 'Garde les mêmes réglages d’air et d’aimant à chaque test, sinon les résultats ne se comparent pas.', 'La force des jambes (squat, soulevé de terre) relève le plafond ; les sprints courts apprennent à s’en servir.'],
      curve: ['Sprinte frais, une ou deux fois par semaine : 4 à 6 efforts maximaux de 6 à 8 s avec 3 minutes de marche entre eux.', 'Monte les genoux et pousse le tapis sous tes hanches ; te pencher en arrière ou tenir les poignées freine le tapis.', 'La force (squat, hip thrust) et les sauts relèvent le plafond ; un hiver de sprints sur Curve se retrouve sur la piste au printemps.'],
      mbthrow: ['Poussées explosives une ou deux fois par semaine : 4 à 5 séries de 3 à 5 passes de médecine-ball ou pompes claquées, repos complet.', 'Un développé couché plus fort relève le plafond ; les lancers avec un ballon plus léger entraînent la vitesse.', 'Teste toujours avec le même ballon et le même mur.'],
      wattbike: ['Mêmes réglages air et aimant à chaque fois, notés, pour comparer les efforts.', 'Allure : cale-toi sur tes watts cibles après 10 s fortes, tiens, puis vide-toi sur les 20 dernières secondes.', 'Intervalles : 6 × 40 s fort / 2 min facile ; une sortie longue et régulière par semaine construit la base.']
    },
    avgW: 'Puissance moyenne (W)', dur: 'Durée de l’effort (m:ss)', wbFor: 'pendant {t}', wbDid: '{w} W pendant {t}',
    wbHow: 'Roule à fond environ 1:30–2:00 et saisis les watts moyens et la durée affichés par le Wattbike. Ignore sa distance.',
    wbEq: 'Classé comme {w} W tenus {t} ({wkg} W/kg).',
    wbFar: 'Classé comme {w} W tenus {t}. Ton effort était bien plus court ou plus long que ça, donc c’est une estimation grossière. La prochaine fois, roule environ {t}.',
    wbStd: 'Chaque niveau est la puissance à tenir pendant la durée indiquée. Wattbike ne publie aucun classement de ses utilisateurs : Forge compare tes watts aux résultats Concept2 BikeErg sur 1 000 m, la machine la plus proche avec un classement public. Les watts ont le même sens sur les deux : un Wattbike mesure à environ 2 % près d’un banc d’étalonnage.',
    ev: { bike1000: 'Wattbike effort max', sljump: 'Saut en longueur sans élan', wb6: 'Wattbike pic de puissance 6 s', mbthrow: 'Lancer de médecine-ball assis', curve: 'Woodway Curve vitesse de pointe' },
    dist: 'Distance sautée', distM: 'Distance lancée (m)', peakW: 'Puissance maximale (W)', peakSpd: 'Vitesse de pointe', curveEq: '{ms} m/s au pic · un 30 m lancé en {s} s à cette vitesse', curveRank: '{ms} m/s sur le tapis ≈ un 60 m en {t} s sur piste : {l}. Estimé depuis la vitesse de pointe, compte moitié en Vitesse.', curveEq60: '≈ 60 m en {t} s', wb6Rank: '{wkg} W/kg ≈ un 1 000 m BikeErg en {t} ({w} W). Estimé depuis le pic de puissance sur 6 secondes, compte moitié en Puissance explosive.', wb6Eq: '≈ 1 000 m BikeErg en {t} ({w} W)', wb6Std: 'Classé via un 1 000 m BikeErg équivalent. La puissance baisse quand l’effort s’allonge : Forge déplace ton pic sur 6 secondes le long de P ∝ t^−0,32 jusqu’à la durée d’un 1 000 m et classe ces watts face aux classés du 1 000 m BikeErg sur Concept2. Les watts ont le même sens sur les deux machines. C’est une estimation, donc elle compte moitié dans ton score de Puissance explosive ; les profils sprinteurs sont un peu avantagés, les profils endurants un peu pénalisés.', curveStd: 'Classé via un 60 m équivalent. Un tapis incurvé affiche moins qu’une piste : Forge le compte à {r} % de ta vitesse maximale au sol, puis ajoute 1,35 s pour le départ et l’accélération d’un 60 m. C’est une estimation, donc elle compte moitié dans ton score de Vitesse. Teste comme indiqué sous le bouton d’ajout : vitesse de pointe de la console, après un échauffement complet.', ball: 'Ballon', ballN: 'ballon de {kg} kg', best: 'record',
    tracked: 'Suivi, non classé', trackNone: 'Aucun résultat · suivi, non classé', trackUp: '{d} sur ton record précédent',
    trackWhy: 'Personne n’a mesuré ce test dans la population adulte générale : Forge montre ta progression, sans palier. Il ne compte pas dans les scores.',
    protocol: 'Comment tester', improveTrack: 'Comment progresser',
    vsLow: 'Top {p} % des {sex} de ton âge (référence mince : une étude espagnole, compte pour moitié)',
    lowStd: 'Ces niveaux reposent sur une seule étude de 410 adultes espagnols qui ne donne que des moyennes : les centiles sont modélisés. Cette épreuve compte moitié moins que la détente verticale dans ton score d’Explosivité.',
    sayers: 'Environ {w} W de puissance maximale des jambes ({wkg} W/kg) selon la formule de Sayers, à {se} W près.',
    how: {
      grip: 'Dynamomètre à main (Jamar ou équivalent), assis, coude fléchi à 90°, poignet droit. Serre le plus fort possible pendant environ 3 secondes. Trois essais par main, une minute d’écart ; indique le meilleur des six, comme dans les études de référence.',
      sljump: 'Orteils derrière une ligne, pieds à largeur d’épaules. Balance les bras, saute vers l’avant à deux pieds et réceptionne-toi à deux pieds. Mesure de la ligne à l’arrière du talon le plus proche. Deux sauts d’essai, puis le meilleur de trois. Une chute en arrière ne compte pas.',
      wb6: 'Échauffe-toi 10 minutes avec deux ou trois sprints courts. Utilise le test de pic de puissance 6 secondes du Wattbike, assis, en suivant les consignes à l’écran, avec les réglages d’air et d’aimant que le vélo propose pour ton poids. Saisis les watts maximaux. Meilleur de deux essais, à trois minutes d’intervalle.',
      curve: 'Échauffe-toi 10 minutes : course facile sur le tapis, puis trois accélérations progressives. Pars en fente à l’arrière de la courbe, mains libres, et sprinte à fond 6 à 8 secondes en restant haut dans la courbe. Marche 3 minutes et recommence : deux ou trois sprints. Entre la vitesse de pointe affichée par la console (la plus haute du sprint), pas la moyenne.',
      mbthrow: 'Assieds-toi au sol, dos, épaules et tête contre un mur, jambes tendues. Tiens le ballon contre la poitrine et pousse-le le plus loin possible à deux mains, le dos restant au mur. Mesure du mur au premier point de chute. Meilleur de trois. Ballons usuels : 4 kg pour les hommes, 3 kg pour les femmes.'
    },
    note: { thin: 'Référence mince : compte pour moitié dans le score du domaine.', wattbike: 'compté comme {w} sur {t}', wattbikeFar: 'durée loin de celle du classement : estimation grossière' }, implausible: 'Ça battrait le record du monde. Vérifie la saisie : minutes et secondes, kg et lb.',
    radarAlt: 'Scores par domaine : {s}.', bosses: 'Paliers les plus proches', bossesLead: 'Le prochain palier ou niveau qui demande le plus petit progrès.', bossGap: 'aujourd’hui {now}, encore {p} %',
    ffa: '{l} sur la grille de la fédération française. {pts} points d’épreuves combinées.', ffaAge: '{l} sur la grille de la fédération française : vaut {o} toutes catégories (coefficient d’âge × {k}). {pts} points d’épreuves combinées.', ffaBelow: 'Sous D7', retest: 'plus d’un an',
    glTitle: 'Score de force athlétique', glTotal: 'Total {tot} à {bw} : {pts} points IPF GL', glBench: 'Développé couché seul : {pts} points GL',
    glText: 'La formule de la fédération efface l’avantage du poids de corps : tous les gabarits et les deux sexes se comparent sur une seule échelle (autour de 100, c’est le niveau mondial). D’après tes max estimés ; catégorie d’âge {c}.',
    ageClass: { subjunior: 'Subjunior', junior: 'Junior', open: 'Open', m1: 'Master 1 (40–49)', m2: 'Master 2 (50–59)', m3: 'Master 3 (60–69)', m4: 'Master 4 (70+)' },
    ladderNote: 'Les tranches en pourcentage valent parmi les pratiquants de l’épreuve. Les sprints utilisent à la place les niveaux de la fédération française, faute de données de population sur les temps de sprint.', ageN: '{a} ans', ffaStd: 'Temps affichés pour ton âge (coefficient WMA × {k})',
    peakText: 'Tes deux meilleurs domaines, en moyenne : ton plafond.',
    overallNote: 'Les niveaux globaux utilisent la même échelle que les records, appliquée au score. Les scores sont moyennés sur l’échelle de la courbe en cloche, où passer de 95 à 99 pèse plus que passer de 50 à 54.'
  },
  tier: { ffa: ['Plus lent que D7', 'D7 à D5 (départemental)', 'D4 à D1 (départemental)', 'R6 à R1 (régional)', 'IR4 à IR1 (interrégional)', 'N4 à N1 (national)', 'IB (international B)', 'IA (international A)'] },
  duel: {
    title: 'Duels', lead: 'Compare-toi à ta moitié ou à un ami. Chaque score est déjà relatif au sexe et à la tranche d’âge de chacun : un duel entre deux personnes, quelles qu’elles soient, est équitable.',
    you: 'Toi', score: 'Toi {a} – {b}', noCommon: 'Pas encore de domaine en commun', gl: 'Force athlétique (points GL)', asOf: 'Ses scores au {d}.', fair: 'Un domaine compte quand vous avez tous les deux un score ; à moins d’un point d’écart, égalité.',
    remove: 'Retirer ce rival', share: 'Partager mon code de duel', add: 'Ajouter le code d’un rival',
    shareLead: 'Ce code contient ton prénom et tes scores de 0 à 100. Ni poids, ni masse grasse, ni résultats bruts. Envoie-le comme tu veux ; Forge n’envoie rien de lui-même.',
    code: 'Code de duel', copy: 'Copier', send: 'Envoyer', copied: 'Code copié', msg: '{n} te défie dans Forge. Colle ceci dans Arène → Duels :', addLead: 'Colle le code que ton rival t’a envoyé.', bad: 'Ce n’est pas un code de duel Forge.', added: '{n} ajouté'
  },
  ck: {
    title: 'Bilan récupération', lead: 'Sur les quatre dernières semaines, lesquels de ces points sont vrais ? Ces signes comptent plus que n’importe quel chiffre de calories.',
    q: { tired: 'Fatigué la plupart des jours, même après une nuit normale', ill: 'Malade ou blessé plus souvent que d’habitude', libido_m: 'Libido nettement en baisse, ou moins d’érections matinales', libido_f: 'Libido nettement en baisse', mood: 'Irritable, moral bas ou froid inhabituel', perf: 'Performances en baisse depuis plus de deux semaines', cycle: 'Règles plus légères, irrégulières ou absentes' },
    save: 'Vérifier', none: 'Aucun signe d’alerte. Refais le point dans deux semaines tant que tu es en déficit.', one: 'Un signe. Le sommeil et le stress peuvent l’expliquer : refais le point dans une semaine, et ne baisse pas tes calories d’ici là.',
    two: 'Deux signes ou plus pendant un déficit indiquent trop peu d’énergie pour ton entraînement. Passe à la maintenance au moins deux semaines. S’ils persistent, ou si tes règles se sont arrêtées, consulte un médecin, idéalement du sport.', src: 'Signes tirés du'
  },
  lvl: { kicker: 'Nouveau palier en {ev}', from: 'Tu viens de {a}.', first: 'Ton premier record classé ici.', ok: 'En avant' },
  new: {
    title: 'Ce qui a changé dans cette version', lead: 'L’Arène mesure l’athlétisme plus honnêtement.',
    items: [
      ['Une épreuve par famille de mouvement', 'Développé couché et militaire, trois distances de rameur ou trois sprints : c’est une seule qualité mesurée plusieurs fois. Chaque domaine compte désormais sa meilleure épreuve par famille : l’Équilibre récompense l’étendue, pas la répétition.'],
      ['Deux populations de référence', 'Chaque domaine indique à qui il te compare. Passe des gens qui pratiquent l’épreuve à l’ensemble des adultes : les deux scores sont maintenant sur la même base.'],
      ['Forme actuelle et tests à refaire', 'Les scores principaux reposent sur tes 180 derniers jours ; ton meilleur de tous les temps reste à côté. Vitesse, explosivité et puissance demandent un nouveau test après six mois, le reste après un an. L’ancienne baisse après deux ans disparaît.'],
      ['Confiance et bruit de mesure', 'Note comment tu as testé (chrono, vent, surface, essais, repos). Les records moins sûrs pèsent moins, et chaque nouveau résultat te dit s’il dépasse le bruit de mesure.'],
      ['Batterie de tests trimestrielle', 'Sauts, 10 et 30 m, 505, trap bar ou tirage mi-cuisse, tractions et 2 km de rameur en une séance dans des conditions notées, comparés à la précédente.'],
      ['Nouvelles épreuves et dépistages', 'Le 10 m lancé et le 2 km de rameur sont classés. 10 m, 30 m, 505, drop jump, Yo-Yo, trap bar et tirage mi-cuisse sont suivis. Nordic ischio-jambiers, saut unipodal, mobilité de cheville et de hanche sont des dépistages, jamais notés. Avec un DEXA, force et puissance de saut s’affichent par kg de masse maigre.'],
    ]
  },
  set: {
    calm: 'Mode serein : masquer les calories dans Aujourd’hui', calmHint: 'Garde la tendance, les protéines et les habitudes, et retire la quête calories. À activer dès que le suivi devient pesant.',
    syncYes: 'Synchronisé', syncYesList: 'Profil, saisies quotidiennes (poids, composition corporelle, calories, macros, fibres, sucres, graisses saturées, sodium, potassium, calcium, fer, vitamine C, pas, fréquence cardiaque), mesures Renpho, plan, records, mesures au mètre ruban et scans, bilans longévité, scores des rivaux. Depuis Fondations : objectif de fibres, portions de légumes et végétaux, notes de digestion et symptômes, compléments et prises, dates de bilans sanguins et valeurs saisies, et tes notes.', syncNo: 'Jamais synchronisé', syncNoList: 'Les photos. Elles restent sur cet appareil.',
    syncConsent: 'J’accepte de stocker ces données de santé sur mon propre compte. Le droit européen les considère comme sensibles : il faut donc un oui clair.',
    syncDelete: 'Pour effacer aussi la copie synchronisée, utilise « Tout supprimer » ci-dessous et choisis « partout ».', syncOn: 'Connecté : {e}',
    wipeConfirm: 'Supprimer toutes les données Forge de cet appareil ? Si tu te reconnectes plus tard, tes données synchronisées reviennent.',
    wipeT: 'Tout supprimer', wipeLead: 'Tu es connecté : choisis jusqu’où ça va.', wipeDevice: 'Cet appareil seulement', wipeDeviceH: 'Te déconnecte et vide cet appareil. Ton compte garde sa copie.', wipeAll: 'Partout', wipeAllH: 'Vide cet appareil et ton compte. Tes autres appareils se vident à leur prochaine synchro. Dans le doute, télécharge d’abord une sauvegarde.',
    hPasteBox: 'Coller le texte à la main', hPasteBoxLead: 'Lance le Raccourci, puis fais un appui long dans la zone et choisis Coller.', hImport: 'Importer', hClipBlocked: 'Le presse-papiers n’a pas pu être lu. Colle le texte ici.', hNotForge: 'Ce n’est pas le texte produit par le Raccourci Forge. Relance le Raccourci, puis colle.',
    hOffer: 'Mettre ton profil à jour d’après Apple Santé ?', hUse: 'Utiliser les valeurs cochées',
    hApplySteps: 'Moyenne de pas : {v} par jour sur 4 semaines (actuellement {o})', hApplyWorkouts: 'Séances : les {n} activités des 4 dernières semaines', hApplyVo2: 'Arène : la VO₂max de la montre ({v})', hApplySpeed: 'Vitesse de marche : {v} km/h, mesurée par ton iPhone', hApplyStride: 'Longueur de pas : {v} cm, mesurée par ton iPhone (formule selon la taille : {o} cm)',
    guideSteps: [
      'Ouvre Raccourcis, touche +, et nomme le raccourci « Forge sync ».',
      'Ajoute « Rechercher des échantillons Santé ». Type : Nombre de pas. Date de début : dans les 35 derniers jours. Grouper par : Jour. Remplir les valeurs manquantes : désactivé. Trier par : Date de début, du plus ancien au plus récent.',
      'Ajoute la même action pour Énergie alimentaire, Protéines, Glucides et Lipides totaux, chacune avec Grouper par : Jour et sans remplissage des valeurs manquantes.',
      'Facultatif, pour Fondations : ajoute-la encore pour Fibres, Sucres, Graisses saturées, Sodium, Potassium, Calcium, Fer et Vitamine C (les noms peuvent varier un peu), chacune avec Grouper par : Jour et sans remplissage des valeurs manquantes. Si l’action propose une unité, choisis g pour les fibres, les sucres et les graisses saturées, mg pour les autres. Tu peux commencer par les fibres seules.',
      'Ajoute-la encore pour Poids (Unité : kg) et Pourcentage de graisse corporelle, sans regroupement, et pour Fréquence cardiaque au repos avec Grouper par : Jour.',
      'Ajoute une action « Texte ». Écris FORGE1 sur la première ligne. Puis, pour chaque recherche, ajoute deux lignes : une étiquette, puis la variable. Étiquettes : @steps @kcal @protein @carbs @fat @weight @bf @rhr, et pour les facultatives @fiber @sugar @satfat @sodium @potassium @calcium @iron @vitaminc. Si un minéral sort en grammes, écris-le après son étiquette, par exemple @sodium g. Sous chaque étiquette, insère deux fois la variable de la recherche : d’abord touche-la et choisis Date de début (Format de date : ISO 8601), puis à la ligne suivante la même variable avec Valeur. Exemple :\n@steps\n[Échantillons Santé · Date de début]\n[Échantillons Santé · Valeur]',
      'Ajoute « Copier dans le presse-papiers » (entrée : Texte).',
      'Lance-le une fois, iPhone déverrouillé (les données Santé sont chiffrées quand il est verrouillé), et autorise l’accès à Santé. Puis ouvre Forge depuis son icône de l’écran d’accueil et touche « Coller depuis le Raccourci » dans Aujourd’hui.',
      'Facultatif : ajoute le widget Raccourcis, pour une synchro en un geste.'
    ],
    guideNote: 'Je n’ai pas pu tester ces étapes sur un iPhone. Si le bouton Coller signale un problème, utilise « Coller le texte à la main » ; si un menu porte un autre nom sur ta version d’iOS, l’export Santé complet fonctionne toujours.'
  }
};
const deep = (a, b) => { for (const [k, v] of Object.entries(b)) { if (v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) deep(a[k], v); else a[k] = v; } return a; };
/* ---------- 2026.11.16: other apps on this site ---------- */
const EN3 = { links: { fromCordee: 'From your Cordée logbook: {n} hikes in the last 4 weeks. Updated each time Forge opens.', sleep: 'Sleep (Nocturne)', short: '{n} of {of} nights under 6 h', nights: '{n} nights', shortNote: 'Short nights ({n} under 6 hours this week) raise water and hunger and slow training. Read the scale with that in mind.' } };
const FR3 = { links: { fromCordee: 'Depuis votre carnet Cordée : {n} randonnées ces 4 dernières semaines. Mis à jour à chaque ouverture de Forge.', sleep: 'Sommeil (Nocturne)', short: '{n} nuits sur {of} sous 6 h', nights: '{n} nuits', shortNote: 'Des nuits courtes ({n} sous 6 heures cette semaine) augmentent l’eau retenue et la faim et ralentissent l’entraînement. Lisez la balance en le sachant.' } };
/* ---------- 2026.12.06: Today rebuilt (hero, signals, trend), example athlete ---------- */
const EN4 = {
  th: { k: 'Today’s fuel', noPlanH: 'Pick a plan and Forge sets your *daily number*.', left: 'kcal left', over: 'kcal over', toEat: 'kcal to eat', eaten: '{e} of {t} kcal eaten', nothing: 'Nothing logged yet today', adaptive: 'Learns from your data', ofP: 'of {g} g protein', morning: 'Good morning', afternoon: 'Good afternoon', evening: 'Good evening', night: 'Still up' },
  strip: { trend: 'Trend weight', noWeek: 'needs a week', bf: 'Body fat', lean: '{v} {u} lean mass' },
  trend: { h: '*{c} {u}* in {n} days', proj: 'Plan ahead', d: '{n} d', goal: 'Goal {v}', goalL: 'Goal', raw: 'Scale', line: 'Trend' },
  sig: {
    k: 'This week', title: 'Signals', nWarn: '{n} to act on', nGood: '{n} going well',
    act: { fuel: 'Open Fuel', arena: 'Open Arena', event: 'Open the event' },
    eaRed: '*Energy too low to train well:* ~{ea} kcal~ per kg of lean mass. Eat more before cutting further.',
    eaAmber: '*Energy availability in the amber zone:* ~{ea} kcal~ per kg of lean mass. Keep hard sessions fuelled.',
    onPace: '*On pace.* The trend moved ~{d}~ this week; the plan asks for {e}.',
    tooFast: '*Losing faster than planned:* ~{d}~ this week against {e}. About ~{k} kcal~ more a day puts you back on the line and protects muscle.',
    slow: '*Slower than planned:* ~{d}~ against {e}. One week is often water; if it holds two more weeks, about ~{k} kcal~ less a day closes the gap.',
    bulkFast: '*Gaining faster than planned:* ~{d}~ against {e}. About ~{k} kcal~ less a day keeps the gain lean.',
    bulkSlow: '*Gaining slower than planned:* ~{d}~ against {e}. If it holds two weeks, about ~{k} kcal~ more a day.',
    eta: 'At this pace you reach *{g}* around ~{mid}~, likely between {lo} and {hi}.',
    protOk: '*Protein on target:* ~{p} g~ a day against {t} g.',
    protLow: '*Protein short:* ~{p} g~ a day against {t} g. Another {g} g a day (a shake, or a palm of meat at one meal) protects muscle.',
    stepsLow: '*Fewer steps than assumed:* ~{s}~ a day against {a}, so maintenance is a little lower than shown.',
    stepsHigh: '*More steps than assumed:* ~{s}~ a day against {a}, so maintenance is a little higher than shown.',
    sleepShort: '*Short nights:* {n} of {of} under 6 hours (Nocturne). Expect more hunger and water on the scale: keep the deficit, don’t chase the pace.',
    sleepOk: '*Sleep is solid:* ~{m}~ a night on average (Nocturne).',
    rhrUp: '*Resting heart rate up ~{d} bpm~* ({now} against {base} over the last month). Fatigue, illness or too hard a deficit: an easier day helps.',
    rhrDown: '*Resting heart rate down ~{d} bpm~* against the last month ({now} against {base}). Fitness is building.',
    tdeeHigh: '*You burn more than the formula says:* measured maintenance ~{o} kcal~ against {f}. Forge already leans on your data.',
    tdeeLow: '*You burn less than the formula says:* measured maintenance ~{o} kcal~ against {f}. Forge already leans on your data.',
    boss: '*Within reach:* ~{v}~ in {ev} takes you to {to}.',
    streak: '*{n} days in a row* logged. That is what makes your maintenance precise.'
  },
  demo: { on: 'Example athlete. Nothing here is yours yet.', clear: 'Start with my own data', confirm: 'Remove the example athlete and start fresh?', try: 'Explore with an example athlete', tryNote: 'Twelve weeks of an invented cut, records and scans. Remove it any time.' },
  fuel: { editSessions: 'Edit sessions', noSessions: 'No training sessions yet.', sessLine: '{n}× a week · {m} min', sessTotal: 'About {h} hours of training a week.' },
  arena: { testOrder: 'The order of a full test day', ladderOpen: 'What each tier means', untested: 'Not tested yet', untestedAll: 'No result yet. Tap an event to add one.' }
};
const FR4 = {
  th: { k: 'Carburant du jour', noPlanH: 'Choisis un plan et Forge fixe ton *chiffre du jour*.', left: 'kcal restantes', over: 'kcal de trop', toEat: 'kcal à manger', eaten: '{e} kcal sur {t} mangées', nothing: 'Rien de noté aujourd’hui', adaptive: 'Apprend de tes données', ofP: 'sur {g} g de protéines', morning: 'Bonjour', afternoon: 'Bon après-midi', evening: 'Bonsoir', night: 'Encore debout' },
  strip: { trend: 'Poids tendance', noWeek: 'il faut une semaine', bf: 'Masse grasse', lean: '{v} {u} de masse maigre' },
  trend: { h: '*{c} {u}* en {n} jours', proj: 'Suite du plan', d: '{n} j', goal: 'Objectif {v}', goalL: 'Objectif', raw: 'Balance', line: 'Tendance' },
  sig: {
    k: 'Cette semaine', title: 'Signaux', nWarn: '{n} à corriger', nGood: '{n} qui vont bien',
    act: { fuel: 'Ouvrir Carburant', arena: 'Ouvrir l’Arène', event: 'Ouvrir l’épreuve' },
    eaRed: '*Énergie trop basse pour bien t’entraîner :* ~{ea} kcal~ par kg de masse maigre. Mange plus avant de couper davantage.',
    eaAmber: '*Disponibilité énergétique en zone orange :* ~{ea} kcal~ par kg de masse maigre. Garde les séances dures bien alimentées.',
    onPace: '*Dans le rythme.* La tendance a bougé de ~{d}~ cette semaine ; le plan demande {e}.',
    tooFast: '*Tu perds plus vite que prévu :* ~{d}~ cette semaine contre {e}. Environ ~{k} kcal~ de plus par jour te remettent sur la ligne et protègent le muscle.',
    slow: '*Plus lent que prévu :* ~{d}~ contre {e}. Une semaine, c’est souvent de l’eau ; si ça dure deux semaines de plus, environ ~{k} kcal~ de moins par jour comblent l’écart.',
    bulkFast: '*Tu prends plus vite que prévu :* ~{d}~ contre {e}. Environ ~{k} kcal~ de moins par jour gardent la prise propre.',
    bulkSlow: '*Tu prends moins vite que prévu :* ~{d}~ contre {e}. Si ça dure deux semaines, environ ~{k} kcal~ de plus par jour.',
    eta: 'À ce rythme, tu atteins *{g}* vers le ~{mid}~, probablement entre le {lo} et le {hi}',
    protOk: '*Protéines au rendez-vous :* ~{p} g~ par jour pour {t} g visés.',
    protLow: '*Protéines trop basses :* ~{p} g~ par jour pour {t} g visés. {g} g de plus par jour (un shake, ou une paume de viande à un repas) protègent le muscle.',
    stepsLow: '*Moins de pas que prévu :* ~{s}~ par jour contre {a}, donc la maintenance est un peu plus basse qu’affichée.',
    stepsHigh: '*Plus de pas que prévu :* ~{s}~ par jour contre {a}, donc la maintenance est un peu plus haute qu’affichée.',
    sleepShort: '*Nuits courtes :* {n} sur {of} sous 6 heures (Nocturne). Attends-toi à plus de faim et d’eau sur la balance : garde le déficit, ne cours pas après le rythme.',
    sleepOk: '*Sommeil solide :* ~{m}~ par nuit en moyenne (Nocturne).',
    rhrUp: '*Fréquence cardiaque au repos en hausse de ~{d} bpm~* ({now} contre {base} le mois dernier). Fatigue, maladie ou déficit trop dur : une journée plus légère aide.',
    rhrDown: '*Fréquence cardiaque au repos en baisse de ~{d} bpm~* par rapport au mois dernier ({now} contre {base}). La forme progresse.',
    tdeeHigh: '*Tu dépenses plus que la formule :* maintenance mesurée ~{o} kcal~ contre {f}. Forge s’appuie déjà sur tes données.',
    tdeeLow: '*Tu dépenses moins que la formule :* maintenance mesurée ~{o} kcal~ contre {f}. Forge s’appuie déjà sur tes données.',
    boss: '*À portée de main :* ~{v}~ en {ev} te fait passer {to}.',
    streak: '*{n} jours d’affilée* notés. C’est ce qui rend ta maintenance précise.'
  },
  demo: { on: 'Athlète d’exemple. Rien ici n’est encore à toi.', clear: 'Commencer avec mes données', confirm: 'Retirer l’athlète d’exemple et repartir de zéro ?', try: 'Explorer avec un athlète d’exemple', tryNote: 'Douze semaines d’une sèche inventée, des records et des scans. Retirable à tout moment.' },
  fuel: { editSessions: 'Modifier les séances', noSessions: 'Aucune séance pour l’instant.', sessLine: '{n}× par semaine · {m} min', sessTotal: 'Environ {h} heures d’entraînement par semaine.' },
  arena: { testOrder: 'L’ordre d’une journée de tests complète', ladderOpen: 'Ce que veut dire chaque rang', untested: 'Pas encore testé', untestedAll: 'Aucun résultat. Touche une épreuve pour en ajouter un.' }
};
deep(EN, EN2); deep(FR, FR2); deep(EN, EN3); deep(FR, FR3); deep(EN, EN4); deep(FR, FR4);
/* ---------- 2026.12.16: families, populations, form, confidence, noise, battery, robustness, lean mass ---------- */
const EN5 = {
  sig: { act: { battery: 'Start the battery' }, retestDue: '*{n} records* are past their re-test date: {list}. Old results are history, not current form.', retestDue1: '*One record* is past its re-test date: {list}.', batteryDue: '*Quarterly test battery due:* the last one was {days} days ago. One session, the same conditions, and you see what really moved.', batteryNever: '*No test battery yet.* One session of seven tests under recorded conditions gives every area a current figure.' },
  arena: {
    ev: { trapbar: 'Trap-bar deadlift', imtp: 'Isometric mid-thigh pull', sprint10: '10 m sprint', sprint30: '30 m sprint', fly10: 'Flying 10 m', cod505: '505 change of direction', row2k: 'Row 2,000 m', yoyo: 'Yo-Yo IR1', rsi: 'Drop jump (RSI)', nordic: 'Nordic hamstring', hop: 'Single-leg hop', ankle: 'Ankle dorsiflexion', hip: 'Hip rotation' },
    lensL: 'Compare with', lensT: 'People who train it', lensG: 'All adults',
    lensNoteT: 'Every score is placed against people who train that event: Strength Level lifters, Concept2 rankers, licensed club sprinters. Jumps, grip and VO₂max come from general-population surveys and are converted with a Forge model.',
    lensNoteG: 'Every score is placed against all adults of your sex (and age where the data allow). Lifts, rows and sprints come from trained people and are converted with a Forge model; there is no tier ladder here.',
    lgForm: 'Form · last 180 days', lgLife: 'Best ever', formK: 'Form', bestEver: 'best ever {v}', noForm: 'No test in 180 days', bestEverOnly: 'best ever shown', genTop: 'Top {p} % of adults',
    limiterG: '{d} holds your Balance back. Lifting it to the next band would take Balance from {a} to {b}.',
    vs: 'vs', pop: { gen: 'general population', trained: 'people who train it', athletes: 'licensed club athletes' },
    famN: '{n} of {of} movement families counted', famK: 'Movement family: {f}',
    famOf: { press: 'presses', lower: 'lower-body strength', grip: 'grip', sprint: 'sprints', speedEnd: 'speed endurance', maxv: 'top speed', accel: 'acceleration', cod: 'change of direction', row: 'rowing', bike: 'bike', ski: 'ski', repeat: 'repeatability', vertical: 'vertical jump', horizontal: 'horizontal jump', bikePeak: 'bike peak power', throw: 'throw', reactive: 'reactive strength', pull: 'pulling', push: 'pushing', aerobic: 'aerobic' },
    famSkip: 'Not counted: same movement family as {ev}, which ranks higher. Three variants of one movement measure one quality.',
    famTop3: 'Not counted: the area keeps its best three movement families.', famAero: 'Not counted: Aerobic keeps the single best result, because VO₂max and race times measure one quality.', gapMain: 'Gap {g} ({p} %)', vk: { real: 'real gain', noise: 'inside the noise', drop: 'real drop' },
    eliteNote: 'Sprints are ranked on the French federation’s grid of licensed club athletes. Expect this area to sit lower than the others: the comparison group is the sharpest in the app. Switch to “All adults” for the population view.',
    formNow: 'Form: {v} on {d}',
    st: { form: 'In form', history: 'History', due: 'Re-test due' },
    conf: { high: 'High confidence', medium: 'Medium confidence', low: 'Low confidence' },
    cf: { clean: 'Recorded conditions: nothing lowers it', single: 'single attempt', two: 'two attempts', tired: 'not rested', fasted: 'fasted', hand: 'hand timing', app: 'phone app timing', wind: 'wind over +2.0 m/s', noWind: 'wind not recorded', surf_turf: 'artificial turf', surf_grass: 'grass', surf_road: 'road', jump_app: 'phone app', jump_reach: 'wall reach', reps25: '1RM estimated from 2–5 reps', reps610: '1RM estimated from 6–10 reps', rir: 'reps in reserve added', vo2_cycle: 'bike test (reads lower)', vo2_cooper: 'field test', vo2_beep: 'field test', vo2_watch: 'watch estimate', wbFar: 'effort far from 1,000 m length', wbConv: 'converted from a Wattbike' },
    noiseT: 'A gain must beat {n} to count as real',
    vd: { real: '{d} · real gain', noise: '{d} · inside the noise', noiseDown: '{d} · inside the noise', drop: '{d} · real drop', same: 'Same as before', first: 'First test' },
    toast: { real: 'Saved. {d}: a real gain, beyond the noise of two tests ({n}).', noise: 'Saved. {d} is inside the noise of two tests ({n}): no real change yet.', noiseDown: 'Saved. {d} is inside the noise ({n}): not a real drop.', drop: 'Saved. {d}: a real drop, beyond the noise ({n}).', same: 'Saved. Same result as your best.' },
    noiseBox: 'Noise of one test: about {te}. A new best must beat the old one by {bar} or more to be a real change.', swcBox: 'Smallest change that matters in this event: {s}.',
    condT: 'Conditions (sets the confidence)', condLead: 'Leave a field empty if you did not note it. Recorded weaknesses lower the record’s weight in its area and widen its noise band.',
    att: 'Attempts', rested: 'Rested (nothing hard for 48 h)', fasted: 'Fasted', surface: 'Surface', sf: { track: 'Outdoor track', indoor: 'Indoor track', turf: 'Artificial turf', grass: 'Grass', road: 'Road' },
    t: { app: 'Phone app (video)' }, jm: { plate: 'Force plate', app: 'Phone app (flight time)' },
    attN: 'best of {n}', restedY: 'rested', fastedY: 'fasted', left: 'Left', right: 'Right',
    formText: 'Form and best ever. Each area shows two numbers: form, from results of the last 180 days, and the best you have ever done. Nothing is decayed. Speed, power and explosive records are flagged for a re-test after 6 months, strength, upper-body and aerobic records after 12: an old sprint is history, not current athleticism.',
    famText: 'One event per movement family. An area counts the best event of each movement family (lower-body strength, presses, grip; sprints, top speed, speed endurance; rowing, bike, ski, repeatability…), then the best three families. Three rowing distances or a squat plus a deadlift measure one quality and count once, so Balance rewards range, not repetition.',
    lensText: 'Reference populations. The sources compare you with different groups: gym lifters, Concept2 rankers, licensed sprinters, the general population. Forge puts every result on one scale before averaging: people who train it (default, with tiers) or all adults. Both use the same model (popPct: non-trainees sit about 1.5 SD below trainees), so a weak area is weak for real, not because its comparison group is elite.',
    confText: 'Confidence. Attempts, rest, timing method, wind and surface set a confidence for each record (0.4 to 1). It weights the record inside its area and widens the noise band. Conditions you did not record count as neutral.',
    batTitle: 'Quarterly test battery', batLead: 'Seven tests in one session, every quarter, under the same recorded conditions: countermovement jump, broad jump, 10 and 30 m (one run), 505, trap-bar deadlift or isometric mid-thigh pull, pull-ups and a 2 km row. Trended over time, each change checked against measurement noise.',
    batNever: 'No battery yet. Plan one session of about 90 minutes.', batDue: 'Due now: the last battery was on {d}.', batNext: 'Next battery around {d}, in {n} days.',
    batVsPrev: 'Battery of {d} against {p}', batVsBest: 'Battery of {d}, against your previous result in each test',
    batTest: 'Test', batBefore: 'Before', batNow: 'Now', batChange: 'Change', batSum: 'Real gains: {r}. Real drops: {d}. Results compared: {n}. Everything else moved less than the noise of two tests.',
    batStart: 'Start a test session', batSave: 'Save the session', batHow: 'How to run it',
    batSteps: ['Same time of day, same place, same shoes as last time. Nothing hard in the 48 hours before.', 'Warm up 15 minutes: easy cardio, mobility, build-up jumps and strides.', 'Countermovement jump and broad jump: best of three, a minute between tries.', '10 and 30 m from a standing start (one run timed at both marks if you can), then the 505 on each turning leg: two tries each, 3 minutes between.', 'Trap-bar deadlift to a heavy single or a 3–5 rep max, or three isometric mid-thigh pulls on a force plate.', 'One all-out set of pull-ups, dead hang to chin over the bar.', 'Last: 2,000 m on the rowing machine, all out.'],
    batWhy: 'Why a battery: tested together, the results share one set of conditions, so the change from one quarter to the next is about you, not about the day. The order goes from the least to the most fatiguing.',
    batTrend: 'The last batteries side by side', batStrength: 'Lower-body strength', batSheetLead: 'Fill in what you tested; empty rows are skipped. The conditions below apply to every test of the session.',
    batBad: 'Check these entries: {list}.', batSaved: 'Session saved: {n} tests.', batK: 'battery',
    robTitle: 'Robustness', robLead: 'Injury-related screens: tracked against yourself and each side against the other. Never part of a score.', robWhy: 'A screen, not a ranking: it never enters Peak, Balance or any area.',
    sides: 'left {l} · right {r}', hipSides: 'internal L {il}° R {ir}° · external L {el}° R {er}°', lsi: 'Symmetry {v} %', gapDeg: 'Side gap {v}°', gapPct: 'gap {g} ({p} %)',
    rflag: { nordic: 'Worth a look', hop: 'Under 90 %', ankle: 'Side gap', hip: 'Side gap' }, rok: 'Balanced', nordicLow: 'weaker side under 256 N, the level linked to more injuries in professional footballers',
    leanMassT: 'Per kg of lean mass', leanNone: 'Add a DEXA scan with your lean mass to see jump power and strength per kg of lean mass. Physique stays apart from performance: these ratios never enter a score.', leanAdd: 'Add a scan',
    leanLead: 'Lean mass {kg} from your DEXA of {d}.', leanOld: 'The scan is over 6 months old: a new one keeps the ratios honest.', perLean: 'Per kg lean', perBw: 'Per kg body', leanGap: '{n} months from the scan', leanGapT: 'The result and the scan are far apart: your lean mass may have changed in between.', leanNote: 'Strength per kg of lean mass removes body fat from the picture: it shows what each kilo of muscle can do. Tracked against yourself; no reference data exist.', leanNoPerf: 'No jump, Wattbike peak or lift yet.',
    lm: { vjump: 'Jump peak power (Sayers)', wb6: 'Wattbike 6 s peak', squat: 'Back squat', deadlift: 'Deadlift', bench: 'Bench press', trapbar: 'Trap-bar deadlift', imtp: 'Mid-thigh pull' },
    flyRank: 'Top speed {ms} m/s, worth an electronic 60 m in {t} s: {l} on the French federation grid.', row2kRank: 'Top {p} % of RowErg rankers; modelled from the 500 m rankings with Paul’s law.',
    yoyoVo2: 'VO₂max estimate {v} (Bangsbo 2008), not ranked', rsiAt: 'from a {h} cm drop', codSides: 'left turn {l} s · right turn {r} s · gap {g} s', trapE1: '{w} {u} × {r}, estimated 1RM',
    yoyoM: 'Total distance (m)', imtpN: 'Peak force (N)', rsiCm: 'Jump height', rsiGct: 'Contact time (ms)', rsiDrop: 'Drop height (cm)', hipIr: 'Internal rotation', hipEr: 'External rotation',
    note: { flyHand: 'Hand timing over 10 m is not precise enough to rank: kept for your own trend', paul: 'modelled from the 500 m rankings (Paul’s law)' },
    how: {
      trapbar: 'Trap (hex) bar, high or low handles, the same each time. A heavy single or a 2–10 rep max; reps are converted to a 1RM like the other lifts.',
      imtp: 'Bar fixed at mid-thigh, knees and hips slightly bent, on a force plate. Pull as hard and fast as you can for 3–5 seconds, best of three. Peak force in newtons.',
      sprint10: 'Standing start, front foot on the line, timing from first movement (gates or a phone video at 240 fps). Best of two or three, 3 minutes apart. Always the same start.',
      sprint30: 'Same start as the 10 m; one run timed at both marks works. Best of two or three.',
      fly10: 'A 20–30 m build-up, then the 10 m between two timing gates: your top speed. Ranked only with gates or a high-speed phone video; hand timing is too coarse over 10 m.',
      cod505: 'Sprint 10 m to a line, then 5 m past it, turn on one foot and sprint back 5 m through the line: only that 5 + 5 m is timed. Two tries on each turning leg.',
      row2k: '2,000 m on a Concept2 RowErg, damper as usual, all out. Ranked through the 500 m rankings with Paul’s law (+5 s per 500 m split for each doubling of distance): modelled, counts half.',
      yoyo: 'Pairs of 20 m shuttles at rising speed with 10 s of active rest, to exhaustion. Enter the total distance. Tests repeated hard efforts, which a VO₂max figure does not.',
      rsi: 'Step off a box (30 cm unless you always use another), land and jump as high and fast as you can. A mat or phone app gives height and contact time. Reactive strength index = height (m) ÷ contact time (s).',
      nordic: 'Kneel with ankles held (a device such as NordBord gives the force of each leg). Lower as slowly as you can. Enter the peak force of each leg.',
      hop: 'Stand on one leg, hop as far as you can and stick the landing for 2 seconds. Best of three per leg. Symmetry = weaker leg ÷ stronger leg.',
      ankle: 'Lunge facing a wall, heel down, knee touching the wall; move the foot back until the knee only just touches. Distance from big toe to wall, each side.',
      hip: 'Seated on a high table, knees at 90°. Rotate the shin outwards (internal rotation) and inwards (external rotation) as far as it goes without the pelvis lifting; a phone app reads the angle.'
    }
  }
};
const FR5 = {
  sig: { act: { battery: 'Lancer la batterie' }, retestDue: '*{n} records* ont dépassé leur date de retest : {list}. Un vieux résultat, c’est de l’histoire, pas ta forme actuelle.', retestDue1: '*Un record* a dépassé sa date de retest : {list}.', batteryDue: '*Batterie trimestrielle à faire :* la dernière date de {days} jours. Une séance, les mêmes conditions, et tu vois ce qui a vraiment bougé.', batteryNever: '*Pas encore de batterie de tests.* Une séance de sept tests dans des conditions notées donne à chaque domaine un chiffre actuel.' },
  arena: {
    ev: { trapbar: 'Soulevé de terre à la trap bar', imtp: 'Tirage isométrique mi-cuisse', sprint10: 'Sprint 10 m', sprint30: 'Sprint 30 m', fly10: '10 m lancé', cod505: '505 changement de direction', row2k: 'Rameur 2 000 m', yoyo: 'Yo-Yo IR1', rsi: 'Drop jump (RSI)', nordic: 'Nordic ischio-jambiers', hop: 'Saut unipodal', ankle: 'Dorsiflexion de cheville', hip: 'Rotation de hanche' },
    lensL: 'Comparer avec', lensT: 'Ceux qui s’entraînent', lensG: 'Tous les adultes',
    lensNoteT: 'Chaque score est placé face à ceux qui pratiquent l’épreuve : pratiquants de Strength Level, classés Concept2, sprinteurs licenciés. Sauts, préhension et VO₂max viennent d’enquêtes en population générale et sont convertis avec un modèle de Forge.',
    lensNoteG: 'Chaque score est placé face à tous les adultes de ton sexe (et de ton âge quand les données le permettent). Charges, rameur et sprints viennent de pratiquants et sont convertis avec un modèle de Forge ; pas d’échelle de rangs ici.',
    lgForm: 'Forme · 180 derniers jours', lgLife: 'Meilleur à vie', formK: 'Forme', bestEver: 'meilleur à vie {v}', noForm: 'Aucun test en 180 jours', bestEverOnly: 'meilleur à vie affiché', genTop: 'Top {p} % des adultes',
    limiterG: '{d} freine ton Équilibre. Le monter d’un cran ferait passer l’Équilibre de {a} à {b}.',
    vs: 'face à', pop: { gen: 'population générale', trained: 'ceux qui s’entraînent', athletes: 'athlètes licenciés' },
    famN: '{n} familles de mouvement comptées sur {of}', famK: 'Famille de mouvement : {f}',
    famOf: { press: 'développés', lower: 'force du bas du corps', grip: 'préhension', sprint: 'sprints', speedEnd: 'endurance de vitesse', maxv: 'vitesse de pointe', accel: 'accélération', cod: 'changement de direction', row: 'rameur', bike: 'vélo', ski: 'ski', repeat: 'répétition d’efforts', vertical: 'saut vertical', horizontal: 'saut horizontal', bikePeak: 'pic de puissance vélo', throw: 'lancer', reactive: 'force réactive', pull: 'tirage', push: 'poussée', aerobic: 'aérobie' },
    famSkip: 'Non compté : même famille de mouvement que {ev}, mieux classé. Trois variantes d’un mouvement mesurent une seule qualité.',
    famTop3: 'Non compté : le domaine garde ses trois meilleures familles de mouvement.', famAero: 'Non compté : l’Aérobie garde le seul meilleur résultat, car VO₂max et temps de course mesurent une même qualité.', gapMain: 'Écart {g} ({p} %)', vk: { real: 'vrai progrès', noise: 'dans le bruit', drop: 'vraie baisse' },
    eliteNote: 'Les sprints sont classés sur la grille FFA des athlètes licenciés. Attends-toi à un score plus bas qu’ailleurs : c’est le groupe de comparaison le plus affûté de l’app. Passe sur « Tous les adultes » pour la vue population.',
    formNow: 'Forme : {v} le {d}',
    st: { form: 'En forme', history: 'Historique', due: 'Retest à faire' },
    conf: { high: 'Fiabilité élevée', medium: 'Fiabilité moyenne', low: 'Fiabilité faible' },
    cf: { clean: 'Conditions notées : rien ne la baisse', single: 'un seul essai', two: 'deux essais', tired: 'pas reposé', fasted: 'à jeun', hand: 'chrono manuel', app: 'chrono par appli', wind: 'vent au-delà de +2,0 m/s', noWind: 'vent non noté', surf_turf: 'synthétique', surf_grass: 'herbe', surf_road: 'route', jump_app: 'appli téléphone', jump_reach: 'marque au mur', reps25: '1RM estimé sur 2–5 répétitions', reps610: '1RM estimé sur 6–10 répétitions', rir: 'répétitions en réserve ajoutées', vo2_cycle: 'test sur vélo (plus bas)', vo2_cooper: 'test de terrain', vo2_beep: 'test de terrain', vo2_watch: 'estimation montre', wbFar: 'effort loin de la durée d’un 1 000 m', wbConv: 'converti depuis un Wattbike' },
    noiseT: 'Un gain doit dépasser {n} pour être réel',
    vd: { real: '{d} · vrai progrès', noise: '{d} · dans le bruit', noiseDown: '{d} · dans le bruit', drop: '{d} · vraie baisse', same: 'Identique', first: 'Premier test' },
    toast: { real: 'Enregistré. {d} : un vrai progrès, au-delà du bruit de deux tests ({n}).', noise: 'Enregistré. {d} reste dans le bruit de deux tests ({n}) : pas encore de vrai changement.', noiseDown: 'Enregistré. {d} reste dans le bruit ({n}) : pas une vraie baisse.', drop: 'Enregistré. {d} : une vraie baisse, au-delà du bruit ({n}).', same: 'Enregistré. Même résultat que ton meilleur.' },
    noiseBox: 'Bruit d’un test : environ {te}. Un nouveau record doit battre l’ancien d’au moins {bar} pour être un vrai changement.', swcBox: 'Plus petit changement qui compte sur cette épreuve : {s}.',
    condT: 'Conditions (fixent la fiabilité)', condLead: 'Laisse vide ce que tu n’as pas noté. Les faiblesses notées baissent le poids du record dans son domaine et élargissent sa marge de bruit.',
    att: 'Essais', rested: 'Reposé (rien de dur depuis 48 h)', fasted: 'À jeun', surface: 'Surface', sf: { track: 'Piste extérieure', indoor: 'Piste couverte', turf: 'Synthétique', grass: 'Herbe', road: 'Route' },
    t: { app: 'Appli téléphone (vidéo)' }, jm: { plate: 'Plateforme de force', app: 'Appli téléphone (temps de vol)' },
    attN: 'meilleur de {n}', restedY: 'reposé', fastedY: 'à jeun', left: 'Gauche', right: 'Droite',
    formText: 'Forme et meilleur à vie. Chaque domaine affiche deux chiffres : la forme, d’après les résultats des 180 derniers jours, et ton meilleur de tous les temps. Rien n’est déprécié. Les records de vitesse, puissance et explosivité sont à retester après 6 mois, ceux de force, haut du corps et aérobie après 12 : un vieux sprint, c’est de l’histoire, pas ton athlétisme actuel.',
    famText: 'Une épreuve par famille de mouvement. Un domaine compte la meilleure épreuve de chaque famille (force du bas du corps, développés, préhension ; sprints, vitesse de pointe, endurance de vitesse ; rameur, vélo, ski, répétition d’efforts…), puis les trois meilleures familles. Trois distances au rameur ou un squat plus un soulevé de terre mesurent une seule qualité et comptent une fois : l’Équilibre récompense l’étendue, pas la répétition.',
    lensText: 'Populations de référence. Les sources te comparent à des groupes différents : pratiquants de salle, classés Concept2, sprinteurs licenciés, population générale. Forge met chaque résultat sur une seule échelle avant de faire la moyenne : ceux qui s’entraînent (par défaut, avec les rangs) ou tous les adultes. Les deux utilisent le même modèle (popPct : les non-pratiquants sont environ 1,5 écart-type sous les pratiquants), donc un domaine faible l’est vraiment, pas parce que son groupe de comparaison est l’élite.',
    confText: 'Fiabilité. Essais, repos, chronométrage, vent et surface fixent une fiabilité pour chaque record (de 0,4 à 1). Elle pondère le record dans son domaine et élargit sa marge de bruit. Les conditions non notées comptent comme neutres.',
    batTitle: 'Batterie de tests trimestrielle', batLead: 'Sept tests en une séance, chaque trimestre, dans les mêmes conditions notées : saut avec contre-mouvement, saut en longueur, 10 et 30 m (une seule course), 505, soulevé de terre à la trap bar ou tirage isométrique mi-cuisse, tractions et 2 km de rameur. Suivie dans le temps, chaque évolution comparée au bruit de mesure.',
    batNever: 'Pas encore de batterie. Prévois une séance d’environ 90 minutes.', batDue: 'À faire : la dernière batterie date du {d}.', batNext: 'Prochaine batterie vers le {d}, dans {n} jours.',
    batVsPrev: 'Batterie du {d} face à celle du {p}', batVsBest: 'Batterie du {d}, face à ton résultat précédent dans chaque test',
    batTest: 'Test', batBefore: 'Avant', batNow: 'Maintenant', batChange: 'Évolution', batSum: 'Vrais progrès : {r}. Vraies baisses : {d}. Résultats comparés : {n}. Le reste a moins bougé que le bruit de deux tests.',
    batStart: 'Lancer une séance de tests', batSave: 'Enregistrer la séance', batHow: 'Comment la mener',
    batSteps: ['Même heure, même lieu, mêmes chaussures que la dernière fois. Rien de dur dans les 48 heures avant.', 'Échauffement 15 minutes : cardio facile, mobilité, sauts et accélérations progressifs.', 'Saut avec contre-mouvement et saut en longueur : meilleur de trois, une minute entre les essais.', '10 et 30 m départ debout (une seule course chronométrée aux deux repères si possible), puis le 505 sur chaque jambe d’appui : deux essais chacun, 3 minutes entre.', 'Soulevé de terre à la trap bar jusqu’à une charge lourde sur 1 ou un max sur 3–5 répétitions, ou trois tirages isométriques mi-cuisse sur plateforme de force.', 'Une série maximale de tractions, bras tendus jusqu’au menton au-dessus de la barre.', 'En dernier : 2 000 m au rameur, à fond.'],
    batWhy: 'Pourquoi une batterie : testés ensemble, les résultats partagent les mêmes conditions, donc l’écart d’un trimestre à l’autre parle de toi, pas du jour. L’ordre va du moins fatigant au plus fatigant.',
    batTrend: 'Les dernières batteries côte à côte', batStrength: 'Force du bas du corps', batSheetLead: 'Remplis ce que tu as testé ; les lignes vides sont ignorées. Les conditions ci-dessous valent pour tous les tests de la séance.',
    batBad: 'Vérifie ces saisies : {list}.', batSaved: 'Séance enregistrée : {n} tests.', batK: 'batterie',
    robTitle: 'Robustesse', robLead: 'Dépistages liés aux blessures : suivis face à toi-même et chaque côté face à l’autre. Jamais dans un score.', robWhy: 'Un dépistage, pas un classement : il n’entre jamais dans le Pic, l’Équilibre ni aucun domaine.',
    sides: 'gauche {l} · droite {r}', hipSides: 'interne G {il}° D {ir}° · externe G {el}° D {er}°', lsi: 'Symétrie {v} %', gapDeg: 'Écart entre côtés {v}°', gapPct: 'écart {g} ({p} %)',
    rflag: { nordic: 'À surveiller', hop: 'Sous 90 %', ankle: 'Écart entre côtés', hip: 'Écart entre côtés' }, rok: 'Équilibré', nordicLow: 'côté faible sous 256 N, le niveau associé à plus de blessures chez les footballeurs professionnels',
    leanMassT: 'Par kg de masse maigre', leanNone: 'Ajoute un DEXA avec ta masse maigre pour voir la puissance de saut et la force par kg de masse maigre. Le physique reste séparé de la performance : ces rapports n’entrent dans aucun score.', leanAdd: 'Ajouter un examen',
    leanLead: 'Masse maigre {kg} d’après ton DEXA du {d}.', leanOld: 'L’examen a plus de 6 mois : un nouveau garde les rapports justes.', perLean: 'Par kg maigre', perBw: 'Par kg de corps', leanGap: 'à {n} mois de l’examen', leanGapT: 'Le résultat et l’examen sont éloignés : ta masse maigre a pu changer entre les deux.', leanNote: 'La force par kg de masse maigre enlève la masse grasse du tableau : elle montre ce que fait chaque kilo de muscle. Suivie face à toi-même ; aucune donnée de référence n’existe.', leanNoPerf: 'Pas encore de saut, de pic Wattbike ni de charge.',
    lm: { vjump: 'Pic de puissance du saut (Sayers)', wb6: 'Pic Wattbike 6 s', squat: 'Squat', deadlift: 'Soulevé de terre', bench: 'Développé couché', trapbar: 'Trap bar', imtp: 'Tirage mi-cuisse' },
    flyRank: 'Vitesse de pointe {ms} m/s, vaut un 60 m électronique en {t} s : {l} sur la grille de la FFA.', row2kRank: 'Top {p} % des classés RowErg ; modélisé depuis les classements du 500 m avec la loi de Paul.',
    yoyoVo2: 'Estimation de VO₂max {v} (Bangsbo 2008), non classée', rsiAt: 'depuis {h} cm de chute', codSides: 'appui gauche {l} s · appui droit {r} s · écart {g} s', trapE1: '{w} {u} × {r}, 1RM estimé',
    yoyoM: 'Distance totale (m)', imtpN: 'Force maximale (N)', rsiCm: 'Hauteur de saut', rsiGct: 'Temps de contact (ms)', rsiDrop: 'Hauteur de chute (cm)', hipIr: 'Rotation interne', hipEr: 'Rotation externe',
    note: { flyHand: 'Un chrono manuel sur 10 m est trop imprécis pour classer : gardé pour ta propre courbe', paul: 'modélisé depuis les classements du 500 m (loi de Paul)' },
    how: {
      trapbar: 'Trap bar (barre hexagonale), poignées hautes ou basses, toujours les mêmes. Une charge lourde sur 1 ou un max sur 2–10 répétitions ; les répétitions sont converties en 1RM comme pour les autres mouvements.',
      imtp: 'Barre fixée à mi-cuisse, genoux et hanches légèrement fléchis, sur plateforme de force. Tire aussi fort et vite que possible pendant 3–5 secondes, meilleur de trois. Force maximale en newtons.',
      sprint10: 'Départ debout, pied avant sur la ligne, chrono dès le premier mouvement (cellules ou vidéo téléphone à 240 i/s). Meilleur de deux ou trois, 3 minutes entre. Toujours le même départ.',
      sprint30: 'Même départ que le 10 m ; une seule course chronométrée aux deux repères suffit. Meilleur de deux ou trois.',
      fly10: '20 à 30 m d’élan, puis les 10 m entre deux cellules : ta vitesse de pointe. Classé seulement avec des cellules ou une vidéo rapide ; un chrono manuel est trop grossier sur 10 m.',
      cod505: 'Sprint 10 m jusqu’à une ligne, puis 5 m au-delà, demi-tour sur un pied et retour 5 m à travers la ligne : seuls ces 5 + 5 m sont chronométrés. Deux essais par jambe d’appui.',
      row2k: '2 000 m sur RowErg Concept2, réglage habituel, à fond. Classé via les classements du 500 m avec la loi de Paul (+5 s au 500 m à chaque doublement de distance) : modélisé, compte moitié.',
      yoyo: 'Allers-retours de 20 m à vitesse croissante, 10 s de récupération active, jusqu’à épuisement. Indique la distance totale. Mesure la répétition d’efforts durs, ce qu’une VO₂max ne dit pas.',
      rsi: 'Descends d’une caisse (30 cm, sauf si tu en utilises toujours une autre), réceptionne-toi et saute aussi haut et vite que possible. Un tapis ou une appli donne hauteur et temps de contact. Indice de force réactive = hauteur (m) ÷ temps de contact (s).',
      nordic: 'À genoux, chevilles tenues (un appareil comme le NordBord donne la force de chaque jambe). Descends le plus lentement possible. Indique la force maximale de chaque jambe.',
      hop: 'Sur une jambe, saute le plus loin possible et tiens la réception 2 secondes. Meilleur de trois par jambe. Symétrie = jambe faible ÷ jambe forte.',
      ankle: 'Fente face au mur, talon au sol, genou contre le mur ; recule le pied jusqu’à ce que le genou touche à peine. Distance gros orteil–mur, de chaque côté.',
      hip: 'Assis sur une table haute, genoux à 90°. Tourne le tibia vers l’extérieur (rotation interne) puis vers l’intérieur (rotation externe) au maximum sans que le bassin se soulève ; une appli lit l’angle.'
    }
  }
};

/* DEXA-anchored body composition and weighted Balance (18 Dec 2026) */
const EN6 = {
  new: {
    title: 'What changed in this version', lead: 'Body composition now hangs on your DEXA, not on the scale’s guess.',
    items: [
      ['DEXA-anchored body fat', 'Smart scales overestimate fat in muscular people. Forge now measures the scale’s fat-mass bias against your latest DEXA (readings within 7 days of it), corrects every day after it and backcasts the days before it. Raw readings are never changed.'],
      ['An honest band', 'Body fat comes as a range: ± 1 point at the scan, widening by 0.1 point a month until the next DEXA. The chart shows raw scale dots, the calibrated trend, the band and your scans apart.'],
      ['Re-anchoring', 'When you add a new DEXA, Forge tells you how far its estimate had drifted, then anchors on the new scan.'],
      ['Fat-free mass everywhere', 'Resting metabolism, maintenance, FFMI, protein, energy availability, adaptive maintenance and per-kg-lean results all use the calibrated fat-free mass, labelled with its source and band.'],
      ['Weighted Balance', 'Strength, speed, explosive power and aerobic count in full; power endurance and upper-body endurance count half. Balance says “provisional” until all six domains are tested.'],
    ]
  },
  strip: { ffm: '{v} ± {sd} {u} fat-free · {s}' },
  fuel: { rmrFfm: 'Fat-free mass used: {v} ± {sd} {u} ({s})' },
  phys: {
    comp: {
      band: 'Band {lo}–{hi} % (± {sd} points)',
      how: { dxa: 'DEXA of {d}, carried by the scale: median of {n} readings in the last 7 days (scale alone: {r} %).', dxaCal: 'DEXA-calibrated scale estimate: median of {n} readings in the last 7 days, corrected by your DEXA of {d} (scale alone: {r} %). The band widens by 0.1 point a month until the next scan.' },
      ffm: 'Fat-free mass', lean: 'lean {v} {u}', pre: 'estimated, pre-anchor', anchorK: 'anchors the scale calibration',
      src: { dxa: 'DEXA', dxaCal: 'DEXA-calibrated estimate', scale: 'uncalibrated smart scale', est: 'blended estimate: scale, tape and formulas' },
      srcS: { dxa: 'DEXA', dxaCal: 'DEXA-cal.', scale: 'scale', est: 'estimate' },
      ffmiSrc: 'From a fat-free mass of {ffm} ({s}).'
    },
    m: { biaRenphoCal: 'Renpho scale, DEXA-anchored: fat mass {b} (median of {n} readings; scale alone {r} %)', biaRenphoCalPct: 'Renpho scale, DEXA-anchored: {o} points (median of {n} readings; scale alone {r} %)' },
    bfh: {
      lgRaw: 'Scale (raw)', lgCal: 'DEXA-corrected', lgPre: 'Estimated, pre-anchor', lgBand: 'Band', lgDxa: 'DEXA',
      noteCal: 'Grey dots: the scale’s own readings, stored unchanged. Line: the same readings corrected by your DEXA (7-day medians, then smoothed); dashed before the first scan, where the correction is carried backwards. Shaded: the band, ± 1 point at a scan, widening 0.1 point a month away from it. Large dots: DEXA scans.',
      calA: 'Scale readings corrected by the DEXA of {d}.', lastCal: 'Last estimate {v} % ± {sd} on {d} (scale alone {r} %)'
    },
    rp: { bfRaw: 'Total body fat (scale, raw)', fmRaw: 'Fat mass (scale, raw)', ffmRaw: 'Fat-free mass (scale, raw)', 
      calFm: 'Anchored on your DEXA of {d}: that week Renpho read {r} % ({rf} of fat), DEXA {x} % ({xf}). Forge corrects every reading’s fat mass by {b}, then divides by your weight.',
      massLow: 'The DEXA weighed you {m} lighter than the scale; that difference is carried so fat-free mass matches the scan.',
      massHigh: 'The DEXA weighed you {m} heavier than the scale; that difference is carried so fat-free mass matches the scan.',
      calBand: 'Uncertainty now ± {sd} points.',
      driftIn: 'New DEXA of {d}: the calibration from {p} predicted {e} %, the scan measured {x} % ({dd} points, {f} of fat), inside the band of ± {sd}. Re-anchored on the new scan.',
      driftOut: 'New DEXA of {d}: the calibration from {p} predicted {e} %, the scan measured {x} % ({dd} points, {f} of fat), outside the band of ± {sd}: the scale’s bias had moved. Re-anchored on the new scan.',
      reanchored: 'Saved. The previous calibration predicted {e} %, the DEXA measured {x} % ({dd} points). Re-anchored.',
      anchored: 'Saved. Your scale is now anchored on this DEXA ({x} %).'
    }
  },
  arena: {
    provisional: 'Provisional — {n} of {of} domains tested', balanceShort: 'Every domain counts, power and upper body at half weight; a weak one drags it down.',
    balanceText: 'Weighted geometric mean of the domains: strength, speed, explosive power and aerobic count fully, power endurance and upper-body endurance count half (machine-bound and overlapping; a narrow slice of strength endurance). It drops hard when one is weak, and stays provisional until all six are tested.',
    leanLeadCal: 'Lean mass {kg} on {d}: DEXA-calibrated scale estimate, anchored on your DEXA of {a}. Each result is divided by the lean mass estimated on its own date.'
  }
};
const FR6 = {
  new: {
    title: 'Ce qui a changé dans cette version', lead: 'La composition corporelle s’appuie désormais sur ton DEXA, pas sur l’estimation de la balance.',
    items: [
      ['Masse grasse ancrée sur le DEXA', 'Les balances surestiment la masse grasse des personnes musclées. Forge mesure maintenant l’écart de masse grasse de la balance face à ton dernier DEXA (mesures à 7 jours près), corrige chaque jour suivant et recalcule les jours précédents. Les mesures brutes ne sont jamais modifiées.'],
      ['Une fourchette honnête', 'La masse grasse s’affiche en fourchette : ± 1 point à l’examen, puis 0,1 point de plus par mois jusqu’au DEXA suivant. Le graphique distingue les points bruts de la balance, la tendance calibrée, la fourchette et tes examens.'],
      ['Nouvel ancrage', 'Quand tu ajoutes un DEXA, Forge t’indique de combien son estimation avait dérivé, puis s’ancre sur le nouvel examen.'],
      ['Masse non grasse partout', 'Métabolisme de repos, maintien, FFMI, protéines, disponibilité énergétique, maintien adaptatif et résultats par kg de masse maigre utilisent la masse non grasse calibrée, avec sa source et sa fourchette.'],
      ['Équilibre pondéré', 'Force, vitesse, explosivité et aérobie comptent pleinement ; puissance-endurance et endurance du haut du corps comptent pour moitié. L’Équilibre reste « provisoire » tant que les six domaines ne sont pas testés.'],
    ]
  },
  strip: { ffm: '{v} ± {sd} {u} non gras · {s}' },
  fuel: { rmrFfm: 'Masse non grasse utilisée : {v} ± {sd} {u} ({s})' },
  phys: {
    comp: {
      band: 'Fourchette {lo}–{hi} % (± {sd} point)',
      how: { dxa: 'DEXA du {d}, prolongé par la balance : médiane de {n} mesures sur 7 jours (balance seule : {r} %).', dxaCal: 'Estimation de la balance calibrée sur DEXA : médiane de {n} mesures sur 7 jours, corrigée par ton DEXA du {d} (balance seule : {r} %). La fourchette s’élargit de 0,1 point par mois jusqu’au prochain examen.' },
      ffm: 'Masse non grasse', lean: 'maigre {v} {u}', pre: 'estimé, avant l’ancrage', anchorK: 'sert d’ancrage à la calibration',
      src: { dxa: 'DEXA', dxaCal: 'estimation calibrée sur DEXA', scale: 'balance connectée non calibrée', est: 'estimation combinée : balance, mètre ruban et formules' },
      srcS: { dxa: 'DEXA', dxaCal: 'calibré DEXA', scale: 'balance', est: 'estimation' },
      ffmiSrc: 'D’après une masse non grasse de {ffm} ({s}).'
    },
    m: { biaRenphoCal: 'Balance Renpho ancrée sur le DEXA : masse grasse {b} (médiane de {n} mesures ; balance seule {r} %)', biaRenphoCalPct: 'Balance Renpho ancrée sur le DEXA : {o} points (médiane de {n} mesures ; balance seule {r} %)' },
    bfh: {
      lgRaw: 'Balance (brut)', lgCal: 'Corrigé DEXA', lgPre: 'Estimé, avant l’ancrage', lgBand: 'Fourchette', lgDxa: 'DEXA',
      noteCal: 'Points gris : les mesures de la balance, conservées telles quelles. Ligne : les mêmes mesures corrigées par ton DEXA (médianes sur 7 jours, puis lissées) ; en pointillés avant le premier examen, où la correction est reportée vers le passé. Zone ombrée : la fourchette, ± 1 point à l’examen, élargie de 0,1 point par mois qui s’en éloigne. Gros points : les examens DEXA.',
      calA: 'Mesures de la balance corrigées par le DEXA du {d}.', lastCal: 'Dernière estimation {v} % ± {sd} le {d} (balance seule {r} %)'
    },
    rp: { bfRaw: 'Masse grasse totale (balance, brute)', fmRaw: 'Masse grasse (kg, balance brute)', ffmRaw: 'Masse non grasse (balance, brute)', 
      calFm: 'Ancrée sur ton DEXA du {d} : cette semaine-là, Renpho indiquait {r} % ({rf} de graisse), le DEXA {x} % ({xf}). Forge corrige la masse grasse de chaque mesure de {b}, puis la divise par ton poids.',
      massLow: 'Le DEXA t’a pesé {m} de moins que la balance ; cet écart est conservé pour que la masse non grasse corresponde à l’examen.',
      massHigh: 'Le DEXA t’a pesé {m} de plus que la balance ; cet écart est conservé pour que la masse non grasse corresponde à l’examen.',
      calBand: 'Incertitude actuelle : ± {sd} point.',
      driftIn: 'Nouveau DEXA du {d} : la calibration du {p} prévoyait {e} %, l’examen a mesuré {x} % ({dd} points, {f} de graisse), dans la fourchette de ± {sd}. Nouvel ancrage sur cet examen.',
      driftOut: 'Nouveau DEXA du {d} : la calibration du {p} prévoyait {e} %, l’examen a mesuré {x} % ({dd} points, {f} de graisse), hors de la fourchette de ± {sd} : le biais de la balance avait bougé. Nouvel ancrage sur cet examen.',
      reanchored: 'Enregistré. La calibration précédente prévoyait {e} %, le DEXA a mesuré {x} % ({dd} points). Nouvel ancrage.',
      anchored: 'Enregistré. Ta balance est maintenant ancrée sur ce DEXA ({x} %).'
    }
  },
  arena: {
    provisional: 'Provisoire — {n} domaines testés sur {of}', balanceShort: 'Chaque domaine compte, puissance et haut du corps pour moitié ; un point faible le tire vers le bas.',
    balanceText: 'Moyenne géométrique pondérée des domaines : force, vitesse, explosivité et aérobie comptent pleinement, puissance-endurance et endurance du haut du corps pour moitié (liées aux machines et redondantes ; une tranche étroite de l’endurance de force). Elle chute dès qu’un domaine est faible, et reste provisoire tant que les six ne sont pas testés.',
    leanLeadCal: 'Masse maigre {kg} le {d} : estimation de la balance calibrée sur ton DEXA du {a}. Chaque résultat est divisé par la masse maigre estimée à sa propre date.'
  }
};
deep(EN, EN5); deep(FR, FR5); deep(EN, EN6); deep(FR, FR6);

/* Honest scores: ranges, old results kept, wider battery, DEXA band tied to weight change (22 Dec 2026) */
const EN7 = {
  new: {
    title: 'What changed in this version', lead: 'The Arena now shows how sure it is, and a score can no longer rise because you skipped a test.',
    items: [
      ['Old results keep counting', 'When a result passes 180 days, the area keeps its latest known level, marked as old. Before, a weak area simply left Balance and the score went up.'],
      ['Ranges, not false precision', 'Every score has a 90 % range: test noise, how the test was done, and the assumptions behind the comparison group. A tier is only given when the whole range fits in it.'],
      ['Form is your usual level', 'Form is now the middle of your last three test days, not the luckiest one. Best ever stays beside it.'],
      ['Stricter “real gain”', 'A new result is compared with your recent level, not your best day, and a battery asks more of each test because it runs many at once.'],
      ['A battery that covers everything', 'Squat, bench, flying 10 m, push-ups and a 5 km run (or VO₂max) join. Do the endurance tests on another day: the session stays open for two weeks.'],
      ['Ranked at the age you were', 'Results are scored at your age on the test day, and a birthday no longer moves a score.'],
      ['DEXA band', 'The band around your body fat now widens mainly when your weight moves, and Forge says when a new scan is worth it. The scan form takes the fat mass printed on the report.'],
    ]
  },
  sig: {
    batteryNever: '*No test battery yet.* A short set of tests under recorded conditions gives every area a current figure.',
    retestDue: '*{n} records* are over 180 days old with nothing newer in the same movement: {list}. They still count, as old results.', retestDue1: '*One record* is over 180 days old with nothing newer in the same movement: {list}. It still counts, as an old result.',
    rescanKg: 'Your weight has moved ~{w}~ since your DEXA. *The body-fat estimate is less sure now:* a new scan would settle it.', rescanDays: 'Your last DEXA is ~{n} months~ old. A new scan would re-anchor the body-fat estimate.',
    act: { physique: 'Open Physique' }
  },
  fuel: { near: 'Close call: {v} % ± {sd} covers the {x} % line where this advice changes to “{m}”. Both are defensible; no need to switch plans over it.' },
  phys: {
    fatKg: 'Fat mass', scanHint: 'From a DEXA report, take the “Total” row: fat, lean (without bone) and bone mineral. With all three, Forge uses those figures instead of the rounded percentage.',
    scanGap: 'These figures do not add up: fat ÷ (fat + lean + bone) gives {a} % of {m}, but you typed {b} %. Check the “Total” row of the report. Save anyway?',
    comp: { how: { dxaCal: 'DEXA-calibrated scale estimate: median of {n} readings in the last 7 days, corrected by your DEXA of {d} (scale alone: {r} %). The band widens with time, and faster when your weight moves.' } },
    bfh: { noteCal: 'Grey dots: the scale’s own readings, stored unchanged. Line: the same readings corrected by your DEXA (7-day medians, then smoothed); dashed before the first scan, where the correction is carried backwards. Shaded: the band (1 SD), narrowest at a scan, wider with every kilo and month away from it. Large dots: DEXA scans.' },
    rp: {
      learned: 'With {n} scans, Forge blends them instead of trusting only the last, and has learned that the scale misreads {s} kg of fat for each kg of weight you move.',
      rescanKg: 'Your weight has moved {w} since the scan. A scale can mistake muscle for fat when weight changes, so the estimate is now ± {sd} points. A new DEXA would settle it.',
      rescanDays: 'The scan is {n} months old. A new DEXA would re-anchor the estimate.',
      tapeOk: 'Tape check: since the scan the scale says {a} points of body fat, the tape {b}. They agree.',
      tapeOff: 'Tape and scale disagree: since the scan the scale says {a} points of body fat, the tape {b}. One of them has drifted; measure again, or book a DEXA.',
      driftIn: 'New DEXA of {d}: the calibration from {p} predicted {e} %, the scan measured {x} % ({dd} points, {f} of fat). That is within what two measurements can differ by (± {sd}).',
      driftOut: 'New DEXA of {d}: the calibration from {p} predicted {e} %, the scan measured {x} % ({dd} points, {f} of fat). That is more than chance explains (± {sd}): the scale’s bias had moved, and the calibration has followed.',
      reanchored: 'Saved. The previous calibration predicted {e} %, the DEXA measured {x} % ({dd} points). Calibration updated.'
    }
  },
  arena: {
    range: '90 % range {lo}–{hi}', tierSpan: 'Two tiers mean that the range covers both ends. More tests, better recorded, narrow it.', bossGap: 'best {now}, {p} % to go',
    oldIn: 'Old results in: {l}', noForm: 'No test in 180 days: last known level', partOld: 'Includes a result from {d}', partial: 'Partial: no {l} test',
    peakProv: 'Provisional — best two of {n} tested domains, out of {of}', peakPartial: 'Provisional — one of the two is only partly tested',
    untestedTip: 'Not tested yet: {l}. The Balance range allows for them; testing them is the surest way to narrow it.', noPopData: 'No data on all adults exist for this area, so it is left out of this comparison.',
    formNow: 'Current level: {v} on {d}', formNowN: 'Current level: {v}, the middle of your last {n} test days (latest {d})', extrap: 'Beyond the published figures: this rank is an extrapolation.', lastIs: 'Latest {v}:',
    choose: '— choose —', sayHow: 'Say how it was measured: it changes what the result is worth.', sayHowL: 'Say how these were measured or timed: {list}.',
    lvlNoise: 'The tier is reached, but the gain over your recent level is still inside measurement noise. Do it again to be sure.',
    famSkip: 'Not counted: same movement family as {ev}, which ranks higher or is more recent. Three variants of one movement measure one quality.',
    cf: { unrec: 'conditions not recorded', noTiming: 'timing method not recorded' },
    toast: { real: 'Saved. {d}: a real gain on your recent level, beyond the noise ({n}).', noise: 'Saved. {d} on your recent level, inside the noise ({n}): no real change yet.', noiseDown: 'Saved. {d} against your recent level, inside the noise ({n}): not a real drop.', drop: 'Saved. {d} against your recent level: a real drop, beyond the noise ({n}).', same: 'Saved. Same as your recent level.' },
    noiseBox: 'Noise of one test: about {te}. Between two single tests, a change must reach {bar} to count as real; with several earlier tests the bar is lower.',
    condLead: 'Leave a field empty if you did not note it. Conditions never move a score: weak or missing ones widen its range and the noise band.',
    lensNoteG: 'Every score is placed against all adults of your sex (and age where the data allow). Lifts and rows come from trained people and are converted with a Forge model. Speed is left out: no data on all adults exist. There is no tier ladder here.',
    formText: 'Form and best ever. Form is the middle of your last three test days (within 180 days of the latest), because the best of many tries keeps rising by luck alone. After 180 days without a test the last known level still counts, marked as old, so skipping a weak test never lifts a score. A re-test is due when a movement has nothing newer than 180 days.',
    lensText: 'Reference populations. The sources compare you with different groups: gym lifters, Concept2 rankers, licensed sprinters, the general population. Forge moves every result to one scale: people who train it (default, with tiers) or all adults. The conversion rests on two assumptions, not data: how many adults train a quality, and how far they are ahead (about 1.5 SD). For jumps, grip and VO₂max that is the largest part of the range you see.',
    confText: 'Ranges and confidence. The range holds the true score about nine times in ten if the model is right. It adds test noise (wider for a stopwatch, a watch VO₂max, a 1RM from many reps, or conditions you did not record) and the comparison-group assumptions. Confidence never changes the score itself. Areas you have not tested are allowed anywhere from 10 to 90 in the Balance range.',
    batLead: 'Twelve short tests every quarter under the same recorded conditions, over two days: jumps, sprints, 505, squat, bench, pull-ups and push-ups first; a 2 km row and a 5 km run (or VO₂max) on another day. Every area gets a current result, and each change is checked against measurement noise.',
    batNever: 'No battery yet. Plan about two hours, plus the endurance tests on another day.',
    batOpen: 'Still open: {l}. Add them within two weeks of the first test.', batGoOn: 'Continue the battery', batContinue: 'Continuing the battery of {d}: only the missing tests are listed.',
    batSum: 'Real gains: {r}. Real drops: {d}. Results compared: {n}. The bar rises with the number of tests, so that a false gain anywhere in the session stays unlikely (about 1 in 10).',
    batSteps: ['Same time of day, same place, same shoes as last time. Nothing hard in the 48 hours before.', 'Warm up 15 minutes: easy cardio, mobility, build-up jumps and strides.', 'Countermovement jump and broad jump: best of three, a minute between tries.', '10 and 30 m from a standing start (one run timed at both marks if you can). With gates at 20 and 30 m, the last 10 m of that run is close to your flying 10 m. Then the 505 on each turning leg: two tries each, 3 minutes between.', 'Squat, then bench press: a heavy single or a 3–5 rep max. Deadlift, trap bar or mid-thigh pull can replace the squat, but the last two are not ranked.', 'One all-out set of pull-ups, dead hang to chin over the bar, then one of push-ups.', 'Another day, rested: 2,000 m on the rowing machine. A third day: 5 km run, all out, or a VO₂max test.'],
    batWhy: 'Why a battery: tested the same way each time, the change from one quarter to the next is about you, not about the day. The order goes from the least to the most fatiguing, and endurance gets its own day because it would spoil the sprints.'
  }
};
const FR7 = {
  new: {
    title: 'Ce qui a changé dans cette version', lead: 'L’Arène montre maintenant son degré de certitude, et un score ne peut plus monter parce que tu as sauté un test.',
    items: [
      ['Les vieux résultats comptent encore', 'Quand un résultat dépasse 180 jours, le domaine garde son dernier niveau connu, signalé comme ancien. Avant, un domaine faible quittait l’Équilibre et le score montait.'],
      ['Des fourchettes, pas de fausse précision', 'Chaque score a une fourchette à 90 % : bruit du test, façon de tester, hypothèses sur le groupe de comparaison. Un rang n’est donné que si toute la fourchette y tient.'],
      ['La forme, c’est ton niveau habituel', 'La forme est désormais le milieu de tes trois derniers jours de test, pas le plus chanceux. Le meilleur à vie reste à côté.'],
      ['« Vrai progrès » plus exigeant', 'Un nouveau résultat est comparé à ton niveau récent, pas à ton meilleur jour, et une batterie exige plus de chaque test car elle en enchaîne beaucoup.'],
      ['Une batterie qui couvre tout', 'Squat, développé couché, 10 m lancé, pompes et 5 km (ou VO₂max) s’ajoutent. Fais l’endurance un autre jour : la séance reste ouverte deux semaines.'],
      ['Classé à l’âge du test', 'Les résultats sont notés à ton âge le jour du test, et un anniversaire ne fait plus bouger un score.'],
      ['Fourchette DEXA', 'La fourchette de masse grasse s’élargit surtout quand ton poids bouge, et Forge te dit quand un nouvel examen vaut le coup. Le formulaire accepte la masse grasse imprimée sur le compte rendu.'],
    ]
  },
  sig: {
    batteryNever: '*Pas encore de batterie de tests.* Une courte série de tests dans des conditions notées donne à chaque domaine un chiffre actuel.',
    retestDue: '*{n} records* ont plus de 180 jours, sans rien de plus récent dans le même mouvement : {list}. Ils comptent encore, comme résultats anciens.', retestDue1: '*Un record* a plus de 180 jours, sans rien de plus récent dans le même mouvement : {list}. Il compte encore, comme résultat ancien.',
    rescanKg: 'Ton poids a bougé de ~{w}~ depuis ton DEXA. *L’estimation de masse grasse est moins sûre :* un nouvel examen trancherait.', rescanDays: 'Ton dernier DEXA date de ~{n} mois~. Un nouvel examen recalerait l’estimation de masse grasse.',
    act: { physique: 'Ouvrir Physique' }
  },
  fuel: { near: 'Cas limite : {v} % ± {sd} couvre le seuil de {x} % où ce conseil devient « {m} ». Les deux se défendent ; inutile de changer de plan pour ça.' },
  phys: {
    fatKg: 'Masse grasse', scanHint: 'Sur un compte rendu DEXA, prends la ligne « Total » : graisse, maigre (sans l’os) et contenu minéral osseux (CMO). Avec les trois, Forge utilise ces chiffres au lieu du pourcentage arrondi.',
    scanGap: 'Ces chiffres ne collent pas : graisse ÷ (graisse + maigre + os) donne {a} % de {m}, mais tu as saisi {b} %. Vérifie la ligne « Total » du compte rendu. Enregistrer quand même ?',
    comp: { how: { dxaCal: 'Estimation de la balance calibrée sur DEXA : médiane de {n} mesures sur 7 jours, corrigée par ton DEXA du {d} (balance seule : {r} %). La fourchette s’élargit avec le temps, et plus vite quand ton poids bouge.' } },
    bfh: { noteCal: 'Points gris : les mesures de la balance, conservées telles quelles. Ligne : les mêmes mesures corrigées par ton DEXA (médianes sur 7 jours, puis lissées) ; en pointillés avant le premier examen, où la correction est reportée vers le passé. Zone ombrée : la fourchette (1 écart-type), la plus étroite à l’examen, plus large à chaque kilo et chaque mois qui s’en éloigne. Gros points : les examens DEXA.' },
    rp: {
      learned: 'Avec {n} examens, Forge les combine au lieu de ne croire que le dernier, et a appris que la balance se trompe de {s} kg de graisse par kg de poids pris.',
      rescanKg: 'Ton poids a bougé de {w} depuis l’examen. Une balance peut prendre du muscle pour de la graisse quand le poids change : l’estimation est maintenant à ± {sd} points. Un nouveau DEXA trancherait.',
      rescanDays: 'L’examen date de {n} mois. Un nouveau DEXA recalerait l’estimation.',
      tapeOk: 'Contrôle au mètre ruban : depuis l’examen, la balance indique {a} points de masse grasse, le ruban {b}. Ils concordent.',
      tapeOff: 'Ruban et balance divergent : depuis l’examen, la balance indique {a} points de masse grasse, le ruban {b}. L’un des deux a dérivé ; remesure, ou prévois un DEXA.',
      driftIn: 'Nouveau DEXA du {d} : la calibration du {p} prévoyait {e} %, l’examen a mesuré {x} % ({dd} points, {f} de graisse). C’est l’écart normal entre deux mesures (± {sd}).',
      driftOut: 'Nouveau DEXA du {d} : la calibration du {p} prévoyait {e} %, l’examen a mesuré {x} % ({dd} points, {f} de graisse). C’est plus que le hasard (± {sd}) : le biais de la balance avait bougé, et la calibration a suivi.',
      reanchored: 'Enregistré. La calibration précédente prévoyait {e} %, le DEXA a mesuré {x} % ({dd} points). Calibration mise à jour.'
    }
  },
  arena: {
    range: 'fourchette à 90 % : {lo}–{hi}', tierSpan: 'Deux rangs : la fourchette va de l’un à l’autre. Plus de tests, mieux notés, la resserrent.', bossGap: 'record {now}, encore {p} %',
    oldIn: 'Résultats anciens : {l}', noForm: 'Aucun test en 180 jours : dernier niveau connu', partOld: 'Inclut un résultat du {d}', partial: 'Partiel : aucun test de {l}',
    peakProv: 'Provisoire — deux meilleurs des {n} domaines testés, sur {of}', peakPartial: 'Provisoire — l’un des deux n’est testé qu’en partie',
    untestedTip: 'Pas encore testé : {l}. La fourchette de l’Équilibre en tient compte ; les tester est le plus sûr moyen de la resserrer.', noPopData: 'Aucune donnée sur l’ensemble des adultes pour ce domaine : il est exclu de cette comparaison.',
    formNow: 'Niveau actuel : {v} le {d}', formNowN: 'Niveau actuel : {v}, le milieu de tes {n} derniers jours de test (dernier le {d})', extrap: 'Au-delà des chiffres publiés : ce classement est une extrapolation.', lastIs: 'Dernier : {v},',
    choose: '— choisir —', sayHow: 'Indique comment c’était mesuré : cela change la valeur du résultat.', sayHowL: 'Indique comment ces tests ont été mesurés ou chronométrés : {list}.',
    lvlNoise: 'Le rang est atteint, mais le gain sur ton niveau récent reste dans le bruit de mesure. Refais-le pour être sûr.',
    famSkip: 'Non compté : même famille de mouvement que {ev}, mieux classé ou plus récent. Trois variantes d’un mouvement mesurent une seule qualité.',
    cf: { unrec: 'conditions non notées', noTiming: 'chronométrage non noté' },
    toast: { real: 'Enregistré. {d} : un vrai progrès sur ton niveau récent, au-delà du bruit ({n}).', noise: 'Enregistré. {d} sur ton niveau récent, dans le bruit ({n}) : pas encore de vrai changement.', noiseDown: 'Enregistré. {d} face à ton niveau récent, dans le bruit ({n}) : pas une vraie baisse.', drop: 'Enregistré. {d} face à ton niveau récent : une vraie baisse, au-delà du bruit ({n}).', same: 'Enregistré. Identique à ton niveau récent.' },
    noiseBox: 'Bruit d’un test : environ {te}. Entre deux tests isolés, un changement doit atteindre {bar} pour être réel ; avec plusieurs tests antérieurs, le seuil est plus bas.',
    condLead: 'Laisse vide ce que tu n’as pas noté. Les conditions ne déplacent jamais un score : faibles ou absentes, elles élargissent sa fourchette et la marge de bruit.',
    lensNoteG: 'Chaque score est placé face à tous les adultes de ton sexe (et de ton âge quand les données le permettent). Charges et rameur viennent de pratiquants et sont convertis avec un modèle de Forge. La vitesse est exclue : aucune donnée sur l’ensemble des adultes. Pas d’échelle de rangs ici.',
    formText: 'Forme et meilleur à vie. La forme est le milieu de tes trois derniers jours de test (à moins de 180 jours du dernier), car le meilleur de nombreux essais monte par simple chance. Après 180 jours sans test, le dernier niveau connu compte encore, signalé comme ancien : sauter un test faible ne fait jamais monter un score. Un retest est à faire quand un mouvement n’a rien de plus récent que 180 jours.',
    lensText: 'Populations de référence. Les sources te comparent à des groupes différents : pratiquants de salle, classés Concept2, sprinteurs licenciés, population générale. Forge ramène chaque résultat sur une seule échelle : ceux qui s’entraînent (par défaut, avec les rangs) ou tous les adultes. La conversion repose sur deux hypothèses, pas sur des données : la part d’adultes qui travaillent une qualité, et leur avance (environ 1,5 écart-type). Pour les sauts, la préhension et la VO₂max, c’est la plus grande part de la fourchette affichée.',
    confText: 'Fourchettes et fiabilité. La fourchette contient le vrai score environ neuf fois sur dix si le modèle est juste. Elle additionne le bruit du test (plus large au chrono manuel, pour une VO₂max de montre, un 1RM tiré de nombreuses répétitions ou des conditions non notées) et les hypothèses sur le groupe de comparaison. La fiabilité ne change jamais le score lui-même. Un domaine non testé peut se situer n’importe où entre 10 et 90 dans la fourchette de l’Équilibre.',
    batLead: 'Douze tests courts chaque trimestre, dans les mêmes conditions notées, sur deux jours : sauts, sprints, 505, squat, développé couché, tractions et pompes d’abord ; 2 km de rameur et 5 km de course (ou VO₂max) un autre jour. Chaque domaine reçoit un résultat actuel, et chaque évolution est comparée au bruit de mesure.',
    batNever: 'Pas encore de batterie. Prévois environ deux heures, plus l’endurance un autre jour.',
    batOpen: 'Encore à faire : {l}. Ajoute-les dans les deux semaines qui suivent le premier test.', batGoOn: 'Continuer la batterie', batContinue: 'Suite de la batterie du {d} : seuls les tests manquants sont listés.',
    batSum: 'Vrais progrès : {r}. Vraies baisses : {d}. Résultats comparés : {n}. Le seuil monte avec le nombre de tests, pour qu’un faux progrès dans la séance reste improbable (environ 1 sur 10).',
    batSteps: ['Même heure, même lieu, mêmes chaussures que la dernière fois. Rien de dur dans les 48 heures avant.', 'Échauffement 15 minutes : cardio facile, mobilité, sauts et accélérations progressifs.', 'Saut avec contre-mouvement et saut en longueur : meilleur de trois, une minute entre les essais.', '10 et 30 m départ debout (une seule course chronométrée aux deux repères si possible). Avec des cellules à 20 et 30 m, les 10 derniers mètres sont proches de ton 10 m lancé. Puis le 505 sur chaque jambe d’appui : deux essais chacun, 3 minutes entre.', 'Squat, puis développé couché : une charge lourde sur 1 ou un max sur 3–5 répétitions. Soulevé de terre, trap bar ou tirage mi-cuisse peuvent remplacer le squat, mais les deux derniers ne sont pas classés.', 'Une série maximale de tractions, bras tendus jusqu’au menton au-dessus de la barre, puis une de pompes.', 'Un autre jour, reposé : 2 000 m au rameur. Un troisième jour : 5 km de course à fond, ou un test de VO₂max.'],
    batWhy: 'Pourquoi une batterie : testé chaque fois de la même façon, l’écart d’un trimestre à l’autre parle de toi, pas du jour. L’ordre va du moins fatigant au plus fatigant, et l’endurance a son propre jour car elle gâcherait les sprints.'
  }
};
deep(EN, EN7); deep(FR, FR7);

/* Assault bike peak watts (22 Dec 2026) */
EN.new.items.unshift(['Assault bike peak watts', 'New in Explosive power: enter the highest watts of a short all-out sprint. No ranking of Assault bike users exists, so it is an estimate and counts half.']);
FR.new.items.unshift(['Pic de watts sur Assault bike', 'Nouveau en Puissance explosive : saisis les watts les plus hauts d’un sprint court à fond. Aucun classement d’utilisateurs n’existe : c’est une estimation, qui compte moitié.']);
deep(EN, { arena: {
  ev: { ab6: 'Assault bike peak watts' },
  ab6Rank: '{wkg} W/kg ≈ {leg} W with the legs alone ≈ a BikeErg 1,000 m in {t} ({w} W). Estimated, counts half in Explosive power.',
  ab6Std: 'No public ranking of peak watts exists for this bike. Arms and legs push together, so Forge divides your watts by 1.37 (the same people reached 426 W on an AssaultBike and 311 W on a leg-only bike) and ranks the result like a Wattbike 6-second peak. Another study puts the gap nearer 1.15: if that fits sprints better, your real rank is higher, and the range shows it.',
  how: { ab6: 'Warm up 10 minutes with two or three short sprints. From a slow roll, go all-out for 6 to 10 seconds, pushing and pulling with the arms too. The WATTS box shows live power and falls to 0 when you stop, so film the screen and enter the highest number. Best of two or three, three minutes apart. Air bikes differ: compare results from the same model only.' },
  tips: { ab6: ['Sprint fresh: 4–6 all-out efforts of 6–10 s with 3 min of rest, once or twice a week.', 'Use the arms: push and pull hard from the first turn, with the trunk braced.', 'Fan resistance climbs steeply with speed, so a few more RPM at the top are worth many watts.'] }
} });
deep(FR, { arena: {
  ev: { ab6: 'Assault bike pic de watts' },
  ab6Rank: '{wkg} W/kg ≈ {leg} W avec les jambes seules ≈ un 1 000 m BikeErg en {t} ({w} W). Estimé, compte moitié en Puissance explosive.',
  ab6Std: 'Aucun classement public des pics de watts n’existe pour ce vélo. Bras et jambes poussent ensemble : Forge divise tes watts par 1,37 (les mêmes personnes ont atteint 426 W sur un AssaultBike et 311 W sur un vélo jambes seules) et classe le résultat comme un pic Wattbike sur 6 secondes. Une autre étude situe l’écart plutôt vers 1,15 : si cela convient mieux aux sprints, ton vrai rang est plus haut, et la fourchette le montre.',
  how: { ab6: 'Échauffe-toi 10 minutes avec deux ou trois sprints courts. Lancé doucement, pars à fond 6 à 10 secondes, en poussant et tirant aussi avec les bras. La case WATTS affiche la puissance en direct et retombe à 0 à l’arrêt : filme l’écran et saisis le chiffre le plus haut. Meilleur de deux ou trois essais, à trois minutes d’intervalle. Les vélos à air diffèrent : ne compare que des résultats du même modèle.' },
  tips: { ab6: ['Sprinte frais : 4 à 6 efforts maximaux de 6–10 s avec 3 min de repos, une ou deux fois par semaine.', 'Sers-toi des bras : pousse et tire fort dès le premier tour, tronc gainé.', 'La résistance du ventilateur grimpe très vite avec la vitesse : quelques tours/min de plus au sommet valent beaucoup de watts.'] }
} });

/* Foundations (Jan 2027): fibre, plants, digestion, supplements, blood tests. Copy rules: no diagnosis, no advice on supplements,
   no verdict on a blood value, nothing that reads as a punishment, and no calorie figure in the *No variants (calm mode). */
EN.new.items.unshift(
  ['Foundations, a new view in Fuel', 'Fibre with a gradual target, vegetables and distinct plants, digestion, supplements you already take, and blood-test dates. Each stands alone; there is no overall health score.'],
  ['More from MyFitnessPal', 'Fibre, sugar, saturated fat, sodium, potassium, calcium, iron and vitamin C now come in through Apple Health. Settings → MyFitnessPal shows what to allow; your current Shortcut keeps working as it is.'],
  ['Forge says which days it trusts', 'Medians use fully logged days only, always with the number of days behind them. Implausible values, such as 70 g of fibre, are flagged and wait for your word.'],
  ['If you are signed in', 'Foundations entries sync with your account like the rest of Forge. Settings → Sync lists exactly what is included.']);
FR.new.items.unshift(
  ['Fondations, une nouvelle vue dans Énergie', 'Les fibres avec un objectif progressif, les légumes et la variété végétale, la digestion, les compléments que tu prends déjà et les dates de bilans sanguins. Chaque pilier se lit seul : aucune note de santé globale.'],
  ['Plus de données de MyFitnessPal', 'Fibres, sucres, graisses saturées, sodium, potassium, calcium, fer et vitamine C arrivent maintenant par Apple Santé. Réglages → MyFitnessPal indique quoi autoriser ; ton Raccourci actuel continue de fonctionner tel quel.'],
  ['Forge dit quels jours il retient', 'Les médianes n’utilisent que les journées saisies en entier, toujours avec le nombre de jours derrière. Une valeur peu plausible, comme 70 g de fibres, est signalée et attend ta décision.'],
  ['Si tu es connecté à ton compte', 'Les saisies de Fondations se synchronisent comme le reste de Forge. Réglages → Synchronisation en donne la liste exacte.']);
deep(EN, {
  new: { lead: 'Foundations: the habits behind the numbers, each with its own small panel.' },
  fuel: { logBasic: 'Basics', logNut: 'Fibre and minerals', logNutNone: 'No fibre or mineral values yet. They arrive with the next import once MyFitnessPal is allowed to share them, or tap a day to type them.', moreFields: 'Fibre, sugar, minerals', moreHint: 'Empty means unknown. A value you type here wins over later imports; clear it to let the import back in.', badNum: 'That is not a number Forge can read.' },
  hs: { toFound: 'Fibre, plants, digestion, supplements and blood tests: Foundations' },
  set: { mfpFibre: 'Fibre found on {n} of the last 28 days (latest {d})', mfpFibreNo: 'No fibre imported yet: see the first step' },
  found: {
    nav: 'What to show in Fuel', navPlan: 'Calories and plan', navFound: 'Foundations',
    lead: 'The habits behind the numbers. Each panel stands alone: Forge never blends them into one health score.',
    n: { fi: 'Fibre', su: 'Sugar', sf: 'Saturated fat', na: 'Sodium', k: 'Potassium', ca: 'Calcium', fe: 'Iron', vc: 'Vitamin C', kcal: 'Calories' },
    ck: { title: 'Check-in', today: 'Today', hint: 'All optional. Anything you leave empty stays unknown, never zero.', prev: 'Previous day', next: 'Next day', comfort: 'Digestion', lo: '1 uncomfortable', hi: '5 at ease', score: 'Comfort {n} of 5', flags: 'Anything to note?', veg: 'Vegetable portions', vegH: 'About a handful each', less: 'One portion less', more: 'One portion more', plants: 'Plants eaten', plantsH: 'Vegetables, fruit, pulses, whole grains, nuts, seeds, herbs. Each counts once a week.', plantPh: 'tomato, lentils, oats', plantAdd: 'Add', plantDel: 'Remove {p}', again: 'Eaten lately, not yet this week', note: 'Notes', noteD: 'About digestion', noteV: 'About food', sups: 'Supplements' },
    fl: { fine: 'Nothing to report', bloat: 'Bloating', slow: 'Slow transit', urgent: 'Urgency', reflux: 'Reflux' },
    cov: '{n} complete days of the last {m}', cov1: '1 complete day of the last {m}', cov0: 'no complete day in the last {m}', covNo: '{x} more without a value', covS: '{n} of {m} days complete', vsS: '{d} vs the 28 before', dShort: '{n} of {m} days', d7: '7 days', d28: '28 days', median: 'median', same: 'no change', vsPrev: '{d} on the {m} days before',
    fibre: {
      title: 'Fibre', perDay: 'g a day', noKpi: 'Not enough complete days yet', noKpiT: 'A 7-day median needs 4 complete days with fibre; there are {n}. Forge would rather say nothing than guess.', on: 'At or above {g} g', onV: '{n} / {m}', onS: 'complete days', onNo: 'no target yet', last: 'Latest day', chart: 'Fibre per day over the last 28 days', lg: { full: 'complete day', part: 'partial day, not counted', out: 'flagged, not counted', gap: 'no value', target: 'target' },
      empty: 'No fibre data yet', emptyT: 'Two steps bring it in:', emptyA: ['In the Health app, allow MyFitnessPal to write Fiber (Settings → MyFitnessPal has the steps).', 'Add a Fiber search to your Forge Shortcut, or import the full Health export.'], emptyB: 'Or type it for any day.', setup: 'Open the set-up', typeIt: 'Type today’s fibre'
    },
    ramp: {
      title: 'Your target', none: 'No target set', start: 'Your starting point is ~{b} g~ a day, the median of {n} complete days. Forge suggests ~{g} g~ first, then small steps.', startTop: 'You already eat about ~{b} g~ a day, as much as the ramp aims for. Forge can simply hold ~{g} g~ as your target.', startB: 'Start at {g} g', need: 'A starting point needs 10 complete days with fibre in the last 28; there are {n}. Until then you can set your own target below.',
      wait: '~{g} g~ a day for now. The next step, {x} g, can come in {d} days at the earliest.', wait1: '~{g} g~ a day for now. The next step, {x} g, can come tomorrow at the earliest.',
      coverage: 'Stay at ~{g} g~. Only {n} of the last 14 days are complete; 7 are needed before the next step.', adherence: 'Stay at ~{g} g~. Your median since then is {m} g, so the next step waits until {g} g feels normal. No hurry.', ask: 'Two weeks at ~{g} g~ and your logs are there. One comfort score is missing before the next step.', comfort: 'Stay at ~{g} g~. Your check-ins were not comfortable enough to add more, and holding is the right pace here.',
      back: 'Your last check-ins were uncomfortable. Going back to ~{x} g~ for two weeks is an easy way to settle; the ramp picks up again from there.', up: 'Two weeks at {g} g, target met and digestion fine. ~{x} g~ is next whenever you like.', top: 'You are at the end of the ramp. Hold ~{g} g~ for as long as it suits you.', paused: 'Paused at ~{g} g~. Nothing is lost; resume when it suits you.', manual: 'Your own target: ~{g} g~ a day. Forge will not change it.',
      upB: 'Go to {g} g', backB: 'Go back to {g} g', pause: 'Pause', resume: 'Resume', stop: 'Remove the target', path: 'Steps of the ramp', own: 'My own target (g a day)', ownH: 'Leave empty to follow the ramp.', settings: 'Change the target', saved: 'Target: {g} g a day', cleared: 'Target removed',
      ref: 'Long-term reference: about {g} g a day for you (14 g per 1,000 kcal, never shown above 40 g). It is a reference, not a prescription.', refNo: 'For orientation: 25 g a day is considered enough for normal bowel function in adults. It is a reference, not a prescription.'
    },
    tips: { title: 'Raising fibre comfortably', items: ['Add a little at a time: at most 5 g a day more every two weeks.', 'Drink enough water; fibre needs it to do its work.', 'Avoid a very large helping of fibre right before training or bed.', 'More fibre means more food and water in the gut, so the scale can go up for a while. Judge the first two weeks by your waist, your comfort and the 7-day weight trend, not by single weigh-ins.'] },
    q: {
      title: 'Days that do not count, and why', all: 'All of the last 28 days count.', complete: 'Complete', partial: 'Partial', missing: 'No food log', outlier: 'Flagged', missingL: 'No food log on {d}. These days are unknown, not zero.', count: 'That was my whole day', undo: 'Do not count it', okd: 'Counted, because you said this was your whole day.',
      low: '{k} kcal logged, under the {m} kcal Forge expects of a full day.', lowNo: 'The food log looks unfinished.', noMacros: 'No {x} that day, so the log looks incomplete.', macroGap: 'Protein, carbs and fat explain only {p} % of the calories. The rest was probably added as plain calories, which carry no fibre.', macroGapNo: 'Most of the day was logged without protein, carbs and fat, so its fibre is unknown.',
      flagT: 'Please check', flagL: '{d}: ~{v}~ {n}.', high: 'That is more than people normally reach in a day.', dense: 'That is a lot for the {k} kcal logged.', denseNo: 'That is a lot for what was logged that day.', overCarbs: 'That is more sugar than carbohydrates, which cannot be.', overFat: 'That is more saturated fat than fat, which cannot be.', kcalNo: '{d}: the energy total looks too high.', keep: 'It is right', fix: 'Correct it', more: 'and {n} more', note: 'Often a wrong portion or database entry. Until you decide, the whole day stays out of the medians; the value itself is kept.', kept: 'Kept. The day now counts.'
    },
    plants: { title: 'Plants', lead: 'Counted from what you enter. Grams of fibre say nothing about which plants they came from.', div: 'Different plants', divS: 'this week', veg: 'Vegetable portions', vegS: '{n} days entered this week', vegS1: '1 day entered this week', none: 'nothing entered this week', trend: 'The last 8 weeks', trendP: 'Different plants a week', trendV: 'Vegetable portions a week', empty: 'Nothing entered yet. Add plants or portions in the check-in above: a few seconds, whenever you think of it.', noEntry: 'no entry', wk: 'Week of {d}: {v}' },
    dig: { title: 'Digestion', empty: 'No check-in yet. One tap a day in the check-in above is enough; 1 is uncomfortable, 5 is at ease.', s7: 'Last 7 days', s28: 'Last 28 days', of5: 'of 5', n: '{n} check-ins', n1: '1 check-in', n0: 'no check-in', chart: 'Comfort per day over the last 28 days, 1 to 5', lgC: 'comfort score', lgS: 'with a symptom noted', table: 'Comfort beside fibre, week by week', wk: 'Week', target: 'Target', comfort: 'Comfort', flags: 'Noted in 28 days', move: 'Comfort went from {a} to {b} in the week fibre went from {x} to {y} g.', notCause: 'They moved together; that alone does not show that one caused the other.', care: 'Forge cannot tell you why digestion changes. If symptoms are strong or last, talk to a doctor.' },
    sup: {
      title: 'Supplements', lead: 'A record of what you decided to take. Forge never suggests starting, stopping or changing a dose.', empty: 'Nothing here yet. Add what you already take, in your own words.', add: 'Add a supplement', edit: 'Edit supplement', name: 'Name', namePh: 'as on the label', dose: 'Dose', unit: 'Unit', unitPh: 'g, mg, capsule', why: 'Why I take it', whyPh: 'in your own words', time: 'When', days: 'Days', start: 'Started', review: 'Look at it again on', test: 'Linked blood test', none: 'none', state: 'Status', stopWhy: 'Why I stopped', needName: 'Give it a name first.', needDay: 'Pick at least one day.',
      tm: { any: 'any time', morning: 'morning', meal: 'with a meal', training: 'around training', evening: 'evening' }, st: { active: 'Active', paused: 'Paused', stopped: 'Stopped' }, taken: 'Taken', skipped: 'Skipped', every: 'every day', rest: 'Paused and stopped',
      adh: '{p} % taken', adhS: '{t} of {k} days with an answer', unk: '{n} not recorded', adhA: '{t} of {k} answers', adhNone: 'nothing recorded yet', all: 'All together', reviewDue: 'You wanted to look at this again on {d}', reviewOn: 'look again on {d}', since: 'since {d}', stoppedOn: 'stopped {d}', how: 'How adherence is counted', howT: 'Taken days divided by days with an answer. A day without an answer is shown as “not recorded” and never counted as skipped. Days off the schedule, before the start or during a pause are left out. Today counts once you answer.', del: 'Delete this supplement and its history?', none2: 'Nothing scheduled this day.'
    },
    fq: { title: 'Food quality', lead: 'What you logged, without a verdict: medians of complete days.', none: 'No sugar, saturated fat, sodium or potassium values yet.' },
    mi: { title: 'Micronutrients', lead: 'Logged intake only. Food databases often leave minerals and vitamins out, so real intake is usually higher. These figures cannot show a deficiency.', none: 'No calcium, iron or vitamin C values yet.' },
    nut: { how: 'They come with the same import as fibre: allow MyFitnessPal to write them to Apple Health, add the searches to the Shortcut or import the full export. You can also type them in the daily log.', w: 'Nutrient', cap: 'Under each median: the days it rests on, then the change on the same number of days before, when both are well covered.', latest: 'latest {v}, {d}' },
    blood: {
      title: 'Blood tests', lead: 'Dates and reminders. Forge stores what you type and does not interpret it.', empty: 'No test entered yet. Add the last one, or the date of the next.', add: 'Add a blood test', edit: 'Edit blood test', date: 'Date', name: 'Test or panel', namePh: 'as your lab calls it', next: 'Next due', nextH: 'Optional. Forge reminds you on Today a week before.', note: 'Note', last: 'Last', due: 'Next due', none: 'not set', planned: 'planned', over: 'since {d}', vals: 'Values from your report', valsH: 'Optional. Copy them as printed, with the unit and the lab’s reference range. Forge keeps them word for word and draws no conclusion.', m: 'Marker', v: 'Value', u: 'Unit', ref: 'Reference range on the report', addVal: 'Add a value', needName: 'Give the test a name first.', typed: 'typed by you', list: 'All entries', del: 'Delete this blood test?', talk: 'Questions about a result belong with the doctor who ordered it.', nv: '{n} values'
    },
    rec: { title: 'Recovery', lead: 'Measured elsewhere, shown here only for context.', sleep: 'Sleep', sleepV: '{m} a night', sleepS: '{n} nights, from Nocturne', rhr: 'Resting heart rate', hrv: 'Heart-rate variability', bpm: 'bpm', ms: 'ms', s: '7 days; {b} over the 28 days before', none: 'No sleep or resting heart rate to show yet.', toHs: 'Healthspan markers: Physique', toNoc: 'Open Nocturne' },
    today: { k: 'Foundations', open: 'Open Foundations', later: 'Remind me in a week', blood: '{n}: next test due on ~{d}~.', bloodOver: '{n}: the test you planned for ~{d}~ is due.', bloodB: 'Open blood tests', sups: 'Supplements today', sups1: 'One supplement today', cover: 'Only ~{n} of the last 7 days~ are fully logged, so your fibre trend is on hold. Nothing else is affected.', coverB: 'See which days', up: 'Fibre: two comfortable weeks at {g} g. ~{x} g~ is next whenever you like.', back: 'Fibre: your last check-ins were uncomfortable. ~{x} g~ for two weeks would be an easy step back.', ask: 'Fibre: two weeks at ~{g} g~. How is digestion today?' },
    how: 'What Foundations is, and is not', howT: ['Foundations collects a few everyday habits and shows how complete the picture is. It does not diagnose anything, it is not medical advice, and it has no overall score.', 'Medians use complete days up to yesterday. A day is complete when its calories and macros look like a whole day; if you ate little that day and say so, it counts.', 'Fibre above 60 g a day, or above 25 g per 1,000 kcal, is flagged until you confirm or correct it.', 'The fibre target rises by at most 5 g every 14 days, and only if you reached it and digestion was fine. It never rises on its own: you tap.', 'When you are signed in, these entries sync with your account like the rest of Forge.'], howNo: ['Foundations collects a few everyday habits and shows how complete the picture is. It does not diagnose anything, it is not medical advice, and it has no overall score.', 'Medians use fully logged days up to yesterday. If a day looks unfinished but was your whole day, say so and it counts.', 'Very high fibre values are flagged until you confirm or correct them.', 'The fibre target rises by at most 5 g every 14 days, and only if you reached it and digestion was fine. It never rises on its own: you tap.', 'When you are signed in, these entries sync with your account like the rest of Forge.'],
    plantList: ['apple', 'asparagus', 'aubergine', 'avocado', 'banana', 'barley', 'basil', 'beetroot', 'black beans', 'blueberry', 'broccoli', 'Brussels sprouts', 'cabbage', 'carrot', 'cauliflower', 'chickpeas', 'courgette', 'cucumber', 'garlic', 'kale', 'kidney beans', 'leek', 'lentils', 'lettuce', 'mushroom', 'oats', 'onion', 'orange', 'parsley', 'peas', 'pear', 'pepper', 'pumpkin', 'quinoa', 'raspberry', 'rye', 'spinach', 'strawberry', 'sweet potato', 'tomato', 'walnut', 'almond', 'flaxseed', 'chia']
  }
});
deep(FR, {
  new: { lead: 'Fondations : les habitudes derrière les chiffres, chacune dans son petit panneau.' },
  fuel: { logBasic: 'Essentiel', logNut: 'Fibres et minéraux', logNutNone: 'Pas encore de fibres ni de minéraux. Ils arriveront au prochain import une fois MyFitnessPal autorisé à les partager ; tu peux aussi toucher un jour pour les saisir.', moreFields: 'Fibres, sucres, minéraux', moreHint: 'Vide veut dire inconnu. Une valeur saisie ici l’emporte sur les imports suivants ; efface-la pour laisser revenir l’import.', badNum: 'Forge ne reconnaît pas ce nombre.' },
  hs: { toFound: 'Fibres, végétaux, digestion, compléments et bilans sanguins : Fondations' },
  set: { mfpFibre: 'Fibres trouvées sur {n} des 28 derniers jours (dernière : {d})', mfpFibreNo: 'Aucune fibre importée pour l’instant : voir la première étape' },
  found: {
    nav: 'Que montrer dans Énergie', navPlan: 'Calories et plan', navFound: 'Fondations',
    lead: 'Les habitudes derrière les chiffres. Chaque panneau se lit seul : Forge ne les fond jamais en une note de santé.',
    n: { fi: 'Fibres', su: 'Sucres', sf: 'Graisses saturées', na: 'Sodium', k: 'Potassium', ca: 'Calcium', fe: 'Fer', vc: 'Vitamine C', kcal: 'Calories' },
    ck: { title: 'Relevé du jour', today: 'Aujourd’hui', hint: 'Tout est facultatif. Ce que tu laisses vide reste inconnu, jamais zéro.', prev: 'Jour précédent', next: 'Jour suivant', comfort: 'Digestion', lo: '1 inconfortable', hi: '5 à l’aise', score: 'Confort {n} sur 5', flags: 'Quelque chose à noter ?', veg: 'Portions de légumes', vegH: 'Une poignée environ chacune', less: 'Une portion de moins', more: 'Une portion de plus', plants: 'Végétaux mangés', plantsH: 'Légumes, fruits, légumineuses, céréales complètes, noix, graines, herbes. Chacun compte une fois par semaine.', plantPh: 'tomate, lentilles, avoine', plantAdd: 'Ajouter', plantDel: 'Retirer {p}', again: 'Mangés récemment, pas encore cette semaine', note: 'Notes', noteD: 'Sur la digestion', noteV: 'Sur l’alimentation', sups: 'Compléments' },
    fl: { fine: 'Rien à signaler', bloat: 'Ballonnements', slow: 'Transit lent', urgent: 'Envies pressantes', reflux: 'Reflux' },
    cov: '{n} jours complets sur les {m} derniers', cov1: '1 jour complet sur les {m} derniers', cov0: 'aucun jour complet sur les {m} derniers', covNo: '{x} de plus sans valeur', covS: '{n} jours complets sur {m}', vsS: '{d} vs les 28 d’avant', dShort: '{n} j. sur {m}', d7: '7 jours', d28: '28 jours', median: 'médiane', same: 'stable', vsPrev: '{d} par rapport aux {m} jours d’avant',
    fibre: {
      title: 'Fibres', perDay: 'g par jour', noKpi: 'Pas encore assez de jours complets', noKpiT: 'Une médiane sur 7 jours demande 4 jours complets avec fibres ; il y en a {n}. Forge préfère ne rien dire plutôt que deviner.', on: 'À {g} g ou plus', onV: '{n} / {m}', onS: 'jours complets', onNo: 'pas encore d’objectif', last: 'Dernier jour', chart: 'Fibres par jour sur les 28 derniers jours', lg: { full: 'jour complet', part: 'jour partiel, non compté', out: 'signalé, non compté', gap: 'pas de valeur', target: 'objectif' },
      empty: 'Pas encore de données sur les fibres', emptyT: 'Deux étapes suffisent :', emptyA: ['Dans l’app Santé, autorise MyFitnessPal à écrire les Fibres (les étapes sont dans Réglages → MyFitnessPal).', 'Ajoute une recherche Fibres à ton Raccourci Forge, ou importe l’export Santé complet.'], emptyB: 'Ou saisis-les pour le jour de ton choix.', setup: 'Ouvrir la mise en place', typeIt: 'Saisir les fibres du jour'
    },
    ramp: {
      title: 'Ton objectif', none: 'Aucun objectif', start: 'Ton point de départ est de ~{b} g~ par jour, la médiane de {n} jours complets. Forge propose d’abord ~{g} g~, puis de petites étapes.', startTop: 'Tu manges déjà environ ~{b} g~ par jour, autant que ce que vise la progression. Forge peut simplement garder ~{g} g~ comme objectif.', startB: 'Commencer à {g} g', need: 'Un point de départ demande 10 jours complets avec fibres sur les 28 derniers ; il y en a {n}. En attendant, tu peux fixer ton propre objectif plus bas.',
      wait: '~{g} g~ par jour pour l’instant. L’étape suivante, {x} g, viendra dans {d} jours au plus tôt.', wait1: '~{g} g~ par jour pour l’instant. L’étape suivante, {x} g, viendra demain au plus tôt.',
      coverage: 'Reste à ~{g} g~. Seulement {n} des 14 derniers jours sont complets ; il en faut 7 avant l’étape suivante.', adherence: 'Reste à ~{g} g~. Ta médiane depuis est de {m} g : l’étape suivante attend que {g} g te soient naturels. Rien ne presse.', ask: 'Deux semaines à ~{g} g~ et tes saisies sont là. Il manque une note de confort avant l’étape suivante.', comfort: 'Reste à ~{g} g~. Tes relevés n’étaient pas assez confortables pour augmenter : garder ce rythme est le bon choix.',
      back: 'Tes derniers relevés étaient inconfortables. Revenir à ~{x} g~ pendant deux semaines aide à se sentir mieux ; la progression repart de là.', up: 'Deux semaines à {g} g, objectif atteint et digestion tranquille. ~{x} g~ vient ensuite, quand tu veux.', top: 'Tu es au bout de la progression. Garde ~{g} g~ aussi longtemps que cela te convient.', paused: 'En pause à ~{g} g~. Rien n’est perdu ; reprends quand cela te convient.', manual: 'Ton propre objectif : ~{g} g~ par jour. Forge n’y touchera pas.',
      upB: 'Passer à {g} g', backB: 'Revenir à {g} g', pause: 'Mettre en pause', resume: 'Reprendre', stop: 'Retirer l’objectif', path: 'Étapes de la progression', own: 'Mon propre objectif (g par jour)', ownH: 'Laisse vide pour suivre la progression.', settings: 'Changer l’objectif', saved: 'Objectif : {g} g par jour', cleared: 'Objectif retiré',
      ref: 'Repère à long terme : environ {g} g par jour pour toi (14 g pour 1 000 kcal, jamais affiché au-dessus de 40 g). C’est un repère, pas une prescription.', refNo: 'Pour s’orienter : 25 g par jour sont jugés suffisants pour un transit normal chez l’adulte. C’est un repère, pas une prescription.'
    },
    tips: { title: 'Augmenter les fibres en douceur', items: ['Ajoute peu à la fois : au plus 5 g par jour de plus toutes les deux semaines.', 'Bois assez d’eau ; les fibres en ont besoin pour agir.', 'Évite une très grosse portion de fibres juste avant l’entraînement ou le coucher.', 'Plus de fibres, c’est plus d’aliments et d’eau dans l’intestin : la balance peut monter un temps. Juge les deux premières semaines à ton tour de taille, à ton confort et à la tendance du poids sur 7 jours, pas à une pesée isolée.'] },
    q: {
      title: 'Les jours non comptés, et pourquoi', all: 'Les 28 derniers jours comptent tous.', complete: 'Complet', partial: 'Partiel', missing: 'Rien de saisi', outlier: 'Signalé', missingL: 'Aucun repas saisi : {d}. Ces jours sont inconnus, pas à zéro.', count: 'C’était toute ma journée', undo: 'Ne pas le compter', okd: 'Compté, car tu as indiqué que c’était toute ta journée.',
      low: '{k} kcal saisies, sous les {m} kcal que Forge attend d’une journée entière.', lowNo: 'La saisie des repas semble inachevée.', noMacros: 'Pas de {x} ce jour-là : la saisie semble incomplète.', macroGap: 'Protéines, glucides et lipides n’expliquent que {p} % des calories. Le reste a sans doute été ajouté en calories seules, sans fibres.', macroGapNo: 'L’essentiel de la journée a été saisi sans protéines, glucides ni lipides : ses fibres sont inconnues.',
      flagT: 'À vérifier', flagL: '{d} : ~{v}~ ({n}).', high: 'C’est plus que ce que l’on atteint normalement en un jour.', dense: 'C’est beaucoup pour les {k} kcal saisies.', denseNo: 'C’est beaucoup pour ce qui a été saisi ce jour-là.', overCarbs: 'Il y aurait plus de sucres que de glucides, ce qui est impossible.', overFat: 'Il y aurait plus de graisses saturées que de lipides, ce qui est impossible.', kcalNo: '{d} : le total d’énergie semble trop élevé.', keep: 'C’est juste', fix: 'Corriger', more: 'et {n} de plus', note: 'Souvent une portion ou une fiche d’aliment erronée. Tant que tu n’as pas tranché, toute la journée reste hors des médianes ; la valeur, elle, est conservée.', kept: 'Conservé. Ce jour compte maintenant.'
    },
    plants: { title: 'Végétaux', lead: 'Comptés d’après tes saisies. Les grammes de fibres ne disent rien des végétaux dont ils viennent.', div: 'Végétaux différents', divS: 'cette semaine', veg: 'Portions de légumes', vegS: '{n} jours saisis cette semaine', vegS1: '1 jour saisi cette semaine', none: 'rien de saisi cette semaine', trend: 'Les 8 dernières semaines', trendP: 'Végétaux différents par semaine', trendV: 'Portions de légumes par semaine', empty: 'Rien de saisi pour l’instant. Ajoute des végétaux ou des portions dans le relevé du jour : quelques secondes, quand tu y penses.', noEntry: 'pas de saisie', wk: 'Semaine du {d} : {v}' },
    dig: { title: 'Digestion', empty: 'Aucun relevé pour l’instant. Une touche par jour dans le relevé suffit ; 1 est inconfortable, 5 à l’aise.', s7: '7 derniers jours', s28: '28 derniers jours', of5: 'sur 5', n: '{n} relevés', n1: '1 relevé', n0: 'aucun relevé', chart: 'Confort par jour sur les 28 derniers jours, de 1 à 5', lgC: 'note de confort', lgS: 'avec un symptôme noté', table: 'Le confort à côté des fibres, semaine par semaine', wk: 'Semaine', target: 'Objectif', comfort: 'Confort', flags: 'Noté en 28 jours', move: 'Le confort est passé de {a} à {b} la semaine où les fibres sont passées de {x} à {y} g.', notCause: 'Les deux ont bougé ensemble ; cela ne suffit pas à montrer que l’un a causé l’autre.', care: 'Forge ne peut pas dire pourquoi la digestion change. Si des symptômes sont forts ou durent, parles-en à un médecin.' },
    sup: {
      title: 'Compléments', lead: 'Le suivi de ce que tu as choisi de prendre. Forge ne conseille jamais de commencer, d’arrêter ou de changer une dose.', empty: 'Rien ici pour l’instant. Ajoute ce que tu prends déjà, avec tes mots.', add: 'Ajouter un complément', edit: 'Modifier le complément', name: 'Nom', namePh: 'comme sur l’étiquette', dose: 'Dose', unit: 'Unité', unitPh: 'g, mg, gélule', why: 'Pourquoi je le prends', whyPh: 'avec tes mots', time: 'Moment', days: 'Jours', start: 'Début', review: 'Refaire le point le', test: 'Bilan sanguin lié', none: 'aucun', state: 'Statut', stopWhy: 'Pourquoi j’ai arrêté', needName: 'Donne-lui d’abord un nom.', needDay: 'Choisis au moins un jour.',
      tm: { any: 'n’importe quand', morning: 'le matin', meal: 'avec un repas', training: 'autour de l’entraînement', evening: 'le soir' }, st: { active: 'Actif', paused: 'En pause', stopped: 'Arrêté' }, taken: 'Pris', skipped: 'Sauté', every: 'tous les jours', rest: 'En pause et arrêtés',
      adh: '{p} % pris', adhS: '{t} jours sur {k} avec une réponse', unk: '{n} sans réponse', adhA: '{t} réponses sur {k}', adhNone: 'rien de noté pour l’instant', all: 'Tous ensemble', reviewDue: 'Tu voulais refaire le point le {d}', reviewOn: 'point prévu le {d}', since: 'depuis le {d}', stoppedOn: 'arrêté le {d}', how: 'Comment la régularité est comptée', howT: 'Les jours pris divisés par les jours avec une réponse. Un jour sans réponse s’affiche « sans réponse » et ne compte jamais comme sauté. Les jours hors programme, avant le début ou pendant une pause, sont laissés de côté. Aujourd’hui compte dès que tu réponds.', del: 'Supprimer ce complément et son historique ?', none2: 'Rien de prévu ce jour-là.'
    },
    fq: { title: 'Qualité de l’alimentation', lead: 'Ce que tu as saisi, sans verdict : médianes des jours complets.', none: 'Pas encore de valeurs pour les sucres, les graisses saturées, le sodium ou le potassium.' },
    mi: { title: 'Micronutriments', lead: 'Apports saisis uniquement. Les bases d’aliments omettent souvent minéraux et vitamines : l’apport réel est en général plus élevé. Ces chiffres ne peuvent pas révéler une carence.', none: 'Pas encore de valeurs pour le calcium, le fer ou la vitamine C.' },
    nut: { how: 'Ils arrivent avec le même import que les fibres : autorise MyFitnessPal à les écrire dans Apple Santé, ajoute les recherches au Raccourci ou importe l’export complet. Tu peux aussi les saisir dans le journal.', w: 'Nutriment', cap: 'Sous chaque médiane : les jours sur lesquels elle repose, puis l’écart avec la même durée juste avant, quand les deux sont bien couvertes.', latest: 'dernier : {v}, {d}' },
    blood: {
      title: 'Bilans sanguins', lead: 'Des dates et des rappels. Forge garde ce que tu saisis et ne l’interprète pas.', empty: 'Aucun bilan pour l’instant. Ajoute le dernier, ou la date du prochain.', add: 'Ajouter un bilan', edit: 'Modifier le bilan', date: 'Date', name: 'Analyse ou bilan', namePh: 'comme l’appelle ton laboratoire', next: 'Prochain prévu le', nextH: 'Facultatif. Forge te le rappelle dans Aujourd’hui une semaine avant.', note: 'Note', last: 'Dernier', due: 'Prochain', none: 'non fixé', planned: 'prévu', over: 'depuis le {d}', vals: 'Valeurs de ton compte rendu', valsH: 'Facultatif. Recopie-les telles quelles, avec l’unité et l’intervalle de référence du laboratoire. Forge les garde mot pour mot et n’en tire aucune conclusion.', m: 'Marqueur', v: 'Valeur', u: 'Unité', ref: 'Intervalle de référence du compte rendu', addVal: 'Ajouter une valeur', needName: 'Donne d’abord un nom au bilan.', typed: 'saisi par toi', list: 'Toutes les entrées', del: 'Supprimer ce bilan ?', talk: 'Pour toute question sur un résultat, adresse-toi au médecin qui l’a prescrit.', nv: '{n} valeurs'
    },
    rec: { title: 'Récupération', lead: 'Mesurée ailleurs, montrée ici pour le contexte.', sleep: 'Sommeil', sleepV: '{m} par nuit', sleepS: '{n} nuits, depuis Nocturne', rhr: 'Fréquence cardiaque au repos', hrv: 'Variabilité cardiaque (VFC)', bpm: 'bpm', ms: 'ms', s: '7 jours ; {b} sur les 28 jours d’avant', none: 'Pas encore de sommeil ni de fréquence cardiaque au repos à montrer.', toHs: 'Repères de longévité : Physique', toNoc: 'Ouvrir Nocturne' },
    today: { k: 'Fondations', open: 'Ouvrir Fondations', later: 'Me le rappeler dans une semaine', blood: '{n} : prochain bilan le ~{d}~.', bloodOver: '{n} : le bilan prévu le ~{d}~ est à faire.', bloodB: 'Ouvrir les bilans', sups: 'Compléments du jour', sups1: 'Un complément aujourd’hui', cover: 'Seulement ~{n} des 7 derniers jours~ sont saisis en entier : la tendance des fibres attend. Rien d’autre n’est touché.', coverB: 'Voir quels jours', up: 'Fibres : deux semaines confortables à {g} g. ~{x} g~ vient ensuite, quand tu veux.', back: 'Fibres : tes derniers relevés étaient inconfortables. ~{x} g~ pendant deux semaines serait un pas en arrière tranquille.', ask: 'Fibres : deux semaines à ~{g} g~. Comment va la digestion aujourd’hui ?' },
    how: 'Ce que Fondations est, et n’est pas', howT: ['Fondations rassemble quelques habitudes de tous les jours et montre à quel point le tableau est complet. Ce n’est ni un diagnostic ni un avis médical, et il n’y a pas de note globale.', 'Les médianes utilisent les jours complets jusqu’à hier. Un jour est complet quand ses calories et ses macros ressemblent à une journée entière ; si tu as peu mangé ce jour-là et que tu le dis, il compte.', 'Des fibres au-dessus de 60 g par jour, ou de 25 g pour 1 000 kcal, sont signalées jusqu’à ce que tu confirmes ou corriges.', 'L’objectif de fibres monte d’au plus 5 g tous les 14 jours, et seulement si tu l’as atteint et que la digestion allait bien. Il ne monte jamais tout seul : c’est toi qui touches le bouton.', 'Si tu es connecté à ton compte, ces saisies se synchronisent comme le reste de Forge.'], howNo: ['Fondations rassemble quelques habitudes de tous les jours et montre à quel point le tableau est complet. Ce n’est ni un diagnostic ni un avis médical, et il n’y a pas de note globale.', 'Les médianes utilisent les journées saisies en entier, jusqu’à hier. Si un jour semble inachevé mais que c’était toute ta journée, dis-le et il compte.', 'Les valeurs de fibres très élevées sont signalées jusqu’à ce que tu confirmes ou corriges.', 'L’objectif de fibres monte d’au plus 5 g tous les 14 jours, et seulement si tu l’as atteint et que la digestion allait bien. Il ne monte jamais tout seul : c’est toi qui touches le bouton.', 'Si tu es connecté à ton compte, ces saisies se synchronisent comme le reste de Forge.'],
    plantList: ['ail', 'amande', 'asperge', 'aubergine', 'avocat', 'avoine', 'banane', 'basilic', 'betterave', 'brocoli', 'carotte', 'champignon', 'chia', 'chou', 'chou de Bruxelles', 'chou frisé', 'chou-fleur', 'concombre', 'courgette', 'épinards', 'fraise', 'framboise', 'graines de lin', 'haricots rouges', 'haricots verts', 'laitue', 'lentilles', 'mâche', 'myrtille', 'noix', 'oignon', 'orange', 'orge', 'patate douce', 'persil', 'petits pois', 'poire', 'poireau', 'pois chiches', 'poivron', 'pomme', 'potiron', 'quinoa', 'seigle', 'tomate']
  }
});

const DICT = { en: EN, fr: FR };
let lang = 'en';
export const setLang = l => { lang = DICT[l] ? l : 'en'; document.documentElement.lang = lang; };
export const getLang = () => lang;
export function t(key, vars) {
  let v = key.split('.').reduce((o, k) => o?.[k], DICT[lang]);
  if (v == null) v = key.split('.').reduce((o, k) => o?.[k], EN);
  if (v == null) return key;
  if (typeof v === 'string' && vars) v = v.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  return v;
}
export const nf = (x, d = 0) => x == null || isNaN(x) ? '–' : new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-GB', { minimumFractionDigits: d, maximumFractionDigits: d }).format(x);
export const df = (s, opt = { day: 'numeric', month: 'short', year: 'numeric' }) => s ? new Intl.DateTimeFormat(lang === 'fr' ? 'fr-FR' : 'en-GB', opt).format(new Date(s + 'T12:00:00')) : '';
