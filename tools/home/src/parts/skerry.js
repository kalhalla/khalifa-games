  // SKERRYTOWN — a town being stacked out of the sea. A 20-second loop: three floors drop on to a bare keep, a rope bridge runs
  // out to it plank by plank, a neighbour comes over to look, and goes home before it is all taken down again.
  function buildSkerry() {
    const g = new THREE.Group(), L = 20, SEA = 0.7, LAND = 1.12;
    const rnd = k => fract(Math.sin(k * 91.7 + 5.3) * 43758.5453);
    const C = { cream: 0xf3e6cb, orange: 0xee7a34, teal: 0x5cc6bd, ochre: 0xf0b54a, coral: 0xe06a50, blue: 0x7397c6, wood: 0x8a6248, dark: 0x4f3b31, stone: 0x9a9088, sand: 0xeed9ab, grass: 0x8fb545, leaf: 0x6f9a38, slate: 0x55708e, glass: 0x2d4a68, foam: 0xe6f8f4, shallow: 0x67cfc4 };
    g.add(blockBase([[0.5, 0x2b9aa6], [0.75, 0x1f8094], [0.8, 0x18687f], [1.0, 0x16506a]]));

    // ---- shared parts, all drawn round their own foot
    const panes = [];                                                    // still windows: [x, y, z, ry, w, h]
    const wins = (o, w, d, y, n = 2) => { for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * w * 0.44; o.add(box(0.36, 0.44, 0.05, C.cream, x, y, s * d / 2), box(0.26, 0.34, 0.07, C.glass, x, y, s * d / 2)); o.add(box(0.05, 0.44, 0.36, C.cream, s * w / 2, y, x * d / w), box(0.07, 0.34, 0.26, C.glass, s * w / 2, y, x * d / w)); } };
    const deck = (o, w, y = 0) => { o.add(box(w, 0.12, w, C.wood, 0, y, 0, 0.2)); for (const x of [-1, 1]) for (const z of [-1, 1]) { const b = box(0.09, 0.5, 0.09, C.dark, x * w * 0.4, y - 0.24, z * w * 0.4); b.rotation.set(z * 0.5, 0, -x * 0.5); o.add(b); } };
    const gable = (o, w, d, h, y, hex) => { for (const s of [-1, 1]) { const m = box(Math.hypot(w / 2 + 0.2, h), 0.1, d + 0.4, hex, s * (w / 4 + 0.05), y + h / 2, 0, 0.18); m.rotation.z = -s * Math.atan2(h, w / 2 + 0.1); o.add(m); } for (const s of [-1, 1]) { const m = cyl(0, 0.7071 * w, h - 0.06, 4, C.cream, 0, y + (h - 0.06) / 2, s * (d / 2 - 0.05)); m.geometry.rotateY(Math.PI / 4); m.scale.z = 0.04; o.add(m); } };
    const keep = (o, r, h, y = 0) => { for (let k = 0; k < 4; k++) o.add(cyl(r * (0.96 + 0.04 * (k % 2)), r * (0.98 + 0.04 * (k % 2)), h / 4, 11, k % 2 ? C.stone : 0x877e78, 0, y + h * (k + 0.5) / 4, 0, 0.22)); };
    const tank = (o, r, h, hex) => { o.add(cyl(r, r, h * 0.42, 14, hex, 0, h * 0.21, 0, 0.06), cyl(r, r, h * 0.58, 14, C.cream, 0, h * 0.71, 0, 0.06)); for (const y of [0.04, h * 0.42, h - 0.04]) o.add(cyl(r + 0.05, r + 0.05, 0.09, 14, 0x565d72, 0, y, 0)); for (const a of [0.1, 1.7, 3.3, 4.8]) { const m = box(0.3, 0.38, 0.06, C.glass, Math.sin(a) * r, h * 0.7, Math.cos(a) * r); m.rotation.y = a; o.add(m); } };
    const tree = (o, x, y, z, s, hex) => o.add(cyl(0.05 * s, 0.09 * s, 0.7 * s, 5, C.dark, x, y + 0.35 * s, z), blob(0.42 * s, hex, x, y + 0.85 * s, z, 0.2, 0.3), blob(0.32 * s, hex, x + 0.36 * s, y + 0.75 * s, z + 0.08, 0.2, 0.3), blob(0.3 * s, hex, x - 0.33 * s, y + 0.72 * s, z - 0.05, 0.2, 0.3));
    const isle = (x, z, r, top, side) => {
      const shoal = cyl(r + 0.75, r + 0.75, 0.03, 18, C.shallow, x, SEA + 0.03, z, 0.05), surf = cyl(r + 0.28, r + 0.28, 0.03, 18, C.foam, x, SEA + 0.055, z, 0.03); shoal.userData.flat = surf.userData.flat = true;
      const m = fMesh(jitter(new THREE.CylinderGeometry(r, r + 0.18, LAND - SEA + 0.1, 13), 0.24, 0.05), side, 0.2); m.position.set(x, (LAND + SEA - 0.1) / 2, z);
      g.add(shoal, surf, m, cyl(r * 0.94, r * 0.97, 0.06, 13, top, x, LAND + 0.01, z, 0.1));
      for (let k = 0; k < 7; k++) { const a = rnd(k + x * 3) * 6.283, q = 0.16 + rnd(k + z * 5) * 0.2; g.add(blob(q, k % 2 ? C.stone : side, x + Math.sin(a) * (r + 0.1), SEA + 0.12, z + Math.cos(a) * (r + 0.1))); }
    };

    // ---- the old tower, back left: tank, shop floor, house
    const A = [-3.5, -2.3], B = [2.2, -2.5], D = [-0.6, 3.5], E = [4.7, 2.7];
    isle(A[0], A[1], 2.15, C.grass, C.stone);
    { const o = grp(A[0], LAND, A[1], 0.25), f2 = grp(0, 1.7, 0, 0.1), f3 = grp(0.12, 3.15, 0, -0.18); tank(o, 1.02, 1.6, C.orange); o.add(box(0.44, 0.8, 0.1, C.teal, 0, 0.4, 1.02));
      deck(f2, 2.2); f2.add(box(1.8, 1.35, 1.7, C.teal, 0, 0.72, 0, 0.05)); wins(f2, 1.8, 1.7, 0.72);
      for (let k = 0; k < 7; k++) { const m = box(0.27, 0.05, 0.62, k % 2 ? C.cream : C.coral, -0.81 + k * 0.27, 1.24, 1.08); m.rotation.x = 0.45; f2.add(m); }
      deck(f3, 2.1); f3.add(box(1.7, 1.2, 1.55, C.ochre, 0, 0.65, 0, 0.08)); wins(f3, 1.7, 1.55, 0.68); gable(f3, 1.75, 1.6, 0.95, 1.22, C.orange); f3.add(cyl(0.1, 0.1, 0.8, 7, 0x565d72, 0.5, 1.95, -0.35)); o.add(f2, f3); g.add(o); }
    tree(g, A[0] - 1.5, LAND, A[1] + 0.9, 1.0, 0xf09db0);

    // ---- the lighthouse on its beach, front left; the little shop on a pier, front right
    isle(D[0], D[1], 1.45, C.sand, 0xd9bf8c);
    for (let k = 0; k < 4; k++) g.add(cyl(0.56 - k * 0.05, 0.61 - k * 0.05, 0.62, 13, k % 2 ? C.cream : C.coral, D[0], LAND + 0.32 + k * 0.62, D[1], 0.05));
    g.add(cyl(0.66, 0.62, 0.09, 13, 0x3c4258, D[0], LAND + 2.55, D[1]), cyl(0.05, 0.5, 0.42, 11, C.coral, D[0], LAND + 3.28, D[1]), box(0.32, 0.6, 0.08, C.dark, D[0], LAND + 0.32, D[1] + 0.6));
    const lamp = lit(new THREE.CylinderGeometry(0.33, 0.33, 0.5, 9), emis(0xffcf66, 1.6), D[0], LAND + 2.83, D[1]); g.add(lamp);
    { g.add(cyl(1.38, 1.38, 0.13, 10, 0xb98f66, E[0], LAND, E[1], 0.2)); for (let k = 0; k < 8; k++) { const a = k * 0.785; g.add(cyl(0.08, 0.09, 0.9, 5, C.dark, E[0] + Math.sin(a) * 1.22, SEA + 0.15, E[1] + Math.cos(a) * 1.22)); }
      const o = grp(E[0], LAND + 0.06, E[1], -0.35); o.add(box(1.4, 1.05, 1.2, C.blue, 0, 0.53, 0, 0.08)); wins(o, 1.4, 1.2, 0.55); gable(o, 1.45, 1.25, 0.75, 1.05, C.slate); g.add(o); }

    // ---- the new tower: a bare keep, then three floors that drop on to it
    isle(B[0], B[1], 2.2, C.sand, C.stone);
    { const o = grp(B[0], LAND, B[1]); keep(o, 1.02, 1.5); o.add(box(0.46, 0.85, 0.1, C.teal, 0, 0.42, 1.03), cyl(1.12, 1.12, 0.1, 12, C.wood, 0, 1.52, 0)); g.add(o); }
    tree(g, B[0] + 1.55, LAND, B[1] + 0.7, 0.85, C.leaf);
    const floors = [new THREE.Group(), new THREE.Group(), new THREE.Group()], FY = [1.62, 3.0, 4.3].map(y => y + LAND);
    deck(floors[0], 2.25, 0.02); floors[0].add(box(1.8, 1.3, 1.75, C.coral, 0, 0.7, 0, 0.06)); wins(floors[0], 1.8, 1.75, 0.72); floors[0].add(box(0.5, 0.9, 0.08, C.cream, -0.89, 0.5, 0.1).rotateY(Math.PI / 2));
    deck(floors[1], 2.0, 0.02); floors[1].add(box(1.95, 0.2, 1.95, C.grass, 0, 0.14, 0, 0.2)); for (const x of [-1, 1]) for (const z of [-1, 1]) floors[1].add(box(0.14, 1.12, 0.14, C.wood, x * 0.75, 0.72, z * 0.75)); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; floors[1].add(blob(0.2, k % 3 ? C.leaf : C.grass, Math.sin(a) * 1.02, 0.1, Math.cos(a) * 1.02)); } tree(floors[1], 0.1, 0.2, 0.5, 0.62, 0xe3b43c);
    deck(floors[2], 1.95, 0.02); floors[2].add(box(1.55, 1.15, 1.45, C.cream, 0, 0.64, 0, 0.06)); wins(floors[2], 1.55, 1.45, 0.66); gable(floors[2], 1.6, 1.5, 0.95, 1.18, C.slate); floors[2].add(cyl(0.025, 0.025, 0.9, 4, C.dark, 0.3, 2.3, 0), box(0.5, 0.26, 0.03, C.coral, 0.56, 2.6, 0));
    floors.forEach((f, i) => { fuse(f); f.position.set(B[0], FY[i], B[1]); f.rotation.y = [0.08, -0.14, 0.2][i]; g.add(f); });

    // ---- the bridge: planks and posts in one draw, laid from the old tower to the new
    const PA = [A[0] + 1.35, LAND + 1.82, A[1] + 0.25], PB = [B[0] - 1.2, LAND + 1.72, B[1] + 0.2], N = 13, BR = (u, out) => out.set(PA[0] + (PB[0] - PA[0]) * u, PA[1] + (PB[1] - PA[1]) * u - 1.5 * u * (1 - u), PA[2] + (PB[2] - PA[2]) * u);
    const planks = flock(fMesh(new THREE.BoxGeometry(0.2, 0.07, 0.62), 0xb98f66, 0.2).geometry, N), posts = flock(fMesh(new THREE.BoxGeometry(0.05, 0.42, 0.05), C.dark, 0.1).geometry, N * 2), rails = flock(fMesh(new THREE.BoxGeometry(0.27, 0.035, 0.035), C.dark, 0.1).geometry, N * 2);
    g.add(planks.mesh, posts.mesh, rails.mesh);
    // a lantern line from the old tower to the lighthouse
    const bulbs = flock(new THREE.IcosahedronGeometry(0.1, 0), 11, emis(0xffc060, 1.8)); bulbs.mesh.userData.noShadow = true; g.add(bulbs.mesh);
    for (let k = 0; k < 11; k++) { const u = (k + 0.5) / 11, y = 4.6 + (3.5 - 4.6) * u - 3.2 * u * (1 - u); bulbs.set(k, A[0] + 0.7 + (D[0] - A[0] - 0.8) * u, y, A[1] + 0.9 + (D[1] - A[1] - 1.2) * u); } bulbs.done();

    const crew = troupe([{ shirt: C.ochre, hat: C.ochre, s: 1.2 }, { shirt: C.coral, hat: 0x3a4a8a, s: 1.15 }, { shirt: 0x2f8f9d, hat: 0xd9472f, s: 1.15 }, { shirt: 0x7d4f8f, s: 1.1 }]); g.add(crew.mesh);
    const boat = new THREE.Group(); boat.add(box(0.5, 0.2, 1.1, C.orange, 0, 0.08, 0), box(0.34, 0.2, 0.34, C.orange, 0, 0.1, 0.62), box(0.36, 0.05, 0.9, C.dark, 0, 0.2, 0), cyl(0.1, 0.16, 0.34, 7, 0x3a4a8a, 0, 0.4, -0.1), box(0.14, 0.14, 0.14, 0xe0b890, 0, 0.64, -0.1), cyl(0.18, 0.2, 0.05, 9, C.coral, 0, 0.73, -0.1)); fuse(boat); g.add(boat);
    const gulls = flock(fMesh(new THREE.ConeGeometry(0.09, 0.75, 3).rotateZ(Math.PI / 2), 0xffffff, 0.1).geometry, 4), puffs = flock(new THREE.IcosahedronGeometry(1, 1), 5, new THREE.MeshLambertMaterial({ color: 0xf6efe0, flatShading: true })), splash = flock(new THREE.IcosahedronGeometry(1, 0), 10, new THREE.MeshLambertMaterial({ color: 0xe8d9b8, flatShading: true }));
    puffs.mesh.userData.noShadow = splash.mesh.userData.noShadow = true; g.add(gulls.mesh, puffs.mesh, splash.mesh);

    const seg = (t, a, b) => smooth((t - a) / (b - a)), P = new THREE.Vector3(), Q = new THREE.Vector3(), LAND_AT = [2.0, 3.7, 5.4], LEAVE = [18.4, 17.9, 17.4];
    return {
      group: g,
      animate(time) {
        const t = ((time + 11.5) % L + L) % L;                             // held still, this is the finished tower with someone on the bridge
        // each floor falls in, squashes, and settles; at the end they hop off the top one at a time
        floors.forEach((f, i) => {
          const a = LAND_AT[i], fall = Math.min(1, Math.max(0, (t - a + 0.55) / 0.55)), s = Math.max(0, t - a), off = seg(t, LEAVE[i], LEAVE[i] + 0.7), sq = s > 0 ? Math.exp(-s * 5) * Math.cos(s * 17) * 0.24 : 0, k = Math.max(0.001, Math.min(1, fall * 3) * (1 - off));
          let y = FY[i] + (1 - fall * fall) * 4.2 + off * 2.2; for (let j = 0; j < i; j++) { const q = t - LAND_AT[i]; if (q > 0) y -= Math.exp(-q * 6) * Math.sin(q * 15) * 0.03; }
          f.position.y = y; f.scale.set(k * (1 + sq * 0.6), k * (1 - sq), k * (1 + sq * 0.6));
        });
        for (let k = 0; k < 10; k++) { const i = t < 3.2 ? 0 : t < 4.9 ? 1 : 2, u = (t - LAND_AT[i]) / 0.6, a = k * 0.628 + i, r = 1.1 + 0.9 * u; splash.set(k, B[0] + Math.sin(a) * r, FY[i] + 0.1 + Math.sin(Math.max(0, Math.min(1, u)) * Math.PI) * 0.3, B[1] + Math.cos(a) * r, a, a, 0, u > 0 && u < 1 ? 0.15 * (1 - u) : 0); } splash.done();
        // the bridge runs out, and is drawn back in
        const laid = seg(t, 6.4, 8.6) * N * 1.12 - seg(t, 16.0, 17.4) * N * 1.12, sway = Math.sin(time * 1.4) * 0.03;
        for (let k = 0; k < N; k++) {
          const u = (k + 0.5) / N, on = smooth(laid - k); BR(u, P); BR(u + 0.02, Q); const rz = Math.atan2(Q.y - P.y, Q.x - P.x), y = P.y + sway * Math.sin(u * Math.PI) + (1 - on) * 0.5;
          planks.set(k, P.x, y, P.z, 0, 0, rz, on); for (const s of [0, 1]) { const z = P.z + (s - 0.5) * 0.56; posts.set(k * 2 + s, P.x, y + 0.2, z, 0, 0, 0, k % 2 ? 0 : on); rails.set(k * 2 + s, P.x, y + 0.42, z, 0, 0, rz, on); }
        } planks.done(); posts.done(); rails.done();
        // over to have a look, a wave, and home again
        const go = seg(t, 8.8, 11.9), back = seg(t, 12.9, 15.8), u = 0.02 + 0.96 * go * (1 - back), walking = (t > 8.8 && t < 11.9) || (t > 12.9 && t < 15.8), here = seg(t, 8.3, 8.8) * (1 - seg(t, 15.8, 16.1));
        BR(u, P); crew.set(0, P.x, here > 0.01 ? P.y + 0.03 + sway * Math.sin(u * Math.PI) : -20, P.z, t < 12.6 ? Math.PI / 2 : -Math.PI / 2, u * 34, walking ? 0.55 : 0, seg(t, 11.9, 12.2) * (1 - seg(t, 12.6, 12.9)) * 2.6);
        const cheer = Math.max(...LAND_AT.map(a => seg(t, a, a + 0.25) * (1 - seg(t, a + 0.7, a + 1.1))), seg(t, 12, 12.3) * (1 - seg(t, 12.8, 13.1)));
        crew.set(1, B[0] + 0.2, LAND + 0.04 + cheer * 0.12, B[1] + 1.65, Math.PI - 0.1, 0, 0, cheer * 2.7);
        crew.set(2, E[0] - 0.75, LAND + 0.07, E[1] + 0.95, -2.2, 0, 0, cheer * 1.6);
        { const a = time * 0.42, r = 1.12; crew.set(3, D[0] + Math.sin(a) * r, LAND + 0.04, D[1] + Math.cos(a) * r, a + Math.PI / 2, a * r * 9, 0.5); } crew.done();
        { const a = time * 0.2, x = 2.0 + Math.cos(a) * 1.05, z = 2.6 - Math.sin(a) * 2.1; boat.position.set(x, SEA + 0.03 + Math.sin(time * 1.7) * 0.03, z); boat.rotation.set(0, Math.atan2(-Math.sin(a) * 1.05, -Math.cos(a) * 2.1), Math.sin(time * 1.5) * 0.06); }
        for (let k = 0; k < 4; k++) { const a = -time * (0.22 + k * 0.03) + k * 1.7, r = 3.2 + k * 0.7; gulls.set(k, Math.cos(a) * r, 7.6 + (k % 2) * 0.8 + Math.sin(time * 0.8 + k) * 0.25, Math.sin(a) * r - 1, 0, -a, Math.sin(time * 5 + k * 2) * 0.22, 1); } gulls.done();
        for (let k = 0; k < 5; k++) { const v = fract(time * 0.2 + k / 5); puffs.set(k, A[0] + 0.55 + v * v * 1.1, 6.75 + v * 1.7, A[1] - 0.45, 0, k, 0, Math.sin(v * Math.PI) * (0.1 + v * 0.16)); } puffs.done();
        lamp.material.emissiveIntensity = 1.6 + Math.sin(time * 2.2) * 0.5;
      }
    };
  }
