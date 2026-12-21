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

`dist/duel.html`, published at `/gilgamek/duel/`. One battle by link, no server. A defender places four squads (two of six marines, a pair of Foot Meks, a Siege Mek) behind the dotted line, gives each a standing order (Hold, Counter, Hunt) and sends a link. The attacker opens it with one more marine squad and three minutes to destroy the beacon or every defender. The result link carries the outcome and the attacker's orders, so the defender can watch a replay.

- It opens on Mars as a globe (`src/duel/globe.mjs`, drawn by a shader, no image files): drag to spin, tap one of ten regions (`regions.mjs`) to attack the computer's defence there or to defend it and send a link. Regions you take turn teal on your device. Each region is one of three places (`LAYOUTS` in `sim.mjs`): open plain with mesas, canyon floor between walls, or a colony of domes and buildings. The link carries the region, so both players fight on the same ground.
- Lens: `ink.mjs` has a depth-of-field blur in its final pass (`env.dof`: focus distance and strength, 0 is off, which is what the arena and Front use). The duel focuses on the point looked at so near and far go soft, for a toy-scale feel. The pause sheet has a Lens on/off button.
- Deaths: the rules record which way and how hard each unit was killed (`kx`, `ky`, `kp`). The view throws a dead marine in a low-gravity arc and blows a dead Mek's parts off the hull; the wreck burns for about 40 seconds and smoulders for the rest of the battle.
- `src/duel/sim.mjs`: rules, adapted from Uruk Front for a 130 × 70 m field. `src/duel/link.mjs`: what a link carries. `src/duel/marine.mjs`: the astronaut baked into ten poses with plates, pack and rifle. `src/duel/view.mjs`, `main.mjs`: drawing and screens.
- Events sent to the site play counter: `duel_setup`, `duel_test`, `duel_link:made`, `duel_share:challenge|result`, `duel_shared:…` (share sheet completed), `duel_open:challenge|result`, `duel_start:link|practice(_retry)`, `duel_end:link_won|link_lost|practice_…`, `duel_replay`, `duel_practice`.
- Balance is rough: against the simple computer attacker, Hold defences win about half the time; Counter and Hunt lose more often than they should.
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
