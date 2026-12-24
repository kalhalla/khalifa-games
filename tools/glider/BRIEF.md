# GLIDER launch sites: team brief
GLIDER is a browser soaring game (Three.js r160, one HTML file, desktop + iPhone Safari). Realistic low-key look, clear northern light. Live at khalifa.games/glider.

## Direction
The owner: "spin up as many agents as required to build landing strips, launch catapults and tow planes in several existing locations." Earlier: visuals should be realistic, "until they look AAA quality"; crashes "real". So: believable gliding-club kit and places, not toys and not sci-fi. No real brands, logos, registrations of real aircraft, or copied designs.

Player flow: menu → world → pick a launch site → start on the ground → winch / catapult / aerotow → free flight → may land at any other launch site for +25% and launch again from there. Only the three free-flight worlds (seed 7) have sites; Flight School (seed 41) and the daily (date seeds) must stay exactly as they are.

## The camera
Chase camera ~11 m behind and 3.4 m above the glider (`updateCamera`), sometimes the cockpit. Buildings and people are seen mostly from 20–300 m and from above; the catapult and tug from 10–60 m for many seconds, so those carry the detail.

## Files
`/home/claude/work/L/` is the lead's: read, never edit. `build.py <outdir> part=/your/file.js` builds live.html + framework + parts; use your own part and `L/frozen/`'s for the rest (the default). You own exactly the files named in your task, in your own directory `/home/claude/work/<you>/`. Don't commit, push or message anyone. If you need a change elsewhere, work round it and put the exact edit in your report.
READ FIRST: `L/launch.js` (the LAUNCHERS contract, freeFlight, decorateSite), `L/winch.js` (a complete worked example), `L/places.js`, `L/build.py`. Everything shares one module scope: put your code inside a function or prefix every top-level name.

## Tools
`ROOT=<outdir> /home/claude/work/tools/shot.sh steps.json` (one Chrome at a time; batch many shots per call; header of tools/play.mjs explains `g`: startGame(map,daily,school,siteKey), launchKey, place, cam, run, physicsStep, ev, info, bench, hud). Site keys: 'p:<id>' or a number for highland airfields. `L/t1.json` is an example. The loop is stopped; `g.run(n)` steps the real frame loop, `g.physicsStep(1/60)` physics only (visual ticks run in the frame loop). Env `QS='?q=low'`, `W`,`H`,`TOUCH=1` for the phone tier. `g.world.solids` etc. exist for collisions.
Always LOOK at your images with Read and judge them against the real thing.

## Building blocks and traps
- `ATMO.patch(material)` gives lit built-in materials cloud shadows; haze and tone mapping are automatic. `GROUND.foliageMaterial('props', wind)` + `GROUND.furnish(geo, name)` is how highland props are lit; the props library is `createHighlandProps(THREE).geos` (hangar, clubhouse, gliderTrailer, parkedGlider, winchTruck, windsock, cone, fuelDrum, croft...). The glider's own materials/reflection probe live in the AIRFRAME code (search "AIRFRAME").
- Heading: +Z is the way you fly; rotation.y = heading. In scenery local axes +X is to the pilot's LEFT.
- Floating origin rebases at 10 km: every render-space x/z you keep must be shifted in rebase(). Highland airfield 4+ tests this.
- `rebuildWorld` disposes GPU resources of everything in the strips group; three re-uploads on reuse, but textures/materials you own must cope.
- No per-frame allocation, no shader compile hitch when a launch starts (warm up while 'ready'), no console errors. Audio goes through the existing `actx`/`masterGain`, only after startAudio, and stops on clear(), pause and menu.
- Fixed step, deterministic, no randomness in physics.

## Budget
A launch site in view may add at most ~25 draw calls and ~25k triangles in total across all parts (catapult or tug ≤ 8 draws / 9k tris each), and nothing measurable once out of sight. Merge geometry. Phone tier ('low') must stay close to current cost.

## Done means
Builds cleanly; your own tests pass; at least five honest visual rounds; you report: files, what you built, cost before/after, two to four best image paths, what is still weak, what you could not check (nobody can hear, feel or hold a phone here). Under 400 words. UK English in player text.
