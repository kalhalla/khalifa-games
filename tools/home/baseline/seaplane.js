  // ROSSO DI MARE — a clear lagoon in section: a cay with a little terracotta village and a race tower, two striped pylons.
  // The red flying boat runs off the water, chases two rivals round the pylons, slips inside them on the last lap,
  // splashes down over the chequered line and is cheered from the jetty while the others come in behind.
  function buildSeaplane() {
    const root = new THREE.Group();
    const TY = -0.6, SEA = 0.84, CX = -0.4, CZ = -2.3;
    const hs = (k, s) => fract(Math.sin(k * 91.7 + s * 47.3) * 43758.5453);
    root.add(blockBase([[0.4, 0xf0deae], [0.55, 0xd9c08e], [0.8, 0x9a8a7c]], false, TY));

    // the sea bed: deep at the corners, a pale shelf round the cay, a reef, a sand bar
    const W = SEA - TY;                                          // depth of water over the lowest bed
    function bedH(x, z) {
      const n = noise2(x * 0.7 + 4, z * 0.7 + 9), n2 = noise2(x * 1.7 + 2, z * 1.7 + 5);
      let h = 0.12 + n * 0.45 + n2 * 0.14;
      const d = Math.hypot((x - CX) / 1.6, z - CZ) + (n - 0.5) * 0.5;
      h += (W - 0.32 - h) * smooth((3.9 - d) / 1.5);             // shelf
      h += (W + 0.34 - h) * smooth((2.35 - d) / 0.85);           // dry land
      const bar = Math.hypot(x - 5.0, (z + 4.9) / 0.8) + (n2 - 0.5) * 0.4;
      h += (W + 0.12 - h) * smooth((1.7 - bar) / 1.2);
      return h;
    }
    const by = (x, z) => TY + bedH(x, z);
    landTop(root, { nx: 34, nz: 34, y: TY, base: TY - 0.02, h: bedH, wall: 0xe6d3a0, colour: (h, x, z) => {
      const reef = noise2(x * 1.3 + 31, z * 1.3 + 17);
      if (h > W + 0.24 && Math.hypot(x - CX, z - CZ) < 4 && noise2(x * 0.9 + 3, z * 0.9 + 1) > 0.36) return 0x6fb14c;
      if (h > W - 0.05) return 0xf7e9be;
      if (h > W - 0.5) return reef > 0.72 ? 0x6fa88a : 0xe9e6bd;
      if (h > 0.62) return reef > 0.6 ? 0x3f8f86 : 0x9fd0b4;
      return reef > 0.62 ? 0x155a78 : 0x1f7f9c;
    } });
    for (let k = 0; k < 34; k++) {                               // coral heads and weed
      const x = (hs(k, 1) - 0.5) * 12.8, z = (hs(k, 2) - 0.5) * 12.8, h = bedH(x, z);
      if (h > W - 0.4) continue;
      const r = 0.14 + hs(k, 3) * 0.2;
      root.add(blob(r, [0xe0707f, 0x8a6fb0, 0xe8a04a, 0x4fae9a][k % 4], x, TY + h + r * 0.4, z));
    }
    {                                                            // an old rowing boat on the bottom, by the front glass
      const wreck = grp(3.4, by(3.4, 6.1) + 0.12, 6.15, 0.35);
      wreck.add(box(0.95, 0.07, 0.36, 0x6b4a33, 0, 0, 0), box(0.95, 0.18, 0.05, 0x7d5a3e, 0, 0.09, 0.18), box(0.95, 0.18, 0.05, 0x7d5a3e, 0, 0.09, -0.18), box(0.06, 0.18, 0.36, 0x7d5a3e, -0.46, 0.09, 0), box(0.16, 0.04, 0.36, 0x7d5a3e, 0.1, 0.13, 0));
      wreck.rotation.z = 0.2;
      root.add(wreck);
    }
    const seaGeo = new THREE.BoxGeometry(2 * S - 0.03, W, 2 * S - 0.03, 15, 1, 15);
    { const p = seaGeo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) + (hash2(Math.round(p.getX(i) * 10), Math.round(p.getZ(i) * 10)) - 0.5) * 0.07); }
    const seaMat = new THREE.MeshStandardMaterial({ color: 0x0a9fc0, roughness: 0.3, metalness: 0, flatShading: true, transparent: true, opacity: 0.5 });
    root.add(lit(seaGeo, seaMat, 0, (SEA + TY) / 2, 0));

    // ---- the cay: crag and palms to the west, the village and its tower to the east
    const LAND = SEA + 0.32;
    root.add(cyl(0.5, 0.85, 2.0, 6, 0x93a0ad, -2.5, LAND + 0.8, -3.1), cyl(0.34, 0.62, 1.4, 6, 0x848f9c, -1.75, LAND + 0.5, -3.3), blob(0.3, 0x93a0ad, -3.4, LAND, -2.0), blob(0.4, 0x5fa845, -2.5, LAND + 1.85, -3.1));
    for (const [x, z, r, c] of [[-3.0, -2.3, 0.55, 0x4fa23f], [-1.7, -2.5, 0.5, 0x5fb244], [-0.9, -3.6, 0.55, 0x4fa23f], [2.4, -3.2, 0.4, 0x5fb244]]) {
      const b = blob(r, c, x, LAND + r * 0.3, z, 0.12, 0.25); b.scale.y = 0.75; root.add(b);
    }
    const house = (x, z, w, h, d, wall, ry) => {
      const o = grp(x, LAND - 0.06, z, ry);
      o.add(box(w, h, d, wall, 0, h / 2, 0, 0.05), pyr(w * 1.22, 0.32, d * 1.22, 0xd2603a, 0, h, 0), box(0.16, 0.3, 0.03, 0x3a6f8a, -w * 0.18, 0.17, d / 2 + 0.01));
      for (const [wx, wy] of [[w * 0.22, h * 0.4], [-w * 0.18, h * 0.75], [w * 0.22, h * 0.75]]) if (wy < h - 0.12 && !(wy < 0.4 && wx < 0)) o.add(box(0.12, 0.15, 0.03, 0x2f5a72, wx, wy, d / 2 + 0.01));
      root.add(o);
    };
    house(-0.35, -2.6, 0.85, 0.8, 0.7, 0xf7efe0, 0.1); house(0.55, -1.85, 0.8, 0.6, 0.62, 0xf3d9a8, -0.1); house(1.75, -1.95, 0.75, 0.72, 0.65, 0xf0b9a0, -0.25); house(0.5, -3.5, 0.9, 1.0, 0.7, 0xf7efe0, 0);
    {                                                            // race tower
      const TX = 1.45, TZ = -2.95;
      root.add(box(0.62, 2.5, 0.62, 0xf3e6cc, TX, LAND + 1.2, TZ, 0.05), box(0.8, 0.09, 0.8, 0xd8b98a, TX, LAND + 2.48, TZ), box(0.5, 0.5, 0.5, 0x2f5a72, TX, LAND + 2.75, TZ), pyr(0.9, 0.7, 0.9, 0xd2603a, TX, LAND + 3.0, TZ));
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) root.add(box(0.1, 0.5, 0.1, 0xf3e6cc, TX + a * 0.27, LAND + 2.75, TZ + b * 0.27));
      const face = fMesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 12), 0xfffaf0, 0.02); face.rotation.x = Math.PI / 2; face.position.set(TX, LAND + 2.0, TZ + 0.32);
      root.add(face, box(0.03, 0.15, 0.02, 0x2a2a34, TX, LAND + 2.05, TZ + 0.35), box(0.11, 0.03, 0.02, 0x2a2a34, TX + 0.04, LAND + 2.0, TZ + 0.35));
    }
    const palm = (x, z, s, lean, y = LAND - 0.05) => {
      const p = grp(x, y, z);
      p.add(cyl(0.06 * s, 0.11 * s, 2.3 * s, 5, 0x8a6242, 0, 1.15 * s, 0));
      for (let k = 0; k < 7; k++) for (const [len, off, droop] of [[0.62, 0, 0.22], [0.55, 0.58, 0.85]]) {
        const fg = new THREE.BoxGeometry((off ? 0.16 : 0.22) * s, 0.04 * s, len * s);
        fg.translate(0, 0, len * 0.5 * s); fg.rotateX(droop); fg.translate(0, off ? -Math.sin(0.22) * off * s : 0, off * s);
        const f = fMesh(fg, k % 2 ? 0x3b8a3a : 0x55ab42, 0.12);
        f.position.y = 2.3 * s; f.rotation.y = k / 7 * Math.PI * 2 + s;
        p.add(f);
      }
      p.add(blob(0.09 * s, 0x7a4a2c, 0.08 * s, 2.2 * s, 0.06 * s), blob(0.09 * s, 0x7a4a2c, -0.07 * s, 2.18 * s, 0.05 * s));
      p.rotation.z = lean;
      return p;
    };
    root.add(palm(-3.3, -1.5, 1, 0.16), palm(-1.2, -1.35, 0.8, -0.1), palm(-2.2, -1.2, 0.68, 0.08), palm(2.7, -2.3, 0.85, -0.18), palm(5.0, -5.0, 0.8, -0.12, SEA + 0.02));
    // parasols on the beach
    for (const [x, z, c] of [[-2.9, -0.75, 0xe0453a], [1.7, -0.85, 0xffcf3a], [2.4, -1.25, 0x2f8fd0]]) root.add(cyl(0.02, 0.02, 0.6, 4, 0xe9e2d2, x, SEA + 0.4, z), fMesh(new THREE.ConeGeometry(0.36, 0.18, 8), c, 0.25).translateX(x).translateY(SEA + 0.72).translateZ(z));

    // ---- the jetty, the chequered line, the committee boat at its far end
    const JX = -1.6, LINE = [1.75, 5.55], ZS = 3.75;
    root.add(box(0.62, 0.08, 2.7, 0x9a6a40, JX, SEA + 0.24, 0.35), box(1.7, 0.08, 0.7, 0x9a6a40, JX, SEA + 0.241, 1.45));
    for (const z of [-0.5, 0.5, 1.7]) for (const s of [-1, 1]) root.add(cyl(0.045, 0.045, 0.9, 5, 0x5a3a22, JX + s * (z > 1 ? 0.78 : 0.27), SEA - 0.1, z));
    bunting(root, JX - 0.8, SEA + 1.15, 1.15, JX + 0.8, SEA + 1.15, 1.15, 8, [0xe0453a, 0xfff6e0, 0x2f7a4a], 0.12);
    for (const s of [-1, 1]) root.add(cyl(0.025, 0.025, 1.0, 5, 0xf4f1e8, JX + s * 0.8, SEA + 0.7, 1.15));
    for (let k = 0; k < 13; k++) for (let j = 0; j < 2; j++) root.add(box(0.26, 0.05, 0.27, (k + j) % 2 ? 0x22242c : 0xffffff, JX + (j - 0.5) * 0.26, SEA + 0.045, LINE[0] + 0.16 + k * 0.29, 0.02));
    const boat = (x, z, ry, hull, s = 1) => {
      const b = grp(x, SEA, z, ry); b.scale.setScalar(s);
      b.add(box(0.5, 0.2, 1.0, hull, 0, 0.08, 0), box(0.34, 0.2, 0.26, hull, 0, 0.09, 0.58), box(0.54, 0.05, 1.04, 0xf4ead0, 0, 0.19, 0), box(0.38, 0.03, 0.8, 0x8a5a34, 0, 0.215, 0));
      return b;
    };
    const yacht = grp(-5.3, SEA, -4.4, 0.6);
    yacht.add(box(0.56, 0.28, 1.8, 0xf9f7f1, 0, 0.05, 0), box(0.58, 0.06, 1.7, 0x1d3f6b, 0, 0.1, 0, 0.03), box(0.32, 0.17, 0.6, 0xf9f7f1, 0, 0.27, 0.2), cyl(0.024, 0.032, 2.5, 5, 0xe9e2d2, 0, 1.4, -0.2), box(0.05, 0.06, 1.0, 0x1d3f6b, 0, 0.55, 0.28));
    const sail = new THREE.BufferGeometry();
    sail.setAttribute("position", new THREE.Float32BufferAttribute([0, 0.62, -0.16, 0, 2.55, -0.18, 0, 0.62, 0.75, 0, 0.62, 0.75, 0, 2.55, -0.18, 0, 0.62, -0.16, 0, 0.35, -0.95, 0, 2.3, -0.24, 0, 0.6, -0.28, 0, 0.6, -0.28, 0, 2.3, -0.24, 0, 0.35, -0.95], 3)); sail.computeVertexNormals();
    yacht.add(fMesh(sail, 0xfff8ea, 0.05));
    const boats = [boat(JX, 6.05, Math.PI / 2, 0x2f6f9a), boat(3.1, -0.3, 0.9, 0xf0b040, 0.85), yacht];
    boats.forEach(b => root.add(fuse(b)));

    // ---- two race pylons, a lamp on each
    const PYL = [[4.7, 1.2], [-4.7, 1.2]];
    const beacon = new THREE.MeshStandardMaterial({ color: 0x15151a, emissive: 0xffb84d, emissiveIntensity: 1.6, flatShading: true });
    const lamps = flock(new THREE.IcosahedronGeometry(0.2, 0), 2, beacon); lamps.mesh.userData.noShadow = true; root.add(lamps.mesh);
    PYL.forEach(([x, z]) => {
      root.add(box(1.1, 0.26, 1.1, 0x24313c, x, SEA + 0.05, z), box(0.95, 0.04, 0.95, 0xd8b98a, x, SEA + 0.2, z));
      for (let k = 0; k < 5; k++) root.add(cyl(0.24 - k * 0.026, 0.266 - k * 0.026, 0.66, 8, k % 2 ? 0xffffff : 0xd8332e, x, SEA + 0.54 + k * 0.66, z, 0.04));
    });

    // ---- the flying boats: nose along -z
    const propMat = new THREE.MeshBasicMaterial({ color: 0xf4e6c0, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false });
    const flyingBoat = (c, trim, fin, size) => {
      const out = dyn(new THREE.Group()), body = new THREE.Group();
      const nacelle = cyl(0.13, 0.15, 0.6, 7, 0x3a352e, 0, 0.62, -0.1); nacelle.rotation.x = Math.PI / 2;
      const bow = cyl(0.1, 0.26, 0.5, 4, c, 0, 0.0, -1.18); bow.rotation.set(-Math.PI / 2, Math.PI / 4, 0, "XYZ"); bow.scale.set(0.95, 1, 0.8);
      body.add(box(0.38, 0.32, 1.3, c, 0, 0, -0.32), box(0.28, 0.24, 0.8, c, 0, 0.06, 0.68), box(0.32, 0.12, 1.4, trim, 0, -0.19, -0.35), bow,
        box(2.9, 0.08, 0.58, c, 0, 0.2, -0.2), box(0.34, 0.085, 0.585, trim, -1.0, 0.2, -0.2, 0.03), box(0.34, 0.085, 0.585, trim, 1.0, 0.2, -0.2, 0.03),
        nacelle, box(0.05, 0.36, 0.05, 0x6e4426, -0.14, 0.4, -0.1), box(0.05, 0.36, 0.05, 0x6e4426, 0.14, 0.4, -0.1),
        box(0.06, 0.52, 0.2, fin[0], 0, 0.4, 0.82, 0.03), box(0.06, 0.52, 0.14, fin[1], 0, 0.4, 0.99, 0.03), box(0.06, 0.52, 0.14, fin[2], 0, 0.4, 1.13, 0.03),
        box(1.05, 0.05, 0.34, c, 0, 0.24, 0.98), box(0.14, 0.12, 0.44, trim, -1.25, -0.08, -0.2), box(0.14, 0.12, 0.44, trim, 1.25, -0.08, -0.2),
        box(0.04, 0.26, 0.04, 0x6e4426, -1.25, 0.06, -0.2), box(0.04, 0.26, 0.04, 0x6e4426, 1.25, 0.06, -0.2),
        box(0.16, 0.15, 0.16, 0xd9a06b, 0, 0.24, -0.78), box(0.18, 0.08, 0.18, 0x5a3a26, 0, 0.32, -0.77), box(0.26, 0.1, 0.03, 0xbfe6f0, 0, 0.22, -0.94));
      bake(body);
      body.add(lit(new THREE.CircleGeometry(0.42, 12), propMat, 0, 0.62, 0.22));
      out.add(body); out.scale.setScalar(size); out.rotation.order = "YXZ";
      root.add(out);
      return out;
    };
    const hero = flyingBoat(0xd02327, 0xf7ecc8, [0x2f7a4a, 0xf7f4ec, 0xd02327], 1.22);
    const rivals = [flyingBoat(0x2368b8, 0xf4f1e8, [0xf4f1e8, 0x2368b8, 0xf4f1e8], 0.92), flyingBoat(0xf2b62c, 0x3a352e, [0x3a352e, 0xf2b62c, 0x3a352e], 0.92)];

    // ---- the race, worked out once and looked up afterwards. table: x, y, z, heading, climb, bank
    function table(curve, M, secs, pace, closed) {
      const out = new Float32Array((M + 1) * 6), dist = [0], v = new THREE.Vector3(), yaws = [], steps = [];
      for (let k = 1; k <= M; k++) dist.push(dist[k - 1] + pace((k - 0.5) / M * secs));
      curve.arcLengthDivisions = 900;
      for (let k = 0; k <= M; k++) { curve.getPointAt(Math.min(1, dist[k] / dist[M]), v); out.set([v.x, v.y, v.z], k * 6); }
      const wrap = k => closed ? (k + M) % M : Math.min(M, Math.max(0, k));
      for (let k = 0, last = -Math.PI / 2; k <= M; k++) {
        const a = wrap(k - 3) * 6, b = wrap(k + 3) * 6, dx = out[b] - out[a], dy = out[b + 1] - out[a + 1], dz = out[b + 2] - out[a + 2], flat = Math.hypot(dx, dz);
        let yaw = flat > 1e-3 ? Math.atan2(-dx, -dz) : last;
        yaw += Math.round((last - yaw) / (Math.PI * 2)) * Math.PI * 2; steps.push(yaw - last); last = yaw; yaws.push(yaw);
        out[k * 6 + 3] = yaw; out[k * 6 + 4] = flat > 1e-3 ? Math.atan2(dy, flat) : 0;
      }
      steps[0] = closed ? steps[M] : 0;
      for (let k = 0; k <= M; k++) {
        let sum = 0; for (let j = -12; j <= 12; j++) sum += closed ? steps[(k + j + M) % M] : steps[k + j] || 0;
        out[k * 6 + 5] = Math.max(-1.0, Math.min(1.0, sum / 25 / (secs / M) * 0.5));
      }
      return out;
    }
    const at = (tab, M, u, o) => {                               // u 0..1 along the table
      const q = Math.min(M - 0.001, Math.max(0, u * M)), i = Math.floor(q), f = q - i;
      for (let j = 0; j < 6; j++) o[j] = tab[i * 6 + j] + (tab[i * 6 + 6 + j] - tab[i * 6 + j]) * f;
      return o;
    };
    const V = a => new THREE.Vector3(...a);
    const LOOP = 18, GO = 1.4, FLY = 15.4, SIT = SEA + 0.2, STOP = 0.6;
    const M1 = 460, M2 = 200;
    const trip = table(new THREE.CatmullRomCurve3([[STOP, SIT, ZS], [1.4, SIT, ZS], [2.8, SIT + 0.04, ZS], [4.6, 1.9, 3.4], [6.3, 2.8, 1.5], [5.6, 3.5, -1.6], [2.8, 4.4, -4.9], [-1.0, 4.9, -5.6], [-4.8, 4.4, -3.9], [-6.4, 3.5, 0.3], [-4.7, 2.9, 3.2],
      [-0.4, 2.5, 3.9], [4.1, 2.4, 3.3], [6.0, 2.7, 1.2], [5.0, 3.3, -1.8], [2.5, 4.2, -4.6], [-1.0, 4.6, -5.2], [-4.6, 4.1, -3.7], [-6.2, 3.2, 0.4], [-5.2, 1.95, 2.9], [-3.6, SIT + 0.12, ZS], [-2.6, SIT, ZS], [-1.0, SIT, ZS], [STOP, SIT, ZS]].map(V), false, "centripetal"), M1, FLY,
      s => { const left = FLY - s; return (0.06 + 0.94 * smooth(s / 2.6)) * smooth(s / 0.4) * (left < 2.2 ? 0.02 + 0.98 * Math.sin(left / 2.2 * Math.PI / 2) : 1); }, false);
    const lap = table(new THREE.CatmullRomCurve3([[0, 4.5, 4.7], [4.6, 4.5, 4.1], [7.0, 5.0, 1.0], [5.9, 5.7, -2.6], [2.8, 6.2, -5.6], [-1.0, 6.4, -6.3], [-5.0, 6.0, -4.7], [-7.1, 5.3, 0.2], [-4.9, 4.7, 4.0]].map(V), true, "centripetal"), M2, LOOP / 2, () => 1, true);
    lap.set([lap[0], lap[1], lap[2], lap[M2 * 6 - 3], lap[4], lap[5]], M2 * 6);
    let up = 0, down = 0;                                        // seconds into the trip when she leaves the water and meets it again
    for (let k = 0; k <= M1; k++) if (trip[k * 6 + 1] > SIT + 0.1) { if (!up) up = k / M1 * FLY; down = k / M1 * FLY; }

    // foam: her wake, the splash, small crests over the lagoon
    const white = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x6f8f9a, flatShading: true });
    const NW = 44, wake = flock(new THREE.CylinderGeometry(0.25, 0.25, 0.025, 6), NW, white), drops = flock(new THREE.OctahedronGeometry(0.15, 0), 34, white), crests = flock(new THREE.BoxGeometry(0.5, 0.012, 0.045), 30, white);
    for (const f of [wake, drops, crests]) { f.mesh.userData.noShadow = true; root.add(f.mesh); }
    const crestAt = [];
    for (let k = 0; k < 200 && crestAt.length < 30; k++) { const x = (hs(k, 11) - 0.5) * 12.4, z = (hs(k, 12) - 0.5) * 12.4; if (bedH(x, z) < W - 0.36 && Math.abs(z - ZS) > 0.5) crestAt.push([x, z]); }
    // surf breathing round the cay
    const surf = lit((() => { const N = 44, p = []; const R = (a, w) => { let r = 2; for (let q = 0; q < 60; q++) { const x = CX + Math.cos(a) * r * 1.6, z = CZ + Math.sin(a) * r; if (bedH(x, z) < W - 0.03) break; r += 0.05; } r += w; return [CX + Math.cos(a) * r * 1.6, 0, CZ + Math.sin(a) * r]; };
      for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2, b = (k + 1) / N * Math.PI * 2, A = R(a, 0.0), B = R(b, 0.0), C = R(a, 0.13), D = R(b, 0.13); p.push(...A, ...B, ...C, ...B, ...D, ...C); }
      const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); q.computeVertexNormals(); return q; })(),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }), 0, SEA + 0.05, 0);
    root.add(surf);

    // ---- company: the crowd, gulls, a dolphin pair, a shoal by the front glass
    const crowdAt = [[JX - 0.55, 1.55], [JX - 0.15, 1.65], [JX + 0.28, 1.5], [JX + 0.62, 1.62], [JX + 0.05, 0.75], [0.6, -0.95], [1.05, -1.1], [-2.6, -0.65]];
    const crowd = troupe([...crowdAt.map((_, k) => ({ shirt: [0xe0453a, 0xfff2d8, 0x2f7a4a, 0xffcf3a, 0x5a8fd0, 0xf08ab0, 0xe0453a, 0x8f6fe0][k], trousers: [0x2a3a5a, 0xf0e6d0, 0x4a3a30][k % 3], hat: k % 3 ? null : 0xf7e6b0, s: 0.68 })), { shirt: 0xffffff, trousers: 0x24313c, hat: 0xe0453a, s: 0.72 }, { shirt: 0x2f6f9a, hat: 0xf7e6b0, s: 0.66 }]);
    root.add(crowd.mesh);
    const flag = grp(JX - 0.12, SEA + 0.75, 6.05);
    flag.add(cyl(0.014, 0.014, 0.75, 4, 0xe9e2d2, 0, 0.35, 0));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) flag.add(box(0.12, 0.12, 0.02, (i + j) % 2 ? 0x22242c : 0xffffff, 0.07 + i * 0.12, 0.46 + j * 0.12, 0, 0.02));
    root.add(fuse(flag));
    const gullG = new THREE.BufferGeometry();
    gullG.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.1, 0, 0, 0.12, 0.34, 0.1, 0.05, 0, 0, 0.12, 0, 0, -0.1, -0.34, 0.1, 0.05, 0, 0, 0.12, 0, 0, -0.1, 0.34, 0.1, 0.05, 0, 0, -0.1, 0, 0, 0.12, -0.34, 0.1, 0.05], 3)); gullG.computeVertexNormals();
    const gulls = flock(fMesh(gullG, 0xffffff, 0.05).geometry, 4); root.add(gulls.mesh);
    const dol = new THREE.Group(), dBody = fMesh(new THREE.SphereGeometry(1, 7, 5), 0x8fb4c8, 0.1); dBody.scale.set(0.18, 0.19, 0.52);
    const fin = fMesh(new THREE.ConeGeometry(0.08, 0.2, 4), 0x6d97b0, 0.1); fin.position.set(0, 0.2, -0.05); fin.rotation.x = -0.5;
    dol.add(dBody, fin, box(0.08, 0.07, 0.2, 0x6f9fb8, 0, -0.02, 0.48), box(0.36, 0.03, 0.14, 0x6d97b0, 0, 0, -0.48));
    const dolphins = flock(bake(dol).children[0].geometry.rotateY(Math.PI / 2), 2); root.add(dolphins.mesh);
    const fishG = new THREE.ConeGeometry(0.06, 0.24, 4); fishG.rotateZ(-Math.PI / 2); fishG.scale(1, 1, 0.5);
    const fish = flock(fMesh(fishG, 0xffb43a, 0.2).geometry, 9); fish.mesh.userData.noShadow = true; root.add(fish.mesh);

    const o = new Array(6), o2 = new Array(6);
    const pose = (p, a, f) => { p.position.set(a[0], a[1], a[2]); p.rotation.set(a[4], a[3], a[5]); };
    return {
      group: root,
      animate(t) {
        const T = ((t + 1) % LOOP + LOOP) % LOOP, f = T - GO, wet = f < up || f > down;
        // the red boat
        if (f >= 0 && f <= FLY) at(trip, M1, f / FLY, o); else at(trip, M1, 0, o);
        const hx = o[0], hz = o[2];
        if (wet) {                                               // riding the swell; nose up as she gathers way
          const rest = f < 0 || f > FLY ? 1 : 0, run = f > 0 && f < up ? smooth(f / 1.2) * smooth((up + 0.2 - f) / 0.8) : 0;
          const slap = f > down ? f - down : 99;
          o[1] += Math.sin(t * 1.9) * 0.025 + run * 0.05 + Math.abs(Math.sin(slap * 5)) * 0.16 * Math.exp(-slap * 2.6) * (slap < 9 ? 1 : 0);
          o[4] = run * 0.13 + rest * Math.sin(t * 1.5) * 0.02 + (slap < 9 ? 0.12 * Math.exp(-slap * 1.6) : 0); o[5] = Math.sin(t * 1.2) * 0.025; o[3] = -Math.PI / 2;
        }
        pose(hero, o); const hy = o[1];
        const revs = f > FLY || f < -1.2 ? 4 : 30;
        propMat.opacity = 0.3 + 0.08 * Math.sin(t * revs);
        // the rivals go round and round, a little higher and a little wider
        rivals.forEach((r, k) => {
          at(lap, M2, fract((T - (GO + FLY - 0.7) - k * 0.95) / (LOOP / 2)), o2);
          o2[1] += Math.sin(t * 1.1 + k * 2) * 0.12 + k * 0.35; o2[5] += Math.sin(t * 1.4 + k) * 0.05;
          pose(r, o2);
        });

        // wake: each patch was laid when she was there
        for (let k = 0; k < NW; k++) {
          const lay = Math.floor(f / 0.09) * 0.09 - k * 0.09, age = f - lay, side = k % 2 ? 1 : -1;
          const ok = lay > 0.15 && lay < FLY - 0.3 && (lay < up || lay > down) && age < 2.6;
          if (!ok) { wake.set(k, 0, SEA - 1, 0, 0, 0, 0, 0); continue; }
          at(trip, M1, lay / FLY, o2);
          const u = age / 2.6;
          wake.set(k, o2[0] - 1.1, SEA + 0.05, o2[2] + side * (0.16 + u * 0.75), 0, k, 0, (0.7 + u * 1.3) * (1 - u) * 1.3);
        }
        wake.done();
        // spray: a fan on touchdown, a smaller one as she gets going
        for (let k = 0; k < 34; k++) {
          const first = k > 21, life = 0.8 + hs(k, 5) * 0.35, born = first ? 0.7 + hs(k, 8) * (up - 0.9) : down + hs(k, 8) * 0.35, u = (f - born) / life;
          if (u <= 0 || u >= 1) { drops.set(k, 0, SEA - 1, 0, 0, 0, 0, 0); continue; }
          at(trip, M1, born / FLY, o2);
          const side = k % 2 ? 1 : -1, p = first ? 0.55 : 1;
          drops.set(k, o2[0] - 0.3 + (first ? -0.6 : 1.6) * u + hs(k, 6) * 0.5, SEA + 0.05 + 4 * u * (1 - u) * (0.5 + hs(k, 7) * 0.9) * p, o2[2] + side * (0.25 + u * (0.6 + hs(k, 9)) * 1.3 * p), t * 6, k, 0, (1 - u * 0.7) * (0.8 + hs(k, 3)) * p);
        }
        drops.done();
        crestAt.forEach(([x, z], k) => { const u = fract(t * 0.11 + hs(k, 14)); crests.set(k, x + u * 0.7, SEA + 0.045, z + u * 0.15, 0, -0.25 + hs(k, 15) * 0.4, 0, Math.sin(u * Math.PI) * (0.6 + hs(k, 16) * 0.6)); });
        crests.done();
        surf.material.opacity = 0.42 + Math.sin(t * 1.1) * 0.2;

        // the crowd turns to follow her; the jetty goes up when she crosses the line
        const cheer = smooth((f - down) * 2) * smooth((FLY + 3.4 - f) * 1.2);
        const send = smooth((f + 0.4) * 2.5) * smooth((3.0 - f) * 1.5);
        crowdAt.forEach(([x, z], k) => {
          const c = Math.max(cheer, k % 3 === 0 ? send * 0.8 : 0), hop = cheer > 0.4 ? Math.abs(Math.sin(t * 6.3 + k * 1.7)) * 0.14 * (k % 4 ? 1 : 0.4) : 0;
          crowd.set(k, x, (k < 5 ? SEA + 0.28 : Math.max(SEA, by(x, z)) - 0.01) + hop, z, Math.atan2(hx - x, hz - z), 0, 0, c * (2.6 + Math.sin(t * 9 + k * 2.1) * 0.4));
        });
        const bob = boats.map((b, k) => { const y = SEA + Math.sin(t * 1.3 + k * 1.9) * 0.03 + (k === 0 ? Math.sin((f - down) * 5) * 0.05 * Math.exp(-Math.max(0, f - down) * 0.7) * (f > down ? 1 : 0) : 0); b.position.y = y; b.rotation.z = Math.sin(t * 1.0 + k) * (k === 2 ? 0.05 : 0.03); return y; });
        crowd.set(8, JX + 0.05, bob[0] + 0.22, 6.05, Math.PI + 0.5, 0, 0, 1.4 + cheer * 1.0);
        crowd.set(9, 3.1, bob[1] + 0.18, -0.3, Math.atan2(hx - 3.1, hz + 0.3), 0, 0, Math.max(cheer, send) * 2.4);
        crowd.done();
        flag.position.y = bob[0] + 0.55;
        flag.rotation.set(0, 0.2 + Math.sin(t * 2) * 0.1, 0.35 + cheer * Math.sin(t * 7) * 0.65);

        for (let k = 0; k < 4; k++) { const a = -t * (0.35 + k * 0.03) + k * 1.7, r = 1.5 + k * 0.45; gulls.set(k, -2.2 + Math.cos(a) * r, 5.0 + k * 0.35 + Math.sin(t * 0.8 + k) * 0.25, -2.6 + Math.sin(a) * r, 0, Math.PI - a, -0.3 + Math.sin(t * 7 + k) * 0.12 * Math.max(0, Math.sin(t * 0.7 + k * 2)), 1); }
        gulls.done();
        for (let k = 0; k < 2; k++) {                            // the dolphins jump along with the take-off run
          const u = (f - 1.3 - k * 0.32) / 1.25, x = 1.6 + k * 0.35 + u * 2.6, z = 5.55 + k * 0.45;
          const on = u > -0.25 && u < 1.25;
          dolphins.set(k, x, on ? SEA - 0.35 + 5.8 * u * (1 - u) : SEA - 0.8, z, 0, 0, Math.atan2((1 - 2 * u) * 5.8, 2.6), on ? smooth(Math.min(u + 0.25, 1.25 - u) * 4) : 0);
        }
        dolphins.done();
        for (let k = 0; k < 9; k++) { const a = t * 0.35 + k * 0.17; const x = Math.sin(a) * 4.6, dir = Math.cos(a) >= 0 ? 0 : Math.PI; fish.set(k, x, SEA - 0.55 - hs(k, 1) * 0.3 + Math.sin(t * 2 + k) * 0.04, 6.3 + (hs(k, 2) - 0.5) * 0.6, 0, dir + Math.sin(t * 6 + k) * 0.2, 0, 0.8 + hs(k, 4) * 0.6); }
        fish.done();
        PYL.forEach(([x, z], k) => lamps.set(k, x, SEA + 3.68, z, 0, t, 0, 1)); lamps.done();
        beacon.emissiveIntensity = 1.3 + Math.sin(t * 4) * 0.8;
      }
    };
  }
