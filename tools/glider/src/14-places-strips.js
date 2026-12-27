// ---------- launch sites: hand-picked places in the three free-flight worlds (seed 7) ----------
// Generation-space x/z of the strip CENTRE; heading as everywhere else (0 = +Z, the way you fly).
// The ground is levelled to h under the runway and `apron` metres either side, blending over 60 m.
// { id, name, blurb, method: 'catapult'|'tow'|'winch', x, z, h, heading, len, wid, apron, style, surface }
// surface: 'grass' (default) | 'gravel' | 'sand' | 'snow'.  A highland entry with `k` points at an
// airfield the generator already planned. Every number is checked by work/places/check.mjs.
const PLACES = {
  alpine: [
    { id: 'varnegg', name: 'Varnegg Shoulder', blurb: 'snow ledge 150 m above the lake', method: 'catapult', x: -637, z: 202, h: 154, heading: 0.62, len: 180, wid: 28, apron: 18, style: 'alpine', surface: 'snow' },
    { id: 'ellenau', name: 'Ellenau Meadow', blurb: 'river meadow under the big walls', method: 'tow', x: 25, z: 3047, h: 26, heading: 0.14, len: 260, wid: 28, apron: 16, style: 'alpine' },
    { id: 'gruvenhorn', name: 'Gruvenhorn Ledge', blurb: 'high snow, and nothing below your feet', method: 'catapult', x: -594, z: 5796, h: 170, heading: 0.81, len: 180, wid: 28, apron: 18, style: 'alpine', surface: 'snow' },
    { id: 'tiefmatt', name: 'Tiefmatt Gravel', blurb: 'gravel terrace at the head of the lake', method: 'tow', x: -20, z: 9652, h: 28, heading: -0.09, len: 270, wid: 30, apron: 24, style: 'alpine', surface: 'gravel' },
  ],
  coastal: [
    { id: 'skarfa', name: 'Skarfa Head', blurb: 'off the clifftop and out over the sea', method: 'catapult', x: 354, z: 751, h: 37.7, heading: -0.06, len: 200, wid: 32, apron: 28, style: 'coastal' },
    { id: 'vorran', name: 'Isle of Vorran', blurb: 'island aerodrome, sea at both ends', method: 'tow', x: -316, z: 3029, h: 28.8, heading: -0.38, len: 280, wid: 34, apron: 34, style: 'coastal' },
    { id: 'longholm', name: 'Lang Skerrow', blurb: 'shell-gravel strip on a long thin island', method: 'tow', x: -378, z: 5903, h: 29.5, heading: 0.05, len: 280, wid: 34, apron: 34, style: 'coastal', surface: 'gravel' },
    { id: 'ronsgarth', name: 'Ronsgarth Cliff', blurb: 'rim of a great horseshoe bay', method: 'catapult', x: -456, z: 9013, h: 39.7, heading: -0.47, len: 200, wid: 32, apron: 26, style: 'coastal' },
  ],
  highland: [
    { id: 'corvie', k: 0, name: 'Strath Corvie', blurb: 'winch to 190 m beside the river', method: 'winch' },
    { id: 'sorran', name: 'Sorran Sands', blurb: 'tow off the beach at low tide', method: 'tow', x: -895, z: 2280, h: 2.7, heading: -0.2, len: 270, wid: 30, apron: 18, style: 'highland', surface: 'sand' },
    { id: 'skarnish', name: 'Skarnish Point', blurb: 'hundred-metre sea cliff, straight off it', method: 'catapult', x: -759, z: 3520, h: 100, heading: -0.32, len: 200, wid: 30, apron: 26, style: 'highland' },
    { id: 'balnaferrin', k: 2, name: 'Balnaferrin', blurb: 'quiet grass between loch and hill', method: 'tow' },
    { id: 'vane', name: 'Bealach Vane', blurb: 'mountain shoulder high above the loch', method: 'catapult', x: 591, z: 9200, h: 170.7, heading: -1.43, len: 200, wid: 30, apron: 24, style: 'highland', surface: 'gravel' },
  ],
};
// The hand-placed sites a world has to make room for, or null (school, daily, any other seed).
// One evaluation for everyone who asks about the ground: world, water, trees, highland generator.
const PLACE_SURF = { grass: 0, gravel: 1, sand: 2, snow: 3 };
function placeGround(map, seed) {
  const list = seed === 7 && PLACES[map] ? PLACES[map].filter(p => p.k === undefined).map(p => ({ h: p.h, sand: p.surface === 'sand' ? 1 : 0, tow: p.method !== 'catapult', x: p.x, z: p.z, len: p.len, wid: p.wid, sin: Math.sin(p.heading), cos: Math.cos(p.heading), hl: p.len / 2 + 8, hw: p.wid / 2 + (p.apron || 34), reach: p.len / 2 + 700 })) : [];
  if (!list.length) return null;
  let farZ = NaN;
  const G = {
    cur: null,                                       // the site weight() last found
    // levelling weight at a point: 1 on the pad, 0 from 60 m outside it (the same blend as strips.pad)
    weight(x, z) {
      if (z === farZ) return 0;                      // rows of a chunk share z, and most rows are nowhere near a site
      let near = false;
      for (let i = 0; i < list.length; i++) {
        const p = list[i], rz = z - p.z; if (rz > 260 || rz < -260) continue;
        near = true;
        const rx = x - p.x; if (rx > 260 || rx < -260) continue;
        const u = Math.abs(rx * p.sin + rz * p.cos) - p.hl, w = Math.abs(rx * p.cos - rz * p.sin) - p.hw;
        const d = u > 0 ? (w > 0 ? Math.sqrt(u * u + w * w) : u) : w > 0 ? w : 0;
        if (d < 60) { G.cur = p; const t = d / 60; return 1 - t * t * (3 - 2 * t); }
      }
      if (!near) farZ = z;
      return 0;
    },
    runway(p, x, z) {                                // mown ground: the runway, and the catapult's track bed (no tufts through the concrete)
      const rx = x - p.x, rz = z - p.z, u = rx * p.sin + rz * p.cos, w = rx * p.cos - rz * p.sin, e = p.wid / 2, far = p.len / 2;
      if (Math.abs(u) < far + 3 && Math.abs(w) < e + 3) return true;
      return !p.tow && u > far - 67 && u < far + 2 && Math.abs(w + e + Math.min(8, p.hw - e - 14.5)) < (u < far - 41 ? 4.8 : 2.4);
    },
    level(x, z, h) { const w = G.weight(x, z); return w > 0 ? h + (G.cur.h - h) * w : h; },
    // share of a thermal's lift felt at height y: none on the ground at a site, all of it from 45 m up
    still(x, y, z) { const w = G.weight(x, z); if (w === 0) return 1; const t = Math.max(0, Math.min(1, (y - G.cur.h - 6) / 39)); return 1 - w * (1 - t * t * (3 - 2 * t)); },
    // would a tree rooted at height h stand in the way? Approach and departure fans, 700 m each.
    fan(x, z, h) {
      for (let i = 0; i < list.length; i++) {
        const p = list[i], rz = z - p.z; if (rz > p.reach || rz < -p.reach) continue;
        const rx = x - p.x, u = rx * p.sin + rz * p.cos, d = Math.abs(u) - p.len / 2;
        if (d > 700) continue;
        const w = Math.abs(rx * p.cos - rz * p.sin);
        if (d <= 0) { if (w < p.hw + 6) return true; continue; }
        if (w > p.wid / 2 + 10 + d * 0.12) continue;
        const free = u < 0 ? d / 12 : p.tow ? Math.max(0, d + p.len - 230) / 12 : -Math.min(22, d * 0.16);
        if (h + 17 > p.h + free - 2) return true;       // 17 m: the tallest thing that grows here
      }
      return false;
    },
  };
  return G;
}

function createStrips(THREE, world, opts = {}) {
  const seed = opts.seed ?? 7;
  const wind = opts.wind || new THREE.Vector3(8, 0, 0);
  const props = opts.props || null;               // highland airfield kit (hangar, winch…)
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const group = new THREE.Group();
  let originX = 0, originZ = 0;

  // Two placement modes. Legacy worlds: a deterministic search per 1.4 km
  // cell (below). Worlds whose generator plans its own airfields
  // (world.airfield) hand them over ready-made: one flattened field per
  // world.airfieldSpacing along the corridor.
  const AIR = typeof world.airfield === 'function';
  const CELL = 1400, RADIUS = 1;                  // 3×3 cells live around the player
  const LEN = 130, WID = 18;                      // the SEARCH footprint, metres — frozen:
                                                  // it decides WHERE legacy strips are
  // …then every strip found grows to the largest footprint its site can
  // carry, and the ground under it is LEVELLED to the strip's own mean plane
  // (world.setPads below): same sites and headings as ever, but a real field
  // instead of a ribbon draped over lumps.
  const SIZES = [[240, 36], [210, 32], [180, 27], [150, 22]];
  const PAD_L = 8, PAD_W = 5, PAD_BLEND = 36, GROW_TOL = 13;
  const nat = world.naturalHeight || world.height;            // the ground before any levelling
  const strips = new Map();                       // "ix,iz" (or "k", or "p:id") -> strip | null
  const places = (opts.places || []).filter(p => p.k === undefined);   // hand-picked launch sites, generation space
  for (const p of places) { p.sin = Math.sin(p.heading); p.cos = Math.cos(p.heading); }
  const makePlace = p => ({ x: p.x - originX, z: p.z - originZ, heading: p.heading, flat: 0, h: p.h, slope: 0, len: p.len, wid: p.wid, k: 'p:' + p.id, method: p.method, visual: null });
  // outside distance to a place's levelled pad, metres (0 on it)
  const placeDist = (p, gx, gz, eu, ew) => { const rx = gx - p.x, rz = gz - p.z; return Math.hypot(Math.max(0, Math.abs(rx * p.sin + rz * p.cos) - p.len / 2 - eu), Math.max(0, Math.abs(rx * p.cos - rz * p.sin) - p.wid / 2 - ew)); };

  // deterministic search: 28 candidate centres × 5 headings per cell. Grass
  // strips slope all the time — what kills a landing is roughness. So fit the
  // mean slope along each candidate line and judge the residual around it,
  // plus a cross-slope and a max-grade limit. Measured (4 000 random valley
  // lines): even the flattest 1% span ~6 m raw, but detrend and the best few
  // percent sit within ±2.6 m — that is what a strip is.
  function makeStripData(ix, iz) {
    const rng = mulberry32(((ix * 92837111) ^ (iz * 689287499) ^ (seed * 283923481)) | 0);
    let best = null;
    const hs = new Float64Array(9);
    for (let t = 0; t < 36; t++) {
      // half the candidates hug the river: the carve that digs the channel is
      // the only thing in the alpine world that planes terrain flat, so the
      // banks and lakeshores are where real strips live. The other half stay
      // uniform — that is what finds the coastal plateau tops. River picks
      // that fall outside this cell are skipped, so neighbouring cells can
      // never double-claim the same bank.
      const cz = iz * CELL + (0.12 + 0.76 * rng()) * CELL - originZ;
      let cx;
      if (t & 1) {
        const side = rng() < 0.5 ? -1 : 1, off = 40 + rng() * 190;
        cx = world.riverCenter(cz) + side * off;
        const lo = ix * CELL - originX, hi = lo + CELL;
        if (cx < lo + 80 || cx > hi - 80) continue;
      } else {
        cx = ix * CELL + (0.12 + 0.76 * rng()) * CELL - originX;
      }
      for (const hd of [0, 0.4, -0.4, 0.8, -0.8]) {
        const dx = Math.sin(hd), dz = Math.cos(hd);             // along
        const px = dz, pz = -dx;                                // across
        let wet = false, lsum = 0, rsum = 0;
        for (let i = 0; i < 9 && !wet; i++) {
          const a = (i / 8 - 0.5) * LEN;
          const hc = nat(cx + dx * a, cz + dz * a);
          const hl = nat(cx + dx * a - px * WID * 0.5, cz + dz * a - pz * WID * 0.5);
          const hr = nat(cx + dx * a + px * WID * 0.5, cz + dz * a + pz * WID * 0.5);
          if (hc < 2.5 || hl < 2.5 || hr < 2.5) { wet = true; break; }
          hs[i] = hc; lsum += hl; rsum += hr;
        }
        if (wet) continue;
        const slope = (hs[8] - hs[0]) / LEN;
        if (Math.abs(slope) > 0.075) continue;                  // > ~4.3°: too steep
        if (Math.abs(lsum - rsum) / 9 > 2.2) continue;          // cross-slope
        const mid = (hs[0] + hs[8]) / 2;
        if (mid > 60) continue;                                 // stay off the high walls
        let resid = 0;
        for (let i = 0; i < 9; i++) {
          const a = (i / 8 - 0.5) * LEN;
          const r = Math.abs(hs[i] - (mid + slope * a));
          if (r > resid) resid = r;
        }
        if (resid > 4.2) continue;                              // lumpy: no strip here
        if (!best || resid < best.flat)
          best = { x: cx, z: cz, heading: hd, flat: resid, h: mid, slope };
      }
    }
    return best ? grow({ ...best, len: LEN, wid: WID, k: null, visual: null }) : null;
  }

  // take the biggest footprint whose natural ground is dry and within
  // GROW_TOL of the strip's mean plane — beyond that, levelling would mean
  // quarrying a hillside or damming the river
  function grow(s) {
    const dx = Math.sin(s.heading), dz = Math.cos(s.heading), px = dz, pz = -dx;
    for (const [L, W] of SIZES) {
      let ok = true;
      for (let i = 0; i <= 12 && ok; i++) {
        const a = (i / 12 - 0.5) * L;
        for (let j = -1; j <= 1 && ok; j++) {
          const h = nat(s.x + dx * a + px * j * W * 0.5, s.z + dz * a + pz * j * W * 0.5);
          if (h < 1.2 || Math.abs(h - (s.h + s.slope * a)) > GROW_TOL) ok = false;
        }
      }
      if (ok) { s.len = L; s.wid = W; break; }
    }
    return s;
  }

  // generation-space record of each cell's strip, shared by the live set, the
  // tree mask and the levelling pad — one answer per cell, whoever asks
  const genCache = new Map();
  function genStrip(ix, iz) {
    const key = ix + ',' + iz;
    let g = genCache.get(key);
    if (g === undefined) {
      const s = makeStripData(ix, iz);
      g = s ? { gx: s.x + originX, gz: s.z + originZ, sin: Math.sin(s.heading), cos: Math.cos(s.heading), s } : null;
      if (genCache.size > 400) genCache.clear();
      genCache.set(key, g);
    }
    return g;
  }
  // this runs inside world.height (thousands of calls per chunk build), so
  // remember the last cell asked for instead of building a key string each time
  const mIx = [NaN, NaN], mIz = [NaN, NaN], mG = [null, null];
  function memo(slot, ix, iz) {
    if (mIx[slot] !== ix || mIz[slot] !== iz) { mG[slot] = genStrip(ix, iz); mIx[slot] = ix; mIz[slot] = iz; }
    return mG[slot];
  }
  const sstep = (e0, e1, v) => { const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  // strips sit ≥ 168 m inside their cell along z but only ≥ 80 m along x, so a
  // pad can lap ~90 m into the x-neighbour: look there too when near an edge
  function eachNear(gx, gz, fn) {
    const fx = gx / CELL, ix = Math.floor(fx), iz = Math.floor(gz / CELL);
    let r = fn(memo(0, ix, iz));
    if (r !== undefined) return r;
    const e = (fx - ix) * CELL;
    if (e < 100) r = fn(memo(1, ix - 1, iz)); else if (e > CELL - 100) r = fn(memo(1, ix + 1, iz));
    return r;
  }
  // levelling: natural height in, pad-blended height out (generation space)
  function pad(gx, gz, h) {
    for (const p of places) {
      if (Math.abs(gz - p.z) > 400 || Math.abs(gx - p.x) > 400) continue;
      const d = placeDist(p, gx, gz, PAD_L, p.apron || 34);
      if (d < 60) h += (p.h - h) * (1 - sstep(0, 60, d));
    }
    if (AIR) return h;
    const r = eachNear(gx, gz, (g) => {
      if (!g) return undefined;
      const rx = gx - g.gx, rz = gz - g.gz, s = g.s;
      const u = rx * g.sin + rz * g.cos, w = rx * g.cos - rz * g.sin;
      const eu = s.len / 2 + PAD_L, d = Math.hypot(Math.max(0, Math.abs(u) - eu), Math.max(0, Math.abs(w) - s.wid / 2 - PAD_W));
      if (d >= PAD_BLEND) return undefined;
      const plane = s.h + s.slope * Math.max(-eu, Math.min(eu, u));
      return h + (plane - h) * (1 - sstep(0, PAD_BLEND, d));
    });
    return r === undefined ? h : r;
  }
  if (!AIR && world.setPads) world.setPads(pad);

  // planned airfields: level by construction, so nothing to search or grow
  function makeAirfield(k) {
    const a = world.airfield(k);                 // render-space copy
    if (!a) return null;
    return { x: a.x, z: a.z, heading: a.heading, flat: 0, h: a.h, slope: 0, len: a.len, wid: a.wid, k, visual: null };
  }

  // ---------- presentation -------------------------------------------------
  const SEGL = 28, SEGW = 4;
  const STRIP_VERTS = SEGL * SEGW * 2 * 3;
  const stripMat = GROUND.terrainMaterial(world.mapName, null, null, true);
  const sockMat = ATMO.patch(new THREE.MeshLambertMaterial({ color: 0xe8632a, side: THREE.DoubleSide }));
  const poleMat = ATMO.patch(new THREE.MeshLambertMaterial({ color: 0xd8d6d0 }));
  const propMat = GROUND.foliageMaterial('props', wind);
  const chevMat = new THREE.MeshBasicMaterial({
    color: 0xffe9a8, transparent: true, opacity: 0.5,
    side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const chevGeo = (() => {                       // flat "V" pointing local +Z
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([
      -4.5, 0, -2.5,   0, 0, 2.5,   -0.9, 0, -2.5,
       0.9, 0, -2.5,   0, 0, 2.5,    4.5, 0, -2.5,
    ], 3));
    return g;
  })();
  const visualPool = [];

  function makeVisual() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(STRIP_VERTS * 3), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(STRIP_VERTS * 3), 3));
    geo.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(STRIP_VERTS * 4), 4));
    const mesh = new THREE.Mesh(geo, stripMat);
    mesh.receiveShadow = true;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 6, 6), poleMat);
    const sock = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.6, 6), sockMat);
    const chevrons = [];
    for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(chevGeo, chevMat); chevrons.push(c); }
    const kit = new THREE.Group();                // airfield buildings + vehicles
    const g = new THREE.Group();
    g.add(mesh, pole, sock, kit, ...chevrons);
    group.add(g);
    return { group: g, mesh, pole, sock, chevrons, kit, kitMeshes: {} };
  }

  // where the winch sits and where the glider waits: opposite ends of the
  // field, on the centreline. Shared by the launch code and the scenery.
  function launchPoints(s) {
    const dx = Math.sin(s.heading), dz = Math.cos(s.heading);
    const a0 = -s.len / 2 + 26, a1 = s.len / 2 + 14;
    return {
      dx, dz,
      start: { x: s.x + dx * a0, z: s.z + dz * a0 },
      winch: { x: s.x + dx * a1, z: s.z + dz * a1 },
      run: a1 - a0,
    };
  }

  // airfield dressing: one mesh per prop type, parked along the left edge
  const KIT = [   // [prop, along (fraction of len), across (m beyond the edge), yaw, scale]
    ['hangar',        -0.30, 30,  Math.PI / 2, 1],
    ['clubhouse',     -0.17, 27,  Math.PI / 2, 1],
    ['gliderTrailer', -0.08, 22,  0.15, 1],
    ['gliderTrailer', -0.04, 26, -0.1, 1],
    ['parkedGlider',  -0.40, 17,  0.5, 1],
    ['parkedGlider',  -0.36, -17, -0.4, 1],
    ['winchTruck',     null, 0,   0, 1],          // on the centreline, far end
  ];
  function dressAirfield(s, v) {
    v.kit.visible = !!props && typeof s.k === 'number';
    if (!v.kit.visible) return;
    const dx = Math.sin(s.heading), dz = Math.cos(s.heading), px = dz, pz = -dx;
    const lp = launchPoints(s);
    KIT.forEach(([name, along, across, yaw, sc], i) => {
      if (name !== 'winchTruck' && DRESS.HOME) return;            // dressSite builds the rest
      const geo = props.geos[name];
      if (!geo) return;
      let m = v.kitMeshes[i];
      if (!m) { m = v.kitMeshes[i] = new THREE.Mesh(GROUND.furnish(geo, name), propMat); m.castShadow = m.receiveShadow = true; v.kit.add(m); }
      let x, z;
      if (along === null) { x = lp.winch.x; z = lp.winch.z; }
      else {
        const off = across >= 0 ? (s.wid / 2 + across) : -(s.wid / 2 - across);
        x = s.x + dx * along * s.len + px * off;
        z = s.z + dz * along * s.len + pz * off;
      }
      m.visible = !(name === 'winchTruck' && (PLACES.highland || []).some(p => p.k === s.k && p.method !== 'winch'));
      m.position.set(x, world.height(x, z), z);
      m.rotation.set(0, s.heading + yaw, 0);
      m.scale.setScalar(sc);
    });
  }

  function attachVisual(s) {
    const v = visualPool.pop() || makeVisual();
    v.group.visible = true;
    v.group.position.set(0, 0, 0);               // world coords baked into verts
    const L = s.len, W = s.wid, at = typeof s.k === 'string' ? places.find(p => 'p:' + p.id === s.k) : null, surf = at ? PLACE_SURF[at.surface] || 0 : 0;
    const dx = Math.sin(s.heading), dz = Math.cos(s.heading);
    const px = dz, pz = -dx;
    const pos = v.mesh.geometry.attributes.position.array;
    const aS = v.mesh.geometry.attributes.aS.array;
    // corner heights: draped over the terrain with a slight crown, so the edges meet the turf
    const H = [];
    for (let j = 0; j <= SEGW; j++)
      for (let i = 0; i <= SEGL; i++) {
        const a = i / SEGL - 0.5, b = j / SEGW - 0.5;
        H.push(world.height(s.x + dx * a * L + px * b * W, s.z + dz * a * L + pz * b * W) + (j === 0 || j === SEGW || i === 0 || i === SEGL ? 0.03 : 0.26));
      }
    let k = 0;
    const put = (i, j) => {
      const a = i / SEGL - 0.5, b = j / SEGW - 0.5, q = k / 3 * 4;
      aS[q] = a * L; aS[q + 1] = b * W; aS[q + 2] = L; aS[q + 3] = W + surf * 100;
      pos[k++] = s.x + dx * a * L + px * b * W;
      pos[k++] = H[j * (SEGL + 1) + i];
      pos[k++] = s.z + dz * a * L + pz * b * W;
    };
    for (let j = 0; j < SEGW; j++) {
      for (let i = 0; i < SEGL; i++) {
        // wound counter-clockwise seen from ABOVE (the old order faced the
        // ground, so the markings were back-face culled and never drawn)
        put(i, j); put(i + 1, j + 1); put(i, j + 1);
        put(i, j); put(i + 1, j); put(i + 1, j + 1);
      }
    }
    v.mesh.geometry.attributes.position.needsUpdate = true;
    v.mesh.geometry.attributes.aS.needsUpdate = true;
    v.mesh.geometry.computeVertexNormals();
    v.mesh.geometry.computeBoundingSphere();
    // windsock on the right edge at midfield, cone tip blown downwind
    const sx = s.x + px * (W / 2 + 7), sz = s.z + pz * (W / 2 + 7);
    const sh = world.height(sx, sz);
    v.pole.position.set(sx, sh + 3, sz);
    const wl = Math.hypot(wind.x, wind.z) || 1;
    v.sock.position.set(sx + (wind.x / wl) * 1.4, sh + 5.7, sz + (wind.z / wl) * 1.4);
    v.sock.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(wind.x / wl, 0.12, wind.z / wl).normalize());
    // approach chevrons climb a ~1:7 slope back from the near (-heading)
    // threshold, anchored to the threshold's true height (strips can slope)
    const thX = s.x - dx * (L / 2), thZ = s.z - dz * (L / 2);
    const thH = world.height(thX, thZ);
    for (let i = 0; i < 3; i++) {
      const d = 70 + i * 60;
      v.chevrons[i].position.set(thX - dx * d, thH + 2.5 + d * 0.14, thZ - dz * d);
      v.chevrons[i].rotation.y = s.heading;      // V opens toward the strip
      v.chevrons[i].scale.setScalar(Math.max(1, W / 18 * 0.75));
    }
    dressAirfield(s, v);
    s.visual = v;
    if (s.k !== null && opts.decorate) { s.deco = opts.decorate(s); if (s.deco) group.add(s.deco); }
  }

  function releaseVisual(s) {
    if (!s.visual) return;
    if (s.deco) { group.remove(s.deco); s.deco = null; }
    s.visual.group.visible = false;
    visualPool.push(s.visual);
    s.visual = null;
  }

  // ---------- queries --------------------------------------------------------
  function query(x, z) {
    for (const s of strips.values()) {
      if (!s) continue;
      const rx = x - s.x, rz = z - s.z;
      const dx = Math.sin(s.heading), dz = Math.cos(s.heading);
      const u = rx * dx + rz * dz, w = rx * dz - rz * dx;
      if (Math.abs(u) < s.len / 2 + 6 && Math.abs(w) < s.wid / 2 + 2) return s;
    }
    return null;
  }
  function nearest(p) {
    let best = null, bd = Infinity;
    for (const s of strips.values()) {
      if (!s) continue;
      const d = Math.hypot(p.x - s.x, p.z - s.z);
      if (d < bd) { bd = d; best = s; }
    }
    return best && { strip: best, dist: bd };
  }
  // tree mask for the world's scatter: is this point on (or right beside) a
  // strip? Pure generation-space, independent of what happens to be live.
  function covers(gx, gz, margin = 7) {
    for (const p of places) if (Math.abs(gz - p.z) < 400 && placeDist(p, gx, gz, margin, (p.apron || 34) + 4) === 0) return true;
    for (const p of places) { const u = (gx - p.x) * p.sin + (gz - p.z) * p.cos, w = (gx - p.x) * p.cos - (gz - p.z) * p.sin; if (w > 0 && w < p.wid / 2 + 40 + margin - 7 && u > -p.len / 2 - margin && u < 12 + margin) return true; }   // the club's ground, left of the near half
    if (AIR) return false;                        // planned airfields mask themselves
    return eachNear(gx, gz, (g) => {
      if (!g) return undefined;
      const rx = gx - g.gx, rz = gz - g.gz;
      return (Math.abs(rx * g.sin + rz * g.cos) < g.s.len / 2 + margin && Math.abs(rx * g.cos - rz * g.sin) < g.s.wid / 2 + margin) || undefined;
    }) === true;
  }

  // ---------- streaming + animation ------------------------------------------
  function update(playerPos, dt, time = 0) {
    const needed = new Set();
    if (AIR) {
      const kc = Math.round((playerPos.z + originZ) / world.airfieldSpacing);
      for (let d = -1; d <= 1; d++) needed.add(String(kc + d));
    } else {
      const cix = Math.floor((playerPos.x + originX) / CELL), ciz = Math.floor((playerPos.z + originZ) / CELL);
      for (let dz = -RADIUS; dz <= RADIUS; dz++)
        for (let dx = -RADIUS; dx <= RADIUS; dx++)
          needed.add((cix + dx) + ',' + (ciz + dz));
    }
    for (const p of places) if (Math.abs(p.z - playerPos.z - originZ) < 2400 && Math.abs(p.x - playerPos.x - originX) < 2400) needed.add('p:' + p.id);
    for (const [key, s] of strips) {
      if (!needed.has(key)) { if (s) releaseVisual(s); strips.delete(key); }
    }
    for (const key of needed) {
      if (strips.has(key)) continue;
      let s;
      if (key[0] === 'p') s = makePlace(places.find(p => 'p:' + p.id === key));
      else if (AIR) s = makeAirfield(Number(key));
      else {
        const [ix, iz] = key.split(',').map(Number);
        const g = genStrip(ix, iz);
        s = g ? { ...g.s, x: g.gx - originX, z: g.gz - originZ, visual: null } : null;
      }
      strips.set(key, s);
      if (s) attachVisual(s);
    }
    const pulse = 0.3 + 0.25 * (0.5 + 0.5 * Math.sin(time * 2.2));
    chevMat.opacity = pulse; chevMat.visible = !inMenu;
  }
  // the airfield with index k, live or not (render space) — launch site lookup
  function field(k) {
    if (strips.get(String(k))) return strips.get(String(k));
    if (typeof k === 'string') { const p = places.find(q => 'p:' + q.id === k); return p ? makePlace(p) : null; }
    return AIR ? makeAirfield(k) : null;
  }

  function rebase(dx, dz) {
    originX += dx; originZ += dz;
    for (const s of strips.values()) {
      if (!s) continue;
      s.x -= dx; s.z -= dz;
      if (s.deco) { s.deco.position.x -= dx; s.deco.position.z -= dz; }
      if (s.visual) {
        for (const geo of [s.visual.mesh.geometry]) {
          const pos = geo.attributes.position.array;
          for (let i = 0; i < pos.length; i += 3) { pos[i] -= dx; pos[i + 2] -= dz; }
          geo.attributes.position.needsUpdate = true;
          geo.computeBoundingSphere();
        }
        s.visual.pole.position.x -= dx; s.visual.pole.position.z -= dz;
        s.visual.sock.position.x -= dx; s.visual.sock.position.z -= dz;
        for (const c of s.visual.chevrons) { c.position.x -= dx; c.position.z -= dz; }
        for (const m of s.visual.kit.children) { m.position.x -= dx; m.position.z -= dz; }
      }
    }
  }

  return { group, update, query, nearest, covers, field, launchPoints, rebase, length: LEN, width: WID };
}


// demo-glue.js — flyable demo wiring: simplified DRIFT flight model, chase
// camera with FOV ramp, HUD, crash + respawn. Expects buildGlider() and
// createWorld() in scope, THREE imported.

