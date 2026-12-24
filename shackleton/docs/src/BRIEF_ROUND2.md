# Shackleton: team brief, round 2 (v0.27.0): friendship and finish

Read BRIEF.md first: its rules, camera, tools, art kit, traps and "Done means" still apply. This page adds to it and wins where they differ. v0.26.0 (the art round) is live; `frozen/` is that build plus empty stubs for the new parts. "Before" pictures: out_tester/all_sheet.jpg.

## Direction (Khal's words)
- Now: "continue refining the design and add more details and nuance to the astronaut / robot interactions."
- On the robots: the friendship side is "so important"; they "love" the astronaut and will do anything to protect him. Comedy companions with inner lives.
- Canon (docs/ROBOT_MINDS.md, docs/SCRIPT.md in /home/claude/khalifa-games/shackleton/docs/): they carried on after the crash "because they can't grieve". They are NOT tools, the player never commands them. Robot words: lower case, three words at most, sparse, no spoilers. Elias NEVER speaks. P-03 the practical guardian, L-07 the protector, M-08 the emotional centre.
- Tone: Pixar-level clarity in tiny movements; dry, gentle comedy; restraint. One good small gesture beats three big ones. Low gravity: slow arcs, long hangs. Never cute for its own sake while he is in danger.

## Owners this round
| Agent | Parts | Prefix |
|---|---|---|
| elias | astronaut, eliasacts | ast_, ela_ |
| robots | robotmotion, robotglb, robotrig, robotacts | rbt_, rba_ |
| bond | minds, bond | bnd_ |
| surface | sky, moonmat, moon | mn_ |
| ship | hull, station, flyer, crates, interior, props | ext_, int_, prp_ |

`props`, `eliasacts`, `robotacts`, `bond` sit together at the end of set-up. `minds` holds robotMinds, the wrist pad (ask a robot) and robotCues. base.html already calls, every frame in this order: ... clip mixer, seat, jog, landing, `updateReach`, `eliasActs.tick(dt)`, ..., wrist pad, `robotMinds.tick`, `bond.tick(dt)`, ..., `robotActs.pre(dt)` (pose the hidden joint rig), `syncRobotGlbs()` (visible robots copy it), `robotActs.post(dt)` (extra bones, eyes, props), render. `bond.candidates(out)` runs in `_gatherCandidates` outdoors just before "ask P-03". `bond.save()` goes in the saved game at each checkpoint and comes back through `bond.load(data|null)` on Continue.

## The contract between elias, robots and bond (stubs implement it already)
```
eliasActs.play(name, { target:Vector3|()=>Vector3, robot:i, hold:secs, onContact, onDone }) -> bool   // false if he can't now
eliasActs.stop()  .active (name|null)  .lookAt(target|null, weight 0..1)  .mood(name)
eliasActs.anchor('handL'|'handR'|'head'|'chest'|'knee', out?) -> world Vector3
  names: wave, kneel (stay down until stop or he moves), pat, fistbump, dustoff (brushes the robot), holdhand, thumbsup, salute, hug, nod, shrug, lean (hands on knees), sit
  moods: normal, tired, low_air, cold, warm
robotActs.play(i, name, { target, dur, with:j, onContact, onDone }) -> bool   .stop(i)  .active(i)
robotActs.look(i, target|null)   robotActs.mood(i, name)   robotActs.anchor(i,'head'|'chest'|'handL'|'handR'|'eyes', out?)
  names: nod, shake, tilt, hop, giggle, shy, salute, offerhand, fistbump, hug, peek, sit, doze, wake, dustoff (brushes him), stretch, dance, inspect (looks him up and down), flinch, cheer, shrug, highfive (robot to robot, with:j), carry (holds a small thing), give, wave, point
  moods (eyes and posture): neutral, happy, love, worried, sad, curious, sleepy, surprised, proud, focused, mischief
```
Rules for all acts: time comes from dt (never performance.now, so tests can step them); they blend in and out over 0.15 to 0.4 s and leave no residue; moving the stick, danger, story scenes (`r.scripted`, `r.pinned`, reach, carry, seat, memories, blackout, boarding) always win at once and cleanly; onContact fires at the moment of touch; onDone always fires exactly once, also on interruption (pass `true` if cut short). Hands should truly meet: each side reads the other's anchor.
Do not rename or remove anything other code reads. No new network files.

## Tests
`STAGES="move faults full" SAVE=0 /home/claude/team/tester/test.sh <you>` (about 4 minutes) must still pass before you report: 14 of 14 beats. Known harmless: 4 small same-plane pairs already listed.
To act out a gesture for a picture: `js:` play it, `js:__step(12)`, then `astro:` / `robot:` / `free:` views. Show motion as a strip of 4 to 6 moments.
Aim for 10 to 16 look calls. Report briefly.
