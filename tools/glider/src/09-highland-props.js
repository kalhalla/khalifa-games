// ============================================================================
// highland-props.js — prop library for the "highland" world of GLIDER.
// Plain script (no import/export): paste inline, then
//
//   const props = createHighlandProps(THREE);
//   const mat   = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 });
//   const sheep = new THREE.InstancedMesh(props.geos.sheep, mat, 200);
//
// Every geometry: non-indexed, `position` + `color` (linear RGB, exactly like
// the alpine pine/lighthouse), vertex normals computed, origin at the ground
// centre, +Y up. All faces are single-sided with outward winding (thin parts
// such as sails and wings carry explicit back faces), so the shared
// FrontSide material works. `meta[name]` = { tris, height, minY, footprint:
// [sizeX, sizeZ], note, ...anchors }.
//
// Conventions (also repeated per prop in meta.note):
//   * "front"/door/bow/cab/nose face local +Z unless noted.
//   * floating / standing-in-water props are authored with y = 0 at the
//     WATER surface; their minY is negative (hull draught, posts, skirts).
// ============================================================================
function createHighlandProps(THREE) {
  'use strict';

  // ---- tiny toolkit --------------------------------------------------------
  function rngOf(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const colCache = {};
  function rgb(h) {
    if (typeof h !== 'number') return h;
    let c = colCache[h];
    if (!c) { const k = new THREE.Color(h); c = colCache[h] = [k.r, k.g, k.b]; }
    return c;
  }
  function mix(a, b, t) { a = rgb(a); b = rgb(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  // Colour by facet tilt. The game's sun is ~8x its sky fill, so faces turned
  // away from the sky already render very dark: `top` goes on faces looking
  // up, `side` on the flanks and a lifted `under` on faces looking down
  // (counter-shading keeps undersides readable instead of black).
  function shade(side, top, under) {
    const u = under === undefined ? mix(side, top, 0.7) : under;
    return n => n[1] >= 0 ? mix(side, top, clamp01(n[1] * 1.2)) : mix(side, u, clamp01(-n[1] * 1.6));
  }

  function builder() {
    const P = [], K = [];
    const g = {};
    function nrm(a, b, c) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const l = Math.hypot(n[0], n[1], n[2]) || 1;
      return [n[0] / l, n[1] / l, n[2] / l];
    }
    function emit(a, b, c, col) {
      if (typeof col === 'function') col = col(nrm(a, b, c), [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3]);
      col = rgb(col);
      P.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      K.push(col[0], col[1], col[2], col[0], col[1], col[2], col[0], col[1], col[2]);
    }
    // hint: { from:[x,y,z] } faces away from that point | { dir:[x,y,z] } faces
    // along that direction | { inv:true } flips the decision | { ds:true, back:col }
    // also emits the back face. No hint = winding as given.
    g.tri = function (a, b, c, col, hint) {
      let flip = false;
      if (hint) {
        const n = nrm(a, b, c);
        if (hint.from) {
          const f = hint.from;
          flip = n[0] * ((a[0] + b[0] + c[0]) / 3 - f[0]) + n[1] * ((a[1] + b[1] + c[1]) / 3 - f[1]) + n[2] * ((a[2] + b[2] + c[2]) / 3 - f[2]) < 0;
        } else if (hint.dir) {
          flip = n[0] * hint.dir[0] + n[1] * hint.dir[1] + n[2] * hint.dir[2] < 0;
        }
        if (hint.inv) flip = !flip;
      }
      if (flip) emit(a, c, b, col); else emit(a, b, c, col);
      if (hint && hint.ds) { const bc = hint.back === undefined ? col : hint.back; if (flip) emit(a, b, c, bc); else emit(a, c, b, bc); }
    };
    g.quad = function (a, b, c, d, col, hint) { g.tri(a, b, c, col, hint); g.tri(a, c, d, col, hint); };
    g.ringY = function (cx, cy, cz, rx, rz, n, rot) {
      const o = []; rot = rot || 0;
      for (let i = 0; i < n; i++) { const a = rot + i / n * Math.PI * 2; o.push([cx + Math.cos(a) * rx, cy, cz + Math.sin(a) * rz]); }
      return o;
    };
    g.ringX = function (cx, cy, cz, ry, rz, n, rot) {
      const o = []; rot = rot || 0;
      for (let i = 0; i < n; i++) { const a = rot + i / n * Math.PI * 2; o.push([cx, cy + Math.cos(a) * ry, cz + Math.sin(a) * rz]); }
      return o;
    };
    g.ringZ = function (cx, cy, cz, rx, ry, n, rot) {
      const o = []; rot = rot || 0;
      for (let i = 0; i < n; i++) { const a = rot + i / n * Math.PI * 2; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, cz]); }
      return o;
    };
    function centroid(lists) {
      const c = [0, 0, 0]; let k = 0;
      for (const l of lists) for (const p of l) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; k++; }
      return [c[0] / k, c[1] / k, c[2] / k];
    }
    g.centroid = centroid;
    // skin between two equal-length closed rings. o.from (default: centroid),
    // o.skip = [segment indices to leave out], o.open = do not close the loop
    g.loft = function (r1, r2, col, o) {
      o = o || {};
      const hint = { from: o.from || centroid([r1, r2]), inv: o.inv };
      const n = r1.length, m = o.open ? n - 1 : n;
      for (let i = 0; i < m; i++) {
        if (o.skip && o.skip.indexOf(i) >= 0) continue;
        const j = (i + 1) % n;
        g.quad(r1[i], r1[j], r2[j], r2[i], typeof col === 'object' && col.length === n && typeof col[0] !== 'number' ? col[i] : col, hint);
      }
    };
    g.cap = function (ring, col, hint) { for (let i = 1; i < ring.length - 1; i++) g.tri(ring[0], ring[i], ring[i + 1], col, hint); };
    g.fan = function (apex, ring, col, hint) { for (let i = 0; i < ring.length; i++) g.tri(apex, ring[i], ring[(i + 1) % ring.length], col, hint); };
    // axis-aligned box, y0 = bottom. o.skip: letters of faces to omit —
    // B bottom, T top, L -x, R +x, F +z, K -z. o.tw/o.td: top scale (taper).
    // o.cols: { T: col, F: col, ... } per-face colours. o.mod(p, isTop, ix, iz) edits corners.
    g.box = function (cx, y0, cz, w, h, d, col, o) {
      o = o || {};
      const skip = o.skip === undefined ? 'B' : o.skip, tw = o.tw === undefined ? 1 : o.tw, td = o.td === undefined ? 1 : o.td;
      const v = (sx, top, sz) => {
        const p = [cx + sx * w / 2 * (top ? tw : 1), y0 + (top ? h : 0), cz + sz * d / 2 * (top ? td : 1)];
        if (o.mod) o.mod(p, top, sx, sz);
        return p;
      };
      const a = v(-1, 0, -1), b = v(1, 0, -1), c = v(1, 0, 1), e = v(-1, 0, 1);
      const A = v(-1, 1, -1), Bq = v(1, 1, -1), Cq = v(1, 1, 1), E = v(-1, 1, 1);
      const from = centroid([[a, b, c, e, A, Bq, Cq, E]]), hint = { from };
      const cf = k => (o.cols && o.cols[k] !== undefined) ? o.cols[k] : col;
      if (skip.indexOf('B') < 0) g.quad(a, b, c, e, cf('B'), hint);
      if (skip.indexOf('T') < 0) g.quad(A, Bq, Cq, E, cf('T'), hint);
      if (skip.indexOf('L') < 0) g.quad(a, e, E, A, cf('L'), hint);
      if (skip.indexOf('R') < 0) g.quad(b, c, Cq, Bq, cf('R'), hint);
      if (skip.indexOf('F') < 0) g.quad(e, c, Cq, E, cf('F'), hint);
      if (skip.indexOf('K') < 0) g.quad(a, b, Bq, A, cf('K'), hint);
      return { a, b, c, e, A, B: Bq, C: Cq, E };
    };
    // jittered blob: n-gon rings at `levels` [[yFrac -1..1, rFrac], ...] between
    // a bottom and a top apex. o.noBottom (dome), o.bd (bottom apex depth, fraction of r.y), o.flatTop (cap the last ring),
    // o.j jitter, o.flatBase (no y jitter on the first ring).
    g.blob = function (c, r, n, rnd, col, o) {
      o = o || {};
      const j = o.j === undefined ? 0.18 : o.j, lv = o.levels || [[0, 1]];
      const rings = lv.map((L, li) => {
        const rot = (o.rot || 0) + li * Math.PI / n + (rnd() - 0.5) * 0.5, pts = [];
        for (let i = 0; i < n; i++) {
          const a = rot + i / n * Math.PI * 2, k = L[1] * (1 + (rnd() * 2 - 1) * j);
          const yj = (o.flatBase && li === 0) ? 0 : (rnd() * 2 - 1) * j * 0.35 * r[1];
          pts.push([c[0] + Math.cos(a) * r[0] * k, c[1] + L[0] * r[1] + yj, c[2] + Math.sin(a) * r[2] * k]);
        }
        return pts;
      });
      const from = o.from || [c[0], c[1] + (o.noBottom ? r[1] * 0.3 : 0), c[2]], hint = { from };
      if (!o.noBottom) g.fan([c[0], c[1] - r[1] * (o.bd === undefined ? 1 : o.bd), c[2]], rings[0], col, hint);
      for (let i = 0; i < rings.length - 1; i++) g.loft(rings[i], rings[i + 1], col, { from });
      const last = rings[rings.length - 1];
      if (o.flatTop) g.cap(last, col, { dir: [0, 1, 0] });
      else g.fan([c[0] + (rnd() - 0.5) * r[0] * j * 1.5, c[1] + r[1], c[2] + (rnd() - 0.5) * r[2] * j * 1.5], last, col, hint);
    };
    // rotate everything emitted so far about the Z axis through (px, py)
    g.rollZ = function (ang, px, py) {
      const cs = Math.cos(ang), sn = Math.sin(ang);
      for (let i = 0; i < P.length; i += 3) {
        const x = P[i] - px, y = P[i + 1] - py;
        P[i] = px + x * cs - y * sn; P[i + 1] = py + x * sn + y * cs;
      }
    };
    g.shiftY = function (dy) { for (let i = 1; i < P.length; i += 3) P[i] += dy; };
    g.minY = function () { let m = Infinity; for (let i = 1; i < P.length; i += 3) m = Math.min(m, P[i]); return m; };
    g.build = function () {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
      geo.computeVertexNormals();
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
      return geo;
    };
    return g;
  }

  const geos = {}, meta = {};
  function def(name, note, fn, extra) {
    const g = builder();
    const more = fn(g) || {};
    const geo = g.build(), bb = geo.boundingBox, r = v => Math.round(v * 100) / 100;
    geos[name] = geo;
    meta[name] = Object.assign({
      tris: geo.getAttribute('position').count / 3,
      height: r(bb.max.y), minY: r(bb.min.y),
      footprint: [r(bb.max.x - bb.min.x), r(bb.max.z - bb.min.z)],
      note,
    }, extra || {}, more);
  }

  // ---- palette (sRGB hex; converted to linear like the alpine props) -------
  const WHITE = 0xf3f1e8, SLATE = 0x4d5766, STONE = 0x9c978b, STONE_D = 0x6f6b63, STONE_L = 0xb4aea0;
  const GLASS = 0x2b3f52, TIMBER = 0x8a7458, TIMBER_D = 0x4f4034, TIMBER_L = 0xb09570;
  const RUST = 0x9a4a35, TYRE = 0x25272b;

  // ======================= TREES ===========================================
  def('scotsPine', 'Scots pine: bare orange-brown trunk, flat dark blue-green crown plates. Sink ~0.3 m on slopes.', g => {
    const rnd = rngOf(11);
    const lean = [0.35, -0.1];
    g.loft(g.ringY(0, 0, 0, 0.34, 0.34, 5), g.ringY(lean[0], 5.9, lean[1], 0.2, 0.2, 5, 0.4), 0xa2603c);
    const crown = shade(0x2f6e44, 0x4f9456, 0x5f9e5a);
    g.blob([0.4, 6.6, 0], [2.7, 1.35, 2.3], 5, rnd, crown, { j: 0.22, bd: 0.4, levels: [[-0.1, 1]] });
    g.blob([-1.5, 5.4, 0.7], [1.7, 1.0, 1.5], 5, rnd, crown, { j: 0.22, bd: 0.4, levels: [[-0.1, 1]] });
    g.blob([1.7, 5.75, -1.0], [1.6, 0.95, 1.4], 5, rnd, crown, { j: 0.22, bd: 0.4, levels: [[-0.1, 1]] });
    // two bare limbs reaching out to the side plates
    g.fan([-1.4, 5.35, 0.65], g.ringY(0.22, 4.1, -0.05, 0.16, 0.16, 3), 0x8a5236, { from: [-0.5, 4.2, 0.3] });
    g.fan([1.6, 5.7, -0.95], g.ringY(0.28, 4.6, -0.08, 0.15, 0.15, 3), 0x8a5236, { from: [0.9, 4.7, -0.5] });
  });

  def('birch', 'Silver birch: thin pale trunk, airy yellow-green crown. Sink ~0.2 m on slopes.', g => {
    const rnd = rngOf(23);
    const mid = g.ringY(0.05, 1.3, 0, 0.17, 0.17, 4, 0.3);
    g.loft(g.ringY(0, 0, 0, 0.24, 0.24, 4), mid, 0x6d665c);                      // dark fissured foot
    g.loft(mid, g.ringY(0.15, 4.7, 0.05, 0.08, 0.08, 4, 0.6), 0xeeebe0);         // white bark
    const crown = shade(0x86bc4c, 0xb4dc68, 0xc4e078);
    g.blob([0.15, 5.0, 0.05], [1.35, 1.75, 1.3], 4, rnd, crown, { j: 0.2, bd: 0.6, levels: [[-0.2, 1]] });
    g.blob([-0.85, 3.8, 0.55], [0.95, 1.15, 0.9], 4, rnd, crown, { j: 0.2, bd: 0.6, levels: [[-0.2, 1]] });
    g.blob([0.95, 4.0, -0.5], [0.9, 1.2, 0.95], 4, rnd, crown, { j: 0.2, bd: 0.6, levels: [[-0.2, 1]] });
    g.blob([0.2, 3.3, -0.85], [0.75, 0.85, 0.75], 4, rnd, crown, { j: 0.2, bd: 0.6, levels: [[-0.2, 1]] });
  });

  def('broadleaf', 'Rounded oak/rowan: stout trunk, full mid-green crown. Sink ~0.3 m on slopes.', g => {
    const rnd = rngOf(37);
    g.loft(g.ringY(0, 0, 0, 0.42, 0.42, 5), g.ringY(0.1, 2.6, 0, 0.27, 0.27, 5, 0.5), 0x5e4630);
    const crown = shade(0x44903c, 0x78ba4e, 0x86c058);
    g.blob([0.1, 4.1, 0], [2.7, 2.1, 2.6], 5, rnd, crown, { j: 0.16, bd: 0.75, levels: [[-0.35, 0.95], [0.4, 0.78]] });
    g.blob([-1.9, 3.2, 0.9], [1.4, 1.15, 1.4], 4, rnd, crown, { j: 0.2, bd: 0.6, levels: [[-0.2, 1]] });
    g.blob([1.8, 3.4, -1.1], [1.5, 1.2, 1.4], 4, rnd, crown, { j: 0.2, bd: 0.6, levels: [[-0.2, 1]] });
  });

  def('bush', 'Gorse clump: dark green mound with yellow blossom facets.', g => {
    const rnd = rngOf(41);
    let k = 0;
    const gorse = n => { k++; return n[1] > 0.3 && (k % 2 === 0) ? 0xf4c820 : mix(0x417c36, 0x5c9a42, clamp01(n[1] + 0.3)); };
    g.blob([0, 0, 0], [1.25, 1.35, 1.1], 5, rnd, gorse, { noBottom: true, flatBase: true, j: 0.2, levels: [[0, 1], [0.55, 0.78]] });
    g.blob([1.05, 0, 0.55], [0.75, 0.85, 0.7], 3, rnd, gorse, { noBottom: true, flatBase: true, j: 0.2, levels: [[0, 1], [0.55, 0.75]] });
  });

  // ======================= ROCKS ===========================================
  function rockCol(lichenDir) {
    const l = Math.hypot(lichenDir[0], lichenDir[1], lichenDir[2]);
    return n => {
      const base = n[1] >= 0 ? mix(0x8f9396, 0xa9aba8, clamp01(n[1] * 1.3)) : 0xb4b6b3;
      const d = (n[0] * lichenDir[0] + n[1] * lichenDir[1] + n[2] * lichenDir[2]) / l;
      return d > 0.62 ? mix(base, 0xb9b45c, 0.62) : base;
    };
  }
  def('boulderA', 'Broad erratic. Base at y=0; sink 0.2-0.4 m on slopes.', g => {
    g.blob([0, 0, 0], [1.55, 1.45, 1.25], 5, rngOf(51), rockCol([-0.5, 0.45, 0.7]), { noBottom: true, flatBase: true, j: 0.24, levels: [[0, 1], [0.55, 0.8]] });
  });
  def('boulderB', 'Split pair of rocks. Base at y=0; sink 0.2-0.4 m on slopes.', g => {
    const rnd = rngOf(63), col = rockCol([0.6, 0.5, 0.5]);
    g.blob([-0.35, 0, 0], [1.2, 1.25, 1.0], 4, rnd, col, { noBottom: true, flatBase: true, j: 0.24, levels: [[0, 1], [0.6, 0.78]] });
    g.blob([1.05, 0, 0.35], [0.7, 0.7, 0.65], 3, rnd, col, { noBottom: true, flatBase: true, flatTop: true, j: 0.2, levels: [[0, 1], [0.9, 0.6]] });
  });
  def('boulderC', 'Tall standing erratic. Base at y=0; sink 0.2-0.4 m on slopes.', g => {
    g.blob([0, 0, 0], [0.95, 2.5, 0.8], 4, rngOf(77), rockCol([-0.7, 0.3, -0.5]), { noBottom: true, flatBase: true, flatTop: true, j: 0.2, levels: [[0, 1], [0.5, 0.95], [0.98, 0.55]] });
  });
  def('skerry', 'Wave-washed rock, y=0 = WATER surface; pale barnacle band from -0.6 to ~+0.35, dark rock above. Place in water >= 0.6 m deep.', g => {
    const rnd = rngOf(89);
    const band = 0xd3ccb0, rock = n => mix(0x4a5054, 0x5c6266, clamp01(n[1]));
    const ring = (cx, cz, rx, rz, y, n, rot, jy) => g.ringY(cx, y, cz, rx, rz, n, rot).map(p => [p[0] * (1 + (rnd() - 0.5) * 0.22), p[1] + (rnd() - 0.5) * jy, p[2] * (1 + (rnd() - 0.5) * 0.22)]);
    const r0 = ring(-0.5, 0, 4.2, 2.9, -0.6, 5, 0.2, 0), r1 = ring(-0.5, 0, 3.75, 2.5, 0.35, 5, 0.25, 0.08), r2 = ring(-0.2, 0.1, 2.0, 1.2, 1.15, 5, 0.5, 0.2).map(p => [p[0], p[1] + p[0] * 0.28, p[2]]);
    g.loft(r0, r1, band, { from: [-0.5, 0, 0] });
    g.loft(r1, r2, rock, { from: [-0.5, 0, 0] });
    g.cap(r2, rock, { dir: [0, 1, 0] });
    const s0 = g.ringY(3.4, -0.6, 1.5, 1.35, 1.15, 3, 0.4), s1 = g.ringY(3.35, 0.4, 1.45, 0.95, 0.8, 3, 0.6);
    g.loft(s0, s1, band, { from: [3.4, 0, 1.5] });
    g.cap(s1, rock, { dir: [0, 1, 0] });
  });

  // ======================= WATER'S EDGE ====================================
  def('reeds', 'Reed clump, y=0 = water surface or wet bank; instance densely along shallows.', g => {
    const rnd = rngOf(97);
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2 + rnd(), r = i === 0 ? 0 : 0.28 + rnd() * 0.3;
      const x = Math.cos(a) * r, z = Math.sin(a) * r, h = 1.25 + rnd() * 0.75;
      const col = mix(0x6f9440, 0xa8b45a, rnd());
      g.fan([x * 1.9 + (rnd() - 0.5) * 0.2, h, z * 1.9 + (rnd() - 0.5) * 0.2], g.ringY(x, -0.25, z, 0.11, 0.11, 3, rnd() * 6), col, { from: [x * 1.3, h * 0.4, z * 1.3] });
    }
    g.fan([0.06, 2.3, 0.03], g.ringY(0.04, 1.75, 0.02, 0.085, 0.085, 3, 1), 0x6b4a30, { from: [0.05, 1.9, 0.02] });   // one cattail head
  });

  def('jetty', 'Timber pier, shore end at z=-1.5, runs out along +Z to z=9; deck top y=1.2, posts reach y=-1.6 (y=0 = water surface).', g => {
    g.box(0, 1.0, 3.75, 2.1, 0.2, 10.5, TIMBER_L, { skip: 'B', cols: { L: TIMBER, R: TIMBER, F: TIMBER, K: TIMBER } });
    for (const z of [1.2, 4.7, 8.5]) for (const sx of [-1, 1]) {
      const x = sx * 0.92;
      if (z < 2) g.loft(g.ringY(x, -1.6, z, 0.17, 0.17, 3, 0.5), g.ringY(x, 1.0, z, 0.17, 0.17, 3, 0.5), TIMBER_D);
      else if (z > 8) g.box(x, -1.6, z, 0.3, 3.4, 0.3, TIMBER_D, { skip: 'B', cols: { T: TIMBER } });   // mooring posts stand proud
      else g.box(x, -1.6, z, 0.28, 2.6, 0.28, TIMBER_D, { skip: 'BT' });
    }
  }, { deckY: 1.2, seawardEnd: [0, 1.2, 9] });

  function hullStations(g, st, bowTop, bowFoot, outer, inner, transom) {
    // st: [{z, hb (half beam), gy (gunwale y), ky (keel y), cy/cb (optional chine y / chine beam fraction)}], stern first
    const sec = s => s.cy === undefined
      ? [[-s.hb, s.gy, s.z], [0, s.ky, s.z], [s.hb, s.gy, s.z]]
      : [[-s.hb, s.gy, s.z], [-s.hb * s.cb, s.cy, s.z], [0, s.ky, s.z], [s.hb * s.cb, s.cy, s.z], [s.hb, s.gy, s.z]];
    const S = st.map(sec), m = S[0].length;
    const axis = z => [0, 0.5 * (st[0].gy + st[0].ky) + 0.3, z];
    const both = (a, b, c, d, band) => {
      const from = axis((a[2] + b[2] + c[2] + (d ? d[2] : c[2])) / 4);
      const oc = typeof outer === 'function' ? outer(band) : outer;
      if (d) { g.quad(a, b, c, d, oc, { from }); if (inner !== null) g.quad(a, b, c, d, inner, { from, inv: true }); }
      else { g.tri(a, b, c, oc, { from }); if (inner !== null) g.tri(a, b, c, inner, { from, inv: true }); }
    };
    for (let i = 0; i < S.length - 1; i++) for (let k = 0; k < m - 1; k++) both(S[i][k], S[i][k + 1], S[i + 1][k + 1], S[i + 1][k], m === 5 ? (k === 0 || k === 3 ? 0 : 1) : 0);
    const L = S[S.length - 1];
    if (m === 3) { both(L[0], L[1], bowTop, null, 0); both(L[1], L[2], bowTop, null, 0); }
    else {
      both(L[0], L[1], bowTop, null, 0); both(L[1], bowFoot, bowTop, null, 0); both(L[1], L[2], bowFoot, null, 1);
      both(L[4], L[3], bowTop, null, 0); both(L[3], bowFoot, bowTop, null, 0); both(L[3], L[2], bowFoot, null, 1);
    }
    const T = S[0], zc = st[0].z;
    for (let i = 1; i < m - 1; i++) {
      g.tri(T[0], T[i], T[i + 1], transom, { dir: [0, 0, -1] });
      if (inner !== null) g.tri(T[0], T[i], T[i + 1], inner, { dir: [0, 0, 1] });
    }
    return S;
  }

  def('rowBoat', 'Open clinker rowing boat, bow +Z, floats with y=0 at the WATER surface (draws 0.18 m).', g => {
    hullStations(g, [
      { z: -2.0, hb: 0.52, gy: 0.44, ky: -0.06 },
      { z: -0.7, hb: 0.78, gy: 0.38, ky: -0.18 },
      { z: 0.9, hb: 0.68, gy: 0.42, ky: -0.16 },
    ], [0, 0.62, 2.25], null, 0x2d7fa6, 0xc8a064, 0x2d7fa6);
    const seat = (z, hw) => g.quad([-hw, 0.3, z - 0.16], [hw, 0.3, z - 0.16], [hw, 0.3, z + 0.16], [-hw, 0.3, z + 0.16], 0xe6cf9c, { dir: [0, 1, 0] });
    seat(-1.5, 0.5); seat(-0.3, 0.68); seat(1.0, 0.52);
  });

  def('sailBoat', 'Small yacht, bow +Z, y=0 = WATER surface (draws 0.55 m). White hull, one white mainsail swung slightly to +X. Mast head y=9.3.', g => {
    const S = hullStations(g, [
      { z: -3.4, hb: 0.92, gy: 0.72, ky: -0.35, cy: 0.1, cb: 0.88 },
      { z: -1.0, hb: 1.28, gy: 0.74, ky: -0.55, cy: 0.1, cb: 0.86 },
      { z: 1.3, hb: 1.12, gy: 0.8, ky: -0.5, cy: 0.1, cb: 0.84 },
    ], [0, 0.98, 3.6], [0, -0.05, 3.3], band => band ? 0xb5372b : 0xf6f5f0, null, 0xf6f5f0);
    const dk = 0xd8c49a, up = { dir: [0, 1, 0] };
    g.quad(S[0][0], S[0][4], S[1][4], S[1][0], dk, up);
    g.quad(S[1][0], S[1][4], S[2][4], S[2][0], dk, up);
    g.tri(S[2][0], S[2][4], [0, 0.98, 3.6], dk, up);
    g.box(0, 0.72, 0.35, 1.5, 0.55, 2.3, 0xf6f5f0, { skip: 'B', tw: 0.86, td: 0.88, cols: { L: 0x9fb4c4, R: 0x9fb4c4 } });   // coachroof, tinted sides = windows
    g.quad([-0.5, 0.76, -3.0], [0.5, 0.76, -3.0], [0.55, 0.76, -1.4], [-0.55, 0.76, -1.4], 0x7a6a52, up);          // cockpit well
    g.loft(g.ringY(0, 0.7, 1.35, 0.1, 0.1, 3, 0.5), g.ringY(0, 9.3, 1.25, 0.06, 0.06, 3, 0.5), 0xaeb4b8);         // mast
    g.loft(g.ringZ(0.02, 1.75, 1.3, 0.07, 0.07, 3, 0.5), g.ringZ(0.5, 1.7, -2.9, 0.06, 0.06, 3, 0.5), 0xaeb4b8);  // boom
    const tack = [0.02, 1.85, 1.22], head = [0, 9.1, 1.2], clew = [0.5, 1.78, -2.85], belly = [0.55, 4.6, -1.15];
    g.tri(tack, head, belly, 0xffffff, { dir: [1, 0, 0], ds: true, back: 0xe9eef2 });
    g.tri(tack, belly, clew, 0xffffff, { dir: [1, 0, 0], ds: true, back: 0xe9eef2 });
  }, { mastHead: [0, 9.3, 1.25] });

  // ======================= BUILDINGS =======================================
  // gable-roofed shed: ridge along X. Returns nothing; emits 10 (walls) + 6 (roof + gables) tris.
  function gabled(g, w, d, wallH, roofH, wallCol, roofCol, o) {
    o = o || {};
    const ov = o.over === undefined ? 0.25 : o.over, ox = o.overX === undefined ? 0.12 : o.overX, x0 = o.x || 0, z0 = o.z || 0;
    g.box(x0, 0, z0, w, wallH, d, wallCol, { skip: 'BT' });
    const e = wallH - ov * roofH / (d / 2), top = wallH + roofH;
    g.quad([x0 - w / 2 - ox, e, z0 + d / 2 + ov], [x0 + w / 2 + ox, e, z0 + d / 2 + ov], [x0 + w / 2 + ox, top, z0], [x0 - w / 2 - ox, top, z0], roofCol, { dir: [0, 1, 1] });
    g.quad([x0 - w / 2 - ox, e, z0 - d / 2 - ov], [x0 + w / 2 + ox, e, z0 - d / 2 - ov], [x0 + w / 2 + ox, top, z0], [x0 - w / 2 - ox, top, z0], roofCol, { dir: [0, 1, -1] });
    for (const s of [-1, 1]) g.tri([x0 + s * w / 2, wallH, z0 - d / 2], [x0 + s * w / 2, wallH, z0 + d / 2], [x0 + s * w / 2, top, z0], o.gableCol === undefined ? wallCol : o.gableCol, { dir: [s, 0, 0] });
  }
  // flat decal on a wall, pushed `off` proud of it to stay clear of depth fighting at range
  function decalZ(g, x, y, z, w, h, col, s) { g.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], col, { dir: [0, 0, s] }); }
  function decalX(g, x, y, z, d, h, col, s) { g.quad([x, y, z - d / 2], [x, y, z + d / 2], [x, y + h, z + d / 2], [x, y + h, z - d / 2], col, { dir: [s, 0, 0] }); }
  const OFF = 0.09;

  def('croft', 'White-harled cottage, long axis X (10 m), door on +Z. Slate roof, chimney on each gable. Sink 0.3 m on slopes.', g => {
    gabled(g, 10, 5.2, 2.5, 2.0, WHITE, SLATE, {});
    for (const s of [-1, 1]) g.box(s * 4.55, 3.6, 0, 0.9, 1.7, 0.8, WHITE, { skip: 'B', cols: { T: 0x3a4148 } });
    decalZ(g, 0.6, 0, 2.6 + OFF, 1.05, 1.95, 0xb3402f, 1);                // red door
    decalZ(g, -2.5, 0.95, 2.6 + OFF, 1.1, 1.05, GLASS, 1);
    decalZ(g, 3.2, 0.95, 2.6 + OFF, 1.1, 1.05, GLASS, 1);
    decalZ(g, -2.2, 0.95, -2.6 - OFF, 1.1, 1.05, GLASS, -1);
    decalZ(g, 2.2, 0.95, -2.6 - OFF, 1.1, 1.05, GLASS, -1);
  });

  def('bothy', 'Rough stone bothy, long axis X (6.5 m), door on +Z, rust-red tin roof, one gable chimney. Sink 0.3 m on slopes.', g => {
    gabled(g, 6.5, 4.2, 2.1, 1.5, 0x8f887b, RUST, { gableCol: 0x7f786c });
    g.box(-2.85, 2.7, 0, 0.8, 1.35, 0.7, 0x7f786c, { skip: 'B', cols: { T: 0x3a4148 } });
    decalZ(g, 0.8, 0, 2.1 + OFF, 1.0, 1.75, 0x33302c, 1);
  });

  def('boathouse', 'Green timber boathouse, ridge along Z, open doorway + concrete slip on +Z (the water side): put z~+4 at the waterline; slip runs down to y=-0.9.', g => {
    const w = 5.2, d = 8, wh = 2.6, rh = 1.7, wall = 0x3f7260, roof = 0xa3abb0;
    g.box(0, 0, 0, w, wh, d, wall, { skip: 'BT' });
    const e = wh - 0.25 * rh / (w / 2), top = wh + rh, zo = d / 2 + 0.15;
    g.quad([w / 2 + 0.25, e, -zo], [w / 2 + 0.25, e, zo], [0, top, zo], [0, top, -zo], roof, { dir: [1, 1, 0] });
    g.quad([-w / 2 - 0.25, e, -zo], [-w / 2 - 0.25, e, zo], [0, top, zo], [0, top, -zo], roof, { dir: [-1, 1, 0] });
    for (const s of [-1, 1]) g.tri([-w / 2, wh, s * d / 2], [w / 2, wh, s * d / 2], [0, top, s * d / 2], 0xe9e4d2, { dir: [0, 0, s] });
    decalZ(g, 0, 0, d / 2 + OFF, 3.7, 2.3, 0x1f2428, 1);                  // dark doorway
    for (const s of [-1, 1]) {                                            // doors swung open
      const a = [s * 1.85, 0, d / 2 + OFF], b = [s * 2.75, 0, d / 2 + 1.55];
      g.quad(a, b, [b[0], 2.3, b[2]], [a[0], 2.3, a[2]], 0xe9e4d2, { dir: [-s, 0, 1], ds: true, back: 0xc9c4b2 });
    }
    const sl = 0xb9b5a6;                                                  // slipway wedge
    g.quad([-1.8, 0.12, d / 2], [1.8, 0.12, d / 2], [1.8, -0.9, d / 2 + 7], [-1.8, -0.9, d / 2 + 7], sl, { dir: [0, 1, 0] });
    for (const s of [-1, 1]) g.tri([s * 1.8, 0.12, d / 2], [s * 1.8, -0.9, d / 2 + 7], [s * 1.8, -0.9, d / 2], 0x8f8b7e, { dir: [s, 0, 0] });
  }, { waterSide: '+Z' });

  def('castleRuin', 'Broken tower-house stump on its own grassy knoll (knoll skirt r~10 m at y=0, top y~1.8). Tallest corner at -X,-Z; breach on the +Z side. Sink 0.5 m.', g => {
    const rnd = rngOf(131);
    const grass = n => mix(0x5f8a3e, 0x86ad55, clamp01(n[1] * 1.4 - 0.5));
    g.blob([0, 0, 0], [10.5, 1.8, 9.5], 7, rnd, grass, { noBottom: true, flatBase: true, flatTop: true, j: 0.1, levels: [[0, 1], [1.0, 0.62]] });
    const hx = 3.6, hz = 4.6, t = 1.15, yb = 1.2, yi = 1.75;
    // eight half-walls round the perimeter (ccw seen from above), each broken
    // off at its own height [start, end]; a vertical step face closes every jump
    const nodes = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0.1, 1], [-1, 1], [-1, 0]];
    const tops = [[12.6, 12.2], [10.9, 10.3], [10.3, 10.6], [7.4, 6.2], [4.6, 3.8], [2.6, 2.2], [5.2, 6.4], [9.4, 12.6]];
    const pt = (n, inset, y) => [n[0] * (hx - inset), y, n[1] * (hz - inset)];
    const outer = n => mix(0x9a9488, 0xb0aa9c, clamp01(0.5 + n[0] * 0.35 + n[2] * 0.2)), inner = 0x7d7970, topc = 0xc2bcad;
    for (let i = 0; i < 8; i++) {
      const a = nodes[i], b = nodes[(i + 1) % 8], ha = tops[i][0], hb = tops[i][1], hp = tops[(i + 7) % 8][1];
      const mid = [(a[0] + b[0]) / 2 * (hx - t / 2), 3, (a[1] + b[1]) / 2 * (hz - t / 2)];
      g.quad(pt(a, 0, yb), pt(b, 0, yb), pt(b, 0, hb), pt(a, 0, ha), outer, { from: [0, 3, 0] });
      g.quad(pt(a, t, yi), pt(b, t, yi), pt(b, t, hb), pt(a, t, ha), inner, { from: mid });
      g.quad(pt(a, 0, ha), pt(b, 0, hb), pt(b, t, hb), pt(a, t, ha), topc, { dir: [0, 1, 0] });
      if (Math.abs(ha - hp) > 0.05) {                                      // step between the previous half-wall and this one
        const s = ha > hp ? -1 : 1, p = nodes[(i + 7) % 8];
        g.quad(pt(a, 0, hp), pt(a, t, hp), pt(a, t, ha), pt(a, 0, ha), 0xa59f92, { dir: [s * (b[0] - a[0] + a[0] - p[0]), 0, s * (b[1] - a[1] + a[1] - p[1])] });
      }
    }
    decalZ(g, -1.6, 6.4, -hz - OFF, 0.75, 1.8, 0x23262a, -1);             // window slits on the tall faces
    decalZ(g, 1.6, 4.0, -hz - OFF, 0.75, 1.6, 0x23262a, -1);
    decalX(g, -hx - OFF, 5.4, -1.4, 0.75, 1.8, 0x23262a, -1);
  });

  def('stoneBridge', 'Humped single-arch bridge spanning 14 m along Z (road ends at z=+-7, y=0 = ROAD/BANK level). Roadway 3.5 m between parapets, crown y=1.45, parapet top y=2.35. Abutments reach y=-3; arch opening z in [-5,5], soffit crown y=0.45: water/bed must lie below y~-0.8.', g => {
    const zs = [-7, -5, -3.5, 0, 3.5, 5, 7], dy = [0, 0.55, 1.05, 1.45, 1.05, 0.55, 0], uy = [-3, -3, -0.75, 0.45, -0.75, -3, -3];
    const xo = 2.15, xi = 1.75, ph = 0.9;
    const side = n => mix(0x8a8478, 0xa7a194, clamp01(0.55 + n[0] * 0.3)), road = 0xa39a86, par = 0xbab4a6, soff = 0x5a5751;
    for (let i = 0; i < 6; i++) {
      const j = i + 1;
      for (const s of [-1, 1]) {
        g.quad([s * xo, uy[i], zs[i]], [s * xo, uy[j], zs[j]], [s * xo, dy[j] + ph, zs[j]], [s * xo, dy[i] + ph, zs[i]], side, { dir: [s, 0, 0] });
        g.quad([s * xi, dy[i], zs[i]], [s * xi, dy[j], zs[j]], [s * xo, dy[j] + ph, zs[j]], [s * xo, dy[i] + ph, zs[i]], par, { dir: [-s, 0.4, 0] });
      }
      g.quad([-xi, dy[i], zs[i]], [xi, dy[i], zs[i]], [xi, dy[j], zs[j]], [-xi, dy[j], zs[j]], road, { dir: [0, 1, 0] });
      if (i >= 1 && i <= 4) g.quad([-xo, uy[i], zs[i]], [xo, uy[i], zs[i]], [xo, uy[j], zs[j]], [-xo, uy[j], zs[j]], soff, { dir: [0, -1, zs[i] + zs[j] < 0 ? 1 : -1] });
    }
    for (const e of [-1, 1]) for (const s of [-1, 1]) g.tri([s * xo, 0, e * 7], [s * xi, 0, e * 7], [s * xo, ph, e * 7], par, { dir: [0, 0, e] });
  }, { roadEnds: [[0, 0, -7], [0, 0, 7]], roadWidth: 3.5, archHalfSpan: 5, abutmentDepth: 3 });

  def('drystoneWall', 'Dry-stone dyke segment, 12 m along Z (z=-6..6), 1.1 m high, battered. Chain end to end; sink 0.2 m on slopes.', g => {
    g.box(0, 0, 0, 0.8, 1.1, 12, 0x8b887d, { skip: 'B', tw: 0.6, cols: { T: 0xaaa79b, F: 0x7b786e, K: 0x7b786e } });
  });

  // ======================= AIRFIELD KIT ====================================
  def('hangar', 'Arched glider hangar 14 (X) x 18 (Z) x 5.75 m, hollow, open doorway on the +Z gable (10.4 x 4.4 m) with sliding doors parked either side (they overhang to x=+-10.2).', g => {
    const prof = [[-7, 0], [-7, 2.0], [-5.2, 4.4], [-2.2, 5.75], [2.2, 5.75], [5.2, 4.4], [7, 2.0], [7, 0]];
    const zb = -9, zf = 9, skin = [0x6f8f86, 0x86a59b, 0x9db8ad, 0xa9c2b7, 0x9db8ad, 0x86a59b, 0x6f8f86];
    const R = z => prof.map(p => [p[0], p[1], z]), rb = R(zb), rf = R(zf);
    for (let i = 0; i < 7; i++) {
      g.quad(rb[i], rb[i + 1], rf[i + 1], rf[i], skin[i], { from: [0, 1, 0] });
      g.quad(rb[i], rb[i + 1], rf[i + 1], rf[i], i === 0 || i === 6 ? 0x3a4044 : 0x2c3134, { from: [0, 1, 0], inv: true });
    }
    const gab = 0xe6e0cc;
    g.cap(rb, gab, { dir: [0, 0, -1] });                                   // back gable, outside
    g.cap(rb, 0x33383b, { dir: [0, 0, 1] });                               // back gable, inside
    g.quad([-7, 0.2, zb], [7, 0.2, zb], [7, 0.2, zf + 0.2], [-7, 0.2, zf + 0.2], 0x6a6d6b, { dir: [0, 1, 0] });   // floor slab, proud of rough ground
    g.quad(rf[0], [-5.2, 0, zf], rf[2], rf[1], gab, { dir: [0, 0, 1] });   // front gable around the doorway
    g.quad(rf[7], [5.2, 0, zf], rf[5], rf[6], gab, { dir: [0, 0, 1] });
    g.quad(rf[2], rf[5], rf[4], rf[3], gab, { dir: [0, 0, 1] });
    for (const s of [-1, 1]) g.quad([s * 5.2, 0, zf + 0.2], [s * 10.2, 0, zf + 0.2], [s * 10.2, 4.4, zf + 0.2], [s * 5.2, 4.4, zf + 0.2], 0xc5cbc4, { dir: [0, 0, 1], ds: true, back: 0x9aa39c });
  }, { doorCentre: [0, 0, 9], doorSize: [10.4, 4.4] });

  def('clubhouse', 'Timber clubhouse 10 (X) x 6 (Z), low grey roof, window band + door on +Z, small raised deck in front.', g => {
    gabled(g, 10, 6, 2.8, 1.1, 0xb98350, 0x56616c, { over: 0.4 });
    decalZ(g, -1.6, 1.0, 3 + OFF, 5.6, 1.15, 0x9fd3ec, 1);
    decalZ(g, 3.4, 0, 3 + OFF, 1.1, 2.05, 0x3d4a57, 1);
    decalX(g, 5 + OFF, 1.0, 0, 3.0, 1.15, 0x9fd3ec, 1);
    g.box(0, 0, 4.3, 10, 0.35, 2.4, 0xa8926e, { skip: 'BK', cols: { T: 0xc4ad85 } });
  });

  def('winchTruck', 'Launch winch on a flatbed truck, 6 m: yellow cab at +Z, red winch frame with steel cable drum at the rear, amber beacon on the cab. Cable leaves through the rear fairlead toward local -Z.', g => {
    for (const z of [1.95, -1.55]) {                                       // two axles, tyres as hex rollers
      const a = g.ringX(-1.17, 0.433, z, 0.5, 0.5, 6, Math.PI / 6), b = g.ringX(1.17, 0.433, z, 0.5, 0.5, 6, Math.PI / 6);
      g.loft(a, b, TYRE, { skip: [5] });                                   // the top flat hides under the bed
      g.cap(a, 0x3d4147, { dir: [-1, 0, 0] }); g.cap(b, 0x3d4147, { dir: [1, 0, 0] });
    }
    g.box(0, 0.75, -0.9, 2.2, 0.3, 4.2, 0x4a5058, { skip: 'B' });          // flatbed
    const cab = g.box(0, 0.75, 2.1, 2.1, 1.7, 1.8, 0xf2b61c, { skip: 'B', mod: (p, top, sx, sz) => { if (top && sz > 0) p[2] -= 0.4; } });
    const L = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const ws = (u, v) => { const lo = L(cab.e, cab.c, u), hi = L(cab.E, cab.C, u), p = L(lo, hi, v); return [p[0], p[1] + 0.02, p[2] + OFF]; };
    g.quad(ws(0.1, 0.5), ws(0.9, 0.5), ws(0.9, 0.93), ws(0.1, 0.93), GLASS, { dir: [0, 0.3, 1] });    // windscreen
    for (const s of [-1, 1]) decalX(g, s * (1.05 + OFF), 1.65, 2.0, 1.0, 0.62, GLASS, s);
    g.fan([0, 2.9, 1.9], g.ringY(0, 2.45, 1.9, 0.26, 0.26, 4, Math.PI / 4), 0xff9d14, { from: [0, 2.4, 1.9] });   // beacon
    for (const s of [-1, 1]) g.box(s * 0.82, 1.05, -1.35, 0.2, 1.3, 2.0, 0xd24a2c, { skip: 'B', td: 0.6 });       // winch cheeks
    g.loft(g.ringX(-0.72, 1.6, -1.35, 0.6, 0.6, 6), g.ringX(0.72, 1.6, -1.35, 0.6, 0.6, 6), [0xb4babe, 0x7d8388, 0xb4babe, 0x7d8388, 0xb4babe, 0x7d8388]);   // cable drum
    g.box(0, 1.05, -2.82, 0.6, 0.8, 0.3, 0x30343a, { skip: 'B', cols: { K: 0xd24a2c } });                         // fairlead
  }, { cableExit: [0, 1.6, -3.0], cableDir: [0, 0, -1], drumCentre: [0, 1.6, -1.35] });

  def('gliderTrailer', 'White tube glider trailer, 9 m along Z, pointed tow end at +Z (hitch ~y=0.75), one axle.', g => {
    const a = g.ringZ(0, 1.4, -4.6, 0.85, 0.95, 6, Math.PI / 6), b = g.ringZ(0, 1.4, 2.6, 0.85, 0.95, 6, Math.PI / 6);
    g.loft(a, b, n => mix(0xd9dcdc, 0xf7f7f3, clamp01(n[1] * 0.6 + 0.6)));
    g.cap(a, 0xc3c9cd, { dir: [0, 0, -1] });
    g.fan([0, 0.8, 4.4], b, 0xeef0ee, { from: [0, 1.4, 2.6] });
    const w1 = g.ringX(-1.05, 0.364, -1.3, 0.42, 0.42, 6, Math.PI / 6), w2 = g.ringX(1.05, 0.364, -1.3, 0.42, 0.42, 6, Math.PI / 6);
    g.loft(w1, w2, TYRE, { skip: [5] });
    g.cap(w1, 0x3d4147, { dir: [-1, 0, 0] }); g.cap(w2, 0x3d4147, { dir: [1, 0, 0] });
  });

  def('parkedGlider', 'White 15 m sailplane resting on its wheel with the -X wingtip on the ground, nose +Z. Blue canopy, T-tail.', g => {
    const Wc = 0xf7f7f4, belly = 0xd4d9dc, can = 0x3d74b0;
    const A = [[0, 1.02, 2.0], [0.3, 0.6, 2.0], [0, 0.2, 2.0], [-0.3, 0.6, 2.0]], B = [[0, 0.98, 0.5], [0.27, 0.56, 0.5], [0, 0.1, 0.5], [-0.27, 0.56, 0.5]];
    const fus = n => n[1] > 0.2 ? Wc : belly;
    g.fan([0, 0.55, 3.2], A, fus, { from: [0, 0.6, 2.4] });
    g.loft(A, B, [can, belly, belly, can], { from: [0, 0.58, 1.2] });
    g.fan([0, 0.72, -3.9], B, fus, { from: [0, 0.6, -1] });
    for (const s of [-1, 1]) g.quad([0, 0.93, 0.95], [s * 7.5, 0.93, 0.6], [s * 7.5, 0.93, 0.22], [0, 0.93, 0.0], Wc, { dir: [0, 1, 0], ds: true, back: belly });
    g.quad([0, 0.72, -3.2], [0, 0.72, -3.9], [0, 1.95, -4.05], [0, 1.95, -3.5], Wc, { dir: [1, 0, 0], ds: true });
    g.quad([-1.35, 1.95, -4.0], [1.35, 1.95, -4.0], [1.35, 1.95, -3.6], [-1.35, 1.95, -3.6], Wc, { dir: [0, 1, 0], ds: true, back: belly });
    g.rollZ(Math.asin(0.86 / 7.5), 0, 0.1);                                // drop the -X tip onto the grass
    g.shiftY(0.03 - g.minY());
  });

  def('windsock', 'Windsock on a 6 m pole; the sock streams toward local -Z (rotate so -Z points downwind).', g => {
    g.loft(g.ringY(0, 0, 0, 0.09, 0.09, 3), g.ringY(0, 6.2, 0, 0.06, 0.06, 3), 0xdfe2e4);
    const r0 = g.ringZ(0, 5.8, -0.1, 0.42, 0.42, 4, Math.PI / 4), r1 = g.ringZ(0, 5.7, -1.3, 0.32, 0.32, 4, Math.PI / 4), r2 = g.ringZ(0, 5.5, -2.6, 0.2, 0.2, 4, Math.PI / 4);
    g.loft(r0, r1, 0xff7a1a); g.loft(r1, r2, 0xf7f5ee);
    g.cap(r0, 0xb3520f, { dir: [0, 0, 1] });
  });

  def('fuelDrum', 'Red oil drum marker, 0.9 m.', g => {
    const a = g.ringY(0, 0, 0, 0.32, 0.32, 6), b = g.ringY(0, 0.92, 0, 0.32, 0.32, 6);
    g.loft(a, b, 0xc23a2c); g.cap(b, 0x8f2a20, { dir: [0, 1, 0] });
  });

  def('cone', 'Orange airfield marker cone, 0.75 m (scale up 2x for visibility from the air).', g => {
    g.box(0, 0, 0, 0.5, 0.06, 0.5, 0xe8641a, { skip: 'B' });
    g.fan([0, 0.75, 0], g.ringY(0, 0.06, 0, 0.21, 0.21, 4, Math.PI / 4), 0xff7a1a, { from: [0, 0.2, 0] });
  });

  // ======================= LIFE ============================================
  def('sheep', 'Blackface sheep, 1.2 m, head toward +Z. Instance in loose flocks with random yaw.', g => {
    // woolly body: a 4-sided gem (narrow at the feet, widest at mid height, peaked back)
    const wool = n => n[1] > 0.3 ? 0xfaf8ef : 0xe9e4d4;
    const r0 = [[-0.2, 0, -0.5], [0.2, 0, -0.5], [0.2, 0, 0.3], [-0.2, 0, 0.3]], r1 = [[-0.34, 0.5, -0.62], [0.34, 0.5, -0.62], [0.34, 0.5, 0.42], [-0.34, 0.5, 0.42]];
    g.loft(r0, r1, wool, { from: [0, 0.3, -0.1] });
    g.fan([0, 0.84, -0.12], r1, wool, { from: [0, 0.3, -0.1] });
    g.fan([0, 0.4, 0.82], [[-0.13, 0.72, 0.36], [0.13, 0.72, 0.36], [0.13, 0.36, 0.4], [-0.13, 0.36, 0.4]], 0x2c2826, { from: [0, 0.55, 0.4] });
  });

  def('stag', 'Red deer stag, 1.9 m long, head toward +Z, antlers to y~2.5. Optional set dressing for high ground.', g => {
    const coat = 0xb97a45, dark = 0x8f5a32;
    g.box(0, 0.85, -0.1, 0.52, 0.62, 1.5, coat, { skip: '', tw: 0.85 });
    g.box(0, 0, 0.45, 0.4, 0.9, 0.2, dark, { skip: 'BT' });
    g.box(0, 0, -0.65, 0.4, 0.9, 0.2, dark, { skip: 'BT' });
    const n0 = [[-0.13, 1.42, 0.4], [0.13, 1.42, 0.4], [0.13, 1.05, 0.66], [-0.13, 1.05, 0.66]], n1 = [[-0.09, 2.0, 0.82], [0.09, 2.0, 0.82], [0.09, 1.78, 1.0], [-0.09, 1.78, 1.0]];
    g.loft(n0, n1, coat);
    g.fan([0, 1.66, 1.4], n1, dark, { from: [0, 1.85, 0.95] });
    for (const s of [-1, 1]) g.tri([s * 0.05, 1.95, 0.85], [s * 0.55, 2.5, 0.6], [s * 0.3, 2.55, 0.95], 0xe6dcc0, { dir: [0, 0, 1], ds: true });
  });

  return { geos, meta };
}

