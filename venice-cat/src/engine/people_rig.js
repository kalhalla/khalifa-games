/* PART: people_rig. What people, dogs and pigeons are MADE of: meshes hung on a fixed set of joints.
   The joint layout below is a CONTRACT with the life part (people_life.js), which animates these joints.
   Do not rename, re-parent, move or re-orient the joints. Change what hangs on them.

   HOW IT DRAWS. Each character is ONE skinned mesh (one draw call, plus one in the shadow pass). Every vertex is tied
   rigidly to exactly one joint, so the joints behave exactly as if a separate mesh hung on each. Colour is per vertex,
   through one shared material (rig_mat). The tool in a person's hand is a second, ordinary mesh so it can be hidden.
   Set rig_SKIN to false to fall back to one plain mesh per joint (same look, about ten times the draw calls).
   Geometry is built once per distinct `look` and cached.

   LOOK OPTIONS FOR PEOPLE (all optional).
   The original ones:
     shirt '#hex'      upper body. With a bicorne it is the colour of the long coat.
     apron '#hex'      the apron (bib and front panel) for shopkeepers; the skirt when skirt:true; the waistcoat and
                       breeches under a coat; the trousers when bib:false or for a gondolier.
     skin, hair        colours. Left out, they vary a little from person to person (fixed by the look, never random per frame).
     hat               'cap' (default) | 'straw' | 'chef' | 'bicorne' | 'scarf' | 'hair' | 'veil' | 'none'
     hatColor          colour of the hat, scarf or veil
     tash true         moustache
     skirt true        long skirt in the apron colour; the legs still swing underneath
     mask '#hex'       carnival mask on the face
     bib false         no apron
     tool              'broom' (default) | 'pan' | 'baguette' | 'oar' | 'brush' (a feather duster) | 'none'
     scale             overall size. Left out, it follows the build (0.9 to 1.04).
     trousers '#hex'
   Added by this part:
     build             'slim' | 'medium' | 'stout'. Default: stout for cooks and moustachioed shopkeepers, slim for coats and children, otherwise varied.
     age               'child' | 'adult' | 'old'. Default: child when scale < 0.8, old when the hair colour is grey or white.
                       Children get a bigger head and bare shins; old people get grey brows, and old women a shawl and a smaller frame.
     hairStyle         'short' | 'bun' | 'long' | 'balding' | 'bald'. Default: bun with a skirt, balding for old men, else short.
     beard true        a beard in the hair colour
     stripes           true or '#hex': striped jersey and sleeves. Default: on for a gondolier (straw hat with an oar).
     sash '#hex'       waist sash colour for a striped jersey (default red)
     ribbon '#hex'     straw hat ribbon (default red, navy on a red hat)
     coat              true/false: long coat with tails, waistcoat, breeches, stockings, buckled shoes. Default: on with a bicorne.
     cloak             true or '#hex': a cape from the shoulders. Default: on for bicorne plus mask (carnival).
     ruff              true/false: white pleated collar. Default: on with a mask unless veiled.
     maskStyle         'half' | 'full' | 'beak'. Default: full for a white mask, otherwise half.
     dress '#hex'      a one-colour dress (bodice and skirt); implies skirt and no apron
     shawl             true or '#hex': shoulder shawl. Default: on for old women.
     sleeves           'rolled' | 'long'. Default: rolled for men in aprons.
   LOOK OPTIONS FOR DOGS: color (as before), patch '#hex' (eye and saddle patch), collar '#hex', ears 'flop' | 'up'. */

// Human joint layout, in metres at scale 1. Everything faces +z. Limbs hang along -y from their pivot.
const HUMAN = { hip: 0.86, shoulder: 1.36, shoulderX: 0.3, head: 1.62, upperArm: 0.28, foreArm: 0.28, legX: 0.13, thigh: 0.43, shin: 0.43 };

/* ---------------- rig helpers (everything here is prefixed rig_) ---------------- */
const rig_SKIN = true;
const rig_mat = shared(M('#ffffff', { vertexColors: true, side: THREE.DoubleSide, flatShading: false }));
// v0.8: on a landscape (desktop) screen every round part is built with about twice the facets. Everywhere, surfaces are shaded smooth
// across edges gentler than rig_CREASE, so a sleeve or a skirt is round and a box or a hat brim keeps its hard edge.
const rig_CREASE = Math.cos(52 * Math.PI / 180);
function rig_smooth(p) {
  const n = p.length / 9, fn = new Float32Array(n * 3), map = new Map(), at = new Int32Array(n * 3), groups = [], out = new Float32Array(p.length);
  for (let f = 0; f < n; f++) {
    const o = f * 9, ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2];
    fn[f * 3] = ay * bz - az * by; fn[f * 3 + 1] = az * bx - ax * bz; fn[f * 3 + 2] = ax * by - ay * bx;      // length = twice the area, so big faces weigh more
    for (let k = 0; k < 3; k++) { const key = Math.round(p[o + k * 3] * 2000) + '_' + Math.round(p[o + k * 3 + 1] * 2000) + '_' + Math.round(p[o + k * 3 + 2] * 2000); let g = map.get(key); if (g === undefined) { g = groups.length; groups.push([]); map.set(key, g); } groups[g].push(f); at[f * 3 + k] = g; }
  }
  for (let f = 0; f < n; f++) {
    const nx = fn[f * 3], ny = fn[f * 3 + 1], nz = fn[f * 3 + 2], nl = Math.hypot(nx, ny, nz) || 1;
    for (let k = 0; k < 3; k++) {
      let sx = 0, sy = 0, sz = 0; const l = groups[at[f * 3 + k]];
      if (l.length > 24) { sx = nx; sy = ny; sz = nz; }      // a pole or a busy corner: leave it faceted
      else for (let i = 0; i < l.length; i++) { const g = l[i], gx = fn[g * 3], gy = fn[g * 3 + 1], gz = fn[g * 3 + 2], gl = Math.hypot(gx, gy, gz) || 1; if ((nx * gx + ny * gy + nz * gz) / (nl * gl) >= rig_CREASE) { sx += gx; sy += gy; sz += gz; } }
      const sl = Math.hypot(sx, sy, sz) || 1; out[f * 9 + k * 3] = sx / sl; out[f * 9 + k * 3 + 1] = sy / sl; out[f * 9 + k * 3 + 2] = sz / sl;
    }
  }
  return out;
}
const rig_cache = {}, rig_colCache = {};
const rig_m4 = new THREE.Matrix4(), rig_e = new THREE.Euler(), rig_q = new THREE.Quaternion(), rig_v = new THREE.Vector3(), rig_s = new THREE.Vector3();
function rig_c(c) { return c.isColor ? c : (rig_colCache[c] || (rig_colCache[c] = new THREE.Color(c))); }
function rig_mix(a, b, t) { return rig_c(a).clone().lerp(rig_c(b), t); }
function rig_shade(a, t) { return t < 0 ? rig_mix(a, '#000000', -t) : rig_mix(a, '#ffffff', t); }
function rig_hsl(a) { return rig_c(a).getHSL({}, THREE.SRGBColorSpace); }
function rig_isGrey(a) { if (!a) return false; const h = rig_hsl(a); return h.s < 0.22 && h.l > 0.6; }
function rig_hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
// place a geometry: scale, then turn, then move
function rig_tf(g, px = 0, py = 0, pz = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) { rig_m4.compose(rig_v.set(px, py, pz), rig_q.setFromEuler(rig_e.set(rx, ry, rz)), rig_s.set(sx, sy, sz)); return g.applyMatrix4(rig_m4); }
function rig_ico(detail, sx, sy, sz, px, py, pz, rx, ry, rz) { return rig_tf(new THREE.IcosahedronGeometry(1, rig_HI ? Math.min(2, detail + 1) : detail), px, py, pz, sx, sy, sz, rx, ry, rz); }
function rig_box(w, h, d, px, py, pz, rx, ry, rz) { return rig_tf(new THREE.BoxGeometry(w, h, d), px, py, pz, 1, 1, 1, rx, ry, rz); }
// a limb segment: top at y = 0, hanging to y = -len
function rig_tube(r0, r1, len, seg = 6, hseg = 1, open = false) { if (rig_HI) seg = Math.round(seg * 1.67); return new THREE.CylinderGeometry(r0, r1, len, seg, hseg, open).translate(0, -len / 2, 0); }
// surface of revolution from [[radius, y], ...]; zs flattens it front to back; phi 0 is the front (+z)
function rig_lathe(pts, seg = 8, zs = 1, phi0 = 0, phiLen = Math.PI * 2) { if (rig_HI) seg = seg * 2; return new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(0, p[0]), p[1])), seg, phi0, phiLen).scale(1, 1, zs); }
function rig_rAt(prof, y) { for (let i = 1; i < prof.length; i++) { const a = prof[i - 1], b = prof[i]; if (y <= b[1] && b[1] > a[1]) return a[0] + (b[0] - a[0]) * clamp((y - a[1]) / (b[1] - a[1]), 0, 1); } return prof[prof.length - 1][0]; }
// add a ring at every multiple of `step` so that colour bands (stripes) fall on ring edges
function rig_bands(prof, step) { const out = [prof[0]]; for (let i = 1; i < prof.length; i++) { const a = prof[i - 1], b = prof[i]; for (let k = Math.floor(a[1] / step) + 1; k * step < b[1] - 1e-6; k++) { const t = (k * step - a[1]) / (b[1] - a[1]); if (t > 1e-6) out.push([a[0] + (b[0] - a[0]) * t, k * step]); } out.push(b); } return out; }
function rig_hug(prof, ys, off) { return ys.map(y => [rig_rAt(prof, y) + off, y]); }
// a pleated ring (ruff, feather fan)
function rig_pleats(r0, r1, n, amp) { const p = []; for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, y0 = i % 2 ? amp : -amp, y1 = -y0; p.push(Math.sin(a0) * r0, 0, Math.cos(a0) * r0, Math.sin(a0) * r1, y0, Math.cos(a0) * r1, Math.sin(a1) * r1, y1, Math.cos(a1) * r1, Math.sin(a0) * r0, 0, Math.cos(a0) * r0, Math.sin(a1) * r1, y1, Math.cos(a1) * r1, Math.sin(a1) * r0, 0, Math.cos(a1) * r0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g; }
// a flat outline [[x, y], ...] given thickness d along z (centred)
function rig_slab(pts, d) { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -d / 2); }

// Collects coloured pieces, each tied to one joint, then merges them.
//   add(joint index, geometry, colour or (x, y, z) => colour, inRootSpace)   geometry is in the joint's own space unless inRootSpace
function rig_builder(root, joints) {
  root.updateMatrixWorld(true);
  const mats = joints.map(j => j.matrixWorld.clone()), parts = [];
  return {
    add(j, geo, col, world) { parts.push({ j, geo, col, world }); return this; },
    // one geometry with skinIndex/skinWeight (root space), or one geometry per joint (joint space) when not skinned
    merge(skinned) {
      const per = joints.map(() => ({ p: [], c: [] })), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
      for (const part of parts) {
        const g = part.geo.index ? part.geo.toNonIndexed() : part.geo, P = g.attributes.position, o = per[part.j], m = mats[part.j], fn = typeof part.col === 'function';
        let col = fn ? null : rig_c(part.col);
        for (let i = 0; i < P.count; i += 3) {
          a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2);
          if (n.subVectors(b, a).cross(rig_v.subVectors(c, a)).lengthSq() < 1e-12) continue;   // drop collapsed triangles (lathe poles)
          if (fn) col = rig_c(part.col((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3));
          if (!part.world) { a.applyMatrix4(m); b.applyMatrix4(m); c.applyMatrix4(m); }
          o.p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); o.c.push(col.r, col.g, col.b, col.r, col.g, col.b, col.r, col.g, col.b);
        }
        if (g !== part.geo) g.dispose(); part.geo.dispose();
      }
      const finish = (p, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(rig_smooth(p), 3)); return g; };
      if (!skinned) return per.map((o, j) => o.p.length ? finish(o.p, o.c).applyMatrix4(rig_m4.copy(mats[j]).invert()) : null);
      const p = [], cc = [], si = [], sw = [];
      per.forEach((o, j) => { for (let i = 0; i < o.p.length; i++) { p.push(o.p[i]); cc.push(o.c[i]); } for (let i = 0; i < o.p.length / 3; i++) { si.push(j, 0, 0, 0); sw.push(1, 0, 0, 0); } });
      const g = finish(p, cc); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
      return g;
    }
  };
}
// Hang the merged geometry on the joints. root must still be unparented and unscaled, with the joints at rest.
function rig_attach(root, joints, geo, cx, cy, cz, radius) {
  if (Array.isArray(geo)) { geo.forEach((g, j) => { if (g) { const m = new THREE.Mesh(g, rig_mat); m.castShadow = true; joints[j].add(m); } }); return; }
  root.updateMatrixWorld(true);
  const mesh = new THREE.SkinnedMesh(geo, rig_mat), sk = new THREE.Skeleton(joints);
  mesh.castShadow = true; root.add(mesh); mesh.bind(sk, new THREE.Matrix4());
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), radius);   // generous and fixed: culling never pops a posed limb
  mesh.boundingBox = new THREE.Box3().setFromCenterAndSize(mesh.boundingSphere.center, rig_v.setScalar(radius * 2).clone());
  const free = () => { sk.dispose(); geo.removeEventListener('dispose', free); };   // the engine disposes geometry when a district unloads
  geo.addEventListener('dispose', free);
}

/* ---------------- people ---------------- */
const rig_J = { hips: 0, torso: 1, head: 2, armL: 3, armR: 4, foreL: 5, foreR: 6, legL: 7, legR: 8, shinL: 9, shinR: 10 };
function rig_toolGeo(kind, B) {
  const wood = '#b58a55';
  if (kind === 'broom') {
    B.add(0, rig_tf(rig_tube(0.022, 0.024, 1.28, 5), 0, 0.2, 0), wood);
    B.add(0, rig_tf(rig_tube(0.05, 0.075, 0.07, 6), 0, -1.04, 0, 1, 1, 0.6), '#8a4a2e');
    B.add(0, rig_lathe(rig_bands([[0, -1.37], [0.17, -1.37], [0.17, -1.34], [0.075, -1.1], [0, -1.1]], 0.09), 7, 0.42), (x, y) => Math.floor(y / 0.09) % 2 ? '#d9b04e' : '#c99a3c');
  } else if (kind === 'pan') {
    B.add(0, rig_tf(rig_tube(0.02, 0.026, 0.44, 5), 0, 0.08, 0), '#2e2e34');
    B.add(0, rig_tf(rig_lathe([[0, 0], [0.17, 0], [0.215, 0.055], [0.2, 0.055], [0.165, 0.014], [0, 0.014]], 10), 0, -0.56, -0.02, 1, 1, 1, Math.PI / 2), '#3a3a40');
    B.add(0, rig_ico(0, 0.09, 0.075, 0.012, 0.01, -0.57, 0.0), '#f6f3ec'); B.add(0, rig_ico(0, 0.035, 0.035, 0.016, 0.0, -0.575, 0.008), '#e8a92e');
  } else if (kind === 'baguette') {
    B.add(0, rig_lathe([[0, -0.56], [0.04, -0.53], [0.062, -0.4], [0.064, 0.02], [0.045, 0.14], [0, 0.17]], 6), '#d9a860');
    for (let i = 0; i < 4; i++) B.add(0, rig_box(0.085, 0.022, 0.02, 0, -0.42 + i * 0.13, 0.056, 0, 0, 0.6), '#f3e0b0');
  } else if (kind === 'oar') {
    B.add(0, rig_tf(rig_tube(0.024, 0.026, 1.75, 5), 0, 0.33, 0), wood);
    B.add(0, rig_lathe(rig_bands([[0, -1.97], [0.05, -1.96], [0.085, -1.86], [0.075, -1.5], [0.03, -1.2], [0, -1.2]], 0.08), 6, 0.2), (x, y) => y < -1.84 ? '#c2452f' : y < -1.76 ? '#f4efe6' : wood);
  } else if (kind === 'brush') {
    B.add(0, rig_tf(rig_tube(0.018, 0.02, 1.08, 5), 0, 0.19, 0), '#6b4a2c');
    B.add(0, rig_tf(rig_tube(0.03, 0.035, 0.05, 6), 0, -0.86, 0), '#d9b24a');
    for (let i = 0; i < 4; i++) B.add(0, rig_tf(new THREE.ConeGeometry(0.115 - i * 0.012, 0.2, 6, 1, true), 0, -0.99 - i * 0.075, 0, 1, 1, 1, 0, i * 0.52, 0), i % 2 ? '#e0703f' : '#c2452f');
    B.add(0, rig_ico(0, 0.05, 0.06, 0.05, 0, -1.3, 0), '#e0703f');
  }
}
function rig_humanGeo(look, key, root, joints) {
  const H = HUMAN, J = rig_J, B = rig_builder(root, joints), h = rig_hash(key), pick = (arr, salt) => arr[(h >>> salt) % arr.length];
  const hat = look.hat || 'cap', toolKind = look.tool || 'broom';
  const kid = look.age === 'child' || (look.age === undefined && (look.scale || 1) < 0.8);
  const fem = !!(look.skirt || look.dress);
  const old = !kid && (look.age === 'old' || (look.age === undefined && rig_isGrey(look.hair)));
  const gond = look.stripes !== undefined ? !!look.stripes : (hat === 'straw' && toolKind === 'oar');
  const sameCol = !!look.shirt && !!look.apron && look.shirt.toLowerCase() === look.apron.toLowerCase();
  const gent = !fem && (look.coat !== undefined ? !!look.coat : (hat === 'bicorne' || sameCol));              // livery: long coat, waistcoat, breeches
  const masked = !!look.mask, veiled = hat === 'veil';
  const fancy = fem && (masked || veiled);                                   // a lady in a gown rather than a market woman
  const apronOn = (masked ? look.bib === true : look.bib !== false) && !gent && !gond && !look.dress && !fancy;
  const vested = masked && !apronOn && !gent && !gond && !fem;                // a reveller: waistcoat in the apron colour
  const build = look.build || (kid ? 'slim' : hat === 'chef' ? 'stout' : gent ? 'slim' : (look.tash && apronOn && !fem) ? 'stout' : pick(['medium', 'slim', 'stout', 'medium'], 5));
  const G = { slim: 0.88, stout: 1.2 }[build] || 1, A = { slim: 0.9, stout: 1.1 }[build] || 1;
  const scale = look.scale || (old && fem ? 0.9 : build === 'slim' ? 1.04 : build === 'stout' ? 0.97 : 1);
  // colours
  const shirt = look.dress || look.shirt || '#3d6f9a', apron = look.apron || '#f2eee4';
  const skin = look.skin || pick(['#e0aa88', '#d9a07e', '#e6b393', '#cf9470'], 7);
  const hair = look.hair || pick(['#3a2c24', '#2b211c', '#5a3b22', '#4a3020', '#6b4a2c'], 3);
  const trousers = look.trousers || ((gond || vested || look.bib === false) && look.apron ? look.apron : gent ? (look.bib !== false ? apron : rig_shade(shirt, 0.08)) : pick(['#4a4038', '#3f4450', '#54463a', '#4a4038'], 9));
  const gold = '#d9b24a', white = '#f4efe6', shoe = gent ? '#1f1c1c' : pick(['#2a2420', '#3a2a20', '#2a2420'], 11);
  const stripeCol = typeof look.stripes === 'string' ? look.stripes : rig_hsl(shirt).l > 0.6 ? '#34507a' : white;
  const shirtFn = gond ? ((x, y) => Math.floor((y + 2.1) / 0.07 + 0.001) % 2 ? stripeCol : shirt) : shirt;
  const sleeveFn = gond ? ((x, y) => Math.floor((y + 2.1) / 0.07 + 0.001) % 2 ? shirt : stripeCol) : shirt;
  const hatCol = look.hatColor;

  /* --- torso --- */
  const zs = build === 'stout' ? 0.92 : 0.76;
  const waist = (fem ? 0.185 : 0.205) * G, belly = build === 'stout' ? 0.3 : (fem ? 0.2 : 0.222) * G;
  let prof = [[0, -0.09], [waist * 0.9, -0.09], [waist, 0], [belly, 0.15], [0.248, 0.36], [0.25, 0.45], [0.2, 0.515], [0.09, 0.56], [0, 0.56]];
  if (gond) prof = rig_bands(prof, 0.07);
  B.add(J.torso, rig_lathe(prof, 8, zs), shirtFn);
  B.add(J.torso, rig_tf(rig_tube(0.072, 0.078, 0.1, 6), 0, 0.62, 0), skin);
  const ruff = look.ruff !== undefined ? !!look.ruff : (masked && !veiled);
  const front = y => rig_rAt(prof, y) * zs;                                   // z of the chest surface on the centre line
  if (apronOn) {
    const ac = apron, tie = rig_shade(apron, -0.14);
    B.add(J.torso, rig_lathe(rig_hug(prof, [0.19, 0.3, 0.4], 0.02), 3, zs, -0.6, 1.2), ac);                       // bib
    for (const s of [-1, 1]) B.add(J.torso, rig_lathe(rig_hug(prof, [0.4, 0.46, 0.52, 0.565], 0.014), 1, zs, s > 0 ? 0.36 : -0.6, 0.24), tie);   // straps
    if (!fem) B.add(J.torso, rig_lathe(rig_hug(prof, [-0.02, 0.1, 0.19], 0.02), 5, zs, -1.25, 2.5), ac);     // front panel above the waist
    B.add(J.torso, rig_lathe(rig_hug(prof, [0.0, 0.04], 0.024), 8, zs), tie);                                     // ties
    for (const s of [-1, 1]) B.add(J.torso, rig_ico(0, 0.06, 0.035, 0.025, s * 0.055, 0.025, -(waist * zs + 0.04), 0, 0, s * 0.4), tie);
  } else if (gent) {
    const vest = look.bib !== false ? apron : rig_shade(shirt, 0.14);
    B.add(J.torso, rig_lathe(rig_hug(prof, [-0.085, 0, 0.15, 0.3, 0.43], 0.012), 3, zs, -0.52, 1.04), vest);
    for (let i = 0; i < 3; i++) B.add(J.torso, rig_ico(0, 0.02, 0.02, 0.015, 0, 0.06 + i * 0.12, front(0.06 + i * 0.12) + 0.018), gold);
    if (!ruff) { B.add(J.torso, rig_ico(0, 0.06, 0.045, 0.03, 0, 0.49, front(0.49) + 0.008), white); B.add(J.torso, rig_ico(0, 0.045, 0.05, 0.028, 0, 0.43, front(0.43) + 0.01), white); }   // jabot
    if (!masked) for (const s of [-1, 1]) B.add(J.torso, rig_ico(0, 0.095, 0.03, 0.095, s * 0.275, 0.5, 0), gold);   // epaulettes
  } else if (gond) {
    B.add(J.torso, rig_lathe(rig_hug(prof, [-0.04, 0.0, 0.05], 0.022), 8, zs), look.sash || '#c2452f');
    B.add(J.torso, rig_ico(0, 0.07, 0.045, 0.04, 0, 0.5, front(0.5) + 0.01), look.sash || '#c2452f');             // neckerchief
  } else if (fancy) {
    B.add(J.torso, rig_lathe(rig_hug(prof, [-0.085, 0.1, 0.3, 0.42], 0.012), 2, zs, -0.3, 0.6), look.dress ? rig_shade(shirt, 0.2) : apron);   // stomacher
    B.add(J.torso, rig_lathe(rig_hug(prof, [0.4, 0.44], 0.02), 8, zs), gold);                                     // neckline
  } else if (vested) {
    B.add(J.torso, rig_lathe(rig_hug(prof, [-0.085, 0, 0.15, 0.3, 0.4], 0.014), 6, zs, -1.35, 2.7), apron);
    for (let i = 0; i < 3; i++) B.add(J.torso, rig_ico(0, 0.02, 0.02, 0.015, 0, 0.05 + i * 0.11, front(0.05 + i * 0.11) + 0.02), gold);
  } else if (!fem) {
    const dk = rig_shade(trousers, -0.35);
    for (const s of [-1, 1]) { B.add(J.torso, rig_lathe(rig_hug(prof, [-0.02, 0.15, 0.36, 0.46, 0.53], 0.012), 1, zs, s > 0 ? 0.42 : -0.62, 0.2), dk); B.add(J.torso, rig_lathe(rig_hug(prof, [-0.02, 0.15, 0.36, 0.46, 0.53], 0.012), 1, zs, Math.PI + (s > 0 ? 0.42 : -0.62), 0.2), dk); }   // braces
    B.add(J.torso, rig_lathe(rig_hug(prof, [-0.03, 0.02], 0.016), 8, zs), dk);                                    // belt
    B.add(J.torso, rig_box(0.07, 0.055, 0.02, 0, -0.005, front(0) + 0.02), gold);
  } else {
    B.add(J.torso, rig_lathe(rig_hug(prof, [-0.02, 0.04], 0.02), 8, zs), rig_shade(shirt, -0.25));               // sash on a plain dress
  }
  const cloak = look.cloak !== undefined ? look.cloak : (masked && hat === 'bicorne');
  if (cloak) {
    const cc = typeof cloak === 'string' ? cloak : (hatCol || '#22222a');
    B.add(J.torso, rig_lathe([[0.12, 0.57], [0.33, 0.51], [0.4, 0.38], [0.43, -0.1], [0.46, -0.48], [0.47, -0.56]], 9, 0.8, 0.85, Math.PI * 2 - 1.7), (x, y) => y < -0.48 ? rig_shade(cc, 0.16) : cc);
    B.add(J.torso, rig_lathe([[0.1, 0.6], [0.2, 0.57], [0.24, 0.5]], 8, 0.85), rig_shade(cc, 0.1));
  }
  const shawl = look.shawl !== undefined ? look.shawl : (old && fem && !veiled);
  if (veiled || shawl) {
    const sc = veiled ? (hatCol || '#22222a') : typeof shawl === 'string' ? shawl : rig_shade(shirt, -0.3);
    B.add(J.torso, rig_lathe([[0.1, 0.575], [0.31, 0.51], [0.385, 0.38], [0.392, 0.3], [0.4, 0.24]], 8, 0.8), (x, y) => y < 0.3 ? rig_shade(sc, 0.18) : sc);
  }
  if (ruff) B.add(J.torso, rig_tf(rig_pleats(0.08, 0.27, 14, 0.035), 0, 0.575, 0, 1, 1, 0.9), white);

  /* --- hips --- */
  if (fem) {
    const sk = look.dress || apron, hem = fancy ? 0.5 : 0.42, len = kid ? -0.52 : -0.77, trim = fancy ? gold : rig_shade(sk, -0.18);
    B.add(J.hips, rig_lathe([[waist + 0.012, 0.06], [0.25 * G + 0.02, -0.08], [hem * 0.82, len * 0.55], [hem, len + 0.07], [hem + 0.012, len]], 10, 0.95), (x, y) => y < len + 0.07 ? trim : sk);
    if (apronOn) { const hi = rig_hsl(sk).l > 0.7; B.add(J.hips, rig_lathe([[waist + 0.03, 0.03], [0.25 * G + 0.04, -0.08], [hem * 0.82 + 0.02, len * 0.55], [hem * 0.9 + 0.02, len * 0.8]], 4, 0.95, -0.75, 1.5), hi ? rig_shade(sk, -0.1) : rig_shade(sk, 0.42)); }
  } else {
    B.add(J.hips, rig_lathe([[0, -0.17], [0.14 * G, -0.17], [0.215 * G, -0.1], [waist * 1.02, 0], [waist, 0.05], [0, 0.05]], 8, zs), trousers);
    if (apronOn) B.add(J.hips, rig_lathe([[waist + 0.03, 0.02], [0.245 * G + 0.02, -0.12], [0.27 * G + 0.03, -0.37]], 5, 0.86, -1.25, 2.5), (x, y) => y < -0.33 ? rig_shade(apron, -0.1) : apron);
    if (gent) B.add(J.hips, rig_lathe([[waist + 0.03, 0.05], [0.255 * G, -0.1], [0.3 * G, -0.52]], 8, 0.86, 0.8, Math.PI * 2 - 1.6), (x, y) => y < -0.45 ? rig_shade(shirt, -0.2) : rig_shade(shirt, -0.06));
    if (gond) B.add(J.hips, rig_box(0.075, 0.24, 0.025, -(waist + 0.02), -0.1, 0.06, 0, 0, -0.12), look.sash || '#c2452f');
  }

  /* --- head --- */
  const hs = kid ? 1.14 : 1, HD = (g, col) => B.add(J.head, g.scale(hs, hs, hs), col);
  const browCol = old ? '#d8d4cc' : rig_shade(hair, -0.2), full = masked && (look.maskStyle ? look.maskStyle === 'full' : (rig_hsl(look.mask).l > 0.85));
  HD(rig_tf(new THREE.SphereGeometry(1, 10, 8), 0, 0, 0, 0.2, 0.215, 0.205, 0, Math.PI / 10), skin);
  for (const s of [-1, 1]) HD(rig_ico(0, 0.03, 0.045, 0.03, s * 0.2, -0.005, -0.01), rig_shade(skin, -0.06));     // ears
  if (!masked) {
    for (const s of [-1, 1]) {
      HD(rig_tf(new THREE.SphereGeometry(1, 6, 4), s * 0.078, 0.012, 0.186, 0.024, 0.033, 0.014), '#2a2220');                                  // eyes
      HD(rig_box(old ? 0.08 : 0.07, old ? 0.022 : 0.016, 0.02, s * 0.08, 0.078, 0.188, 0, 0, s * -0.14), browCol);
      HD(rig_ico(0, 0.036, 0.028, 0.012, s * 0.125, -0.05, 0.152), rig_mix(skin, '#d9604a', 0.3));              // cheeks
    }
    HD(rig_ico(0, 0.036, 0.042, 0.05, 0, -0.025, 0.2), rig_mix(skin, '#c9604a', 0.22));                         // nose
    if (!look.tash) HD(rig_box(0.062, 0.014, 0.02, 0, -0.108, 0.172), '#8a4a3a');
  }
  if (look.tash && !full) for (const s of [-1, 1]) HD(rig_ico(0, 0.075, 0.03, 0.035, s * 0.058, -0.082, 0.19, 0, 0, s * -0.38), old ? '#d8d4cc' : hair);
  if (look.beard) HD(rig_ico(1, 0.14, 0.11, 0.1, 0, -0.14, 0.09), old ? '#d8d4cc' : hair);
  if (masked) {
    const mc = look.mask, style = look.maskStyle || (full ? 'full' : 'half'), t0 = full ? 0.95 : 1.1, t1 = full ? 2.62 : 1.86;
    HD(rig_tf(new THREE.SphereGeometry(1, 8, full ? 5 : 3, Math.PI / 2 - 1.1, 2.2, t0, t1 - t0), 0, 0, 0, 0.212, 0.228, 0.219), mc);
    for (const s of [-1, 1]) HD(rig_ico(0, 0.03, 0.024, 0.012, s * 0.078, 0.02, 0.202, 0, 0, s * 0.25), '#1c1818');
    HD(rig_tf(new THREE.ConeGeometry(0.045, style === 'beak' ? 0.3 : 0.1, 5), 0, style === 'beak' ? -0.06 : -0.03, style === 'beak' ? 0.33 : 0.235, 1, 1, 1, Math.PI / 2 + (style === 'beak' ? 0.25 : 0)), rig_shade(mc, -0.08));
    if (full) HD(rig_box(0.05, 0.012, 0.02, 0, -0.11, 0.2), rig_shade(mc, -0.3));
    else { HD(rig_ico(0, 0.022, 0.03, 0.012, 0, 0.115, 0.2), gold); HD(rig_box(0.062, 0.014, 0.02, 0, -0.108, 0.172), '#8a4a3a'); }
  }
  // hair
  const hairStyle = look.hairStyle || (fem ? (kid ? 'long' : 'bun') : (old && hat !== 'chef') ? 'balding' : 'short');
  const covered = hat === 'scarf' || veiled;
  if (hairStyle !== 'bald' && !covered) {
    if (hairStyle === 'balding') { HD(rig_ico(1, 0.214, 0.12, 0.2, 0, -0.01, -0.07), hair); for (const s of [-1, 1]) HD(rig_ico(0, 0.05, 0.075, 0.09, s * 0.185, 0.035, -0.045), hair); }
    else HD(rig_ico(1, 0.213, 0.185, 0.225, 0, 0.07, -0.045), hair);
    if (hairStyle === 'bun') HD(rig_ico(1, 0.085, 0.085, 0.085, 0, hat === 'hair' || hat === 'none' ? 0.13 : -0.02, -0.225), hair);
    if (hairStyle === 'long') HD(rig_ico(1, 0.2, 0.2, 0.1, 0, -0.1, -0.15), hair);
    if (kid && !fem && (hat === 'hair' || hat === 'none')) HD(rig_ico(0, 0.06, 0.05, 0.07, 0.04, 0.24, 0.06, 0.4, 0, 0.3), hair);   // tuft
  }
  // hats
  if (hat === 'cap') {
    const cc = hatCol || look.hair || pick(['#3a2c24', '#3f4450', '#54463a', '#2c3e50'], 13);
    HD(rig_tf(rig_lathe([[0.228, 0.085], [0.24, 0.125], [0.2, 0.195], [0.1, 0.228], [0, 0.232]], 8), 0, 0.005, 0.01, 1, 1, 1.1, -0.06), cc);
    HD(rig_tf(new THREE.CylinderGeometry(0.17, 0.17, 0.022, 8, 1, false, -Math.PI / 2, Math.PI), 0, 0.115, 0.11, 1, 1, 0.95, 0.1), rig_shade(cc, -0.22));
    HD(rig_ico(0, 0.028, 0.02, 0.028, 0, 0.235, -0.005), rig_shade(cc, -0.22));
  } else if (hat === 'straw') {
    const sc = hatCol || '#e8d08a'; let rb = look.ribbon || '#c2452f';
    if (!look.ribbon) { const a = rig_c(sc), b = rig_c(rb); if (Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) < 0.35) rb = '#2c3e50'; }
    const tilt = g => rig_tf(g, 0, 0.02, -0.02, 1, 1, 1, -0.2);
    HD(tilt(rig_lathe([[0.2, 0.155], [0.335, 0.125], [0.34, 0.11], [0.2, 0.135]], 10)), (x, y, z) => Math.hypot(x, z) > 0.3 ? rig_shade(sc, -0.12) : sc);
    HD(tilt(rig_lathe([[0.2, 0.14], [0.195, 0.265], [0.165, 0.285], [0, 0.285]], 8)), sc);
    HD(tilt(rig_lathe([[0.208, 0.155], [0.204, 0.21]], 8)), rb);
    for (const s of [-1, 1]) HD(tilt(rig_box(0.04, 0.17, 0.01, s * 0.035, 0.07, -0.215, 0.25, 0, s * 0.2)), rb);
  } else if (hat === 'chef') {
    HD(rig_lathe([[0.205, 0.09], [0.205, 0.23]], 8), '#e9e5db');
    HD(rig_tf(rig_lathe([[0.2, 0.22], [0.262, 0.28], [0.275, 0.38], [0.2, 0.455], [0, 0.47]], 8), 0.01, 0, -0.01, 1, 1, 1, -0.05, 0, -0.07), (x, y, z) => (Math.floor((Math.atan2(x, z) + Math.PI) / (Math.PI / 4) + 0.5) % 2) ? '#f6f3ec' : '#e6e2d8');
  } else if (hat === 'bicorne') {
    const bc = hatCol || '#22222a', out = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8, x = -0.42 + 0.84 * t; out.push([x, 0.04 + 0.36 * Math.sin(Math.PI * t) ** 0.8]); }
    for (let i = 7; i >= 1; i--) { const t = i / 8, x = -0.42 + 0.84 * t; out.push([x, 0.04 + 0.1 * Math.sin(Math.PI * t)]); }
    for (const s of [-1, 1]) {
      HD(rig_tf(rig_slab(out, 0.03), 0, 0.015, s * 0.135, 1, 1, 1, s * -0.36), bc);
      HD(rig_tf(rig_slab(out, 0.012), 0, 0.002, s * 0.118, 1.035, 1.06, 1, s * -0.36), gold);
    }
    HD(rig_ico(1, 0.2, 0.14, 0.17, 0, 0.14, 0), bc);
    HD(rig_ico(0, 0.045, 0.045, 0.02, 0.13, 0.25, 0.095, -0.36), look.mask ? rig_c(look.mask) : '#c2452f');   // cockade
  } else if (hat === 'scarf') {
    const sc = hatCol || '#c2452f';
    HD(rig_ico(1, 0.224, 0.19, 0.232, 0, 0.068, -0.045), sc);
    HD(rig_ico(0, 0.11, 0.13, 0.05, 0, -0.1, -0.2, 0.3), rig_shade(sc, -0.1));
    HD(rig_ico(0, 0.04, 0.035, 0.035, 0, -0.01, -0.25), rig_shade(sc, -0.2));
    HD(rig_ico(0, 0.13, 0.05, 0.05, 0, 0.115, 0.135), hair);                                                  // a little hair under the edge
  } else if (veiled) {
    const vc = hatCol || '#22222a';
    HD(rig_ico(1, 0.236, 0.235, 0.25, 0, 0.04, -0.062), vc);
    HD(rig_lathe([[0.3, -0.36], [0.285, -0.26], [0.26, -0.15], [0.225, 0.05]], 6, 0.95, Math.PI - 1.5, 3.0), (x, y) => y < -0.26 ? rig_shade(vc, 0.2) : vc);
    HD(rig_ico(0, 0.13, 0.05, 0.05, 0, 0.125, 0.14), hair);
    if (masked) HD(rig_ico(0, 0.03, 0.03, 0.02, 0, 0.2, 0.16), gold);
  }

  /* --- arms --- */
  const rolled = look.sleeves ? look.sleeves === 'rolled' : (apronOn && !fem && !kid), handCol = gent ? white : skin;
  for (let i = 0; i < 2; i++) {
    const sx = i ? 1 : -1, ua = J.armL + i, fa = J.foreL + i;
    B.add(ua, rig_ico(0, 0.08 * A, 0.07, 0.08 * A, 0, -0.022, 0), shirt);
    B.add(ua, rig_tube(0.078 * A, 0.068 * A, H.upperArm, 6, gond ? 4 : 1, true), sleeveFn);
    B.add(fa, rig_ico(0, 0.071 * A, 0.071 * A, 0.071 * A, 0, 0, 0), shirt);
    if (rolled) { B.add(fa, rig_tube(0.063 * A, 0.05 * A, 0.26, 6, 1, true), skin); B.add(fa, rig_tf(rig_tube(0.084 * A, 0.08 * A, 0.07, 6), 0, 0.02, 0), rig_shade(shirt, 0.15)); }
    else { B.add(fa, rig_tube(0.07 * A, 0.058 * A, 0.25, 6, gond ? 4 : 1, true), gond ? ((x, y) => Math.floor((y + 2) / 0.0625 + 0.001) % 2 ? shirt : stripeCol) : shirt); if (gent || fancy) B.add(fa, rig_tf(rig_tube(0.066 * A, 0.078 * A, 0.055, 6), 0, -0.2, 0), white); }
    B.add(fa, rig_tf(new THREE.SphereGeometry(1, 6, 4), 0, -H.foreArm - 0.02, 0, 0.052, 0.068, 0.046), handCol);
    B.add(fa, rig_ico(0, 0.024, 0.03, 0.024, sx * -0.01, -H.foreArm - 0.005, 0.045), handCol);
  }

  /* --- legs --- */
  const stocking = gent ? white : fem ? pick(['#3a3340', '#e9e2d4', '#4a3a36'], 15) : kid ? skin : trousers;
  const thighCol = fem ? stocking : trousers;
  for (let i = 0; i < 2; i++) {
    const th = J.legL + i, sn = J.shinL + i;
    B.add(th, rig_tube(0.11 * A, 0.09 * A, H.thigh, 6, 1, true), thighCol);
    B.add(sn, rig_ico(0, 0.09 * A, 0.09 * A, 0.09 * A, 0, 0, 0), thighCol);
    B.add(sn, rig_tube((gent || kid ? 0.078 : 0.087) * A, (gent || kid ? 0.058 : 0.068) * A, 0.38, 6, 1, true), stocking);
    if (gent) B.add(sn, rig_tf(rig_tube(0.092 * A, 0.085 * A, 0.05, 6), 0, -0.04, 0), rig_shade(trousers, -0.15));
    if (kid && !fem) B.add(sn, rig_tf(rig_tube(0.066, 0.064, 0.1, 6), 0, -0.28, 0), white);
    B.add(sn, rig_tf(new THREE.SphereGeometry(1, 6, 4), 0, -H.shin + 0.05, 0.042, 0.074, 0.053, 0.128), shoe);
    if (gent) B.add(sn, rig_box(0.06, 0.03, 0.04, 0, -H.shin + 0.085, 0.09, -0.5), gold);
  }
  const body = B.merge(rig_SKIN);
  let tool = null;
  if (toolKind !== 'none') { const g0 = new THREE.Group(), TB = rig_builder(g0, [g0]); rig_toolGeo(toolKind, TB); tool = TB.merge(false)[0]; }
  return { body, tool, scale };
}
// Returns { root, hips, torso, head, arms:[L,R], forearms:[L,R], legs:[L,R], shins:[L,R], tool, look }
//   root      Group at the feet (the engine or the life part places and turns it)
//   hips      Group at pelvis height (0, HUMAN.hip, 0) in root. Lower it to sit or crouch.
//   torso     Group at the pelvis inside hips. Rotate it to lean, bow or twist. Chest, neck and clothes hang here.
//   head      Group at the head centre inside torso. Face, hair and hat hang here.
//   arms      shoulder pivots inside torso; forearms: elbow pivots inside arms, HUMAN.upperArm below the shoulder.
//   legs      hip pivots inside hips; shins: knee pivots inside legs, HUMAN.thigh below the hip.
//   tool      Group in the right hand (inside forearms[1], HUMAN.foreArm below the elbow). Its length runs along -y. Hidden unless in use.
function makeHuman(look = {}) {
  const root = new THREE.Group(), H = HUMAN;
  const hips = new THREE.Group(); hips.position.y = H.hip; root.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  const head = new THREE.Group(); head.position.y = H.head - H.hip; torso.add(head);
  const arms = [], forearms = [], legs = [], shins = [];
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(sx * H.shoulderX, H.shoulder - H.hip, 0); torso.add(sh);
    const el = new THREE.Group(); el.position.y = -H.upperArm; sh.add(el);
    arms.push(sh); forearms.push(el);
    const hp = new THREE.Group(); hp.position.set(sx * H.legX, 0, 0); hips.add(hp);
    const kn = new THREE.Group(); kn.position.y = -H.thigh; hp.add(kn);
    legs.push(hp); shins.push(kn);
  }
  const tool = new THREE.Group(); tool.position.y = -H.foreArm - 0.02; forearms[1].add(tool);
  const joints = [hips, torso, head, arms[0], arms[1], forearms[0], forearms[1], legs[0], legs[1], shins[0], shins[1]];
  const key = 'h' + JSON.stringify(look), made = rig_cache[key] || (rig_cache[key] = rig_humanGeo(look, key, root, joints));
  rig_attach(root, joints, made.body, 0, 0.95, 0, 1.7);
  if (made.tool) { const m = new THREE.Mesh(made.tool, rig_mat); m.castShadow = true; tool.add(m); }
  tool.visible = false; root.scale.setScalar(made.scale);
  return { root, hips, torso, head, arms, forearms, legs, shins, tool, look };
}

/* ---------------- dog ---------------- */
// Returns { root, body, head, legs:[FL,FR,HL,HR] (hip pivots, leg hangs along -y), tail (pivot at its base), ears:[L,R] }
function makeDog(look = {}) {
  const g = new THREE.Group(), key = 'd' + JSON.stringify(look), h = rig_hash(key);
  // the joints keep the rest positions, turns and scales of the first version, so animation written against it still fits
  const body = new THREE.Group(); body.position.y = 0.42; body.scale.set(0.2, 0.2, 0.36); g.add(body);
  const head = new THREE.Group(); head.position.set(0, 0.62, 0.38); g.add(head);
  const ears = []; for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * 0.15, -0.02, -0.02); e.scale.set(0.06, 0.11, 0.04); head.add(e); ears.push(e); }
  const legs = []; for (const [lx, lz] of [[-0.12, 0.24], [0.12, 0.24], [-0.12, -0.24], [0.12, -0.24]]) { const p = new THREE.Group(); p.position.set(lx, 0.34, lz); g.add(p); legs.push(p); }
  const tail = new THREE.Group(); tail.position.set(0, 0.5, -0.34); tail.rotation.x = -0.7; g.add(tail);
  const joints = [body, head, legs[0], legs[1], legs[2], legs[3], tail, ears[0], ears[1]];
  let geo = rig_cache[key];
  if (!geo) {
    const B = rig_builder(g, joints), fur = look.color || '#b07a45', light = rig_shade(fur, 0.45), dark = look.patch || rig_shade(fur, -0.45), nose = '#2a2220', up = look.ears ? look.ears === 'up' : h % 3 === 0;
    // body (root space)
    B.add(0, rig_ico(1, 0.19, 0.185, 0.35, 0, 0.435, -0.01), fur, true);
    B.add(0, rig_ico(1, 0.155, 0.15, 0.17, 0, 0.4, 0.2), light, true);                                 // chest
    B.add(0, rig_ico(0, 0.175, 0.09, 0.2, 0, 0.555, -0.1), dark, true);                                // saddle
    B.add(0, rig_ico(1, 0.125, 0.15, 0.13, 0, 0.55, 0.27, 0.5), fur, true);                            // neck
    B.add(0, rig_tf(rig_lathe([[0.135, -0.025], [0.14, 0.025]], 8), 0, 0.57, 0.275, 1, 1, 1, 0.75), look.collar || '#c2452f', true);
    B.add(0, rig_ico(0, 0.03, 0.035, 0.015, 0, 0.47, 0.375), '#d9b24a', true);                          // tag
    // head (head space)
    B.add(1, rig_ico(1, 0.165, 0.155, 0.17, 0, 0, 0), fur);
    B.add(1, rig_ico(1, 0.095, 0.08, 0.13, 0, -0.048, 0.16), light);
    B.add(1, rig_ico(0, 0.042, 0.035, 0.035, 0, -0.02, 0.285), nose);
    B.add(1, rig_ico(0, 0.07, 0.065, 0.03, -0.075, 0.04, 0.125), dark);                                // eye patch
    for (const s of [-1, 1]) { B.add(1, rig_ico(0, 0.026, 0.03, 0.02, s * 0.075, 0.04, 0.148), nose); B.add(1, rig_box(0.055, 0.014, 0.02, s * 0.075, 0.098, 0.13, 0, 0, s * 0.12), s < 0 ? rig_shade(fur, -0.6) : dark); }
    B.add(1, rig_box(0.045, 0.07, 0.014, 0, -0.125, 0.225, 0.25), '#e07a80');                           // tongue
    // ears (root space; pivots at their centres as before)
    for (const s of [-1, 1]) B.add(s < 0 ? 7 : 8, up ? rig_tf(new THREE.ConeGeometry(0.06, 0.15, 4), s * 0.11, 0.77, 0.36, 1, 1, 0.6, 0, 0, s * -0.25) : rig_ico(0, 0.06, 0.12, 0.035, s * 0.165, 0.6, 0.355, 0, 0, s * 0.3), dark, true);
    // legs
    for (let i = 0; i < 4; i++) { B.add(2 + i, rig_ico(0, 0.075, 0.085, 0.085, 0, 0.02, 0), fur); B.add(2 + i, rig_tube(0.06, 0.045, 0.3, 5), fur); B.add(2 + i, rig_ico(0, 0.056, 0.04, 0.075, 0, -0.3, 0.02), light); }
    // tail (tail space: runs along +y from its base)
    B.add(6, rig_tf(rig_tube(0.03, 0.048, 0.17, 5), 0, 0.17, 0), fur); B.add(6, rig_tf(rig_tube(0.012, 0.032, 0.12, 5), 0, 0.12, 0, 1, 1, 1, 0.9).translate(0, 0.16, 0), light);
    geo = rig_cache[key] = B.merge(rig_SKIN);
  }
  rig_attach(g, joints, geo, 0, 0.4, 0, 1.0);
  return { root: g, body, head, legs, tail, ears };
}

/* ---------------- pigeon ---------------- */
// One pigeon. Returns a Group whose body is centred on the origin (the engine stands it 0.07 up), facing +z, with
//   userData.wings = [L, R]: pivots at the shoulders. At rest the wing hangs folded down the flank. Turn the pivot about z to open it:
//                    L opens with rotation.z < 0, R with rotation.z > 0; about 1.5 is flat out, more is an upstroke.
//   userData.head: the head and neck pivot (nod it about x to peck).
function makeBird(i) {
  const b = new THREE.Group(), core = new THREE.Group(); b.add(core);
  const head = new THREE.Group(); head.position.set(0, 0.07, 0.08); head.scale.set(0.04, 0.045, 0.045); b.add(head);
  const wings = []; for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.058, 0.04, 0.025); b.add(w); wings.push(w); }
  const joints = [core, head, wings[0], wings[1]], v = i % 5, key = 'b' + v;
  let geo = rig_cache[key];
  if (!geo) {
    const B = rig_builder(b, joints), bodyC = ['#b9bcc4', '#8a8f98', '#a9adb8', '#e4e0d8', '#9a8474'][v], wingC = ['#a2a6b0', '#747a86', '#8f94a0', '#d2cdc4', '#84705f'][v], dk = '#4a4e58', neck = v % 2 ? '#6a5a86' : '#4f7f6c';
    B.add(0, rig_ico(1, 0.066, 0.064, 0.112, 0, 0, 0, -0.12), bodyC);
    B.add(0, rig_ico(0, 0.05, 0.045, 0.06, 0, -0.012, 0.055), rig_shade(bodyC, 0.2));                                  // breast
    B.add(0, rig_box(0.075, 0.012, 0.1, 0, 0.0, -0.135, 0.12), wingC); B.add(0, rig_box(0.082, 0.013, 0.035, 0, -0.008, -0.195, 0.12), dk);   // tail and its dark band
    for (const s of [-1, 1]) { B.add(0, rig_box(0.012, 0.04, 0.012, s * 0.026, -0.055, 0.005), '#d9826a'); B.add(0, rig_box(0.026, 0.007, 0.042, s * 0.026, -0.067, 0.018), '#d9826a'); }
    // head and neck (root space; the pivot is at the head centre)
    B.add(1, rig_ico(0, 0.043, 0.055, 0.043, 0, 0.04, 0.068, 0.5), neck, true);
    B.add(1, rig_ico(1, 0.04, 0.041, 0.046, 0, 0.078, 0.086), v === 3 ? bodyC : rig_shade(bodyC, -0.3), true);
    B.add(1, rig_tf(new THREE.ConeGeometry(0.014, 0.045, 4), 0, 0.07, 0.14, 1, 1, 1, Math.PI / 2 + 0.2), '#e0a24e', true);
    for (const s of [-1, 1]) B.add(1, rig_ico(0, 0.008, 0.01, 0.01, s * 0.036, 0.085, 0.1), '#e8762a', true);
    // wings (wing space: hanging along -y from the shoulder, swept back)
    const out = [[0.04, 0], [0.036, -0.05], [-0.02, -0.085], [-0.15, -0.055], [-0.09, -0.005], [-0.035, 0.01]];
    for (const s of [-1, 1]) {
      const j = s < 0 ? 2 : 3;
      B.add(j, rig_slab(out, 0.014).rotateY(-Math.PI / 2).translate(s * 0.004, 0, 0), wingC);
      B.add(j, rig_box(0.016, 0.07, 0.014, s * 0.004, -0.04, -0.03, -0.9), dk); B.add(j, rig_box(0.016, 0.06, 0.014, s * 0.004, -0.04, -0.065, -0.9), dk);   // the two wing bars
    }
    geo = rig_cache[key] = B.merge(rig_SKIN);
  }
  rig_attach(b, joints, geo, 0, 0, 0, 0.45);
  b.userData.wings = wings; b.userData.head = head;
  return b;
}
