  // GRUNT SQUAD — a wet night raid: tracer over the wire, a grenade through the pillbox slit, the prisoners waiting
  function buildGrunt() {
    const g = blockBase([[0.65, 0x5a4530], [0.8, 0x4a4438], [1.0, 0x38342c]], false, 0.1);
    // the ground: level where the camp stands, rolling at the edges, and cut by the stream
    const camp = (x, z) => {
      let hh = rise(x, z, 5.7, 0.6, 7);
      const along = x * 0.8 + z * 0.6, across = Math.abs(x * 0.6 - z * 0.8);
      if (along > 1.5 && across < 0.95) hh -= (0.52 + hh) * smooth(1 - across / 0.95) * smooth((along - 1.5) / 0.7);    // the channel
      const pd = Math.hypot(x - 1.84, z - 1.38);
      if (pd < 1.0) hh = Math.min(hh, -0.5 * smooth(1 - pd / 1.0));                                                    // the pond at its head
      return hh;
    };
    landTop(g, { nx: 40, nz: 40, base: 0.1, h: camp, colour: hh => hh < -0.3 ? 0x6a5a40 : hh < -0.08 ? 0x5f6a38 : 0x4f6f30, wall: 0x5a4530 });
    const lea = (x, z) => {
      const r = Math.hypot(x, z), hh = camp(x, z);
      return (r > 3.0 && r < 4.2) || hh < -0.04 ? null : 0.71 + hh;
    };
    scatter(g, 330, 7, lea, r => tuft(r > 0.6 ? 0x6f9a45 : r > 0.25 ? 0x557d2e : 0x86a85a, 0.8 + r * 0.7));
    scatter(g, 40, 8, lea, r => pebble(0x7a7a70, r));
    const T = 0.72;
    const OLIVE = 0x5a6238, DARK = 0x2f2c26, WOOD = 0x6a5038;

    const track = fMesh(new THREE.RingGeometry(3.15, 4.05, 28, 1), 0x7d6a48, 0.12);
    track.rotation.x = -Math.PI / 2;
    track.position.y = 0.8;
    g.add(track);

    // stream out of the pond, under the bridge and off the edge
    const water = new THREE.MeshStandardMaterial({ color: 0x3f86b8, roughness: 0.12, metalness: 0.2, flatShading: true, transparent: true, opacity: 0.72 });
    const SD = [0.8, 0.6], SROT = -Math.atan2(0.6, 0.8);
    const WL = 0.5;                                   // water level, well below the banks
    g.add(lit(new THREE.BoxGeometry(S - 0.5, WL - 0.12, 5.6), water, (S + 0.5) / 2 - 0.012, (WL + 0.12) / 2, 3.3));   // one slab; the ground hides it except where the stream has cut down
    const fall = lit(new THREE.BoxGeometry(0.06, WL - BLOCK_FLOOR, 0.7), water, S + 0.02, (WL + BLOCK_FLOOR) / 2, SD[1] * 8.5);
    g.add(fall);
    const bridge = grp(SD[0] * 3.6, 0.88, SD[1] * 3.6, -2.214);
    bridge.add(box(1.25, 0.07, 0.95, WOOD, 0, 0, 0), box(1.25, 0.05, 0.05, WOOD, 0, 0.32, 0.45), box(1.25, 0.05, 0.05, WOOD, 0, 0.32, -0.45));
    for (const bx of [-0.58, 0, 0.58]) for (const bz of [-0.45, 0.45]) bridge.add(box(0.06, 0.36, 0.06, WOOD, bx, 0.16, bz));
    g.add(bridge);

    // the pillbox: squat concrete, a dark firing slit, sandbags round the front
    const pb = grp(-1.3, T - 0.02, 1.0, -0.3);
    const body = fMesh(jitter(new THREE.CylinderGeometry(1.1, 1.25, 1.1, 7), 0.06), 0x9a968a, 0.1);
    body.position.y = 0.55;
    pb.add(body, cyl(1.3, 1.2, 0.24, 7, 0x8a867a, 0, 1.2, 0, 0.08), box(0.9, 0.15, 0.3, 0x15140f, 0, 0.85, 1.05, 0.02));
    for (let k = -3; k <= 3; k++) {
      const a = k * 0.3;
      const bag = box(0.5, 0.24, 0.3, 0xb5a575, Math.sin(a) * 1.75, 0.12, Math.cos(a) * 1.75, 0.14);
      bag.rotation.y = a;
      pb.add(bag);
      if (Math.abs(k) < 3) { const b2 = box(0.5, 0.24, 0.3, 0xa89868, Math.sin(a) * 1.75, 0.36, Math.cos(a) * 1.75, 0.14); b2.rotation.y = a + 0.14; pb.add(b2); }
    }
    g.add(pb);

    function soldier(bodyC, helmet) {
      const u = dyn(new THREE.Group());
      const core = new THREE.Group();
      const hat = fMesh(new THREE.SphereGeometry(0.16, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), helmet, 0.08);
      hat.position.y = 1.02;
      core.add(cyl(0.17, 0.2, 0.5, 7, bodyC, 0, 0.62, 0), blob(0.13, 0xd9a982, 0, 0.98, 0, 0.05, 0.05), hat, box(0.06, 0.06, 0.55, 0x2a2620, 0.16, 0.7, 0.18, 0.04));
      u.add(core);
      bake(core);
      const legs = [];
      for (const lx of [-0.08, 0.08]) {
        const leg = new THREE.Group();
        leg.add(cyl(0.065, 0.06, 0.38, 6, bodyC, 0, -0.19, 0, 0.08), box(0.1, 0.07, 0.17, 0x2a2218, 0, -0.37, 0.03, 0.04));
        leg.position.set(lx, 0.4, 0);
        bake(leg);
        u.add(leg);
        legs.push(leg);
      }
      u.userData.legs = legs;
      return u;
    }
    const GREY = 0x6e7062, GREYH = 0x4c4e44;

    // watchtower with a searchlight working the wire
    const TW = [0.2, -1.5];
    for (const [lx, lz] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) {
      g.add(cyl(0.06, 0.08, 2.6, 5, WOOD, TW[0] + lx, T + 1.3, TW[1] + lz), cyl(0.04, 0.04, 1.0, 4, WOOD, TW[0] + lx, T + 3.15, TW[1] + lz));
    }
    for (const s of [-1, 1]) {
      const br = box(0.05, 1.9, 0.05, WOOD, TW[0], T + 1.3, TW[1] + 0.55 * s); br.rotation.z = 0.62 * s;
      const bs = box(0.05, 1.9, 0.05, WOOD, TW[0] + 0.55 * s, T + 1.3, TW[1]); bs.rotation.x = 0.62 * s;
      g.add(br, bs);
      g.add(box(1.3, 0.34, 0.05, WOOD, TW[0], T + 2.85, TW[1] + 0.63 * s), box(0.05, 0.34, 1.3, WOOD, TW[0] + 0.63 * s, T + 2.85, TW[1]));
    }
    g.add(box(1.35, 0.1, 1.35, WOOD, TW[0], T + 2.62, TW[1]), pyr(1.7, 0.5, 1.7, 0x3a3530, TW[0], T + 3.65, TW[1]));
    const ladder = box(0.3, 2.7, 0.05, 0x5a4530, TW[0] - 0.8, T + 1.3, TW[1]);
    ladder.rotation.z = -0.12;
    g.add(ladder);
    const sentry = soldier(GREY, GREYH);
    sentry.position.set(TW[0], T + 2.67, TW[1]);
    g.add(sentry);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.15, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const beamGeo = new THREE.ConeGeometry(1.15, 6.4, 14, 1, true);
    beamGeo.translate(0, -3.2, 0);
    const search = grp(TW[0], T + 3.2, TW[1] + 0.5);
    search.rotation.order = "YXZ";
    search.add(lit(beamGeo, beamMat), lit(new THREE.SphereGeometry(0.14, 8, 6), emis(0xfff0b8, 3)));
    g.add(search);

    // barracks hut, lit from inside
    const warm = emis(0xffc46a, 1.8);
    const hut = grp(1.55, T, -0.55, -0.45);
    hut.add(box(1.5, 0.7, 0.95, 0x5a4a3a, 0, 0.35, 0), pyr(1.75, 0.5, 1.2, 0x34302c, 0, 0.7, 0), box(0.24, 0.44, 0.04, 0x2a221a, -0.4, 0.22, 0.48),
      box(0.16, 0.5, 0.16, 0x4a443c, 0.5, 1.05, -0.2),
      lit(new THREE.BoxGeometry(0.24, 0.2, 0.04), warm, 0.1, 0.42, 0.48), lit(new THREE.BoxGeometry(0.24, 0.2, 0.04), warm, 0.5, 0.42, 0.48));
    g.add(hut);
    const hutLight = glow(0xffb45a, 5, 5, 2);
    hutLight.position.set(1.3, T + 0.7, 0.3);
    g.add(hutLight);

    // the POW cage
    const CG = [-1.95, -1.1];
    for (const ex of [-1, 0, 1]) for (const ez of [-1, 0, 1]) {
      if (ex || ez) g.add(cyl(0.035, 0.04, 0.9, 4, 0x4a4238, CG[0] + ex * 0.62, T + 0.45, CG[1] + ez * 0.62));
    }
    for (const y of [0.3, 0.58, 0.86]) for (const s of [-1, 1]) {
      g.add(box(1.24, 0.025, 0.025, 0x8a8a86, CG[0], T + y, CG[1] + 0.62 * s, 0.03), box(0.025, 0.025, 1.24, 0x8a8a86, CG[0] + 0.62 * s, T + y, CG[1], 0.03));
    }
    for (const [px, pz, pr] of [[-0.25, 0.1, 0.4], [0.2, -0.2, 2.2], [0.1, 0.3, 1.2]]) {
      const pw = person(0x9a9484, 0x7a7466, 0.85);
      pw.position.set(CG[0] + px, T, CG[1] + pz);
      pw.rotation.y = pr;
      g.add(pw);
    }

    // outside the wire: jeep, truck, flak gun, radio mast, beach obstacles, a minefield
    const jeep = grp(-4.95, T, 0.5, 1.35);
    jeep.add(box(1.1, 0.26, 0.6, OLIVE, 0, 0.3, 0), box(0.4, 0.14, 0.56, OLIVE, 0.36, 0.5, 0), box(0.04, 0.26, 0.56, DARK, 0.14, 0.62, 0, 0.04),
      box(0.3, 0.16, 0.5, 0x4a4030, -0.22, 0.5, 0), box(0.14, 0.14, 0.02, 0xf4f1e8, 0.36, 0.58, 0, 0.03));
    for (const wx of [-0.36, 0.36]) for (const wz of [-0.32, 0.32]) {
      const w = cyl(0.15, 0.15, 0.1, 8, 0x1c1a16, wx, 0.15, wz, 0.04);
      w.rotation.x = Math.PI / 2;
      jeep.add(w);
    }
    g.add(jeep);
    const truck = grp(-4.3, T, -1.75, 0.35);
    truck.add(box(0.55, 0.5, 0.7, OLIVE, 0.7, 0.5, 0), box(0.3, 0.3, 0.66, OLIVE, 1.08, 0.38, 0), box(1.2, 0.14, 0.74, 0x4a4030, -0.2, 0.3, 0),
      box(1.15, 0.5, 0.72, 0x6a6a4a, -0.2, 0.62, 0), box(0.02, 0.2, 0.5, DARK, 0.99, 0.62, 0, 0.04));
    for (const wx of [-0.55, 0.05, 0.85]) for (const wz of [-0.36, 0.36]) {
      const w = cyl(0.16, 0.16, 0.1, 8, 0x1c1a16, wx, 0.16, wz, 0.04);
      w.rotation.x = Math.PI / 2;
      truck.add(w);
    }
    g.add(truck);

    const FK = [4.95, -1.7];
    for (let k = 0; k < 9; k++) {
      const a = k / 9 * Math.PI * 2;
      const bag = box(0.46, 0.22, 0.28, 0xb5a575, FK[0] + Math.sin(a) * 0.82, T + 0.11, FK[1] + Math.cos(a) * 0.82, 0.14);
      bag.rotation.y = a;
      g.add(bag);
    }
    g.add(cyl(0.3, 0.36, 0.2, 8, DARK, FK[0], T + 0.1, FK[1]));
    const flak = dyn(grp(FK[0], T + 0.2, FK[1]));
    flak.add(box(0.36, 0.3, 0.36, 0x4a4c44, 0, 0.15, 0), box(0.5, 0.06, 0.5, 0x4a4c44, 0, 0.02, 0));
    for (const bx of [-0.09, 0.09]) {
      const barrel = cyl(0.035, 0.045, 1.5, 6, DARK, bx, 0.72, 0.42, 0.04);
      barrel.rotation.x = 0.75;
      flak.add(barrel);
    }
    g.add(bake(flak));

    g.add(cyl(0.025, 0.05, 4.2, 4, 0x55524a, 0.7, T + 2.1, -5.65), box(0.5, 0.03, 0.03, 0x55524a, 0.7, T + 3.4, -5.65, 0.03), box(0.36, 0.03, 0.03, 0x55524a, 0.7, T + 3.8, -5.65, 0.03),
      box(0.4, 0.34, 0.3, OLIVE, 1.05, T + 0.17, -5.5));
    const mastMat = emis(0xff2a30, 1.5);
    g.add(lit(new THREE.SphereGeometry(0.08, 6, 5), mastMat, 0.7, T + 4.25, -5.65));

    for (const [hx, hz, hr] of [[-1.3, 5.35, 0.3], [0.2, 5.7, 1.1], [1.6, 5.3, 2.0], [-2.8, 4.9, 0.8]]) {
      const hh = grp(hx, T + 0.22, hz, hr);
      for (let k = 0; k < 3; k++) {
        const beam = box(0.07, 0.74, 0.07, 0x3a3632, 0, 0, 0, 0.06);
        beam.rotation.set(k === 0 ? 0.9 : k === 1 ? -0.9 : 0, 0, k === 2 ? 1.57 : (k ? 0.5 : -0.5));
        hh.add(beam);
      }
      g.add(hh);
    }
    let prev = null;
    for (let k = 0; k < 7; k++) {
      const th = -2.0 + k * 0.27, x = Math.sin(th) * 4.75, z = Math.cos(th) * 4.75;
      g.add(cyl(0.035, 0.045, 0.6, 4, 0x4a4238, x, T + 0.3, z));
      if (prev) for (const wy of [0.24, 0.5]) {
        const w = box(Math.hypot(x - prev[0], z - prev[1]), 0.022, 0.022, 0x8a8a86, (x + prev[0]) / 2, T + wy, (z + prev[1]) / 2, 0.03);
        w.rotation.y = -Math.atan2(z - prev[1], x - prev[0]);
        g.add(w);
      }
      prev = [x, z];
    }
    g.add(cyl(0.025, 0.03, 0.6, 4, WOOD, 2.6, T + 0.3, 5.0), cyl(0.11, 0.11, 0.04, 8, DARK, 2.1, T + 0.03, 5.5), cyl(0.11, 0.11, 0.04, 8, DARK, 3.1, T + 0.03, 5.2));
    const mines = sign("MINES", 0.6, 0.3, "#e8e0c8", "#b3261e");
    mines.position.set(2.6, T + 0.62, 5.03);
    g.add(mines);

    for (const [px, pz, ps] of [[5.0, -3.4, 1.1], [-5.2, -2.9, 1.0], [-3.9, -4.4, 1.2], [5.7, 0.4, 0.9], [-5.7, 2.0, 0.85], [2.9, -5.1, 0.95], [-1.6, -5.6, 1.05], [-4.4, 3.6, 0.9], [4.2, -4.3, 0.75]]) {
      g.add(pine(px, pz, ps));
    }
    for (const [rx, rz, rs] of [[2.0, -4.9, 0.4], [-5.5, 0.9, 0.3], [4.6, 1.5, 0.32], [-0.6, 4.7, 0.25]]) g.add(blob(rs, 0x7a7a70, rx, 0.62 + rs * 0.4, rz));

    // a patrol with a dog, walking the back fence
    const patrol = soldier(GREY, GREYH);
    const coneMat = new THREE.MeshBasicMaterial({ color: 0xffd34a, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
    const cone = lit(new THREE.CircleGeometry(2.3, 14, -Math.PI / 2 - 0.45, 0.9), coneMat, 0, 0.12, 0);
    cone.rotation.x = -Math.PI / 2;
    patrol.add(cone);
    const dog = dyn(new THREE.Group());
    dog.add(box(0.2, 0.2, 0.5, 0x4a3a2a, 0, 0.3, 0), box(0.16, 0.18, 0.2, 0x4a3a2a, 0, 0.42, 0.3), box(0.05, 0.05, 0.2, 0x3a2a1c, 0, 0.42, -0.32),
      box(0.06, 0.22, 0.06, 0x3a2a1c, 0.07, 0.11, 0.18), box(0.06, 0.22, 0.06, 0x3a2a1c, -0.07, 0.11, 0.18), box(0.06, 0.22, 0.06, 0x3a2a1c, 0.07, 0.11, -0.18), box(0.06, 0.22, 0.06, 0x3a2a1c, -0.07, 0.11, -0.18));
    g.add(patrol, bake(dog));

    // the squad: four grunts in single file, going round the long way
    const squad = [0x5f8a33, 0x6a9640, 0x557d2e, 0x6f9a45].map(c => {
      const m = soldier(c, 0x3f5a22);
      g.add(m);
      return m;
    });

    // storm cloud and rain
    const storm = dyn(new THREE.Group());
    for (const [cx, cy, cz, cr] of [[-1.6, 10.2, -0.6, 1.9], [0.9, 10.5, 0.6, 2.2], [2.9, 10.1, -0.9, 1.6], [-0.2, 10.0, -2.2, 1.7], [-3.4, 10.0, 1.0, 1.4], [1.6, 9.9, 2.4, 1.5]]) {
      const puff = blob(cr, 0x4a5068, cx, cy, cz, 0.12, 0.3);
      puff.scale.y = 0.48;
      storm.add(puff);
    }
    g.add(bake(storm));
    storm.traverse(o => { o.userData.noShadow = true; });   // the cloud must not black out the camp
    const DROPS = 130, rainPos = new Float32Array(DROPS * 6), rainSeed = [];
    for (let i = 0; i < DROPS; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 6.2;
      rainSeed.push([Math.cos(a) * r, Math.sin(a) * r, Math.random() * 9]);
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
    const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xa8bce0, transparent: true, opacity: 0.5 }));
    rain.frustumCulled = false;
    g.add(rain);

    const A0 = Math.atan2(SD[0], SD[1]);        // where the track crosses the bridge

    // the firefight: tracer both ways, a grenade through the slit every few seconds, and what follows
    const SLIT = new THREE.Vector3(-1.61, T + 0.83, 2.0);
    const TOWER = new THREE.Vector3(TW[0], T + 3.2, TW[1]);
    const sqPos = (i, time, out) => {
      const a = time * 0.42 - i * 0.24;
      return out.set(Math.sin(a) * 3.6, 0.72, Math.cos(a) * 3.6);
    };
    const hsh = (a, b) => fract(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
    const tracerGeo = new THREE.BoxGeometry(0.07, 0.07, 1.1);
    const mgMat = new THREE.MeshBasicMaterial({ color: 0xff6a3a }), sqMat = new THREE.MeshBasicMaterial({ color: 0xfff29a });
    const tracers = [];
    for (let k = 0; k < 11; k++) {
      const tr = lit(tracerGeo, k < 6 ? mgMat : sqMat);
      tr.visible = false;
      g.add(tr);
      tracers.push(tr);
    }
    const flashMat = new THREE.MeshBasicMaterial({ color: 0xfff0b0 });
    const mgFlash = lit(new THREE.SphereGeometry(0.16, 6, 5), flashMat, SLIT.x - 0.06, SLIT.y, SLIT.z + 0.2);
    const flakFlash = lit(new THREE.SphereGeometry(0.14, 6, 5), flashMat, FK[0], T + 1.45, FK[1] + 0.9);
    g.add(mgFlash, flakFlash);
    const grenade = dyn(blob(0.09, 0x2f3a22, 0, 0, 0, 0.05, 0.1));
    g.add(grenade);
    const fireballMat = new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff6d0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const fireball = lit(new THREE.IcosahedronGeometry(1, 1), fireballMat, SLIT.x, SLIT.y, SLIT.z);
    const core = lit(new THREE.IcosahedronGeometry(0.6, 1), coreMat, SLIT.x, SLIT.y, SLIT.z);
    const boom = glow(0xff9a3a, 0, 9, 2);
    boom.position.set(SLIT.x, SLIT.y + 0.6, SLIT.z + 0.6);
    g.add(fireball, core, boom);
    const debris = [0, 1, 2, 3, 4, 5, 6].map(k => {
      const d = dyn(box(0.1, 0.07, 0.12, k % 2 ? 0x9a968a : 0xb5a575));
      d.visible = false;
      g.add(d);
      return d;
    });
    const smokeMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, transparent: true, opacity: 0, flatShading: true, depthWrite: false });
    const smoke = [0, 1, 2, 3].map(() => {
      const s = lit(new THREE.IcosahedronGeometry(0.4, 0), smokeMat);
      g.add(s);
      return s;
    });
    const slitFire = emis(0xff7a1a, 0);
    g.add(lit(new THREE.BoxGeometry(0.7, 0.1, 0.06), slitFire, SLIT.x - 0.03, SLIT.y, SLIT.z + 0.06));
    g.children[g.children.length - 1].rotation.y = -0.3;
    const va = new THREE.Vector3(), vb = new THREE.Vector3(), vw = new THREE.Vector3();
    const GREN = 7, FLY = 1.2;
    return {
      group: g,
      animate(t) {
        squad.forEach((m, i) => {
          const a = t * 0.42 - i * 0.24;
          const d = Math.abs(((a - A0 + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI);
          m.position.set(Math.sin(a) * 3.6, 0.72 + 0.2 * smooth(1 - d / 0.22), Math.cos(a) * 3.6);
          m.rotation.y = a + Math.PI / 2;
          const sw = Math.sin(t * 7 + i * 1.3) * 0.55;
          m.userData.legs[0].rotation.x = sw;
          m.userData.legs[1].rotation.x = -sw;
        });
        // grenade cycle: lob, burst, smoke; the machine gun falls silent while it burns
        const gu = t % GREN, g0 = t - gu, ex = (gu - FLY) / 1.1;
        const mgUp = (gu < FLY || gu > 4.2) && Math.sin(t * 1.3) > -0.3;
        tracers.forEach((tr, k) => {
          const cyc = t * (k < 6 ? 2.6 : 1.7) + k * 0.37, n = Math.floor(cyc), f = (cyc - n) / 0.4;
          const mg = k < 6;
          tr.visible = f < 1 && (mg ? mgUp : hsh(n, k) > 0.35);
          if (!tr.visible) return;
          if (mg) {
            va.copy(SLIT);
            sqPos((n + k) % 4, t, vb);
            vb.x += (hsh(n, k) - 0.5) * 1.6; vb.z += (hsh(k, n) - 0.5) * 1.6; vb.y += 0.3 + hsh(n, k + 9) * 1.2;
          } else {
            sqPos(k % 4, t, va);
            va.y += 0.75;
            vb.copy(hsh(n, 3) > 0.3 ? SLIT : TOWER);
            vb.x += (hsh(n, k) - 0.5) * 0.7; vb.y += (hsh(k, n) - 0.5) * 0.5;
          }
          tr.position.lerpVectors(va, vb, f);
          tr.lookAt(g.localToWorld(vw.copy(vb)));
        });
        mgFlash.visible = mgUp && Math.floor(t * 16) % 2 === 0;
        flakFlash.visible = Math.sin(t * 0.9) > 0.5 && Math.floor(t * 9) % 3 === 0;
        grenade.visible = gu < FLY;
        if (grenade.visible) {
          const v = gu / FLY;
          sqPos(1, g0, va);
          va.y += 0.9;
          grenade.position.lerpVectors(va, SLIT, v);
          grenade.position.y += Math.sin(v * Math.PI) * 2.4;
          grenade.rotation.x = t * 9;
        }
        const live = ex > 0 && ex < 1;
        fireballMat.opacity = live ? (1 - ex) * 0.9 : 0;
        coreMat.opacity = live ? Math.max(0, 1 - ex * 2.2) : 0;
        fireball.scale.setScalar(live ? 0.4 + 1.9 * Math.sqrt(ex) : 0.01);
        core.scale.setScalar(live ? 0.4 + 1.2 * ex : 0.01);
        boom.intensity = live ? 40 * (1 - ex) * (1 - ex) : 0;
        debris.forEach((d, k) => {
          d.visible = live;
          if (!live) return;
          const a = k * 0.9 + 0.3, sp = 1.6 + hsh(k, 4) * 1.6;
          d.position.set(SLIT.x + Math.cos(a) * sp * ex * 0.9, SLIT.y + (3.6 + k * 0.3) * ex - 4.6 * ex * ex, SLIT.z + (0.4 + Math.abs(Math.sin(a))) * sp * ex);
          d.rotation.set(ex * 9 + k, ex * 7, k);
        });
        const su = (gu - FLY - 0.15) / 3.2;
        smokeMat.opacity = su > 0 && su < 1 ? Math.sin(su * Math.PI) * 0.6 : 0;
        smoke.forEach((s, k) => {
          const u2 = Math.max(0, su - k * 0.06);
          s.position.set(SLIT.x + Math.sin(k * 2.1 + u2 * 2) * 0.25 + u2 * 0.5, SLIT.y + 0.3 + u2 * (2.6 + k * 0.5), SLIT.z + 0.2 - k * 0.12);
          s.scale.setScalar(0.5 + u2 * 1.6 + k * 0.12);
        });
        slitFire.emissiveIntensity = gu > FLY && gu < 4.6 ? (1.6 + Math.sin(t * 17) * 0.8) * (1 - (gu - FLY) / 3.4) : 0;
        const sweep = Math.sin(t * 0.5) * 1.15;
        search.rotation.y = sweep;
        search.rotation.x = -0.8 + Math.sin(t * 0.31) * 0.12;
        sentry.rotation.y = sweep;
        const th = 3.1 + Math.sin(t * 0.22) * 0.75, dir = Math.cos(t * 0.22) >= 0 ? 0 : Math.PI;
        patrol.position.set(Math.sin(th) * 4.6, 0.72, Math.cos(th) * 4.6);
        patrol.rotation.y = th + Math.PI / 2 + dir;
        const pw = Math.sin(t * 6) * 0.5;
        patrol.userData.legs[0].rotation.x = pw;
        patrol.userData.legs[1].rotation.x = -pw;
        const dth = th + (dir ? 0.16 : -0.16);
        dog.position.set(Math.sin(dth) * 4.25, 0.72, Math.cos(dth) * 4.25);
        dog.rotation.y = patrol.rotation.y;
        coneMat.opacity = 0.24 + Math.max(0, Math.sin(t * 0.9)) * 0.1;
        flak.rotation.y = Math.sin(t * 0.3) * 1.2 - 0.6;
        mastMat.emissiveIntensity = Math.sin(t * 2.8) > 0.4 ? 2.4 : 0.2;
        for (let i = 0; i < DROPS; i++) {
          const s = rainSeed[i], y = 9.4 - ((t * 10 + s[2]) % 8.7);
          rainPos[i * 6] = s[0]; rainPos[i * 6 + 1] = y; rainPos[i * 6 + 2] = s[1];
          rainPos[i * 6 + 3] = s[0] + 0.06; rainPos[i * 6 + 4] = y - 0.42; rainPos[i * 6 + 5] = s[1];
        }
        rainGeo.attributes.position.needsUpdate = true;
      }
    };
  }
