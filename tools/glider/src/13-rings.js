function createRings(THREE, world, opts = {}) {
  const seed = opts.seed ?? 7;
  const CELL = 420, RAD = 2;                 // cells within ±2 of the player are live
  const R = 8;                               // ring radius (m)

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const group = new THREE.Group();
  let originX = 0, originZ = 0;               // mirrors the world's floating origin
  const cells = new Map();                    // iz -> ring[] | null

  const ringGeo = new THREE.TorusGeometry(R, 0.55, 8, 24);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xffd23a, emissive: 0xffae00, emissiveIntensity: 0.55,
    roughness: 0.35, metalness: 0.4,
  });
  const pool = [];
  const grab = () => { const m = pool.pop() || new THREE.Mesh(ringGeo, ringMat); m.visible = true; group.add(m); return m; };
  const drop = (m) => { if (!m) return; m.visible = false; group.remove(m); pool.push(m); };

  // Build one cell's worth of rings (or null). Positions are render-space at
  // build time; rebase() keeps them current after a floating-origin shift.
  function buildCell(iz) {
    const rng = mulberry32(((iz * 668265263) ^ (seed * 2246822519)) | 0);
    if (rng() > 0.62) return null;                       // most cells, not all
    const n = 3 + (rng() * 3 | 0);                        // 3..5 rings
    const zGenStart = iz * CELL + rng() * (CELL * 0.4);
    const spacing = 34 + rng() * 10;
    const dir = rng() < 0.5 ? 1 : -1;                     // arc curls left or right
    const amp = 26 + rng() * 34;                          // lateral sweep
    const climb = 14 + rng() * 26;                        // mid-arc altitude bump

    const out = [];
    for (let k = 0; k < n; k++) {
      const zr = (zGenStart + k * spacing) - originZ;     // render-space z
      const t = n > 1 ? k / (n - 1) : 0.5;
      const xr = world.riverCenter(zr) + dir * amp * Math.sin(t * Math.PI) + (rng() - 0.5) * 18;
      const ground = Math.max(0, world.height(xr, zr));
      const yr = ground + 30 + climb * Math.sin(t * Math.PI);
      out.push({ x: xr, y: yr, z: zr, theta: dir * 0.5 * Math.sin(t * Math.PI), consumed: false, mesh: null });
    }
    return out;
  }

  function ensureMesh(r) {
    if (r.consumed || r.mesh) return;
    r.mesh = grab();
  }

  function update(playerPos, dt, time = 0) {
    const ciz = Math.floor((playerPos.z + originZ) / CELL);
    const need = new Set();
    for (let d = -RAD; d <= RAD; d++) need.add(ciz + d);

    for (const [iz, arr] of cells) {
      if (need.has(iz)) continue;
      if (arr) for (const r of arr) drop(r.mesh);
      cells.delete(iz);
    }
    for (const iz of need) {
      if (cells.has(iz)) continue;
      cells.set(iz, buildCell(iz));
    }

    const pulse = 0.5 + 0.35 * Math.sin(time * 3);
    for (const arr of cells.values()) {
      if (!arr) continue;
      for (const r of arr) {
        if (r.consumed) { drop(r.mesh); r.mesh = null; continue; }
        ensureMesh(r);
        const m = r.mesh;
        m.position.set(r.x, r.y, r.z);
        m.rotation.set(0, r.theta, time * 0.6);
        m.material = ringMat;
      }
    }
    ringMat.emissiveIntensity = pulse;
  }

  // Did the segment p0->p1 pass through any live ring this step?
  // Returns the number of rings cleared (usually 0 or 1).
  const C = new THREE.Vector3(), N = new THREE.Vector3(), X = new THREE.Vector3();
  function tryConsume(p0, p1) {
    let hits = 0;
    for (const arr of cells.values()) {
      if (!arr) continue;
      for (const r of arr) {
        if (r.consumed) continue;
        if (Math.abs(p1.z - r.z) > 40 && Math.abs(p0.z - r.z) > 40) continue;
        C.set(r.x, r.y, r.z);
        N.set(Math.sin(r.theta), 0, Math.cos(r.theta));   // ring faces along travel
        const d0 = (p0.x - C.x) * N.x + (p0.y - C.y) * N.y + (p0.z - C.z) * N.z;
        const d1 = (p1.x - C.x) * N.x + (p1.y - C.y) * N.y + (p1.z - C.z) * N.z;
        if ((d0 > 0) === (d1 > 0)) continue;              // no plane crossing
        const t = d0 / (d0 - d1);
        X.copy(p0).lerp(p1, t);
        if (X.distanceTo(C) <= R) { r.consumed = true; drop(r.mesh); r.mesh = null; hits++; }
      }
    }
    return hits;
  }

  function rebase(dx, dz) {
    originX += dx; originZ += dz;
    for (const arr of cells.values()) {
      if (!arr) continue;
      for (const r of arr) { r.x -= dx; r.z -= dz; }
    }
  }

  return { group, update, tryConsume, rebase, cellSize: CELL };
}


// strips.js — grass landing strips for DRIFT. At most one per ~1.7 km cell,
// found by hunting for naturally flat dry ground and draping a mowed ribbon
// over it: genHeight is never modified and no existing RNG stream is touched,
// so terrain, thermals, rings, and every daily seed stay byte-identical.
// Threshold bars, a centreline, a windsock that reads the run's wind, and
// floating approach chevrons on a ~1:7 slope toward the near threshold.
//
// Usage:   const strips = createStrips(THREE, world, { seed, wind });
//          scene.add(strips.group);
//          // per frame:  strips.update(playerPos, dt, time)
//          // landing:    strips.query(x, z)      -> strip | null
//          // guidance:   strips.nearest(p)       -> { strip, dist } | null

