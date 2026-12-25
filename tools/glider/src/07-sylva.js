// ============================================================================
// SYLVA — the trees. Everything is made at boot from three pieces:
//   1. an atlas of branch sprays (needles, leaves, twigs, bark) drawn on a canvas,
//   2. a small library of individuals per species, grown branch by branch from
//      those sprays at two levels of detail,
//   3. impostors: the same individuals photographed from 8 sides at 4 heights
//      into one texture with their normals, so distant woods relight correctly,
//      look right from above, and cost two triangles a tree.
// createWorld decides which tree stands where (trees.js); nothing here knows
// about the map. Module-level and shared: a map switch only frees GPU copies.
// ============================================================================
const SYLVA = (() => {
  const HI = ATMO.high, TAU = Math.PI * 2;
  const rngOf = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  // ---------- 1. the spray atlas ----------
  const NC = 4, CS = HI ? 256 : 128, AS = CS * NC;
  const C = { spruceA: 0, spruceB: 1, spruceSide: 2, tip: 3, larchA: 4, larchB: 5, pineA: 6, pineB: 7, birchA: 8, birchB: 9, oakA: 10, oakB: 11, rowan: 12, dead: 13, bark: 14, birchBark: 15 };
  const uvOf = (c, u, v) => [((c % NC) + 0.016 + 0.968 * u) / NC, ((c / NC | 0) + 0.016 + 0.968 * v) / NC];
  function drawAtlas() {
    const cv = document.createElement('canvas'); cv.width = cv.height = AS;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.lineCap = 'round';
    const rgb = (c, k = 1) => `rgb(${clamp(c[0] * k, 0, 255) | 0},${clamp(c[1] * k, 0, 255) | 0},${clamp(c[2] * k, 0, 255) | 0})`;
    const mc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
    const line = (x, y, X, Y, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); };
    const cell = (c, seed, fn) => { g.save(); g.beginPath(); g.rect((c % NC) * CS, (c / NC | 0) * CS, CS, CS); g.clip(); g.translate((c % NC) * CS, (c / NC | 0) * CS); g.scale(CS, CS); fn(rngOf(seed)); g.restore(); };
    // a needled twig: a dark body, then single needles catching the light
    const twig = (r, x, y, a, len, w, dark, light, dens, fade = 1) => {
      const dx = Math.cos(a), dy = Math.sin(a), n = Math.max(3, len * dens | 0);
      line(x, y, x + dx * len * 0.94, y + dy * len * 0.94, w * 0.95, rgb(dark));
      for (let i = 0; i <= n; i++) {
        const t = i / n, px = x + dx * len * t, py = y + dy * len * t, q = w * (1.15 - 0.45 * t);
        for (const s of [-1, 1]) {
          const b = a + s * (0.62 + r() * 0.4), l = q * (0.8 + r() * 0.6), k = (0.75 + 0.5 * r()) * mix(1, 0.85 + 0.4 * t, fade);
          line(px, py, px + Math.cos(b) * l, py + Math.sin(b) * l, 0.0075, rgb(mc(dark, light, clamp((s < 0 ? 0.75 : 0.35) + 0.25 * t, 0, 1)), k));
        }
      }
    };
    // a whole conifer bough seen from above: a stem, side shoots swept forward, their own side shoots
    const bough = (r, o) => {
      const bend = (r() - 0.5) * 0.10, at = t => [0.015 + 0.86 * t, 0.5 + bend * Math.sin(t * 3)];
      g.strokeStyle = rgb(o.wood); for (let i = 0; i < 10; i++) { const p = at(i / 10), q = at((i + 1) / 10); line(p[0], p[1], q[0], q[1], mix(0.02, 0.006, i / 10), rgb(o.wood)); }
      for (let i = 0; i < o.n; i++) {
        const t = mix(o.t0, 0.95, (i + r() * 0.6) / o.n), p = at(t), s = i & 1 ? 1 : -1;
        const L = o.w * Math.min(1, 0.45 + t * 2.2) * Math.pow(1 - t, 0.62) * (0.72 + 0.45 * r()) + 0.05;
        if (r() < o.gap) continue;
        const a = s * mix(o.a0, o.a1, t) + (r() - 0.5) * 0.24;
        const lit = 0.75 + 0.5 * r(), dk = o.dark.map(v => v * lit), lt = o.light.map(v => v * lit), m = Math.max(1, L * o.sub | 0);
        for (let k = 1; k <= m; k++) for (const q of [-1, 1]) {
          const u = k / (m + 0.6), l = L * 0.42 * (1.05 - u) * (0.7 + 0.6 * r()) + 0.02;
          twig(r, p[0] + Math.cos(a) * L * u, p[1] + Math.sin(a) * L * u, a + q * (0.72 + 0.2 * r()), l, o.tw, dk, lt, o.dens);
        }
        twig(r, p[0], p[1], a, L, o.tw * 1.1, dk, lt, o.dens);
      }
      twig(r, at(0.75)[0], at(0.75)[1], bend * -2, 0.30, o.tw * 1.1, o.dark, o.light, o.dens);
    };
    const SPR = { n: 30, t0: 0.07, w: 0.48, a0: 1.15, a1: 0.62, gap: 0.06, sub: 8, tw: 0.024, dens: 60, dark: [44, 60, 40], light: [108, 132, 82], wood: [74, 58, 44] };
    cell(C.spruceA, 5, r => bough(r, SPR));
    cell(C.spruceB, 8, r => bough(r, { ...SPR, n: 25, gap: 0.12, w: 0.45, light: [116, 138, 84] }));
    cell(C.spruceSide, 9, r => {               // the same bough from the side: shoots hanging off it like fringe
      line(0.01, 0.10, 0.6, 0.12, 0.018, rgb(SPR.wood)); line(0.6, 0.12, 0.97, 0.2, 0.01, rgb(SPR.wood));
      for (let i = 0; i < 46; i++) {
        const t = (i + r() * 0.7) / 46, x = 0.02 + 0.94 * t, y = 0.1 + 0.1 * t * t, L = (0.30 + 0.5 * r()) * Math.min(1, 0.5 + t * 2.4) * Math.pow(1.06 - t, 0.5), lit = 0.7 + 0.5 * r();
        twig(r, x, y, mix(1.5, 0.75, t) + (r() - 0.5) * 0.35, L, 0.026, SPR.dark.map(v => v * lit), SPR.light.map(v => v * lit * 0.95), 60);
      }
    });
    cell(C.tip, 12, r => {                     // leader: v = 0 is the very top
      line(0.5, 1, 0.5, 0.05, 0.02, rgb(SPR.wood));
      for (let i = 0; i < 44; i++) { const t = i / 44, y = 0.99 - t * 0.86, s = i & 1 ? 1 : -1, L = (0.36 * Math.pow(1 - t, 0.8) + 0.035) * (0.7 + 0.5 * r()), lit = 0.8 + 0.45 * r(); twig(r, 0.5, y, s > 0 ? -0.12 - 0.75 * t - r() * 0.3 : Math.PI + 0.12 + 0.75 * t + r() * 0.3, L, 0.026, SPR.dark.map(v => v * lit), SPR.light.map(v => v * lit), 60); }
      twig(r, 0.5, 0.2, -1.57, 0.17, 0.026, SPR.dark, SPR.light, 60);
    });
    // larch: soft tufts strung along thin drooping twigs, daylight between them
    const tuft = (r, x, y, R, dark, light) => { const lit = 0.75 + 0.5 * r(); for (let i = 0; i < 13; i++) { const a = r() * TAU, l = R * (0.6 + 0.5 * r()); line(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, 0.0085, rgb(mc(dark, light, i / 13 * 0.7 + 0.3 * r()), lit)); } };
    const larch = (r, gap) => {
      const D = [54, 76, 46], L = [108, 136, 88], W = [94, 80, 62];
      line(0.01, 0.5, 0.97, 0.5, 0.012, rgb(W));
      for (let i = 0; i < 32; i++) {
        const t = mix(0.05, 0.95, i / 32), s = i & 1 ? 1 : -1, len = (0.44 * Math.min(1, 0.5 + 2 * t) * Math.pow(1 - t, 0.55) + 0.05) * (0.65 + 0.5 * r()), a = s * mix(1.25, 0.7, t) + (r() - 0.5) * 0.3, x = 0.01 + 0.96 * t;
        if (r() < gap) continue;
        line(x, 0.5, x + Math.cos(a) * len, 0.5 + Math.sin(a) * len, 0.006, rgb(W));
        const n = Math.max(2, len * 26 | 0); for (let k = 0; k <= n; k++) { const u = (k + 0.4 * r()) / n; tuft(r, x + Math.cos(a) * len * u + (r() - 0.5) * 0.015, 0.5 + Math.sin(a) * len * u + (r() - 0.5) * 0.015, 0.031, D, L); }
      }
      for (let k = 0; k < 26; k++) tuft(r, 0.03 + 0.94 * k / 26, 0.5 + (r() - 0.5) * 0.02, 0.028, D, L);
    };
    cell(C.larchA, 15, r => larch(r, 0.06)); cell(C.larchB, 17, r => larch(r, 0.2));
    // Scots pine: twigs forking from the lower middle, each ending in a burst of long paired needles
    const pine = (r, n, R) => {
      const D = [42, 60, 44], L = [116, 138, 92], W = [104, 80, 58], ends = [];
      for (let i = 0; i < n; i++) { const a = r() * TAU, q = Math.pow(r(), 0.55) * R, x = 0.5 + Math.cos(a) * q, y = 0.52 + Math.sin(a) * q * 0.86; ends.push([x, y, a]); }
      for (const e of ends) { const mx = mix(0.5, e[0], 0.5) + (r() - 0.5) * 0.06, my = mix(0.6, e[1], 0.5) + (r() - 0.5) * 0.05; line(0.5, 0.6, mx, my, 0.011, rgb(W, 0.8)); line(mx, my, e[0], e[1], 0.007, rgb(W, 0.8)); }
      ends.sort((p, q) => q[1] - p[1]);        // upper bursts overlap the ones below, as they do on the tree
      ends.forEach((e, i) => { const t = i / n, lit = (0.62 + 0.45 * t) * (0.85 + 0.3 * r()), out = Math.atan2(e[1] - 0.72, e[0] - 0.5);
        for (let k = 0; k < 26; k++) { const b = out + (r() + r() - 1) * 2.3, l = 0.036 + r() * 0.038; line(e[0], e[1], e[0] + Math.cos(b) * l, e[1] + Math.sin(b) * l, 0.0062, rgb(mc(D, L, clamp(k / 26 * 0.8 + 0.3 * (r() - 0.3), 0, 1)), lit)); } });
    };
    cell(C.pineA, 25, r => pine(r, 84, 0.42)); cell(C.pineB, 27, r => pine(r, 60, 0.42));
    const leaf = (r, x, y, len, wid, a, c, k) => {
      g.fillStyle = rgb(c, k); g.beginPath(); const dx = Math.cos(a), dy = Math.sin(a);
      g.moveTo(x, y); g.quadraticCurveTo(x + dx * len * 0.45 - dy * wid, y + dy * len * 0.45 + dx * wid, x + dx * len, y + dy * len);
      g.quadraticCurveTo(x + dx * len * 0.45 + dy * wid, y + dy * len * 0.45 - dx * wid, x, y); g.fill();
    };
    // birch: long whips hanging from the top edge, small leaves fluttering off them
    const birch = (r, n) => {
      const D = [66, 88, 40], L = [134, 156, 80], W = [84, 62, 50];
      line(0.06, 0.09, 0.94, 0.06, 0.012, rgb(W));
      for (let i = 0; i < n; i++) {
        let x = 0.07 + 0.86 * (i + r() * 0.8) / n, y = 0.05 + r() * 0.05, a = 1.57 + (r() - 0.5) * 0.9; const L0 = (0.45 + 0.5 * r()) * (1 - 0.55 * Math.pow(Math.abs(x - 0.5) * 2, 2)), st = 11, lit = 0.72 + 0.5 * r();
        for (let k = 0; k < st; k++) {
          const X = x + Math.cos(a) * L0 / st, Y = Math.min(0.97, y + Math.sin(a) * L0 / st); line(x, y, X, Y, 0.0045, rgb(W)); x = X; y = Y; a = mix(a, 1.57, 0.25) + (r() - 0.5) * 0.25;
          for (let q = 0; q < 4; q++) leaf(r, x + (r() - 0.5) * 0.02, y + (r() - 0.5) * 0.03, 0.034 + r() * 0.016, 0.017, 1.57 + (r() - 0.5) * 2.6, mc(D, L, r()), lit * (0.85 + 0.3 * r()));
        }
      }
    };
    cell(C.birchA, 31, r => birch(r, 22)); cell(C.birchB, 33, r => {                    // the airy upper sprays: fine twigs, small leaves, lots of sky
      const D = [66, 86, 40], L = [132, 154, 80];
      for (let i = 0; i < 58; i++) { const a = i * 2.39996 + r(), q = Math.sqrt((i + 0.5) / 58) * (0.36 + 0.08 * Math.sin(a * 4 + 1)), x = 0.5 + Math.cos(a) * q, y = 0.5 + Math.sin(a) * q; line(mix(0.5, x, 0.3), mix(0.6, y, 0.3), x, y, 0.005, 'rgb(84,62,50)');
        const lit = (0.7 + 0.4 * i / 58) * (0.85 + 0.3 * r()) * (1.15 - 0.3 * y); for (let k = 0; k < 13; k++) leaf(r, x + (r() - 0.5) * 0.11, y + (r() - 0.5) * 0.11, 0.034 + r() * 0.014, 0.016, r() * TAU, mc(D, L, r()), lit * (0.88 + 0.24 * r())); }
    });
    // oak: twiglets radiating to an uneven outline, each carrying a rosette of leaves; gaps left on purpose
    const oak = (r, n, D, L, W, size, narrow) => {
      const lob = r() * TAU, ends = [];
      for (let i = 0; i < n; i++) { const a = i * 2.39996 + r() * 0.5, q = Math.sqrt((i + 0.5) / n) * 0.395 * (1 + 0.14 * Math.sin(a * 3 + lob) + 0.09 * Math.sin(a * 5 - lob)); ends.push([0.5 + Math.cos(a) * q, 0.5 + Math.sin(a) * q, a]); }
      for (const e of ends) line(mix(0.5, e[0], 0.15), mix(0.56, e[1], 0.15), e[0], e[1], 0.008, rgb(W));
      for (let i = ends.length; i-- > 0;) { const j = r() * (i + 1) | 0; [ends[i], ends[j]] = [ends[j], ends[i]]; }
      ends.forEach((e, i) => {
        const t = i / n, lit = mix(0.6, 1.12, t) * (0.84 + 0.32 * r()) * (1.14 - 0.28 * e[1]);
        const m = narrow ? 11 : 7; for (let k = 0; k < m; k++) { const a = narrow ? e[2] + (k & 1 ? 1 : -1) * 1.1 + (r() - 0.5) * 0.4 : e[2] + (r() + r() - 1) * 2.6, o = narrow ? (k / m - 0.5) * size * 3 : (r() - 0.6) * size * 1.6, j = narrow ? 0 : (r() - 0.5) * size; leaf(r, e[0] + Math.cos(e[2]) * o + j, e[1] + Math.sin(e[2]) * o - j, size * (0.8 + 0.5 * r()), size * (narrow ? 0.22 : 0.42), a, mc(D, L, clamp(0.3 + 0.35 * r() + 0.3 * t, 0, 1)), lit * (0.92 + 0.16 * r())); }
      });
    };
    cell(C.oakA, 41, r => oak(r, 118, [48, 72, 37], [102, 132, 68], [86, 70, 54], 0.050, false));
    cell(C.oakB, 43, r => oak(r, 86, [50, 74, 37], [106, 136, 70], [86, 70, 54], 0.050, false));
    cell(C.rowan, 45, r => { oak(r, 60, [56, 80, 44], [112, 140, 82], [92, 78, 66], 0.056, true); });
    cell(C.dead, 51, r => {
      const br = (x, y, a, l, w, d) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; line(x, y, X, Y, w, rgb([142, 132, 120], 0.7 + 0.5 * r())); if (d) for (let i = 0; i < 3; i++) { const t = 0.35 + 0.6 * r(); br(mix(x, X, t), mix(y, Y, t), a + (r() < 0.5 ? -1 : 1) * (0.5 + 0.5 * r()), l * (0.35 + 0.3 * r()), w * 0.6, d - 1); } };
      br(0.02, 0.5, 0.02, 0.88, 0.034, 3); br(0.2, 0.5, 0.5, 0.42, 0.024, 2); br(0.3, 0.5, -0.55, 0.42, 0.024, 2);
    });
    // bark cells are opaque
    const bk = (c, fn) => cell(c, 60 + c, r => { fn(r); });
    bk(C.bark, r => { g.fillStyle = 'rgb(150,140,130)'; g.fillRect(0, 0, 1, 1); for (let i = 0; i < 420; i++) { const x = r(), y = r() * 1.1 - 0.05, l = 0.04 + r() * 0.12, k = 0.55 + 0.75 * r(); g.fillStyle = rgb([160, 148, 136], k); for (const o of [-1, 0, 1]) { g.beginPath(); g.ellipse(x + o, y, 0.012 + r() * 0.018, l, 0, 0, TAU); g.fill(); } } });
    bk(C.birchBark, r => { g.fillStyle = 'rgb(214,210,200)'; g.fillRect(0, 0, 1, 1);
      for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${170 + r() * 60 | 0},${165 + r() * 58 | 0},${156 + r() * 55 | 0},0.5)`; g.fillRect(r() * 1.2 - 0.2, r(), 0.2 + r() * 0.5, 0.01 + r() * 0.04); }
      for (let i = 0; i < 70; i++) { const x = r(), y = r(), w = 0.03 + r() * 0.10, h = 0.004 + r() * r() * r() * 0.026; g.fillStyle = `rgba(48,42,38,${0.55 + 0.45 * r()})`; for (const o of [-1, 0, 1]) { g.beginPath(); g.ellipse(x + o, y, w, h, 0, 0, TAU); g.fill(); } } });
    return g.getImageData(0, 0, AS, AS).data;
  }
  // Mip chain by hand: colour averaged by coverage (so no pale or dark fringe creeps
  // in from the empty texels), alpha rescaled per cell so that every level keeps the
  // share of texels above one half. Distant crowns then neither dissolve nor fill in.
  function mipChain(px, S, cells) {
    const out = []; let W = S, src = new Float32Array(S * S * 4);
    const mean = [];                              // per-cell mean colour for the empty texels
    for (let c = 0; c < cells * cells; c++) mean.push([0, 0, 0, 0, 0]);
    const cw = S / cells;
    for (let y = 0, o = 0; y < S; y++) for (let x = 0; x < S; x++, o += 4) { const m = mean[(y / cw | 0) * cells + (x / cw | 0)], a = px[o + 3]; m[0] += px[o] * a; m[1] += px[o + 1] * a; m[2] += px[o + 2] * a; m[3] += a; if (a > 127) m[4]++; }
    for (const m of mean) { const w = m[3] || 1; m[0] /= w; m[1] /= w; m[2] /= w; m[4] /= cw * cw; }
    for (let y = 0, o = 0; y < S; y++) for (let x = 0; x < S; x++, o += 4) { const m = mean[(y / cw | 0) * cells + (x / cw | 0)], a = px[o + 3] / 255, e = a > 0.04 ? 1 : 0; for (let q = 0; q < 3; q++) src[o + q] = e ? px[o + q] : m[q]; src[o + 3] = a; }
    for (let L = 0; W >= 1; L++) {
      const u8 = new Uint8Array(W * W * 4), n = W / cells | 0;
      for (let c = 0; c < cells * cells; c++) {
        if (n < 2) break;
        const X = (c % cells) * n, Y = (c / cells | 0) * n; let k = 1;
        if (L && mean[c][4] < 0.99) {             // find the alpha scale that keeps the coverage
          let lo = 0.5, hi = 6; for (let it = 0; it < 9; it++) { k = (lo + hi) / 2; let q = 0; for (let y = 0; y < n; y++) for (let x = 0, o = ((Y + y) * W + X) * 4 + 3; x < n; x++, o += 4) if (src[o] * k > 0.5) q++; if (q / (n * n) > mean[c][4]) hi = k; else lo = k; }
        }
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = ((Y + y) * W + X + x) * 4; u8[o] = src[o]; u8[o + 1] = src[o + 1]; u8[o + 2] = src[o + 2]; u8[o + 3] = Math.min(255, src[o + 3] * k * 255); }
      }
      if (n < 2) for (let i = 0; i < W * W * 4; i++) u8[i] = i % 4 === 3 ? src[i] * 255 : src[i];
      out.push({ data: u8, width: W, height: W });
      if (W === 1) break;
      const H = W >> 1, d = new Float32Array(H * H * 4);
      for (let y = 0; y < H; y++) for (let x = 0; x < H; x++) {
        const a = (y * 2 * W + x * 2) * 4, b = a + 4, c = a + W * 4, e = c + 4, o = (y * H + x) * 4, wa = src[a + 3] + 0.02, wb = src[b + 3] + 0.02, wc = src[c + 3] + 0.02, we = src[e + 3] + 0.02, w = 1 / (wa + wb + wc + we);
        for (let q = 0; q < 3; q++) d[o + q] = (src[a + q] * wa + src[b + q] * wb + src[c + q] * wc + src[e + q] * we) * w;
        d[o + 3] = (wa + wb + wc + we) / 4 - 0.02;
      }
      src = d; W = H;
    }
    return out;
  }
  let atlas = null;
  function getAtlas() {
    if (atlas) return atlas;
    const mips = mipChain(drawAtlas(), AS, NC);
    atlas = new THREE.DataTexture(mips[0].data, AS, AS); atlas.mipmaps = mips; atlas.colorSpace = THREE.SRGBColorSpace;
    atlas.minFilter = THREE.LinearMipmapLinearFilter; atlas.magFilter = THREE.LinearFilter; atlas.generateMipmaps = false; atlas.anisotropy = HI ? 4 : 1; atlas.needsUpdate = true;
    return atlas;
  }

  // ---------- 2. growing the trees ----------
  // Vertex layout: position, bent normal, uv, tint (rgb) + ambient occlusion (a),
  // aFx = (trunk sway, branch flutter, phase, foliage?). Units are metres at scale 1.
  function grower(H) {
    const P = [], N = [], T = [], K = [], F = [], I = [];
    const g = {
      H, vert(p, n, uv, c, ao, fl, ph, leaf) {
        const l = Math.hypot(n[0], n[1], n[2]) || 1; P.push(p[0], p[1], p[2]); N.push(n[0] / l, n[1] / l, n[2] / l); T.push(uv[0], uv[1]); K.push(c[0], c[1], c[2], ao);
        const y = clamp(p[1] / H, 0, 1); F.push(y * y * 0.8 + y * 0.2, fl, ph, leaf); return P.length / 3 - 1;
      },
      // nu × nv patch; pos(u, v), nrm(p, u, v), ao(p, u, v) -> 0..1
      patch(nu, nv, cell, pos, nrm, ao, col, flex, ph, flip, turn) {
        const b = P.length / 3;
        for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = pos(u, v); g.vert(p, nrm(p, u, v), turn ? uvOf(cell, 1 - v, u) : uvOf(cell, u, flip ? 1 - v : v), col, ao(p, u, v), flex(u, v), ph, 1); }
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i, c = a + nu + 1; I.push(a, c, a + 1, a + 1, c, c + 1); }
      },
      // limb or trunk through points [x, y, z, r]
      tube(pts, n, cell, col, ao0, ao1, vRep = 1) {
        const b = P.length / 3, m = pts.length;
        pts.forEach((q, k) => { const a = pts[Math.max(0, k - 1)], c = pts[Math.min(m - 1, k + 1)]; let d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; const l = Math.hypot(...d) || 1; d = d.map(v => v / l);
          let u = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], wl = Math.hypot(...w); w[0] /= wl; w[1] /= wl; w[2] /= wl; u = [w[1] * d[2] - w[2] * d[1], w[2] * d[0] - w[0] * d[2], w[0] * d[1] - w[1] * d[0]];
          const cc = typeof col === 'function' ? col(k / (m - 1)) : col, ao = mix(ao0, ao1, k / (m - 1));
          for (let i = 0; i <= n; i++) { const an = i / n * TAU, cs = Math.cos(an), sn = Math.sin(an), e = [u[0] * cs + w[0] * sn, u[1] * cs + w[1] * sn, u[2] * cs + w[2] * sn]; const r = q[3] * (k === 0 && pts.flare ? 1 + 0.35 * Math.cos(an * 3 + 1) : 1); g.vert([q[0] + e[0] * r, q[1] + e[1] * r, q[2] + e[2] * r], e, uvOf(cell, i / n, (k * vRep) & 1), cc, ao, 0, 0, 0); } });
        for (let k = 0; k < m - 1; k++) for (let i = 0; i < n; i++) { const a = b + k * (n + 1) + i, c = a + n + 1; I.push(a, a + 1, c, a + 1, c + 1, c); }
      },
      done() {
        const geo = new THREE.BufferGeometry(), by = (A, k) => { const o = new Uint8Array(A.length); for (let i = 0; i < A.length; i++) o[i] = clamp(A[i] * k, 0, 255); return o; };
        geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        const n8 = new Int8Array(P.length / 3 * 4); for (let i = 0; i < P.length / 3; i++) for (let q = 0; q < 3; q++) n8[i * 4 + q] = N[i * 3 + q] * 127;
        geo.setAttribute('normal', new THREE.BufferAttribute(n8, 4, true));
        const uv = new Uint16Array(T.length); for (let i = 0; i < T.length; i++) uv[i] = T[i] * 65535; geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true));
        geo.setAttribute('aC', new THREE.BufferAttribute(by(K.map((v, i) => i % 4 === 3 ? v : v * 0.5), 255), 4, true)); geo.setAttribute('aFx', new THREE.BufferAttribute(by(F, 255), 4, true));
        geo.setIndex(I); return geo;
      },
    };
    return g;
  }
  const V = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const tint = (r, k, w = 0.06) => { const b = k * (0.86 + 0.28 * r()), h = (r() - 0.5) * 2 * w; return [b * (1 + h), b, b * (1 - h)]; };

  // Every grower is (r, q, o): q = 0 full, 1 middle distance, 2 the phone's middle distance.
  const Q = (q, a, b, c) => (q === 0 ? a : q === 1 ? b : c);
  function conifer(r, q, o) {
    const H = 5.85, g = grower(H), bx = (r() - 0.5) * o.bend, bz = (r() - 0.5) * o.bend, axis = y => { const t = y / H; return [bx * Math.sin(t * 2.4), y, bz * Math.sin(t * 2.1)]; };
    const seg = Q(q, 4, 2, 1), pts = []; for (let i = 0; i <= seg; i++) { const y = i === 0 ? -0.25 : H * 0.97 * i / seg, a = axis(Math.max(0, y)); pts.push([a[0], y, a[2], i === 0 ? 0.23 : mix(0.125, 0.012, Math.pow(i / seg, 0.8))]); } if (q === 0) { const a = axis(0.35); pts.splice(1, 0, [a[0], 0.35, a[2], 0.14]); pts.flare = 1; }
    g.tube(pts, Q(q, 6, 4, 3), C.bark, t => o.bark.map(v => v * mix(1, o.core ? 0.45 : 0.9, sstep(o.y0 / H * 0.6, o.y0 / H + 0.25, t))), 0.75, o.core ? 0.2 : 0.5);
    const nw = Math.round(o.whorls * Q(q, 1, 0.62, 0.5)); let az = r() * TAU;
    const lean = r() * TAU;                                       // the side that had the light
    for (let w = 0; w < nw; w++) {
      const t = (w + 0.15 * r()) / nw, y0 = mix(o.y0, H - 0.75, Math.pow(t, 0.92)), n = Math.max(3, Math.round(mix(o.nb, 3.6, t) * Q(q, 1, 0.8, 0.66))); az += 1.1 + r() * 0.5;
      for (let b = 0; b < n; b++) {
        if (r() < o.miss * (1 - t * 0.6)) continue;
        const a = az + b / n * TAU + (r() - 0.5) * 0.5, ca = Math.cos(a), sa = Math.sin(a), y = y0 + (r() - 0.5) * o.stray, ax = axis(y);
        const L = (o.R * Math.pow(1 - t, o.shape) * (1 - o.skirt * Math.pow(1 - t, 6)) + 0.24) * (0.74 + 0.38 * r()) * (1 + 0.10 * Math.cos(a - lean)) * Q(q, 1, 1.05, 1.1), hw = L * mix(o.wide, o.wide * 1.25, t) * Q(q, 1, 1.4, 1.7);
        const rise = mix(o.rise0, o.rise1, t) + (r() - 0.5) * 0.16, sag = o.sag * L * (1 - t * 0.5), up = o.up * L;
        const yaw = (r() - 0.5) * 0.4, c2 = Math.cos(yaw), s2 = Math.sin(yaw), fold = o.fold * (0.8 + 0.5 * r());
        const pos = (u, v) => { const s = (v - 0.5) * 2 * hw, R = u * L, X = R * c2 - s * s2, Z = R * s2 + s * c2; return [ax[0] + X * ca - Z * sa, y + rise * R - sag * u * u + up * u * u * u - Math.abs(s) * fold, ax[2] + X * sa + Z * ca]; };
        const nrm = (p) => { const dx = p[0] - ax[0], dz = p[2] - ax[2], d = Math.hypot(dx, dz) || 1; return [dx / d * 0.85 , 0.42 + t * 0.25, dz / d * 0.85]; };
        const reach = o.R * Math.pow(1 - t, o.shape) + 0.3, ao = (p, u) => clamp((0.16 + 0.84 * Math.pow(clamp(Math.hypot(p[0] - ax[0], p[2] - ax[2]) / reach, 0, 1), 0.8)) * mix(0.62, 1, sstep(-0.1, 0.55, t)), 0.1, 1);
        const col = tint(r, 1), ph = r(), cell = r() < 0.5 ? o.cells[0] : o.cells[1];
        g.patch(q === 0 && L > 1.55 ? 2 : 1, 2, cell, pos, nrm, ao, col, u => u * 0.8, ph);
        if (o.side !== undefined && q < 2 && t < 0.8 && (q === 0 ? r() < 0.62 : b & 1)) {   // the hanging fringe, seen from the side
          const dr = o.drop * L * (0.8 + 0.5 * r()) + 0.12;
          g.patch(1, 1, o.side, (u, v) => { const p = pos(u, 0.5); p[1] += 0.1 * dr - v * dr; return p; }, nrm, (p, u, v) => ao(p, u) * (1 - 0.35 * v), col, (u, v) => 0.5 * u + 0.4 * v, ph);
        }
      }
    }
    if (o.core && q < 2) for (let k = 0; k < 3; k++) {     // the dim heart of the crown: hides the pole, gives the gaps depth
      const a = az + k * TAU / 3, ca = Math.cos(a), sa = Math.sin(a), yb = o.y0 + 0.3, yt = H - 0.9, W = o.R * (q ? 0.6 : 0.95); g.patch(1, 1, o.tip, (u, v) => { const x = axis(mix(yt, yb, v)); return [x[0] - sa * (u - 0.5) * W + ca * mix(0.05, 0.2, v), yt - v * (yt - yb), x[2] + ca * (u - 0.5) * W + sa * mix(0.05, 0.2, v)]; }, () => [ca, 0.4, sa], (p, u, v) => mix(0.5, 0.25, v), [0.72, 0.72, 0.72], () => 0.1, 0);
    }
    const top = axis(H - 0.85), th = 1.0, tw = o.tipW; for (let k = 0; k < Q(q, 3, 2, 2); k++) { const a = az + k * Math.PI / Q(q, 3, 2, 2), ca = Math.cos(a) * tw, sa = Math.sin(a) * tw, h = Q(q, 1, 1.15, 1.25); g.patch(1, 1, o.tip, (u, v) => [top[0] + ca * (u - 0.5), H - 0.98 * th * h * v + 0.02, top[2] + sa * (u - 0.5)], (p) => [(p[0] - top[0]) * 2, 0.7, (p[2] - top[2]) * 2], (p, u, v) => 1 - 0.3 * v, tint(r, 1.04), () => 0.5, r(), false, o.turn); }
    return g.done();
  }
  const SPRUCE = { whorls: 13, nb: 6.6, R: 1.78, shape: 0.86, skirt: 0.25, y0: 0.5, rise0: -0.12, rise1: 0.75, sag: 0.32, up: 0.24, wide: 0.44, fold: 0.42, stray: 0.62, miss: 0.05, bend: 0.12, core: 1, side: C.spruceSide, drop: 0.42, cells: [C.spruceA, C.spruceB], tip: C.tip, tipW: 0.85, bark: [0.62, 0.52, 0.44] };
  const LARCH = { ...SPRUCE, core: 0, whorls: 13, nb: 5.4, R: 1.85, shape: 0.78, skirt: 0.35, y0: 0.9, rise0: 0.0, rise1: 0.6, sag: 0.34, up: 0.3, wide: 0.42, fold: 0.34, miss: 0.06, bend: 0.3, side: C.larchB, drop: 0.5, cells: [C.larchA, C.larchB], tip: C.larchA, turn: 1, tipW: 0.62, bark: [0.78, 0.6, 0.48] };

  // clump of foliage cards around a point: up-facing pads for pine, all-round for leaves
  function clump(g, r, c, R, n, cell, o) {
    let a0 = r() * TAU;
    for (let i = 0; i < n; i++) {
      a0 += 2.39996; const e = o.flat ? mix(1.25, o.low === undefined ? 0.25 : o.low, n > 1 ? i / (n - 1) : 0) + (r() - 0.5) * 0.3 : Math.asin(clamp(1 - (i + 0.5) / n * (1 + o.under), -1, 1)) + (r() - 0.5) * 0.5;
      const f = [Math.cos(a0) * Math.cos(e), Math.sin(e), Math.sin(a0) * Math.cos(e)];      // which way the card looks
      let s = [f[2], 0, -f[0]]; const sl = Math.hypot(...s) || 1; s = s.map(v => v / sl); const t = [f[1] * s[2] , f[2] * s[0] - f[0] * s[2], -f[1] * s[0]];
      const roll = o.flat ? (r() - 0.5) * 0.5 : r() * TAU * (o.spin === undefined ? 1 : o.spin), cr = Math.cos(roll), sr = Math.sin(roll), S = o.size * R * (0.85 + 0.35 * r()), ctr = [c[0] + f[0] * R * o.out, c[1] + f[1] * R * o.out * (o.sq || 1), c[2] + f[2] * R * o.out];
      const flip = r() < 0.5;
      g.patch(1, 1, Array.isArray(cell) ? cell[r() * cell.length | 0] : cell, (u, v) => { const x = (u - 0.5) * S, y = (0.5 - v) * S, X = x * cr - y * sr, Y = x * sr + y * cr; return [ctr[0] + s[0] * X + t[0] * Y, ctr[1] + s[1] * X + t[1] * Y, ctr[2] + s[2] * X + t[2] * Y]; }, p => o.nrm(p, c), p => o.ao(p), tint(r, o.k || 1), () => o.flex, r(), false);
    }
  }
  function limb(g, r, a, b, r0, r1, n, col, seg, cell = C.bark, ao = 0.6) {
    const pts = []; for (let i = 0; i <= seg; i++) { const t = i / seg, k = Math.sin(t * Math.PI) * Math.hypot(b[0] - a[0], b[2] - a[2]) * 0.10; pts.push([mix(a[0], b[0], t) + (i && i < seg ? (r() - 0.5) * k : 0), mix(a[1], b[1], t) - k * 0.8, mix(a[2], b[2], t) + (i && i < seg ? (r() - 0.5) * k : 0), mix(r0, r1, t)]); }
    g.tube(pts, n, cell, col, ao, ao * 0.7);
  }
  function scots(r, q, o) {
    const H = 7.6, g = grower(H), dir = o.wind ? 0 : r() * TAU, sweep = o.sweep, cd = Math.cos(dir), sd = Math.sin(dir), k2 = o.wind ? 0 : 0.18;
    const at = y => { const t = y / H, b = o.wind ? sweep * Math.pow(t, 1.4) * 1.9 : sweep * Math.sin(t * 2.6) * 0.6; return [cd * b + Math.cos(dir + 2) * k2 * Math.sin(t * 6), y, sd * b + Math.sin(dir + 2) * k2 * Math.sin(t * 6)]; };
    const top = o.top * 0.93, seg = Q(q, 6, 3, 2), pts = [];
    for (let i = 0; i <= seg; i++) { const y = top * i / seg, a = at(y); pts.push([a[0], i ? y : -0.3, a[2], i ? mix(0.27, 0.075, Math.pow(i / seg, 1.5)) * o.girth : 0.4 * o.girth]); } pts.flare = q === 0;
    // grey plates at the foot, turning to fox-red paper bark above: the species' signature
    const bark = t => { const k = sstep(0.12, 0.45, t); return [mix(0.76, 1.55, k), mix(0.66, 0.90, k), mix(0.58, 0.54, k)]; };
    g.tube(pts, Q(q, 6, 4, 3), C.bark, bark, 0.9, 0.8);
    const nl = Q(q, o.limbs, Math.round(o.limbs * 0.62), Math.max(4, Math.round(o.limbs * 0.5))), pads = []; let az = r() * TAU;
    for (let i = 0; i < nl; i++) {
      // limbs at every level of a deep crown: longest a third of the way up, some short, some missing their neighbour
      const t = (i + (r() - 0.5) * 0.7) / (nl - 1), y0 = clamp(mix(o.y0, o.top * 0.88, t), o.y0 * 0.9, o.top * 0.9), a = az += 2.39996 + (r() - 0.5) * 0.9, prof = o.young ? 1.05 - 0.72 * t : (0.62 + 0.42 * Math.sin(Math.PI * clamp(t * 0.85 + 0.2, 0, 1))) * (1 - 0.35 * Math.pow(clamp(t, 0, 1), 3));
      const gale = o.wind ? 1 + 0.55 * Math.cos(a) : 1, L = Math.max(0.35, o.R * prof * (0.66 + 0.5 * r()) * gale), s = at(y0), e = [s[0] + Math.cos(a) * L + (o.wind ? 0.35 : 0), y0 + L * mix(o.wind ? 0.05 : 0.12, 0.7, clamp(t, 0, 1)) + (r() - 0.3) * 0.5, s[2] + Math.sin(a) * L];
      if (q === 0 || i % 2 === 0) limb(g, r, s, e, mix(0.115, 0.05, clamp(t, 0, 1)) * o.girth, 0.025, 3, [1.2, 0.76, 0.5], q === 0 && t < 0.6 ? 2 : 1);
      pads.push([e, mix(1.0, 0.82, clamp(t, 0, 1)) * (0.72 + 0.5 * r())]);
      if (L > 1.0 && (q === 0 ? r() < 0.8 : i & 1)) pads.push([[mix(s[0], e[0], 0.52) + (r() - 0.5) * 0.7, mix(s[1], e[1], 0.5) + 0.1 + r() * 0.45, mix(s[2], e[2], 0.52) + (r() - 0.5) * 0.7], 0.75 * (0.8 + 0.4 * r())]);
    }
    const tp = at(top); pads.push([[tp[0], o.top - 0.5, tp[2]], 0.8]); if (q === 0) pads.push([[tp[0] + 0.35, o.top - 1.15, tp[2] - 0.2], 0.85], [[tp[0] - 0.4, o.top - 1.35, tp[2] + 0.3], 0.85]);
    const cy = mix(o.y0, o.top, 0.4), cc = at(cy);
    for (const [c, R] of pads) clump(g, r, c, R * Q(q, 1, 1.22, 1.45), Q(q, 4, 3, 3), [C.pineA, C.pineB], { flat: 1, low: o.young ? -0.25 : 0.0, size: 1.72, out: 0.42, sq: 0.95, flex: 0.45, nrm: p => [(p[0] - c[0]) * 0.8 + (p[0] - cc[0]) * 0.32, (p[1] - c[1]) * 0.8 + (p[1] - cy) * 0.2 + 0.4 * R, (p[2] - c[2]) * 0.8 + (p[2] - cc[2]) * 0.32], ao: p => clamp(0.5 + 0.5 * (p[1] - c[1] + 0.25) / R, 0.22, 1) * mix(0.66, 1, sstep(o.y0, o.top * 0.8, p[1])) * mix(0.7, 1, sstep(0.2, 1.3, Math.hypot(p[0] - cc[0], p[2] - cc[2]))) });
    // lower limbs the shade has killed: bare, grey, some snapped short
    const nd = Q(q, 6, 2, 0); for (let i = 0; i < nd; i++) { const y = mix(o.y0 * 0.42, o.y0 * 1.02, (i + r()) / nd), s = at(y), a = r() * TAU, L = 0.5 + r() * 0.9, ca = Math.cos(a), sa = Math.sin(a); if (i & 1) limb(g, r, s, [s[0] + ca * L, y - 0.05 + 0.2 * r(), s[2] + sa * L], 0.045, 0.012, 3, [0.85, 0.76, 0.68], 1);
      else g.patch(1, 1, C.dead, (u, v) => [s[0] + ca * u * L * 1.3 - sa * (v - 0.5) * 0.25, y - 0.12 * u - (v - 0.5) * L, s[2] + sa * u * L * 1.3 + ca * (v - 0.5) * 0.25], () => [ca, 0.5, sa], () => 0.8, [0.95, 0.9, 0.85], u => u * 0.3, r()); }
    return g.done();
  }
  // hazel, willow, juniper: a many-stemmed dome, drawn 3.4 m tall and planted at about a third of that.
  // It fills the gaps under and between trees, so a group reads as a wood with a dark heart and a soft hem.
  function shrub(r, q) {
    const g = grower(3.4), nl = Q(q, 6, 4, 3); let a0 = r() * TAU;
    for (let i = 0; i < nl; i++) {
      const a = a0 += 2.39996, d = i ? 1.15 + r() * 0.7 : 0.1, R = 1.35 * (0.8 + 0.45 * r()) * Q(q, 1, 1.15, 1.3), c = [Math.cos(a) * d, (i ? 1.0 : 1.9) + r() * 0.7, Math.sin(a) * d];
      clump(g, r, c, R, Q(q, 6, 4, 3), [C.oakB, C.rowan, C.birchB], { size: 1.5, out: 0.6, under: 0.25, flex: 0.35, k: 0.92, nrm: p => [p[0] * 0.5 + (p[0] - c[0]) * 0.5, (p[1] - 0.8) * 0.5 + 0.5, p[2] * 0.5 + (p[2] - c[2]) * 0.5], ao: p => clamp(0.15 + 0.30 * p[1] + 0.12 * Math.hypot(p[0], p[2]), 0.12, 1) });
    }
    return g.done();
  }
  function birchTree(r, q, o) {
    const H = 6.6, g = grower(H), stems = q < 2 ? o.stems : 1, cards = Q(q, 44, 20, 13) / stems;
    for (let m = 0; m < stems; m++) {
      const dir = r() * TAU + m * 2.6, ln = o.lean + (stems > 1 ? 0.55 : 0), h = H * (m ? 0.86 : 1), at = y => { const t = y / h; return [Math.cos(dir) * ln * t * (1.4 - 0.5 * t) + Math.sin(t * 5 + m) * 0.05, y, Math.sin(dir) * ln * t * (1.4 - 0.5 * t) + Math.cos(t * 4) * 0.05]; };
      const seg = Q(q, 5, 3, 2), pts = []; for (let i = 0; i <= seg; i++) { const y = h * 0.95 * i / seg, a = at(y); pts.push([a[0], i ? y : -0.25, a[2], i ? mix(0.135, 0.018, i / seg) : 0.2]); }
      g.tube(pts, Q(q, 6, 4, 3), C.birchBark, t => { const k = sstep(0.02, 0.16, t); return [mix(0.42, 1, k), mix(0.38, 1, k), mix(0.35, 0.98, k)]; }, 0.85, 0.7, 1);
      const nb = Q(q, 9, 5, 4); let az = r() * TAU; const tips = [];
      for (let i = 0; i < nb; i++) { const t = i / (nb - 1), y = mix(h * 0.3, h * 0.84, t), a = az += 2.39996 + (r() - 0.5) * 0.5, L = o.R * mix(0.95, 0.5, t) * (0.75 + 0.4 * r()), s = at(y), e = [s[0] + Math.cos(a) * L, y + L * 0.85, s[2] + Math.sin(a) * L]; limb(g, r, s, e, mix(0.05, 0.028, t), 0.01, 3, t < 0.6 ? [0.8, 0.76, 0.72] : [0.5, 0.42, 0.38], q === 0 ? 2 : 1, C.birchBark, 0.75); tips.push([s, e]); }
      tips.push([at(h * 0.8), at(h * 0.97)]);
      const cy = h * 0.56;
      for (let i = 0; i < cards; i++) {
        const [s, e] = tips[i % tips.length], k = 0.5 + 0.62 * r(), c = [mix(s[0], e[0], k) + (r() - 0.5) * 0.5, mix(s[1], e[1], k) + 0.12 + r() * 0.2, mix(s[2], e[2], k) + (r() - 0.5) * 0.5], a = r() * Math.PI, sz = (0.95 + 0.5 * r()) * Q(q, 1, 1.3, 1.6) * mix(1, 0.75, sstep(h * 0.6, h, c[1])), W = sz * 0.5, cs = Math.cos(a) * W, sn = Math.sin(a) * W, ax = at(c[1]), out = Math.atan2(c[2] - ax[2], c[0] - ax[0]), kick = 0.22 * sz, hgt = sz * 1.12;
        const ph = r();
        g.patch(1, 1, C.birchA, (u, v) => [c[0] + cs * (u - 0.5) * 2 + Math.cos(out) * kick * v, c[1] + 0.1 - v * hgt, c[2] + sn * (u - 0.5) * 2 + Math.sin(out) * kick * v],
          p => [(p[0] - ax[0]) * 0.8, (p[1] - cy) * 0.35 + 0.35, (p[2] - ax[2]) * 0.8], p => clamp(0.45 + 0.5 * Math.hypot(p[0] - ax[0], p[2] - ax[2]) / o.R, 0, 1) * mix(0.75, 1, sstep(h * 0.25, h * 0.7, p[1])), tint(r, 1), (u, v) => 0.25 + 0.7 * v, ph);
      }
      for (const [s, e] of tips) for (const k of [0.55, 1.0]) {        // sprays along every limb: the body of the crown and its roof for eyes above
        const c = [mix(s[0], e[0], k) + (r() - 0.5) * 0.3, mix(s[1], e[1], k) + 0.1, mix(s[2], e[2], k) + (r() - 0.5) * 0.3], ax = at(c[1]);
        clump(g, r, c, 0.62 * (0.85 + 0.35 * r()), Q(q, stems > 1 ? 2 : 3, k < 1 ? 1 : 2, 1), C.birchB, { size: 1.75 * Q(q, 1, 1.2, 1.5), out: 0.35, under: 0.4, flex: 0.45, nrm: p => [(p[0] - ax[0]) * 0.9, (p[1] - cy) * 0.35 + 0.4, (p[2] - ax[2]) * 0.9], ao: p => clamp(0.4 + 0.55 * Math.hypot(p[0] - ax[0], p[2] - ax[2]) / o.R, 0, 1) * mix(0.72, 1, sstep(h * 0.3, h * 0.75, p[1])) });
      }
    }
    return g.done();
  }
  function broadleaf(r, q, o) {
    const H = 6.25, g = grower(H), fork = o.fork, lx = (r() - 0.5) * 0.3, lz = (r() - 0.5) * 0.3;
    const pts = [[0, -0.3, 0, 0.56 * o.girth], [lx * 0.2, 0.35, lz * 0.2, 0.34 * o.girth], [lx, fork, lz, 0.27 * o.girth]]; pts.flare = q === 0; g.tube(q === 2 ? [pts[0], pts[2]] : pts, Q(q, 7, 5, 3), C.bark, o.bark, 0.7, 0.45);
    const nL = o.lobes, L = [], az0 = r() * TAU;
    for (let i = 0; i < nL; i++) {                                 // a ring of heavy lobes, a smaller ring above, a crown
      const ring = i < nL * 0.55 ? 0 : i < nL - 1 ? 1 : 2, k = ring === 0 ? Math.ceil(nL * 0.55) : Math.max(1, nL - 1 - Math.ceil(nL * 0.55)), a = az0 + (ring === 0 ? i : i + 0.5) / k * TAU + (r() - 0.5) * 0.55, d = [1.85, 1.1, 0.2][ring] * o.R * (0.78 + 0.42 * r()), R = [1.0, 0.98, 0.92][ring] * o.fat * (0.74 + 0.5 * r()), y = [2.95, 4.35, 5.25][ring] * o.lift + (r() - 0.5) * 0.95;
      L.push([[lx + Math.cos(a) * d, y, lz + Math.sin(a) * d], R]);
    }
    for (const [c, R] of L) limb(g, r, [lx, fork - 0.1, lz], [mix(lx, c[0], 0.86), c[1] - 0.1 * R, mix(lz, c[2], 0.86)], 0.15 * o.girth, 0.03, Q(q, 4, 3, 3), o.bark, q === 0 ? 2 : 1, C.bark, 0.5);
    const cc = [lx, 3.7 * o.lift, lz], crownR = 2.7 * o.R;
    for (const [c, R] of L) clump(g, r, c, R, Math.round(Q(q, 10, 5, 3)), o.cells, { size: 1.4 * Q(q, 1, 1.32, 1.6), out: 0.72, under: 0.62, flex: 0.35, k: 1, nrm: p => [(p[0] - c[0]) / R * 0.75 + (p[0] - cc[0]) / crownR * 0.7, (p[1] - c[1]) / R * 0.75 + (p[1] - cc[1]) / crownR * 0.7 + 0.12, (p[2] - c[2]) / R * 0.75 + (p[2] - cc[2]) / crownR * 0.7],
      ao: p => clamp(0.10 + 0.62 * Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) / R + 0.42 * (p[1] - c[1]) / R, 0.10, 1) * mix(0.6, 1, sstep(1.6, 4.4, p[1])) });
    return g.done();
  }
  function snag(r, q) {                         // a standing dead spruce: grey pole, broken top, bare drooping sticks
    const H = 4.7, g = grower(5.85), pts = [[0, -0.25, 0, 0.26], [0.03, 0.5, 0, 0.17], [0.1, 2.6, 0.05, 0.12], [0.06, H, 0.1, 0.055]]; g.tube(pts, Q(q, 6, 4, 3), C.bark, [1.0, 0.95, 0.9], 0.9, 1);
    for (let i = 0, n = Q(q, 26, 12, 8); i < n; i++) { const t = i / n, y = mix(1.0, H - 0.2, t), a = i * 2.4 + r(), L = mix(1.25, 0.35, t) * (0.5 + 0.7 * r()), ca = Math.cos(a), sa = Math.sin(a), hw = L * 0.4, vert = i & 1; g.patch(1, 1, C.dead, (u, v) => { const s = (v - 0.5) * 2 * hw, X = u * L; return [0.06 + X * ca - (vert ? 0 : s * sa), y - X * 0.32 - (vert ? s : 0), 0.05 + X * sa + (vert ? 0 : s * ca)]; }, p => [ca, 0.5, sa], () => 0.95, tint(r, 1, 0.02), u => u * 0.3, r()); }
    return g.done();
  }

  // The nursery. H = height at scale 1, R = photo radius for the impostor, c = height of its centre.
  const OAKBARK = [0.56, 0.50, 0.43];
  const DEF = [
    ['spruce', conifer, 101, SPRUCE], ['spruce', conifer, 114, { ...SPRUCE, R: 1.52, whorls: 13, shape: 0.95, drop: 0.55, rise0: -0.3, y0: 0.75, miss: 0.1 }], ['spruce', conifer, 127, { ...SPRUCE, R: 1.95, y0: 0.3, shape: 0.92, whorls: 12, nb: 6.6, bend: 0.2 }], ['spruce', conifer, 139, { ...SPRUCE, R: 1.6, y0: 1.5, miss: 0.24, shape: 0.7, skirt: 0.55, bend: 0.3 }],
    ['larch', conifer, 151, LARCH], ['larch', conifer, 163, { ...LARCH, R: 1.55, miss: 0.2, bend: 0.5, y0: 1.3 }],
    ['pine', scots, 201, { sweep: 0.35, girth: 1.05, limbs: 15, y0: 2.9, top: 7.6, R: 1.95 }], ['pine', scots, 215, { sweep: 0.8, girth: 1.25, limbs: 14, y0: 2.3, top: 7.3, R: 2.35 }], ['pine', scots, 227, { young: 1, sweep: 0.2, girth: 0.8, limbs: 16, y0: 1.5, top: 7.6, R: 1.75 }],
    ['windpine', scots, 239, { wind: 1, sweep: 0.95, girth: 1.2, limbs: 12, y0: 1.5, top: 5.6, R: 2.0 }],
    ['birch', birchTree, 301, { stems: 1, lean: 0.25, R: 1.5 }], ['birch', birchTree, 313, { stems: 2, lean: 0.3, R: 1.35 }], ['birch', birchTree, 329, { stems: 1, lean: 0.7, R: 1.3 }],
    ['oak', broadleaf, 401, { fork: 1.7, girth: 1, lobes: 9, R: 1, fat: 1.22, lift: 1, cells: [C.oakA, C.oakB], bark: OAKBARK }], ['oak', broadleaf, 417, { fork: 1.35, girth: 1.15, lobes: 10, R: 1.1, fat: 1.16, lift: 0.94, cells: [C.oakA, C.oakB], bark: OAKBARK }], ['rowan', broadleaf, 433, { fork: 1.5, girth: 0.62, lobes: 8, R: 0.8, fat: 1.1, lift: 1.02, cells: [C.rowan], bark: [0.72, 0.68, 0.62] }],
    ['snag', snag, 501, {}], ['shrub', shrub, 601, {}], ['shrub', shrub, 617, {}],
  ];
  const HEIGHT = { spruce: 5.85, larch: 5.85, snag: 5.85, pine: 7.6, windpine: 7.6, shrub: 3.4, birch: 6.6, oak: 6.25, rowan: 6.25 };
  const lib = [];                                   // [{ kind, H, R, cy, geo: [near, mid] }]
  function model(i) {
    if (lib[i]) return lib[i];
    const [kind, fn, seed, o] = DEF[i], H = HEIGHT[kind], geo = (HI ? [0, 1] : [1, 2]).map(q => fn(rngOf(seed), q, o)); let R = 0, y1 = 0; const p = geo[0].attributes.position;
    for (let k = 0; k < p.count; k++) y1 = Math.max(y1, p.getY(k)); const cy = y1 / 2; for (let k = 0; k < p.count; k++) R = Math.max(R, Math.hypot(p.getX(k), p.getY(k) - cy, p.getZ(k)));
    for (const g of geo) { g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, cy, 0), R); }
    return (lib[i] = { i, kind, H, R: R * 0.985, cy, geo });
  }
  const variants = kind => DEF.map((d, i) => (d[0] === kind ? i : -1)).filter(i => i >= 0);

  // ---------- 3. materials ----------
  const NEAR0 = HI ? 42 : 24, NEAR1 = HI ? 56 : 34, MID0 = HI ? 104 : 74, MID1 = HI ? 134 : 100;      // metres: full -> middle -> impostor
  const WIND = `
    uniform float uTime; uniform vec2 uW;
    // gusts travel downwind across the whole wood; each crown then rocks at its own pace
    float gustAt(vec2 o) { float d = dot(o, uW); return 0.55 + 0.45 * sin(d * 0.035 - uTime * 0.85 + 1.3 * sin(dot(o, vec2(-uW.y, uW.x)) * 0.021)); }`;
  const LEAFLIGHT = `#include <lights_lambert_pars_fragment>
    float gAo, gLeaf;
    void RE_Direct_Tree(const in IncidentLight L, const in vec3 P_, const in vec3 N_, const in vec3 V_, const in vec3 Nc_, const in LambertMaterial m, inout ReflectedLight r) {
      float nl = dot(N_, L.direction), th = saturate(-dot(V_, L.direction));
      // a crown is a cloud of leaves, not a surface: light wraps, the inside stays dim, thin edges glow against the sun
      float d = mix(saturate(nl), saturate((nl + 0.35) / 1.35), gLeaf) * mix(1.0, 0.25 + 0.75 * gAo, gLeaf);
      vec3 c = d * m.diffuseColor + gLeaf * sqrt(m.diffuseColor) * m.diffuseColor * vec3(2.5, 2.8, 1.1) * gAo * (0.08 + 0.65 * th * th * th);
      r.directDiffuse += c * L.color * RECIPROCAL_PI * vec3(0.80, 0.70, 0.52);          // foliage under a warm sun is olive, never mint
    }
    #undef RE_Direct
    #define RE_Direct RE_Direct_Tree`;
  const IGN = 'float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));';
  const OPAQUE_CANVAS = { alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor };   // coverage from alpha, canvas stays opaque
  const windU = w => { const l = w ? Math.hypot(w.x, w.z) || 1 : 1; return { value: new THREE.Vector2(w ? w.x / l : 1, w ? w.z / l : 0) }; };
  const finish = (s) => s.replace('#include <alphatest_fragment>', '').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= (0.18 + 0.82 * gAo) * vec3(0.84, 0.80, 0.70);').replace('#include <opaque_fragment>', 'gl_FragColor = vec4(outgoingLight, diffuseColor.a);');

  // lod 0 | 1: the grown trees, instanced
  function meshMaterial(lod, wind) {
    const mat = new THREE.MeshLambertMaterial({ map: getAtlas(), side: THREE.DoubleSide, ...OPAQUE_CANVAS }), uW = windU(wind);
    mat.defines = { TLOD: lod };
    mat.onBeforeCompile = s => {
      s.uniforms.uTime = ATMO.uniforms.uTime; s.uniforms.uW = uW;
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        ${WIND} attribute vec4 aC, aFx; varying vec4 vC; varying float vLeaf, vFade;`)
        .replace('#include <begin_vertex>', `
        vec3 io = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float cd = distance(io, cameraPosition) * clamp(1.1 / length(instanceMatrix[0].xyz), 0.85, 3.0);      // detail goes by apparent size: a sapling is an impostor long before an old pine is
        // Two levels never dissolve into each other: the coarser one fades in behind first, then the
        // finer one fades out in front of it, so the crown is solid all the way through the change.
        #if TLOD == 0
        vFade = 1.0 - smoothstep(${((NEAR0 + NEAR1) / 2).toFixed(1)}, ${NEAR1.toFixed(1)}, cd);
        #else
        vFade = smoothstep(${NEAR0.toFixed(1)}, ${((NEAR0 + NEAR1) / 2).toFixed(1)}, cd) * (1.0 - smoothstep(${((MID0 + MID1) / 2).toFixed(1)}, ${MID1.toFixed(1)}, cd));
        #endif
        vC = aC; vLeaf = aFx.w;
        vec3 transformed = position; float gust = gustAt(io.xz), pp = dot(io.xz, vec2(0.31, 0.17));
        mat3 imt = mat3(instanceMatrix); float k2 = dot(imt[0], imt[0]);
        vec3 lw = (vec3(uW.x, 0.0, uW.y) * imt) / k2;                                        // wind in the tree's own frame
        transformed += lw * aFx.x * (0.05 + 0.13 * gust + 0.07 * sin(uTime * 1.7 + pp) * gust) * sqrt(k2);
        transformed += normal * (aFx.y * (0.018 + 0.035 * gust) * sin(uTime * (3.1 + 2.6 * aFx.z) + aFx.z * 40.0 + pp)) + vec3(0.0, aFx.y * 0.03 * gust * sin(uTime * 2.3 + aFx.z * 25.0), 0.0);
        if (vFade <= 0.0) transformed = vec3(0.0);`);
      s.fragmentShader = finish(s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vC; varying float vLeaf, vFade;')
        .replace('#include <map_fragment>', `
        vec4 tx = texture2D(map, vMapUv);
        // a card seen edge-on is a scratch, not a branch: let it go
        if (vLeaf > 0.5) { vec3 cn = normalize(cross(dFdx(vAtmoW), dFdy(vAtmoW))); tx.a *= smoothstep(0.02, 0.24, abs(dot(cn, normalize(cameraPosition - vAtmoW)))); }
        diffuseColor.a = clamp((tx.a - 0.5) / max(fwidth(tx.a), 0.002) + 0.5, 0.0, 1.0);
        if (vFade < 1.0) { ${IGN} diffuseColor.a *= clamp(vFade * 1.4 - 0.2 + (ign - 0.5) * 0.35, 0.0, 1.0); }
        if (diffuseColor.a < 0.06) discard;
        diffuseColor.rgb *= tx.rgb * 2.0 * vC.rgb;`)
        .replace('#include <normal_fragment_begin>', 'gLeaf = vLeaf; gAo = vC.a; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
        .replace('#include <lights_lambert_pars_fragment>', LEAFLIGHT));
    };
    mat.customProgramCacheKey = () => 'sylva' + lod;
    return ATMO.patch(mat);
  }

  // ---------- impostors ----------
  const NAZ = 8, ELEV = [2, 26, Math.asin(ATMO.sunDir.y) * 180 / Math.PI, 90].map(d => d * Math.PI / 180), FR = HI ? 96 : 64, SLOTS = 13;      // third row = exactly what the sun sees: it doubles as the shadow caster
  const AW = NAZ * 2 * FR, AH = SLOTS * 2 * FR;
  let rtA = null, rtN = null, baked = null; const uVar = { value: Array.from({ length: SLOTS }, () => new THREE.Vector4(1, 1, 0, 0)) }, uSpec = { value: null }, uSpecN = { value: null };
  function bake(list) {
    const R = ATMO.renderer; if (!R) return;
    baked = list;
    if (!rtA) {
      const o = { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, samples: 4, depthBuffer: true, anisotropy: 1 };
      rtA = new THREE.WebGLRenderTarget(AW, AH, o); rtN = new THREE.WebGLRenderTarget(AW, AH, o); uSpec.value = rtA.texture; uSpecN.value = rtN.texture;
      R.domElement.addEventListener('webglcontextrestored', () => setTimeout(() => bake(baked), 0));      // render targets do not survive a lost context
    }
    const mk = (mode) => new THREE.ShaderMaterial({ uniforms: { map: { value: getAtlas() }, uMean: { value: new THREE.Color() } }, side: THREE.DoubleSide, alphaToCoverage: mode < 2, blending: THREE.NoBlending,
      vertexShader: `attribute vec4 aC, aFx; varying vec4 vC; varying vec2 vU; varying vec3 vN, vP; varying float vL; void main() { vC = aC; vU = uv; vL = aFx.w; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: mode === 2 ? 'uniform vec3 uMean; void main() { gl_FragColor = vec4(uMean, 0.0); }' : `uniform sampler2D map; varying vec4 vC; varying vec2 vU; varying vec3 vN, vP; varying float vL;
        void main() { vec4 t = texture2D(map, vU); if (vL > 0.5) t.a *= smoothstep(0.02, 0.24, abs(normalize(cross(dFdx(vP), dFdy(vP))).z)); float a = clamp((t.a - 0.5) / max(fwidth(t.a), 0.002) + 0.5, 0.0, 1.0); if (a < 0.06) discard;
          ${mode === 0 ? 'gl_FragColor = vec4(sqrt(t.rgb * 2.0 * vC.rgb), a);' : 'gl_FragColor = vec4(normalize(vN) * 0.5 + 0.5, a); gl_FragColor.rgb = floor(gl_FragColor.rgb * 255.0 + 0.5) / 255.0;'} }` });
    const mats = [mk(0), mk(1), mk(2)], sc = new THREE.Scene(), bg = new THREE.Scene(), cam = new THREE.OrthographicCamera(0, AW, AH, 0, -4000, 4000), quad = new THREE.PlaneGeometry(1, 1), M = new THREE.Matrix4();
    list.forEach((vi, slot) => {
      const m = model(vi); uVar.value[slot].set(m.R, m.cy, slot * 2, 0);
      const b = new THREE.Mesh(quad, mats[2]); b.position.set(AW / 2, (slot * 2 + 1) * FR, -3000); b.scale.set(AW, FR * 2, 1); b.frustumCulled = false; bg.add(b);
      for (let e = 0; e < 4; e++) for (let a = 0; a < NAZ; a++) {
        const E = ELEV[e], A = a / NAZ * TAU, d = [Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E)], r = [Math.cos(A), 0, -Math.sin(A)], u = [d[1] * r[2], d[2] * r[0] - d[0] * r[2], -d[1] * r[0]];
        const k = FR / 2 / m.R * 0.97, cx = ((e & 1) * NAZ + a + 0.5) * FR, cy = (slot * 2 + (e >> 1) + 0.5) * FR, o = new THREE.Mesh(m.geo[0], mats[0]);
        M.set(r[0] * k, r[1] * k, r[2] * k, cx - k * (r[1] * m.cy), u[0] * k, u[1] * k, u[2] * k, cy - k * (u[1] * m.cy), d[0] * k, d[1] * k, d[2] * k, 0, 0, 0, 0, 1);
        o.matrixAutoUpdate = false; o.matrix.copy(M); o.frustumCulled = false; sc.add(o);
      }
    });
    const mean = meanColour(), ac = R.autoClear, cc = new THREE.Color(), ca = R.getClearAlpha(), sh = R.shadowMap.enabled, tm = R.toneMapping, rt = R.getRenderTarget(); R.getClearColor(cc);
    R.shadowMap.enabled = false; R.autoClear = false; R.toneMapping = THREE.NoToneMapping;
    for (const [rtx, mt, fill] of [[rtA, mats[0], null], [rtN, mats[1], [0.5, 0.75, 0.75]]]) {
      R.setRenderTarget(rtx); R.setClearColor(0x000000, 0); R.clear();
      bg.children.forEach((b, i) => { const c = mean[list[i]]; b.material = mk(2); b.material.uniforms.uMean.value = fill ? new THREE.Color(...fill) : new THREE.Color(Math.sqrt(c[0]), Math.sqrt(c[1]), Math.sqrt(c[2])); });
      for (const o of sc.children) o.material = mt;
      R.render(bg, cam); R.render(sc, cam); bg.children.forEach(b => b.material.dispose());
    }
    R.setRenderTarget(rt); R.setClearColor(cc, ca); R.autoClear = ac; R.shadowMap.enabled = sh; R.toneMapping = tm;
    for (const m of mats) m.dispose(); quad.dispose();
  }
  // mean crown albedo per individual (linear), from the atlas cells its cards use
  function meanColour() {
    const t = getAtlas().mipmaps, L = t.findIndex(m => m.width === NC * 4), W = t[L].width, d = t[L].data, cell = [], lin = v => Math.pow(v / 255, 2.2);
    for (let c = 0; c < 16; c++) { const a = [0, 0, 0]; for (let y = 1; y < 3; y++) for (let x = 1; x < 3; x++) { const o = (((c / NC | 0) * 4 + y) * W + (c % NC) * 4 + x) * 4; for (let q = 0; q < 3; q++) a[q] += lin(d[o + q]) / 4; } cell.push(a); }
    const by = { spruce: C.spruceA, larch: C.larchA, pine: C.pineA, windpine: C.pineA, shrub: C.oakB, birch: C.birchA, oak: C.oakA, rowan: C.rowan, snag: C.dead };
    return DEF.map(x => cell[by[x[0]]]);
  }
  // shared by the visible impostor and its shadow: put a card through the tree, facing direction V
  const CARD = `
    attribute vec4 aI, aJ, aK; uniform vec4 uVar[${SLOTS}]; varying vec4 vUv4; varying vec2 vPick; varying vec3 vR, vU, vD;
    const vec4 EL = vec4(${ELEV.map(e => e.toFixed(4)).join(',')});
    vec3 card(vec3 eye, bool sun) {
      vec3 base = (modelMatrix * vec4(aI.xyz, 1.0)).xyz, ax = vec3(aK.w * 2.0 - 1.0, 0.0, aJ.w * 2.0 - 1.0); ax.xz *= step(0.02, abs(ax.xz)); ax.y = sqrt(max(0.0, 1.0 - dot(ax.xz, ax.xz)));
      int vi = int(aJ.z * 255.0 + 0.5) & 63; vec4 vr = uVar[vi]; float s = aI.w, sy = s * aJ.x * 2.0;
      vec3 c = base + ax * vr.y * sy; vD = sun ? eye : normalize(eye - c);
      float se = dot(vD, ax), e = max(asin(clamp(se, -1.0, 1.0)), EL.x);
      vR = cross(ax, vD); float rl = length(vR); vR = rl > 0.02 ? vR / rl : vec3(1.0, 0.0, 0.0); vU = cross(vD, vR);
      float r0 = e < EL.y ? 0.0 : e < EL.z ? 1.0 : 2.0, e0 = e < EL.y ? EL.x : e < EL.z ? EL.y : EL.z, e1 = e < EL.y ? EL.y : e < EL.z ? EL.z : EL.w;
      vPick.x = clamp((e - e0) / (e1 - e0), 0.0, 1.0);
      float az = (atan(-vR.z, vR.x) - aJ.y * 6.2831853) / 6.2831853 * ${NAZ}.0; az = az - ${NAZ}.0 * floor(az / ${NAZ}.0); float a0 = floor(az); vPick.y = az - a0;
      vec2 q = position.xy * 0.5 + 0.5, f = vec2(${(FR / AW).toFixed(6)}, ${(FR / AH).toFixed(6)});
      vec2 o0 = vec2(mod(r0, 2.0) * ${NAZ}.0, vr.z + floor(r0 * 0.5)), o1 = vec2(mod(r0 + 1.0, 2.0) * ${NAZ}.0, vr.z + floor((r0 + 1.0) * 0.5));
      vUv4 = vec4((o0 + vec2(a0, 0.0) + q) * f, (o1 + vec2(a0, 0.0) + q) * f);
      return c + (vR * position.x * s + vU * position.y * mix(s, sy, 1.0 - se * se)) * vr.x * ${(1 / 0.97).toFixed(4)};
    }`;
  const PICK = `uniform sampler2D uSpec, uSpecN; varying vec4 vUv4; varying vec2 vPick; varying vec3 vR, vU, vD;
    // which of the 8 sides and which height: chosen per pixel by dither, so turning round a wood never pops
    vec2 pickUv(float n1, float n2) { vec2 uv = n1 < smoothstep(0.2, 0.8, vPick.x) ? vUv4.zw : vUv4.xy; float a = floor(uv.x * ${NAZ * 2}.0), blk = floor(a / ${NAZ}.0) * ${NAZ}.0;
      if (n2 < smoothstep(0.25, 0.75, vPick.y)) uv.x += (a - blk > ${NAZ - 1.5} ? -${NAZ - 1}.0 : 1.0) / ${NAZ * 2}.0; return uv; }`;
  function impostorMaterial() {
    const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, ...OPAQUE_CANVAS });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uVar, uSpec, uSpecN });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        varying vec3 vTint; varying vec2 vFade; ${CARD}`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
        .replace('#include <begin_vertex>', `vec3 tw = card(cameraPosition, false); vTint = aK.rgb * 2.0;
          float cd = distance((modelMatrix * vec4(aI.xyz, 1.0)).xyz, cameraPosition), near = aJ.z * 255.0 > 63.5 ? 1.0 : 0.0, cj = cd * clamp(1.1 / aI.w, 0.85, 3.0);
          vFade = vec2(smoothstep(${MID0.toFixed(1)}, ${((MID0 + MID1) / 2).toFixed(1)}, cj), 1.0 - mix(smoothstep(FAR0, FAR1, cd), smoothstep(610.0, 700.0, cd), near));
          if (vFade.x <= 0.0 || vFade.y <= 0.0) tw = vec3(0.0, -9999.0, 0.0);
          vec3 transformed = tw - modelMatrix[3].xyz;`);
      s.fragmentShader = finish(s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vTint; varying vec2 vFade; vec3 iN; ${PICK}`)
        .replace('#include <map_fragment>', `
        ${IGN} float fd = vFade.x * vFade.y; fd = fd < 1.0 ? clamp(fd * 1.4 - 0.2 + (ign - 0.5) * 0.35, 0.0, 1.0) : 1.0; if (fd < 0.06) discard;
        vec2 gx = dFdx(vUv4.xy), gy = dFdy(vUv4.xy), iu = pickUv(fract(ign * 7.13 + 0.21), fract(ign * 13.7 + 0.63));
        vec4 tx = textureGrad(uSpec, iu, gx, gy), tn = textureGrad(uSpecN, iu, gx, gy);
        { vec2 a = gx * vec2(${AW}.0, ${AH}.0), b = gy * vec2(${AW}.0, ${AH}.0); float l = max(0.0, 0.5 * log2(max(max(dot(a, a), dot(b, b)), 1.0))); tx.a *= 1.0 + 0.30 * l; diffuseColor.a = clamp((tx.a - 0.42) * (l > 0.4 ? 2.2 : 3.2) + 0.5, 0.0, 1.0) * fd; }
        if (diffuseColor.a < 0.1) discard;
        diffuseColor.rgb *= tx.rgb * tx.rgb * vTint;`)
        .replace('#include <normal_fragment_begin>', `iN = tn.xyz * 2.0 - 1.0; gLeaf = 1.0; gAo = clamp(0.42 + 0.62 * iN.y + 0.25 * iN.z, 0.35, 1.0);
        vec3 normal = normalize((viewMatrix * vec4(vR * iN.x + vU * iN.y + vD * iN.z, 0.0)).xyz); vec3 nonPerturbedNormal = normal;`)
        .replace('#include <lights_lambert_pars_fragment>', LEAFLIGHT));
      s.vertexShader = s.vertexShader.replaceAll('FAR0', FAR0.toFixed(1)).replaceAll('FAR1', FAR1.toFixed(1));
    };
    mat.customProgramCacheKey = () => 'sylvaI';
    return ATMO.patch(mat);
  }
  const FAR_R = HI ? 11 : 7, FAR1 = FAR_R * 240 - 20, FAR0 = FAR1 - (HI ? 500 : 300);
  // the sun's own view of every tree, drawn only into the shadow map: two triangles for a leafy, holed shadow
  function shadowMaterial() {
    const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uVar, uSpec, uSpecN });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + CARD)
        // set the crown of the card back from the sun, so a tree does not shade its own lit side
        .replace('#include <begin_vertex>', `const vec3 SUN = vec3(${ATMO.sunDir.toArray().map(v => v.toFixed(5)).join(',')});
          vec3 transformed = card(SUN, true) - modelMatrix[3].xyz; transformed -= SUN * smoothstep(-0.5, 0.0, position.y) * aI.w * 1.9;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PICK)
        .replace('#include <map_fragment>', 'if (texture2D(uSpec, vPick.x > 0.5 ? vUv4.zw : vUv4.xy).a < 0.38) discard;');
    };
    mat.customProgramCacheKey = () => 'sylvaS';
    return mat;
  }
  // the dark a crown and its roots leave on the turf: a small fan draped over the height texture
  function footMaterial() {
    return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
      uniforms: { uHeightTex: ATMO.uniforms.uHeightTex, uHeightRect: ATMO.uniforms.uHeightRect, uOrigin: ATMO.uniforms.uOrigin },
      vertexShader: `${ATMO.groundGLSL} attribute vec4 aI, aK; varying vec2 vQ; varying float vF; void main() { vec3 b = (modelMatrix * vec4(aI.xyz, 1.0)).xyz; vQ = position.xz; float d = distance(b, cameraPosition), r = aI.w * 1.75; vec2 q = b.xz + position.xz * r; vec2 h = atmoGround(q);
        vF = h.y * (1.0 - smoothstep(${(NEAR1 * 1.0).toFixed(1)}, ${(NEAR1 * 1.5).toFixed(1)}, d)); gl_Position = projectionMatrix * viewMatrix * vec4(q.x, h.x + 0.07, q.y, 1.0); if (vF <= 0.0) gl_Position = vec4(0.0, 0.0, 2.0, 1.0); }`,
      fragmentShader: 'varying vec2 vQ; varying float vF; void main() { float r = length(vQ), k = (0.42 * exp(-r * r * 22.0) + 0.30 * (1.0 - smoothstep(0.1, 1.0, r))) * vF; gl_FragColor = vec4(vec3(1.0 - k * vec3(1.0, 0.96, 1.05)), 1.0); }' });
  }
  function footGeometry(card) {
    const g = new THREE.InstancedBufferGeometry(), P = [0, 0, 0], I = []; for (let i = 0; i < 8; i++) { const a = -i / 8 * TAU; P.push(Math.cos(a), 0, Math.sin(a)); I.push(0, i + 1, (i + 1) % 8 + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.setAttribute('aI', card.attributes.aI); g.instanceCount = 0; return g;
  }
  function cardGeometry(cap) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (n, A) => { const a = new THREE.InstancedBufferAttribute(A, 4, A instanceof Uint8Array); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a.array; };
    g.I = at('aI', new Float32Array(cap * 4)); g.J = at('aJ', new Uint8Array(cap * 4)); g.K = at('aK', new Uint8Array(cap * 4)); g.instanceCount = 0;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    return g;
  }
  return { HI, DEF, HEIGHT, SLOTS, FAR_R, NEAR0, NEAR1, MID0, MID1, model, variants, meshMaterial, impostorMaterial, shadowMaterial, footMaterial, footGeometry, cardGeometry, bake, meanColour, getAtlas, rt: () => [rtA, rtN], uVar };
})();
  spruce.SYLVA = SYLVA;

  // ---------- props: atlas cells, shrubs, rocks, and the bake arrays (trees come from foliage.js) ----------
  function paintPropCells({ g, cell, grey, line }) {
    cell(CELL.gorse, 27, r => {
      for (let i = 0; i < 900; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * 0.40, x = 0.5 + Math.cos(a) * q, y = 0.54 + Math.sin(a) * q * 0.9, L = 0.03 + r() * 0.05, b = -1.57 + (r() - 0.5) * 2.2, l = (0.3 + 0.5 * i / 900) * (1.2 - 0.6 * y); line(x, y, x + Math.cos(b) * L, y + Math.sin(b) * L, 0.009, `rgb(${l * 128 | 0},${l * 158 | 0},${l * 86 | 0})`); }
      for (let i = 0; i < 64; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * 0.38, x = 0.5 + Math.cos(a) * q, y = 0.42 + Math.sin(a) * q * 0.7, l = 0.75 + 0.25 * r(); g.fillStyle = `rgb(${188 * l | 0},${158 * l | 0},${52 * l | 0})`; g.beginPath(); g.arc(x, y, 0.006 + r() * 0.007, 0, 7); g.fill(); }
    });
    const tuft = (r, n, h, w, spread, dark, light, seedHead) => { for (let i = 0; i < n; i++) { const t = i / n, x = 0.5 + (r() - 0.5) * spread, H = h * (0.45 + 0.55 * r()), lean = (r() - 0.5) * 0.55 + (x - 0.5) * 0.8, l = (dark + (light - dark) * t) * (0.85 + 0.3 * r());
      g.fillStyle = grey(l, r() * 1.4 - 0.3); g.beginPath(); g.moveTo(x - w, 1); g.quadraticCurveTo(x + lean * 0.12, 1 - H * 0.6, x + lean * 0.5, 1 - H); g.quadraticCurveTo(x + lean * 0.12 + w, 1 - H * 0.55, x + w, 1); g.fill();
      if (seedHead && r() < 0.35) { g.fillStyle = grey(1, 2.5); g.beginPath(); g.ellipse(x + lean * 0.5, 1 - H, 0.008, 0.032, lean * 0.6, 0, 7); g.fill(); } } };
    cell(CELL.grass, 31, r => tuft(r, 70, 0.93, 0.013, 0.72, 0.4, 0.95, false));
    cell(CELL.dry, 33, r => tuft(r, 60, 0.95, 0.009, 0.62, 0.5, 1.0, true));
    cell(CELL.reed, 35, r => tuft(r, 46, 0.97, 0.013, 0.66, 0.42, 0.95, true));
    cell(CELL.heather, 37, r => { for (let i = 0; i < 130; i++) { const x = 0.5 + (r() - 0.5) * 0.5, L = 0.35 + 0.5 * r(), a = -1.57 + (x - 0.5) * 2.0 + (r() - 0.5) * 0.6, X = x + Math.cos(a) * L, Y = 0.98 + Math.sin(a) * L; line(x, 1, X, Y, 0.007, 'rgb(112,96,74)'); for (let k = 0; k < 9; k++) { const t = 0.35 + 0.65 * k / 8, q = r(); g.fillStyle = t > 0.6 ? `rgb(${168 + q * 40 | 0},${112 + q * 40 | 0},${158 + q * 30 | 0})` : `rgb(${105 + q * 30 | 0},${118 + q * 30 | 0},${78 + q * 20 | 0})`; g.beginPath(); g.arc(x + (X - x) * t + (r() - 0.5) * 0.02, 1 + (Y - 1) * t, 0.012, 0, 7); g.fill(); } } });
    cell(ROSETTE, 51, r => { for (let i = 0; i < 420; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * 0.26, L = (0.07 + 0.13 * r()) * (0.8 + 0.3 * Math.sin(a * 3 + 1)), b = a + (r() - 0.5) * 2.2, x = 0.5 + Math.cos(a) * q, y = 0.5 + Math.sin(a) * q; line(x, y, x + Math.cos(b) * L, y + Math.sin(b) * L, 0.011, grey((0.36 + 0.55 * i / 420) * (0.85 + 0.3 * r()), r() * 1.4 - 0.3)); } });
    cell(STONES, 53, r => { const st = (x, y, R) => { for (let k = 0; k < 5; k++) { g.fillStyle = grey(0.42 + 0.11 * k); g.beginPath(); const n = 9, o = k * 0.035 * R; for (let i = 0; i <= n; i++) { const a = i / n * 6.283, q = R * (1 - k * 0.17) * (0.84 + 0.2 * Math.sin(a * 2.3 + x * 40) + 0.08 * Math.sin(a * 5 + y * 30)); g.lineTo(x + Math.cos(a) * q + o, y + Math.sin(a) * q * 0.86 - o * 3); } g.fill(); } }; st(0.44, 0.62, 0.31); st(0.80, 0.80, 0.14); st(0.17, 0.86, 0.10); st(0.72, 0.40, 0.07); });
  }
  function fillPropCells(fill) {
    fill(CELL.rock, (x, y) => { const a = fbm(N5, x, y, 0, 6, 0.6, 4), b = Math.min(1, Math.abs(fbm(N4, x, y, 1, 4, 0.55, 5)) * 7), li = clamp((fbm(N4, x, y, 2, 4, 0.6, 9) - 0.22) * 5, 0, 1), l = (182 + a * 105) * (0.72 + 0.28 * b); return [l + li * 14, l + li * 16, l - li * 38]; });
    fill(CELL.plain, (x, y) => { const l = 186 + fbm(N4, x, y, 1, 5, 0.62, 3) * 24; return [l, l, l]; });
  }
  const PROPGEO = {
    // gorse grows in low sprawling thickets: three unequal mounds, mostly green
    bush(k, r) { const G = [0.86, 0.95, 0.86]; k.core([0.1, 0.2, 0], [1.5, 0.7, 1.1], 3, lin(0x35422a, 0.7));
      k.crown(r, [0.0, 0.35, 0], [1.4, 0.95, 1.15], 6, 1.6, CELL.gorse, G, 0.0); k.crown(r, [1.7, 0.2, 0.7], [1.0, 0.65, 0.8], 3, 1.35, CELL.gorse, G, 0); k.crown(r, [-1.3, 0.15, -1.0], [0.9, 0.5, 0.8], 2, 1.2, CELL.gorse, G, 0); },
    reeds(k, r) { const c = lin(0x9a9a5a, 0.85); for (let i = 0; i < 4; i++) { const a = i * 0.785 + r() * 0.4, x = Math.cos(a) * 0.85, z = Math.sin(a) * 0.85, ox = (r() - 0.5) * 0.5, oz = (r() - 0.5) * 0.5, m = (s, t) => [[ox + x * s, -0.2 + t * 2.2, oz + z * s], [x * s * 0.3, 1, z * s * 0.3], cellUV(CELL.reed, 0.5 + s * 0.5, 1 - t), c.map(v => v * (0.55 + 0.5 * t)), [t * 0.35, 1]]; k.quad(m(-1, 0), m(1, 0), m(1, 1), m(-1, 1)); } },
  };
  const ROCKS = { boulderA: 1, boulderB: 1, boulderC: 1, skerry: 1 }, SOFT = { sheep: 1, stag: 1 };
  // vertex normals averaged over coincident points, mixed with the facet normal by `soft`
  function softNormals(p, n, soft) {
    const m = new Map(), out = new Float32Array(p.length), key = i => Math.round(p[i] * 50) + ',' + Math.round(p[i + 1] * 50) + ',' + Math.round(p[i + 2] * 50);
    for (let i = 0; i < p.length; i += 3) { const k = key(i); let v = m.get(k); if (!v) m.set(k, v = [0, 0, 0]); v[0] += n[i]; v[1] += n[i + 1]; v[2] += n[i + 2]; }
    for (let i = 0; i < p.length; i += 3) { const v = m.get(key(i)), l = Math.hypot(...v) || 1; for (let q = 0; q < 3; q++) out[i + q] = n[i + q] * (1 - soft) + v[q] / l * soft; const w = Math.hypot(out[i], out[i + 1], out[i + 2]) || 1; for (let q = 0; q < 3; q++) out[i + q] /= w; }
    return out;
  }
  // give a plain vertex-coloured geometry the attributes this material reads
  function furnish(geo, name) {
    if (geo.attributes.aFx) return geo;
    const p = geo.attributes.position.array, n0 = geo.attributes.normal ? geo.attributes.normal.array : (geo.computeVertexNormals(), geo.attributes.normal.array), V = p.length / 3, uv = new Float32Array(V * 2);
    const rock = ROCKS[name], cell = rock ? CELL.rock : CELL.plain, col = geo.attributes.color.array;
    for (let i = 0; i < V; i++) {
      const f = i - i % 3, ax = Math.abs(n0[f * 3]), ay = Math.abs(n0[f * 3 + 1]), az = Math.abs(n0[f * 3 + 2]), x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
      let u, v; if (ay > ax && ay > az) { u = x; v = z; } else if (ax > az) { u = z; v = y; } else { u = x; v = y; }
      const s = rock ? (name === 'skerry' ? 0.10 : 0.2) : 0.035, q = cellUV(cell, clamp(0.5 + u * s, 0, 1), clamp(0.5 - v * s, 0, 1)); uv[i * 2] = q[0]; uv[i * 2 + 1] = q[1];
      if (rock) { const g = (col[i * 3] + col[i * 3 + 1] + col[i * 3 + 2]) / 3, hi = name === 'skerry' ? 0.75 : 0.62, k = clamp(0.62 + 0.3 * y, 0.6, 1); col[i * 3] = g * hi * 1.04 * k; col[i * 3 + 1] = g * hi * k; col[i * 3 + 2] = g * hi * 0.95 * k; }
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('aFx', new THREE.BufferAttribute(new Uint8Array(V * 4), 4, true));
    if (rock || SOFT[name]) geo.setAttribute('normal', new THREE.BufferAttribute(softNormals(p, n0, rock ? 0.55 : 0.9), 3));
    return geo;
  }
  // the prop library as flat arrays for the per-chunk bake. n0 = the ORIGINAL vertex
  // count: the bake still budgets with it, so exactly the same props get placed.
  let dressed = null;
  function dress(geos) {
    if (dressed) return dressed;
    dressed = {}; let s = 300;
    for (const name in geos) {
      const n0 = geos[name].attributes.position.count; let a;
      const make = TREEGEO[name] || PROPGEO[name];
      if (make) { const k = kit(); make(k, rngOf(++s)); a = k.arrays(); }
      else { const t = furnish(geos[name], name).attributes; a = { p: t.position.array, nrm: t.normal.array, uv: t.uv.array, c: t.color.array, fx: null, n: n0 }; }
      a.n0 = n0; dressed[name] = a;
    }
    return dressed;
  }

  // ---------- near-ground tufts (desktop only): one instanced draw call ----------
  // Instances sit on a lattice that wraps around the camera (periods divide 1920 m,
  // so a tuft keeps its place for ever) and grow in with distance: nothing pops.
  const tuftUniforms = { uBiome: { value: null }, uSnow: { value: 1e4 } };
  const tuftGLSL = map => {
    const P = PAL[map];
    return { head: `
    ${ATMO.groundGLSL}
    attribute vec4 aT; attribute float aL; uniform sampler2D uBiome, tMacro; uniform float uSnow; vec3 tuftPos;`,
    normal: `
    vec3 objectNormal = vec3(0.0, 1.0, 0.0);
    {
      vec2 rel = mod(aT.xy * aL - (cameraPosition.xz + uOrigin) + aL * 0.5, aL) - aL * 0.5, w = cameraPosition.xz + rel;
      vec2 g = atmoGround(w), q = w + uOrigin; vec4 bio = texture2D(uBiome, (q / 3.0 + 0.5) / 640.0);
      float hx = atmoGround(w + vec2(1.5, 0.0)).x - g.x, hz = atmoGround(w + vec2(0.0, 1.5)).x - g.x;
      objectNormal = normalize(vec3(-hx, 1.5, -hz));
      float d = length(vec3(rel, g.x - cameraPosition.y)), s = smoothstep(aL * 0.49, aL * 0.30, d) * g.y;
      s *= step(1.7, g.x) * smoothstep(0.80, 0.90, objectNormal.y) * step(g.x, uSnow + 8.0 * aT.z) * step(bio.r, 0.35) * step(bio.b, 0.35) * step(bio.a, 0.55);
      vec4 m0 = texture2D(tMacro, q / 1920.0) - 0.5, m1 = texture2D(tMacro, mat2(5.0, -2.0, 2.0, 5.0) * q / 1920.0) - 0.5;
      vec4 m2 = texture2D(tMacro, mat2(-16.0, 37.0, -37.0, -16.0) * q / 1920.0) - 0.5;
      // how bare is it here? the same test the terrain shader uses for stony ground
      float sl = 1.0 - objectNormal.y, rn = 0.10 * m1.a + 0.10 * m2.b, bare = bio.r;
      ${map === 'coastal' ? 'bare = smoothstep(0.14, 0.24, sl + rn);' : 'float hi = smoothstep(uSnow - 38.0, uSnow + 2.0, g.x + 40.0 * m1.r + 24.0 * m0.b); bare = max(bare, max(smoothstep(0.17, 0.27, sl + rn) * smoothstep(20.0, 45.0, g.x), hi * smoothstep(-0.30, 0.05, m1.b + 0.6 * m2.g + 0.5 * hi)));'}
      // clumps: dense in some hollows, nothing at all between them
      float clump = smoothstep(-0.02, 0.24, m2.a + 0.7 * m1.a + 0.45 * m2.r + 0.10 * bio.g);
      s *= step(aT.w, mix(0.03 + 0.97 * clump, 0.05 + 0.12 * clump, bare) * (1.0 - 0.6 * bio.a));
      float lush = clamp(0.5 + 1.2 * m0.r + 0.8 * m1.g - 0.012 * max(g.x - 18.0, 0.0), 0.0, 1.0), pick = fract(aT.w * 37.0 + aT.z * 5.0);
      vec3 c = mix(${v3(P.G2)}, ${v3(P.G1)}, smoothstep(0.15, 0.85, lush)); c = mix(c, ${v3(P.G3)}, 0.8 * smoothstep(0.12, 0.30, m1.b + 0.5 * m0.g));
      float cell = ${CELL.grass}.0, size = (0.20 + 0.42 * aT.z * aT.z * aT.z + 0.24 * clump * aT.z), leafy = 1.0, flat_ = ${ROSETTE}.0;
      if (pick < 0.12 + 0.5 * bio.g + 0.25 * bare) { cell = ${CELL.dry}.0; c = mix(c, ${v3(P.DRY)}, 0.42) * 0.85; }
      ${map === 'coastal' ? '' : `if (aT.z < smoothstep(0.03, 0.16, m0.b + 0.55 * m1.b + 0.45 * m2.r) * smoothstep(20.0, 48.0, g.x) * ${map === 'highland' ? 'bio.g' : '0.5'} * 1.1 * (1.0 - bare)) { cell = ${CELL.heather}.0; c = vec3(0.23, 0.225, 0.205); size = 0.35 + 0.6 * aT.w; }`}
      if (pick > mix(0.96, 0.35, bare)) { cell = flat_ = ${STONES}.0; c = ${v3(P.SCR)} * (0.55 + 0.35 * aT.z); size = min(size * 0.6, 0.42); leafy = 0.0; }
      size *= mix(1.0, 0.55, bio.a) * (0.80 + aL * 0.0016);
      // upright cards from the side; a rosette lying in the turf when looked down on
      float el = abs(normalize(cameraPosition - vec3(w.x, g.x, w.y)).y), a = aT.z * 6.283 + aT.w * 17.0, up = position.y; vec2 dir = vec2(cos(a), sin(a));
      if (position.z > 1.5) {
        size *= smoothstep(0.30, 0.65, el) * mix(0.85, 1.0, leafy); if (cell == 11.0) c = vec3(0.105, 0.075, 0.085); vec2 r2 = position.xy - vec2(0.0, 0.5), fl = (dir * r2.x + vec2(-dir.y, dir.x) * r2.y) * size * s * 1.3;
        tuftPos = vec3(w.x + fl.x, g.x + (0.10 + 0.14 * leafy) * size * s - (objectNormal.x * fl.x + objectNormal.z * fl.y) / objectNormal.y, w.y + fl.y); cell = flat_; up = 0.35 + 0.4 * position.y; vTint = c * mix(0.95, 0.88, leafy);
        vMapUv = (vec2(mod(cell, 4.0), floor(cell / 4.0)) + vec2(0.5 + r2.x * 0.96, 0.5 - r2.y * 0.96)) / 4.0;
      } else {
        if (position.z > 0.5) dir = vec2(-dir.y, dir.x);
        size *= 1.0 - smoothstep(0.62, 0.88, el);
        tuftPos = vec3(w.x, g.x - 0.06, w.y) + (vec3(dir.x, 0.0, dir.y) * position.x * 1.15 + vec3(0.0, up, 0.0)) * size * s;
        tuftPos.xz += swayAt(w, up * size * s * 2.5) * leafy;
        vMapUv = (vec2(mod(cell, 4.0), floor(cell / 4.0)) + vec2(0.5 + position.x * 0.96, 0.985 - 0.96 * up)) / 4.0;
        vTint = c * (0.52 + 0.55 * up);
      }
      vFx = vec4(0.0, 1.0, 0.0, 1.0);
    }` };
  };
  function tufts(map, wind) {
    if (!HI) return null;
    const g = new THREE.InstancedBufferGeometry(), r = rngOf(5150), A = [], L = [];
    for (const [per, n] of [[60, 60], [120, 56], [240, 66]]) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { A.push((i + r()) / n, (j + r()) / n, r(), r()); L.push(per); }
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0, -0.5, 0, 1, 0.5, 0, 1, 0.5, 1, 1, -0.5, 1, 1, -0.5, 0, 2, 0.5, 0, 2, 0.5, 1, 2, -0.5, 1, 2], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(24), 2)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 8, 9, 10, 8, 10, 11]);
    g.setAttribute('aT', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g.setAttribute('aL', new THREE.InstancedBufferAttribute(new Float32Array(L), 1));
    g.instanceCount = L.length;
    tuftUniforms.uSnow.value = map === 'alpine' ? 52 : map === 'highland' ? 165 : 1e4;
    const m = new THREE.Mesh(g, foliageMaterial('tuft', wind, map)); m.frustumCulled = false; m.receiveShadow = true;
    return m;
  }

  // ---------- landing strip: the same turf, mown in stripes, worn where wheels touch, painted ----------
  const stripGLSL = `
  varying vec4 vS;                                             // metres along, across; length, width
  float bx1(float x, float half_, float f) { return clamp((half_ - abs(x)) / max(f, 0.02) + 0.5, 0.0, 1.0); }
  void stripPaint(vec3 P, float dist) {
    float a = vS.x, b = vS.y, sf = floor(vS.w / 100.0 + 0.001), L = vS.z * 0.5, W = (vS.w - sf * 100.0) * 0.5, fa = fwidth(a), fb = fwidth(b), e = min(L - abs(a), W - abs(b));
    vec4 m1 = texture2D(tMacro, mat2(5.0, -2.0, 2.0, 5.0) * P.xz / 1920.0) - 0.5, m2 = texture2D(tMacro, mat2(-16.0, 37.0, -37.0, -16.0) * P.xz / 1920.0) - 0.5;
    float near = 1.0 - smoothstep(60.0, 240.0, dist);
    vec4 d = texture(tDet, vec3(mat2(480.0, -360.0, 360.0, 480.0) / 1920.0 * P.xz * 1.5, sf < 0.5 ? 0.0 : sf + 2.0));
    if (e < 0.35 + 0.9 * (m2.a + d.b - 0.5) * near) discard;         // ragged mown edge
    float sw = W / 5.0, st = b / sw + 0.10 * m2.r + 0.05 * m1.a, k = smoothstep(0.30 - fb / sw, 0.70 + fb / sw, abs(fract(st * 0.5) * 2.0 - 1.0));
    k = mix(k, 0.5, smoothstep(0.35, 1.0, fb / sw));
    vec3 c = mix(${v3(0x71854f)}, ${v3(0x647a47)}, k) * (1.0 + 0.22 * m1.a + 0.20 * m2.g) * mix(1.0, 0.55 + 0.9 * d.a, near);
    // wear: two wheel-scuffed touchdown areas and a faint track down the middle
    float td = exp(-pow((abs(a) - (L - 34.0)) / 20.0, 2.0)) * exp(-pow(b / (W * 0.30), 2.0)), tr = 0.35 * exp(-pow(b / (W * 0.12), 2.0));
    float wear = smoothstep(0.35, 0.85, max(td, tr) + 0.9 * m2.b + 0.5 * m2.r + (0.4 - d.b) * 0.5 * near);
    c = mix(c, ${v3(0x9b8a5e)} * (0.7 + 0.6 * d.a), wear * 0.62);
    vec3 paint = vec3(0.62, 0.63, 0.58);
    if (sf > 0.5) {
      // wheel or ski tracks: a few long, wandering pairs, strongest where everyone touches down
      float b1 = b + 1.6 * sin(a * 0.021 + 1.0) + 2.0 * m1.a, tk = abs(abs(b1) - 1.1), t2 = abs(abs(b - 0.22 * W - 2.4 * sin(a * 0.016)) - 1.0);
      float track = max(bx1(tk, 0.28, fb), 0.7 * bx1(t2, 0.22, fb)) * smoothstep(-0.35, 0.10, m2.r + 0.5 * td);
      float q = 1.0 + 0.30 * m1.a + 0.28 * m2.g;
      if (sf < 1.5) {            // rolled gravel: pale fines on the crown, grass creeping in at the sides
        c = mix(${v3(0x8f897c)}, ${v3(0xa39b8a)}, smoothstep(W, 0.0, abs(b))) * q * mix(1.0, 0.45 + 1.1 * d.a, near) * (1.0 - 0.22 * track);
        c = mix(c, ${v3(0x6c7a49)}, 0.75 * smoothstep(W - 4.5, W - 0.5, abs(b) + 7.0 * (m2.a + 0.5 * m2.b)));
      } else if (sf < 2.5) {     // beach: raked and rolled while damp, so darker and flatter than the sand around it
        c = ${v3(0xb8a680)} * q * mix(1.0, 0.75 + 0.5 * d.a, near) * (1.0 - 0.30 * track);
        c *= 1.0 - 0.20 * smoothstep(0.02, 0.30, m2.b + 0.5 * m1.a);
      } else {                   // piste-bashed snow: greyer than fresh, ribbed along its length
        c = vec3(0.40, 0.47, 0.57) * (1.0 + 0.12 * m1.a + 0.12 * m2.g) * (1.0 - 0.16 * track);
        c *= 1.0 + 0.10 * sin(b * 12.566) * smoothstep(0.30, 0.10, fb);
        c *= 0.94 + 0.06 * k;
        paint = ${v3(0xa82a10)};
      }
      wear *= 0.35;
    }
    // whitewash on grass: keys and a bar at each threshold, centreline dashes, edge ticks
    float t = L - abs(a), w = bx1(t - 2.6, 0.6, fa) * bx1(b, W - 0.8, fb);
    float key = W / 4.0, kb = abs(fract(b / key) - 0.5) * key;
    w = max(w, bx1(t - 10.0, 5.0, fa) * bx1(b, W - 0.8, fb) * mix(bx1(kb, key * 0.20, fb), 0.42, smoothstep(0.4, 1.2, fb / key)));
    float per = vS.z * 0.095; w = max(w, bx1(mod(a, per) - per * 0.5, per * 0.16, fa) * bx1(b, max(0.32, W * 0.022), fb) * step(18.0, t));
    w = max(w, bx1(mod(a, 30.0) - 15.0, 2.4, fa) * bx1(W - abs(b) - 1.5, 0.40, fb));
    w *= clamp(0.86 - 0.6 * smoothstep(0.40, 0.80, d.b) * near - 0.6 * smoothstep(0.02, 0.30, m2.a + 0.5 * m2.b) - 0.4 * wear, 0.0, 1.0);
    gAlb = mix(c, paint, w);
    gVeg = sf > 0.5 ? 0.0 : 1.0 - w; gAO = mix(1.0, 0.75 + 0.45 * d.b, near); gGloss = 0.0;
  }`;
  const _tuft = {};
  for (const m of ['alpine', 'coastal', 'highland']) _tuft[m] = HI ? tuftGLSL(m) : null;
  return { HI, CELL, macro1, tDet, PAL, terrainMaterial, foliageMaterial, tufts, tuftUniforms, spruce, billboard, dress, furnish, kit, lin, plainUV: () => cellUV(CELL.plain, 0.5, 0.5) };
})();

