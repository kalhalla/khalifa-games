  // MU-S1K — a small outdoor rave with the groovebox for a stage. Ten bars at 124 bpm: a groove, a build, one silent beat, the drop
  function buildMusik() {
    const g = blockBase([[0.35, 0x55507a], [0.12, 0xff4f9e], [1.3, 0x2f2c40], [0.12, 0x3f8cff], [1.16, 0x24222e]]);
    const TOP = 0.72, BEAT = 60 / 124, LOOP = 40, BUILD = 16, HUSH = 23, DROP = 24;      // in beats
    const PADC = [0xff4b36, 0xffb01f, 0xffe03b, 0x8fe04c, 0x26d6c2, 0x3f8cff, 0xb073ff, 0xff4f9e].map(h => new THREE.Color(h));
    const rnd = k => fract(Math.sin(k * 91.7) * 43758.5453);
    const mix = (a, b, u) => a + (b - a) * u, C = new THREE.Color();
    const meld = (...parts) => { const o = new THREE.Group(); o.add(...parts); bake(o); return o.children[0].geometry; };
    // one draw call of little lamps, each with its own colour: dim is a lamp at rest, 2 and over is lit
    const lampMat = new THREE.MeshLambertMaterial({ flatShading: true });
    lampMat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += vColor * vColor * 0.42;"); };
    const lamps = (geo, n) => {
      const f = flock(geo, n, lampMat);
      f.mesh.userData.noShadow = true;
      for (let i = 0; i < n; i++) f.mesh.setColorAt(i, C.set(0xffffff));
      f.tint = (i, c, level) => f.mesh.setColorAt(i, C.copy(c).multiplyScalar(level));
      f.show = () => { f.done(); f.mesh.instanceColor.needsUpdate = true; };
      g.add(f.mesh);
      return f;
    };

    // ---- the stage: the groovebox itself, propped up so that everybody can see the sequence ----
    const TILT = 0.74, UY = TOP + 1.98, UZ = -1.62;
    const unit = grp(0, UY, UZ);
    unit.rotation.x = TILT;
    const on = (x, y, z) => [x, UY + y * Math.cos(TILT) - z * Math.sin(TILT), UZ + y * Math.sin(TILT) + z * Math.cos(TILT)];   // a place on its face
    unit.add(box(6.9, 0.34, 4.7, 0x9aa0a8, 0, -0.1, 0, 0.05), box(6.7, 0.16, 4.5, 0xe4e6e8, 0, 0.12, 0, 0.03), box(6.1, 0.05, 2.62, 0xc3c8cb, 0, 0.2, 0.72, 0.03),
      box(3.2, 0.08, 1.12, 0x3a3d42, -1.45, 0.22, -1.42, 0.03), box(1.9, 0.06, 0.62, 0x3a3d42, 1.25, 0.21, -1.62, 0.03),
      cyl(0.42, 0.44, 0.1, 18, 0x9aa0a8, 2.78, 0.22, -1.42, 0.03), box(1.2, 0.12, 0.34, 0xffd54a, 1.6, 0.24, -1.02, 0.05), box(0.6, 0.12, 0.34, 0x4fd06a, 0.58, 0.24, -1.02, 0.05));
    const lcd = sign("MU-S1K", 3.0, 0.94, "#aeb78e", "#262b20");
    lcd.position.set(-1.45, 0.27, -1.42);
    lcd.rotation.x = -Math.PI / 2;
    unit.add(lcd);
    const wheel = dyn(grp(1.25, 0.16, -1.62));
    const drum = cyl(0.26, 0.26, 1.7, 14, 0xe6e8ea, 0, 0, 0, 0.5);
    drum.rotation.z = Math.PI / 2;
    wheel.add(drum);
    unit.add(fuse(wheel));
    g.add(unit);
    // scaffolding, a deck for the player behind, and a lip in front with steps at the right
    g.add(box(6.2, 0.34, 1.1, 0x2a2734, 0, TOP + 0.17, 0.35, 0.08), box(6.2, 0.05, 0.06, 0xff4f9e, 0, TOP + 0.34, 0.9, 0), box(0.8, 0.17, 0.7, 0x3a3648, 3.4, TOP + 0.085, 0.45));
    g.add(box(3.4, 0.14, 1.1, 0x2a2734, 0, TOP + 3.2, -3.85));
    for (const x of [-3.1, -1.05, 1.05, 3.1]) { g.add(box(0.12, 3.2, 0.12, 0x6a6780, x, TOP + 1.6, -3.7), box(0.12, 1.5, 0.12, 0x6a6780, x, TOP + 0.75, -1.9)); }
    for (const x of [-2.1, 0, 2.1]) for (const s of [-1, 1]) { const b = box(0.06, 3.3, 0.06, 0x6a6780, x, TOP + 1.45, -3.62); b.rotation.z = s * 0.6; g.add(b); }

    // rows are the app's four layers: drums, acid, chords, vocals. Eight steps to the bar.
    const ROWC = [PADC[0], PADC[5], PADC[6], PADC[7]], OFF = new THREE.Color(0x8d9298);
    const PAT = [[1, 0, 1, 0, 1, 0, 1, 0], [0, 1, 1, 0, 1, 1, 0, 1], [1, 0, 0, 1, 0, 0, 1, 0], [0, 0, 1, 0, 0, 1, 0, 1]];
    const pads = lamps(new THREE.BoxGeometry(0.62, 0.2, 0.5), 32);
    const head = lit(new THREE.BoxGeometry(0.05, 0.05, 2.62), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, 0.24, 0.72);
    unit.add(head);
    const play = lit(new THREE.CylinderGeometry(0.34, 0.34, 0.16, 18), new THREE.MeshLambertMaterial({ color: 0xff4f9e, emissive: 0xff4f9e, emissiveIntensity: 0.3 }), 2.78, 0.3, -1.42);
    unit.add(play);

    // ---- sound ----
    const STACK = [[-4.85, -1.2, 0.5], [4.85, -1.2, -0.5]], CONES = [[0.62, 0.92], [1.86, 0.92], [2.86, 0.6]];
    for (const [x, z, ry] of STACK) {
      const sp = grp(x, TOP, z, ry);
      sp.add(box(1.4, 1.2, 1.1, 0x34313f, 0, 0.62, 0, 0.08), box(1.4, 1.2, 1.1, 0x3b3748, 0, 1.86, 0, 0.08), box(1.2, 0.72, 0.95, 0x34313f, 0, 2.86, 0, 0.08),
        box(1.46, 0.05, 1.16, 0xff4f9e, 0, 1.24, 0, 0), box(1.46, 0.05, 1.16, 0x3f8cff, 0, 2.48, 0, 0));
      g.add(sp);
    }
    const ring = cyl(0.48, 0.24, 0.2, 14, 0xa9afb8, 0, 0, 0, 0.12), cap = blob(0.17, 0x1d1f24, 0, 0, 0.1, 0.1, 0);
    ring.rotation.x = Math.PI / 2;
    const cones = flock(meld(ring, cap), 6);
    g.add(cones.mesh);

    // ---- light: a truss with a lamp for every step, the level wall, two beams, a mirror ball, a festoon ----
    for (const s of [-1, 1]) for (const [dx, dz] of [[-0.14, -0.14], [0.14, -0.14], [0, 0.14]]) g.add(box(0.06, 6.6, 0.06, 0x8a88a0, s * 3.95 + dx, TOP + 3.3, -4.5 + dz, 0.04));
    for (const [dy, dz] of [[-0.14, -0.14], [0.14, -0.14], [0, 0.14]]) g.add(box(8.2, 0.06, 0.06, 0x8a88a0, 0, TOP + 6.6 + dy, -4.5 + dz, 0.04));
    for (let k = 0; k < 16; k++) { const b = box(0.04, 0.42, 0.04, 0x8a88a0, -3.8 + k * 0.507, TOP + 6.6, -4.36, 0); b.rotation.z = k % 2 ? 0.8 : -0.8; g.add(b); }
    for (let k = 0; k < 13; k++) for (const s of [-1, 1]) { const b = box(0.04, 0.5, 0.04, 0x8a88a0, s * 3.95, TOP + 0.3 + k * 0.5, -4.36, 0); b.rotation.z = k % 2 ? 0.55 : -0.55; g.add(b); }
    const cans = lamps(new THREE.CylinderGeometry(0.21, 0.15, 0.34, 8).rotateX(Math.PI / 2 + 0.5), 8);
    g.add(box(7.0, 0.3, 0.5, 0x2a2734, 0, TOP + 2.7, -4.75, 0.08));
    const eq = lamps(new THREE.BoxGeometry(0.36, 0.2, 0.16), 14 * 9);
    const beamGeo = new THREE.ConeGeometry(0.85, 9, 12, 1, true).rotateX(Math.PI).translate(0, 4.5, 0);
    beamGeo.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: beamGeo.attributes.position.count * 3 }, (_, i) => Math.max(0, 1 - beamGeo.attributes.position.getY(Math.floor(i / 3)) / 9) * 1.5), 3));   // fades with height
    const beams = flock(beamGeo, 2, new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide }));
    beams.mesh.userData.noShadow = true;
    for (let k = 0; k < 2; k++) beams.mesh.setColorAt(k, C.set(0xffffff));
    g.add(beams.mesh);
    const mirror = lit(new THREE.IcosahedronGeometry(0.46, 1), new THREE.MeshLambertMaterial({ color: 0xf2f4fa, flatShading: true, emissive: 0x8a7ad0, emissiveIntensity: 0.4 }), 0, TOP + 5.6, -4.1);
    g.add(mirror, box(0.03, 0.6, 0.03, 0x8a88a0, 0, TOP + 6.2, -4.1));
    const POSTS = [[-3.95, TOP + 5.6, -4.4], [-6.3, TOP + 2.5, 0.6], [-6.3, TOP + 2.0, 6.2]], bulbs = lamps(new THREE.IcosahedronGeometry(0.085, 0), 44);
    for (const s of [-1, 1]) for (const [x, y, z] of POSTS.slice(1)) g.add(cyl(0.035, 0.05, y - TOP + 0.1, 5, 0x6a6780, -s * x, (y + TOP) / 2, z));
    for (let k = 0; k < 44; k++) {
      const s = k % 2 ? 1 : -1, j = k >> 1, leg = j < 11 ? 0 : 1, u = (j % 11 + 0.5) / 11, a = POSTS[leg], b = POSTS[leg + 1];
      bulbs.set(k, -s * mix(a[0], b[0], u), mix(a[1], b[1], u) - 2.6 * u * (1 - u), mix(a[2], b[2], u));
    }

    // ---- the floor: tiles that ripple outwards from the stage ----
    const TX = 9, TZ = 4, tiles = lamps(new THREE.BoxGeometry(0.88, 0.08, 0.88), TX * TZ);
    const slab = box(TX * 0.94 + 0.16, 0.05, TZ * 0.94 + 0.16, 0x24222e, 0, TOP + 0.01, 2.95, 0); slab.userData.flat = true; g.add(slab);
    for (let k = 0; k < TX * TZ; k++) tiles.set(k, (k % TX - (TX - 1) / 2) * 0.94, TOP + 0.045, 1.54 + Math.floor(k / TX) * 0.94);

    // ---- people: 0 is the player, 1 the crowd surfer in yellow, then the queue, then the floor ----
    const SHIRT = [0xff4f9e, 0x26d6c2, 0xf4f1e8, 0x55608a, 0x3f8cff, 0x8fe04c, 0xb073ff, 0xff4b36], SKIN = [0xe0b890, 0xf0cda8, 0x8d5a3a, 0xc08a5e];
    const list = [{ shirt: 0xf4f1e8, trousers: 0x2f2c40, hat: 0xff4f9e, s: 1.7 }, { shirt: 0xf4f1e8, trousers: 0x2f2c40, hat: 0xff4f9e, s: 1.25 }];
    const spots = [];
    for (const [x, z, ry] of [[-4.75, 3.0, -1.5], [-4.72, 3.62, -1.7], [-4.85, 4.3, -2.2]]) { spots.push({ x, z, ry, kind: 9 }); list.push({ shirt: SHIRT[spots.length + 2], skin: SKIN[spots.length], s: 1.1 }); }
    for (let r = 0, k = 1; r < 8; r++) for (let c = 0; c < 10 - (r >> 1); c++, k++) {
      if (rnd(k + 40) < 0.05 + r * 0.045) continue;
      const n = 10 - (r >> 1), x = (c - (n - 1) / 2) * 0.86 + (rnd(k) - 0.5) * 0.4 + (r % 2) * 0.2, z = 1.4 + r * 0.55 + (rnd(k + 9) - 0.5) * 0.3;
      if (Math.abs(x) > 4.1) continue;
      spots.push({ x, z, ry: Math.PI + (r > 3 && rnd(k + 5) < 0.3 ? 2.4 * (rnd(k + 6) < 0.5 ? 1 : -1) : (rnd(k + 7) - 0.5) * 0.9 + x * 0.09), kind: k * 7 % 5, off: rnd(k + 3), z0: r });
      list.push({ shirt: SHIRT[Math.floor(rnd(k + 1) * 8)], trousers: [0x2a2a34, 0x3d4a78, 0x5a3f58][k % 3], skin: SKIN[k * 3 % 4], hat: rnd(k + 2) < 0.4 ? [0x2a2030, 0x8a5a34, 0xf2d27a, 0xff4f9e][k % 4] : null, s: 1.08 + rnd(k + 4) * 0.22 });
    }
    const crew = troupe(list);
    g.add(crew.mesh);

    // the surfer's jog back round the crowd to the stage steps: [x, height, z]
    const WAY = [[0.4, 0, 6.05], [3.6, 0, 5.95], [4.75, 0, 5.0], [4.75, 0, 1.2], [3.5, 0.18, 0.55], [2.9, 0.36, 0.45], [0, 0.36, 0.55]], LEN = [0];
    for (let i = 1; i < WAY.length; i++) LEN.push(LEN[i - 1] + Math.hypot(WAY[i][0] - WAY[i - 1][0], WAY[i][2] - WAY[i - 1][2]));
    const wayAt = (d, k) => { let i = 1; while (i < WAY.length - 1 && d > LEN[i]) i++; return mix(WAY[i - 1][k], WAY[i][k], Math.min(1, (d - LEN[i - 1]) / (LEN[i] - LEN[i - 1]))); };

    // the dinghy: carried overhead on the way round, ridden over the crowd
    const boat = grp();
    const tube = fMesh(new THREE.TorusGeometry(0.5, 0.17, 6, 14).rotateX(Math.PI / 2), 0xffd21f, 0.1);
    tube.scale.set(1, 1, 1.45);
    boat.add(tube, cyl(0.5, 0.5, 0.05, 10, 0xff7a2a, 0, -0.08, 0), box(0.5, 0.06, 0.2, 0xf4f1e8, 0, 0.1, -0.35));
    g.add(fuse(boat));

    // ---- the drop: streamers from two cannons, and jets of cold smoke along the lip ----
    const NP = 70, paper = flock(new THREE.BoxGeometry(0.13, 0.015, 0.09), NP, new THREE.MeshLambertMaterial({ flatShading: true, emissive: 0x333333 }));
    for (let k = 0; k < NP; k++) paper.mesh.setColorAt(k, PADC[k % 8]);
    paper.mesh.userData.noShadow = true;
    const NJ = 32, smoke = flock(blob(0.3, 0xe9e6f6, 0, 0, 0, 0.08, 0.3).geometry, NJ, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x6a6288 }));
    smoke.mesh.userData.noShadow = true;
    g.add(paper.mesh, smoke.mesh);
    for (const x of [-2.75, -1, 1, 2.75]) g.add(cyl(0.09, 0.12, 0.16, 6, 0x8a88a0, x, TOP + 0.42, 0.72));

    // ---- the field round it: a food van and its light, tents, tufts, somebody's boots ----
    const van = grp(-5.75, TOP, 3.2, Math.PI / 2);
    van.add(box(1.9, 0.95, 0.95, 0x26d6c2, 0, 0.72, 0, 0.05), box(0.5, 0.6, 0.93, 0x26d6c2, 1.15, 0.54, 0, 0.05), box(0.04, 0.26, 0.7, 0x24303c, 1.41, 0.66, 0), box(1.94, 0.1, 0.99, 0xf4f1e8, 0, 1.22, 0, 0.03), box(1.94, 0.12, 0.97, 0xf4f1e8, 0, 0.42, 0, 0.03));
    for (const x of [-0.6, 1.05]) for (const z of [-0.45, 0.45]) { const w = cyl(0.19, 0.19, 0.12, 9, 0x1c1a26, x, 0.19, z); w.rotation.x = Math.PI / 2; van.add(w); }
    const awn = box(1.3, 0.04, 0.5, 0xff4b36, -0.15, 1.22, 0.68); awn.rotation.x = 0.35;
    van.add(awn, box(1.3, 0.05, 0.22, 0xf4f1e8, -0.15, 0.66, 0.58), lit(new THREE.BoxGeometry(1.15, 0.4, 0.03), new THREE.MeshBasicMaterial({ color: 0xffd08a }), -0.15, 0.94, 0.48), box(0.2, 0.3, 0.06, 0x3a2a34, 0.05, 0.86, 0.5));
    van.add(blob(0.17, 0xc98a3a, -0.6, 1.42, 0, 0.1, 0.1), cyl(0.2, 0.2, 0.06, 8, 0x6a3a24, -0.6, 1.34, 0), cyl(0.19, 0.19, 0.05, 8, 0xe2b36a, -0.6, 1.28, 0));
    g.add(van);
    const tent = (x, z, ry, c, s = 1) => { const o = grp(x, TOP, z, ry), geo = new THREE.CylinderGeometry(0.62 * s, 0.62 * s, 1.3 * s, 3).rotateX(Math.PI / 2); const m = fMesh(geo, c, 0.12); m.rotation.z = Math.PI; m.position.y = 0.31 * s; o.add(m, box(0.3 * s, 0.4 * s, 0.03, 0x24222e, 0, 0.2 * s, 0.655 * s)); return o; };
    g.add(tent(-5.7, 5.9, 0.5, 0xffb01f, 0.95), tent(-4.35, 6.1, -0.25, 0x3f8cff, 0.8), tent(5.85, 6.0, -0.5, 0xff4b36, 0.9), tent(6.0, 3.2, -1.3, 0x8fe04c, 0.85), tent(5.9, 1.4, -1.7, 0xb073ff, 0.8));
    g.add(tent(-6.0, -3.6, 1.2, 0x26d6c2), tent(5.9, -4.3, -1.0, 0xffb01f), box(0.09, 0.16, 0.1, 0x3f7a4f, 5.35, TOP + 0.08, 5.45), box(0.09, 0.16, 0.1, 0x3f7a4f, 5.22, TOP + 0.08, 5.5));
    scatter(g, 90, 5, (x, z) => Math.abs(x) > 5.0 || z > 5.9 || z < -5 ? TOP - 0.01 : null, r => r > 0.3 ? tuft([0x6f8fa0, 0x7a6fae, 0x5f9a8f][Math.floor(r * 9) % 3], 0.7 + r * 0.5) : pebble(0x7a75a0, r));

    const wash = glow(0xff4f9e, 6, 10, 2);
    wash.position.set(0, 3.4, 2.6);
    g.add(wash);

    return {
      group: g,
      animate(t) {
        const all = t / BEAT, b = ((all % LOOP) + LOOP) % LOOP, bar = b / 4, beat = fract(b);
        const build = b >= BUILD && b < DROP ? (b - BUILD) / (DROP - BUILD) : 0, hush = b >= HUSH && b < DROP, drop = b >= DROP, since = b - DROP;
        const energy = drop ? 1 - 0.55 * smooth((since - 13) / 3) : 0.45 - 0.2 * smooth(build * 2);
        const hit = hush ? 0 : Math.pow(1 - beat, 3), kick = hit * (drop ? 1 : build ? 0.55 : 0.75);

        // the sequence, and the playhead crossing it once a bar
        const step = b * 2 % 8;
        for (let k = 0; k < 32; k++) {
          const c = k % 8, r = k >> 3, ago = (step - c + 8) % 8;
          const roll = build > 0.25 && r < 2, live = drop || roll || r === 0 || (r === 1 && b >= 4) || (r === 2 && b >= 8) || (r === 3 && build > 0.5);
          const set = roll || (drop && b >= 32 && r === 3) || PAT[r][c];
          const flash = set && live && !hush ? Math.exp(-ago * 0.75) : 0;
          pads.tint(k, set ? ROWC[r] : OFF, hush ? 0.3 : set ? (live ? 0.95 : 0.55) + flash * 1.5 : 0.75);
          const y = 0.3 - Math.max(0, 1 - ago) * (set && live ? 0.09 : 0), p = on((c - 3.5) * 0.74, y, -0.24 + r * 0.64);
          pads.set(k, p[0], p[1], p[2], TILT);
        }
        pads.show();
        head.position.x = (step - 3.5 - 0.5) * 0.74;
        head.scale.z = hush ? 0.001 : Math.min(1, step * 3, (8 - step) * 3) + 0.001;
        play.material.emissiveIntensity = 0.25 + kick * 0.9;
        wheel.rotation.x = Math.sin(bar * Math.PI) * 0.9 - smooth(build) * 5;

        // speakers
        for (let k = 0; k < 6; k++) {
          const [sx, sz, ry] = STACK[k < 3 ? 0 : 1], [cy, s] = CONES[k % 3], push = 0.56 - (k % 3 === 2 ? 0.08 : 0) + kick * 0.09;
          cones.set(k, sx + Math.sin(ry) * push, TOP + cy, sz + Math.cos(ry) * push, 0, ry, 0, s * (1 + kick * 0.13));
        }
        cones.done();

        // lights follow the playhead; in the build they gather to white, at the drop they open
        for (let k = 0; k < 8; k++) {
          const ago = (step - k + 8) % 8, lv = hush ? 0.15 : drop ? 0.9 + 1.7 * Math.exp(-((k % 2 ? 1 : 0) + b) % 2 * 1.6) : 0.35 + 2.2 * Math.exp(-ago * 0.9);
          cans.set(k, -3.15 + k * 0.9, TOP + 6.32, -4.3, 0, Math.sin(b * Math.PI / 4 + k * 0.8) * 0.4, 0);
          cans.tint(k, PADC[k], lv);
        }
        cans.show();
        for (let k = 0; k < 2; k++) {
          const s = k ? 1 : -1, sw = Math.sin(b * Math.PI / 8 + k * 0.3);
          const lean = build ? mix(0.25, 0.02, smooth(build)) : 0.2 + 0.28 * sw;
          beams.set(k, s * 3.95, TOP + 6.7, -4.5, drop ? 0.45 + Math.cos(b * Math.PI / 4) * 0.2 : 0.15, 0, -s * lean, hush ? 0 : 1);
          beams.mesh.setColorAt(k, C.copy(PADC[(Math.floor(b / 4) * 3 + k * 3 + 5) % 8]).multiplyScalar(0.55 + energy * 0.35 + kick * 0.5));
        }
        beams.done(); beams.mesh.instanceColor.needsUpdate = true;
        for (let c = 0; c < 14; c++) {
          const wob = Math.abs(Math.sin(b * Math.PI / 2 + c * 0.7) * Math.sin(b * Math.PI / 4 + c * 1.9));
          const lvl = hush ? 0 : build ? 1 + build * 7 * (0.7 + 0.3 * wob) : 1.4 + energy * 5.6 * wob + kick * (c < 5 ? 3 : 1.6);
          for (let r = 0; r < 9; r++) {
            const i = c * 9 + r, up = Math.min(1, Math.max(0, lvl - r));
            eq.set(i, -2.99 + c * 0.46, TOP + 2.97 + r * 0.25, -4.75);
            eq.tint(i, PADC[Math.floor(c * 8 / 14)], 0.16 + up * 1.15);
          }
        }
        eq.show();
        for (let k = 0; k < 44; k++) bulbs.tint(k, PADC[1], hush ? 0.5 : 1.3 + 0.7 * Math.pow(1 - fract(b / 2 + (k >> 1) / 11), 2));
        bulbs.show();
        for (let k = 0; k < TX * TZ; k++) {
          const c = k % TX - (TX - 1) / 2, r = Math.floor(k / TX), d = Math.hypot(c, r + 0.6);
          const wave = Math.pow(1 - fract(b / 2 - d * 0.13), 3);
          tiles.tint(k, PADC[(Math.floor(d - Math.floor(b / 2)) % 8 + 8) % 8], hush ? 0.12 : build ? 0.35 + build * 0.3 + hit * 0.2 : 0.4 + wave * (0.7 + energy * 0.7));
        }
        tiles.show();
        mirror.rotation.y = all * 0.25;
        wash.color.copy(PADC[drop ? Math.floor(b / 2) % 8 : 7]);
        wash.intensity = hush ? 0.6 : 3.5 + kick * 6 + (drop ? 2 : 0);

        // the player: one hand on the box, then both in the air
        crew.set(0, 0.2 + Math.sin(b * Math.PI / 4) * 0.35, TOP + 3.27 + (drop ? Math.sin(beat * Math.PI) * 0.16 : hit * 0.03), -3.72, Math.sin(b * Math.PI / 8) * 0.35, b * Math.PI, 0.35,
          hush ? 3 : drop ? 2.4 + 0.5 * Math.cos(beat * Math.PI * 2) : build ? mix(0.9, 2.8, smooth(build)) : 0.9 + hit * 0.35, 0.08 + hit * 0.08);

        // the surfer: off the lip on the drop, over everybody's hands, down at the back, and round again
        const FLY = 0.9, LAND = 12.5, S0 = 1.25;
        if (drop && since < LAND + 1.2) {
          const u = Math.min(1, since / FLY), v = smooth((since - FLY) / (LAND - FLY)), down = smooth((since - LAND) / 1.2);
          const z = since < FLY ? mix(0.55, 1.75, u) : mix(mix(1.75, 5.35, v), 6.05, down), over = TOP + 1.3 + Math.sin(b * Math.PI * 2) * 0.05;
          const y = since < FLY ? mix(TOP + 0.36, over, u) + Math.sin(u * Math.PI) * 0.75 : mix(over, TOP, down);
          const x = Math.sin(v * Math.PI * 2) * 0.9 + 0.4 * down, turn = Math.sin(v * 9) * 0.5 * (1 - down), hold = Math.max(1 - smooth(u * 1.3), down);
          crew.set(1, x, y - 0.1 * (1 - hold), z, turn, 0, 0, mix(2.1 + 0.8 * Math.sin(b * Math.PI), 3, hold));
          boat.position.set(x, y + mix(0.02, 1.0, hold), z); boat.rotation.set(Math.sin(b * Math.PI) * 0.1 * (1 - hold), turn, Math.cos(b * Math.PI / 2) * 0.12 * (1 - hold));
        } else {
          const from = drop ? b - LOOP - 0 : b, d0 = LEN[LEN.length - 1], u = Math.min(1, Math.max(0, (from + (LOOP - DROP - LAND - 1.2)) / (18 + 2.3))), d = d0 * (u < 1 ? mix(u, smooth(u), 0.5) : 1), i = d + 0.05;
          const x = wayAt(d, 0), z = wayAt(d, 2), jog = u >= 1 ? 0 : 1;
          const ry = jog ? Math.atan2(wayAt(Math.min(d0, i + 0.25), 0) - wayAt(Math.max(0, i - 0.3), 0), wayAt(Math.min(d0, i + 0.25), 2) - wayAt(Math.max(0, i - 0.3), 2)) : mix(-Math.PI / 2, 0, smooth((b - 18) * 2));
          const dip = b > 22 ? smooth((b - 22) * 2) : 0;
          crew.set(1, x, TOP + wayAt(d, 1) + (jog ? 0 : hit * 0.08 * (1 - dip)), z, ry, jog ? d * 7 : 0, jog * 0.9, 3, dip * 0.2);
          boat.position.set(x, TOP + wayAt(d, 1) + 1.0 + (jog ? Math.abs(Math.cos(d * 7)) * 0.04 : hit * 0.08 * (1 - dip)), z + dip * 0.12); boat.rotation.set(jog * 0.08 + dip * 0.2, ry, jog * Math.sin(d * 7) * 0.05);
        }

        // the crowd
        for (let i = 0; i < spots.length; i++) {
          const p = spots[i], n = i + 2;
          if (p.kind === 9) { crew.set(n, p.x, TOP, p.z, p.ry + (drop ? 0.8 * smooth(since) * smooth((16 - since) / 2) : 0), 0, 0, drop ? 0.4 + hit * 0.3 : 0.1, hit * 0.07); continue; }
          const own = b + (p.off - 0.5) * 0.16, f = fract(own), side = Math.floor(own) % 2 ? 1 : -1, jump = Math.sin(f * Math.PI), pump = Math.pow(1 - f, 2);
          let x = p.x, y = 0, z = p.z, ry = p.ry, stride = 0, swing = 0, lift = 0.2, tilt = 0;
          if (p.kind === 0) { y = jump * 0.13 * energy * 2; lift = 1.4 + pump * 0.9; }                                                        // bouncing
          else if (p.kind === 1) { x += Math.sin(own * Math.PI) * 0.13; stride = own * Math.PI; swing = 0.55; tilt = 0.06; }                      // two-step
          else if (p.kind === 2) { lift = 2.3 + pump * 0.7; tilt = pump * 0.1; y = jump * 0.05; }                                               // hands up
          else if (p.kind === 3) { stride = own * Math.PI; swing = 1; ry += Math.sin(own * Math.PI / 4) * 0.5; }                                  // running man
          else { ry += side * 0.35 * smooth(f * 3) - side * 0.35 * smooth((1 - f) * 0.5); lift = 0.7 + 0.5 * side * Math.cos(f * Math.PI); y = jump * 0.04; tilt = 0.08 * pump; }   // the twist
          if (build) {                                                                                                                          // everyone turns to the stage, sinks, reaches
            const e = smooth(build * 1.4 - p.z0 * 0.05);
            ry = mix(ry, Math.PI + x * 0.1, e); lift = mix(lift, 2.9, e); swing *= 1 - e; y *= 1 - e; tilt = mix(tilt, 0.14 * (1 - (hush ? smooth(beat * 2) : 0)), e);
          } else if (drop) {                                                                                                                    // up together, front rows first, then back to their own thing
            const e = smooth((9 + p.off * 4 - since) / 2), wait = p.z0 * 0.03, h = Math.sin(fract(b - wait) * Math.PI);
            y = mix(y, h * (0.24 + p.off * 0.14), e); lift = mix(lift, 2.5 + 0.4 * h, e); swing = mix(swing, 0.35, e); ry = mix(ry, Math.PI + x * 0.1, e * 0.8);
            if (since > 0.9 && since < 12.5) { const v = smooth((since - 0.9) / 11.6), d = Math.hypot(x - Math.sin(v * Math.PI * 2) * 0.9, z - mix(1.75, 5.35, v) - 0.35), under = smooth(1.5 - d); y *= 1 - under; lift = mix(lift, 2.9, under); }   // hold the surfer up
          }
          crew.set(n, x, TOP + (Math.abs(x) < 4.2 && z < 4.9 ? 0.085 : 0) + y, z, ry, stride, swing, lift, tilt);
        }
        crew.done();

        // streamers and smoke
        for (let k = 0; k < NP; k++) {
          const s = k % 2 ? 1 : -1, a = since * BEAT - rnd(k) * 0.25, life = 5 + rnd(k + 7) * 1.8;
          if (!drop || a <= 0 || a > life) { paper.set(k, s * 3.95, TOP + 1, -3.4, 0, 0, 0, 0); continue; }
          const spread = 1 - Math.exp(-a * 1.9), top = 4.6 + rnd(k + 3) * 2.2, y = TOP + 3.4 + top * spread - 0.0 - Math.max(0, a - 0.35) * (1.25 + rnd(k + 5) * 0.5);
          paper.set(k, s * 3.95 - s * spread * (0.6 + rnd(k + 1) * 6.2) + Math.sin(a * 2.6 + k) * 0.18, Math.max(TOP + 0.08, y), -3.4 + spread * (1 + rnd(k + 2) * 7.6), a * (3 + rnd(k)) + k, a * 2 + k, k, smooth((life - a) * 2));
        }
        paper.done();
        for (let k = 0; k < NJ; k++) {
          const puff = fract(k / 8) * 8, a = drop ? (since * BEAT - (puff + rnd(k)) * 0.075) / 1.25 : -1, x = [-2.75, -1, 1, 2.75][k >> 3];
          if (a <= 0 || a >= 1) { smoke.set(k, x, TOP + 0.4, 0.72, 0, 0, 0, 0); continue; }
          const rise = 1 - Math.pow(1 - a, 2.5);
          smoke.set(k, x + (rnd(k + 5) - 0.5) * rise * 0.9, TOP + 0.5 + rise * (2.1 + rnd(k + 9) * 0.7), 0.72 + rise * 0.3, a * 2 + k, k, 0, (0.35 + a * 1.1) * smooth((1 - a) * 2.6));
        }
        smoke.done();
      }
    };
  }
