# Hold the East End (Glasgow 2030)
Single-player battle over the real streets of north and east Glasgow. Page: `/glasgow-2030/` (unlisted, noindex).

- `npm i`, edit `src/`, then `node build.mjs --site`.
- `src/men.js` how each man and vehicle moves and takes cover (no graphics). What companies decide is `minds()` in `src/sim.js`.
- `src/debris.js` flying wreckage and thrown men, worked out on the graphics chip.
- `src/ground.js` craters, tracks, trenches, wire, rubble, lamps, hedges.
- `src/sim.js` rules, orders of battle, enemy commander (no graphics). `src/world.js` ground, cover, paths. `src/city.js` terrain, buildings, landmarks. `src/models.js` vehicles. `src/troops.js` men and machines on the ground. `src/fx.js` smoke and tracer. `src/main.js` camera, controls, screens.
- `node tools/balance.mjs 20 normal bot 120` plays whole battles without graphics. `node tools/shoot.cjs shots tools/taps.cjs` plays with real touches in Chrome. Swap in `tools/load.cjs` for drawing load or `tools/close.cjs` for close-up pictures. `node tools/jerk.mjs` counts twitching, overlaps and speeds.
- `map/` made `src/data.js` and `src/masks.js` from OpenStreetMap map views and Mapzen height tiles. Run stitch, extract, export in that order; the source images are not kept.
- Map data © OpenStreetMap contributors, ODbL. Keep the credit on the briefing screen.
