/* Safety Net · salary board data.
   One record per city for supply chain / operations controlling and FP&A in a multinational, plus everything the
   model needs: industry effects, tax rules, rents, exchange rates, price levels and the facts behind the access score.

   House rules, read them before you change a number:
   - No personal data. No employer, no person, no real pay of anyone. Only published ranges.
   - Every figure carries a source, a date and a grade. No credible source means `pay: null` with `why`, and the board
     then says "no reliable data". Never fill a gap from memory and never copy a neighbour city.
   - `edition` is what the source calls itself; `read` is the day we read it.
   - The yearly procedure is in MAINTAINING.md, "Salary board: the yearly refresh".

   Grades
     A  official statistic or law, for this place and this job (or, for tax, checked against a published result)
     B  published guide or official figure that fits the place and the job closely
     C  a proxy: a region or country for a city, a neighbouring job title, or a figure we had to convert
     D  weak: carried over from another country, or a small or unclear sample */
(function (root) {
  'use strict';

  const ASOF = '2026-12-27';
  const READ = '2026-12-27';
  /* What was opened and what was not. `opened` on every pay and rent record says it figure by figure; a figure whose
     page was not opened says "Not opened" in its note and carries a lower grade. A search extract is not a check. */
  const READ_NOTE = 'Checked on 27 December 2026. Opened and compared with the page itself: all 24 pay ranges, 16 of the 25 rents (Munich, Frankfurt, Warsaw, Krakow, Paris, London, Copenhagen, Salzburg, Vienna, Singapore and the six US cities), the health premiums, and the data of the OECD, the World Bank and Wikidata. Not opened, because the sites refuse automated visits: the rents of Amsterdam, Zurich, Geneva, Basel, Milan, Bordeaux, Sydney, Melbourne and Perth, the US industry statistics, and the pension share in the Danish pay figure. Those come from search extracts, say so in their notes and carry a lower grade. Tax pages, bonuses, visa pay floors, vacancy rates, exchange rates and most figures marked "For comparison" were not part of this check and come from search extracts.';

  /* ---------- exchange rates: units per euro ---------- */
  const FX = { EUR: 1, USD: 1.0704, GBP: 0.83885, CHF: 0.9326, DKK: 7.4758, PLN: 4.4683, AUD: 1.6723, SGD: 1.3944,
    date: '2026-12-16', source: 'ECB euro reference rates, 16 December 2026', url: 'https://www.ecb.europa.eu/stats/exchange/eurofxref/shared/pdf/2026/12/20261216.pdf' };

  /* ---------- price levels: local currency per international dollar, private consumption, 2025 ---------- */
  const PPP = { year: 2025, source: 'World Bank, PPP conversion factor, private consumption (PA.NUS.PRVT.PP), updated 16 December 2026',
    url: 'https://data.worldbank.org/indicator/PA.NUS.PRVT.PP', conf: 'B',
    note: 'A national average. Big cities cost more than their country, so treat it as a direction, not a price tag.',
    v: { NL: 0.767344, DE: 0.718883, PL: 2.063158, CH: 1.065544, IT: 0.644824, FR: 0.732501, UK: 0.701529, DK: 6.921663, AT: 0.750352,
      AU: 1.464593, SG: 1.02381459, US: 1, BE: 0.771758, LU: 0.873002, ES: 0.607856, PT: 0.574713, SE: 8.889005, NO: 10.001321, IE: 0.903963, MC: null } };

  /* ---------- the job ---------- */
  const ROLES = [
    { k: 'controlling', name: 'Supply chain and operations controlling, FP&A', note: 'Controller, business controller or FP&A analyst in a multinational. Guides rarely split out supply chain controlling, so the board uses the finance controlling and FP&A titles closest to it.' }
  ];
  /* Robert Half defines its percentiles by experience: 25th = new to the role, 50th = solid experience, 75th = extensive
     experience. The board turns years into that step. The step is a model choice, the figures at each step are sourced. */
  const BANDS = [
    { k: 'p25', name: 'Early', from: 0, to: 3, label: 'up to 3 years' },
    { k: 'p50', name: 'Mid', from: 4, to: 8, label: '4 to 8 years' },
    { k: 'p75', name: 'Senior', from: 9, to: 60, label: '9 years or more' }
  ];

  /* ---------- industries ----------
     The effect is a multiplier on the city's base range: the industry's median pay divided by the all-industry median,
     both for the same occupation. US official statistics; nothing comparable is published for the other countries. */
  const IND_SRC = { name: 'US Bureau of Labor Statistics, OEWS May 2023, occupation 13-2051 (financial and investment analysts), median hourly pay by industry',
    url: 'https://www.bls.gov/oes/2023/may/oes132051.htm', date: '2023-05', all: 47.60, nAll: 325220, opened: false };
  const bls = k => 'https://www.bls.gov/oes/2023/may/' + k + '.htm';
  const INDUSTRIES = [
    { k: 'food', name: 'FMCG and food', med: 41.73, n: 640, naics: 'Food manufacturing (311)', url: bls('naics3_311000') },
    { k: 'energy', name: 'Energy, oil and gas', med: 50.33, n: 630, naics: 'Oil and gas extraction (211)', url: bls('naics3_211000') },
    { k: 'pharma', name: 'Pharma and health', med: 48.12, n: 870, naics: 'Pharmaceutical manufacturing (3254)', url: bls('naics4_325400') },
    { k: 'auto', name: 'Automotive', med: 49.78, n: 300, naics: 'Motor vehicle manufacturing (3361)', url: bls('naics4_336100') },
    { k: 'aero', name: 'Aerospace and defence', med: 51.02, n: 4060, naics: 'Aerospace product manufacturing (3364)', url: bls('naics4_336400') },
    { k: 'chem', name: 'Chemicals and materials', med: 48.93, n: 410, naics: 'Basic and other chemicals (3251, 3252, 3253, 3259)', url: bls('naics4_3250A1') },
    { k: 'tech', name: 'Tech', med: 48.40, n: 9210, naics: 'Computer systems design (5415)', url: bls('naics4_541500') },
    { k: 'consulting', name: 'Consulting', med: 43.42, n: 15020, naics: 'Management and technical consulting (5416)', url: bls('naics4_541600') },
    { k: 'finance', name: 'Banking and insurance', med: 46.75, n: 38120, naics: 'Credit intermediation (522)', url: bls('naics3_522000'), note: 'Banks only. The insurance median was not found; its mean ($102,560) is close to the bank level.' },
    { k: 'retail', name: 'Retail, e-commerce, logistics', med: 38.07, n: 4300, naics: 'Retail trade (44-45) and transportation and warehousing (48-49)', url: bls('naics2_44-45'), note: 'Average of the two sector medians ($36.37, n 2,100 and $39.70, n 2,200), weighted by jobs.' }
  ];
  const IND_CONF = { US: 'D', other: 'D' }; // the ratio fits US cities better (C), but the BLS pages could not be opened
  const IND_NOTE = 'Not opened: the statistics office refuses automated visits, so the figures come from search extracts and are graded D everywhere. Same occupation group, not the same job: the statistic covers financial analysts, and it is from May 2023. Outside the United States the American ratio is carried over, which makes it weaker still. A German comparison of controllers (Amadeus Fire) shows a much narrower spread, about 62,000 to 67,000 € across six industries, so expect the real effect in Europe to be smaller.';

  /* ---------- salary sources ---------- */
  const RH = 'Robert Half';
  const rhBasis = 'Percentiles: 25th for people new to the role, 50th for solid experience, 75th for extensive experience. Base pay, without bonus.';

  /* ---------- cities ----------
     pay: gross base a year, in `cur`. basis: what the three figures are. scope: how close the place fits.
     lang: working languages of the place. gawc: class in the GaWC 2026 list. hub: see HUB. */
  const CITIES = [
    { k: 'ams', name: 'Amsterdam', cc: 'NL', lang: ['nl'], gawc: 'Alpha',
      pay: { p25: 65000, p50: 83000, p75: 95000, basis: 'percentiles', scope: 'country', role: 'Business controller', src: RH + ' salary guide, Netherlands', edition: '2027', date: '2026', url: 'https://www.roberthalf.com/nl/en/job-details/business-controller', conf: 'C', opened: true,
        note: 'National range. Business controller is a neighbouring title. The same page lists the financial controller at 70,000 / 84,250 / 93,000 €.', alt: 'Michael Page Netherlands 2026: 65,000 to 80,000 € junior, 80,000 to 100,000 € mid-level, above 100,000 € senior, holiday allowance included.' },
      rent: { v: 2285, per: 'm²', unit: 28.56, src: 'Pararius rental monitor, new lettings in the free sector', date: '2026-Q3', url: 'https://www.pararius.com/news/most-expensive-rental-homes-now-sold-most-often', conf: 'C', opened: false, note: 'Not opened: the site refuses automated visits, so the figure comes from a search extract. 28.56 € per m² × 80. Free sector only, so above what sitting tenants pay.' } },
    { k: 'muc', name: 'Munich', cc: 'DE', lang: ['de'], gawc: 'Alpha−',
      pay: { p25: 64975, p50: 84750, p75: 101700, basis: 'percentiles', scope: 'city', role: 'Controller', src: RH + ' Gehaltsübersicht, Munich', edition: '2027', date: '2026', url: 'https://www.roberthalf.com/de/de/job-details/controller/munchen', conf: 'B', opened: true, note: 'The page moved to the 2027 edition; the board showed the 2026 one before.', alt: 'Hays is lower for Germany as a whole: 50,000 to 70,000 € on average, 60,000 to 115,000 € for senior controllers.' },
      rent: { v: 1732, per: 'm²', unit: 21.65, src: 'immowelt Mietkompass, asking rents', date: '2026-10-01', url: 'https://content.cdn.immowelt.com/iw_group2/import/Redaktion/Pressemitteilungen/2026/20261001_immowelt_Mietkompass_Q3.pdf', conf: 'B', opened: true, note: '21.65 € per m² × 80, homes in existing buildings, not new ones. Other portals differ by one to two euros.' } },
    { k: 'fra', name: 'Frankfurt', cc: 'DE', lang: ['de'], gawc: 'Alpha',
      pay: { p25: 63250, p50: 82500, p75: 99000, basis: 'percentiles', scope: 'city', role: 'Controller', src: RH + ' Gehaltsübersicht, Frankfurt', edition: '2027', date: '2026', url: 'https://www.roberthalf.com/de/de/job-details/controller/frankfurt', conf: 'B', opened: true, note: 'The page moved to the 2027 edition; the board showed the 2026 one before.', alt: 'Germany as a whole, 2027 edition: 57,500 / 75,000 / 90,000 €. Hays is lower for Germany as a whole: 50,000 to 70,000 € on average, 60,000 to 115,000 € for senior controllers.' },
      rent: { v: 1370, per: 'm²', unit: 17.12, src: 'immowelt Mietkompass, asking rents', date: '2026-10-01', url: 'https://content.cdn.immowelt.com/iw_group2/import/Redaktion/Pressemitteilungen/2026/20261001_immowelt_Mietkompass_Q3.pdf', conf: 'B', opened: true, note: '17.12 € per m² × 80, homes in existing buildings, not new ones. Other portals differ by one to two euros.' } },
    { k: 'waw', name: 'Warsaw', cc: 'PL', lang: ['pl'], gawc: 'Alpha',
      pay: { p25: 99960, p50: 132120, p75: 167040, basis: 'percentiles', scope: 'region', role: 'Financial controller (kontroler finansowy)', src: 'wynagrodzenia.pl survey on praca.money.pl, Mazowieckie region', edition: 'undated page', date: '2026', url: 'https://praca.money.pl/wynagrodzenia/s/kontroler-finansowy/w/mazowieckie/', n: 498, conf: 'C', opened: true,
        note: 'Published by the month (8,330 / 11,010 / 13,920 zł), × 12. Financial controller is a neighbouring title. The page gives no survey date and says its 498 reports come from Warsaw; the city median is 11,020 zł.', alt: 'A Robert Half advert for Warsaw offered 15,000 to 20,000 zł a month.' },
      rent: { v: 6272, per: 'm²', unit: 78.4, src: 'Rankomat and Rentier.io rental report', date: '2026-11', url: 'https://rankomat.pl/o-nas/biuro-prasowe/najem-mieszkan-listopad-2026-r-raport-rankomat-pl-i-rentier-io', conf: 'B', opened: true, note: '78.4 zł per m² × 80. OnGeo puts flats of 60 to 89 m² at 6,090 zł (April 2026).' } },
    { k: 'krk', name: 'Krakow', cc: 'PL', lang: ['pl'], gawc: 'High sufficiency',
      pay: { p25: 81720, p50: 106320, p75: 141120, basis: 'percentiles', scope: 'region', role: 'Financial controller (kontroler finansowy)', src: 'wynagrodzenia.pl survey on praca.money.pl, Małopolskie region', edition: 'undated page', date: '2026', url: 'https://praca.money.pl/wynagrodzenia/s/kontroler-finansowy/w/malopolskie/', n: 119, conf: 'C', opened: true,
        note: 'Published by the month (6,810 / 8,860 / 11,760 zł), × 12. Financial controller is a neighbouring title. The page gives no survey date and says its 119 reports come from Krakow; the city median is 9,000 zł.', alt: 'Two adverts for Krakow: 10,000 to 15,000 zł and 15,000 to 18,000 zł a month.' },
      rent: { v: 5112, per: 'm²', unit: 63.9, src: 'Rankomat and Rentier.io rental report', date: '2026-11', url: 'https://rankomat.pl/o-nas/biuro-prasowe/najem-mieszkan-listopad-2026-r-raport-rankomat-pl-i-rentier-io', conf: 'B', opened: true, note: '63.9 zł per m² × 80. OnGeo puts flats of 60 to 89 m² at 4,284 zł (April 2026).' } },
    { k: 'zrh', name: 'Zurich', cc: 'CH', lang: ['de'], gawc: 'Alpha−', taxKey: 'CH-ZH',
      pay: { p25: 112200, p50: 130900, p75: 143000, basis: 'percentiles', scope: 'city', role: 'Controller', src: RH + ' Lohnübersicht, Zurich', edition: '2027', date: '2026', url: 'https://www.roberthalf.com/ch/de/job-details/controller/zurich', conf: 'B', opened: true, note: '', alt: 'FP&A analyst on the same page: 110,000 / 128,425 / 152,075 CHF.' },
      rent: { v: 2800, per: 'flat', src: 'livingease.ch, median for 3 to 3.5 rooms', date: '2026-10', url: 'https://livingease.ch/blog/de/mietpreise-schweiz-nach-stadt', conf: 'D', opened: false, note: 'Not opened: the site refuses automated visits, so the figure comes from a search extract. Median flat of 3 to 3.5 rooms; the size in m² is not stated. From a relocation blog, not an official series.' } },
    { k: 'gva', name: 'Geneva', cc: 'CH', lang: ['fr'], gawc: 'Beta', taxKey: 'CH-GE',
      pay: { p25: 108120, p50: 126140, p75: 137800, basis: 'percentiles', scope: 'city', role: 'Controller', src: RH + ' salary guide, Geneva', edition: '2027', date: '2026', url: 'https://www.roberthalf.com/ch/en/job-details/controller/geneva', conf: 'B', opened: true, note: '', alt: 'FP&A analyst on the same page: 106,000 / 123,755 / 146,545 CHF.' },
      rent: { v: 2500, per: 'flat', src: 'livingease.ch, median for 3 to 3.5 rooms', date: '2026-10', url: 'https://livingease.ch/blog/de/mietpreise-schweiz-nach-stadt', conf: 'D', opened: false, note: 'Not opened: the site refuses automated visits, so the figure comes from a search extract. From a relocation blog. Geneva counts the kitchen as a room, so its "3.5 rooms" can be smaller than elsewhere.' } },
    { k: 'bsl', name: 'Basel', cc: 'CH', lang: ['de'], gawc: null, taxKey: 'CH-BS',
      pay: { p25: 102000, p50: 119000, p75: 130000, basis: 'percentiles', scope: 'country', role: 'Controller', src: RH + ' salary guide, Switzerland', edition: '2027', date: '2026', url: 'https://www.roberthalf.com/ch/en/job-details/controller', conf: 'C', opened: true, note: 'National range. Indeed shows a mean of 113,384 CHF for controllers in Basel from 119 reports, which supports using it for the city.', alt: '' },
      rent: { v: 1980, per: 'flat', src: 'livingease.ch, median for 3 to 3.5 rooms', date: '2026-10', url: 'https://livingease.ch/blog/de/mietpreise-schweiz-nach-stadt', conf: 'D', opened: false, note: 'Not opened: the site refuses automated visits, so the figure comes from a search extract. From a relocation blog, not an official series.' } },
    { k: 'mil', name: 'Milan', cc: 'IT', lang: ['it'], gawc: 'Alpha',
      pay: { p25: 40500, p50: 52000, p75: 65000, basis: 'band midpoints', scope: 'city', role: 'Controller, senior controller, head of management control', src: 'Hays Italia Salary Guide, Milan table, industry', edition: '2026', date: '2025-11', url: 'https://www.qualenergia.it/wp-content/uploads/2026/05/Hays-Italia-Salary-Guide-2026.pdf', n: 1300, conf: 'C', opened: true,
        note: 'Hays prints bands by experience, not percentiles: controller 38,000 to 43,000 € (2 to 5 years), senior controller 48,000 to 56,000 € (5 to 10), head of management control 60,000 to 70,000 € (10 or more). So the upper two steps are senior titles. The board shows the middle of each band. About 1,300 people answered the whole survey; the number of controllers is not given.', alt: 'Michael Page Italy 2026, industrial controller: 45,000 to 55,000 € (up to 5 years), 55,000 to 70,000 € (5 to 10), more than 70,000 € above that.' },
      rent: { v: 1792, per: 'm²', unit: 22.4, src: 'idealista, asking rents', date: '2026-Q3', url: 'https://www.idealista.it/news/node/471145', conf: 'C', opened: false, note: 'Not opened: the site refuses automated visits, so the figure comes from a search extract. 22.4 € per m² × 80.' } },
    { k: 'par', name: 'Paris', cc: 'FR', lang: ['fr'], gawc: 'Alpha+',
      pay: { p25: 59400, p50: 70200, p75: 81000, basis: 'percentiles', scope: 'city', role: 'FP&A analyst', src: RH + ' guide des salaires, Paris', edition: '2027', date: '2026', url: 'https://www.roberthalf.com/fr/fr/details-emploi/fpa-analyst/paris', conf: 'C', opened: true, note: 'FP&A analyst is a neighbouring title to controller. The 2027 page replaces the 2026 figures; the old link now leads to a list of jobs.', alt: 'Financial controller, 2027 edition: 64,800 / 78,840 / 91,800 €. FP&A manager: 70,200 / 81,000 / 91,800 €.' },
      rent: { v: 2496, per: 'm²', unit: 31.2, src: 'Deloitte Property Index, 15th edition', date: '2025', url: 'https://www.deloitte.com/content/dam/assets-zone2/cz-sk/cs/docs/industries/real-estate/property-index/2026_ADV_Property-index_Brochure_small.pdf', conf: 'B', opened: true, note: '31.2 € per m² × 80. The edition of October 2026 reports 2025 rents.' } },
    { k: 'bod', name: 'Bordeaux', cc: 'FR', lang: ['fr'], gawc: 'Sufficiency',
      pay: { p25: 52470, p50: 62010, p75: 71550, basis: 'percentiles', scope: 'city', role: 'FP&A analyst', src: RH + ' guide des salaires, Bordeaux', edition: '2027', date: '2026', url: 'https://www.roberthalf.com/fr/fr/details-emploi/fpa-manager/bordeaux', conf: 'C', opened: true, note: 'FP&A analyst is a neighbouring title to controller; it is listed on the page of the FP&A manager. The page moved to the 2027 edition.', alt: 'Financial controller, same page: 57,240 / 69,642 / 81,090 €.' },
      rent: { v: 1360, per: 'm²', unit: 17, src: 'SeLoger, flats of all sizes', date: '2026-11', url: 'https://www.seloger.com/prix-de-l-immo/location/aquitaine/gironde/bordeaux/330063.htm', conf: 'C', opened: false, note: 'Not opened: the site refuses automated visits, so the figure comes from a search extract. 17 € per m² × 80. Larger flats cost less per m²: one source has 14.60 € for three rooms and more.' } },
    { k: 'lon', name: 'London', cc: 'UK', lang: ['en'], gawc: 'Alpha++',
      pay: { p25: 63500, p50: 72000, p75: 82250, basis: 'percentiles', scope: 'city', role: 'FP&A analyst', src: RH + ' salary guide, London', edition: '2027', date: '2026', url: 'https://www.roberthalf.com/gb/en/job-details/financial-planning-analysis-analyst/london', conf: 'C', opened: true, note: 'FP&A analyst is a neighbouring title to controller, which the page does not list.', alt: 'United Kingdom as a whole: £46,750 / £53,000 / £60,500.' },
      rent: { v: 2251, per: 'flat', src: 'ONS Price Index of Private Rents, average two-bedroom home in London', date: '2026-10', url: 'https://ftrlondon.co.uk/rent-index/london/2-bedroom', conf: 'B', opened: true, note: 'Official figure, read on a site that republishes it. All of Greater London, new and sitting tenants, two bedrooms of any size.' } },
    { k: 'cph', name: 'Copenhagen', cc: 'DK', lang: ['da'], gawc: 'Beta',
      pay: { p25: 545746, p50: 680874, p75: 853048, basis: 'percentiles, pension taken out', scope: 'country', role: 'Controller', src: 'Statistics Denmark, LONS20, through loen.dk', edition: 'latest on loen.dk', date: '2026', url: 'https://loen.dk/controller', conf: 'D', opened: true,
        raw: { p25: 622968, p50: 777216, p75: 973752, factor: 0.876043, of: 'standardised earnings with pension' },
        note: 'The statistic is national and includes pension (51,914 / 64,768 / 81,146 kr. a month). The board takes the employer pension out with the ratio of two means, 59,669 / 68,112 = 0.876, then × 12. The page confirms the figures with pension. The mean without pension (59,669) is not on it and Statistics Denmark could not be opened, so the conversion is not opened and the grade is D. The occupation group also covers auditors and accountants.', alt: 'LønRadar, business controller, 34 reports: 44,000 / 46,870 / 56,650 kr. a month.' },
      rent: { v: 15280, per: 'm²', unit: 191, src: 'BoligScout, homes of 80 to 109 m²', date: '2026-12', url: 'https://boligscout.dk/huslejedata/koebenhavn', conf: 'B', opened: true, note: '191 kr. per m² × 80, from adverts in the matching size band (178 to 204 kr.).' } },
    { k: 'szg', name: 'Salzburg', cc: 'AT', lang: ['de'], gawc: null,
      pay: null, why: 'No salary guide or statistic for this job in Salzburg was found. Only two job adverts with a legal minimum turned up, and one of them looks old. Using the Austrian range would only copy Vienna.',
      rent: { v: 1757, per: 'm²', unit: 21.96, src: 'ImmoScout24 Austria, provincial capitals', date: '2026-04', url: 'https://www.immobilienscout24.at/unternehmen/presse/presseaussendungen/2026/21-05-2026-landeshauptstaedte-miete.html', conf: 'B', opened: true, note: '21.96 € per m² × 80, median of offers from January to April 2026, service charges included, heating and power not.' } },
    { k: 'vie', name: 'Vienna', cc: 'AT', lang: ['de'], gawc: 'Beta+',
      pay: { p25: 62500, p50: 72750, p75: 83000, basis: 'low, average, high', scope: 'country', role: 'Financial controller', src: 'Michael Page Austria, Finance & Accounting', edition: '2026', date: '2026', url: 'https://www.michaelpage.at/personalberatung/management-tipps/finance-accounting-2026-finanzsektor-im-wandel', conf: 'C', opened: true, note: 'National minimum, average and maximum, not percentiles. Financial controller is a neighbouring title. The same page puts "Controller" much higher, at 73,000 / 93,500 / 114,000 €. The board keeps the lower title, because Michael Page adverts for Vienna in autumn 2026 (from search extracts) asked for 54,000 to 85,000 €.', alt: '' },
      rent: { v: 1808, per: 'm²', unit: 22.6, src: 'ImmoScout24 Austria, asking rents January to September', date: '2026-Q3', url: 'https://www.immobilienscout24.at/unternehmen/presse/presseaussendungen/2026/13-10-2026-mietpreise.html', conf: 'B', opened: true, note: '22.60 € per m² × 80, service charges included, heating and power not.' } },
    { k: 'syd', name: 'Sydney', cc: 'AU', lang: ['en'], gawc: 'Alpha+',
      pay: { p25: 141700, p50: 152600, p75: 163500, basis: 'percentiles', scope: 'city', role: 'Finance business partner', src: RH + ' salary guide, Sydney', edition: '2026', date: '2026', url: 'https://www.roberthalf.com/au/en/job-details/finance-business-partner/sydney', conf: 'C', opened: true, note: 'Finance business partner is a step above an analyst or controller role. The same page lists the financial analyst at 114,450 / 125,350 / 136,250 A$. Gross base pay without bonus and superannuation.', alt: '' },
      rent: { v: 3380, per: 'flat', src: 'Domain rental report, median unit', date: '2026-Q3', url: 'https://www.domain.com.au/research/rental-report/september-2026/', conf: 'D', opened: false, note: 'Not opened: the site refuses automated visits, so the figure comes from a search extract. A$780 a week × 52 / 12. The median unit is often smaller than 80 m².' } },
    { k: 'mel', name: 'Melbourne', cc: 'AU', lang: ['en'], gawc: 'Alpha−',
      pay: { p25: 133900, p50: 144200, p75: 154500, basis: 'percentiles', scope: 'city', role: 'Finance business partner', src: RH + ' salary guide, Melbourne', edition: '2026', date: '2026', url: 'https://www.roberthalf.com/au/en/job-details/finance-business-partner/melbourne', conf: 'C', opened: true, note: 'Finance business partner is a step above an analyst or controller role. The same page lists the financial analyst at 108,150 / 118,450 / 128,750 A$. Gross base pay without bonus and superannuation.', alt: '' },
      rent: { v: 2600, per: 'flat', src: 'Domain rental report, median unit', date: '2026-Q3', url: 'https://www.domain.com.au/research/rental-report/september-2026/', conf: 'D', opened: false, note: 'Not opened: the site refuses automated visits, so the figure comes from a search extract. A$600 a week × 52 / 12. The median unit is often smaller than 80 m².' } },
    { k: 'per', name: 'Perth', cc: 'AU', lang: ['en'], gawc: 'Beta',
      pay: { p25: 141700, p50: 152600, p75: 163500, basis: 'percentiles', scope: 'city', role: 'Finance business partner', src: RH + ' salary guide, Perth', edition: '2026', date: '2026', url: 'https://www.roberthalf.com/au/en/job-details/senior-finance-business-partner/perth', conf: 'C', opened: true, note: 'Listed on the page of the senior role, with the same figures as Sydney. Finance business partner is a step above an analyst or controller role. The same page lists the financial analyst at 114,450 / 125,350 / 136,250 A$. Gross base pay without bonus and superannuation.', alt: '' },
      rent: { v: 3033, per: 'flat', src: 'Domain rental report, median unit; REIWA has the same figure', date: '2026-Q3', url: 'https://www.domain.com.au/research/rental-report/september-2026/', conf: 'D', opened: false, note: 'Not opened: the site refuses automated visits, so the figure comes from a search extract. A$700 a week × 52 / 12. The median unit is often smaller than 80 m².' } },
    { k: 'sin', name: 'Singapore', cc: 'SG', lang: ['en'], gawc: 'Alpha+',
      pay: { p25: 80000, p50: 95000, p75: 110000, basis: 'percentiles', scope: 'city', role: 'FP&A business analyst', src: RH + ' salary guide, Singapore', edition: '2026', date: '2026', url: 'https://www.roberthalf.com/sg/en/job-details/financial-planning-analysis-business-analyst', conf: 'C', opened: true, note: 'FP&A or business analyst is a neighbouring title to controller. Gross base pay without bonus and provident fund.', alt: 'FP&A or business manager, same page: 125,000 / 150,000 / 180,000 S$.' },
      rent: { v: 4300, per: 'flat', src: 'Propkaki, median two-bedroom condo in the city fringe (RCR), from URA contracts', date: '2025-Q4 to 2026-Q3', n: 9980, url: 'https://propkaki.sg/market/questions/how-much-does-it-cost-to-rent-a-condo-in-singapore', conf: 'B', opened: true, note: 'The middle one of three regions: 5,300 S$ in the centre, 3,600 S$ further out. The median rests on 9,980 contracts. The size of the flats is not stated.' } },
    { k: 'nyc', name: 'New York', cc: 'US', lang: ['en'], gawc: 'Alpha+', taxKey: 'US-NY',
      pay: { p25: 129675, p50: 148785, p75: 163800, basis: 'low, mid, high', scope: 'city', role: 'Senior financial analyst', src: RH + ' salary guide, New York', edition: '2027', date: '2026', url: 'https://www.roberthalf.com/us/en/job-details/senior-financial-analyst/new-york-ny', conf: 'C', opened: true, note: 'Senior financial analyst is a step above the job of this board. The same page lists the plain financial analyst at 98,280 / 113,295 / 128,310 $, so a mid-level hire may earn that instead. Projected 2027 starting pay.', alt: 'BLS mean for financial analysts in the metro area, May 2023: $146,450.' },
      rent: { v: 2971, per: 'flat', src: 'HUD Fair Market Rent, two bedrooms, fiscal year 2027', date: '2026-10-01', url: 'https://www.huduser.gov/portal/datasets/fmr.html', conf: 'C', opened: true, note: 'The 40th percentile of the whole metro area with utilities. A flat you find today in Manhattan or inner Brooklyn costs far more.' } },
    { k: 'lax', name: 'Los Angeles', cc: 'US', lang: ['en'], gawc: 'Alpha', taxKey: 'US-CA',
      pay: { p25: 124450, p50: 142790, p75: 157200, basis: 'low, mid, high', scope: 'city', role: 'Senior financial analyst', src: RH + ' salary guide, Los Angeles', edition: '2027', date: '2026', url: 'https://www.roberthalf.com/us/en/job-details/senior-financial-analyst/los-angeles-ca', conf: 'C', opened: true, note: 'Senior financial analyst is a step above the job of this board. The same page lists the plain financial analyst at 94,320 / 108,730 / 123,140 $, so a mid-level hire may earn that instead. Projected 2027 starting pay.', alt: 'BLS mean for financial analysts in the metro area, May 2023: $116,990.' },
      rent: { v: 2964, per: 'flat', src: 'HUD Fair Market Rent, two bedrooms, fiscal year 2027', date: '2026-10-01', url: 'https://www.huduser.gov/portal/datasets/fmr.html', conf: 'C', opened: true, note: 'The 40th percentile of the metro area with utilities, so below what a new contract in the city asks. HUD\'s own table confirms $2,964.' } },
    { k: 'was', name: 'Washington DC', cc: 'US', lang: ['en'], gawc: 'Alpha−', taxKey: 'US-DC',
      pay: { p25: 126350, p50: 144970, p75: 159600, basis: 'low, mid, high', scope: 'city', role: 'Senior financial analyst', src: RH + ' salary guide, Washington DC', edition: '2027', date: '2026', url: 'https://www.roberthalf.com/us/en/job-details/senior-financial-analyst/washington-dc', conf: 'C', opened: true, note: 'Senior financial analyst is a step above the job of this board. The same page lists the plain financial analyst at 95,760 / 110,390 / 125,020 $, so a mid-level hire may earn that instead. Projected 2027 starting pay.', alt: 'BLS mean for financial analysts in the metro area, May 2023: $118,140.' },
      rent: { v: 2438, per: 'flat', src: 'HUD Fair Market Rent, two bedrooms, fiscal year 2027', date: '2026-10-01', url: 'https://www.huduser.gov/portal/datasets/fmr.html', conf: 'C', opened: true, note: 'The 40th percentile of the metro area with utilities, so below what a new contract in the city asks.' } },
    { k: 'sea', name: 'Seattle', cc: 'US', lang: ['en'], gawc: 'Beta', taxKey: 'US-WA',
      pay: { p25: 123500, p50: 141700, p75: 156000, basis: 'low, mid, high', scope: 'city', role: 'Senior financial analyst', src: RH + ' salary guide, Seattle', edition: '2027', date: '2026', url: 'https://www.roberthalf.com/us/en/job-details/senior-financial-analyst/seattle-wa', conf: 'C', opened: true, note: 'Senior financial analyst is a step above the job of this board. The same page lists the plain financial analyst at 93,600 / 107,900 / 122,200 $, so a mid-level hire may earn that instead. Projected 2027 starting pay.', alt: '' },
      rent: { v: 2549, per: 'flat', src: 'HUD Fair Market Rent, two bedrooms, fiscal year 2027', date: '2026-10-01', url: 'https://section8lookup.com/fmr/wa/seattle-bellevue', conf: 'C', opened: true, note: 'The 40th percentile of the metro area with utilities, so below what a new contract in the city asks.' } },
    { k: 'chi', name: 'Chicago', cc: 'US', lang: ['en'], gawc: 'Alpha', taxKey: 'US-IL',
      pay: { p25: 118750, p50: 136250, p75: 150000, basis: 'low, mid, high', scope: 'city', role: 'Senior financial analyst', src: RH + ' salary guide, Chicago', edition: '2027', date: '2026', url: 'https://www.roberthalf.com/us/en/job-details/senior-financial-analyst/chicago-il', conf: 'C', opened: true, note: 'Senior financial analyst is a step above the job of this board. The same page lists the plain financial analyst at 90,000 / 103,750 / 117,500 $, so a mid-level hire may earn that instead. Projected 2027 starting pay.', alt: 'BLS mean for financial analysts in the metro area, May 2023: $123,000.' },
      rent: { v: 2011, per: 'flat', src: 'HUD Fair Market Rent, two bedrooms, fiscal year 2027', date: '2026-10-01', url: 'https://www.huduser.gov/portal/datasets/fmr.html', conf: 'C', opened: true, note: 'The 40th percentile of the metro area with utilities, so below what a new contract in the city asks.' } },
    { k: 'dal', name: 'Dallas', cc: 'US', lang: ['en'], gawc: 'Beta+', taxKey: 'US-TX',
      pay: { p25: 108300, p50: 124260, p75: 136800, basis: 'low, mid, high', scope: 'city', role: 'Senior financial analyst', src: RH + ' salary guide, Dallas', edition: '2027', date: '2026', url: 'https://www.roberthalf.com/us/en/job-details/senior-financial-analyst/dallas-tx', conf: 'C', opened: true, note: 'Senior financial analyst is a step above the job of this board. The same page lists the plain financial analyst at 82,080 / 94,620 / 107,160 $, so a mid-level hire may earn that instead. Projected 2027 starting pay.', alt: 'BLS mean for financial analysts in the metro area, May 2023: $102,190.' },
      rent: { v: 1807, per: 'flat', src: 'HUD Fair Market Rent, two bedrooms, fiscal year 2027', date: '2026-10-01', url: 'https://www.huduser.gov/portal/datasets/fmr.html', conf: 'C', opened: true, note: 'The 40th percentile of the metro area with utilities, so below what a new contract in the city asks.' } },
    { k: 'mco', name: 'Monaco', cc: 'MC', lang: ['fr'], gawc: null,
      pay: null, why: 'Monaco publishes only an average for all private-sector jobs (about 5,195 € a month in 2025, IMSEE). There is no published range for controlling or FP&A, and that average says nothing about this job.',
      rent: null, rentWhy: 'There is no official open-market rent per m². Agency sites quote figures without saying how they were measured, and the only published prices per m² belong to regulated flats.' }
  ];

  /* ---------- countries: tax rules, bonus, visas, vacancies ----------
     All tax rules: one single person without children, no church tax, no company pension beyond the law, no extra
     deductions. `check` names a published result the function was compared with. */
  const COUNTRIES = {
    NL: { name: 'Netherlands', flag: 'NL', cur: 'EUR', app: 'NL', ef: 609, eu: true, year: 2026, conf: 'A',
      tax: { box1: [[38883, 0.3575], [78426, 0.3756], [null, 0.495]], ahk: { max: 3115, from: 29736, rate: 0.06398 },
        ak: [[11965, 0, 0, 0.08324], [25845, 996, 11965, 0.31009], [45592, 5300, 25845, 0.0195], [132920, 5685, 45592, -0.0651]] },
      taxSrc: [['Belastingdienst, rates and tax credits 2026', 'https://www.belastingdienst.nl/wps/wcm/connect/nl/voorlopige-aanslag/content/voorlopige-aanslag-tarieven-en-heffingskortingen'], ['Belastingdienst, employed person\'s tax credit table 2026', 'https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/inkomstenbelasting/heffingskortingen_boxen_tarieven/heffingskortingen/arbeidskorting/tabel-arbeidskorting-2026']],
      check: '80,000 € gross gives 53,914 € net a year, a published 2026 example.',
      assume: ['National insurance is part of the first tax rate. The gross figure is read as including holiday allowance.', 'A company pension share is not taken off. The health premium is paid to the insurer, so it comes off after the net pay.'],
      change: ['The tax break for staff hired from abroad (the "30 % ruling") raises net pay for some years; it is not applied.', 'Most employers take a pension contribution from pay; ask for the percentage.'],
      vac: { v: 4.0, date: '2026-Q3', src: 'Eurostat job vacancy rate, released 16 December 2026', conf: 'B' }, bonus: null,
      visa: { route: 'Highly skilled migrant permit through a recognised sponsor', min: 71304, note: '5,942 € a month from age 30, 2026, without holiday allowance.', src: 'Netherlands threshold reported by several guides, 2026' } },
    DE: { name: 'Germany', flag: 'DE', cur: 'EUR', app: 'DE', ef: 611, eu: true, year: 2026, conf: 'A',
      tax: { rv: 0.093, av: 0.013, kv: 0.073, zus: 0.0145, pv: 0.024, bbgRv: 101400, bbgKv: 69750, kvTax: 0.0845, pausch: 1266, soliFree: 20350,
        tariff: { g: 12348, z2: 17799, z3: 69878, z4: 277825, a2: 914.51, b2: 1400, a3: 173.10, b3: 2397, c3: 1034.87, r4: 0.42, c4: 11135.63, r5: 0.45, c5: 19470.38 } },
      taxSrc: [['Federal government, contribution ceilings 2026', 'https://www.bundesregierung.de/breg-de/aktuelles/beitragsgemessungsgrenzen-2386514'], ['lohn-info.de, contribution rates 2026', 'https://www.lohn-info.de/sozialversicherungsbeitraege2026.html'], ['Income tax tariff 2026: the rule set of this app', 'https://www.gesetze-im-internet.de/estg/__32a.html']],
      check: '85,000 € gross gives 50,675 € net a year, the figure of deutschland-rechner.de and lohntastik.de for 2026.',
      assume: ['Tax class 1, public health insurance with the average extra rate of 2.9 %, childless surcharge in care insurance.'],
      change: ['Church tax would lower net pay; the board leaves it out.', 'Private health insurance or a fund with another extra rate.', 'With a spouse on lower pay, tax class 3 or joint assessment raises net pay.'],
      vac: { v: 2.3, date: '2026-Q3', src: 'Eurostat job vacancy rate, through secondary sources', conf: 'C' },
      bonus: { lo: 5, hi: 15, conf: 'C', src: 'fact-talents.de, controlling in Germany 2026', url: 'https://www.fact-talents.de/ratgeber/gehalt-controller', note: 'The source gives 5 to 15 % of target pay, which is slightly more as a share of base.' },
      visa: { route: 'EU Blue Card', min: 50700, note: 'Standard threshold from 1 January 2026.', src: 'Reported by several guides, 2026' } },
    PL: { name: 'Poland', flag: 'PL', cur: 'PLN', app: 'PL', ef: 587, eu: true, year: 2026, conf: 'A',
      tax: { er: 0.1126, sick: 0.0245, cap: 282600, health: 0.09, costs: 3000, bands: [[120000, 0.12], [null, 0.32]], credit: 3600 },
      taxSrc: [['GazetaPrawna, contribution cap 2026', 'https://www.gazetaprawna.pl/praca/artykuly/10493630,az-282-600-zl-dopiero-taki-przychod-zwolni-ze-skladek-zus-w-2026-r.html'], ['Pay calculator 2026 with all rates', 'https://solid.jobs/kalkulator-wynagrodzen/uop/6700/8100']],
      check: '10,000 zł a month gives 7,147 zł net and the minimum wage of 4,806 zł gives 3,606 zł, both published 2026 figures.',
      assume: ['Employment contract (umowa o pracę), standard costs of 250 zł a month, no youth relief, no PPK pension plan.'],
      change: ['The PPK pension plan takes a share of pay unless you opt out.', 'Income-tax relief for young people.', 'A move to a B2B contract changes everything about this calculation.'],
      vac: { v: 0.8, date: '2026-Q3', src: 'Eurostat job vacancy rate, released 16 December 2026', conf: 'B' }, bonus: null,
      visa: { route: 'EU Blue Card or work permit', min: null, note: 'No 2026 threshold found.', src: null } },
    'CH': { name: 'Switzerland', flag: 'CH', cur: 'CHF', app: 'CH', ef: 557, eu: false, year: 2026, conf: 'B',
      vac: { v: 1.6, date: '2026-Q3', src: 'Federal Statistical Office, BESTA, through bluewin.ch', conf: 'B' }, bonus: null,
      visa: { route: 'Work permit within a yearly quota for people from outside the EU and EFTA', min: null, note: 'The employer must show that nobody in Switzerland or the EU was found.', src: 'State Secretariat for Migration' } },
    IT: { name: 'Italy', flag: 'IT', cur: 'EUR', app: 'IT', ef: 541, eu: true, year: 2026, conf: 'A',
      tax: { inps: 0.0919, add: 0.01, first: 56224, cap: 122295, irpef: [[28000, 0.23], [50000, 0.33], [null, 0.43]],
        region: [[15000, 0.0123], [28000, 0.0158], [50000, 0.0172], [null, 0.0173]], city: 0.008 },
      taxSrc: [['Fiscomania, IRPEF after the 2026 budget law', 'https://fiscomania.com/aliquote-irpef/'], ['INPS circular 6 of 30 January 2026', 'https://www.inps.it/content/dam/inps-site/it/scorporati/circolari-e-messaggi/2026/01/Circolare_15151/Allegati/16546_Circolare-numero-6-del-30-01-2026.pdf'], ['Regional surtax, Lombardy', 'https://tuttocalcolo.it/addizionale-irpef/lombardia']],
      check: '50,000 € gross gives 32,568 € net a year, the figure of calcolastipendionetto.com for Milan.',
      assume: ['Regional surtax of Lombardy and city surtax of Milan (0.8 %) included.', 'Pay is spread over 12 months; Italian contracts pay 13 or 14 times.'],
      change: ['The tax break for people who move to Italy (impatriati) cuts taxable pay for some years; it is not applied.', 'Larger firms take a slightly higher social contribution than the 9.19 % used here.'],
      vac: { v: 1.4, date: '2026-Q3', src: 'Eurostat job vacancy rate (firms with 10 staff or more), through a secondary source', conf: 'C' },
      bonus: { lo: 10, hi: 15, conf: 'B', src: 'Michael Page Italy salary guide 2026, controllers', url: 'https://www.michaelpage.it/', note: '' },
      visa: { route: 'EU Blue Card', min: null, note: 'No 2026 threshold found.', src: null } },
    FR: { name: 'France', flag: 'FR', cur: 'EUR', app: 'FR', ef: 530, eu: true, year: 2026, conf: 'A',
      tax: { pass: 48060, plaf: 0.069, deplaf: 0.004, t1: 0.0401, t2: 0.0972, cet: 0.0014, apec: 0.00024, csg: 0.092, csgDed: 0.068, crds: 0.005, csgBase: 0.9825,
        abatt: 0.10, abattMax: 14555, abattMin: 509, bands: [[11600, 0], [29579, 0.11], [84577, 0.30], [181917, 0.41], [null, 0.45]], decote: { a: 897, r: 0.4525 } },
      taxSrc: [['Income tax scale 2026, checked against service-public', 'https://donnees-publiques.fr/impots/calculateurs/impot-revenu/'], ['10 % deduction, floor and cap', 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1989'], ['Employee contributions 2026', 'https://www.pepit.eu/blog/taux-cotisations-salariales/']],
      check: 'Within 0.1 points of the OECD rate. For 68,000 € some calculators show 3,900 to 4,000 € a month after tax; this one gives 3,813 €.',
      assume: ['Executive status (cadre). Employee contributions of 2026.', 'The scale of 2026 (for 2025 income) is applied, because the one for 2026 income was not final when this was written.', 'The company health plan (mutuelle) is not taken off.'],
      change: ['The scale for 2026 income comes with the 2027 budget and will move the bands a little.', 'Profit sharing (participation, intéressement) comes on top and is not in the figures.'],
      vac: { v: 2.2, date: '2026-Q3', src: 'Eurostat job vacancy rate (firms with 10 staff or more)', conf: 'B' }, bonus: null,
      visa: { route: 'Talent permit, EU Blue Card', min: null, note: 'Sources disagree on the 2026 threshold: 53,836.50 € or 59,373 €.', src: null } },
    UK: { name: 'United Kingdom', flag: 'GB', cur: 'GBP', app: 'UK', ef: null, eu: false, year: 2026, conf: 'A',
      tax: { pa: 12570, taper: 100000, bands: [[37700, 0.20], [125140, 0.40], [null, 0.45]], ni: { pt: 12570, uel: 50270, main: 0.08, upper: 0.02 } },
      taxSrc: [['House of Commons Library, direct taxes 2026/27', 'https://commonslibrary.parliament.uk/research-briefings/cbp-10618/'], ['GOV.UK, thresholds 2026 to 2027', 'https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027']],
      check: '£72,000 gross gives £52,317 net a year, the published 2026/27 figure.',
      assume: ['Tax year 2026/27, England. No student loan and no workplace pension taken off.'],
      change: ['A workplace pension takes a share of pay unless you opt out.', 'A student loan is repaid from pay above its threshold.'],
      vac: { v: 2.2, date: '2026-09 to 2026-11', src: 'ONS, vacancies and jobs, December 2026, through secondary sources', conf: 'B' },
      bonus: { lo: 15, hi: 20, conf: 'C', src: 'Sewell Wallis, financial controller 2026', url: 'https://www.sewellwallis.co.uk/cm/sectors/accountancy-finance/salary-market-rates-financial-controller', note: 'For financial controllers, a step above most FP&A roles.' },
      visa: { route: 'Skilled Worker visa', min: 41700, note: 'General threshold, or the going rate of the job if that is higher.', src: 'Reported by several guides, 2026' } },
    DK: { name: 'Denmark', flag: 'DK', cur: 'DKK', app: 'DK', ef: 612, eu: true, year: 2026, conf: 'A',
      tax: { am: 0.08, atp: 1188, pf: 54100, bund: 0.1201, city: 0.2339, mid: [641200, 0.075], top: [777900, 0.075], toptop: [2592700, 0.05], bf: [0.1275, 63300], jf: [0.045, 235200, 3100] },
      taxSrc: [['Tax rates 2026', 'https://www.skatteguiden.dk/skattesatser/'], ['City tax, Copenhagen 2026', 'https://udbetaltloen.dk/kommuneskat/koebenhavn'], ['Allowances and ATP 2026', 'https://dinberegner.dk/satser']],
      check: '50,000 kr. a month gives 32,547 kr. net, the figure of lonberegner.dk for Copenhagen. Another calculator has 32,260 kr.',
      assume: ['City tax of Copenhagen (23.39 %), no church tax.', 'The employer pension is not part of the pay shown; a share you pay yourself is not taken off.'],
      change: ['The flat-rate scheme for researchers and highly paid staff from abroad; it is not applied.', 'Your own share of the pension contribution lowers net pay.'],
      vac: { v: 2.1, date: '2026-Q3', src: 'Eurostat job vacancy rate, through a secondary source', conf: 'C' }, bonus: null,
      visa: { route: 'Pay Limit Scheme', min: 552000, note: 'Denmark is outside the EU Blue Card.', src: 'Reported by guides, 2026' } },
    AT: { name: 'Austria', flag: 'AT', cur: 'EUR', app: 'AT', ef: 613, eu: true, year: 2026, conf: 'A',
      tax: { sv: 0.1807, svCity: { vie: 0.1832 }, svSpecial: 0.1707, hbgl: 6930, hbglSpecial: 13860, wk: 132, credit: 496, bands: [[13539, 0], [21992, 0.20], [36458, 0.30], [70365, 0.40], [104859, 0.48], [1000000, 0.50], [null, 0.55]],
        special: { free: 620, bands: [[25000, 0.06], [50000, 0.27], [83333, 0.3575], [null, 0.50]] } },
      taxSrc: [['Income tax tariff 2026', 'https://billpilot.at/glossar/einkommensteuertarif/'], ['Austrian health insurance fund, values 2026', 'https://www.oegk.at/cdscontent/?contentid=10007.907157'], ['Ministry of Finance, tax credits', 'https://www.bmf.gv.at/themen/steuern/arbeitnehmerveranlagung/steuertarif-steuerabsetzbetraege/uebersicht-steuerabsetzbetraege.html']],
      check: '5,000 € 14 times a year gives 46,429.02 € net a year, the figure of finrechner.at outside Vienna.',
      assume: ['Pay is split into 14 salaries. The 13th and 14th are taxed at 6 % after an allowance of 620 €.', 'Net a month is the year\'s net divided by 12; your payslip shows a lower figure twelve times and two extra payments.', 'Employee contributions of 18.07 %, in Vienna 18.32 %.'],
      change: ['Commuter allowance and family bonus lower the tax.', 'An all-in contract hides overtime in the salary.'],
      vac: { v: 2.8, date: '2026-Q3', src: 'Eurostat job vacancy rate, released 16 December 2026', conf: 'B' }, bonus: null,
      visa: { route: 'EU Blue Card or Red-White-Red card', min: 55678, note: 'Blue Card 2026, 13th and 14th salary included.', src: 'Reported by guides, 2026' } },
    AU: { name: 'Australia', flag: 'AU', cur: 'AUD', app: null, ef: null, eu: false, year: 2026, conf: 'A',
      tax: { bands: [[18200, 0], [45000, 0.15], [135000, 0.30], [190000, 0.37], [null, 0.45]], medicare: 0.02 },
      taxSrc: [['Resident tax rates 2026-27', 'https://workcalc.com.au/tax-rates-australia/']],
      assume: ['Tax year 1 July 2026 to 30 June 2027, resident rates, Medicare levy of 2 %.', 'Superannuation is paid by the employer on top and is not in the figures.'],
      change: ['The Medicare levy surcharge applies on higher pay without private hospital cover.', 'Many visa holders cannot use Medicare and may claim an exemption from the levy.'],
      vac: { v: 2.0, date: '2026-08', src: 'Worked out from two ABS figures: 325,000 vacancies and 16.3 million filled jobs', conf: 'C' }, bonus: null,
      visa: { route: 'Skills in Demand visa (subclass 482)', min: 79423, note: 'Core Skills threshold 2026-27. The job must be on the occupation list; we did not check controllers.', src: 'Reported by migration agents, 2026-27' } },
    SG: { name: 'Singapore', flag: 'SG', cur: 'SGD', app: null, ef: null, eu: false, year: 2026, conf: 'B',
      tax: { bands: [[20000, 0], [30000, 0.02], [40000, 0.035], [80000, 0.07], [120000, 0.115], [160000, 0.15], [200000, 0.18], [240000, 0.19], [280000, 0.195], [320000, 0.20], [500000, 0.22], [1000000, 0.23], [null, 0.24]], cpf: 0.20, cpfCap: 96000 },
      taxSrc: [['Resident rates, year of assessment 2027', 'https://www.pilotoasia.com/guide/personal-income-tax-singapore'], ['CPF Board, changes in 2026', 'https://www.cpf.gov.sg/member/infohub/news/news-releases/cpf-related-changes-taking-place-in-2026-what-you-need-to-know']],
      assume: ['Citizens and permanent residents pay 20 % CPF on up to 8,000 S$ a month. Employment Pass holders pay none, so their net pay is higher and nothing goes into a pension.', 'The small personal reliefs are left out.'],
      change: ['If you hold a permanent right to live there, tick Singapore under "Already allowed to work in": the board then takes CPF off.', 'You pay the tax yourself once a year; nothing is withheld from pay.'],
      vac: { v: 3.1, date: '2025-12', src: 'Ministry of Manpower, Job Vacancies 2025', conf: 'B' }, bonus: null,
      visa: { route: 'Employment Pass with a COMPASS points test', min: 72000, minFinance: 79200, note: 'From 1 January 2027: 6,000 S$ a month, 6,600 S$ in finance, rising with age to 11,500 S$ in the mid-40s.', src: 'Ministry of Manpower factsheet, 3 March 2026' } },
    US: { name: 'United States', flag: 'US', cur: 'USD', app: null, ef: null, eu: false, year: 2026, conf: 'B',
      tax: { std: 16100, bands: [[12400, 0.10], [50400, 0.12], [105700, 0.22], [201775, 0.24], [256225, 0.32], [640600, 0.35], [null, 0.37]], ss: 0.062, ssCap: 184500, med: 0.0145, medAdd: [200000, 0.009] },
      taxSrc: [['Federal brackets and standard deduction 2026 (IRS Rev. Proc. 2025-32)', 'https://www.fiscalfold.com/blog/us-tax-brackets-2026/'], ['IRS Topic 751, Social Security and Medicare', 'https://www.irs.gov/node/68461']],
      assume: ['Single filer, standard deduction, federal tax, Social Security, Medicare and the state and city tax.', '401(k) savings are not taken off, though they are usual. The health premium comes off after the net pay.'],
      change: ['Your own share of the health premium. It differs a lot between employers, so ask for the plan before you compare.', 'A 401(k) contribution lowers tax and take-home pay.'],
      vac: { v: 4.6, date: '2026-10', src: 'BLS, JOLTS job openings rate', conf: 'B' },
      bonus: { lo: 10, hi: 15, conf: 'C', src: 'matchbuilt.com, senior financial analyst 2026', url: 'https://matchbuilt.com/financial-analyst-salary/', note: 'A recruiter\'s guide; another one gives 5 to 10 % for FP&A analysts.' },
      visa: { route: 'H-1B (yearly lottery) or L-1 inside your own company', min: null, note: 'A court order stopped the $100,000 fee on new H-1B petitions; the appeal was still running when this was read, so check before you count on it.', src: 'Yale OISS and Fragomen, read in December 2026' } },
    MC: { name: 'Monaco', flag: 'MC', cur: 'EUR', app: null, ef: null, eu: false, year: 2026, conf: null, tax: null,
      taxSrc: [['CLEISS, contributions in Monaco', 'https://www.cleiss.fr/docs/cotisations/monaco.html']],
      assume: ['Not modelled, because there is no salary figure to apply it to. Known: employees pay 6.85 % for the state pension up to a cap, 2.40 % for unemployment insurance and a share of a supplementary pension.'],
      change: ['A published salary range for finance jobs in Monaco would open this row.'],
      vac: null, bonus: null,
      visa: { route: 'Hiring permit: the job is first offered to people with priority (nationals, residents)', min: null, note: '', src: 'CMS Monaco; monentreprise.gouv.mc' } }
  };
  /* Swiss and US places differ by canton and state */
  const PLACES = {
    'CH-ZH': { conf: 'B', name: 'City of Zurich', kind: 'ordinary',
      social: { ahv: 0.053, alv: 0.011, alvCap: 148200, nbu: 0.014, bvgIn: 22680, bvgTop: 90720, bvgDed: 26460, bvgRate: 0.05 },
      cost: { rate: 0.03, min: 2000, max: 4000 }, insFed: 1800, insCanton: 2900, dedCanton: 0,
      canton: [[7000, 0], [12000, 0.02], [16800, 0.03], [24800, 0.04], [34500, 0.05], [45700, 0.06], [58800, 0.07], [76400, 0.08], [110400, 0.09], [144100, 0.10], [197400, 0.11], [266700, 0.12], [null, 0.13]], multiplier: 2.14,
      src: [['Cantonal sheet Zurich (federal tax administration)', 'https://www.estv2.admin.ch/stp/kb/zh-de.pdf'], ['Tariff bands 2026', 'https://www.openaccountants.com/skills/ch-cantonal-tax'], ['Zurich taxes 2026: 95 % canton, 119 % city', 'https://calcswiss.ch/steuerrechner/zuerich/']],
      check: '100,000 CHF gross gives 11,673 CHF of income tax; taxmaze.ch has 11,692 and lohnnetto.ch 11,739.' , note: 'Ordinary taxation. Newcomers without a settlement permit are taxed at source first, and that table is lower: 8.66 % at 8,000 CHF a month, against 11.2 % here.' },
    'CH-BS': { conf: 'B', name: 'City of Basel', kind: 'ordinary',
      social: { ahv: 0.053, alv: 0.011, alvCap: 148200, nbu: 0.014, bvgIn: 22680, bvgTop: 90720, bvgDed: 26460, bvgRate: 0.05 },
      cost: { rate: 0.03, min: 2000, max: 4000 }, costCanton: 4200, insFed: 1800, insCanton: 4200, dedCanton: 19500,
      canton: [[212500, 0.21], [316300, 0.2725], [null, 0.2825]], multiplier: 1,
      src: [['Canton of Basel-Stadt, income tax tariffs 2019 to 2026', 'https://media.bs.ch/original_file/d8cf2817b481307cd7943afa4f80b99a8878297a/einkommenssteuertarife-2019-2026.pdf'], ['Deductions 2026', 'https://taxrep.ch/fachwissen/kantone/basel-stadt/einkommenssteuer/']],
      check: '10,000 CHF a month: this gives 16.3 % tax, the withholding table one source prints 15.07 %.', note: 'Ordinary taxation. The withholding table for newcomers is somewhat lower.' },
    'CH-GE': { conf: 'C', name: 'Canton of Geneva', kind: 'source',
      social: { ahv: 0.053, alv: 0.011, alvCap: 148200, nbu: 0.014, bvgIn: 22680, bvgTop: 90720, bvgDed: 26460, bvgRate: 0.05 },
      /* monthly gross -> withholding rate, tariff A0 2026. Straight line between two published points. */
      source: [[6000, 0.099], [7000, 0.1162], [8000, 0.1294], [9000, 0.1431], [10000, 0.1556], [12000, 0.175], [12500, 0.18]],
      src: [['Withholding scale A0, Geneva 2026', 'https://placetowork.ch/documents/infos/geneve-baremes-perception-impot-source-2026.pdf'], ['lumabill.ch, 7,000 and 9,000 CHF', 'https://lumabill.ch/fr/kantone/genf/quellensteuer'], ['travailler-en-suisse.org, 8,000 and 10,000 CHF', 'https://travailler-en-suisse.org/impots-frontalier-geneve.html']],
      check: '', note: 'We could not find the full ordinary tariff of Geneva, so this uses the withholding table, with a straight line between its published points. Zurich and Basel use ordinary taxation, which comes out higher: Geneva looks one or two points better here than it is.' },
    'US-NY': { conf: 'B', name: 'New York City', std: 8000, bands: [[8500, 0.039], [11700, 0.044], [13900, 0.0515], [80650, 0.054], [215400, 0.059], [null, 0.0685]], city: [[12000, 0.03078], [25000, 0.03762], [50000, 0.03819], [null, 0.03876]],
      src: [['New York State 2026 brackets', 'https://www.keka.com/us/free-tools/salary-paycheck-calculator/new-york'], ['New York City rates', 'https://calculatornyc.com/nyc-tax-brackets/']], note: 'Left out: the clawback of the low brackets at higher pay, and the small disability and family-leave contributions. Both lower net pay a little.', check: '140,000 $ gives 94,745 $ net; two calculators have 93,934 and 94,451 $.' },
    'US-CA': { conf: 'B', name: 'Los Angeles, California', std: 5900, bands: [[11456, 0.01], [27157, 0.02], [42861, 0.04], [59498, 0.06], [75197, 0.08], [384109, 0.093], [460927, 0.103], [768213, 0.113], [null, 0.123]], pay: [['State disability insurance', 0.013, null]],
      src: [['Franchise Tax Board, Tax News October 2026', 'https://www.ftb.ca.gov/about-ftb/newsroom/tax-news/2026/10.html'], ['State disability insurance 2026', 'https://levyio.com/blog/california-state-tax/']], note: 'The standard deduction of $5,900 comes from a secondary source; others still show $5,706 for 2025.' },
    'US-DC': { conf: 'B', name: 'Washington DC', std: 16100, bands: [[10000, 0.04], [40000, 0.06], [60000, 0.065], [250000, 0.085], [500000, 0.0925], [1000000, 0.0975], [null, 0.1075]],
      src: [['DC brackets 2026', 'https://levyio.com/income-tax/district-of-columbia/']], note: 'If you live in Virginia or Maryland you pay their tax instead.' },
    'US-WA': { conf: 'B', name: 'Seattle, Washington', std: 0, bands: [], pay: [['Paid family and medical leave', 0.00807, 184500], ['WA Cares', 0.0058, null]],
      src: [['Paid family and medical leave premium 2026', 'https://www.mybenefitadvisor.com/articles/compliance/2026/q1/washington-increases-2026-paid-family-and-medical-leave-premium/'], ['WA Cares premium', 'https://finance.uw.edu/payroll/taxes/tax-withholding-information-us-citizens/calculating-your-withholding']], note: 'No state income tax on wages.' },
    'US-IL': { conf: 'B', name: 'Chicago, Illinois', std: 2925, bands: [[null, 0.0495]],
      src: [['Illinois income tax 2026', 'https://www.countrytaxcalc.com/tax-guides/usa/illinois-income-tax-guide-2026/']], note: 'Flat rate after a personal exemption of $2,925.' },
    'US-TX': { conf: 'B', name: 'Dallas, Texas', std: 0, bands: [], src: [['Texas has no state income tax on wages', 'https://taxfoundation.org/data/all/state/state-income-tax-rates-2026/']], note: 'No state income tax on wages.' }
  };
  const CH_FED = { bands: [[15200, 0], [33200, 0.0077], [43500, 0.0088], [58000, 0.0264], [76200, 0.0297], [82100, 0.0594], [108900, 0.066], [141500, 0.088], [185100, 0.11], [794000, 0.132], [null, 0.115]],
    src: [['Direct federal tax 2026, single tariff (canton of Basel-Landschaft)', 'https://bl-api.webcloud7.ch/politik-und-behorden/direktionen/finanz-und-kirchendirektion/steuerverwaltung/steuerzahlungen/tarife-1/tarife-pdf/tarife-direkte-bundessteuer-2026.pdf'], ['Upper steps of the same tariff', 'https://mein-steuerrechner.ch/grenzsteuersatz-berechnen']] };
  const CH_ASSUME = ['Employee contributions: state pension 5.3 %, unemployment 1.1 % up to 148,200 CHF, accident 1.4 % (varies by employer).', 'Pension fund at the legal minimum for ages 35 to 44. Good employers pay in more, and so do you.', 'Health insurance is compulsory and paid privately, so it comes off after the net pay.'];
  const CH_CHANGE = ['Your age and the pension plan: from 45 the legal rate rises by half.', 'The town you live in: tax rates differ from one commune to the next.', 'Payments into pillar 3a lower the tax.'];

  /* ---------- health cover ----------
     line   you pay a premium yourself, outside tax and contributions: it comes off after the net pay, before the rent
     inside it is already part of the taxes or contributions taken off above: no line, or it would count twice
     blank  no figure: nothing comes off, and what is left after rent is not fully comparable
     Keys: a tax place (canton) first, then the country. `v` a month, in the currency of the country. */
  const BAG = ['Federal Office of Public Health, average monthly premiums 2027 by canton, adults from 26', 'https://www.bag.admin.ch/dam/de/sd-web/J6IJ1GWn3TP9/kantonale%20monatliche%20mittlere%20Pr%C3%A4mie%20pro%20Altersklasse_PG2027.pdf'];
  const bagNote = 'The average over all models and deductibles that people in the canton chose. A high deductible costs less a month and more when you are ill.';
  const HEALTH = {
    'CH-ZH': { v: 477.0, src: BAG[0], url: BAG[1], date: '2026-09', year: 2027, conf: 'A', opened: true, note: 'Canton of Zurich. ' + bagNote },
    'CH-GE': { v: 610.6, src: BAG[0], url: BAG[1], date: '2026-09', year: 2027, conf: 'A', opened: true, note: 'Canton of Geneva. ' + bagNote },
    'CH-BS': { v: 570.6, src: BAG[0], url: BAG[1], date: '2026-09', year: 2027, conf: 'A', opened: true, note: 'Canton of Basel-Stadt. ' + bagNote },
    NL: { v: 173.13, src: 'Zorgwijzer, average premium of the basic insurance 2027', url: 'https://www.zorgwijzer.nl/zorgverzekering-2027/alle-premies-bekend-overzicht', date: '2026-11-15', year: 2027, conf: 'B', opened: true, note: 'Average of the basic policies on a comparison site. The compulsory excess, which you pay when you are ill, comes on top.' },
    US: { v: 139.33, annual: 1672, src: 'KFF Employer Health Benefits Survey 2026, what workers pay for single coverage', url: 'https://www.kff.org/health-costs/2026-employer-health-benefits-survey/', date: '2026-10-22', year: 2026, conf: 'C', opened: true, note: '1,672 $ a year ÷ 12, a national average for people insured through their employer. Often taken from pay before tax, which would make it cost a little less than shown. Deductibles come on top.' },
    DE: { inside: 'Health insurance is one of the contributions taken off above.' }, PL: { inside: 'Health insurance is one of the contributions taken off above.' }, AT: { inside: 'Health insurance is part of the social insurance taken off above.' },
    FR: { inside: 'Public health insurance is paid from CSG and employer contributions. Your share of the company top-up plan is not taken off.' }, IT: { inside: 'The public health service is paid from taxes.' }, UK: { inside: 'The public health service is paid from taxes.' }, DK: { inside: 'The public health service is paid from taxes.' }, AU: { inside: 'Medicare is paid through the levy taken off above.' },
    SG: { local: 'Citizens and permanent residents pay into MediSave, a part of the provident fund taken off above.', why: 'Employers do not have to insure holders of an Employment Pass, and we found no average of what those pay themselves.', url: 'https://www.mom.gov.sg/faq/employment-pass/are-employers-required-to-buy-medical-insurance-for-employment-pass-holders' },
    MC: { why: 'There is no pay figure for Monaco to take it from.' }
  };

  /* ---------- official cross-check: tax and employee contributions of a single person, % of gross, 2025 ----------
     At 100 % and 167 % of the average wage. The rules on the board are those of 2026, so small gaps are normal. */
  const OECD = { src: 'OECD Taxing Wages, average rate of income tax and employee contributions, single without children, 2025', url: 'https://sdmx.oecd.org/public/rest/data/OECD.CTP.TPS,DSD_TAX_WAGES_COMP@DF_TW_COMP,/all?startPeriod=2025', conf: 'A', v: {
    NL: { gross: [69028, 115278], rate: [27.86, 37.23], note: 'The OECD figure is about two points lower at this pay. We could not tell why; a published 2026 example agrees with the board.' },
    DE: { gross: [66700, 111389], rate: [38.68, 42.31], note: '' },
    PL: { gross: [105738, 176582], rate: [24.44, 29.26], note: 'The income tax is the same to two decimals. The OECD counts less in contributions; its data does not say why. Published 2026 pay calculators agree with the board.' },
    CH: { gross: [100715, 168193], rate: [18.05, 22.90], note: 'The OECD leaves out accident insurance and the pension fund. Income tax alone at the average wage: 11.65 % there, 11.75 % on the board for Zurich.' },
    IT: { gross: [36594, 61112], rate: [28.63, 39.85], note: 'The OECD figure is for 2025, when the middle tax rate was 35 % and not 33 %, and it has used the local surtaxes of Rome.' },
    FR: { gross: [45964, 76761], rate: [27.98, 33.76], note: '' },
    UK: { gross: [55983, 93491], rate: [23.14, 30.71], note: '' },
    DK: { gross: [537071, 896909], rate: [35.33, 41.60], note: 'The OECD figure is for 2025, before the new middle tax bracket, and uses an average city tax.' },
    AT: { gross: [63054, 105300], rate: [32.48, 37.08], note: '' },
    AU: { gross: [108674, 181486], rate: [23.52, 28.72], note: '' },
    US: { gross: [73520, 122779], rate: [24.31, 29.18], note: 'The OECD uses the state and city tax of Detroit, Michigan, so Texas and Washington State come out lower here and New York higher.' } } };

  /* ---------- what feeds the access score ---------- */
  const CITIZENS = [
    { k: 'eu', name: 'EU, EEA', degree: 'ehea' }, { k: 'ch', name: 'Swiss', degree: 'CH' }, { k: 'uk', name: 'British', degree: 'UK' }, { k: 'us', name: 'American', degree: 'US' },
    { k: 'au', name: 'Australian', degree: 'AU' }, { k: 'sg', name: 'Singaporean', degree: 'SG' }, { k: 'mc', name: 'Monégasque', degree: 'other' }, { k: 'other', name: 'Another country', degree: 'other' }
  ];
  const DEGREES = [{ k: 'NL', name: 'Netherlands' }, { k: 'DE', name: 'Germany' }, { k: 'PL', name: 'Poland' }, { k: 'CH', name: 'Switzerland' }, { k: 'IT', name: 'Italy' }, { k: 'FR', name: 'France' }, { k: 'UK', name: 'United Kingdom' },
    { k: 'DK', name: 'Denmark' }, { k: 'AT', name: 'Austria' }, { k: 'AU', name: 'Australia' }, { k: 'SG', name: 'Singapore' }, { k: 'US', name: 'United States' }, { k: 'ehea', name: 'Elsewhere in Europe' }, { k: 'other', name: 'Elsewhere' }];
  const LANGS = [{ k: 'en', name: 'English' }, { k: 'de', name: 'German' }, { k: 'fr', name: 'French' }, { k: 'nl', name: 'Dutch' }, { k: 'it', name: 'Italian' }, { k: 'pl', name: 'Polish' }, { k: 'da', name: 'Danish' }];
  const HOUSEHOLDS = [{ k: 'single', name: 'Single' }, { k: 'couple', name: 'Couple' }, { k: 'family', name: 'With children' }];

  /* status by citizenship and country: free, treaty, priority, sponsor, quota. `same` = your own country. */
  const AUTH = {
    points: { free: 5, treaty: 3, priority: 3, sponsor: 2, quota: 1 },
    names: { free: 'Free to work', treaty: 'Visa under a treaty', priority: 'Permit, local priority', sponsor: 'Needs a sponsor', quota: 'Sponsor and quota' },
    blocs: { eu: ['NL', 'DE', 'PL', 'IT', 'FR', 'DK', 'AT', 'CH'], ch: ['CH', 'NL', 'DE', 'PL', 'IT', 'FR', 'DK', 'AT'], uk: ['UK'], us: ['US'], au: ['AU'], sg: ['SG'], mc: ['MC'], other: [] },
    special: { 'au>US': 'treaty', 'sg>US': 'treaty', 'eu>MC': 'priority', 'ch>MC': 'priority' },
    base: { US: 'quota', CH: 'quota' },
    src: 'State Secretariat for Migration (EU and EFTA citizens in Switzerland); European Commission (free movement); US Department of Labor (E-3 for Australians, H-1B1 for Singaporeans); CMS Monaco. The points per status are our judgement.',
    url: 'https://www.sem.admin.ch/sem/en/home/themen/fza_schweiz-eu-efta/eu-efta_buerger_schweiz/faq.html', conf: 'B'
  };
  const LANGUAGE = { local: 5, english: [[600, 4], [550, 3], [500, 2], [0, 1]], none: 0,
    src: 'EF English Proficiency Index 2026, national score, through Wikipedia', url: 'https://en.wikipedia.org/wiki/EF_English_Proficiency_Index', conf: 'C' };
  /* companies with an article in any Wikipedia, still active, whose headquarters lies within 30 km of the centre */
  const HUB = { date: '2026-12-27', src: 'Wikidata: active companies with a Wikipedia article and headquarters within 30 km, by industry', url: 'https://query.wikidata.org/', conf: 'D',
    note: 'English-speaking places are better covered than others, and a head count of headquarters misses large sites run from elsewhere. Consulting is hardly recorded, so it is not rated.',
    steps: [[1, 0], [3, 1], [6, 2], [13, 3], [30, 4], [null, 5]], // fewer than 1 -> 0, fewer than 3 -> 1, ...
    keys: ['food', 'energy', 'pharma', 'auto', 'aero', 'chem', 'tech', 'finance', 'retail'],
    v: { ams: [34, 6, 2, 10, 3, 4, 10, 31, 27], muc: [14, 9, 6, 20, 17, 4, 14, 21, 9], fra: [9, 11, 9, 5, 1, 14, 2, 28, 7], waw: [7, 6, 6, 4, 8, 5, 6, 15, 11], krk: [4, 1, 0, 0, 0, 2, 2, 1, 3],
      zrh: [7, 8, 3, 5, 1, 6, 10, 31, 23], gva: [1, 2, 3, 2, 2, 1, 1, 15, 7], bsl: [4, 4, 8, 2, 0, 10, 2, 8, 5], mil: [11, 12, 2, 14, 1, 6, 3, 24, 13], par: [29, 15, 7, 48, 18, 11, 28, 38, 41], bod: [0, 0, 0, 1, 0, 0, 2, 1, 0],
      lon: [44, 45, 21, 19, 13, 17, 40, 169, 141], cph: [11, 3, 17, 1, 0, 6, 17, 28, 40], szg: [7, 0, 0, 1, 0, 2, 0, 1, 2], vie: [6, 9, 2, 4, 1, 6, 6, 19, 11], syd: [6, 8, 5, 6, 2, 2, 9, 34, 47], mel: [6, 8, 5, 11, 0, 5, 5, 15, 39],
      per: [0, 6, 2, 5, 1, 0, 0, 5, 3], sin: [7, 7, 0, 1, 2, 1, 7, 15, 22], nyc: [35, 8, 23, 3, 11, 7, 46, 140, 95], lax: [19, 5, 8, 18, 9, 2, 21, 40, 74], was: [9, 3, 13, 3, 15, 1, 37, 30, 9], sea: [6, 3, 11, 4, 8, 0, 23, 10, 29],
      chi: [26, 3, 6, 6, 2, 5, 13, 40, 25], dal: [6, 17, 6, 1, 6, 2, 8, 11, 22], mco: [0, 1, 0, 1, 0, 0, 0, 1, 0] } };
  /* changing industry: 5 points in your own, 3 in a neighbouring one, 1 further away. Which ones are neighbours is a
     judgement of this board, and this list is the whole rule: a pair that is not here counts as far. */
  const SECTOR = { conf: 'D', same: 5, near: 3, far: 1, src: 'Rule of this board. The pairs and their reasons are listed in the data file.',
    pairs: [
      ['food', 'retail', 'The same goods, seen from the two sides of the shelf: trade terms, promotions, stock and logistics cost.'],
      ['food', 'pharma', 'Batch production with shelf life, traceability and strict quality rules.'],
      ['food', 'chem', 'Process manufacturing: recipes, yields and raw material prices drive the cost.'],
      ['chem', 'pharma', 'Batch chemistry in regulated plants, with similar product costing.'],
      ['chem', 'energy', 'Oil and gas are the raw material; both run large plants around the clock with heavy investment.'],
      ['auto', 'aero', 'Assembly of complex products: parts lists, supplier networks and programme costing.'],
      ['auto', 'chem', 'Chemicals and materials makers are direct suppliers of car makers and share their cost talks.'],
      ['tech', 'consulting', 'Project business: billable hours, utilisation and margins per project.'],
      ['tech', 'retail', 'Online trade runs on platforms, unit economics and fast stock turns.'],
      ['finance', 'consulting', 'Professional services: staff cost, cost allocation and regulated clients.']
    ] };
  /* rivals for one job: head offices of the industry per million people in the commuting area. Few employers for many
     people means more rivals. The steps lie near the points that cut all city and industry pairs into fifths. */
  const RIVALS = { conf: 'D', src: 'Head offices from Wikidata ÷ population of the commuting area, OECD functional urban areas (Singapore: World Bank)', url: 'https://sdmx.oecd.org/public/rest/data/OECD.CFE.EDS,DSD_FUA_DEMO@DF_AGE_SEX,/all?startPeriod=2022', date: '2023 to 2026',
    steps: [[0.5, 1], [1.25, 2], [2.5, 3], [4, 4], [null, 5]],
    note: 'A stand-in. It counts employers, not applicants: nobody publishes how many people apply for this job in each city.',
    pop: { ams: 2999668, muc: 3003746, fra: 2673970, waw: 3535827, krk: 1465000, zrh: 2130572, gva: 738752, bsl: 590138, mil: 5071150, par: 13277552, bod: 1447637, lon: 12713152, cph: 2315133, szg: 383455, vie: 3231239, syd: 5499159, mel: 5538819, per: 2359120,
      sin: 6111175, nyc: 19799340, lax: 17613448, was: 7259324, sea: 3215595, chi: 8590884, dal: 8085276, mco: null } }; // Geneva: Swiss 629,801 + French part 108,951
  const VACANCY = { steps: [[1, 1], [2, 2], [3, 3], [4, 4], [null, 5]], note: 'Open jobs as a share of all jobs, for the whole country and all occupations. Definitions differ a little between statistics offices.' };
  const CREDENTIAL = { conf: 'C', src: 'Rule of this board. Controlling and FP&A are not regulated professions, so no licence is needed; the European Higher Education Area makes degrees comparable among its members.', url: 'https://en.wikipedia.org/wiki/European_Higher_Education_Area',
    own: 5, ehea: 4, other: 3, members: ['NL', 'DE', 'PL', 'CH', 'IT', 'FR', 'UK', 'DK', 'AT'] };
  const TRANSFER = { conf: 'C', src: 'GaWC, The World According to GaWC 2026, through Wikipedia', url: 'https://en.wikipedia.org/wiki/Globalization_and_World_Cities_Research_Network',
    points: { 'Alpha++': 5, 'Alpha+': 5, 'Alpha': 4, 'Alpha−': 4, 'Beta+': 3, 'Beta': 3, 'High sufficiency': 2, 'Sufficiency': 2 }, unlisted: 1,
    note: 'How closely a city is tied into the office networks of global firms. It says how likely a multinational is to have an office to move you to, not whether yours has one.' };
  const WEIGHTS = [
    { k: 'auth', name: 'Work authorisation', w: 25 }, { k: 'lang', name: 'Language fit', w: 15 }, { k: 'sector', name: 'Change of industry', w: 15 }, { k: 'hub', name: 'Industry hub', w: 10 }, { k: 'rivals', name: 'Competition', w: 10 },
    { k: 'vac', name: 'Openings', w: 10 }, { k: 'move', name: 'Internal transfer', w: 10 }, { k: 'cred', name: 'Degree recognition', w: 5 }
  ];

  /* ---------- the example profile: invented, never a real person ---------- */
  const EXAMPLE = { example: true, role: 'controlling', sector: 'auto', years: 5, net: 3000, cur: 'EUR', langs: ['en', 'de'], citizen: 'eu', permits: [], degree: '', household: 'single', target: 15000 };

  const DATA = { ASOF, READ, READ_NOTE, FX, PPP, ROLES, BANDS, INDUSTRIES, IND_SRC, IND_CONF, IND_NOTE, CITIES, COUNTRIES, PLACES, OECD, CH_FED, CH_ASSUME, CH_CHANGE,
    CITIZENS, DEGREES, LANGS, HOUSEHOLDS, HEALTH, AUTH, LANGUAGE, HUB, SECTOR, RIVALS, VACANCY, CREDENTIAL, TRANSFER, WEIGHTS, EXAMPLE };
  root.SALARY_DATA = DATA;
  if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
})(typeof window !== 'undefined' ? window : globalThis);
