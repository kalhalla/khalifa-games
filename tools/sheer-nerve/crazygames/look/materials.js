/* ---------- the look: one sun, one sky, one set of colours for everything ---------- */
const lin = h => new THREE.Color(h).convertSRGBToLinear(), LOW = Math.min(screen.width, screen.height) < 380;
// rock dark, mid, pale, trail; sky top, middle, horizon; sun, sky light, bounce; far rock, near rock; sage, dry grass, juniper; cloud, stars
const LOOKS = [
  { rock:[0x7a2f20,0xb0553a,0xe0b490,0xc98a66], sky:[0x1f5fb0,0x6aa6da,0xdccfc4], sun:0xffe6c0, sunI:2.75, amb:0x8fb4dd, ambI:.78, gnd:0xb5673f, mesa:[0xa76f68,0xb4583a], sage:0x7f8a68, grass:0xc9a055, tree:0x505636, cloud:.55, stars:0, body:[.17,.20,.040,0,0xf4f0ea,0xb8c0cc] },
  { rock:[0x55283c,0x8f4a4c,0xd9a68e,0xc08a70], sky:[0x3d4b98,0xb58aae,0xffcaa0], sun:0xffc79c, sunI:2.6, amb:0x9a96d6, ambI:.85, gnd:0xa35a55, mesa:[0x8a5a83,0x92465a], sage:0x857f86, grass:0xe0a066, tree:0x4a4148, cloud:.42, stars:0, body:[.17,.17,.120,0,0xe8b59a,0xb06a78] },
  { rock:[0x5f5140,0x9c8562,0xe6dac0,0xc9b48c], sky:[0x2a7f98,0x86c0c2,0xe9e4cf], sun:0xffeed0, sunI:2.6, amb:0x9cc4d6, ambI:.8, gnd:0xa88a50, mesa:[0x9c9a72,0xb08e52], sage:0x7d8f68, grass:0xe6d080, tree:0x46603c, cloud:.45, stars:0, body:[-.15,.19,.078,1,0xd9e8dc,0x7fb0ac] },
  { rock:[0x332c40,0x5f5468,0xbdb2b4,0xa8988c], sky:[0x080d26,0x1f3166,0x6f7fb4], sun:0xdfe6ff, sunI:2.0, amb:0x5f7cc4, ambI:.75, gnd:0x4a4468, mesa:[0x40507e,0x3c3f62], sage:0x6a78a0, grass:0xa79ad0, tree:0x2e3a60, cloud:.12, stars:1, body:[.13,.20,.090,1,0xf0dcc0,0xa8806c] }];
const WORLDS = LOOKS.map(l => [lin(l.sky[2]), ...l.rock.map(lin)]), SKIES = WORLDS.map(w => w[0]), DARK = lin(0x1c1013);
renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
scene.background = null; scene.fog = null; renderer.setClearColor(0x9fb6c8); cam.far = 1600; cam.updateProjectionMatrix();
const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1), sun = new THREE.DirectionalLight(0xffffff, 1), SUN = new THREE.Vector3(-.80,.60,.16).normalize();
sun.position.copy(SUN); scene.add(hemi, sun);

/* textures, all drawn here at load: dirt (slope x, slope y, height, stones) and soft noise */
// seeded, so every player gets the same sky and the same dirt
let ART = mulberry(23); const wrapN = (n, f) => { const a = new Float32Array(f*f); for (let i = 0; i < a.length; i++) a[i] = ART(); return (x, y) => { x *= f/n; y *= f/n; const i = x|0, j = y|0, u = x-i, v = y-j, s = u*u*(3-2*u), t = v*v*(3-2*v), I = (i+1)%f, J = (j+1)%f; return mix(mix(a[j*f+i],a[j*f+I],s), mix(a[J*f+i],a[J*f+I],s), t); }; };
function dirtTex(n) {
  const h = new Float32Array(n*n), st = new Float32Array(n*n), oct = [4,8,16,32,64,128].map((f,i) => [wrapN(n,f), [.30,.30,.26,.22,.17,.12][i]]);
  for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k++) { let v = 0; for (const [f,a] of oct) v += (f(x,y)-.5)*a; h[k] = v; }
  // stones: mostly gravel, a few bigger ones, each a lopsided dome half sunk in the dirt
  for (let i = 0; i < 620; i++) {
    const big = ART(), r = big > .985 ? rr0(9,13) : big > .9 ? rr0(5,8.5) : rr0(1.7,4.4), cx = ART()*n, cy = ART()*n, a = ART()*3.14, e = rr0(.6,.95), ca = Math.cos(a), sa = Math.sin(a), tone = rr0(.35,1), q = rr0(0,6.28), R1 = Math.ceil(r*1.5);
    for (let dy = -R1; dy <= R1; dy++) for (let dx = -R1; dx <= R1; dx++) { const u = (dx*ca+dy*sa)/r, v = (-dx*sa+dy*ca)/(r*e), g = Math.atan2(v,u), d = Math.hypot(u,v)*(1+.13*Math.sin(3*g+q)+.09*Math.sin(5*g-q)); if (d > 1.25) continue; const k = ((cy+dy+n)%n|0)*n+((cx+dx+n)%n|0);
      if (d < 1) { const z = Math.min(1, (1-d*d)*1.7)*r*.035+.05; if (z > st[k]*0+h[k]*.4) { h[k] = h[k]*.25+z; st[k] = tone; } } else h[k] -= .012*(1.25-d)*4; }
  }
  const o = new Uint8Array(n*n*4), S = n/9; for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k++) { const a = h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n], b = h[((y+1)%n)*n+x]-h[((y+n-1)%n)*n+x]; o[k*4] = clamp(128-a*S*7,0,255); o[k*4+1] = clamp(128-b*S*7,0,255); o[k*4+2] = clamp(128+h[k]*230,0,255); o[k*4+3] = st[k]*255; }
  return dataTex(o, n, n, 4);
}
const rr0 = (a, b) => a+(b-a)*ART();
function dataTex(o, w, h, an) { const t = new THREE.DataTexture(o, w, h, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(an, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t; }
function softTex(n) { const f = [4,4,4,4].map(b => [b,b*2,b*4,b*8,b*16].map((q,i) => [wrapN(n,q), Math.pow(.5,i+1)*1.03])), o = new Uint8Array(n*n*4); for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) { let v = 0; for (const [g,a] of f[c]) v += g(x,y)*a; o[k++] = v*255; } return dataTex(o, n, n, 4); }
// layers of rock by height: hard pale caps, thick mid beds, thin dark seams. r tone (0 dark, .5 mid, 1 pale), g fine shade, b how far the bed juts out
function bedTex() { const n = 512, o = new Uint8Array(n*4); let i = 0; const rn = mulberry(77); while (i < n) { const k = rn(), hard = k > .72, L = Math.min(n-i, 3+(rn()*rn()*46|0)), tone = k > .86 ? .82+.18*rn() : k > .5 ? .42+.22*rn() : k > .15 ? .2+.2*rn() : .02; for (let j = 0; j < L; j++, i++) { const f = rn(); o[i*4] = 255*clamp(tone+.05*(f-.5),0,1); o[i*4+1] = 255*(.45+.4*f+(j < 1 ? -.35 : 0)); o[i*4+2] = hard ? 255 : 90; o[i*4+3] = 255; } } return dataTex(o, 1, n, 1); }
/* the skyline: four rings of mesas, height against compass direction. Flat tops, a cliff, then a slope of fallen rock */
function skylineTex(seed) { const n = 2048, o = new Uint8Array(n*4); for (let c = 0; c < 4; c++) { const rn = mulberry(seed*7+c*131), h = new Float32Array(n), N = [16,20,18,12][c];
    for (let i = 0; i < N; i++) { const at0 = rn()*n, w = n*(.008+.06*rn()*rn()+(c < 2 ? .03*rn() : 0)), top = (.35+.65*rn())*(c === 3 ? .8 : 1), talus = w*.25+n*.012+n*.02*rn(), notch = rn();
      for (let x = -w-talus; x <= w+talus; x++) { const a = Math.abs(x), u = a < w ? 1 : 0, sl = clamp((w+talus-a)/talus,0,1), v = u ? top*(1-.10*(notch > .5 && x > w*.45 ? 1 : 0)) : top*.62*Math.pow(sl,1.35); const k = ((at0+x|0)%n+n)%n; if (v > h[k]) h[k] = v; } }
    const j = wrapN(n, 512), j2 = wrapN(n, 64); for (let x = 0; x < n; x++) o[x*4+c] = 255*clamp(h[x]*.86+.05*(j(x,0)-.5)*(h[x] > .1 ? 1 : .4)+.07*j2(x,3),0,1); }
  { const q = o.slice(); for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) { let v = 0; for (let j = -2; j <= 2; j++) v += q[((x+j+n)%n)*4+c]; o[x*4+c] = v/5; } }   // no square-cut ends
  const t = dataTex(o, n, 1, 1); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; }

const col = () => ({ value:new THREE.Color() }), TX = { dirt:dirtTex(512), soft:softTex(256), bed:bedTex() };
const U = { uAnchor:{ value:new THREE.Vector2() }, uCurve:{ value:.01 }, uLips:{ value:new THREE.Vector4() }, uC:{ value:[0,1,2,3].map(() => new THREE.Color()) },
  uSun:{ value:SUN }, uSunC:col(), uAmb:col(), uGnd:col(), uZen:col(), uMid:col(), uHaze:col(), uDark:{ value:DARK }, uIn:{ value:0 }, uLamp:{ value:0 }, uEye:{ value:new THREE.Vector3() }, uRider:{ value:new THREE.Vector3() }, uOut:{ value:0 }, uExit:{ value:new THREE.Vector4() }, uTime:{ value:0 },
  uDirt:{ value:TX.dirt }, uSoft:{ value:TX.soft }, uBed:{ value:TX.bed }, uSh:{ value:null }, uShM:{ value:new THREE.Matrix4() }, uShK:{ value:1 }, uSage:col() };
/* Wraps the flat world round the rider. Heights are simply added on top, so the
   landing point on screen is where the physics says it is. Blocks tilt outwards. */
const BEND = `
uniform vec2 uAnchor; uniform float uCurve; varying vec3 vFlat; attribute vec2 aSD; varying vec2 vSD;
vec3 bend(vec3 base, vec3 off){
  vec2 d = base.xz - uAnchor; float r = length(d); vec2 n = r > .001 ? d/r : vec2(0.,-1.);
  float c = abs(uCurve) < .00005 ? .00005 : uCurve;
  float t = clamp(r*c, -2.2, 2.2), sn = sin(t), cs = cos(t);
  vec3 p = vec3(uAnchor.x + n.x*sn/c, base.y - (1.-cs)/c, uAnchor.y + n.y*sn/c);
  float a = dot(off.xz, n); vec2 side = off.xz - n*a;
  p.xz += side + n*(a*cs + off.y*sn); p.y += off.y*cs - a*sn;
  return p; }
`;
/* light and distance, shared by every surface */
const LIGHT = `
uniform vec3 uSun, uSunC, uAmb, uGnd, uZen, uMid, uHaze, uDark, uEye, uRider, uC[4]; uniform float uIn, uOut, uLamp; uniform vec4 uExit;
varying vec3 vBent;
vec3 skyAt(vec3 d){ float e = max(d.y, 0.); vec3 c = mix(uHaze, uMid, 1.-exp(-e*7.5)); c = mix(c, uZen, smoothstep(.05, .85, e)); float s = max(dot(d, uSun), 0.); return c + uSunC*(.09*pow(s, 6.) + .10*pow(s, 40.)); }
vec3 lit(vec3 alb, vec3 n, float sunV, float ao){
  float nl = max(dot(n, uSun), 0.);
  vec3 amb = mix(uGnd*.55, uAmb, n.y*.5+.5)*ao + uGnd*.16*max(0., -dot(n, uSun))*ao;
  vec3 c = uSunC*nl*sunV + amb*mix(1., .20, uIn);
  float lamp = max(uIn, uLamp); if (lamp > .01) { vec3 l = uRider+vec3(0.,1.5,0.)-vFlat; float q = dot(l,l); c += lamp*vec3(1.,.74,.50)*2.0*(max(dot(n, normalize(l)),0.)*.8+.2)/(1.+q*.035); vec3 e = uExit.xyz-vFlat; c += uIn*vec3(1.,.93,.82)*3.2*(max(dot(n,normalize(e)),0.)*.7+.3)*exp(-length(e)*.045); }
  return alb*c; }
vec3 air(vec3 c, vec3 p){ vec3 v = p-uEye; float d = length(v); v /= max(d,.001); float s = max(dot(v, uSun), 0.);
  float f = 1.-exp(-pow(d*.0026, 1.35)); vec3 h = mix(uHaze*.93, uMid, .28) + uSunC*.07*pow(s, 5.);
  return mix(mix(c, h, f), mix(c, uDark, 1.-exp(-pow(d*.013,1.6))), uIn); }
`;
const POST = '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';
const shader = (v, f, o) => new THREE.ShaderMaterial({ uniforms:U, vertexShader:v, fragmentShader:f, extensions:{ derivatives:true, shaderTextureLOD:true }, ...o });

/* ground, cliffs and cave walls */
const landMat = (o) => shader(BEND + `attribute vec2 aL; varying vec3 vN; varying vec2 vL; varying vec3 vBent;
  void main(){ vec3 w0 = (modelMatrix*vec4(position,1.)).xyz; vec3 wp = bend(w0, vec3(0.)); vFlat = w0; vSD = aSD; vN = normal; vL = aL; vBent = wp; gl_Position = projectionMatrix*viewMatrix*vec4(wp,1.); }`,
  `varying vec3 vFlat, vN; varying vec2 vSD, vL; uniform vec4 uLips; uniform sampler2D uDirt, uSoft, uBed, uSh; uniform mat4 uShM; uniform float uShK; uniform vec3 uSage;
  ` + LIGHT + `
  float groove(float x, float w){ x = abs(x)/w; return 1.-smoothstep(.35, 1., x); }
  void main(){
    vec3 fx = dFdx(vFlat), fy = dFdy(vFlat), nf = normalize(cross(fx, fy)); if (dot(nf, uEye-vBent) < 0.) nf = -nf;
    #ifdef SOLID
      vec3 n0 = nf; float inside = step(30., vSD.x); vec2 L = vec2(1.-inside, mix(1., .10+.9*exp(-max(0.,vSD.x-uExit.w)*.16), inside));
    #else
      vec3 n0 = normalize(vN); if (nf.y < 0. && n0.y > .2) nf = n0; vec2 L = vL;
    #endif
    float px = max(length(fx), length(fy)), near = 1.-smoothstep(.02, .16, px), mid = 1.-smoothstep(.15, 1.2, px);
    float steep0 = mix(n0.y, nf.y, .08), s = vSD.x, ax = abs(vSD.y);
    vec4 big = texture2D(uSoft, vFlat.xz*.011), med = texture2D(uSoft, vFlat.xz*.063+.37);
    vec4 da = texture2D(uDirt, vFlat.xz*.23), db = texture2D(uDirt, vFlat.zx*vec2(-.071,.083)+.31); float sig = 0., steep = 1.-smoothstep(.54, .78, steep0+(med.g-.5)*.34+(db.b-.5)*.20);
    vec3 rock = uC[1], wN = vec3(0.); float cut = 1.;
    if (steep > .004) {
    // rock face: beds by height, wandering a little, with cracks and stains running down
    vec2 T = vec2(abs(n0.z), abs(n0.x)); float wx = smoothstep(.35,.65,T.x/(T.x+T.y+1e-4)); T = vec2(wx, 1.-wx);
    vec4 wallN = mix(texture2DGradEXT(uDirt, vec2(vFlat.z*.13, vFlat.y*.21), vec2(fx.z*.13,fx.y*.21), vec2(fy.z*.13,fy.y*.21)), texture2DGradEXT(uDirt, vec2(vFlat.x*.13+.4, vFlat.y*.21), vec2(fx.x*.13,fx.y*.21), vec2(fy.x*.13,fy.y*.21)), wx), wallS = texture2DGradEXT(uSoft, vec2(dot(vFlat.xz,vec2(.8,.6))*.055, vFlat.y*.012), vec2(dot(fx.xz,vec2(.8,.6))*.055,fx.y*.012), vec2(dot(fy.xz,vec2(.8,.6))*.055,fy.y*.012));
    // the face is split into blocks by upright joints, each block slipped a little against the next
    float ju = dot(vFlat.xz, vec2(.74,.67))*.30 + 2.6*(med.r-.5) + 3.*(big.g-.5) + .9*(wallS.b-.5)*2., row = floor(vFlat.y*.20+.8*(big.b-.5)), jc = floor(ju+.37*row), jf = fract(ju+.37*row), slip = fract(sin(jc*12.99+row*78.2)*43758.5);
    float jd = (abs(dot(fx.xz,vec2(.74,.67)))+abs(dot(fy.xz,vec2(.74,.67))))*.30, jw = jd*.7+.006, joint = (1.-smoothstep(jw,jw*2.6,min(jf,1.-jf)))*steep*(1.-smoothstep(.25,.7,jd))*step(.35,fract(slip*7.3));
    float y = vFlat.y + 3.2*(big.r-.5) + 3.4*(med.g-.5) + .7*(wallS.a-.5) + .22*(wallN.b-.5) + .16*(slip-.5)*smoothstep(.55,.95,steep);
    vec2 by = vec2(abs(fx.y)+abs(big.r-.5)*0., abs(fy.y)); vec4 bed = texture2DGradEXT(uBed, vec2(.5, y/58.), vec2(0.,by.x/58.), vec2(0.,by.y/58.)), bed2 = texture2DGradEXT(uBed, vec2(.5, y/15.7+.31), vec2(0.,by.x/15.7), vec2(0.,by.y/15.7));
    float tone = clamp(mix(bed.r, bed2.r, .22+.12*big.b), 0., 1.);
    rock = tone < .5 ? mix(uC[0], uC[1], tone*2.) : mix(uC[1], uC[2], (tone*2.-1.)*.82);
    rock *= mix(1., .74+.5*bed2.g, mid) * (.80+.42*wallS.r) * mix(1., .72+.56*wallN.b, near);
    rock = mix(rock, uC[0]*.55, .45*smoothstep(.54,.70,wallS.g)*steep); { float gx = dot(vFlat.xz,vec2(.8,.6)), gu = texture2DGradEXT(uSoft, vec2(gx*.021,.3+vFlat.y*.0015), vec2(dot(fx.xz,vec2(.8,.6))*.021,0.), vec2(dot(fy.xz,vec2(.8,.6))*.021,0.)).b; rock *= 1.-.34*smoothstep(.045,.0,abs(gu-.5))*steep; } rock *= mix(1.,.95+.10*slip,smoothstep(.55,.95,steep))*(1.-.36*joint);
    wN = (vec3(T.x,0.,T.y)*(wallN.x*2.-1.) + vec3(0.,1.,0.)*(wallN.y*2.-1.))*near*.75 + vec3(0.,1.,0.)*(bed2.b-.5)*.28*mid + vec3(T.x,0.,T.y)*(slip-.5)*.13*mid*smoothstep(.55,.95,steep); cut = mix(1., .62+.76*bed2.g, steep*mid*.6);
    }
    // soil between: the same rock ground down, lighter where flat, gravel where it has washed out
    vec3 soil = mix(uC[1], uC[3], .30+.35*(big.g-.3)) * (.78+.44*med.r) * (.80+.40*da.b); soil = mix(soil, rock, .10);
    soil = mix(soil, uSage*.62, .30*smoothstep(.50,.72,med.b)*mid*(1.-smoothstep(.0,.6,uIn)));
    soil = mix(soil, mix(uC[0],uC[2],da.a)*.85, step(.02,da.a)*near*.55);
    vec3 alb = mix(soil, rock, steep);
    vec3 dN = vec3(da.xy*2.-1., 0.).xzy*near*.9 + vec3(db.xy*2.-1., 0.).xzy*mid*.5;
    vec3 n = normalize(mix(n0 + dN*.75, mix(n0, nf, .7) + wN, steep));
    // the trail: packed pale dirt, three wandering tyre lines worn into it, loose stuff thrown to the edges
    float edge = ax + (med.g-.5)*1.5 + (db.b-.5)*.9, trail = (1.-smoothstep(3.75, 4.75, edge))*smoothstep(.34,.52,n0.y)*smoothstep(.25,.45,nf.y);
    #ifndef SOLID
    if (trail > .001) {
      float w = sin(s*.031)*.6+sin(s*.083+1.)*.28, a = vSD.y-w, b = vSD.y+.9*sin(s*.021+2.)+.55*sin(s*.057), c = vSD.y-1.5*sin(s*.017+4.);
      float fade = 1.-smoothstep(.012,.05,px*.5), r = max(groove(a,.30), max(groove(b,.24)*.75, groove(c,.2)*.55*med.r));
      float worn = 1.-smoothstep(.5, 2.6, ax+(med.r-.5)*2.4+(big.b-.5)*2.), loose = smoothstep(2.0, 4.0, edge); float crust = smoothstep(.44,.62, med.b*.6+db.b*.4);
      float tread = sin(s*32.)*groove(a,.16)*near*fade;
      vec3 dust = mix(uC[1],uC[3],.62)*(.62+.52*db.b+.30*med.r)*(.60+.80*da.b); dust = mix(dust, uC[3]*(.80+.42*da.b), worn*.80); dust = mix(dust, dust*vec3(.80,.74,.70), crust*(1.-worn*.6)*.55); dust = mix(dust, mix(uC[1],uC[3],.18)*(.62+.76*da.b), loose*.85);
      dust *= 1.-.30*r; float stone = step(.02, da.a)*near*mix(.12, .85, loose); dust = mix(dust, mix(uC[0],uC[2],da.a), stone*.8);
      float side1 = (smoothstep(-.3,0.,a)-smoothstep(0.,.3,a))*0. + a*groove(a,.34)*2.2 + b*groove(b,.28)*1.6;
      vec3 across = normalize(vec3(-n0.y, n0.x, 0.));
      vec3 tn = normalize(n0 + dN*mix(.36,.95,loose)*(.45+.55*vL.x) + across*side1*.5 + vec3(0.,0.,1.)*tread*.16);
      // chalked take-off: brushed on, so it breaks up over stones and ruts. Red when this speed will not make it
      float e0 = .25*(med.r-.5)+.5*(da.b-.5), l0 = smoothstep(uLips.x-6.1,uLips.x-5.7,s+e0)*step(s,uLips.x+.05), l1 = smoothstep(uLips.y-6.1,uLips.y-5.7,s+e0)*step(s,uLips.y+.05), lip = max(l0,l1);
      float paint = lip*(1.-smoothstep(3.6,4.1,ax+e0*1.6))*(1.-.42*smoothstep(.50,.72,1.-da.b)*near)*(1.-.35*stone)*(1.-.16*r);
      dust = mix(dust, mix(vec3(.90,.88,.84), vec3(.66,.022,.012), uLips.z*l0)*(.86+.28*da.b), paint*.96); sig = paint*(.35+.65*uLips.z*l0);
      alb = mix(alb, dust, trail*(1.-steep*.0)); n = normalize(mix(n, tn, trail));
    }
    #endif
    float sunV = L.x, ao = L.y;
    #ifndef SOLID
    if (uShK > 0.) { vec4 q = uShM*vec4(vFlat,1.); vec3 c = q.xyz*.5+.5; if (c.x > .01 && c.x < .99 && c.y > .01 && c.y < .99) { float o = 0., sp = uShK; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) o += step(texture2D(uSh, c.xy+vec2(float(i),float(j))*sp).r, c.z-.0006); sunV *= 1.-o/9.*uOut; } }
    #endif
    // under a sheltering ledge the light drops, and the top edge of a bed catches it
    ao *= cut;
    vec3 outc = lit(alb, n, sunV, ao); float into = (1.-uIn)*step(uExit.w, vSD.x);
    #ifndef SOLID
      into *= step(ax, 12.);
    #endif
    gl_FragColor = vec4(mix(mix(air(outc, vBent), outc, sig*.85), outc*exp(-max(0.,vSD.x-uExit.w)*.11)+uDark*.25, into), 1.);` + POST + `}`, o);

/* plants, stones, markers: drawn many at a time. colour in the vertices, tint and light per item */
const propMat = (o) => shader(BEND + `attribute vec3 color; attribute vec3 aTint; attribute float aSun, aBend; varying vec3 vN, vC, vBent; varying float vS; uniform float uTime;
  void main(){ mat4 m = modelMatrix*instanceMatrix; vec3 b0 = (m*vec4(0.,0.,0.,1.)).xyz, w0 = (m*vec4(position,1.)).xyz; float g = aBend*(.6+.4*sin(b0.x*.21+b0.z*.17-uTime*1.7));
    w0.xz += vec2(.8,.6)*aBend*(.035*g + .028*sin(uTime*5.3+b0.x*3.+position.y*5.));
    w0 = mix(b0, w0, 1.-smoothstep(120.,158.,distance(b0.xz,uAnchor))); vec3 wp = bend(b0, w0-b0); vFlat = w0; vSD = aSD; vBent = wp; vN = normalize(mat3(m)*normal); vC = color*aTint; vS = aSun; gl_Position = projectionMatrix*viewMatrix*vec4(wp,1.); }`,
  `varying vec3 vFlat, vN, vC; varying vec2 vSD; varying float vS;` + LIGHT + `
  void main(){ vec3 n = normalize(vN);
    #ifdef LEAF
      float back = pow(max(dot(normalize(vBent-uEye), uSun),0.),3.); vec3 c = lit(vC, normalize(n+vec3(0.,.25,0.)), vS, 1.); c = mix(vec3(dot(c,vec3(.3,.5,.2)))*vec3(1.06,1.,.88), c, mix(.45,1.,vS)); c = c + vC*uSunC*vS*(.18+.5*back);
    #else
      vec3 c = lit(vC, n, vS, 1.);
    #endif
    gl_FragColor = vec4(air(c, vBent), 1.);` + POST + `}`, o);

/* soft shadows under plants and stones, stretched away from the sun and laid on the slope */
const decalMat = shader(BEND + `attribute float aSun; varying vec2 vQ; varying float vS; varying vec3 vBent; void main(){ vec3 w0 = (modelMatrix*instanceMatrix*vec4(position,1.)).xyz, wp = bend(w0, vec3(0.)); vFlat = w0; vSD = aSD; vQ = position.xz; vS = aSun; vBent = wp; vec4 mv = viewMatrix*vec4(wp,1.); mv.xyz *= .995; gl_Position = projectionMatrix*mv; }`,
  `varying vec2 vQ; varying vec3 vBent, vFlat; varying vec2 vSD; varying float vS; uniform vec3 uDark, uEye; uniform float uIn; void main(){ float r = length(vQ); float a = (1.-smoothstep(.25,1.,r))*.62*vS*(1.-smoothstep(60.,135.,distance(vBent,uEye))); gl_FragColor = vec4(uDark*.35, a); }`, { transparent:true, depthWrite:false });

const M = {
  land: landMat(), tube: landMat({ side:THREE.DoubleSide, defines:{ SOLID:1 } }),
  leaf: propMat({ side:THREE.DoubleSide, defines:{ LEAF:1 } }), stone: propMat(), decal: decalMat,
  exit: shader(BEND + `varying vec2 vQ; varying vec3 vBent; void main(){ vec3 wp = bend((modelMatrix*vec4(position,1.)).xyz, vec3(0.)); vFlat = position; vSD = aSD; vBent = wp; vQ = uv; gl_Position = projectionMatrix*viewMatrix*vec4(wp,1.); }`, `varying vec2 vQ; varying vec3 vBent, vFlat; varying vec2 vSD; void main(){ float r = length(vQ-.5)*2.; gl_FragColor = vec4(mix(vec3(1.), vec3(1.,.93,.80), r*r), 1.); }`, { side:THREE.DoubleSide, toneMapped:false }),
  mark: new THREE.MeshBasicMaterial({ color:0x222222, transparent:true, opacity:.9, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-4, polygonOffsetUnits:-4, side:THREE.DoubleSide, toneMapped:false }),
  shade: new THREE.MeshBasicMaterial({ color:0x080302, map:(() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32,32,2,32,32,32); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.5,'rgba(255,255,255,.5)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0,0,64,64); return new THREE.CanvasTexture(c); })(), transparent:true, opacity:.35, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-3, polygonOffsetUnits:-3 })
};
for (const m of [M.mark, M.shade]) m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = BEND + sh.vertexShader.replace('#include <project_vertex>', 'vec3 w0 = (modelMatrix*vec4(transformed,1.)).xyz; vec3 wp = bend(w0, vec3(0.)); vFlat = w0; vSD = aSD; vec4 mvPosition = viewMatrix*vec4(wp,1.); gl_Position = projectionMatrix*mvPosition;'); };

/* sky, clouds, and mesas a long way off, standing in haze */
const SKYU = { ...U, uLine:{ value:null }, uDip:{ value:.2 }, uFar:{ value:[new THREE.Color(), new THREE.Color()] }, uCloud:{ value:.5 }, uStar:{ value:0 }, uRing:{ value:0 }, uBody:{ value:new THREE.Vector4() }, uBodyA:col(), uBodyB:col() };
const dome = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 20), new THREE.ShaderMaterial({ uniforms:SKYU, side:THREE.BackSide, depthWrite:false,
  vertexShader:'varying vec3 vD, vFlat; void main(){ vD = position; vFlat = position; gl_Position = projectionMatrix*viewMatrix*vec4(cameraPosition+position, 1.); gl_Position.z = gl_Position.w*.99999; }',
  fragmentShader:'varying vec3 vD; varying vec3 vFlat; uniform sampler2D uLine, uSoft, uBed, uDirt; uniform float uDip, uCloud, uStar, uTime, uRing; uniform vec3 uFar[2], uBodyA, uBodyB, uSage; uniform vec4 uBody;' + LIGHT.replace('varying vec3 vBent;','') + `
  float hash(vec2 p){ p = fract(p*vec2(.1031,.1130)); p += dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
  void main(){ vec3 d = normalize(vD); float el = asin(clamp(d.y,-1.,1.)) + uDip, az = atan(d.x,-d.z)/6.2831853; vec3 v = normalize(vec3(d.x, sin(max(el,0.)), d.z)), c = skyAt(v);
    float s = dot(d, uSun); c += uSunC*(smoothstep(.99965,.99985,s)*6. + .5*pow(max(s,0.),700.));
    { vec3 b = uBody.xyz; float r = acos(clamp(dot(d,b),-1.,1.))/uBody.w, ew = fwidth(r)*1.2; vec3 bx = normalize(cross(vec3(0.,1.,0.),b)), by = cross(b,bx); vec2 p = vec2(dot(d,bx),dot(d,by))/uBody.w; vec3 day = c;
      if (r < 1.02) { float z = sqrt(max(0.,1.-r*r)); vec3 n = normalize(bx*p.x+by*p.y-b*z*.9); vec2 m = vec2(p.x*.8+p.y*.25, p.y-p.x*.3); float band = texture2D(uSoft, vec2(m.x*.07/(.35+z)+.3, m.y*(uRing > .5 ? .62 : .23)+.02*m.x)).r, spot = texture2D(uSoft, p*.21/(.55+.45*z)+.6).g;
        vec3 k = mix(uBodyA, uBodyB, smoothstep(.40,.60, uRing > .5 ? band*.8+spot*.2 : spot*.75+band*.25)); float lt = smoothstep(-.10,.75,dot(n,normalize(vec3(uSun.x*.9,uSun.y*.9,.35)))); day = mix(c, c*.55+k*(uSunC*.42), .72)*1.; day = mix(c, day, lt*.92); day = mix(day, c*.55+uMid*.10, (1.-lt)*mix(.07,.30,uRing)); c = mix(c, day, 1.-smoothstep(1.-ew,1.+.2*ew,r)); }
      if (uRing > .5) { vec2 q2 = vec2(p.x*.93+p.y*.36, (p.y*.93-p.x*.36)*3.6); float rr = length(q2), a = smoothstep(1.28,1.34,rr)*(1.-smoothstep(2.05,2.12,rr))*(.35+.65*texture2D(uSoft, vec2(rr*.42,.2)).r)*(1.-.75*(smoothstep(1.66,1.69,rr)-smoothstep(1.73,1.76,rr))); a *= (q2.y > 0. && r < 1.) ? 0. : 1.; c = mix(c, c*.4+uBodyA*uSunC*.34, a*.62); } }
    if (el > .02) { vec2 q = v.xz/(v.y+.16); float w = texture2D(uSoft, q*.035+uTime*.0004).r; vec2 k = q*vec2(.10,.17)+(w-.5)*.22+uTime*.0011; float a = texture2D(uSoft, k).g*.62+texture2D(uSoft, k*2.7+.3).b*.38; float m = smoothstep(.565-.13*uCloud, .70-.12*uCloud, a)*smoothstep(.02,.20,el); float l = texture2D(uSoft, k+uSun.xz*.02).g; c = mix(c, vec3(dot(uSunC,vec3(.33)))*.17+uSunC*.18+uAmb*.62 - .50*uAmb*clamp((l-.42)*2.4,0.,1.), m*.88);
      if (uStar > 0.) { vec2 g = d.xz/(1.+d.y)*90.; vec2 i = floor(g); float h = hash(i); c += uStar*step(.975,h)*vec3(1.1)*(1.-smoothstep(.02,.05+.13*pow((h-.975)*40.,6.),length(fract(g)-.5-.3*(vec2(hash(i+7.),hash(i+3.))-.5))))*smoothstep(.05,.4,el); } }
    // the four rings, far to near: each a little lower, darker and less hazy
    float e = fwidth(el)*.8+1e-4;
    for (int i = 0; i < 4; i++) { float fi = float(i), tall = fi < .5 ? .085 : fi < 1.5 ? .078 : fi < 2.5 ? .062 : .050, base = -.004-.016*fi; vec4 t = texture2D(uLine, vec2(az*1.+fi*.17,.5)); float h = i==0?t.r:i==1?t.g:i==2?t.b:t.a; float top = base+h*tall;
      float in1 = smoothstep(top+e, top-e, el); if (in1 <= 0.) continue; float f = 1.-exp(-(3.-fi)*.40-.22);
      float up = clamp((el-base)/tall, 0., 1.); vec2 r = vec2(az*(15.+fi*6.), fi*.23); float fl = texture2D(uSoft, r+vec2(0.,up*.03)).r, fl2 = texture2D(uSoft, r*vec2(3.7,1.)+vec2(0.,up*.10)).g;
      float bed = texture2D(uBed, vec2(.5, up*.34*(.6+.2*fi)+fi*.27+.012*fl)).r; vec3 k = mix(uFar[0],uFar[1],fi/3.)*(.84+.34*bed); float light = smoothstep(.32,.58, fl*.55+fl2*.45); float tal = 1.-smoothstep(.30,.50,up/max(h,.05)), cap = smoothstep(top-e*2.-.0035,top-e,el)*step(.12,h); k = mix(k, mix(uFar[0],uFar[1],fi/3.)*1.12, tal*.7); k *= uAmb*.62 + uSunC*(.25+.10*light+.16*cap+.05*tal);
      vec3 hz = mix(uHaze, uMid, .20+.10*(3.-fi)); k = mix(k, hz, clamp(f + (1.-f)*.62*pow(1.-up,3.), 0., 1.)); c = mix(c, k, in1); }
    if (el < -.012) {   // the valley floor: a real level 420 m below, so it slides past properly as you fall
      float dn = max(.004, tan(min(-el-.004,1.45))); vec2 w = normalize(d.xz)*420./dn + uEye.xz, wp = w/2600.; float dist = 420./dn;
      vec4 a = texture2D(uSoft, wp), b = texture2D(uSoft, wp*3.7+.3), f1 = texture2D(uDirt, w/210.), f2 = texture2D(uDirt, w/61.+.5);
      vec2 so = uSun.xz*.012; float hgt = a.r*.72+b.g*.28, hg2 = texture2D(uSoft, wp+so).r*.72+texture2D(uSoft, (wp+so)*3.7+.3).g*.28;
      // terraces: the ground steps up in three flat levels, with a lit or shaded cliff between each
      float hs = hgt*13.+(f1.b-.5)*.5, st = floor(hs), fr = fract(hs), wd = clamp(fwidth(hs)*1.3,.05,.9), cliff = (1.-smoothstep(.16,.16+wd,fr))*step(5.5,st), sunny = clamp((hgt-hg2)*24.,-1.,1.), detail = 1.-smoothstep(1200.,5200.,dist);
      vec3 sand = mix(uC[1],uC[3],.35+.5*fract(st*.37)), scrub = mix(uSage,uC[1],.35)*.72, k = mix(sand*.86, scrub, smoothstep(.44,.60,b.b*.6+a.g*.4)*.75);
      k *= .80+.40*f1.b; k = mix(k, uSage*.30, step(.30,f1.a)*detail*.55); k = mix(k, uSage*.34, step(.02,f2.a)*detail*(1.-smoothstep(300.,1500.,dist))*.45);
      k = mix(k, uC[0]*(sunny > 0. ? 1.3 : .7), cliff*.30*smoothstep(.56,.62,a.g)); vec3 L = uAmb*.60+uSunC*(.56+.30*sunny*(1.-cliff));
      float bed = abs(texture2D(uSoft, wp*.31+.11).b+.10*(a.r-.5)+.05*(b.r-.5)-.5), we = fwidth(bed), wash = 1.-smoothstep(.0035,.0060+we,bed), trib = (1.-smoothstep(.002,.006+fwidth(a.b),abs(a.b+.10*(b.r-.5)-.5)))*(1.-smoothstep(.02,.075,bed))*.7; wash = max(wash, trib); k = mix(k, uSage*.50, (1.-smoothstep(.006,.024,bed))*.7); k = mix(k, mix(uC[2],uMid,.25)*.92, wash);
      k *= 1.-.40*smoothstep(.50,.58,texture2D(uSoft, wp*.8+uTime*.0011+.5).a); k *= L;
      float fz = 1.-exp(-pow(dist/3500., 1.1)); c = mix(c, mix(k, mix(uHaze, uMid, .26), clamp(fz+.03,0.,1.)), smoothstep(-.018,-.050,el)); }
    c = mix(c, uDark, uIn);
    gl_FragColor = vec4(c, 1.);` + POST + `}` })); dome.frustumCulled = false; dome.renderOrder = 90; scene.add(dome);

/* the rider's own shadow: a small picture taken from the sun */
const SHN = 512, shRT = new THREE.WebGLRenderTarget(SHN, SHN, { minFilter:THREE.NearestFilter, magFilter:THREE.NearestFilter, stencilBuffer:false }); shRT.depthTexture = new THREE.DepthTexture(SHN, SHN); shRT.depthTexture.type = THREE.UnsignedIntType; U.uSh.value = shRT.depthTexture;
const shCam = new THREE.OrthographicCamera(-2,2,2,-2,.5,240), shMat = new THREE.MeshBasicMaterial({ skinning:true, side:THREE.DoubleSide }); shCam.layers.set(1);
const caster = o => o.traverse(q => q.layers.enable(1));
let noShadow = false;
function castShadow(c, r, soft) {
  if (noShadow) { U.uShK.value = 0; return; }
  shCam.left = shCam.bottom = -r; shCam.right = shCam.top = r; shCam.position.copy(c).addScaledVector(SUN, 12); shCam.up.set(0,1,0); shCam.lookAt(c); shCam.updateProjectionMatrix(); shCam.updateMatrixWorld();
  U.uShM.value.multiplyMatrices(shCam.projectionMatrix, shCam.matrixWorldInverse); U.uShK.value = soft;
  scene.overrideMaterial = shMat; const tm = renderer.toneMapping; renderer.setRenderTarget(shRT); renderer.clear(); renderer.render(scene, shCam); renderer.setRenderTarget(null); renderer.toneMapping = tm; scene.overrideMaterial = null;
}
function setLook(p) {
  if (SKYU.uLine.p !== p) { SKYU.uLine.p = p; SKYU.uLine.value && SKYU.uLine.value.dispose(); SKYU.uLine.value = skylineTex(p); }
  const L = LOOKS[(p-1)%4], l = (u, h, k = 1) => u.value.set(h).convertSRGBToLinear().multiplyScalar(k);
  l(U.uSunC, L.sun, L.sunI); l(U.uAmb, L.amb, L.ambI); l(U.uGnd, L.gnd); l(U.uZen, L.sky[0]); l(U.uMid, L.sky[1]); l(U.uHaze, L.sky[2]); l(U.uSage, L.sage);
  L.mesa.forEach((h,i) => SKYU.uFar.value[i].set(h).convertSRGBToLinear()); SKYU.uCloud.value = L.cloud; SKYU.uStar.value = L.stars; U.uLamp.value = L.stars*.34; { const [az,el,r,ring,a,b] = L.body; SKYU.uBody.value.set(Math.sin(az)*Math.cos(el), Math.sin(el), -Math.cos(az)*Math.cos(el), r); SKYU.uRing.value = ring; l(SKYU.uBodyA, a); l(SKYU.uBodyB, b); } return L;
}
