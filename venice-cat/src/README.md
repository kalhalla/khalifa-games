# Venice Cat (working title): source

The playable game is `../index.html`, one self-contained file. It is built from the files here. Nothing in this folder is published to the site.

- `engine.src.html` : the engine core (rendering, the cat, collision, behaviour, triggers, the bot). Placeholders `/*CAT_MODEL*/`, `/*LEVELS*/` and four `/*PART:name*/` markers.
- `engine/*.js` : the engine's replaceable parts, inlined at the `/*PART:name*/` markers. They change how things LOOK and MOVE, never collision or what characters decide. Each has its contract and its optional level fields in a comment block at the top.
  - `buildings.js` : how a building looks (`buildingLook`). Names start `bld_`.
  - `decor.js` : materials, solids, street furniture, bridges, boats, ground, quays, water. Names start `dec_`.
  - `people_rig.js` : what people, dogs and pigeons are made of, on a fixed set of joints. Names start `rig_`.
  - `people_life.js` : how they are posed and animated each frame. Names start `life_`.
  All parts share one scope, hence the prefixes.
- `BASELINE_COST.txt` : triangles and draw calls per district at the start view, as last measured. `node test.mjs` prints the current figures; keep draw calls from rising.
- `levels/NN_id.js` : one file per district, in play order. `levels/zz_*.js` are scratch districts and galleries (`zz_test` exercises most features; `zz_people` and `zz_town` are line-ups for close-up screenshots); they are not built into the game.
- `model/cat_model.js` : the cat mesh, skin weights and texture, baked from the Meshy model. `model/bake.py` is the script that made it (see `claude/VENICE_CAT_MODEL_PIPELINE.md` in the GameLab project).
- `LEVEL_API.md` : how to write a district. Read this first.
- `build.py` : assembles `../index.html`.
- `test.mjs`, `try.sh` : play each district's `solution` with the in-game bot in a headless browser.

## Build
```
python3 build.py
```

## Test
```
npm install            # once: playwright-core and three
python3 build.py && node test.mjs all
./try.sh levels/03_gondole.js --view=2,-1     # one district, with screenshots in .tmp/
./try.sh levels/zz_people.js --nosolve --dist=17 --pitch=28 --view=-5,1.2   # close-up of the character line-up
```
The test needs Chrome or Chromium; set `CHROME=/path/to/chrome` if it is not at `/usr/bin/google-chrome`. A district is done only when the bot prints `SOLVED`. The bot proves a district can be finished. It does not prove it is fun.

## Handy URLs
`?all` unlocks every district. `?level=3` or `?level=gondole` starts at one. `?test` shows frame rate, cat position and character states.

## v0.6 engine parts
`engine/` now holds seven parts, pasted in this order: `lighting.js` (sun, sky dome, fog, shadows, tone curve, glow, lens, the quality ladder),
`decor.js` (ground, quays, bridges, boats, furniture), `foliage.js` (trees, hedges, lawns, wind), `water.js` (planar reflection at high quality,
a one-off picture at medium, sky fresnel at low), `buildings.js`, `people_rig.js`, `people_life.js`.
Quality: 2 high, 1 medium (no reflection pass, glow or contact shading), 0 low (no post pass). It steps down by itself on a slow phone and never back up;
the button cycles it by hand. `BASELINE_COST.txt` holds the v0.6 figures at high quality. `ROUND6.md` is the brief the part owners worked to.

## v0.7
An eighth part, `engine/cat_fur.js`: shell fur over the cat (8 shells close up, 3 at game distance at high quality; half at medium; none at low) plus fur shading at every level. Shells sit on camera layer 1 so the water's mirror does not draw them.
