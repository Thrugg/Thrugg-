/* Safety Net · Storm engine.
   Stress-tests everything a person owns that can be turned into cash, not only the savings account, against
   five hard scenarios (a recession, an energy shock, the AI bubble bursting, a long AI shift in work), sized to
   the country's labour market and to how exposed the person's work is to AI. Then it lays out a "fortress":
   which layer each euro should sit in so the storm is paid from cash and nothing is sold at the bottom.

   Pure functions, no DOM. The unemployment benefit comes from the NETSCORE engine (index.html) through
   fromProfile(); run() and fortress() take plain numbers so they can be tested on their own.
   Rates, inflation and deposit guarantees are dated (MARKET.asof) and updated each January with the rules. */
(function (root) {
  'use strict';

  const ASOF = '2026-12-07';
  const DPM = 365 / 12;
  const CAP = 60; // months the runway is followed for

  /* ---------- where money sits: tiers in the order they are spent ---------- */
  // days: business days to cash. cost: lost on the way out (penalty, spread). kind: which price path applies.
  const TIERS = [
    { k: 'current', name: 'Current account', layer: 'pocket', kind: 'cash', days: 0, cost: 0 },
    { k: 'instant', name: 'Instant-access savings', layer: 'instant', kind: 'cash', days: 0, cost: 0 },
    { k: 'mmf', name: 'Money-market fund', layer: 'reserve', kind: 'cash', days: 2, cost: 0 },
    { k: 'term', name: 'Term deposits', layer: 'reserve', kind: 'cash', days: 1, cost: 0.01 },
    { k: 'bonds', name: 'Short government bonds', layer: 'ballast', kind: 'bonds', days: 2, cost: 0.002 },
    { k: 'gold', name: 'Gold', layer: 'ballast', kind: 'gold', days: 2, cost: 0.01 },
    { k: 'equity', name: 'World equity funds', layer: 'growth', kind: 'equity', days: 2, cost: 0.002 },
    { k: 'stocks', name: 'Single stocks', layer: 'growth', kind: 'stocks', days: 2, cost: 0.003 },
    { k: 'crypto', name: 'Crypto', layer: 'growth', kind: 'crypto', days: 1, cost: 0.01 },
    { k: 'locked', name: 'Pension and locked savings', layer: 'locked', kind: 'equity', days: null, cost: 0 }
  ];
  const TIER = Object.fromEntries(TIERS.map(t => [t.k, t]));
  const KEYS = TIERS.map(t => t.k);
  const CASH = ['current', 'instant', 'mmf', 'term']; // what the Safety Net Score counts as savings
  const LAYERS = [
    { k: 'pocket', name: 'Pocket', role: 'Bills this month', when: 'Today' },
    { k: 'instant', name: 'Instant', role: 'The first two years of a storm', when: 'Same day' },
    { k: 'reserve', name: 'Reserve', role: 'Storm money above the deposit guarantee', when: '1–2 days' },
    { k: 'ballast', name: 'Ballast', role: 'Year three, and calm when shares fall', when: '2 days' },
    { k: 'growth', name: 'Growth', role: 'The long run: never sold in a storm', when: '2 days, at the market price' },
    { k: 'locked', name: 'Locked', role: 'Retirement', when: 'By law only' }
  ];

  /* ---------- the storms ----------
     search: months to a new job before the country and work factors. costs: rise of essential spending.
     ctry: scaled by the country's long-term unemployment. ex: power of the AI-exposure factor (0 = none).
     Price paths per asset kind: [fall on the day you lose the job, worst fall, month of the worst, months back
     to the old level]. A negative fall is a gain. Calibrated to the episodes in `anchor`. */
  const STORMS = [
    { k: 'typical', name: 'Ordinary job loss', short: 'Ordinary', icon: 'drop', search: null, costs: 0, ctry: false, ex: 0,
      path: { equity: [0, 0.10, 3, 9], stocks: [0, 0.15, 3, 12], crypto: [0, 0.40, 3, 12], bonds: [0, 0, 1, 1], gold: [0, 0, 1, 1] },
      anchor: 'Your Good level: a job loss in a normal economy, with markets moving as they usually do.',
      after: 'The search ends at your usual pay.' },
    { k: 'recession', name: 'Recession', short: 'Recession', icon: 'down', search: 12, costs: 0, ctry: true, ex: 0.5,
      path: { equity: [0.15, 0.35, 5, 30], stocks: [0.20, 0.45, 5, 36], crypto: [0.30, 0.65, 6, 30], bonds: [0, -0.04, 6, 24], gold: [0, -0.05, 6, 24] },
      anchor: 'Like 2008–09 and 2020. World shares fell about 55 % and 34 % from peak to trough; after 2008 unemployment kept rising for two years.',
      after: 'Hiring comes back slowly; pay rises stall for a year or two.' },
    { k: 'energy', name: 'Energy shock', short: 'Energy shock', icon: 'flame', search: 9, costs: 0.08, ctry: true, ex: 0,
      path: { equity: [0.10, 0.30, 9, 30], stocks: [0.12, 0.38, 9, 30], crypto: [0.20, 0.60, 9, 30], bonds: [0.05, 0.12, 9, 36], gold: [0, -0.10, 9, 24] },
      anchor: 'Like 1973–74 and 2022. Essentials jump, shares and bonds fall together and cash loses value. Now: oil near $100 and euro-area inflation at 3.7 % in November 2026.',
      after: 'Prices stay higher after the shock: your essentials do not come back down.' },
    { k: 'aiburst', name: 'AI bubble bursts', short: 'AI bubble', icon: 'burst', search: 18, costs: 0, ctry: true, ex: 1,
      path: { equity: [0.10, 0.50, 14, 48], stocks: [0.15, 0.65, 14, 60], crypto: [0.30, 0.75, 12, 48], bonds: [0, -0.05, 12, 24], gold: [0, -0.10, 12, 24] },
      anchor: 'Like 2000–02. World shares fell about 49 % over 31 months and took six years to come back, and tech and office jobs went first. In November 2026 world shares were already 11 % below their August high.',
      after: 'Shares take four years or more to recover: money sold low is gone.' },
    { k: 'aishift', name: 'The AI shift', short: 'AI shift', icon: 'spark', search: 24, costs: 0.02, ctry: true, ex: 1, reemploy: 0.8,
      path: { equity: [0, 0.20, 6, 18], stocks: [0, 0.35, 6, 24], crypto: [0.10, 0.60, 6, 24], bonds: [0, 0, 1, 1], gold: [0, 0, 1, 1] },
      anchor: 'No precedent. AI takes over tasks faster than new roles appear: shares can hold up while work is scarce. The IMF puts 60 % of jobs in advanced economies in AI’s reach; workers displaced in past shifts took one to two years to find work and often earned 10–20 % less after.',
      after: 'The next job may pay about 20 % less: plan your budget on that.' }
  ];
  const STORM = Object.fromEntries(STORMS.map(s => [s.k, s]));

  /* How exposed the work is to AI (IMF 2024, ILO 2025): multiplies the search in the AI storms. */
  const EXPOSURE = {
    low: { f: 0.8, name: 'Hands-on', desc: 'Trades, care, health, hospitality, field work: AI changes little of the job.' },
    mid: { f: 1, name: 'Mixed', desc: 'Part screen work, part people or physical work: management, sales, teaching, engineering on site.' },
    high: { f: 1.2, name: 'Screen work', desc: 'Most of the day at a computer: analysis, finance, marketing, project and office work.' },
    very: { f: 1.4, name: 'Highly exposed', desc: 'Tasks AI already does well: writing, translation, customer support, coding, back office, research.' }
  };

  /* ---------- market and country data (as of ASOF) ----------
     cb: policy rate, %. infl: latest annual inflation, %. dgs: deposit guarantee per person per bank, local currency.
     ltu: share of jobseekers still out of work after 12 months, % (ILO via Destatis, 2024; * = 2023).
     yieldInstant / yieldMmf: typical best rates, derived from cb unless set. names: local products per tier.
     locked: what the law lets you take out of pension savings when out of work. */
  const EA = { cb: 2.5, cbName: 'ECB deposit rate', cbDate: '16 Sep 2026', inflEA: 3.7 };
  const eur = (o) => Object.assign({ cur: 'EUR', dgs: 100000, cb: EA.cb, cbName: EA.cbName, cbDate: EA.cbDate }, o);
  const MARKET = {
    asof: ASOF,
    euroArea: EA,
    C: {
      DE: eur({ infl: 2.7, inflM: 'Nov 2026 (HICP)', ltu: 27.2, dgsName: 'Statutory deposit guarantee (EdB)',
        names: { current: 'Girokonto', instant: 'Tagesgeld', mmf: 'Money-market ETF on €STR', term: 'Festgeld', bonds: 'Short Bunds (0–3 years)', gold: 'Physical gold or Xetra-Gold', equity: 'World ETF savings plan', locked: 'Riester, Rürup, bAV' },
        locked: { rule: 'none', text: 'Riester, Rürup and company pensions (bAV) cannot be cashed in because you lost your job.' },
        tips: ['Gold held over a year is tax-free in Germany, and so are gains on physical gold and Xetra-Gold.', 'A Freistellungsauftrag keeps the first 1,000 € of interest and gains a year tax-free (2,000 € for a couple).'] }),
      AT: eur({ infl: null, inflM: 'euro area, Nov 2026', ltu: 21.7, dgsName: 'Einlagensicherung Austria',
        names: { current: 'Girokonto', instant: 'Tagesgeld', mmf: 'Money-market ETF on €STR (reporting fund)', term: 'Festgeld', bonds: 'Bundesschatz (Republic of Austria)', gold: 'Physical gold', equity: 'World ETF (Meldefonds)', locked: 'Pensionskasse, Zukunftsvorsorge' },
        locked: { rule: 'none', text: 'Pension fund and Zukunftsvorsorge savings cannot be taken out because you lost your job.' },
        tips: ['The Republic sells Bundesschatz directly at bundesschatz.at, from one month to ten years: a state-backed ladder for the Reserve layer.'] }),
      CH: { cur: 'CHF', cb: 0, cbName: 'SNB policy rate', cbDate: '19 Jun 2025', infl: 1.4, inflM: 'Nov 2026', ltu: 31.5, dgs: 100000, dgsName: 'esisuisse',
        yieldInstant: 0.3, yieldMmf: 0.1,
        names: { current: 'Privatkonto', instant: 'Sparkonto', mmf: 'CHF money-market fund', term: 'Festgeld or Kassenobligation', bonds: 'Confederation bonds', gold: 'Physical gold', equity: 'World ETF', locked: 'Pillar 3a, vested benefits' },
        locked: { rule: 'none', text: 'Pillar 3a and vested benefits are not paid out for unemployment, only on leaving Switzerland for good, becoming self-employed, buying a home or retiring.' },
        tips: ['At a 0 % policy rate Swiss cash earns almost nothing: keep the storm amount in cash and no more.'] },
      FR: eur({ infl: 3.2, inflM: 'Nov 2026 (HICP)', ltu: 23.0, dgsName: 'FGDR', yieldInstant: 1.7,
        names: { current: 'Compte courant', instant: 'Livret A + LDDS (1.7 %, tax-free)', mmf: 'Fonds monétaire', term: 'Compte à terme or fonds euros', bonds: 'Short OATs', gold: 'Physical gold', equity: 'World ETF in a PEA', locked: 'PER' },
        locked: { rule: 'afterBenefits', share: 1, tax: 0.2, text: 'Your PER can be released early once your unemployment rights (ARE) run out: expiration des droits.' },
        tips: ['Livret A holds up to 22,950 € and LDDS up to 12,000 € per person, both at 1.7 % since 1 Aug 2026, free of tax and social charges.', 'Fonds euros in an assurance-vie keep the capital guaranteed and pay out within days: a good Reserve layer.'] }),
      BE: eur({ infl: 5.1, inflM: 'Nov 2026 (HICP)', ltu: 35.8, dgsName: 'Garantiefonds / Fonds de garantie',
        names: { current: 'Compte à vue / zichtrekening', instant: 'Regulated savings account', mmf: 'Money-market fund', term: 'Compte à terme / termijnrekening', bonds: 'State notes (bons d’État)', gold: 'Physical gold', equity: 'World ETF', locked: 'Épargne-pension / pensioensparen' },
        locked: { rule: 'none', text: 'Pension savings cannot be taken out early without heavy tax.' },
        tips: ['Interest on regulated savings accounts is tax-free up to a yearly limit per person (about 1,000 €).'] }),
      NL: eur({ infl: 3.0, inflM: 'Nov 2026 (HICP)', ltu: 13.8, dgsName: 'Depositogarantiestelsel (DNB)',
        names: { current: 'Betaalrekening', instant: 'Spaarrekening', mmf: 'Money-market fund', term: 'Deposito', bonds: 'Short Dutch state loans (DSL)', gold: 'Physical gold', equity: 'World ETF', locked: 'Pension, lijfrente' },
        locked: { rule: 'none', text: 'Pension and lijfrente savings cannot be taken out because you lost your job.' },
        tips: ['Box 3 taxes savings and investments each year on a notional return, so idle cash costs twice: low interest and the tax.'] }),
      LU: eur({ infl: null, inflM: 'euro area, Nov 2026', ltu: 29.9, ltuOld: true, dgsName: 'FGDL',
        names: { current: 'Compte courant', instant: 'Compte épargne', mmf: 'Money-market fund', term: 'Dépôt à terme', bonds: 'Short euro government bonds', gold: 'Physical gold', equity: 'World ETF', locked: 'Prévoyance-vieillesse' },
        locked: { rule: 'none', text: 'Prévoyance-vieillesse contracts pay out at retirement, not on job loss.' }, tips: [] }),
      IT: eur({ infl: 5.6, inflM: 'Nov 2026 (HICP)', ltu: 50.3, dgsName: 'FITD',
        names: { current: 'Conto corrente', instant: 'Conto deposito libero', mmf: 'Money-market fund', term: 'Conto deposito vincolato or Buoni fruttiferi postali', bonds: 'BOT and short BTP (12.5 % tax)', gold: 'Physical gold', equity: 'World ETF', locked: 'Fondo pensione' },
        locked: { rule: 'after', after: 12, share: 0.5, tax: 0.15, text: 'After 12 months out of work you can redeem 50 % of your fondo pensione (riscatto parziale), all of it after 48 months.' },
        tips: ['Interest on BOT, BTP and Buoni postali is taxed at 12.5 % instead of 26 %: state paper beats a deposit for the Reserve layer.', 'Half of Italian jobseekers are still searching after a year: the storm here lasts longer.'] }),
      ES: eur({ infl: 4.1, inflM: 'Nov 2026 (HICP)', ltu: 33.5, dgsName: 'Fondo de Garantía de Depósitos',
        names: { current: 'Cuenta corriente', instant: 'Cuenta remunerada', mmf: 'Fondo monetario', term: 'Depósito a plazo', bonds: 'Letras del Tesoro (3–12 months)', gold: 'Physical gold', equity: 'Index fund (switching without tax)', locked: 'Plan de pensiones' },
        locked: { rule: 'after', after: 12, share: 1, tax: 0.2, text: 'A plan de pensiones can be cashed in for long-term unemployment (desempleo de larga duración), taxed as income.' },
        tips: ['Letras del Tesoro can be bought directly from the Tesoro Público without fees.', 'Fund switches (traspasos) are tax-free: you can move from an index fund to a money-market fund without paying tax on gains.'] }),
      PT: eur({ infl: null, inflM: 'euro area, Nov 2026', ltu: 36.9, dgsName: 'Fundo de Garantia de Depósitos',
        names: { current: 'Conta à ordem', instant: 'Conta poupança', mmf: 'Money-market fund', term: 'Depósito a prazo or Certificados de Aforro', bonds: 'Short OT', gold: 'Physical gold', equity: 'World ETF', locked: 'PPR' },
        locked: { rule: 'after', after: 12, share: 1, tax: 0.1, text: 'A PPR can be redeemed without penalty in long-term unemployment.' },
        tips: ['Certificados de Aforro are backed by the state and can be cashed after three months.'] }),
      IE: eur({ infl: 4.0, inflM: 'Nov 2026 (HICP)', ltu: 19.3, ltuOld: true, dgsName: 'Deposit Guarantee Scheme (Central Bank of Ireland)',
        names: { current: 'Current account', instant: 'Demand deposit', mmf: 'Money-market fund', term: 'Term deposit or State Savings', bonds: 'Short Irish government bonds', gold: 'Physical gold', equity: 'World ETF (41 % exit tax)', locked: 'PRSA, pension' },
        locked: { rule: 'none', text: 'Pension and PRSA savings cannot be drawn before 50 to 60.' },
        tips: ['State Savings (An Post) are 100 % backed by the state, with no limit.'] }),
      DK: { cur: 'DKK', cb: 2.1, cbName: 'Nationalbank current-account rate', cbDate: '11 Sep 2026', infl: 2.1, inflM: 'Oct 2026 (HICP)', ltu: 12.2, dgs: 750000, dgsName: 'Garantiformuen (≈ €100,000)',
        names: { current: 'Lønkonto', instant: 'Opsparingskonto', mmf: 'Short bond fund', term: 'Fastforrentet indlån', bonds: 'Short government or mortgage bonds', gold: 'Physical gold', equity: 'World fund in an aktiesparekonto', locked: 'Ratepension, aldersopsparing' },
        locked: { rule: 'none', text: 'Ratepension can be paid out early only with a 60 % tax: count on nothing from it.' }, tips: [] },
      SE: { cur: 'SEK', cb: 2.0, cbName: 'Riksbank policy rate', cbDate: '11 Nov 2026', infl: 1.9, inflM: 'Nov 2026 (CPI)', ltu: 20.9, dgs: 1150000, dgsName: 'Insättningsgarantin (Riksgälden)',
        names: { current: 'Lönekonto', instant: 'Sparkonto', mmf: 'Short räntefond', term: 'Fasträntekonto', bonds: 'Short government bonds', gold: 'Physical gold', equity: 'World index fund in an ISK', locked: 'Tjänstepension, IPS' },
        locked: { rule: 'none', text: 'Occupational and private pensions cannot be drawn for unemployment.' }, tips: [] },
      NO: { cur: 'NOK', cb: 4.5, cbName: 'Norges Bank policy rate', cbDate: '18 Sep 2026', infl: 3.6, inflM: 'Oct 2026', ltu: 12.7, ltuOld: true, dgs: 2000000, dgsName: 'Bankenes sikringsfond',
        names: { current: 'Brukskonto', instant: 'Høyrentekonto', mmf: 'Pengemarkedsfond', term: 'Fastrenteinnskudd', bonds: 'Short government bonds', gold: 'Physical gold', equity: 'World index fund in an ASK', locked: 'IPS, BSU' },
        locked: { rule: 'none', text: 'IPS savings wait until 62; BSU is for a home.' },
        tips: ['Norway guarantees deposits up to 2 million kroner per bank, twice the EU level.'] },
      PL: { cur: 'PLN', cb: 3.75, cbName: 'NBP reference rate', cbDate: '2026', infl: 3.1, inflM: 'Nov 2026 (CPI)', ltu: 27.1, dgs: 437000, dgsName: 'BFG (≈ €100,000)',
        names: { current: 'Konto osobiste', instant: 'Konto oszczędnościowe', mmf: 'Fundusz pieniężny', term: 'Lokata', bonds: 'Retail treasury bonds (OTS, ROR)', gold: 'Physical gold', equity: 'World ETF in an IKE', locked: 'IKE, IKZE, PPK' },
        locked: { rule: 'after', after: 0, share: 1, tax: 0.12, text: 'An IKE can be withdrawn at any time; you lose its tax relief and pay 19 % on the gains.' },
        tips: ['Retail treasury bonds (3-month OTS, 1-year ROR) can be cashed early for a small fee: state-backed Reserve money.'] },
      UK: { cur: 'GBP', cb: 4.0, cbName: 'Bank Rate', cbDate: '5 Nov 2026', infl: 3.6, inflM: 'Oct 2026 (CPI)', ltu: 20.2, ltuOld: true, dgs: 120000, dgsName: 'FSCS (since 1 Dec 2025)',
        names: { current: 'Current account', instant: 'Easy-access savings or cash ISA', mmf: 'Money-market fund', term: 'Fixed-rate bond or NS&I', bonds: 'Short gilts (no capital gains tax)', gold: 'Royal Mint coins (no CGT)', equity: 'World fund in a Stocks and Shares ISA', locked: 'Pension (from 55, 57 from 2028)' },
        locked: { rule: 'none', text: 'Pensions cannot be drawn before 55 (57 from April 2028).' },
        tips: ['NS&I Premium Bonds are 100 % backed by the Treasury, up to £50,000, beyond the FSCS limit.', 'Gains on gilts are free of capital gains tax: short gilts bought below par are a tax-efficient Reserve layer.'] }
    }
  };

  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const num = x => { const v = Number(x); return isFinite(v) && v > 0 ? v : 0; };
  const round = x => Math.round(x);

  /* Typical months to a new job: an exponential exit from unemployment read off the share still searching after
     a year (p = e^(−12h), mean = 1/h). The storm length scales with the square root of that against Germany. */
  function meanSearch(ltu) { const p = clamp(ltu / 100, 0.05, 0.9); return -12 / Math.log(p); }
  const REF = meanSearch(27.2);
  function countryFactor(code) {
    const c = MARKET.C[code]; if (!c || !c.ltu) return 1;
    return clamp(Math.sqrt(meanSearch(c.ltu) / REF), 0.8, 1.4);
  }
  function market(code) {
    const c = MARKET.C[code] || MARKET.C.DE;
    const infl = c.infl == null ? EA.inflEA : c.infl;
    const yi = c.yieldInstant != null ? c.yieldInstant : Math.max(0, c.cb - 0.3);
    const ym = c.yieldMmf != null ? c.yieldMmf : Math.max(0, c.cb - 0.15);
    const names = Object.assign({ stocks: 'Single stocks', crypto: 'Crypto' }, c.names);
    return Object.assign({}, c, { names, inflation: infl, inflEst: c.infl == null, yieldInstant: yi, yieldMmf: ym, realCash: yi - infl, meanSearch: meanSearch(c.ltu), factor: countryFactor(code) });
  }

  /* Months of the storm for this person. */
  function stormLength(storm, code, exposure, typicalMonths) {
    const s = typeof storm === 'string' ? STORM[storm] : storm;
    if (!s) return 0;
    if (s.search == null) return Math.max(1, Math.round(typicalMonths || 6));
    const cf = s.ctry ? countryFactor(code) : 1;
    const ef = s.ex ? Math.pow((EXPOSURE[exposure] || EXPOSURE.mid).f, s.ex) : 1;
    return clamp(Math.round(s.search * cf * ef), 1, 36);
  }

  /* Price of one unit (1 before the storm) at month m of the storm. */
  function price(kind, m, storm) {
    if (kind === 'cash') return 1;
    const p = storm.path[kind]; if (!p) return 1;
    const [d0, dd, tm, rec] = p;
    let f;
    if (m <= tm) f = d0 + (dd - d0) * (tm > 0 ? m / tm : 1);
    else f = dd * Math.max(0, 1 - (m - tm) / Math.max(1, rec));
    return Math.max(0.01, 1 - f);
  }
  /* The worst price in the first `months` months. */
  function worst(kind, storm, months) { let w = 1; for (let m = 0; m <= months; m++) w = Math.min(w, price(kind, m, storm)); return w; }

  function normReserves(r) { const o = {}; KEYS.forEach(k => { o[k] = num(r && r[k]); }); return o; }
  const sum = (o, keys) => (keys || KEYS).reduce((a, k) => a + num(o[k]), 0);
  const liquid = r => sum(r, KEYS.filter(k => k !== 'locked'));

  /* Run a storm month by month.
     need[m]: money going out (essentials after the cost rise); income[m]: money coming in (benefit, other income);
     lump: paid in at month 0 (severance); shock: surprise bill at month 0; search: storm length (months);
     reserves: amounts by tier at pre-storm prices; storm; locked: { rule, after, share, tax }; benefitEnd: month the
     own benefit stops (for rule 'afterBenefits'). Spending goes down the tiers in order: cash first, shares last. */
  function run(o) {
    const storm = typeof o.storm === 'string' ? STORM[o.storm] : o.storm;
    const search = Math.max(1, Math.round(o.search || 1));
    const R = normReserves(o.reserves);
    const units = Object.assign({}, R); // value at pre-storm prices
    const lk = o.locked || { rule: 'none' };
    const cap = Math.max(search, o.cap || CAP);
    const drawn = {}, lossBy = {}; KEYS.forEach(k => { drawn[k] = 0; lossBy[k] = 0; });
    const path = [];
    let runway = null, firstSale = null, firstShare = null, loss = 0, shortfall = 0, totalGap = 0, lockedOpen = false;
    const val = (k, m) => units[k] * price(TIER[k].kind, m, storm);
    for (let m = 0; m < cap; m++) {
      const out = num(o.need && o.need[m]) + (m === 0 ? num(o.shock) : 0);
      const inc = num(o.income && o.income[m]) + (m === 0 ? num(o.lump) : 0);
      let gap = out - inc;
      if (m < search) totalGap += Math.max(0, gap);
      if (gap < 0) { units.instant += -gap; gap = 0; } // a benefit above the need is saved
      // locked savings open up?
      lockedOpen = lk.rule === 'after' ? m >= (lk.after || 0) : lk.rule === 'afterBenefits' ? (o.benefitEnd != null && m >= o.benefitEnd) : false;
      let left = gap;
      for (const t of TIERS) {
        if (left <= 1e-9) break;
        if (t.k === 'locked') {
          if (!lockedOpen) continue;
          const openUnits = Math.max(0, R.locked * (lk.share == null ? 1 : lk.share) - (R.locked - units.locked));
          const p = price('equity', m, storm) * (1 - (lk.tax || 0));
          const avail = openUnits * p; if (avail <= 0) continue;
          const take = Math.min(avail, left), u = take / p;
          units.locked -= u; drawn.locked += m < search ? take : 0; left -= take;
          if (m < search) { const l = u - take; loss += l; lossBy.locked += l; }
          continue;
        }
        const p = price(t.kind, m, storm) * (1 - t.cost);
        const avail = units[t.k] * p; if (avail <= 1e-9) continue;
        const take = Math.min(avail, left), u = take / p;
        units[t.k] -= u; left -= take;
        if (m < search) {
          drawn[t.k] += take;
          if (t.kind !== 'cash' && firstSale == null) firstSale = m;
          if (t.layer === 'growth' && firstShare == null) firstShare = m;
          const l = Math.max(0, u - take); loss += l; lossBy[t.k] += l;
        }
      }
      if (left > 1e-6) {
        if (runway == null) runway = m + (gap > 0 ? (gap - left) / gap : 0);
        if (m < search) shortfall += left;
      }
      const by = {}; let tot = 0;
      KEYS.forEach(k => { by[k] = Math.max(0, val(k, m)); if (k !== 'locked') tot += by[k]; });
      path.push({ m, out, inc, gap, short: Math.max(0, left), by, total: tot });
      if (runway != null && m >= search) break;
    }
    const endM = Math.min(search, path.length) - 1;
    const end = path[endM] ? path[endM].total : 0;
    const endUnits = liquid(units);
    return {
      storm: storm.k, search, runway: runway == null ? Infinity : runway, survives: runway == null || runway >= search,
      spare: (runway == null ? cap : runway) - search, shortfall, totalGap, drawn, loss, lossBy, firstSale, firstShare,
      end, endRecovered: endUnits, start: liquid(R), path
    };
  }

  /* ---------- benefits from the NETSCORE engine ---------- */
  function monthly(acc, lag, months) {
    const out = [];
    const at = d => d < 1 ? 0 : acc[Math.min(acc.length - 1, d)];
    for (let m = 0; m < months; m++) {
      const s = Math.round(m * DPM) - lag, e = Math.round((m + 1) * DPM) - lag;
      out.push(Math.max(0, at(e) - at(s)));
    }
    return out;
  }
  /* Inputs of run() for a profile: need, income, lump, shock, the month the benefit stops. Cached per profile state. */
  function fromProfile(N, code, pr, asm, storm, opt) {
    opt = opt || {};
    const s = typeof storm === 'string' ? STORM[storm] : storm;
    const A = Object.assign({}, N.DEFAULT_ASSUMPTIONS, asm || {});
    const months = Math.max(CAP, opt.months || 0);
    const horizon = Math.round(months * DPM) + 62;
    const lag = Math.max(0, Math.round(Number(A.lagDays) || 0));
    const E = num(pr.essential), H = num(pr.otherIncome);
    const pl = N.plan(code, pr);
    const accY = N.simulate(pl, 'A', 0, lag, horizon).acc;
    const benY = monthly(accY, lag, months);
    const P = pr.partner && pr.partner.on ? pr.partner : null;
    const partnerHit = !!(P && P.sameSector && s.k !== 'typical');
    let benP = null;
    if (partnerHit) {
      const pp = Object.assign({}, pr, { taxOverride: null, netBenefitOverride: null, severance: 0 }, P);
      benP = monthly(N.simulate(N.plan(code, pp), 'A', 0, lag, horizon).acc, lag, months);
    }
    const nP = P && !partnerHit ? num(P.netMonthly) : 0;
    const need = [], income = [];
    for (let m = 0; m < months; m++) {
      need.push(E * (1 + (s.costs || 0)));
      income.push(H + nP + benY[m] + (benP ? benP[m] : 0));
    }
    let benefitEnd = null;
    for (let m = 1; m < months; m++) if (benY[m] <= 0.5 && benY.slice(0, m).some(v => v > 0.5)) { benefitEnd = m; break; }
    if (benefitEnd == null && !benY.some(v => v > 0.5)) benefitEnd = 0;
    const lump = num(pr.severance) + (partnerHit ? num(P.severance) : 0);
    return { need, income, lump, shock: A.shockMonths * E, benefitEnd, benefit: benY, partnerHit, E, months };
  }

  /* Reserves of a profile: the tiers if set, else the old single "savings" figure as instant-access savings. */
  function reservesOf(pr) {
    if (pr && pr.reserves && typeof pr.reserves === 'object') return normReserves(pr.reserves);
    const r = normReserves({}); r.instant = num(pr && pr.savings); return r;
  }
  /* Keep the score's savings figure equal to the cash tiers. */
  const cashOf = r => sum(r, CASH);
  /* Apply a new savings total to the cash tiers: the difference goes to (or comes from) instant savings first. */
  function setCash(r, total) {
    r = normReserves(r);
    let d = num(total) - cashOf(r);
    if (d >= 0) { r.instant += d; return r; }
    d = -d;
    for (const k of ['instant', 'current', 'mmf', 'term']) { const t = Math.min(r[k], d); r[k] -= t; d -= t; if (d <= 1e-9) break; }
    return r;
  }

  /* ---------- the fortress: a target for each tier ----------
     The storm's monthly gaps are paid in time order: the first two years from the Pocket and Instant layers
     (the Reserve layer takes what is above the deposit guarantee), anything beyond from Ballast bonds. What is left grows, with some gold as ballast
     and single stocks and crypto capped. Cash in one bank stays under the deposit guarantee. */
  const GOLD = 0.05, STOCK_CAP = 0.10, CRYPTO_CAP = 0.03;
  function fortress(o) {
    const R = normReserves(o.reserves);
    const W = liquid(R);
    const gaps = o.gaps || [];
    const search = Math.max(1, o.search || gaps.length);
    const E = num(o.E), shock = num(o.shock);
    const g = (a, b) => { let t = 0; for (let m = a; m < Math.min(b, search); m++) t += num(gaps[m]); return t; };
    const need1 = shock + g(0, 12), need2 = g(12, 24), need3 = g(24, 36);
    const T = normReserves({});
    let left = W;
    const put = (k, x) => { const v = Math.max(0, Math.min(left, x)); T[k] += v; left -= v; return v; };
    // Pocket: a month of essentials, up to half a month more if it is already there.
    put('current', Math.min(Math.max(R.current, E), 1.5 * E));
    // The first two years in instant-access savings, under the deposit guarantee; above it, the term deposits
    // already held, then a money-market fund. Year three and beyond in short government bonds.
    const dgs = num(o.dgs) || Infinity;
    const two = Math.max(0, need1 + need2 - T.current);
    const inst = Math.min(two, Math.max(0, dgs - T.current));
    put('instant', inst);
    const over = two - inst;
    const termKeep = Math.min(R.term, over);
    put('term', termKeep);
    put('mmf', over - termKeep);
    put('bonds', need3);
    const cashTarget = Math.max(T.current, need1) + need2 + need3;
    const growth = left;
    if (growth > 0) {
      const stocks = Math.min(R.stocks, STOCK_CAP * W), crypto = Math.min(R.crypto, CRYPTO_CAP * W);
      const gold = o.noGold ? 0 : Math.max(Math.min(R.gold, 0.1 * W), GOLD * growth);
      put('stocks', stocks); put('crypto', crypto); put('gold', Math.min(gold, left)); put('equity', left);
    }
    T.locked = R.locked;
    return { target: T, W, cashTarget, short: Math.max(0, cashTarget - W), growth, need: [need1, need2, need3] };
  }

  /* Moves from the present mix to the target, biggest first, each from one tier to one tier. */
  const FROM_ORDER = ['current', 'crypto', 'stocks', 'term', 'instant', 'mmf', 'bonds', 'gold', 'equity'];
  const TO_ORDER = ['current', 'instant', 'mmf', 'term', 'bonds', 'gold', 'equity', 'stocks', 'crypto'];
  function moves(now, target, opt) {
    opt = opt || {};
    const min = Math.max(opt.min || 0, 0);
    const ex = {}, de = {};
    FROM_ORDER.forEach(k => { ex[k] = Math.max(0, num(now[k]) - num(target[k])); });
    TO_ORDER.forEach(k => { de[k] = Math.max(0, num(target[k]) - num(now[k])); });
    const out = [];
    for (const t of TO_ORDER) {
      for (const f of FROM_ORDER) {
        if (de[t] <= min) break;
        if (f === t || ex[f] <= min) continue;
        const a = Math.min(ex[f], de[t]);
        out.push({ from: f, to: t, amount: a });
        ex[f] -= a; de[t] -= a;
      }
    }
    const growthK = ['equity', 'stocks', 'crypto'];
    return out.filter(x => x.amount > min).map(x => Object.assign(x, { amount: Math.round(x.amount), kind: !growthK.includes(x.from) && growthK.includes(x.to) ? 'grow' : 'protect' })).filter(x => x.amount > 0);
  }
  function applyMove(r, mv) {
    r = normReserves(r);
    const a = Math.min(r[mv.from], mv.amount);
    r[mv.from] -= a; r[mv.to] += a;
    return r;
  }

  /* Monthly gaps of a storm for the fortress: what the cash layers must pay. */
  function gapsOf(inp, search) {
    const g = [];
    for (let m = 0; m < search; m++) g.push(Math.max(0, num(inp.need[m]) - num(inp.income[m]) - (m === 0 ? num(inp.lump) : 0)));
    return g;
  }

  /* Everything for one profile and one storm: today's mix, the fortress mix and both runs. */
  function analyse(N, code, pr, asm, stormKey, opt) {
    opt = opt || {};
    const s = STORM[stormKey] || STORM.aiburst;
    const A = Object.assign({}, N.DEFAULT_ASSUMPTIONS, asm || {});
    const mk = market(code);
    const search = stormLength(s, code, pr.exposure || 'mid', A.typicalMonths);
    const inp = opt.inputs || fromProfile(N, code, pr, asm, s);
    const R = reservesOf(pr);
    const now = run({ storm: s, search, reserves: R, need: inp.need, income: inp.income, lump: inp.lump, shock: inp.shock, locked: mk.locked, benefitEnd: inp.benefitEnd });
    const gaps = gapsOf(inp, search);
    const fo = fortress({ reserves: R, gaps, search, E: inp.E, shock: inp.shock, dgs: mk.dgs, noGold: s.k === 'typical' });
    const after = run({ storm: s, search, reserves: fo.target, need: inp.need, income: inp.income, lump: inp.lump, shock: inp.shock, locked: mk.locked, benefitEnd: inp.benefitEnd });
    const mv = moves(R, fo.target, { min: Math.max(50, 0.005 * fo.W) });
    return { storm: s, search, market: mk, inputs: inp, reserves: R, now, fortress: fo, after, moves: mv };
  }

  /* All storms at a glance: length, runway and whether each is covered, today and with the fortress. */
  function radar(N, code, pr, asm) {
    const cache = {};
    return STORMS.map(s => {
      const key = s.k === 'typical' ? 'base' : s.costs + '|' + s.k;
      const inp = cache[key] || (cache[key] = fromProfile(N, code, pr, asm, s));
      return analyse(N, code, pr, asm, s.k, { inputs: inp });
    });
  }

  const low = t => /^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t; // keeps 'AI' upper case
  /* ---------- insights: the few things worth doing, each with one action ---------- */
  function insights(ctx) {
    const { a, all, pr, fmt, E } = ctx;
    const mk = a.market, R = a.reserves, out = [];
    const names = mk.names || {};
    const W = liquid(R);
    const cash = cashOf(R);
    const lost = all.filter(x => !x.now.survives);
    // 1. the selected storm
    if (!a.now.survives) {
      const mo = Math.max(0, a.now.runway);
      out.push({ k: 'storm', tone: 'bad', rank: 100,
        t: `${a.storm.name}: the money runs out in month *${Math.floor(mo) + 1}* of ${a.search}.`,
        v: `About ~${fmt(a.now.shortfall)}~ is missing to get through.` + (a.after.survives ? ' The fortress mix closes the gap with what you already own.' : ''),
        act: a.after.survives && a.moves.some(x => x.kind === 'protect') ? { type: 'fortress', label: 'Build the fortress' } : { type: 'tab', tab: 'fortress', label: 'See the plan' } });
    } else if (a.now.firstShare != null && a.now.loss > Math.max(50, 0.01 * W)) {
      out.push({ k: 'sale', tone: 'warn', rank: 90,
        t: `You get through the ${low(a.storm.short)} storm, but you would sell shares in month *${a.now.firstShare + 1}*, near the bottom.`,
        v: `Selling low costs about ~${fmt(a.now.loss)}~ that never comes back.` + (a.after.loss < a.now.loss * 0.5 ? ` The fortress cuts that to ${fmt(a.after.loss)}.` : ''),
        act: a.moves.some(x => x.kind === 'protect') ? { type: 'fortress', label: 'Move it to cash first' } : { type: 'tab', tab: 'storm', label: 'See the storm' } });
    }
    // 1b. the worst of the other storms
    const aiCovers = x => x.storm.k === 'aishift' && (pr.exposure === 'high' || pr.exposure === 'very');
    const others = lost.filter(x => x.storm.k !== a.storm.k && !aiCovers(x)).sort((x, y) => (x.now.runway - x.search) - (y.now.runway - y.search));
    if (others.length) {
      const o = others[0], left = Math.max(0, o.now.runway);
      out.push({ k: 'storm', tone: 'warn', rank: 85,
        t: `${o.storm.name}: the money runs out in month *${Math.floor(left) + 1}* of ${o.search}.`,
        v: (others.length > 1 ? `${others.length} other storms are not covered either. ` : '') + `About ~${fmt(o.now.shortfall)}~ is missing in this one.` + (o.after.survives ? ' Its fortress mix gets you through.' : ''),
        act: { type: 'storm', storm: o.storm.k, label: 'Test it' } });
    }
    // 2. idle current account
    const idle = R.current - Math.max(E * 1.5, 500);
    if (idle > Math.max(500, 0.25 * E)) {
      const gain = idle * mk.yieldInstant / 100;
      const move = { from: 'current', to: 'instant', amount: Math.round(idle) };
      out.push({ k: 'idle', tone: 'warn', rank: 70,
        t: `*${fmt(idle)}* sits idle in your current account.`,
        v: `In ${names.instant || 'instant-access savings'} it stays available the same day and earns about ~${fmt(gain)}~ a year.`,
        act: { type: 'move', move, label: 'Move it' } });
    }
    // 3. deposit guarantee
    const atBanks = R.current + R.instant + R.term;
    if (mk.dgs && atBanks > mk.dgs) {
      const over = atBanks - mk.dgs;
      out.push({ k: 'dgs', tone: 'warn', rank: 75,
        t: `*${fmt(over)}* is above the ${fmt(mk.dgs)} deposit guarantee if it is all at one bank.`,
        v: `${mk.dgsName} covers ${fmt(mk.dgs)} per person per bank. Split it across two banks, or hold the excess in a money-market fund, whose assets stay yours if the provider fails.`,
        act: { type: 'move', move: { from: R.instant >= over ? 'instant' : 'current', to: 'mmf', amount: Math.round(over) }, label: 'Move the excess' } });
    }
    // 4. concentration
    if (W > 0 && R.stocks / W > 0.2) {
      out.push({ k: 'stocks', tone: 'warn', rank: 65,
        t: `Single stocks are *${Math.round(R.stocks / W * 100)} %* of what you own.`,
        v: 'In 2000–02 many leading stocks fell 70–90 % and some never came back. A world fund holds 1,500 companies for a fraction of the risk.',
        act: { type: 'move', move: { from: 'stocks', to: 'equity', amount: Math.round(R.stocks - STOCK_CAP * W) }, label: 'Spread the risk' } });
    }
    if (W > 0 && R.crypto / W > 0.1) {
      out.push({ k: 'crypto', tone: 'warn', rank: 64,
        t: `Crypto is *${Math.round(R.crypto / W * 100)} %* of what you own.`,
        v: 'It fell about 75 % in 2018 and again in 2022. In a storm it counts for a quarter of its value at best.',
        act: { type: 'move', move: { from: 'crypto', to: 'equity', amount: Math.round(R.crypto - CRYPTO_CAP * W) }, label: 'Trim it' } });
    }
    // 5. cash beyond every storm
    const maxNeed = Math.max(...all.map(x => x.fortress.cashTarget + E));
    const extra = cash - maxNeed;
    if (extra > Math.max(2000, E)) {
      const real = -mk.realCash;
      out.push({ k: 'extra', tone: 'info', rank: 50,
        t: `*${fmt(extra)}* of cash is more than even the longest storm needs.`,
        v: real > 0 ? `After ${mk.inflation.toFixed(1)} % inflation, cash loses about ~${fmt(extra * real / 100)}~ of buying power a year. Invested in a world fund it would work for you.` : 'Invested in a world fund it would work for you over the long run.',
        act: { type: 'move', move: { from: R.instant >= extra ? 'instant' : 'current', to: 'equity', amount: Math.round(extra) }, label: 'Put it to work' } });
    }
    // 6. AI exposure
    const ai = all.find(x => x.storm.k === 'aishift');
    if ((pr.exposure === 'high' || pr.exposure === 'very') && ai && !ai.now.survives) {
      out.push({ k: 'ai', tone: 'info', rank: 60,
        t: `Your work is exposed to AI: the AI shift would mean a search of *${ai.search} months*.`,
        v: `Your money lasts ${isFinite(ai.now.runway) ? Math.floor(ai.now.runway) + ' months' : 'long enough'}. Every month of essentials you add to cash buys a month of search.`,
        act: { type: 'storm', storm: 'aishift', label: 'Test the AI shift' } });
    }
    if (!pr.exposure) {
      out.push({ k: 'exp', tone: 'info', rank: 40, t: 'How exposed is your work to AI?', v: 'It sets how long the AI storms last for you: from 0.8× for hands-on work to 1.4× for tasks AI already does well.', act: { type: 'tab', tab: 'storm', label: 'Set it' } });
    }
    // 7. partner in the same sector
    if (pr.partner && pr.partner.on && !pr.partner.sameSector) {
      out.push({ k: 'partner', tone: 'info', rank: 30, t: 'Do you and your partner work in the same sector?', v: 'Then one storm can take both jobs. Turn it on to test that.', act: { type: 'partner', label: 'Same sector' } });
    }
    // 8. locked pension with an early-release rule
    if (R.locked > 0 && mk.locked && mk.locked.rule !== 'none') {
      out.push({ k: 'locked', tone: 'info', rank: 20, t: 'Your pension savings are a last resort here.', v: mk.locked.text, act: null });
    }
    // 9. all clear
    if (E > 0 && !lost.length && !out.some(x => x.tone !== 'info')) {
      out.push({ k: 'clear', tone: 'good', rank: 10, t: 'Storm-proof: you get through all five storms without selling at the bottom.', v: 'Keep the layers topped up as prices rise, and test again each January.', act: { type: 'tab', tab: 'storm', label: 'See the storms' } });
    }
    return out.sort((x, y) => y.rank - x.rank);
  }

  const API = { low, ASOF, CAP, TIERS, TIER, KEYS, CASH, LAYERS, STORMS, STORM, EXPOSURE, MARKET, market, meanSearch, countryFactor, stormLength, price, worst, run, monthly, fromProfile, reservesOf, cashOf, setCash, normReserves, liquid, fortress, moves, applyMove, gapsOf, analyse, radar, insights };
  root.STORM = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
