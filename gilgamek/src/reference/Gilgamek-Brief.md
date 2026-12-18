# Gilgamek — Uruk Arena

## Brief for Claude Code

Recreate a playable Three.js game about a walking tank defending Uruk on Mars. The hero is **Gilgamek**. He should look like a squat, heavily armoured manga war machine and move with enough weight that every footfall and cannon shot matters. The player should be able to fight alongside a friend, challenge that friend to a duel, or join a four-player team battle.

If you have the accompanying project, first run and inspect it. Treat the existing game as the working baseline. Build from the editable source and check the result against the reference. Preserve the original art and the three play modes. If you only have this brief, follow the reconstruction sequence below.

## How the idea evolved

The starting point was the Sumerian stories of Gilgamesh, transposed to Mars. Early discussions explored the battered industrial robots of *2000 AD* and the *ABC Warriors*, particularly Hammerstein. The hero was initially called Gilgamesh MEK. The final spelling is **Gilgamek**.

The important silhouette changes were to make him shorter, squarer, wider and chunkier. The early weapon-arm idea used oversized grenade launchers. The visual direction then moved towards manga, using the supplied cover of Emerson Tung’s *TANKHEAD* as a reference. The resulting M–34 became the preferred design. It has a complete tank turret for a head, a long main gun and a shoulder rocket pod. Keep the armoured mechanical arms and claws found on the actual M–34. The grenade-launcher concept belongs to the earlier exploration.

The original **Gate of Uruk** prototype showed the Mek walking through a Martian landscape, exchanging projectiles with three other Meks. It includes a 27-second cinematic, solo piloting and a model viewer. The next request was to turn this experience into a multiplayer game. **Uruk Arena** is the working title for that version.

## What the player asked for

| Mode | Players | Objective |
| --- | --- | --- |
| Co-op | Two humans together | Fight computer-controlled enemy Meks. |
| Duel | Two humans against each other | Play a one-on-one competitive battle. |
| Squad battle | Four humans in two pairs | Play two against two, with a shared result for each pair. |

Keep these modes distinct and immediately selectable. The player asked for Three.js, an articulated GLB and actual projectiles in a Martian environment. The specific rules, controls, team names, networking and values below are decisions made for this playable prototype. They can be tuned.

## The appearance to preserve

- **Gilgamek M–34** wears sun-bleached ochre and sand armour over dark articulated joints. Preserve the off-white markings, red details, turquoise optics, numbered shin guards, circular shoulder insignia, little pennant and independently rotating turret. Give the cannon a clear recoil stroke. The gait should show bending knees and planted feet.
- **Mars** has burnt-orange ground, dark volcanic scree, wind-scoured mesas, pink dust haze and a low apricot sky. Put stepped ziggurats, industrial gantries and marker poles along the distant skyline. Use hard bands of light, fine dark ink contours, contact shadows, subtle grain and dust. Keep the action readable against the terrain.
- **Presentation** uses a full-screen battlefield. The menu has a large cream, forward-slanted GILGAMEK wordmark, an URUK ARENA subtitle, three mode buttons and a vermilion Deploy button. Gilgamek stands on the right, with a smaller second Mek behind him. Use the bundled Barlow Condensed and DM Sans fonts. In combat, pull back to a shared elevated oblique camera that follows the group without cropping a pilot.
- Use the supplied game asset and our own insignia. The comics and book cover explain the design history. The reference game shows the intended result.

## Rules in the working build

**Co-op.** P1 Gilgamek and P2 Enkidu defend Uruk. Each wave gives them 95 seconds and fresh armour. The Outriders sends two light Meks. Copper Guard sends two light Meks and a guard. The Bull of Heaven sends two guards and an oversized boss. The boss marks the ground for 1.78 seconds before mortars land. Leave the red circles or time a dash. Stay within about six metres of a disabled ally for 1.8 seconds to revive them with 64 armour. Lose if both pilots fall or a wave times out.

**Duel and squad battle.** A round lasts up to 70 seconds. Destroy the other side or lead on combined surviving armour when time expires. A draw gives neither side a point. First to two round wins takes the match. In squads, Dawn is P1 Gilgamek and P2 Enkidu. Ember is P3 Humbaba and P4 Ishtar. Friendly fire is off.

**Combat.** Start with 120 armour. Move freely while the turret tracks a nearby opponent with a clear firing line. Hold fire to launch visible shells. A standard hit removes 21 armour. The firing interval is 0.944 seconds and projectile speed is 30.7 m/s. Breakable cover absorbs three direct player hits. A central repair pack restores up to 34 armour. Dash in the movement direction with brief protection and a 3.28-second recharge. Display a separate health bar and dash meter, team score, round timer, impact feedback and an end screen with per-pilot results.

## Controls

| Pilot | Move | Fire | Dash |
| --- | --- | --- | --- |
| P1 | WASD | Space | Left Shift |
| P2 | Arrow keys | Enter | Right Shift |
| P3 | IJKL | O | U |
| P4 | TFGH | R | Y |

Use the left stick or D-pad on a standard gamepad, A or RT to fire and B or LT to dash. Touch uses a numbered joystick, fire button and lightning button. Esc or P pauses on the host. The Pilots menu can fill spare seats with computer pilots. Some keyboards miss simultaneous presses, so controllers or separate devices work better for four humans.

## Reproduce the project

From the unzipped folder, open `dist/index.html` to play immediately. It embeds the model, fonts and Three.js. To rebuild, use Node.js 18 or later with npm in the project root.

```sh
npm ci
npm run build
npm test
npm run model
```

`npm run model` regenerates the M–34 and validates it in `generated/`. It leaves the bundled asset untouched. Compare the files before replacing the original. `npm run build` writes `dist/index.html`. Edit the modules and templates in `src/`.

For separate devices on one trusted home network, run `node host.mjs` on one computer. The host opens its local address, chooses a mode and shares the guest address shown under Room. Each guest opens that full address, including the six-digit path, in a browser. The host starts the match. A guest can use WASD or arrows, Space or Enter, either Shift, gamepad or touch. Stop the server with Ctrl+C. No public matchmaking, outside relay or persistent accounts are included.

## Source map

| File | Purpose |
| --- | --- |
| `reference/Gilgamek-Uruk.html` | Original self-contained film, pilot mode and model viewer. Use for visual comparison. |
| `assets/M34.glb` | The exact hero from the original prototype. |
| `tools/model.mjs`, `src/motion.mjs` | Procedural geometry, rigid joint hierarchy, two-link leg motion and four GLB clips. |
| `src/sim.mjs` | Shared fixed-step simulation, teams, AI, line of sight, shots, collisions, cover, revivals, mortars and round transitions. |
| `src/view.mjs`, `src/world.mjs`, `src/ink.mjs` | Three.js camera, animated rigs, terrain, effects, lighting and ink pass. |
| `src/soft.mjs`, `src/raster.mjs` | Software rendering path using the same articulated model on browsers without WebGL 2. |
| `src/main.mjs`, `src/input.mjs`, `src/hud.mjs`, `src/sound.mjs` | Menu flow, device assignment, input polling, combat displays, audio and results. |
| `src/main.html`, `src/style.css`, `build.mjs` | Responsive game shell, typography and single-file build. |
| `host.mjs`, `src/net.mjs` | Authoritative Node host and LAN clients. Guests submit inputs and receive state snapshots. |
| `qa/` | Simulation tests, four-client loopback tests and scene-graph framing checks. |

## Reconstructing from scratch

1. Start with the reference model. If only the old HTML survives, extract the base64 string assigned to `window.GLB` and decode it as `assets/M34.glb`. A text brief alone cannot reproduce its exact geometry.
2. Use Three.js 0.160.1 with GLTFLoader. The M–34 has 29,036 triangles, 17 rigid meshes, one material and vertex colours. It faces +Z, with Y up and metres as units. Preserve `Hips`, `Carapace`, `Turret`, `Trunnion`, `Recoil`, `Muzzle` and the left and right leg chains. The GLB clips are Walk (1.32 s), Standby (4 s), Fire (0.96 s) and Patrol (5.28 s). Advance the root 3.52 m per complete walk cycle at model scale. During combat, drive the joints procedurally so the turret can track independently.
3. Build a 47 × 26.4 m fighting area. Start the teams at opposite ends. Implement one 60 Hz simulation shared by local play and the host. Keep rendering separate. Sweep the shell through the barrel’s reach so a nearby enemy or crate cannot be skipped.
4. Implement the duel first. Then add team ownership, four independent input slots, NPC targeting, waves and revivals. Route every controller through the same movement, fire and dash commands.
5. Add local-network play with a host-owned match clock, validated seat ownership, roughly 20 state broadcasts per second, interpolation on clients and automatic computer cover for dropped guests. Pause if the host disconnects. Keep shared-screen play fully usable offline.
6. Confirm each mode ends, restarts and returns to the menu. Check two simultaneous attacks, friendly-fire protection, a successful revival, a missed mortar, two round wins, a guest reconnect, and four simultaneous inputs. Test the real GPU path and physical controllers on target devices before a release.

The starting point is a short, playable arena game. A story campaign, progression system, public online lobbies and more weapons were not agreed features.
