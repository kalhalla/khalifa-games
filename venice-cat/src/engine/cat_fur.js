/* PART: cat_fur. The cat's coat.
   Contract (called by the engine core):
     catFur(mesh)       once at start-up, straight after the cat's SkinnedMesh is made and bound (cat.mesh === mesh).
                        mesh.material is a MeshPhongMaterial with the baked colour map (mesh.material.map; its image loads
                        asynchronously from a data URL). Change the material, add shells or cards: whatever makes fur.
                        Anything added must follow the skeleton (mesh.skeleton, bind matrix identity, 25 bones).
     catFurFrame(dt)    every frame. No allocations.

   What it does:
     1. Coat shading at every quality level. The cat's MeshPhongMaterial is patched (onBeforeCompile), so lights, fog,
        skinning and the tone curve all stay three's own. Added: a strand-noise detail texture laid along the lie of the
        coat (three-plane projection of the bind pose, so it sticks to the skin), a little brown-black variation, wrapped
        diffuse, two Kajiya-Kay highlights that run across the hairs, and a soft rim so the black cat lifts off the paving.
     2. Shell fur at quality 2 and 1: fur_CONFIG.shells copies of the skinned mesh (same geometry, same skeleton, same
        patched shader with FUR_SHELL defined), each pushed out along the skin normal in the vertex shader and combed
        towards the tail and down the legs. Alpha-tested (opaque queue, depth written): nothing to sort against the foliage
        or the water. They cast no shadows. Half the shells at quality 1, none at 0, and fewer still when the camera is far (the game view).
     3. A per-vertex coat length (attribute furDir.w, metres) from the bones and, once the colour map has loaded, from its
        pixels: anything that is not charcoal (eyes, nose, inner ears, pads) grows nothing, and the shader also refuses to
        draw a hair over a coloured texel, so the eyes stay clean.
   The shells sit on layer 1, which catFur enables on the main camera only: the water's mirror camera never draws them. */
const fur_CONFIG = {
  shells: 8,            // at quality 2 close up (camera nearer than farDist); half at quality 1; none at 0
  midDist: 9, tiles: [1, 0.6, 0.3],   // strand texture repeats per band of camera distance (near, mid, far)
  roots: [0.66, 0.78, 0.9],            // how dark the roots are per band: far off, root-and-tip contrast only reads as mottling
  dull: [0.35, 0.7, 1.0],              // and how dull they are
  sheens: [1, 0.7, 0.4],               // far off the highlights merge into a grey wash: hold them back
  farDist: 20,          // camera further than this from the cat (the game view is 40): three shells of eight, two of four
  length: 1.0,          // scales every hair
  body: 0.0085,         // hair lengths in metres, by region
  chest: 0.0125, belly: 0.0105, tail: 0.0105, cheek: 0.0085, face: 0.004, muzzle: 0.002, ear: 0.0018,
  legUpper: 0.006, legLower: 0.0038, paw: 0.0022,
  up: 0.62, lean: 0.78, // a hair tip ends this far (in hair lengths) off the skin, and this far back along the comb
  tile: 0.06,           // metres of coat covered by one repeat of the strand texture
  rim: 0.5,             // strength of the rim
  sheen: 1.0            // strength of the hair highlights
};
const fur_U = { tex: { value: null }, tile: { value: 1 }, len: { value: fur_CONFIG.length }, rim: { value: fur_CONFIG.rim }, sheen: { value: fur_CONFIG.sheen } };
const fur_shells = [];
let fur_mesh = null, fur_ready = false, fur_shown = -1, fur_band = -1, fur_base = null;
let fur_seed = 20261;
function fur_rnd() { fur_seed = (fur_seed * 1664525 + 1013904223) >>> 0; return fur_seed / 4294967296; }

// The strand texture. R: hair heights (short streaks, each its own height, spread evenly from 0 to 1 so a shell at height h
// keeps about 1-h of them). G: soft clumps. B: long thin streaks that shift the highlight from hair to hair. x runs along the hair.
function fur_makeTex() {
  const N = 256, px = new Uint8Array(N * N * 4), f = new Float32Array(N * N), order = new Uint32Array(N * N);
  const dab = (cx, cy, ru, rv, h, peak) => {
    const x0 = Math.floor(cx - ru), x1 = Math.ceil(cx + ru), y0 = Math.floor(cy - rv), y1 = Math.ceil(cy + rv);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const a = (x - cx) / ru, b = (y - cy) / rv, q = 1 - a * a - b * b; if (q <= 0) continue;
      const i = ((y % N + N) % N) * N + ((x % N) + N) % N;
      if (peak) { if (h * q > f[i]) f[i] = h * q; } else f[i] += h * q * q;
    }
  };
  const store = ch => {                             // rank every texel: the channel ends up evenly spread over 0..255
    for (let i = 0; i < N * N; i++) order[i] = i;
    order.sort((a, b) => f[a] - f[b]);
    for (let r = 0; r < N * N; r++) px[order[r] * 4 + ch] = Math.round(r / (N * N - 1) * 255);
  };
  f.fill(0);
  for (let gy = 0; gy < N; gy += 4) for (let gx = 0; gx < N; gx += 8) dab(gx + fur_rnd() * 8, gy + fur_rnd() * 4, 9 + fur_rnd() * 7, 2.6 + fur_rnd() * 1.6, 0.3 + 0.7 * fur_rnd(), true);
  for (let i = 0; i < N * N; i++) f[i] += fur_rnd() * 0.02;
  store(0);
  f.fill(0); for (let k = 0; k < 420; k++) dab(fur_rnd() * N, fur_rnd() * N, 26 + fur_rnd() * 30, 9 + fur_rnd() * 10, fur_rnd() - 0.5, false);
  store(1);
  f.fill(0); for (let k = 0; k < 3200; k++) dab(fur_rnd() * N, fur_rnd() * N, 22 + fur_rnd() * 26, 1.8 + fur_rnd() * 1.6, fur_rnd() - 0.5, false);
  store(2);
  for (let i = 0; i < N * N; i++) px[i * 4 + 3] = 255;
  const t = new THREE.DataTexture(px, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// Coat length per vertex, and one agreed normal for vertices that share a place (the model is split along texture seams;
// shells would tear there if each copy went its own way). `img` is the loaded colour map, or null before it arrives.
let fur_weld = null, fur_nbr = null, fur_nbrAt = null;
function fur_lengths(geo, img) {
  const C = fur_CONFIG, pos = geo.attributes.position, nrm = geo.attributes.normal, uv = geo.attributes.uv, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, n = pos.count;
  let at = geo.attributes.furDir;
  if (!at) {
    at = new THREE.BufferAttribute(new Float32Array(n * 4), 4); geo.setAttribute('furDir', at);
    // weld by position
    const seen = new Map(); fur_weld = new Uint32Array(n); let m = 0;
    for (let i = 0; i < n; i++) { const k = Math.round(pos.getX(i) * 20000) + ',' + Math.round(pos.getY(i) * 20000) + ',' + Math.round(pos.getZ(i) * 20000); let w = seen.get(k); if (w === undefined) { w = m++; seen.set(k, w); } fur_weld[i] = w; }
    const acc = new Float32Array(m * 3);
    for (let i = 0; i < n; i++) { const w = fur_weld[i] * 3; acc[w] += nrm.getX(i); acc[w + 1] += nrm.getY(i); acc[w + 2] += nrm.getZ(i); }
    for (let i = 0; i < n; i++) { const w = fur_weld[i] * 3, l = Math.hypot(acc[w], acc[w + 1], acc[w + 2]) || 1; at.setXYZ(i, acc[w] / l, acc[w + 1] / l, acc[w + 2] / l); }
    // neighbours of each welded vertex, as one flat list
    const sets = []; for (let i = 0; i < m; i++) sets.push(new Set());
    const ix = geo.index;
    for (let t = 0; t < ix.count; t += 3) { const a = fur_weld[ix.getX(t)], b = fur_weld[ix.getX(t + 1)], c = fur_weld[ix.getX(t + 2)]; sets[a].add(b).add(c); sets[b].add(a).add(c); sets[c].add(a).add(b); }
    fur_nbrAt = new Uint32Array(m + 1); let tot = 0; for (let i = 0; i < m; i++) { fur_nbrAt[i] = tot; tot += sets[i].size; } fur_nbrAt[m] = tot;
    fur_nbr = new Uint32Array(tot); let o = 0; for (let i = 0; i < m; i++) for (const j of sets[i]) fur_nbr[o++] = j;
  }
  const m = fur_nbrAt.length - 1, len = new Float32Array(m), bare = new Uint8Array(m);
  // Bones: 0 head, 1-3 spine, 4-10 tail, 11-22 legs (upper, lower, paw) x 4, 23-24 ears
  const region = (b, x, y, z, nx, ny, nz) => {
    if (b === 0) return y > 0.7 ? C.ear : z > 0.43 ? C.muzzle : (Math.abs(nx) > 0.55 && y < 0.63 && z < 0.4) ? C.cheek : C.face;
    if (b >= 23) return C.ear;
    if (b >= 11) return [C.legUpper, C.legLower, C.paw][(b - 11) % 3];
    if (b >= 4) return C.tail;
    if (b === 1 && nz > 0.25 && y < 0.52) return C.chest;
    if (ny < -0.45) return C.belly;
    return C.body;
  };
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), nx = at.getX(i), ny = at.getY(i), nz = at.getZ(i);
    let l = 0;
    for (let j = 0; j < 4; j++) { const w = sw.getComponent(i, j); if (w > 0) l += w * region(si.getComponent(i, j), x, y, z, nx, ny, nz); }
    if (y < 0.012 && ny < -0.3) l = 0;              // the soles
    len[fur_weld[i]] = l;
  }
  if (img) {
    // anything in the colour map that is not charcoal is skin, eye or nose
    const S = Math.min(1024, img.naturalWidth || 1024), cv = document.createElement('canvas'); cv.width = cv.height = S;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, S, S);
    const d = g.getImageData(0, 0, S, S).data, ix = geo.index;
    const skin = (u, v) => {
      const xx = Math.min(S - 1, Math.max(0, Math.floor(u * S))), yy = Math.min(S - 1, Math.max(0, Math.floor(v * S))), o = (yy * S + xx) * 4;
      const r = d[o], gg = d[o + 1], bl = d[o + 2], hi = Math.max(r, gg, bl), lo = Math.min(r, gg, bl);
      return hi - lo > 34 || hi > 125;
    };
    // look inside every triangle, not just at its corners: an eye may be painted across a few large faces
    for (let t = 0; t < ix.count; t += 3) {
      const a = ix.getX(t), b = ix.getX(t + 1), c = ix.getX(t + 2);
      const ua = uv.getX(a), va = uv.getY(a), ub = uv.getX(b), vb = uv.getY(b), uc = uv.getX(c), vc = uv.getY(c);
      let hit = false;
      for (let i = 0; i <= 6 && !hit; i++) for (let j = 0; j <= 6 - i; j++) {
        const wa = (i + 0.25) / 6.75, wb = (j + 0.25) / 6.75, wc = 1 - wa - wb; if (wc < 0.02) continue;
        if (skin(ua * wa + ub * wb + uc * wc, va * wa + vb * wb + vc * wc)) { hit = true; break; }
      }
      if (hit) { bare[fur_weld[a]] = 1; bare[fur_weld[b]] = 1; bare[fur_weld[c]] = 1; }
    }
    // one ring wider (this also catches the pupils, which are as dark as the coat)
    const grown = new Uint8Array(m);
    for (let i = 0; i < m; i++) { if (bare[i]) { grown[i] = 1; continue; } for (let k = fur_nbrAt[i]; k < fur_nbrAt[i + 1]; k++) if (bare[fur_nbr[k]]) { grown[i] = 1; break; } }
    bare.set(grown);
  }
  // soften, keeping bare skin bare
  const tmp = new Float32Array(m);
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < m; i++) { if (bare[i]) len[i] = 0; let s = len[i] * 2, c = 2; for (let k = fur_nbrAt[i]; k < fur_nbrAt[i + 1]; k++) { const j = fur_nbr[k]; s += bare[j] ? 0 : len[j]; c++; } tmp[i] = s / c; }
    len.set(tmp);
  }
  for (let i = 0; i < n; i++) at.setW(i, bare[fur_weld[i]] ? 0 : len[fur_weld[i]]);
  at.needsUpdate = true;
}

/* ---- the shader patch, shared by the coat itself and by every shell ---- */
const fur_VERT_PARS = `
attribute vec4 furDir;
uniform float uFurH; uniform float uFurLen;
varying vec3 vFurP; varying vec3 vFurN; varying vec3 vFurT; varying float vFurL; varying float vFurLeg;
`;
const fur_VERT = `
{
  vec3 furN0 = furDir.xyz;
  float furLeg = smoothstep( 0.34, 0.14, position.y );
  vec3 furC = vec3( 0.0, -0.3 - 1.6 * furLeg, -1.0 );               // the comb: towards the tail, and down the legs
  vec3 furT0 = furC - furN0 * dot( furC, furN0 ) + vec3( 0.0, -1e-3, 1e-3 );
  furT0 /= max( length( furT0 ), 1e-4 );
  vFurP = position; vFurN = furN0; vFurL = furDir.w; vFurLeg = furLeg;
  #ifdef FUR_SHELL
    transformed += ( furN0 * ( uFurH * FUR_UP ) + furT0 * ( uFurH * sqrt( uFurH ) * FUR_LEAN ) ) * ( furDir.w * uFurLen );
  #endif
  #ifdef USE_SKINNING
    furT0 = ( skinMatrix * vec4( furT0, 0.0 ) ).xyz;
  #endif
  vFurT = normalMatrix * furT0;
}
`;
const fur_FRAG_PARS = `
uniform sampler2D uFurTex;
uniform float uFurH; uniform float uFurShade; uniform float uFurGloss; uniform float uFurRim; uniform float uFurSheen; uniform float uFurTile;
varying vec3 vFurP; varying vec3 vFurN; varying vec3 vFurT; varying float vFurL; varying float vFurLeg;
float furK = 0.0; float furRimF = 0.0; float furTip = 1.0;
vec3 furHairA = vec3( 1.0, 0.0, 0.0 ); vec3 furHairB = vec3( 1.0, 0.0, 0.0 );
`;
// after map_fragment: where is there fur, and what do the strands look like here
const fur_FRAG_MAP = `
vec4 furS; float furStrand;
{
  float furHi = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ), furLo = min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) );
  float furSkin = max( smoothstep( 0.05, 0.11, furHi - furLo ), smoothstep( 0.2, 0.34, furHi ) );
  furK = ( 1.0 - furSkin ) * smoothstep( 0.0002, 0.0016, vFurL );
  vec3 an = abs( normalize( vFurN ) );
  vec3 w = an * an; w *= w; w /= ( w.x + w.y + w.z );
  vec3 p = vFurP * ( FUR_SCALE * uFurTile );
  vec4 sxa = texture2D( uFurTex, p.zy ), sxb = texture2D( uFurTex, p.yz + 0.37 );
  vec4 sx = mix( sxa, sxb, step( 0.5, vFurLeg ) );                   // on the legs the hairs run down, not back
  vec4 sy = texture2D( uFurTex, p.zx + 0.61 );
  vec4 sz = texture2D( uFurTex, p.yx + 0.19 );
  furS = sx * w.x + sy * w.y + sz * w.z;
  furStrand = an.x > an.y ? ( an.x > an.z ? sx.r : sz.r ) : ( an.y > an.z ? sy.r : sz.r );
  #ifdef FUR_SHELL
    if ( furK < 0.5 || furStrand < mix( 0.1, 0.93, uFurH ) ) discard;
    furTip = 0.55 + 0.45 * uFurH;
  #endif
  float furBlotch = 0.5 + 0.5 * sin( vFurP.x * 31.0 + sin( vFurP.z * 23.0 ) * 1.7 ) * sin( vFurP.z * 17.0 + vFurP.y * 27.0 );
  vec3 furTint = mix( vec3( 0.95, 0.97, 1.04 ), vec3( 1.09, 1.0, 0.9 ), furBlotch * 0.4 + furS.g * 0.25 + 0.15 );   // blue-black to brown-black
  float furV = 0.87 + 0.2 * furS.r + 0.06 * furS.g;
  #ifdef FUR_SHELL
    furV *= uFurShade;
  #else
    furV *= mix( 1.0, uFurShade, smoothstep( 0.0012, 0.004, vFurL ) );   // roots are dark only where hairs stand over them
  #endif
  diffuseColor.rgb *= mix( vec3( 1.0 ), furTint * furV, furK );
}
`;
// after normal_fragment_maps: the hair directions for the highlights, a little relief, the rim
const fur_FRAG_NORMAL = `
{
  vec3 furV3 = normalize( vViewPosition );
  vec3 furT = vFurT - normal * dot( vFurT, normal );
  furT /= max( length( furT ), 1e-4 );
  vec3 furB = cross( normal, furT );
  normal = normalize( normal + furB * ( ( furS.b - 0.5 ) * 0.3 * furK ) + furT * ( ( furS.r - 0.5 ) * 0.12 * furK ) );
  float furShift = ( furS.b - 0.5 ) * 0.3 + ( furS.g - 0.5 ) * 0.05;
  furHairA = normalize( furT + normal * ( FUR_LIE - 0.12 + furShift ) );
  furHairB = normalize( furT + normal * ( FUR_LIE + 0.22 + furShift * 1.6 ) );
  float furNV = saturate( dot( normal, furV3 ) );
  furRimF = pow( 1.0 - furNV, 4.5 ) * ( 0.8 + 0.4 * furS.r ) * smoothstep( -0.35, 0.35, dot( normal, ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) );   // top edges only: the underside sits on its own shadow
}
`;
function fur_lightChunk() {
  const src = THREE.ShaderChunk.lights_phong_pars_fragment;
  const a = 'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );';
  const b = 'reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;';
  if (!src.includes(a) || !src.includes(b)) return null;            // a different three: keep its own lighting
  return src.replace(a, `float furNL = dot( geometryNormal, directLight.direction );
	float dotNL = mix( saturate( furNL ), saturate( ( furNL + 0.15 ) / 1.15 ) * 0.9, furK );`).replace(b, `vec3 furPlain = irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
	vec3 furH = normalize( directLight.direction + geometryViewDir );
	float furTA = dot( furHairA, furH ), furTB = dot( furHairB, furH );
	float furLit = smoothstep( -0.1, 0.55, furNL );
	vec3 furSpec = ( vec3( 0.62, 0.66, 0.74 ) * ( 0.06 * pow( max( 1.0 - furTA * furTA, 0.0 ), 80.0 ) ) + vec3( 0.52, 0.42, 0.34 ) * ( 0.004 * pow( max( 1.0 - furTB * furTB, 0.0 ), 12.0 ) ) ) * ( uFurGloss * uFurSheen * furLit );
	furSpec += vec3( 0.6, 0.62, 0.68 ) * ( furRimF * uFurRim * 0.1 * smoothstep( -0.5, 0.4, furNL ) );
	reflectedLight.directSpecular += mix( furPlain, furPlain * 0.6 + directLight.color * furSpec * furTip, furK );`);
}
const fur_FRAG_END = `
#if defined( RE_IndirectDiffuse )
  reflectedLight.indirectSpecular += irradiance * ( furRimF * uFurRim * 0.14 * furK * furTip );
#endif
`;
function fur_patch(mat, shell) {
  const C = fur_CONFIG, own = mat.userData.fur = { h: { value: 0 }, shade: { value: 1 }, gloss: { value: 1 } };
  const light = fur_lightChunk();
  mat.defines = Object.assign({}, mat.defines, {
    FUR_UP: C.up.toFixed(4), FUR_LEAN: C.lean.toFixed(4), FUR_LIE: (C.up / C.lean * 0.6).toFixed(4), FUR_SCALE: (1 / C.tile).toFixed(4)
  });
  if (shell) mat.defines.FUR_SHELL = 1;
  mat.onBeforeCompile = sh => {
    sh.uniforms.uFurTex = fur_U.tex; sh.uniforms.uFurTile = fur_U.tile; sh.uniforms.uFurLen = fur_U.len; sh.uniforms.uFurRim = fur_U.rim; sh.uniforms.uFurSheen = fur_U.sheen;
    sh.uniforms.uFurH = own.h; sh.uniforms.uFurShade = own.shade; sh.uniforms.uFurGloss = own.gloss;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + fur_VERT_PARS)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + fur_VERT);
    let f = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + fur_FRAG_PARS)
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + fur_FRAG_MAP)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + fur_FRAG_NORMAL);
    if (light) f = f.replace('#include <lights_phong_pars_fragment>', light).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + fur_FRAG_END);
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => 'fur' + (shell ? 1 : 0);
  mat.needsUpdate = true;
  return own;
}

function fur_maskFromMap() {
  if (fur_ready || !fur_mesh) return;
  const map = fur_mesh.material.map, img = map && map.image;
  if (map && !(img && img.complete && img.naturalWidth > 0)) return;  // not loaded yet
  try { fur_lengths(fur_mesh.geometry, img || null); } catch (e) { /* a canvas that cannot be read: keep the bone-only lengths */ }
  fur_ready = true; fur_shown = -1;
}
function catFur(mesh) {
  const C = fur_CONFIG;
  fur_mesh = mesh;
  fur_U.tex.value = fur_makeTex();
  fur_lengths(mesh.geometry, null);
  fur_base = fur_patch(mesh.material, false);
  const src = mesh.material;
  for (let i = 0; i < C.shells; i++) {
    const m = new THREE.MeshPhongMaterial({ map: src.map, shininess: src.shininess, specular: src.specular, emissive: src.emissive });
    fur_patch(m, true);
    const s = new THREE.SkinnedMesh(mesh.geometry, m);
    s.bind(mesh.skeleton, mesh.bindMatrix);         // the same skeleton: posed once, drawn by all
    s.castShadow = false; s.receiveShadow = mesh.receiveShadow; s.frustumCulled = false; s.visible = false;
    s.layers.set(1); s.renderOrder = mesh.renderOrder;
    (mesh.parent || scene).add(s); fur_shells.push(s);
  }
  camera.layers.enable(1);                          // the main view draws the shells; the water's mirror camera does not
  const img = mesh.material.map && mesh.material.map.image;
  if (img && img.addEventListener) img.addEventListener('load', fur_maskFromMap);
  fur_maskFromMap();
}
function catFurFrame(dt) {
  if (!fur_mesh) return;
  if (!fur_ready) fur_maskFromMap();
  const C = fur_CONFIG, lvl = quality.level;
  const d2 = camera.position.distanceToSquared(cat.pos), band = d2 > C.farDist * C.farDist ? 2 : d2 > C.midDist * C.midDist ? 1 : 0;
  // further off: coarser strands (the grain stays near a pixel wide instead of boiling) and a quieter sheen
  fur_U.tile.value = C.tiles[band]; fur_U.sheen.value = C.sheen * C.sheens[band];
  let want = !fur_ready || !fur_mesh.visible ? 0 : lvl >= 2 ? C.shells : lvl === 1 ? C.shells >> 1 : 0;
  if (band === 2 && want > 1) want = Math.ceil(want * 0.375);   // 8 -> 3, 4 -> 2
  if (want === fur_shown && band === fur_band) return;
  fur_shown = want; fur_band = band;
  const root = C.roots[band], dull = C.dull[band];
  for (let i = 0; i < fur_shells.length; i++) {
    const s = fur_shells[i], on = i < want; s.visible = on; if (!on) continue;
    const h = (i + 1) / want, o = s.material.userData.fur;
    o.h.value = h; o.shade.value = root + (1.0 - root) * h; o.gloss.value = dull + (1.1 - dull) * h;
  }
  // under shells the skin is the hairs' roots: darker and duller. With none, it is the whole coat.
  fur_base.shade.value = want ? root : 1; fur_base.gloss.value = want ? dull : 0.8;
}
