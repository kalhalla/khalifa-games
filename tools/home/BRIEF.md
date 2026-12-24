# khalifa.games homepage islands: team brief

The homepage is a planetoid: twelve small floating dioramas, one per game, round a molten core. A visitor spins it, taps an island, the camera moves in, and a lens makes the island look like a model on a table. Then they press PLAY. It is seen mostly on a phone in portrait, often for only a few seconds.

## Direction (from Khal)
- Likes: the planetoid as it is now ("smooth and lovely"), the miniature look, the lens.
- Wants now: "the details and animations on the individual planetoids/floating islands could be improved".
- Smoothness is hard won. It must stay.
- Low-poly faceted style, one consistent hand across all twelve. References are for qualities: never copy a known character, brand or design.

## What good looks like
1. **One little story per island, readable in about ten seconds.** Something happens, has a consequence, and somebody reacts. Loops of 10 to 25 seconds. Prefer one well-timed event to ten things spinning.
2. **It shows the game as it is today.** Look at the game's `title.png` and `square.png` and skim its `index.html` for its setting, colours, vehicles and names. Several games have changed a lot since their island was made.
3. **Good motion:** ease in and out, anticipation before a jump, follow-through after, weight on landing. Offset the timings so nothing moves in unison. No teleporting: things leave the island, go inside something, or shrink away. Vehicles face where they are going; feet match the ground speed.
4. **Detail with a hierarchy:** one hero object, a few supporting ones, then small dressing. Leave quiet ground round the hero. Break up big empty flat areas, but not evenly.
5. **Silhouette and colour.** In the overview the island is about 150 px wide on a phone and is seen nearly from above or side-on. It must still be recognisable. Keep each island's main colour identity.
6. Something small to find on a second look.

## The camera
A visited island is seen from the front (+z side), about 29 degrees above horizontal, slowly swaying left and right by about 25 degrees. Tall things belong at the back (-z), low things at the front. Do not put a big object in front of the hero. Keep the scene within about 10 units above the ground, because phones crop.

## Your files
You own ONLY your files in `tools/home/src/parts/`. Edit nothing else. Do not commit, push, run git checkout/stash, or touch `index.html` at the repo root. Do not edit `baseline/`, `base.html`, `build.py`, `look.mjs`. If you need a change elsewhere, work round it and put the exact change in your report. Other agents are working in the same folder at the same time.
Keep each builder's name and contract: `function buildX()` returns `{ group, animate(t) }`, composed facing +z, x to the viewer's right.

## Tools (run from the repo root, /home/claude/khalifa-games)
- Build with only your part live: `python3 tools/home/build.py /tmp/NAME.html NAME` (has a syntax check)
- Pictures and cost: `tools/home/look.sh /tmp/NAME.html NAME /tmp/NAME.jpg 2,5,8,11` : top row is the old island, bottom row yours, at those seconds. Add `--solo` to skip the old one, `--zoom=2.5 --at=x,y,z` for a close-up, `--yaw=0.4` / `--yaw=-0.4` for the sway, `--phone` for a real phone frame.
- `tools/home/look.sh /tmp/NAME.html tour /tmp/NAME-tour.jpg 0,1,2,3,4,5 --solo`: the whole planet turned by that many radians.
- Names: glider stunt fitba grunt moon mascon musik sunset seaplane ice belt flyer
- LOOK at every picture with the Read tool and judge it honestly. For animation, take six or more closely spaced times and check the motion makes sense, including the moment the loop restarts.

## Building blocks (read `src/base.html`, "low-poly helpers" to "island builders", before you start)
`box cyl blob pyr pine cactus tuft pebble bloom bunting scatter person sign landTop blockBase rise noise2 lit emis glow grp dyn smooth` and three new ones:
- `troupe([...])`: any number of walking, running, waving people in ONE draw call. Use it for all moving people.
- `flock(geometry, n)`: many copies of one small moving thing in ONE draw call: birds, sparks, dust, crates, leaves.
- `fuse(group)`: makes a moving object of many faceted parts one mesh. Use it for every vehicle.
Static faceted parts are baked into one mesh for free, so static detail costs triangles, never draw calls.

Coordinates: half-width S = 6.8, ground at y about 0.705, the block's floor at -2.35. People are 0.7 units tall at s = 1.

## Traps
- NEVER `new THREE.PointLight` or `SpotLight`: use `glow(hex, intensity, distance, decay)`, at most two per island. Real lights cost every pixel of every island.
- No shadow-casting transparents. Keep big see-through surfaces to two or three.
- Anything moving must be `dyn`, `fuse`d, a `troupe`, a `flock` or have its own material, or `bake` will freeze it in place.
- `lit(...)` parts are never baked: each is a draw call. Merge repeated lamps into one `flock` with an emissive material.
- `animate(t)` must be a pure function of t (t can start anywhere, and can jump) and must not create objects. No `Math.random` in animate: use `fract(Math.sin(k * 91.7) * 43758.5453)`.
- Do not use `Math.random` in builders either: use the same hash, so the island is the same every time.
- Everything shares one scope. Keep helpers inside your builder function.
- Lambert material ignores roughness and metalness.
- Three.js is r160.

## Budget per island
At most 24,000 triangles and 50 draws (the "draws" figure in look.sh). Islands already over 50 draws must come down to 60 or fewer. `animate_ms` stays under 0.15.

## Done means
Builds, no page errors, within budget, looks right at yaw -0.4, 0 and +0.4, still reads in the tour. Ship at 80%: about two or three rounds of improvement per island, then stop.
Report, in under 350 words: per island what changed and the story it tells; cost before and after; path of your best picture; what is still not good enough; anything you could not check. You cannot feel phone performance: say so.
