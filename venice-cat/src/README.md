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

## v0.8: the desktop (jam) build, branch `venice-cat-jam`
Everything here applies only when the window is wider than it is tall; a portrait phone plays as v0.7 did.
- **Three.js is shipped beside the game** (`../three.module.min.js`, r160) and nothing is fetched from another server. The game is now two files. Opening `index.html` straight from disk no longer works (browsers block module imports from `file://`); serve the folder instead, e.g. `python3 -m http.server` in `venice-cat/`.
- **Camera.** `CONFIG.cam.distWide` (32) replaces `dist` (40), so the cat is larger. A district's `cam` limits are still written for a portrait phone; the engine moves them so a wide picture stops at the same edges of the world. The view leans towards the loot, or the getaway once the loot is carried (`lean`, `leanMax`). A district opens on its loot for `introSecs`, then glides to the cat; any key or click cuts that short.
- **Beyond the bounds.** A canal that reaches the edge of a district carries on past it (`outWet` in `engine/decor.js`); the land out there is paved like the district; `outskirts()` in `engine.src.html` builds houses with no collision against the north, west and east edges and a low row set back from the south. `outskirts: false` on a level turns the houses off. A ground patch lying wholly outside the bounds over what is now water is not drawn (district 5 used one as painted water).
- **Keys.** WASD or arrows walk. Space grabs the loot if in reach, else bats the prop in front, else pounces ahead. A controls line shows for the first quarter of a minute on a device with a mouse.
- **Debug text** (version, frame rate) shows only with `?test`.
- Cost at 1920x1080, start view, high quality (triangles / draw calls): pesce 114,410 / 105, salumi 149,788 / 151, gondole 172,474 / 311, rialto 120,472 / 193, palazzo 105,178 / 117, carnevale 117,144 / 210. Measured in software rendering; frame rate on a real desktop is not known.

## v0.8.1: more detail on desktop
On a landscape screen at load (`rig_HI`), people, dogs, pigeons, props and street furniture are built with about twice the facets (`rig_ico`, `rig_tube`, `rig_lathe`, `dec_lathe`, `dec_rod`, `dec_blob`, `blob`) and shaded smooth across edges gentler than 52 degrees (`rig_smooth`), so round things are round and boxes keep their corners. People are shaded smooth on a phone too, at their old facet count. The outskirts houses now carry the full set of small extras (flower boxes, signs, awnings, drainpipes).

## v0.8.2: roofs, water and light (from Khal's aerial reference photos)
- **Roof tiles.** The tile picture is 1024 px for 8 units. Tiles differ in length, lap and colour; a share are bleached, sooty, red or new; whole patches are relaid; courses do not line up between rolls. Each roof takes its own piece of the picture (`ruo`, `rvo`). The raised rolls are laid in lengths of differently weathered tiles.
- **Roof shapes.** Roofs are still flat planes the cat walks on. Each face now has its own baked light, and about half the gabled roofs are drawn hipped (ends turned down, hip ridges to the corners). `hip: true` or `hip: false` on a building forces it.
- **Water.** Darker body colours at every hour (`wat_SKY`), wavelets about two and a half times as fast and a little steeper, a visible swell, and crests lighter than troughs.
- **Light.** The day sun stands at 31 degrees (was 49) with less sky and fill light; gold has a little less sky light. Shadows are longer and deeper. The automatic sun fit in `lit_pickSun` still moves the sun where a district would be left in shade.

## v0.8.3: the walk, and a pixel cap
- **Walk.** Strides are longer and slower (`stepTime` 0.26, `stepTimeFast` 0.14, `stepMin` 0.12), paws stay low (`stepLift` 0.055), the spine bends more and sways (`spineStiff` 6.5, `sway` 0.042), the back rides lower with less bounce, and starts and turns are gentler (`accel` 9, `turnRate` 10). Top speed is unchanged at 3.1: at 2.6 the bot could no longer finish district 2. Keys now walk at `keyWalk` (0.68) of top speed and Shift runs.
- **Pixel cap.** `CONFIG.maxPixels` (2.4 million) limits how many pixels are drawn; a Retina laptop was drawing up to four times that.
