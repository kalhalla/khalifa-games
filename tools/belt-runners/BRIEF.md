# Belt Runners: team brief (24 Dec 2026)
A 3D browser game: drill a giant diamond out of an asteroid in almost no gravity, harpoon it, and haul it into your ship. Solo with two bots, or 2 to 3 player co-op. Vanilla JS, Three.js r128, one HTML file. Target: a complete demo ready to submit to CrazyGames (desktop landscape AND phone portrait, one thumb).

## Direction (Khal's words)
- Wants now: "a new game mechanic where you have to drill the diamond out of the asteroid before you can then harpoon it and tow it"; "a complete playable demo with several levels ready for publishing to CrazyGames"; "make the whole game feel more 3D".
- Likes: random collisions that send astronauts flying; rocks that split; things that look solid; direct, uncluttered screens. Rhythm in writing. UK English everywhere.
- Rejected: flat or boxy looks; over-engineering; scope creep; long intros.
- References are for qualities. Never copy a character, logo, drawing or tune. PEGI 12: no gore, no swearing.
- What sank his last CrazyGames launch: 4 minutes average play (they want 10+), few returning players. So: progression, reasons for one more run, variety.

## The run (settled; do not change the core feel)
Fly to glowing seams and push into the rock to drill; it bucks sideways. All seams cracked: the diamond bursts out. Tap to harpoon, fly away to haul, ship clamps it. Bots drill slowly and can hold the diamond but not shift it alone: an idle player should almost never win.

## The camera
Low chase view behind the haul facing the ship; while drilling it swings round to the side, close on the rock face. Portrait 390x844 and landscape 800x450 to 1920x1080. Silhouettes and lit sides matter; fine texture does not. Never put anything opaque between the camera and the play layer (y about -1 to 3, within 45 units of the centre), unless it IS a gameplay object.

## World facts
Play is a flat XZ plane inside group W. Asteroid: centre 0,0, radius RR=6. Ship at (0,-LV.sd). Diamond starts at z about -6, radius LV.r, mass LV.m. LOST=40: beyond that things drift away. Clock t (seconds), step(dt) at fixed 1/60 on the host only, sync(dt) every frame for everyone. Players: players[i].pos/.vel {x,z}, .m=1, .r=0.6; players[0] is you unless you are a co-op guest: use ME(). D is the diamond (D.lock = still buried). SH is the ship.

## Your copy and your files
You work in YOUR OWN folder (given in your task), a full private copy. You own only the files named in your task, inside src/. Edit nothing else in src/. Don't commit, push, or touch /home/claude/khalifa-games. If you need a change in another file, work round it and put the exact change in your report.
Read the core files you rely on (src/50, 70, 80, 90) before you write.

## Tools (run inside your folder)
- python3 build.py : build and check. Always first.
- node shots.js name "level@seconds,..." [w h] : pictures from the real game camera, bots playing. Level numbers from 1. Prints draw calls, triangles.
- node play.js runs levels|all|daily [people] [upgrades 0-5] : win rates for idle, casual and good stand-in players.
- node ui.js name "<js to run in the game>" "w,h;w,h" ['save json'] : menu pictures at real sizes; flags text under 11px, small buttons, overflow.
- node coop.js level : three-player co-op through a local relay.
Only one browser runs at a time across the team (automatic queue), so ask for many views in one call and never leave one running. READ the PNGs and judge them honestly.

## Building blocks and traps
- All parts share ONE function scope: prefix every new top-level name with your prefix. build.py rejects duplicates.
- Plain ES5 style (var, function), like the rest. No new downloads or libraries: everything is made in code.
- Materials: use envMap:ENV for metal; MeshBasicMaterial for lit things; mkGlow(colour,size,opacity) for glows; instancing for repeats. Tone mapping is ACES: colours wash out, so go deeper than you think, or toneMapped:false. The fog is blue haze.
- Use rnd() for randomness, never in anything that must match between co-op players. Dispose geometry you replace per level. Never change the NUMBER of lights during play (it recompiles every shader).
- emit(x,y,z,vx,vy,vz,life,r,g,b), burst(x,y,z,n,speed,life,r,g,b), doFx(k,x,y,z), tellP(p,text,shake,slow), toast(text,secs), sfx(name,x,z).
- Honour CALM (reduced motion).

## Budget
The base draws about 115 calls and 46,000 triangles. Whole-game ceiling (since v5.1, counting shadows and the glow passes): 170 calls, 160,000 triangles, build under 1.5 MB unzipped. Your allowance is in your task.

## Done means
It builds with no errors and play.js still passes. Report, in under 350 words: what you made; cost before and after; your two best picture paths; what is still not good enough; what you couldn't check (you cannot hear, feel or hold a phone); exact changes needed in files you don't own. Ship at 80%.
