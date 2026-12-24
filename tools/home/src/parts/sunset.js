  // SUNSET CITY: GETAWAY — the bank job at dusk. In, out, two laps with the law behind, and then the saucer takes a hand
  function buildSunset() {
    const root = new THREE.Group();
    const g = grp(0, 0, -0.8);                       // the city, set back to leave room for the sea
    root.add(g);
    const ROAD = 0.92, BLK = 1.1, MID = 3.72, OUT = 4.22, INN = 3.22;
    const LOOP = 24, TAU = Math.PI * 2, rnd = k => fract(Math.sin(k * 91.7) * 43758.5453), mix = (a, b, u) => a + (b - a) * u;
    const SHORE = 4.3, LAND = SHORE + S;
    const duneH = (x, z) => rise(x, z, 6.0, 0.6, 11, Math.max(Math.abs(x), -z));   // dunes at the back and sides; the shore stays level

    // the block: banded land behind, and in front the sea in section over a shelving bed
    {
      let y = 0.8;
      for (const [hgt, c] of [[0.55, 0xdcae82], [0.7, 0xc98a6a], [0.8, 0x8a5a6a], [1.1, 0x5a3f58]]) {
        const slab = box(2 * S, hgt, LAND, c, 0, y - hgt / 2, (SHORE - S) / 2, 0);
        slab.userData.flat = true;
        root.add(slab);
        y -= hgt;
      }
      landTop(root, { z1: SHORE, nz: 22, y: 0.806, base: 0.78, h: duneH, colour: 0xdcae82, wall: 0xdcae82, edges: [0, 1, 1, 1] });
      const bedShape = new THREE.Shape();
      bedShape.moveTo(SHORE, BLOCK_FLOOR); bedShape.lineTo(S, BLOCK_FLOOR); bedShape.lineTo(S, -1.25);
      bedShape.lineTo(SHORE + 1.5, 0.1); bedShape.lineTo(SHORE + 0.7, 0.72); bedShape.lineTo(SHORE, 0.72);
      const bedGeo = new THREE.ExtrudeGeometry(bedShape, { depth: 2 * S, bevelEnabled: false });
      bedGeo.rotateY(-Math.PI / 2);
      bedGeo.translate(S, 0, 0);
      const bed = fMesh(bedGeo, 0xe8c79a, 0.05);
      bed.userData.flat = true;
      root.add(bed);
      for (const [bx, bz, br] of [[-4.2, 5.9, 0.3], [-1.0, 6.3, 0.22], [3.6, 6.0, 0.34], [5.4, 5.3, 0.2], [0.9, 5.6, 0.18]]) {
        root.add(blob(br, bx > 3 ? 0xd97a8a : 0x8a7a9a, bx, 0.72 - (bz - SHORE - 0.7) * 0.85 + br * 0.3, bz));
      }
    }
    const seaMat = new THREE.MeshStandardMaterial({ color: 0x129fc4, roughness: 0.25, metalness: 0, flatShading: true, transparent: true, opacity: 0.74 });
    const SEA = 0.84;
    root.add(lit(new THREE.BoxGeometry(2 * S - 0.03, SEA + 1.3, S - SHORE - 0.012), seaMat, 0, (SEA - 1.3) / 2, (SHORE + S) / 2 - 0.008));
    scatter(root, 70, 11, (x, z) => Math.hypot(x, z + 0.8) > 5.75 && z < SHORE - 0.3 ? 0.81 + duneH(x, z) : null, r => r > 0.45 ? tuft(0x7ab87a, 0.6 + r * 0.5) : pebble(0xf4e6cf, r));

    g.add(cyl(5.6, 5.6, 0.1, 24, 0xe8c79a, 0, 0.82, 0, 0.08), cyl(4.75, 4.75, 0.1, 28, 0x34344e, 0, 0.87, 0, 0.06), cyl(2.7, 2.7, 0.34, 10, 0x6a7290, 0, 0.93, 0, 0.08),
      cyl(4.9, 4.9, 0.02, 28, 0x9a94a8, 0, 0.865, 0, 0.04));
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2;
      const dash = box(0.1, 0.02, 0.5, 0xf7eeda, Math.cos(a) * MID, ROAD + 0.005, Math.sin(a) * MID, 0.03);
      dash.rotation.y = -a;
      g.add(dash);
    }
    for (let k = -2; k <= 2; k++) g.add(box(0.14, 0.02, 0.9, 0xf7eeda, k * 0.3, ROAD + 0.006, MID, 0.03));   // crossing outside the bank

    for (let k = 0; k < 7; k++) {                                                                             // the bay where the patrol cars wait
      const a = -0.02 + k * 0.105, b = box(1.06, 0.03, 0.62, 0x4a4660, Math.cos(a) * 5.36, 0.885, Math.sin(a) * 5.36, 0.04);
      b.rotation.y = -a; b.userData.flat = true; g.add(b);
    }

    // downtown
    const winMat = new THREE.MeshBasicMaterial({ color: 0xffc56e });
    [[-0.95, -1.15, 1.25, 4.8, 1.25, 0x2a3a55], [0.55, -1.5, 1.15, 3.5, 1.1, 0x32466b], [1.75, -0.35, 1.05, 2.5, 1.05, 0xf2a0b4], [-1.85, 0.05, 1.0, 1.9, 1.0, 0x8ad0c8], [0.35, -0.2, 0.9, 1.5, 0.8, 0xe8c79a]].forEach(([bx, bz, w, h, d, c], n) => {
      g.add(box(w, h, d, c, bx, BLK + h / 2, bz));
      g.add(box(w * 0.7, 0.16, d * 0.7, 0x24283a, bx, BLK + h + 0.08, bz, 0.06));
      let row = 0;
      for (let y = 0.45; y < h - 0.3; y += 0.55, row++) {
        if ((row + n) % 3 === 0) continue;
        g.add(lit(new THREE.BoxGeometry(w + 0.04, 0.2, d * 0.62), winMat, bx, BLK + y, bz), lit(new THREE.BoxGeometry(w * 0.62, 0.2, d + 0.04), winMat, bx, BLK + y, bz));
      }
    });
    const neon = new THREE.MeshBasicMaterial({ color: 0xff6ab8 });
    g.add(lit(new THREE.BoxGeometry(0.12, 1.5, 0.5), neon, 2.34, BLK + 1.7, -0.1));
    g.add(cyl(0.02, 0.03, 1.2, 4, 0x8a8fa8, -0.95, BLK + 5.4, -1.15));
    const aerial = emis(0xff2a30, 2);
    g.add(lit(new THREE.SphereGeometry(0.06, 6, 5), aerial, -0.95, BLK + 6.05, -1.15));

    // the bank: steps, columns, pediment, and the crew coming out with the bags
    const bank = grp(0, BLK, 1.5);
    bank.scale.setScalar(1.22);
    bank.add(box(1.9, 0.95, 0.8, 0xe9e2d0, 0, 0.55, 0), box(2.1, 0.1, 1.25, 0xd6cfbc, 0, 0.05, 0.15), box(2.0, 0.08, 1.1, 0xd6cfbc, 0, 0.13, 0.12),
      box(2.1, 0.22, 1.05, 0xe9e2d0, 0, 1.13, 0.1), pyr(2.1, 0.4, 1.05, 0xcfc7b2, 0, 1.24, 0.1), box(0.4, 0.56, 0.04, 0x2a2438, 0, 0.45, 0.41));
    for (const cx of [-0.78, -0.27, 0.27, 0.78]) bank.add(cyl(0.07, 0.08, 0.86, 8, 0xf4eedd, cx, 0.6, 0.55, 0.05));
    const bankSign = sign("BANK", 1.1, 0.24, "#2a2438", "#ffc56e");
    bankSign.position.set(0, 1.13, 0.64);
    bank.add(bankSign);
    const alarm = emis(0xff2030, 2);
    bank.add(lit(new THREE.BoxGeometry(0.14, 0.14, 0.1), alarm, 0.8, 0.86, 0.45));
    g.add(bank);
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2;
      g.add(cyl(0.025, 0.035, 1.0, 4, 0x3a3d52, Math.cos(a) * 2.55, BLK + 0.5, Math.sin(a) * 2.55), lit(new THREE.SphereGeometry(0.08, 6, 5), lampMat, Math.cos(a) * 2.55, BLK + 1.04, Math.sin(a) * 2.55));
    }

    // palms
    function palm(x, z, s, lean, y = 0.87) {
      const p = grp(x, y, z);
      p.add(cyl(0.07 * s, 0.12 * s, 2.6 * s, 5, 0x8a6242, 0, 1.3 * s, 0));
      for (let k = 0; k < 6; k++) {
        const fg = new THREE.BoxGeometry(0.16 * s, 0.04 * s, 1.15 * s);
        fg.translate(0, 0, 0.575 * s);
        const f = fMesh(fg, k % 2 ? 0x3f7a4f : 0x4f8f5a, 0.12);
        f.position.y = 2.6 * s;
        f.rotation.order = "YXZ";
        f.rotation.y = k / 6 * Math.PI * 2;
        f.rotation.x = 0.5;
        p.add(f);
      }
      p.rotation.z = lean;
      return p;
    }
    g.add(palm(-3.4, 4.2, 0.8, 0.08), palm(3.7, 3.9, 0.75, -0.1), palm(-5.3, 3.0, 0.9, 0.05, 0.8), palm(6.25, 2.5, 0.85, -0.06, 0.8), palm(-5.9, -4.4, 0.9, 0.04, 0.8), palm(6.3, 0.7, 0.75, -0.05, 0.8));

    // the coast: parasols, the pier, a boat, surf
    for (const [ux, uz, uc] of [[-0.9, 5.15, 0xff6ab8], [0.3, 5.25, 0xffd27e], [-2.2, 4.85, 0x8ad0c8]]) {
      const shade = fMesh(new THREE.ConeGeometry(0.32, 0.16, 8), uc, 0.1);
      shade.position.set(ux, 1.42, uz);
      g.add(cyl(0.02, 0.02, 0.5, 4, 0xf4f1e8, ux, 1.12, uz), shade, box(0.34, 0.03, 0.16, 0xf4f1e8, ux + 0.3, 0.89, uz + 0.1, 0.04));
    }
    const pier = grp(1.7, 0.84, 5.45);
    pier.add(box(0.5, 0.07, 1.7, 0x8a6242, 0, 0.3, 0.8), box(0.9, 0.07, 0.7, 0x8a6242, 0, 0.3, 1.65), box(0.5, 0.34, 0.4, 0xf2a0b4, 0, 0.5, 1.7), pyr(0.62, 0.22, 0.52, 0x8ad0c8, 0, 0.67, 1.7));
    for (const pz of [0.2, 0.8, 1.4, 1.9]) for (const px of [-0.2, 0.2]) pier.add(cyl(0.03, 0.03, 0.5, 4, 0x6b4a33, px, 0.05, pz));
    pier.add(lit(new THREE.SphereGeometry(0.07, 6, 5), lampMat, 0.34, 0.75, 1.9));
    g.add(pier);
    const boat = dyn(grp(-2.7, 0.86, 6.9, 0.6));
    boat.add(box(0.9, 0.16, 0.34, 0xf4f1e8, 0, 0.06, 0), box(0.3, 0.16, 0.26, 0x3d6cd9, -0.1, 0.22, 0));
    g.add(bake(boat));
    const surfMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }), surf = flock(new THREE.BoxGeometry(1.25, 0.012, 0.07), 21, surfMat);
    surf.mesh.userData.noShadow = true;
    root.add(surf.mesh);

    // the suburbs
    const face = (x, z) => Math.atan2(-x, -z);
    [[-5.55, 0.9, 0xf2e2b4, 0x9a5a4a], [-5.65, -0.7, 0xbfe0d6, 0x4a5a7a], [-5.15, -2.3, 0xf2c0b4, 0x7a4a5a]].forEach(([hx, hz, wall, roofC]) => {
      const h = grp(hx, 0.8, hz, face(hx, hz));
      h.add(box(0.75, 0.48, 0.62, wall, 0, 0.24, 0), pyr(0.9, 0.36, 0.78, roofC, 0, 0.48, 0), box(0.14, 0.26, 0.03, 0x4a3530, -0.18, 0.13, 0.32),
        lit(new THREE.BoxGeometry(0.18, 0.14, 0.03), lampMat, 0.16, 0.28, 0.32), box(0.5, 0.02, 0.5, 0x7ab87a, 0, 0.01, 0.6, 0.1));
      g.add(h);
    });

    // diner, petrol station, motel, billboard
    const diner = grp(5.45, 0.8, -0.9, face(5.45, -0.9));
    diner.add(box(1.4, 0.46, 0.66, 0xdfe6ee, 0, 0.23, 0), box(1.42, 0.1, 0.68, 0xd94f3d, 0, 0.3, 0, 0.05), box(1.5, 0.07, 0.76, 0xc9ccd2, 0, 0.5, 0),
      lit(new THREE.BoxGeometry(1.1, 0.14, 0.03), winMat, 0, 0.38, 0.34));
    const dinerSign = sign("DINER", 0.9, 0.28, "#1a1024", "#ff5ab0");
    dinerSign.position.set(0, 0.72, 0.2);
    diner.add(dinerSign, box(0.96, 0.34, 0.05, 0x1a1024, 0, 0.72, 0.16, 0.04));
    g.add(diner);
    const fuel = grp(4.6, 0.8, -3.4, face(4.6, -3.4));
    fuel.add(box(1.2, 0.08, 0.8, 0xf4f1e8, 0, 0.72, 0.1), box(1.22, 0.1, 0.82, 0xd94f3d, 0, 0.66, 0.1, 0.04), cyl(0.04, 0.04, 0.68, 5, 0xc9ccd2, -0.45, 0.34, 0.1), cyl(0.04, 0.04, 0.68, 5, 0xc9ccd2, 0.45, 0.34, 0.1),
      box(0.16, 0.34, 0.14, 0xd94f3d, -0.15, 0.17, 0.1), box(0.16, 0.34, 0.14, 0xd94f3d, 0.15, 0.17, 0.1), box(0.6, 0.36, 0.4, 0xdfe6ee, 0, 0.18, -0.55));
    g.add(fuel);
    const motel = grp(-3.5, 0.8, -4.0, face(-3.5, -4.0));
    motel.add(box(2.0, 0.44, 0.56, 0x7fc8c0, 0, 0.22, 0), box(2.1, 0.07, 0.72, 0xf2a0b4, 0, 0.47, 0.06));
    for (let k = 0; k < 4; k++) motel.add(box(0.14, 0.28, 0.03, 0xf2a0b4, -0.72 + k * 0.48, 0.14, 0.29), lit(new THREE.BoxGeometry(0.16, 0.12, 0.03), lampMat, -0.5 + k * 0.48, 0.26, 0.29));
    const motelSign = sign("MOTEL", 0.8, 0.26, "#1a1024", "#5fe0ff");
    motelSign.position.set(0.7, 1.0, 0.1);
    motel.add(motelSign, cyl(0.03, 0.03, 0.9, 4, 0x3a3d52, 0.7, 0.45, 0.06), box(0.86, 0.32, 0.05, 0x1a1024, 0.7, 1.0, 0.06, 0.04));
    g.add(motel);
    // the elevated freeway across the back, and the sign over it
    g.add(box(2 * S - 0.1, 0.22, 1.05, 0x6a6480, 0, 3.0, -5.4, 0.05), box(2 * S - 0.1, 0.05, 0.9, 0x34344e, 0, 3.12, -5.4, 0.04));
    for (const z of [-5.9, -4.9]) g.add(box(2 * S - 0.1, 0.2, 0.08, 0x857d98, 0, 3.2, z, 0.05));
    for (const x of [-5.4, -1.8, 1.8, 5.4]) g.add(box(0.42, 2.2, 0.5, 0x7a7390, x, 1.85, -5.4, 0.05), box(0.6, 0.2, 1.0, 0x7a7390, x, 2.82, -5.4, 0.05));
    const BX = 3.75, BY = 4.5, BZ = -4.7, boardBack = box(2.5, 1.0, 0.08, 0x2a1a4a, BX, BY, BZ, 0.04);
    boardBack.rotation.y = -0.3;
    g.add(cyl(0.05, 0.06, 3.4, 5, 0x3a3d52, BX - 0.8, 2.4, BZ - 0.3), cyl(0.05, 0.06, 3.4, 5, 0x3a3d52, BX + 0.8, 2.4, BZ + 0.18), boardBack);
    const board = sign("SUNSET CITY", 2.36, 0.88, "#2a1a4a", "#ffb45a");
    board.position.set(BX - Math.sin(0.3) * 0.07, BY, BZ + Math.cos(0.3) * 0.07);
    board.rotation.y = -0.3;
    g.add(board);

    // the sun going down behind the skyline
    const sunDisc = lit(new THREE.CircleGeometry(3.1, 28), new THREE.MeshBasicMaterial({ color: 0xff8a5c, fog: false, side: THREE.DoubleSide }), 0.4, 3.2, -6.3);
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xe85a8a, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    g.add(sunDisc, lit(new THREE.CircleGeometry(5.2, 28), haloMat, 0.4, 3.2, -6.4));

    // one draw call for everything static that shares a glowing material
    const gather = m => {
      const pos = [], v = new THREE.Vector3(), dead = [];
      root.updateMatrixWorld(true);
      root.traverse(o => {
        if (o.material !== m) return;
        const p = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry).attributes.position;
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z); }
        dead.push(o);
      });
      dead.forEach(o => o.parent.remove(o));
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.computeVertexNormals();
      root.add(lit(geo, m));
    };
    gather(winMat); gather(lampMat);

    // ---- who is where. s is how far round the ring a car has driven, in radians from the bank's door; r is its lane. ----
    /*paths*/
    const GO = 5.8, STOP = 17.2, UP = 1.4, DOWN = 0.9, HALT = 2 * TAU - 0.55, VMAX = HALT / (STOP - GO - (UP + DOWN) / 2);
    const LAG = [0.56, 0.98], BAY = [Math.PI / 2 - 0.13, Math.PI / 2 - 0.5], ROLL = [0, 0.3];
    const near = (a, b) => Math.abs(((a - b + Math.PI) % TAU + TAU) % TAU - Math.PI);
    const run = t => {                                                                                        // the getaway car, up to where it is stopped
      const T = Math.min(STOP, Math.max(GO, t)) - GO, L = STOP - GO;
      return T < UP ? VMAX * T * T / (2 * UP) : T < L - DOWN ? VMAX * (T - UP / 2) : HALT - VMAX * (L - T) * (L - T) / (2 * DOWN);
    };
    const taxiS = t => TAU * (t - 13.2) / LOOP, onS = [t => -TAU * (t - 18.0) / LOOP, t => -TAU * (t - 21.2) / LOOP];   // slow lane, and two coming the other way
    const wake = (s, t) => 1 - smooth((near(s, taxiS(t)) - 0.42) / 0.5);                                      // 1 while passing the taxi
    const startAt = LAG.map((lag, k) => { let t = GO; while (run(t) < BAY[k] + lag) t += 0.02; return t + k * 0.15; });
    // each gives [s, r] at time t of the loop, in one of a few reused pairs
    const PAIRS = Array.from({ length: 16 }, () => [0, 0]);
    let turn = 0;
    const pair = (s, r) => { const p = PAIRS[turn = (turn + 1) % 16]; p[0] = s; p[1] = r; return p; };
    const getaway = t => { const s = run(t), w = t > GO && t < STOP ? wake(s, t) : 0; return pair(s, OUT - w * 0.98 + Math.sin(s * 2.3) * 0.07 * smooth(t - GO) * smooth(STOP - t)); };
    const patrol = (t, k) => {
      const t0 = startAt[k], home = 20.5 + k * 0.25;
      if (t < t0) return pair(BAY[k], 5.36);
      if (t < home) { const s = mix(BAY[k], run(t) - LAG[k], smooth((t - t0) / 1.9)); return pair(s, mix(5.36, OUT - wake(s, t) * 0.98 + Math.sin(t * 1.7 + k * 2) * 0.09 * smooth(17 - t), smooth((t - t0) / 1.1))); }
      const u = smooth((t - home) / 3.0);
      return pair(mix(HALT - LAG[k], 2 * TAU + BAY[k], u), mix(OUT, 5.36, smooth((t - home - 1.75) / 1.1)));
    };
    const taxi = t => pair(taxiS(t), OUT + 0.16 * wake(run(t), t));
    const onward = (t, k) => pair(onS[k](t), INN - 0.14 * (1 - smooth((near(onS[k](t), run(t)) - 0.3) / 0.4)));
    /*end*/

    // ---- vehicles: the front is +z ----
    const wedge = (w, h, d, c, y, z, tw = 0.78, td = 0.62) => {                                                // a cabin that narrows towards the roof
      const geo = new THREE.BoxGeometry(w, h, d).toNonIndexed(), q = geo.attributes.position;
      for (let i = 0; i < q.count; i++) if (q.getY(i) > 0) q.setXYZ(i, q.getX(i) * tw, q.getY(i), q.getZ(i) * td);
      const m = fMesh(geo, c, 0.08); m.position.set(0, y, z); return m;
    };
    function car(body, roof, { len = 1.5, trim, bar } = {}) {
      const c = new THREE.Group();
      c.add(box(0.64, 0.17, len, body, 0, 0.22, 0, 0.04), wedge(0.6, 0.18, len * 0.56, 0x232a3c, 0.39, -len * 0.05), box(0.46, 0.04, len * 0.33, roof, 0, 0.49, -len * 0.05, 0.03),
        box(0.66, 0.05, len + 0.04, 0x2a2a34, 0, 0.13, 0, 0.03));
      if (trim) c.add(box(0.655, 0.09, len * 0.42, trim, 0, 0.23, -len * 0.03, 0.02));
      if (bar) c.add(box(0.44, 0.05, 0.14, 0x9aa0a8, 0, 0.53, -0.05));
      for (const x of [-0.3, 0.3]) for (const z of [0.31, -0.32]) { const w = cyl(0.13, 0.13, 0.1, 9, 0x15151a, x, 0.13, z * len, 0.04); w.rotation.z = Math.PI / 2; c.add(w); }
      c.rotation.order = "YXZ";
      c.userData.len = len;
      return fuse(c);
    }
    const coupe = car(0xf4f1ea, 0xf4f1ea, { trim: 0xff5f8a }), cops = [0, 1].map(() => car(0x1a1c2a, 0xf4f1ea, { trim: 0xf4f1ea, bar: true })), cab = car(0xf7b52c, 0xf7b52c, { trim: 0x24242c });
    const others = [car(0x3fc0b0, 0xf4f1ea, { len: 1.6 }), car(0xd94f6a, 0x2a2a34)];
    const cars = [coupe, ...cops, cab, ...others];
    g.add(...cars);
    // every head, tail and roof light in one draw call
    const lens = flock(new THREE.BoxGeometry(1, 1, 1), cars.length * 2 + 4, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    lens.mesh.userData.noShadow = true;
    const C = new THREE.Color(), LM = [], LX = new THREE.Matrix4(), HEAD = new THREE.Color(1.5, 1.3, 0.85), TAIL = new THREE.Color(0.75, 0.05, 0.05), BRAKE = new THREE.Color(2.4, 0.16, 0.12);
    const RED = new THREE.Color(2.6, 0.1, 0.2), BLUE = new THREE.Color(0.2, 0.4, 3.0), DARK = new THREE.Color(0.08, 0.06, 0.14);
    const at = (x, y, z, w, h, d) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(w, h, d));
    cars.forEach(c => LM.push([c, at(0, 0.24, c.userData.len / 2, 0.56, 0.06, 0.03)], [c, at(0, 0.25, -c.userData.len / 2, 0.58, 0.06, 0.03)]));
    cops.forEach(c => LM.push([c, at(-0.13, 0.59, -0.05, 0.19, 0.09, 0.14)], [c, at(0.13, 0.59, -0.05, 0.19, 0.09, 0.14)]));
    LM.forEach((_, i) => lens.mesh.setColorAt(i, HEAD));
    g.add(lens.mesh);
    const strobe = glow(0xff2030, 6, 5, 2);
    g.add(strobe);
    const NF = 7, flow = flock((() => { const o = new THREE.Group(); o.add(box(0.34, 0.14, 0.8, 0xffffff, 0, 0.14, 0, 0.05), box(0.3, 0.12, 0.4, 0x3a4260, 0, 0.27, -0.04, 0.05)); bake(o); return o.children[0].geometry; })(), NF);
    for (let k = 0; k < NF; k++) flow.mesh.setColorAt(k, C.set([0xf4f1ea, 0xf7b52c, 0xd94f6a, 0x3fc0b0, 0x8a7ad0][k % 5]));
    g.add(flow.mesh);

    // ---- people: two robbers, two officers, then the town ----
    const folk = [[-1.35, 5.1, 0.4], [-0.4, 4.98, 2.9], [0.75, 5.0, -0.5], [-2.75, 4.8, 0.2], [1.62, 6.9, 0.1], [1.85, 6.0, 1.2], [-1.75, 2.0, -0.3], [1.55, 2.15, 0.5], [5.2, -1.75, 1.9], [-4.95, 0.35, 1.7]];
    const crew = troupe([{ shirt: 0xff5f8a, trousers: 0x24202e, skin: 0x1c1a26, hat: 0xff5f8a, s: 1.0 }, { shirt: 0x5fe0d0, trousers: 0x24202e, skin: 0x1c1a26, hat: 0x5fe0d0, s: 1.08 },
      { shirt: 0x34447a, trousers: 0x20243a, hat: 0x20243a, s: 0.9 }, { shirt: 0x34447a, trousers: 0x20243a, skin: 0x8d5a3a, hat: 0x20243a, s: 0.9 },
      ...folk.map((_, k) => ({ shirt: [0xff6ab8, 0xf4f1ea, 0xffd27e, 0x8ad0c8, 0xd94f3d, 0x7fc8c0][k % 6], trousers: [0x4a5a7a, 0xe8c79a, 0x2a2a34][k % 3], skin: [0xe0b890, 0x8d5a3a, 0xc08a5e][k % 3], hat: k % 3 ? null : 0xf2d27a, s: 0.82 }))]);
    g.add(crew.mesh);
    const sacks = flock((() => { const o = new THREE.Group(); o.add(blob(0.17, 0xe2c27a, 0, 0, 0, 0.1, 0.2), blob(0.07, 0xb08a4a, 0, 0.17, 0, 0.1, 0.2)); bake(o); return o.children[0].geometry; })(), 2);
    const NN = 34, notes = flock(box(0.15, 0.012, 0.08, 0x7fe08a, 0, 0, 0, 0.1).geometry, NN), NS = 24, smoke = flock(blob(0.17, 0xe6dfe8, 0, 0, 0, 0.08, 0.3).geometry, NS);
    notes.mesh.userData.noShadow = smoke.mesh.userData.noShadow = true;
    g.add(sacks.mesh, notes.mesh, smoke.mesh);

    // a shoal in the bay, and something following it
    const NG = 13, shoal = flock((() => { const o = new THREE.Group(), body = blob(0.12, 0xff9a4a, 0, 0, 0, 0.15, 0), tail = cyl(0.001, 0.08, 0.14, 4, 0xffc56e, 0, 0, -0.17); body.scale.set(0.5, 0.8, 1.35); tail.rotation.x = Math.PI / 2; o.add(body, tail); bake(o); return o.children[0].geometry; })(), NG);
    const shark = grp(), sb = blob(0.3, 0x5a6a8a, 0, 0, 0, 0.1, 0); sb.scale.set(0.55, 0.6, 2.1);
    const fin = pyr(0.06, 0.42, 0.34, 0x5a6a8a, 0, 0.1, 0), fluke = pyr(0.05, 0.5, 0.26, 0x5a6a8a, 0, -0.2, -0.62);
    shark.add(sb, fin, fluke, box(0.7, 0.04, 0.2, 0x5a6a8a, 0, -0.05, 0.1));
    root.add(shoal.mesh, fuse(shark));

    // ---- the saucer (it is on at the drive-in most nights) ----
    const ufo = dyn(grp());
    ufo.add(cyl(0.5, 1.2, 0.22, 14, 0xb8c0d4, 0, 0.1, 0, 0.08), cyl(1.2, 0.62, 0.18, 14, 0x7a829a, 0, -0.1, 0, 0.08), cyl(0.5, 0.42, 0.06, 14, 0x3a4058, 0, -0.22, 0, 0.04));
    bake(ufo);
    const domeMat = emis(0x7dffd8, 1.3);
    ufo.add(lit(new THREE.SphereGeometry(0.44, 10, 6, 0, TAU, 0, Math.PI / 2), domeMat, 0, 0.2, 0));
    const NU = 10, rimLights = flock(new THREE.IcosahedronGeometry(0.075, 0), NU, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    rimLights.mesh.userData.noShadow = true;
    for (let k = 0; k < NU; k++) { rimLights.set(k, Math.cos(k / NU * TAU) * 1.0, -0.12, Math.sin(k / NU * TAU) * 1.0); rimLights.mesh.setColorAt(k, HEAD); }
    ufo.add(rimLights.mesh);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0x7dffd8, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide });
    const beam = lit(new THREE.CylinderGeometry(0.4, 1.15, 1, 14, 1, true).translate(0, -0.5, 0), beamMat);
    g.add(ufo, beam);
    const HX = Math.cos(Math.PI / 2 - HALT) * OUT, HZ = Math.sin(Math.PI / 2 - HALT) * OUT;
    const SKY = [[2.6, -3.4, 7.9, -3.6], [8.5, 3.0, 8.3, -3.4], [14.2, -3.2, 7.9, -3.0], [16.7, HX, 6.4, HZ], [20.4, HX, 6.7, HZ], [21.8, 0, 6.5, OUT], [23.7, 0, 6.3, OUT], [LOOP + 2.6, -3.4, 7.9, -3.6]];
    const upTo = [0, 0, 0];
    const saucer = t => {
      if (t < SKY[0][0]) t += LOOP;
      let i = 1; while (i < SKY.length - 1 && t > SKY[i][0]) i++;
      const u = smooth((t - SKY[i - 1][0]) / (SKY[i][0] - SKY[i - 1][0]));
      for (let k = 0; k < 3; k++) upTo[k] = mix(SKY[i - 1][k + 1], SKY[i][k + 1], u);
      return upTo;
    };

    const streetGlow = glow(0xffa050, 5, 9, 2);
    streetGlow.position.set(0.2, BLK + 2.6, 3.0);
    g.add(streetGlow);

    const H = 0.05;
    const drive = (c, now, was, next, slide = 0) => {                                                          // place a car from where it was and will be
      const a = Math.PI / 2 - now[0], ds = next[0] - was[0], v = ds * now[1] / (2 * H), vr = (next[1] - was[1]) / (2 * H), k = Math.abs(v) + 0.02, dir = v < -0.01 ? -1 : 1;
      const acc = Math.max(-1, Math.min(1, ((next[0] - now[0]) - (now[0] - was[0])) * now[1] / (H * H) / 5));
      c.position.set(Math.cos(a) * now[1], ROAD, Math.sin(a) * now[1]);
      c.rotation.set(-acc * dir * 0.075, Math.atan2(Math.sin(a) * k * dir + Math.cos(a) * vr, -Math.cos(a) * k * dir + Math.sin(a) * vr) + slide * Math.min(1, k / 4), v * 0.02 + vr * 0.05);
      return acc * dir;
    };
    const slow = new Float32Array(cars.length);

    return {
      group: root,
      animate(time) {
        const t = ((time % LOOP) + LOOP) % LOOP;
        slow[0] = drive(coupe, getaway(t), getaway(t - H), getaway(t + H), 0.2);
        for (let k = 0; k < 2; k++) slow[k + 1] = drive(cops[k], patrol(t, k), patrol(t - H, k), patrol(t + H, k), 0.1 * smooth(18 - t));
        slow[3] = drive(cab, taxi(t), taxi(t - H), taxi(t + H));
        for (let k = 0; k < 2; k++) slow[4 + k] = drive(others[k], onward(t, k), onward(t - H, k), onward(t + H, k));
        // taken: up into the beam, shaken, carried round and set down at the bank
        const [ux, uy, uz] = saucer(t), held = smooth((t - 17.15) / 1.5) * (1 - smooth((t - 22.1) / 1.4)), bob = Math.sin(time * 1.3) * 0.12;
        const bx = t > 23.6 || t < 5 ? 0 : ux, bz = t > 23.6 || t < 5 ? OUT : uz;
        if (t > 17.15) {
          const wild = held * (1 - smooth((t - 20.8) / 1.4));
          coupe.position.set(bx, ROAD + held * 3.5 + bob * held, bz);
          coupe.rotation.set(Math.sin(t * 5.1) * 0.35 * wild, coupe.rotation.y + mix(0, -0.55 + TAU, smooth((t - 17.4) / 5.4)), Math.sin(t * 4.3) * 0.4 * wild);
        }
        ufo.position.set(ux, uy + bob, uz);
        ufo.rotation.set(Math.sin(time * 0.9) * 0.07, time * 1.1, Math.cos(time * 0.7) * 0.07);
        const pull = smooth((t - 16.5) / 0.5) * (1 - smooth((t - 23.5) / 0.4));
        beam.visible = pull > 0.01;
        beam.position.set(ux, uy + bob - 0.2, uz);
        beam.scale.set(pull, uy + bob - 0.2 - ROAD, pull);
        beamMat.opacity = pull * (0.17 + Math.sin(time * 9) * 0.035);
        domeMat.emissiveIntensity = 1.1 + pull * 1.4;
        for (let k = 0; k < NU; k++) rimLights.mesh.setColorAt(k, C.setHex(k % 2 ? 0xff5ab0 : 0xffe36a).multiplyScalar(0.35 + 1.7 * Math.pow(0.5 + 0.5 * Math.sin(time * (2 + pull * 5) - k / NU * TAU), 3)));
        rimLights.mesh.instanceColor.needsUpdate = true;

        // lamps
        const chase = t > startAt[0] && t < 20.6, flip = Math.floor(time * 5) % 2;
        for (let i = 0; i < LM.length; i++) {
          const [c, local] = LM[i];
          c.updateMatrix();
          lens.mesh.setMatrixAt(i, LX.multiplyMatrices(c.matrix, local));
          if (i < cars.length * 2) lens.mesh.setColorAt(i, i % 2 === 0 ? HEAD : slow[i >> 1] < -0.12 || (i === 1 && (t < 0.4 || (t > 5 && t < GO) || t > 23.3)) ? BRAKE : TAIL);
          else lens.mesh.setColorAt(i, !chase ? DARK : (i + (i >> 1) + flip) % 2 ? (i % 2 ? BLUE : RED) : DARK);
        }
        lens.done(); lens.mesh.instanceColor.needsUpdate = true;
        strobe.position.copy(cops[0].position); strobe.position.y += 0.9;
        strobe.color.copy(pull > 0.3 && !chase ? domeMat.emissive : flip ? RED : BLUE);
        strobe.intensity = chase ? 2.6 : 0;
        alarm.emissiveIntensity = t > 3 && t < 20 && Math.floor(time * 4) % 2 ? 3 : 0.2;
        aerial.emissiveIntensity = Math.sin(time * 2.4) > 0 ? 2.2 : 0.2;

        // the job: in at a walk, out at a run
        for (let k = 0; k < 2; k++) {
          const w = t - k * 0.28, side = k ? 0.34 : -0.34, dz = 2.05, cz = OUT - 0.42;
          let x = side, z = cz, y = ROAD, ry = Math.PI, st = 0, sw = 0, lift = 0, bag = 0;
          const step = zz => zz < 2.42 ? BLK + 0.2 : zz < 2.7 ? BLK : ROAD;
          if (w < 0.55) { const u = smooth((w - 0.1) / 0.45); z = mix(OUT, cz, u); y = ROAD - 0.32 * (1 - u); }
          else if (w < 2.3) { const u = (w - 0.55) / 1.75; z = mix(cz, dz, u); x = mix(side, side * 0.35, u); y = step(z); st = (cz - z) * 11; sw = 0.6; }
          else if (w < 3.7) { z = 1.6; x = side * 0.3; y = BLK + 0.1; }
          else if (w < 4.75) { const u = (w - 3.7) / 1.05; z = mix(dz, cz, u); x = mix(side * 0.35, side, u); y = step(z); ry = 0; st = z * 9; sw = 1; lift = 0.5; bag = 1; }
          else if (w < 5.25) { const u = smooth((w - 4.75) / 0.4); z = mix(cz, OUT, u); y = ROAD - 0.32 * u + Math.sin(u * Math.PI) * 0.12; ry = 0; bag = 1 - u; }
          else y = -1;
          crew.set(k, x, y, z, ry, st, sw, lift);
          sacks.set(k, x + 0.2, y + 0.42 + Math.abs(Math.sin(st)) * 0.05, z - 0.06, 0, w * 2, 0.3, bag);
          // the officers: out of the cars, a good look up, and back in
          const v = t - 18.0 - k * 0.3, a = Math.PI / 2 - (HALT - LAG[k]), out = smooth(v / 0.5) * (1 - smooth((v - 1.9) / 0.45)), ro = OUT - 0.7 * out;
          crew.set(2 + k, Math.cos(a) * ro, v < 0 || v > 2.4 ? -1 : ROAD - 0.32 * (1 - out), Math.sin(a) * ro, Math.atan2(HX - Math.cos(a) * ro, HZ - Math.sin(a) * ro), 0, 0, out * (k ? 2.6 + Math.sin(t * 9) * 0.3 : 1.2), -0.28 * out);
        }
        sacks.done();
        const awe = smooth((t - 17.4) / 0.8) * (1 - smooth((t - 22.4) / 1.2));
        for (let k = 0; k < folk.length; k++) {
          const [x, z, ry] = folk[k], y = k === 4 || k === 5 ? 1.18 : k === 6 || k === 7 ? BLK : 0.87, look = Math.atan2(bx - x, bz - z), d = ((look - ry + Math.PI) % TAU + TAU) % TAU - Math.PI, up = smooth(awe * 1.5 - rnd(k) * 0.5);
          crew.set(4 + k, x, y + up * Math.max(0, Math.sin(t * 7 + k * 2)) * 0.06, z, ry + d * up, 0, 0, 0.15 + Math.max(0, Math.sin(time * 0.8 + k * 1.9)) * 0.25 + up * (k % 2 ? 2.5 : 1.3), -0.2 * up);
        }
        crew.done();

        // money: shed on the bank steps, then shaken out of the car on to the street
        for (let k = 0; k < NN; k++) {
          const first = k < 10, t0 = first ? 3.95 + k * 0.1 : 18.1 + (k - 10) * 0.115, a = t - t0, life = first ? 5 : 3.6;
          if (a <= 0 || a > life) { notes.set(k, 0, -1, 0, 0, 0, 0, 0); continue; }
          const x0 = first ? (k % 2 ? 0.3 : -0.2) : mix(HX, 0, smooth((t0 - 20.4) / 1.4)), z0 = first ? 2.3 + k * 0.15 : mix(HZ, OUT, smooth((t0 - 20.4) / 1.4)), y0 = first ? 1.75 : 4.2, land = first && z0 < 2.7 ? BLK + 0.2 : ROAD + 0.03;
          const drop = Math.max(land, y0 + (first ? 0.4 * a - 1.3 * a * a : -1.25 * a)), air = drop > land ? 1 : 0, f = Math.min(a, first ? 1 : (y0 - land) / 1.25), q = rnd(k) * TAU;
          notes.set(k, x0 + Math.cos(q) * f * (first ? 0.45 : 0.42) + Math.sin(f * 4 + k) * 0.12, drop, z0 + Math.sin(q) * f * (first ? 0.3 : 0.42), air * a * 4, k + f * 3, air * Math.sin(a * 5) * 0.6, smooth((life - a) * 2) * 1.15);
        }
        notes.done();

        // tyre smoke: off the line, through the bends, and at the end
        for (let k = 0; k < NS; k++) {
          const e = (Math.floor(t * 15) - k) / 15, a = (t - e) / (NS / 15), who = k % 3, n = e < 0 ? null : who === 2 ? patrol(e, 0) : getaway(e);
          const amount = !n ? 0 : who === 2 ? smooth((e - 16.2) * 4) * smooth((17.3 - e) * 6) * 0.9 : Math.max(smooth((e - GO + 0.1) * 8) * smooth((7.2 - e) * 1.5) * 1.1, smooth((e - 16.2) * 4) * smooth((17.2 - e) * 6), e > GO && e < 16.4 ? 0.34 : 0);
          if (amount < 0.02) { smoke.set(k, 0, -1, 0, 0, 0, 0, 0); continue; }
          const an = Math.PI / 2 - n[0] + 0.17, rr = n[1] + (k % 2 ? 0.26 : -0.2);
          smoke.set(k, Math.cos(an) * rr, ROAD + 0.12 + a * 0.45, Math.sin(an) * rr, k, a * 2, 0, amount * (0.5 + a * 1.2) * smooth((1 - a) * 2.5));
        }
        smoke.done();
        for (let k = 0; k < NF; k++) {
          const dir = k % 2 ? 1 : -1, x = (fract(time * (k % 2 ? 0.075 : 0.062) + k / NF + 0.13) * 2 - 1) * 6.6;
          flow.set(k, x * dir, 3.14, -5.4 + dir * 0.22, 0, dir * Math.PI / 2, 0, smooth((6.6 - Math.abs(x)) * 2));
        }
        flow.done();

        for (let k = 0; k < NG + 1; k++) {                                                                      // a long oval through the bay; the shark is the last in line
          const last = k === NG, a = time * 0.42 - (last ? 0.95 : rnd(k) * 0.5), wide = 5.1, x = Math.cos(a) * wide, z = 6.28 + Math.sin(a) * 0.24 + (last ? 0 : (rnd(k + 3) - 0.5) * 0.2), y = (last ? 0.5 : 0.1 + (rnd(k + 6) - 0.5) * 0.6) + Math.sin(a * 2) * 0.05, ry = Math.atan2(-Math.sin(a) * wide, Math.cos(a) * 0.24);
          if (last) { shark.position.set(x, y, z); shark.rotation.y = ry + Math.sin(time * 4) * 0.07; } else shoal.set(k, x, y, z, 0, ry + Math.sin(time * 9 + k) * 0.18, 0, 0.9 + rnd(k + 8) * 0.4);
        }
        shoal.done();
        haloMat.opacity = 0.2 + Math.sin(time * 0.7) * 0.05;
        boat.position.y = 0.86 + Math.sin(time * 1.4) * 0.04;
        boat.rotation.z = Math.sin(time * 1.1) * 0.06;
        for (let k = 0; k < 21; k++) {
          const row = Math.floor(k / 7), u = fract(time * 0.2 + row / 3), i = k % 7;
          surf.set(k, (i - 3) * 1.75 + Math.sin(k * 2.4) * 0.4, SEA + 0.012, SHORE + 1.7 - u * 0.95 + row * 0.12 + Math.sin(i * 1.9 + row) * 0.1, 0, Math.sin(k * 1.7) * 0.12, 0, Math.sin(u * Math.PI));
        }
        surf.done();
      }
    };
  }
