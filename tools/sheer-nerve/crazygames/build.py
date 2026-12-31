"""CrazyGames build of Sheer Nerve. Reads the live game and never writes to it.
  python3 tools/sheer-nerve/crazygames/build.py [out folder]     default: tools/sheer-nerve/crazygames/dist (not committed)
  --site as the out folder writes the public test copy at /sheer-nerve-portal/ (unlisted; pushing main publishes it)
Makes one index.html with Three.js inside. If the live game changes under a patch, the build stops and names the patch."""
import pathlib, re, sys
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE/'look')); import look; LIVE = HERE.parent / 'base' / 'index.html'   # the ride before the new tracks. The live page is built from the same file by ../main
OUT = HERE / 'dist' if len(sys.argv) < 2 else HERE.parents[2] / 'sheer-nerve-portal' if sys.argv[1] == '--site' else pathlib.Path(sys.argv[1])
t = LIVE.read_text()
def r(old, new, n=1):
    global t
    assert t.count(old) == n, f'patch does not fit the live game ({t.count(old)} matches): {old[:100]}'
    t = t.replace(old, new)

# ---- page: no address, no link previews, no outside files
t = re.sub(r'<meta (property="og:|name="twitter:|name="apple-)[^>]*>\n?', '', t); t = re.sub(r'<meta name="apple-[^>]*>', '', t)
r('<link rel="icon" href="icon.png"><link rel="apple-touch-icon" href="icon.png">\n', '<link rel="icon" href="data:,">\n')
r(' Free in your browser. No download.', '')
r('</style>\n</head>', (HERE/'portal.css').read_text() + '</style>\n</head>')
r('<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>', '<script>' + (HERE/'three.min.js').read_text() + '</script>')
r('<div class="how" id="how">', '<div class="how forkeys"><div><b>Lean</b><kbd>←</kbd><kbd>→</kbd></div><div><b>Jump and flip</b><kbd>Space</kbd><br>Hold, let go on white. Hold in the air to flip.</div><div><b>Speed</b><kbd>↑</kbd><kbd>↓</kbd></div></div>\n    <div class="how fortouch" id="how">')
r('<span id="hbest">khalifa.games</span>', '<span id="hbest"></span>')
r("' m' : 'khalifa.games';", "' m' : 'No best yet';")
r('<p class="go">Tap to ride again</p>', '<p class="go" id="again1">Tap to ride again</p>')
r('<button id="open" class="playing"', '<div id="teach" role="status" hidden></div>\n<button id="skip" hidden>Skip</button>\n<button id="open" class="playing"')
r('<button id="quit">Title screen</button>', '<button id="learn">Learn to ride</button><button id="quit">Title screen</button>')

# ---- its own saves, so the test copy on khalifa.games never touches the live game's bests and settings
r("'sn-best'", "'sn-cg-best'", 2); r("'sn-set'", "'sn-cg-set'", 2)

# ---- the same number must always make the same track. A random sort does not promise that, even on one browser; a real shuffle does
SORT = "const extra = ['ladder', 'slot', 'chute', 'drop'].sort(() => rnd()-.5), pool"
SHUFFLE = "const extra = ['ladder', 'slot', 'chute', 'drop']; for (let i = 3; i > 0; i--) { const j = rnd()*(i+1)|0; [extra[i], extra[j]] = [extra[j], extra[i]]; } const pool"
r(SORT, SHUFFLE)

# ---- the opening stretch, only on a first ride
r('let segs, K, SP = 1;', 'let SCHOOL = false, segs, K, SP = 1;')
r("if (planet > 1) to(130, -15, -.06); else { to(10, 0, 0); to(46, -6, -.07); }\n  mark('open', -200, s);", """if (planet > 1) to(130, -15, -.06); else if (SCHOOL) opening(); else { to(10, 0, 0); to(46, -6, -.07); }
  if (!K.school) mark('open', -200, s);""")
r("  const hard = Math.min(.3, (planet-1)*.08);", """  // The first ride: a wide lane between low rock walls with nothing to hit. Lean, then two small jumps, then the lane opens on the
  // big drop, then room to pedal. K.school is where it ends and the ordinary planet begins.
  const opening = () => {
    const lane = (a, b, w, up) => K.zones.push({ kind:'lane', a, b, w, E:w+3, L:up, R:up });
    const bend = (deg, L, g) => { heads.push([s, s+L, deg*DEG]); to(L, (m+g)/2*L, g); };
    const hopper = (h, far) => { to(16, .2, 0); to(12, h, .15); lip(); m = -.22; to(20, -3.4, -.2, 1); to(far, -.13*far, -.06); };
    to(20, -.6, -.06); bend(15, 34, -.07); bend(-15, 46, -.06); bend(0, 30, -.05); K.L1 = s;
    hopper(.9, 24); hopper(1.2, 26); K.L2 = s; const top = s;
    lane(-200, s-14, 6, 9);
    const a = s; drop(7, 44, 36, 'slope'); K.zones = K.zones.filter(z => z.kind === 'lane'); K.plan = [];
    lane(top-14, a+40, 6, 3); lane(a+40, s, 6.5, -30); const land0 = s-30;
    to(60, 3.4, .03); K.L3 = land0; to(120, -1, -.03); to(20, -1, -.07); lane(land0+30, s, 6, 5); K.school = s; K.v0 = 14; v = 22;
  };
  const hard = Math.min(.3, (planet-1)*.08);""")
r("if (wide(s) > 4.2 && !K.gaps", "if (s > (K.school||0) && wide(s) > 4.2 && !K.gaps")

# ---- the ride, while it lasts: strong steering help, soft edges, early jumps wait for the lip, no wrecks
r("thin = 1-smooth(2.6,4,w), h = Math.max(S.A/100, .4*thin);", "sch = inSchool(), thin = sch ? .5 : 1-smooth(2.6,4,w), h = sch ? 1 : Math.max(S.A/100, .4*thin, K.fade ? 1-(R.s-K.fade)/170 : 0);")   # the help fades over the 170 m after the lessons
r("- thin*.35*R.d/w)*d;\n", "- thin*.35*R.d/w)*d; if (sch) R.p = clamp(R.p, -.5, .5);\n")
r("  if (!R.air) { if (nextLip-R.s > 0 && nextLip-R.s < 6.5) {", "  if (!R.air) { if (inSchool() && nextLip-R.s > 0 && nextLip-R.s < 20) { R.wait = POP; return true; } if (nextLip-R.s > 0 && nextLip-R.s < 6.5) {")
r("    if (R.burst || !R.big && !flip && !R.spun) {", "    if (inSchool()) { const E = edge(R.s)-1; if (Math.abs(R.d) > E) { R.d = Math.sign(R.d)*E; R.p *= .5; } }\n    if (inSchool() && R.hit && (!flip || R.hit.t-R.airT < .6)) helpLand(d);\n    else if (R.burst || !R.big && !flip && !R.spun) {")
r("  if (R.burst) R.a = th;\n  else if (err > WRECK)", "  if (R.burst) R.a = th;\n  else if (inSchool()) { if (err > CLEAN) R.a = th; }\n  else if (err > WRECK)")
r("const q = R.burst ? 1 :", "const q = R.burst || inSchool() ? 1 :")
r("wall = R.s > K.cave+4 ? 5.7 : sd > 4 ? E-.5 : 99;", "soft = inSchool(), wall = R.s > K.cave+4 ? 5.7 : soft ? E-.8 : sd > 4 ? E-.5 : 99;")
r("if (R.p*Math.sign(R.d) > .62) return wreck('Into the wall');", "if (!soft && R.p*Math.sign(R.d) > .62) return wreck('Into the wall');")
r("  if (R.s >= nextLip) lipNow();\n", "  if (R.s >= nextLip) lipNow();\n  if (K.school && R.s >= K.school && !R.air) leaveSchool();\n")

# ---- first visit rides at once; after that the title screen
r("size(); show(); goHome(); $('go').disabled = false;", (HERE/'opening.js').read_text() + "\nsize(); show(); words(); if (stats.school) goHome(); else firstRide(); try { window.focus(); } catch (e) {} $('go').disabled = false;")
r("function begin() {                                 // any touch starts or restarts\n  audio();", "function begin() {                                 // any touch starts or restarts\n  audio(); if (waiting) { firstRide(); return false; }")
r("function goHome() {", "function goHome() { portal(false); $('teach').hidden = $('skip').hidden = true; waiting = false;")
r("cam.fov = 64; cam.updateProjectionMatrix(); newRun(); V.white = 1;\n", "cam.fov = 64; cam.updateProjectionMatrix(); $('dist').hidden = $('best').hidden = false; newRun(); V.white = 1; portal(true);\n")
r("  buildWorld(run.seed, run.planet); stats.runs++;", "  if (!SCHOOL) $('dist').hidden = $('best').hidden = false; waiting = false; buildWorld(run.seed, run.planet); stats.runs++;")
r("  if (open) { $('msg').style.opacity = 0;", "  portal(!open && !home); if (open) { $('msg').style.opacity = 0;")
r("const paused = !$('panel').hidden;", "const paused = !$('panel').hidden || waiting;")
r("V.white = Math.max(0,", "teach(dt); V.white = Math.max(0,")

# ---- words: keys on a keyboard, thumbs on a touch screen
r("say(S.W ? 'Left thumb rides. Right thumb is the throttle.' : 'Left thumb is the throttle. Right thumb rides.', 4);", "say(T('Arrows lean and pedal. Space jumps and flips.', S.W ? 'Left thumb rides. Right thumb is the throttle.' : 'Left thumb is the throttle. Right thumb rides.'), 4);")
r("say('Hold to flip. Let go when the nose points down the slope.', 3);", "say(T('Hold Space to flip. Let go when the nose points down the slope.', 'Hold to flip. Let go when the nose points down the slope.'), 3);")
r("say(S.W ? 'Press the right side to pedal hard. Slide down to slow.' : 'Press the left side to pedal hard. Slide down to slow.', 4);", "say(T('Up arrow pedals hard. Down arrow slows.', S.W ? 'Press the right side to pedal hard. Slide down to slow.' : 'Press the left side to pedal hard. Slide down to slow.'), 4);")
r("say('Pull down to crouch. Let go on the white strip to jump.', 3);", "say(T('Hold Space. Let go on the white strip to jump.', 'Pull down to crouch. Let go on the white strip to jump.'), 3);")
r("if (R.air && R.big && !R.burst && R.airT > .15 && !taught.flip)", "if (!inSchool() && R.air && R.big && !R.burst && R.airT > .15 && !taught.flip)")
r("if (!taught.go && R.mode", "if (!taught.go && !inSchool() && R.mode"); r("if (!taught.jump && R.mode", "if (!taught.jump && !inSchool() && R.mode")
r("slow:'Red strip: too slow. Pedal harder', fast:'Red strip: too fast. Slide the throttle down'", "slow:T('Red strip: too slow. Hold the up arrow', 'Red strip: too slow. Pedal harder'), fast:T('Red strip: too fast. Hold the down arrow', 'Red strip: too fast. Slide the throttle down')")
r("'Let go on the white to jump'", "T('Hold Space, let go on the white', 'Let go on the white to jump')", 2)

# ---- keys: Escape leaves full screen on their site, so P pauses too. Enter works wherever Space does on a card
r("if (e.code === 'Escape' && !home)", "if ((e.code === 'Escape' || e.code === 'KeyP') && !home && !e.repeat)")
r("if (home) { if (e.code === 'Space' && !e.repeat)", "if (e.code.startsWith('Arrow')) e.preventDefault(); if (home) { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat)")

# ---- the picture sits between physics steps, so 144 and 165 Hz screens are as smooth as 60. The physics is untouched
r("acc += dt; while (acc >= 1/120) { step(1/120); acc -= 1/120; }", "acc += dt; while (acc >= 1/120-1e-9) { was = [R.s, R.y, R.d, R.a, R.p, K, R.mode]; step(1/120); acc -= 1/120; }")
r("let last = 0, acc = 0, manual = false;", """let last = 0, acc = 0, manual = false, was = null;
function between(draw) {
  const n = [R.s, R.y, R.d, R.a, R.p], f = clamp(acc*120, 0, 1), ok = was && was[5] === K && was[6] === R.mode && R.mode === 'ride' && Math.abs(n[0]-was[0]) < 1;
  if (ok) { R.s = mix(was[0],n[0],f); R.y = mix(was[1],n[1],f); R.d = mix(was[2],n[2],f); R.a = mix(was[3],n[3],f); R.p = mix(was[4],n[4],f); }
  draw(); if (ok) [R.s, R.y, R.d, R.a, R.p] = n;
}""")
r("view(paused ? .016 : dt); if (home) homeCam(dt);", "between(() => view(paused ? .016 : dt)); if (home) homeCam(dt);")
r("if (home) homeCam(dt); renderer.render(scene, cam);", "if (home) homeCam(dt); if (!window.PD.blind) renderer.render(scene, cam);")
r("window.PD = {", "window.PD = { firstRide, inSchool, segs:() => segs, done:() => done, waiting:() => waiting, input:() => IN, useInput,")

t = look.apply(t)
assert 'khalifa' not in t.lower(), 'an address is still in the page'
left = set(re.findall(r'https?://[^\s"\'<>)]+', t.replace((HERE/'three.min.js').read_text(), '')))
assert left == {'https://sdk.crazygames.com/crazygames-sdk-v3.js'}, left
OUT.mkdir(parents=True, exist_ok=True); (OUT/'index.html').write_text(t); print(OUT/'index.html', len(t)//1024, 'KB')
