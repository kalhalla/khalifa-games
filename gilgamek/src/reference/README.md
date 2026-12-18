# Gilgamek M–34 · Gate of Uruk

This source project builds the articulated Mek, the animated battlefield and the standalone Three.js prototype. The prototype and film are two presentations of the same encounter. The first shot starts with a travelling camera and the player Mek in the valley.

## Opening the finished files

- Open **Gilgamek-Uruk.html** in a WebGL 2 browser. Everything needed to play is embedded in that file. A file previewer may block scripts. A wider landscape screen gives the clearest view.
- In **Film** use the timeline to scrub. Switch sound on with the speaker control.
- In **Pilot** move towards the selected Mek with **W** or **↑**. Strafe with **A** and **D** or move back with **S**. Hold **Space**, click the scene or use the touch controls to fire. The turret tracks the closest live opponent. Enter the 44 m firing range, keep moving to avoid incoming rounds and defeat all three units. Use **P** to pause and **R** to restart.
- In **Model** drag to orbit, scroll or pinch to zoom, then select an animation. All four clips in this view play from the embedded GLB.

## Reusing the model

**Gilgamek-M34.glb** is a 29,036-triangle rigid assembly in metres. It uses 17 meshes attached to named transforms, a single material and vertex colours. The model faces positive Z and its up axis is Y. The muzzle is a named empty transform for attaching effects. The turret, trunnion and sliding barrel are independent. The hatch is closed and the Mek is unmanned.

| Clip | Duration | Use |
| --- | --- | --- |
| Walk | 1.32 s | In-place gait. Advance the root by 3.52 m per loop. |
| Standby | 4 s | Slow scan |
| Fire | 0.96 s | Elevation and recoil. Spawn projectiles at Muzzle in the engine. |
| Patrol | 5.28 s | Four walk cycles with tracking and recoil |

The walking animation uses a two-link solution for each leg. The controls are ordinary object transforms. Preserve node names when importing to a game engine. In Blender, use Material Preview or Rendered to inspect the colours. If a custom engine material looks white, enable vertex colours as albedo.

**Gilgamek-Mars.glb** contains the whole stage, four Meks, a moving camera named Tracking_camera, and the 27-second Gate_of_Uruk clip. In Blender set the frame rate to 24 fps and the preview range to 0–648, select the imported camera, make it active and play the timeline. Hide the default cube and lights in a new Blender scene before import. Some viewers frame the entire landscape at first. The tracking camera shows the action. The sky dome is named Apricot_haze.

The portable scene uses simpler smoke, lighting and impacts. The film and browser versions add ink contours, sky shading, shadow mapping, particles, camera lens changes and sound. The three opponents share the articulated chassis, with changes to scale, livery and gun proportions.

## Build the files

Run these commands from the directory containing this README using Node.js 20 or later and npm. A pre-rendered soundtrack is included so the GLBs and HTML can be built without Python.

```sh
npm ci
mkdir -p out test
node model.mjs
node bake.mjs
node build.mjs
```

The three generated files are written under **out**. Both model generators run the Khronos glTF validator and print the results. The standalone build includes the Three.js licence.

## Editing the sequence

| File | Purpose |
| --- | --- |
| model.mjs | Procedural armoured hulls, hard-surface details, paint, nodes and binary GLB writer |
| motion.mjs | Joint motion, gait and recoil |
| battle.mjs | Camera cuts, choreography, prototype controls, combat and particle effects |
| ink.mjs | Screen-space edges, palette, atmospheric haze and light |
| world.mjs | Terrain, rock formations and settlement |
| battle.html | Browser controls and layout |
| bake.mjs and bake-code.txt | Sample the timeline and convert the stage to portable glTF |
| score.py | Original synthesised soundscape and impact cues |

## Rendering the film again

The optional movie pipeline uses Python 3, NumPy, SciPy, Playwright with Chromium, Bash and FFmpeg with libx264. Install FFmpeg separately. On a system with an existing Chromium executable, set CHROMIUM_PATH to its full path or allow Playwright to install its browser.

```sh
python3 -m pip install numpy scipy playwright
python3 -m playwright install chromium
python3 test/film.py
python3 score.py
ffmpeg -y -i test/score.wav -c:a aac -b:a 128k test/score.m4a
node build.mjs
bash encode.sh
```

The renderer writes 648 frames and the event timings used by the audio script. It resumes interrupted renders by skipping existing images. Move test/frames out of the way before rendering revised visuals. The movie is H.264 with stereo AAC audio at 1920 × 1080, 24 frames per second.

## Art reference

The visual starting point was the supplied Tankhead cover by Emerson Tung. This study uses newly constructed 3D geometry, with the tan turret, rocket box, pennant, circular badges and 34 marking adapted from that reference. The reference image is not embedded in the model.
