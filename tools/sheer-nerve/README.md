# Sheer Nerve tools (not published)
- `ride.py`: simulated riders. Usage is at the top of the file.
- `rig/`: the scripts that packed the rider model into `sheer-nerve/index.html`, and its bone list. Paths inside point at the old workspace; read them as a recipe. The source model `BMX-Rider-42.glb` is Khal's and is not in this repo.
- **The live game is built by `python3 tools/sheer-nerve/race/build.py --site`** into `/sheer-nerve/` (since 1 Jan 2027 it holds the endless rides and the races). Never edit `sheer-nerve/index.html` by hand. `/sheer-nerve-race/` is a small page that forwards there. `main/` builds the old look for tests only.
- `crazygames/`: the CrazyGames build. `build.py` reads the live page, applies its patches and writes one file to `crazygames/dist/index.html` (not committed). It never writes to `sheer-nerve/`. If the live game changes under a patch, the build stops and names it.
  - `opening.js` the first ride, wording by device, portal signals; `portal.css` its styles; `three.min.js` Three.js r128, bundled.
  - `check.py` riders on the first ride, repeatable tracks, 30/60/144/165 Hz. `whole.py` riders from the lessons through planet 1.
  - Ordinary planets on this build: `PAGE=tools/sheer-nerve/crazygames/dist/index.html python3 tools/sheer-nerve/ride.py`

- `rig/rider/`: the rider since 1 Jan 2027, modelled in code. Run `build.py` (shapes), `finish.py` (Blender: thin, unwrap, skin), `paint.py` (kit), `pack.py` (writes `rider.glb` and `hero.json`), then put `hero.json` in the `const HERO = ` line of `base/index.html` and rebuild all three pages. Paths point at `/home/claude/rider`; `finish.py` also needs `rig.npz` and `bones.json` read from Khal's BMX-Rider-42.glb by `rig/ex.py`.
