# Venice Cat (working title): source

The playable game is `../index.html`, one self-contained file. It is built from the files here. Nothing in this folder is published to the site.

- `engine.src.html` : the whole engine (rendering, the cat, people, props, triggers, the bot). Has two placeholders, `/*CAT_MODEL*/` and `/*LEVELS*/`.
- `levels/NN_id.js` : one file per district, in play order. `levels/zz_test.js` is a scratch district that exercises most features; it is not built into the game.
- `model/cat_model.js` : the cat mesh, skin weights and texture, baked from the Meshy model. `model/bake.py` is the script that made it (see `claude/VENICE_CAT_MODEL_PIPELINE.md` in the GameLab project).
- `LEVEL_API.md` : how to write a district. Read this first.
- `build.py` : assembles `../index.html`.
- `test.mjs`, `try.sh` : play each district's `solution` with the in-game bot in a headless browser.

## Build
```
python3 build.py
```

## Test
```
npm install            # once: playwright-core and three
python3 build.py && node test.mjs all
./try.sh levels/03_gondole.js --view=2,-1     # one district, with screenshots in .tmp/
```
The test needs Chrome or Chromium; set `CHROME=/path/to/chrome` if it is not at `/usr/bin/google-chrome`. A district is done only when the bot prints `SOLVED`. The bot proves a district can be finished. It does not prove it is fun.

## Handy URLs
`?all` unlocks every district. `?level=3` or `?level=gondole` starts at one. `?test` shows frame rate, cat position and character states.
