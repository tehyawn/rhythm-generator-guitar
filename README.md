# Rhythm Generator

A web app that writes rhythm exercises in slash notation and plays them with a click, for Objective Guitar's course **Rhythm for Guitar**. Course pages link to it with their practice settings in the address.

What the app must do is set out in the generator spec, and the order it is built in is in the build plan, both in the Rhythm for Guitar project.

## How it is built

- Plain HTML, CSS and JavaScript. No build step and nothing to install.
- A static site, so it can be hosted anywhere. Test builds go on GitHub Pages.
- Colours and fonts come from the Objective Guitar design system, copied into `css/tokens/`. Change them there, not in `css/app.css`.
- Roboto and Heebo are bundled in `css/assets/fonts/` (SIL Open Font Licence), using the design system's self-hosted font option, so the app needs no outside font service.

## Folders

| Path | Holds |
| --- | --- |
| `index.html` | The page |
| `css/tokens/` | Design system tokens (colours, fonts, type sizes, spacing, shapes) |
| `css/app.css` | The app's own styles, built from the tokens |
| `js/` | The app's code |
| `tests/` | Tests, starting with the notation rule in Phase 1 |

## Trying it locally

Open `index.html` in a browser. Once Phase 1 splits the code into several files, run a small local server from this folder instead, for example `python3 -m http.server`, and open `http://localhost:8000`.

## Status

Phase 0 (set-up): done. The test page checks the fonts, colours and one sample bar on a phone.

Phase 1, tasks 1.1 to 1.3: the rhythm model (`js/rhythm.js`), generator (`js/generator.js`) and notation rule (`js/notation.js`), with tests. Task 1.4: drawing in slash notation (`js/render.js`), shown on the test page with a generated exercise and the 16 Module 1 patterns. Tasks 1.5 to 1.7: playback (`js/audio.js`) with a count-in, looping, tempo in 1 BPM steps and separate click and rhythm faders; open strokes ring for the note's length and stop on the rest. Task 1.8: controls for New exercise, 2, 4 or 8 bars, and muted or open strokes. Tasks 1.9 to 1.12: every setting read from the address (`js/settings.js`), the presets `quarters` and `quarters-open`, chords over each bar (`js/chords.js`) and favourites saved on the device (`js/favourites.js`). Phase 2: half and whole notes and rests for Module 2 (preset `long-values`), with hollow noteheads and a Rhythms choice on the page. 123 tests in all; run them with `npm test` (needs Node.js; nothing to install).
