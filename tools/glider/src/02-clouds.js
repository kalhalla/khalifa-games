// ============================================================================
// CLOUDS — the one sky every map shares: cumulus, their shadows, sun occlusion.
//
// Each cumulus is a small volume, ray-marched in its own box. Six shapes are
// baked once at boot into a 3D atlas holding a distance-like density field AND
// the light that reaches every voxel (the sun never moves, so the expensive
// part of cloud lighting is free at run time). The march happens in a small
// off-screen buffer; one full-screen draw then lays it into the scene with a
// real per-pixel depth, so hills and gliders occlude clouds at full resolution.
// Module-level on purpose: switching map swaps the cloud LIST, never a texture
// or a shader, so there is nothing to recompile mid-session.
// ============================================================================
const CLOUDS = (() => {
  const HIGH = ATMO.high, SUN = ATMO.sunDir;
  const VAR = 6, NX = 64, NY = 40, NZ = 64;            // atlas: VAR shapes stacked along y
  const Y0 = -0.07, YH = 0.93;                         // a shape's box: x,z in ±1, y in Y0..Y0+YH (0 = condensation level)
  const RANGE = HIGH ? 3500 : 2600;                    // metres; fully inside the haze by then
  const DTX = 1800, DTZ = 2100;                        // the decorative field repeats on this lattice (each tile varied)
  const MAXI = 400;
  const rngOf = a => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hash3 = (a, b, c) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483647 - 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  // ---------- boot: tiling billow noise ------------------------------------
  const N = 64;
  const billow = (() => {                              // inverted Worley, three octaves from one table
    const C = 4, S = N / C, rng = rngOf(90210), pt = new Float32Array(C * C * C * 3), w = new Float32Array(N * N * N);
    for (let i = 0; i < pt.length; i++) pt[i] = rng() * S;
    for (let z = 0, o = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, o++) {
      const cx = (x / S) | 0, cy = (y / S) | 0, cz = (z / S) | 0; let m = 1e9;
      for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
        const q = ((((cz + k) & 3) * C + ((cy + j) & 3)) * C + ((cx + i) & 3)) * 3;
        const dx = (cx + i) * S + pt[q] - x, dy = (cy + j) * S + pt[q + 1] - y, dz = (cz + k) * S + pt[q + 2] - z, d = dx * dx + dy * dy + dz * dz;
        if (d < m) m = d;
      }
      w[o] = Math.max(0, 1 - Math.sqrt(m) / (S * 0.95));
    }
    const at = (x, y, z) => w[((z & 63) * N + (y & 63)) * N + (x & 63)];
    const out = new Uint8Array(N * N * N);
    const W = 6.283185 / N, sw = (a, b) => Math.sin(a * W + b);
    for (let z = 0, o = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x0 = 0; x0 < N; x0++, o++) {
      const x = Math.round(x0 + 3.4 * sw(y * 2, z * W) + 1.6 * sw(z * 5 + y, 1.3)), Y = Math.round(y + 2.2 * sw(x0 * 3, 2.1) + 1.4 * sw(z * 4, x0 * W)); pack(o, x, Y, z);
    }
    function pack(o, x, y, z) { out[o] = 255 * Math.min(1, (w[o] * 0.52 + at(x * 2 + 9, y * 2 + 23, z * 2 + 5) * 0.31 + at(x * 4 + 31, y * 4 + 3, z * 4 + 17) * 0.17) * 1.35); }
    return out;
  })();
  const noiseTex = new THREE.Data3DTexture(billow, N, N, N);
  noiseTex.format = THREE.RedFormat; noiseTex.wrapS = noiseTex.wrapT = noiseTex.wrapR = THREE.RepeatWrapping;
  noiseTex.magFilter = THREE.LinearFilter; noiseTex.minFilter = THREE.LinearMipmapLinearFilter; noiseTex.generateMipmaps = true;
  noiseTex.unpackAlignment = 1; noiseTex.needsUpdate = true;

  // ---------- boot: the six shapes ------------------------------------------
  // r = 0.5 + distance to surface / 0.2, g = sun transmittance^¼, b = open-sky light
  const SHN = 64, shadowPix = new Uint8Array(SHN * SHN * VAR);      // each shape's sun-projected shadow
  const shapeTex = (() => {
    const data = new Uint8Array(NX * NY * NZ * VAR * 4), f = new Float32Array(NX * NY * NZ);
    const dx = 2 / NX, dy = YH / NY, BAND = 0.1;
    let T = new Float32Array(NX * NZ), T2 = new Float32Array(NX * NZ), A = new Float32Array(NX * NZ), A2 = new Float32Array(NX * NZ);
    const noiseAt = (x, y, z) => billow[(((z | 0) & 63) * N + ((y | 0) & 63)) * N + ((x | 0) & 63)] / 255;
    // (small functions on purpose: the JIT compiles these once instead of re-entering one huge closure)
    function carve(f, v) {
      for (let z = 0, o = 0; z < NZ; z++) for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++, o++) {
        let d = f[o]; if (d <= -0.99) continue;
        const wy = (y + 0.5) * dy + Y0;
        d += (noiseAt(x * 1.7 + v * 13, y * 1.7, z * 1.7) - 0.45) * 0.1;
        const base = wy + (noiseAt(x * 0.8, 7, z * 0.8 + v * 19) - 0.4) * 0.022;  // condensation level: flat, barely sagging
        f[o] = Math.min(d, base * 2.6);
      }
    }
      const kx = SUN.x / SUN.y * dy / dx, kz = SUN.z / SUN.y * dy / dx, SIG = 14 * dy;
      // the sun ray leaves every voxel of a slice at the same fraction, so the four weights are constant
      const fx = Math.floor(kx), fz = Math.floor(kz), u = kx - fx, w = kz - fz, w00 = (1 - u) * (1 - w), w10 = u * (1 - w), w01 = (1 - u) * w, w11 = u * w;
    function sweep(f, T, T2, A, A2, y, base) {
        for (let z = 0; z < NZ; z++) {
          const za = Math.min(NZ - 1, Math.max(0, z + fz)) * NX, zb = Math.min(NZ - 1, Math.max(0, z + fz + 1)) * NX, zu = Math.max(0, z - 2) * NX, zd = Math.min(NZ - 1, z + 2) * NX, zz = z * NX;
          let o = (z * NY + y) * NX, p = ((z * NY * VAR + base + y) * NX) * 4;
          for (let x = 0; x < NX; x++, o++, p += 4) {
            const xa = Math.min(NX - 1, Math.max(0, x + fx)), xb = Math.min(NX - 1, Math.max(0, x + fx + 1)), g = f[o];
            let t = T[za + xa] * w00 + T[za + xb] * w10 + T[zb + xa] * w01 + T[zb + xb] * w11;
            let a = (A[zz + (x < NX - 2 ? x + 2 : NX - 1)] + A[zz + (x > 1 ? x - 2 : 0)] + A[zd + x] + A[zu + x]) * 0.25;
            if (g > 0) { const dn = Math.min(1, g / 0.07) * SIG; t *= Math.exp(-dn / SUN.y); a *= Math.exp(-dn * 0.4); }
            T2[zz + x] = t; A2[zz + x] = a;
            data[p] = 255 * Math.min(1, Math.max(0, 0.5 + g / (2 * BAND)));
            data[p + 1] = 255 * Math.sqrt(Math.sqrt(t)); data[p + 2] = 255 * a;
          }
        }
    }
    for (let v = 0; v < VAR; v++) {
      const rng = rngOf(0x51ed + v * 7919), yaw = v * Math.PI / VAR + rng() * 0.4, ca = Math.cos(yaw), sa = Math.sin(yaw);
      f.fill(-1);
      const splat = (px, py, pz, r) => {
        const R = r + BAND, x0 = Math.max(0, ((px - R + 1) / dx) | 0), x1 = Math.min(NX - 1, ((px + R + 1) / dx) | 0),
          y0 = Math.max(0, ((py - R - Y0) / dy) | 0), y1 = Math.min(NY - 1, ((py + R - Y0) / dy) | 0),
          z0 = Math.max(0, ((pz - R + 1) / dx) | 0), z1 = Math.min(NZ - 1, ((pz + R + 1) / dx) | 0);
        for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) {
          const ez = (z + 0.5) * dx - 1 - pz, ey = (y + 0.5) * dy + Y0 - py, e2 = ez * ez + ey * ey;
          for (let x = x0, o = (z * NY + y) * NX + x0; x <= x1; x++, o++) {
            const ex = (x + 0.5) * dx - 1 - px, d = r - Math.sqrt(ex * ex + e2);
            if (d > f[o]) f[o] = d;
          }
        }
      };
      const cores = [], n = 9;
      for (let i = 0; i < n; i++) {                    // heap of cells along a ragged axis, tallest near the middle
        const t = (i / (n - 1)) * 2 - 1, mid = 1 - t * t, a = t * 0.60 + (rng() - 0.5) * 0.16, b = (rng() - 0.5) * (0.24 + 0.34 * mid);
        const r = 0.08 + (0.07 + 0.14 * rng()) * mid + rng() * 0.05;
        cores.push([a * ca - b * sa, r * 0.35 + mid * rng() * 0.12, a * sa + b * ca, r]);
      }
      for (let i = 0; i < 3; i++) {                    // rising towers
        const a = (rng() - 0.5) * 0.7, b = (rng() - 0.5) * 0.30, r = 0.11 + rng() * 0.10;
        cores.push([a * ca - b * sa, 0.3 + rng() * 0.2, a * sa + b * ca, r]);
      }
      for (const [x, y, z, r] of cores) {              // cauliflower: florets on cores, florets on florets
        splat(x, y, z, r);
        for (let k = 0; k < 7; k++) {
          const az = rng() * 6.283, sy = rng() * 1.15 - 0.15, h = Math.sqrt(Math.max(0, 1 - sy * sy)), r2 = r * (0.34 + rng() * 0.2);
          const X = x + Math.cos(az) * h * r * 0.85, Y = y + sy * r * 0.85, Z = z + Math.sin(az) * h * r * 0.85;
          splat(X, Y, Z, r2);
          for (let q = 0; q < 3; q++) {
            const a2 = rng() * 6.283, s2 = rng() * 1.1 - 0.1, h2 = Math.sqrt(Math.max(0, 1 - s2 * s2));
            splat(X + Math.cos(a2) * h2 * r2 * 0.8, Y + s2 * r2 * 0.8, Z + Math.sin(a2) * h2 * r2 * 0.8, r2 * 0.5);
          }
        }
      }
      carve(f, v);
      // light: sweep the volume top-down, carrying transmittance along the sun ray
      T.fill(1); A.fill(1);
      for (let y = NY - 1; y >= 0; y--) { sweep(f, T, T2, A, A2, y, v * NY); let s = T; T = T2; T2 = s; s = A; A = A2; A2 = s; }
      // after the sweep T holds the shadow on the plane of the base
      for (let z = 0; z < SHN; z++) for (let x = 0; x < SHN; x++) {
        const e = Math.min(x, z, SHN - 1 - x, SHN - 1 - z) / 5;        // must reach zero at the edge of the splat
        shadowPix[(v * SHN + z) * SHN + x] = 255 * (1 - T[((z * NZ / SHN) | 0) * NX + ((x * NX / SHN) | 0)]) * Math.min(1, e);
      }
    }
    const t = new THREE.Data3DTexture(data, NX, NY * VAR, NZ);
    t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
    return t;
  })();
  const shadowShape = new THREE.DataTexture(shadowPix, SHN, SHN * VAR, THREE.RedFormat);
  shadowShape.magFilter = shadowShape.minFilter = THREE.LinearFilter; shadowShape.unpackAlignment = 1; shadowShape.needsUpdate = true;

  // ---------- the march ------------------------------------------------------
  // buffer: r = sunlight scattered, g = skylight scattered, b = distance, a = opacity; all premultiplied
  const HF = THREE.HalfFloatType;
  // Two layers, split at SPLIT metres: each pixel of a layer has one depth, so a peak standing
  // between a near cloud and a far one is still in front of one and behind the other.
  const SPLIT = 1100;
  const mkRT = () => new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
  const mk = () => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAXI * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const layers = [0, 1].map(() => {
    const box = new THREE.InstancedBufferGeometry();
    const b = new THREE.BoxGeometry(2, 1, 2); b.translate(0, 0.5, 0);
    box.setIndex(b.index); box.setAttribute('position', b.attributes.position);
    const L = { rt: mkRT(), box, aPos: mk(), aSize: mk(), aLook: mk(), n: 0, mesh: null, comp: null };
    box.setAttribute('aPos', L.aPos); box.setAttribute('aSize', L.aSize); box.setAttribute('aLook', L.aLook); box.instanceCount = 0;
    return L;
  });
  const marchMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthTest: false, depthWrite: false, transparent: true, toneMapped: false,   // back faces: still there when the eye is inside
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { tShape: { value: shapeTex }, tNoise: { value: noiseTex }, uHeightTex: ATMO.uniforms.uHeightTex, uHeightRect: ATMO.uniforms.uHeightRect, uOrigin: ATMO.uniforms.uOrigin },
    vertexShader: `
      attribute vec4 aPos, aSize, aLook;               // xyz base centre, w variant | half width, height unit, wear, density | noise offset xyz, touches ground
      varying vec3 vW; flat varying vec4 vPos, vSize, vLook;
      void main() {
        vPos = aPos; vSize = aSize; vLook = aLook;
        vW = vec3(position.x * aSize.x, (position.y * ${YH.toFixed(3)} + ${Y0.toFixed(3)}) * aSize.y, position.z * aSize.x) + aPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
      }`,
    fragmentShader: `
      precision highp sampler3D;
      #define NS ${(1 / 118).toFixed(6)}
` + (HIGH ? '      #define RELIEF\n' : '') + `      uniform sampler3D tShape, tNoise;
      varying vec3 vW; flat varying vec4 vPos, vSize, vLook;
      ` + ATMO.groundGLSL + `
      const vec3 SUN = vec3(${SUN.toArray().map(n => n.toFixed(5)).join(',')});
      float hg(float c, float g) { float g2 = g * g; return (1.0 - g2) / pow(1.0 + g2 - 2.0 * g * c, 1.5); }
      void main() {
        vec3 rd = normalize(vW - cameraPosition), S = vec3(vSize.x, vSize.y, vSize.x), ro = (cameraPosition - vPos.xyz) / S, rl = rd / S;
        vec3 a = (vec3(-1.0, ${Y0.toFixed(3)}, -1.0) - ro) / rl, b = (vec3(1.0, ${(Y0 + YH).toFixed(3)}, 1.0) - ro) / rl;
        vec3 lo = min(a, b), hi = max(a, b);
        float t0 = max(max(lo.x, lo.y), max(lo.z, 0.0)), t1 = min(min(hi.x, hi.y), hi.z);
        if (t1 <= t0) discard;
        // fixed noise per pixel hides the step count; the upsample filter then smooths it away
        float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        float unit = vSize.x * 0.2, ds = max(unit * STEPMIN, t0 * 0.0065);   // one unit of field = this many metres; far clouds take coarser steps
        float c = dot(rd, SUN);
        // three orders of scattering: sharp forward lobe (silver lining), softer, near-isotropic
        float p1 = 0.55 * hg(c, 0.72) + 0.45 * hg(c, -0.12), p2 = hg(c, 0.32), p3 = 1.0;
        float t = t0 + ds * jit * 1.5, T = 1.0, sun = 0.0, amb = 0.0, dep = 0.0;
        float near = 1.0 - smoothstep(700.0, 1600.0, t0), relief = 1.0 - 0.4 * smoothstep(1400.0, 3000.0, t0);
        float lod = clamp(log2(max(t0, 1.0) / LODREF), 0.0, 4.0), wear = vSize.z;
        for (int i = 0; i < STEPS; i++) {
          if (t > t1 || T < 0.02) break;
          vec3 p = ro + rl * t;
          vec3 q = vec3(p.x * 0.5 + 0.5, (clamp((p.y - ${Y0.toFixed(3)}) / ${YH.toFixed(3)}, 0.0126, 0.9874) + vPos.w) / ${VAR}.0, p.z * 0.5 + 0.5);
          vec4 s = texture(tShape, q);
          float f = s.r - 0.5;                         // signed: >0 inside, ±0.5 = ±0.1 half-widths
          if (f > -0.34) {
            vec3 m = p * S;
            float n = textureLod(tNoise, m * NS + vLook.xyz, lod).r;
            #ifdef RELIEF
            float fine = max(near, clamp(wear * 9.0, 0.0, 1.0) * (1.0 - smoothstep(900.0, 1900.0, t0)));
            if (fine > 0.0) n += (textureLod(tNoise, m * NS * 3.7 + vLook.zxy, lod).r - 0.45) * (0.42 + 2.8 * max(wear, 0.0)) * fine;   // close up: another octave
            #else
            if (wear > 0.04 && t0 < 550.0) n += (textureLod(tNoise, m * NS * 3.7 + vLook.zxy, lod).r - 0.45) * 0.6;
            #endif
            float torn = clamp(wear * 7.0, 0.0, 1.0);    // 0 = a working cloud, 1 = a dying one
            // working clouds keep a clean-cut base; dying ones are eaten from every side
            float d = f - wear + (n - 0.5) * mix(0.80 * mix(0.45, 1.0, smoothstep(0.02, 0.16, p.y)), 1.45, torn);
            d = clamp(d * mix(11.0, 5.5, torn), 0.0, 1.0);
            d *= smoothstep(0.0, 34.0, t);             // never a wall at the lens
            if (vLook.w > 0.5) {
              vec2 g = atmoGround(cameraPosition.xz + rd.xz * t);
              float over = cameraPosition.y + rd.y * t - g.x;
              if (g.y > 0.5) { if (over < 0.0 && T < 0.97) break; d *= smoothstep(1.0, 32.0, over); }
            }
            if (d > 0.004) {
              float g1 = mix(s.g, sqrt(s.g), clamp(wear * 6.0, 0.0, 0.8)), g2 = g1 * g1, g4 = g2 * g2;
              float k = 1.0 - exp(-d * vSize.w * ds);
              // relief: is there more cloud a few metres sunward? lights each billow like a solid form
              #ifdef RELIEF
              float n2 = textureLod(tNoise, m * NS + vLook.xyz + SUN * 0.055, lod).r;
              float crev = clamp(0.74 + (n - n2) * 2.5 * relief + (n - 0.5) * 0.60, 0.22, 1.35);
              #else
              float crev = mix(0.55, 1.1, smoothstep(0.2, 0.75, n));           // folds between billows hold shade
              #endif
              float powder = mix(1.0, 0.72 + 0.28 * d, 0.5 - 0.5 * c);
              float L = (g4 * p1 * 0.70 + g2 * p2 * 0.26 + g1 * g1 * p3 * 0.13) * crev * powder;
              float up = clamp(p.y * 1.7, 0.0, 1.0);
              float base = mix(mix(0.60, 1.0, smoothstep(0.0, 0.30, p.y)), 1.12, torn);   // the dark flat bottom a pilot looks for
              sun += T * k * L * mix(base, 1.0, 0.4); amb += T * k * (s.b * 0.68 + 0.36 * (1.0 - up)) * base * mix(0.85, 1.05, n); dep += T * k * t;
              T *= 1.0 - k;
            }
            t += max(ds, (-f - 0.36) * unit * 0.6); ds *= 1.035;
          } else t += max(ds, (-f - 0.12) * unit);   // open air: the field says how far away the cloud is
        }
        float al = 1.0 - T; if (al < 0.004) discard;
        gl_FragColor = vec4(sun, amb, dep * 0.001, al);
      }`.replace(/STEPS/g, HIGH ? '72' : '30').replace('STEPMIN', HIGH ? '0.075' : '0.14').replace('LODREF', HIGH ? '800.0' : '420.0'),
  });
  const marchScene = new THREE.Scene(); marchScene.matrixWorldAutoUpdate = false;
  
  for (const L of layers) { L.mesh = new THREE.Mesh(L.box, marchMat); L.mesh.frustumCulled = false; marchScene.add(L.mesh); }

  // ---------- laying it into the scene ---------------------------------------
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const uTexel = { value: new THREE.Vector4() }, uHor = { value: new THREE.Color() }, uInv = { value: new THREE.Matrix4() }, uFwd = { value: new THREE.Vector3() };
  const compMat = tC => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { tC: { value: tC }, uTexel, uHor, uInv, uFwd },
    vertexShader: 'uniform mat4 uInv; varying vec2 vUv; varying vec3 vR; void main(){ vUv = position.xy * 0.5 + 0.5; vec4 p = uInv * vec4(position.xy, 1.0, 1.0); vR = p.xyz / p.w; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tC; uniform vec4 uTexel; uniform vec3 uHor, uFwd; varying vec2 vUv; varying vec3 vR; uniform mat4 projectionMatrix;
      ` + ATMO.skyGLSL + ATMO.hazeGLSL + `
` + (HIGH ? `      vec4 cubic(vec2 uv) {                            // Catmull-Rom from five bilinear taps: smooth like a filter, crisp like the source
        vec2 x = uv * uTexel.zw, i = floor(x - 0.5) + 0.5, f = x - i;
        vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f), w = w1 + w2;
        vec2 m = (i + w2 / w) * uTexel.xy, a = (i - 1.0) * uTexel.xy, b = (i + 2.0) * uTexel.xy;
        vec4 s = texture2D(tC, m) * (w.x * w.y) + texture2D(tC, vec2(a.x, m.y)) * (w0.x * w.y) + texture2D(tC, vec2(b.x, m.y)) * (w3.x * w.y) + texture2D(tC, vec2(m.x, a.y)) * (w.x * w0.y) + texture2D(tC, vec2(m.x, b.y)) * (w.x * w3.y);
        return mix(max(s / (w.x * w.y + (w0.x + w3.x) * w.y + w.x * (w0.y + w3.y)), 0.0), texture2D(tC, uv), 0.45);
      }` : `      vec4 cubic(vec2 uv) {                            // B-spline from four taps: phones march a coarser buffer, so filter harder
        vec2 x = uv * uTexel.zw - 0.5, i = floor(x), f = x - i, f2 = f * f, f3 = f2 * f;
        vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0, w3 = f3 / 6.0, w2 = 1.0 - w0 - w1 - w3;
        vec2 g0 = w0 + w1, g1 = w2 + w3, a = (i - 0.5 + w1 / g0) * uTexel.xy, b = (i + 1.5 + w3 / g1) * uTexel.xy;
        return (texture2D(tC, a) * g0.x + texture2D(tC, vec2(b.x, a.y)) * g1.x) * g0.y + (texture2D(tC, vec2(a.x, b.y)) * g0.x + texture2D(tC, b) * g1.x) * g1.y;
      }`) + `
      void main() {
        if (texture2D(tC, vUv).a == 0.0) discard;      // most of the screen leaves here, after one read
        vec4 c = cubic(vUv); if (c.a < 0.006) discard;
        vec3 rd = normalize(vR); float d = c.b / c.a * 1000.0;
        vec3 col = (vec3(1.0, 0.92, 0.80) * (c.r * 1.95) + mix(vec3(0.42, 0.50, 0.63), uHor, 0.3) * (c.g * 1.00)) / c.a;
        col = atmoMix(col, atmoSky(rd, uHor), atmoHaze(d));
        float z = -max(d * dot(rd, uFwd), 0.6);
        gl_FragDepth = clamp((projectionMatrix[2][2] * z + projectionMatrix[3][2]) / -z * 0.5 + 0.5, 0.0, 1.0);
        gl_FragColor = vec4(col, min(c.a * 1.03, 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  layers.forEach((L, i) => { L.comp = new THREE.Mesh(tri, compMat(L.rt.texture)); L.comp.frustumCulled = false; L.comp.renderOrder = -0.6 + i * 0.1; });   // over the water (-1), under rings, canopy and dust (0)

  // ---------- cloud shadows on the land and sea -------------------------------
  // A world-anchored 5 km map, redrawn a few times a second. Shapes darken by MIN
  // blending: two clouds over one field are no darker than one.
  const SPAN = 5120, SH = HIGH ? 512 : 256, FLOOR = 0.36;
  const shRT = new THREE.WebGLRenderTarget(SH, SH, { depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
  const quad = new THREE.InstancedBufferGeometry();
  quad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); quad.setIndex([0, 1, 2, 0, 2, 3]);
  const sPos = mk(), sLook = mk(); quad.setAttribute('aPos', sPos); quad.setAttribute('aLook', sLook); quad.instanceCount = 0;
  const shMat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, transparent: true, toneMapped: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.MinEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    uniforms: { tS: { value: shadowShape } },
    vertexShader: 'attribute vec4 aPos, aLook; varying vec2 vUv; varying float vS; void main(){ vUv = vec2(position.x * 0.5 + 0.5, (clamp(position.y * 0.5 + 0.5, 0.01, 0.99) + aLook.x) / ' + VAR + '.0); vS = aLook.y; gl_Position = vec4(aPos.xy + position.xy * aPos.zw, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D tS; varying vec2 vUv; varying float vS; void main(){ float s = smoothstep(0.02, 0.85, texture2D(tS, vUv).r) * vS; gl_FragColor = vec4(vec3(1.0 - ' + (1 - FLOOR).toFixed(2) + ' * s), 1.0); }',
  });
  const shScene = new THREE.Scene(), shMesh = new THREE.Mesh(quad, shMat); shMesh.frustumCulled = false; shScene.add(shMesh);
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // ---------- the list of clouds -----------------------------------------------
  const self = { caps: [], deco: [], ox: 0, oz: 0, time: 0, sunVis: { value: 1 }, height: null, noiseTex };
  self.reset = (deco, height, horizon, wind) => { const wl = wind ? Math.hypot(wind.x, wind.z) : 0; wx = wl ? wind.x / wl : 1; wz = wl ? wind.z / wl : 0; self.deco = deco; self.caps = []; self.ox = self.oz = 0; self.height = height; uHor.value.copy(horizon); shAge = 1e9; };
  let shAge = 1e9;
  // visible set, structure of arrays; `ord` is kept between frames so the sort is nearly free
  const F = 12, L = new Float32Array(MAXI * F), D = new Float32Array(MAXI), ord = new Uint16Array(MAXI);
  let cnt = 0, vis = 0;
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), sph = new THREE.Sphere(), cp = new THREE.Vector3(), col0 = new THREE.Color(), sz = new THREE.Vector2();
  function push(x, y, z, half, h, variant, wear, sigma, ph, fade, ground) {
    if (cnt >= MAXI) return;
    const o = cnt++ * F;
    L[o] = x; L[o + 1] = y; L[o + 2] = z; L[o + 3] = variant; L[o + 4] = half; L[o + 5] = h; L[o + 6] = wear; L[o + 7] = sigma;
    L[o + 8] = (ph * 0.37) % 1; L[o + 9] = ph; L[o + 10] = (ph * 0.73) % 1; L[o + 11] = ground;
  }
  // does any terrain near this cloud reach its base? (then the march must look at the ground)
  function touches(x, y, z, r) {
    if (!self.height) return 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (self.height(x + i * r * 0.7, z + j * r * 0.7) > y - 36) return 1;
    return 0;
  }
  // where the day is working: streets along the wind, broken by broad blue holes. 0..1
  let wx = 1, wz = 0;
  const STREET = 1250, LEVEL = 330;
  const across = (x, z) => x * -wz + z * wx + 210 * Math.sin((x * wx + z * wz) / 830 + 0.7);
  const weather = (x, z) => {
    const st = 0.5 + 0.5 * Math.cos(across(x, z) / STREET * 6.2832);
    const pa = 0.5 + 0.25 * Math.sin(x / 1130 + 1.9 + Math.sin(z / 1710)) + 0.25 * Math.sin(z / 940 - x / 2300 + 4.1);
    return Math.min(1, Math.max(0, (0.25 + 0.75 * st) * (0.1 + 1.25 * pa)));
  };
  function gather(px, pz) {
    cnt = 0; const t = self.time;
    // thermal caps: crisp, dark-based, their billows climbing
    for (const c of self.caps) {
      const x = c.x - self.ox, z = c.z - self.oz, d = Math.hypot(x - px, z - pz); if (d > RANGE) continue;
      const far = ss(RANGE * 0.8, RANGE, d);
      const pulse = Math.sin(t * 0.045 + c.phase * 3.1);
      if (c.ground < 0) c.ground = touches(x, c.y, z, c.half);
      // Near by, a cap is exactly the thermal's own size and height. Far off it takes its place in
      // the weather: scraps in the gaps, congested heads in the streets, all on one level.
      const k = ss(1000, 2100, d); let m = 1, y = c.y;
      if (k > 0) { if (c.w < 0) c.w = weather(c.x, c.z); m = 1 + k * (0.42 + 1.35 * c.w * c.w - 1); y += k * (Math.max(LEVEL, c.y - 90) - c.y); }
      push(x, y, z, c.half * m, c.h * m * (1 + 0.06 * pulse) * (1 + k * 0.35 * (c.w - 0.4)), c.variant, -0.05 - 0.03 * pulse + far * 0.75, 0.085, (c.phase * 0.159 + 7 - (t * 0.011) % 1) % 1, 0, c.ground);
    }
    // drifting scenery: worn, thin, ragged; an endless lattice whose home tile is the seeded layout
    for (let i = 0; i < self.deco.length; i++) {
      const c = self.deco[i], bx = c.x + c.drift * t - self.ox, bz = c.z - self.oz;
      const i0 = Math.ceil((px - RANGE - bx) / DTX), i1 = Math.floor((px + RANGE - bx) / DTX), j0 = Math.ceil((pz - RANGE - bz) / DTZ), j1 = Math.floor((pz + RANGE - bz) / DTZ);
      for (let a = i0; a <= i1; a++) for (let b = j0; b <= j1; b++) {
        let x = bx + a * DTX, z = bz + b * DTZ, y = c.y, half = c.half, v = c.variant, ph = c.phase, tall = 1;
        if (a | b) {                                   // other tiles: same recipe, own dice, sorted by the weather
          const h = hash3(i + 1, a, b), u = (h & 255) / 255, w = ((h >>> 8) & 255) / 255, q = ((h >>> 16) & 255) / 255;
          let gx = c.x + a * DTX + (u - 0.5) * 700, gz = c.z + b * DTZ + (w - 0.5) * 700;
          const s0 = across(gx, gz), pull = (Math.round(s0 / STREET) * STREET - s0) * 0.62;      // gather under the nearest street
          gx -= wz * pull; gz += wx * pull;
          const W = weather(gx, gz); if (W < 0.22 + 0.4 * q) continue;
          x = gx + c.drift * t - self.ox; z = gz - self.oz;
          half *= w < 0.45 ? 0.32 + 0.5 * u : 0.7 + 1.1 * W * u; tall = 0.8 + 0.7 * W * w; y = LEVEL + (q - 0.5) * 24;
          v = (v + (h >>> 24)) % VAR; ph = (ph + w) % 1;
        }
        const d = Math.hypot(x - px, z - pz); if (d > RANGE) continue;
        const far = ss(RANGE * 0.8, RANGE, d), age = Math.sin(t * 0.03 + ph * 40);
        const g = d < 850 + half ? 1 : 0;
        push(x, y, z, half, half * tall * (0.62 + 0.2 * ph), v, 0.13 + 0.05 * age + far * 0.6, 0.068, (ph + (t * 0.004) % 1) % 1, 0, g);
      }
    }
  }
  function drawShadows(r, px, pz) {
    const tx = SPAN / SH, gx = Math.round((px + self.ox) / tx) * tx - self.ox - SPAN / 2, gz = Math.round((pz + self.oz) / tx) * tx - self.oz - SPAN / 2;
    const P = sPos.array, K = sLook.array;
    let n = 0;
    for (let i = 0; i < cnt; i++) {
      const o = i * F, y = L[o + 1], hw = L[o + 4];
      const x = L[o] - SUN.x * y / SUN.y, z = L[o + 2] - SUN.z * y / SUN.y;      // down the sun ray to y = 0
      const u = (x - gx) / SPAN * 2 - 1, w = (z - gz) / SPAN * 2 - 1, e = hw / SPAN * 2;
      const s = Math.max(0, 1 - Math.max(0, L[o + 6]) * 3.2); if (s <= 0 || Math.abs(u) > 1 + e || Math.abs(w) > 1 + e) continue;
      const k = n++ * 4; P[k] = u; P[k + 1] = w; P[k + 2] = P[k + 3] = e; K[k] = L[o + 3]; K[k + 1] = s;
    }
    quad.instanceCount = n; sPos.needsUpdate = sLook.needsUpdate = true;
    r.setRenderTarget(shRT); r.setClearColor(0xffffff, 1); r.clear(true, false, false); r.render(shScene, flat);
    ATMO.uniforms.uCloudSh.value = shRT.texture;
    ATMO.uniforms.uCloudShM.value.set(-gx / SPAN, -gz / SPAN, 1 / SPAN, 1 / SPAN);
  }
  function sunOcclusion() {                              // 1 = clear view of the sun from the eye
    let v = 1;
    for (let i = 0; i < cnt; i++) {
      const o = i * F, ax = (L[o] - cp.x) / L[o + 4], ay = (L[o + 1] + L[o + 5] * 0.3 - cp.y) / (L[o + 5] * 0.5), az = (L[o + 2] - cp.z) / L[o + 4];
      const bx = SUN.x / L[o + 4], by = SUN.y / (L[o + 5] * 0.5), bz = SUN.z / L[o + 4], k = Math.max(0, (ax * bx + ay * by + az * bz) / (bx * bx + by * by + bz * bz));
      const qx = ax - bx * k, qy = ay - by * k, qz = az - bz * k, q = (qx * qx + qy * qy + qz * qz) / 0.5;
      if (q < 1) v = Math.min(v, ss(0.25, 1, q));
    }
    return v;
  }

  // ---------- per frame, just before the main view is drawn --------------------
  self.update = (dt) => { self.time += dt; };
  self.rebase = (dx, dz) => { self.ox += dx; self.oz += dz; shAge = 1e9; };     // same frame, or shadows would sit 10 km away
  const MAXPX = HIGH ? 420000 : 76000;
  self.budget = 1;                                     // follows the adaptive resolution: clouds give way first on a struggling device
  let lastH = null;
  self.beforeRender = (r, camera) => {
    const H = ATMO.uniforms.uHeightTex.value; if (H !== lastH) { if (lastH) lastH.dispose(); lastH = H; }     // the old map's, now that ours are its only readers
    const old = r.getRenderTarget(), oa = r.getClearAlpha(); r.getClearColor(col0); r.getSize(sz);
    // buffer follows the CSS size, not the adaptive pixel ratio: no reallocation when resolution adapts
    const bu = Math.max(0.4, Math.ceil(self.budget * 4) / 4); let k = HIGH ? 0.6 : 0.55; k = Math.min(k, Math.sqrt(MAXPX / (sz.x * sz.y))) * Math.sqrt(bu);
    const w = Math.max(8, Math.round(sz.x * k)), h = Math.max(8, Math.round(sz.y * k));
    if (w !== layers[0].rt.width || h !== layers[0].rt.height) { for (const L of layers) L.rt.setSize(w, h); uTexel.value.set(1 / w, 1 / h, w, h); }
    camera.getWorldPosition(cp);
    gather(cp.x, cp.z);
    if (++shAge > 9) { shAge = 0; drawShadows(r, cp.x, cp.z); }
    self.sunVis.value += (sunOcclusion() - self.sunVis.value) * 0.08;
    // cull, sort far to near, upload
    fr.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    vis = 0;
    for (let i = 0; i < cnt; i++) {
      const o = i * F; sph.center.set(L[o], L[o + 1] + L[o + 5] * 0.4, L[o + 2]); sph.radius = L[o + 4] * 1.45;
      if (!fr.intersectsSphere(sph)) continue;
      const d = sph.center.distanceToSquared(cp); let j = vis++;
      while (j > 0 && D[j - 1] < d) { D[j] = D[j - 1]; ord[j] = ord[j - 1]; j--; }
      D[j] = d; ord[j] = i;
    }
    for (const l of layers) l.n = 0;
    for (let i = 0; i < vis; i++) {
      const o = ord[i] * F, l = layers[D[i] > SPLIT * SPLIT ? 0 : 1], q = l.n++ * 4;
      for (let e = 0; e < 4; e++) { l.aPos.array[q + e] = L[o + e]; l.aSize.array[q + e] = L[o + 4 + e]; l.aLook.array[q + e] = L[o + 8 + e]; }
    }
    r.setClearColor(0, 0);
    for (const l of layers) {
      l.box.instanceCount = l.n; l.comp.visible = l.n > 0; if (!l.n) continue;
      l.aPos.needsUpdate = l.aSize.needsUpdate = l.aLook.needsUpdate = true;
      for (const m of layers) m.mesh.visible = m === l;
      r.setRenderTarget(l.rt); r.clear(true, false, false); r.render(marchScene, camera);
    }
    r.setRenderTarget(old); r.setClearColor(col0, oa);
    uInv.value.copy(camera.projectionMatrixInverse); uInv.value.premultiply(pm.extractRotation(camera.matrixWorld)); uFwd.value.set(-camera.matrixWorld.elements[8], -camera.matrixWorld.elements[9], -camera.matrixWorld.elements[10]);
  };
  self.stats = () => ({ cnt, vis, near: layers[1].n, w: layers[0].rt.width, h: layers[0].rt.height, sunVis: self.sunVis.value });
  // one hook on the scene, so menu, pause, photo and flight all get the same sky
  self.install = scene => { for (const l of layers) scene.add(l.comp); const prev = scene.onBeforeRender; scene.onBeforeRender = function (r, s, c, t) { prev.call(this, r, s, c, t); self.beforeRender(r, c); }; };
  self.shapes = VAR;
  return self;
})();

