/* PART: decor. Materials and looks for solids, street furniture, bridges, boats, the ground and quays, water, and their idle animation.

   HOW IT DRAWS. Almost everything here is flat-shaded geometry with VERTEX COLOURS, pushed into a handful of per-district
   batches that are turned into meshes on the first frame (dec_flush, called from animateWorld):
     dec_S  everything static that casts a shadow (furniture, bridges, static solids)        1 mesh, 2 draw calls with its shadow
     dec_G  ground-level detail that casts none (quay copings and walls, drains, patches)     1 draw call
     dec_E  unlit bits (lit lantern glass at dusk and night)                                 1 draw call, only if used
     dec_A  additive glows: lamp halos and the pools of light under them                    1 draw call, only if used
     dec_W  canal water and fountain pools                                                   1 draw call
     dec_F  falling fountain water                                                           1 draw call, only if used
   Things that move keep their own single mesh: a solid named in a trigger's `remove` or `slide`, a solid added after the
   first frame, each mover, each moored boat (it bobs), each tree (it sways), each washing line (one mesh, shader sway).
   A static solid therefore has an EMPTY Object3D as its `mesh` (its picture lives in dec_S). Set `batch: false` on a solid
   to force it to own a mesh.

   OPTIONAL FIELDS (all have defaults; nothing below is required)
   level      quaySteps: false    no water steps on the quays          drains: false   no drain covers in the paving
   solid      batch: false        own mesh (see above)                 valance: false  an 'awning:*' without its hanging edge
   stall      cloth: '#hex'       colour of the table cloth top (default cream)
   lamp       arms: 1 | 2 | 3     number of lanterns (default 1)       lit: true|false force the glow on or off (default: on at dusk and night)
   well       arch: true          wrought-iron overthrow with a pulley and bucket
   barrel     color: '#hex'
   post, pole color: '#hex' (as before), rope: false (post) no rope collar
   boat       style: 'sandolo' (default work boat) | 'gondola' | 'barge',  color: '#hex' hull colour (default: varied by position)
   bridge     look: 'brick' (default look: brick spandrels, Istrian stone trim) | 'stone' | 'marble'
   cafe       color: '#hex'       chair colour (default varied by position)
   tree       pit: false          no stone tree pit at the foot
   chimney    color: '#hex', h    shaft colour and height (default 0.9)
   mover      wake: false         no wake behind a gondola or barge,    color: '#hex' hull colour (gondola, as before)
*/
const dec_rnd = mulberry32(90210), dec_RR = (a, b) => a + dec_rnd() * (b - a);
const paveTile = canvasTex(512, 512, (g, w, h) => {
  const r = dec_RR;
  g.fillStyle = '#8e8371'; g.fillRect(0, 0, w, h);
  for (let y = 0, row = 0; y < h; y += 32, row++) {
    let x = -r(0, 60);
    while (x < w) {
      const sw = [48, 64, 96, 128][r(0, 4) | 0], k = r(0, 1);
      g.fillStyle = k < 0.07 ? `hsl(${r(36, 42)},${r(16, 24)}%,${r(70, 75)}%)` : k < 0.2 ? `hsl(${r(22, 30)},${r(8, 14)}%,${r(51, 56)}%)` : `hsl(${r(28, 38)},${r(10, 18)}%,${r(59, 67)}%)`;
      g.fillRect(x + 1, y + 1, sw - 2, 30); x += sw;
    }
  }
  for (let i = 0; i < 34; i++) { const x = r(0, w), y = r(0, h), q = r(20, 80); const gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, `rgba(${r(0, 1) < .6 ? '58,44,30' : '255,245,225'},${r(.04, .11)})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); }
  g.strokeStyle = 'rgba(60,48,36,.35)'; g.lineWidth = 1.2;
  for (let i = 0; i < 5; i++) { let x = r(40, w - 40), y = r(40, h - 40); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += r(-22, 22); y += r(8, 26); g.lineTo(x, y); } g.stroke(); }
  // bands of white Istrian stone, one each way per tile (every 8 units); they also hide the texture seam
  g.fillStyle = '#e4dccb'; g.fillRect(0, 0, 15, h); g.fillRect(0, 0, w, 15);
  g.strokeStyle = 'rgba(96,84,68,.5)'; g.lineWidth = 1.5;
  for (let k = 0; k < w; k += 72) { g.beginPath(); g.moveTo(0, k + 30); g.lineTo(15, k + 30); g.moveTo(k + 44, 0); g.lineTo(k + 44, 15); g.stroke(); }
  g.beginPath(); g.moveTo(15.5, 15); g.lineTo(15.5, h); g.moveTo(15, 15.5); g.lineTo(w, 15.5); g.stroke();
}, [1, 1]);
const plankTile = canvasTex(256, 256, (g, w, h) => { for (let x = 0; x < w; x += 32) { g.fillStyle = `hsl(30,${dec_RR(28, 38)}%,${dec_RR(42, 54)}%)`; g.fillRect(x + 1, 0, 30, h); } }, [1, 1]);
const waterTex = canvasTex(256, 256, (g, w, h) => {
  const r = dec_RR;
  g.fillStyle = '#3f8674'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) { const x = r(0, w), y = r(0, h), q = r(14, 44); for (const ox of [0, -w, w]) for (const oy of [0, -h, h]) { const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, q); gr.addColorStop(0, r(0, 1) < .55 ? 'rgba(20,74,70,.30)' : 'rgba(96,170,140,.26)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x + ox - q, y + oy - q, q * 2, q * 2); } }
  for (let i = 0; i < 70; i++) { const x = r(0, w), y = r(0, h), l = r(10, 34), t = r(1.5, 3.2); g.fillStyle = `rgba(236,255,246,${r(.35, .8)})`; for (const ox of [0, -w]) { g.beginPath(); g.ellipse(x + ox + l / 2, y, l / 2, t / 2, 0, 0, 7); g.fill(); } }
}, [1, 1]);
const dec_wo = { value: new THREE.Vector4() }, dec_time = { value: 0 };
const waterMat = shared(new THREE.MeshPhongMaterial({ color: '#ffffff', map: waterTex, shininess: 70, specular: '#6f9488', vertexColors: true }));
waterMat.onBeforeCompile = s => {   // two layers of the same texture drifting across each other; where their highlights meet, a glint
  s.uniforms.dec_wo = dec_wo;
  s.fragmentShader = 'uniform vec4 dec_wo;\n' + s.fragmentShader.replace('#include <map_fragment>', `#ifdef USE_MAP
  vec4 decW1 = texture2D( map, vMapUv + dec_wo.xy ); vec4 decW2 = texture2D( map, vMapUv * 0.63 + dec_wo.zw );
  vec4 sampledDiffuseColor = mix( decW1, decW2, 0.5 );
  sampledDiffuseColor.rgb += vec3( 0.55, 0.72, 0.64 ) * smoothstep( 0.10, 0.42, decW1.r * decW2.r );
  diffuseColor *= sampledDiffuseColor;
#endif`);
};
const groundMat = shared(M('#ffffff', { map: paveTile, flatShading: false }));
const dec_vc = shared(M('#ffffff', { vertexColors: true, side: THREE.DoubleSide }));
const dec_lit = shared(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
const dec_glowTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.5)'); gr.addColorStop(.6, 'rgba(255,255,255,.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const dec_add = shared(new THREE.MeshBasicMaterial({ map: dec_glowTex, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
const dec_fallTex = canvasTex(32, 64, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(240,252,250,${dec_RR(.35, .95)})`; g.fillRect(dec_RR(0, w - 4), dec_RR(-10, h), dec_RR(2, 5), dec_RR(8, 26)); } }, [1, 1]);
const dec_fallMat = shared(new THREE.MeshBasicMaterial({ map: dec_fallTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.85 }));
const dec_wakeMat = shared(new THREE.MeshBasicMaterial({ color: '#e8fff6', vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
const dec_washMat = shared(M('#ffffff', { vertexColors: true, side: THREE.DoubleSide }));
dec_washMat.onBeforeCompile = s => {   // each cloth swings from its own peg: dec_sw = (across.x, across.z, distance below the line, phase)
  s.uniforms.dec_t = dec_time;
  s.vertexShader = 'uniform float dec_t;\nattribute vec4 dec_sw;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  float decA = ( sin( dec_t * 1.6 + dec_sw.w - dec_sw.z * 2.2 ) * 0.26 + sin( dec_t * 0.57 + dec_sw.w * 1.7 ) * 0.16 ) * dec_sw.z;
  transformed.x += dec_sw.x * decA; transformed.z += dec_sw.y * decA; transformed.y += abs( decA ) * 0.25;`);
};
const MATS = {};
function lookMat(look) {
  look = look || 'stone';
  if (MATS[look]) return MATS[look];
  const aw = { red: '#c2452f', green: '#2f6b55', blue: '#3b6a9a', yellow: '#d9a93a', purple: '#6d4a8a', black: '#2b2a2e' };
  let m;
  if (look === 'wood' || look === 'crate') m = M('#ffffff', { map: woodTex });
  else if (look === 'plank') m = M('#ffffff', { map: plankTile, flatShading: false });
  else if (look === 'tile') { const t = roofTex.clone(); t.needsUpdate = true; t.repeat.set(2, 2); m = M('#ffffff', { map: t, flatShading: false }); }
  else if (look.startsWith('awning')) m = M('#ffffff', { map: stripeTex(aw[look.split(':')[1]] || aw.red, '#f4ecd8'), flatShading: false });
  else if (look[0] === '#') m = M(look);
  else m = M({ stone: '#d9d2c2', marble: '#efeae0', brick: '#b5654a', iron: '#3a3a40', hedge: '#4e7a48', gold: '#e2b93b', rope: '#c9b48a', glass: '#9fc9d4', dark: '#3a3028' }[look] || '#d9d2c2', look === 'gold' ? { emissive: '#6b4e00' } : {});
  return MATS[look] = shared(m);
}

/* ---------- a tiny builder for vertex-coloured, flat-shaded geometry ---------- */
function dec_h(x, z, k) { let n = Math.imul((Math.round(x * 8) | 0) + 7919 * ((k | 0) + 1), 374761393) ^ Math.imul((Math.round(z * 8) | 0) + 104729, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
const dec_cc = {};
function dec_c(c) { if (typeof c !== 'string') return c; let v = dec_cc[c]; if (!v) { const q = new THREE.Color(c); v = dec_cc[c] = [q.r, q.g, q.b]; } return v; }
function dec_k(c, k) { c = dec_c(c); return [c[0] * k, c[1] * k, c[2] * k]; }
function dec_mix(a, b, t) { a = dec_c(a); b = dec_c(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function dec_buf() { return { p: [], c: [], uv: [], ox: 0, oy: 0, oz: 0, cs: 1, sn: 0, kx: 0, kz: 0 }; }
// where the next pieces go: origin, yaw about y, and a lean (x and z shift per unit of height)
function dec_at(b, x, y, z, yaw, kx, kz) { b.ox = x; b.oy = y; b.oz = z; b.cs = Math.cos(yaw || 0); b.sn = Math.sin(yaw || 0); b.kx = kx || 0; b.kz = kz || 0; return b; }
function dec_v(b, x, y, z, c) { x += y * b.kx; z += y * b.kz; b.p.push(b.ox + x * b.cs + z * b.sn, b.oy + y, b.oz - x * b.sn + z * b.cs); b.c.push(c[0], c[1], c[2]); }
function dec_tri(b, A, B, C, c) { c = dec_c(c); dec_v(b, A[0], A[1], A[2], c); dec_v(b, B[0], B[1], B[2], c); dec_v(b, C[0], C[1], C[2], c); }
function dec_quad(b, A, B, C, D, c) { dec_tri(b, A, B, C, c); dec_tri(b, A, C, D, c); }
// skip: letters of faces to leave out. t top, b bottom, s south (+z), n north, e east (+x), w west. ct: another colour for the top
function dec_box(b, x0, x1, y0, y1, z0, z1, c, skip, ct) {
  skip = skip || '';
  if (!skip.includes('t')) dec_quad(b, [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], ct || c);
  if (!skip.includes('s')) dec_quad(b, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], c);
  if (!skip.includes('n')) dec_quad(b, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], c);
  if (!skip.includes('e')) dec_quad(b, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], c);
  if (!skip.includes('w')) dec_quad(b, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], c);
  if (!skip.includes('b')) dec_quad(b, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], c);
}
// a turned shape. pts: [radius, y, colour of the band below this point]; the colour may be a function (segment, ring).
// o: { x, z, rot, sx, sz, top: colour of a cap on the last ring, bot }
function dec_lathe(b, pts, seg, o) {
  o = o || {}; const a0 = o.rot || 0, sx = o.sx || 1, sz = o.sz || 1, cx = o.x || 0, cz = o.z || 0;
  const P = (r, y, j) => { const a = a0 + j / seg * Math.PI * 2; return [cx + Math.cos(a) * r * sx, y, cz + Math.sin(a) * r * sz]; };
  for (let i = 0; i < pts.length - 1; i++) {
    const A = pts[i], B = pts[i + 1];
    for (let j = 0; j < seg; j++) {
      const c = typeof B[2] === 'function' ? B[2](j, i) : B[2];
      if (B[0] > 1e-4) dec_tri(b, P(A[0], A[1], j), P(B[0], B[1], j), P(B[0], B[1], j + 1), c);
      if (A[0] > 1e-4) dec_tri(b, P(A[0], A[1], j), P(B[0], B[1], j + 1), P(A[0], A[1], j + 1), c);
    }
  }
  if (o.top) { const t = pts[pts.length - 1]; for (let j = 0; j < seg; j++) dec_tri(b, [cx, t[1], cz], P(t[0], t[1], j + 1), P(t[0], t[1], j), o.top); }
  if (o.bot) { const t = pts[0]; for (let j = 0; j < seg; j++) dec_tri(b, [cx, t[1], cz], P(t[0], t[1], j), P(t[0], t[1], j + 1), o.bot); }
}
function dec_rod(b, ax, ay, az, bx, by, bz, r, c, seg) {
  seg = seg || 4; const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz) || 1;
  let ux = 0, uy = 1, uz = 0; if (Math.abs(dy) / l > 0.9) { ux = 1; uy = 0; }
  let vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux; const vl = Math.hypot(vx, vy, vz); vx /= vl; vy /= vl; vz /= vl;
  ux = (vy * dz - vz * dy) / l; uy = (vz * dx - vx * dz) / l; uz = (vx * dy - vy * dx) / l;
  const P = (j, e) => { const a = j / seg * Math.PI * 2 + 0.6, cs = Math.cos(a) * r, sn = Math.sin(a) * r; return [(e ? bx : ax) + ux * cs + vx * sn, (e ? by : ay) + uy * cs + vy * sn, (e ? bz : az) + uz * cs + vz * sn]; };
  for (let j = 0; j < seg; j++) dec_quad(b, P(j + 1, 0), P(j + 1, 1), P(j, 1), P(j, 0), c);
}
const dec_ico = [];
function dec_icoP(detail) { const i = detail + 1; if (!dec_ico[i]) { let g = detail < 0 ? new THREE.OctahedronGeometry(1, 0) : new THREE.IcosahedronGeometry(1, detail); if (g.index) g = g.toNonIndexed(); dec_ico[i] = Array.from(g.attributes.position.array); g.dispose(); } return dec_ico[i]; }
// a faceted lump. detail -1: 8 faces, 0: 20, 1: 80. lump: how uneven (0 to 0.5)
function dec_blob(b, x, y, z, rx, ry, rz, c, detail, lump, seed) {
  const P = dec_icoP(detail === undefined ? 0 : detail); c = dec_c(c); seed = seed || 0;
  for (let i = 0; i < P.length; i += 9) {
    const ny = (P[i + 1] + P[i + 4] + P[i + 7]) / 3, k = (0.8 + 0.3 * (ny * 0.5 + 0.5)) * (lump ? 0.9 + 0.2 * dec_h(i, seed, 5) : 1), cc = [c[0] * k, c[1] * k, c[2] * k];
    for (let q = 0; q < 9; q += 3) {
      let px = P[i + q], py = P[i + q + 1], pz = P[i + q + 2];
      if (lump) { const s = 1 + lump * (dec_h(px * 40 + py * 17, pz * 40 - py * 29, seed) - 0.5); px *= s; py *= s; pz *= s; }
      dec_v(b, x + px * rx, y + py * ry, z + pz * rz, cc);
    }
  }
}
function dec_geo(b) {
  const p = new Float32Array(b.p), n = new Float32Array(p.length);
  for (let i = 0; i < p.length; i += 9) {
    const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (let q = 0; q < 9; q += 3) { n[i + q] = nx; n[i + q + 1] = ny; n[i + q + 2] = nz; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(b.c), b.c.length === b.p.length ? 3 : 4));
  if (b.uv.length) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b.uv), 2));
  return g;
}
function dec_mesh(b, mat, cast) { const m = new THREE.Mesh(dec_geo(b), mat || dec_vc); m.castShadow = cast !== false; m.receiveShadow = true; return m; }

/* ---------- per-district state ---------- */
let dec_S = null, dec_G = null, dec_E = null, dec_A = null, dec_W = null, dec_F = null, dec_open = false, dec_dyn = {}, dec_mode = null, dec_lamps = false;
const dec_bobs = [], dec_obst = [];
const dec_AW = { red: '#c2452f', green: '#2f6b55', blue: '#3b6a9a', yellow: '#d9a93a', purple: '#6d4a8a', black: '#2b2a2e' }, dec_CREAM = '#f4ecd8', dec_ISTRIA = '#ebe5d6', dec_IRON = '#34363b', dec_GOLD = '#e8bf45';
function dec_begin() {
  dec_S = dec_buf(); dec_G = dec_buf(); dec_E = dec_buf(); dec_A = dec_buf(); dec_W = dec_buf(); dec_F = dec_buf(); dec_open = true; dec_bobs.length = 0; dec_mode = null;
  dec_lamps = L.sky === 'dusk' || L.sky === 'night';
  dec_fallMat.color.set(L.sky === 'night' ? '#7f8fc0' : L.sky === 'dusk' ? '#d8c8d8' : '#ffffff');
  dec_wakeMat.color.set(L.sky === 'night' ? '#8fa6c8' : '#e8fff6');
  dec_dyn = {}; dec_obst.length = 0;
  let wetOnly = false;
  const ob = (x0, x1, z0, z1) => dec_obst.push([x0, x1, z0, z1, wetOnly || inWater((x0 + x1) / 2, (z0 + z1) / 2)]), pt = (x, z, r) => ob(x - r, x + r, z - r, z + r);
  for (const t of (L.triggers || [])) for (const a of (t.do || [])) { if (a.remove) dec_dyn[a.remove] = 1; if (a.slide) dec_dyn[a.slide] = 1; if (a.add) { wetOnly = true; ob(a.add.x0, a.add.x1, a.add.z0, a.add.z1); wetOnly = false; } }
  wetOnly = true; for (const s of (L.solids || [])) ob(s.x0, s.x1, s.z0, s.z1); wetOnly = false;
  for (const s of (L.buildings || [])) ob(s.x0, s.x1, s.z0, s.z1);
  for (const s of (L.ground || [])) ob(s.x0, s.x1, s.z0, s.z1);
  for (const d of (L.decor || [])) {
    if (d.kind === 'bridge') { wetOnly = true; ob(d.x0 - 0.3, d.x1 + 0.3, d.z0 - 0.3, d.z1 + 0.3); wetOnly = false; }
    else if (d.kind === 'stall') ob(d.x - (d.w || 2) / 2 - 0.5, d.x + (d.w || 2) / 2 + 0.5, d.z - 2, d.z + 0.6);
    else if (d.kind === 'boat') pt(d.x, d.z, (d.len || 4.2) / 2 + 0.3);
    else if (d.kind === 'fountain') pt(d.x, d.z, 1.6);
    else if (d.x !== undefined && d.kind !== 'chimney') pt(d.x, d.z, d.kind === 'well' ? 1.2 : 0.8);
  }
  wetOnly = true; for (const m of (L.movers || [])) { const s = m.size || [0.84, 3.4], rx = s[0] / 2 + 0.35, rz = s[1] / 2 + 0.35; for (let i = 0; i < m.path.length; i++) { const p = m.path[i], q = m.path[Math.min(i + 1, m.path.length - 1)], pz = p[p.length - 1], qz = q[q.length - 1]; ob(Math.min(p[0], q[0]) - rx, Math.max(p[0], q[0]) + rx, Math.min(pz, qz) - rz, Math.max(pz, qz) + rz); } }
  wetOnly = false; for (const p of (L.props || [])) pt(p.x, p.z, 0.5);
  for (const p of (L.npcs || [])) if (p.x !== undefined) pt(p.x, p.z, 0.6);
  if (L.loot) pt(L.loot.x, L.loot.z, 0.6); if (L.start) pt(L.start.x, L.start.z, 0.6);
}
// is the rectangle free of everything that stands in the district? wet: only count what stands in or over water
function dec_clear(x0, x1, z0, z1, wet) { for (const o of dec_obst) if ((!wet || o[4]) && o[0] < x1 && o[1] > x0 && o[2] < z1 && o[3] > z0) return false; return true; }
// turn the batches into meshes. Runs once, on the first frame after a district is built.
function dec_flush() {
  dec_open = false;
  if (dec_S.p.length) levelGroup.add(dec_mesh(dec_S));
  if (dec_G.p.length) levelGroup.add(dec_mesh(dec_G, dec_vc, false));
  if (dec_E.p.length) { const m = dec_mesh(dec_E, dec_lit, false); m.receiveShadow = false; levelGroup.add(m); }
  if (dec_W.p.length) {
    const g = new THREE.BufferGeometry(), n = new Float32Array(dec_W.p.length); for (let i = 1; i < n.length; i += 3) n[i] = 1;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(dec_W.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(dec_W.c), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(dec_W.uv), 2));
    const m = new THREE.Mesh(g, waterMat); m.receiveShadow = true; levelGroup.add(m);
  }
  for (const [b, mat, ro] of [[dec_F, dec_fallMat, 2], [dec_A, dec_add, 3]]) if (b.p.length) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.p), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b.uv), 2));
    if (b.c.length) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(b.c), 3));
    const m = new THREE.Mesh(g, mat); m.renderOrder = ro; levelGroup.add(m);
  }
  dec_S = dec_G = dec_E = dec_A = dec_W = dec_F = null;
}
// water: a quad with a shade at each corner (darker against walls)
function dec_wv(x, y, z, s) { dec_W.p.push(x, y, z); dec_W.c.push(0.5 + 0.5 * s, 0.56 + 0.44 * s, 0.54 + 0.46 * s); dec_W.uv.push(x / 3.1, z / 3.1); }
function dec_wq(A, B, C, D, sa, sb, sc, sd) { dec_wv(A[0], A[1], A[2], sa); dec_wv(B[0], B[1], B[2], sb); dec_wv(C[0], C[1], C[2], sc); dec_wv(A[0], A[1], A[2], sa); dec_wv(C[0], C[1], C[2], sc); dec_wv(D[0], D[1], D[2], sd); }
// a glow: a soft additive disc, lying flat or facing the camera (which always looks north and 58 degrees down)
function dec_glow(x, y, z, r, c, flat) {
  c = dec_c(c); const u = flat ? 0 : r * 0.53, w = flat ? r : -r * 0.848;
  const P = [[x - r, y - u, z + w], [x + r, y - u, z + w], [x + r, y + u, z - w], [x - r, y + u, z - w]], U = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (const i of [0, 1, 2, 0, 2, 3]) { dec_A.p.push(P[i][0], P[i][1], P[i][2]); dec_A.c.push(c[0], c[1], c[2]); dec_A.uv.push(U[i][0], U[i][1]); }
}

/* ---------- looks for solid boxes ---------- */
// a hanging cloth edge from (ax, az) to (bx, bz): s straight, then scallops (or points) t deep. Outward is to the right of a -> b.
function dec_valance(b, ax, az, bx, bz, y, n, s, t, col, pointy, bead) {
  for (let i = 0; i < n; i++) {
    const k0 = i / n, k1 = (i + 1) / n, x0 = ax + (bx - ax) * k0, z0 = az + (bz - az) * k0, x1 = ax + (bx - ax) * k1, z1 = az + (bz - az) * k1, c = typeof col === 'function' ? col(i) : col;
    dec_quad(b, [x0, y - s, z0], [x1, y - s, z1], [x1, y, z1], [x0, y, z0], c);
    if (pointy) { dec_tri(b, [x0, y - s, z0], [(x0 + x1) / 2, y - s - t, (z0 + z1) / 2], [x1, y - s, z1], c); if (bead) dec_blob(b, (x0 + x1) / 2, y - s - t - 0.015, (z0 + z1) / 2, 0.028, 0.028, 0.028, bead, -1); }
    else dec_quad(b, [x0 + (x1 - x0) * 0.28, y - s - t, z0 + (z1 - z0) * 0.28], [x0 + (x1 - x0) * 0.72, y - s - t, z0 + (z1 - z0) * 0.72], [x1, y - s, z1], [x0, y - s, z0], c);
  }
}
function dec_awning(b, d, x0, x1, y0, y1, z0, z1) {
  const A = dec_AW[(d.look || '').split(':')[1]] || dec_AW.red, w = x1 - x0, dp = z1 - z0, n = Math.max(3, Math.round(w / 0.32) | 1), bouncy = !!d.bouncy, sag = bouncy ? 0.05 : 0, nz = bouncy ? 4 : 1;
  const Y = (u, v) => y1 - sag * Math.sin(Math.PI * u) * Math.sin(Math.PI * v), col = i => i % 2 ? dec_CREAM : A;
  if (y1 - y0 >= 0.15) dec_box(b, x0, x1, y0, y1 - 0.01, z0, z1, dec_k(A, 0.8), 't' + ((d.y0 || 0) <= 0 ? 'b' : ''));
  for (let i = 0; i < n; i++) for (let k = 0; k < nz; k++) {
    const u0 = i / n, u1 = (i + 1) / n, v0 = k / nz, v1 = (k + 1) / nz, xa = x0 + w * u0, xb = x0 + w * u1, za = z0 + dp * v0, zb = z0 + dp * v1;
    dec_quad(b, [xa, Y(u0, v0), za], [xa, Y(u0, v1), zb], [xb, Y(u1, v1), zb], [xb, Y(u1, v0), za], col(i));
  }
  if (d.valance === false || (y1 - y0 >= 0.15 && (d.y0 || 0) < 0.3)) return;
  const m = Math.max(1, Math.round(dp / 0.32)), dark = dec_k(A, 0.9), bead = bouncy ? dec_GOLD : null;
  dec_valance(b, x0, z1, x1, z1, y1, n, bouncy ? 0.07 : 0.1, bouncy ? 0.15 : 0.1, i => dec_k(col(i), 0.94), bouncy, bead);
  dec_valance(b, x1, z1, x1, z0, y1, m, bouncy ? 0.07 : 0.1, bouncy ? 0.15 : 0.1, dark, bouncy, bead);
  dec_valance(b, x0, z0, x0, z1, y1, m, bouncy ? 0.07 : 0.1, bouncy ? 0.15 : 0.1, dark, bouncy, bead);
  dec_quad(b, [x1, y1 - 0.08, z0], [x0, y1 - 0.08, z0], [x0, y1, z0], [x1, y1, z0], dark);
}
// one slatted crate. faces: letters of the sides worth drawing (s, e, w, t)
function dec_crate(b, x0, x1, y0, y1, z0, z1, seed, faces) {
  const base = ['#a97c4f', '#b58a55', '#96683f', '#bf9460'][(dec_h(seed, 1, 7) * 4) | 0], t = 0.03, p = 0.07, hh = y1 - y0, e = 0.004;
  dec_box(b, x0 + t, x1 - t, y0, y1 - 0.02, z0 + t, z1 - t, '#4a3524', 'b');
  for (const [px, pz] of [[x0, z0], [x1 - p, z0], [x0, z1 - p], [x1 - p, z1 - p]]) dec_box(b, px, px + p, y0, y1, pz, pz + p, dec_k(base, 0.84), 'bt');
  const n = Math.max(2, Math.round(hh / 0.2)), bh = hh / n;
  for (let i = 0; i < n; i++) {
    const ya = y0 + i * bh + 0.014, yb = y0 + (i + 1) * bh - 0.014, c = dec_k(base, 0.9 + 0.2 * dec_h(seed + i, 2, 8));
    if (faces.includes('s')) dec_quad(b, [x0 + p, ya, z1 - e], [x1 - p, ya, z1 - e], [x1 - p, yb, z1 - e], [x0 + p, yb, z1 - e], c);
    if (faces.includes('e')) dec_quad(b, [x1 - e, ya, z1 - p], [x1 - e, ya, z0 + p], [x1 - e, yb, z0 + p], [x1 - e, yb, z1 - p], c);
    if (faces.includes('w')) dec_quad(b, [x0 + e, ya, z0 + p], [x0 + e, ya, z1 - p], [x0 + e, yb, z1 - p], [x0 + e, yb, z0 + p], c);
  }
  if (faces.includes('t')) { const m = Math.max(2, Math.round((z1 - z0) / 0.2)), bd = (z1 - z0) / m; for (let i = 0; i < m; i++) dec_quad(b, [x0, y1, z0 + i * bd + 0.012], [x0, y1, z0 + (i + 1) * bd - 0.012], [x1, y1, z0 + (i + 1) * bd - 0.012], [x1, y1, z0 + i * bd + 0.012], dec_k(base, 0.94 + 0.2 * dec_h(seed + i, 3, 9))); }
  if (faces.includes('s') && hh > 0.4) dec_quad(b, [x0 + p, y0 + 0.02, z1 + e], [x0 + p + 0.1, y0 + 0.02, z1 + e], [x1 - p, y1 - 0.02, z1 + e], [x1 - p - 0.1, y1 - 0.02, z1 + e], dec_k(base, 0.78));
}
function dec_planks(b, x0, x1, y0, y1, z0, z1, seed, skip) {
  const alongX = (x1 - x0) >= (z1 - z0), sw = alongX ? z1 - z0 : x1 - x0, n = Math.max(1, Math.round(sw / 0.24)), bw = sw / n, yb = y1 - y0 > 0.12 ? y1 - 0.05 : y0;
  if (yb > y0) dec_box(b, x0 + 0.03, x1 - 0.03, y0, yb, z0 + 0.03, z1 - 0.03, '#5a4230', 't' + skip);
  for (let i = 0; i < n; i++) {
    const c = dec_k(['#a07a50', '#8f6a44', '#b08a5c'][(dec_h(seed + i, 4, 3) * 3) | 0], 0.92 + 0.16 * dec_h(seed, i, 4)), e0 = 0.05 * dec_h(seed + i, 5, 5), e1 = 0.05 * dec_h(seed + i, 6, 6), g = n > 1 ? 0.012 : 0;
    if (alongX) dec_box(b, x0 + e0, x1 - e1, yb, y1, z0 + i * bw + g, z0 + (i + 1) * bw - g, dec_k(c, 0.8), yb > y0 ? 'b' : skip, c);
    else dec_box(b, x0 + i * bw + g, x0 + (i + 1) * bw - g, yb, y1, z0 + e0, z1 - e1, dec_k(c, 0.8), yb > y0 ? 'b' : skip, c);
  }
}
// coloured masonry on a south face
function dec_masonry(b, x0, x1, y0, y1, z, col, rh, bl, seed) {
  let rows = Math.max(1, Math.round((y1 - y0) / rh)), cols = Math.max(1, Math.round((x1 - x0) / bl));
  while (rows * cols > 70) { if (cols > rows * 2) cols = Math.ceil(cols / 2); else rows = Math.ceil(rows / 2); if (rows * cols <= 2) break; }
  for (let r = 0; r < rows; r++) {
    const ya = y0 + (y1 - y0) * r / rows, yb = y0 + (y1 - y0) * (r + 1) / rows, off = r % 2 ? 0.5 : 0;
    for (let q = -1; q < cols; q++) {
      const xa = Math.max(x0, x0 + (x1 - x0) * (q + off) / cols), xb = Math.min(x1, x0 + (x1 - x0) * (q + 1 + off) / cols); if (xb - xa < 1e-3) continue;
      dec_quad(b, [xa, ya, z], [xb, ya, z], [xb, yb, z], [xa, yb, z], dec_k(col, 0.88 + 0.2 * dec_h(seed + q * 3, r * 5 + 1, 11)));
    }
  }
}
function dec_bench(b, d, x0, x1, y0, y1, z0, z1) {
  const woodish = d.look === 'wood' || d.look === 'plank' || d.look === 'crate', alongX = (x1 - x0) >= (z1 - z0), col = d.look && d.look[0] === '#' ? d.look : d.look === 'marble' ? '#efeae0' : '#ddd6c6';
  const sup = (a0, a1, c) => { if (alongX) { dec_box(b, a0, a1, y0, y1 - 0.08, z0 + 0.06, z1 - 0.06, c, 'bt'); dec_box(b, a0 - 0.03, a1 + 0.03, y0, y0 + 0.06, z0 + 0.02, z1 - 0.02, c, 'b'); } else { dec_box(b, x0 + 0.06, x1 - 0.06, y0, y1 - 0.08, a0, a1, c, 'bt'); dec_box(b, x0 + 0.02, x1 - 0.02, y0, y0 + 0.06, a0 - 0.03, a1 + 0.03, c, 'b'); } };
  const a0 = alongX ? x0 : z0, a1 = alongX ? x1 : z1;
  sup(a0 + 0.16, a0 + 0.32, woodish ? dec_IRON : dec_k(col, 0.9)); sup(a1 - 0.32, a1 - 0.16, woodish ? dec_IRON : dec_k(col, 0.9));
  if (woodish) dec_planks(b, x0, x1, y1 - 0.06, y1, z0, z1, d.x0 || 0, '');
  else { dec_box(b, x0, x1, y1 - 0.08, y1, z0, z1, dec_k(col, 0.93), '', col); if (alongX) dec_quad(b, [x0 + 0.5, y1 - 0.062, z1 + 0.003], [x1 - 0.5, y1 - 0.062, z1 + 0.003], [x1 - 0.5, y1 - 0.02, z1 + 0.003], [x0 + 0.5, y1 - 0.02, z1 + 0.003], dec_k(col, 0.8)); }
}
// draws a solid box of size w, h, dp centred on the builder's origin; its walkable top is at +h/2
function dec_solid(b, d, w, h, dp) {
  const look = d.look || 'stone', x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2, z0 = -dp / 2, z1 = dp / 2;
  const sx = d.x0 || 0, sz = d.z0 || 0, seed = sx * 3 + sz * 7, thin = h < 0.15, gnd = (d.y0 || 0) <= 0.001, sk = gnd ? 'b' : '';
  if (dec_mode === 'bench') return dec_bench(b, d, x0, x1, y0, y1, z0, z1);
  if (look.startsWith('awning')) return dec_awning(b, d, x0, x1, y0, y1, z0, z1);
  if (look === 'plank' || (thin && (look === 'crate' || look === 'wood'))) return dec_planks(b, x0, x1, y0, y1, z0, z1, seed, sk);
  if (look === 'crate' || look === 'wood') {
    const nx = Math.max(1, Math.round(w / 0.95)), ny = Math.max(1, Math.round(h / 0.75)), nz = Math.max(1, Math.round(dp / 0.95));
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
      const g = 0.012, jx = j ? 0.03 * (dec_h(sx + i, sz + j, 12) - 0.5) : 0;
      dec_crate(b, x0 + w * i / nx + (i ? g : 0) + Math.max(0, jx), x0 + w * (i + 1) / nx - (i < nx - 1 ? g : 0) + Math.min(0, jx), y0 + h * j / ny, y0 + h * (j + 1) / ny - (j < ny - 1 ? 0.01 : 0), z0 + dp * k / nz + (k ? g : 0), z0 + dp * (k + 1) / nz - (k < nz - 1 ? g : 0), seed + i * 5 + j * 11 + k * 17, (k === nz - 1 ? 's' : '') + (i === nx - 1 ? 'e' : '') + (i === 0 ? 'w' : '') + (j === ny - 1 ? 't' : ''));
    }
    return;
  }
  if (look === 'hedge') {
    const g1 = '#4e7a48', g2 = '#5d8a4c', ry = Math.min(0.2, h * 0.4), nx = Math.max(1, Math.min(10, Math.round(w / 0.5))), nz = Math.max(1, Math.min(10, Math.round(dp / 0.5)));
    dec_box(b, x0 + 0.03, x1 - 0.03, y0, y1 - ry * 0.7, z0 + 0.03, z1 - 0.03, dec_k(g1, 0.82), 't' + sk);
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const q = dec_h(sx + i * 3, sz + k * 5, 13); dec_blob(b, x0 + w * (i + 0.5) / nx, y1 - ry, z0 + dp * (k + 0.5) / nz, w / nx * 0.62, ry, dp / nz * 0.62, dec_mix(g1, g2, q), 0, 0.22, seed + i * 7 + k * 13); }
    const ns = Math.max(1, Math.round(w / 0.6)), nv = Math.max(1, Math.min(4, Math.round((h - ry) / 0.55)));
    if (h > 0.7) for (let i = 0; i < ns; i++) for (let j = 0; j < nv; j++) dec_blob(b, x0 + w * (i + 0.5) / ns, y0 + (h - ry) * (j + 0.55) / nv, z1 - 0.06, w / ns * 0.58, (h - ry) / nv * 0.6, 0.1, dec_mix(g1, g2, dec_h(sx + i, sz + j, 14)), 0, 0.2, seed + i + j * 31);
    return;
  }
  if (look === 'rope') {
    const r = Math.min(h, Math.min(w, dp)) / 2, c1 = '#c9b48a', c2 = '#a8935f';
    if (h > w && h > dp) { const n = Math.max(2, Math.min(24, Math.round(h / 0.12))), pts = [[r, y0]]; for (let i = 1; i <= n; i++) pts.push([r, y0 + h * i / n, i % 2 ? c1 : c2]); return dec_lathe(b, pts, 5, { top: c1 }); }
    const ax = w >= dp, len = ax ? w : dp, n = Math.max(2, Math.min(24, Math.round(len / 0.14)));
    for (let i = 0; i < n; i++) { const a = -len / 2 + len * i / n, c = -len / 2 + len * (i + 1) / n; if (ax) dec_rod(b, a, y1 - r, 0, c, y1 - r, 0, r, i % 2 ? c1 : c2, 5); else dec_rod(b, 0, y1 - r, a, 0, y1 - r, c, r, i % 2 ? c1 : c2, 5); }
    return;
  }
  const col = look[0] === '#' ? look : ({ stone: '#d9d2c2', marble: '#efeae0', brick: '#b5654a', iron: '#3a3a40', gold: dec_GOLD, glass: '#9fc9d4', dark: '#3a3028', tile: '#b8583a' }[look] || '#d9d2c2');
  if (look === 'iron' && h > 0.4 && Math.min(w, dp) < 0.25) {      // a railing or gate
    const ax = w >= dp, len = ax ? w : dp, n = Math.max(2, Math.round(len / 0.15)), t = Math.min(w, dp) / 2, bt = Math.min(0.025, t);
    const bar = (a0, a1, ya, yb, s) => ax ? dec_box(b, a0, a1, ya, yb, -bt, bt, col, s) : dec_box(b, -bt, bt, ya, yb, a0, a1, col, s);
    bar(-len / 2, len / 2, y1 - 0.05, y1, ''); bar(-len / 2, len / 2, y0 + 0.04, y0 + 0.09, ''); bar(-len / 2, -len / 2 + 0.06, y0, y1, 'tb'); bar(len / 2 - 0.06, len / 2, y0, y1, 'tb');
    for (let i = 1; i < n; i++) { const a = -len / 2 + len * i / n; bar(a - 0.014, a + 0.014, y0 + 0.09, y1 - 0.05, 'tb'); }
    return;
  }
  if (thin) { dec_box(b, x0, x1, y0, y1, z0, z1, dec_k(col, 0.86), sk, look === 'glass' ? dec_k(col, 1.12) : col); return; }
  if (look === 'stone' || look === 'brick') {
    const cap = Math.min(0.07, h * 0.3), cc = look === 'brick' ? dec_ISTRIA : dec_k(col, 1.05), inn = 0.02;
    dec_box(b, x0 + inn, x1 - inn, y0, y1 - cap, z0 + inn, z1 - inn, dec_k(col, 0.95), 'ts' + sk);
    dec_masonry(b, x0 + inn, x1 - inn, y0, y1 - cap, z1 - inn, col, look === 'brick' ? 0.13 : 0.3, look === 'brick' ? 0.34 : 0.7, seed);
    dec_box(b, x0, x1, y1 - cap, y1, z0, z1, dec_k(cc, 0.94), '', cc);
    return;
  }
  if (look === 'marble' || look === 'gold') {
    const m = Math.min(0.07, h * 0.2), inn = Math.min(0.035, Math.min(w, dp) * 0.12);
    dec_box(b, x0, x1, y0, y0 + m, z0, z1, dec_k(col, 0.9), sk);
    dec_box(b, x0 + inn, x1 - inn, y0 + m, y1 - m, z0 + inn, z1 - inn, dec_k(col, 0.95), 'tb');
    dec_box(b, x0, x1, y1 - m, y1, z0, z1, dec_k(col, 0.93), '', col);
    if (w > 0.7 && h > 0.45) dec_quad(b, [x0 + inn + 0.1, y0 + m + 0.07, z1 - inn + 0.004], [x1 - inn - 0.1, y0 + m + 0.07, z1 - inn + 0.004], [x1 - inn - 0.1, y1 - m - 0.07, z1 - inn + 0.004], [x0 + inn + 0.1, y1 - m - 0.07, z1 - inn + 0.004], dec_k(col, look === 'gold' ? 0.8 : 0.88));
    return;
  }
  if (look === 'tile') {
    dec_box(b, x0, x1, y0, y1 - 0.01, z0, z1, dec_k(col, 0.8), 't' + sk);
    const rows = Math.max(1, Math.min(12, Math.round(dp / 0.3))), cols = Math.max(1, Math.min(12, Math.round(w / 0.45)));
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) dec_quad(b, [x0 + w * q / cols, y1, z0 + dp * r / rows], [x0 + w * q / cols, y1, z0 + dp * (r + 1) / rows], [x0 + w * (q + 1) / cols, y1, z0 + dp * (r + 1) / rows], [x0 + w * (q + 1) / cols, y1, z0 + dp * r / rows], dec_k(col, 0.86 + 0.26 * dec_h(sx + q, sz + r, 15)));
    return;
  }
  if (look === 'glass') {
    dec_box(b, x0, x1, y0, y1 - 0.012, z0, z1, dec_k(col, 0.9), sk, dec_k(col, 1.12)); const f = '#e9e4d8', t = 0.04;
    dec_box(b, x0, x1, y1 - 0.02, y1, z0, z0 + t, f, 'b'); dec_box(b, x0, x1, y1 - 0.02, y1, z1 - t, z1, f, 'b'); dec_box(b, x0, x0 + t, y1 - 0.02, y1, z0, z1, f, 'b'); dec_box(b, x1 - t, x1, y1 - 0.02, y1, z0, z1, f, 'b');
    if (w > 0.8) dec_box(b, -t / 2, t / 2, y1 - 0.02, y1, z0, z1, f, 'b');
    return;
  }
  dec_box(b, x0, x1, y0, y1, z0, z1, dec_k(col, 0.92), sk, dec_k(col, 1.04));
}
// the visible object for one solid box. Must be centred on the origin (the engine places it at the box centre and moves it with the solid).
function solidLook(d, y0) {
  const w = d.x1 - d.x0, h = d.y1 - y0, dp = d.z1 - d.z0;
  if (dec_mode === 'bridge') return new THREE.Object3D();                 // the whole bridge is drawn by dec_bridge
  if (dec_open && d.batch !== false && d.cast !== false && !(d.name && dec_dyn[d.name])) {
    dec_solid(dec_at(dec_S, (d.x0 + d.x1) / 2, (y0 + d.y1) / 2, (d.z0 + d.z1) / 2), d, w, h, dp);
    return new THREE.Object3D();
  }
  const b = dec_buf(); dec_solid(b, d, w, h, dp);
  return dec_mesh(b, dec_vc, d.cast !== false);
}

/* ---------- washing ---------- */
function washLine(a, b, n) {
  const B = dec_buf(), sw = [], dir = b.clone().sub(a), len = Math.hypot(dir.x, dir.z) || 1, ux = dir.x / len, uz = dir.z / len, px = -uz, pz = ux, seed = a.x * 3 + a.z * 5 + b.x;
  const at = k => { const p = a.clone().lerp(b, k); p.y -= Math.sin(k * Math.PI) * 0.25; return p; };
  let drop = 0, ph = 0;
  const mark = () => { while (sw.length < B.p.length / 3 * 4) sw.push(px, pz, drop, ph); };
  for (let i = 0; i < 6; i++) { const p = at(i / 6), q = at((i + 1) / 6); dec_rod(B, p.x, p.y, p.z, q.x, q.y, q.z, 0.012, '#efe6d2', 3); }
  mark();
  const cols = ['#f6f1e7', '#f6f1e7', '#d9604a', '#e9c46a', '#5c8fb3', '#f1ece0', '#8fb38a', '#e7a0a0', '#f6f1e7', '#7f9fc0', '#c98a5a'];
  // a flat piece hanging from the line: s along the line, t below it
  let o = null, col = null;
  const V = (s, t) => { drop = t; return [o.x + ux * s, o.y - t, o.z + uz * s]; };
  const Q = (s0, t0, s1, t1, c) => { const P = [[s0, t0], [s1, t0], [s1, t1], [s0, t1]].map(q => [V(q[0], q[1]), q[1]]); for (const i of [0, 1, 2, 0, 2, 3]) { dec_v(B, P[i][0][0], P[i][0][1], P[i][0][2], dec_c(c || col)); sw.push(px, pz, P[i][1], ph); } };
  for (let i = 0; i < n; i++) {
    const k = (i + 0.7 + (dec_h(seed, i, 21) - 0.5) * 0.3) / (n + 0.4), kind = (dec_h(seed, i, 22) * 6) | 0, s = 0.9 + 0.25 * dec_h(seed, i, 23);
    o = at(k); ph = dec_h(seed, i, 24) * 6.28; col = cols[(dec_h(seed, i, 25) * cols.length) | 0]; const dk = dec_k(col, 0.82);
    Q(-0.03, -0.03, 0.0, 0.05, '#8a6a44');
    if (kind === 0) { Q(-0.19 * s, 0.02, 0.19 * s, 0.5 * s); Q(-0.31 * s, 0.03, -0.19 * s, 0.24 * s, dk); Q(0.19 * s, 0.03, 0.31 * s, 0.24 * s, dk); Q(-0.06 * s, 0.02, 0.06 * s, 0.07 * s, dk); }   // shirt
    else if (kind === 1) { Q(-0.17 * s, 0.01, 0.17 * s, 0.16 * s); Q(-0.17 * s, 0.16 * s, -0.02 * s, 0.62 * s); Q(0.02 * s, 0.16 * s, 0.17 * s, 0.62 * s); }                                   // trousers
    else if (kind === 2) { Q(-0.36 * s, 0.01, 0.36 * s, 0.6 * s); Q(-0.36 * s, 0.5 * s, 0.36 * s, 0.54 * s, dk); }                                                                                 // sheet
    else if (kind === 3) { Q(-0.15 * s, 0.01, 0.15 * s, 0.5 * s); Q(-0.15 * s, 0.1 * s, 0.15 * s, 0.15 * s, dk); Q(-0.15 * s, 0.38 * s, 0.15 * s, 0.43 * s, dk); }                               // towel
    else if (kind === 4) { for (const q of [-0.1, 0.08]) { Q(q * s, 0.01, (q + 0.07) * s, 0.24 * s); Q(q * s, 0.2 * s, (q + 0.15) * s, 0.27 * s); } }                                            // socks
    else { Q(-0.13 * s, 0.01, 0.13 * s, 0.2 * s); Q(-0.19 * s, 0.2 * s, 0.19 * s, 0.4 * s); Q(-0.25 * s, 0.4 * s, 0.25 * s, 0.6 * s, dk); }                                                      // dress
  }
  const m = dec_mesh(B, dec_washMat); m.geometry.setAttribute('dec_sw', new THREE.BufferAttribute(new Float32Array(sw), 4)); m.receiveShadow = false; levelGroup.add(m);
}

/* ---------- boats ---------- */
// a lofted hull in the builder's frame: bow at -z, stern at +z, the deck the cat stands on at y = 0. Returns its stations.
function dec_hull(b, o) {
  const L2 = o.len / 2, bw = o.beam / 2, N = 10, st = [];
  for (let i = 0; i <= N; i++) {
    const t = -Math.cos(Math.PI * i / N), a = Math.abs(t), e = Math.max(0, (a - 0.5) / 0.5);
    const hw = Math.max(0.03, bw * Math.pow(Math.max(0, 1 - Math.pow(a, o.fine)), o.full)), g = o.gun + (t < 0 ? o.bow : o.stern) * Math.pow(e, 2.3);
    st.push({ z: t * L2, hw, g, kl: -0.5 + (0.5 + g - 0.08) * Math.pow(a, 6), a, hi: Math.max(0.012, hw - Math.min(0.05, hw * 0.45)) });
  }
  for (let i = 0; i < N; i++) {
    const s = st[i], q = st[i + 1], cov = (s.a + q.a) / 2 >= o.open, cs = s.kl + (s.g - s.kl) * 0.3, cq = q.kl + (q.g - q.kl) * 0.3;
    for (const m of [1, -1]) {
      const F = (A, B, C, D, c) => m > 0 ? dec_quad(b, A, B, C, D, c) : dec_quad(b, [-D[0], D[1], D[2]], [-C[0], C[1], C[2]], [-B[0], B[1], B[2]], [-A[0], A[1], A[2]], c);
      F([q.hw * 0.72, cq, q.z], [s.hw * 0.72, cs, s.z], [s.hw, s.g, s.z], [q.hw, q.g, q.z], o.col);
      F([0, q.kl, q.z], [0, s.kl, s.z], [s.hw * 0.72, cs, s.z], [q.hw * 0.72, cq, q.z], dec_k(o.col, 0.8));
      F([s.hi, s.g, s.z], [s.hi, s.g, q.z].map((v, k) => k === 0 ? q.hi : k === 1 ? q.g : v), [q.hw, q.g, q.z], [s.hw, s.g, s.z], o.rim);
      if (cov) F([0, s.g + 0.03, s.z], [0, q.g + 0.03, q.z], [q.hi, q.g, q.z], [s.hi, s.g, s.z], o.deck);
      else { F([s.hi, 0, s.z], [q.hi, 0, q.z], [q.hi, q.g, q.z], [s.hi, s.g, s.z], o.inner); F([0, 0, s.z], [0, 0, q.z], [q.hi, 0, q.z], [s.hi, 0, s.z], typeof o.floor === 'function' ? o.floor(i) : o.floor); }
    }
    if (i > 0) { const p = st[i - 1], pc = (p.a + s.a) / 2 >= o.open; if (pc !== cov) dec_quad(b, [-s.hi, 0, s.z], [s.hi, 0, s.z], [s.hi, s.g + 0.02, s.z], [-s.hi, s.g + 0.02, s.z], o.deck); }
  }
  return st;
}
const dec_hwAt = (st, z) => { for (let i = 0; i < st.length - 1; i++) if (z <= st[i + 1].z) { const k = (z - st[i].z) / (st[i + 1].z - st[i].z); return st[i].hi + (st[i + 1].hi - st[i].hi) * k; } return 0.03; };
// a gondola for a walkable deck of half length hl: black, curved up at both ends, the comb-shaped iron at the prow
function dec_gondola(b, hl, col) {
  const len = hl * 2 / 0.8, L2 = len / 2, iron = '#c9ccd2', red = '#9c2f2c';
  const st = dec_hull(b, { len, beam: 1.02, gun: 0.1, bow: 0.62, stern: 0.46, fine: 2.7, full: 0.72, open: 0.8, col: col || '#1f1e22', rim: '#3d3a3c', deck: '#2a282c', inner: '#2e2a28', floor: i => i % 2 ? '#3a3230' : '#433a36' });
  const zb = -L2, gb = 0.72;
  dec_box(b, -0.02, 0.02, gb - 0.3, gb + 0.3, zb - 0.05, zb + 0.05, iron); dec_box(b, -0.022, 0.022, gb + 0.2, gb + 0.38, zb - 0.2, zb + 0.03, iron); dec_box(b, -0.02, 0.02, gb + 0.1, gb + 0.22, zb - 0.26, zb - 0.16, iron);
  for (let i = 0; i < 5; i++) dec_box(b, -0.018, 0.018, gb - 0.27 + i * 0.075, gb - 0.23 + i * 0.075, zb - 0.19, zb - 0.04, iron);
  dec_box(b, -0.018, 0.018, gb - 0.06, gb - 0.02, zb + 0.04, zb + 0.15, iron);
  const gs = 0.56; dec_box(b, -0.02, 0.02, gs - 0.12, gs + 0.14, L2 - 0.05, L2 + 0.04, iron); dec_box(b, -0.02, 0.02, gs + 0.08, gs + 0.16, L2 - 0.15, L2 - 0.03, iron);
  const zs = hl * 0.02, hi = dec_hwAt(st, zs) - 0.03;                 // the seat: a red cushion and a low back
  dec_box(b, -hi, hi, 0, 0.035, zs - hl * 0.34, zs, red, 'b', '#b23a34');
  dec_box(b, -hi, hi, 0, 0.24, zs, zs + 0.05, '#2a2628', 'b', dec_GOLD); dec_quad(b, [-hi + 0.03, 0.04, zs - 0.003], [hi - 0.03, 0.04, zs - 0.003], [hi - 0.03, 0.21, zs - 0.003], [-hi + 0.03, 0.21, zs - 0.003], red);
  for (const m of [-1, 1]) dec_blob(b, m * (dec_hwAt(st, -hl * 0.2) + 0.025), 0.14, -hl * 0.2, 0.03, 0.045, 0.05, dec_GOLD, -1);
  const zf = hl * 0.52, xf = dec_hwAt(st, zf) + 0.01;                 // the oar rest
  dec_box(b, xf - 0.025, xf + 0.025, 0.08, 0.36, zf - 0.03, zf + 0.03, '#6b4a30', 'b'); dec_box(b, xf - 0.03, xf + 0.05, 0.36, 0.43, zf - 0.07, zf + 0.05, '#7a5536');
  return st;
}
const dec_boatCols = ['#3d5a6b', '#5a4632', '#2f4f44', '#7a2f2a', '#28262a', '#6b5a3a', '#34506b'];
// a plain work boat
function dec_sandolo(b, len, col, seed) {
  const L2 = len / 2, wd = '#a9825a';
  const st = dec_hull(b, { len, beam: 1.04, gun: 0.085, bow: 0.3, stern: 0.13, fine: 2.9, full: 0.62, open: 0.84, col, rim: dec_mix(col, '#e8dcc0', 0.45), deck: dec_mix(col, '#c8b48a', 0.3), inner: dec_k(wd, 0.7), floor: i => dec_k(wd, 0.86 + 0.2 * dec_h(seed, i, 31)) });
  const zt = -L2 * 0.36, ht = dec_hwAt(st, zt); dec_box(b, -ht, ht, 0.0, 0.05, zt - 0.09, zt + 0.09, dec_k(wd, 0.75), 'b', dec_k(wd, 1.05));
  const xo = (dec_h(seed, 2, 32) < 0.5 ? -1 : 1) * 0.27;
  dec_rod(b, xo, 0.03, -L2 * 0.2, xo * 0.9, 0.03, L2 * 0.62, 0.016, '#c9a877', 4); dec_box(b, xo * 0.9 - 0.045, xo * 0.9 + 0.045, 0.012, 0.03, L2 * 0.5, L2 * 0.68, '#b5483a', 'b');
  const s9 = st[1]; dec_lathe(b, [[0.1, s9.g + 0.04], [0.1, s9.g + 0.08, '#c9b48a'], [0.045, s9.g + 0.08, '#b8a276'], [0.045, s9.g + 0.04, '#a8935f']], 6, { z: -L2 * 0.86 });
  return st;
}
// a broad, blunt barge for a deck of half extents hw x hl
function dec_barge(b, hw, hl, col) {
  const len = hl * 2 * 1.13, L2 = len / 2, wd = '#9a7850';
  const st = dec_hull(b, { len, beam: hw * 2 * 1.14, gun: 0.07, bow: 0.16, stern: 0.09, fine: 7, full: 0.5, open: 0.9, col: col || '#5a4632', rim: '#c8b48a', deck: '#7a6040', inner: '#6b5236', floor: i => dec_k(wd, 0.88 + 0.18 * dec_h(i, 3, 33)) });
  for (const m of [-1, 1]) dec_lathe(b, [[0.05, st[1].g + 0.02], [0.05, st[1].g + 0.16, dec_IRON], [0.065, st[1].g + 0.19, dec_IRON]], 5, { x: m * hw * 0.35, z: -L2 * 0.93, top: dec_IRON });
  return st;
}
function boatHull(len, parent, col, style) {
  const g = new THREE.Group(), b = dec_buf(), seed = len * 13 + (parent ? 1 : 0);
  if (style === 'gondola' || (!style && !col)) dec_gondola(b, len * 0.4, col); else if (style === 'barge') dec_barge(b, 0.6, len * 0.42, col); else dec_sandolo(b, len, col || dec_boatCols[0], seed);
  g.add(dec_mesh(b)); (parent || levelGroup).add(g); return g;
}

/* ---------- street furniture ---------- */
const dec_STONE = '#d9d2c2';
function dec_wares(b, kind, cx, cz, tw, seed, low) {
  const H = k => dec_h(seed, k, 41), y = 0.84, td = 0.3;
  const tray = (c, rim) => { dec_box(b, cx - tw, cx + tw, y, y + 0.035, cz - td, cz + td, rim, 'b', c); };
  if (kind === 'fish') {
    tray('#e6f0f2', '#8a6a48'); const n = low ? 3 : 5;
    for (let i = 0; i < n; i++) { const a = (H(i) - 0.5) * 0.9, fx = cx + (i - (n - 1) / 2) * tw * 1.6 / n, fz = cz + (H(i + 9) - 0.5) * 0.2; const c = H(i + 20) < 0.3 ? '#d9a59a' : '#a9b4bd';
      const cs = Math.cos(a), sn = Math.sin(a), l = 0.13, R2 = (u, v) => [fx + u * cs + v * sn, y + 0.062, fz - u * sn + v * cs];
      dec_quad(b, R2(0, -l), R2(-0.05, -0.02), R2(0, l * 0.75), R2(0.05, -0.02), c); dec_tri(b, R2(0, l * 0.6), R2(-0.05, l * 1.25), R2(0.05, l * 1.25), dec_k(c, 0.8)); dec_quad(b, R2(-0.012, -l * 0.72), R2(-0.012, -l * 0.55), R2(0.012, -l * 0.55), R2(0.012, -l * 0.72), '#2b2a2e'); }
  } else if (kind === 'fruit' || kind === 'veg') {
    const cols = kind === 'fruit' ? (cx < 0 ? ['#e8892b', '#ee9a35'] : ['#c8402f', '#e8cf3a', '#9cba3c']) : (cx < 0 ? ['#6f9a4a', '#88ad52', '#5c8540'] : ['#c8402f', '#7a3f6b', '#e08a35']);
    tray('#7a5536', '#9a7448'); const nx = Math.max(2, Math.round(tw * 2 / 0.13)), nz = low ? 2 : 4, r = Math.min(0.062, tw / nx * 0.95);
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) dec_blob(b, cx - tw + tw * 2 * (i + 0.5) / nx, y + 0.035 + r * 0.9, cz - td + (low ? 0.3 : 0) + td * 2 * (k + 0.5) / 4, r, r, r, cols[(H(i * 7 + k) * cols.length) | 0], -1);
    if (!low) for (let i = 0; i < nx - 1; i++) dec_blob(b, cx - tw + tw * 2 * (i + 1) / nx, y + 0.035 + r * 2.2, cz - 0.08, r, r, r, cols[(H(i + 50) * cols.length) | 0], -1);
  } else if (kind === 'bread') {
    tray('#d9c9a0', '#9a7448'); const n = low ? 2 : 4;
    for (let i = 0; i < n; i++) dec_blob(b, cx - tw * 0.6 + tw * 1.2 * i / Math.max(1, n - 1), y + 0.085, cz - 0.08 + (i % 2) * 0.12, 0.085, 0.055, 0.13, i % 2 ? '#c98f4e' : '#b87a3c', 0);
    if (!low) for (let i = 0; i < 3; i++) dec_rod(b, cx - tw * 0.7 + i * 0.07, y + 0.07, cz + 0.12, cx - tw * 0.3 + i * 0.07, y + 0.1, cz + 0.29, 0.032, '#d9a860', 4);
  } else if (kind === 'cheese') {
    tray('#c9b48a', '#8a6a48'); const wheel = (x, z, yy, r) => dec_lathe(b, [[r, yy], [r, yy + 0.085, '#d9a93a']], 8, { x, z, top: '#f0d060' });
    wheel(cx - tw * 0.4, cz - 0.05, y + 0.035, 0.15); if (!low) { wheel(cx - tw * 0.4, cz - 0.05, y + 0.12, 0.12); wheel(cx + tw * 0.5, cz + 0.12, y + 0.035, 0.1); }
    dec_tri(b, [cx + tw * 0.1, y + 0.1, cz - 0.2], [cx + tw * 0.1, y + 0.1, cz - 0.02], [cx + tw * 0.8, y + 0.1, cz - 0.11], '#f4dc7a'); dec_quad(b, [cx + tw * 0.1, y + 0.035, cz - 0.02], [cx + tw * 0.8, y + 0.035, cz - 0.11], [cx + tw * 0.8, y + 0.1, cz - 0.11], [cx + tw * 0.1, y + 0.1, cz - 0.02], '#e8c855');
  } else if (kind === 'masks') {
    dec_box(b, cx - tw, cx + tw, y, y + 0.012, cz - td, cz + td, '#3a2a44', 'b'); const cols = ['#f4f0e8', dec_GOLD, '#c2452f', '#f4f0e8', '#2b2a2e', '#3b6a9a'], n = low ? 2 : 3;
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const mx = cx - tw * 0.66 + tw * 1.32 * i / Math.max(1, n - 1), mz = cz - 0.12 + k * 0.24, c = cols[(i * 2 + k + (cx < 0 ? 0 : 3)) % 6];
      dec_blob(b, mx, y + 0.07 + k * 0.0, mz, 0.075, 0.05, 0.1, c, -1); dec_tri(b, [mx - 0.02, y + 0.1, mz - 0.07], [mx + 0.02, y + 0.1, mz - 0.07], [mx + 0.05, y + 0.2, mz - 0.14], cols[(i + k + 2) % 6]); }
  }
}
function dec_stall(b, d, w) {
  const A = dec_AW[d.stripe || 'red'] || dec_AW.red, hw = w / 2, wd = '#7a5536', seed = d.x * 5 + d.z * 3, cloth = d.cloth || '#efe7d4';
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) dec_box(b, sx * (hw - 0.1) - 0.035, sx * (hw - 0.1) + 0.035, 0, 0.78, sz * 0.36 - 0.035, sz * 0.36 + 0.035, wd, 'bt');
  dec_box(b, -hw, hw, 0.78, 0.84, -0.45, 0.45, wd, 't');
  dec_quad(b, [-hw, 0.84, -0.45], [-hw, 0.84, 0.36], [hw, 0.84, 0.36], [hw, 0.84, -0.45], cloth); dec_quad(b, [-hw, 0.84, 0.36], [-hw, 0.84, 0.45], [hw, 0.84, 0.45], [hw, 0.84, 0.36], A);
  const n = Math.max(5, Math.round(w / 0.25) | 1);
  dec_valance(b, -hw, 0.455, hw, 0.455, 0.84, n, 0.3, 0.09, i => dec_k(i % 2 ? dec_CREAM : A, 0.95));
  dec_valance(b, hw + 0.005, 0.45, hw + 0.005, -0.45, 0.84, 3, 0.2, 0.08, dec_k(A, 0.9)); dec_valance(b, -hw - 0.005, -0.45, -hw - 0.005, 0.45, 0.84, 3, 0.2, 0.08, dec_k(A, 0.9));
  dec_quad(b, [hw, 0.66, -0.455], [-hw, 0.66, -0.455], [-hw, 0.84, -0.455], [hw, 0.84, -0.455], dec_k(A, 0.85));
  // what is stored underneath
  const cxr = (dec_h(seed, 1, 42) < 0.5 ? -1 : 1) * hw * 0.42;
  dec_crate(b, cxr - 0.3, cxr + 0.3, 0, 0.4, -0.22, 0.34, seed, 'sew');
  dec_lathe(b, [[0.17, 0], [0.22, 0.2, '#b58a55'], [0.24, 0.34, '#c79a62'], [0.2, 0.34, '#8a6a44']], 7, { x: -cxr, z: 0.1, top: ({ fish: '#e6f0f2', fruit: '#e8892b', bread: '#c98f4e', cheese: '#f0d060', veg: '#6f9a4a', masks: '#f4f0e8' })[d.wares] || '#d9c9a0' });
  if (d.wares) { const tw = Math.min(0.36, w * 0.17); dec_wares(b, d.wares, -hw * 0.6, 0, tw, seed, false); dec_wares(b, d.wares, hw * 0.64, 0, tw * 0.9, seed + 3, true); }
  if (d.canopy !== false) {
    for (const [px, pz] of [[-1, -1.8], [1, -1.8], [-1, -0.9], [1, -0.9]]) dec_rod(b, px * (hw + 0.25), 0, pz, px * (hw + 0.25), 2.04, pz, 0.032, '#6b4a30', 4);
    for (const px of [-1, 1]) dec_rod(b, px * (hw + 0.25), 1.98, -1.8, px * (hw + 0.25), 1.98, -0.9, 0.022, '#6b4a30', 4);
  }
}
function dec_lantern(x, y, z, s, lit) {
  const g = lit ? dec_E : dec_S, gc = lit ? [1.0, 0.82, 0.48] : dec_c('#fbeedd'), g2 = lit ? [1.0, 0.9, 0.62] : dec_c('#fff6e6');
  dec_lathe(dec_at(g, x, y, z), [[0.1 * s, 0], [0.2 * s, 0.27 * s, gc], [0.085 * s, 0.4 * s, g2]], 4, { rot: Math.PI / 4 });
  const b = dec_at(dec_S, x, y, z), q = 0.073 * s, t = 0.146 * s;
  for (const [mx, mz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { dec_rod(b, mx * q, 0, mz * q, mx * t, 0.27 * s, mz * t, 0.012, dec_IRON, 3); dec_rod(b, mx * t, 0.27 * s, mz * t, mx * 0.062 * s, 0.4 * s, mz * 0.062 * s, 0.01, dec_IRON, 3); }
  dec_lathe(b, [[0.045 * s, -0.06 * s], [0.12 * s, 0, dec_IRON]], 4, { rot: Math.PI / 4 });
  dec_lathe(b, [[0.1 * s, 0.39 * s], [0.11 * s, 0.42 * s, dec_IRON], [0.025 * s, 0.47 * s, '#44474c'], [0.04 * s, 0.51 * s, dec_GOLD], [0, 0.57 * s, dec_GOLD]], 4, { rot: Math.PI / 4 });
  if (lit) { dec_glow(x, y + 0.2 * s, z, 0.95 * s, [0.5, 0.33, 0.14], false); dec_glow(x, y + 0.2 * s, z, 0.34 * s, [0.6, 0.5, 0.3], false); }
}
function dec_lamp(d, h) {
  const x = d.x, z = d.z, c = '#2f3a36', c2 = '#3b4843', lit = d.lit === undefined ? dec_lamps : !!d.lit, arms = d.arms || 1, b = dec_at(dec_S, x, 0, z);
  dec_lathe(b, [[0.19, 0], [0.19, 0.07, c2], [0.11, 0.14, c], [0.095, 0.44, c2], [0.05, 0.54, c], [0.045, h * 0.5, c], [0.075, h * 0.5 + 0.04, c2], [0.036, h * 0.5 + 0.1, c], [0.03, h - 0.06, c]], 5);
  if (arms !== 2) dec_lantern(x, h + 0.01, z, 1, lit);
  if (arms > 1) for (const m of [-1, 1]) {
    dec_at(dec_S, x, 0, z); dec_rod(dec_S, 0, h - 0.62, 0, m * 0.3, h - 0.72, 0, 0.022, c, 4); dec_rod(dec_S, m * 0.3, h - 0.72, 0, m * 0.46, h - 0.5, 0, 0.022, c, 4);
    dec_lantern(x + m * 0.46, h - 0.46, z, 0.8, lit);
  }
  if (lit) { const wet = inWater(x, z); dec_glow(x, wet ? W.waterY + 0.03 : 0.04, z, wet ? 1.8 : 2.7, wet ? [0.26, 0.19, 0.09] : [0.44, 0.3, 0.13], true); }
}
function dec_striped(b, r0, r1, ya, yb, step, seg, ca, cb, wetTo) {
  const n = Math.max(2, Math.round((yb - ya) / step)), pts = [[r0, ya]], green = dec_c('#3c4a3a');
  for (let i = 1; i <= n; i++) { const y = ya + (yb - ya) * i / n, k = wetTo > ya ? clamp((wetTo - y) / (wetTo - ya), 0, 1) : 0; pts.push([r0 + (r1 - r0) * i / n, y, (j, q) => dec_mix((((j + q) % 4) < 2) ? ca : cb, green, k * 0.75)]); }
  dec_lathe(b, pts, seg, {}); return pts;
}
function dec_bridge(d, h, ax, n, sd, a0, a1) {
  const b = dec_at(dec_S, 0, 0, 0), c0 = ax ? d.z0 : d.x0, c1 = ax ? d.z1 : d.x1, cm = (c0 + c1) / 2, look = d.look || 'brick', seed = a0 * 3 + c0;
  const wall = look === 'brick' ? '#b5654a' : look === 'marble' ? '#e6e0d4' : '#cfc7b6', trim = dec_ISTRIA, tread = '#c2b9a8', o = 0.1;
  const P = p => ax ? [p[0], p[1], p[2]] : [p[2], p[1], p[0]];
  const Q = (A, B, C, D, c) => ax ? dec_quad(b, P(A), P(B), P(C), P(D), c) : dec_quad(b, P(D), P(C), P(B), P(A), c);
  const BX = (p0, p1, y0, y1, q0, q1, c, skip, ct) => ax ? dec_box(b, p0, p1, y0, y1, q0, q1, c, skip, ct) : dec_box(b, q0, q1, y0, y1, p0, p1, c, (skip || '').replace(/[nsew]/g, m => ({ w: 'n', e: 's', n: 'w', s: 'e' })[m]), ct);
  const run = (n - 1) * sd, top = a => { const k = Math.floor(Math.min(a - a0, a1 - a) / sd + 1e-6); return k >= n - 1 ? h : (k + 1) * h / n; };
  // treads and risers, white nosings
  for (let i = 0; i < n - 1; i++) for (const e of [0, 1]) {
    const y = (i + 1) * h / n, yp = i * h / n, p0 = e ? a1 - (i + 1) * sd : a0 + i * sd, p1 = p0 + sd, nose = e ? p1 - 0.09 : p0, rest = e ? p0 : p0 + 0.09;
    Q([nose, y, c0 - o], [nose, y, c1 + o], [nose + 0.09, y, c1 + o], [nose + 0.09, y, c0 - o], trim); Q([rest, y, c0 - o], [rest, y, c1 + o], [rest + sd - 0.09, y, c1 + o], [rest + sd - 0.09, y, c0 - o], dec_k(tread, 0.94 + 0.1 * dec_h(seed, i + e * 9, 51)));
    if (e) Q([p1, yp, c1 + o], [p1, yp, c0 - o], [p1, y, c0 - o], [p1, y, c1 + o], dec_k(tread, 0.86)); else Q([p0, yp, c0 - o], [p0, yp, c1 + o], [p0, y, c1 + o], [p0, y, c0 - o], dec_k(tread, 0.86));
  }
  // the deck: slabs across, a white stone band along each side and at each end
  const d0 = a0 + run, d1 = a1 - run, yr = (n - 1) * h / n, ns = Math.max(1, Math.round((d1 - d0) / 0.45));
  Q([d0, yr, c0 - o], [d0, yr, c1 + o], [d0, h, c1 + o], [d0, h, c0 - o], dec_k(tread, 0.86)); Q([d1, yr, c1 + o], [d1, yr, c0 - o], [d1, h, c0 - o], [d1, h, c1 + o], dec_k(tread, 0.86));
  for (let i = 0; i < ns; i++) { const p0 = d0 + (d1 - d0) * i / ns, p1 = d0 + (d1 - d0) * (i + 1) / ns, c = (i === 0 || i === ns - 1) ? trim : dec_k(tread, 0.92 + 0.14 * dec_h(seed + i, 2, 52));
    Q([p0, h, c0 + 0.16], [p0, h, c1 - 0.16], [p1, h, c1 - 0.16], [p1, h, c0 + 0.16], c); }
  Q([d0, h, c0 - o], [d0, h, c0 + 0.16], [d1, h, c0 + 0.16], [d1, h, c0 - o], trim); Q([d0, h, c1 - 0.16], [d0, h, c1 + o], [d1, h, c1 + o], [d1, h, c1 - 0.16], trim);
  // the arch: over the water if there is any below
  let w0 = null, w1 = null;
  for (let a = a0; a <= a1; a += 0.05) if (ax ? inWater(a, cm) : inWater(cm, a)) { if (w0 === null) w0 = a; w1 = a; }
  if (w0 === null || w1 - w0 < 0.6) { w0 = d0 + 0.1; w1 = d1 - 0.1; } else { w0 -= 0.03; w1 += 0.08; }
  const am = (w0 + w1) / 2, ah = (w1 - w0) / 2, ys = W.waterY + 0.12, yc = h - 0.31, topMin = a => Math.min(top(a - 0.001), top(a + 0.001));
  const arcY = (a, grow) => { const u = (a - am) / (ah + (grow || 0)); return Math.abs(u) >= 1 ? ys : ys + (yc + (grow || 0) - ys) * Math.sqrt(1 - u * u); };
  const bot = a => (a > w0 && a < w1) ? Math.min(arcY(a), topMin(a) - 0.2) : ((ax ? inWater(a, cm) : inWater(cm, a)) ? W.waterY - 0.1 : 0);
  const cuts = [a0, a1, w0, w1]; for (let i = 1; i < n; i++) cuts.push(a0 + i * sd, a1 - i * sd); const NA = 12; for (let i = 1; i < NA; i++) cuts.push(am - ah * Math.cos(Math.PI * i / NA));
  cuts.sort((p, q) => p - q);
  for (let i = 0; i < cuts.length - 1; i++) {
    const p = cuts[i], q = cuts[i + 1]; if (q - p < 1e-4 || p < a0 - 1e-6 || q > a1 + 1e-6) continue;
    const m = (p + q) / 2, yt = top(m), bp = (m > w0 && m < w1) ? Math.min(arcY(p), yt - 0.2) : bot(m), bq = (m > w0 && m < w1) ? Math.min(arcY(q), yt - 0.2) : bot(m), c = dec_k(wall, 0.9 + 0.16 * dec_h(seed + i, 3, 53));
    Q([p, bp, c1 + o], [q, bq, c1 + o], [q, yt, c1 + o], [p, yt, c1 + o], c); Q([q, bq, c0 - o], [p, bp, c0 - o], [p, yt, c0 - o], [q, yt, c0 - o], c);
    if (m > w0 && m < w1) {      // soffit, and the ring of white voussoirs on each face
      Q([p, bp, c0 - o], [q, bq, c0 - o], [q, bq, c1 + o], [p, bp, c1 + o], dec_k(wall, 0.62));
      const gp = Math.min(arcY(p, 0.14), yt - 0.05), gq = Math.min(arcY(q, 0.14), yt - 0.05), vc = dec_k(trim, 0.93 + 0.1 * dec_h(seed + i, 4, 54));
      if (gp > bp + 0.01 || gq > bq + 0.01) { Q([p, bp, c1 + o + 0.012], [q, bq, c1 + o + 0.012], [q, Math.max(gq, bq), c1 + o + 0.012], [p, Math.max(gp, bp), c1 + o + 0.012], vc); Q([q, bq, c0 - o - 0.012], [p, bp, c0 - o - 0.012], [p, Math.max(gp, bp), c0 - o - 0.012], [q, Math.max(gq, bq), c0 - o - 0.012], vc); }
    }
  }
  BX(am - 0.09, am + 0.09, yc - 0.03, Math.min(h - 0.02, yc + 0.24), c1 + o, c1 + o + 0.035, trim, 'n'); BX(am - 0.09, am + 0.09, yc - 0.03, Math.min(h - 0.02, yc + 0.24), c0 - o - 0.035, c0 - o, trim, 's');
  // low balustrades: a rail on little balusters, following the steps, with a pier at each end
  const rail = a => { const da = Math.min(a - a0, a1 - a); return (da >= run ? h : h / n + (h - h / n) * da / run) + 0.27; };
  for (const [q0, q1] of [[c0 - o, c0 + 0.05], [c1 - 0.05, c1 + o]]) {
    for (const [p, q] of [[a0, d0], [d0, d1], [d1, a1]]) {
      const yp = rail(p), yq = rail(q);
      Q([p, yp, q0], [p, yp, q1], [q, yq, q1], [q, yq, q0], trim); Q([p, yp - 0.06, q1], [q, yq - 0.06, q1], [q, yq, q1], [p, yp, q1], dec_k(trim, 0.9)); Q([q, yq - 0.06, q0], [p, yp - 0.06, q0], [p, yp, q0], [q, yq, q0], dec_k(trim, 0.9)); Q([p, yp - 0.06, q0], [q, yq - 0.06, q0], [q, yq - 0.06, q1], [p, yp - 0.06, q1], dec_k(trim, 0.8));
    }
    const nb = Math.max(2, Math.round((a1 - a0) / 0.24));
    for (let i = 0; i < nb; i++) { const a = a0 + (a1 - a0) * (i + 0.5) / nb; if (Math.abs(a - a0) < 0.2 || Math.abs(a - a1) < 0.2 || Math.abs(a - d0) < 0.12 || Math.abs(a - d1) < 0.12) continue; BX(a - 0.035, a + 0.035, topMin(a), rail(a) - 0.05, q0 + 0.035, q1 - 0.035, dec_k(trim, 0.95), 'tb'); }
    for (const a of [a0 + 0.09, d0, d1, a1 - 0.09]) { const yt = rail(a) + 0.05, qm = (q0 + q1) / 2; BX(a - 0.09, a + 0.09, Math.max(0, topMin(a) - 0.25), yt, qm - 0.09, qm + 0.09, trim, 'b'); const cp = ax ? [a, yt + 0.05, qm] : [qm, yt + 0.05, a]; dec_blob(b, cp[0], cp[1], cp[2], 0.07, 0.06, 0.07, dec_k(trim, 1.02), -1); }
  }
}
// ready-made street furniture. Each kind may add solids.
function buildDecor(d) {
  const k = d.kind, x = d.x, z = d.z, S = dec_S;
  if (k === 'well') {
    const b = dec_at(S, x, 0, z), st = '#e6dfcf', f = (s) => (j) => dec_k(st, s * (0.95 + 0.1 * dec_h(x + j, z, 61)));
    dec_lathe(b, [[0.98, 0], [0.97, 0.12, f(0.88)]], 8, { rot: Math.PI / 8, top: dec_k(st, 0.96) });
    dec_lathe(b, [[0.55, 0.12], [0.55, 0.2, f(0.9)], [0.46, 0.25, f(0.86)], [0.44, 0.5, f(0.98)], [0.52, 0.68, f(1.0)], [0.58, 0.72, f(1.03)], [0.58, 0.8, f(1.05)], [0.43, 0.8, f(0.98)]], 8, { rot: Math.PI / 8 });
    dec_lathe(b, [[0.44, 0.78], [0.44, 0.85, dec_IRON], [0.3, 0.85, '#3e4046'], [0.3, 0.85, dec_IRON]], 8, { rot: Math.PI / 8, top: '#46484e' });
    dec_box(b, -0.1, 0.1, 0.85, 0.862, -0.022, 0.022, '#585a60', 'b');
    for (let j = 0; j < 4; j++) { const a = j * Math.PI / 2 + Math.PI / 2, nx = Math.cos(a), nz = Math.sin(a), r = 0.432, tx = -nz, tz = nx; dec_quad(b, [nx * r - tx * 0.09, 0.4, nz * r - tz * 0.09], [nx * r, 0.3, nz * r], [nx * r + tx * 0.09, 0.4, nz * r + tz * 0.09], [nx * r, 0.5, nz * r], dec_k(st, 0.8)); }
    if (d.arch) { for (const m of [-1, 1]) dec_rod(b, m * 0.62, 0.12, 0, m * 0.62, 1.5, 0, 0.025, dec_IRON, 4); for (let i = 0; i < 6; i++) { const a0 = Math.PI * i / 6, a1 = Math.PI * (i + 1) / 6; dec_rod(b, Math.cos(a0) * 0.62, 1.5 + Math.sin(a0) * 0.5, 0, Math.cos(a1) * 0.62, 1.5 + Math.sin(a1) * 0.5, 0, 0.022, dec_IRON, 4); } dec_lathe(b, [[0.07, 1.78], [0.07, 1.86, dec_IRON]], 6, { top: dec_IRON, bot: dec_IRON }); dec_rod(b, 0.05, 1.8, 0, 0.05, 1.15, 0, 0.008, '#c9b48a', 3); dec_lathe(b, [[0.07, 1.0], [0.09, 1.15, '#8a6a44']], 6, { x: 0.05, bot: '#6b4a30' }); }
    makeSolid({ x0: x - 0.9, x1: x + 0.9, y1: 0.12, z0: z - 0.9, z1: z + 0.9, look: 'none', name: 'step' });
    makeSolid({ x0: x - 0.5, x1: x + 0.5, y1: 0.85, z0: z - 0.5, z1: z + 0.5, look: 'none', name: d.name || 'well' });
  } else if (k === 'barrel') {
    const b = dec_at(S, x, 0, z, dec_h(x, z, 62) * 3), base = d.color || ['#8a5d3a', '#7a5232', '#96683f'][(dec_h(x, z, 63) * 3) | 0], r = y => 0.265 + 0.065 * Math.sin(Math.PI * y / 0.8);
    const stave = j => dec_k(base, 0.88 + 0.22 * dec_h(x + j, z, 64)), hoop = '#3c3a3c', pts = [[r(0), 0]];
    for (const [y, c] of [[0.07, stave], [0.13, hoop], [0.37, stave], [0.43, hoop], [0.67, stave], [0.73, hoop], [0.8, stave]]) pts.push([r(y) + (c === hoop ? 0.012 : 0), y, c]);
    pts.push([0.23, 0.8, dec_k(base, 0.7)]);
    dec_lathe(b, pts, 10, { top: dec_k(base, 1.12) });
    makeSolid({ x0: x - 0.3, x1: x + 0.3, y1: 0.8, z0: z - 0.3, z1: z + 0.3, look: 'none', name: d.name || 'barrel' });
  } else if (k === 'stall') {
    const w = d.w || 2, st = 'awning:' + (d.stripe || 'red');
    dec_stall(dec_at(S, x, 0, z), d, w);
    const s = addSolid(x - w / 2, x + w / 2, 0, 0.84, z - 0.45, z + 0.45, d.name || 'table'); s.mesh = null; s.bouncy = 0; s.npcPass = false;
    if (d.canopy !== false) {
      makeSolid({ x0: x - w / 2 - 0.3, x1: x + w / 2 + 0.3, y0: 2.02, y1: 2.1, z0: z - 1.85, z1: z - 0.85, look: st, name: (d.name || 'table') + 'Canopy', bouncy: d.bouncy || 0 });
    }
  } else if (k === 'lamp') {
    const h = d.h || 3.2; dec_lamp(d, h);
    makeSolid({ x0: x - 0.15, x1: x + 0.15, y1: h + 0.1, z0: z - 0.15, z1: z + 0.15, look: 'none', name: 'lamp', tap: false });
  } else if (k === 'post') {            // mooring post: a perch only a cat can use
    const h = d.h === undefined ? 0.9 : d.h, b = dec_at(S, x, 0, z, dec_h(x, z, 65) * 3), col = d.color || '#c2452f', y0 = W.waterY - 0.04, wd = '#7d6b55';
    dec_striped(b, 0.205, 0.2, y0, h - 0.1, 0.16, 8, col, dec_CREAM, W.waterY + 0.3);
    dec_lathe(b, [[0.2, h - 0.1], [0.215, h - 0.08, dec_GOLD], [0.215, h - 0.05, dec_GOLD], [0.2, h - 0.04, wd], [0.17, h, dec_k(wd, 0.9)]], 8, { top: dec_k(wd, 1.1) });
    if (d.rope !== false && h - W.waterY > 0.7) { const yr = Math.max(W.waterY + 0.25, h - 0.42); dec_lathe(b, [[0.205, yr], [0.24, yr + 0.02, '#a8935f'], [0.24, yr + 0.09, '#c9b48a'], [0.205, yr + 0.11, '#b8a276']], 8); dec_rod(b, 0.2, yr + 0.02, 0.1, 0.27, W.waterY, 0.16, 0.018, '#b8a276', 3); }
    makeSolid({ x0: x - 0.22, x1: x + 0.22, y0: W.waterY - 0.4, y1: h, z0: z - 0.22, z1: z + 0.22, look: 'none', name: d.name || 'post', npcPass: true });
  } else if (k === 'pole') {            // tall thin mooring pole, decoration only
    const h = d.h || 2.6, y0 = W.waterY - 0.04, top = W.waterY + 0.6 + h, b = dec_at(S, x, y0, z, dec_h(x, z, 66) * 3, (dec_h(x, z, 67) - 0.5) * 0.06, (dec_h(x, z, 68) - 0.5) * 0.04), col = d.color || '#c2452f';
    dec_striped(b, 0.11, 0.085, 0, top - y0, 0.3, 6, col, dec_CREAM, 0.4);
    dec_lathe(b, [[0.085, top - y0], [0.12, top - y0 + 0.03, dec_GOLD], [0.1, top - y0 + 0.12, dec_GOLD], [0, top - y0 + 0.2, dec_k(dec_GOLD, 1.1)]], 6);
  } else if (k === 'boat') {            // moored boat: a floating step
    const len = d.len || 4.2, ax = d.axis === 'x', b = dec_buf(), flip = dec_h(x, z, 69) < 0.5 ? Math.PI : 0, col = d.color || dec_boatCols[(dec_h(x, z, 70) * dec_boatCols.length) | 0];
    if (d.style === 'gondola') dec_gondola(b, len * 0.42, d.color); else if (d.style === 'barge') dec_barge(b, 0.42, len * 0.42, col); else dec_sandolo(b, len, col, x * 3 + z);
    const g = new THREE.Group(); g.add(dec_mesh(b)); g.position.set(x, W.waterY + 0.38, z); g.rotation.y = (ax ? Math.PI / 2 : 0) + flip; levelGroup.add(g);
    dec_bobs.push({ o: g, y: W.waterY + 0.38, ph: dec_h(x, z, 71) * 6.28, ax: ax ? 1 : 0 });
    makeSolid({ x0: x - (ax ? len * 0.42 : 0.42), x1: x + (ax ? len * 0.42 : 0.42), y0: W.waterY - 0.2, y1: W.waterY + 0.38, z0: z - (ax ? 0.42 : len * 0.42), z1: z + (ax ? 0.42 : len * 0.42), look: 'none', name: d.name || 'boat', npcPass: true });
  } else if (k === 'bridge') {          // stepped bridge. axis 'x': you cross walking east-west. Must overlap each bank by about 1 unit.
    const h = d.h || 1.0, ax = d.axis !== 'z', n = Math.ceil(h / 0.25), sd = 0.3, a0 = ax ? d.x0 : d.z0, a1 = ax ? d.x1 : d.z1, look = d.look || 'stone', name = d.name || 'bridge';
    const mk = (p0, p1, y0, y1) => makeSolid(ax ? { x0: p0, x1: p1, y0, y1, z0: d.z0, z1: d.z1, look, name, npcPass: false } : { x0: d.x0, x1: d.x1, y0, y1, z0: p0, z1: p1, look, name });
    dec_mode = 'bridge';
    for (let i = 0; i < n - 1; i++) { const y = (i + 1) * h / n; mk(a0 + i * sd, a0 + (i + 1) * sd, 0, y); mk(a1 - (i + 1) * sd, a1 - i * sd, 0, y); }
    mk(a0 + (n - 1) * sd, a1 - (n - 1) * sd, h - 0.24, h);
    dec_mode = null;
    dec_bridge(d, h, ax, n, sd, a0, a1);
  } else if (k === 'tree') {
    const th = d.h || 3.6, b = dec_buf(), kx = (dec_h(x, z, 72) - 0.5) * 0.1, g1 = ['#4e7a48', '#5a8246', '#466f4c'][(dec_h(x, z, 73) * 3) | 0], bark = '#5d4630';
    dec_at(b, 0, 0, 0, dec_h(x, z, 74) * 6, kx, 0);
    dec_lathe(b, [[0.17, 0], [0.12, th * 0.12, bark], [0.1, th * 0.42, dec_k(bark, 1.1)], [0.06, th * 0.56, bark]], 5);
    dec_blob(b, 0, th * 0.7, 0, th * 0.27, th * 0.3, th * 0.27, g1, 1, 0.3, x * 7 + z);
    dec_blob(b, th * 0.13, th * 0.58, th * 0.08, th * 0.17, th * 0.15, th * 0.17, dec_k(g1, 0.9), 0, 0.25, x + z * 5); dec_blob(b, -th * 0.12, th * 0.86, -th * 0.03, th * 0.15, th * 0.14, th * 0.15, dec_k(g1, 1.1), 0, 0.25, x * 3 + z);
    const crown = dec_mesh(b); crown.position.set(x, 0, z); levelGroup.add(crown); trees.push(crown);
    if (d.pit !== false && dec_open && !inWater(x, z) && !(L.ground || []).some(p => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1)) {
      const g = dec_at(dec_G, x, 0, z); dec_box(g, -0.5, 0.5, 0, 0.02, -0.5, 0.5, dec_k(dec_ISTRIA, 0.9), 'b', dec_ISTRIA); dec_quad(g, [-0.36, 0.022, -0.36], [-0.36, 0.022, 0.36], [0.36, 0.022, 0.36], [0.36, 0.022, -0.36], '#6b5a44');
    }
    makeSolid({ x0: x - 0.15, x1: x + 0.15, y1: th * 0.4, z0: z - 0.15, z1: z + 0.15, look: 'none', name: 'tree', tap: false });
  } else if (k === 'washline') {
    if (CONFIG.look.washing) washLine(new THREE.Vector3(...d.a), new THREE.Vector3(...d.b), d.n || 5);
  } else if (k === 'chimney') {         // the Venetian kind: a shaft with a flared bell on top
    const h = (d.h || 0.9) * (0.9 + 0.25 * dec_h(x, z, 75)), b = dec_at(S, x, d.y || 0, z, dec_h(x, z, 76) * 2), c = d.color || ['#c98a6a', '#d9b08c', '#b9785a'][(dec_h(x, z, 77) * 3) | 0], wh = '#e9dfcd';
    dec_lathe(b, [[0.14, 0], [0.13, h * 0.55, c], [0.29, h * 0.86, wh], [0.29, h * 0.94, dec_k(wh, 0.93)], [0.2, h, '#b8583a']], 6, { top: '#3a2a22' });
  } else if (k === 'cafe') {            // round café table with two chairs
    const b = dec_at(S, x, 0, z), cc = d.color || ['#2f5d50', '#8a3b2e', '#3b5a7a', '#2f5d50'][(dec_h(x, z, 78) * 4) | 0];
    dec_lathe(b, [[0.21, 0], [0.2, 0.03, dec_IRON], [0.04, 0.08, dec_IRON], [0.035, 0.66, '#44464c'], [0.12, 0.7, dec_IRON]], 6);
    dec_lathe(b, [[0.4, 0.7], [0.43, 0.715, '#c9b48a'], [0.43, 0.75, '#b8a276']], 10, { top: '#f1ece2' });
    makeSolid({ x0: x - 0.38, x1: x + 0.38, y1: 0.75, z0: z - 0.38, z1: z + 0.38, look: 'none', name: d.name || 'cafe' });
    for (const sx of [-1, 1]) {
      const cx = sx * 0.75, bx = sx * 0.93;
      dec_box(b, cx - 0.2, cx + 0.2, 0.375, 0.42, -0.2, 0.2, dec_k(cc, 0.85), '', '#dcc38c');
      for (const [lx, lz] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) dec_rod(b, cx + lx * 1.12, 0, lz * 1.12, cx + lx, 0.38, lz, 0.016, cc, 3);
      for (const lz of [-0.17, 0.17]) dec_rod(b, bx, 0.42, lz, bx + sx * 0.03, 0.9, lz, 0.016, cc, 3);
      dec_box(b, bx - 0.005, bx + 0.045 * 1 + (sx < 0 ? -0.04 : 0), 0.82, 0.9, -0.19, 0.19, cc); dec_box(b, bx - 0.002 + (sx < 0 ? -0.03 : 0), bx + 0.03 + (sx < 0 ? -0.03 : 0), 0.6, 0.66, -0.17, 0.17, cc);
      makeSolid({ x0: x + sx * 0.75 - 0.2, x1: x + sx * 0.75 + 0.2, y1: 0.42, z0: z - 0.2, z1: z + 0.2, look: 'none', name: 'chair' });
    }
  } else if (k === 'bench') {
    const ax = d.axis === 'z'; dec_mode = 'bench';
    makeSolid({ x0: x - (ax ? 0.25 : 0.9), x1: x + (ax ? 0.25 : 0.9), y1: 0.45, z0: z - (ax ? 0.9 : 0.25), z1: z + (ax ? 0.9 : 0.25), look: d.look || 'stone', name: d.name || 'bench' });
    dec_mode = null;
  } else if (k === 'fountain') {
    const b = dec_at(S, x, 0, z), st = '#e2dbcb', mb = '#efeae0', f = s => j => dec_k(st, s * (0.96 + 0.08 * dec_h(x + j, z, 79))), rot = Math.PI / 8;
    dec_lathe(b, [[1.34, 0], [1.34, 0.07, f(0.88)], [1.24, 0.09, f(0.95)], [1.2, 0.4, f(0.97)], [1.27, 0.45, f(1.02)], [1.27, 0.5, f(1.04)], [0.84, 0.5, f(1.0)], [0.84, 0.4, f(0.8)]], 8, { rot });
    dec_lathe(b, [[0.34, 0.38], [0.3, 0.52, mb], [0.17, 0.62, dec_k(mb, 0.95)], [0.15, 1.05, mb], [0.24, 1.16, dec_k(mb, 0.96)], [0.13, 1.27, mb], [0.2, 1.4, dec_k(mb, 0.94)], [0.5, 1.57, mb], [0.53, 1.64, dec_k(mb, 1.03)], [0.43, 1.64, mb], [0.41, 1.6, dec_k(mb, 0.85)]], 8, { rot });
    dec_lathe(b, [[0.07, 1.6], [0.05, 1.66, dec_k(mb, 0.9)]], 5, { top: mb });
    if (dec_open) for (let j = 0; j < 8; j++) {
      const a = rot + j * Math.PI / 4, a2 = a + Math.PI / 4, c = Math.cos(a), s = Math.sin(a), c2 = Math.cos(a2), s2 = Math.sin(a2);
      dec_wq([x + c2 * 0.3, 0.44, z + s2 * 0.3], [x + c2 * 0.84, 0.44, z + s2 * 0.84], [x + c * 0.84, 0.44, z + s * 0.84], [x + c * 0.3, 0.44, z + s * 0.3], 1, 0.35, 0.35, 1);
      dec_wq([x, 1.615, z], [x + c2 * 0.42, 1.615, z + s2 * 0.42], [x + c * 0.42, 1.615, z + s * 0.42], [x, 1.615, z], 1, 0.6, 0.6, 1);
      const am = a + Math.PI / 8, cm = Math.cos(am), sm = Math.sin(am), tx = -sm * 0.07, tz = cm * 0.07, r0 = 0.5, r1 = 0.6;
      const P = [[x + cm * r0 - tx, 1.6, z + sm * r0 - tz], [x + cm * r0 + tx, 1.6, z + sm * r0 + tz], [x + cm * r1 + tx, 0.45, z + sm * r1 + tz], [x + cm * r1 - tx, 0.45, z + sm * r1 - tz]], U = [[0, 2.4], [1, 2.4], [1, 0], [0, 0]];
      for (const i of [0, 1, 2, 0, 2, 3]) { dec_F.p.push(P[i][0], P[i][1], P[i][2]); dec_F.uv.push(U[i][0] + j * 0.37, U[i][1] + j * 0.21); }
    }
    makeSolid({ x0: x - 1.1, x1: x + 1.1, y1: 0.5, z0: z - 1.1, z1: z + 1.1, look: 'none', name: d.name || 'fountain' });
    makeSolid({ x0: x - 0.4, x1: x + 0.4, y1: 1.64, z0: z - 0.4, z1: z + 0.4, look: 'none', name: (d.name || 'fountain') + 'Top' });
  }
}

/* ---------- ground, quays, water ---------- */
function dec_patch(p, pi) {
  const g = dec_at(dec_G, 0, 0, 0), y = 0.005 + Math.min(pi, 7) * 0.0008, w = p.x1 - p.x0, dp = p.z1 - p.z0, seed = p.x0 * 3 + p.z0;
  const col = p.color || { grass: '#7d9a5a', stone: '#d8d0bf', terracotta: '#b9785a', sand: '#d9c79a', dark: '#8d8274', carpet: '#8b2f3a', wood: '#a07a50' }[p.type] || '#d8d0bf';
  const top = (x0, x1, z0, z1, c, yy) => dec_quad(g, [x0, yy || y, z0], [x0, yy || y, z1], [x1, yy || y, z1], [x1, yy || y, z0], c);
  if (p.type === 'wood') { const ax = w >= dp, n = Math.max(1, Math.min(80, Math.round((ax ? dp : w) / 0.26))); for (let i = 0; i < n; i++) { const c = dec_k(col, 0.86 + 0.26 * dec_h(seed, i, 81)); if (ax) top(p.x0, p.x1, p.z0 + dp * i / n + 0.008, p.z0 + dp * (i + 1) / n - 0.008, c); else top(p.x0 + w * i / n + 0.008, p.x0 + w * (i + 1) / n - 0.008, p.z0, p.z1, c); } top(p.x0, p.x1, p.z0, p.z1, dec_k(col, 0.5), y - 0.003); return; }
  if (p.type === 'carpet') { top(p.x0, p.x1, p.z0, p.z1, col); const e = Math.min(0.12, Math.min(w, dp) * 0.2); top(p.x0 + e, p.x1 - e, p.z0 + e, p.z1 - e, dec_GOLD, y + 0.002); top(p.x0 + e + 0.04, p.x1 - e - 0.04, p.z0 + e + 0.04, p.z1 - e - 0.04, dec_k(col, 1.12), y + 0.004); return; }
  const cell = p.type === 'terracotta' ? 0.5 : p.type === 'grass' ? 1.1 : 0.9, lim = 260; let nx = Math.max(1, Math.round(w / cell)), nz = Math.max(1, Math.round(dp / cell));
  while (nx * nz > lim) { nx = Math.ceil(nx / 1.4); nz = Math.ceil(nz / 1.4); }
  const amp = p.type === 'grass' ? 0.14 : p.type === 'terracotta' ? 0.16 : 0.07;
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) top(p.x0 + w * i / nx, p.x0 + w * (i + 1) / nx, p.z0 + dp * k / nz, p.z0 + dp * (k + 1) / nz, dec_k(col, 1 - amp / 2 + amp * dec_h(seed + i * 3, k * 5, 82)));
  if (p.type === 'grass') { const n = Math.min(90, Math.round(w * dp / 3)); for (let i = 0; i < n; i++) { const tx = p.x0 + 0.2 + (w - 0.4) * dec_h(seed, i, 83), tz = p.z0 + 0.2 + (dp - 0.4) * dec_h(seed, i, 84), s = 0.1 + 0.12 * dec_h(seed, i, 85), q = dec_h(seed, i, 86); if (w < 0.6 || dp < 0.6) break;
    if (q < 0.3) top(tx - s * 0.3, tx + s * 0.3, tz - s * 0.3, tz + s * 0.3, q < 0.14 ? '#ece6cc' : '#e2cc62', 0.0125); else { const c = dec_k(col, q < 0.65 ? 0.94 : 1.07), r = s * 1.5; dec_quad(g, [tx - r, 0.0118, tz], [tx, 0.0118, tz + r * 0.6], [tx + r, 0.0118, tz], [tx, 0.0118, tz - r * 0.6], c); } } }
}
function buildGround() {
  dec_begin();
  const B = L.bounds, xs = new Set([B.x0, B.x1]), zs = new Set([B.z0, B.z1]), OUT = 40;
  for (const w of waters) { xs.add(clamp(w.x0, B.x0, B.x1)); xs.add(clamp(w.x1, B.x0, B.x1)); zs.add(clamp(w.z0, B.z0, B.z1)); zs.add(clamp(w.z1, B.z0, B.z1)); }
  const X = [B.x0 - OUT, ...[...xs].sort((a, b) => a - b), B.x1 + OUT], Z = [B.z0 - OUT, ...[...zs].sort((a, b) => a - b), B.z1 + OUT], pos = [], uv = [], nrm = [], idx = [];
  const NX = X.length - 1, NZ = Z.length - 1, outW = L.outside === 'water';
  const outer = (i, j) => i === 0 || j === 0 || i === NX - 1 || j === NZ - 1;
  const wet = (i, j) => i >= 0 && j >= 0 && i < NX && j < NZ && (outer(i, j) ? outW : inWater((X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2));
  const land = (x, z) => (x > B.x0 && x < B.x1 && z > B.z0 && z < B.z1) ? !inWater(x, z) : !outW;
  const near = (x, z) => (land(x - 0.02, z - 0.02) || land(x + 0.02, z - 0.02) || land(x - 0.02, z + 0.02) || land(x + 0.02, z + 0.02)) ? 0 : 1;
  const G = dec_at(dec_G, 0, 0, 0), wy = W.waterY, cope = dec_ISTRIA, wallC = '#9a8f7c', brick = '#a8705a', algae = '#4a5a44', um = '#a59682';
  let steps = 0;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
    const x0 = X[i], x1 = X[i + 1], z0 = Z[j], z1 = Z[j + 1], out = outer(i, j);
    if (wet(i, j)) {                                   // water, darker in a band against whatever bounds it
      const bx = Math.min(0.55, (x1 - x0) / 3), bz = Math.min(0.55, (z1 - z0) / 3), xa = [x0, x0 + bx, x1 - bx, x1], za = [z0, z0 + bz, z1 - bz, z1], S = (a, c) => (a === 0 || a === 3 || c === 0 || c === 3) ? near(xa[a], za[c]) : 1;
      for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) dec_wq([xa[a], wy, za[c]], [xa[a], wy, za[c + 1]], [xa[a + 1], wy, za[c + 1]], [xa[a + 1], wy, za[c]], S(a, c), S(a, c + 1), S(a + 1, c + 1), S(a + 1, c));
      continue;
    }
    const sides = [[wet(i - 1, j), 'w'], [wet(i + 1, j), 'e'], [wet(i, j - 1), 'n'], [wet(i, j + 1), 's']];
    if (out) {                                         // the land beyond the district, and its bank
      dec_quad(G, [x0, -0.02, z0], [x0, -0.02, z1], [x1, -0.02, z1], [x1, -0.02, z0], um);
      for (const [wt, sd] of sides) if (wt) { if (sd === 'w') dec_quad(G, [x0, wy - 0.05, z1], [x0, wy - 0.05, z0], [x0, -0.02, z0], [x0, -0.02, z1], wallC); else if (sd === 'e') dec_quad(G, [x1, wy - 0.05, z0], [x1, wy - 0.05, z1], [x1, -0.02, z1], [x1, -0.02, z0], wallC); else if (sd === 'n') dec_quad(G, [x1, wy - 0.05, z0], [x0, wy - 0.05, z0], [x0, -0.02, z0], [x1, -0.02, z0], wallC); else dec_quad(G, [x0, wy - 0.05, z1], [x1, wy - 0.05, z1], [x1, -0.02, z1], [x0, -0.02, z1], wallC); }
      continue;
    }
    const o = pos.length / 3;
    pos.push(x0, 0, z0, x0, 0, z1, x1, 0, z1, x1, 0, z0); for (let q = 0; q < 4; q++) nrm.push(0, 1, 0);
    uv.push(x0 / 8, z0 / 8, x0 / 8, z1 / 8, x1 / 8, z1 / 8, x1 / 8, z0 / 8); idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    // quays: a coping of white Istrian stone in blocks, and the wall down into the water
    for (const [wt, sd] of sides) {
      if (!wt) continue;
      const alongX = sd === 'n' || sd === 's', a0 = alongX ? x0 : z0, a1 = alongX ? x1 : z1, e = sd === 'w' ? x0 : sd === 'e' ? x1 : sd === 'n' ? z0 : z1, dir = (sd === 'w' || sd === 'n') ? -1 : 1;
      const n = Math.max(1, Math.round((a1 - a0) / 0.85)), yc = alongX ? 0.022 : 0.023, e0 = e - dir * 0.3, e1 = e + dir * 0.045;
      // a rectangle on the ground from along-axis p..q, across-axis u..v (u < v), and a wall face at across = c from ya up to yb
      const flat = (p, q, u, v, yy, c) => alongX ? dec_quad(G, [p, yy, u], [p, yy, v], [q, yy, v], [q, yy, u], c) : dec_quad(G, [u, yy, p], [u, yy, q], [v, yy, q], [v, yy, p], c);
      const face = (p, q, c, ya, yb, col) => { const A = alongX ? [[p, ya, c], [q, ya, c], [q, yb, c], [p, yb, c]] : [[c, ya, q], [c, ya, p], [c, yb, p], [c, yb, q]]; if ((sd === 's' || sd === 'e')) dec_quad(G, A[0], A[1], A[2], A[3], col); else dec_quad(G, A[3], A[2], A[1], A[0], col); };
      for (let s = 0; s < n; s++) {
        const p = a0 + (a1 - a0) * s / n, q = a0 + (a1 - a0) * (s + 1) / n, c = dec_k(cope, 0.9 + 0.12 * dec_h(p, e, 91));
        flat(p + 0.012, q - 0.012, Math.min(e0, e1), Math.max(e0, e1), yc, c); face(p, q, e1, -0.1, yc, dec_k(c, 0.93));
        if (sd === 's' || sd === 'e' || sd === 'w') {
          face(p, q, e, wy + 0.2, -0.1, dec_k(brick, 0.86 + 0.2 * dec_h(p, e, 92))); face(p, q, e, wy - 0.05, wy + 0.2, dec_mix(algae, brick, 0.25 * dec_h(p, e, 93)));
          if (sd === 's') {
            flat(p, q, e, e + 0.05, wy + 0.012, '#bfe0d2');
            if (dec_h(p, e, 94) < 0.3 && q - p > 0.5) { const m = (p + q) / 2; dec_box(G, m - 0.07, m + 0.07, -0.3, -0.16, e, e + 0.03, dec_k(cope, 0.86), 'n'); dec_lathe(G, [[0.065, -0.34], [0.065, -0.3, dec_IRON], [0.04, -0.3, dec_IRON], [0.04, -0.34, dec_IRON]], 6, { x: m, z: e + 0.07 }); dec_box(G, m - 0.012, m + 0.012, -0.33, -0.2, e + 0.03, e + 0.05, dec_IRON, 'n'); }
          }
        } else face(p, q, e, wy - 0.05, -0.1, wallC);
      }
      flat(a0, a1, Math.min(e0, e0 - dir * 0.03), Math.max(e0, e0 - dir * 0.03), 0.019, '#93887a');
      // now and then a few steps down to the water
      if (sd === 's' && L.quaySteps !== false) for (let t = a0 + 1.3; t < a1 - 1.3 && steps < 2; t += 2.5) {
        const cx = Math.min(a1 - 1.3, t + 2 * dec_h(t, e, 95));
        if (dec_clear(cx - 1.0, cx + 1.0, e + 0.02, e + 0.85, true) && inWater(cx - 0.8, e + 0.6) && inWater(cx + 0.8, e + 0.6) && inWater(cx, e + 1.2)) {
          steps++; t += 6; for (let k = 0; k < 3; k++) dec_box(G, cx - 0.7, cx + 0.7, wy - 0.1, -0.19 * (k + 1) + (k === 2 ? 0.01 : 0), e + k * 0.2, e + (k + 1) * 0.2, dec_mix(cope, algae, 0.12 + k * 0.2), 'bn', dec_mix(cope, algae, k * 0.22));
          for (const m of [-1, 1]) dec_box(G, cx + m * 0.78 - 0.07, cx + m * 0.78 + 0.07, 0, 0.13, e - 0.16, e - 0.02, dec_k(cope, 0.9), 'b', cope);
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const landM = new THREE.Mesh(g, groundMat); landM.receiveShadow = true; levelGroup.add(landM);
  (L.ground || []).forEach(dec_patch);
  // drain covers where the white bands cross (every 8 units), wherever nothing stands
  if (L.drains !== false) for (let x = Math.ceil((B.x0 + 1) / 8) * 8; x < B.x1 - 1; x += 8) for (let z = Math.ceil((B.z0 + 1) / 8) * 8; z < B.z1 - 1; z += 8) {
    const cx = x + 0.12, cz = z + 0.12;
    if (dec_h(x, z, 97) > 0.7 || !dec_clear(cx - 0.5, cx + 0.5, cz - 0.5, cz + 0.5) || !land(cx - 0.6, cz - 0.6) || !land(cx + 0.6, cz - 0.6) || !land(cx - 0.6, cz + 0.6) || !land(cx + 0.6, cz + 0.6)) continue;
    dec_quad(G, [cx - 0.3, 0.012, cz - 0.3], [cx - 0.3, 0.012, cz + 0.3], [cx + 0.3, 0.012, cz + 0.3], [cx + 0.3, 0.012, cz - 0.3], dec_k(cope, 0.95));
    dec_quad(G, [cx - 0.19, 0.015, cz - 0.19], [cx - 0.19, 0.015, cz + 0.19], [cx + 0.19, 0.015, cz + 0.19], [cx + 0.19, 0.015, cz - 0.19], '#2c2c30');
    for (let k = -1; k <= 1; k++) dec_quad(G, [cx - 0.15, 0.018, cz + k * 0.11 - 0.022], [cx - 0.15, 0.018, cz + k * 0.11 + 0.022], [cx + 0.15, 0.018, cz + k * 0.11 + 0.022], [cx + 0.15, 0.018, cz + k * 0.11 - 0.022], '#5a5a60');
  }
}

/* ---------- movers ---------- */
// the visible part of a mover. g is its group, centred on the deck top; sx, sz are half extents.
function moverLook(d, g, sx, sz, look) {
  const b = dec_buf(), p0 = d.path && d.path[0] ? d.path[0] : [0, 0], seed = p0[0] * 3 + p0[p0.length - 1];
  if (look === 'gondola' || look === 'barge') {
    const hl = Math.max(sx, sz), hg = new THREE.Group();
    dec_at(b, 0, 0, 0, sx > sz ? -Math.PI / 2 : 0);
    if (look === 'barge') dec_barge(b, Math.min(sx, sz), hl, d.color); else dec_gondola(b, hl, d.color);
    hg.add(dec_mesh(b)); g.add(hg);
    const u = g.userData.dec = { hg, wake: null, px: 0, pz: 0, k: 0, ph: dec_h(seed, 1, 101) * 6.28, ax: sx > sz ? 1 : 0, init: false };
    if (d.wake !== false) {
      const wb = dec_buf(), y = -0.38 + 0.02, z0 = -hl * 0.55, z1 = -hl - 2.6, V = (x, z, a) => { wb.p.push(x, y, z); wb.c.push(1, 1, 1, a); };
      const T3 = (A, B, C) => { V(A[0], A[1], A[2]); V(B[0], B[1], B[2]); V(C[0], C[1], C[2]); };
      for (const m of [-1, 1]) { T3([m * 0.36, z0, 0.0], [m * 0.5, z0 - 0.5, 0.3], [m * 0.42, z0 - 0.5, 0.3]); T3([m * 0.42, z0 - 0.5, 0.3], [m * 0.5, z0 - 0.5, 0.3], [m * 1.3, z1, 0]); T3([m * 0.42, z0 - 0.5, 0.3], [m * 1.3, z1, 0], [m * 1.1, z1, 0]); }
      T3([-0.2, -hl * 0.9, 0.26], [0.2, -hl * 0.9, 0.26], [0, -hl - 1.3, 0]);
      const wm = new THREE.Mesh(dec_geo(wb), dec_wakeMat); wm.visible = false; wm.renderOrder = 1; g.add(wm); u.wake = wm;
    }
    return;
  }
  if (look === 'basket') {                         // a wicker basket on ropes
    const c1 = '#b58a55', c2 = '#9a7444', pts = [[0.82, -0.5]]; for (let i = 1; i <= 5; i++) pts.push([0.82 + 0.18 * i / 5, -0.5 + 0.5 * i / 5, j => ((j + i) % 2) ? c1 : c2]);
    pts.push([1.06, 0, '#7a5a36'], [1.06, -0.04, '#7a5a36']);
    dec_lathe(b, pts, 8, { sx: sx * 1.02, sz: sz * 1.02, rot: Math.PI / 8, bot: c2 });
    dec_lathe(b, [[1.0, 0], [1.0, 0, c1]], 8, { sx, sz, rot: Math.PI / 8, top: '#c79a62' });
    for (const [mx, mz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) dec_rod(b, mx * sx * 0.72, -0.02, mz * sz * 0.72, 0, 1.05, 0, 0.012, '#c9b48a', 3);
    dec_rod(b, 0, 1.05, 0, 0, 8, 0, 0.016, '#c9b48a', 3); dec_blob(b, 0, 1.05, 0, 0.04, 0.05, 0.04, '#a8935f', -1);
  } else {
    dec_at(b, 0, -0.07, 0); dec_solid(b, { look: look === 'crate' ? 'crate' : look, x0: seed, z0: 1, y0: 1, bouncy: d.bouncy }, sx * 2, 0.14, sz * 2); dec_at(b, 0, 0, 0);
    if (d.rope) { const ax = sx >= sz; for (const m of [-1, 1]) dec_rod(b, ax ? m * sx * 0.85 : 0, -0.02, ax ? 0 : m * sz * 0.85, 0, 1.3, 0, 0.012, '#c9b48a', 3); dec_rod(b, 0, 1.3, 0, 0, 8, 0, 0.016, '#c9b48a', 3); }
  }
  g.add(dec_mesh(b));
}
function animateWorld(dt) {
  if (dec_open) dec_flush();
  dec_wo.value.set(T * 0.021, T * 0.006, -T * 0.008, T * 0.017); dec_time.value = T;
  dec_fallTex.offset.y = (T * 0.9) % 1;
  for (let i = 0; i < washing.length; i++) washing[i].m.rotation.x = Math.sin(T * 1.3 + washing[i].ph) * 0.12;
  for (let i = 0; i < trees.length; i++) { trees[i].rotation.z = Math.sin(T * 0.8 + i) * 0.016; trees[i].rotation.x = Math.sin(T * 0.63 + i * 2.1) * 0.01; }
  for (let i = 0; i < dec_bobs.length; i++) {
    const q = dec_bobs[i], r = Math.sin(T * 1.1 + q.ph) * 0.028;
    q.o.position.y = q.y + Math.sin(T * 0.9 + q.ph * 1.7) * 0.012;
    if (q.ax) { q.o.rotation.x = r; q.o.rotation.z = 0; } else { q.o.rotation.z = r; q.o.rotation.x = Math.sin(T * 0.7 + q.ph) * 0.008; }
  }
  for (let i = 0; i < movers.length; i++) {
    const m = movers[i], u = m.s.mesh && m.s.mesh.userData.dec; if (!u) continue;
    const r = Math.sin(T * 1.2 + u.ph) * 0.022; if (u.ax) u.hg.rotation.x = r; else u.hg.rotation.z = r;
    if (!u.wake) continue;
    if (!u.init) { u.init = true; u.px = m.pos.x; u.pz = m.pos.z; }
    const vx = m.pos.x - u.px, vz = m.pos.z - u.pz, sp = dt > 0 ? Math.hypot(vx, vz) / dt : 0; u.px = m.pos.x; u.pz = m.pos.z;
    u.k += ((sp > 0.2 && Math.abs(m.pos.y - (W.waterY + 0.38)) < 0.06 ? 1 : 0) - u.k) * Math.min(1, dt * 1.6);
    if (sp > 0.2) u.wake.rotation.y = Math.atan2(vx, vz);
    u.wake.visible = u.k > 0.04; u.wake.scale.set(0.6 + 0.4 * u.k, 1, u.k);
  }
}
