# Venice Cat: how to build a district

A district is one JavaScript file in `venice-cat/src/levels/` that pushes one plain object onto `VENICE_LEVELS`. The engine builds the world, people and puzzles from that data. Read `levels/01_pesce.js` (the reference district) and `levels/zz_test.js` (uses almost every feature) before writing anything.

Do NOT edit the engine (`engine.src.html`, `build.py`, `test.mjs`) while building a district. If something you need is missing or broken, work round it and say so in your report.

## The game in one paragraph
You are a stray cat pulling small heists in Venice. A mouse on your head is the mastermind and speaks in short bubbles. Cosy tone: nobody is hurt, there is no fail state, no timer, no health. Being caught means being shooed: the cat is flung a few steps and the loot goes back where it was. Puzzles must be things only a cat could do: squeeze under, jump across, balance, knock things off, ride a gondola, be too small and too high to reach. Do not add vision cones, alarms or countdowns. Escalate with longer chains and more people to distract, never with punishment.

## Test loop (run often)
```
cd venice-cat/src && ./try.sh levels/NN_id.js
```
This syntax-checks your file, builds a private game with only your district, plays your `solution` with a bot, prints each step, and writes screenshots to `.tmp/NN_id/`: `<id>_start.png` (what the player sees at the start), `<id>_plan.png` (top-down plan of the whole district), `<id>_end.png`. Look at them with the Read tool. To see the game view from other spots add `--view=x,z` (repeatable), which writes `<id>_view1.png` and so on:
```
./try.sh levels/NN_id.js --view=3,-4 --view=-6,2
```
Your district is finished only when the bot prints `SOLVED`, there are no console errors, and the screenshots look right.

## Space and camera
- x is east, z is SOUTH, y is up. The camera sits to the south and looks north and down at 58 degrees. So north is the top of the screen.
- Units are roughly metres. The cat is 0.43 tall at the back and about 1.1 long with its tail. People are 1.9 tall.
- On a phone the player sees about 5 units across and 11 units north to south, centred on the cat.
- OCCLUSION: anything of height h hides the ground for about 0.62 x h to its NORTH. So keep tall things (buildings, high walls) on the north, east and west. On the south side of any place the cat must be seen, use only low things: canals, low walls (0.6), gardens. A row of buildings may stand south of a street only if the street is wider than 0.62 x their height plus 2.
- Building facades (windows, doors) are painted only on the SOUTH face. A building seen from another side is a plain wall.
- Keep the district inside `bounds`. Good sizes run from 18 x 16 to 26 x 24.

## What the cat can do (fixed numbers)
- Walk: 3.1 units a second. Steps up to 0.3 are walked over. It falls off edges safely from any height.
- Pounce: up to 3.4 units horizontally and up to 1.5 units UP per pounce. Any drop is fine. A tap on the top or side of a solid lands on its top if it is in reach; otherwise the cat pounces as far as it can towards it.
- A pounce is refused if its flight path passes through a solid (a wall, the underside of an awning). The cat then pounces as far as it can get. So it cannot jump through a building or up through an awning from beneath; it must go round or come from the side.
- It fits under anything whose underside is at least 0.6 above its feet (`y0 >= 0.6`). People do not.
- It cannot enter water. A walk or pounce that would end in water stops at the edge.
- Tapping a prop within about 1.2 bats it with a paw; from further the cat pounces at it and then bats it. Landing on or next to a prop knocks it too.
- It carries one loot item in its mouth.
- People can only reach a cat whose feet are below y = 1.0. On any ledge 1.0 or higher the cat is safe.

## Level object
```js
VENICE_LEVELS.push({
  id: 'salumi',                       // short unique id, letters only
  name: 'Calle dei Salumi',           // shown on the title card and the map
  intro: 'Steal the sausages. Reach the far rooftop.',   // one line, plain words
  sky: 'day',                         // 'day' | 'gold' | 'dusk' | 'night'
  outside: 'land',                    // 'land' (default) or 'water' for what lies beyond bounds
  bounds: { x0, x1, z0, z1 },         // nothing walks outside this
  start: { x, z, yaw },               // cat start, on land. yaw: Math.PI faces north (default), 0 faces south
  cam: { xMin, xMax, zMin, zMax },    // optional clamp for the camera target; default is bounds inset
  water: [ { x0, x1, z0, z1 }, ... ], // canals. Everything in bounds that is not water is paved land at y = 0
  ground: [ { x0, x1, z0, z1, type } ],  // optional flat colour patches: 'grass','stone','terracotta','sand','dark','carpet','wood', or color:'#hex'. May lie outside bounds.
  buildings: [ ... ], solids: [ ... ], decor: [ ... ], props: [ ... ], movers: [ ... ], npcs: [ ... ],
  loot: { kind, x, z, y, label },
  goal: { x0, x1, z0, z1, minY },
  zones: { name: { x0, x1, z0, z1, y0, y1 } },
  triggers: [ ... ],
  mouse: { start, gone, loot, shooed, win },
  solution: [ ... ],
  decorate(api) { }                   // optional free-form decoration, see the end
});
```
The file is a plain script: no imports, no exports, and never the text `</script`.

### buildings
`{ x0, x1, z0, z1, h, wall: '#hex', name, roof: 'flat' (optional), windows: [{ x, y, w, h }], doors: [{ x, w, h }], shutter: '#hex' }`
A solid block with a tiled roof the cat can stand on. `windows` and `doors` are painted on the south face; their `x` is measured from the building's west edge, `y` is sill height. Give the building a `name` if a trigger or the goal refers to its roof. Typical heights: 3 to 4 for a low house, 5 to 7 for a tall one. Typical wall colours: '#cc9282', '#dcb36c', '#c9a184', '#d9b98c', '#b9785a', '#e0c9a6', '#c7a0a0'.

### solids
`{ x0, x1, y0 (default 0), y1, z0, z1, look, name, tap, bouncy, npcPass }`
Axis-aligned boxes. The cat stands on the top (`y1`).
- `look`: 'stone', 'marble', 'brick', 'wood', 'crate', 'plank', 'tile', 'iron', 'hedge', 'gold', 'rope', 'glass', 'dark', 'awning:red|green|blue|yellow|purple|black', any '#hex', or 'none' (invisible).
- A thin platform (an awning, a shelf, a plank, a balcony) is a solid with `y0` just below `y1`, for example `y0: 2.02, y1: 2.1`. The cat and people pass underneath if there is room.
- `bouncy: 2.8` makes it a springy awning: the next pounce FROM it can gain up to 2.8 in height.
- `npcPass: true` lets people walk through it (use for things people would step over or that are not at ground level).
- `tap: false` stops taps landing on it.
- A cat-only gap is a solid with `y0` between 0.6 and 1.0: the cat walks under, people are blocked.
- People are blocked by any solid taller than 0.3 whose underside is below 1.6.

### decor (ready-made furniture; most add their own solids)
- `{ kind: 'stall', x, z, w: 2, stripe: 'red', wares: 'fish|fruit|bread|masks|cheese|veg', name: 'table', canopy: true, bouncy }` : table top at 0.84 (solid `name`), canopy at 2.1 just north of it (solid `name + 'Canopy'`). The keeper normally stands about 1.05 north of the table centre.
- `{ kind: 'well', x, z }` top 0.85. `{ kind: 'barrel', x, z, name }` top 0.8. `{ kind: 'cafe', x, z, name }` table top 0.75 with two chairs (0.42). `{ kind: 'bench', x, z, axis }` top 0.45. `{ kind: 'fountain', x, z }` basin 0.5, centre top 1.64.
- `{ kind: 'lamp', x, z, h }` and `{ kind: 'tree', x, z, h }` : tall, not landable. Good blurred foreground on the SOUTH edge.
- `{ kind: 'post', x, z, h: 0.9, name }` : a fat mooring post standing in water with a flat top the cat can land on. Stepping stones across a canal.
- `{ kind: 'pole', x, z, h }` : thin striped mooring pole, decoration only.
- `{ kind: 'boat', x, z, axis: 'z'|'x', len: 4.2, name }` : a moored boat; its deck (y = -0.22) is a floating step. About 0.84 wide.
- `{ kind: 'bridge', x0, x1, z0, z1, h: 1.0, axis: 'x'|'z', name }` : a stepped bridge. `axis: 'x'` means you cross walking east-west. The rectangle must overlap each bank by about 1 unit. The flat deck is the middle part at height `h`; steps of 0.25 rise at each end. The cat walks over it. People cannot use bridges, so a canal splits people's territory.
- `{ kind: 'washline', a: [x, y, z], b: [x, y, z], n }` : laundry, decoration only. `{ kind: 'chimney', x, y, z }` decoration only.

### props (things to knock)
`{ id, kind, x, z, y }` where `y` is the height of the surface it stands on (0 for ground, 0.84 for a stall table, 0.8 barrel, 0.75 café table, 0.85 well).
Kinds: 'bottle', 'can', 'bucket' (clangs), 'pot' and 'vase' (smash on a hard fall), 'ball' (rolls a long way; dogs chase it), 'melon' (heavy roller; dogs chase it), 'lemons' (crate that spills eight lemons), 'bell' (fixed; rings LOUD, heard twice as far), 'latch' (fixed, silent lever: use it with a trigger).
A knocked prop makes a noise where it is. Noise is the main tool: keepers within hearing walk to it and look around for a few seconds, sleepers wake, pigeons scatter. Props that sink or smash come back after 14 seconds.

### loot
`{ kind: 'fish|sausages|cheese|mask|necklace|jewels|lion', x, z, y, label: 'the sausages' }` : `y` is the surface height. One per district. The cat grabs it by tapping it when within about 1.2 (and within 1.3 vertically).

### goal
`{ x0, x1, z0, z1, minY }` : the district is won when the cat stands inside this rectangle, at height `minY` or more, carrying the loot. A yellow arrow marks it once the loot is carried. Usually a rooftop or a waiting boat.

### npcs
Common fields: `{ id, kind, x, z, face (yaw; 0 faces south), look, lines }`.
`look`: `{ shirt, apron, skin, hair, hat: 'cap|straw|chef|bicorne|scarf|hair|veil|none', hatColor, tash: true, skirt: true, mask: '#hex', tool: 'broom|pan|baguette|oar|brush|none', scale }`. `lines`: optional short words `{ shoo, loot, whack, hm, up, gone }`.
People walk only on the ground, never climb, never cross water or bridges.

- `kind: 'keeper'` stands at home and guards. `guards: 'loot'` (default) or `guards: { x, z }` for a spot.
  - Shoos the cat if it comes within `guardRadius` (1.7) of what he guards while he is home, within `noticeRadius` (1.2) of him while he is distracted, or if he sees it carrying his loot at ground level within `sight` (5.5).
  - Hears a noise within `hear` (10) and walks there, looks for `lookTime` (4.5 s), walks home. `deaf: true` ignores noise (he then needs a trigger `npcGo`).
  - Chases at 2.5 for up to 7 s, gives up about 4 units from his post. Cannot reach a cat at y >= 1.0.
- `kind: 'walker'` patrols `path: [[x, z], ...]` (`loop: 'loop'|'pingpong'`, `pause`, `walk` speed). Shoos a cat within `noticeRadius` (1.1), or a cat carrying loot within `sight` (4), chases for 3.5 s, then resumes. `curious: true` makes him stop and look at noises.
- `kind: 'sleeper'` dozes at home. Wakes if a noise happens within `wakeRadius` (5) or the cat touches within `touchRadius` (0.9). Awake, he behaves like a keeper for `awakeTime` (6 s), then nods off. The quiet puzzle: do not knock things near him.
- `kind: 'dog'` is tied at (x, z) with `leash` (2.6). Charges any cat on the ground inside the leash circle and shoos it. If a 'ball' or 'melon' rolls within 1.8 x leash it chases that and is then busy for `busyTime` (6 s). Cannot reach a cat at y >= 1.0.
- `kind: 'pigeons'` `{ x, z, y, n: 5, r: 0.9, returnAfter: 9 }` : a flock. Walking into or landing beside them scatters them, which makes a noise at that spot. A free, repeatable distraction.

### movers (things the cat can ride)
`{ id, look: 'gondola|barge|plank|crate|basket', size: [xExtent, zExtent], path: [[x, z], ...] or [[x, y, z], ...], speed, pause, loop: 'pingpong'|'loop'|'once', active: true, rider: 'gondolier', startPause }`
A platform that moves between path points and waits `pause` seconds at each. With `[x, z]` points the deck is at boat height (y = -0.22). With `[x, y, z]` points `y` is the deck top, so a mover can be a lift. Default size is [0.84, 3.4] (a gondola pointing north-south); swap the numbers for one that travels east-west. The cat rides it. `active: false` waits for a trigger. The solid is named by `id`.

### zones and triggers
`zones` are named rectangles (optionally with `y0`, `y1`). `triggers` are rules:
```js
{ on: 'knock:latch1', if: 'flagName' or '!flagName' (optional), once: true (default), delay: seconds (optional), do: [ actions ] }
```
Events: 'start', 'loot' (grabbed), 'lootLost', 'shooed', 'win', 'knock:PROPID', 'sink:PROPID', 'smash:PROPID', 'rest:PROPID', 'land:SOLIDNAME' (cat stands on it), 'enter:ZONE', 'flag:NAME', 'slid:SOLIDNAME', 'arrive:MOVERID' (a 'once' mover finished), 'stop:MOVERID:POINTINDEX', 'scatter:NPCID', 'npc:ID:wake', 'npc:ID:sleep', 'npc:ID:distract', 'npc:ID:home', 'npc:ID:fetch'.
Actions (one object each):
- `{ say: 'Mouse line.' }` the mouse speaks.
- `{ flag: 'name' }`, `{ unflag: 'name' }`.
- `{ add: { ...solid def } }` a solid appears (a plank falls across a gap, a shutter opens into a ledge).
- `{ remove: 'solidName' }` every solid with that name vanishes (a gate opens, a crate is gone).
- `{ slide: 'solidName', by: [dx, dy, dz], time: 1.2 }` the solid glides; the cat rides it. Only for entries in `solids` and for movers.
- `{ mover: 'id', active: true|false }`.
- `{ npcGo: 'id', x, z }` sends a keeper to look at a spot (works on deaf ones). `{ wake: 'id' }`. `{ npcSay: 'id', text }`.
- `{ noise: [x, z] }` a loud noise there. `{ sfx: 'bell|clang|creak|thunk|splash|boing' }`. `{ spawnProp: { ...prop def } }`.

### mouse lines
`mouse: { start, gone, loot, shooed, win }`. `start` plays at the beginning and should hint at the first move. `gone` plays the first time a loot keeper leaves his post. `loot` plays on the grab and should name the getaway route. Keep every line under 60 characters, in the mouse's voice: scheming, impatient, fond. UK English. Use `say` triggers for extra hints at the moment the player needs them (entering a zone, landing somewhere).

### solution (required)
The bot plays these steps in order. The district must end won.
- `{ go: [x, z], timeout: 8, within: 0.3 }` walk in a straight line towards a point (no path-finding; route round obstacles with several steps).
- `{ pounce: [x, z] }` tap that spot.
- `{ prop: 'id' }` tap that prop (bat it, or pounce and bat). Fails if it was not hit.
- `{ loot: true }` tap the loot. Fails unless it is then carried.
- `{ wait: seconds }`.
- `{ waitFor: 'cond', timeout: 25 }` with cond one of: 'flag:NAME', 'npc:ID:STATE' (states: mind, distract, look, return, shoo, fume, walk, sleep, rest, fetch), 'npcFar:ID:DIST' (that far from home), 'moverNear:ID:X:Z:R', 'moverStopped:ID:POINTINDEX', 'loot:carried'.
- Any step may add `expect: { y: 2.1, near: [x, z, r], carrying: true, flag: 'name' }`; the step fails if it is not so.
The printed log shows where the cat ended after each step. Use it to debug. The bot is exact where a thumb is not, so leave margin: do not design jumps longer than 3.0 or higher than 1.35, and leave at least 2 spare seconds in any timing window.

## Rules for a good district
1. The loot's keeper must need distracting or outwitting. Walking straight to the loot must get the cat shooed.
2. There must be a getaway: after the grab, a route to the goal that people cannot follow (up, across water, through a cat gap).
3. Every hazard has a cat answer the player can see: something to knock, somewhere high, a gap, a ride.
4. More than one way to cause the first distraction is good. A wrong move must never make the district unwinnable: props come back, triggers that open routes stay open.
5. Use the mouse to teach each NEW idea once, at the moment it matters.
6. Dress it: a row of varied buildings on the north, things on roofs (chimneys), washing lines, lamps, a tree or two on the south edge, mooring poles in canals. Give people different clothes and hats.
7. Budget: at most 14 buildings, 70 solids, 25 props, 10 npcs, 4 movers.
8. UK English in all text. No real brand names. The cat wears no boots and carries no sword.

## decorate(api)
Optional. Called once after everything else is built. `api` has `THREE`, `group` (add meshes to it), `M(color, opts)` material, `lookMat(look)`, `box(x0, x1, y0, y1, z0, z1, material, { cast })` (visual only), `cyl(x, y0, z, rTop, rBot, h, segments, material)`, `blob(sx, sy, sz, material, detail)` (returns a mesh; add it to `api.group` and set its position), `rod(vecA, vecB, radius, material)`, `stripeTex(colA, colB)`, `makeSolid(def)`, `makeHuman(look)` (returns `{ root }`; a static extra person), `R(a, b)` seeded random. Use it for statues, flags, flower boxes, lanterns, signs. Keep it small.

## Optional looks added in v0.5
The engine's look parts accept extra optional fields, all with sensible defaults, documented in the comment block at the top of each file in `engine/`:
- buildings (`engine/buildings.js`): `style`, `seed`, `trim`, `tiles`, `ridge`, `arches`, `balcony`, `auto`, `sign`, `chimneys`, `extras`, `lit`.
- solids, decor, movers and the level (`engine/decor.js`): level `quaySteps`, `drains`; solid `batch`, `valance`; stall `cloth`; lamp `arms`, `lit`; well `arch`; barrel `color`; post `rope`; boat `style`, `color`; bridge `look`; cafe `color`; tree `pit`; chimney `color`, `h`; mover `wake`.
- people `look` (`engine/people_rig.js`): `build`, `age`, `hairStyle`, `beard`, `stripes`, `sash`, `ribbon`, `coat`, `cloak`, `ruff`, `maskStyle`, `dress`, `shawl`, `sleeves`; dogs `patch`, `collar`, `ears`.
- people behaviour looks (`engine/people_life.js`): sleeper `seated: false`, `chair: false`; walker `gait`.
A solid that a trigger removes or slides must keep its own mesh: the engine does this by name automatically; set `batch: false` on any other solid that must stay separate.

## Optional fields added in v0.6 (all have automatic defaults)
- Tree: `species: 'plane' | 'lime' | 'cypress' | 'pine' | 'olive' | 'oleander' | 'fig'`, `flowers: '#hex'` (oleander), `leaves: false` (no fallen leaves).
- Hedge solid: `leaf: '#hex'`. Grass patch: `tufts: false`. Level: `weeds: false`, `bricole: false`.
- Building: `brick`, `rustic`, `quoins` (true/false), `awning` (false or '#hex'), `life: false` (no small extras), `creeper: 'ivy' | 'wisteria' | 'vine'` with `creeperAt: [from, to]`, `creeperH`.
- Stall `wares: 'meat'`.
- Facades now have real recessed windows on the south face and flat detail on east and west faces. North faces stay plain.

## Added in v0.7
- Level: `light: { sunAz, sunEl, sun, ambient, fill, exposure, auto }`. `sunAz` is degrees from due south towards east (-90 is a western sun), `sunEl` degrees above the horizon; the rest are multipliers on the sky's values. Without it the lighting part keeps the sky's sun unless under 72% of the play space would be lit, in which case it turns the sun to the best direction (`auto: false` stops that).
- Greenery helpers callable from `decorate` (they are globals): `foliageTopiary({ x, y, z, r, shape: 'ball'|'cone'|'spiral'|'tier', h, leaf, stem, pot })`, `foliageRoses({ x, y, z, w, d, colours, n })`, `foliageRoseBush({ x, y, z, r, h, colours, n })`.
