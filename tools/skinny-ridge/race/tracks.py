"""The track pieces the live game and the race page share: spines, esses, drop-offs and tunnels. r is the caller's checked replace."""
import pathlib
HERE = pathlib.Path(__file__).resolve().parent
def apply(r, start):
    r(start, (HERE/'track.js').read_text()+start.replace('planet > 1', 'P0 > 1'))
    # LV: how much harder than the planet's number. TOWN: 1 for the town, 0 for the canyon
    r("function buildTrack(seed, planet) {", "let TOWN = 0, LV = 0, BK = 'best';\nfunction buildTrack(seed, P0) {\n  const planet = P0+LV; let roofy = false, rattle = false;")
    r("K = { seed, planet, gaps:[], drops:[],", "K = { seed, planet:P0, lv:planet, town:null, blocks:[], stairs:[], roofs:[], ramps:[], slow:[], tunnels:[], decks:[], gaps:[], drops:[],"); r("v0:planet > 1 ? 20*SP : 14", "v0:P0 > 1 ? 20*SP : 14")
    r("cave:{ w:4.5, E:9.3, L:0, R:0 } }[kind];", "cave:{ w:4.5, E:9.3, L:0, R:0 }, street:{ w:3.7, E:4.7, L:6, R:6 }, stairs:{ w:2.3, E:3.2, L:6, R:6 }, snicket:{ w:.75, E:1.3, L:8, R:8 }, market:{ w:4.1, E:5.1, L:6, R:6 }, plaza:{ w:4.1, E:5.4, L:6, R:6 }, beach:{ w:4.1, E:6.2, L:6, R:6 }, alley:{ w:1.55, E:2.35, L:8, R:8 } }[kind];")
    r("L = fly(v*(1+slack), w)-w+2, deep = R(34,52);", "L = fly(v*(1+slack), w)-w+2, deep = roofy ? 9 : R(34,52);")
    r("prow:{ w:ridgeW+.9, E:ridgeW+1.8,", "prow:{ w:ridgeW*.75, E:ridgeW*.75+.7,")
    r("const ridge = n => bends(n, .2+hard*.35, i => i%2 ? -.17 : -.03, 9, 22, 'ridge');", "const ridge = n => { bends(n-1, .2+hard*.35, i => i%2 ? -.17 : -.03, 9, 22, 'ridge'); spine(R(46,64)); };")
    r("  for (let i = pool.length-1; i > 0; i--) {", "  pool.length = 0; pool.push('canyon', 'esses', 'ledges', 'tunnel~', 'tunnel', pick(['ridge', 'ridge', extra[0], extra[1]]));\n  for (let i = pool.length-1; i > 0; i--) {")
    r("  pool.forEach((p, i) => {", "  { const i = pool.indexOf('tunnel'), j = pool.indexOf('tunnel~'); if (Math.abs(i-j) === 1) { const q = Math.max(i,j), k = (q+2)%6; [pool[q], pool[k]] = [pool[k], pool[q]]; } }      // never one tunnel straight after another\n  if (TOWN) town(); else pool.forEach((p, i) => {")
    r("  bends(2, planet > 1 ? .44+hard : .3, -.07);", "  if (!TOWN) bends(2, P0 > 1 ? .44+hard : .3+hard, -.07);")
    r("else if (i < pool.length-1) bends(1+(rnd()*2|0), .5+hard, -R(.05,.1));", "else if (i < pool.length-1) { const a = s; bends(1, .46+hard, -R(.05,.1), 30, 58); if (planet > 1) weave(a+12, s-14, Math.min(4, planet), 4.2, ['rock']); }")
    r("  bends(1, .45+hard, -.06);\n", "")
    r("else if (p === 'chute') chute();", "else if (p === 'chute') chute(); else if (p === 'esses') esses(3+(rnd()*2|0)); else if (p === 'ledges') ledges(); else if (p[0] === 't') tunnel(p === 'tunnel~');")
    # no rest from level 3 was a straight: the rocks go there too
    r("[Math.min(3, planet-2)]", "[clamp(planet-2,0,3)]")
    r("const a = Math.abs(d)-edge(s); if (a <= 0) return 0;", "const a = Math.abs(d)-edge(s)-shelf(s); if (a <= 0) return 0;")
    r("sd > 4 ? E-.5 : 99", "sd > 4 || walled(R.s) ? E-.5 : 99"); r("if (k < .3 && sd > 3 |", "if (k < .3 && (sd > 3 || walled(pr.s)) |")
    r("  const kind = pick(['steep', 'shallow', 'bend', 'slope']);", "  if (!TOWN) { const kind = pick(['steep', 'shallow', 'bend', 'slope']);"); r("  bends(2+(rnd()*2|0), .56+hard, -.04);\n", "  bends(2+(rnd()*2|0), .56+hard, -.04); }\n")
    # hitting things, and the line round them
    r("  if (R.s >= nextLip) lipNow();", """  for (const b of K.blocks) { const a = b.s-R.s; if (a > 4 || a < -4) continue; const o = Math.abs(R.d-b.d)-b.w; if (Math.abs(a) > b.l+.55 || o > .3 || R.y-H(R.s) > b.h*.8) continue; const n = { rock:'a rock', crates:'the crates', barrel:'a barrel', pot:'a flowerpot', cart:'a cart', car:'a parked car', stall:'a market stall' }[b.kind]; if (o > .12) { R.p += Math.sign(R.d-b.d)*.12; R.d = b.d+Math.sign(R.d-b.d)*(b.w+.31); R.v *= .82; V.shake = Math.max(V.shake,.25); thud(.4,150); continue; } R.v *= .5; R.vs *= .5; return wreck('Straight into '+n); }
  if (R.s >= nextLip) lipNow();""")
    r("const inGap = s =>", "const h1s = v => { const q = Math.sin(v*127.1)*43758.5453; return q-Math.floor(q); }, roofAt = s => { let q = 0; for (const r of K.roofs) { const i = r.sa||5, o = r.sb||5; q = Math.max(q, smooth(r.a-i,r.a+i,s)*(1-smooth(r.b-o,r.b+o,s))); } return q; }, rampAt = s => K.ramps.some(r => s >= r.a && s <= r.b), shelf = s => K.town && s < K.town.b ? s > K.town.wall+.2 ? 160 : 9*(1-roofAt(s)) : 0, sunk = (s, d) => !K.town || s < K.town.a ? 0 : s > K.town.wall+.2 ? 60 : K.gaps.some(g => s > g.a && s < g.b) ? 7*(1-smooth(26,40,Math.abs(d))) : K.roofs.some(r => r.sb && s > r.a-4 && s < r.b+(r.ramp || r.wall ? .1 : 0)) ? 13*(1-smooth(13,19,Math.abs(d))) : Math.abs(d) < edge(s)+Math.max(.1,shelf(s)-.6) ? .4 : roofAt(s) > .5 ? 10*(1-smooth(13,19,Math.abs(d))) : 0, walled = s => !!K.town && s < K.town.b && (roofAt(s) < .4 || rampAt(s));\nconst lineAt = s => { let q = 0, best = 1e9; for (const b of K.blocks) { const a = b.s-s; if (a > -b.l-1 && a < 40 && a < best) { best = a; q = b.go; } } return q; }, inTown = s => !!K.town && s > K.town.a-4;\nconst inGap = s =>")
    r("  run = { base:0, dist:0, seed:seed ||", "  LV = stats[BK] >= 300 || stats.best >= 300 ? 1 : 0; run = { base:0, dist:0, seed:seed ||")      # the first few runs stay gentle
    r("seed:HOME, planet:1, first:1 };", "seed:HOME, planet:1, first:1 }; TOWN = LV = 0; BK = 'best';")
    # the beach is flatter than the rest of the planet, so the wave shows from the sea wall
    r("K.curve*mix(1-fast, -.55, cave)", "K.curve*mix((1-fast)*(K.town ? 1-.72*smooth(K.town.wall-40,K.town.wall+10,s) : 1), -.55, cave)")
    # the tight steps shake the speed out of you
    r("v = clamp(v + accel(v, th, true, 0)*2/v, 6, 42);", "v = clamp(v + (accel(v, th, true, 0)-(rattle ? Math.min(9,2.6*Math.max(0,v-11.5)) : 0))*2/v, 6, 42);"); r("    R.v = clamp(R.v + acc*d,", "    for (const q of K.slow) if (R.s > q.a && R.s < q.b) { acc -= Math.min(9,2.6*Math.max(0,R.v-11.5)); R.rough = true; }\n    R.v = clamp(R.v + acc*d,")
    # ramps are things standing in the road: barriers funnel you on to them, and the roof behind is wide from its first tile
    r("  for (let i = 1; i < n-1; i++) PK[i] =", "  for (const q of K.ramps) { const a = Math.floor(q.a), b = Math.ceil(q.b), F = q.E0 > 3 ? 15 : 5; for (let i = Math.max(0,a-F); i <= b; i++) { const t = i >= a ? 1 : (i-a+F)/F; ZZ[0][i] = mix(q.w0,q.w,t); ZZ[1][i] = mix(q.E0,q.E,t); if (i >= a) ZZ[2][i] = ZZ[3][i] = -8; } if (q.w1) for (let i = b+1; i < b+14; i++) { ZZ[0][i] = q.w1; ZZ[1][i] = q.E1; ZZ[2][i] = ZZ[3][i] = -8; } } for (const q of K.roofs) if (q.wall) for (let i = Math.ceil(q.a)+1; i < q.b-(q.on ? 5 : 0); i++) { ZZ[0][i] = q.w; ZZ[1][i] = q.E; }\n  for (let i = 1; i < n-1; i++) PK[i] =")
    r("kindAt(R.s) === 'ridge' ? 'Off the ridge'", "kindAt(R.s) === 'ridge' ? 'Off the ridge' : kindAt(R.s) === 'wall' ? 'Off the wall' : kindAt(R.s) === 'roof' ? 'Off the roof'")
    # the last jump of a rooftop run falls further, back down to the road
    r("const fly = (v, w) =>", "const fly = (v, w, dn = 2) =>"); r("y > -2-.4*Math.max(0, x-w)", "y > -dn-.4*Math.max(0, x-w)"); r("slack = [", "dn = roofy && i === n-1 ? 4.6 : 2, slack = [")
    r("w = fly(v*(1-slack*.75), 1e9)-3.5, x1 = fly(v, w), L = fly(v*(1+slack), w)-w+2", "w = fly(v*(1-slack*.75), 1e9, dn)-3.5, x1 = fly(v, w, dn), L = fly(v*(1+slack), w, dn)-w+2"); r("to(.3, deep-2, 0, 1); K.gaps", "to(.3, deep-dn, 0, 1); K.gaps"); r("2*S.G*(2+.4*(x1-w))", "2*S.G*(dn+.4*(x1-w))")
    # tarmac does not throw up dust the way dirt does
    r("uDim:{ value:1 }", "uDim:{ value:1 }, uPuff:{ value:1 }"); r("uniform float uDim", "uniform float uPuff, uDim"); r("  DU.uNow.value += dt;", "  DU.uNow.value += dt; DU.uPuff.value = !K.town ? 1 : R.s < K.town.wall ? .22 : R.s < K.town.sea ? .8 : typeof RC === 'undefined' ? .6 : 0;")
    r("window.PD = {", "window.PD = { line:s => lineAt(s), where:(t, l) => { TOWN = t; LV = l; },")
    r("let stats = { best:0, runs:0", "let stats = { best:0, bestT:0, runs:0")
# the town keeps its own best distance
def after(t):
    import re
    return re.sub(r"stats\.best\b(?! >= 300)", "stats[BK]", t)
