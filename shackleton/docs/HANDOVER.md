# Shackleton — handover (read this first)

Last updated 24 Dec 2026, at **v0.27.1**, which is live (24 Dec). **`index.html` is now built from `docs/src/`: read `docs/src/README.md` before editing.** This file supersedes the older handoff docs for **build state**. For story, use `SCRIPT.md` and `MEMORY_SPEC.md`. For systems, use the design docs in this folder.

## Where things are

- **Repo:** `kalhalla/khalifa-games`, folder `shackleton/`. The game is one file, `index.html` (about 17.5k lines). Alongside it: `lunar-terrain.js`, `o2-panel.js`, `assets/` (robots, music).
- **Live:** khalifa.games/shackleton, at **v0.27.1** since 24 Dec. Built by Cloudflare Workers Builds from `main`. Branch commits always fail the Workers check; that's normal. Only `main` matters.
- **Preview:** branch `stage1-pipeline`, built by Vercel: https://khalifa-games-git-stage1-pipeline-khalifa-sabers-projects.vercel.app/shackleton/
  **Not automatic since about 23 Nov 2026:** the Vercel project lost its GitHub link, so pushes no longer build. After each push, start a preview deployment of the branch by hand (Vercel `create_deployment`, gitSource github, ref `stage1-pipeline`). It needs Khal's Vercel login to open.
- **URL switches:**
  - `?debug`: `window.__shk(src)` evaluates inside the game closure; `window.__step(n, dt)` advances in fixed steps. Robots show their intention, state and affinity.
  - `?debug&colliders` draws the box colliders.
  - `?nominds` turns the robot minds off.
  - `?wreck2=in` starts inside the wreck.
  - `?fresh` ignores a saved run (v0.25.0): plain title, no Continue.

## Rules (Khal's)

- Push to `stage1-pipeline` only. Merge to `main` only when Khal says "push live".
- Read the file before editing. Use exact-match edits.
- After every edit, run the parse check (below).
- Bump `BUILD_VERSION` on every build.
- Never ship geometry without checking it in a render or numerically.
- Commits end with:
  ```
  Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
  Claude-Session: <session link>
  ```
- Khal's email is private.
- Music must be original, never a copy of a real score.
- UK English. Short replies; he reads on a phone.
- Exterior walking, running and jumping were approved at v0.10.7. Don't change the outdoor stride unless asked.

**Parse check:**
```
awk 'BEGIN{n=0} /^<script type="module">$/{n++} n==3' index.html | sed '1d' | sed '/^<\/script>$/,$d' > /tmp/game.js && node --check /tmp/game.js
```

## Version history (all live since 15 Nov 2026, merge `16a0ad7`)

| Version | What |
|---|---|
| v0.19.1 | KHAL hull lettering; wreck interior dressed; original music loop |
| v0.20.0 | Airlock replaces the breach (outer hatch → chamber → inner hatch) |
| v0.20.1 | Red light in unpowered rooms; life support goes white when fixed; lit boards |
| v0.21.0 | Puzzles v2: brace as a load puzzle with M-08; ice pocket as a light puzzle |
| v0.21.1–3 | M-08 lifting pose; rough ridge boulders; prop prompt fix; collision (props, head bump, robots); pickup animation |
| v0.22.0 | Robot minds, stage 1 |
| v0.22.1 | Devotion; suit O₂ warnings at 20% and 10% |
| v0.22.2 | L-07's spare O₂ bottle |
| v0.22.3 | Shadow acne fix (the flicker on the hull and robots) |
| **v0.27.2** | **Preview, waiting for Khal's "push live".** The 16 boulders crowding the Flyer are cleared (`MN_CLEARED` in `parts/moon.js`: drawing, contact shadow, collision and camera blocking go together; empty the list to bring them back). Full test passed. |
| **v0.27.1** | **Live since 24 Dec.** (1) Stick: speed is now set by zones (`ZONES` in the joystick code): a long steady walk (1.9–2.3 m/s), then jog, then a smooth climb to the run; it used to jump from 3.5 to 5 m/s in the last 2 px. Two rings on the stick mark the zones. Windows at least 721 × 600 px get a 230 px stick (79 px of travel, was 38). Phones keep the 136 px stick but get the new zones. (2) Keyboard: C switches W between jog and walk (2.0 m/s). (3) Robot footprints were still there but lost against the detailed ground; now pressed in with a normal map and laid on the slope, still one draw call. Speed check: `src/tester/stick_speeds.js`. |
| **v0.27.0** | **Live since 24 Dec (merge bc2566f).** Second agent round (`src/BRIEF_ROUND2.md`, `BOND.md`). (1) **Friendship** (`bond`): one warm prompt beside a robot, tap to do it, hold 0.45 s to ask; the verb depends on the robot, three hidden stages and what just happened; robots start moments of their own (P-03's thank-you, M-08's pebbles lined up at the O₂ station, L-07 sitting by him after a blackout) and have moments between themselves. His body only moves when the player presses. Puzzle prompts always win. Saved with the checkpoint. (2) **Gestures**: `eliasActs` (13 gestures, 5 moods, idle habits, glances) and `robotActs` (26 gestures, 11 eye expressions, start/stop/turn walking detail). (3) Ship: indoor draw calls roughly halved, triangles 1–42% lower by view; glow tape marks the way on, amber corners mark work; traces of the robots living there. (4) Moon: crater wall streaks gone, fractured boulders, skid scar, robot paths. (5) Sharper shadow edges (PCF, 90 × 45 m half-box, centred half way down in flight). (6) Fixed: M-08 stayed invisible after Continue from `flyer` or `ice`. Known: friendship earned after the last checkpoint is lost on refresh; friendship may grow too fast; stones high on the wall and rim have no collision. **Not checked: a real phone, sound, feel of tap/hold, shimmer in motion.** |
| **v0.26.0** | **Live 24 Dec (merge 9a146f8), replaced the same day by v0.27.0.** **Art round, by a team of agents** (brief: `src/BRIEF.md`). New suit, robots built in code (no GLBs), ship exterior, Flyer, interior, puzzle props, Moon surface, stars and Earth. Draw calls at the game camera about 1,000 → 190; first load 8.1 → 4.8 MB; interior triangles about 6k → 60–90k; geometry memory 16.5 → 42 MB. Fixes: footprints are 2 draw calls (was one each, up to 4,400); robot feet no longer 11–19 cm underground; brace ram no longer hangs in the sky before the wreck is entered; brace plate edge flicker; ice ridge rocks reach the ground; `=` key removed; carried brace no longer through his legs; seat at the tanks 16 cm further out so the pack clears the bottle. Fog is now near-black, 120–620 m. Tester: 14/14 beats, 5/5 saves, climb, ice, colliders unchanged. **Not checked: a real phone (frame rate, load time), sound, shimmer in motion, flying the Flyer.** Known: 4 small same-plane face pairs (L-07 front, 3 indoors); boulders crowd the Flyer; high on the z < 0 crater wall the walked height is up to 3 m off the drawn wall (old, `getGroundY` angle range). |
| **v0.25.0** | **Preview only.** Playtest kit (see `harness/playtest/README.md`). (1) Saved progress: five checkpoints in localStorage (`shackleton.save.v1`: rescued, stabilised, brace, flyer, ice); the title shows Continue / New game; Continue wakes him at the O₂ tanks and rebuilds the checkpoint through the game's own `fire()`/`onContact`/finish functions with speech and timers dropped. (2) Beat log + stuck detection: `window.shackletonPlaytest` (beats, events, fps, device); "stuck" after 150 s of active play without a new beat. (3) Feedback form: ✎ FEEDBACK button (or F) and "Send feedback" on the end card; share sheet / copy / file, no server. (4) `harness/playtest/fullrun.js`: scripted full run of the demo with save/resume checks and play-on from every checkpoint, PASSED. (5) `DEVICE_TEST_PLAN.md`. |
| **v0.24.3** | **Preview only.** All boulders tested with a walk test (`docs/harness/boulders/walk_test.js`: every reachable rock, 8 head-on and 4 glancing walks each through the real resolvers; a run counts as clipped when rock above knee height is within 20 cm of his centre). Clipped runs, v0.24.1 → v0.24.3: big floor boulders 808/3782 → 230/3781; medium 34/3074 → 4/3074; rescue stack 28/34 → 2/34; ice crystals 22/69 → 4/69; ice ridge 5/64 → 1/64; shade boulder 4/12 → 0/12. Changes: rock fields on every colliding floor boulder (medium keep their round collider too), the study rock (had no collision), the ice crystals, ridge boulders and shade boulder (wall-only). `addRockField` now uses world position. **The rescue stack's site is fixed at (−35, 5)**: the old site search counted rock-field cells, so adding fields moved the stack 40 m. Ice puzzle spots and the ridge gap still reachable (`ice_reach.js`); climb hops unchanged (`climb_hops.js`). No collision by design: the regolith chunk (carried), surface litter, boulders under ~25 cm, wall boulders outside the walking limit. |
| **v0.24.2** | **Preview only.** Boulder collision check. Measured in the harness: medium floor boulders (338, round colliders) fine; big boulders (397, rock fields) let his centre run along the outline with half his body in the rock when walking past; the rescue stack's box colliders left 15 m² of floor inside visible rock (bulge up to 0.9 m beyond the box); wall boulders have no colliders but only 4 are inside the walking limit. Fixes: `rockShoulders` (two feelers 57° either side at 0.33 m that ease him sideways; keeps 0.25–0.3 m clear, still passes without stopping) and a wall-only rock field on each stack block (`addRockField(mesh, reach, true)`; `rockTopAt(x, z, true)` skips wall-only fields for standing). Stack: 15 m² → 4 m². Climb hop windows re-tested, unchanged or better. Not checked: ice-pocket ridge boulders, the two rocks pinching P-03. |
| **v0.24.1** | **Preview only.** Rescue signposting, second pass. (1) Distress pulse: three camera-facing rings spread from P-03 every 2.6 s (`rescue.rings`), synced with the strobe, plus a two-tone ping (`_rescuePing`) panned to his side and louder when closer. (2) L-07 tells him: `rescue.tell` scripts L-07 (hurrying at 1.3 m/s) to a spot 2.8 m from the astronaut chosen by line of sight from the camera (clear of colliders, on screen, not behind anything taller than him), then the new `point` emote and "P-03." / "stuck. there.", repeated every 6.5 s until the astronaut has moved 6 m or 40 s pass. Tried and removed: swinging the chase camera to face the stack (at the tanks the camera is pinned and the astronaut filled the screen). Not tested on a phone; the ping can't be heard in the harness. |
| **v0.24.0** | **Preview only.** Rescue climb. (1) Jump height now depends on speed (`jumpVelocityFor`): 2.3 m/s standing or at a slow walk (apex about 1.5 m), ramping to the old 3.0 at the jog. (2) Stack steps lowered from 1.2 m to 0.9 m rise (top at 3.6 m) and step 3 and the top enlarged to close 0.4–0.6 m gaps; measured take-off window at a walk is about 0.9–2.5 m from the next face, and a jog works from 1.5–4.5 m. (3) P-03 moved to the top's east edge (faces the wreck and the sun), nearly upright between two small rocks, with a double-flash strobe (`rescue.strobe`). (4) Signposting: objective `RESCUE_OBJ`, a suit call-out and L-07 pointing once he stands, and a waypoint chip (`#waypoint`, `_rescueWaypoint`) that tracks P-03, then `climb 1..3`, then P-03. Not tested: the free-P-03 interaction at its new position, and a full playthrough. |
| **v0.23.5** | **Live since 17 Nov (merge 7fc1b9c).** (1) Carry pose: the reach gesture's arm-aim helper had the same name (`_aimBone`) as the seated pose's helper, which takes a direction; the later declaration won, so since v0.5.1 every reach aimed the arms along the target's world position (arms out sideways). Renamed `_reachAim`. Deck plates are now carried level, long side across, hands on the near edge (`carry.flat`, `carry.grip`, `carry.yawOff` in `updateCarry`). (2) Door-frame shimmer: bulkhead posts were added twice and their faces were coplanar with the bulkhead's cut edge; airlock frames likewise. Posts now stand 2–3 cm proud. (3) Flight deck collision: the big boards (flight, life support) get a plinth and a collider; the slot behind the radio console is filled. Found, not changed: the stabiliser housing in life support has no collider. |
| **v0.23.4** | **Live since 16 Nov.** (1) Collision pass: the starship hull and nose are box colliders (`hullColliders`, tag `'hull'`, x 6.6–44.6, stepped to the nose profile; disabled while `airlockLock`/`airlockDrive` so the hatch walk works). O₂ tanks box (`'o2tanks'`), station crates (`'stationCrates'`), Flyer body box (`flyerBodyCollider`, walking only, hx 2.0 so the brace mount stays reachable). Walk-in tests stop him at surface + 0.35 m on every face. (2) Slow rise from the seat at the tanks (`seatRise`): 1.1 s holding still whatever the stick does, then speed ramps in over 0.8 s. (3) Boulder contact shadows: dark ring decals (`boulderContacts`, one InstancedMesh, +0.1 m because the ground mesh sits up to ~4 cm above the analytic height) and a base-darkening band on floor boulders (`boulderFloorMat`). The pale sliver is shadow-map resolution at the contact; deeper burial wouldn't fix it. |
| **v0.23.3** | **Live since 16 Nov.** Shadow contact gap ("gap at the bottom of the boulders", from v0.22.3's acne fix): sun shadow depth range 0.5–600 → 20–420, bias −0.0004 → −0.00003, normalBias 0.03 → 0.01. Contact gap ~30 cm → ~4 cm. Khal to check on his phone that the hull/robot flicker hasn't come back. |
| **v0.23.2** | **Live since 16 Nov.** Bug fix: the robot GLB was fitted to the procedural robot's box *including sprites*; with `?debug` the mind label (y 1.9) made robots ~2 m. Only `?debug` was affected (so every harness render and trailers v1–v3), not normal play. Now measured from meshes only: robots ~1.15–1.2 m. |
| **v0.23.1** | **Live since 16 Nov.** Wreck interior: ambient 0.55 → 0.32, room lights × `WL_LIGHT_K` (0.5), wall lamps with additive light pools (no extra real lights), dark haze in the wreck (fog swapped on entry/exit), large hull plates instead of the tile grid, softer grating, ribs and stringers |
| **v0.23.0** | **Live since 16 Nov.** Robot minds stage 2: sight, investigate, inspect the Flyer, remembered places, affinity from helping. See `ROBOT_MINDS.md` |

## Key systems and where they live in `index.html`

- **Music:** `updateMusic()`; `assets/music/shackleton_theme.mp3` (128 s loop, level 0.30, ×0.7 in the wreck, silent in memories and the demo end).
- **Airlock:** `airlockCycle` IIFE. Globals `airlockLock`, `airlockDrive`, `aimLock`, `puzzleHintFns`. Camera override `camFor`.
- **Wreck lighting and boards:** `wreckBoards` IIFE; `wreckLevel.lsLight`.
- **Brace puzzle:** `braceV2` IIFE. See `PUZZLES_V2.md`.
- **Ice pocket puzzle:** `iceV2` IIFE. See `PUZZLES_V2.md`.
- **Collision:** `boxResolvePlayer` (head bump, grounded-only step-up, adds `BOX_PLAYER_R` 0.35), `robotResolvePlayer` (radius 0.42), `wreckPropColliders` (tag `'wreckProps'`). Exterior: `hullColliders`, `flyerBodyCollider`, `'o2tanks'`, `'stationCrates'` (v0.23.4). Robots don't use the player's box colliders yet.
- **Pickup pose:** `_pickupPose`, `reach.crouch`.
- **Robot minds:** `robotMinds` IIFE after `ROBOT_NAMES`. See `ROBOT_MINDS.md`.
- **O₂ warnings:** `_o2Warnings(dt)`, `#o2-warn`, `#o2-edge`.
- **Shadows:** about line 796. Sun bias −0.00003, normalBias 0.01, depth range 20–420 (v0.23.3). Sun at 17° (`SUN_ELEV_DEG`), PCFSoft, 4096 map, follows him ±90 m.
- **Robot indices:** `robots[0]` = P-03 (blue), `[1]` = L-07 (yellow), `[2]` = M-08 (red).

## Test harness (rebuild in a new sandbox)

The sandbox can't reach CDNs, so use a local harness:
- `npm i three@0.187.0 puppeteer-core`.
- Copy `shackleton/` and the root `assets/` into a `root/` folder. Rewrite the import-map URLs to a local copy of `three/build` and `examples/jsm`.
- Serve with `python3 -m http.server`.
- Drive headless Chrome with `--use-gl=swiftshader --enable-unsafe-swiftshader`.
- Load `?debug`. Wait for loading to finish before pressing Enter. Run the opening with `__step(1300)`, then teleport, act and screenshot.
- Swiftshader runs at 2–4 fps; use `__step` for anything timed. Set `keys['w']`, not `input.forward`.
- Headless Chrome never decodes audio.
- The stabiliser uses a real-time 900 ms `setTimeout`, so wait 4 s after the drops.
- Regression scripts used: full chain, wrong-then-right brace, ice puzzle by prompts, rescue, O₂ warnings, bottle, minds, collision. They lived in `/tmp` and are lost with the sandbox; rewrite from the puzzle docs.
- **Since 15 Nov the filming harness is saved in `shackleton/docs/harness/`** (film.js, shot setups, captions, edit and cue scripts; see its README). Its setups run the page on a virtual clock: robot sway, gait flag, cue timers and wreck lights read `performance.now()`, so filming on the wall clock (2–4 s per frame) made the robots look like they vibrate.

## Open, in rough order

0. **Playtest readiness (17 Nov; updated 30 Nov):** of the five blockers, four are done in v0.25.0: the scripted full run (`harness/playtest/fullrun.js`), saved progress, feedback capture + beat log, and the device plan (`DEVICE_TEST_PLAN.md`; the device checks themselves still need doing on real hardware). The fifth was wrong: the landing marker has existed since v0.15.2 (`landMark`, `updateLandMark`) and v0.24.0 enlarged the stack steps. Note: item 5 below is out of date; the demo ending (`updateDemoEnd`, `#demo-end`) is built.

1. **Khal:** test v0.23.5 on the preview (carry a deck plate, door frames, flight console), then "push live". Also on live v0.23.4: shadows meet feet and boulders, no hull flicker (aim mode on the stick, the robot tones, music, airlock sounds, the wrist pad, frame rate with the extra lights).
2. ~~Trailer re-shoot at 1080p.~~ **Done 15 Nov (trailer v2):** 28.5 s, 1920×1080, 30 fps, H.264 + AAC, 8.7 Mbps. Robots run free; the breach is replaced by the airlock (outside, then the chamber) and the life-support power-up. Order: wake → L-07 → wreck → walk with robots → M-08 → airlock out → chamber → power-up → radio → ice → Earth → "...Elias?" → title. Sent to Khal, not in the repo (31 MB). Vibration cause: the wall clock in the harness (fixed), plus a real one: robot stride rate scales linearly with speed, so at the escort jog (1.3 m/s) the body bobs ~8.5 Hz. Offered to Khal as a gait fix; not changed.
2b. **Trailer v3 (15 Nov):** 28.5 s, 1080p. Robots were filmed ~1.7× too big in v1–v3 because of the `?debug` fit bug fixed in v0.23.2. Measure robot size by rendered pixels (side-on orthographic), never Box3. Adds quick puzzle cuts (stabiliser panel, brace lift with M-08, rescue jump) under "REBUILD A WAY HOME.", the ice beam ("FIND WATER.") and the relit interior. Shots: `docs/harness/tr/shots*3.json`, edit `edit3.py`.
2c. **Trailer v4 (16 Nov), the story cut:** 47.6 s, 1080p, robots at true size. Radio static ("…Shackleton… Elias? …respond…") → YOU WAKE ON THE MOON → YOUR SHIP CAME DOWN HARD → YOU DON'T REMEMBER WHO YOU ARE → THREE ROBOTS KEPT YOU ALIVE → airlock and power → memory flash (M01 lines) / PIECES COME BACK → broken Flyer + Michel M04 ("Do not attempt launch…") / THE FLYER IS YOUR WAY HOME. IT'S BROKEN. → puzzle cuts / REBUILD IT, PIECE BY PIECE → Earth + "If you can hear me… key your mic." → WHO ARE YOU? / WHY ARE YOU HERE? / HOW DO YOU GET HOME? → title. New 49 s cue (`trailer_v4_cue_compose.py`, audio starts 0.8 s in). Files: `edit4.py`, `render4.sh`, `tr/shots*4.json`, `cap4/`.
3. ~~Robot minds, stage 2~~ **Built in v0.23.0 on the preview** (15 Nov). Khal to try it, then "push live". Next: stage 3 (robot-to-robot moments, job-site props).
4. Tune the bottle (15% vs 10%) after Khal plays it.
5. The demo ending (ice memory, then Michel's cut-off warning, then a "3 parts missing" card with the wishlist prompt). Decided 13 Nov, not built.
6. Older items: knee joints, close-up brace panel, sound pass, a spectacle beat, Mixamo clips.
7. **Khal:** Steamworks account and fee, the name check, Next Fest registration (February Next Fest closes 10 Jan 2027). See `STEAM_PAGE.md`.

## Docs in this folder

| File | What |
|---|---|
| `HANDOVER.md` | This file |
| `SCRIPT.md` | Full story script (canon) |
| `MEMORY_SPEC.md`, `memory_fragments.js` | Memory fragment system and data |
| `ROBOT_MINDS.md` | Robot AI design and build status |
| `PUZZLES_V2.md` | Brace and ice pocket puzzles |
| `RADIO_PLAN.md` | Helmet radio and wrist-pad questions |
| `WRECK_PLAN.md` | Wreck interior plan and room order |
| `STEAM_PAGE.md` | Steam store kit |
| `DEVICE_TEST_PLAN.md` | Device test plan before outside playtesters (v0.25.0) |
| `harness/playtest/` | Scripted full run, page helpers, report summariser (v0.25.0) |

The same docs, plus the older day-by-day handoff notes (12–14 Nov), are kept in the claude.ai project "Shackleton - Luner settlement game". This folder is excluded from the live site by `.assetsignore`, so the script isn't public.
