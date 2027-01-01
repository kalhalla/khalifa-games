/* ---------- what the town is made of. One shader paints walls, windows, murals, tin roofs, fences, crowds and the road, so a whole street is a handful of draws.
   Colours are worked out as you see them and turned into light by toLin(). FINISH is the page's own lighting. ---------- */
const TXT = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0,0,1024,128); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 italic 104px Impact, "Arial Black", sans-serif'; x.fillText('SKINNY RIDGE', 512, 68); const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
const TGLSL = `
float h1(vec2 p){ p = fract(p*vec2(.1031,.1130)); p += dot(p, p.yx+33.33); return fract((p.x+p.y)*p.x); }
float n1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x), mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x), f.y); }
float bx(vec2 p, vec2 c, vec2 r, float e){ vec2 q = abs(p-c)-r; return 1.-smoothstep(-e, e, max(q.x,q.y)); }
vec3 paintOf(float h){ h = fract(h)*9.; return h < 1. ? vec3(.91,.30,.22) : h < 2. ? vec3(.97,.72,.16) : h < 3. ? vec3(.10,.60,.66) : h < 4. ? vec3(.93,.36,.58) : h < 5. ? vec3(.20,.36,.70) : h < 6. ? vec3(.42,.70,.34) : h < 7. ? vec3(.50,.30,.62) : h < 8. ? vec3(.96,.93,.86) : vec3(.12,.13,.16); }
// a mural: big loose shapes, flat colour, a dark outline. Every wall gets its own
vec3 mural(vec2 p, float id, float px){ vec2 w = p + .35*vec2(n1(p*.9+id*7.), n1(p*.9-id*5.)); vec3 c = paintOf(id*.137); float e = px*1.2+.01;
  for (int i = 0; i < 6; i++) { float k = float(i), a = h1(vec2(id,k)), b = h1(vec2(k,id+3.)), r = .45+1.1*h1(vec2(id+k,9.)); vec2 o = vec2(fract(a*7.)*9.-4.5, .3+2.3*b), q = w-o; float d = mod(k,3.) < 1. ? length(q)-r : mod(k,3.) < 2. ? abs(q.y-.5*sin(q.x*1.7+a*6.))-.22-.2*b : max(abs(q.x*.8+q.y*.6), abs(q.y*.8-q.x*.6))-r*.55;
    c = mix(c, vec3(.07), 1.-smoothstep(0., e, abs(d)-.045)); c = mix(c, paintOf(id*.137+.11+k*.23+a), 1.-smoothstep(-e-.03, -.03, d)); c = mix(c, vec3(.97,.94,.88), (1.-smoothstep(0., e, abs(d+.16)-.02))*step(.5,a)); }
  return c; }`;
const TVERT = BEND + `attribute vec3 color, aTint; attribute float aSun; attribute vec2 aKind; varying vec3 vN, vC, vP, vT, vNl, vBent, vSz; varying float vS; varying vec2 vK; uniform float uTime;
  void main(){ mat4 m = modelMatrix*instanceMatrix; vSz = vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vec3 q = position; if (aKind.x > 4.5 && aKind.x < 5.5) { float j = fract(aKind.y*7.7); q.y += step(.45,j)*.11*abs(sin(uTime*(5.+3.*j)+aKind.y*9.)); q.x += .03*sin(uTime*2.+aKind.y*20.)*position.y; }
  vec3 b0 = (m*vec4(0.,0.,0.,1.)).xyz, w0 = (m*vec4(q,1.)).xyz, wp = bend(b0, w0-b0); vFlat = w0; vSD = aSD; vBent = wp; vP = position*vSz; vNl = normal; vN = normalize(mat3(m)*(normal/max(vSz*vSz,vec3(1e-4)))); vC = color; vT = aTint; vS = aSun; vK = aKind; gl_Position = projectionMatrix*viewMatrix*vec4(wp,1.); }`;
const TFRAG = `varying vec3 vFlat, vN, vC, vP, vT, vNl, vBent, vSz; varying vec2 vSD, vK; varying float vS; uniform sampler2D uTxt;` + TGLSL + `
  void main(){ vec3 n = normalize(vN), c = vT; if (!gl_FrontFacing) n = -n; float k = floor(vK.x+.5), id = floor(vK.y*8.+.5)/8., ao = 1., sunV = vS, glow = 0.; bool up = abs(vNl.y) > .5, endF = abs(vNl.z) > .5;
    vec2 f = vec2(endF ? vP.x : vP.z, vP.y+vSz.y*.5); float px = max(length(vec2(dFdx(f.x),dFdy(f.x))), length(vec2(dFdx(f.y),dFdy(f.y)))), det = 1.-smoothstep(.03,.14,px), W = endF ? vSz.x : vSz.z;
    if (k == 1. || k == 2. || k == 11.) {
      if (up) c = vec3(.42,.38,.36);
      else {
        float base = k == 11. ? 0. : 3., y = f.y-base, st = floor(y/2.8), yy = y-st*2.8, cols = max(1.,floor((W-.5)/(k == 11. ? 2.6 : 1.95))), cw = (W-.3)/cols, x = f.x+W*.5-.15, cx = floor(x/cw), xx = x-(cx+.5)*cw, e = px*.8+.004, hh = h1(vec2(cx+id*13.,st+id*3.+(endF ? 5. : 0.)));
        c *= .93+.14*n1(f*vec2(.7,.3)+id*9.); c *= 1.-.22*smoothstep(.45,.8,n1(vec2(f.x*1.6+id*5.,f.y*.22)))*(1.-.5*step(11.,k)); 
        if (k == 1.) { float r = sin(f.x*26.); c *= 1.+.10*r*det; c = mix(c, vec3(.50,.30,.19), .55*smoothstep(.62,.80,n1(f*vec2(.9,.5)+id*31.))); c *= 1.-.25*(1.-smoothstep(0.,.03+px,abs(yy-2.72))); }
        bool door = st < .5 && !endF && h1(vec2(cx,id)) > .55; float top = vSz.y-base;
        if (k == 2. && st < .5) c = mix(c, mural(vec2(f.x,y), id+(endF ? 40. : 0.), px), step(y,2.62)*(1.-.0*det));
        bool art = k == 2. && st < .5;
        if (y > 0. && y+.9 < top && !(art && !door)) {
          vec2 wr = door ? vec2(.50,1.08) : vec2(k == 11. ? .95 : .44,k == 11. ? .72 : .60), wc = vec2(0., door ? 1.08 : 1.55); float fr = bx(vec2(xx,yy),wc,wr+.09,e), gl = bx(vec2(xx,yy),wc,wr,e);
          vec3 glass = mix(vec3(.13,.17,.21), vec3(.55,.68,.80), smoothstep(.2,1.,(yy-.9)/1.3+.35*h1(vec2(hh,3.))-.25)); if (fract(hh*7.) > .6) glass = mix(glass, paintOf(hh*3.)*.8+.15, step(abs(xx),.44)*step(abs(xx)+.02,.44)*step(.20,abs(xx))); if (door) glass = paintOf(hh*5.+id)*.62*(1.-.25*bx(vec2(xx,yy),vec2(0.,1.5),vec2(.3,.35),e)); 
          float bars = door ? 0. : max(1.-smoothstep(.02,.02+e,abs(xx)), 1.-smoothstep(.02,.02+e,abs(yy-1.72)));
          c = mix(c, k == 11. ? vec3(.80,.80,.78) : mix(vec3(.94,.92,.87), paintOf(id*.77)*.9, step(.6,fract(id*3.3))), fr); c = mix(c, mix(glass, vec3(.92,.90,.85), bars*.9), gl); c *= 1.-.35*bx(vec2(xx,yy),wc+vec2(0.,wr.y+.02),vec2(wr.x+.02,.10),e)*gl; }
        c *= mix(.72,1.,smoothstep(0.,.5,y+.15)); ao = mix(.75,1.,smoothstep(-.2,2.5,y)); c *= 1.-.30*smoothstep(top-.28,top-.05,y);
      } }
    else if (k == 3.) { float r = sin((endF ? vP.x : vP.z)*17.); c *= 1.+.12*r*det; c = mix(c, vec3(.47,.25,.15), .8*smoothstep(.50,.72,n1(vFlat.xz*.55+id*9.)+.25*n1(vFlat.xz*2.3))); }
    else if (k == 4.) { float e = px; vec2 q = vec2(f.x+W*.5, f.y); float b = abs(fract(q.x/.145)-.5)*.145, rail = min(min(abs(q.y-.16),abs(q.y-vSz.y+.04)), min(q.x,W-q.x)); if (!up && min(rail-.028, b-.012) > e*.6 && px < .10) discard; if (!up && px >= .10 && rail > .03+px*.6 && mod(floor(gl_FragCoord.x*.5)+floor(gl_FragCoord.y*.5),2.) > .5) discard; }
    else if (k == 5.) { float a = vC.r; c = a < .15 ? vec3(.13,.14,.18)+.25*paintOf(id*3.1)*step(.5,fract(id*5.)) : a < .35 ? paintOf(id*7.3)*.9+.06 : a < .55 ? mix(vec3(.93,.74,.60),vec3(.52,.34,.24),fract(id*11.)) : a < .75 ? mix(vec3(.10,.08,.07), paintOf(id*4.9), step(.55,fract(id*13.))) : vec3(.10,.11,.13); ao = mix(.55,1.,smoothstep(0.,1.2,f.y)); }
    else if (k == 6.) { float L = 5.2, u = (f.x+W*.5)/L*((endF ? vNl.z : -vNl.x) > 0. ? 1. : -1.); vec3 a = paintOf(id*.31); if (!up) c = mix(a, a.r+a.g+a.b > 1.9 ? vec3(.08) : vec3(1.), texture2D(uTxt, vec2(u, f.y/vSz.y)).r); else c = a*.8; }
    else if (k == 7.) { float r = sin(f.x*21.); if (!up) c *= 1.+.17*r*(1.-smoothstep(.05,.2,px)); c *= .84+.24*n1(f*1.3+id); c *= 1.-.45*(1.-smoothstep(.05,.10,min(f.y,vSz.y-f.y)))*float(!up); }
    else if (k == 8.) { vec2 q = f*vec2(1.5,2.3); q.x += .5*mod(floor(q.y),2.); vec2 g = abs(fract(q+.12*n1(q*2.))-.5); c *= (.70+.5*h1(floor(q)+id))*mix(1.,1.-.6*smoothstep(.40,.48,max(g.x,g.y)),det); }
    else if (k == 9.) glow = 1.;
    else if (k == 10.) { float q = endF ? f.y : vP.x; c *= .9+.2*n1(vFlat.xz*3.); c = mix(c, c*.35, step(.86,fract(vP.z*2.6))*det*float(up)); }
    vec3 alb = toLin(clamp(c,0.,1.)); if (glow > .5) { gl_FragColor = vec4(alb*1.7,1.); } else `;
/* the road: patched tarmac, cobbles or concrete, kerb and pavement, a black ramp before every jump, and the strip that turns red */
const RVERT = BEND + `attribute vec4 aRoad; varying vec4 vR; varying vec3 vN, vBent; void main(){ vec3 w0 = (modelMatrix*vec4(position,1.)).xyz, wp = bend(w0, vec3(0.)); vFlat = w0; vSD = aSD; vR = aRoad; vN = normal; vBent = wp; gl_Position = projectionMatrix*viewMatrix*vec4(wp,1.); }`;
const RFRAG = `varying vec3 vFlat, vN, vBent; varying vec2 vSD; varying vec4 vR; uniform vec4 uLips; uniform sampler2D uTxt; uniform float uTime;` + TGLSL + `
  void main(){ vec3 n = normalize(vN), c; float s = vSD.x, d = vSD.y, a = abs(d), w = vR.x, kind = floor(vR.y+.5), dark = vR.z, E = vR.w, ao = 1., px = max(length(vec2(dFdx(s),dFdy(s))), length(vec2(dFdx(d),dFdy(d)))), det = 1.-smoothstep(.02,.10,px), mid = 1.-smoothstep(.10,.6,px), glow = 0.;
    vec2 p = vec2(d,s); float g = n1(p*5.)*.5+n1(p*17.)*.5, big = n1(p*.35);
    if (kind == 1.) { vec2 q = p*vec2(5.6,4.4); q.x += .5*mod(floor(q.y),2.); vec2 f = abs(fract(q)-.5); c = vec3(.47,.45,.43)*(.72+.5*h1(floor(q)))*(.85+.3*big); c = mix(c, vec3(.20,.19,.18), smoothstep(.36,.48,max(f.x,f.y))*det*.9); }
    else if (kind == 2.) { vec2 q = p/vec2(2.1,2.6); vec2 f = abs(fract(q)-.5)*vec2(2.1,2.6); c = vec3(.66,.64,.60)*(.86+.16*h1(floor(q)))*(.84+.3*big); c = mix(c, vec3(.33), (1.-smoothstep(.02,.05+px,min(1.05-f.x,1.3-f.y)))*mid); }
    else if (kind == 3.) { float q = d*5.2; c = vec3(.52,.34,.20)*(.75+.45*h1(vec2(floor(q),floor(s*.4+h1(vec2(floor(q),3.))*5.)))); c *= 1.-.5*smoothstep(.44,.49,abs(fract(q)-.5))*det; }
    else if (kind == 6.) { c = vec3(.90,.79,.58)*(.90+.16*big); c *= 1.-.10*(1.-smoothstep(.0,.5,abs(fract(s*1.1+1.4*n1(p*.5))-.5)*2.))*det; c *= 1.-.09*smoothstep(.45,.85,n1(p*2.7))*mid; float wl = w+2.5*(n1(p*vec2(.11,.2))-.5)*2., sw = 7.+3.*sin(uTime*.7+d*.045)+2.*(n1(vec2(d*.22,uTime*.15))-.5)*2.; c = mix(c, vec3(.55,.47,.36), 1.-smoothstep(12.,21.,wl)); float wa = 1.-smoothstep(sw-.3,sw,wl); c = mix(c, mix(vec3(.45,.74,.70),vec3(.20,.56,.60),smoothstep(6.,0.,w)), wa*.85); c = mix(c, vec3(.97), (1.-smoothstep(.1,.9,abs(wl-sw)))*.9+wa*smoothstep(.56,.72,n1(vec2(d*.5,s*.9+uTime*.6)))*.6); }
    else if (kind == 7.) { float f = smoothstep(.55,.75,n1(vec2(d*2.2,s*.28+uTime*1.5))); c = mix(vec3(.13,.55,.58), vec3(.90,.98,.97), f*.75); c = mix(c, vec3(.78,.95,.94), 1.-exp(-length(vBent-cameraPosition)*.012)); glow = 1.; }
    else if (kind == 8.) { float q = fract((s+a*.95)/2.7), pl = fract(s*3.1); c = mix(vec3(.11,.10,.11), vec3(1.,.47,.02), smoothstep(.44-px*.4,.44+px*.4,q)*(1.-smoothstep(.97-px*.4,.97+px*.1,q))); c *= 1.-.28*smoothstep(.43,.5,abs(pl-.5))*det; c = mix(c, vec3(.96,.94,.88), smoothstep(E-.26,E-.24,a)); }
    else if (kind == 5.) { c = vec3(.62,.33,.25)*(.8+.35*big); c *= 1.+.16*sin(d*15.)*det; c = mix(c, vec3(.74,.72,.68), .35*smoothstep(.5,.8,n1(p*.8))); }
    else { c = vec3(.385,.385,.395)*(.84+.30*big); vec2 q = p/vec2(2.7,6.3); q.x += .37*floor(q.y); float h = h1(floor(q)+3.); vec2 f = fract(q); if (h > .62) { float in1 = step(.08,f.x)*step(f.x,.62+.3*h)*step(.1,f.y)*step(f.y,.4+.5*h); c = mix(c, h > .82 ? vec3(.27,.27,.285) : vec3(.47,.465,.45), in1*.85); }
      float cr = abs(n1(p*.9+4.)-.5)+.25*abs(n1(p*3.1)-.5); c = mix(c, vec3(.20), (1.-smoothstep(.008,.02+px*.4,cr))*.75*mid);
      vec2 m = vec2(d-1.4*sign(h1(vec2(floor(s/31.),2.))-.5), mod(s,31.)-14.); float mr = length(m); c = mix(c, vec3(.25,.24,.23)*(1.+.5*step(.5,fract((m.x+m.y)*5.))*det), 1.-smoothstep(.40,.42+px,mr)); c = mix(c, vec3(.84,.83,.78), .62*(1.-smoothstep(.05,.06+px,abs(a-w+.22)))*step(.32,n1(p*2.2))*mid); }
    c *= .84+.30*g*mix(.5,1.,det);
    // tyre marks down the middle where everyone rides
    c *= 1.-.16*(1.-smoothstep(.15,.9,abs(d+.5*sin(s*.06))))*mid;
    // kerb and pavement
    if (kind < 2.5) { float k0 = w+.34, kb = smoothstep(k0-.02-px,k0,a)*(1.-smoothstep(k0+.17,k0+.19+px,a)), pv = smoothstep(k0+.17,k0+.19+px,a); vec2 q = vec2(a,s)/vec2(.9,1.1), f = abs(fract(q)-.5); vec3 slab = vec3(.60,.58,.545)*(.84+.24*h1(floor(q)))*(.84+.3*big); slab = mix(slab, vec3(.36), smoothstep(.465,.49,max(f.x,f.y))*mid*.8); c = mix(c, slab, pv); c = mix(c, mod(floor(s/2.2),2.) < .5 ? vec3(.93,.91,.86) : vec3(.90,.72,.18), kb); c *= 1.-.45*smoothstep(k0-.35,k0-.02,a)*(1.-smoothstep(k0-.02,k0,a)); }
    // black ply ramps with a bright lip
    if (kind == 4.) { c = vec3(.115,.115,.125)*(.8+.5*g); c = mix(c, vec3(.045), step(.95,fract(s/1.22))*mid); c = mix(c, vec3(.05), step(.97,fract(d/1.22+.5))*mid); if (a > w+.2) c = mix(c, mod(floor((s+a)*1.6),2.) < .5 ? vec3(.95,.76,.12) : vec3(.08), step(a,w+.75)); }
    float l0 = step(uLips.x-6.,s)*step(s,uLips.x+.05), l1 = step(uLips.y-6.,s)*step(s,uLips.y+.05), lip = max(l0,l1)*(1.-smoothstep(w-.3,w-.25+px,a)); vec3 lc = mix(vec3(.97), vec3(.90,.07,.04), l0*uLips.z); float chev = step(.5, fract((s+a*.8)*.5)); c = mix(c, mix(lc, lc*.80, chev), lip); 
    // the houses on the sunny side throw a broken shadow across the street
    if (kind > 5.5) ao = 1.; float b = floor(s/6.4), sh = smoothstep(-.10-px,.10+px, d-(-E-1.9 + 4.6*h1(vec2(b,7.))+.9*step(.5,h1(vec2(b,2.))))), sunV = kind >= 5. || lip > .5 ? 1. : mix(.0,1.,sh); ao = mix(.80,1.,smoothstep(0.,2.2,abs(a-E-1.9))); sunV *= step(.97,dark); ao *= dark;
    if (kind > 5.5) ao = 1.; vec3 alb = toLin(clamp(c,0.,1.)); if (glow > .5) gl_FragColor = vec4(alb,1.); else `;
U.uTxt = { value:TXT }; /* the sea: open water behind, the face of the wave, and the barrel you ride through. aRoad is what it is, how far up, and how far from the hole */
const SVERT = BEND + `attribute vec4 aRoad; uniform float uTime; varying vec4 vR; varying vec3 vN, vBent; void main(){ vec3 w0 = (modelMatrix*vec4(position,1.)).xyz; if (aRoad.x < 1.5) w0.y += .28*aRoad.y*smoothstep(.2,6.,aRoad.w)*sin(uTime*1.4+aSD.y*.16); vec3 wp = bend(w0, vec3(0.)); vFlat = w0; vSD = aSD; vR = aRoad; vN = normal; vBent = wp; gl_Position = projectionMatrix*viewMatrix*vec4(wp,1.); }`;
const SFRAG = `varying vec3 vFlat, vN, vBent; varying vec2 vSD; varying vec4 vR; uniform float uTime;` + TGLSL + `
  void main(){ vec3 n = normalize(vN), c; if (!gl_FrontFacing) n = -n; n = normalize(mix(n, normalize(vec3(-.6,.75,.2)), .72)); float kind = floor(vR.x+.5), t = vR.y, d = vSD.y, s = vSD.x, glow = 0., ao = 1., sunV = 1., far = length(vBent-cameraPosition);
    if (kind < .5) { float q = n1(vec2(d*.10,s*.34-uTime*.5))*.6+n1(vec2(d*.42,s*1.1-uTime*.9))*.4; c = mix(vec3(.05,.34,.45), vec3(.24,.66,.70), smoothstep(.35,.72,q)); c = mix(c, vec3(.96), smoothstep(.70,.80,q+.35*t)); }
    else if (kind < 1.5) { float e = 1.-smoothstep(.0,1.,t), st = n1(vec2(d*1.5+2.*n1(vec2(d*.2,t*2.)), t*3.4-uTime*.9)), fi = n1(vec2(d*5.,t*9.-uTime*1.6)); c = mix(vec3(.03,.33,.42), vec3(.25,.80,.76), smoothstep(.25,.95,t)); c = mix(c, vec3(.62,.95,.90), .5*smoothstep(.52,.74,st)); c *= .86+.28*fi;
      float foam = smoothstep(.80,.97,t+.28*(fi-.5)) + (1.-smoothstep(.02,.20,t+.22*(st-.5))) + (1.-smoothstep(.25,1.3,vR.w+.9*(fi-.5))) + .5*smoothstep(.74,.86,st); c = mix(c, vec3(.97,.99,.98)*(.90+.12*fi), clamp(foam,0.,1.)); }
    else { float a = vR.y, u = a*7.+s*.10, st = n1(vec2(u,s*.16-uTime*2.2)), fi = n1(vec2(u*3.,s*.5-uTime*4.)); c = mix(vec3(.05,.42,.48), vec3(.42,.90,.84), smoothstep(.1,1.,sin(a*3.1416))*(.65+.6*st)); c = mix(c, vec3(.94,1.,.98), .75*smoothstep(.60,.80,st*.7+fi*.35)); c = mix(c, vec3(.97), 1.-smoothstep(.0,.10,min(a,1.-a)+.06*(fi-.5))); c = mix(c, vec3(.78,.95,.94), 1.-exp(-far*.012)); glow = 1.; }
    vec3 alb = toLin(clamp(c,0.,1.)); if (glow > .5) gl_FragColor = vec4(alb,1.); else `;
M.sea = townMat(SVERT, SFRAG, { side:THREE.DoubleSide }); M.town = townMat(TVERT, TFRAG, { side:THREE.DoubleSide }); M.road = townMat(RVERT, RFRAG, { side:THREE.DoubleSide });
/* the few shapes everything is built from */
const TGEO = (() => { const plain = (g, col) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, c = new Float32Array(n*3).fill(col === undefined ? 1 : col); g.setAttribute('color', new THREE.BufferAttribute(c,3)); g.deleteAttribute('uv'); return g; };
  const join = l => { const P=[],N=[],C=[]; for (const g of l) { P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); C.push(...g.attributes.color.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); return g; };
  const b = (x,y,z,w,h,l,c,rx=0,rz=0) => plain(new THREE.BoxGeometry(w,h,l).rotateX(rx).rotateZ(rz).translate(x,y,z), c);
  const gable = (() => { const g = new THREE.BufferGeometry(), v = [[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5],[0,1,-.5],[0,1,.5]], t = [[0,3,5],[0,5,4],[2,1,4],[2,4,5],[1,0,4],[3,2,5]], P = []; t.forEach(f => f.forEach(i => P.push(...v[i]))); g.setAttribute('position', new THREE.Float32BufferAttribute(P,3)); g.computeVertexNormals(); return plain(g); })();
  // somebody watching: legs, top, head, hair, arms. One with a phone up, one cheering
  const body = (up) => [b(0,.40,0,.30,.80,.20,.1), b(0,1.06,0,.42,.56,.24,.3), b(0,1.50,0,.21,.24,.22,.5), b(0,1.61,.02,.24,.12,.25,.7), ...(up ? [b(-.27,1.52,-.06,.11,.62,.11,.5,0,.2), b(.27,1.52,-.06,.11,.62,.11,.5,0,-.2)] : [b(-.13,1.28,-.22,.11,.11,.42,.3), b(.13,1.28,-.22,.11,.11,.42,.3), b(0,1.42,-.42,.16,.20,.03,.9)])];
  return { b:plain(new THREE.BoxGeometry(1,1,1)), c:plain(new THREE.ConeGeometry(.5,1,8)), g:gable, p:join(body(false)), q:join(body(true)) }; })();
