/* PART: lighting. Light, sky, colour and the final picture: the sun and sky per district, shadows, the long-lens
   depth of field, any grading or glow, and the quality ladder that keeps phones smooth.
   Contract (called by the engine core):
     applySky(L)            once when a district loads. L.sky is 'day' | 'gold' | 'dusk' | 'night'.
     lightingFrame(dt)      every frame, after the camera has moved. Keep the shadow-casting sun over camTarget.
     renderFrame()          every frame: draw `scene` through `camera` to the screen. Must call waterPrepass() first.
     qualityWatch(raw, fps) every frame with the raw frame time and smoothed fps; steps quality down when the phone struggles.
     setQuality(level, auto), quality.level   2 high (everything), 1 medium (no reflections or glow), 0 low (no lens either).
     lens.on                a plain boolean other code flips; when false, draw without the lens pass.
   v0.6 additions other parts may read (never write):
     lit_sky                { name, horizon, zenith, sunCol (THREE.Color, linear), sunDir (unit Vector3 towards the sun or moon) } for the current district.
     scene.background       stays a THREE.Color: the horizon haze colour (the same colour as scene.fog). The visible sky is the
                            mesh `lit_dome`, a child of `scene`, drawn at the far plane for whatever camera renders it (mirrored ones too).
     scene.fog              a THREE.Fog. Custom ShaderMaterials need `fog: true` and the fog chunks to haze with everything else.
   v0.7 additions:
     lit_sky.sunShare       0..1, the share of the play space the sun reaches (analytic box test, see lit_pickSun). lit_sky.shadeLift
                            0..1, how walled-in the district is (0 for an open one: its sky is then used exactly as SKIES says).
     L.light (optional, per level)  { sunAz, sunEl, sun, ambient, fill, exposure, auto }. sunAz: degrees from due south (behind the
                            camera) towards east, so -90 is a sun in the west; sunEl: degrees above the horizon. Giving either
                            fixes the sun there. sun, ambient, fill, exposure: multipliers on the sky's own values (ambient and
                            fill replace the automatic walled-in lift). auto: false keeps the sky's own sun direction.
   How the picture is made:
     levels 2 and 1: scene -> half-float target (linear light, no tone mapping) -> one composite pass: lens blur, exposure,
                     the filmic curve lit_tone(), vignette, grain, sRGB. Level 2 adds a quarter-size glow + contact-shade target.
     level 0:        scene straight to the screen; the same lit_tone() runs inside every material as three's CustomToneMapping.
*/
const lit_CONFIG = {
  shadow: {
    size: [1024, 1536, 1536],   // shadow map size at quality 0, 1, 2
    quant: 1.0,                 // the fitted box grows and shrinks in steps of this many metres, so its texel grid stays put
    margin: 0.6,                // metres of slack around what the camera sees
    maxHalf: 42,                // never fit wider than this (the test overview looks at a whole district)
    yTopMax: 20,                // tallest thing that still receives shadow
    bias: 0.012,                // metres towards the light
    normalBias: 0.016           // metres along the normal
  },
  fog: { before: 6, span: 150 },         // haze starts this far in front of the focus distance and is total `span` metres on
  tone: { knee: 0.58, white: 1.16, contrast: 1.07, sat: 1.12, tint: [1.025, 1.0, 0.965] },
  glow: { div: 4, clampTo: 6 },          // glow target is 1/div of the screen each way
  ao: { radius: 0.34, strength: 0.75, taps: 8 },   // contact shading from depth, metres
  vignette: 0.22, grain: 0.014,
  lamps: { max: 3, color: '#ffb264', reach: 6.5, fade: 2.2, yOff: -0.25 },   // real point lights on the nearest lit lamps
  /* the sun's place per district (see lit_pickSun). enough: share of the play space in sun below which other directions are tried.
     az: compass candidates, degrees from due south towards east (none dead behind the camera: that light is flat). lift: degrees the
     sun may rise. azCost/elCost: share given up per degree turned or raised. walledSpan/ambient/fill/cool: a district whose own sun
     fell short of `enough` counts as walled in (fully so at enough-walledSpan) and gets up to +ambient on the hemisphere, +fill on
     the fill light, and its sky light pulled `cool` of the way towards the pale blue overhead. */
  sunFit: { step: 0.5, maxPts: 1600, pad: 2, yMax: 2.6, enough: 0.72, az: [-75, -60, -45, -30, -15, 15, 30, 45, 60, 75], lift: 6, azCost: 0.001, elCost: 0.004,
            walledSpan: 0.1, ambient: 0.35, fill: 0.6, cool: 0.4 },
  auto: { grace: 4, hitch: 0.25 }        // seconds ignored after a district or quality change; frames longer than `hitch` do not count
};
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;              // renderFrame asks for exactly one shadow pass per frame (shared with the water prepass)
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.CustomToneMapping;     // three applies it only when drawing straight to the screen (quality 0, or lens off)
renderer.toneMappingExposure = 1;
// the one tone curve and grade, as GLSL text: used by the composite pass and, through three's CustomToneMapping hook, by every material at quality 0
const lit_toneGLSL = (() => {
  const t = lit_CONFIG.tone, f = n => n.toFixed(4);
  return `
    vec3 lit_tone(vec3 c){
      c=max(c,vec3(0.0));
      vec3 t=max(c-${f(t.knee)},vec3(0.0))/${f(t.white - t.knee)};
      c=mix(c,${f(t.knee)}+${f(t.white - t.knee)}*t/(1.0+t),step(vec3(${f(t.knee)}),c));   // straight line, then a soft shoulder
      float l=dot(c,vec3(0.2126,0.7152,0.0722));
      c=max(mix(vec3(l),c,${f(t.sat)}),vec3(0.0))*vec3(${f(t.tint[0])},${f(t.tint[1])},${f(t.tint[2])});
      c=pow(c/0.18,vec3(${f(t.contrast)}))*0.18;
      return clamp(c,0.0,1.0);
    }`;
})();
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  lit_toneGLSL + '\nvec3 CustomToneMapping( vec3 color ) { return lit_tone( color * toneMappingExposure ); }');

const hemi = new THREE.HemisphereLight('#fff3dc', '#8a7460', CONFIG.look.sky); scene.add(hemi);
const sunDir = new THREE.Vector3(-9, 15, 8);
const sun = new THREE.DirectionalLight('#ffdcae', CONFIG.look.sun);
sun.position.set(-9, 15, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(lit_CONFIG.shadow.size[2], lit_CONFIG.shadow.size[2]);
sun.shadow.camera.left = -15; sun.shadow.camera.right = 15;
sun.shadow.camera.top = 15; sun.shadow.camera.bottom = -15;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 50;
sun.shadow.bias = -0.0003; sun.shadow.normalBias = lit_CONFIG.shadow.normalBias;
scene.add(sun); scene.add(sun.target);
// sky fill: a weak unshadowed light from the open side, so faces the sun misses still have form
const lit_fill = new THREE.DirectionalLight('#ffffff', 0.4); scene.add(lit_fill); scene.add(lit_fill.target);
const quality = { level: 2, auto: false, low: 0, manual: false, grace: 0 };
/* Per sky. sun/sunI/dir: the sun or moon. sky/gnd/skyI: hemisphere (sky above, bounce from the paving below). fill/fillI: sky fill.
   bg: horizon haze (background, fog and the sky's horizon). zen: zenith. exp: exposure. glowAt/glow: glow threshold and strength.
   lamp: point-light strength on lit lamps (0 = none). stars: 0..1. disc: brightness of the sun or moon disc in the sky. */
const SKIES = {
  day:   { bg: '#d6cab2', zen: '#5f96d2', sun: '#ffdfb0', sunI: 3.5, sky: '#eaf0ff', gnd: '#a98f6c', skyI: 1.06, fill: '#cfe0ff', fillI: 0.27, dir: [-10.5, 8, 7],   // v0.8.2: a lower sun (31 degrees, was 49) and less sky light, for longer and deeper shadows
           exp: 1.04, glowAt: 1.05, glow: 0.5, fog: 0.6, lamp: 0, stars: 0, disc: 9 },
  gold:  { bg: '#e0b98a', zen: '#6f93c0', sun: '#ffbe70', sunI: 3.75, sky: '#f3dccb', gnd: '#96684a', skyI: 0.92, fill: '#c9cdea', fillI: 0.3, dir: [-12, 6.4, 6.6],
           exp: 1.04, glowAt: 0.98, glow: 0.6, fog: 0.9, lamp: 0, stars: 0, disc: 10 },
  dusk:  { bg: '#9c84a4', zen: '#3d477e', sun: '#ff9360', sunI: 1.35, sky: '#9ea4ee', gnd: '#5b4a66', skyI: 1.32, fill: '#8f9be0', fillI: 0.36, dir: [-13, 4.6, 5.4],
           exp: 1.04, glowAt: 0.6, glow: 0.8, fog: 1.0, lamp: 5.0, stars: 0.25, disc: 5 },
  night: { bg: '#18233f', zen: '#0a1028', sun: '#86acff', sunI: 0.82, sky: '#4474e6', gnd: '#1a2440', skyI: 0.62, fill: '#4a70d2', fillI: 0.2, dir: [-7, 14, 8.5],
           exp: 1.0, glowAt: 0.5, glow: 0.8, fog: 1.0, lamp: 5.0, stars: 1, disc: 3 }
};
const lit_sky = { name: 'day', horizon: new THREE.Color(), zenith: new THREE.Color(), sunCol: new THREE.Color(), sunDir: new THREE.Vector3(0, 1, 0) };
scene.fog = new THREE.Fog('#d6cab2', 30, 190);

/* ---------------- the sky: a dome drawn at the far plane, part of the scene so mirrored cameras see it too ---------------- */
const lit_domeMat = new THREE.ShaderMaterial({
  uniforms: { uHor: { value: lit_sky.horizon }, uZen: { value: lit_sky.zenith }, uSunCol: { value: lit_sky.sunCol }, uSun: { value: lit_sky.sunDir }, uStars: { value: 0 }, uDisc: { value: 8 } },
  vertexShader: 'varying vec3 vDir; void main(){ vDir=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0); gl_Position=p.xyww; }',
  fragmentShader: `
    uniform vec3 uHor,uZen,uSunCol,uSun; uniform float uStars,uDisc; varying vec3 vDir;
    float lit_h(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    void main(){
      vec3 d=normalize(vDir); float h=max(d.y,0.0);
      vec3 c=mix(uHor,uZen,1.0-exp(-h*3.2));                      // haze at the horizon, clear above; below the horizon it is all haze
      float s=max(dot(d,uSun),0.0), up=smoothstep(-0.02,0.05,d.y);
      c+=uSunCol*(pow(s,7.0)*0.16+pow(s,70.0)*0.35)*(0.35+0.65*up); // glow round the sun
      c+=uSunCol*uDisc*smoothstep(0.99955,0.99975,s)*up;            // the disc itself
      if(uStars>0.0){ vec3 q=d*240.0, id=floor(q), f=fract(q)-0.5; float r=lit_h(id);
        c+=vec3(0.85,0.9,1.0)*uStars*step(0.93,r)*(r-0.93)*40.0*smoothstep(0.16,0.02,length(f))*smoothstep(0.03,0.3,d.y); }
      gl_FragColor=vec4(c,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  side: THREE.DoubleSide, depthWrite: false, fog: false
});
const lit_dome = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), lit_domeMat);
lit_dome.frustumCulled = false; lit_dome.renderOrder = 900; lit_dome.matrixAutoUpdate = false; lit_dome.name = 'lit_dome';
scene.add(lit_dome);

/* ---------------- lamps: a few real point lights that ride on whichever lit lamps are nearest the view ---------------- */
const lit_lampXYZ = [], lit_lampD = [], lit_lampSlot = [], lit_lampLights = [];
let lit_lampI = 0;
for (let i = 0; i < lit_CONFIG.lamps.max; i++) {
  const p = new THREE.PointLight(lit_CONFIG.lamps.color, 0, lit_CONFIG.lamps.reach, 2); p.visible = false; scene.add(p); lit_lampLights.push(p); lit_lampSlot.push(-1);
}
function lit_lampsFrame() {
  const n = lit_lampD.length, m = lit_lampLights.length; if (!n || !lit_lampI) return;
  // distance of every lamp from the middle of the view, and the distance of the first lamp that gets no light (rank m)
  for (let i = 0; i < n; i++) lit_lampD[i] = Math.hypot(lit_lampXYZ[i * 3] - camTarget.x, lit_lampXYZ[i * 3 + 2] - camTarget.z);
  let cut = 1e9;
  if (n > m) { let prev = -1; for (let k = 0; k <= m; k++) { let best = 1e9; for (let i = 0; i < n; i++) { const d = lit_lampD[i]; if (d > prev && d < best) best = d; } prev = best; } cut = prev; }
  // free the slots whose lamp fell out of the nearest m, then hand them to the newcomers (both are dark at that moment)
  for (let s = 0; s < m; s++) { const i = lit_lampSlot[s]; if (i >= 0 && lit_lampD[i] >= cut) lit_lampSlot[s] = -1; }
  for (let i = 0; i < n; i++) {
    if (lit_lampD[i] >= cut) continue;
    let has = false, free = -1; for (let s = 0; s < m; s++) { if (lit_lampSlot[s] === i) has = true; else if (lit_lampSlot[s] < 0 && free < 0) free = s; }
    if (!has && free >= 0) lit_lampSlot[free] = i;
  }
  for (let s = 0; s < m; s++) {
    const i = lit_lampSlot[s], p = lit_lampLights[s];
    if (i < 0) { p.intensity = 0; continue; }
    const k = clamp((cut - lit_lampD[i]) / lit_CONFIG.lamps.fade, 0, 1);
    p.position.set(lit_lampXYZ[i * 3], lit_lampXYZ[i * 3 + 1], lit_lampXYZ[i * 3 + 2]); p.intensity = lit_lampI * k * k * (3 - 2 * k);
  }
}

/* ---------------- where the sun stands: keep the sky's own direction unless it leaves the play space in shade ---------------- */
/* Analytic test, once per district: a grid of points over the play space (ground, and the tops of low solids such as hedges and
   walls), a ray from each towards the sun, against the level's buildings and solids as plain boxes. When the sky's own sun leaves
   less than `enough` of those points lit, other compass directions (and a slightly higher sun) are tried and the best is taken;
   turning away from the sky's own direction costs a little, so the sun moves only when it buys real sunlight.
   Azimuth: degrees from due south (behind the camera) towards east; -90 is a sun in the west. Elevation: degrees above the horizon. */
const lit_sunBoxes = [], lit_sunPts = [];
let lit_walled = 0;                     // 0 open district .. 1 walled in: how far the sky's own sun fell short of `enough`
function lit_sunSetup(L) {
  const C = lit_CONFIG.sunFit, bx = lit_sunBoxes, pt = lit_sunPts; bx.length = 0; pt.length = 0;
  for (const b of (L.buildings || [])) bx.push(b.x0, b.x1, 0, b.h || 4, b.z0, b.z1);
  for (const s of (L.solids || [])) if (s.look !== 'none') bx.push(s.x0, s.x1, s.y0 || 0, s.y1 || 1, s.z0, s.z1);
  const B = L.bounds; if (!B) return;
  const c = L.cam, x0 = c ? Math.max(c.xMin - C.pad, B.x0) : B.x0, x1 = c ? Math.min(c.xMax + C.pad, B.x1) : B.x1, z0 = c ? Math.max(c.zMin - C.pad, B.z0) : B.z0, z1 = c ? Math.min(c.zMax + C.pad, B.z1) : B.z1;
  const step = Math.max(C.step, Math.sqrt((x1 - x0) * (z1 - z0) / C.maxPts));
  for (let x = x0 + step / 2; x < x1; x += step) for (let z = z0 + step / 2; z < z1; z += step) {
    let wet = false; for (const w of (L.water || [])) if (x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1) { wet = true; break; }
    if (wet) continue;
    let y = 0.05; for (let i = 0; i < bx.length; i += 6) if (x > bx[i] && x < bx[i + 1] && z > bx[i + 4] && z < bx[i + 5] && bx[i + 2] < 0.3) y = Math.max(y, bx[i + 3] + 0.05);
    if (y <= C.yMax) pt.push(x, y, z);
  }
}
function lit_sunShare(dx, dy, dz) {      // the share of the play space a sun in direction (dx,dy,dz), a unit vector, reaches
  const bx = lit_sunBoxes, pt = lit_sunPts, n = pt.length / 3; if (!n) return 1;
  let hit = 0;
  for (let p = 0; p < pt.length; p += 3) {
    const px = pt[p], py = pt[p + 1], pz = pt[p + 2]; let shaded = false;
    for (let i = 0; i < bx.length && !shaded; i += 6) {
      if (bx[i + 3] <= py) continue;                                   // nothing lower than the point can shade it (the sun is above the horizon)
      let t0 = 0.02, t1 = 1e9, a0, a1;
      if (Math.abs(dx) < 1e-6) { if (px <= bx[i] || px >= bx[i + 1]) continue; } else { a0 = (bx[i] - px) / dx; a1 = (bx[i + 1] - px) / dx; if (a0 > a1) { const t = a0; a0 = a1; a1 = t; } if (a0 > t0) t0 = a0; if (a1 < t1) t1 = a1; if (t0 >= t1) continue; }
      a0 = (bx[i + 2] - py) / dy; a1 = (bx[i + 3] - py) / dy; if (a0 > t0) t0 = a0; if (a1 < t1) t1 = a1; if (t0 >= t1) continue;
      if (Math.abs(dz) < 1e-6) { if (pz <= bx[i + 4] || pz >= bx[i + 5]) continue; } else { a0 = (bx[i + 4] - pz) / dz; a1 = (bx[i + 5] - pz) / dz; if (a0 > a1) { const t = a0; a0 = a1; a1 = t; } if (a0 > t0) t0 = a0; if (a1 < t1) t1 = a1; if (t0 >= t1) continue; }
      shaded = true;
    }
    if (!shaded) hit++;
  }
  return hit / n;
}
function lit_sunAt(az, el, out) { const a = az * Math.PI / 180, e = el * Math.PI / 180; return out.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); }
// sets `out` to the unit direction towards the sun for this district and returns the share of the play space it lights
function lit_pickSun(L, sk, out) {
  const C = lit_CONFIG.sunFit, o = L.light || {};
  out.set(sk.dir[0], sk.dir[1], sk.dir[2]).normalize(); lit_walled = 0;
  const az0 = Math.atan2(out.x, out.z) * 180 / Math.PI, el0 = Math.asin(out.y) * 180 / Math.PI;
  lit_sunSetup(L);
  if (o.sunAz !== undefined || o.sunEl !== undefined) { lit_sunAt(o.sunAz !== undefined ? o.sunAz : az0, clamp(o.sunEl !== undefined ? o.sunEl : el0, 3, 89), out); return lit_sunShare(out.x, out.y, out.z); }
  let best = lit_sunShare(out.x, out.y, out.z), share = best, bAz = az0, bEl = el0;
  lit_walled = clamp((C.enough - share) / C.walledSpan, 0, 1);
  if (o.auto === false || share >= C.enough) return share;
  for (let e = 0; e < 2; e++) for (let i = 0; i < C.az.length; i++) {
    const az = C.az[i], el = Math.min(el0 + e * C.lift, 80), d = Math.abs(az - az0);
    lit_sunAt(az, el, lit_p);
    const s = lit_sunShare(lit_p.x, lit_p.y, lit_p.z), score = s - C.azCost * d - C.elCost * (el - el0);
    if (score > best + 1e-6) { best = score; share = s; bAz = az; bEl = el; }
  }
  lit_sunAt(bAz, bEl, out);
  return share;
}

const lit_o2 = new THREE.Color(), lit_o3 = new THREE.Color();
function applySky(L) {
  const sk = SKIES[L.sky] || SKIES.day, o = L.light || {}, C = lit_CONFIG.sunFit;
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  lit_sky.name = SKIES[L.sky] ? L.sky : 'day';
  scene.background.set(sk.bg); scene.fog.color.set(sk.bg); lit_fogK = sk.fog;
  lit_sky.horizon.set(sk.bg); lit_sky.zenith.set(sk.zen); lit_sky.sunCol.set(sk.sun);
  // the sun's place, and how much of the play space it lights. A walled-in district (one where the sky's own sun fell short) also
  // gets more, and cooler, light from the sky and from bounce, as a real court does from the open sky above and its own sunlit walls,
  // so its shade keeps colour and form. Open districts are left exactly as the sky says.
  lit_sky.sunShare = lit_pickSun(L, sk, sunDir); lit_sky.sunDir.copy(sunDir); sunDir.multiplyScalar(Math.hypot(sk.dir[0], sk.dir[1], sk.dir[2]));   // sunDir keeps the sky's own length (the fill light is placed from it)
  const shady = lit_walled; lit_sky.shadeLift = shady;
  sun.color.set(sk.sun); sun.intensity = sk.sunI * CONFIG.look.sun / 3.0 * num(o.sun, 1);
  hemi.color.set(sk.sky); if (shady > 0) hemi.color.lerp(lit_o2.set(sk.zen).lerp(lit_o3.set('#ffffff'), 0.55), C.cool * shady); hemi.groundColor.set(sk.gnd); hemi.intensity = sk.skyI * CONFIG.look.sky / 1.5 * num(o.ambient, 1 + C.ambient * shady);
  lit_fill.color.set(sk.fill); lit_fill.intensity = sk.fillI * num(o.fill, 1 + C.fill * shady);
  lit_domeMat.uniforms.uStars.value = sk.stars; lit_domeMat.uniforms.uDisc.value = sk.disc;
  const exp = sk.exp * num(o.exposure, 1);
  renderer.toneMappingExposure = exp;
  lit_U.uExp.value = exp; lit_U.uGlowAt.value = sk.glowAt; lit_U.uGlow.value = sk.glow;
  // the lit lamps of this district (decor lights them at dusk and night unless the level says otherwise)
  lit_lampXYZ.length = 0; lit_lampD.length = 0; lit_lampI = sk.lamp;
  const lampsOn = L.sky === 'dusk' || L.sky === 'night';
  for (const d of (L.decor || [])) if (d.kind === 'lamp' && (d.lit === undefined ? lampsOn : !!d.lit)) { lit_lampXYZ.push(d.x, (d.h || 3.2) + lit_CONFIG.lamps.yOff, d.z); lit_lampD.push(0); }
  const anyLamps = lit_lampI > 0 && lit_lampD.length > 0;
  for (let s = 0; s < lit_lampLights.length; s++) { lit_lampSlot[s] = -1; lit_lampLights[s].visible = anyLamps; lit_lampLights[s].intensity = 0; }
  lit_yTop = -1; lit_half.set(0, 0); quality.low = 0; quality.grace = lit_CONFIG.auto.grace;
}

/* ---------------- shadows: fit the sun's shadow box to what the camera sees, and snap it to whole texels ---------------- */
const lit_ax = new THREE.Vector3(), lit_ay = new THREE.Vector3(), lit_az = new THREE.Vector3(), lit_p = new THREE.Vector3(), lit_o = new THREE.Vector3();
const lit_half = new THREE.Vector2(), lit_box = new THREE.Box3();
let lit_yTop = -1, lit_fogK = 1;
function lit_fitShadow() {
  const C = lit_CONFIG.shadow, cam = sun.shadow.camera, yLo = W.waterY - 0.2;
  if (lit_yTop < 0) { lit_box.setFromObject(levelGroup); lit_yTop = clamp(lit_box.isEmpty() ? 8 : lit_box.max.y + 0.5, 3, C.yTopMax); }   // once per district
  lit_az.copy(sunDir).normalize(); lit_ax.crossVectors(UP, lit_az).normalize(); lit_ay.crossVectors(lit_az, lit_ax);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
  lit_o.setFromMatrixPosition(camera.matrixWorld);
  for (let i = 0; i < 8; i++) {
    lit_p.set(i & 1 ? 1 : -1, i & 2 ? 1 : -1, 0.5).unproject(camera).sub(lit_o).normalize();
    const Y = i & 4 ? lit_yTop : yLo;
    let t = lit_p.y < -0.02 ? (Y - lit_o.y) / lit_p.y : 1e9; t = clamp(t, 0, Math.min(camera.far, 400));
    lit_p.multiplyScalar(t).add(lit_o);
    const a = lit_p.dot(lit_ax), b = lit_p.dot(lit_ay), c = lit_p.dot(lit_az);
    if (a < x0) x0 = a; if (a > x1) x1 = a; if (b < y0) y0 = b; if (b > y1) y1 = b; if (c < z0) z0 = c; if (c > z1) z1 = c;
  }
  // size: in steps, growing at once but shrinking only when clearly too big, so the texel grid does not breathe with the camera
  const needX = Math.min((x1 - x0) / 2 + C.margin, C.maxHalf), needY = Math.min((y1 - y0) / 2 + C.margin, C.maxHalf);
  let hx = lit_half.x, hy = lit_half.y, changed = false;
  if (needX > hx || needX < hx - 1.5 * C.quant) { hx = Math.ceil(needX / C.quant) * C.quant; changed = true; }
  if (needY > hy || needY < hy - 1.5 * C.quant) { hy = Math.ceil(needY / C.quant) * C.quant; changed = true; }
  const size = C.size[quality.level];
  if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } changed = true; }
  // depth: from behind the lowest thing seen to in front of anything tall enough to shade it
  const back = (lit_yTop - yLo) / Math.max(lit_az.y, 0.12) + 3, depth = Math.ceil((z1 - z0 + back + 3) / 8) * 8;
  if (changed || cam.far !== depth) {
    lit_half.set(hx, hy); cam.left = -hx; cam.right = hx; cam.top = hy; cam.bottom = -hy; cam.near = 0.5; cam.far = depth; cam.updateProjectionMatrix();
    sun.shadow.bias = -C.bias / depth;
  }
  // centre, snapped to the texel grid in the light's own plane
  const tx = 2 * hx / size, ty = 2 * hy / size;
  const cx = Math.round((x0 + x1) / 2 / tx) * tx, cy = Math.round((y0 + y1) / 2 / ty) * ty, cz = Math.ceil((z1 + back) / 4) * 4;
  sun.position.set(0, 0, 0).addScaledVector(lit_ax, cx).addScaledVector(lit_ay, cy).addScaledVector(lit_az, cz);
  sun.target.position.copy(sun.position).addScaledVector(lit_az, -10);
  sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
}
function lightingFrame(dt) {
  // (the sun's shadow box is fitted to the view in renderFrame, so it is right even when a test moves the camera by hand)
  lit_fill.target.position.set(camTarget.x, 0, camTarget.z);
  lit_fill.position.set(camTarget.x - sunDir.x * 0.7, Math.hypot(sunDir.x, sunDir.z) * 0.75, camTarget.z + Math.abs(sunDir.z) * 1.3 + 4);
  lit_lampsFrame();
}

/* ---------------- the picture: lens (long-lens depth of field), glow, contact shading, tone, vignette, grain ---------------- */
const lens = { on: CONFIG.lens.on, ok: true, rt: null, auto: false };
const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const lit_U = {
  tColor: { value: null }, tDepth: { value: null }, tGlow: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uGRes: { value: new THREE.Vector2(1, 1) },
  uNear: { value: CONFIG.cam.near }, uFar: { value: CONFIG.cam.far }, uFocus: { value: CONFIG.cam.dist },
  uSharp: { value: CONFIG.lens.sharp }, uNearRange: { value: CONFIG.lens.nearRange }, uFarRange: { value: CONFIG.lens.farRange },
  uMaxR: { value: 10 }, uVig: { value: lit_CONFIG.vignette }, uGrain: { value: lit_CONFIG.grain }, uTime: { value: 0 },
  uExp: { value: 1 }, uGlowAt: { value: 1 }, uGlow: { value: 0.5 }, uAO: { value: lit_CONFIG.ao.strength }, uAORad: { value: lit_CONFIG.ao.radius },
  uTan: { value: new THREE.Vector2(0.1, 0.1) }, uDir: { value: new THREE.Vector2(1, 0) }
};
const lit_vs = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }';
const lit_depthGLSL = 'float viewZ(vec2 uv){ float z=texture2D(tDepth,uv).x*2.0-1.0; return 2.0*uNear*uFar/(uFar+uNear-z*(uFar-uNear)); }';
// the composite pass, in up to four flavours: lens blur on or off, glow and contact shading on or off
const lit_postMats = {};
function lit_postMat(dof, glow) {
  const key = (dof ? 'd' : '-') + (glow ? 'g' : '-');
  if (lit_postMats[key]) return lit_postMats[key];
  return lit_postMats[key] = new THREE.ShaderMaterial({
    defines: { TAPS: dof ? CONFIG.lens.taps : 1, GLOW: glow ? 1 : 0 }, uniforms: lit_U, vertexShader: lit_vs,
    fragmentShader: `
    precision highp float;
    uniform sampler2D tColor; uniform sampler2D tDepth; uniform sampler2D tGlow; uniform vec2 uRes;
    uniform float uNear,uFar,uFocus,uSharp,uNearRange,uFarRange,uMaxR,uVig,uGrain,uTime,uExp,uGlow,uAO;
    varying vec2 vUv;
    ${lit_depthGLSL}
    ${lit_toneGLSL}
    float coc(float z){ float dz=z-uFocus; float a=dz<0.0?(-dz-uSharp)/uNearRange:(dz-uSharp)/uFarRange; return clamp(a,0.0,1.0); }
    void main(){
      vec3 col=texture2D(tColor,vUv).rgb;
      #if TAPS > 1
      float cz=viewZ(vUv); float cc=coc(cz); float tot=1.0;
      for(int i=1;i<TAPS;i++){
        float fi=float(i); float r=sqrt(fi/float(TAPS))*uMaxR;
        vec2 uv=vUv+vec2(cos(fi*2.39996323),sin(fi*2.39996323))*r/uRes;
        float sz=viewZ(uv); float sc=coc(sz);
        if(sz>cz) sc=min(sc,cc*2.0);            // background must not bleed over sharper foreground
        float m=smoothstep(r-0.5,r+0.5,sc*uMaxR); // blurred foreground spreads over what is behind it
        col+=mix(col/tot,texture2D(tColor,uv).rgb,m); tot+=1.0;
      }
      col/=tot;
      #endif
      col*=uExp;
      #if GLOW == 1
      vec4 g=texture2D(tGlow,vUv);
      col=col*mix(1.0,g.a,uAO)+g.rgb*uGlow;     // contact shade, then glow on top
      #endif
      col=lit_tone(col);
      vec2 q=vUv-0.5; col*=1.0-uVig*dot(q,q)*2.2;
      col=mix(col*12.92,1.055*pow(col,vec3(0.41666))-0.055,step(vec3(0.0031308),col));   // sRGB
      col+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.0,vec2(12.9898,78.233)))*43758.5453)-0.5)*uGrain;   // faint grain; also hides banding
      gl_FragColor=vec4(col,1.0);
    }`,
    depthTest: false, depthWrite: false, toneMapped: false, fog: false
  });
}
// quarter-size target: rgb = what is bright enough to glow, a = contact shade (1 open, towards 0 tucked into a corner)
const lit_brightMat = new THREE.ShaderMaterial({
  defines: { AOTAPS: lit_CONFIG.ao.taps }, uniforms: lit_U, vertexShader: lit_vs,
  fragmentShader: `
    precision highp float;
    uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 uRes,uTan;
    uniform float uNear,uFar,uExp,uGlowAt,uAORad;
    varying vec2 vUv;
    ${lit_depthGLSL}
    vec3 vpos(vec2 uv){ float z=viewZ(uv); return vec3((uv*2.0-1.0)*uTan*z,-z); }
    void main(){
      vec2 px=1.0/uRes;
      vec3 c=(texture2D(tColor,vUv+px*vec2(-1.0,-1.0)).rgb+texture2D(tColor,vUv+px*vec2(1.0,-1.0)).rgb+texture2D(tColor,vUv+px*vec2(-1.0,1.0)).rgb+texture2D(tColor,vUv+px*vec2(1.0,1.0)).rgb)*0.25*uExp;
      c=min(c,vec3(${lit_CONFIG.glow.clampTo.toFixed(1)}));
      float m=max(c.r,max(c.g,c.b));
      c*=smoothstep(uGlowAt,uGlowAt+0.45,m);
      float ao=1.0;
      vec3 p0=vpos(vUv);
      if(-p0.z<uFar*0.98){
        vec3 n=normalize(cross(dFdx(p0),dFdy(p0)));
        vec2 rad=uAORad/(2.0*uTan*-p0.z);                         // the radius in metres, as a share of the screen
        float a0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))*6.2831853, occ=0.0;
        for(int i=0;i<AOTAPS;i++){
          float fi=float(i)+0.5, r=sqrt(fi/float(AOTAPS)), a=a0+fi*2.39996323;
          vec3 v=vpos(vUv+vec2(cos(a),sin(a))*r*rad)-p0;
          float d2=dot(v,v);
          occ+=max(dot(v,n)-0.025,0.0)/(d2+0.012)*step(d2,uAORad*uAORad*4.0);
        }
        ao=clamp(1.0-occ*uAORad*2.2/float(AOTAPS),0.0,1.0);
      }
      gl_FragColor=vec4(c,ao);
    }`,
  depthTest: false, depthWrite: false, toneMapped: false, fog: false, blending: THREE.NoBlending
});
const lit_blurMat = new THREE.ShaderMaterial({
  uniforms: lit_U, vertexShader: lit_vs,
  fragmentShader: `
    precision highp float;
    uniform sampler2D tGlow; uniform vec2 uGRes,uDir; varying vec2 vUv;
    void main(){
      vec2 d=uDir/uGRes;
      vec4 c0=texture2D(tGlow,vUv), a1=texture2D(tGlow,vUv+d*1.45), b1=texture2D(tGlow,vUv-d*1.45), a2=texture2D(tGlow,vUv+d*3.4), b2=texture2D(tGlow,vUv-d*3.4), a3=texture2D(tGlow,vUv+d*5.35), b3=texture2D(tGlow,vUv-d*5.35);
      vec3 c=c0.rgb*0.2+(a1.rgb+b1.rgb)*0.225+(a2.rgb+b2.rgb)*0.125+(a3.rgb+b3.rgb)*0.05;   // wide for the glow
      gl_FragColor=vec4(c,c0.a*0.4+(a1.a+b1.a)*0.3);                                       // narrow for the contact shade
    }`,
  depthTest: false, depthWrite: false, toneMapped: false, fog: false, blending: THREE.NoBlending
});
const lit_quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lit_postMat(lens.on, true)); lit_quad.frustumCulled = false;
postScene.add(lit_quad);
let lit_glowA = null, lit_glowB = null;
function makeRT(w, h) {
  if (lens.rt) { lens.rt.depthTexture.dispose(); lens.rt.dispose(); }
  if (lit_glowA) { lit_glowA.dispose(); lit_glowB.dispose(); lit_glowA = lit_glowB = null; }
  const half = renderer.capabilities.isWebGL2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
  if (!renderer.capabilities.isWebGL2) { lens.ok = false; lens.on = false; return; }
  const type = half ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const dt = new THREE.DepthTexture(w, h); dt.type = THREE.UnsignedIntType;
  lens.rt = new THREE.WebGLRenderTarget(w, h, { type, depthTexture: dt, depthBuffer: true, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const gw = Math.max(2, Math.round(w / lit_CONFIG.glow.div)), gh = Math.max(2, Math.round(h / lit_CONFIG.glow.div));
  lit_glowA = new THREE.WebGLRenderTarget(gw, gh, { type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  lit_glowB = new THREE.WebGLRenderTarget(gw, gh, { type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  lit_U.tColor.value = lens.rt.texture; lit_U.tDepth.value = dt;
  lit_U.uRes.value.set(w, h); lit_U.uGRes.value.set(gw, gh); lit_U.uMaxR.value = CONFIG.lens.maxRadius * h;
}
function setLensLabel() { $('lens').textContent = 'Quality: ' + ['low', 'medium', 'high'][quality.level] + (quality.auto ? ' (auto)' : ''); }
$('lens').addEventListener('click', () => { setQuality(quality.level > 0 ? quality.level - 1 : 2, false); });

function resize() {
  const pr = Math.max(Math.min(devicePixelRatio || 1, 1), Math.min(devicePixelRatio || 1, CONFIG.maxPixelRatio, Math.sqrt(CONFIG.maxPixels / (innerWidth * innerHeight))));
  renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  makeRT(Math.round(innerWidth * pr), Math.round(innerHeight * pr));
  setLensLabel();
}
addEventListener('resize', resize); resize();

const camFwd = new THREE.Vector3();
function renderFrame() {
  // things that follow the camera, whoever moved it: shadow box, sky dome, haze distances, lens focus
  lit_fitShadow();
  renderer.shadowMap.needsUpdate = true;            // one shadow pass this frame, used by the water prepass and the main view alike
  camera.getWorldDirection(camFwd);
  v3.copy(cat.pos).sub(camera.position); const focus = v3.dot(camFwd);
  const s = camera.far * 0.9; lit_dome.matrix.makeScale(s, s, s).setPosition(camera.position); lit_dome.matrixWorldNeedsUpdate = true;
  const gd = camFwd.y < -0.05 ? Math.min(camera.position.y / -camFwd.y, 1e4) : focus;   // distance to the ground along the view
  scene.fog.near = gd - lit_CONFIG.fog.before; scene.fog.far = gd - lit_CONFIG.fog.before + lit_CONFIG.fog.span / Math.max(lit_fogK, 0.01);
  waterPrepass();                                   // water part: reflections, if any
  if (quality.level > 0 && lens.ok && lens.rt) {
    const glow = quality.level > 1;
    lit_U.uFocus.value = focus - 0.3; lit_U.uNear.value = camera.near; lit_U.uFar.value = camera.far; lit_U.uTime.value = headless ? 0 : T;
    renderer.setRenderTarget(lens.rt); renderer.render(scene, camera);
    if (glow) {
      const ty = Math.tan(camera.fov * Math.PI / 360); lit_U.uTan.value.set(ty * camera.aspect, ty);
      lit_quad.material = lit_brightMat; renderer.setRenderTarget(lit_glowA); renderer.render(postScene, postCam);
      lit_quad.material = lit_blurMat;
      lit_U.tGlow.value = lit_glowA.texture; lit_U.uDir.value.set(1, 0); renderer.setRenderTarget(lit_glowB); renderer.render(postScene, postCam);
      lit_U.tGlow.value = lit_glowB.texture; lit_U.uDir.value.set(0, 1); renderer.setRenderTarget(lit_glowA); renderer.render(postScene, postCam);
      lit_U.tGlow.value = lit_glowA.texture;
    }
    lit_quad.material = lit_postMat(lens.on, glow);
    renderer.setRenderTarget(null); renderer.render(postScene, postCam);
  } else { renderer.setRenderTarget(null); renderer.render(scene, camera); }
}
function setQuality(level, auto) {
  quality.level = clamp(level, 0, 2); quality.auto = !!auto; quality.low = 0; quality.grace = lit_CONFIG.auto.grace;
  if (!auto) quality.manual = true;                 // once the player has chosen, the watch leaves it alone
  lens.on = quality.level > 0 && lens.ok; waterQuality(quality.level); setLensLabel();
}
// Steps down one level when the smoothed frame rate has stayed under CONFIG.lens.minFps for CONFIG.lens.checkSecs of play.
// A short dip only drains the count; long hitches (a district loading, shaders compiling, the tab asleep) do not count; it never steps up.
function qualityWatch(raw, fps) {
  if (quality.level <= 0 || quality.manual) return;
  if (raw > lit_CONFIG.auto.hitch) return;
  if (quality.grace > 0) { quality.grace -= raw; return; }
  if (fps < CONFIG.lens.minFps) quality.low += raw; else quality.low = Math.max(0, quality.low - raw * 2);
  if (quality.low > CONFIG.lens.checkSecs) setQuality(quality.level - 1, true);
}
