  // ============================================================
  // SKY (v0.26.0) — no air, so no haze and no blue: black space, a
  // full star field in one draw call, and a half-lit Earth.
  // ============================================================
  scene.background = new THREE.Color(0x000000);
  // Fog is art, not air: it only takes the far wall down a little so
  // distance reads. Drawn after tone mapping, so this hex is what shows.
  scene.fog.color.setHex(0x101114); scene.fog.near = 120; scene.fog.far = 620;
  if (scene.fog._wreck === undefined) scene.fog._wreck = false;     // stops frame() resetting it on the first frame

  // ── Earth: 512×256 (Earth is ~170 px wide on a phone) equirectangular, continents from coarse outlines
  // roughened with noise, then weather drawn on top. rgb = surface,
  // a = cloud. The shader lights it, so the night side is truly dark.
  function makeEarthTexture() {
    const W = 512, H = 256, wk = W / 1024, dice = (s) => () => (s = s * 16807 % 2147483647) / 2147483647, rnd = dice(90210);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.filter = 'blur(1.3px)';
    // lon, lat pairs
    [[-17,15,-16,21,-10,30,-6,35,3,37,11,37,11,33,20,31,31,31,34,28,38,19,43,12,51,12,48,5,41,-2,39,-8,40,-15,35,-20,35,-25,32,-28,27,-34,19,-35,15,-27,12,-17,13,-8,9,-1,9,4,4,6,-4,5,-8,4,-13,9],
     [44,-25,47,-25,50,-15,49,-12,44,-17],
     [-9,37,-9,43,-1,44,-4,48,2,51,8,54,9,57,12,55,20,55,24,60,28,60,22,61,24,66,18,63,17,57,12,57,5,59,6,63,15,69,28,71,42,67,55,68,68,69,75,73,90,75,105,77,115,74,140,73,160,70,180,69,180,65,170,60,163,60,162,56,157,51,155,58,143,59,135,54,141,48,132,43,127,39,129,35,126,35,122,39,118,38,122,31,118,24,108,21,109,13,105,9,100,13,103,2,98,8,97,17,91,22,87,21,80,15,79,9,76,9,73,17,71,21,66,25,57,26,50,30,57,24,59,22,54,17,44,12,39,21,35,29,36,36,28,37,26,40,30,41,40,41,37,46,31,46,28,42,23,40,22,37,19,41,14,45,18,40,16,38,12,42,8,44,3,43,0,39,-2,37,-6,36],
     [-5,50,1,51,0,54,-3,58,-6,57,-3,54], [130,31,136,34,140,35,142,40,145,44,141,45,139,38,132,34],
     [-168,66,-156,71,-130,70,-110,68,-95,70,-83,69,-94,59,-88,57,-80,52,-79,55,-78,62,-65,60,-56,52,-65,49,-61,46,-70,43,-75,38,-76,35,-81,31,-80,25,-83,29,-90,30,-97,27,-97,21,-91,18,-87,21,-88,16,-83,14,-82,9,-78,8,-84,10,-95,16,-106,20,-113,30,-109,24,-117,33,-124,41,-124,48,-133,56,-146,61,-158,57,-165,55,-160,60],
     [-73,78,-60,82,-32,83,-18,79,-22,70,-40,65,-44,60,-52,65,-55,71],
     [-78,8,-72,12,-62,10,-51,4,-44,-2,-35,-6,-39,-14,-41,-22,-48,-27,-54,-34,-58,-38,-65,-42,-66,-48,-69,-54,-74,-51,-73,-38,-70,-20,-76,-14,-81,-5,-80,1],
     [114,-22,122,-17,130,-12,136,-12,136,-16,141,-12,146,-19,153,-26,150,-37,144,-39,138,-34,131,-31,120,-34,115,-34],
     [95,5,104,-3,106,-6,100,0], [109,1,117,6,119,1,115,-4,110,-2], [131,-1,141,-3,150,-10,141,-9], [172,-35,178,-38,174,-41,168,-46,171,-43],
     [-180,-90,-180,-78,-150,-76,-100,-73,-75,-72,-58,-63,-62,-74,-30,-77,0,-70,40,-68,80,-67,110,-66,140,-66,170,-72,180,-78,180,-90]]
      .forEach(p => { x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo((p[i] + 180) / 360 * W, (90 - p[i + 1]) / 180 * H); x.fill(); });
    const land = x.getImageData(0, 0, W, H).data;
    // tiling (in u) noise lattices
    const lat = (cx, cy) => { const L = new Float32Array(cx * (cy + 1)); for (let i = 0; i < L.length; i++) L[i] = rnd();
      return (u, v) => { u = ((u % 1) + 1) % 1 * cx; v = Math.min(0.9999, Math.max(0, v)) * cy; const i = u | 0, j = v | 0; let f = u - i, g = v - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
        const i1 = (i + 1) % cx, a = L[j * cx + i], b = L[j * cx + i1], d = L[(j + 1) * cx + i], e = L[(j + 1) * cx + i1]; return (a + (b - a) * f) * (1 - g) + (d + (e - d) * f) * g; }; };
    const n8 = lat(10, 6), n16 = lat(22, 13), n40 = lat(52, 30), n90 = lat(118, 66), n200 = lat(260, 140);
    const swirls = []; for (let i = 0; i < 11; i++) { const s = rnd() < 0.5 ? -1 : 1; swirls.push([rnd(), 0.5 + s * (0.16 + rnd() * 0.17), 0.022 + rnd() * 0.03, s * (2.2 + rnd() * 2)]); }
    const d = new Uint8Array(W * H * 4), ss = (a, b, t) => { t = (t - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
    for (let j = 0; j < H; j++) { const v = j / H, la = Math.abs(90 - v * 180);
      for (let i = 0; i < W; i++) { const u = i / W, o = ((H - 1 - j) * W + i) * 4;
        const a = n40(u, v), b = n90(u, v), e = n200(u, v), q = n16(u, v);
        // coastline: outline pushed about by noise
        const wx = (i + ((a - 0.5) * 13 + (b - 0.5) * 7) * wk + W) % W | 0, wy = Math.min(H - 1, Math.max(0, j + ((q - 0.5) * 9 + (e - 0.5) * 5) * wk)) | 0;
        const L = ss(0.35, 0.65, land[(wy * W + wx) * 4] / 255);
        const ice = ss(66, 76, la + (a - 0.5) * 14) , dry = ss(0.30, 0.62, 1 - Math.abs(la - 23) / 19 + (q - 0.5) * 1.3 + (a - 0.5) * 0.5);
        let r = 0.012 + 0.012 * a, g = 0.045 + 0.03 * a, bl = 0.155 + 0.05 * q;                          // ocean
        const lr = 0.050 + 0.17 * dry + 0.05 * b, lg = 0.066 + 0.090 * dry + 0.035 * b, lb = 0.030 + 0.045 * dry + 0.02 * e;
        r += (lr - r) * L; g += (lg - g) * L; bl += (lb - bl) * L;
        const ik = ice * Math.max(L, ss(74, 80, la)); r += (0.62 - r) * ik; g += (0.66 - g) * ik; bl += (0.70 - bl) * ik;
        // weather: stretched, sheared bands, wound up round a few storms
        let cu = u, cv = v, eye = 0;
        for (const s of swirls) { let dx = cu - s[0]; dx -= Math.round(dx); dx *= 2 * Math.cos((0.5 - s[1]) * 3.1416); const dy = cv - s[1], rr = Math.sqrt(dx * dx + dy * dy) / s[2]; if (rr > 2) continue;
          const k = Math.pow(1 - rr / 2, 2), an = k * s[3] * 1.1, ca = Math.cos(an), sa = Math.sin(an); cu = s[0] + (dx * ca - dy * sa) * 0.5; cv = s[1] + dx * sa + dy * ca; eye += k * 0.07; }
        const sh = (n8(cu, cv) - 0.5) * 0.12;
        let cl = n8(cu + sh, cv * 1.1) * 0.17 + n16(cu + cv * 0.25, cv + sh) * 0.27 + n40(cu + cv * 0.4, cv + sh) * 0.27 + n90(cu + cv * 0.5, cv + sh) * 0.19 + n200(cu, cv) * 0.10;
        cl += 0.07 * Math.cos((la - 52) / 14) * (la > 25 ? 1 : 0) + 0.05 * Math.exp(-la * la / 60) - 0.09 * dry * L + eye;
        d[o] = Math.sqrt(r) * 255; d[o + 1] = Math.sqrt(g) * 255; d[o + 2] = Math.sqrt(bl) * 255; d[o + 3] = ss(0.47, 0.72, cl) * (0.75 + 0.25 * n90(cu * 2, cv)) * 255;
      } }
    const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  const mn_earthVS = `varying vec2 vUv; varying vec3 vN, vV;
    void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
  const mn_sunU = { value: new THREE.Vector3(1, Math.tan(17 * Math.PI / 180), 0).normalize() };
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(35, 64, 40),
    new THREE.ShaderMaterial({
      uniforms: { map: { value: makeEarthTexture() }, sun: mn_sunU }, vertexShader: mn_earthVS,
      fragmentShader: `uniform sampler2D map; uniform vec3 sun; varying vec2 vUv; varying vec3 vN, vV;
        void main(){ vec3 n = normalize(vN), v = normalize(vV); float mu = dot(n, sun), nv = max(dot(n, v), 0.0);
          vec4 t = texture2D(map, vUv); vec3 surf = t.rgb * t.rgb;
          float day = smoothstep(-0.08, 0.22, mu) * (0.25 + 0.75 * max(mu, 0.0));
          float sea = smoothstep(0.02, 0.10, surf.b - surf.r);
          float glint = pow(max(dot(n, normalize(sun + v)), 0.0), 40.0) * sea * (1.0 - t.a) * 0.35;
          vec3 dusk = mix(vec3(1.0, 0.72, 0.55), vec3(1.0), smoothstep(-0.02, 0.34, mu));
          vec3 col = mix(surf * 1.9, vec3(0.86, 0.88, 0.92), t.a * 0.92) * day * dusk + glint * vec3(1.0, 0.9, 0.75);
          float rim = pow(1.0 - nv, 2.6);
          col = mix(col, vec3(0.20, 0.46, 1.05) * smoothstep(-0.18, 0.45, mu), rim * 0.75);      // air, seen edge-on
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` })
  );
  earth.position.set(-220, 110, -680);
  earth.rotation.set(0.38, 3.55, 0);          // tilt stays put; frame() turns it about y
  scene.add(earth);
  const mn_air = new THREE.Mesh(new THREE.SphereGeometry(36.5, 64, 40), new THREE.ShaderMaterial({
    uniforms: { sun: mn_sunU }, vertexShader: mn_earthVS, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    fragmentShader: `uniform vec3 sun; varying vec3 vN, vV; void main(){ vec3 n = normalize(vN); float e = max(-dot(n, normalize(vV)), 0.0);
      float k = smoothstep(0.0, 0.284, e); gl_FragColor = vec4(vec3(0.16, 0.42, 1.0) * k * k * 0.75 * smoothstep(-0.15, 0.5, dot(n, sun)), 1.0); }` }));
  mn_air.position.copy(earth.position); mn_air.name = 'earth-air'; scene.add(mn_air);

  // ── Stars: one Points, pinned to infinity (no parallax, never clipped).
  // Every star is at least 1.6 device pixels wide with soft edges, so none
  // drops between pixels and twinkles. Faint ones are dim, not small.
  (function () {
    const N = 5200, P = new Float32Array(N * 3), C = new Float32Array(N * 3), S = new Float32Array(N); let s = 777;
    const r = () => (s = s * 16807 % 2147483647) / 2147483647, g = () => (r() + r() + r() - 1.5) / 1.5;
    const band = new THREE.Vector3(0.45, 0.62, 0.64).normalize(), v = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      do { v.set(g(), g(), g()); } while (v.lengthSq() < 0.01); v.normalize();
      if (i < N * 0.42) v.addScaledVector(band, -v.dot(band) * (0.72 + 0.26 * r())).normalize();   // a loose Milky Way
      if (v.y < -0.12) v.y = -v.y;                                                                   // nothing wasted under the ground
      P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
      const m = Math.pow(r(), 9), b = 0.28 + 0.46 * r() * r() + 0.9 * m, t = r();                    // few bright, many faint
      const c = t < 0.16 ? [1, 0.80, 0.60] : t < 0.42 ? [0.72, 0.84, 1] : [1, 0.98, 0.95];
      C[i * 3] = c[0] * b; C[i * 3 + 1] = c[1] * b; C[i * 3 + 2] = c[2] * b; S[i] = 1.6 + 2.6 * m;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); geo.setAttribute('aS', new THREE.BufferAttribute(S, 1));
    const pts = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { pr: { value: renderer.getPixelRatio() } },
      vertexShader: `attribute vec3 color; attribute float aS; uniform float pr; varying vec3 vC; varying float vR;
        void main(){ vC = color; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); p.z = p.w * 0.999995; gl_Position = p; vR = max(aS * pr * 0.75, 1.6) + 1.0; gl_PointSize = vR; }`,
      fragmentShader: `varying vec3 vC; varying float vR; void main(){ float d = length(gl_PointCoord - 0.5) * vR; gl_FragColor = vec4(vC * smoothstep(vR * 0.5, vR * 0.5 - 1.3, d), 1.0); }` }));
    pts.frustumCulled = false; pts.name = 'stars'; pts.renderOrder = -1; scene.add(pts);
  })();
