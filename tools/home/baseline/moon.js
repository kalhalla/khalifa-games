  // SHACKLETON — a dark round crater, only its rim in the sun. Elias wakes, hops out towards the ice, his air runs low and
  // he falls; three robots drag him home and keep vigil by the light of their lamps. One loop is 25 seconds.
  function buildMoon() {
    const g = new THREE.Group();
    const T = 0.72;
    const SUIT = 0xe4e7ee, GREY = 0x8a91a5;
    const RO = S - 0.05, RI = 4.75;                  // block radius, crater floor radius
    const h1 = k => fract(Math.sin(k * 91.7) * 43758.5453);
    const mix = (a, b, u) => a + (b - a) * u;

    // the ground is painted with its own shadow: a tongue of low sun lies across the floor, the rest is blue dark
    const LIT = new THREE.Color(0x9da1af), DIM = new THREE.Color(0x323a5a), GOLD = new THREE.Color(0xdccdb2), LIP = new THREE.Color(0xb4b0ad), WALL = new THREE.Color(0x4a5270);
    const inSun = (x, z) => {
      const half = 1.75 - (x + 1) * 0.36 + (noise2(x * 1.9 + 4, z * 1.9) - 0.5) * 0.7;
      return Math.abs(z - 1.55 - x * 0.05) < half;
    };
    const painted = (tri, colour) => {
      const geo = new THREE.BufferGeometry(), cols = new Float32Array(tri.length);
      geo.setAttribute("position", new THREE.Float32BufferAttribute(tri, 3));
      for (let i = 0; i < tri.length; i += 9) {
        const c = colour((tri[i] + tri[i + 3] + tri[i + 6]) / 3, (tri[i + 1] + tri[i + 4] + tri[i + 7]) / 3, (tri[i + 2] + tri[i + 5] + tri[i + 8]) / 3), s = 0.92 + h1(i + 5) * 0.16;
        for (let j = 0; j < 9; j += 3) { cols[i + j] = c.r * s; cols[i + j + 1] = c.g * s; cols[i + j + 2] = c.b * s; }
      }
      geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
      const m = new THREE.Mesh(geo, facetMat);
      m.userData.flat = true;
      g.add(m);
    };
    {
      let y = 0.7;
      for (const [hgt, c] of [[0.4, 0x9aa2b5], [0.5, 0x7d8498], [0.9, 0x666d80], [1.25, 0x4a5062]]) {
        const slab = fMesh(new THREE.CylinderGeometry(RO, RO, hgt, 48), c, 0);
        slab.position.y = y - hgt / 2;
        slab.userData.flat = true;
        g.add(slab);
        y -= hgt;
      }
      const NR = 15, NA = 60, fl = [];
      const P = (i, k) => { const r = 0.01 + (RI + 0.1) * i / NR, a = (k + (i % 2) * 0.5) / NA * Math.PI * 2; return [Math.cos(a) * r, 0.71, Math.sin(a) * r]; };
      for (let i = 0; i < NR; i++) for (let k = 0; k < NA; k++) fl.push(...P(i, k), ...P(i, k + 1), ...P(i + 1, k), ...P(i, k + 1), ...P(i + 1, k + 1), ...P(i + 1, k));
      painted(fl, (x, y2, z) => inSun(x, z) ? LIT : DIM);

      const prof = [[RI, 0], [5.0, 0.16], [5.35, 0.52], [5.8, 1.0], [6.2, 0.9], [RO, 0.5]];
      const SEG = 60, back = a => smooth((1 - Math.sin(a)) / 2 * 1.15);
      const wallH = a => (0.4 + 2.3 * back(a)) * (0.8 + 0.4 * noise2(Math.cos(a) * 4 + 20, Math.sin(a) * 4 + 20) + 0.14 * h1(Math.round(a * 9.55)));
      const pt = (k, j) => { const a = (k % SEG) / SEG * Math.PI * 2, [r, hh] = prof[j]; const y = hh * wallH(a);
        return [Math.cos(a) * r, T + (j === 2 ? mix(0.2, y, 0.35 + 0.9 * noise2(Math.cos(a) * 5 + 40, Math.sin(a) * 5 + 40)) : y), Math.sin(a) * r]; };   // row 2 is the edge of the shadow
      const tri = [], cut = [];
      for (let k = 0; k < SEG; k++) {
        for (let j = 0; j < prof.length - 1; j++) { const a = pt(k, j), b = pt(k + 1, j), c = pt(k, j + 1), d = pt(k + 1, j + 1); tri.push(...a, ...b, ...d, ...a, ...d, ...c); }
        const c = pt(k, prof.length - 1), d = pt(k + 1, prof.length - 1);
        cut.push(c[0], 0.7, c[2], ...c, ...d, c[0], 0.7, c[2], ...d, d[0], 0.7, d[2]);
      }
      painted(tri, (x, y2, z) => {
        const r = Math.hypot(x, z);
        return r > 5.8 ? LIP : r > 5.36 ? GOLD : r < 5.0 && inSun(x, z) ? LIT : WALL;
      });
      painted(cut, () => LIP);
      for (let k = 0; k < 26; k++) {                  // stones along the lip
        const a = h1(k + 200) * 6.283, r = 5.95 + h1(k + 230) * 0.4, rs = 0.07 + h1(k + 260) ** 3 * 0.24, u = (r - 5.8) / 0.4;
        g.add(blob(rs, 0x8d8a8c, Math.cos(a) * r, T + wallH(a) * mix(1, 0.9, u) - 0.02, Math.sin(a) * r, 0.2, 0.4));
      }
    }
    const shade = (x, z, lit1, dim) => inSun(x, z) ? lit1 : dim;
    scatter(g, 90, 9, (x, z) => Math.hypot(x, z) < RI - 0.2 && Math.abs(z - 1.5) > 0.95 ? 0.72 : null, r => pebble(r > 0.5 ? 0x4c5573 : 0x5c6586, r));
    for (const [rx, rz, rs] of [[-3.4, 3.0, 0.34], [-0.3, 4.3, 0.42], [4.2, -1.2, 0.5], [1.4, 3.7, 0.3], [-4.4, -0.4, 0.32], [0.1, -1.2, 0.22], [2.7, 3.0, 0.24], [-0.3, -3.9, 0.45]]) {
      const rock = blob(rs, shade(rx, rz, 0x8d93a6, 0x47506e), rx, T - 0.06 + rs * 0.4, rz, 0.22, 0.4);
      rock.rotation.set(rx, rz, rs);
      g.add(rock);
    }
    for (const [cx, cz, cr] of [[0.2, 0.1, 0.36], [-1.4, -0.9, 0.5], [1.5, -0.8, 0.28], [0.5, 3.1, 0.3]]) {
      const r2 = fMesh(new THREE.TorusGeometry(cr, cr * 0.24, 4, 12), shade(cx, cz, 0xb4b8c4, 0x56607f), 0.14);
      r2.rotation.x = Math.PI / 2;
      r2.position.set(cx, T, cz);
      g.add(r2, cyl(cr * 0.85, cr * 0.85, 0.03, 12, 0x2a3049, cx, T + 0.02, cz, 0.08));
    }

    // the ice pocket: crystals in the dark, the only blue light in the crater
    const ICE = [3.55, 0.9];
    const iceMat = new THREE.MeshStandardMaterial({ color: 0xa8dcff, emissive: 0x2f9fe8, emissiveIntensity: 0.8, roughness: 0.25, flatShading: true });
    const shard = new THREE.CylinderGeometry(0.05, 0.17, 1, 5); shard.translate(0, 0.42, 0);
    const shards = flock(shard, 10, iceMat);
    [[0, 0, 1.25, 0.05, -0.1], [0.3, 0.15, 0.85, 0.2, -0.4], [-0.28, 0.12, 0.8, 0.1, 0.4], [0.1, -0.34, 0.95, -0.3, -0.1], [-0.35, -0.28, 0.55, -0.3, 0.5], [0.5, -0.2, 0.6, -0.1, -0.6], [0.05, 0.42, 0.5, 0.5, 0], [-0.75, 0.35, 0.34, 0.2, 0.3], [0.75, 0.5, 0.36, 0.3, -0.3], [-0.6, -0.75, 0.32, -0.3, 0.2]]
      .forEach(([x, z, s, rx, rz], i) => shards.set(i, ICE[0] + x, T - 0.02, ICE[1] + z, rx, i * 1.3, rz, s));
    shards.done();
    shards.mesh.userData.noShadow = true;
    const iceLight = glow(0x4fb8ff, 9, 5, 2);
    iceLight.position.set(ICE[0] - 0.3, T + 0.9, ICE[1] + 0.4);
    g.add(shards.mesh, iceLight);
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28 + 0.4; if (Math.cos(a) > -0.75) g.add(blob(0.2 + h1(k) * 0.12, 0x4d6288, ICE[0] + Math.cos(a) * 1.0, T + 0.05, ICE[1] + Math.sin(a) * 1.0, 0.2, 0.4)); }

    // the wreck, on its side at the foot of the wall, its airlock still lit
    const wreck = grp(1.75, T + 0.55, -2.75, 0.2);
    const hull = cyl(0.95, 0.95, 3.4, 12, 0xb7bccb, 0, 0, 0, 0.12); hull.rotation.z = Math.PI / 2;
    const nose = fMesh(new THREE.ConeGeometry(0.95, 1.2, 12), 0xa6acbd, 0.12); nose.rotation.z = -Math.PI / 2; nose.position.x = 2.3;
    wreck.add(hull, nose);
    for (const x of [-1.2, 0.1, 1.4]) { const r = cyl(0.975, 0.975, 0.1, 12, 0x2c3350, x, 0, 0, 0.05); r.rotation.z = Math.PI / 2; wreck.add(r); }
    for (let k = 0; k < 12; k++) {                    // torn plates round the broken end
      const a = k / 12 * 6.283, p = box(0.3 + h1(k) * 0.7, 0.05, 0.42, k % 3 ? 0x8d94a8 : 0x6d3f38, 0, 0.93, 0, 0.1), arm = grp(-1.8 - h1(k + 9) * 0.1, 0, 0);
      arm.rotation.x = a; p.rotation.z = -0.25 + h1(k + 30) * 0.5; arm.add(p); wreck.add(arm);
    }
    const dark = cyl(0.9, 0.9, 0.05, 12, 0x12162a, -1.72, 0, 0, 0); dark.rotation.z = Math.PI / 2;
    wreck.add(dark, box(0.62, 0.8, 0.12, 0x2c3350, -0.55, -0.1, 0.92));
    wreck.add(lit(new THREE.BoxGeometry(0.4, 0.56, 0.05), emis(0xffc98a, 1.1), -0.55, -0.12, 0.98));
    const name = sign("KHAL", 0.95, 0.34, "#8e94a6", "#20263f"); name.position.set(0.75, 0.32, 0.92); name.rotation.x = -0.34; wreck.add(name);
    wreck.rotation.z = -0.07;
    g.add(wreck);

    // the way home: the flyer they are putting back together, gold foil on four legs
    const LD = [-2.0, -2.35];
    const lander = grp(LD[0], T, LD[1], 0.4);
    const ladder = box(0.26, 1.0, 0.04, GREY, 0, 0.5, 1.0); ladder.rotation.x = -0.32;
    lander.add(cyl(0.75, 0.75, 0.55, 8, 0xd9a23c, 0, 1.0, 0, 0.22), cyl(0.5, 0.62, 0.7, 8, 0xd7dded, 0, 1.62, 0, 0.1), box(0.36, 0.36, 0.3, 0xa9b1c6, 0, 1.6, 0.56),
      cyl(0.18, 0.34, 0.36, 8, 0x4a4f5e, 0, 0.56, 0), cyl(0.02, 0.02, 0.8, 4, GREY, 0.3, 2.35, -0.1), ladder, cyl(0.22, 0.05, 0.1, 8, 0xd7dded, -0.2, 2.1, 0));
    lander.add(lit(new THREE.BoxGeometry(0.2, 0.2, 0.03), emis(0xffe3b0, 1.4), 0, 1.62, 0.72));
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + Math.PI / 4, leg = box(0.07, 1.25, 0.07, 0xbdbab3, Math.cos(a) * 0.95, 0.6, Math.sin(a) * 0.95);
      leg.rotation.set(-Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5);
      lander.add(leg, cyl(0.2, 0.24, 0.07, 8, 0xc9993c, Math.cos(a) * 1.25, 0.04, Math.sin(a) * 1.25));
    }
    g.add(lander);

    // the air station he is brought home to: tanks, a gauge and a lamp; a solar wing and a dish behind
    const O2 = [-3.75, 0.25];
    const st = grp(O2[0], T, O2[1], 0.5);
    st.add(box(1.0, 0.14, 0.6, 0x4a5270, 0, 0.07, 0), cyl(0.17, 0.17, 0.8, 8, 0xe4e7ee, -0.28, 0.54, 0), cyl(0.17, 0.17, 0.8, 8, 0xe4e7ee, 0.08, 0.54, 0), cyl(0.18, 0.18, 0.1, 8, 0x3f8fd0, -0.28, 0.7, 0), cyl(0.18, 0.18, 0.1, 8, 0x3f8fd0, 0.08, 0.7, 0),
      cyl(0.03, 0.03, 1.5, 5, GREY, 0.4, 0.8, 0));
    const airMat = emis(0x59ff9a, 1);
    st.add(lit(new THREE.SphereGeometry(0.1, 8, 6), airMat, 0.4, 1.62, 0));
    g.add(st);
    const pv = box(1.3, 0.05, 0.7, 0x25397c, -3.55, T + 0.95, -1.2, 0.08); pv.rotation.set(0.6, 0.6, 0);
    g.add(pv, cyl(0.035, 0.05, 0.9, 5, GREY, -3.55, T + 0.45, -1.2));

    // what M-08 made out of scrap: four small figures, hand in hand
    [[0, 0.44, 0xe4e7ee], [0.26, 0.24, 0xe2b13c], [-0.26, 0.26, 0xc9483c], [0.5, 0.22, 0x4a78c8]].forEach(([x, hh, c], i) => {
      const fig = grp(-1.35 + x, T, 3.75 + i * 0.03, 0.2);
      fig.add(box(0.12, hh, 0.1, 0x7d8498, 0, hh / 2, 0), box(0.14, 0.12, 0.12, c, 0, hh + 0.05, 0));
      g.add(fig);
    });
    g.add(box(1.05, 0.07, 0.4, 0x5c6586, -1.23, T + 0.02, 3.78));

    // ---- Elias: hips, two-part legs, arms that reach. A pose is ten numbers; the acting is blending between poses.
    const el = dyn(new THREE.Group()), torso = dyn(new THREE.Group());
    {
      const helmet = fMesh(new THREE.IcosahedronGeometry(0.29, 1), SUIT, 0.1); helmet.position.set(0, 0.78, 0.02);
      const ring = cyl(0.19, 0.21, 0.07, 8, 0x5b6276, 0, 0.55, 0);
      torso.add(box(0.44, 0.5, 0.32, SUIT, 0, 0.28, 0), helmet, ring, box(0.42, 0.46, 0.22, 0x8f97ab, 0, 0.36, -0.26), box(0.2, 0.05, 0.12, 0xd94f3d, 0, 0.61, -0.26), box(0.2, 0.12, 0.05, 0x5b6276, 0, 0.32, 0.18), box(0.46, 0.08, 0.34, 0x5b6276, 0, 0.04, 0));
      bake(torso);
    }
    const visorMat = emis(0xff2020, 1.6);
    const visor = lit(new THREE.SphereGeometry(0.245, 10, 7), visorMat, 0, 0.76, 0.14); visor.scale.set(1, 0.74, 0.92);
    torso.add(visor);
    const limb = (w, h, c, foot) => { const o = new THREE.Group(); o.add(box(w, h, w, SUIT, 0, -h / 2, 0), foot ? box(w * 1.15, 0.12, w * 1.6, c, 0, -h + 0.03, w * 0.25) : box(w * 1.12, 0.09, w * 1.12, c, 0, -h + 0.03, 0)); return fuse(o); };
    const legs = [-1, 1].map(s => { const th = limb(0.17, 0.32, 0x8f97ab), sh = limb(0.155, 0.32, 0x5b6276, true); sh.position.y = -0.3; th.add(sh); th.userData.sh = sh; th.userData.s = s; el.add(th); return th; });
    const arms = [-1, 1].map(s => { const a = limb(0.135, 0.52, 0x5b6276); a.position.set(s * 0.29, 0.47, 0); a.userData.s = s; torso.add(a); return a; });
    el.add(torso);
    const BIG = 1.28;
    el.scale.setScalar(BIG);
    g.add(el);
    const redLight = glow(0xff2020, 8, 5, 2);
    g.add(redLight);
    //             hipY  hipZ  pitch  thL    thR    knL   knR   armL   armR  splay
    const LIE   = [0.17, 0.6, 1.52, 1.5, 1.62, 0.0, 0.12, -2.75, -1.05, 0.13];
    const PUSH  = [0.3, 0.5, 1.15, 0.7, 1.1, 0.8, 0.5, -1.35, -1.35, 0.1];
    const KNEEL = [0.42, 0.32, 0.32, 0.05, -1.3, 1.45, 1.35, -0.5, -0.9, 0.05];
    const STAND = [0.62, 0, 0.04, 0, 0, 0, 0, -0.12, -0.12, 0.05];
    const CROUCH = [0.5, 0, 0.36, -0.62, -0.52, 1.15, 1.05, 0.55, 0.55, 0.05];
    const FLY   = [0.62, 0, 0.14, -0.6, 0.5, 0.55, 0.75, -0.95, -0.7, 0.12];
    const LOOK  = [0.55, -0.02, 0.5, -0.45, -0.4, 0.85, 0.8, -1.3, -0.35, 0.05];
    const REEL  = [0.58, 0, -0.1, -0.25, 0.1, 0.5, 0.35, -1.9, -2.2, 0.08];
    const pose = STAND.slice(), blend = (a, b, u) => { for (let i = 0; i < 10; i++) pose[i] = mix(a[i], b[i], u); };

    // the three robots: L-07 yellow with a gripper, M-08 red with two claws, P-03 blue with a drill
    const bots = [[0xeab53a, 0], [0xd24a3c, 1], [0x4a7fd6, 2]].map(([c, kind]) => {
      const b = dyn(new THREE.Group()), body = new THREE.Group(), head = dyn(new THREE.Group());
      body.add(box(0.44, 0.24, 0.56, c, 0, 0.32, 0), box(0.3, 0.12, 0.3, 0x3a4052, 0, 0.48, -0.06));
      for (const wx of [-0.27, 0.27]) for (const wz of [-0.2, 0.2]) { const w = cyl(0.15, 0.15, 0.11, 8, 0x23263a, wx, 0.15, wz, 0.1); w.rotation.z = Math.PI / 2; body.add(w); }
      if (kind === 2) { const d = fMesh(new THREE.ConeGeometry(0.1, 0.4, 6), 0xcfd4e0, 0.2); d.rotation.x = Math.PI / 2; d.position.set(0, 0.28, 0.48); body.add(d); }
      head.add(cyl(0.035, 0.045, 0.22, 5, GREY, 0, 0.08, 0), box(0.3, 0.2, 0.22, c, 0, 0.26, 0.02), box(0.24, 0.15, 0.03, 0x15182a, 0, 0.26, 0.14));
      if (kind === 0) head.add(cyl(0.012, 0.012, 0.3, 4, GREY, 0.1, 0.48, 0));
      head.position.set(0, 0.5, -0.05);
      b.add(fuse(body), fuse(head));
      b.userData.head = head;
      if (kind < 2) { const claw = new THREE.Group(); for (const s of kind ? [-1, 1] : [0]) claw.add(box(0.06, 0.06, 0.42, GREY, s * 0.26, 0, 0.2), box(0.05, 0.12, 0.14, 0x3a4052, s * 0.26 - 0.05, 0, 0.46), box(0.05, 0.12, 0.14, 0x3a4052, s * 0.26 + 0.05, 0, 0.46)); claw.position.set(0, 0.36, 0.1); b.add(fuse(claw)); b.userData.claw = claw; }
      g.add(b);
      return b;
    });
    const eyes = flock(new THREE.SphereGeometry(0.065, 6, 5), 3, emis(0xd9ffe6, 2.6)); eyes.mesh.userData.noShadow = true;
    // lamplight on the ground: a fan for each headlamp, bright at the lamp and gone at the end
    const fan = new THREE.BufferGeometry(), fp = [], fc = [];
    for (let k = 0; k < 8; k++) for (let j = 0; j < 4; j++) {
      const at = (i, d) => { const a = (i / 8 - 0.5) * 0.95, r = 0.3 + d / 4 * 2.1, b = (1 - d / 4) ** 1.5 * (1 - (i / 4 - 1) ** 2); fp.push(Math.sin(a) * r, 0, Math.cos(a) * r); fc.push(b, b * 0.93, b * 0.75); };
      at(k, j); at(k, j + 1); at(k + 1, j + 1); at(k, j); at(k + 1, j + 1); at(k + 1, j);
    }
    fan.setAttribute("position", new THREE.Float32BufferAttribute(fp, 3)); fan.setAttribute("color", new THREE.Float32BufferAttribute(fc, 3));
    const beams = flock(fan, 4, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); beams.mesh.userData.noShadow = true;
    const PRINTS = 10, prints = flock(fMesh(new THREE.BoxGeometry(0.16, 0.02, 0.3), 0x4a5270, 0.1).geometry, PRINTS); prints.mesh.userData.noShadow = true;
    const GRAINS = 14, grains = flock(fMesh(new THREE.IcosahedronGeometry(0.058, 0), 0xd4d7e2, 0.2).geometry, GRAINS); grains.mesh.userData.noShadow = true;
    g.add(eyes.mesh, beams.mesh, prints.mesh, grains.mesh);

    // ---- the story
    const L = 25, Z = 1.5, X0 = -1.9, X1 = 2.2, HOPS = 4, HOP = 1.6, H0 = 6, STEP = (X1 - X0) / HOPS, DOWN = 17.2;
    const seg = (t, a, b) => smooth((t - a) / (b - a));
    const dragged = t => { const u = Math.min(1, Math.max(0, (t - 18.6) / 5)) * 4, k = Math.min(3, Math.floor(u)); return (k + smooth((u - k) * 1.35)) / 4; };   // four heaves
    // each robot: [time, x, z]; the drag is added on top. Then: how far it looks where it is going, not at him
    const TRACK = [
      [[0, -4.25, 1.55], [6.6, -4.25, 1.55], [12.6, 0.3, 0.62], [15.4, 0.3, 0.62], [17.6, -0.15, 1.52], [L, -0.15, 1.52]],
      [[0, -2.75, 0.5], [5.4, -2.75, 0.5], [11.6, 1.2, 0.3], [15.7, 1.2, 0.3], [17.9, 1.35, 0.5], [L, 1.35, 0.5]],
      [[0, -1.75, 2.55], [7.4, -1.75, 2.55], [13.4, 0.9, 2.75], [15.9, 0.9, 2.75], [18.1, 2.35, 2.55], [L, 2.35, 2.55]]
    ];
    const at = [0, 0];
    const where = (k, t) => {
      const tr = TRACK[k]; let i = 0; while (i < tr.length - 2 && t > tr[i + 1][0]) i++;
      const u = seg(t, tr[i][0], tr[i + 1][0]);
      at[0] = mix(tr[i][1], tr[i + 1][1], u) + (t > 18 ? (X0 - X1) * dragged(t - k * 0.12) : 0); at[1] = mix(tr[i][2], tr[i + 1][2], u);
      return at;
    };
    const RED = new THREE.Color(0xff2020), WARM = new THREE.Color(0xffc870);

    return {
      group: g,
      animate(time) {
        const t = ((time % L) + L) % L;
        // --- Elias
        let x = X0, y = 0, ry = -Math.PI / 2, sway = 0;
        if (t < 2.6) blend(LIE, LIE, 0);
        else if (t < 3.5) blend(LIE, PUSH, seg(t, 2.6, 3.4));
        else if (t < 4.4) blend(PUSH, KNEEL, seg(t, 3.5, 4.3));
        else if (t < 5.4) blend(KNEEL, STAND, seg(t, 4.45, 5.4));
        else if (t < H0) blend(STAND, STAND, 0);
        else if (t < H0 + HOPS * HOP) {
          const k = Math.floor((t - H0) / HOP), u = (t - H0) / HOP - k;      // crouch, a long flat arc, a soft landing
          const fly = Math.min(1, Math.max(0, (u - 0.16) / 0.72));
          x = X0 + (k + fly) * STEP; y = 4 * fly * (1 - fly) * 0.42;
          if (u < 0.12) blend(k ? CROUCH : STAND, CROUCH, u / 0.12);
          else if (u < 0.42) blend(CROUCH, FLY, seg(u, 0.12, 0.42));
          else if (u < 0.8) blend(FLY, STAND, seg(u, 0.5, 0.8));
          else blend(STAND, k === HOPS - 1 ? CROUCH : CROUCH, seg(u, 0.84, 1));
          if (k % 2) { let s = pose[3]; pose[3] = pose[4]; pose[4] = s; s = pose[5]; pose[5] = pose[6]; pose[6] = s; }
        } else {
          x = X1;
          if (t < 12.9) blend(CROUCH, STAND, seg(t, 12.4, 12.9));
          else if (t < 13.9) blend(STAND, LOOK, seg(t, 12.9, 13.5));
          else if (t < 14.7) blend(LOOK, STAND, seg(t, 13.9, 14.4));
          else if (t < 15.3) blend(STAND, REEL, seg(t, 14.7, 15.3));
          else if (t < 16.1) blend(REEL, KNEEL, seg(t, 15.35, 16.1));
          else blend(KNEEL, LIE, Math.min(1, Math.max(0, (t - 16.2) / (DOWN - 16.2))) ** 1.8);
          sway = t < 16 ? Math.sin((t - 14.2) * 5) * 0.12 * seg(t, 14.2, 14.7) * (1 - seg(t, 15.2, 16)) : 0;
          if (t > 18) x = X1 + (X0 - X1) * dragged(t);
        }
        const turn = seg(t, 5.2, 6) - seg(t, 13.8, 14.8);                     // he turns through facing us, both ways
        ry += turn * Math.PI;
        el.position.set(x, T + y, Z); el.rotation.set(0, ry, sway);
        torso.position.set(0, pose[0], pose[1]); torso.rotation.x = pose[2] + (t < 2.6 ? Math.sin(time * 1.6) * 0.012 : 0);
        legs.forEach((l, i) => { l.position.set(l.userData.s * 0.11, pose[0], pose[1]); l.rotation.x = pose[3 + i]; l.rotation.z = l.userData.s * pose[9]; l.userData.sh.rotation.x = pose[5 + i]; });
        arms.forEach((a, i) => { a.rotation.x = pose[7 + i]; a.rotation.z = a.userData.s * (0.12 + pose[9]); });
        // his air: red under the visor when it is nearly gone, warm once the station has filled him up
        const air = seg(t, 1.6, 2.8) * (1 - seg(t, 13.2, 14.2)), beat = 0.55 + 0.45 * Math.sin(time * (t > 13 && t < 17 ? 9 : 3));
        visorMat.emissive.copy(RED).lerp(WARM, air); visorMat.emissiveIntensity = mix(1.1 + beat * 1.9, 1.1, air);
        const fx = Math.sin(ry), hx = x + fx * (pose[1] + Math.sin(pose[2]) * 0.8 + 0.2) * BIG;
        redLight.position.set(hx, T + 0.45 + Math.cos(pose[2]) * 0.8 + y, Z + 0.3);
        redLight.intensity = (1 - air) * (3 + beat * 5.5);
        airMat.emissiveIntensity = t < 5 ? 0.6 + 2.4 * seg(t, 0.4, 1.4) * (0.7 + 0.3 * Math.sin(time * 6)) : 0.6;

        // --- the robots: they look at him, jump when he falls, and hurry
        bots.forEach((b, k) => {
          where(k, t - 0.08); const ax = at[0], az = at[1]; where(k, t + 0.08);
          const vx = (at[0] - ax) / 0.16, vz = (at[1] - az) / 0.16, sp = Math.hypot(vx, vz), bx = (ax + at[0]) / 2, bz = (az + at[1]) / 2;
          const toHim = Math.atan2(mix(x, hx, 0.7) - bx, Z - bz), going = Math.atan2(vx, vz), w = t < 17 ? smooth(sp * 1.6) : 0;
          let d = going - toHim; d -= Math.round(d / 6.2832) * 6.2832;
          const joy = t - 4.6 - k * 0.22, fright = t - 15.5 - k * 0.12, j = joy > 0 && joy < 1 ? joy : fright > 0 && fright < 0.9 ? fright / 0.9 : 0;
          b.position.set(bx, T + 4 * j * (1 - j) * 0.3, bz);
          b.rotation.y = toHim + d * w;
          b.rotation.x = Math.sin(time * 11 + k) * 0.02 * Math.min(1, sp);
          const hd = b.userData.head; hd.rotation.x = 0.16 + 0.1 * Math.sin(time * 0.9 + k * 2) - (air > 0.5 ? 0.25 : 0); hd.rotation.z = 0.2 * Math.sin(time * 0.55 + k * 2.4);
          if (b.userData.claw) b.userData.claw.rotation.x = k === 1 && joy > 0 && joy < 1.6 ? -1.1 * Math.sin(joy / 1.6 * Math.PI) : 0.1 * Math.sin(time * 1.1 + k);
          const c = Math.cos(b.rotation.y), s = Math.sin(b.rotation.y);
          eyes.set(k, bx + s * 0.13, b.position.y + 0.77, bz + c * 0.13);
          beams.set(k, bx, T + 0.03 + k * 0.004, bz, 0, b.rotation.y, 0, 1);
        });
        beams.set(3, x, T + 0.045, Z, 0, ry, 0, Math.max(0, 1 - Math.max(0, pose[2] - 0.5) * 2) * air * 1.05);
        eyes.done(); beams.done();

        // --- footprints come down with his boots and are swept away as he is dragged back over them
        for (let i = 0; i < PRINTS; i++) {
          const k = i >> 1, px = X0 + k * STEP, down = k === 0 ? 5.4 : H0 + (k - 1) * HOP + 0.88 * HOP;
          prints.set(i, px + (i % 2 ? 0.1 : -0.1), T + 0.012, Z + (i % 2 ? 0.15 : -0.15), 0, Math.PI / 2, 0, t > down && !(t > 18.6 && x < px + 0.15) ? 1 : 0);
        }
        prints.done();
        // --- dust under boots and body: thrown once, flies a clean arc, lands. No air to hang in.
        let from = -9, big = 0;
        for (let k = 1; k <= HOPS; k++) { const d = H0 + (k - 1) * HOP + 0.88 * HOP; if (t > d) { from = d; } }
        if (t > DOWN - 0.12) { from = DOWN - 0.12; big = 1; }
        const du = t - from;
        for (let i = 0; i < GRAINS; i++) {
          const a = h1(i) * 6.283, v = 0.35 + h1(i + 40) * 0.6, up = 0.55 + h1(i + 80) * 0.6, yy = up * du - 0.72 * du * du;
          const ox = big ? X1 - 0.3 - h1(i + 7) * 1.6 : X0 + Math.round((x - X0) / STEP) * STEP;
          grains.set(i, ox + Math.cos(a) * v * du, T + 0.03 + yy, Z + Math.sin(a) * v * du, a, a, 0, yy >= 0 && du < 2 ? 1 : 0);
        }
        grains.done();
        iceMat.emissiveIntensity = 0.75 + Math.sin(time * 1.1) * 0.2;
        iceLight.intensity = 5.5 + Math.sin(time * 1.1) * 1.5;
      }
    };
  }
