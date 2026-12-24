# Source of the game (since v0.26.0)

`shackleton/index.html` is now BUILT. Edit `base.html` (engine, story, puzzles) or `parts/*.js` (art), then run
`python3 shackleton/docs/src/build.py`. Direct edits to `index.html` are lost at the next build.

| Part | What |
|---|---|
| kit | Shared art kit: bevelled shapes, batching, stencils, palette |
| sky, moonmat, moon | Stars, Earth; ground and rock materials; terrain, boulders, stones |
| astronaut | Suit pieces on the rigged model |
| robotrig, robotglb | Hidden joint rig; the visible robots, built in code (no model files) |
| hull, station, flyer, crates | Ship outside, O₂ station, Flyer, crates |
| interior | Ship inside, airlock, control boards |
| props | Puzzle objects |

`BRIEF.md` is the team brief. `tools/` (split build, picture tool) and `tester/` (`test.sh <site>`, `compare.sh`) have
paths from the workspace they ran in (`/home/claude/team`): copy them there, or change the paths first.
