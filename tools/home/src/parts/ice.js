  // FREYA (Ice Princess until 18 Dec 2026) — a frozen lake ringed by snow banks and frosted trees; a skater in red cuts a figure of eight into the ice
  function buildIce() {
    const g = blockBase([[0.3, 0xf2f6fb], [0.75, 0x9fe0ea], [0.9, 0x55b4d6], [1.1, 0x3590c0]], false);
    const lakeR = a => 4.4 * (1 + 0.13 * Math.sin(2 * a + 1) + 0.09 * Math.sin(3 * a + 2.2));
    const bankH = (x, z) => { const d = Math.hypot(x, z), r = lakeR(Math.atan2(z, x)); return d < r ? 0 : 0.06 + Math.min(1.0, (d - r) * 0.45) * (0.45 + 0.9 * noise2(x * 0.8 + 3, z * 0.8 + 7)); };
    landTop(g, { nx: 40, nz: 40, h: bankH, wall: 0xf2f6fb,
      colour: (hh, x, z) => hh > 0.02 ? 0xf4f8fc : Math.hypot(x, z) < 1.9 ? 0x0c3f54 : Math.hypot(x, z) < 3.2 ? 0x14586e : 0x2a8798 });
    const ICE = 0.712;
    // cracks: pale lines across the lake
    const crack = (x1, z1, x2, z2, w = 0.035) => { const m = box(Math.hypot(x2 - x1, z2 - z1), 0.012, w, 0xcfeef2, (x1 + x2) / 2, ICE, (z1 + z2) / 2, 0.03); m.rotation.y = -Math.atan2(z2 - z1, x2 - x1); m.userData.flat = true; g.add(m); };
    [[-3.4, -1.2, -0.6, 0.3], [-0.6, 0.3, 1.2, 0.1], [1.2, 0.1, 3.5, 1.4], [-0.6, 0.3, -1.1, 2.8], [1.2, 0.1, 1.9, -2.9], [-2.6, 2.2, -1.1, 2.8], [1.9, -2.9, 3.2, -2.4], [-2.2, -2.7, -1.5, -0.8], [0.2, 2.0, 2.4, 2.9]].forEach(q => crack(...q));
    [[-1.8, -0.1, -2.5, 1.1], [0.4, -1.4, 1.5, -1.0], [2.2, 0.7, 2.6, 2.0], [-0.2, 1.4, 0.2, 2.0]].forEach(q => crack(...q, 0.02));
    // snow lying on the ice
    for (const [sx, sz, r, e, ry] of [[-2.6, -1.9, 0.75, 1.9, 0.4], [2.7, 2.0, 0.6, 2.1, 0.5], [0.3, 3.1, 0.5, 1.8, 0.2], [2.9, -1.2, 0.45, 1.7, 0.6]]) {
      const sh = cyl(r, r * 1.04, 0.035, 9, 0xf6fafd, sx, ICE + 0.012, sz, 0.03); sh.scale.set(e, 1, 1); sh.rotation.y = ry; sh.userData.flat = true; g.add(sh);
    }
    // frosted trees crowd the banks, a few still holding russet leaves
    const frost = r => { const t = new THREE.Group(), warm = r > 0.84, s = 0.7 + r * 0.5; t.add(cyl(0.05 * s, 0.08 * s, 0.5 * s, 5, 0x5a4b44, 0, 0.25 * s, 0));
      t.add(blob(0.36 * s, warm ? 0xe2b094 : 0xf4f8fc, 0, 0.72 * s, 0, 0.1, 0.3), blob(0.25 * s, warm ? 0xf0d2bc : 0xdfeaf2, 0.22 * s, 0.6 * s, 0.1 * s, 0.1, 0.3), blob(0.22 * s, warm ? 0xd99a78 : 0xffffff, -0.18 * s, 0.62 * s, -0.14 * s, 0.1, 0.3)); return t; };
    scatter(g, 44, 31, (x, z) => { const hh = bankH(x, z); return hh > 0.3 && !(x > 2.6 && z > 2.2) && !(x < -3.2 && z < -3.4) ? 0.7 + hh - 0.04 : null; }, frost);
    scatter(g, 26, 57, (x, z) => { const d = Math.hypot(x, z), r = lakeR(Math.atan2(z, x)); return d > r - 0.5 && d < r + 0.25 ? 0.7 + bankH(x, z) : null; }, r => tuft(r > 0.75 ? 0xc98a6a : 0xdfeaf2, 1.1));
    // a dark crag at the back, snow on its ledges
    const crag = grp(-4.7, 0.7 + bankH(-4.7, -4.9), -4.9);
    crag.add(blob(1.1, 0x54463e, 0, 0.7, 0, 0.2, 0.4), blob(0.8, 0x463a36, 0.8, 0.5, 0.4, 0.2, 0.4), blob(0.7, 0x6a5a4e, -0.3, 1.5, -0.1, 0.2, 0.4), blob(0.45, 0x3c3330, 0.3, 2.1, 0, 0.2, 0.4),
      blob(0.5, 0xf6fafd, -0.3, 1.98, -0.1, 0.08, 0.3), blob(0.34, 0xf6fafd, 0.3, 2.42, 0, 0.08, 0.3), blob(0.5, 0xf6fafd, 0.9, 1.05, 0.4, 0.08, 0.3));
    crag.children.slice(4).forEach(o => { o.scale.y = 0.45; });
    g.add(crag);
    // ice spires standing in the lake
    for (const [px, pz, hh] of [[-1.9, -2.4, 1.5], [-1.6, -2.7, 0.9], [-2.25, -2.6, 0.7], [3.1, 0.2, 1.1], [3.35, 0.5, 0.6]]) {
      const sp = fMesh(new THREE.ConeGeometry(hh * 0.2, hh, 5), 0xaee6f2, 0.2); sp.position.set(px, ICE + hh / 2, pz); sp.rotation.z = (px % 1) * 0.2; g.add(sp);
    }
    // a hut with a lit window and a lantern on the near bank
    const HX = 4.6, HZ = 4.5, HY = 0.7 + bankH(HX, HZ) - 0.05;
    g.add(box(1.0, 0.6, 0.8, 0x6b5446, HX, HY + 0.3, HZ), pyr(1.3, 0.55, 1.1, 0xf6fafd, HX, HY + 0.6, HZ),
      lit(new THREE.BoxGeometry(0.26, 0.24, 0.03), emis(0xffc46b, 2.2), HX - 0.2, HY + 0.32, HZ + 0.41));
    const LX = 3.3, LZ = 4.9, LY = 0.7 + bankH(LX, LZ);
    const lamp = emis(0xffb04a, 2.4);
    g.add(cyl(0.025, 0.035, 0.8, 5, 0x3a302c, LX, LY + 0.4, LZ), lit(new THREE.BoxGeometry(0.12, 0.14, 0.12), lamp, LX, LY + 0.86, LZ));
    // the skater: red coat, small red hat, drawing a figure of eight that stays in the ice
    const sk = dyn(grp()), lean = new THREE.Group();
    lean.add(cyl(0.05, 0.13, 0.3, 7, 0xd8262c, 0, 0.21, 0, 0.06), blob(0.075, 0x7a4a30, 0, 0.42, 0, 0.05, 0.1), fMesh(new THREE.ConeGeometry(0.075, 0.13, 6), 0xd8262c, 0.05),
      box(0.03, 0.06, 0.14, 0x6b3a22, 0.035, 0.03, 0, 0), box(0.03, 0.06, 0.14, 0x6b3a22, -0.035, 0.03, 0, 0));
    lean.children[2].position.y = 0.52;
    sk.add(lean); g.add(sk);
    const path = w => [2.9 * Math.sin(w) + 0.3, 1.75 * Math.sin(2 * w) + 0.1];
    const TN = 150, tpos = new Float32Array(TN * 3), tgeo = new THREE.BufferGeometry();
    tgeo.setAttribute("position", new THREE.BufferAttribute(tpos, 3));
    const trail = new THREE.Line(tgeo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 }));
    trail.frustumCulled = false; trail.userData.dyn = true; trail.userData.noShadow = true;
    g.add(trail);
    return {
      group: g,
      animate(t) {
        const w = t * 0.55, [x, z] = path(w), [x2, z2] = path(w + 0.02), [x0, z0] = path(w - 0.02);
        sk.position.set(x, ICE, z);
        sk.rotation.y = Math.atan2(x2 - x, z2 - z);
        const turn = Math.atan2(x2 - x, z2 - z) - Math.atan2(x - x0, z - z0);
        lean.rotation.z = -Math.max(-0.5, Math.min(0.5, Math.atan2(Math.sin(turn), Math.cos(turn)) * 9));
        lean.rotation.x = 0.22;
        for (let k = 0; k < TN; k++) { const [px, pz] = path(w - k * 0.045); tpos[k * 3] = px; tpos[k * 3 + 1] = ICE + 0.012; tpos[k * 3 + 2] = pz; }
        tgeo.attributes.position.needsUpdate = true;
        lamp.emissiveIntensity = 2.2 + Math.sin(t * 7) * 0.3 + Math.sin(t * 13) * 0.15;
      }
    };
  }
