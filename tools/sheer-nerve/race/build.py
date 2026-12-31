"""Sheer Nerve with races for up to four, joined by invitation. Starts from the CrazyGames build (../crazygames) and adds this folder.
  python3 tools/sheer-nerve/race/build.py            tools/sheer-nerve/race/dist (not committed)
  python3 tools/sheer-nerve/race/build.py --site     /sheer-nerve-race/ (unlisted; pushing main publishes it)
Neither /sheer-nerve/ nor /sheer-nerve-portal/ is written. It stops and names the patch if the base has changed under it."""
import pathlib, subprocess, sys, tempfile
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[2]; site = '--site' in sys.argv; OUT = ROOT/'sheer-nerve-race' if site else HERE/'dist'
tmp = pathlib.Path(tempfile.mkdtemp()); subprocess.run([sys.executable, str(HERE.parent/'crazygames'/'build.py'), str(tmp)], check=True, stdout=subprocess.DEVNULL); t = (tmp/'index.html').read_text()
def r(old, new, n=1):
    global t
    assert t.count(old) == n, f'race: {t.count(old)} matches for: {old[:100]}'
    t = t.replace(old, new)
W = 'https://khalifa.games/sheer-nerve-race/'
r('<link rel="icon" href="data:,">\n', f'<meta name="robots" content="noindex">\n<meta property="og:type" content="website"><meta property="og:title" content="Race me in Sheer Nerve"><meta property="og:description" content="Up to four riders, three races, one winner. Tap to join. Nothing to download.">\n<meta property="og:url" content="{W}"><meta property="og:image" content="{W}title.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">\n<link rel="icon" href="icon.png"><link rel="apple-touch-icon" href="icon.png">\n')
r('</style>\n</head>', (HERE/'race.css').read_text()+'</style>\n</head>'); r('<div id="panel" hidden>', (HERE/'race.html').read_text()+'<div id="panel" hidden>')
r('<button id="go" disabled>Loading</button>', '<button id="go" disabled>Loading</button><div class="pair"><button id="friends">Race friends<small>Up to four, by link</small></button><button id="practice">Race bots<small>Same tracks, for practice</small></button></div>')
t = t.replace("'sn-cg-best'", "'sn-race-best'").replace("'sn-cg-set'", "'sn-race-set'")          # its own saves
# ---- hooks into the ride. Every one does nothing unless a race is on
r("size(); show(); words(); if (stats.school) goHome(); else firstRide();", (HERE/'race.js').read_text()+"\nsize(); show(); words(); goHome(); $('friends').hidden = !CANNET; if (CANNET && okCode(INVITED)) toLobby(true);")
r("function start() {\n  if (!home) return; ", "function start() {\n  if (!home || !$('lobby').hidden) return; if (!stats.school) { audio(); firstRide(); return; } ")
r("LK = setLook(planet)", "LK = setLook(RC.look || planet)")
r("  R.t += d; R.squash *= Math.exp(-7*d);", "  R.t += d; R.squash *= Math.exp(-7*d); if (RC.on && !RC.sim) { raceStep(d); if (R.mode !== 'ride') return; }")
r("if (keys) want = keys;", "if (keys) want = keys; if (RC.auto) want = RC.auto.st;"); r("if (keyGo) gas = keyGo;", "if (keyGo) gas = keyGo; if (RC.auto) gas = RC.auto.go;")
r("let acc = accel(R.v, th, tuck, R.st, R.go);", "let acc = accel(R.v, th, tuck, R.st, R.go) + (RC.on && !RC.sim ? RC.done ? -20 : RC.draft : 0);")
r("R.v = clamp(R.v + acc*d, 4, 42);", "R.v = clamp(R.v + acc*d, RC.done && !RC.sim ? 0 : 4, 42);")
r("function over(why) {", "function over(why) {\n  if (RC.on) return fell(why);")
r("function wreck(why, off, post) { if (R.mode !== 'ride') return;", "function wreck(why, off, post) { if (R.mode !== 'ride') return; if (RC.sim) { R.mode = 'dead'; return; }")
r("  if (R.mode === 'wreck') { if (R.modeT < .45) return false; newRun(); }", "  if (RC.on) return R.mode === 'ride' && !RC.done; if (R.mode === 'wreck') { if (R.modeT < .45) return false; newRun(); }")
r("const hud = () => {", "const hud = () => { if (RC.on) return raceHud();")
r("const paused = !$('panel').hidden || waiting;", "const paused = (!$('panel').hidden || waiting) && (!RC.on || RC.solo); if (RC.on) raceTick(dt);")
r("  if (X.on) crashDraw(dt); else { const rock", "  drawOthers(dt); if (X.on) crashDraw(dt); else { const rock")
r("if (R.mode === 'ride' && !home) panel(true); } else", "if (R.mode === 'ride' && !home && !RC.on || RC.solo && live()) { panel(true); RC.pz = now(); } } else")
r("$('quit').onclick = () => { stale = false; panel(false); goHome(); };", "$('quit').onclick = () => { stale = false; panel(false); toMenu(); };")
r("$('ride').hidden = $('quit').hidden = home;", "$('ride').hidden = home || RC.on && !(RC.solo && live()); $('ride').textContent = RC.solo ? 'Restart race' : 'New track'; $('learn').hidden = RC.on; $('quit').hidden = home;")
for f in ('puff(x, y, z, n, pow) {', 'burst(f, dur, vol, type, at) {', 'thud(vol, f0) {', 'say(t, d) {'): r('function '+f, 'function '+f+' if (RC.sim) return;')
if not site: r("function raceStep(d) {", "function raceStep(d) { if (window.hands) hands();"); r("window.PD = {", "window.PD = { ev:x => eval(x), ")          # the tests reach inside; the published page has no such door
r("window.PD = {", "window.PD = { NET, RC, RIG, goRace, call, ready, toMenu, standing, rideBot, restart, clock, gasOn:v => gasOn = v, ")
r("const h = innerHeight, top = wideView ? h*.22 : $('by').getBoundingClientRect().bottom+26, bot = wideView ? h*.8 : $('low').getBoundingClientRect().top-10;", "const lob = !$('lobby').hidden, h = innerHeight, top = wideView ? h*.22 : lob ? 56 : $('by').getBoundingClientRect().bottom+26, bot = wideView ? h*.8 : lob ? $('lobby').firstChild.getBoundingClientRect().top-14 : $('low').getBoundingClientRect().top-10;")
r("const l = clamp(2.5*h/(.849*Math.max(60, bot-top)), 6, 15)", "const l = clamp(Math.max(2.5*h/(.849*Math.max(60, bot-top)), lob ? 5.4/(.849*Math.min(cam.aspect,1)) : 0), 6, 15)")
r("sx = wideView ? 1.9 : 0;", "sx = wideView ? lob ? 3 : 1.9 : 0;")
r("if (home) { if ((e.code === 'Space'", "if (!$('lobby').hidden || !$('board').hidden) return; if (home) { if ((e.code === 'Space'")          # keys belong to the buttons there
# ---- the track: spines, esses, drop-offs and tunnels. Only on this page: the live game and the CrazyGames copy keep their own tracks
r("gaps:[], drops:[],", "gaps:[], drops:[], tunnels:[], decks:[],"); r("  if (planet > 1) to(130, -15, -.06); else if (SCHOOL)", (HERE/'track.js').read_text()+"  if (planet > 1) to(130, -15, -.06); else if (SCHOOL)")
r("prow:{ w:ridgeW+.9, E:ridgeW+1.8,", "prow:{ w:ridgeW*.75, E:ridgeW*.75+.7,")
r("const ridge = n => bends(n, .2+hard*.35, i => i%2 ? -.17 : -.03, 9, 22, 'ridge');", "const ridge = n => { bends(n-1, .2+hard*.35, i => i%2 ? -.17 : -.03, 9, 22, 'ridge'); spine(R(46,64)); };")
r("  for (let i = pool.length-1; i > 0; i--) {", "  pool.length = 0; pool.push('canyon', 'esses', 'ledges', 'tunnel~', 'tunnel', pick(['ridge', 'ridge', extra[0], extra[1]]));\n  for (let i = pool.length-1; i > 0; i--) {")
r("  pool.forEach((p, i) => {", "  { const i = pool.indexOf('tunnel'), j = pool.indexOf('tunnel~'); if (Math.abs(i-j) === 1) { const q = Math.max(i,j), k = (q+2)%6; [pool[q], pool[k]] = [pool[k], pool[q]]; } }      // never one tunnel straight after another\n  pool.forEach((p, i) => {")
r("else if (i < pool.length-1) bends(1+(rnd()*2|0), .5+hard, -R(.05,.1));", "else if (i < pool.length-1) bends(1, .46+hard, -R(.05,.1), 30, 58);")
r("  bends(1, .45+hard, -.06);\n", "")
r("else if (p === 'chute') chute();", "else if (p === 'chute') chute(); else if (p === 'esses') esses(3+(rnd()*2|0)); else if (p === 'ledges') ledges(); else if (p[0] === 't') tunnel(p === 'tunnel~');")
r("  set.add(K.cave-.05);", "  set.add(K.cave-.05); for (const t of K.tunnels) { set.add(t.a); set.add(t.b); } for (const q of K.decks) set.add(q.s-.03);")
r("const drop = r => { const c = V.curve;", "const tunDark = s => { let k = 1; for (const t of K.tunnels) if (s > t.a && s < t.b) k = .13+.87*Math.exp(-Math.min(s-t.a,t.b-s)*.24); return k; }, tunAt = (s, a, b) => { let k = 0; for (const t of K.tunnels) k = Math.max(k, smooth(t.a-a,t.a-a*.2,s)*(1-smooth(t.b+b*.2,t.b+b,s))); return k; };\nconst drop = r => { const c = V.curve;")
r("GL[k*2] = cave ? 0 :", "const td = Math.abs(cols[j]) <= 6 ? tunDark(rows[i]) : 1; GL[k*2] = cave || td < .999 ? 0 :"); r("GL[k*2+1] = 255*am;", "GL[k*2+1] = 255*am*td;")
r("K.drops.some(g => s > g.s-3 && s < g.s+.12*g.D) ||", "K.drops.some(g => s > g.s-3 && s < g.s+.12*g.D) || K.tunnels.some(t => s > t.a-5 && s < t.b+5) || K.decks.some(q => s > q.s-8 && s < q.s+3) ||")
r("  // edge markers: stakes on the straights,", (HERE/'tunnel.js').read_text()+"  // edge markers: stakes on the straights,")
r("vec2 L = vec2(1.-inside,", "vec2 L = vec2(1.-inside, vSD.y > 21. ? vSD.y-22. :")
# the light and the camera inside a tunnel
r("  V.cave += (smooth(K.cave-4, K.cave+14, s)-V.cave)*ease(6);", "  V.cave += (smooth(K.cave-4, K.cave+14, s)-V.cave)*ease(6); V.tl = tunAt(s, 1, 2); V.tn = tunAt(s, 16, 15); U.uLamp.value = Math.max(LOOKS[((RC.look||K.planet)-1)%4].stars*.34, V.tl*.5);")
r("const lt = sunAt(W.x, R.y+1.1, W.z)*(1-V.cave);", "const lt = sunAt(W.x, R.y+1.1, W.z)*(1-V.cave)*(1-V.tl);")
r("hemi.intensity = mix(1.05, .62, V.cave);", "hemi.intensity = mix(1.05, .62, V.cave)*(1-.42*V.tl);")
r("U.uOut.value = (1-V.cave)*", "U.uOut.value = (1-V.cave)*(1-(V.tl||0))*")
r("  const ty = R.y + V.bk + high -", "  const ty = R.y + V.bk + mix(high, Math.min(high,2.9), V.tn) -")
r("$('ride').onclick = () => { leave();", "$('ride').onclick = () => { if (RC.solo) { $('ride').blur(); return again(); } leave();")
r("$('go').textContent = 'Ride';", "$('go').textContent = 'Endless ride';")
OUT.mkdir(parents=True, exist_ok=True); (OUT/'index.html').write_text(t); print(OUT/'index.html', len(t)//1024, 'KB')
