// Usage:   const air = createAir(THREE, world, { seed: 7 });
//          scene.add(air.group);
//          // physics:  acc.y += air.sample(pos)        (m/s² of rising air)
//          // per frame: air.update(playerPos, dt, time)

// Both world (slope tinting) and air (ridge lift) need the same wind.
function windForSeed(THREE, seed) {
  let a = (seed * 311 + 5) | 0;
  const rand = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const ang = (rand() - 0.5) * 0.7 + (rand() < 0.5 ? 0 : Math.PI);
  return new THREE.Vector3(Math.cos(ang) * 8, 0, Math.sin(ang) * 8);
}

function createAir(THREE, world, opts = {}) {
  const seed = opts.seed ?? 7;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sstep = (e0, e1, v) => { const t = clamp((v - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // per-run wind: a mostly-crosswind so the valley walls generate ridge lift
  const wind = opts.wind || windForSeed(THREE, seed);

  const RIDGE_COEF = 2.2;
  const group = new THREE.Group();
  let originX = 0, originZ = 0;   // mirrors the world's floating origin

  // ---------- thermals: deterministic per 350 m cell -----------------------
  const CELL = 350, CELL_RADIUS = 2;          // 5×5 cells ≈ 875 m reach
  const thermals = new Map();                  // "ix,iz" -> thermal | null

  // coastal maps are mostly water, and water never thermals — so the land
  // that exists works harder: higher spawn rate, and up to four sample tries
  // per cell so an island cell isn't lost to one unlucky splash in the sea.
  const SPAWN = opts.map === 'coastal' ? 0.78 : 0.6;
  function makeThermalData(ix, iz, heightAt = world.height) {
    // ix/iz are generation-space cell indices → deterministic forever;
    // the stored position is render-space
    const rng = mulberry32(((ix * 73856093) ^ (iz * 19349663) ^ (seed * 2654435761)) | 0);
    if (rng() > SPAWN) return null;                            // fewer, bigger columns
    let x = 0, z = 0, ground = -1;
    for (let t = 0; t < 4 && ground < 2; t++) {
      x = ix * CELL + rng() * CELL - originX;
      z = iz * CELL + rng() * CELL - originZ;
      ground = heightAt(x, z);
    }
    if (ground < 2) return null;                               // never over water
    return {
      x, z, ground,
      radius: 80 + rng() * 60,                                 // inner-half plateau 40–70 m: a banked circle fits
      strength: 6 + rng() * 8,
      top: Math.max(ground + 130, 150 + rng() * 250),
      visual: null,
      phase: rng() * 6.28,
    };
  }

  // ---------- presentation: cap cloud, birds, motes, shimmer ------------------
  // Nothing here is per-thermal any more: one draw each for all columns, all
  // motes and all birds, rewritten only when a thermal comes or goes.
  const SLOTS = (CELL_RADIUS * 2 + 1) ** 2, PARTICLES = 80, BIRDS = 4;
  let marksDirty = true;
  const fxRng = mulberry32(seed * 13 + 77);     // looks only; never touches a gameplay stream
  const dyn = (n, s) => { const a = new THREE.BufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const moteG = new THREE.BufferGeometry(), mSeed = dyn(SLOTS * PARTICLES, 4), mAxis = dyn(SLOTS * PARTICLES, 3), mSpan = dyn(SLOTS * PARTICLES, 2);
  for (let i = 0; i < mSeed.array.length; i++) mSeed.array[i] = fxRng();
  moteG.setAttribute('position', mAxis); moteG.setAttribute('aSeed', mSeed); moteG.setAttribute('aAxis', mAxis); moteG.setAttribute('aSpan', mSpan);
  const thermalMotes = new THREE.Points(moteG, AIRFX.thermalMotes);
  thermalMotes.frustumCulled = false; group.add(thermalMotes);

  const colG = new THREE.InstancedBufferGeometry(), inst = (s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(SLOTS * s), s); a.setUsage(THREE.DynamicDrawUsage); return a; };
  colG.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); colG.setIndex([0, 1, 2, 0, 2, 3]);
  const cAxis = inst(3), cSpan = inst(3); colG.setAttribute('aAxis', cAxis); colG.setAttribute('aSpan', cSpan);
  const columns = new THREE.Mesh(colG, AIRFX.column);
  columns.frustumCulled = false; group.add(columns);

  function birdMesh(n, flap) {                   // shared bird, own phases (owned here, so a map change may dispose it)
    const g = AIRFX.birdGeo.clone(), b = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { b[i * 2] = fxRng() * 6.283; b[i * 2 + 1] = flap * (0.8 + 0.4 * fxRng()); }
    g.setAttribute('aBeat', new THREE.InstancedBufferAttribute(b, 2));
    return g;
  }
  const soarers = new THREE.InstancedMesh(birdMesh(SLOTS * BIRDS, 0.14), AIRFX.bird, SLOTS * BIRDS);
  soarers.instanceMatrix.setUsage(THREE.DynamicDrawUsage); soarers.frustumCulled = false; group.add(soarers);
  const bM = new THREE.Matrix4(), bP = new THREE.Vector3(), bQ = new THREE.Quaternion(), bE = new THREE.Euler(0, 0, 0, 'YXZ'), bS = new THREE.Vector3(1, 1, 1);
  const attachVisual = () => { marksDirty = true; }, releaseVisual = attachVisual;

  // The cap over every thermal within sight, not only the 5×5 cells that are
  // live: same seeds, so a cloud on the horizon really does mark lift. These
  // records are pictures; lift is only ever read from `thermals`.
  const CAP_R = 10, capMap = new Map();
  let capX = NaN, capZ = NaN, capQueue = [];
  function capFor(th) {
    const f1 = th.phase / 6.28, f2 = (th.phase * 7.13) % 1, cs = th.radius * 0.55;     // ~2.5× the thermal radius: wider than the column
    return { x: th.x + originX, z: th.z + originZ, y: th.top + cs * 0.14, half: cs * 2.35, h: cs * (2.0 + 0.6 * f2), variant: Math.floor(f1 * CLOUDS.shapes) % CLOUDS.shapes, phase: th.phase, ground: -1, w: -1 };
  }
  function syncCaps(cix, ciz) {
    if (cix !== capX || ciz !== capZ) {
      capX = cix; capZ = ciz; capQueue.length = 0;
      for (const [k, c] of capMap) if (Math.abs(c.ix - cix) > CAP_R || Math.abs(c.iz - ciz) > CAP_R) capMap.delete(k);
      for (let dz = -CAP_R; dz <= CAP_R; dz++) for (let dx = -CAP_R; dx <= CAP_R; dx++) if (!capMap.has((cix + dx) + ',' + (ciz + dz))) capQueue.push(cix + dx, ciz + dz);
      marksDirty = true;
    }
    let budget = capQueue.length > 120 ? 1e9 : 3;      // a new sky at once, a new row over several frames
    while (budget-- > 0 && capQueue.length) {
      const iz = capQueue.pop(), ix = capQueue.pop(), th = makeThermalData(ix, iz, world.naturalHeight);
      capMap.set(ix + ',' + iz, { ix, iz, cap: th && capFor(th) }); marksDirty = true;
    }
  }

  function rewriteMarks() {
    marksDirty = false;
    let n = 0;
    for (const th of thermals.values()) {
      if (!th || n >= SLOTS) continue;
      const g = Math.max(0, th.ground);
      cAxis.setXYZ(n, th.x, th.z, th.radius); cSpan.setXYZ(n, g, th.top, th.phase);
      for (let i = 0, o = n * PARTICLES; i < PARTICLES; i++, o++) { mAxis.setXYZ(o, th.x, th.z, th.radius); mSpan.setXY(o, g, th.top); }
      n++;
    }
    colG.instanceCount = n; moteG.setDrawRange(0, n * PARTICLES);
    cAxis.needsUpdate = cSpan.needsUpdate = mAxis.needsUpdate = mSpan.needsUpdate = true;
    CLOUDS.caps.length = 0;
    for (const [k, c] of capMap) {
      const th = thermals.get(k);                      // the live thermal has the last word on where its cloud stands
      if (th && !c.live) { c.live = true; c.cap = capFor(th); } else if (th === null && !c.live) { c.live = true; c.cap = null; }
      if (c.cap) CLOUDS.caps.push(c.cap);
    }
  }

  function updateSkyMarks(playerPos, dt, time) {
    AIRFX.uT.value = (AIRFX.uT.value + dt) % 7200; AIRFX.uPx.value = ATMO.renderer.domElement.height / 2; AIRFX.uWind.value.copy(wind);
    syncCaps(Math.floor((playerPos.x + originX) / CELL), Math.floor((playerPos.z + originZ) / CELL));
    if (marksDirty) rewriteMarks();
    let k = 0;
    for (const th of thermals.values()) {
      if (!th) continue;
      for (let b = 0; b < BIRDS; b++) {
        const w = 0.55 + b * 0.12, a = th.phase + time * w * 0.55 + b * 2.1, r = th.radius * (0.4 + b * 0.11);
        bP.set(th.x + Math.cos(a) * r, th.top - 16 - b * 7 + Math.sin(time * 0.7 + b) * 2, th.z + Math.sin(a) * r);
        bQ.setFromEuler(bE.set(0, -a, -0.42));         // nose along the circle, banked into it
        soarers.setMatrixAt(k++, bM.compose(bP, bQ, bS));
      }
    }
    soarers.count = k; soarers.instanceMatrix.needsUpdate = true;
  }

  // ---------- sampling -------------------------------------------------------
  // Returns the vertical acceleration (m/s²) the air imparts at this position.
  function sample(p) {
    let vy = 0;

    for (const th of thermals.values()) {
      if (!th) continue;
      const dx = p.x - th.x, dz = p.z - th.z;
      const d2 = dx * dx + dz * dz;
      if (d2 > th.radius * th.radius) continue;
      const t = 1 - Math.sqrt(d2) / th.radius;
      const falloff = sstep(0, 0.5, t);     // plateau: full lift inside half-radius
      const ceiling = 1 - sstep(th.top - 50, th.top, p.y);      // fade at the top
      vy += th.strength * falloff * ceiling;
    }
    if (vy > 0 && world.stillAir) vy *= world.stillAir(p);

    const ground = world.height(p.x, p.z);
    const agl = p.y - Math.max(0, ground);

    // ridge lift: wind deflected up a windward slope, within ~50 m of it
    if (agl < 90 && ground > 0.5) {
      const n = world.surfaceNormal(p.x, p.z);
      const upslope = Math.max(0, -(wind.x * n.x + wind.z * n.z));
      const proximity = 1 - clamp(agl / 85, 0, 1);
      vy += upslope * proximity * RIDGE_COEF;
    }

    // sink over water
    if (ground < 0.5 && p.y < 80) vy -= 0.9 * (1 - p.y / 80);

    return vy;
  }

  // ---------- streaming + animation -----------------------------------------
  function update(playerPos, dt, time = 0) {
    const cix = Math.floor((playerPos.x + originX) / CELL), ciz = Math.floor((playerPos.z + originZ) / CELL);

    const needed = new Set();
    for (let dz = -CELL_RADIUS; dz <= CELL_RADIUS; dz++)
      for (let dx = -CELL_RADIUS; dx <= CELL_RADIUS; dx++)
        needed.add((cix + dx) + ',' + (ciz + dz));

    for (const [key, th] of thermals) {
      if (!needed.has(key)) { if (th) releaseVisual(th); thermals.delete(key); }
    }
    for (const key of needed) {
      if (thermals.has(key)) continue;
      const [ix, iz] = key.split(',').map(Number);
      const th = makeThermalData(ix, iz);
      thermals.set(key, th);
      if (th) attachVisual(th);
    }

    updateStreaks(playerPos, dt);
    updateFlocks(playerPos, dt, time);

    updateSkyMarks(playerPos, dt, time);
  }

  // ---------- ridge-lift streaks ---------------------------------------------
  // Particles that live only on lifting slopes, streaming with the wind and
  // upward — they make ridge lift visible the way the birds mark thermals.
  const STREAKS = 420;
  const streakGeo = new THREE.BufferGeometry();
  streakGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(STREAKS * 3).fill(-9999), 3));
  const streakA = new THREE.BufferAttribute(new Float32Array(STREAKS), 1); streakGeo.setAttribute('aLife', streakA);
  const streaks = new THREE.Points(streakGeo, AIRFX.streaks);
  streaks.frustumCulled = false;
  group.add(streaks);
  const streakLife = new Float32Array(STREAKS), streakAge = new Float32Array(STREAKS);

  function updateStreaks(playerPos, dt) {
    const sp = streakGeo.attributes.position.array;
    let budget = 36;                                   // candidate tests per frame
    for (let i = 0; i < STREAKS; i++) {
      streakLife[i] -= dt;
      if (streakLife[i] > 0) {
        sp[i * 3]     += wind.x * 0.5 * dt;
        sp[i * 3 + 1] += 7.5 * dt;
        sp[i * 3 + 2] += wind.z * 0.5 * dt;
        streakAge[i] += dt; streakA.array[i] = Math.min(1, streakAge[i] * 2.5, streakLife[i] * 1.6);   // breathe in and out
      } else if (budget > 0) {
        budget--;
        const x = playerPos.x + (Math.random() - 0.5) * 950;
        const z = playerPos.z + (Math.random() - 0.35) * 950;   // bias ahead
        const ground = world.height(x, z);
        if (ground > 0.5) {
          const n = world.surfaceNormal(x, z);
          if (-(wind.x * n.x + wind.z * n.z) > 2.6) {           // a lifting slope
            sp[i * 3] = x;
            sp[i * 3 + 1] = ground + 1 + Math.random() * 30;
            sp[i * 3 + 2] = z;
            streakLife[i] = 1.2 + Math.random() * 2.2; streakAge[i] = 0; streakA.array[i] = 0;
            continue;
          }
        }
        sp[i * 3 + 1] = -9999;                                  // hide, retry soon
        streakLife[i] = 0.05 + Math.random() * 0.2;
      }
    }
    streakGeo.attributes.position.needsUpdate = streakA.needsUpdate = true;
  }

  // ---------- ambient flocks --------------------------------------------------
  // Birds that are scenery, not signal. Thermal birds circle near their tops;
  // these fly lines — low, in loose echelon, weaving gently with the valley.
  // Different altitude band, different motion: nobody chases one of these into
  // a thermal that isn't there. One InstancedMesh = one draw call for all.
  const FLOCKS = 4, FLOCK_SIZE = 5;
  const flockMesh = new THREE.InstancedMesh(birdMesh(FLOCKS * FLOCK_SIZE, 0.75), AIRFX.bird, FLOCKS * FLOCK_SIZE);
  flockMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  flockMesh.frustumCulled = false;
  group.add(flockMesh);
  const flocks = [];
  const fM = new THREE.Matrix4(), fP = new THREE.Vector3(), fQ = new THREE.Quaternion(),
        fS = new THREE.Vector3(), fUp = new THREE.Vector3(0, 1, 0);
  function spawnFlock(f, px, pz, ahead) {
    f.x = px + (Math.random() - 0.5) * 800;
    f.z = pz + (ahead ? 320 + Math.random() * 320 : (Math.random() - 0.2) * 500);
    f.heading = (Math.random() - 0.5) * 2.6;          // 0 = +Z; mostly crossing the corridor
    f.speed = 10 + Math.random() * 6;
    f.phase = Math.random() * 6.28;
    f.y = Math.max(0, world.height(f.x, f.z)) + 40 + Math.random() * 35;
  }
  for (let i = 0; i < FLOCKS; i++) { const f = {}; spawnFlock(f, 0, 0, false); flocks.push(f); }

  function updateFlocks(playerPos, dt, time) {
    let idx = 0;
    for (const f of flocks) {
      f.heading += Math.sin(time * 0.11 + f.phase) * 0.12 * dt;   // weave, never circle
      const dx = Math.sin(f.heading), dz = Math.cos(f.heading);
      f.x += dx * f.speed * dt;
      f.z += dz * f.speed * dt;
      // terrain-following: look at the ground here and ahead, clear the higher
      const tg = Math.max(0, world.height(f.x, f.z), world.height(f.x + dx * 70, f.z + dz * 70));
      const ty = tg + 42 + 14 * Math.sin(time * 0.14 + f.phase);
      f.y += (ty - f.y) * Math.min(1, 1.6 * dt);
      if (f.z < playerPos.z - 380 || Math.abs(f.x - playerPos.x) > 850)
        spawnFlock(f, playerPos.x, playerPos.z, true);
      for (let b = 0; b < FLOCK_SIZE; b++) {
        const row = (b + 1) >> 1, side = (b & 1) ? 1 : -1;        // loose echelon V
        const back = row * 5.5, lat = side * row * 4.2;
        fP.set(f.x - dx * back + dz * lat,
               f.y - row * 0.8 + Math.sin(time * 1.5 + b * 1.9 + f.phase) * 1.6,
               f.z - dz * back - dx * lat);
        fQ.setFromAxisAngle(fUp, f.heading);
        fS.setScalar(0.8);
        fM.compose(fP, fQ, fS);
        flockMesh.setMatrixAt(idx++, fM);
      }
    }
    flockMesh.instanceMatrix.needsUpdate = true;
  }

  function nearestThermal(p) {
    let best = null, bd = Infinity;
    for (const th of thermals.values()) {
      if (!th) continue;
      const d = Math.hypot(p.x - th.x, p.z - th.z);
      if (d < bd) { bd = d; best = th; }
    }
    return best && { thermal: best, dist: bd };
  }

  // floating origin: shift every stored render coordinate by (-dx, -dz)
  function rebase(dx, dz) {
    originX += dx; originZ += dz;
    for (const th of thermals.values()) {
      if (!th) continue;
      th.x -= dx; th.z -= dz;
    }
    const sp = streakGeo.attributes.position.array;
    for (let i = 0; i < sp.length; i += 3) { if (sp[i + 1] > -9000) { sp[i] -= dx; sp[i + 2] -= dz; } }
    streakGeo.attributes.position.needsUpdate = true;
    for (const f of flocks) { f.x -= dx; f.z -= dz; }   // matrices rebuilt next frame
    marksDirty = true;
  }

  function setAssist(on) {
    AIRFX.uAssist.value = on ? 1 : 0; columns.visible = on;
  }

  return { group, wind, sample, update, rebase, nearestThermal, setAssist, thermals };
}


// pickups.js — speed rings for DRIFT. Golden rings spawned in flyable arcs of
// 3–5, placed deterministically per ~420 m cell along the corridor. Fly through
// one for an airspeed boost and a score multiplier. Streams with the player and
// honours the world's floating origin.
//
// Usage:   const rings = createRings(THREE, world, { seed: 7 });
//          scene.add(rings.group);
//          // per physics step:  const n = rings.tryConsume(prevPos, pos);
//          // per frame:         rings.update(playerPos, dt, time);
//          // on rebase:         rings.rebase(dx, dz);

