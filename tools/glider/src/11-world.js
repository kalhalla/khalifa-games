function createWorld(THREE, opts = {}) {
  const seed = opts.seed ?? 7;
  const wind = opts.wind || null;   // if provided, windward slopes get a warm tint

  // ---------- seeded 2D simplex noise ------------------------------------
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const noise = (() => {
    const rand = mulberry32(seed * 1013 + 17);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = (rand() * (i + 1)) | 0;
      [p[i], p[j]] = [p[j], p[i]];
    }
    const perm = new Uint8Array(512);
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
    const G = [1,1, -1,1, 1,-1, -1,-1, 1,0, -1,0, 0,1, 0,-1];
    const F2 = 0.5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
    return function (xin, yin) {
      const s = (xin + yin) * F2;
      const i = Math.floor(xin + s), j = Math.floor(yin + s);
      const t = (i + j) * G2;
      const x0 = xin - (i - t), y0 = yin - (j - t);
      const i1 = x0 > y0 ? 1 : 0, j1 = x0 > y0 ? 0 : 1;
      const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2;
      const x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2;
      const ii = i & 255, jj = j & 255;
      let n = 0, tt, g;
      tt = 0.5 - x0 * x0 - y0 * y0;
      if (tt > 0) { g = (perm[ii + perm[jj]] & 7) * 2; tt *= tt; n += tt * tt * (G[g] * x0 + G[g + 1] * y0); }
      tt = 0.5 - x1 * x1 - y1 * y1;
      if (tt > 0) { g = (perm[ii + i1 + perm[jj + j1]] & 7) * 2; tt *= tt; n += tt * tt * (G[g] * x1 + G[g + 1] * y1); }
      tt = 0.5 - x2 * x2 - y2 * y2;
      if (tt > 0) { g = (perm[ii + 1 + perm[jj + 1]] & 7) * 2; tt *= tt; n += tt * tt * (G[g] * x2 + G[g + 1] * y2); }
      return 70 * n; // ~[-1, 1]
    };
  })();

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sstep = (e0, e1, v) => { const t = clamp((v - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };

  // ---------- the analytic height function -------------------------------
  // An endless alpine corridor along +Z: green rolling floor, a river that
  // meanders and pools into lakes (water level y = 0), scattered peaks that
  // keep clear of the river, and big snow ranges walling both flanks.

  // ---- generation space: unbounded float64 coordinates the noise consumes.
  // ---- render space: what the scene and physics see, kept near the origin
  // ---- by rebase() so float32 vertex math never degrades.
  let originX = 0, originZ = 0;   // generation-space position of the render origin

  const isCoast = opts.map === 'coastal';
  // third world: generator, palette, props and water live in createHighland*()
  const isHigh = opts.map === 'highland';
  const sites = placeGround(opts.map || 'alpine', seed);     // hand-picked launch sites (places.js), null for every other seed
  const hgen = isHigh ? createHighlandGen(noise, seed, sites) : null;
  const hlook = isHigh ? createHighlandLook(THREE, hgen, noise, wind) : null;
  const hscatter = isHigh && opts.props ? createHighlandScatter(THREE, hgen, opts.props, noise, seed, sites) : null;
  const hTree = isHigh ? hgen.newInfo() : null;   // reused info objects: no allocation per cell

  function genRiverCenter(z) {
    return 90 * Math.sin(z * 0.004) + 60 * noise(31.7, z * 0.0019);
  }
  function riverCenter(z) { return (isHigh ? hgen.riverCenter(z + originZ) : genRiverCenter(z + originZ)) - originX; }

  // ---- coastal archipelago: white-cliff island plateaus in open sea -------
  function genHeightCoast(x, z) {
    const seabed = -13 + 5 * noise(x * 0.0011 + 4.4, z * 0.0011);

    // island field: big blobs biased toward the corridor centreline
    const d = Math.abs(x - genRiverCenter(z));
    let f = 0.5 + 0.5 * noise(x * 0.0016, z * 0.0016)
          + 0.14 * (0.5 + 0.5 * noise(x * 0.004 + 13.1, z * 0.004))
          + 0.20 * Math.exp(-(d * d) / (260 * 260));

    // beaches: in 'cove' sectors the cliff edge relaxes into a sandy ramp
    const cove = Math.max(0, noise(x * 0.0019 - 27.5, z * 0.0019 + 8.8));
    const land = (1 - cove) * sstep(0.78, 0.84, f) + cove * sstep(0.70, 0.88, f);

    const plateau = 24 + 26 * (0.5 + 0.5 * noise(x * 0.0008 + 40.2, z * 0.0008))
                  + 7 * noise(x * 0.012, z * 0.012)
                  + 1.5 * noise(x * 0.06, z * 0.06);
    let h = seabed + land * (plateau - seabed);

    // sea stacks: sparse, sharp, narrow towers offshore
    const st = sstep(0.86, 0.92, 0.5 + 0.5 * noise(x * 0.006 - 31.3, z * 0.006 + 17.9));
    h = Math.max(h, seabed + st * (16 + 9 * noise(x * 0.02 + 3, z * 0.02)));
    return h;
  }

  function genHeight(x, z) {
    let h = 14 + 26 * (0.5 + 0.5 * noise(x * 0.0012, z * 0.0012))   // rolling base
          + 14 * noise(x * 0.005 + 7.3, z * 0.005)                    // hills
          + 3  * noise(x * 0.03, z * 0.03)                            // facet roughness
          + 1.4 * noise(x * 0.085, z * 0.085);                         // fine detail (3 m grid)

    const d = Math.abs(x - genRiverCenter(z));                        // distance to river

    // interior peaks (ridged noise), fading out near the river
    const ridge = 1 - Math.abs(noise(x * 0.0025 + 5.1, z * 0.0025 - 3.7));
    h += ridge * ridge * ridge * 60 * sstep(70, 220, d);

    // flanking ranges
    const wall = sstep(230, 620, Math.abs(x));
    h += wall * (75 + 60 * (0.5 + 0.5 * noise(x * 0.003 + 9.2, z * 0.003)));

    // river / lake carve: pull terrain toward y = -9 near the centreline;
    // a slow noise widens the channel into lakes now and then
    const lake = Math.max(0, noise(11.1, z * 0.0016));
    const w = 26 + 230 * lake * lake;
    const g = Math.exp(-(d * d) / (w * w));
    h = h * (1 - g) + (-9) * g;

    return h;
  }
  const genH = isHigh ? hgen.height : (x, z) => (isCoast ? genHeightCoast(x, z) : genHeight(x, z));
  // levelling pads (legacy worlds): the strips module flattens the ground
  // under each landing strip. surfH is what everything visible and solid uses;
  // genH stays the untouched natural terrain the strip search reads.
  let padFn = null;
  const surfH = (gx, gz) => { const h = genH(gx, gz); return padFn ? padFn(gx, gz, h) : h; };
  function height(x, z) { return surfH(x + originX, z + originZ); }
  function naturalHeight(x, z) { return genH(x + originX, z + originZ); }

  function surfaceNormal(x, z, e = 4) {
    const hx = height(x + e, z) - height(x - e, z);
    const hz = height(x, z + e) - height(x, z - e);
    return new THREE.Vector3(-hx, 2 * e, -hz).normalize();
  }

  // ---------- what the ground is made of -----------------------------------
  // Per grid vertex: bytes [rock, field, wet, moor,  sky, forest, pad, shore,
  // normal15.x, normal15.z, marine, 0]. The shader does the painting; this only
  // says what grows where. Returns the height (one evaluation for both).
  let treeMask = null;        // (genX, genZ) -> true where nothing may be planted
  let fieldU = 0, fuZ = NaN, fuC = 0;               // cross-glen coordinate of the last vertex: the field strips run along it
  const hCell = isHigh ? hgen.newInfo() : null;
  function classify(gx, gz, out, o) {
    const wood = noise(gx * 0.008 + 99, gz * 0.008);          // the tree scatter's own density field
    if (isHigh) {
      const h = hgen.info(gx, gz, hCell).h;
      if (gz !== fuZ) { fuZ = gz; fuC = hgen.riverCenter(gz); }
      fieldU = gx - fuC;
      hlook.classify(hCell, wood, out, o);
      if (sites !== null && out[o + 5] > 0 && sites.fan(gx, gz, h)) out[o + 5] = 0;
      return h;
    }
    const h = surfH(gx, gz), lo = isCoast ? 4 : 3, hi = isCoast ? 70 : 46;
    out[o] = out[o + 1] = out[o + 2] = out[o + 3] = 0;
    out[o + 5] = 255 * sstep(-0.2, 0.15, wood) * sstep(lo - 1, lo + 1.5, h) * (1 - sstep(hi - 6, hi + 3, h));
    if (sites !== null && out[o + 5] > 0 && sites.fan(gx, gz, h)) out[o + 5] = 0;
    out[o + 6] = h > 1 && treeMask ? (treeMask(gx, gz) ? 255 : treeMask(gx, gz, 15) ? 120 : 0) : 0;
    out[o + 7] = isCoast ? 40 : 120;
    out[o + 10] = isCoast ? 255 : 0; out[o + 11] = 0;
    return h;
  }
  // sky openness from the curvature of a coarse lattice (own height against rings one and two nodes out)
  const openness = (c, near4, far4, k) => clamp(0.93 - ((near4 + far4) * 0.125 - c) * k, 0.3, 1);

  // ---------- chunk-streamed terrain ---------------------------------------
  const CHUNK = 240, SEGS = 80, RADIUS = 3;       // 7×7 grid alive, 3 m grid
  const STEP = CHUNK / SEGS, VSEG = SEGS + 1;
  const terrainWind = wind;

  const group = new THREE.Group();
  const terrainMat = GROUND.terrainMaterial(opts.map || 'alpine', terrainWind, null);
  const terrainLod = [terrainMat, terrainMat, GROUND.terrainMaterial(opts.map || 'alpine', terrainWind, null, false, 1), GROUND.terrainMaterial(opts.map || 'alpine', terrainWind, null, false, 2)];   // by distance in chunks
  // Two triangles per cell, split along whichever diagonal is nearer level: a
  // fixed pattern cuts notches into every knife-edge ridge that crosses it.
  function split(I, k, a, V, h00, h10, h01, h11) {
    const b = a + V; I[k] = a; I[k + 1] = b;
    if (Math.abs(h00 - h11) < Math.abs(h10 - h01)) { I[k + 2] = b + 1; I[k + 3] = a; I[k + 4] = b + 1; I[k + 5] = a + 1; }
    else { I[k + 2] = a + 1; I[k + 3] = a + 1; I[k + 4] = b; I[k + 5] = b + 1; }
  }
  function groundGeometry(V, cells) {
    const g = new THREE.BufferGeometry(), n = V * V;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(n * 4), 4, true));
    for (const k of ['aA', 'aB', 'aC']) g.setAttribute(k, new THREE.BufferAttribute(new Uint8Array(n * 4), 4, true));
    if (isHigh) g.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(n), 1));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(cells * 6), 1)); g.boundingSphere = new THREE.Sphere();
    return g;
  }

  // biome bytes [rock, moor, no-tufts, field] on the same torus as the height texture (desktop: the tufts read it)
  const bioTex = GROUND.HI ? new THREE.DataTexture(new Uint8Array(640 * 640 * 4), 640, 640) : null;
  const bioBlock = GROUND.HI ? new THREE.DataTexture(new Uint8Array(SEGS * SEGS * 4), SEGS, SEGS) : null;
  if (bioTex) { bioTex.wrapS = bioTex.wrapT = THREE.RepeatWrapping; bioTex.minFilter = bioTex.magFilter = THREE.LinearFilter; bioTex.needsUpdate = true; GROUND.tuftUniforms.uBiome.value = bioTex; }
  // the textures belong to this world: go when its material goes (rebuildWorld disposes materials)
  terrainMat.addEventListener('dispose', () => { heightTex.dispose(); if (bioTex) bioTex.dispose(); });

  // Trees. c.trees keeps every chunk's trunks as an (undrawn) InstancedMesh: it is the
  // record the crash code reads and tilts. What you see is drawn by fartrees.js.
  const SYL = GROUND.spruce.SYLVA;
  const treeGeo = GROUND.spruce();
  const treeMat = new THREE.MeshBasicMaterial({ visible: false }), propMat = GROUND.foliageMaterial('props', wind);
  const MAX_TREES = 220, TREE_R = -1;
  const treeSphere = new THREE.Sphere(new THREE.Vector3(120, 60, 120), 215);
  // who grows in this country: indices into SYL.DEF, at most SYL.SLOTS of them (one impostor sheet per map)
  const FLORA = (() => {
    const v = k => SYL.variants(k), all = (isHigh ? [...v('pine'), ...v('birch'), ...v('oak'), ...v('rowan'), v('spruce')[1], ...v('snag')]
      : isCoast ? [...v('pine'), ...v('windpine'), ...v('spruce').slice(0, 3), ...v('birch').slice(0, 2), ...v('rowan'), ...v('snag')]
      : [...v('spruce'), ...v('larch'), ...v('birch').slice(0, 2), v('pine')[0], ...v('snag')]).concat(v('shrub'));
    const by = {}; all.forEach((d, slot) => (by[SYL.DEF[d][0]] = by[SYL.DEF[d][0]] || []).push(slot));
    SYL.bake(all);
    return { all, by, H: all.map(d => SYL.HEIGHT[SYL.DEF[d][0]]) };
  })();

  // low-poly lighthouse: tapered white tower with red bands, gallery + lantern
  const lhGeo = (() => {
    const K = GROUND.kit(), uvP = GROUND.plainUV();
    const push = (geo, col, y) => {
      geo.translate(0, y, 0);
      const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, m = g.attributes.normal, c = GROUND.lin(col, 0.8);
      for (let i = 0; i < p.count; i++) K.v([p.getX(i), p.getY(i), p.getZ(i)], [m.getX(i), m.getY(i), m.getZ(i)], uvP, c, [0, 0]);
    };
    push(new THREE.CylinderGeometry(2.4, 3.0, 4.5, 18), 0xe9e6dc, 2.25);   // base band (white)
    push(new THREE.CylinderGeometry(2.1, 2.4, 4.0, 18), 0xb23a2c, 6.5);    // red
    push(new THREE.CylinderGeometry(1.85, 2.1, 4.0, 18), 0xe9e6dc, 10.5);  // white
    push(new THREE.CylinderGeometry(1.6, 1.85, 3.6, 18), 0xb23a2c, 14.3);  // red
    push(new THREE.CylinderGeometry(2.3, 2.3, 0.7, 18), 0x3a4148, 16.4);   // gallery deck
    push(new THREE.CylinderGeometry(1.2, 1.2, 2.2, 18), 0xffe9a8, 17.8);   // lantern (warm glass)
    push(new THREE.ConeGeometry(1.7, 2.0, 18), 0xb23a2c, 19.9);            // roof
    return K.build();
  })();
  const MAX_LH = 2;

  // Terrain height as a toroidal texture: 8×8 chunks × 80 texels (3 m) = 1920 m
  // period. Each chunk writes its own block, so it scrolls for free.
  const HT = 640, htData = new Uint16Array(HT * HT);
  const heightTex = new THREE.DataTexture(htData, HT, HT, THREE.RedFormat, THREE.HalfFloatType);
  heightTex.wrapS = heightTex.wrapT = THREE.RepeatWrapping;
  heightTex.minFilter = heightTex.magFilter = THREE.LinearFilter;
  heightTex.needsUpdate = true;
  const htBlock = new THREE.DataTexture(new Uint16Array(SEGS * SEGS), SEGS, SEGS, THREE.RedFormat, THREE.HalfFloatType);
  ATMO.worldTextures.push(heightTex, htBlock);
  const htAt = new THREE.Vector2();
  function writeHeights(ix, iz, bulk, aA, aB) {
    const bx = (((ix % 8) + 8) % 8) * SEGS, bz = (((iz % 8) + 8) % 8) * SEGS, d = htBlock.image.data;
    for (let j = 0; j < SEGS; j++) for (let i = 0; i < SEGS; i++)
      d[j * SEGS + i] = htData[(bz + j) * HT + bx + i] = THREE.DataUtils.toHalfFloat(HG[(j + 1) * HW + i + 1]);
    if (bulk || !ATMO.renderer) heightTex.needsUpdate = true;
    else ATMO.renderer.copyTextureToTexture(htAt.set(bx, bz), htBlock, heightTex);
    if (!bioTex) return;
    const b = bioBlock.image.data, B = bioTex.image.data;
    for (let j = 0; j < SEGS; j++) for (let i = 0; i < SEGS; i++) {
      const v = (j * VSEG + i) * 4, o = (j * SEGS + i) * 4, q = ((bz + j) * HT + bx + i) * 4;
      B[q] = b[o] = aA[v]; B[q + 1] = b[o + 1] = aA[v + 3]; B[q + 2] = b[o + 2] = aB[v + 2]; B[q + 3] = b[o + 3] = aA[v + 1];
    }
    if (bulk || !ATMO.renderer) bioTex.needsUpdate = true;
    else ATMO.renderer.copyTextureToTexture(htAt.set(bx, bz), bioBlock, bioTex);
  }
  const mod1920 = v => ((v % 1920) + 1920) % 1920;
  function syncAtmo(cix, ciz) {                    // call when origin or centre chunk moves
    const u = ATMO.uniforms;
    u.uHeightTex.value = heightTex;
    u.uOrigin.value.set(mod1920(originX), mod1920(originZ));
    u.uHeightRect.value.set((cix - RADIUS) * CHUNK - originX, (ciz - RADIUS) * CHUNK - originZ, (cix + RADIUS + 1) * CHUNK - originX - 3, (ciz + RADIUS + 1) * CHUNK - originZ - 3);
  }
  const chunks = new Map();   // "ix,iz" -> chunk
  const pool = [];
  const buildQueue = [];

  function makeChunk() {
    const geo = groundGeometry(VSEG, SEGS * SEGS);
    const mesh = new THREE.Mesh(geo, terrainMat);
    mesh.frustumCulled = true;
    mesh.castShadow = mesh.receiveShadow = true;
    const trees = new THREE.InstancedMesh(treeGeo, treeMat, MAX_TREES);
    trees.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    trees.castShadow = trees.receiveShadow = true;
    const lights = new THREE.InstancedMesh(lhGeo, propMat, MAX_LH);
    lights.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    lights.castShadow = true;
    group.add(mesh, trees, lights);
    const props = hscatter ? hscatter.makeMesh() : null;
    if (props) group.add(props);
    return { mesh, trees, lights, props, key: null };
  }

  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), Y1 = new THREE.Vector3(0, 1, 0), cTmp = new THREE.Color();

  // Scratch for the chunk being built: heights with a one-vertex margin (so
  // normals are continuous across seams) and a 15 m lattice with a two-node
  // margin (broad normal + sky openness, the same numbers the mid ring uses).
  const HW = VSEG + 2, HG = new Float32Array(HW * HW), CL = 5, CN = SEGS / CL + 1, CW = CN + 4;
  const HL = new Float32Array(CW * CW), LA = new Float32Array(CN * CN * 3), cls = new Uint8Array(12);

  function buildChunk(c, ix, iz, bulk) {
    const x0 = ix * CHUNK, z0 = iz * CHUNK;          // generation-space corner
    const geo = c.mesh.geometry, at = geo.attributes;
    const pos = at.position.array, nor = at.normal.array, aA = at.aA.array, aB = at.aB.array, aC = at.aC.array, aU = isHigh ? at.aU.array : null;

    let lo = 1e9, hi = -1e9;
    for (let j = 0; j < VSEG; j++) for (let i = 0; i < VSEG; i++) {
      const v = j * VSEG + i, h = classify(x0 + i * STEP, z0 + j * STEP, cls, 0), k = v * 4;
      HG[(j + 1) * HW + i + 1] = h; if (h < lo) lo = h; if (h > hi) hi = h;
      aA[k] = cls[0]; aA[k + 1] = cls[1]; aA[k + 2] = cls[2]; aA[k + 3] = cls[3];
      aB[k + 1] = cls[5]; aB[k + 2] = cls[6]; aB[k + 3] = cls[7]; aC[k + 2] = cls[10];
      if (aU) aU[v] = fieldU;
    }
    for (let i = 0; i < VSEG; i++) {
      HG[i + 1] = surfH(x0 + i * STEP, z0 - STEP); HG[(HW - 1) * HW + i + 1] = surfH(x0 + i * STEP, z0 + CHUNK + STEP);
      HG[(i + 1) * HW] = surfH(x0 - STEP, z0 + i * STEP); HG[(i + 1) * HW + HW - 1] = surfH(x0 + CHUNK + STEP, z0 + i * STEP);
    }
    writeHeights(ix, iz, bulk, aA, aB);

    // the 15 m lattice
    for (let j = 0; j < CW; j++) for (let i = 0; i < CW; i++) {
      const a = i - 2, b = j - 2, inside = a >= 0 && b >= 0 && a < CN && b < CN;
      HL[j * CW + i] = inside ? HG[(b * CL + 1) * HW + a * CL + 1] : surfH(x0 + a * CL * STEP, z0 + b * CL * STEP);
    }
    for (let j = 0; j < CN; j++) for (let i = 0; i < CN; i++) {
      const o = (j + 2) * CW + i + 2, dg = HL[o - CW - 1] - HL[o + CW + 1], dh = HL[o + CW - 1] - HL[o - CW + 1], nx = ((HL[o - 1] - HL[o + 1]) * 2 + dg + dh) / (8 * CL * STEP), nz = ((HL[o - CW] - HL[o + CW]) * 2 + dg - dh) / (8 * CL * STEP), l = 1 / Math.sqrt(nx * nx + 1 + nz * nz), k = (j * CN + i) * 3;
      LA[k] = nx * l; LA[k + 1] = nz * l;
      LA[k + 2] = openness(HL[o], HL[o - 1] + HL[o + 1] + HL[o - CW] + HL[o + CW], HL[o - 2] + HL[o + 2] + HL[o - 2 * CW] + HL[o + 2 * CW], 0.034);
    }

    for (let j = 0; j < VSEG; j++) {
      const cj = Math.min(j / CL | 0, CN - 2), fj = j / CL - cj;
      for (let i = 0; i < VSEG; i++) {
        const v = j * VSEG + i, o = (j + 1) * HW + i + 1, h = HG[o], k = v * 4;
        const hl = HG[o - 1], hr = HG[o + 1], hd = HG[o - HW], hu = HG[o + HW];
        // A 3 m grid cannot follow a knife-edge crest: it turns it into teeth. Shave only
        // the sharpest convex points (drawn surface only; height() is untouched).
        const lap = (hl + hr + hd + hu) * 0.25 - h, hv = lap < -0.45 ? h + (lap + 0.45) * 0.75 : h;
        const nx = (hl - hr) / (2 * STEP), nz = (hd - hu) / (2 * STEP), l = 32767 / Math.sqrt(nx * nx + 1 + nz * nz);
        pos[v * 3] = i * STEP; pos[v * 3 + 1] = hv; pos[v * 3 + 2] = j * STEP;
        nor[k] = nx * l; nor[k + 1] = l; nor[k + 2] = nz * l;
        const ci = Math.min(i / CL | 0, CN - 2), fi = i / CL - ci, q = (cj * CN + ci) * 3, r = q + CN * 3;
        const w00 = (1 - fi) * (1 - fj), w10 = fi * (1 - fj), w01 = (1 - fi) * fj, w11 = fi * fj;
        aC[k] = 127.5 + 127.5 * (LA[q] * w00 + LA[q + 3] * w10 + LA[r] * w01 + LA[r + 3] * w11);
        aC[k + 1] = 127.5 + 127.5 * (LA[q + 1] * w00 + LA[q + 4] * w10 + LA[r + 1] * w01 + LA[r + 4] * w11);
        const sky = LA[q + 2] * w00 + LA[q + 5] * w10 + LA[r + 2] * w01 + LA[r + 5] * w11 - lap * 0.28;
        aB[k] = 255 * clamp(sky, 0.25, 1);
        const st = (Math.abs(hr - hl) + Math.abs(hu - hd)) * 1;       // the tree rule's own slope test, softened
        if (st > 5) aB[k + 1] *= clamp((9 - st) * 0.25, 0, 1);
      }
    }
    const I = geo.index.array;
    for (let j = 0, k = 0; j < SEGS; j++) for (let i = 0; i < SEGS; i++, k += 6) { const o = (j + 1) * HW + i + 1; split(I, k, j * VSEG + i, VSEG, HG[o], HG[o + 1], HG[o + HW], HG[o + HW + 1]); }
    geo.index.needsUpdate = true;
    for (const n in at) at[n].needsUpdate = true;
    geo.boundingSphere.center.set(CHUNK / 2, (lo + hi) / 2, CHUNK / 2);
    geo.boundingSphere.radius = Math.hypot(CHUNK / 2, CHUNK / 2, (hi - lo) / 2) + 1;
    c.mesh.position.set(x0 - originX, 0, z0 - originZ);
    c.trees.position.copy(c.mesh.position);
    c.lights.position.copy(c.mesh.position);
    if (c.props) { c.props.position.copy(c.mesh.position); hscatter.build(c.props, ix, iz, CHUNK); }

    const t = treesOf(ix, iz), d = t.d;
    for (let n = 0; n < t.n; n++) {
      const k = n * 9;
      m4.compose(p3.set(d[k], d[k + 1], d[k + 2]), q0.setFromAxisAngle(Y1, d[k + 5]), s3.set(d[k + 3], d[k + 4], d[k + 3]));
      c.trees.setMatrixAt(n, m4);
      c.trees.setColorAt(n, cTmp.setRGB(d[k + 6], d[k + 7], d[k + 8]));
    }
    c.trees.count = t.n; c.trees.boundingSphere = treeSphere;
    c.trees.instanceMatrix.needsUpdate = true;
    if (c.trees.instanceColor) c.trees.instanceColor.needsUpdate = true;
    c.lights.count = t.lh ? 1 : 0;
    if (t.lh) { c.lights.setMatrixAt(0, m4.compose(p3.fromArray(t.lh), q0.identity(), s3.set(1, 1, 1))); c.lights.instanceMatrix.needsUpdate = true; }
  }

  // Trees: deterministic per chunk, on gentle green ground below the rock line.
  // The list is worked out once and kept: the far impostors need it long before
  // the chunk itself is built, and the chunk then gets it for nothing.
  // d = [x, y, z (chunk-local), s, sy, yaw, r, g, b] per tree; lh = lighthouse position.
  const treeCache = new Map();
  const tScratch = new Float64Array(MAX_TREES * 9);
  function treesOf(ix, iz) {
    const key = ix + ',' + iz;
    let T = treeCache.get(key);
    if (T) return T;
    const x0 = ix * CHUNK, z0 = iz * CHUNK;
    const rng = mulberry32((ix * 73856093) ^ (iz * 19349663) ^ (seed * 83492791));
    let n = 0, lh = null;
    for (let t = 0; t < MAX_TREES * 2 && n < MAX_TREES; t++) {
      const x = x0 + rng() * CHUNK, z = z0 + rng() * CHUNK;   // gen space
      const h = isHigh ? hgen.info(x, z, hTree).h : surfH(x, z);
      if (isHigh) {
        if (!hlook.treeOK(hTree)) continue;
        if (Math.abs(genH(x + 6, z) - h) + Math.abs(genH(x, z + 6) - h) > 8) continue;
        // pinewoods: thick on isles and glen sides, thinning to scattered pines on the open moor
        const wood = noise(x * 0.008 + 99, z * 0.008) + (hTree.isle > 0 ? 0.9 : 0) + 0.35 * hTree.mtn * (h < 60 ? 1 : 0) - 0.012 * Math.max(0, h - 45);
        if (wood < 0.12) continue;
      } else {
      if (isCoast ? (h < 4 || h > 70) : (h < 3 || h > 46)) continue;
      if (Math.abs(surfH(x + 6, z) - h) + Math.abs(surfH(x, z + 6) - h) > 7) continue;
      if (noise(x * 0.008 + 99, z * 0.008) < -0.05) continue;       // clearings
      }
      if ((treeMask && treeMask(x, z)) || (sites !== null && sites.fan(x, z, h))) { rng(); rng(); rng(); rng(); rng(); continue; }   // runway: same draws, no tree
      const s = 0.8 + rng() * 1.1, k = n * 9;
      tScratch[k] = x - x0; tScratch[k + 1] = h - 0.2; tScratch[k + 2] = z - z0;
      tScratch[k + 5] = rng() * 6.28; tScratch[k + 3] = s; tScratch[k + 4] = s * (0.9 + rng() * 0.4);
      cTmp.setHSL(0.26 + rng() * 0.07, 0.35, 0.62 + rng() * 0.25);
      tScratch[k + 6] = cTmp.r; tScratch[k + 7] = cTmp.g; tScratch[k + 8] = cTmp.b;
      n++;
    }
    // lighthouses (coastal only): hunt for a high flat spot near a drop
    if (isCoast && rng() < 0.4) {
      for (let t = 0; t < 30 && !lh; t++) {
        const x = x0 + rng() * CHUNK, z = z0 + rng() * CHUNK;
        const h = genH(x, z);
        if (h < 30 || (sites !== null && sites.weight(x, z) > 0)) continue;   // summits only, never on a launch site
        if (Math.abs(genH(x + 5, z) - h) + Math.abs(genH(x, z + 5) - h) > 4) continue;  // flat pad
        const drop = h - Math.min(genH(x + 26, z), genH(x - 26, z), genH(x, z + 26), genH(x, z - 26));
        if (drop < 14) continue;                                     // near a cliff edge
        lh = [x - x0, h - 0.4, z - z0];
      }
    }
    T = { ix, iz, n, d: tScratch.slice(0, n * 9), lh };
    treeCache.set(key, T);
    return T;
  }

  // ---------- water, sky, clouds ------------------------------------------
  let warmK = NaN;

  const SKY_HORIZON = new THREE.Color(isHigh ? 0xbfd5ea : isCoast ? 0xc3dcef : 0xbbd4ee);
  const SUN_DIR = ATMO.sunDir.clone();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(5000, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { bot: { value: SKY_HORIZON }, uCirrus: { value: CIRRUS_TEX }, uSkyT: ATMO.uniforms.uTime, uSunVis: CLOUDS.sunVis },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); }',
      fragmentShader: 'uniform vec3 bot; varying vec3 vP;\n' + ATMO.skyGLSL + CIRRUS_GLSL + `
        void main(){
          vec3 d = normalize(vP);
          vec3 col = atmoSky(d, bot);
          float s = max(dot(d, ATMO_SUN), 0.0);
          vec4 ci = cirrus(d); col = col * (1.0 - ci.a) + ci.rgb;
          // disc, tight aureole, wide glare; the last two are scattered light and go when a cloud covers the sun
          col += vec3(1.0, 0.93, 0.80) * (smoothstep(0.99985, 0.99993, s) * 14.0 * (1.0 - 0.8 * ci.a) + (pow(s, 900.0) * 1.7 + pow(s, 160.0) * 0.28) * mix(0.12, 1.0, uSunVis));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
  );
  group.add(sky);

  // ---------- scenery clouds -----------------------------------------------
  // Same seeded draws as ever (position, size, drift); CLOUDS turns the list
  // into volumes and repeats it, varied, all the way to the haze. The cumulus
  // cap on every thermal is added by air.js.
  const cloudRng = mulberry32(seed * 7 + 3);
  const deco = [];
  for (let i = 0; i < 20; i++) {
    const shape = cloudRng(), cs = 24 + cloudRng() * 32;     // 110–260 m wide, kin to the thermal caps
    cloudRng(); cloudRng();
    const phase = cloudRng();
    const x = (cloudRng() - 0.5) * 1500, y = 165 + cloudRng() * 150, z = cloudRng() * 1500 - 350;
    deco.push({ x, y, z, drift: 1 + cloudRng() * 2, half: cs * 2.35, phase, variant: (shape * CLOUDS.shapes) | 0 });
  }
  CLOUDS.reset(deco, height, SKY_HORIZON, wind);
  AIRFX.uHor.value.copy(SKY_HORIZON);


  // ---------- the woods, drawn ----------------------------------------------
  // Positions come from treesOf (all maps) and from the highland scatter; species,
  // individual, colour and undergrowth are hashed from the position, so no seeded
  // draw moves. Close trees are instanced meshes (one draw per individual and level),
  // everything else is one instanced draw of impostors, shadows another.
  const farTrees = (() => {
    const R = SYL.FAR_R, ST = 12, NV = FLORA.all.length;       // record: x y z s sy yaw slot(+64: fades early) r g b axisX axisZ
    const hash = (a, b, c) => { let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c, 0x9e3779b1); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const step01 = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    const pick = (k, h) => { const a = FLORA.by[k]; return a[Math.min(a.length - 1, h * a.length | 0)]; };
    // stands, not a salad: a slow noise decides the species, the hash only frays the border
    // ex = 1 on a brow open to the sea, dip = 1 in a hollow (coast only, see lie())
    function species(gx, gz, h, a, b, ex, dip) {
      const n1 = noise(gx * 0.0042 + 311, gz * 0.0042 - 77), sp = n1 + (a - 0.5) * 0.14;
      if (b < 0.015) return 'snag';
      if (isHigh) return sp > 0.42 ? 'spruce' : sp < -0.38 ? 'birch' : b > 0.95 ? 'birch' : 'pine';
      if (isCoast) return ex + (a - 0.5) * 0.3 > 0.5 ? 'windpine' : sp > 0.18 ? 'spruce' : dip + (a - 0.5) * 0.3 > 0.55 || sp < -0.45 ? (b > 0.88 ? 'rowan' : 'birch') : 'pine';
      return h < 9 && b > 0.72 ? 'birch' : sp + (h - 24) * 0.008 > 0.2 ? 'larch' : 'spruce';
    }
    // the lie of the coast: heights on a 48 m lattice round the chunk tell brows from hollows
    const LN = 8, LG = new Float32Array(LN * LN); let lieOf = null;
    function lie(T) { if (!isCoast || lieOf === T) return; lieOf = T; for (let j = 0; j < LN; j++) for (let i = 0; i < LN; i++) LG[j * LN + i] = surfH(T.ix * CHUNK + (i - 1) * 48, T.iz * CHUNK + (j - 1) * 48); }
    const lieAt = (x, z, h, out) => {
      const i = Math.min(LN - 2, x / 48 + 1 | 0), j = Math.min(LN - 2, z / 48 + 1 | 0); let lo = 1e9, m = 0;
      for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const v = LG[(j + b) * LN + i + a]; lo = Math.min(lo, v); m += v / 4; }
      out[0] = 1 - step01(-2, 5, lo); out[1] = step01(0.3, 3.5, m - h);
    }, el = [0, 0], gale = Math.atan2(-wind.z, wind.x);
    function record(A, o, gx, gz, x, y, z, s, sy, yaw, slot, flag, ax, azz, k) {
      const a = hash(gx * 64, gz * 64, 5), b = hash(gx * 64, gz * 64, 6), st = noise(gx * 0.011 - 40, gz * 0.011 + 9), kind = SYL.DEF[FLORA.all[slot]][0], soft = kind === 'birch' || kind === 'larch' || kind === 'oak' || kind === 'rowan';
      const l = (0.84 + 0.3 * a) * (1 + 0.10 * st) * k, w = kind === 'snag' ? 0 : (b - 0.5) * (kind === 'birch' || kind === 'larch' ? 0.2 : 0.13) + 0.04 * st;
      A[o] = x; A[o + 1] = y; A[o + 2] = z; A[o + 3] = s; A[o + 4] = sy; A[o + 5] = yaw; A[o + 6] = slot + flag; A[o + 7] = l * (1 + w); A[o + 8] = l; A[o + 9] = l * (1 - w * 0.8); A[o + 10] = ax; A[o + 11] = azz;
    }
    const scratch = new Float32Array(7000 * ST);
    function base(T, im) {                                       // the seeded trees of one chunk
      lie(T); const d = T.d, x0 = T.ix * CHUNK, z0 = T.iz * CHUNK, M = im && im.instanceMatrix.array; let n = 0;
      for (let i = 0; i < T.n; i++) {
        const k = i * 9, gx = x0 + d[k], gz = z0 + d[k + 2], a = hash(gx * 64, gz * 64, 1), b = hash(gx * 64, gz * 64, 2), kind = (isCoast && lieAt(d[k], d[k + 2], d[k + 1], el), species(gx, gz, d[k + 1], a, b, el[0], el[1])), slot = pick(kind, hash(gx * 64, gz * 64, 3)), f = 5.85 / FLORA.H[slot];
        let ax = 0, az = 0;
        if (M) { const q = i * 16, l = Math.hypot(M[q + 4], M[q + 5], M[q + 6]) || 1; ax = M[q + 4] / l; az = M[q + 6] / l; }
        if (Math.abs(ax) + Math.abs(az) < 0.004) { ax = (hash(gx * 64, gz * 64, 7) - 0.5) * 0.09; az = (hash(gx * 64, gz * 64, 8) - 0.5) * 0.09; }   // hardly any trunk is plumb
        record(scratch, n++ * ST, gx, gz, d[k], d[k + 1], d[k + 2], d[k + 3] * f, d[k + 4] * f, kind === 'windpine' ? gale + (a - 0.5) * 0.7 : d[k + 5], slot, 0, ax, az, 1);
      }
      return n;
    }
    // Undergrowth: decoration only (nothing to hit), near chunks only. The more neighbours a tree has, the
    // more brush it gets, and most of it is set BETWEEN neighbours: scattered trunks knit into woods.
    function understorey(T, n0, n) {
      const x0 = T.ix * CHUNK, z0 = T.iz * CHUNK, H = SYL.HI ? 1 : 0.4;
      for (let i = 0; i < n0 && n < 3990; i++) {
        const o = i * ST, tx = scratch[o], tz = scratch[o + 2], gx = x0 + tx, gz = z0 + tz, kind = SYL.DEF[FLORA.all[scratch[o + 6] & 63]][0]; let m = 0;
        for (let j = 0; j < n0 && m < 6; j++) { const dx = scratch[j * ST] - tx, dz = scratch[j * ST + 2] - tz; if (j !== i && dx * dx + dz * dz < 240) near6[m++] = j; }
        const cnt = (1 + m * 1.15) * H * (0.6 + 0.8 * hash(gx * 64, gz * 64, 20)) + 0.3 | 0;
        for (let c = 0; c < cnt; c++) {
          const h1 = hash(gx * 64, gz * 64, 30 + c), h2 = hash(gx * 64, gz * 64, 40 + c), u = hash(gx * 64, gz * 64, 50 + c), a = h1 * 6.283, r = 0.8 + 3.4 * h2; let x = tx, z = tz;
          if (m && u < 0.75) { const j = near6[u / 0.75 * m | 0] * ST, f = 0.15 + 0.7 * h2; x += (scratch[j] - tx) * f; z += (scratch[j + 2] - tz) * f; }
          x += Math.cos(a) * r; z += Math.sin(a) * r; const h = surfH(x0 + x, z0 + z);
          if (h < 1.2 || Math.abs(h - scratch[o + 1]) > 6 || (treeMask && treeMask(x0 + x, z0 + z)) || (sites !== null && sites.fan(x0 + x, z0 + z, h))) continue;
          const q = hash(gx * 64, gz * 64, 60 + c), tree = kind !== 'windpine' && kind !== 'snag' && q > 0.62;
          if (tree) {                                                 // saplings of the parent (a young pine is the bushy third individual)
            const s = scratch[o + 3] * (0.22 + 0.34 * h1), slot = kind === 'pine' ? FLORA.by.pine[FLORA.by.pine.length - 1] : scratch[o + 6] & 63;
            record(scratch, n++ * ST, x0 + x, z0 + z, x, h - 0.12, z, s * 1.12, s * (0.9 + 0.3 * h2), a * 3, slot, 64, 0, 0, 1.05);
          } else {
            const s = 0.24 + 0.34 * h1 * h1 + 0.05 * m * h2, dark = kind === 'birch' || kind === 'oak' || kind === 'rowan' ? 0.95 : 0.74;       // juniper under conifers, hazel under broadleaves
            record(scratch, n * ST, x0 + x, z0 + z, x, h - 0.15, z, s * 1.15, s * (0.75 + 0.45 * u), a * 5, pick('shrub', h2), 64, 0, 0, dark);
            if (dark < 0.9) { scratch[n * ST + 7] *= 0.84; scratch[n * ST + 9] *= 1.15; } n++;
          }
        }
      }
      return n;
    }
    const near6 = new Int32Array(6);
    // Hedges along the field boundaries of the glen: the same arithmetic as the field paint in GROUND
    const gh = v => { const fr = q => q - Math.floor(q); v = fr(v * 0.1031); v *= v + 33.33; v *= v + v; return fr(v); }, mm = [0, 0, 0, 0], hc = new Uint8Array(12);
    function hedges(T, n) {
      if (!isHigh) return n;
      const x0 = T.ix * CHUNK, z0 = T.iz * CHUNK, S = SYL.HI ? 2.6 : 3.8, W = SYL.HI ? 1.35 : 1.6, K = CHUNK / S | 0;
      for (let j = 0; j < K; j++) for (let i = 0; i < K && n < 6900; i++) {
        const x = (i + hash(T.ix * 997 + i, T.iz * 991 + j, 101)) * S, z = (j + hash(T.ix * 997 + i, T.iz * 991 + j, 102)) * S, gx = x0 + x, gz = z0 + z, m = GROUND.macro1(gx, gz, mm);
        const wu = gx - hgen.riverCenter(gz) + 7 * m[1] + 1.5 * m[3], iu = Math.floor(wu / 52), eu = wu - iu * 52, cn = Math.floor(15 + 12 * gh(iu + 77)), len = 1920 / cn, fv = (gz + 6 * m[0] + 1.2 * m[2]) / len + gh(iu + 5) * 2, ev = (fv - Math.floor(fv)) * len;
        if (Math.min(eu, 52 - eu, ev, len - ev) > W || m[2] < -0.22) continue;
        const iv = ((Math.floor(fv) % cn) + cn) % cn, id = gh(iu * 17 + iv * 3.7 + 11), id2 = (id * 57.3) % 1, u = hash(T.ix * 997 + i, T.iz * 991 + j, 103); if (id2 < 0.2 && u < 0.7) continue;
        const h = classify(gx, gz, hc, 0); if (hc[1] < 150 || h < 1.8 || hc[6] > 10 || (treeMask && treeMask(gx, gz, 15)) || (sites !== null && sites.fan(gx, gz, h))) continue;
        const s = 0.30 + 0.16 * u + (u > 0.965 ? 0.35 : 0);
        record(scratch, n++ * ST, gx, gz, x, h - 0.15, z, s, s * (0.85 + 0.4 * hash(gx * 64, gz * 64, 104)), u * 40, pick('shrub', hash(gx * 64, gz * 64, 105)), 64, 0, 0, 0.80);
      }
      return n;
    }
    // Infill: the gameplay trees stand about ten metres apart, real woods close their canopy. Between
    // neighbours (never in the open, where nothing would explain a hit) stand younger trees of the same kind.
    function infill(T, nb, n, most = 9) {
      const x0 = T.ix * CHUNK, z0 = T.iz * CHUNK;
      for (let i = 0; i < nb && n < 3960; i++) {
        const o = i * ST, tx = scratch[o], tz = scratch[o + 2], gx = x0 + tx, gz = z0 + tz, kind = SYL.DEF[FLORA.all[scratch[o + 6] & 63]][0]; let m = 0;
        if (kind === 'windpine' || kind === 'snag') continue;
        for (let j = 0; j < nb && m < 6; j++) { const dx = scratch[j * ST] - tx, dz = scratch[j * ST + 2] - tz; if (j !== i && dx * dx + dz * dz < 420) near6[m++] = j; }
        const cnt = Math.min(most, m === 0 ? 0 : m < 2 ? 1 : m < 4 ? 2 : SYL.HI ? 4 : 3);
        for (let c = 0; c < cnt; c++) {
          const h1 = hash(gx * 64, gz * 64, 70 + c), h2 = hash(gx * 64, gz * 64, 80 + c), h3 = hash(gx * 64, gz * 64, 90 + c), j = near6[h1 * m | 0] * ST, f = 0.22 + 0.56 * h2, a = h3 * 6.283;
          const x = tx + (scratch[j] - tx) * f + Math.cos(a) * 2.6, z = tz + (scratch[j + 2] - tz) * f + Math.sin(a) * 2.6;
          const h = surfH(x0 + x, z0 + z); if (h < 2.5 || Math.abs(h - scratch[o + 1]) > 9 || (treeMask && treeMask(x0 + x, z0 + z)) || (sites !== null && sites.fan(x0 + x, z0 + z, h))) continue;
          const s = scratch[o + 3] * (0.58 + 0.38 * h3);
          record(scratch, n++ * ST, x0 + x, z0 + z, x, h - 0.2, z, s, s * (0.92 + 0.3 * h1), a, pick(kind, h2), 0, (h1 - 0.5) * 0.08, (h2 - 0.5) * 0.08, 0.92);
        }
      }
      return n;
    }
    // highland woods: the scatter bakes a six-vertex marker per tree (see TREEGEO); read them back
    const MARK = [null, 'oak', 'birch', 'pine', 'shrub'], MH = [0, 6.2, 6.7, 7.9, 1.7];
    function marked(c, n) {
      const g = c.props && c.props.geometry; if (!g) return n;
      const P = g.attributes.position.array, U = g.attributes.uv.array, K = g.attributes.color.array, m = Math.min(g.drawRange.count, P.length / 3), x0 = c.ix * CHUNK, z0 = c.iz * CHUNK;
      for (let v = 0; v + 5 < m && n < 3990; v += 3) {
        if (U[v * 2 + 1] !== 0) continue;
        const t = Math.round(U[v * 2] / 1000), k = v * 3; if (!MARK[t]) continue;
        const x = P[k], y = P[k + 1], z = P[k + 2], X = P[k + 3] - x, Y = P[k + 4] - y, Z = P[k + 5] - z, s = Math.hypot(X, Y, Z), ux = P[k + 12] - x, uy = P[k + 13] - y, uz = P[k + 14] - z, sy = Math.hypot(ux, uy, uz), gx = x0 + x, gz = z0 + z;
        const kind = t === 1 && hash(gx * 64, gz * 64, 4) < 0.25 ? 'rowan' : MARK[t], slot = pick(kind, hash(gx * 64, gz * 64, 3)), f = MH[t] / FLORA.H[slot];
        record(scratch, n++ * ST, gx, gz, x, y, z, s * f, sy * f, Math.atan2(-Z, X), slot, 64, ux / sy, uz / sy, K[k]);
        v += 3;
      }
      return n;
    }

    // ---- what is drawn
    const CAP = (2 * R + 1) * (2 * R + 1) * (SYL.HI ? 330 : 260) + 30000, geo = SYL.cardGeometry(CAP), imp = new THREE.Mesh(geo, SYL.impostorMaterial()); imp.frustumCulled = false; imp.receiveShadow = SYL.HI; group.add(imp);
    const SCAP = 7000, sgeo = SYL.cardGeometry(SCAP), shade = new THREE.Mesh(sgeo, treeMat.clone()); shade.material.visible = true; shade.material.side = THREE.DoubleSide; shade.material.colorWrite = shade.material.depthWrite = false; shade.customDepthMaterial = SYL.shadowMaterial();
    shade.frustumCulled = false; shade.castShadow = true; group.add(shade); let sn = 0;
    shade.onBeforeShadow = () => { sgeo.instanceCount = sn; }; shade.onBeforeRender = () => { sgeo.instanceCount = 0; };       // exists for the shadow map only
    // shares the shadow list: its first fn entries are the close ones
    const foot = new THREE.Mesh(SYL.footGeometry(sgeo), SYL.footMaterial()); foot.frustumCulled = false; foot.renderOrder = 1; group.add(foot);
    const mats = [SYL.meshMaterial(0, wind), SYL.meshMaterial(1, wind)], CAPS = [160, 420], tier = [[], []], white = new THREE.Color(1, 1, 1);
    for (const l of [0, 1]) for (const d of FLORA.all) {
      const m = new THREE.InstancedMesh(SYL.model(d).geo[l], mats[l], CAPS[l]); m.setColorAt(0, white); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
      m.count = 0; m.visible = false; m.frustumCulled = false; m.receiveShadow = true; group.add(m); tier[l].push(m);
    }
    const counts = [new Int32Array(NV), new Int32Array(NV)];
    let camX = NaN, camY = 0, camZ = 0, binX = 1e9, binY = 0, binZ = 0, stale = true, dx0 = 0, dy0 = 0, dz0 = 1, bdx = 0, bdy = 0, bdz = 0, cone = -1;
    // Sorting happens just before the scene is drawn, when the final camera is known, so a cut or a
    // teleport never shows a frame without trees. Positions are kept in generation space: rebase-proof.
    function look(cam) {
      if (!cam.isPerspectiveCamera || cx !== cx) return;
      const e = cam.matrixWorld.elements; camX = e[12] + originX; camY = e[13]; camZ = e[14] + originZ; dx0 = -e[8]; dy0 = -e[9]; dz0 = -e[10];
      const th = Math.tan(cam.fov * 0.00873); cone = Math.cos(Math.min(3, Math.atan(th * Math.hypot(1, cam.aspect)) + 0.2));       // half the diagonal field of view, and 11 degrees over
      if (stale || Math.abs(camX - binX) + Math.abs(camY - binY) + Math.abs(camZ - binZ) > 7 || dx0 * bdx + dy0 * bdy + dz0 * bdz < 0.9945) bin();
    }

    let cx = NaN, cz = NaN, bx = 0, bz = 0, dirty = false, wait = 0; const todo = [];
    const place = () => { const x = bx * CHUNK - originX, z = bz * CHUNK - originZ; for (const m of [imp, shade, foot, ...tier[0], ...tier[1]]) m.position.set(x, 0, z); };
    const putCard = (g, n, A, o, ox, oz) => {
      const I = g.I, J = g.J, K = g.K, k = n * 4; I[k] = A[o] + ox; I[k + 1] = A[o + 1]; I[k + 2] = A[o + 2] + oz; I[k + 3] = A[o + 3];
      const y = A[o + 5] / 6.2831853; J[k] = Math.min(255, A[o + 4] / A[o + 3] * 127.5); J[k + 1] = (y - Math.floor(y)) * 255; J[k + 2] = A[o + 6]; J[k + 3] = A[o + 11] * 127.5 + 127.5;
      K[k] = Math.min(255, A[o + 7] * 127.5); K[k + 1] = Math.min(255, A[o + 8] * 127.5); K[k + 2] = Math.min(255, A[o + 9] * 127.5); K[k + 3] = A[o + 10] * 127.5 + 127.5;
    };
    const swapCards = (g, a, b) => { if (a !== b) for (const A of [g.I, g.J, g.K]) for (let i = 0; i < 4; i++) { const v = A[a * 4 + i]; A[a * 4 + i] = A[b * 4 + i]; A[b * 4 + i] = v; } };
    const upload = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; };
    function pack() {
      let n = 0;
      const near_ = [...treeCache.values()]; for (const T of near_) T.dq = Math.hypot(T.ix - bx, T.iz - bz); near_.sort((a, b) => a.dq - b.dq);      // if room ever runs out, it is the horizon that thins
      for (const T of near_) {
        const L = T.near || T.far; if (!L) continue;
        const ox = (T.ix - bx) * CHUNK, oz = (T.iz - bz) * CHUNK, m = L.length;
        for (let o = 0; o < m && n < CAP; o += ST) putCard(geo, n++, L, o, ox, oz);
      }
      geo.instanceCount = n; for (const k of ['aI', 'aJ', 'aK']) upload(geo.attributes[k], n);
      dirty = false;
    }
    // sort the trees round the camera into the two mesh levels and the shadow list
    function bin() {
      binX = camX; binY = camY; binZ = camZ; bdx = dx0; bdy = dy0; bdz = dz0; stale = false; sn = 0; let fn = 0;
      const N1 = SYL.NEAR1 + 12, M1 = SYL.MID1 + 12, S1 = 340, wx = camX - bx * CHUNK, wz = camZ - bz * CHUNK, cnt = counts; cnt[0].fill(0); cnt[1].fill(0);
      for (const T of treeCache.values()) {
        const L = T.near; if (!L) continue;
        const ox = (T.ix - bx) * CHUNK, oz = (T.iz - bz) * CHUNK, ex = Math.max(ox - wx, 0, wx - ox - CHUNK), ez = Math.max(oz - wz, 0, wz - oz - CHUNK); if (ex * ex + ez * ez > S1 * S1) continue;
        for (let o = 0; o < L.length; o += ST) {
          const x = L[o] + ox, z = L[o + 2] + oz, dx = x - wx, dy = L[o + 1] - camY, dz = z - wz, h2 = dx * dx + dz * dz, lk = Math.min(3, Math.max(0.85, 1.1 / L[o + 3])), d2 = (h2 + dy * dy) * lk * lk;
          if (h2 < S1 * S1 && sn < SCAP && L[o + 3] > (h2 > 1e4 ? 0.45 : 0.25)) {
            putCard(sgeo, sn++, L, o, ox, oz);
            if (h2 + dy * dy < 13000) { swapCards(sgeo, fn++, sn - 1); }
          }
          if (d2 > M1 * M1) continue;
          { const up = dy + L[o + 4] * 3, D = Math.sqrt(h2 + up * up); if (D > 26 && dx * dx0 + up * dy0 + dz * dz0 < cone * D - 7) continue; }      // behind the camera or well outside the view
          const slot = L[o + 6] & 63, s = L[o + 3], sy = L[o + 4], c = Math.cos(L[o + 5]), q = Math.sin(L[o + 5]), ax = L[o + 10], az = L[o + 11], ay = Math.sqrt(Math.max(0, 1 - ax * ax - az * az)), g = 1 / (1 + ay);
          for (let l = 0; l < 2; l++) {
            if (l === 0 ? d2 > N1 * N1 : d2 < (SYL.NEAR0 - 28) * (SYL.NEAR0 - 28)) continue;
            const m = tier[l][slot], i = cnt[l][slot]; if (i >= CAPS[l]) continue; cnt[l][slot]++;
            // rotation taking +Y to the trunk's axis, after the yaw
            const e = m.instanceMatrix.array, k = i * 16, r00 = 1 - ax * ax * g, r02 = -ax * az * g, r22 = 1 - az * az * g;
            e[k] = (r00 * c - r02 * q) * s; e[k + 1] = (-ax * c + az * q) * s; e[k + 2] = (r02 * c - r22 * q) * s; e[k + 3] = 0;
            e[k + 4] = ax * sy; e[k + 5] = ay * sy; e[k + 6] = az * sy; e[k + 7] = 0;
            e[k + 8] = (r00 * q + r02 * c) * s; e[k + 9] = (-ax * q - az * c) * s; e[k + 10] = (r02 * q + r22 * c) * s; e[k + 11] = 0;
            e[k + 12] = x; e[k + 13] = L[o + 1]; e[k + 14] = z; e[k + 15] = 1;
            const C = m.instanceColor.array; C[i * 3] = L[o + 7]; C[i * 3 + 1] = L[o + 8]; C[i * 3 + 2] = L[o + 9];
          }
        }
      }
      for (let l = 0; l < 2; l++) for (let v = 0; v < NV; v++) { const m = tier[l][v]; m.count = cnt[l][v]; m.visible = m.count > 0; if (m.count) { upload(m.instanceMatrix, m.count); upload(m.instanceColor, m.count); } }
      for (const k of ['aI', 'aJ', 'aK']) upload(sgeo.attributes[k], sn);
      foot.geometry.instanceCount = fn; foot.visible = fn > 0;
    }
    function update(ix, iz, busy) {
      if (ix !== cx || iz !== cz) {
        cx = bx = ix; cz = bz = iz; todo.length = 0;
        for (const [k, T] of treeCache) if (Math.max(Math.abs(T.ix - ix), Math.abs(T.iz - iz)) > R) treeCache.delete(k);
        for (let r = 0; r <= R; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
          if (Math.max(Math.abs(i), Math.abs(j)) !== r || i * i + j * j > (R + 0.5) * (R + 0.5)) continue;
          const T = treeCache.get((ix + i) + ',' + (iz + j)); if (!T || !(T.near || T.far)) todo.push(ix + i, iz + j);
        }
        dirty = true; wait = 0; stale = true; place();
      }
      // chunks that were (re)built, or whose trees the crash has bent
      for (const c of chunks.values()) {
        const pv = c.props ? c.props.geometry.attributes.position.version : 0, tv = c.trees.instanceMatrix.version;
        if ((c.flKey === c.key && c.flT === tv && c.flP === pv) || buildQueue.includes(c)) continue;
        if (c.flKey !== c.key) c.trees.visible = false;
        const T = treesOf(c.ix, c.iz), same = c.flKey === c.key && T.near; const n0 = marked(c, base(T, c.trees)); let n = n0;
        if (same && T.brush) { scratch.set(T.brush, n * ST); n += T.brush.length / ST; }            // only the lean changed: the undergrowth stands as it was
        else { n = hedges(T, infill(T, T.n, understorey(T, n0, n0))); T.brush = scratch.slice(n0 * ST, n * ST); }
        T.near = scratch.slice(0, n * ST); c.flKey = c.key; c.flT = tv; c.flP = pv; stale = true; if (!same) { dirty = true; }
      }
      // the far country fills in from the inside, a chunk or two a frame
      for (let q = 0; q < 2 && todo.length && !buildQueue.length; q++) {
        const T = treesOf(todo.shift(), todo.shift()); if (!T.near) { const n = infill(T, T.n, base(T, null), 2); T.far = scratch.slice(0, n * ST); dirty = true; }
      }
      if (dirty && (wait-- <= 0 || !todo.length)) { pack(); wait = 45; }
      // one hook per scene, handed on from world to world, and polite to anyone else's
      SYL.look = look; const sc = group.parent;
      if (sc && sc.isScene && !sc.userData.sylva) { sc.userData.sylva = true; const prev = sc.onBeforeRender; sc.onBeforeRender = function (r, s, cam, rt) { prev.call(this, r, s, cam, rt); SYL.look(cam); }; }
    }
    return { update, rebase: place, stats: () => ({ far: geo.instanceCount, shadow: sn, near: tier[0].reduce((a, m) => a + m.count, 0), mid: tier[1].reduce((a, m) => a + m.count, 0), todo: todo.length / 2 }) };
  })();
  // ---------- loose rock: fallen blocks under the cliffs, stones along the shore, boulders on the scree --
  // Scenery only, low to the ground. Placed from the terrain itself, so it needs no data and never moves.
  const boulders = (() => {
    const R = SYL.HI ? 5 : 3, CAP = SYL.HI ? 1500 : 700, KINDS = 3, pal = GROUND.PAL[opts.map || 'alpine'], lists = new Map(), todo = [];
    const hash = (a, b, c) => { let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c, 0x9e3779b1); h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const mat = new THREE.MeshLambertMaterial();
    mat.onBeforeCompile = s => {
      s.uniforms.tDet = GROUND.tDet;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRP, vRN; varying float vRY;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 rw = modelMatrix * instanceMatrix * vec4(position, 1.0); float rs = length(instanceMatrix[0].xyz);
        vRP = position * rs + instanceMatrix[3].yxz; vRN = normal; vRY = rw.y;
        if (distance(rw.xyz, cameraPosition) > 260.0 * max(rs, 0.8)) transformed = vec3(0.0);            // too small to see`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision mediump sampler2DArray; uniform sampler2DArray tDet; varying vec3 vRP, vRN; varying float vRY;')
        .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 ra = abs(vRN); vec2 ruv = ra.y > max(ra.x, ra.z) ? vRP.xz : ra.x > ra.z ? vRP.zy : vRP.xy;
        vec4 rt = texture(tDet, vec3(ruv / 6.5, 2.0));
        diffuseColor.rgb *= 0.40 + 1.25 * rt.a;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.10, 0.045) * (0.6 + 0.9 * rt.a), 0.75 * smoothstep(0.35, 0.8, vRN.y + rt.b - 0.45) * smoothstep(3.0, 6.0, vRY));      // moss on top, inland
        diffuseColor.rgb *= mix(0.34, 1.0, smoothstep(0.35, 1.5, vRY + rt.b * 0.8));                                                                            // wet and weedy at the waterline`);
    };
    mat.customProgramCacheKey = () => 'boulder'; ATMO.patch(mat);
    // three blocks: broken, angular, no two faces alike
    const geos = Array.from({ length: KINDS }, (_, k) => {
      const g = new THREE.IcosahedronGeometry(1, SYL.HI ? 2 : 1), P = g.attributes.position, v = new THREE.Vector3(), cuts = [];
      for (let i = 0; i < 9; i++) { const y = hash(k, i, 1) * 1.7 - 0.7, a = hash(k, i, 2) * 6.283, q = Math.sqrt(Math.max(0, 1 - y * y)); cuts.push([Math.cos(a) * q, y, Math.sin(a) * q, 0.50 + 0.34 * hash(k, i, 3)]); }
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i); const l = 1 + 0.10 * Math.sin(v.x * 4 + k) * Math.sin(v.z * 5 + 2 * k); v.multiplyScalar(l);
        for (const c of cuts) { const d = v.x * c[0] + v.y * c[1] + v.z * c[2] - c[3]; if (d > 0) { v.x -= c[0] * d * 0.9; v.y -= c[1] * d * 0.9; v.z -= c[2] * d * 0.9; } }
        P.setXYZ(i, v.x, v.y * 0.86, v.z);
      }
      g.deleteAttribute('uv'); g.computeVertexNormals(); return g;
    });
    const cols = [pal.R1, pal.R2, pal.R3].map(c => new THREE.Color(c)), col = new THREE.Color();
    const mesh = geos.map(g => { const m = new THREE.InstancedMesh(g, mat, CAP / KINDS | 0); m.setColorAt(0, col); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = SYL.HI; group.add(m); return m; });
    function make(ix, iz) {                         // x y z scale yaw kind tone
      const out = [], x0 = ix * CHUNK, z0 = iz * CHUNK, snow = isHigh ? 175 : isCoast ? 1e9 : 58;
      for (let t = 0; t < 420 && out.length < 90 * 7; t++) {
        let x = hash(x0, z0, t * 3 + 1) * CHUNK, z = hash(x0, z0, t * 3 + 2) * CHUNK, h = surfH(x0 + x, z0 + z); const u = hash(x0, z0, t * 3 + 3); if (h < -9 || h > snow) continue;
        // whatever falls off a sea wall ends at its foot: slide down (or up) the face to the waterline
        for (let q = 0; q < 3 && Math.abs(h) > 0.8 && h < 26; q++) { const a = (surfH(x0 + x + 3, z0 + z) - surfH(x0 + x - 3, z0 + z)) / 6, b = (surfH(x0 + x, z0 + z + 3) - surfH(x0 + x, z0 + z - 3)) / 6, g = a * a + b * b; if (g < 0.5) break; x -= a * h / g; z -= b * h / g; h = surfH(x0 + x, z0 + z); }
        if (h < -1.8) continue;
        const sx = surfH(x0 + x + 5, z0 + z) - surfH(x0 + x - 5, z0 + z), sz = surfH(x0 + x, z0 + z + 5) - surfH(x0 + x, z0 + z - 5), sl = Math.hypot(sx, sz) / 10; let s = 0, near = 1;
        if (h < 2.2) { if (sl > 0.7) s = 0.9 + 2.9 * u * u; else if (sl > 0.16 && u > (isCoast ? 0.72 : 0.45)) s = 0.35 + 1.1 * (u - 0.45); }
        else if (sl > 0.36 && sl < 0.78 && u > 0.62) s = 0.6 + 4.2 * (u - 0.62);
        if (!s || (treeMask && treeMask(x0 + x, z0 + z)) || (sites !== null && sites.weight(x0 + x, z0 + z) > 0)) continue;
        // blocks lie in families: one big, a few that broke off it
        for (let q = 0; q < (s > 1.2 ? 3 : 1); q++) { const a = hash(t, q, 7 + ix) * 6.283, r = q ? s * (0.9 + hash(t, q, 9) * 1.3) : 0, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, S = q ? s * (0.25 + 0.35 * hash(t, q, 8)) : s, H = r ? surfH(x0 + X, z0 + Z) : h; if (H < -2.2 || H > h + 1.2) continue; out.push(X, Math.max(H, -S * 0.45) + S * (H < 1 ? 0.12 : -0.08), Z, S, a * 3, t % KINDS, hash(t, q, 11)); }
      }
      return new Float32Array(out);
    }
    let cx = NaN, cz = NaN, bx = 0, bz = 0, dirty = false; const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
    const place = () => { for (const m of mesh) m.position.set(bx * CHUNK - originX, 0, bz * CHUNK - originZ); };
    function update(ix, iz) {
      if (ix !== cx || iz !== cz) {
        cx = ix; cz = iz; todo.length = 0; for (const [k, L] of lists) if (Math.max(Math.abs(L.ix - ix), Math.abs(L.iz - iz)) > R) lists.delete(k);
        for (let r = 0; r <= R; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && !lists.has((ix + i) + ',' + (iz + j))) todo.push(ix + i, iz + j);
        dirty = true;
      }
      if (todo.length && !buildQueue.length) { const a = todo.shift(), b = todo.shift(); lists.set(a + ',' + b, { ix: a, iz: b, d: make(a, b) }); dirty = true; }
      if (!dirty || (todo.length && todo.length % 24)) return; dirty = false; bx = cx; bz = cz; place();
      const n = new Array(KINDS).fill(0), order = [...lists.values()].sort((a, b) => Math.hypot(a.ix - cx, a.iz - cz) - Math.hypot(b.ix - cx, b.iz - cz));
      for (const L of order) for (let o = 0; o < L.d.length; o += 7) {
        const d = L.d, k = d[o + 5], m = mesh[k], i = n[k]; if (i >= (CAP / KINDS | 0)) continue; n[k]++;
        m4.compose(p.set(d[o] + (L.ix - cx) * CHUNK, d[o + 1], d[o + 2] + (L.iz - cz) * CHUNK), q4.setFromEuler(e4.set(d[o + 6] * 0.5 - 0.25, d[o + 4], d[o + 6] * 0.4 - 0.2)), sc.set(d[o + 3], d[o + 3] * (0.75 + 0.45 * d[o + 6]), d[o + 3] * (0.8 + 0.4 * ((d[o + 6] * 7) % 1))));
        m.setMatrixAt(i, m4); m.setColorAt(i, col.copy(cols[0]).lerp(cols[1 + (d[o + 6] * 13 | 0) % 2], 0.25 + 0.6 * d[o + 6]));
      }
      mesh.forEach((m, k) => { m.count = n[k]; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; });
    }
    return { update, rebase: place };
  })();
  // ---------- mid and far terrain: the same land, coarser, out to the haze --
  // mid: 15 m cells to ±1800 m. far: 48 m cells to ±3840 m. Each is one mesh with
  // a hole where the finer ground lives; vertices are cached in a torus, so a
  // step only computes the new rows, a few hundred per frame, into a spare buffer.
  function makeRing(N, CELL, SNAP, OFF, skipM, aoK, budget) {
    const V = N + 1, HALF = N * CELL / 2, M = V + 4, hole = { value: new THREE.Vector4() };
    // index slot of every cell; -1 in the middle, which finer ground always covers
    const slot = new Int32Array(N * N); let cells = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) slot[j * N + i] = Math.max(Math.abs(i + 0.5 - N / 2), Math.abs(j + 0.5 - N / 2)) * CELL < skipM - CELL ? -1 : cells++ * 6;
    const geos = [groundGeometry(V, cells), groundGeometry(V, cells)];
    for (const g of geos) { g.boundingSphere.center.set(HALF, 0, HALF); g.boundingSphere.radius = HALF * 1.6; }
    const mat = GROUND.terrainMaterial(opts.map || 'alpine', terrainWind, { hole });
    const mesh = new THREE.Mesh(geos[0], mat); mesh.visible = false; mesh.receiveShadow = false; group.add(mesh);
    const Hc = new Float32Array(M * M), tx = new Int32Array(M * M).fill(0x7fffffff), tz = new Int32Array(M * M).fill(0x7fffffff);
    const K = new Uint8Array(M * M * 12), U = isHigh ? new Float32Array(M * M) : null;
    let front = 0, gx0 = NaN, gz0 = NaN, bx0 = 0, bz0 = 0, row = -1;       // node indices of the corner (generation space / CELL)
    const wrap = v => ((v % M) + M) % M;
    function fill(j) {                            // returns how many nodes had to be computed
      const nz = bz0 + j - 2, r = wrap(nz) * M; let n = 0;
      for (let i = 0, nx = bx0 - 2, w = wrap(nx); i < M; i++, nx++, w = w + 1 === M ? 0 : w + 1) {
        const o = r + w;
        if (tx[o] === nx && tz[o] === nz) continue;
        Hc[o] = classify(nx * CELL, nz * CELL, cls, 0); tx[o] = nx; tz[o] = nz;
        const k = o * 12; for (let q = 0; q < 12; q++) K[k + q] = cls[q];
        if (U) U[o] = fieldU;
        n++;
      }
      return n;
    }
    function shade(j) {
      const at = geos[1 - front].attributes, P = at.position.array, Nn = at.normal.array, A = at.aA.array, B = at.aB.array, C = at.aC.array, Ua = U ? at.aU.array : null;
      const r0 = wrap(bz0 + j) * M, ru = wrap(bz0 + j + 1) * M, rd = wrap(bz0 + j - 1) * M, ru2 = wrap(bz0 + j + 2) * M, rd2 = wrap(bz0 + j - 2) * M;
      for (let i = 0; i < V; i++) {
        const w = wrap(bx0 + i), o = r0 + w, h = Hc[o], v = j * V + i, k = v * 4, q = o * 12;
        const l1 = Hc[r0 + (w ? w - 1 : M - 1)], r1 = Hc[r0 + (w + 1 === M ? 0 : w + 1)], l2 = Hc[r0 + (w < 2 ? w + M - 2 : w - 2)], r2 = Hc[r0 + (w + 2 >= M ? w + 2 - M : w + 2)];
        // Sobel slopes: crests thinner than a cell would otherwise comb light and dark
        const wl = w ? w - 1 : M - 1, wr = w + 1 === M ? 0 : w + 1, dg = Hc[rd + wl] - Hc[ru + wr], dh = Hc[ru + wl] - Hc[rd + wr];
        const nx = ((l1 - r1) * 2 + dg + dh) / (8 * CELL), nz = ((Hc[rd + w] - Hc[ru + w]) * 2 + dg - dh) / (8 * CELL), l = 1 / Math.sqrt(nx * nx + 1 + nz * nz);
        const lap = (l1 + r1 + Hc[rd + w] + Hc[ru + w]) * 0.25 - h;
        P[v * 3] = i * CELL; P[v * 3 + 1] = lap < -0.05 * CELL ? h + (lap + 0.05 * CELL) * 0.8 : h; P[v * 3 + 2] = j * CELL;
        Nn[k] = nx * l * 32767; Nn[k + 1] = l * 32767; Nn[k + 2] = nz * l * 32767;
        A[k] = K[q]; A[k + 1] = K[q + 1]; A[k + 2] = K[q + 2]; A[k + 3] = K[q + 3];
        B[k] = 255 * openness(h, l1 + r1 + Hc[rd + w] + Hc[ru + w], l2 + r2 + Hc[rd2 + w] + Hc[ru2 + w], aoK);
        B[k + 1] = K[q + 5] * clamp((9 - (Math.abs(nx) + Math.abs(nz)) * 6) * 0.25, 0, 1); B[k + 2] = K[q + 6]; B[k + 3] = K[q + 7];
        { const bx = (l2 - r2) / (4 * CELL), bz = (Hc[rd2 + w] - Hc[ru2 + w]) / (4 * CELL), bl = 127.5 / Math.sqrt(bx * bx + 1 + bz * bz); C[k] = 127.5 + bx * bl; C[k + 1] = 127.5 + bz * bl; }
        C[k + 2] = K[q + 10];
        if (Ua) Ua[v] = U[o];
      }
      if (j === N) return;
      const I = geos[1 - front].index.array;
      for (let i = 0, w = wrap(bx0); i < N; i++) {
        const w1 = w + 1 === M ? 0 : w + 1, s = slot[j * N + i];
        if (s >= 0) split(I, s, j * V + i, V, Hc[r0 + w], Hc[r0 + w1], Hc[ru + w], Hc[ru + w1]);
        w = w1;
      }
    }
    function step(b) {
      while (b > 0 && row >= 0) {
        if (row < M) b -= fill(row) + 6; else { shade(row - M); b -= V * 0.16; }
        if (++row === M + V) {
          const g = geos[1 - front];
          for (const n in g.attributes) g.attributes[n].needsUpdate = true;
          g.index.needsUpdate = true;
          front = 1 - front; gx0 = bx0; gz0 = bz0; row = -1;
          mesh.geometry = g; mesh.visible = true; place();
        }
      }
    }
    function place() { mesh.position.set(gx0 * CELL - originX, 0, gz0 * CELL - originZ); }
    // render-space rectangle this ring covers right now
    const rect = r => r.set(gx0 * CELL - originX, gz0 * CELL - originZ, gx0 * CELL + 2 * HALF - originX, gz0 * CELL + 2 * HALF - originZ);
    function update(p, holeRect) {
      const wx = Math.round(((Math.floor((p.x + originX - OFF) / SNAP + (OFF ? 0.5 : 0.5))) * SNAP + OFF - HALF) / CELL), wz = Math.round(((Math.floor((p.z + originZ - OFF) / SNAP + 0.5)) * SNAP + OFF - HALF) / CELL);
      // more than one step behind (respawn, teleport): the hole in the index would show, so rebuild at once
      const jump = !(Math.abs(wx - gx0) * CELL < SNAP * 1.5 && Math.abs(wz - gz0) * CELL < SNAP * 1.5);
      if (jump) { bx0 = wx; bz0 = wz; row = 0; step(1e9); }
      else if (row < 0 && (wx !== gx0 || wz !== gz0)) { bx0 = wx; bz0 = wz; row = 0; }
      else if (row >= 0) step(budget);
      hole.value.copy(holeRect);
    }
    return { mesh, update, rebase: place, rect };
  }
  const mid = makeRing(240, 15, CHUNK, CHUNK / 2, 585, 0.034, 340);
  const far = makeRing(160, 48, 480, 0, 900, 0.034 * 15 / 48, 300);
  // the rectangle of detailed ground that is actually BUILT: while a new row of
  // chunks waits in the queue the ring keeps covering for it, so no hole opens
  const nearRect = new THREE.Vector4(), midRect = new THREE.Vector4();
  function fitNear(cix, ciz) {
    let x0 = cix - RADIUS, z0 = ciz - RADIUS, x1 = cix + RADIUS + 1, z1 = ciz + RADIUS + 1;
    for (const c of buildQueue) {
      if (!c.key) continue;
      if (c.ix === cix - RADIUS) x0 = cix - RADIUS + 1; else if (c.ix === cix + RADIUS) x1 = cix + RADIUS;
      else if (c.iz === ciz - RADIUS) z0 = ciz - RADIUS + 1; else if (c.iz === ciz + RADIUS) z1 = ciz + RADIUS;
    }
    nearRect.set(x0 * CHUNK - originX, z0 * CHUNK - originZ, x1 * CHUNK - originX, z1 * CHUNK - originZ);
    ATMO.uniforms.uHeightRect.value.set(nearRect.x, nearRect.y, nearRect.z - 3, nearRect.w - 3);
  }

  const tuftMesh = GROUND.tufts(opts.map || 'alpine', wind);
  if (tuftMesh) { group.add(tuftMesh); }
  let lodX = NaN, lodZ = NaN;
  function chunkLod(cix, ciz) {                    // cheaper shader for chunks that are at least 240 / 480 m away
    if (cix === lodX && ciz === lodZ && !buildQueue.length) return;
    lodX = cix; lodZ = ciz;
    for (const c of chunks.values()) c.mesh.material = terrainLod[Math.max(Math.abs(c.ix - cix), Math.abs(c.iz - ciz))];
  }
  // The levelling pads need each 1.4 km cell's strip search (several ms). The wider rings
  // would trip over new cells in bunches, so look three cells ahead, one search per idle frame.
  let wcx = NaN, wcz = NaN; const wq = [], wdone = new Set();
  function warmPads(p) {
    if (!padFn) return;
    const cx = Math.floor((p.x + originX) / 1400), cz = Math.floor((p.z + originZ) / 1400);
    if (cx !== wcx || cz !== wcz) {
      wcx = cx; wcz = cz; wq.length = 0; if (wdone.size > 300) wdone.clear();
      for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const k = (cx + i) + ',' + (cz + j); if (!wdone.has(k)) wq.push([Math.max(Math.abs(i), Math.abs(j)), cx + i, cz + j, k]); }
      wq.sort((a, b) => b[0] - a[0]);
    }
    if (wq.length && !buildQueue.length) { const c = wq.pop(); wdone.add(c[3]); surfH(c[1] * 1400 + 700, c[2] * 1400 + 700); }
  }

  // ---------- streaming update ---------------------------------------------
  const waterInfo = isHigh ? hgen.newInfo() : null;
  const water = createWater({
    map: isHigh ? 'highland' : isCoast ? 'coastal' : 'alpine', wind: wind || { x: 8, z: 0 }, far, genH: sites !== null && !isHigh ? (x, z) => sites.level(x, z, genH(x, z)) : genH,
    seaAt: isHigh ? (x, z) => hgen.info(x, z, waterInfo).sea : null, riverC: isHigh ? hgen.riverCenter : genRiverCenter,
    origin: v => v.set(originX, originZ),
  });
  group.add(water.mesh);

  function update(playerPos, dt = 0) {
    const cix = Math.floor((playerPos.x + originX) / CHUNK), ciz = Math.floor((playerPos.z + originZ) / CHUNK);

    const needed = new Set();
    for (let dz = -RADIUS; dz <= RADIUS; dz++)
      for (let dx = -RADIUS; dx <= RADIUS; dx++)
        needed.add((cix + dx) + ',' + (ciz + dz));

    for (const [key, c] of chunks) {
      if (!needed.has(key)) { chunks.delete(key); c.key = null; pool.push(c); }
    }
    for (const key of needed) {
      if (chunks.has(key)) continue;
      const c = pool.pop() || makeChunk();
      c.key = key; chunks.set(key, c);
      [c.ix, c.iz] = key.split(',').map(Number);
      buildQueue.push(c);
    }
    // amortise rebuilds: at most 2 per frame, but the very first fill
    // (and any large refill, e.g. after a teleport) bursts through at once
    const burst = buildQueue.length > 8 ? buildQueue.length : 1;
    for (let i = 0; i < burst && buildQueue.length; i++) {
      const c = buildQueue.shift();
      if (!c.key) continue;
      buildChunk(c, c.ix, c.iz, burst > 1);
    }
    syncAtmo(cix, ciz);
    fitNear(cix, ciz);
    mid.update(playerPos, nearRect);
    far.update(playerPos, mid.rect(midRect));
    chunkLod(cix, ciz);
    warmPads(playerPos);
    farTrees.update(cix, ciz, burst > 1); boulders.update(cix, ciz);
    if (tuftMesh) tuftMesh.visible = playerPos.y - height(playerPos.x, playerPos.z) < 125;

    if (isHigh) { const kc = Math.round((playerPos.z + originZ) / hgen.SPACING); if (kc !== warmK) { warmK = kc; hgen.airfield(kc - 1); hgen.airfield(kc); hgen.airfield(kc + 1); hgen.airfield(kc + 2); } }
    water.update();
    sky.position.x = playerPos.x; sky.position.y = 0; sky.position.z = playerPos.z;

    CLOUDS.update(dt);
  }

  // floating origin: subtract (dx, dz) from every render coordinate.
  // Cheap — terrain vertices are chunk-local, so only mesh positions move.
  function rebase(dx, dz) {
    originX += dx; originZ += dz;
    for (const c of chunks.values()) {
      c.mesh.position.x -= dx; c.mesh.position.z -= dz;
      c.trees.position.x -= dx; c.trees.position.z -= dz;
      c.lights.position.x -= dx; c.lights.position.z -= dz;
      if (c.props) { c.props.position.x -= dx; c.props.position.z -= dz; }
    }
    CLOUDS.rebase(dx, dz);
    mid.rebase(); far.rebase(); farTrees.rebase(); boulders.rebase();
    ATMO.uniforms.uOrigin.value.set(mod1920(originX), mod1920(originZ));
  }

  // planned airfields (highland): generation-space plan → render space
  function airfield(k) {
    const a = hgen.airfield(k);
    return a ? { k: a.k, x: a.x - originX, z: a.z - originZ, heading: a.heading, h: a.h, len: a.len, wid: a.wid } : null;
  }
  return { woods: farTrees.stats, group, mapName: opts.map || 'alpine', height, surfaceNormal, riverCenter, update, rebase, chunkSize: CHUNK, sunDir: SUN_DIR, colors: { skyHorizon: SKY_HORIZON },
    // every solid thing within R of (x, z), render space. Trees come back with a tilt() that bends
    // the drawn instance (or the baked vertices, in the highlands) so a hit can shake or fell them.
    solids(x, z, R, out) {
      for (const [key, c] of chunks) {
        const ox = c.mesh.position.x, oz = c.mesh.position.z;
        if (x < ox - R || z < oz - R || x > ox + CHUNK + R || z > oz + CHUNK + R) continue;
        for (const im of [c.trees, c.lights]) {
          if (!im || !im.isInstancedMesh) continue;
          const a = im.instanceMatrix.array;
          for (let i = 0; i < im.count; i++) {
            const o = i * 16, tx = a[o + 12] + ox, tz = a[o + 14] + oz;
            if (Math.abs(tx - x) > R || Math.abs(tz - z) > R) continue;
            const s = Math.hypot(a[o], a[o + 2]); let base = null;
            out.push({ kind: im === c.trees ? 'pine' : 'tower', x: tx, y: a[o + 13], z: tz, s, sy: a[o + 5], key, i,
              same(q) { return q.key === key && q.i === i && q.kind === this.kind; },
              tilt(dx, dz, ang) {
                if (c.key !== key) return;                       // chunk has been recycled since
                if (!base) base = a.slice(o, o + 16);
                const M = new THREE.Matrix4().fromArray(base), p = new THREE.Vector3().setFromMatrixPosition(M);
                if (ang) { M.setPosition(0, 0, 0).premultiply(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(dz, 0, -dx).normalize(), ang)).setPosition(p); }
                im.setMatrixAt(i, M); im.instanceMatrix.needsUpdate = true;
              } });
          }
        }
        const g = c.props && c.props.geometry, pa = g && g.drawRange.count > 0 ? g.attributes.position : null, hits = pa && pa.array.hits;
        if (hits) for (let q = 0; q < hits.length; q++) {
          const t = hits[q], tx = t.x + ox, tz = t.z + oz;
          if (Math.abs(tx - x) > R || Math.abs(tz - z) > R) continue;
          if (SOLID_PROP[t.name] === 2) {
            if (!t.geo.boundingBox) t.geo.computeBoundingBox();
            const b = t.geo.boundingBox, cs = Math.cos(t.yaw), sn = Math.sin(t.yaw), mx = (b.min.x + b.max.x) / 2 * t.s, mz = (b.min.z + b.max.z) / 2 * t.s, k = t.name === 'castleRuin' ? 0.42 : 0.9;
            out.push({ box: true, kind: 'box', x: tx + mx * cs + mz * sn, y: t.y, z: tz - mx * sn + mz * cs, c: cs, sn, hx: (b.max.x - b.min.x) / 2 * t.s * k, hz: (b.max.z - b.min.z) / 2 * t.s * k, top: b.max.y * t.sy * 0.9, s: 1, key, tilt() {}, same(o) { return o.x === this.x && o.z === this.z; } });
            continue;
          }
          let base = null;
          out.push({ kind: t.name, x: tx, y: t.y, z: tz, s: t.s, sy: t.sy, key, i: q,
            same(o) { return o.key === key && o.i === q && o.kind === t.name; },
            tilt(dx, dz, ang) {
              if (c.key !== key || hits[q] !== t) return;
              const A = pa.array, s0 = t.start * 3, n = t.count * 3; if (!base) base = A.slice(s0, s0 + n);
              const ca = Math.cos(ang), sa = Math.sin(ang);
              for (let i = 0; i < n; i += 3) {                   // lean about the foot, toward (dx, dz)
                const X = base[i] - t.x, Y = base[i + 1] - t.y, Z = base[i + 2] - t.z, u = X * dx + Z * dz, w = u * ca + Y * sa - u;
                A[s0 + i] = base[i] + dx * w; A[s0 + i + 1] = t.y + Y * ca - u * sa; A[s0 + i + 2] = base[i + 2] + dz * w;
              }
              pa.addUpdateRange(s0, n); pa.needsUpdate = true;
            } });
        }
      }
      return out;
    },
    stillAir: sites === null ? null : p => sites.still(p.x + originX, p.y, p.z + originZ),
    setTreeMask(fn) { treeMask = fn; }, setPads(fn) { padFn = fn; }, naturalHeight,
    airfield: isHigh ? airfield : null, airfieldSpacing: isHigh ? hgen.SPACING : 0,
    airfieldIndex: z => (isHigh ? Math.round((z + originZ) / hgen.SPACING) : 0) };
}


// air.js — the invisible energy systems for DRIFT, made visible.
// Thermals (deterministic per 350 m cell, marked by circling birds and a
// column of rising particles), ridge lift on windward slopes, sink over water.
//
