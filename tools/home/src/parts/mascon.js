  // MASCON — the seed factory at work: lunar lander, supply runs, digger and assembly bots, modules, the mass driver firing
  function buildMascon() {
    const g = blockBase([[0.4, 0x74716c], [0.5, 0x74716c], [0.9, 0x5c5a58], [1.25, 0x424247]], false);
    const regH = (x, z) => rise(x, z, 6.1, 0.6, 10);
    landTop(g, { h: regH, colour: 0x8a8781, wall: 0x74716c });
    scatter(g, 130, 10, (x, z) => 0.72 + regH(x, z), r => pebble(r > 0.5 ? 0x77746e : 0x9b978f, r));
    const TOP = 0.72;
    const WHITE = 0xeceae4, GOLD = 0xd9a441, DARK = 0x2a2a2e, PANEL = 0x1f2f6a, STEEL = 0x8f8c86;

    // crater on the right, rocks
    const CR = [3.9, 2.0];
    const rim = fMesh(jitter(new THREE.TorusGeometry(1.6, 0.42, 6, 16), 0.2), 0x9b978f, 0.16);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(CR[0], TOP - 0.04, CR[1]);
    g.add(rim, cyl(1.4, 1.4, 0.04, 14, 0x2b2b2e, CR[0], TOP + 0.03, CR[1], 0.08));
    for (const [rx, rz, rs] of [[5.2, -1.0, 0.36], [-5.3, 1.0, 0.4], [0.2, 5.3, 0.3], [-2.9, 4.7, 0.26], [1.6, -3.2, 0.3], [-4.4, -3.0, 0.34], [2.6, 4.9, 0.22]]) {
      const rock = blob(rs, 0x77746e, rx, TOP - 0.04 + rs * 0.3, rz, 0.22, 0.4);
      rock.rotation.set(rx, rz, rs);
      g.add(rock);
    }

    // the lunar lander: white Starship, navy band, cargo lift down the side
    const SHIP = new THREE.Vector3(-0.7, TOP, -1.3);
    const ship = grp(SHIP.x, SHIP.y, SHIP.z);
    const nose = fMesh(new THREE.SphereGeometry(0.62, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), WHITE, 0.05);
    nose.scale.y = 1.9;
    nose.position.y = 5.3;
    ship.add(cyl(0.62, 0.62, 4.6, 12, WHITE, 0, 3.0, 0, 0.05), nose, cyl(0.635, 0.635, 0.5, 12, 0x1d2235, 0, 4.5, 0, 0.04), cyl(0.62, 0.7, 0.5, 12, 0xd6d3cc, 0, 0.95, 0, 0.06),
      cyl(0.3, 0.42, 0.3, 8, 0x3a3a40, 0, 0.6, 0), box(0.5, 0.7, 0.05, 0x1d2235, 0, 3.4, 0.62, 0.03),
      box(0.04, 2.9, 0.04, STEEL, -0.27, 1.95, 0.66), box(0.04, 2.9, 0.04, STEEL, 0.27, 1.95, 0.66));
    for (let k = 1; k < 4; k++) ship.add(cyl(0.626, 0.626, 0.02, 12, 0xcfcdc6, 0, 1.2 + k * 0.78, 0, 0.03));
    const windows = lit(new THREE.CylinderGeometry(0.64, 0.64, 0.07, 12), emis(0xffe3b0, 1.1), 0, 5.0, 0);
    ship.add(windows);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + Math.PI / 4;
      const leg = box(0.1, 1.5, 0.1, 0xbdbab3, Math.cos(a) * 0.95, 0.65, Math.sin(a) * 0.95);
      leg.rotation.set(-Math.sin(a) * 0.45, 0, Math.cos(a) * 0.45);
      ship.add(leg, cyl(0.2, 0.24, 0.08, 8, STEEL, Math.cos(a) * 1.25, 0.04, Math.sin(a) * 1.25));
    }
    g.add(ship);

    // open-frame module: twelve struts and whatever is working inside
    function cage(w, h, d, c = WHITE, s = 0.05) {
      const m = new THREE.Group();
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.add(box(s, h, s, c, sx * w / 2, h / 2, sz * d / 2, 0.05));
      for (const y of [s / 2, h]) for (const sg of [-1, 1]) m.add(box(w + s, s, s, c, 0, y, sg * d / 2, 0.05), box(s, s, d + s, c, sg * w / 2, y, 0, 0.05));
      return m;
    }
    const lift = dyn(cage(0.62, 0.62, 0.5, STEEL, 0.04));
    lift.add(box(0.4, 0.3, 0.3, GOLD, 0, 0.17, 0));
    lift.position.set(SHIP.x, TOP + 0.3, SHIP.z + 0.98);
    g.add(bake(lift));

    // furnace module: regolith in, metal out
    const FURN = new THREE.Vector3(2.5, TOP, -1.2);
    const furnace = cage(1.3, 1.25, 1.1);
    furnace.add(box(1.0, 0.8, 0.8, 0x5d5b58, 0, 0.42, 0), cyl(0.1, 0.13, 0.9, 6, 0x55534f, 0.3, 1.3, -0.2), box(0.5, 0.3, 0.5, 0x6e6c68, -0.2, 0.97, 0.05));
    const glowMat = emis(0xff9a2e, 2.0);
    furnace.add(lit(new THREE.BoxGeometry(0.7, 0.2, 0.05), glowMat, 0, 0.45, 0.41));
    const furnaceLight = glow(0xff9a3c, 10, 6, 2);
    furnaceLight.position.set(0, 0.7, 1.0);
    furnace.add(furnaceLight);
    furnace.position.copy(FURN);
    furnace.rotation.y = -0.5;
    g.add(furnace);
    // printer module: a head tracking back and forth over the bed
    const PR = [-3.5, 1.3];
    const printer = cage(1.1, 1.0, 1.0);
    printer.add(box(0.9, 0.12, 0.8, 0x3a3d48, 0, 0.1, 0), box(0.4, 0.16, 0.3, STEEL, 0, 0.24, 0));
    const bedMat = emis(0x4fb8ff, 1.2);
    printer.add(lit(new THREE.BoxGeometry(0.8, 0.02, 0.7), bedMat, 0, 0.17, 0));
    const head = dyn(box(0.16, 0.18, 0.86, DARK, 0, 0.82, 0));
    printer.add(head);
    printer.position.set(PR[0], TOP, PR[1]);
    printer.rotation.y = 0.45;
    g.add(printer);
    // tank module and stores
    g.add(cyl(0.42, 0.42, 0.9, 10, WHITE, -3.6, TOP + 0.6, -1.5, 0.05), cyl(0.43, 0.43, 0.16, 10, DARK, -3.6, TOP + 0.75, -1.5, 0.04), cyl(0.3, 0.42, 0.14, 10, 0xd6d3cc, -3.6, TOP + 1.12, -1.5, 0.05),
      cyl(0.46, 0.46, 0.14, 10, STEEL, -3.6, TOP + 0.08, -1.5, 0.05));
    const store = cage(1.0, 0.8, 0.8);
    [[0x9aa0a8, 0], [0xc9ccd2, 1], [0x5a6a8a, 2], [0xb87a4a, 3]].forEach(([c, k]) => {
      for (let j = 0; j < 3 - (k > 1); j++) store.add(box(0.36, 0.13, 0.2, c, -0.22 + (k % 2) * 0.44, 0.1 + j * 0.14, -0.18 + (k >> 1) * 0.36, 0.08));
    });
    store.position.set(4.2, TOP, -2.9);
    store.rotation.y = -0.3;
    g.add(store);

    // solar panels on their stands
    for (const [sx, sz, sr] of [[-5.1, -0.6, 0.6], [-5.9, 2.0, 0.9], [-1.8, 4.6, 0.3], [2.9, 6.2, -0.2], [5.6, 0.6, -0.7]]) {
      const sp = grp(sx, TOP, sz, sr);
      const pv = box(0.9, 0.04, 0.62, PANEL, 0, 0.72, 0, 0.08);
      pv.rotation.x = 0.6;
      sp.add(cyl(0.03, 0.05, 0.7, 5, STEEL, 0, 0.35, 0), pv);
      g.add(sp);
    }

    // the bots. Digger: gold chassis, six wheels, a bucket drum at each end.
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfff6d8 });
    function digger(s = 1) {
      const r = dyn(new THREE.Group());
      const hull = new THREE.Group();
      hull.add(box(0.8, 0.2, 0.46, GOLD, 0, 0.34, 0, 0.1), box(0.4, 0.12, 0.34, WHITE, -0.05, 0.5, 0), box(0.05, 0.3, 0.05, STEEL, 0.1, 0.7, 0), box(0.14, 0.09, 0.2, DARK, 0.1, 0.88, 0, 0.04),
        box(0.3, 0.05, 0.05, STEEL, 0.52, 0.3, 0.2), box(0.3, 0.05, 0.05, STEEL, 0.52, 0.3, -0.2), box(0.3, 0.05, 0.05, STEEL, -0.52, 0.3, 0.2), box(0.3, 0.05, 0.05, STEEL, -0.52, 0.3, -0.2));
      for (const wx of [-0.3, 0, 0.3]) for (const wz of [-0.29, 0.29]) {
        const w = cyl(0.14, 0.14, 0.1, 8, 0x1c1b20, wx, 0.14, wz, 0.05);
        w.rotation.x = Math.PI / 2;
        hull.add(w);
      }
      r.add(hull);
      bake(hull);
      r.userData.drums = [0.72, -0.72].map(dx => {
        const d = grp(dx, 0.26, 0);
        const core = cyl(0.2, 0.2, 0.5, 8, DARK, 0, 0, 0, 0.06);
        core.rotation.x = Math.PI / 2;
        d.add(core);
        for (let k = 0; k < 6; k++) {
          const a = k / 6 * Math.PI * 2;
          d.add(box(0.1, 0.07, 0.46, GOLD, Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0, 0.08));
        }
        bake(d);
        r.add(d);
        return d;
      });
      r.add(lit(new THREE.BoxGeometry(0.05, 0.07, 0.3), headMat, 0.41, 0.36, 0));
      r.scale.setScalar(s);
      g.add(r);
      return r;
    }
    const ringMat = emis(0xffc24a, 1.6);
    const selRing = g2 => {
      const ring = lit(new THREE.TorusGeometry(0.95, 0.03, 4, 28), ringMat, 0, 0.04, 0);
      ring.rotation.x = Math.PI / 2;
      g2.add(ring);
    };
    const rovers = [digger(1), digger(0.8)];
    selRing(rovers[0]);
    const PIT = [-1.9, 2.7];
    const A = new THREE.Vector3(PIT[0] + 0.5, TOP, PIT[1] - 0.2);
    const B = new THREE.Vector3(FURN.x - 0.9, TOP, FURN.z + 1.1);
    const LANE = new THREE.Vector3(B.z - A.z, 0, A.x - B.x).normalize().multiplyScalar(0.36);
    const HEAD = Math.atan2(-(B.z - A.z), B.x - A.x);
    g.add(cyl(0.95, 0.95, 0.03, 12, 0x5f5c57, PIT[0], TOP + 0.03, PIT[1], 0.1));
    for (const [mx, mz, ms] of [[-0.9, 0.5, 0.3], [-1.1, -0.2, 0.24], [-0.2, 1.0, 0.26], [0.5, 0.95, 0.2]]) g.add(blob(ms, 0x6e6b66, PIT[0] + mx, TOP + ms * 0.3, PIT[1] + mz, 0.2, 0.4));
    for (const s of [-1, 1]) {
      const tr = box(A.distanceTo(B), 0.02, 0.12, 0x76736d, (A.x + B.x) / 2 + LANE.x * s, TOP + 0.03, (A.z + B.z) / 2 + LANE.z * s, 0.06);
      tr.rotation.y = HEAD;
      g.add(tr);
    }
    // the swarm it has already built
    for (const [mx, mz, mr] of [[-1.9, -3.4, 1.0], [1.6, -2.6, 2.8], [-2.3, 0.4, 0.2], [6.1, 3.5, 4.0]]) {
      const m = digger(0.5);
      m.position.set(mx, TOP, mz);
      m.rotation.y = mr;
      m.userData.dyn = false;                      // parked: goes into the island bake
      m.traverse(o => { o.userData.dyn = false; });
    }

    // bots at work: three on their rounds, one courier running parts from the supply pad to the assembly stand
    const loops = [[-4.5, 4.4, 0.85, 0.5], [4.9, -0.9, 0.7, -0.62], [-0.3, 5.3, 0.7, 0.44]].map(([cx, cz, r, w]) => ({ bot: digger(0.5), cx, cz, r, w }));
    const PAD = new THREE.Vector3(5.2, TOP, 5.2);
    const courier = digger(0.55);
    const crateOnBot = box(0.3, 0.24, 0.3, 0xe8e4da, 0, 0.62, 0);
    courier.add(crateOnBot);
    const CA = new THREE.Vector3(PAD.x - 1.35, TOP, PAD.z - 0.1), CB = new THREE.Vector3(1.0, TOP, 4.3);

    // the supply pad: lights round the rim, and the vitamin run, landing and lifting off again
    const padMat = emis(0x7dffb0, 2);
    g.add(cyl(1.1, 1.1, 0.04, 18, 0x3a3a40, PAD.x, TOP + 0.03, PAD.z, 0.06));
    const padRing = lit(new THREE.TorusGeometry(0.86, 0.03, 4, 28), emis(0xf4f1e8, 1.2), PAD.x, TOP + 0.06, PAD.z);
    padRing.rotation.x = Math.PI / 2;
    g.add(padRing, box(0.5, 0.03, 0.12, 0xf4f1e8, PAD.x, TOP + 0.055, PAD.z, 0.03), box(0.12, 0.03, 0.5, 0xf4f1e8, PAD.x, TOP + 0.055, PAD.z, 0.03));
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2;
      g.add(lit(new THREE.SphereGeometry(0.06, 6, 5), padMat, PAD.x + Math.cos(a) * 1.05, TOP + 0.08, PAD.z + Math.sin(a) * 1.05));
    }
    const supply = dyn(new THREE.Group());
    supply.add(cyl(0.5, 0.5, 0.22, 8, GOLD, 0, 0.5, 0, 0.14), cyl(0.36, 0.46, 0.5, 8, WHITE, 0, 0.86, 0, 0.06), cyl(0.12, 0.24, 0.26, 8, DARK, 0, 0.3, 0),
      cyl(0.37, 0.37, 0.1, 8, 0x1d2235, 0, 0.9, 0, 0.04));
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + Math.PI / 4;
      const leg = box(0.05, 0.7, 0.05, STEEL, Math.cos(a) * 0.55, 0.3, Math.sin(a) * 0.55);
      leg.rotation.set(-Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5);
      supply.add(leg, cyl(0.1, 0.12, 0.05, 6, STEEL, Math.cos(a) * 0.72, 0.03, Math.sin(a) * 0.72));
    }
    bake(supply);
    const crate = box(0.32, 0.26, 0.32, 0xe8e4da, 0, 1.24, 0);
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffc27a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    const flameGeo = new THREE.ConeGeometry(0.2, 1.3, 8);
    flameGeo.rotateX(Math.PI);
    flameGeo.translate(0, -0.65, 0);
    const flame = lit(flameGeo, flameMat, 0, 0.2, 0);
    const burn = glow(0xffb060, 0, 8, 2);
    supply.add(crate, lit(new THREE.SphereGeometry(0.05, 6, 5), padMat, 0, 1.14, 0.38), flame, burn);
    g.add(supply);
    const dustMat = new THREE.MeshBasicMaterial({ color: 0xb8b4ac, transparent: true, opacity: 0, depthWrite: false });
    const dust = [0, 1, 2, 3, 4, 5, 6, 7].map(k => {
      const d = lit(new THREE.IcosahedronGeometry(0.22, 0), dustMat);
      g.add(d);
      return d;
    });

    // work lights: flood masts, beacons on the modules, navigation lights up the hull
    const floodMat = emis(0xeaf4ff, 3), amber = emis(0xffb030, 2), navR = emis(0xff3040, 2), navG = emis(0x40ff80, 2), strobeMat = emis(0xffffff, 0);
    for (const [fx, fz, fr] of [[-6.1, 5.9, 2.4], [6.1, -2.6, -1.9], [-6.0, -2.9, 1.2]]) {
      const mast = grp(fx, TOP, fz, fr);
      mast.add(cyl(0.04, 0.07, 2.8, 5, STEEL, 0, 1.4, 0), box(0.5, 0.26, 0.12, DARK, 0, 2.86, 0.02), lit(new THREE.BoxGeometry(0.42, 0.18, 0.04), floodMat, 0, 2.86, 0.1));
      mast.children[1].rotation.x = mast.children[2].rotation.x = 0.5;
      g.add(mast);
    }
    g.add(lit(new THREE.SphereGeometry(0.06, 6, 5), amber, FURN.x + 0.5, TOP + 1.82, FURN.z - 0.3), lit(new THREE.SphereGeometry(0.06, 6, 5), amber, PR[0], TOP + 1.1, PR[1]),
      lit(new THREE.SphereGeometry(0.06, 6, 5), amber, 4.2, TOP + 0.9, -2.9), lit(new THREE.SphereGeometry(0.06, 6, 5), amber, -3.6, TOP + 1.26, -1.5),
      lit(new THREE.SphereGeometry(0.07, 6, 5), navR, SHIP.x - 0.64, TOP + 2.4, SHIP.z), lit(new THREE.SphereGeometry(0.07, 6, 5), navG, SHIP.x + 0.64, TOP + 2.4, SHIP.z),
      lit(new THREE.SphereGeometry(0.09, 6, 5), strobeMat, SHIP.x, TOP + 6.52, SHIP.z));
    const workLight = glow(0xdfeaff, 6, 9, 2);
    workLight.position.set(-1.6, TOP + 2.6, 3.2);
    g.add(workLight);

    // assembly bot: dark tower, jointed arm, a robot half built on the stand in front of it
    const AB = [1.3, 2.9];
    const asm = grp(AB[0], TOP, AB[1], -0.5);
    asm.add(cyl(0.34, 0.4, 0.3, 8, DARK, 0, 0.2, 0), cyl(0.2, 0.24, 0.5, 8, 0x3a3d48, 0, 0.6, 0), box(0.6, 0.06, 0.5, STEEL, -1.0, 0.3, 0), box(0.06, 0.3, 0.06, STEEL, -1.0, 0.15, 0),
      box(0.5, 0.14, 0.3, GOLD, -1.0, 0.42, 0), box(0.5, 0.3, 0.4, WHITE, 0.9, 0.16, 0.3));
    const shoulder = dyn(grp(0, 0.86, 0));
    const upper = box(0.12, 0.12, 0.8, GOLD, 0, 0.25, -0.28); upper.rotation.x = 0.7;
    const elbow = grp(0, 0.5, -0.58);
    const fore = box(0.09, 0.09, 0.7, STEEL, 0, -0.1, -0.3); fore.rotation.x = -0.4;
    elbow.add(fore, box(0.16, 0.16, 0.1, DARK, 0, -0.24, -0.62));
    shoulder.add(cyl(0.16, 0.16, 0.14, 8, GOLD, 0, 0, 0), upper, elbow);
    bake(elbow);
    asm.add(shoulder);
    const asmRing = lit(new THREE.TorusGeometry(0.62, 0.03, 4, 24), emis(0xff8a2a, 1.6), 0, 0.04, 0);
    asmRing.rotation.x = Math.PI / 2;
    const spark = lit(new THREE.SphereGeometry(0.07, 6, 5), emis(0xbfe6ff, 3), -1.0, 0.55, 0);
    asm.add(asmRing, spark);
    g.add(asm);

    // the mass driver: a rail of drive rings along the back, running off the edge of the world
    const MA = new THREE.Vector3(-4.8, TOP + 0.9, -4.6), MB = new THREE.Vector3(3.2, TOP + 5.0, -4.9);
    const EARTH = new THREE.Vector3().lerpVectors(MA, MB, 1.5);      // the rail points straight at it
    const aim = new THREE.Vector3().subVectors(MB, MA).normalize(), zAxis = new THREE.Vector3(0, 0, 1);
    const mLen = MA.distanceTo(MB);
    const rail = box(mLen, 0.07, 0.12, STEEL, (MA.x + MB.x) / 2, (MA.y + MB.y) / 2, (MA.z + MB.z) / 2, 0.06);
    rail.rotation.y = -Math.atan2(MB.z - MA.z, MB.x - MA.x);
    rail.rotation.z = Math.atan2(MB.y - MA.y, Math.hypot(MB.x - MA.x, MB.z - MA.z));
    g.add(rail);
    const driveRings = [];
    const mp = new THREE.Vector3();
    for (let k = 0; k < 22; k++) {
      mp.lerpVectors(MA, MB, (k + 0.5) / 22);
      const ring = lit(new THREE.TorusGeometry(0.36, 0.04, 5, 14), new THREE.MeshBasicMaterial({ color: 0x2a8fb0 }), mp.x, mp.y, mp.z);
      driveRings.push(ring);
      ring.quaternion.setFromUnitVectors(zAxis, aim);
      g.add(ring);
      if (k % 3 === 0 && Math.abs(mp.x) < 6.6) g.add(cyl(0.04, 0.06, mp.y - TOP, 5, 0x55534f, mp.x, (mp.y + TOP) / 2, mp.z));
    }
    const slug = lit(new THREE.SphereGeometry(0.15, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf2fdff }));
    const muzzleMat = new THREE.MeshBasicMaterial({ color: 0x9fefff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const muzzle = lit(new THREE.IcosahedronGeometry(0.8, 1), muzzleMat, MB.x, MB.y, MB.z);
    const breech = box(0.7, 0.5, 0.5, DARK, MA.x - 0.2, MA.y, MA.z);
    g.add(slug, muzzle, breech, cyl(0.06, 0.08, MA.y - TOP, 5, 0x55534f, MA.x - 0.2, (MA.y + TOP) / 2, MA.z));
    const cDim = new THREE.Color(0x1f6f8c), cHot = new THREE.Color(0xeaffff);

    // Earth, and the command link down to the dish — 2.56 seconds each way
    const earth = dyn(grp(EARTH.x, EARTH.y, EARTH.z));
    const ocean = fMesh(new THREE.IcosahedronGeometry(0.62, 2), 0x2f6fd0, 0.1);
    earth.add(ocean);
    for (const [lat, lon, s, c] of [[0.5, 0.3, 0.27, 0x4f8f4a], [-0.3, 1.9, 0.24, 0x6f8f47], [0.2, 3.6, 0.19, 0x5a8a4a], [1.2, 2.4, 0.19, 0xf2f4f8], [-1.2, 0.8, 0.18, 0xf2f4f8]]) {
      earth.add(blob(s, c, Math.cos(lat) * Math.cos(lon) * 0.51, Math.sin(lat) * 0.51, Math.cos(lat) * Math.sin(lon) * 0.51, 0.1, 0));
    }
    earth.rotation.z = 0.41;
    g.add(bake(earth));
    earth.traverse(o => { o.userData.noShadow = true; });
    const DISH = new THREE.Vector3(-3.3, TOP + 1.0, -3.1);
    const bowl = cyl(0.5, 0.08, 0.2, 10, WHITE, DISH.x, DISH.y + 0.1, DISH.z, 0.06);
    bowl.rotation.set(-0.1, 0, 0.12);
    g.add(cyl(0.04, 0.07, 1.0, 5, STEEL, DISH.x, TOP + 0.5, DISH.z), bowl);

    const LAG = 2.56;
    return {
      group: g,
      animate(t) {
        rovers.forEach((r, i) => {
          const ph = (t * 0.14 + i * 0.5) % 1;
          const outbound = ph < 0.5;
          const u = smooth(outbound ? ph * 2 : 2 - ph * 2);
          r.position.lerpVectors(A, B, u).addScaledVector(LANE, i === 0 ? 1 : -1);
          r.rotation.y = HEAD + (outbound ? 0 : Math.PI);
          r.userData.drums.forEach(d => { d.rotation.z = -t * 4; });
        });
        const flicker = 0.85 + Math.sin(t * 7.3) * 0.08 + Math.sin(t * 3.1) * 0.07;
        glowMat.emissiveIntensity = 1.8 * flicker;
        furnaceLight.intensity = 9 * flicker;
        earth.rotation.y = t * 0.12;
        const u = (t % LAG) / LAG;                   // a command in flight, then the ring answers
        ringMat.emissiveIntensity = 1.0 + 3.5 * Math.exp(-u * 5);
        head.position.x = Math.sin(t * 1.7) * 0.34;
        bedMat.emissiveIntensity = 0.9 + Math.sin(t * 5) * 0.3;
        lift.position.y = TOP + 0.3 + (0.5 + 0.5 * Math.sin(t * 0.45)) * 2.4;
        shoulder.rotation.y = Math.PI / 2 + Math.sin(t * 0.9) * 1.5;
        elbow.rotation.x = Math.sin(t * 1.8) * 0.25;
        spark.material.emissiveIntensity = Math.sin(t * 0.9) < -0.8 ? 2 + Math.sin(t * 40) * 2 : 0;
        // mass driver: the rings charge from the breech, the payload goes, the muzzle flashes
        const sh = (t % 3.4) / 3.4, firing = sh > 0.45 && sh < 0.7;
        const fp = firing ? Math.pow((sh - 0.45) / 0.25, 2) * 1.5 : -1;   // 1 = muzzle, 1.5 = Earth
        slug.visible = firing;
        if (firing) { slug.position.lerpVectors(MA, MB, fp); slug.scale.setScalar(fp > 1 ? 1 - (fp - 1) * 1.5 : 1); }
        driveRings.forEach((ring, k) => {
          const ru = (k + 0.5) / driveRings.length;
          const charge = sh < 0.45 ? smooth(sh / 0.45 * 1.6 - ru) * (0.55 + 0.45 * Math.sin(t * 22 - k)) : 0;
          const pass = firing ? Math.exp(-Math.pow((ru - fp) * 7, 2)) : 0;
          ring.material.color.lerpColors(cDim, cHot, Math.min(1, charge * 0.7 + pass * 1.2));
          ring.scale.setScalar(1 + pass * 0.35);
        });
        const mz = (sh - 0.654) / 0.16;
        muzzleMat.opacity = mz > 0 && mz < 1 ? (1 - mz) * 0.9 : 0;
        muzzle.scale.setScalar(0.3 + Math.max(0, mz) * 1.4);

        // bots on their rounds, and the courier between the pad and the assembly stand
        loops.forEach(({ bot, cx, cz, r, w }, k) => {
          const a = t * w + k * 2;
          bot.position.set(cx + Math.cos(a) * r, TOP, cz + Math.sin(a) * r * 0.7);
          bot.rotation.y = -a - Math.sign(w) * Math.PI / 2;
          bot.userData.drums.forEach(d => { d.rotation.z = -t * 5 * Math.sign(w); });
        });
        const SUP = 16, su = t % SUP;
        const cph = ((su - 5.2) / 7 + 2) % 1, cu = smooth(cph < 0.5 ? cph * 2 : 2 - cph * 2), toStand = cph < 0.5;
        const running = su > 5.2 && su < 12.2;
        courier.position.lerpVectors(CA, CB, running ? cu : 0);
        courier.rotation.y = Math.atan2(-(CB.z - CA.z), CB.x - CA.x) + (running && !toStand ? Math.PI : 0);
        crateOnBot.visible = running && toStand;

        // the supply lander: down on its flame, unloaded, away again
        let alt = 0, thrust = 0;
        if (su < 4.4) { const d = 1 - su / 4.4; alt = 15 * d * d; thrust = 0.55 + 0.45 * d; }
        else if (su > 9.5) { const u2 = (su - 9.5) / 5; alt = 16 * u2 * u2; thrust = u2 < 1 ? 1 : 0; }
        supply.visible = su < 14.6;
        supply.position.set(PAD.x, TOP + 0.05 + alt, PAD.z);
        supply.rotation.z = Math.sin(t * 1.7) * 0.03 * Math.min(1, alt);
        crate.visible = su < 5.2;
        flame.visible = thrust > 0;
        flame.scale.set(1, thrust * (0.85 + Math.sin(t * 31) * 0.15), 1);
        burn.intensity = thrust > 0 && alt < 6 ? 14 * thrust * (1 - alt / 6) : 0;
        const du = su < 4.4 ? (su - 3.2) / 1.6 : (su - 9.5) / 1.4;
        dustMat.opacity = du > 0 && du < 1 ? Math.sin(du * Math.PI) * 0.5 : 0;
        dust.forEach((d, k) => {
          const a = k / dust.length * Math.PI * 2;
          d.position.set(PAD.x + Math.cos(a) * (0.6 + du * 1.5), TOP + 0.15 + du * 0.25, PAD.z + Math.sin(a) * (0.6 + du * 1.5));
          d.scale.setScalar(0.6 + Math.max(0, du) * 1.3);
        });
        padMat.emissiveIntensity = Math.floor(t * 2.5) % 2 ? 2.6 : 0.4;
        amber.emissiveIntensity = Math.sin(t * 3.3) > 0.2 ? 2.4 : 0.3;
        strobeMat.emissiveIntensity = (t * 0.9) % 1 < 0.08 ? 5 : 0;
      }
    };
  }
