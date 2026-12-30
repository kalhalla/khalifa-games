# Sheer Nerve tools (not published)
- `ride.py`: simulated riders. Usage is at the top of the file.
- `rig/`: the scripts that packed the rider model into `sheer-nerve/index.html`, and its bone list. Paths inside point at the old workspace; read them as a recipe. The source model `BMX-Rider-42.glb` is Khal's and is not in this repo.
- The game itself is edited directly in `sheer-nerve/index.html`.
- `crazygames/`: the CrazyGames build. `build.py` reads the live page, applies its patches and writes one file to `crazygames/dist/index.html` (not committed). It never writes to `sheer-nerve/`. If the live game changes under a patch, the build stops and names it.
  - `opening.js` the first ride, wording by device, portal signals; `portal.css` its styles; `three.min.js` Three.js r128, bundled.
  - `check.py` riders on the first ride, repeatable tracks, 30/60/144/165 Hz. `whole.py` riders from the lessons through planet 1.
  - Ordinary planets on this build: `PAGE=tools/sheer-nerve/crazygames/dist/index.html python3 tools/sheer-nerve/ride.py`
