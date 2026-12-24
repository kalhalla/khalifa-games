  // SUNSET CITY: GETAWAY — the bank job at dusk: downtown, the coast, the suburbs, and something in the sky
  function buildSunset() {
    const root = new THREE.Group();
    const g = grp(0, 0, -0.8);                       // the city, set back to leave room for the sea
    root.add(g);
    const ROAD = 0.92, BLK = 1.1, MID = 3.72, OUT = 4.22, INN = 3.22;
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

    // downtown
    const winMat = new THREE.MeshStandardMaterial({ color: 0xffd27e, emissive: 0xffb45a, emissiveIntensity: 1.2, roughness: 0.6 });
    [[-0.95, -1.15, 1.25, 4.8, 1.25, 0x2a3a55], [0.55, -1.5, 1.15, 3.5, 1.1, 0x32466b], [1.75, -0.35, 1.05, 2.5, 1.05, 0xf2a0b4], [-1.85, 0.05, 1.0, 1.9, 1.0, 0x8ad0c8], [0.35, -0.2, 0.9, 1.5, 0.8, 0xe8c79a]].forEach(([bx, bz, w, h, d, c], n) => {
      g.add(box(w, h, d, c, bx, BLK + h / 2, bz));
      g.add(box(w * 0.7, 0.16, d * 0.7, 0x24283a, bx, BLK + h + 0.08, bz, 0.06));
      let row = 0;
      for (let y = 0.45; y < h - 0.3; y += 0.55, row++) {
        if ((row + n) % 3 === 0) continue;
        g.add(lit(new THREE.BoxGeometry(w + 0.04, 0.2, d * 0.62), winMat, bx, BLK + y, bz), lit(new THREE.BoxGeometry(w * 0.62, 0.2, d + 0.04), winMat, bx, BLK + y, bz));
      }
    });
    g.add(lit(new THREE.BoxGeometry(0.12, 1.5, 0.5), new THREE.MeshBasicMaterial({ color: 0xff6ab8 }), 2.34, BLK + 1.7, -0.1));
    g.add(cyl(0.02, 0.03, 1.2, 4, 0x8a8fa8, -0.95, BLK + 5.4, -1.15));
    const aerial = emis(0xff2a30, 2);
    g.add(lit(new THREE.SphereGeometry(0.06, 6, 5), aerial, -0.95, BLK + 6.05, -1.15));

    // the bank: steps, columns, pediment, and the crew coming out with the bags
    const bank = grp(0, BLK, 1.55);
    bank.add(box(1.9, 0.95, 0.8, 0xe9e2d0, 0, 0.55, 0), box(2.1, 0.1, 1.25, 0xd6cfbc, 0, 0.05, 0.15), box(2.0, 0.08, 1.1, 0xd6cfbc, 0, 0.13, 0.12),
      box(2.1, 0.22, 1.05, 0xe9e2d0, 0, 1.13, 0.1), pyr(2.1, 0.4, 1.05, 0xcfc7b2, 0, 1.24, 0.1), box(0.4, 0.56, 0.04, 0x2a2438, 0, 0.45, 0.41));
    for (const cx of [-0.78, -0.27, 0.27, 0.78]) bank.add(cyl(0.07, 0.08, 0.86, 8, 0xf4eedd, cx, 0.6, 0.55, 0.05));
    const bankSign = sign("BANK", 1.1, 0.2, "#e9e2d0", "#2a2438");
    bankSign.position.set(0, 1.13, 0.64);
    bank.add(bankSign);
    const alarm = emis(0xff2030, 2);
    bank.add(lit(new THREE.BoxGeometry(0.14, 0.14, 0.1), alarm, 0.8, 0.86, 0.45));
    for (const [rx, rz, rr] of [[-0.25, 0.82, 0.3], [0.3, 0.9, -0.2]]) {
      const crook = person(0x1c1a26, 0x1c1a26, 0.72);
      crook.add(blob(0.11, 0xb89a5a, 0.2, 0.2, 0.05, 0.1, 0.2));
      crook.position.set(rx, 0.17, rz);
      crook.rotation.y = rr;
      bank.add(crook);
    }
    g.add(bank);
    const lampMat = emis(0xffc98a, 2.2);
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
    g.add(palm(-3.4, 4.2, 0.8, 0.08), palm(3.7, 3.9, 0.75, -0.1), palm(-5.3, 3.0, 0.9, 0.05, 0.8), palm(5.4, 2.6, 0.85, -0.06, 0.8), palm(-2.0, -5.6, 0.9, 0.04, 0.8), palm(5.75, 0.9, 0.8, -0.05, 0.8));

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
    const surf = [0, 1, 2].map(k => {
      const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false });
      const w = lit(new THREE.BoxGeometry(9.5 - k * 2.2, 0.012, 0.07), m, (k - 1) * 1.4, SEA + 0.012, SHORE + 0.9 + k * 0.6);
      w.userData.z = w.position.z;
      root.add(w);
      return w;
    });

    // the suburbs
    const face = (x, z) => Math.atan2(-x, -z);
    [[-5.55, 0.9, 0xf2e2b4, 0x9a5a4a], [-5.65, -0.7, 0xbfe0d6, 0x4a5a7a], [-5.15, -2.3, 0xf2c0b4, 0x7a4a5a], [-4.3, -3.75, 0xe2d8f0, 0x5a4a7a]].forEach(([hx, hz, wall, roofC]) => {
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
    const motel = grp(-2.9, 0.8, -5.0, face(-2.9, -5.0));
    motel.add(box(2.0, 0.44, 0.56, 0x7fc8c0, 0, 0.22, 0), box(2.1, 0.07, 0.72, 0xf2a0b4, 0, 0.47, 0.06));
    for (let k = 0; k < 4; k++) motel.add(box(0.14, 0.28, 0.03, 0xf2a0b4, -0.72 + k * 0.48, 0.14, 0.29), lit(new THREE.BoxGeometry(0.16, 0.12, 0.03), lampMat, -0.5 + k * 0.48, 0.26, 0.29));
    const motelSign = sign("MOTEL", 0.8, 0.26, "#1a1024", "#5fe0ff");
    motelSign.position.set(0.7, 1.0, 0.1);
    motel.add(motelSign, cyl(0.03, 0.03, 0.9, 4, 0x3a3d52, 0.7, 0.45, 0.06), box(0.86, 0.32, 0.05, 0x1a1024, 0.7, 1.0, 0.06, 0.04));
    g.add(motel);
    const boardBack = box(2.1, 0.86, 0.08, 0x2a1a4a, 3.3, 2.9, -4.9, 0.04);
    boardBack.rotation.y = -0.4;
    g.add(cyl(0.05, 0.06, 1.9, 5, 0x3a3d52, 2.6, 1.75, -5.2), cyl(0.05, 0.06, 1.9, 5, 0x3a3d52, 4.0, 1.75, -4.6), boardBack);
    const board = sign("SUNSET CITY", 2.0, 0.76, "#2a1a4a", "#ffb45a");
    board.position.set(3.32, 2.9, -4.85);
    board.rotation.y = -0.4;
    g.add(board);

    // the sun going down behind the skyline
    const sunDisc = lit(new THREE.CircleGeometry(3.1, 28), new THREE.MeshBasicMaterial({ color: 0xff8a5c, fog: false, side: THREE.DoubleSide }), 0.4, 3.2, -6.3);
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xe85a8a, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    g.add(sunDisc, lit(new THREE.CircleGeometry(5.2, 28), haloMat, 0.4, 3.2, -6.4));

    // traffic. Front of every car is -z.
    function car(bodyC, roofC, len = 1.5) {
      const c = dyn(new THREE.Group());
      c.add(box(0.62, 0.2, len, bodyC, 0, 0.2, 0, 0.06), box(0.52, 0.17, len * 0.42, roofC, 0, 0.37, 0.14, 0.06));
      for (const [wx, wz] of [[-0.31, -0.32 * len], [0.31, -0.32 * len], [-0.31, 0.33 * len], [0.31, 0.33 * len]]) {
        const w = cyl(0.13, 0.13, 0.1, 8, 0x111114, wx, 0.13, wz, 0.04);
        w.rotation.z = Math.PI / 2;
        c.add(w);
      }
      bake(c);
      c.add(lit(new THREE.BoxGeometry(0.5, 0.06, 0.04), headMat, 0, 0.22, -len / 2 - 0.01), lit(new THREE.BoxGeometry(0.56, 0.07, 0.04), tailMat, 0, 0.24, len / 2 + 0.01));
      return c;
    }
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfff2c0 }), tailMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
    const chase = grp(0, ROAD, 0);
    const coupe = car(0x0c0c10, 0x16161c);
    coupe.position.set(OUT, 0, 0);
    const cops = [-0.75, -1.2].map((lag, k) => {
      const armG = grp(0, 0, 0, lag);
      const cop = car(0xf2efe8, 0x15151b);
      const redMat = new THREE.MeshBasicMaterial({ color: 0xff2030 }), blueMat = new THREE.MeshBasicMaterial({ color: 0x2040ff });
      cop.add(lit(new THREE.BoxGeometry(0.2, 0.08, 0.14), redMat, -0.12, 0.5, 0.14), lit(new THREE.BoxGeometry(0.2, 0.08, 0.14), blueMat, 0.12, 0.5, 0.14));
      cop.position.set(OUT + (k ? -0.25 : 0.12), 0, 0);
      armG.add(cop);
      chase.add(armG);
      return { cop, redMat, blueMat };
    });
    const strobe = glow(0xff2030, 5, 5, 2);
    strobe.position.set(0, 0.8, 0);
    cops[0].cop.add(strobe);
    chase.add(coupe);
    const traffic = grp(0, ROAD, 0);
    [[0.4, 0xf2c230, 0x2a2a30, 1.4], [2.6, 0x8ad0c8, 0xf4f1e8, 2.3], [4.6, 0xd94f3d, 0x2a2a30, 1.4]].forEach(([a, bc, rc, len]) => {
      const armG = grp(0, 0, 0, a);
      const v = car(bc, rc, len);
      v.position.set(INN, 0, 0);
      v.rotation.y = Math.PI;
      armG.add(v);
      traffic.add(armG);
    });
    g.add(chase, traffic);

    // the thing in the sky after dark
    const ufo = dyn(grp(0, 9.2, 0));
    const hull = cyl(0.5, 1.15, 0.2, 12, 0xaab2c8, 0, 0.1, 0, 0.08), belly = cyl(1.15, 0.6, 0.16, 12, 0x7a829a, 0, -0.08, 0, 0.08);
    ufo.add(hull, belly);
    bake(ufo);
    const domeMat = emis(0x7dffd8, 1.6);
    ufo.add(lit(new THREE.SphereGeometry(0.42, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), domeMat, 0, 0.2, 0));
    const ufoLights = [emis(0xffe36a, 2.5), emis(0xff5ab0, 2.5)];
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2;
      ufo.add(lit(new THREE.SphereGeometry(0.07, 6, 5), ufoLights[k % 2], Math.cos(a) * 0.95, -0.02, Math.sin(a) * 0.95));
    }
    const tractorMat = new THREE.MeshBasicMaterial({ color: 0x7dffd8, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide });
    const tGeo = new THREE.ConeGeometry(0.9, 8.2, 14, 1, true);
    tGeo.translate(0, -4.1, 0);
    ufo.add(lit(tGeo, tractorMat, 0, -0.1, 0));
    g.add(ufo);

    const streetGlow = glow(0xffa050, 5, 9, 2);
    streetGlow.position.set(0.2, BLK + 2.6, 3.0);
    g.add(streetGlow);

    return {
      group: root,
      animate(t) {
        chase.rotation.y = t * 0.8;
        traffic.rotation.y = -t * 0.3;
        coupe.rotation.y = 0.36 + Math.sin(t * 2.3) * 0.12;                // sawing at the wheel
        const on = Math.floor(t * 6) % 2;
        cops.forEach(({ cop, redMat, blueMat }, k) => {
          const f = (on + k) % 2;
          redMat.color.setHex(f ? 0xff2030 : 0x3a0a10);
          blueMat.color.setHex(f ? 0x0a1040 : 0x2a50ff);
          cop.rotation.y = 0.12 + Math.sin(t * 1.9 + k * 2) * 0.1;
        });
        strobe.color.setHex(on ? 0xff2030 : 0x2a50ff);
        alarm.emissiveIntensity = Math.floor(t * 3) % 2 ? 2.6 : 0.3;
        aerial.emissiveIntensity = Math.sin(t * 2.4) > 0 ? 2.2 : 0.2;
        haloMat.opacity = 0.2 + Math.sin(t * 0.7) * 0.05;
        const ua = t * 0.35;
        ufo.position.set(Math.cos(ua) * 2.6, 9.2 + Math.sin(t * 0.9) * 0.35, Math.sin(ua) * 2.6 + 0.6);
        ufo.rotation.y = t * 1.2;
        ufo.rotation.z = Math.sin(t * 0.7) * 0.08;
        ufoLights[0].emissiveIntensity = on ? 2.8 : 0.5;
        ufoLights[1].emissiveIntensity = on ? 0.5 : 2.8;
        tractorMat.opacity = 0.07 + Math.sin(t * 3) * 0.025;
        boat.position.y = 0.86 + Math.sin(t * 1.4) * 0.04;
        boat.rotation.z = Math.sin(t * 1.1) * 0.06;
        seaMat.opacity = 0.78 + Math.sin(t * 0.8) * 0.03;
        surf.forEach((w, k) => {
          const u = (t * 0.25 + k / 3) % 1;
          w.material.opacity = Math.sin(u * Math.PI) * 0.6;
          w.position.z = w.userData.z - u * 0.4;
        });
      }
    };
  }
