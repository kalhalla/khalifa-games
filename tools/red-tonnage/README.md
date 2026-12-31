# Red Tonnage source (not published)
Recovered on 31 Dec 2026 from the live page, because the original source was only ever in a zip. Names are the real ones; comments were lost. `30-three.js` is Three.js, leave it alone.

- Edit `src/`, then `node build.mjs` (writes `dist/index.html`) or `node build.mjs --site` (writes `../../red-tonnage/index.html`).
- Files join in name order into one scope, so a new top-level name must not clash.
- `05-bigger.js` stretches the fields and adds to them. `15-wits.js` is how units act for themselves. `00-data.js` holds prices and strengths. `20-ai.js` is the rival.
- Tests without drawing: `tools/check.mjs` (rules), `fields.mjs` (map clashes), `clash.mjs` (tactics), `duel.mjs`, `wits.mjs` (slow).
- Pictures: `node tools/shoot.cjs <outdir> [scenes file]`, with `scenes.cjs`, `fight.cjs`, `live.cjs`, `cost.cjs`.
