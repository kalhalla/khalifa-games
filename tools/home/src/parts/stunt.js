  // STUNTMANIA '76 — the canyon jump: a ramp on each rim, a ring of fire slung over the drop
  function buildStunt() {
    const g = new THREE.Group();
    const M = 2.1, BED = -1.0;                       // plateau top, canyon floor
    const RED = 0xd94f3d, WHT = 0xf4f1e8, BLU = 0x2f4f9f, WOOD = 0x7a5236;

    // the block: two plateaus of banded sandstone and a canyon stepped down between them
    const bands = [[2.1, 1.6, 1.3, 0xd6924f], [1.6, 1.1, 1.12, 0xc8683a], [1.1, 0.75, 0.95, 0xe0a468], [0.75, 0.2, 0.82, 0xb4552f], [0.2, -0.3, 0.64, 0xc8683a], [-0.3, BED, 0.5, 0x9a4f30]];
    const flat = m => { m.userData.flat = true; return m; };
    for (const [y1, y0, w, c] of bands) for (const s of [-1, 1]) {
      g.add(flat(box(S - w, y1 - y0, 2 * S, c, s * (S + w) / 2, (y1 + y0) / 2, 0, 0)));
    }
    g.add(flat(box(2 * S, 0.6, 2 * S, 0x8a4a30, 0, BED - 0.3, 0, 0)), flat(box(2 * S, BED - 0.6 - BLOCK_FLOOR, 2 * S, 0x6f3c2a, 0, (BED - 0.6 + BLOCK_FLOOR) / 2, 0, 0)));
    const mesaH = (x, z) => rise(x, z, 5.6, 0.6, 2);
    landTop(g, { x0: -S + 0.02, x1: -1.3, nx: 12, y: M + 0.006, base: M - 0.02, h: mesaH, colour: 0xdda05c, wall: 0xd6924f, edges: [1, 0, 1, 1] });
    landTop(g, { x0: 1.3, x1: S - 0.02, nx: 12, y: M + 0.006, base: M - 0.02, h: mesaH, colour: 0xdda05c, wall: 0xd6924f, edges: [1, 1, 1, 0] });
    // the river that cut it, rocks and scrub on the ledges
    g.add(lit(new THREE.BoxGeometry(0.66, 0.08, 2 * S - 0.02), new THREE.MeshStandardMaterial({ color: 0x3fb0c8, roughness: 0.1, metalness: 0.15, flatShading: true, transparent: true, opacity: 0.7 }), 0.05, BED + 0.04, 0));
    for (let k = 0; k < 22; k++) {
      const s = k % 2 ? 1 : -1, i = 1 + (k * 3) % 4, z = -6.3 + k * 0.6 + fract(k * 0.37) * 0.3;
      const x = s * (bands[i][2] + bands[i + 1][2]) / 2, y = bands[i + 1][0];
      if (Math.abs(z + 3.4) < 0.9) continue;                        // keep the bridge's legs clear
      if (k % 3) g.add(blob(0.16 + fract(k * 0.61) * 0.16, k % 4 ? 0xb4552f : 0xc98a55, x, y + 0.08, z));
      else { const sc = tuft(0x8a9a4a, 1.1); sc.position.set(x, y, z); g.add(sc); }
    }
    for (const [px, pz, pr] of [[-0.3, -5.6, 0.2], [0.34, -1.6, 0.16], [-0.36, 1.2, 0.22], [0.3, 4.9, 0.18], [-0.32, 6.1, 0.14]]) g.add(blob(pr, 0x8a4a30, px, BED + pr * 0.4, pz));

    const onTop = (x, z) => { const r = Math.hypot(x, z); return Math.abs(x) > 1.5 && (r < 3.0 || r > 4.0) ? M + 0.01 + mesaH(x, z) : null; };
    scatter(g, 120, 3, onTop, r => pebble(r > 0.5 ? 0xb4552f : 0xc98a55, r));
    scatter(g, 90, 4, onTop, r => tuft(r > 0.5 ? 0xc9b25a : 0x9a9a4a, 0.7 + r * 0.5));

    for (const [bx, bz, br, bh] of [[-5.6, -5.3, 1.05, 3.4], [-3.5, -5.7, 0.8, 2.3], [6.0, -3.2, 0.75, 2.5], [-5.9, 5.5, 0.75, 1.7], [5.9, 5.9, 0.6, 1.3]]) {
      const butte = fMesh(jitter(new THREE.CylinderGeometry(br * 0.8, br, bh, 7, 2), 0.3), 0xb4552f, 0.2);
      butte.position.set(bx, bh / 2 + M - 0.1, bz);
      g.add(butte, cyl(br * 0.62, br * 0.8, 0.5, 7, 0xc8683a, bx, bh + M + 0.1, bz, 0.18));
    }
    g.add(cactus(-6.1, 3.3, 0.8, M), cactus(-3.0, 6.0, 0.7, M), cactus(3.2, 6.1, 0.75, M), cactus(6.2, 4.3, 0.8, M), cactus(-2.4, -6.1, 0.7, M),
      cactus(2.1, -1.6, 0.6, M), cactus(-2.2, 0.3, 0.65, M), cactus(2.4, -6.2, 0.8, M));

    // everything on the jump line lives in the arena, turned so the jump crosses the canyon at the front
    const arena = grp(0, 0, 0, -2.37);
    g.add(arena);
    const arm = a => { const o = grp(0, 0, 0, a); arena.add(o); return o; };
    const R = 3.5;

    function ramp(o, s) {                            // s = 1 take-off, -1 landing
      const r = new THREE.Group();
      r.add(box(2.7, 0.2, 1.7, RED), box(2.72, 0.22, 0.5, WHT, 0, 0, 0, 0.05),
        box(2.74, 0.34, 0.1, BLU, 0, 0.08, 0.86), box(2.74, 0.34, 0.1, BLU, 0, 0.08, -0.86));
      for (const sx of [-1.0, -0.35, 0.35, 1.0]) {
        r.add(box(0.13, 0.13, 0.03, WHT, sx, 0.1, 0.92, 0.03), box(0.13, 0.13, 0.03, WHT, sx, 0.1, -0.92, 0.03));
      }
      r.position.set(R, M + 0.52, 0);
      r.rotation.set(0.42 * s, Math.PI / 2, 0);
      o.add(r);
      for (const dx of [-0.7, 0.7]) {
        o.add(box(0.12, 1.0, 0.12, WOOD, R + dx, M + 0.5, -1.15 * s), box(0.1, 0.62, 0.1, WOOD, R + dx, M + 0.31, -0.4 * s));
        const brace = box(0.07, 1.25, 0.07, 0x6b4a33, R + dx, M + 0.45, -0.78 * s);
        brace.rotation.x = 0.75 * s;
        o.add(brace);
      }
      o.add(box(1.5, 0.08, 0.08, 0x6b4a33, R, M + 0.55, -1.15 * s), box(1.5, 0.08, 0.08, 0x6b4a33, R, M + 0.2, -1.15 * s));
    }
    ramp(arm(0), 1);
    ramp(arm(1.6), -1);

    // the ring of fire, slung on a cable between two towers, one on each rim
    const fireMat = emis(0xff7a1a, 2.4);
    const HY = M + 3.62;
    const hoop = arm(0.8);
    hoop.add(lit(new THREE.TorusGeometry(1.15, 0.07, 6, 22), fireMat, R, HY, 0), box(0.04, 0.04, 4.3, 0x3a3632, R, M + 5.0, 0, 0.03), box(0.03, 0.26, 0.03, 0x3a3632, R, M + 4.88, 0, 0.03));
    for (const tz of [-2.1, 2.1]) {
      hoop.add(cyl(0.07, 0.1, 5.1, 5, WOOD, R - 0.3, M + 2.55, tz), cyl(0.07, 0.1, 5.1, 5, WOOD, R + 0.3, M + 2.55, tz), box(0.8, 0.08, 0.08, WOOD, R, M + 5.0, tz),
        box(0.75, 0.07, 0.07, WOOD, R, M + 3.3, tz), box(0.75, 0.07, 0.07, WOOD, R, M + 1.6, tz));
      const xb = box(0.06, 1.8, 0.06, 0x6b4a33, R, M + 2.45, tz); xb.rotation.z = 0.36;
      const xc = box(0.06, 1.8, 0.06, 0x6b4a33, R, M + 4.15, tz); xc.rotation.z = -0.36;
      hoop.add(xb, xc);
    }
    const flames = [];
    for (let k = 0; k < 12; k++) {
      const th = k / 12 * Math.PI * 2;
      const f = lit(new THREE.ConeGeometry(0.11, 0.42, 5), fireMat, R + Math.cos(th) * 1.2, HY + Math.sin(th) * 1.2, 0);
      f.rotation.z = th - Math.PI / 2;
      hoop.add(f);
      flames.push(f);
    }
    const fireLight = glow(0xff8a2a, 10, 8, 2);
    fireLight.position.set(R, HY, 0);
    hoop.add(fireLight);

    // the trestle bridge the circuit comes home over
    const BZ = -3.4;
    g.add(box(3.3, 0.1, 1.15, WOOD, 0, M, BZ), box(3.3, 0.06, 0.06, 0x6b4a33, 0, M + 0.36, BZ + 0.55), box(3.3, 0.06, 0.06, 0x6b4a33, 0, M + 0.36, BZ - 0.55));
    for (const px of [-1.5, -0.75, 0, 0.75, 1.5]) for (const s of [-1, 1]) g.add(box(0.06, 0.4, 0.06, 0x6b4a33, px, M + 0.18, BZ + 0.55 * s));
    for (const px of [-0.42, 0.42]) for (const s of [-1, 1]) {
      g.add(box(0.11, M - BED, 0.11, WOOD, px, (M + BED) / 2, BZ + 0.45 * s));
      const xb = box(0.07, 1.5, 0.07, 0x6b4a33, 0, 0.4 + (px > 0 ? 1.0 : -0.4), BZ + 0.45 * s);
      xb.rotation.z = px > 0 ? 0.6 : -0.6;
      g.add(xb);
    }
    g.add(box(0.95, 0.08, 1.0, 0x6b4a33, 0, 1.2, BZ), box(0.95, 0.08, 1.0, 0x6b4a33, 0, -0.1, BZ));

    // grandstand on the west rim, facing the drop
    const kit = [RED, WHT, 0x3d6cd9, 0xf5c451, 0x59a06a, 0xe08a3a];
    const stand = grp(-4.9, 0, 0.5, Math.PI / 2);
    for (let k = 0; k < 3; k++) {
      stand.add(box(3.4, 0.3 * (k + 1), 0.45, 0x8a6a4a, 0, M + 0.15 * (k + 1), -0.6 - 0.45 * k));
      for (let i = 0; i < 8; i++) {
        const fan = person(kit[(i * 3 + k) % kit.length], 0x3a3340, 0.8);
        fan.position.set(-1.47 + i * 0.42, M + 0.3 * (k + 1), -0.6 - 0.45 * k);
        stand.add(fan);
      }
    }
    g.add(stand);

    // the marquee on the east rim
    const SZ = -1.95;
    const mq = grp(4.05, 0, -3.2, -0.3);
    mq.add(cyl(0.06, 0.08, 3.4, 5, WOOD, -1.75, M + 1.7, SZ), cyl(0.06, 0.08, 3.4, 5, WOOD, 1.75, M + 1.7, SZ),
      box(3.7, 1.1, 0.1, BLU, 0, M + 2.95, SZ));
    const marquee = sign("STUNTMANIA '76", 3.4, 0.82, "#b3261e", "#fff3d6");
    marquee.position.set(0, M + 2.95, SZ + 0.06);
    mq.add(marquee);
    const bulbs = [emis(0xffe9a8, 2.6), emis(0xffe9a8, 0.4)];
    for (let k = 0; k < 14; k++) {
      mq.add(lit(new THREE.SphereGeometry(0.06, 6, 5), bulbs[k % 2], -1.69 + k * 0.26, M + 3.56, SZ + 0.04),
        lit(new THREE.SphereGeometry(0.06, 6, 5), bulbs[(k + 1) % 2], -1.69 + k * 0.26, M + 2.34, SZ + 0.04));
    }
    g.add(mq);

    // paddock on the east rim: rocket sled on its rail, hay, drums, the borrowed BMX, the next rider up
    const pd = grp(7.0, 0, 0.6, -Math.PI / 2);
    const sled = grp(-1.3, M, 1.3, 0.55);
    sled.add(box(2.4, 0.05, 0.06, 0x4a4650, 0, 0.05, 0.16), box(2.4, 0.05, 0.06, 0x4a4650, 0, 0.05, -0.16));
    const sbody = cyl(0.2, 0.2, 1.1, 8, RED, 0.1, 0.34, 0), snose = fMesh(new THREE.ConeGeometry(0.2, 0.5, 8), WHT, 0.05);
    sbody.rotation.z = Math.PI / 2;
    snose.rotation.z = -Math.PI / 2;
    snose.position.set(0.9, 0.34, 0);
    sled.add(sbody, snose, box(0.3, 0.34, 0.04, WHT, -0.4, 0.62, 0), box(0.3, 0.04, 0.6, WHT, -0.4, 0.34, 0), box(0.9, 0.1, 0.4, 0x4a4650, 0.1, 0.13, 0));
    const jet = lit(new THREE.ConeGeometry(0.15, 0.7, 6), fireMat, -0.8, 0.34, 0);
    jet.rotation.z = Math.PI / 2;
    sled.add(jet);
    pd.add(sled);
    for (const [hx, hy, hz, hr] of [[1.2, 0.25, 1.5, 0.1], [1.95, 0.25, 1.25, 0.5], [1.5, 0.75, 1.4, 0.3], [0.2, 0.25, 2.2, 1.2]]) {
      const b = box(0.8, 0.5, 0.55, 0xd9b36a, hx, M + hy, hz, 0.15);
      b.rotation.y = hr;
      pd.add(b);
    }
    pd.add(cyl(0.26, 0.26, 0.62, 9, 0x3d6cd9, -0.5, M + 0.31, 2.3), cyl(0.26, 0.26, 0.62, 9, RED, -1.0, M + 0.31, 2.55),
      cyl(0.26, 0.26, 0.62, 9, 0x4a8a5a, -0.75, M + 0.93, 2.42));
    const rider2 = person(WHT, WHT, 1.0);
    rider2.add(box(0.2, 0.18, 0.2, RED, 0, 0.66, 0, 0.05));
    rider2.position.set(0.75, M, 1.0);
    pd.add(rider2);
    {
      const bmx = grp(1.15, M, 0.75, 0.9);
      for (const wx of [0.3, -0.3]) {
        const w = fMesh(new THREE.TorusGeometry(0.17, 0.04, 5, 10), 0x1c1a26, 0.04);
        w.position.set(wx, 0.2, 0);
        bmx.add(w);
      }
      bmx.add(box(0.5, 0.05, 0.05, 0xf5c451, 0, 0.36, 0), box(0.05, 0.3, 0.05, 0xf5c451, 0.26, 0.42, 0), box(0.05, 0.05, 0.34, 0x2a2438, 0.26, 0.58, 0),
        box(0.16, 0.04, 0.1, 0x2a2438, -0.16, 0.44, 0));
      bmx.rotation.z = 0.12;
      pd.add(bmx);
    }
    g.add(pd);

    // flag poles and bunting from the towers
    const pen = [RED, WHT, BLU];
    for (const sx of [-1, 1]) {
      g.add(cyl(0.04, 0.05, 2.4, 5, WHT, 4.1 * sx, M + 1.2, 5.6), box(0.5, 0.26, 0.03, sx > 0 ? RED : BLU, 4.1 * sx + 0.27, M + 2.24, 5.6, 0.05));
      bunting(g, 2.1 * sx, M + 5.0, 3.5, 4.1 * sx, M + 2.4, 5.6, 9, pen, 0.4);
      bunting(g, 2.1 * sx, M + 5.0, 3.5, 3.4 * sx, M + 2.6, 1.0, 9, pen, 0.4);
      g.add(cyl(0.04, 0.05, 2.6, 5, WHT, 3.4 * sx, M + 1.3, 1.0));
    }

    // stunt bike + rider
    const pivot = dyn(new THREE.Group());
    const wrapper = new THREE.Group();
    const spin = grp(0, 0.6, 0);
    const bike = grp(0, -0.6, 0);
    for (const wx of [0.52, -0.52]) {
      const w = fMesh(new THREE.TorusGeometry(0.27, 0.09, 6, 12), 0x1c1a26, 0.04);
      w.position.set(wx, 0.28, 0);
      bike.add(w);
    }
    const torso = fMesh(new THREE.CapsuleGeometry(0.15, 0.3, 3, 8), WHT, 0.06);
    torso.position.set(-0.05, 0.95, 0);
    torso.rotation.z = -0.5;
    bike.add(box(0.95, 0.24, 0.16, RED, 0, 0.5, 0), box(0.4, 0.18, 0.2, WHT, 0.18, 0.66, 0, 0.06), box(0.05, 0.05, 0.5, 0x2a2438, 0.46, 0.78, 0),
      torso, blob(0.16, RED, 0.14, 1.13, 0, 0.05, 0.05), box(0.34, 0.12, 0.1, 0x3d6cd9, -0.12, 0.62, 0.16), box(0.34, 0.12, 0.1, 0x3d6cd9, -0.12, 0.62, -0.16),
      box(0.3, 0.04, 0.3, BLU, -0.3, 1.0, 0, 0.04));
    spin.add(bike);
    wrapper.add(spin);
    wrapper.rotation.y = Math.PI / 2;
    wrapper.position.set(R, M + 0.05, 0);
    pivot.add(wrapper);
    arena.add(pivot);
    bake(bike);

    const TAU = Math.PI * 2;
    return {
      group: g,
      animate(t) {
        const a = (t * 1.05) % TAU;
        pivot.rotation.y = a;
        const b = a > Math.PI ? a - TAU : a;
        let y = 0, rot = 0;
        if (b > -0.35 && b <= 0.35) { y = (b + 0.35) / 0.7 * 1.07; rot = 0.42 * smooth((b + 0.4) / 0.2); }
        else if (b > 0.35 && b < 1.25) {
          const p = (b - 0.35) / 0.9;
          y = 1.07 + Math.sin(p * Math.PI) * 1.95;
          rot = 0.42 * Math.cos(p * Math.PI) + TAU * smooth(p);            // one clean backflip over the drop
        } else if (b >= 1.25 && b < 1.95) { y = 1.07 * (1 - (b - 1.25) / 0.7); rot = -0.42 * (1 - smooth((b - 1.8) / 0.15)); }
        wrapper.position.y = M + 0.05 + y;
        spin.rotation.z = rot;
        const fl = 2.0 + Math.sin(t * 13) * 0.5 + Math.sin(t * 7.1) * 0.4;
        fireMat.emissiveIntensity = fl;
        fireLight.intensity = 5 + fl * 2.5;
        flames.forEach((f, k) => { f.scale.y = 0.8 + Math.sin(t * 11 + k * 1.9) * 0.35; });
        const on = Math.floor(t * 3) % 2;
        bulbs[0].emissiveIntensity = on ? 2.6 : 0.4;
        bulbs[1].emissiveIntensity = on ? 0.4 : 2.6;
      }
    };
  }
