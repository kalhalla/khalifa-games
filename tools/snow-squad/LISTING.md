# CrazyGames submission: Snow Squad (draft)

Rules checked on docs.crazygames.com, 1 Jan 2027. Their portal wants loose files, not a zip. Name chosen by Khal, 1 Jan 2027. Web searches found no game called Snow Squad; the official trade mark registers have not been searched.

## Short description
Four riders, one gate, one minute. Race bots or friends down banked turns and huge jumps, then hit Big Air and the Snow Park.

## Description
Four riders leave the gate together. Pump the rollers, hold the banked turns and time your jumps. Land low and you keep your speed. Land crouched and you eat snow.

- Three race runs, up to a hard one with six-second jumps
- Big Air: spins, flips and grabs for points
- Snow Park: rails, boxes and a half pipe
- A new run every day, the same for everyone, with a table of the best times
- Medals on every run open the next one, and earn new kit. Kit is looks only
- Race three bots, or send a link and race up to three friends

## Controls
**Keyboard:** Left and Right, or A and D, to steer. Hold Space to crouch, let go to jump. In the air, Left and Right spin, W and S flip, and Space grabs. P pauses.
**Phone and tablet:** Left thumb slides to steer. Right thumb holds to crouch and lets go to jump. You can swap sides in the pause menu.

## Suggested answers
- Category: Sports or Racing. Try the tags snowboard, snow, racing, sports, 3D, multiplayer, skill.
- Devices: desktop, tablet and mobile. Orientation: both.
- Multiplayer: yes, with friends by invitation. Room size 4. It also works alone. No chat. Names typed elsewhere are filtered on the daily table.
- Outside services: our own server keeps the daily table and passes messages between players. The game works without them.
- Progress Save: "Yes, using the Data Module from the CrazyGames SDK".
- Age: suits PEGI 12. Riders fall over; no blood, no chat.
- AI tools: say yes. Code, art direction, riders and text were made with Claude (Anthropic). Add whatever makes the covers.
- SDK: included. Ads: none. Nothing is for sale.

## Files
- `dist/crazygames/index.html`: the whole game. Make it with `python3 tools/snow-squad/portal.py`, check it with `check.js`
- Covers 1920x1080, 800x1200, 800x800: in `art/`, painted with ChatGPT, recomposed and retitled by `art/art.py`
- Two silent clips of about 16 seconds, 1920x1080 and 1080x1620, filmed from the game with `film.py`. They open on the cover. Not committed; make them again with `THREE_JS=three.min.js python3 tools/snow-squad/film.py land out.mp4` (or `port`)

## Before pressing submit
1. Five people who have never seen it play it.
2. Play the uploaded build on a phone in their preview, with sound on.
3. In their QA tool, open a room and join it from a second device.
4. Finish today's run and check that the table appears.
5. Win a medal, reload, and check that it is still there.
