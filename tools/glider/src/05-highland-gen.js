// Usage:   import * as THREE from 'three';
//          import { createWorld } from './world.js';
//          const world = createWorld(THREE, { seed: 7 });
//          scene.add(world.group);
//          // every frame: world.update(player.position, dt);
//          // collision:   world.height(x, z)

// highland.js — terrain generator for the GLIDER "highland" world.
// West-Highland / fjord-coast landscape with explicit hydrology: one main
// river down the corridor, a chain of lochs, tributary burns in side glens,
// a ragged sea coast on the -X flank with firths that reach the river,
// ridged mountains on the +X flank. ALL water is where height < 0.
//
// Plain script (no imports/exports): paste inline above createWorld().
//   const gen = createHighlandGen(noise, seed);
//   gen.height(x, z)        terrain height (m), generation space, pure
//   gen.natural(x, z)       same, without the airfield flattening
//   gen.riverCenter(z)      x of the flyable corridor centre
//   gen.info(x, z, out)     per-point classification for colour / props
//   gen.SPACING, gen.airfield(k)   grass airfields, one per SPACING of z
//
// Design: every water body is an explicit signed-distance shape ("sd" < 0
// inside the water). Land = hLand * PRODUCT(bankFactor_i) + beachRamp, where
// hLand > 0 everywhere, so there is never accidental noise-puddle water.
function createHighlandGen(noise, seed, sites = null) {
  seed = (seed | 0);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const sstep = (e0, e1, v) => { let t = (v - e0) / (e1 - e0); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
  const SMIX = Math.imul(seed ^ 0x5bd1e995, 0x27d4eb2d) | 0;
  function hash(i, salt) {                       // deterministic [0,1)
    let h = Math.imul(i | 0, 0x9e3779b1) ^ Math.imul((salt | 0) + SMIX, 0x85ebca6b);
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }

  const SPACING = 2600;        // airfield spacing along z
  const LEN = 380, WID = 46;   // runway
  const PAD_A = LEN / 2 + 30, PAD_B = WID / 2 + 24, BLEND = 70;
  const LP = 3700;             // loch interval
  const TL = 1100;             // tributary interval
  const NODE = 8;              // lattice spacing of the per-z (1D) functions

  // ---------------------------------------------------------------- lochs
  const lochCache = new Map();
  function loch(i) {
    let L = lochCache.get(i);
    if (L) return L;
    const half = 450 + 800 * Math.pow(hash(i, 13), 1.3);
    L = {
      i, exists: hash(i, 11) < 0.86,
      zc: (i + 0.4 + 0.2 * hash(i, 12)) * LP,
      half,
      W: Math.min(70 + 170 * hash(i, 14), half * 0.4),
      a: 0.8 + 0.9 * hash(i, 15),
      asym: (hash(i, 16) - 0.5) * 1.1,
      nd: hash(i, 17) < 0.62 ? 0.5 + 0.42 * hash(i, 18) : 0,     // a narrows
      t0: (hash(i, 19) - 0.5) * 0.9,
      nd2: hash(i, 20) < 0.3 ? 0.4 + 0.4 * hash(i, 21) : 0,      // sometimes a second
      t1: (hash(i, 22) - 0.5) * 1.3,
    };
    if (lochCache.size > 400) lochCache.clear();
    lochCache.set(i, L);
    return L;
  }
  function lochHalfWidth(z) {
    const L = loch(Math.floor(z / LP));
    if (!L.exists) return 0;
    const t = (z - L.zc) / L.half;
    if (t <= -1 || t >= 1) return 0;
    const b = 1 - t * t;
    let w = L.W * Math.pow(b, L.a) * (1 + L.asym * t);
    if (L.nd) { const q = (t - L.t0) / 0.14; w *= 1 - L.nd * Math.exp(-q * q); }
    if (L.nd2) { const q = (t - L.t1) / 0.10; w *= 1 - L.nd2 * Math.exp(-q * q); }
    return w * (1 + 0.28 * noise(91.3, z * 0.0045));
  }

  // ------------------------------------------- strath hints for airfields
  // a wide flat valley floor ("strath") opens on one side near every
  // airfield slot so the site search always has somewhere good to land on
  function strathAt(z) {                         // signed: + = +X side, - = -X side
    const k = Math.round(z / SPACING);
    const zk = k * SPACING + (hash(k, 31) - 0.5) * 500;
    const q = (z - zk) / 1150;
    if (q <= -1 || q >= 1) return 0;
    const b = 1 - q * q * q * q;                  // broad flat top: the strath is ~1.5 km long
    return (hash(k, 32) < 0.5 ? -1 : 1) * b * b;
  }

  // ----------------------------------------------- 1D functions of z only
  const NV = 16;
  const I_CX = 0, I_RX = 1, I_SL = 2, I_CURV = 3, I_HW = 4, I_LW = 5, I_DEP = 6, I_BRAID = 7,
        I_GORGE = 8, I_SLOW = 9, I_VR = 10, I_VL = 11, I_COAST = 12, I_SR = 13, I_SL2 = 14, I_STRATH = 15;
  const corridor = (z) => 70 * noise(31.7, z * 0.0005) + 200 * noise(77.1, z * 0.00018);
  const T1 = new Float64Array(NV);
  function calc1D(z, o) {
    const cx = corridor(z);
    const lw = lochHalfWidth(z);
    const lochness = sstep(4, 40, lw);
    const st = strathAt(z), sta = Math.abs(st);
    const gorge = sstep(0.38, 0.62, noise(55.5, z * 0.00075)) * (1 - lochness) * (1 - sstep(0.05, 0.5, sta));
    const nbz = noise(13.3, z * 0.00095);
    const braid = sstep(0.30, 0.55, nbz) * (1 - gorge) * (1 - lochness);
    const slow = sstep(0.25, 0.60, -nbz) * (1 - lochness) * (1 - gorge);
    const mAmp = (0.7 + 0.6 * slow + 0.1 * braid) * (1 - 0.6 * gorge) * (1 - 0.85 * lochness);
    const m = 85 * noise(7.7, z * 0.0022) + 20 * noise(19.4, z * 0.007);
    o[I_CX] = cx;
    o[I_RX] = cx + mAmp * m;
    o[I_LW] = lw;
    o[I_HW] = (8 + 7 * (0.5 + 0.5 * noise(3.9, z * 0.0031))) * (1 - 0.35 * gorge) + 9 * slow + 30 * braid + lw;
    o[I_DEP] = 2.4 + 1.2 * slow - 1.0 * braid + 1.0 * gorge + Math.min(12, lw * 0.085);
    o[I_BRAID] = braid; o[I_GORGE] = gorge; o[I_SLOW] = slow;
    o[I_VR] = (120 + 120 * (0.5 + 0.5 * noise(23.1, z * 0.0012))) * (1 - 0.3 * gorge) + (240 + 0.5 * lw) * Math.max(0, st);
    o[I_VL] = (120 + 110 * (0.5 + 0.5 * noise(67.4, z * 0.0011))) * (1 - 0.3 * gorge) + (240 + 0.5 * lw) * Math.max(0, -st);
    o[I_COAST] = cx - (760 + 170 * noise(41.9, z * 0.00085) + 22 * noise(83.2, z * 0.0031) + Math.max(0, -st) * (240 + lw));
    o[I_SR] = 262 + 40 * noise(101.3, z * 0.0006);
    o[I_SL2] = 95 + 50 * noise(113.9, z * 0.0007);
    o[I_STRATH] = st;
  }
  const NCACHE = 4096;
  const nodeIdx = new Int32Array(NCACHE).fill(0x7fffffff);
  const nodeVal = new Float64Array(NCACHE * NV);
  const TA = new Float64Array(NV), TB = new Float64Array(NV);
  function node(idx) {                            // -> offset into nodeVal
    const slot = idx & (NCACHE - 1), off = slot * NV;
    if (nodeIdx[slot] === idx) return off;
    const z = idx * NODE;
    calc1D(z - NODE, TA); calc1D(z + NODE, TB); calc1D(z, T1);
    for (let i = 0; i < NV; i++) nodeVal[off + i] = T1[i];
    const d1 = (TB[I_RX] - TA[I_RX]) / (2 * NODE);
    const d2 = (TB[I_RX] - 2 * T1[I_RX] + TA[I_RX]) / (NODE * NODE);
    nodeVal[off + I_SL] = 1 / Math.sqrt(1 + d1 * d1);
    nodeVal[off + I_CURV] = clamp(d2 * 110, -1, 1);
    nodeIdx[slot] = idx;
    return off;
  }
  // interpolated rows (Catmull-Rom between lattice nodes), memoised by exact z
  const RSLOTS = 8;
  const rowZ = new Float64Array(RSLOTS).fill(NaN);
  const rows = []; for (let i = 0; i < RSLOTS; i++) rows.push(new Float64Array(NV));
  function row(z) {
    const s = Math.floor(z * 0.37) & (RSLOTS - 1);
    const r = rows[s];
    if (rowZ[s] === z) return r;
    const f = z / NODE, i1 = Math.floor(f), t = f - i1;
    const o0 = node(i1 - 1), o1 = node(i1), o2 = node(i1 + 1), o3 = node(i1 + 2);
    const t2 = t * t, t3 = t2 * t;
    const w0 = -0.5 * t3 + t2 - 0.5 * t, w1 = 1.5 * t3 - 2.5 * t2 + 1, w2 = -1.5 * t3 + 2 * t2 + 0.5 * t, w3 = 0.5 * t3 - 0.5 * t2;
    for (let i = 0; i < NV; i++)
      r[i] = w0 * nodeVal[o0 + i] + w1 * nodeVal[o1 + i] + w2 * nodeVal[o2 + i] + w3 * nodeVal[o3 + i];
    if (r[I_HW] < 4) r[I_HW] = 4;                 // cubic overshoot guards
    if (r[I_LW] < 0) r[I_LW] = 0;
    rowZ[s] = z;
    return r;
  }
  function riverCenter(z) { return row(z)[I_CX]; }

  // ------------------------------------------------------- tributaries
  // one per TL interval, alternating sides. +X side: a burn in a side glen
  // cut into the mountains. -X side: a short burn, or (≈30%) a firth — an
  // estuary that runs right through the coastal strip to the sea.
  const tribCache = new Map();
  function trib(i) {
    let T = tribCache.get(i);
    if (T) return T;
    const side = ((i & 1) ? 1 : -1) * (hash(i, 41) < 0.18 ? -1 : 1);
    const firth = side < 0 && hash(i, 42) < 0.46;
    const s = (hash(i, 43) - 0.5) * (firth ? 0.6 : 0.7);
    T = {
      i, side, firth, s,
      z0: (i + 0.2 + 0.6 * hash(i, 44)) * TL,
      U0: firth ? 1e9 : (side > 0 ? 230 + 520 * hash(i, 45) : 130 + 220 * hash(i, 45)),   // length that holds water
      w: 4.6 + 3.4 * hash(i, 46),                 // half-width (9–16 m channel)
      gw: 60 + 60 * hash(i, 47),                  // glen half-width
      a1: 11 + 11 * hash(i, 48), f1: 6.2832 / (150 + 100 * hash(i, 49)), p1: 6.2832 * hash(i, 50),
      a2: 40 + 70 * hash(i, 51), f2: 6.2832 / (600 + 500 * hash(i, 52)), p2: 6.2832 * hash(i, 53),
      Wf: 50 + 80 * hash(i, 54),                  // firth mouth half-width
      pw: 6.2832 * hash(i, 55), gl: 350 + 500 * hash(i, 56),   // width wobble phase, glen length past the water
      reach: 0,
    };
    T.reach = firth ? 1e9 : (side > 0 ? T.U0 + T.gl + 50 : 700);
    T.zoff = -(T.a1 * Math.sin(T.p1) * 0.3 + T.a2 * Math.sin(T.p2));   // so zc(0) = z0
    // keep the strath beside each airfield slot clear: no burn or firth crosses it
    const k = Math.round(T.z0 / SPACING), zk = k * SPACING + (hash(k, 31) - 0.5) * 500;
    T.dead = (hash(k, 32) < 0.5 ? -1 : 1) === side && Math.abs(T.z0 - zk) < 620;
    if (tribCache.size > 600) tribCache.clear();
    tribCache.set(i, T);
    return T;
  }

  // ---------------------------------------------------- the core evaluator
  // scratch outputs of ev()
  let E_sdr = 0, E_sdt = 0, E_sds = 0, E_M = 0, E_r1 = 0, E_wall = 0, E_cliff = 0, E_bar = 0, E_isle = 0,
      E_tfirth = 0, E_lochness = 0, E_side = 1, E_nb = 0, E_wn = 0, E_bump = 0, E_glen = 0, E_slow = 0, E_gorge = 0, E_pb = 0;

  function ev(x, z) {
    const r = row(z);
    const nb = noise(x * 0.0011 + 3.1, z * 0.0011);
    const wn = noise(x * 0.0043 - 8.2, z * 0.0043 + 1.7);
    const n3 = noise(x * 0.03, z * 0.03);
    const n8 = noise(x * 0.085, z * 0.085);
    const bump = noise(x * 0.014 + 20.3, z * 0.0065 - 5.5);
    const xw = x + 30 * wn + 4 * n3;

    // ---- main river / loch
    const rx = r[I_RX], lw = r[I_LW], gorge = r[I_GORGE], braid = r[I_BRAID], slow = r[I_SLOW];
    const dxr = xw - rx, side = dxr >= 0 ? 1 : -1;
    const lochness = sstep(4, 40, lw);
    let hwE = r[I_HW];
    let ad = (dxr >= 0 ? dxr : -dxr) * r[I_SL];
    if (lw > 0 && ad < hwE + 140) {                // bays and points (a shoreline effect only)
      hwE += lw * (0.30 * bump + 0.12 * n3) * (1 - sstep(20, 140, ad - hwE));
      if (hwE < 3.5) hwE = 3.5;
    }
    // distance to the channel: exact-ish (slope-corrected) near the water; far away it hands
    // over to the distance from the smooth corridor centre, so valley sides and glens do not
    // copy every meander
    if (ad > hwE + 40) {
      let df = xw - r[I_CX]; if (df < 0) df = -df; if (df < hwE + 40) df = hwE + 40;
      ad += (df - ad) * sstep(hwE + 40, hwE + 240, ad);
    }
    const sdr = ad - hwE;
    const pb = clamp(r[I_CURV] * side, 0, 1) * (1 - lochness) * (1 - gorge);   // inside of a bend

    // ---- sea
    let sds = 999, cliff = 0;
    const ds0 = xw - r[I_COAST];
    if (ds0 < 520) {
      // big bays and headlands + a finer octave of coves and points; headlands carry the cliffs
      const nc = noise(x * 0.00095 + 60.1, z * 0.00095 - 13.3);
      const nc2 = noise(x * 0.0032 - 71.7, z * 0.0032 + 44.4);
      sds = ds0 + 200 * nc + 46 * nc2 + 8 * bump;
      cliff = sstep(-0.15, 0.4, 0.6 * nc + 0.55 * nc2);
    }

    // ---- tributaries
    let sdt = 999, glen = 0, gully = 0, tfirth = 0, tU = 0, tD = 1, tW = 0, tF = 0;
    const it = Math.floor(z / TL);
    for (let q = -1; q <= 1; q++) {
      const T = trib(it + q);
      if (T.dead) continue;
      const u = side === T.side ? sdr : -(ad + hwE);
      if (u < -70 || u > T.reach) continue;
      const lin = z - T.z0 - T.zoff - T.s * u;
      if (lin > 470 || lin < -470) continue;
      const env = 0.3 + 0.7 * sstep(0, 120, u);
      const ph1 = u * T.f1 + T.p1, ph2 = u * T.f2 + T.p2;
      const dzr = lin - T.a1 * env * Math.sin(ph1) - T.a2 * Math.sin(ph2);
      const dd = T.s + T.a1 * env * T.f1 * Math.cos(ph1) + T.a2 * T.f2 * Math.cos(ph2);
      const dz = (dzr >= 0 ? dzr : -dzr) / Math.sqrt(1 + dd * dd);
      let w, sd;
      if (T.firth) {
        const D = Math.max(200, r[I_CX] - r[I_COAST] - r[I_HW]);          // shore-to-coast distance (smooth in z)
        w = T.w + 6 + 5 * sstep(0, 200, u) + T.Wf * sstep(0.08 * D, 0.75 * D, u) * (1 + 0.35 * Math.sin(u * 0.011 + T.pw));
        if (u < 0) w += u * 0.6;
        else if (u > D + 80) w -= (u - D - 80) * 0.7;               // the firth ends in the open sea
        sd = dz - w;
        if (sd < sdt) { sdt = sd; tfirth = sstep(0.15 * D, 0.45 * D, u); tU = u; tD = D; tW = w; tF = 1; }
      } else {
        w = T.w * (1 + 0.9 * Math.exp(-Math.max(0, u) / 45));
        let head = (T.U0 - u) * 0.12; if (head < 0) head *= 5; if (head < w) w = head;
        if (u < 0) w += u * 0.6;
        sd = dz - w;
        if (sd < sdt) { sdt = sd; tfirth = 0; tW = w; tF = 0; }
        if (T.side > 0) {                        // the glen keeps climbing after the water stops
          const gq = dz / T.gw;
          if (gq < 2.6) {
            const g = Math.exp(-gq * gq) * sstep(-40, 60, u) * (1 - 0.45 * sstep(T.U0 * 0.5, T.U0 + 60, u)) * (1 - sstep(T.U0 + 60, T.U0 + T.gl, u));
            if (g > glen) glen = g;
            const gy = Math.exp(-(dz * dz) / 60) * sstep(T.U0 - 40, T.U0 + 40, u) * (1 - sstep(T.U0 + 200, T.U0 + T.gl, u));
            if (gy > gully) gully = gy;
          }
        }
      }
    }

    // ---- land surface (always > 0)
    const acx = xw - r[I_CX];
    const V = side > 0 ? r[I_VR] : r[I_VL];
    let M = sstep(V, V + 280, sdr) * sstep(120, 320, acx >= 0 ? acx : -acx);
    const pbump = bump > 0 ? bump * bump : 0;
    let wall = 0;
    let hl = 3.2 + 3.0 * (0.5 + 0.5 * nb) + 11 * pbump * (1 - 0.6 * M);
    if (gorge > 0) { wall = gorge * sstep(5, 40, sdr); hl += 24 * wall * (0.8 + 0.2 * wn) * (1 - 0.45 * sstep(90, 300, sdr)); wall *= 1 - sstep(45, 110, sdr); }
    let r1 = 0;
    if (M > 0) {
      M *= 1 - 0.93 * glen;
      const mx = x + 26 * wn, mz = z + 70 * nb;
      let a = noise(mx * 0.0012 + 5.1, mz * 0.0012 - 3.7); r1 = 1 - (a >= 0 ? a : -a);
      const a2 = noise(mx * 0.0037 - 11.4, mz * 0.0037 + 9.9); const r2 = 1 - (a2 >= 0 ? a2 : -a2);
      const S = side > 0 ? r[I_SR] : r[I_SL2];
      // r1: massif ridge network (aretes on the crest, bowl-shaped corrie floors between);
      // a2 undulates the crest into tops and cols, r2 adds spurs and buttresses
      // profile across a ridge: flat bowl floor -> steep headwall -> shoulder -> sharp crest
      const prof = 0.58 * sstep(0.10, 0.90, r1) + 0.42 * r1 * r1 * r1;
      let mh = 20 + S * (0.71 + 0.29 * nb) * prof * (0.62 + 0.26 * a2 + 0.17 * r2 * r2);
      if (mh > 190) mh = 190 + 48 * (1 - Math.exp((190 - mh) / 48));      // soft summit ceiling ~238 m
      hl += M * mh;
    }
    hl += (1.6 + 1.5 * M) * n3 + (0.8 + 0.4 * M) * n8 - 3.2 * gully;
    if (sds < 250) {                              // raised-beach bench near the coast
      const tb = (1 - sstep(60, 250, sds)) * (0.55 + 0.45 * wn);
      if (tb > 0) { const d = hl - 9; hl -= tb * 4.8 * d / Math.sqrt(d * d + 23); }
    }
    if (hl < 3) hl = 1.5 + 1.5 * Math.exp((hl - 3) / 1.5);

    // ---- combine: water where any sd < 0, else banked land
    let h, bar = 0, isle = 0;
    if (sdr < 0 || sdt < 0 || sds < 0) {
      h = 1e9;
      if (sdr < 0) {
        const dpt = -sdr;
        let bed = -r[I_DEP] * sstep(0, (4 + 0.22 * lw + 0.25 * hwE) * (1 + 1.6 * pb), dpt);
        if (braid > 0.02 && dpt > 3) {            // gravel bars; both bank channels stay open
          const nbar = noise(x * 0.034 + 7.7, z * 0.0085 + 3.3);
          bar = braid * sstep(0.02, 0.4, nbar + 0.25 * n3) * sstep(3.5, 7.5, dpt);
          bed += bar * (0.75 + 0.3 * n8 - bed);
        }
        if (lw > 40 && dpt > 20) {                // wooded loch islands
          const iv = 0.6 * bump + 0.6 * wn, ik = sstep(22, 55, dpt) * sstep(40, 65, lw);
          bed += sstep(0.22, 0.48, iv) * ik * (-1.4 - bed);              // shoal the island stands on
          isle = sstep(0.44, 0.70, iv) * ik;
          if (isle > 0) bed += isle * (3.5 + 5 * isle + 2 * n3 + n8 - bed);
        }
        h = bed;
      }
      if (sdt < 0) {
        const dpt = -sdt;
        let bed;
        if (tF) {                                 // firth: deepening seaward, tidal flats
          bed = -(1.6 + 5 * sstep(0.3 * tD, tD, tU)) * sstep(0, 5 + 0.3 * tW, dpt);
          if (dpt > 4) {
            const nbar = noise(x * 0.021 - 17.7, z * 0.021 + 31.3);
            const fl = sstep(0.12, 0.5, nbar + 0.2 * n3) * sstep(4, 14, dpt) * sstep(20, 34, tW);
            if (fl > bar) bar = fl;
            bed += fl * (0.55 + 0.25 * n8 - bed);
          }
        } else bed = -1.7 * sstep(0, 3.5, dpt);
        if (bed < h) h = bed;
      }
      if (sds < 0) {
        const dpt = -sds;
        let bed = -(3.2 * sstep(0, 105 - 60 * cliff, dpt) + (19 + 3 * nb) * sstep(80, 380, dpt));
        if (dpt > 8) {
          const sk = sstep(0.70, 1.02, n3 + 0.45 * bump) * sstep(8, 40, dpt) * (1 - sstep(75, 125, dpt));   // skerries on the shelf
          if (sk > 0) { bed += sk * (2.0 + n8 - bed); isle = Math.max(isle, sk); }
          if (dpt > 30) {
            const ni = noise(x * 0.0031 - 44.7, z * 0.0031 + 27.2);
            const p = 0.8 * ni + 0.2 * bump + 0.55 * nb - 0.22 - 0.8 * (1 - sstep(30, 170, dpt));
            if (p > 0.14) {
              bed *= 1 - sstep(0.14, 0.34, p);
              if (p > 0.34) {
                const e = p - 0.34, li = sstep(0, 0.12, e);
                bed += 40 * (1 - Math.exp(-e * 3)) * (0.8 + 0.2 * wn) + li * (1.4 * n3 + 0.7 * n8);
                isle = 1;
              }
            }
          }
        }
        if (bed < h) h = bed;
      }
      // bars and islands (h > 0 inside a water body) sink away toward any other body's edge
      if (h > 0) {
        if (sdr >= 0 && sdr < 30) h *= sstep(0, 30, sdr);
        if (sdt >= 0 && sdt < 30) h *= sstep(0, 30, sdt);
        if (sds >= 0 && sds < 30) h *= sstep(0, 30, sds);
      }
    } else {
      // main-river bank: flood plain, point bars on the inside of bends, tight in gorges
      let Br = (32 + 38 * slow + 34 * lochness) * (1 - 0.74 * gorge);
      const Bmin = 0.7 * hl;                       // bank width scales with the height it climbs: keeps 1 m steps < 6 m
      if (Br < Bmin) Br = Bmin;
      const Lr = sstep(pb * 22, Br + pb * 22, sdr);
      let ramp = sdr * (0.30 - 0.25 * pb - 0.16 * lochness * (0.5 - 0.5 * bump));
      let L = Lr;
      const tWide = tF * sstep(16, 30, tW);         // a wide firth has broad, gently shelving shores
      let Bt = 26 + tWide * (8 + 0.4 * tW); if (Bt < Bmin) Bt = Bmin < 150 ? Bmin : 150;
      if (sdt < Bt) {
        L *= sstep(0, Bt, sdt);
        const rt = sdt * (0.30 - 0.23 * tWide); if (rt < ramp) ramp = rt;
      }
      let Bs = 135 - 122 * cliff; if (Bs < 2.6 * Bmin) Bs = 2.6 * Bmin;
      if (sds < Bs) {
        L *= sstep(0, Bs, sds);
        const rs = sds * (0.035 + 0.5 * cliff * cliff); if (rs < ramp) ramp = rs;
      }
      if (ramp > 2.2) ramp = 2.2;
      h = hl * L + ramp;
    }

    E_sdr = sdr; E_sdt = sdt; E_sds = sds; E_M = M; E_r1 = r1; E_wall = wall; E_cliff = cliff; E_bar = bar;
    E_isle = isle; E_tfirth = tfirth; E_lochness = lochness; E_side = side; E_nb = nb; E_wn = wn; E_bump = bump;
    E_glen = glen; E_slow = slow; E_gorge = gorge; E_pb = pb;
    return h;
  }

  // ------------------------------------------------------------ airfields
  // Site search. The natural terrain around the slot is sampled ONCE onto a coarse grid
  // (sheared to follow the corridor), every candidate is then judged by table look-ups,
  // and the winner is verified against the exact function before it is accepted.
  const afCache = new Map();
  const GS = 30, GROWS = 75, GCOLS = 63, GZH = (GROWS - 1) / 2 * GS, GUH = (GCOLS - 1) / 2 * GS;
  const gH = new Float32Array(GROWS * GCOLS), gS = new Float32Array(GROWS * GCOLS), gC = new Float64Array(GROWS);
  let gZ0 = 0;
  function gIdx(x, z) {                            // nearest grid node, -1 outside
    const j = Math.round((z - gZ0) / GS);
    if (j < 0 || j >= GROWS) return -1;
    const i = Math.round((x - gC[j] + GUH) / GS);
    return (i < 0 || i >= GCOLS) ? -1 : j * GCOLS + i;
  }
  let scenicW = 0.06;
  function trySite(cx, cz, hd, mode) {             // mode 0 strict, 1 relaxed, 2 dry footprint only
    const strict = mode === 0;
    const sh = Math.sin(hd), ch = Math.cos(hd);
    const A = PAD_A + BLEND + 14, B = PAD_B + BLEND + 14;
    let q;
    for (let a = -2; a <= 2; a++)                  // coarse reject
      for (let b = -1; b <= 1; b++) {
        q = gIdx(cx + sh * a * A * 0.5 + ch * b * B, cz + ch * a * A * 0.5 - sh * b * B);
        if (q < 0 || gH[q] < 1.2 || (b === 0 && gH[q] > 40) || gS[q] < 23) return null;
      }
    let sum = 0, n = 0, lo = 1e9, hi = -1e9, minShore = 1e9;
    for (let a = -A; a <= A + 0.01; a += 26)       // grid nodes under the footprint: dry, > 23 m from water
      for (let b = -B; b <= B + 0.01; b += 26) {
        q = gIdx(cx + sh * a + ch * b, cz + ch * a - sh * b);
        if (q < 0) return null;
        const hh = gH[q], shore = gS[q];
        if (hh < 0.8 || shore < 23) return null;
        if (shore < minShore) minShore = shore;
        if (Math.abs(a) <= PAD_A && Math.abs(b) <= PAD_B) { sum += hh; n++; if (hh < lo) lo = hh; if (hh > hi) hi = hh; }
      }
    const h = clamp(sum / n + 1.0, 5.5, 29);
    if (mode < 2 && (hi - h > (strict ? 13 : 22) || h - lo > (strict ? 9 : 14))) return null;
    const slope = strict ? 1 / 8 : 1 / 7.15;       // margin over the required 1:7 (the exact check follows)
    if (mode < 2) for (let e = -1; e <= 1; e += 2)
      for (let s = 20; s <= 500; s += 20) {
        const a = e * (LEN / 2 + s), lim = h + s * slope - (strict ? 1.5 : 0.8);
        for (let b = -28; b <= 28; b += 28) {
          q = gIdx(cx + sh * a + ch * b, cz + ch * a - sh * b);
          if (q < 0 || gH[q] > lim) return null;
        }
      }
    return { x: cx, z: cz, heading: hd, h, relaxed: mode,
             cost: (hi - lo) + Math.abs(minShore - 60) * scenicW + Math.abs(hd) * 6 };
  }
  function verifySite(c) {                         // exact check of everything the brief demands
    const sh = Math.sin(c.heading), ch = Math.cos(c.heading);
    const A = PAD_A + BLEND + 4, B = PAD_B + BLEND + 4;
    for (let a = -A; a <= A + 0.01; a += 15)
      for (let b = -B; b <= B + 0.01; b += 15)
        if (ev(c.x + sh * a + ch * b, c.z + ch * a - sh * b) < 0.5 || E_sdr < 7 || E_sdt < 7 || E_sds < 7) return false;
    // climb-out / approach surfaces (1:7 from each runway end, 500 m) against the terrain as it
    // will be once the pad is flattened in: h + (natural - h) * (1 - padWeight)
    if (c.relaxed < 2) for (let e = -1; e <= 1; e += 2)
      for (let s = 10; s <= 500; s += 10) {
        const a = e * (LEN / 2 + s), lim = c.h + s / 7 - 0.5;
        for (let b = -24; b <= 24; b += 12) {
          let hh = ev(c.x + sh * a + ch * b, c.z + ch * a - sh * b);
          const d = s - 30;                        // distance beyond the level pad (|b| < PAD_B here)
          if (d < BLEND) { if (d <= 0) continue; const t = d / BLEND; hh = c.h + (hh - c.h) * (t * t * (3 - 2 * t)); }
          if (hh > lim) return false;
        }
      }
    if (c.k0 && c.relaxed < 2) {                                    // launch site: nothing over ~110 m straight ahead for 1500 m
      for (let s = 0; s <= 1500; s += 25)
        for (let b = -75; b <= 75; b += 25)
          if (ev(c.x + sh * s + ch * b, c.z + ch * s - sh * b) > 108) return false;
    }
    return true;
  }
  function airfield(k) {
    k = Math.round(k);
    let af = afCache.get(k);
    if (af) return af;
    const zk = k * SPACING + (hash(k, 31) - 0.5) * 500;
    const pref = hash(k, 32) < 0.5 ? -1 : 1;
    gZ0 = zk - GZH;
    for (let j = 0, o = 0; j < GROWS; j++) {
      const z = gZ0 + j * GS, c = gC[j] = corridor(z);
      for (let i = 0; i < GCOLS; i++, o++) { gH[o] = ev(c - GUH + i * GS, z); gS[o] = Math.min(E_sdr, E_sdt, E_sds); }
    }
    scenicW = k === 0 ? 0.25 : 0.06;                // the launch site should sit close to the water
    const cands = [];
    // pass 0: strict limits, 3 headings; pass 1: strict, the 2 extra headings; pass 2: relaxed
    // limits; pass 3 (never needed in testing): any dry footprint, approach surfaces not assured
    for (let pass = 0; pass < 4 && !cands.length; pass++)
      for (let dz = -420; dz <= 420; dz += 70) {
        const cz = zk + dz;
        const base = clamp(Math.atan((corridor(cz + 150) - corridor(cz - 150)) / 300), -0.3, 0.3);
        for (let sd = 0; sd < 2; sd++) {
          const side = sd ? -pref : pref;
          for (let lat = 150; lat <= 670; lat += 40)
            for (let hv = pass ? -2 : -1; hv <= (pass ? 2 : 1); hv++) {
              if (pass === 1 && hv >= -1 && hv <= 1) continue;
              const s = trySite(corridor(cz) + side * lat, cz, clamp(base + hv * 0.14, -0.35, 0.35), pass < 2 ? 0 : pass - 1);
              if (s) { s.cost += Math.abs(dz) * 0.004 + sd * 2.5; cands.push(s); }
            }
        }
      }
    cands.sort((a, b) => a.cost - b.cost);
    let best = null;
    for (let i = 0; i < cands.length && i < 40 && !best; i++) { cands[i].k0 = k === 0; if (verifySite(cands[i])) best = cands[i]; }
    if (!best && cands.length) { best = cands[0]; best.relaxed = 3; }
    if (!best) {
      // last resort (never hit in testing): driest low spot on the preferred side
      let bc = 1e9;
      for (let dz = -420; dz <= 420; dz += 60)
        for (let lat = 150; lat <= 400; lat += 25) {
          const cz = zk + dz, cx = corridor(cz) + pref * lat;
          const hh = ev(cx, cz), c = (hh < 3 ? 100 : 0) + Math.abs(hh - 10);
          if (c < bc) { bc = c; best = { x: cx, z: cz, heading: 0, h: clamp(hh, 5.5, 29), relaxed: 4 }; }
        }
    }
    af = { k, x: best.x, z: best.z, heading: best.heading, h: best.h, len: LEN, wid: WID,
           relaxed: best.relaxed, sh: Math.sin(best.heading), ch: Math.cos(best.heading) };
    if (afCache.size > 256) afCache.clear();
    afCache.set(k, af);
    return af;
  }
  // airfield flattening weight at (x,z): 1 on the pad, 0 beyond the blend; sets AF_cur
  let AF_cur = null;
  const AF_REACH = Math.hypot(PAD_A, PAD_B) + BLEND + 2;
  function afWeight(x, z) {
    if (sites !== null) { const w = sites.weight(x, z); if (w > 0) { AF_cur = sites.cur; return w; } }
    const k = Math.round(z / SPACING);
    const dzk = z - k * SPACING;
    if (dzk > 250 + 420 + AF_REACH || dzk < -(250 + 420 + AF_REACH)) return 0;
    const af = airfield(k);
    const dx = x - af.x, dz = z - af.z;
    if (dx > AF_REACH || dx < -AF_REACH || dz > AF_REACH || dz < -AF_REACH) return 0;
    let a = dx * af.sh + dz * af.ch, b = dx * af.ch - dz * af.sh;
    if (a < 0) a = -a; if (b < 0) b = -b;
    const da = a - PAD_A, db = b - PAD_B;
    AF_cur = af;
    if (da <= 0 && db <= 0) return 1;
    const d = da <= 0 ? db : db <= 0 ? da : Math.sqrt(da * da + db * db);
    if (d >= BLEND) return 0;
    const t = d / BLEND;
    return 1 - t * t * (3 - 2 * t);
  }

  function height(x, z) {
    const w = afWeight(x, z);
    if (w === 1) return AF_cur.h;
    const h = ev(x, z);
    return w > 0 ? h + (AF_cur.h - h) * w : h;
  }

  // ------------------------------------------------------------------ info
  // out.h        final terrain height (same as gen.height)
  // out.water    1 if under water (h < 0) else 0
  // out.kind     nearest water body: 0 none within 200 m, 1 river/burn, 2 loch, 3 sea/firth
  // out.shore    approx horizontal distance (m) to the nearest designed shoreline,
  //              +ve on land, -ve in water, clamped to ±200 (islands/bars: see isle/bar)
  // out.wet      0..1 marsh / flood-plain
  // out.moor     0..1 heather / bracken moorland
  // out.rock     0..1 crag / exposed rock (independent of triangle slope)
  // out.field    0..1 cultivated valley floor (crofts, meadows, near airfields)
  // out.airfield 0..1, 1 on the flattened pad
  // out.bar      0..1 gravel bar / tidal flat (shingle rather than sand)
  // out.isle     0..1 loch island, sea island or skerry
  // out.cliff    0..1 sea-cliff coast (0 = beach coast); meaningful near the sea
  // out.mtn      0..1 mountain mask
  // out.sea      0..1 how marine the nearest water is (firths blend river→sea)
  // out.side     +1 mountain flank / -1 sea flank of the main river
  function info(x, z, out) {
    const w = afWeight(x, z);
    let h = ev(x, z);
    const natural = h;
    if (w > 0) h = w === 1 ? AF_cur.h : h + (AF_cur.h - h) * w;
    let kind = 0, shore = E_sdr, sea = 0;
    kind = E_lochness > 0.5 ? 2 : 1;
    if (E_sdt < shore) { shore = E_sdt; kind = E_tfirth > 0.5 ? 3 : 1; sea = E_tfirth; }
    if (E_sds < shore) { shore = E_sds; kind = 3; sea = 1; }
    else if (E_sds < shore + 120) sea = Math.max(sea, 1 - (E_sds - shore) / 120);
    if (shore > 200) { shore = 200; kind = 0; } else if (shore < -200) shore = -200;
    const land = h >= 0;
    const M = E_M;
    let wet = 0, moor = 0, rock = 0, field = 0;
    if (land) {
      const low = 1 - sstep(1.0, 3.6, natural);
      wet = low * (1 - sstep(8, 70, shore)) * (0.55 + 0.45 * E_slow + 0.3 * E_lochness) * sstep(-0.5, 0.2, E_bump + 0.3 * E_wn + 0.2) * (1 - 0.8 * sea) * (1 - E_pb);
      if (wet > 1) wet = 1;
      rock = Math.max(E_wall * sstep(4, 12, h), M * sstep(0.82, 0.97, E_r1) * sstep(70, 125, h),
                      E_cliff * (1 - sstep(8, 46, E_sds)) * sstep(2.5, 6, h), E_isle * E_isle * (h < 4 ? 1 : 0.25));
      moor = sstep(14, 38, h + 9 * E_wn) * (1 - 0.6 * rock);
      const croft = Math.max(sstep(0.3, 0.5, E_nb * E_side + 0.3 * E_wn), w, sstep(0.55, 0.95, Math.abs(row(z)[I_STRATH])) * sstep(-0.5, 0.1, E_wn));
      field = Math.pow(1 - M, 6) * sstep(2.4, 4.2, h) * (1 - sstep(11, 17, h)) * (1 - wet) * croft * (1 - E_wall) * (1 - E_isle) * (1 - moor) * (1 - moor);
    }
    out.mown = -1;
    if (w > 0 && AF_cur.hw) {                       // a hand-placed pad: hill or beach right up to the runway, no lawn round it
      rock *= 1 - w; wet *= 1 - w; if (AF_cur.sand) field *= 1 - w;
      out.mown = sites.runway(AF_cur, x, z) ? 1 : AF_cur.sand ? 0 : 0.25 * w;
    }
    out.h = h; out.water = land ? 0 : 1; out.kind = kind; out.shore = shore; out.wet = wet; out.moor = moor;
    out.rock = rock; out.field = field; out.airfield = w; out.bar = E_bar; out.isle = E_isle; out.cliff = E_cliff;
    out.mtn = M; out.sea = sea; out.side = E_side;
    return out;
  }

  // a correctly shaped, reusable info object (same hidden class for every instance: keeps
  // info() fast when a caller keeps thousands of them, e.g. one per chunk vertex)
  function newInfo() {
    return { h: 0, water: 0, kind: 0, shore: 0, wet: 0, moor: 0, rock: 0, field: 0, airfield: 0, bar: 0, isle: 0,
             cliff: 0, mtn: 0, sea: 0, side: 1, mown: -1 };
  }

  return {
    height, natural: ev, riverCenter, info, newInfo, airfield, SPACING,
    // debug / map helpers
    loch, trib, row, LOCH_INTERVAL: LP, TRIB_INTERVAL: TL,
  };
}

// highland-look.js — palette + per-face colouring for the GLIDER "highland" world.
