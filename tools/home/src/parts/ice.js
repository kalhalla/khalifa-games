  // FREYA — a frozen lake before Winterhall. Freya skates the shore and each lantern lights as she passes, Piko the penguin sliding
  // after her on his belly. Their sparks wake the great fire; its light goes to the ice mirror and on to the frozen bell, which
  // sheds its ice and rings; the hall lights up, she spins, Piko hops. Then the wind blows it all out and she sets off again.
  function buildIce() {
    const g = blockBase([[0.3, 0xf2f6fb], [0.75, 0x9fe0ea], [0.9, 0x55b4d6], [1.1, 0x3590c0]], false);
    const lakeR = a => 4.4 * (1 + 0.13 * Math.sin(2 * a + 1) + 0.09 * Math.sin(3 * a + 2.2));
    const bankH = (x, z) => { const d = Math.hypot(x, z), r = lakeR(Math.atan2(z, x)); return d < r ? 0 : 0.06 + Math.min(1.0, (d - r) * 0.45) * (0.45 + 0.9 * noise2(x * 0.8 + 3, z * 0.8 + 7)); };
    landTop(g, { nx: 40, nz: 40, h: bankH, wall: 0xf2f6fb,
      colour: (hh, x, z) => hh > 0.02 ? 0xf4f8fc : Math.hypot(x, z) < 1.9 ? 0x0c3f54 : Math.hypot(x, z) < 3.2 ? 0x14586e : 0x2a8798 });
    const ICE = 0.712;
    // cracks: pale lines across the lake
    const crack = (x1, z1, x2, z2, w = 0.035) => { const m = box(Math.hypot(x2 - x1, z2 - z1), 0.012, w, 0xcfeef2, (x1 + x2) / 2, ICE, (z1 + z2) / 2, 0.03); m.rotation.y = -Math.atan2(z2 - z1, x2 - x1); m.userData.flat = true; g.add(m); };
    [[-3.4, -1.2, -0.6, 0.3], [-0.6, 0.3, 1.2, 0.1], [1.2, 0.1, 3.5, 1.4], [-0.6, 0.3, -1.1, 2.8], [1.2, 0.1, 1.9, -2.9], [-2.6, 2.2, -1.1, 2.8], [1.9, -2.9, 3.2, -2.4], [-2.2, -2.7, -1.5, -0.8], [0.2, 2.0, 2.4, 2.9]].forEach(q => crack(...q));
    [[-1.8, -0.1, -2.5, 1.1], [0.4, -1.4, 1.5, -1.0], [2.2, 0.7, 2.6, 2.0], [-0.2, 1.4, 0.2, 2.0]].forEach(q => crack(...q, 0.02));
    // snow lying on the ice
    for (const [sx, sz, r, e, ry] of [[-3.0, -2.5, 0.6, 1.6, 0.4], [3.4, -1.3, 0.5, 1.6, 0.3]]) {
      const sh = cyl(r, r * 1.04, 0.035, 9, 0xf6fafd, sx, ICE + 0.012, sz, 0.03); sh.scale.set(e, 1, 1); sh.rotation.y = ry; sh.userData.flat = true; g.add(sh);
    }
    // frosted trees crowd the banks, a few still holding russet leaves
    const frost = r => { const t = new THREE.Group(), warm = r > 0.84, s = 0.7 + r * 0.5; t.add(cyl(0.05 * s, 0.08 * s, 0.5 * s, 5, 0x5a4b44, 0, 0.25 * s, 0));
      t.add(blob(0.36 * s, warm ? 0xe2b094 : 0xf4f8fc, 0, 0.72 * s, 0, 0.1, 0.3), blob(0.25 * s, warm ? 0xf0d2bc : 0xdfeaf2, 0.22 * s, 0.6 * s, 0.1 * s, 0.1, 0.3), blob(0.22 * s, warm ? 0xd99a78 : 0xffffff, -0.18 * s, 0.62 * s, -0.14 * s, 0.1, 0.3)); return t; };
    scatter(g, 38, 31, (x, z) => { const hh = bankH(x, z); return hh > 0.3 && !(z > 3 && x > -3.4 && x < 3.4 && hash2(Math.round(x * 9), 3) > 0.12) && Math.hypot(x + 0.3, z - 5.2) > 1.7 && !(Math.abs(x - 0.2) < 2.9 && z < -3) && Math.hypot(x + 5.3, z + 1.9) > 1 && Math.hypot(x + 4.9, z - 4.6) > 0.8 && !(x > 2.6 && z > 2.2) && !(x < -3.2 && z < -3.4) ? 0.7 + hh - 0.04 : null; }, frost);
    scatter(g, 26, 57, (x, z) => { if (Math.abs(x - 0.2) < 1.2 && z < 0) return null; const d = Math.hypot(x, z), r = lakeR(Math.atan2(z, x)); return d > r - 0.5 && d < r + 0.25 ? 0.7 + bankH(x, z) : null; }, r => tuft(r > 0.75 ? 0xc98a6a : 0xdfeaf2, 1.1));
    // a dark crag at the back, snow on its ledges
    const crag = grp(-4.7, 0.7 + bankH(-4.7, -4.9), -4.9);
    crag.add(blob(1.1, 0x54463e, 0, 0.7, 0, 0.2, 0.4), blob(0.8, 0x463a36, 0.8, 0.5, 0.4, 0.2, 0.4), blob(0.7, 0x6a5a4e, -0.3, 1.5, -0.1, 0.2, 0.4), blob(0.45, 0x3c3330, 0.3, 2.1, 0, 0.2, 0.4),
      blob(0.5, 0xf6fafd, -0.3, 1.98, -0.1, 0.08, 0.3), blob(0.34, 0xf6fafd, 0.3, 2.42, 0, 0.08, 0.3), blob(0.5, 0xf6fafd, 0.9, 1.05, 0.4, 0.08, 0.3));
    crag.children.slice(4).forEach(o => { o.scale.y = 0.45; });
    g.add(crag);
    // ice spires standing in the lake
    for (const [px, pz, hh] of [[-3.1, -2.7, 1.3], [-2.75, -3.0, 0.8], [-3.45, -2.95, 0.6]]) {
      const sp = fMesh(new THREE.ConeGeometry(hh * 0.2, hh, 5), 0xaee6f2, 0.2); sp.position.set(px, ICE + hh / 2, pz); sp.rotation.z = (px % 1) * 0.2; g.add(sp);
    }
    // a hut with a lit window and a lantern on the near bank
    const HX = 4.6, HZ = 4.5, HY = 0.7 + bankH(HX, HZ) - 0.05;
    g.add(box(1.0, 0.6, 0.8, 0x6b5446, HX, HY + 0.3, HZ), pyr(1.3, 0.55, 1.1, 0xf6fafd, HX, HY + 0.6, HZ),
      lit(new THREE.BoxGeometry(0.26, 0.24, 0.03), emis(0xffc46b, 2.2), HX - 0.2, HY + 0.32, HZ + 0.41));
    {                                                            // a snowman by the hut
      const sx = 5.65, sz = 5.6, sy = 0.7 + bankH(sx, sz);
      g.add(blob(0.27, 0xffffff, sx, sy + 0.2, sz, 0.06, 0.12), blob(0.2, 0xffffff, sx, sy + 0.55, sz, 0.06, 0.12), blob(0.14, 0xffffff, sx, sy + 0.82, sz, 0.06, 0.12), box(0.3, 0.07, 0.3, 0x7a4fc0, sx, sy + 0.69, sz), box(0.05, 0.05, 0.16, 0xff8a3d, sx, sy + 0.82, sz + 0.16), cyl(0.1, 0.12, 0.16, 6, 0x2a2a3a, sx, sy + 0.99, sz));
    }
    const mix = (a, b, u) => a + (b - a) * u, hs = (k, q) => fract(Math.sin(k * 91.7 + q * 47.3) * 43758.5453);
    // additive light that leaves the canvas alpha alone: the sky is the page behind it, and plain AdditiveBlending would black it out
    const basic = (hex, o = 1, add = true) => new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, ...(add ? { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } : {}) });

    // ---- Winterhall, at the head of the lake, with the frozen bell hung before its doors
    const HALL = [0.2, -5.45], GY = 1.0, STONE = 0xa9c0dc, STONE2 = 0x8ea9cc, GOLD = 0xe9b44c;
    const hall = grp(HALL[0], GY, HALL[1]);
    hall.add(box(5.0, 0.7, 2.3, 0xe6eef6, 0, -0.25, 0.05), box(3.0, 1.7, 1.4, STONE, 0, 0.9, -0.1));
    {
      const roof = new THREE.CylinderGeometry(1.0, 1.0, 3.2, 3); roof.rotateX(Math.PI / 2); roof.rotateY(Math.PI / 2); roof.scale(1, 0.9, 1.0);
      const m = fMesh(roof, 0xf8fbff, 0.05); m.position.set(0, 2.15, -0.1); hall.add(m);
    }
    for (const s of [-1, 1]) {
      hall.add(cyl(0.44, 0.52, 2.7, 6, STONE2, s * 1.75, 1.3, 0.15), cyl(0.56, 0.5, 0.18, 6, 0xf8fbff, s * 1.75, 2.7, 0.15), fMesh(new THREE.ConeGeometry(0.52, 1.5, 6), 0x5fc9dc, 0.2).translateX(s * 1.75).translateY(3.5).translateZ(0.15), blob(0.09, GOLD, s * 1.75, 4.3, 0.15));
      hall.add(cyl(0.12, 0.17, 2.6, 6, 0xd3e6f4, s * 0.72, 1.3, 1.0), box(0.4, 0.16, 0.4, 0xf8fbff, s * 0.72, 0.05, 1.0), box(0.2, 1.0, 0.14, STONE2, s * 1.2, 0.5, 0.65));
    }
    hall.add(fMesh(new THREE.ConeGeometry(0.62, 2.0, 6), 0x5fc9dc, 0.2).translateY(3.9).translateZ(-0.4), cyl(0.5, 0.56, 1.0, 6, STONE, 0, 2.7, -0.4), blob(0.1, GOLD, 0, 4.95, -0.4));
    hall.add(box(1.85, 0.18, 0.34, 0xd3e6f4, 0, 2.62, 1.0), pyr(2.1, 0.55, 0.6, 0xf8fbff, 0, 2.7, 1.0));
    for (let k = 0; k < 3; k++) hall.add(box(1.9 - k * 0.2, 0.12, 0.36, 0xdfeaf4, 0, -0.18 + k * 0.1, 1.5 - k * 0.28));
    g.add(hall);
    const WIN = [[-1.05, 1.2, 0.62], [-0.72, 1.55, 0.62], [0.72, 1.55, 0.62], [1.05, 1.2, 0.62], [-1.75, 1.9, 0.62], [1.75, 1.9, 0.62], [-1.75, 1.05, 0.67], [1.75, 1.05, 0.67], [0, 2.95, 0.12]];
    const winMat = emis(0xffc46b, 0.4), wins = flock(new THREE.BoxGeometry(0.2, 0.36, 0.05), WIN.length, winMat);
    wins.mesh.userData.noShadow = true; g.add(wins.mesh);
    WIN.forEach(([x, y, z], k) => wins.set(k, HALL[0] + x, GY + y, HALL[1] + z)); wins.done();
    const inside = lit(new THREE.PlaneGeometry(0.84, 1.24), new THREE.MeshBasicMaterial({ color: 0xffc870 }), HALL[0], GY + 0.7, HALL[1] + 0.612); g.add(inside);
    const doors = [-1, 1].map(s => { const d = grp(HALL[0] + s * 0.44, GY + 0.7, HALL[1] + 0.66); d.add(box(0.44, 1.28, 0.07, 0x3f5f96, -s * 0.22, 0, 0), box(0.05, 0.1, 0.05, GOLD, -s * 0.38, 0, 0.05), box(0.36, 0.05, 0.02, GOLD, -s * 0.22, 0.4, 0.045), box(0.36, 0.05, 0.02, GOLD, -s * 0.22, -0.4, 0.045)); g.add(fuse(d)); return d; });
    const BELL = [HALL[0], GY + 1.98, HALL[1] + 1.0];
    const bell = grp(BELL[0], BELL[1] + 0.52, BELL[2]);
    bell.add(cyl(0.12, 0.3, 0.42, 8, 0xf0bd4e, 0, -0.38, 0), cyl(0.3, 0.38, 0.14, 8, 0xd99a34, 0, -0.65, 0), blob(0.13, 0xf0bd4e, 0, -0.16, 0, 0.1, 0.1), blob(0.09, 0x7a5426, 0, -0.76, 0, 0.1, 0.1));
    g.add(fuse(bell));
    const shell = lit(jitter(new THREE.IcosahedronGeometry(0.5, 1), 0.12), new THREE.MeshStandardMaterial({ color: 0x9fe8ff, emissive: 0x2a7f9c, emissiveIntensity: 0.5, transparent: true, opacity: 0.78, flatShading: true, roughness: 0.2 }), BELL[0], BELL[1] + 0.02, BELL[2]);
    g.add(shell);

    // ---- the great fire on the west bank, and the ice mirror on the east of the lake
    const FX = -5.3, FZ = -1.9, FY = 0.68 + bankH(FX, FZ);
    g.add(cyl(0.42, 0.55, 0.4, 8, 0xc9d8ea, FX, FY + 0.18, FZ), cyl(0.15, 0.2, 0.6, 6, 0x9fb4d2, FX, FY + 0.65, FZ), cyl(0.44, 0.2, 0.28, 8, 0xc8923c, FX, FY + 1.05, FZ));
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffa63a });
    const flames = flock((() => { const c = new THREE.ConeGeometry(0.24, 0.8, 5); c.translate(0, 0.36, 0); return c; })(), 5, flameMat); flames.mesh.userData.noShadow = true; g.add(flames.mesh);
    const MIR = [3.35, ICE + 1.18, -1.45], FIRE = [FX, FY + 1.5, FZ];
    g.add(cyl(0.5, 0.62, 0.28, 8, 0xd9d3ee, MIR[0], ICE + 0.14, MIR[2]), cyl(0.1, 0.16, 0.36, 6, 0xb9b4d8, MIR[0], ICE + 0.42, MIR[2]));
    const mirror = dyn(grp(...MIR)), glass = lit(new THREE.CircleGeometry(0.56, 14), new THREE.MeshBasicMaterial({ color: 0x9fd8ea, side: THREE.DoubleSide }), 0, 0, 0.02);
    mirror.add(fMesh(new THREE.TorusGeometry(0.6, 0.09, 5, 14), GOLD, 0.15), glass); bake(mirror); g.add(mirror);
    const dirTo = (a, b) => { const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); return [v.length(), v.normalize()]; };
    const [lenA, dA] = dirTo(FIRE, MIR), BT = [BELL[0], BELL[1] - 0.05, BELL[2] + 0.2], [lenB, dB] = dirTo(MIR, BT);
    const nrm = dA.clone().negate().add(dB), MYAW = Math.atan2(nrm.x, nrm.z);
    const beamGeo = new THREE.CylinderGeometry(0.17, 0.17, 1, 6, 1, true); beamGeo.translate(0, 0.5, 0); beamGeo.rotateX(Math.PI / 2);
    const beams = [[FIRE, dA], [MIR, dB]].map(([p, d]) => { const m = lit(beamGeo, basic(0xffb850, 0.55), ...p); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); g.add(m); return m; });

    // ---- lanterns along the shore: lamp and pool of light are each one draw call, coloured one by one
    const LAMPS = [2.72, 1.95, 1.2, 0.42, -0.42].map(a => { const r = lakeR(a) + 0.2, x = Math.cos(a) * r, z = Math.sin(a) * r; return [x, 0.7 + bankH(x, z), z]; });
    LAMPS.forEach(([x, y, z]) => g.add(cyl(0.035, 0.05, 1.05, 5, 0x3a302c, x, y + 0.5, z), box(0.3, 0.05, 0.3, 0x3a302c, x, y + 1.02, z), pyr(0.38, 0.18, 0.38, 0x4a3a5a, x, y + 1.34, z)));
    const lamps = flock(new THREE.BoxGeometry(0.22, 0.3, 0.22), 5, new THREE.MeshBasicMaterial({ color: 0xffffff })), poolGeo = new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), poolMat = basic(0xffffff, 1);
    poolGeo.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: poolGeo.attributes.position.count * 3 }, (_, i) => i < 3 ? 1 : 0), 3)); poolMat.vertexColors = true;
    const pools = flock(poolGeo, 6, poolMat);
    for (const f of [lamps, pools]) { f.mesh.userData.noShadow = true; g.add(f.mesh); }
    const OFF = new THREE.Color(0x4f6f92), ON = new THREE.Color(2.0, 0.86, 0.16), POOL = new THREE.Color(1.0, 0.42, 0.1), tint = new THREE.Color();
    for (let k = 0; k < 6; k++) { if (k < 5) lamps.mesh.setColorAt(k, OFF); pools.mesh.setColorAt(k, tint.setScalar(0)); }
    LAMPS.forEach(([x, y, z], k) => lamps.set(k, x, y + 1.19, z)); lamps.done();
    const sparks = flock(new THREE.OctahedronGeometry(0.07, 0), 40, new THREE.MeshBasicMaterial({ color: 0xffd98a })); sparks.mesh.userData.noShadow = true; g.add(sparks.mesh);
    const shards = flock(fMesh(new THREE.OctahedronGeometry(0.15, 0), 0xc8f4ff, 0.25).geometry, 14); g.add(shards.mesh);

    // ---- aurora over the hall, raised by the bell
    const AN = 30, aGeo = new THREE.PlaneGeometry(11, 3.4, AN, 3), aCol = new Float32Array((AN + 1) * 16);
    { const p = aGeo.attributes.position, rows = [[0.3, 0.16, 0.8, 0], [0.26, 0.26, 0.85, 0.42], [0.1, 0.95, 0.62, 0.72], [0.1, 0.95, 0.62, 0]], ys = [1.9, 0.6, -0.9, -1.35];
      for (let i = 0; i < p.count; i++) { const row = Math.floor(i / (AN + 1)), u = (i % (AN + 1)) / AN, e = Math.pow(Math.sin(u * Math.PI), 1.4) * (0.65 + 0.35 * Math.sin(u * 23)); p.setZ(i, Math.sin(u * 8.5) * 0.9); p.setY(i, ys[row] * (0.8 + 0.3 * Math.sin(u * 11)) + Math.sin(u * 6 + 1) * 0.65); aCol.set(rows[row], i * 4); aCol[i * 4 + 3] *= e; } }
    aGeo.setAttribute("color", new THREE.BufferAttribute(aCol, 4));
    const aMat = basic(0xffffff, 0, false); aMat.vertexColors = true;
    const aurora = lit(aGeo, aMat, 0.2, 6.6, -6.2); g.add(aurora);

    // ---- Freya: red coat with white trim, ginger bun, bobble hat, white skates. Faces +z, one unit tall before scaling
    const ball = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = fMesh(new THREE.IcosahedronGeometry(r, 1), c, 0.07); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m; };
    const RED = 0xe0262e, SNOW = 0xffffff, SKIN = 0xf0c09a, GINGER = 0xd9702a;
    const freya = dyn(grp()), torso = grp();
    const hat = grp(0, 0.86, -0.015); hat.rotation.x = -0.18;
    hat.add(cyl(0.115, 0.12, 0.05, 8, SNOW, 0, 0, 0), cyl(0.05, 0.108, 0.13, 8, RED, 0, 0.08, 0), ball(0.045, SNOW, 0, 0.17, 0));
    torso.add(cyl(0.1, 0.17, 0.2, 8, RED, 0, 0.54, 0), cyl(0.17, 0.25, 0.14, 8, RED, 0, 0.375, 0), cyl(0.255, 0.26, 0.05, 8, SNOW, 0, 0.29, 0), cyl(0.085, 0.115, 0.06, 8, SNOW, 0, 0.65, 0), cyl(0.155, 0.16, 0.035, 8, 0x7a2430, 0, 0.46, 0),
      ball(0.115, SKIN, 0, 0.76, 0.015), ball(0.125, GINGER, 0, 0.775, -0.03), ball(0.08, GINGER, 0, 0.77, -0.16), box(0.022, 0.035, 0.02, 0x2a2030, 0.04, 0.77, 0.123, 0), box(0.022, 0.035, 0.02, 0x2a2030, -0.04, 0.77, 0.123, 0), hat);
    const limb = (x, y, parts) => { const o = grp(x, y, 0); o.add(...parts); return dyn(bake(o)); };
    const arms = [1, -1].map(s => limb(s * 0.1, 0.61, [cyl(0.04, 0.055, 0.24, 6, RED, 0, -0.12, 0), cyl(0.06, 0.06, 0.04, 6, SNOW, 0, -0.24, 0), ball(0.045, 0x3a5fa8, 0, -0.29, 0)]));
    const legs = [1, -1].map(s => limb(s * 0.065, 0.32, [box(0.075, 0.22, 0.085, 0x2f3560, 0, -0.1, 0), box(0.095, 0.1, 0.17, SNOW, 0, -0.235, 0.025), box(0.02, 0.035, 0.2, 0xb8d4e6, 0, -0.3, 0.025)]));
    bake(torso); torso.add(...arms); freya.add(torso, ...legs); torso.children.forEach(c => dyn(c)); freya.scale.setScalar(1.65); freya.rotation.order = "YXZ"; g.add(freya);

    // ---- Piko: round, purple, red scarf, yellow tufts
    const piko = dyn(grp()), pBody = grp(), PURP = 0x6a3fc4;
    pBody.add(ball(0.3, PURP, 0, 0.36, 0, 1, 1.12, 0.95), ball(0.25, 0xe9dcff, 0, 0.34, 0.085, 0.95, 1.1, 0.9), ball(0.225, PURP, 0, 0.78, 0), ball(0.16, 0xe9dcff, 0, 0.75, 0.095, 1.1, 0.8, 0.9),
      cyl(0.22, 0.24, 0.09, 8, 0xe0262e, 0, 0.61, 0), box(0.09, 0.22, 0.05, 0xe0262e, 0.12, 0.5, 0.25), box(0.05, 0.075, 0.03, 0x1c1530, 0.09, 0.82, 0.21, 0), box(0.05, 0.075, 0.03, 0x1c1530, -0.09, 0.82, 0.21, 0),
      box(0.14, 0.06, 0.2, 0xff9a2e, 0.12, 0.03, 0.08), box(0.14, 0.06, 0.2, 0xff9a2e, -0.12, 0.03, 0.08));
    { const beak = fMesh(new THREE.ConeGeometry(0.065, 0.17, 5), 0xff9a2e, 0.08); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.76, 0.29); pBody.add(beak);
      for (const s of [-1, 0, 1]) { const tf = fMesh(new THREE.ConeGeometry(0.03, 0.17, 4), 0xffd23a, 0.08); tf.position.set(s * 0.06, 1.03, -0.02); tf.rotation.z = -s * 0.5; pBody.add(tf); } }
    bake(pBody);
    const wings = [1, -1].map(s => limb(s * 0.27, 0.56, [box(0.06, 0.34, 0.2, 0x55309f, 0, -0.16, 0)]));
    piko.add(pBody, ...wings); piko.scale.setScalar(1.05); piko.rotation.order = "YXZ"; g.add(piko);

    // ---- the round she skates: worked out once, looked up afterwards (x, z, heading, turn)
    const LOOP = 22, SKATE = 10.4, CEN = [-0.5, 0.75], M = 420;
    const near = (a, d) => { const r = lakeR(a) - d; return [Math.cos(a) * r, Math.sin(a) * r]; };
    const way = [CEN, [-1.7, 0.55], near(3.1, 1.3), near(2.72, 0.95), near(2.33, 1.0), near(1.95, 0.85), near(1.57, 0.95), near(1.2, 0.9), near(0.8, 1.0), near(0.42, 0.9), near(0.0, 1.25), [2.1, -1.0], [1.5, -2.1], [0.0, -2.3], [-1.2, -1.6], [-1.3, -0.3], CEN];
    const curve = new THREE.CatmullRomCurve3(way.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal"), tab = new Float32Array((M + 1) * 4), run = [0], v3 = new THREE.Vector3();
    curve.arcLengthDivisions = 700;
    for (let k = 1; k <= M; k++) { const s = (k - 0.5) / M * SKATE; run.push(run[k - 1] + smooth(s / 1.2) * (0.05 + 0.95 * smooth((SKATE - s) / 1.5)) + 0.01); }
    for (let k = 0; k <= M; k++) { curve.getPointAt(run[k] / run[M], v3); tab[k * 4] = v3.x; tab[k * 4 + 1] = v3.z; }
    for (let k = 0, last = -Math.PI / 2; k <= M; k++) { const a = Math.max(0, k - 2) * 4, b = Math.min(M, k + 2) * 4; let y = Math.atan2(tab[b] - tab[a], tab[b + 1] - tab[a + 1]); y += Math.round((last - y) / (Math.PI * 2)) * Math.PI * 2; tab[k * 4 + 2] = y; last = y; }
    for (let k = 0; k <= M; k++) { const a = Math.max(0, k - 9), b = Math.min(M, k + 9); tab[k * 4 + 3] = (tab[b * 4 + 2] - tab[a * 4 + 2]) / ((b - a) / M * SKATE); }
    const LEN = curve.getLength(), o = [0, 0, 0, 0], o2 = [0, 0, 0, 0];
    const look = (s, out) => { const q = Math.min(M - 0.001, Math.max(0, s / SKATE * M)), i = Math.floor(q), f = q - i; for (let j = 0; j < 4; j++) out[j] = mix(tab[i * 4 + j], tab[i * 4 + 4 + j], f); out.gone = mix(run[i], run[i + 1], f) / run[M] * LEN; return out; };
    const y0 = tab[2], yEnd = tab[M * 4 + 2], FACE = 0.15;
    const spinTo = yEnd + ((FACE - yEnd) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) + Math.PI * 6;      // three turns, and she ends facing you
    const setOff = spinTo + ((y0 - spinTo) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    const lampAt = LAMPS.map(([x, , z]) => { let b = 0, bd = 1e9; for (let k = 0; k <= M; k++) { const d = Math.hypot(tab[k * 4] - x, tab[k * 4 + 1] - z); if (d < bd) { bd = d; b = k; } } return b / M * SKATE; });
    // the line she cuts: a ribbon on the ice, drawn up to where she is
    const rib = [];
    for (let k = 0; k < M; k++) { const e = q => { const y = tab[q * 4 + 2], x = tab[q * 4], z = tab[q * 4 + 1]; return [[x + Math.cos(y) * 0.045, ICE + 0.014, z - Math.sin(y) * 0.045], [x - Math.cos(y) * 0.045, ICE + 0.014, z + Math.sin(y) * 0.045]]; }; const [a, b] = e(k), [c, d] = e(k + 1); rib.push(...a, ...b, ...c, ...b, ...d, ...c); }
    const ribGeo = new THREE.BufferGeometry(); ribGeo.setAttribute("position", new THREE.Float32BufferAttribute(rib, 3));
    const trail = lit(ribGeo, basic(0xe8fbff, 0.8, false)); trail.frustumCulled = false; g.add(trail);

    // ---- townsfolk by the steps, snow in the air, two warm lights
    const FOLK = [[-1.3, -3.95], [-1.75, -4.15], [1.65, -3.95], [2.15, -4.2], [2.6, -4.05], [3.9, 4.65]].map(([x, z]) => [x, 0.7 + bankH(x, z) - 0.02, z]);
    const folk = troupe(FOLK.map((_, k) => ({ shirt: [0x3f7fc0, 0x8f5fc0, 0x2f8f7a, 0xc98a3a, 0xa04a6a, 0x3f7fc0][k], trousers: 0x33405f, hat: [0xffcf3a, 0xffffff, 0xe0453a, 0x3f5f96, 0xffffff, 0xe0453a][k], s: k === 4 ? 0.62 : 0.85 })));
    g.add(folk.mesh);
    const snow = flock(new THREE.OctahedronGeometry(0.035, 0), 60, new THREE.MeshBasicMaterial({ color: 0xffffff })); snow.mesh.userData.noShadow = true; g.add(snow.mesh);
    const doorGlow = glow(0xffb050, 3, 6, 1.6), fireGlow = glow(0xff9a3a, 3.5, 6, 1.6);
    doorGlow.position.set(HALL[0], GY + 1.0, HALL[1] + 1.9); fireGlow.position.set(FX + 0.5, FY + 1.7, FZ + 0.4); g.add(doorGlow, fireGlow);

    const SPARK = SKATE - 0.9, FLARE = SPARK + 1.35, BEAM = FLARE + 0.55, RING = BEAM + 1.0, WIND = 18.0;
    return {
      group: g,
      animate(t) {
        const T = ((t + 0.6) % LOOP + LOOP) % LOOP;
        const gust = smooth((T - WIND + 0.4) / 0.8) * smooth((LOOP - T) / 1.2);
        // Freya
        look(T, o);
        const going = T < SKATE, speed = going ? smooth(T / 1.2) * smooth((SKATE - T) / 1.5) : 0, phase = o.gone * 2.35;
        const s = Math.max(0, T - SKATE + 0.15), spin = 1 - Math.pow(1 - Math.min(1, s / 4.2), 2.2);
        const tuck = smooth(s / 0.7) * smooth((4.0 - s) / 1.0), bow = smooth((T - 15.6) / 0.6) * smooth((17.4 - T) / 0.7), leave = smooth((T - LOOP + 1.3) / 1.2);
        const stroke = Math.sin(phase), sway = stroke * speed;
        freya.position.set(o[0], ICE + Math.abs(Math.sin(phase)) * 0.03 * speed, o[1]);
        freya.rotation.set(0.2 * speed, going && s === 0 ? o[2] + sway * 0.16 : mix(mix(o[2], spinTo, spin), setOff, leave), 0);
        torso.rotation.set(0.12 * speed + bow * 0.55, 0, Math.max(-0.4, Math.min(0.4, -o[3] * 0.28)) * speed - sway * 0.09);
        legs.forEach((l, k) => {                                 // glide on one, push the other out and back
          const side = k ? -1 : 1, push = Math.max(0, side * stroke) * speed;
          l.rotation.set(push * 0.95 - (1 - push) * 0.12 * speed + (k ? tuck * 0.0 : tuck * -0.55), 0, side * push * 0.5);
        });
        const joy = smooth((T - RING) / 0.4) * smooth((15.6 - T) / 0.6);
        arms.forEach((a, k) => {
          const side = k ? -1 : 1, up = Math.max(tuck * 2.75, joy * 2.5);
          a.rotation.set(side * sway * 0.5 - bow * 0.4, 0, side * mix(0.35 + 0.65 * speed, up, Math.max(tuck, joy)) + side * bow * 0.7);
        });
        trail.geometry.setDrawRange(0, Math.floor(Math.min(1, T / SKATE) * M) * 6);
        trail.material.opacity = 0.8 * (1 - smooth((T - WIND) / 2.2));

        // Piko: watches her go, hops after her, flops on his belly and slides; hops for joy at the bell
        const late = T - 1.5, HOME = [CEN[0] + 1.25, CEN[1] + 0.55];
        look(late, o2);
        const off = smooth(late / 1.2), back = smooth((T - SKATE + 1.5) / 2.0), w = off * (1 - back);
        const inX = -Math.cos(o2[2]), inZ = Math.sin(o2[2]);     // keeps to the inside of her line
        const px = mix(HOME[0], o2[0] - inX * 0.55, w), pz = mix(HOME[1], o2[1] - inZ * 0.55, w);
        const flat = smooth((late - 0.9) / 0.45) * smooth((SKATE - 0.5 - T) / 0.5);
        const hops = (late > -0.5 && late < 1.0 ? Math.abs(Math.sin((late + 0.5) * Math.PI / 0.5)) * 0.2 : 0) + (T > SKATE && T < SKATE + 1.2 ? Math.abs(Math.sin((T - SKATE) * Math.PI / 0.4)) * 0.16 : 0) + (T > RING && T < RING + 3.6 ? Math.abs(Math.sin((T - RING) * Math.PI / 0.6)) * 0.42 : 0);
        const flop = Math.sin(Math.min(1, Math.max(0, (late - 0.9) / 0.45)) * Math.PI) * 0.3;
        const toHer = Math.atan2(o[0] - px, o[1] - pz), rest = T > SKATE + 0.8 ? 0.35 * (1 - smooth((T - LOOP + 1.5) / 1)) + toHer * smooth((T - LOOP + 1.5) / 1) : toHer;
        let yaw = o2[2]; const dy = rest - yaw; yaw += (dy - Math.round(dy / (Math.PI * 2)) * Math.PI * 2) * (1 - w);
        const waddle = Math.sin(t * 11) * 0.12 * (T > SKATE - 0.4 && T < SKATE + 1.2 ? 1 : 0) + Math.sin(t * 1.8) * 0.03 * (1 - flat);
        piko.position.set(px, ICE + hops + flop + flat * 0.24, pz);
        piko.rotation.set(flat * 1.38, yaw, waddle + flat * Math.sin(t * 3) * 0.12);
        wings.forEach((q, k) => { const side = k ? -1 : 1; q.rotation.z = side * (0.18 + flat * 1.1 + (hops > 0.02 && !flat ? 1.0 + Math.sin(t * 22) * 0.45 : 0)); });

        // lanterns catch as she passes; the wind takes them, one after another
        LAMPS.forEach(([x, y, z], k) => {
          const d = T - lampAt[k], out = smooth((T - WIND - 0.5 - k * 0.32) / 0.35), lit01 = smooth(d / 0.25) * (1 - out);
          const pop = lit01 * (1 + Math.max(0, 1 - Math.max(0, d) * 1.4) * 0.9 + Math.sin(t * 9 + k * 2.3) * 0.07 - gust * 0.3 * Math.abs(Math.sin(t * 17 + k)));
          lamps.mesh.setColorAt(k, tint.copy(OFF).lerp(ON, lit01).multiplyScalar(lit01 ? 0.6 + pop * 0.4 : 1));
          pools.mesh.setColorAt(k, tint.copy(POOL).multiplyScalar(pop));
          pools.set(k, x * 0.9, Math.max(ICE, 0) + 0.03, z * 0.9, 0, 0, 0, 1.15 + 0.35 * lit01);
        });
        lamps.mesh.instanceColor.needsUpdate = true;
        // each sends a spark across the lake to the fire
        for (let k = 0; k < 40; k++) {
          const [x, y, z] = LAMPS[k % 5];
          if (k < 25) {
            const u = (T - SPARK - (k % 5) * 0.08 - Math.floor(k / 5) * 0.045) / 1.2, e = smooth(u);
            const on = u > 0 && u < 1; sparks.set(k, mix(x, FIRE[0], e), mix(y + 1.2, FIRE[1] - 0.2, e) + Math.sin(e * Math.PI) * (1.5 + (k % 5) * 0.2), mix(z, FIRE[2], e), t * 5, k, 0, on ? (1.7 - Math.floor(k / 5) * 0.28) : 0);
          } else {                                               // a few pop off each lantern as it lights
            const j = k - 25, L = LAMPS[j % 5], u = (T - lampAt[j % 5]) / 0.9, a = j * 2.4;
            sparks.set(k, L[0] + Math.cos(a) * u * 0.6, L[1] + 1.3 + u * 1.0 - u * u * 0.7, L[2] + Math.sin(a) * u * 0.6, t * 5, 0, 0, u > 0 && u < 1 ? 1.1 * (1 - u) : 0);
          }
        }
        sparks.done();

        // fire, mirror, beams
        const dying = 1 - smooth((T - WIND - 1.6) / 0.9), fire = smooth((T - FLARE) / 0.35) * dying, whoosh = T > FLARE ? Math.exp(-(T - FLARE) * 1.8) * smooth((T - FLARE) / 0.2) : 0;
        for (let k = 0; k < 5; k++) { const a = k * 1.257, r = k ? 0.16 : 0; flames.set(k, FX + Math.cos(a) * r, FY + 1.12, FZ + Math.sin(a) * r, Math.sin(t * 7 + k * 2) * 0.12, a, Math.sin(t * 6 + k) * 0.12 - gust * 0.5, (k ? 0.75 : 1.15) * (0.12 + fire * (0.95 + Math.sin(t * 11 + k * 1.7) * 0.13) + whoosh * 0.7)); }
        flames.done();
        fireGlow.intensity = 3.5 * (fire + whoosh * 0.6);
        pools.mesh.setColorAt(5, tint.copy(POOL).multiplyScalar(fire * 1.5)); pools.set(5, FX + 0.9, ICE + 0.035, FZ + 0.3, 0, 0, 0, 1.9); pools.done(); pools.mesh.instanceColor.needsUpdate = true;
        const turn = smooth((T - SPARK - 0.6) / 1.4) * (1 - smooth((T - WIND - 2) / 1.6));
        mirror.rotation.set(-0.12 * turn, MYAW + 1.5 * (1 - turn), 0);
        const lightA = smooth((T - BEAM) / 0.3), lightB = smooth((T - BEAM - 0.4) / 0.35), beamOut = 1 - smooth((T - WIND - 0.9) / 0.8);
        [lightA * lenA, lightB * lenB].forEach((len, k) => { beams[k].visible = len > 0.01 && beamOut > 0.01; beams[k].scale.set(1, 1, Math.max(0.01, len)); beams[k].material.opacity = (0.5 + Math.sin(t * 5 + k) * 0.06) * beamOut; });
        glass.material.color.setRGB(mix(0.35, 2.0, lightA * beamOut), mix(0.68, 1.35, lightA * beamOut), mix(0.82, 0.6, lightA * beamOut));

        // the bell sheds its ice and rings; the hall wakes
        const freeze = smooth((T - LOOP + 1.9) / 1.6), crack = T > RING ? 1 : 0, melt = smooth((T - BEAM - 0.7) / (RING - BEAM - 0.7));
        shell.scale.setScalar(Math.max(0.001, crack ? freeze : 1)); shell.visible = !crack || freeze > 0.01;
        shell.position.x = BELL[0] + (crack ? 0 : Math.sin(t * 60) * 0.025 * melt);
        shell.material.emissive.setRGB(mix(0.02, 0.9, melt * (1 - crack)), mix(0.22, 0.6, melt * (1 - crack)), mix(0.35, 0.3, melt * (1 - crack)));
        const r = Math.max(0, T - RING); bell.rotation.x = crack ? Math.sin(r * 5.2) * 0.62 * Math.exp(-r * 0.36) * (1 - freeze) : 0;
        for (let k = 0; k < 14; k++) {
          const u = r / 1.0, a = hs(k, 1) * 6.28, v = 0.5 + hs(k, 2) * 1.1, fall = BELL[1] + (hs(k, 3) - 0.3) * 0.5 + u * (1.2 + hs(k, 4)) - u * u * 3.4;
          shards.set(k, BELL[0] + Math.cos(a) * (0.3 + v * u), Math.max(GY - 0.05, fall), BELL[2] + 0.1 + Math.abs(Math.sin(a)) * (0.2 + v * u), u * 5 + k, u * 4, 0, crack && u < 2 ? (0.7 + hs(k, 5) * 0.8) * smooth((2 - u) * 1.4) : 0);
        }
        shards.done();
        const awake = smooth((T - RING - 0.15) / 0.6) * (1 - smooth((T - WIND - 1.9) / 1.2));
        winMat.emissiveIntensity = 0.35 + awake * (2.1 + Math.sin(t * 6) * 0.12);
        doorGlow.intensity = 1.5 * awake;
        const open = smooth((T - RING - 0.4) / 1.0) * (1 - smooth((T - WIND - 1.2) / 1.3));
        doors[0].rotation.y = -open * 1.75; doors[1].rotation.y = open * 1.75;
        aMat.opacity = awake * (0.75 + Math.sin(t * 1.7) * 0.15);
        aurora.position.x = 0.2 + Math.sin(t * 0.5) * 0.4; aurora.scale.y = 0.35 + 0.65 * awake + Math.sin(t * 1.1) * 0.06;

        FOLK.forEach(([x, y, z], k) => {
          const c = smooth((T - RING - 0.15 - k * 0.12) / 0.4) * smooth((17.2 + k * 0.1 - T) / 0.6);
          folk.set(k, x, y + (c > 0.5 ? Math.abs(Math.sin(t * 5.6 + k * 1.3)) * 0.12 : 0), z, Math.atan2(o[0] - x, o[1] - z), 0, 0, c * (2.6 + Math.sin(t * 8 + k * 2) * 0.4) + gust * 0.7, gust * -0.12);
        });
        folk.done();
        const blow = 13 * smooth((T - WIND + 0.4) / 3);          // one whole width across, so the loop closes unseen
        for (let k = 0; k < 60; k++) {
          const fall = fract(hs(k, 6) - t * (0.045 + hs(k, 7) * 0.03)), x = fract(hs(k, 8) + (t * 0.25 + blow) / 13) * 13 - 6.5;
          snow.set(k, x + Math.sin(t * 0.9 + k) * 0.2, 0.9 + fall * 7, (hs(k, 9) - 0.5) * 12.6, 0, k, 0, (0.7 + hs(k, 10) * 0.8) * Math.min(1, Math.min(fall, 1 - fall) * 8, (6.5 - Math.abs(x)) * 1.5));
        }
        snow.done();
      }
    };
  }
