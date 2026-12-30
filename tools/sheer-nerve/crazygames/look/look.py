"""The look of the CrazyGames build: light, sky, ground, plants, stones, markers and dust. Patches the text of the page; the ride itself is not touched."""
import pathlib, re
HERE = pathlib.Path(__file__).resolve().parent
def apply(t):
    F = {n: (HERE/n).read_text() for n in ('buttes.js', 'materials.js', 'side.js', 'world.js', 'props.js', 'view.js')}
    def r(old, new, n=1):
        nonlocal t
        assert t.count(old) == n, f'look: {t.count(old)} matches for: {old[:90]}'
        t = t.replace(old, new)
    def span(a, b, new):   # everything from a up to (not including) b
        nonlocal t
        assert t.count(a) == 1, f'look: {t.count(a)} matches for: {a[:80]}'
        i = t.index(a); j = t.index(b, i); t = t[:i] + new + t[j:]
    for part in F['view.js'].split('/*@@*/')[1:]:
        name, body = part.split('\n', 1); F[name.strip()] = body
    span("function side(s, d, x, z) {", "const land = (s, d, x, z)", F['side.js'])
    span("// sky, then rock dark, rock mid", "/* ---------- world meshes", F['materials.js'] + "\n")
    r("const out = [.9, 2.4, 4.5, 7, 10, 14, 19, 26, 36, 52, 80, 125, 200], cols = [];\n", "\x00")
    span("  \x00", "/* ---------- the bike ---------- */", F['world.js'] + "\n")
    r("const FACET = [0, .9, 2.4, 4.5, 7, 10, 14, 19, 26, 36, 52, 80];", "")
    r("s += s < 0 || s > K.end ? 5 : 1.6) set.add(s);", "s += s < 0 || s > K.end ? 6 : 2) set.add(s);")
    r("let chunks = [];", "let chunks = []; const FACET = [0, .45, 1.1, 2, 3.1, 4.4, 6, 8, 10.3, 13, 16, 20, 25, 32, 42, 56, 76];   // where the ground has points beyond the edge")
    r("a <= 0 || a >= 80) return land", "a <= 0 || a >= 76) return land")
    r(" M.block.color.copy(W0[1]).lerp(W0[2], .5);", "")
    # colours are kept as light, not as screen values, so sun and shade behave
    r("c.setHex(typeof col === 'function' ? col(p.getX(i),p.getY(i),p.getZ(i)) : col); C.push", "c.setHex(typeof col === 'function' ? col(p.getX(i),p.getY(i),p.getZ(i)) : col).convertSRGBToLinear(); C.push")
    r("C[i] = HERO.pal[c[i/3|0]*3+i%3]/255; }", "C[i] = Math.pow(HERO.pal[c[i/3|0]*3+i%3]/255, 2.2); }")
    r("g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.length).fill(.577),3));", F['CLOTH'])
    r("vertexColors:true, skinning:true, flatShading:true, side:THREE.DoubleSide, shininess:22, specular:0x222222", "vertexColors:true, skinning:true, side:THREE.DoubleSide, shininess:14, specular:0x15130f")
    r("const J = { hips:new THREE.Object3D()", F['props.js'] + "const J = { hips:new THREE.Object3D()")
    # ---- picture
    span("  scene.background.lerpColors(", "  // time to land drives", F['LIGHTS'])
    span("  const gy = H(s)+side(s, R.d, W.x, W.z)", "  for (const q of chunks)", F['SHADE'])
    r("for (const q of chunks) q.m.visible = S.B < 4 || (q.b > s-70 && q.a < s+(V.cave > .5 ? 60 : 340));", "for (const q of chunks) q.m.visible = q.b > s-(q.prop ? 30 : 70) && q.a < s+(V.cave > .97 ? q.prop ? 0 : 90 : q.prop ? thin ? 60 : LOW ? 110 : 165 : 320), q.m.renderOrder = q.prop ? q.m.renderOrder : 1+Math.max(0, (q.a-s)/20|0);")
    r("function mote(x,y,z,", F['DUST'] + "function mote(x,y,z,") if 'DUST' in F else None
    span("const dust = new THREE.Points(dg, new THREE.ShaderMaterial({ uniforms:DU", "dust.frustumCulled = false;", F['DUSTMAT'])
    r("DU.uDust.value.copy(U.uC.value[3]);", "DU.uDust.value.copy(U.uC.value[3]); DU.uLit.value = V.sun||0;")
    r("uDim:{ value:1 } };", "uDim:{ value:1 }, uLit:{ value:1 } };")
    # where you will come down: two brushed marks on the slope, with a soft edge like the take-off
    r("for (const x of [-2.4,2.4]) {", F['MARKS'] + "for (const x of [-2.4,2.4]) {")
    r("M.mark.color.setHex(ok ? 0xffffff : 0x222222)", "M.mark.color.setHex(ok ? 0xffffff : 0xff7903), M.mark.opacity = ok ? .96 : .8")
    r("else if (R.burst) V.pb = S.P*.6;", "else if (R.burst) V.pb = S.P*.6; if (up && cam.aspect > 1) V.pb = Math.min(V.pb, S.P*.82);")
    r("$('by').getBoundingClientRect().bottom+8", "$('by').getBoundingClientRect().bottom+26")
    r("[slab(.2,.17,.012,...f([0,.94,-.43]),.15),c.white]]", "[slab(.2,.17,.012,...f([0,.94,-.43]),.15),c.white], ...[[.062,.018,.012,.075],[.018,.0,.012,.11],[.040,-.006,.058,.012],[-.040,.045,.052,.012],[-.040,.0,.052,.012],[-.040,-.045,.052,.012],[-.060,.022,.012,.045],[-.020,-.022,.012,.045]].map(([x,y,w,h]) => [slab(w,h,.006,...f([x,.94+y,-.4385+y*.15]),.15),c.black])]")
    # the pull-back at the lip and the return before landing move like something with weight, instead of starting at full speed
    r("V.k += (want-V.k)*ease(want ? 3.2 : 4.5);", "{ const w = want ? 5.6 : 7.8; V.kv = (V.kv||0)+(w*w*(want-V.k)-2*w*(V.kv||0))*dt; V.k = clamp(V.k+V.kv*dt, 0, 1); }")
    r("if (R.hit && k > .01) {", "if (R.hit && k > .001) {"); r("q.z), .3*k); }", "q.z), .3*k*k*(3-2*k)); }")
    r("V.k = burst ? .5 : 0;", "V.k = burst ? .5 : 0; V.kv = 0;")
    # a broken marker is the same marker
    r("m = new THREE.Mesh(new THREE.BoxGeometry(p.w/SC, t, .16/SC).translate(0,t/2,0), phong(0xfff6e6)); m.scale.setScalar(SC);", "g = PROPS[['stake','boardL','boardR'][p.kind]].clone().scale(p.w/SC, t, .16/SC), m = new THREE.Mesh(g, new THREE.MeshPhongMaterial({ vertexColors:true, shininess:4 })); m.scale.setScalar(SC); m.layers.enable(1);")
    r("K.pm.setMatrixAt(p.i, new THREE.Matrix4().makeScale(0,0,0)); K.pm.instanceMatrix.needsUpdate = true;", "const m = K.pm[p.kind]; m.setMatrixAt(p.i, new THREE.Matrix4().makeScale(0,0,0)); m.instanceMatrix.needsUpdate = true;")
    r("if (!window.PD.blind) renderer.render(scene, cam);", "if (!window.PD.blind) picture();")
    r("draw:() => renderer.render(scene, cam)", "draw:() => picture(), U, SKYU, renderer, scene, hAt:(x,z) => hAt(x,z), dome, sunAt:(x,y,z) => sunAt(x,y,z)")
    r("  tick(Math.min(ms/1000, .05));", "  relief(ms); tick(Math.min(ms/1000, .05));")
    r("function tick(dt) {", F['WARM'] + F['buttes.js'] + F['PICTURE'] + "function tick(dt) {")
    assert "phong(" not in t, 'an old material is still in use'
    return t
