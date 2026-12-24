  // ============================================================
  // ART KIT (v0.26.0) — shared by every art part, so the suit, robots,
  // ship and station look made by the same people. Lit like the rest of
  // the game (Phong, no textures except one shared stencil atlas).
  //   AK.C           palette (hex)
  //   AK.rbox / AK.cap / AK.lathe   bevelled shapes
  //   AK.batch()     merges many pieces into ONE mesh per finish
  //   AK.stencil()   lettering, stripes and signs from one atlas
  // ============================================================
  const AK = (function () {
    const C = { white: 0xd9d6cf, bone: 0xc4bfb4, grey: 0x8d9096, mid: 0x5d6067, dark: 0x34363c, black: 0x17181b, rubber: 0x232428,
      red: 0xb5301f, orange: 0xd8691e, amber: 0xf0b04a, yellow: 0xe0b838, blue: 0x2f7fb8, steel: 0xa9adb4, brass: 0x9a7a45, cyan: 0x9fe6ff, warm: 0xffcf8a };
    // finishes: paint (matt), metal (soft highlight), gloss (visor, glass), glow (unlit)
    const finish = {
      paint: new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 6, specular: 0x101010 }),
      metal: new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 38, specular: 0x4a4a4a }),
      gloss: new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: false, shininess: 120, specular: 0xb0b8c0 }),
      cloth: new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: false, shininess: 0 }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    };
    // Box with bevelled edges: the bevel catches the sun as a thin bright line. b = bevel size. 44 triangles.
    function rbox(w, h, d, b) {
      b = Math.min(b == null ? 0.1 * Math.min(w, h, d) : b, w * 0.49, h * 0.49, d * 0.49);
      const X = w / 2, Y = h / 2, Z = d / 2, x = X - b, y = Y - b, z = Z - b, P = [];
      const q = (a, c, e, f) => P.push(...a, ...c, ...e, ...a, ...e, ...f);
      const face = (n, a, c, e, f) => {           // wind outward whatever order the corners come in
        const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]];
        const k = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2];
        if (k > 0) q(a, c, e, f); else q(a, f, e, c); };
      for (const s of [-1, 1]) {
        face([s, 0, 0], [s * X, -y, -z], [s * X, y, -z], [s * X, y, z], [s * X, -y, z]);
        face([0, s, 0], [-x, s * Y, -z], [x, s * Y, -z], [x, s * Y, z], [-x, s * Y, z]);
        face([0, 0, s], [-x, -y, s * Z], [x, -y, s * Z], [x, y, s * Z], [-x, y, s * Z]);
        for (const t of [-1, 1]) {
          face([s, t, 0], [s * X, t * y, -z], [s * X, t * y, z], [s * x, t * Y, z], [s * x, t * Y, -z]);
          face([s, 0, t], [s * X, -y, t * z], [s * X, y, t * z], [s * x, y, t * Z], [s * x, -y, t * Z]);
          face([0, s, t], [-x, s * Y, t * z], [x, s * Y, t * z], [x, s * y, t * Z], [-x, s * y, t * Z]);
          for (const r of [-1, 1]) {
            const a = [s * X, t * y, r * z], c = [s * x, t * Y, r * z], e = [s * x, t * y, r * Z];
            const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [e[0] - a[0], e[1] - a[1], e[2] - a[2]];
            const k = (u[1] * v[2] - u[2] * v[1]) * s + (u[2] * v[0] - u[0] * v[2]) * t + (u[0] * v[1] - u[1] * v[0]) * r;
            if (k > 0) P.push(...a, ...c, ...e); else P.push(...a, ...e, ...c);
          }
        }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
    }
    // Cylinder with chamfered ends, along Y. r0 top, r1 bottom.
    function cap(r0, r1, h, n, b) { b = b == null ? Math.min(r0, r1, h) * 0.18 : b;
      return lathe([[0, -h / 2], [r1 - b, -h / 2], [r1, -h / 2 + b], [r0, h / 2 - b], [r0 - b, h / 2], [0, h / 2]], n || 10); }
    function lathe(pts, n, a0, a1) { return new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[0], 1e-4), p[1])), n || 12, a0 || 0, a1 == null ? Math.PI * 2 : a1); }

    // ── batch ── add(geo, hex, finish, [x,y,z], [rx,ry,rz], scale | [sx,sy,sz]); mesh = b.build(parent) → one mesh per finish used.
    // Winding is repaired for mirrored scales. opts: { cast, receive } default true.
    const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
    function batch() {
      const bins = {}; let frameM = null;
      const api = {
        // everything added after this is placed inside the given frame (null = none)
        frame(p, r, s) { frameM = p ? new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r || [0, 0, 0]))), new THREE.Vector3(...(Array.isArray(s) ? s : [s || 1, s || 1, s || 1]))) : null; return api; },
        add(geo, hex, fin, p, r, s) {
          _p.set(...(p || [0, 0, 0])); _q.setFromEuler(_e.set(...(r || [0, 0, 0]))); if (Array.isArray(s)) _s.set(...s); else _s.setScalar(s == null ? 1 : s);
          const m = new THREE.Matrix4().compose(_p, _q, _s); if (frameM) m.premultiply(frameM);
          let g = geo.index ? geo.toNonIndexed() : geo.clone(); if (!g.attributes.normal) g.computeVertexNormals();
          g.applyMatrix4(m);
          const n = g.attributes.position.count, P = g.attributes.position.array, N = g.attributes.normal.array;
          if (m.determinant() < 0) for (let i = 0; i < n; i += 3) for (let k = 0; k < 3; k++) { let a = (i + 1) * 3 + k, b = (i + 2) * 3 + k, t = P[a]; P[a] = P[b]; P[b] = t; t = N[a]; N[a] = N[b]; N[b] = t; }
          const col = new Float32Array(n * 3); _c.set(hex); for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
          (bins[fin || 'paint'] = bins[fin || 'paint'] || []).push({ P, N, col }); return api;
        },
        build(parent, opts) {
          opts = opts || {}; const out = {};
          for (const f in bins) {
            let n = 0; for (const b of bins[f]) n += b.P.length;
            const P = new Float32Array(n), N = new Float32Array(n), Cc = new Float32Array(n); let o = 0;
            for (const b of bins[f]) { P.set(b.P, o); N.set(b.N, o); Cc.set(b.col, o); o += b.P.length; }
            const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 3));
            const me = new THREE.Mesh(g, finish[f]); me.castShadow = f !== 'glow' && opts.cast !== false; me.receiveShadow = f !== 'glow' && opts.receive !== false; me.name = 'ak_' + f;
            if (parent) parent.add(me); out[f] = me;
          }
          return out;
        },
      };
      return api;
    }

    // ── stencils ── one 2048×1024 atlas, one material, drawn on first use.
    // AK.stencil(text, { h, color, bg, kind }) → PlaneGeometry (faces +z, h metres tall) with atlas UVs.
    //   kind: 'text' (default) | 'stripes' (hazard, w metres wide) | 'sign' (boxed text) | 'tri' (warning triangle) | 'arrow' | 'bar' (barcode)
    // AK.decals() → batch of them as ONE mesh: d.add(geo, [x,y,z], [rx,ry,rz]); d.build(parent)
    const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024; const cx = cv.getContext('2d');
    const atlas = new THREE.CanvasTexture(cv); atlas.anisotropy = 4;
    if (THREE.SRGBColorSpace !== undefined) atlas.colorSpace = THREE.NoColorSpace !== undefined ? THREE.NoColorSpace : '';   // colours are linear here, like every hex in the game
    const decalMat = new THREE.MeshPhongMaterial({ map: atlas, transparent: true, alphaTest: 0.04, depthWrite: false, shininess: 4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    let ax = 4, ay = 4, rowH = 0; const cache = {};
    function slot(w, h) { w = Math.ceil(w); h = Math.ceil(h); if (ax + w + 4 > 2048) { ax = 4; ay += rowH + 4; rowH = 0; } if (ay + h > 1020) { console.warn('[AK] stencil atlas full'); ay = 4; }
      const r = { x: ax, y: ay, w, h }; ax += w + 4; rowH = Math.max(rowH, h); return r; }
    function stencil(text, o) {
      o = o || {}; const kind = o.kind || 'text', col = o.color || '#1b1c1f', H = o.px || 64, key = [kind, text, col, o.bg, H, o.ratio].join('|');
      let r = cache[key];
      if (!r) {
        const font = '700 ' + Math.round(H * 0.8) + 'px "Arial Narrow", "Helvetica Neue", Arial, sans-serif'; cx.font = font;
        const w = kind === 'text' ? cx.measureText(text).width + 4 : kind === 'sign' ? cx.measureText(text).width + H * 0.7 : kind === 'stripes' ? H * (o.ratio || 4) : kind === 'bar' ? H * 1.8 : H;
        r = cache[key] = slot(Math.min(w, 1000), H); cx.save(); cx.translate(r.x, r.y); cx.beginPath(); cx.rect(0, 0, r.w, r.h); cx.clip();
        cx.fillStyle = col; cx.strokeStyle = col; cx.textBaseline = 'middle';
        if (o.bg) { cx.fillStyle = o.bg; cx.fillRect(0, 0, r.w, r.h); cx.fillStyle = col; }
        if (kind === 'text') cx.fillText(text, 2, H * 0.54);
        if (kind === 'sign') { cx.lineWidth = H * 0.06; cx.strokeRect(H * 0.06, H * 0.06, r.w - H * 0.12, H * 0.88); cx.fillText(text, H * 0.33, H * 0.54); }
        if (kind === 'stripes') for (let x = -H; x < r.w + H; x += H * 0.7) { cx.beginPath(); cx.moveTo(x, H); cx.lineTo(x + H * 0.35, H); cx.lineTo(x + H * 1.05, 0); cx.lineTo(x + H * 0.7, 0); cx.fill(); }
        if (kind === 'tri') { cx.beginPath(); cx.moveTo(H / 2, H * 0.08); cx.lineTo(H * 0.95, H * 0.9); cx.lineTo(H * 0.05, H * 0.9); cx.fill(); cx.globalCompositeOperation = 'destination-out'; cx.fillRect(H * 0.46, H * 0.36, H * 0.08, H * 0.28); cx.fillRect(H * 0.46, H * 0.71, H * 0.08, H * 0.08); }
        if (kind === 'arrow') { cx.beginPath(); cx.moveTo(H * 0.1, H * 0.1); cx.lineTo(H * 0.9, H * 0.5); cx.lineTo(H * 0.1, H * 0.9); cx.fill(); }
        if (kind === 'bar') { let x = 0, k = 7; while (x < r.w) { k = k * 16807 % 2147483647; const b = 1 + k % 5; cx.fillRect(x, 0, b, H); x += b + 1 + k % 4; } }
        // chips and scratches, so paint looks used
        cx.globalCompositeOperation = 'destination-out'; let q = 11 + text.length * 97; const rr = () => (q = q * 16807 % 2147483647) / 2147483647;
        for (let i = 0; i < r.w * H / 700; i++) { cx.globalAlpha = 0.35 + rr() * 0.5; cx.fillRect(rr() * r.w, rr() * H, 0.6 + rr() * 3.5, 0.6 + rr() * 2); }
        cx.restore(); atlas.needsUpdate = true;
      }
      const h = o.h || 0.1, g = new THREE.PlaneGeometry(h * r.w / r.h, h), u = g.attributes.uv;
      for (let i = 0; i < 4; i++) u.setXY(i, (r.x + 0.5 + u.getX(i) * (r.w - 1)) / 2048, 1 - (r.y + 0.5 + (1 - u.getY(i)) * (r.h - 1)) / 1024);
      return g;
    }
    function decals() { const L = []; return {
      add(g, p, r, s) { _p.set(...(p || [0, 0, 0])); _q.setFromEuler(_e.set(...(r || [0, 0, 0]))); _s.setScalar(s || 1); g = g.toNonIndexed(); g.applyMatrix4(_m.compose(_p, _q, _s)); L.push(g); return this; },
      build(parent) { const out = new THREE.BufferGeometry();
        for (const [k, z] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(L.length * 6 * z); L.forEach((g, i) => a.set(g.attributes[k].array, i * 6 * z)); out.setAttribute(k, new THREE.BufferAttribute(a, z)); }
        const m = new THREE.Mesh(out, decalMat); m.receiveShadow = true; m.name = 'ak_decals'; if (parent) parent.add(m); return m; } }; }
    return { C, finish, rbox, cap, lathe, batch, stencil, decals, decalMat };
  })();

