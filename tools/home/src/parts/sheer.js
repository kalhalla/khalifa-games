  // SKINNY RIDGE BMX — a banded butte with a cave at the top and another at the bottom. A 12-second loop: a rider bursts out of the top
  // cave, goes off the white lip, flips, lands on the dirt ramp and rides round into the lower cave. A second follows half a loop behind.
  function buildSheer() {
    const g = new THREE.Group(), L = 12, Y = 0.705, TOP = 5.75, ZR = -2.7, LIP = -0.35;
    const rnd = k => fract(Math.sin(k * 91.7 + 2.9) * 43758.5453), hyp = Math.hypot;
    const C = { red: 0xb8623f, rust: 0x9c4d32, deep: 0x7e3d29, pale: 0xe8c39a, sand: 0xdca06a, trail: 0xeab883, dark: 0x1c0d09, white: 0xfaf6ee, wood: 0x8a6248, sage: 0x7f8f5a, steel: 0x3a3f4c };
    g.add(blockBase([[0.5, C.red], [0.35, C.pale], [0.8, C.rust], [0.35, 0xc87a50], [1.05, C.deep]], false));

    // ---- the ground: a trail worn from the foot of the ramp round to the lower cave, and the ramp itself
    const way = new THREE.CatmullRomCurve3([[2.7, ZR], [3.9, ZR], [5.0, -2.45], [5.75, -1.1], [5.5, 0.9], [4.0, 2.5], [1.6, 3.0], [-1.0, 2.75], [-2.85, 1.9], [-3.3, 0.6], [-3.3, -1.1]].map(p => new THREE.Vector3(p[0], 0, p[1])), false, "centripetal");
    const marks = way.getSpacedPoints(60);
    const off = (x, z) => { let d = 9; for (const m of marks) d = Math.min(d, hyp(m.x - x, m.z - z)); return d; };
    const ramp = (x, z) => { const across = 1 - smooth((Math.abs(z - ZR) - 0.7) / 1.25), u = (x - 1.35) / 0.75, v = (x - 2.1) / 3.1; return across * 2.75 * (u < 1 ? smooth(u) : Math.pow(Math.max(0, 1 - v), 1.35)); };
    const ground = (x, z) => ramp(x, z) + smooth((off(x, z) - 0.6) / 0.9) * (rise(x, z, 3.6, 0.55, 4) + 0.1 * noise2(x * 1.3, z * 1.3));
    landTop(g, { nx: 52, nz: 52, h: ground, wall: C.red, colour: (h, x, z) => { const d = off(x, z); return d < 0.62 ? C.trail : ramp(x, z) > 0.25 ? C.rust : d < 1.0 ? C.sand : noise2(x * 0.9, z * 0.9) > 0.62 ? C.rust : 0xc87450; } });

    // ---- the butte: slabs of rock, each a little smaller or larger than the one below, the hard pale ones standing proud
    const slabs = [[0.95, C.deep, 1.1], [0.7, C.red, 1.03], [0.22, C.pale, 1.07], [0.9, C.rust, 0.98], [0.65, 0xc87a50, 0.96], [0.2, C.pale, 1.0], [0.85, C.red, 0.93], [0.62, C.rust, 0.95]];
    const wob = (geo, seed, amt) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + amt * (0.6 * Math.sin(a * 3 + seed) + 0.55 * Math.sin(a * 5 + seed * 2.3) + 0.4 * Math.sin(a * 8 + seed * 4.1)); p.setX(i, x * k); p.setZ(i, z * k); } return geo; };
    const butte = (x, z, rx, rz, y1, seed) => { let y = Y - 0.05; for (const [h, c, k] of slabs) { if (y > y1 - 0.05) break; const hh = Math.min(h, y1 - y), geo = jitter(wob(new THREE.CylinderGeometry(k * 0.975, k, 1, 26), seed, 0.085), 0.07, 0); geo.scale(rx, hh, rz); const m = fMesh(geo, c, 0.13); m.position.set(x, y + hh / 2, z); g.add(m); y += hh; } };
    butte(-3.55, -3.35, 2.95, 2.75, TOP, 0.2);
    butte(-5.2, -4.6, 1.25, 1.4, TOP + 0.9, 1.1);
    butte(3.6, -5.6, 0.75, 0.7, 3.2, 0.5); butte(5.5, -5.3, 0.95, 0.9, 4.4, 2.0);
    const cap = fMesh(wob(new THREE.CylinderGeometry(0.9, 0.92, 0.06, 26), 0.2, 0.085).scale(2.95, 1, 2.75), C.sand, 0.12), run = box(4.6, 0.05, 1.0, C.trail, -3.0, TOP + 0.05, ZR); cap.position.set(-3.55, TOP + 0.02, -3.35); cap.userData.flat = run.userData.flat = true; g.add(cap, run, blob(0.42, C.red, -2.3, TOP + 0.2, -4.7), blob(0.28, C.rust, -3.0, TOP + 0.14, -1.55), cactus(-3.3, -4.6, 0.55, TOP)); g.add(tuft(C.sage, 1.5).translateX(-2.0).translateY(TOP + 0.05).translateZ(-1.7));
    // the prow the riders leave from, propped on timber, with the white lip at its end
    { const m = box(2.2, 0.2, 1.3, C.trail, LIP - 1.1, TOP - 0.02, ZR), w = box(0.62, 0.09, 1.34, C.white, LIP - 0.3, TOP + 0.11, ZR, 0.02); m.userData.flat = w.userData.flat = true; g.add(m, w, box(2.0, 0.34, 1.05, C.rust, LIP - 1.25, TOP - 0.28, ZR));
      for (const s of [-1, 1]) { const p = box(0.12, 1.9, 0.12, C.wood, LIP - 0.75, TOP - 0.95, ZR + s * 0.45); p.rotation.z = -0.62; g.add(p); } }
    // the two caves: a black mouth in a ring of boulders
    const cave = (x, y, z, ry, s) => { const o = grp(x, y, z, ry); o.add(box(1.25 * s, 1.35 * s, 0.7 * s, C.dark, 0, 0.62 * s, 0, 0)); s *= 1.12; for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8; o.add(blob((0.36 + rnd(k + x) * 0.12) * s, k % 3 ? C.rust : C.red, Math.cos(a) * 0.86 * s, 0.1 + Math.sin(a) * 1.36 * s, 0.12 * s, 0.2, 0.4)); } g.add(o); };
    cave(-3.3, Y, -0.35, 0, 1.4); cave(-5.2, TOP, ZR - 0.05, Math.PI / 2, 1.35);

    // ---- dressing: posts along the trail, boulders, sage, a cactus, a line of flags by the landing
    for (let k = 9; k < 56; k += 4) { const a = marks[k], b = marks[k + 1], dx = b.x - a.x, dz = b.z - a.z, l = hyp(dx, dz), s = k % 8 === 1 ? 1 : -1, x = a.x - dz / l * 0.78 * s, z = a.z + dx / l * 0.78 * s; if (Math.abs(x) < 6.6 && z > -2.2) g.add(box(0.09, 0.62, 0.09, C.white, x, Y + ground(x, z) + 0.26, z, 0.05)); }
    scatter(g, 26, 3, (x, z) => off(x, z) > 1.05 && ramp(x, z) < 0.05 && !(x < -0.4 && z < 0.4) ? Y + ground(x, z) : null, r => r < 0.55 ? pebble(r < 0.3 ? C.rust : C.pale, r * 1.8) : tuft(C.sage, 1.3));
    for (const [x, z, r] of [[1.2, -4.9, 0.7], [2.1, -5.6, 0.5], [-6.0, 1.3, 0.55], [-5.4, 2.0, 0.34], [1.0, 0.3, 0.42], [6.2, 3.9, 0.45]]) g.add(blob(r, r > 0.5 ? C.red : C.rust, x, Y + r * 0.45, z, 0.2, 0.4));
    g.add(cactus(-5.6, 4.6, 0.75, Y), cactus(2.9, 0.5, 0.6, Y), cactus(5.9, 5.5, 0.5, Y));
    for (const x of [1.0, 3.4]) g.add(cyl(0.035, 0.035, 1.5, 5, C.white, x, Y + 0.75, 5.2)); bunting(g, 1.0, Y + 1.45, 5.2, 3.4, Y + 1.45, 5.2, 9, [0xff7903, C.white, 0x2458d8], 0.22);

    // ---- riders: bike and body in one piece, built facing +z, wheels on y = 0
    const rider = (shirt, bike) => {
      const o = new THREE.Group(), rod = (ax, ay, az, bx, by, bz, w, c) => { const d = new THREE.Vector3(bx - ax, by - ay, bz - az), m = box(w, d.length(), w, c, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, 0.05); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); o.add(m); };
      for (const z of [-0.36, 0.36]) { const w = fMesh(new THREE.TorusGeometry(0.2, 0.062, 5, 11), 0x17171b, 0.1); w.rotation.y = Math.PI / 2; w.position.set(0, 0.26, z); o.add(w, box(0.09, 0.07, 0.07, 0xb8bcc6, 0, 0.26, z)); }
      rod(0, 0.26, -0.36, 0, 0.52, -0.12, 0.06, bike); rod(0, 0.26, -0.36, 0, 0.27, -0.02, 0.06, bike); rod(0, 0.27, -0.02, 0, 0.56, 0.22, 0.07, bike); rod(0, 0.52, -0.12, 0, 0.56, 0.22, 0.06, bike); rod(0, 0.26, 0.36, 0, 0.8, 0.2, 0.07, bike); rod(-0.26, 0.82, 0.17, 0.26, 0.82, 0.17, 0.05, C.steel); o.add(box(0.12, 0.05, 0.24, 0x17171b, 0, 0.58, -0.16));
      for (const s of [-1, 1]) { rod(s * 0.1, 0.72, -0.22, s * 0.14, 0.62, 0.1, 0.12, C.steel); rod(s * 0.14, 0.62, 0.1, s * 0.11, 0.26, s * 0.1, 0.1, C.steel); rod(s * 0.17, 1.05, 0.0, s * 0.26, 0.9, 0.02, 0.09, shirt); rod(s * 0.26, 0.9, 0.02, s * 0.23, 0.84, 0.18, 0.08, 0x17171b); }
      rod(0, 0.7, -0.22, 0, 1.12, 0.02, 0.26, shirt); o.add(blob(0.17, C.white, 0, 1.3, 0.1, 0.05, 0.08), box(0.2, 0.04, 0.12, 0x2c3140, 0, 1.38, 0.22), box(0.2, 0.1, 0.06, 0x17171b, 0, 1.28, 0.24));
      return fuse(o);
    };
    const riders = [rider(0x2458d8, 0xe2542a), rider(0xf2b32c, 0x2fa39a)]; riders.forEach(r => { r.rotation.order = "YXZ"; g.add(r); });

    // ---- people, dust, birds
    const fans = [[1.0, 4.3, 0xff7903, 0xfaf6ee], [1.75, 4.55, 0x5cc6bd, null], [2.55, 4.4, 0xd8433b, 0x2458d8], [3.3, 4.6, 0xfaf6ee, null], [-1.2, 0.95, 0x7d4f8f, 0xffcf3a]], crew = troupe(fans.map(f => ({ shirt: f[2], hat: f[3], s: 1.15 }))); g.add(crew.mesh);
    const dust = flock(new THREE.IcosahedronGeometry(1, 0), 28, new THREE.MeshLambertMaterial({ color: 0xf0cfa4, flatShading: true })); dust.mesh.userData.noShadow = true;
    const birds = flock(fMesh(new THREE.ConeGeometry(0.08, 0.85, 3).rotateZ(Math.PI / 2), 0x2a1a18, 0.1).geometry, 3); g.add(dust.mesh, birds.mesh);

    const T1 = 1.7, T2 = 3.35, T3 = 9.3, x0 = -5.25, X1 = 3.0, seg = (t, a, b) => smooth((t - a) / (b - a)), P = new THREE.Vector3(), Q = new THREE.Vector3();
    const y0 = TOP + 0.16, yl = Y + ground(X1, ZR), SL = Math.atan2(ground(X1 - 0.3, ZR) - ground(X1 + 0.3, ZR), 0.6), span = way.getLength(), U0 = (X1 - 2.7) / span;
    const along = t => { const s = (t - T2) / (T3 - T2); return U0 + (1 - U0) * (s * 1.42 - 0.42 * s * s); };        // quick off the ramp, easing up by the cave
    const pose = (r, t, flip) => {
      let k = 1, squash = 0;
      if (t < T1) { const u = t / T1; P.set(x0 + (LIP - x0) * (0.45 * u + 0.55 * u * u), TOP + 0.06 + 0.1 * seg(u, 0.88, 1), ZR); r.rotation.set(-0.16 * seg(u, 0.86, 1), Math.PI / 2, 0); squash = seg(u, 0.55, 0.85) * (1 - seg(u, 0.92, 1)) * 0.14; }
      else if (t < T2) { const u = (t - T1) / (T2 - T1), H = 1.55; P.set(LIP + (X1 - LIP) * u, y0 + (yl - y0) * u * u + H * 1.35 * u * (1 - u), ZR); const f = seg(u, 0.1, 0.9); r.rotation.set(flip ? -0.16 - f * (Math.PI * 2 - SL - 0.16) : -0.16 - 0.35 * Math.sin(u * Math.PI) + f * (SL + 0.16), Math.PI / 2, 0); }
      else if (t < T3) { const u = along(t); way.getPointAt(Math.min(1, u), P); way.getPointAt(Math.min(1, u + 0.012), Q); if (u > 0.98) Q.set(P.x, 0, P.z - 0.1); const a = Math.atan2(Q.x - P.x, Q.z - P.z), hp = ground(P.x, P.z), hq = ground(Q.x, Q.z), l = Math.max(0.05, hyp(Q.x - P.x, Q.z - P.z));
        way.getPointAt(Math.min(1, u + 0.05), Q); let turn = Math.atan2(Q.x - P.x, Q.z - P.z) - a; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); if (u > 0.94) turn = 0;
        P.y = Y + hp + 0.02; r.rotation.set(Math.max(-0.7, Math.min(0.9, Math.atan2(hp - hq, l))), a, -Math.max(-0.5, Math.min(0.5, turn * 1.1))); const s = t - T2; squash = Math.exp(-s * 4.5) * Math.cos(s * 9) * 0.3; }
      else { P.set(-3.3, Y, -1.1); k = 1e-3; }
      r.position.copy(P); k *= 1.45; r.scale.set(k * (1 + squash * 0.4), k * (1 - squash), k * (1 + squash * 0.2));
    };
    return {
      group: g,
      animate(time) {
        const t = ((time + 2.6) % L + L) % L, times = [t, (t + L / 2) % L];                 // held still, the first rider is in the air
        pose(riders[0], times[0], true); pose(riders[1], times[1], false);
        for (let r = 0; r < 2; r++) {
          const s = (times[r] - T2) / 1.1;                                                  // the landing throws up a ring of dust
          for (let k = 0; k < 8; k++) { const a = k * 0.785 + r, q = 0.25 + 1.0 * smooth(s), x = X1 + 0.3 + Math.cos(a) * q, z = ZR + Math.sin(a) * q * 0.8; dust.set(r * 14 + k, x, Y + ground(x, z) + 0.12 + 0.5 * Math.max(0, s) * (0.6 + rnd(k) * 0.6), z, a, a, 0, s > 0 && s < 1 ? (0.2 + 0.1 * rnd(k + 3)) * Math.sin(Math.PI * Math.sqrt(s)) : 0); }
          for (let k = 0; k < 6; k++) { const age = fract(time * 1.5 + k / 6) , at = times[r] - age * 0.7, on = at > T2 + 0.5 && at < T3 - 0.5; if (on) way.getPointAt(Math.min(1, along(at)), P); dust.set(r * 14 + 8 + k, P.x + (rnd(k) - 0.5) * 0.2, Y + ground(P.x, P.z) + 0.1 + age * 0.35, P.z, k, age * 2, 0, on ? 0.05 + 0.11 * Math.sin(age * Math.PI) : 0); }
        } dust.done();
        const cheer = Math.max(...times.map(q => seg(q, T2 - 0.5, T2) * (1 - seg(q, T2 + 1.5, T2 + 2.2))));
        for (let i = 0; i < 5; i++) { const c = cheer * (0.75 + 0.25 * Math.sin(time * 9 + i * 1.7)), z = fans[i][1], x = fans[i][0]; crew.set(i, x, Y + ground(x, z) + Math.abs(Math.sin(time * 6 + i)) * cheer * 0.16, z, Math.atan2(2.4 - x, ZR - z), 0, 0, c * 2.8); } crew.done();
        for (let k = 0; k < 3; k++) { const a = -time * (0.25 + k * 0.03) + k * 2.2, q = 2.2 + k * 0.8; birds.set(k, Math.cos(a) * q - 1.5, 8.5 + k * 0.5, Math.sin(a) * q - 3, 0, -a, Math.sin(time * 1.3 + k * 2) * 0.25, 1); } birds.done();
      }
    };
  }
