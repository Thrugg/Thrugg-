# Firmament

An atlas of the world's gods, spirits and stories, each kept with its own people and its sources. **On the Earth**, every star is a tradition and stands where its people tell it; light falls on the regions the atlas covers, and the dark land is what is still missing. **In the sky**, each tradition has its own constellation: one star per figure, one line per tie, and you tap your way from relative to relative. Journeys go from stop to stop on the globe, by hand or playing by themselves, with an honest mark on each place: known, traditional, or debated. A **timeline** from 3000 BCE to today lights each tradition from its first records on, with 107 key texts at their dates. Three **quizzes** (whose symbol, which figure, where is it told) are drawn from the entries, with a challenge of the day, and every answer names its source. French and English. Works offline once opened.

Live: https://thrugg.github.io/Thrugg-/firmament/ · Checks: `node --test firmament/test/firmament.test.mjs`

No framework and no build step: plain JavaScript modules, WebGL 2, one small library (earcut, to cut outlines into triangles). A browser without WebGL 2 gets a flat map and the full list instead of the globe; everything else works the same. A first visit downloads about 970 KB, everything included.

## The three tiers

| Tier | What it holds | On the globe |
|---|---|---|
| 1, in depth | 10 traditions: a full family of figures, their ties, key stories, at least one journey | eight-pointed gold star |
| 2, regional | 18 traditions: main figures and key stories | four-pointed star |
| 3, creatures and spirits | 79 entries, each pinned where it is told, with its tradition, region, sources and variants | diamond |

`node firmament/tools/check.mjs --table` prints the count of every tradition. The full list, the coverage map and the 36 known gaps, each with its reason, are in the app under **About**.

## Where the content comes from

The texts are short summaries written for this atlas; nothing is copied. Every figure, story, journey and creature names its sources, with the chapter or line where one exists, and every source says **whose voice it is**:

| Key | Voice |
|---|---|
| `own` | texts, images and tellers of the tradition itself |
| `community` | what the community publishes or teaches today |
| `near` | neighbours, travellers, and scribes writing after a conversion, without colonial rule |
| `told` | the people's own words, but spoken or written under colonial rule |
| `colonial` | missionaries, officials and collectors working under colonial rule |
| `study` | later research |

A source with a link (`u`) was opened: it leads to a free edition, often an old translation. Most of the others were not. They say where a tradition is written down, not that the summary was checked against them, and About tells the reader so. What was compared with what before the first release, page by page, and what is still open: [CHECKS.md](CHECKS.md).

An entry that rests only on `told` and `colonial` sources (with or without later research) carries the mark **Colonial-era sources only**. The app works this out from the sources; nobody has to remember to set it.

Rules the content follows: peoples are named, never merged into a continent; living traditions are written in the present tense; sacred or restricted knowledge is left out, and the page says so; no deity is pictured; where sources disagree, both versions are given; where there is no source, there is no entry; no quiz question puts a living tradition in the past tense.

Coastlines, rivers and relief: [Natural Earth](https://www.naturalearthdata.com) (public domain). Typeface: Gentium 7 by SIL Global, subset and renamed as the [SIL Open Font Licence](fonts/OFL.txt) asks.

## Add a tradition or a creature

Only data changes. This was tried with a new tradition and a new creature: two files edited, one added, and they appeared on the globe, in their own sky, in the search and in About.

**A tradition**

1. Copy a file in `data/traditions/` (for a regional one, `baltic.json` is a good model) and fill it in. Every text is a pair, `["English", "French"]`; a name can be one string when both languages share it.
2. Add its id to the list in `data/index.json`, where it should appear.
3. Run `node firmament/tools/check.mjs`. It says in words what is missing or misspelt: a source that nobody cites, a tie to someone who does not exist, a text in one language only.
4. Run the tests, then change `V` in `sw.js` so that phones fetch the new version.

**A creature:** one line in `creatures` and its sources in `sources`, both in `data/creatures.json`. Then steps 3 and 4.

The meaning of every field: [MAINTAINING.md](MAINTAINING.md).
