# Firmament — maintenance notes

First version built 24 December 2026.

## What is where

| File | What it does |
|------|--------------|
| `data/index.json` | The list of traditions, in the order they load, and the date shown in About. |
| `data/traditions/<id>.json` | One tradition: facts, sources, figures with their ties, stories, journeys. |
| `data/creatures.json`, `data/gaps.json` | Tier 3, with its own sources; the known gaps of the coverage map. |
| `data/land.json` | Coastlines and rivers from Natural Earth. Written by `tools/land.sh`; not edited by hand. |
| `js/model.js` | The data model: what a file must hold, ties readable from both ends, siblings worked out, the colonial-era mark, counts. Pure. |
| `js/layout.js` | Where each star of a constellation goes: ancestors above descendants, room for the names. Pure, and always the same for the same file. |
| `js/sky.js` | Draws a constellation, follows the finger, places the names. |
| `js/globe.js`, `js/stage.js` | All WebGL; then globe, camera and finger put together: which stars show, what is lit, where the view goes. |
| `js/flight.js`, `js/camera.js`, `js/view.js`, `js/math.js`, `js/mesh.js`, `js/worker.js` | The flight, the camera, the projection and framing, vectors, outlines cut into triangles off the main thread. Shared ancestry with Méridien. |
| `js/labels.js` | Names on the globe: below, beside or above their star, never on each other, faded near the limb. |
| `js/search.js`, `js/nav.js` | Search in any spelling; what lies under each address for the Back button. Pure. |
| `js/when.js`, `js/time.js` | The timeline. First the dates: the scale of the bar, how brightly a tradition shines in a year, what is wrong with a date (pure). Then the page. |
| `js/travel.js` | The journey player: play, pause, the bar with its stops. |
| `js/quiz.js`, `js/play.js` | The quizzes. First what is asked from a seed, what is fair to ask, scores and days in a row (pure; seeds and scores copied from Méridien). Then the screens. |
| `js/ui.js`, `js/coverage.js`, `js/app.js`, `js/main.js` | Every page, the flat coverage map (also shown instead of the globe where there is no WebGL 2), what the pages share, start-up. |
| `js/i18n.js`, `js/store.js` | The interface in French and English, French dates of sources; what is remembered on the device (`firmament.v1`: language, last pages, quiz records, days in a row, today’s games as far as they went). |
| `tools/check.mjs` | Checks the data and counts it. `tools/fonts.py` rebuilds the typeface subset. |

## The fields

A text is `["English", "French"]`. A name is one string, or a pair when the two languages differ. Quotes are typographic (“ ” « » ’); the checks refuse the straight ones.

**A tradition**

| Field | Meaning |
|---|---|
| `id`, `tier`, `part`, `life` | lower-case id, same as the file name; 1 or 2; part of the world; `living`, `historic` or `revived` |
| `n`, `also` | name; words that only help the search |
| `people`, `region`, `when` | who, where, since when |
| `at`, `place`, `spots` | position of the star `[lat, lon]` and its name; the regions that light up, `[lat, lon, radius in km]` |
| `call` | the people's own word: `[word, meaning in English, meaning in French]` |
| `groups` | other headings for the kinds, for instance *kami* instead of *gods* |
| `intro`, `evidence`, `gap` | opening lines; what the knowledge rests on; what is missing here |
| `time` | when it is known to be alive: `from` `[earliest, latest]` for its first dated trace, `to` for its end (never on a living tradition), `again` for a revival; `x` says why, `d` where the dates were read. A year is a whole number, BCE negative, and there is no year 0 |
| `texts` | key texts for the timeline: `n` name, `y` `[earliest, latest]`, `x` a remark, `s` a key of `sources`, `d` where the date was read |
| `today`, `care` | who lives the tradition now (required if `living`); what is left out on purpose |
| `sources` | `key: { a: author, t: title, y: date, k: voice, u: https link }`; `a` and `u` are optional. `p` says what a bare number counts in this source (`ch`, `book`, `line`, `tablet`…, the list is `PARTS_OF` in `js/model.js`): with it `id 8` prints as “ch. 8”; the check refuses a bare number without it. The date is written once, in English (`c. 1890`, `late 5th c. BCE`, `since 2002`); the app reads it in French, and the check names any word it does not know |
| `beings`, `stories`, `journeys` | below |

**A figure:** `id`; `m` size, 1 to 3; `n`; `alt` other names, shown; `also` search words, not shown; `o` name in its own script; `k` kind (`first`, `elder`, `god`, `spirit`, `hero`, `beast`); `d` what it is about, first one gives the colour; `r` one line; `x` text; `v` other versions; `sym` the sign to know the figure by, for the quiz (below); `rel` ties; `s` sources, `"key"` or `"key chapter.line"`.

**A tie** is `["type", "other id"]`, optionally with its words for each direction, each in both languages: `["foe", "minotaur", ["kills …", "tue …"], ["killed by …", "tué par …"]]`. The first pair is read on this figure's page, the second on the other's. `…` is where the other name goes; words without `…` follow the name ("in one version"). French contractions are made by themselves (*de … → du, des, d’*). A `?` after the type marks the tie as uncertain and draws it fainter. Write a tie once, from either side, except `child`, which points to the parent, and `made`, which points to the maker. Types: `child`, `wed`, `sib`, `made`, `form` (another form of), `aide` (helps), `kin` (close to), `foe`. Children of the same parents become siblings by themselves.

**A date** (`time`, `texts`) is always a pair. Where scholars disagree, or a work took centuries, the two years are far apart, and the star lights up slowly between them. `d` is the name of an article of the English Wikipedia, or `{ "t": title, "u": link }`, or a list of these. No `d`, no date: the check refuses it.

**A sign** (`sym`) is a few words, 60 letters at most, that stand in the entry's own text or role: never add one from memory. Leave it out when the thing is sacred or reserved (the Lakota pipe, ancestor masks, the Golden Stool). It must not hold the figure's name, and is never in the past tense. The quiz itself drops signs and titles that would give the answer away or speak of a living tradition in the past; `past` in `js/quiz.js` decides, and rather refuses once too often.

**A story:** `id`, `n`, `w` who is in it, `x`, `v`, `s`. **A journey:** the same plus `stops`, at least three: `n`, `at`, `c` (`sure` known place, `trad` place by tradition, `open` unknown or debated, the only kind that may go without `at`), `x`, `s`.

**A creature:** `id`, `n`, `alt`, `also`, `o`, `of` whose it is, `t` id of a tradition page if there is one, `part`, `region`, `r`, `x`, `v` variants (required), `d`, `life`, `pins` `[lat, lon, place]`, `s`.

**A gap:** `n`, `why`, `at`, `part`.

## Rules worth knowing

- **Change `V` in `sw.js` with every change**, or phones keep the old files. Traditions are picked up from `data/index.json`; a new file in `js/`, `img/` or `fonts/` must be added to `CORE`, and a check fails if it is not.
- **No entry without a source, and no fact from memory.** If the sources do not say, the entry does not either. Give the chapter or line when there is one. Put a link (`u`) only to a page that was opened. About promises the reader exactly that. When you check a text, add the page you used to `CHECKS.md`.
- **The voice of a source decides the mark.** Be strict: a collector paid by a colonial government is `colonial`, even a careful one; the teller they name is `told`. `study` never clears a flag.
- **Which names win on the globe.** The deeper tradition keeps its name in a crowd, names fade before the limb, and a name that would stand nearer to another star than to its own is left out (`arrange` in `js/labels.js`).
- **Class names of labels** (`hot`, `low`, `said`…, given as `cls` in `js/stage.js`) must not be reused for something else in `app.css`; a test watches this.
- **The Mongolian page** is in tier 1 with 23 figures, 7 stories and one journey, the fewest of the ten. About says why, and why no Geser or Jangar route is drawn. If you change the page, read that paragraph again.
- **People, not continents.** One page per people; a page that joins two (Fon and Ewe) says so and names which of the two each figure belongs to.
- **Care.** Initiation knowledge, ceremonies in detail, restricted Aboriginal stories, Haudenosaunee medicine masks and Diné witchcraft stay out. When a community has asked for something not to be shown, say in `care` that it is left out. No pictures of deities.
- **Living traditions** are written in the present tense, and `today` says who practises them now.
- **A letter missing from the typeface** falls back to the phone's own font. To add letters, extend the list in `tools/fonts.py` and run it. The subset is renamed because the font licence reserves the name Gentium.
- **The shape of a sky** follows the window: wide families are stretched upwards on an upright phone (`fit` in `js/sky.js`). The layout itself does not change.
- **The way back** is figure → sky → tradition → globe, one level at a time, for Back, Escape, the cross and a swipe down. A link that opens a figure directly gets the levels above it.
- **Picture sharpness** steps down by itself when frames run late (`pace` in `js/stage.js`), and nothing is drawn while nothing moves.
- **`#sheet { opacity: .999 }`** is deliberate, as in Méridien: with an opaque panel, headless Chromium stopped painting a strip of the canvas behind it.

## What to re-check once a year

Sentences that name a living practice, a recognition or a number (`today`, UNESCO listings, court decisions, counts of followers or shrines), and the links in `sources`.
