// ============================================================================
// ============================================================================
// WATER — one material for every sea, loch, lake and river.
//
// WATERTEX: two tiling textures built once at boot and shared by all worlds.
//  wave  slopes of a directional wind-wave spectrum. RGBA = the slope field and
//        its quadrature (a quarter period later), so ONE fetch rotated by
//        cos/sin of a phase gives waves that travel at the deep-water phase
//        speed inside groups that travel at half of it — not a sliding picture.
//  foam  R foam lace, G smooth patches (gusts), B rounder noise, A streaks.
//        Every channel is rank-equalised: "value > 1 - c" covers a fraction c.
// ============================================================================
const WATERTEX = (() => {
  const N = 256;
  let made = null;
  function rngOf(a) {                                    // own stream: never touches a gameplay RNG
    return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function ifft2(re, im) {                               // in-place radix-2, N × N
    const cs = new Float32Array(N / 2), sn = new Float32Array(N / 2);
    for (let i = 0; i < N / 2; i++) { cs[i] = Math.cos(2 * Math.PI * i / N); sn[i] = Math.sin(2 * Math.PI * i / N); }
    const pass = (o, st) => {
      for (let i = 1, j = 0; i < N; i++) {
        let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b;
        if (i < j) { const p = o + i * st, q = o + j * st; let t = re[p]; re[p] = re[q]; re[q] = t; t = im[p]; im[p] = im[q]; im[q] = t; }
      }
      for (let len = 2; len <= N; len <<= 1) for (let h = len >> 1, k = N / len, s = 0; s < N; s += len) for (let j = 0; j < h; j++) {
        const p = o + (s + j) * st, q = p + h * st, c = cs[j * k], d = sn[j * k];
        const xr = re[q] * c - im[q] * d, xi = re[q] * d + im[q] * c;
        re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi;
      }
    };
    for (let y = 0; y < N; y++) pass(y * N, 1);
    for (let x = 0; x < N; x++) pass(x, N);
  }
  function waves() {
    const rnd = rngOf(0x5ea51de), g = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.28318 * rnd());
    const M = N * N, xr = new Float32Array(M), xi = new Float32Array(M), zr = new Float32Array(M), zi = new Float32Array(M);
    // +u is downwind. Slope energy is flat per octave between 4 and 34 cycles a
    // tile (the equilibrium range), spread about the wind like cos^2.
    for (let kz = -40; kz <= 40; kz++) for (let kx = 1; kx <= 40; kx++) {
      const k = Math.hypot(kx, kz); if (k < 3.2 || k > 38) continue;
      const c = kx / k, spread = 0.34 + 0.66 * c * c;
      const e = Math.min(1, (k - 3.2) / 2) * Math.min(1, (38 - k) / 10) * spread / k, ar = g() * e, ai = g() * e;
      const o = ((kz + N) % N) * N + kx;                 // slope = i k a
      xr[o] = -ai * kx / k; xi[o] = ar * kx / k; zr[o] = -ai * kz / k; zi[o] = ar * kz / k;
    }
    ifft2(xr, xi); ifft2(zr, zi);
    let v = 0; for (let i = 0; i < M; i++) v += xr[i] * xr[i] + zr[i] * zr[i];
    const s = 127.5 / (3.2 * Math.sqrt(v / M)), out = new Uint8Array(M * 4), q = x => Math.max(0, Math.min(255, Math.round(127.5 + x * s)));
    for (let i = 0; i < M; i++) { out[i * 4] = q(xr[i]); out[i * 4 + 1] = q(zr[i]); out[i * 4 + 2] = q(xi[i]); out[i * 4 + 3] = q(zi[i]); }
    return out;                                          // decoded with * 3.2: unit mean-square slope
  }
  function foam() {
    const M = N * N, out = new Uint8Array(M * 4), f = new Float32Array(M);
    const lattice = (nx, ny, seed) => { const r = rngOf(seed), a = new Float32Array(nx * ny); for (let i = 0; i < a.length; i++) a[i] = r(); return a; };
    const sm = t => t * t * t * (t * (t * 6 - 15) + 10);
    function fbm(dst, nx, ny, oct, seed, gain) {         // tiling value noise, summed
      for (let o = 0, w = 1; o < oct; o++, nx *= 2, ny *= 2, w *= gain) {
        const a = lattice(nx, ny, seed + o * 77);
        for (let y = 0; y < N; y++) { const v = (y + 0.5) / N * ny + o * 0.37, j = Math.floor(v), t = sm(v - j), j0 = (j % ny) * nx, j1 = ((j + 1) % ny) * nx;
          for (let x = 0; x < N; x++) { const u = (x + 0.5) / N * nx + o * 0.61, i = Math.floor(u), q = sm(u - i), i0 = i % nx, i1 = (i + 1) % nx;
            const p = a[j0 + i0] + (a[j0 + i1] - a[j0 + i0]) * q, r = a[j1 + i0] + (a[j1 + i1] - a[j1 + i0]) * q; dst[y * N + x] += (p + (r - p) * t - 0.5) * w; } }
      }
    }
    function cells(dst, n, seed, w, warp) {              // bright walls between jittered cells: bubble rafts
      const r = rngOf(seed), px = new Float32Array(n * n), py = new Float32Array(n * n); for (let i = 0; i < n * n; i++) { px[i] = r(); py[i] = r(); }
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const k = y * N + x, u = x / N * n + warp[k] * 1.5 + n, v = y / N * n + warp[(k + 9001) % M] * 1.5 + n, i = Math.floor(u), j = Math.floor(v);
        let a = 9, b = 9;
        for (let dj = -1; dj < 2; dj++) for (let di = -1; di < 2; di++) {
          const c = ((j + dj + n) % n) * n + (i + di + n) % n, ex = i + di + px[c] - u, ey = j + dj + py[c] - v, d = ex * ex + ey * ey;
          if (d < a) { b = a; a = d; } else if (d < b) b = d;
        }
        dst[k] += w * (1 - Math.min(1, (Math.sqrt(b) - Math.sqrt(a)) * 1.6));
      }
    }
    const sorted = new Float32Array(M);
    function store(ch) {                                 // rank-equalise through a 1024-step CDF
      sorted.set(f); sorted.sort(); const lo = sorted[0], hi = sorted[M - 1], cdf = new Float32Array(1025);
      for (let i = 0, j = 0; i <= 1024; i++) { const v = lo + (hi - lo) * i / 1024; while (j < M && sorted[j] <= v) j++; cdf[i] = j / M; }
      for (let i = 0; i < M; i++) out[i * 4 + ch] = 255 * cdf[Math.min(1024, Math.round((f[i] - lo) / (hi - lo) * 1024))];
      f.fill(0);
    }
    const warp = new Float32Array(M); fbm(warp, 6, 6, 3, 11, 0.55);
    cells(f, 9, 5, 0.6, warp); cells(f, 21, 6, 0.4, warp); for (let i = 0; i < M; i++) f[i] += warp[i] * 0.9; store(0);
    fbm(f, 3, 3, 4, 21, 0.45); store(1);
    fbm(f, 7, 7, 4, 31, 0.6); store(2);
    fbm(f, 2, 22, 3, 41, 0.6); store(3);
    return out;
  }
  return () => {
    if (made) return made;
    const mk = (d, aniso) => {
      const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
    };
    return (made = { wave: mk(waves(), 2), foam: mk(foam(), 1) });
  };
})();

// ----------------------------------------------------------------------------
// createWater(opts) → { mesh, update(playerPos) }
//   opts: map, wind, far (the coarse terrain), genH(gx, gz), seaAt(gx, gz) | null,
//         riverC(gz), origin() → fills a Vector2 with the float64 floating origin
//
// The surface is flat for gameplay (y = 0); on 'high' the nearest ~120 m are
// lifted by a long, low swell that is purely visual.
// ----------------------------------------------------------------------------
const WATER_LOOK = {
  // k: absorption per metre of water. deep: light scattered back by bottomless
  // water. bed: sunlit bottom seen through it. bank: what a shore reflects as.
  alpine:   { k: [0.50, 0.29, 0.35], deep: [0.0092, 0.0158, 0.0182], bed: [0.27, 0.27, 0.21], bank: [0.050, 0.078, 0.034], rough: 0.75 },
  coastal:  { k: [0.40, 0.185, 0.225], deep: [0.0088, 0.0176, 0.0245], bed: [0.56, 0.52, 0.40], bank: [0.070, 0.068, 0.054], rough: 1.0 },
  highland: { k: [0.43, 0.200, 0.255], deep: [0.0088, 0.0168, 0.0228], bed: [0.46, 0.42, 0.32], bank: [0.052, 0.062, 0.034], rough: 1.0 },
};
const PEAT = { k: [0.48, 0.66, 1.15], deep: [0.0090, 0.0145, 0.0135], bed: [0.30, 0.24, 0.15] };   // highland fresh water

const WATER_VERT = `
  uniform vec2 uGrid; uniform vec2 uCamP;
  varying vec3 vRel; varying vec3 vSwell;
  #include <common>
  #include <fog_pars_vertex>
  #include <shadowmap_pars_vertex>
  #ifdef W_HIGH
    uniform vec4 uSwell[4]; uniform sampler2D uFarTex; uniform vec4 uFarM;
    ${ATMO.groundGLSL}
  #endif
  void main() {
    vec3 wp = vec3(position.x + uGrid.x, 0.0, position.z + uGrid.y);
    vSwell = vec3(0.0);
    #ifdef W_HIGH
      vec2 e = wp.xz - cameraPosition.xz, p = e + uCamP;
      float fade = 1.0 - smoothstep(60.0, 125.0, length(e));
      if (fade > 0.0) {
        vec2 g = atmoGround(wp.xz);
        float open = texture2D(uFarTex, (wp.xz - uFarM.xy) * uFarM.z).g;
        fade *= open * open * mix(0.5, smoothstep(0.1, 3.5, -g.x), g.y);
        for (int i = 0; i < 4; i++) {
          float a = dot(uSwell[i].xy, p) - uSwell[i].z;
          vSwell += fade * uSwell[i].w * vec3(cos(a), -sin(a) * uSwell[i].xy);
        }
        wp.y = vSwell.x;
      }
    #endif
    vRel = wp - cameraPosition;
    vec4 worldPosition = vec4(wp, 1.0);
    vec3 transformedNormal = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
    vec4 mvPosition = viewMatrix * worldPosition;
    gl_Position = projectionMatrix * mvPosition;
    #include <shadowmap_vertex>
    #include <fog_vertex>
  }`;

const WATER_FRAG = `
  varying vec3 vRel; varying vec3 vSwell;
  uniform vec2 uCamP; uniform float uPix; uniform float uT;
  uniform sampler2D uWave; uniform sampler2D uFoam;
  uniform vec4 uBand[W_BANDS]; uniform vec4 uBandP[W_BANDS];   // (a, b, scroll) ; (cos, sin) × slope scale, log2(tile / 256 m), rms slope
  uniform vec4 uLong[2]; uniform vec4 uGustA; uniform vec4 uGustB; uniform vec4 uCapM; uniform vec4 uCapN;
  uniform sampler2D uFarTex; uniform vec4 uFarM;               // r height, g exposure, b metres from river line, a saltness
  uniform vec3 uK; uniform vec3 uDeep; uniform vec3 uBed; uniform vec3 uKf; uniform vec3 uDeepF; uniform vec3 uBedF; uniform vec3 uBank; uniform float uRough;
  #include <common>
  #include <packing>
  #include <lights_pars_begin>
  #include <fog_pars_fragment>
  #include <shadowmap_pars_fragment>
  ${ATMO.groundGLSL}
  ${ATMO.cloudGLSL}

  vec2 lat(vec4 m, vec2 p) { return vec2(m.x * p.x + m.y * p.y, -m.y * p.x + m.x * p.y) + m.zw; }
  // samples taken inside branches carry their own gradients (implicit ones are undefined there)
  vec4 fm(vec2 uv, vec2 m, vec4 g) { return texture2DGradEXT(uFoam, uv, g.xy * m, g.zw * m); }
  float hNear(vec2 xz) { return texture2D(uHeightTex, ((xz + uOrigin) / 3.0 + 0.5) / 640.0).r; }
  float hFar(vec2 xz) { return texture2D(uFarTex, (xz - uFarM.xy) * uFarM.z).r; }

  // slope of one wave band (see WATERTEX). keep = share of its waves still wider
  // than a pixel: mipmaps remove the rest from the slope and we hand exactly
  // that share to the roughness, so glitter widens with distance and never boils.
  vec2 band(vec4 m, vec4 b, vec2 p, float amp, float lf, vec4 g, inout float var) {
    float keep = clamp(1.167 - (lf - b.z) * 0.278, 0.0, 1.0), a = b.w * amp;
    var += a * a * (1.0 - keep);
    if (keep <= 0.0) return vec2(0.0);                         // from height the fine bands cost nothing
    vec4 t = texture2DGradEXT(uWave, lat(m, p), vec2(m.x * g.x + m.y * g.y, m.x * g.y - m.y * g.x), vec2(m.x * g.z + m.y * g.w, m.x * g.w - m.y * g.z)) - 0.5;
    vec2 s = (t.xy * b.x + t.zw * b.y) * amp;
    return vec2(m.x * s.x - m.y * s.y, m.y * s.x + m.x * s.y);      // tile axes → world
  }

  void main() {
    float dist = length(vRel);
    vec3 V = -vRel / dist;
    vec3 wp = vRel + cameraPosition;
    vec2 p = vRel.xz + uCamP;

    // ---- where are we: depth, exposure, salt
    vec4 F = texture2D(uFarTex, (wp.xz - uFarM.xy) * uFarM.z);
    vec2 re = min(wp.xz - uHeightRect.xy, uHeightRect.zw - wp.xz);
    float nearW = clamp(min(re.x, re.y) / 60.0, 0.0, 1.0);     // cross-fade to the coarse heights: no seam at the edge
    float hN = nearW > 0.0 ? hNear(wp.xz) : F.r;
    // out there the drawn ground is finer than our map; a pixel that survived the
    // depth test IS water, so where the map says land it is a channel
    // too narrow for it: the higher the banks, the deeper we take it to be
    float depth = vSwell.x - mix(-max(-F.r, 0.5 + 0.7 * clamp(F.r + 0.5, 0.0, 6.0)), hN, nearW);
    if (depth < -0.02) discard;
    float open = F.g, salt = F.a, river = (1.0 - salt) * (1.0 - smoothstep(0.10, 0.30, open));

    vec4 gp = vec4(dFdx(p), dFdy(p));                          // for fm()

    // metres of water across a pixel, allowing for anisotropic filtering
    float foot = dist * uPix * max(1.0, 1.0 / (max(V.y, 0.01) * W_ANISO)), lf = log2(foot);

    // ---- wind on the water: gust patches darken it, slicks lie between them
    float g1 = texture2D(uFoam, lat(uGustA, p)).g, g2 = texture2D(uFoam, lat(uGustB, p)).g;
    float gust = smoothstep(0.15, 0.95, 0.55 * g1 + 0.45 * g2);
    float ruffle = mix(0.24, 0.46, open) + mix(0.52, 0.80, open) * gust;
    ruffle *= mix(1.0, 0.55, river);
    float bigw = (0.10 + 0.90 * open) * smoothstep(0.0, 2.5, depth) * (0.8 + 0.35 * gust);

    // ---- surface slope
    float var = 0.0;
    vec2 s = vSwell.yz;
    { // the long swell under the chop, in uneven sets
      float la = dot(uLong[0].xy, p) - uLong[0].z, lb = dot(uLong[1].xy, p) - uLong[1].z, set = open * open * smoothstep(0.5, 4.0, depth) * smoothstep(14.0, 5.0, foot);
      s -= set * (uLong[0].xy * (uLong[0].w * (0.5 + g1) * sin(la)) + uLong[1].xy * (uLong[1].w * (1.4 - g1) * sin(lb))); }
    s += band(uBand[0], uBandP[0], p, bigw * uRough, lf, gp, var);
    s += band(uBand[1], uBandP[1], p, mix(0.25, 1.0, open) * ruffle * uRough, lf, gp, var);
    s += band(uBand[2], uBandP[2], p, ruffle * uRough, lf, gp, var);
    #ifdef W_HIGH
      s += band(uBand[3], uBandP[3], p, ruffle * uRough, lf, gp, var);
    #else
      var += 0.0030 * ruffle * ruffle;
    #endif
    // current: long streaks drawn along the river line
    if (river > 0.01) {
      float st = fm(vec2(p.y / 96.0 - uT * 0.011, F.b / 24.0), vec2(1.0 / 60.0), gp.yxwz).a - 0.5;
      s += river * vec2(st * 0.07, (fm(vec2(F.b, p.y - uT * 1.3) / 15.0, vec2(1.0 / 15.0), gp).b - 0.5) * 0.07) * smoothstep(0.35, 0.05, foot);
    }
    vec3 N = normalize(vec3(-s.x, 1.0, -s.y));
    float sig = sqrt(var);

    // ---- light
    float sh = 1.0;
    #if NUM_DIR_LIGHT_SHADOWS > 0
      { // five taps, not three's seventeen: water never shows a crisp shadow edge
        vec3 sc = vDirectionalShadowCoord[0].xyz; vec2 q = abs(sc.xy - 0.5); float e = max(q.x, q.y);
        if (e < 0.5 && sc.z < 1.0) {
          vec2 tx = 1.3 / directionalLightShadows[0].shadowMapSize; float z = sc.z + directionalLightShadows[0].shadowBias; sc.xy += s * tx * 6.0;
          sh = 0.2 * (texture2DCompare(directionalShadowMap[0], sc.xy, z) + texture2DCompare(directionalShadowMap[0], sc.xy + tx * vec2(1.0, 0.4), z) + texture2DCompare(directionalShadowMap[0], sc.xy + tx * vec2(-0.4, 1.0), z)
            + texture2DCompare(directionalShadowMap[0], sc.xy - tx * vec2(1.0, 0.4), z) + texture2DCompare(directionalShadowMap[0], sc.xy - tx * vec2(-0.4, 1.0), z));
          sh = mix(sh, 1.0, smoothstep(0.42, 0.5, e));
        } }
    #endif
    float cl = atmoCloudSun(wp);
    vec3 sun = directionalLights[0].color * (sh * cl);
    vec3 amb = vec3(0.62, 0.80, 1.05) * (0.75 + 0.25 * cl);
    float NV = max(dot(N, V), 0.02);

    // ---- body: Beer–Lambert through the water to an assumed pale bed. The real
    // bed shows through the alpha in the first metre or two and hands over to this.
    vec3 k = mix(uKf, uK, salt), deepC = mix(uDeepF, uDeep, salt), bedC = mix(uBedF, uBed, salt);
    float path = depth * (1.0 + 0.75 / max(V.y + 0.55, 0.3));
    vec3 T = exp(-k * path);
    vec3 E = (sun * 0.75 + amb) * RECIPROCAL_PI;
    vec3 Eb = mix((directionalLights[0].color * 0.75 + amb) * RECIPROCAL_PI, E, 0.72);   // light bleeds sideways under water: shadows are soft in it
    vec3 body = vec3(0.0);
    if (T.g > 0.02) {                                          // patches of weed and sand, while they can be seen
      float bedN = fm(p / 320.0, vec2(1.0 / 320.0), gp).g * 0.65 + fm(p / 80.0, vec2(1.0 / 80.0), gp).b * 0.35;
      body = bedC * mix(0.45, 1.1, smoothstep(0.3, 0.6, bedN)) * T;
    }
    body += deepC * (1.0 - T * T.g) * 3.14159 * (0.85 + 0.3 * g1);
    #ifdef W_HIGH
      // caustic net on the sunlit bottom of the shallows
      if (depth < 7.0 && foot < 0.22) { float ca = fm(p / 15.0 + s * 0.35 + uT * vec2(0.011, 0.007), vec2(1.0 / 15.0), gp).r;
      body += bedC * T * smoothstep(0.62, 1.0, ca) * 0.55 * sh * cl * smoothstep(0.1, 0.8, depth) * exp(-depth * 0.35) * smoothstep(7.0, 4.0, depth) * smoothstep(0.22, 0.04, foot); }
    #endif
    body *= Eb * mix(1.10, 0.78, gust);                        // cat's-paws read as dark patches running downwind
    body *= clamp(1.0 + 1.7 * dot(s, ATMO_SUN.xz) + 1.1 * dot(s, -V.xz), 0.45, 1.8);   // faces turned to the light let more of it in
    // sun shining through the backs of waves between us and it
    float back = max(dot(normalize(V.xz + 1e-4), -ATMO_SUN.xz), 0.0);
    body += sun * deepC * vec3(0.8, 1.5, 0.9) * (back * open * (1.0 - V.y) * clamp(0.35 + 5.0 * dot(s, normalize(V.xz + 1e-4)), 0.0, 1.6));

    // ---- reflection: the real sky, the clouds in it, and the banks
    float fr = 0.02 + 0.98 * pow(1.0 - NV, 5.0 / (1.0 + 2.9 * sig + 3.0 * var)) / (1.0 + 22.7 * var / (sig + 0.02) * sqrt(sig));   // rough-sea mean Fresnel
    vec3 R = reflect(-V, N);
    R.y = abs(R.y) + sig * 0.75 * (1.0 - NV);                  // we mostly see the faces tilted toward us
    R = normalize(R);
    vec3 hor = pow(fogColor, vec3(2.2));
    vec3 sky = atmoSky(R, hor);
    { vec3 Rc = reflect(-V, normalize(vec3(-s.x * 0.22, 1.0, -s.y * 0.22)));                // clouds mirrored by the broad swell: every ripple would make it sparkle grey
      float cr = 1.0 - atmoCloudSun(wp + Rc * (260.0 / max(Rc.y, 0.12)));
      sky = mix(sky, vec3(0.80, 0.84, 0.90), cr * 0.5 * smoothstep(0.05, 0.3, R.y)); }
    float occ = 0.0, tHit = 0.0;
    if (R.y < 0.6 && open < 0.93) {               // only where land is near
      vec2 rd = R.xz; float soft = 0.05 + sig * 0.9;           // march the ray over the height maps
      for (int i = 0; i < W_MARCH; i++) {
        float t = (i == 0 ? 10.0 : i == 1 ? 34.0 : i == 2 ? 90.0 : 240.0) * W_STEP;
        vec2 q = wp.xz + rd * t;
        float hh = (i < 3 && nearW > 0.99) ? hNear(q) : hFar(q);
        float o = smoothstep(-0.5, 1.0, (hh - R.y * t) / (1.0 + soft * t));
        if (hh > 0.5 && o > occ) { occ = o; tHit = t; }
      }
    }
    vec3 bank = uBank * E * 2.2;
    sky = mix(sky, mix(bank, hor, atmoHaze(tHit)), occ * mix(0.88, 0.50, open) * (0.45 + 0.75 * g1) * smoothstep(420.0, 60.0, tHit) * smoothstep(0.6, 0.45, R.y));

    // ---- sun glitter: probability that a facet mirrors the sun at us
    vec3 H = normalize(V + ATMO_SUN);
    float v1 = var * 0.5 + 0.0011 + 0.0012 * ruffle;
    vec2 ds = H.xz / H.y + s;
    float clo = smoothstep(0.16, 0.03, foot);
    if (clo > 0.0) { // close to: capillary ripples too small for the wave bands shatter each glint, so it is never a smooth white blob
      vec2 cq = vec2(0.8 * p.x + 0.6 * p.y, (0.8 * p.y - 0.6 * p.x) * 1.6) / 1.6;   // long across the wind; every factor closes on the 1920 m torus and the 3600 s clock
      vec4 cg = vec4(0.8 * gp.x + 0.6 * gp.y, 0.8 * gp.y - 0.6 * gp.x, 0.8 * gp.z + 0.6 * gp.w, 0.8 * gp.w - 0.6 * gp.z) * vec4(1.0, 1.6, 1.0, 1.6) / 1.6;
      vec2 r1 = texture2DGradEXT(uWave, cq + vec2(uT * 0.31, uT * 0.12), cg.xy, cg.zw).xy, r2 = texture2DGradEXT(uWave, cq.yx * 0.625 + vec2(-uT * 0.17, uT * 0.23), cg.yx * 0.625, cg.wz * 0.625).xy;
      ds += (r1 + r2 - 1.0) * 0.55 * clo; v1 += 0.0016 * clo; }
    float hy2 = H.y * H.y;
    float pr = exp(-dot(ds, ds) / (2.0 * v1)) / (6.2832 * v1);
    float f1 = 1.0 - max(dot(V, H), 0.0), f2 = f1 * f1, fh = 0.02 + 0.98 * f2 * f2 * f1;
    vec3 spec = sun * (pr * fh / (4.0 * max(V.y, 0.35 * sig + 0.03) * hy2 * hy2));
    { // the path of the sun: a field of glints with blue between them, never one white sheet
      float patch_ = 0.30 + 1.05 * smoothstep(0.25, 0.75, 0.55 * g1 + 0.45 * g2), tilt = clamp(0.62 + 7.0 * dot(s, ATMO_SUN.xz), 0.12, 1.25);
      spec = 1.9 * (1.0 - exp(-spec * patch_ / 1.9)) * mix(tilt, 0.62, clamp(var * 14.0, 0.0, 1.0)); }       // from far off the glitter is a sheen, not a white sheet

    // ---- foam
    float foam = 0.0, milk = 0.0, edge = 0.05, lace = 0.5, sea = open * salt;
    bool shallow = depth < (sea > 0.15 ? 8.0 : 3.4);            // surge reaches out over the deep foot of a cliff
    #ifdef W_CAPS
      bool mean1 = foot > 1.5;                                   // one pixel holds a whole patch: use the mean
      if (!mean1 || shallow) {
    #else
      if (shallow) {
    #endif
      lace = fm(p / 12.0 + s * 0.15, vec2(1.0 / 12.0), gp).r;
      #ifdef W_HIGH
        if (foot < 0.12) lace = mix(lace, fm(p.yx / 3.2 + s * 0.3, vec2(1.0 / 3.2), gp.yxwz).r, 0.30 * smoothstep(0.12, 0.02, foot));
      #endif
    }
    if (shallow) {
      vec2 gr = nearW > 0.5 ? vec2(hNear(wp.xz + vec2(4.0, 0.0)), hNear(wp.xz + vec2(0.0, 4.0))) - hN : vec2(1.0);
      float bs = max(length(gr) * 0.25, 0.035);                // bed slope → metres from the water's edge
      float sd = depth / bs;
      float swN = fm(p / 120.0 + uT * 0.002, vec2(1.0 / 120.0), gp).b;
      float beach = smoothstep(0.5, 0.15, bs);                  // 1 on sand, 0 against a rock wall
      edge = (0.05 + sea * 0.22 * (0.5 + 0.5 * sin(uT * 1.05 + swN * 17.0))) * beach;
      if (sea > 0.02) {
        float w = sd / 11.0 + uT / 6.5 + swN * 3.2;            // crests of equal phase move shoreward
        float cr = fract(w), idn = fract(floor(w) * 0.618);
        float zone = smoothstep(30.0, 9.0, sd) * smoothstep(3.2, 1.0, depth);
        float live = smoothstep(0.25, 0.75, fm(p / 80.0 + idn * vec2(0.37, 0.61), vec2(1.0 / 80.0), gp).g);
        float c = zone * live * (exp(-cr * 5.0) + 0.8 * smoothstep(0.84, 1.0, cr)) * 0.92;
        // surge: only where the sea runs onto the shore, each stretch in its own
        // time; it rises fast, spreads, then drains to a milky backwash
        float face = smoothstep(-0.25, 0.45, dot(gr / max(length(gr), 0.01), normalize(uBand[0].xy)));
        float place = fm(p / 48.0 + 0.31, vec2(1.0 / 48.0), gp).b, ph = fract(uT / 5.6 + swN * 2.0 + place * 0.35);
        float rise = smoothstep(0.0, 0.16, ph) * (1.0 - smoothstep(0.22, 0.95, ph)), wash = smoothstep(0.0, 0.2, ph) * (1.0 - smoothstep(0.55, 1.0, ph));
        float run = mix(0.6, 7.5, smoothstep(0.25, 0.9, place)) * (0.35 + 0.65 * wash), power = face * smoothstep(0.12, 0.42, sea);
        float hug = mix(depth / 1.15, sd, beach);              // on a wall depth/slope is all steps: use depth
        c = max(c * mix(0.35, 1.0, face), power * smoothstep(run, run * 0.15, hug) * (0.30 + 0.66 * rise) * smoothstep(0.10, 0.45, place));
        milk = power * smoothstep(run * 1.6, 0.0, hug) * wash * 0.45;
        c *= smoothstep(0.03, 0.45, sea);
        foam = smoothstep(1.0 - c, 1.0 - c + 0.42, lace) * smoothstep(0.0, 0.12, c);
        float lead = depth - edge;                             // bright lip of the run-up
        // where the sea meets rock there is always some white: a broken collar that breathes with the swell
        float col_ = (1.0 - beach) * smoothstep(0.05, 0.4, sea) * smoothstep(4.5 + 2.5 * place, 0.2, depth) * (0.55 + 0.45 * rise);
        foam = max(foam, 0.80 * col_ * smoothstep(0.95 - 0.60 * col_, 1.25 - 0.60 * col_, lace + 0.25 * swN));
        foam = max(foam, smoothstep(0.09, 0.0, abs(lead - 0.03)) * 0.8 * beach * smoothstep(0.25, 0.8, lace + 0.25) * smoothstep(0.05, 0.4, sea));
      }
      if (river > 0.45) {                                      // riffles where the river runs thin
        float rf = smoothstep(0.45, 0.9, river) * smoothstep(0.9, 0.3, depth) * smoothstep(0.6, 2.0, sd);
        float rn = fm(vec2(F.b, p.y - uT * 1.6) / vec2(9.0, 24.0), vec2(1.0 / 9.0, 1.0 / 24.0), gp).r;
        foam = max(foam, 0.5 * smoothstep(1.02 - 0.3 * rf, 1.25 - 0.3 * rf, rn) * rf);
      }
    }
    #ifdef W_CAPS
    float cw = smoothstep(0.25, 0.8, gust) * smoothstep(0.62, 0.92, open) * salt;
    if (cw > 0.01) {
      // whitecaps: born on exposed water in the gusts, torn into streaks, gone in a few seconds
      // (two lattices at different angles and sizes: their sum does not repeat in sight)
      float a = fm(lat(uCapM, p), vec2(length(uCapM.xy)), gp).b, b = fm(lat(uCapN, p), vec2(length(uCapN.xy)), gp).b;
      float raw = a * 0.5 + b * 0.5, cap = smoothstep(0.80, 0.97, raw) * cw, tear = smoothstep(0.30, 0.95, lace);
      cap = mix(cap * tear * (0.35 + 0.65 * tear), cap * 0.30, smoothstep(0.25, 1.0, foot));       // torn through by dark water, thinning to a veil at its edge
      foam = max(foam, min(cap * 1.25, 0.80));
    }
    #endif
    vec3 foamC = vec3(0.74, 0.80, 0.85) * (E + 0.06) * (0.80 + 0.30 * lace);

    // ---- compose (premultiplied, then back to straight alpha)
    float a = 1.0 - exp(-depth * 0.62 * (1.0 + 0.6 / max(V.y, 0.25)));
    float film = smoothstep(edge - 0.10, edge + 0.10, depth);  // 0: only wet sand left behind by the swash
    vec3 col = body * a * (1.0 - fr) * film + (sky * fr + spec) * mix(0.55, 1.0, film);
    float alpha = 1.0 - (1.0 - a * film) * (1.0 - fr) * mix(0.84, 1.0, film);
    col = mix(col, foamC * vec3(0.42, 0.62, 0.62), milk); alpha = mix(alpha, 1.0, milk);
    col = mix(col, foamC, foam); alpha = mix(alpha, 1.0, foam);
    float rim = smoothstep(0.0, 0.07, depth);
    gl_FragColor = vec4(col / max(alpha, 0.02), 1.0);
    alpha = clamp(alpha + max(spec.r - 1.0, 0.0) * 0.2, 0.0, 1.0) * rim;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.a = alpha;
  }`;

// The coarse map of all water within ~3.8 km: height, wind exposure, river line
// and saltness on the far terrain's own 48 m grid. Shared by every world.
let waterFarTex = null;

function createWater(opts) {
  const high = ATMO.high, tex = WATERTEX(), look = WATER_LOOK[opts.map] || WATER_LOOK.alpine, fresh = opts.map === 'highland' ? PEAT : look;
  const W = 161, CELL = 48, PERIOD = 1920, TAU = Math.PI * 2, G = 9.81;
  if (!waterFarTex) {
    waterFarTex = new THREE.DataTexture(new Uint16Array(W * W * 4), W, W, THREE.RGBAFormat, THREE.HalfFloatType);
    waterFarTex.minFilter = waterFarTex.magFilter = THREE.LinearFilter;
  }
  const wl = Math.hypot(opts.wind.x, opts.wind.z) || 1, wx = opts.wind.x / wl, wz = opts.wind.z / wl, U = wl;

  // ---- wave bands. A tile's axes must be a Gaussian integer / 1920 so that the
  // pattern closes on the 1920 m torus at any angle: no jump on a rebase.
  const lattice = (size, ang) => {
    const c = Math.cos(ang), s = Math.sin(ang), n = PERIOD / size;
    const a = Math.round(n * (wx * c - wz * s)), b = Math.round(n * (wx * s + wz * c));
    return new THREE.Vector4(a / PERIOD, b / PERIOD, 0, 0);
  };
  //            tile m, angle off the wind, rms slope
  const BANDS = [[210, 0.30, 0.085], [47, -0.42, 0.100], [12.7, 0.35, 0.115], [4.7, -0.5, 0.125]].slice(0, high ? 4 : 3);
  const uBand = [], uBandP = [], bandW = [];
  for (const [size, ang, rms] of BANDS) {
    const m = lattice(size, ang), L = 1 / Math.hypot(m.x, m.y), k0 = TAU * 9 / L, w0 = Math.sqrt(G * k0);
    uBand.push(m); uBandP.push(new THREE.Vector4(1, 0, Math.log2(L / 256), rms));
    bandW.push([w0 / 2, w0 / (2 * k0) / L, 6.4 * rms * L]);             // residual frequency; group velocity in tiles / s
  }
  const gustA = lattice(620, 0.5), gustB = lattice(173, -0.35), capM = lattice(43, 0.12), capN = lattice(29.5, -0.75);
  const gA = U * 0.8 * Math.hypot(gustA.x, gustA.y), gB = U * 1.0 * Math.hypot(gustB.x, gustB.y), gC = 1.6 * Math.hypot(capM.x, capM.y), gN = 0.7 * Math.hypot(capN.x, capN.y);

  // ---- near-field swell ('high'): total amplitude 0.31 m in the open sea
  const swell = [], swellW = [];
  if (high) for (const [len, ang, amp] of [[96, 0.15, 0.13], [61, -0.28, 0.09], [33, 0.45, 0.055], [18, -0.1, 0.035]]) {
    const c = Math.cos(ang), s = Math.sin(ang), n = PERIOD / len;
    const kx = Math.round(n * (wx * c - wz * s)) * TAU / PERIOD, kz = Math.round(n * (wx * s + wz * c)) * TAU / PERIOD;
    swell.push(new THREE.Vector4(kx, kz, 0, amp)); swellW.push(Math.sqrt(G * Math.hypot(kx, kz)));
  }

  // the first two carry on in the normals to any distance, steeper than the geometry dares
  const long = [], longW = [];
  for (const [len, ang, slope] of [[96, 0.15, 0.052], [61, -0.28, 0.044]]) {
    const c = Math.cos(ang), s = Math.sin(ang), n = PERIOD / len;
    const kx = Math.round(n * (wx * c - wz * s)) * TAU / PERIOD, kz = Math.round(n * (wx * s + wz * c)) * TAU / PERIOD, k = Math.hypot(kx, kz);
    long.push(new THREE.Vector4(kx, kz, 0, slope / k)); longW.push(Math.sqrt(G * k));
  }

  const v3 = a => new THREE.Vector3(...a);
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog]);
  Object.assign(uniforms, {
    uGrid: { value: new THREE.Vector2() }, uCamP: { value: new THREE.Vector2() }, uPix: { value: 0.002 }, uT: { value: 0 },
    uWave: { value: tex.wave }, uFoam: { value: tex.foam },
    uBand: { value: uBand }, uBandP: { value: uBandP }, uLong: { value: long }, uGustA: { value: gustA }, uGustB: { value: gustB }, uCapM: { value: capM }, uCapN: { value: capN },
    uFarTex: { value: waterFarTex }, uFarM: { value: new THREE.Vector4(0, 0, 1 / (W * CELL), 0) },
    uK: { value: v3(look.k) }, uDeep: { value: v3(look.deep) }, uBed: { value: v3(look.bed) }, uBank: { value: v3(look.bank) }, uRough: { value: look.rough },
    uKf: { value: v3(fresh.k) }, uDeepF: { value: v3(fresh.deep) }, uBedF: { value: v3(fresh.bed) },
    uHeightTex: ATMO.uniforms.uHeightTex, uHeightRect: ATMO.uniforms.uHeightRect, uOrigin: ATMO.uniforms.uOrigin,
    uCloudSh: ATMO.uniforms.uCloudSh, uCloudShM: ATMO.uniforms.uCloudShM,
  });
  if (high) uniforms.uSwell = { value: swell };
  const defines = { W_BANDS: BANDS.length, W_MARCH: high ? 4 : 3, W_STEP: high ? '1.25' : '1.9', W_ANISO: '2.0' };
  if (high) defines.W_HIGH = 1;
  if (opts.map !== 'alpine') defines.W_CAPS = 1;
  const material = new THREE.ShaderMaterial({ uniforms, defines, vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, lights: true, fog: true, transparent: true, depthWrite: false });

  // ---- mesh: fine even cells round the camera for the swell, then growing to
  // past the haze. 'low' is one quad.
  const HALF = 4200, geo = new THREE.BufferGeometry(), SNAP = 2.4;
  { const xs = [0];
    if (high) { for (let i = 1; i <= 52; i++) xs.push(i * SNAP); let st = SNAP; while (xs[xs.length - 1] < HALF) { st *= 1.4; xs.push(Math.min(HALF, xs[xs.length - 1] + st)); } } else xs.push(HALF);
    const ax = xs.slice(1).reverse().map(x => -x).concat(xs), n = ax.length, P = new Float32Array(n * n * 3), I = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      P[(j * n + i) * 3] = ax[i]; P[(j * n + i) * 3 + 2] = ax[j];
      if (i < n - 1 && j < n - 1) { const a = j * n + i, b = a + n; if ((i + j) & 1) I.push(a, b, b + 1, a, b + 1, a + 1); else I.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setIndex(I); }
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false; mesh.receiveShadow = true;
  mesh.renderOrder = -1;                                 // first of the transparents: thermals, spray and glass go over it

  const org = new THREE.Vector2(), buf = new THREE.Vector2(), mod = v => ((v % PERIOD) + PERIOD) % PERIOD;
  mesh.onBeforeRender = (r, s, cam) => {                 // tied to the camera that draws, not to the player
    const c = cam.position; opts.origin(org);
    uniforms.uGrid.value.set(Math.round(c.x / SNAP) * SNAP, Math.round(c.z / SNAP) * SNAP);
    uniforms.uCamP.value.set(mod(c.x + org.x), mod(c.z + org.y));
    if (cam.isPerspectiveCamera) uniforms.uPix.value = 2 * Math.tan(cam.fov * Math.PI / 360) / Math.max(1, r.getDrawingBufferSize(buf).y);
    material.uniformsNeedUpdate = true;
  };

  // ---- the coarse water map, rebuilt over ~20 frames whenever `far` has moved
  const H = new Float32Array(W * W), Fe = new Float32Array(W * W), Op = new Float32Array(W * W), Sa = new Float32Array(W * W), Rv = new Float32Array(W * W), tmp = new Float32Array(W * W);
  const half = THREE.DataUtils.toHalfFloat, out = waterFarTex.image.data;
  let bx = NaN, bz = NaN, cx0 = NaN, cz0 = NaN, stage = -1, row = 0, src = null;
  const sst = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const wet = i => 1 - sst(-1.2, 0.3, H[i]);
  function work() {                                      // one slice; returns true when finished
    if (stage === 0) {                                   // heights straight off the far mesh (or sampled, if its layout changed)
      const j = row; for (let i = 0; i < W; i++) H[j * W + i] = src ? src[(j * W + i) * 3 + 1] : opts.genH(bx + i * CELL, bz + j * CELL);
      const rc = opts.riverC(bz + j * CELL); for (let i = 0; i < W; i++) Rv[j * W + i] = Math.max(-900, Math.min(900, bx + i * CELL - rc));
      if (++row === W) { row = 0; stage = 1; }
    } else if (stage === 1) {                            // saltness, every fourth node, bilinear between
      if (!opts.seaAt) { Sa.fill(opts.map === 'coastal' ? 1 : 0); stage = 2; row = 0; return false; }
      const j = row * 4; for (let i = 0; i < W; i += 4) Sa[j * W + i] = opts.seaAt(bx + i * CELL, bz + j * CELL);
      for (let i = 0; i < W - 1; i++) if (i & 3) { const a = i & ~3, t = (i & 3) / 4; Sa[j * W + i] = Sa[j * W + a] * (1 - t) + Sa[j * W + a + 4] * t; }
      if (j) for (let q = 1; q < 4; q++) for (let i = 0; i < W; i++) Sa[(j - q) * W + i] = Sa[j * W + i] * (1 - q / 4) + Sa[(j - 4) * W + i] * q / 4;
      if (++row > (W - 1) / 4) { row = 0; stage = 2; }
    } else if (stage === 2) {                            // fetch: metres of open water upwind (wind is always mostly ±x)
      const sg = wx > 0 ? 1 : -1, dj = Math.max(-1, Math.min(1, -sg * wz / wx)), run = CELL * Math.hypot(1, dj);
      for (let n = 0; n < W; n++) { const i = sg > 0 ? n : W - 1 - n;
        for (let j = 0; j < W; j++) { const o = j * W + i; let up = opts.map === 'coastal' ? 2500 : 400;
          if (n) { const y = Math.max(0, Math.min(W - 1.001, j + dj)), y0 = y | 0, f = y - y0; up = Fe[y0 * W + i - sg] * (1 - f) + Fe[y0 * W + W + i - sg] * f; }
          Fe[o] = Math.min(4000, up + run) * wet(o); } }
      stage = 3;
    } else if (stage === 3 || stage === 4) {             // box blur, both ways: wet share within ~200 m, softened fetch
      const st = stage === 3 ? 1 : W, ot = stage === 3 ? W : 1, R = 4;
      if (stage === 3) for (let i = 0; i < W * W; i++) Op[i] = wet(i);
      for (const [A, r] of [[Op, R], [Fe, 1]]) { for (let l = 0; l < W; l++) { const o = l * ot; let sum = 0;
          for (let q = -r; q <= r; q++) sum += A[o + Math.max(0, q) * st];
          for (let i = 0; i < W; i++) { tmp[o + i * st] = sum / (2 * r + 1); sum += A[o + Math.min(W - 1, i + r + 1) * st] - A[o + Math.max(0, i - r) * st]; } }
        A.set(tmp); }
      stage++;
    } else if (stage === 5) {
      for (let i = 0; i < W * W; i++) { const o = i * 4, w = Op[i];
        out[o] = half(H[i]); out[o + 1] = half(Math.min(1, 0.62 * (1 - Math.exp(-Fe[i] / 800)) + 0.40 * w * w)); out[o + 2] = half(Rv[i]); out[o + 3] = half(Sa[i]); }
      waterFarTex.needsUpdate = true; cx0 = bx; cz0 = bz; stage = -1; return true;
    }
    return false;
  }
  function track() {
    const m = opts.far.mesh; opts.origin(org);
    const gx = Math.round(m.position.x + org.x), gz = Math.round(m.position.z + org.y);
    if (m.visible && (gx !== bx || gz !== bz)) {
      const first = !(Math.abs(gx - cx0) < 1500 && Math.abs(gz - cz0) < 1500), P = m.geometry.attributes.position;
      src = P.count === W * W && P.array[3] - P.array[0] === CELL ? P.array : null;
      bx = gx; bz = gz; stage = 0; row = 0;
      if (first) while (!work());
    }
    if (stage >= 0) for (let n = stage < 2 ? (src ? (stage ? 3 : 24) : 3) : 1; n > 0 && stage >= 0; n--) work();
    // texel centres sit on grid nodes
    uniforms.uFarM.value.set(cx0 - org.x - CELL / 2, cz0 - org.y - CELL / 2, 1 / (W * CELL), 0);
  }

  let clock = 0, lastU = ATMO.uniforms.uTime.value;
  function update() {
    // own clock: follows real time, but stands still while the game is paused
    const u = ATMO.uniforms.uTime.value; clock += Math.max(0, Math.min(0.1, u - lastU)); lastU = u;
    uniforms.uT.value = clock % 3600;
    for (let i = 0; i < uBand.length; i++) { const p = (bandW[i][0] * clock) % TAU; uBandP[i].x = Math.cos(p) * bandW[i][2]; uBandP[i].y = Math.sin(p) * bandW[i][2]; uBand[i].z = -(bandW[i][1] * clock) % 1; }
    for (let i = 0; i < swell.length; i++) swell[i].z = (swellW[i] * clock) % TAU;
    for (let i = 0; i < 2; i++) long[i].z = (longW[i] * clock) % TAU;
    gustA.z = -(gA * clock) % 1; gustB.z = -(gB * clock) % 1; capM.z = -(gC * clock) % 1; capN.z = (gN * clock) % 1;
    track();
  }
  return { mesh, material, uniforms, update };
}

