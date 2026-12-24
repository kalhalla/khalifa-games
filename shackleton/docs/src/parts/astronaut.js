  // ============================================================
  // ASSET LOADING — astronaut GLB + palette texture from external files
  //
  // NOTE ON SERVING: Browsers block fetch() on file:// URLs for security.
  // To run this HTML, serve it over HTTP. Hosting via Vercel/Netlify
  // or a local web server both work.
  //
  // Expected layout (paths relative to this HTML):
  //   index.html (or shackleton.html)
  //   assets/astronaut.glb
  //   (assets/palette.png is no longer used since v0.26.0)
  // ============================================================
  const ASSET_PATHS = {
    // Root-relative. The game deploys to khalifa.games/shackleton/
    // but the assets folder lives at khalifa.games/assets/ — a
    // relative path here resolves to /shackleton/assets/ and 404s,
    // which stalls the opening's black phase forever.
    astronautGLB: '/assets/astronaut.glb',
  };

  let astronaut = null;
  let astronautInfo = null;    // triangle counts, for the harness
  let mixer = null;
  let seatedHeadBone = null;   // pilot head bone — yaws toward drift direction in flight
  let seatedHeadRestY = 0;
  const animClips = {};        // name -> AnimationAction
  let activeAction = null;
  let astronautRoot = null;    // The transform we move (astronaut model is parented to this)

  // ============================================================
  // THE SUIT (v0.26.0) — hard shell, life-support pack and fabric for
  // the rigged astronaut. Nothing here touches the rig or the clips.
  //
  // Everything is modelled in BIND SPACE: the T-pose the GLB was skinned
  // in. He faces +X, up is +Y, his right is +Z, and 2 units = 1 metre
  // (the root is scaled by 0.5). Each piece names the bone it is bolted
  // to; all pieces then become one skinned mesh sharing his skeleton, so
  // the whole suit costs four draw calls, not one per bone.
  //   ast_cloth  the original body, subdivided once, folds + dust in shader
  //   ast_hard   every plate, pack, strap, hose and lamp
  //   ast_visor  reflects a small painted Moon: sky, ridge, ground, sun
  //   ast_marks  stencils
  // ============================================================
  const ast_COL = { cloth: 0xa39f95, shell: 0xc2beb4, bone: 0xaaa598, dark: 0x1f2125, mid: 0x3f4248, rubber: 0x131417, orange: 0xcc5a14, steel: 0x83878e, glass: 0x0b0d10 };

  // Dust, folds and a whisper of bounce light, shared by cloth and shell.
  function ast_hook(mat, cloth) {
    mat.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vAst;\n' + (cloth ? '' : 'attribute vec2 astFin; varying vec2 vAstFin;\n'))
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAst = position;\n' + (cloth ? '' : 'vAstFin = astFin;\n'));
      let f = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vAst; ${cloth ? '' : 'varying vec2 vAstFin;'}
          float astH(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
          float astN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
            return mix(mix(mix(astH(i),astH(i+vec3(1,0,0)),f.x),mix(astH(i+vec3(0,1,0)),astH(i+vec3(1,1,0)),f.x),f.y),
                       mix(mix(astH(i+vec3(0,0,1)),astH(i+vec3(1,0,1)),f.x),mix(astH(i+vec3(0,1,1)),astH(i+vec3(1,1,1)),f.x),f.y),f.z); }
          float astG(float x, float c, float w){ x = (x-c)/w; return exp(-x*x); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float aA = smoothstep(.54, .70, abs(vAst.z)) * step(1.9, vAst.y);          // 1 on the arms
          float aS = mix(vAst.y, abs(vAst.z), aA);                                    // distance along the limb
          float aN = astN(vAst * 4.3 + 7.);
          float aHgt = 0.;
          ${cloth ? `
          float aAmp = mix(.30 + astG(aS,.78,.20) + .9*astG(aS,.40,.12) + .8*astG(aS,1.32,.14) + .7*astG(aS,1.92,.12),
                           .30 + astG(aS,1.17,.16) - .22*astG(aS,.70,.14) + .6*astG(aS,1.56,.08), aA);
          float aW = aS * 25. + aN * 5. + 1.7 * sin(dot(vAst.xz, vec2(5., 3.7)) + aS * 4.);
          float aR = 1. - abs(sin(aW)); aR = aR * aR * (.35 + .65 * astN(vAst * 6. + 31.));       // sharp creases, soft billows
          float aR2 = .5 + .5 * sin(aS * 13. - aN * 6. + vAst.x * 5.);
          float aFade = 1. - smoothstep(.35, 1.3, fwidth(aW));                        // gone before it can shimmer
          // none where the sleeve meets the body: the fold direction turns there, which packed dozens of fine ridges above the shoulder cap
          float aM = 1. - smoothstep(1.85, 2.0, vAst.y) * smoothstep(.36, .50, abs(vAst.z)) * (1. - smoothstep(.72, .90, abs(vAst.z)));
          aFade *= aM; aR2 = mix(.5, aR2, aM);
          aHgt = -(aR * .0074 * aAmp * aFade + aR2 * .0100);
          diffuseColor.rgb *= 1. - .40 * aR * min(aAmp, 1.) * aFade - .13 * aR2;` : ''}
          // grey dust: thick on the boots, thinning up the shins, a little on the gloves
          float aD = (1. - smoothstep(.10, 1.05, vAst.y + (aN - .5) * .75)) * .82 + .10 * aN;
          aD = max(aD, aA * smoothstep(1.62, 1.95, aS) * (.15 + .5 * aN));
          ${cloth ? '' : 'aD *= 1. - vAstFin.y;'}
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.255,.245,.228) * (.8 + .4 * aN), aD);`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          // the chest lamp starts inside his own suit: never let it burn him out beyond full sun
          // v0.27.0: full sun is .67; bend the curve so a turned face or a fold drops away from it and whites stay under clipping
          vec3 aDc = max(diffuseColor.rgb, vec3(.004)), aDl = reflectedLight.directDiffuse / aDc;
          float aL0 = max(aDl.r, max(aDl.g, aDl.b)), aL1 = min(aL0, .67) / .67;
          reflectedLight.directDiffuse *= (aL0 > .001 ? min(1., .67 / aL0) : 1.) * (.50 + .50 * aL1) * .80;
          #if NUM_DIR_LIGHTS > 0
            // where the sun only grazes him the shadow map breaks into dots: fade it out just before that
            float aT = dot(normalize(vNormal), directionalLights[0].direction);
            reflectedLight.directDiffuse *= 1. - (1. - smoothstep(.05, .36, aT)) * smoothstep(-.20, -.04, aT);
          #endif
          reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(.35));`)
        .replace('#include <opaque_fragment>', `
          // light off the bright ground and a thin rim, so he reads in shade
          vec3 aNw = inverseTransformDirection(normal, viewMatrix);
          float aRim = 1. - saturate(dot(normal, normalize(vViewPosition)));
          outgoingLight += diffuseColor.rgb * (.018 + .020 * (.5 - .5 * aNw.y) + .034 * saturate(aNw.y) + .075 * aRim * aRim * aRim);
          ${cloth ? '' : 'outgoingLight += vColor.rgb * vAstFin.y;'}
          #include <opaque_fragment>`);
      if (cloth) f = f.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px);
            float det = dot(px, r1) * faceDirection;
            normal = normalize(abs(det) * normal - sign(det) * (dFdx(aHgt) * r1 + dFdy(aHgt) * r2)); }`);
      else f = f.replace('#include <specularmap_fragment>', '#include <specularmap_fragment>\nspecularStrength = vAstFin.x * (1. - aD);');
      sh.fragmentShader = f;
    };
    mat.customProgramCacheKey = () => 'ast_' + (cloth ? 'cloth' : 'hard');
    return mat;
  }

  // The visor: a mirror of a painted Moon, worked out per pixel from the
  // reflected ray, so the sun glint slides across it as he turns.
  function ast_visorMat() {
    const u = { uSun: { value: _sunDir.clone() }, uIn: { value: 0 } };
    const m = new THREE.MeshPhongMaterial({ color: 0x07080a, shininess: 140, specular: 0x554838 });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSun; uniform float uIn;')
        .replace('#include <opaque_fragment>', `
          vec3 vV = normalize(vViewPosition), rW = inverseTransformDirection(reflect(-vV, normal), viewMatrix);
          float az = atan(rW.z, rW.x), fr = .55 + .45 * pow(1. - saturate(dot(normal, vV)), 2.);
          float ridge = .05 + .030 * sin(az * 3. + 1.) + .018 * sin(az * 7.3) + .008 * sin(az * 19.);
          float e = rW.y - ridge, w = fwidth(e) + .012;
          vec3 sky = mix(vec3(.030,.034,.050), vec3(.004,.005,.010), saturate(e * 1.6));
          float lit = .5 + .5 * dot(normalize(rW.xz + 1e-4), -normalize(uSun.xz));
          vec3 gnd = mix(vec3(.30,.215,.125), vec3(.030,.021,.015), smoothstep(0., .62, -e)) * (.45 + .55 * lit);
          vec3 env = mix(gnd, sky, smoothstep(-w, w, e));
          float s = max(dot(rW, uSun), 0.);
          env += vec3(1.,.80,.50) * (smoothstep(.991, .998, s) * 1.6 + pow(s, 40.) * .20 + pow(s, 5.) * .05);
          // indoors: dark room, two soft lamps along the ceiling
          vec3 room = vec3(.020,.019,.020) + vec3(.55,.46,.34) * smoothstep(.10,.04,abs(abs(rW.z) - .28)) * smoothstep(.35,.6,rW.y) + vec3(.05,.042,.034) * smoothstep(-.1,-.7,rW.y);
          outgoingLight += mix(env, room, uIn) * fr;
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'ast_visor';
    m.userData.u = u;
    return m;
  }

  // One step of subdivision on the welded body. Keeps skin weights and the
  // colour of every face; the helmet is dropped (the new one replaces it).
  function ast_smoothBody(skin) {
    const g = skin.geometry, P = g.attributes.position, U = g.attributes.uv, J = g.attributes.skinIndex, W = g.attributes.skinWeight, ix = g.index.array;
    const names = skin.skeleton.bones.map(b => b.name), C = ast_COL, c = new THREE.Color();
    const V = [], key = {}, id = new Int32Array(P.count);
    for (let i = 0; i < P.count; i++) {
      const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 5000)).join();
      if (key[k] === undefined) { key[k] = V.length; const w = {}; for (let q = 0; q < 4; q++) { const a = W.getComponent(i, q); if (a > 0) w[J.getComponent(i, q)] = (w[J.getComponent(i, q)] || 0) + a; }
        V.push({ p: [P.getX(i), P.getY(i), P.getZ(i)], w }); }
      id[i] = key[k];
    }
    const dom = v => { let b = 0, m = -1; for (const k in v.w) if (v.w[k] > m) { m = v.w[k]; b = +k; } return names[b]; };
    const isHead = V.map(v => /Head$/.test(dom(v))), isGlove = V.map(v => /Hand/.test(dom(v)));      // v0.27.0: the gloves are rebuilt too
    const cls = i => { const u = U.getX(i), v = U.getY(i); return u > 0.6 ? (v < 0.3 ? 'dark' : v < 0.7 ? 'orange' : 'cloth') : v > 0.39 && v < 0.6 && u > 0.16 ? 'mid' : u > 0.16 && v > 0.71 && v < 0.93 ? 'cloth' : 'rubber'; };
    const F = [];
    for (let i = 0; i < ix.length; i += 3) { const a = id[ix[i]], b = id[ix[i + 1]], d = id[ix[i + 2]]; if (a === b || b === d || a === d || (isHead[a] && isHead[b] && isHead[d]) || (isGlove[a] && isGlove[b] && isGlove[d])) continue; F.push([a, b, d, cls(ix[i])]); }
    const E = {}, nb = V.map(() => new Set()), edge = V.map(() => false);
    const ek = (a, b) => a < b ? a + '_' + b : b + '_' + a;
    for (const f of F) for (let k = 0; k < 3; k++) { const a = f[k], b = f[(k + 1) % 3], e = E[ek(a, b)] = E[ek(a, b)] || { a, b, o: [] }; e.o.push(f[(k + 2) % 3]); nb[a].add(b); nb[b].add(a); }
    // hands are dense enough already: leave their faces whole
    const hand = V.map(v => /Hand/.test(dom(v))), whole = f => hand[f[0]] && hand[f[1]] && hand[f[2]];
    for (const f of F) if (whole(f)) for (let k = 0; k < 3; k++) E[ek(f[k], f[(k + 1) % 3])].keep = true;
    const N = V.map(v => ({ p: v.p.slice(), w: v.w }));
    for (const k in E) if (E[k].o.length !== 2) edge[E[k].a] = edge[E[k].b] = true;
    V.forEach((v, i) => { if (edge[i] || hand[i] || nb[i].size < 3) return; const n = nb[i].size, be = 0.55 * (n === 3 ? 3 / 16 : 3 / (8 * n)); for (let q = 0; q < 3; q++) { let s = 0; nb[i].forEach(j => s += V[j].p[q]); N[i].p[q] = v.p[q] * (1 - n * be) + be * s; } });
    for (const k in E) { if (E[k].keep) continue; const e = E[k], A = V[e.a], B = V[e.b], p = [0, 1, 2].map(q => { const m = (A.p[q] + B.p[q]) / 2; return e.o.length === 2 ? m * 0.80 + 0.20 * (V[e.o[0]].p[q] + V[e.o[1]].p[q]) / 2 : m; });
      const w = {}; for (const b in A.w) w[b] = A.w[b] / 2; for (const b in B.w) w[b] = (w[b] || 0) + B.w[b] / 2; e.i = N.length; N.push({ p, w }); }
    const T = []; for (const [a, b, d, k] of F) {
      const x = E[ek(a, b)].i, y = E[ek(b, d)].i, z = E[ek(d, a)].i;
      if (x && y && z) { T.push([a, x, z, k], [x, b, y, k], [z, y, d, k], [x, y, z, k]); continue; }
      const L = [a, x, b, y, d, z].filter(i => i !== undefined);          // some edges whole: fan from a split point, or keep the face
      if (L.length === 3) { T.push([a, b, d, k]); continue; }
      let o = 0; while (L[o] === a || L[o] === b || L[o] === d) o++;
      for (let i = 1; i < L.length - 1; i++) T.push([L[o], L[(o + i) % L.length], L[(o + i + 1) % L.length], k]);
    }
    const nor = N.map(() => new THREE.Vector3()), u = new THREE.Vector3(), v = new THREE.Vector3();
    for (const t of T) { const [a, b, d] = [N[t[0]].p, N[t[1]].p, N[t[2]].p]; u.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); v.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]); u.cross(v); for (let k = 0; k < 3; k++) nor[t[k]].add(u); }
    nor.forEach(n => n.normalize());
    const pos = [], nrm = [], col = [], si = [], sw = [], out = [], seen = {};
    for (const t of T) for (let k = 0; k < 3; k++) { const q = t[k] + t[3]; if (seen[q] === undefined) { seen[q] = pos.length / 3; const n = N[t[k]]; pos.push(...n.p); nrm.push(nor[t[k]].x, nor[t[k]].y, nor[t[k]].z); c.set(C[t[3]]); col.push(c.r, c.g, c.b);
        const b = Object.keys(n.w).sort((x, y) => n.w[y] - n.w[x]).slice(0, 4), s = b.reduce((x, y) => x + n.w[y], 0); for (let r = 0; r < 4; r++) { si.push(b[r] ? +b[r] : 0); sw.push(b[r] ? n.w[b[r]] / s : 0); } } out.push(seen[q]); }
    const G = new THREE.BufferGeometry(); G.setIndex(out);
    G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); G.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    return { G, N, T, names, dom };
  }

  // How far the body reaches from an axis, sampled by casting rays at it, so
  // plates and bands follow the real limb. at(t, a) → centre point; dir(a) → direction.
  function ast_limb(body, bones, t0, t1, nt, at, dir) {
    const { N, T, dom } = body, tri = [];
    const ok = N.map(n => bones.test(dom(n)));
    for (const t of T) if (ok[t[0]] || ok[t[1]] || ok[t[2]]) tri.push([N[t[0]].p, N[t[1]].p, N[t[2]].p]);
    const NA = 24, R = new Float32Array((nt + 1) * NA), A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), ray = new THREE.Ray(), hit = new THREE.Vector3();
    for (let i = 0; i <= nt; i++) for (let j = 0; j < NA; j++) {
      const c = at(t0 + (t1 - t0) * i / nt), d = dir(j / NA * Math.PI * 2); let far = 0;
      ray.origin.set(...c); ray.direction.set(...d);
      for (const t of tri) if (ray.intersectTriangle(A.set(...t[0]), B.set(...t[1]), D.set(...t[2]), false, hit)) far = Math.max(far, hit.distanceTo(ray.origin));
      R[i * NA + j] = far;
    }
    return (t, a, h) => {
      const x = Math.max(0, Math.min(nt - 1e-4, (t - t0) / (t1 - t0) * nt)), y = ((a / (Math.PI * 2) % 1) + 1) % 1 * NA, i = Math.floor(x), j = Math.floor(y) % NA, k = (j + 1) % NA, fx = x - i, fy = y - Math.floor(y);
      const r = (R[i * NA + j] * (1 - fy) + R[i * NA + k] * fy) * (1 - fx) + (R[(i + 1) * NA + j] * (1 - fy) + R[(i + 1) * NA + k] * fy) * fx + h, c = at(t), d = dir(a);
      return [c[0] + d[0] * r, c[1] + d[1] * r, c[2] + d[2] * r];
    };
  }

  function ast_out(g) {                                    // turn a patch or ring so its faces look away from its middle
    const P = g.attributes.position, I = g.index.array, n = P.count, c = [0, 0, 0]; let v = 0;
    for (let i = 0; i < n; i++) { c[0] += P.getX(i) / n; c[1] += P.getY(i) / n; c[2] += P.getZ(i) / n; }
    const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), m = new THREE.Vector3(...c);
    for (let i = 0; i < I.length; i += 3) { a.fromBufferAttribute(P, I[i]).sub(m); b.fromBufferAttribute(P, I[i + 1]).sub(m); d.fromBufferAttribute(P, I[i + 2]).sub(m); v += a.dot(b.cross(d)); }
    if (v < 0) for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; }
    return g;
  }
  function ast_grid(rows, wrap) {                          // rows of points → geometry, normals left to the caller
    const m = rows[0].length, P = [], I = []; rows.forEach(r => r.forEach(p => P.push(...p)));
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < (wrap ? m : m - 1); j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; I.push(a, b, d, a, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g;
  }
  // A bevelled plate lying on a surface S(t, a, h). wide(u) narrows it along its length.
  function ast_plate(S, t0, t1, a0, a1, th, o) {
    o = o || {}; const nt = o.nt || 3, na = o.na || 4, bv = o.bv || 0.018, sink = o.sink == null ? 0.03 : o.sink, wide = o.wide || (() => 1), am = (a0 + a1) / 2, ah = (a1 - a0) / 2;
    const bt = Math.min(0.2, bv / Math.abs(t1 - t0)), r = o.r || 0.3, ba = Math.min(0.2, bv / (r * 2 * ah));
    const U = [[0, 0], [0, 1]], Vv = [[0, 0], [0, 1]];
    for (let i = 0; i <= nt; i++) U.push([bt + (1 - 2 * bt) * i / nt, 2]); U.push([1, 1], [1, 0]);
    for (let i = 0; i <= na; i++) Vv.push([ba + (1 - 2 * ba) * i / na, 2]); Vv.push([1, 1], [1, 0]);
    return ast_out(ast_grid(U.map(u => Vv.map(v => { const l = Math.min(u[1], v[1]), h = l === 0 ? -sink : l === 1 ? th - bv : th; return S(t0 + (t1 - t0) * u[0], am + ah * (v[0] * 2 - 1) * wide(u[0]), h); }))));
  }
  // A band all the way round a limb; prof = [[t offset, height], …]
  function ast_band(S, t, prof, n) { n = n || 14; return ast_out(ast_grid(prof.map(p => Array.from({ length: n }, (_, j) => S(t + p[0], j / n * Math.PI * 2, p[1]))), true)); }

  function ast_buildSuit(root) {
    let skin = null; root.traverse(o => { if (o.isSkinnedMesh && !skin) skin = o; });
    if (!skin) return null;
    const K = AK, C = ast_COL, body = ast_smoothBody(skin), names = body.names, H = Math.PI / 2, D = Math.PI / 180;
    const bone = n => { const i = names.findIndex(b => b === n || (b.endsWith(n) && b.length - n.length <= 10)); if (i < 0) console.warn('[suit] no bone', n); return Math.max(0, i); };
    const FIN = { paint: [1, 0.10, 0], soft: [0, 0.14, 0], metal: [1, 0.75, 0], chrome: [0, 0.9, 0], rubber: [0, 0.04, 0], glow: [1, 0, 1] };

    // ── collecting ──
    const out = { p: [], n: [], c: [], f: [], i: [], w: [] }, mk = { p: [], n: [], u: [], i: [], w: [] };
    const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color(), nm = new THREE.Matrix3();
    let frame = null, mirror = false, at = 'Spine2';
    const setFrame = (p, r) => { frame = p ? new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r || [0, 0, 0]))), new THREE.Vector3(1, 1, 1)) : null; };
    const place = (g, p, r, s) => { g = g.index ? g.toNonIndexed() : g.clone(); M.compose(p3.set(...(p || [0, 0, 0])), q.setFromEuler(e.set(...(r || [0, 0, 0]))), Array.isArray(s) ? s3.set(...s) : s3.setScalar(s || 1)); if (frame) M.premultiply(frame); g.applyMatrix4(M); return g; };
    // bone may be a name or w(x, y, z) → { name: weight }
    const weigh = (bn, x, y, z, I, Wt) => {
      let w = typeof bn === 'function' ? bn(x, y, Math.abs(z)) : { [bn]: 1 }; const k = Object.keys(w).filter(b => w[b] > 0.001);
      for (let r = 0; r < 4; r++) { I.push(k[r] ? bone(mirror ? k[r].replace(/^Right/, 'Left') : k[r]) : 0); Wt.push(k[r] ? w[k[r]] : 0); }
    };
    function put(g, hex, fin, p, r, s, bn) {
      const F = FIN[fin || 'paint']; if (!g.attributes.normal && !F[0]) g.computeVertexNormals();
      g = place(g, p, r, s); if (F[0]) g.computeVertexNormals();
      const P = g.attributes.position.array, Nn = g.attributes.normal.array; col.set(hex); bn = bn || at;
      const flip = mirror !== (M.determinant() < 0);
      for (let i = 0; i < P.length / 3; i += 3) for (const k of (mirror ? [0, 2, 1] : [0, 1, 2])) { const j = (i + k) * 3, z = mirror ? -1 : 1;
        out.p.push(P[j], P[j + 1], P[j + 2] * z); out.n.push(Nn[j], Nn[j + 1], Nn[j + 2] * z); out.c.push(col.r, col.g, col.b); out.f.push(F[1], F[2]); weigh(bn, P[j], P[j + 1], P[j + 2], out.i, out.w); }
    }
    function mark(txt, o, p, r) { const g = place(K.stencil(txt, o), p, r), P = g.attributes.position.array, Nn = g.attributes.normal.array, Uu = g.attributes.uv.array;
      for (let i = 0; i < P.length / 3; i++) { mk.p.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); mk.n.push(Nn[i * 3], Nn[i * 3 + 1], Nn[i * 3 + 2]); mk.u.push(Uu[i * 2], Uu[i * 2 + 1]); weigh(at, 0, 0, 0, mk.i, mk.w); } }
    const both = fn => { for (const m of [false, true]) { mirror = m; fn(m); } mirror = false; };
    const box = (w, h, d, b) => b > 0.0145 ? K.rbox(w, h, d, b) : new THREE.BoxGeometry(w, h, d), tube = (pts, r, n, k) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => new THREE.Vector3(...a))), n || 10, r, k || 6);
    const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

    // ── limbs: angle 0 = front (torso, leg) or the outside of a hanging arm; +90° = his right / the front of the arm ──
    const flat = a => [Math.cos(a), 0, Math.sin(a)];
    const torso = ast_limb(body, /Spine|Hips|Neck|Shoulder/, 1.40, 2.62, 12, t => [0.12, t, 0], flat);
    const leg = ast_limb(body, /Right(UpLeg|Leg|Foot)$/, 0.20, 1.30, 16, t => [0.13, t, 0.40 - 0.10 * ss(0.3, 1.3, t)], flat);
    const arm = ast_limb(body, /Right(Shoulder|Arm|ForeArm|Hand)$/, 0.58, 1.72, 16, t => [0.11, 2.345, t], a => [Math.sin(a), Math.cos(a), 0]);
    const wKnee = (x, y) => { const k = ss(0.62, 0.92, y); return { RightUpLeg: k, RightLeg: 1 - k }; };
    const wElbow = (x, y, z) => { const k = ss(1.08, 1.28, z); return { RightForeArm: k, RightArm: 1 - k }; };

    // ── HELMET ── polar about the forward axis: th 0 = straight ahead, 180° = back of the head; ph 90° = up.
    at = 'Head';
    const HC = [0.12, 3.11, 0], He = 2.35;
    const helm = (th, ph, off) => {
      const d = [Math.cos(th), Math.sin(th) * Math.sin(ph), Math.sin(th) * Math.cos(ph)];
      const rx = d[0] > 0 ? 0.52 : 0.47, ry = d[1] > 0 ? 0.525 : 0.50, k = Math.pow(Math.pow(Math.abs(d[0]) / rx, He) + Math.pow(Math.abs(d[1]) / ry, He) + Math.pow(Math.abs(d[2]) / 0.505, He), -1 / He) + off;
      return [HC[0] + d[0] * k, HC[1] + d[1] * k, HC[2] + d[2] * k]; };
    const open = ph => Math.pow(Math.pow(Math.abs(Math.cos(ph)) / (66 * D), 3.2) + Math.pow(Math.abs(Math.sin(ph)) / ((Math.sin(ph) > 0 ? 45 : 47) * D), 3.2), -1 / 3.2);
    const NP = 32, ring = fn => Array.from({ length: NP }, (_, j) => fn(j / NP * Math.PI * 2));
    const shell = []; for (let i = 0; i <= 7; i++) shell.push(ring(ph => { const a = open(ph) + 5 * D; return helm(a + (Math.PI - 0.001 - a) * i / 7, ph, 0); }));
    put(ast_grid(shell, true), C.shell, 'soft');
    // frame: raised white lip, dark gasket inside it
    put(ast_grid([[8.5, -0.01], [8, 0.035], [5.5, 0.055], [1.5, 0.055], [0, 0.035], [0, -0.03]].map(k => ring(ph => helm(open(ph) + k[0] * D, ph, k[1]))).reverse(), true), C.bone, 'paint');
    put(ast_grid([[0.6, 0.03], [-2, 0.022], [-3.2, -0.03]].map(k => ring(ph => helm(open(ph) + k[0] * D, ph, k[1]))).reverse(), true), C.rubber, 'rubber');
    const vis = []; for (let i = 0; i <= 5; i++) vis.push(ring(ph => { const u = Math.max(0.001, i / 5); return helm(open(ph) * u, ph, -0.012); }));
    const visor = ast_grid(vis, true); visor.computeVertexNormals();
    // brow, crest and side plates
    put(ast_plate(helm, 57 * D, 112 * D, 48 * D, 132 * D, 0.045, { r: 0.5, nt: 4, na: 6, bv: 0.02 }), C.shell, 'paint');
    put(ast_plate(helm, 60 * D, 163 * D, 82 * D, 98 * D, 0.062, { r: 0.5, nt: 7, na: 1, bv: 0.012 }), C.orange, 'paint');
    both(() => { put(ast_plate(helm, 118 * D, 158 * D, 22 * D, 74 * D, 0.028, { r: 0.4, nt: 3, na: 3, bv: 0.014 }), C.bone, 'paint'); });
    both(() => {   // comms pods
      put(K.cap(0.165, 0.19, 0.11, 10, 0.03), C.shell, 'paint', [0.05, 3.06, 0.535], [H, 0, 0]);
      put(K.cap(0.115, 0.125, 0.06, 10, 0.015), C.dark, 'metal', [0.05, 3.06, 0.60], [H, 0, 0]);
      put(K.cap(0.05, 0.055, 0.04, 8, 0.01), C.orange, 'paint', [0.05, 3.06, 0.635], [H, 0, 0]);
      put(box(0.26, 0.07, 0.05, 0.015), C.dark, 'paint', [0.27, 2.93, 0.475], [0, 0.42, 0.25]);
    });
    // back of the helmet: vent block and drain
    put(box(0.06, 0.24, 0.34, 0.022), C.bone, 'paint', [-0.355, 3.02, 0]);
    put(box(0.03, 0.16, 0.25, 0.006), C.rubber, 'paint', [-0.382, 3.02, 0]);
    for (let i = 0; i < 3; i++) put(box(0.03, 0.022, 0.23, 0.006), C.mid, 'metal', [-0.394, 2.97 + i * 0.05, 0]);
    // lamp on his left temple, antenna on the right pod
    put(box(0.20, 0.10, 0.10, 0.022), C.dark, 'paint', [0.20, 3.46, -0.36], [-0.6, 0.1, -0.12]);
    put(K.cap(0.036, 0.036, 0.03, 8, 0.006), 0xe8b878, 'glow', [0.305, 3.45, -0.355], [0, 0, -H]);
    put(K.cap(0.022, 0.034, 0.34, 6), C.dark, 'paint', [-0.07, 3.36, 0.565], [0, 0, 0.12]); put(K.cap(0.034, 0.034, 0.07, 6), C.orange, 'paint', [-0.092, 3.55, 0.565], [0, 0, 0.12]);
    // neck: helmet skirt, turning ring, soft bellows, collar
    const nring = (prof, x) => K.lathe(prof, 18).translate(x == null ? 0.10 : x, 0, 0);
    put(nring([[0.30, 2.60], [0.375, 2.61], [0.395, 2.64], [0.385, 2.72], [0.34, 2.77]]), C.bone, 'paint');
    const wNeck = (x, y) => { const k = ss(2.52, 2.62, y); return { Neck: k, Spine2: 1 - k }; };
    put(nring([[0.33, 2.575], [0.40, 2.585], [0.40, 2.605], [0.33, 2.615]]), C.orange, 'metal', null, null, null, 'Neck');
    put(nring([[0.36, 2.48], [0.43, 2.50], [0.445, 2.535], [0.42, 2.57], [0.34, 2.58]]), C.steel, 'metal', null, null, null, wNeck);

    // ── LIFE-SUPPORT PACK ── local frame: +x his right, +z straight out of his back.
    at = 'Spine2'; setFrame([-0.27, 2.28, 0], [0, -H, 0]);
    put(box(0.84, 0.90, 0.12, 0.03), C.dark, 'paint', [0, -0.01, 0.03]);                         // carrier frame
    put(box(0.50, 0.80, 0.27, 0.055), C.shell, 'paint', [0, -0.02, 0.17]);                       // main housing
    put(box(0.80, 0.19, 0.33, 0.055), C.shell, 'paint', [0, 0.43, 0.165], [0.10, 0, 0]);         // hood over the tank heads
    put(box(0.30, 0.05, 0.20, 0.015), C.orange, 'paint', [0, 0.525, 0.17], [0.10, 0, 0]);        // hood stripe, seen from above
    put(tube([[-0.13, 0.50, 0.27], [-0.13, 0.58, 0.30], [0.13, 0.58, 0.30], [0.13, 0.50, 0.27]], 0.018, 10, 5), C.dark, 'rubber');   // grab handle
    for (const s of [-1, 1]) {                                                                   // oxygen bottles
      put(K.lathe([[0.001, -0.40], [0.07, -0.385], [0.112, -0.33], [0.118, -0.29], [0.118, 0.27], [0.10, 0.33]], 11), C.bone, 'soft', [s * 0.335, 0, 0.15]);
      put(K.cap(0.127, 0.127, 0.075, 11, 0.012), C.orange, 'paint', [s * 0.335, 0.17, 0.15]);
      put(K.cap(0.127, 0.127, 0.05, 11, 0.012), C.dark, 'metal', [s * 0.335, -0.20, 0.15]);
      put(K.cap(0.045, 0.06, 0.09, 8), C.steel, 'metal', [s * 0.335, -0.42, 0.15]);
      put(box(0.05, 0.05, 0.10, 0.012), C.dark, 'metal', [s * 0.245, 0.17, 0.27]);               // clamp back to the housing
      put(box(0.05, 0.05, 0.10, 0.012), C.dark, 'metal', [s * 0.245, -0.20, 0.27]);
    }
    // recessed bay: four proud rails round a dark panel
    put(box(0.36, 0.42, 0.02, 0.005), C.rubber, 'paint', [0, 0.06, 0.312]);
    for (const s of [-1, 1]) { put(box(0.045, 0.50, 0.06, 0.014), C.bone, 'paint', [s * 0.195, 0.06, 0.322]); put(box(0.40, 0.045, 0.06, 0.014), C.bone, 'paint', [0, 0.06 + s * 0.23, 0.324]); }
    for (let i = 0; i < 4; i++) put(box(0.30, 0.024, 0.04, 0.006), C.mid, 'metal', [0, -0.105 + i * 0.05, 0.33], [0.5, 0, 0]);          // vent louvres
    put(box(0.29, 0.075, 0.025, 0.008), C.dark, 'metal', [0, 0.215, 0.33]);
    put(box(0.17, 0.034, 0.02, 0.004), 0x2a9fc4, 'glow', [-0.045, 0.215, 0.342]); put(box(0.036, 0.034, 0.02, 0.004), 0xd8701a, 'glow', [0.105, 0.215, 0.342]);     // status bar
    put(K.cap(0.05, 0.055, 0.03, 10, 0.008), C.steel, 'metal', [-0.09, 0.122, 0.335], [H, 0, 0]); put(K.cap(0.05, 0.055, 0.03, 10, 0.008), C.orange, 'paint', [0.09, 0.122, 0.335], [H, 0, 0]);
    // foot of the pack: valve block, battery, lashing strap
    put(box(0.58, 0.13, 0.25, 0.03), C.dark, 'paint', [0, -0.45, 0.14]);
    put(box(0.52, 0.045, 0.02, 0.006), C.orange, 'paint', [0, -0.285, 0.31]); put(box(0.07, 0.065, 0.035, 0.01), C.steel, 'metal', [0.12, -0.285, 0.315]);
    for (const x of [-0.17, 0, 0.17]) put(K.cap(0.034, 0.04, 0.05, 8), C.steel, 'metal', [x, -0.45, 0.275], [H, 0, 0]);
    put(tube([[-0.17, -0.45, 0.29], [-0.12, -0.50, 0.35], [-0.03, -0.50, 0.35], [0, -0.45, 0.29]], 0.017, 8, 5), C.orange, 'rubber');
    mark('SHACKLETON', { h: 0.085, color: '#26272a' }, [0, 0.428, 0.336], [0.10, 0, 0]);
    mark('O2', { h: 0.085, color: '#26272a' }, [-0.335, -0.02, 0.272]); mark('O2', { h: 0.085, color: '#26272a' }, [0.335, -0.02, 0.272]);
    mark('x', { h: 0.05, kind: 'stripes', ratio: 7, color: '#d8691e' }, [0, -0.36, 0.308]);
    setFrame(null);

    // ── HARNESS, HOSES, CHEST ──
    both(() => {
      const wS = (x, y) => { const k = ss(1.9, 2.15, y); return { Spine2: k, Spine: 1 - k }; };
      put(ast_plate(torso, 1.95, 2.50, 28 * D, 41 * D, 0.028, { r: 0.5, nt: 4, na: 1, bv: 0.01 }), C.dark, 'paint', null, null, null, wS);
      const b = torso(2.12, 34.5 * D, 0.04); put(box(0.10, 0.09, 0.035, 0.012), C.steel, 'metal', b, [0, H - 34.5 * D, 0]);
      // hose from the foot of the pack, round the waist, up into the chest unit
      const h = [[-0.34, 1.96, 0.34], [-0.28, 1.93, 0.47]]; for (const [t, a] of [[1.93, 105], [1.955, 75], [2.0, 50], [2.07, 29]]) h.push(torso(t, a * D, 0.045)); h.push([0.69, 2.13, 0.13]);
      put(tube(h, 0.036, 13, 5), C.mid, 'rubber');
      put(K.cap(0.05, 0.05, 0.07, 8), C.orange, 'metal', torso(2.045, 35 * D, 0.045), [H, 0, 0.5]);
    });
    const cx = torso(2.27, 0, 0)[0]; setFrame([cx - 0.02, 2.27, 0], [0, H, 0]);                      // +x = his left
    put(box(0.46, 0.34, 0.12, 0.035), C.shell, 'paint', [0, 0, 0.055]);
    put(box(0.38, 0.17, 0.03, 0.008), C.dark, 'paint', [0, -0.055, 0.115]);
    put(box(0.15, 0.09, 0.02, 0.006), 0x1c6f88, 'glow', [-0.08, -0.05, 0.128]);
    for (let i = 0; i < 3; i++) put(K.cap(0.022, 0.026, 0.04, 8), [C.orange, C.steel, C.steel][i], 'metal', [0.045 + i * 0.055, -0.03, 0.135], [H, 0, 0]);
    put(box(0.13, 0.026, 0.03, 0.006), C.orange, 'paint', [0.10, -0.095, 0.13]);
    put(K.cap(0.058, 0.066, 0.05, 12, 0.012), C.dark, 'metal', [0, 0.095, 0.125], [H, 0, 0]); put(K.cap(0.044, 0.044, 0.03, 12, 0.006), 0xe8b878, 'glow', [0, 0.095, 0.142], [H, 0, 0]);   // chest lamp
    for (const s of [-1, 1]) put(box(0.09, 0.05, 0.03, 0.01), C.mid, 'metal', [s * 0.155, 0.10, 0.115]);
    setFrame(null);

    // ── BELT ──
    at = 'Hips';
    put(ast_band(torso, 1.60, [[-0.075, -0.02], [-0.065, 0.03], [0.065, 0.03], [0.075, -0.02]], 20), C.dark, 'paint');
    const bolt = (g, hex, fin, S, t, aa, h, dy) => put(g, hex, fin, (p => [p[0], p[1] + (dy || 0), p[2]])(S(t, aa, h)), [0, H - aa, 0]);
    bolt(box(0.20, 0.17, 0.06, 0.02), C.steel, 'metal', torso, 1.60, 0, 0.03); bolt(box(0.10, 0.08, 0.03, 0.01), C.orange, 'paint', torso, 1.60, 0, 0.065);
    both(m => {
      bolt(box(0.17, 0.20, 0.11, 0.03), C.bone, 'paint', torso, 1.585, 47 * D, 0.05); bolt(box(0.18, 0.07, 0.125, 0.02), C.mid, 'paint', torso, 1.66, 47 * D, 0.05);
      bolt(box(0.20, 0.23, 0.12, 0.03), m ? C.bone : C.mid, 'paint', torso, 1.57, 146 * D, 0.05); bolt(box(0.21, 0.075, 0.135, 0.02), m ? C.orange : C.dark, 'paint', torso, 1.66, 146 * D, 0.05);
    });
    bolt(K.cap(0.055, 0.055, 0.22, 8, 0.015), C.steel, 'metal', torso, 1.56, Math.PI, 0.06); bolt(K.cap(0.06, 0.06, 0.05, 8, 0.01), C.orange, 'paint', torso, 1.60, Math.PI, 0.06);

    // ── ARMS ── (modelled on his right, mirrored)
    const GL = 0x54524d;
    both(m => {
      at = 'RightArm';
      put(ast_plate(arm, 0.585, 0.93, -88 * D, 88 * D, 0.060, { r: 0.25, nt: 3, na: 6, bv: 0.022, wide: u => 1 - 0.18 * u * u }), C.shell, 'paint');
      put(ast_plate(arm, 0.835, 0.885, -62 * D, 62 * D, 0.074, { r: 0.25, nt: 1, na: 6, bv: 0.010, sink: -0.03 }), C.orange, 'paint');
      put(ast_band(arm, 1.02, [[-0.032, -0.01], [-0.026, 0.022], [0.026, 0.022], [0.032, -0.01]]), C.dark, 'rubber');
      for (const t of [1.105, 1.17, 1.235]) put(ast_band(arm, t, [[-0.026, -0.015], [0, 0.030], [0.026, -0.015]]), t === 1.17 ? C.orange : C.dark, 'rubber', null, null, null, wElbow);
      at = 'RightForeArm';
      put(ast_band(arm, 1.63, [[-0.05, -0.01], [-0.04, 0.040], [0.0, 0.048], [0.035, 0.030], [0.05, -0.01]]), C.steel, 'metal');
      put(ast_band(arm, 1.565, [[-0.018, -0.01], [-0.012, 0.020], [0.012, 0.020], [0.018, -0.01]]), C.orange, 'paint');
      if (!m) put(ast_plate(arm, 1.29, 1.53, -52 * D, 52 * D, 0.040, { r: 0.2, nt: 2, na: 4, bv: 0.015 }), C.shell, 'paint');
      // the glove (v0.27.0): gauntlet cuff, soft palm, four jointed fingers with knuckle pads and rubber tips, a two-part thumb
      at = 'RightHand'; const gx = 0.112, gy = 2.352;
      put(K.lathe([[0.105, -0.055], [0.150, -0.045], [0.158, -0.012], [0.142, 0.010], [0.130, 0.050], [0.105, 0.060]], 12), C.bone, 'paint', [gx, gy - 0.004, 1.695], [H, 0, 0]);
      put(K.lathe([[0.146, -0.012], [0.153, -0.006], [0.153, 0.008], [0.146, 0.014]], 12), C.orange, 'paint', [gx, gy - 0.004, 1.715], [H, 0, 0]);
      put(box(0.270, 0.150, 0.215, 0.045), GL, 'paint', [gx, gy, 1.810]);
      put(box(0.235, 0.050, 0.120, 0.022), GL, 'paint', [gx + 0.004, gy + 0.040, 1.905], [0.12, 0, 0]);      // knuckle bar
      put(box(0.190, 0.034, 0.120, 0.014), C.bone, 'paint', [gx, gy + 0.082, 1.800]);                        // plate on the back of the hand
      put(box(0.110, 0.012, 0.030, 0.004), C.orange, 'paint', [gx, gy + 0.100, 1.800]);
      put(box(0.200, 0.026, 0.150, 0.012), C.rubber, 'rubber', [gx, gy - 0.074, 1.815]);                     // grip on the palm
      const FING = [[0.107, 0.043, 0.162, 0.140], [0.036, 0.046, 0.176, 0.155], [-0.035, 0.044, 0.166, 0.145], [-0.102, 0.038, 0.140, 0.120]];   // sideways, radius, first and second length
      for (const [fx, fr, l1, l2] of FING) {
        const fz = 1.905, fy = gy + 0.018, k1 = fz + l1;
        at = 'RightHandIndex1'; put(K.cap(fr, fr * 0.98, l1 + 0.03, 7, 0.014), GL, 'paint', [gx + fx, fy, fz + l1 / 2], [H, 0, 0]);
        put(box(fr * 1.5, 0.026, l1 * 0.52, 0.009), C.mid, 'paint', [gx + fx, fy + fr * 0.94, fz + l1 * 0.50]);
        at = 'RightHandIndex2'; put(K.cap(fr * 0.94, fr * 0.72, l2, 7, 0.018), GL, 'paint', [gx + fx, fy, k1 + l2 / 2 + 0.006], [H, 0, 0]);
        put(box(fr * 1.25, 0.022, l2 * 0.42, 0.007), C.mid, 'paint', [gx + fx, fy + fr * 0.84, k1 + l2 * 0.42]);
        put(box(fr * 1.25, 0.020, l2 * 0.55, 0.006), C.rubber, 'rubber', [gx + fx, fy - fr * 0.80, k1 + l2 * 0.55]);
      }
      { const seg = (p0, p1, r0, r1, fin, hex) => { const v = new THREE.Vector3(...p1).sub(new THREE.Vector3(...p0)), l = v.length(), g = K.cap(r0, r1, l, 7, 0.014); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())); put(g, hex, fin, p0.map((q0, i) => (q0 + p1[i]) / 2)); };
        at = 'RightHandThumb1'; seg([0.180, 2.300, 1.735], [0.292, 2.226, 1.905], 0.060, 0.050, 'paint', GL);
        at = 'RightHandThumb2'; seg([0.280, 2.232, 1.885], [0.300, 2.215, 2.035], 0.049, 0.036, 'paint', GL); seg([0.300, 2.200, 1.950], [0.312, 2.196, 2.028], 0.038, 0.032, 'rubber', C.rubber); }
    });
    // wrist pad, left forearm: this is what he types on
    at = 'LeftForeArm';
    const wy = arm(1.42, 0, 0)[1];
    put(box(0.26, 0.09, 0.30, 0.025), C.dark, 'paint', [0.11, wy + 0.025, -1.41]);
    put(box(0.20, 0.02, 0.15, 0.006), 0x1c6f88, 'glow', [0.11, wy + 0.072, -1.45]);
    for (let i = 0; i < 3; i++) put(box(0.045, 0.024, 0.045, 0.008), i ? C.steel : C.orange, 'paint', [0.045 + i * 0.065, wy + 0.074, -1.315]);
    for (const z of [-1.29, -1.53]) put(box(0.30, 0.03, 0.03, 0.01), C.mid, 'metal', [0.11, wy + 0.045, z]);

    // ── LEGS ──
    both(m => {
      at = 'RightUpLeg';
      put(ast_plate(leg, 0.98, 1.25, 52 * D, 122 * D, 0.040, { r: 0.27, nt: 2, na: 4, bv: 0.016 }), C.shell, 'paint');
      put(ast_band(leg, 1.045, [[-0.034, -0.01], [-0.028, 0.020], [0.028, 0.020], [0.034, -0.01]]), C.dark, 'paint');
      if (!m) { const p = leg(1.10, 88 * D, 0.06); put(box(0.18, 0.22, 0.09, 0.025), C.mid, 'paint', p, [0, 0, 0]); put(box(0.19, 0.07, 0.10, 0.018), C.orange, 'paint', [p[0], p[1] + 0.085, p[2]]); }
      // knee: soft rings behind, orange cap in front
      for (const t of [0.70, 0.80]) put(ast_band(leg, t, [[-0.032, -0.02], [0, 0.022], [0.032, -0.02]]), C.dark, 'rubber', null, null, null, wKnee);
      const kc = () => ({ RightUpLeg: 0.5, RightLeg: 0.5 });
      put(ast_plate(leg, 0.63, 0.92, -46 * D, 46 * D, 0.055, { r: 0.28, nt: 3, na: 4, bv: 0.024, wide: u => 1 - 0.28 * Math.pow(Math.abs(u * 2 - 1), 2) }), C.orange, 'paint', null, null, null, kc);
      put(ast_plate(leg, 0.71, 0.84, -20 * D, 20 * D, 0.072, { r: 0.28, nt: 1, na: 2, bv: 0.012 }), C.dark, 'paint', null, null, null, kc);
      at = 'RightLeg';
      put(ast_plate(leg, 0.37, 0.60, -50 * D, 50 * D, 0.042, { r: 0.24, nt: 2, na: 4, bv: 0.016, wide: u => 0.82 + 0.18 * u }), C.shell, 'paint');
      put(ast_band(leg, 0.315, [[-0.045, -0.01], [-0.036, 0.040], [0.030, 0.044], [0.045, -0.01]]), C.mid, 'paint');
      put(ast_band(leg, 0.375, [[-0.016, -0.01], [-0.010, 0.026], [0.010, 0.026], [0.016, -0.01]]), C.orange, 'paint');
    });
    // boot soles: outline of the foot, pushed out a little, heel and tread apart
    {
      const pts = body.N.filter(n => /Right(Foot|ToeBase)$/.test(body.dom(n)) && n.p[1] < 0.13).map(n => [n.p[0], n.p[2]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const X = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = L => { const h = []; for (const p of L) { while (h.length > 1 && X(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
      const hull = half(pts).concat(half(pts.slice().reverse()));
      const clip = (L, x, s) => { const o = []; L.forEach((p, i) => { const r = L[(i + 1) % L.length], a = (p[0] - x) * s, b = (r[0] - x) * s; if (a >= 0) o.push(p); if (a * b < 0) { const k = a / (a - b); o.push([x, p[1] + (r[1] - p[1]) * k]); } }); return o; };
      const sole = (L, lift) => { const c = [0, 1].map(k => L.reduce((s, p) => s + p[k], 0) / L.length), R = (y, d) => L.slice().reverse().map(p => { const v = [p[0] - c[0], p[1] - c[1]], l = Math.hypot(...v) || 1; return [p[0] + v[0] / l * d, y, p[1] + v[1] / l * d]; });
        const mid = y => L.map(() => [c[0], y, c[1]]); return ast_grid([mid(0.002), R(0.002, 0.012), R(0.02, 0.03), R(lift, 0.032), R(lift + 0.014, 0.012), mid(lift + 0.014)], true); };
      const wToe = x => { const k = ss(0.38, 0.52, x); return { RightToeBase: k, RightFoot: 1 - k }; };
      both(() => { put(sole(clip(hull, 0.13, -1), 0.082), C.rubber, 'paint', null, null, null, wToe); put(sole(clip(hull, 0.19, 1), 0.066), C.rubber, 'paint', null, null, null, wToe); });
    }

    // ── one skinned mesh per finish, all on his own skeleton ──
    const addMesh = (g, mat, name, shadow) => { const s = new THREE.SkinnedMesh(g, mat); s.name = name; s.castShadow = shadow; s.receiveShadow = true; s.frustumCulled = false;
      s.position.copy(skin.position); s.quaternion.copy(skin.quaternion); s.scale.copy(skin.scale); skin.parent.add(s); s.bind(skin.skeleton, skin.bindMatrix); return s; };
    const F32 = (g, k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)), skinAt = (g, i, w) => { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(i, 4)); F32(g, 'skinWeight', w, 4); return g; };
    const hg = new THREE.BufferGeometry(); F32(hg, 'position', out.p, 3); F32(hg, 'normal', out.n, 3); F32(hg, 'color', out.c, 3); F32(hg, 'astFin', out.f, 2); skinAt(hg, out.i, out.w);
    const hard = addMesh(hg, ast_hook(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 34, specular: 0x8a8a8a }), false), 'ast_hard', true);
    const nv = visor.attributes.position.count, vi = [], vw = []; for (let i = 0; i < nv; i++) { vi.push(bone('Head'), 0, 0, 0); vw.push(1, 0, 0, 0); }
    const vm = ast_visorMat(), vMesh = addMesh(skinAt(visor, vi, vw), vm, 'ast_visor', false); vMesh.receiveShadow = false;
    vMesh.onBeforeRender = () => { vm.userData.u.uIn.value = level.id === 'wreck' ? 1 : 0; };
    const mg = new THREE.BufferGeometry(); F32(mg, 'position', mk.p, 3); F32(mg, 'normal', mk.n, 3); F32(mg, 'uv', mk.u, 2); skinAt(mg, mk.i, mk.w);
    addMesh(mg, K.decalMat.clone(), 'ast_marks', false);
    // the body itself keeps its own mesh object: only its geometry and material change
    skin.geometry = body.G; skin.material = ast_hook(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 0, specular: 0x000000 }), true);
    return { body: body.G.index.count / 3, hard: out.p.length / 9, visor: visor.index.count / 3, marks: mk.p.length / 9 };
  }

  async function loadAssets() {
    const sub = $('loading-sub');

    // Sanity: confirm GLTFLoader is available
    if (typeof THREE.GLTFLoader === 'undefined') {
      throw new Error('GLTFLoader not loaded — check CDN access');
    }

    // (v0.26.0) No palette texture any more: colours are baked into the mesh.
    // GLB — load astronaut model from external file
    sub.textContent = 'LOADING ASTRONAUT MESH…';
    const loader = new THREE.GLTFLoader();
    const gltf = await new Promise((resolve, reject) => {
      loader.load(
        ASSET_PATHS.astronautGLB,
        resolve,
        (xhr) => {
          if (xhr.lengthComputable) {
            const pct = Math.round((xhr.loaded / xhr.total) * 100);
            sub.textContent = 'LOADING ASTRONAUT MESH… ' + pct + '%';
          }
        },
        (err) => reject(new Error('GLB load failed (' + ASSET_PATHS.astronautGLB + '): ' + (err && err.message ? err.message : 'fetch error — are you serving over HTTP?')))
      );
    });

    // The suit: smooths the body, adds the hard shell, pack, visor and
    // stencils. Must run before the pilot clone below, so he gets it too.
    sub.textContent = 'FITTING THE SUIT…';
    let meshCount = 0;
    gltf.scene.traverse(obj => { if (obj.isMesh || obj.isSkinnedMesh) { obj.castShadow = true; obj.receiveShadow = true; meshCount++; } });
    if (meshCount === 0) throw new Error('No meshes found in GLB');
    const ast_info = ast_buildSuit(gltf.scene);
    astronautInfo = ast_info;

    astronautRoot = new THREE.Group();
    // The Mixamo-rigged model faces +X in local space, but our heading
    // convention is +Z. Pre-rotate the model by -90° so its forward
    // matches the world-space heading we set on astronautRoot.
    gltf.scene.rotation.y = -Math.PI / 2;
    astronautRoot.add(gltf.scene);
    // User wants astronaut at half scale — smaller human against bigger world
    astronautRoot.scale.setScalar(0.5);
    scene.add(astronautRoot);

    // Animations
    sub.textContent = 'WIRING ANIMATIONS…';
    if (!gltf.animations || gltf.animations.length === 0) {
      console.warn('No animations in GLB');
    } else {
      mixer = new THREE.AnimationMixer(gltf.scene);
      gltf.animations.forEach(clip => {
        const action = mixer.clipAction(clip);
        // Jump is a one-shot motion. Set LoopOnce + clampWhenFinished so the
        // clip plays once and holds the last frame. We also manipulate its
        // playhead manually (pause at takeoff, resume at landing-start).
        if (clip.name === 'Jump') {
          action.setLoop(THREE.LoopOnce);
          action.clampWhenFinished = true;
          jumpAction = action;
        }
        animClips[clip.name] = action;
      });
      setAnimation('Idle_Breath');
    }

    // ============================================================
    // SEATED ASTRONAUT — restored, with a live head.
    //
    // The frozen-pose approach works: play Crouch_Loop, advance to a
    // mid-stride frame, pause, and NEVER update the mixer again —
    // a paused action re-applies its pose on every mixer.update,
    // which would overwrite the head tracking below. So the mixer
    // is local to this block, ticked exactly once, and discarded.
    // The pose persists because nothing touches the bones after.
    //
    // HEAD TRACKING: the head bone (found by name) yaws toward the
    // craft's drift direction in body frame — fly sideways and the
    // pilot looks where he's going. Driven per-frame from
    // updateFlyer via window-scoped seatedHeadBone.
    // ============================================================
    {
      const SEATED_LOCAL = { x: -0.40, y: 0.72, z: 0.18 };
      const seatedRoot = new THREE.Group();
      seatedRoot.visible = false;
      if (typeof THREE.SkeletonUtils !== 'undefined') {
        const seatedClone = THREE.SkeletonUtils.clone(gltf.scene);
        seatedClone.traverse(o => {
          if (o.isMesh || o.isSkinnedMesh) { o.castShadow = o.castShadow && o.name !== 'ast_visor'; o.frustumCulled = false; }
          if (o.isBone && /head/i.test(o.name) && !seatedHeadBone) {
            seatedHeadBone = o;
          }
        });
        seatedClone.rotation.y = -Math.PI / 2;   // same pre-rotation as the walking rig
        seatedRoot.add(seatedClone);
        seatedRoot.scale.setScalar(0.5);
        seatedRoot.position.set(SEATED_LOCAL.x, SEATED_LOCAL.y, SEATED_LOCAL.z);
        const poseMixer = new THREE.AnimationMixer(seatedClone);
        const crouch = gltf.animations.find(c => c.name === 'Crouch_Loop');
        if (crouch) {
          const act = poseMixer.clipAction(crouch);
          act.play();
          poseMixer.update(0.35);   // tick once to the pose frame; never again
        }
        if (seatedHeadBone) seatedHeadRestY = seatedHeadBone.rotation.y;
      } else {
        console.warn('[flyer] SkeletonUtils unavailable — seat stays empty');
      }
      flyer.add(seatedRoot);
      flyer.userData.seatedAstronaut = seatedRoot;
    }

    // Position depends on cinematic state. If we're in cabin phase
    // (descent/landed), place inside the cabin. If in gameplay or hatch/emerge,
    // use normal world position.
    if (cine.phase === 'descent' || cine.phase === 'landed') {
      placeAstronautInCabin();
    } else {
      // Spawn position. With cinematic deprecated, the astronaut starts
      // here at scene load. Y is sampled from the terrain so the spawn
      // sits on the regolith heightfield rather than at a hardcoded depth.
      const sx = 0, sz = 4;
      player.pos.set(sx, shackletonScene.getGroundY(sx, sz), sz);
      astronautRoot.position.copy(player.pos);
      if (cine.phase !== 'gameplay') {
        astronautRoot.visible = false;
      }
      // Opening cinematic: seated at the O₂ tanks with the umbilical
      // attached, from the very first visible frame.
      if (opening.pending || opening.active) poseSeatedWake();
    }

    sub.textContent = 'READY · MESHES=' + meshCount + ' · ANIMS=' + (gltf.animations ? gltf.animations.length : 0);
    setTimeout(() => $('loading').classList.add('hide'), 300);
  }

