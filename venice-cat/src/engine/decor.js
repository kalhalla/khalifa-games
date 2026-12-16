/* PART: decor. Materials and looks for solids, street furniture, bridges, boats, the ground and quays, and their idle animation.
   (The water surface is drawn by the water part from geometry made here; trees, hedges and lawns' extras by the foliage part.)

   HOW IT DRAWS. Almost everything here is flat-shaded geometry with VERTEX COLOURS, pushed into a handful of per-district
   batches that are turned into meshes on the first frame (dec_flush, called from animateWorld):
     dec_S  everything static that casts a shadow (furniture, bridges, static solids)        1 mesh, 2 draw calls with its shadow
     dec_G  ground-level detail that casts none (quay copings and walls, drains, patches)     1 draw call
     dec_D  decals that only darken what lies beneath: damp by the water, contact shadows at
            the foot of walls and furniture, moss, puddles (multiply blend, no depth write)    1 draw call   (new in v0.6)
     dec_E  unlit bits (lit lantern glass at dusk and night)                                 1 draw call, only if used
     dec_A  additive glows: lamp halos and the pools of light under them                    1 draw call, only if used
     dec_W  canal water and fountain pools (handed to the water part's waterSurface)         1 draw call
     dec_F  falling fountain water                                                           1 draw call, only if used
   Things that move keep their own single mesh: a solid named in a trigger's `remove` or `slide`, a solid added after the
   first frame, each mover, each moored boat (it bobs), each washing line (one mesh, shader sway).
   A static solid therefore has an EMPTY Object3D as its `mesh` (its picture lives in dec_S). Set `batch: false` on a solid
   to force it to own a mesh.

   TEXTURES (v0.6). All decor meshes use one material, dec_tx: vertex colours times ONE atlas (dec_atlas: brick, the canal wall
   with its tide line, ashlar, timber with nails, and small tiles for worn stone, a drain, a rope coil, a barrel head, a carved
   panel, tarpaulin, ice, sacking). Geometry that never asks for a texture has every uv at (0, 0), which is white in the atlas,
   so plain vertex-coloured pieces look as before; dec_tq / dec_wall / dec_disc add textured pieces to any dec_buf. Gondolas use
   dec_gloss (the same, polished). dec_vc (no texture) is kept for other parts. The paving is its own material (groundMat): an
   8 m tile of trachyte slabs with a normal map made from the same drawing; the relief is dropped at quality 0.

   OPTIONAL FIELDS (all have defaults; nothing below is required)
   level      quaySteps: false    no water steps on the quays          drains: false   no drain covers in the paving
              bricole: false      no oak channel markers (up to two are stood in open water, clear of boats and of every route)
   solid      batch: false        own mesh (see above)                 valance: false  an 'awning:*' without its hanging edge
   stall      cloth: '#hex'       colour of the table cloth top (default cream)
              wares               also 'meat' (or 'salumi'): cured meats on a board. A fish stall leaves puddles in front of it.
   lamp       arms: 1 | 2 | 3     number of lanterns (default 1)       lit: true|false force the glow on or off (default: on at dusk and night)
   well       arch: true          wrought-iron overthrow with a pulley and bucket
   barrel     color: '#hex'
   post, pole color: '#hex' (as before), rope: false (post) no rope collar
   boat       style: 'sandolo' (default work boat) | 'gondola' | 'barge',  color: '#hex' hull colour (default: varied by position)
   bridge     look: 'brick' (default look: brick spandrels, Istrian stone trim) | 'stone' | 'marble'
   cafe       color: '#hex'       chair colour (default varied by position)
   tree       pit: false          no stone tree pit at the foot         leaves: false   no fallen leaves round it
   chimney    color: '#hex', h    shaft colour and height (default 0.9)
   mover      wake: false         no wake behind a gondola or barge,    color: '#hex' hull colour (gondola, as before)
*/
const dec_rnd = mulberry32(90210), dec_RR = (a, b) => a + dec_rnd() * (b - a);
// The paving draws from a generator of its own (v0.7), so that retuning it never reshuffles the atlas and the other textures below.
const dec_prnd = mulberry32(90210), dec_PR = (a, b) => a + dec_prnd() * (b - a);
// ---- the paving: one 8 m tile of trachyte slabs laid in courses, a row of setts and a band of white Istrian stone round it.
// A second canvas holds its relief (red: height, green and blue: how each slab leans), from which the normal map is made.
// v0.7: the paving is a QUIET STAGE for a small black cat. Seen from the game camera a joint, a slab and a raked shadow are all
// about the size of the cat's legs, tail and body, so nothing here may come near the cat's own darkness or contrast: joints are
// hairlines a little darker than the stone, slabs differ in tone by a few per cent, the relief is shallow and rounded, cracked
// and replaced slabs are rare. The Istrian bands carry the structure (slow, straight, readable). Measured with .tmp/sal/measure.py.
let dec_paveH = null;
const paveTile = canvasTex(1024, 1024, (g, w, h) => {
  const r = dec_PR, hc = document.createElement('canvas'); hc.width = w; hc.height = h; const q = hc.getContext('2d'); dec_paveH = hc;
  g.fillStyle = '#928b82'; g.fillRect(0, 0, w, h); q.fillStyle = 'rgb(170,128,128)'; q.fillRect(0, 0, w, h);   // the joints: a shade under the stone, and only a little lower
  const field = [];
  const slab = (x, y, sw, sh, col, lvl, lean, gap) => {
    const tx = 128 + (r(-1, 1) * lean * 280 | 0), ty = 128 + (r(-1, 1) * lean * 280 | 0); lvl = 226 + (lvl - 205) * 0.4;
    for (const ox of (x < 0 ? [0, w] : x + sw > w ? [0, -w] : [0])) for (const oy of (y < 0 ? [0, h] : y + sh > h ? [0, -h] : [0])) {
      const X = x + ox + gap, Y = y + oy + gap, sW = sw - gap * 2, sH = sh - gap * 2;
      g.fillStyle = col; g.fillRect(X, Y, sW, sH);
      g.strokeStyle = 'rgba(52,42,30,0.05)'; g.lineWidth = 3; g.strokeRect(X + 1.5, Y + 1.5, sW - 3, sH - 3);
      g.fillStyle = 'rgba(255,250,238,0.035)'; g.fillRect(X + 3, Y + 3, sW - 6, Math.min(5, sH - 6));
      q.fillStyle = `rgb(${lvl * 0.95 | 0},${tx},${ty})`; q.fillRect(X, Y, sW, sH); q.fillStyle = `rgb(${lvl | 0},${tx},${ty})`; q.fillRect(X + 1.5, Y + 1.5, sW - 3, sH - 3);
    }
  };
  const trachyte = () => { const k = r(0, 1); return k < 0.03 ? `hsl(${r(36, 42)},${r(10, 14)}%,${r(69.5, 71)}%)` : k < 0.1 ? `hsl(${r(24, 32)},${r(7, 10)}%,${r(65, 66.5)}%)` : k < 0.14 ? `hsl(${r(14, 20)},${r(9, 12)}%,${r(66, 68)}%)` : `hsl(${r(27, 40)},${r(6, 11)}%,${r(66.5, 69)}%)`; };   // a replaced slab is a touch paler or greyer, no more
  const istria = () => `hsl(${r(38, 46)},${r(16, 24)}%,${r(80, 83)}%)`;
  // the field: courses of big slabs running east-west, with a narrow course now and then
  const rows = [62, 62, 46, 62, 78, 62, 30, 62, 62, 46, 62, 78, 62, 30, 62, 46, 36];
  for (let i = 0, y = 38; i < rows.length; y += rows[i++]) {
    const sh = rows[i], small = sh < 40;
    for (let x = 38; x < 986;) { let sw = (small ? r(34, 56) : r(84, 176)) | 0; if (986 - x - sw < (small ? 30 : 60)) sw = 986 - x; slab(x, y, sw, sh, trachyte(), r(205, 250), small ? 0.035 : 0.055, 0.8); if (!small && sw > 90) field.push([x, y, sw, sh]); x += sw; }
  }
  // a row of setts either side of each band
  for (const x of [14, 986]) for (let y = 14; y < 1010;) { let l = r(22, 34) | 0; if (1010 - y - l < 18) l = 1010 - y; slab(x, y, 24, l, `hsl(${r(26, 38)},${r(6, 11)}%,${r(64.5, 67.5)}%)`, r(190, 240), 0.05, 0.7); y += l; }
  for (const y of [14, 986]) for (let x = 38; x < 986;) { let l = r(22, 34) | 0; if (986 - x - l < 18) l = 986 - x; slab(x, y, l, 24, `hsl(${r(26, 38)},${r(6, 11)}%,${r(64.5, 67.5)}%)`, r(190, 240), 0.05, 0.7); x += l; }
  // the white bands, centred on the tile seams, and a square block where they cross
  for (let p = 14; p < 1010;) { let l = r(100, 160) | 0; if (1010 - p - l < 70) l = 1010 - p; slab(-14, p, 28, l, istria(), r(225, 255), 0.03, 0.7); slab(p, -14, l, 28, istria(), r(225, 255), 0.03, 0.7); p += l; }
  slab(-14, -14, 28, 28, 'hsl(42,20%,82%)', 250, 0.02, 0.7);
  // a cracked slab, a few chipped corners
  const jc = 'rgba(70,58,44,.3)';
  for (let i = 0; i < 1; i++) { const s = field[r(0, field.length) | 0]; let x = s[0] + r(0.25, 0.75) * s[2], y = s[1] + 2; g.strokeStyle = jc; g.lineWidth = 1; q.strokeStyle = 'rgb(200,128,128)'; q.lineWidth = 1.6; g.beginPath(); q.beginPath(); g.moveTo(x, y); q.moveTo(x, y); while (y < s[1] + s[3] - 3) { x += r(-9, 9); y = Math.min(s[1] + s[3] - 2, y + r(7, 18)); g.lineTo(x, y); q.lineTo(x, y); } g.stroke(); q.stroke(); }
  for (let i = 0; i < 7; i++) { const s = field[r(0, field.length) | 0], cx = s[0] + (r(0, 1) < 0.5 ? 1 : s[2] - 1), cy = s[1] + (r(0, 1) < 0.5 ? 1 : s[3] - 1), dx = (cx > s[0] + 2 ? -1 : 1) * r(6, 15), dy = (cy > s[1] + 2 ? -1 : 1) * r(5, 12); for (const [c, col] of [[g, '#9a938a'], [q, 'rgb(196,128,128)']]) { c.fillStyle = col; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + dx, cy); c.lineTo(cx, cy + dy); c.fill(); } }
  // wear: broad soft lighter and darker patches
  for (let i = 0; i < 46; i++) { const x = r(0, w), y = r(0, h), rr = r(80, 180), gr0 = `rgba(${r(0, 1) < .55 ? '58,46,34' : '255,246,228'},${r(.015, .04)})`; for (const ox of [0, -w, w]) for (const oy of [0, -h, h]) { if (x + ox + rr < 0 || x + ox - rr > w || y + oy + rr < 0 || y + oy - rr > h) continue; const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rr); gr.addColorStop(0, gr0); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x + ox - rr, y + oy - rr, rr * 2, rr * 2); } }
  // the grain of the stone: fine speckle and the odd pit
  const id = g.getImageData(0, 0, w, h), d = id.data, hd = q.getImageData(0, 0, w, h), e = hd.data;
  for (let i = 0; i < d.length; i += 4) { const k = dec_prnd(); let n = (k - 0.5) * 7; if (k < 0.004) { n = -11; e[i] = e[i] * 0.93; } else e[i] = Math.max(0, e[i] + (k - 0.5) * 10); d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(id, 0, 0); q.putImageData(hd, 0, 0);
}, [1, 1]);
for (let i = 0; i < 1051339; i++) dec_rnd();   // the draws the paving used to take from dec_rnd: keeps every later texture exactly as it was
const paveNorm = (() => {
  const w = 1024, h = 1024, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), src = dec_paveH.getContext('2d').getImageData(0, 0, w, h).data, id = g.createImageData(w, h), o = id.data, K = 1 / 255;
  // soften the height first (box blurs, wrapping): an arris becomes a rounded shoulder, so raking light models it instead of cutting a black sliver
  let H = new Float32Array(w * h), H2 = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) H[i] = src[i * 4];
  for (let n = 0; n < 2; n++) {
    for (let y = 0; y < h; y++) for (let x = 0, r = y * w; x < w; x++) H2[r + x] = (H[r + ((x + w - 1) & 1023)] + H[r + x] + H[r + ((x + 1) & 1023)]) / 3;
    for (let y = 0; y < h; y++) for (let x = 0, r = y * w, u = ((y + h - 1) & 1023) * w, d = ((y + 1) & 1023) * w; x < w; x++) H[r + x] = (H2[u + x] + H2[r + x] + H2[d + x]) / 3;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, nx = (H[y * w + ((x + w - 1) & 1023)] - H[y * w + ((x + 1) & 1023)]) * K + (src[i + 1] - 128) / 800, ny = (H[((y + 1) & 1023) * w + x] - H[((y + h - 1) & 1023) * w + x]) * K + (src[i + 2] - 128) / 800, l = 127 / Math.hypot(nx, ny, 1);
    o[i] = 128 + nx * l; o[i + 1] = 128 + ny * l; o[i + 2] = 128 + l; o[i + 3] = 255;
  }
  g.putImageData(id, 0, 0); dec_paveH = null; H = H2 = null;
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
})();
// ---- one atlas for everything else that wants a texture. u repeats (bands run the full width), v does not. The bottom strip is
// white, so plain vertex-coloured geometry (all its uv at 0,0) is untouched. A band: v0 bottom, v1 top, m metres per repeat, hm metres high.
const dec_UVB = (y0, y1, m, hm) => ({ v0: 1 - y1 / 1024, v1: 1 - y0 / 1024, m, hm });
const dec_BRICK = dec_UVB(0, 256, 8, 2), dec_QUAY = dec_UVB(266, 422, 4, 0.55), dec_ASHLAR = dec_UVB(432, 688, 8, 2), dec_GRAIN = dec_UVB(698, 726, 4, 0.11), dec_SLAT = dec_UVB(770, 798, 1, 0.11);
const dec_TILE = i => { const x = (i % 8) * 128, y = 808; return [(x + 4) / 1024, 1 - (y + 124) / 1024, (x + 124) / 1024, 1 - (y + 4) / 1024]; };
const dec_T_STONE = dec_TILE(0), dec_T_DRAIN = dec_TILE(1), dec_T_COIL = dec_TILE(2), dec_T_HEAD = dec_TILE(3), dec_T_PANEL = dec_TILE(4), dec_T_TARP = dec_TILE(5), dec_T_ICE = dec_TILE(6), dec_T_SACK = dec_TILE(7);
const dec_atlas = canvasTex(1024, 1024, (g, w, h) => {
  const r = dec_RR, blot = (x0, y0, x1, y1, n, cols, a0, a1, q0, q1) => { g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); for (let i = 0; i < n; i++) { const x = r(x0, x1), y = r(y0, y1), q = r(q0, q1), c = cols[r(0, cols.length) | 0], a = r(a0, a1); for (const ox of [0, -w, w]) { const gr = g.createRadialGradient(x + ox, y, 0, x + ox, y, q); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x + ox - q, y - q, q * 2, q * 2); } } g.restore(); };
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
  // brick: 26 courses to 2 m, running bond
  g.fillStyle = '#c9bca4'; g.fillRect(0, 0, w, 264);
  for (let c = 0; c < 27; c++) for (let i = -1; i < 32; i++) { const k = r(0, 1), y = c * 256 / 26, x = i * 32 + (c % 2) * 16 + r(-1, 1); g.fillStyle = k < 0.1 ? `hsl(${r(6, 14)},${r(26, 34)}%,${r(33, 39)}%)` : k < 0.19 ? `hsl(${r(22, 30)},${r(40, 50)}%,${r(60, 66)}%)` : `hsl(${r(8, 21)},${r(40, 56)}%,${r(44, 57)}%)`; g.fillRect(x + 0.8, y + 0.8, 30.4, 256 / 26 - 1.6); }
  blot(0, 0, w, 264, 40, ['60,40,30', '250,235,210'], 0.05, 0.16, 20, 70);
  // the canal wall, top to bottom: three brick courses, a course of Istrian blocks, the tide line, weed, wet dark
  g.fillStyle = '#b9ad98'; g.fillRect(0, 264, w, 160);
  for (let c = 0; c < 3; c++) for (let i = -1; i < 16; i++) { const k = r(0, 1); g.fillStyle = k < 0.14 ? `hsl(${r(6, 14)},${r(24, 32)}%,${r(32, 38)}%)` : `hsl(${r(8, 20)},${r(34, 48)}%,${r(40, 52)}%)`; g.fillRect(i * 64 + (c % 2) * 32 + 1, 264 + c * 20 + 1, 62, 18); }
  for (let x = 0, i = 0; x < w; i++) { const l = [224, 288, 192, 320][i % 4]; g.fillStyle = `hsl(${r(38, 44)},${r(14, 22)}%,${r(76, 83)}%)`; g.fillRect(x + 1.5, 325, l - 3, 100); x += l; }
  blot(0, 264, w, 330, 30, ['50,36,28', '240,228,205'], 0.06, 0.2, 16, 50);
  { const gr = g.createLinearGradient(0, 326, 0, 424); gr.addColorStop(0, 'rgba(96,104,70,0)'); gr.addColorStop(0.2, 'rgba(110,112,78,.3)'); gr.addColorStop(0.4, 'rgba(74,96,58,.8)'); gr.addColorStop(0.62, 'rgba(50,74,50,.92)'); gr.addColorStop(1, 'rgba(26,38,34,.97)'); g.fillStyle = gr; g.fillRect(0, 326, w, 98); }
  for (let i = 0; i < 90; i++) { const x = r(0, w), y = r(326, 352), l = r(8, 26), wd = r(18, 50), gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(70,92,54,0)'); gr.addColorStop(1, `rgba(${r(0, 1) < 0.5 ? '62,88,52' : '84,98,58'},${r(.2, .4)})`); g.fillStyle = gr; g.beginPath(); g.moveTo(x, y + l); g.lineTo(x + wd * 0.5, y); g.lineTo(x + wd, y + l); g.fill(); }
  for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(238,232,212,${r(.18, .5)})`; g.fillRect(r(0, w), r(334, 342), r(6, 30), r(1, 2.5)); }
  for (let i = 0; i < 26; i++) { const x = r(0, w); g.fillStyle = `rgba(48,34,26,${r(.1, .25)})`; g.fillRect(x, 264, r(2, 6), r(30, 90)); }
  blot(0, 350, w, 424, 50, ['110,140,70', '20,30,26'], 0.1, 0.3, 8, 30);
  { const gr = g.createLinearGradient(0, 264, 0, 282); gr.addColorStop(0, 'rgba(30,20,14,.6)'); gr.addColorStop(1, 'rgba(30,20,14,0)'); g.fillStyle = gr; g.fillRect(0, 264, w, 18); }
  // ashlar: pale coursed blocks, to be tinted by the vertex colour
  g.fillStyle = '#b3ab9c'; g.fillRect(0, 428, w, 264);
  for (let c = 0; c < 8; c++) for (let x = -r(0, 60); x < w;) { const l = r(64, 124) | 0, v = r(235, 255) | 0; g.fillStyle = `rgb(${v},${v - 2},${v - 6})`; g.fillRect(x + 0.9, 432 + c * 32 + 0.9, l - 1.8, 30.2); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + 1, 432 + c * 32 + 1, l - 2, 1.5); g.fillStyle = 'rgba(90,80,64,.16)'; g.fillRect(x + 1, 432 + c * 32 + 28.5, l - 2, 2.5); x += l; }
  blot(0, 428, w, 692, 60, ['90,78,60', '255,255,250'], 0.04, 0.13, 14, 60);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(80,70,56,${r(.1, .3)})`; g.fillRect(r(0, w), r(432, 688), r(1, 2.5), r(1, 2.5)); }
  // timber: a strip of grain, and one slat with its nails
  for (const [y0, nails] of [[694, false], [766, true]]) {
    g.fillStyle = '#f1e9da'; g.fillRect(0, y0, w, 36);
    for (let i = 0; i < 90; i++) { const y = r(y0 + 1, y0 + 35), x = r(0, w), l = r(60, 400); g.fillStyle = `rgba(${r(0, 1) < 0.7 ? '120,86,50' : '255,250,235'},${r(.08, .22)})`; for (const ox of [0, -w]) g.fillRect(x + ox, y, l, r(0.8, 2)); }
    if (nails) for (let i = 0; i < 3; i++) { const x = r(160, w - 160), y = r(y0 + 8, y0 + 28); g.strokeStyle = 'rgba(96,66,38,.4)'; g.lineWidth = 1.2; for (const q of [3, 6]) { g.beginPath(); g.ellipse(x, y, q * 2.2, q, 0, 0, 7); g.stroke(); } }
    if (nails) for (const x of [26, w - 26]) for (const y of [y0 + 11, y0 + 25]) { g.fillStyle = 'rgba(120,70,40,.35)'; g.beginPath(); g.arc(x, y + 1.5, 6, 0, 7); g.fill(); g.fillStyle = '#3a3634'; g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x - 1.5, y - 2, 1.5, 1.5); }
  }
  // tiles, 128 square
  const T = i => [(i % 8) * 128, 808];
  { const [x, y] = T(0); g.fillStyle = '#f6f3ec'; g.fillRect(x, y, 128, 128); blot(x, y, x + 128, y + 128, 26, ['120,104,80', '255,255,255'], 0.03, 0.1, 6, 34); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(110,98,80,${r(.08, .22)})`; g.fillRect(x + r(2, 126), y + r(2, 126), r(1, 2.2), r(1, 2.2)); } }
  { const [x, y] = T(1); g.fillStyle = '#efeadf'; g.fillRect(x, y, 128, 128); blot(x, y, x + 128, y + 128, 14, ['70,62,50'], 0.08, 0.2, 10, 40); g.strokeStyle = 'rgba(80,70,56,.5)'; g.lineWidth = 2; g.strokeRect(x + 5, y + 5, 118, 118); g.strokeStyle = 'rgba(255,255,255,.7)'; g.strokeRect(x + 7, y + 7, 114, 114);
    for (let i = 0; i < 5; i++) { const sx = x + 28 + i * 18; g.fillStyle = 'rgba(70,60,46,.35)'; g.fillRect(sx - 6, y + 28, 12, 76); g.fillStyle = '#1e1c1c'; g.fillRect(sx - 3.5, y + 31, 7, 66); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(sx + 3.5, y + 34, 1.4, 60); } }
  { const [x, y] = T(2); g.fillStyle = '#7a6a48'; g.fillRect(x, y, 128, 128); for (let k = 0; k < 6; k++) { const q = 60 - k * 9.5; g.fillStyle = '#5a4c34'; g.beginPath(); g.arc(x + 64, y + 64, q, 0, 7); g.fill(); g.fillStyle = k % 2 ? '#c9b488' : '#d6c296'; g.beginPath(); g.arc(x + 64, y + 64, q - 1.6, 0, 7); g.fill(); g.strokeStyle = 'rgba(120,98,60,.7)'; g.lineWidth = 1.4; for (let a = 0; a < 6.28; a += 0.16 / (1 - k * 0.12)) { g.beginPath(); g.moveTo(x + 64 + Math.cos(a) * (q - 1.6), y + 64 + Math.sin(a) * (q - 1.6)); g.lineTo(x + 64 + Math.cos(a + 0.1) * (q - 8.4), y + 64 + Math.sin(a + 0.1) * (q - 8.4)); g.stroke(); } } g.fillStyle = '#4a4034'; g.beginPath(); g.arc(x + 64, y + 64, 7, 0, 7); g.fill(); }
  { const [x, y] = T(3); g.fillStyle = '#5a4630'; g.fillRect(x, y, 128, 128); g.save(); g.beginPath(); g.arc(x + 64, y + 64, 58, 0, 7); g.clip(); for (let i = 0; i < 6; i++) { const v = r(205, 245) | 0; g.fillStyle = `rgb(${v},${v - 14},${v - 40})`; g.fillRect(x, y + i * 21.4, 128, 20.4); for (let k = 0; k < 7; k++) { g.fillStyle = `rgba(110,76,44,${r(.1, .25)})`; g.fillRect(x + r(0, 100), y + i * 21.4 + r(2, 18), r(20, 80), 1.2); } } g.restore(); g.strokeStyle = 'rgba(60,44,28,.6)'; g.lineWidth = 3; g.beginPath(); g.arc(x + 64, y + 64, 57, 0, 7); g.stroke(); g.fillStyle = '#4a3828'; g.beginPath(); g.arc(x + 80, y + 46, 6, 0, 7); g.fill(); g.fillStyle = '#b08a5a'; g.beginPath(); g.arc(x + 80, y + 46, 4, 0, 7); g.fill(); }
  { const [x, y] = T(4); g.fillStyle = '#f3efe6'; g.fillRect(x, y, 128, 128); blot(x, y, x + 128, y + 128, 12, ['110,96,74'], 0.05, 0.14, 8, 36);
    const relief = (draw, lw) => { g.lineWidth = lw; g.strokeStyle = 'rgba(70,58,42,.5)'; g.save(); g.translate(1.6, 2); draw(); g.stroke(); g.restore(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.save(); g.translate(-1.2, -1.4); draw(); g.stroke(); g.restore(); };
    g.fillStyle = 'rgba(120,104,80,.2)'; g.beginPath(); g.moveTo(x + 18, y + 118); g.lineTo(x + 18, y + 50); g.arc(x + 64, y + 50, 46, Math.PI, 0); g.lineTo(x + 110, y + 118); g.fill();
    relief(() => { g.beginPath(); g.moveTo(x + 18, y + 118); g.lineTo(x + 18, y + 50); g.arc(x + 64, y + 50, 46, Math.PI, 0); g.lineTo(x + 110, y + 118); }, 3);
    g.fillStyle = '#f7f4ec'; g.beginPath(); g.arc(x + 64, y + 66, 21, 0, 7); g.fill();
    relief(() => { g.beginPath(); g.arc(x + 64, y + 66, 21, 0, 7); }, 2.4); relief(() => { g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.moveTo(x + 64 + Math.cos(a) * 5, y + 66 + Math.sin(a) * 5); g.quadraticCurveTo(x + 64 + Math.cos(a + 0.5) * 13, y + 66 + Math.sin(a + 0.5) * 13, x + 64 + Math.cos(a) * 18, y + 66 + Math.sin(a) * 18); } }, 1.8);
    relief(() => { g.beginPath(); g.moveTo(x + 8, y + 10); g.lineTo(x + 120, y + 10); }, 2.5); }
  { const [x, y] = T(5); g.fillStyle = '#f2f0ea'; g.fillRect(x, y, 128, 128); for (let i = 0; i < 9; i++) { const a = r(-0.5, 0.5), cx = x + r(0, 128), gr = g.createLinearGradient(cx - 16, 0, cx + 16, 0); gr.addColorStop(0, 'rgba(40,40,50,0)'); gr.addColorStop(0.45, `rgba(40,40,50,${r(.12, .3)})`); gr.addColorStop(0.55, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.save(); g.beginPath(); g.rect(x, y, 128, 128); g.clip(); g.translate(cx, y + 64); g.rotate(a); g.translate(-cx, -y - 64); g.fillStyle = gr; g.fillRect(cx - 16, y - 40, 32, 208); g.restore(); }
    g.strokeStyle = 'rgba(60,60,70,.4)'; g.lineWidth = 1.2; g.setLineDash([4, 3]); g.strokeRect(x + 7, y + 7, 114, 114); g.setLineDash([]); for (const [ex, ey] of [[12, 12], [116, 12], [12, 116], [116, 116], [64, 12], [64, 116]]) { g.fillStyle = '#8a7a50'; g.beginPath(); g.arc(x + ex, y + ey, 3.4, 0, 7); g.fill(); g.fillStyle = '#3a3630'; g.beginPath(); g.arc(x + ex, y + ey, 1.5, 0, 7); g.fill(); } }
  { const [x, y] = T(6); g.fillStyle = '#eef6f8'; g.fillRect(x, y, 128, 128); for (let i = 0; i < 240; i++) { const cx = x + r(0, 128), cy = y + r(0, 128), q = r(3, 8); g.fillStyle = r(0, 1) < 0.5 ? `rgba(255,255,255,${r(.5, .95)})` : `rgba(${r(150, 190) | 0},${r(200, 220) | 0},${r(225, 240) | 0},${r(.3, .7)})`; g.beginPath(); g.moveTo(cx + q, cy); g.lineTo(cx + r(-q, q) * 0.4, cy + q); g.lineTo(cx - q, cy + r(-q, q) * 0.4); g.lineTo(cx + r(-q, q) * 0.3, cy - q); g.fill(); } }
  { const [x, y] = T(7); g.fillStyle = '#efe6d2'; g.fillRect(x, y, 128, 128); g.lineWidth = 1; for (let i = 0; i < 128; i += 3) { g.strokeStyle = `rgba(120,96,60,${r(.2, .4)})`; g.beginPath(); g.moveTo(x + i, y); g.lineTo(x + i, y + 128); g.stroke(); g.strokeStyle = `rgba(255,250,235,${r(.25, .5)})`; g.beginPath(); g.moveTo(x, y + i + 1); g.lineTo(x + 128, y + i + 1); g.stroke(); } blot(x, y, x + 128, y + 128, 8, ['90,70,44'], 0.08, 0.2, 14, 44); }
  g.fillStyle = '#ffffff'; g.fillRect(0, 944, w, 80);
});
dec_atlas.wrapS = THREE.RepeatWrapping; dec_atlas.wrapT = THREE.ClampToEdgeWrapping;
const plankTile = canvasTex(256, 256, (g, w, h) => { for (let x = 0; x < w; x += 32) { g.fillStyle = `hsl(30,${dec_RR(28, 38)}%,${dec_RR(42, 54)}%)`; g.fillRect(x + 1, 0, 30, h); } }, [1, 1]);
const waterTex = canvasTex(256, 256, (g, w, h) => {
  const r = dec_RR;
  g.fillStyle = '#3f8674'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) { const x = r(0, w), y = r(0, h), q = r(14, 44); for (const ox of [0, -w, w]) for (const oy of [0, -h, h]) { const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, q); gr.addColorStop(0, r(0, 1) < .55 ? 'rgba(20,74,70,.30)' : 'rgba(96,170,140,.26)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x + ox - q, y + oy - q, q * 2, q * 2); } }
  for (let i = 0; i < 70; i++) { const x = r(0, w), y = r(0, h), l = r(10, 34), t = r(1.5, 3.2); g.fillStyle = `rgba(236,255,246,${r(.35, .8)})`; for (const ox of [0, -w]) { g.beginPath(); g.ellipse(x + ox + l / 2, y, l / 2, t / 2, 0, 0, 7); g.fill(); } }
}, [1, 1]);
const dec_wo = { value: new THREE.Vector4() }, dec_time = { value: 0 };
const waterMat = shared(new THREE.MeshPhongMaterial({ color: '#ffffff', map: waterTex, shininess: 70, specular: '#6f9488', vertexColors: true }));
waterMat.onBeforeCompile = s => {   // two layers of the same texture drifting across each other; where their highlights meet, a glint
  s.uniforms.dec_wo = dec_wo;
  s.fragmentShader = 'uniform vec4 dec_wo;\n' + s.fragmentShader.replace('#include <map_fragment>', `#ifdef USE_MAP
  vec4 decW1 = texture2D( map, vMapUv + dec_wo.xy ); vec4 decW2 = texture2D( map, vMapUv * 0.63 + dec_wo.zw );
  vec4 sampledDiffuseColor = mix( decW1, decW2, 0.5 );
  sampledDiffuseColor.rgb += vec3( 0.55, 0.72, 0.64 ) * smoothstep( 0.10, 0.42, decW1.r * decW2.r );
  diffuseColor *= sampledDiffuseColor;
#endif`);
};
const groundMat = shared(M('#ffffff', { map: paveTile, normalMap: paveNorm, normalScale: new THREE.Vector2(0.6, 0.6), flatShading: false, vertexColors: true }));
const dec_tx = shared(M('#ffffff', { vertexColors: true, side: THREE.DoubleSide, map: dec_atlas, flatShading: false }));   // normals come from dec_geo: per face on a phone, smoothed on a desktop
const dec_gloss = shared(new THREE.MeshPhongMaterial({ color: '#ffffff', vertexColors: true, side: THREE.DoubleSide, map: dec_atlas, flatShading: false, shininess: 46, specular: '#8c9098' }));
// decals: darken whatever lies beneath (damp, contact shadow, moss). Colours are multipliers; white does nothing.
const dec_dmat = shared(new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.MultiplyBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
const dec_vc = shared(M('#ffffff', { vertexColors: true, side: THREE.DoubleSide, flatShading: false }));
const dec_lit = shared(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
const dec_glowTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.5)'); gr.addColorStop(.6, 'rgba(255,255,255,.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const dec_add = shared(new THREE.MeshBasicMaterial({ map: dec_glowTex, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
const dec_fallTex = canvasTex(32, 64, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(240,252,250,${dec_RR(.35, .95)})`; g.fillRect(dec_RR(0, w - 4), dec_RR(-10, h), dec_RR(2, 5), dec_RR(8, 26)); } }, [1, 1]);
const dec_fallMat = shared(new THREE.MeshBasicMaterial({ map: dec_fallTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.85 }));
const dec_wakeMat = shared(new THREE.MeshBasicMaterial({ color: '#e8fff6', vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
const dec_washMat = shared(M('#ffffff', { vertexColors: true, side: THREE.DoubleSide }));
dec_washMat.onBeforeCompile = s => {   // each cloth swings from its own peg: dec_sw = (across.x, across.z, distance below the line, phase)
  s.uniforms.dec_t = dec_time;
  s.vertexShader = 'uniform float dec_t;\nattribute vec4 dec_sw;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  float decA = ( sin( dec_t * 1.6 + dec_sw.w - dec_sw.z * 2.2 ) * 0.26 + sin( dec_t * 0.57 + dec_sw.w * 1.7 ) * 0.16 ) * dec_sw.z;
  transformed.x += dec_sw.x * decA; transformed.z += dec_sw.y * decA; transformed.y += abs( decA ) * 0.25;`);
};
const MATS = {};
function lookMat(look) {
  look = look || 'stone';
  if (MATS[look]) return MATS[look];
  const aw = { red: '#c2452f', green: '#2f6b55', blue: '#3b6a9a', yellow: '#d9a93a', purple: '#6d4a8a', black: '#2b2a2e' };
  let m;
  if (look === 'wood' || look === 'crate') m = M('#ffffff', { map: woodTex });
  else if (look === 'plank') m = M('#ffffff', { map: plankTile, flatShading: false });
  else if (look === 'tile') { const t = roofTex.clone(); t.needsUpdate = true; t.repeat.set(2, 2); m = M('#ffffff', { map: t, flatShading: false }); }
  else if (look.startsWith('awning')) m = M('#ffffff', { map: stripeTex(aw[look.split(':')[1]] || aw.red, '#f4ecd8'), flatShading: false });
  else if (look[0] === '#') m = M(look);
  else m = M({ stone: '#d9d2c2', marble: '#efeae0', brick: '#b5654a', iron: '#3a3a40', hedge: '#4e7a48', gold: '#e2b93b', rope: '#c9b48a', glass: '#9fc9d4', dark: '#3a3028' }[look] || '#d9d2c2', look === 'gold' ? { emissive: '#6b4e00' } : {});
  return MATS[look] = shared(m);
}

/* ---------- a tiny builder for vertex-coloured, flat-shaded geometry ---------- */
function dec_h(x, z, k) { let n = Math.imul((Math.round(x * 8) | 0) + 7919 * ((k | 0) + 1), 374761393) ^ Math.imul((Math.round(z * 8) | 0) + 104729, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
const dec_cc = {};
function dec_c(c) { if (typeof c !== 'string') return c; let v = dec_cc[c]; if (!v) { const q = new THREE.Color(c); v = dec_cc[c] = [q.r, q.g, q.b]; } return v; }
function dec_k(c, k) { c = dec_c(c); return [c[0] * k, c[1] * k, c[2] * k]; }
function dec_mix(a, b, t) { a = dec_c(a); b = dec_c(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function dec_buf() { return { p: [], c: [], uv: [], t: [], ox: 0, oy: 0, oz: 0, cs: 1, sn: 0, kx: 0, kz: 0 }; }
// where the next pieces go: origin, yaw about y, and a lean (x and z shift per unit of height)
function dec_at(b, x, y, z, yaw, kx, kz) { b.ox = x; b.oy = y; b.oz = z; b.cs = Math.cos(yaw || 0); b.sn = Math.sin(yaw || 0); b.kx = kx || 0; b.kz = kz || 0; return b; }
function dec_v(b, x, y, z, c) { x += y * b.kx; z += y * b.kz; b.p.push(b.ox + x * b.cs + z * b.sn, b.oy + y, b.oz - x * b.sn + z * b.cs); b.c.push(c[0], c[1], c[2]); }
function dec_tri(b, A, B, C, c) { c = dec_c(c); dec_v(b, A[0], A[1], A[2], c); dec_v(b, B[0], B[1], B[2], c); dec_v(b, C[0], C[1], C[2], c); }
function dec_quad(b, A, B, C, D, c) { dec_tri(b, A, B, C, c); dec_tri(b, A, C, D, c); }
// textured pieces: b.t lists (vertex index, u, v). A quad takes u0,v0 at A, u1,v0 at B, u1,v1 at C, u0,v1 at D; R is a rectangle [u0, v0, u1, v1]
function dec_tq(b, A, B, C, D, c, u0, v0, u1, v1) { const i = b.p.length / 3; dec_quad(b, A, B, C, D, c); b.t.push(i, u0, v0, i + 1, u1, v0, i + 2, u1, v1, i + 3, u0, v0, i + 4, u1, v1, i + 5, u0, v1); }
function dec_tqr(b, A, B, C, D, c, R) { dec_tq(b, A, B, C, D, c, R[0], R[1], R[2], R[3]); }
// part of a tile, picked by hash, so that repeats of one tile do not look alike
function dec_sub(R, k, f) { f = f || 0.6; const w = (R[2] - R[0]) * f, h = (R[3] - R[1]) * f, u = R[0] + (R[2] - R[0] - w) * dec_h(k, 3, 111), v = R[1] + (R[3] - R[1] - h) * dec_h(k, 5, 112); return [u, v, u + w, v + h]; }
// a wall face standing on the line (ax, az) -> (bx, bz), from y0 up to y1, textured from band T. uo: metres along at a; yref: the height at which the band starts
function dec_wall(b, ax, az, bx, bz, y0, y1, T, c, uo, yref) {
  const u0 = (uo || 0) / T.m, u1 = u0 + Math.hypot(bx - ax, bz - az) / T.m, base = yref === undefined ? y0 : yref;
  for (let ya = y0; ya < y1 - 1e-4;) { const k = Math.floor((ya - base) / T.hm + 1e-6), yb = Math.min(y1, base + (k + 1) * T.hm); dec_tq(b, [ax, ya, az], [bx, ya, bz], [bx, yb, bz], [ax, yb, az], c, u0, T.v0 + (T.v1 - T.v0) * ((ya - base) / T.hm - k), u1, T.v0 + (T.v1 - T.v0) * ((yb - base) / T.hm - k)); ya = yb; }
}
// a flat textured disc (a fan), the tile's circle mapped onto it
function dec_disc(b, x, y, z, rx, rz, seg, c, R, rot) {
  const um = (R[0] + R[2]) / 2, vm = (R[1] + R[3]) / 2, ur = (R[2] - R[0]) / 2, vr = (R[3] - R[1]) / 2; c = dec_c(c);
  for (let j = 0; j < seg; j++) { const a = (rot || 0) + j / seg * 6.2832, a2 = (rot || 0) + (j + 1) / seg * 6.2832, i = b.p.length / 3; dec_v(b, x, y, z, c); dec_v(b, x + Math.cos(a2) * rx, y, z + Math.sin(a2) * rz, c); dec_v(b, x + Math.cos(a) * rx, y, z + Math.sin(a) * rz, c); b.t.push(i, um, vm, i + 1, um + Math.cos(a2) * ur, vm + Math.sin(a2) * vr, i + 2, um + Math.cos(a) * ur, vm + Math.sin(a) * vr); }
}
// skip: letters of faces to leave out. t top, b bottom, s south (+z), n north, e east (+x), w west. ct: another colour for the top
function dec_box(b, x0, x1, y0, y1, z0, z1, c, skip, ct) {
  skip = skip || '';
  if (!skip.includes('t')) dec_quad(b, [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], ct || c);
  if (!skip.includes('s')) dec_quad(b, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], c);
  if (!skip.includes('n')) dec_quad(b, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], c);
  if (!skip.includes('e')) dec_quad(b, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], c);
  if (!skip.includes('w')) dec_quad(b, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], c);
  if (!skip.includes('b')) dec_quad(b, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], c);
}
// a turned shape. pts: [radius, y, colour of the band below this point]; the colour may be a function (segment, ring).
// o: { x, z, rot, sx, sz, top: colour of a cap on the last ring, bot }
function dec_lathe(b, pts, seg, o) {
  if (rig_HI && seg >= 5) seg *= 2;
  o = o || {}; const a0 = o.rot || 0, sx = o.sx || 1, sz = o.sz || 1, cx = o.x || 0, cz = o.z || 0;
  const P = (r, y, j) => { const a = a0 + j / seg * Math.PI * 2; return [cx + Math.cos(a) * r * sx, y, cz + Math.sin(a) * r * sz]; };
  for (let i = 0; i < pts.length - 1; i++) {
    const A = pts[i], B = pts[i + 1];
    for (let j = 0; j < seg; j++) {
      const c = typeof B[2] === 'function' ? B[2](j, i) : B[2];
      if (B[0] > 1e-4) dec_tri(b, P(A[0], A[1], j), P(B[0], B[1], j), P(B[0], B[1], j + 1), c);
      if (A[0] > 1e-4) dec_tri(b, P(A[0], A[1], j), P(B[0], B[1], j + 1), P(A[0], A[1], j + 1), c);
    }
  }
  if (o.top) { const t = pts[pts.length - 1]; for (let j = 0; j < seg; j++) dec_tri(b, [cx, t[1], cz], P(t[0], t[1], j + 1), P(t[0], t[1], j), o.top); }
  if (o.bot) { const t = pts[0]; for (let j = 0; j < seg; j++) dec_tri(b, [cx, t[1], cz], P(t[0], t[1], j), P(t[0], t[1], j + 1), o.bot); }
}
function dec_rod(b, ax, ay, az, bx, by, bz, r, c, seg) {
  seg = seg || 4; if (rig_HI && seg >= 5) seg *= 2; const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz) || 1;
  let ux = 0, uy = 1, uz = 0; if (Math.abs(dy) / l > 0.9) { ux = 1; uy = 0; }
  let vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux; const vl = Math.hypot(vx, vy, vz); vx /= vl; vy /= vl; vz /= vl;
  ux = (vy * dz - vz * dy) / l; uy = (vz * dx - vx * dz) / l; uz = (vx * dy - vy * dx) / l;
  const P = (j, e) => { const a = j / seg * Math.PI * 2 + 0.6, cs = Math.cos(a) * r, sn = Math.sin(a) * r; return [(e ? bx : ax) + ux * cs + vx * sn, (e ? by : ay) + uy * cs + vy * sn, (e ? bz : az) + uz * cs + vz * sn]; };
  for (let j = 0; j < seg; j++) dec_quad(b, P(j + 1, 0), P(j + 1, 1), P(j, 1), P(j, 0), c);
}
const dec_ico = [];
function dec_icoP(detail) { const i = detail + 1; if (!dec_ico[i]) { let g = detail < 0 ? new THREE.OctahedronGeometry(1, 0) : new THREE.IcosahedronGeometry(1, detail); if (g.index) g = g.toNonIndexed(); dec_ico[i] = Array.from(g.attributes.position.array); g.dispose(); } return dec_ico[i]; }
// a faceted lump. detail -1: 8 faces, 0: 20, 1: 80. lump: how uneven (0 to 0.5)
function dec_blob(b, x, y, z, rx, ry, rz, c, detail, lump, seed) {
  detail = detail === undefined ? 0 : detail; if (rig_HI && detail >= 0 && detail < 2 && !lump) detail++;
  const P = dec_icoP(detail); c = dec_c(c); seed = seed || 0;
  for (let i = 0; i < P.length; i += 9) {
    const ny = (P[i + 1] + P[i + 4] + P[i + 7]) / 3, k = (0.8 + 0.3 * (ny * 0.5 + 0.5)) * (lump ? 0.9 + 0.2 * dec_h(i, seed, 5) : 1), cc = [c[0] * k, c[1] * k, c[2] * k];
    for (let q = 0; q < 9; q += 3) {
      let px = P[i + q], py = P[i + q + 1], pz = P[i + q + 2];
      if (lump) { const s = 1 + lump * (dec_h(px * 40 + py * 17, pz * 40 - py * 29, seed) - 0.5); px *= s; py *= s; pz *= s; }
      dec_v(b, x + px * rx, y + py * ry, z + pz * rz, cc);
    }
  }
}
function dec_geo(b) {
  const p = new Float32Array(b.p), n = rig_HI && p.length < 2400000 ? rig_smooth(p) : new Float32Array(p.length);
  if (!(rig_HI && p.length < 2400000)) for (let i = 0; i < p.length; i += 9) {
    const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (let q = 0; q < 9; q += 3) { n[i + q] = nx; n[i + q + 1] = ny; n[i + q + 2] = nz; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(b.c), b.c.length === b.p.length ? 3 : 4));
  if (b.uv.length) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b.uv), 2));
  else { const uv = new Float32Array(p.length / 3 * 2), t = b.t || []; for (let i = 0; i < t.length; i += 3) { uv[t[i] * 2] = t[i + 1]; uv[t[i] * 2 + 1] = t[i + 2]; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
  return g;
}
function dec_mesh(b, mat, cast) { const m = new THREE.Mesh(dec_geo(b), mat || dec_tx); m.castShadow = cast !== false; m.receiveShadow = true; return m; }

/* ---------- per-district state ---------- */
let dec_S = null, dec_G = null, dec_E = null, dec_A = null, dec_W = null, dec_F = null, dec_D = null, dec_ql = -1, dec_open = false, dec_dyn = {}, dec_mode = null, dec_lamps = false;
const dec_bobs = [], dec_obst = [];
const dec_AW = { red: '#c2452f', green: '#2f6b55', blue: '#3b6a9a', yellow: '#d9a93a', purple: '#6d4a8a', black: '#2b2a2e' }, dec_CREAM = '#f4ecd8', dec_ISTRIA = '#ebe5d6', dec_IRON = '#34363b', dec_GOLD = '#e8bf45';
function dec_begin() {
  dec_S = dec_buf(); dec_G = dec_buf(); dec_E = dec_buf(); dec_A = dec_buf(); dec_W = dec_buf(); dec_F = dec_buf(); dec_D = dec_buf(); dec_open = true; dec_bobs.length = 0; dec_mode = null;
  dec_lamps = L.sky === 'dusk' || L.sky === 'night';
  dec_fallMat.color.set(L.sky === 'night' ? '#7f8fc0' : L.sky === 'dusk' ? '#d8c8d8' : '#ffffff');
  dec_wakeMat.color.set(L.sky === 'night' ? '#8fa6c8' : '#e8fff6');
  dec_dyn = {}; dec_obst.length = 0;
  let wetOnly = false;
  const ob = (x0, x1, z0, z1) => dec_obst.push([x0, x1, z0, z1, wetOnly || inWater((x0 + x1) / 2, (z0 + z1) / 2)]), pt = (x, z, r) => ob(x - r, x + r, z - r, z + r);
  for (const t of (L.triggers || [])) for (const a of (t.do || [])) { if (a.remove) dec_dyn[a.remove] = 1; if (a.slide) dec_dyn[a.slide] = 1; if (a.add) { wetOnly = true; ob(a.add.x0, a.add.x1, a.add.z0, a.add.z1); wetOnly = false; } }
  wetOnly = true; for (const s of (L.solids || [])) ob(s.x0, s.x1, s.z0, s.z1); wetOnly = false;
  for (const s of (L.buildings || [])) ob(s.x0, s.x1, s.z0, s.z1);
  for (const s of (L.ground || [])) ob(s.x0, s.x1, s.z0, s.z1);
  for (const d of (L.decor || [])) {
    if (d.kind === 'bridge') { wetOnly = true; ob(d.x0 - 0.3, d.x1 + 0.3, d.z0 - 0.3, d.z1 + 0.3); wetOnly = false; }
    else if (d.kind === 'stall') ob(d.x - (d.w || 2) / 2 - 0.5, d.x + (d.w || 2) / 2 + 0.5, d.z - 2, d.z + 0.6);
    else if (d.kind === 'boat') pt(d.x, d.z, (d.len || 4.2) / 2 + 0.3);
    else if (d.kind === 'fountain') pt(d.x, d.z, 1.6);
    else if (d.x !== undefined && d.kind !== 'chimney') pt(d.x, d.z, d.kind === 'well' ? 1.2 : 0.8);
  }
  wetOnly = true; for (const m of (L.movers || [])) { const s = m.size || [0.84, 3.4], rx = s[0] / 2 + 0.35, rz = s[1] / 2 + 0.35; for (let i = 0; i < m.path.length; i++) { const p = m.path[i], q = m.path[Math.min(i + 1, m.path.length - 1)], pz = p[p.length - 1], qz = q[q.length - 1]; ob(Math.min(p[0], q[0]) - rx, Math.max(p[0], q[0]) + rx, Math.min(pz, qz) - rz, Math.max(pz, qz) + rz); } }
  wetOnly = false; for (const p of (L.props || [])) pt(p.x, p.z, 0.5);
  for (const p of (L.npcs || [])) if (p.x !== undefined) pt(p.x, p.z, 0.6);
  if (L.loot) pt(L.loot.x, L.loot.z, 0.6); if (L.start) pt(L.start.x, L.start.z, 0.6);
}
// is the rectangle free of everything that stands in the district? wet: only count what stands in or over water
function dec_clear(x0, x1, z0, z1, wet) { for (const o of dec_obst) if ((!wet || o[4]) && o[0] < x1 && o[1] > x0 && o[2] < z1 && o[3] > z0) return false; return true; }
// turn the batches into meshes. Runs once, on the first frame after a district is built.
function dec_flush() {
  dec_open = false;
  if (dec_S.p.length) levelGroup.add(dec_mesh(dec_S));
  if (dec_G.p.length) levelGroup.add(dec_mesh(dec_G, dec_tx, false));
  if (dec_D.p.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(dec_D.p), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(dec_D.c), 3)); const m = new THREE.Mesh(g, dec_dmat); m.renderOrder = 1; levelGroup.add(m); }
  if (dec_E.p.length) { const m = dec_mesh(dec_E, dec_lit, false); m.receiveShadow = false; levelGroup.add(m); }
  if (dec_W.p.length) {
    const g = new THREE.BufferGeometry(), n = new Float32Array(dec_W.p.length); for (let i = 1; i < n.length; i += 3) n[i] = 1;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(dec_W.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(dec_W.c), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(dec_W.uv), 2));
    const m = waterSurface(g); levelGroup.add(m);   // water part
  }
  for (const [b, mat, ro] of [[dec_F, dec_fallMat, 2], [dec_A, dec_add, 3]]) if (b.p.length) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.p), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b.uv), 2));
    if (b.c.length) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(b.c), 3));
    const m = new THREE.Mesh(g, mat); m.renderOrder = ro; levelGroup.add(m);
  }
  dec_S = dec_G = dec_E = dec_A = dec_W = dec_F = dec_D = null;
}
/* decals. Every colour is a multiplier; dec_ONE (white) leaves the ground as it is. Safe to call after the first frame (then they do nothing). */
const dec_ONE = [1, 1, 1], dec_AO = [0.66, 0.63, 0.62], dec_AO2 = [0.78, 0.76, 0.75], dec_DAMP = [0.75, 0.745, 0.72], dec_MOSS = [0.5, 0.68, 0.32];
// Beyond the district: is (x, z) water? All of it where the level says outside: 'water'. Otherwise a canal that reaches the edge of the
// district carries on past it, so a wide screen never shows a canal stopping dead against bare ground.
function outWet(x, z) { if (L.outside === 'water') return true; const B = L.bounds; return inWater(clamp(x, B.x0 + 0.05, B.x1 - 0.05), clamp(z, B.z0 + 0.05, B.z1 - 0.05)); }
function dec_isLand(x, z) { const B = L.bounds; return (x > B.x0 && x < B.x1 && z > B.z0 && z < B.z1) ? !inWater(x, z) : !outWet(x, z); }
function dec_dv(P, c) { dec_D.p.push(P[0], P[1], P[2]); dec_D.c.push(c[0], c[1], c[2]); }
function dec_dq(A, B, C, D, ca, cb, cc, cd) { if (!dec_D) return; dec_dv(A, ca); dec_dv(B, cb); dec_dv(C, cc); dec_dv(A, ca); dec_dv(C, cc); dec_dv(D, cd); }
// a band along the edge a -> b that fades to nothing wd away on the (nx, nz) side
function dec_dstrip(ax, az, bx, bz, nx, nz, wd, c, y) { if (!dec_isLand((ax + bx) / 2 + nx * wd, (az + bz) / 2 + nz * wd)) return; dec_dq([ax, y, az], [bx, y, bz], [bx + nx * wd, y, bz + nz * wd], [ax + nx * wd, y, az + nz * wd], c, c, dec_ONE, dec_ONE); }
// a soft round patch: colour c inside r0, fading to nothing at r1
function dec_dblob(x, z, r0, r1, c, y, seg, sz) {
  if (!dec_D) return; seg = seg || 8; sz = sz || 1; y = y || 0.026;
  if (!dec_isLand(x - r1, z) || !dec_isLand(x + r1, z) || !dec_isLand(x, z - r1 * sz) || !dec_isLand(x, z + r1 * sz)) return;
  for (let j = 0; j < seg; j++) { const a = j / seg * 6.2832, a2 = (j + 1) / seg * 6.2832, c1 = Math.cos(a), s1 = Math.sin(a) * sz, c2 = Math.cos(a2), s2 = Math.sin(a2) * sz;
    if (r0 > 0) { dec_dv([x, y, z], c); dec_dv([x + c2 * r0, y, z + s2 * r0], c); dec_dv([x + c1 * r0, y, z + s1 * r0], c); }
    dec_dq([x + c1 * r0, y, z + s1 * r0], [x + c2 * r0, y, z + s2 * r0], [x + c2 * r1, y, z + s2 * r1], [x + c1 * r1, y, z + s1 * r1], c, c, dec_ONE, dec_ONE); }
}
// contact shadow round a box standing on the ground
function dec_drect(x0, x1, z0, z1, wd, c, y) {
  if (!dec_D) return; y = y || 0.026; c = c || dec_AO;
  dec_dstrip(x0, z1, x1, z1, 0, 1, wd, c, y); dec_dstrip(x1, z0, x0, z0, 0, -1, wd, c, y); dec_dstrip(x1, z1, x1, z0, 1, 0, wd, c, y); dec_dstrip(x0, z0, x0, z1, -1, 0, wd, c, y);
  for (const [cx, cz, ax, az] of [[x1, z1, 1, 1], [x0, z1, -1, 1], [x1, z0, 1, -1], [x0, z0, -1, -1]]) { if (!dec_isLand(cx + ax * wd, cz + az * wd)) continue; dec_dv([cx, y, cz], c); dec_dv([cx + ax * wd, y, cz], dec_ONE); dec_dv([cx + ax * wd * 0.7, y, cz + az * wd * 0.7], dec_ONE); dec_dv([cx, y, cz], c); dec_dv([cx + ax * wd * 0.7, y, cz + az * wd * 0.7], dec_ONE); dec_dv([cx, y, cz + az * wd], dec_ONE); }
}
// water: a quad with a shade at each corner (darker against walls)
function dec_wv(x, y, z, s) { dec_W.p.push(x, y, z); dec_W.c.push(0.5 + 0.5 * s, 0.56 + 0.44 * s, 0.54 + 0.46 * s); dec_W.uv.push(x / 3.1, z / 3.1); }
function dec_wq(A, B, C, D, sa, sb, sc, sd) { dec_wv(A[0], A[1], A[2], sa); dec_wv(B[0], B[1], B[2], sb); dec_wv(C[0], C[1], C[2], sc); dec_wv(A[0], A[1], A[2], sa); dec_wv(C[0], C[1], C[2], sc); dec_wv(D[0], D[1], D[2], sd); }
// a glow: a soft additive disc, lying flat or facing the camera (which always looks north and 58 degrees down)
function dec_glow(x, y, z, r, c, flat) {
  c = dec_c(c); const u = flat ? 0 : r * 0.53, w = flat ? r : -r * 0.848;
  const P = [[x - r, y - u, z + w], [x + r, y - u, z + w], [x + r, y + u, z - w], [x - r, y + u, z - w]], U = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (const i of [0, 1, 2, 0, 2, 3]) { dec_A.p.push(P[i][0], P[i][1], P[i][2]); dec_A.c.push(c[0], c[1], c[2]); dec_A.uv.push(U[i][0], U[i][1]); }
}

/* ---------- looks for solid boxes ---------- */
// a hanging cloth edge from (ax, az) to (bx, bz): s straight, then scallops (or points) t deep. Outward is to the right of a -> b.
function dec_valance(b, ax, az, bx, bz, y, n, s, t, col, pointy, bead) {
  for (let i = 0; i < n; i++) {
    const k0 = i / n, k1 = (i + 1) / n, x0 = ax + (bx - ax) * k0, z0 = az + (bz - az) * k0, x1 = ax + (bx - ax) * k1, z1 = az + (bz - az) * k1, c = typeof col === 'function' ? col(i) : col;
    dec_quad(b, [x0, y - s, z0], [x1, y - s, z1], [x1, y, z1], [x0, y, z0], c);
    if (pointy) { dec_tri(b, [x0, y - s, z0], [(x0 + x1) / 2, y - s - t, (z0 + z1) / 2], [x1, y - s, z1], c); if (bead) dec_blob(b, (x0 + x1) / 2, y - s - t - 0.015, (z0 + z1) / 2, 0.028, 0.028, 0.028, bead, -1); }
    else dec_quad(b, [x0 + (x1 - x0) * 0.28, y - s - t, z0 + (z1 - z0) * 0.28], [x0 + (x1 - x0) * 0.72, y - s - t, z0 + (z1 - z0) * 0.72], [x1, y - s, z1], [x0, y - s, z0], c);
  }
}
function dec_awning(b, d, x0, x1, y0, y1, z0, z1) {
  const A = dec_AW[(d.look || '').split(':')[1]] || dec_AW.red, w = x1 - x0, dp = z1 - z0, n = Math.max(3, Math.round(w / 0.32) | 1), bouncy = !!d.bouncy, sag = bouncy ? 0.05 : 0, nz = bouncy ? 4 : 1;
  const Y = (u, v) => y1 - sag * Math.sin(Math.PI * u) * Math.sin(Math.PI * v), col = i => i % 2 ? dec_CREAM : A;
  if (y1 - y0 >= 0.15) dec_box(b, x0, x1, y0, y1 - 0.01, z0, z1, dec_k(A, 0.8), 't' + ((d.y0 || 0) <= 0 ? 'b' : ''));
  for (let i = 0; i < n; i++) for (let k = 0; k < nz; k++) {
    const u0 = i / n, u1 = (i + 1) / n, v0 = k / nz, v1 = (k + 1) / nz, xa = x0 + w * u0, xb = x0 + w * u1, za = z0 + dp * v0, zb = z0 + dp * v1;
    dec_quad(b, [xa, Y(u0, v0), za], [xa, Y(u0, v1), zb], [xb, Y(u1, v1), zb], [xb, Y(u1, v0), za], col(i));
  }
  if (d.valance === false || (y1 - y0 >= 0.15 && (d.y0 || 0) < 0.3)) return;
  const m = Math.max(1, Math.round(dp / 0.32)), dark = dec_k(A, 0.9), bead = bouncy ? dec_GOLD : null;
  dec_valance(b, x0, z1, x1, z1, y1, n, bouncy ? 0.07 : 0.1, bouncy ? 0.15 : 0.1, i => dec_k(col(i), 0.94), bouncy, bead);
  dec_valance(b, x1, z1, x1, z0, y1, m, bouncy ? 0.07 : 0.1, bouncy ? 0.15 : 0.1, dark, bouncy, bead);
  dec_valance(b, x0, z0, x0, z1, y1, m, bouncy ? 0.07 : 0.1, bouncy ? 0.15 : 0.1, dark, bouncy, bead);
  dec_quad(b, [x1, y1 - 0.08, z0], [x0, y1 - 0.08, z0], [x0, y1, z0], [x1, y1, z0], dark);
}
// one slatted crate. faces: letters of the sides worth drawing (s, e, w, t)
function dec_crate(b, x0, x1, y0, y1, z0, z1, seed, faces) {
  const base = ['#a97c4f', '#b58a55', '#96683f', '#bf9460'][(dec_h(seed, 1, 7) * 4) | 0], t = 0.03, p = 0.07, hh = y1 - y0, e = 0.004;
  dec_box(b, x0 + t, x1 - t, y0, y1 - 0.02, z0 + t, z1 - t, '#4a3524', 'b');
  for (const [px, pz] of [[x0, z0], [x1 - p, z0], [x0, z1 - p], [x1 - p, z1 - p]]) dec_box(b, px, px + p, y0, y1, pz, pz + p, dec_k(base, 0.84), 'bt');
  const n = Math.max(2, Math.round(hh / 0.2)), bh = hh / n;
  for (let i = 0; i < n; i++) {
    const ya = y0 + i * bh + 0.014, yb = y0 + (i + 1) * bh - 0.014, c = dec_k(base, 0.9 + 0.2 * dec_h(seed + i, 2, 8));
    const S0 = dec_SLAT.v0, S1 = dec_SLAT.v1, fl = dec_h(seed + i, 7, 8) < 0.5 ? 1 : 0;
    if (faces.includes('s')) dec_tq(b, [x0 + p, ya, z1 - e], [x1 - p, ya, z1 - e], [x1 - p, yb, z1 - e], [x0 + p, yb, z1 - e], c, fl, S0, 1 - fl, S1);
    if (faces.includes('e')) dec_tq(b, [x1 - e, ya, z1 - p], [x1 - e, ya, z0 + p], [x1 - e, yb, z0 + p], [x1 - e, yb, z1 - p], c, fl, S0, 1 - fl, S1);
    if (faces.includes('w')) dec_tq(b, [x0 + e, ya, z0 + p], [x0 + e, ya, z1 - p], [x0 + e, yb, z1 - p], [x0 + e, yb, z0 + p], c, fl, S0, 1 - fl, S1);
  }
  if (faces.includes('t')) { const m = Math.max(2, Math.round((z1 - z0) / 0.2)), bd = (z1 - z0) / m; for (let i = 0; i < m; i++) dec_tq(b, [x0, y1, z0 + (i + 1) * bd - 0.012], [x1, y1, z0 + (i + 1) * bd - 0.012], [x1, y1, z0 + i * bd + 0.012], [x0, y1, z0 + i * bd + 0.012], dec_k(base, 0.94 + 0.2 * dec_h(seed + i, 3, 9)), 0, dec_SLAT.v0, 1, dec_SLAT.v1); }
  if (faces.includes('s') && hh > 0.4) dec_quad(b, [x0 + p, y0 + 0.02, z1 + e], [x0 + p + 0.1, y0 + 0.02, z1 + e], [x1 - p, y1 - 0.02, z1 + e], [x1 - p - 0.1, y1 - 0.02, z1 + e], dec_k(base, 0.78));
}
function dec_planks(b, x0, x1, y0, y1, z0, z1, seed, skip) {
  const alongX = (x1 - x0) >= (z1 - z0), sw = alongX ? z1 - z0 : x1 - x0, n = Math.max(1, Math.round(sw / 0.24)), bw = sw / n, yb = y1 - y0 > 0.12 ? y1 - 0.05 : y0;
  if (yb > y0) dec_box(b, x0 + 0.03, x1 - 0.03, y0, yb, z0 + 0.03, z1 - 0.03, '#5a4230', 't' + skip);
  for (let i = 0; i < n; i++) {
    const c = dec_k(['#a07a50', '#8f6a44', '#b08a5c'][(dec_h(seed + i, 4, 3) * 3) | 0], 0.92 + 0.16 * dec_h(seed, i, 4)), e0 = 0.05 * dec_h(seed + i, 5, 5), e1 = 0.05 * dec_h(seed + i, 6, 6), g = n > 1 ? 0.012 : 0;
    if (alongX) { const za = z0 + i * bw + g, zb = z0 + (i + 1) * bw - g; dec_box(b, x0 + e0, x1 - e1, yb, y1, za, zb, dec_k(c, 0.8), 't' + (yb > y0 ? 'b' : skip)); dec_tq(b, [x0 + e0, y1, zb], [x1 - e1, y1, zb], [x1 - e1, y1, za], [x0 + e0, y1, za], c, 0, dec_SLAT.v0, 1, dec_SLAT.v1); }
    else { const xa = x0 + i * bw + g, xb = x0 + (i + 1) * bw - g; dec_box(b, xa, xb, yb, y1, z0 + e0, z1 - e1, dec_k(c, 0.8), 't' + (yb > y0 ? 'b' : skip)); dec_tq(b, [xa, y1, z0 + e0], [xa, y1, z1 - e1], [xb, y1, z1 - e1], [xb, y1, z0 + e0], c, 0, dec_SLAT.v0, 1, dec_SLAT.v1); }
  }
}
// coloured masonry on a south face
function dec_masonry(b, x0, x1, y0, y1, z, col, rh, bl, seed) {
  let rows = Math.max(1, Math.round((y1 - y0) / rh)), cols = Math.max(1, Math.round((x1 - x0) / bl));
  while (rows * cols > 70) { if (cols > rows * 2) cols = Math.ceil(cols / 2); else rows = Math.ceil(rows / 2); if (rows * cols <= 2) break; }
  for (let r = 0; r < rows; r++) {
    const ya = y0 + (y1 - y0) * r / rows, yb = y0 + (y1 - y0) * (r + 1) / rows, off = r % 2 ? 0.5 : 0;
    for (let q = -1; q < cols; q++) {
      const xa = Math.max(x0, x0 + (x1 - x0) * (q + off) / cols), xb = Math.min(x1, x0 + (x1 - x0) * (q + 1 + off) / cols); if (xb - xa < 1e-3) continue;
      dec_quad(b, [xa, ya, z], [xb, ya, z], [xb, yb, z], [xa, yb, z], dec_k(col, 0.88 + 0.2 * dec_h(seed + q * 3, r * 5 + 1, 11)));
    }
  }
}
function dec_bench(b, d, x0, x1, y0, y1, z0, z1) {
  const woodish = d.look === 'wood' || d.look === 'plank' || d.look === 'crate', alongX = (x1 - x0) >= (z1 - z0), col = d.look && d.look[0] === '#' ? d.look : d.look === 'marble' ? '#efeae0' : '#ddd6c6';
  const sup = (a0, a1, c) => { if (alongX) { dec_box(b, a0, a1, y0, y1 - 0.08, z0 + 0.06, z1 - 0.06, c, 'bt'); dec_box(b, a0 - 0.03, a1 + 0.03, y0, y0 + 0.06, z0 + 0.02, z1 - 0.02, c, 'b'); } else { dec_box(b, x0 + 0.06, x1 - 0.06, y0, y1 - 0.08, a0, a1, c, 'bt'); dec_box(b, x0 + 0.02, x1 - 0.02, y0, y0 + 0.06, a0 - 0.03, a1 + 0.03, c, 'b'); } };
  const a0 = alongX ? x0 : z0, a1 = alongX ? x1 : z1;
  sup(a0 + 0.16, a0 + 0.32, woodish ? dec_IRON : dec_k(col, 0.9)); sup(a1 - 0.32, a1 - 0.16, woodish ? dec_IRON : dec_k(col, 0.9));
  if (woodish) dec_planks(b, x0, x1, y1 - 0.06, y1, z0, z1, d.x0 || 0, '');
  else { dec_slab(b, x0, x1, y1 - 0.08, y1, z0, z1, dec_k(col, 0.93), '', col, dec_sub(dec_T_STONE, (d.x0 || 0) + (d.z0 || 0), 0.9)); if (alongX) dec_quad(b, [x0 + 0.5, y1 - 0.062, z1 + 0.003], [x1 - 0.5, y1 - 0.062, z1 + 0.003], [x1 - 0.5, y1 - 0.02, z1 + 0.003], [x0 + 0.5, y1 - 0.02, z1 + 0.003], dec_k(col, 0.8)); }
}
// a box whose top is textured from rectangle R of the atlas
function dec_slab(b, x0, x1, y0, y1, z0, z1, c, skip, ct, R) { dec_box(b, x0, x1, y0, y1, z0, z1, c, 't' + (skip || '')); dec_tqr(b, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], ct || c, R); }
// draws a solid box of size w, h, dp centred on the builder's origin; its walkable top is at +h/2
function dec_solid(b, d, w, h, dp) {
  const look = d.look || 'stone', x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2, z0 = -dp / 2, z1 = dp / 2;
  const sx = d.x0 || 0, sz = d.z0 || 0, seed = sx * 3 + sz * 7, thin = h < 0.15, gnd = (d.y0 || 0) <= 0.001, sk = gnd ? 'b' : '';
  if (dec_mode === 'bench') return dec_bench(b, d, x0, x1, y0, y1, z0, z1);
  if (look.startsWith('awning')) return dec_awning(b, d, x0, x1, y0, y1, z0, z1);
  if (look === 'plank' || (thin && (look === 'crate' || look === 'wood'))) return dec_planks(b, x0, x1, y0, y1, z0, z1, seed, sk);
  if (look === 'crate' || look === 'wood') {
    const nx = Math.max(1, Math.round(w / 0.95)), ny = Math.max(1, Math.round(h / 0.75)), nz = Math.max(1, Math.round(dp / 0.95));
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
      const g = 0.012, jx = j ? 0.03 * (dec_h(sx + i, sz + j, 12) - 0.5) : 0;
      dec_crate(b, x0 + w * i / nx + (i ? g : 0) + Math.max(0, jx), x0 + w * (i + 1) / nx - (i < nx - 1 ? g : 0) + Math.min(0, jx), y0 + h * j / ny, y0 + h * (j + 1) / ny - (j < ny - 1 ? 0.01 : 0), z0 + dp * k / nz + (k ? g : 0), z0 + dp * (k + 1) / nz - (k < nz - 1 ? g : 0), seed + i * 5 + j * 11 + k * 17, (k === nz - 1 ? 's' : '') + (i === nx - 1 ? 'e' : '') + (i === 0 ? 'w' : '') + (j === ny - 1 ? 't' : ''));
    }
    return;
  }
  if (look === 'hedge') {
    const g1 = '#4e7a48', g2 = '#5d8a4c', ry = Math.min(0.2, h * 0.4), nx = Math.max(1, Math.min(10, Math.round(w / 0.5))), nz = Math.max(1, Math.min(10, Math.round(dp / 0.5)));
    dec_box(b, x0 + 0.03, x1 - 0.03, y0, y1 - ry * 0.7, z0 + 0.03, z1 - 0.03, dec_k(g1, 0.82), 't' + sk);
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const q = dec_h(sx + i * 3, sz + k * 5, 13); dec_blob(b, x0 + w * (i + 0.5) / nx, y1 - ry, z0 + dp * (k + 0.5) / nz, w / nx * 0.62, ry, dp / nz * 0.62, dec_mix(g1, g2, q), 0, 0.22, seed + i * 7 + k * 13); }
    const ns = Math.max(1, Math.round(w / 0.6)), nv = Math.max(1, Math.min(4, Math.round((h - ry) / 0.55)));
    if (h > 0.7) for (let i = 0; i < ns; i++) for (let j = 0; j < nv; j++) dec_blob(b, x0 + w * (i + 0.5) / ns, y0 + (h - ry) * (j + 0.55) / nv, z1 - 0.06, w / ns * 0.58, (h - ry) / nv * 0.6, 0.1, dec_mix(g1, g2, dec_h(sx + i, sz + j, 14)), 0, 0.2, seed + i + j * 31);
    return;
  }
  if (look === 'rope') {
    const r = Math.min(h, Math.min(w, dp)) / 2, c1 = '#c9b48a', c2 = '#a8935f';
    if (h > w && h > dp) { const n = Math.max(2, Math.min(24, Math.round(h / 0.12))), pts = [[r, y0]]; for (let i = 1; i <= n; i++) pts.push([r, y0 + h * i / n, i % 2 ? c1 : c2]); return dec_lathe(b, pts, 5, { top: c1 }); }
    const ax = w >= dp, len = ax ? w : dp, n = Math.max(2, Math.min(24, Math.round(len / 0.14)));
    for (let i = 0; i < n; i++) { const a = -len / 2 + len * i / n, c = -len / 2 + len * (i + 1) / n; if (ax) dec_rod(b, a, y1 - r, 0, c, y1 - r, 0, r, i % 2 ? c1 : c2, 5); else dec_rod(b, 0, y1 - r, a, 0, y1 - r, c, r, i % 2 ? c1 : c2, 5); }
    return;
  }
  const col = look[0] === '#' ? look : ({ stone: '#d9d2c2', marble: '#efeae0', brick: '#b5654a', iron: '#3a3a40', gold: dec_GOLD, glass: '#9fc9d4', dark: '#3a3028', tile: '#b8583a' }[look] || '#d9d2c2');
  if (look === 'iron' && h > 0.4 && Math.min(w, dp) < 0.25) {      // a railing or gate
    const ax = w >= dp, len = ax ? w : dp, n = Math.max(2, Math.round(len / 0.15)), t = Math.min(w, dp) / 2, bt = Math.min(0.025, t);
    const bar = (a0, a1, ya, yb, s) => ax ? dec_box(b, a0, a1, ya, yb, -bt, bt, col, s) : dec_box(b, -bt, bt, ya, yb, a0, a1, col, s);
    bar(-len / 2, len / 2, y1 - 0.05, y1, ''); bar(-len / 2, len / 2, y0 + 0.04, y0 + 0.09, ''); bar(-len / 2, -len / 2 + 0.06, y0, y1, 'tb'); bar(len / 2 - 0.06, len / 2, y0, y1, 'tb');
    for (let i = 1; i < n; i++) { const a = -len / 2 + len * i / n; bar(a - 0.014, a + 0.014, y0 + 0.09, y1 - 0.05, 'tb'); }
    return;
  }
  if (thin) { dec_box(b, x0, x1, y0, y1, z0, z1, dec_k(col, 0.86), sk, look === 'glass' ? dec_k(col, 1.12) : col); return; }
  if (look === 'stone' || look === 'brick') {      // coursed masonry on the three faces the camera can see, and a coping in blocks
    const bk = look === 'brick', cap = Math.min(0.07, h * 0.3), cc = bk ? dec_ISTRIA : dec_k(col, 1.05), inn = 0.02, T = bk ? dec_BRICK : dec_ASHLAR, wc = dec_k(bk ? '#ffffff' : col, 0.93 + 0.07 * dec_h(sx, sz, 16));
    dec_box(b, x0 + inn, x1 - inn, y0, y1 - cap, z0 + inn, z1 - inn, dec_k(col, 0.9), 'tsew' + sk);
    dec_wall(b, x0 + inn, z1 - inn, x1 - inn, z1 - inn, y0, y1 - cap, T, wc, sx + sz * 0.37); dec_wall(b, x1 - inn, z1 - inn, x1 - inn, z0 + inn, y0, y1 - cap, T, dec_k(wc, 0.92), sx * 0.61 + sz); dec_wall(b, x0 + inn, z0 + inn, x0 + inn, z1 - inn, y0, y1 - cap, T, dec_k(wc, 0.92), sx * 0.43 - sz);
    const ax = w >= dp, len = ax ? w : dp, n = Math.max(1, Math.round(len / 0.62));
    for (let i = 0; i < n; i++) { const a = -len / 2 + len * i / n + (i ? 0.006 : 0), q = -len / 2 + len * (i + 1) / n - (i < n - 1 ? 0.006 : 0), k = 0.93 + 0.1 * dec_h(sx + i * 3, sz, 17), R = dec_sub(dec_T_STONE, sx + sz + i);
      if (ax) dec_slab(b, a, q, y1 - cap, y1, z0, z1, dec_k(cc, 0.9 * k), '', dec_k(cc, k), R); else dec_slab(b, x0, x1, y1 - cap, y1, a, q, dec_k(cc, 0.9 * k), '', dec_k(cc, k), R); }
    return;
  }
  if (look === 'marble' || look === 'gold') {
    const m = Math.min(0.07, h * 0.2), inn = Math.min(0.035, Math.min(w, dp) * 0.12);
    dec_box(b, x0, x1, y0, y0 + m, z0, z1, dec_k(col, 0.9), sk);
    dec_box(b, x0 + inn, x1 - inn, y0 + m, y1 - m, z0 + inn, z1 - inn, dec_k(col, 0.95), 'tb');
    if (look === 'marble') dec_slab(b, x0, x1, y1 - m, y1, z0, z1, dec_k(col, 0.93), '', col, dec_sub(dec_T_STONE, sx + sz, 0.9)); else dec_box(b, x0, x1, y1 - m, y1, z0, z1, dec_k(col, 0.93), '', col);
    if (w > 0.7 && h > 0.45) dec_quad(b, [x0 + inn + 0.1, y0 + m + 0.07, z1 - inn + 0.004], [x1 - inn - 0.1, y0 + m + 0.07, z1 - inn + 0.004], [x1 - inn - 0.1, y1 - m - 0.07, z1 - inn + 0.004], [x0 + inn + 0.1, y1 - m - 0.07, z1 - inn + 0.004], dec_k(col, look === 'gold' ? 0.8 : 0.88));
    return;
  }
  if (look === 'tile') {
    dec_box(b, x0, x1, y0, y1 - 0.01, z0, z1, dec_k(col, 0.8), 't' + sk);
    const rows = Math.max(1, Math.min(12, Math.round(dp / 0.3))), cols = Math.max(1, Math.min(12, Math.round(w / 0.45)));
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) dec_quad(b, [x0 + w * q / cols, y1, z0 + dp * r / rows], [x0 + w * q / cols, y1, z0 + dp * (r + 1) / rows], [x0 + w * (q + 1) / cols, y1, z0 + dp * (r + 1) / rows], [x0 + w * (q + 1) / cols, y1, z0 + dp * r / rows], dec_k(col, 0.86 + 0.26 * dec_h(sx + q, sz + r, 15)));
    return;
  }
  if (look === 'glass') {
    dec_box(b, x0, x1, y0, y1 - 0.012, z0, z1, dec_k(col, 0.9), sk, dec_k(col, 1.12)); const f = '#e9e4d8', t = 0.04;
    dec_box(b, x0, x1, y1 - 0.02, y1, z0, z0 + t, f, 'b'); dec_box(b, x0, x1, y1 - 0.02, y1, z1 - t, z1, f, 'b'); dec_box(b, x0, x0 + t, y1 - 0.02, y1, z0, z1, f, 'b'); dec_box(b, x1 - t, x1, y1 - 0.02, y1, z0, z1, f, 'b');
    if (w > 0.8) dec_box(b, -t / 2, t / 2, y1 - 0.02, y1, z0, z1, f, 'b');
    return;
  }
  dec_box(b, x0, x1, y0, y1, z0, z1, dec_k(col, 0.92), sk, dec_k(col, 1.04));
}
// the visible object for one solid box. Must be centred on the origin (the engine places it at the box centre and moves it with the solid).
function solidLook(d, y0) {
  const w = d.x1 - d.x0, h = d.y1 - y0, dp = d.z1 - d.z0;
  if (dec_mode === 'bridge') return new THREE.Object3D();                 // the whole bridge is drawn by dec_bridge
  if (dec_open && y0 <= 0.001 && h > 0.12 && !(d.name && dec_dyn[d.name]) && !(d.look || '').startsWith('awning') && !inWater((d.x0 + d.x1) / 2, (d.z0 + d.z1) / 2)) dec_drect(d.x0, d.x1, d.z0, d.z1, Math.min(0.4, 0.14 + h * 0.22), dec_mode === 'bench' ? dec_AO2 : dec_AO);
  if ((d.look || 'stone') === 'hedge') return foliageHedge(d, w, h, dp);   // foliage part
  if (dec_open && d.batch !== false && d.cast !== false && !(d.name && dec_dyn[d.name])) {
    dec_solid(dec_at(dec_S, (d.x0 + d.x1) / 2, (y0 + d.y1) / 2, (d.z0 + d.z1) / 2), d, w, h, dp);
    return new THREE.Object3D();
  }
  const b = dec_buf(); dec_solid(b, d, w, h, dp);
  return dec_mesh(b, dec_tx, d.cast !== false);
}

/* ---------- washing ---------- */
function washLine(a, b, n) {
  const B = dec_buf(), sw = [], dir = b.clone().sub(a), len = Math.hypot(dir.x, dir.z) || 1, ux = dir.x / len, uz = dir.z / len, px = -uz, pz = ux, seed = a.x * 3 + a.z * 5 + b.x;
  const at = k => { const p = a.clone().lerp(b, k); p.y -= Math.sin(k * Math.PI) * 0.25; return p; };
  let drop = 0, ph = 0;
  const mark = () => { while (sw.length < B.p.length / 3 * 4) sw.push(px, pz, drop, ph); };
  for (let i = 0; i < 6; i++) { const p = at(i / 6), q = at((i + 1) / 6); dec_rod(B, p.x, p.y, p.z, q.x, q.y, q.z, 0.012, '#efe6d2', 3); }
  mark();
  const cols = ['#f6f1e7', '#f6f1e7', '#d9604a', '#e9c46a', '#5c8fb3', '#f1ece0', '#8fb38a', '#e7a0a0', '#f6f1e7', '#7f9fc0', '#c98a5a'];
  // a flat piece hanging from the line: s along the line, t below it
  let o = null, col = null;
  const V = (s, t) => { drop = t; return [o.x + ux * s, o.y - t, o.z + uz * s]; };
  const Q = (s0, t0, s1, t1, c) => {      // in vertical strips that zigzag a little out of the plane, deeper towards the hem
    const n = Math.max(1, Math.round((s1 - s0) / 0.075)), cc = dec_c(c || col), F = (j, t) => (n < 2 ? 0 : (j % 2 ? 0.017 : -0.017) * Math.min(1, t * 5));
    for (let k = 0; k < n; k++) { const sa = s0 + (s1 - s0) * k / n, sb = s0 + (s1 - s0) * (k + 1) / n, P = [[sa, t0, k], [sb, t0, k + 1], [sb, t1, k + 1], [sa, t1, k]].map(q => { const v = V(q[0], q[1]), f = F(q[2], q[1]); return [v[0] + px * f, v[1], v[2] + pz * f, q[1]]; }), ck = k % 2 ? dec_k(cc, 0.93) : cc;
      for (const i of [0, 1, 2, 0, 2, 3]) { dec_v(B, P[i][0], P[i][1], P[i][2], ck); sw.push(px, pz, P[i][3], ph); } }
  };
  for (let i = 0; i < n; i++) {
    const k = (i + 0.7 + (dec_h(seed, i, 21) - 0.5) * 0.3) / (n + 0.4), kind = (dec_h(seed, i, 22) * 6) | 0, s = 0.9 + 0.25 * dec_h(seed, i, 23);
    o = at(k); ph = dec_h(seed, i, 24) * 6.28; col = cols[(dec_h(seed, i, 25) * cols.length) | 0]; const dk = dec_k(col, 0.82);
    Q(-0.03, -0.03, 0.0, 0.05, '#8a6a44');
    if (kind === 0) { Q(-0.19 * s, 0.02, 0.19 * s, 0.5 * s); Q(-0.31 * s, 0.03, -0.19 * s, 0.24 * s, dk); Q(0.19 * s, 0.03, 0.31 * s, 0.24 * s, dk); Q(-0.06 * s, 0.02, 0.06 * s, 0.07 * s, dk); }   // shirt
    else if (kind === 1) { Q(-0.17 * s, 0.01, 0.17 * s, 0.16 * s); Q(-0.17 * s, 0.16 * s, -0.02 * s, 0.62 * s); Q(0.02 * s, 0.16 * s, 0.17 * s, 0.62 * s); }                                   // trousers
    else if (kind === 2) { Q(-0.36 * s, 0.01, 0.36 * s, 0.6 * s); Q(-0.36 * s, 0.5 * s, 0.36 * s, 0.54 * s, dk); }                                                                                 // sheet
    else if (kind === 3) { Q(-0.15 * s, 0.01, 0.15 * s, 0.5 * s); Q(-0.15 * s, 0.1 * s, 0.15 * s, 0.15 * s, dk); Q(-0.15 * s, 0.38 * s, 0.15 * s, 0.43 * s, dk); }                               // towel
    else if (kind === 4) { for (const q of [-0.1, 0.08]) { Q(q * s, 0.01, (q + 0.07) * s, 0.24 * s); Q(q * s, 0.2 * s, (q + 0.15) * s, 0.27 * s); } }                                            // socks
    else { Q(-0.13 * s, 0.01, 0.13 * s, 0.2 * s); Q(-0.19 * s, 0.2 * s, 0.19 * s, 0.4 * s); Q(-0.25 * s, 0.4 * s, 0.25 * s, 0.6 * s, dk); }                                                      // dress
  }
  const m = dec_mesh(B, dec_washMat); m.geometry.setAttribute('dec_sw', new THREE.BufferAttribute(new Float32Array(sw), 4)); m.receiveShadow = false; levelGroup.add(m);
}

/* ---------- boats ---------- */
// a lofted hull in the builder's frame: bow at -z, stern at +z, the deck the cat stands on at y = 0. Returns its stations.
function dec_hull(b, o) {
  const L2 = o.len / 2, bw = o.beam / 2, N = 10, st = [];
  for (let i = 0; i <= N; i++) {
    const t = -Math.cos(Math.PI * i / N), a = Math.abs(t), e = Math.max(0, (a - 0.5) / 0.5);
    const hw = Math.max(0.03, bw * Math.pow(Math.max(0, 1 - Math.pow(a, o.fine)), o.full)), g = o.gun + (t < 0 ? o.bow : o.stern) * Math.pow(e, 2.3);
    st.push({ z: t * L2, hw, g, kl: -0.5 + (0.5 + g - 0.08) * Math.pow(a, 6), a, hi: Math.max(0.012, hw - Math.min(0.05, hw * 0.45)) });
  }
  for (let i = 0; i < N; i++) {
    const s = st[i], q = st[i + 1], cov = (s.a + q.a) / 2 >= o.open, cs = s.kl + (s.g - s.kl) * 0.3, cq = q.kl + (q.g - q.kl) * 0.3;
    for (const m of [1, -1]) {
      const F = (A, B, C, D, c) => m > 0 ? dec_quad(b, A, B, C, D, c) : dec_quad(b, [-D[0], D[1], D[2]], [-C[0], C[1], C[2]], [-B[0], B[1], B[2]], [-A[0], A[1], A[2]], c);
      if (o.shine) { const M2 = (S, k) => [S.hw * (0.72 + 0.28 * k), (S === s ? cs : cq) + (S.g - (S === s ? cs : cq)) * k, S.z]; F(M2(q, 0), M2(s, 0), M2(s, 0.5), M2(q, 0.5), o.col); F(M2(q, 0.5), M2(s, 0.5), M2(s, 0.74), M2(q, 0.74), o.shine); F(M2(q, 0.74), M2(s, 0.74), M2(s, 1), M2(q, 1), dec_mix(o.col, o.shine, 0.3)); }
      else F([q.hw * 0.72, cq, q.z], [s.hw * 0.72, cs, s.z], [s.hw, s.g, s.z], [q.hw, q.g, q.z], o.col);
      F([0, q.kl, q.z], [0, s.kl, s.z], [s.hw * 0.72, cs, s.z], [q.hw * 0.72, cq, q.z], dec_k(o.col, 0.8));
      F([s.hi, s.g, s.z], [s.hi, s.g, q.z].map((v, k) => k === 0 ? q.hi : k === 1 ? q.g : v), [q.hw, q.g, q.z], [s.hw, s.g, s.z], o.rim);
      if (cov) F([0, s.g + 0.03, s.z], [0, q.g + 0.03, q.z], [q.hi, q.g, q.z], [s.hi, s.g, s.z], o.deck);
      else { F([s.hi, 0, s.z], [q.hi, 0, q.z], [q.hi, q.g, q.z], [s.hi, s.g, s.z], o.inner); F([0, 0, s.z], [0, 0, q.z], [q.hi, 0, q.z], [s.hi, 0, s.z], typeof o.floor === 'function' ? o.floor(i) : o.floor); }
    }
    if (i > 0) { const p = st[i - 1], pc = (p.a + s.a) / 2 >= o.open; if (pc !== cov) dec_quad(b, [-s.hi, 0, s.z], [s.hi, 0, s.z], [s.hi, s.g + 0.02, s.z], [-s.hi, s.g + 0.02, s.z], o.deck); }
  }
  return st;
}
// loose floorboards laid along the bottom of an open boat, between z0 and z1
function dec_boards(b, st, z0, z1, col, seed) {
  const hw = Math.min(dec_hwAt(st, z0), dec_hwAt(st, z1)) - 0.015, n = Math.max(2, Math.round(hw * 2 / 0.11));
  for (let i = 0; i < n; i++) { const xa = -hw + hw * 2 * i / n + 0.006, xb = -hw + hw * 2 * (i + 1) / n - 0.006, e = 0.06 * dec_h(seed, i, 34); dec_tq(b, [xa, 0.007, z0 + e], [xa, 0.007, z1 - e], [xb, 0.007, z1 - e], [xb, 0.007, z0 + e], dec_k(col, 0.86 + 0.24 * dec_h(seed + i, 2, 35)), dec_h(seed, i, 39), dec_GRAIN.v0, dec_h(seed, i, 39) + (z1 - z0) / 2.5, dec_GRAIN.v1); }
}
// a tarpaulin folded flat on the boards, and a coil of rope: nothing here stands proud of the deck the cat walks on
function dec_flatCargo(b, st, z0, z1, seed) {
  const hw = Math.min(dec_hwAt(st, z0), dec_hwAt(st, z1)) - 0.05, tc = ['#6f8a7a', '#7a8fa8', '#a89a72', '#8a6a5a'][(dec_h(seed, 3, 36) * 4) | 0], zm = z0 + (z1 - z0) * 0.62, sd = dec_h(seed, 4, 37) < 0.5 ? -1 : 1;
  dec_tqr(b, [-hw, 0.016, zm], [-hw, 0.016, z1], [hw, 0.016, z1], [hw, 0.016, zm], tc, dec_T_TARP); dec_tqr(b, [-hw + 0.03, 0.026, zm + (z1 - zm) * 0.45], [-hw + 0.03, 0.026, z1 - 0.02], [hw - 0.05, 0.026, z1 - 0.02], [hw - 0.05, 0.026, zm + (z1 - zm) * 0.45], dec_k(tc, 1.1), dec_sub(dec_T_TARP, seed, 0.7));
  dec_rod(b, -hw, 0.03, zm, hw, 0.03, zm, 0.018, dec_k(tc, 0.85), 4);
  dec_lathe(b, [[0.15, 0.008], [0.15, 0.035, '#a8935f'], [0.13, 0.04, '#b8a276']], 8, { x: sd * (hw - 0.17), z: z0 + 0.2 }); dec_disc(b, sd * (hw - 0.17), 0.04, z0 + 0.2, 0.13, 0.13, 8, '#f2e6c8', dec_T_COIL, seed);
}
const dec_hwAt = (st, z) => { for (let i = 0; i < st.length - 1; i++) if (z <= st[i + 1].z) { const k = (z - st[i].z) / (st[i + 1].z - st[i].z); return st[i].hi + (st[i + 1].hi - st[i].hi) * k; } return 0.03; };
// a gondola for a walkable deck of half length hl: black, curved up at both ends, the comb-shaped iron at the prow
function dec_gondola(b, hl, col) {
  const len = hl * 2 / 0.8, L2 = len / 2, iron = '#c9ccd2', red = '#9c2f2c';
  const st = dec_hull(b, { len, beam: 1.02, gun: 0.1, bow: 0.62, stern: 0.46, fine: 2.7, full: 0.72, open: 0.8, col: col || '#1f1e22', shine: dec_mix(col || '#1f1e22', '#9aa6c0', 0.4), rim: '#4a4038', deck: '#2a282c', inner: '#2e2a28', floor: i => i % 2 ? '#3a3230' : '#433a36' });
  dec_boards(b, st, -hl * 0.78, hl * 0.78, '#4a3e38', hl);
  const zb = -L2, gb = 0.72;
  dec_box(b, -0.02, 0.02, gb - 0.3, gb + 0.3, zb - 0.05, zb + 0.05, iron); dec_box(b, -0.022, 0.022, gb + 0.2, gb + 0.38, zb - 0.2, zb + 0.03, iron); dec_box(b, -0.02, 0.02, gb + 0.1, gb + 0.22, zb - 0.26, zb - 0.16, iron);
  for (let i = 0; i < 5; i++) dec_box(b, -0.018, 0.018, gb - 0.27 + i * 0.075, gb - 0.23 + i * 0.075, zb - 0.19, zb - 0.04, iron);
  dec_box(b, -0.018, 0.018, gb - 0.06, gb - 0.02, zb + 0.04, zb + 0.15, iron);
  const gs = 0.56; dec_box(b, -0.02, 0.02, gs - 0.12, gs + 0.14, L2 - 0.05, L2 + 0.04, iron); dec_box(b, -0.02, 0.02, gs + 0.08, gs + 0.16, L2 - 0.15, L2 - 0.03, iron);
  const zs = hl * 0.02, hi = dec_hwAt(st, zs) - 0.03;                 // the seat: a red cushion and a low back
  dec_box(b, -hi, hi, 0, 0.035, zs - hl * 0.34, zs, red, 'b', '#b23a34');
  dec_box(b, -hi, hi, 0, 0.24, zs, zs + 0.05, '#2a2628', 'b', dec_GOLD); dec_quad(b, [-hi + 0.03, 0.04, zs - 0.003], [hi - 0.03, 0.04, zs - 0.003], [hi - 0.03, 0.21, zs - 0.003], [-hi + 0.03, 0.21, zs - 0.003], red);
  for (const m of [-1, 1]) dec_blob(b, m * (dec_hwAt(st, -hl * 0.2) + 0.025), 0.14, -hl * 0.2, 0.03, 0.045, 0.05, dec_GOLD, -1);
  { const c0 = zs - hl * 0.36, c1 = zs - hl * 0.72, cw = Math.min(hi, dec_hwAt(st, c1)) - 0.05;      // a strip of carpet and two little side chairs
    dec_quad(b, [-cw, 0.011, c1], [-cw, 0.011, c0], [cw, 0.011, c0], [cw, 0.011, c1], dec_GOLD); dec_quad(b, [-cw + 0.03, 0.014, c1 + 0.03], [-cw + 0.03, 0.014, c0 - 0.03], [cw - 0.03, 0.014, c0 - 0.03], [cw - 0.03, 0.014, c1 + 0.03], '#7a2430');
    for (const m of [-1, 1]) { const sxx = m * (cw - 0.08), sz2 = (c0 + c1) / 2; dec_box(b, sxx - 0.085, sxx + 0.085, 0.014, 0.1, sz2 - 0.085, sz2 + 0.085, '#26242a', 'b', '#b23a34'); dec_box(b, sxx + m * 0.07, sxx + m * 0.09, 0.1, 0.22, sz2 - 0.085, sz2 + 0.085, '#26242a', 'b', dec_GOLD); } }
  for (const m of [-1, 1]) { const zz = -L2 * 0.9, g2 = st[1].g + 0.04; dec_quad(b, [0, g2, zz - 0.12], [m * 0.05, g2, zz], [0, g2, zz + 0.2], [m * 0.012, g2, zz], dec_GOLD); }
  const zf = hl * 0.52, xf = dec_hwAt(st, zf) + 0.01;                 // the oar rest
  dec_box(b, xf - 0.025, xf + 0.025, 0.08, 0.36, zf - 0.03, zf + 0.03, '#6b4a30', 'b'); dec_box(b, xf - 0.03, xf + 0.05, 0.36, 0.43, zf - 0.07, zf + 0.05, '#7a5536');
  return st;
}
const dec_boatCols = ['#3d5a6b', '#5a4632', '#2f4f44', '#7a2f2a', '#28262a', '#6b5a3a', '#34506b'];
// a plain work boat
function dec_sandolo(b, len, col, seed) {
  const L2 = len / 2, wd = '#a9825a';
  const st = dec_hull(b, { len, beam: 1.04, gun: 0.085, bow: 0.3, stern: 0.13, fine: 2.9, full: 0.62, open: 0.84, col, rim: dec_mix(col, '#e8dcc0', 0.45), deck: dec_mix(col, '#c8b48a', 0.3), inner: dec_k(wd, 0.7), floor: i => dec_k(wd, 0.86 + 0.2 * dec_h(seed, i, 31)) });
  dec_boards(b, st, -L2 * 0.8, L2 * 0.8, wd, seed); dec_flatCargo(b, st, -L2 * 0.28, L2 * 0.78, seed);
  { const sq = Math.min(0.1, L2 * 0.045), zc = L2 * 0.86, gc = 0.18; dec_crate(b, -sq, sq, gc, gc + 0.17, zc, zc + sq * 2, seed, 'sewt'); dec_blob(b, 0, gc + 0.175, zc + sq, 0.07, 0.035, 0.07, ['#e8892b', '#6f9a4a', '#c8402f'][(dec_h(seed, 5, 38) * 3) | 0], 0, 0.3, seed); }
  const zt = -L2 * 0.36, ht = dec_hwAt(st, zt); dec_box(b, -ht, ht, 0.0, 0.05, zt - 0.09, zt + 0.09, dec_k(wd, 0.75), 'b', dec_k(wd, 1.05));
  const xo = (dec_h(seed, 2, 32) < 0.5 ? -1 : 1) * 0.27;
  dec_rod(b, xo, 0.03, -L2 * 0.2, xo * 0.9, 0.03, L2 * 0.62, 0.016, '#c9a877', 4); dec_box(b, xo * 0.9 - 0.045, xo * 0.9 + 0.045, 0.012, 0.03, L2 * 0.5, L2 * 0.68, '#b5483a', 'b');
  const s9 = st[1]; dec_lathe(b, [[0.1, s9.g + 0.04], [0.1, s9.g + 0.08, '#c9b48a'], [0.045, s9.g + 0.08, '#b8a276'], [0.045, s9.g + 0.04, '#a8935f']], 6, { z: -L2 * 0.86 });
  return st;
}
// a broad, blunt barge for a deck of half extents hw x hl
function dec_barge(b, hw, hl, col) {
  const len = hl * 2 * 1.13, L2 = len / 2, wd = '#9a7850';
  const st = dec_hull(b, { len, beam: hw * 2 * 1.14, gun: 0.07, bow: 0.16, stern: 0.09, fine: 7, full: 0.5, open: 0.9, col: col || '#5a4632', rim: '#c8b48a', deck: '#7a6040', inner: '#6b5236', floor: i => dec_k(wd, 0.88 + 0.18 * dec_h(i, 3, 33)) });
  for (const m of [-1, 1]) dec_lathe(b, [[0.05, st[1].g + 0.02], [0.05, st[1].g + 0.16, dec_IRON], [0.065, st[1].g + 0.19, dec_IRON]], 5, { x: m * hw * 0.35, z: -L2 * 0.93, top: dec_IRON });
  dec_boards(b, st, -hl * 0.97, hl * 0.97, wd, hl * 7 + hw); dec_flatCargo(b, st, hl * 0.2, hl * 0.95, hl * 3 + hw);
  return st;
}
function boatHull(len, parent, col, style) {
  const g = new THREE.Group(), b = dec_buf(), seed = len * 13 + (parent ? 1 : 0);
  if (style === 'gondola' || (!style && !col)) dec_gondola(b, len * 0.4, col); else if (style === 'barge') dec_barge(b, 0.6, len * 0.42, col); else dec_sandolo(b, len, col || dec_boatCols[0], seed);
  g.add(dec_mesh(b, (style === 'gondola' || (!style && !col)) ? dec_gloss : dec_tx)); (parent || levelGroup).add(g); return g;
}

/* ---------- street furniture ---------- */
const dec_STONE = '#d9d2c2';
function dec_wares(b, kind, cx, cz, tw, seed, low) {
  const H = k => dec_h(seed, k, 41), y = 0.84, td = 0.3;
  const tray = (c, rim) => { dec_box(b, cx - tw, cx + tw, y, y + 0.035, cz - td, cz + td, rim, 'b', c); };
  const ox = b.ox, oy = b.oy, oz = b.oz, at = (fx, fz, yaw) => dec_at(b, ox + fx, oy, oz + fz, yaw), back = () => dec_at(b, ox, oy, oz, 0);
  const card = (px, pz) => { dec_quad(b, [px - 0.045, y + 0.04, pz], [px + 0.045, y + 0.04, pz], [px + 0.045, y + 0.115, pz - 0.03], [px - 0.045, y + 0.115, pz - 0.03], '#f8f4e8'); dec_quad(b, [px - 0.028, y + 0.066, pz + 0.002], [px + 0.028, y + 0.066, pz + 0.002], [px + 0.028, y + 0.094, pz - 0.009], [px - 0.028, y + 0.094, pz - 0.009], '#4a4038'); };
  if (kind === 'fish') {            // fish on a bed of crushed ice
    dec_box(b, cx - tw, cx + tw, y, y + 0.045, cz - td, cz + td, '#8a6a48', 'tb'); dec_tqr(b, [cx - tw + 0.02, y + 0.045, cz + td - 0.02], [cx + tw - 0.02, y + 0.045, cz + td - 0.02], [cx + tw - 0.02, y + 0.045, cz - td + 0.02], [cx - tw + 0.02, y + 0.045, cz - td + 0.02], '#f4fafc', dec_sub(dec_T_ICE, seed, 0.8));
    for (let i = 0; i < 4; i++) dec_blob(b, cx + (H(i + 60) - 0.5) * tw * 1.7, y + 0.05, cz + (H(i + 64) - 0.5) * td * 1.7, 0.06, 0.025, 0.05, '#ffffff', -1, 0.3, seed + i);
    const n = low ? 3 : 5;
    for (let i = 0; i < n; i++) {
      const k = H(i + 20), c = k < 0.28 ? '#e09a8c' : k < 0.5 ? '#8f9fae' : '#b4bfc8', l = k < 0.28 ? 0.09 : 0.125;
      at(cx + (i - (n - 1) / 2) * tw * 1.6 / n, cz + (H(i + 9) - 0.5) * 0.2, (H(i) - 0.5) * 0.9);
      dec_blob(b, 0, y + 0.068, 0, 0.036, 0.022, l, c, -1); dec_quad(b, [-0.012, y + 0.091, -l * 0.7], [0.012, y + 0.091, -l * 0.7], [0.008, y + 0.089, l * 0.6], [-0.008, y + 0.089, l * 0.6], dec_k(c, 0.62));
      dec_tri(b, [0, y + 0.07, l * 0.8], [-0.05, y + 0.062, l * 1.3], [0.05, y + 0.062, l * 1.3], dec_k(c, 0.78)); dec_box(b, 0.014, 0.03, y + 0.078, y + 0.09, -l * 0.66, -l * 0.52, '#2b2a2e', 'b'); back();
    }
    if (!low) { for (const m of [-1, 1]) dec_blob(b, cx + m * tw * 0.78, y + 0.07, cz + td * 0.6, 0.035, 0.028, 0.035, '#f0d23c', -1); card(cx, cz + td - 0.01); }
  } else if (kind === 'meat' || kind === 'salumi' || kind === 'sausages') {     // cured meats on a board
    dec_box(b, cx - tw, cx + tw, y, y + 0.03, cz - td, cz + td, '#8a6a48', 'tb'); dec_tq(b, [cx - tw, y + 0.03, cz + td], [cx + tw, y + 0.03, cz + td], [cx + tw, y + 0.03, cz - td], [cx - tw, y + 0.03, cz - td], '#c9a87a', 0, dec_GRAIN.v0, tw / 2, dec_GRAIN.v1);
    const n = low ? 2 : 3;
    for (let i = 0; i < n; i++) { const c = ['#7a2c28', '#8f3a30', '#6b2a30'][i % 3], l = 0.14; at(cx - tw * 0.5 + i * 0.1, cz - 0.1 + i * 0.03, 0.5 + (H(i + 70) - 0.5) * 0.5); dec_rod(b, 0, y + 0.068, -l, 0, y + 0.068, l, 0.036, c, 5); for (const m of [-1, 1]) dec_lathe(b, [[0.036, 0], [0.0, 0.012, m < 0 ? '#e8b8a8' : dec_k(c, 0.8)]], 5, {}); for (let q = -1; q <= 1; q++) dec_box(b, -0.038, 0.038, y + 0.066, y + 0.106, q * 0.08 - 0.004, q * 0.08 + 0.004, '#e9dfc8', 'b'); back(); }
    for (let i = 0; i < 3; i++) dec_lathe(b, [[0.034, y + 0.03], [0.034, y + 0.038 + i * 0.004, '#f0e0d0']], 6, { x: cx + tw * 0.1 + i * 0.05, z: cz + 0.16 - i * 0.012, top: '#c05a4c' });
    if (!low) { dec_blob(b, cx + tw * 0.5, y + 0.1, cz - 0.08, 0.11, 0.07, 0.16, '#b5604a', 0, 0.12, seed); dec_rod(b, cx + tw * 0.5, y + 0.1, cz + 0.06, cx + tw * 0.52, y + 0.12, cz + 0.2, 0.018, '#efe6d2', 4); for (let i = 0; i < 4; i++) dec_blob(b, cx + tw * 0.2 + i * 0.062, y + 0.058, cz + td * 0.55 - (i % 2) * 0.03, 0.036, 0.028, 0.028, '#a8483a', -1); card(cx - tw * 0.4, cz + td - 0.01); }
  } else if (kind === 'fruit' || kind === 'veg') {
    const cols = kind === 'fruit' ? (cx < 0 ? ['#e8892b', '#ee9a35'] : ['#c8402f', '#e8cf3a', '#9cba3c']) : (cx < 0 ? ['#6f9a4a', '#88ad52', '#5c8540'] : ['#c8402f', '#7a3f6b', '#e08a35']);
    tray('#7a5536', '#9a7448'); const nx = Math.max(2, Math.round(tw * 2 / 0.13)), nz = low ? 2 : 4, r = Math.min(0.062, tw / nx * 0.95);
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) dec_blob(b, cx - tw + tw * 2 * (i + 0.5) / nx, y + 0.035 + r * 0.9, cz - td + (low ? 0.3 : 0) + td * 2 * (k + 0.5) / 4, r, r, r, cols[(H(i * 7 + k) * cols.length) | 0], -1);
    if (!low) for (let i = 0; i < nx - 1; i++) dec_blob(b, cx - tw + tw * 2 * (i + 1) / nx, y + 0.035 + r * 2.2, cz - 0.08, r, r, r, cols[(H(i + 50) * cols.length) | 0], -1);
    if (!low) { card(cx, cz + td - 0.01); for (let i = 0; i < 4; i++) { const lx = cx - tw + tw * 2 * H(i + 80), lz = cz - td + 0.1 + 0.4 * H(i + 84); dec_tri(b, [lx, y + 0.04 + r * 2, lz], [lx + 0.07, y + 0.05 + r * 2.4, lz + 0.03], [lx + 0.02, y + 0.045 + r * 2.2, lz + 0.08], '#5c8a3c'); } }
  } else if (kind === 'bread') {
    tray('#d9c9a0', '#9a7448'); const n = low ? 2 : 4;
    for (let i = 0; i < n; i++) dec_blob(b, cx - tw * 0.6 + tw * 1.2 * i / Math.max(1, n - 1), y + 0.085, cz - 0.08 + (i % 2) * 0.12, 0.085, 0.055, 0.13, i % 2 ? '#c98f4e' : '#b87a3c', 0);
    if (!low) for (let i = 0; i < 3; i++) dec_rod(b, cx - tw * 0.7 + i * 0.07, y + 0.07, cz + 0.12, cx - tw * 0.3 + i * 0.07, y + 0.1, cz + 0.29, 0.032, '#d9a860', 4);
  } else if (kind === 'cheese') {
    tray('#c9b48a', '#8a6a48'); const wheel = (x, z, yy, r) => dec_lathe(b, [[r, yy], [r, yy + 0.085, '#d9a93a']], 8, { x, z, top: '#f0d060' });
    wheel(cx - tw * 0.4, cz - 0.05, y + 0.035, 0.15); if (!low) { wheel(cx - tw * 0.4, cz - 0.05, y + 0.12, 0.12); wheel(cx + tw * 0.5, cz + 0.12, y + 0.035, 0.1); }
    if (!low) { dec_lathe(b, [[0.085, y + 0.035], [0.09, y + 0.1, '#5a3a2a'], [0.07, y + 0.11, '#6b4632']], 8, { x: cx + tw * 0.55, z: cz - 0.16, top: '#7a5238' }); dec_blob(b, cx - tw * 0.75, y + 0.075, cz + 0.2, 0.05, 0.04, 0.05, '#f6f2e6', 0); dec_blob(b, cx - tw * 0.45, y + 0.075, cz + 0.22, 0.05, 0.04, 0.05, '#f6f2e6', 0); card(cx + tw * 0.2, cz + td - 0.01); }
    dec_tri(b, [cx + tw * 0.1, y + 0.1, cz - 0.2], [cx + tw * 0.1, y + 0.1, cz - 0.02], [cx + tw * 0.8, y + 0.1, cz - 0.11], '#f4dc7a'); dec_quad(b, [cx + tw * 0.1, y + 0.035, cz - 0.02], [cx + tw * 0.8, y + 0.035, cz - 0.11], [cx + tw * 0.8, y + 0.1, cz - 0.11], [cx + tw * 0.1, y + 0.1, cz - 0.02], '#e8c855');
  } else if (kind === 'masks') {
    dec_box(b, cx - tw, cx + tw, y, y + 0.012, cz - td, cz + td, '#3a2a44', 'b'); const cols = ['#f4f0e8', dec_GOLD, '#c2452f', '#f4f0e8', '#2b2a2e', '#3b6a9a'], n = low ? 2 : 3;
    for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { const mx = cx - tw * 0.66 + tw * 1.32 * i / Math.max(1, n - 1), mz = cz - 0.12 + k * 0.24, c = cols[(i * 2 + k + (cx < 0 ? 0 : 3)) % 6];
      dec_blob(b, mx, y + 0.07 + k * 0.0, mz, 0.075, 0.05, 0.1, c, -1); dec_tri(b, [mx - 0.02, y + 0.1, mz - 0.07], [mx + 0.02, y + 0.1, mz - 0.07], [mx + 0.05, y + 0.2, mz - 0.14], cols[(i + k + 2) % 6]); }
  }
}
function dec_stall(b, d, w) {
  const A = dec_AW[d.stripe || 'red'] || dec_AW.red, hw = w / 2, wd = '#7a5536', seed = d.x * 5 + d.z * 3, cloth = d.cloth || '#efe7d4';
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) dec_box(b, sx * (hw - 0.1) - 0.035, sx * (hw - 0.1) + 0.035, 0, 0.78, sz * 0.36 - 0.035, sz * 0.36 + 0.035, wd, 'bt');
  dec_box(b, -hw, hw, 0.78, 0.84, -0.45, 0.45, wd, 't');
  dec_quad(b, [-hw, 0.84, -0.45], [-hw, 0.84, 0.36], [hw, 0.84, 0.36], [hw, 0.84, -0.45], cloth); dec_quad(b, [-hw, 0.84, 0.36], [-hw, 0.84, 0.45], [hw, 0.84, 0.45], [hw, 0.84, 0.36], A);
  const n = Math.max(5, Math.round(w / 0.25) | 1);
  dec_valance(b, -hw, 0.455, hw, 0.455, 0.84, n, 0.3, 0.09, i => dec_k(i % 2 ? dec_CREAM : A, 0.95));
  dec_valance(b, hw + 0.005, 0.45, hw + 0.005, -0.45, 0.84, 3, 0.2, 0.08, dec_k(A, 0.9)); dec_valance(b, -hw - 0.005, -0.45, -hw - 0.005, 0.45, 0.84, 3, 0.2, 0.08, dec_k(A, 0.9));
  dec_quad(b, [hw, 0.66, -0.455], [-hw, 0.66, -0.455], [-hw, 0.84, -0.455], [hw, 0.84, -0.455], dec_k(A, 0.85));
  // what is stored underneath
  const cxr = (dec_h(seed, 1, 42) < 0.5 ? -1 : 1) * hw * 0.42;
  dec_crate(b, cxr - 0.3, cxr + 0.3, 0, 0.4, -0.22, 0.34, seed, 'sew');
  dec_lathe(b, [[0.17, 0], [0.22, 0.2, '#b58a55'], [0.24, 0.34, '#c79a62'], [0.2, 0.34, '#8a6a44']], 7, { x: -cxr, z: 0.1, top: ({ fish: '#e6f0f2', fruit: '#e8892b', bread: '#c98f4e', cheese: '#f0d060', veg: '#6f9a4a', masks: '#f4f0e8', meat: '#8f3a30', salumi: '#8f3a30' })[d.wares] || '#d9c9a0' });
  if (d.wares && d.wares !== 'masks' && w >= 1.8) { dec_lathe(b, [[0.07, 0.84], [0.06, 0.86, '#b8963a'], [0.012, 0.87, dec_GOLD], [0.012, 1.02, '#c9a840'], [0.02, 1.03, dec_GOLD]], 5, { x: hw * 0.02, z: -0.2 }); dec_rod(b, hw * 0.02 - 0.13, 1.0, -0.2, hw * 0.02 + 0.13, 1.0, -0.2, 0.008, dec_GOLD, 3); for (const m of [-1, 1]) { dec_lathe(b, [[0.065, 0.9], [0.05, 0.885, '#d9b84a']], 6, { x: hw * 0.02 + m * 0.13, z: -0.2, bot: '#b8963a' }); dec_rod(b, hw * 0.02 + m * 0.13, 1.0, -0.2, hw * 0.02 + m * 0.13, 0.9, -0.2, 0.004, '#8a7a50', 3); } }
  if (d.wares) { const tw = Math.min(0.36, w * 0.17); dec_wares(b, d.wares, -hw * 0.6, 0, tw, seed, false); dec_wares(b, d.wares, hw * 0.64, 0, tw * 0.9, seed + 3, true); }
  if (d.canopy !== false) {
    for (const [px, pz] of [[-1, -1.8], [1, -1.8], [-1, -0.9], [1, -0.9]]) dec_rod(b, px * (hw + 0.25), 0, pz, px * (hw + 0.25), 2.04, pz, 0.032, '#6b4a30', 4);
    for (const px of [-1, 1]) dec_rod(b, px * (hw + 0.25), 1.98, -1.8, px * (hw + 0.25), 1.98, -0.9, 0.022, '#6b4a30', 4);
  }
}
function dec_lantern(x, y, z, s, lit) {
  const g = lit ? dec_E : dec_S, gc = lit ? [1.0, 0.82, 0.48] : dec_c('#fbeedd'), g2 = lit ? [1.0, 0.9, 0.62] : dec_c('#fff6e6');
  dec_lathe(dec_at(g, x, y, z), [[0.1 * s, 0], [0.2 * s, 0.27 * s, gc], [0.085 * s, 0.4 * s, g2]], 4, { rot: Math.PI / 4 });
  const b = dec_at(dec_S, x, y, z), q = 0.073 * s, t = 0.146 * s;
  for (const [mx, mz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { dec_rod(b, mx * q, 0, mz * q, mx * t, 0.27 * s, mz * t, 0.012, dec_IRON, 3); dec_rod(b, mx * t, 0.27 * s, mz * t, mx * 0.062 * s, 0.4 * s, mz * 0.062 * s, 0.01, dec_IRON, 3); }
  dec_lathe(b, [[0.045 * s, -0.06 * s], [0.12 * s, 0, dec_IRON]], 4, { rot: Math.PI / 4 });
  dec_lathe(b, [[0.1 * s, 0.39 * s], [0.11 * s, 0.42 * s, dec_IRON], [0.025 * s, 0.47 * s, '#44474c'], [0.04 * s, 0.51 * s, dec_GOLD], [0, 0.57 * s, dec_GOLD]], 4, { rot: Math.PI / 4 });
  if (lit) { dec_glow(x, y + 0.2 * s, z, 0.95 * s, [0.5, 0.33, 0.14], false); dec_glow(x, y + 0.2 * s, z, 0.34 * s, [0.6, 0.5, 0.3], false); }
}
function dec_lamp(d, h) {
  const x = d.x, z = d.z, c = '#2f3a36', c2 = '#3b4843', lit = d.lit === undefined ? dec_lamps : !!d.lit, arms = d.arms || 1, b = dec_at(dec_S, x, 0, z);
  dec_lathe(b, [[0.19, 0], [0.19, 0.07, c2], [0.11, 0.14, c], [0.095, 0.44, c2], [0.05, 0.54, c], [0.045, h * 0.5, c], [0.075, h * 0.5 + 0.04, c2], [0.036, h * 0.5 + 0.1, c], [0.03, h - 0.06, c]], 5);
  if (arms !== 2) dec_lantern(x, h + 0.01, z, 1, lit);
  if (arms > 1) for (const m of [-1, 1]) {
    dec_at(dec_S, x, 0, z); dec_rod(dec_S, 0, h - 0.62, 0, m * 0.3, h - 0.72, 0, 0.022, c, 4); dec_rod(dec_S, m * 0.3, h - 0.72, 0, m * 0.46, h - 0.5, 0, 0.022, c, 4);
    dec_lantern(x + m * 0.46, h - 0.46, z, 0.8, lit);
  }
  if (lit) { const wet = inWater(x, z); dec_glow(x, wet ? W.waterY + 0.03 : 0.04, z, wet ? 1.8 : 2.7, wet ? [0.26, 0.19, 0.09] : [0.44, 0.3, 0.13], true); }
}
function dec_striped(b, r0, r1, ya, yb, step, seg, ca, cb, wetTo) {
  const n = Math.max(2, Math.round((yb - ya) / step)), pts = [[r0, ya]], green = dec_c('#3c4a3a');
  for (let i = 1; i <= n; i++) { const y = ya + (yb - ya) * i / n, k = wetTo > ya ? clamp((wetTo - y) / (wetTo - ya), 0, 1) : 0; pts.push([r0 + (r1 - r0) * i / n, y, (j, q) => dec_k(dec_mix(dec_mix((((j + q) % 4) < 2) ? ca : cb, '#8a7a66', 0.3 * dec_h(j * 3 + r0 * 40, q * 5, 56)), green, k * 0.8), 1 - 0.25 * k)]); }
  dec_lathe(b, pts, seg, {}); return pts;
}
function dec_bridge(d, h, ax, n, sd, a0, a1) {
  const b = dec_at(dec_S, 0, 0, 0), c0 = ax ? d.z0 : d.x0, c1 = ax ? d.z1 : d.x1, cm = (c0 + c1) / 2, look = d.look || 'brick', seed = a0 * 3 + c0;
  const wall = look === 'brick' ? '#b5654a' : look === 'marble' ? '#e6e0d4' : '#cfc7b6', trim = dec_ISTRIA, tread = '#c2b9a8', o = 0.1;
  const P = p => ax ? [p[0], p[1], p[2]] : [p[2], p[1], p[0]];
  const Q = (A, B, C, D, c) => ax ? dec_quad(b, P(A), P(B), P(C), P(D), c) : dec_quad(b, P(D), P(C), P(B), P(A), c);
  const BX = (p0, p1, y0, y1, q0, q1, c, skip, ct) => ax ? dec_box(b, p0, p1, y0, y1, q0, q1, c, skip, ct) : dec_box(b, q0, q1, y0, y1, p0, p1, c, (skip || '').replace(/[nsew]/g, m => ({ w: 'n', e: 's', n: 'w', s: 'e' })[m]), ct);
  // a textured quad in bridge coordinates: u follows the span, v the height (brick or ashlar courses), or a tile for flat stones
  const TB = look === 'brick' ? dec_BRICK : dec_ASHLAR, wtint = look === 'brick' ? '#ffffff' : wall, uvW = p => [p[0] / TB.m, TB.v0 + (TB.v1 - TB.v0) * clamp((p[1] - W.waterY + 0.1) / TB.hm, 0, 1)];
  const TQ = (A, B, C, D, c, R) => { const V = ax ? [A, B, C, D] : [D, C, B, A], i = b.p.length / 3, U = R ? (ax ? [[R[0], R[1]], [R[2], R[1]], [R[2], R[3]], [R[0], R[3]]] : [[R[0], R[3]], [R[2], R[3]], [R[2], R[1]], [R[0], R[1]]]) : V.map(uvW); dec_quad(b, P(V[0]), P(V[1]), P(V[2]), P(V[3]), c); [0, 1, 2, 0, 2, 3].forEach((k, j) => b.t.push(i + j, U[k][0], U[k][1])); };
  const run = (n - 1) * sd, top = a => { const k = Math.floor(Math.min(a - a0, a1 - a) / sd + 1e-6); return k >= n - 1 ? h : (k + 1) * h / n; };
  // treads and risers, white nosings
  for (let i = 0; i < n - 1; i++) for (const e of [0, 1]) {
    const y = (i + 1) * h / n, yp = i * h / n, p0 = e ? a1 - (i + 1) * sd : a0 + i * sd, p1 = p0 + sd, nose = e ? p1 - 0.09 : p0, rest = e ? p0 : p0 + 0.09;
    Q([nose, y, c0 - o], [nose, y, c1 + o], [nose + 0.09, y, c1 + o], [nose + 0.09, y, c0 - o], trim); { const tk = 0.92 + 0.1 * dec_h(seed, i + e * 9, 51), wq = (c1 - c0 + o * 2) * 0.27, R = dec_sub(dec_T_STONE, seed + i * 3 + e, 0.5); for (const [q0, q1, kk] of [[c0 - o, c0 - o + wq, 0.9], [c0 - o + wq, c1 + o - wq, 1.07], [c1 + o - wq, c1 + o, 0.9]]) TQ([rest, y, q0], [rest, y, q1], [rest + sd - 0.09, y, q1], [rest + sd - 0.09, y, q0], dec_k(tread, tk * kk), R); }   // worn pale down the middle
    if (e) Q([p1, yp, c1 + o], [p1, yp, c0 - o], [p1, y, c0 - o], [p1, y, c1 + o], dec_k(tread, 0.86)); else Q([p0, yp, c0 - o], [p0, yp, c1 + o], [p0, y, c1 + o], [p0, y, c0 - o], dec_k(tread, 0.86));
  }
  // the deck: slabs across, a white stone band along each side and at each end
  const d0 = a0 + run, d1 = a1 - run, yr = (n - 1) * h / n, ns = Math.max(1, Math.round((d1 - d0) / 0.45));
  Q([d0, yr, c0 - o], [d0, yr, c1 + o], [d0, h, c1 + o], [d0, h, c0 - o], dec_k(tread, 0.86)); Q([d1, yr, c1 + o], [d1, yr, c0 - o], [d1, h, c0 - o], [d1, h, c1 + o], dec_k(tread, 0.86));
  for (let i = 0; i < ns; i++) { const p0 = d0 + (d1 - d0) * i / ns, p1 = d0 + (d1 - d0) * (i + 1) / ns, c = (i === 0 || i === ns - 1) ? trim : dec_k(tread, 0.92 + 0.14 * dec_h(seed + i, 2, 52));
    TQ([p0 + 0.006, h, c0 + 0.16], [p0 + 0.006, h, c1 - 0.16], [p1 - 0.006, h, c1 - 0.16], [p1 - 0.006, h, c0 + 0.16], c, dec_sub(dec_T_STONE, seed + i * 7, 0.6)); }
  Q([d0, h - 0.004, c0 + 0.16], [d0, h - 0.004, c1 - 0.16], [d1, h - 0.004, c1 - 0.16], [d1, h - 0.004, c0 + 0.16], dec_k(tread, 0.6));
  Q([d0, h, c0 - o], [d0, h, c0 + 0.16], [d1, h, c0 + 0.16], [d1, h, c0 - o], trim); Q([d0, h, c1 - 0.16], [d0, h, c1 + o], [d1, h, c1 + o], [d1, h, c1 - 0.16], trim);
  // the arch: over the water if there is any below
  let w0 = null, w1 = null;
  for (let a = a0; a <= a1; a += 0.05) if (ax ? inWater(a, cm) : inWater(cm, a)) { if (w0 === null) w0 = a; w1 = a; }
  if (w0 === null || w1 - w0 < 0.6) { w0 = d0 + 0.1; w1 = d1 - 0.1; } else { w0 -= 0.03; w1 += 0.08; }
  const am = (w0 + w1) / 2, ah = (w1 - w0) / 2, ys = W.waterY + 0.12, yc = h - 0.31, topMin = a => Math.min(top(a - 0.001), top(a + 0.001));
  const arcY = (a, grow) => { const u = (a - am) / (ah + (grow || 0)); return Math.abs(u) >= 1 ? ys : ys + (yc + (grow || 0) - ys) * Math.sqrt(1 - u * u); };
  const bot = a => (a > w0 && a < w1) ? Math.min(arcY(a), topMin(a) - 0.2) : ((ax ? inWater(a, cm) : inWater(cm, a)) ? W.waterY - 0.1 : 0);
  const cuts = [a0, a1, w0, w1]; for (let i = 1; i < n; i++) cuts.push(a0 + i * sd, a1 - i * sd); const NA = 12; for (let i = 1; i < NA; i++) cuts.push(am - ah * Math.cos(Math.PI * i / NA));
  cuts.sort((p, q) => p - q);
  for (let i = 0; i < cuts.length - 1; i++) {
    const p = cuts[i], q = cuts[i + 1]; if (q - p < 1e-4 || p < a0 - 1e-6 || q > a1 + 1e-6) continue;
    const m = (p + q) / 2, yt = top(m), bp = (m > w0 && m < w1) ? Math.min(arcY(p), yt - 0.2) : bot(m), bq = (m > w0 && m < w1) ? Math.min(arcY(q), yt - 0.2) : bot(m), c = dec_k(wtint, 0.92 + 0.1 * dec_h(seed + i, 3, 53));
    TQ([p, bp, c1 + o], [q, bq, c1 + o], [q, yt, c1 + o], [p, yt, c1 + o], c); TQ([q, bq, c0 - o], [p, bp, c0 - o], [p, yt, c0 - o], [q, yt, c0 - o], c);
    if (m > w0 && m < w1) {      // soffit, and the ring of white voussoirs on each face
      Q([p, bp, c0 - o], [q, bq, c0 - o], [q, bq, c1 + o], [p, bp, c1 + o], dec_k(wall, 0.62));
      const gp = Math.min(arcY(p, 0.14), yt - 0.05), gq = Math.min(arcY(q, 0.14), yt - 0.05), vc = dec_k(trim, 0.93 + 0.1 * dec_h(seed + i, 4, 54));
      if (gp > bp + 0.01 || gq > bq + 0.01) { Q([p, bp, c1 + o + 0.012], [q, bq, c1 + o + 0.012], [q, Math.max(gq, bq), c1 + o + 0.012], [p, Math.max(gp, bp), c1 + o + 0.012], vc); Q([q, bq, c0 - o - 0.012], [p, bp, c0 - o - 0.012], [p, Math.max(gp, bp), c0 - o - 0.012], [q, Math.max(gq, bq), c0 - o - 0.012], vc); }
    }
  }
  BX(am - 0.09, am + 0.09, yc - 0.03, Math.min(h - 0.02, yc + 0.24), c1 + o, c1 + o + 0.035, trim, 'n'); BX(am - 0.09, am + 0.09, yc - 0.03, Math.min(h - 0.02, yc + 0.24), c0 - o - 0.035, c0 - o, trim, 's');
  // low balustrades: a rail on little balusters, following the steps, with a pier at each end
  const rail = a => { const da = Math.min(a - a0, a1 - a); return (da >= run ? h : h / n + (h - h / n) * da / run) + 0.27; };
  for (const [q0, q1] of [[c0 - o, c0 + 0.05], [c1 - 0.05, c1 + o]]) {
    for (const [p, q] of [[a0, d0], [d0, d1], [d1, a1]]) {
      const yp = rail(p), yq = rail(q);
      Q([p, yp, q0], [p, yp, q1], [q, yq, q1], [q, yq, q0], trim); Q([p, yp - 0.06, q1], [q, yq - 0.06, q1], [q, yq, q1], [p, yp, q1], dec_k(trim, 0.9)); Q([q, yq - 0.06, q0], [p, yp - 0.06, q0], [p, yp, q0], [q, yq, q0], dec_k(trim, 0.9)); Q([p, yp - 0.06, q0], [q, yq - 0.06, q0], [q, yq - 0.06, q1], [p, yp - 0.06, q1], dec_k(trim, 0.8));
    }
    const nb = Math.max(2, Math.round((a1 - a0) / 0.24));
    for (let i = 0; i < nb; i++) { const a = a0 + (a1 - a0) * (i + 0.5) / nb; if (Math.abs(a - a0) < 0.2 || Math.abs(a - a1) < 0.2 || Math.abs(a - d0) < 0.12 || Math.abs(a - d1) < 0.12) continue; const yb = topMin(a), hb = rail(a) - 0.05 - yb, qm = (q0 + q1) / 2, tc = dec_k(trim, 0.9 + 0.1 * dec_h(a, q0, 55)); dec_lathe(b, [[0.03, yb], [0.047, yb + hb * 0.3, tc], [0.022, yb + hb * 0.72, dec_k(tc, 0.94)], [0.036, yb + hb, tc]], 4, { x: ax ? a : qm, z: ax ? qm : a, rot: Math.PI / 4 }); }
    for (const a of [a0 + 0.09, d0, d1, a1 - 0.09]) { const yt = rail(a) + 0.05, qm = (q0 + q1) / 2; BX(a - 0.09, a + 0.09, Math.max(0, topMin(a) - 0.25), yt, qm - 0.09, qm + 0.09, trim, 'b'); const cp = ax ? [a, yt + 0.05, qm] : [qm, yt + 0.05, a]; dec_blob(b, cp[0], cp[1], cp[2], 0.07, 0.06, 0.07, dec_k(trim, 1.02), -1); }
  }
}
// a bricola: three oak piles driven in together and hooped with iron, to mark the channel. Decoration only, standing in open water.
function dec_bricola(x, z) {
  const y0 = W.waterY - 0.05, hgt = 2.2 + 0.4 * dec_h(x, z, 57), oak = '#8c7a62', a0 = dec_h(x, z, 58) * 6;
  for (let i = 0; i < 3; i++) {
    const a = a0 + i * 2.094, dx = Math.cos(a) * 0.3, dz = Math.sin(a) * 0.3, h = hgt * (0.84 + 0.16 * dec_h(x + i, z, 59)), b = dec_at(dec_S, x + dx, y0, z + dz, 0, -0.68 * dx / h, -0.68 * dz / h), f = k => j => dec_k(oak, k * (0.84 + 0.26 * dec_h(j + i * 7, x + z, 60)));
    dec_lathe(b, [[0.115, 0], [0.11, 0.22, '#2c322b'], [0.108, 0.42, '#46553a'], [0.105, 0.56, '#6d7052'], [0.103, 0.66, '#a59c88'], [0.1, h * 0.55, f(1)], [0.096, h - 0.16, f(1.06)], [0.045, h, f(1.2)]], 6, { rot: a, top: '#b9a98c' });
  }
  dec_lathe(dec_at(dec_S, x, y0, z), [[0.245, hgt * 0.6], [0.245, hgt * 0.6 + 0.07, dec_IRON], [0.2, hgt * 0.6 + 0.07, '#4a4a50']], 8, { rot: a0 });
}
// ready-made street furniture. Each kind may add solids.
function buildDecor(d) {
  const k = d.kind, x = d.x, z = d.z, S = dec_S;
  if (k === 'well') {
    const b = dec_at(S, x, 0, z), st = '#e6dfcf', f = (s) => (j) => dec_k(st, s * (0.95 + 0.1 * dec_h(x + j, z, 61)));
    dec_lathe(b, [[0.98, 0], [0.97, 0.12, f(0.88)]], 8, { rot: Math.PI / 8, top: dec_k(st, 0.96) });
    dec_lathe(b, [[0.55, 0.12], [0.55, 0.2, f(0.9)], [0.46, 0.25, f(0.86)], [0.44, 0.5, f(0.98)], [0.52, 0.68, f(1.0)], [0.58, 0.72, f(1.03)], [0.58, 0.8, f(1.05)], [0.43, 0.8, f(0.98)]], 8, { rot: Math.PI / 8 });
    dec_lathe(b, [[0.44, 0.78], [0.44, 0.85, dec_IRON], [0.3, 0.85, '#3e4046'], [0.3, 0.85, dec_IRON]], 8, { rot: Math.PI / 8, top: '#46484e' });
    dec_box(b, -0.1, 0.1, 0.85, 0.862, -0.022, 0.022, '#585a60', 'b');
    for (let j = 0; j < 8; j++) {      // a carved panel on each face: an arch and a rosette, worn
      const a = Math.PI / 8 + (j + 0.5) * Math.PI / 4, nx = Math.cos(a), nz = Math.sin(a), tx = -nz * 0.15, tz = nx * 0.15, R = dec_T_PANEL, vm = R[1] + (R[3] - R[1]) * 0.56, pc = dec_k(st, 0.93 + 0.08 * dec_h(x + j, z, 60));
      const E = (y, ap, m) => [nx * (ap + 0.006) + tx * m, y, nz * (ap + 0.006) + tz * m];
      dec_tq(b, E(0.27, 0.42, 1), E(0.27, 0.42, -1), E(0.5, 0.4065, -1), E(0.5, 0.4065, 1), pc, R[0], R[1], R[2], vm); dec_tq(b, E(0.5, 0.4065, 1), E(0.5, 0.4065, -1), E(0.665, 0.474, -1), E(0.665, 0.474, 1), pc, R[0], vm, R[2], R[3]);
    }
    dec_dblob(x, z, 0.9, 1.5, dec_AO, 0.026, 8); if (dec_D) { for (let j = 0; j < 8; j++) { const a0 = Math.PI / 8 + j * Math.PI / 4, a1 = a0 + Math.PI / 4; dec_dq([x + Math.cos(a0) * 0.56, 0.124, z + Math.sin(a0) * 0.56], [x + Math.cos(a1) * 0.56, 0.124, z + Math.sin(a1) * 0.56], [x + Math.cos(a1) * 0.8, 0.124, z + Math.sin(a1) * 0.8], [x + Math.cos(a0) * 0.8, 0.124, z + Math.sin(a0) * 0.8], dec_AO2, dec_AO2, dec_ONE, dec_ONE); } }
    if (d.arch) { for (const m of [-1, 1]) dec_rod(b, m * 0.62, 0.12, 0, m * 0.62, 1.5, 0, 0.025, dec_IRON, 4); for (let i = 0; i < 6; i++) { const a0 = Math.PI * i / 6, a1 = Math.PI * (i + 1) / 6; dec_rod(b, Math.cos(a0) * 0.62, 1.5 + Math.sin(a0) * 0.5, 0, Math.cos(a1) * 0.62, 1.5 + Math.sin(a1) * 0.5, 0, 0.022, dec_IRON, 4); } dec_lathe(b, [[0.07, 1.78], [0.07, 1.86, dec_IRON]], 6, { top: dec_IRON, bot: dec_IRON }); dec_rod(b, 0.05, 1.8, 0, 0.05, 1.15, 0, 0.008, '#c9b48a', 3); dec_lathe(b, [[0.07, 1.0], [0.09, 1.15, '#8a6a44']], 6, { x: 0.05, bot: '#6b4a30' }); }
    makeSolid({ x0: x - 0.9, x1: x + 0.9, y1: 0.12, z0: z - 0.9, z1: z + 0.9, look: 'none', name: 'step' });
    makeSolid({ x0: x - 0.5, x1: x + 0.5, y1: 0.85, z0: z - 0.5, z1: z + 0.5, look: 'none', name: d.name || 'well' });
  } else if (k === 'barrel') {
    const b = dec_at(S, x, 0, z, dec_h(x, z, 62) * 3), base = d.color || ['#8a5d3a', '#7a5232', '#96683f'][(dec_h(x, z, 63) * 3) | 0], r = y => 0.265 + 0.065 * Math.sin(Math.PI * y / 0.8);
    const stave = j => dec_k(base, 0.88 + 0.22 * dec_h(x + j, z, 64)), hoop = '#3c3a3c', pts = [[r(0), 0]];
    for (const [y, c] of [[0.07, stave], [0.13, hoop], [0.37, stave], [0.43, hoop], [0.67, stave], [0.73, hoop], [0.8, stave]]) pts.push([r(y) + (c === hoop ? 0.012 : 0), y, c]);
    pts.push([r(0.8) - 0.03, 0.8, dec_k(base, 1.05)], [r(0.8) - 0.035, 0.778, dec_k(base, 0.6)]);
    dec_lathe(b, pts, 10, {}); dec_disc(b, 0, 0.778, 0, r(0.8) - 0.035, r(0.8) - 0.035, 10, dec_mix(base, '#c9a070', 0.45), dec_T_HEAD, dec_h(x, z, 59) * 6);
    dec_dblob(x, z, 0.26, 0.62, dec_AO, 0.026, 8);
    makeSolid({ x0: x - 0.3, x1: x + 0.3, y1: 0.8, z0: z - 0.3, z1: z + 0.3, look: 'none', name: d.name || 'barrel' });
  } else if (k === 'stall') {
    const w = d.w || 2, st = 'awning:' + (d.stripe || 'red');
    dec_stall(dec_at(S, x, 0, z), d, w);
    if (d.wares === 'fish') { dec_dblob(x, z + 0.5, 0.4, 1.5, [0.8, 0.8, 0.79], 0.026, 8, 0.8); for (let i = 0; i < 4; i++) { const px = x + (dec_h(x + i, z, 43) - 0.5) * (w + 0.6), pz = z + 0.75 + dec_h(x, z + i, 44) * 0.8, pr = 0.1 + 0.12 * dec_h(x + i, z + i, 45); dec_dblob(px, pz, pr * 1.3, pr * 1.3 + 0.3, [0.8, 0.81, 0.81], 0.026, 8, 0.62); dec_dblob(px, pz, pr, pr + 0.035, [0.6, 0.65, 0.7], 0.027, 8, 0.62); } }
    dec_drect(x - w / 2 + 0.1, x + w / 2 - 0.1, z - 0.35, z + 0.35, 0.45, dec_AO2);
    const s = addSolid(x - w / 2, x + w / 2, 0, 0.84, z - 0.45, z + 0.45, d.name || 'table'); s.mesh = null; s.bouncy = 0; s.npcPass = false;
    if (d.canopy !== false) {
      makeSolid({ x0: x - w / 2 - 0.3, x1: x + w / 2 + 0.3, y0: 2.02, y1: 2.1, z0: z - 1.85, z1: z - 0.85, look: st, name: (d.name || 'table') + 'Canopy', bouncy: d.bouncy || 0 });
    }
  } else if (k === 'lamp') {
    const h = d.h || 3.2; dec_lamp(d, h); if (!inWater(x, z)) dec_dblob(x, z, 0.18, 0.5, dec_AO, 0.026, 6);
    makeSolid({ x0: x - 0.15, x1: x + 0.15, y1: h + 0.1, z0: z - 0.15, z1: z + 0.15, look: 'none', name: 'lamp', tap: false });
  } else if (k === 'post') {            // mooring post: a perch only a cat can use
    const h = d.h === undefined ? 0.9 : d.h, b = dec_at(S, x, 0, z, dec_h(x, z, 65) * 3), col = d.color || '#c2452f', y0 = W.waterY - 0.04, wd = '#7d6b55';
    dec_striped(b, 0.205, 0.2, y0, h - 0.1, 0.16, 8, col, dec_CREAM, W.waterY + 0.3);
    dec_lathe(b, [[0.2, h - 0.1], [0.215, h - 0.08, dec_GOLD], [0.215, h - 0.05, dec_GOLD], [0.2, h - 0.04, wd], [0.17, h, dec_k(wd, 0.9)]], 8, { top: dec_k(wd, 1.1) });
    if (d.rope !== false && h - W.waterY > 0.7) { const yr = Math.max(W.waterY + 0.25, h - 0.42); dec_lathe(b, [[0.205, yr], [0.24, yr + 0.02, '#a8935f'], [0.24, yr + 0.09, '#c9b48a'], [0.205, yr + 0.11, '#b8a276']], 8); dec_rod(b, 0.2, yr + 0.02, 0.1, 0.27, W.waterY, 0.16, 0.018, '#b8a276', 3); }
    makeSolid({ x0: x - 0.22, x1: x + 0.22, y0: W.waterY - 0.4, y1: h, z0: z - 0.22, z1: z + 0.22, look: 'none', name: d.name || 'post', npcPass: true });
  } else if (k === 'pole') {            // tall thin mooring pole, decoration only
    const h = d.h || 2.6, y0 = W.waterY - 0.04, top = W.waterY + 0.6 + h, b = dec_at(S, x, y0, z, dec_h(x, z, 66) * 3, (dec_h(x, z, 67) - 0.5) * 0.06, (dec_h(x, z, 68) - 0.5) * 0.04), col = d.color || '#c2452f';
    dec_striped(b, 0.11, 0.085, 0, top - y0, 0.3, 6, col, dec_CREAM, 0.4);
    dec_lathe(b, [[0.085, top - y0], [0.12, top - y0 + 0.03, dec_GOLD], [0.1, top - y0 + 0.12, dec_GOLD], [0, top - y0 + 0.2, dec_k(dec_GOLD, 1.1)]], 6);
  } else if (k === 'boat') {            // moored boat: a floating step
    const len = d.len || 4.2, ax = d.axis === 'x', b = dec_buf(), flip = dec_h(x, z, 69) < 0.5 ? Math.PI : 0, col = d.color || dec_boatCols[(dec_h(x, z, 70) * dec_boatCols.length) | 0];
    if (d.style === 'gondola') { const sg = dec_gondola(b, len * 0.42, d.color), xo = dec_hwAt(sg, 0) - 0.05; dec_rod(b, xo, 0.05, -len * 0.3, xo + 0.02, 0.09, len * 0.34, 0.016, '#b08a5a', 4); dec_box(b, xo - 0.04, xo + 0.04, 0.03, 0.05, -len * 0.42, -len * 0.28, '#c2452f', 'b'); } else if (d.style === 'barge') dec_barge(b, 0.42, len * 0.42, col); else dec_sandolo(b, len, col, x * 3 + z);
    const g = new THREE.Group(); g.add(dec_mesh(b, d.style === 'gondola' ? dec_gloss : dec_tx)); g.position.set(x, W.waterY + 0.38, z); g.rotation.y = (ax ? Math.PI / 2 : 0) + flip; levelGroup.add(g);
    dec_bobs.push({ o: g, y: W.waterY + 0.38, ph: dec_h(x, z, 71) * 6.28, ax: ax ? 1 : 0 });
    makeSolid({ x0: x - (ax ? len * 0.42 : 0.42), x1: x + (ax ? len * 0.42 : 0.42), y0: W.waterY - 0.2, y1: W.waterY + 0.38, z0: z - (ax ? 0.42 : len * 0.42), z1: z + (ax ? 0.42 : len * 0.42), look: 'none', name: d.name || 'boat', npcPass: true });
  } else if (k === 'bridge') {          // stepped bridge. axis 'x': you cross walking east-west. Must overlap each bank by about 1 unit.
    const h = d.h || 1.0, ax = d.axis !== 'z', n = Math.ceil(h / 0.25), sd = 0.3, a0 = ax ? d.x0 : d.z0, a1 = ax ? d.x1 : d.z1, look = d.look || 'stone', name = d.name || 'bridge';
    const mk = (p0, p1, y0, y1) => makeSolid(ax ? { x0: p0, x1: p1, y0, y1, z0: d.z0, z1: d.z1, look, name, npcPass: false } : { x0: d.x0, x1: d.x1, y0, y1, z0: p0, z1: p1, look, name });
    dec_mode = 'bridge';
    for (let i = 0; i < n - 1; i++) { const y = (i + 1) * h / n; mk(a0 + i * sd, a0 + (i + 1) * sd, 0, y); mk(a1 - (i + 1) * sd, a1 - i * sd, 0, y); }
    mk(a0 + (n - 1) * sd, a1 - (n - 1) * sd, h - 0.24, h);
    dec_mode = null;
    dec_bridge(d, h, ax, n, sd, a0, a1);
  } else if (k === 'tree') {
    const th = d.h || 3.6; foliageTree(d, x, z, th);   // foliage part draws the tree; the trunk solid below is collision
    if (!inWater(x, z)) dec_dblob(x, z, 0.1, 0.55, dec_AO2, 0.026, 6);
    if (d.leaves !== false && dec_open) for (let i = 0; i < 14; i++) {      // a few fallen leaves
      const a = dec_h(x + i, z, 72) * 6.28, rr = 0.35 + 1.6 * dec_h(x, z + i, 73), lx = x + Math.cos(a) * rr, lz = z + Math.sin(a) * rr, q = 0.035 + 0.03 * dec_h(x + i, z + i, 74);
      if (!dec_isLand(lx, lz) || !dec_isLand(lx + 0.2, lz + 0.2) || !dec_isLand(lx - 0.2, lz - 0.2) || !dec_clear(lx - 0.15, lx + 0.15, lz - 0.15, lz + 0.15)) continue;
      const g = dec_at(dec_G, lx, 0, lz, a * 3); dec_quad(g, [-q * 1.5, 0.0145, 0], [0, 0.0145, q * 0.6], [q * 1.5, 0.0145, 0], [0, 0.0145, -q * 0.6], ['#b88a3a', '#a06a30', '#8f8a3c', '#c9a24a'][i % 4]);
    }
    if (d.pit !== false && dec_open && !inWater(x, z) && !(L.ground || []).some(p => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1)) {
      const g = dec_at(dec_G, x, 0, z); dec_box(g, -0.5, 0.5, 0, 0.02, -0.5, 0.5, dec_k(dec_ISTRIA, 0.9), 'b', dec_ISTRIA); dec_quad(g, [-0.36, 0.022, -0.36], [-0.36, 0.022, 0.36], [0.36, 0.022, 0.36], [0.36, 0.022, -0.36], '#6b5a44');
    }
    makeSolid({ x0: x - 0.15, x1: x + 0.15, y1: th * 0.4, z0: z - 0.15, z1: z + 0.15, look: 'none', name: 'tree', tap: false });
  } else if (k === 'washline') {
    if (CONFIG.look.washing) washLine(new THREE.Vector3(...d.a), new THREE.Vector3(...d.b), d.n || 5);
  } else if (k === 'chimney') {         // the Venetian kind: a shaft with a flared bell on top
    const h = (d.h || 0.9) * (0.9 + 0.25 * dec_h(x, z, 75)), b = dec_at(S, x, d.y || 0, z, dec_h(x, z, 76) * 2), c = d.color || ['#c98a6a', '#d9b08c', '#b9785a'][(dec_h(x, z, 77) * 3) | 0], wh = '#e9dfcd';
    dec_lathe(b, [[0.14, 0], [0.13, h * 0.55, c], [0.29, h * 0.86, wh], [0.29, h * 0.94, dec_k(wh, 0.93)], [0.2, h, '#b8583a']], 6, { top: '#3a2a22' });
  } else if (k === 'cafe') {            // round café table with two chairs
    const b = dec_at(S, x, 0, z), cc = d.color || ['#2f5d50', '#8a3b2e', '#3b5a7a', '#2f5d50'][(dec_h(x, z, 78) * 4) | 0];
    dec_lathe(b, [[0.21, 0], [0.2, 0.03, dec_IRON], [0.04, 0.08, dec_IRON], [0.035, 0.66, '#44464c'], [0.12, 0.7, dec_IRON]], 6);
    dec_lathe(b, [[0.4, 0.7], [0.43, 0.715, '#c9b48a'], [0.43, 0.75, '#b8a276']], 10, {}); dec_disc(b, 0, 0.75, 0, 0.43, 0.43, 10, '#f4efe4', dec_sub(dec_T_STONE, x + z, 0.9));
    for (const [cx, cz, fill] of [[0.17, -0.12, '#3a241a'], [-0.2, 0.08, '#4a2c1c']]) { dec_lathe(b, [[0.062, 0.752], [0.066, 0.758, '#f6f2ea']], 6, { x: cx, z: cz, top: '#fbf8f2' }); dec_lathe(b, [[0.022, 0.758], [0.034, 0.8, '#f6f2ea'], [0.028, 0.8, '#e6e0d4']], 6, { x: cx, z: cz, top: fill }); }
    dec_lathe(b, [[0.03, 0.752], [0.035, 0.8, '#b8c4c8'], [0.012, 0.81, '#d0d8da']], 5, { x: 0.02, z: 0.2, top: '#e8ecec' });
    dec_dblob(x, z, 0.2, 0.6, dec_AO2, 0.026, 8);
    makeSolid({ x0: x - 0.38, x1: x + 0.38, y1: 0.75, z0: z - 0.38, z1: z + 0.38, look: 'none', name: d.name || 'cafe' });
    for (const sx of [-1, 1]) {
      const cx = sx * 0.75, bx = sx * 0.93;
      dec_box(b, cx - 0.2, cx + 0.2, 0.375, 0.42, -0.2, 0.2, dec_k(cc, 0.85), '', '#dcc38c');
      for (const [lx, lz] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) dec_rod(b, cx + lx * 1.12, 0, lz * 1.12, cx + lx, 0.38, lz, 0.016, cc, 3);
      for (const lz of [-0.17, 0.17]) dec_rod(b, bx, 0.42, lz, bx + sx * 0.03, 0.9, lz, 0.016, cc, 3);
      dec_box(b, bx - 0.005, bx + 0.045 * 1 + (sx < 0 ? -0.04 : 0), 0.82, 0.9, -0.19, 0.19, cc); dec_box(b, bx - 0.002 + (sx < 0 ? -0.03 : 0), bx + 0.03 + (sx < 0 ? -0.03 : 0), 0.6, 0.66, -0.17, 0.17, cc);
      makeSolid({ x0: x + sx * 0.75 - 0.2, x1: x + sx * 0.75 + 0.2, y1: 0.42, z0: z - 0.2, z1: z + 0.2, look: 'none', name: 'chair' });
    }
  } else if (k === 'bench') {
    const ax = d.axis === 'z'; dec_mode = 'bench';
    makeSolid({ x0: x - (ax ? 0.25 : 0.9), x1: x + (ax ? 0.25 : 0.9), y1: 0.45, z0: z - (ax ? 0.9 : 0.25), z1: z + (ax ? 0.9 : 0.25), look: d.look || 'stone', name: d.name || 'bench' });
    dec_mode = null;
  } else if (k === 'fountain') {
    const b = dec_at(S, x, 0, z), st = '#e2dbcb', mb = '#efeae0', f = s => j => dec_k(st, s * (0.96 + 0.08 * dec_h(x + j, z, 79))), rot = Math.PI / 8;
    dec_lathe(b, [[1.34, 0], [1.34, 0.07, f(0.88)], [1.24, 0.09, f(0.95)], [1.2, 0.4, f(0.97)], [1.27, 0.45, f(1.02)], [1.27, 0.5, f(1.04)], [0.84, 0.5, f(1.0)], [0.84, 0.4, f(0.8)]], 8, { rot });
    dec_lathe(b, [[0.34, 0.38], [0.3, 0.52, mb], [0.17, 0.62, dec_k(mb, 0.95)], [0.15, 1.05, mb], [0.24, 1.16, dec_k(mb, 0.96)], [0.13, 1.27, mb], [0.2, 1.4, dec_k(mb, 0.94)], [0.5, 1.57, mb], [0.53, 1.64, dec_k(mb, 1.03)], [0.43, 1.64, mb], [0.41, 1.6, dec_k(mb, 0.85)]], 8, { rot });
    dec_lathe(b, [[0.07, 1.6], [0.05, 1.66, dec_k(mb, 0.9)]], 5, { top: mb }); dec_dblob(x, z, 1.3, 2.0, dec_AO, 0.026, 8); dec_dblob(x, z, 1.3, 2.6, [0.86, 0.87, 0.86], 0.026, 8);
    if (dec_open) for (let j = 0; j < 8; j++) {
      const a = rot + j * Math.PI / 4, a2 = a + Math.PI / 4, c = Math.cos(a), s = Math.sin(a), c2 = Math.cos(a2), s2 = Math.sin(a2);
      dec_wq([x + c2 * 0.3, 0.44, z + s2 * 0.3], [x + c2 * 0.84, 0.44, z + s2 * 0.84], [x + c * 0.84, 0.44, z + s * 0.84], [x + c * 0.3, 0.44, z + s * 0.3], 1, 0.35, 0.35, 1);
      dec_wq([x, 1.615, z], [x + c2 * 0.42, 1.615, z + s2 * 0.42], [x + c * 0.42, 1.615, z + s * 0.42], [x, 1.615, z], 1, 0.6, 0.6, 1);
      const am = a + Math.PI / 8, cm = Math.cos(am), sm = Math.sin(am), tx = -sm * 0.07, tz = cm * 0.07, r0 = 0.5, r1 = 0.6;
      const P = [[x + cm * r0 - tx, 1.6, z + sm * r0 - tz], [x + cm * r0 + tx, 1.6, z + sm * r0 + tz], [x + cm * r1 + tx, 0.45, z + sm * r1 + tz], [x + cm * r1 - tx, 0.45, z + sm * r1 - tz]], U = [[0, 2.4], [1, 2.4], [1, 0], [0, 0]];
      for (const i of [0, 1, 2, 0, 2, 3]) { dec_F.p.push(P[i][0], P[i][1], P[i][2]); dec_F.uv.push(U[i][0] + j * 0.37, U[i][1] + j * 0.21); }
    }
    makeSolid({ x0: x - 1.1, x1: x + 1.1, y1: 0.5, z0: z - 1.1, z1: z + 1.1, look: 'none', name: d.name || 'fountain' });
    makeSolid({ x0: x - 0.4, x1: x + 0.4, y1: 1.64, z0: z - 0.4, z1: z + 0.4, look: 'none', name: (d.name || 'fountain') + 'Top' });
  }
}

/* ---------- ground, quays, water ---------- */
function dec_patch(p, pi) {
  if (p.type === 'grass') foliageGrass(p);                                 // foliage part may add to a lawn
  const g = dec_at(dec_G, 0, 0, 0), y = 0.005 + Math.min(pi, 7) * 0.0008, w = p.x1 - p.x0, dp = p.z1 - p.z0, seed = p.x0 * 3 + p.z0;
  // v0.7: the cat must stay the darkest thing on any patch, so the two dark grounds (terracotta, 'dark') are a step lighter than they were,
  // tiles differ less from their neighbours, and a joint is a shade under the tile rather than a dark line
  const col = p.color || { grass: '#7d9a5a', stone: '#d8d0bf', terracotta: '#c88d6d', sand: '#d9c79a', dark: '#a29787', carpet: '#8b2f3a', wood: '#a07a50' }[p.type] || '#d8d0bf';
  const top = (x0, x1, z0, z1, c, yy) => dec_quad(g, [x0, yy || y, z0], [x0, yy || y, z1], [x1, yy || y, z1], [x1, yy || y, z0], c);
  if (p.type === 'wood') { const ax = w >= dp, n = Math.max(1, Math.min(80, Math.round((ax ? dp : w) / 0.26))); for (let i = 0; i < n; i++) { const c = dec_k(col, 0.93 + 0.12 * dec_h(seed, i, 81)); if (ax) top(p.x0, p.x1, p.z0 + dp * i / n + 0.008, p.z0 + dp * (i + 1) / n - 0.008, c); else top(p.x0 + w * i / n + 0.008, p.x0 + w * (i + 1) / n - 0.008, p.z0, p.z1, c); } top(p.x0, p.x1, p.z0, p.z1, dec_k(col, 0.7), y - 0.003); return; }
  if (p.type === 'carpet') { top(p.x0, p.x1, p.z0, p.z1, col); const e = Math.min(0.12, Math.min(w, dp) * 0.2); top(p.x0 + e, p.x1 - e, p.z0 + e, p.z1 - e, dec_GOLD, y + 0.002); top(p.x0 + e + 0.04, p.x1 - e - 0.04, p.z0 + e + 0.04, p.z1 - e - 0.04, dec_k(col, 1.12), y + 0.004); return; }
  const cell = p.type === 'terracotta' ? 0.5 : p.type === 'grass' ? 1.1 : 0.9, lim = p.type === 'grass' ? 260 : 620; let nx = Math.max(1, Math.round(w / cell)), nz = Math.max(1, Math.round(dp / cell));
  while (nx * nz > lim) { nx = Math.ceil(nx / 1.4); nz = Math.ceil(nz / 1.4); }
  const amp = p.type === 'grass' ? 0.14 : p.type === 'terracotta' ? 0.08 : p.type === 'sand' ? 0.035 : 0.045;
  if (p.type === 'grass') { for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) top(p.x0 + w * i / nx, p.x0 + w * (i + 1) / nx, p.z0 + dp * k / nz, p.z0 + dp * (k + 1) / nz, dec_k(col, 1 - amp / 2 + amp * dec_h(seed + i * 3, k * 5, 82))); }
  else {      // slabs or tiles in staggered courses, each with the grain of stone and a joint round it; sand is left unjointed
    const jt = p.type === 'sand' ? 0 : 0.007, f = p.type === 'terracotta' ? 0.35 : 0.6;
    if (jt) top(p.x0, p.x1, p.z0, p.z1, dec_k(col, 0.8), y - 0.002);
    for (let k = 0; k < nz; k++) for (let i = (k % 2 && jt ? -1 : 0); i < nx; i++) {
      const xa = Math.max(p.x0, p.x0 + w * (i + (k % 2 && jt ? 0.5 : 0)) / nx), xb = Math.min(p.x1, p.x0 + w * (i + 1 + (k % 2 && jt ? 0.5 : 0)) / nx), za = p.z0 + dp * k / nz, zb = p.z0 + dp * (k + 1) / nz; if (xb - xa < 0.03) continue;
      dec_tqr(g, [xa + jt, y, zb - jt], [xb - jt, y, zb - jt], [xb - jt, y, za + jt], [xa + jt, y, za + jt], dec_k(col, 1 - amp / 2 + amp * dec_h(seed + i * 3, k * 5, 82)), dec_sub(dec_T_STONE, seed + i * 7 + k * 13, f));
    }
  }
  if (false && p.type === 'grass') { /* flat tufts retired: the foliage part draws real ones, and these showed through paths laid over a lawn */ const n = Math.min(90, Math.round(w * dp / 3)); for (let i = 0; i < n; i++) { const tx = p.x0 + 0.2 + (w - 0.4) * dec_h(seed, i, 83), tz = p.z0 + 0.2 + (dp - 0.4) * dec_h(seed, i, 84), s = 0.1 + 0.12 * dec_h(seed, i, 85), q = dec_h(seed, i, 86); if (w < 0.6 || dp < 0.6) break;
    if (q < 0.3) top(tx - s * 0.3, tx + s * 0.3, tz - s * 0.3, tz + s * 0.3, q < 0.14 ? '#ece6cc' : '#e2cc62', 0.0125); else { const c = dec_k(col, q < 0.65 ? 0.94 : 1.07), r = s * 1.5; dec_quad(g, [tx - r, 0.0118, tz], [tx, 0.0118, tz + r * 0.6], [tx + r, 0.0118, tz], [tx, 0.0118, tz - r * 0.6], c); } } }
}
function buildGround() {
  dec_begin();
  const B = L.bounds, xs = new Set([B.x0, B.x1]), zs = new Set([B.z0, B.z1]), OUT = 40;
  for (const w of waters) { xs.add(clamp(w.x0, B.x0, B.x1)); xs.add(clamp(w.x1, B.x0, B.x1)); zs.add(clamp(w.z0, B.z0, B.z1)); zs.add(clamp(w.z1, B.z0, B.z1)); }
  const X = [B.x0 - OUT, ...[...xs].sort((a, b) => a - b), B.x1 + OUT], Z = [B.z0 - OUT, ...[...zs].sort((a, b) => a - b), B.z1 + OUT], pos = [], uv = [], nrm = [], col = [], idx = [];
  const NX = X.length - 1, NZ = Z.length - 1; waterOut.length = 0;
  const outer = (i, j) => i === 0 || j === 0 || i === NX - 1 || j === NZ - 1;
  const wet = (i, j) => i >= 0 && j >= 0 && i < NX && j < NZ && (outer(i, j) ? outWet((X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2) : inWater((X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2));
  const land = dec_isLand;
  const near = (x, z) => (land(x - 0.02, z - 0.02) || land(x + 0.02, z - 0.02) || land(x - 0.02, z + 0.02) || land(x + 0.02, z + 0.02)) ? 0 : 1;
  // how far dry land runs from (x, z) towards (nx, nz), up to max: decals must not hang out over a canal
  const reach = (x, z, nx, nz, max) => { let d = 0; while (d < max - 1e-6 && land(x + nx * (d + 0.2), z + nz * (d + 0.2))) d += 0.2; return Math.min(d, max); };
  // the paving is uneven in tone over a few metres: slow, slight noise on the vertex colours
  const tone = (x, z) => { const fx = x / 3.1 + 40, fz = z / 3.1 + 40, ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz, sx = tx * tx * (3 - 2 * tx), sz = tz * tz * (3 - 2 * tz), N = k => { const a = dec_h(ix, iz, k), b = dec_h(ix + 1, iz, k), c = dec_h(ix, iz + 1, k), d = dec_h(ix + 1, iz + 1, k); return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz; }; const t = 0.945 + 0.08 * N(88), w = (N(89) - 0.5) * 0.035; col.push(t + w, t, t - w * 1.4); };
  const G = dec_at(dec_G, 0, 0, 0), wy = W.waterY, cope = dec_ISTRIA, um = '#a59682', DY = 0.026;
  let steps = 0;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
    const x0 = X[i], x1 = X[i + 1], z0 = Z[j], z1 = Z[j + 1], out = outer(i, j);
    if (wet(i, j)) {                                   // water, darker in a band against whatever bounds it (the water part draws it)
      const bx = Math.min(0.55, (x1 - x0) / 3), bz = Math.min(0.55, (z1 - z0) / 3), xa = [x0, x0 + bx, x1 - bx, x1], za = [z0, z0 + bz, z1 - bz, z1], S = (a, c) => (a === 0 || a === 3 || c === 0 || c === 3) ? near(xa[a], za[c]) : 1;
      if (out) waterOut.push({ x0, x1, z0, z1 });
      for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) dec_wq([xa[a], wy, za[c]], [xa[a], wy, za[c + 1]], [xa[a + 1], wy, za[c + 1]], [xa[a + 1], wy, za[c]], S(a, c), S(a, c + 1), S(a + 1, c + 1), S(a + 1, c));
      continue;
    }
    const sides = [[wet(i - 1, j), 'w'], [wet(i + 1, j), 'e'], [wet(i, j - 1), 'n'], [wet(i, j + 1), 's']];
    if (out) {                                         // the land beyond the district, and its bank
      // paved like the district itself (it was one flat colour, which a wide screen showed as bare ground)
      { const nx = Math.max(1, Math.ceil((x1 - x0) / 2.5)), nz = Math.max(1, Math.ceil((z1 - z0) / 2.5)), o = pos.length / 3;
        for (let a = 0; a <= nx; a++) for (let c = 0; c <= nz; c++) { const x = x0 + (x1 - x0) * a / nx, z = z0 + (z1 - z0) * c / nz; pos.push(x, 0, z); nrm.push(0, 1, 0); uv.push(x / 8, z / 8); tone(x, z); }
        for (let a = 0; a < nx; a++) for (let c = 0; c < nz; c++) { const q = o + a * (nz + 1) + c; idx.push(q, q + 1, q + nz + 2, q, q + nz + 2, q + nz + 1); } }
      for (const [wt, sd] of sides) if (wt) { if (sd === 'w') dec_wall(G, x0, z1, x0, z0, wy - 0.05, 0, dec_QUAY, dec_ONE, -z1); else if (sd === 'e') dec_wall(G, x1, z0, x1, z1, wy - 0.05, 0, dec_QUAY, dec_ONE, z0); else if (sd === 'n') dec_wall(G, x1, z0, x0, z0, wy - 0.05, 0, dec_QUAY, dec_ONE, -x1); else dec_wall(G, x0, z1, x1, z1, wy - 0.05, 0, dec_QUAY, dec_ONE, x0); }
      continue;
    }
    { const nx = Math.max(1, Math.ceil((x1 - x0) / 1.25)), nz = Math.max(1, Math.ceil((z1 - z0) / 1.25)), o = pos.length / 3;
      for (let a = 0; a <= nx; a++) for (let c = 0; c <= nz; c++) { const x = x0 + (x1 - x0) * a / nx, z = z0 + (z1 - z0) * c / nz; pos.push(x, 0, z); nrm.push(0, 1, 0); uv.push(x / 8, z / 8); tone(x, z); }
      for (let a = 0; a < nx; a++) for (let c = 0; c < nz; c++) { const q = o + a * (nz + 1) + c; idx.push(q, q + 1, q + nz + 2, q, q + nz + 2, q + nz + 1); } }
    // quays: a coping of white Istrian stone in blocks, and the wall of brick and stone down into the water
    for (const [wt, sd] of sides) {
      if (!wt) continue;
      const alongX = sd === 'n' || sd === 's', a0 = alongX ? x0 : z0, a1 = alongX ? x1 : z1, e = sd === 'w' ? x0 : sd === 'e' ? x1 : sd === 'n' ? z0 : z1, dir = (sd === 'w' || sd === 'n') ? -1 : 1;
      const n = Math.max(1, Math.round((a1 - a0) / 0.85)), yc = alongX ? 0.022 : 0.023, e0 = e - dir * 0.3, e1 = e + dir * 0.045, lo = Math.min(e0, e1), hi = Math.max(e0, e1);
      // a rectangle on the ground from along-axis p..q, across-axis u..v (u < v), and a wall face at across = c from ya up to yb
      const flat = (p, q, u, v, yy, c, R) => { const A = alongX ? [[p, yy, v], [q, yy, v], [q, yy, u], [p, yy, u]] : [[u, yy, p], [u, yy, q], [v, yy, q], [v, yy, p]]; if (R) dec_tqr(G, A[0], A[1], A[2], A[3], c, R); else dec_quad(G, A[0], A[1], A[2], A[3], c); };
      const face = (p, q, c, ya, yb, col) => { const A = alongX ? [[p, ya, c], [q, ya, c], [q, yb, c], [p, yb, c]] : [[c, ya, q], [c, ya, p], [c, yb, p], [c, yb, q]]; dec_quad(G, A[0], A[1], A[2], A[3], col); };
      const dflat = (p, q, u, v, c0, c1) => { if (alongX) dec_dq([p, DY, u], [q, DY, u], [q, DY, v], [p, DY, v], c0, c0, c1, c1); else dec_dq([u, DY, p], [u, DY, q], [v, DY, q], [v, DY, p], c0, c0, c1, c1); };
      const joint = s => s <= 0 ? a0 : s >= n ? a1 : a0 + (a1 - a0) * (s + (dec_h(s + a0, e, 90) - 0.5) * 0.34) / n;
      for (let s = 0; s < n; s++) {
        const p = joint(s), q = joint(s + 1), hh = dec_h(p, e, 91), c = dec_k(cope, hh < 0.08 ? 1.04 : 0.86 + 0.14 * hh);
        flat(p + 0.01, q - 0.01, lo, hi, yc, c, dec_sub(dec_T_STONE, p * 7 + e)); face(p, q, e1, -0.1, yc, dec_k(c, 0.9));
        if (dec_h(p, e, 96) < 0.16) { const m = p + (q - p) * (0.2 + 0.6 * dec_h(p, e, 98)), l = 0.05 + 0.07 * dec_h(p, e, 99); flat(m - l, m + l, dir > 0 ? e1 - 0.03 : e1, dir > 0 ? e1 : e1 + 0.03, yc + 0.002, dec_k(cope, 0.66)); }   // a chipped edge
        if (s > 0 && dec_h(p, e, 87) < 0.7) dflat(p - 0.035, p + 0.035, dir > 0 ? e0 - 0.05 : e1, dir > 0 ? e1 : e0 + 0.05, dec_MOSS, dec_MOSS);                                                                   // moss in a joint
        if (dec_h(p, e, 86) < 0.45) { const m = p + (q - p) * dec_h(p, e, 85), l = 0.12 + 0.2 * dec_h(p, e, 84); dflat(m - l, m + l, e0 - dir * 0.02, e0 + dir * (0.05 + 0.1 * dec_h(p, e, 83)), dec_MOSS, dec_ONE); dflat(m - l, m + l, e0 - dir * 0.02, e0 - dir * (0.07 + 0.1 * dec_h(p, e, 82)), dec_MOSS, dec_ONE); }
        if (sd === 's' && dec_h(p, e, 94) < 0.3 && q - p > 0.5) {                                        // a mooring ring on its stone boss
          const m = (p + q) / 2; dec_box(G, m - 0.08, m + 0.08, -0.32, -0.15, e, e + 0.035, dec_k(cope, 0.84), 'n'); dec_box(G, m - 0.014, m + 0.014, -0.275, -0.2, e + 0.035, e + 0.06, dec_IRON, 'n');
          for (let k = 0; k < 7; k++) { const t0 = k / 7 * 6.2832, t1 = (k + 1) / 7 * 6.2832; dec_rod(G, m + Math.sin(t0) * 0.075, -0.33 + Math.cos(t0) * 0.075, e + 0.055, m + Math.sin(t1) * 0.075, -0.33 + Math.cos(t1) * 0.075, e + 0.055, 0.013, dec_IRON, 3); }
          if (dec_h(p, e, 81) < 0.55 && dec_clear(m - 0.75, m - 0.1, e - 0.45, e)) {      // and a coil of rope left on the quay, made fast to it
            const kx = m - 0.4, kz = e - 0.15; dec_lathe(G, [[0.145, yc], [0.145, yc + 0.03, '#a8935f'], [0.125, yc + 0.036, '#b8a276']], 8, { x: kx, z: kz }); dec_disc(G, kx, yc + 0.036, kz, 0.125, 0.125, 8, '#f2e6c8', dec_T_COIL, p);
            dec_rod(G, kx + 0.13, yc + 0.014, kz + 0.02, m, yc + 0.014, e + 0.05, 0.013, '#b8a276', 3); dec_rod(G, m, yc + 0.014, e + 0.05, m, -0.27, e + 0.06, 0.013, '#a8935f', 3);
          }
          const g2 = dec_at(dec_G, 0, 0, 0); for (const k of [0, 1]) dec_tq(g2, [m - 0.05 + k * 0.03, wy - 0.02, e + 0.004], [m + 0.02 + k * 0.03, wy - 0.02, e + 0.004], [m + 0.012, -0.34, e + 0.004], [m - 0.012, -0.34, e + 0.004], [0.6, 0.42, 0.3], 0, 0, 0, 0);   // rust weeping down from it
        }
      }
      if (alongX) dec_wall(G, a0, e, a1, e, wy - 0.05, -0.1, dec_QUAY, dec_ONE, a0); else dec_wall(G, e, a0, e, a1, wy - 0.05, -0.1, dec_QUAY, dec_ONE, a0);
      if (sd === 's') flat(a0, a1, e, e + 0.045, wy + 0.012, '#bfe0d2');
      flat(a0, a1, Math.min(e0, e0 - dir * 0.03), Math.max(e0, e0 - dir * 0.03), 0.019, '#8f8577');
      // the paving is darker and damp for a stride or so back from the water
      const nd = Math.max(1, Math.round((a1 - a0) / 1.1));
      for (let s = 0; s < nd; s++) { const p = a0 + (a1 - a0) * s / nd, q = a0 + (a1 - a0) * (s + 1) / nd, m = (p + q) / 2, wd = alongX ? reach(m, e0, 0, -dir, 1.5) : reach(e0, m, -dir, 0, 1.5); if (wd > 0.15) dflat(p, q, e0 - dir * 0.03, e0 - dir * wd, dec_DAMP, dec_ONE); }
      // now and then a few steps down to the water
      if (sd === 's' && L.quaySteps !== false) for (let t = a0 + 1.3; t < a1 - 1.3 && steps < 2; t += 2.5) {
        const cx = Math.min(a1 - 1.3, t + 2 * dec_h(t, e, 95));
        if (dec_clear(cx - 1.0, cx + 1.0, e + 0.02, e + 0.85, true) && inWater(cx - 0.8, e + 0.6) && inWater(cx + 0.8, e + 0.6) && inWater(cx, e + 1.2)) {
          steps++; t += 6;
          for (let k = 0; k < 3; k++) { const yt = -0.19 * (k + 1) + (k === 2 ? 0.01 : 0), ct = dec_mix(cope, '#56684a', k * 0.3); dec_box(G, cx - 0.7, cx + 0.7, wy - 0.1, yt, e + k * 0.2, e + (k + 1) * 0.2, dec_mix(cope, '#4a5a44', 0.2 + k * 0.25), 'bnt'); dec_tqr(G, [cx - 0.7, yt, e + (k + 1) * 0.2], [cx + 0.7, yt, e + (k + 1) * 0.2], [cx + 0.7, yt, e + k * 0.2], [cx - 0.7, yt, e + k * 0.2], ct, dec_sub(dec_T_STONE, cx + k, 0.8)); dec_quad(G, [cx - 0.7, yt + 0.002, e + (k + 1) * 0.2 - 0.035], [cx + 0.7, yt + 0.002, e + (k + 1) * 0.2 - 0.035], [cx + 0.7, yt + 0.002, e + (k + 1) * 0.2], [cx - 0.7, yt + 0.002, e + (k + 1) * 0.2], dec_k(ct, 1.08)); }
          for (const m of [-1, 1]) dec_box(G, cx + m * 0.78 - 0.07, cx + m * 0.78 + 0.07, 0, 0.13, e - 0.16, e - 0.02, dec_k(cope, 0.9), 'b', cope);
          dec_dq([cx - 0.7, DY, e - 0.3], [cx + 0.7, DY, e - 0.3], [cx + 0.9, DY, e - 1.1], [cx - 0.9, DY, e - 1.1], dec_DAMP, dec_DAMP, dec_ONE, dec_ONE);
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const landM = new THREE.Mesh(g, groundMat); landM.receiveShadow = true; levelGroup.add(landM);
  // a patch laid wholly beyond the district over what is now open water (older districts painted the far side of an edge canal that way) is left out
  (L.ground || []).filter(p => { const B = L.bounds, out = p.x1 <= B.x0 || p.x0 >= B.x1 || p.z1 <= B.z0 || p.z0 >= B.z1; return !(out && outWet((p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2)); }).forEach(dec_patch);
  // where walls meet the ground: a contact shadow, and under north walls, where the sun never reaches, a broad damp one
  const SHADE = [0.78, 0.795, 0.75];
  for (const b of (L.buildings || [])) for (const [ax, az, bx, bz, nx, nz, wd, c] of [[b.x0, b.z1, b.x1, b.z1, 0, 1, 0.55, dec_AO], [b.x1, b.z0, b.x0, b.z0, 0, -1, 1.5, SHADE], [b.x1, b.z1, b.x1, b.z0, 1, 0, 0.5, dec_AO], [b.x0, b.z0, b.x0, b.z1, -1, 0, 0.5, dec_AO]]) {
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 1.2));
    for (let s = 0; s < n; s++) { const px = ax + (bx - ax) * s / n, pz = az + (bz - az) * s / n, qx = ax + (bx - ax) * (s + 1) / n, qz = az + (bz - az) * (s + 1) / n, w = reach((px + qx) / 2, (pz + qz) / 2, nx, nz, wd); if (w > 0.25) dec_dstrip(px, pz, qx, qz, nx, nz, w, c, DY); }
  }
  // a bricola or two out in open water, clear of every boat's way and with only water behind it
  if (L.bricole !== false) {
    const wetAt = (x, z) => (x > B.x0 && x < B.x1 && z > B.z0 && z < B.z1) ? inWater(x, z) : (L.outside === 'water' && x > B.x0 - 3 && x < B.x1 + 3 && z > B.z0 - 3 && z < B.z1 + 1), put = [];
    for (let x = B.x0 - 2.2; x < B.x1 + 2.2 && put.length < 2; x += 1.3) for (let z = B.z0 - 2.2; z < B.z1 + 0.5 && put.length < 2; z += 1.3) {
      const cx = x + dec_h(x, z, 76) * 0.8, cz = z + dec_h(x, z, 77) * 0.8;
      if (dec_h(x, z, 78) > 0.4 || ![[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5], [0, -2.5], [1, 1], [-1, 1], [1, -1], [-1, -1], [0.8, -2.2], [-0.8, -2.2]].every(o => wetAt(cx + o[0], cz + o[1])) || !dec_clear(cx - 1.2, cx + 1.2, cz - 1.2, cz + 1.2) || put.some(q => Math.hypot(q[0] - cx, q[1] - cz) < 7)) continue;
      put.push([cx, cz]); dec_bricola(cx, cz);
    }
  }
  // drain covers where the white bands cross (every 8 units), wherever nothing stands: a pierced slab, and the stain round it
  if (L.drains !== false) for (let x = Math.ceil((B.x0 + 1) / 8) * 8; x < B.x1 - 1; x += 8) for (let z = Math.ceil((B.z0 + 1) / 8) * 8; z < B.z1 - 1; z += 8) {
    if (dec_h(x, z, 97) > 0.7 || !dec_clear(x - 0.5, x + 0.5, z - 0.5, z + 0.5) || !land(x - 0.6, z - 0.6) || !land(x + 0.6, z - 0.6) || !land(x - 0.6, z + 0.6) || !land(x + 0.6, z + 0.6)) continue;
    dec_tqr(G, [x - 0.24, 0.012, z + 0.24], [x + 0.24, 0.012, z + 0.24], [x + 0.24, 0.012, z - 0.24], [x - 0.24, 0.012, z - 0.24], dec_k(cope, 0.97), dec_T_DRAIN);
    dec_dblob(x, z, 0.2, 0.8, [0.8, 0.79, 0.75], DY, 8);
  }
}

/* ---------- movers ---------- */
// the visible part of a mover. g is its group, centred on the deck top; sx, sz are half extents.
function moverLook(d, g, sx, sz, look) {
  const b = dec_buf(), p0 = d.path && d.path[0] ? d.path[0] : [0, 0], seed = p0[0] * 3 + p0[p0.length - 1];
  if (look === 'gondola' || look === 'barge') {
    const hl = Math.max(sx, sz), hg = new THREE.Group();
    dec_at(b, 0, 0, 0, sx > sz ? -Math.PI / 2 : 0);
    if (look === 'barge') dec_barge(b, Math.min(sx, sz), hl, d.color); else dec_gondola(b, hl, d.color);
    hg.add(dec_mesh(b, look === 'gondola' ? dec_gloss : dec_tx)); g.add(hg);
    const u = g.userData.dec = { hg, wake: null, px: 0, pz: 0, k: 0, ph: dec_h(seed, 1, 101) * 6.28, ax: sx > sz ? 1 : 0, init: false };
    if (d.wake !== false) {
      const wb = dec_buf(), y = -0.38 + 0.02, z0 = -hl * 0.55, z1 = -hl - 2.6, V = (x, z, a) => { wb.p.push(x, y, z); wb.c.push(1, 1, 1, a); };
      const T3 = (A, B, C) => { V(A[0], A[1], A[2]); V(B[0], B[1], B[2]); V(C[0], C[1], C[2]); };
      for (const m of [-1, 1]) { T3([m * 0.36, z0, 0.0], [m * 0.5, z0 - 0.5, 0.3], [m * 0.42, z0 - 0.5, 0.3]); T3([m * 0.42, z0 - 0.5, 0.3], [m * 0.5, z0 - 0.5, 0.3], [m * 1.3, z1, 0]); T3([m * 0.42, z0 - 0.5, 0.3], [m * 1.3, z1, 0], [m * 1.1, z1, 0]); }
      T3([-0.2, -hl * 0.9, 0.26], [0.2, -hl * 0.9, 0.26], [0, -hl - 1.3, 0]);
      const wm = new THREE.Mesh(dec_geo(wb), dec_wakeMat); wm.visible = false; wm.renderOrder = 1; g.add(wm); u.wake = wm;
    }
    return;
  }
  if (look === 'basket') {                         // a wicker basket on ropes
    const c1 = '#b58a55', c2 = '#9a7444', pts = [[0.82, -0.5]]; for (let i = 1; i <= 5; i++) pts.push([0.82 + 0.18 * i / 5, -0.5 + 0.5 * i / 5, j => ((j + i) % 2) ? c1 : c2]);
    pts.push([1.06, 0, '#7a5a36'], [1.06, -0.04, '#7a5a36']);
    dec_lathe(b, pts, 8, { sx: sx * 1.02, sz: sz * 1.02, rot: Math.PI / 8, bot: c2 });
    dec_lathe(b, [[1.0, 0], [1.0, 0, c1]], 8, { sx, sz, rot: Math.PI / 8, top: '#c79a62' });
    for (const [mx, mz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) dec_rod(b, mx * sx * 0.72, -0.02, mz * sz * 0.72, 0, 1.05, 0, 0.012, '#c9b48a', 3);
    dec_rod(b, 0, 1.05, 0, 0, 8, 0, 0.016, '#c9b48a', 3); dec_blob(b, 0, 1.05, 0, 0.04, 0.05, 0.04, '#a8935f', -1);
  } else {
    dec_at(b, 0, -0.07, 0); dec_solid(b, { look: look === 'crate' ? 'crate' : look, x0: seed, z0: 1, y0: 1, bouncy: d.bouncy }, sx * 2, 0.14, sz * 2); dec_at(b, 0, 0, 0);
    if (d.rope) { const ax = sx >= sz; for (const m of [-1, 1]) dec_rod(b, ax ? m * sx * 0.85 : 0, -0.02, ax ? 0 : m * sz * 0.85, 0, 1.3, 0, 0.012, '#c9b48a', 3); dec_rod(b, 0, 1.3, 0, 0, 8, 0, 0.016, '#c9b48a', 3); }
  }
  g.add(dec_mesh(b));
}
function animateWorld(dt) {
  if (dec_open) dec_flush();
  if (dec_ql !== quality.level) { dec_ql = quality.level; const nm = dec_ql > 0 ? paveNorm : null; if (groundMat.normalMap !== nm) { groundMat.normalMap = nm; groundMat.needsUpdate = true; } }   // no relief on the paving at low quality
  dec_wo.value.set(T * 0.021, T * 0.006, -T * 0.008, T * 0.017); dec_time.value = T;
  dec_fallTex.offset.y = (T * 0.9) % 1;
  for (let i = 0; i < washing.length; i++) washing[i].m.rotation.x = Math.sin(T * 1.3 + washing[i].ph) * 0.12;
  for (let i = 0; i < dec_bobs.length; i++) {
    const q = dec_bobs[i], r = Math.sin(T * 1.1 + q.ph) * 0.028;
    q.o.position.y = q.y + Math.sin(T * 0.9 + q.ph * 1.7) * 0.012;
    if (q.ax) { q.o.rotation.x = r; q.o.rotation.z = 0; } else { q.o.rotation.z = r; q.o.rotation.x = Math.sin(T * 0.7 + q.ph) * 0.008; }
  }
  for (let i = 0; i < movers.length; i++) {
    const m = movers[i], u = m.s.mesh && m.s.mesh.userData.dec; if (!u) continue;
    const r = Math.sin(T * 1.2 + u.ph) * 0.022; if (u.ax) u.hg.rotation.x = r; else u.hg.rotation.z = r;
    if (!u.wake) continue;
    if (!u.init) { u.init = true; u.px = m.pos.x; u.pz = m.pos.z; }
    const vx = m.pos.x - u.px, vz = m.pos.z - u.pz, sp = dt > 0 ? Math.hypot(vx, vz) / dt : 0; u.px = m.pos.x; u.pz = m.pos.z;
    u.k += ((sp > 0.2 && Math.abs(m.pos.y - (W.waterY + 0.38)) < 0.06 ? 1 : 0) - u.k) * Math.min(1, dt * 1.6);
    if (sp > 0.2) u.wake.rotation.y = Math.atan2(vx, vz);
    u.wake.visible = u.k > 0.04; u.wake.scale.set(0.6 + 0.4 * u.k, 1, u.k);
  }
}
