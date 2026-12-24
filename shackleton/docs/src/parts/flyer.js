  // ============================================================
  // FLYER — small two-seat lunar hopper (rebuilt v0.26.0). His way home:
  // an open welded tube frame round two seats, foil tanks, four engine pods,
  // sprung legs, and a good many repairs made by hand.
  //
  // Axes: +Z forward, +Y up. Feet at (±1.75, ±3.10), 1.15 m under the
  // origin: FLYER_FEET_LOCAL in the tilt fitting depends on both.
  // Everything still is batched: one set of meshes for the chassis, one for
  // the legs (the damage pose moves those two groups separately).
  // Other code reads userData: chassis, cab, cabDoorPivot, legsGroup, strobe,
  // flame, flameInner, thrusters[name].flame, assembled, CAB_DOOR_OPEN_Y.
  //
  // THE MISSING BRACE goes under the port side, from (-0.70, -0.45, 1.53) to
  // (-1.10, -0.45, -0.43) (see scene 5). Two empty orange clevises wait there;
  // the starboard twin is in place, so the gap reads as something missing.
  // ============================================================
  function buildFlyer() {
    const g = new THREE.Group(), chassis = new THREE.Group(), legsGroup = new THREE.Group(); g.add(chassis); g.add(legsGroup);
    const b = ext_batch(), fr = b, d = AK.decals(), PI = Math.PI, EXT = Object.assign({}, EXT_SUN, { white: 0x6a6861, bone: 0x55524c, grey: 0x4e5157 });   // in open sun all day: whites well down so facets read. fr: the tube frame
    const FW = 1.55, FL = 1.65, FL_REAR = 2.10, MID = 0.85, TOP = 1.65, T = 0.07, TUBE = EXT.bone;

    // ── frame ── tubes with a clamp ring by each end, and a gusseted node at every corner
    const bar = (p, q, r, hex) => ext_tube(fr, p, q, r || T, hex || TUBE, 'metal', { n: 8, collars: 1, inset: 0.17, collar: EXT.mid });
    const thin = (p, q, r, hex) => ext_tube(fr, p, q, r || 0.045, hex || TUBE, 'metal', { n: 6 });
    const node = (p, r) => { fr.add(new THREE.SphereGeometry(r || 0.115, 7, 4), EXT.mid, 'metal', p); };
    const cs = [[-FW, -FL_REAR], [FW, -FL_REAR], [FW, FL], [-FW, FL]], at = (i, y) => [cs[i % 4][0], y, cs[i % 4][1]];
    const TF = 0.95, ts = [[-TF, -TF], [TF, -TF], [TF, TF], [-TF, TF]], top = (i) => [ts[i % 4][0], TOP, ts[i % 4][1]];
    for (let i = 0; i < 4; i++) {
      bar(at(i, 0), at(i + 1, 0)); bar(at(i, MID), at(i + 1, MID)); bar(at(i, 0), at(i, MID)); bar(at(i, MID), top(i), 0.06); bar(top(i), top(i + 1), 0.06);
      node(at(i, 0)); node(at(i, MID)); node(top(i), 0.095);
      const sx = Math.sign(cs[i][0]), sz = Math.sign(cs[i][1]);     // gusset plates in the corners
      for (const y of [0.13, MID - 0.13]) { b.add(ext_rb(0.025, 0.2, 0.26, 0.008), EXT.grey, 'metal', [sx * FW, y, cs[i][1] - sz * 0.2]); ext_bolt(b, [sx * (FW + 0.013), y, cs[i][1] - sz * 0.16], [0, 0, -sx * PI / 2], 0.022, EXT.dark); ext_bolt(b, [sx * (FW + 0.013), y, cs[i][1] - sz * 0.27], [0, 0, -sx * PI / 2], 0.022, EXT.dark); }
    }
    // cross bracing: front, rear and starboard whole. Port: one diagonal has snapped.
    for (let s = 0; s < 3; s++) { thin(at(s, 0), at(s + 1, MID)); thin(at(s, MID), at(s + 1, 0)); }
    thin(at(3, 0), at(0, MID));
    thin(at(3, MID), [-FW - 0.03, 0.57, 0.48]); thin([-FW - 0.03, 0.57, 0.48], [-FW - 0.12, 0.42, 0.3], 0.04, EXT.dark);
    thin(at(0, 0), [-FW + 0.02, 0.25, -1.0]); thin([-FW + 0.02, 0.25, -1.0], [-FW + 0.12, 0.30, -0.72], 0.04, EXT.dark);
    // hand repair on the starboard side: a splint of two rods bound with tape
    { const p = [FW + 0.055, 0.31, 0.27], q = [FW + 0.055, 0.60, -1.02]; ext_tube(b, p, q, 0.022, EXT.copper, 'metal', { n: 6, caps: 1 }); ext_tube(b, [p[0], p[1] + 0.05, p[2] + 0.06], [q[0], q[1] + 0.05, q[2] + 0.06], 0.022, EXT.copper, 'metal', { n: 6, caps: 1 });
      const k = ext_between([FW, 0, FL], [FW, MID, -FL_REAR]); for (const t of [0.43, 0.5, 0.57, 0.645]) b.add(new THREE.CylinderGeometry(0.082, 0.082, 0.085, 8), t === 0.5 ? EXT.orange : 0xa9a08a, 'cloth', [FW + 0.025, k.at(t)[1], k.at(t)[2]], k.r); }

    // ── belly ── rails, and the brace mounts
    for (const x of [-0.72, 0.72]) thin([x, -0.02, FL], [x, -0.02, -FL_REAR], 0.055, EXT.grey);
    for (const z of [0.55, -1.2]) thin([-FW, -0.01, z], [FW, -0.01, z], 0.05, EXT.grey);
    for (const s of [-1, 1]) {
      const A = [s * 0.70, -0.45, 1.53], B = [s * 1.10, -0.45, -0.43];
      for (const [m, tx, tz] of [[A, 0.72, FL], [B, 1.45, -0.43]]) {   // hanger struts down to each clevis
        const yaw = s * 0.2; ext_tube(b, [s * tx, 0, tz], [m[0], -0.28, m[2]], 0.045, EXT.grey, 'metal', { n: 7 }); ext_tube(b, [s * 0.72, -0.02, m[2] + (m === A ? -0.45 : -0.35)], [m[0], -0.28, m[2]], 0.035, EXT.grey, 'metal', { n: 6 });
        b.add(ext_rb(0.34, 0.1, 0.24, 0.02), s < 0 ? EXT.orange : EXT.mid, 'paint', [m[0], -0.29, m[2]], [0, -yaw, 0]);
        for (const k of [-1, 1]) { b.add(ext_rb(0.035, 0.3, 0.2, 0.01), s < 0 ? EXT.orange : EXT.mid, 'paint', [m[0] + k * 0.145, -0.43, m[2]], [0, -yaw, 0]); if (s < 0) b.add(new THREE.TorusGeometry(0.045, 0.013, 4, 8), EXT.grey, 'metal', [m[0] + k * 0.165, -0.47, m[2]], [0, PI / 2, 0]); }
      }
      if (s > 0) { ext_tube(b, [A[0], A[1], A[2] + 0.12], [B[0], B[1], B[2] - 0.12], 0.085, EXT.white, 'paint', { n: 8, caps: 1, collars: 1, inset: 0.3 }); for (const m of [A, B]) b.add(new THREE.CylinderGeometry(0.04, 0.04, 0.38, 8), EXT.grey, 'metal', [m[0], -0.45, m[2]], [0, 0, PI / 2]); }
      else { ext_tube(b, [A[0], A[1] + 0.02, A[2]], [A[0] - 0.05, A[1] - 0.12, A[2] - 0.34], 0.06, EXT.dark, 'metal', { n: 7, caps: 1 });      // torn stub of the old one, a loose cable
        ext_pipe(b, [[-1.3, 0, 0.55], [-1.22, -0.2, 0.5], [-1.0, -0.42, 0.42], [-0.95, -0.62, 0.5], [-1.02, -0.7, 0.62]], 0.018, EXT.orange, 'cloth', 9, 4); ext_pipe(b, [[-1.3, 0, 0.6], [-1.34, -0.25, 0.68], [-1.2, -0.5, 0.75]], 0.018, EXT.dark, 'cloth', 6, 4); }
    }

    // ── body ── quiet bone panels in a dark frame; orange service bay behind
    b.add(ext_rb(1.52, 0.78, 1.62, 0.05), EXT.dark, 'paint', [0, 0.475, -0.1]);
    b.add(ext_rb(1.6, 0.42, 1.36, 0.05), EXT.bone, 'paint', [0, 0.6, -0.1]); b.add(ext_rb(1.58, 0.2, 1.36, 0.04), EXT.white, 'paint', [0, 0.21, -0.1]);
    b.add(ext_rb(1.36, 0.68, 0.1, 0.035), EXT.white, 'paint', [0, 0.475, 0.71]);
    b.add(AK.lathe([[0.34, 0], [0.34, 0.05], [0.3, 0.085], [0.235, 0.085], [0.2, 0.03], [0.17, 0.02]], 16), EXT.mid, 'metal', [0, 0.475, 0.755], [PI / 2, 0, 0]);   // landing radar eye
    b.add(new THREE.SphereGeometry(0.34, 14, 4, 0, PI * 2, 0, 0.62), 0x182430, 'gloss', [0, 0.475, 0.52], [PI / 2, 0, 0]);
    for (let k = 0; k < 8; k++) ext_bolt(b, [Math.cos(k * 0.785 + 0.39) * 0.268, 0.475 + Math.sin(k * 0.785 + 0.39) * 0.268, 0.838], [PI / 2, 0, 0], 0.018, EXT.dark);
    for (const s of [-1, 1]) {       // head lamps and light bars
      b.add(AK.lathe([[0.1, 0], [0.105, 0.09], [0.085, 0.1], [0.07, 0.05], [0, 0.03]], 14), EXT.dark, 'metal', [s * 0.51, 0.6, 0.755], [PI / 2, 0, 0]); b.add(new THREE.CircleGeometry(0.068, 12), 0xffe2b0, 'glow', [s * 0.51, 0.6, 0.812]);
      b.add(ext_rb(0.2, 0.05, 0.05, 0.012), EXT.dark, 'metal', [s * 0.51, 0.38, 0.77]); b.add(ext_rb(0.16, 0.022, 0.02, 0.004), AK.C.cyan, 'glow', [s * 0.51, 0.38, 0.798]);
      for (const z of [-0.62, 0.42]) ext_bolt(b, [s * 0.8, 0.74, z], [0, 0, -s * PI / 2], 0.022, EXT.mid);
    }
    b.add(ext_rb(1.12, 0.66, 0.5, 0.05), EXT.orange, 'paint', [0, 0.45, -1.7]);
    b.add(ext_rb(1.18, 0.07, 0.54, 0.02), EXT.dark, 'metal', [0, 0.1, -1.7]); b.add(ext_rb(1.18, 0.05, 0.54, 0.015), EXT.dark, 'metal', [0, 0.795, -1.7]);
    b.add(ext_rb(0.5, 0.44, 0.03, 0.02), EXT.orange, 'paint', [-0.24, 0.45, -1.96]); b.add(ext_rb(0.54, 0.48, 0.01, 0.004), EXT.black, 'paint', [-0.24, 0.45, -1.952]);     // access door
    for (const y of [0.31, 0.59]) b.add(ext_rb(0.05, 0.08, 0.05, 0.01), EXT.grey, 'metal', [-0.5, y, -1.965]); b.add(ext_rb(0.12, 0.05, 0.04, 0.01), EXT.grey, 'metal', [-0.035, 0.45, -1.985]);
    b.add(ext_rb(0.36, 0.44, 0.02, 0.008), EXT.black, 'paint', [0.32, 0.45, -1.952]); for (let k = 0; k < 6; k++) b.add(ext_rb(0.34, 0.045, 0.014, 0.004), EXT.grey, 'metal', [0.32, 0.27 + k * 0.072, -1.968], [0.6, 0, 0]);
    b.add(ext_rb(0.36, 0.26, 0.02, 0.006), 0x8d968f, 'metal', [0.565, 0.5, -1.68], [0.12, PI / 2, 0]); for (const [y, z] of [[0.4, -1.82], [0.4, -1.54], [0.6, -1.82], [0.6, -1.54]]) ext_bolt(b, [0.575, y, z], [0, 0, -PI / 2], 0.018, EXT.dark);   // riveted patch
    // small helium bottles either side of the bay
    for (const s of [-1, 1]) { fr.add(new THREE.SphereGeometry(0.235, 10, 7), EXT.white, 'metal', [s * 0.86, 0.36, -1.78]); b.add(AK.lathe([[0.236, -0.03], [0.25, -0.025], [0.25, 0.025], [0.236, 0.03]], 12), EXT.dark, 'cloth', [s * 0.86, 0.36, -1.78], [0, 0, PI / 2]); b.add(AK.lathe([[0.236, -0.03], [0.25, -0.025], [0.25, 0.025], [0.236, 0.03]], 12), EXT.dark, 'cloth', [s * 0.86, 0.36, -1.78], [PI / 2, 0, 0]);
      b.add(new THREE.CylinderGeometry(0.05, 0.06, 0.09, 8), EXT.grey, 'metal', [s * 0.86, 0.62, -1.78]); ext_pipe(b, [[s * 0.86, 0.65, -1.78], [s * 0.86, 0.76, -1.6], [s * 0.8, 0.7, -1.2], [s * 0.78, 0.6, -0.92]], 0.02, EXT.copper, 'metal', 7, 4); }

    // ── propellant tanks ── crinkled foil, two straps each, valve and feed line to the pods
    for (const s of [-1, 1]) {
      const n = 12, tg = AK.lathe([[0, -0.68], [0.12, -0.66], [0.21, -0.58], [0.25, -0.46], [0.25, -0.12], [0.25, 0.2], [0.25, 0.46], [0.21, 0.58], [0.12, 0.66], [0, 0.68]], n), P = tg.attributes.position, R = ext_dice(s < 0 ? 311 : 733), jit = {};
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = [x.toFixed(3), y.toFixed(3), z.toFixed(3)].join(); if (jit[k] == null) jit[k] = Math.hypot(x, z) < 0.02 ? 1 : 0.94 + R() * 0.08; P.setX(i, x * jit[k]); P.setZ(i, z * jit[k]); } tg.computeVertexNormals();
      b.add(tg, EXT.foil, 'metal', [s * 1.13, 0.43, -0.12], [PI / 2, 0, 0]);
      for (const z of [-0.45, 0.2]) { b.add(AK.lathe([[0.245, -0.04], [0.268, -0.034], [0.268, 0.034], [0.245, 0.04]], n), EXT.dark, 'cloth', [s * 1.13, 0.43, z], [PI / 2, 0, 0]); b.add(ext_rb(0.05, 0.1, 0.1, 0.012), EXT.grey, 'metal', [s * 1.4, 0.45, z]); b.add(ext_rb(0.4, 0.05, 0.09, 0.012), EXT.mid, 'metal', [s * 0.98, 0.17, z]); }
      b.add(new THREE.CylinderGeometry(0.055, 0.07, 0.1, 8), EXT.grey, 'metal', [s * 1.13, 0.43, 0.6], [PI / 2, 0, 0]); b.add(new THREE.TorusGeometry(0.07, 0.014, 4, 10), EXT.red, 'paint', [s * 1.13, 0.43, 0.68]); b.add(ext_rb(0.14, 0.014, 0.014, 0.003), EXT.red, 'paint', [s * 1.13, 0.43, 0.68]);
      ext_pipe(b, [[s * 1.13, 0.5, 0.58], [s * 1.2, 0.68, 0.72], [s * 1.36, 0.72, 0.95], [s * 1.5, 0.62, 1.1]], 0.026, EXT.copper, 'metal', 7, 4);
      ext_pipe(b, [[s * 1.13, 0.43, -0.78], [s * 1.18, 0.55, -0.95], [s * 1.36, 0.7, -1.02], [s * 1.5, 0.62, -1.12]], 0.026, EXT.copper, 'metal', 7, 4);
    }

    // ── deck behind the seats: open slats, a tool roll and a jerry can lashed down ──
    for (let k = 0; k < 6; k++) b.add(ext_rb(2.3, 0.03, 0.1, 0.008), EXT.grey, 'metal', [0, 0.885, -1.08 - k * 0.155]);
    for (const x of [-0.95, 0.95]) b.add(ext_rb(0.05, 0.04, 0.95, 0.01), EXT.dark, 'metal', [x, 0.86, -1.47]);
    b.add(AK.cap(0.14, 0.14, 0.78, 10, 0.05), 0x7d7358, 'cloth', [-0.42, 1.03, -1.25], [0, 0, PI / 2]); for (const x of [-0.66, -0.42, -0.18]) b.add(new THREE.CylinderGeometry(0.148, 0.148, 0.05, 10), EXT.orange, 'cloth', [x, 1.03, -1.25], [0, 0, PI / 2]);
    b.add(ext_rb(0.36, 0.36, 0.2, 0.045), EXT.red, 'paint', [0.42, 1.08, -1.25]); b.add(ext_rb(0.2, 0.04, 0.05, 0.012), EXT.red, 'paint', [0.4, 1.3, -1.25]); b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 8), EXT.dark, 'metal', [0.55, 1.28, -1.25]); b.add(ext_rb(0.38, 0.05, 0.215, 0.01), EXT.dark, 'cloth', [0.42, 1.06, -1.25]);

    // ── seats ── cushions on a tube frame, harness laid over the back
    const seatY = 0.85 + 0.10 + 0.075, seatZ = 0.05, CU = 0x4b463e, CU2 = 0x3a3733;
    for (const sx of [-0.40, 0.40]) {
      const F = (p, r) => b.frame([sx, seatY, seatZ + p], [r || 0, 0, 0]);
      F(0); b.add(ext_rb(0.56, 0.05, 0.56, 0.015), EXT.grey, 'metal', [0, -0.055, 0]);
      for (const z of [-0.14, 0.04, 0.2]) b.add(ext_rb(0.36, 0.1, 0.165, 0.035), CU, 'cloth', [0, 0.02, z]); for (const s of [-1, 1]) b.add(ext_rb(0.09, 0.13, 0.5, 0.03), CU2, 'cloth', [s * 0.225, 0.03, 0.02]);
      F(-0.2, -0.05); b.add(ext_rb(0.5, 0.94, 0.045, 0.015), EXT.white, 'paint', [0, 0.5, -0.05]);                       // shell: the back is what you see most
      b.add(ext_rb(0.34, 0.5, 0.03, 0.012), EXT.bone, 'paint', [0, 0.46, -0.078]); b.add(ext_rb(0.22, 0.06, 0.03, 0.01), EXT.dark, 'paint', [0, 0.84, -0.078]);
      for (const x of [-0.21, 0.21]) for (const y of [0.14, 0.5, 0.86]) ext_bolt(b, [x, y, -0.072], [-PI / 2, 0, 0], 0.017, EXT.mid);
      for (const y of [0.2, 0.39, 0.58]) b.add(ext_rb(0.33, 0.165, 0.07, 0.03), CU, 'cloth', [0, y, 0]); for (const s of [-1, 1]) b.add(ext_rb(0.085, 0.62, 0.12, 0.03), CU2, 'cloth', [s * 0.215, 0.4, 0.015]);
      b.add(ext_rb(0.3, 0.17, 0.08, 0.035), CU2, 'cloth', [0, 0.84, 0.0]); for (const s of [-1, 1]) ext_tube(b, [s * 0.08, 0.66, -0.02], [s * 0.08, 0.8, -0.02], 0.014, EXT.grey, 'metal', { n: 5 });
      for (const s of [-1, 1]) { b.add(ext_rb(0.05, 0.56, 0.014, 0.004), EXT.orange, 'cloth', [s * 0.085, 0.43, 0.042], [0, 0, s * 0.09]); b.add(ext_rb(0.05, 0.13, 0.02, 0.004), EXT.orange, 'cloth', [s * 0.11, 0.735, -0.02]); b.add(ext_rb(0.062, 0.05, 0.02, 0.006), EXT.grey, 'metal', [s * 0.095, 0.55, 0.05]); }
      b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 8), EXT.grey, 'metal', [0, 0.17, 0.05], [PI / 2, 0, 0]);
      b.frame(null);
    }
    // hand controller between the seats
    b.add(ext_rb(0.17, 0.12, 0.4, 0.03), EXT.dark, 'paint', [0, seatY + 0.02, seatZ + 0.12]); b.add(new THREE.CylinderGeometry(0.05, 0.065, 0.06, 8), EXT.black, 'cloth', [0, seatY + 0.1, seatZ + 0.12]); ext_tube(b, [0, seatY + 0.1, seatZ + 0.12], [0, seatY + 0.24, seatZ + 0.14], 0.017, EXT.grey, 'metal', { n: 6 }); b.add(ext_rb(0.05, 0.12, 0.06, 0.018), EXT.black, 'cloth', [0, seatY + 0.3, seatZ + 0.145], [0.15, 0, 0]); b.add(ext_rb(0.02, 0.02, 0.014, 0.004), EXT.red, 'paint', [0, seatY + 0.35, seatZ + 0.115]);

    // ── instrument cluster ── hung from the front bar, facing the seats
    for (const x of [-0.42, 0.42]) ext_tube(b, [x, TOP, 0.95], [x, 1.42, 0.98], 0.03, EXT.grey, 'metal', { n: 6 });
    b.frame([0, 1.36, 0.98], [0.32, PI, 0]);                                                // +z of this frame looks back at him
    b.add(ext_rb(1.16, 0.3, 0.13, 0.03), EXT.dark, 'paint', [0, 0, 0]); b.add(ext_rb(1.22, 0.04, 0.24, 0.012), EXT.white, 'paint', [0, 0.165, 0.03]); b.add(ext_rb(1.02, 0.2, 0.05, 0.02), EXT.white, 'paint', [0, 0, -0.07]);
    for (const [x, r, c] of [[-0.42, 0.085, AK.C.warm], [-0.21, 0.085, AK.C.warm], [0.45, 0.06, AK.C.cyan]]) { b.add(AK.lathe([[r + 0.016, 0], [r + 0.016, 0.022], [r, 0.026], [r - 0.006, 0.008]], 14), EXT.grey, 'metal', [x, 0.01, 0.064], [PI / 2, 0, 0]); b.add(new THREE.CircleGeometry(r - 0.006, 14), c === AK.C.warm ? 0x8a6434 : 0x4a7f90, 'glow', [x, 0.01, 0.073]); b.add(ext_rb(0.01, r * 1.1, 0.006, 0.002), 0xfff0d0, 'glow', [x + 0.012, 0.03, 0.078], [0, 0, x * 2]); }
    b.add(ext_rb(0.3, 0.19, 0.02, 0.008), EXT.black, 'paint', [0.12, 0.01, 0.07]); b.add(new THREE.PlaneGeometry(0.26, 0.15), 0x1c3f4c, 'glow', [0.12, 0.01, 0.082]); for (let k = 0; k < 4; k++) b.add(ext_rb(0.05 + (k * 37 % 5) * 0.034, 0.012, 0.003, 0.001), AK.C.cyan, 'glow', [0.06, 0.06 - k * 0.033, 0.084]);
    for (let k = 0; k < 7; k++) b.add(ext_rb(0.028, 0.03, 0.03, 0.006), k % 3 ? EXT.grey : EXT.red, 'paint', [-0.5 + k * 0.062, -0.115, 0.07]);
    b.frame(null);
    ext_pipe(b, [[0.3, 1.36, 1.05], [0.42, 1.2, 1.2], [0.4, 0.98, 1.15], [0.3, 0.78, 0.8]], 0.028, EXT.dark, 'cloth', 7, 4); ext_pipe(b, [[0.22, 1.36, 1.05], [0.32, 1.16, 1.22], [0.33, 0.95, 1.12], [0.22, 0.78, 0.8]], 0.02, EXT.orange, 'cloth', 7, 4);

    // ── canopy ── smoked bubble over both seats (same size as before), thinner glass in a built frame
    {
      const C = [0, seatY + 0.25, seatZ + 0.10], CR = 1.75, S = [1, 1, 1.25], cut = PI * 0.58, ring = CR * Math.sin(cut), ry = C[1] + CR * 0.9 * Math.cos(cut);
      const canopy = new THREE.Mesh(new THREE.SphereGeometry(CR, 20, 9, 0, PI * 2, 0, cut), new THREE.MeshPhongMaterial({ color: 0x1a2430, specular: 0xffffff, shininess: 240, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false }));
      canopy.position.set(...C); canopy.scale.set(...S); chassis.add(canopy);
      const arc = (yaw, r, tube, hex) => fr.add(new THREE.TorusGeometry(r, tube, 4, 22, cut * 2), hex, 'metal', C, [0, yaw, PI / 2 - cut], S);
      arc(0, CR, 0.038, EXT.dark); arc(PI / 2, CR, 0.045, EXT.white);
      fr.add(new THREE.TorusGeometry(ring, 0.05, 4, 26), EXT.dark, 'metal', [C[0], ry, C[2]], [PI / 2, 0, 0], [1, 1.25, 1]); fr.add(new THREE.TorusGeometry(ring * 0.995, 0.03, 4, 26), EXT.white, 'metal', [C[0], ry + 0.055, C[2]], [PI / 2, 0, 0], [1, 1.25, 1]);
      for (let k = 0; k < 20; k++) { const a = k / 20 * PI * 2; fr.add(new THREE.BoxGeometry(0.07, 0.1, 0.11), k % 5 ? EXT.mid : EXT.orange, 'metal', [Math.cos(a) * ring, ry + 0.015, C[2] + Math.sin(a) * ring * 1.25], [0, -a, 0]); }
      for (const z of [-1, 1]) b.add(ext_rb(0.16, 0.06, 0.24, 0.015), EXT.dark, 'metal', [0, C[1] + CR * 0.985, C[2] + z * 0.001]);
    }

    // ── avionics box on the roof frame, strobe on its mast ──
    b.add(ext_rb(0.85, 0.28, 0.85, 0.045), EXT.white, 'paint', [0, TOP + 0.17, -0.3]); b.add(ext_rb(0.88, 0.05, 0.88, 0.012), EXT.dark, 'metal', [0, TOP + 0.04, -0.3]);
    for (let k = 0; k < 6; k++) b.add(ext_rb(0.5, 0.045, 0.022, 0.005), EXT.grey, 'metal', [0, TOP + 0.325, -0.56 + k * 0.05]); for (const s of [-1, 1]) for (const z of [-0.62, 0.02]) ext_bolt(b, [s * 0.36, TOP + 0.31, z], null, 0.022, EXT.mid);
    b.add(ext_rb(0.2, 0.05, 0.2, 0.015), EXT.dark, 'metal', [0, TOP + 0.33, -0.3 + 0.3]); b.add(new THREE.CylinderGeometry(0.05, 0.07, 0.1, 8), EXT.dark, 'metal', [0, TOP + 0.33, -0.30]);
    b.add(ext_rb(0.4, 0.035, 0.02, 0.006), AK.C.warm, 'glow', [0, TOP + 0.12, -0.735]);
    const strobe = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff4040 })); strobe.position.set(0, TOP + 0.40, -0.30); chassis.add(strobe);
    // whip aerial outside the bubble, mended with tape; small dish opposite
    ext_tube(b, [1.55, MID, -2.1], [1.58, 1.75, -2.16], 0.024, EXT.dark, 'metal', { n: 6 }); ext_tube(b, [1.58, 1.75, -2.16], [1.72, 2.65, -2.34], 0.013, EXT.grey, 'metal', { n: 5, caps: 1 }); b.add(new THREE.CylinderGeometry(0.036, 0.036, 0.12, 7), EXT.orange, 'cloth', [1.58, 1.75, -2.16]);
    ext_tube(b, [-1.55, MID, -2.1], [-1.62, 1.3, -2.18], 0.032, EXT.dark, 'metal', { n: 6 }); b.add(AK.lathe([[0.04, 0], [0.17, 0.03], [0.27, 0.1], [0.28, 0.115], [0.26, 0.11], [0.16, 0.048], [0, 0.03]], 12), EXT.white, 'paint', [-1.63, 1.34, -2.2], [-0.7, 0, 0.35]); 

    // ── engine pods ── horizontal casing with an attitude nozzle outboard, lift bell below
    let num = 1;
    for (const [px, s] of [[-FW, -1], [FW, -1], [-FW, 1], [FW, 1]]) {
      const pz = s * FL_REAR * 0.55, py = 0.30, o = [s * PI / 2, 0, 0];   // lathe +Y → outboard along ±Z
      b.add(AK.lathe([[0, -0.36], [0.16, -0.36], [0.26, -0.3], [0.3, -0.2], [0.3, 0.16], [0.285, 0.19]], 12), EXT.white, 'paint', [px, py, pz], o);
      b.add(AK.lathe([[0.285, 0.15], [0.315, 0.16], [0.315, 0.24], [0.285, 0.25]], 12), EXT.orange, 'paint', [px, py, pz], o);
      b.add(AK.lathe([[0.27, 0.24], [0.27, 0.31], [0.31, 0.42], [0.29, 0.425], [0.2, 0.32], [0.13, 0.22], [0, 0.2]], 12), EXT.dark, 'metal', [px, py, pz], o);
      b.add(AK.lathe([[0.302, -0.14], [0.312, -0.13], [0.312, -0.08], [0.302, -0.07]], 12), EXT.mid, 'metal', [px, py, pz], o);
      b.add(AK.cap(0.17, 0.21, 0.14, 10, 0.03), EXT.white, 'paint', [px, py + 0.33, pz]); b.add(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 10), EXT.dark, 'metal', [px, py + 0.26, pz]);
      ext_tube(b, [px, MID, s > 0 ? FL : -FL_REAR], [px, py + 0.38, pz], 0.05, TUBE, 'paint', { n: 7 }); ext_tube(b, [px, MID, pz], [px, py + 0.36, pz], 0.045, EXT.grey, 'metal', { n: 7 });
      // bell: gimbal ring, hoops, inner wall, glow up in the throat
      b.add(new THREE.CylinderGeometry(0.15, 0.15, 0.07, 10), EXT.grey, 'metal', [px, py - 0.29, pz]);
      b.add(AK.lathe([[0.11, 0], [0.17, -0.12], [0.2, -0.13], [0.2, -0.155], [0.185, -0.165], [0.255, -0.265], [0.28, -0.275], [0.28, -0.3], [0.25, -0.3]].reverse(), 12), EXT.mid, 'metal', [px, py - 0.29, pz]);
      b.add(AK.lathe([[0.25, -0.3], [0.15, -0.12], [0.09, 0]], 12), EXT.black, 'metal', [px, py - 0.29, pz]);
      b.add(new THREE.CircleGeometry(0.1, 12), 0xb8501a, 'glow', [px, py - 0.33, pz], [PI / 2, 0, 0]);
      const sx = Math.sign(px); for (const k of [-1, 1]) ext_tube(b, [px + k * 0.2, py - 0.18, pz], [px + k * 0.165, py - 0.42, pz], 0.018, AK.C.steel, 'metal', { n: 5 });
      d.add(AK.stencil(String(num++), { h: 0.2 }), [px + sx * 0.306, py + 0.0, pz + s * 0.02], [0, sx * PI / 2, 0]);
      b.add(ext_rb(0.03, 0.05, 0.12, 0.01), EXT.dark, 'metal', [px + sx * 0.06, py + 0.42, pz]); b.add(ext_rb(0.03, 0.03, 0.08, 0.006), sx < 0 ? EXT.amber : AK.C.cyan, 'glow', [px + sx * 0.078, py + 0.42, pz]);   // marker lights: port amber, starboard cyan
    }

    // ── boarding step, port side ──
    for (const z of [-0.12, 0.32]) ext_tube(b, [-FW, 0, z], [-FW - 0.18, -0.3, z], 0.025, 0xc9a23a, 'paint', { n: 6 }); b.add(ext_rb(0.2, 0.035, 0.52, 0.01), 0xc9a23a, 'paint', [-FW - 0.2, -0.3, 0.1]); for (let k = 0; k < 4; k++) b.add(ext_rb(0.17, 0.014, 0.03, 0.004), EXT.dark, 'cloth', [-FW - 0.2, -0.276, -0.07 + k * 0.115]);
    // cable looms along the lower frame
    for (const s of [-1, 1]) { ext_pipe(b, [[s * 1.47, 0.09, 1.5], [s * 1.46, 0.1, 0.8], [s * 1.47, 0.07, 0], [s * 1.46, 0.1, -0.9], [s * 1.47, 0.09, -1.95]], 0.026, EXT.dark, 'cloth', 10, 4); for (const z of [1.1, 0.35, -0.56, -1.3]) b.add(ext_rb(0.14, 0.16, 0.04, 0.01), EXT.amber, 'cloth', [s * 1.51, 0.05, z]); }

    // ── stencils ──
    d.add(AK.stencil('KHAL', { h: 0.15, color: '#ddd6c6' }), [-0.24, 0.53, -1.977], [0, PI, 0]); d.add(AK.stencil('FLYER', { h: 0.085, color: '#ddd6c6' }), [-0.24, 0.4, -1.977], [0, PI, 0]); d.add(AK.stencil('', { h: 0.05, kind: 'stripes', color: '#1b1c1f', px: 32, ratio: 20 }), [0, 0.795, -1.972], [0, PI, 0]);
    for (const s of [-1, 1]) { d.add(AK.stencil('NO STEP', { h: 0.07, color: '#a83a18' }), [s * 0.803, 0.7, -0.1], [0, s * PI / 2, 0]); d.add(AK.stencil('KHAL', { h: 0.13 }), [s * 0.427, TOP + 0.18, -0.3], [0, s * PI / 2, 0]); }
    d.add(AK.stencil('SHACKLETON', { h: 0.075 }), [0, 0.18, 0.763]); d.add(AK.stencil('', { h: 0.1, kind: 'tri', color: '#c07a20' }), [-0.4, 0.21, 0.763]);
    for (const x of [-0.4, 0.4]) d.add(AK.stencil(x < 0 ? 'PILOT' : 'CREW', { h: 0.075 }), [x, seatY + 0.5, seatZ - 0.32], [-0.05, PI, 0]);

    // ── eight attitude ports ── the flight code fires the flame planes; each hides itself when it is out
    const thrusters = {};
    function addThruster(name, x, z, dx, dz) {
      const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(_extUp, new THREE.Vector3(dx, 0, dz)));
      b.add(new THREE.BoxGeometry(0.15, 0.15, 0.15), EXT.grey, 'metal', [x + dx * 0.02, 0.30, z + dz * 0.02]); b.add(AK.lathe([[0.03, 0.06], [0.04, 0.08], [0.075, 0.15], [0.062, 0.15], [0.02, 0.08], [0, 0.08]], 8), EXT.dark, 'metal', [x, 0.30, z], [e.x, e.y, e.z]);
      const L = 0.32, f = new THREE.Mesh(new THREE.PlaneGeometry(0.14, L), new THREE.MeshBasicMaterial({ color: 0xeaf2ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      f.rotation.x = -PI / 2; f.rotation.z = Math.atan2(dx, dz); f.position.set(x + dx * (0.10 + L / 2), 0.30, z + dz * (0.10 + L / 2)); g.add(f); ext_hideWhenClear(f);
      thrusters[name] = { flame: f, localX: x, localZ: z, dirX: dx, dirZ: dz };
    }
    addThruster('rearL', -FW * 0.50, -FL_REAR, 0, -1); addThruster('rearR', FW * 0.50, -FL_REAR, 0, -1); addThruster('frontL', -FW * 0.50, FL, 0, 1); addThruster('frontR', FW * 0.50, FL, 0, 1);
    addThruster('leftF', -FW, FL * 0.50, -1, 0); addThruster('leftB', -FW, -FL * 0.50, -1, 0); addThruster('rightF', FW, FL * 0.50, 1, 0); addThruster('rightB', FW, -FL * 0.50, 1, 0);

    // ── legs ── sleeve and piston inside a coil spring, two side stays, dished pads
    const lb = ext_batch(), FY = -1.15;
    for (let i = 0; i < 4; i++) {
      const sx = i % 2 ? 1 : -1, sz = i < 2 ? -1 : 1, A = [sx * (FW - 0.05), 0, sz * ((sz > 0 ? FL : FL_REAR) - 0.05)], F = [sx * 1.75, FY + 0.14, sz * 3.10], k = ext_between(A, F);
      ext_tube(lb, A, k.at(0.5), 0.1, EXT.white, 'paint', { n: 8, collars: 1, inset: 0.2 }); ext_tube(lb, k.at(0.45), F, 0.055, AK.C.steel, 'metal', { n: 8 });
      lb.add(new THREE.CylinderGeometry(0.135, 0.135, 0.05, 10), EXT.dark, 'metal', k.at(0.5), k.r); lb.add(new THREE.CylinderGeometry(0.135, 0.135, 0.05, 10), EXT.dark, 'metal', k.at(0.83), k.r);
      const hx = []; for (let q = 0; q <= 40; q++) { const w = q / 40 * PI * 2 * 4; hx.push(new THREE.Vector3(Math.cos(w) * 0.1, (q / 40 - 0.5) * k.len * 0.31, Math.sin(w) * 0.1)); }
      lb.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hx), 32, 0.019, 3, false), EXT.orange, 'metal', k.at(0.665), k.r);
      for (const [x, z] of [[sx * 0.72, A[2]], [sx * FW, A[2] - sz * 0.95]]) { ext_tube(lb, [x, -0.02, z], k.at(0.46), 0.04, EXT.grey, 'metal', { n: 6 }); }
      lb.add(new THREE.CylinderGeometry(0.08, 0.1, 0.12, 8), EXT.dark, 'metal', [F[0], FY + 0.15, F[2]]);
      lb.add(AK.lathe([[0, 0], [0.3, 0], [0.47, 0.1], [0.45, 0.115], [0.38, 0.055], [0.14, 0.05], [0.1, 0.1]], 12), EXT.grey, 'metal', [F[0], FY, F[2]]);
      lb.add(AK.lathe([[0.465, 0.09], [0.488, 0.1], [0.45, 0.127]], 12), EXT.amber, 'paint', [F[0], FY, F[2]]);
      for (let q = 0; q < 6; q++) { const a = q * PI / 3 + 0.3; lb.add(new THREE.BoxGeometry(0.24, 0.045, 0.035), EXT.mid, 'metal', [F[0] + Math.cos(a) * 0.24, FY + 0.07, F[2] + Math.sin(a) * 0.24], [0, -a, 0]); }
      ext_pipe(lb, [[A[0] + sx * 0.1, A[1] - 0.05, A[2] + sz * 0.06], [k.at(0.3)[0] + sx * 0.13, k.at(0.3)[1] - 0.03, k.at(0.3)[2]], [k.at(0.6)[0] + sx * 0.18, k.at(0.6)[1] - 0.05, k.at(0.6)[2]], [F[0] + sx * 0.06, FY + 0.24, F[2] - sz * 0.04]], 0.015, EXT.dark, 'cloth', 7, 4);
      lb.add(new THREE.SphereGeometry(0.05, 7, 5), sx < 0 ? AK.C.amber : AK.C.cyan, 'glow', [F[0], FY + 0.28, F[2]]);
    }
    lb.build(legsGroup, { receive: false });
    // Casts shadows but takes none, as before v0.26: small round parts speckle in the 17° sun.
    b.build(chassis, { receive: false }); d.build(chassis).receiveShadow = false;
    // The camera's ray test sees only the bubble and one plain block for the frame, not every tube.
    {
      const block = new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.5, 4.1).translate(0, 0.4, -0.2), new THREE.MeshBasicMaterial()); block.matrixAutoUpdate = false;
      for (const m of [...chassis.children, ...legsGroup.children]) if (m.isMesh && !m.material.transparent) m.raycast = () => {};
      strobe.raycast = function (rc, hits) { block.matrixWorld.copy(this.parent.matrixWorld); block.raycast(rc, hits); };
    }

    // where he sits, and where he climbs in (read by the boarding code; nothing to see)
    const cab = new THREE.Group(); cab.position.set(0, seatY + 0.40, seatZ); chassis.add(cab);
    const cabDoorPivot = new THREE.Group(); cabDoorPivot.position.set(-FW, seatY, seatZ); chassis.add(cabDoorPivot);
    const { flame, flameInner } = _makeFlyerFlames(0); g.add(flame); g.add(flameInner); ext_hideWhenClear(flame); ext_hideWhenClear(flameInner);

    // rest positions, restored by the old rebuild sequence
    const assembled = { chassis: { pos: chassis.position.clone() }, cab: { pos: cab.position.clone() }, cabDoorPivot: { pos: cabDoorPivot.position.clone() }, legsGroup: { pos: legsGroup.position.clone() } };
    g.userData = { chassis, cab, cabDoorPivot, legsGroup, strobe, flame, flameInner, thrusters, CAB_DOOR_OPEN_Y: 0, assembled };
    return g;
  }
  // A mesh whose opacity other code fades: skip drawing it (a draw call) while it is fully clear.
  function ext_hideWhenClear(mesh) {
    let o = mesh.material.opacity; mesh.visible = o > 0.004;
    Object.defineProperty(mesh.material, 'opacity', { get: () => o, set: (v) => { o = v; mesh.visible = v > 0.004; }, enumerable: true, configurable: true });
  }

  // Engine flame at the underside centre of the chassis. Two cones —
  // outer warm orange, inner pale yellow — both additive-blended so
  // they glow when the thrust input is held. Opacity is driven by
  // updateFlyerParticles() each frame.
  function _makeFlyerFlames(chassisBottomY) {
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 1.6, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffb050, transparent: true, opacity: 0,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
      })
    );
    flame.rotation.x = Math.PI;
    flame.position.set(0, chassisBottomY - 0.85, 0);
    const flameInner = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 1.0, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfff0c0, transparent: true, opacity: 0,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
      })
    );
    flameInner.rotation.x = Math.PI;
    flameInner.position.set(0, chassisBottomY - 0.65, 0);
    return { flame, flameInner };
  }
  // The FLYER crate's lid lives outside the existing crate group so we
  // can hinge it independently. Same colour as the crate body so
  // visually it reads as the top face of crate 0 swinging open.
  function buildFlyerLid(accentColor) {
    const g = new THREE.Group();
    // Hinge pivot at the back-top edge of the crate. Lid extends from
    // hinge forward, sitting flush on the closed crate top.
    const labelTex = makeCrateLabelTexture('01 FLYER', accentColor);
    const lidMat = new THREE.MeshLambertMaterial({
      map: labelTex,
      emissive: new THREE.Color(0x000000),
      emissiveMap: labelTex,
      emissiveIntensity: 0
    });
    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(CRATE_SIZE, 0.05, CRATE_SIZE),
      lidMat
    );
    // Lid centred at local (0, -0.025, +CRATE_SIZE/2) so its back edge
    // sits at local Z=0 (the hinge axis) and forward edge at +CRATE_SIZE.
    // We position the pivot at the crate's back-top edge in world space.
    lid.position.set(0, -0.025, CRATE_SIZE / 2);
    g.add(lid);
    // Trim around the lid — matches the rest of the crate's industrial trim
    const trimMat = new THREE.MeshLambertMaterial({ color: 0x4a3a2a });
    for (const dx of [-1, 1]) {
      const t = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.06, CRATE_SIZE + 0.04),
        trimMat
      );
      t.position.set(dx * CRATE_SIZE / 2, 0, CRATE_SIZE / 2);
      g.add(t);
    }
    g.userData = { lid };
    return g;
  }

  // After assembly completes the FLYER crate is "broken down" — base
  // panel sitting at the original crate footprint, four wall panels
  // splayed flat outward in a + pattern, lid lying flat past the back
  // wall. Replaces the closed crate + hinged lid combo with a clean
  // "unpacked" silhouette on the ground.
  function buildFlyerCrateUnfolded(accentColor) {
    const g = new THREE.Group();
    const labelTex = makeCrateLabelTexture('01 FLYER', accentColor);
    const panelMat = new THREE.MeshLambertMaterial({
      map: labelTex,
      side: THREE.DoubleSide
    });
    const trimMat = new THREE.MeshLambertMaterial({ color: 0x4a3a2a });
    const PANEL_T = 0.04;
    const Y_OFF = PANEL_T / 2 + 0.005;
    const HALF = CRATE_SIZE / 2;
    // Base panel (the bottom of the crate, lying where it always was)
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(CRATE_SIZE, PANEL_T, CRATE_SIZE),
      panelMat
    );
    base.position.set(0, Y_OFF, 0);
    g.add(base);
    // Four side-wall panels splayed flat in the cardinal directions
    const wallDirs = [
      { dx:  1, dz:  0 },
      { dx: -1, dz:  0 },
      { dx:  0, dz:  1 },
      { dx:  0, dz: -1 },
    ];
    for (const wd of wallDirs) {
      const w = new THREE.Mesh(
        new THREE.BoxGeometry(CRATE_SIZE, PANEL_T, CRATE_SIZE),
        panelMat
      );
      w.position.set(wd.dx * CRATE_SIZE, Y_OFF, wd.dz * CRATE_SIZE);
      g.add(w);
      // Edge trim along the seam where the wall hinges from the base
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(
          wd.dx === 0 ? CRATE_SIZE : 0.06,
          0.02,
          wd.dz === 0 ? CRATE_SIZE : 0.06
        ),
        trimMat
      );
      trim.position.set(wd.dx * HALF, Y_OFF + PANEL_T / 2 + 0.001, wd.dz * HALF);
      g.add(trim);
    }
    // Lid panel — lying flat past the back wall (behind the crate, -Z)
    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(CRATE_SIZE, PANEL_T, CRATE_SIZE),
      panelMat
    );
    lid.position.set(0, Y_OFF, -CRATE_SIZE * 2);
    g.add(lid);
    return g;
  }

  // Crate drop pile — 3 columns × 2 rows, to the LEFT of the ramp foot
  // (ramp foot is at world ~(8, landY, 6.4); pile at x=4..6, z=6.5..7.5).
  // Order matches cycle index: cycle 0 drops crate 0 at the front-most
  // visible position (closest to the ramp), cycle 5 fills in back.
