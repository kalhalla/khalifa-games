  // ============================================================
  // MATERIALS
  // ============================================================
  const M = {
    rockDark:   new THREE.MeshPhongMaterial({ shininess: 0, color: 0x70747a, flatShading: true }),
    rockMid:    new THREE.MeshPhongMaterial({ shininess: 0, color: 0x2d2b29, flatShading: true }),
    rockLight:  new THREE.MeshPhongMaterial({ shininess: 0, color: 0x3b3835, flatShading: true }),   // v0.7.3: was near-white 0xc8ccd4
    outerSurf:  new THREE.MeshLambertMaterial({ color: 0xeef0f3 }),
    craterFloor:new THREE.MeshLambertMaterial({ color: 0x868a92 }),
    outerRock:  new THREE.MeshPhongMaterial({ shininess: 0, color: 0xb0b4bc, flatShading: true })
  };

  // ============================================================
  // MOON TEXTURES (v0.26.0) — drawn once at load as heightfields, then
  // turned into tiling maps. Replaces ~25 value-noise calls per pixel
  // with four texture reads, sharper and far cheaper.
  //   R,G  slope dh/dx, dh/dz  (±MN_SLOPE)     B  tone (0.5 = none)
  //   A    near/mid: sunlight reaching this grain. The sun never moves
  //        (+X, 17°), so every pit and pebble's own shadow is baked in.
  //        rock: cavity darkening.
  // Keep +u = +X when sampling (mirror v, never u) or the shadows lie.
  // ============================================================
  const MN_SLOPE = 1.6;
  const mn_dice = (s) => () => { s = (s + 1831565813) | 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // Tiling value noise added to H: c cells across, amp in metres.
  function mn_octave(H, N, c, amp, rnd) {
    const L = new Float32Array(c * c), row = new Float32Array(c + 1), xi = new Int32Array(N), xf = new Float32Array(N);
    for (let i = 0; i < L.length; i++) L[i] = (rnd() - 0.5) * 2 * amp;
    for (let x = 0; x < N; x++) { const g = x * c / N, i = Math.floor(g), f = g - i; xi[x] = i; xf[x] = f * f * (3 - 2 * f); }
    for (let y = 0; y < N; y++) {
      const g = y * c / N, j = Math.floor(g), f0 = g - j, f = f0 * f0 * (3 - 2 * f0), a = j * c, b = ((j + 1) % c) * c;
      for (let i = 0; i < c; i++) row[i] = L[a + i] + (L[b + i] - L[a + i]) * f;
      row[c] = row[0];
      for (let x = 0, o = y * N; x < N; x++, o++) { const i = xi[x], p = row[i]; H[o] += p + (row[i + 1] - p) * xf[x]; }
    }
  }
  // Bowl with a raised rim (r in texels, heights in metres). Slightly oval and lopsided.
  function mn_pit(H, N, cx, cy, r, depth, rim, rnd) {
    const R = Math.ceil(r * 1.6), a = rnd() * 6.283, e = rnd() * 0.2, ca = Math.cos(a), sa = Math.sin(a), ph = rnd() * 6.283, M = N - 1;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const u = (i * ca + j * sa) * (1 + e), v = (j * ca - i * sa) * (1 - e * 0.5), d2 = u * u + v * v;
      if (d2 > r * r * 2.5) continue;
      const t = Math.sqrt(d2) / r * (1 + 0.10 * Math.sin(3 * Math.atan2(v, u) + ph));
      const o = ((cy + j) & M) * N + ((cx + i) & M);
      if (t < 1) { const k = 1 - t * t; H[o] += rim * t * t * t * t - depth * k * Math.sqrt(k); }
      else if (t < 1.55) { const k = 1 - (t - 1) / 0.55; H[o] += rim * k * k; }
    }
  }
  // Angular clod or pebble: a small faceted lump cut by five or six planes.
  function mn_clod(H, N, cx, cy, r, h, rnd, tone, tv) {
    const R = Math.ceil(r * 1.35), n = 5 + (rnd() > 0.5 ? 1 : 0), M = N - 1, nx = [], ny = [], a0 = rnd() * 6.283;
    for (let k = 0; k < n; k++) { const a = a0 + (k + rnd() * 0.6) * 6.283 / n, q = (0.8 + rnd() * 0.45) * r; nx.push(Math.cos(a) / q); ny.push(Math.sin(a) / q); }
    const tx = (rnd() - 0.5) * 0.7 / r, ty = (rnd() - 0.5) * 0.7 / r;
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      let t = 0; for (let k = 0; k < n; k++) { const q = i * nx[k] + j * ny[k]; if (q > t) t = q; }
      if (t >= 1) continue;
      const o = ((cy + j) & M) * N + ((cx + i) & M);
      H[o] += h * Math.min(1, (1 - t) * 2.4) * (0.85 + i * tx + j * ty); if (tone) tone[o] += tv;
    }
  }
  // Heightfield → RGBA. m = metres across. sun: bake self-shadow; otherwise cavity.
  function mn_pack(H, N, m, tone, sun, hollow) {     // hollow: how fast low ground darkens
    const out = new Uint8Array(N * N * 4), px = m / N, M = N - 1, k = 0.5 / px / MN_SLOPE * 127.5, tan = Math.tan(17 * Math.PI / 180) * px, soft = 1 / (px * 0.55);
    const S = new Float32Array(N);
    for (let y = 0; y < N; y++) {
      const o = y * N, up = ((y + M) & M) * N, dn = ((y + 1) & M) * N;
      if (sun) { let h = -1e9;                       // walk away from the sun (from +x to −x), twice round so it tiles
        for (let q = 2 * N - 1; q >= 0; q--) { const x = q & M, v = H[o + x]; h -= tan; if (v >= h) { h = v; S[x] = 1; } else { const s = 1 - (h - v) * soft; S[x] = s < 0 ? 0 : s; } } }
      for (let x = 0; x < N; x++) {
        const i = (o + x) * 4, l = H[o + ((x + M) & M)], r = H[o + ((x + 1) & M)], u = H[up + x], d = H[dn + x];
        let sx = (r - l) * k, sz = (d - u) * k; sx = sx > 127 ? 127 : sx < -127 ? -127 : sx; sz = sz > 127 ? 127 : sz < -127 ? -127 : sz;
        out[i] = 127.5 + sx; out[i + 1] = 127.5 + sz;
        let t = 127.5 + tone[o + x] * 127.5; out[i + 2] = t > 255 ? 255 : t < 0 ? 0 : t;
        if (sun) out[i + 3] = S[x] * 255; else { let c = 1 + (H[o + x] - (l + r + u + d) * 0.25) * (hollow ? 17 : 60) + Math.min(0, H[o + x]) * (hollow || 22); out[i + 3] = (c > 1 ? 1 : c < 0.2 ? 0.2 : c) * 255; }
      }
    }
    return out;
  }
  function mn_near() {                                // 4 m of soil at your feet: pits, clods, grit
    const N = 1024, m = 4, T = N / m, rnd = mn_dice(41), H = new Float32Array(N * N), tone = new Float32Array(N * N), B = new Float32Array(N * N);
    mn_octave(B, N, 5, 1, rnd); mn_octave(B, N, 11, 0.5, rnd);          // where it is churned, where it lies quiet
    [[4, 0.020], [9, 0.013], [19, 0.0085], [41, 0.0055], [89, 0.0032], [181, 0.0016], [367, 0.0009]].forEach(o => mn_octave(H, N, o[0], o[1], rnd));
    const at = (f, lim) => { for (let k = 0; k < 6; k++) { const x = (rnd() * N) | 0, y = (rnd() * N) | 0; if (B[y * N + x] > lim + (rnd() - 0.5) * 0.9) { f(x, y); return; } } };
    for (let i = 0; i < 46; i++) at((x, y) => { const r = 0.05 + 0.12 * rnd() * rnd(); mn_pit(H, N, x, y, r * T, r * (0.13 + 0.15 * rnd()), r * 0.07, rnd); }, -0.2);
    for (let i = 0; i < 420; i++) at((x, y) => { const r = 0.012 + 0.03 * rnd() * rnd(); mn_pit(H, N, x, y, r * T, r * (0.35 + 0.3 * rnd()), r * 0.16, rnd); }, 0);
    for (let i = 0; i < 2600; i++) at((x, y) => { const r = 0.006 + 0.014 * rnd() * rnd(); mn_clod(H, N, x, y, r * T, r * (0.35 + 0.55 * rnd()), rnd, null, 0); }, 0.1);
    for (let i = 0; i < 130; i++) { const r = 0.012 + 0.024 * rnd() * rnd(); mn_clod(H, N, (rnd() * N) | 0, (rnd() * N) | 0, r * T, r * (0.7 + 0.5 * rnd()), rnd, tone, (rnd() - 0.35) * 0.5); }
    mn_octave(tone, N, 7, 0.07, rnd); mn_octave(tone, N, 61, 0.07, rnd); mn_octave(tone, N, 311, 0.13, rnd);
    return [mn_pack(H, N, m, tone, true), N];
  }
  function mn_mid() {                                 // 48 m of soft swells and small worn craters
    const N = 512, m = 48, T = N / m, rnd = mn_dice(77), H = new Float32Array(N * N), tone = new Float32Array(N * N);
    [[4, 0.11], [9, 0.075], [19, 0.05], [37, 0.03], [79, 0.017], [163, 0.009]].forEach(o => mn_octave(H, N, o[0], o[1], rnd));
    // craterlets come in families (secondaries thrown out by one impact): a
    // few parents, each with a loose spray of small ones; the rest lies quiet
    const pit = (x, y, r, fresh) => mn_pit(H, N, Math.round(x) & (N - 1), Math.round(y) & (N - 1), r * T, r * (0.08 + 0.17 * fresh * fresh), r * (0.02 + 0.05 * fresh), rnd);
    for (let i = 0; i < 9; i++) { const x = rnd() * N, y = rnd() * N, R = 0.9 + 1.7 * rnd() * rnd(), n = 4 + (rnd() * 15 | 0), a0 = rnd() * 6.283, f = rnd();
      if (i < 6) pit(x, y, R, f);
      for (let k = 0; k < n; k++) { const a = a0 + (rnd() - 0.5) * 2.6, d = (1.2 + 5.5 * rnd() * rnd()) * T * (0.7 + R * 0.4); pit(x + Math.cos(a) * d, y + Math.sin(a) * d, 0.16 + 0.75 * Math.pow(rnd(), 3), f * 0.6 + rnd() * 0.4); } }
    for (let i = 0; i < 22; i++) pit(rnd() * N, rnd() * N, 0.15 + 0.3 * rnd() * rnd(), rnd());
    for (let i = 0; i < 160; i++) { const r = 0.12 + 0.16 * rnd(); mn_clod(H, N, (rnd() * N) | 0, (rnd() * N) | 0, r * T, r * 0.55, rnd, tone, 0.12); }
    [[3, 0.16], [7, 0.15], [17, 0.10], [43, 0.08], [127, 0.07]].forEach(o => mn_octave(tone, N, o[0], o[1], rnd));
    return [mn_pack(H, N, m, tone, true), N];
  }
  function mn_rockTex() {                             // 2 m of pocked breccia: crisp-edged pits, chips, pale clasts
    const N = 512, m = 2, T = N / m, rnd = mn_dice(113), H = new Float32Array(N * N), tone = new Float32Array(N * N);
    [[5, 0.012], [11, 0.008], [23, 0.0055], [53, 0.0032], [113, 0.0018], [241, 0.0009]].forEach(o => mn_octave(H, N, o[0], o[1], rnd));
    for (let i = 0; i < 44; i++) { const r = 0.03 + 0.07 * rnd() * rnd(); mn_clod(H, N, (rnd() * N) | 0, (rnd() * N) | 0, r * T, -r * 0.16, rnd, tone, 0.1 + 0.25 * rnd()); }   // spalled chips
    for (let i = 0; i < 26; i++) { const r = 0.022 + 0.05 * rnd() * rnd(); mn_pit(H, N, (rnd() * N) | 0, (rnd() * N) | 0, r * T, r * 0.75, r * 0.05, rnd); }
    for (let i = 0; i < 260; i++) { const r = 0.006 + 0.013 * rnd() * rnd(); mn_pit(H, N, (rnd() * N) | 0, (rnd() * N) | 0, r * T, r * 0.8, 0, rnd); }
    [[4, 0.10], [9, 0.12], [31, 0.10], [97, 0.10], [251, 0.12]].forEach(o => mn_octave(tone, N, o[0], o[1], rnd));
    return [mn_pack(H, N, m, tone, false), N];
  }
  function mn_cragTex() {                             // 8 m of broken rock (v0.27.0): chipped planes, a few long cracks, ledges that catch dust
    const N = 256, m = 8, T = N / m, rnd = mn_dice(211), H = new Float32Array(N * N), tone = new Float32Array(N * N), W = new Float32Array(N * N), Z = new Float32Array(N * N);
    mn_octave(W, N, 4, 0.5, rnd); mn_octave(W, N, 13, 0.16, rnd); mn_octave(W, N, 47, 0.045, rnd);      // metres of wander
    mn_octave(Z, N, 5, 1, rnd);                                                                       // where it is layered, where it is whole
    // upper envelope of tilted caps: continuous, with straight creases, the way stone chips
    const caps = (C, tilt, curve, step, amp, tn) => { const S = m / C, cell = []; for (let i = 0; i < C * C; i++) cell.push([rnd(), rnd(), (rnd() - 0.5) * tilt, (rnd() - 0.5) * tilt, rnd() * step, rnd() - 0.5]);
      for (let y = 0, o = 0; y < N; y++) for (let x = 0; x < N; x++, o++) { const w = W[o] * 0.35, px = x / T + w, py = y / T - w, ci = Math.floor(px / S), cj = Math.floor(py / S); let hi = -9, k = 0;
        for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) { const c = cell[((j + C) % C) * C + (i + C) % C], dx = px - (i + c[0]) * S, dy = py - (j + c[1]) * S, h = c[4] + c[2] * dx + c[3] * dy - curve * (dx * dx + dy * dy); if (h > hi) { hi = h; k = c[5]; } }
        H[o] += hi * amp; tone[o] += k * tn; } };
    caps(5, 0.9, 0.30, 0.25, 0.62, 0.10); caps(13, 0.9, 0.9, 0.09, 0.42, 0.07);
    for (let y = 0, o = 0; y < N; y++) for (let x = 0; x < N; x++, o++) {
      const k = Math.max(0, Math.min(1, Z[o] * 1.6 + 0.15)); if (!k) continue;
      const v = (y / T + W[o] * 0.9) * 1.25, f = v - Math.floor(v), n = ((Math.floor(v) % 10) + 10) % 10, big = [0.9, 0.3, 0.7, 1, 0.2, 0.8, 0.4, 1, 0.55, 0.25][n];      // 10 beds in 8 m, uneven
      H[o] += 0.13 * k * big * (f < 0.86 ? f / 0.86 : (1 - f) / 0.14); tone[o] += k * (big - 0.55) * 0.10 - (f < 0.07 ? 0.20 * k * big : 0); }     // each bed leans out, then steps back: a shelf
    for (let q = 0; q < 4; q++) { let x = rnd() * N, y = rnd() * N, a = rnd() * 6.283, L = (1.2 + 3 * rnd()) * T, w = 0.1 + rnd() * 0.5;            // cracks: long, bent, tapering
      for (let i = 0; i < L; i++) { a += (rnd() - 0.5) * 0.5; x += Math.cos(a); y += Math.sin(a); const r = w * (1 - i / L) + 0.5, R = Math.ceil(r + 1);
        for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) { const d = Math.hypot(u, v); if (d > r + 1) continue; const o = ((Math.round(y) + v) & (N - 1)) * N + ((Math.round(x) + u) & (N - 1)); H[o] = Math.min(H[o], H[o] - 0.02); tone[o] = Math.max(-0.45, tone[o] - 0.045); } } }
    mn_octave(H, N, 29, 0.014, rnd); mn_octave(tone, N, 6, 0.20, rnd); mn_octave(tone, N, 19, 0.13, rnd);
    let mean = 0; for (let i = 0; i < H.length; i++) mean += H[i]; mean /= H.length; for (let i = 0; i < H.length; i++) H[i] -= mean;
    return [mn_pack(H, N, m, tone, false, 1.6), N];
  }
  const mn_maps = (() => {
    const t0 = performance.now(), mk = ([d, N]) => {
      const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
    const o = { near: mk(mn_near()), mid: mk(mn_mid()), rock: mk(mn_rockTex()), crag: mk(mn_cragTex()) };
    o.ms = Math.round(performance.now() - t0); return o;
  })();

  // ============================================================
  // LUNAR ROCK SURFACE (v0.7.3, rebuilt v0.26.0) — after the Apollo 17
  // Station 6 boulder: grey breccia, pocked, mottled, dust lying on
  // every up-facing surface. Works on any static Phong rock, no UVs:
  // each facet is mapped flat from world space along the nearest of 26
  // directions, so pits stay round and crisp on every face.
  //   smooth = true (needs vertex normals): dust lies smooth, bare rock
  //   keeps its facets. Default: facets everywhere.
  // ============================================================
  function rockify(mat, strength, smooth) {
    const K = (strength == null ? 1 : strength).toFixed(2);
    if (smooth) mat.flatShading = false;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.mnRock = { value: mn_maps.rock }; shader.uniforms.mnCrag = { value: mn_maps.crag };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vRockPos;')
        .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
          { vec4 mnW = vec4(transformed, 1.0);
            #ifdef USE_INSTANCING
              mnW = instanceMatrix * mnW;
            #endif
            vRockPos = (modelMatrix * mnW).xyz; }`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\n#ifndef RK_TOP\n#define RK_TOP 1.0\n#endif\nvarying vec3 vRockPos;\nuniform sampler2D mnRock, mnCrag;\nfloat rkDust, rkBank = 0.0; vec4 rkA; vec4 rkB; vec3 rkWn;')
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
          {
            vec3 faceN = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
            ${smooth ? 'vec3 softN = normal;' : ''}
            vec3 wn = normalize((vec4(faceN, 0.0) * viewMatrix).xyz);
            vec3 ax = normalize(floor(wn * 1.3 + 0.5));
            vec3 tu = abs(ax.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : normalize(cross(vec3(0.0, 1.0, 0.0), ax));
            vec3 tv = cross(ax, tu);
            vec2 uvR = vec2(dot(vRockPos, tu), dot(vRockPos, tv)) + ax.xz * 0.37 + ax.y * 0.19;
            rkA = texture2D(mnRock, uvR * 0.5);                          // 2 m: pits and grain
            rkB = texture2D(mnCrag, uvR * 0.125 + ax.zx * 0.23);         // 8 m: planes, joints, ledges
            rkWn = wn;
            vec2 sB = (rkB.rg - 0.5) * 3.2;
            float shelf = -tv.y * sB.y - tu.y * sB.x;                    // ledges tip up and catch dust
            ${smooth ? 'float upness = (vec4(softN, 0.0) * viewMatrix).y + min(shelf * 0.40, 0.30);' : 'float upness = wn.y + min(shelf * 0.42, 0.40);'}
            rkDust = smoothstep(${smooth ? '0.58, 0.94' : '0.50, 0.88'}, upness + (rkA.b - 0.5) * 0.5) * 0.92;
            /*foot*/
            ${smooth ? 'normal = normalize(mix(faceN, softN, rkDust));' : 'normal = faceN;'}
            vec2 sA = (rkA.rg - 0.5) * 2.0;
            float worn = smoothstep(0.34, 0.66, rkB.b);                  // some planes fresh and clean, some old and pocked
            vec2 sl = (sA * (0.8 + 1.4 * worn) * (1.0 - 0.75 * rkDust * (1.0 - rkBank)) + sB * ${smooth ? '0.75' : '0.62'} * (1.0 - 0.6 * rkDust)) * ${K};
            sl *= mix(0.15, 1.0, smoothstep(-0.30, 0.12, dot(wn, vec3(0.9563, 0.2924, 0.0))));   // no lit crumbs glittering on faces turned from the sun
            normal = normalize(normal - (viewMatrix * vec4(tu * sl.x + tv * sl.y, 0.0)).xyz);
            if (rkBank > 0.0) normal = normalize(mix(normal, (viewMatrix * vec4(wn.x * 0.12, 1.0, wn.z * 0.12, 0.0)).xyz, rkBank * 0.8));
          }`)
        .replace('#include <lights_fragment_begin>', `
          {
            float tone = 1.0 + ((rkA.b - 0.5) * 0.9 + (rkB.b - 0.5) * 1.5) * ${K};
            vec3 bare = diffuseColor.rgb * tone * mix(1.0, rkA.a * rkB.a, ${K});
            bare *= 1.0 - 0.45 * smoothstep(0.05, 0.75, -rkWn.y);        // undersides see no sky and little ground
            vec3 dust = vec3(0.222, 0.217, 0.213) * (0.82 + 0.36 * rkA.b) * mix(RK_TOP, 0.92, rkBank);
            diffuseColor.rgb = mix(bare, dust, rkDust * ${K});
            diffuseColor.rgb *= 1.0 - 0.24 * smoothstep(0.38, 0.95, dot(normal, (viewMatrix * vec4(0.9563, 0.2924, 0.0, 0.0)).xyz));   // same shoulder as the soil on faces square to the sun
            material.diffuseColor = diffuseColor.rgb;
          }
          #include <lights_fragment_begin>`);
    };
    mat.customProgramCacheKey = () => 'lunar-rock-v3-' + K + (smooth ? 's' : '');
    mat.needsUpdate = true;
    return mat;
  }
  rockify(M.rockDark); rockify(M.rockMid); rockify(M.rockLight); rockify(M.outerRock);

  // ============================================================
  // REGOLITH MATERIAL — every lunar-surface mesh (outer field, far
  // ring, crater floor and walls). MeshPhong patched at compile time.
  // v0.26.0: per-pixel value noise replaced by the baked maps above.
  //   near   4 m tile + the same tile at 10.7 m, mirrored: pits, clods, grit
  //   mid    48 m tile + the same at 181 m, mirrored: soft worn craters
  //   blend  the mid tone swings weight between the two near scales, so
  //          neither tile's repeat is ever on show; mipmaps fade it all
  //          to smooth, quiet dust with distance
  //   colour vertex colours carry albedo (real crater list, slides)
  //   surf   x = bare rock (keeps facets), y = settled dust (smooth)
  //   light  Lommel–Seeliger blend (no limb darkening), opposition
  //          surge, and a broad lift looking down-sun
  // ============================================================
  const regolith = new THREE.MeshPhongMaterial({
    shininess: 0,
    // Warm mid-grey, like dark cement: Apollo soil's brightness is the
    // exposure. (Linear value; 0x48 displays around 150/255 in this sun.)
    color: 0x3d3b39,
    flatShading: false
  });
  const REGOLITH_LUNAR_K = 0.5;   // 0 = plain Lambert, 1 = full (capped) Lommel–Seeliger
  const DUST_FACET = 0.10;        // how much low-poly facet survives on dust
  const mn_sunDir = new THREE.Vector3(1, Math.tan(17 * Math.PI / 180), 0).normalize();
  regolith.onBeforeCompile = function(shader) {
    shader.uniforms.mnNear = { value: mn_maps.near };
    shader.uniforms.mnMid = { value: mn_maps.mid };
    shader.uniforms.mnSunDir = { value: mn_sunDir };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWorldPos_regolith;
        #ifdef USE_LUNAR_SURF
          attribute vec2 surf;
          varying vec2 vSurf;
        #endif`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vWorldPos_regolith = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #ifdef USE_LUNAR_SURF
          vSurf = surf;
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWorldPos_regolith;
        #ifdef USE_LUNAR_SURF
          varying vec2 vSurf;
        #endif
        uniform sampler2D mnNear, mnMid;
        uniform vec3 mnSunDir;
        vec2 mnSlope;            // summed ground slope from the maps
        float mnLit = 1.0;       // baked self-shadow, sun only
        vec3 mnSunV;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        {
          vec2 wp = vWorldPos_regolith.xz;
          #ifdef MN_WALL
            wp += normalize(wp) * (vWorldPos_regolith.y + 35.0) * 0.7;    // unstretch the maps on the slope
          #endif
          vec2 wm = vec2(wp.x, -wp.y);
          vec4 n1 = texture2D(mnNear, wp * 0.25);
          vec4 n2 = texture2D(mnNear, wm * 0.0934 + vec2(0.37, 0.61));
          vec4 m1 = texture2D(mnMid, wp * 0.02083);
          vec4 m2 = texture2D(mnMid, wm * 0.00552 + vec2(0.13, 0.42));
          float sway = smoothstep(0.36, 0.64, m1.b * 0.6 + m2.b * 0.4);
          float w1 = mix(1.0, 0.45, sway), w2 = mix(0.35, 0.95, sway), wM = 1.0;
          #ifdef USE_LUNAR_SURF
            float calm = 1.0 - 0.45 * clamp(vSurf.y, 0.0, 1.0);          // settled dust: quieter
            w1 *= calm; w2 *= calm;
          #endif
          #ifdef MN_WALL
            w1 *= 0.6; w2 *= 0.8; wM = 0.7;                               // clean, bright slopes
          #endif
          vec2 flip = vec2(1.0, -1.0);
          vec4 n0 = vec4(0.5, 0.5, 0.5, 1.0); float wc = 0.0;
          #ifndef MN_WALL
            wc = 1.0 - smoothstep(1.6, 6.0, length(vViewPosition));
            vec2 u0 = wp * 1.83, ux = dFdx(u0), uy = dFdy(u0);
            if (wc > 0.0) n0 = textureGrad(mnNear, u0 + vec2(0.21, 0.77), ux, uy);   // half-millimetre grit, read only right by the lens
          #endif
          mnSlope = ((n0.rg - 0.5) * wc * 0.8 + (n1.rg - 0.5) * w1 + (n2.rg - 0.5) * flip * w2 + (m1.rg - 0.5) * wM + (m2.rg - 0.5) * flip * 0.8) * ${(2 * MN_SLOPE).toFixed(2)};
          mnLit = mix(1.0, n0.a, wc * 0.7) * mix(1.0, n1.a, w1) * mix(1.0, n2.a, w2) * mix(1.0, m1.a, wM);
          diffuseColor.rgb *= 1.0 + (n0.b - 0.5) * 0.7 * wc + (n1.b - 0.5) * 0.9 * w1 + (n2.b - 0.5) * 0.5 * w2 + (m1.b - 0.5) * 0.42 + (m2.b - 0.5) * 0.5;
        }`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        {
          vec3 faceN = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
          #ifdef DOUBLE_SIDED
            normal *= faceDirection;                                    // ground is only ever lit from above: slivers seen edge-on must not flip
          #endif
          if (dot(faceN, normal) < 0.0) faceN = -faceN;
          float facet = ${DUST_FACET.toFixed(2)};
          #ifdef USE_LUNAR_SURF
            facet = max(facet, clamp(vSurf.x * 1.3, 0.0, 1.0));          // bare rock keeps its facets
          #endif
          normal = normalize(mix(normal, faceN, facet));
          mnSunV = (viewMatrix * vec4(mnSunDir, 0.0)).xyz;
          float face = dot(normal, mnSunV);                                // flat ground 0.29, a slope square to the sun 1
          mnLit = mix(mnLit, 1.0, 0.85 * smoothstep(0.36, 0.72, face));    // slopes facing the sun lose the long shadows,
          mnLit *= smoothstep(-0.04, 0.12, face);                          // slopes turned away show no lit crumbs
          normal = normalize(normal - (viewMatrix * vec4(mnSlope.x, 0.0, mnSlope.y, 0.0)).xyz);
        }`)
      .replace('#include <lights_phong_pars_fragment>',
        THREE.ShaderChunk.lights_phong_pars_fragment.replace(
          'vec3 irradiance = dotNL * directLight.color;',
          `float dotNV_l = saturate(dot(geometryNormal, geometryViewDir));
           // Lommel–Seeliger: 2μ0/(μ0+μ), = Lambert at normal view, no limb darkening.
           // Capped at 1.7× Lambert: uncapped, a 17° sun seen from eye height
           // ran ~5× and tone mapping flattened the floor to white (v0.6.2 test).
           float ls = min(2.0 * dotNL / max(dotNL + dotNV_l, 1e-3), dotNL * 1.7);
           float phase = dot(geometryViewDir, directLight.direction);
           float surge = 1.0 + 0.18 * exp(-(1.0 - saturate(phase)) * 22.0);
           float isSun = step(0.9995, dot(directLight.direction, mnSunV));
           surge *= mix(1.0, (0.96 + 0.16 * phase) * mnLit * (1.0 - 0.36 * smoothstep(0.38, 0.95, dotNL)), isSun);       // brighter down-sun, darker into it
           vec3 irradiance = mix(dotNL, ls, ${REGOLITH_LUNAR_K.toFixed(2)}) * surge * directLight.color;`))
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        #ifdef MN_WALL
          reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.020, 0.0205, 0.022);   // light thrown back off the sunlit floor
        #endif`);
  };
  regolith.customProgramCacheKey = () => 'regolith-lunar-v4';
  // clone() drops onBeforeCompile and the cache key: always clone through this.
  function mn_dustMat(key, defines) {
    const m = regolith.clone(); m.vertexColors = true; m.defines = Object.assign({}, m.defines, { USE_LUNAR_SURF: '' }, defines);
    m.onBeforeCompile = regolith.onBeforeCompile; m.customProgramCacheKey = () => 'regolith-lunar-v4-' + key; return m;
  }
