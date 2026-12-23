/* Méridien data tools — the few decisions the build takes, all in one place. */
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/* downloads and node_modules stay out of the repository: set MERIDIEN_CACHE to reuse them */
export const CACHE = process.env.MERIDIEN_CACHE || join(tmpdir(), 'meridien-cache');

export const NE_VERSION = '5.1.1';
/* Point of view for disputed borders. '_fra' is Natural Earth's own French edition (Crimea in Ukraine, Cyprus and Somalia
   whole, Western Sahara inside Morocco). '' is the default, de facto edition; '_iso', '_usa', '_deu', '_pol'… also exist. */
export const NE_POV = '_fra';

/* The countries that open into subdivisions. Adding one = one entry here, then `npm run build` (see README.md).
   `iso` selects the Natural Earth admin-1 features; `detail` is the finest outline kept, in metres. */
export const DRILL = {
  FR: { id: 'FRA', detail: 250, island: 3, levels: ['reg', 'dep'], names: { reg: { en: ['Region', 'Regions'], fr: ['Région', 'Régions'] }, dep: { en: ['Department', 'Departments'], fr: ['Département', 'Départements'] } }, capital: { en: 'Prefecture', fr: 'Chef-lieu' }, codes: 'insee' },
  US: { id: 'USA', detail: 1200, island: 30, levels: ['sta'], names: { sta: { en: ['State', 'States'], fr: ['État', 'États'] } }, capital: { en: 'Capital', fr: 'Capitale' }, codes: 'iso' },
  DE: { id: 'DEU', detail: 500, island: 3, levels: ['lan'], names: { lan: { en: ['Land', 'Länder'], fr: ['Land', 'Länder'] } }, capital: { en: 'Capital', fr: 'Capitale' }, codes: 'iso', local: 'de' },
  PL: { id: 'POL', detail: 500, island: 3, levels: ['woj'], names: { woj: { en: ['Voivodeship', 'Voivodeships'], fr: ['Voïvodie', 'Voïvodies'] } }, capital: { en: 'Capital', fr: 'Capitale' }, codes: 'iso', local: 'pl' }
};

/* Natural Earth features that are not countries or territories people would look up: drawn, named when tapped, never
   searched, compared or asked in a quiz. */
export const MINOR = new Set(['ESB', 'WSB', 'USG', 'BRI', 'BRT', 'PGA', 'SCR', 'CSI', 'CLP', 'ATC', 'IOA', 'KAS', 'KAB', 'CNM', 'SPI', 'BJN', 'SER']);
/* States Natural Earth draws that are not UN members or observers */
export const PARTIAL = new Set(['XKX', 'TWN']);
export const OBSERVERS = new Set(['VAT', 'PSE']);
/* The Wikidata items Natural Earth points at are the country proper; the UN seat belongs to the kingdom */
export const UN_ALIAS = { Q29999: 'NLD', Q756617: 'DNK' };

/* Natural Earth's own three-letter codes → ISO 3166 where they differ */
export const ISO3 = { SDS: 'SSD', KOS: 'XKX', PSX: 'PSE', ALD: 'ALA', SAH: 'ESH' };
export const isoId = a => ISO3[a] || a;
