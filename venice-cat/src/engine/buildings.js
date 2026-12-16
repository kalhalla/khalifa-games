/* PART: buildings. How a building LOOKS. Collision is fixed by the engine: a box x0..x1, 0..h, z0..z1 whose flat top (y = h) the cat stands on.

   Contract with the core: buildingLook(d) is called once per building while a district loads. Nothing else is called.

   All the buildings of a district are merged into at most seven meshes (one per material and shadow role), made when the last
   building of L.buildings has been planned. About 5 draw calls by day and 9 with the shadow pass, however many buildings there are:
     walls  one shared 1024 x 1024 texture (stucco, brick and ashlar bands) tinted by vertex colour; the south wall has real holes
     roof   pan-tiles (and, for roof: 'flat', a second mesh of terrace paving), flat and walkable at y = h
     rolls  the low 3D rolls of tiles on the roofs; they cast no shadow
     trim   the few things whose shadows matter: window and door reveals, sills, shutters, balconies, awnings, chimneys
     fine   everything else, casting none: glass, door leaves, surrounds, cornices, string courses, quoins, lamps, plaques
     glow   lit panes and lanterns at dusk and night (unlit material)
   Trim, fine and glow share one 1024 x 1024 atlas of painted tiles (glass, doors, shutters, plaques). Every texture is made once
   and shared by all districts (about 13 MB with mipmaps), so nothing is allocated or disposed per district except geometry.

   South faces are fully modelled (windows set back in the wall). East and west faces are seen edge-on from the game camera, so
   their windows are flat panes with trim that stands out. North faces are plain.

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
   New in v0.6, all optional:
     brick:   true for bare brick walls, false for stucco. Default: brick for 'warehouse' only.
     rustic:  true | false for a rusticated stone ground floor. Default: palazzo only.
     awning:  false for no cloth awnings over shop windows, or '#hex' for their stripe colour. Default: some shops.
     quoins:  true | false for corner stones. Default: palazzo, tower and about one house in four.
     life:    false for none of the small extras (flower boxes, bedding, shrine, house number, drainpipe, side flue).
   `windows` and `doors` (south face; x is the CENTRE measured from the west edge, y the sill) are always drawn where the level put them.
   Rooftop extras have no collision; they stay in the north third or on the very edge, away from the goal, props, solids and the solution's path. */
const bld_mats = {}, bld_rgbs = {};
let bld_B = null, bld_atl = null, bld_wtex = null;
function bld_mat(key, make) { return bld_mats[key] || (bld_mats[key] = shared(make())); }
function bld_rgb(hex) { let c = bld_rgbs[hex]; if (!c) { const k = new THREE.Color(hex); c = bld_rgbs[hex] = [k.r, k.g, k.b]; } return c; }
function bld_mix(a, b, t) { return '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString(); }
function bld_rrect(g, x, y, w, h, r) { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function bld_hash(a, b, c) {
  let h = Math.imul(Math.round(a * 100) + 7919, 374761393) ^ Math.imul(Math.round(b * 100) + 104729, 668265263) ^ Math.imul((c | 0) + 1, 1274126177);
  h = Math.imul(h ^ h >>> 13, 1103515245); return (h ^ h >>> 16) >>> 0;
}
// merge helper: collect coloured, textured triangles, then make ONE mesh. Faces are wound anticlockwise seen from outside.
// xf (optional) maps a local point to the world; uvf (optional) gives a uv from the world point; otherwise uv0 (a white texel).
function bld_merge(uvf) {
  let P = [], C = [], U = [];
  const o = { xf: null, uvf: uvf || null, uv0: [0.97, 0.03] };
  const put = (p, c, uv) => { const q = o.xf ? o.xf(p) : p; P.push(q[0], q[1], q[2]); C.push(c[0], c[1], c[2]); const t = uv || (o.uvf ? o.uvf(q) : o.uv0); U.push(t[0], t[1]); };
  const K = col => typeof col === 'string' ? bld_rgb(col) : col;
  o.tri = (a, b, c, col, uv) => { const k = K(col); put(a, k, uv && uv[0]); put(b, k, uv && uv[1]); put(c, k, uv && uv[2]); };
  o.tri3 = (a, b, c, ca, cb, cc, uv) => { put(a, ca, uv && uv[0]); put(b, cb, uv && uv[1]); put(c, cc, uv && uv[2]); };
  o.quad = (a, b, c, d, col, uv) => { o.tri(a, b, c, col, uv && [uv[0], uv[1], uv[2]]); o.tri(a, c, d, col, uv && [uv[0], uv[2], uv[3]]); };
  // a quad whose bottom edge (a, b) and top edge (c, d) have different colours
  o.gq = (a, b, c, d, lo, hi, uv) => { o.tri3(a, b, c, lo, lo, hi, uv && [uv[0], uv[1], uv[2]]); o.tri3(a, c, d, lo, hi, hi, uv && [uv[0], uv[2], uv[3]]); };
  // a quad showing the atlas tile R = [u0, v0, u1, v1]
  o.tq = (a, b, c, d, col, R) => o.quad(a, b, c, d, col, [[R[0], R[1]], [R[2], R[1]], [R[2], R[3]], [R[0], R[3]]]);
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
  // a moulding that follows pts (left to right over the top, in s and y) on a face at depth z, standing out by `out`, `t` thick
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
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.castShadow = !!cast; m.receiveShadow = true; levelGroup.add(m);
    P = []; C = []; U = []; return m;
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
function bld_clear(d, xa, xb, ya, yb, out = 0.4) {
  for (const s of bld_levelSolids()) if (s.x0 < xb && s.x1 > xa && (s.y0 || 0) < yb && s.y1 > ya && s.z0 < d.z1 + out && s.z1 > d.z1 - 0.01) return false;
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
// ---------------- shared textures (made once, kept for the whole game) ----------------
// Roofs. Tiles: 1024 px = 8 units; a roll of tiles every 32 px (0.25), a tile every 50 to 78 px. Light is baked as if from -u (the sun is always in the west).
function bld_roofMat(flat) {
  return bld_mat(flat ? 'terrace' : 'tile', () => {
    const r = mulberry32(flat ? 4242 : 1717), rr = (a, b) => a + r() * (b - a);
    const tex = flat ? canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#8f8676'; g.fillRect(0, 0, w, h);
      for (let y = 0, row = 0; y < h; y += 32, row++) for (let x = (row % 2) * -32; x < w; x += 64) {
        g.fillStyle = `hsl(${rr(26, 40)},${rr(10, 20)}%,${rr(66, 78)}%)`; g.fillRect(x + 1.5, y + 1.5, 61, 29);
        if (r() < 0.25) { g.fillStyle = `rgba(150,95,70,${rr(.12, .3)})`; g.fillRect(x + 1.5, y + 1.5, 61, 29); }
        g.fillStyle = 'rgba(255,250,235,.3)'; g.fillRect(x + 1.5, y + 1.5, 61, 1.5); g.fillRect(x + 1.5, y + 1.5, 1.5, 29);       // worn edges catching the light
        g.fillStyle = 'rgba(50,40,30,.25)'; g.fillRect(x + 1.5, y + 29, 61, 1.5); g.fillRect(x + 61, y + 1.5, 1.5, 29);
      }
      for (let i = 0; i < 16; i++) { const x = rr(0, w), y = rr(0, h), q = rr(10, 36), gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, `rgba(70,62,48,${rr(.08, .2)})`); gr.addColorStop(1, 'rgba(70,62,48,0)'); g.fillStyle = gr; g.fillRect(x - q, y - q, q * 2, q * 2); }
      for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(${r() < .5 ? '96,110,70' : '190,180,120'},${rr(.15, .3)})`; g.beginPath(); g.ellipse(rr(0, w), rr(0, h), rr(3, 9), rr(2, 6), rr(0, 3), 0, 6.3); g.fill(); }
    }, [1, 1]) : canvasTex(1024, 1024, (g, w, h) => {
      // v0.8.2: hand-laid, much-mended tiles. 1024 px = 8 units; a roll every 32 px. Tiles differ in length, lap, colour and age, courses do
      // not line up from one roll to the next, and whole patches have been relaid in newer or older clay.
      g.fillStyle = '#5e2c1e'; g.fillRect(0, 0, w, h);
      const patches = []; for (let i = 0; i < 26; i++) patches.push([Math.floor(rr(0, 32)), rr(0, h), 2 + Math.floor(rr(0, 6)), rr(90, 300), rr(-7, 7), rr(-9, 9), rr(-10, 6)]);   // col, y, cols, height, hue, light, sat
      const clay = (c, y) => { let dh = 0, dl = 0, ds = 0; for (const p of patches) { const dc = (c - p[0] + 32) % 32, dy = (y - p[1] + h) % h; if (dc < p[2] && dy < p[3]) { dh += p[4]; dl += p[5]; ds += p[6]; } } return [dh, dl, ds]; };
      for (let c = 0; c < 32; c++) {
        const x = c * 32, base = rr(-4, 4), tiles = []; let y = -rr(0, 70);
        while (y < h) { const len = rr(50, 78); tiles.push([y, len]); y += len; }
        const draw = (ty, len) => {
          const old = r(), pc = clay(c, (ty + h) % h), jx = rr(-1.6, 1.6), cw = rr(21, 26);
          let hue = rr(9, 24) + pc[0], sat = rr(34, 52) + pc[2], lig = base + rr(44, 57) + pc[1];
          if (old < 0.08) { sat = rr(18, 32); lig = rr(58, 66); hue = rr(14, 30); }            // bleached, limed or lichened pale
          else if (old < 0.2) { lig = rr(30, 38); sat = rr(26, 40); }                           // sooty brown
          else if (old < 0.27) { hue = rr(14, 20); sat = rr(58, 70); lig = rr(52, 60); }        // a new tile, still bright orange
          else if (old < 0.32) { hue = rr(2, 8); sat = rr(36, 48); lig = rr(40, 48); }          // a red one
          g.fillStyle = `hsl(${hue},${sat}%,${lig * 0.55}%)`; g.fillRect(x, ty, 32, len);                              // the pan tile lying in the channel
          const x0 = x + 16 - cw / 2 + jx, cg = g.createLinearGradient(x0, 0, x0 + cw, 0);                             // the cover tile: a half cylinder lit from the left
          cg.addColorStop(0, `hsl(${hue},${sat}%,${lig * 0.78}%)`); cg.addColorStop(.3, `hsl(${hue + 2},${sat}%,${lig * 1.2}%)`); cg.addColorStop(.62, `hsl(${hue},${sat}%,${lig * 0.95}%)`); cg.addColorStop(1, `hsl(${hue - 2},${sat + 4}%,${lig * 0.58}%)`);
          g.fillStyle = cg; g.fillRect(x0, ty, cw, len);
          g.fillStyle = 'rgba(30,10,4,.4)'; g.fillRect(x0 + cw, ty, 3, len);                                           // its shadow in the channel
          g.fillStyle = 'rgba(40,14,6,.42)'; g.fillRect(x0 - 1, ty + len - 3.5, cw + 2, 3.5);                          // the lip where the next tile laps over
          g.fillStyle = 'rgba(255,228,196,.2)'; g.fillRect(x0 + 2, ty, cw - 6, 2);
          if (r() < 0.14) { g.fillStyle = `rgba(226,214,190,${rr(.35, .6)})`; g.fillRect(x0 + rr(2, 12), ty + rr(4, len - 8), rr(3, 9), rr(2, 6)); }   // a dab of mortar
          if (r() < 0.035) { g.fillStyle = 'rgba(24,10,6,.55)'; g.fillRect(x0 + 1, ty + len - rr(8, 16), cw - 2, rr(5, 9)); }                          // a slipped tile leaves a dark gap
        };
        for (const [ty, len] of tiles) { draw(ty, len); if (ty + len > h) draw(ty - h, len); }
      }
      for (let i = 0; i < 110; i++) {                                                                             // lichen, soot and rain streaks, wrapped
        const x = rr(0, w), y = rr(0, h), q = rr(9, 44), c = r() < .4 ? '214,200,132' : r() < .5 ? '50,38,32' : '126,134,92', a = rr(.1, .3);
        for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { if (x + dx + q < 0 || x + dx - q > w || y + dy + q < 0 || y + dy - q > h) continue; const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x + dx - q, y + dy - q, q * 2, q * 2); }
      }
    }, [1, 1]);
    return M('#ffffff', { map: tex, vertexColors: true, flatShading: false });
  });
}
// Walls: 1024 x 1024, 64 px a unit, wrapping in u (16 units). Three bands, each tinted by the vertex colour:
//   rows 0..511 stucco, ground at row 512 (v = 0.5 + y / 16); rows 512..831 brick, 5 units high; rows 832..1023 ashlar, 3 units high.
function bld_wallTex() {
  if (bld_wtex) return bld_wtex;
  const r = mulberry32(5150), rr = (a, b) => a + r() * (b - a), Wp = 1024;
  bld_wtex = canvasTex(Wp, 1024, (g) => {
    const wrap = (x, span, fn) => { fn(x); if (x < span) fn(x + Wp); if (x > Wp - span) fn(x - Wp); };
    // ---- stucco ----
    g.save(); g.beginPath(); g.rect(0, 0, Wp, 512); g.clip();
    g.fillStyle = '#efece6'; g.fillRect(0, 0, Wp, 512);
    for (let i = 0; i < 170; i++) {                                                 // soft patches of lighter and darker plaster
      const y = rr(0, 512), s = rr(22, 105), c = r() < .5 ? '255,255,255' : '138,112,92', a = rr(.07, .2);
      wrap(rr(0, Wp), s, x => { const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2); });
    }
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '104,80,60'},${rr(.03, .09)})`; g.fillRect(rr(0, Wp - 22), rr(0, 512), rr(3, 22), rr(2, 8)); }
    for (let i = 0; i < 7; i++) {                                                   // newer plaster, a shade lighter, where a patch was made good
      const x = rr(0, Wp - 140), y = rr(40, 420), w = rr(50, 130), h = rr(40, 110);
      g.fillStyle = `rgba(255,252,244,${rr(.16, .3)})`; g.beginPath(); bld_rrect(g, x, y, w, h, 9); g.fill(); g.strokeStyle = 'rgba(96,76,60,.2)'; g.lineWidth = 1.2; g.stroke();
    }
    for (let i = 0; i < 34; i++) {                                                  // rain runs
      const x = rr(0, Wp - 12), w = rr(3, 11), y = rr(-40, 380), len = rr(60, 300), gr = g.createLinearGradient(0, y, 0, y + len);
      gr.addColorStop(0, `rgba(84,64,50,${rr(.07, .16)})`); gr.addColorStop(1, 'rgba(84,64,50,0)'); g.fillStyle = gr; g.fillRect(x, y, w, len);
    }
    for (let i = 0; i < 16; i++) {                                                  // hairline cracks, lit on their lower right lip
      let x = rr(20, Wp - 20), y = rr(20, 400); const pts = [[x, y]], dir = rr(-0.5, 0.5);
      for (let k = 0, n = 4 + (r() * 7 | 0); k < n; k++) { x += rr(-9, 9) + dir * 10; y += rr(8, 22); pts.push([x, y]); }
      for (const [off, st, lw] of [[1.1, 'rgba(255,255,255,.3)', 1], [0, 'rgba(60,42,32,.36)', 1]]) { g.strokeStyle = st; g.lineWidth = lw; g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(p[0] + off, p[1] + off) : g.moveTo(p[0] + off, p[1] + off)); g.stroke(); }
    }
    for (let i = 0; i < 8; i++) {                                                   // fallen plaster showing the brick, with the lip of the plaster in relief
      const cy = 512 - (i < 6 ? rr(.35, 2.3) : rr(2.6, 6.6)) * 64, rad = rr(.16, .42) * 64, sq = rr(1.0, 2.0), f1 = rr(0, 6), f2 = rr(0, 6), pts = [];
      for (let k = 0; k < 17; k++) { const a = k / 17 * Math.PI * 2, s = rad * (0.78 + 0.2 * Math.sin(2 * a + f1) + 0.14 * Math.sin(3 * a + f2) + rr(-.09, .09)); pts.push([Math.cos(a) * s * sq, Math.sin(a) * s]); }
      wrap(rr(0, Wp), rad * 2, cx => {
        const path = (dx, dy) => { g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(cx + p[0] + dx, cy + p[1] + dy) : g.moveTo(cx + p[0] + dx, cy + p[1] + dy)); g.closePath(); };
        path(0, 0); g.strokeStyle = 'rgba(206,196,182,.75)'; g.lineWidth = 9; g.lineJoin = 'round'; g.stroke();             // the grey undercoat round the hole
        g.save(); path(0, 0); g.clip();
        g.fillStyle = '#c9b29a'; g.fillRect(cx - rad * 2, cy - rad * 2, rad * 4, rad * 4);
        for (let y = Math.floor((cy - rad * 2) / 5) * 5, row = 0; y < cy + rad * 2; y += 5, row++) for (let x = cx - rad * 2 - (row % 2) * 8; x < cx + rad * 2; x += 16) { g.fillStyle = `hsl(${rr(8, 20)},${rr(38, 52)}%,${rr(50, 64)}%)`; g.fillRect(x + 0.6, y + 0.6, 14.8, 3.8); }
        path(2, 2.5); g.strokeStyle = 'rgba(40,20,10,.38)'; g.lineWidth = 4; g.stroke();                                    // shadow of the lip, falling down and right
        g.restore();
        path(-0.6, -0.6); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.3; g.stroke();
      });
    }
    const dh = 0.62 * 64, TAU = Math.PI * 2;                                        // damp rising from the ground, with a wavy edge of salts and a foot of algae
    for (let x = 0; x < Wp; x += 4) {
      const top = dh * (0.78 + 0.22 * Math.sin(TAU * 5 * x / Wp + 1) + 0.13 * Math.sin(TAU * 13 * x / Wp + 2.2) + 0.07 * Math.sin(TAU * 31 * x / Wp)), gr = g.createLinearGradient(0, 512 - top, 0, 512);
      gr.addColorStop(0, 'rgba(110,92,72,0)'); gr.addColorStop(.25, 'rgba(110,92,72,.24)'); gr.addColorStop(.75, 'rgba(92,90,62,.5)'); gr.addColorStop(1, 'rgba(70,82,52,.66)'); g.fillStyle = gr; g.fillRect(x, 512 - top, 4, top);
      g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x, 512 - top * 0.88, 4, 2);
    }
    g.restore();
    // ---- brick: 64 courses of 5 px, bricks 16 px long ----
    g.fillStyle = '#b9a58c'; g.fillRect(0, 512, Wp, 320);
    for (let row = 0; row < 64; row++) for (let x = -(row % 2) * 8; x < Wp; x += 16) {
      const t = r(), half = row % 4 === 3 && r() < 0.5;
      g.fillStyle = t < 0.07 ? `hsl(${rr(6, 16)},${rr(26, 34)}%,${rr(40, 46)}%)` : t > 0.93 ? `hsl(${rr(20, 30)},${rr(34, 42)}%,${rr(62, 68)}%)` : `hsl(${rr(10, 22)},${rr(34, 46)}%,${rr(50, 59)}%)`;
      g.fillRect(x + 0.6, 512 + row * 5 + 0.6, half ? 7 : 14.8, 3.9); if (half) g.fillRect(x + 8.6, 512 + row * 5 + 0.6, 6.8, 3.9);
      g.fillStyle = 'rgba(255,236,214,.16)'; g.fillRect(x + 0.6, 512 + row * 5 + 0.6, 14.8, 1);
    }
    for (let i = 0; i < 26; i++) { const y = 512 + rr(0, 320), s = rr(18, 70), c = r() < .4 ? '232,222,204' : '70,48,38', a = rr(.1, .26); wrap(rr(0, Wp), s, x => { g.save(); g.beginPath(); g.rect(0, 512, Wp, 320); g.clip(); const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2); g.restore(); }); }
    // ---- ashlar: 8 courses of 24 px, blocks 64 px long, with chamfered joints lit from the upper left ----
    g.fillStyle = '#e6e2d9'; g.fillRect(0, 832, Wp, 192);
    for (let row = 0; row < 8; row++) for (let x = -(row % 2) * 32; x < Wp; x += 64) {
      const y = 832 + row * 24;
      g.fillStyle = `hsl(${rr(34, 46)},${rr(6, 14)}%,${rr(84, 93)}%)`; g.fillRect(x, y, 64, 24);
      g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x + 1.5, y + 1.5, 61, 2.5); g.fillRect(x + 1.5, y + 1.5, 2.5, 21);
      g.fillStyle = 'rgba(70,58,44,.36)'; g.fillRect(x + 1.5, y + 19.5, 61, 3); g.fillRect(x + 59.5, y + 1.5, 3, 21);
      g.fillStyle = 'rgba(52,42,32,.62)'; g.fillRect(x, y + 22.5, 64, 1.5); g.fillRect(x + 62.5, y, 1.5, 24);
      for (let k = 0; k < 5; k++) { g.fillStyle = `rgba(90,76,60,${rr(.08, .2)})`; g.fillRect(x + rr(5, 56), y + rr(5, 17), rr(1, 4), rr(1, 2.5)); }
    }
    // ---- fine grain over everything ----
    const im = g.getImageData(0, 0, Wp, 1024), px = im.data;
    for (let i = 0; i < px.length; i += 4) { const n = 0.955 + r() * 0.09; px[i] = Math.min(255, px[i] * n); px[i + 1] = Math.min(255, px[i + 1] * n); px[i + 2] = Math.min(255, px[i + 2] * n); }
    g.putImageData(im, 0, 0);
  });
  bld_wtex.wrapS = THREE.RepeatWrapping; bld_wtex.wrapT = THREE.ClampToEdgeWrapping; bld_wtex.needsUpdate = true;
  return bld_wtex;
}
// The atlas of painted tiles for trim, fine and glow. R[name] = [u0, v0, u1, v1]. Anything not registered is white.
function bld_atlas() {
  if (bld_atl) return bld_atl;
  const S = 1024, R = {}, r = mulberry32(977), rr = (a, b) => a + r() * (b - a);
  const tex = canvasTex(S, S, (g) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, S, S);
    const reg = (n, x, y, w, h) => { R[n] = [(x + 1.5) / S, 1 - (y + h - 1.5) / S, (x + w - 1.5) / S, 1 - (y + 1.5) / S]; };
    const poly = (pts, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); };
    // a window: glass (dark and catching the sky, or lit from inside), whatever stands behind it, then the joinery
    const pane = (n, x, y, w, h, o) => {
      reg(n, x, y, w, h);
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      const gl = g.createLinearGradient(0, y, 0, y + h);
      if (o.lit) { gl.addColorStop(0, '#fff3c4'); gl.addColorStop(.5, '#ffd581'); gl.addColorStop(1, '#f0993a'); } else { gl.addColorStop(0, '#647286'); gl.addColorStop(.4, '#363f4e'); gl.addColorStop(1, '#1a1d25'); }
      g.fillStyle = gl; g.fillRect(x, y, w, h);
      if (o.lit) { const hs = g.createRadialGradient(x + w * .5, y + h * .3, 0, x + w * .5, y + h * .3, w * .7); hs.addColorStop(0, 'rgba(255,255,236,.75)'); hs.addColorStop(1, 'rgba(255,255,236,0)'); g.fillStyle = hs; g.fillRect(x, y, w, h); }
      if (o.inside) o.inside(x, y, w, h);
      if (!o.lit) {                                                                  // the sky caught in the glass: a pale sheet and a thin glint
        poly([[x, y + h * .1], [x + w, y - h * .18], [x + w, y + h * .16], [x, y + h * .46]], 'rgba(206,230,242,.24)');
        poly([[x, y + h * .6], [x + w, y + h * .3], [x + w, y + h * .345], [x, y + h * .65]], 'rgba(236,246,252,.2)');
      }
      const fc = o.lit ? '#553622' : o.pale ? '#d6d6d6' : o.wood ? '#74502f' : '#ece4d2', hi = o.lit ? null : 'rgba(255,255,255,.5)';
      const bar = (bx, by, bw, bh) => { g.fillStyle = o.lit ? 'rgba(120,60,10,.35)' : 'rgba(0,0,0,.42)'; g.fillRect(bx + 2, by + 2.5, bw, bh); g.fillStyle = fc; g.fillRect(bx, by, bw, bh); if (hi) { g.fillStyle = hi; g.fillRect(bx, by, bw, 1); g.fillRect(bx, by, 1, bh); } };
      const k = o.kind || 'case', f = 7;
      if (k === 'case') { for (const yy of [1 / 3, 2 / 3]) bar(x, y + h * yy - 1.5, w, 3.5); bar(x + w / 2 - 3.5, y, 7, h); }
      else if (k === 'small') { bar(x, y + h / 2 - 2, w, 4); bar(x + w / 2 - 2, y, 4, h); }
      else if (k === 'grille') { bar(x + w / 2 - 2, y, 4, h); g.fillStyle = 'rgba(16,16,18,.92)'; for (let i = 1; i < 8; i++) { g.fillRect(x + w * i / 8 - 1.6, y, 3.2, h); g.fillRect(x, y + h * i / 8 - 1.6, w, 3.2); } g.fillStyle = 'rgba(190,200,210,.25)'; for (let i = 1; i < 8; i++) g.fillRect(x + w * i / 8 - 1.6, y, 1, h); }
      else if (k === 'fan' || k === 'goth') {
        g.strokeStyle = fc; g.lineCap = 'butt';
        if (k === 'fan') { g.lineWidth = 3.5; for (let i = 1; i < 6; i++) { const a = Math.PI * i / 6; g.beginPath(); g.moveTo(x + w / 2, y + h); g.lineTo(x + w / 2 - Math.cos(a) * w, y + h - Math.sin(a) * h * 1.4); g.stroke(); } g.beginPath(); g.ellipse(x + w / 2, y + h, w * .22, h * .4, 0, Math.PI, 0); g.stroke(); }
        else { g.lineWidth = 5; g.beginPath(); g.arc(x + w / 2, y + h * .48, w * .2, 0, 6.3); g.stroke(); for (const e of [-1, 1]) { g.beginPath(); g.moveTo(x + w / 2 + e * w * .2, y + h * .5); g.quadraticCurveTo(x + w / 2 + e * w * .3, y + h * .8, x + w / 2 + e * w * .5, y + h); g.stroke(); } bar(x + w / 2 - 2.5, y + h * .7, 5, h * .3); bar(x + w / 2 - 2.5, y, 5, h * .26); }
        bar(x, y + h - 7, w, 7);
      }
      else if (k === 'door') { bar(x + w * .12, y + h * .62, w * .76, 5); g.fillStyle = fc; g.fillRect(x, y + h * .78, w, h * .22); g.fillStyle = 'rgba(0,0,0,.25)'; g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2; g.strokeRect(x + w * .18, y + h * .82, w * .64, h * .13); }
      const fw = k === 'door' ? 14 : k === 'shop' ? 9 : f;
      bar(x, y, w, fw); bar(x, y, fw, h); g.fillStyle = fc; g.fillRect(x + w - fw, y, fw, h); g.fillRect(x, y + h - fw, w, fw);
      if (!o.lit) { const sg = g.createLinearGradient(0, y, 0, y + 16); sg.addColorStop(0, 'rgba(0,0,0,.42)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sg; g.fillRect(x, y, w, 16); }
      g.restore();
    };
    const curtains = a => (x, y, w, h) => { g.fillStyle = a; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * .5, y); g.quadraticCurveTo(x + w * .12, y + h * .45, x, y + h * .85); g.fill(); g.beginPath(); g.moveTo(x + w, y); g.lineTo(x + w * .5, y); g.quadraticCurveTo(x + w * .88, y + h * .45, x + w, y + h * .85); g.fill(); };
    const blind = a => (x, y, w, h) => { g.fillStyle = a; g.fillRect(x, y, w, h * .42); for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(x + w * (i + .5) / 8, y + h * .42, w / 16, 0, Math.PI); g.fill(); } };
    const cat = (x, y, w, h) => { const cx = x + w * .7, by = y + h - 7; g.fillStyle = '#3a2214'; g.beginPath(); g.ellipse(cx, by - 20, 15, 21, 0, 0, 6.3); g.fill(); g.beginPath(); g.arc(cx - 2, by - 47, 11, 0, 6.3); g.fill(); poly([[cx - 12, by - 52], [cx - 10, by - 66], [cx - 3, by - 56]], '#3a2214'); poly([[cx + 8, by - 52], [cx + 7, by - 66], [cx, by - 56]], '#3a2214'); g.strokeStyle = '#3a2214'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx + 12, by - 6); g.quadraticCurveTo(cx + 30, by - 8, cx + 27, by - 30); g.stroke(); };
    const person = (x, y, w, h) => { const cx = x + w * .36, by = y + h; g.fillStyle = 'rgba(70,38,20,.85)'; g.beginPath(); g.arc(cx, by - h * .5, w * .13, 0, 6.3); g.fill(); g.beginPath(); g.ellipse(cx, by - h * .1, w * .25, h * .3, 0, 0, 6.3); g.fill(); };
    const wares = lit => (x, y, w, h) => { for (let row = 0; row < 3; row++) { const sy = y + h * (0.36 + row * 0.2); g.fillStyle = lit ? 'rgba(110,60,20,.8)' : 'rgba(150,130,100,.5)'; g.fillRect(x, sy, w, 3); for (let i = 0; i < 6; i++) { g.fillStyle = `hsla(${rr(0, 360)},${rr(40, 70)}%,${lit ? rr(40, 60) : rr(30, 46)}%,${lit ? .95 : .7})`; const bw = rr(8, 15), bh = rr(10, 24); g.beginPath(); bld_rrect(g, x + 10 + i * (w - 20) / 6 + rr(-2, 2), sy - bh, bw, bh, 3); g.fill(); } } };
    const C1 = 'rgba(240,232,212,.66)', C2 = 'rgba(255,250,232,.6)';
    pane('g0', 0, 0, 128, 192, {}); pane('g1', 128, 0, 128, 192, { inside: curtains(C1) }); pane('g2', 256, 0, 128, 192, { wood: true }); pane('g3', 384, 0, 128, 192, { inside: blind('rgba(232,224,204,.8)') });
    pane('l0', 512, 0, 128, 192, { lit: true }); pane('l1', 640, 0, 128, 192, { lit: true, inside: curtains(C2) }); pane('l2', 768, 0, 128, 192, { lit: true, inside: cat }); pane('l3', 896, 0, 128, 192, { lit: true, inside: person });
    pane('gs', 0, 192, 128, 128, { kind: 'small' }); pane('ls', 128, 192, 128, 128, { kind: 'small', lit: true }); pane('gg', 256, 192, 128, 128, { kind: 'grille' }); pane('lg', 384, 192, 128, 128, { kind: 'grille', lit: true });
    pane('gf', 512, 192, 128, 128, { kind: 'fan' }); pane('lf', 640, 192, 128, 128, { kind: 'fan', lit: true }); pane('gt', 768, 192, 128, 128, { kind: 'goth' }); pane('lt', 896, 192, 128, 128, { kind: 'goth', lit: true });
    pane('d4', 512, 320, 128, 256, { kind: 'door', pale: true }); pane('d5', 640, 320, 128, 256, { kind: 'door', lit: true }); pane('gw', 768, 320, 128, 256, { kind: 'shop', inside: wares(false) }); pane('lw', 896, 320, 128, 256, { kind: 'shop', lit: true, inside: wares(true) });
    // doors, painted pale so the vertex colour gives the paint
    const door = (n, x, y, kind) => {
      const w = 128, h = 256; reg(n, x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      g.fillStyle = '#d6d6d6'; g.fillRect(x, y, w, h);
      for (let px = x; px < x + w; px += 16) { g.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${rr(.03, .1)})`; g.fillRect(px, y, 16, h); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(px, y, 1.5, h); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(px + 1.5, y, 1, h); }
      if (kind === 'panel') for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) {
        const px = x + 9 + i * 64, py = y + (k ? 148 : 18), pw = 46, ph = k ? 90 : 112;
        g.fillStyle = '#c4c4c4'; g.fillRect(px, py, pw, ph); g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(px, py, pw, 4); g.fillRect(px, py, 4, ph); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(px, py + ph - 3, pw, 3); g.fillRect(px + pw - 3, py, 3, ph);
        g.fillStyle = '#dedede'; g.fillRect(px + 9, py + 10, pw - 18, ph - 20); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(px + 9, py + 10, pw - 18, 2); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(px + 9, py + ph - 12, pw - 18, 2);
      }
      if (kind === 'plank' || kind === 'water') { g.fillStyle = 'rgba(26,24,24,.85)'; for (const yy of [.16, .78]) { g.fillRect(x, y + h * yy, w * .8, 8); g.beginPath(); g.arc(x + w * .8, y + h * yy + 4, 7, 0, 6.3); g.fill(); } for (let i = 0; i < 5; i++) for (const yy of [.16, .78]) { g.fillStyle = 'rgba(210,210,210,.8)'; g.fillRect(x + 8 + i * 20, y + h * yy + 2.5, 3, 3); g.fillStyle = 'rgba(26,24,24,.85)'; } }
      if (kind === 'barn') { g.strokeStyle = 'rgba(70,70,70,.9)'; g.lineWidth = 12; g.beginPath(); g.moveTo(x, y + 20); g.lineTo(x + w, y + 20); g.moveTo(x, y + h - 26); g.lineTo(x + w, y + h - 26); g.moveTo(x + 6, y + h - 26); g.lineTo(x + w / 2, y + 20); g.lineTo(x + w - 6, y + h - 26); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + 14); g.lineTo(x + w, y + 14); g.moveTo(x, y + h - 32); g.lineTo(x + w, y + h - 32); g.stroke(); }
      if (kind === 'water') { const wg = g.createLinearGradient(0, y + h * .55, 0, y + h); wg.addColorStop(0, 'rgba(60,70,40,0)'); wg.addColorStop(1, 'rgba(40,52,30,.8)'); g.fillStyle = wg; g.fillRect(x, y + h * .55, w, h * .45); }
      if (kind !== 'plank') { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x + w / 2 - 1.5, y, 3, h); }
      const sg = g.createLinearGradient(0, y, 0, y + 22); sg.addColorStop(0, 'rgba(0,0,0,.5)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sg; g.fillRect(x, y, w, 22);
      const kg = g.createLinearGradient(0, y + h - 40, 0, y + h); kg.addColorStop(0, 'rgba(30,24,16,0)'); kg.addColorStop(1, 'rgba(30,24,16,.5)'); g.fillStyle = kg; g.fillRect(x, y + h - 40, w, 40);
      g.restore();
    };
    door('d0', 0, 320, 'panel'); door('d1', 128, 320, 'plank'); door('d2', 256, 320, 'barn'); door('d3', 384, 320, 'water');
    // shutters, pale for tinting: louvred, and boarded
    reg('s0', 0, 576, 64, 192); g.fillStyle = '#cfcfcf'; g.fillRect(0, 576, 64, 192);
    for (let y = 584; y < 760; y += 6) { if (Math.abs(y - 672) < 7) continue; g.fillStyle = '#f4f4f4'; g.fillRect(7, y, 50, 2); g.fillStyle = '#c2c2c2'; g.fillRect(7, y + 2, 50, 2); g.fillStyle = '#7c7c7c'; g.fillRect(7, y + 4, 50, 2); }
    g.fillStyle = '#e9e9e9'; g.fillRect(0, 576, 7, 192); g.fillRect(57, 576, 7, 192); g.fillRect(0, 576, 64, 8); g.fillRect(0, 760, 64, 8); g.fillRect(0, 666, 64, 12);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(7, 584, 1.5, 176); g.fillRect(7, 584, 50, 1.5); g.fillRect(0, 678, 64, 1.5); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, 576, 64, 1.5); g.fillRect(0, 576, 1.5, 192);
    for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(60,50,40,${rr(.05, .14)})`; g.fillRect(rr(4, 54), rr(580, 700), rr(3, 8), rr(20, 60)); }
    reg('s1', 64, 576, 64, 192); g.fillStyle = '#d2d2d2'; g.fillRect(64, 576, 64, 192);
    for (let x = 64; x < 128; x += 16) { g.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${rr(.04, .12)})`; g.fillRect(x, 576, 16, 192); g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(x, 576, 1.5, 192); }
    for (const y of [600, 730]) { g.fillStyle = '#e6e6e6'; g.fillRect(64, y, 64, 12); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(64, y + 12, 64, 2.5); for (let i = 0; i < 4; i++) { g.fillStyle = '#5a5a5a'; g.fillRect(70 + i * 16, y + 4, 3.5, 3.5); } }
    // house numbers the Venetian way (red on a white oval), and the little painting of a wall shrine
    for (let i = 0; i < 4; i++) { const x = 128, y = 576 + i * 48; reg('n' + i, x, y, 64, 40); g.fillStyle = '#d9d2c2'; g.fillRect(x, y, 64, 40); g.fillStyle = '#fbf8ef'; g.beginPath(); g.ellipse(x + 32, y + 20, 29, 17, 0, 0, 6.3); g.fill(); g.strokeStyle = '#2a2a2a'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#b3271e'; g.font = 'bold 19px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(1100 + Math.floor(r() * 4800)), x + 32, y + 21); }
    reg('sh', 192, 576, 64, 96); { const x = 192, y = 576, bg = g.createLinearGradient(0, y, 0, y + 96); bg.addColorStop(0, '#2c4f8f'); bg.addColorStop(1, '#1f356b'); g.fillStyle = bg; g.fillRect(x, y, 64, 96); g.fillStyle = '#e9c35a'; g.beginPath(); g.arc(x + 32, y + 32, 15, 0, 6.3); g.fill(); g.fillStyle = '#f1d7b8'; g.beginPath(); g.arc(x + 32, y + 33, 9, 0, 6.3); g.fill(); g.fillStyle = '#b8402f'; g.beginPath(); g.moveTo(x + 32, y + 38); g.lineTo(x + 54, y + 96); g.lineTo(x + 10, y + 96); g.closePath(); g.fill(); g.fillStyle = '#3a66b0'; g.beginPath(); g.moveTo(x + 32, y + 22); g.quadraticCurveTo(x + 8, y + 50, x + 12, y + 96); g.lineTo(x + 22, y + 96); g.quadraticCurveTo(x + 20, y + 52, x + 32, y + 42); g.fill(); g.strokeStyle = '#e9c35a'; g.lineWidth = 5; g.strokeRect(x + 2.5, y + 2.5, 59, 91); for (let i = 0; i < 9; i++) { g.fillStyle = '#f4e3a0'; g.fillRect(x + rr(8, 54), y + rr(8, 22), 2, 2); } }
  });
  return bld_atl = { tex, R };
}
// points of an arch from the left springing to the right one (always an odd number, the apex in the middle).
// kind 'ogee' is the Venetian Gothic arch with its reversed curve and sharp tip; otherwise rise > half-width gives a pointed arch.
function bld_archPts(cx, spring, hw, rise, n, kind) {
  const pts = [], m = Math.max(2, n >> 1);
  if (kind === 'ogee') {
    for (let i = 0; i <= m; i++) { const t = i / m, u = 1 - t; pts.push([cx - hw * (u * u * u + 3 * u * u * t) - hw * 0.3 * 3 * u * t * t, spring + rise * (0.62 * 3 * u * u * t + 0.6 * 3 * u * t * t + t * t * t)]); }
    for (let i = m - 1; i >= 0; i--) pts.push([2 * cx - pts[i][0], pts[i][1]]);
  } else if (rise > hw * 1.08) {
    const k = ((rise / hw) * (rise / hw) - 1) / 2, Rr = hw * (1 + k), th = Math.acos(-k / (1 + k));
    for (let i = 0; i <= m; i++) { const a = Math.PI - (Math.PI - th) * i / m; pts.push([cx + hw * k + Rr * Math.cos(a), spring + Rr * Math.sin(a)]); }
    for (let i = m - 1; i >= 0; i--) pts.push([2 * cx - pts[i][0], pts[i][1]]);
  } else for (let i = 0; i <= m * 2; i++) { const a = Math.PI * i / (m * 2); pts.push([cx - hw * Math.cos(a), spring + rise * Math.sin(a)]); }
  return pts;
}
// kept for anything that still asks for a plain plaster texture of a given size
function facadeTex(wu, hu, base) {
  const r = mulberry32(bld_hash(wu, hu, 3));
  return canvasTex(Math.round(wu * 32), Math.round(hu * 32), (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < wu * hu * 3; i++) { g.fillStyle = `rgba(${r() < .5 ? '255,244,224' : '80,48,30'},${0.04 + r() * 0.07})`; g.fillRect(r() * w, r() * h, 6 + r() * 30, 4 + r() * 14); } });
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
// One face of a wall, in face coordinates (s along it, y up), with holes for the openings O = [{ a, b, bot, top, pts, col }].
// ranges = [{ y0, y1, t }] says which band of the wall texture each height uses (0 stucco, 1 brick, 2 ashlar). colAt(y, t) is the tint.
// Returns uvAt(s, y) so that stains laid over the wall line up with it.
function bld_wallFace(B, len, H, O, ranges, colAt, breaks, uo, flip) {
  const ys = new Set([0, H]), per = t => t === 1 ? 5 : t === 2 ? 3 : 0, V0 = [0.5, 0.1875, 0];
  for (const o of O) { ys.add(clamp(o.bot, 0, H)); ys.add(clamp(o.top, 0, H)); }
  for (const g of ranges) { ys.add(g.y0); ys.add(g.y1); if (per(g.t)) for (let y = g.y0 + per(g.t); y < g.y1 - 0.01; y += per(g.t)) ys.add(y); }
  for (const y of breaks) if (y > 0 && y < H) ys.add(y);
  const Y = [...ys].sort((a, b) => a - b), U = s => (uo + (flip ? -s : s)) / 16;
  const band = y => { const g = ranges.find(g => y >= g.y0 && y < g.y1) || ranges[ranges.length - 1], p = per(g.t); return { t: g.t, base: p ? g.y0 + Math.floor((y - g.y0) / p + 1e-6) * p : 0, p }; };
  const uvAt = (s, y, bd) => { bd = bd || band(Math.min(y, H - 1e-3)); return [U(s), V0[bd.t] + clamp(y - bd.base, bd.p ? 0.02 : 0, bd.p ? bd.p - 0.02 : 7.97) / 16]; };
  for (let i = 0; i < Y.length - 1; i++) {
    const ya = Y[i], yb = Y[i + 1]; if (yb - ya < 1e-4) continue;
    const bd = band((ya + yb) / 2), ca = colAt(ya, bd.t), cb = colAt(yb, bd.t);
    const seg = (p, q) => { if (q - p > 1e-3) B.gq([p, ya, 0], [q, ya, 0], [q, yb, 0], [p, yb, 0], ca, cb, [uvAt(p, ya, bd), uvAt(q, ya, bd), uvAt(q, yb, bd), uvAt(p, yb, bd)]); };
    let cur = 0;
    for (const o of O.filter(o => o.bot < yb - 1e-4 && o.top > ya + 1e-4).sort((p, q) => p.a - q.a)) { seg(cur, Math.min(o.a, len)); cur = Math.max(cur, o.b); }
    seg(cur, len);
  }
  for (const o of O) if (o.pts) {                                                   // the wall between an arch and the square hole cut for it
    const n = o.pts.length, m = (n - 1) >> 1, pt = p => [p[0], p[1], 0], cl = p => o.col || colAt(p[1], band(p[1]).t);
    for (let i = 0; i < n - 1; i++) { const c = i < m ? [o.a, o.top] : [o.b, o.top], p = o.pts[i], q = o.pts[i + 1]; if (Math.abs((p[0] - c[0]) * (q[1] - c[1]) - (p[1] - c[1]) * (q[0] - c[0])) > 1e-6) B.tri3(pt(c), pt(p), pt(q), cl(c), cl(p), cl(q), [uvAt(c[0], c[1]), uvAt(p[0], p[1]), uvAt(q[0], q[1])]); }
  }
  return { uvAt, band };
}
function buildingLook(d) {
  if (!bld_B || bld_B.group !== levelGroup) bld_B = { group: levelGroup, W: bld_merge(), T: bld_merge(), F: bld_merge(), G: bld_merge(), Rt: bld_merge(), Rx: bld_merge(), Rr: bld_merge() };
  bld_build(d, bld_B);
  const list = (L && L.buildings) || [];
  if (!list.includes(d) || d === list[list.length - 1]) bld_flush();
}
// turn the district's batches into meshes (the batches empty themselves)
function bld_flush() {
  const B = bld_B, A = bld_atlas();
  B.W.mesh(bld_mat('wall', () => M('#ffffff', { map: bld_wallTex(), vertexColors: true, flatShading: false })), true);
  B.Rt.mesh(bld_roofMat(false), true); B.Rx.mesh(bld_roofMat(true), true); B.Rr.mesh(bld_roofMat(false), false);
  const tm = () => M('#ffffff', { map: A.tex, vertexColors: true, flatShading: false });
  B.T.mesh(bld_mat('trim', tm), true); B.F.mesh(bld_mat('trim', tm), false);
  B.G.mesh(bld_mat('glow', () => new THREE.MeshBasicMaterial({ map: A.tex, vertexColors: true })), false);
}
function bld_build(d, B) {
  const { x0, x1, z0, z1, h } = d, W = x1 - x0, D = z1 - z0, H = h, A = bld_atlas().R, Tb = B.T, Fb = B.F, Gb = B.G;
  const seed = bld_hash(x0, z0, d.seed), rnd = mulberry32(seed), rr = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length) % a.length];
  const style = d.style || bld_style(d, seed), wall = d.wall || '#d9b98c', flat = d.roof === 'flat', life = d.life !== false;
  const stone = d.trim || (style === 'palazzo' ? '#efe8d8' : pick(['#e8dfcc', '#e4d9c4', '#ece4d2'])), plinth = bld_mix(stone, '#8f8676', 0.3), cornice = bld_mix(wall, '#fff3dc', 0.6);
  const shut = d.shutter || pick(['#3f6b52', '#4f6b58', '#7a3b2e', '#3f5f6a', '#5d6f55', '#6b4a3a', '#2f5a5a']);
  const woodFrame = rnd() < 0.25, plankShut = style === 'warehouse' || rnd() < 0.2, iron = '#2e2e34';
  const sky = (L && L.sky) || 'day', litShare = sky === 'night' ? (d.lit === undefined ? 0.5 : d.lit) : sky === 'dusk' ? (d.lit === undefined ? 0.2 : d.lit * 0.4) : 0;
  const brickWall = d.brick === undefined ? style === 'warehouse' : !!d.brick;
  const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const wallC = bld_rgb(wall), stoneC = bld_rgb(stone), algaeC = bld_rgb('#4f5a3c');
  // the glass takes a little of the sky's colour; lit panes vary in warmth
  const glassTint = sky === 'night' ? [0.5, 0.58, 0.85] : sky === 'dusk' ? [0.98, 0.8, 0.92] : sky === 'gold' ? [1.15, 1.0, 0.8] : [0.96, 1.0, 1.05];
  const glowTint = () => pick([[1, 1, 1], [1, 0.94, 0.82], [1, 0.97, 0.9], [1, 0.9, 0.74]]);
  // face frames: s runs left to right seen from outside, p is how far a thing stands out from the wall
  const FR = { s: { len: W, xf: p => [x0 + p[0], p[1], z1 + p[2]] }, e: { len: D, xf: p => [x1 + p[2], p[1], z1 - p[0]] }, w: { len: D, xf: p => [x0 - p[2], p[1], z0 + p[0]] }, n: { len: W, xf: p => [x1 - p[0], p[1], z0 - p[2]] } };
  const face = side => { const xf = FR[side].xf; Tb.xf = Fb.xf = Gb.xf = B.W.xf = xf; }, world = () => { Tb.xf = Fb.xf = Gb.xf = B.W.xf = null; };
  const edge = (side, y) => bld_free(d, side, y).map(([a, b]) => side === 's' ? [a - x0, b - x0] : side === 'n' ? [x1 - b, x1 - a] : side === 'e' ? [z1 - b, z1 - a] : [a - z0, b - z0]);
  // where water lies against a face, in face coordinates
  const wetIv = side => {
    const out = [], ns = side === 's' || side === 'n';
    for (const w of ((L && L.water) || [])) {
      if (!(side === 's' ? (w.z0 < z1 + 0.4 && w.z1 > z1 + 0.5) : side === 'n' ? (w.z1 > z0 - 0.4 && w.z0 < z0 - 0.5) : side === 'e' ? (w.x0 < x1 + 0.4 && w.x1 > x1 + 0.5) : (w.x1 > x0 - 0.4 && w.x0 < x0 - 0.5))) continue;
      const a = Math.max(ns ? w.x0 : w.z0, ns ? x0 : z0), b = Math.min(ns ? w.x1 : w.z1, ns ? x1 : z1);
      if (b - a > 0.3) out.push(side === 's' ? [a - x0, b - x0] : side === 'n' ? [x1 - b, x1 - a] : side === 'e' ? [z1 - b, z1 - a] : [a - z0, b - z0]);
    }
    return out;
  };
  const wet = { s: wetIv('s'), e: wetIv('e'), w: wetIv('w'), n: wetIv('n') }, isWet = side => wet[side].reduce((t, v) => t + v[1] - v[0], 0) > FR[side].len * 0.5;

  // is the strip just outside an east or west face (s0..s1 along it, ya..yb up) free of level solids?
  const sideClear = (side, s0, s1, ya, yb) => {
    const za = side === 'e' ? z1 - s1 : z0 + s0, zb = side === 'e' ? z1 - s0 : z0 + s1, xa = side === 'e' ? x1 - 0.01 : x0 - 0.4, xb = side === 'e' ? x1 + 0.4 : x0 + 0.01;
    for (const q of bld_levelSolids()) if (q.x0 < xb && q.x1 > xa && q.z0 < zb && q.z1 > za && (q.y0 || 0) < yb && q.y1 > ya) return false;
    return true;
  };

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
    w.disp = style === 'shop' && w.w > w.h * 1.05 && w.y < 1.6 && w.h >= 0.6;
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
    const lim = blockAbove(w.s, w.w / 2, w.y), g = w.kind === 'gothic', top = Math.min(w.y + w.h + (g ? 0.5 : 0.28) * w.w, lim - (g ? 0.34 : 0));
    if (top < w.y + w.h - 0.02) { w.kind = 'rect'; continue; }
    w.top = top; w.arch = true; w.spring = top - Math.min((g ? 0.85 : 0.5) * w.w, (top - w.bot) * 0.6);
    w.pts = bld_archPts(w.s, w.spring, w.w / 2, w.top - w.spring, 8, g ? 'ogee' : '');
  }
  for (const k of doors) {
    k.col = style === 'warehouse' ? pick(['#5b6a70', '#6a5a44', '#4d5d52']) : pick(['#3d4f3a', '#6b2f25', '#4a3324', '#2f4858', '#5a4630', '#4a3324']);
    k.barn = style === 'warehouse' && k.w >= 1.2; k.wet = wet.s.some(v => k.s > v[0] && k.s < v[1]);
    const lim = blockAbove(k.s, k.w / 2, k.h - 0.01), rise = k.w * 0.45;
    if ((style === 'palazzo' || style === 'tower' || k.wet || (style === 'house' && seed % 3 === 1)) && k.h + rise + 0.2 < Math.min(lim, H - 0.6) && !k.barn) { k.arch = true; k.top = k.h + rise; k.pts = bld_archPts(k.s, k.h, k.w / 2, rise, 8); }
    k.lit = litShare > 0 && rnd() < litShare + 0.25;
    k.tile = k.barn ? 'd2' : k.wet ? 'd3' : (style === 'shop' && k.w <= 1.25 && rnd() < 0.6) ? 'd4' : k.w >= 0.95 ? 'd0' : 'd1';
  }
  // cloth awnings over shop windows (the whole row or none)
  const awnCol = typeof d.awning === 'string' ? d.awning : pick(['#b5443a', '#3f6b52', '#2f4d6b', '#c9973a', '#7a3b5e']), awnWant = d.awning !== false && style === 'shop' && (typeof d.awning === 'string' || d.awning === true || seed % 3 !== 0);
  for (const w of wins) w.awn = awnWant && w.y < 1.7 && w.y + w.h < 2.6 && w.s - w.w / 2 > 0.25 && w.s + w.w / 2 < W - 0.25 && blockAbove(w.s, w.w / 2 + 0.15, w.y) > w.y + w.h + 0.62 && !doors.some(k => Math.abs(k.s - w.s) < (k.w + w.w) / 2 + 0.3 && k.top + 0.6 > w.y + w.h) && bld_clear(d, x0 + w.s - w.w / 2 - 0.2, x0 + w.s + w.w / 2 + 0.2, w.y + w.h - 0.1, w.y + w.h + 0.6, 0.75);
  // shutters: open flat, ajar, one leaf shut, or shut
  for (const w of wins) {
    w.lit = litShare > 0 && rnd() < litShare; w.tile = rnd();
    if (w.kind !== 'rect' || w.awn) continue;
    const lw = w.w / 2; let roomL = w.s - w.w / 2 - 0.06, roomR = W - (w.s + w.w / 2) - 0.06;
    for (const o of wins) if (o !== w && o.bot < w.top && o.top > w.bot) { const g = Math.abs(o.s - w.s) - (o.w + w.w) / 2, share = o.kind === 'rect' ? g / 2 : g - 0.12; if (o.s < w.s) roomL = Math.min(roomL, share); else roomR = Math.min(roomR, share); }
    for (const k of doors) if (k.top + 0.15 > w.bot) { const g = Math.abs(k.s - w.s) - (k.w + w.w) / 2 - 0.16; if (k.s < w.s) roomL = Math.min(roomL, g); else roomR = Math.min(roomR, g); }
    const fits = Math.min(roomL, roomR) >= lw + 0.1, t = rnd();
    w.sh = w.balc ? (fits ? 'flat' : null) : !fits ? (t < 0.45 && !w.lit ? 'shut' : null) : w.lit ? (t < 0.7 ? 'flat' : 'ajar') : t < 0.42 ? 'flat' : t < 0.7 ? 'ajar' : t < 0.85 ? 'half' : 'shut';
    w.ang = [rr(0.35, 1.2), rr(0.35, 1.2)]; w.fbox = life && !w.balc && w.sh !== 'shut' && w.y > 0.9 && rnd() < 0.3; w.bed = life && !w.fbox && !w.balc && w.sh && w.sh !== 'shut' && w.y > 2.2 && rnd() < 0.1;
  }
  // string courses just under the sills of the upper rows
  const bands = [];
  if (style === 'palazzo' || style === 'tower' || seed % 5 < 2) for (const y of rowYs) { const by = Math.min(...wins.filter(w => w.y === y).map(w => w.bot)) - 0.2; if (by > 2 && !bands.some(b => Math.abs(b - by) < 0.8)) bands.push(by); }
  if (flat || style === 'tower') { if (H > 4 && !bands.some(b => b > H - 1.3)) bands.push(H - 0.75); }
  // a rusticated stone ground floor ends at the first string course
  let yR = 0;
  if (d.rustic === undefined ? style === 'palazzo' : d.rustic) {
    yR = bands.filter(b => b > 1.9 && b < 3.5).sort((a, b) => a - b)[0] || 0;
    if (!yR) { let lim = Math.min(3.0, H - 1.6); for (const w of wins) if (w.top > 2.0 && w.bot < lim + 0.2) lim = Math.min(lim, w.bot - 0.2); for (const k of doors) if (k.top + 0.25 > lim) lim = 0; if (lim > 1.9) { yR = lim; bands.push(yR); } }
  }

  // ---------- plan the east and west faces (always automatic) ----------
  const sides = [];
  if (D >= 1.3) for (const side of ['e', 'w']) {
    const gr = bld_grid(D, H, style), rows = (lvlRows.length && style !== 'warehouse') ? lvlRows.filter(r => r.h >= 0.75).map(r => ({ y: r.y, h: r.h, w: Math.min(r.w, 0.65) })) : gr.rows, list = [];
    for (const r of (rows.length ? rows : gr.rows)) {
      const fr = bld_free(d, side, r.y + 0.3);
      for (const s of gr.cols) {
        const zc = side === 'e' ? z1 - s : z0 + s;
        if (!bld_in(fr, zc - 0.45) || !bld_in(fr, zc + 0.45) || rnd() < 0.18) continue;
        const t = rnd(); list.push({ s, y: r.y, w: r.w, h: r.h, bot: r.y, top: r.y + r.h, kind: style === 'warehouse' ? 'small' : 'rect', sh: style === 'warehouse' ? null : (gr.cols.length > 1 && D / gr.cols.length < r.w * 2 + 0.3) ? null : t < 0.4 || !sideClear(side, s - r.w * 1.5 - 0.1, s + r.w * 1.5 + 0.1, r.y - 0.1, r.y + r.h + 0.1) ? 'flat' : t < 0.6 ? 'shut' : 'ajar', lit: litShare > 0 && rnd() < litShare * 0.8, tile: rnd() });
      }
    }
    sides.push({ side, list });
  }
  // a Venetian flue climbing one side wall to a chimney on the very edge of the roof
  let flue = null;
  if (life && d.extras !== false && d.chimneys !== 0 && style !== 'tower' && style !== 'warehouse' && H >= 3.4 && D >= 3 && rnd() < 0.6) for (const sd of (rnd() < 0.5 ? sides : sides.slice().reverse())) {
    const s = D * rr(0.3, 0.7), y0f = Math.max(1.9, H - 3.2), wp = FR[sd.side].xf([s, H, -0.05]);
    if (!bld_in(edge(sd.side, y0f), s - 0.3) || !bld_in(edge(sd.side, y0f), s + 0.3) || !bld_roofFree(d, wp[0], wp[2], 0.35) || !sideClear(sd.side, s - 0.35, s + 0.35, y0f - 0.2, H + 1.2)) continue;
    sd.list = sd.list.filter(w => Math.abs(w.s - s) > w.w * (w.sh ? 1.5 : 0.5) + 0.32 || w.top < y0f - 0.1);
    flue = { side: sd.side, s, y0: y0f }; break;
  }

  // ---------- walls ----------
  const ashC = lerp3(stoneC, wallC, 0.2), brickC = lerp3([1.04, 1.04, 1.04], mul(wallC, 1.3), 0.45), breaks = [0.75, 1.5, H - 0.45];
  const colFor = wetF => (y, t) => {
    const c = t === 2 ? ashC : t === 1 ? brickC : wallC, yd = wetF ? 1.5 : 0.75;
    if (y < yd) return lerp3(wetF ? lerp3(c, algaeC, 0.62) : mul(c, 0.88), c, y / yd);
    return y > H - 0.45 && H > 2 ? lerp3(c, mul(c, 0.8), (y - (H - 0.45)) / 0.45) : c;
  };
  const ranges = brickWall ? [{ y0: 0, y1: H, t: 1 }] : yR ? [{ y0: 0, y1: yR, t: 2 }, { y0: yR, y1: H, t: 0 }] : [{ y0: 0, y1: H, t: 0 }];
  const openS = wins.map(w => ({ a: w.s - w.w / 2, b: w.s + w.w / 2, bot: w.bot, top: w.top, pts: w.pts, col: w.kind === 'gothic' ? stoneC : null })).concat(doors.map(k => ({ a: k.s - k.w / 2, b: k.s + k.w / 2, bot: 0, top: k.top, pts: k.pts })));
  const uo = seed % 16, colS = colFor(isWet('s'));
  face('s'); const wS = bld_wallFace(B.W, W, H, openS, ranges, colS, breaks, uo, false);
  face('e'); bld_wallFace(B.W, D, H, [], ranges, colFor(isWet('e')), breaks, uo + W, false);
  face('w'); bld_wallFace(B.W, D, H, [], ranges, colFor(isWet('w')), breaks, uo + 7.3, true);
  face('n'); bld_wallFace(B.W, W, H, [], ranges, (y, t) => mul(colFor(isWet('n'))(y, t), 0.92), breaks, uo + 3.1, false);
  // a soft stain laid a hair in front of the south wall: darkest (or, k < 0, palest) at the middle of its top edge, fading to nothing at the sides and bottom
  const stain = (s0, s1, y0, y1, k, tint) => {
    if (brickWall || y1 - y0 < 0.15) return;
    for (const o of openS) if (o.a < s1 && o.b > s0 && o.bot < y1 && o.top > y0) return;
    const sm = (s0 + s1) / 2, Y = [y0, ...breaks.concat(yR ? [yR] : []).filter(b => b > y0 + 0.02 && b < y1 - 0.02), y1].sort((a, b) => a - b), P = (s, y) => [s, y, 0.004];
    for (let i = 0; i < Y.length - 1; i++) {
      const a = Y[i], b = Y[i + 1], bd = wS.band((a + b) / 2), uv = (s, y) => wS.uvAt(s, y, bd);
      const C = (y, wx) => { const c = colS(y, bd.t), f = k * wx * (y - y0) / (y1 - y0); return tint ? lerp3(c, tint, f) : mul(c, 1 - f); };
      B.W.tri3(P(s0, a), P(sm, a), P(sm, b), C(a, 0), C(a, 1), C(b, 1), [uv(s0, a), uv(sm, a), uv(sm, b)]); B.W.tri3(P(s0, a), P(sm, b), P(s0, b), C(a, 0), C(b, 1), C(b, 0), [uv(s0, a), uv(sm, b), uv(s0, b)]);
      B.W.tri3(P(sm, a), P(s1, a), P(sm, b), C(a, 1), C(a, 0), C(b, 1), [uv(sm, a), uv(s1, a), uv(sm, b)]); B.W.tri3(P(s1, a), P(s1, b), P(sm, b), C(a, 0), C(b, 0), C(b, 1), [uv(s1, a), uv(s1, b), uv(sm, b)]);
    }
  };
  const occ = [];                                         // rectangles of the south face already taken: [s0, s1, y0, y1]
  const freeS = (sa, sb, ya, yb) => sa > 0.04 && sb < W - 0.04 && !occ.some(o => o[0] < sb && o[1] > sa && o[2] < yb && o[3] > ya) && bld_in(edge('s', ya + 0.05), sa) && bld_in(edge('s', ya + 0.05), sb) && bld_in(edge('s', yb - 0.05), sa) && bld_in(edge('s', yb - 0.05), sb);
  const fbox = (side, sa, sb, ya, yb, pa, pb, col, skip = '') => { Fb.xf = FR[side].xf; Fb.box(sa, sb, ya, yb, pa, pb, col, 'n' + skip); };
  // one shutter leaf lw wide hinged at s = hs, opening to the side e (-1 left, 1 right) by the angle a (0 lies back flat on the wall)
  const tileSh = plankShut ? A.s1 : A.s0;
  const leaf = (Q, side, hs, e, lw, ya, yb, a, col) => {
    const base = FR[side].xf, c = Math.cos(a), sn = Math.sin(a), t = 0.034, p0 = 0.012, k = typeof col === 'string' ? bld_rgb(col) : col;
    // local axes: p[0] runs along the leaf (from the hinge for a right leaf, to the hinge for a left one), p[2] through its thickness
    Q.xf = e > 0 ? p => base([hs + p[0] * c - p[2] * sn, p[1], p0 + p[0] * sn + p[2] * c]) : p => base([hs - (lw - p[0]) * c + p[2] * sn, p[1], p0 + (lw - p[0]) * sn + p[2] * c]);
    Q.tq([0, ya, t], [lw, ya, t], [lw, yb, t], [0, yb, t], k, tileSh);
    if (a > 0.05) Q.tq([lw, ya, 0], [0, ya, 0], [0, yb, 0], [lw, yb, 0], mul(k, 0.62), tileSh);
    Q.box(0, lw, ya, yb, 0, t, mul(k, 0.7), 'ns');
  };
  const paneTile = (w, lit) => { const t = w.tile; return w.disp ? (lit ? A.lw : A.gw) : w.kind === 'small' ? (lit ? A.ls : A.gs) : w.kind === 'grille' ? (lit ? A.lg : A.gg) : lit ? (t < 0.34 ? A.l0 : t < 0.8 ? A.l1 : t < 0.88 ? A.l2 : A.l3) : woodFrame ? A.g2 : t < 0.45 ? A.g0 : t < 0.8 ? A.g1 : A.g3; };
  const stoneLo = mul(stoneC, 0.78), stoneDk = mul(stoneC, 0.52);

  // ---------- south face: windows ----------
  for (const w of wins) {
    const s = w.s, hw = w.w / 2, a = s - hw, b = s + hw, sp = w.arch ? w.spring : w.top, shutIn = w.sh === 'shut', r = shutIn ? 0.05 : w.kind === 'small' ? 0.1 : 0.15, po = (w.kind !== 'small' || w.disp) ? 0.045 : 0;
    const lit = w.lit && !shutIn, tint = lit ? glowTint() : glassTint;
    face('s');
    // the reveal: jambs, sill and head set back into the wall (the jamb and head stand out as far as the stone surround)
    Tb.quad([a, w.bot, po], [a, w.bot, -r], [a, sp, -r], [a, sp, po], stoneLo); Tb.quad([b, w.bot, -r], [b, w.bot, po], [b, sp, po], [b, sp, -r], stoneC);
    Tb.quad([a, w.bot, 0], [b, w.bot, 0], [b, w.bot, -r], [a, w.bot, -r], stoneC);
    if (w.arch) for (let i = 0; i < w.pts.length - 1; i++) { const p = w.pts[i], q = w.pts[i + 1]; Tb.quad([p[0], p[1], po], [p[0], p[1], -r], [q[0], q[1], -r], [q[0], q[1], po], i < (w.pts.length - 1) / 2 ? stoneLo : stoneDk); }
    else Tb.quad([a, w.top, -r], [b, w.top, -r], [b, w.top, 0], [a, w.top, 0], stoneDk);
    // the glass (or the closed shutters) at the back of it
    if (shutIn) { const c1 = bld_mix(shut, '#000000', 0.1); Fb.tq([a, w.bot, -r], [s - 0.006, w.bot, -r], [s - 0.006, w.top, -r], [a, w.top, -r], c1, tileSh); Fb.tq([s + 0.006, w.bot, -r], [b, w.bot, -r], [b, w.top, -r], [s + 0.006, w.top, -r], shut, tileSh); }
    else {
      const Gq = lit ? Gb : Fb;
      Gq.tq([a, w.bot, -r], [b, w.bot, -r], [b, sp, -r], [a, sp, -r], tint, paneTile(w, lit));
      if (w.arch) Gq.tq([a, sp, -r], [b, sp, -r], [b, w.top, -r], [a, w.top, -r], tint, w.kind === 'gothic' ? (lit ? A.lt : A.gt) : (lit ? A.lf : A.gf));
    }
    // the stone surround
    if (w.kind !== 'small' || w.disp) { Fb.box(a - 0.085, a, w.bot, sp, 0, po, stone, 'nbet'); Fb.box(b, b + 0.085, w.bot, sp, 0, po, stone, 'nbwt'); }
    if (w.arch) {
      Fb.arch(w.pts, 0, po + 0.01, 0.09, stone);
      Fb.box(a - 0.12, a + 0.01, sp - 0.05, sp + 0.04, 0, po + 0.03, stone, 'n'); Fb.box(b - 0.01, b + 0.12, sp - 0.05, sp + 0.04, 0, po + 0.03, stone, 'n');            // imposts
      if (w.kind === 'round') Fb.box(s - 0.055, s + 0.055, w.top - 0.03, w.top + 0.14, 0, po + 0.045, stone, 'n');                                                     // keystone
      else { Fb.box(a - 0.13, b + 0.13, w.top + 0.12, w.top + 0.19, 0, po + 0.02, stone, 'n'); Fb.frustum(s, po, w.top + 0.03, w.top + 0.2, 0.05, 0.0, stone); Fb.box(a - 0.13, a - 0.085, sp, w.top + 0.12, 0, po, stone, 'ntb'); Fb.box(b + 0.085, b + 0.13, sp, w.top + 0.12, 0, po, stone, 'ntb'); }   // Gothic: a square stone field with a finial
    } else Fb.box(a - 0.12, b + 0.12, w.top, w.top + (w.kind === 'grille' || w.disp ? 0.13 : 0.1), 0, po + 0.025, stone, 'n');
    occ.push([a - 0.14, b + 0.14, w.bot - 0.25, w.top + 0.22]);
    if (!w.balc) { Tb.box(a - 0.14, b + 0.14, w.bot - 0.085, w.bot, 0, 0.14, stone, 'n'); Fb.box(a - 0.09, b + 0.09, w.bot - 0.13, w.bot - 0.085, 0, 0.07, plinth, 'nt'); }
    else {
      const bw = hw + 0.24, yb = w.bot, ironB = style !== 'palazzo' && seed % 2 === 0, rc = ironB ? '#34343a' : stone;
      Tb.box(s - bw, s + bw, yb - 0.09, yb, 0, 0.33, stone, 'n'); Fb.box(s - bw + 0.03, s + bw - 0.03, yb - 0.13, yb - 0.09, 0, 0.29, plinth, 'nt');
      for (const e of [-1, 1]) { const cx = s + e * (bw - 0.13); Tb.box(cx - 0.045, cx + 0.045, yb - 0.25, yb - 0.13, 0, 0.24, stone, 'nt'); Tb.box(cx - 0.045, cx + 0.045, yb - 0.36, yb - 0.25, 0, 0.12, stone, 'nt'); }   // corbels
      const n = Math.max(3, Math.round(bw * 2 / (ironB ? 0.11 : 0.17))), th = 0.012, pr = 0.28;
      for (let i = 0; i <= n; i++) { const bx = s - bw + 0.04 + (bw * 2 - 0.08) * i / n; if (ironB) Fb.box(bx - th, bx + th, yb, yb + 0.42, pr - th, pr + th, rc, 'tbn'); else { Fb.frustum(bx, pr, yb, yb + 0.2, 0.022, 0.042, rc); Fb.frustum(bx, pr, yb + 0.2, yb + 0.4, 0.042, 0.02, rc); } }
      for (const e of [-1, 1]) for (let i = 1; i <= 2; i++) { const bx = s + e * (bw - 0.04), bp = pr * i / 3 + 0.02; if (ironB) Fb.box(bx - th, bx + th, yb, yb + 0.42, bp - th, bp + th, rc, 'tb'); else { Fb.frustum(bx, bp, yb, yb + 0.2, 0.022, 0.042, rc); Fb.frustum(bx, bp, yb + 0.2, yb + 0.4, 0.042, 0.02, rc); } }
      const rt = ironB ? 0.025 : 0.05, ry = yb + (ironB ? 0.42 : 0.4);
      Tb.box(s - bw, s + bw, ry, ry + rt * 1.2, pr - rt, pr + rt, rc, ''); Tb.box(s - bw, s - bw + rt * 2, ry, ry + rt * 1.2, 0, pr - rt, rc, 'ns'); Tb.box(s + bw - rt * 2, s + bw, ry, ry + rt * 1.2, 0, pr - rt, rc, 'ns');
      if (ironB) { Tb.box(s - bw, s + bw, yb + 0.05, yb + 0.07, pr - th, pr + th, rc, ''); if (life) for (const e of [-1, 1]) { const px = s + e * (bw - 0.16); Tb.frustum(px, 0.2, yb, yb + 0.14, 0.05, 0.07, '#b8583a'); Tb.frustum(px, 0.2, yb + 0.14, yb + 0.36, 0.1, 0.02, pick(['#4e7a48', '#3f6b40', '#5c8a4c'])); } }
      occ.push([s - bw - 0.03, s + bw + 0.03, yb - 0.4, yb + 0.5]);
    }
    if (w.sh && !shutIn) {
      const lw = hw - 0.004, c1 = bld_rgb(bld_mix(shut, '#000000', rr(0, 0.12))), c2 = bld_rgb(bld_mix(shut, '#fff2d8', rr(0, 0.12)));
      for (const e of [-1, 1]) {
        const col = e < 0 ? c1 : c2;
        if (w.sh === 'half' && e > 0) { face('s'); Tb.tq([s + 0.006, w.bot, 0.03], [b, w.bot, 0.03], [b, w.top, 0.03], [s + 0.006, w.top, 0.03], col, tileSh); Tb.quad([s + 0.006, w.bot, 0], [s + 0.006, w.bot, 0.03], [s + 0.006, w.top, 0.03], [s + 0.006, w.top, 0], mul(col, 0.7)); continue; }
        const ang = w.sh === 'ajar' ? Math.min(w.ang[e < 0 ? 0 : 1], Math.asin(Math.min(1, 0.24 / lw))) : 0;
        leaf(Tb, 's', s + e * (hw + (ang ? 0.02 : 0.095)), e, lw, w.bot + 0.01, w.top - 0.01, ang, col);
      }
      occ.push([a - 0.1 - lw, b + 0.1 + lw, w.bot, w.top]);
    }
    face('s');
    if (w.awn) {
      // a striped cloth awning on iron arms, with a scalloped valance
      const sa = a - 0.14, sb = b + 0.14, ya = w.top + 0.46, yf = w.top + 0.17, pf = 0.52, n = Math.max(3, Math.round((sb - sa) / 0.21)) | 1, cA = bld_rgb(awnCol), cB = bld_rgb('#efe2c4');
      for (let i = 0; i < n; i++) {
        const u0 = sa + (sb - sa) * i / n, u1 = sa + (sb - sa) * (i + 1) / n, c = i % 2 ? cB : cA, um = (u0 + u1) / 2;
        Tb.quad([u0, yf, pf], [u1, yf, pf], [u1, ya, 0.02], [u0, ya, 0.02], c);
        Tb.quad([u0, yf - 0.09, pf], [u1, yf - 0.09, pf], [u1, yf, pf], [u0, yf, pf], mul(c, 0.86)); Tb.tri([u0, yf - 0.09, pf], [um, yf - 0.15, pf], [u1, yf - 0.09, pf], mul(c, 0.86));
      }
      Tb.quad([sa, ya, 0.02], [sb, ya, 0.02], [sb, yf, pf], [sa, yf, pf], mul(lerp3(cA, cB, 0.5), 0.55));
      for (const u of [sa, sb]) Tb.box(u - 0.012, u + 0.012, yf - 0.02, yf, 0, pf, iron, 'nt');
      occ.push([sa - 0.05, sb + 0.05, w.top, ya + 0.05]);
    }
    if (w.fbox && bld_clear(d, x0 + a - 0.1, x0 + b + 0.1, w.bot - 0.1, w.bot + 0.35)) {
      Tb.box(a - 0.04, b + 0.04, w.bot, w.bot + 0.12, 0.05, 0.22, pick(['#a85a3c', '#8a5a3a', '#b86a48']), 'nb'); Tb.box(a - 0.02, b + 0.02, w.bot + 0.12, w.bot + 0.21, 0.06, 0.22, pick(['#4e7a48', '#5c8a4c', '#3f6b40']), 'nb');
      const fc = pick(['#d8433a', '#e88aa0', '#f4efe6', '#e9c46a', '#c0448a']), gc = pick(['#4e7a48', '#3f6b40']);
      for (let i = 0, n = 3 + (w.w > 0.65 ? 1 : 0); i < n; i++) { const fx = a + 0.03 + (w.w - 0.06) * (i + 0.5) / n + rr(-0.03, 0.03), fp = rr(0.1, 0.19); Fb.box(fx - 0.05, fx + 0.05, w.bot + 0.19, w.bot + 0.29, fp - 0.04, fp + 0.06, fc, 'nb'); if (rnd() < 0.5) Fb.box(fx - 0.03, fx + 0.03, w.bot - 0.02 - rr(0.05, 0.16), w.bot + 0.03, 0.22, 0.235, gc, 'nt'); }
    }
    if (w.bed && bld_clear(d, x0 + a, x0 + b, w.bot - 0.6, w.bot + 0.1)) { const c = pick(['#f1ece0', '#e8d7c0', '#c9d6e4', '#e9c7c0']), bw = hw * rr(0.55, 0.85), bx = s + rr(-0.06, 0.06); Tb.box(bx - bw, bx + bw, w.bot - rr(0.35, 0.52), w.bot + 0.015, 0.142, 0.16, c, 'n'); Tb.box(bx - bw, bx + bw, w.bot, w.bot + 0.015, -0.1, 0.16, c, 'nsb'); Tb.box(bx - bw, bx + bw, w.bot - 0.12, w.bot - 0.09, 0.16, 0.163, bld_mix(c, '#8a5a6a', 0.4), 'n'); }
    // rain has run off the ends of the sill for years
    if (!w.balc && !w.awn) { const lowest = Math.max(0.32, ...openS.filter(o => o.a < b + 0.2 && o.b > a - 0.2 && o.top < w.bot).map(o => o.top + 0.28)); stain(a - 0.22, b + 0.22, Math.max(lowest, w.bot - rr(0.55, 1.0)), w.bot - 0.085, rr(0.16, 0.3)); }
  }
  // ---------- south face: doors, signs, lanterns ----------
  const signCol = typeof d.sign === 'string' ? d.sign : pick(['#2f4d3c', '#6b2a22', '#243a52', '#3a3028', '#5a3d6b']);
  let signed = false, numbered = false;
  doors.forEach((k, i) => {
    const s = k.s, hw = k.w / 2, a = s - hw, b = s + hw, r = 0.2, po = 0.07, dc = mul(bld_rgb(k.col), 1.18), glazed = k.tile === 'd4', lit = k.lit && glazed;
    face('s');
    Tb.quad([a, 0, po], [a, 0, -r], [a, k.h, -r], [a, k.h, po], stoneLo); Tb.quad([b, 0, -r], [b, 0, po], [b, k.h, po], [b, k.h, -r], stoneC);
    if (k.arch) for (let j = 0; j < k.pts.length - 1; j++) { const p = k.pts[j], q = k.pts[j + 1]; Tb.quad([p[0], p[1], po], [p[0], p[1], -r], [q[0], q[1], -r], [q[0], q[1], po], j < (k.pts.length - 1) / 2 ? stoneLo : stoneDk); }
    else Tb.quad([a, k.h, -r], [b, k.h, -r], [b, k.h, 0], [a, k.h, 0], stoneDk);
    Tb.box(a, b, 0, 0.1, -r, 0, plinth, 'nbew');                                    // the inner step
    (lit ? Gb : Fb).tq([a, 0.1, -r], [b, 0.1, -r], [b, k.h, -r], [a, k.h, -r], lit ? [1, 1, 1] : dc, lit ? A.d5 : A[k.tile]);
    if (k.arch) { const fl = k.lit; (fl ? Gb : Fb).tq([a, k.h, -r], [b, k.h, -r], [b, k.top, -r], [a, k.top, -r], fl ? glowTint() : glassTint, fl ? A.lf : A.gf); Fb.box(a, b, k.h - 0.04, k.h + 0.04, -r, -r + 0.05, stone, 'n'); }
    if (!glazed && !k.barn) for (const e of (k.w >= 0.95 ? [-1, 1] : [1])) Fb.box(s + e * (k.w >= 0.95 ? 0.09 : hw - 0.14) - 0.025, s + e * (k.w >= 0.95 ? 0.09 : hw - 0.14) + 0.025, k.h * 0.5, k.h * 0.5 + 0.09, -r, -r + 0.035, '#d8b24a', 'n');
    Fb.box(a - 0.11, a, 0, k.h, 0, po, stone, 'nbe'); Fb.box(b, b + 0.11, 0, k.h, 0, po, stone, 'nbw');
    if (k.arch) { Fb.arch(k.pts, 0, po, 0.11, stone); Fb.box(s - 0.07, s + 0.07, k.top - 0.02, k.top + 0.17, 0, po + 0.04, stone, 'n'); Fb.box(a - 0.14, a + 0.01, k.h - 0.04, k.h + 0.05, 0, po + 0.025, stone, 'n'); Fb.box(b - 0.01, b + 0.14, k.h - 0.04, k.h + 0.05, 0, po + 0.025, stone, 'n'); }
    else { Fb.box(a - 0.15, b + 0.15, k.h, k.h + 0.14, 0, po + 0.03, stone, 'n'); if (style === 'palazzo' || k.w >= 1.3) Fb.box(a - 0.19, b + 0.19, k.h + 0.14, k.h + 0.18, 0, po + 0.07, stone, 'n'); }
    if (k.wet) for (let j = 0; j < 3; j++) Fb.box(a - 0.15, b + 0.15, CONFIG.world.waterY - 0.1, -0.19 * (j + 1), 0.05 + j * 0.2, 0.05 + (j + 1) * 0.2, bld_mix(stone, '#4a5a44', 0.15 + j * 0.22), 'nb');   // water steps
    else Fb.box(a - 0.2, b + 0.2, 0, 0.07, 0, 0.27, plinth, 'nb');
    occ.push([a - 0.16, b + 0.16, 0, k.top + 0.2]);
    // shop sign over the door and a lantern beside it
    const wantSign = !(d.sign === false || !(style === 'shop' || d.sign) || (signed && (i % 2 || doors.length < 3)));
    const bw = clamp(k.w + 0.5, 1.2, 1.8) / 2, ya = k.top + 0.22, yb = ya + 0.32;
    if (wantSign && yb < H - 0.45 && freeS(s - bw, s + bw, ya - 0.02, yb) && bld_clear(d, x0 + s - bw, x0 + s + bw, ya, yb)) {
      signed = true; occ.push([s - bw, s + bw, ya, yb]);
      Fb.box(s - bw, s + bw, ya, yb, 0, 0.05, signCol, 'n'); Fb.box(s - bw - 0.02, s + bw + 0.02, yb, yb + 0.03, 0, 0.07, bld_mix(signCol, '#000000', 0.3), 'n');
      const q = (sa, sb, y0q, y1q, c) => Fb.quad([sa, y0q, 0.053], [sb, y0q, 0.053], [sb, y1q, 0.053], [sa, y1q, 0.053], c);
      q(s - bw + 0.04, s + bw - 0.04, ya + 0.035, ya + 0.055, '#d8b24a'); q(s - bw + 0.04, s + bw - 0.04, yb - 0.055, yb - 0.035, '#d8b24a');
      for (let x = s - bw + 0.14; x < s + bw - 0.2;) { const lw2 = rr(0.05, 0.11); q(x, x + lw2, ya + 0.1, yb - 0.1 - (rnd() < 0.3 ? 0.04 : 0), '#efe2b8'); x += lw2 + (rnd() < 0.2 ? 0.1 : 0.035); }
    }
    if (d.sign !== false && (style === 'shop' || d.sign || style === 'palazzo' || seed % 3 === 0)) for (const e of (seed % 2 ? [1, -1] : [-1, 1])) {
      const ls = s + e * (hw + 0.38), ly = Math.min(2.25, H - 1.0);
      if (ly < k.h * 0.8 || !freeS(ls - 0.12, ls + 0.12, ly - 0.2, ly + 0.3) || !bld_clear(d, x0 + ls - 0.15, x0 + ls + 0.15, ly - 0.25, ly + 0.3)) continue;
      occ.push([ls - 0.12, ls + 0.12, ly - 0.2, ly + 0.3]);
      Fb.box(ls - 0.015, ls + 0.015, ly + 0.2, ly + 0.23, 0, 0.26, iron, 'n'); Fb.box(ls - 0.015, ls + 0.015, ly + 0.02, ly + 0.2, 0, 0.03, iron, 'n'); Fb.box(ls - 0.04, ls + 0.04, ly - 0.02, ly + 0.26, 0, 0.012, iron, 'n');
      Fb.box(ls - 0.07, ls + 0.07, ly + 0.14, ly + 0.17, 0.13, 0.27, iron, ''); Fb.frustum(ls, 0.2, ly + 0.17, ly + 0.23, 0.06, 0.01, iron); Fb.box(ls - 0.06, ls + 0.06, ly - 0.05, ly - 0.02, 0.14, 0.26, iron, '');
      (litShare ? Gb : Fb).box(ls - 0.05, ls + 0.05, ly - 0.02, ly + 0.14, 0.15, 0.25, litShare ? '#ffd98a' : '#e8dcb4', 'tb');
      break;
    }
    // the house number
    if (life && !numbered && !k.barn && style !== 'warehouse') for (const e of [1, -1]) { const ns2 = s + e * (hw + 0.3), ny = Math.min(1.62, k.h - 0.1); if (!freeS(ns2 - 0.11, ns2 + 0.11, ny - 0.02, ny + 0.14)) continue; numbered = true; occ.push([ns2 - 0.11, ns2 + 0.11, ny - 0.02, ny + 0.14]); Fb.tq([ns2 - 0.1, ny, 0.011], [ns2 + 0.1, ny, 0.011], [ns2 + 0.1, ny + 0.125, 0.011], [ns2 - 0.1, ny + 0.125, 0.011], [1, 1, 1], A['n' + (seed + i) % 4]); break; }
  });
  // ---------- trim on the east and west faces: flat panes, with everything else standing well out so it reads edge-on ----------
  for (const sd of sides) for (const w of sd.list) {
    const s = w.s, hw = w.w / 2, a = s - hw, b = s + hw, shutIn = w.sh === 'shut', lit = w.lit && !shutIn;
    face(sd.side);
    Fb.box(a - 0.12, b + 0.12, w.bot - 0.08, w.bot, 0, 0.13, stone, 'n'); Fb.box(a - 0.1, b + 0.1, w.top, w.top + 0.09, 0, 0.07, stone, 'n');
    Fb.box(a - 0.07, a, w.bot, w.top, 0, 0.04, stone, 'ntb'); Fb.box(b, b + 0.07, w.bot, w.top, 0, 0.04, stone, 'ntb');
    if (shutIn) { Fb.tq([a, w.bot, 0.02], [s - 0.006, w.bot, 0.02], [s - 0.006, w.top, 0.02], [a, w.top, 0.02], shut, tileSh); Fb.tq([s + 0.006, w.bot, 0.02], [b, w.bot, 0.02], [b, w.top, 0.02], [s + 0.006, w.top, 0.02], bld_mix(shut, '#fff2d8', 0.08), tileSh); }
    else (lit ? Gb : Fb).tq([a, w.bot, 0.012], [b, w.bot, 0.012], [b, w.top, 0.012], [a, w.top, 0.012], lit ? glowTint() : glassTint, paneTile(w, lit));
    if (w.sh && !shutIn) for (const e of [-1, 1]) leaf(Fb, sd.side, s + e * (hw + (w.sh === 'ajar' ? 0.02 : 0.08)), e, hw - 0.004, w.bot + 0.01, w.top - 0.01, w.sh === 'ajar' ? Math.min(rr(0.4, 1.1), Math.asin(Math.min(1, 0.26 / hw))) : 0, bld_rgb(bld_mix(shut, e < 0 ? '#000000' : '#fff2d8', 0.08)));
    if (life && !shutIn && w.sh && w.y > 0.9 && rnd() < 0.22 && sideClear(sd.side, a - 0.1, b + 0.1, w.bot - 0.1, w.top)) { face(sd.side); Fb.box(a - 0.04, b + 0.04, w.bot, w.bot + 0.12, 0.05, 0.22, '#a85a3c', 'nb'); Fb.box(a - 0.02, b + 0.02, w.bot + 0.12, w.bot + 0.25, 0.06, 0.22, pick(['#4e7a48', '#d8433a', '#e88aa0', '#5c8a4c']), 'nb'); }
  }
  if (flue) {
    const s = flue.s, fc = bld_mix(wall, '#fff3dc', 0.3); face(flue.side);
    Tb.box(s - 0.2, s + 0.2, flue.y0 + 0.16, H + 0.02, 0, 0.15, fc, 'nt'); Tb.box(s - 0.2, s + 0.2, flue.y0 + 0.08, flue.y0 + 0.16, 0, 0.1, stone, 'nt'); Tb.box(s - 0.16, s + 0.16, flue.y0, flue.y0 + 0.08, 0, 0.05, stone, 'nt');
  }
  // ---------- base course, string courses, cornice and quoins, only where no neighbour stands against the wall ----------
  const quoin = d.quoins === undefined ? (style === 'palazzo' || style === 'tower' || seed % 4 === 0) : d.quoins;
  for (const side of ['s', 'e', 'w']) {
    let iv = edge(side, 0.35); if (side === 's') for (const k of doors) iv = bld_cut(iv, k.s - k.w / 2 - 0.11, k.s + k.w / 2 + 0.11);
    const pc = isWet(side) ? bld_mix(plinth, '#4f5a3c', 0.4) : plinth;
    for (const [a, b] of iv) { fbox(side, a, b, 0, 0.3, 0, 0.055, pc, 'b'); fbox(side, a, b, 0.3, 0.34, 0, 0.03, pc, 'b'); }
    const list = side === 's' ? wins.concat(doors.map(k => ({ s: k.s, w: k.w + 0.2, bot: 0, top: k.top + 0.15 }))) : (sides.find(q => q.side === side) || { list: [] }).list;
    for (const by of bands) {
      let bv = edge(side, by + 0.1);
      for (const w of list) if (w.bot - 0.12 < by + 0.05 && w.top + 0.14 > by - 0.05) bv = bld_cut(bv, w.s - w.w / 2 - (w.balc ? 0.26 : 0.15), w.s + w.w / 2 + (w.balc ? 0.26 : 0.15));
      if (flue && flue.side === side && by > flue.y0) bv = bld_cut(bv, flue.s - 0.21, flue.s + 0.21);
      for (const [a, b] of bv) { fbox(side, a, b, by - 0.05, by + 0.05, 0, 0.06, stone); fbox(side, a, b, by - 0.09, by - 0.05, 0, 0.03, stone, 't'); }
    }
    for (let [a, b] of edge(side, h - 0.3)) {
      if (flue && flue.side === side && flue.s > a && flue.s < b) { fbox(side, a, flue.s - 0.2, h - 0.27, h - (flat ? 0.02 : 0.07), 0, flat ? 0.1 : 0.09, cornice, flat ? '' : 't'); a = flue.s + 0.2; }
      fbox(side, a, b, h - 0.27, h - (flat ? 0.02 : 0.07), 0, flat ? 0.1 : 0.09, cornice, flat ? '' : 't'); fbox(side, a, b, h - 0.33, h - 0.27, 0, 0.045, cornice, 't');
      if (style === 'palazzo' || style === 'tower') { fbox(side, a, b, h - 0.42, h - 0.33, 0, 0.045, stone, 't'); for (let x = a + 0.1; x < b - 0.12; x += 0.3) fbox(side, x, x + 0.12, h - 0.52, h - 0.42, 0, side === 's' ? 0.06 : 0.07, stone, 't'); }
    }
    // corner stones, long and short by turns
    if (quoin && !brickWall) { face(side); for (const end of [0, 1]) {
      const at = end ? FR[side].len : 0, yq0 = Math.max(0.36, yR ? yR + 0.07 : 0), yq1 = H - (style === 'palazzo' || style === 'tower' ? 0.56 : 0.36);
      if (!bld_in(edge(side, H * 0.5), end ? at - 0.05 : 0.05) || !bld_in(edge(side, H - 0.5), end ? at - 0.05 : 0.05)) continue;
      for (let y = yq0, k = 0; y + 0.26 < yq1; y += 0.3, k++) {
        const l = k % 2 ? 0.2 : 0.34, sa = end ? at - l : 0, sb = end ? at : l;
        if (side === 's' ? occ.some(o => o[0] < sb + 0.03 && o[1] > sa - 0.03 && o[2] < y + 0.27 && o[3] > y) : list.some(w => w.s - w.w * (w.sh ? 1.5 : 0.5) - 0.12 < sb && w.s + w.w * (w.sh ? 1.5 : 0.5) + 0.12 > sa && w.bot - 0.1 < y + 0.27 && w.top + 0.1 > y)) continue;
        if (!bld_in(edge(side, y + 0.1), end ? at - 0.05 : 0.05)) continue;
        const c = mul(stoneC, k % 2 ? 0.95 : 1.02);
        Fb.quad([sa, y, 0.022], [sb, y, 0.022], [sb, y + 0.27, 0.022], [sa, y + 0.27, 0.022], c); Fb.quad([sa, y + 0.27, 0.022], [sb, y + 0.27, 0.022], [sb, y + 0.27, 0], [sa, y + 0.27, 0], c);
        if (end) Fb.quad([sa, y, 0], [sa, y, 0.022], [sa, y + 0.27, 0.022], [sa, y + 0.27, 0], mul(c, 0.8)); else Fb.quad([sb, y, 0.022], [sb, y, 0], [sb, y + 0.27, 0], [sb, y + 0.27, 0.022], mul(c, 0.8));
      }
      if (side === 's') occ.push(end ? [W - 0.36, W, 0.3, H] : [0, 0.36, 0.3, H]);
    } }
  }
  world();
  // ---------- small life on the south face ----------
  face('s');
  if (life && !flat && style !== 'warehouse') for (const s of (seed % 2 ? [0.13, W - 0.13] : [W - 0.13, 0.13])) {
    // a drainpipe from the gutter to the ground, in weathered copper
    if (!freeS(s - 0.07, s + 0.07, 0.35, H - 0.1) || !bld_in(edge('s', H - 0.3), s) || !bld_clear(d, x0 + s - 0.1, x0 + s + 0.1, 0.3, H)) continue;
    const pc = '#61766a'; occ.push([s - 0.07, s + 0.07, 0.3, H]);
    Fb.box(s - 0.032, s + 0.032, 0.36, H - 0.2, 0.035, 0.1, pc, 'ntb'); Fb.box(s - 0.032, s + 0.032, H - 0.2, H - 0.13, 0.035, 0.26, pc, 'n'); Fb.box(s - 0.05, s + 0.05, 0.3, 0.38, 0.02, 0.13, bld_mix(pc, '#000000', 0.2), 'nb');
    for (let y = 1.3; y < H - 0.5; y += 1.5) Fb.box(s - 0.045, s + 0.045, y, y + 0.04, 0, 0.11, bld_mix(pc, '#000000', 0.25), 'n');
    stain(s - 0.2, s + 0.2, 0.34, 0.9, 0.35, algaeC);
    break;
  }
  if (life && style !== 'warehouse' && seed % 5 === 1 && H >= 3) for (let i = 0; i < 8; i++) {
    // a wall shrine: a little painting under its own tiled roof, with a candle
    const s = rr(0.6, W - 0.6), y = rr(1.55, 1.9);
    if (!freeS(s - 0.34, s + 0.34, y - 0.1, y + 0.8) || !bld_clear(d, x0 + s - 0.34, x0 + s + 0.34, y - 0.1, y + 0.8)) continue;
    occ.push([s - 0.34, s + 0.34, y - 0.1, y + 0.8]);
    Fb.box(s - 0.21, s + 0.21, y, y + 0.52, 0, 0.05, stone, 'n'); Fb.tq([s - 0.15, y + 0.05, 0.052], [s + 0.15, y + 0.05, 0.052], [s + 0.15, y + 0.47, 0.052], [s - 0.15, y + 0.47, 0.052], [1, 1, 1], A.sh);
    Fb.box(s - 0.25, s + 0.25, y - 0.05, y, 0, 0.16, stone, 'n'); Fb.box(s - 0.04, s + 0.04, y - 0.12, y - 0.05, 0, 0.1, stone, 'nt');
    const rc = '#b8583a'; Fb.quad([s - 0.3, y + 0.5, 0.22], [s, y + 0.7, 0.22], [s, y + 0.7, 0], [s - 0.3, y + 0.5, 0], rc); Fb.quad([s, y + 0.7, 0.22], [s + 0.3, y + 0.5, 0.22], [s + 0.3, y + 0.5, 0], [s, y + 0.7, 0], bld_mix(rc, '#000000', 0.15)); Fb.tri([s - 0.3, y + 0.5, 0.2], [s + 0.3, y + 0.5, 0.2], [s, y + 0.7, 0.2], stoneLo);
    Fb.quad([s + 0.3, y + 0.5, 0.22], [s - 0.3, y + 0.5, 0.22], [s - 0.3, y + 0.5, 0], [s + 0.3, y + 0.5, 0], stoneDk);
    (litShare ? Gb : Fb).box(s + 0.1, s + 0.14, y, y + 0.09, 0.08, 0.12, litShare ? '#ffcf7a' : '#b3271e', 'nb'); Fb.box(s - 0.16, s - 0.08, y, y + 0.07, 0.07, 0.13, '#a85a3c', 'nb'); Fb.box(s - 0.17, s - 0.07, y + 0.07, y + 0.15, 0.06, 0.14, pick(['#d8433a', '#f4efe6', '#e9c46a']), 'nb');
    break;
  }
  // grime washed down from the eaves, and a pale patch or two where the wall was made good
  for (let i = 0, n = Math.round(W * 0.7); i < n; i++) { const s = rr(0.2, W - 0.6), w = rr(0.25, 0.7), len = rr(0.5, 1.9); stain(s, s + w, H - 0.33 - len, H - 0.33, rr(0.14, 0.3)); }
  world();

  // ---------- roof ----------
  const ax = d.ridge === 'x' || d.ridge === 'z' ? d.ridge : (Math.abs(W - D) < 0.6 ? (seed % 2 ? 'x' : 'z') : W > D ? 'x' : 'z');    // the way the ridge runs
  const run = ax === 'x' ? W : D, nR = Math.floor(run / 0.25), off = (run - nR * 0.25) / 2, Rf = flat ? B.Rx : B.Rt, ruo = ((seed >> 3) % 32) / 32, rvo = (seed % 16) / 16;   // each roof takes its own piece of the tile picture
  Rf.uvf = B.Rr.uvf = flat ? p => [(p[0] - x0) / 4, (p[2] - z0) / 4] : ax === 'x' ? p => [(p[0] - x0 - off) / 8 + ruo, (z0 - p[2]) / 8 + rvo] : p => [(z0 + off - p[2]) / 8 + ruo, (p[0] - x0) / 8 + rvo];
  const tint = d.tiles || (flat ? pick(['#ffffff', '#f4ead8', '#efe6dc']) : pick(['#ffffff', '#fff0e0', '#f3dccc', '#ffe6d0', '#ecd9cf', '#fff6ea', '#e9cdb6', '#f1d3c6', '#e2d2c2', '#ffdcc0', '#e6c2aa', '#f7e2d2']));
  const tA = mul(bld_rgb(tint), flat ? 1 : 1.06), tB = mul(tA, 0.9), under = mul(tA, 0.36), fascia = mul(tA, 0.62);
  const fS = bld_free(d, 's', h - 0.3), fN = bld_free(d, 'n', h - 0.3), fE = bld_free(d, 'e', h - 0.3), fW = bld_free(d, 'w', h - 0.3);
  const ovS = flat ? 0 : ax === 'x' ? 0.2 : 0.1, ovN = ovS, ovE = flat ? 0 : ax === 'z' ? 0.2 : 0.1, ovW = ovE, th = 0.07;
  // v0.8.2: the roof is still one flat plane (the cat walks on it), but it is drawn as slopes: each face has its own baked light (the sun is
  // always in the west), and about half the gabled roofs are drawn hipped, with their ends turned down and hip ridges to the corners.
  const across = ax === 'x' ? D : W, u0 = ax === 'x' ? x0 : z0, u1 = ax === 'x' ? x1 : z1, w0 = ax === 'x' ? z0 : x0, w1 = ax === 'x' ? z1 : x1, wm = (w0 + w1) / 2;
  const RP = (u, v) => ax === 'x' ? [u, h, v] : [v, h, u];
  const upTri = (a, b, c, col, uv) => { const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0; if (up) Rf.tri(a, b, c, col, uv); else Rf.tri(a, c, b, col, uv && [uv[0], uv[2], uv[1]]); };
  const upQuad = (a, b, c, e, col, uvf) => { upTri(a, b, c, col, uvf && [uvf(a), uvf(b), uvf(c)]); upTri(a, c, e, col, uvf && [uvf(a), uvf(c), uvf(e)]); };
  const hipOK = !flat && d.hip !== false && style !== 'tower' && run >= 4 && across >= 2.4 && (d.hip === true || bld_hash(x0, z0, 77) % 100 < 55);
  const hipT = hipOK ? Math.min(run * 0.3, across / 2 * rr(0.75, 1.1)) : 0;
  // face tints: [first slope, second slope, low end, high end]. Ridge along x: south, north, west end, east end. Along z: west, east, north end, south end.
  const tS1 = ax === 'x' ? tA : mul(tA, 1.05), tS2 = ax === 'x' ? mul(tA, 0.8) : mul(tA, 0.74), tE0 = ax === 'x' ? mul(tA, 1.1) : mul(tA, 0.8), tE1 = ax === 'x' ? mul(tA, 0.7) : mul(tA, 0.96);
  const uvEnd = p => ax === 'x' ? [(p[2] - z0) / 8 + rvo, (p[0] - x0) / 8 + ruo] : [(p[0] - x0) / 8 + rvo, (p[2] - z0) / 8 + ruo];   // the ends are tiled the other way
  if (flat) Rf.quad([x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], tA);
  else {
    const sFirst = ax === 'x' ? w1 : w0, sSecond = ax === 'x' ? w0 : w1;                       // first slope: south (ridge along x) or west (along z)
    upQuad(RP(u0, sFirst), RP(u1, sFirst), RP(u1 - hipT, wm), RP(u0 + hipT, wm), tS1);
    upQuad(RP(u0, sSecond), RP(u1, sSecond), RP(u1 - hipT, wm), RP(u0 + hipT, wm), tS2);
    if (hipT) {
      upTri(RP(u0, w0), RP(u0, w1), RP(u0 + hipT, wm), tE0, [uvEnd(RP(u0, w0)), uvEnd(RP(u0, w1)), uvEnd(RP(u0 + hipT, wm))]);
      upTri(RP(u1, w0), RP(u1, w1), RP(u1 - hipT, wm), tE1, [uvEnd(RP(u1, w0)), uvEnd(RP(u1, w1)), uvEnd(RP(u1 - hipT, wm))]);
      // hip ridges from the four corners up to the ends of the ridge: a low bar of capping tiles
      const bar = (p, q, col) => { const dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * 0.11, nz = dx / l * 0.11, t = 0.06;
        upQuad([p[0] - nx, h, p[2] - nz], [q[0] - nx, h, q[2] - nz], [q[0], h + t, q[2]], [p[0], h + t, p[2]], col); upQuad([p[0] + nx, h, p[2] + nz], [q[0] + nx, h, q[2] + nz], [q[0], h + t, q[2]], [p[0], h + t, p[2]], mul(col, 0.86)); };
      for (const [uu, e] of [[u0, 1], [u1, -1]]) for (const vv of [w0, w1]) bar(RP(uu, vv), RP(uu + e * hipT, wm), mul(tA, 1.14));
    }
  }
  if (!flat) {
    // eaves: the roof plane carries on past the wall, with a dark edge and soffit
    for (const [a, b] of fS) { const a2 = a <= x0 + 1e-3 && bld_in(fW, z1) ? a - ovW : a, b2 = b >= x1 - 1e-3 && bld_in(fE, z1) ? b + ovE : b; Rf.quad([a2, h, z1 + ovS], [b2, h, z1 + ovS], [b2, h, z1], [a2, h, z1], tA); Rf.box(a2, b2, h - th, h, z1, z1 + ovS, fascia, 'nt'); Rf.quad([a2, h - th, z1], [b2, h - th, z1], [b2, h - th, z1 + ovS], [a2, h - th, z1 + ovS], under);
      Fb.box(a2, b2, h - 0.13, h - 0.03, z1 + ovS - 0.01, z1 + ovS + 0.065, '#61766a', 'n'); }      // the gutter along the street front
    for (const [a, b] of fN) { const a2 = a <= x0 + 1e-3 && bld_in(fW, z0) ? a - ovW : a, b2 = b >= x1 - 1e-3 && bld_in(fE, z0) ? b + ovE : b; Rf.quad([a2, h, z0], [b2, h, z0], [b2, h, z0 - ovN], [a2, h, z0 - ovN], ax === 'x' ? tB : tA); Rf.box(a2, b2, h - th, h, z0 - ovN, z0, fascia, 'st'); }
    for (const [a, b] of fE) { Rf.quad([x1, h, b], [x1 + ovE, h, b], [x1 + ovE, h, a], [x1, h, a], ax === 'z' ? tB : tA); Rf.box(x1, x1 + ovE, h - th, h, a, b, fascia, 'wt'); }
    for (const [a, b] of fW) { Rf.quad([x0 - ovW, h, b], [x0, h, b], [x0, h, a], [x0 - ovW, h, a], tA); Rf.box(x0 - ovW, x0, h - th, h, a, b, fascia, 'et'); }
    // rolls of tiles across the whole roof, at right angles to the ridge
    for (let i = 0; i < nR; i++) {
      const c = (ax === 'x' ? x0 : z0) + off + (i + 0.5) * 0.25, lo = ax === 'x' ? z0 - (bld_in(fN, c) ? ovN : 0) : x0 - (bld_in(fW, c) ? ovW : 0), hi = ax === 'x' ? z1 + (bld_in(fS, c) ? ovS : 0) : x1 + (bld_in(fE, c) ? ovE : 0);
      // each roll is laid in lengths of differently weathered tiles, and stops short of the ridge where the roof is drawn hipped
      const e = Math.min(c - u0, u1 - c), gap = hipT && e < hipT ? across / 2 * (1 - e / hipT) : 0;
      for (const [pa, pb, tn] of gap ? [[lo, wm - gap, wm - gap < wm && ax === 'x' ? tS2 : tS1], [wm + gap, hi, ax === 'x' ? tS1 : tS2]] : [[lo, wm, ax === 'x' ? tS2 : tS1], [wm, hi, ax === 'x' ? tS1 : tS2]]) {
        let p = pa; while (pb - p > 0.04) { const q = Math.min(pb, p + 0.5 + rnd() * rnd() * 2.6), k = 0.89 + rnd() * 0.24, kc = [tn[0] * k, tn[1] * k * (0.95 + rnd() * 0.09), tn[2] * k * (0.9 + rnd() * 0.15)];
          B.Rr.prism(ax === 'x' ? 'z' : 'x', c, p, q, 0.085, h, 0.05, kc, 0, 0, mul(kc, 0.92)); p = q; }
      }
    }
    if (hipT) {   // the turned-down ends carry their own rolls, running the other way
      const sv = B.Rr.uvf; B.Rr.uvf = uvEnd;
      for (let j = 0; (j + 0.5) * 0.25 < across; j++) { const v = w0 + (j + 0.5) * 0.25, len = hipT * (1 - Math.abs(v - wm) / (across / 2)); if (len < 0.2) continue;
        for (const [a, b, tn] of [[u0, u0 + len, tE0], [u1 - len, u1, tE1]]) { const k = 0.86 + rnd() * 0.28; B.Rr.prism(ax === 'x' ? 'x' : 'z', v, a, b, 0.085, h, 0.05, mul(tn, k), 0, 0, mul(tn, k * 0.92)); } }
      B.Rr.uvf = sv;
    }
    // verge tiles along the gable ends, and the ridge
    if (hipT) {} else if (ax === 'x') { for (const [a, b] of fE) Rf.prism('z', x1 + ovE - 0.06, a - (bld_in(fN, x1) ? ovN : 0), b + (bld_in(fS, x1) ? ovS : 0), 0.07, h, 0.065, mul(tA, 1.08)); for (const [a, b] of fW) Rf.prism('z', x0 - ovW + 0.06, a - (bld_in(fN, x0) ? ovN : 0), b + (bld_in(fS, x0) ? ovS : 0), 0.07, h, 0.065, mul(tA, 1.08)); }
    else { for (const [a, b] of fS) Rf.prism('x', z1 + ovS - 0.06, a - (bld_in(fW, z1) ? ovW : 0), b + (bld_in(fE, z1) ? ovE : 0), 0.07, h, 0.065, mul(tA, 1.08)); for (const [a, b] of fN) Rf.prism('x', z0 - ovN + 0.06, a - (bld_in(fW, z0) ? ovW : 0), b + (bld_in(fE, z0) ? ovE : 0), 0.07, h, 0.065, mul(tA, 1.08)); }
    if (d.ridge !== false) { if (ax === 'x') Rf.prism('x', (z0 + z1) / 2, x0 + 0.04 + hipT, x1 - 0.04 - hipT, 0.12, h + 0.02, 0.06, mul(tA, 1.12), 0.045); else Rf.prism('z', (x0 + x1) / 2, z0 + 0.04 + hipT, z1 - 0.04 - hipT, 0.12, h + 0.02, 0.06, mul(tA, 1.12), 0.045); }
  } else {
    // stone terrace: a low parapet with a coping at the very edge
    const pc = mul(tA, 1.12);
    for (const [a, b] of fS) Rf.box(a, b, h - 0.02, h + 0.14, z1 - 0.13, z1 + 0.05, pc, 'b'); for (const [a, b] of fN) Rf.box(a, b, h - 0.02, h + 0.14, z0 - 0.05, z0 + 0.13, pc, 'b');
    for (const [a, b] of fE) Rf.box(x1 - 0.13, x1 + 0.05, h - 0.02, h + 0.14, a, b, pc, 'b'); for (const [a, b] of fW) Rf.box(x0 - 0.05, x0 + 0.13, h - 0.02, h + 0.14, a, b, pc, 'b');
  }
  Rf.uvf = B.Rr.uvf = null;

  // ---------- rooftop extras: no collision, so few, thin, at most 1.0 high and only in the north third (or on the very edge) ----------
  const shaft = bld_mix(wall, '#fff3dc', 0.35), shaftL = bld_mix(shaft, '#ffffff', 0.25), pot = pick(['#b8583a', '#a85a3c', '#c06a44']);
  // a Venetian chimney: a shaft, then the flared bell that caught the sparks, a drum and a little tiled cap
  const chimney = (cx, cz, sh, bell) => {
    Tb.box(cx - 0.13, cx + 0.13, h - 0.02, h + sh, cz - 0.13, cz + 0.13, shaft, 'tb'); Tb.box(cx - 0.155, cx + 0.155, h + sh - 0.05, h + sh, cz - 0.155, cz + 0.155, stone, '');
    if (bell) { Tb.frustum(cx, cz, h + sh, h + sh + 0.24, 0.13, 0.27, shaftL); Tb.box(cx - 0.27, cx + 0.27, h + sh + 0.24, h + sh + 0.33, cz - 0.27, cz + 0.27, shaftL, 'tb'); Tb.box(cx - 0.3, cx + 0.3, h + sh + 0.33, h + sh + 0.37, cz - 0.3, cz + 0.3, stone, ''); Tb.frustum(cx, cz, h + sh + 0.37, h + sh + 0.48, 0.22, 0.04, pot); }
    else { Tb.box(cx - 0.18, cx + 0.18, h + sh, h + sh + 0.07, cz - 0.18, cz + 0.18, stone); Tb.box(cx - 0.1, cx + 0.1, h + sh + 0.07, h + sh + 0.2, cz - 0.1, cz + 0.1, '#3a3028', 'tb'); Tb.frustum(cx, cz, h + sh + 0.2, h + sh + 0.32, 0.2, 0.03, pot); Tb.box(cx - 0.2, cx + 0.2, h + sh + 0.18, h + sh + 0.2, cz - 0.2, cz + 0.2, pot); }
  };
  if (flue) { const p = FR[flue.side].xf([flue.s, 0, -0.06]); chimney(p[0], p[2], rr(0.3, 0.42), true); }
  if (d.extras !== false && W >= 3 && D >= 3) {
    const zn = z0 + 0.4, zs = z0 + D / 3 - 0.25, taken = [];
    const spot = (r, tries = 7) => { for (let i = 0; i < tries; i++) { const x = rr(x0 + 0.5 + r, x1 - 0.5 - r), z = zs - r > zn + r ? rr(zn + r, zs - r) : zn + r; if (z + r > z0 + D / 3 + 0.02) return null; if (!flat && d.ridge !== false && (ax === 'x' ? Math.abs(z - (z0 + z1) / 2) < r + 0.14 : Math.abs(x - (x0 + x1) / 2) < r + 0.14)) continue; if (taken.some(t => Math.abs(t[0] - x) < r + t[2] + 0.3 && Math.abs(t[1] - z) < r + t[2] + 0.3) || !bld_roofFree(d, x, z, r + 0.1)) continue; taken.push([x, z, r]); return [x, z]; } return null; };
    const has = ((L && L.decor) || []).filter(k => k.kind === 'chimney' && k.x > x0 && k.x < x1 && k.z > z0 && k.z < z1 && Math.abs((k.y || 0) - h) < 1).length;
    const nCh = d.chimneys !== undefined ? d.chimneys : Math.max(0, (style === 'palazzo' ? 3 : W * D >= 20 ? 2 : 1) - has - (flat ? 1 : 0) - (flue ? 1 : 0));
    for (let i = 0; i < nCh; i++) { const p = spot(0.3); if (!p) break; chimney(p[0], p[1], rr(0.34, 0.5), rnd() < 0.75); }
    if (!flat && style !== 'tower' && style !== 'warehouse' && W >= 4 && D >= 4.2 && (style === 'palazzo' || seed % 3 !== 1)) for (let i = 0, n = style === 'palazzo' ? 2 : 1; i < n; i++) {
      const p = spot(0.47); if (!p) break; const [cx, cz] = p, dw = 0.36, wh = 0.4, pk = 0.3, zb = cz - 0.4, zfr = cz + 0.4, dc = bld_mix(wall, '#fff3dc', 0.3), rc2 = bld_mix('#b8583a', tint, 0.3);       // a dormer facing south
      Tb.quad([cx - dw, h, zfr], [cx + dw, h, zfr], [cx + dw, h + wh, zfr], [cx - dw, h + wh, zfr], dc); Tb.tri([cx - dw, h + wh, zfr], [cx + dw, h + wh, zfr], [cx, h + wh + pk, zfr], dc);
      Tb.quad([cx + dw, h, zfr], [cx + dw, h, zb], [cx + dw, h + wh, zb], [cx + dw, h + wh, zfr], dc); Tb.quad([cx - dw, h, zb], [cx - dw, h, zfr], [cx - dw, h + wh, zfr], [cx - dw, h + wh, zb], dc);
      Tb.quad([cx - dw - 0.08, h + wh - 0.06, zfr + 0.07], [cx - dw - 0.08, h + wh - 0.06, zb], [cx, h + wh + pk + 0.02, zb], [cx, h + wh + pk + 0.02, zfr + 0.07], rc2); Tb.quad([cx + dw + 0.08, h + wh - 0.06, zb], [cx + dw + 0.08, h + wh - 0.06, zfr + 0.07], [cx, h + wh + pk + 0.02, zfr + 0.07], [cx, h + wh + pk + 0.02, zb], bld_mix(rc2, '#000000', 0.12));
      const lit = litShare > 0 && rnd() < litShare; (lit ? Gb : Fb).tq([cx - 0.19, h + 0.09, zfr + 0.012], [cx + 0.19, h + 0.09, zfr + 0.012], [cx + 0.19, h + 0.42, zfr + 0.012], [cx - 0.19, h + 0.42, zfr + 0.012], lit ? glowTint() : glassTint, lit ? A.ls : A.gs);
      Tb.box(cx - 0.24, cx + 0.24, h + 0.04, h + 0.09, zfr, zfr + 0.05, stone, 'n');
    }
    if (flat && W * D >= 12) {
      // an altana: the wooden roof terrace frame, with a couple of pots
      const p = spot(Math.min(0.75, (D / 3 - 0.5) / 2), 5), wood2 = '#8a6a48';
      if (p) { const [cx, cz] = p, r = Math.min(0.75, (D / 3 - 0.5) / 2), aw = Math.min(1.1, W / 2 - 0.8), top = h + 0.86;
        for (const ex of [-1, 1]) for (const ez of [-1, 1]) Tb.box(cx + ex * aw - 0.03, cx + ex * aw + 0.03, h, top, cz + ez * r - 0.03, cz + ez * r + 0.03, wood2, 'tb');
        for (const ez of [-1, 1]) Tb.box(cx - aw - 0.08, cx + aw + 0.08, top, top + 0.05, cz + ez * r - 0.03, cz + ez * r + 0.03, wood2);
        for (let i = 0, n = Math.max(3, Math.round(aw * 2 / 0.4)); i <= n; i++) { const bx = cx - aw + aw * 2 * i / n; Tb.box(bx - 0.02, bx + 0.02, top + 0.05, top + 0.09, cz - r - 0.1, cz + r + 0.1, bld_mix(wood2, '#000000', 0.15)); }
        Tb.box(cx - aw, cx + aw, h + 0.4, h + 0.44, cz - r - 0.02, cz - r + 0.02, wood2);
      }
      for (let i = 0; i < 3; i++) { const q2 = spot(0.14, 4); if (!q2) break; const [cx, cz] = q2; Tb.frustum(cx, cz, h, h + 0.2, 0.08, 0.12, '#b8583a'); Tb.frustum(cx, cz, h + 0.2, h + 0.5, 0.14, 0.02, pick(['#4e7a48', '#3f6b40', '#5c8a4c'])); Tb.box(cx - 0.12, cx + 0.12, h + 0.19, h + 0.2, cz - 0.12, cz + 0.12, '#5a4030', 'b'); }
    }
    if (style === 'tower') { const p = spot(0.12, 6); if (p) { const [cx, cz] = p; Tb.box(cx - 0.018, cx + 0.018, h, h + 0.86, cz - 0.018, cz + 0.018, iron, 'b'); Tb.box(cx - 0.05, cx + 0.05, h + 0.5, h + 0.6, cz - 0.05, cz + 0.05, '#d8b24a'); Tb.box(cx - 0.24, cx + 0.2, h + 0.76, h + 0.8, cz - 0.012, cz + 0.012, iron); Tb.box(cx - 0.3, cx - 0.2, h + 0.72, h + 0.84, cz - 0.012, cz + 0.012, '#d8b24a'); Tb.box(cx + 0.14, cx + 0.26, h + 0.74, h + 0.82, cz - 0.012, cz + 0.012, '#d8b24a'); } }
  }
  world();
}
