  // MOONFLYER — Peary Station on the lunar north pole: hangar, pads, a parked truck, and a flatbed flyer hopping a load between pads
  function buildFlyer() {
    const g = new THREE.Group();
    const REG = 0x8d93a3, GREY = 0x8a91a5, WHITE = 0xe9ecf2;
    g.add(blockBase([[0.4, REG], [0.55, 0x6c7284], [0.9, 0x55596a], [1.2, 0x3c3f4d]], false));
    landTop(g, { h: (x, z) => rise(x, z, 4.6, 0.9, 7), colour: (hh) => hh > 0.35 ? 0x9ea4b4 : REG, wall: 0x7a8092 });
    scatter(g, 70, 21, (x, z) => Math.max(Math.abs(x), Math.abs(z)) < 4.4 ? 0.72 : null, r => pebble(r > 0.5 ? 0x6f7688 : 0x868c9e, r));
    for (const [cx, cz, cr] of [[-4.2, 3.6, 0.45], [4.6, 4.1, 0.35], [0.4, 4.3, 0.3]]) {
      const ring = fMesh(new THREE.TorusGeometry(cr, cr * 0.26, 4, 10), 0x9aa0b0, 0.14);
      ring.rotation.x = Math.PI / 2; ring.position.set(cx, 0.72, cz);
      g.add(ring, cyl(cr * 0.85, cr * 0.85, 0.03, 10, 0x6a7082, cx, 0.74, cz, 0.08));
    }

    // the hangar: a ribbed half-barrel, back left, doors open with a warm light inside
    const HG = grp(-2.6, 0.72, -2.9, 0.15);
    const shell = fMesh(new THREE.CylinderGeometry(1.5, 1.5, 3.2, 12, 1, true, -Math.PI / 2, Math.PI), WHITE, 0.08);
    shell.rotation.z = Math.PI / 2; shell.rotation.y = Math.PI / 2;
    HG.add(shell);
    for (const z of [-1.55, -0.5, 0.5, 1.55]) {
      const rib = fMesh(new THREE.TorusGeometry(1.53, 0.06, 4, 12, Math.PI), 0xb9c0cf, 0.06);
      rib.position.z = z; HG.add(rib);
    }
    HG.add(box(3.0, 0.06, 3.2, 0x4a4f5e, 0, 0.03, 0), cyl(1.48, 1.48, 0.1, 12, 0x9aa2b5, 0, 0, -1.6));
    HG.children[HG.children.length - 1].rotation.x = Math.PI / 2;
    const inside = lit(new THREE.PlaneGeometry(2.6, 1.2), emis(0xffd59a, 0.9), 0, 0.62, -1.5);
    HG.add(inside);
    const sg = sign("PEARY", 1.4, 0.32, "#16182a", "#8fa0ff"); sg.position.set(0, 1.72, 1.62); HG.add(sg);
    g.add(HG);

    // landing pads: home pad in front of the hangar, a delivery pad on the right
    const padLights = [];
    const pad = (x, z, c) => {
      const p = cyl(1.15, 1.2, 0.08, 16, 0x3a3e4c, x, 0.76, z, 0.04); p.userData.flat = true;
      const ringP = fMesh(new THREE.TorusGeometry(0.9, 0.05, 3, 20), c, 0.05); ringP.rotation.x = Math.PI / 2; ringP.position.set(x, 0.81, z);
      g.add(p, ringP);
      for (let k = 0; k < 6; k++) {
        const a = k / 6 * Math.PI * 2, m = emis(c, 0.4);
        g.add(lit(new THREE.SphereGeometry(0.06, 6, 6), m, x + Math.cos(a) * 1.15, 0.84, z + Math.sin(a) * 1.15));
        padLights.push({ m, k, c });
      }
    };
    const PA = [-1.2, 0.6], PB = [3.3, -1.0];
    pad(PA[0], PA[1], 0xffc84d);
    pad(PB[0], PB[1], 0x59e07a);

    // cargo stacked by the delivery pad, and a tank farm behind it
    g.add(box(0.5, 0.4, 0.5, 0xe0863c, 4.7, 0.92, 0.6), box(0.5, 0.4, 0.5, 0x8fa0ff, 4.7, 1.32, 0.6), box(0.5, 0.4, 0.5, 0xd7dded, 4.15, 0.92, 0.9));
    for (const [tx, tz] of [[3.0, -3.6], [4.1, -3.4]]) g.add(cyl(0.45, 0.45, 1.3, 10, WHITE, tx, 1.37, tz, 0.06), cyl(0.47, 0.47, 0.08, 10, 0x8fa0ff, tx, 1.75, tz, 0.04));
    // solar mast and a lamp post that lights the yard
    g.add(cyl(0.04, 0.05, 2.2, 5, GREY, 0.6, 1.82, -3.8));
    for (const s of [-1, 1]) { const w = box(1.1, 0.04, 0.55, 0x1f2f6a, 0.6 + 0.62 * s, 2.7, -3.8, 0.06); w.rotation.x = -0.55; g.add(w); }
    const lampMat = emis(0xfff0d0, 1.6);
    for (const [lx, lz] of [[0.9, 2.2], [-4.4, -0.6]]) {
      g.add(cyl(0.03, 0.04, 1.6, 5, GREY, lx, 1.52, lz));
      g.add(lit(new THREE.BoxGeometry(0.22, 0.08, 0.14), lampMat, lx, 2.34, lz));
    }

    // a six-wheeled surface truck trundling round the yard
    const truck = dyn(new THREE.Group());
    truck.add(box(1.1, 0.3, 0.55, WHITE, 0, 0.42, 0), box(0.38, 0.32, 0.5, 0x9aa2b5, 0.38, 0.72, 0), box(0.08, 0.2, 0.4, 0x6fe8ff, 0.58, 0.74, 0, 0.02), box(0.6, 0.22, 0.45, 0xe0863c, -0.22, 0.68, 0));
    for (const wx of [-0.38, 0, 0.38]) for (const wz of [-0.3, 0.3]) { const w = cyl(0.15, 0.15, 0.1, 7, 0x1c1a26, wx, 0.16, wz, 0.04); w.rotation.x = Math.PI / 2; truck.add(w); }
    bake(truck); g.add(truck);

    // two crew by the hangar door
    for (const [cx, cz, ry] of [[-1.7, -1.2, 0.6], [-3.3, -1.1, -0.4]]) {
      const c = grp(cx, 0.74, cz, ry);
      c.add(box(0.2, 0.3, 0.16, WHITE, 0, 0.15, 0, 0.05), box(0.26, 0.32, 0.18, WHITE, 0, 0.46, 0, 0.05), box(0.16, 0.16, 0.16, 0xd7dded, 0, 0.72, 0, 0.05),
        box(0.12, 0.08, 0.02, 0xffc84d, 0, 0.73, 0.09, 0.02), box(0.22, 0.28, 0.1, 0x9aa2b5, 0, 0.46, -0.13, 0.05));
      g.add(c);
    }

    // the flyer: a flat cargo bed on four legs, a cabin at the nose, a crate strapped on, thrusters under
    const fly = dyn(new THREE.Group());
    const body = new THREE.Group();
    body.add(box(1.7, 0.1, 0.9, 0xd7dded, 0, 0.42, 0, 0.05), box(0.5, 0.4, 0.75, WHITE, 0.72, 0.66, 0, 0.06), box(0.06, 0.22, 0.55, 0x6fe8ff, 0.98, 0.72, 0, 0.02),
      box(0.62, 0.42, 0.55, 0xe0863c, -0.3, 0.68, 0, 0.08), box(0.06, 0.06, 0.94, 0x8fa0ff, -0.75, 0.48, 0, 0.02));
    for (const [lx, lz] of [[0.65, 0.42], [0.65, -0.42], [-0.65, 0.42], [-0.65, -0.42]]) {
      const leg = box(0.05, 0.45, 0.05, GREY, lx * 1.08, 0.2, lz * 1.12); leg.rotation.set(lz * 0.5, 0, -lx * 0.35); body.add(leg, cyl(0.09, 0.11, 0.04, 6, 0xc9993c, lx * 1.2, 0.02, lz * 1.25, 0.05));
    }
    for (const [tx, tz] of [[0.45, 0.25], [0.45, -0.25], [-0.45, 0.25], [-0.45, -0.25]]) body.add(cyl(0.07, 0.11, 0.14, 6, 0x4a4f5e, tx, 0.31, tz, 0.04));
    bake(body); fly.add(body);
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.8, toneMapped: false });
    const flames = [[0.45, 0.25], [0.45, -0.25], [-0.45, 0.25], [-0.45, -0.25]].map(([tx, tz]) => {
      const f = lit(new THREE.ConeGeometry(0.08, 0.5, 6), flameMat, tx, 0.0, tz); f.rotation.x = Math.PI; fly.add(f); return f;
    });
    const beacon = emis(0xff3a3a, 1.2);
    fly.add(lit(new THREE.SphereGeometry(0.05, 6, 6), beacon, 0.72, 0.9, 0));
    g.add(fly);
    const dust = [0, 1, 2, 3, 4, 5].map(k => { const d = dyn(blob(0.14, 0xaab0bf, 0, 0, 0, 0.1, 0.4)); g.add(d); return d; });

    const CYCLE = 9;
    return {
      group: g,
      animate(t) {
        // sit on pad A, hop to pad B, sit, hop back
        const u = (t % (CYCLE * 2)) / CYCLE, leg = Math.floor(u), f = u - leg;
        const [from, to] = leg === 0 ? [PA, PB] : [PB, PA];
        const hop = smooth((f - 0.25) / 0.5);
        const air = f > 0.18 && f < 0.82;
        const lift = f < 0.25 ? smooth((f - 0.12) / 0.13) : f > 0.75 ? 1 - smooth((f - 0.75) / 0.13) : 1;
        fly.position.set(from[0] + (to[0] - from[0]) * hop, 0.8 + lift * (1.4 + Math.sin(hop * Math.PI) * 1.2), from[1] + (to[1] - from[1]) * hop);
        fly.rotation.y = -Math.atan2(to[1] - from[1], to[0] - from[0]);
        fly.rotation.z = air ? Math.sin(hop * Math.PI * 2) * -0.12 : 0;
        const burn = lift > 0.02 ? 0.6 + 0.4 * Math.sin(t * 31) * Math.sin(t * 17) : 0;
        flames.forEach(fl => { fl.visible = burn > 0; fl.scale.y = 0.6 + burn * (f < 0.3 || f > 0.7 ? 1.4 : 0.7); fl.position.y = -0.04 - fl.scale.y * 0.2; });
        beacon.emissiveIntensity = Math.sin(t * 5) > 0.3 ? 2.2 : 0.2;
        const near = Math.max(0, 1 - (fly.position.y - 0.8) / 1.0);
        dust.forEach((d, k) => {
          const a = k / 6 * Math.PI * 2 + t * 0.8, r = 0.6 + ((t * 0.9 + k * 0.17) % 1) * 1.1;
          d.visible = burn > 0 && near > 0.05;
          d.position.set(fly.position.x + Math.cos(a) * r, 0.85 + near * 0.15, fly.position.z + Math.sin(a) * r);
          d.scale.setScalar(0.4 + near);
        });
        padLights.forEach(({ m, k }) => { m.emissiveIntensity = ((Math.floor(t * 6) % 6) === k) ? 2.4 : 0.35; });
        // the truck circles the yard
        const a = t * 0.18;
        truck.position.set(0.8 + Math.cos(a) * 2.6, 0.72, 2.1 + Math.sin(a) * 1.0);
        truck.rotation.y = -a - Math.PI / 2;
        lampMat.emissiveIntensity = 1.4 + Math.sin(t * 0.7) * 0.15;
      }
    };
  }
