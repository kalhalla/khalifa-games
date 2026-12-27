// ---------- airfields: the buildings, vehicles, people and signs that stand at a launch site ----------
// dressSite(site) -> Group in site axes (+Z along the runway, +X to the pilot's left, y = 0 at site.h).
// One texture array + one material for everything solid: a site is one merged mesh, plus draped ground wear,
// lettering, chimney smoke and the wing runner. Nothing is built until the first site is needed.
// group.userData.boxes = [{ x, z, y, yaw, hx, hz, top }] in site axes: dressBox(strip, box) makes a crash solid.
let _dressKit = null;
const DRESS = { HOME: true };                     // true once the strips kit's own hangar, clubhouse, trailers and parked gliders are switched off: numbered airfields then get the full treatment
function dressSite(site) { return (_dressKit || (_dressKit = createDressKit())).build(site); }
function dressBox(s, b) {
  const c = Math.cos(s.heading), n = Math.sin(s.heading), yaw = s.heading + b.yaw;
  return { box: true, kind: 'box', x: s.x + b.x * c + b.z * n, y: s.h + b.y, z: s.z - b.x * n + b.z * c, c: Math.cos(yaw), sn: Math.sin(yaw), hx: b.hx, hz: b.hz, top: b.top, s: 1, tilt() {}, same(o) { return o.x === this.x && o.z === this.z; } };
}
function createDressKit() {
  let snowy = false;
  const HI = ATMO.high, TAU = Math.PI * 2, cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const rngOf = a => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const PLAIN = 0, BOARD = 1, CORR = 2, RUBBLE = 3, SLATE = 4, HARL = 5, SEAM = 6, WINDOW = 7, GRAVEL = 8, LOGS = 9, SHAKE = 10, NL = 11;
  const TILE = [2, 1.6, 2.4, 2.6, 2.0, 2.2, 2.0, 1, 1.6, 1.1, 1.8];      // metres per repeat

  // ---------- textures: rgb = gain on the paint colour (128 = 1), a = height (WINDOW: 1 = frame, 0 = glass) ----------
  function textures() {
    const S = HI ? 256 : 128, M = S - 1, out = new Uint8ClampedArray(S * S * 4 * NL), F = new Float32Array(S * S), W = new Float32Array(S * S), r = rngOf(77);
    for (let c = 4, a = 0.5; c <= S / 2; c *= 2, a *= 0.62) {                 // periodic value-noise fbm, 0..1-ish around 0.5
      const g = new Float32Array(c * c); for (let i = 0; i < c * c; i++) g[i] = r() - 0.5;
      const q = S / c, ix = new Int32Array(S), fx = new Float32Array(S); for (let x = 0; x < S; x++) { ix[x] = x / q | 0; const f = x / q - ix[x]; fx[x] = f * f * (3 - 2 * f); }
      for (let y = 0, k = 0; y < S; y++) { const j = ix[y] * c, j1 = (ix[y] + 1) % c * c, t = fx[y]; for (let x = 0; x < S; x++, k++) { const i = ix[x], i1 = (i + 1) % c, s = fx[x], p = g[j + i], n = g[j1 + i]; F[k] += a * ((p + (g[j + i1] - p) * s) * (1 - t) + (n + (g[j1 + i1] - n) * s) * t); } }
    }
    for (let k = 0; k < S * S; k++) { W[k] = r() - 0.5; }
    const f = (x, y) => F[(y & M) * S + (x & M)], w = (x, y) => W[(y & M) * S + (x & M)], o = [1, 1, 1, 0.5];
    const layer = (l, fn) => { let q = l * S * S * 4; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++, q += 4) { fn(x, y, x / S, y / S); out[q] = o[0] * 128; out[q + 1] = o[1] * 128; out[q + 2] = o[2] * 128; out[q + 3] = o[3] * 255; } };
    const set = (g, rr, gg, bb, h) => { o[0] = g * rr; o[1] = g * gg; o[2] = g * bb; o[3] = h; };
    const rnd = (n, a, b) => Array.from({ length: n }, () => a + (b - a) * r());
    layer(PLAIN, (x, y) => { const a = f(x, y); set(1 + a * 0.30 + w(x, y) * 0.05, 1, 1, 1 - a * 0.05, 0.5 + a * 0.4); });
    { const t = rnd(8, 0.72, 1.2), g = rnd(8, -0.06, 0.06), J = rnd(8, 0, 1);
      layer(BOARD, (x, y, u, v) => { const i = u * 8 | 0, q = u * 8 - i, e = Math.min(q, 1 - q), gr = f(x * 3 + i * 31, (y >> 3) + i * 57) + 0.5 * f(x * 7 + i * 11, (y >> 2) + 9), jt = Math.abs(((v - J[i] + 1.5) % 1) - 0.5) < 0.006 ? 0.55 : 1, gap = ss(0.015, 0.07, e), nail = Math.abs(((v * 2 + 0.25) % 1) - 0.5) < 0.012 && Math.abs(e - 0.22) < 0.045 ? 0.6 : 1, wd = ss(-0.1, 0.3, f(x, y >> 1));
        const l = t[i] * (1 + gr * 0.62) * (0.30 + 0.70 * gap) * jt * nail; set(l, 1.02 + g[i] - wd * 0.07, 1, 0.98 - g[i] + wd * 0.08, (0.55 + gr * 0.35) * gap * jt + 0.12); }); }
    { const t = rnd(3, 0.9, 1.08);
      layer(CORR, (x, y, u, v) => { const c = 0.5 + 0.5 * Math.cos(u * 24 * TAU), i = u * 3 | 0, lap = u * 3 - i, st = f(x * 2, y >> 2) * 0.8 + f(x, y) * 0.8, edge = Math.max(1 - v * 9, 0) + Math.max(1 - (1 - v) * 30, 0) * 0.5, ru = ss(0.10, 0.52, st + edge * 0.30 - 0.06), sc = (Math.abs(((v * 3) % 1) - 0.5) < 0.012 && c > 0.9 && (u * 24 + 0.5 | 0) % 3 === 0) ? 0.45 : 1;
        const l = t[i] * (0.86 + 0.24 * c) * (1 + f(x, y) * 0.22) * (lap < 0.03 ? 0.6 : 1) * (v < 0.012 ? 0.6 : 1) * sc; set(l, 1 + ru * 0.25, 1 - ru * 0.36, 1 - ru * 0.58, c); }); }
    { const nx = 6, ny = 11, P = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) P.push([i + 0.5 + (j & 1) * 0.5 + (r() - 0.5) * 0.7, j + 0.5 + (r() - 0.5) * 0.55, 0.62 + 0.62 * r(), (r() - 0.5) * 0.22, 0.45 + 0.45 * r()]);
      layer(RUBBLE, (x, y, u, v) => { const wx = u * nx + f(x, y) * 0.5, wy = v * ny + f(x + 90, y + 40) * 0.5, I = Math.floor(wx), Jy = Math.floor(wy); let a = 9, b = 9, q = P[0];
        for (let j = Jy - 1; j <= Jy + 1; j++) for (let i = I - 1; i <= I + 1; i++) { const p = P[((j % ny + ny) % ny) * nx + (i % nx + nx) % nx], ox = Math.floor(i / nx) * nx, oy = Math.floor(j / ny) * ny, dx = Math.abs(wx - p[0] - ox), dy = Math.abs(wy - p[1] - oy), d = Math.max(dx * 0.95, dy) * 0.6 + (dx * 0.9 + dy) * 0.4; if (d < a) { b = a; a = d; q = p; } else if (d < b) b = d; }
        const m = ss(0.03, 0.20, b - a), g = f(x * 3, y * 3), li = ss(0.12, 0.3, f(x + 50, y * 2)) * 0.3; set((q[2] * (1 + g * 0.6) + li) * m + 0.62 * (1 - m) * (0.7 + g), 1 + q[3] * 0.6, 1, 1 - q[3] - li * 0.2, m * (q[4] + g * 0.35)); }); }
    const tiles = (L, rows, cols, warm, rough) => { const t = rnd(rows * cols, 0.68, 1.26), c = rnd(rows * cols, -1, 1), off = rnd(rows, 0, 1);
      layer(L, (x, y, u, v) => { const j = v * rows | 0, q = v * rows - j, uu = u * cols + (rough ? off[j] : (j & 1) * 0.5), i = Math.floor(uu), s = uu - i, k = j * cols + i % cols, e = Math.min(s, 1 - s), g = f(rough ? x * 4 : x, rough ? y >> 1 : y), sh = ss(1.0, 0.80, q), moss = ss(0.14, 0.4, f(x + 70, y + 20));
        set(t[k] * (1 + g * (rough ? 0.8 : 0.4)) * (0.42 + 0.58 * sh) * (0.5 + 0.5 * ss(0.01, 0.06, e)) * (q < 0.06 ? 1.16 : 1), 1 + c[k] * warm - moss * 0.08, 1 + moss * 0.10, 1 - c[k] * warm - moss * 0.22, (1 - q) * 0.75 * ss(0, 0.05, e) + g * 0.2); }); };
    tiles(SLATE, 10, 7, 0.05, false); tiles(SHAKE, 8, 13, 0.07, true);
    layer(HARL, (x, y) => { const a = f(x, y), g = w(x, y) + 0.7 * w(x + 1, y) + 0.7 * w(x, y + 1), st = ss(0.12, 0.42, f(x * 2, y >> 1) + f(x + 30, y) * 0.5); set(1 + a * 0.14 + g * 0.09 - st * 0.13, 1, 1 - st * 0.02, 1 - st * 0.10, 0.5 + g * 0.35 + a * 0.2); });
    layer(SEAM, (x, y, u, v) => { const q = Math.abs(((u * 4) % 1) - 0.5) * 2, s = ss(0.86, 0.94, q), a = f(x, y), st = ss(0.05, 0.5, f(x * 3, y >> 3)); set((1 + a * 0.18 - st * 0.12) * (s > 0.05 && s < 0.95 ? 0.7 : 1 + 0.12 * s), 1 + st * 0.05, 1, 1 - st * 0.05, s * 0.8 + a * 0.1); });
    layer(WINDOW, (x, y, u, v) => { const e = Math.min(u, 1 - u, v * 1.1, 1 - v), m = Math.min(Math.abs(u - 0.5), Math.abs(v - 0.60) * 1.1), fr = e < 0.085 || m < 0.028; if (fr) return set(e < 0.085 && e > 0.068 || m > 0.02 && m < 0.028 && e > 0.085 ? 0.55 : 1 + f(x, y) * 0.2, 1, 1, 1, 1);
      const cu = (Math.abs(u - 0.5) > 0.30 - 0.06 * v) ? 0.55 + 0.25 * Math.cos(u * 90) : 0, sh = e < 0.13 ? 0.5 : 1; set((0.10 + cu * 0.62 + 0.06 * (1 - v)) * sh, 1.05, 1, 0.92 + 0.1 * (1 - cu), 0); });
    { const n = 22, P = rnd(n * n * 3, 0, 1);
      layer(GRAVEL, (x, y, u, v) => { const X = u * n, Y = v * n, I = X | 0, J = Y | 0; let a = 9, t = 0; for (let j = J - 1; j <= J + 1; j++) for (let i = I - 1; i <= I + 1; i++) { const k = ((j + n) % n * n + (i + n) % n) * 3, p = X - i - P[k], q = Y - j - P[k + 1], d = p * p + q * q; if (d < a) { a = d; t = P[k + 2]; } } const h = ss(0.62, 0.2, Math.sqrt(a)), b = f(x, y); set((0.62 + 0.55 * h * (0.55 + 0.7 * t)) * (1 + b * 0.5), 1.02, 1, 0.97, h * 0.8); }); }
    { const n = 8, P = rnd(n * n * 2, 0, 1);
      layer(LOGS, (x, y, u, v) => { const j = v * n | 0, X = u * n + (j & 1) * 0.5, i = Math.floor(X), k = (j * n + i % n) * 2, R = 0.40 + 0.09 * P[k], d = Math.hypot(X - i - 0.5, (v * n - j - 0.5) * 0.98) / R + f(x, y) * 0.16, ed = ss(1.04, 0.94, d), bk = d > 0.86 ? 0.5 : 1; set((0.10 + ed * (0.62 + 0.55 * P[k + 1]) * bk * (1 + 0.10 * Math.sin(d * 24)) * (1 + w(x, y) * 0.2)), 1.06, 1, 0.9, ed * (0.5 + 0.5 * P[k])); }); }
    const t = new THREE.DataArrayTexture(new Uint8Array(out.buffer), S, S, NL); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = HI ? 6 : 1; t.needsUpdate = true;
    return t;
  }
  const tArr = textures();

  // ---------- materials ----------
  // aCol: sqrt of linear paint. aFx bytes: layer, height above the ground x64, openness to the sky (255 = open), code (0..99 gloss %, 100..177 flag, 178..255 waving arm)
  function solid(decal) {
    const m = new THREE.MeshLambertMaterial(decal ? { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 } : {});
    m.onBeforeCompile = s => {
      s.uniforms.tArr = { value: tArr }; s.uniforms.uTime = ATMO.uniforms.uTime;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aCol, aFx; varying vec4 vCol, vK; varying vec2 vT; uniform float uTime;')
        .replace('#include <begin_vertex>', `vec3 transformed = position; vT = uv; vCol = vec4(aCol.rgb * aCol.rgb, aCol.a); vK = vec4(aFx.x, aFx.y / 64.0, aFx.z / 255.0, aFx.w < 99.5 ? aFx.w / 100.0 : 0.0);
        if (aFx.w > 99.5) { if (aFx.w < 177.5) { float k = (aFx.w - 100.0) / 77.0; transformed += normal * sign(dot(normal, vec3(0.83, 0.1, 0.55))) * k * (0.20 * sin(uTime * 7.5 - k * 7.0 + position.y * 1.2) + 0.09 * sin(uTime * 12.7 - k * 11.0)); transformed.y += 0.05 * k * sin(uTime * 5.1 - k * 5.0); }
          else { float k = (aFx.w - 178.0) / 77.0; transformed.x += 0.17 * k * sin(uTime * 5.2 + floor(position.z)); transformed.z += 0.06 * k * cos(uTime * 5.2); } }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray tArr; varying vec4 vCol, vK; varying vec2 vT; vec4 dT; float dGl;')
        .replace('#include <map_fragment>', `float dL = floor(vK.x + 0.5); dT = texture(tArr, vec3(vT, dL)); dGl = 0.0;
        vec4 dM = texture(tArr, vec3(vT * 0.137 + 0.31, 0.0));
        diffuseColor.rgb = vCol.rgb * dT.rgb * 2.0 * (0.62 + 0.76 * dM.g);
        if (dL == ${WINDOW}.0) { dGl = 1.0 - dT.a; diffuseColor.rgb = mix(dT.rgb * vec3(0.32, 0.33, 0.34), vCol.rgb * dT.rgb * 2.0, dT.a); }
        ${decal ? 'diffuseColor.a = vCol.a * (dL == 0.0 ? 1.0 : smoothstep(0.0, 0.42, vCol.a + (dT.a - 0.5) * 0.5 + (dM.g - 0.5) * 1.6 - 0.12)); if (diffuseColor.a < 0.01) discard;'
          : '{ float dirt = exp(-vK.y * 3.2) * (0.45 + 0.9 * dM.g); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.62, 0.68, 0.76), vec3(0.055, 0.058, 0.036), vCol.a), 0.62 * clamp(dirt, 0.0, 1.0) * (1.0 - 0.6 * step(0.05, vK.w))); }'}`)
        .replace('#include <normal_fragment_maps>', HI ? `if (dL != ${WINDOW}.0) { float fd = length(vViewPosition), bk = (dL == 0.0 ? 0.002 : dL == ${CORR}.0 ? 0.022 : dL == ${RUBBLE}.0 ? 0.040 : dL == ${GRAVEL}.0 ? 0.018 : dL == ${HARL}.0 ? 0.010 : dL == ${LOGS}.0 ? 0.03 : 0.018) * (1.0 - smoothstep(50.0, 170.0, fd));
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec2 dh = vec2(dFdx(dT.a), dFdy(dT.a)) * bk;
          vec3 gr = sign(det) * (dh.x * r1 + dh.y * r2); normal = normalize(abs(det) * normal - clamp(gr, -1.6 * abs(det), 1.6 * abs(det))); }` : '')
        .replace('#include <opaque_fragment>', `${decal ? '' : `{ float op = vK.z, ao = op * (1.0 - 0.42 * exp(-vK.y * 2.2));
          outgoingLight = reflectedLight.directDiffuse * mix(op, 1.0, smoothstep(0.35, 0.8, op)) + reflectedLight.indirectDiffuse * ao * (1.15 + 0.35 * (1.0 - abs(inverseTransformDirection(normal, viewMatrix).y)));
          float gl = max(vK.w, dGl);
          #ifdef USE_FOG
          if (gl > 0.02) { vec3 V = normalize(vFogRay), N = inverseTransformDirection(normal, viewMatrix), Q = reflect(V, N); float fr = (0.05 + 0.95 * pow(1.0 - max(dot(-V, N), 0.0), 5.0)) * gl * (0.35 + 0.65 * op);
            vec3 env = mix(vec3(0.075, 0.09, 0.05), atmoSky(vec3(Q.x, max(Q.y, 0.0), Q.z), pow(fogColor, vec3(2.2))), smoothstep(-0.06, 0.10, Q.y)); outgoingLight = outgoingLight * (1.0 - fr) + env * fr + directLight.color * 0.6 * gl * op * pow(max(dot(Q, ATMO_SUN), 0.0), 180.0); }
          #endif
        }`}
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'dress' + (decal ? 'D' : 'S');
    return ATMO.patch(m);
  }
  const mat = solid(false), matD = solid(true);
  const smokeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: ATMO.uniforms.uTime, uW: { value: new THREE.Vector2(1, 0) } },
    vertexShader: `uniform float uTime; uniform vec2 uW; attribute vec2 aP; varying vec2 vQ; varying float vA; void main() { float t = fract(uTime * 0.075 + aP.x), z = 0.22 + 2.3 * t; vec3 c = (modelMatrix * vec4(position, 1.0)).xyz; c.y += 0.2 + 4.2 * t * (1.0 - 0.35 * t); c.xz += uW * (1.0 + 7.5 * t) * t + 0.35 * t * vec2(sin(aP.x * 40.0 + uTime * 0.6), cos(aP.x * 23.0));
      vQ = vec2(mod(aP.y, 2.0), floor(aP.y / 2.0)) * 2.0 - 1.0; vec4 m = viewMatrix * vec4(c, 1.0); m.xy += vQ * z; vA = 0.40 * smoothstep(0.0, 0.08, t) * pow(1.0 - t, 1.6) * exp(m.z / 500.0); gl_Position = projectionMatrix * m; }`,
    fragmentShader: `varying vec2 vQ; varying float vA; void main() { float r = dot(vQ, vQ); if (r > 1.0) discard; gl_FragColor = vec4(vec3(0.50, 0.53, 0.57), vA * (1.0 - r) * (1.0 - r));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });

  // ---------- geometry writer ----------
  const CAP = 66000, P = new Float32Array(CAP * 3), N = new Int8Array(CAP * 4), T = new Float32Array(CAP * 2), C = new Uint8Array(CAP * 4), X = new Uint8Array(CAP * 4);
  let n = 0, mc = 1, ms = 0, mx = 0, my = 0, mz = 0, rollC = 1, rollS = 0, rollY = 0, gy = 0, open = 1;
  const stack = [];
  const push = () => stack.push([mc, ms, mx, my, mz, gy, open]), pop = () => { [mc, ms, mx, my, mz, gy, open] = stack.pop(); };
  function at(x, y, z, yaw, fn, ground) { push(); mx = mx + x * mc + z * ms; mz = mz + z * mc - x * ms; my += y; const c = Math.cos(yaw), s = Math.sin(yaw), c0 = mc, s0 = ms; mc = c0 * c - s0 * s; ms = s0 * c + c0 * s; if (ground !== undefined) gy = my + ground; else if (stack.length === 1) gy = my; fn(); pop(); }
  const cc = new THREE.Color(), cache = new Map();
  const col = h => { let c = cache.get(h); if (!c) { cc.set(h); const g = (cc.r * 0.3 + cc.g * 0.59 + cc.b * 0.11) * 0.24, q = v => Math.sqrt(v * 0.76 + g) * 255; c = [q(cc.r), q(cc.g), q(cc.b)]; cache.set(h, c); } return c; };
  const shade = (h, k) => { cc.set(h); cc.multiplyScalar(k); return cc.getHex(); };
  function vert(p, nx, ny, nz, u, v, o, code) {
    if (n >= CAP) return;
    let x = p[0], y = p[1]; const z = p[2], c = o.rgb;
    if (rollS) { y -= rollY; const q = x * rollC - y * rollS; y = x * rollS + y * rollC + rollY; x = q; const a = nx * rollC - ny * rollS; ny = nx * rollS + ny * rollC; nx = a; }
    const i = n * 3, k = n * 4, Y = my + y; P[i] = mx + x * mc + z * ms; P[i + 1] = Y; P[i + 2] = mz + z * mc - x * ms;
    N[k] = (nx * mc + nz * ms) * 127; N[k + 1] = ny * 127; N[k + 2] = (nz * mc - nx * ms) * 127;
    T[n * 2] = u; T[n * 2 + 1] = v; C[k] = c[0]; C[k + 1] = c[1]; C[k + 2] = c[2]; C[k + 3] = o.a === undefined ? (snowy ? 0 : 255) : o.a * 255;
    X[k] = o.l || 0; X[k + 1] = cl((Y - gy) * 64, 0, 255); X[k + 2] = (o.o === undefined ? 1 : o.o) * open * 255; X[k + 3] = code || (o.gl ? o.gl * 99 : 0); n++;
  }
  const st = (h, l = 0, x) => Object.assign({ rgb: col(h), h, l }, x);     // a surface: paint, texture layer, extras (gl gloss, o openness, rot)
  // planar convex polygon facing `d`; texture runs horizontally along u and up the face along v
  function poly(pts, d, o, uv) {
    const a = pts[0], b = pts[1], c = pts[2], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const flip = nx * d[0] + ny * d[1] + nz * d[2] < 0; if (flip) { nx = -nx; ny = -ny; nz = -nz; }
    if (snowy && ny > 0.5 && my + a[1] - gy > 1.9) { o = SNOW; uv = undefined; }
    let tx = 1, tz = 0; if (Math.abs(ny) < 0.97) { const q = Math.hypot(nx, nz); tx = nz / q; tz = -nx / q; }
    const bx = ny * tz, by = nz * tx - nx * tz, bz = -ny * tx, k = 1 / TILE[o.l];
    const put = i => { const p = pts[i]; let u, v; if (uv) { u = uv[i][0]; v = uv[i][1]; } else { u = (p[0] * tx + p[2] * tz) * k; v = (p[0] * bx + p[1] * by + p[2] * bz) * k; if (o.rot) { const q = u; u = v; v = q; } } vert(p, nx, ny, nz, u, v, o); };
    for (let i = 1; i < pts.length - 1; i++) if (flip) { put(0); put(i + 1); put(i); } else { put(0); put(i); put(i + 1); }
  }
  const SNOW = st(0xdfe6ee, HARL);
  const UV1 = [[0, 0], [1, 0], [1, 1], [0, 1]];
  // box from its bottom centre. s: faces to skip (B T L R F K); tx/tz scale the top; e: slide the top along z
  function box(x, y, z, w, h, d, o, s = 'B', tx = 1, tz = 1, e = 0) {
    const a = w / 2, b = d / 2, A = a * tx, B = b * tz, Y = y + h, p = [[x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b], [x - A, Y, z - B + e], [x + A, Y, z - B + e], [x + A, Y, z + B + e], [x - A, Y, z + B + e]];
    if (!s.includes('F')) poly([p[3], p[2], p[6], p[7]], [0, 0, 1], o); if (!s.includes('K')) poly([p[0], p[1], p[5], p[4]], [0, 0, -1], o);
    if (!s.includes('L')) poly([p[0], p[3], p[7], p[4]], [-1, 0, 0], o); if (!s.includes('R')) poly([p[1], p[2], p[6], p[5]], [1, 0, 0], o);
    if (!s.includes('T')) poly([p[4], p[5], p[6], p[7]], [0, 1, 0], o); if (!s.includes('B')) poly([p[0], p[1], p[2], p[3]], [0, -1, 0], o);
  }
  // beam between two points, square section
  function beam(a, b, w, h, o) {
    const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...t) || 1; for (let i = 0; i < 3; i++) t[i] /= L;
    let s = Math.abs(t[1]) > 0.95 ? [1, 0, 0] : [t[2], 0, -t[0]]; const q = Math.hypot(...s); s = s.map(v => v / q); const u = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]];
    const c = (p, i, j) => [p[0] + s[0] * w / 2 * i + u[0] * h / 2 * j, p[1] + s[1] * w / 2 * i + u[1] * h / 2 * j, p[2] + s[2] * w / 2 * i + u[2] * h / 2 * j], R = [[-1, -1], [1, -1], [1, 1], [-1, 1]], m = v => v.map(x => -x);
    [m(u), s, u, m(s)].forEach((d, i) => { const e = R[i], f = R[(i + 1) % 4]; poly([c(a, ...e), c(a, ...f), c(b, ...f), c(b, ...e)], d, o); });
    poly(R.map(e => c(a, ...e)), m(t), o); poly(R.map(e => c(b, ...e)), t, o);
  }
  // smooth tube through pts [x, y, z, r, r2 = r, arm weight]; caps: 1 start, 2 end
  function tube(pts, k, o, caps = 0, ref) {
    const a = pts[0], b = pts[pts.length - 1]; if (!ref) { const d = [Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), Math.abs(b[2] - a[2])]; ref = d[0] <= d[1] || d[0] <= d[2] ? [1, 0, 0] : [0, 0, 1]; }
    const R = pts.map((p, i) => { const A = pts[Math.max(0, i - 1)], B = pts[Math.min(pts.length - 1, i + 1)], t = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...t) || 1; t[0] /= l; t[1] /= l; t[2] /= l;
      const q = ref[0] * t[0] + ref[1] * t[1] + ref[2] * t[2], s = [ref[0] - t[0] * q, ref[1] - t[1] * q, ref[2] - t[2] * q], m = Math.hypot(...s) || 1; s[0] /= m; s[1] /= m; s[2] /= m; const u = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]], r2 = p[4] === undefined ? p[3] : p[4], ring = [];
      for (let j = 0; j <= k; j++) { const c = Math.cos(j / k * TAU), e = Math.sin(j / k * TAU); const nn = [s[0] * c + u[0] * e, s[1] * c + u[1] * e, s[2] * c + u[2] * e]; ring.push([[p[0] + s[0] * c * p[3] + u[0] * e * r2, p[1] + s[1] * c * p[3] + u[1] * e * r2, p[2] + s[2] * c * p[3] + u[2] * e * r2], nn]); }
      return { ring, t, w: p[5] ? 178 + 77 * p[5] : 0, p }; });
    let v = 0; const f = 1 / TILE[o.l];
    for (let i = 0; i < R.length - 1; i++) { const A = R[i], B = R[i + 1], dv = Math.hypot(B.p[0] - A.p[0], B.p[1] - A.p[1], B.p[2] - A.p[2]) * f, uu = TAU * Math.max(A.p[3], 0.02) * f / k;
      for (let j = 0; j < k; j++) { const q = (S, jj, vv) => { const g = S.ring[jj]; vert(g[0], g[1][0], g[1][1], g[1][2], jj * uu, vv, o, S.w); }; q(A, j, v); q(A, j + 1, v); q(B, j + 1, v + dv); q(A, j, v); q(B, j + 1, v + dv); q(B, j, v + dv); }
      v += dv; }
    if (caps & 1) poly(R[0].ring.slice(0, k).map(g => g[0]), R[0].t.map(q => -q), o); if (caps & 2) { const E = R[R.length - 1]; poly(E.ring.slice(0, k).map(g => g[0]), E.t, o); }
  }
  // ellipsoid, latitudes from v0 to v1 (0 = bottom, 1 = top)
  function ball(x, y, z, a, b, c, nu, nv, o, v0 = 0, v1 = 1) {
    const g = (i, j) => { const h = (v0 + (v1 - v0) * j / nv - 0.5) * Math.PI, u = i / nu * TAU, q = Math.cos(h); const e = [Math.cos(u) * q, Math.sin(h), -Math.sin(u) * q]; vert([x + e[0] * a, y + e[1] * b, z + e[2] * c], e[0], e[1], e[2], i / nu, j / nv, o); };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (j > 0 || v0 > 0) { g(i, j); g(i + 1, j); g(i + 1, j + 1); } if (j < nv - 1 || v1 < 1) { g(i, j); g(i + 1, j + 1); g(i, j + 1); } }
  }
  const cyl = (x, y, z, r, h, k, o, caps = 2, r1 = r) => tube([[x, y, z, r], [x, y + h, z, r1]], k, o, caps);

  // ---------- shared surfaces ----------
  const TYRE = st(0x1d1e1f), STEEL = st(0x8d9296, 0, { gl: 0.35 }), DARK = st(0x26282a), WHITE = st(0xd9dad4, 0, { gl: 0.6 }), GLASS = st(0x10161b, 0, { gl: 1 }), CONC = st(0x8e8b83), WOODG = st(0x8c7f6b, BOARD), GREY = st(0x6d7072), RED = st(0xa8281e, 0, { gl: 0.3 }), POLE = st(0xc9cac6, 0, { gl: 0.2 });

  // ---------- people: 1.76 m, eight heads less a hat ----------
  const JACK = [0x24405f, 0x7b2620, 0x2f4a36, 0x5d6468, 0xb0581c, 0x3b3f55, 0x6c5a3b], TROU = [0x2b2f38, 0x3a4657, 0x5b5140, 0x40423d], SKIN = [0xb98465, 0xa06f52, 0x6e4a35, 0xc6957a], HAIR = [0x2a2019, 0x4a3420, 0x77706a, 0x15120f, 0x8a6a3e];
  function person(x, y, z, yaw, r, pose, vest) {
    const K = HI ? 7 : 5, ja = st(vest ? 0xc9b81e : JACK[r() * 7 | 0]), tr = st(TROU[r() * 4 | 0]), sk = st(SKIN[r() * 4 | 0]), ha = st(HAIR[r() * 5 | 0]), sh = st(0x2a2420), hat = r(), k = 0.94 + r() * 0.1, S = v => v * k, lean = (r() - 0.5) * 0.05;
    at(x, y, z, yaw, () => {
      const sit = pose === 'sit', H = sit ? -0.42 : 0, t = q => q.map(p => [S(p[0]), S(p[1]), S(p[2]), S(p[3]), S(p[4] === undefined ? p[3] : p[4]), p[5]]);
      for (const s of [-1, 1]) {
        const f = s * (0.03 + lean), a = s * 0.115;
        if (sit) { tube(t([[s * 0.09, 0.50, 0, 0.085], [s * 0.10, 0.49, 0.42, 0.062], [s * 0.10, 0.40, 0.46, 0.056], [s * 0.11, 0.08, 0.44, 0.044]]), K, tr, 1); box(S(s * 0.11), 0, S(0.50), S(0.095), S(0.09), S(0.26), sh, 'B', 0.85, 0.8, S(-0.02)); }
        else { tube(t([[s * 0.080, 0.93, 0, 0.080, 0.094], [s * 0.095, 0.72, f * 0.6, 0.078, 0.084], [a, 0.49, f + 0.015, 0.058, 0.062], [a, 0.33, f, 0.056, 0.062], [a + s * 0.01, 0.07, f - 0.01, 0.047, 0.052]]), K, tr); box(S(a + s * 0.015), 0, S(f + 0.05), S(0.095), S(0.09), S(0.27), sh, 'B', 0.85, 0.75, S(-0.03)); }
      }
      tube(t([[0, 0.82 + H, 0, 0.182, 0.128], [0, 0.98 + H, 0, 0.166, 0.115], [0, 1.08 + H, 0.005, 0.156, 0.108], [0, 1.28 + H, 0.01, 0.187, 0.126], [0, 1.39 + H, 0, 0.188, 0.112], [0, 1.455 + H, -0.005, 0.12, 0.080], [0, 1.50 + H, 0, 0.066, 0.066]]), HI ? 9 : 6, ja, 1);
      if (vest) tube(t([[0, 1.12 + H, 0.005, 0.163, 0.115], [0, 1.17 + H, 0.006, 0.170, 0.119]]), HI ? 10 : 6, st(0xb9bcb8, 0, { gl: 0.3 }));
      tube(t([[0, 1.47 + H, 0, 0.056], [0, 1.57 + H, 0.012, 0.052]]), K, sk);
      ball(0, S(1.645 + H), S(0.018), S(0.077), S(0.122), S(0.097), K + 1, HI ? 5 : 4, sk); box(0, S(1.625 + H), S(0.112), S(0.024), S(0.045), S(0.03), sk, 'BK', 0.7, 0.4, S(-0.008));
      if (hat < 0.45) { const hc = st([0xd8d2bd, 0x3c4a35, 0x31415c, 0x8d8468][r() * 4 | 0]); tube(t([[0, 1.685 + H, 0.005, 0.150, 0.165], [0, 1.705 + H, 0.005, 0.092, 0.110], [0, 1.775 + H, 0.0, 0.078, 0.092], [0, 1.785 + H, 0, 0.02, 0.02]]), K + 2, hc); tube(t([[0, 1.684 + H, 0.005, 0.09, 0.1], [0, 1.6845 + H, 0.005, 0.150, 0.165]]), K + 2, st(shade(hc.h, 0.4))); }   // the club's bucket hat
      else if (hat < 0.65) { ball(0, S(1.675 + H), S(0.008), S(0.088), S(0.112), S(0.108), K + 1, 3, st(JACK[r() * 7 | 0]), 0.5, 1); }
      else { ball(0, S(1.662 + H), S(-0.006), S(0.086), S(0.122), S(0.104), K + 1, 3, ha, 0.52, 1); ball(0, S(1.625 + H), S(-0.028), S(0.080), S(0.11), S(0.080), K + 1, 3, ha, 0.18, 0.8); }
      const arm = (s, e, h, w = 0) => { const o = [s * 0.178, 1.40 + H, 0], q = (a, b, v) => a + (b - a) * v; tube(t([[s * 0.14, 1.425 + H, 0, 0.05], [...o, 0.062], [q(o[0], s * e[0], 0.5), q(o[1], e[1] + H, 0.5), q(o[2], e[2], 0.5), 0.052], [s * e[0], e[1] + H, e[2], 0.044, 0.044, w * 0.3], [q(s * e[0], s * h[0], 0.82), q(e[1], h[1], 0.82) + H, q(e[2], h[2], 0.82), 0.034, 0.034, w * 0.85]]), K - 2, ja);
        const d = [h[0] - e[0], h[1] - e[1], h[2] - e[2]]; tube(t([[s * q(e[0], h[0], 0.80), q(e[1], h[1], 0.80) + H, q(e[2], h[2], 0.80), 0.026, 0.026, w * 0.85], [s * h[0], h[1] + H, h[2], 0.040, 0.026, w], [s * (h[0] + d[0] * 0.32), h[1] + d[1] * 0.32 + H, h[2] + d[2] * 0.32, 0.022, 0.012, w]]), K - 2, sk, 2); };
      const DOWN = [[0.255, 1.14, -0.03], [0.245, 0.90, 0.07]], HIP = [[0.40, 1.17, -0.08], [0.20, 1.02, 0.09]], TAB = [[0.25, 1.13, 0.12], [0.14, 1.09, 0.36]];
      if (pose === 'wave') { arm(1, [0.40, 1.52, 0.03], [0.47, 1.78, 0.07], 1); arm(-1, ...DOWN); }
      else if (pose === 'tip') { arm(1, [0.32, 1.20, 0.10], [0.52, 1.06, 0.20]); arm(-1, ...DOWN); }
      else if (pose === 'hips') { arm(1, ...HIP); arm(-1, ...(r() < 0.5 ? HIP : DOWN)); }
      else if (pose === 'point') { arm(1, [0.26, 1.36, 0.26], [0.24, 1.40, 0.52]); arm(-1, ...HIP); }
      else if (sit || pose === 'work') { arm(1, ...TAB); arm(-1, ...TAB); }
      else { arm(1, ...DOWN); arm(-1, ...DOWN); }
    });
  }

  // ---------- aircraft and vehicles (all face +Z) ----------
  function wheel(x, y, z, r, w, hub) { const K = HI ? 12 : 8; tube([[x - w / 2, y, z, r * 0.90], [x - w * 0.32, y, z, r], [x + w * 0.32, y, z, r], [x + w / 2, y, z, r * 0.90]], K, TYRE); for (const s of [-1, 1]) { const q = [], h = []; for (let i = 0; i < K; i++) { const a = i / K * TAU; q.push([x + s * w / 2, y + Math.cos(a) * r * 0.9, z + Math.sin(a) * r * 0.9]); h.push([x + s * (w / 2 + 0.012), y + Math.cos(a) * r * 0.56, z + Math.sin(a) * r * 0.56]); } poly(q, [s, 0, 0], TYRE); poly(h, [s, 0, 0], hub); } }
  function sailplane(cover, trim, tipDown = 1) {
    const K = HI ? 8 : 6, W = WHITE, cv = st(cover || 0xb9bfc4), RY = 0.62;
    if (tipDown) { rollC = Math.cos(0.105); rollS = Math.sin(0.105) * tipDown; rollY = 0.62; }
    tube([[0, 0.60, 3.52, 0.02], [0, 0.61, 3.3, 0.13, 0.13], [0, 0.63, 2.9, 0.21, 0.235], [0, 0.66, 2.2, 0.268, 0.31], [0, 0.67, 1.5, 0.268, 0.32], [0, 0.69, 0.7, 0.215, 0.27], [0, 0.73, -0.2, 0.125, 0.17], [0, 0.78, -1.6, 0.075, 0.10], [0, 0.85, -3.1, 0.045, 0.075]], K, W);
    // canopy, or the padded cover strapped over it
    const cz = [[2.95, 0.10, 0.10], [2.6, 0.185, 0.20], [2.0, 0.225, 0.25], [1.45, 0.215, 0.235], [1.0, 0.13, 0.13]];
    tube(cz.map(([z, a, b]) => [0, 0.80, z, a * (cover ? 1.16 : 1), b * (cover ? 1.12 : 1)]), K, cover ? cv : GLASS, 3);
    if (cover) tube([[0, 0.67, 2.35, 0.295, 0.345], [0, 0.67, 2.25, 0.297, 0.347]], K, st(shade(cover, 0.5)));
    for (const s of [-1, 1]) {   // wing: [x, le, te, y, thickness]
      const Q = [[0.1, 1.15, 0.12, 0.80, 0.13], [3.8, 1.02, 0.28, 0.95, 0.09], [7.2, 0.88, 0.50, 1.13, 0.045], [7.6, 0.76, 0.58, 1.16, 0.02]], g = cover ? 0.03 : 0;
      for (let i = 0; i < 3; i++) { const a = Q[i], b = Q[i + 1], skin = cover && i < 2 ? cv : i === 2 && trim ? st(trim, 0, { gl: 0.5 }) : W, m = q => q[1] + (q[2] - q[1]) * 0.33, up = q => [s * q[0], q[3] + q[4] * 0.62 + g, m(q)], dn = q => [s * q[0], q[3] - q[4] * 0.38 - g, m(q)], L = q => [s * q[0], q[3], q[1] + g], E = q => [s * q[0], q[3], q[2] - g];
        poly([L(a), L(b), up(b), up(a)], [0, 1, 0.3], skin); poly([up(a), up(b), E(b), E(a)], [0, 1, 0], skin); poly([L(a), L(b), dn(b), dn(a)], [0, -1, 0.3], skin); poly([dn(a), dn(b), E(b), E(a)], [0, -1, 0], skin); }
      poly([[s * 0.0, 2.13, -3.0], [s * 1.45, 2.13, -3.18], [s * 1.45, 2.13, -3.42], [0, 2.13, -3.55]], [0, 1, 0], W); poly([[s * 0.0, 2.10, -3.0], [s * 1.45, 2.11, -3.18], [s * 1.45, 2.11, -3.42], [0, 2.10, -3.55]], [0, -1, 0], W);
      poly([[0, 0.86, -2.45], [0, 2.1, -3.0], [s * 0.04, 2.1, -3.2], [s * 0.055, 0.86, -2.8]], [s, 0, 0], W); poly([[s * 0.055, 0.86, -2.8], [s * 0.04, 2.1, -3.2], [0, 2.1, -3.62], [0, 0.78, -3.52]], [s, 0, 0], trim ? st(trim, 0, { gl: 0.5 }) : W);
    }
    rollS = 0; rollC = 1;
    wheel(0, 0.17, 0.85, 0.17, 0.12, DARK); wheel(0, 0.09, -2.95, 0.09, 0.06, DARK);
    if (tipDown) { const x = -7.1 * tipDown; tube([[x, 0.40, 0.42, 0.16], [x, 0.44, 0.42, 0.29], [x, 0.54, 0.42, 0.29], [x, 0.58, 0.42, 0.16]], K, TYRE); }   // a tyre on the low wing
  }
  function trailer(stripe) {
    const K = HI ? 12 : 8, sh = (w, y0, y1, z) => { const o = []; for (let i = 0; i < K; i++) { const a = i / K * TAU + Math.PI / K, c = Math.cos(a), s = Math.sin(a), q = v => Math.sign(v) * Math.pow(Math.abs(v), 0.55); o.push([q(c) * w, (y0 + y1) / 2 + q(s) * (y1 - y0) / 2, z, c, s]); } return o; };
    const R = [sh(0.52, 0.55, 1.95, -4.4), sh(0.60, 0.50, 2.05, -4.2), sh(0.62, 0.50, 1.95, -1.5), sh(0.62, 0.50, 1.70, 2.4), sh(0.52, 0.56, 1.45, 3.7), sh(0.22, 0.66, 1.05, 4.25)], sr = st(stripe, 0, { gl: 0.5 });
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < K; j++) { const a = R[i][j], b = R[i][(j + 1) % K], c = R[i + 1][(j + 1) % K], d = R[i + 1][j], v = p => vert(p, p[3], p[4], 0, p[2] * 0.4, p[1] * 0.4, i === 2 && a[1] > 0.9 && b[1] > 0.9 && Math.abs(a[3]) > 0.7 && Math.abs(b[3]) > 0.7 ? sr : WHITE); v(a); v(b); v(c); v(a); v(c); v(d); }
    poly(R[0], [0, 0, -1], st(0xb9bcbb, 0, { gl: 0.3 })); poly(R[5], [0, 0, 1], WHITE);
    beam([0, 0.55, 3.4], [0, 0.45, 5.3], 0.09, 0.09, STEEL); cyl(0.0, 0.0, 4.9, 0.03, 0.55, 5, STEEL); wheel(0, 0.1, 4.9, 0.1, 0.07, GREY);
    for (const s of [-1, 1]) { wheel(s * 0.80, 0.31, -0.9, 0.31, 0.19, GREY); box(s * 0.80, 0.60, -0.9, 0.26, 0.09, 0.86, st(0x3b3d3f), '', 0.9, 0.7); box(s * 0.42, 0.72, -4.42, 0.14, 0.12, 0.05, RED, 'F'); }
  }
  function pickup(paint, truck) {
    const B = st(paint, 0, { gl: 0.55 }), K = st(0x2a2c2e), h = 0.98;
    for (const z of [1.5, -1.42]) for (const s of [-1, 1]) { wheel(s * 0.80, 0.37, z, 0.37, 0.24, st(0x9a9c9c, 0, { gl: 0.2 })); box(s * 0.86, 0.74, z, 0.16, 0.10, 0.98, B, 'B', 1, 0.72); }
    box(0, 0.42, 0.02, 1.52, 0.20, 4.0, K); box(0, 0.60, 1.52, 1.70, 0.44, 1.50, B, 'B', 0.94, 0.97, -0.02);               // chassis, bonnet
    box(0, 0.56, 0.05, 1.74, 0.50, 1.56, B, 'BT'); poly([[-0.87, 1.06, 0.83], [0.87, 1.06, 0.83], [0.87, 1.06, -0.73], [-0.87, 1.06, -0.73]], [0, 1, 0], B);
    box(0, 1.05, 0.0, 1.62, 0.60, 1.36, GLASS, 'BT', 0.90, 0.80, -0.04); box(0, 1.65, -0.04, 1.50, 0.07, 1.16, B, 'B', 0.95, 0.94);
    for (const s of [-1, 1]) for (const [z, t] of [[0.68, -0.20], [-0.02, -0.03], [-0.67, 0.09]]) beam([s * 0.80, 1.05, z], [s * 0.735, 1.66, z + t], 0.07, 0.07, B);
    if (truck) { box(0, 0.62, -1.42, 1.66, 0.06, 1.36, K); for (const s of [-1, 1]) box(s * 0.84, 0.62, -1.42, 0.06, 0.48, 1.36, B); box(0, 0.62, -2.10, 1.72, 0.46, 0.06, B); box(0.3, 0.68, -1.5, 0.6, 0.30, 0.7, st(0x5b6a4a)); tube([[-0.45, 0.72, -1.4, 0.10], [-0.45, 0.80, -1.4, 0.30], [-0.45, 0.90, -1.4, 0.30], [-0.45, 0.98, -1.4, 0.1]], 10, TYRE); }
    else { box(0, 0.58, -1.42, 1.72, 0.50, 1.40, B, 'B'); box(0, 1.08, -1.42, 1.62, 0.57, 1.40, GLASS, 'BT', 0.9, 0.9, 0.05); box(0, 1.65, -1.36, 1.50, 0.07, 1.34, B, 'B', 0.95, 0.96); for (const s of [-1, 1]) beam([s * 0.80, 1.05, -2.08], [s * 0.735, 1.66, -1.98], 0.08, 0.08, B); wheel(0, 0.95, -2.2, 0.33, 0.18, GREY); }
    box(0, 0.48, 2.30, 1.70, 0.16, 0.12, st(0x9b9d9c, 0, { gl: 0.4 }), ''); box(0, 0.70, 2.262, 0.95, 0.26, 0.03, K, 'BK'); for (const s of [-1, 1]) { cyl(s * 0.66, 0.83, 2.25, 0.001, 0.001, 3, K); tube([[s * 0.65, 0.84, 2.2, 0.10], [s * 0.65, 0.84, 2.29, 0.10]], 8, st(0xd8dbd8, 0, { gl: 0.9 }), 2); box(s * 0.70, 0.72, -2.145, 0.12, 0.16, 0.03, RED, 'F'); }
  }
  function tractor(paint) {
    const B = st(paint, 0, { gl: 0.3 }), K = st(0x33363a), H = st(0xb9a889, 0);
    for (const s of [-1, 1]) { wheel(s * 0.72, 0.62, -0.75, 0.62, 0.30, H); wheel(s * 0.58, 0.31, 1.18, 0.31, 0.16, H); tube([[s * 0.72, 0.95, -0.02, 0.17, 0.02], [s * 0.72, 1.27, -0.35, 0.17, 0.02], [s * 0.72, 1.34, -0.75, 0.17, 0.02], [s * 0.72, 1.22, -1.15, 0.17, 0.02]], 6, B, 3, [1, 0, 0]); }
    box(0, 0.42, 0.45, 0.36, 0.42, 1.9, K); box(0, 0.45, -0.75, 0.9, 0.36, 0.5, K); beam([-0.55, 0.36, 1.18], [0.55, 0.36, 1.18], 0.08, 0.08, K);
    tube([[0, 0.98, 0.18, 0.27, 0.27], [0, 0.98, 1.35, 0.25, 0.25], [0, 0.97, 1.48, 0.20, 0.22]], 10, B, 1); box(0, 0.72, 0.8, 0.46, 0.28, 1.3, B); box(0, 0.74, 1.47, 0.34, 0.40, 0.05, K, 'BK');
    beam([0.0, 1.10, 0.95], [0.0, 1.85, 0.95], 0.05, 0.05, DARK); beam([0, 1.10, 0.14], [0, 1.34, -0.10], 0.04, 0.04, DARK); tube([[0, 1.34, -0.10, 0.20], [0, 1.365, -0.115, 0.20]], 10, DARK, 3);
    box(0, 0.98, -0.72, 0.46, 0.08, 0.40, st(0x1f2022)); box(0, 1.06, -0.90, 0.46, 0.28, 0.06, st(0x1f2022)); for (const s of [-1, 1]) beam([s * 0.46, 0.7, -1.12], [s * 0.46, 2.15, -1.08], 0.07, 0.07, K); beam([-0.5, 2.15, -1.08], [0.5, 2.15, -1.08], 0.07, 0.07, K); beam([0, 0.5, -1.0], [0, 0.42, -1.55], 0.1, 0.05, K);
  }
  function bowser(r) {
    const c = [0xc2c1b6, 0xb3aa8c, 0x8d9a86][r() * 3 | 0], B = st(c, 0, { gl: 0.4 }), K = HI ? 14 : 9, E = st(0xb3a01f);
    tube([[0, 1.18, -1.62, 0.52, 0.42], [0, 1.18, -1.55, 0.62, 0.52], [0, 1.18, 1.35, 0.62, 0.52], [0, 1.18, 1.42, 0.52, 0.42]], K, B, 3); for (const z of [-0.9, 0.1, 0.95]) tube([[0, 1.18, z, 0.635, 0.535], [0, 1.18, z + 0.07, 0.635, 0.535]], K, z === 0.1 ? RED : GREY);
    for (const s of [-1, 1]) { beam([s * 0.42, 0.62, -1.8], [s * 0.42, 0.62, 1.6], 0.09, 0.12, GREY); wheel(s * 0.78, 0.36, -0.15, 0.36, 0.22, GREY); beam([s * 0.42, 0.62, 1.6], [0, 0.55, 2.7], 0.08, 0.08, GREY); }
    cyl(0, 1.68, -0.4, 0.20, 0.10, 10, GREY); box(0, 0.68, -1.98, 0.8, 0.72, 0.42, st(0xa7352a, 0, { gl: 0.3 }), ''); tube([[-0.2, 1.10, -2.22, 0.24], [0.2, 1.10, -2.22, 0.24]], 10, DARK, 3); box(0.45, 0.62, 1.75, 0.3, 0.4, 0.3, E); cyl(0, 0, 2.55, 0.035, 0.6, 5, STEEL);
  }
  function caravan(c) {                                     // the launch point caravan: lookout end, dayglo chequers
    const A = st(0xd2d0c5, 0, { gl: 0.25 }), D = st(c); box(0, 0.45, 0, 2.1, 1.95, 4.2, A, 'BT', 0.97, 0.96); box(0, 2.40, 0, 2.2, 0.10, 4.3, st(0xb9b8b0), '', 0.92, 0.95); box(0, 0.30, 0, 1.5, 0.16, 4.4, DARK, '');
    for (const s of [-1, 1]) { wheel(s * 0.98, 0.33, -0.2, 0.33, 0.2, GREY); for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) if ((i + j) & 1) box(s * 1.055, 0.55 + j * 0.3, -1.8 + i * 0.6, 0.02, 0.3, 0.6, D, s > 0 ? 'LBTFK' : 'RBTFK'); pane(s * 1.045, 1.30, 1.0, 1.5, 0.8, s, 0, 0xd2d0c5); pane(s * 1.045, 1.35, -1.0, 0.9, 0.7, s, 0, 0xd2d0c5); }
    pane(0, 1.30, 2.09, 1.7, 0.85, 0, 1, 0xd2d0c5); cyl(0.6, 2.5, -1.2, 0.025, 1.9, 5, POLE); box(0, 0, 2.5, 0.08, 0.6, 0.08, STEEL); beam([0, 0.38, 2.1], [0, 0.42, 3.2], 0.08, 0.08, GREY);
  }

  // ---------- joinery ----------
  // a glazed window on a wall facing (nx, nz); x, y, z = bottom centre
  function pane(x, y, z, w, h, nx, nz, frame, dress) {
    const o = st(frame, WINDOW), e = 0.03, p = (u, v) => [x + nz * u + nx * e, y + v, z - nx * u + nz * e];
    const cols = Math.max(1, Math.round(w / h / 0.95)), q = w / cols; for (let i = 0; i < cols; i++) poly([p(-w / 2 + i * q, 0), p(-w / 2 + i * q + q, 0), p(-w / 2 + i * q + q, h), p(-w / 2 + i * q, h)], [nx, 0, nz], o, UV1);
    if (!dress) return; const S = st(dress.c, dress.l || 0), t = dress.t || 0.11, bx = (u, v, ww, hh, d) => { const a = p(u, v); box(a[0] - nx * e + nx * d / 2, a[1], a[2] - nz * e + nz * d / 2, nx ? d : ww, hh, nx ? ww : d, S, nx > 0 ? 'L' : nx < 0 ? 'R' : nz > 0 ? 'K' : 'F'); };
    bx(0, -t, w + t * 2.4, t, 0.15); bx(0, h, w + t * 2, t, 0.09); if (HI) for (const s of [-1, 1]) bx(s * (w / 2 + t / 2), 0, t, h, 0.08);
    if (dress.shut) for (const s of [-1, 1]) { const a = p(s * (w / 2 + t + w * 0.26), -0.03); box(a[0] + nx * 0.02, a[1], a[2] + nz * 0.02, nx ? 0.05 : w * 0.46, h + 0.06, nx ? w * 0.46 : 0.05, st(dress.shut, BOARD), nx > 0 ? 'L' : nx < 0 ? 'R' : nz > 0 ? 'K' : 'F'); }
    if (dress.box) { const a = p(0, -t - 0.02); box(a[0] + nx * 0.16, a[1] - 0.12, a[2] + nz * 0.16, nx ? 0.2 : w, 0.2, nx ? w : 0.2, st(0x4b3524, BOARD), ''); for (let i = 0; i < 5; i++) ball(a[0] + nx * 0.16 + nz * (i - 2) * w / 5, a[1] + 0.13, a[2] + nz * 0.16 - nx * (i - 2) * w / 5, 0.13, 0.11, 0.12, 5, 3, st(i & 1 ? 0x9c1f22 : 0x3c5a2a)); }
  }
  function door(x, y, z, w, h, nx, nz, c, frame) { const o = st(c, BOARD), F = st(frame), p = (u, v, d, W, H, D, s) => box(x + nz * u + nx * d, y + v, z - nx * u + nz * d, nx ? D : W, H, nx ? W : D, s, 'B'); p(0, 0, 0.02, w, h, 0.06, o); p(0, h, 0.05, w + 0.26, 0.12, 0.14, F); for (const s of [-1, 1]) p(s * (w / 2 + 0.06), 0, 0.05, 0.12, h, 0.12, F); p(0, -0.14, 0.25, w + 0.5, 0.14, 0.6, CONC); p(w * 0.36, h * 0.46, 0.07, 0.05, 0.14, 0.05, DARK); }
  // gable roof with real thickness. ridge along Z (or X with ax). hw = half width at the walls, L = length, ov/oe = overhang at eaves / gables
  function gable(hw, L, y0, y1, ov, oe, th, o, edge, ax, under) {
    const k = (y1 - y0) / hw, W = hw + ov, ye = y0 - ov * k, z = L / 2 + oe, S = (a, y, b) => ax ? [b, y, a] : [a, y, b], D = (a, y, b) => ax ? [b, y, a] : [a, y, b], E = st(edge, BOARD, { rot: 1 }), U = under || st(shade(edge, 0.8), BOARD, { o: 0.55 });
    for (const s of [-1, 1]) {
      poly([S(s * W, ye + th, -z), S(s * W, ye + th, z), S(0, y1 + th, z), S(0, y1 + th, -z)], D(s * k, 1, 0), o);
      poly([S(s * W, ye, -z), S(s * W, ye, z), S(0, y1, z), S(0, y1, -z)], D(-s * k, -1, 0), U);
      poly([S(s * W, ye - 0.04, -z), S(s * W, ye - 0.04, z), S(s * W, ye + th, z), S(s * W, ye + th, -z)], D(s, 0, 0), E);
      for (const e of [-1, 1]) poly([S(s * W, ye - 0.05, e * z), S(s * W, ye + th + 0.03, e * z), S(0, y1 + th + 0.03, e * z), S(0, y1 - 0.05, e * z)], D(0, 0, e), E);
    }
    const r = 0.16; for (const s of [-1, 1]) poly([S(s * r * 1.3, y1 + th - r * 1.3 * k + 0.05, -z - 0.03), S(s * r * 1.3, y1 + th - r * 1.3 * k + 0.05, z + 0.03), S(0, y1 + th + 0.10, z + 0.03), S(0, y1 + th + 0.10, -z - 0.03)], D(s * k, 1, 0), st(shade(o.h, 0.8), PLAIN, { gl: o.gl }));
  }
  const purlins = (hw, L, y0, y1, oe, c, ov) => { const k = (y1 - y0) / hw, o = st(c, BOARD, { rot: 1, o: 0.8 }); for (const e of [-1, 1]) for (const f of [-1, -0.5, 0, 0.5, 1]) { const y = y1 - Math.abs(f) * hw * k - 0.13; beam([f * hw, y, e * (L / 2 - 0.05)], [f * hw, y, e * (L / 2 + oe - 0.12)], 0.2, 0.24, o); }
    if (HI) for (const s of [-1, 1]) for (let z = -L / 2 + 0.5; z < L / 2; z += 1.7) beam([s * (hw - 0.05), y0 - 0.07 + 0.05 * k, z], [s * (hw + ov - 0.1), y0 - 0.07 - (ov - 0.1) * k, z], 0.12, 0.14, o); };
  const gutter = (x, z0, z1, y, o) => { tube([[x, y, z0, 0.07], [x, y - 0.03, z1, 0.07]], 6, o, 3); beam([x, y, z1 * 0.97], [x - Math.sign(x) * 0.25, 0.1, z1 * 0.97], 0.08, 0.08, o); };
  function chimney(x, y0, z, w, d, h, o, pots) { box(x, y0, z, w, h, d, o); box(x, y0 + h, z, w + 0.14, 0.13, d + 0.14, st(shade(o.h, 0.85)), ''); for (let i = 0; i < pots; i++) cyl(x + (i - (pots - 1) / 2) * 0.34, y0 + h + 0.13, z, 0.12, 0.34, 7, st(0x9a5a3c), 2, 0.10); return [x + (pots > 1 ? 0.17 : 0), y0 + h + 0.4, z]; }
  function footing(hx, hz, o) { let lo = 0; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) lo = Math.min(lo, ground(a * hx, b * hz)); box(0, lo - 0.5, 0, hx * 2, 0.5 - lo + 0.13, hz * 2, o); }
  // height of the land under a point of the current frame, relative to it
  let land = null; const ground = (x, z) => land(mx + x * mc + z * ms, mz + z * mc - x * ms) - my;

  // ---------- hangars: 18 m wide, doors on +Z ----------
  function hangar(style, r, info) {
    const deep = [-4.5, 0, 4.5].every(x => ground(x, 0.5) < 0.1 && ground(x, -5.8) < 0.7), W = 18, D = 13.5, hw = W / 2, hd = D / 2, dw = 5.9, dh = 3.7, t = 0.28, alp = style === 'alpine', sea = style === 'coastal';
    const eave = alp ? 4.1 : sea ? 3.6 : 3.9, ridge = eave + (alp ? 2.5 : sea ? 3.3 : 3.1), pick = a => a[r() * a.length | 0];
    const paint = alp ? pick([0x6a4c33, 0x5a4636, 0x7a5a3c]) : sea ? pick([0x4c6a63, 0x7c8a8c, 0x6d3a2f, 0x3f5a70]) : 0x86817a, roofC = alp ? pick([0x5b6165, 0x4e4a45, 0x6c5a4c]) : sea ? pick([0x7f8a8c, 0x75655a]) : pick([0x7a3a2a, 0x5e6b62, 0x6a4a3c]);
    const wall = st(paint, alp ? BOARD : sea ? CORR : RUBBLE), doorC = alp ? shade(paint, 1.35) : sea ? pick([0xb9b7ab, 0x5a7a86, 0x88523a]) : pick([0x4f6656, 0x5f6f7a, 0x7c4a35]), roof = alp ? st(roofC, r() < 0.55 ? SEAM : SHAKE, { gl: 0.12 }) : st(roofC, CORR, { gl: 0.08 }), IN = st(alp ? 0x4a3826 : 0x4c4b48, alp ? BOARD : sea ? CORR : RUBBLE, { o: 0.42 });
    footing(hw + 0.12, hd + 0.12, st(0x77736a, RUBBLE));
    const arch = sea, prof = []; if (arch) for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; prof.push([Math.cos(a) * hw, eave + Math.pow(Math.sin(a), 0.92) * (ridge - eave)]); } else prof.push([hw, eave], [0, ridge], [-hw, eave]);
    for (const [e, o, f] of [[0, wall, 1], [t, IN, -1]]) {      // outside skin, then the inside
      const x = hw - e, z = hd - e, zk = f < 0 && !deep ? 3.6 : -z, y = 0.1, q = prof.map(p => [p[0] * x / hw, p[1] - e * 0.6]);
      for (const s of [-1, 1]) poly([[s * x, y, zk], [s * x, y, z], [s * x, eave, z], [s * x, eave, zk]], [s * f, 0, 0], o);
      poly([[x, y, zk], ...q.map(p => [p[0], p[1], zk]), [-x, y, zk]], [0, 0, -f], o);
      for (const s of [-1, 1]) poly([[s * dw, y, z], [s * x, y, z], [s * x, eave, z], [s * dw, eave, z]], [0, 0, f], o);
      poly([[-dw, dh, z], [dw, dh, z], [dw, eave, z], [-dw, eave, z]], [0, 0, f], o); poly(q.map(p => [p[0], p[1], z]), [0, 0, f], o);
    }
    for (const s of [-1, 1]) poly([[s * dw, 0.1, hd], [s * dw, 0.1, hd - t], [s * dw, dh, hd - t], [s * dw, dh, hd]], [-s, 0, 0], st(shade(paint, 0.8), wall.l)); poly([[-dw, dh, hd], [dw, dh, hd], [dw, dh, hd - t], [-dw, dh, hd - t]], [0, -1, 0], st(shade(paint, 0.5)));
    poly([[-hw, 0.135, -hd], [hw, 0.135, -hd], [hw, 0.135, hd], [-hw, 0.135, hd]], [0, 1, 0], st(0x6f6c66, PLAIN, { o: 0.55 })); poly([[-dw, 0.13, hd], [dw, 0.13, hd], [dw + 0.4, -0.05, hd + 1.7], [-dw - 0.4, -0.05, hd + 1.7]], [0, 1, 0.1], CONC);
    if (arch) { const o = roof, R = prof.map(p => [p[0] * 1.035, p[1] + 0.05]), z = hd + 0.35, nn = i => { const a = R[Math.max(0, i - 1)], b = R[Math.min(10, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }; let v = 0; R[0][1] -= 0.25; R[10][1] -= 0.25;
      for (let i = 0; i < 10; i++) { const a = R[i], b = R[i + 1], na = nn(i), nb = nn(i + 1), dv = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4, q = (p, m, zz, vv) => vert([p[0], p[1], zz], m[0], m[1], 0, zz / 2.4, vv, o); q(a, na, z, v); q(a, na, -z, v); q(b, nb, -z, v + dv); q(a, na, z, v); q(b, nb, -z, v + dv); q(b, nb, z, v + dv); v += dv;
        const ins = p => [p[0] * 0.972, p[1] - 0.14]; for (const e of [-1, 1]) poly([[...a, e * z], [...b, e * z], [...ins(b), e * z], [...ins(a), e * z]], [0, 0, e], st(shade(roofC, 0.55))); poly([[...ins(a), -z], [...ins(a), z], [...ins(b), z], [...ins(b), -z]], [-a[0], -3, 0], st(shade(roofC, 0.7), CORR, { o: 0.45 })); } }
    else { gable(hw, D, eave, ridge, alp ? 1.15 : 0.35, alp ? 1.3 : 0.3, alp ? 0.22 : 0.10, roof, alp ? 0x4c3826 : 0x4a4d4c); if (alp) purlins(hw, D, eave, ridge, 1.3, 0x57412d, 1.15); }
    if (!alp && !arch && HI) { const k = (ridge - eave) / hw; for (const s of [-1, 1]) for (const z of [-3.6, 0.6, 4.2]) poly([[s * 3, ridge - 3 * k + 0.125, z - 0.55], [s * 3, ridge - 3 * k + 0.125, z + 0.55], [s * 6.2, ridge - 6.2 * k + 0.125, z + 0.55], [s * 6.2, ridge - 6.2 * k + 0.125, z - 0.55]], [s * k, 1, 0], st(0xb4beb6, CORR, { gl: 0.4 })); }
    if (alp) { const b = st(0x807c74, RUBBLE); for (const s of [-1, 1]) { box(s * (hw + 0.02), 0.05, 0, 0.2, 1.15, D + 0.2, b, 'B'); box(s * (hw + dw) / 2, 0.05, hd + 0.02, hw - dw, 1.15, 0.2, b, 'B'); } box(0, 0.05, -hd - 0.02, W, 1.15, 0.2, b); }
    if (style === 'highland') for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) box(s * (hw - 0.02), 0.13 + i * 0.54, hd + 0.03, i & 1 ? 0.75 : 0.45, 0.5, 0.12, st(0x9a958a, RUBBLE), 'K'); box(s * dw, 0.13, hd + 0.03, 0.4, dh, 0.12, st(0x9a958a, RUBBLE), 'K'); }
    // sliding leaves on their rail, never quite all open
    const lw = 3.02, d = st(doorC, sea || style === 'highland' ? CORR : BOARD), br = st(shade(doorC, 0.72), BOARD, { rot: 1 }); box(0, dh + 0.12, hd + 0.16, W - 0.1, 0.2, 0.2, st(0x50534f)); if (info.name) box(0, dh + 0.5, hd + 0.04, 8.6, 1.0, 0.08, st(info.board, BOARD, { rot: 1 }));
    const leaf = (x, z) => { box(x, 0.12, z, lw, dh, 0.09, d, ''); if (HI) { for (const y of [0.25, dh * 0.5, dh - 0.12]) box(x, y, z + 0.06, lw - 0.06, 0.16, 0.05, br, 'K'); beam([x - lw / 2 + 0.15, 0.35, z + 0.07], [x + lw / 2 - 0.15, dh * 0.5, z + 0.07], 0.05, 0.14, br); } };
    const sl = deep ? 0.4 + r() * 2.2 : 3.02; if (!deep) leaf(hw - lw / 2 - 6.04, hd + 0.13); leaf(-hw + lw / 2 + 0.05, hd + 0.13); leaf(-hw + lw / 2 + sl, hd + 0.27); leaf(hw - lw / 2 - 0.05, hd + 0.13); leaf(hw - lw / 2 - (r() < 0.5 ? 0.25 : 1.6), hd + 0.27);
    // someone's pride and joy inside, a bench along the back wall
    if (deep) { push(); open = 0.75; at(0.4, 0.14, -0.6, 0.05, () => sailplane(0, pick([0xa03024, 0x2c4c7c, 0xb06a1c])), 0); open = 0.5; box(-5, 0.14, -hd + 0.9, 5, 0.9, 0.7, WOODG); box(6.6, 0.14, -hd + 1.0, 1.4, 1.9, 0.8, st(0x5b6a4a)); pop(); }
    cyl(dw + 0.5, dh + 0.55, hd + 0.35, 0.16, 0.2, 7, DARK, 3, 0.05); if (!arch) for (const s of [-1, 1]) gutter(s * (hw + (alp ? 1.2 : 0.4)), -hd, hd, eave - (alp ? 0.24 : 0.02), st(0x5a5f60, 0, { gl: 0.2 }));
    for (const z of [-3.4, 1.2]) for (const s of [-1, 1]) pane(s * hw, 1.7, z, 1.5, 0.95, s, 0, 0xb8b6aa, { c: alp ? 0x4a3725 : 0x6a6d6a });
    if (r() < 0.75 && Math.abs(ground(info.side * (hw + 1.7), -2)) < 1.6) { const s = info.side, lx = s * (hw + 1.7), w2 = alp ? st(paint, BOARD) : sea ? st(0xc9c7bc, HARL) : wall, ly = 2.9;      // workshop lean-to
      push(); mx += lx * mc; mz -= lx * ms; footing(1.8, 3.3, st(0x77736a, RUBBLE)); pop(); poly([[lx + s * 1.7, 0.1, -3.2], [lx + s * 1.7, 0.1, 3.2], [lx + s * 1.7, 2.1, 3.2], [lx + s * 1.7, 2.1, -3.2]], [s, 0, 0], w2);
      for (const e of [-1, 1]) poly([[lx + s * 1.7, 0.1, e * 3.2], [lx - s * 1.7, 0.1, e * 3.2], [lx - s * 1.7, ly, e * 3.2], [lx + s * 1.7, 2.1, e * 3.2]], [0, 0, e], w2);
      const a = lx + s * 2.0, b = lx - s * 1.7; poly([[a, 2.08, -3.5], [a, 2.08, 3.5], [b, ly + 0.12, 3.5], [b, ly + 0.12, -3.5]], [s * 0.2, 1, 0], roof); poly([[a, 1.96, -3.5], [a, 1.96, 3.5], [b, ly, 3.5], [b, ly, -3.5]], [0, -1, 0], st(0x3b3a37, 0, { o: 0.5 })); poly([[a, 1.96, -3.5], [a, 1.96, 3.5], [a, 2.08, 3.5], [a, 2.08, -3.5]], [s, 0, 0], GREY); for (const e of [-1, 1]) poly([[a, 1.96, e * 3.5], [a, 2.08, e * 3.5], [b, ly + 0.12, e * 3.5], [b, ly, e * 3.5]], [0, 0, e], GREY);
      door(lx, 0.14, 3.2, 0.95, 2.0, 0, 1, shade(doorC, 0.8), 0x5b5750); pane(lx + s * 1.7, 1.05, 0.4, 1.7, 0.85, s, 0, 0xb8b6aa, { c: 0x6a6d6a }); cyl(lx + s * 1.35, 0, 3.75, 0.3, 0.92, 10, st(0x3d5262, 0, { gl: 0.2 })); }
    return { hx: 9.1, hz: 6.9, top: ridge * 0.93, name: [0, dh + 1.0, hd + 0.095] };
  }

  // ---------- clubhouses, front on +Z ----------
  function woodstack(x, z, L, h, yaw) { at(x, 0, z, yaw, () => { const o = st(0xb08a5c, LOGS); box(0, ground(0, 0), 0, L, h - ground(0, 0), 0.45, o, 'BT'); box(0, h, 0, L + 0.06, 0.06, 0.6, st(0x5d6264, CORR), ''); for (const s of [-1, 1]) box(s * (L / 2 + 0.06), ground(0, 0), 0, 0.09, h + 0.1 - ground(0, 0), 0.5, WOODG); }); }
  function chalet(r, info) {
    const W = 10.4, D = 8.6, hw = W / 2, hd = D / 2, g = 2.55, eave = 4.75, ridge = 6.75, tim = [0x6d4a2e, 0x4e3a2a, 0x83603c][r() * 3 | 0], sh = [0x355a3c, 0x7a2a22, 0x34506a, 0x5a4630][r() * 4 | 0];
    const up = st(tim, BOARD), low = r() < 0.5 ? st(0xcfc9b8, HARL) : st(0x8a857b, RUBBLE), roof = st(r() < 0.5 ? 0x5e5a55 : 0x7a4a38, r() < 0.6 ? SHAKE : SEAM, { gl: 0.06 }), fr = { c: 0xc7bda4, shut: sh, box: 1 }, fr2 = { c: 0xc7bda4, shut: sh };
    footing(hw + 0.1, hd + 0.1, st(0x827d73, RUBBLE)); box(0, 0.1, 0, W, g, D, low, 'BT'); box(0, g, 0, W + 0.16, eave - g, D + 0.16, up, 'T'); box(0, g - 0.06, 0, W + 0.3, 0.2, D + 0.3, st(shade(tim, 0.7), BOARD, { rot: 1 }), '');
    for (const e of [-1, 1]) poly([[-hw - 0.08, eave, e * (hd + 0.08)], [hw + 0.08, eave, e * (hd + 0.08)], [0, ridge, e * (hd + 0.08)]], [0, 0, e], up);
    gable(hw, D, eave, ridge, 1.25, 1.75, 0.2, roof, 0x54402c); purlins(hw, D, eave, ridge, 1.75, 0x5c4630, 1.25);
    const z = hd, b = st(shade(tim, 1.15), BOARD), by = g + 0.06;      // balcony across the front
    box(0, by, z + 0.85, W - 0.3, 0.12, 1.6, st(shade(tim, 0.9), BOARD), ''); box(0, by + 0.98, z + 1.58, W - 0.2, 0.09, 0.14, b, ''); for (const s of [-1, 1]) { box(s * (hw - 0.2), by + 0.98, z + 0.85, 0.12, 0.09, 1.5, b, ''); box(s * (hw - 0.2), by + 0.2, z + 0.85, 0.05, 0.75, 1.5, b, ''); }
    if (HI) { for (let i = 0, k = 30; i <= k; i++) box(-hw + 0.25 + i * (W - 0.5) / k, by + 0.16, z + 1.58, 0.17, 0.82, 0.035, b, 'BT'); } else box(0, by + 0.16, z + 1.58, W - 0.3, 0.8, 0.04, b, '');
    for (const x of [-hw + 0.2, -1.8, 1.8, hw - 0.2]) { box(x, by, z + 1.58, 0.14, 1.1, 0.14, b); beam([x, by - 0.85, z + 0.05], [x, by - 0.02, z + 1.35], 0.14, 0.16, b); } for (const s of [-1, 1]) box(s * (hw - 0.2), 0.1, z + 1.58, 0.17, eave - 0.7, 0.17, b);
    box(0, by + 0.92, z + 1.76, W * 0.62, 0.17, 0.2, st(0x4b3524, BOARD), ''); for (let i = 0; i < (HI ? 13 : 6); i++) ball((i / (HI ? 12 : 5) - 0.5) * W * 0.6, by + 1.13, z + 1.76, 0.24, 0.15, 0.17, 5, 3, st([0x9c1f22, 0x3c5a2a, 0xb8484a][i % 3]));
    for (const x of [-3.2, 3.2]) { pane(x, 0.95, hd, 1.2, 1.15, 0, 1, 0xd8d4c4, fr); pane(x, g + 0.85, hd + 0.08, 1.1, 1.1, 0, 1, 0xd8d4c4, fr2); } door(0, 0.14, hd, 1.1, 2.1, 0, 1, sh, 0xc7bda4); door(0, by + 0.1, hd + 0.08, 1.5, 1.95, 0, 1, shade(tim, 1.5), 0xc7bda4); pane(0, by + 0.5, hd + 0.19, 1.2, 1.4, 0, 1, 0xc7bda4); pane(0, eave + 0.55, hd + 0.08, 0.8, 0.7, 0, 1, 0xd8d4c4, { c: 0xc7bda4 });
    for (const s of [-1, 1]) { for (const zz of [-2, 2]) { pane(s * hw, 1.0, zz, 1.15, 1.05, s, 0, 0xd8d4c4, fr2); pane(s * (hw + 0.08), g + 0.85, zz, 1.1, 1.0, s, 0, 0xd8d4c4, fr2); } }
    for (const x of [-2.6, 2.6]) pane(x, 1.0, -hd, 1.1, 1.0, 0, -1, 0xd8d4c4, fr2);
    woodstack(info.side * (hw + 0.42), 0.0, 5.2, 1.5, Math.PI / 2 * info.side); box(-2.6, 0.12, hd + 0.5, 1.8, 0.42, 0.42, WOODG, '');
    const c = chimney(info.side * -1.9, ridge - 1.4, -1.4, 0.8, 0.7, 2.1, st(0x8a857b, RUBBLE), 1);
    return { hx: hw + 0.3, hz: hd + 0.4, top: ridge * 0.94, smoke: c };
  }
  function cottage(style, r, info) {
    const sea = style === 'coastal', W = sea ? 13 : 11, D = sea ? 6 : 5.4, hw = W / 2, hd = D / 2, eave = sea ? 2.65 : 2.45, ridge = eave + hd * (sea ? 0.86 : 0.80), trim = [0x2f5673, 0x7a2b24, 0x35594a, 0x2e3338][r() * 4 | 0];
    const wall = sea ? st(0xd4d2c8, HARL) : st(0x89847b, RUBBLE), roof = sea ? st(0x53585f, SLATE, { gl: 0.1 }) : st([0x74382a, 0x4f6153, 0x5f6466][r() * 3 | 0], CORR, { gl: 0.08 }), fr = { c: sea ? trim : 0xa39e92, l: sea ? 0 : RUBBLE, t: 0.13 }, wf = sea ? 0xe0dfd6 : trim;
    footing(hw + 0.08, hd + 0.08, st(sea ? 0x3a3d40 : 0x7d786e, sea ? HARL : RUBBLE)); box(0, 0.1, 0, W, eave - 0.1, D, wall, 'BT'); for (const e of [-1, 1]) poly([[e * hw, eave, -hd], [e * hw, eave, hd], [e * hw, ridge, 0]], [e, 0, 0], wall);
    gable(hd, W, eave, ridge, 0.28, sea ? -0.18 : 0.12, 0.12, roof, sea ? 0x3c4043 : 0x4b4e4b, true); if (sea) for (const e of [-1, 1]) for (const s of [-1, 1]) beam([e * (hw - 0.1), eave + 0.14 - 0.05, s * (hd + 0.05)], [e * (hw - 0.1), ridge + 0.20, 0], 0.26, 0.22, wall);   // skews
    let c = null; for (const e of [-1, 1]) if (sea || e === info.side) c = chimney(e * (hw - 0.45), ridge - 0.35, 0, 0.75, 1.0, 1.25, wall, sea ? 2 : 1);
    const ws = sea ? [-4.7, -2.3, 2.3] : [-3.5, 3.4]; for (const x of ws) pane(x * info.side, 0.95, hd, sea ? 1.15 : 0.85, sea ? 1.2 : 0.95, 0, 1, wf, fr); for (const x of sea ? [-3.6, 0, 3.2] : [-2.4, 2.4]) pane(x, 1.0, -hd, 0.95, 1.0, 0, -1, wf, fr); for (const s of [-1, 1]) pane(s * hw, 1.0, 0.8, 0.85, 1.0, s, 0, wf, fr);
    { const p = sea ? st(0xd4d2c8, HARL) : st(0x7a7469, BOARD), y = 2.2; box(0, 0.1, hd + 0.65, 1.9, y - 0.1, 1.3, p, 'BTK'); poly([[-0.95, y, hd + 1.3], [0.95, y, hd + 1.3], [0, y + 0.75, hd + 1.3]], [0, 0, 1], p); push(); mz += (hd + 0.65) * mc; mx += (hd + 0.65) * ms; gable(0.95, 1.5, y, y + 0.75, 0.16, 0.12, 0.08, roof, sea ? 0xd8d6cc : 0x4b4e4b); pop(); door(0, 0.14, hd + 1.3, 0.95, 1.98, 0, 1, trim, sea ? 0xd8d6cc : 0x8f897c); for (const s of [-1, 1]) pane(s * 0.95, 1.0, hd + 0.65, 0.6, 0.8, s, 0, wf); }
    if (sea) {                                              // the glazed lookout
      const x = (hw - 1.0) * info.side, z = 0.4, s = 3.5, h = 4.7, f = 1.45; push(); mx += x * mc + z * ms; mz += z * mc - x * ms; footing(s / 2 + 0.06, s / 2 + 0.06, st(0x3a3d40, HARL)); box(0, 0.1, 0, s, h - 0.1, s, wall, 'BT'); box(0, h, 0, s + 0.5, 0.14, s + 0.5, st(trim), '');
      box(0, h + 0.14, 0, s - 0.24, 0.45, s - 0.24, st(0xd9d7cc, BOARD), 'BT'); for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) pane(a * (s / 2 - 0.12), h + 0.55, b * (s / 2 - 0.12), s - 0.24, f, a, b, 0xe0dfd6); for (const a of [-1, 1]) for (const b of [-1, 1]) box(a * (s / 2 - 0.12), h + 0.14, b * (s / 2 - 0.12), 0.16, f + 0.45, 0.16, st(0xe0dfd6));
      const y = h + 0.55 + f, e = s / 2 + 0.35; for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { poly([[a * e - b * e, y, b * e + a * e], [a * e + b * e, y, b * e - a * e], [0, y + 1.15, 0]], [a, 1, b], roof); poly([[a * e - b * e, y - 0.12, b * e + a * e], [a * e + b * e, y - 0.12, b * e - a * e], [a * e + b * e, y, b * e - a * e], [a * e - b * e, y, b * e + a * e]], [a, 0, b], st(0xd9d7cc)); } poly([[-e, y - 0.12, -e], [e, y - 0.12, -e], [e, y - 0.12, e], [-e, y - 0.12, e]], [0, -1, 0], st(0xb9b7ac, 0, { o: 0.6 }));
      cyl(0, y + 1.0, 0, 0.03, 1.5, 5, DARK); beam([-0.55, y + 2.52, 0.1], [0.45, y + 2.52, -0.1], 0.03, 0.04, DARK); beam([-0.62, y + 2.52, 0.11], [-0.36, y + 2.52, 0.07], 0.02, 0.24, DARK); beam([0.40, y + 2.52, -0.09], [0.55, y + 2.52, -0.11], 0.05, 0.11, DARK); beam([-0.2, y + 2.1, -0.2], [0.2, y + 2.1, 0.2], 0.02, 0.02, DARK); beam([-0.2, y + 2.1, 0.2], [0.2, y + 2.1, -0.2], 0.02, 0.02, DARK); pane(0, 1.0, s / 2, 0.9, 1.1, 0, 1, wf, fr); pane(0, 3.0, s / 2, 0.8, 0.9, 0, 1, wf, fr); for (const q of [-1, 1]) pane(q * s / 2, 2.9, 0, 0.8, 0.9, q, 0, wf, fr); pop();
    } else { woodstack(-info.side * (hw - 2.0), -hd - 0.4, 2.6, 1.2, 0); at(info.side * (hw + 1.15), 0, -0.4, 0, () => { const o = st(0x7d5a44, CORR); box(0, ground(0, 0) - 0.1, 0, 2.3, 2.1 - ground(0, 0), 2.8, o, 'BT'); poly([[-1.15, 2.42, -1.6], [-1.15, 2.42, 1.6], [1.3, 1.98, 1.6], [1.3, 1.98, -1.6]].map(p => [p[0] * info.side, p[1], p[2]]), [0, 1, 0], roof); for (const e of [-1, 1]) poly([[-1.15, 2, e * 1.4], [1.15, 2, e * 1.4], [-1.15 * info.side, 2.4, e * 1.4]], [0, 0, e], o); door(0, 0.02, 1.4, 0.85, 1.85, 0, 1, 0x4f6153, 0x6a6458); }); }
    box(3.4 * -info.side + (sea ? 0 : 1.2 * info.side), 0.12, hd + 0.42, 1.7, 0.42, 0.40, st(sea ? trim : 0x8c7f6b, BOARD), '');
    return { hx: hw + (sea ? 0.7 : 1), hz: hd + 0.5, top: ridge, smoke: c };
  }

  // ---------- smaller things ----------
  function snowPole() { for (let i = 0; i < 6; i++) cyl(0, i ? i * 0.55 : -0.3, 0, 0.055, i ? 0.55 : 0.85, 6, st(i & 1 ? 0xb8341f : 0xd6c24a), i === 5 ? 2 : 0); }
  function windbreak(a, b) {
    const P5 = [[-3.6, 0.9], [-1.9, 0], [0, -0.35], [1.9, 0], [3.6, 0.9]], A = st(a), B = st(b);
    P5.forEach(([x, z], i) => { cyl(x, -0.3, z, 0.028, 1.75, 5, WOODG); if (!i) return; const [x0, z0] = P5[i - 1], k = HI ? 5 : 3; for (let j = 0; j < k; j++) { const f = t => [x0 + (x - x0) * t, z0 + (z - z0) * t - Math.sin(t * Math.PI) * 0.10], u = f(j / k), v = f((j + 1) / k); for (const e of [-1, 1]) poly([[u[0], 0.08, u[1] + e * 0.01], [v[0], 0.08, v[1] + e * 0.01], [v[0], 1.3, v[1] + e * 0.01], [u[0], 1.3, u[1] + e * 0.01]], [0, 0, e], (i + j) & 1 ? A : B); } });
  }
  // a refuge you can shelter in: 6 x 4.6 m, front on +Z
  function hut(style, r) {
    const alp = style === 'alpine', W = 6.4, D = 4.6, hw = W / 2, hd = D / 2, eave = 2.55, ridge = alp ? 4.3 : 4.05, trim = [0x8a2f25, 0x35594a, 0x2f5673][r() * 3 | 0], stone = st(0x87827a, RUBBLE), wall = alp ? st([0x6d4a2e, 0x5a4636][r() * 2 | 0], BOARD) : stone, roof = alp ? st(0x5b6165, SEAM, { gl: 0.12 }) : st([0x74382a, 0x4f6153, 0x5f6466][r() * 3 | 0], CORR, { gl: 0.08 });
    footing(hw + 0.15, hd + 0.15, stone); box(0, 0.1, 0, W, eave - 0.1, D, wall, 'BT'); if (alp) box(0, 0.1, 0, W + 0.16, 0.85, D + 0.16, stone, 'B'); for (const e of [-1, 1]) poly([[e * hw, eave, -hd], [e * hw, eave, hd], [e * hw, ridge, 0]], [e, 0, 0], wall);
    gable(hd, W, eave, ridge, alp ? 0.55 : 0.25, alp ? 0.6 : 0.12, alp ? 0.18 : 0.1, roof, alp ? 0x4c3826 : 0x4b4e4b, true);
    const fr = { c: alp ? 0xc7bda4 : 0xa39e92, l: alp ? 0 : RUBBLE, shut: alp ? trim : 0 }; door(0.9, 0.14, hd + (alp ? 0.08 : 0), 0.95, 1.95, 0, 1, trim, 0xb9b09a); pane(-1.5, 1.08, hd, 1.05, 0.95, 0, 1, 0xd8d4c4, fr); pane(-hw, 1.1, 0, 0.8, 0.9, -1, 0, 0xd8d4c4, fr); pane(hw, 1.1, 0, 0.8, 0.9, 1, 0, 0xd8d4c4, fr);
    box(-1.5, 0.12, hd + 0.42, 1.7, 0.42, 0.38, WOODG, ''); woodstack(-hw - 0.38, 0, 2.6, 1.3, Math.PI / 2); cyl(-1.7, ridge - 0.9, -0.7, 0.11, 1.9, 8, DARK, 2); cyl(-1.7, ridge + 1.05, -0.7, 0.19, 0.12, 8, DARK, 3, 0.04);
    for (const e of [-1, 1]) for (const q of [-1, 1]) { const y = ground(e * (hw + 1.5), q * (hd + 0.5)); if (y > -2) beam([e * hw, ridge - 0.5, q * 0.4], [e * (hw + 1.5), y, q * (hd + 0.5)], 0.03, 0.03, DARK); }      // guyed against the wind
    cyl(hw - 0.4, ridge - 0.2, 0, 0.025, 2.3, 5, POLE); for (const q of [0.5, 0.9]) beam([hw - 0.4 - 0.35, ridge + 1.0 + q, 0], [hw - 0.4 + 0.35, ridge + 1.0 + q, 0], 0.025, 0.025, POLE);
    return { hx: hw + 0.1, hz: hd + 0.1, top: ridge * 0.95, smoke: [-1.7, ridge + 1.2, -0.7] };
  }
  function picnic() { const o = st(0x8f7a5c, BOARD, { rot: 1 }); for (let i = 0; i < 5; i++) box(0, 0.72, (i - 2) * 0.155, 1.9, 0.045, 0.14, o, ''); for (const s of [-1, 1]) { box(0, 0.43, s * 0.78, 1.9, 0.045, 0.26, o, ''); for (const x of [-0.65, 0.65]) beam([x, 0, s * 0.72], [x, 0.72, s * 0.24], 0.06, 0.10, o); } for (const x of [-0.65, 0.65]) beam([x, 0.38, -0.85], [x, 0.38, 0.85], 0.06, 0.10, o); box(0.3, 0.765, 0.05, 0.3, 0.012, 0.22, st(0xc9c4ae)); cyl(-0.3, 0.765, -0.1, 0.04, 0.1, 6, st(0x35506a)); cyl(-0.05, 0.765, 0.16, 0.05, 0.24, 6, st(0x6e7376, 0, { gl: 0.4 })); }
  function extinguishers() { for (const s of [-1, 1]) box(s * 0.42, 0, 0, 0.07, 1.5, 0.07, RED); box(0, 0.55, 0, 0.9, 0.85, 0.04, RED, ''); box(0, 1.5, 0.08, 1.1, 0.05, 0.4, RED, ''); for (const s of [-1, 1]) { tube([[s * 0.2, 0.52, 0.12, 0.085], [s * 0.2, 0.98, 0.12, 0.085], [s * 0.2, 1.06, 0.12, 0.03], [s * 0.2, 1.14, 0.12, 0.03]], 8, st(0xb5281d, 0, { gl: 0.6 }), 3); } box(0, 0, 0.35, 0.3, 0.32, 0.3, st(0x8a8d8c, 0, { gl: 0.2 })); }
  function flag(h, c1, c2, wa) {      // club burgee streaming along yaw wa
    cyl(0, 0, 0, 0.055, h, 7, POLE, 2, 0.035); ball(0, h + 0.05, 0, 0.08, 0.08, 0.08, 6, 4, st(0xb08a3a, 0, { gl: 0.4 })); box(0, -0.05, 0, 0.5, 0.2, 0.5, CONC);
    at(0, 0, 0, wa, () => { const A = [st(c1), st(c2)], nn = HI ? 9 : 5, L = 2.5, H = 1.45, y = h - 0.1; for (let i = 0; i < nn; i++) for (let j = 0; j < 3; j++) { const a = i / nn, b = (i + 1) / nn, Y = (u, v) => y - H * (v / 3) * (1 - 0.0 * u) - 0.10 * u, o = A[j === 1 ? 1 : 0]; for (const f of [1, -1]) { const q = (u, v) => vert([0, Y(u, v), 0.05 + u * L], f, 0, 0, u, v / 3, o, 100 + 77 * u); const V = [[a, j], [b, j], [b, j + 1], [a, j], [b, j + 1], [a, j + 1]]; for (const k of f < 0 ? [0, 1, 2, 3, 4, 5] : [0, 2, 1, 3, 5, 4]) q(...V[k]); } } }, 0);
  }
  function signals() { const w = st(0xd6d5cd), y = 0.05; box(0, -0.1, 0, 7, 0.13, 7, st(0x47433b, GRAVEL)); for (const s of [-1, 1]) { box(s * 3.4, -0.05, 0, 0.35, 0.16, 7.1, w); box(0, -0.05, s * 3.4, 7.1, 0.16, 0.35, w); } box(0, y, 0.95, 3.6, 0.10, 0.75, w); box(0, y, -0.75, 0.75, 0.10, 2.7, w); box(-2.3, y, -2.3, 0.9, 0.06, 0.9, st(0xb5341f)); }   // landing T: cross-bar into the landing direction
  function boat(c) { const o = st(c, BOARD, { rot: 1 }), S = [[-2.3, 0.62, 0.52], [-1.2, 0.86, 0.68], [0.2, 0.92, 0.72], [1.4, 0.68, 0.70], [2.3, 0.10, 0.60]], K = 8, R = S.map(([z, w, h]) => { const q = []; for (let i = 0; i <= K; i++) { const a = i / K * Math.PI; q.push([Math.cos(a) * w, 0.16 + Math.pow(Math.sin(a), 0.75) * h, z, Math.cos(a), Math.sin(a)]); } return q; }); for (let i = 0; i < 4; i++) for (let j = 0; j < K; j++) { const v = p => vert(p, p[3], p[4], 0, p[1] * 0.6, p[2] * 0.6, o); v(R[i][j]); v(R[i + 1][j + 1]); v(R[i + 1][j]); v(R[i][j]); v(R[i][j + 1]); v(R[i + 1][j + 1]); } poly(R[0], [0, 0, -1], st(shade(c, 0.8), BOARD)); beam([0, 0.70, -2.35], [0, 0.93, 0.2], 0.05, 0.08, DARK); beam([0, 0.93, 0.2], [0, 0.80, 2.32], 0.05, 0.08, DARK); for (const z of [-1.4, 1.2]) box(0, 0, z, 2.0, 0.16, 0.2, WOODG, ''); }
  function pots(r) { for (let i = 0; i < 9; i++) { const l = i < 5 ? 0 : i < 8 ? 1 : 2, x = (i - [0, 5, 8][l]) * 0.68 + l * 0.34 - 1.4, o = st([0x5d6b56, 0x51626e, 0x6f5a3f][r() * 3 | 0], LOGS); tube([[x, 0.17 + l * 0.40, -0.42, 0.29, 0.23], [x, 0.17 + l * 0.40, 0.42, 0.29, 0.23]], 7, o, 3); } for (let i = 0; i < 4; i++) ball(1.9 + r() * 0.6, 0.16, -0.5 + i * 0.34, 0.17, 0.19, 0.17, 7, 5, st([0xc25a1e, 0xc9b13a, 0xcfcfc6][i % 3])); }
  // a wall or fence following the ground from a to b (site axes)
  function dyke(x0, z0, x1, z1, kind) {
    const L = Math.hypot(x1 - x0, z1 - z0), k = Math.max(1, Math.round(L / 3)), yaw = Math.atan2(x1 - x0, z1 - z0), pt = i => { const t = i / k, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; return [x, land(x, z), z]; };
    const c = Math.cos(yaw), s = Math.sin(yaw), sh = (p, a, y) => [p[0] + a * c, p[1] + y, p[2] - a * s], S = st(0x7f7b72, RUBBLE), Q = st(0x928d82, RUBBLE), R = st(0x7a6a54, BOARD, { rot: 1 }); push(); mx = mz = my = 0; mc = 1; ms = 0;
    for (let i = 0; i < k; i++) { const a = pt(i), b = pt(i + 1); gy = Math.min(a[1], b[1]);
      if (kind === 'rail') { box(a[0], a[1] - 0.3, a[2], 0.14, 1.4, 0.14, R); for (const y of [0.45, 0.9]) beam(sh(a, 0, y), sh(b, 0, y + 0.04 * (i & 1)), 0.07, 0.12, R); if (i === k - 1) box(b[0], b[1] - 0.3, b[2], 0.14, 1.4, 0.14, R); continue; }
      for (const e of [-1, 1]) poly([sh(a, e * 0.34, -0.4), sh(b, e * 0.34, -0.4), sh(b, e * 0.21, 0.95), sh(a, e * 0.21, 0.95)], [e * c, 0.1, -e * s], S); for (const e of [-1, 1]) poly([sh(a, e * 0.25, 0.95), sh(b, e * 0.25, 0.95), sh(b, e * 0.12, 1.15), sh(a, e * 0.12, 1.15)], [e * c, 0.3, -e * s], Q); poly([sh(a, -0.12, 1.15), sh(b, -0.12, 1.15), sh(b, 0.12, 1.15), sh(a, 0.12, 1.15)], [0, 1, 0], Q);
      for (const [p, d, on] of [[a, -1, i === 0], [b, 1, i === k - 1]]) if (on) poly([sh(p, -0.34, -0.4), sh(p, 0.34, -0.4), sh(p, 0.15, 1.15), sh(p, -0.15, 1.15)], [s * d, 0, c * d], S); }
    pop();
  }

  // ---------- lettering ----------
  function letters(name) {
    const c = document.createElement('canvas'); c.width = HI ? 1024 : 512; c.height = c.width / 8; const g = c.getContext('2d'), H = c.height; g.fillStyle = '#e9e3cf'; g.textAlign = 'center'; g.textBaseline = 'middle'; const t = name.toUpperCase(); let s = H * 0.72; const f = () => { g.font = `600 ${s}px "Gill Sans", "Gill Sans MT", "Trebuchet MS", "Helvetica Neue", Arial, sans-serif`; if ('letterSpacing' in g) g.letterSpacing = (s * 0.08).toFixed(1) + 'px'; }; f(); const w = g.measureText(t).width; if (w > c.width * 0.93) { s *= c.width * 0.93 / w; f(); } g.fillText(t, c.width / 2, H * 0.53);
    const r = rngOf(9); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 700; i++) { g.globalAlpha = 0.15 + r() * 0.4; g.fillRect(r() * c.width, r() * H, 1 + r() * 5, 1 + r() * 2); }
    const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = HI ? 8 : 2; return x;
  }

  // ---------- one site ----------
  function take(from, to) {
    const g = new THREE.BufferGeometry(), a = (nm, src, k, norm) => g.setAttribute(nm, new THREE.BufferAttribute(src.slice(from * k, to * k), k, norm));
    a('position', P, 3); a('normal', N, 4, true); a('uv', T, 2); a('aCol', C, 4, true); a('aFx', X, 4); g.computeBoundingSphere(); return g;
  }
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  function build(site) {
    const t0 = performance.now(), home = typeof site.k === 'number' && !DRESS.HOME, style = site.style === 'alpine' || site.style === 'coastal' || site.style === 'highland' ? site.style : site.map, r = rngOf(hash(String(site.id || site.k) + site.map)), E = site.wid / 2, H = site.len / 2, cat = site.method === 'catapult', G = new THREE.Group(), boxes = [], decals = [], pick = a => a[r() * a.length | 0];
    const c = Math.cos(site.heading), s = Math.sin(site.heading); land = (x, z) => world.height(site.x + x * c + z * s, site.z - x * s + z * c) - site.h;
    const lie0 = (x, z) => { const o = G.parent.position; return world.height(o.x + x * c + z * s, o.z - x * s + z * c) - o.y; };   // at run time: the floating origin may have moved since the build
    n = 0; mc = 1; ms = 0; mx = my = mz = gy = 0; open = 1; stack.length = 0; snowy = site.surface === 'snow';
    const put = (x, z, yaw, fn, sink = 0) => at(x, land(x, z) - sink, z, yaw, fn), FACE = -Math.PI / 2;    // FACE: front towards the runway
    const wear = (x, z, rx, rz, yaw, a, soft) => decals.push([x, z, rx, rz, yaw, a, soft]);                  // soft: contact shade, else trodden gravel
    const board = pick([0x27402f, 0x23384f, 0x4a2a22, 0x2c2f33]), side = r() < 0.5 ? 1 : -1, info = { side, board, name: 1 }, flagC = pick([[0xa03024, 0xd8d4c4], [0x24457a, 0xd8d4c4], [0x2f5a3c, 0xcfa63a], [0xc2701e, 0x23303f]]);
    const wl = Math.hypot(wind.x, wind.z) || 1, wa = Math.atan2(wind.x, wind.z) - site.heading;
    let smoke = null, gableName = null, zH, zC;
    // --- buildings first: they are what is left when the site is far off
    // how much fits: a full club, a hut clinging to a ledge, or only what can be driven off before the tide
    const beach = site.surface === 'sand', perch = cat && (snowy || site.map === 'highland' && (site.apron || 34) < 27), club = !beach && !perch, F = (site.apron || 34) >= 30 ? 23 : (site.apron || 34) >= 23 ? 19.5 : 17;   // F: building fronts, metres from the runway edge
    const zGo = cat ? H * 0.5 + 24 : -H + 47;             // a little ahead of where the gliders start
    // how the land lies over a footprint: [lowest, highest], and the best of several places along the strip
    const lie = (x, z, a, b) => { let lo = 1e9, hi = -1e9; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const h = land(x + i * a, z + j * b); if (h < lo) lo = h; if (h > hi) hi = h; } return [lo, hi]; };
    const flat = (x, z, a, b) => { const q = lie(x, z, a, b); return q[1] - q[0]; };
    if (home) { zH = -0.30 * site.len; zC = -0.17 * site.len; }
    else if (beach) {
      zC = -H + 62; zH = zC + 34;
      const cs = pick([[0xa03024, 0xcfcabb], [0x2f5673, 0xcfcabb], [0xb06a1c, 0x3f6a5c]]); put(E + 16, zC + 7, FACE + 0.2, () => windbreak(cs[0], cs[1])); put(E + 16.5, zC - 12, FACE - 0.3, () => windbreak(cs[1], cs[0]));
      put(E + 15.4, zH - 2, FACE + 0.5, () => pickup(pick([0x7a3428, 0x4f5f4a]), true)); wear(E + 15.4, zH - 2, 2.4, 1.3, 0.1, 0.5, 1); put(E + 17.6, zH + 14, 0.7, () => boat(pick([0x35586e, 0x7c2f26]))); wear(E + 17.6, zH + 14, 1.3, 2.6, 0.7, 0.5, 1);
    } else if (perch) {
      let best = 1e9; for (let z = -H + 22; z <= -10; z += 4) { const q = lie(E + 16.4, z, 2.6, 3.4), k = Math.max(0, q[1]) * 1.5 - q[0] + Math.abs(z + 24) * 0.012; if (k < best) { best = k; zC = z; } } zH = zC + 22;
      const yc = FACE + (r() - 0.5) * 0.2, x = E + 14 + 2.4; at(x, cl(land(E + 14, zC), -0.5, 0.4), zC, yc, () => { const h = hut(style, r); boxes.push({ x, z: zC, y: my, yaw: yc, hx: h.hx, hz: h.hz, top: h.top }); const q = h.smoke; smoke = [mx + q[0] * mc + q[2] * ms, my + q[1], mz + q[2] * mc - q[0] * ms]; });
      wear(x, zC, 3.6, 4.6, 0, 0.7, 1); wear(E + 11.5, zC, 3, 4.2, 0, 0.8); wear(E + 5, zC + 5, 8, 1.2, 0.5, 0.45);
      if (style === 'alpine') for (const [a, b] of [[E + 12.5, -H + 6], [E + 12.5, zC - 13], [E + 13, zC + 16], [E + 14, H * 0.4], [E + 13, H - 6], [-E - 12.5, -H + 6], [-E - 12.5, -H * 0.4]]) put(a, b, 0, snowPole);
      put(E + 12.6, zC + 1.9, FACE + 0.7, () => person(0, 0, 0, 0, r, 'stand')); if (HI) put(E + 12.2, zC + 0.6, 0.3, () => person(0, 0, 0, 0, r, 'hips'));
    } else {
      const z0 = H > 120 ? -H + 62 : -H + 34, first = r() < 0.5, cost = (z, a, b, want) => { const q = lie(E + F + 7, z, a, b); return Math.max(0, q[1]) * 1.6 - Math.min(0, q[0]) + Math.abs(z - want) * 0.03; };
      let best = 1e9; for (let z = z0 - 8; z <= -8; z += 4) for (let w = z0 - 8; w <= -4; w += 4) { if (Math.abs(z - w) < 23 || Math.abs(z - w) > 40) continue; const q = cost(z, 7, 9, first ? z0 : z0 + 32) + cost(w, 6, 6, first ? z0 + 32 : z0); if (q < best) { best = q; zH = z; zC = w; } }
      if (best === 1e9) { zH = z0; zC = z0 + 32; }
      const up = zC > zH ? 1 : -1; info.side = style === 'coastal' ? up : -up;
      const yh = FACE + (r() - 0.5) * 0.10, yc = FACE + (r() - 0.5) * 0.22, xh = E + F + 6.75, xc = E + F + 1 + (style === 'alpine' ? 5.9 : 4.6);
      at(xh, cl(land(E + F + 1, zH), -0.5, 0.35), zH, yh, () => { const h = hangar(style, r, info); boxes.push({ x: xh, z: zH, y: my, yaw: yh, hx: h.hx, hz: h.hz, top: h.top }); gableName = [xh, my, zH, yh, h.name]; });
      at(xc, cl(land(E + F + 2, zC), -0.6, 0.5), zC, yc, () => { const i2 = { side: up }, h = style === 'alpine' ? chalet(r, i2) : cottage(style, r, i2); boxes.push({ x: xc, z: zC, y: my, yaw: yc, hx: h.hx, hz: h.hz, top: h.top }); if (h.smoke) { const q = h.smoke; smoke = [mx + q[0] * mc + q[2] * ms, my + q[1], mz + q[2] * mc - q[0] * ms]; } });
      wear(xh, zH, 9.2, 11.4, 0, 0.75, 1); wear(xc, zC, 7.4, 8.6, 0, 0.75, 1); wear(E + F - 3.5, zH, 6, 9, 0, 1); wear(E + F - 2.5, zC, 4.5, 6.5, 0, 0.9); wear(E + F - 3, (zH + zC) / 2, 4, 17, 0, 0.75); wear(E + 8, zH + 1, 12, 2.6, 0.12, 0.55);
      if (style === 'alpine') { dyke(E + F - 2, zC + (zC > zH ? 9 : -9), E + F + 15, zC + (zC > zH ? 12 : -12), 'rail'); for (const [x, z] of [[E + 13, -H + 8], [E + 13, zH + 12], [E + 14, 12], [E + 38, zC + 12], [E + 42, zH - 12], [-E - 13, -H + 12], [-E - 13, -12]]) put(x, z, 0, snowPole); }   // snow poles
      else { const z1 = zC + (zC > zH ? 10 : -10), d = zC > zH ? 1 : -1; dyke(E + 21, z1, E + 37, z1 + d * 2, 'dyke'); dyke(E + 37, z1 + d * 2, E + 39, zC, 'dyke'); dyke(E + 21, z1, E + 20, z1 + d * (H < 120 ? 6 : 13), 'dyke'); if (style === 'highland') dyke(E + 20, z1 + d * 18, E + 23, z1 + d * 34, 'dyke'); }
    }
    const far = n;
    // --- vehicles, gliders, furniture
    const nCov = pick([0xb9bfc4, 0x7d8fa3, 0xc6c2b0]), trims = [0, 0xa03024, 0x2c4c7c, 0xb06a1c, 0x2f5a3c];
    if (!home) for (let i = 0, q = perch ? 1 : 2 + (r() * 2 | 0); i < q; i++) { const x = E + (perch ? 14.5 : Math.min(F - 1.5, 18)) + i * 3.1, z = (H < 120 ? -H + 9 : -H + 22) + r() * 1.4; if (flat(x, z, 0.7, 4) > 1.2) continue; put(x, z, 0.12 + (r() - 0.5) * 0.1, () => trailer(pick([0xa03024, 0x2c4c7c, 0x2f5a3c, 0xb9bcbb]))); wear(x, z, 1.5, 4.8, 0.1, 0.55, 1); }
    const gl = home ? [[E + 18, 0.10 * site.len]] : [[E + (club && F > 20 ? 18.5 : 16.5), cat ? H * 0.5 + 40 : 27 + r() * 3], [E + (club && F > 20 ? 19.5 : 17.5), cat ? 16 : 46 + r() * 4]]; gl.forEach((g, i) => { const [x, z] = g; if (i && !HI && r() < 0.5 || flat(x, z, 4, 7) > 1.1) return; const y = FACE + 0.35 + (r() - 0.5) * 0.5; put(x, z, y, () => sailplane(i || home ? nCov : r() < 0.4 ? nCov : 0, pick(trims), r() < 0.5 ? 1 : -1)); wear(x, z, 1.6, 1.0, y, 0.4, 1); });
    if (!perch) { const z = zH + (zC > zH ? -12.5 : 12.5), x = E + (home ? 20.5 : F - 2.5); put(x, z, FACE + 0.7 + r() * 0.4, () => tractor(pick([0x8a2f25, 0x5d6b78, 0x3f6a3c, 0x3d5f8a]))); wear(x, z, 1.7, 2.1, 0.3, 0.55, 1); }
    if (!perch) { const z = home ? zC + 11 : beach ? zH + 4.5 : (zH + zC) / 2 + 1, x = E + (home ? 20 : club && flat(E + F + 5.5, z, 2.5, 2.5) < 0.8 ? F + 5.5 : 15.5); put(x, z, FACE + 0.25 - r() * 0.5, () => pickup(beach ? 0xb9b6a6 : pick([0x4f5f4a, 0xb9b6a6, 0x2f4a63, 0x7a3428]), r() < 0.55 && !beach)); wear(x, z, 2.5, 1.4, 0, 0.6, 1); }
    if (site.method === 'tow') { put(E + 14.5, -H + 44, 0.2, () => bowser(r)); wear(E + 14.5, -H + 44, 1.4, 2.4, 0.2, 0.5, 1); put(E + 16.6, -H + 41.5, FACE, extinguishers); } else put(E + (perch ? 13 : F - 5), perch ? zC + 5 : zH + (zC > zH ? -8.6 : 8.6), FACE, extinguishers);
    if (!cat) { const x = -E - 14.5, z = -H + 40; put(x, z, 0.5, () => caravan(pick([0xb5481c, 0xa8281e, 0x24457a]))); wear(x, z, 1.7, 2.8, 0.5, 0.5, 1); put(x + 2.3, z + 2.4, 0.9, () => person(0, 0, 0, 0, r, 'point', 1)); if (HI) put(x + 2.6, z - 0.4, 1.6, () => person(0, 0, 0, 0, r, 'hips')); }
    const pz = zC + (zC > zH ? 5.2 : -5.2) * (home ? -1 : 1), px = E + (home ? 18 : beach ? 14.6 : F - 4); if (!perch) { put(px, pz, 0.35, () => { picnic(); person(0.35, 0, -0.78, 0, r, 'sit'); if (HI) person(-0.4, 0, 0.78, Math.PI, r, 'sit'); }); wear(px, pz, 1.6, 1.6, 0, 0.4, 1); if (HI && !beach) put(px + 0.4, pz + 6, 1.2, picnic); }
    put(E + 14.5, 11, 0, signals); { const x = E + (home ? 16.8 : Math.max(12.8, F - 6)), z = zC + (zC > zH ? 11.5 : -11.5) * (perch ? 0.76 : 1) * (home ? 0.9 : 1); put(x, z, 0, () => flag(8.2, flagC[0], flagC[1], wa)); }
    // the name board stands between the buildings, turned to the launch point
    const nx = E + 13.6, nz = perch ? zC + 9 : (zH + zC) / 2 + (home ? 4 : 0), ny = Math.atan2(-0.62, -0.78); put(nx, nz, ny, () => { const w = WOODG; for (const q of [-1, 1]) box(q * 2.25, -0.3, 0, 0.16, 2.55, 0.16, w); box(0, 1.05, 0.10, 4.9, 0.95, 0.07, st(board, BOARD, { rot: 1 }), ''); box(0, 2.0, 0.10, 5.1, 0.08, 0.2, w, ''); box(0, 0.97, 0.10, 5.1, 0.08, 0.14, w, ''); });
    if (style === 'coastal') { put(E + F - 4, zC + (zC > zH ? 7.8 : -7.8), 0.5, () => boat(pick([0x35586e, 0x7c2f26, 0x4a6a55]))); wear(E + F - 4, zC + (zC > zH ? 7.8 : -7.8), 1.3, 2.6, 0.5, 0.6, 1); put(E + F + 0.4, zC + (zC > zH ? 8.4 : -8.4), 0.2, () => pots(r)); }
    // the club: one waving you in, others at the gliders and the hangar
    put(E + 12.6, zGo, Math.atan2(-0.75, -0.66), () => person(0, 0, 0, 0, r, 'wave')); put(gl[0][0] - 2.2, gl[0][1] - 2.4, 0.6, () => person(0, 0, 0, 0, r, 'work')); put(gl[0][0] - 3.3, gl[0][1] - 1.1, 1.9, () => person(0, 0, 0, 0, r, 'hips'));
    if (club) { put(E + F - 3.4, zH - 1.8, FACE + 0.5, () => person(0, 0, 0, 0, r, 'stand')); if (HI) put(E + F - 4.2, zH - 1.0, 2.4, () => person(0, 0, 0, 0, r, 'hips')); } else if (!perch) put(E + (home ? 19 : 14.5), zH + 2, FACE - 0.4, () => person(0, 0, 0, 0, r, 'stand'));
    const solidN = n;                                       // everything after this is too small to throw a shadow
    // runway edge markers, threshold boards, low lamps along the path
    for (const q of [-1, 1]) { const step = HI ? 30 : 45; for (let z = -H + 15; z < H - 5; z += step) { const x = q * (E + 1.6); put(x, z, 0, () => { box(0, -0.05, 0, 0.75, 0.33, 0.26, st(0xd4d2c8), 'B', 0.35, 0.15); box(0, 0.12, 0, 0.62, 0.10, 0.21, st(0xb8421c), 'BT', 0.82, 0.70); }); }
      for (const e of [-1, 1]) for (let i = 0; i < 3; i++) put(q * (E + 1.8 + i * 1.5), e * H, 0, () => { box(0, -0.05, 0, 1.3, 0.5, 0.10, st(i & 1 ? 0xd4d2c8 : 0xb8341f), 'B'); }); for (const e of [-1, 1]) put(q * (E + 1.6), e * (H + 1.6), 0, () => { cyl(0, -0.1, 0, 0.06, 0.32, 6, GREY); ball(0, 0.27, 0, 0.09, 0.10, 0.09, 7, 4, st(e < 0 ? 0x4f8a63 : 0x9a3a2c, 0, { gl: 0.8 })); }); }
    if (home || club) for (let i = 0; i < 5; i++) put(E + (home ? 17.2 : Math.max(12.4, F - 6)), zH + (zC - zH) * i / 4, 0, () => { cyl(0, -0.1, 0, 0.04, 0.72, 6, DARK, 0); cyl(0, 0.60, 0, 0.10, 0.10, 8, st(0xd2cba8, 0, { gl: 0.5 }), 0); cyl(0, 0.70, 0, 0.14, 0.05, 8, DARK, 3, 0.05); });
    const total = n, geo = take(0, total), mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true; G.add(mesh);

    // --- ground wear and contact shade, draped
    n = 0; decals.sort((a, b) => !!a[6] - !!b[6]); const OG = st(snowy ? 0xa4abb3 : 0x8f8672, GRAVEL), OS = st(0x0b0d0a);
    for (const [x, z, rx, rz, yaw, a, soft] of decals) { const K = HI ? 20 : 12, cy = Math.cos(yaw), sy = Math.sin(yaw), Rr = soft ? [0, 0.45, 0.78, 1] : [0, 0.5, 0.78, 1], A = soft ? [a, a * 0.92, a * 0.35, 0] : [a, a, a * 0.55, 0], o = soft ? OS : OG, sc = snowy ? soft ? 0.6 : 0.65 : 1;
      const v = (i, j) => { const t = i / K * TAU, q = 0.72, cx = Math.cos(t), cz = Math.sin(t), u = Math.sign(cx) * Math.pow(Math.abs(cx), q) * Rr[j] * rx, w = Math.sign(cz) * Math.pow(Math.abs(cz), q) * Rr[j] * rz, X0 = x + u * cy + w * sy, Z0 = z + w * cy - u * sy; o.a = A[j] * sc; vert([X0, land(X0, Z0) + (soft ? 0.075 : 0.05), Z0], 0, 1, 0, X0 / 1.6, Z0 / 1.6, o); };
      for (let j = 0; j < 3; j++) for (let i = 0; i < K; i++) { v(i, j); v(i + 1, j + 1); v(i, j + 1); if (j) { v(i, j); v(i + 1, j); v(i + 1, j + 1); } } }
    const dm = new THREE.Mesh(take(0, n), matD); dm.receiveShadow = true; dm.renderOrder = -1; G.add(dm);

    // --- the name, on the board and over the hangar door
    { const Q = [], U = [], NN = [], quad = (x, y, z, yaw, off, w, h) => { const cy = Math.cos(yaw), sy = Math.sin(yaw), q = (a, b, u, v) => { const lx = off[0] + a * w / 2, lz = off[2]; Q.push(x + lx * cy + lz * sy, y + off[1] + b * h / 2, z + lz * cy - lx * sy); U.push(u, v); NN.push(sy, 0, cy); }; q(-1, -1, 0, 0); q(1, -1, 1, 0); q(1, 1, 1, 1); q(-1, -1, 0, 0); q(1, 1, 1, 1); q(-1, 1, 0, 1); };
      quad(nx, land(nx, nz), nz, ny, [0, 1.53, 0.145], 4.8, 0.6 * 1.15); if (gableName) quad(gableName[0], gableName[1], gableName[2], gableName[3], gableName[4], 8.3, 1.04);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3));
      const m = new THREE.Mesh(g, ATMO.patch(new THREE.MeshLambertMaterial({ map: letters(site.name || 'Airfield ' + (site.k + 1)), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }))); m.receiveShadow = true; G.add(m); }
    if (smoke && HI) { const Q = [], A = []; for (let i = 0; i < 14; i++) for (const k of [0, 1, 3, 0, 3, 2]) { Q.push(...smoke); A.push(i / 14, k); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(A, 2)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(smoke[0], smoke[1] + 3, smoke[2]), 14); smokeMat.uniforms.uW.value.set(wind.x / wl, wind.z / wl); G.add(new THREE.Mesh(g, smokeMat)); }

    // --- the wing runner: there only while the glider waits here, walks the wing off, then stands and watches
    n = 0; at(0, 0, 0, 0, () => person(0, 0, 0, 0, r, 'tip', 1)); const run = new THREE.Mesh(take(0, n), mat); run.castShadow = true; run.visible = false; G.add(run);
    let x0 = 0, z0 = 0;
    mesh.onBeforeRender = (R, S, cam) => {
      const d = Math.hypot(cam.position.x - G.parent.position.x, cam.position.z - G.parent.position.z); geo.setDrawRange(0, d > 900 ? far : total);
      const L = launch && launch.site.k === site.k && !cat ? launch : null; if (!L) { run.visible = false; return; }
      const gx = pos.x - G.parent.position.x, gz = pos.z - G.parent.position.z, lx = gx * c - gz * s, lz = gx * s + gz * c;
      if (L.phase === 'ready') { x0 = lx; z0 = lz; run.visible = true; run.rotation.y = 0; run.position.set(lx - 8.2, lie0(lx - 8.2, lz + 0.45) + (Math.abs(lx - 8.2) < E ? 0.26 : 0), lz + 0.45); }
      else { const m = Math.min(5.5, lz - z0); run.position.z = z0 + 0.45 + m; run.position.y = lie0(run.position.x, run.position.z) + 0.26 + (m < 5.5 ? 0.05 * Math.abs(Math.sin(m * 2.4)) : 0); run.rotation.y = 0; }
    };
    mesh.onAfterRender = () => geo.setDrawRange(0, solidN);   // the shadow pass comes first in a frame: it sees the bigger things only
    geo.setDrawRange(0, solidN);
    G.userData = { boxes, tris: total / 3, ms: performance.now() - t0 };
    return G;
  }
  return { build };
}

function respawn() {
  clearLaunch();
  if (launchK === null || !armLaunch()) {
  // launch with land ahead: scan the corridor for the first island/terrain
  let z0 = 0;
  for (let z = 0; z <= 1600; z += 40) {
    if (world.height(world.riverCenter(z + 200), z + 200) > 4) { z0 = z; break; }
  }
  pos.set(world.riverCenter(z0), assist ? 150 : 110, z0);
  vel.set(0, 0, 30);
  quat.identity();
  camPos.set(pos.x, pos.y + 3.4, pos.z - 11);
  }
  pitchRate = rollRate = 0;
  distance = 0; flightTime = 0; dead = false;
  score = 0; multiplier = 1; grBonus = 0; bonus = 0; decayTimer = 0; chain = 0; peakMult = 1;
  thermalEntryAlt = null; ringFlash = saveFlash = 0; deathMsg = '';
  panelShown = false;
  rolling = false; landed = false; landGrade = ''; landBonusPct = 0;
  if (school) startLesson(0);
  document.body.classList.remove('dead');
  if (window.__gliderBooted) portalHooks.gameplayStart();
  clearWreck();
  glider.visible = true;
  world.update(pos, 0);
}
// (initial respawn happens in the boot block at the bottom, after the wreck
// system exists — clearWreck() touches its state)

