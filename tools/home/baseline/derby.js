  // DEMOLITION DERBY '76 — a figure of 8 with no bridge. Five cars, spaced so they miss each other by a whisker at the crossing. The red
  // one takes the ramp and flies over the lot, and the stand goes up. One car did not miss, and smokes by the hay.
  function buildDerby() {
    const g = new THREE.Group(), Y = 0.705, D = 3.25, R = D * Math.SQRT1_2, L = R, ARC = R * Math.PI * 1.5, LEN = 4 * L + 2 * ARC, Q = Math.SQRT1_2, HW = 0.78, V = LEN / 9, Z0 = 0.55, hyp = Math.hypot;
    const C = { sand: 0xe09a5e, dirt: 0xa9653a, rut: 0x8f5230, hay: 0xe0b45c, red: 0xe24a2e, cream: 0xf6ead8, denim: 0x2c568a, gold: 0xf2c54b, teal: 0x3cc1c3, wood: 0x7a5236, dark: 0x2a1a10 };
    g.add(blockBase([[0.5, 0xd6924f], [0.4, 0xc8683a], [0.7, 0xe0a468], [0.4, 0xb4552f], [1.05, 0x8a4326]], false));
    const at = s => { s = ((s % LEN) + LEN) % LEN;                  // place and direction, s along the lap from the crossing
      if (s < L) return [Q * s, -Q * s, Q, -Q]; if (s < L + ARC) { const a = -Math.PI * 0.75 + (s - L) / R; return [D + R * Math.cos(a), R * Math.sin(a), -Math.sin(a), Math.cos(a)]; }
      if (s < 3 * L + ARC) { const t = s - LEN / 2; return [-Q * t, -Q * t, -Q, -Q]; } if (s < 3 * L + 2 * ARC) { const a = -Math.PI / 4 - (s - 3 * L - ARC) / R; return [-D + R * Math.cos(a), R * Math.sin(a), Math.sin(a), -Math.cos(a)]; }
      const t = s - LEN; return [Q * t, -Q * t, Q, -Q]; };
    const pts = []; for (let s = 0; s < LEN; s += 0.2) pts.push(at(s));
    const off = (x, z) => { let d = 9; for (const p of pts) d = Math.min(d, hyp(p[0] - x, p[1] + Z0 - z)); return d; };
    landTop(g, { nx: 54, nz: 54, h: (x, z) => smooth((off(x, z) - HW - 0.2) / 0.8) * (0.05 + rise(x, z, 5.4, 0.5, 6)), wall: 0xd6924f, colour: (h, x, z) => { const d = off(x, z); return d < 0.36 ? C.rut : d < HW ? C.dirt : C.sand; } });

    // hay outside, red and white tyres inside
    let n = 0; for (const side of [-1, 1]) for (let s = 0; s < LEN; s += 0.46) { const p = at(s), x = p[0] - p[3] * side * (HW + 0.2), z = p[1] + p[2] * side * (HW + 0.2) + Z0; if (off(x, z) < HW + 0.1 || Math.abs(x) > 6.5) continue; n++;
      if (hyp(Math.abs(x) - D, z - Z0) < R) g.add(cyl(0.12, 0.13, 0.14, 7, n % 2 ? C.cream : C.red, x, Y + 0.07, z)); else { const b = box(0.4, 0.2, 0.2, C.hay, x, Y + 0.12, z, 0.16); b.rotation.y = -Math.atan2(p[3], p[2]) + (n % 3 - 1) * 0.08; g.add(b); } }
    // the painted crossing and two ramps on its way in
    for (const c of [0, LEN / 2]) for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { const p = at(c + e * 0.95), k = (i - 2.5) * 0.24, b = box(0.09, 0.02, 0.17, i % 2 ? C.gold : C.dark, p[0] - p[3] * k, Y + 0.02, p[1] + p[2] * k + Z0, 0); b.rotation.y = -Math.atan2(p[3], p[2]); g.add(b); }
    const RA = 1.95, RB = 1.15, RH = 0.36;
    [[0, -1], [LEN / 2, 1]].forEach(([c, sd]) => { const o = grp(0, 0, 0), len = hyp(RA - RB, RH), p = at(c - (RA + RB) / 2), k = sd * 0.42; for (let i = 0; i < 5; i++) o.add(box(len * 0.68, 0.05, 0.13, i % 2 ? C.cream : C.red, -len * 0.16, 0, (i - 2) * 0.13, 0)); o.add(box(len * 0.32, 0.052, 0.65, C.denim, len * 0.34, 0, 0, 0)); for (const z of [-0.18, 0.18]) o.add(box(0.1, 0.02, 0.1, C.cream, len * 0.34, 0.035, z, 0));
      o.rotation.order = "YXZ"; o.rotation.set(0, -Math.atan2(p[3], p[2]), Math.atan2(RH, RA - RB)); o.position.set(p[0] - p[3] * k, Y + RH / 2, p[1] + p[2] * k + Z0); g.add(o); const q = at(c - RB - 0.06); g.add(cyl(0.03, 0.03, RH, 5, C.wood, q[0] - q[3] * k, Y + RH / 2, q[1] + q[2] * k + Z0)); });

    // the stand along the back, the big board, flags
    for (let t = 0; t < 4; t++) { g.add(box(7.6, 0.1, 0.4, t % 2 ? C.wood : 0x9a6834, 0, Y + 0.3 + t * 0.27, -4.3 - t * 0.42), box(7.6, 0.26, 0.05, [C.red, C.cream, C.denim, C.red][t], 0, Y + 0.17 + t * 0.27, -4.08 - t * 0.42)); }
    const board = sign("DEMOLITION DERBY '76", 6.0, 1.25, "#e24a2e", "#f6ead8"); board.position.set(0, Y + 3.0, -6.12); g.add(board, box(6.3, 1.5, 0.1, C.dark, 0, Y + 3.0, -6.2, 0)); for (const x of [-2.6, 2.6]) g.add(box(0.14, 2.4, 0.14, C.wood, x, Y + 1.2, -6.2));
    for (const x of [-4.2, 4.2]) g.add(cyl(0.05, 0.05, 2.7, 5, C.wood, x, Y + 1.35, -5.75)); bunting(g, -4.2, Y + 2.6, -5.75, 4.2, Y + 2.6, -5.75, 22, [C.red, C.cream, C.denim, C.gold], 0.4);
    g.add(cactus(-5.9, 5.4, 0.7, Y), cactus(5.7, -3.9, 0.85, Y), cactus(3.3, Z0 + 0.1, 0.55, Y), cactus(-5.8, -4.4, 0.6, Y)); for (const [x, z, r] of [[-3.3, Z0 - 0.2, 0.4], [-2.8, Z0 + 0.35, 0.24], [5.8, 5.6, 0.5], [1.2, 5.9, 0.3]]) g.add(blob(r, 0xb8553a, x, Y + r * 0.4, z));
    scatter(g, 18, 9, (x, z) => off(x, z) > HW + 0.5 && z > -3.6 ? Y + 0.05 : null, r => r < 0.5 ? pebble(0xb8553a, r) : tuft(0x8a9a4a, 1.1));

    // ---- cars, built facing +x with wheels on y = 0
    const car = (body, stripe, rocket) => { const o = new THREE.Group(); o.add(box(0.86, 0.17, 0.4, body, 0, 0.19, 0, 0.05), box(0.42, 0.15, 0.34, 0x2c3140, -0.07, 0.34, 0, 0.05), box(0.36, 0.03, 0.36, body, -0.07, 0.425, 0, 0), box(0.87, 0.012, 0.1, stripe, 0, 0.28, 0, 0)); for (const x of [-0.27, 0.28]) for (const z of [-0.2, 0.2]) { const w = cyl(0.115, 0.115, 0.09, 8, 0x1c1c20, x, 0.115, z); w.rotation.x = Math.PI / 2; o.add(w); }
      if (rocket) { const r = cyl(0.09, 0.09, 0.6, 8, C.cream, -0.08, 0.54, 0); r.rotation.z = Math.PI / 2; const c = fMesh(new THREE.ConeGeometry(0.09, 0.18, 8), C.red, 0); c.rotation.z = -Math.PI / 2; c.position.set(0.31, 0.54, 0); o.add(r, c); } else { const d = cyl(0.11, 0.11, 0.02, 10, C.cream, -0.07, 0.45, 0); o.add(d); } const f = fuse(o); f.rotation.order = "YXZ"; f.scale.setScalar(1.2); g.add(f); return f; };
    const cars = [car(C.red, C.cream), car(C.teal, C.cream), car(C.gold, C.red, true), car(0x7fc96a, C.cream), car(0x9a6fd0, C.cream)];
    const dead = new THREE.Group(); dead.add(box(0.8, 0.16, 0.42, 0x4a403c, 0, 0.17, 0, 0.3), box(0.36, 0.13, 0.36, 0x2a2624, -0.05, 0.31, 0, 0.3), box(0.2, 0.05, 0.3, 0x6b5a50, 0.42, 0.3, 0.05, 0.3)); dead.position.set(3.4, Y, 4.75); dead.rotation.set(0.08, 0.7, 0.1); dead.scale.setScalar(1.2); g.add(dead);

    const flame = fuse((() => { const o = new THREE.Group(), a = fMesh(new THREE.ConeGeometry(0.1, 0.7, 7), 0xff6a1f, 0.1), b = fMesh(new THREE.ConeGeometry(0.055, 0.4, 7), 0xffe08a, 0.1); for (const [m, l] of [[a, 0.7], [b, 0.4]]) { m.rotation.z = Math.PI / 2; m.position.x = -l / 2; o.add(m); } b.position.y = 0.05; return o; })()); flame.rotation.order = "YXZ"; g.add(flame);
    const dust = flock(fMesh(new THREE.IcosahedronGeometry(1, 0), 0xe6b684, 0.1).geometry, 30), smoke = flock(fMesh(new THREE.IcosahedronGeometry(1, 0), 0x4a403c, 0.15).geometry, 7); dust.mesh.userData.noShadow = smoke.mesh.userData.noShadow = true; g.add(dust.mesh, smoke.mesh);
    const cols = [C.denim, C.red, C.gold, C.teal, C.cream, 0xc85820], fans = []; for (let t = 0; t < 4; t++) for (let i = 0; i < 13; i++) if (hash2(i, t) > 0.16) fans.push([-3.55 + i * 0.59 + hash2(i, t + 9) * 0.12, Y + 0.35 + t * 0.27, -4.3 - t * 0.42, hash2(t, i)]);
    const crew = troupe(fans.map((f, i) => ({ shirt: cols[i % 6], trousers: 0x2a2a34, skin: [0xe0b890, 0xb98058, 0x8a5a3c][i % 3], hat: i % 4 ? null : cols[(i + 2) % 6], s: 0.8 }))); g.add(crew.mesh);

    const X0 = -RB, X1 = 2.05, H = 0.95, wrap = s => { s = ((s + LEN / 2) % LEN + LEN) % LEN - LEN / 2; return s; };      // the jump runs from the lip to X1 past the crossing
    return {
      group: g,
      animate(time) {
        let up = 0;
        cars.forEach((c, i) => {
          const s = time * V + i * LEN / 5 + 1.4, p = at(s), w = wrap(s), near = i ? 0 : smooth((w + 3.6) / 1.4) * (1 - smooth((w - 2.4) / 1.6)), lane = i ? 0.24 * Math.sin(i * 2.1 + s * 0.44) : -0.42 * near, k = at(s + 0.35);
          let y = 0, pitch = 0; if (!i) { if (w > -RA && w < X0) { y = RH * (w + RA) / (RA - RB); pitch = 0.4; } else if (w >= X0 && w < X1) { const u = (w - X0) / (X1 - X0); y = RH * (1 - u * u) + 4 * H * u * (1 - u); pitch = 0.45 - 0.85 * u; } up = smooth((w + 1.2) / 0.8) * (1 - smooth((w - 2.6) / 2.2)); }
          let bend = Math.atan2(k[3], k[2]) - Math.atan2(p[3], p[2]); bend = Math.atan2(Math.sin(bend), Math.cos(bend)); const drift = bend * 1.5;
          c.position.set(p[0] - p[3] * lane, Y + 0.01 + y + (y ? 0 : Math.abs(Math.sin(time * 17 + i)) * 0.012), p[1] + p[2] * lane + Z0); c.rotation.set(-bend * 0.35, -Math.atan2(p[3], p[2]) - drift, pitch);
          if (i === 2) { const b = smooth(Math.sin(s * 2 * Math.PI / LEN * 2 + 0.6) * 3 - 1); flame.position.copy(c.position); flame.position.y += 0.54; flame.rotation.copy(c.rotation); flame.translateX(-0.38); flame.scale.setScalar(Math.max(1e-3, b * (0.8 + 0.3 * Math.sin(time * 40)))); }
          for (let j = 0; j < 6; j++) { const a = fract(time * 1.6 + j / 6 + i * 0.13), q = at(s - 0.35 - a * 1.5), on = !(i === 0 && w - a * 1.5 > -RA && w - a * 1.5 < X1); dust.set(i * 6 + j, q[0] - q[3] * lane, Y + 0.08 + a * 0.22, q[1] + q[2] * lane + Z0, a * 3, j, 0, on ? 0.13 * Math.sin(Math.PI * Math.min(1, a * 1.15)) : 0); }
        });
        dust.done(); for (let k = 0; k < 7; k++) { const a = fract(time * 0.28 + k / 7); smoke.set(k, 3.4 + a * 0.5 + 0.1 * Math.sin(k * 3), Y + 0.4 + a * 1.9, 4.75 - a * 0.2, a * 2, k, 0, 0.26 * Math.sin(Math.PI * Math.min(1, a * 1.1)) * (0.6 + a)); } smoke.done();
        for (let i = 0; i < fans.length; i++) { const f = fans[i], e = up * (0.6 + 0.4 * f[3]); crew.set(i, f[0], f[1] + Math.max(0, Math.sin(time * 9 + f[3] * 6)) * 0.12 * e + Math.max(0, Math.sin(time * 2.2 + f[3] * 9)) * 0.015, f[2], 0, 0, 0, e * 2.8); } crew.done();
      }
    };
  }
