  // MOONFLYER — Peary Station at the lunar north pole, where the sun never quite sets: tall solar sails, a hangar, a tower, people.
  // The flatbed flyer hops a crate from the home pad to the far pad; a truck takes it in; the flyer comes back for the next. 26 seconds.
  function buildFlyer() {
    const REG = 0xa9aebd, GREY = 0x8a91a5, WHITE = 0xf0f2f7, VIOLET = 0x7f8dff, ORANGE = 0xee7f2e, DARK = 0x33384a, T = 0.72;
    const g = new THREE.Group();
    const h1 = k => fract(Math.sin(k * 91.7) * 43758.5453), mix = (a, b, u) => a + (b - a) * u, clamp = u => Math.min(1, Math.max(0, u));
    const A = [-2.0, 2.0], B = [2.75, 1.15], DP = [4.75, -3.3], HG = [-3.7, -3.1];
    g.add(blockBase([[0.4, 0x9399aa], [0.55, 0x737a8e], [0.9, 0x585d70], [1.2, 0x3c3f4d]], false));
    const near = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - ax - dx * u, z - az - dz * u); };
    const lane = (x, z) => Math.min(near(x, z, HG[0], -1.6, -3.7, 1.0) - 0.15, near(x, z, 4.95, DP[1] + 1, 4.95, 1.2), near(x, z, A[0], A[1], B[0], B[1]) + 0.25, near(x, z, 0.2, -2, 0.2, 1.4) + 0.2);
    // low at the front, a line of sunlit hills at the back
    const hill = (x, z) => rise(x, z, 5.7, 0.45, 7) + (z < -4.6 ? smooth((-z - 4.6) / 1.6) * (0.35 + 1.75 * noise2(x * 0.62 + 3, 5.5)) : 0);
    landTop(g, { nx: 36, nz: 36, h: hill, colour: (hh, x, z) => hh > 0.5 ? 0xd9d6d0 : lane(x, z) < 0.42 ? 0x868c9d : noise2(x * 0.8 + 11, z * 0.8) > 0.68 ? 0xb8bcc9 : REG, wall: 0x9399aa });
    scatter(g, 60, 21, (x, z) => lane(x, z) > 0.8 && Math.max(Math.abs(x), Math.abs(z)) < 5.6 && Math.hypot(x - A[0], z - A[1]) > 1.7 && Math.hypot(x - B[0], z - B[1]) > 1.7 ? 0.72 : null, r => pebble(r > 0.5 ? 0x7f8598 : 0x9298a9, r));
    for (const [cx, cz, cr] of [[-5.2, 4.7, 0.5], [5.3, 4.6, 0.4], [0.7, -0.6, 0.26], [-5.6, 2.4, 0.24]]) {
      const ring = fMesh(new THREE.TorusGeometry(cr, cr * 0.26, 4, 12), 0xb9bdca, 0.14); ring.rotation.x = Math.PI / 2; ring.position.set(cx, 0.72, cz);
      g.add(ring, cyl(cr * 0.85, cr * 0.85, 0.03, 12, 0x767c8f, cx, 0.74, cz, 0.08));
    }

    // the hangar: a ribbed half-barrel, open to us, warm inside
    const hg = grp(HG[0], T, HG[1], 0.12);
    const barrel = k => { const c = new THREE.CylinderGeometry(1.6, 1.6, 2.9, 14, 1, true, -Math.PI / 2, Math.PI); c.rotateX(-Math.PI / 2); c.scale(k, Math.abs(k), 1); return c; };
    hg.add(fMesh(barrel(1), WHITE, 0.08), fMesh(barrel(-0.95), 0xb9a68c, 0.1));
    for (const z of [-1.45, -0.5, 0.48, 1.45]) { const rib = fMesh(new THREE.TorusGeometry(1.6, z > 1 ? 0.12 : 0.07, 4, 14, Math.PI), z > 1 ? VIOLET : 0xc3c9d6, 0.06); rib.position.z = z; hg.add(rib); }
    const backWall = cyl(1.6, 1.6, 0.08, 14, 0xa99a86, 0, 0, -1.43); backWall.rotation.x = Math.PI / 2; hg.add(backWall, box(3.1, 0.05, 3.3, 0x4a4f5e, 0, 0.02, 0.1));
    hg.add(box(0.55, 0.42, 0.5, ORANGE, 0.95, 0.26, -0.4), box(0.55, 0.42, 0.5, ORANGE, 0.95, 0.26, -1.0), box(0.5, 0.42, 0.5, VIOLET, 0.92, 0.7, -0.7), cyl(0.2, 0.2, 0.9, 7, WHITE, -1.1, 0.48, -0.9));
    hg.add(lit(new THREE.BoxGeometry(1.7, 0.06, 0.3), emis(0xffdca0, 2.2), 0, 1.36, 0.5));
    const sg = sign("PEARY", 1.5, 0.36, "#1a1d3a", "#aeb8ff"); sg.position.set(0, 1.98, 1.42); hg.add(sg, box(1.6, 0.44, 0.06, DARK, 0, 1.98, 1.37));
    const warm = glow(0xffc070, 9, 5, 2); warm.position.set(0, 1.0, 1.0); hg.add(warm);
    g.add(hg);

    // the control tower, centre back, with its radar turning
    const TW = [0.35, -3.6];
    g.add(cyl(0.34, 0.5, 2.7, 8, WHITE, TW[0], T + 1.35, TW[1]), cyl(0.36, 0.36, 0.14, 8, VIOLET, TW[0], T + 2.1, TW[1]), cyl(0.85, 0.5, 0.35, 8, 0xc3c9d6, TW[0], T + 2.8, TW[1]), cyl(0.95, 0.88, 0.14, 8, WHITE, TW[0], T + 3.52, TW[1]), box(1.5, 0.6, 1.1, WHITE, TW[0] + 0.25, T + 0.3, TW[1] + 0.25), box(1.54, 0.09, 1.14, VIOLET, TW[0] + 0.25, T + 0.62, TW[1] + 0.25), cyl(0.02, 0.03, 1.1, 4, GREY, TW[0] - 0.4, T + 4.1, TW[1]));
    g.add(lit(new THREE.CylinderGeometry(0.86, 0.8, 0.48, 8), emis(0xffdf9e, 1.15), TW[0], T + 3.21, TW[1]));
    const radar = new THREE.Group(); radar.add(box(0.95, 0.3, 0.07, ORANGE, 0, 0.35, 0.05), cyl(0.05, 0.07, 0.3, 6, GREY, 0, 0.12, 0)); radar.position.set(TW[0] + 0.1, T + 3.58, TW[1]); g.add(fuse(radar));

    // the solar sails: tall, thin, on edge to the horizon, all turning together after the sun
    const SAILS = [[-6.0, -5.7, 1], [2.35, -5.7, 1.05], [6.0, -5.6, 0.9], [-1.55, -5.9, 0.85]];
    const sail = new THREE.Group(); sail.add(box(1.25, 3.0, 0.05, 0x2a3f9a, 0, 1.5, 0, 0.1), box(0.1, 3.2, 0.12, 0xe8b85a, 0, 1.5, 0));
    for (const y of [0, 1.0, 2.0, 3.0]) sail.add(box(1.34, 0.06, 0.09, 0xe8b85a, 0, y, 0));
    const sails = flock(bake(sail).children[0].geometry, SAILS.length); g.add(sails.mesh);
    SAILS.forEach(([x, z, s]) => g.add(cyl(0.06, 0.1, 1.5, 6, GREY, x, T + hill(x, z) + 0.55, z)));

    // the depot where the truck lives, back right, and two tanks; a round house on the left with lit windows
    const dp = grp(DP[0], T, DP[1]);
    dp.add(box(0.16, 1.15, 1.9, WHITE, -0.75, 0.58, 0), box(0.16, 1.15, 1.9, WHITE, 0.75, 0.58, 0), box(1.7, 0.16, 2.0, WHITE, 0, 1.2, 0), box(1.7, 0.1, 0.08, VIOLET, 0, 1.2, 1.03), box(1.4, 1.1, 0.1, DARK, 0, 0.55, -0.9), box(1.4, 0.04, 1.9, 0x4a4f5e, 0, 0.02, 0), box(0.5, 0.25, 0.5, GREY, -0.3, 1.4, -0.3), cyl(0.2, 0.2, 0.2, 7, GREY, 0.4, 1.36, 0.2));
    g.add(dp);
    for (const [x, z] of [[2.55, -3.7], [3.3, -4.1]]) g.add(cyl(0.38, 0.38, 1.2, 10, WHITE, x, T + 0.62, z, 0.06), cyl(0.14, 0.38, 0.16, 10, WHITE, x, T + 1.3, z), cyl(0.395, 0.395, 0.12, 10, VIOLET, x, T + 0.85, z, 0.04));
    g.add(box(0.5, 0.4, 0.5, ORANGE, 3.55, T + 0.2, -2.55), box(0.5, 0.4, 0.5, WHITE, 3.52, T + 0.6, -2.55), box(0.5, 0.4, 0.5, VIOLET, 3.0, T + 0.2, -2.45));
    const dome = fMesh(new THREE.IcosahedronGeometry(1.0, 2), WHITE, 0.1); dome.position.set(-5.4, T - 0.12, 0.35); g.add(dome, cyl(1.04, 1.08, 0.16, 14, VIOLET, -5.4, T + 0.06, 0.35), cyl(0.3, 0.3, 0.7, 8, WHITE, -4.75, T + 0.28, 1.15));
    const panes = flock(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 8), 3, emis(0xffdf9e, 1.4)); panes.mesh.userData.noShadow = true;
    { const o = new THREE.Object3D(); o.rotation.order = "YXZ"; [0.35, 1.0, 1.75].forEach((a, i) => { const e = 0.42; o.position.set(-5.4 + Math.sin(a) * Math.cos(e) * 0.985, T - 0.12 + Math.sin(e) * 0.985, 0.35 + Math.cos(a) * Math.cos(e) * 0.985); o.rotation.set(Math.PI / 2 - e, a, 0); o.updateMatrix(); panes.mesh.setMatrixAt(i, o.matrix); }); }
    g.add(panes.mesh);

    // two pads: amber at home, green away; their lamps run round while the flyer is on its way in
    const pad = ([x, z], c) => {
      const p = cyl(1.5, 1.58, 0.1, 20, 0x3a3f50, x, T + 0.03, z, 0.05), r = fMesh(new THREE.TorusGeometry(1.2, 0.055, 3, 28), c, 0.05); p.userData.flat = r.userData.flat = true; r.rotation.x = Math.PI / 2; r.position.set(x, T + 0.085, z);
      g.add(p, r); for (const k of [0, 1]) g.add(box(k ? 0.1 : 0.9, 0.02, k ? 0.9 : 0.1, c, x, T + 0.09, z, 0.04));
      const m = flock(new THREE.SphereGeometry(0.075, 6, 5), 10, new THREE.MeshBasicMaterial({ color: c })); m.mesh.userData.noShadow = true; g.add(m.mesh); return m;
    };
    const padL = [pad(A, 0xffc02e), pad(B, 0x3fe07a)];
    // markers down the lanes
    for (const [x, z] of [[-4.45, -0.9], [-2.95, -0.9], [-4.45, 0.2], [4.3, -1.6], [5.6, -1.6], [4.3, -0.6], [5.6, -0.6], [5.6, 0.4], [-0.5, -1.4], [0.95, -1.4]]) g.add(cyl(0.05, 0.07, 0.2, 5, ORANGE, x, T + 0.1, z), cyl(0.055, 0.055, 0.05, 5, WHITE, x, T + 0.16, z));

    // ---- the flyer: an open flat bed, a glass cabin at the nose (+x), four jets, four sprung legs
    const SZ = 1.38, fly = dyn(new THREE.Group()), body = new THREE.Group(), legs = new THREE.Group();
    body.add(box(1.75, 0.1, 0.92, WHITE, 0, 0.42, 0, 0.05), box(1.8, 0.06, 0.08, VIOLET, 0, 0.42, 0.48, 0.02), box(1.8, 0.06, 0.08, VIOLET, 0, 0.42, -0.48, 0.02), box(0.52, 0.2, 0.78, WHITE, 0.66, 0.56, 0, 0.06), box(0.44, 0.28, 0.7, 0x5fc9ea, 0.68, 0.78, 0, 0.16), box(0.5, 0.06, 0.8, WHITE, 0.62, 0.95, 0, 0.04),
      box(0.05, 0.55, 0.05, GREY, 0.32, 0.72, 0.36), box(0.05, 0.55, 0.05, GREY, 0.32, 0.72, -0.36), cyl(0.012, 0.012, 0.4, 4, GREY, 0.5, 1.15, 0.25), box(0.3, 0.12, 0.6, GREY, -0.1, 0.32, 0));
    for (const x of [-0.52, 0.52]) for (const z of [-0.36, 0.36]) body.add(cyl(0.09, 0.15, 0.2, 7, DARK, x, 0.29, z, 0.06));
    for (const x of [-0.8, 0.8]) for (const z of [-0.5, 0.5]) { const l = box(0.06, 0.46, 0.06, GREY, x * 1.02, 0.22, z * 1.06); l.rotation.set(-z * 0.55, 0, x * 0.35); legs.add(l, cyl(0.13, 0.16, 0.05, 7, 0xe8b85a, x * 1.12, 0.025, z * 1.22, 0.05)); }
    fuse(body); fuse(legs); fly.add(body, legs); fly.scale.setScalar(SZ); fly.rotation.order = "YZX";
    const plumeG = new THREE.ConeGeometry(0.12, 1, 7, 1, true); plumeG.rotateX(Math.PI); plumeG.translate(0, -0.5, 0);
    const plume = flock(plumeG, 4, new THREE.MeshBasicMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); plume.mesh.userData.noShadow = true; body.add(plume.mesh);
    const beacon = emis(0xff3a3a, 1.2); body.add(lit(new THREE.SphereGeometry(0.06, 6, 5), beacon, 0.62, 1.02, 0));
    const jet = glow(0xa8dcff, 0, 5, 2); g.add(fly, jet);
    const crate = new THREE.Group(); crate.add(box(0.74, 0.5, 0.74, ORANGE, 0, 0.25, 0, 0.08), box(0.1, 0.53, 0.77, WHITE, -0.18, 0.25, 0), box(0.1, 0.53, 0.77, WHITE, 0.18, 0.25, 0)); g.add(fuse(crate));

    // the truck: six wheels, a low deck, the cab at the front (+x)
    const truck = new THREE.Group();
    truck.add(box(1.5, 0.16, 0.7, WHITE, 0, 0.38, 0), box(0.42, 0.46, 0.68, VIOLET, 0.54, 0.66, 0), box(0.05, 0.22, 0.56, 0x5fc9ea, 0.76, 0.72, 0), box(0.9, 0.05, 0.74, GREY, -0.22, 0.48, 0));
    for (const x of [-0.52, 0, 0.52]) for (const z of [-0.37, 0.37]) { const w = cyl(0.21, 0.21, 0.14, 8, 0x23263a, x, 0.21, z, 0.05), c = cyl(0.09, 0.09, 0.16, 6, WHITE, x, 0.21, z); w.rotation.x = c.rotation.x = Math.PI / 2; truck.add(w, c); }
    g.add(fuse(truck));

    // people, in white suits with gold visors: carriers at home, handlers away, a marshaller at each pad, two off shift with a ball
    const suit = (shirt, hat = WHITE) => ({ shirt, trousers: WHITE, skin: 0xffc34a, hat, s: 1.18 });
    const crew = troupe([suit(ORANGE), suit(ORANGE), suit(ORANGE), suit(ORANGE), suit(0xffe04a), suit(0xffe04a), suit(VIOLET), suit(WHITE), suit(WHITE)]); g.add(crew.mesh);
    const ball = dyn(fMesh(new THREE.IcosahedronGeometry(0.13, 1), 0xffffff, 0.3)); g.add(ball);
    const NG = 44, dust = flock(fMesh(new THREE.IcosahedronGeometry(0.085, 0), 0xdfe1e8, 0.2).geometry, NG); dust.mesh.userData.noShadow = true; g.add(dust.mesh);

    // ---- the flight, as a function of the clock alone
    const C = 26, YAW = -Math.atan2(B[1] - A[1], B[0] - A[0]), S1 = { x: 0, z: 0, alt: 0, thrust: 0, tilt: 0, yaw: 0, squat: 0 };
    const LEGS = [{ up: 2.6, go: 3.9, in: 8.5, down: 10.3, top: 2.5, from: A, to: B }, { up: 14.4, go: 15.5, in: 19.5, down: 21.3, top: 3.2, from: B, to: A }];
    const ship = t => {
      const second = t > 12.4, l = LEGS[second ? 1 : 0], u = clamp((t - l.go) / (l.in - l.go)), s = u * u * u * (u * (6 * u - 15) + 10), acc = u * (1 - u) * (1 - 2 * u) * 10.39;
      S1.x = mix(l.from[0], l.to[0], s); S1.z = mix(l.from[1], l.to[1], s);
      const climb = clamp((t - l.up) / 2.1), fall = clamp((t - (l.in - 0.8)) / (l.down - l.in + 0.8));
      const c = climb * climb * (3 - 2 * climb), f = 1 - (1 - fall) ** 2.2 * (1 + 0.6 * fall);                // eases down and settles, never drops
      S1.alt = l.top * c * (1 - clamp(f)) ; 
      S1.yaw = YAW + (second ? Math.PI : 0) + Math.PI * smooth((t - l.in + 1.0) / 2.0); S1.tilt = -0.3 * acc * Math.cos(Math.PI * smooth((t - l.in + 1.0) / 2.0));                        // swings its tail round as it comes down
      const on = smooth((t - l.up + 0.7) / 0.6) * (1 - smooth((t - l.down) / 0.12));
      S1.thrust = on * (0.55 + 0.45 * Math.abs(acc) + 0.35 * (climb > 0 && climb < 0.6 ? 1 : 0) + 0.3 * smooth(fall * 3) * (1 - fall * 0.5));
      const since = t - l.down, pre = t - l.up;                                                              // legs: crouch before the jump, sink and rebound after
      S1.squat = (since > 0 ? Math.exp(-since * 2.6) * Math.sin(since * 6.5) * 0.17 : 0) + (pre < 0 && pre > -0.6 ? 0.07 * Math.sin((pre + 0.6) / 0.6 * Math.PI) : 0) - 0.07 * smooth(S1.alt * 3);
      return S1;
    };
    const W = { x: 0, z: 0, ry: 0, d: 0 };
    const walk = (pts, t) => {                       // [[time, x, z], ...]: position, facing and distance walked
      let i = 0, d = 0; while (i < pts.length - 2 && t > pts[i + 1][0]) { d += Math.hypot(pts[i + 1][1] - pts[i][1], pts[i + 1][2] - pts[i][2]); i++; }
      const a = pts[i], b = pts[i + 1], u = smooth((t - a[0]) / (b[0] - a[0])), len = Math.hypot(b[1] - a[1], b[2] - a[2]);
      W.x = mix(a[1], b[1], u); W.z = mix(a[2], b[2], u); W.ry = Math.atan2(b[1] - a[1], b[2] - a[2]); W.d = d + len * u; W.go = len > 0.05 ? Math.min(1, u * 8, (1 - u) * 8) : 0; return W;
    };
    // the crate's carry from the hangar to the bed, and from the bed to the truck
    const BEDX = -0.27 * SZ, OUT = [[17.6, -3.7, -2.6], [21.0, -3.75, 0.55], [22.0, -3.75, 0.55], [23.2, -3.45, A[1] + 0.05]];
    const hop = (i, x, z, ry, d, go, lift) => crew.set(i, x, T + Math.abs(Math.sin(d * 2.6)) * 0.16 * go, z, ry, d * 5.2, 0.55 * go, lift);       // the lunar lope: long, slow, floating
    const face = (x, z) => Math.atan2(S1.x - x, S1.z - z);
    const DROP = [4.95, 1.25];

    return {
      group: g,
      animate(time) {
        const t = ((time % C) + C) % C;
        // --- grains first (they ask where the ship was when they were thrown), then the ship as it is now
        for (let i = 0; i < NG; i++) {
          const life = 1.15, ph = time / life + h1(i + 3), n = Math.floor(ph), tau = (ph - n) * life, t0 = (((t - tau) % C) + C) % C, s = ship(t0), k = i + (n % 97) * 1.7;
          const power = s.thrust * clamp(1.15 - s.alt / 1.5), a = h1(k) * 6.283, v = (1.3 + h1(k + 50) * 1.4), up = 0.3 + h1(k + 90) * 0.55, y = up * tau - 0.75 * tau * tau, r = 0.55 + v * tau;
          dust.set(i, s.x + Math.cos(a) * r, T + 0.1 + y, s.z + Math.sin(a) * r, a, a, 0, power > 0.12 && y > -0.08 ? (0.6 + h1(k + 20) * 0.8) * Math.min(1, power * 1.4) : 0);
        }
        dust.done();
        const s = ship(t), base = T + 0.1;
        fly.position.set(s.x, base + s.alt, s.z); fly.rotation.set(Math.sin(time * 1.9) * 0.025 * Math.min(1, s.alt), s.yaw, s.tilt + Math.sin(time * 2.7) * 0.015 * Math.min(1, s.alt));
        body.position.y = -s.squat;
        for (let k = 0; k < 4; k++) { const f = 0.9 + 0.1 * Math.sin(time * 37 + k * 2); plume.set(k, k & 1 ? 0.52 : -0.52, 0.2, k & 2 ? 0.36 : -0.36, 0, 0, 0, s.thrust * f * 0.85); }
        plume.done(); plume.mesh.visible = s.thrust > 0.02;
        jet.position.set(s.x, base + s.alt + 0.15, s.z + 0.5); jet.intensity = s.thrust * 3.6 * clamp(1.4 - s.alt / 2.4);
        beacon.emissiveIntensity = Math.sin(time * 5) > 0.3 ? 2.6 : 0.2;

        // --- the truck: out of the depot when the flyer is on its way in, back in with the load
        const go = smooth((t - 8.2) / 2.9) - smooth((t - 14.0) / 3.0), tz = mix(DP[1] - 0.05, DROP[1], go), sink = t > 12.7 && t < 13.6 ? Math.sin((t - 12.7) / 0.9 * Math.PI) * 0.05 : 0;
        truck.position.set(DROP[0] + (DP[0] - DROP[0]) * (1 - smooth(go * 2)), T - sink, tz); truck.rotation.y = -Math.PI / 2;

        // --- the crate: on the bed, handed to the truck, driven in; the next one comes out of the hangar on two pairs of arms
        const bedY = base + s.alt + (0.47 - s.squat) * SZ, deckY = T + 0.51;
        let cx, cy, cz, cr = 0, size = 1;
        const c0 = Math.cos(s.yaw), s0 = Math.sin(s.yaw);
        if (t < 11.4) { const up = 0.47 * (Math.cos(s.tilt) - 1), dx = BEDX * Math.cos(s.tilt) - 0.47 * SZ * Math.sin(s.tilt); cx = s.x + dx * c0; cz = s.z - dx * s0; cy = bedY + up + BEDX * Math.sin(s.tilt); crate.rotation.set(0, s.yaw, s.tilt, "YZX"); }
        else if (t < 12.7) { const u = smooth((t - 11.4) / 1.3), p = (t - 11.4) / 1.3; cx = mix(s.x + BEDX * c0, DROP[0], u); cz = mix(s.z - BEDX * s0, DROP[1] - 0.24, u); cy = mix(bedY, deckY, u) + 4 * p * (1 - p) * 0.45; cr = mix(s.yaw, Math.PI * 1.0, u); crate.rotation.set(0, cr, 0); }
        else if (t < 17.5) { cx = truck.position.x; cz = tz - 0.24; cy = deckY - sink; crate.rotation.set(0, Math.PI, 0); size = t > 17 ? Math.max(0.001, 1 - smooth((t - 17) / 0.4)) : 1; }
        else if (t < 23.2) { walk(OUT, t); cx = W.x; cz = W.z; cy = T + 0.98 + Math.abs(Math.sin(W.d * 2.6)) * 0.14 * W.go; crate.rotation.set(0, 0, 0); size = smooth((t - 17.6) / 0.4) + 0.001; }
        else { const u = smooth((t - 23.2) / 1.3), p = clamp((t - 23.2) / 1.3), ex = s.x + BEDX * c0, ez = s.z - BEDX * s0; cx = mix(-3.45, ex, u); cz = mix(A[1] + 0.05, ez, u); cy = mix(T + 0.98, bedY, u) + 4 * p * (1 - p) * 0.3; crate.rotation.set(0, (s.yaw - Math.PI * 2) * u, 0); }
        crate.position.set(cx, cy, cz); crate.scale.setScalar(size);

        // --- carriers at home
        for (const i of [0, 1]) {
          const side = i ? 0.52 : -0.52;
          if (t >= 17.4 && t < 23.2) { walk(OUT, t); const c = Math.cos(W.ry), sn = Math.sin(W.ry), f = W.go > 0 ? 1 : 1; hop(i, W.x + sn * side * f, W.z + c * side * f, W.ry, W.d, W.go, 2.95); }
          else {
            const q = t < 17.4 ? t + C : t; walk([[23.2, -3.45 + (i ? 0 : -0.06), A[1] + (i ? 0.62 : -0.5)], [24.4, -3.1, A[1] + (i ? 0.62 : -0.5)], [25.0, -3.1, A[1] + (i ? 0.62 : -0.5)], [28.2, i ? -4.1 : -3.2, i ? 0.35 : -0.35], [40.0, i ? -4.1 : -3.2, i ? 0.35 : -0.35], [43.2, -3.7, i ? -2.1 : -3.0], [43.5, -3.7, i ? -2.1 : -3.0]], q);
            const push = q < 24.6 ? 2.95 * (1 - smooth((q - 23.7) / 0.8)) : 0, w = q > 28.6 && q < 30.4 ? 2.4 + 0.5 * Math.sin(time * 7 + i) : 0;      // and they wave it off
            hop(i, W.x, W.z, W.go > 0 ? W.ry : face(W.x, W.z), W.d, W.go, Math.max(push, w * Math.sin(clamp((q - 28.6) / 1.8) * Math.PI)));
          }
        }
        // --- handlers at the far pad: in when it is down, one each side of the load, then clear
        for (const i of [2, 3]) {
          const z0 = i === 2 ? 2.45 : -0.35, z1 = B[1] + (i === 2 ? 0.75 : -0.55), rest = i === 2 ? 5.3 : 3.9;
          walk([[0, rest, z0 + (i === 2 ? 0.4 : -0.3)], [10.2, rest, z0 + (i === 2 ? 0.4 : -0.3)], [11.3, 3.35, z1], [11.5, 3.35, z1], [12.7, 4.55, z1], [13.1, 4.55, z1], [14.3, rest, z0 + (i === 2 ? 0.4 : -0.3)], [C, rest, z0 + (i === 2 ? 0.4 : -0.3)]], t);
          const up = smooth((t - 11.1) / 0.3) * (1 - smooth((t - 12.7) / 0.4)) * 2.5;
          hop(i, W.x, W.z, up > 0.2 ? (i === 2 ? Math.PI : 0) : W.go > 0 ? W.ry : face(W.x, W.z), W.d, W.go, up);
        }
        // --- marshallers: arms sweep for a landing or a launch
        const inA = smooth((t - 18) / 0.6) * (1 - smooth((t - 21.4) / 0.6)) + smooth((t - 1.4) / 0.5) * (1 - smooth((t - 4.4) / 0.6)), inB = smooth((t - 7) / 0.6) * (1 - smooth((t - 10.4) / 0.6)) + smooth((t - 13.6) / 0.5) * (1 - smooth((t - 16) / 0.6));
        crew.set(4, -0.55, T, 3.75, Math.atan2(S1.x + 0.55, S1.z - 3.75), 0, 0, inA * (2.2 + 0.7 * Math.sin(time * 4.2)));
        crew.set(5, 3.6, T, 3.2, face(3.6, 3.2), 0, 0, inB * (2.2 + 0.7 * Math.sin(time * 4.2 + 1)));
        // --- off shift: a ball that takes its time coming down
        const bt = time / 2.6, bn = Math.floor(bt), bu = bt - bn, dir = ((bn % 2) + 2) % 2, P0 = [0.75, 4.75], P1 = [3.1, 5.05];
        const fromP = dir ? P1 : P0, toP = dir ? P0 : P1;
        ball.position.set(mix(fromP[0] + (dir ? -0.2 : 0.2), toP[0] + (dir ? 0.2 : -0.2), bu), T + 0.13 + 4 * bu * (1 - bu) * 1.35, mix(fromP[1], toP[1], bu)); ball.rotation.set(time * 2, 0, time * 3);
        for (const i of [6, 7]) {
          const me = i === 6 ? P0 : P1, kicker = (dir === 1) === (i === 7), k = kicker ? Math.max(0, 1 - bu * 3.5) : smooth((bu - 0.8) / 0.2), jump = kicker ? 0 : 4 * clamp((bu - 0.15) / 0.5) * (1 - clamp((bu - 0.15) / 0.5)) * 0.12;
          crew.set(i, me[0], T + jump, me[1], i === 6 ? 1.45 : -1.7, i === 6 ? 1.57 : 1.57, 1.1 * k * (kicker ? -1 : 0.7), kicker ? 0 : 1.2 * Math.sin(clamp(bu * 1.4) * Math.PI));
        }
        crew.set(8, TW[0] - 0.55, T, TW[1] + 1.35, face(TW[0] - 0.55, TW[1] + 1.35), 0, 0, 0);       // somebody always stops to watch
        crew.done();

        // --- pad lamps chase while it is inbound; sails follow the sun; radar turns
        const inbound = [t > 17 && t < 21.4, t > 5.5 && t < 10.4];
        for (const p of [0, 1]) { const at = p ? B : A; for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, w = inbound[p] ? 0.55 + 1.1 * Math.pow(0.5 + 0.5 * Math.cos(time * 7 - a), 4) : 0.75; padL[p].set(k, at[0] + Math.cos(a) * 1.5, T + 0.12, at[1] + Math.sin(a) * 1.5, 0, 0, 0, w); } padL[p].done(); }
        SAILS.forEach(([x, z, sc], i) => sails.set(i, x, T + hill(x, z) + 1.0, z, 0, -0.35 + Math.sin(time * 0.13) * 0.4, 0, sc)); sails.done();
        radar.rotation.y = time * 0.9;
      }
    };
  }
