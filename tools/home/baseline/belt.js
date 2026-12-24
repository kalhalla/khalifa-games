  // BELT RUNNERS — a small tumbling asteroid, a tethered diamond, the ship and two miners on a dark dock
  function buildBelt() {
    const g = new THREE.Group();
    const ROCK = 0x8a7a68;
    g.add(blockBase([[0.45, 0x6d688c], [0.5, 0x545072], [0.9, 0x454160], [1.1, 0x37344e]], true));
    // dock markings and loose rubble
    for (let k = 0; k < 9; k++) {
      const a = k * 2.399 + 0.6, d = 3.2 + (k % 3) * 1.1;
      g.add(blob(0.25 + (k % 4) * 0.12, k % 2 ? 0x5b5568 : 0x6f6252, Math.cos(a) * d, 0.78, Math.sin(a) * d, 0.2, 0.4));
    }
    // the dock deck: seams between the plates, hazard edging, lamps along the lip, girders and crates
    for (let k = -2; k <= 2; k++) { const a = box(0.05, 0.02, 2 * S - 0.5, 0x3a3654, k * 2.6, 0.72, 0, 0), b = box(2 * S - 0.5, 0.02, 0.05, 0x3a3654, 0, 0.72, k * 2.6, 0); a.userData.flat = b.userData.flat = true; g.add(a, b); }
    for (let k = 0; k < 22; k++) { const m = box(0.42, 0.03, 0.34, k % 2 ? 0xffcf3a : 0x25232f, -6.1 + k * 0.58, 0.725, 6.35, 0.02); m.userData.flat = true; g.add(m); }
    const lampMat = emis(0xffcf3a, 2.4), padMat = emis(0x5fe8ff, 2.2);
    for (let k = 0; k < 7; k++) for (const x of [-6.4, 6.4]) g.add(lit(new THREE.BoxGeometry(0.14, 0.16, 0.14), lampMat, x, 0.82, -5.7 + k * 1.9));
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; g.add(lit(new THREE.BoxGeometry(0.14, 0.08, 0.14), padMat, 3 + Math.cos(a) * 1.85, 0.78, -3 + Math.sin(a) * 1.85)); }
    for (let k = 0; k < 7; k++) { const w = 0.5 + (k % 3) * 0.16; g.add(box(w, w, w, [0xe4562f, 0xcfd4e2, 0x8be04a, 0xffcf3a][k % 4], -5.3 + (k % 4) * 0.85, 0.72 + w / 2 + (k > 3 ? 0.6 : 0), -5.2 + (k % 2) * 0.35, 0.1)); }
    // the winch crane that takes the haul
    g.add(cyl(0.28, 0.4, 0.5, 8, 0x4a4664, 5.2, 0.95, 2.6)); g.add(box(0.2, 3.4, 0.2, 0xffcf3a, 5.2, 2.6, 2.6, 0.08));
    { const arm = box(2.6, 0.16, 0.18, 0xffcf3a, 4.2, 4.2, 2.6, 0.08); arm.rotation.z = -0.12; g.add(arm); g.add(cyl(0.03, 0.03, 1.1, 5, 0xd8d8e6, 3.1, 3.7, 2.6), box(0.3, 0.18, 0.3, 0x25232f, 3.1, 3.1, 2.6)); }
    const pad = cyl(1.7, 1.7, 0.05, 28, 0x3f3c5c, 3.0, 0.73, -3.0, 0); pad.userData.flat = true; g.add(pad);
    // the ship
    const ship = grp(3.0, 0.75, -3.0, 0.5);
    ship.add(cyl(0.7, 0.9, 1.5, 12, 0xcfd4e2, 0, 0.75, 0));
    ship.add(cyl(0.02, 0.7, 0.8, 12, 0xe4562f, 0, 1.9, 0));
    ship.add(box(0.28, 0.22, 0.12, 0x6fe8ff, 0, 1.1, 0.78, 0));
    for (let k = 0; k < 3; k++) { const a = k * 2.094; ship.add(box(0.12, 0.7, 0.55, 0xe4562f, Math.cos(a) * 0.95, 0.35, Math.sin(a) * 0.95, 0.05)); }
    g.add(ship);
    // two miners, orange and lime
    const miner = (c, x, z, ry) => {
      const m = grp(x, 0.75, z, ry);
      m.add(cyl(0.2, 0.24, 0.5, 8, c, 0, 0.3, 0));
      m.add(blob(0.2, 0xeceff6, 0, 0.7, 0, 0.05, 0.1));
      m.add(box(0.28, 0.34, 0.14, 0x555a6e, 0, 0.36, -0.2, 0.05));
      return m;
    };
    g.add(miner(0xff8a2b, 1.2, -1.2, 0.8));
    g.add(miner(0x8be04a, -0.4, -2.2, 0.2));
    // the asteroid, turning slowly above the dock
    const rock = new THREE.Group();
    rock.position.set(-1.6, 3.9, 0.4);
    {
      // one lumpy body with craters pressed into it, pale on the ridges and dark in the bowls
      const geo = new THREE.IcosahedronGeometry(1, 9), p = geo.attributes.position, q = new THREE.Vector3(), n = p.count, cols = new Float32Array(n * 3), c = new THREE.Color();
      const pits = Array.from({ length: 15 }, (_, k) => { const y = 1 - 2 * (k + 0.5) / 15, w = Math.sqrt(1 - y * y), a = k * 2.399963 + 0.4; return [new THREE.Vector3(Math.cos(a) * w, y, Math.sin(a) * w), 0.2 + fract(k * 0.618) * 0.3]; });
      for (let i = 0; i < n; i++) {
        q.fromBufferAttribute(p, i).normalize();
        let d = 2.25 + Math.sin(q.x * 2.3 + 1) * 0.3 + Math.sin(q.y * 3.1 + q.z * 2) * 0.24 + Math.sin(q.z * 5.3 + q.x * 4) * 0.1 + Math.sin(q.x * 11) * Math.sin(q.y * 12) * Math.sin(q.z * 10) * 0.1, sh = 1;
        for (const [o, r] of pits) { const u = q.angleTo(o) / r; if (u < 1.35) { const bowl = u < 1 ? (u * u - 1) * r * 0.95 : 0; d += bowl + Math.max(0, 1 - Math.abs(u - 1.05) / 0.3) * r * 0.24; sh *= u < 1 ? 0.62 + 0.38 * u * u : 1.12; } }
        c.setHex(ROCK).multiplyScalar(sh * (0.92 + fract(Math.sin(Math.floor(i / 3) * 12.9898) * 43758.5453) * 0.16)); cols.set([c.r, c.g, c.b], i * 3);
        q.multiplyScalar(d); p.setXYZ(i, q.x * 1.15, q.y * 0.9, q.z);
      }
      geo.setAttribute("color", new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
      rock.add(dyn(new THREE.Mesh(geo, facetMat)));
      const vein = emis(0x35d8ff, 2.6);         // crystals still in the rock
      for (let k = 0; k < 9; k++) { const y = 1 - 2 * (k + 0.5) / 9, w = Math.sqrt(1 - y * y), a = k * 2.4 + 1.3, m = lit(new THREE.OctahedronGeometry(0.16 + fract(k * 0.618) * 0.14), vein, Math.cos(a) * w * 2.5, y * 1.95, Math.sin(a) * w * 2.2); m.scale.y = 1.7; m.rotation.set(a, k, a * 2); rock.add(m); }
    }
    g.add(rock);
    // the diamond, tethered to the rock
    const diaMat = new THREE.MeshStandardMaterial({ color: 0x9ff3ff, emissive: 0x2fd3ff, emissiveIntensity: 0.9, flatShading: true, roughness: 0.25 });
    const dia = new THREE.Mesh(new THREE.OctahedronGeometry(1.0, 0), diaMat);
    dia.scale.set(1, 1.5, 1); dia.userData.noShadow = true;
    dia.position.set(3.2, 2.7, 1.6);
    g.add(dia);
    // the rope
    const N = 14, rp = new Float32Array(N * 3);
    const ropeGeo = new THREE.BufferGeometry(); ropeGeo.setAttribute("position", new THREE.BufferAttribute(rp, 3));
    const rope = new THREE.Line(ropeGeo, new THREE.LineBasicMaterial({ color: 0xffe9a8 }));
    rope.frustumCulled = false; g.add(rope);
    // chips of rock that have come away
    const chips = [0, 1, 2, 3, 4].map(k => { const c = dyn(blob(0.16 + (k % 3) * 0.06, k % 2 ? 0x7a6c5c : 0x5a4f44, 0, 0, 0, 0.1, 0.4)); g.add(c); return c; });

    const A = new THREE.Vector3(), B = new THREE.Vector3();
    return {
      group: g,
      animate(t) {
        rock.rotation.y = t * 0.35; rock.rotation.x = Math.sin(t * 0.21) * 0.4; rock.rotation.z = t * 0.12;
        rock.position.y = 3.9 + Math.sin(t * 0.8) * 0.2;
        dia.position.set(3.2 + Math.sin(t * 0.6) * 0.25, 2.7 + Math.sin(t * 1.1) * 0.3, 1.6 + Math.cos(t * 0.5) * 0.25);
        dia.rotation.y = t * 0.9;
        diaMat.emissiveIntensity = 0.8 + Math.sin(t * 2.2) * 0.3;
        chips.forEach((c, k) => { const a = t * (0.5 + k * 0.08) + k * 1.3; c.position.set(rock.position.x + Math.cos(a) * (3.1 + k * 0.2), rock.position.y + Math.sin(a * 1.3) * 1.2, rock.position.z + Math.sin(a) * (2.6 + k * 0.2)); c.rotation.set(t + k, t * 0.7, 0); });
        A.set(rock.position.x + 1.5, rock.position.y + 0.4, rock.position.z + 0.5); B.copy(dia.position);
        for (let i = 0; i < N; i++) { const u = i / (N - 1); rp[i * 3] = A.x + (B.x - A.x) * u; rp[i * 3 + 1] = A.y + (B.y - A.y) * u - Math.sin(u * Math.PI) * 0.5; rp[i * 3 + 2] = A.z + (B.z - A.z) * u; }
        ropeGeo.attributes.position.needsUpdate = true;
      }
    };
  }
