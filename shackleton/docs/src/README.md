# Source of the game (since v0.26.0)

`shackleton/index.html` is now BUILT. Edit `base.html` (engine, story, puzzles) or `parts/*.js` (art), then run
`python3 shackleton/docs/src/build.py`. Direct edits to `index.html` are lost at the next build.

| Part | What |
|---|---|
| kit | Shared art kit: bevelled shapes, batching, stencils, palette |
| sky, moonmat, moon | Stars, Earth; ground and rock materials; terrain, boulders, stones |
| astronaut | Suit pieces on the rigged model |
| robotrig, robotglb | Hidden joint rig; the visible robots, built in code (no model files) |
| eliasacts, robotacts | Gestures, moods and idle life for Elias and the three robots (v0.27.0) |
| robotmotion, minds | How the robots walk; their minds, radio and wrist pad |
| bond | Friendship: the warm prompt, moments they start, moments between robots. Design: `../BOND.md`. `?nobond` turns it off |
| hull, station, flyer, crates | Ship outside, O₂ station, Flyer, crates |
| interior | Ship inside, airlock, control boards |
| props | Puzzle objects |

`BRIEF.md` is the team brief. `tools/` (split build, picture tool) and `tester/` (`test.sh <site>`, `compare.sh`) have
paths from the workspace they ran in (`/home/claude/team`): copy them there, or change the paths first.

## Gesture tests (v0.27.0)
`tester/` has two more stages, ACTS and BOND. Many ACTS lines read FAIL on a healthy build: the "not back at rest"
measure counts idle glances and weight shifts as residue. Read these instead: joint jumps over about 50 degrees a frame,
"kept playing", "onDone", anchors, warnings. `tools/look_open.js` pictures the opening; `__step()` does not redraw, so call
`frame(1/30)` before any screenshot. `BRIEF_ROUND2.md` holds the gesture contract the parts share.
