  // SHACKLETON — a round block, one crater: the lander, the fallen astronaut, three robots keeping vigil
  function buildMoon() {
    const g = new THREE.Group();
    const T = 0.72;
    const SUIT = 0xc9cfdd, GREY = 0x8a91a5;
    const RO = S - 0.05, RI = 4.75;                  // block radius, crater floor radius

    // a round block: the diorama is one crater, its wall high behind and cut low in front
    {
      let y = 0.7;
      for (const [hgt, c] of [[0.4, 0x9aa2b5], [0.5, 0x7d8498], [0.9, 0x666d80], [1.25, 0x4a5062]]) {
        const slab = fMesh(new THREE.CylinderGeometry(RO, RO, hgt, 48), c, 0);
        slab.position.y = y - hgt / 2;
        slab.userData.flat = true;
        g.add(slab);
        y -= hgt;
      }
      const floor = new THREE.RingGeometry(0.01, RI + 0.1, 40, 7);
      floor.rotateX(-Math.PI / 2);
      const fm = fMesh(floor, 0x9aa2b5, 0.1);
      fm.position.y = 0.708;
      fm.userData.flat = true;
      g.add(fm);
      const prof = [[RI, 0], [5.25, 0.32], [5.8, 1.0], [6.2, 0.9], [RO, 0.5]];
      const SEG = 48, wallH = a => (0.42 + 1.75 * smooth((1 - Math.sin(a)) / 2 * 1.15)) * (0.88 + 0.24 * fract(Math.sin(a * 37.7) * 9137.3));
      const pt = (k, j) => { const a = k / SEG * Math.PI * 2, [r, hh] = prof[j]; return [Math.cos(a) * r, T + hh * wallH(a), Math.sin(a) * r]; };
      const tri = [];
      for (let k = 0; k < SEG; k++) {
        for (let j = 0; j < prof.length - 1; j++) {
          const a = pt(k, j), b = pt(k + 1, j), c = pt(k, j + 1), d = pt(k + 1, j + 1);
          tri.push(...a, ...b, ...d, ...a, ...d, ...c);
        }
        const c = pt(k, prof.length - 1), d = pt(k + 1, prof.length - 1);
        tri.push(c[0], 0.7, c[2], ...c, ...d, c[0], 0.7, c[2], ...d, d[0], 0.7, d[2]);    // the cut face of the wall
      }
      const wg = new THREE.BufferGeometry();
      wg.setAttribute("position", new THREE.Float32BufferAttribute(tri, 3));
      const wall = fMesh(wg, 0x8f97ab, 0.16);
      wall.userData.flat = true;
      g.add(wall);
    }
    scatter(g, 120, 9, (x, z) => Math.hypot(x, z) < RI - 0.2 ? 0.72 : null, r => pebble(r > 0.5 ? 0x767e92 : 0x8a92a6, r));
    const pull = (x, z, lim = 4.2) => { const r = Math.hypot(x, z); return r > lim ? [x * lim / r, z * lim / r] : [x, z]; };

    const CR = [2.3, -1.0];
    const rim = fMesh(jitter(new THREE.TorusGeometry(1.35, 0.36, 6, 16), 0.2), 0x848ca0, 0.18);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(CR[0], T - 0.05, CR[1]);
    g.add(rim, cyl(1.2, 1.2, 0.04, 14, 0x3a4052, CR[0], T + 0.04, CR[1], 0.1));
    const iceMat = new THREE.MeshStandardMaterial({ color: 0xbfe6ff, emissive: 0x3f8fd0, emissiveIntensity: 0.7, roughness: 0.2, flatShading: true });
    for (const [ix, iz, is] of [[0.0, 0.1, 0.3], [-0.45, -0.3, 0.22], [0.4, -0.4, 0.18], [-0.2, 0.55, 0.16]]) {
      const ice = lit(new THREE.IcosahedronGeometry(is, 0), iceMat, CR[0] + ix, T + 0.1, CR[1] + iz);
      ice.scale.y = 0.45;
      ice.rotation.y = ix * 9;
      g.add(ice);
    }
    // drill rig on the crater floor
    g.add(cyl(0.03, 0.03, 1.5, 4, GREY, CR[0] + 0.5, T + 0.75, CR[1] + 0.45), box(0.5, 0.1, 0.5, 0x6a7186, CR[0] + 0.5, T + 0.1, CR[1] + 0.45));
    for (const a of [0.5, 2.6, 4.7]) {
      const leg = box(0.04, 1.2, 0.04, GREY, CR[0] + 0.5 + Math.cos(a) * 0.3, T + 0.55, CR[1] + 0.45 + Math.sin(a) * 0.3);
      leg.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
      g.add(leg);
    }
    const bit = dyn(cyl(0.07, 0.02, 0.5, 5, 0xd9a441, CR[0] + 0.5, T + 0.4, CR[1] + 0.45));
    g.add(bit);

    for (const [rx, rz, rs] of [[-4.6, 2.6, 0.5], [-2.4, 4.6, 0.55], [5.2, 1.7, 0.4], [0.9, 4.9, 0.32], [-5.2, -0.8, 0.35], [3.2, 4.2, 0.3], [-0.9, -3.1, 0.28], [2.2, 1.7, 0.18], [-3.3, 0.6, 0.2]]) {
      const [qx, qz] = pull(rx, rz);
      const rock = blob(rs, 0x767e92, qx, T - 0.06 + rs * 0.4, qz, 0.22, 0.4);
      rock.rotation.set(rx, rz, rs);
      g.add(rock);
    }
    for (const [cx, cz, cr] of [[-3.7, 0.9, 0.5], [0.3, -2.9, 0.42], [1.3, -4.0, 0.3], [3.9, 1.3, 0.28]]) {
      const r2 = fMesh(new THREE.TorusGeometry(cr, cr * 0.26, 4, 10), 0x8a92a6, 0.14);
      r2.rotation.x = Math.PI / 2;
      r2.position.set(cx, T, cz);
      g.add(r2, cyl(cr * 0.85, cr * 0.85, 0.03, 10, 0x6a7186, cx, T + 0.03, cz, 0.08));
    }

    // the lander, back left: gold-foil descent stage, crew cabin, ladder
    const LD = [-2.6, -1.7];
    const lander = grp(LD[0], T, LD[1], 0.5);
    lander.add(cyl(0.75, 0.75, 0.55, 8, 0xc9993c, 0, 1.0, 0, 0.16), cyl(0.5, 0.62, 0.7, 8, 0xd7dded, 0, 1.62, 0, 0.1), box(0.36, 0.36, 0.3, 0xa9b1c6, 0, 1.6, 0.56),
      cyl(0.18, 0.34, 0.36, 8, 0x4a4f5e, 0, 0.56, 0), cyl(0.02, 0.02, 0.7, 4, GREY, 0.3, 2.3, -0.1), box(0.26, 1.0, 0.04, GREY, 0, 0.5, 1.0));
    lander.children[5].rotation.x = -0.32;
    const hatch = lit(new THREE.BoxGeometry(0.2, 0.2, 0.03), emis(0xffe3b0, 1.4), 0, 1.62, 0.72);
    lander.add(hatch);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + Math.PI / 4;
      const leg = box(0.07, 1.25, 0.07, 0xbdbab3, Math.cos(a) * 0.95, 0.6, Math.sin(a) * 0.95);
      leg.rotation.set(-Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5);
      lander.add(leg, cyl(0.2, 0.24, 0.07, 8, 0xc9993c, Math.cos(a) * 1.25, 0.04, Math.sin(a) * 1.25));
    }
    g.add(lander);

    // footprints from the ladder to where he fell
    const AS = [-0.9, 1.9];
    const start = [LD[0] + 0.9, LD[1] + 1.2];
    for (let k = 0; k < 11; k++) {
      const u = (k + 0.5) / 11.5;
      const fx = start[0] + (AS[0] - 0.9 - start[0]) * u + Math.sin(u * 7) * 0.22, fz = start[1] + (AS[1] - 0.4 - start[1]) * u;
      const fp = box(0.12, 0.02, 0.22, 0x6a7186, fx + (k % 2 ? 0.11 : -0.11), T + 0.03, fz, 0.05);
      fp.rotation.y = 0.5;
      g.add(fp);
    }

    // the fallen astronaut: face down, a red light under the visor
    const astro = grp(AS[0], T - 0.1, AS[1], 0.25);
    const helmet = fMesh(new THREE.IcosahedronGeometry(0.52, 1), 0xd7dded, 0.1);
    helmet.position.set(0.95, 0.42, 0);
    const armL = box(0.95, 0.2, 0.22, SUIT, 0.5, 0.2, 0.58); armL.rotation.y = 0.6;
    const armR = box(0.95, 0.2, 0.22, SUIT, 0.2, 0.2, -0.62); armR.rotation.y = -1.1;
    const legL = box(1.25, 0.22, 0.26, SUIT, -1.25, 0.18, 0.26); legL.rotation.y = -0.14;
    const legR = box(1.25, 0.22, 0.26, SUIT, -1.2, 0.18, -0.3); legR.rotation.y = 0.3;
    astro.add(helmet, box(1.15, 0.5, 0.78, SUIT, -0.15, 0.36, 0), box(0.75, 0.32, 0.55, 0xa9b1c6, -0.2, 0.72, 0), armL, armR, legL, legR,
      box(0.3, 0.2, 0.3, 0xb9c0d0, 0.95, 0.2, 0.75), box(0.3, 0.16, 0.34, 0xb9c0d0, -1.9, 0.14, 0.3), box(0.3, 0.16, 0.34, 0xb9c0d0, -1.8, 0.14, -0.5),
      box(0.3, 0.06, 0.2, 0xd94f3d, -0.2, 0.9, 0, 0.04));
    const glowMat = emis(0xff2020, 1.6);
    astro.add(lit(new THREE.SphereGeometry(0.24, 8, 8), glowMat, 1.2, 0.2, 0));
    const redLight = glow(0xff2020, 8, 6, 2);
    redLight.position.set(1.25, 0.5, 0);
    astro.add(redLight);
    g.add(astro);

    // three small robots, circling
    const eyeMat = emis(0x59e07a, 2.2);
    const bots = [[0xd7dded, 0], [0xb9c4d6, 1], [0xe0b060, 2]].map(([c, kind]) => {
      const b = dyn(new THREE.Group());
      b.add(box(0.42, 0.28, 0.5, c, 0, 0.36, 0));
      for (const [wx, wz] of [[0.16, 0.26], [-0.16, 0.26], [0.16, -0.26], [-0.16, -0.26]]) {
        const w = cyl(0.11, 0.11, 0.08, 6, 0x1c1a26, wx, 0.11, wz, 0.04);
        w.rotation.x = Math.PI / 2;
        b.add(w);
      }
      if (kind === 0) b.add(cyl(0.015, 0.015, 0.5, 4, GREY, -0.12, 0.75, 0), box(0.14, 0.1, 0.14, 0x3a4052, -0.12, 1.02, 0));
      if (kind === 1) b.add(box(0.5, 0.03, 0.34, 0x1f2f6a, -0.05, 0.56, 0, 0.05));
      if (kind === 2) { const armB = box(0.05, 0.05, 0.5, GREY, 0.3, 0.46, 0); armB.rotation.y = Math.PI / 2; armB.rotation.z = 0.5; b.add(armB); }
      bake(b);
      b.add(lit(new THREE.SphereGeometry(0.06, 6, 6), eyeMat, 0.22, 0.4, 0));
      g.add(b);
      return b;
    });

    // the foothold: beacon, supply crates, a solar wing, a dish turned to Earth
    const FH = [-3.2, 2.7];
    g.add(box(0.8, 0.6, 0.8, GREY, 3.0, T + 0.3, 2.5), box(0.6, 0.45, 0.6, 0x9aa2b5, 3.75, T + 0.22, 2.1), cyl(0.03, 0.03, 1.7, 5, GREY, 3.0, T + 1.45, 2.5));
    const beaconMat = emis(0xff2a30, 1.2);
    g.add(lit(new THREE.SphereGeometry(0.13, 8, 8), beaconMat, 3.0, T + 2.35, 2.5));
    for (const s of [-1, 1]) {
      const wing = box(0.95, 0.04, 0.6, 0x1f2f6a, FH[0] + 0.55 * s, T + 0.85, FH[1], 0.06);
      wing.rotation.x = 0.5;
      g.add(wing);
    }
    g.add(cyl(0.035, 0.05, 0.85, 5, GREY, FH[0], T + 0.42, FH[1]));
    const dish = dyn(grp(-4.2, T + 0.9, 0.2));
    const bowl = cyl(0.5, 0.08, 0.2, 10, 0xd7dded, 0, 0.25, 0);
    dish.add(bowl, cyl(0.012, 0.012, 0.4, 4, GREY, 0, 0.45, 0));
    dish.rotation.z = 0.7;
    g.add(bake(dish), cyl(0.04, 0.06, 0.9, 5, GREY, -4.2, T + 0.45, 0.2));
    // the wreck he came looking for
    const wreck = grp(1.5, T, 3.8, 0.9);
    wreck.add(box(0.9, 0.4, 0.6, 0x6a7186, 0, 0.18, 0), box(0.8, 0.03, 0.5, 0x1f2f6a, 0.5, 0.42, 0.2, 0.06), cyl(0.14, 0.14, 0.08, 6, 0x1c1a26, -0.6, 0.1, 0.5, 0.04));
    wreck.rotation.z = 0.22;
    wreck.children[1].rotation.z = 0.7;
    g.add(wreck);

    return {
      group: g,
      animate(t) {
        const pulse = Math.sin(t * 2.2);
        glowMat.emissiveIntensity = 1.2 + Math.max(0, pulse) * 1.6;
        redLight.intensity = 5 + Math.max(0, pulse) * 9;
        beaconMat.emissiveIntensity = 0.3 + (Math.sin(t * 2.8) > 0.4 ? 2.0 : 0);
        bots.forEach((b, k) => {
          const a = t * 0.3 + k * Math.PI * 2 / 3, r = 2.05 + (k === 1 ? 0.35 : 0);
          b.position.set(AS[0] + 0.1 + Math.cos(a) * r, T - 0.02, AS[1] + Math.sin(a) * r * 0.8);
          b.rotation.y = -a - Math.PI / 2;
        });
        dish.rotation.y = Math.sin(t * 0.2) * 0.6 + 2.4;
        bit.rotation.y = t * 6;
        bit.position.y = T + 0.36 + Math.sin(t * 1.4) * 0.08;
        iceMat.emissiveIntensity = 0.6 + Math.sin(t * 1.1) * 0.2;
      }
    };
  }
