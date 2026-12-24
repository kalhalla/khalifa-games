  // STUNTMANIA '76 — the canyon jump: he revs, the stand gets up, over he goes through the ring of fire, and rides home a hero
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
    const mesaH = (x, z) => rise(x, z, 6.0, 0.6, 2);
    landTop(g, { x0: -S + 0.02, x1: -1.3, nx: 12, y: M + 0.006, base: M - 0.02, h: mesaH, colour: 0xdda05c, wall: 0xd6924f, edges: [1, 0, 1, 1] });
    landTop(g, { x0: 1.3, x1: S - 0.02, nx: 12, y: M + 0.006, base: M - 0.02, h: mesaH, colour: 0xdda05c, wall: 0xd6924f, edges: [1, 1, 1, 0] });
    // the river that cut it, rocks and scrub on the ledges
    g.add(lit(new THREE.BoxGeometry(0.66, 0.08, 2 * S - 0.02), new THREE.MeshStandardMaterial({ color: 0x3fb0c8, roughness: 0.1, metalness: 0.15, flatShading: true, transparent: true, opacity: 0.7 }), 0.05, BED + 0.04, 0));
    for (let k = 0; k < 22; k++) {
      const s = k % 2 ? 1 : -1, i = 1 + (k * 3) % 4, z = -6.3 + k * 0.6 + fract(k * 0.37) * 0.3;
      const x = s * (bands[i][2] + bands[i + 1][2]) / 2, y = bands[i + 1][0];
      if (Math.abs(z + 4.2) < 0.9) continue;                        // keep the bridge's legs clear
      if (k % 3) g.add(blob(0.16 + fract(k * 0.61) * 0.16, k % 4 ? 0xb4552f : 0xc98a55, x, y + 0.08, z));
      else { const sc = tuft(0x8a9a4a, 1.1); sc.position.set(x, y, z); g.add(sc); }
    }
    for (const [px, pz, pr] of [[-0.3, -5.6, 0.2], [0.34, -1.6, 0.16], [-0.36, 1.2, 0.22], [0.3, 4.9, 0.18], [-0.32, 6.1, 0.14]]) g.add(blob(pr, 0x8a4a30, px, BED + pr * 0.4, pz));

    // the circuit: a rounded rectangle, jumped along the front and home over the bridge at the back. s is the distance from the start line
    const CX = 4.1, ZF = 1.8, ZB = -2.7, CR = 1.5, ARC = CR * Math.PI / 2, LAP = 4 * ARC + 4 * CX + 2 * (ZF - ZB), HP = Math.PI / 2;
    const way = { x: 0, z: 0, h: 0, bend: 0 };
    function along(s) {                              // h is the heading: 0 faces +x
      const bend = (cx, cz, a) => { way.x = cx + Math.cos(a) * CR; way.z = cz - Math.sin(a) * CR; way.h = a + HP; way.bend = 1; };
      s = ((s % LAP) + LAP) % LAP; way.bend = 0;
      if (s < ARC) return bend(-CX, ZF, Math.PI + s / CR);
      if ((s -= ARC) < 2 * CX) { way.x = s - CX; way.z = ZF + CR; way.h = 0; return; }
      if ((s -= 2 * CX) < ARC) return bend(CX, ZF, -HP + s / CR);
      if ((s -= ARC) < ZF - ZB) { way.x = CX + CR; way.z = ZF - s; way.h = HP; return; }
      if ((s -= ZF - ZB) < ARC) return bend(CX, ZB, s / CR);
      if ((s -= ARC) < 2 * CX) { way.x = CX - s; way.z = ZB - CR; way.h = Math.PI; return; }
      if ((s -= 2 * CX) < ARC) return bend(-CX, ZB, HP + s / CR);
      way.x = -CX - CR; way.z = ZB + s - ARC; way.h = -HP;
    }
    const offTrack = (x, z) => {                     // distance from the middle of the track
      const dx = Math.max(Math.abs(x) - CX, 0), dz = Math.max(z - ZF, ZB - z, 0);
      return dx || dz ? Math.abs(Math.hypot(dx, dz) - CR) : Math.min(CX - Math.abs(x), ZF - z, z - ZB) + CR;
    };
    const onTop = (x, z) => Math.abs(x) > 1.5 && offTrack(x, z) > 0.62 && !(Math.abs(x) < 4.8 && z > -2.3 && z < 2.1) ? M + 0.01 + mesaH(x, z) : null;
    scatter(g, 120, 3, onTop, r => pebble(r > 0.5 ? 0xb4552f : 0xc98a55, r));
    scatter(g, 90, 4, onTop, r => tuft(r > 0.5 ? 0xc9b25a : 0x9a9a4a, 0.7 + r * 0.5));

    for (const [bx, bz, br, bh] of [[-5.6, -5.75, 0.95, 3.4], [-3.4, -5.85, 0.75, 2.2], [5.9, -5.8, 0.8, 2.9], [-6.0, 5.6, 0.7, 1.5], [6.0, 5.9, 0.6, 1.2]]) {
      const butte = fMesh(jitter(new THREE.CylinderGeometry(br * 0.8, br, bh, 7, 2), 0.3), 0xb4552f, 0.2);
      butte.position.set(bx, bh / 2 + M - 0.1, bz);
      g.add(butte, cyl(br * 0.62, br * 0.8, 0.5, 7, 0xc8683a, bx, bh + M + 0.1, bz, 0.18));
    }
    g.add(cactus(-3.2, 5.8, 0.75, M), cactus(4.3, 5.5, 0.8, M), cactus(-2.2, -5.7, 0.65, M), cactus(2.3, -5.8, 0.8, M), cactus(-6.35, 4.2, 0.5, M));

    // beaten earth where the wheels go, tyre marks down the middle
    {
      const quad = [], marks = [], put = (list, s0, s1, w0, w1, y) => {
        const pt = (s, w) => { along(s); return [way.x + Math.sin(way.h) * w, M + y + mesaH(way.x, way.z), way.z + Math.cos(way.h) * w]; };
        const a = pt(s0, w0), b = pt(s1, w0), c = pt(s0, w1), d = pt(s1, w1);
        list.push(...a, ...c, ...b, ...b, ...c, ...d);
      };
      for (let k = 0; k < 104; k++) {
        const s0 = k / 104 * LAP, s1 = (k + 1.02) / 104 * LAP;
        along((s0 + s1) / 2); if (Math.abs(way.x) < 1.6) continue;
        const wob = i => (hash2(i % 104, 5) - 0.5) * 0.14;
        put(quad, s0, s1, -0.5 + wob(k), 0.5 + wob(k + 50), 0.03);
        if (hash2(k, 8) > 0.25) put(marks, s0, s1, -0.05 + wob(k) * 0.6, 0.05 + wob(k) * 0.6, 0.045);
      }
      for (const [list, c, v] of [[quad, 0xb9793f, 0.12], [marks, 0x7d4a2a, 0.06]]) {
        const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(list, 3));
        const m = fMesh(geo, c, v); m.userData.flat = true; g.add(m);
      }
      for (let i = 0; i < 8; i++) for (let k = 0; k < 2; k++) g.add(flat(box(0.13, 0.02, 0.13, (i + k) % 2 ? 0x1c1a26 : WHT, -6.06 + i * 0.13, M + 0.055, 1.98 + k * 0.13, 0.02)));   // start line
    }

    // two curved kickers in stars and stripes. The curve is y = RH u^2, and the flight is the parabola that leaves its lip
    const LIP = 1.8, RL = 2.0, RH = 1.25, JZ = ZF + CR, SLOPE = 2 * RH / RL, FLY_H = SLOPE * LIP * 2 / 4;
    for (const s of [-1, 1]) {
      const N = 9, W = 1.5;
      for (let k = 0; k < N; k++) {
        const u0 = k / N, u1 = (k + 1) / N, x0 = LIP + RL * (1 - u0), x1 = LIP + RL * (1 - u1), y0 = RH * u0 * u0, y1 = RH * u1 * u1;
        for (let j = 0; j < 5; j++) {
          const c = k > N - 4 ? BLU : j % 2 ? WHT : RED;
          const b = box(Math.hypot(x1 - x0, y1 - y0) + 0.02, 0.07, W / 5, c, s * (x0 + x1) / 2, M + (y0 + y1) / 2 + 0.03, JZ - W / 2 + W / 5 * (j + 0.5), 0.05);
          b.rotation.z = -s * Math.atan2(y1 - y0, x0 - x1);
          g.add(flat(b));
        }
        if (k > N - 4) for (let j = 0; j < 3; j++) {
          const st = cyl(0.085, 0.085, 0.03, 5, WHT, s * (x0 + x1) / 2, M + (y0 + y1) / 2 + 0.08, JZ - 0.5 + j * 0.5 + (k % 2) * 0.12 - 0.06, 0.02);
          st.rotation.z = -s * Math.atan2(y1 - y0, x0 - x1);
          g.add(st);
        }
        if (k > 1) for (const dz of [-W / 2 + 0.05, W / 2 - 0.05]) g.add(box(0.08, y1, 0.08, WOOD, s * x1, M + y1 / 2 - 0.03, JZ + dz));
      }
      for (const dz of [-W / 2 + 0.05, W / 2 - 0.05]) {
        const br = box(1.0, 0.06, 0.06, 0x6b4a33, s * (LIP + 0.42), M + 0.42, JZ + dz); br.rotation.z = 0.75 * s; g.add(br);
        g.add(box(0.9, 0.06, 0.06, 0x6b4a33, s * (LIP + 0.45), M + 0.3, JZ + dz));
      }
      g.add(box(0.08, 0.08, W, 0x6b4a33, s * LIP, M + RH - 0.1, JZ), box(0.08, 0.08, W, 0x6b4a33, s * LIP, M + 0.55, JZ));
    }

    // the ring of fire, slung on a cable between a gantry on each rim
    const HY = M + RH + FLY_H + 0.62, TOPY = M + 5.0;
    const fireMat = emis(0xff7a1a, 2.4);
    for (const s of [-1, 1]) {
      for (const dz of [-1.35, -0.95]) g.add(cyl(0.06, 0.09, 5.1, 5, WOOD, s * 1.52, M + 2.55, JZ + dz));     // masts stand behind the flight, never in front of it
      g.add(box(0.1, 0.1, 1.6, WOOD, s * 1.52, TOPY, JZ - 0.65));
      for (const y of [1.2, 2.4, 3.6]) g.add(box(0.07, 0.07, 0.4, 0x6b4a33, s * 1.52, M + y, JZ - 1.15));
      const xb = box(0.06, 0.06, 1.25, 0x6b4a33, s * 1.52, TOPY - 0.42, JZ - 0.52); xb.rotation.x = -0.72; g.add(xb);
      g.add(cyl(0.02, 0.02, 0.5, 4, WHT, s * 1.52, TOPY + 0.25, JZ), box(0.36, 0.2, 0.02, s > 0 ? RED : BLU, s * 1.52 + 0.19, TOPY + 0.42, JZ, 0.05));
    }
    g.add(box(3.0, 0.035, 0.035, 0x3a3632, 0, TOPY, JZ, 0.03), box(0.03, TOPY - HY - 1.1, 0.03, 0x3a3632, 0, (TOPY + HY + 1.1) / 2, JZ, 0.03));
    const hoop = grp(0, HY, JZ, 0.92);                  // turned a little to the viewer, so that it reads as a ring
    hoop.add(lit(new THREE.TorusGeometry(1.12, 0.065, 6, 24), fireMat));
    const coneGeo = new THREE.ConeGeometry(0.12, 0.46, 5); coneGeo.translate(0, 0.2, 0);
    const FL = 18, flames = flock(coneGeo, FL, fireMat); flames.mesh.userData.noShadow = true;
    hoop.add(flames.mesh);
    const fireLight = glow(0xff8a2a, 10, 8, 2);
    hoop.add(fireLight);
    g.add(hoop);

    // the trestle bridge the circuit comes home over
    const BZ = ZB - CR;
    g.add(box(3.3, 0.1, 1.15, WOOD, 0, M, BZ), box(3.3, 0.06, 0.06, 0x6b4a33, 0, M + 0.36, BZ + 0.55), box(3.3, 0.06, 0.06, 0x6b4a33, 0, M + 0.36, BZ - 0.55));
    for (const px of [-1.5, -0.75, 0, 0.75, 1.5]) for (const s of [-1, 1]) g.add(box(0.06, 0.4, 0.06, 0x6b4a33, px, M + 0.18, BZ + 0.55 * s));
    for (const px of [-0.42, 0.42]) for (const s of [-1, 1]) {
      g.add(box(0.11, M - BED, 0.11, WOOD, px, (M + BED) / 2, BZ + 0.45 * s));
      const xb = box(0.07, 1.5, 0.07, 0x6b4a33, 0, 0.4 + (px > 0 ? 1.0 : -0.4), BZ + 0.45 * s);
      xb.rotation.z = px > 0 ? 0.6 : -0.6;
      g.add(xb);
    }
    g.add(box(0.95, 0.08, 1.0, 0x6b4a33, 0, 1.2, BZ), box(0.95, 0.08, 1.0, 0x6b4a33, 0, -0.1, BZ));

    // everyone on foot, in one draw: the stand, the flagman, two hopeful stretcher bearers, the next rider up
    const hue = [RED, WHT, 0x3d6cd9, 0xf5c451, 0x59a06a, 0xe08a3a, 0xd98ab0], skins = [0xe0b890, 0xc98f62, 0x8a5a3c, 0xf0cba6];
    const folk = [], seats = [];
    const SX = -3.35, ROWS = 4, SEATS = 8;
    for (let k = 0; k < ROWS; k++) {
      const h = 0.3 * (k + 1), z = 0.75 - 0.5 * k;
      g.add(box(3.1, h, 0.5, k % 2 ? 0x9a7650 : 0x86643f, SX, M + h / 2, z), box(3.1, 0.05, 0.12, k % 2 ? RED : BLU, SX, M + h + 0.005, z + 0.2, 0.05));
      for (let i = 0; i < SEATS; i++) {
        const r = hash2(i + 3, k + 11);
        if (r < 0.1) continue;
        seats.push([SX - 1.33 + i * 0.38 + (r - 0.5) * 0.08, M + h + 0.02, z - 0.02, hash2(i, k + 40)]);
        folk.push({ shirt: hue[Math.floor(r * 97) % hue.length], trousers: i % 3 ? 0x3a4a6a : 0x5a4030, skin: skins[Math.floor(r * 31) % 4], hat: r > 0.62 ? (r > 0.8 ? 0xf0e2bc : RED) : r > 0.3 ? null : 0x4a3020, s: 0.86 });
      }
    }
    const FANS = seats.length;
    for (const px of [-1, 1]) g.add(cyl(0.05, 0.05, 3.1, 5, WHT, SX + px * 1.6, M + 1.55, -1.1), cyl(0.05, 0.05, 2.5, 5, WHT, SX + px * 1.6, M + 1.25, 0.98));
    for (let i = 0; i < 9; i++) {                       // striped awning, tipped back so the faces show
      const a = box(0.37, 0.05, 1.5, i % 2 ? WHT : RED, SX - 1.48 + i * 0.37, M + 2.98, -0.72, 0.04); a.rotation.x = -0.22; g.add(a);
    }
    folk.push({ shirt: WHT, trousers: 0x1c1a26, hat: RED, s: 0.95 }, { shirt: 0xf4f7f2, trousers: 0xf4f7f2, hat: 0x4aa58a, s: 0.92 }, { shirt: 0xf4f7f2, trousers: 0xf4f7f2, hat: 0x4aa58a, skin: 0x8a5a3c, s: 0.92 },
      { shirt: 0x3d6cd9, trousers: 0x3d6cd9, hat: WHT, s: 0.98 });
    const crew = troupe(folk);
    g.add(crew.mesh);
    const flagPole = new THREE.Group();
    flagPole.add(box(0.03, 0.75, 0.03, WOOD, 0, -0.5, 0));
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) flagPole.add(box(0.12, 0.12, 0.02, (i + k) % 2 ? 0x1c1a26 : WHT, 0.07 + i * 0.12, -0.8 + k * 0.12, 0, 0.02));
    flagPole.rotation.order = "YXZ";
    fuse(flagPole); g.add(flagPole);

    // the ambulance, parked where it expects to be needed, and the stretcher that never is
    const amb = grp(3.0, M, 0.7, 0.12);
    amb.add(box(1.5, 0.8, 0.72, WHT, -0.12, 0.62, 0, 0.05), box(0.46, 0.42, 0.68, WHT, 0.82, 0.43, 0, 0.05), box(0.05, 0.28, 0.6, 0x3a5068, 0.63, 0.82, 0), box(1.52, 0.12, 0.74, 0x4aa58a, -0.12, 0.55, 0, 0.04),
      box(0.3, 0.09, 0.03, 0x4aa58a, -0.3, 0.8, 0.37, 0.03), box(0.09, 0.3, 0.03, 0x4aa58a, -0.3, 0.8, 0.37, 0.03), box(0.3, 0.24, 0.03, 0x3a5068, 0.38, 0.82, 0.36, 0.03), box(0.08, 0.1, 0.7, 0x4a4650, 1.08, 0.26, 0));
    for (const wx of [-0.55, 0.7]) for (const wz of [-0.36, 0.36]) { const w = cyl(0.18, 0.18, 0.12, 9, 0x1c1a26, wx, 0.18, wz, 0.04); w.rotation.x = HP; amb.add(w); }
    const blue = emis(0x4a90ff, 0.3);
    amb.add(lit(new THREE.BoxGeometry(0.2, 0.14, 0.4), blue, 0.35, 1.08, 0));
    g.add(amb);
    const litter = new THREE.Group();
    litter.add(box(0.8, 0.03, 0.26, 0xe8e0c8), box(1.15, 0.03, 0.03, WOOD, 0, 0, 0.13), box(1.15, 0.03, 0.03, WOOD, 0, 0, -0.13), box(0.16, 0.05, 0.2, WHT, -0.28, 0.03, 0));
    fuse(litter); g.add(litter);

    // the marquee: a starburst in lights
    const mq = grp(3.45, M + 3.35, -2.25, -0.12);
    const burst = (w, h, dip, d, c, z) => {
      const sh = new THREE.Shape(), n = 18;
      for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, r = i % 2 ? dip : 1; sh[i ? "lineTo" : "moveTo"](Math.cos(a) * w * r, Math.sin(a) * h * r); }
      const geo = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }), m = fMesh(geo, c, 0.05); m.position.z = z; m.userData.flat = true; return m;
    };
    mq.add(burst(2.2, 1.3, 0.8, 0.08, 0xf5c451, -0.12), burst(2.02, 1.17, 0.82, 0.06, 0xb3261e, -0.04), box(1.5, 0.52, 0.08, BLU, 0, -0.85, 0.06, 0.03));
    for (const px of [-1.25, 1.25]) mq.add(cyl(0.07, 0.1, 3.5, 5, WOOD, px, -1.7, -0.2));
    const marquee = sign("STUNTMANIA", 3.0, 0.62, "#b3261e", "#fff3d6"), year = sign("★ '76 ★", 1.4, 0.44, "#2f4f9f", "#fff3d6");
    marquee.position.set(0, 0.12, 0.05); year.position.set(0, -0.85, 0.11);
    mq.add(marquee, year);
    const bulbs = [emis(0xffe9a8, 2.6), emis(0xffe9a8, 0.4)], bulbGeo = new THREE.IcosahedronGeometry(0.075, 0);
    for (let b = 0; b < 2; b++) {
      const f = flock(bulbGeo, 9, bulbs[b]); f.mesh.userData.noShadow = true;
      for (let i = 0; i < 9; i++) { const a = (i * 2 + b) / 18 * Math.PI * 2; f.set(i, Math.cos(a) * 2.02, Math.sin(a) * 1.19, 0.06); }
      f.done(); mq.add(f.mesh);
    }
    g.add(mq);

    // paddock: the rocket sled on its rail, hay, drums, the borrowed BMX
    const sled = grp(3.1, M, -0.75, 0.12);
    sled.add(box(2.4, 0.05, 0.06, 0x4a4650, 0, 0.05, 0.16), box(2.4, 0.05, 0.06, 0x4a4650, 0, 0.05, -0.16));
    const sbody = cyl(0.2, 0.2, 1.1, 8, RED, 0.1, 0.34, 0), snose = fMesh(new THREE.ConeGeometry(0.2, 0.5, 8), WHT, 0.05);
    sbody.rotation.z = HP;
    snose.rotation.z = -HP;
    snose.position.set(0.9, 0.34, 0);
    sled.add(sbody, snose, box(0.3, 0.34, 0.04, WHT, -0.4, 0.62, 0), box(0.3, 0.04, 0.6, WHT, -0.4, 0.34, 0), box(0.9, 0.1, 0.4, 0x4a4650, 0.1, 0.13, 0));
    g.add(sled);
    for (const [hx, hy, hz, hr] of [[4.55, 0.25, 4.6, 0.1], [5.3, 0.25, 4.75, 0.5], [4.95, 0.75, 4.65, 0.3], [-1.95, 0.25, 4.9, 1.2], [-4.6, 0.25, 4.7, 0.2]]) {
      const b = box(0.8, 0.5, 0.55, 0xd9b36a, hx, M + hy, hz, 0.15); b.rotation.y = hr; g.add(b);
    }
    for (const [dx, dy, dz, c] of [[-5.4, 0, 4.75, 0x3d6cd9], [-5.9, 0, 4.95, RED], [4.75, 0, -1.0, 0x3d6cd9], [4.75, 0, -1.5, RED], [2.05, 0, 4.7, BLU]])
      g.add(cyl(0.24, 0.24, 0.6, 9, c, dx, M + 0.3 + dy, dz), cyl(0.25, 0.25, 0.08, 9, WHT, dx, M + 0.36, dz, 0.03));
    {
      const bmx = grp(4.6, M, 0.35, 1.9);
      for (const wx of [0.3, -0.3]) { const w = fMesh(new THREE.TorusGeometry(0.17, 0.04, 5, 10), 0x1c1a26, 0.04); w.position.set(wx, 0.2, 0); bmx.add(w); }
      bmx.add(box(0.5, 0.05, 0.05, 0xf5c451, 0, 0.36, 0), box(0.05, 0.3, 0.05, 0xf5c451, 0.26, 0.42, 0), box(0.05, 0.05, 0.34, 0x2a2438, 0.26, 0.58, 0), box(0.16, 0.04, 0.1, 0x2a2438, -0.16, 0.44, 0));
      bmx.rotation.z = 0.12; g.add(bmx);
    }
    const pen = [RED, WHT, BLU];
    bunting(g, -1.52, TOPY, JZ - 1.1, -4.95, M + 2.6, 0.98, 12, pen, 0.35);
    bunting(g, 1.52, TOPY, JZ - 1, 4.85, M + 1.9, 2.2, 11, pen, 0.4);
    g.add(cyl(0.04, 0.05, 1.95, 5, WHT, 4.85, M + 0.97, 2.2));

    // the bike and its rider: frame, wheels, rider and one free arm each move
    const pivot = dyn(new THREE.Group()), spin = grp(0, 0.6, 0);
    pivot.rotation.order = "YXZ";
    const wheelGeo = new THREE.Group();
    wheelGeo.add(fMesh(new THREE.TorusGeometry(0.25, 0.085, 5, 11), 0x1c1a26, 0.12), box(0.44, 0.05, 0.04, 0xc8ccd4, 0, 0, 0, 0.03), box(0.05, 0.44, 0.04, 0xc8ccd4, 0, 0, 0, 0.03));
    bake(wheelGeo);
    const wheels = flock(wheelGeo.children[0].geometry, 2);
    const frame = new THREE.Group();
    const tilted = (m, r) => { m.rotation.z = r; return m; };
    frame.add(tilted(box(0.66, 0.16, 0.15, RED, 0.02, -0.02, 0), 0.12), box(0.3, 0.24, 0.17, 0x4a4650, 0.0, -0.18, 0), tilted(box(0.5, 0.07, 0.17, WHT, -0.4, 0.13, 0, 0.05), -0.22), tilted(box(0.38, 0.05, 0.15, RED, 0.52, 0.08, 0), -0.1),
      tilted(box(0.06, 0.62, 0.05, 0xd8dce4, 0.46, -0.02, 0.09, 0.04), 0.35), tilted(box(0.06, 0.62, 0.05, 0xd8dce4, 0.46, -0.02, -0.09, 0.04), 0.35), box(0.05, 0.05, 0.52, 0x2a2438, 0.34, 0.3, 0), tilted(box(0.05, 0.22, 0.24, WHT, 0.45, 0.18, 0, 0.03), 0.35),
      tilted(box(0.5, 0.07, 0.06, 0xd8dce4, -0.3, -0.16, 0.12, 0.04), -0.2), tilted(box(0.42, 0.06, 0.05, 0x4a4650, -0.33, -0.26, 0), -0.12), box(0.02, 0.1, 0.03, RED, 0.485, 0.2, 0.05), box(0.02, 0.1, 0.03, RED, 0.485, 0.2, -0.05));
    fuse(frame);
    const rider = grp(-0.2, 0.14, 0);                   // pivots at the seat
    rider.add(tilted(box(0.24, 0.44, 0.26, WHT, 0.1, 0.24, 0, 0.06), -0.42), tilted(box(0.25, 0.1, 0.27, BLU, 0.1, 0.24, 0, 0.04), -0.42), blob(0.155, WHT, 0.24, 0.58, 0, 0.05, 0.05), box(0.07, 0.09, 0.2, 0x1c2438, 0.36, 0.57, 0), box(0.3, 0.05, 0.06, RED, 0.24, 0.72, 0),
      tilted(box(0.34, 0.12, 0.11, BLU, 0.12, -0.03, 0.15), -0.35), tilted(box(0.34, 0.12, 0.11, BLU, 0.12, -0.03, -0.15), -0.35), tilted(box(0.1, 0.32, 0.1, WHT, 0.18, -0.22, 0.17), -0.35), tilted(box(0.1, 0.32, 0.1, WHT, 0.18, -0.22, -0.17), -0.35),
      tilted(box(0.38, 0.09, 0.09, WHT, 0.36, 0.28, -0.2, 0.05), -0.5));
    fuse(rider);
    const fist = grp(0.19, 0.4, 0.19);
    fist.add(box(0.4, 0.09, 0.09, WHT, 0.2, 0, 0, 0.05), box(0.1, 0.11, 0.11, RED, 0.42, 0, 0, 0.05));
    fuse(fist); rider.add(fist);
    spin.add(wheels.mesh, frame, rider); pivot.scale.setScalar(1.18);
    pivot.add(spin); g.add(pivot);

    // dust, confetti, and the stand's flashbulbs
    const TRAIL = 14, BURST = 20;
    const dust = flock(fMesh(jitter(new THREE.IcosahedronGeometry(0.2, 0), 0.08), 0xe6bd86, 0.14).geometry, TRAIL + BURST); dust.mesh.userData.noShadow = true;
    const bits = 44, confetti = flock(fMesh(new THREE.BoxGeometry(0.09, 0.012, 0.06), 0xffffff, 0).geometry, bits), tint = new THREE.Color(); confetti.mesh.userData.noShadow = true;
    for (let i = 0; i < bits; i++) confetti.mesh.setColorAt(i, tint.set([RED, 0xffffff, 0x3d6cd9, 0xf5c451][i % 4]));
    const flashes = flock(new THREE.OctahedronGeometry(0.16, 0), 6, new THREE.MeshBasicMaterial({ color: 0xffffff })); flashes.mesh.userData.noShadow = true;
    g.add(dust.mesh, confetti.mesh, flashes.mesh);

    // the lap, as a speed that rises and falls: [seconds, speed at the end]. Distance is its sum, so nothing ever jumps
    const LIP_S = ARC + CX - LIP, AIR = 1.5, VF = 2 * LIP / AIR, REST = 3.3;
    const T1 = 1.25, V1 = 3.7, T2 = (LIP_S - T1 * V1 / 2) / ((V1 + VF) / 2), home = LAP - LIP_S - 2 * LIP, V2 = 4.6, A2 = 1.6, B2 = 2.2;
    const legs = [[REST, 0], [T1, V1], [T2, VF], [AIR, VF], [A2, V2], [(home - A2 * (VF + V2) / 2 - B2 * V2 / 2) / V2, V2], [B2, 0], [0.6, 0]];
    const LOOP = legs.reduce((a, l) => a + l[0], 0), UP = REST + T1 + T2, DOWN = UP + AIR;
    const now = { s: 0, v: 0 };
    function lap(u) {
      let s = 0, v = 0;
      for (const [d, w] of legs) { if (u < d) { const a = (w - v) / d; now.s = s + v * u + a * u * u / 2; now.v = v + a * u; return; } s += (v + w) / 2 * d; v = w; u -= d; }
      now.s = LAP; now.v = 0;
    }
    const spot = { x: 0, y: 0, z: 0, tilt: 0 };
    function place(s) {                              // the ground, a ramp or the air under the wheels
      along(s); spot.x = way.x; spot.z = way.z; spot.tilt = 0;
      const ax = Math.abs(way.x), front = way.z > 3 && !way.bend;
      if (front && ax < LIP) { const p = (way.x + LIP) / (2 * LIP); spot.y = M + RH + FLY_H * 4 * p * (1 - p); spot.tilt = Math.atan(SLOPE * (1 - 2 * p)); }
      else if (front && ax < LIP + RL) { const w = (LIP + RL - ax) / RL; spot.y = M + 0.07 + RH * w * w; spot.tilt = -Math.sign(way.x) * Math.atan(SLOPE * w); }
      else spot.y = M + 0.05 + mesaH(way.x, way.z);
    }
    const TAU = Math.PI * 2, bump = (u, a, b, e = 0.25) => smooth((u - a) / e) * (1 - smooth((u - b) / e));
    const rev = u => bump(u, 0.5, 0.75, 0.12) + bump(u, 1.2, 1.5, 0.12) + bump(u, 2.0, 3.3, 0.2);
    return {
      group: g,
      animate(t) {
        const u = ((t % LOOP) + LOOP) % LOOP;
        lap(u);
        const s = now.s, v = now.v, r = rev(u), air = u > UP && u < DOWN, land = u - DOWN;
        place(s);
        const p = (u - UP) / AIR, bx = spot.x, bz = spot.z;
        const thud = land > 0 ? Math.exp(-land * 5) * Math.cos(land * 15) : 0;               // the springs take it
        const wheelie = bump(land, 1.0, 1.9, 0.35) * 0.42;                                   // showing off down the straight
        pivot.position.set(bx, spot.y + (r > 0.01 ? Math.abs(Math.sin(t * 31)) * 0.02 * r : 0), bz);
        pivot.rotation.y = way.h;
        const lean = u > REST ? smooth(s / 0.7) * (1 - smooth((s - ARC + 0.5) / 0.6)) : 0, c2 = LIP_S + LIP + CX;   // lean eases in and out of each corner
        const corner = (a, b) => smooth((s - a + 0.5) / 0.9) * (1 - smooth((s - b + 0.4) / 0.9));
        const l2 = corner(c2, c2 + ARC), l3 = corner(c2 + ARC + ZF - ZB, c2 + 2 * ARC + ZF - ZB), s4 = c2 + 2 * ARC + ZF - ZB + 2 * CX, l4 = corner(s4, s4 + ARC);
        pivot.rotation.x = -(lean * 0.3 + (l2 + l3 + l4) * 0.4);
        spin.rotation.z = spot.tilt + (air ? TAU * smooth(p * 1.04 - 0.02) : 0) + wheelie + r * 0.05 * (u < REST ? 1 : 0);
        spin.position.y = 0.6 + Math.sin(wheelie) * 0.45;
        frame.position.y = -0.13 * thud;
        const turn = s / 0.33 + (u < REST ? r * t * 14 : 0);
        wheels.set(0, 0.56, -0.3, 0, 0, 0, -s / 0.33); wheels.set(1, -0.54, -0.3, 0, 0, 0, -turn); wheels.done();
        // rider: nods through the revs, tucks for the flip, then up on the pegs with a fist in the air
        const proud = bump(land, 0.7, 5.2, 0.4), tuck = air ? Math.sin(p * Math.PI) : 0;
        rider.position.y = 0.14 - 0.2 * thud - tuck * 0.05 + proud * 0.12;
        rider.rotation.z = -0.28 * tuck - 0.18 * bump(u, REST - 0.6, UP, 0.4) + proud * 0.3 + (land > 0 ? -0.3 * thud : 0) + 0.06 * r * Math.sin(t * 9);
        fist.rotation.z = -0.5 + proud * (2.0 + Math.sin(t * 9) * 0.22);

        // the crowd sits, gets up as he revs, holds its breath, then goes wild
        for (let i = 0; i < FANS; i++) {
          const [x, y, z, h] = seats[i], late = h * 0.5;
          const up = bump(u, 1.3 + h * 1.6, DOWN + 5.2 + h * 1.8, 0.45), gasp = bump(u, UP - 0.1 + late * 0.3, DOWN + late * 0.3, 0.2), wild = bump(u, DOWN + 0.05 + late * 0.5, DOWN + 3.6 + h * 1.6, 0.25);
          const hop = wild * Math.max(0, Math.sin(t * (8.5 + h * 2) + h * 20)) * 0.17;
          const face = Math.atan2(bx - x, bz - z), ry = Math.max(-1.3, Math.min(1.3, face)) * 0.8 * (bz < -1.2 ? 0.3 : 1);
          crew.set(i, x, y - 0.19 * (1 - up) + hop, z, ry, t * 9 + h * 9, wild * 0.35, gasp * (1.5 + h * 0.7) * (1 - wild) + wild * (2.75 + Math.sin(t * 9 + h * 30) * 0.3), gasp * 0.12);
        }
        // the flagman lifts it for the last revs and slashes it down
        const fl = 0.25 + 2.7 * smooth((u - 1.7) / 0.6) * (1 - smooth((u - REST + 0.12) / 0.22)) + bump(land, 0.2, 3.5) * (2.4 + Math.sin(t * 8) * 0.5), FX = -4.55, FZ = 1.75, fr = -0.75;
        crew.set(FANS, FX, M, FZ, fr, 0, 0, fl);
        flagPole.position.set(FX + Math.cos(fr) * 0.14, M + 0.465, FZ - Math.sin(fr) * 0.14); flagPole.rotation.set(-fl, fr, Math.sin(t * 7) * 0.05);
        // the bearers trot out while he is in the air, stop, and trudge back
        const go = smooth((u - UP + 0.7) / 1.3), back = smooth((land - 2.0) / 3.2), sx = 2.55 + (go - back) * 1.35, moving = bump(u, UP - 0.6, UP + 0.5, 0.15) + bump(land, 2.1, 5.0, 0.3) * 0.7, dir = back > 0.02 && back < 0.99 ? -1 : 1, sag = smooth((land - 0.6) / 0.6) * (1 - smooth((land - 6) / 1));
        for (const k of [0, 1]) crew.set(FANS + 1 + k, sx + (k ? 0.66 : -0.66), M, 1.72, dir * HP, sx * 9 + k * 2, moving * 0.55, 0.42 - sag * 0.18, sag * 0.16);
        litter.position.set(sx, M + 0.3 - sag * 0.05, 1.72); litter.rotation.z = Math.sin(sx * 9) * 0.05;
        crew.set(FANS + 3, 4.3, M, -0.1, Math.atan2(bx - 4.3, bz + 0.1), 0, 0, bump(land, 0.1, 2.6) * 2.8 + bump(u, UP - 0.5, DOWN - 0.1) * 1.9);
        crew.done();

        // dust: a trail from the back wheel, a kick under the revs, a great clap on landing
        for (let k = 0; k < TRAIL; k++) {
          const n = Math.floor(t * 13) - k, tb = n / 13, age = (t - tb) / 1.05, ub = ((tb % LOOP) + LOOP) % LOOP, h1 = hash2(n % 997, 3), h2 = hash2(n % 997, 9);
          lap(ub); const rb = ub < REST ? rev(ub) : 0, k1 = Math.max(rb, Math.min(1, now.v / 3));
          place(now.s);
          if (k1 < 0.1 || age > 1 || Math.abs(way.x) < LIP + 0.6) { dust.set(k, 0, M, 0, 0, 0, 0, 0); continue; }
          const bk = 0.55 + rb * age * 1.1;
          dust.set(k, spot.x - Math.cos(way.h) * bk + (h1 - 0.5) * 0.3 * age, spot.y + 0.08 + age * (0.35 + h2 * 0.35), spot.z + Math.sin(way.h) * bk + (h2 - 0.5) * 0.5 * age, h1 * 6, age * 2 + h2 * 6, 0, k1 * (0.35 + h1 * 0.5) * Math.sin(Math.PI * Math.pow(age, 0.6)) * 1.5);
        }
        for (let k = 0; k < BURST; k++) {
          const a = land / (0.8 + hash2(k, 21) * 0.7), h1 = hash2(k, 22), th = k / BURST * TAU, out = 1 - Math.pow(1 - Math.min(1, Math.max(0, a)), 3);
          dust.set(TRAIL + k, 2.25 + Math.cos(th) * out * (1.1 + h1 * 0.5) + out * 0.5, M + 0.85 + Math.sin(a * 2.2) * 0.45 * h1 - out * 0.35, JZ + Math.sin(th) * out * (1.2 + h1 * 0.5), th, h1 * 5, 0, a > 0 && a < 1 ? Math.sin(Math.PI * Math.sqrt(a)) * (1.0 + h1 * 1.1) : 0);
        }
        dust.done();
        for (let k = 0; k < bits; k++) {
          const h1 = hash2(k, 31), h2 = hash2(k, 32), a = (land - 0.15 - h1 * 0.6) / (3.0 + h2), q = Math.min(1, Math.max(0, a)), pop = 1 - Math.pow(1 - q, 4);
          confetti.set(k, (k % 2 ? -4.8 : -2.0) + (h1 - 0.5) * 2.6 * pop, M + 1.4 + pop * (2.5 + h2 * 0.9) - q * q * 3.4, 1.0 + (h2 - 0.4) * 1.9 * pop + Math.sin(a * 14 + k) * 0.1, t * (4 + h1 * 4), k, t * 3 + k, a > 0 && a < 1 ? Math.min(1, a * 14, (1 - a) * 6) : 0);
        }
        confetti.done();
        for (let k = 0; k < 6; k++) {
          const st = seats[(k * 7 + 2) % FANS], a = (u - UP - 0.25 - hash2(k, 51) * 1.2) / 0.14;
          flashes.set(k, st[0], st[1] + 0.52, st[2] + 0.2, 0, 0, 0, a > 0 && a < 1 ? Math.sin(a * Math.PI) * 1.2 : 0);
        }
        flashes.done();

        // the ring flares as he goes through
        const flare = Math.exp(-Math.pow((u - UP - AIR / 2) * 2.6, 2)), fk = 2.0 + Math.sin(t * 13) * 0.4 + Math.sin(t * 7.1) * 0.3 + flare * 1.6;
        fireMat.emissiveIntensity = fk;
        fireLight.intensity = 5 + fk * 2.5;
        for (let k = 0; k < FL; k++) { const th = k / FL * TAU; flames.set(k, Math.cos(th) * 1.14, Math.sin(th) * 1.14, 0, 0, 0, th - HP + (Math.cos(th) > 0 ? 0.35 : -0.35) * Math.cos(th) * Math.cos(th), 0.8 + Math.sin(t * 11 + k * 1.9) * 0.3 + flare * 0.7); }
        flames.done();
        const on = Math.floor(t * (land > 0 && land < 4 ? 7 : 2.5)) % 2;
        bulbs[0].emissiveIntensity = on ? 2.6 : 0.4;
        bulbs[1].emissiveIntensity = on ? 0.4 : 2.6;
        blue.emissiveIntensity = u > UP - 0.7 && land < 1 && Math.floor(t * 6) % 2 ? 3 : 0.3;
      }
    };
  }
