# Freya: working tools (not published)

The game is `freya/index.html`, one file with no build step. These scripts only test it or make its assets. Paths inside them are from the machine they were written on; adjust them.

- `bake-map.js` then `bake-map.py`: render the world from above and paint `freya/map.webp`. Run both again whenever the world's layout changes, or the map will not match.
- `label-models.mjs`: thins the original Luma and Piko GLBs (Khal's Starlake zip) and labels every vertex with what it is made of (`_KIND`), which the shaders read.
- `serve.js`: local server on port 8123, with Three.js from `node_modules`.
- `snap.js`, `view.js`, `an.js`, `talk.js`, `mapshot.js`: screenshots of places, free cameras, the skating cycle, conversations, the map.
- `soak.js`: skates at random through every area as both characters and reports errors.
- `title-art.js`: makes `title.png` and `square.png`.
