"""The live Skinny Ridge BMX: endless rides (canyon, town) and races for up to four, joined by invitation. Starts from the CrazyGames build (../crazygames) and adds this folder.
  python3 tools/skinny-ridge/race/build.py            tools/skinny-ridge/race/dist (not committed)
  python3 tools/skinny-ridge/race/build.py --site     /skinny-ridge/ (pushing main publishes it)
  python3 tools/skinny-ridge/race/build.py --portal   tools/skinny-ridge/race/portal: the one file CrazyGames gets. No friends races (their links lead here), no version, its own saves
  python3 tools/skinny-ridge/race/build.py --portal --site     the public test copy of that file, /skinny-ridge-portal/
The game was Sheer Nerve until 1 Jan 2027: /sheer-nerve/ and /sheer-nerve-race/ redirect here (_redirects), keeping ?join= codes. Save keys still start sn-, so nobody lost a score. It stops and names the patch if the base has changed under it."""
import base64, pathlib, re, subprocess, sys, tempfile
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE)); ROOT = HERE.parents[2]; site = '--site' in sys.argv; portal = '--portal' in sys.argv; OUT = ROOT/('skinny-ridge-portal' if portal else 'skinny-ridge') if site else HERE/('portal' if portal else 'dist')
tmp = pathlib.Path(tempfile.mkdtemp()); subprocess.run([sys.executable, str(HERE.parent/'crazygames'/'build.py'), str(tmp)], check=True, stdout=subprocess.DEVNULL); t = (tmp/'index.html').read_text()
def r(old, new, n=1):
    global t
    assert t.count(old) == n, f'race: {t.count(old)} matches for: {old[:100]}'
    t = t.replace(old, new)
W = 'https://khalifa.games/skinny-ridge/'
if not portal: r('<link rel="icon" href="data:,">\n', f'<meta property="og:type" content="website"><meta property="og:title" content="Skinny Ridge BMX"><meta property="og:description" content="Ride a BMX through a canyon or a hillside town, alone or against three friends. Free in your browser. No download.">\n<meta property="og:url" content="{W}"><meta property="og:image" content="{W}title.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">\n<meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Skinny Ridge BMX">\n<link rel="icon" href="icon.png"><link rel="apple-touch-icon" href="icon.png">\n')
r('</style>\n</head>', (HERE/'race.css').read_text()+(HERE/'menu.css').read_text()+'</style>\n</head>'); r('<div id="panel" hidden>', (HERE/'race.html').read_text()+'<div id="panel" hidden>')
# the menus: picture cards and one big button (menu.js, menu.css, pictures in ../art/menu)
pic = lambda n: 'data:image/jpeg;base64,'+base64.b64encode((HERE.parent/'art'/'menu'/(n+'.jpg')).read_bytes()).decode()
r('<button id="go" disabled>Loading</button>', '<div class="cards">'+''.join(f'<button data-m="{i}" class="pcard"><img src="{pic(n.lower())}" alt="" draggable="false"><b>{n}</b><span class="aim"></span></button>' for i, n in enumerate(('Canyon', 'Town', 'Race')))+'</div><button id="daily" data-m="3"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" d="M4 6h16v14H4zM4 10.5h16M8 3v5M16 3v5M9 15.5l2.2 2 4-4"/></svg><b>Today\u2019s track</b><small id="dwhere"></small><span class="aim"></span></button><div class="pair"><button id="go" disabled>Loading</button><button id="friends" hidden><span>Race friends</span><small>Up to four, by link</small></button></div>')
r('<div class="foot"><span id="hbest"></span>', '<div class="foot"><span id="hbest" hidden></span><button id="goals"></button>')
r('<p id="extra"></p>', '<p id="extra"></p><span id="cbar"><i></i></span><p id="cnext"></p>'); r('<b id="score"></b>', '<span class="res"><b id="score"></b><span id="cmedal"></span></span>')
r('<p class="go" id="again1">Tap to ride again</p>', '<ul id="cgoals" class="goals"></ul><p id="cwon" hidden></p><span class="acts"><button id="cmenu">Menu</button><p class="go" id="again1">Ride again</p></span>'); r("T('Press Space to ride again', 'Tap to ride again')", "'Ride again'")
r('<div id="panel" hidden>', '<div id="panel" hidden><h2 id="ph"></h2>'); r("$('done').textContent = home ? 'Done' : 'Resume';", "$('done').textContent = home ? 'Done' : 'Resume'; $('ph').textContent = home ? 'Options' : 'Paused';")
r("e.preventDefault(); start(); } return; }", "if (document.activeElement && document.activeElement.matches('#home button:focus-visible')) return; e.preventDefault(); ride1(); } else if (/^Arrow(Left|Right)$/.test(e.code)) pickMode((pick+(e.code === 'ArrowLeft' ? 3 : 1))%4); return; }")
if not portal: t = t.replace("'sn-cg-best'", "'sn-best'").replace("'sn-cg-set'", "'sn-set'")          # the live game's own saves
# 1 Jan 2027: the race page became the game. Keep the better of the two bests, and spare people who have already ridden the lessons
if not portal: r("let S = { ...DEF };", "try { const get = k => JSON.parse(localStorage.getItem(k) || '{}'), a = get('sn-best'), b = get('sn-race-best'), m = (x, y) => Math.max(x||0, y||0); if (a.runs || b.runs) { localStorage.setItem('sn-best', JSON.stringify({ ...b, ...a, best:m(a.best,b.best), bestT:m(a.bestT,b.bestT), runs:m(a.runs,0)+m(b.runs,0), school:1 })); localStorage.removeItem('sn-race-best'); } } catch (e) {}\nlet S = { ...DEF };")
# ---- hooks into the ride. Every one does nothing unless a race is on
r("size(); show(); words(); if (stats.school) goHome(); else firstRide();", (HERE/'race.js').read_text()+(HERE/'goals.js').read_text()+(HERE/'menu.js').read_text()+("\nsize(); show(); words(); if (stats.school) goHome(); else firstRide();" if portal else "\nsize(); show(); words(); goHome(); $('friends').hidden = !CANNET; if (CANNET && okCode(INVITED)) toLobby(true);"))
r("function start() {\n  if (!home) return; ", "function start(town) {\n  if (!home || !$('lobby').hidden || !$('garage').hidden) return; if (!stats.school && town !== 1) { audio(); firstRide(); return; } DAILY = town === 2 ? dayNo() : 0; if (DAILY) bump('daily',1); TOWN = DAILY ? DAILY%2 : town === 1 ? 1 : 0; BK = TOWN ? 'bestT' : 'best'; ")
r("LK = setLook(planet)", "LK = setLook(TOWN ? 101+(planet-1)%2 : RC.look || planet)")
# the town has its own light: a clear midday by the sea, or the last hour of sun
r("function setLook(p) {", """const TOWNS = [
  { rock:[0x55583f,0x85865c,0xb9b48c,0x9a9890], sky:[0x1c62c4,0x67aee8,0xcfe3f0], sun:0xfff1d6, sunI:2.75, amb:0xa4c6ee, ambI:.92, gnd:0x9a958a, mesa:[0x6f93ad,0x5f8480], sage:0x6f8a52, grass:0xb7b06a, tree:0x3f6a38, cloud:.62, stars:0, body:[.17,.60,.0001,0,0xffffff,0xffffff] },
  { rock:[0x4f4a44,0x84765a,0xc0a884,0xa0968e], sky:[0x3c62b4,0xe0a594,0xffd3a0], sun:0xffcf98, sunI:2.8, amb:0xa9a8dc, ambI:.92, gnd:0xa08478, mesa:[0x8a7f9c,0x7a7478], sage:0x7a8058, grass:0xc9a866, tree:0x4a5f3a, cloud:.5, stars:0, body:[.17,.60,.0001,0,0xffffff,0xffffff] }];
let LNOW; function setLook(p) {""")
r("const L = LOOKS[(p-1)%4], l =", "const L = LNOW = p > 100 ? TOWNS[p-101] : LOOKS[(p-1)%4]; SKYU.uSea.value = p > 100 ? 1 : 0; const l =")
r("const W0 = WORLDS[(planet-1)%4];", "const W0 = TOWN ? [0,...TOWNS[(planet-1)%2].rock.map(lin)] : WORLDS[(planet-1)%4];")
r("uDip:{ value:.2 },", "uDip:{ value:.2 }, uSea:{ value:0 },"); r("uniform float uDip,", "uniform float uSea, uDip,")
r("top = base+h*tall;", "top = base+h*tall*(1.-.5*uSea);")
r("    c = mix(c, uDark, uIn);\n    gl_FragColor = vec4(c, 1.);", """    if (uSea > .5 && el < .004) { float dn = max(.003, -el), dist = 90./dn; vec2 w = d.xz*dist+uEye.xz; float gl = texture2D(uSoft, w*vec2(.0011,.0035)+uTime*.002).r*.6+texture2D(uSoft, w*vec2(.006,.016)-uTime*.006).g*.4; vec3 sea = mix(vec3(.018,.10,.19), vec3(.05,.26,.36), smoothstep(.02,.35,dn))*(.75+.6*gl)+uSunC*.10*smoothstep(.60,.80,gl); c = mix(c, mix(sea, uHaze, exp(-dn*26.)*.75), smoothstep(.004,-.004,el)); }
    c = mix(c, uDark, uIn);
    gl_FragColor = vec4(c, 1.);""")
r("butteShade.visible = V.cave < .95", "butteShade.visible = V.cave < .95 && !TOWN")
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
if not site and not portal: r("function raceStep(d) {", "function raceStep(d) { if (window.hands) hands();"); r("window.PD = {", "window.PD = { ev:x => eval(x), ")          # the tests reach inside; the published page has no such door
r("window.PD = {", "window.PD = { NET, RC, RIG, goRace, call, ready, toMenu, standing, rideBot, restart, clock, gasOn:v => gasOn = v, ")
r("const h = innerHeight, top = wideView ? h*.22 : $('by').getBoundingClientRect().bottom+26, bot = wideView ? h*.8 : $('low').getBoundingClientRect().top-10;", "const lobE = !$('lobby').hidden ? $('lobby') : !$('garage').hidden ? $('garage') : null, lob = !!lobE, h = innerHeight, top = wideView ? h*.22 : lob ? 56 : ($('by').offsetHeight ? $('by') : $('by').previousSibling).getBoundingClientRect().bottom+26, bot = wideView ? h*.8 : lob ? lobE.firstChild.getBoundingClientRect().top-14 : $('low').getBoundingClientRect().top-10;")
r("const l = clamp(2.5*h/(.849*Math.max(60, bot-top)), 6, 15)", "const l = clamp(Math.max(2.5*h/(.849*Math.max(60, bot-top)), lob ? 5.4/(.849*Math.min(cam.aspect,1)) : 0), 6, 15)")
r("sx = wideView ? 1.9 : 0;", "sx = wideView ? lob ? 3 : 1.9 : 0;")
r("if (home) { if ((e.code === 'Space'", "if (!$('lobby').hidden || !$('board').hidden || !$('garage').hidden) return; if (home) { if ((e.code === 'Space'")          # keys belong to the buttons there
# ---- the track: spines, esses, drop-offs and tunnels, shared with the live game (../main). The CrazyGames copy keeps the old tracks
import tracks; tracks.apply(r, "  if (planet > 1) to(130, -15, -.06); else if (SCHOOL)")
r("  set.add(K.cave-.05);", "  set.add(K.cave-.05); for (const t of K.tunnels) { set.add(t.a); set.add(t.b); } for (const q of K.decks) set.add(q.s-.03);")
r("const drop = r => { const c = V.curve;", "const tunDark = s => { let k = 1; for (const t of K.tunnels) if (s > t.a && s < t.b) k = t.house ? .5+.5*Math.exp(-Math.min(s-t.a,t.b-s)*.3) : .13+.87*Math.exp(-Math.min(s-t.a,t.b-s)*.24); return k; }, tunAt = (s, a, b) => { let k = 0; for (const t of K.tunnels) k = Math.max(k, smooth(t.a-a,t.a-a*.2,s)*(1-smooth(t.b+b*.2,t.b+b,s))); return k; };\nconst drop = r => { const c = V.curve;")
r("GL[k*2] = cave ? 0 :", "const td = Math.abs(cols[j]) <= 6 ? tunDark(rows[i]) : 1; GL[k*2] = cave || td < .999 ? 0 :"); r("GL[k*2+1] = 255*am;", "GL[k*2+1] = 255*am*td;")
r("K.drops.some(g => s > g.s-3 && s < g.s+.12*g.D) ||", "K.drops.some(g => s > g.s-3 && s < g.s+.12*g.D) || K.tunnels.some(t => s > t.a-5 && s < t.b+5) || K.decks.some(q => s > q.s-8 && s < q.s+3) || inTown(s) ||")
PAINT = """  const ROCKC = () => LK.rock[1], townSun = (x, y, z) => K.town ? 1 : sunAt(x, y+.5, z);
"""
r("[['position',GP,3]", "[['position',GV,3]"); r("  hAt = (x, z) => {", "  const GV = GP.slice(); if (K.town) for (let i = 0, k = 0; i < NR; i++) for (let j = 0; j < NC; j++, k++) GV[k*3+1] -= sunk(rows[i], across(cols[j], rows[i]));\n  hAt = (x, z) => {")
r("over < .3) continue;", "over < .3 || inTown(q.s)) continue;")
r("  // edge markers: stakes on the straights,", (HERE/'tunnel.js').read_text().replace("for (const t of K.tunnels) {", "for (const t of K.tunnels) { if (t.house) continue;")+PAINT+(HERE/'town.js').read_text()+"  // edge markers: stakes on the straights,")
r("    w0 = mix(b0, w0, 1.-smoothstep(120.,158.,distance(b0.xz,uAnchor))); vec3 wp", "\n#ifndef FAR\n    w0 = mix(b0, w0, 1.-smoothstep(120.,158.,distance(b0.xz,uAnchor)));\n#endif\n vec3 wp")
TOWNM = r"""
const townMat = (v, f, o) => shader(v, f.replace('void main', 'uniform sampler2D uSh; uniform mat4 uShM; uniform float uShK; vec3 toLin(vec3 c){ return pow(c, vec3(2.2)); }\n'+LIGHT.replace('varying vec3 vBent;','')+'\n void main') + `{ if (uShK > 0.) { vec4 q = uShM*vec4(vFlat,1.); vec3 c = q.xyz*.5+.5; if (c.x > .01 && c.x < .99 && c.y > .01 && c.y < .99) { float o = 0., sp = uShK; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) o += step(texture2D(uSh, c.xy+vec2(float(i),float(j))*sp).r, c.z-.0006); sunV *= 1.-o/9.*uOut; } }
  gl_FragColor = vec4(air(lit(alb, n, sunV, ao), vBent), 1.); }` + POST + '}', o);
"""
r("function buildWorld(seed, planet) {", """// one box and one boulder: the whole town is made of them
const white = g => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3)); return g; }, BOXG = white(new THREE.BoxGeometry(1,1,1)), ROCKG = (() => { const g = new THREE.IcosahedronGeometry(1,1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1+.16*Math.sin(x*5+z*3)+.12*Math.sin(y*7-x*4); p.setXYZ(i,x*k,y*k*.95,z*k); } return white(g); })(); """+TOWNM+(HERE/'townlook.js').read_text()+"""
function buildWorld(seed, planet) {""")
r("vec2 L = vec2(1.-inside,", "vec2 L = vec2(1.-inside, vSD.y > 21. ? vSD.y-22. :")
# the light and the camera inside a tunnel
r("  V.cave += (smooth(K.cave-4, K.cave+14, s)-V.cave)*ease(6);", "  V.cave += (smooth(K.cave-4, K.cave+14, s)-V.cave)*ease(6); V.tl = tunAt(s, 1, 2); V.tn = tunAt(s, 16, 15); U.uLamp.value = Math.max(LNOW.stars*.34, V.tl*.5);")
r("const cv1 = add(", "const cv1 = add("); r("  for (const m of [cv1,cv2,cv3,cv4]) chunks.push(", "  if (K.town) for (const m of [cv1,cv2,cv3]) { world.remove(m); m.geometry.dispose(); }\n  U.uDark.value = K.town ? lin(0x86c4c2) : DARK; for (const m of K.town ? [cv4] : [cv1,cv2,cv3,cv4]) chunks.push(")
r("  { const cs = K.cave, C = at(cs)", "  if (!K.town) { const cs = K.cave, C = at(cs)"); r("hemi.color.lerp(WARM,", "hemi.color.lerp(TOWN ? COOL : WARM,"); r("hemi.groundColor.lerp(WARM,", "hemi.groundColor.lerp(TOWN ? COOL : WARM,"); r("const LOOKS = [", "const COOL = new THREE.Color(.75,1.25,1.2), LOOKS = [")
r("R.s > K.cave-40 || K.planet%4 === 0", "!TOWN && (R.s > K.cave-40 || K.planet%4 === 0)"); r("if (s > (K.school||0) && wide(s)", "if (!K.town && s > (K.school||0) && wide(s)"); r("DU.uDust.value.copy(U.uC.value[3]);", "DU.uDust.value.copy(U.uC.value[3]); if (K.town && R.s > K.town.wall) DU.uDust.value.setRGB(.74,.58,.34);")
r("const lt = sunAt(W.x, R.y+1.1, W.z)*(1-V.cave);", "const lt = sunAt(W.x, R.y+1.1, W.z)*(1-V.cave)*(1-V.tl);")
r("hemi.intensity = mix(1.05, .62, V.cave);", "hemi.intensity = mix(1.05, TOWN ? 1.1 : .62, V.cave)*(1-.42*V.tl);")
r("U.uOut.value = (1-V.cave)*", "U.uOut.value = (1-V.cave)*(1-(V.tl||0))*")
r("  const ty = R.y + V.bk + high -", "  const ty = R.y + V.bk + mix(high, Math.min(high,2.9), V.tn) -")
r("$('ride').onclick = () => { leave();", "$('ride').onclick = () => { if (RC.solo) { $('ride').blur(); return again(); } leave();")
r("$('go').textContent = 'Ride';", "pickMode(pick); /* ready */"); r("$('go').onclick = start;", "$('go').onclick = ride1;"); t = tracks.after(t)
# ---- goals, gear and today's track (goals.js). "Town" and "Canyon" keep their bests; today's track keeps its own for the day
r("let TOWN = 0, LV = 0, BK = 'best';", "let TOWN = 0, LV = 0, BK = 'best', DAILY = 0;")
r("LV = stats[BK] >= 300 || stats.best >= 300 ? 1 : 0;", "LV = stats[BK] >= 300 || stats.best >= 300 ? 1 : 0; RN = { j:0, b:0, u:0 }; if (DAILY) { LV = 0; seed = dailySeed(DAILY); } if (!SCHOOL) dayIn(); wear();")
r("  SCHOOL = true; newRun(); SCHOOL = false;", "  TOWN = DAILY = 0; BK = 'best'; SCHOOL = true; newRun(); SCHOOL = false;")
r("  if (R.burst) { R.burst = false; R.big = false; return; }\n  if (big) {", "  if (R.burst) { R.burst = false; R.big = false; return; }\n  landed(big, q, flips);\n  if (big) {")
r("note('planet', run.planet); buildWorld", "note('planet', run.planet); bump('planet',run.planet,1); if (TOWN) bump('wave',1); { const u = claim(); if (u) { toast(u); wear(); } } buildWorld")
r("  $('perf').hidden = ", "  goalsCard(); $('perf').hidden = ")
r("teach(dt); V.white", "teach(dt); goalTick(dt); V.white")
r("$('best').textContent = stats[BK] ? 'Best ' + stats[BK] + ' m' : '';", "$('best').textContent = DAILY ? 'Today\u2019s best ' + today1().best + ' m' : stats[BK] ? 'Best ' + stats[BK] + ' m' : '';")
r("function goHome() { portal(false);", "function goHome() { portal(false); DAILY = 0; keep(); wear(); titleGoals(); tq = []; tqT = 0; $('toast').hidden = true;")
r("$('ride').textContent = RC.solo ? 'Restart race' : 'New track';", "$('ride').textContent = RC.solo ? 'Restart race' : DAILY ? 'Start again' : 'New track';")
if portal:      # nothing in the file may lead off their site
    t = re.sub(r"CANNET = LOCAL \|\| [^;]*;", "CANNET = false;", t, count=1); t = re.sub(r"const RELAY = LOCAL && [^,]*?, LETTERS", "const RELAY = '', LETTERS", t, count=1); t = re.sub(r"INVITED = \(QS.*?slice\(0,8\)", "INVITED = ''", t, count=1)
r("body*vA*mix(", "body*vA*uPuff*mix(")
if portal:
    assert 'khalifa' not in t.lower() and 'workers.dev' not in t, 'an address is still in the page'; left = set(re.findall(r'https?://[^\s"\'<>)]+|wss?://[^\s"\'<>)]+', t.replace((HERE.parent/'crazygames'/'three.min.js').read_text(), ''))); assert left == {'https://sdk.crazygames.com/crazygames-sdk-v3.js'}, left
    OUT.mkdir(parents=True, exist_ok=True); (OUT/'index.html').write_text(t); print(OUT/'index.html', len(t)//1024, 'KB')
else: sys.path.insert(0, str(HERE.parent)); import version; version.write(t, OUT, "pickMode(pick); /* ready */")
