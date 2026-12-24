  // GLIDER — alpine valley: peaks, lake, a river off the island's edge, a thermal, the sailplane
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
    function height(x, z) {
      let h = 0.2;
      for (const p of PEAKS) {
        const d2 = (x - p.x) ** 2 + (z - p.z) ** 2;
        h += p.h * (0.5 * Math.exp(-d2 / (2 * p.s * p.s)) + 0.5 * Math.exp(-Math.sqrt(d2) / (p.s * 0.55)));   // broad shoulders, sharp summit
      }
      h += (vnoise(x * 0.45 + 7, z * 0.45 + 3) - 0.5) * 1.5;
      h += (vnoise(x * 1.1 + 13, z * 1.1 + 5) - 0.5) * 0.6;
      h = Math.max(FLOOR, h);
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
      const cRock = new THREE.Color(0x7d88a6), cSnow = new THREE.Color(0xf2f5ff), cShore = new THREE.Color(0xa8a884);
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
    for (const [tx, tz, tsc] of [[4.9, -0.6, 1.0], [-4.6, 2.9, 1.05], [-0.6, 5.9, 0.9], [-2.3, 4.3, 0.8], [1.2, -4.9, 0.9], [5.6, 3.6, 0.9]]) {
      g.add(pine(tx, tz, tsc, gy(tx, tz) - 0.05));
    }
    let planted = 0;
    for (let k = 0; k < 220 && planted < 30; k++) {
      const x = (h2d(k, 3) - 0.5) * 12.8, z = (h2d(k, 9) - 0.5) * 12.8, h = height(x, z);
      if (h < 0.02 || h > 1.35 || Math.hypot(x - LAKE.x, z - LAKE.z) < 2.7 || riverDist(x, z) < 0.9) continue;
      g.add(pine(x, z, 0.45 + h2d(k, 5) * 0.4, Y0 + h - 0.05));
      planted++;
    }
    for (const [bx, bz, bs] of [[2.6, 2.4, 0.3], [4.4, 1.0, 0.26], [-1.2, 3.3, 0.22], [5.3, 2.6, 0.24], [-4.9, 1.2, 0.3]]) {
      g.add(blob(bs, 0x8c95a8, bx, gy(bx, bz) + bs * 0.4, bz));
    }
    {
      const hx = -0.8, hz = 3.9, hy = gy(hx, hz) - 0.04;
      const hut = grp(hx, hy, hz, 0.4);
      hut.add(box(0.8, 0.46, 0.6, 0x8a5a3a, 0, 0.23, 0), pyr(1.0, 0.4, 0.8, 0x4a3530, 0, 0.46, 0),
        box(0.14, 0.26, 0.03, 0x3a2a22, -0.15, 0.13, 0.31),
        lit(new THREE.BoxGeometry(0.16, 0.14, 0.03), emis(0xffd27e, 1.4), 0.18, 0.26, 0.31));
      g.add(hut);
    }

    const meadow = (x, z) => {
      const hh = height(x, z);
      return hh < 0.0 || hh > 1.5 || Math.hypot(x - LAKE.x, z - LAKE.z) < 2.6 || riverDist(x, z) < 0.7 ? null : Y0 + hh - 0.03;
    };
    scatter(g, 340, 1, meadow, r => tuft(r > 0.5 ? 0x6fcf7a : 0x4fae62, 0.8 + r * 0.6));
    scatter(g, 46, 2, meadow, r => bloom([0xfff3a0, 0xff8fb8, 0xffffff][Math.floor(r * 3)]));

    // windsock on the launch meadow
    const WS = [-1.3, 5.0];
    const wsY = gy(WS[0], WS[1]);
    g.add(cyl(0.03, 0.04, 1.5, 5, 0xe6e6e6, WS[0], wsY + 0.75, WS[1]));
    const sock = dyn(grp(WS[0], wsY + 1.45, WS[1]));
    for (let k = 0; k < 4; k++) {
      const seg = cyl(0.13 - k * 0.022, 0.11 - k * 0.022, 0.24, 6, k % 2 ? 0xf4f1e8 : 0xe0453a, 0.14 + k * 0.24, 0, 0, 0.05);
      seg.rotation.z = Math.PI / 2;
      sock.add(seg);
    }
    g.add(bake(sock));

    // a thermal: rings of rising air under a cumulus, two buzzards working it
    const TH = [-3.3, 2.0];
    const thermals = [0, 1, 2, 3].map(() => {
      const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, depthWrite: false });
      const r = lit(new THREE.TorusGeometry(0.8, 0.035, 4, 18), m, TH[0], 3, TH[1]);
      r.rotation.x = Math.PI / 2;
      g.add(r);
      return r;
    });
    for (const [cx, cy, cz, cs] of [[TH[0], 9.3, TH[1], 1], [2.2, 9.0, -3.6, 0.75]]) {
      for (const [ox, oy, oz, r] of [[0, 0, 0, 0.8], [0.8, -0.1, 0.2, 0.6], [-0.75, -0.08, -0.1, 0.62], [0.2, 0.3, -0.2, 0.55]]) {
        const puff = blob(r * cs, 0xf4f6ff, cx + ox * cs, cy + oy * cs, cz + oz * cs, 0.06, 0.25);
        puff.scale.y = 0.62;
        g.add(puff);
      }
    }
    const birds = [0, 1].map(k => {
      const b = dyn(new THREE.Group());
      const wl = box(0.3, 0.02, 0.1, 0x3a3340, 0.15, 0, 0, 0.04), wr = box(0.3, 0.02, 0.1, 0x3a3340, -0.15, 0, 0, 0.04);
      const pl = new THREE.Group(), pr = new THREE.Group();
      pl.add(wl); pr.add(wr);
      b.add(pl, pr);
      b.userData.w = [pl, pr];
      g.add(b);
      return b;
    });

    // golden rings on the flight path
    const FR = 7.6, FY = 7.1;
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xf5c451, emissive: 0xa06f10, emissiveIntensity: 0.5, roughness: 0.4, metalness: 0.6, flatShading: true });
    for (const a of [0.9, 2.6, 4.4]) {
      const rp = new THREE.Group();
      rp.rotation.y = a;
      rp.add(lit(new THREE.TorusGeometry(1.75, 0.09, 6, 22), ringMat, FR, FY + Math.sin(2 * a) * 0.9, 0));
      rp.children[0].userData.noShadow = false;
      g.add(rp);
    }

    // circling sailplane: pivot rotates, wrapper yaws nose to tangent, inner mesh banks
    const pivot = dyn(new THREE.Group());
    const wrapper = new THREE.Group();
    const plane = new THREE.Group();
    const white = 0xf4f1e8, accent = 0x7fd4ff;
    const tube = (rt, rb, len, c, x) => { const m = cyl(rt, rb, len, 8, c, x, 0, 0, 0.05); m.rotation.z = -Math.PI / 2; return m; };
    const nose = fMesh(new THREE.ConeGeometry(0.13, 0.4, 8), white, 0.05);
    nose.rotation.z = -Math.PI / 2;
    nose.position.x = 1.15;
    const canopy = fMesh(new THREE.SphereGeometry(1, 10, 8), 0x2a3a5a, 0.06);
    canopy.scale.set(0.34, 0.15, 0.12);
    canopy.position.set(0.62, 0.12, 0);
    plane.add(nose, tube(0.13, 0.115, 0.75, white, 0.58), tube(0.115, 0.045, 1.55, white, -0.57), tube(0.135, 0.135, 0.1, accent, 0.93), canopy);
    for (const side of [1, -1]) {
      const wingSide = new THREE.Group();
      wingSide.add(box(0.46, 0.05, 2.0, white, 0, 0, 1.0 * side, 0.06), box(0.34, 0.045, 1.7, white, 0.02, 0.005, 2.85 * side, 0.06),
        box(0.2, 0.26, 0.04, accent, 0, 0.13, 3.72 * side, 0.06));
      wingSide.rotation.x = -0.07 * side;
      wingSide.position.set(0.28, 0.1, 0);
      plane.add(wingSide);
    }
    plane.add(box(0.3, 0.52, 0.05, white, -1.22, 0.3, 0, 0.06), box(0.3, 0.04, 1.4, accent, -1.22, 0.58, 0, 0.06));
    plane.rotation.x = -0.6;              // inner wing down: banked into the turn
    plane.scale.setScalar(0.62);
    wrapper.add(plane);
    wrapper.rotation.y = Math.PI / 2;
    wrapper.position.set(FR, FY, 0);
    pivot.add(wrapper);
    g.add(pivot);
    bake(plane);

    return {
      group: g,
      animate(t) {
        pivot.rotation.y = t * 0.55;
        wrapper.position.y = FY + Math.sin(t * 1.1) * 0.9;
        plane.rotation.x = -0.6 + Math.sin(t * 0.8) * 0.1;        // rolling a little as it works the turn
        plane.rotation.z = Math.cos(t * 1.1) * 0.14;               // nose follows the climb and the sink
        sock.rotation.y = 0.5 + Math.sin(t * 1.3) * 0.3;
        sock.rotation.z = Math.sin(t * 2.3) * 0.08;
        thermals.forEach((r, k) => {
          const u = (t * 0.16 + k / 4) % 1;
          r.position.y = 3.0 + u * 5.8;
          r.scale.setScalar(0.7 + u * 0.7);
          r.material.opacity = Math.sin(u * Math.PI) * 0.3;
        });
        birds.forEach((b, k) => {
          const a = t * 0.8 + k * Math.PI;
          b.position.set(TH[0] + Math.cos(a) * 1.0, 6.2 + k * 1.1 + Math.sin(t * 0.4 + k) * 0.3, TH[1] + Math.sin(a) * 1.0);
          b.rotation.y = -a;
          const fl = Math.sin(t * 5 + k) * 0.35;
          b.userData.w[0].rotation.z = fl; b.userData.w[1].rotation.z = -fl;
        });
      }
    };
  }
