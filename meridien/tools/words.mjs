/* French and English grammar for country names, and the search words people really type. Language, not facts. */
const PLURAL = /^(États-Unis|Pays-Bas|Émirats|Philippines|Maldives|Seychelles|Comores|Bahamas|Fidji|Palaos|Bermudes|Îles |Samoa américaines|Terres )/;
const NONE = /^(Andorre|Antigua|Aruba|Bahreïn|Chypre|Cuba|Curaçao|Djibouti|Gibraltar|Guam|Guernesey|Haïti|Hong Kong|Israël|Jersey|Kiribati|Macao|Madagascar|Malte|Maurice|Monaco|Montserrat|Nauru|Niue|Oman|Porto Rico|Saint|Sao Tomé|Singapour|Taïwan|Tonga|Trinité|Tuvalu|Vanuatu|Wallis|Anguilla|Samoa$)/;
const MASC_E = /^(Mexique|Mozambique|Cambodge|Zimbabwe|Belize|Suriname|Territoire|Royaume)/;
const VOWEL = /^[AEIOUYÉÈÊÎÔÅ]/;
export function articleFr(n) {
  if (PLURAL.test(n)) return 'les ';
  if (NONE.test(n)) return '';
  if (VOWEL.test(n) && !/^Yémen/.test(n)) return 'l’';
  if (/^Sierra/.test(n)) return 'la ';
  return /e$/.test(n.split(/[ -]/)[0]) && !MASC_E.test(n) ? 'la ' : 'le ';
}
export const articleEn = n => /^South Georgia/.test(n) ? '' : /^(United|Netherlands|Philippines|Bahamas|Gambia|Maldives|Seychelles|Comoros|Central African|Dominican Rep|Isle of|U\.S\.|British |French Southern|Republic of)|Islands$/.test(n) ? 'the ' : '';

/* names that read better than the library's long form */
export const NAME = {
  VAT: { en: 'Vatican City', fr: 'Vatican' }, SHN: { en: 'Saint Helena', fr: 'Sainte-Hélène' }, MMR: { en: 'Myanmar', fr: 'Birmanie' },
  COD: { en: 'DR Congo', fr: 'République démocratique du Congo' }, COG: { en: 'Republic of the Congo', fr: 'République du Congo' }, SXM: { en: 'Sint Maarten', fr: 'Saint-Martin (partie néerlandaise)' },
  MAF: { en: 'Saint Martin (French part)', fr: 'Saint-Martin (partie française)' }, VCT: { en: 'Saint Vincent and the Grenadines', fr: 'Saint-Vincent-et-les-Grenadines' }, VNM: { en: 'Vietnam', fr: 'Vietnam' },
  SGS: { en: 'South Georgia and the South Sandwich Islands', fr: 'Géorgie du Sud-et-les îles Sandwich du Sud' }, PCN: { en: 'Pitcairn Islands', fr: 'Îles Pitcairn' }
};
/* extra search words: former names, abbreviations, everyday names */
export const ALIAS = {
  USA: ['usa', 'us', 'u.s.a.', 'america', 'amerique', 'etats unis d amerique', 'united states of america', 'eua'], GBR: ['uk', 'great britain', 'grande bretagne', 'britain', 'england', 'angleterre', 'scotland', 'ecosse', 'wales', 'pays de galles', 'northern ireland', 'irlande du nord'],
  ARE: ['uae', 'eau', 'emirates', 'dubai', 'abu dhabi'], NLD: ['holland', 'hollande'], MMR: ['burma', 'myanmar'], CZE: ['czech republic', 'republique tcheque'], SWZ: ['swaziland'], MKD: ['macedonia', 'macedoine', 'fyrom'],
  CPV: ['cabo verde'], TLS: ['east timor', 'timor leste'], CIV: ['ivory coast', 'cote d ivoire'], COD: ['drc', 'rdc', 'zaire', 'congo kinshasa'], COG: ['congo brazzaville', 'congo'], KOR: ['korea', 'coree', 'republic of korea'], PRK: ['dprk'],
  RUS: ['russian federation', 'federation de russie'], CHN: ['prc', 'republique populaire de chine'], TUR: ['turkey', 'turkiye'], VAT: ['holy see', 'saint siege'], BLR: ['bielorussie', 'belarus'], MDA: ['moldavie', 'moldova'], IRN: ['persia', 'perse'], THA: ['siam'], LKA: ['ceylon', 'ceylan'],
  ZWE: ['rhodesia', 'rhodesie'], BFA: ['upper volta', 'haute volta'], BEN: ['dahomey'], GRL: ['kalaallit nunaat'], PSE: ['palestinian territories', 'territoires palestiniens', 'gaza', 'west bank', 'cisjordanie'], FLK: ['malvinas', 'malouines'], MAC: ['macau'], KNA: ['saint kitts et nevis'], SAU: ['ksa'], ZAF: ['rsa'], NZL: ['aotearoa'], GRC: ['hellas'], DEU: ['deutschland'], POL: ['polska'], ESP: ['espana'], AUT: ['osterreich'], CHE: ['schweiz', 'svizzera'], JPN: ['nippon'], CAF: ['centrafrique', 'rca', 'car'], PNG: ['papouasie'], MAR: ['western sahara', 'sahara occidental'], BIH: ['bosnia', 'bosnie'], VNM: ['viet nam']
};
/* notes shown on a country's sheet, only where a figure or a border would otherwise mislead */
export const NOTE = {
  MAR: { en: 'Drawn with Western Sahara, a territory whose status is unsettled at the UN. The area figure leaves it out.', fr: 'Dessiné avec le Sahara occidental, territoire au statut non réglé à l’ONU. La superficie indiquée ne le compte pas.' },
  UKR: { en: 'Drawn within its internationally recognised borders, Crimea included.', fr: 'Dessinée dans ses frontières internationalement reconnues, Crimée comprise.' },
  ISR: { en: 'Status of Jerusalem disputed internationally.', fr: 'Statut de Jérusalem contesté au plan international.' },
  PSE: { en: 'UN observer state: the West Bank and Gaza.', fr: 'État observateur à l’ONU : Cisjordanie et Gaza.' },
  TWN: { en: 'Self-governing; claimed by China, not a UN member.', fr: 'Administrée séparément ; revendiquée par la Chine, non membre de l’ONU.' },
  XKX: { en: 'Declared independence in 2008; recognised by part of the UN’s members.', fr: 'Indépendance déclarée en 2008 ; reconnue par une partie des membres de l’ONU.' },
  FRA: { en: 'Figures include the five overseas departments.', fr: 'Chiffres avec les cinq départements d’outre-mer.' },
  CYP: { en: 'Drawn whole; the north is under a separate administration.', fr: 'Dessinée entière ; le nord est sous une administration distincte.' },
  SOM: { en: 'Drawn whole; Somaliland, in the north-west, governs itself.', fr: 'Dessinée entière ; le Somaliland, au nord-ouest, s’administre lui-même.' }
};
/* roles for countries with several capitals (as recorded by Natural Earth) */
export const CAPITALS = {
  ZAF: [['Pretoria', 'administrative'], ['Cape Town', 'legislative'], ['Bloemfontein', 'judicial']],
  BOL: [['Sucre', 'constitutional'], ['La Paz', 'government']],
  SWZ: [['Mbabane', 'administrative'], ['Lobamba', 'legislative']],
  LKA: [['Sri Jayawardenepura Kotte', 'legislative'], ['Colombo', 'executive']],
  YEM: [['Sanaa', 'constitutional'], ['Aden', 'provisional']],
  MSR: [['Plymouth', 'official'], ['Brades', 'government']]
};
/* the sources name no capital: shown as a dash */
export const NO_CAPITAL = new Set(['PSE', 'HKG', 'MAC', 'ATA', 'UMI', 'HMD']);
