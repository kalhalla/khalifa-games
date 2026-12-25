function createHighlandLook(THREE, gen, noise, wind) {
  const sstep = (e0, e1, v) => { let t = (v - e0) / (e1 - e0); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
  const WATER = { color: 0x45a6da, opacity: 0.58 };
  // what grows on a vertex, as bytes for the terrain shader (layout: see classify() in createWorld).
  // wood = the pine scatter's density noise at the spot
  function classify(c, wood, out, o) {
    const h = c.h;
    out[o] = 255 * c.rock; out[o + 1] = 255 * c.field; out[o + 2] = 255 * c.wet; out[o + 3] = 255 * c.moor;
    let f = 0;
    if (h > 1.5 && h < 100 && c.airfield < 0.02) {
      const w = wood + (c.isle > 0 ? 0.9 : 0) + 0.35 * c.mtn * (h < 60 ? 1 : 0) - 0.012 * Math.max(0, h - 45);
      f = sstep(-0.05, 0.35, w) * sstep(1.5, 3, h) * (1 - sstep(85, 98, h)) * (1 - sstep(0.25, 0.4, c.field)) * (1 - sstep(0.35, 0.55, c.rock)) * (1 - sstep(0.35, 0.55, c.wet));
    }
    out[o + 5] = 255 * f; out[o + 6] = 255 * (c.mown >= 0 ? c.mown : sstep(0.02, 0.9, c.airfield));
    const rocky = c.sea > 0.5 && (c.cliff > 0.75 || (c.isle > 0 && c.isle < 1));
    out[o + 7] = 255 * (rocky ? 1 : Math.max(0.5 * Math.min(1, c.bar * 2), c.sea > 0.5 ? 0.1 : 0.42));
    out[o + 10] = 255 * c.sea; out[o + 11] = 0;
  }

  // prop helper: may a pine stand here?  (info = gen.info result at the spot)
  function treeOK(info) {
    return info.water === 0 && info.h > 2.2 && info.h < 95 && info.airfield < 0.02 && info.wet < 0.5 &&
           info.rock < 0.5 && info.field < 0.35 && !(info.shore < 6 && info.isle === 0);
  }
  return { water: WATER, classify, treeOK };
}

// highland-scatter — dresses each highland chunk with the prop library: broadleaf
// and birch woods, gorse, erratic boulders, reed beds, skerries, sheep, crofts
// with their walls, jetties and boats. Everything in a chunk is baked into ONE
// merged, vertex-coloured mesh (one draw call per chunk, no per-prop objects),
// rebuilt whenever the chunk is recycled. Deterministic per (seed, chunk).
const SOLID_PROP = { scotsPine: 1, birch: 1, broadleaf: 1, croft: 2, bothy: 2, boathouse: 2, castleRuin: 2 };   // 1 tree, 2 building
function createHighlandScatter(THREE, gen, props, noise, seed, sites = null) {
  const CAP = 2700 * 3;                           // vertices per chunk mesh
  // Placement is budgeted with the ORIGINAL vertex counts (n0, cap CAP), so the set of
  // props per chunk never changes; the buffers are sized for the new geometry.
  const G = GROUND.dress(props.geos);
  let worst = 1; for (const k in G) worst = Math.max(worst, G[k].n / G[k].n0);
  const CAP1 = Math.ceil(CAP * worst / 3) * 3;
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const mat = GROUND.foliageMaterial('props', gen.windDir);
  function makeMesh() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(CAP1 * 3), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(CAP1 * 4), 4, true));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(CAP1 * 2), 2, true));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(CAP1 * 3), 3));
    geo.setAttribute('aFx', new THREE.BufferAttribute(new Uint8Array(CAP1 * 4), 4, true));
    geo.setDrawRange(0, 0);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    return m;
  }

  const I = gen.newInfo ? gen.newInfo() : {}, J = gen.newInfo ? gen.newInfo() : {};
  let P, C, N, T, X, n, nv;                                    // write cursors for the chunk being built
  let bx0 = 0, bz0 = 0;                                        // corner of that chunk
  const blocks = (name, x, z, y) => SOLID_PROP[name] === 1 ? sites.weight(bx0 + x, bz0 + z) > 0 || sites.fan(bx0 + x, bz0 + z, y) : sites.weight(bx0 + x, bz0 + z) > 0.02;
  // bake one prop: yaw about Y, uniform scale s (sy for height), tint, at chunk-local (x, y, z)
  function put(name, x, y, z, yaw, s, sy, tr, tg, tb) {
    const g = G[name];
    if (!g || nv + g.n0 > CAP) return false;
    if (sites !== null && blocks(name, x, z, y)) return false;      // out of a launch site's way (all draws made, nothing else moves)
    const cs = Math.cos(yaw) * s, sn = Math.sin(yaw) * s, c1 = Math.cos(yaw) * 127, s1 = Math.sin(yaw) * 127, p = g.p, c = g.c, m = g.nrm, u = g.uv, f = g.fx;
    let k = n * 3;
    for (let i = 0, v = 0, a = n * 4, b = n * 2; v < g.n; i += 3, k += 3, v++, a += 4, b += 2) {
      const px = p[i], pz = p[i + 2];
      P[k] = x + px * cs + pz * sn;
      P[k + 1] = y + p[i + 1] * sy;
      P[k + 2] = z - px * sn + pz * cs;
      C[k] = c[i] * tr; C[k + 1] = c[i + 1] * tg; C[k + 2] = c[i + 2] * tb;
      N[a] = m[i] * c1 + m[i + 2] * s1; N[a + 1] = m[i + 1] * 127; N[a + 2] = m[i + 2] * c1 - m[i] * s1;
      T[b] = u[v * 2] * 65535; T[b + 1] = u[v * 2 + 1] * 65535;
      if (f) { X[a] = f[v * 4] * 255; X[a + 1] = f[v * 4 + 1] * 255; } else X[a] = X[a + 1] = 0;
    }
    const hits = P.hits || (P.hits = []);          // remember solid props for tree strikes (see world.solids)
    if (n === 0) hits.length = 0;
    if (SOLID_PROP[name]) hits.push({ name, x, y, z, yaw, s, sy, start: n, count: g.n, geo: props.geos[name] });
    n += g.n; nv += g.n0;
    return true;
  }
  const slope = (x, z, h, e) => Math.abs(gen.height(x + e, z) - h) + Math.abs(gen.height(x, z + e) - h);

  function build(mesh, ix, iz, CHUNK) {
    const x0 = ix * CHUNK, z0 = iz * CHUNK;
    bx0 = x0; bz0 = z0;
    const rng = mulberry32((Math.imul(ix, 40503) ^ Math.imul(iz, 2654435761) ^ Math.imul(seed, 97531) ^ 0x51ed) | 0);
    P = mesh.geometry.attributes.position.array; C = mesh.geometry.attributes.color.array; N = mesh.geometry.attributes.normal.array; T = mesh.geometry.attributes.uv.array; X = mesh.geometry.attributes.aFx.array; n = nv = 0;
    const pick = () => gen.info(x0 + (I.lx = rng() * CHUNK), z0 + (I.lz = rng() * CHUNK), I);
    const gx = () => x0 + I.lx, gz = () => z0 + I.lz;

    // ---- the rare set pieces first, so they are never squeezed out by the cap
    // castle ruin: one chunk in ~25, on an island or a sea cliff
    if (rng() < 0.18) for (let t = 0; t < 14; t++) {
      pick();
      if (I.water || I.airfield > 0 || I.h < 5 || !(I.isle > 0.4 || I.cliff > 0.5)) continue;
      if (slope(gx(), gz(), I.h, 8) > 5) continue;
      put('castleRuin', I.lx, I.h - 0.8, I.lz, rng() * 6.28, 1, 1, 1, 1, 1);
      break;
    }
    // a croft with its walls, a tree and the odd shed: only on real field ground
    if (rng() < 0.55) for (let t = 0; t < 10; t++) {
      pick();
      if (I.water || I.field < 0.6 || I.airfield > 0 || I.shore < 22) continue;
      if (slope(gx(), gz(), I.h, 7) > 1.6) continue;
      const yaw = (rng() < 0.5 ? 0 : Math.PI / 2) + (rng() - 0.5) * 0.3, cx = I.lx, cz = I.lz, ch = I.h;
      put('croft', cx, ch - 0.25, cz, yaw, 1, 1, 1, 1, 1);
      const c = Math.cos(yaw), s = Math.sin(yaw);
      const at = (ax, az, fn) => { const lx = cx + ax * c + az * s, lz = cz - ax * s + az * c; const h = gen.height(x0 + lx, z0 + lz); if (h > 1.5) fn(lx, h, lz); };
      at(-13, 9, (x, h, z) => put('drystoneWall', x, h - 0.15, z, yaw, 1, 1, 1, 1, 1));
      at(-13, -3, (x, h, z) => put('drystoneWall', x, h - 0.15, z, yaw, 1, 1, 1, 1, 1));
      at(-7, 15, (x, h, z) => put('drystoneWall', x, h - 0.15, z, yaw + Math.PI / 2, 1, 1, 1, 1, 1));
      at(11, 5, (x, h, z) => put('broadleaf', x, h - 0.2, z, rng() * 6.28, 1.25, 1.3, 1, 1, 1));
      if (rng() < 0.5) at(9, -9, (x, h, z) => put('bothy', x, h - 0.25, z, yaw + Math.PI / 2, 0.8, 0.8, 1, 1, 1));
      break;
    }
    // a lonely bothy up on the moor
    if (rng() < 0.12) for (let t = 0; t < 8; t++) {
      pick();
      if (I.water || I.moor < 0.6 || I.rock > 0.3 || I.h > 110 || slope(gx(), gz(), I.h, 6) > 2.5) continue;
      put('bothy', I.lx, I.h - 0.3, I.lz, rng() * 6.28, 1, 1, 1, 1, 1);
      break;
    }
    // jetty + rowing boat (and sometimes a boathouse): find a bank, face the water
    if (rng() < 0.4) for (let t = 0; t < 16; t++) {
      pick();
      if (I.water || I.shore > 7 || I.h > 2.2 || I.h < 0.5 || I.airfield > 0 || I.kind === 0) continue;
      const x = gx(), z = gz();
      const ddx = gen.height(x + 5, z) - gen.height(x - 5, z), ddz = gen.height(x, z + 5) - gen.height(x, z - 5);
      const gl = Math.hypot(ddx, ddz);
      if (gl < 0.4) continue;
      const yaw = Math.atan2(-ddx, -ddz);          // local +Z runs out over the water
      const ex = Math.sin(yaw), ez = Math.cos(yaw);
      if (gen.height(x + ex * 9, z + ez * 9) > -0.5) continue;     // the far end must stand in water
      put('jetty', I.lx, 0, I.lz, yaw, 1, 1, 1, 1, 1);
      put('rowBoat', I.lx + ex * 6.5 + ez * 2.4, 0, I.lz + ez * 6.5 - ex * 2.4, yaw + 0.3, 1, 1, 1, 1, 1);
      if (rng() < 0.45) {
        const bx = I.lx + ez * 13 - ex * 3, bz = I.lz - ex * 13 - ez * 3, bh = gen.height(x0 + bx, z0 + bz);
        if (bh > 0.4 && bh < 3) put('boathouse', bx, bh - 0.1, bz, yaw, 0.8, 0.8, 1, 1, 1);
      }
      break;
    }
    // boats out on open water: yachts on lochs and the sea, a rower inshore
    for (let t = 0, got = 0; t < 7 && got < 2; t++) {
      pick();
      if (!I.water || I.kind < 2 || I.h > -3.2 || I.shore > -22) continue;
      if (rng() < 0.45) continue;
      put(rng() < 0.75 ? 'sailBoat' : 'rowBoat', I.lx, 0, I.lz, rng() * 6.28, 1, 1, 1, 1, 1);
      got++;
    }
    // skerries: wave-washed rocks in the sea shallows
    for (let t = 0, got = 0; t < 10 && got < 3; t++) {
      pick();
      if (!I.water || I.sea < 0.6 || I.h < -5 || I.h > -0.6) continue;
      const s = 0.7 + rng() * 0.9;
      put('skerry', I.lx, 0, I.lz, rng() * 6.28, s, s, 1, 1, 1);
      got++;
    }
    // sheep: a flock or two on the fields and the low moor
    for (let f = 0; f < 3; f++) {
      pick();
      if (I.water || I.airfield > 0 || !(I.field > 0.45 || (I.moor > 0.2 && I.moor < 0.75 && I.h < 60)) || I.rock > 0.3) continue;
      const fx = I.lx, fz = I.lz, cnt = 4 + (rng() * 6 | 0);
      for (let s = 0; s < cnt; s++) {
        const lx = fx + (rng() - 0.5) * 34, lz = fz + (rng() - 0.5) * 34;
        if (lx < 0 || lz < 0 || lx > CHUNK || lz > CHUNK) continue;
        gen.info(x0 + lx, z0 + lz, J);
        if (J.water || J.airfield > 0 || J.h < 1.5) continue;
        const sc = 1.15 + rng() * 0.5;
        put('sheep', lx, J.h - 0.05, lz, rng() * 6.28, sc, sc, 1, 1, 1);
      }
    }
    // a stag on the high ground, now and then
    if (rng() < 0.15) for (let t = 0; t < 6; t++) {
      pick();
      if (I.water || I.moor < 0.7 || I.h < 50 || I.rock > 0.4) continue;
      put('stag', I.lx, I.h - 0.05, I.lz, rng() * 6.28, 1.2, 1.2, 1, 1, 1);
      break;
    }

    // ---- then the bulk vegetation and rock, until the tries or the cap run out
    for (let t = 0; t < 230; t++) {
      pick();
      const r = rng(), yaw = rng() * 6.28, v = 0.86 + rng() * 0.26;
      if (I.airfield > 0.02) continue;
      if (I.water) {
        // reed beds in the still shallows of rivers and lochs
        if (I.kind !== 3 && I.sea < 0.3 && I.h > -0.75 && r < 0.8 && noise(gx() * 0.02 + 7, gz() * 0.02) > -0.1)
          for (let q = 0; q < 3; q++) put('reeds', I.lx + (rng() - 0.5) * 5, 0, I.lz + (rng() - 0.5) * 5, rng() * 6.28, 1 + rng() * 0.6, 0.9 + rng() * 0.5, v, v, v);
        continue;
      }
      const h = I.h;
      if (I.wet > 0.45) {                           // marsh: reeds, never trees
        if (r < 0.6) put('reeds', I.lx, h + 0.1, I.lz, yaw, 1.1 + rng() * 0.7, 0.8 + rng() * 0.5, v, v, v);
        continue;
      }
      if (I.rock > 0.35 || (I.moor > 0.55 && r < 0.3) || (I.bar > 0.5 && r < 0.4) || (I.shore < 9 && I.sea > 0.5 && r < 0.5)) {
        const s = 0.8 + rng() * rng() * 2.6;        // mostly small, the odd house-sized erratic
        const kind = r < 0.1 ? 'boulderC' : (t & 1) ? 'boulderA' : 'boulderB', sy = s * (0.8 + rng() * 0.4);
        const gr = Math.hypot(gen.height(gx() + 1.5, gz()) - h, gen.height(gx(), gz() + 1.5) - h) / 1.5;
        if (gr > 1.2) { if (nv + G[kind].n0 <= CAP) nv += G[kind].n0; }       // it would hang off the face
        else put(kind, I.lx, h - (0.25 + 0.7 * gr) * s, I.lz, yaw, s, sy, v, v, v * 1.02);
        continue;
      }
      if (h < 2.2 || h > 105) continue;
      const sl = slope(gx(), gz(), h, 6);
      if (sl > 8) continue;
      if (I.moor > 0.3) {                           // open hill: gorse and the odd wind-bent birch
        if (r < 0.55) { const s = 1 + rng() * 1.2; put('bush', I.lx, h - 0.15, I.lz, yaw, s, s, v, v, v); }
        else if (r < 0.7 && h < 80 && I.moor < 0.8) { const s = 0.8 + rng() * 0.5; put('birch', I.lx, h - 0.2, I.lz, yaw, s, s, v, v, v); }
        else if (r < 0.76 && h < 95) { const s = 1.1 + rng() * 0.6; put('scotsPine', I.lx, h - 0.3, I.lz, yaw, s, s, v, v, v); }   // a lone granny pine
        continue;
      }
      if (I.field > 0.35) {                         // farmland: hedgerow trees and gorse only along the field edges
        if (r < 0.045) { const s = 1 + rng() * 0.6; put('broadleaf', I.lx, h - 0.2, I.lz, yaw, s, s * 1.1, v, v, v); }
        else if (r < 0.075) put('bush', I.lx, h - 0.1, I.lz, yaw, 1.2, 1.2, v, v, v);
        continue;
      }
      // valley sides and banks: mixed broadleaf wood, birch toward the water and the hill
      const wood = noise(gx() * 0.008 + 99, gz() * 0.008) + (I.isle > 0 ? 0.6 : 0) + (I.shore < 40 ? 0.25 : 0);
      if (wood < -0.15) { if (r < 0.2) put('bush', I.lx, h - 0.1, I.lz, yaw, 1 + rng(), 1 + rng() * 0.6, v, v, v); continue; }
      if (I.shore < 5 && I.isle === 0) continue;
      const s = 0.85 + rng() * 0.75;
      put(r > 0.93 ? 'scotsPine' : (I.shore < 30 || I.mtn > 0.35 || r < 0.35) ? 'birch' : 'broadleaf', I.lx, h - 0.2, I.lz, yaw, s, s * (0.9 + rng() * 0.35), v, v, v);
    }
    mesh.geometry.setDrawRange(0, n); mesh.userData.budget = nv;
    for (const k in mesh.geometry.attributes) { const a = mesh.geometry.attributes[k]; a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
    mesh.geometry.boundingSphere = mesh.geometry.boundingSphere || new THREE.Sphere();
    mesh.geometry.boundingSphere.center.set(CHUNK / 2, 60, CHUNK / 2);
    mesh.geometry.boundingSphere.radius = CHUNK * 0.9;
    mesh.visible = n > 0;
    return n;
  }
  return { makeMesh, build, material: mat };
}

