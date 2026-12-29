# Hub — maintenance notes

First version built 28 December 2026.

## What is where

| File | What it does |
|------|--------------|
| `js/gate.js` | Decides whether figures may be on screen. A small state machine without page or network. |
| `js/rows.js` | The only request for personal data, the check of each row's owner, and why a request failed. |
| `js/w/<app>.js` | One reader per app: saved state in, views out. `kit.js` describes a view. |
| `js/brief.js` | The order of the brief, the flags and the streaks. The calculations are in `more()` of each reader; `js/w/quiz.js` has only that. |
| `js/countdowns.js` | The dates counted down to. Change them there. |
| `js/when.js` | How old a figure is: `now`, `near`, `old`. |
| `js/ui.js` | Everything drawn, as text from a state. Pure, so the tests can look for figures where there must be none. |
| `js/daily.js` | The discoveries of the day. Pure. |
| `js/apps.js` | The list of apps, read from `apps/index.html`. A new app there appears in Hub by itself. |
| `js/globe.js`, `js/dots.js`, `js/land.js` | The dotted Earth. `node hub/tools/land.mjs > hub/js/land.js` rebuilds the land from Méridien's outlines. |
| `js/i18n.js`, `js/store.js` | The words, English and French side by side; the language, the only thing kept on the device (`hub.v1`). |
| `js/main.js` | Joins them. |
| `vendor/supabase.js` | The Supabase library, 2.117.3, unchanged. |

## Rules

1. **Hub never writes.** No insert, update, delete, function call, and no `Cloud.mirror`. The tests look for them. `cloud.js` is loaded with `data-read-only`: without it, a sign-in here would move the other apps' data.
2. **No figure outside phase `in`.** A new state goes through `wipe()` in `gate.js`, and gets a test in `test/gate.test.mjs`.
3. **No figure on the device**: no `localStorage`, no IndexedDB, no cache (the decision and why: `SECURITY.md`, section 4). The service worker answers only for this site; the database is another address.
4. **Never a guess.** A reader that is not sure returns `none(…, why)`, with the reason in `i18n.js`.
5. **Every figure has a date**, through `fresh()`.
6. No inline script, no `style="…"`: the page's content policy refuses both, silently for the person looking.
7. Only invented people in tests and pictures (`test/lib/invented.mjs`).

## When another app changes

- **It saves its state in another shape**: change its reader in `js/w/`, keep reading the old shape, add the case to `test/widgets.test.mjs`. Until then the widget says "Saved in a form Hub cannot read".
- **It renames a function Hub uses** (`forge/js/calc.js`, `renpho.js`, `data.js`; `nocturne/js/coach.js`, `sleep.js`; `ladder/js/engine.js`; `firmament/js/model.js`; `meridien/js/sun.js`): that widget says "This app's calculations did not load", the others go on, and Hub's tests fail on GitHub.
- **Ladder changes how a rung takes figures from another app** (`eff()` in `ladder/js/ui.js`): change `linked()` in `js/w/ladder.js`, and `FEEDS` in `js/rows.js` if it needs another value.
- **An app moves or renames a file listed in `sw.js`**: Hub's offline copy cannot be installed. The test "after one visit the whole shell…" fails.

## Updating the Supabase library

Take `dist/umd/supabase.js` from the npm package of the new version, replace `vendor/supabase.js`, then put the new fingerprint into `index.html`: `openssl dgst -sha384 -binary hub/vendor/supabase.js | openssl base64 -A`. Run the tests and sign in once. `cloud.js` names its own version for the other apps; keep both the same.

## Releasing

Change `V` in `sw.js` (`hub-YYYY.MM.DD` and a letter) with every change, so that installed copies fetch the new files. Open pages then offer to reload.
