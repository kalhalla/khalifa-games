  // ============================================================
  // EXTERIOR HELPERS (v0.26.0) — small builders shared by the crates,
  // Flyer, hull and O₂ station. All of them feed AK.batch(), so however
  // many bolts and pipes a thing has, it stays a handful of draw calls.
  // ============================================================
  const EXT = { white: 0xb3b0a7, bone: 0x9d998f, grey: 0x85888e, mid: 0x5b5e65, dark: 0x303238, black: 0x141518,
    orange: 0xc4501a, red: 0xa83220, amber: 0xe0a040, foil: 0xb98a3c, copper: 0x8a5a34, primer: 0x6d6f58 };
  const EXT_SUN = EXT;   // the same palette under a second name, for builders that shade it locally
  // own small seeded dice (never Math.random: it would move everything placed later)
  function ext_dice(seed) { let q = seed || 1; return () => (q = q * 16807 % 2147483647) / 2147483647; }
  // bevelled box, or a plain one where the bevel would be under 1 cm and never seen (44 against 12 triangles)
  function ext_rb(w, h, d, b) { return Math.min(w, h, d) < 0.05 ? new THREE.BoxGeometry(w, h, d) : AK.rbox(w, h, d, b); }
  const _extUp = new THREE.Vector3(0, 1, 0);
  function ext_between(p0, p1) {
    const a = new THREE.Vector3(...p0), d = new THREE.Vector3(...p1).sub(a), len = d.length();
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(_extUp, d.clone().normalize()));
    return { len, r: [e.x, e.y, e.z], at: (t) => [a.x + d.x * t, a.y + d.y * t, a.z + d.z * t] };
  }
  // straight tube; o.collars puts a clamp ring near each end
  function ext_tube(b, p0, p1, r, hex, fin, o) {
    o = o || {}; const k = ext_between(p0, p1), n = o.n || 8;
    b.add(new THREE.CylinderGeometry(o.r1 || r, r, k.len, n, 1, !o.caps), hex, fin || 'metal', k.at(0.5), k.r);
    if (o.collars) for (const t of [o.inset || 0.13, k.len - (o.inset || 0.13)]) b.add(AK.lathe([[r * 0.98, -r * 0.55], [r * 1.32, -r * 0.4], [r * 1.32, r * 0.4], [r * 0.98, r * 0.55]], Math.min(n, 7)), o.collar || EXT.mid, o.collarFin || 'metal', k.at(t / k.len), k.r);
  }
  function ext_pipe(b, pts, r, hex, fin, seg, n) {
    b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg || 10, r, n || 5, false), hex, fin || 'cloth');
  }
  // v0.27.0: AK.batch with cheap shadows. The sun's shadow map used to redraw every bolt and
  // hose (about 60,000 triangles a frame, whichever way he looked). Now each piece also leaves a
  // plain stand-in (box, four-sided rod, eight-sided drum) or, if thin or small, nothing. The
  // stand-ins hide at the end of the paint mesh's buffer: only the shadow pass draws them.
  // u: metres per unit of the group it is built in (the hull is scaled x2).
  function ext_proxy(geo, u) {
    const t = geo.type, q = geo.parameters || {}; if (geo.userData.noCast) return null;
    if (t === 'ConeGeometry' || t === 'CircleGeometry' || t === 'PlaneGeometry') return null;
    if (t === 'TorusGeometry') return q.radius * u > 0.6 ? new THREE.TorusGeometry(q.radius, q.tube, 3, 18, q.arc) : null;
    if (t === 'TubeGeometry') return q.radius * u < 0.025 ? null : new THREE.TubeGeometry(q.path, Math.max(4, q.tubularSegments >> 1), q.radius, 3, false);
    if (t === 'ExtrudeGeometry') return geo;
    geo.computeBoundingBox(); const bb = geo.boundingBox, z = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()), o = [z.x, z.y, z.z].sort((a, b) => a - b).map(v => v * u);
    if (o[2] < 0.22 || o[1] < 0.05) return null;
    if (t === 'SphereGeometry') return z.y < z.x * 0.7 ? null : new THREE.SphereGeometry(o[2] / u * 0.48, 6, 4).translate(c.x, c.y, c.z);
    if (t === 'CylinderGeometry') return new THREE.CylinderGeometry(q.radiusTop, q.radiusBottom, q.height * 0.99, q.radiusBottom * u < 0.14 ? 4 : 7, 1, q.radiusBottom * u < 0.14).translate(c.x, c.y, c.z);
    if (t === 'LatheGeometry') return Math.abs(z.x - z.z) > 0.2 * z.x ? null : z.y < z.x * 0.25 && z.x * u < 0.5 ? null : new THREE.LatheGeometry(q.points.length > 6 ? q.points.filter((p, i) => i % 2 === 0 || i === q.points.length - 1) : q.points, 7).scale(0.98, 1, 0.98);
    const k = (v) => Math.max(v * 0.5, v - 0.02 / u); return new THREE.BoxGeometry(k(z.x), k(z.y), k(z.z)).translate(c.x, c.y, c.z);
  }
  // put plain shapes (position triples) behind a mesh's own triangles, for the shadow pass only
  function ext_castWith(me, tris) {
    const g = me.geometry, n0 = g.attributes.position.count, n = tris.length / 3; if (!n) { me.castShadow = false; return; }
    for (const k in g.attributes) { const a = g.attributes[k], o = new Float32Array((n0 + n) * a.itemSize); o.set(a.array); if (k === 'position') o.set(tris, n0 * 3); g.setAttribute(k, new THREE.BufferAttribute(o, a.itemSize)); }
    g.setDrawRange(0, n0); me.castShadow = true; me.onBeforeShadow = () => g.setDrawRange(n0, n); me.onAfterShadow = () => g.setDrawRange(0, n0);
  }
  function ext_batch(u) {
    const b = AK.batch(), sh = AK.batch(); let any = false; u = u || 1;
    const api = { frame(...a) { b.frame(...a); sh.frame(...a); return api; }, add(geo, hex, fin, p, r, s) { b.add(geo, hex, fin, p, r, s);
        if (fin !== 'glow') { const q = ext_proxy(geo, u); if (q) { sh.add(q, 0, 'paint', p, r, s); any = true; } } return api; },
      build(parent, o) { const out = b.build(parent, Object.assign({}, o, { cast: false })), me = out.paint || out.metal || out.cloth; if (any && me && !(o && o.cast === false)) ext_castWith(me, sh.build(null).paint.geometry.attributes.position.array); return out; } };
    return api;
  }
  // bolt head along +Y, base at 0, radius 1 (scale it): a low six-sided dome, 6 triangles
  const ext_boltG = new THREE.ConeGeometry(1, 0.6, 6, 1, true).translate(0, 0.3, 0);
  function ext_bolt(b, p, r, s, hex) { b.add(ext_boltG, hex || EXT.mid, 'metal', p, r, s); }

  // ============================================================
  // CARGO CRATES — hinged, latched, stencilled transit cases.
  // ============================================================
  const CRATE_SIZE = 0.8;

  // The colour plate on a crate's face: number and contents. Only this
  // plate glows when he comes near (see the proximity glow code).
  function makeCrateLabelTexture(label, accentColor) {
    const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 256;
    const ctx = canvas.getContext('2d'), R = ext_dice(97 + label.length * 31 + accentColor % 997);
    const hex = '#' + accentColor.toString(16).padStart(6, '0');
    ctx.fillStyle = '#b9b5aa'; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = hex; ctx.fillRect(0, 0, 256, 58); ctx.fillRect(0, 226, 256, 30);
    ctx.fillStyle = '#1b1c1f'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 52px "Arial Narrow", Arial, sans-serif'; ctx.fillText(label, 128, 132, 232);
    ctx.font = 'bold 26px Arial, sans-serif'; ctx.fillText('KHAL', 128, 32); ctx.fillText('THIS WAY UP', 128, 190, 220);
    for (let i = 0; i < 260; i++) { ctx.fillStyle = R() < 0.5 ? 'rgba(90,84,74,0.35)' : 'rgba(190,186,176,0.5)'; ctx.fillRect(R() * 256, R() * 256, 1 + R() * 7, 1 + R() * 2.5); }
    return new THREE.CanvasTexture(canvas);
  }

  // One case into a batch, centred on p (0.8 m cube, same outside size as before).
  function ext_crateInto(b, d, p, ry, accent, label) {
    const S = CRATE_SIZE; b.frame(p, [0, ry || 0, 0]);
    b.add(ext_rb(S * 0.95, S * 0.62, S * 0.95, 0.03), 0x65625b, 'paint', [0, -0.09, 0]);
    b.add(ext_rb(S * 0.95, 0.155, S * 0.95, 0.035), 0x55534d, 'paint', [0, 0.313, 0]);         // lid: it faces the sun, so it is painted well down
    b.add(new THREE.BoxGeometry(S * 0.9, 0.05, S * 0.9), EXT.black, 'paint', [0, 0.226, 0]);             // seal, a dark shadow line
    b.add(new THREE.BoxGeometry(S * 0.965, 0.05, S * 0.965), accent, 'paint', [0, 0.195, 0]);             // colour band
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      b.add(ext_rb(0.1, 0.12, 0.1, 0.02), EXT.dark, 'paint', [sx * 0.355, 0.342, sz * 0.355]);  // corner bumpers
      b.add(new THREE.BoxGeometry(0.1, 0.13, 0.1), EXT.dark, 'paint', [sx * 0.355, -0.337, sz * 0.355]);
      b.add(new THREE.BoxGeometry(0.05, 0.5, 0.05), EXT.mid, 'metal', [sx * 0.372, -0.06, sz * 0.372]);
    }
    for (const sx of [-0.2, 0.2]) {
      b.add(ext_rb(0.075, 0.13, 0.03, 0.008), EXT.grey, 'metal', [sx, 0.225, 0.392]);           // latches in front
      b.add(ext_rb(0.045, 0.05, 0.03, 0.008), EXT.orange, 'paint', [sx, 0.19, 0.406]);
      b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 6), EXT.grey, 'metal', [sx, 0.225, -0.392], [0, 0, Math.PI / 2]);   // hinges behind
    }
    for (const sx of [-1, 1]) {                                                                   // carry handles
      b.add(ext_rb(0.02, 0.14, 0.32, 0.006), EXT.dark, 'paint', [sx * 0.381, 0.03, 0]);
      b.add(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 6), EXT.grey, 'metal', [sx * 0.396, 0.03, 0], [Math.PI / 2, 0, 0]);
      b.add(ext_rb(0.012, 0.3, 0.05, 0.004), EXT.mid, 'metal', [sx * 0.384, -0.2, 0.2]); b.add(ext_rb(0.012, 0.3, 0.05, 0.004), EXT.mid, 'metal', [sx * 0.384, -0.2, -0.2]);
    }
    b.add(ext_rb(0.44, 0.02, 0.44, 0.008), new THREE.Color(accent).multiplyScalar(0.55).getHex(), 'paint', [0, 0.392, 0]);                    // lid pad
    b.frame(null);
    if (d && label) {
      const c = Math.cos(ry || 0), s = Math.sin(ry || 0), put = (g, x, y, z, r) => d.add(g, [p[0] + x * c + z * s, p[1] + y, p[2] - x * s + z * c], r);
      put(AK.stencil(label, { h: 0.15 }), 0, 0.01, 0.392, [0, ry || 0, 0]); put(AK.stencil('KHAL', { h: 0.07 }), -0.2, -0.17, 0.392, [0, ry || 0, 0]);
      put(AK.stencil('', { h: 0.08, kind: 'bar' }), 0.2, -0.17, 0.392, [0, ry || 0, 0]);
      put(AK.stencil(label, { h: 0.15 }), 0, 0.01, -0.392, [0, (ry || 0) + Math.PI, 0]);
      put(AK.stencil(label, { h: 0.12 }), 0, 0.406, 0, [-Math.PI / 2, 0, ry || 0]);
    }
  }

  function buildCrate(label, accentColor) {
    const g = new THREE.Group(), b = ext_batch();
    ext_crateInto(b, null, [0, 0, 0], 0, accentColor); b.build(g);
    const labelTex = makeCrateLabelTexture(label, accentColor);
    // Emissive starts black; the proximity-glow code in the gameplay loop
    // ramps it when the player is near, through userData.labelMat.
    const labelMat = new THREE.MeshLambertMaterial({ map: labelTex, emissive: new THREE.Color(0x000000), emissiveMap: labelTex, emissiveIntensity: 0 });
    const pl = new THREE.PlaneGeometry(0.36, 0.36), P = [], U = [];
    for (const [z, r] of [[0.394, 0], [-0.394, Math.PI]]) { const q = pl.toNonIndexed().rotateY(r).translate(0, -0.03, z); P.push(...q.attributes.position.array); U.push(...q.attributes.uv.array); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); lg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); lg.computeVertexNormals();
    const lm = new THREE.Mesh(lg, labelMat); lm.receiveShadow = true; g.add(lm);
    g.userData.labelMat = labelMat;
    return g;
  }

