  // ============================================================
  // PUZZLE PROPS (v0.26.0) — dresses the interactive objects.
  // Every Mesh the puzzles move, carry, hide or tint stays the same
  // object in the same place: only its geometry and material are
  // swapped here, for ONE merged shape with vertex colours. So a prop
  // costs no extra draw call, and the "you can use this" glow (which
  // pulses mesh.material.emissive) lights all of it.
  // geometry.parameters is copied across: the carry code reads it to
  // tell a flat plate from a lump.
  // ============================================================
  const prp_T = {};                                     // filled below; handy in the console
  (function prp_dress() {
    const PI = Math.PI, H = PI / 2;
    const COL = { orange: 0xc04c0c, orangeDk: 0x8a3408, yellow: 0xd29a14, blue: 0x1f6fb4, red: 0xa82a20, bone: EXT.bone, white: EXT.white, grey: EXT.grey, mid: EXT.mid, dark: EXT.dark, black: EXT.black, foil: EXT.foil };
    const rb = ext_rb, cyl = (r0, r1, h, n, open) => new THREE.CylinderGeometry(r0, r1, h, n || 8, 1, !!open), tor = (r, t, a, b, arc) => new THREE.TorusGeometry(r, t, a || 5, b || 12, arc || PI * 2);
    const mat = (o) => new THREE.MeshPhongMaterial(Object.assign({ vertexColors: true, flatShading: true, shininess: 14, specular: 0x1c1c1c }, o || {}));
    const geoOf = (b) => { const o = b.build(null), L = Object.values(o).map(m => m.geometry); return L.length === 1 ? L[0] : prp_merge(L.map(g => [g, null])); };
    function prp_merge(list) {                          // [[geo, Matrix4|null], …] → one geometry
      let n = 0; for (const [g] of list) n += g.attributes.position.count;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
      for (const [g0, m] of list) { const g = m ? g0.clone().applyMatrix4(m) : g0; P.set(g.attributes.position.array, o); N.set(g.attributes.normal.array, o); C.set(g.attributes.color.array, o); o += g.attributes.position.array.length; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g;
    }
    // new shape on an old mesh. o.inv: the shape was drawn in the PARENT's space, bring it into the mesh's own.
    function swap(mesh, b, m, inv) {
      if (!mesh) return; const g = b.isBufferGeometry ? b : geoOf(b);
      if (inv) { mesh.updateMatrix(); g.applyMatrix4(mesh.matrix.clone().invert()); }
      g.parameters = mesh.geometry.parameters; mesh.geometry = g; mesh.material = m || mat(); mesh.castShadow = mesh.receiveShadow = true; return mesh;
    }
    // v0.27.0: shadow stand-ins. cast(mesh): one plain box a little smaller than the shape; cast(mesh, false): too small to matter
    const cast = (m, on) => { if (!m) return; m.castShadow = on !== false; if (on === false) return; const g = m.geometry; g.computeBoundingBox(); const z = g.boundingBox.getSize(new THREE.Vector3()), c = g.boundingBox.getCenter(new THREE.Vector3()), k = (v) => Math.max(v * 0.613, v - 0.0337);
      ext_castWith(m, new THREE.BoxGeometry(k(z.x), k(z.y), k(z.z)).translate(c.x, c.y, c.z).toNonIndexed().attributes.position.array); };
    const safe = (name, fn) => { try { fn(); } catch (e) { console.warn('[props] ' + name, e); } };   // a prop that fails keeps its old look

    // ── torn hull plate, w × h × d, skin on top, ribs below ──
    // tear: how far the +x edge is ripped back. curl: lift of that edge. o.lite: fewer pieces, for the ones on the ground.
    function plateGeo(w, h, d, o) {
      const R = ext_dice(o.seed || 5), b = AK.batch(), t = 0.022, nx = o.lite ? 4 : 5, nz = o.lite ? 3 : 5, yS = h / 2 - t / 2, rh = h - t;
      b.add(new THREE.BoxGeometry(w, t, d, nx, 1, nz), o.color || COL.bone, 'paint', [0, yS, 0]);
      const nSkin = (nx * nz * 2 + nx * 2 + nz * 2) * 6;
      const inset = 0.05, L = w - (o.tear || 0) - inset * 2;
      for (const k of (o.lite ? [-1, 1] : [-1, 0, 1])) b.add(new THREE.BoxGeometry(L + (k === 1 ? (o.tear || 0) * 0.8 : 0), rh, 0.045, 4, 1, 1), COL.mid, 'paint', [-w / 2 + inset + L / 2 + (k === 1 ? (o.tear || 0) * 0.4 : 0), -t / 2 - 0.001, k * (d / 2 - 0.1)]);
      b.add(new THREE.BoxGeometry(0.05, rh * 0.8, d - 0.08), COL.dark, 'paint', [-w / 2 + 0.06, -t / 2 + rh * 0.08, 0]);
      if (!o.lite) {
        b.add(new THREE.BoxGeometry(0.05, rh * 0.8, d - 0.24), COL.dark, 'paint', [0.05, -t / 2 + rh * 0.08, 0]);
        for (const s of [-1, 1]) for (let k = 0; k < 5; k++) ext_bolt(b, [-w / 2 + 0.08 + k * (L - 0.06) / 4.4, h / 2 - 0.002, s * (d / 2 - 0.05)], null, 0.017, COL.mid);
        for (let k = 0; k < 4; k++) ext_bolt(b, [-w / 2 + 0.05, h / 2 - 0.002, (k - 1.5) * d * 0.19], null, 0.017, COL.mid);
      }
      const g = geoOf(b), P = g.attributes.position, C = g.attributes.color, c = new THREE.Color();
      const hs = (z) => { const q = Math.sin(Math.round(z * 500) * 12.9898 + (o.seed || 5) * 3.1) * 43758.5; return q - Math.floor(q); };
      for (let i = 0; i < nSkin; i += 3) {               // paint by cell: a stripe, scorched torn edge, bare back
        const cx = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3 / w + 0.5, y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3;
        let hex = null; if (y < yS - 0.008) hex = 0x55544e; else if (o.stripe && cx > 0.34 && cx < 0.66 && (o.lite || cx < 0.6)) hex = o.stripe; else if (o.tear && cx > 1 - 0.9 / nx) hex = o.scorch || 0x6f6b64;
        if (hex != null) { c.set(hex); for (let k = 0; k < 3; k++) C.setXYZ(i + k, c.r, c.g, c.b); }
      }
      for (let i = 0; i < P.count; i++) {
        let x = P.getX(i), y = P.getY(i), z = P.getZ(i); const u = Math.max(0, x / w + 0.12) / 0.62, v = z / d + 0.5;
        if (i < nSkin && x > w / 2 - 1e-3) x -= hs(z) * (o.tear || 0);
        y += (o.curl || 0) * u * u * (0.35 + 0.65 * v) + (o.dent || 0) * Math.sin((x / w + 0.5) * PI) * Math.sin(v * PI); P.setXYZ(i, x, y, z);
      }
      void R; g.computeVertexNormals(); return g;
    }
    prp_T.plateGeo = plateGeo;

    // ── battery ── orange block, dark armoured ends, carry handle on +Y (top) or +Z (front)
    function batteryB(w, h, d, front) {
      const b = AK.batch(), hh = 0.055, H0 = front ? h : h - hh, D0 = front ? d - hh : d, y = front ? 0 : -hh / 2, z = front ? -hh / 2 : 0;
      b.add(AK.rbox(w * 0.7, H0 * 0.94, D0 * 0.94, 0.018), COL.orange, 'paint', [0, y, z]);
      for (const s of [-1, 1]) { b.add(AK.rbox(w * 0.17, H0, D0, 0.018), COL.dark, 'paint', [s * w * 0.415, y, z]);
        b.add(rb(0.02, H0 * 0.98, D0 * 0.98), COL.yellow, 'paint', [s * w * 0.29, y, z]); }
      const F = front ? (px, py, pz) => [px, -py, z + D0 / 2 + pz] : (px, py, pz) => [px, y + H0 / 2 + pz, py], hr = front ? [0, 0, 0] : [-H, 0, 0];
      for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.03, 0.028, 0.05), COL.dark, 'paint', F(s * w * 0.2, 0, 0.02), hr);
      b.add(rb(w * 0.4 + 0.04, 0.036, 0.022), COL.grey, 'paint', F(0, 0, hh - 0.012), hr);
      // charge window on the two long faces: four cells, all full
      for (const s of (front ? [1] : [-1, 1])) { const zz = z + s * (D0 * 0.47 + 0.004), yy = front ? y - H0 * 0.3 : y;
        b.add(new THREE.BoxGeometry(w * 0.42, H0 * 0.24, 0.012), COL.black, 'paint', [0, yy, zz]);
        for (let k = 0; k < 4; k++) b.add(new THREE.BoxGeometry(w * 0.075, H0 * 0.14, 0.012), 0xa8ff9a, 'paint', [(k - 1.5) * w * 0.098, yy, zz + s * 0.004]); }
      if (!front) for (const s of [-1, 1]) b.add(cyl(0.022, 0.026, 0.03, 6), 0xb07a3a, 'paint', [s * w * 0.41, y + H0 / 2 + 0.012, 0]);
      else for (const s of [-1, 1]) b.add(cyl(0.02, 0.02, 0.012, 6), 0xb07a3a, 'paint', [s * w * 0.41, -h * 0.25, z + D0 / 2 + 0.004], [H, 0, 0]);
      return b;
    }

    // ============================================================
    // LIFE SUPPORT — the oxygen stabiliser, bolted sideways to the bulkhead.
    // In the unit's own space: +Y points into the room, −X is up, +Z is the working face.
    // ============================================================
    safe('stabiliser', () => {
      const unit = wreckInterior.statusLamp.parent, [housing, p0, p1, p2, , rack, socket] = unit.children, W = EXT.white, d = AK.decals();
      let b = AK.batch(); const A = (g, hex, p, r) => b.add(g, hex, 'paint', p, r);
      A(AK.rbox(1.1, 1.5, 0.27, 0.03), COL.dark, [0, 0.75, -0.09]);                                 // back shell
      A(AK.rbox(1.12, 0.1, 0.47, 0.02), COL.mid, [0, 1.462, 0]); A(AK.rbox(1.12, 0.1, 0.47, 0.02), COL.mid, [0, 0.038, 0]);   // end frames
      for (const x of [-0.42, 0.42]) A(rb(0.16, 0.18, 0.34, 0.02), COL.mid, [x, -0.08, -0.03]);      // feet on the bulkhead
      // front: cover plates round an open battery bay (x −.50…−.06, y .25….59)
      A(AK.rbox(1.06, 0.15, 0.2, 0.02), W, [0, 0.17, 0.115]);
      A(AK.rbox(0.56, 0.36, 0.17, 0.02), W, [0.25, 0.43, 0.10]);                                     // cable side
      A(AK.rbox(0.46, 0.78, 0.2, 0.025), W, [0.30, 1.01, 0.115]);                                    // instrument door
      A(AK.rbox(0.05, 0.78, 0.2, 0.012), COL.mid, [0.035, 1.01, 0.11]); A(AK.rbox(0.05, 0.78, 0.2, 0.012), COL.mid, [-0.525, 1.01, 0.11]);
      A(AK.rbox(0.05, 0.36, 0.2, 0.012), COL.mid, [-0.525, 0.43, 0.11]);
      A(new THREE.BoxGeometry(0.5, 0.78, 0.02), COL.black, [-0.245, 1.01, 0.05]);
      // two oxygen bottles in the open half
      for (const [x, hex] of [[-0.375, COL.blue], [-0.135, W]]) { A(AK.cap(0.09, 0.105, 0.62, 10, 0.05), hex, [x, 1.0, 0.125]);
        A(cyl(0.035, 0.035, 0.09, 6), COL.grey, [x, 1.35, 0.125]); for (const y of [0.82, 1.18]) A(cyl(0.113, 0.113, 0.035, 10, true), COL.dark, [x, y, 0.125]); }
      ext_pipe(b, [[-0.375, 1.38, 0.13], [-0.3, 1.41, 0.19], [-0.2, 1.41, 0.19], [-0.135, 1.38, 0.13]], 0.014, 0xb07a3a, 'paint', 6, 4);
      // instrument door: dark screen, two gauges, a hand wheel, lamp bezel
      A(rb(0.26, 0.3, 0.02), COL.black, [0.33, 0.83, 0.222]); A(rb(0.2, 0.24, 0.012), 0x18322e, [0.33, 0.83, 0.232]);
      for (const y of [0.76, 0.82, 0.88]) A(new THREE.BoxGeometry(0.012, y === 0.82 ? 0.1 : 0.16, 0.008), 0x4f8f7c, [0.29 + (y - 0.76) * 0.7, 0.82, 0.24]);
      for (const y of [1.08, 1.23]) { A(cyl(0.058, 0.064, 0.03, 10), COL.dark, [0.17, y, 0.226], [H, 0, 0]); A(cyl(0.045, 0.045, 0.012, 10), 0xc9c4b4, [0.17, y, 0.24], [H, 0, 0]); A(new THREE.BoxGeometry(0.008, 0.045, 0.008), COL.red, [0.17, y + 0.01, 0.25], [0, 0, y * 3]); }
      A(AK.lathe([[0.062, 0], [0.1, 0], [0.095, 0.035], [0.07, 0.045], [0.062, 0.02]], 10), COL.dark, [0.35, 1.28, 0.21], [H, 0, 0]);
      A(rb(0.03, 0.24, 0.03), COL.grey, [0.49, 0.95, 0.25]); for (const y of [0.86, 1.04]) A(new THREE.BoxGeometry(0.025, 0.025, 0.05), COL.grey, [0.49, y, 0.23]);   // door handle
      for (const x of [0.11, 0.49]) for (const y of [0.66, 1.37]) ext_bolt(b, [x, y, 0.213], [H, 0, 0], 0.018, COL.mid);
      for (const x of [-0.48, -0.16, 0.16, 0.48]) ext_bolt(b, [x, 0.17, 0.213], [H, 0, 0], 0.018, COL.mid);
      for (let k = 0; k < 6; k++) A(rb(0.7, 0.03, 0.03), COL.mid, [0, 0.35 + k * 0.17, -0.235]);     // cooling fins on the far side
      // service lines out of the end, turned down to the deck: they carry the cabinet
      swap(housing, b, mat(), true);
      b = AK.batch();
      for (const [x, y, z, r, hex] of [[-0.38, 1.86, -0.14, 0.05, COL.mid], [0, 1.75, 0.0, 0.05, W], [0.38, 1.64, -0.12, 0.05, COL.orange]]) {
        const c = 0.09; b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[x, 1.48, z], [x, y - c * 1.4, z], [x + c * 0.35, y - c * 0.35, z], [x + c * 1.4, y, z], [0.9, y, z], [1.44, y, z]].map(q => new THREE.Vector3(...q)), false, 'catmullrom', 0.25), 14, r, 7, false), hex, 'paint');
        b.add(cyl(0.085, 0.085, 0.05, 8), COL.dark, 'paint', [x, 1.515, z]); b.add(cyl(0.1, 0.1, 0.05, 8), COL.dark, 'paint', [1.42, y, z], [0, 0, H]);
        b.add(cyl(0.07, 0.07, 0.05, 8), COL.grey, 'paint', [0.86, y, z], [0, 0, H]);
      }
      b.add(rb(0.05, 0.36, 0.05), COL.dark, 'paint', [1.05, 1.75, -0.08]);
      swap(p0, b, mat(), true); p1.visible = p2.visible = false;                                      // all three lines are one mesh now
      // the battery bay: an open cradle, orange guides, two contacts; the battery fills it
      b = AK.batch(); const Rk = (g, hex, p, r) => b.add(g, hex, 'paint', p, r);
      Rk(new THREE.BoxGeometry(0.44, 0.34, 0.02), COL.black, [0, 0, -0.052]);
      for (const s of [-1, 1]) { Rk(rb(0.035, 0.34, 0.24), COL.mid, [s * 0.205, 0, 0.065]); Rk(rb(0.44, 0.035, 0.24), COL.mid, [0, s * 0.155, 0.065]);
        Rk(new THREE.BoxGeometry(0.03, 0.36, 0.02), COL.orange, [s * 0.213, 0, 0.192]); Rk(new THREE.BoxGeometry(0.396, 0.03, 0.02), COL.orange, [0, s * 0.166, 0.192]);
        Rk(new THREE.BoxGeometry(0.05, 0.12, 0.02), 0xb07a3a, [s * 0.1, 0, -0.038]); }
      swap(rack, b, mat());
      b = AK.batch();                                                                                  // cable socket, axis Y (turned to face the room by the mesh)
      b.add(rb(0.2, 0.03, 0.2), COL.dark, 'paint', [0, -0.045, 0]); b.add(AK.lathe([[0.082, -0.04], [0.082, 0.03], [0.075, 0.05], [0.05, 0.05], [0.05, 0.0]], 12), COL.orange, 'paint'); b.add(cyl(0.05, 0.05, 0.01, 10), COL.black, 'paint', [0, -0.012, 0]);
      for (const k of [0, 1, 2]) b.add(cyl(0.009, 0.009, 0.03, 5), 0xc89a50, 'paint', [Math.cos(k * 2.1) * 0.024, 0.002, Math.sin(k * 2.1) * 0.024]);
      for (const x of [-1, 1]) for (const z of [-1, 1]) ext_bolt(b, [x * 0.08, -0.03, z * 0.08], null, 0.013, COL.grey);
      swap(socket, b, mat());
      cast(housing); for (const m of [p0, rack, socket]) cast(m, false);
      // lettering reads the right way up for him: the cabinet hangs on its side, so turn each sign a quarter
      const T = [0, 0, H];
      d.add(AK.stencil('O2 STABILISER', { h: 0.044 }), [0.49, 0.43, 0.187], T); d.add(AK.stencil('BATTERY', { h: 0.055 }), [-0.02, 0.43, 0.187], T);
      d.add(AK.stencil('CABLE', { h: 0.05 }), [0.2, 0.5, 0.187], T); d.add(AK.stencil('', { h: 0.06, kind: 'stripes', ratio: 7, color: '#d9a21e', bg: '#1b1b1d' }), [0.0, 0.17, 0.2165], [0, 0, 0]);
      d.add(AK.stencil('O2', { h: 0.1, color: '#d9d6cf' }), [-0.375, 1.0, 0.232], T);
      // v0.27.0: the side the camera sees. The room's set camera looks at the cabinet end-on, so the
      // status head stands on top of it and faces the room: a big dial in the red, and one set of lamps
      // (head, cabinet edge, marks on the deck) that is amber while it needs him and green once it runs.
      b = AK.batch(); const E = (g, hex, p, r) => b.add(g, hex, 'paint', p, r), y0 = 1.36, zz = 0.02;                 // −x is up, +y faces the room
      E(AK.rbox(0.5, 0.2, 0.66, 0.03), COL.white, [-0.86, y0, zz]); E(rb(0.4, 0.03, 0.56, 0.01), COL.dark, [-0.86, y0 + 0.102, zz]);
      for (const z of [-0.18, 0.22]) E(rb(0.12, 0.09, 0.07, 0.01), COL.dark, [-0.58, y0, z]);                       // legs of the head
      const FC = [0, 0, 0]; E(cyl(0.165, 0.175, 0.035, 14), COL.grey, [-0.86, y0 + 0.13, zz + 0.11], FC); E(cyl(0.145, 0.145, 0.01, 14), 0xd9d2bf, [-0.86, y0 + 0.152, zz + 0.11], FC);
      for (let k = 0; k < 9; k++) { const a = -2.2 + k * 0.55; E(new THREE.BoxGeometry(0.034, 0.008, 0.013), k < 3 ? COL.red : COL.black, [-0.86 - Math.cos(a) * 0.115, y0 + 0.16, zz + 0.11 - Math.sin(a) * 0.115], [0, a, 0]); }
      { const a = -1.75; E(new THREE.BoxGeometry(0.11, 0.008, 0.016), COL.red, [-0.86 - Math.cos(a) * 0.05, y0 + 0.166, zz + 0.11 - Math.sin(a) * 0.05], [0, a, 0]); E(cyl(0.02, 0.02, 0.02, 8), COL.black, [-0.86, y0 + 0.166, zz + 0.11]); }
      // an orange edge and corner straps outline the near end of the cabinet
      for (const x of [-0.535, 0.535]) E(rb(0.05, 0.05, 0.5, 0.01), COL.orange, [x, 1.5, 0]); for (const z of [-0.235, 0.235]) E(rb(1.1, 0.05, 0.04, 0.01), COL.orange, [0, 1.502, z]);
      const head = new THREE.Mesh(geoOf(b), mat()); head.receiveShadow = true; head.name = 'prp_stabHead'; unit.add(head);
      b = AK.batch(); b.add(AK.cap(0.075, 0.085, 0.07, 10, 0.02), 0xffffff, 'glow', [-0.86, y0 + 0.14, zz - 0.2]); b.add(new THREE.BoxGeometry(0.025, 0.012, 0.6), 0xffffff, 'glow', [-1.085, y0 + 0.108, zz]); b.add(new THREE.BoxGeometry(0.9, 0.012, 0.022), 0xffffff, 'glow', [0, 1.532, 0.235]);
      for (const [u, w, su, sw] of [[0.3, -1.15, 1, 1], [2.1, -1.15, -1, 1], [0.3, 1.25, 1, -1], [2.1, 1.25, -1, -1]]) { b.add(new THREE.BoxGeometry(0.008, 0.42, 0.055), 0xffffff, 'glow', [1.44, u + su * 0.21, w]); b.add(new THREE.BoxGeometry(0.008, 0.055, 0.36), 0xffffff, 'glow', [1.44, u + su * 0.028, w + sw * 0.21]); }
      const lit = b.build(unit).glow; lit.material = new THREE.MeshBasicMaterial({ color: 0xf09a28, toneMapped: false }); prp_T.stabLit = lit; lit.geometry.deleteAttribute('color'); lit.name = 'prp_stabLamps';
      d.add(AK.stencil('O2 STAB', { h: 0.052, color: '#e8e2d0' }), [-0.705, y0 + 0.12, zz - 0.175], [-H, 0, H]);
      d.build(unit);
    });
    safe('stab parts', () => {
      const p = wreckInterior.parts;
      swap(p.battery, batteryB(0.36, 0.24, 0.28, true));
      for (const [m, seed, stripe] of [[p.plateA, 5, COL.orange], [p.plateB, 14, null]]) { swap(m, plateGeo(0.9, 0.06, 1.2, { seed, stripe, tear: 0.16, curl: 0.05, dent: -0.012, color: COL.white })); m.material.side = THREE.DoubleSide; }
      const b = AK.batch();                                                                             // plug: prongs at −Y, ribbed grip, pull ring
      b.add(cyl(0.048, 0.048, 0.05, 8), COL.grey, 'paint', [0, -0.055, 0]); b.add(AK.cap(0.056, 0.062, 0.1, 8, 0.012), COL.orange, 'paint', [0, 0.015, 0]);
      for (const y of [-0.01, 0.03]) b.add(cyl(0.067, 0.067, 0.016, 8), COL.dark, 'paint', [0, y, 0]); b.add(tor(0.035, 0.01, 4, 8), COL.yellow, 'paint', [0, 0.085, 0]);
      swap(p.plug, b); cast(p.battery); for (const m of [p.plateA, p.plateB]) cast(m); cast(p.plug, false); p.cable.material = new THREE.MeshPhongMaterial({ color: 0x7a3a10, shininess: 10, side: THREE.DoubleSide });
      const bl = wreckInterior.beaconLamp, k = AK.batch();                                              // the emergency beacon gets a base and a cage, off the bulkhead
      k.add(cyl(0.12, 0.14, 0.1, 10), COL.dark, 'paint', [-0.1, 0, 0], [0, 0, H]); k.add(cyl(0.085, 0.085, 0.05, 10), COL.yellow, 'paint', [-0.045, 0, 0], [0, 0, H]);
      for (const a of [0, H]) k.add(tor(0.105, 0.009, 4, 8, PI), COL.grey, 'paint', [-0.03, 0, 0], [a, 0, -H]);
      k.build(bl, { cast: false });
    });

    // ============================================================
    // CARGO BAY — the brace, the hinged plate, the ram
    // ============================================================
    safe('brace', () => {
      // 0.22 square, 2.0 long, stretched ×1.25 along z by the puzzle: round parts are pre-squashed (q). Eyes at ±0.8 meet the Flyer's clevis pins.
      const b = AK.batch(), q = 0.8, A = (g, hex, p, r, s) => b.add(g, hex, 'paint', p, r, s), O = COL.orange;
      for (const s of [-1, 1]) { A(AK.rbox(0.22, 0.042, 1.96, 0.012), O, [0, s * 0.089, 0]); A(AK.rbox(0.034, 0.15, 1.5, 0.008), O, [s * 0.07, 0, 0]); }   // box girder: two flanges, two webs
      for (let k = -3; k <= 3; k++) A(rb(0.2, 0.145, 0.03), COL.orangeDk, [0, 0, k * 0.2]);           // diaphragms show as ribs on both sides
      for (const s of [-1, 1]) {
        A(AK.rbox(0.19, 0.15, 0.3, 0.015), COL.dark, [0, 0, s * 0.82]);
        A(cyl(0.085, 0.085, 0.226, 12), COL.grey, [0, 0, s * 0.8], null, [1, 1, q]); A(cyl(0.045, 0.045, 0.232, 10), COL.black, [0, 0, s * 0.8], null, [1, 1, q]);
        A(AK.rbox(0.226, 0.226, 0.05, 0.01), COL.white, [0, 0, s * 0.58]);
        for (const y of [-1, 1]) for (const x of [-1, 1]) ext_bolt(b, [x * 0.075, y * 0.11, s * 0.93], [y < 0 ? PI : 0, 0, 0], 0.016, COL.grey);
      }
      swap(s4.brace, b, mat({ shininess: 20 })); cast(s4.brace);
      const d = AK.decals(); for (const s of [-1, 1]) { d.add(AK.stencil('BRACE', { h: 0.08, color: '#f0ece0' }), [0, s * 0.1115, s * 0.1], [-s * H, 0, -H]); d.add(AK.stencil('', { h: 0.09, kind: 'stripes', ratio: 2 }), [0, s * 0.1115, -0.33], [-s * H, 0, H]); }
      d.build(s4.brace);
      // v0.27.0: once it is welded into the Flyer two pale clamp rings and three green tell-tales show where it went
      const k = AK.batch(); for (const s of [-1, 1]) { k.add(AK.rbox(0.27, 0.27, 0.07, 0.02), 0xb9ae98, 'glow', [0, 0, s * 0.42]); k.add(AK.rbox(0.285, 0.285, 0.03, 0.008), 0x3a3c40, 'glow', [0, 0, s * 0.42]); }
      for (const z of [-0.62, 0, 0.62]) for (const [x, y] of [[0.125, 0], [-0.125, 0], [0, 0.125], [0, -0.125]]) k.add(new THREE.BoxGeometry(x ? 0.03 : 0.05, y ? 0.03 : 0.05, 0.05), 0x5fe08a, 'glow', [x, y, z]);
      const mark = k.build(s4.brace).glow; mark.visible = false; mark.name = 'prp_braceMark'; prp_T.braceMark = mark;
      const prev = scene.onBeforeRender; scene.onBeforeRender = function (...a) { if (prev) prev.apply(this, a); if (prp_T.stabLit) prp_T.stabLit.material.color.setHex(wreckInterior.solved ? 0x4ff08a : 0xf09a28); if (mark.visible !== flyerRepair.installed) { mark.visible = flyerRepair.installed; s4.brace.material.emissive.setHex(mark.visible ? 0x2c1204 : 0); } };
      const g = plateGeo(0.85, 0.06, 1.05, { seed: 23, color: COL.bone, tear: 0, curl: 0, stripe: COL.red }), f = AK.batch();
      for (const z of [-0.36, 0.36]) { f.add(rb(0.15, 0.036, 0.09), COL.dark, 'paint', [-0.455, -0.012, z]); f.add(rb(0.03, 0.05, 0.13), COL.grey, 'paint', [-0.522, -0.006, z]); }   // two feet: it stands on these as the prop
      swap(s4.panel, prp_merge([[g, null], [geoOf(f), null]])); s4.panel.material.side = THREE.DoubleSide; cast(s4.panel);
    });
    safe('ram and plate', () => {
      const [pivot, hinge, outer, rod, foot, collar, pin, valve, stem] = braceV2.group.children, [plate, edge, r0, r1, r2] = pivot.children;
      const WID = 2.6, D = 2.2; let b = AK.batch(); const A = (g, hex, p, r, s) => b.add(g, hex, 'paint', p, r, s);
      // plate, drawn about its centre: skin above, a frame and foil lining below (seen when he lifts it)
      A(AK.rbox(WID, 0.055, D, 0.015), COL.mid, [0, 0.0275, 0]);
      for (const [x, w] of [[-1.115, 0.31], [-0.45, 0.76], [0.45, 0.76], [1.115, 0.31]]) for (const z of [-0.56, 0.44]) A(AK.rbox(w, 0.03, 0.92, 0.01), x === 0.45 && z > 0 ? COL.grey : 0x74777c, [x, 0.062, z]);
      for (const x of [-1.27, -0.45, 0.45, 1.27]) A(rb(0.06, 0.055, D - 0.02), COL.dark, [x, -0.0325, 0]);
      for (const z of [-1.06, -0.36, 0.36]) A(rb(WID - 0.02, 0.05, 0.06), COL.dark, [0, -0.03, z]);
      for (const x of [-0.86, 0, 0.86]) for (const [z, w] of [[-0.71, 0.6], [0, 0.6], [0.69, 0.56]]) A(rb(0.72, 0.02, w), 0x7a5a2a, [x, -0.008, z]);
      for (const x of [-0.35, 0.45]) A(rb(0.24, 0.024, 0.2), COL.dark, [x, 0.07, 0.93]);              // pads the lugs are welded to; the bent one leaves its scar
      swap(plate, b, mat());
      for (const r of [r0, r1, r2]) { b = AK.batch(); A(rb(0.075, 0.078, D - 0.2, 0.018), COL.dark, [0, 0, 0]); A(rb(0.17, 0.022, D - 0.26), COL.dark, [0, -0.012, 0]);
        for (let k = 0; k < 6; k++) for (const s of [-1, 1]) ext_bolt(b, [s * 0.062, -0.002, -0.85 + k * 0.34], null, 0.016, COL.grey); swap(r, b, mat()); }
      { const g = new THREE.BoxGeometry(WID + 0.02, 0.14, 0.12), u = g.attributes.uv; for (let i = 0; i < 24; i++) if (i < 8) u.setX(i, u.getX(i) * 0.09); g.parameters = edge.geometry.parameters; edge.geometry = g; }   // end caps were squeezing the whole stripe pattern into 12 cm
      b = AK.batch(); A(cyl(0.06, 0.06, WID + 0.2, 8), COL.grey, [0, 0, 0]); for (let k = 0; k < 7; k++) A(AK.cap(0.095, 0.095, 0.24, 9, 0.015), k % 2 ? COL.mid : COL.dark, [0, (k - 3) * 0.4, 0]);
      swap(hinge, b, mat());
      // lugs
      const good = pivot.children[5], bent = pivot.children[6];
      const lug = (b2, x, twist) => { b2.add(rb(0.2, 0.03, 0.13, 0.008), COL.yellow, 'paint', [x, 0.147, D - 0.05]);
        for (const s of [-1, 1]) if (!(twist && s > 0)) b2.add(rb(0.03, 0.08, 0.1, 0.008), COL.yellow, 'paint', [x + s * 0.075, 0.18, D - 0.05], [0, 0, s * 0.35]); };
      b = AK.batch(); lug(b, -0.35); b.add(tor(0.085, 0.032, 6, 14), COL.yellow, 'paint', [-0.35, 0.225, D - 0.05]); swap(good, b, mat({ emissive: 0x181000 }), true);
      b = AK.batch(); lug(b, 0.45, true); b.add(tor(0.085, 0.03, 6, 10, PI * 1.55), COL.yellow, 'paint', [0.46, 0.2, D - 0.03], [0.95, 0.5, 0.75], [1, 0.72, 1]); b.add(rb(0.012, 0.034, 0.12), COL.black, 'paint', [0.475, 0.149, D - 0.05], [0, 0.5, 0]);
      swap(bent, b, mat({ emissive: 0x181000 }), true);
      // ram: tube (stretched ~0.7 along Y in use), rod with an eye that meets the plate, base, collar
      b = AK.batch(); A(AK.cap(0.105, 0.11, 1.0, 14, 0.02), COL.red, [0, 0, 0]); for (const [y, h] of [[-0.42, 0.1], [0.44, 0.1], [0.1, 0.035]]) A(cyl(0.123, 0.123, h, 14), y === 0.1 ? COL.white : COL.dark, [0, y, 0]);
      A(rb(0.05, 0.62, 0.05), COL.grey, [0, 0, 0.119]); for (const y of [-0.28, 0.28]) A(rb(0.08, 0.06, 0.05), COL.dark, [0, y, 0.115]); swap(outer, b, mat({ shininess: 30, specular: 0x333333 }));
      b = AK.batch(); A(cyl(0.05, 0.05, 1.0, 10), 0xb4b9c0, [0, 0, 0]); A(AK.cap(0.085, 0.07, 0.13, 10, 0.015), COL.dark, [0, 0.44, 0]); swap(rod, b, mat({ shininess: 70, specular: 0x888888 }));
      b = AK.batch(); A(AK.rbox(0.42, 0.06, 0.42, 0.012), COL.dark, [0, -0.03, 0]); A(AK.rbox(0.3, 0.05, 0.3, 0.012), COL.mid, [0, 0.02, 0]); for (const s of [-1, 1]) { A(rb(0.04, 0.16, 0.2, 0.01), COL.mid, [s * 0.145, 0.1, 0]); for (const t of [-1, 1]) ext_bolt(b, [s * 0.175, 0, t * 0.175], null, 0.024, COL.grey); }
      A(cyl(0.03, 0.03, 0.36, 7), COL.grey, [0, 0.12, 0], [0, 0, H]); swap(foot, b, mat());
      b = AK.batch(); A(AK.cap(0.15, 0.15, 0.12, 12, 0.02), COL.dark, [0, 0, 0]); for (const s of [-1, 1]) A(cyl(0.055, 0.055, 0.06, 8), COL.yellow, [s * 0.155, 0, 0], [0, 0, H]); swap(collar, b, mat());
      // locking pin, axis Y: shank, shoulder, big pull ring
      b = AK.batch(); A(cyl(0.032, 0.026, 0.4, 8), COL.grey, [0, 0, 0]); A(cyl(0.05, 0.05, 0.03, 8), COL.yellow, [0, 0.19, 0]); A(tor(0.055, 0.013, 5, 10), COL.yellow, [0, 0.26, 0]); swap(pin, b, mat({ emissive: 0x2a1c00 }));
      // hand wheel, axis Z, and its stem with the valve body
      b = AK.batch(); A(tor(0.11, 0.024, 6, 16), COL.blue, [0, 0, 0]); for (const a of [0, H]) A(rb(0.2, 0.028, 0.022), COL.blue, [0, 0, 0], [0, 0, a]); A(cyl(0.035, 0.04, 0.05, 8), COL.grey, [0, 0, 0], [H, 0, 0]); swap(valve, b, mat({ emissive: 0x020a14 }));
      b = AK.batch(); A(cyl(0.022, 0.022, 0.28, 7), COL.grey, [0, 0, 0]); A(rb(0.1, 0.1, 0.1, 0.015), COL.mid, [0, -0.07, 0]); A(cyl(0.05, 0.05, 0.03, 8), COL.dark, [0, 0.0, 0]); swap(stem, b, mat());
      cast(plate); cast(outer); for (const m of [edge, r0, r1, r2, hinge, good, bent, rod, foot, collar, pin, valve, stem]) cast(m, false);
    });

    // ============================================================
    // ICE POCKET
    // ============================================================
    safe('ice', () => {
      const grp = s6.dishPivot.parent, gx = ICE_POCKET.x, gz = ICE_POCKET.z, G = (x, z) => shackletonScene.getGroundY(x, z), c = new THREE.Color(), v = new THREE.Vector3(), nm = new THREE.Vector3();
      const hash = (x, y, z, s) => { const q = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + s * 9.17) * 43758.5453; return q - Math.floor(q); };
      const crystals = grp.children.filter(m => m.material === s6.crystalMat);
      const M = s6.crystalMat; M.color.setHex(0xffffff); M.vertexColors = true; M.shininess = 90; M.specular = new THREE.Color(0x5a6a78);
      M.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { float ice = smoothstep(0.03, 0.14, vColor.b - vColor.r);                         // only the clean faces take the light in; dirt stays dirt
            float rim = 1.0 - abs(dot(normal, normalize(vViewPosition)));
            float lum = dot(totalEmissiveRadiance, vec3(0.2, 0.5, 0.3));
            vec3 pale = mix(vec3(lum) * vec3(0.72, 0.98, 1.2), totalEmissiveRadiance, 0.35);   // old ice: grey-blue, not neon
            totalEmissiveRadiance = pale * ice * clamp(vColor.b * 2.6, 0.0, 1.3) * (0.45 + 0.35 * smoothstep(0.08, 0.3, lum) + 0.9 * rim * rim); }`); };
      M.customProgramCacheKey = () => 'prp-ice'; M.needsUpdate = true;
      // paint by world-facing: grit settles on tops and at the foot, clean broken faces are pale blue
      const paint = (g, m, seed) => { const P = g.attributes.position, C = new Float32Array(P.count * 3), nq = new THREE.Matrix3().getNormalMatrix(m);
        for (let i = 0; i < P.count; i += 3) { const a = new THREE.Vector3().fromBufferAttribute(P, i), b = new THREE.Vector3().fromBufferAttribute(P, i + 1), e = new THREE.Vector3().fromBufferAttribute(P, i + 2);
          nm.copy(b).sub(a).cross(v.copy(e).sub(a)).normalize().applyMatrix3(nq).normalize(); const r = hash(a.x + b.x, a.y + e.y, b.z + e.z, seed);
          const up = Math.max(0, nm.y - 0.5), tone = 0.55 + 0.75 * r;                       // each face its own tone; grit blends across corners
          [a, b, e].forEach((p, k) => { v.copy(p).applyMatrix4(m); const low = v.y - G(v.x, v.z), n1 = hN(v.x * 1.0 - gx + 20, v.z + v.y * 1.7 - gz + 20, 3.1, 11), dirt = Math.max(0, 1 - low / 0.4) * 0.8 + up * 1.2 + Math.max(0, n1 - 0.45) * 2.6;
            c.setRGB(0.25, 0.335, 0.40).multiplyScalar(tone).lerp(grit, Math.min(0.94, dirt)); C[(i + k) * 3] = c.r; C[(i + k) * 3 + 1] = c.g; C[(i + k) * 3 + 2] = c.b; });}
        g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; };
      const grit = new THREE.Color(0x3d3934), hN = (u, w, f, s) => { const x = u * f, z = w * f, i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, h = (p, q) => hash(p, q, 1, s); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
      crystals.forEach((m, i) => {
        const R = ext_dice(400 + i * 31), r = m.geometry.parameters.radius, L = [], S = AK.batch();
        // v0.27.0: no round core. A lump is a sheaf of broken six-sided columns that all lean much the same way, with two flat slabs at the foot
        const nq = new THREE.Quaternion(); m.getWorldQuaternion(nq); nq.invert(); const eu = new THREE.Euler(), q2 = new THREE.Quaternion(), dir = R() * 6.28, lean = 0.25 + R() * 0.35;
        const put = (g0, x, y, z, a, b0, c0) => { q2.setFromEuler(eu.set(a, b0, c0, 'YXZ')).premultiply(nq); eu.setFromQuaternion(q2, 'XYZ'); v.set(x, y, z).applyQuaternion(nq); S.add(g0, 0xffffff, 'paint', [v.x, v.y, v.z], [eu.x, eu.y, eu.z]); eu.order = 'XYZ'; };
        // column: uneven hexagon, sheared top (one cleavage plane), foot buried
        const col = (w, h) => { const n = 6, P = [], sx = (R() - 0.5) * 1.1, sz = (R() - 0.5) * 1.1, rr = Array.from({ length: n }, () => w * (0.72 + R() * 0.5)), at = (j, y, k) => { const t = j / n * 6.283, x = Math.cos(t) * rr[j % n] * k, z = Math.sin(t) * rr[j % n] * k * 0.8; return [x, y == null ? h * 0.5 + x * sx + z * sz : y, z]; };
          for (let j = 0; j < n; j++) { const A = at(j, -h * 0.5, 1.12), B = at(j + 1, -h * 0.5, 1.12), D = at(j, null, 0.86), E = at(j + 1, null, 0.86); P.push(...A, ...E, ...B, ...A, ...D, ...E); if (j > 0 && j < n - 1) P.push(...at(0, null, 0.86), ...E, ...D); }
          const g0 = new THREE.BufferGeometry(); g0.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g0.computeVertexNormals(); return g0; };
        const n = 7; for (let k = 0; k < n; k++) { const c0 = k === 0, t = dir + k * 2.4, d2 = c0 ? 0 : r * (0.34 + 0.2 * R()), h = r * (c0 ? 2.0 : 1.7 - k * 0.13), w = r * (c0 ? 0.42 : 0.2 + R() * 0.16);
          put(col(w, h), Math.cos(t) * d2 + Math.cos(dir) * lean * r * 0.2, h * 0.5 - r * 0.92, Math.sin(t) * d2 + Math.sin(dir) * lean * r * 0.2, Math.sin(dir) * lean + (R() - 0.5) * 0.3, R() * 6, -Math.cos(dir) * lean + (R() - 0.5) * 0.3); }
        for (let k = 0; k < 2; k++) put(col(r * 0.62, r * 0.42), Math.cos(dir + 2 + k * 2) * r * 0.45, -r * 0.62, Math.sin(dir + 2 + k * 2) * r * 0.45, 0.2 + R() * 0.3, R() * 6, 0.2);
        const g = geoOf(S), PP = g.attributes.position; { let mx = 0; for (let k = 0; k < PP.count; k++) mx = Math.max(mx, v.fromBufferAttribute(PP, k).length()); const q = Math.min(1, r * 1.42 / mx); g.scale(q, q, q); }
        m.updateMatrixWorld(true); g.parameters = m.geometry.parameters; m.geometry = paint(g, m.matrixWorld, i); m.receiveShadow = true; void L;
      });
      // the deposit they stand in: a low bank of frozen dirt whose ragged edge dives under the dust
      const N = 22, X0 = -3.2, Z0 = -1.0, SZ = 4.6, Q = [];
      const hAt = (i, j) => { const u = X0 + i * SZ / N + (hash(i, j, 0, 3) - 0.5) * 0.1, w = Z0 + j * SZ / N + (hash(i, j, 0, 4) - 0.5) * 0.1, d2 = Math.hypot((u + 0.85) / 1.05, (w - 1.2) / 1.1);
        let y = 0.52 * Math.exp(-d2 * d2 * 2.2) + (hN(u, w, 1.6, 7) - 0.42) * 0.3 + (hN(u, w, 4.5, 8) - 0.5) * 0.09 - 0.22 * Math.max(0, d2 - 0.75);
        for (const m of crystals) { const p = m.position, r = m.geometry.parameters.radius, dd = Math.hypot(gx + u - p.x, gz + w - p.z) / (r * 1.25), top = p.y - G(p.x, p.z) - r * 0.05; y = Math.max(y, top * Math.exp(-dd * dd) - 0.05 + (hash(i, j, 5, 6) - 0.5) * 0.08); }   // it banks up under every lump
        { const q = Math.hypot(gx + u - s6.chunk.position.x, gz + w - s6.chunk.position.z); y = Math.min(y, 0.12 + Math.max(0, q - 0.45) * 1.3); } return [gx + u, G(gx + u, gz + w) + Math.max(-0.25, y), gz + w, y]; };
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = hAt(i, j), b = hAt(i, j + 1), e = hAt(i + 1, j + 1), f = hAt(i + 1, j); if (Math.max(a[3], b[3], e[3]) > -0.04) Q.push(...a.slice(0, 3), ...b.slice(0, 3), ...e.slice(0, 3)); if (Math.max(a[3], e[3], f[3]) > -0.04) Q.push(...a.slice(0, 3), ...e.slice(0, 3), ...f.slice(0, 3)); }
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); bg.computeVertexNormals();
      { const P = bg.attributes.position, C = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), r = hash(Math.round(x * 50), Math.round(z * 50), 2, 1), k = Math.max(0, Math.min(1, (hN(x - gx + 9, z - gz + 9, 2.3, 5) + (r - 0.5) * 0.3 - 0.44) * 4));
        c.setHex(0x34312e).lerp(new THREE.Color().setRGB(0.27, 0.32, 0.365), k).multiplyScalar(0.85 + r * 0.3); C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; } bg.setAttribute('color', new THREE.BufferAttribute(C, 3)); }
      const bank = new THREE.Mesh(bg, M); bank.receiveShadow = true; bank.name = 'prp_iceBank'; grp.add(bank); prp_T.bank = bank;

      // the ridge and the shading boulder take the same rock as every other boulder
      for (const m of grp.children) if (m.geometry && m.geometry.type === 'CircleGeometry') m.visible = false;      // painted shade at footing 3: the boulder's real shadow already covers the pad, and the blob showed grey inside it
      const ridge = rockify(new THREE.MeshPhongMaterial({ shininess: 0, color: 0x2b2a29, flatShading: true }));
      for (const m of grp.children) if (m.isMesh && m.material.map && m.material.bumpMap) m.material = ridge;
      // the chunk he carries: same rock, but its grain is fixed to the stone, not to the world, so it doesn't crawl in his hands
      const cm = rockify(new THREE.MeshPhongMaterial({ shininess: 0, color: 0x35322f, flatShading: true })), rk = cm.onBeforeCompile, key = cm.customProgramCacheKey();
      cm.onBeforeCompile = (sh) => { rk(sh); sh.vertexShader = sh.vertexShader.replace('vRockPos = (modelMatrix * mnW).xyz;', 'vRockPos = mat3(modelMatrix) * transformed;'); };
      cm.customProgramCacheKey = () => key + '-carried';
      const cg = mn_rocks[2].clone(); cg.computeBoundingBox(); { const bb = cg.boundingBox, s = bb.getSize(new THREE.Vector3()), o = bb.getCenter(new THREE.Vector3()); cg.translate(-o.x, -o.y, -o.z); cg.scale(1.06 / s.x, 0.98 / s.y, 1.06 / s.z); }
      cg.parameters = s6.chunk.geometry.parameters; s6.chunk.geometry = cg; s6.chunk.material = cm; s6.chunk.receiveShadow = true;
    });
    safe('ice kit', () => {
      const grp = s6.dishPivot.parent, gy0 = s6.socket.position; let b;
      const A = (g, hex, p, r, s) => b.add(g, hex, 'paint', p, r, s);
      swap(s6.batt, batteryB(0.4, 0.3, 0.32, false));
      // socket: a tray with guides and two copper contacts
      b = AK.batch(); A(AK.rbox(0.5, 0.14, 0.4, 0.02), COL.mid, [0, -0.05, 0]); A(rb(0.42, 0.02, 0.33), COL.black, [0, 0.022, 0]);
      for (const s of [-1, 1]) { A(rb(0.035, 0.12, 0.38), COL.orange, [s * 0.228, 0.06, 0]); A(new THREE.BoxGeometry(0.07, 0.02, 0.12), 0xb07a3a, [s * 0.12, 0.032, 0]); for (const t of [-1, 1]) A(rb(0.1, 0.03, 0.08), COL.dark, [s * 0.25, -0.1, t * 0.17]); }
      A(rb(0.1, 0.09, 0.05), COL.dark, [-0.12, -0.03, -0.22]);
      swap(s6.socket, b);
      // reflector: tripod mast with the motor on top; the pole used to run up in front of the dish
      const dish = s6.dishPivot.children[0], P = s6.dishPivot.position, pole = grp.children.find(m => m.isMesh && m.geometry.type === 'CylinderGeometry' && m.position.x === P.x && m.position.z === P.z);
      b = AK.batch(); A(cyl(0.05, 0.065, 1.0, 9), COL.grey, [0, -0.3, 0]); A(AK.cap(0.13, 0.15, 0.22, 10, 0.02), COL.dark, [0, 0.27, 0]); A(cyl(0.155, 0.155, 0.04, 10), COL.orange, [0, 0.25, 0]);
      for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5, x = Math.cos(a), z = Math.sin(a); ext_tube(b, [x * 0.05, -0.2, z * 0.05], [x * 0.44, -0.78, z * 0.44], 0.028, COL.mid, 'paint', { n: 6 }); A(cyl(0.085, 0.1, 0.05, 7), COL.dark, [x * 0.44, -0.785, z * 0.44]); }
      { const s = gy0, o = pole.position; ext_pipe(b, [[0.1, 0.22, 0.09], [0.24, 0.0, 0.2], [0.3, -0.6, 0.2], [s.x - o.x - 0.12, s.y - o.y - 0.02, s.z - o.z - 0.24]], 0.018, COL.orange, 'paint', 9, 5); }
      swap(pole, b);
      // dish and yoke, drawn in the pivot's space: it faces +X
      b = AK.batch(); dish.updateMatrix(); const B = [[0, 0.10], [0.2, 0.085], [0.4, 0.035], [0.565, -0.045], [0.61, -0.045], [0.6, -0.02], [0.42, 0.07], [0.2, 0.125], [0, 0.14]], seg = 12;
      for (let k = 0; k < seg; k++) { const f = AK.lathe(B.slice(0, 4), 1, k * PI * 2 / seg, PI * 2 / seg); A(f, k % 2 ? 0x9aa3ad : 0xb2b8be, [0.2, 0, 0], [0, 0, H]); }
      A(AK.lathe(B.slice(3), seg), COL.dark, [0.2, 0, 0], [0, 0, H]);
      A(cyl(0.05, 0.07, 0.06, 8), COL.orange, [0.1, 0, 0], [0, 0, H]);
      A(rb(0.1, 0.05, 0.5, 0.01), COL.mid, [0.0, -0.09, 0]); for (const s of [-1, 1]) { A(rb(0.06, 0.16, 0.05), COL.mid, [0.01, -0.03, s * 0.24]); ext_tube(b, [0.01, 0.03, s * 0.24], [0.14, 0.02, s * 0.4], 0.02, COL.grey, 'paint', { n: 5 }); } A(rb(0.14, 0.1, 0.16), COL.mid, [0, 0, 0]);
      swap(dish, b, mat({ shininess: 70, specular: 0x9a9a9a, side: THREE.DoubleSide }), true);
      // footings: a levelled steel pad with three foot cups; the yellow mark on top stays bright
      b = AK.batch(); A(AK.lathe([[0.3, -0.14], [0.48, -0.09], [0.46, 0.0], [0.40, 0.055], [0.33, 0.055], [0.3, 0.04], [0, 0.04]], 10), 0x6a6862, [0, 0, 0]);
      for (let k = 0; k < 3; k++) { const a = k * 2.094, x = Math.cos(a), z = Math.sin(a); A(AK.lathe([[0.08, 0], [0.07, 0.04], [0.045, 0.045], [0.03, 0.02]], 8), COL.dark, [x * 0.33, 0.03, z * 0.33]); ext_bolt(b, [Math.cos(a + 1.05) * 0.365, 0.054, Math.sin(a + 1.05) * 0.365], null, 0.032, COL.grey); }
      const padG = geoOf(b), padM = mat({ shininess: 4 }), ring = [];
      for (let k = 0; k < 3; k++) { const g = new THREE.RingGeometry(0.2, 0.25, 7, 1, k * 2.094 + 0.35, 1.4).rotateX(-H); ring.push(g.toNonIndexed()); }
      ring.push(new THREE.BoxGeometry(0.3, 0.012, 0.05).translate(-0.02, 0, 0).toNonIndexed(), new THREE.CylinderGeometry(0.07, 0.07, 0.012, 3).rotateY(H).translate(0.13, 0, 0).toNonIndexed());   // arrow to the sun
      const mk = []; for (const g of ring) mk.push(...g.attributes.position.array); const markG = new THREE.BufferGeometry(); markG.setAttribute('position', new THREE.Float32BufferAttribute(mk, 3)); markG.computeVertexNormals();
      for (const m of grp.children) { const q = m.isMesh && m.geometry.parameters; if (!q) continue;
        if (q.radiusTop === 0.42 && q.radiusBottom === 0.48) { m.geometry = padG; m.material = padM; } else if (m.geometry.type === 'BoxGeometry' && q.width === 0.5 && q.height === 0.02) m.geometry = markG; }
      // survey mirror: braced tripod, yoke, framed glass
      const mir = iceV2.mirror, [l0, l1, l2, piv] = mir.children, [face, back] = piv.children;
      b = AK.batch(); A(cyl(0.035, 0.035, 0.36, 8), COL.grey, [0, 0.62, 0]); A(AK.cap(0.075, 0.085, 0.1, 8, 0.015), COL.orange, [0, 0.72, 0]); A(cyl(0.012, 0.03, 0.06, 6), COL.dark, [0, 0.42, 0]);
      for (let k = 0; k < 3; k++) { const a = k * 2.094, x = Math.cos(a), z = Math.sin(a); ext_tube(b, [x * 0.06, 0.7, z * 0.06], [x * 0.2, 0.36, z * 0.2], 0.03, COL.bone, 'paint', { n: 6 }); ext_tube(b, [x * 0.19, 0.4, z * 0.19], [x * 0.33, 0.04, z * 0.33], 0.02, COL.grey, 'paint', { n: 6, caps: 1 });
        A(cyl(0.042, 0.042, 0.05, 7), COL.dark, [x * 0.2, 0.38, z * 0.2]); ext_tube(b, [x * 0.2, 0.38, z * 0.2], [0, 0.46, 0], 0.011, COL.mid, 'paint', { n: 4 }); }
      swap(l0, b, mat(), true); l1.visible = l2.visible = false;
      b = AK.batch(); const yB = -0.53;                                                                  // back shell, frame and yoke, in the pivot's space
      A(rb(0.05, 0.95, 1.15, 0.015), COL.bone, [-0.058, 0, 0]); for (const s of [-1, 1]) { A(rb(0.1, 0.045, 1.17), COL.dark, [-0.005, s * 0.4625, 0]); A(rb(0.1, 0.88, 0.045), COL.dark, [-0.005, 0, s * 0.5625]);
        A(rb(0.05, 0.6, 0.035), COL.orange, [-0.02, yB + 0.28, s * 0.615]); A(cyl(0.055, 0.055, 0.05, 8), COL.grey, [-0.02, 0, s * 0.625], [H, 0, 0]); A(rb(0.035, 0.86, 0.06), COL.mid, [-0.095, 0, s * 0.3]); }
      A(rb(0.06, 0.05, 1.27, 0.012), COL.orange, [-0.02, yB, 0]); A(cyl(0.05, 0.05, 0.08, 8), COL.dark, [0, -0.54, 0]); A(rb(0.04, 0.05, 0.36), COL.dark, [-0.13, 0.02, 0]); for (const s of [-1, 1]) A(rb(0.05, 0.05, 0.04), COL.dark, [-0.11, 0.02, s * 0.16]);
      swap(back, b, mat(), true);
      // the glass: a painted reflection (black sky, a far ridge, grey dust, a slant of glare), two panes
      const Pp = [], Cc = [], q = new THREE.Color(), tri = (pts, hex) => { q.set(hex); for (const p of pts) { Pp.push(p[2] || 0.026, p[0], -p[1]); Cc.push(q.r, q.g, q.b); } }, quad = (z0, z1, y0, y1, y2, y3, hex) => { tri([[y0, z0], [y1, z1], [y3, z1]], hex); tri([[y0, z0], [y3, z1], [y2, z0]], hex); };
      const HZ2 = [-0.02, 0.03, 0.0, 0.07, 0.04, 0.1, 0.05, 0.02, -0.01], zz = (i) => -0.54 + i * 0.135;
      for (let i = 0; i < 8; i++) { const a = HZ2[i], e = HZ2[i + 1]; quad(zz(i), zz(i + 1), -0.44, -0.44, -0.22, -0.2, 0x6d6b67); quad(zz(i), zz(i + 1), -0.22, -0.2, a - 0.06, e - 0.06, 0x8f8c86); quad(zz(i), zz(i + 1), a - 0.06, e - 0.06, a, e, 0x4a4a4c); quad(zz(i), zz(i + 1), a, e, 0.22, 0.22, 0x26303e); quad(zz(i), zz(i + 1), 0.22, 0.22, 0.44, 0.44, 0x151b26); }
      for (const [z0, w] of [[-0.34, 0.13], [-0.14, 0.05]]) { tri([[-0.44, z0, 0.029], [-0.44, z0 + w, 0.029], [0.44, z0 + w + 0.42, 0.029]], 0xb9c8d6); tri([[-0.44, z0, 0.029], [0.44, z0 + w + 0.42, 0.029], [0.44, z0 + 0.42, 0.029]], 0xb9c8d6); }
      const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); fg.computeVertexNormals(); fg.parameters = face.geometry.parameters;
      face.geometry = fg; face.material = mat({ shininess: 140, specular: 0xffffff, side: THREE.DoubleSide, emissive: 0x0a0d12 }); face.castShadow = false;
    });

    // ============================================================
    // LOOSE HULL PLATES round the wreck and the Flyer: one mesh, same places
    // ============================================================
    safe('loose plates', () => {
      const L = [], sh = [], old = [], up = new THREE.Matrix4(), fl = new THREE.Matrix4().makeRotationX(PI);
      for (const m of scene.children) { const q = m.isMesh && m.geometry.type === 'BoxGeometry' && m.geometry.parameters, hx = q && m.material.color && m.material.color.getHex();
        if (q && (hx === 0xc8c8cc && q.height >= 0.05 && q.height <= 0.12 || hx === 0x9a9aa0 && q.height === 0.05 && q.width === 0.9)) old.push(m); }
      old.forEach((m, i) => { const q = m.geometry.parameters, R = ext_dice(900 + i * 53), flip = R() < 0.4, w = Math.max(q.width, q.depth), d = Math.min(q.width, q.depth);
        const g = plateGeo(w, Math.max(0.075, q.height), d, { lite: true, seed: 40 + i * 7, tear: w * (0.1 + R() * 0.13), curl: (flip ? -1 : 1) * (0.05 + R() * 0.16), dent: (R() - 0.6) * 0.05, color: [COL.white, COL.bone, 0x8b8880, COL.grey][i % 4], stripe: i % 5 === 2 ? COL.orange : i % 7 === 3 ? 0x26272b : null });
        m.updateMatrixWorld(true); const M4 = m.matrixWorld.clone(); if (q.depth > q.width) M4.multiply(up.makeRotationY(H)); if (flip) M4.multiply(fl); L.push([g, M4]); sh.push(...new THREE.BoxGeometry(w * 0.92, 0.05, d * 0.96).translate(-w * 0.03, 0, 0).toNonIndexed().applyMatrix4(M4).attributes.position.array); });
      const me = new THREE.Mesh(prp_merge(L), mat({ side: THREE.DoubleSide, shininess: 8 })); ext_castWith(me, sh); me.receiveShadow = true; me.name = 'prp_loosePlates'; scene.add(me);
      for (const m of old) scene.remove(m); prp_T.loose = old.length; prp_T.looseMesh = me;
    });
  })();
