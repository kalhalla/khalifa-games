  // ============================================================
  // ROBOT BODIES (v0.26.0) — built in code, no model files.
  // Each robot is a small tree of joints (the same names, places and
  // travel as the old cut-up GLBs: body, arm_, forearm_, leg_, shin_,
  // foot_, toe_, plus fingers) and ONE skinned mesh per finish, every
  // vertex tied to a single joint. So the whole robot costs about six
  // draw calls however many parts move. syncRobotGlbs() copies the
  // hidden pivots' rotations onto the joints exactly as before.
  // Units: metres, y = height above the ground at rest, +z = front.
  // Side L = the robot's -x side = pivot index 0.
  // ============================================================
  const rbt_CFG = {
    // y0 skirt bottom · y1 shell bottom · y2 shell top · w,d half sizes (bottom, top) · zc body centre
    P: { name: 'P-03', acc: 0x0c4a86, accHi: 0x1c74b8, shell: 0x696d70, shell2: 0x54585b,
      y0: 0.215, y1: 0.315, y2: 0.900, w: [0.300, 0.218], d: [0.262, 0.178], zc: 0,
      eye: { y: 0.700, x: 0.080, size: 0.076, w: 0.176, h: 0.078, color: 0x92e6f2 },
      sh: [0.300, 0.700, 0.030], el: [0.100, -0.196, 0], wr: [0.080, -0.205, 0],
      hip: [0.182, 0.215, 0.025], La: 0.140, travel: 0.062, pad: 0.078, toe: 0.094, toeW: 0.106 },
    L: { name: 'L-07', acc: 0xa86a06, accHi: 0xc68a14, shell: 0x726a5b, shell2: 0x5b564a,
      y0: 0.222, y1: 0.342, y2: 0.975, w: [0.284, 0.188], d: [0.236, 0.152], zc: 0,
      eye: { y: 0.775, x: 0.076, size: 0.074, w: 0.164, h: 0.070, color: 0xf6e47a },
      sh: [0.303, 0.740, 0.017], el: [0.100, -0.202, 0.004], wr: [0.112, -0.200, 0],
      hip: [0.196, 0.222, 0.020], La: 0.137, travel: 0.063, pad: 0.084, toe: 0.098, toeW: 0.116 },
    M: { name: 'M-08', acc: 0x8a170a, accHi: 0xac2a16, shell: 0x71685d, shell2: 0x5a534b,
      y0: 0.262, y1: 0.366, y2: 0.980, w: [0.262, 0.172], d: [0.226, 0.146], zc: 0,
      eye: { y: 0.800, x: 0.068, size: 0.068, w: 0.150, h: 0.068, color: 0xf7f1b8 },
      sh: [0.272, 0.812, 0.010], el: [0.112, -0.232, 0], wr: [0.098, -0.230, 0],
      hip: [0.172, 0.262, 0.015], La: 0.195, travel: 0.080, pad: 0.072, toe: 0.086, toeW: 0.102 },
  };
  const rbt_K = { core: 0x07080a, dark: 0x0d0f12, mid: 0x292c32, steel: 0x62666d, rubber: 0x0b0c0e, brass: 0x5e4418, worn: 0x5c5952, dust: 0x524d44, glass: 0x020304, orange: 0x9a3a06, tan: 0x54401f };
  const rbt_MAT = {
    paint: new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 8, specular: 0x0e0e0e }),
    metal: new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 34, specular: 0x303234 }),
  };
  // ── shapes ──
  // stack of same-length convex rings, bottom to top; faces are turned outward from the middle. wear = rings pairs that are bevels
  function rbt_loft(rings, wear) {
    const P = [], W = [], c = [0, 0, 0]; let n = 0;
    for (const r of rings) for (const p of r) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; n++; }
    c[0] /= n; c[1] /= n; c[2] /= n;
    const tri = (a, b, d, w) => {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      const N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const s = N[0] * (a[0] - c[0]) + N[1] * (a[1] - c[1]) + N[2] * (a[2] - c[2]);
      if (s >= 0) P.push(...a, ...b, ...d); else P.push(...a, ...d, ...b); W.push(w, w, w); };
    for (let k = 0; k < rings.length - 1; k++) { const A = rings[k], B = rings[k + 1], w = wear && wear[k] || 0;
      for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length; tri(A[i], A[j], B[j], w); tri(A[i], B[j], B[i], w); } }
    for (const r of [rings[0], rings[rings.length - 1]]) for (let i = 1; i < r.length - 1; i++) tri(r[0], r[i], r[i + 1], 0);
    return rbt_geo(P, W);
  }
  function rbt_geo(P, W) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (W) g.setAttribute('wear', new THREE.Float32BufferAttribute(W, 1)); g.computeVertexNormals(); return g; }
  const rbt_ring = (w, d, c, y, zc) => { zc = zc || 0; return [[-w + c, y, d + zc], [w - c, y, d + zc], [w, y, d - c + zc], [w, y, -d + c + zc], [w - c, y, -d + zc], [-w + c, y, -d + zc], [-w, y, -d + c + zc], [-w, y, d - c + zc]]; };
  // outline points, anticlockwise from bottom left: tapered panel with cut corners
  const rbt_trap = (wb, wt, y0, y1, c) => { const k = (wt - wb) / (y1 - y0), a = wb + k * c, b = wt - k * c; return [[-wb + c, y0], [wb - c, y0], [a, y0 + c], [b, y1 - c], [wt - c, y1], [-wt + c, y1], [-b, y1 - c], [-a, y0 + c]]; };
  function rbt_inset(L, b) { const n = L.length, o = [];
    for (let i = 0; i < n; i++) { const p = L[(i + n - 1) % n], q = L[i], r = L[(i + 1) % n];
      let ax = q[0] - p[0], ay = q[1] - p[1], bx = r[0] - q[0], by = r[1] - q[1]; const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1; ax /= la; ay /= la; bx /= lb; by /= lb;
      const nx = -ay - by, ny = ax + bx, d = Math.max(0.35, (nx * -ay + ny * ax)); o.push([q[0] + nx * b / d, q[1] + ny * b / d]); }
    return o; }
  // panel: outline L standing t proud of z = 0 with a bevelled edge b. hole = same-length outline cut right through, walls down to z = deep
  function rbt_slab(L, t, b, hole, deep) {
    const P = [], W = [], I = rbt_inset(L, b), n = L.length;
    const q = (a, c, d, e, w) => { P.push(...a, ...c, ...d, ...a, ...d, ...e); for (let i = 0; i < 6; i++) W.push(w); };
    const z = (p, h) => [p[0], p[1], h];
    const H = hole && rbt_inset(hole, -b), cx = I.reduce((s, p) => s + p[0], 0) / n, cy = I.reduce((s, p) => s + p[1], 0) / n;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n;
      q(z(L[i], 0), z(L[j], 0), z(L[j], t - b), z(L[i], t - b), 0.2); q(z(L[i], t - b), z(L[j], t - b), z(I[j], t), z(I[i], t), 1);
      if (H) { q(z(I[i], t), z(I[j], t), z(H[j], t), z(H[i], t), 0); q(z(H[i], t), z(H[j], t), z(hole[j], t - b), z(hole[i], t - b), 1); q(z(hole[i], t - b), z(hole[j], t - b), z(hole[j], deep || 0), z(hole[i], deep || 0), 0); }
      else { P.push(...z(I[i], t), ...z(I[j], t), cx, cy, t); W.push(0, 0, 0); } }
    return rbt_geo(P, W);
  }
  const rbt_cyl = (r0, r1, h, n) => new THREE.CylinderGeometry(r0, r1, h, n || 10);
  // rubber bellows along y, centred
  const rbt_bellows = (r, h, folds, n) => { const p = [[r * 0.78, -h / 2]]; for (let i = 0; i < folds; i++) { p.push([r, -h / 2 + h * (i + 0.5) / folds]); p.push([r * 0.78, -h / 2 + h * (i + 1) / folds]); } return AK.lathe(p, n || 12); };
  const rbt_tube = (pts, r, seg) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg || 10, r, 6, false);

  // ── skin builder ── on(joint, frame) then add(geo, hex, finish, [pos], [rot], scale)
  const _rA = new THREE.Matrix4(), _rP = new THREE.Vector3(), _rQ = new THREE.Quaternion(), _rE = new THREE.Euler(), _rS = new THREE.Vector3(), _rC = new THREE.Color(), _rC2 = new THREE.Color();
  function rbt_builder(model) {
    const bones = [], bins = { paint: [], metal: [] }; let cur = 0, frame = null, dustK = 1;
    const api = { bones,
      joint(name, parent, p) { const b = new THREE.Bone(); b.name = name; b.position.set(...p); (parent || model).add(b); b.userData.k = bones.length; bones.push(b); return b; },
      on(b, f) { cur = b.userData.k; frame = f || null; return api; },
      dust(k) { dustK = k; return api; },
      add(geo, hex, fin, p, r, s) {
        _rP.set(...(p || [0, 0, 0])); _rQ.setFromEuler(_rE.set(...(r || [0, 0, 0]))); if (Array.isArray(s)) _rS.set(...s); else _rS.setScalar(s == null ? 1 : s);
        const m = new THREE.Matrix4().compose(_rP, _rQ, _rS); if (frame) m.premultiply(frame);
        const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m);
        bins[fin || 'paint'].push({ g, k: cur, hex, flip: m.determinant() < 0, dust: dustK }); return api; },
      build() {
        model.updateMatrixWorld(true); const out = [], skel = new THREE.Skeleton(bones); let tris = 0;
        for (const f in bins) { const L = bins[f]; let n = 0; for (const b of L) n += b.g.attributes.position.count; if (!n) continue;
          const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4); let o = 0;
          const v = new THREE.Vector3();
          for (const b of L) { const g = b.g, bm = bones[b.k].matrixWorld, wr = g.attributes.wear, c = g.attributes.position.count; g.applyMatrix4(bm);
            const gp = g.attributes.position, gn = g.attributes.normal;
            for (let i = 0; i < c; i++) { const s = b.flip ? (i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i) : i, k = o + i;
              v.fromBufferAttribute(gp, s); P[k * 3] = v.x; P[k * 3 + 1] = v.y; P[k * 3 + 2] = v.z; N[k * 3] = gn.getX(s); N[k * 3 + 1] = gn.getY(s); N[k * 3 + 2] = gn.getZ(s);
              // paint: worn on the bevels, dusty low down, never quite even
              const h = Math.abs(Math.sin(Math.round(v.x * 90) * 12.99 + Math.round(v.y * 90) * 78.23 + Math.round(v.z * 90) * 37.7) * 43758.5) % 1;
              _rC.set(b.hex); if (wr) _rC.lerp(_rC2.set(rbt_K.worn), wr.getX(s) * (0.12 + 0.5 * h * h));
              const low = Math.max(0, Math.min(1, (0.60 - v.y) / 0.52)), up = Math.max(0, gn.getY(s));
              _rC.lerp(_rC2.set(rbt_K.dust), b.dust * Math.min(0.75, low * low * (0.20 + 0.34 * h) + low * up * 0.22 + up * 0.05));
              _rC.multiplyScalar(0.96 + 0.06 * h);
              C[k * 3] = _rC.r; C[k * 3 + 1] = _rC.g; C[k * 3 + 2] = _rC.b; SI[k * 4] = b.k; SW[k * 4] = 1; }
            o += c; }
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
          g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
          const me = new THREE.SkinnedMesh(g, rbt_MAT[f]); me.name = 'rbt_' + f; me.castShadow = me.receiveShadow = true;
          model.add(me); me.bind(skel, new THREE.Matrix4());
          me.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.75, 0), 1.35);      // fixed: covers every pose, so culling never re-measures the skin
          me.boundingBox = new THREE.Box3(new THREE.Vector3(-0.75, -0.1, -0.7), new THREE.Vector3(0.75, 1.9, 0.9));
          out.push(me); tris += n / 3; }
        model.userData.tris = tris; return out; } };
    return api;
  }
  // frame at p whose -y runs along dir (a limb), z kept to the front
  function rbt_limb(p, dir) { const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(...dir).normalize()); return new THREE.Matrix4().compose(new THREE.Vector3(...p), q, new THREE.Vector3(1, 1, 1)); }
  const rbt_at = (p, r) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r || [0, 0, 0]))), new THREE.Vector3(1, 1, 1));

  function rbt_body(B, body, c, letter, D, glow) {
    const K = rbt_K, bolt = rbt_cyl(0.0085, 0.0095, 0.012, 6), H = c.y2 - c.y1, T = 0.018, M = 0.026;
    // a face of the tapered shell: x across, y up the slope from the shell's bottom edge, z out
    const face = (az) => { const side = Math.abs(Math.sin(az)) > 0.5, a = side ? c.w : c.d, o = side ? c.d : c.w, th = Math.atan((a[0] - a[1]) / H);
      const f = new THREE.Matrix4().makeTranslation(0, c.y1, c.zc).multiply(new THREE.Matrix4().makeRotationY(az)).multiply(new THREE.Matrix4().makeTranslation(0, 0, a[0])).multiply(new THREE.Matrix4().makeRotationX(-th));
      const len = H / Math.cos(th); return { f, len, hw: (y) => o[0] + (o[1] - o[0]) * y / len, y: (h) => (h - c.y1) / Math.cos(th),
        put(g, hex, fin, p, r, s) { B.on(body, f).add(g, hex, fin, p, r, s); }, decal(g, p, rz) { const m = f.clone().multiply(rbt_at(p, [0, 0, rz || 0])); g.applyMatrix4(m); D.add(g); },
        lamp(g, hex, p) { g.applyMatrix4(f.clone().multiply(rbt_at(p))); glow.push([g, hex]); },
        panel(y0, y1, hex, m, ch) { m = m == null ? M : m; this.put(rbt_slab(rbt_trap(this.hw(y0) - m, this.hw(y1) - m, y0, y1, ch || 0.012), T, 0.006), hex); },
        bolts(L, z, hex) { for (const [x, y] of L) this.put(bolt, hex || K.steel, 'metal', [x, y, z == null ? T + 0.002 : z], [Math.PI / 2, 0.4, 0]); } }; };
    const F = face(0), R = face(Math.PI / 2), Bk = face(Math.PI), Lf = face(-Math.PI / 2);
    B.on(body);
    // dark core that shows in every gap, and the coloured corner posts
    B.add(rbt_loft([rbt_ring(c.w[0], c.d[0], 0.01, c.y1, c.zc), rbt_ring(c.w[1], c.d[1], 0.01, c.y2, c.zc)]), K.core);
    const post = (sx, sz) => { const q = (w, d, y, e) => [[w - 0.020 - e, d + 0.024 - e], [w + 0.010 - e, d + 0.024 - e], [w + 0.024 - e, d + 0.010 - e], [w + 0.024 - e, d - 0.020 - e], [w - 0.03, d - 0.03]].map(p => [sx * p[0], y, sz * p[1] + c.zc]);
      B.add(rbt_loft([q(c.w[0], c.d[0], c.y1 + 0.004, 0.004), q(c.w[0], c.d[0], c.y1 + 0.014, 0), q(c.w[1], c.d[1], c.y2 - 0.014, 0), q(c.w[1], c.d[1], c.y2 - 0.002, 0.006)], [0.8, 0.14, 0.8]), c.acc); };
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) post(sx, sz);
    // skirt: a heavy bumper with a rubber lip, lamps and tow points
    const w = c.w[0], d = c.d[0], sk = c.y1 - c.y0;
    B.add(rbt_loft([rbt_ring(w - 0.03, d - 0.03, 0.03, c.y0, c.zc), rbt_ring(w + 0.018, d + 0.018, 0.036, c.y0 + 0.030, c.zc), rbt_ring(w + 0.034, d + 0.034, 0.036, c.y1 - 0.024, c.zc), rbt_ring(w + 0.020, d + 0.020, 0.03, c.y1 - 0.004, c.zc)], [0.7, 0, 1]), K.dark);
    for (const s of [-1, 1]) {
      B.add(AK.rbox(w * 1.36, sk * 0.34, 0.022, 0.007), K.rubber, 'paint', [0, c.y0 + sk * 0.55, c.zc + s * (d + 0.034)]);
      B.add(AK.rbox(0.022, sk * 0.34, d * 1.3, 0.007), K.rubber, 'paint', [s * (w + 0.034), c.y0 + sk * 0.55, c.zc]);
      for (const t of [-1, 1]) { B.add(AK.rbox(0.030, 0.046, 0.026, 0.006), K.mid, 'metal', [t * (w * 0.78), c.y0 + sk * 0.55, c.zc + s * (d + 0.037)]); }
      // hip collars under the skirt
      B.add(AK.cap(0.066, 0.060, 0.026, 12, 0.005), K.mid, 'metal', [s * c.hip[0], c.y0 + 0.002, c.hip[2]]);
    }
    // ── front ──
    const e = c.eye, ey = F.y(e.y), vis = rbt_trap(e.w, e.w, ey - e.h, ey + e.h, 0.016), split = ey - e.h - 0.034;
    F.put(rbt_slab(rbt_trap(F.hw(split) - M, F.hw(F.len) - M, split, F.len - 0.006, 0.012), T, 0.006, rbt_inset(vis, -0.012), 0), c.shell);
    F.put(rbt_slab(rbt_inset(vis, -0.017), 0.030, 0.007, vis, -0.004), K.dark);                      // deep visor frame
    F.lamp(rbt_slab(rbt_inset(vis, -0.002), 0.003, 0.001), K.glass, [0, 0, 0]);                         // the dark glass, at the bottom of the frame
    F.put(rbt_loft([[[-e.w - 0.022, ey + e.h + 0.004, 0.020], [e.w + 0.022, ey + e.h + 0.004, 0.020], [e.w + 0.022, ey + e.h + 0.024, 0.016], [-e.w - 0.022, ey + e.h + 0.024, 0.016]],
      [[-e.w - 0.004, ey + e.h + 0.007, 0.056], [e.w + 0.004, ey + e.h + 0.007, 0.056], [e.w + 0.004, ey + e.h + 0.016, 0.054], [-e.w - 0.004, ey + e.h + 0.016, 0.054]]], [0.15]), c.acc);   // the brow: a slight hood
    F.bolts([[-e.w - 0.011, ey - e.h + 0.012], [e.w + 0.011, ey - e.h + 0.012], [-e.w - 0.011, ey + e.h - 0.014], [e.w + 0.011, ey + e.h - 0.014]], 0.031);
    F.panel(0.012, split - 0.012, c.shell);
    const lowH = split - 0.024, hy = 0.012 + lowH * 0.44, hh = lowH * 0.27, hw = 0.076;
    // service hatch: frame, sunken door, latch and two hinges
    const hatch = (S, x, y, hw, hh, door) => { const o = rbt_trap(hw, hw, -hh, hh, 0.014), P = (g, hex, fin, p, r) => S.put(g, hex, fin, [x + (p ? p[0] : 0), y + (p ? p[1] : 0), T + (p ? p[2] : 0)], r);
      P(rbt_slab(o, 0.011, 0.004, rbt_inset(o, 0.013), 0.001), K.dark); P(rbt_slab(rbt_inset(o, 0.018), 0.005, 0.002), door);
      P(AK.rbox(0.034, 0.013, 0.012, 0.004), K.steel, 'metal', [hw * 0.42, hh * 0.1, 0.010]); for (const s of [-1, 1]) P(AK.rbox(0.012, 0.026, 0.012, 0.003), K.mid, 'metal', [-hw + 0.004, s * hh * 0.5, 0.010]); };
    const louvre = (S, x, y, hw, n, hex) => { const st = 0.021, h = n * st / 2 + 0.008, o = rbt_trap(hw, hw, -h, h, 0.008); S.put(rbt_slab(o, 0.013, 0.003, rbt_inset(o, 0.008), 0.001), hex || K.dark, 'paint', [x, y, T]);
      S.put(rbt_slab(rbt_inset(o, 0.006), 0.006, 0.0005), K.core, 'paint', [x, y, T]);
      for (let i = 0; i < n; i++) S.put(AK.rbox(hw * 2 - 0.022, 0.013, 0.004, 0.0015), K.mid, 'metal', [x, y + (i - (n - 1) / 2) * st, T + 0.010], [0.6, 0, 0]); };
    const fx = letter === 'M' ? 0.07 : -0.07;
    hatch(F, fx, hy, hw, hh, c.shell2);
    F.bolts([[-F.hw(0.03) + M + 0.018, 0.032], [F.hw(0.03) - M - 0.018, 0.032], [-F.hw(split) + M + 0.018, split - 0.032], [F.hw(split) - M - 0.018, split - 0.032]]);
    // status lamp beside the visor's lower corner
    F.put(AK.rbox(0.050, 0.020, 0.014, 0.004), K.dark, 'paint', [0, ey - e.h - 0.016, 0.026]); F.lamp(AK.rbox(0.026, 0.008, 0.006, 0.002), letter === 'P' ? 0x7fe6ff : letter === 'L' ? 0xffc35a : 0xff8a5a, [0, ey - e.h - 0.016, 0.034]);
    const zD = T + 0.0015, ink = '#060708';
    F.decal(AK.stencil(c.name, { h: 0.056, px: 96, color: ink }), [-fx * 1.22, hy + hh * 0.52, zD]);
    F.decal(AK.stencil('S', { kind: 'stripes', h: 0.020, px: 32, ratio: 5, color: ink }), [-fx * 1.22, hy - hh * 0.55, zD]);
    // ── sides ── shoulder plate, split line, vents
    for (const [S, sx] of [[R, 1], [Lf, -1]]) {
      const sy = S.y(c.sh[1]), sp = sy - 0.105, dx = -sx * (c.sh[2] - c.zc);      // face x runs toward -z on the right, +z on the left
      S.panel(sp + 0.012, S.len - 0.006, c.shell); S.panel(0.012, sp, letter === 'P' && sx < 0 ? 0x3c5566 : c.shell);
      S.put(AK.cap(0.066, 0.072, 0.020, 14, 0.006), K.mid, 'metal', [dx, sy, T + 0.006], [Math.PI / 2, 0, 0]);
      S.put(rbt_bellows(0.050, 0.030, 2, 12), K.rubber, 'paint', [dx, sy, T + 0.022], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + 0.3; S.put(bolt, K.steel, 'metal', [dx + Math.cos(a) * 0.058, sy + Math.sin(a) * 0.058, T + 0.017], [Math.PI / 2, 0, 0]); }
      louvre(S, sx * 0.045, 0.012 + (sp - 0.012) * 0.60, 0.075, 4);
      // junction box and two cables running up into the shoulder
      S.put(AK.rbox(0.062, 0.036, 0.026, 0.006), K.dark, 'paint', [dx - sx * -0.0, sp - 0.012, T + 0.012]);
      for (const t of [-1, 1]) S.put(rbt_tube([[dx + t * 0.018, sp + 0.004, T + 0.014], [dx + t * 0.030, sp + 0.030, T + 0.036], [dx + t * 0.024, sy - 0.040, T + 0.030]], 0.0062, 6), t > 0 ? K.rubber : c.acc);
      S.bolts([[-S.hw(0.03) + M + 0.016, 0.030], [S.hw(0.03) - M - 0.016, 0.030], [-S.hw(S.len) + M + 0.018, S.len - 0.026], [S.hw(S.len) - M - 0.018, S.len - 0.026]]);
      S.decal(AK.stencil('T', { kind: 'tri', h: 0.034, px: 64, color: '#8a3206' }), [-sx * 0.085, 0.012 + (sp - 0.012) * 0.56, zD]);
    }
    // ── back ── what the player sees most
    const ty = letter === 'P' ? 0.690 : letter === 'L' ? 0.815 : 0.800, by = Bk.y(ty), tr = letter === 'P' ? 0.082 : letter === 'L' ? 0.066 : 0.072, bs = by - tr - 0.028;
    Bk.panel(bs + 0.012, Bk.len - 0.006, c.shell); Bk.panel(0.012, bs, c.shell);
    const tl = letter === 'P' ? 0.300 : letter === 'L' ? 0.200 : 0.270, tx = letter === 'L' ? -0.055 : 0, tz = T + tr + 0.016;   // face x is mirrored on the back: -x = the robot's right
    const tankC = letter === 'P' ? c.acc : letter === 'L' ? c.acc : 0x34373d, capC = letter === 'M' ? c.acc : K.dark;
    Bk.put(AK.lathe([[0, -tl / 2], [tr * 0.55, -tl / 2 + 0.002], [tr * 0.9, -tl / 2 + 0.016], [tr, -tl / 2 + 0.036], [tr, tl / 2 - 0.036], [tr * 0.9, tl / 2 - 0.016], [tr * 0.55, tl / 2 - 0.002], [0, tl / 2]], 16), tankC, 'metal', [tx, by, tz], [0, 0, Math.PI / 2]);
    for (const s of [-1, 1]) { Bk.put(AK.lathe([[tr * 0.98, -0.012], [tr + 0.007, -0.008], [tr + 0.007, 0.008], [tr * 0.98, 0.012]], 16), capC, 'metal', [tx + s * tl * 0.27, by, tz], [0, 0, Math.PI / 2]);
      Bk.put(AK.rbox(0.030, tr * 1.5, 0.030, 0.006), K.dark, 'paint', [tx + s * tl * 0.27, by, T + 0.012]);
      Bk.put(rbt_cyl(0.020, 0.024, 0.018, 8), K.steel, 'metal', [tx + s * (tl / 2 + 0.004), by, tz], [0, 0, -s * Math.PI / 2]); }
    Bk.put(rbt_tube([[tx + tl / 2 + 0.008, by, tz], [tx + tl / 2 + 0.030, by - 0.02, tz], [tx + tl / 2 + 0.026, by - tr - 0.03, tz * 0.75], [tx + tl / 2 - 0.02, by - tr - 0.055, T + 0.004]], 0.0085, 10), K.rubber);
    Bk.decal(AK.stencil(c.name, { h: 0.060, px: 96, color: ink }), [letter === 'L' ? -0.085 : letter === 'P' ? 0.080 : -0.085, bs - 0.056, zD]);
    Bk.bolts([[-Bk.hw(0.03) + M + 0.018, 0.032], [Bk.hw(0.03) - M - 0.018, 0.032], [-Bk.hw(Bk.len) + M + 0.018, Bk.len - 0.028], [Bk.hw(Bk.len) - M - 0.018, Bk.len - 0.028]]);
    // paint chips: small ragged patches of primer along the panel edges, thickest low down and on the cutter
    { let q = 7 + letter.charCodeAt(0) * 131; const rr = () => (q = q * 16807 % 2147483647) / 2147483647; const nC = letter === 'P' ? 17 : 11;
      for (const S of [F, Bk, R, Lf]) for (let i = 0; i < nC; i++) { const low = i < nC * 0.62, side = rr() < 0.5 ? -1 : 1, yy = low ? 0.018 + rr() * rr() * 0.10 : (S === F ? split - 0.030 - rr() * 0.02 : S.len * (0.55 + 0.38 * rr())), hx = S.hw(yy) - M - 0.012;
        const x = low && rr() < 0.55 ? (rr() * 2 - 1) * hx : side * (hx - rr() * rr() * 0.02), g = AK.stencil(' ', { h: 0.02, px: 24, bg: rr() < 0.7 ? '#24262a' : '#3a3630' }), a = g.attributes.position, wd = 0.006 + rr() * rr() * 0.018, ht = 0.004 + rr() * 0.008;
        for (let k = 0; k < 4; k++) a.setXY(k, Math.sign(a.getX(k)) * wd * (0.35 + 0.65 * rr()), Math.sign(a.getY(k)) * ht * (0.35 + 0.65 * rr()));
        S.decal(g, [x, yy, zD + 0.0004], (rr() - 0.5) * 0.9); } }
    // two small tail lamps, so a robot's back can be read in shade
    for (const s of [-1, 1]) { const x = s * (Bk.hw(bs) - M - 0.030), yy = bs - 0.030; Bk.put(AK.rbox(0.040, 0.022, 0.016, 0.004), K.dark, 'paint', [x, yy, T + 0.004]); Bk.lamp(AK.rbox(0.026, 0.010, 0.006, 0.002), 0xffa640, [x, yy, T + 0.0135]); }
    // ── top: lid, rail, antenna ──
    const y = c.y2, wt = c.w[1], dt = c.d[1]; B.on(body);
    B.add(rbt_loft([rbt_ring(wt - 0.004, dt - 0.004, 0.02, y - 0.004, c.zc), rbt_ring(wt + 0.008, dt + 0.008, 0.024, y + 0.008, c.zc), rbt_ring(wt + 0.004, dt + 0.004, 0.024, y + 0.018, c.zc), rbt_ring(wt - 0.016, dt - 0.016, 0.02, y + 0.028, c.zc)], [0.4, 0.6, 1]), K.dark);
    B.add(rbt_loft([rbt_ring(wt - 0.052, dt - 0.046, 0.016, y + 0.024, c.zc), rbt_ring(wt - 0.058, dt - 0.052, 0.016, y + 0.038, c.zc)], [0.8]), K.mid);
    for (const [bx, bz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.add(bolt, K.steel, 'metal', [bx * (wt - 0.034), y + 0.030, c.zc + bz * (dt - 0.032)]);
    const rail = (z, hw, hgt) => { for (const s of [-1, 1]) { B.add(AK.rbox(0.026, hgt, 0.028, 0.006), K.dark, 'paint', [s * hw * 0.72, y + 0.024 + hgt / 2, z]); }
      const rr = 0.017; B.add(rbt_loft([-hw, -hw + 0.014, hw - 0.014, hw].map((x, i) => { const q = i % 3 ? rr : rr * 0.6; return [[x, -q, -q * 0.4], [x, -q, q * 0.4], [x, -q * 0.4, q], [x, q * 0.4, q], [x, q, q * 0.4], [x, q, -q * 0.4], [x, q * 0.4, -q], [x, -q * 0.4, -q]].map(p => [p[0], p[1] + y + 0.026 + hgt, p[2] + z]); }), [1, 0.1, 1]), c.acc);
      B.add(AK.rbox(hw * 0.7, 0.045, 0.045, 0.012), K.rubber, 'paint', [0, y + 0.026 + hgt, z]); };
    const ax = letter === 'P' ? 0.120 : 0.112, az = c.zc - (letter === 'P' ? 0.02 : 0.05), top = 1.150;
    if (letter === 'P') { rail(c.zc + 0.095, 0.150, 0.052); rail(c.zc - 0.105, 0.150, 0.052); } else rail(c.zc + 0.025, letter === 'L' ? 0.142 : 0.128, letter === 'L' ? 0.062 : 0.056);
    B.add(AK.cap(0.018, 0.026, 0.030, 8, 0.004), K.mid, 'metal', [ax, y + 0.046, az]); B.add(rbt_bellows(0.013, 0.034, 3, 8), K.rubber, 'paint', [ax, y + 0.074, az]);
    const ballY = letter === 'P' ? 1.045 : top - 0.021, mTop = letter === 'P' ? top : ballY;
    // v0.27.0: the mast bends at its foot and half way up (robotActs springs it)
    const a0 = y + 0.080, am = a0 + (mTop - a0) * 0.48, ant = B.joint('ant', body, [ax, a0, az]), ant2 = B.joint('ant2', ant, [0, am - a0, 0]);
    B.on(ant).add(rbt_cyl(0.0065, 0.0075, am - a0 + 0.020, 6), K.mid, 'metal', [0, (am - a0 - 0.020) / 2, 0]).add(new THREE.SphereGeometry(0.0085, 6, 4), K.steel, 'metal', [0, am - a0, 0]);
    B.on(ant2).add(rbt_cyl(0.0055, 0.0065, mTop - am, 6), K.mid, 'metal', [0, (mTop - am) / 2, 0]).add(new THREE.IcosahedronGeometry(0.022, 2), c.accHi, 'metal', [0, ballY - am, 0]);
    B.on(body); body.userData.ant = [ant, ant2];
    // ── each one's own story ──
    if (letter === 'P') {          // the cutter: a spare blade on its back, a rack of bits, gouges in the paint, one borrowed panel
      const bl = [], N = 20; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = (i + 0.7) / N * Math.PI * 2; bl.push([Math.cos(a) * 0.066, Math.sin(a) * 0.066], [Math.cos(b) * 0.076, Math.sin(b) * 0.076]); }
      Bk.put(rbt_slab(bl, 0.007, 0.001), K.steel, 'metal', [-0.125, bs * 0.45, T + 0.006]); Bk.put(AK.cap(0.024, 0.026, 0.024, 8, 0.004), c.acc, 'metal', [-0.125, bs * 0.45, T + 0.012], [Math.PI / 2, 0, 0]);
      Bk.put(AK.rbox(0.118, 0.022, 0.024, 0.005), K.dark, 'paint', [0.115, bs * 0.38, T + 0.010]);
      for (let i = 0; i < 4; i++) { Bk.put(rbt_cyl(0.0075, 0.0075, 0.046, 6), K.steel, 'metal', [0.075 + i * 0.027, bs * 0.38 + 0.020, T + 0.012]); Bk.put(rbt_cyl(0.0065, 0.001, 0.030 + i * 0.007, 6), K.steel, 'metal', [0.075 + i * 0.027, bs * 0.38 - 0.028 - i * 0.003, T + 0.012]); }
      for (const [x, y2, r, h] of [[0.14, 0.07, 0.5, 0.075], [0.165, 0.10, 0.62, 0.055], [-0.19, 0.055, -0.5, 0.06], [0.05, 0.045, 0.9, 0.05]]) F.decal(AK.stencil('/', { h, px: 48, color: '#34373b' }), [x, y2, zD], r);
      Lf.decal(AK.stencil('//', { h: 0.07, px: 48, color: '#7c8186' }), [0.10, 0.06, zD], 0.4);
    } else if (letter === 'L') {   // the protector: a cradle for the spare bottle, a coil of tether, padded corners
      for (const h of [0.560, 0.735]) { const yb = Bk.y(h); Bk.put(AK.rbox(0.190, 0.026, 0.026, 0.006), K.orange, 'paint', [0.150, yb, T + 0.004], [0, 0, -0.15]); for (const s of [-1, 1]) Bk.put(AK.rbox(0.018, 0.030, 0.060, 0.005), K.dark, 'paint', [0.150 + s * 0.092, yb - s * 0.014, T + 0.028]); }
      const cy = bs * 0.36; for (let i = 0; i < 3; i++) Bk.put(new THREE.TorusGeometry(0.056 + (i % 2) * 0.007, 0.0095, 6, 18), i === 1 ? 0x5e2204 : K.orange, 'paint', [-0.105, cy, T + 0.010 + i * 0.013], [0, 0, i]);
      for (const a of [0.6, 2.7, 4.7]) Bk.put(AK.rbox(0.020, 0.036, 0.052, 0.005), K.dark, 'paint', [-0.105 + Math.cos(a) * 0.060, cy + Math.sin(a) * 0.060, T + 0.022], [0, 0, a + Math.PI / 2]);
      B.on(body); for (const s of [-1, 1]) B.add(AK.rbox(0.060, 0.085, 0.060, 0.016), K.orange, 'paint', [s * (w + 0.008), c.y0 + sk * 0.52, c.zc + d + 0.008], [0, Math.PI / 4, 0]);
      F.put(AK.rbox(0.080, 0.034, 0.010, 0.004), c.acc, 'paint', [-fx * 1.22, hy - hh * 0.02 - 0.012, T + 0.002]);
    } else {                       // the heart: a riveted patch with a little painted heart, a mended strap round the middle
      const hp = []; for (let i = 0; i < 18; i++) { const a = -i / 18 * Math.PI * 2; hp.push([Math.pow(Math.sin(a), 3) * 0.020, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16 * 0.020]); }
      const px = -0.088, py = hy - hh * 0.38, pg = rbt_trap(0.062, 0.056, -0.048, 0.046, 0.010);
      F.put(rbt_slab(pg, 0.008, 0.003), 0x4c5158, 'metal', [px, py, T], [0, 0, 0.09]); F.put(rbt_slab(hp, 0.004, 0.0012), c.accHi, 'paint', [px, py + 0.002, T + 0.0075], [0, 0, 0.09]);
      F.bolts([[-0.050, -0.036], [0.050, -0.036], [-0.046, 0.036], [0.046, 0.036]].map(p => [px + p[0] - p[1] * 0.09, py + p[1] + p[0] * 0.09]), T + 0.009, K.brass);
      const sb = 0.055; for (const S of [R, Bk, Lf]) { const h2 = S.hw(sb) + 0.030; S.put(rbt_slab([[-h2, sb - 0.017], [h2, sb - 0.017], [h2 - 0.004, sb + 0.017], [-h2 + 0.004, sb + 0.017]], 0.029, 0.004), K.tan); }
      { const h2 = F.hw(sb) + 0.030; F.put(rbt_slab([[-h2, sb - 0.017], [h2, sb - 0.017], [h2 - 0.004, sb + 0.017], [-h2 + 0.004, sb + 0.017]], 0.029, 0.004), K.tan); }
      Bk.put(rbt_slab(rbt_trap(0.034, 0.034, -0.026, 0.026, 0.007), 0.012, 0.004, rbt_trap(0.021, 0.021, -0.014, 0.014, 0.003), 0), K.brass, 'metal', [0.06, sb, 0.027]);
      Bk.put(AK.rbox(0.060, 0.030, 0.008, 0.003), 0x6c5532, 'paint', [0.125, sb - 0.004, 0.030], [0, 0, -0.16]);
      hatch(Bk, 0.095, bs * 0.66, 0.062, 0.050, c.shell2); 
    }
  }

  function rbt_leg(B, leg, shin, foot, toes, c, i, tip) {
    const K = rbt_K, s = i ? 1 : -1;
    // sleeve: bellows at the hip, a coloured cylinder jacket, a bare collar
    B.on(leg);
    B.add(rbt_bellows(0.058, 0.060, 3, 12), K.rubber, 'paint', [0, -0.004, 0]);
    const jl = c.La * 0.50, jy = -0.032 - jl / 2;
    B.add(AK.lathe([[0.050, -jl / 2 - 0.004], [0.056, -jl / 2], [0.056, jl / 2 - 0.006], [0.050, jl / 2], [0.020, jl / 2]], 12), c.acc, 'paint', [0, jy, 0]);
    B.add(AK.lathe([[0.040, -0.008], [0.060, -0.006], [0.062, 0.004], [0.057, 0.010]], 12), K.steel, 'metal', [0, jy - jl / 2 + 0.002, 0]);
    B.add(AK.rbox(0.030, jl * 0.86, 0.018, 0.005), K.dark, 'paint', [0, jy, 0.056]); B.add(AK.rbox(0.030, jl * 0.86, 0.018, 0.005), K.dark, 'paint', [0, jy, -0.056]);
    for (const z of [-1, 1]) for (const t of [-1, 1]) B.add(rbt_cyl(0.005, 0.005, 0.008, 6), K.steel, 'metal', [0, jy + t * jl * 0.28, z * 0.066], [Math.PI / 2, 0, 0]);
    // slave ram on the outside, and two cables looping down from the hip
    B.add(rbt_cyl(0.013, 0.013, jl * 0.9, 8), K.mid, 'metal', [s * 0.071, jy + 0.008, 0]);
    for (const z of [-1, 1]) B.add(rbt_tube([[s * 0.030, 0.012, z * 0.050], [s * 0.076, -0.012, z * 0.062], [s * 0.074, jy - 0.012, z * 0.054], [s * 0.050, jy - jl * 0.28, z * 0.030]], 0.0062, 8), K.rubber);
    // piston
    B.on(shin); const a = foot.position.y;
    B.add(rbt_cyl(0.036, 0.036, -a + 0.060, 12), K.steel, 'metal', [0, a / 2 + 0.026, 0]);
    B.add(rbt_cyl(0.0065, 0.0065, -a + 0.050, 6), K.steel, 'metal', [s * 0.071, a / 2 + 0.024, 0]);
    B.add(AK.cap(0.040, 0.046, 0.018, 12, 0.004), K.dark, 'paint', [0, a + 0.010, 0]);
    B.add(AK.rbox(0.040, 0.014, 0.028, 0.004), K.mid, 'metal', [s * 0.060, a + 0.008, 0]);
    // foot: ankle boot, bare plate, segmented rubber pad. ankle = origin, the sole sits hS below it
    B.on(foot).dust(1.15); const hS = tip.hS, p = c.pad;
    B.add(new THREE.SphereGeometry(0.036, 10, 6), K.mid, 'metal', [0, 0, 0]);
    B.add(rbt_bellows(0.050, 0.034, 2, 12), K.rubber, 'paint', [0, -0.020, 0]);
    B.add(rbt_loft([rbt_ring(p * 0.90, p * 0.90, 0.020, -hS + 0.050), rbt_ring(p * 0.90, p * 0.90, 0.020, -hS + 0.056), rbt_ring(p * 0.80, p * 0.80, 0.020, -hS + 0.064)], [0.5, 1]), K.steel, 'metal');
    B.add(rbt_loft([rbt_ring(p * 0.96, p * 0.96, 0.022, -hS + 0.016), rbt_ring(p, p, 0.024, -hS + 0.024), rbt_ring(p, p, 0.024, -hS + 0.044), rbt_ring(p * 0.92, p * 0.92, 0.022, -hS + 0.052)], [0.6, 0, 0.8]), c.acc);
    B.add(rbt_loft([rbt_ring(p * 0.90, p * 0.90, 0.022, -hS), rbt_ring(p * 0.97, p * 0.97, 0.022, -hS + 0.018)]), K.rubber);
    for (const x of [-1, 1]) for (const z of [-1, 1]) B.add(rbt_cyl(0.007, 0.008, 0.010, 6), K.dark, 'metal', [x * p * 0.66, -hS + 0.066, z * p * 0.66]);
    // toes: each drawn as it lies on the ground, then turned back by its resting angle about the hinge
    for (const t of toes) {
      const yaw = Math.atan2(t.dir.x, t.dir.z), f = new THREE.Matrix4().makeRotationY(yaw).multiply(new THREE.Matrix4().makeRotationX(-tip.a0)); B.on(t.node, f);
      const h = tip.h, wd = c.toeW / 2, Lp = c.toe, q = (z, w, y0, y1, e) => [[-w + e, y0, z], [w - e, y0, z], [w, y0 + e, z], [w, y1 - e, z], [w - e, y1, z], [-w + e, y1, z], [-w, y1 - e, z], [-w, y0 + e, z]];
      B.add(rbt_loft([q(-0.002, wd * 0.92, -h, -h + 0.024, 0.004), q(Lp * 0.86, wd * 0.80, -h, -h + 0.022, 0.004), q(Lp, wd * 0.66, -h + 0.006, -h + 0.018, 0.003)], [0, 0.5]), K.rubber);
      B.add(rbt_loft([q(0.006, wd, -h + 0.018, 0.012, 0.007), q(Lp * 0.42, wd * 0.95, -h + 0.018, 0.008, 0.007), q(Lp * 0.88, wd * 0.80, -h + 0.018, -h + 0.034, 0.005), q(Lp * 0.95, wd * 0.72, -h + 0.019, -h + 0.028, 0.003)], [0.1, 0.1, 1]), c.acc);
      const sl = Math.atan2(0.008 - (-h + 0.034), Lp * 0.46);
      B.add(AK.rbox(wd * 1.02, 0.010, Lp * 0.30, 0.004), K.dark, 'paint', [0, 0.014, Lp * 0.24], [0.10, 0, 0]);
      for (const x of [-1, 1]) B.add(rbt_cyl(0.006, 0.0065, 0.010, 6), K.steel, 'metal', [x * wd * 0.44, (0.008 - h + 0.034) / 2 + 0.002, Lp * 0.65], [sl, 0, 0]);
      B.add(rbt_cyl(0.0095, 0.0095, c.toeW * 0.86, 8), K.mid, 'metal', [0, 0.002, 0], [0, 0, Math.PI / 2]);
    }
    B.dust(1);
  }

  function rbt_arm(B, arm, fore, c, sx, kind) {
    const K = rbt_K, dir = [sx * c.el[0], c.el[1], c.el[2]], len = Math.hypot(...dir), fd = [sx * c.wr[0], c.wr[1], c.wr[2]], fl = Math.hypot(...fd);
    B.on(arm);
    B.add(new THREE.SphereGeometry(0.036, 12, 8), K.mid, 'metal'); B.add(rbt_cyl(0.026, 0.030, 0.050, 10), K.dark, 'metal', [-sx * 0.026, 0, 0], [0, 0, Math.PI / 2]);
    const U = rbt_limb([0, 0, 0], dir); B.on(arm, U);
    // pauldron, housing, ram
    B.add(rbt_loft([rbt_ring(0.036, 0.044, 0.012, -0.046), rbt_ring(0.044, 0.054, 0.014, -0.030), rbt_ring(0.044, 0.052, 0.014, 0.020), rbt_ring(0.030, 0.036, 0.012, 0.042)], [0.6, 0, 0.9]), c.acc, 'paint', [sx * 0.012, 0, 0]);
    B.add(AK.rbox(0.010, 0.036, 0.050, 0.004), K.dark, 'paint', [sx * 0.058, -0.006, 0]);
    const h1 = len - 0.060;
    if (kind === 'stump') {        // the arm that was lost: a cut-down housing, a plate bolted over the end, tape, a tied-off cable
      B.add(AK.rbox(0.056, h1 * 0.86, 0.062, 0.010), K.dark, 'paint', [0, -0.040 - h1 * 0.43, 0]);
      const y = -0.040 - h1 * 0.86;
      B.add(AK.lathe([[0.040, -0.012], [0.043, -0.009], [0.043, 0.009], [0.040, 0.012]], 8), K.orange, 'paint', [0, y + 0.032, 0], [0, Math.PI / 8, 0]);
      B.add(AK.lathe([[0.039, -0.007], [0.0415, -0.004], [0.0415, 0.004], [0.039, 0.007]], 8), K.tan, 'paint', [0, y + 0.010, 0], [0.10, Math.PI / 8, 0.12]);
      B.add(AK.rbox(0.080, 0.016, 0.086, 0.005), 0x4c5158, 'metal', [0, y - 0.006, 0], [0, 0.16, 0]); B.add(AK.cap(0.020, 0.026, 0.018, 8, 0.004), c.acc, 'paint', [0, y - 0.020, 0], [Math.PI, 0, 0]);
      for (const a of [-1, 1]) for (const b of [-1, 1]) B.add(rbt_cyl(0.006, 0.006, 0.012, 6), K.brass, 'metal', [a * 0.030, y - 0.014, b * 0.032]);
      B.add(rbt_tube([[0, -0.050, -0.030], [-sx * 0.004, -0.080, -0.052], [0, y + 0.040, -0.052], [0.006, y + 0.020, -0.040]], 0.006, 8), K.rubber);
      return null;
    }
    B.add(AK.rbox(0.046, h1, 0.052, 0.009), K.dark, 'paint', [0, -0.034 - h1 / 2, 0]);
    B.add(AK.rbox(0.052, h1 * 0.42, 0.030, 0.006), c.shell2, 'paint', [sx * 0.004, -0.044 - h1 * 0.34, 0.016]);
    B.add(rbt_cyl(0.0115, 0.0115, h1 * 0.55, 8), K.mid, 'metal', [0, -0.034 - h1 * 0.30, -0.038]); B.add(rbt_cyl(0.0062, 0.0062, h1 * 0.6, 6), K.steel, 'metal', [0, -0.034 - h1 * 0.74, -0.038]);
    // elbow drum: turns about x
    B.on(arm, rbt_at(dir)); B.add(AK.cap(0.030, 0.030, 0.082, 12, 0.006), K.mid, 'metal', [0, 0, 0], [0, 0, Math.PI / 2]);
    for (const s of [-1, 1]) { B.add(AK.cap(0.023, 0.027, 0.014, 10, 0.004), c.acc, 'paint', [s * 0.045, 0, 0], [0, 0, -s * Math.PI / 2]); B.add(rbt_cyl(0.009, 0.009, 0.010, 6), K.steel, 'metal', [s * 0.054, 0, 0], [0, 0, Math.PI / 2]); }
    const E = rbt_limb([0, 0, 0], fd); B.on(fore, E);
    B.add(rbt_bellows(0.034, 0.040, 2, 10), K.rubber, 'paint', [0, -0.030, 0]);
    const h2 = fl - 0.062;
    B.add(rbt_loft([rbt_ring(0.026, 0.028, 0.009, -fl + 0.012), rbt_ring(0.034, 0.036, 0.011, -fl + 0.030), rbt_ring(0.038, 0.041, 0.012, -0.062), rbt_ring(0.030, 0.033, 0.010, -0.044)], [0.5, 0, 0.9]), K.dark);
    B.add(AK.rbox(0.016, h2 * 0.66, 0.050, 0.006), c.shell, 'paint', [sx * 0.036, -0.052 - h2 * 0.42, 0]); B.add(AK.rbox(0.008, h2 * 0.20, 0.052, 0.003), c.acc, 'paint', [sx * 0.042, -0.052 - h2 * 0.30, 0]);
    B.add(rbt_cyl(0.010, 0.010, h2 * 0.5, 8), K.mid, 'metal', [0, -0.050 - h2 * 0.30, -0.046]); B.add(rbt_cyl(0.0055, 0.0055, h2 * 0.6, 6), K.steel, 'metal', [0, -0.050 - h2 * 0.70, -0.046]);
    B.add(rbt_tube([[-sx * 0.020, -0.030, 0.030], [-sx * 0.030, -0.070, 0.050], [-sx * 0.022, -0.120, 0.050], [-sx * 0.010, -fl + 0.020, 0.030]], 0.0055, 8), K.rubber);
    return rbt_limb(fd, fd);       // the wrist
  }

  // tools, in the wrist frame: -y carries on down the forearm, +z is the robot's front
  function rbt_tool(B, fore, Wr, kind, c, sx) {
    const K = rbt_K, fingers = []; B.on(fore, Wr);
    B.add(AK.cap(0.036, 0.036, 0.022, 12, 0.005), c.acc, 'paint', [0, -0.004, 0]); B.add(AK.cap(0.030, 0.030, 0.012, 12, 0.003), K.steel, 'metal', [0, -0.019, 0]);
    const finger = (nm, p, R) => { const f = B.joint(nm, fore, [0, 0, 0]); const m = Wr.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...p), R, new THREE.Vector3(1, 1, 1))); m.decompose(f.position, f.quaternion, _rS); fingers.push(f); return f; };
    let tool = null;
    if (kind === 'drill' || kind === 'saw') { B.add(AK.cap(0.031, 0.027, 0.018, 10, 0.006), K.rubber, 'paint', [0, -0.034, 0], [Math.PI, 0, 0]); tool = B.joint('tool_' + (sx < 0 ? 'L' : 'R'), fore, [0, 0, 0]); Wr.decompose(tool.position, tool.quaternion, _rS); B.on(tool); }
    if (kind === 'drill') {
      B.add(AK.cap(0.038, 0.044, 0.078, 12, 0.008), K.dark, 'paint', [0, -0.064, 0]);
      for (let i = 0; i < 3; i++) B.add(AK.cap(0.0475, 0.0475, 0.008, 12, 0.002), K.steel, 'metal', [0, -0.044 - i * 0.018, 0]);
      B.add(AK.rbox(0.030, 0.056, 0.024, 0.006), c.acc, 'paint', [0, -0.062, -0.046]); B.add(rbt_tube([[0, -0.030, -0.056], [0, 0.000, -0.066], [0, 0.024, -0.040]], 0.006, 6), K.rubber);
      B.add(AK.cap(0.036, 0.022, 0.034, 8, 0.004), K.mid, 'metal', [0, -0.118, 0]); B.add(rbt_cyl(0.017, 0.017, 0.010, 6), K.brass, 'metal', [0, -0.139, 0]);
      B.add(rbt_cyl(0.012, 0.0015, 0.108, 8), K.steel, 'metal', [0, -0.196, 0]);
      // flute: a flat ribbon wound round the bit
      const P = [], n = 42; for (let i = 0; i < n; i++) { const pt = (k, r) => { const t = k / n, a = t * Math.PI * 7, rr = (r ? 0.020 : 0.009) * (1 - t * 0.85); return [Math.cos(a) * rr, -0.146 - t * 0.092, Math.sin(a) * rr]; };
        const a = pt(i, 0), b = pt(i, 1), d = pt(i + 1, 1), e = pt(i + 1, 0), u = (v) => [v[0], v[1] - 0.006 , v[2]];
        P.push(...a, ...d, ...b, ...a, ...e, ...d, ...u(a), ...b, ...d, ...u(a), ...d, ...u(e)); }
      B.add(rbt_geo(P), K.steel, 'metal');
    } else if (kind === 'saw') {
      B.add(AK.rbox(0.040, 0.092, 0.050, 0.009), K.dark, 'paint', [-sx * 0.012, -0.066, 0]); B.add(AK.rbox(0.028, 0.040, 0.054, 0.006), c.acc, 'paint', [-sx * 0.014, -0.046, 0.002]);
      const L = [], N = 24, R = 0.108; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = (i + 0.72) / N * Math.PI * 2; L.push([Math.cos(a) * R * 0.87, Math.sin(a) * R * 0.87], [Math.cos(b) * R, Math.sin(b) * R]); }
      const hy = -0.122, hz = 0.018, bx = sx * 0.024, disc = rbt_slab(L, 0.0045, 0.001);
      B.add(disc, K.steel, 'metal', [bx, hy, hz], [0, Math.PI / 2, 0]); B.add(disc, K.steel, 'metal', [bx, hy, hz], [0, -Math.PI / 2, 0]);
      for (const s of [-1, 1]) B.add(AK.cap(0.040, 0.042, 0.008, 12, 0.002), K.mid, 'metal', [bx + s * 0.007, hy, hz], [0, 0, -s * Math.PI / 2]);
      B.add(AK.cap(0.022, 0.024, 0.056, 10, 0.005), K.dark, 'metal', [bx - sx * 0.006, hy, hz], [0, 0, Math.PI / 2]); B.add(rbt_cyl(0.011, 0.011, 0.012, 6), K.brass, 'metal', [bx + sx * 0.027, hy, hz], [0, 0, Math.PI / 2]);
      // guard: a thick hood over the upper back half, never in front of the cutting edge
      const g = (r, x) => { const o = []; for (let i = 0; i <= 10; i++) { const a = 0.35 + i / 10 * Math.PI * 1.05; o.push([x, Math.sin(a) * r, -Math.cos(a) * r * -1]); } return o; };
      const A = [g(R + 0.008, -0.018), g(R + 0.018, -0.014), g(R + 0.018, 0.014), g(R + 0.008, 0.018), g(R * 0.74, 0.018), g(R * 0.74, 0.013), g(R + 0.002, 0.013), g(R + 0.002, -0.013), g(R * 0.74, -0.013), g(R * 0.74, -0.018)], Q = [];
      for (let k = 0; k < A.length; k++) { const a = A[k], b = A[(k + 1) % A.length]; for (let i = 0; i < 10; i++) Q.push(...a[i], ...b[i], ...b[i + 1], ...a[i], ...b[i + 1], ...a[i + 1]); }
      for (const [i, fl] of [[0, 0], [10, 1]]) for (const [p, q, r, s] of [[0, 1, 2, 3], [0, 3, 6, 7], [3, 4, 5, 6], [0, 7, 8, 9]]) { const t = [A[p][i], A[q][i], A[r][i], A[s][i]]; if (fl) Q.push(...t[0], ...t[2], ...t[1], ...t[0], ...t[3], ...t[2]); else Q.push(...t[0], ...t[1], ...t[2], ...t[0], ...t[2], ...t[3]); }
      B.add(rbt_geo(Q), c.acc, 'paint', [bx, hy, hz], [0.55, 0, 0]);
    } else if (kind === 'gripper') {
      B.add(AK.rbox(0.062, 0.058, 0.066, 0.011), K.dark, 'paint', [0, -0.046, 0.004]);
      B.add(AK.rbox(0.050, 0.050, 0.140, 0.009), c.shell2, 'paint', [0, -0.048, 0.092]); B.add(AK.rbox(0.056, 0.056, 0.018, 0.005), c.acc, 'paint', [0, -0.048, 0.150]); B.add(AK.rbox(0.056, 0.056, 0.012, 0.004), K.dark, 'paint', [0, -0.048, 0.052]);
      B.add(AK.rbox(0.034, 0.034, 0.120, 0.006), K.steel, 'metal', [0, -0.048, 0.212]);
      B.add(rbt_cyl(0.011, 0.011, 0.100, 8), K.mid, 'metal', [0, -0.082, 0.100], [Math.PI / 2, 0, 0]); B.add(rbt_cyl(0.006, 0.006, 0.110, 6), K.steel, 'metal', [0, -0.082, 0.200], [Math.PI / 2, 0, 0]);
      B.add(AK.rbox(0.070, 0.074, 0.048, 0.010), K.dark, 'paint', [0, -0.050, 0.286]); B.add(AK.rbox(0.074, 0.018, 0.040, 0.005), c.acc, 'paint', [0, -0.014, 0.286]);
      // two jaws: hinge across x, reach forward; f1 opens up, f2 opens down (same hidden pivots as the claws)
      for (const s of [-1, 1]) { const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -s * -1 * -1 * (s < 0 ? -1 : 1), 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0)));
        // local -y = forward (+z); local x = ±vertical; z = the hinge
        const ax = new THREE.Vector3(0, -1, 0), ay = new THREE.Vector3(0, 0, -1), azv = new THREE.Vector3().crossVectors(ax, ay); q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, ay, azv));
        const f = finger('jaw_' + s, [0, -0.050 - s * 0.022, 0.308], q); B.on(f);         // s = -1 sits on top and opens toward local -x = up
        B.add(rbt_cyl(0.011, 0.011, 0.064, 8), K.mid, 'metal', [0, 0, 0], [Math.PI / 2, 0, 0]);
        B.add(AK.rbox(0.016, 0.050, 0.050, 0.005), K.steel, 'metal', [s * 0.010, -0.026, 0], [0, 0, s * 0.28]); B.add(AK.rbox(0.015, 0.052, 0.050, 0.005), c.acc, 'paint', [s * 0.006, -0.068, 0], [0, 0, -s * 0.30]);
        B.add(AK.rbox(0.008, 0.034, 0.042, 0.002), K.rubber, 'paint', [-s * 0.002, -0.072, 0], [0, 0, -s * 0.30]); }
    } else if (kind === 'claw') {
      B.add(AK.cap(0.034, 0.044, 0.034, 10, 0.006), K.dark, 'paint', [0, -0.042, 0]); B.add(AK.cap(0.050, 0.044, 0.018, 10, 0.005), c.acc, 'paint', [0, -0.066, 0]); B.add(AK.cap(0.030, 0.026, 0.014, 8, 0.004), K.mid, 'metal', [0, -0.080, 0]);
      // f1, f2 at the front, the thumb behind. Outward in finger space = -x, +x, ±x: the way the hidden pivots turn
      [[-1, 0.52], [1, -0.52], [sx, 0]].forEach(([o, a], k) => { const out = k === 2 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(Math.sin(-a) * 1.0, 0, Math.cos(a)).normalize(); if (k < 2) out.set(o * 0.80, 0, 0.60);
        const X = out.clone().multiplyScalar(o), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3().crossVectors(X, Y);
        const f = finger('finger_' + (sx < 0 ? 'L' : 'R') + k, [out.x * 0.034, -0.072, out.z * 0.034], new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z))); B.on(f);
        B.add(rbt_cyl(0.011, 0.011, 0.034, 8), K.steel, 'metal', [0, 0, 0], [Math.PI / 2, 0, 0]);
        B.add(AK.rbox(0.020, 0.068, 0.026, 0.005), K.dark, 'paint', [o * 0.014, -0.032, 0], [0, 0, o * 0.42]); B.add(rbt_cyl(0.0105, 0.0105, 0.032, 8), K.steel, 'metal', [o * 0.029, -0.064, 0], [Math.PI / 2, 0, 0]);
        B.add(rbt_loft([[[-0.004, -0.060, -0.010], [0.006, -0.060, -0.010], [0.006, -0.060, 0.010], [-0.004, -0.060, 0.010]], [[-0.010, -0.030, -0.013], [0.010, -0.030, -0.013], [0.010, -0.030, 0.013], [-0.010, -0.030, 0.013]], [[-0.009, 0.004, -0.013], [0.009, 0.004, -0.013], [0.009, 0.004, 0.013], [-0.009, 0.004, 0.013]]], [0.3, 0.3]), c.accHi, 'paint', [o * 0.029, -0.068, 0], [0, 0, -o * 0.38]);
        B.add(AK.rbox(0.006, 0.034, 0.018, 0.002), K.rubber, 'paint', [o * 0.012, -0.090, 0], [0, 0, -o * 0.38]); });
    }
    fingers.tool = tool; return fingers;
  }

  const rbt_TOOLS = { P: ['drill', 'saw'], L: ['stump', 'gripper'], M: ['claw', 'claw'] };
  function upgradeRobotVisual(robot, letter) {
    const c = rbt_CFG[letter], ud = robot.userData; if (!c) return;
    let model, rig, face;
    try {
      model = new THREE.Group(); model.name = 'robot';
      const B = rbt_builder(model), D = AK.decals(), glow = [], joints = [], legs = [], pistons = [], arms = [];
      const body = B.joint('body', null, [0, 0, 0]);
      const bind = (node, src) => { if (node && src) joints.push({ node, src, rest: node.quaternion.clone() }); };
      rbt_body(B, body, c, letter, D, glow);
      ['L', 'R'].forEach((sd, i) => {
        const sx = i ? 1 : -1, kind = rbt_TOOLS[letter][i];
        const arm = B.joint('arm_' + sd, body, [sx * c.sh[0], c.sh[1], c.sh[2]]), fore = B.joint('forearm_' + sd, arm, [sx * c.el[0], c.el[1], c.el[2]]);
        const Wr = rbt_arm(B, arm, fore, c, sx, kind);
        bind(arm, ud.armPivots[i]); bind(fore, ud.elbowPivots[i]);
        if (Wr) { const fg = rbt_tool(B, fore, Wr, kind, c, sx), fp = ud.fingerPivots && ud.fingerPivots[i]; if (fp) fg.forEach((f, k) => bind(f, [fp.f1, fp.f2, fp.thumb][k]));
          // v0.27.0: what robotActs needs to reach with this arm. tip = where it touches, in forearm space
          const tip = new THREE.Vector3(...(kind === 'gripper' ? [0, -0.050, 0.385] : kind === 'claw' ? [0, -0.128, 0] : [0, -0.044, 0])).applyMatrix4(Wr);
          arms[i] = { arm, fore, kind, sx, el: fore.position.clone(), tip, fg: fg.map(f => ({ node: f, rest: f.quaternion.clone() })), tool: fg.tool, toolP: fg.tool && fg.tool.position.clone(), toolQ: fg.tool && fg.tool.quaternion.clone(), fp }; }
        else arms[i] = { arm, fore, kind, sx, el: fore.position.clone(), tip: new THREE.Vector3(0, 0, 0), fg: [], tool: null, fp: null };
        // legs: hip → piston → ankle → four hinged toes
        const La = c.La, sY = La * 0.45, leg = B.joint('leg_' + sd, body, [sx * c.hip[0], c.hip[1], c.hip[2]]), shin = B.joint('shin_' + sd, leg, [0, -sY, 0]), foot = B.joint('foot_' + sd, shin, [0, -(La - sY), 0]);
        const SOLE = -0.014, hS = c.hip[1] - La - SOLE, h = 0.044, a0 = Math.atan2(h - (-SOLE) + 0.020, c.toe), len = Math.hypot(h + SOLE + 0.020, c.toe);   // setToes() aims each tip 2 cm under the ground
        const toes = [['xn', -1, 0], ['xp', 1, 0], ['zn', 0, -1], ['zp', 0, 1]].map(([n, x, z]) => { const dir = new THREE.Vector3(x, 0, z);
          return { node: B.joint('toe_' + sd + '_' + n, foot, [x * c.pad, -hS + h, z * c.pad]), dir, len, axis: dir.clone().cross(new THREE.Vector3(0, -1, 0)).normalize() }; });
        rbt_leg(B, leg, shin, foot, toes, c, i, { hS, h, a0 });
        bind(leg, ud.legPivots[i]); legs.push({ node: leg, y0: leg.position.y, rest: leg.position.clone() });
        shin.userData.travel = c.travel;
        pistons.push({ shin, foot, La, y0: shin.position.y, travel: c.travel, toes, src: ud.shinAssemblies && ud.shinAssemblies[i], Lm: La + hS });
      });
      B.build(); D.build(body);
      { const gb = AK.batch(); for (const [g, hex] of glow) gb.add(g, hex, 'glow'); gb.build(body); }
      rig = { joints, legs, pistons, k: 1, arms, body, ant: body.userData.ant, c, letter };
      face = rbt_eyes(body, c); rbt_eyeWrite(face, rbt_E0());
    } catch (err) { console.warn('[robot] ' + letter + ' body failed, keeping the simple one', err); return; }
    // The simple robot's meshes have done their job (its pivots still drive everything): take them out so nothing hidden is updated each frame.
    const old = []; robot.traverse(o => { if (o.isMesh) old.push(o); });
    for (const o of old) { o.removeFromParent(); o.geometry.dispose(); }
    model.position.y = -ud.bodyGroup.position.y;   // bodyGroup rests 0.22 up; the model measures from the ground
    ud.bodyGroup.add(model);
    face.model = model; face.body = rig.body; ud.kids = ud.bodyGroup.children.length; ud.face = face; ud.glbRig = rig; ud.glb = model;
    // v0.18.4: stride from real leg length → cadence that keeps planted feet still at the 0.40 m/s walk
    ud.gaitCadence = THREE.MathUtils.clamp(GAIT_BETA * 0.40 / Math.max(0.05, 2 * rig.pistons[0].La * Math.sin(GAIT_A)), 0.6, 1.8);
    robot.updateMatrixWorld(true);
  }
  // ============================================================
  // ROBOT FACES + GESTURES (v0.17.3)
  // The two glowing squares are the robots' eyes: one mesh at the bottom
  // of the visor's frame that blinks (squashes to a line) and slides
  // inside the visor to look at things.
  // Gestures are a short layer on top of whatever the robot is doing:
  //   wave · attention (hand up) · tapPoint (tap own chest, turn, point) — posed by robotActs since v0.27.0
  // robotEmote(i, kind, target?) starts one.
  // ============================================================
  const rbt_EN = 10;
  // Eye shape, per eye: k size · w width · t top lid down · b bottom lid up (0..1) · s slant (+ outer corner drops, - inner corner drops) · a happy crescent.
  // Both: g gap · dy height · h heart · p sparkle. All zero = the plain square.
  const rbt_E0 = () => ({ k: [1, 1], w: [1, 1], t: [0, 0], b: [0, 0], s: [0, 0], a: [0, 0], g: 0, dy: 0, h: 0, p: 0 });
  function rbt_eyeWrite(f, E) {
    const e = f.cfg, n = rbt_EN, at = f.eyes[0].mesh.geometry.attributes.position, P = at.array, H = e.size / 2; let o = 0;
    const mix = (a, b, k) => a + (b - a) * k;
    const col = (q, u, out) => { const au = Math.abs(u), a = E.a[q], uo = u * (q ? 1 : -1);
      let t = 1, b = -1;
      if (a > 0.002) { const ta = 0.62 - 0.80 * u * u; t = mix(t, ta, a); b = mix(b, ta - 0.62, a); }
      if (E.h > 0.002) { t = mix(t, 0.30 + 0.62 * Math.sqrt(Math.max(0, 1 - (2 * au - 1) * (2 * au - 1))), E.h); b = mix(b, -1.05 + 1.32 * Math.pow(au, 1.15), E.h); }
      if (E.p > 0.002) { const s = Math.pow(1 - au, 2.4) * 1.35; t = mix(t, s, E.p); b = mix(b, -s, E.p); }
      const s = E.s[q], tc = 1 - 2 * E.t[q] - (s > 0 ? s * (1 + uo) : -s * (1 - uo)), bc = -1 + 2 * E.b[q];
      if (t > tc) t = tc; if (b < bc) b = bc;
      if (t < b + 0.13) { const m = (t + b) / 2; t = m + 0.065; b = m - 0.065; }
      out[0] = t; out[1] = b; };
    const A = [0, 0], B = [0, 0];
    for (let q = 0; q < 2; q++) { const cx = (q ? 1 : -1) * e.x * (1 + E.g), hy = H * E.k[q], hx = hy * E.w[q];
      for (let l = 0; l < 2; l++) { const z = l ? 0.0100 : 0.0075, kx = l ? 0.94 : 1.12, pad = l ? -0.06 : 0.12;
        for (let i = 0; i < n; i++) { const u0 = i / n * 2 - 1, u1 = (i + 1) / n * 2 - 1; col(q, u0, A); col(q, u1, B);
          const x0 = cx + u0 * hx * kx, x1 = cx + u1 * hx * kx, thin = (t, b) => Math.max(-0.4 * (t - b), pad), pa = thin(A[0], A[1]), pb = thin(B[0], B[1]);
          const a0 = (A[1] - pa) * hy, a1 = (A[0] + pa) * hy, b0 = (B[1] - pb) * hy, b1 = (B[0] + pb) * hy;
          P[o++] = x0; P[o++] = a0; P[o++] = z; P[o++] = x1; P[o++] = b0; P[o++] = z; P[o++] = x1; P[o++] = b1; P[o++] = z;
          P[o++] = x0; P[o++] = a0; P[o++] = z; P[o++] = x1; P[o++] = b1; P[o++] = z; P[o++] = x0; P[o++] = a1; P[o++] = z; } } }
    at.needsUpdate = true;
  }
  function rbt_eyes(body, c) {
    const e = c.eye, th = Math.atan((c.d[0] - c.d[1]) / (c.y2 - c.y1)), t = (e.y - c.y1) / (c.y2 - c.y1);
    const g = new THREE.Group(); g.name = 'face'; g.position.set(0, e.y, c.zc + c.d[0] + (c.d[1] - c.d[0]) * t); g.rotation.x = -th; body.add(g);
    // each eye: a dim square with a bright one inside it, so it reads as a lit screen.
    // v0.27.0: each square is a strip of columns, so its lids can move (rbt_eyeWrite)
    const n = rbt_EN, P = new Float32Array(2 * 2 * n * 6 * 3), C = new Float32Array(P.length);
    for (let q = 0; q < 4; q++) C.fill(q % 2 ? 1 : 0.34, q * n * 18, (q + 1) * n * 18);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.25);
    const mat = new THREE.MeshBasicMaterial({ color: e.color, vertexColors: true }); mat.toneMapped = false;
    const m = new THREE.Mesh(geo, mat); m.name = 'rbt_eyes'; g.add(m);
    return { group: g, eyes: [{ mesh: m, x0: 0, y0: 0 }], eyeY: e.y, room: { x: e.w - e.x - e.size * 0.56 - 0.010, y: e.h - e.size * 0.56 - 0.008 },
      cfg: e, E: null, blinkT: 1 + e.y * 2.3, blink: 0, look: new THREE.Vector2(), lookGoal: new THREE.Vector2(), glanceT: 0 };
  }
  for (let i = 0; i < robots.length; i++) upgradeRobotVisual(robots[i], robotConfigs[i].letter);
  const _fv = new THREE.Vector3(), _white = new THREE.Color(1, 1, 1);
  function robotFaceTick(robot, r, dt) {
    const f = robot.userData.face; if (!f) return;
    // blink: a quick squash to a line; sometimes a double blink
    f.blinkT -= dt;
    if (f.blinkT <= 0) { f.blink = 0.16; f.blinkT = Math.random() < 0.2 ? 0.28 : 2.2 + Math.random() * 4.5; }
    let open = 1;
    if (f.blink > 0) { f.blink -= dt; const k = Math.max(0, f.blink) / 0.16; open = 0.1 + 0.9 * Math.abs(k * 2 - 1); }
    // gaze: what the gesture points at > the astronaut nearby > idle glances
    let tgt = null;
    const g = robot.userData.gaze;                             // v0.27.0: robotActs says where to look (a gesture, robotActs.look, the way ahead)
    if (g && g.on) tgt = g.p;
    else if (r.emote && r.emote.target) tgt = r.emote.target;
    else if (typeof player !== 'undefined' && player.pos && robot.position.distanceTo(player.pos) < 11) tgt = _fv.copy(player.pos).setY(player.pos.y + 1.5);
    if (tgt) {
      const l = (f.body || f.model).worldToLocal(_fv.copy(tgt));
      const yaw = Math.atan2(l.x, Math.max(0.05, l.z)), pitch = Math.atan2(l.y - f.eyeY, Math.hypot(l.x, l.z));
      f.lookGoal.set(THREE.MathUtils.clamp(yaw / 0.7, -1, 1), THREE.MathUtils.clamp(pitch / 0.5, -1, 1));
    } else {
      f.glanceT -= dt;
      if (f.glanceT <= 0) { f.glanceT = 1.5 + Math.random() * 3;
        f.lookGoal.set(Math.random() < 0.35 ? 0 : (Math.random() * 2 - 1) * 0.85, (Math.random() * 2 - 1) * 0.5); }
    }
    f.look.lerp(f.lookGoal, Math.min(1, dt * 10));   // eyes dart, not drift
    // flash: brighten and swell slightly while this robot is on the radio
    let fk = 0;
    if (f.flash > 0) { f.flash -= dt; fk = Math.max(0, Math.min(1, f.flash / 0.3)); }
    for (const e of f.eyes) {
      if (!e.base) e.base = e.mesh.material.color.clone();
      e.mesh.material.color.copy(e.base).lerp(_white, fk * 0.7);
      e.mesh.scale.x = 1 + fk * 0.15;
      const big = f.big || 0;                                   // wide eyes have less room to slide
      e.mesh.position.x = e.x0 + f.look.x * Math.max(0.004, f.room.x - big);
      e.mesh.position.y = e.y0 + f.look.y * Math.max(0.002, f.room.y - big);
      e.mesh.scale.y = open * (1 + fk * 0.15);
    }
  }
  const EMOTE_LEN = { wave: 2.4, attention: 2.0, tapPoint: 3.8, face: 2.2, point: 4.2 };   // v0.24.1: point = arm held out at the target
  function robotEmote(i, kind, target) {
    const r = robotStates[i]; if (!r || !EMOTE_LEN[kind]) return false;
    if (r.emote) return false;
    robotActs.emote(i, kind, target);                        // v0.27.0: the acting itself
    r.emote = { kind, t: 0, len: EMOTE_LEN[kind], target: target ? target.clone() : null };
    if (!r.pinned && !r.scripted && r.state !== 'lead' && r.state !== 'escort') { r.state = 'idle'; r.stateTimer = Math.max(r.stateTimer || 0, EMOTE_LEN[kind] + 0.5); }   // v0.22.1: a gesture never breaks a lead or an escort
    return true;
  }
  function robotEmoteTick(robot, r, dt) {
    const e = r.emote; if (!e) return;
    e.t += dt;
    if (e.t >= e.len) { r.emote = null; return; }
    if (e.target && !r.pinned && (e.kind === 'face' || e.kind === 'point' || (e.kind === 'tapPoint' && e.t >= 1.4))) {
      const th = Math.atan2(e.target.x - r.pos.x, e.target.z - r.pos.z);
      let dH = th - r.heading; while (dH > Math.PI) dH -= Math.PI * 2; while (dH < -Math.PI) dH += Math.PI * 2;
      r.heading += dH * Math.min(1, dt * 4); robot.rotation.y = r.heading;
    }
  }
