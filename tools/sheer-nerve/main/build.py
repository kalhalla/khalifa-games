"""The live game, khalifa.games/sheer-nerve/: the old look (../base/index.html) with the tracks of the race page.
  python3 tools/sheer-nerve/main/build.py           writes main/dist/index.html (not committed)
  python3 tools/sheer-nerve/main/build.py --site    writes /sheer-nerve/index.html; pushing main publishes it
Do not edit /sheer-nerve/index.html by hand: edit base (which the CrazyGames copy and the race page also start from) or this folder."""
import pathlib, sys
HERE = pathlib.Path(__file__).resolve().parent; TOP = HERE.parent; sys.path.insert(0, str(TOP/'race')); import tracks
t = (TOP/'base'/'index.html').read_text(); OUT = HERE.parents[2]/'sheer-nerve' if '--site' in sys.argv else HERE/'dist'
def r(old, new, n=1):
    global t
    assert t.count(old) == n, f'main: {t.count(old)} matches for: {old[:100]}'
    t = t.replace(old, new)
r("<!DOCTYPE html>", "<!DOCTYPE html>\n<!-- Built by tools/sheer-nerve/main/build.py. Edit there, not here -->")
# the same number must always make the same track
r("const extra = ['ladder', 'slot', 'chute', 'drop'].sort(() => rnd()-.5), pool", "const extra = ['ladder', 'slot', 'chute', 'drop']; for (let i = 3; i > 0; i--) { const j = rnd()*(i+1)|0; [extra[i], extra[j]] = [extra[j], extra[i]]; } const pool")
tracks.apply(r, "  if (planet > 1) to(130, -15, -.06); else {")
r("  set.add(K.cave-.05);", "  set.add(K.cave-.05); for (const t of K.tunnels) { set.add(t.a); set.add(t.b); } for (const q of K.decks) set.add(q.s-.03);")
r("const drop = r => { const c = V.curve;", "const tunDark = s => { let k = 1; for (const t of K.tunnels) if (s > t.a && s < t.b) k = t.house ? .6+.4*Math.exp(-Math.min(s-t.a,t.b-s)*.3) : .3+.7*Math.exp(-Math.min(s-t.a,t.b-s)*.2); return k; }, tunAt = (s, a, b) => { let k = 0; for (const t of K.tunnels) k = Math.max(k, smooth(t.a-a,t.a-a*.2,s)*(1-smooth(t.b+b*.2,t.b+b,s))); return k; };\nconst drop = r => { const c = V.curve;")
PAINT = """  const hAt = (x, z, s) => groundAt(x, z, s);
  const paint = (l, geo, a, b) => { for (const glow of [0,1]) { const q = l.filter(e => !!e.glow === !!glow); if (!q.length) continue; const m = new THREE.InstancedMesh((geo === 'b' ? BOXG : ROCKG).clone(), glow ? M.lamp : M.wood, q.length), c = new THREE.Color(); q.forEach((e,i) => { m.setMatrixAt(i,e.m); c.setHex(e.c < 0 ? 0xffffff : e.c); if (e.c < 0) c.copy(W0[1]).lerp(W0[2],.25); m.setColorAt(i,c.multiplyScalar(glow ? 1 : e.k||1)); }); m.frustumCulled = false; world.add(m); chunks.push({ m, a, b }); } };
"""
r("  // plain blocks, only there to show speed and curve", (HERE/'tunnel.js').read_text().replace("for (const t of K.tunnels) {", "for (const t of K.tunnels) { if (t.house) continue;")+PAINT+(TOP/'race'/'town.js').read_text()+"  // plain blocks, only there to show speed and curve")
r("    if (s > K.cave-25 && s < K.end+30) continue;", "    if (s > K.cave-25 && s < K.end+30 || K.tunnels.some(t => s > t.a-6 && s < t.b+6) || inTown(s)) continue;")
# shading: s inside a tunnel is dark, on the trail and on the tube, not on the rock outside
r("uC:{ value:", "uTun:{ value:new THREE.Vector4(-1e4,-1e4,-1e4,-1e4) }, uC:{ value:"); r("uniform vec4 uLips; uniform vec3 uC[4];", "uniform vec4 uLips, uTun; uniform vec3 uC[4];\n      float tun(float s, vec2 t){ return s > t.x && s < t.y ? .3+.7*exp(-min(s-t.x,t.y-s)*.2) : 1.; }")
r("step(s,uLips.x+.05)), lip*trail);`);", "step(s,uLips.x+.05)), lip*trail);\n      if (ax < 7. || ax > 400.) diffuseColor.rgb *= min(tun(s,uTun.xy), tun(s,uTun.zw));`);")
r("  post: bent(phong(0xfff6e6)),", "  post: bent(phong(0xfff6e6)),\n  wood: bent(phong(0xffffff, { vertexColors:true })),\n  lamp: bent(new THREE.MeshBasicMaterial({ color:0xffffff, vertexColors:true, fog:false })),")
# light on the rider, and a lower camera, inside
r("  hemi.intensity = mix(.62,.42,V.cave); sun.intensity = mix(.62,.2,V.cave);", "  V.tl = tunAt(s, 1, 2); V.tn = tunAt(s, 16, 15); hemi.intensity = mix(.62,.42,V.cave)*(1-.2*V.tl); sun.intensity = mix(.62,.2,V.cave)*(1-.45*V.tl);")
r("  const ty = R.y + V.bk + high -", "  const ty = R.y + V.bk + mix(high, Math.min(high,2.9), V.tn) -")
r("DU.uDim.value = mix(1,.4,V.cave);", "DU.uDim.value = mix(1,.4,V.cave)*mix(1,.35,V.tl||0);")
r("function buildWorld(seed, planet) {", """// one box and one boulder: the whole town is made of them
const white = g => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3)); return g; }, BOXG = white(new THREE.BoxGeometry(1,1,1)), ROCKG = (() => { const g = new THREE.IcosahedronGeometry(1,1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1+.16*Math.sin(x*5+z*3)+.12*Math.sin(y*7-x*4); p.setXYZ(i,x*k,y*k*.95,z*k); } return white(g); })();
function buildWorld(seed, planet) {""")
# each world keeps its colours; the town starts one along, at dusk
r("W0 = WORLDS[(planet-1)%4]", "W0 = WORLDS[(planet-1+TOWN)%4]"); r("SKIES[(K.planet-1)%4]", "SKIES[(K.planet-1+TOWN)%4]"); r("K.planet%4 === 0", "(K.planet+TOWN)%4 === 0")
# the title: two places to ride
r('<button id="go" disabled>Loading</button>', '<div class="two"><button id="go" disabled>Loading</button><button id="goT" hidden></button></div>')
r("function start() {\n  if (!home) return; ", "function start(town) {\n  if (!home) return; TOWN = town === 1 ? 1 : 0; BK = TOWN ? 'bestT' : 'best'; ")
r("$('go').onclick = start;", "$('go').onclick = () => start(0);")
r("$('go').textContent = 'Ride';", "{ const g = $('go'), t = $('goT'); g.textContent = 'Canyon'; t.textContent = 'Town'; t.hidden = false; t.onclick = () => { t.blur(); start(1); }; }")
r("</style>\n</head>", "#home .two{display:flex;gap:10px;width:100%}#home .two button{flex:1;min-width:0}#goT{min-height:72px;font:400 34px/1 Anton,Impact,sans-serif;background:#ff7903;color:#26100a;border-radius:10px;letter-spacing:.02em}#goT[hidden]{display:none}@media(max-height:620px){#goT{min-height:60px}}\n</style>\n</head>")
t = tracks.after(t)
sys.path.insert(0, str(HERE.parent)); import version; version.write(t, OUT, "t.onclick = () => { t.blur(); start(1); }; }")
