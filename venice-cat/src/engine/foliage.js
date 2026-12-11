/* PART: foliage. Everything that grows: trees, hedges and bushes, lawns, and any other greenery.
   Contract (called by the engine core or by the decor part):
     foliageTree(d, x, z, th)      draw a tree of height th standing at (x, 0, z). d is the level's decor entry { kind:'tree', x, z, h, ... }.
                                   Collision is only a thin trunk post (0.3 square, 0.4 x th high) made elsewhere; the crown has none.
     foliageHedge(d, w, h, dp)     return ONE Object3D, centred on the origin, for a hedge solid of size w x h x dp. The cat WALKS ON ITS TOP
                                   at +h/2, and may crawl underneath if the solid is raised. The engine positions and moves the object.
     foliageGrass(p)               called for each lawn patch { x0, x1, z0, z1, type:'grass' } (the lawn surface itself is drawn by decor at y = 0.008). Add to it.
     foliageLevel()                once per district after all scenery is built. For anything extra.
     foliageFrame(dt)              every frame. No allocations.

   HOW IT DRAWS. One alpha-tested material (fol_mat) and one small atlas texture painted at start-up (sprigs of leaves, needles,
   flowers, grass, bark, the dark inside of a hedge). Every leaf is a small card showing a sprig; colour comes from vertex colours, so
   every species shares the texture. Wind is done in the vertex shader from one time uniform (fol_time) and a per-vertex attribute
   fol_w = (bend with height, flutter at the leaf tip, phase of the plant, phase of the leaf). Shadows use a matching depth material,
   so crowns throw dappled, swaying shade.
     every tree, static hedge, lawn tuft, weed and climber of a district     ONE mesh, 2 draw calls with its shadow, however many there are.
                                         Trees, hedge cores and climber stems cast shadow; hedge leaf cards and grass are flagged
                                         (fol_NOCAST) and collapse to nothing in the shadow pass
     a hedge that may move               its own mesh: named in a trigger's remove or slide, batch: false, or added after the district is built
                                         (the same rule as solidLook in the decor part)

   OPTIONAL FIELDS (all have defaults)
   tree      species: 'plane' | 'lime' | 'cypress' | 'pine' | 'olive' | 'oleander' | 'fig'   (default: chosen by a hash of the position)
             flowers: '#hex'    blossom colour of an oleander (default pink, white or deep rose by position)
   hedge     leaf: '#hex'       colour of the clipped leaves (default box green)
   grass     tufts: false       a lawn patch without tufts and daisies
   building  creeper: 'ivy' | 'wisteria' | 'vine'   a climber on the SOUTH face. Never added unless asked for, because the buildings part
             owns the facade. creeperAt: [from, to] metres from the west edge (default the west 1.5), creeperH: height (default 70% of h)
   level     weeds: false       no weeds at the foot of north-side walls
*/
const fol_time = { value: 0 }, fol_CELLS = 4, fol_PX = 128;
const fol_tex = (() => {
  const N = fol_CELLS * fol_PX, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const g = cv.getContext('2d'), rnd = mulberry32(4242), r = (a, b) => a + rnd() * (b - a), S = fol_PX;
  const grey = (v, a) => { v = Math.max(0, Math.min(255, v | 0)); return `rgba(${v},${v},${Math.max(0, v - 6)},${a === undefined ? 1 : a})`; };
  const cell = (i, draw) => { g.save(); g.translate((i % fol_CELLS) * S, ((i / fol_CELLS) | 0) * S); g.beginPath(); g.rect(3, 3, S - 6, S - 6); g.clip(); draw(); g.restore(); };
  // one leaf growing from (x, y) towards angle a (0 = up the cell), l long and w half-wide
  const leaf = (x, y, a, l, w, kind, v) => {
    g.save(); g.translate(x, y); g.rotate(a); g.beginPath();
    if (kind === 'lance') { g.moveTo(0, 0); g.quadraticCurveTo(w * 1.5, -l * 0.5, 0, -l); g.quadraticCurveTo(-w * 1.5, -l * 0.5, 0, 0); }
    else if (kind === 'heart') { g.moveTo(0, -l * 0.08); g.bezierCurveTo(w * 1.5, l * 0.12, w * 1.35, -l * 0.7, 0, -l); g.bezierCurveTo(-w * 1.35, -l * 0.7, -w * 1.5, l * 0.12, 0, -l * 0.08); }
    else if (kind === 'lobed' || kind === 'ivy') {
      const n = 5, A = kind === 'ivy' ? [-1.75, -0.85, 0, 0.85, 1.75] : [-1.9, -0.95, 0, 0.95, 1.9], Rr = kind === 'ivy' ? [0.5, 0.62, 0.72, 0.62, 0.5] : [0.48, 0.66, 0.68, 0.66, 0.48], cy = -l * 0.36;
      g.moveTo(0, 0);
      for (let k = 0; k < n; k++) { const t = A[k], R = Rr[k] * l; if (k) { const m = (A[k - 1] + t) / 2; g.lineTo(Math.sin(m) * l * 0.27, cy - Math.cos(m) * l * 0.27); } else g.lineTo(Math.sin(t - 0.5) * l * 0.2, cy - Math.cos(t - 0.5) * l * 0.2); g.lineTo(Math.sin(t) * R, cy - Math.cos(t) * R); }
      g.lineTo(Math.sin(2.4) * l * 0.2, cy - Math.cos(2.4) * l * 0.2); g.closePath();
    } else if (kind === 'fig') {
      for (const [t, R] of [[-1.5, 0.52], [-0.75, 0.82], [0, 1.0], [0.75, 0.82], [1.5, 0.52]]) { g.save(); g.translate(0, -l * 0.3); g.rotate(t); g.moveTo(0, 0); g.ellipse(0, -R * l * 0.36, w * 0.27, R * l * 0.36, 0, 0, 7); g.restore(); }
      g.moveTo(w * 0.3, -l * 0.3); g.arc(0, -l * 0.3, w * 0.3, 0, 7);
    } else { g.moveTo(0, 0); g.bezierCurveTo(w * 1.3, -l * 0.2, w * 1.1, -l * 0.85, 0, -l); g.bezierCurveTo(-w * 1.1, -l * 0.85, -w * 1.3, -l * 0.2, 0, 0); }
    g.fillStyle = grey(v); g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(40,40,30,.4)'; g.stroke();
    g.strokeStyle = grey(v + 28, 0.7); g.lineWidth = 0.9; g.beginPath(); g.moveTo(0, -l * 0.08); g.lineTo(0, -l * 0.86); g.stroke();
    g.restore();
  };
  const twig = (pts, wd) => { g.strokeStyle = grey(120); g.lineWidth = wd; g.lineCap = 'round'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke(); };
  // a sprig: a twig up the middle of the cell with n leaves either side and one at the end
  const sprig = (n, l, w, kind, spread, top) => {
    const bend = r(-10, 10); twig([[64, 125], [64 + bend * 0.5, 84], [64 + bend, top]], 2.2);
    const L = []; for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, y = 116 - (116 - top) * k, x = 64 + bend * k * k, sd = i % 2 ? 1 : -1; L.push([x, y, sd * (spread + r(-0.25, 0.25)) * (1 - k * 0.35), l * r(0.85, 1.1) * (1 - k * 0.12), r(150, 215)]); }
    L.push([64 + bend, top + 2, r(-0.2, 0.2), l * 1.05, 235]);
    L.sort((a, b) => a[4] - b[4]); for (const q of L) leaf(q[0], q[1], q[2], q[3], w, kind, q[4]);
  };
  cell(0, () => sprig(6, 40, 30, 'lobed', 1.25, 44));                       // 0 plane: broad lobed leaves
  cell(1, () => sprig(8, 31, 12.5, 'heart', 1.2, 36));                      // 1 lime: heart-shaped leaves
  cell(2, () => sprig(15, 34, 4.6, 'lance', 0.95, 30));                     // 2 olive, oleander: narrow leaves
  cell(3, () => {                                                           // 3 pine: a tuft of needles
    twig([[64, 125], [64, 78]], 3);
    for (let i = 0; i < 110; i++) { const a = r(-1.75, 1.75), l = r(34, 62) * (1 - Math.abs(a) * 0.16), x = 64 + r(-4, 4), y = 80 + r(-14, 22); g.strokeStyle = grey(r(140, 250)); g.lineWidth = r(1.3, 2.3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l); g.stroke(); }
  });
  cell(4, () => {                                                           // 4 cypress: a flame of scale leaves
    for (let i = 0; i < 150; i++) { const k = rnd(), y = 122 - k * 112, hw = 40 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + k * 0.88)), 0.7) + 3, x = 64 + r(-hw, hw), a = (x - 64) / 60 + r(-0.3, 0.3); g.fillStyle = grey(r(120, 245)); g.beginPath(); g.ellipse(x, y, r(3, 5.5), r(7, 13), a, 0, 7); g.fill(); }
  });
  cell(5, () => { twig([[64, 125], [62, 70]], 2.6); for (const q of [[60, 96, -1.25, 50, 150], [68, 88, 1.2, 52, 175], [63, 62, 0.05, 60, 232]]) leaf(q[0], q[1], q[2], q[3], 34, 'fig', q[4]); });   // 5 fig
  cell(6, () => { for (let i = 0; i < 120; i++) leaf(r(12, 116), r(14, 118), r(0, 6.3), r(15, 22), r(4.5, 6.5), 'oval', 120 + (i / 120) * 120 + r(-20, 15)); });                                    // 6 box: small clipped leaves
  cell(7, () => {                                                           // 7 grass: a tuft of blades
    for (let i = 0; i < 26; i++) { const x = 64 + r(-34, 34), a = (x - 64) / 60 + r(-0.35, 0.35), l = r(60, 112), w = r(2.6, 4.6), tx = x + Math.sin(a) * l, ty = 125 - Math.cos(a) * l, mx = x + Math.sin(a * 0.4) * l * 0.5, my = 125 - l * 0.5;
      g.fillStyle = grey(r(185, 255)); g.beginPath(); g.moveTo(x - w, 126); g.quadraticCurveTo(mx - w * 0.6, my, tx, ty); g.quadraticCurveTo(mx + w * 0.6, my, x + w, 126); g.fill(); }
  });
  const flower = (x, y, R, v) => { for (let k = 0; k < 5; k++) { const a = k * 1.2566 + x; g.fillStyle = grey(v + (k % 2) * 10); g.beginPath(); g.ellipse(x + Math.sin(a) * R * 0.55, y - Math.cos(a) * R * 0.55, R * 0.42, R * 0.6, a, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,236,170,1)'; g.beginPath(); g.arc(x, y, R * 0.2, 0, 7); g.fill(); };
  cell(8, () => { twig([[64, 125], [64, 70]], 2); for (const q of [[40, 78], [86, 84], [64, 46], [34, 42], [94, 44], [62, 98]]) flower(q[0] + r(-3, 3), q[1] + r(-3, 3), r(20, 24), r(225, 245)); });       // 8 blossom
  cell(9, () => { for (let k = 0; k < 14; k++) { g.save(); g.translate(64, 64); g.rotate(k * 0.4488); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(0, -32, 8.5, 25, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#f0c030'; g.beginPath(); g.arc(64, 64, 15, 0, 7); g.fill(); });   // 9 a daisy from above
  cell(10, () => { twig([[64, 125], [64, 100]], 2); for (let i = 0; i < 70; i++) { const k = Math.pow(rnd(), 0.8), y = 112 - k * 100, hw = 30 * (1 - k * 0.8) + 3; g.fillStyle = grey(r(175, 255)); g.beginPath(); g.ellipse(64 + r(-hw, hw), y, r(5, 8), r(6, 9), r(0, 3), 0, 7); g.fill(); } });   // 10 a raceme (drawn stem down; hung tip down)
  cell(11, () => { twig([[64, 125], [58, 86], [66, 40]], 2); const L = [[60, 112, -1.3, 34], [62, 96, 1.2, 36], [58, 78, -1.0, 38], [63, 62, 1.1, 36], [66, 44, -0.5, 34], [66, 40, 0.5, 34]]; L.forEach((q, i) => leaf(q[0], q[1], q[2], q[3], 30, 'ivy', 150 + i * 16)); });                          // 11 ivy and vine
  cell(12, () => {                                                          // 12 bark (opaque)
    g.fillStyle = grey(190); g.fillRect(0, 0, S, S);
    for (let i = 0; i < 120; i++) { const x = r(0, S), y = r(-20, S), l = r(14, 60), w = r(1.5, 5); g.fillStyle = grey(i % 3 ? r(95, 150) : r(215, 250), 0.75); g.beginPath(); g.ellipse(x, y + l / 2, w, l / 2, r(-0.12, 0.12), 0, 7); g.fill(); }
  });
  cell(13, () => {                                                          // 13 the dark inside of a hedge (opaque)
    g.fillStyle = grey(96); g.fillRect(0, 0, S, S);
    for (let i = 0; i < 150; i++) leaf(r(0, S), r(0, S), r(0, 6.3), r(13, 20), r(4, 6), 'oval', r(105, 215));
  });
  cell(14, () => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, S, S); });        // 14 plain (opaque)
  cell(15, () => { for (let k = 0; k < 9; k++) leaf(64 + r(-4, 4), 122, (k - 4) * 0.36 + r(-0.1, 0.1), r(66, 104) * (1 - Math.abs(k - 4) * 0.07), 8.5, 'lance', r(150, 240)); });   // 15 a weed: a rosette of long leaves
  // clear pixels would be black under the leaf edges once filtered: give them the grey of a leaf
  const im = g.getImageData(0, 0, N, N), px = im.data;
  for (let i = 0; i < px.length; i += 4) if (px[i + 3] < 8) { px[i] = px[i + 1] = 190; px[i + 2] = 184; px[i + 3] = 0; }
  const t = new THREE.DataTexture(new Uint8Array(px.buffer), N, N, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
  return t;
})();
const fol_WIND = `#include <begin_vertex>
  float folA = fol_t * 1.15 + fol_w.z;
  float folG = sin( folA ) * 0.55 + sin( folA * 2.3 + 1.7 ) * 0.22 + sin( fol_t * 0.37 + position.x * 0.21 + position.z * 0.16 ) * 0.5;
  transformed.x += fol_w.x * folG; transformed.z += fol_w.x * folG * 0.45;
  float folF = fol_t * 3.3 + fol_w.w;
  transformed += fol_w.y * vec3( sin( folF ), cos( folF * 1.31 ) * 0.6, sin( folF * 0.83 + 1.0 ) );`;
const fol_mat = shared(new THREE.MeshLambertMaterial({ map: fol_tex, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide }));
fol_mat.onBeforeCompile = s => {
  s.uniforms.fol_t = fol_time;
  s.vertexShader = 'uniform float fol_t;\nattribute vec4 fol_w;\n' + s.vertexShader.replace('#include <begin_vertex>', fol_WIND);
  // leaves are lit by the normal they were given (the round of the crown), whichever side of the card is seen
  s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal );\n\tvec3 nonPerturbedNormal = normal;');
};
const fol_depth = shared(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: fol_tex, alphaTest: 0.42, side: THREE.DoubleSide }));
fol_depth.onBeforeCompile = s => {   // the same sway; a vertex whose plant phase is fol_NOCAST or more casts no shadow (its triangles collapse)
  s.uniforms.fol_t = fol_time; s.vertexShader = 'uniform float fol_t;\nattribute vec4 fol_w;\n' + s.vertexShader.replace('#include <begin_vertex>', fol_WIND + '\n  if ( fol_w.z >= 50.0 ) transformed = vec3( 0.0 );');
};
const fol_NOCAST = 64;

/* ---------- a small builder: indexed, with normals, uvs and the wind attribute ---------- */
function fol_buf() { return { p: [], n: [], c: [], uv: [], w: [], i: [], nv: 0 }; }
function fol_v(b, x, y, z, nx, ny, nz, c, u, v, w0, w1, w2, w3) { b.p.push(x, y, z); b.n.push(nx, ny, nz); b.c.push(c[0], c[1], c[2]); b.uv.push(u, v); b.w.push(w0, w1, w2, w3); return b.nv++; }
// a point of an atlas cell: s across, t from the stem (0) to the tip (1)
const fol_INSET = 2.5 / (fol_CELLS * fol_PX);
function fol_u(cell, s) { return ((cell % fol_CELLS) + s) / fol_CELLS + (0.5 - s) * 2 * fol_INSET; }
function fol_t2(cell, t) { return (((cell / fol_CELLS) | 0) + 1 - t) / fol_CELLS - (0.5 - t) * 2 * fol_INSET; }
// a card: stem at (x, y, z), half-width vector a, stem-to-tip vector t. w0s/w0t: bend at stem and tip, fl: flutter at the tip
function fol_card(b, x, y, z, ax, ay, az, tx, ty, tz, cell, c0, c1, nx, ny, nz, w0s, w0t, fl, ph, lp) {
  const u0 = fol_u(cell, 0), u1 = fol_u(cell, 1), v0 = fol_t2(cell, 0), v1 = fol_t2(cell, 1);
  const i = fol_v(b, x - ax, y - ay, z - az, nx, ny, nz, c0, u0, v0, w0s, 0, ph, lp);
  fol_v(b, x + ax, y + ay, z + az, nx, ny, nz, c0, u1, v0, w0s, 0, ph, lp);
  fol_v(b, x + ax + tx, y + ay + ty, z + az + tz, nx, ny, nz, c1, u1, v1, w0t, fl, ph, lp);
  fol_v(b, x - ax + tx, y - ay + ty, z - az + tz, nx, ny, nz, c1, u0, v1, w0t, fl, ph, lp);
  b.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
}
// a flat quad of an opaque atlas cell (A, B, C, D anticlockwise seen from outside), one normal
function fol_quad(b, A, B, C, D, n, cell, cA, cB, cC, cD, flip) {
  const u0 = fol_u(cell, flip ? 1 : 0), u1 = fol_u(cell, flip ? 0 : 1), v0 = fol_t2(cell, 0), v1 = fol_t2(cell, 1);
  const i = fol_v(b, A[0], A[1], A[2], n[0], n[1], n[2], cA, u0, v0, 0, 0, 0, 0);
  fol_v(b, B[0], B[1], B[2], n[0], n[1], n[2], cB, u1, v0, 0, 0, 0, 0); fol_v(b, C[0], C[1], C[2], n[0], n[1], n[2], cC, u1, v1, 0, 0, 0, 0); fol_v(b, D[0], D[1], D[2], n[0], n[1], n[2], cD, u0, v1, 0, 0, 0, 0);
  b.i.push(i, i + 1, i + 2, i, i + 2, i + 3);
}
// a tapering round limb through pts [x, y, z, radius]. col(k, j): colour of ring k, side j. bw(y): bend weight at height y
function fol_tube(b, pts, sides, col, bw, ph, cell) {
  cell = cell === undefined ? 12 : cell; const n = pts.length, i0 = b.nv, h2 = sides / 2;
  for (let k = 0; k < n; k++) {
    const A = pts[Math.max(0, k - 1)], B = pts[Math.min(n - 1, k + 1)], P = pts[k];
    let dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2]; const dl = Math.hypot(dx, dy, dz) || 1; dx /= dl; dy /= dl; dz /= dl;
    let ux, uy, uz; if (Math.abs(dy) > 0.9) { ux = dy; uy = -dx; uz = 0; } else { ux = dz; uy = 0; uz = -dx; }
    const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux, w = bw ? bw(P[1]) : 0;
    for (let j = 0; j < sides; j++) {
      const a = j / sides * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a), nx = ux * cs + vx * sn, ny = uy * cs + vy * sn, nz = uz * cs + vz * sn;
      fol_v(b, P[0] + nx * P[3], P[1] + ny * P[3], P[2] + nz * P[3], nx, ny, nz, col(k, j), fol_u(cell, j <= h2 ? j / h2 : 2 - j / h2), fol_t2(cell, k % 2), w, 0, ph, 0);
    }
  }
  for (let k = 0; k < n - 1; k++) for (let j = 0; j < sides; j++) { const a = i0 + k * sides + j, c = i0 + k * sides + (j + 1) % sides; b.i.push(a, a + sides, c + sides, a, c + sides, c); }
}
function fol_mesh(b, cast) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b.n), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(b.c), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b.uv), 2));
  g.setAttribute('fol_w', new THREE.BufferAttribute(new Float32Array(b.w), 4)); g.setIndex(b.nv > 65535 ? new THREE.BufferAttribute(new Uint32Array(b.i), 1) : new THREE.BufferAttribute(new Uint16Array(b.i), 1));
  g.computeBoundingSphere(); g.boundingSphere.radius += 0.25;                 // room for the sway
  const m = new THREE.Mesh(g, fol_mat); m.castShadow = !!cast; m.receiveShadow = true; if (cast) m.customDepthMaterial = fol_depth; return m;
}

/* ---------- per-district state ---------- */
let fol_group = null, fol_open = false, fol_HC = null;   // fol_HC: the district's static greenery
function fol_check() { if (fol_group !== levelGroup) { fol_group = levelGroup; fol_HC = fol_buf(); fol_open = true; } }
function fol_seed(x, z, k) { return (dec_h(x, z, k) * 4294967295) | 0; }
// is the ground at (x, z) free of water, buildings, ground-level solids and listed furniture?
function fol_free(x, z, m) {
  if (inWater(x, z)) return false;
  for (const s of solids) if (s.y0 < 0.25 && x > s.x0 - m && x < s.x1 + m && z > s.z0 - m && z < s.z1 + m) return false;
  return true;
}

/* ---------- trees ---------- */
const fol_SPECIES = {
  // crown: centre height, half-height and radius of where the twigs end (shares of th); the leaves reach about a third further, which
  // keeps every crown inside the outline of the old placeholder tree (radius 0.26 th) give or take 0.2 m, so no more ground is hidden.
  // leaves: atlas cell, card size, number of twig ends (T), cards on each (K)
  plane:    { cy: 0.70, ry: 0.28, rx: 0.195, fork: 0.42, r0: 0.036, cell: 0, size: 0.46, T: 26, K: 16, out: 0.55, rnd: 0.75, up: -0.3, asp: 1.0, c0: '#3f6a2c', c1: '#86a646', bark: ['#cfc7a6', '#a3a47c', '#8b8571', '#b9b08e'], prim: 5, lean: 0.03 },
  lime:     { cy: 0.68, ry: 0.30, rx: 0.18, fork: 0.38, r0: 0.033, cell: 1, size: 0.39, T: 28, K: 17, out: 0.6, rnd: 0.7, up: -0.35, asp: 1.0, c0: '#2f5f2c', c1: '#6f9c3e', bark: ['#6b5a48', '#5d4e40', '#77664f'], prim: 5, lean: 0.02 },
  olive:    { cy: 0.66, ry: 0.23, rx: 0.21, fork: 0.26, r0: 0.05, cell: 2, size: 0.38, T: 24, K: 14, out: 0.45, rnd: 0.9, up: 0.1, asp: 0.8, c0: '#5c7354', c1: '#a9b596', bark: ['#7a705f', '#8d8472', '#665d50'], prim: 4, lean: 0.10, gnarl: 0.04, scale: 0.9 },
  fig:      { cy: 0.58, ry: 0.21, rx: 0.23, fork: 0.20, r0: 0.04, cell: 5, size: 0.50, T: 20, K: 12, out: 0.6, rnd: 0.7, up: -0.1, asp: 0.95, c0: '#35662c', c1: '#7aa63c', bark: ['#a39c90', '#8f897e', '#b0aa9c'], prim: 4, lean: 0.08, gnarl: 0.016, scale: 0.9 },
  oleander: { cy: 0.58, ry: 0.28, rx: 0.20, fork: 0.0, r0: 0.014, cell: 2, size: 0.40, T: 22, K: 14, out: 0.5, rnd: 0.6, up: 0.45, asp: 0.85, c0: '#2e5a34', c1: '#5f8f48', bark: ['#7d7563', '#6c6555'], prim: 6, lean: 0, scale: 0.85, flower: 0.16 },
  pine:     { cy: 0.80, ry: 0.14, rx: 0.20, fork: 0.66, r0: 0.036, cell: 3, size: 0.42, T: 24, K: 17, out: 0.3, rnd: 0.5, up: 0.85, asp: 1.0, c0: '#24482f', c1: '#5d8440', bark: ['#8a5a40', '#7a4d38', '#9c6a4a', '#5e4334'], prim: 5, lean: 0.07, lens: true },
  cypress:  { cy: 0.56, ry: 0.52, rx: 0.115, fork: 0.1, r0: 0.03, cell: 4, size: 0.44, T: 0, K: 0, c0: '#1f4029', c1: '#4c733c', bark: ['#6d5c4c', '#5d4e42'], lean: 0.0 }
};
const fol_PICK = ['plane', 'plane', 'lime', 'lime', 'cypress', 'cypress', 'pine', 'pine', 'olive', 'oleander', 'fig'];
function foliageTree(d, x, z, th) {
  fol_check();
  const name = fol_SPECIES[d.species] ? d.species : fol_PICK[(dec_h(x, z, 91) * fol_PICK.length) | 0], S = fol_SPECIES[name], b = fol_open ? fol_HC : fol_buf();
  const rnd = mulberry32(fol_seed(x, z, 92)), r = (a, c) => a + rnd() * (c - a), ph = rnd() * 6.283;
  const H = th * (S.scale || 1), bw = y => 0.05 * (th / 3.6) * (y / H) * (y / H);
  const c0 = dec_c(S.c0), c1 = dec_c(S.c1), tint = r(0.9, 1.08), warm = r(-0.05, 0.05);
  const leafCol = (q, ao) => { const k = ao * tint; return [(c0[0] + (c1[0] - c0[0]) * q) * k * (1 + warm), (c0[1] + (c1[1] - c0[1]) * q) * k, (c0[2] + (c1[2] - c0[2]) * q) * k * (1 - warm)]; };
  const barks = S.bark.map(dec_c), barkCol = (sd, y) => (k, j) => { const q = barks[(dec_h(sd + k * 3, j * 5 + sd, 93) * barks.length) | 0], s = (0.78 + 0.3 * dec_h(k + sd, j, 94)) * (y === undefined ? 1 : y); return [q[0] * s, q[1] * s, q[2] * s]; };
  const cy = S.cy * H, ry = S.ry * H, rx = S.rx * H, R0 = S.r0 * th * 0.62 + 0.022, size = S.size * Math.sqrt(th / 3.6);
  const lx = r(-1, 1) * S.lean * H, lz = r(-1, 1) * S.lean * H;                // where the crown sits, off the foot
  const ccx = x + lx, ccz = z + lz;
  // one card of leaves at p, shaded by how deep in the crown it is. o: outward direction, dep: 0 centre .. 1 outside
  const card = (px, py, pz, ox, oy, oz, dep, kOut, kRnd, kUp, cell, sz, flw) => {   // flw: a blossom colour; blossom faces out of the crown
    let tx = ox * kOut + r(-1, 1) * kRnd, ty = oy * kOut + r(-1, 1) * kRnd + kUp, tz = oz * kOut + r(-1, 1) * kRnd; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
    const qx = flw ? ox : r(-1, 1), qy = flw ? oy + 0.4 : r(-1, 1), qz = flw ? oz : r(-1, 1); let ax = ty * qz - tz * qy, ay = tz * qx - tx * qz, az = tx * qy - ty * qx; const al = Math.hypot(ax, ay, az) || 1, hw = sz * 0.5 * (S.asp || 1) / al; ax *= hw; ay *= hw; az *= hw;
    let nx = ox * 0.8, ny = oy * 0.8 + 0.5, nz = oz * 0.8; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    const ao = (0.5 + 0.5 * Math.pow(dep, 1.6)) * (0.84 + 0.16 * Math.min(1, Math.max(0, oy * 0.6 + 0.6)));
    let ca, cb; if (flw) { ca = dec_k(flw, r(0.85, 1.0)); cb = dec_k(flw, r(1.0, 1.15)); } else { const q = Math.pow(rnd(), 1.4); ca = leafCol(q * 0.8, ao * 0.9); cb = leafCol(Math.min(1, q + 0.15), ao * 1.06); }
    fol_card(b, px, py, pz, ax, ay, az, tx * sz, ty * sz, tz * sz, cell, ca, cb, nx, ny, nz, bw(py), bw(py + ty * sz), 0.012 + 0.012 * rnd(), ph, rnd() * 6.283);
  };
  if (name === 'cypress') {
    const y0 = 0.1 * H, y1 = H * 1.06, rad = t => rx * (Math.pow(Math.sin(Math.PI * Math.pow(0.07 + 0.93 * t, 0.72)), 0.8) + 0.03);
    fol_tube(b, [[x, 0, z, R0 * 1.5], [x, 0.1, z, R0 * 1.05], [x, y0 + 0.2, z, R0 * 0.9], [x + lx, H * 0.7, z + lz, R0 * 0.35]], 6, barkCol(1), bw, ph);
    const core = []; for (let k = 0; k <= 7; k++) { const t = k / 7; core.push([x, y0 + (y1 - y0) * t * 0.94, z, Math.max(0.012, rad(t) * 0.6)]); }
    const dk = dec_k(S.c0, 0.5); fol_tube(b, core, 7, () => dk, bw, ph, 13);
    const n = Math.round(460 * Math.min(1.3, th / 3.6));
    for (let i = 0; i < n; i++) {
      const t = (i + rnd()) / n, a = i * 2.39996 + r(-0.3, 0.3), dep = r(0.62, 1), rr = rad(t) * dep, ox = Math.cos(a), oz = Math.sin(a);
      card(x + ox * rr, y0 + (y1 - y0) * t * 0.9 - 0.06, z + oz * rr, ox, 0.25 + t * 0.4, oz, dep, 0.34, 0.16, 0.9, 4, size * r(0.8, 1.1) * (1 - t * 0.3), null);
    }
  } else {
    // crown targets: where the twigs end, each carrying a cluster of leaf cards
    const Tn = Math.round(S.T * Math.min(1.25, Math.max(0.85, th / 3.6))), tg = [];
    for (let i = 0; i < Tn; i++) {
      let dy = 1 - 2 * (i + 0.5) / Tn; const a = i * 2.39996 + r(-0.4, 0.4);
      if (S.lens) dy = dy * 0.5 + 0.42; else if (dy < -0.6) dy = -0.6 + (dy + 0.6) * 0.3;
      const rr = Math.sqrt(Math.max(0, 1 - dy * dy)), dep = i % 5 === 4 ? r(0.3, 0.55) : r(0.68, 0.98) * (S.lens ? 1 : 1 + 0.12 * Math.sin(a * 3 + ph));
      tg.push([ccx + Math.cos(a) * rr * rx * dep, cy + dy * ry * dep * (S.lens && dy < 0.3 ? 0.5 : 1), ccz + Math.sin(a) * rr * rx * dep, a, dep]);
    }
    // trunk
    const fk = S.fork * H, top = [ccx, S.lens ? cy - ry * 0.1 : cy + ry * 0.25, ccz], gn = (S.gnarl || 0.012) * H, wig = () => r(-1, 1) * gn;
    let fx = x + lx * 0.5, fz = z + lz * 0.5;
    const stems = [];
    if (name === 'oleander') {
      for (let i = 0; i < S.prim; i++) { const a = i / S.prim * 6.283 + r(-0.3, 0.3), q = r(0.5, 0.75), ex = x + Math.cos(a) * rx * q, ez = z + Math.sin(a) * rx * q, ey = cy + ry * r(-0.1, 0.4), sx = x + Math.cos(a) * 0.07, sz = z + Math.sin(a) * 0.07;
        const P = [[sx, 0, sz, R0 * 1.3], [sx + Math.cos(a) * 0.03, 0.45, sz + Math.sin(a) * 0.03, R0], [(sx + ex) / 2 + wig(), (0.45 + ey) / 2, (sz + ez) / 2 + wig(), R0 * 0.75], [ex, ey, ez, R0 * 0.35]];
        fol_tube(b, P, 4, barkCol(i * 7), bw, ph); stems.push(P); }
    } else {
      const P = [[x, 0, z, R0 * 1.6], [x, 0.08, z, R0 * 1.2], [x + wig() * 0.3, 0.3, z + wig() * 0.3, R0]];
      const ns = 3; for (let k = 1; k <= ns; k++) { const t = k / ns; P.push([x + (fx - x) * t + (k < ns ? wig() : 0), 0.3 + (fk - 0.3) * t, z + (fz - z) * t + (k < ns ? wig() : 0), R0 * (1 - 0.28 * t)]); }
      if (!S.lens) { P.push([(fx + top[0]) / 2 + wig(), (fk + top[1]) / 2, (fz + top[2]) / 2 + wig(), R0 * 0.45]); P.push([top[0], top[1], top[2], R0 * 0.14]); }
      fol_tube(b, P, 7, barkCol(1), bw, ph);
      // main limbs: one to each sector of the crown
      for (let i = 0; i < S.prim; i++) {
        const a0 = i / S.prim * 6.283 + ph; let sx = 0, sy = 0, sz = 0, n = 0;
        for (const t of tg) { let da = ((t[3] - a0) % 6.283 + 6.283) % 6.283; if (da < 6.283 / S.prim) { sx += t[0]; sy += t[1]; sz += t[2]; n++; } }
        if (!n) continue; sx /= n; sy /= n; sz /= n;
        const by = S.lens ? fk * r(0.93, 1.0) : fk * r(0.72, 1.0), k0 = (by - 0.3) / Math.max(0.01, fk - 0.3), bx = x + (fx - x) * k0, bz = z + (fz - z) * k0;
        const ex = bx + (sx - bx) * 0.82, ey = S.lens ? cy - ry * 0.25 : by + (sy - by) * 0.8, ez = bz + (sz - bz) * 0.82, r1 = R0 * (S.lens ? 0.62 : 0.5);
        const P2 = [[bx, by, bz, r1], [bx + (ex - bx) * 0.45 + wig(), by + (ey - by) * (S.lens ? 0.62 : 0.38), bz + (ez - bz) * 0.45 + wig(), r1 * 0.78], [ex, ey, ez, r1 * 0.42]];
        fol_tube(b, P2, 5, barkCol(i * 7 + 2), bw, ph); stems.push(P2);
      }
    }
    // twigs and leaves
    const dkTw = barkCol(5, 0.8);
    for (let i = 0; i < tg.length; i++) {
      const t = tg[i]; let best = null, bd = 1e9;
      for (const P of stems) for (let k = 1; k < P.length; k++) { const q = P[k], dd = Math.hypot(q[0] - t[0], q[1] - t[1], q[2] - t[2]) + (q[1] > t[1] ? 0.3 : 0); if (dd < bd) { bd = dd; best = q; } }
      if (best && bd > 0.12) fol_tube(b, [[best[0], best[1], best[2], Math.min(best[3], R0 * 0.3)], [(best[0] + t[0]) / 2 + wig() * 0.6, (best[1] + t[1]) / 2 + bd * 0.08, (best[2] + t[2]) / 2 + wig() * 0.6, R0 * 0.17], [t[0], t[1], t[2], R0 * 0.07]], 3, dkTw, bw, ph);
      const K = S.K, rc = rx * (S.lens ? 0.3 : 0.34), flw = S.flower && rnd() < 0.75;
      for (let k = 0; k < K; k++) {
        let qx = r(-1, 1), qy = r(-1, 1), qz = r(-1, 1); const ql = Math.hypot(qx, qy, qz) || 1, qs = Math.pow(rnd(), 0.5) * rc / ql; qx *= qs; qy *= qs * (S.lens ? 0.45 : 0.75); qz *= qs;
        const px = t[0] + qx, py = t[1] + qy, pz = t[2] + qz; let ox = (px - ccx) / rx, oy = (py - cy) / ry, oz = (pz - ccz) / rx; const ol = Math.hypot(ox, oy, oz) || 1, dep = Math.min(1, ol); ox /= ol; oy /= ol; oz /= ol;
        const isF = flw && dep > 0.72 && oy > -0.2 && rnd() < S.flower * 2.2;
        if (isF) card(px + ox * 0.08, py + oy * 0.08, pz + oz * 0.08, ox, oy, oz, dep, 0.0, 0.35, 1.0, 8, size * 0.6, d.flowers || ['#e8799c', '#f3ecea', '#d6477a', '#f0a3b6'][(dec_h(x, z, 95) * 4) | 0]);
        else card(px, py, pz, ox, oy, oz, dep, S.out, S.rnd, S.up, S.cell, size * r(0.8, 1.15), null);
      }
    }
  }
  b.cast = 1; if (b !== fol_HC) levelGroup.add(fol_mesh(b, true));   // a tree planted after the district was built keeps its own mesh
}

/* ---------- hedges ---------- */
// core: the dark box inside and the flat leafy top. lv: the leaf cards on the faces the camera can see (south, east, west, top)
function fol_hedge(core, lv, d, cx, cy, cz, w, h, dp, gnd) {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = cz - dp / 2, z1 = cz + dp / 2, e = Math.min(0.045, w * 0.2, dp * 0.2), yt = y1 - 0.012;
  const rnd = mulberry32(fol_seed(d.x0 || cx, (d.z0 || cz) + (d.y1 || 0) * 3, 96)), r = (a, c) => a + rnd() * (c - a);
  const base = dec_c(d.leaf || '#4b7a40'), dark = dec_k(base, 0.52), mid = dec_k(base, 0.92), lite = dec_mix(dec_k(base, 1.25), '#9fbe58', 0.4), topC = dec_k(base, 1.05);
  core.cast = 1;
  // the core, tiled so the atlas cell keeps its scale
  const face = (O, U, V, n, c0, c1) => {
    const ul = Math.hypot(U[0], U[1], U[2]), vl = Math.hypot(V[0], V[1], V[2]), nu = Math.max(1, Math.round(ul / 0.55)), nv = Math.max(1, Math.round(vl / 0.55));
    for (let i = 0; i < nu; i++) for (let k = 0; k < nv; k++) {
      const P = (a, c) => [O[0] + U[0] * a + V[0] * c, O[1] + U[1] * a + V[1] * c, O[2] + U[2] * a + V[2] * c], a0 = i / nu, a1 = (i + 1) / nu, b0 = k / nv, b1 = (k + 1) / nv;
      const ca = dec_mix(c0, c1, b0), cb = dec_mix(c0, c1, b1);
      fol_quad(core, P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1), n, 13, ca, ca, cb, cb, (i + k) % 2);
    }
  };
  const xi0 = x0 + e, xi1 = x1 - e, zi0 = z0 + e, zi1 = z1 - e, lo = dec_k(dark, 0.7), H = yt - y0;
  face([xi0, y0, zi1], [xi1 - xi0, 0, 0], [0, H, 0], [0, 0, 1], lo, dark);
  face([xi1, y0, zi0], [xi0 - xi1, 0, 0], [0, H, 0], [0, 0, -1], lo, mid);
  face([xi1, y0, zi1], [0, 0, zi0 - zi1], [0, H, 0], [1, 0, 0], lo, dark);
  face([xi0, y0, zi0], [0, 0, zi1 - zi0], [0, H, 0], [-1, 0, 0], lo, dark);
  face([xi0, yt, zi1], [xi1 - xi0, 0, 0], [0, 0, zi0 - zi1], [0, 1, 0], topC, topC);
  if (!gnd) face([xi0, y0, zi0], [xi1 - xi0, 0, 0], [0, 0, zi1 - zi0], [0, -1, 0], lo, lo);
  // leaf cards. A face is spanned by U (across) and V (up the face or back across the top); N points out of it
  const area = w * h * 1 + dp * h * 2 + w * dp; let sp = 0.17; if (area / (sp * sp) > 900) sp = Math.sqrt(area / 900);
  const cards = (O, U, V, N, top) => {
    const ul = Math.hypot(U[0], U[1], U[2]), vl = Math.hypot(V[0], V[1], V[2]), nu = Math.max(1, Math.round(ul / sp)), nv = Math.max(1, Math.round(vl / sp));
    const ux = U[0] / ul, uy = U[1] / ul, uz = U[2] / ul, vx = V[0] / vl, vy = V[1] / vl, vz = V[2] / vl;
    for (let i = 0; i < nu; i++) for (let k = 0; k < nv; k++) {
      const sz = r(0.24, 0.32), a = Math.min(ul, Math.max(0, (i + r(0.1, 0.9)) / nu * ul)), c = Math.min(vl, Math.max(0, (k + r(0.1, 0.9)) / nv * vl));
      // the sprig lies on the face, pointing any way, tipped a little out of it
      const th = r(0, 6.283), du = Math.cos(th), dv = Math.sin(th);
      // keep the card inside the outline of the face (a few centimetres over at most)
      const hw = sz * 0.5, ea = Math.abs(dv) * hw, ec = Math.abs(du) * hw, oa = 0.05, ocHi = top ? 0.05 : 0.03, ocLo = top ? 0.05 : gnd ? 0 : 0.03;
      const aLo = -oa + ea - Math.min(0, du) * sz, aHi = ul + oa - ea - Math.max(0, du) * sz, cLo = -ocLo + ec - Math.min(0, dv) * sz, cHi = vl + ocHi - ec - Math.max(0, dv) * sz;
      const ca = aLo > aHi ? (aLo + aHi) / 2 : Math.min(aHi, Math.max(aLo, a - du * sz * 0.5)), cc = cLo > cHi ? (cLo + cHi) / 2 : Math.min(cHi, Math.max(cLo, c - dv * sz * 0.5));
      const lift = top ? r(0.0, 0.028) : r(0.01, 0.075), sink = top ? r(-0.004, 0.006) : r(-0.02, 0.02);
      const px = O[0] + ux * ca + vx * cc + N[0] * sink, py = O[1] + uy * ca + vy * cc + N[1] * sink, pz = O[2] + uz * ca + vz * cc + N[2] * sink;
      const tx = (ux * du + vx * dv) * sz + N[0] * lift, ty = (uy * du + vy * dv) * sz + N[1] * lift, tz = (uz * du + vz * dv) * sz + N[2] * lift;
      const ax = (-ux * dv + vx * du) * hw, ay = (-uy * dv + vy * du) * hw, az = (-uz * dv + vz * du) * hw;
      let nx = N[0] + (top ? 0 : r(-0.3, 0.3)), ny = N[1] + (top ? 0 : 0.35), nz = N[2] + (top ? 0 : r(-0.3, 0.3)); const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
      const q = Math.pow(rnd(), 1.3), ao = top ? 1 : 0.72 + 0.28 * Math.min(1, (py - y0) / Math.max(0.3, h * 0.8)), c0 = dec_k(dec_mix(mid, lite, q * 0.8), ao * r(0.9, 1.05)), c1 = dec_k(dec_mix(mid, lite, Math.min(1, q + 0.2)), ao * 1.06);
      fol_card(lv, px, py, pz, ax, ay, az, tx, ty, tz, 6, c0, c1, nx, ny, nz, 0, 0, top ? 0.003 : 0.007, fol_NOCAST, rnd() * 6.283);
    }
  };
  const f = 0.012;   // how far inside the collision face the leaves start
  cards([x0, y0, z1 - f], [w, 0, 0], [0, h - 0.01, 0], [0, 0, 1], false);
  cards([x1 - f, y0, z1], [0, 0, -dp], [0, h - 0.01, 0], [1, 0, 0], false);
  cards([x0 + f, y0, z0], [0, 0, dp], [0, h - 0.01, 0], [-1, 0, 0], false);
  cards([x0, y1 - 0.008, z1], [w, 0, 0], [0, 0, -dp], [0, 1, 0], true);
}
function foliageHedge(d, w, h, dp) {
  fol_check();
  const y1 = d.y1 === undefined ? h : d.y1, gnd = y1 - h <= 0.001;
  if (fol_open && d.x0 !== undefined && d.batch !== false && d.cast !== false && !(d.name && dec_dyn[d.name])) {
    fol_hedge(fol_HC, fol_HC, d, (d.x0 + d.x1) / 2, y1 - h / 2, (d.z0 + d.z1) / 2, w, h, dp, gnd);
    return new THREE.Object3D();
  }
  const b = fol_buf(); fol_hedge(b, b, d, 0, 0, 0, w, h, dp, gnd);
  return fol_mesh(b, d.cast !== false);
}

/* ---------- lawns ---------- */
const fol_LAWN = '#7d9a5a';
// a low tuft of grass at (x, z), leaning back so the camera (south, looking down) sees its blades
function fol_tuft(b, x, z, wd, len, rnd, c0, c1, cell) {
  const a = (rnd() - 0.5) * 1.1, tilt = 0.85 + rnd() * 0.35, fl = rnd() < 0.5 ? -1 : 1, hx = Math.cos(a) * wd / 2 * fl, hz = Math.sin(a) * wd / 2 * fl, ty = Math.cos(tilt) * len, th = Math.sin(tilt) * len;
  fol_card(b, x, 0.011, z, hx, 0, hz, hz / wd * 2 * th * fl, ty, -hx / wd * 2 * th * fl, cell === undefined ? 7 : cell, c0, c1, 0, 1, 0, 0, 0, 0.006, fol_NOCAST, rnd() * 6.283);
}
function foliageGrass(p) {
  fol_check();
  if (p.tufts === false) return;
  const B = L.bounds, x0 = Math.max(p.x0, B.x0 - 3) + 0.08, x1 = Math.min(p.x1, B.x1 + 3) - 0.08, z0 = Math.max(p.z0, B.z0 - 3) + 0.1, z1 = Math.min(p.z1, B.z1 + 3.5) - 0.06;
  if (x1 - x0 < 0.3 || z1 - z0 < 0.3) return;
  const area = (x1 - x0) * (z1 - z0), n = Math.round(Math.min(1500, area * 9)), rnd = mulberry32(fol_seed(p.x0, p.z0, 97)), base = dec_c(p.color || fol_LAWN);
  const over = (L.ground || []).slice((L.ground || []).indexOf(p) + 1).filter(q => q !== p && q.type !== 'grass' && q.x0 < x1 && q.x1 > x0 && q.z0 < z1 && q.z1 > z0);
  const blocks = [];
  for (const s of (L.solids || [])) if ((s.y0 || 0) < 0.25) blocks.push([s.x0 - 0.04, s.x1 + 0.04, s.z0 - 0.04, s.z1 + 0.04]);
  for (const s of (L.buildings || [])) blocks.push([s.x0, s.x1, s.z0, s.z1]);
  for (const q of over) blocks.push([q.x0 - 0.05, q.x1 + 0.05, q.z0 - 0.05, q.z1 + 0.05]);
  for (const q of (L.decor || [])) if (q.x !== undefined && q.kind !== 'chimney' && q.kind !== 'tree' && q.kind !== 'lamp') { const m = q.kind === 'fountain' ? 1.75 : q.kind === 'stall' ? 1.6 : q.kind === 'well' ? 1.0 : 0.7; blocks.push([q.x - m, q.x + m, q.z - m, q.z + m]); }
  for (let i = 0; i < n; i++) {
    const x = x0 + (x1 - x0) * rnd(), z = z0 + (z1 - z0) * rnd(), k = rnd(), q = rnd(); let ok = !inWater(x, z);
    for (let j = 0; ok && j < blocks.length; j++) { const o = blocks[j]; if (x > o[0] && x < o[1] && z > o[2] && z < o[3]) ok = false; }
    if (!ok) continue;
    if (k < 0.022) { const s = 0.075 + 0.04 * q; fol_card(fol_HC, x, 0.016, z, s / 2, 0, 0, 0, 0.004, -s, 9, [1, 1, 1], [1, 1, 1], 0, 1, 0, 0, 0, 0, fol_NOCAST, 0); continue; }   // a daisy
    const lush = k > 0.9, c0 = dec_k(base, 0.98 + 0.16 * q), c1 = dec_mix(dec_k(base, 1.3 + 0.2 * q), lush ? '#b4cc62' : '#d3da86', 0.25 + 0.3 * rnd());   // brighter than the lawn: the atlas darkens them
    fol_tuft(fol_HC, x, z, lush ? 0.3 : 0.2 + 0.08 * q, lush ? 0.2 : 0.11 + 0.06 * q, rnd, c0, c1);
  }
}

/* ---------- extras: weeds at the foot of walls, and climbers a level asks for ---------- */
function fol_creeper(bd) {
  const kind = bd.creeper === true ? 'ivy' : bd.creeper, W = bd.x1 - bd.x0, at = bd.creeperAt || [0.1, Math.min(1.6, W * 0.35)], top = Math.min(bd.h - 0.35, bd.creeperH || bd.h * 0.7), z = bd.z1 + 0.03;
  const rnd = mulberry32(fol_seed(bd.x0, bd.z1, 98)), r = (a, c) => a + rnd() * (c - a), xa = bd.x0 + at[0], xb = bd.x0 + at[1], wd = xb - xa; if (wd < 0.3 || top < 0.6) return;
  const stemC = dec_c(kind === 'wisteria' ? '#8a7c68' : '#6a5a48'), cell = kind === 'wisteria' ? 2 : 11, c0 = dec_c(kind === 'vine' ? '#5c8a34' : kind === 'wisteria' ? '#5a8a44' : '#2f5a30'), c1 = dec_c(kind === 'vine' ? '#a9b648' : kind === 'wisteria' ? '#9cba5c' : '#5f8a44');
  // how high the plant reaches at x: a ragged hump, tallest near the stem
  const xs = xa + wd * r(0.3, 0.6), reach = x => top * (0.55 + 0.45 * Math.cos((x - xs) / wd * 2.2)) * (0.85 + 0.15 * Math.sin(x * 9 + xs));
  fol_HC.cast = 1;
  for (let i = 0; i < 4; i++) { const ex = xa + wd * (i + 0.5) / 4, ey = reach(ex) * r(0.75, 0.95); fol_tube(fol_HC, [[xs + r(-0.04, 0.04), 0, z + 0.02, 0.032], [xs + (ex - xs) * 0.3 + r(-0.1, 0.1), ey * 0.4, z + 0.015, 0.024], [xs + (ex - xs) * 0.8 + r(-0.1, 0.1), ey * 0.75, z + 0.012, 0.016], [ex, ey, z + 0.01, 0.008]], 4, () => stemC, null, 0); }
  const n = Math.round(Math.min(700, wd * top * 60));
  for (let i = 0; i < n; i++) {
    const x = xa + wd * rnd(), y = 0.12 + (reach(x) - 0.12) * Math.pow(rnd(), 0.8), sz = r(0.2, 0.3), a = r(-2.6, 2.6), q = rnd(), hang = kind === 'wisteria' && rnd() < 0.2 && y > top * 0.35;
    if (x < bd.x0 + 0.04 || x > bd.x1 - 0.04) continue;
    if (hang) { const cl = dec_k(['#a58fd0', '#b9a3e0', '#8f7cc4'][(rnd() * 3) | 0], r(0.9, 1.1)), l = r(0.26, 0.4); fol_card(fol_HC, x, y, z + r(0.03, 0.07), 0.07, 0, 0, 0, -l, 0.015, 10, cl, dec_k(cl, 0.85), 0, 0.5, 0.86, 0, 0.004, 0.008, fol_NOCAST, rnd() * 6.283); continue; }
    const ao = 0.7 + 0.3 * q, ca = dec_k(dec_mix(c0, c1, q * 0.7), ao), cb = dec_k(dec_mix(c0, c1, Math.min(1, q + 0.25)), ao * 1.05);
    fol_card(fol_HC, x, y, z + r(0.0, 0.03), Math.cos(a) * sz / 2, Math.sin(a) * sz / 2, 0, -Math.sin(a) * sz, Math.cos(a) * sz, r(0.02, 0.07), cell, ca, cb, r(-0.2, 0.2), 0.4, 0.9, 0, 0, 0.006, fol_NOCAST, rnd() * 6.283);
  }
}
function foliageLevel() {
  fol_check();
  const B = L.bounds;
  for (const bd of (L.buildings || [])) {
    if (bd.creeper) fol_creeper(bd);
    if (L.weeds === false) continue;
    // weeds in the crack where a wall meets the paving, on the south face only (the one the camera sees), never at a door
    const z = bd.z1 + 0.035, rnd = mulberry32(fol_seed(bd.x0, bd.z1, 99)); if (z < B.z0 || z > B.z1 + 2) continue;
    for (let x = bd.x0 + 0.15; x < bd.x1 - 0.15; x += 0.3) {
      const k = rnd(), jx = rnd() * 0.25, q = rnd(); if (k > 0.3) continue;
      const wx = x + jx; if (wx < B.x0 - 1 || wx > B.x1 + 1 || !fol_free(wx, z + 0.05, 0.02) || !fol_free(wx, z + 0.3, 0.02)) continue;
      let door = false; for (const dr of (bd.doors || [])) if (Math.abs(wx - (bd.x0 + dr.x)) < (dr.w || 1) / 2 + 0.25) door = true; if (door) continue;
      const c0 = dec_k('#5d7a45', 0.7 + 0.3 * q), c1 = dec_mix('#7f9a50', '#a8b060', q);
      if (k < 0.1) fol_tuft(fol_HC, wx, z + 0.02, 0.2 + 0.08 * q, 0.14 + 0.07 * q, rnd, c0, c1, 15); else fol_tuft(fol_HC, wx, z + 0.01, 0.16 + 0.08 * q, 0.09 + 0.06 * q, rnd, c0, c1);
    }
  }
  // the district's static hedges, grass, weeds and climbers become one mesh
  if (fol_HC.nv) levelGroup.add(fol_mesh(fol_HC, !!fol_HC.cast));
  fol_HC = fol_buf(); fol_open = false;
}
function foliageFrame(dt) { fol_time.value = T; }
