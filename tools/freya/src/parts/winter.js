/* ---------- the ground: ice you can see into, and snow the wind has been at. One field says how far every spot is from the bank and from the lying snow; both are painted from it, pixel by pixel ---------- */
const wst = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, WIND = -0.42, wdice = (q => () => (q = (q * 16807) % 2147483647) / 2147483647)(60611), wd = (a, b) => a + (b - a) * wdice();
const dataTex = (A, W, H, fmt = THREE.RGBAFormat) => { const t = new THREE.DataTexture(A, W, H, fmt); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = maxAniso; t.needsUpdate = true; return t; };
const tileNoise = (N, cx, cy, sd) => { const G = new Float32Array(cx * cy); for (let i = 0; i < G.length; i++) G[i] = vhash(i % cx + sd * 13.7, Math.floor(i / cx) + sd * 5.3); const o = new Float32Array(N * N), X = []; for (let i = 0; i < N; i++){ const x = i / N * cx, a = Math.floor(x), f = x - a; X.push([a % cx, (a + 1) % cx, f * f * f * (f * (f * 6 - 15) + 10)]); } for (let j = 0; j < N; j++){ const y = j / N * cy, b = Math.floor(y), f = y - b, s = f * f * f * (f * (f * 6 - 15) + 10), r0 = (b % cy) * cx, r1 = ((b + 1) % cy) * cx; for (let i = 0; i < N; i++){ const [a0, a1, u] = X[i], p = G[r0 + a0] + (G[r0 + a1] - G[r0 + a0]) * u, q = G[r1 + a0] + (G[r1 + a1] - G[r1 + a0]) * u; o[j * N + i] = p + (q - p) * s; } } return o; };
const snowTex = (() => { // rg: which way the snow leans, b: how high it lies, a: slow cloud, used for the depths of the ice
  const N = 512, L = [[3, 4, .42], [5, 9, .26], [9, 17, .15], [18, 30, .075], [36, 52, .035], [80, 90, .016]].map(([a, b, k], i) => [tileNoise(N, a, b, i + 1), k]), H = new Float32Array(N * N), wp = tileNoise(N, 4, 4, 21);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++){ const k = j * N + i, w = Math.round((wp[k] - .5) * 60), k2 = ((j + w + N) % N) * N + i; let h = 0; for (const [n, q] of L){ const v = n[k2]; h += q * (q > .2 ? v : 1 - Math.abs(2 * v - 1)); } H[k] = h; } // long soft backs with a sharper crest, as wind leaves them
  const C1 = tileNoise(N, 4, 4, 31), C2 = tileNoise(N, 9, 9, 32), C3 = tileNoise(N, 19, 19, 33), C4 = tileNoise(N, 41, 41, 34), A = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++){ const k = j * N + i, gx = H[j * N + (i + 1) % N] - H[j * N + (i + N - 1) % N], gz = H[((j + 1) % N) * N + i] - H[((j + N - 1) % N) * N + i]; A[k * 4] = clamp(128 - gx * 1900, 0, 255); A[k * 4 + 1] = clamp(128 - gz * 1900, 0, 255); A[k * 4 + 2] = clamp(H[k] * 270, 0, 255); A[k * 4 + 3] = 255 * clamp(C1[k] * .5 + C2[k] * .27 + C3[k] * .15 + C4[k] * .08, 0, 1); }
  return dataTex(A, N, N); })();
const iceTexture = (() => { // r: bubbles caught in the ice, g: frost and grain, b: weed and twigs drowned below
  const N = 1024, cv = () => { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, N, N); return x; }, wrap = (x, px, py, r, f) => { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]){ const a = px + ox, b = py + oy; if (a > -r && a < N + r && b > -r && b < N + r) f(a, b); } };
  const B = cv(); B.globalCompositeOperation = 'lighten'; const disc = (px, py, r, v, kind) => wrap(B, px, py, r + 2, (a, b) => { const g = B.createRadialGradient(a - r * .15, b - r * .2, 0, a, b, r), c = t => `rgb(${Math.round(255 * v * t)},0,0)`; if (kind === 2){ g.addColorStop(0, c(.12)); g.addColorStop(.62, c(.2)); g.addColorStop(.8, c(1)); g.addColorStop(1, c(0)); } else if (kind === 1){ g.addColorStop(0, c(.75)); g.addColorStop(.7, c(.9)); g.addColorStop(.86, c(1)); g.addColorStop(1, c(0)); } else { g.addColorStop(0, c(1)); g.addColorStop(.5, c(.8)); g.addColorStop(1, c(0)); } B.fillStyle = g; B.beginPath(); B.ellipse(a, b, r, r * .92, 0, 0, TAU); B.fill(); });
  for (let i = 0; i < 150; i++){ const cx = wd(0, N), cy = wd(0, N), n = 3 + Math.floor(wdice() * 16), sp = wd(12, 80), big = wdice(); for (let k = 0; k < n; k++){ const q = Math.pow(wdice(), 2.4), r = 1.1 + q * (big < .3 ? 11 : 5.5), a = wdice() * TAU, d = sp * Math.sqrt(wdice()); disc((cx + Math.cos(a) * d + N) % N, (cy + Math.sin(a) * d + N) % N, r, wd(.35, 1), r > 5 ? (wdice() < .35 ? 2 : 1) : 0); } } // clusters of every size, thickest where a spring rises
  for (let i = 0; i < 1500; i++) disc(wd(0, N), wd(0, N), wd(.7, 1.6), wd(.15, .6), 0);
  const T = cv(); T.lineCap = 'round'; const twig = (x, y, a, l, w, dp) => { for (let k = 0; k < l; k += 7){ a += wd(-.16, .16); const x2 = x + Math.cos(a) * 7, y2 = y + Math.sin(a) * 7; T.strokeStyle = `rgba(0,0,255,${dp ? .5 : .8})`; T.lineWidth = Math.max(.6, w * (1 - k / l * .8)); wrap(T, x, y, 12, (p, q) => { T.beginPath(); T.moveTo(p, q); T.lineTo(p + x2 - x, q + y2 - y); T.stroke(); }); x = x2; y = y2; if (dp < 3 && wdice() < .14) twig(x, y, a + (wdice() < .5 ? 1 : -1) * wd(.35, .95), (l - k) * wd(.35, .75), w * .62, dp + 1); } };
  for (let i = 0; i < 9; i++) twig(wd(0, N), wd(0, N), wdice() * TAU, wd(160, 420), wd(3, 6), 0);
  const F1 = tileNoise(N, 7, 7, 41), F2 = tileNoise(N, 23, 23, 42), F3 = tileNoise(N, 170, 170, 43), b = B.getImageData(0, 0, N, N).data, t = T.getImageData(0, 0, N, N).data, A = new Uint8Array(N * N * 4);
  for (let k = 0; k < N * N; k++){ const f = wst(.54, .8, F1[k] * .62 + F2[k] * .38), g = vhash(k % N, Math.floor(k / N)); A[k * 4] = b[k * 4]; A[k * 4 + 1] = 255 * clamp(f * (g > .62 ? .35 + .65 * F3[k] : .1) + (g > .996 ? .6 : 0), 0, 1); A[k * 4 + 2] = t[k * 4 + 2]; A[k * 4 + 3] = 255; }
  return dataTex(A, N, N); })();
const shelfTex = { value: null }, uSn = { value: snowTex }, uIc = { value: iceTexture }, uMir = { value: mirB.texture }, uMirK = { value: 0.5 }, uRes = postMat.uniforms.res, uTm = { value: 0 }, uAur = { value: 0 };
const GLFIELD = `uniform sampler2D uShelf, uSn, uIc, uMir; uniform float uMirK, uTm; uniform vec2 uRes; varying vec2 vGw;
  const mat2 WR = mat2(0.913, 0.408, -0.408, 0.913); // across and along the wind
  vec2 field(vec2 w){ return texture2D(uShelf, (w - vec2(-124.0, -970.0)) / vec2(316.0, 1050.0)).rg; }
  vec4 snowAt(vec2 w){ vec2 p = WR * w; vec4 a = texture2D(uSn, p / vec2(11.0, 15.0)), b = texture2D(uSn, p.yx / 41.0 + 0.37); vec2 n = ((a.xy - 0.502) * 1.15 + (b.yx - 0.502) * 1.25) * WR; return vec4(n, a.z * 0.6 + b.z * 0.4, b.w); }`;
const GLSNOW = `vec3 snowTint(vec4 q){ return mix(vec3(0.80, 0.82, 0.96), vec3(1.0, 0.985, 0.97), smoothstep(0.34, 0.66, q.z)); }`;
const fieldUniforms = sd => { sd.uniforms.uShelf = shelfTex; sd.uniforms.uSn = uSn; sd.uniforms.uIc = uIc; sd.uniforms.uMir = uMir; sd.uniforms.uMirK = uMirK; sd.uniforms.uTm = uTm; sd.uniforms.uRes = uRes; sd.vertexShader = 'varying vec2 vGw;\n' + sd.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n { vec4 q9 = vec4(position, 1.0);\n #ifdef USE_INSTANCING\n q9 = instanceMatrix * q9;\n #endif\n vGw = (modelMatrix * q9).xz; }'); };
const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 1500), new THREE.MeshPhongMaterial({ color: 0xffffff, specular: 0x000000, shininess: 30 }));
ground.material.onBeforeCompile = sd => { fieldUniforms(sd);
  sd.fragmentShader = GLFIELD + GLSNOW + `
    float gSnow; vec2 gLean; vec3 gGlow;
    float ln(float t, float c, float w){ return 1.0 - smoothstep(w * 0.3, w, abs(t - c)); }\n` + sd.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { vec2 w = vGw; vec3 V = normalize(cameraPosition - vec3(w.x, 0.0, w.y)); vec2 par = -V.xz / V.y; // par: how far sideways you see for every metre you look down
      float k = smoothstep(-46.0, -80.0, w.y); vec2 fd = field(w); float s = fd.x, sheet = fd.y;
      vec4 q = snowAt(w); float fine = q.z;
      vec2 wp = (texture2D(uSn, w / 83.0).ba - 0.5) * 9.0;
      float c1 = texture2D(uSn, (w + wp + par * 2.2) / 97.0).a, c2 = texture2D(uSn, (w - wp.yx + par * 1.4) / 33.0 + 0.4).a, cl = c1 * 0.62 + c2 * 0.38;
      float dep = smoothstep(-0.5, 10.0, s + (cl - 0.5) * 9.0);
      vec3 deep = mix(vec3(0.034, 0.038, 0.150), vec3(0.006, 0.066, 0.088), k), shal = mix(vec3(0.165, 0.165, 0.40), vec3(0.085, 0.315, 0.335), k), ice = mix(shal, deep, dep);
      ice *= 0.42 + 1.2 * smoothstep(0.32, 0.68, cl);
      vec2 vw = (w + wp * 1.3 + par * 0.9); float r1 = 1.0 - abs(2.0 * texture2D(uSn, vw / 71.0 + 0.17).a - 1.0), r2 = 1.0 - abs(2.0 * texture2D(uSn, vw.yx / 39.0 + 0.61).a - 1.0), vein = smoothstep(0.80, 1.0, r1) * 0.8 + smoothstep(0.86, 1.0, r2) * 0.5; // pale clouded veins, like breath
      ice += vein * mix(vec3(0.105, 0.092, 0.190), vec3(0.03, 0.105, 0.11), k) * (0.45 + 0.8 * c2);
      vec3 dp = texture2D(uIc, (WR * w + par * 1.7) / 27.0).rgb, md = texture2D(uIc, (w.yx + par.yx * 0.75) / 19.0 + 0.3).rgb, tp = texture2D(uIc, (w + par * 0.12) / 15.0).rgb;
      ice = mix(ice, mix(vec3(0.022, 0.018, 0.075), vec3(0.004, 0.04, 0.045), k), dp.b * 0.62 * smoothstep(0.3, 0.55, c2 + 0.1));
      vec3 bub = mix(vec3(0.62, 0.66, 0.92), vec3(0.52, 0.85, 0.86), k); float bk = smoothstep(0.50, 0.66, c2);
      ice += bub * (dp.r * 0.09 + md.r * 0.24 * (0.12 + bk) + tp.r * 0.52 * (0.04 + bk)); // three depths of bubbles, sliding over one another as you pass
      ice += bub * tp.g * 0.17 * smoothstep(0.42, 0.62, c1) + bub * md.g * 0.06;
      if (k > 0.0){ // the river grows shelves of pale ice out from its banks
        float f = s + (fine - 0.45) * 3.4 + (c2 - 0.5) * 7.0 - 2.4, raft = (0.52 - c1) * 26.0 + (0.45 - fine) * 7.0 + max(0.0, 2.6 - s) + 1.0; float t = -min(f, raft), on = smoothstep(0.0, 0.10, t) * k;
        float tone = 0.12 + 0.13 * smoothstep(0.35, 0.5, t) + 0.15 * smoothstep(1.2, 1.5, t) + 0.16 * smoothstep(2.4, 2.9, t) + (fine - 0.45) * 0.9 + tp.g * 0.25;
        vec3 sh = mix(vec3(0.045, 0.185, 0.21), vec3(0.40, 0.62, 0.67), clamp(tone, 0.0, 1.0)) + vec3(0.2, 0.27, 0.28) * (ln(t, 0.05, 0.07) * 0.75 + ln(t, 0.46, 0.05) * 0.25 + ln(t, 1.32, 0.06) * 0.22) + bub * (tp.r * 0.16 + md.r * 0.08);
        ice *= 1.0 - 0.4 * smoothstep(-0.7, 0.0, t) * k; ice = mix(ice, sh, on * 0.86); }
      // snow: spilling off the banks, lying in sheets where the wind dropped it, and blown thin across the open ice
      vec2 e2 = vec2(0.45, 0.0); vec2 fx = field(w + e2), fz = field(w + e2.yx);
      float rag = (fine - 0.45) * 2.6 + (texture2D(uSn, w / 5.3).b - 0.45) * 0.7;
      float eb = 0.42 - s + rag * 0.62, es = sheet + rag * 0.55, e = max(eb, es); vec2 ge = es > eb ? vec2(fx.y - fd.y, fz.y - fd.y) : -vec2(fx.x - fd.x, fz.x - fd.x); ge /= 0.45;
      float on = smoothstep(-0.02, 0.09, e), lip = smoothstep(0.62, 0.0, e) * on;
      gLean = q.xy * 0.95 - clamp(ge, -1.2, 1.2) * lip * 0.75;
      float dust = smoothstep(0.50, 0.72, texture2D(uSn, WR * w / vec2(3.2, 13.0)).b * 0.55 + c2 * 0.55) * smoothstep(0.52, 0.70, c1 + 0.14 * k) * 0.42; dust *= 0.5 + 0.8 * tp.g + 0.35 * fine;
      ice = mix(ice, vec3(0.60, 0.62, 0.80), clamp(dust, 0.0, 0.7) * (1.0 - on));
      ice *= 1.0 - 0.34 * smoothstep(-1.1, 0.0, e) - 0.36 * smoothstep(-0.22, 0.02, e); // the shade under the lip
      gSnow = on; diffuseColor.rgb = mix(ice, snowTint(q) * (0.86 + 0.14 * smoothstep(0.0, 0.5, e)), on);
      // what the ice gives back: a slow sky sliding under you, and the lights of the town
      float fres = 0.05 + 0.95 * pow(1.0 - V.y, 3.2); vec2 sky = (w + reflect(-V, vec3(0.0, 1.0, 0.0)).xz * 60.0) / 150.0; float cs = texture2D(uSn, sky).a * 0.65 + texture2D(uSn, sky * 2.7 + 0.2).a * 0.35;
      gGlow = mix(vec3(0.17, 0.13, 0.25), vec3(0.12, 0.20, 0.23), k) * (0.25 + 1.5 * smoothstep(0.4, 0.72, cs)) * (0.28 + fres);
      if (uMirK > 0.01){ vec2 uv = gl_FragCoord.xy / uRes, j = (q.xy * 0.012 + (tp.gr - 0.2) * 0.004); vec3 m = texture2D(uMir, uv + j).rgb * 0.6 + texture2D(uMir, uv - j * 1.7 + vec2(0.004, 0.0)).rgb * 0.4; m *= 1.0 / (1.0 + 1.5 * max(m.r, max(m.g, m.b))); gGlow += m * 1.25 * (0.62 + 0.75 * smoothstep(0.36, 0.62, c2)) * uMirK * (1.0 - 0.6 * clamp(tp.g * 1.4 + dust, 0.0, 1.0)); }
      gGlow *= 1.0 - on; }`)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + mat3(viewMatrix) * vec3(gLean.x, 0.0, gLean.y) * gSnow);')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += gGlow + gSnow * vec3(0.035, 0.036, 0.075);'); };
ground.position.z = -360; ground.rotation.x = -PI / 2; ground.receiveShadow = true; scene.add(ground);
const snowy = (m, k = 1) => { m.onBeforeCompile = sd => { fieldUniforms(sd); sd.fragmentShader = GLFIELD + GLSNOW + 'vec4 gQ;\n' + sd.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n gQ = snowAt(vGw); float tn = clamp(field(vGw).x + 1.0, 0.0, 1.0); diffuseColor.rgb *= snowTint(gQ);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize(normal + mat3(viewMatrix) * vec3(gQ.x, 0.0, gQ.y) * ' + (0.95 * k).toFixed(3) + ');').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.035, 0.036, 0.075);'); }; return m; };
