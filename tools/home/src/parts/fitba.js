  // FITBA CRAZY — a full 7-a-side match under the lights
  function buildFitba() {
    const g = blockBase([[0.45, 0x6a4a34], [0.9, 0x6a4a34], [0.7, 0x5a5a52], [1.0, 0x45463f]], false);
    const turfH = (x, z) => rise(x, z, 5.95, 0.45, 5);
    landTop(g, { h: turfH, colour: 0x2e7a44, wall: 0x6a4a34 });
    scatter(g, 200, 6, (x, z) => (z > 4.6 || (Math.abs(x) > 4.4 && Math.abs(z) > 3.7) || (Math.abs(x) > 5.4 && Math.abs(z) > 2.5)) ? 0.71 + turfH(x, z) : null,
      r => tuft(r > 0.5 ? 0x4fb866 : 0x3f9a52, 0.7 + r * 0.5));
    const TOP = 1.1;
    const WHT = 0xf4f7f2;

    g.add(box(9.6, 0.5, 6.4, 0x2e8c49, 0, 0.85, 0, 0.08));
    for (let i = 0; i < 6; i += 2) g.add(box(1.53, 0.02, 6.0, 0x37a457, -3.83 + i * 1.53, 1.11, 0, 0.05));
    const mkLine = (w, d, x, z) => g.add(box(w, 0.03, d, WHT, x, 1.125, z, 0.02));
    mkLine(9.2, 0.1, 0, 2.95); mkLine(9.2, 0.1, 0, -2.95);
    mkLine(0.1, 6.0, 4.55, 0); mkLine(0.1, 6.0, -4.55, 0); mkLine(0.1, 6.0, 0, 0);
    for (const s of [1, -1]) {
      mkLine(0.08, 3.0, 3.35 * s, 0); mkLine(1.2, 0.08, 3.95 * s, 1.5); mkLine(1.2, 0.08, 3.95 * s, -1.5);
      mkLine(0.08, 1.5, 4.1 * s, 0); mkLine(0.45, 0.08, 4.32 * s, 0.75); mkLine(0.45, 0.08, 4.32 * s, -0.75);
      mkLine(0.12, 0.12, 3.65 * s, 0);
    }
    const circle = fMesh(new THREE.TorusGeometry(1.0, 0.04, 4, 24), WHT, 0.02);
    circle.rotation.x = Math.PI / 2;
    circle.position.y = 1.125;
    g.add(circle);

    // goals with nets, corner flags
    const netMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
    for (const s of [1, -1]) {
      const x = 4.6 * s;
      g.add(box(0.08, 0.08, 2.2, WHT, x, TOP + 0.9, 0, 0.02), box(0.08, 0.9, 0.08, WHT, x, TOP + 0.45, 1.1, 0.02), box(0.08, 0.9, 0.08, WHT, x, TOP + 0.45, -1.1, 0.02),
        box(0.05, 0.05, 2.2, WHT, x + 0.55 * s, TOP + 0.5, 0, 0.02), box(0.05, 0.5, 0.05, WHT, x + 0.55 * s, TOP + 0.25, 1.1, 0.02), box(0.05, 0.5, 0.05, WHT, x + 0.55 * s, TOP + 0.25, -1.1, 0.02));
      g.add(lit(new THREE.BoxGeometry(0.55, 0.88, 2.2), netMat, x + 0.28 * s, TOP + 0.45, 0));
      for (const cz of [2.95, -2.95]) {
        g.add(cyl(0.02, 0.02, 0.6, 4, WHT, 4.55 * s, TOP + 0.3, cz), box(0.18, 0.12, 0.02, 0xf5c451, 4.55 * s - 0.1 * s, TOP + 0.54, cz, 0.04));
      }
    }

    // stands: the main stand behind, a terrace at each end, all full
    const kit = [0xf5c451, 0x9a5fd9, 0xf5c451, 0xf4f1e8, 0x9a5fd9, 0xd94f3d, 0x3d6cd9, 0xf5c451, 0x9a5fd9];
    const crowd = [dyn(new THREE.Group()), dyn(new THREE.Group())];
    let seat = 0;
    const sit = (x, y, z) => {
      const fan = person(kit[(seat * 5 + (seat >> 3)) % kit.length], 0x2a2a34, 0.72);
      fan.position.set(x, y, z);
      crowd[seat++ % 2].add(fan);
    };
    for (let k = 0; k < 4; k++) {
      const z = -3.95 - k * 0.5, h = 0.34 * (k + 1);
      g.add(box(7.6, h, 0.5, k % 2 ? 0x6a7080 : 0x5a6070, 0, 0.7 + h / 2 + 0.3, z, 0.1));
      for (let i = 0; i < 17; i++) if (!(k < 2 && i > 6 && i < 10)) sit(-3.44 + i * 0.43, 1.0 + h, z);
    }
    g.add(box(1.1, 0.72, 0.1, 0x15151c, 0, 1.36, -3.69, 0.03));                 // players' tunnel
    g.add(box(7.6, 0.12, 2.1, 0x3a4150, 0, 3.75, -4.75, 0.06), box(7.6, 2.9, 0.1, 0x4a5262, 0, 2.3, -5.76, 0.06));
    for (const px of [-3.8, 3.8]) g.add(box(0.12, 2.9, 0.12, 0x3a4150, px, 2.3, -3.8, 0.04));
    for (const s of [1, -1]) {
      for (let k = 0; k < 3; k++) {
        const x = (5.55 + k * 0.42) * s, h = 0.32 * (k + 1);
        if (Math.hypot(x, 2.2) > 6.75) continue;
        g.add(box(0.42, h, 4.2 - k * 0.5, 0x5a6070, x, 0.7 + h / 2 + 0.3, 0, 0.1));
        for (let i = 0; i < 8 - k; i++) sit(x, 1.0 + h, (-1.75 + k * 0.22) + i * 0.5);
      }
    }
    crowd.forEach(c => g.add(bake(c)));

    // hoardings, dugouts, the scoreboard
    const ads = [0xd94f3d, 0xf4f1e8, 0x3d6cd9, 0xf5c451, 0x59e07a, 0xff8a3d, 0x9a5fd9, 0xf4f1e8];
    for (let i = 0; i < 8; i++) {
      g.add(box(0.92, 0.26, 0.05, ads[i], -3.36 + i * 0.96, TOP + 0.13, -3.4, 0.05));
      g.add(box(0.92, 0.2, 0.05, ads[(i + 3) % 8], -3.36 + i * 0.96, TOP + 0.1, 3.42, 0.05));
    }
    for (const sx of [-1.6, 1.6]) {
      g.add(box(1.3, 0.06, 0.5, 0xdfe6f0, sx, TOP + 0.62, 4.0, 0.04), box(1.3, 0.56, 0.05, 0x9fb4d8, sx, TOP + 0.32, 4.24, 0.04),
        box(1.2, 0.12, 0.3, 0x3a4150, sx, TOP + 0.14, 4.02, 0.04));
      for (let i = 0; i < 3; i++) {
        const sub = person(sx < 0 ? 0xf5c451 : 0x9a5fd9, 0x1c1a26, 0.7);
        sub.position.set(sx - 0.4 + i * 0.4, TOP + 0.2, 4.02);
        sub.rotation.y = Math.PI;
        g.add(sub);
      }
    }
    g.add(box(2.7, 1.0, 0.16, 0x15151c, 0, 4.36, -5.6, 0.04));
    const score = sign("FITBA 2 – 1", 2.5, 0.8, "#0b0f14", "#59e07a");
    score.position.set(0, 4.36, -5.5);
    g.add(score);

    // the league trophy, pitchside
    g.add(box(0.44, 0.5, 0.44, 0x2a2a34, 0, TOP + 0.25, 4.1, 0.05));
    const gold = new THREE.MeshStandardMaterial({ color: 0xf5c451, emissive: 0x7a5a10, emissiveIntensity: 0.5, roughness: 0.3, metalness: 0.8, flatShading: true });
    const cup = dyn(grp(0, TOP + 0.5, 4.1));
    cup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.13, 0.12, 8), gold), new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.08, 0.3, 8), gold));
    cup.children[0].position.y = 0.06;
    cup.children[1].position.y = 0.3;
    for (const s of [1, -1]) {
      const hnd = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 4, 8), gold);
      hnd.position.set(0.2 * s, 0.32, 0);
      cup.add(hnd);
    }
    g.add(cup);

    // floodlight towers
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0x222430, emissive: 0xfff2cc, emissiveIntensity: 2.4, flatShading: true });
    for (const [fx, fz] of [[5.0, 3.3], [-5.0, 3.3], [5.3, -3.4], [-5.3, -3.4]]) {
      g.add(cyl(0.07, 0.11, 4.6, 6, 0x5a6070, fx, 3.0, fz));
      for (let k = 0; k < 3; k++) g.add(box(0.34, 0.04, 0.04, 0x5a6070, fx, 2.2 + k * 1.0, fz, 0.04));
      const head = new THREE.Group();
      head.add(box(1.0, 0.7, 0.1, 0x2a2e3a, 0, 0, -0.06, 0.04));
      for (let i = 0; i < 6; i++) head.add(lit(new THREE.BoxGeometry(0.24, 0.24, 0.05), bulbMat, -0.31 + (i % 3) * 0.31, 0.16 - (i > 2) * 0.32, 0.02));
      head.position.set(fx, 5.5, fz);
      head.lookAt(new THREE.Vector3(0, 1.4, 0));
      g.add(head);
    }
    const pitchGlow = glow(0xdfe8ff, 30, 16, 1.8);
    pitchGlow.position.set(0, 6, 0);
    g.add(pitchGlow);
    const pen = [0xf5c451, 0x9a5fd9, 0xf4f1e8];
    bunting(g, -5.0, 5.0, 3.3, 5.0, 5.0, 3.3, 26, pen, 0.9);

    // the match: two sevens, a referee and a stateless passing game
    const ball = dyn(blob(0.2, 0xffffff, 0, 0, 0, 0.04, 0));
    g.add(ball);
    function mkPlayer(shirt, shorts) {
      const p = dyn(new THREE.Group());
      const skin = 0xe8c39e;
      const core = new THREE.Group();
      core.add(box(0.24, 0.3, 0.15, shirt, 0, 0.47, 0, 0.08), box(0.22, 0.12, 0.14, shorts, 0, 0.28, 0, 0.05), blob(0.095, skin, 0, 0.72, 0, 0.05, 0.05));
      p.add(core);
      bake(core);
      const limbs = { legs: [], arms: [] };
      for (const side of [1, -1]) {
        const legGeo = new THREE.BoxGeometry(0.08, 0.26, 0.09);
        legGeo.translate(0, -0.13, 0);
        const leg = fMesh(legGeo, skin, 0.05);
        leg.position.set(0.055 * side, 0.27, 0);
        const armGeo = new THREE.BoxGeometry(0.06, 0.24, 0.07);
        armGeo.translate(0, -0.12, 0);
        const armM = fMesh(armGeo, shirt, 0.06);
        armM.position.set(0.165 * side, 0.6, 0);
        p.add(leg, armM);
        limbs.legs.push(leg);
        limbs.arms.push(armM);
      }
      p.userData.limbs = limbs;
      g.add(p);
      return p;
    }
    const yellowSlots = [[-4.3, 0], [-2.9, 1.5], [-2.9, -1.5], [-1.7, 0], [-0.4, 1.9], [-0.4, -1.9], [0.9, 0.3]];
    const purpleSlots = yellowSlots.map(([x, z]) => [-x, -z]);
    const teamY = yellowSlots.map((_, i) => mkPlayer(i ? 0xf5c451 : 0x59e07a, 0x1c1a26));
    const teamP = purpleSlots.map((_, i) => mkPlayer(i ? 0x9a5fd9 : 0xff8a3d, 0xf4f1e8));
    const ref = mkPlayer(0x1c1a26, 0x1c1a26);

    const hp = (n, s) => fract(Math.sin(n * 127.1 + s * 311.7) * 43758.5453);
    const wpx = n => (hp(n, 1) - 0.5) * 7.0;
    const wpz = n => (hp(n, 2) - 0.5) * 4.4;
    const clampN = (v, lim) => Math.min(lim, Math.max(-lim, v));
    const PASS = 1.15;
    const look = new THREE.Vector3();

    function drivePlayer(p, slot, isKeeper, bx, bz, t, i, pull = 0.4) {
      let px, pz;
      if (isKeeper) {
        px = slot[0];
        pz = clampN(bz * 0.6, 0.95);
      } else {
        px = clampN(slot[0] + (bx - slot[0]) * pull + Math.sin(t * 0.9 + i) * 0.12, 4.1);
        pz = clampN(slot[1] + (bz - slot[1]) * (pull + 0.05) + Math.cos(t * 0.8 + i) * 0.12, 2.6);
      }
      p.position.set(px, TOP, pz);
      p.lookAt(g.localToWorld(look.set(bx, TOP, bz)));
      const sw = Math.sin(t * 9 + i * 1.3) * 0.55;
      const L = p.userData.limbs;
      L.legs[0].rotation.x = sw;  L.legs[1].rotation.x = -sw;
      L.arms[0].rotation.x = -sw * 0.8; L.arms[1].rotation.x = sw * 0.8;
    }

    return {
      group: g,
      animate(t) {
        const seg = Math.floor(t / PASS), f = (t % PASS) / PASS;
        const e = f * f * (3 - 2 * f);
        const bx = wpx(seg) + (wpx(seg + 1) - wpx(seg)) * e;
        const bz = wpz(seg) + (wpz(seg + 1) - wpz(seg)) * e;
        const arc = (0.3 + hp(seg, 3) * 0.7) * Math.sin(Math.PI * f);
        ball.position.set(bx, TOP + 0.2 + arc, bz);
        ball.rotation.x = t * 6; ball.rotation.z = t * 4;
        teamY.forEach((p, i) => drivePlayer(p, yellowSlots[i], i === 0, bx, bz, t, i));
        teamP.forEach((p, i) => drivePlayer(p, purpleSlots[i], i === 0, bx, bz, t, i + 7));
        drivePlayer(ref, [0, -1.2], false, bx, bz, t, 15, 0.7);
        crowd[0].position.y = Math.max(0, Math.sin(t * 5.2)) * 0.07;
        crowd[1].position.y = Math.max(0, Math.sin(t * 5.2 + 1.9)) * 0.07;
        cup.rotation.y = t * 0.8;
      }
    };
  }
