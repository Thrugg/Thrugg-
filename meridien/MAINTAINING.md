# Méridien — maintenance notes

First version built 23 December 2026.

## What is where

| File | What it does |
|------|--------------|
| `data/countries.json`, `data/sub/*.json` | Facts and subdivision outlines. Written by `tools/`; never edit by hand. |
| `data/world-lite.json`, `data/world.json` | Outlines. The light one paints first and serves the whole-globe view; the full one replaces it close up. |
| `js/worker.js`, `js/mesh.js` | Turn outlines into triangles on the sphere, off the main thread. |
| `js/globe.js` | All WebGL: sea and air, land with day, night and city lights, borders, outline and glow of the raised country. |
| `js/flight.js`, `js/camera.js`, `js/view.js` | The flight path, the camera (finger, momentum, idle turn) and the projection and framing. No screen access, so all of it is tested. |
| `js/stage.js` | Joins the above: what is raised, dimmed, named and tapped, and how sharp the picture may be. |
| `js/geo.js`, `js/math.js`, `js/sun.js` | Point in country, distance to a border, areas; vectors; where the sun stands. |
| `js/facts.js`, `js/search.js`, `js/quiz.js` | Numbers in words and the scale facts; search in both languages; the games. Pure. |
| `js/labels.js` | Names on the globe: which ones show, fading near the limb, never two on top of each other. |
| `js/nav.js` | What lies under each address for the Back button. Pure. |
| `js/ui.js`, `js/play.js`, `js/app.js`, `js/main.js` | Panels, the games on screen, what they share, start-up. |
| `js/i18n.js`, `js/store.js` | Every word in French and English; saved state (`meridien.v1`). |
| `tools/` | The data build. `config.mjs` holds the choices, `words.mjs` the names, aliases and notes. |

## Rules worth knowing

- **Change `V` in `sw.js` with every change**, or phones keep the old files. A new file in `js/`, `img/` or `fonts/` must be added to `CORE` there; a check fails if it is not.
- **The flight** (`js/flight.js`) is the shortest path a camera can take between two views (van Wijk and Nuij), so it climbs only as high as the distance asks. Time is `960 + 690 × path length` ms, between 1.1 and 4.4 s; the speed curve starts gently and settles for a long time. To make it quicker or slower, change those numbers only.
- **The raised country** rises by the same share of the screen at every zoom (`liftOf`), and the framing counts that height. A check projects every country and subdivision on three phone sizes and fails if one goes under the panel.
- **Picture sharpness** steps down by itself when frames run late (`pace` in `js/stage.js`), and the globe stops drawing when nothing moves.
- **What is chosen** is drawn by `halo` in `js/stage.js`: a dark shape on the ground, two layers of glow, the shape, a thin bright edge. Quiz answers use the same with their own colour.
- **The way back** is subdivision → country → globe, one level at a time, for Back, Escape, the cross and a swipe down. `js/nav.js` puts the missing levels into the history, also when a link opens a subdivision directly.
- **The opening card** is written straight into `index.html`, so it shows before any other file arrives; `app.css` loads beside it (`media="print"` until ready). `ready` in `js/main.js` removes it at the first picture of the globe.
- **Names**: when two would touch, the country with more land keeps its name. Widths are measured at the weight they are drawn in (`weight`); a wrong weight brings overlaps back.
- **Taps**: a small country wins over a much larger neighbour within 9 points of its border, and within 16 points at sea. Countries too small to see have a dot.
- **Quiz links** (`#q=find.2026-12-24`) deal the same questions to everyone as long as the pools do not change: changing `findPool`, `capPool` or `shuffle` changes past challenges.
- **`#sheet { opacity: .999 }`** is deliberate: with a fully opaque panel, the headless Chromium used for screenshots stopped painting a strip of the canvas above it. Not seen elsewhere, and harmless to keep.
- **Borders are a choice.** See `NE_POV` in `tools/config.mjs`, the paragraph `a.borders` in `js/i18n.js`, and the README: change the three together.
- **Code 69** covers Rhône and the Lyon Metropolis; the District of Columbia is flagged `x` and never counted as a state.
