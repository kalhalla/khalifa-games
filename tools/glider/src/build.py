#!/usr/bin/env python3
"""build.py <outdir> [part=path ...]  live.html + framework + parts. Parts default to this folder's files
(places places_patch launch winch catapult tow dress picker); override e.g. catapult=/home/claude/work/catapult/catapult.js"""
import sys, pathlib, re, subprocess, shutil, importlib.util
D = pathlib.Path(__file__).parent; out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
P = {n: D/(n + ('.py' if n == 'places_patch' else '.js')) for n in 'places places_patch launch winch catapult tow dress picker'.split()}
for a in sys.argv[2:]:
    k, v = a.split('=', 1); assert k in P, k; P[k] = pathlib.Path(v)
rd = lambda n: P[n].read_text(encoding='utf-8').rstrip() + '\n'
h = (D/'live.html').read_text(encoding='utf-8')
def rep(a, b, n=1):
    global h
    assert h.count(a) == n, f'{h.count(a)} matches, wanted {n}: {a[:90]!r}'; h = h.replace(a, b)
# --- strips know about places
rep("function createStrips(THREE, world, opts = {}) {", rd('places') + "\nfunction createStrips(THREE, world, opts = {}) {")
rep("  const strips = new Map();                       // \"ix,iz\" (or \"k\") -> strip | null", """  const strips = new Map();                       // "ix,iz" (or "k", or "p:id") -> strip | null
  const places = (opts.places || []).filter(p => p.k === undefined);   // hand-picked launch sites, generation space
  for (const p of places) { p.sin = Math.sin(p.heading); p.cos = Math.cos(p.heading); }
  const makePlace = p => ({ x: p.x - originX, z: p.z - originZ, heading: p.heading, flat: 0, h: p.h, slope: 0, len: p.len, wid: p.wid, k: 'p:' + p.id, method: p.method, visual: null });
  // outside distance to a place's levelled pad, metres (0 on it)
  const placeDist = (p, gx, gz, eu, ew) => { const rx = gx - p.x, rz = gz - p.z; return Math.hypot(Math.max(0, Math.abs(rx * p.sin + rz * p.cos) - p.len / 2 - eu), Math.max(0, Math.abs(rx * p.cos - rz * p.sin) - p.wid / 2 - ew)); };""")
rep("  function pad(gx, gz, h) {\n", """  function pad(gx, gz, h) {
    for (const p of places) {
      if (Math.abs(gz - p.z) > 400 || Math.abs(gx - p.x) > 400) continue;
      const d = placeDist(p, gx, gz, PAD_L, p.apron || 34);
      if (d < 60) h += (p.h - h) * (1 - sstep(0, 60, d));
    }
    if (AIR) return h;
""")
rep("  function covers(gx, gz, margin = 7) {\n", "  function covers(gx, gz, margin = 7) {\n    for (const p of places) if (Math.abs(gz - p.z) < 400 && placeDist(p, gx, gz, margin, (p.apron || 34) + 4) === 0) return true;\n")
rep("    for (const [key, s] of strips) {\n      if (!needed.has(key))", "    for (const p of places) if (Math.abs(p.z - playerPos.z - originZ) < 2400 && Math.abs(p.x - playerPos.x - originX) < 2400) needed.add('p:' + p.id);\n    for (const [key, s] of strips) {\n      if (!needed.has(key))")
rep("      if (AIR) s = makeAirfield(Number(key));", "      if (key[0] === 'p') s = makePlace(places.find(p => 'p:' + p.id === key));\n      else if (AIR) s = makeAirfield(Number(key));")
rep("  function field(k) { return strips.get(String(k)) || makeAirfield(k); }", "  function field(k) {\n    if (strips.get(String(k))) return strips.get(String(k));\n    if (typeof k === 'string') { const p = places.find(q => 'p:' + q.id === k); return p ? makePlace(p) : null; }\n    return AIR ? makeAirfield(k) : null;\n  }")
rep("    dressAirfield(s, v);\n    s.visual = v;", "    dressAirfield(s, v);\n    s.visual = v;\n    if (s.k !== null && opts.decorate) { s.deco = opts.decorate(s); if (s.deco) group.add(s.deco); }")
rep("    v.kit.visible = !!props && s.k !== null;", "    v.kit.visible = !!props && typeof s.k === 'number';")
rep("    if (!s.visual) return;\n    s.visual.group.visible = false;", "    if (!s.visual) return;\n    if (s.deco) { group.remove(s.deco); s.deco = null; }\n    s.visual.group.visible = false;")
rep("      s.x -= dx; s.z -= dz;\n      if (s.visual) {", "      s.x -= dx; s.z -= dz;\n      if (s.deco) { s.deco.position.x -= dx; s.deco.position.z -= dz; }\n      if (s.visual) {")
rep("const stripOpts = () => ({ seed, wind, props: hprops() });", "const stripOpts = () => ({ seed, wind, props: hprops(), places: seed === 7 ? PLACES[mapId] : null, decorate: s => decorateSite(s) });")
# --- launch section
a = h.index("// ---------- winch launch (highlands)"); b = h.index("function respawn() {")
h = h[:a] + '\n'.join(rd(n) for n in ('launch', 'winch', 'catapult', 'tow', 'dress')) + '\n' + h[b:]
rep("  launch = null; cable.visible = false; cableFall = 0; relFlash = 0; hopFlash = 0;\n  if (mapId === 'highland') armLaunch();\n  else {", "  clearLaunch();\n  if (launchK === null || !armLaunch()) {")
rep("function startGame(id, asDaily, asSchool) {", "function startGame(id, asDaily, asSchool, site) {")
rep("  document.body.classList.toggle('winch', id === 'highland');\n  launchK = 0;                                             // a fresh visit starts at the home field\n", "  document.body.classList.toggle('winch', !school && !daily);\n  launchK = site !== undefined ? site : id === 'highland' ? 0 : null;     // chosen in the site picker\n")
rep("  updateCable(FIXED_DT);\n", "  cullSites();\n")
rep("(crash.on ? crash.timeScale(FIXED_DT) : 1));", "(crash.on ? crash.timeScale(FIXED_DT) : 1)); tickLaunch(FIXED_DT);")
rep("function physicsStep(dt) {\n", "function physicsStep(dt) {\n  trimAfterShot(dt);\n")
rep("function openMenu() {\n", "function openMenu() {\n  clearLaunch();\n")
rep("(vel.dot(F) < 10 && !launch)", "(vel.dot(F) < 10 && !launch)")
# --- menu
rep("    if (e.code === 'Digit1') startGame('alpine', false, true);\n    if (e.code === 'Digit2') startGame('alpine');\n    if (e.code === 'Digit3') startGame('coastal');\n    if (e.code === 'Digit4') startGame('highland');", "    if (sitesFor) { if (e.code === 'Escape' || e.code === 'KeyM' || e.code === 'Backspace') closeSites(); else if (/^Digit[1-9]$/.test(e.code)) { startAudio(); pickSite(+e.code[5] - 1); } return; }\n    if (e.code === 'Digit1') startGame('alpine', false, true);\n    if (e.code === 'Digit2') { openSites('alpine'); return; }\n    if (e.code === 'Digit3') { openSites('coastal'); return; }\n    if (e.code === 'Digit4') { openSites('highland'); return; }")
for m, i in (('Alpine', 'alpine'), ('Coastal', 'coastal'), ('Highland', 'highland')):
    rep(f"$('map{m}').addEventListener('click', () => {{ startAudio(); startGame('{i}'); }});", f"$('map{m}').addEventListener('click', () => {{ startAudio(); openSites('{i}'); }});")
rep("$('mapDaily').addEventListener('click'", rd('picker') + "$('mapDaily').addEventListener('click'")
rep('  <div id="menuHint">1', '''  <div id="sites">
    <div id="sitesTitle"></div><div id="sitesSub">where will you launch from?</div>
    <div id="siteCards"></div>
    <button id="sitesBack">&#8592; worlds</button>
  </div>
  <div id="menuHint">1''')
rep('winch launch · rivers, lochs &amp; sea · airfield to airfield', 'rivers, lochs &amp; sea · winch, tow &amp; catapult')
i = h.index('</style>')
h = h[:i] + '''  #sites { display: none; flex-direction: column; align-items: center; }
  body.sites #sites { display: flex; }
  body.sites #menuCards, body.sites #menuHint { display: none; }
  #sitesTitle { font-size: 20px; font-weight: 700; letter-spacing: .14em; }
  #sitesSub { font-size: 13px; opacity: .75; margin: 4px 0 18px; }
  #siteCards { display: flex; flex-wrap: wrap; justify-content: center; gap: 14px; padding: 0 16px; max-width: 980px; }
  .siteCard { width: 176px; min-height: 150px; padding: 14px 12px; border-radius: 14px; border: 2px solid rgba(255,255,255,.18); background: rgba(12,22,36,.72); color: #fff; font: inherit; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 5px; }
  .siteCard:hover, .siteCard:focus-visible { border-color: #9fdcf5; outline: none; }
  .siteCard svg { width: 40px; height: 40px; fill: none; stroke: #9fdcf5; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
  .siteCard b { font-size: 14px; } .siteCard i { font-style: normal; font-size: 10.5px; letter-spacing: .14em; color: #ffd76a; }
  .siteCard span { font-size: 11.5px; opacity: .8; line-height: 1.35; }
  #sitesBack { margin-top: 16px; padding: 9px 18px; border-radius: 10px; border: 1px solid rgba(255,255,255,.3); background: none; color: #fff; font: inherit; font-size: 13px; cursor: pointer; }
  @media (max-height: 560px), (max-width: 640px) {
    #siteCards { gap: 8px; } #sitesSub { margin-bottom: 8px; }
    .siteCard { width: 150px; min-height: 0; padding: 9px 8px; } .siteCard svg { width: 28px; height: 28px; } .siteCard b { font-size: 12.5px; } .siteCard span { font-size: 10.5px; }
    #sitesBack { margin-top: 10px; }
  }
''' + h[i:]
MOWN = r'''    runway(p, x, z) {                                // mown ground: the runway, and the catapult's track bed (no tufts through the concrete)
      const rx = x - p.x, rz = z - p.z, u = rx * p.sin + rz * p.cos, w = rx * p.cos - rz * p.sin, e = p.wid / 2, far = p.len / 2;
      if (Math.abs(u) < far + 3 && Math.abs(w) < e + 3) return true;
      return !p.tow && u > far - 67 && u < far + 2 && Math.abs(w + e + Math.min(8, p.hw - e - 14.5)) < (u < far - 41 ? 4.8 : 2.4);
    },'''
RUNWAY = r'''    runway(p, x, z) { const rx = x - p.x, rz = z - p.z; return Math.abs(rx * p.sin + rz * p.cos) < p.len / 2 + 3 && Math.abs(rx * p.cos - rz * p.sin) < p.wid / 2 + 3; },'''
def dress_edits():
    exec(compile(DRESS_EDITS, 'dress_edits', 'exec'), {'rep': rep})
DRESS_EDITS = r'''rep("(p.apron || 34) + 4) === 0) return true;\n", """(p.apron || 34) + 4) === 0) return true;
    for (const p of places) { const u = (gx - p.x) * p.sin + (gz - p.z) * p.cos, w = (gx - p.x) * p.cos - (gz - p.z) * p.sin; if (w > 0 && w < p.wid / 2 + 40 + margin - 7 && u > -p.len / 2 - margin && u < 12 + margin) return true; }   // the club's ground, left of the near half
""")
rep("    if (km) for (let i = 0; i < 2; i++) { const m = km[i];", "    if (ns && ns.dist < 500 && ns.strip.deco) for (const o of ns.strip.deco.children) if (o.userData.boxes) for (const b of o.userData.boxes) solids.push(dressBox(ns.strip, b));\n    if (km) for (let i = 0; i < 2; i++) { const m = km[i];")
rep("const DRESS = { HOME: false };", "const DRESS = { HOME: true }; ")
rep("    KIT.forEach(([name, along, across, yaw, sc], i) => {\n", "    KIT.forEach(([name, along, across, yaw, sc], i) => {\n      if (name !== 'winchTruck' && DRESS.HOME) return;            // dressSite builds the rest\n")
'''
sp = importlib.util.spec_from_file_location('pp', P['places_patch']); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
m.apply(rep, lambda: h)
# --- airfield buildings: solid, clear of trees, and in charge of the numbered highland fields too
if 'dressBox' in h:
    dress_edits()
    if h.count(RUNWAY) == 1: rep(RUNWAY, MOWN)
    rep("      m.position.set(x, world.height(x, z), z);\n      m.rotation.set(0, s.heading + yaw, 0);", "      m.visible = !(name === 'winchTruck' && (PLACES.highland || []).some(p => p.k === s.k && p.method !== 'winch'));\n      m.position.set(x, world.height(x, z), z);\n      m.rotation.set(0, s.heading + yaw, 0);")
(out/'index.html').write_text(h, encoding='utf-8'); shutil.copy(D.parents[2]/'glider/three.module.min.js', out)
t = out/'.check.mjs'; t.write_text(re.search(r'<script type="module">(.*?)</script>', h, re.S).group(1), encoding='utf-8')
subprocess.run(['node', '--check', t], check=True); t.unlink(); print('built', len(h), 'syntax ok')
