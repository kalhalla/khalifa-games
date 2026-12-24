  // BELLWEATHER BAY — a whole small island in its own block of sea. A 24-second loop: the light goes, the tide drops, Nell brings
  // a letter to a rock that turns out to be somebody, and both of them look round at something.
  function buildBellweather() {
    const g = new THREE.Group();
    const rnd = k => fract(Math.sin(k * 91.7 + 3.1) * 43758.5453);
    const BED = -0.95, SEA = 0.62, LOW = 0.36, L = 24;
    const C = { grass: 0x7a9238, dark: 0x5f7a30, rock: 0xc9b48a, shade: 0xa08c68, sand: 0xc2ab83, stone: 0xcbc2ae, kerb: 0xe2dccb, white: 0xefebe2, slate: 0x74766c, ridge: 0xb5573e, frame: 0x3f6b4c, wood: 0x7a5c42, red: 0xb8463a };

    // ---- the block: rock below, and one sheet of ground that is sea bed, beach, quay and two terraces
    g.add(blockBase([[0.16, 0xa08c68], [0.42, 0xa08c68], [0.42, 0x8b7551], [0.4, 0x6b5a43]], false, BED));
    // how far inside the shoreline a point is: 0 on it, 1 in the middle
    const inland = (x, z) => {
      const a = Math.atan2(z + 1.75, x), wob = Math.sin(a * 3 + 0.6) * 0.05 + Math.sin(a * 5 + 2) * 0.035;
      const f = 1 + wob - Math.sqrt((x / 5.35) ** 2 + ((z + 1.75) / 3.75) ** 2);
      return z > 1.0 && x > -3.5 && x < 2.85 ? Math.min(f + 0.12, (1.62 - z) * 0.32) : f;       // the quay cuts the front off square
    };
    const quayside = (x, z) => x > -3.5 && x < 2.85 && z > 0;
    const ground = (x, z) => {
      const f = inland(x, z);
      if (f <= 0) return Math.max(0.02, SEA - BED - 0.1 + f * (quayside(x, z) ? 40 : 5.5)) * (0.94 + noise2(x * 1.3, z * 1.3) * 0.12);
      const beach = x < -3.4 && z > -1.2 ? 0.34 : 0.1;                       // a gentle strand on the left, low cliffs elsewhere
      return SEA - BED + smooth(f / beach) * 0.68 + (smooth((-0.15 - z) / 0.55) * 0.6 + smooth((-2.0 - z) / 0.6) * 0.65) * smooth((f - 0.06) / 0.16) * smooth((x + 5.2) / 1.2) + noise2(x * 1.7 + 5, z * 1.7) * 0.07 * smooth(f * 8);
    };
    const top = (x, z) => BED + ground(x, z);
    landTop(g, {
      nx: 62, nz: 62, y: BED, base: BED - 0.01, edges: [0, 0, 0, 0], wall: C.rock, h: ground,
      colour: (cy, x, z) => {
        const y = BED + cy, f = inland(x, z), e = 0.12, steep = Math.abs(ground(x + e, z) - ground(x - e, z)) + Math.abs(ground(x, z + e) - ground(x, z - e));
        if (y < SEA - 0.25) return noise2(x * 1.6, z * 1.6) > 0.62 ? 0x6b8878 : 0x7d9384;
        if (z > 0.9 && quayside(x, z)) return C.stone;
        if (y < SEA + 0.22) return x < -2.6 && z > -1.5 ? C.sand : steep > 0.3 ? C.shade : C.rock;
        if (steep > 0.42) return C.rock;
        return noise2(x * 1.1 + 9, z * 1.1 + 2) > 0.55 ? C.dark : C.grass;
      }
    });

    // ---- small builders
    const tri = (list, hex, v = 0.08) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(list, 3)); return fMesh(geo, hex, v); };
    // a hipped or gabled roof; inset 0 gives gable ends
    const roof = (w, d, h, inset, hex, x, y, z) => {
      const a = [-w / 2, 0, d / 2], b = [w / 2, 0, d / 2], c = [w / 2, 0, -d / 2], e = [-w / 2, 0, -d / 2], r = [w / 2 - inset, h, 0], l = [-w / 2 + inset, h, 0];
      const m = tri([...a, ...b, ...r, ...a, ...r, ...l, ...c, ...e, ...l, ...c, ...l, ...r, ...b, ...c, ...r, ...e, ...a, ...l], hex);
      m.position.set(x, y, z); return m;
    };
    const panes = [];                                  // every window: [x, y, z, facing, size, when it lights]
    const pane = (x, y, z, ry, s, on) => panes.push([x, y, z, ry, s, on]);
    const house = (x, z, y, w, h, wall, k, storeys = 2) => {
      const d = w * 0.86; g.add(box(w, h, d, wall, x, y + h / 2, z, 0.05), box(w + 0.02, 0.09, d + 0.02, C.shade, x, y + 0.04, z), roof(w * 1.12, d * 1.16, w * 0.5, 0, C.slate, x, y + h - 0.02, z), box(w * 1.12, 0.06, 0.07, C.ridge, x, y + h + w * 0.5 - 0.03, z));
      g.add(box(0.15, 0.36, 0.15, C.kerb, x + w * 0.3, y + h + w * 0.46, z - 0.06), box(0.09, 0.09, 0.09, C.ridge, x + w * 0.3, y + h + w * 0.46 + 0.21, z - 0.06));
      const lights = 3.5 + rnd(k) * 2.1;
      for (let s = 0; s < storeys; s++) for (const sx of [-0.25, 0.25]) if (s || sx < 0 || storeys === 1) pane(x + sx * w, y + 0.3 + s * h * 0.46, z + d / 2 + 0.012, 0, 0.15, lights + s * 0.25 + sx * 0.3);
      pane(x + w / 2 + 0.012, y + h * 0.7, z + 0.05, Math.PI / 2, 0.15, lights + 0.4); pane(x, y + h * 0.7, z - d / 2 - 0.012, Math.PI, 0.15, lights + 0.5); pane(x - w / 2 - 0.012, y + h * 0.7, z, -Math.PI / 2, 0.15, lights + 0.2);
      if (storeys > 1) g.add(box(0.17, 0.32, 0.03, [C.frame, 0x2f7fc0, 0x8a3b32][k % 3], x + 0.25 * w, y + 0.2, z + d / 2 + 0.01));
    };
    const tree = (x, z, s = 1, y = top(x, z)) => { g.add(cyl(0.05 * s, 0.08 * s, 0.4 * s, 5, C.wood, x, y + 0.18 * s, z), blob(0.36 * s, rnd(x * 7 + z) > 0.5 ? C.dark : 0x6d8635, x, y + 0.62 * s, z, 0.2, 0.3), blob(0.25 * s, C.grass, x + 0.17 * s, y + 0.82 * s, z + 0.05, 0.2, 0.3)); };

    // ---- the post office, on the quay
    const PX = -1.3, PZ = 0.62, QY = SEA + 0.68;
    {
      const w = 2.75, d = 1.5, h = 1.72;
      g.add(box(w, h, d, 0xeef0ec, PX, QY + h / 2, PZ, 0.02), box(w + 0.06, 0.12, d + 0.06, C.stone, PX, QY + 0.06, PZ), roof(w + 0.36, d + 0.36, 0.78, 0.86, C.slate, PX, QY + h, PZ), box(1.42, 0.07, 0.09, C.ridge, PX, QY + h + 0.78, PZ));
      for (let k = 1; k < 9; k++) g.add(box(w + 0.02, 0.012, d + 0.02, 0xd3d6cf, PX, QY + 0.14 + k * 0.18, PZ));
      g.add(box(0.22, 0.62, 0.22, C.kerb, PX - 1.02, QY + h + 0.5, PZ - 0.1), box(0.22, 0.6, 0.22, C.kerb, PX + 0.7, QY + h + 0.5, PZ - 0.28), cyl(0.05, 0.05, 0.75, 6, 0x24252c, PX + 0.98, QY + h + 0.52, PZ + 0.12));
      const f = PZ + d / 2 + 0.015, win = (x, y, on) => { g.add(box(0.36, 0.46, 0.03, C.frame, x, y, f, 0.04)); pane(x, y, f + 0.022, 0, 0.29, on); };
      [-0.98, -0.34, 0.34, 0.98].forEach((x, k) => win(PX + x, QY + 1.28, 6.05 + k * 0.1)); win(PX - 0.9, QY + 0.52, 5.8); win(PX + 0.9, QY + 0.52, 5.9);
      g.add(box(0.46, 0.82, 0.04, C.kerb, PX, QY + 0.45, f), box(0.36, 0.72, 0.05, 0x2f5e45, PX, QY + 0.4, f + 0.01), box(0.6, 0.08, 0.3, C.stone, PX, QY + 0.04, f + 0.12)); pane(PX, QY + 0.62, f + 0.045, 0, 0.17, 5.7);
      for (const e of [-1, 1]) { const x = PX + e * (w / 2 + 0.015); g.add(box(0.03, 0.44, 0.36, C.frame, x, QY + 1.26, PZ)); pane(x + e * 0.022, QY + 1.26, PZ, e * Math.PI / 2, 0.28, 6.2); }
    }
    // ---- the town, two rows up the slope, and a cottage beside the post office
    const T1 = 1.88, T2 = 2.55, W = [0xe8c1b0, 0xecd292, 0xcfdde6, 0xcbc2ae];
    [[-2.75, 0, -1.2, 1.2, 0.94], [-1.62, 1, -1.0, 1.34, 1.04], [1.0, 2, -1.05, 1.3, 1.0], [2.16, 0, -1.3, 1.12, 0.96]].forEach(([x, c, z, h, w], k) => house(x, z, top(x, z) - 0.05, w, h, W[c], k));
    [[-1.42, 3, -2.75, 1.2, 0.92], [-0.28, 2, -3.05, 1.55, 1.0], [0.92, 1, -2.75, 1.26, 1.06], [2.12, 3, -3.0, 1.42, 0.92]].forEach(([x, c, z, h, w], k) => house(x, z, top(x, z) - 0.05, w, h, W[c], k + 5));
    house(1.55, 0.42, QY - 0.02, 1.15, 0.72, W[3], 11, 1);
    for (let k = 0; k < 7; k++) g.add(box(0.42, 0.08, 0.2, C.stone, 0.42, QY + 0.02 + k * 0.095, -0.05 - k * 0.13));                            // steps up to the town
    for (let k = 0; k < 13; k++) { const u = k / 12, x = 0.45 + u * 3.0, z = -1.9 - Math.sin(u * 2.6) * 0.5; g.add(cyl(0.16, 0.18, 0.05, 6, C.stone, x, top(x, z) + 0.01, z)); }   // the lane to the mill

    // ---- quay, pier, boat
    for (let k = 0; k < 13; k++) g.add(box(0.46, 0.11, 0.2, C.kerb, -3.26 + k * 0.48, QY + 0.05, 1.5, 0.1));
    g.add(box(6.3, 1.6, 0.16, C.stone, -0.32, QY - 0.82, 1.56, 0.06), box(0.62, 1.5, 2.3, C.stone, 2.2, QY - 0.88, 2.6, 0.08), box(0.68, 0.08, 2.34, C.kerb, 2.2, QY - 0.1, 2.6, 0.1));
    for (let k = 0; k < 5; k++) g.add(cyl(0.05, 0.06, 0.2, 6, 0x3b3f4a, -2.9 + k * 1.3, QY + 0.18, 1.42));
    g.add(box(0.26, 0.22, 0.26, 0xa8814f, 2.3, QY + 0.05, 3.3), box(0.2, 0.18, 0.2, C.wood, 2.06, QY + 0.03, 3.42), cyl(0.1, 0.11, 0.2, 7, 0xa8814f, 0.95, QY + 0.1, 1.2), cyl(0.1, 0.11, 0.2, 7, C.wood, 1.2, QY + 0.1, 1.22));
    const boat = new THREE.Group();
    boat.add(box(0.36, 0.16, 0.8, 0x2f7fc0, 0, 0.05, 0), box(0.24, 0.16, 0.24, 0x2f7fc0, 0, 0.06, 0.48), box(0.4, 0.04, 0.84, C.white, 0, 0.14, 0), box(0.3, 0.03, 0.12, C.wood, 0, 0.17, -0.1), cyl(0.018, 0.022, 0.95, 5, C.wood, 0, 0.6, 0.12));
    fuse(boat); boat.position.set(1.5, SEA, 2.55); g.add(boat);

    // ---- the hill, its waterfall and the stream
    const HX = -3.35, HZ = -3.0, HY = top(HX, HZ) - 0.2;
    for (const [r0, r1, h, y, ox, oz] of [[1.72, 1.4, 1.35, 0, 0, 0], [1.42, 1.08, 1.35, 1.2, -0.08, -0.12], [1.1, 0.88, 1.2, 2.4, 0.06, -0.2]]) {
      const m = fMesh(jitter(new THREE.CylinderGeometry(r1, r0, h, 9, 2), 0.3, 0.12), C.rock, 0.22); m.position.set(HX + ox, HY + y + h / 2, HZ + oz); g.add(m);
    }
    { const cap = blob(1.22, C.grass, HX + 0.06, HY + 3.68, HZ - 0.2, 0.2, 0.25); cap.scale.y = 0.4; g.add(cap); }
    for (let k = 0; k < 11; k++) { const a = rnd(k) * 6.283, u = rnd(k + 20); if (Math.abs(a - 1.4) < 0.5) continue; const r = 1.55 - u * 0.55; g.add(blob(0.2 + rnd(k + 40) * 0.12, k % 2 ? C.dark : C.grass, HX + Math.cos(a) * r, HY + 0.5 + u * 2.7, HZ + Math.sin(a) * r)); }
    tree(HX - 0.45, HZ - 0.4, 0.8, HY + 3.95); tree(HX + 0.5, HZ - 0.15, 0.65, HY + 3.95); tree(HX + 0.1, HZ - 0.75, 0.7, HY + 3.9);
    const fallMat = new THREE.MeshLambertMaterial({ color: 0xd9f0f2, emissive: 0x4f7f92, emissiveIntensity: 0.35, flatShading: true });
    const FX = HX + 0.12, fall = (y0, y1, z0, z1) => { const h = y0 - y1, m = lit(new THREE.BoxGeometry(0.3, Math.hypot(h, z1 - z0), 0.07), fallMat, FX, (y0 + y1) / 2, (z0 + z1) / 2); m.rotation.x = -Math.atan2(z1 - z0, h); return m; };
    const fallTop = HY + 3.3, poolY = HY + 1.3, F0 = HZ + 0.86, F1 = HZ + 1.16, F2 = HZ + 1.46, F3 = HZ + 1.74, foot = top(FX, F3) + 0.03;
    g.add(fall(fallTop, poolY, F0, F1), fall(poolY, foot, F2, F3));
    { const pool = cyl(0.42, 0.34, 0.12, 9, C.shade, FX, poolY - 0.02, F1 + 0.14); pool.scale.z = 0.6; g.add(pool); }
    const run = []; for (let k = 0; k <= 9; k++) { const u = k / 9, x = FX - u * 1.55 - Math.sin(u * 5) * 0.14, z = F3 + u * 2.05; run.push([x, z]); }
    const wet = []; for (let k = 0; k < 9; k++) { const [a, b] = run[k], [c, d] = run[k + 1], w = 0.13 + k * 0.006, y = Math.max(top(a, b), SEA) + 0.05, y2 = Math.max(top(c, d), SEA - 0.05) + 0.05; wet.push(a - w, y, b, c - w, y2, d, a + w, y, b, a + w, y, b, c - w, y2, d, c + w, y2, d); }
    { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(wet, 3)); geo.computeVertexNormals(); g.add(lit(geo, fallMat)); }
    const drops = flock(new THREE.BoxGeometry(0.07, 0.2, 0.05), 16, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x8fb4c0, emissiveIntensity: 0.4 })); g.add(drops.mesh);

    // ---- the windmill
    const MX = 3.7, MZ = -3.05, MY = top(MX, MZ) - 0.06;
    g.add(cyl(0.4, 0.62, 1.9, 10, C.stone, MX, MY + 0.95, MZ, 0.14), fMesh(new THREE.ConeGeometry(0.5, 0.55, 10), C.white, 0.06).translateX(MX).translateY(MY + 2.16).translateZ(MZ), box(0.26, 0.46, 0.06, 0x4f6b5a, MX, MY + 0.26, MZ + 0.6));
    pane(MX, MY + 1.15, MZ + 0.53, 0, 0.14, 4.4);
    const sails = new THREE.Group(); sails.add(cyl(0.08, 0.08, 0.2, 7, C.wood).rotateX(Math.PI / 2));
    for (let k = 0; k < 4; k++) { const arm = new THREE.Group(); arm.add(box(0.05, 1.35, 0.04, C.wood, 0, 0.68, 0)); for (let j = 0; j < 7; j++) arm.add(box(0.24, 0.03, 0.02, 0xe6dcc4, 0.13, 0.36 + j * 0.15, 0)); arm.add(box(0.03, 0.98, 0.02, 0xe6dcc4, 0.25, 0.83, 0)); arm.rotation.z = k * Math.PI / 2; sails.add(arm); }
    fuse(sails); sails.position.set(MX, MY + 1.98, MZ + 0.62); g.add(sails);

    // ---- the lighthouse on its islet
    const KX = 4.75, KZ = 2.75, KY = SEA + 0.42;
    { const r = fMesh(jitter(new THREE.CylinderGeometry(0.85, 1.3, 1.6, 10, 2), 0.22), C.rock, 0.2); r.position.set(KX, KY - 0.8, KZ); const t = blob(0.86, C.grass, KX, KY - 0.02, KZ, 0.2, 0.18); t.scale.y = 0.24; g.add(r, t); }
    for (let k = 0; k < 5; k++) { const a = 0.42 - k * 0.035, h = 0.52; g.add(cyl(a - 0.035, a, h, 12, k % 2 ? C.red : C.white, KX, KY + 0.12 + h * (k + 0.5), KZ, 0.04)); }
    g.add(cyl(0.4, 0.36, 0.09, 12, 0x24252c, KX, KY + 2.76, KZ), cyl(0.24, 0.24, 0.04, 10, 0x24252c, KX, KY + 3.12, KZ), box(0.2, 0.36, 0.05, C.frame, KX, KY + 0.36, KZ + 0.42));
    { const dome = fMesh(new THREE.SphereGeometry(0.27, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), C.red, 0.08); dome.position.set(KX, KY + 3.12, KZ); g.add(dome); }
    const lampMat = emis(0xffe9a0, 0.4), lamp = lit(new THREE.CylinderGeometry(0.17, 0.17, 0.3, 8), lampMat, KX, KY + 2.95, KZ); g.add(lamp);
    const beamGeo = new THREE.ConeGeometry(0.55, 4.6, 14, 1, true); beamGeo.translate(0, -2.3, 0); beamGeo.rotateX(-Math.PI / 2);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xffe7a8, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false }), beam = lit(beamGeo, beamMat, KX, KY + 2.95, KZ); g.add(beam);
    // Hester: only a rock arch, most of the time
    { const at = (r, x, y, z, sy = 1) => { const m = blob(r, C.shade, KX - 1.2 + x, SEA + y, KZ + 0.05 + z, 0.2, 0.3); m.scale.y = sy; return m; };
      g.add(at(0.27, -0.38, -0.3, 0, 2.6), at(0.25, 0.32, -0.3, 0, 2.6), at(0.4, -0.2, 0.62, 0, 0.8), at(0.38, 0.2, 0.62, 0, 0.8)); const moss = blob(0.42, C.grass, KX - 1.2, SEA + 0.92, KZ + 0.03, 0.2, 0.2); moss.scale.y = 0.3; g.add(moss); }
    const eyes = flock(new THREE.SphereGeometry(0.055, 6, 5), 2, new THREE.MeshBasicMaterial({ color: 0xf4e3a8 })); g.add(eyes.mesh);

    // ---- the tall stack and the small house at its foot
    const SX = -3.0, SZ = 4.35;
    { let y = BED - 0.1; for (const [r, h, ox, oz] of [[0.86, 0.9, 0, 0], [0.76, 0.75, 0.08, 0.02], [0.8, 0.62, -0.05, 0.04], [0.64, 0.8, 0.04, -0.03], [0.72, 0.6, -0.03, 0.02]]) { const m = fMesh(jitter(new THREE.CylinderGeometry(r * 0.94, r, h + 0.08, 7), 0.2, 0.06), C.rock, 0.24); m.position.set(SX + ox, y + h / 2, SZ + oz); m.rotation.y = y * 3; g.add(m); y += h; }
      const cap = blob(0.8, C.grass, SX, y + 0.02, SZ, 0.2, 0.22); cap.scale.y = 0.3; g.add(cap); tree(SX - 0.34, SZ - 0.1, 0.72, y + 0.1); tree(SX + 0.3, SZ + 0.12, 0.62, y + 0.1); tree(SX + 0.05, SZ - 0.38, 0.8, y + 0.1); }
    { const m = fMesh(jitter(new THREE.CylinderGeometry(0.38, 0.5, 1.75, 7, 2), 0.16), C.rock, 0.2); m.position.set(SX + 1.2, BED + 0.82, SZ - 0.1); const t = blob(0.42, C.grass, SX + 1.2, BED + 1.72, SZ - 0.1); t.scale.y = 0.34; g.add(m, t); }
    const DX = -3.05, DZ = 5.72;
    g.add(box(1.2, 1.62, 0.92, 0xa9a397, DX, BED + 0.78, DZ, 0.12), roof(1.4, 1.14, 0.56, 0, 0x3d4552, DX, BED + 1.58, DZ), box(0.16, 0.34, 0.16, 0x8f897d, DX + 0.36, BED + 2.05, DZ));
    const deepMat = emis(0xd9893f, 0), deepAt = [DX, -0.22, DZ + 0.475], deep = lit(new THREE.PlaneGeometry(0.34, 0.36), deepMat, ...deepAt); g.add(deep);
    g.add(box(0.44, 0.05, 0.05, 0x7d776b, DX, -0.44, DZ + 0.48), box(0.035, 0.36, 0.03, 0x5a5a58, DX, -0.22, DZ + 0.49), box(0.34, 0.035, 0.03, 0x5a5a58, DX, -0.22, DZ + 0.49));
    const deepGlow = glow(0xffa04a, 0, 5, 2); deepGlow.position.set(DX, -0.2, DZ + 0.85); deepGlow.userData.glow = 40; g.add(deepGlow);

    // ---- dressing: rocks in the shallows, trees round the back, a wall, a small landing on the north side
    for (let k = 0; k < 40; k++) { const x = (rnd(k + 60) - 0.5) * 12.6, z = (rnd(k + 160) - 0.5) * 12.6; const f = inland(x, z); if (f > -0.03 || (z > 3.4 && x > -2 && x < 3.4) || (Math.abs(x - DX) < 1 && z > 4.6) || (Math.abs(x - 2.2) < 0.7 && z < 4)) continue; const r = 0.12 + rnd(k + 260) * 0.24; g.add(blob(r, k % 3 ? C.shade : C.rock, x, top(x, z) + r * 0.3, z)); }
    [[-4.4, -0.7, 0.95], [-4.75, -1.9, 1.1], [-3.95, 0.25, 0.8], [3.1, -1.5, 1.05], [3.9, -1.2, 1.15], [4.35, -2.2, 0.95], [3.5, 0.0, 0.9], [2.75, -3.9, 1.0], [-1.2, -4.3, 1.0], [-2.1, -4.45, 0.8], [0.3, -4.5, 1.05], [1.3, -4.35, 0.85], [2.95, -2.35, 0.7], [-0.05, -1.75, 0.7], [3.35, 0.75, 0.7], [4.3, -0.3, 0.8]].forEach(([x, z, s]) => { if (inland(x, z) > 0.04) tree(x, z, s); });
    scatter(g, 70, 5, (x, z) => (inland(x, z) > 0.1 && z < 0.1 ? top(x, z) : null), r => (r > 0.75 ? bloom(r > 0.88 ? 0xf6f1e4 : 0xf0b84a) : tuft(C.dark, 0.8)));
    g.add(box(0.5, 0.07, 1.0, C.wood, 0.7, SEA + 0.16, -5.5), cyl(0.04, 0.04, 1.1, 5, C.wood, 0.5, SEA - 0.3, -5.9), cyl(0.04, 0.04, 1.1, 5, C.wood, 0.9, SEA - 0.3, -5.9));
    // a hollow in the right-hand cut face, with light in it
    { const hole = lit(new THREE.CircleGeometry(0.62, 14), new THREE.MeshBasicMaterial({ color: 0x0c1c22 }), S + 0.012, -1.62, 0.6); hole.rotation.y = Math.PI / 2; hole.scale.set(1.25, 0.82, 1); g.add(hole); }
    const caveMat = emis(0x4fd0c4, 1.6), cave = lit(new THREE.PlaneGeometry(1.25, 0.075), caveMat, S + 0.022, -1.83, 0.6); cave.rotation.y = Math.PI / 2; g.add(cave);

    // ---- windows: one draw for all of them, each with its own colour
    const glass = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), panes.length); glass.frustumCulled = false; glass.userData.noShadow = true; g.add(glass);
    const OFF = new THREE.Color(0x3b5466), ON = new THREE.Color(1.55, 0.72, 0.2), tone = new THREE.Color(), o = new THREE.Object3D();
    panes.forEach(([x, y, z, ry, s], i) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(s, s * 1.22, 1); o.updateMatrix(); glass.setMatrixAt(i, o.matrix); glass.setColorAt(i, OFF); });
    const doorGlow = glow(0xffb765, 0, 6, 2); doorGlow.position.set(PX, QY + 1.0, PZ + 1.35); doorGlow.userData.glow = 60; g.add(doorGlow);

    // ---- the sea: a clear slab whose top is the tide
    const seaGeo = new THREE.BoxGeometry(2 * S - 0.04, 1, 2 * S - 0.04, 16, 1, 16); seaGeo.translate(0, 0.5, 0);
    { const p = seaGeo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5 && Math.abs(p.getX(i)) < S - 0.1 && Math.abs(p.getZ(i)) < S - 0.1) p.setY(i, 1 + (hash2(Math.round(p.getX(i) * 10), Math.round(p.getZ(i) * 10)) - 0.5) * 0.035); }
    const seaMat = new THREE.MeshLambertMaterial({ color: 0x2a86a8, flatShading: true, transparent: true, opacity: 0.6 }), DAY = new THREE.Color(0x1b84b4), DUSK = new THREE.Color(0x12336c);
    const sea = lit(seaGeo, seaMat, 0, BED, 0); g.add(sea);
    const RING = 56, ripple = flock(new THREE.BoxGeometry(0.2, 0.015, 0.05), RING, new THREE.MeshBasicMaterial({ color: 0xbfe0ee })); g.add(ripple.mesh);

    // ---- Nell: one figure standing, one astride the broom, and a head that turns
    const coat = grp => { const c = fMesh(new THREE.CylinderGeometry(0.13, 0.27, 0.44, 9), 0xf7b03f, 0.08); c.position.y = 0.42; grp.add(c, box(0.2, 0.17, 0.09, 0x5f331b, 0.2, 0.36, 0.1), box(0.05, 0.4, 0.03, 0x5f331b, 0.02, 0.48, 0.19).rotateZ(0.6)); for (let k = 0; k < 3; k++) grp.add(box(0.035, 0.035, 0.03, 0x5a3a1c, -0.04, 0.32 + k * 0.1, 0.24 - k * 0.035)); return grp; };
    const boots = (grp, x, y, z) => grp.add(box(0.07, 0.17, 0.08, 0x403742, x, y + 0.14, z), box(0.1, 0.11, 0.16, 0x7e4224, x, y + 0.04, z + 0.02));
    const stand = coat(new THREE.Group()); boots(stand, -0.08, 0, 0); boots(stand, 0.08, 0, 0); stand.add(box(0.07, 0.28, 0.09, 0xf7b03f, -0.19, 0.46, 0.02).rotateZ(-0.25), box(0.07, 0.24, 0.09, 0xf7b03f, 0.17, 0.5, 0.1).rotateX(-0.9), box(0.06, 0.06, 0.06, 0xfad9a3, 0.17, 0.47, 0.25));
    const ride = coat(new THREE.Group()); boots(ride, -0.17, 0.0, 0.1); boots(ride, 0.17, 0.0, 0.1); ride.add(box(0.07, 0.07, 0.3, 0xf7b03f, -0.15, 0.5, 0.18), box(0.06, 0.06, 0.06, 0xfad9a3, -0.14, 0.48, 0.35), box(0.07, 0.07, 0.26, 0xf7b03f, 0.19, 0.55, 0.16).rotateX(-0.3), box(0.06, 0.06, 0.06, 0xfad9a3, 0.19, 0.6, 0.3));
    { const broom = new THREE.Group(); const stick = cyl(0.022, 0.026, 1.35, 5, C.wood, 0, 0, 0); stick.rotation.x = Math.PI / 2; const straw = fMesh(new THREE.ConeGeometry(0.14, 0.46, 7), 0xd9b25c, 0.2); straw.rotation.x = Math.PI / 2; straw.position.z = -0.8; broom.add(stick, straw, cyl(0.06, 0.06, 0.05, 7, C.red, 0, 0, -0.58).rotateX(Math.PI / 2)); broom.rotation.x = -0.42; broom.position.set(-0.02, 0.24, 0.08); ride.add(broom); }
    const head = new THREE.Group();
    { head.add(box(0.21, 0.2, 0.2, 0xfad9a3, 0, 0.12, 0.01, 0.03), box(0.26, 0.2, 0.2, 0x7d411e, 0, 0.12, -0.06, 0.1), box(0.23, 0.05, 0.05, 0x7d411e, 0, 0.2, 0.1), box(0.03, 0.035, 0.02, 0x2a2233, -0.05, 0.12, 0.115), box(0.03, 0.035, 0.02, 0x2a2233, 0.05, 0.12, 0.115), cyl(0.17, 0.19, 0.09, 8, 0xf65f2e, 0, -0.01, 0.01), box(0.07, 0.2, 0.04, 0xf65f2e, 0.08, -0.12, 0.15), box(0.07, 0.24, 0.04, 0xf65f2e, -0.07, -0.13, -0.17));
      const brim = cyl(0.33, 0.35, 0.035, 11, 0x175770, 0, 0.245, 0), cone = fMesh(new THREE.ConeGeometry(0.185, 0.4, 9), 0x175770, 0.12), tip = fMesh(new THREE.ConeGeometry(0.075, 0.26, 7), 0x175770, 0.12); brim.rotation.x = -0.08; cone.position.set(0, 0.44, -0.02); tip.position.set(0.1, 0.66, -0.04); tip.rotation.z = -0.95; head.add(brim, cone, tip, cyl(0.178, 0.186, 0.055, 9, 0xe3a648, 0, 0.29, -0.01)); }
    fuse(stand); fuse(ride); fuse(head); const nell = new THREE.Group(); nell.add(stand, ride, head); head.position.y = 0.68; dyn(nell); g.add(nell);
    const letter = dyn(box(0.24, 0.16, 0.02, 0xfffdf4, 0, 0, 0, 0)); g.add(letter);

    // ---- Old Lowwater: a rock until the tide is out
    const OX = 0.75, OZ = 4.45, old = new THREE.Group(), shell = new THREE.Group(), face = new THREE.Group();
    [[1.22, 0.56, 0], [0.92, 0.5, 0.42], [0.58, 0.5, 0.8]].forEach(([r, h, y], k) => { const c = fMesh(jitter(new THREE.CylinderGeometry(r * 0.42, r, h, 12), 0.05), 0x90714f, 0.2); c.position.y = y + h / 2; const rim = cyl(r * 1.02, r * 0.95, 0.09, 12, 0xad885c, 0, y + 0.02, 0, 0.15); rim.rotation.y = k; shell.add(c, rim); });
    for (let k = 0; k < 14; k++) { const a = rnd(k + 5) * 6.283, t = k % 3, r = [1.02, 0.74, 0.44][t]; shell.add(blob(0.06 + rnd(k) * 0.03, k % 4 ? 0xe9e2d0 : 0x5f7a30, Math.cos(a) * r, [0.22, 0.62, 1.02][t], Math.sin(a) * r)); }
    for (const [x, z] of [[-0.6, 0.55], [0.6, 0.55], [-0.6, -0.55], [0.6, -0.55]]) shell.add(cyl(0.19, 0.24, 1.5, 7, 0xb8956d, x, -0.7, z));
    { const h = fMesh(new THREE.IcosahedronGeometry(0.34, 2), 0xf4d091, 0.05); h.scale.set(1.12, 0.82, 1); const lidL = fMesh(new THREE.SphereGeometry(0.05, 6, 5), 0x1d1a20, 0), lidR = fMesh(new THREE.SphereGeometry(0.05, 6, 5), 0x1d1a20, 0); lidL.position.set(-0.16, 0.05, 0.29); lidR.position.set(0.16, 0.05, 0.29); const neck = cyl(0.16, 0.2, 0.6, 7, 0xe3bd80); neck.rotation.x = Math.PI / 2; neck.position.set(0, -0.04, -0.4); face.add(h, lidL, lidR, neck); }
    fuse(shell); fuse(face); const turn = new THREE.Group(); turn.add(face); old.add(shell, turn); old.position.set(OX, 0, OZ); dyn(old); g.add(old);
    // Mrs Wicklow among the chimney pots
    const wick = new THREE.Group(); { const b = fMesh(new THREE.IcosahedronGeometry(0.2, 1), 0x4a403a, 0.15); b.scale.y = 1.15; b.position.y = 0.2; wick.add(b, cyl(0.17, 0.18, 0.09, 8, 0xf7d69f, 0, 0.33, 0), box(0.06, 0.06, 0.04, 0xb8463a, 0, 0.32, 0.17), box(0.035, 0.03, 0.02, 0xff8a3d, -0.06, 0.42, 0.13), box(0.035, 0.03, 0.02, 0xff8a3d, 0.06, 0.42, 0.13), cyl(0.15, 0.15, 0.13, 8, 0x4a403a, 0, 0.42, 0), cyl(0.15, 0.12, 0.2, 8, 0xc15b29, 0, 0.57, 0), cyl(0.17, 0.17, 0.045, 8, 0xc15b29, 0, 0.67, 0)); }
    fuse(wick); wick.position.set(1.0, 0, -1.0); wick.scale.setScalar(0.92); g.add(wick);

    // ---- daylight: the island has its own copy of the facet material, so that it alone can go from gold to violet
    bake(g);
    const dayMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }); dayMat.onBeforeCompile = facetMat.onBeforeCompile;
    g.traverse(m => { if (m.isMesh && m.material === facetMat) m.material = dayMat; });
    const GOLD = new THREE.Color(1.1, 1.0, 0.86), VIOLET = new THREE.Color(0.5, 0.5, 0.86);

    const seg = (t, a, b) => smooth((t - a) / (b - a));
    const DOOR = [PX + 0.1, QY + 0.02, PZ + 1.12], STOP = [2.75, 1.5, 4.3], A = [0.6, 3.6, 2.4], B = [1.6, 3.5, 1.2], P = new THREE.Vector3(), Q = new THREE.Vector3();
    const path = (u, back, out) => { const c = back ? B : A, w = 1 - u; return out.set(w * w * DOOR[0] + 2 * w * u * c[0] + u * u * STOP[0], w * w * DOOR[1] + 2 * w * u * c[1] + u * u * STOP[1], w * w * DOOR[2] + 2 * w * u * c[2] + u * u * STOP[2]); };
    const toOld = Math.atan2(OX - STOP[0], OZ - STOP[2]), toHouse = Math.atan2(DX - STOP[0], DZ - STOP[2]), mix = (a, b, u) => a + (b - a) * u, near = (a, b) => a + ((b - a + Math.PI * 3) % (Math.PI * 2) - Math.PI);
    return {
      group: g,
      animate(time) {
        const t = ((time + 18) % L + L) % L;                                             // held still, this is second 18: the picture to keep
        const dusk = seg(t, 2.6, 6.2) * (1 - seg(t, 20.4, 23.8)), out = seg(t, 3, 6.2) * (1 - seg(t, 20.2, 23.6)), tide = mix(SEA, LOW, out) + Math.sin(time * 1.1) * 0.012;
        dayMat.color.lerpColors(GOLD, VIOLET, dusk); fallMat.color.setHex(0xd9f0f2).multiplyScalar(1 - dusk * 0.42);
        sea.scale.y = tide - BED; seaMat.color.lerpColors(DAY, DUSK, dusk); seaMat.opacity = 0.7 + dusk * 0.04;
        boat.position.y = tide - 0.02; boat.rotation.z = Math.sin(time * 1.3) * 0.05;
        // windows come on one by one, the post office last, and go out as the sky warms
        panes.forEach((p, i) => { const k = seg(t, p[5], p[5] + 0.5) * (1 - seg(t, 20.6 + rnd(i) * 2.2, 21.1 + rnd(i) * 2.2)); glass.setColorAt(i, tone.lerpColors(OFF, ON, k)); }); glass.instanceColor.needsUpdate = true;
        doorGlow.intensity = 1.9 * seg(t, 5.7, 6.4) * (1 - seg(t, 21.2, 22.6));
        lampMat.emissiveIntensity = 0.3 + dusk * 2.4; beamMat.opacity = dusk * 0.075; beam.rotation.y = time * 0.5;
        sails.rotation.z = -time * 0.32;
        for (let k = 0; k < 16; k++) { const u = fract(time * 0.55 + k / 16), two = k % 2, y0 = two ? poolY : fallTop, y1 = two ? foot : poolY, z0 = two ? F2 : F0, z1 = two ? F3 : F1, e = u * u * 0.6 + u * 0.4; drops.set(k, FX + (rnd(k) - 0.5) * 0.2, mix(y0, y1, e), mix(z0, z1, e) + 0.06, 0, 0, 0, smooth(u * 8) * smooth((1 - u) * 8)); } drops.done();
        // the rock stands, looks, takes the letter, nods, looks round, settles
        const up = seg(t, 9.2, 11.6) * (1 - seg(t, 20.2, 22.8)), peek = seg(t, 10.8, 12) * (1 - seg(t, 20, 21.3)), look = seg(t, 16.9, 17.9) * (1 - seg(t, 19.6, 20.6)), shift = Math.sin(seg(t, 14.5, 15.3) * Math.PI) * 0.09;
        old.position.y = BED + 0.62 + up * 0.72 - shift; old.rotation.z = Math.sin(seg(t, 9.2, 11.6) * Math.PI * 2) * 0.05 + shift * 0.5;
        const faceNell = Math.atan2(STOP[0] - OX, STOP[2] - OZ) - 0.75; turn.rotation.y = mix(faceNell, -1.12, look); turn.position.y = 0.02 - Math.sin(seg(t, 14.0, 14.7) * Math.PI) * 0.1;
        face.position.set(0, 0.12, mix(0.35, 1.32, peek)); face.rotation.x = -0.24 * peek * (1 - look);
        // Nell
        const go = seg(t, 6.3, 9.4), back = seg(t, 20.4, 23.1), u = go * (1 - back), flying = t > 6.2 && t < 23.15;
        path(u, t > 15, P); path(Math.min(1, u + 0.02), t > 15, Q);
        let ry = flying ? Math.atan2(Q.x - P.x, Q.z - P.z) + (t > 15 ? Math.PI : 0) : 0;
        const settle = seg(t, 8.7, 9.6), leave = seg(t, 20.1, 20.9); if (t > 8.7 && t < 20.9) ry = mix(near(toOld, ry), toOld, settle * (1 - leave)); if (t > 22.6) ry = mix(near(0, ry), 0, seg(t, 22.7, 23.6));
        if (flying && t < 6.9) ry = mix(0, near(0, ry), seg(t, 6.2, 6.9));
        const hop = Math.sin(seg(t, 5.9, 6.35) * Math.PI) * -0.07, bob = flying ? Math.sin(time * 1.9) * 0.05 * u : 0, big = mix(1.02, 1.5, u);
        nell.position.set(P.x, P.y + hop + bob, P.z); nell.rotation.set(flying ? -0.16 * Math.sin(Math.PI * u) * (t > 15 ? 0.6 : 1) : 0, ry, flying ? Math.sin(u * Math.PI * 2) * 0.16 : 0, "YXZ"); nell.scale.setScalar(big);
        stand.visible = !flying; ride.visible = flying;
        head.rotation.set(mix(seg(t, 9, 10) * (1 - seg(t, 19.6, 20.4)) * 0.06, -0.16, look), look * (toHouse - toOld - 0.25), 0);
        // the letter: in her hand, held out, taken; a new one as she turns at the door
        const give = seg(t, 12, 13.1), taken = seg(t, 13.5, 14.3), fresh = t > 20 ? seg(t, 23.2, 23.8) : 1;
        P.set(0.19, flying ? 0.68 : 0.55, flying ? 0.34 : 0.3).multiplyScalar(big).applyEuler(nell.rotation).add(nell.position);
        const ha = old.rotation.y + turn.rotation.y; Q.set(OX + Math.sin(ha) * 1.72, old.position.y + 0.34, OZ + Math.cos(ha) * 1.72); P.lerp(Q, give);
        P.x -= Math.sin(ha) * 0.7 * taken; P.z -= Math.cos(ha) * 0.7 * taken; P.y -= taken * 0.1;
        letter.position.copy(P); letter.rotation.set(-0.3, ry + 0.3, Math.sin(time * 2) * 0.05); letter.scale.setScalar(Math.max(0.001, (t > 20 ? fresh : 1 - seg(t, 13.9, 14.4)) * mix(0.85, 1.35, u)));
        // one ring across the water, and when it reaches the little house, the window
        const r = 1.25 + seg(t, 15.0, 17.6) * 5.2, fade = seg(t, 14.9, 15.2) * (1 - seg(t, 16.7, 17.7));
        for (let k = 0; k < RING; k++) { const a = k / RING * Math.PI * 2, x = OX + Math.cos(a) * r, z = OZ + Math.sin(a) * r, ok = fade > 0 && Math.abs(x) < S - 0.15 && Math.abs(z) < S - 0.15 && inland(x, z) < -0.03 && Math.hypot(x - KX, z - KZ) > 1.35 && Math.hypot(x - SX, z - SZ) > 0.95 && !(Math.abs(x - 2.2) < 0.4 && z < 3.8); ripple.set(k, x, tide + 0.02, z, 0, -a + Math.PI / 2, 0, ok ? fade * (0.7 + r * 0.22) : 0); } ripple.done();
        const under = seg(t, 16.3, 17.2) * (1 - seg(t, 20, 21.4)) * (0.94 + Math.sin(time * 5) * 0.06); deepMat.emissiveIntensity = under * 6; deepGlow.intensity = under * 0.7;
        // the third chimney pot turns her head; the arch opens her eyes, once
        wick.rotation.y = Math.sin(seg(t, 7.4, 8.2) * Math.PI / 2) * 0.9 * (1 - seg(t, 10.5, 11.3)) - seg(t, 17.2, 18) * 0.7 * (1 - seg(t, 20, 21)); wick.position.y = top(1.0, -1.05) + 1.72 - 0.42 * (1 - dusk);
        const open = seg(t, 18.6, 18.9) * (1 - seg(t, 19.6, 19.9)); for (const e of [0, 1]) eyes.set(e, KX - 1.33 + e * 0.27, SEA + 0.66, KZ + 0.42, 0, 0, 0, open); eyes.done();
        caveMat.emissiveIntensity = 1.3 + Math.sin(time * 0.9) * 0.4;
      }
    };
  }
