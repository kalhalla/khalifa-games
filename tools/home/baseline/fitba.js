  // FITBA CRAZY — 7-a-side under the lights: three passes, a save, the rebound buried, half the ground goes daft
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

    // goals: posts, and a net of lines that can bulge
    const YEL = 0xffd230, PUR = 0x9a5fd9, INK = 0x1c1a26, TAU = Math.PI * 2;
    const NX = 0.6, NH = 0.9, NW = 1.1, netSeg = [];     // one goal's net, x measured back from the line
    {
      const roof = u => [NX * u, NH - 0.4 * u * u];       // u 0 the bar, 1 the back rail
      const seg = (a, b) => netSeg.push(...a, ...b);
      for (let j = 0; j <= 12; j++) { const z = -NW + 2 * NW * j / 12; for (let k = 0; k < 4; k++) { const a = roof(k / 4), b = roof((k + 1) / 4); seg([a[0], a[1], z], [b[0], b[1], z]); } for (let k = 0; k < 3; k++) seg([NX, 0.5 - k / 6, z], [NX, 0.5 - (k + 1) / 6, z]); }
      for (let j = 0; j < 12; j++) { const z0 = -NW + 2 * NW * j / 12, z1 = z0 + 2 * NW / 12; for (let k = 1; k <= 4; k++) { const a = roof(k / 4); seg([a[0], a[1], z0], [a[0], a[1], z1]); } for (let k = 1; k <= 3; k++) seg([NX, 0.5 - k / 6, z0], [NX, 0.5 - k / 6, z1]); }
      for (const z of [-NW, NW]) { for (let k = 1; k < 4; k++) { const a = roof(k / 4); seg([a[0], 0, z], [a[0], a[1], z]); } for (const y of [0.2, 0.4]) seg([0, y, z], [NX, y, z]); }
    }
    const NV = netSeg.length / 3, netPos = new Float32Array(netSeg.length * 2);
    const netGeo = new THREE.BufferGeometry(); netGeo.setAttribute("position", new THREE.BufferAttribute(netPos, 3));
    function setNet(side, amp, hy, hz) {                 // amp: how far the ball has pushed it out
      for (let e = 0; e < 2; e++) for (let i = 0; i < NV; i++) {
        const x = netSeg[i * 3], y = netSeg[i * 3 + 1], z = netSeg[i * 3 + 2], sd = e ? 1 : -1, o = (e * NV + i) * 3;
        const push = sd === side && amp ? amp * Math.exp(-((y - hy) * (y - hy) + (z - hz) * (z - hz)) * 5) * Math.min(1, x / 0.4) : 0;
        netPos[o] = sd * (4.6 + x + push); netPos[o + 1] = TOP + y + push * 0.25; netPos[o + 2] = z;
      }
      netGeo.attributes.position.needsUpdate = true;
    }
    setNet(1, 0, 0, 0);
    const net = new THREE.LineSegments(netGeo, new THREE.LineBasicMaterial({ color: 0xf4f7ff, transparent: true, opacity: 0.55 })); net.frustumCulled = false; net.userData.noShadow = true;
    g.add(net);
    for (const s of [1, -1]) {
      const x = 4.6 * s;
      g.add(box(0.1, 0.1, 2.3, WHT, x, TOP + 0.92, 0, 0.02), box(0.1, 0.92, 0.1, WHT, x, TOP + 0.46, 1.1, 0.02), box(0.1, 0.92, 0.1, WHT, x, TOP + 0.46, -1.1, 0.02));
      for (const cz of [2.95, -2.95]) g.add(cyl(0.02, 0.02, 0.6, 4, WHT, 4.55 * s, TOP + 0.3, cz), box(0.18, 0.12, 0.02, YEL, 4.45 * s, TOP + 0.54, cz, 0.04));
    }

    // everybody in the ground, in one draw. The first fifteen play; the rest only wish they could
    const folk = [], fans = [], skins = [0xe8c39e, 0xc98f62, 0x8a5a3c, 0xf0cba6];
    const hairs = [0x3a2418, 0x1c1a16, 0xb5622a, 0x6a4a30, 0xe0c070];
    for (let i = 0; i < 14; i++) { const y = i < 7, k = i % 7; folk.push({ shirt: k ? (y ? YEL : PUR) : y ? 0x3fd06a : 0xff7a3d, trousers: y ? INK : WHT, skin: skins[(i * 5 + 1) % 4 === 2 ? 0 : (i * 5 + 1) % 4], hat: hairs[(i * 3) % 5], s: 1.22 }); }
    folk.push({ shirt: INK, trousers: INK, hat: 0x9a9aa0, s: 1.18 });
    const sit = (x, y, z, ry, k) => {                    // yellow's end is the left, purple's the right
      const h = hash2(k, 71), mine = x < 0 ? YEL : PUR, scarf = h < 0.68 ? mine : h < 0.84 ? 0x3a4a6a : h < 0.93 ? 0xf4f1e8 : 0x5a3a34;
      fans.push([x, y, z, ry, hash2(k, 72), x < 0 ? 0 : 1]);
      folk.push({ shirt: scarf, trousers: 0x2a2a34, skin: skins[Math.floor(h * 41) % 4], hat: hash2(k, 73) > 0.55 ? mine : hairs[k % 5], s: 0.86 });
    };
    let seat = 0;
    for (let k = 0; k < 4; k++) {
      const z = -3.95 - k * 0.5, h = 0.38 * (k + 1);
      g.add(box(7.6, h, 0.5, k % 2 ? 0x6a7080 : 0x5a6070, 0, 1.0 + h / 2, z, 0.1));
      for (let i = 0; i < 15; i++) if (!(k < 2 && i > 5 && i < 9) && hash2(i, k + 60) > 0.06) sit(-3.43 + i * 0.49 + (hash2(k, i) - 0.5) * 0.08, 1.02 + h, z, 0, seat++);
    }
    g.add(box(1.1, 0.72, 0.1, 0x15151c, 0, 1.36, -3.69, 0.03));                 // players' tunnel
    g.add(box(8.0, 0.12, 1.5, 0x3a4150, 0, 4.15, -5.05, 0.06), box(8.0, 0.14, 0.06, 0x39e06a, 0, 4.15, -4.28, 0.04), box(7.8, 3.1, 0.1, 0x4a5262, 0, 2.55, -5.8, 0.06));
    for (const px of [-3.95, 3.95]) g.add(box(0.12, 3.2, 0.12, 0x3a4150, px, 2.55, -4.4, 0.04));
    for (const s of [1, -1]) for (let k = 0; k < 3; k++) {
      const x = (5.55 + k * 0.42) * s, h = 0.36 * (k + 1);
      g.add(box(0.42, h, 4.2 - k * 0.5, k % 2 ? 0x6a7080 : 0x5a6070, x, 1.0 + h / 2, 0, 0.1));
      for (let i = 0; i < 7 - k; i++) sit(x, 1.02 + h, -1.65 + k * 0.27 + i * 0.55, -s * Math.PI / 2, seat++);
    }
    const FANS = fans.length, SUB0 = 15 + FANS;
    for (let i = 0; i < 6; i++) folk.push({ shirt: i < 3 ? 0xe0b020 : 0x7a48b8, trousers: INK, hat: hairs[(i * 2) % 5], s: 0.95 });
    folk.push({ shirt: 0xff7a1a, trousers: 0x2a3a5a, hat: 0xff7a1a, s: 1.05 }, { shirt: 0x4a7ab8, trousers: 0x4a4038, hat: YEL, s: 1.0 }, { shirt: 0xf4f7f2, trousers: 0xf4f7f2, hat: WHT, s: 0.95 });
    const STEW = SUB0 + 6, crew = troupe(folk);
    g.add(crew.mesh);

    // hoardings, dugouts
    const ads = [0xd94f3d, 0xf4f1e8, 0x3d6cd9, YEL, 0x39e06a, 0xff8a3d, PUR, 0xf4f1e8];
    for (let i = 0; i < 8; i++) {
      g.add(box(0.92, 0.26, 0.05, ads[i], -3.36 + i * 0.96, TOP + 0.13, -3.4, 0.05), box(0.92, 0.2, 0.05, ads[(i + 3) % 8], -3.36 + i * 0.96, TOP + 0.1, 3.42, 0.05));
      g.add(box(0.5, 0.06, 0.02, i % 2 ? INK : WHT, -3.36 + i * 0.96, TOP + 0.15, -3.37, 0.03), box(0.5, 0.05, 0.02, i % 2 ? WHT : INK, -3.36 + i * 0.96, TOP + 0.12, 3.45, 0.03));
    }
    for (const sx of [-1.7, 1.7]) g.add(box(1.5, 0.05, 0.42, 0xdfe6f0, sx, TOP + 0.86, 4.1, 0.04), box(1.5, 0.3, 0.05, 0x9fb4d8, sx, TOP + 0.02, 4.3, 0.04), box(0.05, 0.9, 0.42, 0x9fb4d8, sx - 0.74, TOP + 0.42, 4.1, 0.04), box(0.05, 0.9, 0.42, 0x9fb4d8, sx + 0.74, TOP + 0.42, 4.1, 0.04));

    // the scoreboard, in a frame of green light
    const SBY = 5.25, SBZ = -5.3;
    g.add(box(3.7, 1.75, 0.16, 0x10131a, 0, SBY, SBZ, 0.04), box(0.14, 1.0, 0.14, 0x3a4150, -1.3, 4.5, SBZ - 0.1), box(0.14, 1.0, 0.14, 0x3a4150, 1.3, 4.5, SBZ - 0.1),
      box(0.42, 0.42, 0.06, YEL, -1.4, SBY - 0.32, SBZ + 0.09, 0.03), box(0.42, 0.42, 0.06, PUR, 1.4, SBY - 0.32, SBZ + 0.09, 0.03));
    const neon = emis(0x2cff6a, 1.8), frame = [];
    for (const [w, h, x, y] of [[3.86, 0.07, 0, 0.92], [3.86, 0.07, 0, -0.92], [0.07, 1.9, -1.9, 0], [0.07, 1.9, 1.9, 0]]) frame.push([w, h, x, y]);
    const bars = flock(new THREE.BoxGeometry(1, 1, 1), 4, neon); bars.mesh.userData.noShadow = true;
    { const m = new THREE.Matrix4(); frame.forEach(([w, h, x, y], i) => bars.mesh.setMatrixAt(i, m.makeScale(w, h, 0.07).setPosition(x, SBY + y, SBZ + 0.08))); }
    g.add(bars.mesh);
    const title = sign("FITBA CRAZY", 3.3, 0.62, "#10131a", "#ffffff"); title.position.set(0, SBY + 0.48, SBZ + 0.1); g.add(title);
    const boards = ["0 – 0", "1 – 0", "1 – 1", "GOAL!"].map((s, i) => { const b = sign(s, 2.1, 0.74, "#10131a", i === 3 ? "#ffd230" : "#59ff8a"); b.position.set(0, SBY - 0.36, SBZ + 0.1); g.add(b); return b; });

    // two great lighting towers at the back corners, two low ones at the front
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0x222430, emissive: 0xfff2cc, emissiveIntensity: 2.6, flatShading: true });
    const lampAt = [];
    for (const [fx, fy, fz, nx, ny, k] of [[5.5, 6.7, -4.7, 4, 3, 1], [-5.5, 6.7, -4.7, 4, 3, 1], [5.9, 3.2, 3.5, 3, 1, 0.8], [-5.9, 3.2, 3.5, 3, 1, 0.8]]) {
      g.add(cyl(0.07, 0.12, fy - 0.7, 6, 0x5a6070, fx, 0.7 + (fy - 0.7) / 2, fz));
      for (let q = 1.6; q < fy - 0.9; q += 0.8) g.add(box(0.34, 0.04, 0.04, 0x5a6070, fx, q, fz, 0.04));
      const lamp = new THREE.Group();
      lamp.add(box(nx * 0.38 * k + 0.1, ny * 0.38 * k + 0.1, 0.1, 0x2a2e3a, 0, 0, -0.06, 0.04));
      lamp.position.set(fx, fy, fz); lamp.lookAt(0, 1.0, 1.2); lamp.updateMatrix();
      for (let i = 0; i < nx * ny; i++) lampAt.push(new THREE.Matrix4().makeScale(k, k, 1).setPosition((i % nx - (nx - 1) / 2) * 0.38 * k, (Math.floor(i / nx) - (ny - 1) / 2) * 0.38 * k, 0.03).premultiply(lamp.matrix));
      g.add(lamp);
    }
    const lamps = flock(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 8).rotateX(Math.PI / 2), lampAt.length, bulbMat); lamps.mesh.userData.noShadow = true;
    lampAt.forEach((m, i) => lamps.mesh.setMatrixAt(i, m)); g.add(lamps.mesh);
    const pitchGlow = glow(0xdfe8ff, 23, 16, 1.8);
    pitchGlow.position.set(0, 6, 0);
    g.add(pitchGlow);
    bunting(g, -5.4, 5.4, -4.6, -1.9, 6.1, -5.2, 9, [YEL, WHT], 0.3); bunting(g, 1.9, 6.1, -5.2, 5.4, 5.4, -4.6, 9, [PUR, WHT], 0.3);

    // outside the ground: the pie van, the way in, the trophy they are all after
    const van = grp(-4.5, 0.7, 5.75, 0.12);
    van.add(box(1.7, 0.85, 0.8, 0xe8e0c8, 0, 0.62, 0, 0.05), box(1.72, 0.2, 0.82, 0xd94f3d, 0, 0.36, 0, 0.04), box(0.5, 0.5, 0.76, 0xe8e0c8, 1.02, 0.46, 0, 0.05), box(0.04, 0.26, 0.64, 0x3a5068, 1.28, 0.54, 0), box(0.9, 0.36, 0.03, 0x4a3020, -0.15, 0.75, 0.4, 0.04), box(1.0, 0.04, 0.3, 0xd94f3d, -0.15, 0.98, 0.52), box(0.95, 0.04, 0.16, 0x8a6440, -0.15, 0.54, 0.47),
      cyl(0.26, 0.2, 0.14, 9, 0xc98a3a, -0.2, 1.2, 0), cyl(0.27, 0.27, 0.05, 9, 0xe0a850, -0.2, 1.29, 0));
    for (const wx of [-0.5, 0.75]) for (const wz of [-0.38, 0.38]) { const w = cyl(0.17, 0.17, 0.1, 9, INK, wx, 0.17, wz, 0.04); w.rotation.x = Math.PI / 2; van.add(w); }
    const pies = sign("PIES", 0.62, 0.24, "#d94f3d", "#fff3d6"); pies.position.set(0.0, 0.38, 0.425); van.add(pies);
    g.add(van);
    for (let i = 0; i < 9; i++) g.add(box(0.5, 0.03, 0.34, i % 2 ? 0x8a8a84 : 0x9a9a92, 0.05 + (hash2(i, 5) - 0.5) * 0.12, 0.72 + turfH(0, 4.7 + i * 0.24), 4.7 + i * 0.24, 0.12));
    for (const [bx, bz, bs] of [[5.9, 5.3, 0.42], [5.3, 5.9, 0.32], [6.1, -6.0, 0.4], [-6.1, -5.9, 0.42], [2.9, 6.1, 0.26]]) g.add(blob(bs, 0x2f7a3a, bx, 0.75 + bs * 0.5, bz), blob(bs * 0.7, 0x3f9a4a, bx - bs * 0.7, 0.75 + bs * 0.3, bz + 0.12));
    g.add(box(0.5, 0.5, 0.5, 0x2a2a34, 0, TOP + 0.05, 4.1, 0.05));
    const gold = 0xf7c640, cup = grp(0, TOP + 0.3, 4.1);
    cup.add(cyl(0.07, 0.15, 0.14, 8, gold, 0, 0.07, 0), cyl(0.22, 0.09, 0.34, 8, gold, 0, 0.3, 0, 0.25));
    for (const s of [1, -1]) { const h = fMesh(new THREE.TorusGeometry(0.09, 0.024, 4, 8), gold, 0.1); h.position.set(0.23 * s, 0.33, 0); cup.add(h); }
    g.add(fuse(cup));

    // ---- the match. One passage of play is worked out once, here, thirty steps to the second; animate only reads it back.
    // Team A scores at +x. Every other time round it is mirrored with the teams swapped, so the sides take turns.
    const L = 18.5, HZ = 30, FR = Math.round(L * HZ), GOAL = 7.15, N = 15;
    const inA = [[-4.25, 0], [-2.8, 1.3], [-2.8, -1.4], [-1.6, -0.35], [-0.55, 1.75], [-0.5, -1.85], [-0.3, 0]];
    const inB = [[4.25, 0], [2.8, 1.25], [2.8, -1.3], [2.0, 0.25], [1.25, 1.7], [1.15, -1.65], [1.2, 0.1]];
    // who has to be where, and when: [player, from, to, x, z, top speed]; 0-6 are A, 7-13 B, 14 the referee
    const orders = [
      [6, 0, 0.9, -0.3, 0, 2], [3, 0, 2.2, -1.5, -0.35, 2], [5, 0.7, 2.75, 0.8, -2.1, 3], [5, 2.75, 3.65, 2.5, -2.15, 3], [5, 3.65, 7.2, 2.9, -1.5, 3], [6, 1.0, 4.45, 2.55, 0.05, 2.6], [6, 4.45, 7.2, 3.0, -0.35, 2],
      [4, 0.5, 3.2, 0.9, 1.8, 2.4], [4, 3.2, 5.8, 2.35, 1.8, 2.4], [4, 5.8, 6.8, 2.2, 0.95, 1.8],
      [7, 0, 4.4, 4.28, 0.05, 1.5], [7, 4.4, 5.3, 4.2, 0.72, 5], [7, 5.3, 6.85, 4.25, 0.35, 1.4], [7, 6.85, 8.4, 4.25, -0.4, 4], [7, 11.2, 13.75, 4.42, -0.5, 1.2],
      [12, 1.4, 3.7, 1.7, -1.5, 2.6], [10, 2.2, 7.0, 2.0, -0.55, 2.0], [9, 2.4, 7, 3.45, -1.9, 1.8], [8, 3.4, 5.7, 3.15, 2.2, 2], [8, 5.7, 7.2, 2.95, 1.55, 2.2], [3, 2.4, 7.2, 0.4, -0.5, 1.6], [2, 2.4, 7.2, -1.0, -1.7, 1.4], [1, 2.4, 7.2, -0.9, 1.3, 1.4],
      [4, 7.3, 9.6, 3.6, 2.3, 3.2], [4, 9.6, 12.6, 3.6, 2.35, 1]];
    [6, 5, 3, 1, 2].forEach((p, k) => { const a = 2.4 + k * 0.95; orders.push([p, 7.7 + k * 0.22, 12.6 + k * 0.1, 3.6 + Math.cos(a) * 0.62, 2.2 - Math.sin(a) * 0.62, 3.3]); });
    // ball: [leaves, whose foot or [x, y, z], arrives, whose foot or point, height of the arc]
    const flights = [[0.9, 6, 1.55, 3, 0.05], [2.15, 3, 2.8, 5, 0.45], [3.65, 5, 4.2, 6, 0.3], [4.5, 6, 4.8, [4.3, 0.42, 0.78], 0.05], [4.8, [4.3, 0.42, 0.78], 5.8, 4, 0.9], [6.8, 4, GOAL, [5.05, 0.6, -0.7], 0.12],
      [GOAL, [5.05, 0.6, -0.7], 7.75, [4.95, 0.14, -0.6], 0.06], [7.75, [4.95, 0.14, -0.6], 9.0, [4.62, 0.14, -0.55], 0.0], [13.8, 7, 15.3, [0, 0.14, 0], 0.9]];
    const kicks = flights.filter(f => typeof f[1] === "number").map(f => [f[1], f[0]]);
    const PX = new Float32Array(FR * N), PZ = PX.slice(), PH = PX.slice(), PS = PX.slice(), PV = PX.slice();        // x, z, heading, stride, speed
    const BX = new Float32Array(FR), BY = BX.slice(), BZ = BX.slice(), BR = BX.slice();
    {
      const focus = T => { const k = [[0, 0, 0], [1.5, -1.2, -0.3], [2.8, 0.8, -1.8], [3.6, 2.4, -1.8], [4.6, 3.2, 0], [5.8, 2.3, 1.4], [7.2, 3.0, 0]]; let i = 0; while (i < k.length - 2 && T > k[i + 1][0]) i++; const u = smooth((T - k[i][0]) / (k[i + 1][0] - k[i][0])); return [k[i][1] + (k[i + 1][1] - k[i][1]) * u, k[i][2] + (k[i + 1][2] - k[i][2]) * u]; };
      const st = []; for (let p = 0; p < N; p++) { const o = p < 7 ? inA[p] : p < 14 ? inB[p - 7] : [0, -1.25]; st.push({ x: o[0], z: o[1], vx: 0, vz: 0, h: p < 7 ? Math.PI / 2 : p < 14 ? -Math.PI / 2 : 0, s: 0 }); }
      for (let f = 0; f < FR; f++) {
        const T = f / HZ, [fx, fz] = focus(T);
        for (let p = 0; p < N; p++) {
          const q = st[p], b = p >= 7, k = p % 7; let tx, tz, top = 1.9;
          if (p === 14) { tx = T < 7.2 ? fx * 0.7 - 0.5 : T < 12 ? 1.6 : 0; tz = T < 7.2 ? fz * 0.5 - 0.7 : T < 12 ? -0.6 : -1.25; }
          else if (T < 7.4) { const o = b ? inB[k] : inA[k]; tx = k ? o[0] + fx * (b ? 0.16 : 0.34) + Math.sin(T * 0.9 + p) * 0.15 : o[0]; tz = k ? o[1] + (fz - o[1]) * 0.12 + Math.cos(T * 0.8 + p * 2) * 0.15 : fz * 0.25; if (T < 0.95) { tx = o[0]; tz = o[1]; } }
          else if (T < 12.6) { if (b) { tx = q.x - 0.1 * Math.sin(p); tz = q.z + 0.2 * Math.cos(p * 2.3); top = 0.35; } else { tx = -4.0; tz = 0; } }
          else { const o = b ? inA[k] : inB[k]; tx = -o[0]; tz = o[1]; top = 2.1; }                                     // back for the restart, as the other side
          for (const o of orders) if (o[0] === p && T >= o[1] && T < o[2]) { tx = o[3]; tz = o[4]; top = o[5]; }
          tx = Math.max(-4.5, Math.min(4.5, tx)); let dx = tx - q.x, dz = tz - q.z; const d = Math.hypot(dx, dz), sp = Math.min(top, d * 3.2);
          let wx = d > 0.02 ? dx / d * sp : 0, wz = d > 0.02 ? dz / d * sp : 0;
          if (T < L - 1.6) for (let r = 0; r < N; r++) if (r !== p) { const ex = q.x - st[r].x, ez = q.z - st[r].z, e = Math.hypot(ex, ez); if (e < 0.5 && e > 0.001) { wx += ex / e * (0.5 - e) * 5; wz += ez / e * (0.5 - e) * 5; } }
          const ac = 1 - Math.exp(-9 / HZ); q.vx += (wx - q.vx) * ac; q.vz += (wz - q.vz) * ac; q.x += q.vx / HZ; q.z += q.vz / HZ;
          const v = Math.hypot(q.vx, q.vz); q.s += v / HZ * 7.4;
          const eye = T > 7.3 && T < 12.6 ? (b ? [q.x + Math.sin(p) * 2, q.z + Math.cos(p)] : [3.6, 2.6]) : T >= 12.6 ? [0, 0] : [fx, fz];
          let want = v > 0.7 ? Math.atan2(q.vx, q.vz) : Math.atan2(eye[0] - q.x, eye[1] - q.z);
          for (const [who, kt] of kicks) if (who === p && T > kt - 0.35 && T < kt + 0.25) { const fl = flights.find(l => l[0] === kt), to = typeof fl[3] === "number" ? [st[fl[3]].x, st[fl[3]].z] : [fl[3][0], fl[3][2]]; want = Math.atan2(to[0] - q.x, to[1] - q.z); }
          let dh = want - q.h; dh -= Math.round(dh / TAU) * TAU; q.h += dh * (1 - Math.exp(-11 / HZ));
          const o = f * N + p; PX[o] = q.x; PZ[o] = q.z; PH[o] = q.h; PS[o] = q.s; PV[o] = v;
        }
      }
      const foot = (who, T) => { const o = Math.max(0, Math.min(FR - 1, Math.round(T * HZ))) * N + who, v = PV[o], d = 0.24 + (v > 0.5 ? 0.09 * (0.5 + 0.5 * Math.sin(T * 13)) : 0); return [PX[o] + Math.sin(PH[o]) * d, 0.14, PZ[o] + Math.cos(PH[o]) * d]; };
      const at = (w, T) => typeof w === "number" ? foot(w, T) : w;
      let roll = 0;
      for (let f = 0; f < FR; f++) {
        const T = f / HZ; let P = [0, 0.14, 0], last = null;
        for (const l of flights) if (T >= l[0]) last = l;
        if (last) { if (T < last[2]) { const u = (T - last[0]) / (last[2] - last[0]), e = 1 - Math.pow(1 - u, 1.35), a = at(last[1], last[0]), b = at(last[3], last[2]); P = [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * e); P[1] += last[4] * 4 * u * (1 - u); } else P = at(last[3], T); }
        if (f) roll += Math.hypot(P[0] - BX[f - 1], P[2] - BZ[f - 1]) / 0.15;
        BX[f] = P[0]; BY[f] = P[1]; BZ[f] = P[2]; BR[f] = roll;
      }
    }

    const ballGeo = fMesh(new THREE.IcosahedronGeometry(0.185, 1), 0xffffff, 0.03).geometry;
    { const c = ballGeo.attributes.color; for (let i = 0; i < c.count / 3; i++) if (i % 4 === 3 && i % 8 > 3) for (let j = 0; j < 3; j++) c.setXYZ(i * 3 + j, 0.03, 0.03, 0.05); }
    const ball = dyn(new THREE.Mesh(ballGeo, facetMat)); g.add(ball); ball.rotation.order = "YXZ";
    // ticker tape, the big flags, and a wee dog that is not supposed to be here
    const bits = 60, tape = flock(fMesh(new THREE.BoxGeometry(0.1, 0.012, 0.07), 0xffffff, 0).geometry, bits), tint = new THREE.Color(); tape.mesh.userData.noShadow = true;
    const both = [new THREE.Color(YEL), new THREE.Color(PUR), new THREE.Color(0xffffff)];
    for (let i = 0; i < bits; i++) tape.mesh.setColorAt(i, both[i % 2 ? 2 : i % 4 ? 1 : 0]);
    const clothGeo = new THREE.Group(); clothGeo.add(box(0.03, 1.2, 0.03, 0xd8dce4, 0, 0.6, 0), box(0.34, 0.5, 0.02, 0xffffff, 0.18, 0.95, 0, 0.02), box(0.34, 0.5, 0.02, 0xe8e8e8, 0.5, 0.93, 0.03, 0.02)); bake(clothGeo);
    const FLAGS = [[-3.0, 2.5, -5.35], [-1.35, 2.1, -4.9], [1.35, 2.1, -4.9], [3.0, 2.5, -5.35], [-6.3, 2.0, -0.6], [6.3, 2.0, -0.6]];
    const flags = flock(clothGeo.children[0].geometry, FLAGS.length); FLAGS.forEach((f, i) => flags.mesh.setColorAt(i, tint.set(f[0] < 0 ? YEL : PUR)));
    const dog = grp(); dog.add(box(0.13, 0.13, 0.32, 0xf4f1e8, 0, 0.2, 0), box(0.12, 0.13, 0.14, 0x6a4a30, 0, 0.32, 0.18), box(0.07, 0.06, 0.08, 0xf4f1e8, 0, 0.29, 0.28), box(0.03, 0.14, 0.03, 0x6a4a30, 0, 0.33, -0.17), box(0.1, 0.14, 0.05, 0xf4f1e8, 0, 0.08, 0.11), box(0.1, 0.14, 0.05, 0xf4f1e8, 0, 0.08, -0.11), box(0.135, 0.06, 0.16, 0x6a4a30, 0, 0.25, -0.05));
    fuse(dog); g.add(tape.mesh, flags.mesh, dog);
    const COMET = 9, comet = flock(new THREE.IcosahedronGeometry(0.15, 0), COMET, emis(0x2cff6a, 2.6)); comet.mesh.userData.noShadow = true; g.add(comet.mesh);   // a proper shot leaves a green streak, as on the poster
    const shots = [[4.5, 4.8], [6.8, GOAL]];
    const bump = (u, a, b, e = 0.25) => smooth((u - a) / e) * (1 - smooth((u - b) / e));
    const mix = (A, o, k, u) => A[o] + (A[o + k] - A[o]) * u;
    return {
      group: g,
      animate(t) {
        const n = Math.floor(t / L), T = t - n * L, odd = ((n % 2) + 2) % 2, m = odd ? -1 : 1;       // m mirrors the play
        const fr = Math.min(FR - 2, Math.floor(T * HZ)), fu = Math.min(1, T * HZ - fr);
        const bx = mix(BX, fr, 1, fu) * m, by = mix(BY, fr, 1, fu), bz = mix(BZ, fr, 1, fu);
        ball.position.set(bx, TOP + 0.05 + by, bz);
        ball.rotation.set(mix(BR, fr, 1, fu), fr ? Math.atan2((BX[fr + 1] - BX[fr]) * m, BZ[fr + 1] - BZ[fr]) : 0, 0);
        for (let k = 0; k < COMET; k++) {
          const q = T - (k + 1) * 0.032; let on = 0; for (const s of shots) if (q > s[0] && q < s[1]) on = 1;
          const o = Math.max(0, Math.min(FR - 1, Math.floor(q * HZ))), w = Math.min(1, Math.max(0, q * HZ - o)), o2 = Math.min(FR - 1, o + 1);
          comet.set(k, (BX[o] + (BX[o2] - BX[o]) * w) * m, TOP + 0.05 + BY[o] + (BY[o2] - BY[o]) * w, BZ[o] + (BZ[o2] - BZ[o]) * w, 0, k, 0, on * (1 - k / COMET));
        }
        comet.done();
        for (let p = 0; p < N; p++) {
          const o = fr * N + p, x = mix(PX, o, N, fu) * m, z = mix(PZ, o, N, fu), v = mix(PV, o, N, fu), h = mix(PH, o, N, fu) * m;
          const who = p === 14 ? 14 : (p + (odd ? 7 : 0)) % 14, side = p === 14 ? 2 : p < 7 ? 0 : 1;
          let ry = h, stride = mix(PS, o, N, fu), swing = smooth(v / 2.2) * 0.95, lift = v > 1 ? 0.12 : 0, tilt = Math.min(0.16, v * 0.05), y = TOP + 0.01;
          for (const [k, kt] of kicks) if (k === p) {                                      // draw the leg back, then through the ball
            const a = T - kt; if (a > -0.32 && a < 0.4) { const w = bump(a, -0.32, 0.28, 0.12), back = smooth((a + 0.3) / 0.2) * (1 - smooth((a + 0.09) / 0.12)), thru = smooth((a + 0.09) / 0.12); stride = stride * (1 - w) + w * (Math.PI / 2) * (thru - back); swing = swing * (1 - w) + 1.25 * w; tilt = tilt * (1 - w) - 0.18 * w * thru; if (w > 0.5) stride = (thru - back) * Math.PI / 2; }
          }
          if (side === 0 && T > GOAL) {                                                   // the scorers
            const joy = bump(T, GOAL + 0.1 + p * 0.05, 12.4 + p * 0.1, 0.3); lift = lift * (1 - joy) + joy * (2.75 + Math.sin(t * 8 + p * 2) * 0.25);
            if (p === 4) { const kn = bump(T, 9.0, 11.6, 0.25); y -= kn * 0.27; tilt = tilt * (1 - kn) - 0.32 * kn; swing *= 1 - kn; }
            else y += bump(T, p ? 9.4 : 7.4, 12.2, 0.3) * Math.max(0, Math.sin(t * (8 + p * 0.3) + p * 1.7)) * 0.2;
          }
          if (side === 1) {
            const sad = bump(T, GOAL + 0.4 + (p % 3) * 0.2, 12.4, 0.5); tilt += sad * 0.26; if (p === 11 || p === 13) lift = Math.max(lift, bump(T, GOAL + 0.1, 9.0, 0.2) * 2.7);
            if (p === 7) {                                                                // the keeper: one save, one near miss
              const d1 = bump(T, 4.5, 5.15, 0.22), d2 = bump(T, 6.92, 8.8, 0.26), d = Math.max(d1, d2);
              if (d > 0) { ry = h * (1 - d) + (d1 > d2 ? 0 : Math.PI) * d * m; tilt = tilt * (1 - d) + 1.32 * d; lift = lift * (1 - d) + 2.9 * d; swing *= 1 - d; y += d1 * 0.22 * Math.sin(Math.min(1, Math.max(0, (T - 4.5) / 0.7)) * Math.PI) + d * 0.1; }
              else { const set = bump(T, 3.6, 4.4) + bump(T, 6.0, 6.85); lift = Math.max(lift, set * 0.9); tilt += set * 0.15; }
            }
          }
          if (p === 14) lift = Math.max(lift, bump(T, GOAL + 0.4, 9.2) * 1.55, bump(T, 0.3, 0.9, 0.15) * 2.6);
          crew.set(who, x, y, z, ry, stride, swing, lift, tilt);
        }
        // the stands: up for every shot; then one end erupts and the other sinks into its seats
        const mine = odd ? 1 : 0;
        for (let i = 0; i < FANS; i++) {
          const f = fans[i], h = f[4], dist = Math.abs(f[0] - 4.6 * m) * 0.05;
          const shot = Math.max(bump(T, 4.2 + h * 0.3, 5.0 + h * 0.4, 0.2), bump(T, 6.4 + h * 0.3, GOAL + 0.1, 0.2)), won = f[5] === mine;
          const wild = won ? bump(T, GOAL + 0.05 + dist + h * 0.15, 12.0 + h * 2, 0.22) : 0, low = won ? 0 : bump(T, GOAL + 0.3 + h * 0.6, 13 + h * 2, 0.5);
          const sing = won || T < 4 ? 0.5 + 0.5 * Math.sin(t * 2.6 + f[0] * 1.1) : 0, up = Math.max(shot, wild), look = Math.atan2(bx - f[0], bz - f[2]) - f[3];
          const turn = Math.atan2(Math.sin(look), Math.cos(look));
          crew.set(15 + i, f[0], f[1] - 0.17 * (1 - up) - low * 0.04 + wild * Math.max(0, Math.sin(t * (8.6 + h * 1.5) + h * 9)) * 0.17, f[2], f[3] + Math.max(-1, Math.min(1, turn)) * 0.55, h * 9, 0,
            (1 - low) * Math.max(shot * (1.7 + h), wild * (2.7 + Math.sin(t * 9 + h * 20) * 0.35), h > 0.72 ? sing * 2.4 : 0), low * 0.35 + shot * 0.1);
        }
        for (let i = 0; i < 6; i++) { const won = (i < 3 ? 0 : 1) === mine, w = won ? bump(T, GOAL + 0.1 + i % 3 * 0.12, 11.5) : 0; crew.set(SUB0 + i, (i < 3 ? -1.7 : 1.7) + (i % 3 - 1) * 0.44, TOP - 0.22 + w * (0.08 + Math.max(0, Math.sin(t * 9 + i)) * 0.16), 4.06, Math.PI - (i % 3 - 1) * 0.2, 0, 0, w * 2.8); }
        // the dog gets loose while nobody is looking, and the steward is not built for this
        const run = (a, d) => { const q = Math.min(1, Math.max(0, (T - a) / d)); return -5.0 + 10.0 * (q * 0.55 + smooth(q) * 0.45); }, dx = run(8.6, 5.0), wx2 = run(9.1, 7.6), gz = 4.85, dogGo = bump(T, 8.6, 13.6, 0.1), stGo = bump(T, 9.1, 16.6, 0.25);
        dog.position.set(dx * m, 0.72 + turfH(dx, gz) + dogGo * Math.abs(Math.sin(dx * 5)) * 0.14, gz + Math.sin(dx * 1.6) * 0.12); dog.rotation.set(dogGo * Math.cos(dx * 5) * 0.22, m * (Math.PI / 2) * (1 - 2 * smooth((T - 13.9) / 0.6)), dogGo ? 0 : Math.sin(t * 16) * 0.05);
        const puff = bump(T, 16.8, L - 0.4, 0.3), sx = wx2 - 0.75;
        crew.set(STEW, sx * m, 0.72 + turfH(sx, gz + 0.25), gz + 0.25, m * (Math.PI / 2) * (1 - 2 * smooth((T - 17.7) / 0.7)), sx * 8.6, stGo * 0.9, stGo * 1.2, stGo * 0.12 + puff * 0.55);
        // the pie queue
        const roar = bump(T, GOAL + 0.3, 10.5, 0.3);
        crew.set(STEW + 1, -4.35, 0.72, 6.42, Math.PI + roar * 0.6, 0, 0, roar * (odd ? 0.4 : 2.7)); crew.set(STEW + 2, -4.62, 1.02, 5.82, 0, 0, 0, 0.5 + 0.3 * Math.sin(t * 3));
        crew.done();

        setNetIf(T > GOAL - 0.05 && T < GOAL + 1.6 ? Math.exp(-(T - GOAL) * 3.2) * Math.cos((T - GOAL) * 11) * 0.5 * smooth((T - GOAL + 0.05) / 0.06) : 0, m);
        for (let i = 0; i < bits; i++) {
          const h1 = hash2(i, 31), h2 = hash2(i, 32), a = (T - GOAL - 0.1 - h1 * 0.9) / (3.4 + h2), q = Math.min(1, Math.max(0, a)), pop = 1 - Math.pow(1 - q, 4);
          tape.set(i, -m * (0.7 + h1 * 2.9), 2.3 + pop * (2.6 + h2) - q * q * 4.0, -4.4 + (h2 - 0.2) * 3.2 * pop + Math.sin(a * 13 + i) * 0.12, t * (4 + h1 * 4), i, t * 3 + i, a > 0 && a < 1 ? Math.min(1, a * 14, (1 - a) * 6) : 0);
        }
        tape.done();
        FLAGS.forEach((f, i) => { const w = (f[0] < 0 ? 0 : 1) === mine ? 0.35 + bump(T, GOAL + 0.1, 13, 0.4) : 0.3 * (1 - bump(T, GOAL + 0.3, 13, 0.6)); flags.set(i, f[0], f[1], f[2], 0.15, Math.sin(t * 2.2 + i) * 0.4 + (Math.abs(f[0]) > 5 ? 0.6 : 0), Math.sin(t * (2.4 + w * 3) + i * 1.7) * (0.12 + w * 0.42), 0.95); });
        flags.done();
        const flash = T > GOAL + 0.15 && T < 10.2, after = T > 10.2, score = odd ? (after ? 2 : 1) : after ? 1 : 0;
        boards.forEach((b, i) => { b.visible = flash ? i === 3 && Math.floor(T * 5) % 4 !== 3 : i === score; });
        neon.emissiveIntensity = flash ? (Math.floor(T * 8) % 2 ? 3 : 0.8) : 1.8;
        cup.rotation.y = t * 0.8;
      }
    };
    function setNetIf(amp, side) {                       // only touch the net while it is moving
      if (!amp && !setNetIf.live) return;
      setNetIf.live = !!amp; setNet(side, amp, 0.6, -0.7);
    }
  }
