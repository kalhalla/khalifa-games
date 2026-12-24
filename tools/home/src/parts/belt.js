  // HEAVY CARAT (Belt Runners until 24 Dec 2026) — three miners harpoon a giant cut diamond, heave it out of its asteroid and haul it into the ship's open port.
  // A stray rock cuts one of the ropes on the way. Nothing here weighs anything, so nothing starts or stops in a hurry.
  function buildBelt() {
    const g = new THREE.Group();
    const LOOP = 24, TAU = Math.PI * 2, rnd = k => fract(Math.sin(k * 91.7) * 43758.5453), mix = (a, b, u) => a + (b - a) * u, V = (x, y, z) => new THREE.Vector3(x, y, z);
    const span = (t, a, b) => smooth((t - a) / (b - a));
    const ORANGE = 0xe8622a, WHITE = 0xd4d8e4, DARK = 0x2a2d38;
    const meld = (...parts) => { const o = new THREE.Group(); o.add(...parts); bake(o); return o.children[0].geometry; };

    // ---- no ground: a handful of asteroids hanging together. Two are lived on, with their tops cut flat: the yard and the lookout ----
    const SX = 3.1, SY = 3.75, SZ = -1.0;                                    // where the ship holds station
    const boulder = (seed, detail, hex, [sx, sy, sz], flat = 9) => {          // a lumpy, cratered rock about one across; flat: the height its top is cut at
      const geo = new THREE.IcosahedronGeometry(1, detail), p = geo.attributes.position, n = p.count, cols = new Float32Array(n * 3), c = new THREE.Color(), q = V(0, 0, 0);
      const pits = Array.from({ length: 9 }, (_, k) => { const y = 1 - 2 * (k + 0.5) / 9, w = Math.sqrt(1 - y * y), a = k * 2.399963 + seed; return [V(Math.cos(a) * w, y, Math.sin(a) * w), 0.24 + rnd(k + seed) * 0.26]; });
      for (let i = 0; i < n; i++) {
        q.fromBufferAttribute(p, i).normalize();
        let d = 1 + Math.sin(q.x * 2.4 + seed) * 0.14 + Math.sin(q.y * 3.3 + q.z * 2 + seed * 2) * 0.11 + Math.sin(q.z * 5.1 + q.x * 4 + seed) * 0.05, sh = 1;
        for (const [o, r] of pits) { const u = q.angleTo(o) / r; if (u < 1.35) { d += (u < 1 ? (u * u - 1) * r * 0.42 : 0) + Math.max(0, 1 - Math.abs(u - 1.05) / 0.3) * r * 0.1; sh *= u < 1 ? 0.66 + 0.34 * u * u : 1.1; } }
        q.multiplyScalar(d); q.set(q.x * sx, q.y * sy, q.z * sz);
        if (q.y > flat) { q.y = flat + (q.y - flat) * 0.05; sh = 1.12; }
        p.setXYZ(i, q.x, q.y, q.z);
        c.setHex(hex).multiplyScalar(sh * (0.92 + fract(Math.sin(Math.floor(i / 3) * 12.9898) * 43758.5453) * 0.16)); cols.set([c.r, c.g, c.b], i * 3);
      }
      geo.setAttribute("color", new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
      return geo;
    };
    const stand = (x, y, z, geo) => { const m = new THREE.Mesh(geo, facetMat); m.position.set(x, y, z); g.add(m); };
    stand(4.5, -0.55, 3.8, boulder(2.2, 7, 0x8d7f93, [2.75, 2.2, 2.35], 1.5));
    stand(-3.7, -1.6, 3.5, boulder(5.1, 6, 0x927f6a, [1.9, 1.75, 1.7], 1.2));
    // the rest just drift: one rock, seven sizes, no two turned alike
    const DRIFT = [[0.5, -0.7, -0.6, 1.25], [-1.2, -2.6, -3.6, 1.7], [6.6, 0.9, -4.2, 1.1], [0.7, -2.3, 3.4, 0.8], [-6.7, 0.7, 0.9, 0.85], [-5.6, 6.9, -4.6, 1.15], [7.4, 5.6, 1.0, 0.6]];
    const drifters = flock(boulder(8.4, 4, 0x7d7488, [1.15, 0.85, 1]), DRIFT.length);
    g.add(drifters.mesh);

    const yard = grp(4.5, 1.0, 3.7, -0.12);
    yard.add(box(2.9, 0.12, 1.9, 0x4a4664, 0, 0.03, 0, 0.05), box(2.7, 0.02, 0.1, 0xffcf3a, 0, 0.1, 0.85, 0));
    for (let k = 0; k < 3; k++) yard.add(cyl(0.3, 0.36, 0.2, 8, DARK, -0.95 + k * 0.72, 0.18, 0.2), cyl(0.2, 0.24, 0.06, 8, 0xffcf3a, -0.95 + k * 0.72, 0.3, 0.2));   // stands for the haul so far
    yard.add(box(0.5, 0.5, 0.5, ORANGE, 1.05, 0.34, -0.45), box(0.42, 0.42, 0.42, WHITE, 1.1, 0.8, -0.42), box(0.46, 0.46, 0.46, 0x5fae8a, 0.45, 0.32, -0.55), box(0.52, 0.05, 0.52, DARK, 1.05, 0.36, -0.45, 0));
    g.add(yard);
    // the lookout: a hut with a dish on the lower rock
    const hut = grp(-3.55, -0.42, 3.35, 0.55);
    hut.add(cyl(0.75, 0.8, 0.6, 8, WHITE, 0, 0.3, 0), cyl(0.35, 0.76, 0.4, 8, ORANGE, 0, 0.8, 0), box(0.4, 0.46, 0.2, DARK, 0, 0.25, 0.7), cyl(0.04, 0.05, 1.9, 5, 0x8a88a0, -0.9, 0.95, -0.2));
    const dish = cyl(0.46, 0.1, 0.2, 10, WHITE, -0.9, 1.95, -0.1); dish.rotation.set(0.9, 0, 0.4); hut.add(dish);
    g.add(hut);

    // ---- the asteroid: one lumpy body with craters pressed into it, pale on the ridges and dark in the bowls ----
    const RX = -3.55, RY = 4.35, RZ = -1.35, RS1 = 0.92, OUTW = V(0.74, 0.16, 0.65).normalize();
    const rock = grp(RX, RY, RZ);
    rock.scale.setScalar(RS1);
    let nest;
    {
      const geo = new THREE.IcosahedronGeometry(1, 9), p = geo.attributes.position, q = V(0, 0, 0), n = p.count, cols = new Float32Array(n * 3), c = new THREE.Color();
      const pits = Array.from({ length: 15 }, (_, k) => { const y = 1 - 2 * (k + 0.5) / 15, w = Math.sqrt(1 - y * y), a = k * 2.399963 + 0.4; return [V(Math.cos(a) * w, y, Math.sin(a) * w), 0.2 + fract(k * 0.618) * 0.3]; }).filter(([o]) => o.angleTo(OUTW) > 0.75);
      pits.push([OUTW, 0.46]);                                                // where the diamond sits
      const form = q => {
        let d = 2.25 + Math.sin(q.x * 2.3 + 1) * 0.3 + Math.sin(q.y * 3.1 + q.z * 2) * 0.24 + Math.sin(q.z * 5.3 + q.x * 4) * 0.1 + Math.sin(q.x * 11) * Math.sin(q.y * 12) * Math.sin(q.z * 10) * 0.1, sh = 1;
        for (const [o, r] of pits) { const u = q.angleTo(o) / r; if (u < 1.35) { const bowl = u < 1 ? (u * u - 1) * r * 0.95 : 0; d += bowl + Math.max(0, 1 - Math.abs(u - 1.05) / 0.3) * r * 0.24; sh *= u < 1 ? 0.62 + 0.38 * u * u : 1.12; } }
        return [d, sh];
      };
      const set = (q, d) => q.multiplyScalar(d).multiply(V(1.15, 0.9, 1));
      for (let i = 0; i < n; i++) {
        q.fromBufferAttribute(p, i).normalize();
        const [d, sh] = form(q);
        c.setHex(0x927f6a).multiplyScalar(sh * (0.92 + fract(Math.sin(Math.floor(i / 3) * 12.9898) * 43758.5453) * 0.16)); cols.set([c.r, c.g, c.b], i * 3);
        set(q, d); p.setXYZ(i, q.x, q.y, q.z);
      }
      nest = set(OUTW.clone(), form(OUTW)[0] + 0.42);
      geo.setAttribute("color", new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
      rock.add(dyn(new THREE.Mesh(geo, facetMat)));
    }
    // blue seams, in the rock and growing on the lookout
    const gem = new THREE.OctahedronGeometry(1, 0), vein = flock(gem, 9, emis(0x35d8ff, 2.2)), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S1 = V(1, 1, 1), P = V(0, 0, 0), E = new THREE.Euler();
    vein.mesh.userData.noShadow = true;
    for (let k = 0; k < 9; k++) { const y = 1 - 2 * (k + 0.5) / 9, w = Math.sqrt(1 - y * y), a = k * 2.4 + 1.3, r = 0.13 + fract(k * 0.618) * 0.12; vein.mesh.setMatrixAt(k, M.compose(P.set(Math.cos(a) * w * 2.45, y * 1.95, Math.sin(a) * w * 2.2), Q.setFromEuler(E.set(a, k, a * 2)), S1.set(r, r * 1.8, r))); }
    rock.add(vein.mesh);
    g.add(rock);
    for (const [cx, cy, cz, n] of [[-4.75, -0.5, 4.1, 5], [-2.6, -0.55, 4.45, 3], [2.75, 0.75, 4.75, 3]]) for (let k = 0; k < n; k++) {
      const a = k * 2.4 + cx, d = k * 0.13, h = 0.34 + rnd(k + cx) * 0.4, m = fMesh(new THREE.CylinderGeometry(0.01, 0.1, h, 5), 0x6fe0ff, 0.35);
      m.position.set(cx + Math.cos(a) * d, cy + h * 0.4, cz + Math.sin(a) * d); m.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); m.userData.flat = true; g.add(m);
    }

    // ---- the diamonds: a proper cut, table, crown and point. 0 is the one being hauled, 1 the next, then three on their stands ----
    const crown = cyl(0.42, 0.74, 0.3, 8, 0xc4f6ff, 0, 0.23, 0, 0.5), girdle = cyl(0.74, 0.72, 0.07, 8, 0xeafcff, 0, 0.045, 0, 0.2), point = cyl(0.72, 0.01, 0.86, 8, 0x4fcaf4, 0, -0.42, 0, 0.6);
    const cut = new THREE.Group(); [crown, girdle, point].forEach(m => { m.userData.flat = true; }); cut.add(crown, girdle, point); bake(cut);
    const diaMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x12a5e0, emissiveIntensity: 0.6 }), dia = flock(cut.children[0].geometry, 5, diaMat);
    dia.mesh.userData.noShadow = false;
    for (let k = 0; k < 3; k++) { P.set(-0.95 + k * 0.72, 0.62, 0.2).applyAxisAngle(V(0, 1, 0), -0.12); dia.set(2 + k, 4.5 + P.x, 1.0 + P.y, 3.7 + P.z, 0, k * 0.7, 0, 0.36); }
    g.add(dia.mesh);

    // ---- the ship: a cradle, open on one side. In its own frame the port faces +z and the engines are at -z. ----
    const RI = 1.12, RO = 1.62, GAP = 0.9, HH = 1.5, ship = dyn(grp(SX, SY, SZ));
    ship.rotation.order = "YXZ";
    const arc = (r0, r1, from, to, h, c, n = 20, v = 0.05) => {                // a curved wall; angles measured from +z
      const sh = new THREE.Shape();
      for (let i = 0; i <= n; i++) { const a = mix(from, to, i / n); i ? sh.lineTo(Math.sin(a) * r1, -Math.cos(a) * r1) : sh.moveTo(Math.sin(a) * r1, -Math.cos(a) * r1); }
      for (let i = n; i >= 0; i--) { const a = mix(from, to, i / n); sh.lineTo(Math.sin(a) * r0, -Math.cos(a) * r0); }
      const geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -h / 2, 0);
      return fMesh(geo, c, v);
    };
    const hull = new THREE.Group();
    const thin = arc(RI - 0.02, RO + 0.06, GAP, TAU - GAP, 0.16, DARK); thin.position.y = -0.18;
    hull.add(arc(RI, RO, GAP, TAU - GAP, HH, WHITE), thin);
    for (let k = 0; k < 9; k++) { const a = GAP + 0.24 + (TAU - 2 * GAP - 0.48) * k / 8, b = box(0.2, HH + 0.24, 0.24, k % 2 ? DARK : ORANGE, Math.sin(a) * RO, 0, Math.cos(a) * RO, 0.05); b.rotation.y = a; hull.add(b); }
    for (const s of [-1, 1]) { const a = s * GAP, b = box(RO - RI + 0.16, HH + 0.3, 0.26, ORANGE, Math.sin(a) * (RI + RO) / 2, 0, Math.cos(a) * (RI + RO) / 2, 0.05); b.rotation.y = a + Math.PI / 2 + Math.PI / 2; hull.add(b); }
    const BZ = -RO - 0.55;
    hull.add(box(1.35, 1.0, 1.2, WHITE, 0, 0, BZ, 0.05), cyl(0.45, 0.66, 0.6, 8, WHITE, 0, 0.8, BZ), cyl(0.2, 0.52, 0.26, 8, ORANGE, 0, 1.36, BZ), cyl(0.02, 0.03, 0.8, 4, DARK, 0.1, 1.85, BZ), cyl(1.1, 0.95, 0.14, 16, DARK, 0, -HH / 2 + 0.05, 0));
    for (const s of [-1, 1]) {
      const f = box(1.15, 0.11, 0.8, ORANGE, s * 1.05, 0.18, BZ - 0.1); f.rotation.z = s * 0.42;
      const e = cyl(0.36, 0.28, 0.95, 10, DARK, s * 0.5, -0.08, BZ - 0.85); e.rotation.x = -Math.PI / 2;
      hull.add(f, e, box(0.1, 0.5, 0.5, WHITE, s * 1.56, 0.46, BZ - 0.1));
    }
    ship.add(fuse(hull));
    // the two halves of the door live inside the hull wall until they are wanted
    const door = arc((RI + RO) / 2 - 0.13, (RI + RO) / 2 + 0.13, -GAP / 2 - 0.02, GAP / 2 + 0.02, HH * 0.86, 0xffcf3a, 7), stripe = [-0.3, 0, 0.3].map(a => { const b = box(0.13, HH * 0.88, 0.3, DARK, Math.sin(a) * 1.37, 0, Math.cos(a) * 1.37, 0); b.rotation.y = a; return b; });
    const doors = flock(meld(door, ...stripe), 2);
    ship.add(doors.mesh);
    // lamps: portholes, the bridge window, the lit walls of the port, guide lights on its lips, the engine throats
    const LAMPS = [], lampCol = [];
    const lamp = (x, y, z, ry, w, h, d, c) => { LAMPS.push(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, ry, 0)), S1.set(w, h, d)).clone()); lampCol.push(new THREE.Color(c)); };
    for (let k = 0; k < 8; k++) { const a = GAP + 0.24 + (TAU - 2 * GAP - 0.48) * (k + 0.5) / 8; lamp(Math.sin(a) * RO, 0.24, Math.cos(a) * RO, a, 0.2, 0.2, 0.08, 0xffdf9a); }
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + Math.PI / 4; lamp(Math.sin(a) * 0.5, 0.88, BZ + Math.cos(a) * 0.5, a, 0.5, 0.17, 0.1, 0xffe9b0); }
    for (let k = 0; k < 6; k++) { const a = Math.PI - 1.5 + k * 0.6; lamp(Math.sin(a) * RI, 0, Math.cos(a) * RI, a, 0.1, HH * 0.7, 0.05, 0x7fe8ff); }
    const G0 = LAMPS.length;
    for (const s of [-1, 1]) lamp(Math.sin(s * GAP) * 1.37, HH / 2 + 0.24, Math.cos(s * GAP) * 1.37, 0, 0.17, 0.17, 0.17, 0x5dff86);
    for (const s of [-1, 1]) lamp(s * 0.5, -0.08, BZ - 1.31, 0, 0.34, 0.34, 0.05, 0x7fe8ff);
    lamp(0.1, 2.27, BZ, 0, 0.1, 0.1, 0.1, 0xff5a4a);
    const lens = flock(new THREE.BoxGeometry(1, 1, 1), LAMPS.length, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    lens.mesh.userData.noShadow = true;
    LAMPS.forEach((m, i) => { lens.mesh.setMatrixAt(i, m); lens.mesh.setColorAt(i, lampCol[i]); });
    const bayMat = new THREE.MeshBasicMaterial({ color: 0x7dff9a }), bay = lit(new THREE.CylinderGeometry(RI - 0.12, RI - 0.12, 0.03, 20), bayMat, 0, -HH / 2 + 0.14, 0);
    const jets = flock(new THREE.ConeGeometry(0.26, 1.7, 8).rotateX(-Math.PI / 2).translate(0, 0, -0.85), 2, new THREE.MeshBasicMaterial({ color: 0x9fe8ff }));
    jets.mesh.userData.noShadow = true;
    ship.add(lens.mesh, bay, jets.mesh);
    g.add(ship);
    const inside = glow(0x7dffb0, 4, 5, 2);
    ship.add(inside);

    // ---- lamps at the corners of the yard, and one on the lookout: one draw ----
    const beacons = flock(new THREE.BoxGeometry(0.13, 0.15, 0.13), 5, new THREE.MeshBasicMaterial({ color: 0xffffff })), BC = new THREE.Color();
    beacons.mesh.userData.noShadow = true;
    [[3.05, 2.85], [5.95, 2.6], [3.0, 4.75], [5.95, 4.55]].forEach(([x, z], k) => beacons.set(k, x, 1.16, z));
    beacons.set(4, -4.32, 1.62, 3.7);
    for (let k = 0; k < 5; k++) beacons.mesh.setColorAt(k, BC.set(0xffcf3a));
    g.add(beacons.mesh);

    // ---- the miners ----
    const miner = c => {
      const m = new THREE.Group(), leg = (x, r) => { const l = box(0.17, 0.42, 0.18, c, x, -0.36, -0.03), b = box(0.19, 0.12, 0.26, WHITE, x, -0.58, 0.02); l.rotation.x = r; m.add(l, b); };
      leg(-0.12, 0.2); leg(0.12, -0.15);
      m.add(cyl(0.2, 0.23, 0.46, 8, c, 0, 0.05, 0), cyl(0.235, 0.235, 0.07, 8, WHITE, 0, -0.1, 0), box(0.36, 0.44, 0.2, WHITE, 0, 0.1, -0.26), box(0.12, 0.3, 0.12, DARK, -0.12, -0.1, -0.33), box(0.12, 0.3, 0.12, DARK, 0.12, -0.1, -0.33));
      const head = fMesh(new THREE.IcosahedronGeometry(0.25, 1), 0xf0f2f8, 0.08), visor = fMesh(new THREE.IcosahedronGeometry(0.19, 1), 0x1c2a4e, 0.4);
      head.position.set(0, 0.46, 0); visor.position.set(0, 0.46, 0.1); m.add(head, visor, box(0.06, 0.06, 0.06, c, 0, 0.73, 0));
      for (const s of [-1, 1]) { const a = box(0.13, 0.13, 0.4, c, s * 0.24, 0.13, 0.18), h = box(0.14, 0.14, 0.13, WHITE, s * 0.13, 0.13, 0.42); a.rotation.y = -s * 0.35; m.add(a, h); }
      const gun = cyl(0.05, 0.06, 0.4, 6, DARK, 0, 0.13, 0.55); gun.rotation.x = Math.PI / 2; m.add(gun);
      m.rotation.order = "YXZ"; m.scale.setScalar(0.92);
      return fuse(m);
    };
    const crew = [0xff8a2b, 0x8be04a, 0xff5f86].map(miner);
    g.add(...crew);
    // smooth, weightless paths through timed points: [t, x, y, z], repeating every loop
    const r = [0, 0, 0];
    const track = keys => {
      const n = keys.length, tm = i => keys[((i % n) + n) % n][0] + Math.floor(i / n) * LOOP, at = (i, a) => keys[((i % n) + n) % n][a];
      return (t, v) => {
        t = ((t % LOOP) + LOOP) % LOOP;
        let i = n - 1; while (i >= 0 && keys[i][0] > t) i--;
        const t1 = tm(i), h = tm(i + 1) - t1, u = (t - t1) / h, u2 = u * u, u3 = u2 * u;
        for (let a = 1; a < 4; a++) {
          const p0 = at(i - 1, a), p1 = at(i, a), p2 = at(i + 1, a), p3 = at(i + 2, a), m1 = (p2 - p0) / (tm(i + 1) - tm(i - 1)) * h, m2 = (p3 - p1) / (tm(i + 2) - t1) * h;
          r[a - 1] = (2 * u3 - 3 * u2 + 1) * p1 + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * p2 + (u3 - u2) * m2;
        }
        return v.set(r[0], r[1], r[2]);
      };
    };
    const FLY = [
      track([[0, -0.5, 3.5, 2.9], [2.6, -0.3, 3.6, 3.1], [5, 0.1, 3.5, 3.2], [6.6, 0.8, 3.6, 3.3], [8.9, 1.7, 3.2, 3.0], [9.8, 1.9, 2.8, 3.2], [11, 2.0, 2.9, 2.6], [13, 2.3, 2.6, 2.4], [14.8, 1.6, 2.7, 2.7], [17.5, 0.6, 3.1, 2.9], [21, -0.3, 3.3, 2.8]]),
      track([[0, -0.9, 6.3, 0.7], [2.9, -0.7, 6.4, 0.7], [5, -0.3, 6.6, 0.6], [6.6, 0.4, 6.5, 0.6], [8.9, 1.4, 6.3, 0.4], [11, 2.4, 6.4, -0.3], [13, 3.1, 6.5, -1.0], [14.8, 2.4, 6.6, 0.0], [17.5, 0.8, 6.4, 1.0], [21, -0.5, 6.2, 0.9]]),
      track([[0, 0.6, 5.1, 1.7], [2.7, 0.7, 5.0, 1.8], [5, 1.1, 5.1, 1.7], [6.6, 1.7, 5.2, 1.5], [8.9, 2.5, 5.5, 1.2], [11, 3.7, 5.3, 0.9], [13, 4.5, 5.2, 0.7], [14.8, 4.0, 5.6, 1.3], [16.0, 2.6, 5.6, 2.3], [17.2, 1.2, 5.1, 2.7], [18.6, 0.8, 4.9, 2.4], [21, 0.9, 5.0, 1.8]])];
    // each rope: when it is fired, when it bites, when it lets go
    const ROPES = [[[2.7, 3.25, 8.95, 9.35], [10.0, 10.5, 13.6, 14.4]], [[3.1, 3.6, 13.8, 14.6]], [[2.9, 3.4, 13.7, 14.5]]];
    const NSEG = 10, ropeGeo = cyl(1, 1, 1, 5, 0xffb838, 0, 0, 0, 0.1).geometry, rope = flock(ropeGeo, 3 * NSEG), tips = flock(meld(cyl(0.001, 0.13, 0.3, 6, 0xffe27a, 0, 0.05, 0), cyl(0.05, 0.05, 0.24, 5, DARK, 0, -0.18, 0)), 3);
    g.add(rope.mesh, tips.mesh);
    const flames = flock(new THREE.ConeGeometry(0.1, 0.62, 6).rotateX(Math.PI).translate(0, -0.31, 0), 6, new THREE.MeshBasicMaterial({ color: 0xffb04a }));
    flames.mesh.userData.noShadow = true;
    const NP = 30, puffs = flock(blob(0.12, 0xe8dcd4, 0, 0, 0, 0.1, 0.3).geometry, NP, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x5a4a50 }));
    puffs.mesh.userData.noShadow = true;
    g.add(flames.mesh, puffs.mesh);

    // ---- loose rock: the belt going by behind, chips from the break, and the stray with its red warning ----
    const stoneGeo = blob(0.3, 0xa08c78, 0, 0, 0, 0.25, 0.5).geometry, NB = 30, NC = 16, stones = flock(stoneGeo, NB + NC + 1);
    g.add(stones.mesh);
    const STRAY = track([[0, -9, 3, 4.2], [7.2, -8.4, 3.1, 4.1], [9.0, 0.55, 3.75, 2.55], [10.8, 9.4, 4.4, 1.0], [16, 12, 4.6, 0.6], [20, 0, 40, 0]]), CROSS = V(0.55, 3.75, 2.55);
    const ring = lit(new THREE.TorusGeometry(0.75, 0.05, 5, 28), new THREE.MeshBasicMaterial({ color: 0xff3a24 }), CROSS.x, CROSS.y, CROSS.z);
    ring.rotation.x = -0.45;
    g.add(ring);

    // ---- on the ground: two of the yard crew, and the ship's cat out for some air on a lead ----
    const hands = troupe([{ shirt: 0x5fae8a, trousers: 0x5fae8a, skin: 0xf0f2f8, hat: 0xf0f2f8, s: 1.05 }, { shirt: 0xb073ff, trousers: 0xb073ff, skin: 0xf0f2f8, hat: 0xf0f2f8, s: 1.0 }]);
    g.add(hands.mesh);
    const cat = grp();
    const bubble = fMesh(new THREE.IcosahedronGeometry(0.17, 1), 0xbfe8ff, 0.1); bubble.position.set(0, 0.1, 0.2); bubble.scale.z = 0.7;
    cat.add(box(0.17, 0.16, 0.34, 0xf08a3a, 0, 0, 0), box(0.18, 0.17, 0.08, 0xf4f1e8, 0, 0, 0.02), bubble, box(0.15, 0.13, 0.13, 0xf08a3a, 0, 0.1, 0.27), pyr(0.06, 0.08, 0.05, 0xf08a3a, -0.05, 0.24, 0.23), pyr(0.06, 0.08, 0.05, 0xf08a3a, 0.05, 0.24, 0.23), box(0.03, 0.03, 0.02, 0x24202e, -0.035, 0.12, 0.34), box(0.03, 0.03, 0.02, 0x24202e, 0.035, 0.12, 0.34));
    for (const [x, z] of [[-0.06, 0.13], [0.06, 0.13], [-0.06, -0.13], [0.06, -0.13]]) cat.add(box(0.05, 0.14, 0.05, 0xf4f1e8, x, -0.13, z));
    const tail = box(0.05, 0.3, 0.05, 0xf08a3a, 0, 0.14, -0.2); tail.rotation.x = -0.4; cat.add(tail);
    g.add(fuse(cat));

    const burn = glow(0xffa050, 0, 6, 2);
    g.add(burn);

    // ---- where the hauled diamond and the ship are ----
    const HOME = V(SX, SY, SZ), YAW = -0.93, MOUTH = V(Math.sin(YAW), 0, Math.cos(YAW));              // the port looks at the rock, and a little at you
    const START = nest.clone().multiplyScalar(RS1).add(rock.position), UPR = new THREE.Quaternion(), SIT = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), OUTW), LMAT = new THREE.Matrix4().compose(nest, SIT, V(1 / RS1, 1 / RS1, 1 / RS1));
    const gate = d => HOME.clone().addScaledVector(MOUTH, d), G1 = gate(2.7), G2 = gate(1.2);
    const HAUL = track([[0, START.x, START.y, START.z], [5.0, START.x, START.y, START.z], [6.6, -0.85, 4.7, 1.25], [8.9, -0.15, 4.35, 1.75], [10.8, 0.45, 4.0, 1.3], [12.4, G1.x, G1.y, G1.z], [13.7, G2.x, G2.y, G2.z], [14.7, SX, SY, SZ], [18, SX, SY, SZ], [LOOP - 0.01, START.x, START.y, START.z]]);
    const shipPos = track([[0, SX, SY, SZ], [14, SX, SY, SZ], [16.2, SX, SY + 0.1, SZ], [17.6, SX + 0.3, SY + 1.0, SZ - 0.6], [18.8, 5.6, 6.0, -3.6], [19.8, 9.5, 8.2, -9], [20.2, 9, 9.5, -12], [20.6, 1.0, 8.6, -11], [21.8, 2.2, 6.0, -5], [23.2, SX, SY + 0.1, SZ]]);
    const A = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)], D = V(0, 0, 0), U = V(0, 0, 0), W = V(0, 0, 0), X = V(0, 0, 0), UP = V(0, 1, 0), HL = [0, 0, 0], RM = new THREE.Matrix4(), DQ = new THREE.Quaternion(), HAND = V(0, 0, 0), NEXT = V(0, 0, 0);
    const strand = (i, a, b, r) => { U.subVectors(b, a); const L = U.length(); rope.mesh.setMatrixAt(i, M.compose(P.addVectors(a, b).multiplyScalar(0.5), Q.setFromUnitVectors(UP, U.divideScalar(L || 1)), S1.set(r, L * 1.04 + 1e-4, r))); };

    return {
      group: g,
      animate(time) {
        const t = ((time % LOOP) + LOOP) % LOOP;

        // the asteroid holds still for the job, then turns its empty socket away and brings the next one round
        const spin = smooth((t - 6.6) / 16.4);
        rock.rotation.set(-Math.sin(spin * Math.PI) * 0.2, spin * TAU, Math.sin(spin * TAU) * 0.12);
        const heave = span(t, 3.6, 4.9) * (1 - span(t, 5.0, 6.4));
        rock.position.set(RX + heave * 0.12, RY + Math.sin(time * 0.5) * 0.08 * (1 - span(t, 1, 2.6) * (1 - span(t, 7, 9))), RZ + heave * 0.08);
        rock.updateMatrix();

        // the ship: takes the weight, shuts the door, turns for home. The next one drops in
        shipPos(t, ship.position);
        const dock = span(t, 14.2, 14.7), nudge = Math.exp(-Math.max(0, t - 14.6) * 1.6) * (t > 14.6 && t < 20 ? 1 : 0), turn = span(t, 16.0, 18.0), arrive = t > 20.2 ? 1 - span(t, 20.6, 23.4) : 0, away = t > 17 && t < 20.2;
        ship.position.addScaledVector(MOUTH, -nudge * Math.sin((t - 14.6) * 3.4) * 0.28);
        ship.position.y += Math.sin(time * 0.8) * 0.07;
        ship.rotation.set(away || turn ? (t < 20.2 ? -0.3 * span(t, 16.8, 18.4) : 0) : 0, YAW + (t < 20.2 ? -turn * (Math.PI - 0.55) : 0.9 * arrive), Math.sin(time * 0.6) * 0.025 + nudge * Math.sin((t - 14.6) * 4) * 0.09 + (t < 20.2 ? Math.sin(turn * Math.PI) * 0.3 : -0.2 * arrive));
        ship.scale.setScalar(t < 20.2 ? Math.max(0.001, 1 - span(t, 18.4, 20.0)) : Math.max(0.001, span(t, 20.4, 22.2)));
        ship.updateMatrix();
        const shut = t < 20.2 ? span(t, 14.9, 15.9) : 0;
        for (let k = 0; k < 2; k++) doors.set(k, 0, 0, 0, 0, (k ? 1 : -1) * mix(GAP * 1.5 + 0.06, GAP / 2, shut), 0);
        doors.done();
        const near = span(t, 11, 14.4), win = t > 15.8 && t < 20.2 ? 1 : 0;
        bayMat.color.setHex(0x7dff9a).multiplyScalar(0.35 + near * 0.9 * (1 - shut));
        for (let k = 0; k < 2; k++) lens.mesh.setColorAt(G0 + k, BC.setHex(win ? 0xff5a3a : 0x5dff86).multiplyScalar(0.5 + 1.3 * (0.5 + 0.5 * Math.sin(time * (4 + near * 4) - (win ? 0 : k * Math.PI)))));
        lens.mesh.instanceColor.needsUpdate = true;
        const thrust = t < 20.2 ? span(t, 17.0, 17.7) : span(t, 22.0, 23.3) * (1 - span(t, 23.3, 23.8)) * 0.35;
        for (let k = 0; k < 2; k++) jets.set(k, k ? 0.5 : -0.5, -0.08, BZ - 1.3, 0, 0, 0, thrust * (1 + Math.sin(time * 31 + k * 2) * 0.12) + 0.05);
        jets.done();
        inside.intensity = (1.5 + near * 4 * (1 - shut)) * (t < 20.2 ? 1 - span(t, 16, 17.5) : span(t, 22, 23.5));

        // the diamond in hand: shivering in its socket, out, along, and in through the port
        HAUL(t, D);
        if (t < 5) { const s = heave * (0.5 + 0.5 * heave); D.copy(nest).applyMatrix4(rock.matrix).addScaledVector(OUTW, heave * 0.16); D.x += Math.sin(t * 38) * 0.025 * s; D.y += Math.sin(t * 31) * 0.02 * s; }
        else D.y += Math.sin(t * 1.4) * 0.07 * span(t, 5, 7) * (1 - dock);
        const jolt = t > 9 && t < 12 ? Math.exp(-(t - 9) * 1.4) : 0;
        D.y += Math.sin((t - 9) * 4) * 0.16 * jolt;
        DQ.copy(SIT).slerp(UPR, span(t, 6, 13.5));
        Q.setFromEuler(E.set(Math.sin((t - 9) * 3) * 0.4 * jolt + Math.sin(t * 0.9) * 0.16 * span(t, 5, 7) * (1 - dock), (t > 5 ? (t - 5) * 0.32 * (1 - 0.3 * dock) : 0), Math.sin((t - 9) * 2.4) * 0.35 * jolt));
        DQ.premultiply(Q);
        if (t > 14.7 && t < 20.2) {                                                                  // aboard: it goes where the ship goes
          D.lerp(P.set(0, 0.04, 0).applyMatrix4(ship.matrix), span(t, 14.7, 15.4));
          DQ.slerp(ship.quaternion, span(t, 15.2, 16.4));
        }
        dia.mesh.setMatrixAt(0, M.compose(t < 20.2 ? D : P.set(0, 0.5, 0), DQ, S1.setScalar(t < 14.7 ? 1 : t < 20.2 ? ship.scale.x : 0.0001)));
        if (t > 13.8) { dia.mesh.setMatrixAt(1, RM.multiplyMatrices(rock.matrix, LMAT).scale(S1.setScalar(Math.max(0.001, span(t, 13.8, 14.8))))); } else dia.mesh.setMatrixAt(1, M.compose(P.set(0, 0.5, 0), UPR, S1.setScalar(0.0001)));
        dia.done();
        diaMat.emissiveIntensity = 0.55 + 0.12 * Math.sin(time * 2.1) + 0.25 * near * (1 - shut);

        // miners, ropes, harpoons
        for (let k = 0; k < 3; k++) {
          const a = FLY[k](t, A[k]), m = crew[k];
          a.x += Math.sin(time * 0.9 + k * 2.1) * 0.07; a.y += Math.sin(time * 1.15 + k * 1.7) * 0.11; a.z += Math.cos(time * 0.8 + k) * 0.06;
          let reach = 0, shot = 0, held = 0;
          for (const [f, bite, off, back] of ROPES[k]) if (t >= f && t < back) { reach = t < bite ? (t - f) / (bite - f) : t < off ? 1 : 1 - smooth((t - off) / (back - off)); held = t >= bite && t < off ? 1 : 0; shot = Math.exp(-(t - f) * 5); }
          const pull = held * (t < 5 ? span(t, 3.7, 4.6) : t < 9.5 ? 0.75 : 0.65 * (1 - span(t, 12.4, 13.6)) + 0.1);
          HL[k] = Math.max(pull, 0.45 * span(t, 15.5, 16.5) * (1 - span(t, 18.5, 20.5)), k === 0 ? 0.6 * Math.exp(-Math.pow((t - 9.5) * 2, 2)) : 0);
          X.subVectors(D, a);
          const toD = Math.atan2(X.x, X.z), cheer = span(t, 14.8, 15.6) * (1 - span(t, 18.4, 20));
          // face the diamond to aim; lean away from it, over the shoulder, to haul; watch the ship go
          const sway = Math.sin(time * 0.7 + k * 2) * 0.12, look = t > 15.5 && t < 22 ? Math.atan2(ship.position.x - a.x, ship.position.z - a.z) : t >= 22 ? Math.atan2(START.x - a.x, START.z - a.z) : toD, lead = t < 15.5 ? toD : look;
          const swing = (k === 1 ? -1 : 1) * 2.3 * pull;
          const ease = t > 15.5 && t < 17 ? span(t, 15.5, 17) : t >= 22 && t < 23.5 ? span(t, 22, 23.5) : 1, from = t < 17 ? toD : Math.atan2(ship.position.x - a.x, ship.position.z - a.z), gap = ((lead - from + Math.PI) % TAU + TAU) % TAU - Math.PI;
          m.position.copy(a);
          m.rotation.set(0.62 * pull - shot * 0.35 + Math.sin(time * 0.8 + k) * 0.08, from + gap * ease + swing + sway, Math.sin(time * 0.6 + k * 1.3) * 0.12 + cheer * Math.sin(time * 5 + k) * 0.12);
          if (k === 0 && t > 8.8 && t < 11) m.rotation.x -= Math.sin((t - 8.8) / 2.2 * Math.PI) * 0.9, m.rotation.z += Math.sin(smooth((t - 8.8) / 2.2) * TAU) * 0.5;   // knocked back when the rope goes
          m.updateMatrix();
          W.set(0, 0.13, 0.75).applyMatrix4(m.matrix);                                              // the muzzle
          U.subVectors(W, D).normalize(); X.copy(D).addScaledVector(U, 0.62).lerp(W, 1 - reach);     // the point of the harpoon
          const slack = reach > 0 ? (held ? 0.3 * (1 - Math.min(1, pull * 2.2)) + 0.02 : 0.22 * Math.sin(reach * Math.PI)) : 0, r = reach > 0.01 ? 0.034 + 0.006 * pull : 0.0001;
          tips.mesh.setMatrixAt(k, M.compose(X, Q.setFromUnitVectors(UP, U.negate()), S1.setScalar(1)));
          P.copy(W);
          const pa = HAND.copy(W), whip = held ? Math.sin(time * 40 + k) * 0.012 * pull : (1 - reach) * 0.3;
          for (let i = 0; i < NSEG; i++) {
            const u = (i + 1) / NSEG, s = Math.sin(u * Math.PI);
            NEXT.copy(W).lerp(X, u); NEXT.y -= s * slack; NEXT.x += Math.sin(u * 9 + time * 7) * whip * s;
            strand(k * NSEG + i, pa, NEXT, r);
            pa.copy(NEXT);
          }
          for (let j = 0; j < 2; j++) { P.set(j ? 0.12 : -0.12, -0.26, -0.33).applyMatrix4(m.matrix); flames.mesh.setMatrixAt(k * 2 + j, M.compose(P, m.quaternion, S1.setScalar(Math.max(0.0001, HL[k] * (1.15 + Math.sin(time * 37 + k * 3 + j) * 0.2) + (Math.sin(time * 1.7 + k * 2.3) > 0.8 ? 0.35 : 0))))); }
        }
        rope.done(); tips.done(); flames.done();
        burn.position.lerpVectors(A[0], A[2], 0.5);
        burn.intensity = (HL[0] + HL[1] + HL[2]) * 1.5;
        for (let k = 0; k < NP; k++) {                                                                // what the packs leave behind hangs there
          const who = k % 3, n = NP / 3, e = (Math.floor(t * 6) - Math.floor(k / 3)) / 6, a = (t - e) / (n / 6), on = e > 3.8 && e < 13 && !(who === 0 && e > 8.9 && e < 10.4) ? 1 : e > 9.2 && e < 9.8 ? 1 : 0;
          if (!on) { puffs.set(k, 0, 0.5, 0, 0, 0, 0, 0); continue; }
          FLY[who](e, P); HAUL(e, U); U.sub(P).normalize();
          puffs.set(k, P.x + U.x * (0.5 + a * 0.6) + (rnd(k) - 0.5) * 0.2, P.y - 0.35 - a * 0.25, P.z + U.z * (0.5 + a * 0.6), k, a, 0, (0.45 + a * 0.9) * smooth((1 - a) * 2) * 0.9);
        }
        puffs.done();

        // rock on the move
        DRIFT.forEach(([x, y, z, r], k) => drifters.set(k, x + Math.sin(time * 0.21 + k * 2) * 0.12, y + Math.sin(time * 0.33 + k * 1.7) * 0.16, z, time * 0.05 * (k % 2 ? 1 : -1) + k, time * 0.07 + k * 2.1, k, r));
        drifters.done();
        for (let k = 0; k < NB; k++) {
          const far = rnd(k + 2), x = (fract(time * (0.012 + 0.008 * far) + rnd(k)) * 2 - 1) * 8.6;
          stones.set(k, x, 5.9 + rnd(k + 5) * 1.9 - x * 0.12 + Math.sin(time * 0.3 + k) * 0.1, -4.4 - far * 2.6 + Math.pow(x / 8.6, 2) * 1.6, time * 0.2 * (rnd(k + 7) - 0.3) + k, time * 0.15 + k, 0, (0.35 + Math.pow(rnd(k + 9), 2) * 1.5) * smooth((8.6 - Math.abs(x)) * 0.8));
        }
        for (let k = 0; k < NC; k++) {
          const a = t - 4.95 - rnd(k) * 0.12, q = k * 2.4, w = 0.25 + rnd(k + 4) * 0.55, live = a > 0 && a < 7;
          stones.set(NB + k, START.x + OUTW.x * a * (0.2 + rnd(k + 1) * 0.4) + Math.cos(q) * w * (0.4 + a * 0.35), START.y + Math.sin(q) * w * (0.5 + a * 0.4), START.z + OUTW.z * a * (0.2 + rnd(k + 2) * 0.4) - Math.cos(q) * w * (0.4 + a * 0.35), a * (1 + rnd(k)), a * 0.8, k, live ? (0.25 + rnd(k + 6) * 0.4) * smooth(a * 8) * smooth((7 - a) / 2) : 0);
        }
        STRAY(t, P);
        stones.set(NB + NC, P.x, P.y, P.z, time * 2.2, time * 1.4, 0, t > 7.3 && t < 10.7 ? 1.35 * smooth((8.2 - Math.abs(P.x)) * 0.9) : 0);
        stones.done();
        const warn = span(t, 7.2, 7.5) * (1 - span(t, 8.9, 9.15));
        ring.scale.setScalar(Math.max(0.001, warn * (1.5 - 0.75 * span(t, 7.2, 9.0) + 0.08 * Math.sin(t * 14))));
        ring.visible = warn > 0.01;

        // the yard
        const wave = span(t, 15.6, 16.2) * (1 - span(t, 19, 19.8)), guide = span(t, 11, 11.6) * (1 - span(t, 14.8, 15.4));
        hands.set(0, 3.25, 1.09, 4.1, Math.atan2(D.x - 3.25, D.z - 4.1), 0, 0, guide * (2.1 + Math.sin(t * 5) * 0.6) + wave * (2.7 + Math.sin(t * 9) * 0.25) + 0.15, -0.16);
        const pace = Math.sin(time * 0.35), way = Math.cos(time * 0.35);
        hands.set(1, 4.7 + pace * 0.85, 1.09, 4.4, mix(way > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI, Math.max(wave, 1 - smooth(Math.abs(way) * 4))), pace * 0.85 * 9, 0.5 * Math.abs(way) * (1 - wave), wave * 2.6);
        hands.done();
        cat.position.set(5.75 + Math.sin(time * 0.31) * 0.25, 2.15 + Math.sin(time * 0.52) * 0.22, 3.0 + Math.cos(time * 0.27) * 0.2);
        cat.rotation.set(Math.sin(time * 0.33) * 0.5, time * 0.22, Math.sin(time * 0.41) * 0.6);
        for (let k = 0; k < 5; k++) beacons.mesh.setColorAt(k, BC.setHex(k > 3 ? 0xff5a4a : win ? 0x7dff9a : 0xffcf3a).multiplyScalar(0.45 + 1.1 * Math.pow(0.5 + 0.5 * Math.cos(time * 3 - k * 1.6), 4)));
        beacons.mesh.instanceColor.needsUpdate = true;
      }
    };
  }
