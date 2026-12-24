  // MU-S1K — the groovebox as the stage: speaker stacks, EQ wall, a lit floor and a small crowd
  function buildMusik() {
    const g = blockBase([[0.35, 0x55507a], [0.12, 0xff4f9e], [1.3, 0x2f2c40], [0.12, 0x3f8cff], [1.16, 0x24222e]]);
    const TOP = 0.72;
    const BPM = 124, BEAT = 60 / BPM;
    const PADC = [0xff4b36, 0xffb01f, 0xffe03b, 0x8fe04c, 0x26d6c2, 0x3f8cff, 0xb073ff, 0xff4f9e];

    // the groovebox: a machined aluminium slab, tilted towards the viewer
    const unit = new THREE.Group();
    const alu = new THREE.MeshStandardMaterial({ color: 0xdcdfe1, roughness: 0.35, metalness: 0.75, flatShading: true });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.42, 3.6), alu);
    slab.position.y = 0.21;
    unit.add(slab, box(5.1, 0.12, 3.7, 0x9aa0a6, 0, 0.04, 0, 0.05));
    const lcdMat = new THREE.MeshStandardMaterial({ color: 0x9aa284, emissive: 0x5f6a3f, emissiveIntensity: 0.55, roughness: 0.6, flatShading: true });
    unit.add(lit(new THREE.BoxGeometry(2.3, 0.06, 0.9), lcdMat, -1.1, 0.44, -1.15), box(2.44, 0.05, 1.04, 0x3a3d42, -1.1, 0.43, -1.15, 0.04));
    const scopeMat = new THREE.MeshBasicMaterial({ color: 0x262b20 });
    const scope = [];
    for (let k = 0; k < 12; k++) {
      const b = lit(new THREE.BoxGeometry(0.1, 0.03, 0.06), scopeMat, -2.05 + k * 0.17, 0.48, -1.15);
      scope.push(b); unit.add(b);
    }
    const wheel = new THREE.Group();
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.6, 18), new THREE.MeshStandardMaterial({ color: 0xe6e8ea, roughness: 0.3, metalness: 0.8, flatShading: true }));
    drum.rotation.z = Math.PI / 2;
    wheel.add(drum);
    const ribs = new THREE.Group();
    for (let k = 0; k < 9; k++) {
      const a = k / 9 * Math.PI * 2;
      ribs.add(box(1.6, 0.05, 0.05, 0x8f959b, 0, Math.cos(a) * 0.29, Math.sin(a) * 0.29, 0.05));
    }
    wheel.add(bake(ribs));
    dyn(wheel).position.set(1.35, 0.5, -1.15);
    unit.add(wheel, lit(new THREE.BoxGeometry(0.04, 0.05, 0.62), new THREE.MeshBasicMaterial({ color: 0xff4b36 }), 1.35, 0.8, -1.15));
    const pads = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const col = new THREE.Color(PADC[(r * 4 + c) % 8]);
      const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.08, roughness: 0.85, flatShading: true });
      const pad = lit(new THREE.BoxGeometry(0.78, 0.16, 0.5), m, -1.8 + c * 1.2, 0.48, -0.25 + r * 0.6);
      pad.userData.m = m;
      pads.push(pad); unit.add(pad);
    }
    const playMat = new THREE.MeshStandardMaterial({ color: 0xff4f9e, emissive: 0xff4f9e, emissiveIntensity: 0.25, roughness: 0.8, flatShading: true });
    unit.add(lit(new THREE.CylinderGeometry(0.16, 0.16, 0.18, 14), playMat, 2.33, 0.5, -0.56));
    unit.position.set(0, TOP + 0.5, -0.9);
    unit.rotation.set(0.3, 0, 0);
    g.add(unit, box(4.6, 0.5, 1.2, 0x2a2734, 0, TOP + 0.25, -1.7, 0.08));

    // speaker stacks either side, cones pumping on the kick
    const cones = [];
    const coneMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.5, metalness: 0.5, flatShading: true });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: 0.4 });
    function stack(x, z, ry) {
      const sp = grp(x, TOP, z, ry);
      for (let k = 0; k < 3; k++) {
        sp.add(box(1.2, 1.2, 1.0, 0x34313f, 0, 0.6 + k * 1.22, 0, 0.12));
        const cone = lit(new THREE.CylinderGeometry(0.42, 0.2, 0.18, 14), coneMat, 0, 0.6 + k * 1.22, 0.52);
        cone.rotation.x = Math.PI / 2;
        const cap = lit(new THREE.SphereGeometry(0.12, 8, 6), capMat, 0, 0.6 + k * 1.22, 0.62);
        sp.add(cone, cap);
        cones.push(cone, cap);
      }
      g.add(sp);
    }
    stack(-4.6, -1.5, 0.55);
    stack(4.6, -1.5, -0.55);

    // EQ wall across the back
    const eq = [];
    for (let k = 0; k < 14; k++) {
      const col = new THREE.Color(PADC[Math.floor(k * 8 / 14)]);
      const geo = new THREE.BoxGeometry(0.34, 1, 0.2);
      geo.translate(0, 0.5, 0);
      const bar = lit(geo, new THREE.MeshBasicMaterial({ color: col }), -2.86 + k * 0.44, TOP + 0.3, -4.0);
      eq.push(bar);
      g.add(bar);
    }
    g.add(box(6.4, 0.3, 0.5, 0x2a2734, 0, TOP + 0.15, -4.0, 0.08));

    // two beams sweeping the sky, a mirror ball over the floor
    const beams = [];
    for (const [bx, bz, c] of [[-3.9, -4.3, 0xff4f9e], [3.9, -4.3, 0x3f8cff]]) {
      g.add(cyl(0.28, 0.34, 0.4, 10, 0x24272b, bx, TOP + 0.2, bz));
      const beamMat = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const geo = new THREE.ConeGeometry(1.1, 14, 16, 1, true);
      geo.translate(0, -7, 0);
      const beam = lit(geo, beamMat);
      beam.rotation.x = Math.PI;
      const pivot = grp(bx, TOP + 0.4, bz);
      pivot.add(beam);
      g.add(pivot);
      beams.push({ pivot, beamMat });
    }
    const mirror = lit(new THREE.IcosahedronGeometry(0.6, 1), new THREE.MeshStandardMaterial({ color: 0xf2f4fa, roughness: 0.2, metalness: 0.25, flatShading: true, emissive: 0x8a7ad0, emissiveIntensity: 0.45 }), 0, 7.2, 2.6);
    g.add(mirror, lit(new THREE.CylinderGeometry(0.015, 0.015, 1.6, 4), capMat, 0, 8.6, 2.6));

    // dance floor: tiles lit in turn with the sequence
    const tileMats = [0, 1, 2, 3].map(k => {
      const col = new THREE.Color(PADC[[7, 5, 4, 1][k]]);
      return new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.2, roughness: 0.6, flatShading: true });
    });
    for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) {
      const x = -2.82 + c * 0.94, z = 2.4 + r * 0.94;
      if (Math.hypot(x, z) > 5.9) continue;
      g.add(lit(new THREE.BoxGeometry(0.86, 0.1, 0.86), tileMats[(c + r * 2) % 4], x, TOP + 0.06, z));
    }
    const dancers = [[-2.6, 2.6], [-1.5, 3.4], [-0.4, 2.5], [0.7, 3.5], [1.8, 2.7], [2.7, 3.3], [-2.0, 4.3], [0.1, 4.4], [1.5, 4.3]].map(([x, z], i) => {
      const d = dyn(person(PADC[(i * 3) % 8], 0x24222e, 1.05));
      const arms = box(0.5, 0.07, 0.07, PADC[(i * 3) % 8], 0, 0.62, 0, 0.06);
      d.add(arms);
      bake(d);
      d.position.set(x, TOP + 0.11, z);
      d.rotation.y = Math.PI + (i % 3 - 1) * 0.4;
      g.add(d);
      return d;
    });

    // "add your own voice": a microphone, and the headphones left on the monitor
    g.add(cyl(0.22, 0.26, 0.08, 10, 0x24272b, 3.6, TOP + 0.04, 1.2), cyl(0.03, 0.03, 1.5, 5, 0x9aa0a8, 3.6, TOP + 0.8, 1.2), cyl(0.08, 0.06, 0.26, 8, 0x24272b, 3.6, TOP + 1.62, 1.2),
      blob(0.13, 0xc9ccd2, 3.6, TOP + 1.84, 1.2, 0.08, 0.05));
    const cans = grp(-3.5, TOP, 1.3, 0.5);
    const hb = fMesh(new THREE.TorusGeometry(0.42, 0.05, 5, 12, Math.PI), 0x24272b, 0.05);
    hb.position.y = 0.55;
    cans.add(box(1.0, 0.4, 0.7, 0x34313f, 0, 0.2, 0), hb, cyl(0.2, 0.2, 0.16, 10, 0xff4f9e, -0.42, 0.52, 0, 0.06), cyl(0.2, 0.2, 0.16, 10, 0xff4f9e, 0.42, 0.52, 0, 0.06));
    cans.children[2].rotation.z = cans.children[3].rotation.z = Math.PI / 2;
    g.add(cans);

    const wash = glow(0xff4f9e, 6, 10, 2);
    wash.position.set(0, 3.6, 2.4);
    g.add(wash);

    const SEQ = [[0], [10], [2], [10], [0, 4], [10], [2, 13], [10], [0], [10, 6], [2], [10], [0, 4], [10], [2, 9], [10, 14]];
    return {
      group: g,
      animate(t) {
        const pos = t / BEAT;
        const step = Math.floor(pos * 4) % 16;
        const frac = pos * 4 - Math.floor(pos * 4);
        const on16 = SEQ[step];
        pads.forEach((p, k) => {
          const on = on16.includes(k);
          const target = on ? 1.4 * (1 - frac * 0.6) : 0.08;
          p.userData.m.emissiveIntensity += (target - p.userData.m.emissiveIntensity) * (on ? 1 : 0.25);
          p.position.y = on ? 0.44 : 0.48;
        });
        const kick = Math.pow(1 - (pos % 1), 3);
        cones.forEach(c => { c.scale.set(1 + kick * 0.12, 1, 1 + kick * 0.12); });
        wash.intensity = 4 + kick * 7;
        playMat.emissiveIntensity = 0.25 + kick * 0.6;
        lcdMat.emissiveIntensity = 0.5 + kick * 0.15;
        scope.forEach((b, k) => { b.position.y = 0.48 + Math.sin(k * 0.9 + t * 9) * 0.05 * (0.4 + kick); });
        wheel.rotation.x = Math.sin(t * 0.6) * 1.4;
        beams.forEach(({ pivot, beamMat }, k) => {
          pivot.rotation.z = Math.sin(t * 0.55 + k * 2.1) * 0.55;
          pivot.rotation.x = Math.cos(t * 0.4 + k) * 0.3;
          beamMat.opacity = 0.14 + kick * 0.12;
        });
        eq.forEach((b, k) => {
          const lvl = 0.35 + 1.5 * Math.abs(Math.sin(t * 3.1 + k * 0.7) * Math.sin(t * 1.3 + k * 1.9)) + kick * (k < 4 ? 1.4 : 0.4);
          b.scale.y += (lvl - b.scale.y) * 0.35;
        });
        const beatN = Math.floor(pos) % 4;
        tileMats.forEach((m, k) => { m.emissiveIntensity = 0.15 + (k === beatN ? 0.5 + kick * 1.3 : 0); });
        dancers.forEach((d, i) => {
          const hop = Math.pow(1 - ((pos + (i % 2) * 0.5) % 1), 2);
          d.position.y = TOP + 0.11 + hop * 0.2;
          d.rotation.z = Math.sin(pos * Math.PI + i) * 0.12;
        });
        mirror.rotation.y = t * 0.5;
      }
    };
  }
