# Mars Wars Live: source (not published)
Two people, two bases, one field, live. Unlisted at /mars-wars-live/. A copy of Red Tonnage's rules (31 Dec 2026) for two human sides. Red Tonnage and /mars-wars-base/ are separate and must not be edited from here.

- Edit `src/`, then `node build.mjs` (dist) or `node build.mjs --site`. All files share one scope: run `node tools/names.mjs` after adding a top-level name.
- **How it connects.** Both devices run the same battle and send only orders, through `belt-relay` (600 characters a message). The battle is cut into turns of 0.1 s; a turn runs only when both players' orders for it are in. Orders are booked 0.3 s ahead, up to 0.9 s on a poor line. `17-live.js` holds this (`Lockstep`) and `carry()`, the only way an order changes the battle. `95-live.js` holds the line, invite, reload and sheets.
- **The rules must come out identical on both devices.** In files 00 to 17 use only `XM` for sin, cos, atan2 and hypot; no `Math.random`, no clock, no `**`. Only drawing and buttons may read `ME`. Raise `VERSION` in `17-live.js` with any change to rules, prices or fields.
- Every 10 s each device sends a number summing up its battle. If they differ the match stops and `live_drift` is counted.
- After a reload the device asks the other for every order so far and runs the battle again, fast.

Checks: `node tools/exact.mjs` and `bun tools/exact.mjs` must print the same. `node tools/length.mjs [n]` match length and fairness. `node tools/pair.cjs <outdir>` plays two phones in Chrome through a local relay (LAG, JITTER, SECS).

Events: live_host, live_sent, live_opened, live_join, live_joined, live_start, live_end, live_again, live_back (rejoined after a reload), live_drift.
