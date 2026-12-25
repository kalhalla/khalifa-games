// ============================================================================
// CRASH — what happens when the aircraft meets the world.
//
// In flight:  crash.airframe(dt) tests wingtips, nose, tail and trees. It only
//             ENDS a run that the old centre-point rule would have ended anyway
//             within the next tenth of a second (so nobody dies who used to live),
//             or on a solid tree strike. Everything else is a graze.
// After that: the aircraft is one rigid body made of 21 welded pieces. Contact
//             impulses are traced through the structure; a joint that carries
//             more than its strength (over ~30 ms, the flex time of the
//             airframe) bends, then lets go, and the body splits in two.
//             So a wingtip strike cartwheels, a nose-in whips the boom over,
//             a belly slide sheds parts — none of it is scripted.
// Fixed 240 Hz step, no randomness in the physics: same crash, same wreck.
// ============================================================================
const TREE_STRIKES = true;                       // false = fly through trees and buildings, as before

// three r160: copyTextureToTexture() uploads to whatever texture unit happens to be active when its
// target is already bound to unit 0 (now true: dust and water sample the height map). Pin the unit.
if (ATMO.renderer.state && !ATMO.renderer.__pin) {
  const r = ATMO.renderer, copy = r.copyTextureToTexture; r.__pin = true;
  r.copyTextureToTexture = (p, s, d, l) => { r.state.activeTexture(33984); copy(p, s, d, l); };   // gl.TEXTURE0
}

const crash = (() => {
  const H = 1 / 240, TAU = 0.030, G = 9.8, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
  const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- the ground as DRAWN: the 3 m terrain mesh, not the smooth formula
  // (otherwise wreckage floats over dips and sinks into bumps by a hand's width)
  const GN = 128, gTag = new Int32Array(GN * GN * 2).fill(0x7fffffff), gH = new Float32Array(GN * GN);
  let gStrip = null;
  function node(i, j) {
    const k = (i & (GN - 1)) + (j & (GN - 1)) * GN;
    if (gTag[k * 2] !== i || gTag[k * 2 + 1] !== j) { gTag[k * 2] = i; gTag[k * 2 + 1] = j; gH[k] = world.height(i * 3, j * 3); }
    return gH[k];
  }
  function ground(x, z, n) {
    const i = Math.floor(x / 3), j = Math.floor(z / 3), u = x / 3 - i, v = z / 3 - j;
    const a = node(i, j), b = node(i + 1, j), c = node(i, j + 1), d = node(i + 1, j + 1);
    let gx, gz, h;
    if ((i + j) & 1) { if (v > u) { gz = c - a; gx = d - c; h = a + v * gz + u * gx; } else { gx = b - a; gz = d - b; h = a + u * gx + v * gz; } }
    else if (u + v < 1) { gx = b - a; gz = c - a; h = a + u * gx + v * gz; }
    else { gx = d - c; gz = d - b; h = d - (1 - u) * gx - (1 - v) * gz; }
    if (n) { const l = Math.hypot(gx, 3, gz); n[0] = -gx / l; n[1] = 3 / l; n[2] = -gz / l; }
    if (gStrip) {                                 // landing strips are drawn 0.3 m proud
      const rx = x - gStrip.x, rz = z - gStrip.z;
      if (Math.abs(rx * gStrip.sx + rz * gStrip.sz) < gStrip.L && Math.abs(rx * gStrip.sz - rz * gStrip.sx) < gStrip.W) h += 0.3;
    }
    return h;
  }
  function noteStrip() {
    const s = strips.nearest(pos); gStrip = null;
    if (s && s.dist < 420) gStrip = { x: s.strip.x, z: s.strip.z, sx: Math.sin(s.strip.heading), sz: Math.cos(s.strip.heading), L: s.strip.len / 2, W: s.strip.wid / 2 };
  }
  const freshGround = () => { gTag.fill(0x7fffffff); noteStrip(); };
  crashFx.setGround(ground, (x, z) => Math.max(0, ground(x, z, null)));
  function surfaceAt(x, z, h, ny) {
    if (h < 0.05) return 'water';
    if (gStrip && strips.query(x, z)) return 'grass';
    if (mapId === 'coastal') return h < 2.4 ? 'sand' : ny < 0.6 ? 'rock' : 'grass';
    if (mapId === 'highland') return h < 1.2 ? 'sand' : ny < 0.62 || h > 118 ? 'rock' : 'grass';
    return h < 1.2 ? 'sand' : h > 60 && ny > 0.45 ? 'snow' : ny < 0.6 || h > 50 ? 'rock' : h > 26 ? 'scree' : 'grass';
  }
  const SURF = { grass: { mu: 0.58, e: 0.12, dig: 1.6 }, sand: { mu: 0.70, e: 0.05, dig: 1.7 }, scree: { mu: 0.60, e: 0.15, dig: 1.5 }, rock: { mu: 0.46, e: 0.30, dig: 1.15 }, snow: { mu: 0.34, e: 0.04, dig: 1.8 }, water: { mu: 0.3, e: 0, dig: 1 } };

  // ---------- trees and buildings --------------------------------------------
  // crown profile per species: [trunk r, trunk top, crown base, crown top, widest r, shape]  (unit-size tree)
  const TREE = { pine: [0.28, 1.6, 1.3, 5.85, 1.9, 'cone'], scotsPine: [0.28, 5.9, 4.9, 7.9, 2.6, 'ball'], birch: [0.18, 4.7, 2.7, 6.7, 1.45, 'ball'], broadleaf: [0.36, 2.7, 2.1, 6.2, 2.8, 'ball'], tower: [2.4, 20, 0, 0, 0, 'none'] };
  function crownR(T, y) {
    if (y < T[2] || y > T[3]) return 0;
    const t = (y - T[2]) / (T[3] - T[2]);
    return T[4] * (T[5] === 'cone' ? 1 - t : Math.sqrt(Math.max(0, 1 - (2 * t - 1) * (2 * t - 1))));
  }
  // what a solid hit is: the trunk plus the inner 45% of the crown. The seeded trees may be drawn as spruce,
  // larch, birch or a bare-stemmed pine, so below the crown of the barest of them only the trunk counts.
  function coreR(T, y, s) { const c = T === TREE.pine && y < 3.1 ? 0 : 0.45 * crownR(T, y) * s; return Math.max(c, y < T[1] || T === TREE.pine && y < 5.2 ? (T[0] + 0.08) * s * (1 - 0.1 * y) : 0); }
  const solids = []; let sx0 = 1e9, sz0 = 1e9, sAge = 0;
  function gatherSolids(x, z, R) {
    solids.length = 0; sx0 = x; sz0 = z; sAge = 0;
    if (!TREE_STRIKES || !world.solids) return;
    world.solids(x, z, R, solids);
    const ns = strips.nearest(pos), km = ns && ns.dist < 500 && ns.strip.visual && ns.strip.visual.kit.visible ? ns.strip.visual.kitMeshes : null;
    if (ns && ns.dist < 500 && ns.strip.deco) for (const o of ns.strip.deco.children) if (o.userData.boxes) for (const b of o.userData.boxes) solids.push(dressBox(ns.strip, b));
    if (km) for (let i = 0; i < 2; i++) { const m = km[i]; if (m) solids.push(boxSolid(m.geometry, m.position.x, m.position.y, m.position.z, m.rotation.y, 1)); }
    for (const s of solids) { s.hp = s.kind === 'tower' || s.box ? 1e9 : 3300 * s.s * s.s * (s.kind === 'birch' ? 0.55 : s.kind === 'broadleaf' ? 1.6 : 1); s.down = false; for (const f of falling) if (f.t.same(s)) s.down = f.snap; }
  }
  function boxSolid(geo, x, y, z, yaw, k) {
    if (!geo.boundingBox) geo.computeBoundingBox();
    const b = geo.boundingBox, cx = (b.min.x + b.max.x) / 2 * k, cz = (b.min.z + b.max.z) / 2 * k, c = Math.cos(yaw), s = Math.sin(yaw);
    return { box: true, kind: 'box', x: x + cx * c + cz * s, y, z: z - cx * s + cz * c, c, sn: s, hx: Math.min(9.2, (b.max.x - b.min.x) / 2 * 0.92) * k, hz: (b.max.z - b.min.z) / 2 * 0.92 * k, top: b.max.y * 0.92 * k, s: 1, tilt() {}, same(o) { return o.x === this.x && o.z === this.z; } };
  }
  // trees that are shaking or coming down
  const falling = [];
  function shakeTree(t, dx, dz, amp, snap) {
    if (t.box || t.kind === 'tower') return;
    let f = falling.find(q => q.t.same(t));
    if (!f) { if (falling.length > 14) return; f = { t, dx, dz, a: 0, w: 0, snap: false }; falling.push(f); }
    if (snap && !f.snap) { f.snap = true; f.dx = dx; f.dz = dz; f.w = Math.max(f.w, 0.9); const h = 3 * t.s; f.max = Math.min(1.54, 1.50 - Math.atan2(ground(t.x + dx * h, t.z + dz * h, null) - t.y, h)); }
    f.w = snap ? f.w + amp : Math.min(f.w + amp, 1.3 / Math.max(1, t.s));
  }
  function stepTrees(dt) {
    for (const f of falling) {
      if (f.done) continue;
      if (f.snap) {
        f.w += (1.9 * Math.sin(Math.max(0.12, f.a)) - 0.25 * f.w) * dt; f.a += f.w * dt;
        if (f.a > f.max) { f.a = f.max; if (f.w > 0.5) { const h = 3.6 * f.t.s; crashFx.landHit(f.t.x + f.dx * h, ground(f.t.x + f.dx * h, f.t.z + f.dz * h, null) + 0.3, f.t.z + f.dz * h, 0, 0, 0, 0.12, 'grass', UPN); crashFx.leaves(f.t.x + f.dx * h, f.t.y + 1, f.t.z + f.dz * h, 0, 0, 0, 14, f.t.kind, 1.2); sound.thud(0.25); f.w *= -0.18; } else { f.done = true; } }
      } else { f.w += (-60 * f.a - 3.2 * f.w) * dt; f.a += f.w * dt; if (Math.abs(f.a) < 0.001 && Math.abs(f.w) < 0.01) { f.a = 0; f.done = true; } }
      f.t.tilt(f.dx, f.dz, f.a);
    }
    if (!on) for (let i = falling.length - 1; i >= 0; i--) if (falling[i].done && !falling[i].snap) falling.splice(i, 1);
  }
  function clearTrees() { for (const f of falling) f.t.tilt(f.dx, f.dz, 0); falling.length = 0; }
  const UPN = [0, 1, 0];

  // ---------- in-flight contact ------------------------------------------------
  const EXT = [[7.6, 0.42, 0.7], [-7.6, 0.42, 0.7], [0, -0.03, 3.55], [0, 0.2, -3.05], [3.8, 0.2, 0.7], [-3.8, 0.2, 0.7]];
  const e1 = V(), e2 = V(), e3 = V();
  let brushed = null, brushT = 0, grazeFx = 0;
  // the original rule, asked of a point on the way ahead: would the run end here?
  function fatalAt(x, y, z) {
    const h = world.height(x, z), g = Math.max(0, h);
    if (y >= g + 0.6) return 0;                                   // not touching
    if (strips.query(x, z) && vel.y > -5.5 && Math.abs(U.y) > 0.85) return -1;
    const n = world.surfaceNormal(x, z);
    return n.y > (assist ? 0.83 : 0.89) && Math.abs(vel.y) < (assist ? 8.2 : 6.2) && h > 0.2 ? -1 : 1;      // thresholds eased: when in doubt, wait for the real one
  }
  function airframe(dt) {
    brushT -= dt; sAge += dt;
    const h0 = Math.max(0, world.height(pos.x, pos.z)), agl = pos.y - h0;
    // --- trees and buildings
    if (TREE_STRIKES && agl < 34) {
      if (Math.abs(pos.x - sx0) + Math.abs(pos.z - sz0) > 22 || sAge > 1.5) gatherSolids(pos.x, pos.z, 48);
      if (solids.length && treeTest(dt)) return true;
    }
    if (agl > 11 && (agl > 60 || vel.y > -40)) {
      // high above the point below — but a hillside may be beside us, so still test the tips
      if (agl > 60) return false;
    }
    let touch = -1, deep = 0;
    for (let i = 0; i < 6; i++) {
      e1.set(EXT[i][0], EXT[i][1], EXT[i][2]).applyQuaternion(quat).add(pos);
      const d = Math.max(0, world.height(e1.x, e1.z)) - e1.y;
      if (d > deep) { deep = d; touch = i; }
    }
    if (touch < 0) return false;
    // would the centre have hit, fatally, within a tenth of a second on this path (too late for any stick input)? Then it is the same crash, begun honestly at the first part to touch.
    for (let t = 0.018; t <= 0.11; t += 0.018) {
      const f = fatalAt(pos.x + vel.x * t, pos.y + vel.y * t, pos.z + vel.z * t);
      if (f < 0) break;
      if (f > 0) {
        const t2 = t + 0.05;                                      // a hair's breadth is not a certainty: it must still be fatal a moment later
        if (fatalAt(pos.x + vel.x * t2, pos.y + vel.y * t2 + 0.35, pos.z + vel.z * t2) > 0) { endRun(t); return true; }
        break;
      }
    }
    if (strips.query(pos.x, pos.z)) return false;                 // over a strip the landing rules decide
    if (touch < 2) {                                              // a wingtip graze: drags, throws turf, and rolls the wing back up
      const s = touch === 0 ? 1 : -1, sp = vel.length();
      rollRate = s * Math.max(s * rollRate, 0.7 + Math.min(1.4, deep * 0.6));
      if (sp > 18) vel.multiplyScalar(1 - 0.22 * dt);
      quat.premultiply(qTmp.setFromAxisAngle(V_UP, -s * R.x * 0.0 + s * 0.10 * dt));
      scrapeFlash = 0.3;
      e1.set(EXT[touch][0], EXT[touch][1], EXT[touch][2]).applyQuaternion(quat).add(pos);
      graze(e1, dt, sp);
    }
    return false;
  }
  function graze(p, dt, sp) {
    grazeFx -= dt; if (grazeFx > 0) return; grazeFx = 0.03;
    const h = ground(p.x, p.z, nT);
    if (h < 0.02) crashFx.wake(p.x, p.z, vel.x, vel.z, 0.7); else crashFx.plough(p.x, h, p.z, vel.x, vel.z, 0.35, surfaceAt(p.x, p.z, h, nT[1]));
    sound.scrapeOnce(0.12 + sp * 0.003);
  }
  // closest approach of a horizontal-ish segment A→B to a vertical axis. Leaves t in segT, distance returned
  let segT = 0;
  function segAxis(ax, az, bx, bz, x, z) { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; segT = l > 1e-6 ? clamp(((x - ax) * dx + (z - az) * dz) / l, 0, 1) : 0; return Math.hypot(ax + dx * segT - x, az + dz * segT - z); }
  function treeTest() {
    for (const t of solids) {
      if (t.down) continue;
      const dx = t.x - pos.x, dz = t.z - pos.z; if (dx * dx + dz * dz > 130 + (t.box ? 200 : 0)) continue;
      if (t.box) {
        for (let i = 2; i < 6; i++) { e1.set(EXT[i][0], EXT[i][1], EXT[i][2]).applyQuaternion(quat).add(pos); if (inBox(t, e1.x, e1.y, e1.z, 0)) { endRun(0); return true; } }
        if (inBox(t, pos.x, pos.y, pos.z, 0)) { endRun(0); return true; }
        continue;
      }
      const T = TREE[t.kind];
      for (let part = 0; part < 3; part++) {                      // +X wing, −X wing, hull
        if (part < 2) { const s = part ? -1 : 1; e1.set(s * 0.3, 0.05, 0.75).applyQuaternion(quat).add(pos); e2.set(s * 7.55, 0.42, 0.72).applyQuaternion(quat).add(pos); }
        else { e1.set(0, 0, 3.4).applyQuaternion(quat).add(pos); e2.set(0, 0.2, -3).applyQuaternion(quat).add(pos); }
        const d = segAxis(e1.x, e1.z, e2.x, e2.z, t.x, t.z), y = (e1.y + (e2.y - e1.y) * segT - t.y) / t.sy;
        if (y < 0 || y > Math.max(T[1], T[3])) continue;
        const cr = crownR(T, y) * t.s, core = coreR(T, y, t.s), out = part < 2 ? 0.3 + 7.25 * segT : 0;
        const tipOnly = out > 6.7 && y > T[1];                    // the last metre of wing through twigs is a brush, not a strike
        if (d < core && !tipOnly) { hitTree = t; endRun(0); return true; }
        if ((d < 0.8 * cr || (tipOnly && d < core)) && (brushed !== t || brushT <= 0)) {
          brushed = t; brushT = 0.7;
          const s = part === 1 ? -1 : 1, k = part < 2 ? 1 : 0.4;
          vel.multiplyScalar(0.93);                               // like a light scrape
          rollRate -= s * 0.7 * k; quat.premultiply(qTmp.setFromAxisAngle(V_UP, s * 0.05 * k));
          scrapeFlash = 0.4;
          e3.copy(e1).lerp(e2, segT); crashFx.leaves(e3.x, e3.y, e3.z, vel.x, vel.y, vel.z, 26, t.kind, 0.6);
          const sp = Math.hypot(vel.x, vel.z) || 1; shakeTree(t, vel.x / sp, vel.z / sp, 0.7, false); sound.twigs(0.5, 5);
        }
      }
    }
    return false;
  }
  function inBox(t, x, y, z, r) { const dx = x - t.x, dz = z - t.z; return y < t.y + t.top + r && y > t.y - 1 && Math.abs(dx * t.c - dz * t.sn) < t.hx + r && Math.abs(dx * t.sn + dz * t.c) < t.hz + r; }
  let hitTree = null;

  // the one place a run ends in a crash. `ahead`: seconds until the old rule would have called it — the run is scored to that point
  function endRun(ahead) {
    if (ahead > 0) { const dz = Math.max(0, vel.z * ahead); distance += dz; score += dz * multiplier; flightTime += ahead; }
    dead = true; deadTimer = 1.4; panelShown = false;             // sim seconds: ≈ 2.3 s on the clock with the slow-motion ramp
    recordRun();
    begin();
    if (cockpit) { cockpit = false; applyView(); }                // the cinematic is external
  }

  // ---------- structure ---------------------------------------------------------
  const DEF = AIRFRAME.buildPieces(), NP = DEF.pieces.length;
  const group = new THREE.Group(); scene.add(group, crashFx.group);
  // flotation: kg of water each piece can push aside when fully under
  const FLOAT = { centre: 158, pod: 205, nose: 21, boom: 22, tail: 17, stab: 14, inner: 92, mid: 52, outer: 25, aileron: 5, canopy: 6, wheel: 0 };
  const P = DEF.pieces.map((d, i) => {
    const g = new THREE.Group(), m = new THREE.Mesh(d.geo, d.glass ? AIRFRAME.glass : AIRFRAME.paint);
    m.position.set(-d.c[0], -d.c[1], -d.c[2]); m.castShadow = !d.glass; m.receiveShadow = true; m.renderOrder = 3; g.add(m); g.visible = false; group.add(g);
    const [a, b, c] = d.dim, k = d.mass / 12, n = d.pts.length;
    return { d, i, bit: 1 << i, name: d.name, mass: d.mass, I: [k * (b * b + c * c) + 0.01, k * (a * a + c * c) + 0.01, k * (a * a + b * b) + 0.01], g, m, n,
      lp0: d.pts.map(p => [p[0] - d.c[0], p[1] - d.c[1], p[2] - d.c[2], p[3]]), pt: new Float64Array(n * 4), bp: new Float64Array(n * 3), seg: d.seg, bs: new Float64Array(6),
      lp: V(), lq: Q(), wp: V(), wq: Q(), body: null, gone: false, crush: 0, crushDrawn: 0, crushMax: d.name === 'nose' ? 0.42 : d.name === 'pod' ? 0.72 : 0, orig: d.crush ? d.geo.attributes.position.array.slice() : null,
      float: FLOAT[d.name.replace(/[PS]$/, '')] ?? 5, leak: d.name === 'pod' ? 0.050 : d.name === 'centre' ? 0.032 : 0, wetT: 0, area: d.area, axis: d.axis === undefined ? -1 : d.axis, fxT: 0,
      soft: { pod: 90000, centre: 110000, nose: 34000, boom: 16000, tail: 11000, stab: 7000, inner: 26000, mid: 18000, outer: 12000, aileron: 4000, canopy: 5000, wheel: 60000 }[d.name.replace(/[PS]$/, '')] };
  });
  const byName = {}; for (const p of P) byName[p.name] = p;
  const JN = DEF.joints.map(j => ({ ...j, A: P[j.a], B: P[j.b], pA: V().fromArray(j.at).sub(V().fromArray(DEF.pieces[j.a].c)), P: V(), L: V(), ok: true, bent: 0, k: 1, sub: 0 }));
  for (const j of JN) { let m = 1 << j.b, grew = true; while (grew) { grew = false; for (const q of JN) if ((m & (1 << q.a)) && !(m & (1 << q.b))) { m |= 1 << q.b; grew = true; } } j.sub = m; }

  const mkBody = () => ({ p: V(), q: Q(), v: V(), w: V(), m: 1, J: new Float64Array(9), Ji: new Float64Array(9), I: new Float64Array(9), Ii: new Float64Array(9), list: [], mask: 0, calm: 0, asleep: false, hit: 0, age: 0, slide: 0, live: false, wet: 0, E: 0 });
  const pool = P.map(mkBody), B = [];
  let on = false, simT = 0, realT = 0, acc = 0, energy0 = 0, maxHit = 0, firstWater = false, landHits = 0, steep = 0;
  const tv = V(), tv2 = V(), tv3 = V(), tq = Q(), tq2 = Q(), nT = [0, 1, 0];

  function inv3(o, m) {
    const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, Bb = f * g - d * i, C = d * h - e * g, D = 1 / (a * A + b * Bb + c * C);
    o[0] = A * D; o[1] = (c * h - b * i) * D; o[2] = (b * f - c * e) * D; o[3] = Bb * D; o[4] = (a * i - c * g) * D; o[5] = (c * d - a * f) * D; o[6] = C * D; o[7] = (b * g - a * h) * D; o[8] = (a * e - b * d) * D;
  }
  const RM = new Float64Array(9), T9 = new Float64Array(9);
  function rotM(q) { const { x, y, z, w } = q; RM[0] = 1 - 2 * (y * y + z * z); RM[1] = 2 * (x * y - w * z); RM[2] = 2 * (x * z + w * y); RM[3] = 2 * (x * y + w * z); RM[4] = 1 - 2 * (x * x + z * z); RM[5] = 2 * (y * z - w * x); RM[6] = 2 * (x * z - w * y); RM[7] = 2 * (y * z + w * x); RM[8] = 1 - 2 * (x * x + y * y); }
  function rmr(o, M) {                             // o = R M Rᵀ with R = RM
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) T9[r * 3 + c] = RM[r * 3] * M[c] + RM[r * 3 + 1] * M[3 + c] + RM[r * 3 + 2] * M[6 + c];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = T9[r * 3] * RM[c * 3] + T9[r * 3 + 1] * RM[c * 3 + 1] + T9[r * 3 + 2] * RM[c * 3 + 2];
  }
  const mul = (M, x, y, z, o) => o.set(M[0] * x + M[1] * y + M[2] * z, M[3] * x + M[4] * y + M[5] * z, M[6] * x + M[7] * y + M[8] * z);

  // (re)assemble a body from pieces whose world poses (wp, wq) are current. v, w is a rigid velocity field about point c
  function assemble(b, list, c, v, w) {
    b.list.length = 0; b.mask = 0; b.m = 0; b.live = true; b.calm = 0; b.asleep = false; b.hit = 0; b.slide = 0;
    const o = tv.set(0, 0, 0);
    for (const p of list) { b.list.push(p); p.body = b; b.mask |= p.bit; b.m += p.mass; o.addScaledVector(p.wp, p.mass); }
    o.multiplyScalar(1 / b.m); b.p.copy(o); b.q.identity();
    b.v.copy(v).add(tv2.copy(w).cross(tv3.copy(b.p).sub(c))); b.w.copy(w);
    b.J.fill(0);
    for (const p of list) {
      p.lp.copy(p.wp).sub(b.p); p.lq.copy(p.wq);
      rotM(p.wq); const D = DG; D[0] = p.I[0]; D[4] = p.I[1]; D[8] = p.I[2]; rmr(IP, D);
      const { x, y, z } = p.lp, m = p.mass, r2 = x * x + y * y + z * z;
      b.J[0] += IP[0] + m * (r2 - x * x); b.J[1] += IP[1] - m * x * y; b.J[2] += IP[2] - m * x * z; b.J[3] += IP[3] - m * x * y; b.J[4] += IP[4] + m * (r2 - y * y); b.J[5] += IP[5] - m * y * z; b.J[6] += IP[6] - m * x * z; b.J[7] += IP[7] - m * y * z; b.J[8] += IP[8] + m * (r2 - z * z);
      bodyPoints(p);
    }
    inv3(b.Ji, b.J); b.I.set(b.J); b.Ii.set(b.Ji);
  }
  const DG = new Float64Array(9), IP = new Float64Array(9);
  function bodyPoints(p) {                         // contact points and capsule in the body frame, crumple included
    for (let i = 0; i < p.n; i++) { const q = p.lp0[i]; tv2.set(q[0], q[1], crushZ(p, q[2])).applyQuaternion(p.lq).add(p.lp); p.bp[i * 3] = tv2.x; p.bp[i * 3 + 1] = tv2.y; p.bp[i * 3 + 2] = tv2.z; p.pt[i * 4 + 3] = q[3]; }
    if (p.seg) for (let e = 0; e < 2; e++) { tv2.set(p.seg[e * 3] - p.d.c[0], p.seg[e * 3 + 1] - p.d.c[1], crushZ(p, p.seg[e * 3 + 2] - p.d.c[2])).applyQuaternion(p.lq).add(p.lp); p.bs[e * 3] = tv2.x; p.bs[e * 3 + 1] = tv2.y; p.bs[e * 3 + 2] = tv2.z; }
  }
  // crumple: the front of the piece is squashed back toward its rear bulkhead
  const rearOf = p => (p.name === 'nose' ? 2.86 : 1.22) - p.d.c[2], lenOf = p => (p.name === 'nose' ? 0.74 : 1.64);
  const crushZ = (p, z) => (p.crush > 0 ? rearOf(p) + (z - rearOf(p)) * (1 - p.crush / lenOf(p)) : z);
  function advanceCrush(p, dz) {                   // returns false when there is nothing left to give
    const host = p.name === 'nose' && p.crush >= p.crushMax && byName.pod.body === p.body ? byName.pod : p;
    if (host.crush >= host.crushMax) return false;
    dz = Math.min(dz, host.crushMax - host.crush); host.crush += dz;
    if (host.name === 'pod') {                     // everything ahead of the pod moves back with it
      tv3.set(0, 0, -dz).applyQuaternion(host.lq);
      const n = byName.nose; if (n.body === host.body) { n.lp.add(tv3); bodyPoints(n); }
      for (const j of JN) if (j.A === host && j.B === n) j.pA.z -= dz;
    }
    bodyPoints(host); return true;
  }
  const syncPieces = b => { for (const p of b.list) { p.wp.copy(p.lp).applyQuaternion(b.q).add(b.p); p.wq.copy(b.q).multiply(p.lq); } };

  // ---------- contacts --------------------------------------------------------------
  const CMAX = 140, CT = Array.from({ length: CMAX }, () => ({ x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, r: 0, d: 0, jn: 0, tx: 0, ty: 0, tz: 0, kn: 0, kt: 0, vt: 0, vn: 0, mu: 0.5, cap: 1e9, crush: false, p: null, fixed: false, t: null, surf: '' }));
  let nc = 0;
  function kAt(b, rx, ry, rz, nx, ny, nz) { const cx = ry * nz - rz * ny, cy = rz * nx - rx * nz, cz = rx * ny - ry * nx, I = b.Ii; return 1 / b.m + cx * (I[0] * cx + I[1] * cy + I[2] * cz) + cy * (I[3] * cx + I[4] * cy + I[5] * cz) + cz * (I[6] * cx + I[7] * cy + I[8] * cz); }
  function push(b, rx, ry, rz, jx, jy, jz) { b.v.x += jx / b.m; b.v.y += jy / b.m; b.v.z += jz / b.m; const cx = ry * jz - rz * jy, cy = rz * jx - rx * jz, cz = rx * jy - ry * jx, I = b.Ii; b.w.x += I[0] * cx + I[1] * cy + I[2] * cz; b.w.y += I[3] * cx + I[4] * cy + I[5] * cz; b.w.z += I[6] * cx + I[7] * cy + I[8] * cz; }
  // an impulse already decided (water, foliage): apply it and remember it for the joint loads
  function pushFixed(b, p, rx, ry, rz, jx, jy, jz) { push(b, rx, ry, rz, jx, jy, jz); if (nc < CMAX) { const c = CT[nc++]; c.x = rx; c.y = ry; c.z = rz; c.nx = c.ny = c.nz = 0; c.jn = 0; c.tx = jx; c.ty = jy; c.tz = jz; c.p = p; c.fixed = true; c.t = null; } }
  function add(b, p, rx, ry, rz, nx, ny, nz, depth, mu, e, cap, t, surf) {
    if (nc >= CMAX) return null;
    const c = CT[nc++]; c.x = rx; c.y = ry; c.z = rz; c.nx = nx; c.ny = ny; c.nz = nz; c.d = depth; c.jn = c.tx = c.ty = c.tz = 0; c.p = p; c.fixed = false; c.t = t; c.crush = false; c.mu = mu; c.cap = cap; c.surf = surf;
    c.kn = kAt(b, rx, ry, rz, nx, ny, nz);
    const vx = b.v.x + b.w.y * rz - b.w.z * ry, vy = b.v.y + b.w.z * rx - b.w.x * rz, vz = b.v.z + b.w.x * ry - b.w.y * rx;
    c.vn = vx * nx + vy * ny + vz * nz;
    c.vt = (c.vn < -1.2 ? -e * c.vn : 0) + clamp((depth - 0.025) * 5, 0, 0.6);
    return c;
  }
  const wave = (x, z) => 0.045 * Math.sin(simT * 1.1 + x * 0.3) + 0.03 * Math.sin(simT * 1.7 + z * 0.35 + 1);

  function stepBody(b) {
    b.age += H;
    const { v, w, p: bp } = b; nc = 0;
    v.y -= G * H;
    // air: light flat panels flutter and fall slowly, the hull does not
    for (const p of b.list) {
      if (p.axis < 0) continue;
      tv.copy(p.lp).applyQuaternion(b.q); tv2.set(p.axis === 0 ? 1 : 0, p.axis === 1 ? 1 : 0, 0).applyQuaternion(tq.copy(b.q).multiply(p.lq));
      const vx = v.x + w.y * tv.z - w.z * tv.y, vy = v.y + w.z * tv.x - w.x * tv.z, vz = v.z + w.x * tv.y - w.y * tv.x, vn = vx * tv2.x + vy * tv2.y + vz * tv2.z;
      const k = kAt(b, tv.x, tv.y, tv.z, tv2.x, tv2.y, tv2.z), j = -vn * Math.min(0.4 / k, 0.75 * p.area * Math.abs(vn) * H);
      push(b, tv.x, tv.y, tv.z, tv2.x * j, tv2.y * j, tv2.z * j);
    }
    { const sp = v.length(), a = Math.exp(-(0.02 + 0.0016 * sp) * H), c = Math.exp(-0.25 * H); v.multiplyScalar(a); w.multiplyScalar(c); }
    v0.copy(v); w0.copy(w);
    rotM(b.q); const R0 = RM[0], R1 = RM[1], R2 = RM[2], R3 = RM[3], R4 = RM[4], R5 = RM[5], R6 = RM[6], R7 = RM[7], R8 = RM[8];
    const settle = Math.max(0, simT - 3.5), hard = 1 + settle * 0.35;
    let wetN = 0, touching = 0;
    for (const p of b.list) {
      const n = p.n; let pw = 0;
      for (let i = 0; i < n; i++) {
        const lx = p.bp[i * 3], ly = p.bp[i * 3 + 1], lz = p.bp[i * 3 + 2], r = p.pt[i * 4 + 3];
        const rx = R0 * lx + R1 * ly + R2 * lz, ry = R3 * lx + R4 * ly + R5 * lz, rz = R6 * lx + R7 * ly + R8 * lz;
        const x = bp.x + rx, y = bp.y + ry, z = bp.z + rz, h = ground(x, z, nT), nx = nT[0], ny = nT[1], nz = nT[2];
        // --- water
        if (h < 0.05 && y - r < 0.1) {
          const wl = wave(x, z), d = wl - (y - r);
          if (d > 0) {
            wetN++; pw++;
            const vx = v.x + w.y * rz - w.z * ry, vy = v.y + w.z * rx - w.x * rz, vz = v.z + w.x * ry - w.y * rx, sp = Math.hypot(vx, vy, vz), vh = Math.hypot(vx, vz), wp = p.d.wing || p.name === 'stab';
            const f = Math.min(1, d / (2 * r + 0.16));
            const flood = Math.min(1, p.wetT * p.leak * (p.crush > 0.1 || b.list.length < 5 ? 9 : 1)), lift = (p.leak ? p.float + (Math.min(p.float, p.mass * 1.10) - p.float) * flood : p.float) / n;
            let jx = 0, jy = lift * G * f * H, jz = 0;
            // hydrodynamic drag, semi-implicit; flat plates resist broadside far more than edge-on
            const k0 = kAt(b, rx, ry, rz, vx / (sp + 1e-6), vy / (sp + 1e-6), vz / (sp + 1e-6)), q = (wp ? 1.6 : simT > 0.5 ? 6.5 : 4.2) * f * sp + 9 * f;
            const slam = simT < 0.6 ? sstep(9, 22, -vy) * (wp ? 0.6 : 1) : 0, g = Math.min(q * (1 + 6 * slam) * H, 0.30 / k0);      // at this speed water is nearly solid
            if (slam > 0.2 && p.crushMax && f > 0.3) { tv2.set(0, 0, 1).applyQuaternion(tq.copy(b.q).multiply(p.lq)); if (tv2.y < -0.4 && (i === 0 || p.name === 'nose')) advanceCrush(p, -vy * H * 0.45 * slam); }
            jx -= vx * g; jy -= vy * g; jz -= vz * g;
            if (wp || p.name === 'tail') { tv2.set(p.axis === 0 ? 1 : 0, p.axis === 1 ? 1 : 0, 0).applyQuaternion(tq.copy(b.q).multiply(p.lq)); const vn = vx * tv2.x + vy * tv2.y + vz * tv2.z, a = -vn * Math.min((17 * f * Math.abs(vn) + 6) * H, 0.25 / k0); jx += tv2.x * a; jy += tv2.y * a; jz += tv2.z * a; }
            // planing: at speed a shallow surface throws the hull back out (force ⟂ velocity, so no free energy)
            if (vh > 13 && simT < 1.0 && !wp && d < 0.7 && Math.abs(vy) < 0.55 * vh) { const L = 8.5 * (1 - sstep(0.45, 1.0, simT)) * vh * vh * Math.min(1, d / 0.22) * sstep(13, 20, vh) * H, u = 1 / (sp + 1e-6); jx -= vx * u * vy * u * L; jz -= vz * u * vy * u * L; jy += vh * u * vh * u * L; jx -= vx * u * L * 0.35; jz -= vz * u * L * 0.35; }
            pushFixed(b, p, rx, ry, rz, jx, jy, jz);
            if (h > -0.02) { /* shoreline: the bed is right here too */ }
          }
        }
        // --- ground
        const dep = (h - y) * ny + r;
        if (dep > -0.004) {
          const surf = h < 0.05 ? 'water' : 'land', sfc = SURF[curSurf], tip = p.d.wing || p.name[0] === 'n';
          let cap = dep < 0.13 ? p.soft * (curSurf === 'rock' ? 2.6 : 1) * H : 1e9, crushing = false, vn = (v.x + w.y * rz - w.z * ry) * nx + (v.y + w.z * rx - w.x * rz) * ny + (v.z + w.x * ry - w.y * rx) * nz;
          const crushy = p.crushMax && (p.crush < p.crushMax || (p.name === 'nose' && byName.pod.body === b && byName.pod.crush < byName.pod.crushMax)) && vn < -3.5;
          if (crushy) { tv2.set(0, 0, 1).applyQuaternion(tq.copy(b.q).multiply(p.lq)); if (-(tv2.x * nx + tv2.y * ny + tv2.z * nz) > 0.45) { cap = (p.name === 'nose' && p.crush < p.crushMax ? 42000 : 150000) * H; crushing = true; } }
          const c = add(b, p, rx, ry, rz, nx, ny, nz, dep, sfc.mu * (tip ? sfc.dig : 1) * (p.name === 'wheel' && b.list.length > 6 ? 0.25 : 1) * hard, sfc.e, cap, null, surf); if (c) { c.crush = crushing; touching++; }
        }
      }
      if (pw) { p.wetT += H; if (p.wetT < 0.02) splash(p, b); }
      if (p.bs && p.seg && near.length) treeContacts(b, p);
      if (near.length) for (const t of near) if (t.box) boxContacts(b, p, t);
    }
    // sequential impulses
    for (let it = 0; it < 9; it++) for (let i = 0; i < nc; i++) {
      const c = CT[i]; if (c.fixed) continue;
      let vx = v.x + w.y * c.z - w.z * c.y, vy = v.y + w.z * c.x - w.x * c.z, vz = v.z + w.x * c.y - w.y * c.x;
      const vn = vx * c.nx + vy * c.ny + vz * c.nz, o = c.jn; c.jn = clamp(o + (c.vt - vn) / c.kn, 0, c.cap); const dj = c.jn - o;
      if (dj) push(b, c.x, c.y, c.z, c.nx * dj, c.ny * dj, c.nz * dj);
      vx = v.x + w.y * c.z - w.z * c.y; vy = v.y + w.z * c.x - w.x * c.z; vz = v.z + w.x * c.y - w.y * c.x;
      const m = vx * c.nx + vy * c.ny + vz * c.nz, tx = vx - m * c.nx, ty = vy - m * c.ny, tz = vz - m * c.nz, tl = Math.hypot(tx, ty, tz);
      if (tl > 1e-5) {
        const k = kAt(b, c.x, c.y, c.z, tx / tl, ty / tl, tz / tl), ox = c.tx, oy = c.ty, oz = c.tz; let ax = ox - tx / k, ay = oy - ty / k, az = oz - tz / k; const al = Math.hypot(ax, ay, az), mx = c.mu * c.jn;
        if (al > mx) { const s = mx / al; ax *= s; ay *= s; az *= s; }
        c.tx = ax; c.ty = ay; c.tz = az; push(b, c.x, c.y, c.z, ax - ox, ay - oy, az - oz);
      }
    }
    b.wet = wetN; b.touch = touching;
    if (touching || b.list.length > 3) scars(b);
    // what was that hit like? (effects and sound)
    let J = 0, ci = -1, best = 0; for (let i = 0; i < nc; i++) { const c = CT[i]; if (c.fixed) continue; J += c.jn; if (c.jn > best) { best = c.jn; ci = i; } }
    hitC = ci >= 0 ? CT[ci] : null; if (hitC) report(b, hitC, J);
    // joints
    let split = null;
    if (b.list.length > 1) split = loads(b, nc > 0);
    // crumple
    for (let i = 0; i < nc; i++) { const c = CT[i]; if (c.fixed || !c.crush) continue; const vn = (v.x + w.y * c.z - w.z * c.y) * c.nx + (v.y + w.z * c.x - w.x * c.z) * c.ny + (v.z + w.x * c.y - w.y * c.x) * c.nz; if (vn < -0.05) advanceCrush(c.p, -vn * H * 1.05); if (c.p.name === 'nose' && c.p.crush >= c.p.crushMax) breakCanopy(b); }
    if (touching || wetN) { const k = Math.exp(-(touching ? 1.4 + settle * 1.2 : 0.6) * H); w.multiplyScalar(k); if (settle > 0 && touching) v.multiplyScalar(Math.exp(-settle * 0.9 * H)); }
    if (split) { split.j.ok = false; splitBody(b, split); return; }
    integrate(b, touching);
  }
  const v0 = V(), w0 = V(); let hitC = null;
  let curSurf = 'grass', near = [];

  function integrate(b, touching) {
    const { v, w } = b;
    b.p.addScaledVector(v, H);
    const wl = w.length(); if (wl > 26) w.multiplyScalar(26 / wl);
    if (wl > 1e-4) {                               // turn the body, keep angular momentum, never gain energy doing so
      mul(b.I, w.x, w.y, w.z, tv); const e0 = tv.dot(w), s = Math.sin(wl * H / 2) / wl;
      tq.set(w.x * s, w.y * s, w.z * s, Math.cos(wl * H / 2)); b.q.premultiply(tq).normalize();
      rotM(b.q); rmr(b.I, b.J); rmr(b.Ii, b.Ji); mul(b.Ii, tv.x, tv.y, tv.z, w);
      mul(b.I, w.x, w.y, w.z, tv2); const e1 = tv2.dot(w); if (e1 > e0 && e1 > 0) w.multiplyScalar(Math.sqrt(e0 / e1));
    }
    if (touching) {                                // ease residual overlap out by position, not by velocity
      let d = 0.03, c = null; for (let i = 0; i < nc; i++) if (!CT[i].fixed && CT[i].d > d && !CT[i].crush) { d = CT[i].d; c = CT[i]; }
      if (c) { const k = Math.min(0.02, (d - 0.03) * 0.25); b.p.x += c.nx * k; b.p.y += c.ny * k; b.p.z += c.nz * k; }
    }
    const calm = (touching || b.wet) && v.lengthSq() < 0.05 && w.lengthSq() < 0.09;
    b.calm = calm ? b.calm + H : 0;
    if (!b.wet && touching && (b.calm > 0.35 || simT > 6.8)) { b.asleep = true; v.set(0, 0, 0); w.set(0, 0, 0); }
  }

  // trace the impulses through the structure. Returns the joint that lets go, if any
  const lP = V(), lL = V(), jp = V(), dv = V(), dw = V();
  function loads(b, any) {
    const dec = Math.exp(-H / TAU); let worst = null, wr = 1, wp = 0, wd = 0;
    dv.copy(b.v).sub(v0); dw.copy(b.w).sub(w0);
    for (const j of JN) {
      if (!j.ok || j.A.body !== b || j.B.body !== b) continue;
      const was = Math.max(j.L.length() / j.bend, j.P.length() / j.shear) / j.k;
      j.P.multiplyScalar(dec); j.L.multiplyScalar(dec);
      if (!any) continue;
      jp.copy(j.pA).applyQuaternion(j.A.lq).add(j.A.lp).applyQuaternion(b.q);
      lP.set(0, 0, 0); lL.set(0, 0, 0);
      for (const p of b.list) if (p.bit & j.sub) {
        tv.copy(p.lp).applyQuaternion(b.q); tv2.copy(dw).cross(tv).add(dv).multiplyScalar(p.mass);
        lP.add(tv2); lL.add(tv3.copy(tv).sub(jp).cross(tv2));
        tq.copy(b.q).multiply(p.lq); tq2.copy(tq).conjugate(); tv.copy(dw).applyQuaternion(tq2); tv.x *= p.I[0]; tv.y *= p.I[1]; tv.z *= p.I[2]; lL.add(tv.applyQuaternion(tq));
      }
      for (let i = 0; i < nc; i++) { const c = CT[i]; if (!(c.p.bit & j.sub)) continue; tv2.set(c.nx * c.jn + c.tx, c.ny * c.jn + c.ty, c.nz * c.jn + c.tz); lP.sub(tv2); lL.sub(tv3.set(c.x, c.y, c.z).sub(jp).cross(tv2)); }
      j.P.add(lP); j.L.add(lL);
      const bl = j.L.length(), r = Math.max(bl / j.bend, j.P.length() / j.shear) / j.k;
      if (r > 1) {                                // the overloaded joint NEAREST the blow goes first and unloads the ones behind it
        const c = hitC, near = c ? jp.distanceTo(tv3.set(c.x, c.y, c.z)) : 0;
        if (!worst || near < wd) { wd = near; wr = r; worst = j; wp = was; }
      }
      else if (bl > j.yield * j.k && r > was) {    // past yield: the laminate folds a little and never comes back
        const a = Math.min(0.05, 0.15 * (bl / (j.yield * j.k) - 1)); fold(b, j, tv.copy(j.L).multiplyScalar(-1 / bl), a);
        if (j.bent > 0.75) { worst = j; wr = 99; wp = 0.6; wd = -1; }
      }
    }
    return worst ? { j: worst, f: clamp((1 - Math.min(wp, 0.98)) / Math.max(0.02, wr - Math.min(wp, 0.98)), 0, 1), r: wr } : null;
  }
  // plastic hinge: everything outboard of the joint swings about it by angle a
  function fold(b, j, axis, a) {
    if (j.bent === 0) { jointPos(j, tv3); crashFx.chips(tv3.x, tv3.y, tv3.z, b.v.x, b.v.y, b.v.z, 2, 2); sound.crack(0.25); }
    j.bent += a; j.k *= 1 - 0.35 * a;
    tq2.copy(b.q).conjugate(); tv2.copy(axis).applyQuaternion(tq2); tq.setFromAxisAngle(tv2, a);
    tv3.copy(j.pA).applyQuaternion(j.A.lq).add(j.A.lp);
    for (const p of b.list) if (p.bit & j.sub) { p.lp.sub(tv3).applyQuaternion(tq).add(tv3); p.lq.premultiply(tq); bodyPoints(p); }
    b.dirty = true;
  }
  const jointPos = (j, o) => o.copy(j.pA).applyQuaternion(j.A.lq).add(j.A.lp).applyQuaternion(j.A.body.q).add(j.A.body.p);

  const LA = [], LB = [], cv = V(), cw = V(), cc = V();
  function splitBody(b, s) {
    const j = s.j; jointPos(j, tv3); const jx = tv3.x, jy = tv3.y, jz = tv3.z;
    syncPieces(b); LA.length = LB.length = 0; for (const p of b.list) (p.bit & j.sub ? LB : LA).push(p);
    // only the share of the blow that the joint could carry got through: blend from before to after
    cv.copy(v0).lerp(b.v, s.f); cw.copy(w0).lerp(b.w, s.f); cc.copy(b.p);
    const hitB = sideHit(j.sub);                   // the side in contact keeps the full reaction, the far side flies on
    tv.copy(b.v); lP.copy(b.w); const full = tv.clone(), fullW = lP.clone();
    const nb = pool.find(q => !q.live); if (!nb) { j.ok = true; return; }
    const keepE = kinetic(v0, w0, b);
    assemble(b, LA, cc, hitB ? cv : full, hitB ? cw : fullW); assemble(nb, LB, cc, hitB ? full : cv, hitB ? fullW : cw); B.push(nb);
    // book-keeping on energy: the two halves may not carry more than the whole did before the blow
    const e = kin(b) + kin(nb); if (e > keepE && e > 1) { const k = Math.sqrt(keepE / e); b.v.multiplyScalar(k); b.w.multiplyScalar(k); nb.v.multiplyScalar(k); nb.w.multiplyScalar(k); }
    integrate(b, 0); integrate(nb, 0);
    const big = clamp(j.bend / 900, 0.12, 1);
    crashFx.chips(jx, jy, jz, b.v.x, b.v.y, b.v.z, 3 + 9 * big, 2.5 + 3 * big); sound.crack(0.3 + 0.7 * big); if (big > 0.4) shake = Math.min(1.4, shake + 0.25 * big);
    if (j.B.name === 'canopy') { if (s.r > 1.25 || Math.abs(b.v.length()) > 14) burst(j.B); }
    log.push({ t: +simT.toFixed(3), j: j.A.name + '-' + j.B.name, r: +s.r.toFixed(2) });
  }
  const sideHit = sub => { let a = 0, q = 0; for (let i = 0; i < nc; i++) { const c = CT[i], m = c.jn + Math.hypot(c.tx, c.ty, c.tz); if (c.p.bit & sub) q += m; else a += m; } return q > a; };
  const kin = b => { mul(b.I, b.w.x, b.w.y, b.w.z, tv2); return 0.5 * (b.m * b.v.lengthSq() + tv2.dot(b.w)); };
  const kinetic = (v, w, b) => { mul(b.I, w.x, w.y, w.z, tv2); return 0.5 * (b.m * v.lengthSq() + tv2.dot(w)); };
  const log = [];
  function burst(p) {                              // the canopy goes to pieces
    if (p.gone) return; p.gone = true; p.g.visible = false; const b = p.body; b.live = false; const i = B.indexOf(b); if (i >= 0) B.splice(i, 1);
    crashFx.shards(b.p.x, b.p.y, b.p.z, b.v.x, b.v.y, b.v.z, 24); sound.glass();
  }
  function breakCanopy(b) { const j = JN.find(q => q.B.name === 'canopy'); if (j.ok && j.A.body === b) { j.k *= 0.9; } }

  // --- trees: each piece is a capsule against the trunk (and drags through the crown)
  function treeContacts(b, p) {
    rotM(b.q); const s = p.bs, W = (o, i) => o.set(RM[0] * s[i] + RM[1] * s[i + 1] + RM[2] * s[i + 2], RM[3] * s[i] + RM[4] * s[i + 1] + RM[5] * s[i + 2], RM[6] * s[i] + RM[7] * s[i + 1] + RM[8] * s[i + 2]);
    W(e1, 0); W(e2, 3); const rad = p.seg[6];
    for (const t of near) {
      if (t.box || t.down) continue;
      const T = TREE[t.kind], d = segAxis(b.p.x + e1.x, b.p.z + e1.z, b.p.x + e2.x, b.p.z + e2.z, t.x, t.z), y0 = b.p.y + e1.y + (e2.y - e1.y) * segT, y = (y0 - t.y) / t.sy;
      if (y < -0.2 || y > Math.max(T[1], T[3])) continue;
      e3.copy(e1).lerp(e2, segT);
      const vx = b.v.x + b.w.y * e3.z - b.w.z * e3.y, vy = b.v.y + b.w.z * e3.x - b.w.x * e3.z, vz = b.v.z + b.w.x * e3.y - b.w.y * e3.x;
      const cr = crownR(T, y) * t.s;
      if (d < 0.75 * cr) {                         // branches: soak up speed, throw leaves
        const g = (d < coreR(T, y, t.s) ? 5.5 : 2.2) * H * p.mass * (1 - d / cr); pushFixed(b, p, e3.x, e3.y, e3.z, -vx * g, -vy * g, -vz * g);
        p.fxT -= H; const sp = Math.hypot(vx, vy, vz); if (p.fxT < 0 && sp > 3) { p.fxT = 0.05; crashFx.leaves(b.p.x + e3.x, y0, b.p.z + e3.z, vx, vy, vz, 4 + sp * 0.35, t.kind, 0.5); shakeTree(t, vx / sp, vz / sp, 0.25, false); }
      }
      const tr = Math.max(0.12, T[0] * t.s * (1 - 0.35 * Math.min(1, Math.max(0, y) / 6))) + rad;
      const stem = Math.max(T[1], T[3] * 0.76);      // the leader runs on up through the crown
      if (d < tr && y < stem) {
        let nx = b.p.x + e3.x - t.x, nz = b.p.z + e3.z - t.z; const l = Math.hypot(nx, nz);
        if (l > 1e-3) { nx /= l; nz /= l; } else { const q = Math.hypot(vx, vz) || 1; nx = -vx / q; nz = -vz / q; }
        if (nx * vx + nz * vz > 0 && Math.hypot(vx, vz) > 6) { const q = Math.hypot(vx, vz); nx = -vx / q; nz = -vz / q; }   // already past the axis: still in front of us
        add(b, p, e3.x, e3.y, e3.z, nx, 0, nz, Math.min(tr - d, 0.05), 0.35, 0.05, 1e9, t, 'tree');
        if (p.crushMax && nc) { const c = CT[nc - 1]; tv2.set(0, 0, 1).applyQuaternion(tq.copy(b.q).multiply(p.lq)); if (c.vn < -3.5 && -(tv2.x * nx + tv2.z * nz) > 0.45 && (p.crush < p.crushMax || p.name === 'nose' && byName.pod.body === b && byName.pod.crush < byName.pod.crushMax)) { c.crush = true; c.cap = (p.name === 'nose' && p.crush < p.crushMax ? 60000 : 170000) * H; } }
      }
    }
  }
  function boxContacts(b, p, t) {
    for (let i = 0; i < p.n; i++) {
      tv.set(p.bp[i * 3], p.bp[i * 3 + 1], p.bp[i * 3 + 2]).applyQuaternion(b.q); const r = p.pt[i * 4 + 3], x = b.p.x + tv.x, y = b.p.y + tv.y, z = b.p.z + tv.z;
      if (!inBox(t, x, y, z, r)) continue;
      const dx = x - t.x, dz = z - t.z, u = dx * t.c - dz * t.sn, q = dx * t.sn + dz * t.c, a = t.hx + r - Math.abs(u), c = t.hz + r - Math.abs(q), e = t.y + t.top + r - y;
      if (e < a && e < c) add(b, p, tv.x, tv.y, tv.z, 0, 1, 0, e, 0.5, 0.1, 1e9, t, 'land');
      else if (a < c) { const s = Math.sign(u) || 1; add(b, p, tv.x, tv.y, tv.z, s * t.c, 0, -s * t.sn, Math.min(a, 0.3), 0.5, 0.1, 1e9, t, 'land'); }
      else { const s = Math.sign(q) || 1; add(b, p, tv.x, tv.y, tv.z, s * t.sn, 0, s * t.c, Math.min(c, 0.3), 0.5, 0.1, 1e9, t, 'land'); }
    }
  }

  // ---------- effects driven by the contacts -------------------------------------------
  let hitCool = 0, slideV = 0;
  function report(b, c, J) {
    const x = b.p.x + c.x, y = b.p.y + c.y, z = b.p.z + c.z, vn = -c.vn;
    const vx = v0.x + w0.y * c.z - w0.z * c.y, vy = v0.y + w0.z * c.x - w0.x * c.z, vz = v0.z + w0.x * c.y - w0.y * c.x, tan = Math.hypot(vx, vz);
    if (c.t && !c.t.box) {
      const t = c.t, sp = Math.hypot(vx, vz) || 1; t.hp -= J; shakeTree(t, vx / sp, vz / sp, Math.min(1.2, J / 900), false);
      struck = true;
      if (J > 120) { sound.twigs(Math.min(1, J / 1200), 8); crashFx.leaves(x, y, z, vx, vy, vz, Math.min(40, J / 25), t.kind, 0.7); if (hitCool <= 0) { sound.crack(0.6); hitCool = 0.08; } shake = Math.min(1.4, shake + J / 4000); }
      if (t.hp < 0 && !t.down && t.kind !== 'tower') { t.down = true; shakeTree(t, vx / sp, vz / sp, 0.5, true); sound.twigs(1, 14); }
      return;
    }
    if (c.surf === 'water') return;
    const surf = c.t ? 'rock' : curSurf === 'water' ? 'sand' : curSurf, e = clamp(0.5 * vn * J / 26000, 0, 1);     // share of a 26 kJ blow
    if (J > 500 || (vn > 6 && b.m > 200)) struck = true;
    if (vn > 2.2 && J > 60 && hitCool <= 0) {
      nT[0] = c.nx; nT[1] = c.ny; nT[2] = c.nz; const k = Math.max(0.03, Math.sqrt(e));
      crashFx.landHit(x, y, z, vx, vy, vz, k, surf, nT); sound.thud(0.15 + 0.85 * k); if (k > 0.25) sound.crack(k * 0.8);
      shake = Math.min(1.5, shake + 0.9 * k); hitCool = 0.05 + 0.05 * k; maxHit = Math.max(maxHit, k); landHits++;
      if (k > 0.3) crashFx.chips(x, y + 0.2, z, vx, 0, vz, 4 * k, 3);
      if (c.p.glassy || c.p.name === 'canopy') burstQ = c.p;
    }
    if (tan > 1.6 && J > b.m * 0.01) {
      slideV = Math.max(slideV, tan * Math.min(1, b.m / 120)); b.slide += H * tan;
      const step = b.m > 90 ? 0.55 : 1.3;
      if (b.slide > step) { b.slide = 0; crashFx.plough(x, y - 0.05, z, vx, vz, clamp(tan / 25, 0.1, 1) * Math.min(1, 0.35 + b.m / 200), surf); }
    }
  }
  // gouges: one ribbon under the hull, one under each outer wing
  function scars(b) {
    if (curSurf === 'water') return;
    const PL = crashFx.PAL[curSurf], sp = Math.hypot(b.v.x, b.v.z); if (sp < 1.2) return;
    let hull = 0, w1 = null, w2 = null;
    for (let i = 0; i < nc; i++) { const c = CT[i]; if (c.fixed || c.t || c.jn < 1) continue; const n = c.p.name; if (n === 'pod' || n === 'centre' || n === 'nose') hull += c.jn; else if (c.p.d.wing && (n[0] === 'o' || n[0] === 'm')) { if (n.endsWith('P')) { if (!w1 || Math.abs(c.p.d.c[0]) > Math.abs(w1.p.d.c[0])) w1 = c; } else if (!w2 || Math.abs(c.p.d.c[0]) > Math.abs(w2.p.d.c[0])) w2 = c; } }
    const rock = curSurf === 'rock'; ground(b.p.x, b.p.z, nT); if (nT[1] < 0.6) return;      // nothing ploughs a furrow down a cliff
    if (b.mask & byName.centre.bit) {
      tv.copy(byName.centre.lp).applyQuaternion(b.q).add(b.p); const gap = tv.y - ground(tv.x, tv.z, null);
      const kk = hull > 0 || gap < 0.6 ? 1 : gap < 0.9 ? 0.7 : 0.45;      // skipping: the furrow narrows and fades but stays one line
      if (hull > 0 || gap < 1.7) crashFx.track(0, tv.x, tv.z, (0.32 + Math.min(0.28, sp * 0.013)) * kk, PL.scar, (rock ? 0.4 : curSurf === 'snow' ? 0.5 : 0.92) * kk);
    }
    if (sp > 3 && (b.mask & byName.centre.bit)) for (let k = 0; k < 2; k++) { const c = k ? w2 : w1; if (c) crashFx.track(1 + k, b.p.x + c.x, b.p.z + c.z, 0.12, PL.scar, rock ? 0.3 : curSurf === 'snow' ? 0.4 : 0.8); }
  }
  let burstQ = null, wx = 0, wz = 0, wk = 0, wn = 0;               // the cavity behind a fast entry keeps throwing water for a third of a second
  function splash(p, b) {
    struck = true;
    const sp = b.v.length(), k = clamp(sp / 38, 0, 1) * clamp(p.mass / 60, 0.12, 1);
    if (!firstWater) { firstWater = true; tv.copy(p.lp).applyQuaternion(b.q).add(b.p); wx = tv.x; wz = tv.z; wk = clamp(sp / 34, 0.3, 1); wn = 1; const hydro = steep * sstep(18, 32, sp); if (hydro > 0) for (const j of JN) j.k *= 1 - (j.B.name === 'boom' || j.B.name === 'pod' ? 0.8 : 0.62) * hydro;      // the shock runs through the whole airframe at once
      crashFx.waterHit(wx, wz, b.v.x, b.v.z, wk, steep, 1); sound.splash(clamp(sp / 34, 0.35, 1)); shake = Math.min(1.5, shake + 0.7 * clamp(sp / 34, 0.2, 1)); }
    else if (k > 0.05) { tv.copy(p.lp).applyQuaternion(b.q).add(b.p); crashFx.waterHit(tv.x, tv.z, b.v.x, b.v.z, 0.25 + k * 0.4, 0.35 + 0.3 * steep, 0.3); if (hitCool <= 0) { sound.splash(k * 0.6); hitCool = 0.06; } }
  }

  // ---------- run it ----------------------------------------------------------------------
  function begin() {
    clear(); on = true; group.visible = true; freshGround();
    glider.visible = false;
    F.set(0, 0, 1).applyQuaternion(quat); U.set(0, 1, 0).applyQuaternion(quat); R.set(1, 0, 0).applyQuaternion(quat);
    for (const p of P) { p.wq.copy(quat); p.wp.set(p.d.c[0], p.d.c[1], p.d.c[2]).applyQuaternion(quat).add(pos); p.g.visible = true; }
    cw.copy(R).multiplyScalar(pitchRate).addScaledVector(F, rollRate); cw.y += -TUNING.TURN * R.y * Math.min(1.6, lastAirspeed / 22);
    const b = pool[0]; assemble(b, P, pos, vel, cw); B.push(b);
    // begin at first touch, not half inside the hill: back up along the path (at most a tenth of a second)
    for (let i = 0; i < 48; i++) { let d = 0; for (const p of b.list) for (let k = 0; k < p.n; k++) d = Math.max(d, ground(b.p.x + p.bp[k * 3], b.p.z + p.bp[k * 3 + 2], null) + p.pt[k * 4 + 3] - (b.p.y + p.bp[k * 3 + 1])); if (d < 0.06) break; b.p.addScaledVector(vel, -H * 0.5); b.p.y += 0.02; }
    const h = ground(pos.x, pos.z, nT); const sp = vel.length();
    steep = clamp((-vel.y / (sp || 1) - 0.18) / 0.5, 0, 1);
    curSurf = surfaceAt(pos.x, pos.z, h, nT[1]); sunNow = sunK = sunAt(pos.x, pos.y, pos.z); sunT = 0.3;
    energy0 = energy();
    gatherSolids(pos.x, pos.z, 85); near = solids;
    shake = Math.min(1.2, sp / 40); slowMo = sstep(7, 20, sp);
    sound.start(); cam.start();
  }
  function energy() { let e = 0; for (const b of B) e += kin(b) + b.m * G * b.p.y; for (const p of P) if (p.gone) e += p.mass * G * p.wp.y; return e; }
  function clear() {
    if (!on && !falling.length) { crashFx.clear(); return; }
    on = false; simT = realT = acc = 0; nc = 0; B.length = 0; firstWater = false; landHits = 0; maxHit = 0; shake = 0; struck = false; hitCool = 0; slideV = 0; hitTree = null; burstQ = null; wn = 0; log.length = 0; near = solids; brushed = null;
    clearTrees(); crashFx.clear(); group.visible = false; sx0 = 1e9;
    for (const b of pool) { b.live = false; b.list.length = 0; b.asleep = false; b.age = 0; b.wet = 0; b.dirty = false; }
    for (const j of JN) { j.ok = true; j.bent = 0; j.k = 1; j.P.set(0, 0, 0); j.L.set(0, 0, 0); j.pA.fromArray(j.at).sub(tv.fromArray(j.A.d.c)); }
    for (const p of P) { p.gone = false; p.g.visible = false; p.body = null; p.wetT = 0; p.fxT = 0; if (p.crush > 0) { p.crush = 0; crumple(p); } }
    sound.stop(); cam.on = false;
  }
  function crumple(p) {                            // redraw a squashed nose: shorter, bulged and buckled
    const o = p.orig, a = p.m.geometry.attributes.position.array, z0 = rearOf(p) + p.d.c[2], L = lenOf(p), c = p.crush / L;
    for (let i = 0; i < o.length; i += 3) {
      const t = clamp((o[i + 2] - z0) / L, 0, 1), an = Math.atan2(o[i + 1], o[i]);
      const buck = c * 0.34 * t * (Math.sin(an * 5 + t * 9) * 0.5 + Math.sin(t * 34 + Math.sin(an * 3) * 1.6) * 0.5), g = 1 + c * 0.42 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + buck;
      a[i] = o[i] * g; a[i + 1] = o[i + 1] * g - c * 0.10 * t * t; a[i + 2] = o[i + 2] - (o[i + 2] - z0) * c * (t > 0 ? 1 : 0) + buck * 0.12;
    }
    p.m.geometry.attributes.position.needsUpdate = true; if (c > 0) { p.m.geometry.computeVertexNormals(); p.bentN = true; } else if (p.bentN) { p.m.geometry.attributes.normal.array.set(p.n0); p.m.geometry.attributes.normal.needsUpdate = true; p.bentN = false; }
    p.crushDrawn = p.crush;
  }
  for (const p of P) if (p.orig) p.n0 = p.m.geometry.attributes.normal.array.slice();

  // is this spot in the shade of a hill? (dust must not glow in a shadow)
  function sunAt(x, y, z) { const s = world.sunDir; let k = 1; for (let d = 6; d < 900; d *= 1.35) { const c = y + s.y * d - world.height(x + s.x * d, z + s.z * d); if (c < 0) return 0.08; k = Math.min(k, 0.4 + c / (d * 0.08)); } return k; }
  let sunK = 1, sunT = 0, sunNow = 1;
  function step(dt) {                              // called from physicsStep, dt already in slow motion
    crashFx.step(dt); stepTrees(dt); motes.visible = !on;           // the ambient motes are flying-speed dressing, distracting up close
    if (!on) return;
    if ((sunT -= dt) <= 0) { sunT = 0.25; const b = main(); sunK = sunAt(b.p.x, b.p.y + 0.5, b.p.z); } sunNow += (sunK - sunNow) * Math.min(1, dt * 6); crashFx.setSun(sunNow);
    acc += dt; let n = 0;
    while (acc >= H && n++ < 40) {
      acc -= H; simT += H; hitCool -= H; slideV *= 0.985;
      const len = B.length;
      for (let i = 0; i < len && i < B.length; i++) {
        const b = B[i]; if (b.asleep) continue;
        const h = ground(b.p.x, b.p.z, nT); curSurf = surfaceAt(b.p.x, b.p.z, h, nT[1]);
        stepBody(b);
        if (b.dirty) { b.dirty = false; if (b.live) { syncPieces(b); LA.length = 0; LA.push(...b.list); cv.copy(b.v); cw.copy(b.w); cc.copy(b.p); assemble(b, LA, cc, cv, cw); } }
      }
      if (burstQ) { if (burstQ.body && burstQ.body.list.length === 1) burst(burstQ); burstQ = null; }
      if (wn > 0 && wn < 6 && ((simT * 240) | 0) % 14 === 0) { const b = main(), a = 1 - wn / 6; wn++; crashFx.waterHit(wx + b.v.x * 0.05, wz + b.v.z * 0.05, b.v.x, b.v.z, wk * (0.5 + 0.5 * a), steep, 0.75 * a * (0.35 + steep)); }
      if (firstWater && simT > 1.6 && ((simT * 240) | 0) % 170 === 0) { const b = main(); if (b.wet) crashFx.lap(b.p.x, b.p.z); }
      if (firstWater) for (const b of B) if (b.wet > 1 && b.m > 20) { const s = Math.hypot(b.v.x, b.v.z); b.slide += H * s; if (s > 2.5 && b.slide > 0.4) { b.slide = 0; crashFx.wake(b.p.x + b.v.x * 0.05, b.p.z + b.v.z * 0.05, b.v.x, b.v.z, clamp(s / 22, 0.12, 1)); slideV = Math.max(slideV, s * 0.6); } }
    }
    const mb = main(); vel.copy(mb.v);             // the HUD needles follow the wreck to zero
    draw();
  }
  const main = () => byName.centre.body || B[0];
  function draw() {
    const S = crashFx.shade; let k = 0;
    for (const p of P) {
      if (p.gone || !p.body) continue;
      const b = p.body; if (!(b.asleep && b.drawn)) { p.wp.copy(p.lp).applyQuaternion(b.q).add(b.p); p.wq.copy(b.q).multiply(p.lq); p.g.position.copy(p.wp); p.g.quaternion.copy(p.wq); }
      if (p.crush - p.crushDrawn > 0.03) crumple(p);
      // soft footprint
      if (k < crashFx.NS && p.mass > 5.5 && p.name !== 'wheel') {
        const h = ground(p.wp.x, p.wp.z, nT), d = p.d.dim, up = p.wp.y - h;
        if (h > 0 && up < 0.9) {
          tv.set(nT[0], nT[1], nT[2]); const wing = p.d.wing || p.name === 'stab'; tv2.set(wing ? 1 : 0, 0, wing ? 0 : 1); if (p.name === 'tail') tv2.set(0, 1, 0); tv2.applyQuaternion(p.wq); tv2.addScaledVector(tv, -tv2.dot(tv)); const f = tv2.length(); if (f > 1e-3) tv2.multiplyScalar(1 / f); else tv2.set(1, 0, 0);
          tv3.copy(tv2).cross(tv); const L = Math.max(0.3, (wing ? d[0] : p.name === 'tail' ? d[1] : d[2]) * 0.62 * Math.max(0.25, f)), W = wing ? d[2] * 0.95 : 0.42, a = S.instanceMatrix.array, o = k * 16;
          a[o] = tv2.x * L; a[o + 1] = tv2.y * L; a[o + 2] = tv2.z * L; a[o + 3] = 0; a[o + 4] = tv.x; a[o + 5] = tv.y; a[o + 6] = tv.z; a[o + 7] = 0; a[o + 8] = tv3.x * W; a[o + 9] = tv3.y * W; a[o + 10] = tv3.z * W; a[o + 11] = 0;
          a[o + 12] = p.wp.x; a[o + 13] = h + 0.02; a[o + 14] = p.wp.z; a[o + 15] = 0.62 * (1 - sstep(0.1, 0.9, up)); k++;
        }
      }
    }
    for (const b of B) b.drawn = true;
    S.count = k; S.visible = k > 0; if (k) S.instanceMatrix.needsUpdate = true;
  }

  // ---------- time ------------------------------------------------------------------------
  // real-time step in, factor out: a beat of near-freeze, slow motion, then a smooth ramp to full speed
  let slowMo = 1, struck = false;
  function timeScale(dt) {
    if (!struck && simT < 0.28 && slowMo > 0) return 1;             // the clock starts at the first real blow, not at the first brush
    struck = true; realT += dt;
    const s = realT < 0.075 ? 0.04 : realT < 0.5 ? 0.24 : 0.24 + 0.76 * sstep(0.5, 1.65, realT);
    return 1 + (s - 1) * slowMo;
  }

  // ---------- camera ------------------------------------------------------------------------
  let shake = 0;
  const cam = (() => {
    const c = { on: false, low: false, f: V(), az: 0, el: 0.4, d: 14, taz: 0, tel: 0.35, td: 14, dir: 1, last: 0, t: 0, think: 0, side: 0, lift: 0 };
    const p = V(), q = V(), s2 = V();
    // how much of the line focus→camera is blocked. >0 = extra elevation wanted
    let treeB = 0; const ESTD = [0.24, 0.42, 0.68], ELOW = [0.10, 0.20, 0.38, 0.68];
    function blocked(fx, fy, fz, az, el, d) {
      let worst = 0; treeB = 0; const ce = Math.cos(el), dx = Math.sin(az) * ce, dz = Math.cos(az) * ce, dy = Math.sin(el);
      for (let i = 1; i <= 8; i++) { const t = d * i / 8, y = fy + dy * t, g = Math.max(0, world.height(fx + dx * t, fz + dz * t)) + (i === 8 ? 1.3 : 0.35); worst = Math.max(worst, (g - y) / t); }
      if (TREE_STRIKES) for (const t of near) {
        if (t.down) continue;
        const a = clamp(((t.x - fx) * dx + (t.z - fz) * dz) / (ce * ce), 0, d), ox = fx + dx * a - t.x, oz = fz + dz * a - t.z, y = fy + dy * a - t.y, T = TREE[t.kind], r = t.box ? Math.hypot(t.hx, t.hz) : T[4] * t.s + 0.7, top = t.box ? t.top : Math.max(T[1], T[3]) * t.sy + 0.4;
        if (a > 1.5 && ox * ox + oz * oz < r * r && y < top && y > -1) treeB = Math.max(treeB, a > d * 0.75 ? 1.6 : 0.9);
      }
      return Math.max(worst, treeB);
    }
    function choose(fx, fy, fz, first) {
      let best = 1e9, travel = Math.atan2(c.vx, c.vz), sunAz = Math.atan2(world.sunDir.x, world.sunDir.z);
      const D = c.td;
      for (let i = 0; i < 24; i++) for (const el of c.low ? ELOW : ESTD) {
        const az = i / 24 * 6.2832, bl = blocked(fx, fy, fz, az, el, D), da = Math.abs(Math.atan2(Math.sin(az - c.az), Math.cos(az - c.az)));
        const side = Math.abs(Math.sin(az - travel)), sunny = Math.cos(az - sunAz);
        const s = bl * 6 + el * 0.9 + da * (first ? 0.45 : 0.8) + (c.low ? Math.abs(side - 0.5) * 1.1 : (1 - side) * 0.5) - sunny * 0.22;
        if (s < best) { best = s; c.taz = c.az + Math.atan2(Math.sin(az - c.az), Math.cos(az - c.az)); c.tel = el; }
      }
      c.dir = Math.sign(c.taz - c.az) || 1;
    }
    c.start = () => {
      c.on = true; c.last = last; c.t = 0; c.think = 0.9; c.side = 0; c.lift = 0;
      if (cockpit) camPos.copy(pos).addScaledVector(vel, -0.3).add(q.set(0, 3.6, 0));     // a cut to the outside
      c.f.copy(pos); c.vx = vel.x; c.vz = vel.z; if (Math.hypot(c.vx, c.vz) < 1) { c.vx = F.x; c.vz = F.z; }
      p.copy(camPos).sub(c.f); c.d = clamp(p.length(), 5, 30); c.az = Math.atan2(p.x, p.z); c.el = clamp(Math.asin(clamp(p.y / (p.length() || 1), -1, 1)), 0.1, 1.2);
      c.td = 14.5; const run = Math.min(26, Math.hypot(vel.x, vel.z) * 0.8), l = Math.hypot(vel.x, vel.z) || 1, x = pos.x + vel.x / l * run, z = pos.z + vel.z / l * run;
      c.low = steep > 0.55 && l > 0 && vel.length() > 16;
      if (c.low) {                                 // from behind and above a dive tells you nothing: cut to its rear quarter, near the ground, where the wings do not hide the nose
        const wet = world.height(pos.x, pos.z) < 0; c.td = c.d = wet ? 13 : 9.5; c.f.y = Math.max(0, world.height(pos.x, pos.z)) + 1.4;
        c.az = Math.atan2(c.vx, c.vz) + Math.PI + 0.6; choose(c.f.x, c.f.y, c.f.z, true); c.az = c.taz; c.el = c.tel;
      } else choose(x, Math.max(0, world.height(x, z)) + 0.8, z, true);
    };
    c.update = () => {
      const dt = clamp((last - c.last) / 1000, 0, 0.05); c.last = last; c.t += dt;
      const b = main(), ease = r => 1 - Math.exp(-r * dt);
      // aim at the main wreck, leaning toward the rest of it
      q.set(0, 0, 0); let m = 0, far = 0; for (const o of B) { const dd = o.p.distanceTo(b.p); if (dd < 28) { const k = o === b ? o.m * 1.5 : o.m; q.addScaledVector(o.p, k); m += k; } if (dd < 30 && o.m > 5) far = Math.max(far, dd); }
      q.multiplyScalar(1 / (m || 1)); const g = Math.max(0, world.height(q.x, q.z)); q.y = Math.max(q.y, g + 0.3) + 0.3;
      c.f.lerp(q, ease(c.t < 0.35 ? 9 : 6));
      if (!c.low || c.t > 1.1) c.td += (clamp(9 + far * 0.55, 10.5, 22) - c.td) * ease(0.8);
      const calm = b.v.length() < 1.5;
      if (c.low && c.t > 1.5) { c.low = false; c.tel = Math.max(c.tel, b.wet ? 0.52 : 0.32); }        // then rise to take in the wreckage
      c.think -= dt; if (c.think <= 0) { c.think = 0.6; if (blocked(c.f.x, c.f.y, c.f.z, c.taz, c.tel, c.td) > 0.05) choose(c.f.x, c.f.y, c.f.z, false); }
      if (calm && c.t > 1.6) {                     // the slow orbit; it turns back rather than pass behind a hill or a tree
        const st = c.dir * 0.075 * dt; if (blocked(c.f.x, c.f.y, c.f.z, c.taz + c.dir * 0.22, c.tel, c.td) > 0.05) c.dir = -c.dir; else c.taz += st;
      }
      c.az += (c.taz - c.az) * ease(1.7); c.el += (c.tel - c.el) * ease(1.7); c.d += (c.td - c.d) * ease(1.7);
      // whatever the plan says, never inside anything: climb over it at once, come down gently
      const need = blocked(c.f.x, c.f.y, c.f.z, c.az, c.el, c.d), hill = need > treeB; if (need > 0 && c.think > 0.25) c.think = 0.25;
      c.lift += ((need > 0 ? Math.min(hill ? 0.9 : 0.5, c.lift + need * 0.6) : 0) - c.lift) * ease(hill ? 7 : need > 0 ? 2.2 : 0.6);
      const el = Math.min(1.35, c.el + c.lift), ce = Math.cos(el);
      p.set(c.f.x + Math.sin(c.az) * ce * c.d, c.f.y + Math.sin(el) * c.d, c.f.z + Math.cos(c.az) * ce * c.d);
      p.y = Math.max(p.y, Math.max(0, world.height(p.x, p.z)) + 1.2);
      camera.position.copy(p); camera.up.set(0, 1, 0); camera.lookAt(c.f);
      // once the score card is up, slide the wreck clear of it
      c.side += ((panelShown ? 1 : 0) - c.side) * ease(1.4);
      const tv0 = Math.tan(camera.fov * Math.PI / 360);
      if (camera.aspect > 1) camera.rotateY(-Math.atan(tv0 * camera.aspect * 0.40) * c.side); else camera.rotateX(-Math.atan(tv0 * 0.56) * c.side);
      if (shake > 0.002) { const a = shake * (calmMotion ? 0.006 : 0.022), t = c.t * 38; camera.rotateX(a * (Math.sin(t) + 0.6 * Math.sin(t * 2.3 + 1))); camera.rotateY(a * (Math.sin(t * 1.13 + 2) + 0.6 * Math.sin(t * 2.7))); camera.rotateZ(a * 0.7 * Math.sin(t * 0.9 + 4)); shake *= Math.exp(-4.2 * dt); }
      camera.fov += (54 - camera.fov) * ease(1.8); camera.updateProjectionMatrix();
      camPos.copy(camera.position);
    };
    c.rebase = (dx, dz) => { c.f.x -= dx; c.f.z -= dz; };
    return c;
  })();

  // ---------- sound: every layer is made of filtered noise and two sines -----------------------
  const sound = (() => {
    let bus = null, sg = null, sf = null, lastT = {}, wind0 = 0;
    function ready() {
      if (!actx || !masterGain) return false;
      if (!bus) {
        bus = actx.createDynamicsCompressor(); bus.threshold.value = -14; bus.ratio.value = 5; bus.attack.value = 0.002; bus.release.value = 0.18; bus.connect(masterGain);
        const s = actx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; sf = actx.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 500; sf.Q.value = 0.7; sg = actx.createGain(); sg.gain.value = 0; s.connect(sf).connect(sg).connect(bus); s.start();
      }
      return true;
    }
    const gate = (k, s) => { const t = actx.currentTime; if (t - (lastT[k] || -9) < s) return false; lastT[k] = t; return true; };
    function hiss(at, dur, type, f0, f1, q, vol, att) {
      const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(), t = actx.currentTime + at; s.buffer = noiseBuf; f.type = type; f.Q.value = q;
      f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + (att || 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f).connect(g).connect(bus); s.start(t, Math.random() * 1.6, dur + 0.05);
    }
    function boom(f0, f1, dur, vol) { const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.05); }
    return {
      start() { wind0 = vel.length(); ready(); },
      stop() { if (sg) { sg.gain.cancelScheduledValues(0); sg.gain.value = 0; } },
      thud(k) {
        if (!ready() || !gate('thud', 0.045)) return; const soft = curSurf === 'snow' || curSurf === 'sand';
        boom(82 - 22 * k, 34, 0.22 + 0.3 * k, 0.85 * k); hiss(0, 0.10 + 0.28 * k, 'lowpass', soft ? 420 : 900, 90, 0.6, 0.75 * k); if (curSurf === 'rock') hiss(0, 0.12, 'bandpass', 1900, 700, 1.2, 0.4 * k);
        for (let i = 0; i < 3 + 6 * k; i++) hiss(0.18 + Math.random() * (0.5 + k), 0.03 + Math.random() * 0.05, 'bandpass', 700 + Math.random() * 1800, 400, 2.5, 0.07 * k * (1 + Math.random()));   // dirt and bits pattering down
      },
      crack(k) {                                   // glass fibre lets go in a ripple of dry snaps over a hollow body
        if (!ready() || !gate('crack', 0.03)) return; const n = 3 + 8 * k | 0;
        for (let i = 0; i < n; i++) { const at = i === 0 ? 0 : Math.random() * Math.random() * 0.22; hiss(at, 0.012 + Math.random() * 0.035, 'bandpass', 1500 + Math.random() * 3600, 900, 1.6, (i ? 0.30 : 0.55) * k); }
        hiss(0, 0.16, 'bandpass', 520, 210, 3.2, 0.42 * k);
      },
      glass() { if (!ready() || !gate('glass', 0.2)) return; for (let i = 0; i < 12; i++) hiss(Math.random() * 0.35, 0.03 + Math.random() * 0.06, 'bandpass', 3800 + Math.random() * 4200, 3200, 7, 0.16); },
      splash(k) { if (!ready() || !gate('splash', 0.06)) return; boom(64, 30, 0.35, 0.7 * k); hiss(0, 0.09, 'highpass', 900, 700, 0.5, 0.5 * k); hiss(0.01, 0.7 + 0.9 * k, 'lowpass', 3400, 320, 0.4, 0.75 * k, 0.03); hiss(0.45, 1.6 + k, 'bandpass', 2600, 900, 0.5, 0.20 * k, 0.35); },
      twigs(k, n) { if (!ready() || !gate('twigs', 0.05)) return; for (let i = 0; i < n; i++) hiss(Math.random() * 0.22, 0.012 + Math.random() * 0.03, 'bandpass', 900 + Math.random() * 2600, 700, 3, 0.30 * k); hiss(0, 0.35, 'highpass', 2600, 1800, 0.5, 0.16 * k, 0.04); },
      scrapeOnce(v) { if (!ready() || !gate('sc', 0.05)) return; hiss(0, 0.12, 'bandpass', 800, 420, 0.8, v, 0.02); },
      tick() {
        if (!sg) return;
        const t = actx.currentTime, wet = on && main().wet, v = on ? slideV : 0;
        sg.gain.setTargetAtTime(Math.min(0.5, v * (wet ? 0.022 : 0.026)) * (v > 0.6 ? 1 : 0), t, 0.05); sf.frequency.setTargetAtTime((wet ? 700 : curSurf === 'rock' ? 900 : curSurf === 'snow' ? 1500 : 330) + v * 26, t, 0.05);
      },
      windSpeed() { return wind0 * Math.exp(-realT * 1.7); },        // the roar dies with the flight
    };
  })();

  // small puffs for landings and scrapes, same signature the game has always used
  function puff(at, v, k, wet) {
    if (gStrip === null || Math.abs(at.x - puffX) > 200 || Math.abs(at.z - puffZ) > 200) { freshGround(); puffX = at.x; puffZ = at.z; }
    const h = ground(at.x, at.z, nT); if (wet || h < 0.05) { crashFx.waterHit(at.x, at.z, v.x, v.z, 0.5 * k, 0.2); return; }
    crashFx.setSun(sunAt(at.x, h + 0.5, at.z));
    crashFx.landHit(at.x, h + 0.05, at.z, v.x * 0.8, 0, v.z * 0.8, 0.45 * k, surfaceAt(at.x, at.z, h, nT[1]), nT);
  }
  let puffX = 1e9, puffZ = 1e9;

  function rebase(dx, dz) {
    gTag.fill(0x7fffffff); if (gStrip) { gStrip.x -= dx; gStrip.z -= dz; } puffX = 1e9; sx0 = 1e9;
    for (const b of B) { b.p.x -= dx; b.p.z -= dz; b.drawn = false; } for (const p of P) { p.wp.x -= dx; p.wp.z -= dz; p.g.position.x -= dx; p.g.position.z -= dz; }
    if (on) for (const t of solids) { t.x -= dx; t.z -= dz; } else solids.length = 0;
    for (const f of falling) if (!solids.includes(f.t)) { f.t.x -= dx; f.t.z -= dz; }
    crashFx.rebase(dx, dz); cam.rebase(dx, dz);
  }
  // draw every crash material once behind the loading screen, so the first crash never stalls on a shader
  let warm = 0;
  function warmUp() {
    if (warm > 1) return; warm++;
    if (warm === 1) {
      group.visible = true; for (const p of P) { p.g.visible = true; p.g.position.set(0, -4000, 0); p.m.frustumCulled = false; }
      crashFx.emit(0, 0, -4000, 0, 0, 0, 0, 1, 1, [1, 1, 1], 1, 9, 0, 0, 0); crashFx.step(1 / 240); for (let k = 0; k < 3; k++) crashFx.frag(k, 0, 4000, 0, 0, 0, 0, 0.01, 0.01, 0.01, null); crashFx.step(1 / 240); crashFx.shade.count = 1; crashFx.shade.visible = true; crashFx.track(0, pos.x, pos.z, 0.001, [0, 0, 0], 0);
    } else { for (const p of P) { p.g.visible = false; p.m.frustumCulled = true; } group.visible = false; crashFx.clear(); }
  }
  // load factor in flight → wing flex (visual only)
  function flexTick() { if (on) { AIRFRAME.flex.value *= 0.9; return; } const n = clamp(TUNING.LIFT * lastAirspeed * lastAirspeed / 9.8, 0, 4), t = launch && launch.phase !== 'climb' || rolling || landed ? -0.10 : 0.16 * n; AIRFRAME.flex.value += (t - AIRFRAME.flex.value) * 0.10; }

  return { airframe, endRun, step, clear, puff, rebase, warmUp, flexTick, timeScale, cam, sound, ground, energy,
    get on() { return on; },
    state: () => ({ t: simT, real: realT, bodies: B.map(b => ({ n: b.list.map(p => p.name), v: b.v.length(), w: b.w.length(), asleep: b.asleep, wet: b.wet, p: [b.p.x, b.p.y, b.p.z] })), log: log.slice(), E: energy(), E0: energy0, surf: curSurf, crush: [byName.nose.crush, byName.pod.crush], bent: JN.filter(j => j.bent > 0.02).map(j => j.A.name + '-' + j.B.name + ':' + j.bent.toFixed(2)), fx: crashFx.count(), trees: falling.length }),
    // deepest any contact point sits under the drawn ground, and the lowest gap of the most airborne piece
    fit() { let deep = 0, gap = 0; for (const b of B) { syncPieces(b); let g = 1e9; for (const p of b.list) for (let i = 0; i < p.n; i++) { tv.set(p.bp[i * 3], p.bp[i * 3 + 1], p.bp[i * 3 + 2]).applyQuaternion(b.q).add(b.p); const d = tv.y - p.pt[i * 4 + 3] - ground(tv.x, tv.z, null); deep = Math.max(deep, -d); g = Math.min(g, d); } if (!b.wet) gap = Math.max(gap, g); } return { deep, gap }; } };
})();
function clearWreck() { crash.clear(); }
function updateWreck(dt) {}                        // folded into updateBurst: one step for wreck, fragments and dust
function updateBurst(dt) { crash.step(dt); }
function spawnBurst(at, v, k, wet) { crash.puff(at, v, k, wet); }

