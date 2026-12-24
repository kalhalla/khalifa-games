# Gilgamek

Two playable Three.js tests built on the Gilgamek M–34 walking tank and the inked Mars look of the original *Gate of Uruk* prototype.

| Build | File | What it is |
| --- | --- | --- |
| **Uruk Arena** | `dist/index.html` | Small arena. Co-op against three waves, a duel, or a two-a-side squad battle. You pilot one Mek. |
| **Uruk Front** | `dist/front.html` | Strategy test on a 420 × 260 m field. 278 Meks in cohorts. You give cohort orders; each Mek handles itself. |

Each file is self-contained: model, fonts and Three.js are embedded. Open it in a browser.

## Commands

Node.js 20 or later.

```sh
npm ci
npm run build   # writes dist/index.html, dist/front.html and dist/duel.html
npm test        # 18 arena rule tests, 5 strategy tests
npm run model   # regenerates the M-34 into generated/ and validates it; assets/M34.glb is untouched
npm run lod     # rebuilds the light M-34 used for crowds (assets/M34-lod.json)
```

## Uruk Arena

Rules follow the brief, apart from the range limit and manual aim added on 2026-12-18: 120 armour, 21 per hit, 0.944 s between shells, 30.7 m/s shells, cover takes three hits, repair pack restores up to 34, dash recharges in 3.28 s with brief protection. Versus rounds last 70 s, first to two. Co-op waves last 95 s; the Bull of Heaven marks mortars for 1.78 s; revive a downed ally by standing within six metres for 1.8 s.

| Pilot | Move | Fire | Dash |
| --- | --- | --- | --- |
| P1 | WASD | Space | Left Shift |
| P2 | Arrow keys | Enter | Right Shift |
| P3 | IJKL | O | U |
| P4 | TFGH | R | Y |

**Two views.** A device with one pilot gets the shoulder view: the camera sits behind the Mek, you aim, and a crosshair shows where the shell will end (red when it is on an opponent). The turret pulls onto a target the crosshair is nearly on. Two or more pilots on one screen get the shared overhead view, where turrets aim themselves. V or the round button in the top bar switches.

**Range.** Shells stop after 16 m (`C.RANGE`), in both views and for computer pilots.

Shoulder view controls: WASD moves, mouse turns (click the game to capture it) or the left and right arrows or Q and E, click or Space fires. Touch: left thumb moves, drag the right side to turn, also while holding Fire. Gamepad: right stick turns. In the overhead view a lone keyboard pilot can use either WASD or arrows. Gamepad otherwise: left stick or D-pad, A or RT fires, B or LT dashes, Start pauses. Tap a pilot card on the menu to switch it between keys, a gamepad, touch and the computer. Esc or P pauses.

**Play across devices.** On khalifa.games, tap *Invite a friend* and send the link. The friend takes the next computer seat. The host's device runs the match and sends snapshots about 20 times a second through the `ice-relay` Worker; guests send their stick, buttons and aim. If a guest drops, the computer takes the seat back, and the same link rejoins. If the host leaves, the room closes. To test locally: `npm run relay`, then open `dist/index.html?relay=ws://localhost:8787` in two windows.

## Uruk Front

Tap a cohort banner or card, then tap the ground. Tap an Ember banner to attack that cohort. **Hold** digs in behind rocks. **Fall back** returns to the gate, where Meks repair once they are out of the fight. **Auto** hands Dawn to a simple computer general. Drag to pan, pinch or scroll to zoom, tap the minimap to jump. Keys: 0–6 select, Q all, H hold, B fall back, WASD pan, P pause.

Each Mek keeps its place in formation, picks targets it can see, steps forward to get in range, skirmishes if it is a Lancer, takes rock cover on Hold and moves to the rear rank when badly hurt. A cohort under 30% strength breaks and runs for home. Siege Meks and the Bull shell the gate when it is in reach. Ember attacks in two massed waves, then presses on with whatever rallies.

Balance is rough. Over six seeded battles the computer general won four.

## Mars Wars (link test; folder and events still say duel)

`dist/duel.html`, published at `/gilgamek/duel/`. One battle by link, no server. It opens on Mars: drag to spin, tap one of ten regions to attack the computer's defence there, or defend it and send a link. The attacker has four minutes to destroy the beacon or every defender. The result link carries the outcome and the attacker's orders, so the defender can watch a replay.

- **Forces.** Each side has three rifle squads (ten strong for the attacker, eight for the defender) and three vehicle squads picked in the hangar from the 48 vehicles of the Mars Fleet. A squad is one to four vehicles, worth about the same whichever you pick.
- **Vehicles.** `src/duel/fleet.mjs`: class (toughness, speed, flight) times equipment (gun, range, blast, or support: shield, jam, spot, repair, mark). `TUNE` holds nudges from `node tools/balance.mjs 500 json`, which plays battles with random picks. Models: `assets/fleet/*.glb`, packed into `assets/fleet.bin` by `node tools/fleet-pack.mjs`; drawn by `vehicles.mjs` (one skinned mesh each, parts as bones); `hangar.mjs` is the picker's turntable.
- **Marines.** `marine.mjs` builds a pressure suit round the joints of the rigged astronaut (`assets/marine-poses.json`, from `node tools/marine-poses.mjs`): 13 poses, drawn as instances.
- **Field.** 285 x 160 m. Three places in `places.mjs` (open desert outpost, canyon floor, colony) and their mirror images make six layouts; it lists buildings with footprints, roads, yards, pads and rocks as plain data. Low things (solar tables, pipelines, barriers) stop movement but not shots.
- **Buildings.** `structures.mjs` builds every structure in code (domes, halls, spires, hangars, tanks, refinery, greenhouses, solar, containers, shuttle, mast, drill, crane, monorail, beacon). Add one: a function in `M`, a footprint in `KIND`, then place it.
- **Ground.** `terrain.mjs` grows cliffs and a near-flat plain from the rock circles the rules use; `groundmap.mjs` paints roads, yards, pads and tracks into a picture laid over the sand; the look is `TYPE 3` in `ink.mjs`. `qa/terrain.test.mjs` checks that the cliffs drawn match what blocks.
- **Small map.** Top right: squads, buildings, what the camera sees. Tap or drag to go there.
- **Globe.** NASA's Mars map (`assets/mars-nasa.jpg`, from github.com/nasa/NASA-3D-Resources, free of copyright), regraded by `python3 tools/mars-map.py` into colour and slope maps.
- **Links** carry a version (`VERSION` in `link.mjs`, now 3). Raise it whenever squads, stats or layouts change, or old replays will play out wrongly; older links get a polite message.
- **Defence orders.** Hold stays in cover, except that one squad at a time goes out if the beacon is being shelled from beyond reach. Counter waits, then charges. Hunt goes straight out.
- Events: `duel_setup`, `duel_hangar:attack|defend`, `duel_test`, `duel_link:made`, `duel_share:challenge|result`, `duel_shared:…`, `duel_open:challenge|result`, `duel_start:link|practice(_retry)`, `duel_end:…`, `duel_replay`, `duel_practice`, `duel_quality` (the page lowered its resolution to keep up).
- Lens: depth of field in the final pass of `ink.mjs` (`env.dof`); the pause sheet turns it off.
- A replay re-runs the battle from the seed and orders. That matched in Node and in one browser; it is not checked across different phones, so the result in the link is the one shown as final.

## Source map

| File | Purpose |
| --- | --- |
| `src/sim.mjs` | Arena rules. Fixed 60 Hz step, teams, computer pilots, line of sight, swept shells, cover, revives, mortars, rounds. No rendering. |
| `src/view.mjs` | Arena camera, articulated rigs, cover, pack, effects. |
| `src/main.mjs`, `input.mjs`, `hud.mjs`, `sound.mjs` | Menu, seats, keyboard/gamepad/touch, displays, synthesised sound. |
| `src/front/sim.mjs` | Strategy rules. 30 Hz, cohorts, formations, routing round mesas, targeting, morale, both generals. |
| `src/front/view.mjs` | Instanced Meks (17 draw calls for the whole army), field, shells, order markers. |
| `src/front/main.mjs` | Orders, camera, minimap, displays. |
| `src/motion.mjs`, `world.mjs`, `ink.mjs` | From the prototype: leg solver and poses, the Mars valley, the ink renderer. `ink.mjs` now also handles instancing and long view distances. |
| `src/fx.mjs` | The prototype's muzzle flash, explosion and dust, pulled out for reuse. |
| `tools/model.mjs` | Procedural M–34 and GLB writer (unchanged apart from paths). |
| `tools/lod.mjs` | Reduces the M–34 from 29,036 to about 3,000 triangles for crowds. |
| `reference/` | The original Gate of Uruk source as received. |
| `qa/` | Rule tests for both simulations. |

## Art reference

The visual starting point was the supplied *TANKHEAD* cover by Emerson Tung. The model is newly constructed geometry; the reference image is not in this project.

## Mars Wars: the agent round of 24 December 2026
Five makers and a tester, one owner a file. The brief they shared is `round/BRIEF.md`.
- `src/duel/sim.mjs` is the field and the shooting, `brain.mjs` decides where everyone goes (fire teams, dives, first aid, flanks, generals). Levers are in `F`: GRIT sets the balance (higher is harder on the attacker), LANE how far fire teams spread, BASE_HP the beacon.
- `places.mjs` holds six battlefields as plain data; `round/ground-tools/gen.mjs` can solve them again.
- `structures.mjs` and `structures2.mjs` build every building from its seed, and its ruin. `boom.mjs` is every explosion, fire and smoke, drawn on the GPU. `vehicles.mjs` and `marine.mjs` draw a whole army in a handful of draw calls.
- Buildings have strength and fuel (`KIND` in places.mjs). When one falls its footprint turns to low rubble and routes open.
- Links are version 4.

Tools: `round/build.sh` builds the page. `round/shot.sh` takes pictures from the game camera (needs puppeteer-core in /tmp/pp and Chrome). `node round/tester/rules.mjs .` tests the rules in about a minute; `round/tester/page.sh . <out folder>` tests the page. `node tools/regions-balance.mjs 12 GRIT=.95` plays the ten regions.
