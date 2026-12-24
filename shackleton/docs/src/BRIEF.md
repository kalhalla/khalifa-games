# Shackleton: team brief, art round (v0.26.0)

Shackleton is a third-person narrative puzzle game set in one lunar crater: astronaut Elias, three small robots, a crashed starship he must scavenge to repair the Flyer. Three.js r187, one HTML file, plays on phones (portrait and landscape) and desktop. Later: Steam.

## Direction (from Khal, the owner)
- Wants now, his words: "improve all the 3D elements including the astronaut and the 3 robots, adding detail to make them look more real and also stylised like something from Outer Wilds and this ref artwork, and also add more detail to the ship exterior and interior and make the Moon's surface look more real."
- Likes: the wreck's overall shape, the walk / run / jump feel, robots about 1.2 m tall with square glowing eyes, chest torch, red unpowered rooms that turn white when fixed, hard black Apollo shadows.
- Rejected before: robots looking too big; anything that flickers or shimmers (coplanar faces, shadow acne); gaps under boulders; the wreck having a breach.
- Style target: believable engineering, simplified. Clear chunky silhouettes, bevelled edges that catch the sun, recessed panels, a few well-placed stencils, used paint. Outer Wilds QUALITIES: handmade, repaired, warm, readable shapes, visible bolts and straps, soft amber light. Not photoreal noise, not greebles everywhere: group detail, leave quiet areas.
- Palette: off-white and bone shells, charcoal joints, small red / orange / amber accents, cyan or amber lights. `AK.C` has it.
- References in /home/claude/team/ref/ (Read the ones named in your task). They are for QUALITIES ONLY. Never copy a design, logo, wording, number or emblem from them. No real brands, flags or agencies. Make up lettering that suits this ship: names in the game are KHAL (hull lettering), L-07, M-08, P-03, SHACKLETON, DECK numbers.
- Robots: they are OUR characters. Do not make them resemble any film or TV robot. Keep the tapered body, visor with two square eyes, top rail and antenna, back tank and tools.

## The camera
Mostly third person, 5 to 8 m behind and slightly above the astronaut, on a phone. So BACKS and TOPS matter as much as fronts: the astronaut's backpack is what the player sees for the whole game. Detail under about 2 cm on him vanishes in play. The sun sits at 17° on +X; much is seen in shade, so shape must read there too.

## Your files
The game is split: /home/claude/team/base.html holds the engine with markers, /home/claude/team/parts/*.js are the art parts. Edit ONLY the parts you own (named in your task). Never edit base.html, frozen/, kit.js, another agent's part or anything in /home/claude/khalifa-games. Do not commit or push. Do not publish anything. If you need a change elsewhere, work round it and put the exact find/replace text in your report. Do not start other agents.
All parts share one scope inside one function. Prefix every new top-level name with your prefix. Keep every existing function and variable name that code elsewhere uses (grep base.html and parts/ before renaming or deleting anything), and keep object names, `userData` fields, pivots and positions that other code reads.

## Frozen: do not change
Gameplay, collision numbers, walkable heights, puzzle parts' positions, sizes and interaction points, animations, timings, camera, sun, fog, exposure, story text. Your work is visual.

## Tools
- Build your copy: `python3 /home/claude/team/build.py <you> <part> [part]` (your live parts plus frozen copies of the rest, with a syntax check).
- Look: `/home/claude/team/look.sh <you> OUT.jpg WxH spec spec ...` with Bash timeout 600000. One render runs at a time across the team, 10 to 40 s each plus queueing, so ask for MANY views in one call. Env `COLS=3` sets grid columns. Save to /home/claude/team/out_<you>/. Prints [draw calls, triangles] per view (shadow pass included). Specs:
  - `line:x,z,heading` puts astronaut and robots in a row on the crater floor. `line:-6,30,1.2` is good open ground, sun on their front.
  - `astro:dist,elev,azim[,fov][,height]` orbit him. After that line, azim 60 is his front, 240 his back, 150 / 330 his sides. `astro:2.6,8,240` = back; height default 0.85 (he is about 1.75 m tall).
  - `robot:i,dist,elev,azim[,fov][,height]` i 0 = P-03 blue, 1 = L-07 yellow, 2 = M-08 red. Same azimuths.
  - `free:x,y,z,dist,elev,azim[,fov]` orbit any point; y is height above ground. Azimuth 0 looks from +Z, 90 from +X.
  - `game:x,z,heading` the REAL game camera with him standing there. Use 420x700 for phone.
  - `js:code` runs code inside the game and prints the result (no pictures). Avoid unescaped double quotes.
  - Start with the word `wreck` as first spec to be inside the ship: x,z are then relative to the interior origin (x 0 nose to 66 tail, z -4.5..4.5).
- Then READ the jpg and judge it honestly against the frozen "before" pictures: /home/claude/team/out_lead/base1.jpg (exterior), base_w.jpg (interior), base_g.jpg (game camera).

## Art kit (read /home/claude/team/parts/kit.js, it is short)
`AK.rbox(w,h,d,bevel)`, `AK.cap(r0,r1,h,n,bevel)`, `AK.lathe`, `AK.batch()` (merges pieces into one mesh per finish: paint, metal, gloss, cloth, glow), `AK.stencil(text,{h,color,kind})` + `AK.decals()` (one draw call), `AK.C` colours. USE batch: phones choke on draw calls (about 985 a frame today, which is too many). Anything that moves on its own needs its own batch. Do not put a mesh from AK.batch under a non-uniform negative scale.
Colour note: colour management is off; hex values are linear, so 0x4a displays around mid-grey in sun. Near-white in full sun clips to flat white: keep whites at or below about 0xc8c4bc so facets still read.

## Traps already paid for
- Coplanar faces shimmer: stand details 1 to 3 cm proud, or use decals (they have polygon offset).
- Large flat surfaces need thickness; single-sided planes vanish from behind.
- `scene.traverse` code hides, tints or measures things: check with grep for how your objects are used (cameraOccluders, Box3 fits, `o.isMesh` traversals, seated clone of the astronaut).
- Meshes built with a random number: use your own small seeded dice, never Math.random (it shifts everything placed after you).
- Materials: MeshPhong or Basic only. No post-processing, no extra real lights, no extra render passes, no external files or libraries (except robot GLBs, robots agent only).

## Done means
Builds with no syntax or page errors, looks clearly better than before at the game camera AND close up, no flicker risks you know of. Aim for 8 to 14 look calls; ship at 80%. Report briefly: what you made; draw calls and triangles before and after at two views; paths to your best 2 pictures; what is still not good enough; what you could not check (you cannot check a real phone, sound or feel); any change you need in base.html, as exact text.
