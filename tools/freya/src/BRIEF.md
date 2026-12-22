# Freya: team brief

Freya is a top-down, one-thumb skating game in vanilla JS + Three.js r160 (one self-contained HTML file, no build step for players, mobile first). A girl skates a frozen lake, up a river to Ringhaven (pale, x -70..90, z -230..-330), then the Long Reach (second river, x 60..150, z -300..-560) to Starholm (deep colours, centre x 92, z -604).

## Art direction (from Khal, the owner)
- Houses: a mixture of Italian, Amsterdam and Scandinavian "with a lot of Moebius in there, but still recognisable". He LIKES the current houses. He wants more detail, each house a little bigger, more variety.
- Boats: 1930s Italian Riviera, "really elegant, but extra".
- People: elegant. Tall, slim, robed.
- New: wildlife. Birds (quite colourful) and other animals, alien but graceful.
- An earlier version that was "too alien" (mushroom houses, creature boats) was rejected. Buildings and boats must be recognisable.
- Take QUALITIES from Moebius: clear ink outline, flat pastel colour with soft gradients, slender forms, fine pen strokes, calm strange elegance. Never copy a specific drawing or character of his or anyone's.
- Winter: snow on top of things, but let colour show. Warm amber windows against teal ice.
- The game camera looks down about 58 degrees from the south with a narrow field of view. ROOFS, HATS, DECKS AND TOPS MATTER MOST. Things on the bank nearest the camera (bank normal nz < -0.3) must stay low so they never hide the ice.

## How the code is split
/home/claude/team/base.html is the game with markers; each part is a JS file in /home/claude/team/parts/. **Edit ONLY the part files you own.** Do not edit base.html, frozen/, another agent's part, or anything in /home/claude/khalifa-games. Do not commit or push. If you truly need a base change, describe it exactly in your final report (find-text and replace-text) and work round it meanwhile.

Build your private copy: `python3 /home/claude/team/build.py <you> <part> [part]` (your live parts + frozen copies of the rest; also syntax checks).
Look at it with `/home/claude/team/run.sh <you> <tool> args` (one render runs at a time across the team; 2 CPU cores, no GPU, so each takes 20 to 60 s or more plus queueing: batch many views in one call, and give the Bash call a timeout of 600000):
- `view OUT.jpg 760x560 'x,y,z,dist,elev,azim[,fov]' ...` free camera, several shots in a grid (COLS=2 env). OFF=40 env moves Freya away so ships do not turn see-through. Beauty view example: `20,3,-268,34,38,0`.
- `snap OUT.jpg freya 'x,z,heading' ...` the REAL phone view, printing draw calls and triangles.
- `folkline OUT.jpg` the ten townspeople in a row beside Freya.
- `q '<js expression>'` evaluates in the page (`__ip` is the game object: `__ip.world.boats` [kind,x,z,len], `__ip.world.pods` [form,x,z] houses, `__ip.FOLK`, `__ip.obstacles`, `__ip.iceD(x,z)`).
Then READ the jpg and judge it honestly. Put images in /home/claude/team/<you>/out/.

## Tools in the base (read them there; grep the names)
- `Kit`: merges parts. `tile(x,z)` gives {s: solid + shadow + ink, g: glowing, d: small detail drawn only near the camera}. `K.at(x,y,z,yaw,roll,pitch,scale)` sets the frame; `K.add(part, x,y,z, w,h,d, hex, rx,ry,rz)`; `K.line(a,b,thick,hex)`; `K.tri([...],hex)`. Part names: box cylN tapN coneN (N=3,4,5,6,8,12,16) ball ballS dome domeS rock disc quad ring arc gab pyr. All stand on y=0 except ball/rock/disc/quad/ring/arc, which are centred. disc/quad/arc face +z.
- `surf(K, f(u,v)->[x,y,z], nu, nv, col(u,v)->hex or rgb, wrap)`, `lathe(K, {x,y,z,R,H,P:v->[r,y],B,rib}, nu, nv, col)`, `tube(K, path, radius, ns, nr, col)`, `inked(() => surf(...))`, `block(...)` rounded box, `mixc`, `mixHex`, `sst` smoothstep, `stucco`, `snowTop`, `finial`, `domeOn`.
- INK: only Kits with a `J` array (tile().s has one) collect outlines. `inked()` surfaces must be WOUND FACING OUTWARD or they render black. Check visually.
- `instancer(geo, mat, cast)` with `.add(x,y,z,rx,ry,rz,sx,sy,sz,hex)`; new instancers you create must be built: call `.build()` yourself at the end of a function that runs after all adds (or report it).
- `iceD(x,z)`: negative on ice, positive on land. `inTown(z,x)` (note the order). `SHORE`/`SHORE_B` bank points [x,z,nx,nz] with n pointing to the ice. `obstacles.push({x,z,r})` for things on the ice she must bump into. `HOUSES`, `LAMPS`, `FOLK`, `MANSIONS`, `SHIPS`. `folkT.value` is time in seconds. `sk` is the skater (x, z, speed). `camFocus` is where the camera looks.
- `vhash`, `vnoise` give repeatable randomness. For NEW random choices make your own small dice, `let q = 1234; const rr = () => (q = q * 16807 % 2147483647) / 2147483647`.
- Traps: use `.position.set()`; keep code in the house style (dense, commented in plain UK English, one idea per comment); no new top-level names that clash with base.html (build.py's syntax check catches it); no external files or libraries; no text from other works.

## Budget
Phones matter. Today the town views draw 440,000 to 590,000 triangles and 160 to 225 calls (from `snap`). Your own allowance is in your task. Prefer the `d` kit (near only) for small things.

## Finishing
Finish with your part building cleanly with no page errors, and report: what you made, before/after cost from `snap` at 0,-262,3.14 and 60,-598,3 and 9,-112,3.14, known weak spots, and paths of your best 2 pictures. Say plainly what is not good enough. Aim for about 6 to 10 render calls in all; ship at 80%.
