# Black Fedora: source

`npm i && node build.mjs` writes `/black-fedora/index.html`, one self-contained file (Three.js 0.160, the model and the fonts are embedded).

- `src/main.js` the game: orders (`goTo`, `attack`, `steal`, `panic`), the stolen car, traffic, guards and police, the four targets (`TARGET`), camera, map, touch and keys
- `src/city.js` the map: main street (x 0), second avenue (x -44), alleys, buildings made of pieces, cars, street furniture, path finding (`cells` for men, `wide` for cars)
- `src/people.js` the fedora man (from Sunset City), guns, the crowd
- `src/look.js` how every surface is painted (glass, chrome, paint, leaves, lit rooms, the cut-away), the ground shader, the film grade
- `src/boom.js` explosions and falling buildings (from Mars Wars, retuned for earth gravity)
- `src/kit.js` builder, materials, ground rings, blood. `src/sound.js` all sound and music, made in code

Addresses: `?perf` shows frame rate, draw calls and triangles. `?plan` skips the title. `?dev` exposes `window.BF` for tests.
