// Plain script: paste inline next to highland.js.
//   const look = createHighlandLook(THREE, gen, noise, wind);
//   look.cellInfo(gcx, gcz, cell)   once per 3 m grid cell (cell = reused plain object)
//   look.faceColor(out, h, ny, nx, nz, cell, sparkle)   once per triangle
//   look.palette, look.water { color, opacity }, look.treeOK(info) helper
// ============================================================================
// GROUND — everything the land is painted with: detail textures built at boot,
// one GLSL surface function shared by the chunks, the mid and far rings and the
// landing strips (so their borders cannot differ), and the foliage atlas.
// Pattern coordinates are world.xz + ATMO uOrigin and every tile size divides
// 1920 m, so nothing jumps when the floating origin moves.
// ============================================================================
const GROUND = (() => {
  const HI = ATMO.high;
  const ROSETTE = 14, STONES = 15;                 // atlas cells for the tufts: grass from above, a few stones
  const rngOf = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // ---------- periodic noise: one gradient-noise tile, octaves by index doubling
  const NS = 256, noiseTile = (seed, cells) => {
    const r = rngOf(seed), g = [], T = new Float32Array(NS * NS);
    for (let i = 0; i < cells * cells; i++) { const a = r() * 6.2832; g.push(Math.cos(a), Math.sin(a)); }
    const f = t => t * t * t * (t * (t * 6 - 15) + 10);
    for (let y = 0; y < NS; y++) for (let x = 0; x < NS; x++) {
      const u = x * cells / NS, v = y * cells / NS, i = u | 0, j = v | 0, a = u - i, b = v - j, i1 = (i + 1) % cells, j1 = (j + 1) % cells;
      const d = (p, q, s, t) => { const k = (q * cells + p) * 2; return g[k] * s + g[k + 1] * t; };
      const s = f(a), t = f(b), n0 = d(i, j, a, b) * (1 - s) + d(i1, j, a - 1, b) * s, n1 = d(i, j1, a, b - 1) * (1 - s) + d(i1, j1, a - 1, b - 1) * s;
      T[y * NS + x] = (n0 * (1 - t) + n1 * t) * 1.5;
    }
    return T;
  };
  const N4 = noiseTile(11, 4), N5 = noiseTile(29, 5);
  // fbm on the 256-px tile; first octave has 4·2^s cells
  function fbm(T, x, y, s, oct, gain, ox) {
    let v = 0, a = 1;
    for (let o = 0; o < oct; o++, a *= gain) v += a * T[(((y << (s + o)) + ox * 71 + o * 53) & 255) * NS + (((x << (s + o)) + ox * 37 + o * 97) & 255)];
    return v;
  }
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // ---------- detail layers: rg = slope, b = height, a = lightness (mean 0.5) ----------
  const D = 256, LAYERS = 8;           // grass, moor, cliff, stones, sand, snow, canopy, slabs
  function buildDetail() {
    const out = new Uint8Array(D * D * 4 * LAYERS);
    const H = new Float32Array(D * D), L = new Float32Array(D * D);
    const each = fn => { for (let y = 0, k = 0; y < D; y++) for (let x = 0; x < D; x++, k++) fn(x, y, k); };
    // rounded or flat-topped lumps, max-blended (wraps)
    function domes(n, r0, r1, seed, flat, spiky) {
      const r = rngOf(seed);
      for (let q = 0; q < n; q++) {
        const cx = r() * D, cy = r() * D, R = r0 + (r1 - r0) * r() * r(), lum = 0.3 + 0.4 * r(), top = 0.45 + 0.55 * r(), sp = r() * 6.28, sq = 0.7 + 0.6 * r(), tx = (r() - 0.5) * 0.5, ty = (r() - 0.5) * 0.5;
        const m = Math.ceil(R * 1.3);
        for (let j = -m; j <= m; j++) for (let i = -m; i <= m; i++) {
          let d = Math.hypot(i * sq, j / sq) / R;
          if (d > 1.25) continue;
          if (spiky) d *= 1 + spiky * Math.sin(Math.atan2(j, i) * 7 + sp) * Math.sin(Math.atan2(j, i) * 3 - sp);
          if (d > 1) continue;
          const h = top * (flat ? Math.min(1, (1 - d) * 2.6) * (1 + tx * i / R + ty * j / R) : Math.sqrt(1 - d * d));
          const k = (((cy + j) | 0) & 255) * D + (((cx + i) | 0) & 255);
          if (h > H[k]) { H[k] = h; L[k] = lum * (0.55 + 0.6 * Math.min(1, h * 1.3)); }
        }
      }
    }
    // blades: short tapered strokes, max-blended
    function blades(n, len, seed, wind) {
      const r = rngOf(seed);
      for (let q = 0; q < n; q++) {
        let x = r() * D, y = r() * D; const a = wind + (r() - 0.5) * 3.6, l = len * (0.5 + r()), dx = Math.cos(a), dy = Math.sin(a), top = 0.35 + 0.65 * r(), lum = 0.32 + 0.36 * r();
        for (let t = 0; t < l; t++, x += dx, y += dy) {
          const k = ((y | 0) & 255) * D + ((x | 0) & 255), h = top * (0.25 + 0.75 * t / l);
          if (h > H[k]) { H[k] = h; L[k] = lum * (0.6 + 0.6 * t / l); }
        }
      }
    }
    // jointed sedimentary wall: uneven beds, each cut into blocks standing proud by different amounts
    function cliff() {
      const r = rngOf(41), beds = []; let y0 = 0;
      while (y0 < D) { let t = 10 + r() * r() * 66; if (D - y0 - t < 10) t = D - y0; const j = []; let x = r() * 20; while (x < D) { j.push(x); x += 16 + r() * r() * 90; } beds.push({ y0, y1: y0 + t, j, out: r(), lum: r(), s: r() < 0.4 ? 0.15 : 0.5 + 0.5 * r() }); y0 += t; }
      for (const b of beds) b.blk = b.j.map(() => ({ h: 0.25 + 0.5 * r() + 0.25 * b.out, l: 0.38 + 0.18 * r() + 0.10 * b.lum, tx: (r() - 0.5) * 0.35, ty: (r() - 0.35) * 0.4, c: r() }));
      each((x, y, k) => {
        const n = fbm(N4, x, y, 2, 4, 0.6, 3), ex = x + n * 5 + fbm(N5, x, y, 0, 2, 0.5, 7) * 7, ey = ((y + fbm(N5, x, y, 0, 3, 0.45, 4) * 5 + n * 2) % D + D) % D;
        let b = beds[0]; for (const q of beds) if (ey >= q.y0 && ey < q.y1) { b = q; break; }
        const X = ((ex % D) + D) % D, J = b.j; let i = J.length - 1; for (let q = 0; q < J.length; q++) if (X < J[q]) { i = q - 1; break; } if (i < 0) i = J.length - 1;
        const a = J[i], z = i + 1 < J.length ? J[i + 1] : J[0] + D, u = (X < a ? X + D : X) - a, w = z - a, dv = Math.min(ey - b.y0, b.y1 - ey), du = Math.min(u, w - u), B = b.blk[i];
        const seam = 1 - b.s * (1 - Math.min(1, dv / 3)), joint = B.c < 0.3 ? 1 : Math.min(1, du / 2.2), grain = fbm(N5, x, y, 3, 4, 0.7, 2);
        H[k] = clamp((B.h + B.tx * (u / w - 0.5) + B.ty * ((ey - b.y0) / (b.y1 - b.y0) - 0.5) * 0.8) * (0.45 + 0.55 * seam) * (0.6 + 0.4 * joint) + grain * 0.13, 0, 1);
        L[k] = B.l * (0.55 + 0.45 * seam) * (0.68 + 0.32 * joint) + grain * 0.15 + n * 0.10;
      });
    }
    // weathered outcrop seen from above: tilted facets with open cracks between
    function slabs() {
      const r = rngOf(43), n = 70, pts = []; for (let i = 0; i < n; i++) pts.push([r() * D, r() * D, 0.3 + 0.6 * r(), (r() - 0.5) * 0.02, (r() - 0.5) * 0.02, 0.4 + 0.2 * r()]);
      const wr = v => v - D * Math.round(v / D);
      each((x, y, k) => {
        const g = fbm(N5, x, y, 3, 4, 0.7, 5), wx = x + fbm(N4, x, y, 1, 3, 0.55, 8) * 11, wy = y + fbm(N4, x, y, 1, 3, 0.55, 2) * 11; let a = 1e9, b = 1e9, P = null, px = 0, py = 0;
        for (const p of pts) { const dx = wr(wx - p[0]), dy = wr(wy - p[1]), d = Math.abs(dx) * 0.7 + Math.abs(dy) * 0.7 + Math.max(Math.abs(dx), Math.abs(dy)) * 0.5; if (d < a) { b = a; a = d; P = p; px = dx; py = dy; } else if (d < b) b = d; }
        const c = Math.min(1, (b - a) / 5); H[k] = clamp((P[2] + P[3] * px + P[4] * py) * (0.35 + 0.65 * c) + g * 0.14, 0, 1); L[k] = P[5] * (0.6 + 0.4 * c) + g * 0.16;
      });
    }
    // weathered crag: big tilted facets, split again into smaller ones, cracks that open and close.
    // Taller than wide, because rock faces fail along steep joints
    function crag() {
      const r = rngOf(57), wr = v => v - D * Math.round(v / D);
      const set = (n, tilt) => Array.from({ length: n }, () => [r() * D, r() * D, r(), (r() - 0.5) * tilt, (r() - 0.62) * tilt, r()]);
      const A = set(22, 0.046), B = set(110, 0.085);
      const near = (P, x, y, sx, sy) => { let a = 1e9, b = 1e9, p = null, px = 0, py = 0; for (const q of P) { const dx = wr(x - q[0]), dy = wr(y - q[1]), d = Math.hypot(dx * sx + dy * 0.22, dy * sy); if (d < a) { b = a; a = d; p = q; px = dx; py = dy; } else if (d < b) b = d; } return [p, b - a, px, py]; };
      each((x, y, k) => {
        const w1 = fbm(N4, x, y, 1, 4, 0.55, 3), w2 = fbm(N5, x, y, 1, 4, 0.55, 8), g = fbm(N5, x, y, 3, 4, 0.72, 5), open_ = fbm(N4, x, y, 0, 2, 0.5, 2);
        const X = x + w1 * 15, Y = y + w2 * 15, [p, e1, ax, ay] = near(A, X, Y, 1.25, 0.72), [q, e2, bx, by] = near(B, X + p[5] * 90, Y + w1 * 8, 1.15, 0.8);
        const c1 = Math.min(1, e1 / (3.5 + 6 * Math.max(0, open_))), c2 = Math.min(1, e2 / 2.6), soft = 0.35 + 0.65 * clamp(0.6 + open_ * 1.5, 0, 1);
        const h = 0.30 + 0.34 * p[2] + p[3] * ax * 0.55 + p[4] * ay * 0.45 + (q[2] - 0.5) * 0.17 + q[3] * bx * 0.5 + q[4] * by * 0.5;
        H[k] = clamp(h * (0.68 + 0.32 * c1) * (1 - 0.10 * soft * (1 - c2)) + g * 0.12, 0, 1);
        L[k] = (0.42 + 0.10 * p[5] + 0.07 * q[5] + 0.12 * h) * (0.70 + 0.30 * c1) * (1 - 0.09 * soft * (1 - c2)) + g * 0.17 + w1 * 0.12;
      });
    }
    const make = [
      () => { each((x, y, k) => { H[k] = 0.1; L[k] = 0.24; }); blades(9000, 13, 3, 0.6); each((x, y, k) => { const c = fbm(N4, x, y, 2, 4, 0.7, 1); H[k] = H[k] * 0.72 + 0.18 + c * 0.26; L[k] += c * 0.12; }); return 1.3; },
      () => { each((x, y, k) => { H[k] = 0; L[k] = 0.16; }); domes(420, 9, 24, 5, false, 0.16); blades(5200, 8, 8, 0.2); each((x, y, k) => { const c = fbm(N5, x, y, 3, 3, 0.7, 2); H[k] = H[k] * 0.8 + 0.1 + c * 0.24; L[k] += c * 0.26; }); return 1.7; },
      () => { crag(); return 2.4; },
      () => { each((x, y, k) => { H[k] = 0.05; L[k] = 0.18; }); domes(900, 5, 19, 7, true, 0.12); domes(2600, 2, 5, 17, true, 0); each((x, y, k) => { H[k] = H[k] * 0.9; L[k] += fbm(N4, x, y, 4, 2, 0.6, 6) * 0.14; }); return 2.0; },
      () => { each((x, y, k) => { const w = fbm(N4, x, y, 0, 3, 0.5, 7), rip = Math.sin((y / D * 14 + w * 1.7 + x / D * 2) * 6.2832); H[k] = 0.5 + rip * 0.16 * (0.6 + w) + fbm(N5, x, y, 4, 2, 0.6, 3) * 0.16; L[k] = 0.5 + rip * 0.035 + fbm(N4, x, y, 5, 1, 0.5, 2) * 0.16 + w * 0.09; }); return 1.4; },
      // snow: long low sastrugi, steep on the windward side, over a faint ripple
      () => { each((x, y, k) => { const w = fbm(N4, x, y, 0, 3, 0.5, 6), a = fbm(N5, x >> 1, y + (w * 14 | 0), 2, 3, 0.55, 1), t = ((y / D * 9 + w * 1.5 + fbm(N5, x, y, 0, 2, 0.5, 9) * 1.6) % 1 + 1) % 1, saw = t < 0.78 ? t / 0.78 : (1 - t) / 0.22, amp = clamp(0.5 + 1.6 * fbm(N4, x, y, 1, 2, 0.5, 4), 0, 1);
        H[k] = 0.4 + a * 0.30 + saw * 0.22 * amp; L[k] = 0.5 + a * 0.10 + (saw - 0.5) * 0.10 * amp; }); return 2.4; },
      () => { each((x, y, k) => { H[k] = 0; L[k] = 0.1; }); domes(700, 7, 15, 13, false, 0.22); each((x, y, k) => { const c = fbm(N5, x, y, 3, 3, 0.7, 3); H[k] = H[k] + c * 0.18; L[k] += c * 0.2; }); return 3.6; },
      () => { slabs(); return 2.2; },
    ];
    make.forEach((fn, l) => {
      const str = fn(); let mean = 0; for (let k = 0; k < D * D; k++) mean += L[k]; mean /= D * D;
      const o = l * D * D * 4;
      for (let y = 0, k = 0; y < D; y++) for (let x = 0; x < D; x++, k++) {
        const gx = H[y * D + ((x + 1) & 255)] - H[y * D + ((x - 1) & 255)], gy = H[((y + 1) & 255) * D + x] - H[((y - 1) & 255) * D + x];
        out[o + k * 4] = clamp(127.5 + gx * str * 127, 0, 255); out[o + k * 4 + 1] = clamp(127.5 + gy * str * 127, 0, 255);
        out[o + k * 4 + 2] = clamp(H[k] * 255, 0, 255); out[o + k * 4 + 3] = clamp((L[k] - mean + 0.5) * 255, 0, 255);
      }
    });
    const t = new THREE.DataArrayTexture(out, D, D, LAYERS);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true; t.anisotropy = 1; t.needsUpdate = true;
    return t;
  }
  // broad colour / patch noise: four independent fields, 1920 m tile (r,g ~480 m, b ~120 m, a ~60 m base)
  function buildMacro() {
    const M = 512, o = new Uint8Array(M * M * 4);
    for (let y = 0, k = 0; y < M; y++) for (let x = 0; x < M; x++, k += 4) {
      // sample the 256 tile at half steps for the lowest octave, integer steps after
      const lo = (T, ox) => { const X = x + ox * 91 & 511, Y = y + ox * 57 & 511, i = X >> 1, j = Y >> 1, a = (X & 1) * 0.5, b = (Y & 1) * 0.5, i1 = i + 1 & 255, j1 = j + 1 & 255;
        return (T[j * NS + i] * (1 - a) + T[j * NS + i1] * a) * (1 - b) + (T[j1 * NS + i] * (1 - a) + T[j1 * NS + i1] * a) * b; };
      const s = (T, m, ox) => T[((y * m >> 1) + ox * 71 & 255) * NS + ((x * m >> 1) + ox * 37 & 255)];
      const r = lo(N4, 1) + 0.5 * s(N5, 2, 3) + 0.27 * s(N4, 4, 4) + 0.15 * s(N5, 8, 5) + 0.09 * s(N4, 16, 6);
      const g = lo(N5, 2) + 0.5 * s(N4, 2, 7) + 0.27 * s(N5, 4, 8) + 0.15 * s(N4, 8, 9) + 0.09 * s(N5, 16, 1);
      const b = s(N4, 4, 2) + 0.5 * s(N5, 8, 7) + 0.27 * s(N4, 16, 3) + 0.2 * s(N5, 32, 4);
      const a = s(N5, 8, 5) + 0.6 * s(N4, 16, 1) + 0.4 * s(N5, 32, 6);
      o[k] = clamp(127.5 + r * 118, 0, 255); o[k + 1] = clamp(127.5 + g * 118, 0, 255); o[k + 2] = clamp(127.5 + b * 112, 0, 255); o[k + 3] = clamp(127.5 + a * 112, 0, 255);
    }
    const t = new THREE.DataTexture(o, M, M); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 1; t.needsUpdate = true;
    return t;
  }
  const tDet = { value: buildDetail() }, tMacro = { value: buildMacro() };
  // the shader's m1 noise, read on the CPU: hedges are planted exactly where the paint puts a boundary
  function macro1(x, z, out) {
    const d = tMacro.value.image.data, M = 512, u = (5 * x + 2 * z) / 1920 * M - 0.5, v = (-2 * x + 5 * z) / 1920 * M - 0.5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
    const o = (p, q) => (((q % M) + M) % M * M + ((p % M) + M) % M) * 4, A = o(i, j), B = o(i + 1, j), C = o(i, j + 1), E = o(i + 1, j + 1);
    for (let k = 0; k < 4; k++) out[k] = ((d[A + k] * (1 - a) + d[B + k] * a) * (1 - b) + (d[C + k] * (1 - a) + d[E + k] * a) * b) / 255 - 0.5;
    return out;
  }

  // ---------- the surface function ----------
  const c3 = new THREE.Color(), v3 = h => { c3.set(h); return `vec3(${c3.r.toFixed(4)},${c3.g.toFixed(4)},${c3.b.toFixed(4)})`; };
  const PAL = {
    alpine:   { G1: 0x5a6f3c, G2: 0x767c4b, G3: 0x3f5334, DRY: 0x9c8d5b, R1: 0x8d8a86, R2: 0x5c5c5e, R3: 0x988f84, SCR: 0x918d86, SAND: 0xb3a888, STONE: 0x8f8a80, FLOOR: 0x40392a, CAN: 0x2b3d28, BED: 0x9c9474, BEDD: 0x26383a },
    coastal:  { G1: 0x5e7540, G2: 0x7f8450, G3: 0x445a36, DRY: 0xa39460, R1: 0xaaa294, R2: 0x6c675f, R3: 0x9a8a70, SCR: 0x9c9586, SAND: 0xd9caa2, STONE: 0xb2ac9e, FLOOR: 0x443d2c, CAN: 0x2e412b, BED: 0xd4c79f, BEDD: 0x31505a },
    highland: { G1: 0x5c723e, G2: 0x787d4a, G3: 0x415435, DRY: 0x9d8e5b, R1: 0x86837f, R2: 0x565559, R3: 0x91887c, SCR: 0x8a8781, SAND: 0xd8caa4, STONE: 0x928c82, FLOOR: 0x413a2a, CAN: 0x2c3e2a, BED: 0xb3a27a, BEDD: 0x2b3a38 },
  };
  const surfGLSL = map => {
    const P = PAL[map], def = Object.keys(P).map(k => `const vec3 C_${k} = ${v3(P[k])};`).join('\n');
    return `
  ${def}
  uniform mediump sampler2DArray tDet; varying vec4 vM0; uniform sampler2D tMacro; uniform vec3 uWind;
  vec3 gAlb, gN; float gAO, gGloss, gVeg, gFar;
  // explicit level of detail: one log2 per pixel serves every sample, and it is legal inside branches
  float gL;
  vec4 dt(float l, vec2 uv, float perTile) { return textureLod(tDet, vec3(uv, l), gL + perTile); }
  float gh(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
  // noise without a visible tile: two shifted copies, swapped region by region along a slow field
  vec4 mac(vec2 uv, float idx) {
    #ifndef HIQ
    if (gFar > 0.5) return texture2D(tMacro, uv);                 // phones: the second copy only where a tile could be seen
    #endif
    float k = idx * 9.0 + 20.0, i = floor(k), f = k - i; vec2 dx = dFdx(uv), dy = dFdy(uv);
    vec4 a = texture2DGradEXT(tMacro, uv + sin(vec2(3.1, 7.3) * i), dx, dy), b = texture2DGradEXT(tMacro, uv + sin(vec2(3.1, 7.3) * (i + 1.0)), dx, dy);
    return mix(a, b, smoothstep(0.2, 0.8, f - 0.15 * (a.r + a.g - b.r - b.g)));
  }
  // height-aware blend: the taller texture wins inside the transition band
  float hb(float w, float h1, float h2) { return smoothstep(0.32, 0.68, w + (h1 - h2) * 0.55 * (1.0 - abs(2.0 * w - 1.0))); }
  // P: pattern xz + height, N: ground normal, A: rock field wet moor, B: sky-openness forest pad shore(0 sand .5 shingle 1 rock), C.z: marine
  void ground(vec3 P, vec3 N, float dist, vec4 A, vec4 B, float marine, float fu) {
    vec3 px = dFdx(P), py = dFdy(P);
    float lx = dot(px, px), ly = dot(py, py), fp = sqrt(max(lx, ly));                 // ground size of a pixel
    gL = 0.5 * log2(max(lx, ly) + 1e-12) + 8.0 - min(0.25 * abs(log2((lx + 1e-9) / (ly + 1e-9))), 0.9);     // texels of a 1 m tile; a little sharper at grazing angles
    float near = 1.0 - smoothstep(110.0, 230.0, dist);
    vec4 m0 = vM0 - 0.5;
    vec4 m1 = texture2D(tMacro, mat2(5.0, -2.0, 2.0, 5.0) * P.xz / 1920.0) - 0.5;
    gFar = step(520.0, dist);
    float ui = vM0.r + vM0.g + 0.7 * m1.g;
    vec4 m2 = mac(mat2(-16.0, 37.0, -37.0, -16.0) * P.xz / 1920.0, ui) - 0.5;                   // 48 m tile: tussocks and trickles
    float slope = 1.0 - N.y, y = P.y;
    B.z = smoothstep(0.25, 0.75, B.z + 0.5 * (m1.a + m2.a) * (1.0 - B.z));             // ragged edge to the mown ground
    gN = N; gGloss = 0.0; gVeg = 1.0; gAO = B.x;
    float rn = 0.10 * m1.a + 0.10 * m2.b + 0.06 * m2.a + 0.05 * m1.r;

    // on anything steep: coordinates in the wall (along the steeper horizontal axis, and up)
    bool zx = abs(N.x) > abs(N.z);
    vec2 q = zx ? P.zy : P.xy;
    // streaks running down the fall line: water stains on rock, avalanche runnels in snow
    #ifdef HIQ
    float streak = texture2DGradEXT(tMacro, vec2(q.x * 15.0 / 1920.0 + 0.02 * m1.g, y * 0.0028 + 0.13 * m1.r), vec2((zx ? px.z : px.x) / 128.0, px.y * 0.0028), vec2((zx ? py.z : py.x) / 128.0, py.y * 0.0028)).b - 0.5;   // own gradients: q changes axis at a corner
    #else
    float streak = m1.b;
    #endif

    // ---- settle first what lies where, then paint
    float cover = 0.0;
    #ifdef COAST
    float rockW = smoothstep(0.26, 0.42, slope + rn);
    float scree = smoothstep(0.17, 0.30, slope + rn) * 0.55;
    #else
    float high = smoothstep(SNOW0 - 45.0, SNOW0 - 5.0, y + 40.0 * m1.r + 24.0 * m0.b);
    float rockW = smoothstep(0.30, 0.44, slope + rn + 0.13 * high + 0.16 * (B.x - 0.84));
    rockW = max(rockW, smoothstep(0.35, 0.65, A.x + 1.6 * rn + (slope - 0.12) * 0.8));
    float scree = max(smoothstep(0.21, 0.32, slope + rn) * smoothstep(20.0, 50.0, y), high * 0.85 * smoothstep(-0.30, 0.05, m1.b + 0.6 * m2.g + 0.5 * high));
    scree = max(scree, smoothstep(0.2, 0.6, A.x + rn) * 0.7);
    if (y > SNOW0 - 50.0) {
      // snow lies in hollows and on the flatter ground; crests, ribs and runnel walls blow or slide clear
      float up = y - SNOW0 - 26.0 * m0.r - 24.0 * m1.r - 16.0 * m2.r;
      cover = smoothstep(-20.0, 16.0, up) * smoothstep(0.46, 0.24, slope + 0.8 * rn + 0.55 * (B.x - 0.91) + streak * smoothstep(0.12, 0.30, slope) * (0.08 + 0.62 * smoothstep(-0.10, 0.28, m1.a + 0.8 * m0.b + 0.4 * m1.r)) - 0.07 * smoothstep(0.0, 60.0, up));
      cover -= 0.42 * smoothstep(0.10, 0.36, m1.b + 0.7 * m2.b + 0.35 * m2.a) * smoothstep(80.0, 0.0, up);
    }
    #endif
    rockW *= 1.0 - B.z; scree *= 1.0 - B.z;
    float wood = B.y * smoothstep(-0.18, 0.30, B.y - 0.62 + 1.5 * m1.a + 0.9 * m1.b + 0.8 * m2.a), can = smoothstep(CAN0, CAN1, dist);
    float top = mix(0.95, 2.3, marine) + 1.5 * m2.r + 0.8 * m1.a - 1.0 * B.w * marine;
    float shingle = smoothstep(0.25, 0.6, B.w + 0.7 * m2.b + 0.5 * m1.a);                 // in bars and drifts

    // Two rotated detail scales for whatever lies flat. The broad one (8 m tile) serves every loose
    // material with ONE sample: they exclude each other, so the layer is simply chosen per pixel.
    const mat2 RA = mat2(480.0, -360.0, 360.0, 480.0) / 1920.0, RB = mat2(-144.0, 192.0, -192.0, -144.0) / 1920.0;   // 3.2 m, 8 m
    const float LA = -1.678, LB = -3.0;                           // log2(1 / tile size)
    float shore = step(y, top + 0.3), lay = shore > 0.5 ? (shingle > 0.5 ? 3.0 : 4.0) : cover > 0.5 ? 5.0 : can * wood > 0.4 ? 6.0 : scree > 0.4 ? 3.0 : 1.0;
    bool cano = lay == 6.0;
    #ifdef LOOSE
    vec4 e = dt(lay, (RB * P.xz + 0.34 * m1.ba + 0.10 * m2.gb) * (cano ? 0.2 : 1.0), cano ? LB - 2.32 : LB);
    #else
    vec4 e = vec4(0.5, 0.5, 0.42, 0.5);
    #endif
    vec2 eg = (e.rg - 0.5) * RB * 10.0;
    float isMoor = lay == 1.0 ? 1.0 : 0.0;

    // ---- vegetation colour: broad drifts, then patches with real edges
    float lush = clamp(0.5 + 1.2 * m0.r + 0.8 * m1.g - 0.012 * max(y - 18.0, 0.0) + 0.5 * (0.5 - B.x), 0.0, 1.0);
    vec3 veg = mix(C_G2, C_G1, smoothstep(0.15, 0.85, lush));
    veg = mix(veg, C_G3, 0.8 * smoothstep(0.06, 0.36, m1.b + 0.5 * m0.g + 0.45 * m2.r));
    veg = mix(veg, C_DRY, 0.62 * smoothstep(0.02, 0.36, m0.b + 0.5 * m1.r + 0.40 * m2.b - 0.4 * (lush - 0.5)));
    float tus = smoothstep(-0.10, 0.26, m2.a + 0.5 * m2.g + 0.35 * m1.b - 0.02) * (1.0 - 0.55 * smoothstep(300.0, 1100.0, dist));  // coarse tussocks in the shorter turf
    float vl = (1.0 + 0.16 * m1.a) * mix(1.08, 0.80, tus), vMoor = 0.0, hedge = 0.0;
    veg = mix(veg, veg * vec3(1.10, 0.98, 0.78), tus * 0.6);
    // bracken, in clumps with an edge
    float br = smoothstep(0.13, 0.28, m0.g + 0.55 * m1.r + 0.45 * m2.b + 0.2 * m2.a) * (1.0 - smoothstep(55.0, 100.0, y)) * smoothstep(3.0, 9.0, y);
    veg = mix(veg, mix(${v3(0x6b5236)}, ${v3(0x4f6034)}, smoothstep(-0.1, 0.2, m1.g)), br * 0.55 * (1.0 - A.y));
    #ifdef HIGHLAND
    if (A.w > 0.02) {                                             // moor: tawny grass, bracken low, heather higher
      vec3 mo = mix(${v3(0x7d7654)}, ${v3(0x5f6644)}, smoothstep(-0.30, 0.30, m1.g + 0.5 * m2.r));
      mo = mix(mo, mo * vec3(0.72, 0.74, 0.70), tus * 0.7);
      float he = smoothstep(0.03, 0.16, m0.b + 0.55 * m1.b + 0.45 * m2.r) * smoothstep(20.0, 52.0, y);
      mo = mix(mo, ${v3(0x74543a)}, 0.8 * br);
      vec3 hc = mix(${v3(0x54483f)}, ${v3(0x6c5a62)}, smoothstep(-0.2, 0.4, m2.g + m1.a));
    #ifdef HIQ
      // muirburn: strips burnt in rotation, bare and dark or greening over
      vec2 mb = vec2(P.x * 32.0 + 260.0 * m1.g, P.z * 14.0 + 200.0 * m1.r) / 1920.0; float bi = gh(mod(floor(mb.x), 32.0) * 13.0 + mod(floor(mb.y), 14.0) * 5.3);
      vec2 bf = abs(fract(mb) - 0.5); float be = smoothstep(0.42, 0.38, bf.x + 0.10 * m2.r) * smoothstep(0.46, 0.44, bf.y + 0.04 * m2.r);
      hc = mix(hc, bi > 0.88 ? ${v3(0x3d3830)} : ${v3(0x68704a)}, be * step(0.70, bi) * 0.8);
      #endif
      mo = mix(mo, hc, 0.9 * he * (1.0 - 0.6 * br));
      veg = mix(veg, mo, A.w); vMoor = A.w;
    }
    if (A.y > 0.2) {                                              // fields: strips off the river, 1920 m periodic along the glen
      float wu = fu + 7.0 * m1.g + 1.5 * m1.a, iu = floor(wu / 52.0), n = floor(15.0 + 12.0 * gh(iu + 77.0)), len = 1920.0 / n;
      float fv = (P.z + 6.0 * m1.r + 1.2 * m1.b) / len + gh(iu + 5.0) * 2.0, iv = mod(floor(fv), n), id = gh(iu * 17.0 + iv * 3.7 + 11.0), id2 = fract(id * 57.3);
      float eu = fract(wu / 52.0) * 52.0, ev = fract(fv) * len, ed = min(min(eu, 52.0 - eu), min(ev, len - ev));
      vec3 crop = mix(C_G1, C_G2, id2) * 1.12;                    // grazing, more or less grazed off
      float rows = 0.0;
      if (id > 0.88) { crop = ${v3(0xa08e5e)}; rows = 0.10; }                                  // barley
      else if (id > 0.76) { crop = ${v3(0x8f9060)}; rows = 0.16; }                             // cut hay, drying in swathes
      else if (id > 0.69) { crop = ${v3(0x5f4e3c)}; rows = 0.22; }                             // plough
      else if (id > 0.42) crop = ${v3(0x5a7742)};                                              // reseeded ley
      float rp = id > 0.76 ? 5.0 : 2.5, along = (id2 > 0.5 ? fu : P.z) + 0.5 * m1.a;
      crop *= 1.0 + rows * sin(along * 6.2832 / rp) * (1.0 - smoothstep(0.25, 0.6, fp / rp));
      crop *= (1.0 + 0.16 * m1.a + 0.20 * m2.g) * (1.0 - 0.22 * smoothstep(7.0, 2.0, ed));     // rank margins
      float k = smoothstep(0.3, 0.55, A.y); veg = mix(veg, crop, k);
      hedge = k * smoothstep(1.7 + fp, 0.9, ed + 1.3 * m2.a - 0.4) * smoothstep(-0.42, -0.2, m1.b + 0.4 * m2.g) * (id2 > 0.2 ? 1.0 : 0.35) * 1.9 / (1.9 + fp);
      veg = mix(veg, ${v3(0x3a462a)}, hedge * mix(0.45, 0.85, smoothstep(350.0, 700.0, dist)));      // the plants themselves stand here near by vl = mix(vl, 1.0, k * 0.7);
    }
    if (A.z > 0.03) veg = mix(veg, mix(${v3(0x7a7e4c)}, ${v3(0x57673c)}, 0.5 + m2.r + m1.a), min(A.z * 1.4, 1.0) * 0.9);   // marsh sedge
    #endif
    // sheep tracks and trickles: contour lines of the noise make paths that wander and never cross themselves
    float open_ = (1.0 - A.y) * (1.0 - B.z) * smoothstep(2.5, 6.0, y);
    #ifdef HIQ
    float tr = smoothstep(1.0, 0.3, abs(m1.r + 0.05 * m2.g - 0.06) / (0.0048 * (0.8 + fp))) / (1.0 + 0.9 * fp);
    float ri = smoothstep(1.0, 0.2, abs(m1.g - 0.04 + 0.04 * m2.r) / (0.009 * (0.9 + fp))) / (1.0 + 0.5 * fp);
    veg = mix(veg, C_DRY * 0.85, 0.30 * tr * open_ * smoothstep(-0.05, 0.15, m2.a)); veg = mix(veg, C_G3 * 0.85, 0.22 * ri * open_ * smoothstep(-0.05, 0.2, m2.b));
    #endif
    // facing the wind = drier, golden grass: this is where the ridge lift is
    float up2 = max(0.0, -dot(uWind.xz, N.xz));
    float warm = clamp((up2 - 1.7) * 0.13, 0.0, 0.62) * step(1.2, y);
    veg = mix(veg, C_DRY * (1.05 + 0.3 * m2.g - 0.12 * tus), warm);
    // under and between the trees: needle litter and shade (far off the canopy itself, below)
    veg = mix(veg, mix(C_FLOOR, C_G3 * 0.8, smoothstep(-0.15, 0.30, m2.g + 0.6 * m1.a)), 0.72 * smoothstep(0.1, 0.9, wood + 0.5 * m2.r) * (1.0 - can));
    #ifdef HIGHLAND
    veg = mix(veg, C_G1 * 1.18, 0.75 * B.z);                      // mown surround of an airfield
    #endif

    // ---- turf texture
    #ifdef CLOSE
    vec4 d = dt(vMoor > 0.6 ? 1.0 : 0.0, RA * P.xz + 0.30 * m2.rb, LA);
    #else
    vec4 d = vec4(0.5, 0.5, 0.45, 0.5);
    #endif
    float gH = mix(0.45, mix(d.b, e.b, 0.45 * isMoor), near), rl = 0.0;
    vl *= mix(1.0, 0.35 + 1.3 * d.a, near) * mix(1.0, 0.55 + 0.9 * e.a, isMoor * (0.6 + 0.4 * vMoor) * (1.0 - 0.85 * smoothstep(130.0, 380.0, dist)));
    gN -= vec3((d.rg - 0.5) * RA * 4.0 * near * 0.8 + eg * isMoor * (0.45 + 0.4 * vMoor) * (1.0 - 0.8 * B.z) * (1.0 - smoothstep(130.0, 380.0, dist)), 0.0).xzy;
    gAlb = veg * vl; gAO *= mix(1.0, 0.72 + 0.6 * gH, near * 0.6);
    if (cano) {
      float w = smoothstep(0.1, 0.55, can * wood + (e.b - 0.4) * 0.5);
      #ifdef LOOSE
      vec3 cc = C_CAN * (0.55 + 1.15 * e.a + 0.3 * m1.r);
      #else
      vec3 cc = C_CAN * max(0.45, 1.55 + 2.2 * m2.a + 1.5 * m2.g + 0.8 * m1.a);     // no close texture out here: crowns and gaps from the noise
      #endif
      gAlb = mix(gAlb, mix(cc, cc.ggg * vec3(1.05, 1.0, 0.62), 0.35), w); gN = mix(gN, N - vec3(e.r - 0.5, 0.0, e.g - 0.5) * 1.3, w); gAO *= mix(1.0, 0.8, w);
    }

    // ---- loose stone
    float nearR = 1.0 - smoothstep(500.0, 1100.0, dist);
    if (scree > 0.02) {
      vec4 s = lay == 3.0 ? e : vec4(0.5, 0.5, 0.35, 0.5);
      float w = hb(scree, s.b, gH);
      gAlb = mix(gAlb, mix(C_SCR, C_R3, 0.5 + m1.g) * mix(0.45 + 1.1 * s.a, 1.0, 0.7 * smoothstep(200.0, 600.0, dist)) * (1.0 + 0.3 * m2.r) * (1.0 + 0.35 * streak), w);
      gN = mix(gN, N - (lay == 3.0 ? vec3(eg.x, 0.0, eg.y) : vec3(0.0)) * nearR, w); gH = mix(gH, s.b, w); gVeg *= 1.0 - w;
    }
    // ---- bare rock: jointed beds on the walls, broken slabs where it flattens
    if (rockW > 0.02) {
      float flatR = smoothstep(0.70, 0.80, N.y + 0.2 * m2.r);
      vec2 ru = flatR > 0.5 ? P.xz * 240.0 / 1920.0 : q * vec2(75.0 / 1920.0, 1.0 / 23.0) + 0.02 * m1.ra;
      vec4 r = dt(flatR > 0.5 ? 7.0 : 2.0, ru, flatR > 0.5 ? -3.0 : -4.6);
      vec2 s = r.rg - 0.5; float ledge = flatR > 0.5 ? 0.0 : smoothstep(0.05, 0.20, -s.y);
      #if defined(HIQ) && defined(CLOSE)
      { vec4 f = dt(flatR > 0.5 ? 7.0 : 2.0, ru * 3.7 + 0.37, flatR > 0.5 ? -1.1 : -2.7); float k = near * 0.55; r.a += (f.a - 0.5) * k; r.b += (f.b - 0.5) * 0.4 * k; s += (f.rg - 0.5) * k; }
      #endif
      vec3 rn3 = flatR > 0.5 ? vec3(s.x, 0.0, s.y) : zx ? vec3(0.0, s.y, s.x) : vec3(s.x, s.y, 0.0);
      // beds: read the noise along the wall 60 m at a time, a few metres up at a time, so bands are lenses that pinch out, not rings round the hill
      float bed = y + 6.0 * m1.r + 10.0 * m0.g;
    #ifdef HIQ
      vec4 sb = textureLod(tMacro, vec2(q.x / 1920.0 * 2.0 + 0.05 * m2.r, bed * 0.0062), clamp(gL - 7.0, 0.0, 5.0)) - 0.5;
      #else
      vec4 sb = vec4(0.0, 0.0, 0.22 * m1.r * sin(bed * 0.37 + 9.0 * m1.g), 0.0);
      #endif
      // relief the 3 m grid cannot hold: ribs and gullies some 20 m apart, their floors in shade
      float gx0 = q.x * 17.0 / 1920.0 + 0.030 * m1.g + 0.012 * m2.r, gy0 = y * 0.0058 + 0.10 * m1.r + 0.02 * m2.g, gl = clamp(gL - 6.2, 0.0, 6.0);
      vec4 ga = textureLod(tMacro, vec2(gx0, gy0), gl), gb = textureLod(tMacro, vec2(gx0 + 3.0 * 17.0 / 1920.0, gy0), gl);
      float rib = ga.r + 0.45 * ga.b - 0.72, dr = clamp((gb.r - ga.r) * 1.0 + (gb.b - ga.b) * 0.55, -0.35, 0.35) * (1.0 - flatR);
      rn3 += (zx ? vec3(0.0, 0.0, dr) : vec3(dr, 0.0, 0.0)) * (0.9 + 1.4 * smoothstep(-0.2, 0.3, m1.b + 0.5 * m0.g));
      float gully = smoothstep(0.08, -0.22, rib) * (1.0 - flatR), course = smoothstep(-0.02, 0.05, sb.g + 0.35 * sb.a) * (1.0 - flatR);
      vec3 rc = mix(C_R2, C_R1, smoothstep(-0.32, 0.30, 0.8 * sb.b + 0.5 * m1.b + 0.4 * m2.g));
      rc = mix(rc, C_R3, 0.6 * smoothstep(0.0, 0.3, sb.a + 0.4 * m1.g));
      rc *= (0.35 + 1.3 * r.a) * (1.0 + 0.35 * m1.a + 0.25 * m2.b) * (1.0 - 0.30 * gully) * (0.88 + 0.24 * course);
    #ifdef HIQ
      rc *= 1.0 - 0.36 * smoothstep(0.02, 0.30, streak) * (1.0 - flatR);                        // seepage stains
      rc = mix(rc, C_R1 * 1.12, 0.28 * smoothstep(-0.10, -0.30, streak) * (1.0 - flatR));          // and pale washed runs
      #endif
      #ifdef COAST
      rc = mix(rc, ${v3(0x9a7a3c)} * (0.6 + 0.8 * r.a), 0.40 * smoothstep(0.10, 0.28, m2.g + 0.4 * m1.b) * smoothstep(9.0, 3.5, y));     // orange sea lichen
      float turf = 1.0;
      #else
      rc = mix(rc, ${v3(0x6b6d4c)} * (0.6 + 0.8 * r.a), 0.45 * smoothstep(0.05, 0.35, m2.g + 0.6 * m1.a) * (1.0 - smoothstep(90.0, 170.0, y)));   // lichen and moss
      float turf = 1.0 - smoothstep(SNOW0 - 30.0, SNOW0, y);
      #endif
      ledge *= turf * smoothstep(3.0, 6.0, y) * smoothstep(0.02, 0.26, m2.a + 0.8 * m1.a + 0.6 * m2.r);
      rc = mix(rc, mix(C_G3, C_G2, 0.5 + m2.g) * (0.7 + 0.6 * d.a), ledge * 0.85);
      // splash zone: green weed, then black and wet
      float sp = mix(0.5, 1.7, marine), wy = y / sp + 1.6 * m2.r + 0.8 * streak;
      rc = mix(rc, ${v3(0x4b5136)} * (0.5 + r.a), 0.75 * smoothstep(3.6, 2.0, wy)); rc = mix(rc, ${v3(0x24251f)} * (0.6 + 0.8 * r.a), 0.88 * smoothstep(1.9, 0.9, wy));
      float w = hb(rockW, r.b, gH); rl = w; gGloss = 0.7 * w * smoothstep(1.7, 0.6, wy);
      gAlb = mix(gAlb, rc, w); gN = mix(gN, N - rn3 * 1.25 * (0.35 + 0.65 * nearR), w); gVeg *= 1.0 - w * (1.0 - ledge);
      gAO *= mix(1.0, 0.45 + 0.9 * r.b, w); gH = mix(gH, r.b, w);
    }

    // ---- snow, with ribs and steps poking through where it thins
    #ifndef COAST
    if (cover > 0.0) {
      float w = smoothstep(0.26, 0.70, cover + (0.5 - gH) * 0.75 * (1.0 - cover * 0.6)); w = mix(w * w, w, 0.45);
      vec4 s = lay == 5.0 ? e : vec4(0.5);
      vec3 sc = mix(vec3(0.55, 0.64, 0.76), vec3(0.78, 0.80, 0.82), smoothstep(0.46, 0.94, B.x + 0.14 * m1.b));       // old blue snow in the hollows, bright on the crests
      sc *= (0.70 + 0.60 * s.a) * (1.0 + 0.05 * m1.a + 0.03 * m2.g - 0.22 * streak * smoothstep(0.10, 0.25, slope));
      sc = mix(sc, sc * vec3(0.86, 0.82, 0.76), 0.35 * smoothstep(0.12, 0.40, 0.6 * m2.b + 0.6 * m1.a));                             // wind-blown grit
      vec3 rt = zx ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
      vec3 sn = normalize(vSN) - vec3(eg.x, 0.0, eg.y) * (lay == 5.0 ? 1.0 : 0.0) - vec3(m2.r, 0.0, m2.g) * 0.035 - rt * streak * 0.5 * smoothstep(0.08, 0.25, slope);
      gAlb = mix(gAlb, sc, w); gN = mix(gN, sn, w); gVeg *= 1.0 - w; gAO = mix(gAO, B.x, w); gGloss *= 1.0 - w;
    }
    #endif

    // ---- the water's edge
    if (y < 4.2) {
      float w = smoothstep(top + 0.35, top - 0.35, y + (gH - 0.5) * 0.5) * (1.0 - B.z) * (1.0 - 0.85 * A.z) * (1.0 - rl * step(0.0, y) * 0.9);
      if (w > 0.0) {
        float st = 0.75 * smoothstep(0.15, 0.85, shingle);
        vec3 c = mix(C_SAND * (0.7 + 0.6 * e.a), C_STONE * (0.4 + 1.2 * e.a), st);
        c = mix(c, C_R2 * (0.5 + e.a), smoothstep(0.8, 1.0, B.w) * 0.8);
        // strand line of dried weed, then the wet swash, darker and shiny
        float weed = smoothstep(0.22, 0.05, abs(y - mix(0.55, 1.25, marine) - 0.5 * m2.r)) * smoothstep(-0.02, 0.24, m2.g + 0.5 * m2.a);
        c = mix(c, ${v3(0x453c28)}, weed * 0.7);
        float wet = smoothstep(0.62, 0.18, y + 0.35 * m2.r);
        c *= mix(1.0, 0.50, wet); gGloss = max(gGloss, wet * w * step(-0.05, y));
        // below the surface the bed falls away into the dark
        float dep = max(-y, 0.0);
        c = mix(c, mix(C_BED * (0.6 + 0.35 * e.a), C_BEDD, smoothstep(0.3, 7.0, dep)), smoothstep(0.0, 0.5, dep));
        gAlb = mix(gAlb, c, w); gN = mix(gN, N - vec3(eg.x, 0.0, eg.y) * (0.9 - 0.6 * wet) * near, w); gVeg *= 1.0 - w;
      }
    }
    gN = normalize(gN);
    gAlb = max(gAlb, vec3(0.004));
  }`;
  };

  // per-light response: Lambert + a grazing lift for vegetation lit from behind + a wet highlight
  const directGLSL = `
  void RE_Direct_Ground(const in IncidentLight L, const in vec3 P_, const in vec3 N_, const in vec3 V_, const in vec3 Nc_, const in LambertMaterial m, inout ReflectedLight r) {
    float nl = saturate(dot(N_, L.direction)), vl = saturate(-dot(V_, L.direction));
    vec3 c = nl * L.color * BRDF_Lambert(m.diffuseColor);
    c *= mix(vec3(1.0), vec3(1.30, 1.22, 0.80), gVeg * vl * vl);                 // light coming through the blades
    r.directDiffuse += c * mix(1.0, gAO, 0.35);
    if (gGloss > 0.0) { vec3 h = normalize(L.direction + V_); r.directDiffuse += L.color * nl * gGloss * (0.03 + 0.4 * pow(1.0 - saturate(dot(N_, V_)), 5.0)) * pow(saturate(dot(N_, h)), 70.0) * 6.0; }
  }
  #undef RE_Direct
  #define RE_Direct RE_Direct_Ground`;

  // Lit terrain material. ring: null for the chunks, else { hole } uniform for a coarse ring.
  // lod 0: everything. 1 (from 240 m): no close-up texture, it would only be mip-mapped flat.
  // 2 (from 480 m, and the rings): no shadow filtering either, the shadow map ends at 280 m.
  function terrainMaterial(map, wind, ring, strip, lod = ring ? 2 : 0) {
    const mat = new THREE.MeshLambertMaterial();
    mat.defines = { MAPV: map === 'highland' ? 2 : map === 'coastal' ? 1 : 0 };
    if (HI) mat.defines.HIQ = 1;
    if (!lod) mat.defines.CLOSE = 1;
    if (lod < 2 || (ring && HI)) mat.defines.LOOSE = 1;               // the 8 m tile: loose stone, tussock, sastrugi, far canopy
    if (map === 'highland') mat.defines.HIGHLAND = 1;
    if (map === 'coastal') mat.defines.COAST = 1;
    mat.defines.SNOW0 = map === 'highland' ? '184.0' : '62.0';
    mat.defines.CAN0 = HI ? '1300.0' : '1000.0'; mat.defines.CAN1 = HI ? '2400.0' : '1500.0';
    if (strip) mat.defines.STRIP = 1; else if (ring) mat.defines.RING = 1; else mat.defines.CHUNK_LOD = 1;
    if (strip) { mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -4; }
    const uWind = { value: new THREE.Vector3().copy(wind || { x: 0, y: 0, z: 0 }) };
    mat.onBeforeCompile = s => {
      s.uniforms.tDet = tDet; s.uniforms.tMacro = tMacro; s.uniforms.uWind = uWind; s.uniforms.uOrigin = ATMO.uniforms.uOrigin; s.uniforms.uHeightTex = ATMO.uniforms.uHeightTex; s.uniforms.uHeightRect = ATMO.uniforms.uHeightRect;
      if (ring) s.uniforms.uHole = ring.hole;
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        #ifdef STRIP
        attribute vec4 aS; varying vec4 vS;
        const vec4 aA = vec4(0.0), aB = vec4(0.93, 0.0, 1.0, 0.0), aC = vec4(0.5, 0.5, 0.0, 0.0);
        #else
        attribute vec4 aA, aB, aC;
        #endif
        varying vec3 vGP, vGN, vSN; varying vec4 vGA, vGB, vM0; varying vec2 vGC; uniform vec2 uOrigin; uniform sampler2D tMacro;
        #if !defined(STRIP) && !defined(COAST)
        uniform sampler2D uHeightTex; uniform vec4 uHeightRect;
        float hAt(vec2 xz) { return texture2D(uHeightTex, ((xz + uOrigin) / 3.0 + 0.5) / 640.0).r; }
        #endif
        #if defined(HIGHLAND) && !defined(STRIP)
        attribute float aU;
        #endif
        #ifdef RING
        uniform vec4 uHole; varying float vHole;
        #endif`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 gw = (modelMatrix * vec4(position, 1.0)).xyz; float gd = distance(gw, cameraPosition);
        vGP = vec3(gw.x + uOrigin.x, position.y, gw.z + uOrigin.y); vGA = aA; vGB = aB; vGC = vec2(aC.z, 0.0);
        #ifdef STRIP
        vS = aS; transformed.y += gd * 0.0016;          // ride clear of the coarser rings far away
        #elif defined(HIGHLAND)
        vGC.y = aU;
        #endif
        vGN = normal; vM0 = textureLod(tMacro, vGP.xz / 1920.0, 1.0);        // the broadest colour drifts are smooth enough per vertex
        #ifdef CHUNK_LOD
        // with distance, hand over to the 15 m normal the next ring uses: no seam, and no sparkle from 3 m bumps
        { vec2 c = aC.xy * 2.0 - 1.0; vec3 cn = normalize(vec3(c.x, sqrt(max(1.0 - dot(c, c), 0.02)), c.y)); vGN = mix(normal, cn, smoothstep(260.0, 780.0, gd)); }
        #endif
        vSN = vGN;
        #ifdef RING
        { vec2 c = aC.xy * 2.0 - 1.0; vSN = normalize(vec3(c.x, sqrt(max(1.0 - dot(c, c), 0.02)), c.y)); }
        #endif
        // deep snow fills the small bumps: light it by the broad shape of the ground underneath
        #if !defined(STRIP) && !defined(COAST)
        if (position.y > SNOW0 - 15.0) {
          vec2 lo = gw.xz - uHeightRect.xy, hi = uHeightRect.zw - gw.xz; float in_ = smoothstep(50.0, 120.0, min(min(lo.x, lo.y), min(hi.x, hi.y)));
          if (in_ > 0.0) { vec2 g1 = vec2(hAt(gw.xz - vec2(24.0, 0.0)) - hAt(gw.xz + vec2(24.0, 0.0)), hAt(gw.xz - vec2(0.0, 24.0)) - hAt(gw.xz + vec2(0.0, 24.0))) / 48.0, g2 = vec2(hAt(gw.xz - vec2(48.0, 0.0)) - hAt(gw.xz + vec2(48.0, 0.0)), hAt(gw.xz - vec2(0.0, 48.0)) - hAt(gw.xz + vec2(0.0, 48.0))) / 96.0;
            vec3 bn = normalize(vec3(0.20 * g1 + 0.80 * g2, 1.0).xzy); vSN = normalize(mix(vGN, bn, in_ * 0.92)); }
        }
        #endif
        #ifdef RING
        { vec2 q = max(uHole.xy - gw.xz, gw.xz - uHole.zw); vHole = max(q.x, q.y); transformed.y -= 16.0 * (1.0 - smoothstep(-26.0, 0.0, vHole)); }
        #endif`);
      if (lod === 2) { s.vertexShader = '#undef USE_SHADOWMAP\n' + s.vertexShader; s.fragmentShader = '#undef USE_SHADOWMAP\n' + s.fragmentShader; }
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vGP, vGN, vSN; varying vec4 vGA, vGB; varying vec2 vGC;
        #ifdef RING
        varying float vHole;
        #endif`)
        .replace('#include <lights_lambert_pars_fragment>', '#include <lights_lambert_pars_fragment>\n' + surfGLSL(map) + (strip ? stripGLSL : '') + directGLSL)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        #ifdef RING
        if (vHole < -28.0) discard;
        #endif`)
        .replace('#include <color_fragment>', strip ? 'gN = normalize(vGN); stripPaint(vGP, length(vViewPosition)); diffuseColor.rgb = gAlb;' : 'ground(vGP, normalize(vGN), length(vViewPosition), vGA, vGB, vGC.x, vGC.y); diffuseColor.rgb = gAlb;')
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize((viewMatrix * vec4(gN, 0.0)).xyz); vec3 nonPerturbedNormal = normal;')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= gAO * mix(1.0, 0.8 + 0.2 * gAO, gVeg);');
    };
    mat.customProgramCacheKey = () => 'ground' + map + lod + (strip ? 'S' : ring ? 'R' : 'C');
    return ATMO.patch(mat);
  }

  // ---------- foliage and prop atlas: 4×4 cells, drawn once at boot ----------
  // Lightness is centred so that texture × 2 × vertex colour is the final albedo.
  const CELLS = 4, CS = HI ? 256 : 128, AS = CS * CELLS;
  const CELL = { tier: 0, spruce: 1, leaf: 2, birch: 3, pine: 4, gorse: 5, rock: 6, bark: 7, plain: 8, mass: 9, grass: 10, heather: 11, reed: 12, dry: 13 };
  const cellUV = (c, u, v) => [((c % CELLS) + 0.012 + 0.976 * u) / CELLS, ((c / CELLS | 0) + 0.012 + 0.976 * v) / CELLS];    // v = 0 is the TOP of the picture
  function buildAtlas() {
    const cv = document.createElement('canvas'); cv.width = cv.height = AS;
    const g = cv.getContext('2d', { willReadFrequently: true }), S = CS; g.lineCap = 'round';
    const grey = (l, t = 0) => `rgb(${clamp(l * 255 + t * 14, 0, 255) | 0},${clamp(l * 255, 0, 255) | 0},${clamp(l * 255 - t * 22, 0, 255) | 0})`;
    const line = (x, y, X, Y, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); };
    const cell = (c, seed, fn) => { g.save(); g.beginPath(); g.rect((c % CELLS) * S, (c / CELLS | 0) * S, S, S); g.clip(); g.translate((c % CELLS) * S, (c / CELLS | 0) * S); g.scale(S, S); fn(rngOf(seed)); g.restore(); };
    paintPropCells({ g, cell, grey, line });          // the ground agent's cells (props.js)
    const im = g.getImageData(0, 0, AS, AS), px = im.data;
    // the opaque cells come straight from noise
    const fill = (c, fn) => { const X = (c % CELLS) * S, Y = (c / CELLS | 0) * S, k = 256 / S; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = ((Y + y) * AS + X + x) * 4, v = fn(x * k, y * k); px[o] = clamp(v[0], 0, 255); px[o + 1] = clamp(v[1], 0, 255); px[o + 2] = clamp(v[2], 0, 255); px[o + 3] = 255; } };
    fillPropCells(fill);
    fill(CELL.bark, (x, y) => { const a = fbm(N5, x, y >> 2, 3, 4, 0.65, 2), l = 176 + a * 150; return [l * 1.03, l, l * 0.94]; });
    fill(CELL.mass, (x, y) => { const a = fbm(N5, x, y, 3, 4, 0.7, 6), l = 168 + a * 140; return [l, l, l * 0.92]; });
    // centre each foliage cell and give its transparent texels the cell's mean colour, so mips never fringe
    for (let c = 0; c < 16; c++) {
      const X = (c % CELLS) * S, Y = (c / CELLS | 0) * S; let n = 0; const m = [0, 0, 0];
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = ((Y + y) * AS + X + x) * 4; if (px[o + 3] > 200) { n++; m[0] += px[o]; m[1] += px[o + 1]; m[2] += px[o + 2]; } }
      if (!n) continue; const lum = (m[0] + m[1] + m[2]) / 3 / n, k = c === CELL.gorse || c === CELL.heather ? 1 : 180 / lum;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const o = ((Y + y) * AS + X + x) * 4; for (let q = 0; q < 3; q++) px[o + q] = clamp((px[o + 3] < 24 ? m[q] / n : px[o + q]) * k, 0, 255); }
    }
    const t = new THREE.DataTexture(new Uint8Array(px.buffer), AS, AS); t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = HI ? 4 : 1; t.needsUpdate = true;
    return t;
  }
  const atlas = buildAtlas();

  const lin = (h, m = 1) => { c3.set(h); return [c3.r * m, c3.g * m, c3.b * m]; };
  const BILL = { half: 2.12, top: 6.15, tint: lin(0x6f7f5a, 0.60 * 0.95) };

  // ---------- one material family for everything standing on the ground ----------
  // mode 'props' (merged or plain meshes) | 'tree' (instanced conifers, hand over to
  // the billboards between 420 and 480 m) | 'bill' (camera-facing far trees) | 'tuft'
  const LOD_A = HI ? 430 : 300, LOD_B = HI ? 485 : 345;
  function foliageMaterial(mode, wind, map) {
    const TUFT = mode === 'tuft' ? _tuft[map] : null;
    const mat = new THREE.MeshLambertMaterial({ map: atlas, alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: mode === 'props' || mode === 'tree', alphaToCoverage: true,
      // coverage comes from alpha, but the canvas itself must stay opaque or the page shines through every leaf edge
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
    mat.defines = { ['M_' + mode.toUpperCase()]: 1, LOD_A: LOD_A.toFixed(1), LOD_B: LOD_B.toFixed(1) };
    const wl = wind ? Math.hypot(wind.x, wind.z) || 1 : 1, uW = { value: new THREE.Vector2(wind ? wind.x / wl : 1, wind ? wind.z / wl : 0) };
    mat.onBeforeCompile = s => {
      s.uniforms.uTime = ATMO.uniforms.uTime; s.uniforms.uW = uW;
      if (mode === 'tuft') Object.assign(s.uniforms, { uHeightTex: ATMO.uniforms.uHeightTex, uHeightRect: ATMO.uniforms.uHeightRect, uOrigin: ATMO.uniforms.uOrigin, uBiome: tuftUniforms.uBiome, tMacro, uSnow: tuftUniforms.uSnow });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        uniform float uTime; uniform vec2 uW; varying vec4 vFx; varying vec3 vTint;
        #if defined(M_PROPS) || defined(M_TREE)
        attribute vec4 aFx;
        #endif
        #ifdef M_BILL
        attribute vec4 aI, aJ; vec3 bR;
        #endif
        #if defined(M_TREE) || defined(M_BILL)
        varying float vLod;
        float lodAt(vec2 o) { return smoothstep(LOD_B, LOD_A, distance(o, cameraPosition.xz) + 40.0 * fract(dot(o, vec2(0.37, 0.73)))); }
        #endif
        vec2 swayAt(vec2 o, float y) { float p = dot(o, vec2(0.11, 0.17)); return uW * (0.022 * sin(uTime * 1.6 + p) + 0.012 * sin(uTime * 3.7 + p * 2.7 + y * 0.8) + 0.02) * y; }
        ${TUFT ? TUFT.head : ''}`)
        .replace('#include <beginnormal_vertex>', `vTint = vec3(1.0); vFx = vec4(0.0);
        #if defined(M_PROPS) || defined(M_TREE)
        vFx = aFx; vec3 objectNormal = normal;
        #endif
        #ifdef M_BILL
        vec3 bo = (modelMatrix * vec4(aI.xyz, 1.0)).xyz; vec2 bd = normalize(cameraPosition.xz - bo.xz); bR = vec3(bd.y, 0.0, -bd.x);
        vec3 objectNormal = normalize(bR * position.x * 0.45 + vec3(bd.x, 0.0, bd.y) * 0.55 + vec3(0.0, 0.62, 0.0));
        vFx = vec4(0.0, 1.0, 0.0, 0.0); vTint = aJ.yzw * vec3(${BILL.tint.map(v => v.toFixed(4)).join(',')}); vLod = 1.0 - lodAt(bo.xz);
        #endif
        ${TUFT ? TUFT.normal : ''}`)
        .replace('#include <begin_vertex>', `
        #ifdef M_BILL
        vec3 transformed = aI.xyz + (bR * position.x + vec3(0.0, position.y * aJ.x * 2.0, 0.0)) * aI.w * step(0.002, vLod);
        #elif defined(M_TUFT)
        vec3 transformed = tuftPos;
        #else
        vec3 transformed = position;
        #ifdef M_TREE
        vec2 io = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xz; vLod = lodAt(io);
        transformed *= step(0.002, vLod);
        #else
        vec2 io = (modelMatrix * vec4(position, 1.0)).xz;
        #endif
        transformed.xz += swayAt(io, aFx.x * 6.0);
        #endif`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec4 vFx; varying vec3 vTint;
        #if defined(M_TREE) || defined(M_BILL)
        varying float vLod;
        #endif`)
        .replace('#include <map_fragment>', `
        #if defined(M_TREE) || defined(M_BILL)
        { float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          #ifdef M_TREE
          if (ign > vLod) discard;
          #else
          if (1.0 - ign > vLod) discard;
          #endif
        }
        #endif
        vec4 tx = texture2D(map, vMapUv); float leaf = vFx.y;
        // alpha loses coverage in the mips: give it back, then let MSAA draw a clean edge
        { vec2 tc = vMapUv * ${AS}.0, a = dFdx(tc), b = dFdy(tc); tx.a *= 1.0 + 0.24 * max(0.0, 0.5 * log2(max(max(dot(a, a), dot(b, b)), 1.0))); }
        #ifdef M_TUFT
        tx.a *= vFx.w;
        #endif
        diffuseColor.a = clamp((tx.a - 0.5) / max(fwidth(tx.a), 0.002) + 0.5, 0.0, 1.0);
        if (diffuseColor.a < 0.06) discard;
        diffuseColor.rgb *= tx.rgb * 2.0 * vTint;`)
        .replace('#include <alphatest_fragment>', '')
        .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); if (leaf < 0.01 && !gl_FrontFacing) discard;   // solid props carry their own back faces vec3 nonPerturbedNormal = normal;')
        .replace('#include <opaque_fragment>', 'gl_FragColor = vec4(outgoingLight, diffuseColor.a);')
        .replace('#include <lights_lambert_pars_fragment>', `#include <lights_lambert_pars_fragment>
        void RE_Direct_Leaf(const in IncidentLight L, const in vec3 P_, const in vec3 N_, const in vec3 V_, const in vec3 Nc_, const in LambertMaterial m, inout ReflectedLight r) {
          float leaf = vFx.y, nl = dot(N_, L.direction), th = saturate(-dot(V_, L.direction));
          nl = mix(saturate(nl), saturate((nl + 0.3) / 1.3), leaf);
          vec3 c = nl * m.diffuseColor + leaf * m.diffuseColor * vec3(1.25, 1.2, 0.55) * (0.10 + 0.55 * th * th * th);     // sun through the foliage
          r.directDiffuse += c * L.color * RECIPROCAL_PI;
        }
        #undef RE_Direct
        #define RE_Direct RE_Direct_Leaf`);
    };
    mat.customProgramCacheKey = () => 'leaf' + mode + (map || '');
    return ATMO.patch(mat);
  }

  // ---------- geometry kit ----------
  function kit() {
    const P = [], N = [], T = [], C = [], F = [];
    const k = {
      v(p, n, uv, c, f) { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); T.push(uv[0], uv[1]); C.push(c[0], c[1], c[2]); F.push(f[0], f[1], f[2] || 0, 0); },
      quad(a, b, c, d) { k.v(...a); k.v(...b); k.v(...c); k.v(...a); k.v(...c); k.v(...d); },
      count: () => P.length / 3,
      // tapered open tube
      tube(x0, y0, z0, r0, x1, y1, z1, r1, n, col, cell, sway) {
        for (let i = 0; i < n; i++) {
          const at = (q, top) => { const a = q / n * 6.283, c = Math.cos(a), s = Math.sin(a), r = top ? r1 : r0; return [[(top ? x1 : x0) + c * r, top ? y1 : y0, (top ? z1 : z0) + s * r], [c, 0.1, s], cellUV(cell, q / n, top ? 0 : 1), col, [top ? sway : 0, 0]]; };
          k.quad(at(i, 0), at(i, 1), at(i + 1, 1), at(i + 1, 0));
        }
      },
      // leaf-cluster cards spread over an ellipsoid, normals bent outward from its centre
      crown(rnd, c, R, n, size, cell, col, lo, base) {
        for (let i = 0; i < n; i++) {
          const y = 1 - (i + 0.5) / n * (1 + (lo === undefined ? 0.55 : lo)), a = i * 2.39996 + rnd() * 0.7, q = Math.sqrt(Math.max(0, 1 - y * y));
          const d = [Math.cos(a) * q, y, Math.sin(a) * q], o = [c[0] + d[0] * R[0] * 0.7, c[1] + d[1] * R[1] * 0.68, c[2] + d[2] * R[2] * 0.7];
          // card plane: roughly facing out, tilted at random
          const f = [d[0] + (rnd() - 0.5) * 1.1, d[1] * 0.7 + 0.15 + (rnd() - 0.5) * 0.8, d[2] + (rnd() - 0.5) * 1.1], fl = Math.hypot(...f) || 1; f[0] /= fl; f[1] /= fl; f[2] /= fl;
          let t = [f[2], 0, -f[0]]; const tl = Math.hypot(...t) || 1; t = [t[0] / tl, 0, t[2] / tl];
          const b = [f[1] * t[2], f[2] * t[0] - f[0] * t[2], -f[1] * t[0]], s = size * (0.85 + rnd() * 0.35) * 0.5, fx = rnd() < 0.5 ? 1 : 0;
          const cr = (u, v) => { const p = [o[0] + (t[0] * u + b[0] * v) * s, o[1] + (t[1] * u + b[1] * v) * s, o[2] + (t[2] * u + b[2] * v) * s];
            const m = [(p[0] - c[0]) / R[0], (p[1] - c[1]) / R[1] + 0.35, (p[2] - c[2]) / R[2]], l = Math.hypot(...m) || 1, ao = clamp(0.80 + 0.30 * (p[1] - c[1]) / R[1], 0.5, 1.12);
            return [p, [m[0] / l, m[1] / l, m[2] / l], cellUV(cell, fx ? 0.5 - u / 2 : 0.5 + u / 2, 0.5 - v / 2), [col[0] * ao, col[1] * ao, col[2] * ao], [clamp((p[1] - (base || 0)) / 8, 0, 1), 1]]; };
          k.quad(cr(-1, -1), cr(1, -1), cr(1, 1), cr(-1, 1));
        }
      },
      // dark inner mass that stops the crown being see-through
      core(c, R, n, col) {
        const at = (i, y, r) => { const a = i / n * 6.283; return [[c[0] + Math.cos(a) * R[0] * r, c[1] + y * R[1], c[2] + Math.sin(a) * R[2] * r], [Math.cos(a) * 0.8, 0.5 + y * 0.4, Math.sin(a) * 0.8], cellUV(CELL.mass, i / n, 0.5 - y * 0.5), col, [0.4, 1]]; };
        for (let i = 0; i < n; i++) { k.v(...at(i, 0, 1)); k.v(...at(i + 0.5, 0.9, 0.05)); k.v(...at(i + 1, 0, 1)); k.v(...at(i, 0, 1)); k.v(...at(i + 1, 0, 1)); k.v(...at(i + 0.5, -0.75, 0.1)); }
      },
      arrays: () => ({ p: P, nrm: N, uv: T, c: C, fx: F, n: P.length / 3 }),
      build() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2));
        g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aFx', new THREE.Float32BufferAttribute(F, 4));
        return g;
      },
    };
    return k;
  }

  // The chunk's InstancedMesh only records where trunks stand (crash code reads it); SYLVA draws them.
  function spruce() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)); return g; }
  function billboard() { return spruce(); }

  // Highland broadleaf, birch and pine: the scatter bakes a marker, not a tree. Two triangles of zero
  // area carry foot, side and up vectors, so scale, yaw and any later tilt can be read back exactly
  // (fartrees.js) and the tree drawn with full level of detail. uv = (1000 * type, 0) tells them apart.
  const mark = t => k => { const uv = [(1000 * t + 0.5) / 65535, 0], c = [1, 1, 1], f = [0, 0], n = [0, 1, 0]; for (const p of [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 0, 0], [0, 1, 0], [0, 2, 0]]) k.v(p, n, uv, c, f); };
  const TREEGEO = { broadleaf: mark(1), birch: mark(2), scotsPine: mark(3), bush: mark(4) };

