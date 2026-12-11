/* PART: buildings. How a building LOOKS. Collision is fixed by the engine: a box x0..x1, 0..h, z0..z1 whose flat top (y = h) the cat stands on.

   A building is drawn as at most four meshes: walls (one painted atlas texture: south, east and west faces), roof (tile texture plus
   low 3D relief), trim (all 3D detail merged into one vertex-coloured geometry) and, at dusk and night only, glow (lit window panes).

   OPTIONAL FIELDS a level may add to a building (everything has a default taken from the building's size and a hash of x0, z0):
     style:   'house' | 'shop' | 'palazzo' | 'warehouse' | 'tower'. Default: guessed from size, windows and doors.
     seed:    any integer. Changes the variation (stains, shutters, chimneys) without moving the building.
     trim:    '#hex' stone colour of surrounds, sills and cornice. Default warm white.
     tiles:   '#hex' tint multiplied into the roof tiles (or the terrace stone for roof: 'flat').
     ridge:   'x' | 'z' the way the ridge runs, or false for no ridge line. Default: along the longer side.
     arches:  'none' | 'round' | 'gothic' for the upper windows. Default by style (palazzo: gothic top floor, round below).
     balcony: true forces a balcony on the top row of windows, false forbids balconies. Default by style.
     auto:    false stops extra south windows being added in rows the level left empty. (East and west faces are always automatic.)
     sign:    false for no shop sign and lantern, or '#hex' for the sign board colour (also makes any building with a door carry one).
     chimneys: how many chimney pots to add (0 for none). extras: false for no rooftop decoration at all.
     lit:     0..1 share of windows lit when the sky is 'night' (default 0.5; 'dusk' lights about a fifth).
   `windows` and `doors` (south face; x is the CENTRE measured from the west edge, y the sill) are always drawn where the level put them.
   Rooftop extras have no collision; they stay in the north third, away from the goal, props, solids and the solution's path. */
const bld_mats = {}, bld_rgbs = {};
function bld_mat(key, make) { return bld_mats[key] || (bld_mats[key] = shared(make())); }
function bld_rgb(hex) { let c = bld_rgbs[hex]; if (!c) { const k = new THREE.Color(hex); c = bld_rgbs[hex] = [k.r, k.g, k.b]; } return c; }
function bld_mix(a, b, t) { return '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString(); }
function bld_hash(a, b, c) {
  let h = Math.imul(Math.round(a * 100) + 7919, 374761393) ^ Math.imul(Math.round(b * 100) + 104729, 668265263) ^ Math.imul((c | 0) + 1, 1274126177);
  h = Math.imul(h ^ h >>> 13, 1103515245); return (h ^ h >>> 16) >>> 0;
}
// merge helper: collect coloured triangles, then make ONE mesh. Faces are wound anticlockwise seen from outside.
function bld_merge(uvf) {
  const P = [], C = [], U = [], o = { xf: null };
  const put = (p, c, uv) => { const q = o.xf ? o.xf(p) : p; P.push(q[0], q[1], q[2]); C.push(c[0], c[1], c[2]); if (uvf || uv) { const t = uv || uvf(q); U.push(t[0], t[1]); } };
  o.tri = (a, b, c, col, uv) => { const k = typeof col === 'string' ? bld_rgb(col) : col; put(a, k, uv && uv[0]); put(b, k, uv && uv[1]); put(c, k, uv && uv[2]); };
  o.quad = (a, b, c, d, col, uv) => { o.tri(a, b, c, col, uv && [uv[0], uv[1], uv[2]]); o.tri(a, c, d, col, uv && [uv[0], uv[2], uv[3]]); };
  // axis box; skip is a string of faces to leave out: n s e w t b
  o.box = (x0, x1, y0, y1, z0, z1, col, skip = '') => {
    if (!skip.includes('s')) o.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col);
    if (!skip.includes('n')) o.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col);
    if (!skip.includes('e')) o.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col);
    if (!skip.includes('w')) o.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col);
    if (!skip.includes('t')) o.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col);
    if (!skip.includes('b')) o.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col);
  };
  // square frustum standing on y0 (half-width r0) widening or narrowing to y1 (half-width r1); sides only
  o.frustum = (cx, cz, y0, y1, r0, r1, col) => {
    o.quad([cx - r0, y0, cz + r0], [cx + r0, y0, cz + r0], [cx + r1, y1, cz + r1], [cx - r1, y1, cz + r1], col);
    o.quad([cx + r0, y0, cz - r0], [cx - r0, y0, cz - r0], [cx - r1, y1, cz - r1], [cx + r1, y1, cz - r1], col);
    o.quad([cx + r0, y0, cz + r0], [cx + r0, y0, cz - r0], [cx + r1, y1, cz - r1], [cx + r1, y1, cz + r1], col);
    o.quad([cx - r0, y0, cz - r0], [cx - r0, y0, cz + r0], [cx - r1, y1, cz + r1], [cx - r1, y1, cz - r1], col);
  };
  // a low ridge-shaped bar lying along z (ax 'z', at x = c) or along x (ax 'x', at z = c) from a to b: two slopes, optional flat top, end caps
  o.prism = (ax, c, a, b, hw, y, t, col, tw = 0, caps = 3, col2) => {
    const pt = (u, yy, v) => ax === 'z' ? [u, yy, v] : [v, yy, u], f = ax === 'x';
    const Q = (p, q, r, s, k) => f ? o.quad(p, s, r, q, k) : o.quad(p, q, r, s, k), T3 = (p, q, r, k) => f ? o.tri(p, r, q, k) : o.tri(p, q, r, k);
    Q(pt(c - hw, y, a), pt(c - hw, y, b), pt(c - tw, y + t, b), pt(c - tw, y + t, a), col);
    Q(pt(c + hw, y, b), pt(c + hw, y, a), pt(c + tw, y + t, a), pt(c + tw, y + t, b), col2 || col);
    if (tw) Q(pt(c - tw, y + t, b), pt(c + tw, y + t, b), pt(c + tw, y + t, a), pt(c - tw, y + t, a), col);
    if (caps & 1) { if (tw) Q(pt(c - hw, y, b), pt(c + hw, y, b), pt(c + tw, y + t, b), pt(c - tw, y + t, b), col); else T3(pt(c - hw, y, b), pt(c + hw, y, b), pt(c, y + t, b), col); }
    if (caps & 2) { if (tw) Q(pt(c + hw, y, a), pt(c - hw, y, a), pt(c - tw, y + t, a), pt(c + tw, y + t, a), col); else T3(pt(c + hw, y, a), pt(c - hw, y, a), pt(c, y + t, a), col); }
  };
  // a moulding that follows pts (left to right over the top, in x and y) on a south face at z, standing out by `out`, `t` thick
  o.arch = (pts, z, out, t, col) => {
    let cx = 0, cy = pts[0][1]; for (const p of pts) cx += p[0] / pts.length;
    const O = pts.map(p => { const dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy) || 1; return [p[0] + dx / l * t, p[1] + dy / l * t]; });
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], c = O[i + 1], e = O[i];
      o.quad([a[0], a[1], z + out], [b[0], b[1], z + out], [c[0], c[1], z + out], [e[0], e[1], z + out], col);
      o.quad([e[0], e[1], z + out], [c[0], c[1], z + out], [c[0], c[1], z], [e[0], e[1], z], col);
    }
  };
  o.count = () => P.length / 9;
  o.mesh = (mat, cast) => {
    if (!P.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    if (U.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.castShadow = !!cast; m.receiveShadow = true; levelGroup.add(m); return m;
  };
  return o;
}
// intervals along an edge: cut [a, b] out of a list of [p, q]
function bld_cut(iv, a, b) { const out = []; for (const [p, q] of iv) { if (b <= p || a >= q) out.push([p, q]); else { if (a - p > 0.05) out.push([p, a]); if (q - b > 0.05) out.push([b, q]); } } return out; }
const bld_in = (iv, t) => iv.some(([p, q]) => t >= p - 1e-3 && t <= q + 1e-3);
// the parts of one edge of d ('s','n','e','w') that no neighbouring building of height >= y stands against
function bld_free(d, side, y) {
  const ns = side === 's' || side === 'n', e = side === 's' ? d.z1 + 0.03 : side === 'n' ? d.z0 - 0.03 : side === 'e' ? d.x1 + 0.03 : d.x0 - 0.03;
  let iv = [ns ? [d.x0, d.x1] : [d.z0, d.z1]];
  for (const b of ((L && L.buildings) || [])) {
    if (b === d || b.h < y) continue;
    if (ns ? (b.z0 < e && b.z1 > e) : (b.x0 < e && b.x1 > e)) iv = bld_cut(iv, ns ? b.x0 : b.z0, ns ? b.x1 : b.z1);
  }
  return iv;
}
function bld_levelSolids() {
  const out = ((L && L.solids) || []).slice();
  for (const t of ((L && L.triggers) || [])) for (const a of (t.do || [])) if (a.add) out.push(a.add);
  return out;
}
// is the strip in front of the south face free of level solids? (so a balcony, flower box or lantern does not poke through an awning)
function bld_clear(d, xa, xb, ya, yb) {
  for (const s of bld_levelSolids()) if (s.x0 < xb && s.x1 > xa && (s.y0 || 0) < yb && s.y1 > ya && s.z0 < d.z1 + 0.4 && s.z1 > d.z1 - 0.01) return false;
  return true;
}
// is a spot on the roof free of everything the level put or does there?
function bld_roofFree(d, x, z, r) {
  if (!L) return true;
  const h = d.h, hit = (a0, a1, b0, b1) => x + r > a0 && x - r < a1 && z + r > b0 && z - r < b1, near = (px, pz, m) => Math.abs(px - x) < r + m && Math.abs(pz - z) < r + m;
  const G = L.goal; if (G && (G.minY || 0) > h - 1.5 && (G.minY || 0) < h + 1.5 && hit(G.x0, G.x1, G.z0, G.z1)) return false;
  for (const s of bld_levelSolids()) if (s.y1 > h - 0.2 && (s.y0 || 0) < h + 1.3 && hit(s.x0 - 0.3, s.x1 + 0.3, s.z0 - 0.3, s.z1 + 0.3)) return false;
  for (const k of (L.decor || [])) {
    if (k.a && k.b) { for (let i = 0; i <= 6; i++) { const t = i / 6, y = k.a[1] + (k.b[1] - k.a[1]) * t; if (y > h - 0.3 && y < h + 1.6 && near(k.a[0] + (k.b[0] - k.a[0]) * t, k.a[2] + (k.b[2] - k.a[2]) * t, 0.5)) return false; } }
    else if (k.x0 !== undefined) { if (hit(k.x0, k.x1, k.z0, k.z1) && h < 1.6) return false; }
    else if (k.x !== undefined && (k.y === undefined ? h < 1.2 : Math.abs(k.y - h) < 1.5) && near(k.x, k.z, 0.55)) return false;
  }
  for (const p of (L.props || [])) if (Math.abs((p.y || 0) - h) < 0.8 && near(p.x, p.z, 0.5)) return false;
  for (const n of (L.npcs || [])) if (Math.abs((n.y || 0) - h) < 0.8 && near(n.x, n.z, 0.9)) return false;
  if (L.loot && Math.abs((L.loot.y || 0) - h) < 0.8 && near(L.loot.x, L.loot.z, 0.8)) return false;
  for (const m of (L.movers || [])) for (const p of (m.path || [])) if (p.length > 2 && Math.abs(p[1] - h) < 1.2 && near(p[0], p[2], 0.8)) return false;
  let prev = null;
  for (const s of (L.solution || [])) {
    const p = s.go || s.pounce; if (!p) continue;
    const inside = p[0] > d.x0 - 0.3 && p[0] < d.x1 + 0.3 && p[1] > d.z0 - 0.3 && p[1] < d.z1 + 0.3;
    if (inside) { if (near(p[0], p[1], 0.45)) return false; if (prev) for (let i = 1; i < 6; i++) if (near(prev[0] + (p[0] - prev[0]) * i / 6, prev[1] + (p[1] - prev[1]) * i / 6, 0.4)) return false; }
    prev = inside ? p : null;
  }
  return true;
}
// shared roof materials
function bld_roofMat(flat) {
  return bld_mat(flat ? 'terrace' : 'tile', () => {
    const r = mulberry32(flat ? 4242 : 1717), rr = (a, b) => a + r() * (b - a);
    const tex = flat ? canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#9c9282'; g.fillRect(0, 0, w, h);
      for (let y = 0, row = 0; y < h; y += 32, row++) for (let x = (row % 2) * -32; x < w; x += 64) {
        g.fillStyle = `hsl(${rr(26, 40)},${rr(10, 20)}%,${rr(66, 78)}%)`; g.fillRect(x + 1.5, y + 1.5, 61, 29);
        if (r() < 0.25) { g.fillStyle = `rgba(150,95,70,${rr(.12, .3)})`; g.fillRect(x + 1.5, y + 1.5, 61, 29); }
      }
      for (let i = 0; i < 16; i++) { const x = rr(0, w), y = rr(0, h), q = rr(10, 36), gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, `rgba(70,62,48,${rr(.08, .2)})`); gr.addColorStop(1, 'rgba(70,62,48,0)'); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); }
    }, [1, 1]) : canvasTex(256, 256, (g, w, h) => {
      // u: 16 px = one roll of tiles (0.25 units). v: 32 px = one tile length. Calm colours: the 3D rolls give the stripes.
      g.fillStyle = '#8a4a32'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 16) {
        const base = rr(-2.5, 2.5);
        for (let y = -16 * ((x >> 4) % 2); y < h; y += 32) {
          const old = r(), hue = rr(13, 20), sat = old < 0.1 ? rr(26, 34) : rr(40, 50), lig = base + (old < 0.1 ? rr(54, 60) : old > 0.94 ? rr(36, 40) : rr(44, 50));
          g.fillStyle = `hsl(${hue},${sat}%,${lig * 0.8}%)`; g.fillRect(x, y, 16, 32);                  // the pan tile in the channel
          g.fillStyle = `hsl(${hue},${sat}%,${lig}%)`; g.fillRect(x + 3, y, 10, 32);                       // the roll
          g.fillStyle = 'rgba(255,230,200,.12)'; g.fillRect(x + 5, y, 3, 32);
          g.fillStyle = 'rgba(60,24,10,.3)'; g.fillRect(x, y + 29, 16, 3);
        }
      }
      for (let i = 0; i < 7; i++) { const x = rr(0, w), y = rr(0, h), q = rr(14, 40), c = r() < .5 ? '206,190,130' : '70,50,40', gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, `rgba(${c},${rr(.14, .26)})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); }
    }, [1, 1]);
    return M('#ffffff', { map: tex, vertexColors: true });
  });
}
// points of an arch from the left springing to the right one. rise > half-width gives a pointed (Gothic) arch.
function bld_archPts(cx, spring, hw, rise, n) {
  const pts = [];
  if (rise > hw * 1.08) {
    const k = ((rise / hw) * (rise / hw) - 1) / 2, Rr = hw * (1 + k), th = Math.acos(-k / (1 + k)), m = Math.max(2, n >> 1);
    for (let i = 0; i <= m; i++) { const a = Math.PI - (Math.PI - th) * i / m; pts.push([cx + hw * k + Rr * Math.cos(a), spring + Rr * Math.sin(a)]); }
    for (let i = m - 1; i >= 0; i--) pts.push([2 * cx - pts[i][0], pts[i][1]]);
  } else for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; pts.push([cx - hw * Math.cos(a), spring + rise * Math.sin(a)]); }
  return pts;
}
// ---- painting (canvas). q = pixels per unit, X = left edge of this face in the atlas, H = wall height. y is up, so Y = (H - y) * q.
function bld_stucco(g, q, X, Wd, H, wall, r, o = {}) {
  const rr = (a, b) => a + r() * (b - a), wp = Wd * q, hp = H * q;
  g.save(); g.beginPath(); g.rect(X, 0, wp, hp); g.clip();
  g.fillStyle = wall; g.fillRect(X, 0, wp, hp);
  const area = Wd * H;
  for (let i = 0, n = Math.ceil(area * 1.3) + 4; i < n; i++) {                    // soft patches of lighter and darker plaster
    const x = X + rr(0, wp), y = rr(0, hp), s = rr(.35, 1.5) * q, gr = g.createRadialGradient(x, y, 0, x, y, s), c = r() < .5 ? '255,240,214' : '92,52,32', a = rr(.09, .21);
    gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2);
  }
  for (let i = 0, n = Math.ceil(area * 5); i < n; i++) { g.fillStyle = `rgba(${r() < .5 ? '255,244,224' : '80,48,30'},${rr(.04, .1)})`; g.fillRect(X + rr(0, wp), rr(0, hp), rr(3, 22), rr(2, 9)); }
  for (let i = 0, n = Math.ceil(Wd * 0.9); i < n; i++) {                           // rain streaks from the eaves
    const x = X + rr(0, wp), w = rr(4, 14), len = rr(.5, 2.4) * q, gr = g.createLinearGradient(0, 0, 0, len);
    gr.addColorStop(0, `rgba(74,54,40,${rr(.1, .22)})`); gr.addColorStop(1, 'rgba(74,54,40,0)'); g.fillStyle = gr; g.fillRect(x, 0, w, len);
  }
  for (let i = 0, n = (r() < 0.6 ? 1 : 0) + (area > 24 ? 1 : 0) + (o.brick ? 2 : 0); i < n; i++) {   // fallen plaster showing the brick
    const cx = X + rr(.1, .9) * wp, cy = hp - rr(.25, o.brick ? H * 0.9 : Math.min(H * 0.55, 2.4)) * q, rad = rr(.22, .55) * q, pts = [];
    for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, s = rad * rr(.55, 1.15); pts.push([cx + Math.cos(a) * s * 1.35, cy + Math.sin(a) * s]); }
    g.save(); g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
    g.strokeStyle = 'rgba(255,240,215,.4)'; g.lineWidth = 3; g.stroke(); g.clip();
    g.fillStyle = '#a45239'; g.fillRect(cx - rad * 2, cy - rad * 2, rad * 4, rad * 4);
    const bh = 0.1 * q, bw = 0.26 * q;
    for (let y = cy - rad * 2, row = 0; y < cy + rad * 2; y += bh, row++) for (let x = cx - rad * 2 - (row % 2) * bw / 2; x < cx + rad * 2; x += bw) { g.fillStyle = `hsl(${rr(10, 20)},${rr(38, 52)}%,${rr(36, 50)}%)`; g.fillRect(x + 1, y + 1, bw - 2, bh - 2); }
    g.fillStyle = 'rgba(40,20,10,.25)'; g.fillRect(cx - rad * 2, cy - rad * 2, rad * 4, 5);
    g.restore();
  }
  const dh = rr(.5, .85) * q, ph = r() * 6;                                         // damp rising from the ground, with a wavy edge
  for (let x = 0; x < wp; x += 4) {
    const top = dh * (0.75 + 0.25 * Math.sin(x / q * 2.1 + ph) + 0.12 * Math.sin(x / q * 6.3 + ph * 2)), gr = g.createLinearGradient(0, hp - top, 0, hp);
    gr.addColorStop(0, 'rgba(76,62,46,0)'); gr.addColorStop(.25, 'rgba(76,62,46,.24)'); gr.addColorStop(1, 'rgba(58,56,40,.6)'); g.fillStyle = gr; g.fillRect(X + x, hp - top, 4, top);
    g.fillStyle = 'rgba(255,246,228,.13)'; g.fillRect(X + x, hp - top * 0.86, 4, 2);
  }
  const ao = g.createLinearGradient(0, 0, 0, 0.42 * q); ao.addColorStop(0, 'rgba(46,26,16,.36)'); ao.addColorStop(1, 'rgba(46,26,16,0)'); g.fillStyle = ao; g.fillRect(X, 0, wp, 0.42 * q);
  g.fillStyle = o.plinth || '#c9c0ae'; g.fillRect(X, hp - 0.3 * q, wp, 0.3 * q);  // stone base course
  g.fillStyle = 'rgba(60,50,40,.3)'; for (let x = rr(0, .5) * q; x < wp; x += rr(.5, .9) * q) g.fillRect(X + x, hp - 0.3 * q, 1.5, 0.3 * q);
  g.fillStyle = 'rgba(52,58,40,.32)'; g.fillRect(X, hp - 0.1 * q, wp, 0.1 * q);
  if (o.quoins) for (let y = 0.3, k = 0; y < H - 0.5; y += 0.3, k++) {              // corner stones
    const l = (k % 2 ? 0.2 : 0.34) * q; g.fillStyle = k % 2 ? '#ded5c1' : '#e8dfcc';
    if (o.quoins & 1) g.fillRect(X, hp - (y + 0.28) * q, l, 0.26 * q); if (o.quoins & 2) g.fillRect(X + wp - l, hp - (y + 0.28) * q, l, 0.26 * q);
  }
  for (const y of (o.bands || [])) { g.fillStyle = o.stone || '#e8dfcc'; g.fillRect(X, hp - (y + 0.05) * q, wp, 0.1 * q); }
  g.restore();
}
function bld_openPath(g, q, X, H, w) {
  const l = X + (w.s - w.w / 2) * q, rgt = X + (w.s + w.w / 2) * q, bot = (H - w.bot) * q;
  g.beginPath(); g.moveTo(l, bot);
  if (w.arch) { for (const p of bld_archPts(w.s, w.spring, w.w / 2, w.top - w.spring, 12)) g.lineTo(X + p[0] * q, (H - p[1]) * q); } else { g.lineTo(l, (H - w.top) * q); g.lineTo(rgt, (H - w.top) * q); }
  g.lineTo(rgt, bot); g.closePath();
}
function bld_paintWin(g, q, X, H, w, o) {
  const l = X + (w.s - w.w / 2) * q, wp = w.w * q, top = (H - w.top) * q, bot = (H - w.bot) * q, hp = bot - top;
  const sg = g.createLinearGradient(0, bot, 0, bot + 0.8 * q); sg.addColorStop(0, 'rgba(70,50,36,.26)'); sg.addColorStop(1, 'rgba(70,50,36,0)'); g.fillStyle = sg; g.fillRect(l - 2, bot, wp + 4, 0.8 * q);
  if (w.kind === 'gothic') { g.fillStyle = o.stone; g.fillRect(l - 0.13 * q, top - 0.13 * q, wp + 0.26 * q, hp + 0.13 * q); g.strokeStyle = 'rgba(90,70,50,.35)'; g.lineWidth = 1.5; g.strokeRect(l - 0.13 * q, top - 0.13 * q, wp + 0.26 * q, hp + 0.13 * q); }
  bld_openPath(g, q, X, H, w); g.strokeStyle = o.stone; g.lineWidth = 0.15 * q; g.lineJoin = 'round'; g.stroke();
  g.save(); bld_openPath(g, q, X, H, w); g.clip();
  const gl = g.createLinearGradient(0, top, 0, bot);
  if (w.lit) { gl.addColorStop(0, '#ffe7a8'); gl.addColorStop(1, '#f2a548'); } else { gl.addColorStop(0, '#46505f'); gl.addColorStop(1, '#22252e'); }
  g.fillStyle = gl; g.fillRect(l, top, wp, hp);
  if (!w.lit) {
    g.fillStyle = 'rgba(190,215,225,.16)'; g.beginPath(); g.moveTo(l, top + hp * .15); g.lineTo(l + wp, top - hp * .2); g.lineTo(l + wp, top + hp * .12); g.lineTo(l, top + hp * .5); g.fill();
    if (w.curtain) { g.fillStyle = 'rgba(238,228,206,.62)'; g.beginPath(); g.moveTo(l, top); g.lineTo(l + wp * .5, top); g.quadraticCurveTo(l + wp * .12, top + hp * .45, l, top + hp * .8); g.fill(); g.beginPath(); g.moveTo(l + wp, top); g.lineTo(l + wp * .5, top); g.quadraticCurveTo(l + wp * .88, top + hp * .45, l + wp, top + hp * .8); g.fill(); }
  }
  g.fillStyle = w.lit ? '#6a4326' : o.frame; const bar = Math.max(2, 0.035 * q);
  if (w.kind === 'grille' || w.kind === 'small') { g.fillStyle = 'rgba(24,22,22,.9)'; for (let x = 0.12 * q; x < wp; x += 0.14 * q) g.fillRect(l + x - 1, top, 2, hp); for (let y = 0.14 * q; y < hp; y += 0.2 * q) g.fillRect(l, top + y - 1, wp, 2); }
  else { g.fillRect(l + wp / 2 - bar / 2, top, bar, hp); if (w.arch) g.fillRect(l, (H - w.spring) * q - bar / 2, wp, bar); for (let y = w.arch ? (H - w.spring) * q + hp * 0.3 : top + hp * (w.top - w.bot > 1.25 ? 0.3 : 0.42); y < bot - 6; y += hp * 0.34) g.fillRect(l, y - bar / 2, wp, bar); }
  g.fillStyle = 'rgba(0,0,0,.38)'; g.fillRect(l, top, wp, 0.07 * q); g.fillStyle = 'rgba(0,0,0,.24)'; g.fillRect(l, top, 0.05 * q, hp);
  g.restore();
}
function bld_paintDoor(g, q, X, H, dr, o) {
  const l = X + (dr.s - dr.w / 2) * q, wp = dr.w * q, top = (H - dr.h) * q, bot = H * q, hp = dr.h * q;
  const w = { s: dr.s, w: dr.w, bot: 0, top: dr.top, spring: dr.h, arch: dr.arch };
  bld_openPath(g, q, X, H, w); g.strokeStyle = o.stone; g.lineWidth = 0.2 * q; g.lineJoin = 'round'; g.stroke();
  g.save(); bld_openPath(g, q, X, H, w); g.clip();
  g.fillStyle = '#1f2026'; g.fillRect(l, (H - dr.top) * q, wp, bot);
  if (dr.arch) { g.strokeStyle = dr.lit ? '#f4b35a' : '#5d6470'; g.lineWidth = 2; for (let i = 1; i < 6; i++) { const a = Math.PI * i / 6; g.beginPath(); g.moveTo(l + wp / 2, top); g.lineTo(l + wp / 2 - Math.cos(a) * wp, top - Math.sin(a) * wp); g.stroke(); } }
  g.fillStyle = dr.col; g.fillRect(l, top, wp, hp);
  g.fillStyle = 'rgba(0,0,0,.2)'; for (let x = 0.14 * q; x < wp - 2; x += 0.14 * q) g.fillRect(l + x, top, 1.5, hp);
  if (dr.barn) { g.strokeStyle = 'rgba(30,20,12,.55)'; g.lineWidth = 0.07 * q; g.beginPath(); g.moveTo(l, top + 0.12 * q); g.lineTo(l + wp, top + 0.12 * q); g.moveTo(l, bot - 0.2 * q); g.lineTo(l + wp, bot - 0.2 * q); g.moveTo(l, bot - 0.2 * q); g.lineTo(l + wp / 2, top + 0.12 * q); g.lineTo(l + wp, bot - 0.2 * q); g.stroke(); }
  else { g.strokeStyle = 'rgba(255,240,210,.16)'; g.lineWidth = 2; const two = dr.w >= 1, n = two ? 2 : 1; for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) g.strokeRect(l + (i + 0.16) * wp / n, top + (k ? 0.55 : 0.1) * hp, wp / n * 0.68, hp * (k ? 0.36 : 0.36)); }
  if (dr.w >= 1) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(l + wp / 2 - 1.5, top, 3, hp); }
  g.fillStyle = '#d8b24a'; g.fillRect(l + wp * (dr.w >= 1 ? 0.5 : 0.82) - 0.09 * q, top + hp * 0.5, 0.045 * q, 0.07 * q); if (dr.w >= 1) g.fillRect(l + wp * 0.5 + 0.045 * q, top + hp * 0.5, 0.045 * q, 0.07 * q);
  g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(l, top, wp, 0.09 * q); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(l, top, 0.06 * q, hp);
  const kg = g.createLinearGradient(0, bot - 0.35 * q, 0, bot); kg.addColorStop(0, 'rgba(30,24,16,0)'); kg.addColorStop(1, 'rgba(30,24,16,.5)'); g.fillStyle = kg; g.fillRect(l, bot - 0.35 * q, wp, 0.35 * q);
  g.restore();
}
// the old one-face texture, kept for anything that still asks for it
function facadeTex(wu, hu, base, o = {}) {
  const q = 64, r = mulberry32(bld_hash(wu, hu, 3));
  return canvasTex(Math.round(wu * q), Math.round(hu * q), (g) => {
    bld_stucco(g, q, 0, wu, hu, base, r);
    for (const w of (o.windows || [])) bld_paintWin(g, q, 0, hu, { s: w.x, w: w.w, bot: w.y, top: w.y + w.h, kind: 'rect' }, { stone: '#e8dfcc', frame: '#efe7d6' });
    for (const k of (o.doors || [])) bld_paintDoor(g, q, 0, hu, { s: k.x, w: k.w, h: k.h, top: k.h, col: '#4a3324' }, { stone: '#e8dfcc' });
  });
}
function bld_style(d, seed) {
  const W = d.x1 - d.x0, D = d.z1 - d.z0, nw = (d.windows || []).length, drs = d.doors || [];
  if (d.h >= 6.8 && W <= 4.6) return 'tower';
  if (W >= 9 || nw >= 9) return 'palazzo';
  if ((!nw && !drs.length && D >= 2.2 * W) || (d.h <= 2.8 && drs.some(k => k.w >= 1.3))) return 'warehouse';
  if (drs.length && (d.sign || drs.length > 1 || drs.some(k => k.w >= 1) || seed % 5 < 2)) return 'shop';
  return 'house';
}
// rows and columns for automatic windows on a face `Wd` wide
function bld_grid(Wd, H, style) {
  const nf = clamp(Math.round((H - 0.7) / 2.2), 1, 4), fh = (H - 0.5) / nf, rows = [], cols = [];
  for (let k = 0; k < nf; k++) {
    const wh = style === 'warehouse' ? 0.5 : clamp(Math.min(1.05, fh - 1.15), 0.5, 1.1), y = k * fh + (style === 'warehouse' ? fh - 1.0 : clamp((fh - wh) * 0.55, 0.6, 1.2));
    if (y > 0.5 && y + wh < H - 0.5) rows.push({ y, h: wh, w: style === 'warehouse' ? 0.6 : style === 'tower' ? 0.5 : 0.6 });
  }
  const n = Math.max(1, Math.floor((Wd - 0.3) / (style === 'warehouse' ? 2.4 : 1.7)));
  if (Wd >= 1.3) for (let i = 0; i < n; i++) cols.push((i + 0.5) * Wd / n);
  return { rows, cols };
}
function buildingLook(d) {
  const { x0, x1, z0, z1, h } = d, W = x1 - x0, D = z1 - z0, H = h;
  const seed = bld_hash(x0, z0, d.seed), rnd = mulberry32(seed), rr = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length) % a.length];
  const style = d.style || bld_style(d, seed), wall = d.wall || '#d9b98c', flat = d.roof === 'flat';
  const stone = d.trim || (style === 'palazzo' ? '#efe8d8' : pick(['#e8dfcc', '#e4d9c4', '#ece4d2'])), plinth = bld_mix(stone, '#8f8676', 0.3), cornice = bld_mix(wall, '#fff3dc', 0.6);
  const shut = d.shutter || pick(['#3f6b52', '#4f6b58', '#7a3b2e', '#3f5f6a', '#5d6f55', '#6b4a3a', '#2f5a5a']);
  const frame = pick(['#efe7d6', '#efe7d6', '#e2d6bd', '#6e4a30']);
  const sky = (L && L.sky) || 'day', litShare = sky === 'night' ? (d.lit === undefined ? 0.5 : d.lit) : sky === 'dusk' ? (d.lit === undefined ? 0.2 : d.lit * 0.4) : 0;
  const T = bld_merge(), G = bld_merge();
  // a box on a face: s = distance along the face from its left end (seen from outside), p = how far it stands out
  const fbox = (side, sa, sb, ya, yb, pa, pb, col, skip = '') => side === 's' ? T.box(x0 + sa, x0 + sb, ya, yb, z1 + pa, z1 + pb, col, 'n' + skip) : side === 'e' ? T.box(x1 + pa, x1 + pb, ya, yb, z1 - sb, z1 - sa, col, 'w' + skip) : T.box(x0 - pb, x0 - pa, ya, yb, z0 + sa, z0 + sb, col, 'e' + skip);
  const fquad = (B, side, sa, sb, ya, yb, p, col) => side === 's' ? B.quad([x0 + sa, ya, z1 + p], [x0 + sb, ya, z1 + p], [x0 + sb, yb, z1 + p], [x0 + sa, yb, z1 + p], col) : side === 'e' ? B.quad([x1 + p, ya, z1 - sa], [x1 + p, ya, z1 - sb], [x1 + p, yb, z1 - sb], [x1 + p, yb, z1 - sa], col) : B.quad([x0 - p, ya, z0 + sa], [x0 - p, ya, z0 + sb], [x0 - p, yb, z0 + sb], [x0 - p, yb, z0 + sa], col);
  const glowCol = () => pick(['#ffd27a', '#ffc86a', '#ffe2a0', '#ffb95e']);

  // ---------- plan the south face ----------
  const wins = (d.windows || []).map(w => ({ s: w.x, y: w.y, w: w.w, h: w.h }));
  const doors = (d.doors || []).map(k => ({ s: k.x, w: k.w, h: k.h, top: k.h }));
  const lvlRows = []; for (const w of wins) { const r = lvlRows.find(r => Math.abs(r.y - w.y) < 0.5); if (r) { r.n++; r.top = Math.max(r.top, w.y + w.h); } else lvlRows.push({ y: w.y, h: w.h, w: w.w, top: w.y + w.h, n: 1 }); }
  const gridS = bld_grid(W, H, style);
  if (d.auto !== false) {
    const cols = wins.length ? [...new Set(wins.map(w => Math.round(w.s * 20) / 20))] : gridS.cols;
    for (const r of gridS.rows) {
      if (lvlRows.some(q => q.y < r.y + r.h + 0.55 && q.top > r.y - 0.55) || doors.some(k => k.h > r.y - 0.4)) continue;
      const fr = bld_free(d, 's', r.y + 0.3);
      for (const s of cols) if (s > 0.5 && s < W - 0.5 && bld_in(fr, x0 + s - 0.4) && bld_in(fr, x0 + s + 0.4) && (style === 'warehouse' || cols.length < 3 || rnd() > 0.1)) wins.push({ s, y: r.y, w: r.w, h: r.h, auto: true });
    }
  }
  const rowYs = [...new Set(wins.map(w => w.y))].sort((a, b) => a - b), topRowY = rowYs.length ? rowYs[rowYs.length - 1] : 0;
  const grand = d.arches === 'none' ? 0 : d.arches === 'gothic' ? 2 : d.arches === 'round' ? 1 : style === 'palazzo' ? 2 : style === 'tower' ? 1 : (style !== 'warehouse' && h >= 5 && seed % 3 === 0) ? 1 : 0;
  const blockAbove = (s, hw, y) => { let lim = H - 0.42; for (const w of wins) if (w.y > y && Math.abs(w.s - s) < hw + w.w / 2 + 0.25) lim = Math.min(lim, w.y - 0.3 - (w.drop || 0)); return lim; };
  for (const w of wins) {
    const isTop = Math.abs(w.y - topRowY) < 0.5 && w.y >= 2.2;
    w.kind = (w.h < 0.75 || w.w > w.h * 1.05 || style === 'warehouse') ? 'small' : grand === 2 ? (isTop ? 'gothic' : w.y < 2 ? 'grille' : 'round') : grand === 1 ? ((isTop || style === 'tower') && w.y >= 2 ? 'round' : 'rect') : 'rect';
    w.bot = w.y; w.top = w.y + w.h;
  }
  // balconies first (they lengthen a window downwards), then arches (they lengthen it upwards)
  for (const w of wins) {
    const isTop = Math.abs(w.y - topRowY) < 0.5, mid = Math.abs(w.s - W / 2) < 0.9;
    const want = d.balcony === false ? false : w.kind === 'small' || w.y < 2.5 ? false : d.balcony === true ? isTop : w.kind === 'gothic' ? true : (isTop && style !== 'warehouse' && (mid ? seed % 4 < 2 : seed % 11 === 0));
    if (!want) continue;
    let below = 2.1; for (const o of wins) if (o !== w && o.y < w.y && Math.abs(o.s - w.s) < (w.w + o.w) / 2 + 0.3) below = Math.max(below, o.y + o.h + 0.45); for (const k of doors) if (Math.abs(k.s - w.s) < (w.w + k.w) / 2 + 0.3) below = Math.max(below, k.h + 0.6);
    const drop = Math.min(0.6, w.y - 0.25 - below), bw = w.w / 2 + 0.24;
    if (drop < 0.2 || w.s - bw < 0.05 || w.s + bw > W - 0.05 || !bld_clear(d, x0 + w.s - bw, x0 + w.s + bw, w.y - drop - 0.2, w.y + 0.5)) continue;
    w.balc = true; w.drop = drop; w.bot = w.y - drop;
  }
  for (const w of wins) if (w.kind === 'round' || w.kind === 'gothic') {
    const lim = blockAbove(w.s, w.w / 2, w.y), g = w.kind === 'gothic', top = Math.min(w.y + w.h + (g ? 0.5 : 0.28) * w.w, lim);
    if (top < w.y + w.h - 0.02) { w.kind = 'rect'; continue; }
    w.top = top; w.arch = true; w.spring = top - Math.min((g ? 0.85 : 0.5) * w.w, (top - w.bot) * 0.6);
  }
  for (const k of doors) {
    k.col = style === 'warehouse' ? pick(['#5b6a70', '#6a5a44', '#4d5d52']) : pick(['#3d4f3a', '#6b2f25', '#4a3324', '#2f4858', '#5a4630', '#4a3324']);
    k.barn = style === 'warehouse' && k.w >= 1.2;
    const lim = blockAbove(k.s, k.w / 2, k.h - 0.01), rise = k.w * 0.45;
    if ((style === 'palazzo' || style === 'tower' || (style === 'house' && seed % 3 === 1)) && k.h + rise + 0.2 < Math.min(lim, H - 0.6) && !k.barn) { k.arch = true; k.top = k.h + rise; }
  }
  // shutters: open flat, ajar, one leaf shut, or shut
  for (const w of wins) {
    w.lit = litShare > 0 && rnd() < litShare; w.curtain = rnd() < 0.3;
    if (w.kind !== 'rect') continue;
    const lw = w.w / 2; let roomL = w.s - w.w / 2 - 0.06, roomR = W - (w.s + w.w / 2) - 0.06;
    for (const o of wins) if (o !== w && o.bot < w.top && o.top > w.bot) { const g = Math.abs(o.s - w.s) - (o.w + w.w) / 2, share = o.kind === 'rect' ? g / 2 : g - 0.12; if (o.s < w.s) roomL = Math.min(roomL, share); else roomR = Math.min(roomR, share); }
    for (const k of doors) if (k.top + 0.15 > w.bot) { const g = Math.abs(k.s - w.s) - (k.w + w.w) / 2 - 0.16; if (k.s < w.s) roomL = Math.min(roomL, g); else roomR = Math.min(roomR, g); }
    const fits = Math.min(roomL, roomR) >= lw + 0.07, t = rnd();
    w.sh = w.balc ? (fits ? 'flat' : null) : !fits ? (t < 0.45 && !w.lit ? 'shut' : null) : w.lit ? (t < 0.7 ? 'flat' : 'ajar') : t < 0.5 ? 'flat' : t < 0.72 ? 'ajar' : t < 0.85 ? 'half' : 'shut';
    w.ang = [rr(0.35, 1.2), rr(0.35, 1.2)]; w.fbox = !w.balc && w.sh !== 'shut' && w.y > 0.9 && rnd() < 0.3;
  }
  // string courses just under the sills of the upper rows
  const bands = [];
  if (style === 'palazzo' || style === 'tower' || seed % 5 < 2) for (const y of rowYs) { const by = Math.min(...wins.filter(w => w.y === y).map(w => w.bot)) - 0.2; if (by > 2 && !bands.some(b => Math.abs(b - by) < 0.8)) bands.push(by); }
  if (flat || style === 'tower') { if (H > 4 && !bands.some(b => b > H - 1.3)) bands.push(H - 0.75); }

  // ---------- plan the east and west faces (always automatic) ----------
  const sides = [];
  if (D >= 1.3) for (const side of ['e', 'w']) {
    const gr = bld_grid(D, H, style), rows = (lvlRows.length && style !== 'warehouse') ? lvlRows.filter(r => r.h >= 0.75).map(r => ({ y: r.y, h: r.h, w: Math.min(r.w, 0.65) })) : gr.rows, list = [];
    for (const r of (rows.length ? rows : gr.rows)) {
      const fr = bld_free(d, side, r.y + 0.3);
      for (const s of gr.cols) {
        const zc = side === 'e' ? z1 - s : z0 + s;
        if (!bld_in(fr, zc - 0.45) || !bld_in(fr, zc + 0.45) || rnd() < 0.18) continue;
        const t = rnd(); list.push({ s, y: r.y, w: r.w, h: r.h, bot: r.y, top: r.y + r.h, kind: style === 'warehouse' ? 'small' : 'rect', sh: style === 'warehouse' ? null : (gr.cols.length > 1 && D / gr.cols.length < r.w * 2 + 0.3) ? null : t < 0.6 ? 'flat' : t < 0.8 ? 'shut' : 'flat', lit: litShare > 0 && rnd() < litShare * 0.8, curtain: rnd() < 0.3 });
      }
    }
    sides.push({ side, list });
  }

  // ---------- walls: one atlas texture (south | east | west | plain strip for the north) ----------
  const TW = W + 2 * D + 0.25, q = Math.max(24, Math.min(64, Math.floor(2040 / TW))), po = { stone, frame, plinth, quoins: 0, bands };
  const tex = canvasTex(Math.ceil(TW * q), Math.ceil(H * q), (g) => {
    const quo = style === 'palazzo' || style === 'tower';
    bld_stucco(g, q, 0, W, H, wall, rnd, { ...po, quoins: quo ? 3 : 0, brick: style === 'warehouse' });
    bld_stucco(g, q, W * q, D, H, wall, rnd, { ...po, quoins: quo ? 1 : 0, brick: style === 'warehouse' });
    bld_stucco(g, q, (W + D) * q, D, H, wall, rnd, { ...po, quoins: quo ? 2 : 0, brick: style === 'warehouse' });
    g.fillStyle = wall; g.fillRect((W + 2 * D) * q, 0, 0.25 * q + 2, H * q);
    for (const w of wins) if (!(w.sh === 'shut')) bld_paintWin(g, q, 0, H, w, po); else bld_paintWin(g, q, 0, H, { ...w, lit: false }, po);
    for (const k of doors) bld_paintDoor(g, q, 0, H, k, po);
    sides.forEach((sd, i) => { for (const w of sd.list) bld_paintWin(g, q, (W + D * i) * q, H, w, po); });
  });
  const wm = bld_merge(), cw = [1, 1, 1], u1 = W / TW, u2 = (W + D) / TW, u3 = (W + 2 * D) / TW, u4 = (W + 2 * D + 0.1) / TW, u5 = (W + 2 * D + 0.2) / TW, V1 = H * q / Math.ceil(H * q), vb = 1 - V1;
  wm.quad([x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1], cw, [[0, vb], [u1, vb], [u1, 1], [0, 1]]);
  wm.quad([x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, h, z1], cw, [[u1, vb], [u2, vb], [u2, 1], [u1, 1]]);
  wm.quad([x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0], cw, [[u2, vb], [u3, vb], [u3, 1], [u2, 1]]);
  wm.quad([x1, 0, z0], [x0, 0, z0], [x0, h, z0], [x1, h, z0], cw, [[u4, vb], [u5, vb], [u5, 1], [u4, 1]]);
  wm.mesh(M('#ffffff', { map: tex, flatShading: false }), true);

  // ---------- trim on the south face ----------
  const zf = z1;
  for (const w of wins) {
    const s = w.s, hw = w.w / 2, xc = x0 + s, sp = w.arch ? w.spring : w.top;
    if (w.kind !== 'small') { fbox('s', s - hw - 0.06, s - hw, w.bot, sp, 0, 0.05, stone, 'tb'); fbox('s', s + hw, s + hw + 0.06, w.bot, sp, 0, 0.05, stone, 'tb'); }
    if (w.arch) { T.arch(bld_archPts(xc, w.spring, hw, w.top - w.spring, w.kind === 'gothic' ? 6 : 6), zf, 0.06, 0.08, stone); if (w.kind === 'round') T.box(xc - 0.05, xc + 0.05, w.top - 0.02, w.top + 0.13, zf, zf + 0.09, stone, 'n'); }
    else fbox('s', s - hw - 0.09, s + hw + 0.09, w.top, w.top + (w.kind === 'grille' ? 0.12 : 0.08), 0, 0.07, stone);
    if (!w.balc) fbox('s', s - hw - 0.11, s + hw + 0.11, w.bot - 0.08, w.bot, 0, 0.11, stone);
    else {
      const bw = hw + 0.24, yb = w.bot, iron = style !== 'palazzo' && seed % 2 === 0, rc = iron ? '#34343a' : stone;
      fbox('s', s - bw, s + bw, yb - 0.08, yb, 0, 0.29, stone); fbox('s', s - bw + 0.06, s - bw + 0.13, yb - 0.22, yb - 0.08, 0, 0.2, stone, 't'); fbox('s', s + bw - 0.13, s + bw - 0.06, yb - 0.22, yb - 0.08, 0, 0.2, stone, 't');
      const n = Math.max(3, Math.round(bw * 2 / 0.16)), th = iron ? 0.02 : 0.035;
      for (let i = 0; i <= n; i++) { const bx = s - bw + 0.03 + (bw * 2 - 0.06) * i / n; fbox('s', bx - th, bx + th, yb, yb + 0.4, 0.23, 0.23 + th * 2, rc, 'tb'); }
      for (const e of [-1, 1]) fbox('s', s + e * (bw - 0.035) - th, s + e * (bw - 0.035) + th, yb, yb + 0.4, 0.1, 0.1 + th * 2, rc, 'tb');
      fbox('s', s - bw, s + bw, yb + 0.4, yb + 0.46, 0.21, 0.29, rc); fbox('s', s - bw, s - bw + 0.07, yb + 0.4, yb + 0.46, 0, 0.21, rc, 's'); fbox('s', s + bw - 0.07, s + bw, yb + 0.4, yb + 0.46, 0, 0.21, rc, 's');
    }
    if (w.sh) {
      const lw = hw, c1 = bld_mix(shut, '#000000', rr(0, 0.12)), c2 = bld_mix(shut, '#fff2d8', rr(0, 0.12));
      for (const e of [-1, 1]) {
        const col = e < 0 ? c1 : c2, shutLeaf = w.sh === 'shut' || (w.sh === 'half' && e > 0);
        if (shutLeaf) fbox('s', e < 0 ? s - hw : s + 0.008, e < 0 ? s - 0.008 : s + hw, w.bot + 0.01, w.top - 0.01, 0.02, 0.055, col);
        else if (w.sh === 'flat' || (w.sh === 'half')) fbox('s', e < 0 ? s - hw - 0.07 - lw : s + hw + 0.07, e < 0 ? s - hw - 0.07 : s + hw + 0.07 + lw, w.bot, w.top, 0.012, 0.047, col);
        else {
          const a = Math.min(w.ang[e < 0 ? 0 : 1], Math.asin(Math.min(1, 0.2 / lw))), c = e * Math.cos(a), sn = Math.sin(a), hx = xc + e * (hw + 0.045), hz = zf + 0.05;
          T.xf = p => [hx + p[0] * c - p[2] * sn, p[1], hz + p[0] * sn + p[2] * c];
          T.box(0, lw, w.bot, w.top, e < 0 ? -0.035 : 0, e < 0 ? 0 : 0.035, col); T.xf = null;
        }
      }
    }
    if (w.fbox && bld_clear(d, xc - hw - 0.1, xc + hw + 0.1, w.bot - 0.1, w.bot + 0.35)) {
      fbox('s', s - hw - 0.04, s + hw + 0.04, w.bot, w.bot + 0.11, 0.03, 0.2, pick(['#a85a3c', '#8a5a3a', '#b86a48']), 'b'); fbox('s', s - hw - 0.02, s + hw + 0.02, w.bot + 0.11, w.bot + 0.2, 0.04, 0.2, pick(['#4e7a48', '#5c8a4c', '#3f6b40']), 'b');
      const fc = pick(['#d8433a', '#e88aa0', '#f4efe6', '#e9c46a', '#c0448a']);
      for (let i = 0, n = 3 + (w.w > 0.65 ? 1 : 0); i < n; i++) { const fx = s - hw + 0.03 + (w.w - 0.06) * (i + 0.5) / n + rr(-0.03, 0.03), fp = rr(0.07, 0.17); fbox('s', fx - 0.045, fx + 0.045, w.bot + 0.18, w.bot + 0.27, fp - 0.04, fp + 0.05, fc, 'b'); }
    }
    if (w.lit && w.sh !== 'shut') {
      const gc = glowCol(), yt = w.arch ? w.spring : w.top, hh = yt - w.bot, n = hh > 1.25 ? 3 : 2, in1 = 0.035;
      for (let i = 0; i < n; i++) for (const e of [-1, 1]) fquad(G, 's', e < 0 ? s - hw + in1 : s + 0.025, e < 0 ? s - 0.025 : s + hw - in1, w.bot + hh * i / n + 0.03, w.bot + hh * (i + 1) / n - 0.02, 0.014, gc);
      if (w.arch) { const pts = bld_archPts(xc, w.spring + 0.03, hw - in1, w.top - w.spring - 0.06, 8); for (let i = 0; i < pts.length - 1; i++) G.tri([xc, w.spring + 0.03, zf + 0.014], [pts[i + 1][0], pts[i + 1][1], zf + 0.014], [pts[i][0], pts[i][1], zf + 0.014], gc); }
    }
  }
  const signCol = typeof d.sign === 'string' ? d.sign : pick(['#2f4d3c', '#6b2a22', '#243a52', '#3a3028', '#5a3d6b']);
  let signed = false;
  doors.forEach((k, i) => {
    const s = k.s, hw = k.w / 2, xc = x0 + s;
    fbox('s', s - hw - 0.1, s - hw, 0, k.h, 0, 0.07, stone, 'b'); fbox('s', s + hw, s + hw + 0.1, 0, k.h, 0, 0.07, stone, 'b');
    if (k.arch) { T.arch(bld_archPts(xc, k.h, hw + 0.02, k.top - k.h, 6), zf, 0.07, 0.1, stone); T.box(xc - 0.07, xc + 0.07, k.top - 0.02, k.top + 0.16, zf, zf + 0.1, stone, 'n'); fbox('s', s - hw - 0.13, s - hw + 0.02, k.h - 0.04, k.h + 0.05, 0, 0.09, stone); fbox('s', s + hw - 0.02, s + hw + 0.13, k.h - 0.04, k.h + 0.05, 0, 0.09, stone); }
    else fbox('s', s - hw - 0.14, s + hw + 0.14, k.h, k.h + 0.13, 0, 0.1, stone);
    fbox('s', s - hw - 0.2, s + hw + 0.2, 0, 0.07, 0, 0.27, plinth, 'b');
    // shop sign over the door and a lantern beside it
    if (d.sign === false || !(style === 'shop' || d.sign) || (signed && (i % 2 || doors.length < 3))) return;
    const bw = clamp(k.w + 0.5, 1.2, 1.8) / 2, ya = k.top + 0.2, yb = ya + 0.32;
    if (s - bw > 0.08 && s + bw < W - 0.08 && yb < H - 0.45 && !wins.some(w => w.bot - 0.14 < yb && w.top + 0.14 > ya && Math.abs(w.s - s) < bw + w.w / 2 + 0.2) && bld_clear(d, xc - bw, xc + bw, ya, yb)) {
      signed = true;
      fbox('s', s - bw, s + bw, ya, yb, 0, 0.05, signCol); fquad(T, 's', s - bw + 0.04, s + bw - 0.04, ya + 0.035, ya + 0.055, 0.053, '#d8b24a'); fquad(T, 's', s - bw + 0.04, s + bw - 0.04, yb - 0.055, yb - 0.035, 0.053, '#d8b24a');
      for (let x = s - bw + 0.14; x < s + bw - 0.2;) { const lw2 = rr(0.05, 0.11); fquad(T, 's', x, x + lw2, ya + 0.1, yb - 0.1 - (rnd() < 0.3 ? 0.04 : 0), 0.054, '#efe2b8'); x += lw2 + (rnd() < 0.2 ? 0.1 : 0.035); }
    }
    for (const e of (seed % 2 ? [1, -1] : [-1, 1])) {
      const ls = s + e * (hw + 0.36), ly = Math.min(2.25, H - 1.0);
      if (ls < 0.25 || ls > W - 0.25 || ly < k.h * 0.8 || wins.some(w => w.bot - 0.2 < ly + 0.3 && w.top + 0.1 > ly - 0.2 && Math.abs(w.s - ls) < w.w * (w.sh && w.sh !== 'shut' ? 1 : 0.5) + 0.22) || doors.some(o => o !== k && Math.abs(o.s - ls) < o.w / 2 + 0.2) || !bld_clear(d, x0 + ls - 0.15, x0 + ls + 0.15, ly - 0.25, ly + 0.3)) continue;
      fbox('s', ls - 0.015, ls + 0.015, ly + 0.2, ly + 0.23, 0, 0.26, '#2e2e34'); fbox('s', ls - 0.015, ls + 0.015, ly + 0.02, ly + 0.2, 0, 0.03, '#2e2e34');
      fbox('s', ls - 0.07, ls + 0.07, ly + 0.14, ly + 0.17, 0.13, 0.27, '#2e2e34'); fbox('s', ls - 0.05, ls + 0.05, ly - 0.02, ly + 0.14, 0.15, 0.25, litShare ? '#ffd27a' : '#f0e2b0', 't'); fbox('s', ls - 0.06, ls + 0.06, ly - 0.05, ly - 0.02, 0.14, 0.26, '#2e2e34');
      if (litShare) G.box(x0 + ls - 0.056, x0 + ls + 0.056, ly - 0.015, ly + 0.135, zf + 0.144, zf + 0.256, '#ffd98a', 'tb');
      break;
    }
  });
  // ---------- trim on the east and west faces ----------
  for (const sd of sides) for (const w of sd.list) {
    const s = w.s, hw = w.w / 2;
    fbox(sd.side, s - hw - 0.1, s + hw + 0.1, w.bot - 0.07, w.bot, 0, 0.09, stone); fbox(sd.side, s - hw - 0.07, s + hw + 0.07, w.top, w.top + 0.07, 0, 0.05, stone);
    if (w.sh === 'shut') { fbox(sd.side, s - hw, s - 0.008, w.bot, w.top, 0.015, 0.045, shut); fbox(sd.side, s + 0.008, s + hw, w.bot, w.top, 0.015, 0.045, bld_mix(shut, '#fff2d8', 0.08)); }
    else if (w.sh) { fbox(sd.side, s - hw * 2 - 0.05, s - hw - 0.05, w.bot, w.top, 0.01, 0.045, shut); fbox(sd.side, s + hw + 0.05, s + hw * 2 + 0.05, w.bot, w.top, 0.01, 0.045, bld_mix(shut, '#000000', 0.08)); }
    if (w.lit && w.sh !== 'shut') { const gc = glowCol(); fquad(G, sd.side, s - hw + 0.03, s - 0.025, w.bot + 0.03, w.top - 0.03, 0.014, gc); fquad(G, sd.side, s + 0.025, s + hw - 0.03, w.bot + 0.03, w.top - 0.03, 0.014, gc); }
  }
  // ---------- base course, string courses and cornice, only where no neighbour stands against the wall ----------
  const edge = (side, y) => bld_free(d, side, y).map(([a, b]) => side === 's' ? [a - x0, b - x0] : side === 'e' ? [z1 - b, z1 - a] : [a - z0, b - z0]);
  for (const side of ['s', 'e', 'w']) {
    let iv = edge(side, 0.35); if (side === 's') for (const k of doors) iv = bld_cut(iv, k.s - k.w / 2 - 0.1, k.s + k.w / 2 + 0.1);
    for (const [a, b] of iv) fbox(side, a, b, 0, 0.3, 0, 0.05, plinth, 'b');
    for (const by of bands) {
      let bv = edge(side, by + 0.1); const list = side === 's' ? wins.concat(doors.map(k => ({ s: k.s, w: k.w + 0.2, bot: 0, top: k.top + 0.15 }))) : (sides.find(q => q.side === side) || { list: [] }).list;
      for (const w of list) if (w.bot - 0.12 < by + 0.05 && w.top + 0.14 > by - 0.05) bv = bld_cut(bv, w.s - w.w / 2 - (w.balc ? 0.26 : 0.13), w.s + w.w / 2 + (w.balc ? 0.26 : 0.13));
      for (const [a, b] of bv) fbox(side, a, b, by - 0.045, by + 0.045, 0, 0.05, stone);
    }
    for (const [a, b] of edge(side, h - 0.3)) {
      fbox(side, a, b, h - 0.27, h - (flat ? 0.02 : 0.07), 0, flat ? 0.1 : 0.09, cornice, flat ? '' : 't');
      if (style === 'palazzo' || style === 'tower') { fbox(side, a, b, h - 0.4, h - 0.27, 0, 0.045, stone, 't'); if (side === 's') for (let x = a + 0.1; x < b - 0.12; x += 0.3) fbox(side, x, x + 0.12, h - 0.5, h - 0.4, 0, 0.06, stone, 't'); }
    }
  }

  // ---------- roof ----------
  const ax = d.ridge === 'x' || d.ridge === 'z' ? d.ridge : (Math.abs(W - D) < 0.6 ? (seed % 2 ? 'x' : 'z') : W > D ? 'x' : 'z');    // the way the ridge runs
  const run = ax === 'x' ? W : D, nR = Math.floor(run / 0.25), off = (run - nR * 0.25) / 2;
  const Rf = bld_merge(flat ? p => [(p[0] - x0) / 4, (p[2] - z0) / 4] : ax === 'x' ? p => [(p[0] - x0 - off) / 4, (p[2] - z0) / 4] : p => [(p[2] - z0 - off) / 4, (p[0] - x0) / 4]);
  const tint = d.tiles || (flat ? pick(['#ffffff', '#f4ead8', '#efe6dc']) : pick(['#ffffff', '#fff0e0', '#f3dccc', '#ffe6d0', '#ecd9cf', '#fff6ea']));
  const tA = bld_rgb(tint), mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k], tB = mul(tA, 0.86), under = mul(tA, 0.36), fascia = mul(tA, 0.62);
  const fS = bld_free(d, 's', h - 0.3), fN = bld_free(d, 'n', h - 0.3), fE = bld_free(d, 'e', h - 0.3), fW = bld_free(d, 'w', h - 0.3);
  const ovS = flat ? 0 : ax === 'x' ? 0.2 : 0.1, ovN = ovS, ovE = flat ? 0 : ax === 'z' ? 0.2 : 0.1, ovW = ovE, th = 0.07;
  if (flat) Rf.quad([x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], tA);
  else if (ax === 'x') { const zm = (z0 + z1) / 2; Rf.quad([x0, h, z1], [x1, h, z1], [x1, h, zm], [x0, h, zm], tA); Rf.quad([x0, h, zm], [x1, h, zm], [x1, h, z0], [x0, h, z0], tB); }
  else { const xm = (x0 + x1) / 2; Rf.quad([x0, h, z1], [xm, h, z1], [xm, h, z0], [x0, h, z0], tA); Rf.quad([xm, h, z1], [x1, h, z1], [x1, h, z0], [xm, h, z0], tB); }
  if (!flat) {
    // eaves: the roof plane carries on past the wall, with a dark edge and soffit
    for (const [a, b] of fS) { const a2 = a <= x0 + 1e-3 && bld_in(fW, z1) ? a - ovW : a, b2 = b >= x1 - 1e-3 && bld_in(fE, z1) ? b + ovE : b; Rf.quad([a2, h, z1 + ovS], [b2, h, z1 + ovS], [b2, h, z1], [a2, h, z1], tA); Rf.box(a2, b2, h - th, h, z1, z1 + ovS, fascia, 'nt'); Rf.quad([a2, h - th, z1], [b2, h - th, z1], [b2, h - th, z1 + ovS], [a2, h - th, z1 + ovS], under); }
    for (const [a, b] of fN) { const a2 = a <= x0 + 1e-3 && bld_in(fW, z0) ? a - ovW : a, b2 = b >= x1 - 1e-3 && bld_in(fE, z0) ? b + ovE : b; Rf.quad([a2, h, z0], [b2, h, z0], [b2, h, z0 - ovN], [a2, h, z0 - ovN], ax === 'x' ? tB : tA); Rf.box(a2, b2, h - th, h, z0 - ovN, z0, fascia, 'st'); }
    for (const [a, b] of fE) { Rf.quad([x1, h, b], [x1 + ovE, h, b], [x1 + ovE, h, a], [x1, h, a], ax === 'z' ? tB : tA); Rf.box(x1, x1 + ovE, h - th, h, a, b, fascia, 'wt'); }
    for (const [a, b] of fW) { Rf.quad([x0 - ovW, h, b], [x0, h, b], [x0, h, a], [x0 - ovW, h, a], tA); Rf.box(x0 - ovW, x0, h - th, h, a, b, fascia, 'et'); }
    // rolls of tiles across the whole roof, at right angles to the ridge
    for (let i = 0; i < nR; i++) {
      const c = (ax === 'x' ? x0 : z0) + off + (i + 0.5) * 0.25, k = 0.9 + rnd() * 0.2, lo = ax === 'x' ? z0 - (bld_in(fN, c) ? ovN : 0) : x0 - (bld_in(fW, c) ? ovW : 0), hi = ax === 'x' ? z1 + (bld_in(fS, c) ? ovS : 0) : x1 + (bld_in(fE, c) ? ovE : 0);
      Rf.prism(ax === 'x' ? 'z' : 'x', c, lo, hi, 0.085, h, 0.05, mul(tA, k), 0, 3, mul(tA, k * 0.9));
    }
    // verge tiles along the gable ends, and the ridge
    if (ax === 'x') { for (const [a, b] of fE) Rf.prism('z', x1 + ovE - 0.06, a - (bld_in(fN, x1) ? ovN : 0), b + (bld_in(fS, x1) ? ovS : 0), 0.07, h, 0.065, mul(tA, 1.08)); for (const [a, b] of fW) Rf.prism('z', x0 - ovW + 0.06, a - (bld_in(fN, x0) ? ovN : 0), b + (bld_in(fS, x0) ? ovS : 0), 0.07, h, 0.065, mul(tA, 1.08)); }
    else { for (const [a, b] of fS) Rf.prism('x', z1 + ovS - 0.06, a - (bld_in(fW, z1) ? ovW : 0), b + (bld_in(fE, z1) ? ovE : 0), 0.07, h, 0.065, mul(tA, 1.08)); for (const [a, b] of fN) Rf.prism('x', z0 - ovN + 0.06, a - (bld_in(fW, z0) ? ovW : 0), b + (bld_in(fE, z0) ? ovE : 0), 0.07, h, 0.065, mul(tA, 1.08)); }
    if (d.ridge !== false) { if (ax === 'x') Rf.prism('x', (z0 + z1) / 2, x0 + 0.04, x1 - 0.04, 0.12, h + 0.02, 0.06, mul(tA, 1.12), 0.045); else Rf.prism('z', (x0 + x1) / 2, z0 + 0.04, z1 - 0.04, 0.12, h + 0.02, 0.06, mul(tA, 1.12), 0.045); }
  } else {
    // stone terrace: a low parapet with a coping at the very edge
    const pc = mul(tA, 1.12);
    for (const [a, b] of fS) Rf.box(a, b, h - 0.02, h + 0.14, z1 - 0.13, z1 + 0.05, pc, 'b'); for (const [a, b] of fN) Rf.box(a, b, h - 0.02, h + 0.14, z0 - 0.05, z0 + 0.13, pc, 'b');
    for (const [a, b] of fE) Rf.box(x1 - 0.13, x1 + 0.05, h - 0.02, h + 0.14, a, b, pc, 'b'); for (const [a, b] of fW) Rf.box(x0 - 0.05, x0 + 0.13, h - 0.02, h + 0.14, a, b, pc, 'b');
  }
  Rf.mesh(bld_roofMat(flat), true);

  // ---------- rooftop extras: no collision, so few, thin, at most 1.0 high and only in the north third ----------
  if (d.extras !== false && W >= 3 && D >= 3) {
    const zn = z0 + 0.4, zs = z0 + D / 3 - 0.25, taken = [];
    const spot = (r, tries = 7) => { for (let i = 0; i < tries; i++) { const x = rr(x0 + 0.5 + r, x1 - 0.5 - r), z = zs - r > zn + r ? rr(zn + r, zs - r) : zn + r; if (z + r > z0 + D / 3 + 0.02) return null; if (!flat && d.ridge !== false && (ax === 'x' ? Math.abs(z - (z0 + z1) / 2) < r + 0.14 : Math.abs(x - (x0 + x1) / 2) < r + 0.14)) continue; if (taken.some(t => Math.abs(t[0] - x) < r + t[2] + 0.3 && Math.abs(t[1] - z) < r + t[2] + 0.3) || !bld_roofFree(d, x, z, r + 0.1)) continue; taken.push([x, z, r]); return [x, z]; } return null; };
    const has = ((L && L.decor) || []).filter(k => k.kind === 'chimney' && k.x > x0 && k.x < x1 && k.z > z0 && k.z < z1 && Math.abs((k.y || 0) - h) < 1).length;
    const shaft = bld_mix(wall, '#fff3dc', 0.35), pot = pick(['#b8583a', '#a85a3c', '#c06a44']);
    const nCh = d.chimneys !== undefined ? d.chimneys : Math.max(0, (style === 'palazzo' ? 3 : W * D >= 20 ? 2 : 1) - has - (flat ? 1 : 0));
    for (let i = 0; i < nCh; i++) {
      const p = spot(0.27); if (!p) break; const [cx, cz] = p, sh = rr(0.34, 0.5), bell = rnd() < 0.75;
      T.box(cx - 0.13, cx + 0.13, h - 0.02, h + sh, cz - 0.13, cz + 0.13, shaft, 'tb');
      if (bell) { T.frustum(cx, cz, h + sh, h + sh + 0.3, 0.13, 0.26, bld_mix(shaft, '#ffffff', 0.25)); T.box(cx - 0.28, cx + 0.28, h + sh + 0.3, h + sh + 0.36, cz - 0.28, cz + 0.28, stone); T.frustum(cx, cz, h + sh + 0.36, h + sh + 0.46, 0.2, 0.05, pot); }
      else { T.box(cx - 0.18, cx + 0.18, h + sh, h + sh + 0.07, cz - 0.18, cz + 0.18, stone); T.box(cx - 0.1, cx + 0.1, h + sh + 0.07, h + sh + 0.2, cz - 0.1, cz + 0.1, '#3a3028', 'tb'); T.frustum(cx, cz, h + sh + 0.2, h + sh + 0.32, 0.2, 0.03, pot); T.box(cx - 0.2, cx + 0.2, h + sh + 0.18, h + sh + 0.2, cz - 0.2, cz + 0.2, pot); }
    }
    if (!flat && style !== 'tower' && style !== 'warehouse' && W >= 4 && D >= 4.2 && (style === 'palazzo' || seed % 3 !== 1)) for (let i = 0, n = style === 'palazzo' ? 2 : 1; i < n; i++) {
      const p = spot(0.47); if (!p) break; const [cx, cz] = p, dw = 0.36, wh = 0.4, pk = 0.3, zb = cz - 0.4, zfr = cz + 0.4, dc = bld_mix(wall, '#fff3dc', 0.3), rc2 = bld_mix('#b8583a', tint, 0.3);       // a dormer facing south
      T.quad([cx - dw, h, zfr], [cx + dw, h, zfr], [cx + dw, h + wh, zfr], [cx - dw, h + wh, zfr], dc); T.tri([cx - dw, h + wh, zfr], [cx + dw, h + wh, zfr], [cx, h + wh + pk, zfr], dc);
      T.quad([cx + dw, h, zfr], [cx + dw, h, zb], [cx + dw, h + wh, zb], [cx + dw, h + wh, zfr], dc); T.quad([cx - dw, h, zb], [cx - dw, h, zfr], [cx - dw, h + wh, zfr], [cx - dw, h + wh, zb], dc);
      T.quad([cx - dw - 0.08, h + wh - 0.06, zfr + 0.07], [cx - dw - 0.08, h + wh - 0.06, zb], [cx, h + wh + pk + 0.02, zb], [cx, h + wh + pk + 0.02, zfr + 0.07], rc2) ; T.quad([cx + dw + 0.08, h + wh - 0.06, zb], [cx + dw + 0.08, h + wh - 0.06, zfr + 0.07], [cx, h + wh + pk + 0.02, zfr + 0.07], [cx, h + wh + pk + 0.02, zb], bld_mix(rc2, '#000000', 0.12));
      const lit = litShare > 0 && rnd() < litShare; (lit ? G : T).quad([cx - 0.17, h + 0.1, zfr + 0.012], [cx + 0.17, h + 0.1, zfr + 0.012], [cx + 0.17, h + 0.4, zfr + 0.012], [cx - 0.17, h + 0.4, zfr + 0.012], lit ? glowCol() : '#2c2f3a');
      T.box(cx - 0.22, cx + 0.22, h + 0.05, h + 0.1, zfr, zfr + 0.05, stone, 'n');
    }
    if (flat && W * D >= 12) {
      // an altana: the wooden roof terrace frame, with a couple of pots
      const p = spot(Math.min(0.75, (D / 3 - 0.5) / 2), 5), wood2 = '#8a6a48';
      if (p) { const [cx, cz] = p, r = Math.min(0.75, (D / 3 - 0.5) / 2), aw = Math.min(1.1, W / 2 - 0.8), top = h + 0.86;
        for (const ex of [-1, 1]) for (const ez of [-1, 1]) T.box(cx + ex * aw - 0.03, cx + ex * aw + 0.03, h, top, cz + ez * r - 0.03, cz + ez * r + 0.03, wood2, 'tb');
        for (const ez of [-1, 1]) T.box(cx - aw - 0.08, cx + aw + 0.08, top, top + 0.05, cz + ez * r - 0.03, cz + ez * r + 0.03, wood2);
        for (let i = 0, n = Math.max(3, Math.round(aw * 2 / 0.4)); i <= n; i++) { const bx = cx - aw + aw * 2 * i / n; T.box(bx - 0.02, bx + 0.02, top + 0.05, top + 0.09, cz - r - 0.1, cz + r + 0.1, bld_mix(wood2, '#000000', 0.15)); }
        T.box(cx - aw, cx + aw, h + 0.4, h + 0.44, cz - r - 0.02, cz - r + 0.02, wood2);
      }
      for (let i = 0; i < 3; i++) { const q2 = spot(0.14, 4); if (!q2) break; const [cx, cz] = q2; T.frustum(cx, cz, h, h + 0.2, 0.08, 0.12, '#b8583a'); T.frustum(cx, cz, h + 0.2, h + 0.5, 0.14, 0.02, pick(['#4e7a48', '#3f6b40', '#5c8a4c'])); T.box(cx - 0.12, cx + 0.12, h + 0.19, h + 0.2, cz - 0.12, cz + 0.12, '#5a4030', 'b'); }
    }
    if (style === 'tower') { const p = spot(0.12, 6); if (p) { const [cx, cz] = p, ir = '#2e2e34'; T.box(cx - 0.018, cx + 0.018, h, h + 0.86, cz - 0.018, cz + 0.018, ir, 'b'); T.box(cx - 0.05, cx + 0.05, h + 0.5, h + 0.6, cz - 0.05, cz + 0.05, '#d8b24a'); T.box(cx - 0.24, cx + 0.2, h + 0.76, h + 0.8, cz - 0.012, cz + 0.012, ir); T.box(cx - 0.3, cx - 0.2, h + 0.72, h + 0.84, cz - 0.012, cz + 0.012, '#d8b24a'); T.box(cx + 0.14, cx + 0.26, h + 0.74, h + 0.82, cz - 0.012, cz + 0.012, '#d8b24a'); } }
  }
  T.mesh(bld_mat('trim', () => M('#ffffff', { vertexColors: true })), true);
  G.mesh(bld_mat('glow', () => new THREE.MeshBasicMaterial({ vertexColors: true })), false);
}
