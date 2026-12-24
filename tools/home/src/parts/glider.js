  // GLIDER — alpine valley. A sailplane is flung off a meadow catapult and out over the lake, goes through the golden rings,
  // rounds the mountain, climbs a thermal with two buzzards to the cloud, and glides home to the same strip
  function buildGlider() {
    const g = blockBase([[0.55, 0x7a5a3c], [1.1, 0x6d7a9c], [1.4, 0x565f7c]], false);

    const h2d = (ix, iz) => fract(Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453);
    function vnoise(x, z) {
      const ix = Math.floor(x), iz = Math.floor(z);
      const fx = x - ix, fz = z - iz;
      const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
      const a = h2d(ix, iz), b = h2d(ix + 1, iz), c = h2d(ix, iz + 1), d = h2d(ix + 1, iz + 1);
      return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
    }
    const PEAKS = [
      { x: -1.0, z: -1.9, s: 1.9, h: 5.6 },
      { x: 2.1,  z: -3.3, s: 1.4, h: 3.9 },
      { x: -3.9, z: -0.8, s: 1.3, h: 3.2 },
      { x: -4.6, z: -4.6, s: 1.2, h: 2.6 }
    ];
    const LAKE = { x: 2.4, z: 5.7 };
    const RIV = [0.5, 1.3, 1.9, 4.4];        // river: off the mountain, into the lake
    function riverDist(x, z) {
      const dx = RIV[2] - RIV[0], dz = RIV[3] - RIV[1];
      const u = Math.min(1, Math.max(0, ((x - RIV[0]) * dx + (z - RIV[1]) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(x - RIV[0] - dx * u, z - RIV[1] - dz * u);
    }
    const FLOOR = -0.3;
    const STRIP = { x: -2.9, z: 4.2, hx: 3.6, hz: 0.75, h: 0.3 };         // the mown launch strip
    const stripDist = (x, z) => Math.hypot(Math.max(0, Math.abs(x - STRIP.x) - STRIP.hx), Math.max(0, Math.abs(z - STRIP.z) - STRIP.hz));
    // where a wing sweeps past close to the ground: nothing tall may stand here
    const wingRoom = (x, z) => x < 0.6 && z > 1.9 && z < 6.45;
    function height(x, z) {
      let h = 0.2;
      for (const p of PEAKS) {
        const d2 = (x - p.x) ** 2 + (z - p.z) ** 2;
        h += p.h * (0.5 * Math.exp(-d2 / (2 * p.s * p.s)) + 0.5 * Math.exp(-Math.sqrt(d2) / (p.s * 0.55)));   // broad shoulders, sharp summit
      }
      h += (vnoise(x * 0.45 + 7, z * 0.45 + 3) - 0.5) * 1.5;
      h += (vnoise(x * 1.1 + 13, z * 1.1 + 5) - 0.5) * 0.6;
      h = Math.max(FLOOR, h);
      h += (STRIP.h - h) * smooth(1.25 - stripDist(x, z) / 1.5);
      const rd = riverDist(x, z);
      if (rd < 0.7) h += (FLOOR - 0.3 - h) * smooth(1 - rd / 0.7);   // the river cuts its own valley
      const ld = Math.hypot(x - LAKE.x, z - LAKE.z);
      if (ld < 2.5) { const k = smooth(1 - ld / 2.5); h += (FLOOR - 0.85 * k - h) * Math.min(1, k * 1.8); }   // lake basin
      return h;
    }

    // square heightfield; the block's cut faces follow the terrain's profile
    const N = 36, Y0 = 1.95, E = S - 0.02;
    const gy = (x, z) => Y0 + height(x, z);
    const tri = [];
    const P = (i, j) => { const x = -E + 2 * E * i / N, z = -E + 2 * E * j / N; return [x, gy(x, z), z]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const a = P(i, j), b = P(i + 1, j), c = P(i, j + 1), d = P(i + 1, j + 1);
      if ((i + j) % 2) tri.push(...a, ...c, ...b, ...b, ...c, ...d); else tri.push(...a, ...c, ...d, ...a, ...d, ...b);
    }
    const terra = new THREE.BufferGeometry();
    terra.setAttribute("position", new THREE.Float32BufferAttribute(tri, 3));
    {
      const p = terra.attributes.position;
      const cols = new Float32Array(p.count * 3);
      const cGrassLo = new THREE.Color(0x58b86a), cGrassHi = new THREE.Color(0x3f9a5a);
      const cRock = new THREE.Color(0x7d88a6), cSnow = new THREE.Color(0xf2f5ff), cShore = new THREE.Color(0xa8a884), cMown = [new THREE.Color(0x8fd873), new THREE.Color(0x7cc966)];
      const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
      const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nrm = new THREE.Vector3();
      for (let i = 0; i < p.count; i += 3) {
        va.fromBufferAttribute(p, i); vb.fromBufferAttribute(p, i + 1); vc.fromBufferAttribute(p, i + 2);
        const h = (va.y + vb.y + vc.y) / 3 - Y0;
        e1.subVectors(vb, va); e2.subVectors(vc, va);
        nrm.crossVectors(e1, e2).normalize();
        const dith = (h2d(i, 7) - 0.5) * 0.5;
        let c;
        if (h + dith > 3.1) c = cSnow;
        else if (h + dith > 1.8 || nrm.y < 0.55) c = cRock;
        else if (h < FLOOR + 0.12) c = cShore;
        else c = h > 0.8 ? cGrassHi : cGrassLo;
        const sx = (va.x + vb.x + vc.x) / 3, sz = (va.z + vb.z + vc.z) / 3;
        if (stripDist(sx, sz) < 0.05) c = cMown[Math.floor((sx + 20) / 0.76) % 2];
        const s = 0.9 + h2d(i, 13) * 0.16;
        for (let j = 0; j < 3; j++) {
          cols[(i + j) * 3] = c.r * s;
          cols[(i + j) * 3 + 1] = c.g * s;
          cols[(i + j) * 3 + 2] = c.b * s;
        }
      }
      terra.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    }
    const land = new THREE.Mesh(terra, facetMat);
    land.userData.flat = true;
    g.add(land);
    {
      const wall = [];
      const edges = [u => [u, E], u => [E, -u], u => [-u, -E], u => [-E, u]];
      for (const edge of edges) for (let k = 0; k < N; k++) {
        const [x0, z0] = edge(-E + 2 * E * k / N), [x1, z1] = edge(-E + 2 * E * (k + 1) / N);
        wall.push(x0, 0.7, z0, x1, 0.7, z1, x1, gy(x1, z1), z1, x0, 0.7, z0, x1, gy(x1, z1), z1, x0, gy(x0, z0), z0);
      }
      const wg = new THREE.BufferGeometry();
      wg.setAttribute("position", new THREE.Float32BufferAttribute(wall, 3));
      const soil = fMesh(wg, 0x7a5a3c, 0.08);
      soil.userData.flat = true;
      g.add(soil);
    }

    // water you can see into: the lake is cut by the block's front face, so its bed shows in section
    const water = new THREE.MeshStandardMaterial({ color: 0x3fb6ea, roughness: 0.08, metalness: 0.1, flatShading: true, transparent: true, opacity: 0.58 });
    const WY = Y0 + FLOOR - 0.06;
    const z0 = LAKE.z - 2.6, z1 = E - 0.012;
    g.add(lit(new THREE.BoxGeometry(5.3, WY - 0.74, z1 - z0), water, LAKE.x, (WY + 0.74) / 2, (z0 + z1) / 2));
    const rdx = RIV[2] - RIV[0], rdz = RIV[3] - RIV[1], rLen = Math.hypot(rdx, rdz);
    const river = lit(new THREE.BoxGeometry(rLen + 0.6, 0.5, 0.9), water, RIV[0] + rdx * 0.5, WY - 0.25, RIV[1] + rdz * 0.5);
    river.rotation.y = -Math.atan2(rdz, rdx);
    g.add(river);
    for (const [bx, bz] of [[1.7, 5.3], [3.3, 6.0], [2.6, 4.6]]) { const st = blob(0.2, 0x8c95a8, bx, Y0 + height(bx, bz) + 0.05, bz); g.add(st); }
    {
      const skiff = grp(2.9, WY + 0.02, 5.3, 0.7);
      skiff.add(box(0.5, 0.1, 0.2, 0x8a5a3a, 0, 0.04, 0), box(0.03, 0.4, 0.03, 0xe6e6e6, 0, 0.26, 0), box(0.02, 0.26, 0.2, 0xf4f1e8, 0, 0.3, 0.1, 0.04));
      g.add(skiff);
    }

    // forest in the grass band, boulders, an alpine hut
    for (const [tx, tz, tsc] of [[4.9, -0.6, 1.0], [-5.9, 0.7, 1.05], [1.2, -4.9, 0.9], [6.0, 3.4, 0.8]]) {
      g.add(pine(tx, tz, tsc, gy(tx, tz) - 0.05));
    }
    let planted = 0;
    for (let k = 0; k < 220 && planted < 30; k++) {
      const x = (h2d(k, 3) - 0.5) * 12.8, z = (h2d(k, 9) - 0.5) * 12.8, h = height(x, z);
      if (h < 0.02 || h > 1.35 || Math.hypot(x - LAKE.x, z - LAKE.z) < 2.7 || riverDist(x, z) < 0.9 || wingRoom(x, z) || Math.hypot(x - 4.5, z - 2.2) < 1.3) continue;
      g.add(pine(x, z, 0.45 + h2d(k, 5) * 0.4, Y0 + h - 0.05));
      planted++;
    }
    for (const [bx, bz, bs] of [[2.6, 2.4, 0.3], [4.4, 1.0, 0.26], [5.3, 2.6, 0.24], [-4.9, 1.2, 0.3]]) {
      g.add(blob(bs, 0x8c95a8, bx, gy(bx, bz) + bs * 0.4, bz));
    }
    {
      const hx = -2.1, hz = 1.75, hy = gy(hx, hz) - 0.04;
      const hut = grp(hx, hy, hz, 0.12);
      hut.scale.setScalar(1.45);
      hut.add(box(0.8, 0.46, 0.6, 0x8a5a3a, 0, 0.23, 0), pyr(1.0, 0.4, 0.8, 0x4a3530, 0, 0.46, 0),
        box(0.14, 0.26, 0.03, 0x3a2a22, -0.15, 0.13, 0.31),
        lit(new THREE.BoxGeometry(0.16, 0.14, 0.03), emis(0xffd27e, 1.4), 0.18, 0.26, 0.31));
      g.add(hut);
    }

    const meadow = (x, z) => {
      const hh = height(x, z);
      return hh < 0.0 || hh > 1.5 || Math.hypot(x - LAKE.x, z - LAKE.z) < 2.6 || riverDist(x, z) < 0.7 || stripDist(x, z) < 0.15 ? null : Y0 + hh - 0.03;
    };
    scatter(g, 340, 1, meadow, r => tuft(r > 0.5 ? 0x6fcf7a : 0x4fae62, 0.8 + r * 0.6));
    scatter(g, 46, 2, meadow, r => bloom([0xfff3a0, 0xff8fb8, 0xffffff][Math.floor(r * 3)]));

    // windsock on the launch meadow
    const WS = [-5.2, 6.5];
    const wsY = gy(WS[0], WS[1]);
    g.add(cyl(0.03, 0.04, 1.5, 5, 0xe6e6e6, WS[0], wsY + 0.75, WS[1]));
    const sock = dyn(grp(WS[0], wsY + 1.45, WS[1]));
    for (let k = 0; k < 4; k++) {
      const seg = cyl(0.13 - k * 0.022, 0.11 - k * 0.022, 0.24, 6, k % 2 ? 0xf4f1e8 : 0xe0453a, 0.14 + k * 0.24, 0, 0, 0.05);
      seg.rotation.z = Math.PI / 2;
      sock.add(seg);
    }
    g.add(bake(sock));

    // the catapult: a rail, a buffer, white markers down the strip
    const GY = Y0 + STRIP.h, RAIL = [-3.3, -0.5];
    g.add(box(RAIL[1] - RAIL[0], 0.05, 0.05, 0x59606e, (RAIL[0] + RAIL[1]) / 2, GY + 0.04, STRIP.z - 0.12), box(RAIL[1] - RAIL[0], 0.05, 0.05, 0x59606e, (RAIL[0] + RAIL[1]) / 2, GY + 0.04, STRIP.z + 0.12));
    for (let k = 0; k < 8; k++) g.add(box(0.09, 0.035, 0.42, 0x6b4a33, RAIL[0] + 0.15 + k * 0.36, GY + 0.015, STRIP.z));
    g.add(box(0.12, 0.2, 0.44, 0xe0453a, RAIL[1] + 0.06, GY + 0.1, STRIP.z));
    for (let k = 0; k < 6; k++) for (const s of [-1, 1]) g.add(box(0.26, 0.05, 0.08, 0xf4f1e8, -6.1 + k * 1.1, GY + 0.025, STRIP.z + s * 0.72));
    const trolley = grp(0, GY + 0.1, STRIP.z);
    trolley.add(box(0.44, 0.08, 0.36, 0xffc63a, 0, 0, 0), box(0.08, 0.13, 0.12, 0x59606e, -0.16, 0.08, 0), box(0.08, 0.13, 0.12, 0x59606e, 0.16, 0.08, 0));
    g.add(fuse(trolley));

    // a thermal: rings of rising air under a cumulus, two buzzards working it
    const TH = [-3.3, 1.9], TR = 2.15;
    const thermals = [0, 1, 2, 3].map(() => {
      const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, depthWrite: false });
      const r = lit(new THREE.TorusGeometry(0.8, 0.035, 4, 18), m, TH[0], 3, TH[1]);
      r.rotation.x = Math.PI / 2;
      g.add(r);
      return r;
    });
    const clouds = [[TH[0], 9.75, TH[1], 1.1], [2.6, 8.9, -4.2, 0.75]].map(([cx, cy, cz, cs]) => {
      const c = grp(cx, cy, cz);
      for (const [ox, oy, oz, r] of [[0, 0, 0, 0.8], [0.8, -0.1, 0.2, 0.6], [-0.75, -0.08, -0.1, 0.62], [0.2, 0.3, -0.2, 0.55]]) {
        const puff = blob(r * cs, 0xf4f6ff, ox * cs, oy * cs, oz * cs, 0.06, 0.25);
        puff.scale.y = 0.62;
        c.add(puff);
      }
      g.add(fuse(c));
      return c;
    });
    const birds = [0, 1].map(() => {
      const b = dyn(new THREE.Group());
      const pl = new THREE.Group(), pr = new THREE.Group();
      pl.add(box(0.36, 0.025, 0.13, 0x5a3d2c, 0, 0, 0.0, 0.04)); pr.add(box(0.36, 0.025, 0.13, 0x5a3d2c, 0, 0, 0, 0.04));
      pl.children[0].position.x = 0.2; pr.children[0].position.x = -0.2;
      b.add(pl, pr, bake(new THREE.Group().add(box(0.08, 0.07, 0.26, 0x4a3024, 0, 0, 0), box(0.12, 0.02, 0.12, 0xd9b48a, 0, 0, -0.17))));
      b.userData.w = [pl, pr];
      g.add(b);
      return b;
    });

    // ---- the flight: one closed trip, worked out once and looked up afterwards ----
    const LOOP = 26, AWAY = 3.4, FLY = LOOP - AWAY;             // seconds: whole story, on the strip, in the air
    const REST = -2.6, COCK = -2.95, SEAT = GY + 0.27, ZS = STRIP.z;
    const pts = [[COCK, SEAT, ZS], [-1.6, SEAT, ZS], [-0.3, SEAT + 0.22, ZS], [2.4, 4.0, 4.1], [5.6, 5.3, 2.7], [7.3, 5.9, -0.6], [5.7, 6.0, -4.6], [1.0, 5.8, -6.9], [-3.6, 5.3, -6.6], [-6.7, 5.0, -3.6]];
    const TURNS = 1.75, STEPS = 14;
    for (let k = 0; k <= STEPS; k++) {                           // up the thermal, in at the west side, out at the north
      const u = k / STEPS, a = Math.PI - u * TURNS * Math.PI * 2;
      pts.push([TH[0] + Math.cos(a) * TR, 5.0 + 3.7 * u, TH[1] + Math.sin(a) * TR]);
    }
    pts.push([-6.4, 8.1, -1.5], [-9.2, 6.6, 0.5], [-9.9, 4.9, 2.7], [-8.4, 3.6, ZS - 0.1], [-6.6, SEAT + 0.42, ZS], [-5.2, SEAT, ZS], [-4.0, SEAT, ZS], [REST, SEAT, ZS]);
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, "centripetal");
    const M = 560, trip = new Float32Array((M + 1) * 6), dist = [0];
    const pace = s => {                                          // flung off, settling to a glide, then the long roll to a stop
      const go = smooth(s / 0.5), over = 1 + 0.9 * Math.exp(-s / 1.3), left = FLY - s;
      return go * over * (left < 3 ? 0.03 + 0.97 * Math.sin(Math.min(1, left / 3) * Math.PI / 2) : 1);
    };
    for (let k = 1; k <= M; k++) dist.push(dist[k - 1] + pace((k - 0.5) / M * FLY));
    curve.arcLengthDivisions = 1500;
    const v3 = new THREE.Vector3();
    for (let k = 0; k <= M; k++) {
      curve.getPointAt(Math.min(1, dist[k] / dist[M]), v3);
      trip.set([v3.x, Math.max(v3.x < 0 && v3.z > 3.6 ? SEAT : 0, v3.y), v3.z], k * 6);
    }
    const headings = [];
    for (let k = 0, last = 0; k <= M; k++) {
      const a = Math.max(0, k - 3) * 6, b = Math.min(M, k + 3) * 6, dx = trip[b] - trip[a], dy = trip[b + 1] - trip[a + 1], dz = trip[b + 2] - trip[a + 2];
      const flat = Math.hypot(dx, dz);
      let yaw = flat > 1e-3 ? Math.atan2(-dz, dx) : 0;
      yaw += Math.round((last - yaw) / (Math.PI * 2)) * Math.PI * 2; last = yaw;
      headings.push(yaw);
      trip[k * 6 + 3] = yaw;
      trip[k * 6 + 4] = flat > 1e-3 ? Math.atan2(dy, flat) : 0;
    }
    for (let k = 0; k <= M; k++) {                               // bank follows how fast she is turning, eased in and out
      let sum = 0, n = 0;
      for (let j = -14; j <= 14; j++) { const q = k + j; if (q < 1 || q > M) { n++; continue; } sum += headings[q] - headings[q - 1]; n++; }
      trip[k * 6 + 5] = -Math.max(-0.8, Math.min(0.8, sum / n / (FLY / M) * 0.42));
    }

    // golden rings stand on the path, square to it, and flare as she goes through
    const findK = (x, y, z) => { let best = 0, bd = 1e9; for (let k = 0; k <= M; k++) { const d = (trip[k * 6] - x) ** 2 + (trip[k * 6 + 1] - y) ** 2 + (trip[k * 6 + 2] - z) ** 2; if (d < bd) { bd = d; best = k; } } return best; };
    const rings = [[7.2, 5.9, 0.0], [5.0, 6.0, -5.2], [-6.6, 5.0, -3.8]].map(([x, y, z], i) => {
      const k = findK(x, y, z), mat = new THREE.MeshStandardMaterial({ color: 0xf5c451, emissive: 0xa06f10, emissiveIntensity: 0.5, roughness: 0.4, metalness: 0.6, flatShading: true });
      const m = lit(new THREE.TorusGeometry([1.5, 1.35, 1.35][i], 0.09, 6, 22), mat, trip[k * 6], trip[k * 6 + 1] + 0.08, trip[k * 6 + 2]);
      m.rotation.y = trip[k * 6 + 3] + Math.PI / 2;
      m.userData.noShadow = false;
      g.add(m);
      return { m, mat, at: AWAY + k / M * FLY, r: [1.5, 1.35, 1.35][i], yaw: trip[k * 6 + 3] };
    });
    const sparks = flock(fMesh(new THREE.OctahedronGeometry(0.09, 0), 0xffdf7a, 0.2).geometry, 16, new THREE.MeshBasicMaterial({ vertexColors: true }));
    sparks.mesh.userData.noShadow = true;
    g.add(sparks.mesh);

    // the sailplane: nose along +x
    const plane = new THREE.Group();
    const white = 0xf4f1e8, accent = 0x2f8fe8;
    const tube = (rt, rb, len, c, x) => { const m = cyl(rt, rb, len, 8, c, x, 0, 0, 0.05); m.rotation.z = -Math.PI / 2; return m; };
    const nose = fMesh(new THREE.ConeGeometry(0.15, 0.42, 8), accent, 0.05);
    nose.rotation.z = -Math.PI / 2;
    nose.position.x = 1.16;
    const canopy = fMesh(new THREE.SphereGeometry(1, 10, 8), 0x2a3a5a, 0.06);
    canopy.scale.set(0.36, 0.17, 0.13);
    canopy.position.set(0.62, 0.13, 0);
    plane.add(nose, tube(0.15, 0.13, 0.75, white, 0.58), tube(0.13, 0.05, 1.55, white, -0.57), canopy);
    for (const side of [1, -1]) {
      const wingSide = new THREE.Group();
      wingSide.add(box(0.5, 0.06, 2.0, white, 0, 0, 1.0 * side, 0.06), box(0.36, 0.05, 1.3, white, 0.02, 0.005, 2.65 * side, 0.06),
        box(0.34, 0.052, 0.5, accent, 0.02, 0.005, 3.5 * side, 0.06), box(0.2, 0.26, 0.05, accent, 0, 0.13, 3.74 * side, 0.06));
      wingSide.rotation.x = -0.07 * side;
      wingSide.position.set(0.28, 0.1, 0);
      plane.add(wingSide);
    }
    plane.add(box(0.32, 0.54, 0.06, white, -1.22, 0.3, 0, 0.06), box(0.32, 0.05, 1.4, accent, -1.22, 0.58, 0, 0.06), box(0.16, 0.16, 0.06, 0x2a2a30, 0.35, -0.16, 0));
    plane.scale.setScalar(0.54);
    plane.rotation.order = "YZX";                                // heading, then climb, then bank
    g.add(fuse(plane));

    // people: one holds the wing level, one flags her off, three watch by the hut, a fisherman, and two who climbed the mountain
    const TOP = [-1.0, -1.9], topY = gy(...TOP) - 0.06;
    const folk = troupe([{ shirt: 0xff8a3d, hat: 0xf4f1e8, s: 0.62 }, { shirt: 0xe0453a, trousers: 0xf4f1e8, hat: 0xe0453a, s: 0.62 }, { shirt: 0xffcf3a, s: 0.6 }, { shirt: 0x8f6fe0, s: 0.6 }, { shirt: 0x3fb6ea, s: 0.42 },
      { shirt: 0xd8433b, hat: 0xffcf3a, s: 0.5 }, { shirt: 0xe0453a, hat: 0xffcf3a, s: 0.5 }, { shirt: 0x2f6fe0, hat: 0xffcf3a, s: 0.5 }]);
    g.add(folk.mesh);
    const at = (x, z) => gy(x, z) - 0.01;
    const HOLD = [REST + 0.15, ZS + 2.02], FLAG = [0.05, 2.75];
    const seats = [[-1.2, 2.15], [-0.85, 2.05], [-0.62, 2.35]];
    const flagStick = grp(FLAG[0] + 0.12, at(...FLAG) + 0.34, FLAG[1]);
    flagStick.add(cyl(0.012, 0.012, 0.5, 4, 0xe6e6e6, 0, 0.25, 0), box(0.02, 0.18, 0.26, 0x59e07a, 0, 0.41, 0.14));
    g.add(fuse(flagStick));
    g.add(cyl(0.012, 0.012, 0.6, 4, 0xe6e6e6, TOP[0] + 0.02, topY + 0.3, TOP[1]), box(0.26, 0.15, 0.02, 0xe0453a, TOP[0] + 0.15, topY + 0.52, TOP[1]));

    // sheep that look up when she comes over, and foam running down the river
    const sheepParts = new THREE.Group();
    sheepParts.add(blob(0.15, 0xf6f3ea, 0, 0.19, 0, 0.08, 0.2), box(0.1, 0.1, 0.12, 0x3a3436, 0, 0.24, 0.17), box(0.04, 0.12, 0.04, 0x3a3436, 0.06, 0.06, 0.06), box(0.04, 0.12, 0.04, 0x3a3436, -0.06, 0.06, 0.06),
      box(0.04, 0.12, 0.04, 0x3a3436, 0.06, 0.06, -0.07), box(0.04, 0.12, 0.04, 0x3a3436, -0.06, 0.06, -0.07));
    const flockSheep = flock(bake(sheepParts).children[0].geometry, 7);
    g.add(flockSheep.mesh);
    const sheep = [[4.0, 2.0], [4.6, 2.5], [5.0, 1.8], [4.3, 1.4], [5.3, 2.5], [3.9, 2.8], [4.9, 3.1]].map(([x, z], k) => ({ x, z, y: gy(x, z) - 0.01, ry: h2d(k, 21) * 6.28, at: AWAY + 1.0 + k * 0.09 }));
    const foam = flock(fMesh(new THREE.BoxGeometry(0.2, 0.02, 0.06), 0xf2fbff, 0.05).geometry, 12);
    foam.mesh.userData.noShadow = true;
    g.add(foam.mesh);
    const puffs = flock(fMesh(new THREE.IcosahedronGeometry(0.16, 0), 0xf4f6ff, 0.08).geometry, 10);
    puffs.mesh.userData.noShadow = true;
    g.add(puffs.mesh);

    const bell = (x, c, w) => { const d = Math.abs(x - c) / w; return d < 1 ? smooth(1 - d) : 0; };   // rises to 1 at c, gone w either side
    const mix = (a, b, u) => a + (b - a) * u;
    const TOPPED = 17.4;                                         // about when she reaches the cloud
    return {
      group: g,
      animate(t) {
        const T = ((t + 2) % LOOP + LOOP) % LOOP, f = T - AWAY;
        // the sailplane
        let px, py, pz, yaw = 0, climb = 0, bank = 0;
        if (f < 0) {
          const pull = smooth((T - 1.9) / 1.1);                  // the trolley draws her back before the shot
          px = mix(REST, COCK, pull); py = SEAT - pull * 0.02; pz = ZS;
          bank = 0;
          yaw = Math.round(trip[M * 6 + 3] / (Math.PI * 2)) * Math.PI * 2;
        } else {
          const q = Math.min(M - 0.001, f / FLY * M), i = Math.floor(q), u = q - i, a = i * 6, b = a + 6;
          px = mix(trip[a], trip[b], u); py = mix(trip[a + 1], trip[b + 1], u); pz = mix(trip[a + 2], trip[b + 2], u);
          yaw = mix(trip[a + 3], trip[b + 3], u); climb = mix(trip[a + 4], trip[b + 4], u); bank = mix(trip[a + 5], trip[b + 5], u);
          const loose = smooth((py - SEAT) / 1.5);
          climb += loose * Math.sin(t * 1.7) * 0.03; bank += loose * Math.sin(t * 1.3) * 0.05;
          if (f > FLY - 2.2) py += Math.abs(Math.sin((f - FLY + 2.2) * 7)) * 0.05 * Math.max(0, FLY - 0.7 - f);    // rumbling over the grass
        }
        plane.position.set(px, py, pz);
        plane.rotation.set(bank, yaw, climb);
        // the trolley goes with her to the buffer, knocks, and is winched back
        const shot = Math.max(0, f);
        trolley.position.x = f < 0 ? px + 0.02 : f < 1 ? Math.min(RAIL[1] - 0.24, px + 0.02) - 0.1 * Math.exp(-shot * 5) * Math.abs(Math.sin(shot * 14)) * (px > RAIL[1] - 0.24 ? 1 : 0) : mix(RAIL[1] - 0.24, REST + 0.02, smooth((f - 2.5) / 5));
        for (let k = 0; k < 10; k++) {
          const u = (f - k * 0.03) / 1.1, on = u > 0 && u < 1;
          puffs.set(k, COCK - 0.3 + k * 0.17 - u * 0.4, GY + 0.1 + u * 0.35, ZS + (h2d(k, 31) - 0.5) * (0.4 + u * 1.2), k, k * 2, 0, on ? (0.5 + u) * (1 - u * u) : 0);
        }
        puffs.done();

        // rings
        let burst = null;
        for (const r of rings) {
          const d = T - r.at, hit = d > 0 && d < 1.4 ? Math.exp(-d * 3.2) : 0;
          r.mat.emissiveIntensity = 0.5 + hit * 3;
          r.m.scale.setScalar(1 + hit * Math.sin(d * 16) * 0.12);
          if (d > 0 && d < 1.1) burst = r;
        }
        for (let k = 0; k < 16; k++) {
          if (!burst) { sparks.set(k, 0, 5, 0, 0, 0, 0, 0); continue; }
          const u = (T - burst.at) / 1.1, a = k / 16 * Math.PI * 2, out = burst.r * (1 + 0.55 * u * (2 - u)), side = Math.cos(a) * out, p = burst.m.position;
          sparks.set(k, p.x + Math.sin(burst.yaw) * side, p.y + Math.sin(a) * out - u * u * 0.9, p.z + Math.cos(burst.yaw) * side, t * 5 + k, t * 4, 0, (1 - u) * (0.7 + h2d(k, 4) * 0.8));
        }
        sparks.done();

        // people
        const wave = (from, to, k) => smooth((T - from) * 2.5) * smooth((to - T) * 2.5) * (2.5 + Math.sin(t * 9 + k * 1.9) * 0.45);
        const face = (x, z) => Math.atan2(px - x, pz - z);
        {                                                        // wing hand: runs a few steps with the tip, lets go, waves, strolls back
          const run = f < 0 ? 0 : 1.25 * smooth(f / 0.9), back = smooth((f - 4) / 2.6), pull = f < 0 ? px - REST : (COCK - REST) * (1 - Math.min(1, f / 0.3));
          const x = HOLD[0] + pull + run * (1 - back), z = HOLD[1] + 0.12, going = f > 0 && f < 0.9, home = f > 4 && f < 6.6;
          folk.set(0, x, at(x, z), z, going ? Math.PI / 2 : home ? -Math.PI / 2 : f < 0 ? Math.PI : face(x, z), x * 13, going ? 0.95 : home ? 0.5 : 0, f < 0 ? 1.4 * smooth(T * 1.5) : wave(AWAY + 1, AWAY + 3.4, 0));
        }
        const drop = smooth((T - 3.05) / 0.3), lift = smooth((T - 1.5) / 0.7) * (1 - drop);      // flag up, then down: go
        folk.set(1, FLAG[0], at(...FLAG), FLAG[1], face(...FLAG), 0, 0, 2.7 * lift + wave(AWAY + 0.8, AWAY + 2.6, 1) * 0.9);
        flagStick.rotation.z = 0.5 + 1.7 * drop * (1 - smooth((f - 3) / 1)) - lift * 0.5;
        seats.forEach(([x, z], k) => {
          const hop = Math.max(wave(AWAY + 0.2 + k * 0.12, AWAY + 2.4, k), wave(LOOP - 2.4 + k * 0.1, LOOP, k));
          folk.set(2 + k, x, at(x, z) + (hop > 1 ? Math.abs(Math.sin(t * 6 + k)) * 0.07 : 0), z, face(x, z), 0, 0, hop);
        });
        folk.set(5, 2.78, WY + 0.09, 5.38, 2.3 + (face(2.78, 5.38) - 2.3) * 0, 0, 0, 0.9 + wave(AWAY + 0.5, AWAY + 2.2, 4) * 0.7);
        for (let k = 0; k < 2; k++) folk.set(6 + k, TOP[0] - 0.12 - k * 0.2, topY - k * 0.12, TOP[1] + 0.12 + k * 0.1, 0.2 + Math.sin(face(TOP[0], TOP[1])) * 0.9, 0, 0, wave(TOPPED - 3 + k * 0.3, TOPPED + 1.2, k));
        folk.done();
        sheep.forEach((q, k) => {
          const u = (T - q.at) / 0.45, up = u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0, look = smooth((T - q.at + 0.4) * 3) * smooth((q.at + 2.2 - T));
          flockSheep.set(k, q.x, q.y + up * 0.22, q.z, -0.28 * look + 0.1 * (1 - look) * Math.max(0, Math.sin(t * 0.7 + k * 2)), q.ry + look * 0.8, 0, 1);
        });
        flockSheep.done();
        for (let k = 0; k < 12; k++) {
          const u = fract(t * 0.13 + k / 12), side = (h2d(k, 6) - 0.5) * 0.5;
          foam.set(k, RIV[0] + rdx * u - rdz / rLen * side, WY + 0.012, RIV[1] + rdz * u + rdx / rLen * side, 0, -Math.atan2(rdz, rdx), 0, Math.sin(u * Math.PI) * (0.6 + h2d(k, 8) * 0.8));
        }
        foam.done();

        // air
        sock.rotation.y = -0.2 + Math.sin(t * 1.3) * 0.25;
        sock.rotation.z = -0.06 + Math.sin(t * 2.3) * 0.08;
        const swell = bell(T, TOPPED + 0.3, 1.6);
        clouds[0].scale.setScalar(1 + swell * 0.16 + Math.sin(t * 0.6) * 0.03);
        clouds[1].position.x = 2.6 + Math.sin(t * 0.12) * 0.9;
        thermals.forEach((r, k) => {
          const u = fract(t * 0.16 + k / 4);
          r.position.y = 3.0 + u * 5.8;
          r.scale.setScalar(0.7 + u * 0.7);
          r.material.opacity = Math.sin(u * Math.PI) * 0.34;
        });
        birds.forEach((b, k) => {                                // same way round as the sailplane, inside her circle
          const a = -t * 1.05 + k * Math.PI;
          b.position.set(TH[0] + Math.cos(a) * 0.95, 6.0 + k * 1.2 + Math.sin(t * 0.4 + k) * 0.4, TH[1] + Math.sin(a) * 0.95);
          b.rotation.set(0, Math.PI - a, -0.35);
          const beat = Math.max(0, Math.sin(t * 0.9 + k * 2.4)), fl = 0.16 + Math.sin(t * 9 + k) * 0.4 * beat;     // mostly soaring, a few beats now and then
          b.userData.w[0].rotation.z = fl; b.userData.w[1].rotation.z = -fl;
        });
      }
    };
  }
