# Nightriver Poker

**Play it: https://siddhakarora7-art.github.io/poker-practice-game-with-ai/**

![Nightriver Poker](assets/cover.jpg)

A 3D Texas Hold'em trainer that runs in the browser. Practice chips only, no money anywhere.

- `index.html`, `css/`, `js/` are plain files with no build step. Serve the folder with any static server, for example `npx http-server`.
- three.js 0.186.1 loads from jsDelivr.
- `js/engine.js` rules, evaluator, side pots. `js/brain.js` range tracking, equity, computer players, coach. `js/ranges.js` charts.
- `js/world.js`, `env.js`, `actors.js`, `post.js` the 3D scene. `js/course.js` arranges the lessons from `lessons.js`, `course2.js` and `course3.js` into levels, `js/hands.js` holds the playable hands, `js/nash.js` the solved push/fold charts (made by `dev/facts/`). `js/game.js` runs a session. `js/hud.js`, `main.js`, `widgets.js`, `drills.js`, `lessons.js` the interface and course.
- Tests: `node --test tests/*.test.mjs`. Long-run coach check: `node tests/sim.mjs club 1 4000 v`.
- Graphics can be forced with `?q=low|medium|high|ultra`.

## Phone app

`app/` holds the Android and iPhone versions. They wrap this same code and work offline. See [app/README.md](app/README.md).

## Credits
Characters and seated motion capture: Microsoft Rocketbox Avatar Library, MIT (`assets/chars/LICENSE-Rocketbox.txt`). Court card art: Vector Playing Cards by Byron Knoll, public domain. Type: Archivo and Tilt Neon, SIL Open Font License. The penthouse, city, sky, lighting, cards, chips, sound and music were made for this project.

## How the art was made
`dev/blender/` holds the scripts that built the city, sky, penthouse, lighting and characters with Blender's Python module. They expect the Rocketbox avatar files and Blender next to them, so treat them as a record rather than a one-click build. `dev/pack.mjs` turns the models in `dev/raw/` into the text files the page loads.
