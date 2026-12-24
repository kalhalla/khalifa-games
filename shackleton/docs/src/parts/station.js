  // ============================================================
  // ENTRY RAMP — a single hand-placed hull plate that fell from the
  // breach during impact. Half-buried in the regolith at the ground
  // end, rising up toward the lower edge of the south-face hole at
  // the breach end. Sole job: tell the player "this is the way in."
  // No collider — visual cue only. Small transverse twist so it
  // reads as fallen wreckage rather than engineered ramp.
  // ============================================================
  {
    const rampMat = new THREE.MeshPhongMaterial({
      shininess: 0,
      color: 0xb8b8c0,
      flatShading: true
    });
    const ramp = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.06, 2.7 * WRECK_SCALE),   // length spans the scaled gap
      rampMat
    );
    // Anchor points (world space), offsets scaled with the wreck so
    // the plate still runs from regolith to the breach hole's lower
    // edge. Ground end buried 10cm so it pokes up.
    const groundEnd = new THREE.Vector3(wreckX(4), -CRATER_DEPTH - 0.1, wreckZ(4.6));
    const breachEnd = new THREE.Vector3(wreckX(4), wreckY(1.5), wreckZ(2.4));
    ramp.position.copy(groundEnd).add(breachEnd).multiplyScalar(0.5);
    // lookAt orients the box so its local -Z axis points at the
    // target. Box length is along Z, so this aligns the long axis
    // with the line groundEnd → breachEnd correctly. Box's local Y
    // (thin axis) ends up roughly vertical — what we want for a flat
    // plate.
    ramp.lookAt(breachEnd);
    ramp.rotateZ(0.10);   // slight transverse twist — fallen, not placed
    ramp.castShadow = true;
    ramp.receiveShadow = true;
    if (/[?&]oldwreck\b/.test(location.search)) scene.add(ramp);   // v0.18.1: led to a side hole that is now sealed
  }

  // v0.23.4: the hull is solid from outside. The interior is its own level
  // now (airlock), so nothing walks inside this hull any more. Measured
  // with rays at chest height: half-width 4.37 m about z = STARSHIP_Z from
  // the tail dome (x 6.6) to x 36, then the nose narrows to a tip at 44.6.
  // Box half-widths exclude the player's radius (boxResolvePlayer adds it).
  // Off while the airlock walks him in or out through the hatch.
  const hullColliders = [
    [6.6, 37.0, 4.35], [37.0, 39.0, 4.15], [39.0, 41.0, 3.75], [41.0, 42.5, 3.1], [42.5, 43.7, 2.3], [43.7, 44.6, 1.3],
  ].map(([x0, x1, hz]) => addBoxCollider({ x: (x0 + x1) / 2, z: STARSHIP_Z, hx: (x1 - x0) / 2, hz,
      y0: -CRATER_DEPTH - 1, y1: -CRATER_DEPTH + 6.5, walkable: false, tag: 'hull' }));
  // Wreck end colliders — REMOVED (v0.4.6). The two legacy cylinders
  // (at wreckX(1) and wreckX(13), r 2.4) predate the real hull
  // collision system. The tail one sat squarely in the middle of the
  // engine-bay room and blocked the player invisibly during the
  // Scene-4 brace recovery. The wall crossing-lines + end planes in
  // updatePlayer now own all hull collision.

  // ============================================================
  // OXYGEN REFILL PANEL — emergency suit-charging station, attached
  // to the player-facing south side of the wreck. Visible from the
  // spawn point. The panel is a small standalone unit with a status
  // light: amber when oxygen is low, green when actively refilling,
  // dim when idle/full.
  //
  // The interaction is button-based: walk close, prompt appears,
  // press [E] to connect, drain pauses + refill begins, walk away
  // to disconnect. Replaces the previous "auto-fill while near".
  // ============================================================
  const REFILL_PANEL_POS = new THREE.Vector3(
    wreckX(-2),                           // slightly toward engine end, tracks wreck scale
    -CRATER_DEPTH,                        // sits on the crater floor
    wreckZ(2.6)                           // just south of the wreck's flank
  );
  const refillPanel = (function buildRefillPanel() {
    const g = new THREE.Group();
    // v0.26.0: a skid with two strapped bottles and a control pillar, built
    // as one batch. Fixed by other code: statusLight, the pillar's front face
    // at z 0.175 (the live gauge sits on it), the manifold at (0, 1.30, -0.55)
    // and the right bottle's valve neck (hose ends).
    const b = AK.batch(), d = AK.decals(), G = 0x8fb0a2;   // pale medical-gas green
    b.add(ext_rb(1.12, 0.07, 0.1, 0.015), EXT.dark, 'metal', [0, 0.05, -0.33]); b.add(ext_rb(1.12, 0.07, 0.1, 0.015), EXT.dark, 'metal', [0, 0.05, -0.77]);
    for (const x of [-0.5, 0, 0.5]) b.add(ext_rb(0.09, 0.06, 0.52, 0.012), EXT.mid, 'metal', [x, 0.08, -0.55]);
    for (const x of [-0.52, 0.52]) b.add(ext_rb(0.045, 1.28, 0.05, 0.01), EXT.mid, 'metal', [x, 0.68, -0.79]);     // rear posts of the rack
    b.add(ext_rb(1.08, 0.05, 0.05, 0.01), EXT.mid, 'metal', [0, 1.3, -0.8]); b.add(ext_rb(1.08, 0.05, 0.05, 0.01), EXT.mid, 'metal', [0, 0.7, -0.8]);
    for (const [x, h, n] of [[-0.30, 1.55, '1'], [0.30, 1.35, '2']]) {
      b.add(AK.lathe([[0, 0.1], [0.2, 0.1], [0.25, 0.15], [0.25, h - 0.02], [0.245, h + 0.05], [0.2, h + 0.15], [0.12, h + 0.22], [0.075, h + 0.24], [0.075, h + 0.28]], 14), G, 'metal', [x, 0, -0.55]);
      b.add(AK.lathe([[0.252, h - 0.16], [0.256, h - 0.15], [0.256, h - 0.05], [0.252, h - 0.04]], 14), EXT.white, 'paint', [x, 0, -0.55]);
      b.add(AK.lathe([[0.2, 0.1], [0.258, 0.1], [0.258, 0.2], [0.25, 0.21]], 14), EXT.dark, 'paint', [x, 0, -0.55]);     // rubber boot
      for (const y of [0.5, 0.98]) {                                                                                        // straps with ratchets
        b.add(AK.lathe([[0.251, y - 0.035], [0.264, y - 0.03], [0.264, y + 0.03], [0.251, y + 0.035]], 14), EXT.orange, 'cloth', [x, 0, -0.55]);
        b.add(ext_rb(0.09, 0.09, 0.04, 0.012), EXT.grey, 'metal', [x * 0.55, y, -0.325], [0, x > 0 ? -0.5 : 0.5, 0]);
      }
      b.add(AK.cap(0.05, 0.06, 0.13, 8), EXT.grey, 'metal', [x, h + 0.29, -0.55]);                                          // valve
      b.add(new THREE.CylinderGeometry(0.028, 0.028, 0.12, 6), EXT.grey, 'metal', [x, h + 0.29, -0.49], [Math.PI / 2, 0, 0]);
      b.add(new THREE.TorusGeometry(0.105, 0.019, 4, 12), EXT.red, 'paint', [x, h + 0.37, -0.55], [Math.PI / 2, 0, 0]);     // handwheel
      for (let s = 0; s < 3; s++) b.add(ext_rb(0.2, 0.016, 0.022, 0.004), EXT.red, 'paint', [x, h + 0.37, -0.55], [0, s * Math.PI / 3, 0]);
      b.add(AK.cap(0.025, 0.025, 0.03, 6), EXT.grey, 'metal', [x, h + 0.38, -0.55]);
      ext_pipe(b, [[x, h + 0.28, -0.55], [x * 0.6, h + 0.27, -0.5], [x * 0.25, 1.38, -0.53], [0, 1.30, -0.55]], 0.02, EXT.copper, 'metal', 10);
      d.add(AK.stencil('O2', { h: 0.2 }), [x, 0.75, -0.55 + 0.262]); d.add(AK.stencil(n, { h: 0.1 }), [x + (x > 0 ? 0.1 : -0.1), h - 0.1, -0.55 + 0.243], [0, x > 0 ? 0.42 : -0.42, 0]);
      d.add(AK.stencil('O2', { h: 0.2 }), [x, 0.75, -0.55 - 0.262], [0, Math.PI, 0]);
    }
    b.add(AK.cap(0.055, 0.055, 0.16, 8), EXT.grey, 'metal', [0, 1.30, -0.55], [0, 0, Math.PI / 2]);                        // manifold block
    ext_pipe(b, [[0, 1.30, -0.55], [0, 1.44, -0.34], [0, 1.3, -0.14], [0, 1.02, -0.08]], 0.032, EXT.dark, 'cloth', 10, 6);   // feed hose
    // control pillar
    b.add(ext_rb(0.62, 0.09, 0.44, 0.02), EXT.dark, 'metal', [0, 0.05, 0]);
    b.add(ext_rb(0.55, 0.96, 0.32, 0.035), EXT.white, 'paint', [0, 0.56, 0]);
    b.add(ext_rb(0.6, 0.09, 0.42, 0.025), EXT.orange, 'paint', [0, 1.05, 0.02], [0.12, 0, 0]);                             // hood
    b.add(ext_rb(0.45, 0.6, 0.04, 0.012), EXT.dark, 'paint', [0, 0.69, 0.155]);                                            // face plate, front at 0.175
    b.add(ext_rb(0.5, 0.17, 0.05, 0.012), EXT.orange, 'paint', [0, 0.24, 0.15]);
    for (const [x, y, c] of [[-0.145, 0.86, EXT.amber], [0.145, 0.86, AK.C.cyan]]) {                                        // two dials
      b.add(AK.lathe([[0.058, 0], [0.062, 0.02], [0.05, 0.024], [0.046, 0.01]], 14), EXT.grey, 'metal', [x, y, 0.172], [Math.PI / 2, 0, 0]);
      b.add(new THREE.CircleGeometry(0.047, 14), EXT.white, 'paint', [x, y, 0.183]); b.add(ext_rb(0.007, 0.05, 0.006, 0.001), EXT.red, 'paint', [x + 0.01, y + 0.01, 0.188], [0, 0, c === EXT.amber ? 0.8 : -0.7]);
    }
    for (let i = 0; i < 6; i++) b.add(ext_rb(0.036, 0.03, 0.016, 0.005), i === 5 ? EXT.red : EXT.grey, 'paint', [0.115 + (i % 2) * 0.055, 0.54 + (i >> 1) * 0.055, 0.181]);
    b.add(AK.cap(0.045, 0.05, 0.05, 10), EXT.amber, 'paint', [-0.145, 0.58, 0.19], [Math.PI / 2, 0, 0]); b.add(ext_rb(0.018, 0.085, 0.022, 0.005), EXT.dark, 'paint', [-0.145, 0.58, 0.222], [0, 0, 0.6]);
    // suit hose coiled on its hook, on the shaded side
    for (let i = 0; i < 3; i++) b.add(new THREE.TorusGeometry(0.15 - i * 0.008, 0.02, 4, 14), EXT.orange, 'cloth', [0.3 + i * 0.03, 0.62 - i * 0.012, 0], [0, Math.PI / 2, 0]);
    b.add(ext_rb(0.1, 0.03, 0.06, 0.008), EXT.grey, 'metal', [0.32, 0.77, 0]);
    for (let i = 0; i < 4; i++) b.add(ext_rb(0.012, 0.018, 0.22, 0.004), EXT.dark, 'paint', [-0.279, 0.45 + i * 0.05, 0]);   // louvres
    for (const x of [-0.24, 0.24]) for (const y of [0.42, 0.96]) ext_bolt(b, [x * 0.86, y, 0.175], [Math.PI / 2, 0, 0], 0.013, EXT.grey);
    // status light: a lamp in a guarded bezel
    b.add(AK.cap(0.085, 0.1, 0.05, 12), EXT.dark, 'metal', [0, 1.115, 0.1]);
    for (const r of [0, Math.PI / 2]) b.add(new THREE.TorusGeometry(0.098, 0.008, 4, 10, Math.PI), EXT.grey, 'metal', [0, 1.14, 0.1], [0, r, 0]);
    d.add(AK.stencil('OXYGEN', { h: 0.12, color: '#d8d2c4' }), [0, 0.245, 0.178]);
    d.add(AK.stencil('KHAL', { h: 0.09 }), [0, 0.8, -0.163], [0, Math.PI, 0]);
    b.build(g); d.build(g);
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 10), new THREE.MeshBasicMaterial({ color: 0xe2c060 }));
    light.position.set(0, 1.16, 0.1); g.add(light);
    g.userData.statusLight = light;
    return g;
  })();
  refillPanel.position.copy(REFILL_PANEL_POS);
  // Drop to ground at panel position so it sits on the local terrain
  // rather than floating if the floor isn't perfectly flat there.
  refillPanel.position.y = shackletonScene.getGroundY(REFILL_PANEL_POS.x, REFILL_PANEL_POS.z);
  scene.add(refillPanel);
  // Small collider so the player walks UP to the panel rather than
  // through it.
  addCollider(REFILL_PANEL_POS.x, REFILL_PANEL_POS.z, 0.45, refillPanel.position.y + 1.2);
  // v0.23.4: the two O₂ bottles beside the panel (1.9 m tall) and the three
  // supply crates in front of them (0.8 m, you can jump on to them).
  addBoxCollider({ x: REFILL_PANEL_POS.x, z: REFILL_PANEL_POS.z - 0.55, hx: 0.56, hz: 0.27,
    y0: -CRATER_DEPTH - 0.5, y1: -CRATER_DEPTH + 1.95, walkable: false, tag: 'o2tanks' });
  addBoxCollider({ x: REFILL_PANEL_POS.x + 1.0, z: REFILL_PANEL_POS.z + 3.3, hx: 1.2, hz: 0.4,
    y0: -CRATER_DEPTH - 0.5, y1: -CRATER_DEPTH + 0.8, walkable: true, tag: 'stationCrates' });
  // v0.26.0: those three crates were hidden with the old landing sequence but
  // their collider stayed, so he bumped into (and stood on) nothing. Here they
  // are again, as one batch: x 4, 5, 6 at z 6.5, inside the box above.
  {
    const g = new THREE.Group(), b = AK.batch(), d = AK.decals();
    [[3.98, 0.03, EXT.orange, '02 SOLAR'], [5.0, -0.04, AK.C.blue, '03 BATT'], [6.02, 0.02, EXT.red, '04 O2']].forEach(([x, ry, col, label]) =>
      ext_crateInto(b, d, [x, shackletonScene.getGroundY(x, 6.5) + CRATE_SIZE / 2 - 0.02, 6.5], ry, col, label));
    b.build(g, { receive: false }); d.build(g); g.name = 'ext_supplies'; scene.add(g);
  }

