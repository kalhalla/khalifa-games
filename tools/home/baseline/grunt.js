  // SQUADDIES — the night raid: out of a lorry, under the searchlight, one through the slit of the pillbox, and the prisoners away home
  function buildGrunt() {
    const g = blockBase([[0.65, 0x4e3e2e], [0.8, 0x44403a], [1.0, 0x38342c]], false, 0.1);
    const T = 0.72, OLIVE = 0x5c6238, DARK = 0x2b2a28, WOOD = 0x63492f, HP = Math.PI / 2;
    // the ground: level where the camp stands, rolling at the edges, and cut by the stream
    const camp = (x, z) => {
      let hh = rise(x, z, 5.8, 0.6, 7);
      const along = x * 0.8 + z * 0.6, across = Math.abs(x * 0.6 - z * 0.8);
      if (along > 1.5 && across < 0.95) hh -= (0.52 + hh) * smooth(1 - across / 0.95) * smooth((along - 1.5) / 0.7);    // the channel
      const pd = Math.hypot(x - 1.84, z - 1.38);
      if (pd < 1.0) hh = Math.min(hh, -0.5 * smooth(1 - pd / 1.0));                                                    // the pond at its head
      return hh;
    };
    landTop(g, { nx: 40, nz: 40, base: 0.1, h: camp, colour: (hh, x, z) => hh < -0.3 ? 0x5e5040 : hh < -0.08 ? 0x5c6a3e : noise2(x * 0.7 + 9, z * 0.7) > 0.62 ? 0x64783c : 0x52803e, wall: 0x4e3e2e });

    // the lorry's way in from the barn, and its way home
    const V = (x, z) => new THREE.Vector3(x, 0, z);
    const wayIn = new THREE.CatmullRomCurve3([V(-4.9, -5.0), V(-4.95, -3.4), V(-5.25, -1.4), V(-5.3, 0.6), V(-5.3, 2.7)]);
    const wayOut = new THREE.CatmullRomCurve3([V(-5.3, 2.7), V(-5.15, 3.8), V(-4.45, 4.3), V(-3.75, 3.7), V(-3.65, 2.2), V(-4.1, -0.6), V(-4.85, -3.0), V(-4.9, -5.0)]);
    const mud = [], ruts = [], pt = new THREE.Vector3(), tn = new THREE.Vector3();
    const strip = (list, pts, w0, w1, y) => {            // a ribbon laid on the ground, w0 to w1 across
      for (let i = 0; i < pts.length - 1; i++) {
        const c = (k, w) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), x = pts[k][0] - dz / l * w, z = pts[k][1] + dx / l * w; return [x, T + y + camp(x, z), z]; };
        const n = k => (hash2(k, 3) - 0.5) * (w1 - w0) * 0.16;
        const a = c(i, w0 + n(i)), b = c(i + 1, w0 + n(i + 1)), d = c(i, w1 + n(i + 40)), e = c(i + 1, w1 + n(i + 41));
        list.push(...a, ...d, ...b, ...b, ...d, ...e);
      }
    };
    const line = (curve, n) => Array.from({ length: n + 1 }, (_, i) => { const p = curve.getPointAt(i / n); return [p.x, p.z]; });
    for (const c of [wayIn, wayOut]) { const l = line(c, 34); strip(mud, l, -0.42, 0.42, 0.02); strip(ruts, l, -0.33, -0.2, 0.035); strip(ruts, l, 0.2, 0.33, 0.035); }
    const foot = new THREE.CatmullRomCurve3([V(2.5, -1.3), V(3.1, 0.2), V(3.5, 1.35), V(4.4, 1.7)]), foot2 = new THREE.CatmullRomCurve3([V(2.5, 2.7), V(1.3, 3.8), V(-1.9, 3.75), V(-3.6, 3.2)]);
    strip(mud, line(foot, 16), -0.22, 0.22, 0.018); strip(mud, line(foot2, 24), -0.2, 0.2, 0.018);
    for (const [list, c] of [[mud, 0x7a6042], [ruts, 0x4c3c2c]]) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(list, 3));
      const m = fMesh(geo, c, 0.12); m.userData.flat = true; g.add(m);
    }
    const nearWay = (() => { const all = [...line(wayIn, 20), ...line(wayOut, 24), ...line(foot, 10), ...line(foot2, 14)]; return (x, z) => all.some(p => Math.hypot(p[0] - x, p[1] - z) < 0.5); })();
    const lea = (x, z) => camp(x, z) < -0.04 || nearWay(x, z) || Math.hypot(x + 1.3, z - 1) < 1.9 ? null : 0.71 + camp(x, z);
    scatter(g, 300, 7, lea, r => tuft(r > 0.6 ? 0x72a652 : r > 0.25 ? 0x5c8a40 : 0x93b268, 0.8 + r * 0.7));
    scatter(g, 40, 8, lea, r => pebble(0x6a6c6a, r));

    // stream out of the pond, under the bridge and off the edge; puddles in the ruts
    const water = new THREE.MeshStandardMaterial({ color: 0x3f86b8, roughness: 0.12, metalness: 0.2, flatShading: true, transparent: true, opacity: 0.72 });
    const WL = 0.5;
    g.add(lit(new THREE.BoxGeometry(S - 0.5, WL - 0.12, 5.6), water, (S + 0.5) / 2 - 0.012, (WL + 0.12) / 2, 3.3));   // one slab; the ground hides it except where the stream has cut down
    g.add(lit(new THREE.BoxGeometry(0.06, WL - BLOCK_FLOOR, 0.7), water, S + 0.02, (WL + BLOCK_FLOOR) / 2, 5.1));
    const POOLS = [[-4.7, 1.9, 0.42], [-1.0, 5.6, 0.36], [0.9, 4.9, 0.3], [0.9, 0.2, 0.34], [3.0, -0.6, 0.26], [-3.1, -1.4, 0.4], [-2.6, 5.7, 0.24]];
    const puddles = flock(new THREE.CylinderGeometry(1, 1, 0.012, 9), POOLS.length, new THREE.MeshStandardMaterial({ color: 0x5f8fb8, roughness: 0.1, metalness: 0.3 })); puddles.mesh.userData.noShadow = true;
    POOLS.forEach(([x, z, r], i) => puddles.set(i, x, T + 0.045, z, 0, i, 0, r)); g.add(puddles.mesh);
    const bridge = grp(2.88, 0.86, 2.16, -2.214);
    for (let i = 0; i < 8; i++) bridge.add(box(0.15, 0.07, 0.95, WOOD, -0.58 + i * 0.166, 0, 0, 0.2));
    bridge.add(box(1.25, 0.05, 0.05, WOOD, 0, 0.32, 0.45), box(1.25, 0.05, 0.05, WOOD, 0, 0.32, -0.45));
    for (const bx of [-0.58, 0, 0.58]) for (const bz of [-0.45, 0.45]) bridge.add(box(0.06, 0.36, 0.06, WOOD, bx, 0.16, bz));
    g.add(bridge);

    // the pillbox: squat concrete, a firing slit, sandbags, and a lid that will not be staying put
    const PB = [-1.3, 1.0], PR = -0.12;
    const pb = grp(PB[0], T - 0.02, PB[1], PR);
    const body = fMesh(jitter(new THREE.CylinderGeometry(1.15, 1.32, 1.1, 7), 0.06), 0x8e8d86, 0.1);
    body.position.y = 0.55; body.rotation.y = Math.PI / 7;
    pb.add(body, box(1.0, 0.2, 0.3, 0x15140f, 0, 0.82, 1.06, 0.02), box(1.2, 0.09, 0.4, 0x7e7c74, 0, 0.98, 1.06, 0.06), box(0.2, 0.5, 0.05, 0x6a5a48, 0.7, 0.3, 1.0, 0.06));
    for (let k = -4; k <= 4; k++) for (let r = 0; r < 2; r++) {
      if (r && Math.abs(k) > 3) continue;
      const a = (k + r * 0.5 - (r ? 0.25 : 0)) * 0.27, bag = box(0.48, 0.21, 0.3, r ? 0xa29468 : 0xb0a174, Math.sin(a) * 1.8, 0.11 + r * 0.2, Math.cos(a) * 1.8, 0.16);
      bag.rotation.y = a; pb.add(bag);
    }
    g.add(pb);
    const lid = grp(PB[0], T + 1.16, PB[1], PR);
    lid.add(cyl(1.36, 1.28, 0.24, 7, 0x807e76, 0, 0, 0, 0.08), cyl(0.3, 0.34, 0.12, 6, 0x6c6a62, -0.25, 0.16, -0.2), blob(0.16, 0x4a6a34, 0.6, 0.12, 0.3), blob(0.12, 0x5a7a3c, 0.72, 0.12, 0.05));
    lid.children[0].rotation.y = Math.PI / 7; lid.rotation.order = "YXZ";
    g.add(fuse(lid));

    // the watchtower
    const TW = [0.2, -1.75];
    for (const lx of [-0.55, 0.55]) for (const lz of [-0.55, 0.55]) g.add(cyl(0.06, 0.08, 2.6, 5, WOOD, TW[0] + lx, T + 1.3, TW[1] + lz), cyl(0.04, 0.04, 1.0, 4, WOOD, TW[0] + lx, T + 3.15, TW[1] + lz));
    for (const s of [-1, 1]) {
      const br = box(0.05, 1.9, 0.05, WOOD, TW[0], T + 1.3, TW[1] + 0.55 * s); br.rotation.z = 0.62 * s;
      const bs = box(0.05, 1.9, 0.05, WOOD, TW[0] + 0.55 * s, T + 1.3, TW[1]); bs.rotation.x = 0.62 * s;
      g.add(br, bs, box(1.3, 0.34, 0.05, WOOD, TW[0], T + 2.85, TW[1] + 0.63 * s), box(0.05, 0.34, 1.3, WOOD, TW[0] + 0.63 * s, T + 2.85, TW[1]));
    }
    g.add(box(1.35, 0.1, 1.35, WOOD, TW[0], T + 2.62, TW[1]), pyr(1.8, 0.5, 1.8, 0x3a3530, TW[0], T + 3.65, TW[1]));
    const ladder = box(0.3, 2.7, 0.05, 0x5a4530, TW[0] - 0.8, T + 1.3, TW[1]); ladder.rotation.z = -0.12; g.add(ladder);
    // its searchlight: a beam, and a pool where it lands
    const LAMP = new THREE.Vector3(TW[0], T + 3.22, TW[1] + 0.62);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.15, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const poolMat = new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false });
    const beamGeo = new THREE.ConeGeometry(1, 1, 16, 1, true); beamGeo.translate(0, -0.5, 0);
    const beam = lit(beamGeo, beamMat, LAMP.x, LAMP.y, LAMP.z), pool = lit(new THREE.CircleGeometry(1, 20).rotateX(-HP), poolMat, 0, T + 0.09, 0), lampMat = emis(0xfff0b8, 3);
    g.add(beam, pool, lit(new THREE.SphereGeometry(0.15, 8, 6), lampMat, LAMP.x, LAMP.y, LAMP.z));

    // the hut, lit from inside, and the camp's lamps
    const hut = grp(2.35, T, -2.45, -0.12);
    hut.add(box(2.3, 0.3, 1.3, 0x7a7870, 0, 0.13, 0), box(2.2, 0.72, 1.2, 0x5e4a36, 0, 0.62, 0), box(0.42, 0.72, 0.05, 0x17130f, 0.12, 0.38, 0.64), box(0.56, 0.06, 0.4, 0x6a5038, 0.12, 0.04, 0.85), box(0.18, 0.55, 0.18, 0x5a544c, -0.7, 1.5, -0.2));
    for (let i = -5; i <= 5; i++) if (Math.abs(i * 0.2 - 0.12) > 0.24) hut.add(box(0.03, 0.72, 0.03, 0x4a3828, i * 0.2, 0.62, 0.61));
    for (const s of [-1, 1]) { const r = box(2.5, 0.07, 0.95, s > 0 ? 0x3c3a3a : 0x343232, 0, 1.17, 0.37 * s); r.rotation.x = 0.52 * s; hut.add(r); }
    g.add(hut);
    const warm = emis(0xffc46a, 1.9), LMP = [[1.55, T + 0.72, -1.72, 1.5, 1.3], [3.1, T + 0.72, -1.9, 1.5, 1.3], [5.35, T + 1.33, 1.55, 1, 1], [3.55, T + 1.33, -0.5, 1, 1], [-3.2, T + 1.33, -2.3, 1, 1], [5.75, T + 1.33, -2.4, 1, 1], [-4.9, T + 1.62, -3.6, 1, 0.8]];
    const lights = flock(new THREE.BoxGeometry(0.16, 0.2, 0.16), LMP.length, warm); lights.mesh.userData.noShadow = true;
    { const m = new THREE.Matrix4(); LMP.forEach(([x, y, z, sx, sy], i) => lights.mesh.setMatrixAt(i, m.makeScale(sx, sy, i < 2 ? 0.35 : 1).setPosition(x, y, z))); }
    g.add(lights.mesh);
    for (const [x, , z] of LMP.slice(2, 6)) g.add(cyl(0.03, 0.045, 1.5, 4, WOOD, x + 0.14, T + 0.72, z), box(0.24, 0.03, 0.03, WOOD, x + 0.04, T + 1.47, z));
    const hutLight = glow(0xffb45a, 5, 5, 2); hutLight.position.set(2.5, T + 0.8, -1.2); g.add(hutLight);

    // the cage, with a gate on the near side
    const CG = [4.4, 0.55], CH = 0.78;
    for (const ex of [-1, 0, 1]) for (const ez of [-1, 0, 1]) if ((ex || ez) && !(ez === 1 && !ex)) g.add(cyl(0.035, 0.045, 1.05, 4, WOOD, CG[0] + ex * CH, T + 0.52, CG[1] + ez * CH));
    for (const px of [-0.32, 0.32]) g.add(cyl(0.035, 0.045, 1.05, 4, WOOD, CG[0] + px, T + 0.52, CG[1] + CH));
    for (const y of [0.25, 0.5, 0.75, 0.98]) {
      g.add(box(CH * 2, 0.022, 0.022, 0x9a9a96, CG[0], T + y, CG[1] - CH, 0.03));
      for (const s of [-1, 1]) g.add(box(0.022, 0.022, CH * 2, 0x9a9a96, CG[0] + CH * s, T + y, CG[1], 0.03), box(CH - 0.32, 0.022, 0.022, 0x9a9a96, CG[0] + s * (CH + 0.32) / 2, T + y, CG[1] + CH, 0.03));
    }
    const gate = grp(CG[0] + 0.32, T, CG[1] + CH);
    gate.add(box(0.6, 0.04, 0.04, WOOD, -0.3, 0.14, 0), box(0.6, 0.04, 0.04, WOOD, -0.3, 0.9, 0), box(0.04, 0.8, 0.04, WOOD, -0.59, 0.52, 0), box(0.6, 0.02, 0.02, 0x9a9a96, -0.3, 0.4, 0), box(0.6, 0.02, 0.02, 0x9a9a96, -0.3, 0.65, 0));
    g.add(fuse(gate));

    // the barn the lorry hides in
    const barn = grp(-4.9, T, -5.1);
    barn.add(box(0.1, 1.5, 2.6, 0x54402e, -0.78, 0.75, 0), box(0.1, 1.5, 2.6, 0x54402e, 0.78, 0.75, 0), box(1.6, 1.5, 0.1, 0x4a3828, 0, 0.75, -1.25), box(1.5, 0.03, 2.5, 0x1a1612, 0, 0.03, 0), box(1.66, 0.22, 0.1, 0x54402e, 0, 1.42, 1.28));
    for (const s of [-1, 1]) { const r = box(1.12, 0.08, 2.9, s > 0 ? 0x4a4644 : 0x403c3a, 0.44 * s, 1.78, 0); r.rotation.z = -0.56 * s; barn.add(r); const d = box(0.7, 1.25, 0.06, 0x6a5038, 1.15 * s, 0.63, 1.33); d.rotation.y = -0.25 * s; barn.add(d); }
    { const sh = new THREE.Shape(); sh.moveTo(-0.8, 0); sh.lineTo(0.8, 0); sh.lineTo(0, 0.52); const b = fMesh(new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }), 0x54402e, 0.06); b.position.set(0, 1.5, 1.24); barn.add(b); }
    g.add(barn);

    // cover: a broken wall, beach hedgehogs, crates. And wire
    for (let i = 0; i < 9; i++) for (let r = 0; r < 2; r++) if (!(r && hash2(i, 2) > 0.6)) { const s = box(0.27, 0.2, 0.28, 0x74746c, -3.75 + i * 0.25 + r * 0.1, T + 0.1 + r * 0.19, 4.52, 0.22); s.rotation.y = (hash2(i, r) - 0.5) * 0.3; g.add(s); }
    for (const [hx, hz, hr] of [[-0.95, 4.02, 0.3], [0.35, 4.02, 1.1], [1.6, 5.5, 2.0], [-0.4, 6.0, 0.8]]) {
      const hh = grp(hx, T + 0.24, hz, hr);
      for (let k = 0; k < 3; k++) { const b = box(0.08, 0.84, 0.08, 0x4a3f38, 0, 0, 0, 0.1); b.rotation.set(k === 0 ? 0.9 : k === 1 ? -0.9 : 0, 0, k === 2 ? 1.57 : (k ? 0.5 : -0.5)); hh.add(b); }
      g.add(hh);
    }
    for (let k = 0; k < 6; k++) {
      const x = -3.0 + k * 0.62, z = 3.12 + Math.sin(k * 1.3) * 0.07;
      g.add(cyl(0.03, 0.04, 0.5, 4, 0x4a4238, x, T + 0.25, z));
      if (k < 5) for (let q = 0; q < 4; q++) { const c = fMesh(new THREE.TorusGeometry(0.13, 0.012, 3, 7), 0x9a9a96, 0.05); c.position.set(x + 0.08 + q * 0.155, T + 0.17, z); c.rotation.y = 1.2 + (q % 2) * 0.5; g.add(c); }
    }
    for (const [x, y, z, r] of [[1.15, 0.17, -1.5, 0.2], [1.2, 0.17, -1.95, 0.5], [1.18, 0.5, -1.72, 0.1], [5.7, 0.17, 0.4, 0.3]]) { const c = box(0.36, 0.33, 0.36, 0x7a6038, x, T + y, z, 0.14); c.rotation.y = r; g.add(c); }
    g.add(cyl(0.025, 0.03, 0.6, 4, WOOD, 2.5, T + 0.3, 5.3), cyl(0.11, 0.11, 0.04, 8, DARK, 2.1, T + 0.03, 5.8), cyl(0.11, 0.11, 0.04, 8, DARK, 3.1, T + 0.03, 5.6));
    const mines = sign("MINES", 0.6, 0.3, "#e8e0c8", "#b3261e"); mines.position.set(2.5, T + 0.62, 5.33); g.add(mines);

    // the far side: gun pit, staff car, radio mast, pines
    const FK = [5.0, -4.4];
    for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, bag = box(0.46, 0.22, 0.28, 0xa89a6e, FK[0] + Math.sin(a) * 0.82, T + 0.11, FK[1] + Math.cos(a) * 0.82, 0.14); bag.rotation.y = a; g.add(bag); }
    g.add(cyl(0.3, 0.36, 0.2, 8, DARK, FK[0], T + 0.1, FK[1]), box(0.36, 0.3, 0.36, 0x4a4c44, FK[0], T + 0.35, FK[1]));
    for (const bx of [-0.09, 0.09]) { const b = cyl(0.035, 0.045, 1.5, 6, DARK, FK[0] + bx, T + 0.95, FK[1] + 0.35, 0.04); b.rotation.x = 0.75; g.add(b); }
    const car = grp(-1.75, T, -2.9, 0.25);
    car.add(box(1.2, 0.26, 0.6, 0x5c6060, 0, 0.32, 0), box(0.5, 0.26, 0.54, 0x4c5050, -0.18, 0.56, 0), box(0.04, 0.2, 0.44, 0x9ab0c0, 0.09, 0.56, 0), box(0.3, 0.12, 0.44, 0x5c6060, 0.42, 0.5, 0));
    for (const wx of [-0.38, 0.4]) for (const wz of [-0.31, 0.31]) { const w = cyl(0.16, 0.16, 0.1, 8, 0x1c1a16, wx, 0.16, wz, 0.04); w.rotation.x = HP; car.add(w); }
    g.add(car);
    g.add(cyl(0.025, 0.05, 4.2, 4, 0x55524a, 0.7, T + 2.1, -5.65), box(0.5, 0.03, 0.03, 0x55524a, 0.7, T + 3.4, -5.65, 0.03), box(0.36, 0.03, 0.03, 0x55524a, 0.7, T + 3.8, -5.65, 0.03), box(0.4, 0.34, 0.3, OLIVE, 1.05, T + 0.17, -5.5));
    const mastMat = emis(0xff2a30, 1.5); g.add(lit(new THREE.SphereGeometry(0.08, 6, 5), mastMat, 0.7, T + 4.25, -5.65));
    for (const [px, pz, ps] of [[-3.4, -5.5, 1.15], [-6.2, -3.3, 0.8], [-3.0, -4.3, 0.85], [-1.5, -5.6, 1.1], [-0.4, -4.5, 0.75], [2.4, -5.4, 1.05], [3.6, -4.6, 0.8], [6.1, -5.8, 0.9], [6.1, -1.0, 0.8], [3.3, -6.0, 0.7]]) g.add(pine(px, pz, ps));
    for (const [rx, rz, rs] of [[-6.2, 4.6, 0.34], [5.9, 2.6, 0.32], [-5.4, 5.9, 0.4], [4.9, -2.6, 0.25]]) g.add(blob(rs, 0x6c6e6c, rx, 0.66 + rs * 0.4, rz));

    // the lorry
    const lorry = new THREE.Group(); lorry.rotation.order = "YXZ";
    lorry.add(box(0.5, 0.5, 0.74, OLIVE, 0.5, 0.58, 0), box(0.36, 0.3, 0.62, OLIVE, 0.9, 0.45, 0), box(0.03, 0.2, 0.6, 0x8aa0b0, 0.76, 0.7, 0, 0.04), box(2.0, 0.12, 0.6, DARK, 0.05, 0.27, 0), box(0.06, 0.2, 0.4, DARK, 1.09, 0.45, 0),
      box(1.12, 0.16, 0.8, OLIVE, -0.34, 0.4, 0), box(1.1, 0.5, 0.78, 0x7a7650, -0.34, 0.7, 0), box(1.1, 0.16, 0.58, 0x837f58, -0.34, 1.0, 0), box(0.02, 0.44, 0.6, 0x15140f, -0.9, 0.72, 0, 0.02), box(0.16, 0.05, 0.76, 0x6a6644, -0.34, 1.06, 0), box(0.03, 0.12, 0.2, 0xf4f1e8, 1.12, 0.32, 0.18, 0.02));
    for (const x of [-0.75, -0.42, 0.85]) for (const z of [-0.36, 0.36]) { const w = cyl(0.19, 0.19, 0.13, 9, 0x1c1a16, x, 0.19, z, 0.06); w.rotation.x = HP; lorry.add(w); }
    g.add(fuse(lorry));

    // Everyone on foot is one draw call. Each has a list of marks to hit: [when, x, z, lean on the way there (0 upright, 0.4 stooped, 1.38 crawling), out of sight, way to face]
    const L = 28.6, BOOM = 12.0, THROW = 11.0, GO = 22.4;
    const homeward = (t0, k = 1) => { let t = t0; return [[0.45, 4.4, 1.75], [0.45, 3.3, 1.62], [0.5, 2.5, 2.7], [0.6, 1.3, 3.85], [1.2, -2.0, 3.75], [0.6, -3.5, 3.2], [0.7, -4.4, 1.5], [0.35, -5.3, 1.1], [0.25, -5.3, 1.9]].map(([d, x, z]) => [t += d * k, x, z, 0.12, 0]); };
    const jail = [[4.15, 0.45], [4.7, 0.25], [4.55, 0.85]];
    const tracks = [];
    for (let i = 0; i < 4; i++) {                        // the squad
      const d = i * 0.38, wx = -1.95 - i * 0.5, fx = 0.2 - i * 0.6, k = [[0, -5.3, 1.9, 0, 1], [2.9 + d, -5.3, 1.9, 0, 1], [3.2 + d, -5.3, 1.0, 0, 0], [3.55 + d, -4.5, 1.1, 0.35, 0], [4.45 + d, -4.25, 3.4, 0.35, 0], [4.95 + d, -4.1, 4.75, 0.35, 0], [5.25 + d + (3 - i) * 0.22, wx, 4.95, 0.35, 0],
        [6.75 + i * 0.14, wx, 4.95, 0.5, 0, Math.PI], [7.7 + i * 0.05, wx + 0.95, 4.8, 1.38, 0], [8.8 + i * 0.13, wx + 0.95, 4.8, 1.38, 0], [9.9 + i * 0.13, fx, 4.6, 1.38, 0], [10.5, fx, 4.55, 0.55, 0, Math.PI]];
      if (i < 2) k.push([12.75 + i * 0.3, fx, 4.55, 0.55, 0, Math.PI], [13.6 + i * 0.3, 1.5, 3.7, 0.3, 0], [14.2 + i * 0.3, 2.5, 2.7, 0.2, 0], [14.75 + i * 0.3, 3.3, 1.62, 0.2, 0], [15.1 + i * 0.3, i ? 3.45 : 3.95, i ? 1.25 : 1.72, 0.1, 0], [16.9 + i * 0.35, i ? 3.45 : 3.95, i ? 1.25 : 1.72, 0, 0, i ? 1.2 : 2.6], ...homeward(16.6 + i * 0.35, 1.0).slice(1));
      else k.push([12.6, fx, 4.55, 0.55, 0, Math.PI], [13.2, fx - 0.2, 4.3, 0.1, 0], [18.9 + (i - 2) * 0.35, fx - 0.2, 4.3, 0.1, 0, i === 2 ? 2.4 : -2.6], [19.8 + (i - 2) * 0.35, -3.5, 3.4, 0.2, 0], [20.5 + (i - 2) * 0.35, -4.4, 1.5, 0.2, 0], [20.85 + (i - 2) * 0.35, -5.3, 1.1, 0.1, 0], [21.1 + (i - 2) * 0.35, -5.3, 1.9, 0.1, 0]);
      k.push([k[k.length - 1][0] + 0.02, -5.3, 1.9, 0, 1]);
      tracks.push(k);
    }
    for (let j = 0; j < 3; j++) {                        // the prisoners: away in the lorry; and later, the next lot marched out of the hut
      const [jx, jz] = jail[j], o = 23.5 + j * 0.55;
      tracks.push([[0, jx, jz, 0, 0], [15.55 + j * 0.38, jx, jz, 0, 0, [0.2, -0.6, 0.5][j]], ...homeward(15.6 + j * 0.38), [20.75 + j * 0.38, -5.3, 1.9, 0, 1], [22, 2.45, -2.2, 0, 1], [o, 2.45, -2.2, 0, 1], [o + 0.5, 2.5, -1.3, 0, 0], [o + 1.5, 3.1, 0.2, 0.1, 0], [o + 2.3, 3.5, 1.45, 0.1, 0], [o + 2.9, 4.4, 1.72, 0.1, 0], [o + 3.5, jx, jz, 0.1, 0]]);
    }
    const bolt = (t0, pts, s) => { let t = t0, [x, z] = pts[0]; return pts.slice(1).map(([a, b]) => { t += Math.hypot(a - x, b - z) / s; x = a; z = b; return [t, a, b, 0.12, 0]; }); };
    // the guards: one at the gate, two in the pillbox, one asleep on a crate. Nobody is hurt; everybody legs it
    tracks.push([[0, 3.7, 1.95, 0, 0], [12.5, 3.7, 1.95, 0, 0, 0.6], ...bolt(12.5, [[3.7, 1.95], [3.2, 0.4], [2.5, -1.25], [2.45, -2.2]], 3), [22.9, 2.45, -2.2, 0, 1], ...bolt(22.9, [[2.45, -2.2], [2.5, -1.25], [3.05, 0.2], [3.35, 1.4], [3.7, 1.95]], 1.25)]);
    for (let i = 0; i < 2; i++) tracks.push([[0, -0.9, 0.2, 0, 1], [12.9 + i * 0.5, -0.9, 0.2, 0, 1], ...bolt(12.9 + i * 0.5, [[-0.9, 0.2], [0.35, -0.25], [1.5, -0.75], [2.5, -1.25], [2.45, -2.2]], 2.6), [23.8 + i * 0.6, 2.45, -2.2, 0, 1], ...bolt(23.8 + i * 0.6, [[2.45, -2.2], [2.5, -1.25], [1.5, -0.75], [0.35, -0.25], [-0.9, 0.2]], 1.6), [L, -0.9, 0.2, 0, 1]]);
    tracks.push([[0, 1.22, -1.36, 0, 0], [12.35, 1.22, -1.36, 0, 0, 0.3], ...bolt(12.35, [[1.22, -1.36], [1.8, -1.0], [2.5, -1.25], [2.45, -2.2]], 3.2), [25.4, 2.45, -2.2, 0, 1], ...bolt(25.4, [[2.45, -2.2], [2.5, -1.25], [1.8, -1.0], [1.22, -1.36]], 1.3)]);
    const N = tracks.length, KHAKI = 0x7a6a42, GREY = 0x6a7074, folk = [];
    for (let i = 0; i < 4; i++) folk.push({ shirt: [KHAKI, 0x82724a, 0x72643e, 0x7e6e48][i], trousers: 0x5e5236, skin: [0xe0a888, 0xe8b898, 0xe0b890, 0x9a6a48][i], s: [1.05, 1.0, 0.92, 1.12][i] });
    for (let j = 0; j < 3; j++) folk.push({ shirt: [0xd8cba8, 0x8aa0b8, 0xc8b48a][j], trousers: 0x5a5648, hat: [0x5a3a24, null, 0xb06a30][j], s: 0.98 });
    for (let j = 0; j < 4; j++) folk.push({ shirt: GREY, trousers: 0x565c60, hat: 0x444a4c, s: 1.0 });
    folk.push({ shirt: GREY, trousers: 0x565c60, hat: 0x444a4c, s: 1.0 });                    // up the tower
    for (const k of tracks) {                            // work out headings and ground covered once
      let far = 0, h = k.find((p, i) => i && Math.hypot(p[1] - k[i - 1][1], p[2] - k[i - 1][2]) > 0.05); h = h ? Math.atan2(h[1] - k[0][1], h[2] - k[0][2]) : 0;
      for (let i = 0; i < k.length; i++) { if (i) { const dx = k[i][1] - k[i - 1][1], dz = k[i][2] - k[i - 1][2], d = Math.hypot(dx, dz); if (d > 0.02) h = Math.atan2(dx, dz); far += k[i][4] ? 0 : d; } k[i][6] = k[i][5] === undefined ? h : k[i][5]; k[i][7] = far; }
    }
    const R = { x: 0, z: 0, lean: 0, hid: 0, s: 0, c: 0, far: 0, v: 0 };
    function mark(k, u) {                                // straight between marks
      u = Math.max(0, Math.min(L - 0.001, u)); let i = 0; while (i < k.length - 2 && u >= k[i + 1][0]) i++;
      const a = k[i], b = k[i + 1], f = Math.min(1, (u - a[0]) / Math.max(0.001, b[0] - a[0]));
      R.x = a[1] + (b[1] - a[1]) * f; R.z = a[2] + (b[2] - a[2]) * f; R.lean = b[3]; R.hid = b[4]; R.s = Math.sin(b[6]); R.c = Math.cos(b[6]); R.far = a[7] + (b[7] - a[7]) * f; R.v = u >= b[0] ? 0 : (b[7] - a[7]) / Math.max(0.001, b[0] - a[0]);
    }
    const A = { x: 0, z: 0, lean: 0, hid: 0, ry: 0, far: 0, v: 0 };
    function walk(k, u) {                                // and smoothed over a third of a second, so nobody turns or stops dead
      let x = 0, z = 0, l = 0, s = 0, c = 0, f = 0, v = 0;
      for (let q = -2; q <= 2; q++) { mark(k, u + q * 0.08); x += R.x; z += R.z; l += R.lean; s += R.s; c += R.c; f += R.far; v += R.v; }
      mark(k, u); A.hid = R.hid; A.x = x / 5; A.z = z / 5; A.lean = l / 5; A.ry = Math.atan2(s, c); A.far = f / 5; A.v = v / 5;
      if (Math.abs(R.x - A.x) + Math.abs(R.z - A.z) > 1) { A.x = R.x; A.z = R.z; }                  // changing places out of sight
    }
    const crew = troupe(folk); g.add(crew.mesh);
    // tin hats and rifles for the squad
    const tin = new THREE.Group(); tin.add(cyl(0.155, 0.17, 0.025, 9, 0x6a6a3c, 0, 0, 0), cyl(0.06, 0.115, 0.075, 8, 0x74744a, 0, 0.045, 0)); bake(tin);
    const tins = flock(tin.children[0].geometry, 4);
    const gun = new THREE.Group(); gun.add(box(0.045, 0.06, 0.3, 0x5a3c22, 0, 0, -0.08), box(0.03, 0.03, 0.34, 0x2a2a2c, 0, 0.01, 0.2)); bake(gun);
    const guns = flock(gun.children[0].geometry, 4); g.add(tins.mesh, guns.mesh);
    const dog = grp(1.95, T, -1.15); dog.add(box(0.15, 0.15, 0.34, 0x5a4430, 0, 0.13, 0), box(0.13, 0.14, 0.17, 0x4a3828, 0, 0.24, 0.22), box(0.07, 0.06, 0.09, 0x2a2018, 0, 0.2, 0.33), box(0.04, 0.04, 0.2, 0x4a3828, 0, 0.16, -0.24));
    g.add(fuse(dog));

    // storm cloud, rain, and the splashes it makes
    const storm = new THREE.Group();
    for (const [cx, cy, cz, cr] of [[-1.8, 9.3, -4.3, 1.5], [0.4, 9.6, -4.0, 1.8], [2.4, 9.3, -4.6, 1.35], [-0.6, 9.2, -5.4, 1.3], [-3.5, 9.1, -4.0, 1.1], [1.5, 9.1, -2.9, 1.1], [4.0, 9.2, -4.1, 0.9]]) { const puff = blob(cr, 0x4a5068, cx, cy, cz, 0.12, 0.3); puff.scale.y = 0.48; storm.add(puff); }
    g.add(fuse(storm));
    storm.traverse(o => { o.userData.noShadow = true; });   // the cloud must not black out the camp
    const DROPS = 130, rainPos = new Float32Array(DROPS * 6), rainSeed = [];
    for (let i = 0; i < DROPS; i++) { const a = hash2(i, 91) * Math.PI * 2, r = Math.sqrt(hash2(i, 92)) * 6.2; rainSeed.push([Math.cos(a) * r, Math.sin(a) * r * 0.8 - 1.2, hash2(i, 93) * 9]); }
    const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
    const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xa8bce0, transparent: true, opacity: 0.5 })); rain.frustumCulled = false; g.add(rain);
    const SPL = 26, splash = flock(new THREE.ConeGeometry(0.05, 0.09, 4, 1, true).rotateX(Math.PI), SPL, new THREE.MeshBasicMaterial({ color: 0x9fb8dc })); splash.mesh.userData.noShadow = true; g.add(splash.mesh);

    // the fight: tracer out of the slit, the grenade, and what comes of it
    const SLIT = new THREE.Vector3(PB[0] + Math.sin(PR) * 1.2, T + 0.82, PB[1] + Math.cos(PR) * 1.2);
    const TRC = 7, tracers = flock(new THREE.BoxGeometry(0.05, 0.05, 0.8), TRC, new THREE.MeshBasicMaterial({ color: 0xff7a3a })); tracers.mesh.userData.noShadow = true;
    const flash = flock(new THREE.OctahedronGeometry(0.2, 0), 2, new THREE.MeshBasicMaterial({ color: 0xfff0b0 })); flash.mesh.userData.noShadow = true;
    const grenade = dyn(blob(0.1, 0x2f3a22, 0, 0, 0, 0.05, 0.1));
    const fireMat = new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), coreMat = fireMat.clone(); coreMat.color.set(0xfff6d0);
    const fireball = lit(new THREE.IcosahedronGeometry(1, 1), fireMat), core = lit(new THREE.IcosahedronGeometry(0.6, 1), coreMat);
    const boom = glow(0xff9a3a, 0, 9, 2); boom.position.set(SLIT.x, SLIT.y + 0.8, SLIT.z + 0.7);
    const JUNK = 18, junk = flock(fMesh(jitter(new THREE.BoxGeometry(0.16, 0.12, 0.18), 0.05), 0x9a968a, 0.3).geometry, JUNK);
    const smokeMat = new THREE.MeshLambertMaterial({ color: 0x4a4a50, transparent: true, opacity: 0.5, flatShading: true, depthWrite: false });
    const SMK = 9, smoke = flock(jitter(new THREE.IcosahedronGeometry(0.42, 0), 0.12), SMK, smokeMat); smoke.mesh.userData.noShadow = true;
    const slitFire = emis(0xff7a1a, 0), slit = lit(new THREE.BoxGeometry(0.86, 0.1, 0.05), slitFire, SLIT.x, SLIT.y, SLIT.z + 0.02); slit.rotation.y = PR;
    g.add(tracers.mesh, flash.mesh, grenade, fireball, core, boom, junk.mesh, smoke.mesh, slit);

    const aim = [[0, 2.2, 3.9], [2.6, 0.8, 3.4], [5.0, 3.4, 4.6], [6.6, 1.6, 4.3], [8.2, -1.75, 4.2], [9.6, -4.2, 3.3], [10.4, -0.5, 4.3], [12.0, -0.5, 4.4], [12.5, 2.5, 5.5], [13.1, -3.5, 1.5], [14, 0.5, 5.5], [23, 0.5, 5.5], [24.6, -2.5, 4.2], [26.6, 1.0, 5.0], [L, 2.2, 3.9]];
    const dir = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);
    const bump = (u, a, b, e = 0.25) => smooth((u - a) / e) * (1 - smooth((u - b) / e));
    return {
      group: g,
      animate(t) {
        const u = ((t % L) + L) % L, b = u - BOOM;
        // lorry: out of the barn with its lamps off, home with a full load
        const out = u > GO - 0.4, cu = out ? smooth((u - GO) / 4.0) : smooth(u / 2.8), curve = out ? wayOut : wayIn;
        curve.getPointAt(Math.min(0.9999, cu), pt); curve.getTangentAt(Math.min(0.9999, Math.max(0.0001, cu)), tn);
        const go = cu * (1 - cu) * 4;
        lorry.position.set(pt.x, T + 0.02 + Math.abs(Math.sin(cu * 60)) * 0.025 * go + bump(u, 18.5, 22.6, 0.3) * Math.max(0, Math.sin(t * 7)) * 0.02, pt.z);
        lorry.rotation.set(0, Math.atan2(-tn.z, tn.x), Math.sin(cu * 41) * 0.02 * go);

        // the searchlight
        let i = 0; while (i < aim.length - 2 && u > aim[i + 1][0]) i++;
        const e = smooth((u - aim[i][0]) / (aim[i + 1][0] - aim[i][0])), ax = aim[i][1] + (aim[i + 1][1] - aim[i][1]) * e, az = aim[i][2] + (aim[i + 1][2] - aim[i][2]) * e;
        const power = b > 0 ? Math.max(b < 1.6 ? (Math.sin(b * 31) > -0.2 ? 1 - b / 2.4 : 0.1) : 0, smooth((u - 23.2) / 0.5)) : 1;
        dir.set(ax - LAMP.x, T - LAMP.y, az - LAMP.z); const far = dir.length();
        beam.quaternion.setFromUnitVectors(DOWN, dir.normalize()); beam.scale.set(0.85, far, 0.85); beam.visible = pool.visible = power > 0.02;
        beamMat.opacity = 0.17 * power; poolMat.opacity = 0.26 * power; lampMat.emissiveIntensity = 0.15 + 3 * power;
        pool.position.x = ax; pool.position.z = az; pool.scale.set(0.95, 1, 1.05);

        for (let p = 0; p < N; p++) {
          walk(tracks[p], u);
          const s = folk[p].s, crawl = smooth((A.lean - 0.6) / 0.6), run = smooth(A.v / 1.6);
          let y = T + 0.02 + 0.16 * smooth(-camp(A.x, A.z) / 0.2), swing = run * (p < 7 ? 0.95 : 0.85), lift = 0, tilt = A.lean, stride = A.far * 9 / s;
          if (p < 4) {                                   // squad
            lift = 0.75 * (1 - crawl) * (1 - run * 0.3) + crawl * 2.5; y += crawl * 0.09;
            swing = swing * (1 - crawl * 0.45);
            if (A.lean > 0.3 && A.lean < 0.7) y -= 0.1 * (1 - run);
            if (p === 0) { const up = bump(u, THROW - 0.55, THROW + 0.45, 0.18), th = smooth((u - THROW + 0.12) / 0.16); tilt = tilt * (1 - up) + up * (-0.22 + th * 0.5); lift = lift * (1 - up) + up * (3.0 - th * 1.8); y += up * 0.1; }
            const duck = bump(b, -0.15, 0.55, 0.12) * (u < 13 ? 1 : 0); y -= duck * 0.12; tilt += duck * 0.3;
            if (p === 3 && u > 14 && u < 18.6) lift = 0.5 + 1.9 * Math.max(0, Math.sin(t * 6)) * bump(u, 15.6, 18.4, 0.3);          // "this way, lads"
          } else if (p < 7) {                            // prisoners
            const j = p - 4, free = bump(u, 15.2, 20.4, 0.3); lift = free * (run ? 2.6 + Math.sin(t * 9 + j * 2) * 0.35 : 2.8);
            if (b > 0 && u < 15.6) y += Math.max(0, Math.sin(t * 8 + j * 2)) * 0.08;
            
          } else {                                       // guards
            const j = p - 7; if (b > 0 && u < 22) { lift = 2.7 + Math.sin(t * 13 + j) * 0.3; } else if (j === 0 && !run) lift = 0.5;
            if (j === 3 && !run && (u < BOOM + 0.1 || u > 27.4)) { const z = u < BOOM ? 1 : smooth((u - 27.5) / 0.6); y += 0.12 * z; tilt = 0.32 * z + Math.sin(t * 1.4) * 0.05 * z; lift = 0.2; }                     // sound asleep
          }
          if (A.hid) y = -1.2;                           // inside a lorry, a hut or a pillbox
          crew.set(p, A.x, y, A.z, A.ry, stride, swing, lift, tilt);
          if (p < 4) {
            const hy = Math.cos(tilt) * 0.66 * s, hf = Math.sin(tilt) * 0.62 * s, sx = Math.sin(A.ry), sz = Math.cos(A.ry);
            tins.set(p, A.x + sx * hf, y + hy + crawl * 0.12 + 0.02, A.z + sz * hf, 0, A.ry, 0, s);
            const gf = hf * 0.8 + 0.17 + crawl * 0.24, side = crawl ? 0.12 : 0.03;
            guns.set(p, A.x + sx * gf + sz * side, y + (crawl > 0.5 ? 0.12 : 0.4 * s * Math.cos(tilt) + 0.02), A.z + sz * gf - sx * side, 0, A.ry - (1 - crawl) * run * 0.9, 0, 1);
          }
        }
        const cower = bump(b, 0.1, 9.5, 0.3);
        crew.set(N, TW[0] - 0.1, T + 2.68 - cower * 0.2, TW[1] + 0.05, Math.atan2(ax - TW[0], az - TW[1]), 0, 0, 0.9 + cower * 1.8, cower * 0.25);
        crew.done(); tins.done(); guns.done();
        const bark = bump(b, 0.2, 7, 0.2); dog.position.y = T + bark * Math.max(0, Math.sin(t * 13)) * 0.07; dog.rotation.set(-bark * 0.14, 0.2 + bark * -0.6, 0);
        gate.rotation.y = 2.0 * smooth((u - 15.2) / 0.45) * (1 - smooth((u - 27.5) / 0.7)) + bump(u, 15.6, 16.3, 0.1) * Math.sin(t * 16) * 0.05;

        // spotted: the gun wakes up, wild and high
        const firing = u > 10.35 && u < BOOM - 0.15;
        for (let k = 0; k < TRC; k++) {
          const c = t * 2.3 + k / TRC, n = Math.floor(c), f = (c - n) / 0.5, yaw = PR + (hash2(n % 991, k) - 0.35) * 0.85;
          tracers.set(k, SLIT.x + Math.sin(yaw) * f * 4.6, SLIT.y + f * (0.15 + hash2(k, n % 991) * 0.5), SLIT.z + 0.4 + Math.cos(yaw) * f * 4.6, 0, yaw, 0, firing && f < 1 ? Math.min(1, (1 - f) * 5) : 0);
        }
        tracers.done();
        flash.set(0, SLIT.x - 0.12, SLIT.y, SLIT.z + 0.2, 0, 0, t * 40, firing && Math.floor(t * 18) % 2 ? 1 : 0); flash.set(1, SLIT.x + 0.2, SLIT.y, SLIT.z + 0.2, 0, 0, t * 30, firing && Math.floor(t * 15) % 3 === 0 ? 0.8 : 0); flash.done();
        const v = (u - THROW) / 0.72; grenade.visible = v > 0 && v < 1;
        if (grenade.visible) { grenade.position.set(0.3 + (SLIT.x - 0.3) * v, T + 0.95 + (SLIT.y - T - 0.95) * v + Math.sin(v * Math.PI) * 1.5, 4.45 + (SLIT.z - 4.45) * v); grenade.rotation.x = -t * 14; }

        const x = b / 1.0, live = x > 0 && x < 1;
        fireMat.opacity = live ? (1 - x) * 0.9 : 0; coreMat.opacity = live ? Math.max(0, 1 - x * 2.2) : 0; fireball.visible = core.visible = live;
        if (live) { fireball.position.set(SLIT.x, SLIT.y + 0.35 + x * 0.7, SLIT.z - 0.4); core.position.copy(fireball.position); fireball.scale.setScalar(0.5 + 1.5 * Math.sqrt(x)); core.scale.setScalar(0.5 + 1.1 * x); }
        slitFire.emissiveIntensity = b > 0 && b < 9 ? (1.9 + Math.sin(t * 17) * 0.8) * (1 - b / 9) : firing ? 1 : 0.35 * (b > 0 ? smooth((u - 26.5) / 0.5) : 1);
        boom.intensity = live ? 40 * (1 - x) * (1 - x) + 4 : b > 0 && b < 7 ? (4 + Math.sin(t * 15) * 1.5) * (1 - b / 7) : 0;
        // the lid goes up, comes down hard and crooked, and is heaved straight by the two who live there
        const la = b / 1.25, up = la > 0 && la < 1 ? 4 * la * (1 - la) * 1.9 : la > 1 && la < 1.35 ? Math.sin((la - 1) / 0.35 * Math.PI) * 0.16 : 0, skew = smooth(la) * (1 - smooth((u - 27.0) / 0.9));
        lid.position.set(PB[0] + skew * 0.22, T + 1.16 + up + skew * 0.05, PB[1] - skew * 0.1); lid.rotation.set(-0.5 * Math.sin(Math.min(1, Math.max(0, la)) * Math.PI) - 0.07 * skew, PR + skew * 0.5, skew * -0.13 + (la > 0 && la < 1 ? Math.sin(la * 6) * 0.2 : 0) + bump(u, 26.7, 27.8, 0.2) * Math.sin(t * 24) * 0.03);
        for (let k = 0; k < JUNK; k++) {
          const h1 = hash2(k, 61), h2 = hash2(k, 62), a = k / JUNK * Math.PI * 2, sp = 1.1 + h1 * 1.5, tt = Math.max(0, b - 0.02), hgt = SLIT.y + 0.2 + (3.2 + h2 * 2.6) * tt - 5.2 * tt * tt, end = 1 - smooth((b - 2.2 - h1 * 1.5) / 0.8);
          const land = ((3.2 + h2 * 2.6) + Math.sqrt((3.2 + h2 * 2.6) ** 2 + 4 * 5.2 * 0.95)) / 10.4, td = Math.min(tt, land);
          junk.set(k, SLIT.x + Math.cos(a) * sp * td, Math.max(T + 0.06, tt < land ? hgt : 0), SLIT.z - 0.3 + Math.sin(a) * sp * td * 0.95, td * 9 + k, td * 7, k, b > 0 && b < 5 ? (0.6 + h2 * 0.8) * end : 0);
        }
        junk.done();
        for (let k = 0; k < SMK; k++) {
          const c = t * 0.42 + k / SMK, q = c - Math.floor(c), born = b - q / 0.42, on = born > 0.05 && born < 7.5 ? 1 - smooth((born - 4.5) / 3) : 0;
          smoke.set(k, SLIT.x + Math.sin(k * 2.1 + q * 3) * 0.22 + q * 0.9, SLIT.y + 0.3 + q * 3.4, SLIT.z - 0.35 + Math.cos(k * 1.7) * 0.2, k, q * 2 + k, 0, on * (0.4 + q * 1.5) * Math.min(1, (1 - q) * 3));
        }
        smoke.done();
        mastMat.emissiveIntensity = Math.sin(t * 2.8) > 0.4 ? 2.4 : 0.2;
        for (let i = 0; i < DROPS; i++) {
          const s = rainSeed[i], y = 8.9 - ((t * 10 + s[2]) % 8.2);
          rainPos[i * 6] = s[0]; rainPos[i * 6 + 1] = y; rainPos[i * 6 + 2] = s[1];
          rainPos[i * 6 + 3] = s[0] + 0.06; rainPos[i * 6 + 4] = y + 0.42; rainPos[i * 6 + 5] = s[1];
        }
        rainGeo.attributes.position.needsUpdate = true;
        for (let k = 0; k < SPL; k++) { const c = t * 2.6 + k * 0.381, n = Math.floor(c) % 983, q = c - Math.floor(c), sx = (hash2(n, k + 3) - 0.5) * 11.4, sz = (hash2(k + 5, n) - 0.5) * 11.4; splash.set(k, sx, T + 0.06, sz, 0, k, 0, camp(sx, sz) < -0.04 ? 0 : Math.sin(q * Math.PI) * 1.1); }
        splash.done();
      }
    };
  }
