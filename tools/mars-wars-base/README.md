# Mars Wars, base test: source (not published)
Build a base on a budget, send it as a link, a five-minute attack, a result link with a replay. Unlisted at /mars-wars-base/.
A copy of Red Tonnage's battle engine (31 Dec 2026). Red Tonnage and the link duel at /gilgamek/duel/ are separate and must not be edited from here.

- Edit `src/`, then `node build.mjs` (writes `dist/index.html`) or `node build.mjs --site` (writes `../../mars-wars-base/index.html`). Files join in name order into one scope.
- `05-field.js` the field. `08-exact.js` sine, angle and distance worked out the same way on every browser, so replays match. `17-war.js` budget, prices that differ, battle start and end, orders, links, ready-made bases and armies. `84-carry.js` input and small map from the old app. `90-app.js` the screens.
- **Any change to the field, prices, strengths or rules must raise `VERSION` in `17-war.js`**, or old links will replay wrongly. In the rules files use only `XM` for sin, cos, atan2 and hypot, and never `**` or `Math.pow`.
- Every order goes through `issue()` (writes it down) and `carry()` (does it). A replay calls `carry()` with the same list. Never change a unit's orders any other way.

Checks: `node tools/balance.mjs [battles]`. `node tools/exact.mjs` and `bun tools/exact.mjs` must print the same lines (Node is Chrome's engine, Bun is Safari's; `npm i bun` somewhere outside the repo). `node tools/shoot.cjs <outdir> tools/scenes.cjs` plays the whole loop in Chrome and takes pictures; slow without a graphics card.

Counted events: build_open, base_made, link_sent, link_opened, battle_start, battle_end, result_sent, result_opened, replay, replay_end (same or drift), revenge_start (attack or rebuild), link_bad.
