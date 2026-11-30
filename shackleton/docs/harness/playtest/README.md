# Playtest kit (v0.25.0)

Four parts:

| Part | Where |
|---|---|
| Scripted full run of the demo | `fullrun.js` + `pt_lib.js` (this folder) |
| Saved progress (Continue / New game) | `index.html`, `PLAYTEST KIT` block, and `startGame` |
| Beat log, stuck detection, feedback form | `index.html`, `PLAYTEST KIT` block → `window.shackletonPlaytest` |
| Summary of testers' reports | `summarise.js` (this folder) |
| Device test plan | `../../DEVICE_TEST_PLAN.md` |

## Scripted full run

Set up the harness as in `../README.md` (local three.js, `python3 -m http.server 8765` serving `root/`), then:

```
NODE_PATH=<harness>/node_modules node fullrun.js /tmp/fullrun
```

It plays the whole demo through the game's own interaction code, so every action is the `fire()` that E or a tap would trigger. The beats are: wake, stand, free P-03, airlock in, stabiliser jobs, stabiliser panel, brace with M-08, airlock out, fit the brace to the Flyer, then the ice pocket (battery, rock, light), the Cold room memory and the end card.

After each beat it:
1. checks the game state;
2. saves a screenshot;
3. checks that the game's own beat log recorded the beat.

After each checkpoint it opens a **fresh page**, presses Continue and checks the restored state, then **plays on from there to the end card**. Exit code 1 if anything fails. A full run takes about 7 minutes; `SAVE=0` skips the resume checks and `PLAYON=0` skips the playing on.

Walking and climbing between beats are teleported; `../boulders/climb_hops.js` and `walk_test.js` cover those. `pt_lib.js` freezes the page's own `requestAnimationFrame` loop, so only `__step` moves time and runs repeat exactly. The game's `setTimeout`s (fades, objectives, the panel's win) and the memories run on the wall clock, so the run sleeps for them.

Last result: **v0.25.0, PASSED, 422 s**: all 14 beats, all 5 checkpoints restored and played on to the end.

## Saved progress

- Key `shackleton.save.v1` in localStorage: `{ v: 1, cp, build, ts, session }`.
- Five checkpoints, each saved the moment it is reached (never during a memory) and only ever forwards: `rescued`, `stabilised`, `brace`, `flyer`, `ice`.
- With a save, the title shows **Continue** / **New game** (Enter or Space = Continue, N = New game). New game deletes the save. `?fresh` ignores the save without deleting it.
- Continue skips the wake-up. He comes to seated at the O₂ tanks, as after a blackout, and each checkpoint up to the saved one is rebuilt by the game's own code: the interactable's `fire()` and the `onContact` it gives the reach, `putDown()` for parts, `_stabTasksDone` / `_wreckInteriorSolved` / `_scene5Finish` / `_scene6Check`. `quiet()` drops what they queue: speech, `setTimeout` follow-ups and the stabiliser hum. Memories already seen are marked fired, not played. A finished demo resumes in free roam.
- Not restored: robot affinity and remembered places (robot minds), L-07's spare bottle, the ice-mirror's wrong-footing history. None of these gate progress.

## Beat log and stuck detection

`window.shackletonPlaytest` is always on (it doesn't need `?debug`):

- `beats()` returns the story beats with time in play (seconds, not counting a hidden tab), the objective and the position. A beat already true when a checkpoint is restored is not logged as this session's progress.
- `events()` returns: objective, level, blackout, o2-low, o2-very-low, panel-open, panel-fault, brace-drop, stack-fall, asked (wrist-pad questions), stuck, saved, resumed, feedback-open, feedback-sent.
- **stuck**: 150 s of active play with no new beat. Memories, the opening and the ending don't count. It fires again at 300 s, 450 s and so on.
- Frame rate is sampled every 5 s.
- `report()` / `text()` return the report, and `open()` opens the form.
- Stored in `shackleton.log.v1`, keeping the last 5 sessions, so a refresh and Continue is still one report.

## Feedback form

The **✎ FEEDBACK** button sits top right during play (or press F), and **Send feedback** is on the end card. It asks for a rating out of 5 and has three text boxes plus an optional name.

**SEND** uses the phone's share sheet. Otherwise it copies the report to paste into a message. **SAVE AS FILE** downloads JSON.

There is no server. The report is readable text, with one JSON line at the end for `summarise.js`.

```
node summarise.js reports/*.txt reports/*.json > summary.md
```
