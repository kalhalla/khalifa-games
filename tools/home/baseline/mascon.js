  // MASCON — the seed factory copies itself. Right to left: dig, haul, smelt, ingots down the belt, print. A new robot wakes,
  // drives out and joins the line; the one at the front climbs into the mass driver and is thrown at the sky. 16 seconds.
  function buildMascon() {
    const WARM = 0x8d857a;
    const g = blockBase([[0.4, 0x7b7369], [0.5, 0x6d665d], [0.9, 0x575250], [1.25, 0x424247]], false);
    const TOP = 0.72, WHITE = 0xeceae4, GOLD = 0xe0a03a, DARK = 0x2a2a2e, PANEL = 0x1f2f6a, STEEL = 0x8f8c86, FOIL = 0xc98a2e;
    const h1 = k => fract(Math.sin(k * 91.7) * 43758.5453), mix = (a, b, u) => a + (b - a) * u, clamp = u => Math.min(1, Math.max(0, u));
    const PIT = [4.0, 3.2], SM = [3.7, -1.5], BELT0 = [2.75, -0.55], BELT1 = [1.55, 1.25], PR = [-0.95, 1.5];
    const near = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - ax - dx * u, z - az - dz * u); };
    const HA = [5.0, 1.75], HB = [5.1, -0.75];        // the hauler's run, pit to smelter
    // worn ground: darker where wheels go
    const worn = (x, z) => Math.min(near(x, z, ...HA, ...HB), near(x, z, -1.2, 1.5, -3.6, 2.3), near(x, z, -3.6, 2.3, -5, 0.9), near(x, z, -5, 0.9, -4.95, -2.8), Math.hypot(x - PIT[0], z - PIT[1]) - 1.3);
    const regH = (x, z) => rise(x, z, 5.9, 0.75, 10);
    landTop(g, { nx: 40, nz: 40, h: regH, colour: (h, x, z) => { const d = worn(x, z); return d < 0.42 ? 0x6b645b : d < 0.75 ? 0x7e776c : noise2(x * 0.9, z * 0.9 + 7) > 0.66 ? 0x9a9184 : WARM; }, wall: 0x7b7369 });
    scatter(g, 90, 10, (x, z) => worn(x, z) > 0.7 && near(x, z, PR[0], PR[1], 1.6, 1) > 1.3 ? 0.72 + regH(x, z) : null, r => pebble(r > 0.5 ? 0x6e675e : 0xa39a8c, r));
    for (const [rx, rz, rs] of [[-5.9, 4.9, 0.5], [-2.2, 5.6, 0.34], [0.9, 5.4, 0.42], [6.0, -4.9, 0.4], [-1.0, 4.2, 0.2], [1.9, 4.0, 0.24], [-5.0, 5.7, 0.26]]) {
      const rock = blob(rs, 0x7a7268, rx, TOP - 0.04 + rs * 0.3, rz, 0.22, 0.4); rock.rotation.set(rx, rz, rs); g.add(rock);
    }
    for (const [cx, cz, cr] of [[-3.6, 4.6, 0.55], [-1.9, 3.7, 0.28], [1.2, 3.6, 0.3], [-2.9, 0.2, 0.3]]) {
      const r2 = fMesh(new THREE.TorusGeometry(cr, cr * 0.24, 4, 12), 0xa0978a, 0.14); r2.rotation.x = Math.PI / 2; r2.position.set(cx, TOP, cz);
      g.add(r2, cyl(cr * 0.85, cr * 0.85, 0.03, 12, 0x5c564e, cx, TOP + 0.02, cz, 0.08));
    }

    // 1. the pit: stepped, darker as it goes down, spoil round the lip
    g.add(cyl(1.5, 1.6, 0.05, 16, 0x5a544c, PIT[0], TOP + 0.02, PIT[1], 0.12), cyl(1.12, 1.12, 0.05, 14, 0x443f3a, PIT[0], TOP + 0.03, PIT[1], 0.1), cyl(0.66, 0.66, 0.05, 12, 0x2f2c2a, PIT[0], TOP + 0.04, PIT[1], 0.1));
    for (let k = 0; k < 17; k++) { const a = k / 17 * 6.283, s = 0.2 + h1(k) * 0.24; if (Math.sin(a) > -0.55) g.add(blob(s, 0x857c70, PIT[0] + Math.cos(a) * 1.66, TOP + s * 0.12, PIT[1] + Math.sin(a) * 1.66, 0.22, 0.4)); }

    // 2. the smelter: hopper on top, a mouth of fire, a spout over the belt
    const sm = grp(SM[0], TOP, SM[1], -0.62);
    const hop = cyl(0.72, 0.36, 0.55, 4, STEEL, 0.25, 1.75, -0.1); hop.rotation.y = Math.PI / 4;
    sm.add(box(1.7, 1.35, 1.3, 0x4b4845, 0, 0.75, 0), box(1.86, 0.16, 1.46, WHITE, 0, 0.12, 0), box(1.86, 0.12, 1.46, WHITE, 0, 1.42, 0), hop, cyl(0.16, 0.2, 1.3, 7, 0x3a3734, -0.6, 2.0, -0.35), cyl(0.21, 0.21, 0.1, 7, GOLD, -0.6, 2.5, -0.35),
      box(0.1, 1.4, 0.1, WHITE, -0.86, 0.75, 0.66), box(0.1, 1.4, 0.1, WHITE, 0.86, 0.75, 0.66), box(1.1, 0.12, 0.2, 0x2d2b29, 0, 1.12, 0.7), box(0.34, 0.12, 0.5, 0x2d2b29, -0.45, 0.42, 0.84));
    const fireMat = emis(0xff8a24, 2.2);
    sm.add(lit(new THREE.BoxGeometry(1.0, 0.42, 0.06), fireMat, 0, 0.83, 0.66));
    const fire = glow(0xff8a30, 10, 6, 2); fire.position.set(-0.2, 0.8, 1.5); sm.add(fire);
    g.add(sm);

    // 3. the belt, and the crane that feeds the printer from the end of it
    const BL = Math.hypot(BELT1[0] - BELT0[0], BELT1[1] - BELT0[1]), BY = TOP + 0.42, bry = -Math.atan2(BELT1[1] - BELT0[1], BELT1[0] - BELT0[0]);
    const belt = grp((BELT0[0] + BELT1[0]) / 2, TOP, (BELT0[1] + BELT1[1]) / 2, bry);
    belt.add(box(BL + 0.5, 0.07, 0.4, 0x35322f, 0, 0.36, 0), box(BL + 0.5, 0.12, 0.05, GOLD, 0, 0.36, 0.22), box(BL + 0.5, 0.12, 0.05, GOLD, 0, 0.36, -0.22));
    for (const x of [-0.9, 0, 0.9]) belt.add(box(0.07, 0.34, 0.4, STEEL, x, 0.17, 0));
    g.add(belt);
    const CR = [0.8, 0.55], REACH = Math.hypot(BELT1[0] - CR[0], BELT1[1] - CR[1]), HOPP = [0.1, 1.33], BOOM = TOP + 2.05;
    const aPick = Math.atan2(BELT1[0] - CR[0], BELT1[1] - CR[1]), aDrop = Math.atan2(HOPP[0] - CR[0], HOPP[1] - CR[1]);
    g.add(cyl(0.11, 0.16, 1.95, 7, WHITE, CR[0], TOP + 0.98, CR[1]), cyl(0.3, 0.34, 0.14, 8, DARK, CR[0], TOP + 0.07, CR[1]));
    const boom = new THREE.Group(); boom.add(box(0.12, 0.12, REACH + 0.65, GOLD, 0, 0, REACH / 2 - 0.2), box(0.26, 0.24, 0.3, DARK, 0, 0, -0.45), cyl(0.15, 0.15, 0.2, 8, STEEL, 0, -0.02, 0)); boom.position.set(CR[0], BOOM, CR[1]); g.add(fuse(boom));
    const grab = new THREE.Group(); grab.add(box(0.03, 1.4, 0.03, DARK, 0, 0.78, 0), box(0.24, 0.1, 0.3, DARK, 0, 0.1, 0), box(0.04, 0.14, 0.26, STEEL, -0.12, 0, 0), box(0.04, 0.14, 0.26, STEEL, 0.12, 0, 0)); g.add(fuse(grab));

    // 4. the printer: a white gantry, a bed, a bright line that climbs
    const PW = 1.9, PD = 1.35, PH = 1.75, pr = grp(PR[0], TOP, PR[1]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) pr.add(box(0.11, PH, 0.11, WHITE, sx * PW / 2, PH / 2, sz * PD / 2, 0.05), box(0.24, 0.08, 0.24, DARK, sx * PW / 2, 0.04, sz * PD / 2));
    for (const s of [-1, 1]) pr.add(box(PW + 0.11, 0.11, 0.11, WHITE, 0, PH, s * PD / 2, 0.05), box(0.11, 0.11, PD, WHITE, s * PW / 2, PH, 0, 0.05), box(PW * 0.6, 0.07, 0.03, GOLD, 0, PH, s * (PD / 2 + 0.065), 0.05));
    pr.add(box(PW - 0.1, 0.1, PD - 0.1, 0x35373f, 0, 0.06, 0, 0.06), box(0.42, 0.75, 0.46, 0x4b4845, HOPP[0] - PR[0], 0.38, HOPP[1] - PR[1]), box(0.52, 0.1, 0.56, GOLD, HOPP[0] - PR[0], 0.78, HOPP[1] - PR[1]));
    g.add(pr);
    const line = lit(new THREE.BoxGeometry(PW - 0.16, 0.035, PD - 0.14), new THREE.MeshBasicMaterial({ color: 0x3fd8ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    const head = dyn(box(0.2, 0.2, PD + 0.1, DARK)); g.add(line, head);
    const printLight = glow(0x3fd0ff, 6, 4, 2); g.add(printLight);

    // the seed itself: two white tanks, a truss between them, an open bay lined with foil, a ramp
    const sh = grp(0.1, TOP, -2.75);
    for (const s of [-1, 1]) {
      const tank = fMesh(new THREE.IcosahedronGeometry(1.02, 2), WHITE, 0.07); tank.position.set(s * 1.85, 1.85, 0);
      const port = cyl(0.2, 0.2, 0.1, 8, GOLD, s * 1.85, 1.85, 1.0, 0.05); port.rotation.x = Math.PI / 2;
      const col = cyl(0.31, 0.31, 0.08, 8, DARK, s * 1.85, 1.85, 0.97, 0.05); col.rotation.x = Math.PI / 2;
      sh.add(tank, port, col, cyl(0.2, 0.36, 0.4, 8, 0x3a3a40, s * 1.85, 0.68, 0), box(0.42, 1.0, 0.08, FOIL, s * 0.78, 1.35, 0.62, 0.35));
      for (const z of [-1, 1]) {
        const leg = box(0.13, 1.75, 0.13, WHITE, s * 2.62, 0.75, z * 0.75); leg.rotation.set(-z * 0.32, 0, s * 0.45);
        sh.add(leg, box(0.17, 0.3, 0.17, GOLD, s * 2.62, 0.75, z * 0.75), cyl(0.3, 0.36, 0.09, 8, STEEL, s * 3.0, 0.05, z * 1.02));
      }
    }
    sh.add(box(2.0, 1.25, 1.2, 0x3a3835, 0, 1.4, -0.05), box(1.12, 0.95, 0.06, 0x121113, 0, 1.28, 0.57), box(2.05, 0.1, 1.35, WHITE, 0, 2.06, 0), box(2.05, 0.1, 1.35, WHITE, 0, 0.76, 0));
    const ramp = box(1.05, 0.06, 1.5, 0x7d7f86, 0, 0.4, 1.3); ramp.rotation.x = 0.5; sh.add(ramp);
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const e = box(0.09, 0.09, 0.15, k % 2 ? DARK : GOLD, s * 0.55, 0.72 - k * 0.147, 0.74 + k * 0.27); e.rotation.x = 0.5; sh.add(e); }
    for (const z of [-0.42, 0.42]) {
      sh.add(box(4.0, 0.09, 0.09, STEEL, 0, 2.95, z), box(3.0, 0.09, 0.09, STEEL, 0, 2.3, z));
      for (let k = 0; k < 7; k++) { const d = box(0.06, 0.84, 0.06, WHITE, -1.5 + k * 0.5, 2.62, z); d.rotation.z = k % 2 ? 0.68 : -0.68; sh.add(d); }
    }
    for (let k = 0; k < 5; k++) sh.add(box(0.06, 0.06, 0.84, STEEL, -1.8 + k * 0.9, 2.95, 0));
    const dishS = cyl(0.42, 0.07, 0.18, 10, WHITE, 1.1, 3.5, 0); dishS.rotation.set(0.5, 0, -0.5); sh.add(dishS, cyl(0.04, 0.04, 0.5, 5, STEEL, 1.1, 3.2, 0), cyl(0.2, 0.24, 0.2, 8, GOLD, -1.0, 3.08, 0), cyl(0.015, 0.02, 0.9, 4, STEEL, -1.0, 3.6, 0));
    sh.add(lit(new THREE.BoxGeometry(1.5, 0.07, 0.05), emis(0x4fe0ff, 2), 0, 1.93, 0.69));
    g.add(sh);

    // the solar field: a tight dark block at the back right corner
    for (let k = 0; k < 6; k++) {
      const x = 4.35 + (k % 2) * 1.2, z = -5.5 + (k >> 1) * 0.95, sp = grp(x, TOP + regH(x, z), z, 0);
      const pv = box(1.08, 0.05, 0.7, PANEL, 0, 0.6, 0, 0.12); pv.rotation.x = 0.7; sp.add(cyl(0.03, 0.05, 0.6, 5, STEEL, 0, 0.3, 0), pv); g.add(sp);
    }

    // the mass driver: rings on a rail along the back, climbing towards Earth
    const MA = new THREE.Vector3(-4.7, TOP + 1.45, -4.55), MB = new THREE.Vector3(3.4, TOP + 5.3, -5.0), EARTH = new THREE.Vector3().lerpVectors(MA, MB, 1.42);
    const aim = new THREE.Vector3().subVectors(MB, MA).normalize(), aimQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), aim), mLen = MA.distanceTo(MB);
    const rail = box(0.12, 0.09, mLen, STEEL); rail.position.lerpVectors(MA, MB, 0.5); rail.position.y -= 0.36; rail.quaternion.copy(aimQ); g.add(rail);
    const RN = 22, rings = new THREE.InstancedMesh(new THREE.TorusGeometry(0.36, 0.05, 5, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }), RN);
    const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), eu = new THREE.Euler(0, 0, 0, "YXZ"), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    const cDim = new THREE.Color(0x1c6680), cHot = new THREE.Color(0xeaffff), col = new THREE.Color();
    for (let k = 0; k < RN; k++) {
      v.lerpVectors(MA, MB, (k + 0.5) / RN); rings.setMatrixAt(k, m4.compose(v, aimQ, one)); rings.setColorAt(k, cDim);
      if (k % 5 === 3) for (const s of [-1, 1]) { const leg = cyl(0.045, 0.07, v.y - TOP, 5, 0x55534f, v.x + s * 0.22, (v.y + TOP) / 2 - 0.3, v.z); leg.rotation.z = s * 0.44 / (v.y - TOP); g.add(leg); }
    }
    rings.frustumCulled = false; rings.userData.noShadow = true; dyn(rings); g.add(rings);
    const cap = new THREE.Group(); { const c = cyl(0.17, 0.17, 0.4, 8, GOLD), n = fMesh(new THREE.ConeGeometry(0.17, 0.3, 8), WHITE); n.position.y = 0.35; cap.add(c, n); } bake(cap); dyn(cap); cap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), aim); g.add(cap);
    const flashMat = new THREE.MeshBasicMaterial({ color: 0x9fefff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const flash = lit(new THREE.IcosahedronGeometry(0.8, 1), flashMat, MB.x, MB.y, MB.z); g.add(flash);
    // its loading bay: a dark garage at the end of the line
    const LB = [-4.95, -3.75];
    g.add(box(0.12, 1.25, 1.9, WHITE, LB[0] - 0.72, TOP + 0.62, LB[1]), box(0.12, 1.25, 1.9, WHITE, LB[0] + 0.72, TOP + 0.62, LB[1]), box(1.56, 0.14, 1.9, WHITE, LB[0], TOP + 1.3, LB[1]), box(1.4, 1.2, 0.1, DARK, LB[0], TOP + 0.6, LB[1] - 0.85),
      box(1.4, 0.05, 1.8, 0x35322f, LB[0], TOP + 0.03, LB[1]), box(1.0, 0.5, 0.7, DARK, LB[0] + 0.1, TOP + 1.55, LB[1] - 0.7), box(1.56, 0.16, 0.06, GOLD, LB[0], TOP + 1.3, LB[1] + 0.97));
    const bayMat = emis(0x4fe0ff, 0.6); g.add(lit(new THREE.BoxGeometry(1.3, 0.07, 0.05), bayMat, LB[0], TOP + 1.17, LB[1] + 0.97));

    // Earth, small and far, where the rail points
    const earth = dyn(grp(EARTH.x, EARTH.y, EARTH.z)); earth.add(fMesh(new THREE.IcosahedronGeometry(0.55, 2), 0x2f6fd0, 0.1));
    for (const [lat, lon, s, c] of [[0.5, 0.3, 0.24, 0x4f8f4a], [-0.3, 1.9, 0.21, 0x6f8f47], [0.2, 3.6, 0.17, 0x5a8a4a], [1.2, 2.4, 0.17, 0xf2f4f8], [-1.2, 0.8, 0.16, 0xf2f4f8]]) earth.add(blob(s, c, Math.cos(lat) * Math.cos(lon) * 0.45, Math.sin(lat) * 0.45, Math.cos(lat) * Math.sin(lon) * 0.45, 0.1, 0));
    earth.rotation.z = 0.41; g.add(bake(earth)); earth.traverse(o => { o.userData.noShadow = true; });

    // the robots: all one mesh, because they are all the same robot. Facing +x, a bucket drum at each end
    const R = new THREE.Group();
    R.add(box(0.86, 0.24, 0.46, WHITE, 0, 0.42, 0, 0.06), box(0.5, 0.12, 0.36, 0x4b4845, -0.06, 0.59, 0), box(0.88, 0.07, 0.48, GOLD, 0, 0.36, 0), box(0.05, 0.34, 0.05, STEEL, 0.18, 0.78, 0), box(0.16, 0.14, 0.26, WHITE, 0.2, 0.98, 0, 0.05), box(0.03, 0.09, 0.2, DARK, 0.29, 0.98, 0));
    for (const s of [-1, 1]) for (const z of [-0.2, 0.2]) R.add(box(0.36, 0.06, 0.05, STEEL, s * 0.56, 0.4, z));
    for (const x of [-0.32, 0, 0.32]) for (const z of [-0.29, 0.29]) { const w = cyl(0.17, 0.17, 0.12, 8, 0x1c1b20, x, 0.17, z, 0.05); w.rotation.x = Math.PI / 2; const c = cyl(0.07, 0.07, 0.14, 6, GOLD, x, 0.17, z, 0.05); c.rotation.x = Math.PI / 2; R.add(w, c); }
    const D = new THREE.Group(); { const c = cyl(0.19, 0.19, 0.5, 8, WHITE, 0, 0, 0, 0.1); c.rotation.x = Math.PI / 2; D.add(c); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283, t = box(0.12, 0.08, 0.46, DARK, Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0); t.rotation.z = a; D.add(t); } }
    const NB = 5, robots = flock(bake(R).children[0].geometry, NB), drums = flock(bake(D).children[0].geometry, NB * 2), lamps = flock(new THREE.BoxGeometry(0.06, 0.09, 0.32), NB, emis(0xfff0c8, 2.6)); lamps.mesh.userData.noShadow = true;
    const load = dyn(blob(0.42, 0x7a7065, 0, 0, 0, 0.3, 0.3));
    g.add(robots.mesh, drums.mesh, lamps.mesh, load);
    const RS = 0.92, local = (dx, dy, ry, s, sy) => v.set(Math.cos(ry) * dx * s, dy * s * sy, -Math.sin(ry) * dx * s);
    const robot = (i, x, y, z, ry, spin, s = RS, sy = 1, lean = 0) => {
      eu.set(0, ry, lean); q.setFromEuler(eu); sc.set(s, s * sy, s); robots.mesh.setMatrixAt(i, m4.compose(v.set(x, y, z), q, sc));
      for (const e of [0, 1]) { local(e ? -0.8 : 0.8, 0.3 + (e ? -1 : 1) * lean * 0.8, ry, s, sy); v.x += x; v.y += y; v.z += z; eu.set(0, ry, e ? spin : -spin); q.setFromEuler(eu); drums.mesh.setMatrixAt(i * 2 + e, m4.compose(v, q, sc)); }
      local(0.45, 0.45, ry, s, sy); lamps.set(i, x + v.x, y + v.y, z + v.z, 0, ry, 0, sy < 0.98 ? 0 : s);
    };
    // the hauler: a tipping truck
    const HAUL = new THREE.Group(), BED = new THREE.Group();
    HAUL.add(box(1.25, 0.14, 0.56, STEEL, 0, 0.34, 0), box(0.34, 0.4, 0.6, GOLD, 0.52, 0.58, 0), box(0.04, 0.16, 0.46, DARK, 0.7, 0.66, 0)); for (const x of [-0.42, 0, 0.45]) for (const z of [-0.33, 0.33]) { const w = cyl(0.2, 0.2, 0.14, 8, 0x1c1b20, x, 0.2, z, 0.05); w.rotation.x = Math.PI / 2; HAUL.add(w); }
    BED.add(box(0.9, 0.06, 0.62, GOLD, 0.45, 0, 0), box(0.9, 0.26, 0.05, GOLD, 0.45, 0.13, 0.31), box(0.9, 0.26, 0.05, GOLD, 0.45, 0.13, -0.31), box(0.05, 0.36, 0.62, GOLD, 0.9, 0.16, 0));
    fuse(HAUL); fuse(BED); BED.position.set(-0.62, 0.46, 0); HAUL.add(BED); g.add(HAUL);
    // ingots, hot off the smelter and cooling as they travel; loose regolith in flight; lamps on the masts
    const NI = 5, ingots = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.13, 0.32), new THREE.MeshBasicMaterial({ color: 0xffffff }), NI), hot = new THREE.Color(0xffa63c), cold = new THREE.Color(0x8d8f96);
    for (let k = 0; k < NI; k++) ingots.setColorAt(k, hot); ingots.frustumCulled = false; dyn(ingots); g.add(ingots);
    const NG = 16, grains = flock(fMesh(new THREE.IcosahedronGeometry(0.075, 0), 0x9a8f80, 0.2).geometry, NG); grains.mesh.userData.noShadow = true; g.add(grains.mesh);
    const bulbs = [[-5.9, -0.7, 2.6], [2.2, -4.2, 2.4], [6.0, 1.0, 2.2]], bulbMat = emis(0xffc66a, 2);
    const bulb = flock(new THREE.BoxGeometry(0.34, 0.14, 0.2), bulbs.length, bulbMat); bulb.mesh.userData.noShadow = true;
    bulbs.forEach(([x, z, h], i) => { g.add(cyl(0.035, 0.06, h, 5, STEEL, x, TOP + h / 2, z)); bulb.set(i, x, TOP + h + 0.05, z, 0.3, 0, 0); }); bulb.done(); g.add(bulb.mesh);
    // something to find: a flag no robot asked for
    g.add(cyl(0.012, 0.012, 0.7, 4, STEEL, -3.6, TOP + 0.4, 4.6), box(0.34, 0.2, 0.02, GOLD, -3.43, TOP + 0.63, 4.6));

    // where each robot in the line stands, and which way it faces: [x, z, dx, dz]
    const LINE = [[PR[0], PR[1], -1, 0], [-3.7, 2.35, -0.93, -0.36], [-5.0, 0.75, -0.1, -1], [-4.95, -1.15, 0, -1], [LB[0], LB[1] + 0.1, 0, -1]];
    const P = { x: 0, z: 0, ry: 0 }, C = 16;
    const along = (i, u) => {                         // a smooth drive from stand i to stand i + 1
      const a = LINE[i], b = LINE[i + 1], k = Math.hypot(b[0] - a[0], b[1] - a[1]), u2 = u * u, u3 = u2 * u, f = (p, d) => (2 * u3 - 3 * u2 + 1) * a[p] + (u3 - 2 * u2 + u) * a[d] * k + (3 * u2 - 2 * u3) * b[p] + (u3 - u2) * b[d] * k;
      const df = (p, d) => (6 * u2 - 6 * u) * a[p] + (3 * u2 - 4 * u + 1) * a[d] * k + (6 * u - 6 * u2) * b[p] + (3 * u2 - 2 * u) * b[d] * k;
      P.x = f(0, 2); P.z = f(1, 3); P.ry = Math.atan2(-df(1, 3), df(0, 2)); P.k = k * u;
    };
    const FIRE = 13.6;
    return {
      group: g,
      animate(time) {
        const t = ((time % C) + C) % C;
        // --- the line: printed, wakes with a hop, moves up one; the front one goes into the driver
        const done = clamp(t / 7), rise1 = (t - 7.9) / 1.2, hopY = rise1 > 0 && rise1 < 1 ? 4 * rise1 * (1 - rise1) * 0.3 : 0;
        const cheer = i => { const u = (t - FIRE - 0.12 - i * 0.13) / 0.95; return u > 0 && u < 1 ? 4 * u * (1 - u) * 0.24 : 0; };
        for (let i = 0; i < 4; i++) {
          const from = 9.3 + (3 - i) * 0.35 + (i === 0 ? 0.2 : 0), u = smooth((t - from) / 2.6);
          along(i, u);
          const gone = i === 3 && t > 12.6;
          robot(i, P.x, TOP + (i === 0 ? 0.1 * (1 - smooth(u * 5)) + hopY : 0) + (gone ? 0 : cheer(i)), P.z, P.ry, P.k * 4, gone ? 1e-3 : RS, i === 0 ? Math.max(0.004, done) : 1, i === 0 ? -0.18 * Math.sin(clamp(rise1) * 6.283) : 0);
        }
        // --- the digger works the pit, back and forth
        const dig = Math.sin(time * Math.PI / 4), dx = PIT[0] - 0.05 + dig * 0.42;
        robot(4, dx, TOP + 0.05 + Math.abs(Math.sin(time * 5)) * 0.015, PIT[1] + 0.1, 0.5, time * 5, RS, 1, 0.07 * Math.sin(time * 2.1));
        robots.mesh.instanceMatrix.needsUpdate = drums.mesh.instanceMatrix.needsUpdate = true; lamps.done();

        // --- the printer
        const active = t < 7 ? 1 : 1 - smooth((t - 7) / 0.5), top = 0.1 + done * 1.06 * RS;
        line.visible = active > 0.01; line.position.set(PR[0], TOP + top, PR[1]); line.scale.y = 1 + Math.sin(time * 23) * 0.3;
        head.position.set(PR[0] + Math.sin(time * 3.4) * 0.7 * active, TOP + mix(PH - 0.06, top + 0.16, active * smooth(t / 0.6)), PR[1]);
        printLight.position.set(PR[0], TOP + top + 0.5, PR[1] + 0.8); printLight.intensity = 6 * active;

        // --- the hauler: loads at the pit, drives, tips into the hopper, comes back. Reversing the way it came
        const ht = t % 8, go = smooth((ht - 2.2) / 2) - smooth((ht - 5.6) / 2.2), tip = smooth((ht - 4.3) / 0.5) * (1 - smooth((ht - 5.2) / 0.5));
        const hx = mix(HA[0], HB[0], go), hz = mix(HA[1], HB[1], go), full = ht < 2.2 ? clamp(ht / 2) : ht < 4.6 ? 1 : 1 - smooth((ht - 4.6) / 0.5);
        HAUL.position.set(hx, TOP, hz); HAUL.rotation.y = -Math.PI / 2 + 0.04; BED.rotation.z = tip * 0.75;      // cab to the pit; it backs up to the smelter
        load.visible = full > 0.02; load.scale.set(0.95 * full, 0.6 * full, 0.72 * full); load.rotation.y = 0.4;
        load.position.set(hx + 0.01, TOP + 0.6 + 0.12 * full + tip * 0.32, hz - 0.2 - tip * 0.3);
        for (let i = 0; i < NG; i++) {                 // thrown regolith: flat clean arcs, one sixth of a g
          const load1 = i < 11, u = fract(time * (load1 ? 0.8 : 1.4) + i / (load1 ? 11 : 5)), on = load1 ? ht > 0.1 && ht < 2.2 : ht > 4.6 && ht < 5.6;
          const ax = load1 ? dx + 0.5 : HB[0], az = load1 ? PIT[1] - 0.4 : HB[1] - 0.6, bx = load1 ? HA[0] + h1(i) * 0.2 - 0.1 : SM[0] + 0.35, bz = load1 ? HA[1] - 0.2 : SM[1] + 0.05;
          const ay = load1 ? 0.35 : 0.75, by = load1 ? 0.75 : 1.85;
          grains.set(i, mix(ax, bx, u) + (h1(i + 9) - 0.5) * 0.2, TOP + mix(ay, by, u) + 4 * u * (1 - u) * (load1 ? 0.75 : 0.7), mix(az, bz, u), u * 5, i, 0, on ? 0.7 + h1(i) * 0.7 : 0);
        }
        grains.done();
        const fed = Math.exp(-Math.pow((ht - 5.9) / 0.8, 2)), flick = 0.9 + Math.sin(time * 7.3) * 0.06 + Math.sin(time * 3.1) * 0.05;
        fireMat.emissiveIntensity = (1.7 + fed * 2.2) * flick; fire.intensity = (8 + fed * 9) * flick;

        // --- ingots ride the belt; the crane lifts each into the printer's hopper, one every two seconds
        const ct = (time % 2 + 2) % 2, feeding = t < 6.9 || t > 14.9;
        const swing = smooth((ct - 0.35) / 0.6) - smooth((ct - 1.25) / 0.6), ang = mix(aPick, aDrop, swing);
        const dip = (ct < 0.35 ? 1 - smooth(ct / 0.35) : ct > 1.75 ? smooth((ct - 1.75) / 0.25) : 0), dip2 = smooth((ct - 0.9) / 0.15) * (1 - smooth((ct - 1.1) / 0.15));
        const gy = TOP + 1.25 - dip * 0.72 - dip2 * 0.2, gx = CR[0] + Math.sin(ang) * REACH, gz = CR[1] + Math.cos(ang) * REACH;
        boom.rotation.y = ang; grab.position.set(gx, gy, gz); grab.rotation.y = ang;
        for (let k = 0; k < NI; k++) {
          let s = 1, ry = bry; const u = (k + ct / 2) / (NI - 1);
          if (k === NI - 1) { if (ct < 1.08) { v.set(gx, gy - 0.02, gz); ry = ang; } else { v.set(gx, gy - 0.02 - (ct - 1.08) * 1.2, gz); s = ct < 1.35 ? 1 : 1e-3; } }
          else { v.set(mix(BELT0[0], BELT1[0], u), BY + 0.05, mix(BELT0[1], BELT1[1], u)); if (k === 0) s = smooth(ct * 1.5) + 1e-3; }
          eu.set(0, ry, 0); q.setFromEuler(eu); ingots.setMatrixAt(k, m4.compose(v, q, sc.setScalar(s)));
          ingots.setColorAt(k, col.copy(hot).lerp(cold, smooth(Math.min(1, u) * 1.1)));
        }
        ingots.instanceMatrix.needsUpdate = ingots.instanceColor.needsUpdate = true;

        // --- the mass driver: rings fill from the breech, the capsule goes, the muzzle flashes, the line hops
        const charge = clamp((t - 11.9) / 1.6), fly = (t - FIRE) / 0.55, spent = t > FIRE ? Math.exp(-(t - FIRE) * 2.4) : 0;
        for (let k = 0; k < RN; k++) {
          const u = k / RN, lit1 = t < FIRE ? smooth((charge * 1.25 - u) * 6) * 0.75 : Math.max(spent * 0.75, Math.exp(-Math.pow((fly * fly - u) * 9, 2)));
          rings.setColorAt(k, col.copy(cDim).lerp(cHot, Math.max(lit1, 0.02 + 0.02 * Math.sin(time * 2 - k * 0.5))));
        }
        rings.instanceColor.needsUpdate = true;
        bayMat.emissiveIntensity = 0.5 + 2.4 * charge * (t < FIRE ? 1 : spent);
        const cu = fly < 0 ? 0 : fly < 1 ? fly * fly : 1 + (fly - 1) * 0.36;        // on past the muzzle, shrinking into the distance
        cap.visible = t > 12.4 && cu < 1.38; cap.position.lerpVectors(MA, MB, cu); cap.scale.setScalar(Math.max(0.05, smooth((t - 12.4) / 0.5) * (cu > 1 ? 1 - (cu - 1) / 0.42 : 1)));
        const fu = fly - 1; flashMat.opacity = fu > -0.1 && fu < 0.9 ? 0.85 * (1 - smooth(fu + 0.1)) : 0; flash.visible = flashMat.opacity > 0.01; flash.scale.setScalar(0.4 + Math.max(0, fu) * 1.5);
        earth.rotation.y = time * 0.12;
        bulbMat.emissiveIntensity = 2 + Math.sin(time * 0.7) * 0.2;
      }
    };
  }
