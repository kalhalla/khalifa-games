# Shackleton — device test plan (before outside playtesters)

30 Nov 2026, for build **v0.25.0** and later.

## Why this matters

The demo has only been played on Khal's iPhone. The scripted full run (`docs/harness/playtest/fullrun.js`) runs on a software renderer, so it proves the game logic works. It says nothing about speed, touch or browser quirks on real hardware.

The aim is to find anything that would wreck a stranger's first ten minutes before we send them the link. The plan runs over one week, and most of it uses borrowed devices.

## What is most likely to break

These are risks in this build, not in browser games generally.

| Risk | Why | Where it shows |
|---|---|---|
| Frame rate on mid and low-end phones | The sun casts shadows into a 4096 × 4096 map with soft filtering. There are 9,000 instanced rocks, three jointed robots and the pixel ratio goes up to 2. | Stutter on the crater floor, worst when looking across the floor towards the wreck |
| Running out of GPU memory | The 4096 shadow map plus textures, on older Android devices and iPhones with 3 GB of RAM or less | A black screen, the WebGL context lost, or the tab reloading itself |
| Download size | About 9 MB on first load: the page is 1.4 MB, the models and music 6.4 MB, plus three.js from the CDN | Slow first load on 4G; the loading screen stalls |
| Audio unlock | Web Audio and speech synthesis only start after a tap. iOS also obeys the silent switch. | No breathing, music or robot chirps; the Houston voice is missing |
| Speech synthesis | Voices vary by device. Some devices have none, and the harness logs `synthesis-failed`. | Houston lines are silent, though the subtitles should still show |
| Touch controls | The stick, jump, camera drag and tapping prompts. Aim mode at the ice pocket uses the stick and **has never been tried on a phone**. | The ice puzzle can't be finished; the stick catches camera drags |
| Stabiliser panel | Tap targets on a 5 × 5 grid with dials, on a small screen | Mis-taps, or targets too small to hit |
| Screen shape | Portrait and landscape, notches, the home bar | Buttons under the notch or home bar; HUD items overlapping |
| Saved progress | localStorage. Safari private windows clear it when closed, and some browsers block it. | Continue doesn't appear after a refresh |
| Sending feedback | `navigator.share` exists on phones but often not on desktop; the clipboard needs permission | SEND does nothing; COPY is blocked |

## Devices

Cover every **Tier 1** device before anyone outside tests. Cover as much of **Tier 2** as you can borrow.

| Tier | Device | Browser | Why |
|---|---|---|---|
| 1 | Khal's iPhone | Safari | Baseline; already played |
| 1 | A mid-range Android phone from the last 3 years (Pixel 7a or Galaxy A54 class) | Chrome | Most likely phone for testers; different GPU (Mali or Adreno) |
| 1 | Khal's MacBook Air | Safari, then Chrome | The main desktop target; Safari's WebGL differs from Chrome's |
| 1 | A Windows laptop with integrated graphics (Intel Iris Xe or similar) | Chrome or Edge | The typical Steam-player laptop at the low end |
| 1 | An iPad | Safari | Large touch screen, landscape; desktop-class user agent |
| 2 | A cheap or older Android phone (3–4 GB RAM, e.g. Galaxy A1x) | Chrome | Finds the memory and frame-rate floor |
| 2 | An older iPhone (11 or SE 2nd gen) | Safari | The lowest iPhone a tester is likely to have |
| 2 | Any desktop | Firefox | A different WebGL implementation |
| 2 | A desktop with a dedicated GPU and a 1440p or 4K screen | Chrome | Pixel ratio and fill rate at high resolution |
| 3 | Steam Deck (desktop mode) or Linux | Chrome | Only once a Steam build is in sight |

**Where to find them:** friends and family first. Note the model of each. If a Tier 1 device can't be found, a remote real-device service such as BrowserStack or LambdaTest (free trials) is enough to check that the game loads, the controls respond and nothing looks broken. Treat its frame rate as rough only.

## How to test one device (about 35 minutes)

Play the live link, not the preview, and don't add `?debug`. Before starting, write down the device model, the OS version, the browser and whether it's on Wi-Fi or 4G.

| # | Step | Pass if |
|---|---|---|
| 1 | Open the link from cold (clear the site's data first if it was played before) | The title appears within 20 s on Wi-Fi or 40 s on 4G |
| 2 | Tap or click to begin | The wake plays. Breathing and the alarm can be heard (check the silent switch on iPhone) |
| 3 | Move the stick or press WASD; drag to look; jump | He stands slowly and walks. The camera drag doesn't move him. Jump works. |
| 4 | Follow the distress pulse; climb the stack; free P-03 | The rings and ping lead you there. The climb can be done within about 5 tries. |
| 5 | Walk around the crater floor towards the wreck | Smooth. Note any stutter, and where it happens |
| 6 | Use the O₂ hose at the tanks | The prompt is reachable and the oxygen refills |
| 7 | Enter by the airlock | The fade and the chamber cycle play; the interior is lit, not black |
| 8 | Carry the battery, cable and plates; open the stabiliser panel | Every prompt can be tapped; the panel fits the screen; the pipes and dials can be hit |
| 9 | The brace with M-08 | The grip, valve, pin and prop prompts all work by touch |
| 10 | Leave the wreck; fit the brace to the Flyer | |
| 11 | Ice pocket: battery, rock, mirror footing, **aim mode with the stick** | The mirror and reflector turn smoothly and the beam can be put on the ice. **Main unknown.** |
| 12 | Memories ("Hands", "Cold room") | The text is readable at this screen size; the music ducks |
| 13 | Ending and the end card | The card fits; *Keep exploring* works |
| 14 | Refresh the page mid-game, after any checkpoint | **Continue** appears and puts you back at the O₂ tanks with progress kept |
| 15 | Rotate the device; switch apps and come back | No black screen; the game carries on (or Continue recovers it) |
| 16 | Tap **FEEDBACK** (or F), fill it in, press **SEND** | The share sheet opens, or the report is copied. If neither works, *SAVE AS FILE* works. |

Step 16 matters most. The report it sends already includes the device, GPU, frame rate (average and the slowest 5%), time to each beat and any stuck points. Write anything else in the "broken" box.

## Pass bar

A device passes if:

- the demo can be finished from start to end card with touch, mouse or keys alone;
- the average frame rate is **30 or more**, and the slowest 5% is **20 or more** (both are in the report);
- there's no crash, black screen or reload, or if there is one, Continue recovers it;
- all text can be read, and every button can be reached, at that screen size.

If a Tier 1 device fails only on frame rate, don't block testing. Record it. The fix is a quality setting (a 2048 shadow map, a pixel ratio of 1, fewer litter rocks), which isn't built yet.

## Recording results

One row per device. Paste each device's report into a folder (for example `playtests/devices/`), then run:

```
node docs/harness/playtest/summarise.js playtests/devices/*
```

That gives the frame-rate and timing table without copying anything by hand.

| Device | OS / browser | Network | Load (s) | FPS avg / low | Finished? | Audio | Touch issues | Other | Pass? |
|---|---|---|---|---|---|---|---|---|---|
| iPhone (Khal) | iOS / Safari | | | | | | | | |
| | | | | | | | | | |

## Order of work

1. **Day 1:** run the scripted full run against the live build after "push live", so the logic is known to be good.
2. **Days 1–3:** the Tier 1 devices. Fix anything that blocks finishing the demo.
3. **Days 3–5:** Tier 2 if available. Decide whether a low-quality setting is needed before outside testers.
4. **Day 5:** send the link to the first 5–8 outside testers, with one line of instruction: "Play until the end card, then tap FEEDBACK and SEND."
