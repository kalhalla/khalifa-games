// ============================================================================
// CRASH FX — pooled dust, spray, foam, clods, splinters, ground scars.
// One instanced draw for all soft particles, one per kind of solid fragment.
// Nothing here feeds back into the physics; it has its own random stream.
// ============================================================================
const crashFx = (() => {
  const HI = ATMO.high, rnd = AIRFRAME.rng(90210), group = new THREE.Group();
  const rr = (a, b) => a + (b - a) * rnd(), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // ---- sprite atlas 4×1: soft puff, ragged puff, droplets, leaf; foam is made in the shader
  const C = 128, tex = (() => {
    const d = new Uint8Array(C * 4 * C * 4), r = AIRFRAME.rng(77);
    const G = 33, lat = Array.from({ length: G * G }, () => r());
    const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), L = (p, q) => lat[((q % 32 + 32) % 32) * G + ((p % 32 + 32) % 32)]; return (L(i, j) * (1 - a) + L(i + 1, j) * a) * (1 - b) + (L(i, j + 1) * (1 - a) + L(i + 1, j + 1) * a) * b; };
    const fbm = (x, y) => vn(x, y) * 0.5 + vn(x * 2 + 9, y * 2) * 0.28 + vn(x * 4, y * 4 + 5) * 0.15 + vn(x * 8, y * 8) * 0.07;
    const drops = Array.from({ length: 46 }, () => { const a = r() * 6.28, q = Math.pow(r(), 0.7) * 0.8; return [Math.cos(a) * q, Math.sin(a) * q, 0.012 + r() * r() * 0.075]; });
    for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
      const u = (x + 0.5) / C * 2 - 1, v = (y + 0.5) / C * 2 - 1, q = Math.hypot(u, v);
      const put = (k, a, l) => { const o = (y * C * 4 + k * C + x) * 4; d[o] = d[o + 1] = d[o + 2] = clamp(l, 0, 1) * 255; d[o + 3] = clamp(a, 0, 1) * 255; };
      const n1 = fbm(x / 26, y / 26), n2 = fbm(x / 15 + 40, y / 15 + 11), edge = clamp((1 - q) * 1.6, 0, 1);
      put(0, Math.pow(edge, 2.4) * clamp(0.22 + (n1 - 0.32) * 2.1, 0, 1), 0.72 + n1 * 0.45);
      put(1, Math.pow(edge, 1.5) * clamp((n2 - 0.34 - q * 0.24) * 3.8, 0, 1), 0.62 + n2 * 0.6);
      let s = 0; for (const [a, b, w] of drops) { const e = Math.hypot(u - a, (v - b) * 0.8); s = Math.max(s, clamp((w - e) / (w * 0.6), 0, 1)); }
      put(2, Math.max(s, 0.35 * edge * edge * n1), 1);
      put(3, clamp((0.42 - Math.abs(u) * 1.5 - Math.abs(v) * 0.55) * 9, 0, 1), 0.7 + 0.5 * (u > 0 ? 1 : 0));
    }
    const t = new THREE.DataTexture(d, C * 4, C); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  })();

  // ---- soft particles ------------------------------------------------------
  const N = HI ? 520 : 230;
  const A = new Float32Array(N * 4), B = new Float32Array(N * 4), K = new Float32Array(N * 4), V = new Float32Array(N * 3);
  const life = new Float32Array(N), span = new Float32Array(N), s0 = new Float32Array(N), s1 = new Float32Array(N), al = new Float32Array(N), grav = new Float32Array(N), drag = new Float32Array(N), spin = new Float32Array(N), wnd = new Float32Array(N), fin = new Float32Array(N);
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  const at = [['iA', A, 4], ['iB', B, 4], ['iK', K, 4], ['iV', V, 3]].map(([n, a, k]) => { const q = new THREE.InstancedBufferAttribute(a, k); q.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, q); return q; });
  geo.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), map: { value: tex }, uHeightTex: ATMO.uniforms.uHeightTex, uHeightRect: ATMO.uniforms.uHeightRect, uOrigin: ATMO.uniforms.uOrigin, uSunK: { value: 1 } },
    vertexShader: `
      attribute vec4 iA, iB, iK; attribute vec3 iV;                    // xyz size | rgba | rot kind stretch age | velocity
      varying vec2 vQ; varying vec4 vC; varying vec4 vK; varying vec3 vSunV; varying float vWy, vGy;
      #include <fog_pars_vertex>
      ${ATMO.groundGLSL}
      void main() {
        vQ = position.xy; vC = iB; vK = iK;
        vec4 mvPosition; vec3 wp = iA.xyz; float flatK = step(3.5, iK.y);
        float c = cos(iK.x), s = sin(iK.x); vec2 q = mat2(c, s, -s, c) * position.xy;
        if (flatK > 0.5) { wp.xz += q * iA.w; mvPosition = viewMatrix * vec4(wp, 1.0); }
        else {
          mvPosition = viewMatrix * vec4(wp, 1.0);
          if (iK.z > 0.0) {                                            // streaks lie along their screen velocity
            vec2 sv = (viewMatrix * vec4(iV, 0.0)).xy; float l = length(sv);
            vec2 d = l > 0.05 ? sv / l : vec2(0.0, 1.0);
            q = position.x * vec2(d.y, -d.x) + position.y * d * (1.0 + iK.z * l);
          }
          mvPosition.xy += q * iA.w;
        }
        vWy = (transpose(mat3(viewMatrix)) * mvPosition.xyz).y + cameraPosition.y;
        vec2 g = atmoGround(iA.xz); vGy = g.y > 0.5 ? max(g.x, 0.0) : -1e4;
        vSunV = mat3(viewMatrix) * vec3(${ATMO.sunDir.toArray().map(v => v.toFixed(5)).join(',')});
        gl_Position = projectionMatrix * mvPosition;
        if (flatK > 0.5) gl_Position.z -= 0.0003 * gl_Position.w;      // lies on the water without z-fighting its ripples
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform sampler2D map; uniform float uSunK; varying vec2 vQ; varying vec4 vC; varying vec4 vK; varying vec3 vSunV; varying float vWy, vGy;
      #include <common>
      #include <fog_pars_fragment>
      float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        float k = vK.y, r = length(vQ); vec4 c = vC; float light = 1.0;
        if (r > 1.0 && k > 3.5) discard;
        if (k > 4.5) {                                                 // expanding ripple: a few thin crests
          float w = sin((r - 0.90) * 38.0) * exp(-pow((r - 0.90) * 11.0, 2.0));   // one side of each crest catches sky, the other goes dark
          c.rgb = mix(vec3(0.02, 0.07, 0.10), c.rgb, step(0.0, w)); c.a *= abs(w) * (0.55 + 0.45 * vn(vQ * 5.0 + vK.x));
        } else if (k > 3.5) {                                          // foam: bubbles thinning into lace with age
          vec2 p = vQ * 7.0 + vK.x * 9.0; float n = vn(p) * 0.5 + vn(p * 2.3 + 7.0) * 0.32 + vn(p * 5.1) * 0.18;
          float cell = 1.0 - abs(2.0 * vn(p * 1.6 + 3.0) - 1.0);
          float m = mix(n, n * 0.5 + cell * 0.5, vK.w);
          c.a *= smoothstep(0.46 + 0.22 * vK.w, 0.74 + 0.16 * vK.w, m + 0.22 * (1.0 - r)) * smoothstep(1.0, 0.45, r);
        } else {
          vec4 t = texture2D(map, vec2((vQ.x * 0.49 + 0.5 + k) * 0.25, vQ.y * 0.49 + 0.5));
          c.rgb *= t.rgb; c.a *= t.a;
          if (k < 1.5) {                                               // lit as a soft ball, with light bleeding through
            vec3 n = vec3(vQ, sqrt(max(0.0, 1.0 - r * r)));
            light = 0.45 + 0.55 * smoothstep(-0.7, 0.9, dot(n, vSunV)) + 0.25 * pow(max(0.0, -vSunV.z), 3.0);
            c.a *= smoothstep(0.0, 1.0, (vWy - vGy) / (0.6 + 0.25 * abs(vC.a)) + 0.15);   // no hard line where it meets the ground
          }
        }
        if (c.a < 0.004) discard;
        vec3 E = vec3(1.05, 0.98, 0.86) * light * 0.82 * uSunK + vec3(0.30, 0.35, 0.42) * (0.6 + 0.4 * light);
        gl_FragColor = vec4(c.rgb * E, c.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 6; group.add(mesh);
  let head = 0, live = 0;
  // kind: 0 puff 1 ragged 2 droplets 3 leaf 4 foam(flat) 5 ripple(flat)
  function emit(kind, x, y, z, vx, vy, vz, size, grow, c, alpha, T, g, dr, wind01, stretch, fade) {
    let i = head; for (let q = 0; q < N && life[i] > 0; q++) i = (i + 1) % N;   // a free slot if there is one, else the oldest
    head = (i + 1) % N; live = Math.max(live, i + 1);
    A[i * 4] = x; A[i * 4 + 1] = y; A[i * 4 + 2] = z; A[i * 4 + 3] = size;
    V[i * 3] = vx; V[i * 3 + 1] = vy; V[i * 3 + 2] = vz;
    const j = kind > 3 ? 1 : 0.88 + rnd() * 0.24; B[i * 4] = c[0] * j; B[i * 4 + 1] = c[1] * j; B[i * 4 + 2] = c[2] * j; B[i * 4 + 3] = 0;
    K[i * 4] = rnd() * 6.28; K[i * 4 + 1] = kind; K[i * 4 + 2] = stretch || 0; K[i * 4 + 3] = 0;
    life[i] = span[i] = T; s0[i] = size; s1[i] = grow; al[i] = alpha; grav[i] = g; drag[i] = dr; wnd[i] = wind01; spin[i] = kind === 3 ? rr(-7, 7) : kind > 3 ? 0 : rr(-0.35, 0.35); fin[i] = fade || 0.06;
  }
  function stepSoft(dt) {
    let top = 0;
    for (let i = 0; i < live; i++) {
      if (life[i] <= 0) continue;
      life[i] -= dt; const o = i * 4, q = i * 3;
      if (life[i] <= 0) { B[o + 3] = 0; A[o + 3] = 0; continue; }
      top = i + 1;
      const t = 1 - life[i] / span[i], k = Math.exp(-drag[i] * dt), wx = wind.x * wnd[i], wz = wind.z * wnd[i];
      V[q] = wx + (V[q] - wx) * k; V[q + 2] = wz + (V[q + 2] - wz) * k; V[q + 1] = V[q + 1] * k - grav[i] * dt;
      A[o] += V[q] * dt; A[o + 1] += V[q + 1] * dt; A[o + 2] += V[q + 2] * dt;
      const kind = K[o + 1];
      if (kind < 3.5) { const gy = floorAt(A[o], A[o + 2]) + (kind < 1.5 ? A[o + 3] * 0.35 : 0.02); if (A[o + 1] < gy) { A[o + 1] = gy; if (V[q + 1] < 0) V[q + 1] = 0; if (kind > 1.5 && kind < 2.5) life[i] = Math.min(life[i], 0.12); if (kind > 2.5) { V[q] = V[q + 2] = 0; spin[i] = 0; } } }
      A[o + 3] = s0[i] + (s1[i] - s0[i]) * (kind > 4.5 ? t : 1 - (1 - t) * (1 - t));
      K[o] += spin[i] * dt; K[o + 3] = t;
      const inn = Math.min(1, t * span[i] / fin[i]);
      B[o + 3] = al[i] * inn * (kind > 2.5 && kind < 3.5 ? Math.min(1, (1 - t) * 6) : Math.pow(1 - t, 1.4));
    }
    live = top; geo.instanceCount = live; mesh.visible = live > 0;
    if (live) for (const a of at) { a.clearUpdateRanges(); a.addUpdateRange(0, live * a.itemSize); a.needsUpdate = true; }
  }

  // ---- solid fragments: gelcoat flakes, perspex shards, clods ----------------
  const plate = (n, seed, thickK, kinds) => {                        // irregular thin plate, unit size
    const b = AIRFRAME.builder(), r = AIRFRAME.rng(seed), P = [];
    for (let i = 0; i < n; i++) { const a = (i + r() * 0.6) / n * 6.283, q = 0.45 + r() * 0.55; P.push([Math.cos(a) * q, 0, Math.sin(a) * q * 0.7]); }
    const up = p => [p[0], thickK, p[2]], dn = p => [p[0], -thickK, p[2]];
    for (let i = 1; i < n - 1; i++) { b.tri(up(P[0]), up(P[i + 1]), up(P[i]), 4, kinds[0]); b.tri(dn(P[0]), dn(P[i]), dn(P[i + 1]), 4, kinds[1]); }
    for (let i = 0; i < n; i++) b.quad(dn(P[i]), up(P[i]), up(P[(i + 1) % n]), dn(P[(i + 1) % n]), 4, 1);
    return b.geo();
  };
  const clodGeo = (() => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, r = AIRFRAME.rng(5), m = new Map(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(); if (!m.has(k)) m.set(k, 0.62 + r() * 0.55); const s = m.get(k); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.75, p.getZ(i) * s); } g.computeVertexNormals(); return g; })();
  const clodMat = ATMO.patch(new THREE.MeshStandardMaterial({ roughness: 0.96, flatShading: true }));
  const glassGeo = plate(4, 9, 0.02, [5, 5]); glassGeo.deleteAttribute('aS');
  const kinds = [
    { im: new THREE.InstancedMesh(plate(6, 3, 0.05, [5, 1]), AIRFRAME.paint, HI ? 64 : 40), e: 0.32, fr: 0.62, air: 1.1 },
    { im: new THREE.InstancedMesh(glassGeo, AIRFRAME.shard, HI ? 26 : 14), e: 0.25, fr: 0.6, air: 0.8 },
    { im: new THREE.InstancedMesh(clodGeo, clodMat, HI ? 170 : 70), e: 0.22, fr: 0.5, air: 0.15 }];
  const m4 = new THREE.Matrix4(), qA = new THREE.Quaternion(), vA = new THREE.Vector3(), vB = new THREE.Vector3(), col = new THREE.Color();
  for (const k of kinds) {
    const n = k.im.count; k.n = n; k.head = 0; k.top = 0;
    k.p = new Float32Array(n * 3); k.v = new Float32Array(n * 3); k.w = new Float32Array(n * 3); k.q = new Float32Array(n * 4); k.s = new Float32Array(n * 3); k.st = new Uint8Array(n);   // st 0 free 1 flying 2 at rest
    k.im.frustumCulled = false; k.im.count = 0; k.im.visible = false; k.im.castShadow = k === kinds[2]; k.im.receiveShadow = true;
    for (let i = 0; i < n; i++) k.im.setColorAt(i, col.setRGB(1, 1, 1));
    group.add(k.im);
  }
  function frag(kind, x, y, z, vx, vy, vz, sx, sy, sz, c) {
    const k = kinds[kind], i = k.head; k.head = (i + 1) % k.n; k.top = Math.max(k.top, i + 1); k.st[i] = 1;
    k.p.set([x, y, z], i * 3); k.v.set([vx, vy, vz], i * 3); k.w.set([rr(-14, 14), rr(-14, 14), rr(-14, 14)], i * 3);
    qA.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(); k.q.set([qA.x, qA.y, qA.z, qA.w], i * 4); k.s.set([sx, sy, sz], i * 3);
    if (c) { const j = 0.8 + rnd() * 0.4; k.im.setColorAt(i, col.setRGB(c[0] * j, c[1] * j, c[2] * j)); k.im.instanceColor.needsUpdate = true; }
  }
  const nrm = [0, 1, 0];
  function stepSolid(dt) {
    for (const k of kinds) {
      if (!k.top) continue;
      let moving = false;
      for (let i = 0; i < k.top; i++) {
        if (k.st[i] !== 1) continue;
        moving = true;
        const a = i * 3, p = k.p, v = k.v, w = k.w, s = k.s;
        const sp = Math.hypot(v[a], v[a + 1], v[a + 2]), dr = Math.exp(-k.air * (0.2 + sp * 0.05) * dt);
        v[a] *= dr; v[a + 1] = v[a + 1] * dr - 9.8 * dt; v[a + 2] *= dr;
        p[a] += v[a] * dt; p[a + 1] += v[a + 1] * dt; p[a + 2] += v[a + 2] * dt;
        qA.fromArray(k.q, i * 4);
        const wl = Math.hypot(w[a], w[a + 1], w[a + 2]);
        if (wl > 0.01) { const qs = Math.sin(wl * dt / 2) / wl; qB.set(w[a] * qs, w[a + 1] * qs, w[a + 2] * qs, Math.cos(wl * dt / 2)); qA.premultiply(qB).normalize(); }
        const h = groundAt(p[a], p[a + 2], nrm), wet = h < 0, gy = wet ? 0 : h, r = kindsR(k, s, a);
        if (p[a + 1] < gy + r) {
          p[a + 1] = gy + r;
          if (wet) {
            if (k === kinds[2]) { k.st[i] = 0; s[a] = s[a + 1] = s[a + 2] = 0; }                // clods sink
            else { v[a] *= 0.8; v[a + 2] *= 0.8; v[a + 1] = 0; w[a] *= 0.8; w[a + 1] *= 0.8; w[a + 2] *= 0.8; vB.set(0, 1, 0).applyQuaternion(qA); flat(qA, vB, 0, 1, 0, 0.15); if (Math.hypot(v[a], v[a + 2]) < 0.05) k.st[i] = 2; }
          } else {
            const vn = v[a] * nrm[0] + v[a + 1] * nrm[1] + v[a + 2] * nrm[2];
            if (vn < 0) {
              const e = vn < -0.8 ? k.e : 0;
              for (let q = 0; q < 3; q++) { v[a + q] -= nrm[q] * vn; v[a + q] = v[a + q] * k.fr - nrm[q] * vn * e; w[a + q] *= 0.55; }
            }
            vB.set(0, 1, 0).applyQuaternion(qA); flat(qA, vB, nrm[0], nrm[1], nrm[2], 0.3);
            if (Math.hypot(v[a], v[a + 1], v[a + 2]) < 0.35) k.st[i] = 2;
          }
        }
        k.q[i * 4] = qA.x; k.q[i * 4 + 1] = qA.y; k.q[i * 4 + 2] = qA.z; k.q[i * 4 + 3] = qA.w;
        k.im.setMatrixAt(i, m4.compose(vA.set(p[a], p[a + 1], p[a + 2]), qA, vB.set(s[a], s[a + 1], s[a + 2])));
      }
      k.im.count = k.top; k.im.visible = true;
      if (moving) k.im.instanceMatrix.needsUpdate = true;
    }
  }
  const qB = new THREE.Quaternion(), kindsR = (k, s, a) => (k === kinds[2] ? s[a] * 0.35 : s[a + 1] * 0.08 + 0.012);
  // ease a plate toward lying flat on the surface (either face up)
  function flat(q, up, nx, ny, nz, t) { const sg = up.x * nx + up.y * ny + up.z * nz < 0 ? -1 : 1; vA.set(nx * sg, ny * sg, nz * sg); qB.setFromUnitVectors(up, vA); qC.identity().slerp(qB, t); q.premultiply(qC); }
  const qC = new THREE.Quaternion();

  // ---- ground: injected by the crash module (matches the rendered terrain mesh)
  let groundAt = () => 0, floorAt = () => 0;

  // ---- scars: three draped ribbons (hull, two wingtips) -----------------------
  const TR = 3, SEG = HI ? 180 : 110, scarP = new Float32Array(TR * SEG * 3 * 3), scarC = new Float32Array(TR * SEG * 3 * 4), scarU = new Float32Array(TR * SEG * 3 * 2);
  const scarGeo = new THREE.BufferGeometry(), scarI = [];
  for (let t = 0; t < TR; t++) for (let i = 0; i < SEG - 1; i++) for (let e = 0; e < 2; e++) { const a = (t * SEG + i) * 3 + e; scarI.push(a, a + 4, a + 1, a, a + 3, a + 4); }
  scarGeo.setAttribute('position', new THREE.BufferAttribute(scarP, 3).setUsage(THREE.DynamicDrawUsage)); scarGeo.setAttribute('color', new THREE.BufferAttribute(scarC, 4).setUsage(THREE.DynamicDrawUsage)); scarGeo.setAttribute('uv', new THREE.BufferAttribute(scarU, 2).setUsage(THREE.DynamicDrawUsage));
  scarGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(TR * SEG * 9).fill(0).map((v, i) => (i % 3 === 1 ? 1 : 0)), 3)); scarGeo.setIndex(scarI);
  const scarTex = (() => {                                            // torn edges across u, streaks and lumps along v
    const W = 64, H = 128, d = new Uint8Array(W * H * 4), r = AIRFRAME.rng(31), c = Array.from({ length: 40 }, () => [r() * W, r() * H, 1 + r() * 4, r() - 0.5]), st = Array.from({ length: W }, () => r());
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let l = 0.80 + 0.32 * (st[x] * 0.6 + st[(x + 1) % W] * 0.4 - 0.5), e = 0;
      for (const [cx, cy, cr, cv] of c) { const dy = Math.min(Math.abs(y - cy), H - Math.abs(y - cy)), q = Math.hypot(x - cx, dy) / cr; if (q < 1) { l += cv * 0.55 * (1 - q); e += (1 - q) * 0.5; } }
      const u = Math.abs(x / (W - 1) * 2 - 1), ed = 0.72 + 0.10 * Math.sin(y / H * 6.283 * 3 + 1) + 0.08 * Math.sin(y / H * 6.283 * 11) + e * 0.12;
      const o = (y * W + x) * 4; d[o] = d[o + 1] = d[o + 2] = clamp(l * (1 - 0.35 * clamp((0.55 - u) * 2, 0, 1)), 0, 1) * 255; d[o + 3] = clamp((ed - u) * 5, 0, 1) * 255;
    }
    const t = new THREE.DataTexture(d, W, H); t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  })();
  const scarMat = ATMO.patch(new THREE.MeshLambertMaterial({ map: scarTex, vertexColors: true, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }));   // blended but drawn with the opaque pass: after the ground, before the wreck
  const scar = new THREE.Mesh(scarGeo, scarMat); scar.frustumCulled = false; scar.receiveShadow = true; scar.visible = false; scar.renderOrder = 1; group.add(scar);
  const tr = Array.from({ length: TR }, () => ({ n: 0, x: 0, z: 0, v: 0, open: false }));
  function track(t, x, z, w, c, alpha) {
    const T = tr[t], d = Math.hypot(x - T.x, z - T.z);
    if (T.open && d < 0.85) return;
    if (T.n >= SEG) return;
    const cut = T.open && d > (t ? 1.6 : 4); if (cut) T.open = false;
    let dx = (x - T.x) / (d || 1), dz = (z - T.z) / (d || 1); if (!T.open) { dx = T.dx || 0; dz = T.dz || 1; } T.dx = dx; T.dz = dz;
    const first = !T.open; T.run = first ? 0 : T.run + 1; alpha *= Math.min(1, T.run / 3); w *= 0.8 + rnd() * 0.45;
    if (first && T.n > 0) for (let e = 0; e < 3; e++) scarC[((t * SEG + T.n - 1) * 3 + e) * 4 + 3] = 0;
    for (let e = 0; e < 3; e++) {
      const o = (t * SEG + T.n) * 3 + e, px = x + dz * w * (e - 1), pz = z - dx * w * (e - 1), h = groundAt(px, pz, nrm);
      scarP[o * 3] = px; scarP[o * 3 + 1] = h + 0.03; scarP[o * 3 + 2] = pz;
      scarC.set([c[0], c[1], c[2], first || h < 0 ? 0 : alpha], o * 4); scarU[o * 2] = e / 2; scarU[o * 2 + 1] = T.v;
    }
    // everything after the head collapses onto it, so the strip never shows a stray tail
    for (let i = T.n + 1; i < SEG; i++) for (let e = 0; e < 3; e++) { const s = ((t * SEG + T.n) * 3 + e) * 3, o = ((t * SEG + i) * 3 + e) * 3; scarP[o] = scarP[s]; scarP[o + 1] = scarP[s + 1]; scarP[o + 2] = scarP[s + 2]; scarC[o / 3 * 4 + 3] = 0; }
    T.v += Math.min(d, 2) * 0.35; T.n++; T.x = x; T.z = z; T.open = true; scar.visible = true;
    scarGeo.attributes.position.needsUpdate = scarGeo.attributes.color.needsUpdate = scarGeo.attributes.uv.needsUpdate = true;
  }

  // ---- contact shade: a soft dark footprint under each big piece --------------
  const NS = 18, shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    blending: THREE.MultiplyBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8,   // also in the opaque pass, under the wreck
    vertexShader: 'varying vec2 q; varying float a; void main(){ q = position.xz; a = instanceMatrix[3][3]; mat4 m = instanceMatrix; m[3][3] = 1.0; gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 q; varying float a; void main(){ vec2 e = smoothstep(vec2(1.0), vec2(0.25), abs(q)); gl_FragColor = vec4(vec3(1.0 - a * e.x * e.y), 1.0); }' }), NS);
  shade.frustumCulled = false; shade.count = 0; shade.visible = false; shade.renderOrder = 2; group.add(shade);

  // ---- recipes ---------------------------------------------------------------
  const PAL = {
    grass: { dust: [0.37, 0.33, 0.225], clod: [0.085, 0.060, 0.034], alt: [0.10, 0.16, 0.045], scar: [0.13, 0.085, 0.048], dustA: 0.30, puffs: 0.55, clods: 1.7 },
    scree: { dust: [0.44, 0.415, 0.375], clod: [0.17, 0.155, 0.135], alt: [0.27, 0.26, 0.24], scar: [0.17, 0.145, 0.115], dustA: 0.36, puffs: 0.85, clods: 1.2 },
    sand:  { dust: [0.72, 0.62, 0.44], clod: [0.46, 0.38, 0.25], alt: [0.52, 0.44, 0.30], scar: [0.30, 0.235, 0.145], dustA: 0.48 },
    rock:  { dust: [0.52, 0.51, 0.50], clod: [0.26, 0.26, 0.27], alt: [0.38, 0.38, 0.38], scar: [0.55, 0.54, 0.52], dustA: 0.36 },
    snow:  { dust: [0.80, 0.86, 0.95], clod: [0.80, 0.86, 0.94], alt: [0.86, 0.90, 0.96], scar: [0.50, 0.57, 0.66], dustA: 0.8 },
    water: { dust: [0.86, 0.92, 0.96], clod: [0.8, 0.9, 0.95], alt: [0.8, 0.9, 0.95], scar: [0, 0, 0], dustA: 0.5 } };
  const LEAF = { pine: [0.055, 0.12, 0.040], scotsPine: [0.055, 0.13, 0.060], birch: [0.22, 0.32, 0.07], broadleaf: [0.12, 0.25, 0.050], x: [0.09, 0.17, 0.05] };

  const mixC = [0, 0, 0], tone = P => { const t = P === PAL.snow ? 0 : rnd() * rnd() * 0.8, j = 0.82 + rnd() * 0.3; for (let i = 0; i < 3; i++) mixC[i] = (P.dust[i] * (1 - t) + P.clod[i] * 2.2 * t) * j; return mixC; };
  // hit on land. k 0..1 energy, (vx, vz) horizontal travel, n surface normal
  function landHit(x, y, z, vx, vy, vz, k, surf, n) {
    if (n[1] < 0.2) k *= 0.45;                                     // a wall: masonry dust, no crater
    const P = PAL[surf], f = HI ? 1 : 0.5, sp = Math.hypot(vx, vz), snow = surf === 'snow', rock = surf === 'rock';
    let m = Math.ceil((7 + 40 * k) * f * (P.puffs || 1));
    for (let i = 0; i < m; i++) {                                    // dust sheet: low, fast, forward, then hanging
      const a = rnd() * 6.283, q = Math.sqrt(rnd()), s = 2 + 9 * k * q;
      emit(rnd() < 0.55 ? 0 : 1, x + rr(-0.6, 0.6), y + rr(0, 0.5), z + rr(-0.6, 0.6), Math.cos(a) * s + vx * rr(0.05, 0.42), rr(0.6, 2 + 5.5 * k * (1 - q * 0.6)) + n[1], Math.sin(a) * s + vz * rr(0.05, 0.42),
        rr(0.35, 0.9), rr(1.9, 3.8 + 3.6 * k) * (snow ? 1.35 : 1), tone(P), P.dustA * rr(0.45, 1.15), rr(1.6, 3.4) * (snow ? 1.3 : 1), snow ? 0.5 : 0.15, 2.4, 0.35, 0, 0.07);
    }
    if (!rock) for (let i = 0; i < (3 + 20 * k) * f; i++) { const a = rnd() * 6.283, s = rr(0.5, 2 + 5 * k); emit(1, x + rr(-0.4, 0.4), y + 0.15, z + rr(-0.4, 0.4), Math.cos(a) * s + vx * rr(0.05, 0.4), rr(1.5, 3.5 + 8 * k), Math.sin(a) * s + vz * rr(0.05, 0.4), rr(0.2, 0.45), rr(0.7, 1.5 + k), snow ? P.dust : [P.clod[0] * 1.7, P.clod[1] * 1.7, P.clod[2] * 1.7], rr(0.55, 0.95), rr(0.7, 1.5), 8.5, 0.7, 0.05, 0, 0.03); }
    m = Math.ceil((5 + 46 * k) * f * (snow ? 0.7 : P.clods || 1));
    for (let i = 0; i < m; i++) {                                    // clods and stones: real arcs
      const a = rnd() * 6.283, s = rr(1, 4 + 8 * k), q = rnd() * rnd(), r = (0.025 + 0.13 * q) * (0.6 + k * 0.7);
      frag(2, x + rr(-0.5, 0.5), y + 0.12, z + rr(-0.5, 0.5), Math.cos(a) * s + vx * rr(0.1, 0.55), rr(1.5, 4 + 8.5 * k), Math.sin(a) * s + vz * rr(0.1, 0.55), r * rr(0.8, 1.4), r, r * rr(0.8, 1.4), rnd() < 0.36 ? P.alt : P.clod);
    }
    if (rock) for (let i = 0; i < 8 * k * f; i++) emit(1, x, y + 0.2, z, vx * 0.3 + rr(-4, 4), rr(1, 6), vz * 0.3 + rr(-4, 4), 0.15, 0.8, [0.75, 0.75, 0.74], 0.5, rr(0.5, 1.0), 2, 2.5, 0.2, 0);
  }
  // steady plough while something heavy slides
  function plough(x, y, z, vx, vz, k, surf) {
    const P = PAL[surf], sp = Math.hypot(vx, vz) || 1, snow = surf === 'snow';
    if (rnd() < (P.puffs || 1)) emit(rnd() < 0.5 ? 0 : 1, x, y + 0.15, z, vx * rr(0.15, 0.5) - vz / sp * rr(-2.5, 2.5), rr(0.6, 2.4) * (0.5 + k), vz * rr(0.15, 0.5) + vx / sp * rr(-2.5, 2.5), rr(0.25, 0.6), rr(1.6, 3.4) * (0.7 + 0.7 * k) * (snow ? 1.4 : 1), tone(P), P.dustA * rr(0.4, 0.95), rr(1.4, 3.0), 0.12, 2.2, 0.35, 0, 0.08);
    if (surf !== 'rock') for (let i = 0; i < 2; i++) { const s = rnd() < 0.5 ? -1 : 1; emit(1, x + rr(-0.3, 0.3), y + 0.1, z + rr(-0.3, 0.3), vx * rr(0.2, 0.55) - vz / sp * s * rr(0.8, 4.5) * k, rr(1.2, 4.5) * (0.4 + 0.8 * k), vz * rr(0.2, 0.55) + vx / sp * s * rr(0.8, 4.5) * k, rr(0.12, 0.3), rr(0.5, 1.15), snow ? P.dust : [P.clod[0] * 1.7, P.clod[1] * 1.7, P.clod[2] * 1.7], rr(0.5, 0.9), rr(0.5, 1.0), 8.5, 0.7, 0.05, 0, 0.03); }
    for (let q = 0; q < (P.clods || 1); q++) if (rnd() < 0.85) { const s = rnd() < 0.5 ? -1 : 1, r = 0.02 + 0.10 * rnd() * rnd(); frag(2, x, y + 0.08, z, vx * rr(0.3, 0.8) - vz / sp * s * rr(0.6, 4), rr(1.2, 5) * (0.5 + 0.6 * k), vz * rr(0.3, 0.8) + vx / sp * s * rr(0.6, 4), r * rr(0.8, 1.5), r, r * rr(0.8, 1.5), rnd() < 0.35 ? P.alt : P.clod); }
  }
  const WHITE = [0.90, 0.95, 0.98];
  // first strike on water. steep 0..1: column and crown versus forward sheets
  function waterHit(x, z, vx, vz, k, steep, n = 1) {
    const f = HI ? 1 : 0.5, sp = Math.hypot(vx, vz) || 1, dx = vx / sp, dz = vz / sp;
    let m = Math.ceil(26 * f * k * (0.25 + steep) * n);
    for (let i = 0; i < m; i++) { const t = i / m, a = rnd() * 6.283, q = rnd() * 0.9; emit(rnd() < 0.5 ? 2 : 1, x + Math.cos(a) * q, 0.1, z + Math.sin(a) * q, Math.cos(a) * rr(0, 1.6) + vx * 0.06, rr(5, 9 + 15 * k) * (0.4 + 0.75 * steep) * (1 - q * 0.35), Math.sin(a) * rr(0, 1.6) + vz * 0.06, rr(0.45, 0.95), rr(1.5, 3.2), WHITE, rr(0.45, 0.85), rr(1.7, 3.0), 9.8, 0.10, 0.07, 0.035); }
    m = Math.ceil(34 * f * k * n);
    for (let i = 0; i < m; i++) {                                    // crown / side sheets
      const a = (i + rnd()) / m * 6.283, c = Math.cos(a), s = Math.sin(a), out = rr(4, 8 + 5 * k), side = Math.abs(-dz * c + dx * s), g = steep + (1 - steep) * (0.35 + side);
      emit(2, x + c * 0.8, 0.1, z + s * 0.8, c * out * g + vx * (1 - steep) * rr(0.2, 0.6), rr(3, 5.5 + 5 * k) * g, s * out * g + vz * (1 - steep) * rr(0.2, 0.6), rr(0.25, 0.5), rr(0.9, 1.9), WHITE, rr(0.5, 0.95), rr(0.9, 1.7), 9.8, 0.35, 0.05, 0.05);
    }
    for (let i = 0; i < 8 * f * k * n; i++) emit(0, x + rr(-2, 2), 0.6, z + rr(-2, 2), rr(-2, 2) + vx * 0.12, rr(0.8, 3.5), rr(-2, 2) + vz * 0.12, 1.0, rr(3, 5.5), WHITE, 0.20, rr(2.5, 4.5), 0.25, 1.2, 0.5, 0, 0.2);
    if (n >= 1) for (let i = 0; i < 3; i++) emit(5, x, 0.05, z, 0, 0, 0, 0.6 + i * 0.3, 7 + i * 5 + 6 * k, WHITE, 0.30 - i * 0.06, 3.4 + i * 1.6, 0, 0, 0, 0, 0.25 + i * 0.35);
    for (let i = 0; i < 6 * f * n; i++) emit(4, x + rr(-1.8, 1.8), 0.055, z + rr(-1.8, 1.8), vx * 0.03, 0, vz * 0.03, rr(0.7, 1.3), rr(1.7, 3.6), WHITE, 0.62, rr(7, 14), 0, 0.8, 0.02, 0, 0.35);
  }
  function wake(x, z, vx, vz, k) {                                   // hull ploughing through water
    const sp = Math.hypot(vx, vz) || 1, s = rnd() < 0.5 ? -1 : 1;
    emit(2, x, 0.12, z, vx * rr(0.2, 0.6) - vz / sp * s * rr(2, 7) * k, rr(1.5, 6) * (0.4 + k), vz * rr(0.2, 0.6) + vx / sp * s * rr(2, 7) * k, rr(0.2, 0.45), rr(0.8, 1.7), WHITE, rr(0.45, 0.9), rr(0.6, 1.2), 9.8, 0.4, 0.05, 0.05);
    if (rnd() < 0.16) emit(4, x + rr(-0.6, 0.6), 0.055, z + rr(-0.6, 0.6), vx * 0.05, 0, vz * 0.05, rr(0.5, 1), rr(1.2, 2.4), WHITE, 0.55, rr(4, 8), 0, 0.8, 0.02, 0, 0.3);
  }
  function lap(x, z) { emit(5, x, 0.05, z, 0, 0, 0, 0.5, rr(4, 7), WHITE, 0.20, rr(2.6, 3.6), 0, 0, 0, 0, 0.4); }
  function leaves(x, y, z, vx, vy, vz, n, kind, spread) {
    const c = LEAF[kind] || LEAF.x; n = Math.ceil(n * (HI ? 1 : 0.5));
    for (let i = 0; i < n; i++) emit(3, x + rr(-spread, spread), y + rr(-spread, spread), z + rr(-spread, spread), vx * rr(0.05, 0.45) + rr(-3, 3), vy * 0.2 + rr(-1, 4), vz * rr(0.05, 0.45) + rr(-3, 3), rr(0.10, 0.22), 0.16, c, 1, rr(1.8, 4.6), 2.2, 1.7, 0.5, 0, 0.01);
    for (let i = 0; i < n / 7; i++) { const r = rr(0.02, 0.045); frag(2, x, y, z, vx * rr(0.1, 0.5) + rr(-3, 3), rr(0, 4), vz * rr(0.1, 0.5) + rr(-3, 3), r, r, rr(0.25, 0.7), [0.11, 0.07, 0.04]); }   // twigs
  }
  function chips(x, y, z, vx, vy, vz, n, spd) {
    n = Math.ceil(n * (HI ? 1 : 0.6));
    for (let i = 0; i < n; i++) { const s = 0.05 + 0.20 * rnd() * rnd(), long = rnd() < 0.25 ? 2.6 : 1; frag(0, x + rr(-0.2, 0.2), y + rr(-0.1, 0.2), z + rr(-0.2, 0.2), vx * rr(0.35, 0.95) + rr(-spd, spd), vy * 0.3 + rr(0, spd * 1.1), vz * rr(0.35, 0.95) + rr(-spd, spd), s * long, s * 0.35, s, rnd() < 0.12 ? [0.06, 0.12, 0.32] : rnd() < 0.2 ? [0.8, 0.62, 0.36] : [1.5, 1.5, 1.46]); }
  }
  function shards(x, y, z, vx, vy, vz, n) { n = Math.ceil(n * (HI ? 1 : 0.6)); for (let i = 0; i < n; i++) { const s = rr(0.06, 0.26); frag(1, x + rr(-0.2, 0.2), y + rr(-0.1, 0.1), z + rr(-0.7, 0.7), vx * rr(0.5, 1) + rr(-3, 3), vy * 0.4 + rr(0, 4.5), vz * rr(0.5, 1) + rr(-3, 3), s, 0.12, s); } }

  function clear() {
    life.fill(0); A.fill(0); B.fill(0); live = 0; head = 0; geo.instanceCount = 0; mesh.visible = false;
    for (const k of kinds) { k.st.fill(0); k.top = k.head = 0; k.im.count = 0; k.im.visible = false; }
    for (const T of tr) { T.n = 0; T.run = 0; T.open = false; T.v = 0; T.dx = 0; T.dz = 1; } scarC.fill(0); scar.visible = false;
    shade.count = 0; shade.visible = false;
  }
  function rebase(dx, dz) {
    for (let i = 0; i < N; i++) { A[i * 4] -= dx; A[i * 4 + 2] -= dz; }
    for (const a of at) a.clearUpdateRanges();
    for (const k of kinds) { for (let i = 0; i < k.top; i++) { k.p[i * 3] -= dx; k.p[i * 3 + 2] -= dz; k.im.instanceMatrix.array[i * 16 + 12] -= dx; k.im.instanceMatrix.array[i * 16 + 14] -= dz; } k.im.instanceMatrix.needsUpdate = true; }
    for (let i = 0; i < scarP.length; i += 3) { scarP[i] -= dx; scarP[i + 2] -= dz; } scarGeo.attributes.position.needsUpdate = true; for (const T of tr) { T.x -= dx; T.z -= dz; }
    for (let i = 0; i < shade.count; i++) { shade.instanceMatrix.array[i * 16 + 12] -= dx; shade.instanceMatrix.array[i * 16 + 14] -= dz; } shade.instanceMatrix.needsUpdate = true;
  }
  return { group, setSun(k) { mat.uniforms.uSunK.value = k; }, emit, frag, track, shade, landHit, plough, waterHit, wake, lap, leaves, chips, shards, clear, rebase, PAL, rnd, NS,
    step(dt) { if (live) stepSoft(dt); stepSolid(dt); }, setGround(g, f) { groundAt = g; floorAt = f; },
    count: () => ({ soft: live, solid: kinds.map(k => k.st.reduce((a, v) => a + (v > 0), 0)), flying: kinds.reduce((a, k) => a + k.st.reduce((b, v) => b + (v === 1), 0), 0) }), kinds };
})();

