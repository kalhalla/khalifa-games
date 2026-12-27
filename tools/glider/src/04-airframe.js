// ============================================================================
// AIRFRAME — a 15 m fibreglass sailplane, nose +Z, metres. (span 15.4, length 6.7)
// Every part is a parametric surface S(s, j) sampled on a grid, so the intact
// glider and the pre-fractured wreck panels are cut from the SAME smooth skin
// and share normals, paint and panel lines to the millimetre.
// Paint is done in the shader from per-vertex surface coordinates (aS):
//   aS = (kind, u, v)  kind 0 fuselage (u = height fraction, v = z)
//   1 wing  2 tailplane  3 fin (u = chord fraction 0 LE..1 TE, v = |span|)
//   4 raw material (u = 0 foam, 1 glass fibre, 2 dark interior, 3 carbon, 4 rubber, 5 clean white)
// ============================================================================
const AIRFRAME = (() => {
  const HI = ATMO.high;
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  // piecewise-linear and smooth (monotone cubic) table lookups; rows are [key, a, b, ...], ascending key
  function row(tab, k, smooth) {
    let i = 0; while (i < tab.length - 2 && k > tab[i + 1][0]) i++;
    const A = tab[i], B = tab[i + 1], h = B[0] - A[0], t = clamp((k - A[0]) / h, 0, 1);
    if (!smooth) return A.slice(1).map((v, q) => lerp(v, B[q + 1], t));
    const P = tab[i - 1] || A, N = tab[i + 2] || B, t2 = t * t, t3 = t2 * t;
    return A.slice(1).map((v, q) => {
      const w = B[q + 1], d = (w - v) / h;
      const mk = (a, b, ha, hb) => (a * b <= 0 ? 0 : 3 * (ha + hb) / ((2 * hb + ha) / a + (hb + 2 * ha) / b));
      const d0 = P === A ? d : mk((v - P[q + 1]) / (A[0] - P[0]), d, A[0] - P[0], h);
      const d1 = N === B ? d : mk(d, (N[q + 1] - w) / (N[0] - B[0]), h, N[0] - B[0]);
      return v * (2 * t3 - 3 * t2 + 1) + h * d0 * (t3 - 2 * t2 + t) + w * (3 * t2 - 2 * t3) + h * d1 * (t3 - t2);
    });
  }
  // ---- fuselage: [z, width, height, centre y]
  const FUSE = [
    [-3.14, 0.030, 0.090, 0.262], [-3.02, 0.080, 0.170, 0.250], [-2.40, 0.105, 0.155, 0.200], [-1.60, 0.130, 0.180, 0.155],
    [-0.80, 0.170, 0.235, 0.118], [-0.10, 0.250, 0.345, 0.085], [0.50, 0.375, 0.485, 0.060], [1.10, 0.495, 0.610, 0.042],
    [1.60, 0.545, 0.645, 0.036], [2.10, 0.535, 0.615, 0.028], [2.60, 0.465, 0.525, 0.012], [3.05, 0.345, 0.385, -0.008],
    [3.35, 0.225, 0.245, -0.020], [3.52, 0.120, 0.130, -0.025], [3.60, 0.012, 0.012, -0.026]];
  const sgp = (v, k) => (v < 0 ? -1 : 1) * Math.pow(Math.abs(v), k);
  function fuse(z, a) {                            // a: angle, 0 = +X, π/2 = up
    const [w, h, yc] = row(FUSE, z, true), c = Math.cos(a), s = Math.sin(a);
    return [sgp(c, 0.88) * w * 0.5, yc + sgp(s, 0.88) * h * 0.5, z];
  }
  // ---- wing: [x, le, te, y, thickness]; rounded tip past 7.3
  const WING = [[0, 1.15, 0.05, 0.030, 0.150], [3.8, 1.00, 0.28, 0.205, 0.098], [7.30, 0.86, 0.50, 0.400, 0.046], [7.50, 0.835, 0.53, 0.418, 0.034], [7.62, 0.79, 0.575, 0.432, 0.020], [7.68, 0.71, 0.63, 0.440, 0.004]];
  const STAB = [[0, -2.76, -3.31, 1.36, 0.056], [1.30, -2.85, -3.27, 1.36, 0.036], [1.44, -2.89, -3.25, 1.36, 0.024], [1.52, -2.99, -3.17, 1.36, 0.004]];
  const FIN = [[0.14, -2.30, -3.20, 0, 0.085], [0.50, -2.55, -3.26, 0, 0.074], [1.33, -2.80, -3.40, 0, 0.056]];
  // aerofoil thickness/camber at chord fraction u; p in [-1,1]: |p| = u, sign = side (+ upper)
  const thick = u => 5 * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u * u * u - 0.1036 * u * u * u * u);
  function foil(tab, x, p, cam = 0.22) {           // → [span, y, z]
    const [le, te, y, t] = row(tab, Math.abs(x), false), u = Math.abs(p);
    return [x, y + t * ((p < 0 ? -1 : 1) * thick(u) + cam * 4 * u * (1 - u) * 0.5), lerp(le, te, u)];
  }
  const wing = (x, p) => foil(WING, x, p), stab = (x, p) => foil(STAB, x, p, 0);
  const fin = (y, p) => { const q = foil(FIN, y, p, 0); return [q[1], y, q[2]]; };

  // ---- mesh builder
  function builder() {
    const P = [], N = [], S = [], I = [];
    const vert = (p, n, k, u, v) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); S.push(k, u, v); return P.length / 3 - 1; };
    // flat-shaded polygon fan / tri with one raw material
    function tri(a, b, c, k, u, v = 0) {
      const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1;
      n[0] /= l; n[1] /= l; n[2] /= l;
      I.push(vert(a, n, k, u, v), vert(b, n, k, u, v), vert(c, n, k, u, v));
    }
    const quad = (a, b, c, d, k, u, v) => { tri(a, b, c, k, u, v); tri(a, c, d, k, u, v); };
    // skin: surface fn(s, j) over ss × js. jag0/jag1 displace s along the first/last ring (per j).
    // tag(s, j) → [u, v]. Returns the two boundary rings for capping.
    function skin(fn, ss, js, kind, tag, jag0, jag1, flip) {
      const rows = [], es = 0.004, ej = js[1] > js[0] ? 0.004 : -0.004, jl = Math.min(js[0], js[js.length - 1]), jh = Math.max(js[0], js[js.length - 1]);
      for (let i = 0; i < ss.length; i++) {
        const r = [];
        for (let q = 0; q < js.length; q++) {
          const j = js[q], s = ss[i] + (i === 0 && jag0 ? jag0[q] : i === ss.length - 1 && jag1 ? jag1[q] : 0);
          const p = fn(s, j), a = fn(s - es, j), b = fn(s + es, j);
          const j0 = clamp(j - ej, jl, jh), j1 = clamp(j + ej, jl, jh);
          const c = fn(s, j0), d = fn(s, j1);
          const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
          let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
          const l = (Math.hypot(...n) || 1) * (flip ? -1 : 1);
          n = [n[0] / l, n[1] / l, n[2] / l];
          const [u, v] = tag(s, j);
          r.push({ p, i: vert(p, n, kind, u, v) });
        }
        rows.push(r);
      }
      for (let i = 0; i < rows.length - 1; i++) for (let q = 0; q < js.length - 1; q++) {
        const a = rows[i][q].i, b = rows[i][q + 1].i, c = rows[i + 1][q + 1].i, d = rows[i + 1][q].i;
        if (flip) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c);
      }
      return [rows[0].map(r => r.p), rows[rows.length - 1].map(r => r.p)];
    }
    // broken end of a SOLID section (wing, tail): glass-fibre skin edge, then a ragged foam core
    function capSolid(ring, dir, seed) {
      const n = ring.length, c = [0, 0, 0]; for (const p of ring) for (let q = 0; q < 3; q++) c[q] += p[q] / n;
      const r = rng(seed), inner = ring.map(p => [0, 1, 2].map(q => lerp(p[q], c[q], 0.16) - dir[q] * (0.02 + 0.05 * r())));
      const mid = ring.map((p, i) => [0, 1, 2].map(q => lerp(p[q], c[q], 0.62) + dir[q] * (r() * 0.07 - 0.03)));
      const cc = [0, 1, 2].map(q => c[q] + dir[q] * 0.03);
      for (let i = 0; i < n - 1; i++) {
        quad(ring[i], ring[i + 1], inner[i + 1], inner[i], 4, 1);
        quad(inner[i], inner[i + 1], mid[i + 1], mid[i], 4, 0, r());
        tri(mid[i], mid[i + 1], cc, 4, 0, r());
      }
    }
    // broken end of a HOLLOW tube (fuselage): torn laminate rim and a dark inside
    function capTube(ring, dir, depth, seed) {
      const n = ring.length, c = [0, 0, 0]; for (const p of ring) for (let q = 0; q < 3; q++) c[q] += p[q] / n;
      const r = rng(seed), k = 0.9;
      const inner = ring.map(p => [0, 1, 2].map(q => lerp(c[q], p[q], k) - dir[q] * 0.03 * r()));
      const deep = ring.map(p => [0, 1, 2].map(q => { const ax = Math.abs(dir[q]) > 0.5; return ax ? c[q] - dir[q] * depth : lerp(c[q], p[q], k * 0.86); }));
      const cd = [0, 1, 2].map(q => c[q] - dir[q] * depth);
      for (let i = 0; i < n - 1; i++) {
        quad(ring[i], ring[i + 1], inner[i + 1], inner[i], 4, 1);
        quad(inner[i], inner[i + 1], deep[i + 1], deep[i], 4, 2);
        tri(deep[i], deep[i + 1], cd, 4, 2);
      }
    }
    // torn cloth: long thin slivers of laminate standing off a broken edge
    function fibres(ring, dir, count, len, seed) {
      const r = rng(seed);
      for (let i = 0; i < count; i++) {
        const q = (r() * (ring.length - 1)) | 0, a = ring[q], b = ring[q + 1], t = r() * 0.6;
        const p0 = [0, 1, 2].map(e => lerp(a[e], b[e], t)), p1 = [0, 1, 2].map(e => lerp(a[e], b[e], Math.min(1, t + 0.35)));
        const L = len * (0.4 + r()), tip = [0, 1, 2].map(e => p0[e] + dir[e] * L + (r() - 0.5) * L * 0.7);
        tri(p0, p1, tip, 4, 1);
      }
    }
    // spar stub: carbon box with a splintered end, along ±X from x0
    function spar(x0, len, y, z, w, h, seed) {
      const r = rng(seed), d = Math.sign(len);
      const A = [[y - h / 2, z - w / 2], [y + h / 2, z - w / 2], [y + h / 2, z + w / 2], [y - h / 2, z + w / 2]];
      const B = A.map(() => x0 + len * (0.55 + 0.45 * r()));
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4, m = x0 + len * (0.7 + 0.5 * r());
        quad([x0, ...A[i]], [x0, ...A[j]], [B[j], ...A[j]], [B[i], ...A[i]], 4, 3);
        tri([B[i], ...A[i]], [B[j], ...A[j]], [m, (A[i][0] + A[j][0]) / 2, (A[i][1] + A[j][1]) / 2], 4, 3);
      }
      quad(...A.map((a, i) => [B[i] - d * 0.03, ...a]), 4, 3);
    }
    function geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 3));
      g.setIndex(I);
      return g;
    }
    return { P, N, S, I, vert, tri, quad, skin, capSolid, capTube, fibres, spar, geo };
  }
  function rng(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ---- sampling grids
  const NR = HI ? 24 : 16, NF = HI ? 9 : 6;
  const ANG = Array.from({ length: NR + 1 }, (_, i) => -Math.PI / 2 + (i / NR) * Math.PI * 2);
  // around an aerofoil: upper TE → LE → lower TE, bunched at the nose
  const foilJs = (u0 = 0, u1 = 1) => { const a = []; for (let i = NF; i >= 0; i--) a.push(Math.max(1e-6, u0 + (u1 - u0) * (1 - Math.cos(i / NF * Math.PI / 2)))); return u0 > 0 ? a : [...a, ...a.slice(0, -1).reverse().map(v => -v)]; };
  const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
  const cuts = (list, a, b) => [a, ...list.filter(v => v > a + 0.05 && v < b - 0.05), b];
  const FZ = [-3.14, -3.08, -3.02, -2.7, -2.4, -2.0, -1.6, -1.2, -0.8, -0.45, -0.1, 0.2, 0.5, 0.8, 1.1, 1.35, 1.6, 1.85, 2.1, 2.35, 2.6, 2.83, 3.05, 3.22, 3.35, 3.45, 3.52, 3.57, 3.6];
  const WX = [0, 0.4, 1.2, 2.0, 2.9, 3.8, 4.7, 5.6, 6.5, 7.3, 7.42, 7.5, 7.57, 7.62, 7.66, 7.68];
  const fTag = (z, a) => [Math.sin(a), z], wTag = (x, p) => [Math.abs(p), Math.abs(x)];
  const wTagL = (x, p) => [p < 0 ? -Math.abs(p) : Math.abs(p), Math.abs(x)];   // sign keeps top-only details off the underside
  const mirror = f => (x, p) => { const q = f(x, p); return [-q[0], q[1], q[2]]; };

  // canopy: the fuselage skin itself, swollen upward — so it always sits flush
  const CZ0 = 1.12, CZ1 = 2.92;
  const bulge = z => { const t = clamp((z - CZ0) / (CZ1 - CZ0), 0, 1); return 0.155 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.86)), 0.8); };
  const canopyFn = (z, a) => { const p = fuse(z, a), s = Math.max(0, Math.sin(a) - 0.22) / 0.78; p[1] += bulge(z) * Math.pow(s, 0.7) + 0.004; p[0] *= 1.012; return p; };

  function wheelInto(b, cy, cz) {
    const n = 14, r = 0.165, w = 0.05;
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.2832, c = (i + 1) / n * 6.2832, A = [cy + Math.sin(a) * r, cz + Math.cos(a) * r], C = [cy + Math.sin(c) * r, cz + Math.cos(c) * r];
      b.quad([-w, ...A], [w, ...A], [w, ...C], [-w, ...C], 4, 4);
      for (const s of [-1, 1]) {
        const m = k => [s * (w + 0.008), cy + (A[0] - cy) * k, cz + (A[1] - cz) * k], m2 = k => [s * (w + 0.008), cy + (C[0] - cy) * k, cz + (C[1] - cz) * k];
        b.quad([s * w, ...A], [s * w, ...C], m2(0.62), m(0.62), 4, 4);
        b.tri(m(0.62), m2(0.62), [s * (w + 0.008), cy, cz], 4, 5);
      }
    }
  }

  // ---------- materials ----------------------------------------------------
  const flex = { value: 0 };
  const CHORD = `
    float aw = max(fwidth(vS.y), 1e-4), av = max(fwidth(vS.z), 1e-4), ay = max(fwidth(vObj.y), 1e-4);`;
  const line = (e, w, a) => `(1.0 - smoothstep(${w}, ${w} + ${a}, abs(${e})))`;
  function paintShader(mat) {
    mat.onBeforeCompile = s => {
      s.uniforms.uFlex = flex;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aS; varying vec3 vS; varying vec3 vObj; uniform float uFlex;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vS = aS; vObj = position;
          if ((aS.x > 0.5 && aS.x < 1.5) || aS.x > 3.5) { float q = abs(position.x) / 7.68; transformed.y += uFlex * q * q; }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vS; varying vec3 vObj;')
        .replace('#include <color_fragment>', `#include <color_fragment>
        float rawM = step(3.5, vS.x), lineK = 0.0;
        vec3 navy = vec3(0.022, 0.060, 0.180);
        ${CHORD}
        if (rawM > 0.5) {
          float m = vS.y;
          float g = fract(sin(dot(floor(vObj * 70.0), vec3(12.9, 78.2, 37.7))) * 43758.5);
          vec3 c = m < 0.5 ? vec3(0.62, 0.46, 0.22) * (0.75 + 0.5 * g)          // PVC foam, ochre
                 : m < 1.5 ? vec3(0.66, 0.68, 0.52) * (0.8 + 0.35 * g)          // bare glass laminate, greenish white
                 : m < 2.5 ? vec3(0.030, 0.032, 0.036)
                 : m < 3.5 ? vec3(0.020) * (0.6 + 1.2 * g)
                 : m < 4.5 ? vec3(0.016) : vec3(0.55);
          diffuseColor.rgb = c;
        } else if (vS.x < 0.5) {
          float nose = smoothstep(3.27 - av, 3.27 + av, vS.z);
          // flank stripe: tapers aft along the boom
          float t = clamp((0.78 - vS.z) / 3.7, 0.0, 1.0), hw = mix(0.20, 0.42, t);
          float st = smoothstep(hw + aw, hw - aw, abs(vS.y + 0.02)) * smoothstep(0.80 + av, 0.80 - av, vS.z + 0.6 * abs(vS.y));
          diffuseColor.rgb = mix(diffuseColor.rgb, navy, max(nose, st));
          // cockpit opening under the glass, with a pale sill
          float zc = (vS.z - 2.02) / 0.90, sill = vS.y - 0.30 - 0.50 * zc * zc * zc * zc;
          float hole = smoothstep(-0.02, 0.02, sill) * step(abs(zc), 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.020, 0.023, 0.028), hole);
          lineK = max(${line('vS.z - 2.86', '0.003', 'av')}, ${line('vS.z + 0.86', '0.003', 'av')}) * (1.0 - hole);
          // main-wheel doors
          lineK = max(lineK, step(vS.y, -0.55) * step(abs(vS.z - 0.55), 0.34) * ${line('abs(vObj.x) - 0.085', '0.002', 'max(fwidth(vObj.x), 1e-4)')});
        } else {
          float u = abs(vS.y), top = step(0.0, vS.y), sp = vS.z;
          if (vS.x < 1.5) {
            float ail = step(4.35, sp) * step(sp, 7.15);
            lineK = max(ail * ${line('u - 0.78', '0.004', 'aw')}, step(0.78, u) * max(${line('sp - 4.35', '0.004', 'av')}, ${line('sp - 7.15', '0.004', 'av')}));
            float bx = step(2.05, sp) * step(sp, 3.35), by = step(0.44, u) * step(u, 0.56);   // airbrake box, both surfaces
            lineK = max(lineK, max(bx * max(${line('u - 0.44', '0.004', 'aw')}, ${line('u - 0.56', '0.004', 'aw')}), by * max(${line('sp - 2.05', '0.004', 'av')}, ${line('sp - 3.35', '0.004', 'av')})) * top);
            diffuseColor.rgb = mix(diffuseColor.rgb, navy, smoothstep(7.24 - av, 7.24 + av, sp));
          } else if (vS.x < 2.5) {
            lineK = step(sp, 1.33) * ${line('u - 0.72', '0.006', 'aw')};
            diffuseColor.rgb = mix(diffuseColor.rgb, navy, smoothstep(1.30 - av, 1.30 + av, sp));
          } else {
            lineK = ${line('u - 0.62', '0.006', 'aw')};
            float band = smoothstep(ay, -ay, abs(vObj.y - 0.86) - 0.13);
            diffuseColor.rgb = mix(diffuseColor.rgb, navy, band);
          }
        }
        diffuseColor.rgb *= 1.0 - 0.62 * lineK * clamp(0.025 / aw, 0.0, 1.0) * clamp(0.05 / av, 0.0, 1.0);       // panel lines fade out before they smear across the chord`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.92, rawM);')
        .replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n #ifdef USE_CLEARCOAT\n material.clearcoat *= 1.0 - rawM;\n #endif');
    };
    mat.customProgramCacheKey = () => 'glider-paint';
    return ATMO.patch(mat);
  }

  // ---------- reflection probe: the shared sky above, sunlit ground below ----
  // Tiny (one PMREM); rebuilt when the world changes, so the belly picks up
  // green over the valley and blue-green over the sea instead of going black.
  const envMats = [];
  let envRT = null, envFor = null, pmrem = null;
  const GROUND = { alpine: [0.150, 0.170, 0.110], coastal: [0.070, 0.150, 0.175], highland: [0.135, 0.145, 0.100] };
  function updateEnv(worldObj, map) {
    if (envFor === worldObj || !ATMO.renderer) return;
    envFor = worldObj;
    const g = GROUND[map] || GROUND.alpine;
    const sc = new THREE.Scene();
    const m = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
      uniforms: { hor: { value: worldObj.colors.skyHorizon }, gnd: { value: new THREE.Vector3(...g) } },
      vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 d; uniform vec3 hor, gnd;\n' + ATMO.skyGLSL + `
        void main(){ vec3 n = normalize(d); vec3 h = atmoSky(vec3(n.x, 0.02, n.z), hor);
          vec3 g = mix(h * 0.75, gnd * 1.7, smoothstep(0.0, 0.32, -n.y));
          gl_FragColor = vec4(mix(g, atmoSky(n, hor), smoothstep(-0.015, 0.015, n.y)), 1.0); }` }));
    sc.add(m);
    if (!pmrem) pmrem = new THREE.PMREMGenerator(ATMO.renderer);
    const old = envRT; envRT = pmrem.fromScene(sc, 0, 0.1, 50);
    for (const q of envMats) q.envMap = envRT.texture;
    if (old) old.dispose();
    m.geometry.dispose(); m.material.dispose();
  }

  const base = { color: 0xe9e8e3, roughness: HI ? 0.42 : 0.30, metalness: 0, envMapIntensity: HI ? 0.62 : 0.70, side: THREE.DoubleSide };
  const paint = paintShader(HI ? new THREE.MeshPhysicalMaterial({ ...base, clearcoat: 1, clearcoatRoughness: 0.05 }) : new THREE.MeshStandardMaterial(base));
  // tinted acrylic: nearly black straight on, mirror-bright at grazing angles
  const glass = ATMO.patch(new THREE.MeshStandardMaterial({ color: 0x0b1420, roughness: 0.06, metalness: 0.0, transparent: true, opacity: 0.80, envMapIntensity: 1.5, side: THREE.DoubleSide }));
  // the same acrylic in splinters: pale and see-through, it only shows where it glints
  const shard = ATMO.patch(new THREE.MeshStandardMaterial({ color: 0xa9bfca, roughness: 0.08, transparent: true, opacity: 0.42, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false }));
  envMats.push(paint, glass, shard);

  // ---------- the intact glider ---------------------------------------------
  function buildIntact() {
    const g = new THREE.Group(), b = builder();
    b.skin(fuse, FZ, ANG, 0, fTag, null, null, true);
    b.skin(wing, [...WX.slice(1).map(v => -v).reverse(), ...WX], foilJs(), 1, wTagL, null, null, true);
    b.skin(stab, [-1.52, -1.5, -1.44, -1.3, -0.65, 0, 0.65, 1.3, 1.44, 1.5, 1.52], foilJs(), 2, wTag, null, null, true);
    b.skin(fin, [0.14, 0.32, 0.5, 0.92, 1.34], foilJs(), 3, (y, p) => [Math.abs(p), y]);
    wheelInto(b, -0.150, 0.55);
    g.add(new THREE.Mesh(b.geo(), paint));
    const c = builder();
    c.skin(canopyFn, span(CZ0, CZ1, HI ? 16 : 10), span(0.30, Math.PI - 0.30, HI ? 16 : 10), 4, () => [2, 0], null, null, true);
    const cg = c.geo(); cg.deleteAttribute('aS');
    const canopy = new THREE.Mesh(cg, glass);
    canopy.renderOrder = 2;
    g.add(canopy);
    return g;
  }

  // ---------- pre-fractured pieces -------------------------------------------
  // Each: { name, mass, c: centroid, dim: inertia box, geo (glider coords), pts: [x,y,z,r]… , seg: capsule for trees, area }
  // Joints form a tree. Both sides of a joint share one zig-zag, so the intact assembly shows no gap.
  function buildPieces() {
    const R = rng(4242), out = [], joints = [];
    const zig = (n, amp) => { const a = []; for (let i = 0; i < n; i++) a.push(((i & 1) ? 1 : -1) * amp * (0.25 + 0.75 * R())); a[n - 1] = a[0]; return a; };
    const jz = {}; for (const [k, a] of [['nose', 0.05], ['pod', 0.09], ['boom', 0.08], ['tail', 0.05]]) jz[k] = zig(ANG.length, a);
    const FJ = foilJs();
    const add = o => { out.push(o); return out.length - 1; };
    const tube = (z0, z1, j0, j1, ends, extra, deep = 0.35) => {
      const b = builder(), [r0, r1] = b.skin(fuse, cuts(FZ, z0, z1), ANG, 0, fTag, j0, j1, true);
      if (ends & 1) { b.capTube(r0, [0, 0, -1], deep, 11 + z0 * 10); b.fibres(r0, [0, 0, -1], 12, 0.12, 5 + z0 * 10); }
      if (ends & 2) { b.capTube(r1, [0, 0, 1], deep, 23 + z1 * 10); b.fibres(r1, [0, 0, 1], 12, 0.12, 7 + z1 * 10); }
      if (extra) extra(b);
      return b.geo();
    };
    const ZN = 2.86, ZP = 1.22, ZB = -0.86, ZT = -2.24, XR = 0.44, X1 = 2.75, X2 = 5.15, XT = 7.68;
    const zr = {}; for (const s of [1, -1]) for (const x of [XR, X1, X2]) zr[s + '|' + x] = zig(FJ.length, x === XR ? 0.07 : 0.12);

    const centre = add({ name: 'centre', mass: 84, c: [0, 0.06, 0.35], dim: [0.45, 0.45, 2.0], area: 0.5,
      geo: tube(ZB, ZP, jz.boom, jz.pod, 3, b => {
        for (const s of [1, -1]) {
          const f = s > 0 ? wing : mirror(wing), [, r1] = b.skin(f, [0, 0.25, XR], FJ, 1, wTagL, null, zr[s + '|' + XR], s > 0);
          b.capSolid(r1, [s, 0, 0], 31 + s); b.fibres(r1, [s, 0, 0], 8, 0.16, 41 + s);
          b.spar(s * XR * 0.9, s * 0.30, 0.055, 0.77, 0.10, 0.085, 51 + s);
        } }),
      pts: [[0, 0.03, 1.05, 0.285], [0, 0.07, 0.3, 0.21], [0, 0.12, -0.75, 0.115], [0.44, 0.07, 0.95, 0.05], [-0.44, 0.07, 0.95, 0.05], [0.44, 0.06, 0.2, 0.03], [-0.44, 0.06, 0.2, 0.03]], seg: [0, 0.05, 1.2, 0, 0.1, -0.8, 0.22] });
    const pod = add({ name: 'pod', mass: 112, c: [0, 0.03, 1.98], dim: [0.5, 0.6, 1.6], area: 0.6, crush: true,
      geo: tube(ZP, ZN, jz.pod, jz.nose, 3),
      pts: [[0, 0.01, 2.75, 0.22], [0, 0.02, 2.15, 0.29], [0, 0.03, 1.4, 0.30]], seg: [0, 0.02, 2.8, 0, 0.03, 1.25, 0.26] });
    const nose = add({ name: 'nose', mass: 14, c: [0, -0.01, 3.15], dim: [0.3, 0.3, 0.7], area: 0.15, crush: true,
      geo: tube(ZN, 3.6, jz.nose, null, 1, null, 0.10), pts: [[0, -0.026, 3.53, 0.06], [0, -0.01, 3.05, 0.165]], seg: [0, -0.02, 3.55, 0, 0, 2.9, 0.1] });
    const boom = add({ name: 'boom', mass: 13, c: [0, 0.15, -1.5], dim: [0.12, 0.16, 1.35], area: 0.2,
      geo: tube(ZT, ZB, jz.tail, jz.boom, 3), pts: [[0, 0.13, -1.0, 0.1], [0, 0.155, -1.55, 0.09], [0, 0.185, -2.15, 0.08]], seg: [0, 0.12, -0.9, 0, 0.19, -2.2, 0.08] });
    const tail = add({ name: 'tail', mass: 11, c: [0, 0.55, -2.82], dim: [0.08, 1.2, 0.8], area: 0.85, axis: 0,
      geo: tube(-3.14, ZT, null, jz.tail, 2, b => { b.skin(fin, [0.14, 0.32, 0.5, 0.92, 1.34], FJ, 3, (y, p) => [Math.abs(p), y]); }),
      pts: [[0, 0.21, -2.35, 0.08], [0, 0.25, -3.02, 0.085], [0, 1.30, -2.85, 0.03], [0, 1.30, -3.37, 0.03]], seg: [0, 0.25, -2.6, 0, 1.3, -3.1, 0.06] });
    const stabP = add({ name: 'stab', mass: 6, c: [0, 1.36, -3.04], dim: [3.0, 0.05, 0.45], area: 1.3, axis: 1,
      geo: (() => { const b = builder(); b.skin(stab, [-1.52, -1.5, -1.44, -1.3, -0.65, 0, 0.65, 1.3, 1.44, 1.5, 1.52], FJ, 2, wTag, null, null, true); return b.geo(); })(),
      pts: [[1.45, 1.36, -2.94, 0.015], [-1.45, 1.36, -2.94, 0.015], [1.45, 1.36, -3.22, 0.012], [-1.45, 1.36, -3.22, 0.012], [0, 1.36, -2.8, 0.025], [0, 1.36, -3.28, 0.015]], seg: [-1.45, 1.36, -2.95, 1.45, 1.36, -2.95, 0.03] });
    joints.push({ a: centre, b: pod, at: [0, 0.04, ZP], bend: 1500, yield: 950, shear: 5200 }, { a: pod, b: nose, at: [0, 0, ZN], bend: 460, yield: 300, shear: 2400 },
      { a: centre, b: boom, at: [0, 0.12, ZB], bend: 310, yield: 190, shear: 900 }, { a: boom, b: tail, at: [0, 0.19, ZT], bend: 300, yield: 190, shear: 620 }, { a: tail, b: stabP, at: [0, 1.35, -3.02], bend: 95, yield: 60, shear: 190 });
    for (const s of [1, -1]) {
      const f = s > 0 ? wing : mirror(wing), nm = s > 0 ? 'P' : 'S';
      const W = (x, p) => { const q = f(x, p); return q; };
      const zs = x => zr[s + '|' + x];
      const wp = (x, u) => { const [le, te, y, t] = row(WING, x, false); return [s * x, y + t * 0.05, lerp(le, te, u), Math.max(0.006, t * (u < 0.5 ? 0.35 : 0.12))]; };
      const P6 = (a, b) => [a, (a + b) / 2, b].flatMap(x => [wp(x, 0.12), wp(x, 0.94)]);
      const panel = (a, b, m, name, x0, x1, last) => {
        const bd = builder(), [r0, r1] = bd.skin(W, cuts(WX, x0, x1), FJ, 1, wTagL, zs(x0), last ? null : zs(x1), s > 0);
        bd.capSolid(r0, [-s, 0, 0], 61 + x0 * 9 + s); bd.fibres(r0, [-s, 0, 0], 8, 0.16, 71 + x0 * 9 + s);
        if (!last) { bd.capSolid(r1, [s, 0, 0], 81 + x1 * 9 + s); bd.fibres(r1, [s, 0, 0], 8, 0.16, 91 + x1 * 9 + s); const q = row(WING, x1, false); bd.spar(s * x1 * 0.97, s * 0.34, q[2] + 0.01, lerp(q[0], q[1], 0.35), 0.07, q[3] * 0.62, 99 + x1 + s); }
        const mx = (x0 + x1) / 2, q = row(WING, mx, false);
        return add({ name: name + nm, mass: m, c: [s * mx, q[2], lerp(q[0], q[1], 0.42)], dim: [x1 - x0, q[3], (q[0] - q[1]) * 0.9], area: (x1 - x0) * (q[0] - q[1]), axis: 1, wing: true,
          geo: bd.geo(), pts: P6(x0 + 0.08, last ? 7.6 : x1 - 0.08), seg: [s * x0, q[2], q[0] - 0.12, s * (last ? 7.6 : x1), q[2] + 0.05, row(WING, x1 > 7.3 ? 7.3 : x1, false)[0] - 0.12, 0.10] });
      };
      const inn = panel(0, 0, 25, 'inner', XR, X1), mid = panel(0, 0, 14, 'mid', X1, X2);
      // outer panel, with the aileron bay cut out of its trailing edge
      const bd = builder(), A0 = 5.42, A1 = 7.15, UC = 0.775, q = row(WING, 6.3, false);
      const [r0] = bd.skin(W, [X2, A0], FJ, 1, wTagL, zs(X2), null, s > 0);
      bd.capSolid(r0, [-s, 0, 0], 121 + s); bd.fibres(r0, [-s, 0, 0], 8, 0.16, 131 + s);
      bd.skin(W, [A0, 6.0, 6.6, A1], foilJs(0, UC), 1, wTagL, null, null, s > 0);
      bd.skin(W, cuts(WX, A1, XT), FJ, 1, wTagL, null, null, s > 0);
      for (const [xa, xb] of [[A0, 6.0], [6.0, 6.6], [6.6, A1]]) bd.quad(W(xa, UC), W(xb, UC), W(xb, -UC), W(xa, -UC), 4, 1);
      for (const x of [A0, A1]) bd.quad(W(x, UC), W(x, 1), W(x, -1), W(x, -UC), 4, 0);
      const outP = add({ name: 'outer' + nm, mass: 7, c: [s * 6.3, q[2], lerp(q[0], q[1], 0.40)], dim: [2.4, q[3], 0.38], area: 0.95, axis: 1, wing: true, geo: bd.geo(),
        pts: P6(X2 + 0.08, 7.6), seg: [s * X2, 0.29, 0.84, s * 7.6, 0.42, 0.74, 0.07] });
      const ab = builder();
      for (const sg of [1, -1]) ab.skin((x, p) => W(x, sg * p), [A0 + 0.01, 6.0, 6.6, A1 - 0.01], [UC + 0.005, 0.86, 0.93, 0.999], 1, (x, p) => [sg * p, x], null, null, (s < 0) !== (sg < 0));
      for (const [xa, xb] of [[A0 + 0.01, 6.0], [6.0, 6.6], [6.6, A1 - 0.01]]) ab.quad(W(xa, UC + 0.005), W(xb, UC + 0.005), W(xb, -UC - 0.005), W(xa, -UC - 0.005), 4, 1);
      const ail = add({ name: 'aileron' + nm, mass: 2, c: [s * 6.28, q[2], lerp(q[0], q[1], 0.88)], dim: [1.7, 0.03, 0.1], area: 0.2, axis: 1, geo: ab.geo(),
        pts: [wp(A0 + 0.05, 0.8), wp(A1 - 0.05, 0.8), wp(A0 + 0.05, 0.98), wp(A1 - 0.05, 0.98)], seg: null });
      const yAt = x => row(WING, x, false)[2], zAt = x => { const e = row(WING, x, false); return lerp(e[0], e[1], 0.4); };
      joints.push({ a: centre, b: inn, at: [s * XR, yAt(XR), zAt(XR)], bend: 1150, yield: 700, shear: 1500 }, { a: inn, b: mid, at: [s * X1, yAt(X1), zAt(X1)], bend: 480, yield: 300, shear: 900 },
        { a: mid, b: outP, at: [s * X2, yAt(X2), zAt(X2)], bend: 155, yield: 105, shear: 380 }, { a: outP, b: ail, at: [s * 6.28, yAt(6.28), lerp(q[0], q[1], UC)], bend: 26, yield: 22, shear: 40 });
    }
    // canopy: thin acrylic shell in a frame; it bursts into shards rather than lying about whole
    const c = builder();
    c.skin(canopyFn, span(CZ0, CZ1, 12), span(0.30, Math.PI - 0.30, 12), 4, () => [2, 0], null, null, true);
    const cg = c.geo(); cg.deleteAttribute('aS');
    const can = add({ name: 'canopy', mass: 7, c: [0, 0.32, 2.0], dim: [0.45, 0.25, 1.7], area: 0.6, axis: 1, glass: true, geo: cg,
      pts: [[0, 0.38, 2.0, 0.1], [0, 0.2, 2.8, 0.05], [0, 0.25, 1.2, 0.05]], seg: null });
    joints.push({ a: pod, b: can, at: [0, 0.2, 2.0], bend: 34, yield: 99, shear: 62 });
    const wb = builder(); wheelInto(wb, -0.150, 0.55);
    const wh = add({ name: 'wheel', mass: 6, c: [0, -0.15, 0.55], dim: [0.12, 0.33, 0.33], area: 0.05, geo: wb.geo(), pts: [[0, -0.15, 0.55, 0.165]], seg: null });
    joints.push({ a: centre, b: wh, at: [0, -0.02, 0.55], bend: 900, yield: 1e9, shear: 1500 });
    return { pieces: out, joints };
  }
  return { buildIntact, buildPieces, paint, glass, shard, flex, updateEnv, wing, rng, WING, row, builder };
})();
function buildGlider() { return AIRFRAME.buildIntact(); }


// world.js — low-poly alpine environment for DRIFT, matching the concept art:
// snow-capped ranges flanking a green valley, a meandering river that widens
// into lakes, faceted terrain, instanced pines, drifting low-poly clouds,
// bright blue gradient sky. Chunk-streamed along +Z, analytic height function.
//
