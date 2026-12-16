/* PART: water. The surface of the canals, the lagoon and fountain pools.
   Contract (called by the engine core, the decor part or the lighting part):
     waterSurface(g)      return ONE Object3D that draws geometry g. g holds every water surface of the district as flat quads:
                          attributes position, normal (0,1,0), uv (world x/3.1, z/3.1) and color (a grey shade: darker in a band against
                          quay walls, about 0.5; lighter in open water, up to 1). Canal and lagoon water lies at y = W.waterY (-0.6).
                          Fountain pools are in the same geometry at other heights: tell them apart by world y.
     waterLevel()         once per district, after the scenery is built.
     waterFrame(dt)       every frame. No allocations.
     waterPrepass()       every frame, called by the lighting part just before it draws the scene: the place to render a reflection.
     waterQuality(level)  the quality ladder changed: 2 high, 1 medium, 0 low. Reflections must be off below 2.

   HOW IT LOOKS, by quality level:
     2  a true planar reflection about y = W.waterY: the scene drawn once more, at half resolution, through a mirrored camera with
        an oblique near plane, into wat_rt. The shadow map is not redrawn for it. Skipped when no canal water is in view.
     1  no reflection pass. Instead ONE picture per district (wat_bake), taken the first time the district is drawn: the scenery
        (no boats under way, people or cat) seen along the mirrored view direction with a parallel camera. Because the game camera
        never turns and has a very long lens, that picture stays a convincing mirror wherever the camera pans. Nothing per frame.
     0  no render targets at all: sky-colour fresnel, ripples, glints and the wall band (a dark quay colour mirrored against walls).
   All three share one shader: ripple normals from a canvas texture, fresnel tuned for the 58 degree game camera, a green-teal
   body lit by the sun and sky with the sun's shadow, sun glints, a darker band against quay walls. Fountain pools (any water
   above W.waterY) never use the mirror: they get a lighter, simpler look.
   COLOUR (v0.7): the canals are an opaque jade at every hour. Two things keep them so. The open sky in the water is the per-sky
   colour wat_SKY[..].sky at all three levels: the lighting part's sky dome is hidden while the mirror or the bake is drawn (its
   blue-violet zenith, at the old fresnel, turned dusk and night water blue at level 2 only, and it drew as a small stray disc in
   the parallel-camera bake). And the hemisphere light's colour is nearly greyed out before it lights the body.
*/
const wat_u = THREE.UniformsUtils.merge([THREE.UniformsLib.lights, {
  wat_nrm: { value: null }, wat_refl: { value: null }, wat_tm: { value: new THREE.Matrix4() }, wat_bk: { value: new THREE.Vector4(0, 0, 1, 1) },
  wat_t: { value: 0 }, wat_y: { value: -0.6 }, wat_sunDir: { value: new THREE.Vector3(0, 1, 0) },
  wat_sun: { value: new THREE.Color() }, wat_amb: { value: new THREE.Color() }, wat_glint: { value: new THREE.Color() },
  wat_sky: { value: new THREE.Color() }, wat_deep: { value: new THREE.Color() }, wat_shal: { value: new THREE.Color() },
  wat_tint: { value: new THREE.Color() }, wat_quay: { value: new THREE.Color() }, wat_fr: { value: new THREE.Vector2(0.3, 1.5) }
}]);
// ripples: a tileable height field of small sharp-crested wavelets, stored as slope (r, g) and height (b)
wat_u.wat_nrm.value = canvasTex(256, 256, (g, w, h) => {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, H = new Float32Array(w * h), waves = [];
  for (let i = 0; i < 22; i++) { const a = rnd() * 6.283, k = 2 + Math.floor(rnd() * rnd() * 11), kx = Math.round(Math.cos(a) * k), kz = Math.round(Math.sin(a) * k * 0.7); if (kx || kz) waves.push([kx, kz, rnd() * 6.283, 1 / Math.hypot(kx, kz), i % 3]); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = 0; for (const q of waves) { const t = (q[0] * x / w + q[1] * y / h) * Math.PI + q[2]; v += q[3] * (q[4] ? Math.pow(0.5 + 0.5 * Math.sin(2 * t), 2.2) : 0.5 + 0.5 * Math.sin(2 * t)); }
    H[y * w + x] = v;
  }
  let lo = 1e9, hi = -1e9, gm = 0; for (let i = 0; i < H.length; i++) { lo = Math.min(lo, H[i]); hi = Math.max(hi, H[i]); }
  const at = (x, y) => H[((y + h) % h) * w + (x + w) % w];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) gm = Math.max(gm, Math.abs(at(x + 1, y) - at(x - 1, y)), Math.abs(at(x, y + 1) - at(x, y - 1)));
  const im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = (y * w + x) * 4;
    d[o] = 127.5 + 127.5 * (at(x + 1, y) - at(x - 1, y)) / gm; d[o + 1] = 127.5 + 127.5 * (at(x, y + 1) - at(x, y - 1)) / gm;
    d[o + 2] = 255 * (H[y * w + x] - lo) / (hi - lo); d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
}, [1, 1]);
wat_u.wat_nrm.value.colorSpace = THREE.NoColorSpace; wat_u.wat_nrm.value.flipY = false;

const wat_mat = shared(new THREE.ShaderMaterial({
  uniforms: wat_u, lights: true, vertexColors: true, defines: { WAT_MODE: 0, WAT_GS: '0.45', WAT_GW: '28.0' },
  vertexShader: `
    uniform mat4 wat_tm; uniform vec4 wat_bk; uniform float wat_y;
    varying vec3 vW; varying float vShade; varying float vPool; varying vec4 vRefl;
    #include <common>
    #include <shadowmap_pars_vertex>
    void main(){
      vec3 transformedNormal = normalMatrix * normal;
      vec4 worldPosition = modelMatrix * vec4( position, 1.0 );
      vW = worldPosition.xyz; vShade = clamp( color.r * 2.0 - 1.0, 0.0, 1.0 ); vPool = step( wat_y + 0.05, worldPosition.y );
      #if WAT_MODE == 2
        vRefl = wat_tm * worldPosition;
      #else
        vRefl = vec4( ( worldPosition.xz - wat_bk.xy ) * wat_bk.zw, 0.0, 1.0 );
      #endif
      gl_Position = projectionMatrix * viewMatrix * worldPosition;
      #include <shadowmap_vertex>
    }`,
  fragmentShader: `
    uniform sampler2D wat_nrm; uniform sampler2D wat_refl; uniform vec4 wat_bk;
    uniform float wat_t; uniform vec3 wat_sunDir; uniform vec2 wat_fr;
    uniform vec3 wat_sun, wat_amb, wat_glint, wat_sky, wat_deep, wat_shal, wat_tint, wat_quay;
    varying vec3 vW; varying float vShade; varying float vPool; varying vec4 vRefl;
    #include <common>
    #include <packing>
    #include <lights_pars_begin>
    #include <shadowmap_pars_fragment>
    #include <shadowmask_pars_fragment>
    void main(){
      float pool = step( 0.5, vPool );
      vec2 p = vW.xz * mix( 1.0, 2.6, pool );
      // two layers of wavelets crossing each other (the second turned a quarter), and a slow broad swell
      // v0.8.2: livelier. The wavelets run about two and a half times as fast, a little steeper, and the swell rolls through visibly
      vec3 a = texture2D( wat_nrm, p * 0.23 + wat_t * vec2( 0.041, 0.066 ) ).xyz;
      vec3 b = texture2D( wat_nrm, vec2( p.y, -p.x ) * 0.41 + wat_t * vec2( 0.083, -0.031 ) ).xyz;
      vec3 c = texture2D( wat_nrm, p * 0.061 + wat_t * vec2( -0.017, 0.012 ) ).xyz;
      float open = smoothstep( 0.0, 1.0, vShade );                 // 0 against a wall, 1 in open water
      float amp = mix( 0.4, 1.0, open ) * mix( 1.0, 0.6, pool );  // calmer in the lee of the quays
      vec2 sl = ( ( a.xy - 0.5 ) * 1.35 + vec2( -( b.y - 0.5 ), b.x - 0.5 ) * 1.1 + ( c.xy - 0.5 ) * 0.7 ) * 2.0 * amp;
      vec3 N = normalize( vec3( -sl.x * 0.5, 1.0, -sl.y * 0.5 ) );
      vec3 V = normalize( cameraPosition - vW );
      float sh = getShadowMask();
      // fresnel, bent so the mirror already shows from the game camera (32 degrees off the normal) and takes over at grazing angles
      float F = clamp( wat_fr.x + wat_fr.y * ( 1.0 - max( dot( V, N ), 0.0 ) ), 0.04, 0.9 );
      // what the surface mirrors
      vec3 refl = wat_sky;
      #if WAT_MODE == 2
        vec2 ruv = vRefl.xy / vRefl.w + sl * vec2( 0.22, 0.42 ) / vRefl.w;
        refl = texture2D( wat_refl, clamp( ruv, 0.002, 0.998 ) ).rgb;
      #elif WAT_MODE == 1
        vec2 ruv = vRefl.xy + sl * vec2( 0.11, 0.2 ) * wat_bk.zw;
        vec2 e = smoothstep( vec2( 0.0 ), vec2( 0.02 ), ruv ) * smoothstep( vec2( 0.0 ), vec2( 0.02 ), 1.0 - ruv );
        refl = mix( wat_sky, texture2D( wat_refl, clamp( ruv, 0.002, 0.998 ) ).rgb, e.x * e.y );
      #else
        float qb = 1.0 - smoothstep( 0.1, 0.9, open + sl.y * 0.5 );                    // the dark quay wall, mirrored in the band against it
        refl = mix( wat_sky, wat_quay, qb );
      #endif
      refl = mix( refl, wat_sky, pool ) * wat_tint * mix( 0.7, 1.0, sh );
      // the body of the water: green-teal, paler and greener in the shallows by the walls, lit by sun and sky
      float dp = clamp( open * 0.75 + ( c.z - 0.5 ) * 1.0 + 0.1, 0.0, 1.0 );
      vec3 body = mix( wat_shal, wat_deep, dp );
      body = mix( body, wat_shal * 1.5, pool * 0.75 );
      body *= wat_amb + wat_sun * sh * ( 0.8 + 0.6 * dot( N.xz, wat_sunDir.xz ) );
      vec3 col = mix( body, refl, F * mix( 1.0, 0.7, pool ) );
      col *= 0.8 + 0.42 * ( a.z * 0.55 + b.z * 0.45 ) * mix( 1.0, 0.4, pool );   // crests lighter, troughs darker: the surface is seen to move even where it mirrors plain sky
      col *= mix( 0.74, 1.0, open );                               // the darker band against quay walls
      #if WAT_MODE == 0
        col = mix( col, wat_quay * wat_tint * mix( 0.7, 1.0, sh ), qb * 0.5 * ( 1.0 - pool ) );   // with no mirror, the band has to say 'wall' by itself
      #endif
      // sun glints: a wavelet flashes where its slope is the one that throws the sun at the camera. The camera's own direction is
      // used for every pixel (not the ray to the pixel), so the sparkle is spread evenly over the screen; and the slope asked for
      // is capped to one the wavelets often reach, so the flashes are round dabs on the facets, not threads along the steepest crests.
      vec3 Vc = normalize( vec3( viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2] ) );
      vec3 Hv = normalize( wat_sunDir + Vc );
      vec2 hs = Hv.xz / max( Hv.y, 0.3 );
      hs *= min( 1.0, WAT_GS / max( length( hs ), 1e-4 ) );
      vec2 gd = -sl * 1.5 - hs;
      vec2 gp = vW.xz * vec2( 3.4, 8.0 ), gi = floor( gp );          // one possible dab per cell, wider than deep: a short dash
      vec2 gr = fract( sin( vec2( dot( gi, vec2( 127.1, 311.7 ) ), dot( gi, vec2( 269.5, 183.3 ) ) ) ) * 43758.5453 );
      float dab = smoothstep( 0.1, 0.0, length( fract( gp ) - 0.3 - 0.4 * gr ) - 0.07 - 0.16 * fract( gr.x * 7.3 + gr.y * 3.1 ) );
      float gl = dab * exp( -dot( gd, gd ) * WAT_GW ) * smoothstep( 0.3, 0.6, a.z );
      col += wat_glint * gl * sh * ( 0.35 + 0.65 * open );
      gl_FragColor = vec4( col, 1.0 );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
}));

// per sky: what the open sky looks like in the water, the deep and shallow body colours, a tint on everything mirrored, the
// dark quay mirrored in the wall band at level 0, fresnel (floor, slope), glint strength, and how far the sun's colour is greyed
// before it lights the body (sg: 0 keeps it, 1 is white light)
const wat_SKY = {
  day:   { sky: '#9dbdb8', deep: '#12635f', shal: '#3a9580', tint: '#c4e6d4', quay: '#3a4a40', fr: [0.1, 1.5], gl: 1.0, sg: 0.5 },
  gold:  { sky: '#b0b39a', deep: '#115f5c', shal: '#38907a', tint: '#c8e6d0', quay: '#4a4a36', fr: [0.1, 1.5], gl: 1.1, sg: 0.75 },
  dusk:  { sky: '#6f6678', deep: '#1a7468', shal: '#42977f', tint: '#c8e2d0', quay: '#33303a', fr: [0.04, 1.2], gl: 0.9, sg: 0.6 },
  night: { sky: '#1e3242', deep: '#135a48', shal: '#287a62', tint: '#cfeadc', quay: '#0c141a', fr: [0.2, 1.5], gl: 0.4, sg: 0.8 }
};
const wat_skyC = new THREE.Color(), wat_white = new THREE.Color(1, 1, 1);
const wat_cam = new THREE.PerspectiveCamera(), wat_ocam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 200);
const wat_plane = new THREE.Plane(), wat_q = new THREE.Vector4(), wat_v = new THREE.Vector3(), wat_f = new THREE.Vector3(), wat_up = new THREE.Vector3();
const wat_m4 = new THREE.Matrix4(), wat_frustum = new THREE.Frustum(), wat_bx = new THREE.Box3(), wat_all = new THREE.Box3(), wat_size = new THREE.Vector2(), wat_bkDir = new THREE.Vector3();
const wat_can = renderer.capabilities.isWebGL2;
let wat_level = 2, wat_mesh = null, wat_canal = false, wat_rt = null, wat_bake = null, wat_baked = false, wat_mode = 0;

function wat_grey(c, k) { const l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; c.r += (l - c.r) * k; c.g += (l - c.g) * k; c.b += (l - c.b) * k; }
function wat_target(old, w, h) {
  if (old && old.width === w && old.height === h) return old;
  if (old) { old.setSize(w, h); return old; }
  const half = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  return new THREE.WebGLRenderTarget(w, h, { type: half ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, generateMipmaps: false });
}
function wat_setMode(m) {
  wat_u.wat_refl.value = m === 2 ? wat_rt.texture : m === 1 ? wat_bake.texture : null;
  if (m !== wat_mode) { wat_mode = m; wat_mat.defines.WAT_MODE = m; wat_mat.needsUpdate = true; }
}
// move a camera's near plane onto the water (lowered by `drop`), so that nothing under the water is drawn. Works for both projections.
function wat_oblique(cam, drop) {
  wat_plane.normal.set(0, 1, 0); wat_plane.constant = -(W.waterY - drop); wat_plane.applyMatrix4(cam.matrixWorldInverse);
  const n = wat_plane.normal, pm = cam.projectionMatrix.elements, cw = wat_plane.constant;
  wat_q.set(Math.sign(n.x), Math.sign(n.y), 1, 1).applyMatrix4(cam.projectionMatrixInverse);
  const r4 = pm[3] * wat_q.x + pm[7] * wat_q.y + pm[11] * wat_q.z + pm[15] * wat_q.w;
  const k = 2 * r4 / (n.x * wat_q.x + n.y * wat_q.y + n.z * wat_q.z + cw * wat_q.w);
  pm[2] = n.x * k - pm[3]; pm[6] = n.y * k - pm[7]; pm[10] = n.z * k - pm[11]; pm[14] = cw * k - pm[15];
}
// draw the scene through `cam` into `rt` with the water hidden, and put back everything that was touched
function wat_draw(cam, rt) {
  const pRT = renderer.getRenderTarget(), pXR = renderer.xr.enabled, pSA = renderer.shadowMap.autoUpdate, pBG = scene.background, pDome = lit_dome.visible;
  wat_mesh.visible = false; lit_dome.visible = false; scene.background = wat_skyC; renderer.xr.enabled = false;
  if (sun.shadow.map) renderer.shadowMap.autoUpdate = false;      // reuse the shadow map as it stands
  renderer.setRenderTarget(rt); renderer.render(scene, cam);
  renderer.setRenderTarget(pRT); renderer.xr.enabled = pXR; renderer.shadowMap.autoUpdate = pSA; scene.background = pBG; wat_mesh.visible = true; lit_dome.visible = pDome;
}
function wat_inView() {
  wat_frustum.setFromProjectionMatrix(wat_m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const y = W.waterY;
  for (let i = 0; i < waters.length; i++) { const w = waters[i]; wat_bx.min.set(w.x0, y - 0.01, w.z0); wat_bx.max.set(w.x1, y + 0.01, w.z1); if (wat_frustum.intersectsBox(wat_bx)) return true; }
  for (let i = 0; i < waterOut.length; i++) { const w = waterOut[i]; wat_bx.min.set(w.x0, y - 0.01, w.z0); wat_bx.max.set(w.x1, y + 0.01, w.z1); if (wat_frustum.intersectsBox(wat_bx)) return true; }
  return false;
}
// level 2: the mirror, every frame
function wat_mirror() {
  renderer.getDrawingBufferSize(wat_size);
  const w = Math.max(2, Math.round(wat_size.x * 0.5)), h = Math.max(2, Math.round(wat_size.y * 0.5)), y = W.waterY;
  wat_rt = wat_target(wat_rt, w, h);
  wat_v.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(wat_f);
  wat_up.set(0, 1, 0).transformDirection(camera.matrixWorld); wat_up.y = -wat_up.y;
  wat_cam.position.set(wat_v.x, 2 * y - wat_v.y, wat_v.z); wat_cam.up.copy(wat_up);
  wat_v.set(wat_cam.position.x + wat_f.x, wat_cam.position.y - wat_f.y, wat_cam.position.z + wat_f.z); wat_cam.lookAt(wat_v);
  wat_cam.updateMatrixWorld();
  wat_cam.projectionMatrix.copy(camera.projectionMatrix); wat_cam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  wat_u.wat_tm.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(wat_cam.projectionMatrix).multiply(wat_cam.matrixWorldInverse);
  wat_oblique(wat_cam, 0.03);
  wat_draw(wat_cam, wat_rt);
}
// level 1: one picture of the district's scenery along the mirrored view direction, taken once
function wat_takeBake() {
  const B = L.bounds, y = W.waterY, pad = 8;
  const x0 = Math.max(wat_all.min.x, B.x0 - pad), x1 = Math.min(wat_all.max.x, B.x1 + pad), z0 = Math.max(wat_all.min.z, B.z0 - pad), z1 = Math.min(wat_all.max.z, B.z1 + pad);
  const s = Math.max(0.3, camBack.y), c = Math.sqrt(Math.max(0, 1 - s * s)) * (camBack.z < 0 ? -1 : 1), wx = Math.max(1, x1 - x0), wz = Math.max(1, z1 - z0);
  const ppm = Math.min(32, 1024 / wx, 1024 / wz);
  wat_bake = wat_target(wat_bake, Math.max(2, Math.round(wx * ppm)), Math.max(2, Math.round(wz * ppm)));
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, D = 70;
  wat_ocam.left = -wx / 2; wat_ocam.right = wx / 2; wat_ocam.top = wz * s / 2; wat_ocam.bottom = -wz * s / 2; wat_ocam.near = 1; wat_ocam.far = D + 90; wat_ocam.updateProjectionMatrix();
  wat_ocam.position.set(cx, y - s * D, cz + c * D); wat_ocam.up.set(0, c, s); wat_ocam.lookAt(cx, y, cz); wat_ocam.updateMatrixWorld();
  wat_oblique(wat_ocam, 0.03);
  wat_u.wat_bk.value.set(x0, z0, 1 / wx, 1 / wz);
  // boats under way, people and the cat would be frozen where they stood: leave them out
  const hid = [];
  for (const m of movers) if (m.s && m.s.mesh && m.s.mesh.visible) hid.push(m.s.mesh);
  for (const n of npcs) if (n.root && n.root.visible) hid.push(n.root);
  for (const o of scene.children) if (o.isSkinnedMesh && o.visible) hid.push(o);
  for (const o of hid) o.visible = false;
  wat_draw(wat_ocam, wat_bake);
  for (const o of hid) o.visible = true;
  wat_bkDir.copy(camBack); wat_baked = true;
}

function waterSurface(g) {
  const m = new THREE.Mesh(g, wat_mat); m.receiveShadow = true;
  const p = g.attributes.position; wat_all.makeEmpty(); wat_canal = false;
  for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) - W.waterY) < 0.05) { wat_canal = true; wat_all.expandByPoint(wat_v.set(p.getX(i), W.waterY, p.getZ(i))); }
  wat_mesh = m; wat_baked = false;
  return m;
}
function waterLevel() {
  wat_mesh = null; wat_canal = false; wat_baked = false;   // the district's water is built later, on its first frame
  const k = wat_SKY[L.sky] || wat_SKY.day;
  wat_u.wat_sky.value.set(k.sky); wat_skyC.set(k.sky); wat_u.wat_deep.value.set(k.deep); wat_u.wat_shal.value.set(k.shal); wat_u.wat_tint.value.set(k.tint); wat_u.wat_quay.value.set(k.quay);
  wat_u.wat_fr.value.set(k.fr[0], k.fr[1]); wat_u.wat_y.value = W.waterY;
}
function waterFrame(dt) { }
function waterPrepass() {
  // the light of this moment (the lighting part may change it at any time)
  wat_v.copy(sun.position).sub(sun.target.position).normalize(); wat_u.wat_sunDir.value.copy(wat_v);
  const k = wat_SKY[L && L.sky] || wat_SKY.day;
  wat_u.wat_sun.value.copy(sun.color).multiplyScalar(sun.intensity * Math.max(0, wat_v.y) / Math.PI);
  wat_u.wat_amb.value.copy(hemi.color).multiplyScalar(hemi.intensity / Math.PI);
  wat_grey(wat_u.wat_sun.value, k.sg); wat_grey(wat_u.wat_amb.value, 0.9);   // the water keeps its own colour under coloured light
  wat_u.wat_glint.value.copy(sun.color).lerp(wat_white, 0.45).multiplyScalar(sun.intensity * 0.55 * k.gl);
  wat_u.wat_t.value = T;
  if (!wat_mesh || wat_mesh.parent !== levelGroup) { wat_mesh = null; return; }
  if (headless || !wat_can || !wat_canal || wat_level === 0) { if (!headless) wat_setMode(0); return; }
  if (wat_level === 2) {
    if (!wat_inView()) return;
    wat_mirror(); wat_setMode(2);
  } else {
    if (wat_baked && wat_bkDir.distanceToSquared(camBack) > 1e-6) wat_baked = false;   // the view was tilted: take the picture again
    if (!wat_baked) { if (!sun.shadow.map) { wat_setMode(0); return; } wat_takeBake(); }
    wat_setMode(1);
  }
}
function waterQuality(level) {
  wat_level = level;
  if (level !== 2 && wat_rt) { if (wat_mode === 2) wat_setMode(0); wat_rt.dispose(); wat_rt = null; }
  if (level !== 1 && wat_bake) { if (wat_mode === 1) wat_setMode(0); wat_bake.dispose(); wat_bake = null; wat_baked = false; }
}
