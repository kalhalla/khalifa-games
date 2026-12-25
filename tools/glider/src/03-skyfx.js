// ---------- cirrus: one tiling texture of ice fibres for the sky dome ----------
// r = combed fibres, g = where they gather. Baked once, shared by every map.
const CIRRUS_TEX = (() => {
  const N = 256, d = new Uint8Array(N * N * 2);
  const h = (x, y, s) => { let v = Math.imul(x + s * 57, 374761393) ^ Math.imul(y + s * 131, 668265263); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  const vn = (u, v, fx, fy, s) => {                    // value noise, periodic in u,v ∈ [0,1)
    const x = u * fx, y = v * fy, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b);
    const X = n => ((n % fx) + fx) % fx, Y = n => ((n % fy) + fy) % fy;
    return (h(X(i), Y(j), s) * (1 - p) + h(X(i + 1), Y(j), s) * p) * (1 - q) + (h(X(i), Y(j + 1), s) * (1 - p) + h(X(i + 1), Y(j + 1), s) * p) * q;
  };
  for (let y = 0, o = 0; y < N; y++) for (let x = 0; x < N; x++, o += 2) {
    const u = x / N, v = y / N;
    const bend = (vn(u, v, 3, 3, 1) - 0.5) * 0.16 + (vn(u, v, 7, 6, 2) - 0.5) * 0.05, w = v + bend;
    const f = vn(u, w, 3, 22, 3) * 0.4 + vn(u, w, 6, 48, 4) * 0.33 + vn(u, w, 12, 100, 5) * 0.27;
    const g = vn(u + bend, v, 3, 4, 6) * 0.6 + vn(u, v + bend, 7, 8, 7) * 0.28 + vn(u, v, 15, 16, 8) * 0.12;
    d[o] = f * 255; d[o + 1] = g * 255;
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
  t.needsUpdate = true; return t;
})();
const CIRRUS_GLSL = (ATMO.high ? '\n#define CIRRUS_FULL\n' : '') + `
  uniform sampler2D uCirrus; uniform float uSkyT, uSunVis;
  // premultiplied ice cloud on a high plane; thin enough that the blue always shows through
  vec4 cirrus(vec3 d) {
    float y = d.y + 0.10; if (d.y < 0.015) return vec4(0.0);
    vec2 p = mat2(0.86, 0.51, -0.51, 0.86) * (d.xz / y);
    float drift = uSkyT / 3600.0;                      // whole tiles per wrap of the clock: no jump
    float gather = texture2D(uCirrus, p * 0.085 + vec2(drift * 2.0, 0.37)).g;
    if (gather < 0.30) return vec4(0.0);
    #ifdef CIRRUS_FULL
    float broad = texture2D(uCirrus, p * vec2(0.10, 0.16) + vec2(drift * 3.0, 0.0)).r;
    #else
    float broad = gather;                              // one read fewer on phones
    #endif
    float fine = texture2D(uCirrus, p * vec2(0.27, 0.43) + vec2(drift * 7.0, 0.21) + gather * 0.12).r;
    float a = smoothstep(0.30, 0.62, gather) * smoothstep(0.33, 0.70, broad * 0.5 + fine * 0.5);
    a *= smoothstep(0.03, 0.30, d.y) * 0.62;
    float s = max(dot(d, ATMO_SUN), 0.0);
    vec3 c = vec3(0.98, 0.97, 0.96) * (0.92 + 0.9 * pow(s, 12.0));
    return vec4(c * a, a);
  }`;

// ---------- soft things in the air: motes, lift streaks, thermal shimmer, birds ----------
// Shared, module-level materials (never recompiled on a map change). All of them
// take the haze like everything else, and all of them fade out at the lens.
const AIRFX = (() => {
  const uT = { value: 0 }, uPx = { value: 540 }, uWind = { value: new THREE.Vector3() }, uAssist = { value: 1 };
  const uHor = { value: new THREE.Color() };
  const hazeFrag = `
        gl_FragColor.rgb = atmoMix(gl_FragColor.rgb, atmoSky(normalize(vRay), uHor), atmoHaze(length(vRay)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>`;
  // Point sprites drawn as soft grains, stretched along their own motion on screen
  const grain = (body, col, extra) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, uniforms: { uT, uPx, uWind, uAssist, uHor },
    vertexShader: `
      uniform float uT, uPx, uAssist; uniform vec3 uWind; varying float vA; varying vec3 vRay; varying vec3 vDir; ${extra}
      void main() {
        vec3 p; vec3 mv = vec3(0.0, 0.001, 0.0); float size = 0.1, a = 1.0, len = 1.0;
        ${body}
        vec4 e = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * e;
        vRay = p - cameraPosition;
        vec4 e2 = projectionMatrix * (e + vec4(mat3(viewMatrix) * mv, 0.0));
        vec2 s = e2.xy / e2.w - gl_Position.xy / gl_Position.w; s.x *= projectionMatrix[1][1] / projectionMatrix[0][0];
        s = length(s) > 1e-5 ? normalize(s) : vec2(0.0, 1.0);
        float px = size * len * projectionMatrix[1][1] * uPx / max(-e.z, 0.1), w = px / len;
        float grow = max(1.0, 1.6 / w);                // never thinner than a pixel or so: trade width for opacity
        gl_PointSize = clamp(px * grow, 2.0, 40.0); vDir = vec3(s, len);
        vA = a / grow * smoothstep(2.0, 12.0, -e.z); if (vA < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: `varying float vA; varying vec3 vRay; varying vec3 vDir; uniform vec3 uHor;\n` + ATMO.skyGLSL + ATMO.hazeGLSL + `
      void main() {
        vec2 q = (gl_PointCoord - 0.5) * vec2(2.0, -2.0);
        vec2 r = vec2(dot(q, vec2(vDir.y, -vDir.x)) * vDir.z, dot(q, vDir.xy));
        float k = 1.0 - dot(r, r); if (k <= 0.0) discard;
        gl_FragColor = vec4(${col}, vA * k * k);` + hazeFrag + '\n}',
  });

  // seeds and dust carried up a thermal: position is a pure function of time
  const thermalMotes = grain(`
        float hgt = aSpan.y - aSpan.x, k = fract(aSeed.x + uT * (3.0 + 4.0 * aSeed.w) / hgt);
        float an = aSeed.y * 6.2832 + uT * (0.10 + 0.12 * aSeed.z) , r = sqrt(aSeed.z) * aAxis.z * (0.34 + 0.30 * k);
        p = vec3(aAxis.x + cos(an) * r, aSpan.x + k * hgt, aAxis.y + sin(an) * r);
        p += vec3(sin(uT * 0.9 + aSeed.y * 40.0), 0.0, cos(uT * 0.7 + aSeed.x * 40.0)) * 1.3;
        mv = vec3(-sin(an) * 0.4, 1.0, cos(an) * 0.4) * 0.6; len = 1.7; size = 0.20 + 0.22 * aSeed.w;
        float d = distance(p, cameraPosition);
        a = smoothstep(0.0, 0.08, k) * (1.0 - smoothstep(0.86, 1.0, k)) * (1.0 - smoothstep(190.0, 420.0, d)) * 0.62;
        a *= step(aSeed.w * 0.999, mix(0.34, 1.0, uAssist));   // without assist only a few are left to notice`,
    'vec3(1.0, 0.93, 0.78)', 'attribute vec4 aSeed; attribute vec3 aAxis; attribute vec2 aSpan;');
  const streaks = grain(`
        p = position; mv = vec3(uWind.x * 0.5, 7.5, uWind.z * 0.5) * 0.12; len = 5.0; size = 0.16;
        float d = distance(p, cameraPosition); a = aLife * (1.0 - smoothstep(200.0, 460.0, d)) * 0.5;`,
    'vec3(1.0, 0.97, 0.88)', 'attribute float aLife;');
  const motes = grain(`
        p = position; mv = vec3(uWind.x, 0.4, uWind.z) * 0.1; len = 1.6; size = 0.07 + 0.05 * fract(position.x * 0.37 + position.z * 0.71);
        float d = distance(p, cameraPosition); size = 0.09; a = (1.0 - smoothstep(35.0, 85.0, d)) * 0.42;`,
    'vec3(1.0, 0.96, 0.86)', '');

  // assist-mode column: a breath of warm, rising haze. A camera-facing sheet with a
  // gaussian profile, so there is no surface and no rim to see from any side.
  const column = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    uniforms: { uT, uHor, tN: { value: CIRRUS_TEX } },
    vertexShader: `
      uniform float uT; attribute vec3 aAxis; attribute vec3 aSpan; varying vec2 vQ; varying vec3 vRay; varying float vF, vP;
      void main() {
        vec2 to = cameraPosition.xz - aAxis.xy; float d = length(to); vec2 s = d > 0.01 ? vec2(-to.y, to.x) / d : vec2(1.0, 0.0);
        vQ = vec2(position.x, position.y); vP = aSpan.z;
        vec3 p = vec3(aAxis.x, mix(aSpan.x - 4.0, aSpan.y + 6.0, position.y), aAxis.y); p.xz += s * position.x * aAxis.z * 0.80;
        vRay = p - cameraPosition; vF = smoothstep(aAxis.z * 0.5, aAxis.z * 1.7, d) * (1.0 - smoothstep(620.0, 940.0, d));
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `uniform float uT; uniform vec3 uHor; uniform sampler2D tN; varying vec2 vQ; varying vec3 vRay; varying float vF, vP;\n` + ATMO.skyGLSL + ATMO.hazeGLSL + `
      void main() {
        float x = vQ.x + sin(vQ.y * 9.0 - uT * 0.5 + vP) * 0.05;
        float g = exp(-x * x * 5.5) - 0.0041;
        float n = texture2D(tN, vec2(vQ.y * 0.55 - uT * 0.022 + vP, x * 0.16 + vP * 0.7)).r;   // fibres combed upward
        float a = g * smoothstep(0.0, 0.16, vQ.y) * (1.0 - smoothstep(0.80, 1.0, vQ.y)) * (0.75 + 0.6 * smoothstep(0.30, 0.75, n)) * 0.27 * vF;
        if (a < 0.003) discard;
        gl_FragColor = vec4(1.0, 0.90, 0.68, a);` + hazeFrag + '\n}',
  });

  // birds: body, tail and two jointed wings; the beat lives in the vertex shader
  const birdGeo = (() => {
    const P = [], W = [], tri = (...v) => { for (const [x, y, z, w] of v) { P.push(x, y, z); W.push(w); } };
    tri([0, 0.05, 0.62, 0], [-0.11, 0, 0.1, 0], [0.11, 0, 0.1, 0]); tri([-0.11, 0, 0.1, 0], [0, 0.02, -0.5, 0], [0.11, 0, 0.1, 0]);
    tri([0, 0.02, -0.38, 0], [-0.22, 0.02, -0.82, 0], [0.22, 0.02, -0.82, 0]);
    for (const s of [-1, 1]) {
      const a = [s * 0.06, 0.02, 0.26, 0], b = [s * 0.06, 0.02, -0.18, 0], c = [s * 0.72, 0.02, 0.36, 0.45], d = [s * 0.72, 0.02, -0.12, 0.45], e = [s * 1.5, 0.02, 0.02, 1], f = [s * 1.3, 0.02, -0.2, 0.86];
      tri(a, b, c); tri(b, d, c); tri(c, d, e); tri(d, f, e);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(W, 1));
    return g;
  })();
  const bird = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, fog: false, uniforms: { uT, uHor },
    vertexShader: `
      uniform float uT; attribute float aW; attribute vec2 aBeat; varying vec3 vRay; varying float vUp;   // aBeat: phase, how much of the time it flaps
      void main() {
        float spell = smoothstep(1.0 - aBeat.y * 2.0, 1.25 - aBeat.y * 2.0, sin(uT * 0.45 + aBeat.x * 1.7));      // soar, then a few beats
        float ph = uT * 8.5 + aBeat.x, w = aW;
        vec3 p = position; float lift = mix(0.17, sin(ph - w * 1.1) * 0.62 + 0.08, spell);
        p.y += lift * w * w * 1.0 + lift * w * 0.55; p.x *= 1.0 - abs(lift) * w * 0.22;
        vec4 q = modelMatrix * instanceMatrix * vec4(p, 1.0); vRay = q.xyz - cameraPosition; vUp = w;
        gl_Position = projectionMatrix * viewMatrix * q;
      }`,
    fragmentShader: 'uniform vec3 uHor; varying vec3 vRay; varying float vUp;\n' + ATMO.skyGLSL + ATMO.hazeGLSL + `
      void main() { gl_FragColor = vec4(mix(vec3(0.035, 0.030, 0.028), vec3(0.075, 0.066, 0.058), vUp), 1.0);` + hazeFrag + '\n}',
  });
  return { uT, uPx, uWind, uAssist, uHor, thermalMotes, streaks, motes, column, birdGeo, bird };
})();


