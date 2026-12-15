# Venice Cat: the "more realistic" round (v0.6). Rules for every part owner

Venice Cat is a cosy cat-heist browser game: Three.js r160, portrait phone, one self-contained index.html, no build step for the shipped game.
The engine is split into parts in `engine/*.js`. `build.py` pastes them into `engine.src.html` at `/*PART:name*/` markers, in this order:
lighting, decor, foliage, water, buildings, people_rig, people_life. They all share ONE scope with the core, so every top-level name you
add must carry your part's prefix (lit_, dec_, fol_, wat_, bld_). Read the header comment of your part: it is your contract with the core.

The owner's brief for this round: "more realistic everything, including leaves on trees and bushes, reflective water, and detailed architecture."
Read that as: richer, more believable, more finely made, while staying a warm sunlit miniature of Venice. Not photoreal, not grey, not gritty.

## Hard rules
1. You own ONE file (named in your task). Edit nothing else in engine/, and never engine.src.html, build.py, test.mjs or the levels 01-06.
   You may add scratch levels `levels/zz_<yours>.js` for close-ups. If the core is missing something you need, work round it and report it.
2. Collision and behaviour are untouched. Looks only. The bot must still print `SOLVED` for all six districts, with no console errors.
3. Keep the function names and meanings in your part's header contract, and every name other parts already call (grep the other parts and engine.src.html before renaming or removing anything).
4. The play space must stay readable: the cat is small and charcoal black. Nothing you add may cover walkable ground, ledges, roofs (roofs are flat and walked on), or sit between the camera (south, looking north and 58 degrees down) and the play space.
5. Phones first. Draw calls at each district's start view must not rise by more than about 10 over BASELINE_COST.txt as a whole build; triangles may rise, but stay under about 2x for your own contribution. Batch static geometry (see decor's dec_buf helpers and per-district batches), share materials via `shared()`, no per-frame allocations, textures made on canvases at start-up (no image files, no network).
6. Everything built per district must go under `levelGroup` (it is thrown away on district change) or be reset in your per-district hook. Module-level arrays must be emptied per district.
7. Four skies: day, gold, dusk, night (`L.sky`). Whatever you make must look right in all four.
8. `headless` is true under the bot; skip pure animation there if it costs time, but never skip anything that changes the scene graph.
9. UK English in comments. No new dependencies. THREE is the only library (available as `THREE`).

## Quality ladder
`quality.level`: 2 high, 1 medium, 0 low. `setQuality(level, auto)` in the lighting part steps it and calls `waterQuality(level)`.
Expensive extras (reflections, glow) must turn off below 2; the lens (depth of field) is off at 0. Level 0 must be about as cheap as v0.5 was with the lens off.

## Test loop (run often; each takes a minute or two on this machine, software GL)
```
cd <your copy>/                       # you are in a private copy of venice-cat/src
TAG=me ./try.sh levels/05_palazzo.js --nosolve --view=0,3          # one district, screenshots in .tmp/me-05_palazzo/
TAG=me ./try.sh levels/zz_town.js --nosolve --view=0,0 --dist=18   # closer camera; also --pitch=DEG, --lensoff, --eval='js'
OUT=.tmp/final python3 build.py && node --check .tmp/final/engine.check.mjs && OUT=.tmp/final node test.mjs all     # the whole game: must print SOLVED six times
```
`node test.mjs` flags: `<id|n|all> --shots --overview --log --nosolve --view=x,z[,y] --dist=N --pitch=DEG --lensoff --eval='js'`. It prints render cost.
LOOK at your screenshots with the Read tool, at several distances, in at least a day district and the night one (06_carnevale) and dusk/gold ones. Judge them honestly.
Districts: 01_pesce (day, a square), 02_salumi, 03_gondole (canals, boats), 04_rialto (bridge, market), 05_palazzo (garden: trees, hedges, lawn, fountain), 06_carnevale (night, lamps).
Coordinates: x east, z SOUTH, y up. Units are metres; the cat is 0.43 tall, people 1.9.

## Report back (short)
What you made, in a few lines. New optional level fields, if any. Render cost before and after for the six districts. Anything you could not
verify, anything wrong you noticed in the core or other parts, and anything you expect to clash with other parts. Say plainly what still looks poor.

# Round 7 addendum (v0.7)
An eighth part exists: `cat_fur.js` (prefix fur_), pasted after lighting. Compare cost against BASELINE_COST.txt (now the v0.6 figures).
This round is a set of targeted fixes: stay inside your task, do not restyle things that were not asked for.
