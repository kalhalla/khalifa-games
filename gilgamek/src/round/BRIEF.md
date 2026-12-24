# Mars Wars: team brief (round of 24 December 2026)
A real-time battle on Mars. The player sends six squad groups against a beacon the other side defends; units handle the detail themselves. Portrait phone first (390 x 844), one thumb, also desktop. Vanilla JS modules and Three.js 0.160, bundled into one page. Ink-and-wash look: flat toon light, dark outlines, warm low sun, tilt lens for a toy-scale feel.

## Direction (Khal's words)
- Wants now: "like a AAA RTS", "many more units with high intelligence of their own", "a detailed landscape with highly detailed buildings and vehicles that explode in a spectacular fashion".
- **Avoid: "very regular copy paste layouts".** No rows of the same thing at the same spacing, no street grid, no mirrored halves, no two identical buildings side by side.
- Likes, from earlier rounds: flat open sand, fluted orange cliffs at the rim, soldiers who look like real astronauts, explosions that blow troops and machines apart and leave wreckage to smoulder, a gentle toy-scale lens (he had the blur halved, so do not add blur).
- From his plan: "Every decision a soldier makes has its own animation, and it must read on a phone screen with the sound off."
- References are for qualities. Never copy a character, a design, a logo or a named game. Original designs only.

## The camera
High and tilted: about 53 degrees down, field of view 44 in portrait. Distance d from 34 (close) to 430 (whole field); people mostly play at 90 to 200. So ROOFS, tops and silhouettes matter most; fronts face the bottom of the screen in portrait (towards the landing line, field -x). Judge everything at d = 110 and d = 180 first, close-ups second.
Field: x from -142 (landing line, bottom of the portrait screen) to +142, y from -80 to +80, metres. The beacon is at (112, 0). World space: world x = -field y, world z = -field x, y up. A marine is 3 m tall, so a storey is 4.6 m.

## Your copy and your files
You have a whole private copy of the source at /home/claude/round/<your name>/. **Edit only the files your task names.** Everything else in your copy is frozen: leave it. Never touch /home/claude/khalifa-games. Don't commit, push or publish. Don't start other agents.
If you need a change in someone else's file, work round it and put the exact change in your report. The lead joins the parts, so keep every exported name, signature and returned method listed under Contracts.
Code style: compact modern JS as in the files, short useful comments, UK English.

## Tools (run from your copy's folder)
- Build: `round/build.sh` (checks syntax, writes dist/duel.html).
- Pictures: `round/shot.sh /home/claude/round/<you>-shots [--hud] name::region::seconds::x,y,d[::script] ...` The header of round/shot.mjs explains it. Several seconds make a strip. `fight,150` as the place looks at the fighting. Scripts can call `fell(buildingId)` and `kill(unitId, power)`. It prints draw calls and triangles per frame (shadows included). It queues: ONE render runs at a time for the whole team, so ask for all your views in one call, and don't call it for every small change.
- Two processor cores are shared by seven agents. Don't run long loops in the background, and stop anything you start.
- Look at your pictures with Read and judge them honestly. A builder's eye flatters its own work: compare with /home/claude/round/base-shots/ side by side.

## Regions
Region number for pictures: 0 Olympus Mons, 5 Arabia (place 0 desert); 1 Valles Marineris, 9 Gale (place 1 canyon); 3 Elysium, 6 Syrtis (place 2 colony); 2 Hellas (3), 7 Argyre (4), 4 Utopia, 8 Chryse (5).

## Contracts
**places.mjs**: `KIND[k] = {foot:[[along, radius]...], low?, hp, fuel}`; `PLACE[]` entries `{name, rim, rimH, rocks:[[x,y,r]], roads:[[[x,y]...]], pads:[[x,y,r]], yards:[[x,y,w,h]], rail?:[[x,y]...], build:[[kind,x,y,rotDegrees]...]}`. Index in `build` is the structure id. If PLACE has six entries they are used as places 0 to 5; with three, 3 to 5 are mirrors. KIND names and footprints are fixed for this round. New kinds with no model yet (Buildings is making them): tower, market, plant, depot, relic, hulk, statue, pump, bunker, array, shack, turbine.
**structures.mjs**: `createKit(seed)` returns `{make(kind, seed), ruin(kind, seed), prop(), lamp(), rail(L), train(), beacon()}`; each returns a non-indexed BufferGeometry with position, normal, color, in its own frame (+x along, y up, ground at 0), with `userData.pieces=[[firstVertex, vertexCount, small]...]`, one per solid part. Small parts are dropped in the far view (d > 190) and from shadows.
**boom.mjs**: see its stub. `createBoom(world, groundAt, paper, F3)` returns begin, end, burst, shatter, wreck, smoke, dust, blob, scar, shake, clear, calls.
**marine.mjs**: `createMarines(world, mat, poses, {paper})` returns begin, put(M, frame, r, g, b, flash, dist), end; exports NRUN, IDLE, CROUCH, AIM, RUN, PRONE, THROW, DOWN, DRAG and `marineGeometries`.
**vehicles.mjs**: `openFleet(pack, buffer)` returns units, mesh(i, team, mat) (the hangar screen uses it), part(...); `createVehicles(world, paper, fleet)` returns begin, put(i, team, M, {moving, phase, action, yaw, tone, flash, place, dist}), end, clear.
**sim.mjs state the view reads**: `s.units[]` {id, team, type, c, x, y, px, py, vx, vy, h, turret, hp, max, target, alive, dead, phase, walk, kick, flash, cover, kx, ky, kp, act, actT, mark, shield, jam, spot}; `u.act` is '' or 'prone', 'throw', 'down' (wounded), 'drag', with actT seconds into it. `s.works[]` {id, k, x, y, rot, hp, max, alive, dead, kx, ky, kp}. `s.smokes[]` {x, y, r, t, T}: smoke screens. `s.events` types: fire, impact, death, collapse, order, broken, arrived, result, bark {id, word}. `s.shots[]`, `s.cohorts[]` (the six groups a side), `s.bases[]`.
**ink.mjs hooks**: `paper.paint()` a toon material; `paper.paintWith({head, body, uniforms, defines})` a toon material whose vertex shader you extend (body may change pos, nor, mm, lin, flashI); then `paper.hook(mesh)` so its shadow uses the same moving vertices. `paper.env`. Materials draw `gl_FragColor.a` as the outline key: hard toon solids go through paint(); see-through things are additive or blended.
**Special colours**: vertex red > .995 with blue < .6 is drawn as a lit yellow lamp; blue > .995 with green > .9 and red < .8 as a cool lit screen. Don't use them by accident.

## Traps already paid for
- Ground: x and y of the field are not world x and z (see above).
- Surfaces closer than about 5 cm flicker at distance. Give parts real thickness and offset.
- One mesh per puff is what made the old effects cost hundreds of draw calls. Instance everything.
- The battle must play the same twice from the same seed: no Math.random and no Date in sim or in anything that changes what a replay shows.
- A picture with nothing wrong in it can still be dull. Say so if yours is.

## Budget
Starting point with the bigger armies and the old drawing: 881 draw calls and 1,240,000 triangles seen from high (`base-shots/high2.png`), 801 and 540,000 in a close fight. **Ceiling for the finished game, shadows included: 170 draw calls and 750,000 triangles.** Your own share is in your task. Khal's Mac has a weak graphics chip and phones are the target; the previous build ran at about 35 frames a second there.

## Done means
It builds with no errors, `node qa/duel.test.mjs` still passes if you touched rules or layouts, and your report (your final message, under 500 words) gives: what you made; your cost before and after; the paths of your two best pictures; changes you need in other files, exact; what is still not good enough; what you couldn't check (nobody here can hear, feel a frame rate on a phone, or say if it is fun). Ship at 80%: finish, don't polish for ever.
