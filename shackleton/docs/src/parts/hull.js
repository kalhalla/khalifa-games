  // ============================================================
  // STARSHIP WRECK (rebuilt v0.26.0)
  //
  // The ship that brought him here, toppled on its side. Built standing:
  // local +Y runs tail (0) to nose (18.6), angle a goes round the hull with
  // 0° = the side it lies on, 90° = the hatch flank (world +Z), 180° = top,
  // 270° = far flank. The last lines lay it down (nose to +X). The group is
  // scaled ×2 by the caller, so 0.1 here is 20 cm in the world.
  //
  // It is SOLID: no holes. Near the tail the plating is crushed, scorched and
  // partly gone, but behind a lost plate there is always the pressure hull.
  //
  // One skin mesh carries all plating: every plate is real geometry with a
  // bevelled edge and a dark gap round it, painted by one canvas (lettering,
  // soot, dust, rivets drawn along the SAME plate edges). Everything bolted
  // on goes through AK.batch(). A plain cylinder inside casts the shadow, so
  // the plates cannot speckle themselves in the low sun, and another plain
  // shape answers the camera's ray test instead of 30,000 triangles.
  // ============================================================
  const EXT_HR = 2.2, EXT_HH = 14.0, EXT_NOSE = 4.6, EXT_SKIRT = 0.8;
  const EXT_DOOR = { a0: 50, a1: 113, y0: 6.2, y1: 7.9 };        // the doorway cut in the skin (see HATCH)
  const EXT_ZONE = { a0: 40, a1: 127, y0: 5.55, y1: 8.55 };      // the painted zone round it
  function ext_hullR(y) {
    if (y < 0) return EXT_HR * (0.995 + (y / EXT_SKIRT) * 0.095);
    if (y <= EXT_HH) return EXT_HR;
    const t = Math.min(1, (y - EXT_HH) / EXT_NOSE); return EXT_HR * Math.pow(1 - Math.pow(t, 1.9), 0.62) + 0.001;
  }
  // point on the hull, h above the nominal skin; the nose carries one big dent
  function ext_hullPt(aDeg, y, h) {
    const a = aDeg * Math.PI / 180; let r = ext_hullR(y) + (h || 0), yy = y;
    if (y > EXT_HH) {
      const t = (y - EXT_HH) / EXT_NOSE, da = Math.atan2(Math.sin(a - Math.PI * 0.83), Math.cos(a - Math.PI * 0.83));
      const k = Math.exp(-(da * da) / 0.09 - Math.pow((t - 0.38) / 0.17, 2)); r *= 1 - 0.22 * k; yy -= 0.25 * k;
    }
    return [Math.cos(a) * r, yy, Math.sin(a) * r];
  }
  // batch frame standing on the hull: +Z out, +Y to the nose, +X round the hull
  function ext_on(b, aDeg, y, h) { return b.frame(ext_hullPt(aDeg, y, h || 0), [0, Math.PI / 2 - aDeg * Math.PI / 180, 0]); }
  // stencil on the hull. turn 0 = "up is the nose", +90 reads normally from the hatch side, -90 from the far side
  function ext_onDecal(d, g, aDeg, y, h, turn) {
    const q = new THREE.Quaternion().setFromAxisAngle(_extUp, Math.PI / 2 - aDeg * Math.PI / 180).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), (turn || 0) * Math.PI / 180));
    const e = new THREE.Euler().setFromQuaternion(q); d.add(g, ext_hullPt(aDeg, y, h), [e.x, e.y, e.z]);
  }
  // curved bar hugging the hull: radii r0..r1, y0..y1, angles in degrees, chamfered outer edges
  function ext_arcBox(r0, r1, y0, y1, a0, a1, n, bev) {
    const P = [], c = bev == null ? 0.02 : bev, prof = [[r0, y0], [r1 - c, y0], [r1, y0 + c], [r1, y1 - c], [r1 - c, y1], [r0, y1]];
    const at = (k, a) => [Math.cos(a) * prof[k][0], prof[k][1], Math.sin(a) * prof[k][0]], full = a1 - a0 >= 360;
    for (let i = 0; i < n; i++) { const A = (a0 + (a1 - a0) * i / n) * Math.PI / 180, B = (a0 + (a1 - a0) * (i + 1) / n) * Math.PI / 180;
      for (let k = 0; k < 5; k++) P.push(...at(k, A), ...at(k + 1, A), ...at(k, B), ...at(k, B), ...at(k + 1, A), ...at(k + 1, B)); }
    if (!full) for (const [a, f] of [[a0, 0], [a1, 1]]) { const A = a * Math.PI / 180; for (let k = 1; k < 5; k++) P.push(...at(0, A), ...at(f ? k : k + 1, A), ...at(f ? k + 1 : k, A)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); g.userData.noCast = a1 - a0 > 20; return g;
  }

  // ── plate layout ── shared by the geometry and the paint
  function ext_hullPlates() {
    const R = ext_dice(4242), L = [], add = (a0, a1, y0, y1, o) => L.push(Object.assign({ a0, a1, y0, y1, tone: 0.93 + R() * 0.09, tilt: (R() - 0.5) * 0.055 }, o));
    const row = (y0, y1, cuts, f) => { for (let i = 0; i < cuts.length - 1; i++) add(cuts[i], cuts[i + 1], y0, y1, f ? f(i) : null); };
    const crush = { crumple: 1 }, gone = { gone: 1 };
    // hatch flank up to the spine
    row(0, 1.25, [79, 112, 146, 180], i => i === 2 ? crush : null);
    row(1.25, 2.4, [79, 126, 158, 180], i => i === 2 ? crush : i === 1 ? gone : null);
    row(2.4, 3.42, [79, 112, 146, 180]);
    row(3.58, 4.6, [79, 118, 142, 180]);
    row(4.6, 5.55, [79, 109, 142, 180]);
    row(5.55, 6.2, [40, 82, 127]); row(6.2, 7.9, [113, 127]); row(7.9, 8.55, [40, 82, 127]);
    row(5.55, 7.05, [127, 153, 180]); row(7.05, 8.55, [127, 160, 180]);
    row(8.55, 9.42, [79, 126, 150, 180]);
    row(9.58, 10.8, [79, 126, 152, 180]); row(10.8, 12.45, [79, 126, 180]); row(12.45, 14, [79, 116, 148, 180]);
    // far flank
    row(0, 1.5, [180, 206, 236, 281], () => crush);
    row(1.5, 2.6, [180, 214, 246, 281], i => i === 0 ? crush : i === 1 ? gone : null);
    row(2.6, 3.42, [180, 220, 250, 281]);
    row(3.58, 5.9, [180, 208, 238, 281]); row(5.9, 7.7, [180, 220, 246, 281]); row(7.7, 9.42, [180, 212, 238, 281]);
    row(9.58, 10.9, [180, 206, 236, 281]); row(10.9, 12.45, [180, 236, 281]); row(12.45, 14, [180, 212, 246, 281]);
    // skirt, all the way round
    row(-0.8, 0, [40, 80, 120, 160, 200, 240, 280, 320], i => ({ soot: 1, crumple: i === 5 ? 1 : 0 }));
    // nose
    row(14, 15.35, [79, 118, 160, 200, 242, 281], i => i === 1 ? { crumple: 0.7 } : null);
    row(15.35, 16.6, [79, 128, 172, 226, 281], i => i === 1 ? { crumple: 0.7 } : null);
    row(16.6, 17.65, [40, 100, 160, 220, 280, 320]);
    row(17.65, 18.58, [0, 90, 180, 270, 360], () => ({ tip: 1 }));
    return L;
  }
  const EXT_ACCESS = [   // access hatches: angle, y, width round the hull, length along it
    [100, 4.02, 0.5, 0.4], [160, 4.95, 0.5, 0.34], [142, 7.85, 0.52, 0.66], [104, 13.15, 0.62, 0.5], [165, 13.2, 0.44, 0.6], [138, 10.2, 0.42, 0.42],
    [262, 6.8, 0.66, 0.6], [198, 8.6, 0.42, 0.6], [228, 4.4, 0.52, 0.66], [264, 13.2, 0.6, 0.5], [197, 5.2, 0.4, 0.5], [232, 6.9, 0.4, 0.66], [196, 12.9, 0.4, 0.5],
  ];

  // ── paint ── u = angle / 360, v = along the ship from the skirt's end to the tip
  const ext_hullV = (y) => (y + EXT_SKIRT) / (EXT_HH + EXT_NOSE + EXT_SKIRT);
  function ext_paintHull(plates) {
    const W = 2048, H = 2560, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'), R = ext_dice(9091), U = (a) => a / 360 * W, V = (y) => (1 - ext_hullV(y)) * H, PX = H / 19.4;   // PX = pixels per unit along the hull
    x.fillStyle = '#b3b0a7'; x.fillRect(0, 0, W, H);
    // the painted zone round the airlock, rounded at its upper corners
    const Z = EXT_ZONE; x.save(); x.beginPath(); x.roundRect(U(Z.a0), V(Z.y1), U(Z.a1) - U(Z.a0), V(Z.y0) - V(Z.y1), 62); x.fillStyle = '#bd4418'; x.fill();
    x.lineWidth = 5; x.strokeStyle = '#d9d2c2'; x.beginPath(); x.roundRect(U(Z.a0) + 14, V(Z.y1) + 14, U(Z.a1) - U(Z.a0) - 28, V(Z.y0) - V(Z.y1) - 28, 50); x.stroke(); x.restore();
    // two thin bands near the nose
    x.fillStyle = '#bd4418'; x.fillRect(0, V(13.35), W, 34); x.fillRect(0, V(13.02), W, 9);
    // grey service band where the raceway starts
    x.fillStyle = '#8d8e8f'; x.fillRect(0, V(9.42), W, 2);
    for (const p of plates) {
      const X = U(p.a0), Y = V(p.y1), w = U(p.a1) - X, h = V(p.y0) - Y;
      // settled grime just inside the edges, worn paint on the edge itself
      for (let i = 0; i < 4; i++) { x.strokeStyle = 'rgba(70,64,56,0.10)'; x.lineWidth = 4 + i * 7; x.strokeRect(X, Y, w, h); }
      // rivets along the edges
      const riv = (rx, ry) => { x.fillStyle = 'rgba(52,50,48,0.62)'; x.fillRect(rx - 2, ry - 1.5, 4, 4); x.fillStyle = 'rgba(232,228,218,0.6)'; x.fillRect(rx - 2, ry - 2.5, 4, 1.6); };
      const nx = Math.max(2, Math.round(w / 19)), ny = Math.max(2, Math.round(h / 19));
      for (let i = 0; i <= nx; i++) for (const yy of [Y + 11, Y + h - 11]) riv(X + 11 + (w - 22) * i / nx, yy);
      for (let i = 1; i < ny; i++) for (const xx of [X + 11, X + w - 11]) riv(xx, Y + 11 + (h - 22) * i / ny);
      // a weld seam across the bigger plates
      if (h > 130 && w > 120 && R() < 0.75) { const yy = Y + h * (0.35 + R() * 0.3); x.fillStyle = 'rgba(86,82,76,0.5)'; x.fillRect(X + 18, yy, w - 36, 2.5); x.fillStyle = 'rgba(226,222,212,0.28)'; for (let q = X + 18; q < X + w - 20; q += 6) x.fillRect(q, yy - 1.5, 3, 1.6); }
      // chipped corners and edges
      for (let i = 0; i < 9; i++) { const e = R() < 0.5; x.fillStyle = R() < 0.6 ? 'rgba(96,94,92,0.75)' : 'rgba(60,57,54,0.6)'; x.fillRect(e ? X + R() * w : (R() < 0.5 ? X + 2 : X + w - 6), e ? (R() < 0.5 ? Y + 2 : Y + h - 6) : Y + R() * h, 2 + R() * 6, 2 + R() * 5); }
      // streaks that ran toward the tail while it stood
      if (R() < 0.55) for (let i = 0; i < 3; i++) { const sx = X + 12 + R() * (w - 24), l = h * (0.3 + R() * 0.6), g = x.createLinearGradient(0, Y, 0, Y + l); g.addColorStop(0, 'rgba(84,76,66,0.30)'); g.addColorStop(1, 'rgba(84,76,66,0)'); x.fillStyle = g; x.fillRect(sx, Y + 6, 3 + R() * 7, l); }
    }
    // lettering. Glyphs are drawn mirrored: the canvas is seen from inside the hull.
    ['K', 'H', 'A', 'L'].forEach((ch, i) => { for (const u of [0.29, 0.71]) {
      x.save(); x.setTransform(-1, 0, 0, PX / (2048 / 14), u * W, V(14 * (0.86 - i * 0.068)));
      x.font = '900 190px "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(27,29,33,0.94)'; x.fillText(ch, 0, 0); x.restore(); } });
    for (const [u, s] of [[0.30, 1], [0.70, -1]]) for (const v of [0.22, 0.36]) {   // "UP" points at the nose: it was built to stand
      x.save(); x.setTransform(0, -s * 0.92, -s, 0, u * W, V(14 * v)); x.font = '700 62px "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(176,66,24,0.92)'; x.fillText('UP ▲', 0, 0); x.restore(); }
    // scuffs through the lettering and paint
    for (let i = 0; i < 520; i++) { x.fillStyle = `rgba(${R() < 0.6 ? '178,174,165' : '92,86,78'},${0.25 + R() * 0.5})`; x.fillRect(U(70 + R() * 220), R() * H, 1 + R() * 3, 2 + R() * 13); }
    // engine soot: heavy at the skirt, gone by a third of the way up
    let g = x.createLinearGradient(0, V(-0.8), 0, V(3.6)); g.addColorStop(0, 'rgba(20,18,16,0.93)'); g.addColorStop(0.2, 'rgba(24,21,18,0.72)'); g.addColorStop(0.5, 'rgba(34,29,25,0.30)'); g.addColorStop(1, 'rgba(34,29,25,0)');
    x.fillStyle = g; x.fillRect(0, V(3.6), W, V(-0.8) - V(3.6));
    for (let i = 0; i < 120; i++) { const a = 60 + R() * 240, l = 1 + R() * 3.6; g = x.createLinearGradient(0, V(-0.4), 0, V(l)); g.addColorStop(0, `rgba(20,17,15,${0.25 + R() * 0.35})`); g.addColorStop(1, 'rgba(20,17,15,0)'); x.fillStyle = g; x.fillRect(U(a), V(l), 4 + R() * 20, V(-0.4) - V(l)); }
    // scorch where it was hit: the far side of the tail, and the dented nose
    for (const [a, y, r, k] of [[222, 1.2, 260, 0.75], [250, 2.3, 170, 0.6], [168, 1.5, 170, 0.6], [149, 15.75, 190, 0.5], [160, 14.7, 120, 0.35]]) {
      g = x.createRadialGradient(U(a), V(y), 8, U(a), V(y), r); g.addColorStop(0, `rgba(22,18,15,${k})`); g.addColorStop(0.55, `rgba(38,30,24,${k * 0.5})`); g.addColorStop(1, 'rgba(60,48,38,0)'); x.fillStyle = g; x.fillRect(U(a) - r, V(y) - r, r * 2, r * 2); }
    // regolith: thick along the ground line on both flanks, a thin film on top
    const dust = '132,125,114';
    for (const [a0, a1] of [[56, 92], [304, 268]]) { g = x.createLinearGradient(U(a0), 0, U(a1), 0); g.addColorStop(0, `rgba(${dust},0.92)`); g.addColorStop(0.3, `rgba(${dust},0.62)`); g.addColorStop(1, `rgba(${dust},0)`); x.fillStyle = g; x.fillRect(Math.min(U(a0), U(a1)), 0, Math.abs(U(a1) - U(a0)), H); }
    for (let i = 0; i < 420; i++) { const s = R() < 0.5, k = R() * R(), a = s ? 58 + k * 46 : 302 - k * 46, r = 8 + R() * 34; x.fillStyle = `rgba(${dust},${0.10 + R() * 0.16})`; x.beginPath(); x.ellipse(U(a), R() * H, r * 0.7, r * 1.6, 0, 0, 7); x.fill(); }
    for (let i = 0; i < 260; i++) { const a = 180 + (R() + R() - 1) * 48, r = 12 + R() * 44; x.fillStyle = `rgba(${dust},${0.05 + R() * 0.09})`; x.beginPath(); x.ellipse(U(a), R() * H, r * 0.8, r * 1.5, 0, 0, 7); x.fill(); }
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 60, H);   // plain strip for parts coloured by vertex (this side is buried)
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
  }

  // ── skin geometry ──
  function ext_buildSkin(plates) {
    const P = [], N = [], T = [], C = [], R = ext_dice(777), DEG = 180 / Math.PI, V3 = THREE.Vector3;
    const u = new V3(), w = new V3(), n = new V3();
    const nrm = (a, y) => { const p = ext_hullPt(a - 0.5, y), q = ext_hullPt(a + 0.5, y), r = ext_hullPt(a, y - 0.03), s = ext_hullPt(a, y + 0.03);
      u.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); w.set(s[0] - r[0], s[1] - r[1], s[2] - r[2]); n.crossVectors(w, u).normalize(); return [n.x, n.y, n.z]; };
    const bumpN = (a, y, hh, f) => { const p = ext_hullPt(a - 0.6, y, hh + f(a - 0.6, y)), q = ext_hullPt(a + 0.6, y, hh + f(a + 0.6, y)), r = ext_hullPt(a, y - 0.025, hh + f(a, y - 0.025)), s = ext_hullPt(a, y + 0.025, hh + f(a, y + 0.025));
      u.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); w.set(s[0] - r[0], s[1] - r[1], s[2] - r[2]); n.crossVectors(w, u).normalize(); return [n.x, n.y, n.z]; };
    // vertex = [position, normal | null (flat), uv]
    const tri = (a, b, c, col, out) => {
      u.set(b[0][0] - a[0][0], b[0][1] - a[0][1], b[0][2] - a[0][2]); w.set(c[0][0] - a[0][0], c[0][1] - a[0][1], c[0][2] - a[0][2]); n.crossVectors(u, w); if (n.lengthSq() < 1e-14) return; n.normalize();
      if (n.x * out[0] + n.y * out[1] + n.z * out[2] < 0) { const t = b; b = c; c = t; n.negate(); }
      for (const v of [a, b, c]) { P.push(...v[0]); if (v[1]) N.push(...v[1]); else N.push(n.x, n.y, n.z); T.push(...v[2]); C.push(...col); } };
    const quad = (a, b, c, d, col, out) => { tri(a, b, c, col, out); tri(a, c, d, col, out); };
    const uvAt = (a, y, plain) => plain ? [0.012, 0.5] : [a / 360, ext_hullV(y)];
    // one bevelled plate
    function patch(a0, a1, y0, y1, o) {
      const Rr = Math.max(0.35, ext_hullR((y0 + y1) / 2)), gap = o.gap == null ? 0.013 : o.gap, bev = o.bev == null ? 0.017 : o.bev, h = o.h == null ? 0.012 : o.h, base = o.base == null ? -0.016 : o.base;
      const A0 = a0 + gap / Rr * DEG, A1 = a1 - gap / Rr * DEG, Y0 = y0 + gap, Y1 = y1 - gap, bd = bev / Rr * DEG, col = o.col || [1, 1, 1], na = o.na || Math.max(1, Math.round((a1 - a0) / 5)), ny = o.ny || 1;
      const mid = nrm((a0 + a1) / 2, (y0 + y1) / 2), disp = o.disp || (() => 0), V = (a, y, hh) => {
        const m = o.flat ? null : o.bumpy ? bumpN(a, y, hh, disp) : nrm(a, y); if (m && o.tilt) { m[1] += o.tilt; const l = Math.hypot(...m); m[0] /= l; m[1] /= l; m[2] /= l; }
        return [ext_hullPt(a, y, hh + disp(a, y)), m, uvAt(a, y, o.plain)]; };
      const G = []; for (let j = 0; j <= ny; j++) { G.push([]); for (let i = 0; i <= na; i++) G[j].push(V(A0 + bd + (A1 - A0 - 2 * bd) * i / na, Y0 + bev + (Y1 - Y0 - 2 * bev) * j / ny, h)); }
      for (let j = 0; j < ny; j++) for (let i = 0; i < na; i++) quad(G[j][i], G[j][i + 1], G[j + 1][i + 1], G[j + 1][i], col, mid);
      const e = (a, y) => [ext_hullPt(a, y, base + disp(a, y) * 0.8), null, uvAt(a, y, o.plain)], fl = (v) => [v[0], null, v[2]], ec = o.edge || col;
      const am = (a0 + a1) / 2 / DEG, side = (s) => [-Math.sin(am) * s + mid[0] * 0.5, mid[1] * 0.5, Math.cos(am) * s + mid[2] * 0.5];
      for (let i = 0; i < na; i++) { const p = A0 + (A1 - A0) * i / na, q = A0 + (A1 - A0) * (i + 1) / na;
        quad(e(p, Y0), e(q, Y0), fl(G[0][i + 1]), fl(G[0][i]), ec, [mid[0] * 0.5, -1, mid[2] * 0.5]); quad(e(p, Y1), e(q, Y1), fl(G[ny][i + 1]), fl(G[ny][i]), ec, [mid[0] * 0.5, 1, mid[2] * 0.5]); }
      for (let j = 0; j < ny; j++) { const p = Y0 + (Y1 - Y0) * j / ny, q = Y0 + (Y1 - Y0) * (j + 1) / ny;
        quad(e(A0, p), e(A0, q), fl(G[j + 1][0]), fl(G[j][0]), ec, side(-1)); quad(e(A1, p), e(A1, q), fl(G[j + 1][na]), fl(G[j][na]), ec, side(1)); }
    }
    // rounded access hatch: a dark slot with a lid in it, standing slightly proud
    function lid(ac, yc, wd, ln, h, bev, col, plain) {
      const rad = Math.min(wd, ln) * 0.24, pts = []; for (let k = 0; k < 4; k++) for (let i = 0; i <= 3; i++) { const t = (k + i / 3) * Math.PI / 2, sx = k === 0 || k === 3 ? 1 : -1, sy = k < 2 ? 1 : -1; pts.push([sx * (wd / 2 - rad) + Math.cos(t) * rad, sy * (ln / 2 - rad) + Math.sin(t) * rad]); }
      const at = (p, s, hh) => { const a = ac + (p[0] * (1 - s / (wd / 2))) / EXT_HR * DEG, y = yc + p[1] * (1 - s / (ln / 2)); return [ext_hullPt(a, y, hh), nrm(a, y), uvAt(a, y, plain)]; }, mid = nrm(ac, yc), cen = at([0, 0], 0, h);
      for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], a = at(p, bev, h), b = at(q, bev, h); tri(cen, a, b, col, mid);
        const c = at(p, 0, 0.008), d = at(q, 0, 0.008); c[1] = d[1] = null; quad(c, d, [b[0], null, b[2]], [a[0], null, a[2]], col, [mid[0] * 0.3 + (-Math.sin(ac / DEG)) * p[0], p[1], mid[2] * 0.3 + Math.cos(ac / DEG) * p[0]]); }
    }
    // pressure hull behind the plates (what you see in the gaps), open at the doorway
    const D = EXT_DOOR, dk = [0.12, 0.125, 0.135];
    { const ys = [-0.8, 0, D.y0, D.y1, 14]; for (let i = 1; i <= 8; i++) ys.push(14 + 4.58 * i / 8);
      for (let j = 0; j < ys.length - 1; j++) { const door = ys[j] === D.y0, as = []; for (let a = 0; a <= 360; a += 5) as.push(a); if (door) as.push(D.a1); as.sort((a, b) => a - b);
        for (let i = 0; i < as.length - 1; i++) { if (door && as[i] >= D.a0 && as[i + 1] <= D.a1) continue; const m = (a, y) => [ext_hullPt(a, y, y > 14 ? -0.075 : -0.024), nrm(a, y), [0.012, 0.5]];
          quad(m(as[i], ys[j]), m(as[i + 1], ys[j]), m(as[i + 1], ys[j + 1]), m(as[i], ys[j + 1]), dk, nrm((as[i] + as[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2)); } } }
    // crushed plate: a few long creases and one deep dent, pinned at the rivet line.
    // Never deeper than the gap to the pressure hull, or that would show through.
    const crumple = (p) => { const k1 = (R() - 0.5) * 5, k2 = 5 + R() * 4, f = R() * 6, cs = 0.3 + R() * 0.4, ct = 0.3 + R() * 0.4, amp = p.crumple || 1; return (a, y) => { const s = (a - p.a0) / (p.a1 - p.a0), t = (y - p.y0) / (p.y1 - p.y0), e = Math.min(1, 4 * Math.min(s, 1 - s, t, 1 - t) + 0.15);
      const fold = 1 - Math.abs(Math.sin(s * k1 + t * k2 + f)), dent = Math.exp(-((s - cs) * (s - cs) + (t - ct) * (t - ct)) * 14);
      return e * amp * (0.052 * fold * fold + 0.014 * Math.sin(s * 7 + t * 3 + f) - 0.034 * dent); }; };
    for (const p of plates) {
      const t = p.tone, col = [t, t, t * 0.99];
      if (p.gone) {   // plate lost: torn insulation over the pressure hull, with its frames
        patch(p.a0, p.a1, p.y0, p.y1, { h: -0.006, base: -0.02, gap: 0.03, bev: 0.01, plain: 1, col: [0.30, 0.215, 0.09], flat: 1, na: 9, ny: 6, disp: () => (R() - 0.6) * 0.012 }); continue; }
      if (p.tip) { patch(p.a0, p.a1, p.y0, p.y1, { plain: 1, col: [0.17, 0.17, 0.18], na: 9, ny: 5, h: 0.014 }); continue; }
      if (p.crumple) patch(p.a0, p.a1, p.y0, p.y1, { col, bumpy: 1, na: Math.round((p.a1 - p.a0) / 3.2), ny: Math.max(4, Math.round((p.y1 - p.y0) / 0.11)), disp: crumple(p), gap: 0.02 });
      else patch(p.a0, p.a1, p.y0, p.y1, { col, tilt: p.tilt, ny: p.y0 >= 14 ? 4 : 1 });
    }
    for (const [a, y, wd, ln] of EXT_ACCESS) { lid(a, y, wd + 0.05, ln + 0.05, 0.0125, 0.004, [0.10, 0.10, 0.11], true); lid(a, y, wd, ln, 0.027, 0.014, [1, 1, 0.98], false); }
    // heat shield: staggered dark tiles on the side it lies on, up to 80° on both flanks. A few are gone.
    const st = 5.2, py = 0.2;
    for (let j = 0; j * py < 17.55; j++) { const y = j * py; if (y > 16.5) continue;
      for (const s of [0, 1]) for (let i = 0; i < 7; i++) {
        const off = (j % 2) * st / 2, a = 44.4 + i * st + off, ae = a + st; if (ae > 80.8) continue;
        if (!s && y + py > EXT_ZONE.y0 && y < EXT_ZONE.y1) continue;
        const edge = i >= 5, r = R(); if (r < (edge ? 0.09 : 0.03) || (y < 2.4 && r < 0.13)) { if (i < 6) patch(s ? 360 - ae : a, s ? 360 - a : ae, y, y + py, { plain: 1, na: 1, gap: 0.02, bev: 0.006, h: 0.002, base: -0.004, col: [0.36, 0.34, 0.29] }); continue; }
        const A = s ? 360 - ae : a, B = s ? 360 - a : ae, k = 0.105 + R() * 0.07, du = Math.max(0, Math.min(1, (69 - a) / 14)) * (0.55 + R() * 0.45), q = (c, d) => c + (d - c) * du * 0.72;
        patch(A, B, y, y + py, { plain: 1, na: 1, gap: 0.006, bev: 0.012, h: 0.022, base: -0.004, tilt: (R() - 0.5) * 0.05, col: [q(k, 0.47), q(k, 0.445), q(k * 1.06, 0.41)], edge: [q(k, 0.47) * 0.5, q(k, 0.445) * 0.5, q(k, 0.41) * 0.5] });
      }
    }
    // primer bed under the tiles
    for (const [a0, a1] of [[42, 80], [280, 318]]) for (const [y0, y1] of [[0, 5.55], [5.55, 8.55], [8.55, 14], [14, 16.6]]) { if (a0 === 42 && y0 === 5.55) continue; patch(a0, a1, y0, y1, { plain: 1, h: -0.004, base: -0.02, gap: 0, bev: 0.004, col: [0.07, 0.07, 0.075], ny: y0 >= 14 ? 5 : 1 }); }
    const g = new THREE.BufferGeometry();
    for (const [k, a, z] of [['position', P, 3], ['normal', N, 3], ['uv', T, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, z));
    return g;
  }

  // Rocket-engine bell: throat at y 0 flaring down to the exit at -len.
  // v0.26.0: a real wall (outside, rim, inside) with stiffening hoops.
  function bellGeometry(rThroat, rExit, len, segs) {
    const rad = (t) => rThroat + (rExit - rThroat) * Math.pow(t, 0.62), w = rExit * 0.045, pts = [], tag = [];
    const put = (r, t, k) => { pts.push(new THREE.Vector2(r, -t * len)); tag.push([t, k]); };
    for (let i = 0; i <= 10; i++) { const t = i / 10; put(rad(t) + w, t, 0); if (i % 3 === 1) { put(rad(t + 0.012) + w * 2.4, t + 0.012, 1); put(rad(t + 0.045) + w * 2.4, t + 0.045, 1); put(rad(t + 0.055) + w, t + 0.055, 0); } }
    put(rExit + w * 2, 1.0, 1); put(rExit + w * 2, 1.03, 1); put(rExit, 1.03, 1);
    for (let i = 8; i >= 0; i--) put(rad(i / 8), i / 8, 2);
    put(0.001, 0.02, 3);
    const geo = new THREE.LatheGeometry(pts, segs || 20), Pn = geo.attributes.position, col = new Float32Array(Pn.count * 3), m = pts.length;
    for (let i = 0; i < Pn.count; i++) { const [t, k] = tag[i % m]; let g = 0.17 - 0.12 * Math.pow(t, 0.7), heat = Math.exp(-Math.pow((t - 0.3) / 0.2, 2)) * 0.06;
      if (k === 1) { g = 0.15; heat = 0.02; } if (k === 2) { g = 0.10 - 0.06 * (1 - t); heat = 0.05 * t; } if (k === 3) { g = 0.02; heat = 0; }
      col[i * 3] = g + heat; col[i * 3 + 1] = g + heat * 0.62; col[i * 3 + 2] = g + heat * 0.35; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return geo;
  }
  // several coloured geometries into one, each with its own matrix
  function ext_mergeColoured(list) {
    const P = [], N = [], C = []; for (const [geo, m] of list) { const g = geo.toNonIndexed(); g.applyMatrix4(m); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); C.push(...g.attributes.color.array); }
    const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return g;
  }

  function buildStarshipWreck() {
    const EXT = Object.assign({}, EXT_SUN, { white: 0x66645d, bone: 0x5a5852, grey: 0x4e5157 });   // bolted-on parts in full sun: down from the shared white, which clipped
    const g = new THREE.Group(), HULL_R = EXT_HR, plates = ext_hullPlates();
    const skin = new THREE.Mesh(ext_buildSkin(plates), new THREE.MeshPhongMaterial({ map: ext_paintHull(plates), vertexColors: true, shininess: 10, specular: 0x141414 }));
    skin.receiveShadow = true; skin.name = 'ext_skin'; g.add(skin);

    // shadow caster + camera ray target, both plain shapes (see the note at the top)
    {
      const prof = (off) => { const a = [new THREE.Vector2(0.001, -0.7), new THREE.Vector2(1.95 + off, -0.7), new THREE.Vector2(HULL_R + off, 0), new THREE.Vector2(HULL_R + off, 14)]; for (let i = 1; i <= 8; i++) { const y = 14 + 4.55 * i / 8; a.push(new THREE.Vector2(Math.max(0.001, ext_hullR(y) + off), y)); } return new THREE.LatheGeometry(a, 36); };
      const cast = new THREE.Mesh(prof(-0.13), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); cast.castShadow = true; cast.name = 'ext_shadow';
      const ray = new THREE.Mesh(prof(0.05), new THREE.MeshBasicMaterial()), fin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.2, 0.14), ray.material);
      const fins = [90, 180, 270].map(a => new THREE.Matrix4().compose(new THREE.Vector3(...ext_hullPt(a, 0.95, 0.75)), new THREE.Quaternion().setFromAxisAngle(_extUp, -a * Math.PI / 180), new THREE.Vector3(1, 1, 1)));
      ray.matrixAutoUpdate = fin.matrixAutoUpdate = false;
      cast.raycast = function (rc, hits) { ray.matrixWorld.copy(this.matrixWorld); ray.raycast(rc, hits); for (const m of fins) { fin.matrixWorld.multiplyMatrices(this.matrixWorld, m); fin.raycast(rc, hits); } };
      g.add(cast);
    }

    const b = ext_batch(2), d = AK.decals(), RAD = Math.PI / 180;
    // ── ring flanges with bolts (y 3.5 and 9.5), nose joint, skirt joint ──
    for (const [y, hh] of [[3.5, 0.07], [9.5, 0.07]]) { b.frame(null);
      b.add(ext_arcBox(2.18, 2.262, y - hh, y + hh, 0, 360, 72, 0.018), EXT.grey, 'metal');
      for (let a = 58; a < 304; a += 8) { if (y > 5 && y < 8) continue; ext_on(b, a, y, 0.06); ext_bolt(b, [0, 0, 0], [Math.PI / 2, 0, 0], 0.026, EXT.dark); }
    }
    b.frame(null);
    b.add(ext_arcBox(2.18, 2.232, 13.97, 14.03, 0, 360, 72, 0.012), EXT.grey, 'metal');
    b.add(ext_arcBox(2.17, 2.25, -0.05, 0.05, 0, 360, 72, 0.018), EXT.dark, 'metal');
    b.add(ext_arcBox(1.9, 2.05, -0.86, -0.74, 0, 360, 60, 0.02), EXT.dark, 'metal');

    // ── airlock surround ── frame bars stay clear of the leaf (r 2.26–2.28, swings below 113°),
    // of the light strips (y 6.25–6.33, 7.77–7.85) and of the touchpad (80°, y 6.02)
    b.add(ext_arcBox(2.16, 2.243, 6.075, 6.238, 46, 117, 14, 0.02), EXT.dark, 'metal');
    b.add(ext_arcBox(2.16, 2.243, 7.862, 8.025, 46, 117, 14, 0.02), EXT.dark, 'metal');
    b.add(ext_arcBox(2.16, 2.318, 6.075, 8.025, 113.2, 118.2, 2, 0.03), EXT.dark, 'metal');         // header, a small hood over the door
    b.add(ext_arcBox(2.3, 2.324, 6.2, 7.9, 114.6, 116.6, 1, 0.004), EXT.mid, 'metal');
    for (let a = 58; a < 112; a += 9) for (const y of [6.157, 7.943]) { if (y < 7 && Math.abs(a - 80) < 7) continue; ext_on(b, a, y, 0.043); ext_bolt(b, [0, 0, 0], [Math.PI / 2, 0, 0], 0.024, EXT.grey); }
    for (let y = 6.35; y < 7.9; y += 0.25) { ext_on(b, 118.4, y, 0.013); ext_bolt(b, [0, 0, 0], [Math.PI / 2, 0, 0], 0.024, EXT.grey); }
    b.frame(null);
    { // grab rail beside the door, and two work lamps over it
      const rail = []; for (let a = 70; a <= 104; a += 8.5) rail.push(ext_hullPt(a, 8.27, 0.09)); ext_pipe(b, [ext_hullPt(69, 8.27, 0), ...rail, ext_hullPt(105, 8.27, 0)], 0.022, 0xc9a23a, 'paint', 18);
      for (const a of [69, 87, 105]) { ext_on(b, a, 8.27, 0.012); b.add(ext_rb(0.09, 0.09, 0.03, 0.01), EXT.dark, 'metal', [0, 0, 0]); if (a === 87) b.add(ext_rb(0.03, 0.03, 0.09, 0.006), EXT.dark, 'metal', [0, 0, 0.04]); }
      for (const y of [6.42, 7.68]) { ext_on(b, 120.6, y, 0.05); b.add(ext_rb(0.13, 0.26, 0.09, 0.025), EXT.dark, 'metal', [0, 0, 0]); b.add(ext_rb(0.04, 0.2, 0.05, 0.01), AK.C.warm, 'glow', [0.045, 0, 0.028]); }
    }
    b.frame(null);
    ext_onDecal(d, AK.stencil('AIRLOCK', { h: 0.2, color: '#ddd6c6' }), 121.6, 7.05, 0.017, 90);
    ext_onDecal(d, AK.stencil('', { h: 0.085, kind: 'stripes', color: '#e0a040', px: 32, ratio: 18 }), 115.6, 7.05, 0.127, 90);
    ext_onDecal(d, AK.stencil('KEEP CLEAR', { h: 0.12, color: '#ddd6c6' }), 105, 5.85, 0.017, 0);
    ext_onDecal(d, AK.stencil('', { h: 0.17, kind: 'tri', color: '#e0a040' }), 121.5, 5.86, 0.017, 90);
    ext_onDecal(d, AK.stencil('DECK 3', { h: 0.13 }), 131, 6.45, 0.017, 90);
    ext_onDecal(d, AK.stencil('DECK 5', { h: 0.13 }), 123.5, 11.9, 0.017, 90);
    ext_onDecal(d, AK.stencil('DECK 3', { h: 0.13 }), 226, 5.45, 0.017, -90);
    ext_onDecal(d, AK.stencil('NO STEP', { h: 0.1, color: '#a83a18' }), 170.5, 6.2, 0.017, 90);
    for (const [a, y, wd] of EXT_ACCESS) {   // recessed pull and a small label on each access hatch
      ext_on(b, a, y - 0.05, 0.028); b.add(ext_rb(0.2, 0.085, 0.008, 0.003), EXT.black, 'paint', [0, 0, 0.001]); b.add(ext_rb(0.15, 0.022, 0.022, 0.006), EXT.grey, 'metal', [0, 0, 0.012]);
      for (const sx of [-1, 1]) ext_bolt(b, [sx * (wd / 2 - 0.06), 0.05, 0], [Math.PI / 2, 0, 0], 0.017, EXT.grey);
      ext_onDecal(d, AK.stencil('', { h: 0.055, kind: 'bar' }), a, y + 0.09, 0.031, 0);
    }
    b.frame(null);
    ext_onDecal(d, AK.stencil('BATTERY', { h: 0.08 }), 109, 4.02, 0.017, 90); ext_onDecal(d, AK.stencil('LOX FILL', { h: 0.09, color: '#a83a18' }), 251, 6.8, 0.017, -90);
    ext_onDecal(d, AK.stencil('LIFT HERE', { h: 0.09, color: '#a83a18' }), 111, 13.25, 0.017, 90); ext_onDecal(d, AK.stencil('', { h: 0.12, kind: 'arrow', color: '#a83a18' }), 111, 13.62, 0.017, 90);

    // ── the robots' patch ── at their height, beside the airlock: a plate that nearly fits, held by far too many rivets
    { const R = ext_dice(61), pa = 71, py = 5.0; ext_on(b, pa, py, 0.045); b.add(ext_rb(0.46, 0.36, 0.022, 0.008), 0x8c4a22, 'paint', [0, 0, 0], [0, 0, 0.09]); b.add(ext_rb(0.2, 0.15, 0.022, 0.006), EXT.white, 'paint', [0.17, -0.13, 0.017], [0, 0, -0.22]);
      const rv = (x, y, z) => ext_bolt(b, [x * 0.996 - y * 0.09, y * 0.996 + x * 0.09, z || 0.011], [Math.PI / 2, 0, 0], 0.0135, EXT.grey);
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) rv(-0.2 + i * 0.05 + (R() - 0.5) * 0.014, s * (0.152 + (R() - 0.5) * 0.02)); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) rv(s * 0.202, -0.1 + i * 0.05 + (R() - 0.5) * 0.014);
      for (let i = 0; i < 7; i++) rv(0.09 + (i % 4) * 0.05 + R() * 0.012, -0.17 + (i >> 2) * 0.085, 0.03);
      for (let i = 0; i < 3; i++) b.add(new THREE.BoxGeometry(0.008, 0.11 - i * 0.015, 0.004), 0xb9b4a8, 'metal', [-0.12 + i * 0.026, 0.03 - i * 0.01, 0.013], [0, 0, 0.35]); b.frame(null); }

    // ── cable raceway along the spine, with clamps and one lost cover ──
    for (const [y0, y1] of [[2.55, 3.4], [3.6, 5.2], [5.24, 6.9], [7.7, 9.4], [9.6, 10.75]]) { ext_on(b, 184, (y0 + y1) / 2, 0.05); b.add(ext_rb(0.36, y1 - y0, 0.13, 0.035), EXT.white, 'paint');
      for (const s of [-1, 1]) { b.add(ext_rb(0.44, 0.09, 0.15, 0.02), EXT.mid, 'metal', [0, s * ((y1 - y0) / 2 - 0.12), 0]); } }
    ext_on(b, 184, 7.3, 0.03); b.add(ext_rb(0.34, 0.84, 0.03, 0.01), EXT.dark, 'paint', [0, 0, 0]);
    [[EXT.orange, -0.09], [EXT.dark, -0.03], [EXT.white, 0.03], [EXT.dark, 0.09]].forEach(([c, x], i) => ext_pipe(b, [[x, -0.44, 0.04], [x + (i - 1.5) * 0.02, -0.15, 0.06 + i * 0.008], [x - (i - 1.5) * 0.025, 0.15, 0.055], [x, 0.44, 0.04]], 0.024, c, 'cloth', 8, 5));
    // two conduits down the hatch flank and one on the far side
    for (const [a, y0, y1, c, r] of [[150.5, 3.62, 9.38, EXT.grey, 0.028], [148.4, 3.62, 9.38, EXT.orange, 0.02], [215, 3.62, 9.38, EXT.grey, 0.03]]) {
      b.frame(null); ext_tube(b, ext_hullPt(a, y0, 0.045), ext_hullPt(a, y1, 0.045), r, c, c === EXT.orange ? 'paint' : 'metal', { n: 6 });
      if (c !== EXT.orange) for (let y = y0 + 0.25; y < y1; y += 0.9) { ext_on(b, a === 150.5 ? 149.4 : a, y, 0.04); b.add(ext_rb(0.19, 0.07, 0.09, 0.015), EXT.mid, 'metal'); } }

    // ── louvred vents ──
    for (const [a, y, w, l] of [[131, 2.95, 0.5, 0.62], [160, 9.0, 0.4, 0.5], [262, 4.95, 0.62, 0.5], [120, 12.72, 0.42, 0.3], [226, 8.9, 0.42, 0.62]]) {
      ext_on(b, a, y, 0.02); b.add(ext_rb(w, l, 0.03, 0.012), EXT.grey, 'metal'); b.add(ext_rb(w - 0.08, l - 0.08, 0.012, 0.004), EXT.black, 'paint', [0, 0, 0.014]);
      const k = Math.round(l / 0.1); for (let i = 0; i < k; i++) b.add(ext_rb(w - 0.1, 0.05, 0.012, 0.004), EXT.grey, 'metal', [0, -l / 2 + 0.08 + (l - 0.16) * i / (k - 1), 0.026], [0.6, 0, 0]);
    }
    // frames showing where plates are lost
    for (const [a0, a1, y0, y1] of [[127.5, 156.5, 1.3, 2.35], [215.5, 244.5, 1.56, 2.54]]) { b.frame(null);
      for (const t of [0.25, 0.72]) b.add(ext_arcBox(2.17, 2.205, y0 + (y1 - y0) * t - 0.03, y0 + (y1 - y0) * t + 0.03, a0, a1, 6, 0.008), EXT.mid, 'metal');
      for (const t of [0.3, 0.68]) { ext_on(b, a0 + (a1 - a0) * t, (y0 + y1) / 2, -0.005); b.add(ext_rb(0.07, y1 - y0 - 0.05, 0.05, 0.01), EXT.mid, 'metal'); }
      ext_on(b, (a0 + a1) / 2 + 3, (y0 + y1) / 2, 0.02); ext_pipe(b, [[-0.4, -0.3, 0], [-0.1, -0.1, 0.05], [0.12, 0.12, 0.02], [0.3, 0.2, 0.07], [0.42, 0.12, 0.09]], 0.022, EXT.orange, 'cloth', 10, 5); ext_pipe(b, [[-0.42, 0.1, 0], [0, 0.05, 0.04], [0.42, 0.28, 0]], 0.026, EXT.dark, 'cloth', 8, 5); }

    // ── attitude thrusters ── a dished plate, a block and four small nozzles
    for (const y of [3.02, 10.42]) for (const a of [145.6, 214.4, 72.8, 287.2]) {
      ext_on(b, a, y, 0.02); b.add(ext_rb(0.44, 0.5, 0.03, 0.012), EXT.dark, 'metal'); b.add(ext_rb(0.22, 0.24, 0.1, 0.03), EXT.white, 'paint', [0, 0, 0.045]);
      for (const [x, yy, rx, ry] of [[0.1, 0, 0, 1.25], [-0.1, 0, 0, -1.25], [0, 0.12, -1.25, 0], [0, -0.12, 1.25, 0]]) { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2)));
        b.add(AK.lathe([[0.02, 0], [0.026, 0.02], [0.05, 0.1], [0.042, 0.1], [0.018, 0.03], [0, 0.03]], 8), EXT.dark, 'metal', [x, yy, 0.055], [e.x, e.y, e.z]); }
    }

    // ── flight-deck windows ── (y 11.3, across the upper flank) and portholes
    for (let s = 0; s < 4; s++) { ext_on(b, 140.4 + s * 8.6, 11.35, 0.012);
      b.add(ext_rb(0.31, 0.68, 0.075, 0.03), EXT.dark, 'metal'); b.add(ext_rb(0.22, 0.54, 0.07, 0.03), 0x1d2c3a, 'gloss', [0, 0, 0.012]);
      for (const sy of [-1, 1]) ext_bolt(b, [0, sy * 0.305, 0.037], [Math.PI / 2, 0, 0], 0.016, EXT.grey); }
    for (const [y, a, cover] of [[4.0, 128, 0], [5.42, 134, 0], [8.98, 141, 0], [9.0, 254, 1], [3.0, 233, 1]]) {
      ext_on(b, a, y, 0.01); b.add(AK.lathe([[0.27, 0], [0.27, 0.03], [0.24, 0.05], [0.185, 0.05], [0.17, 0.015]], 20), EXT.mid, 'metal', [0, 0, 0], [Math.PI / 2, 0, 0]);
      b.add(new THREE.SphereGeometry(0.42, 14, 4, 0, Math.PI * 2, 0, 0.43), 0x14202c, 'gloss', [0, 0, -0.37], [Math.PI / 2, 0, 0]);
      for (let k = 0; k < 8; k++) ext_bolt(b, [Math.cos(k * 0.785) * 0.225, Math.sin(k * 0.785) * 0.225, 0.045], [Math.PI / 2, 0, 0], 0.017, EXT.grey);
      if (cover) { b.add(ext_rb(0.46, 0.13, 0.03, 0.01), EXT.orange, 'paint', [0, 0.03, 0.075], [0, 0, 0.5]); b.add(ext_rb(0.44, 0.1, 0.02, 0.008), EXT.grey, 'metal', [0.02, -0.03, 0.062], [0, 0, -0.35]); } }

    // ── aerials ── whip, bent blade mast, dish that lost its aim
    ext_on(b, 157, 9.28, 0); b.add(AK.cap(0.05, 0.09, 0.12, 8), EXT.dark, 'metal', [0, 0, 0.05], [Math.PI / 2, 0, 0]); ext_tube(b, [0, 0, 0.1], [0, 0.16, 1.0], 0.022, EXT.grey, 'metal', { n: 6 }); ext_tube(b, [0, 0.16, 1.0], [0, 0.3, 1.32], 0.012, EXT.grey, 'metal', { n: 5 }); b.add(ext_rb(0.3, 0.018, 0.018, 0.004), EXT.grey, 'metal', [0, 0.16, 1.0]); b.add(ext_rb(0.2, 0.018, 0.018, 0.004), EXT.grey, 'metal', [0, 0.12, 0.8]);
    ext_on(b, 192, 11.25, 0); b.add(ext_rb(0.18, 0.3, 0.07, 0.02), EXT.dark, 'metal', [0, 0, 0.03]); ext_tube(b, [0, 0, 0.05], [0.03, -0.12, 0.6], 0.032, EXT.grey, 'metal', { n: 6 }); ext_tube(b, [0.03, -0.12, 0.6], [0.35, -0.75, 1.0], 0.022, EXT.grey, 'metal', { n: 6 }); b.add(AK.cap(0.045, 0.045, 0.06, 8), EXT.amber, 'paint', [0.03, -0.12, 0.6]);
    ext_on(b, 204, 7.1, 0); b.add(AK.cap(0.07, 0.11, 0.16, 8), EXT.dark, 'metal', [0, 0, 0.07], [Math.PI / 2, 0, 0]); ext_tube(b, [0, 0, 0.1], [0.05, 0.1, 0.42], 0.03, EXT.grey, 'metal', { n: 6 });
    b.add(AK.lathe([[0.04, 0], [0.2, 0.035], [0.34, 0.12], [0.35, 0.135], [0.33, 0.13], [0.19, 0.055], [0, 0.03]], 16), EXT.white, 'paint', [0.05, 0.1, 0.42], [1.1, 0.5, 0]); 

    // ── fins ── tapered, bevelled, with a dark leading edge and stiffeners. Between the legs.
    [[90, 0.05], [180, -0.12], [270, 0.18]].forEach(([deg, bend]) => {
      const a = deg * RAD; b.frame([Math.cos(a) * (HULL_R - 0.05), -0.2, Math.sin(a) * (HULL_R - 0.05)], [0, -a, bend]);
      const fs = new THREE.Shape(); fs.moveTo(0, 0); fs.lineTo(0, 2.6); fs.lineTo(1.5, 1.7); fs.lineTo(1.5, 0.6); fs.closePath();
      b.add(new THREE.ExtrudeGeometry(fs, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelOffset: -0.03, bevelSegments: 1 }).translate(0, 0, -0.035), 0x3c3e44, 'metal');
      ext_tube(b, [0.02, 2.58, 0], [1.49, 1.7, 0], 0.062, EXT.white, 'paint', { n: 6, caps: 1 });                       // leading edge cuff
      b.add(ext_rb(0.16, 1.16, 0.17, 0.03), EXT.orange, 'paint', [1.45, 1.15, 0]);                                      // tip cap
      b.add(ext_rb(0.2, 2.5, 0.26, 0.05), EXT.mid, 'metal', [0.06, 1.2, 0]);                                            // root fairing
      for (const s of [-1, 1]) { const p = (x0, y0, x1, y1) => { const L = Math.hypot(x1 - x0, y1 - y0); b.add(ext_rb(0.06, L, 0.03, 0.01), EXT.mid, 'metal', [(x0 + x1) / 2, (y0 + y1) / 2, s * 0.078], [0, 0, Math.atan2(-(x1 - x0), y1 - y0)]); };
        p(0.16, 0.45, 1.38, 0.8); p(0.16, 1.2, 1.38, 1.18); p(0.16, 1.95, 1.38, 1.56); b.add(ext_rb(0.42, 0.44, 0.02, 0.008), EXT.dark, 'paint', [0.72, 0.9, s * 0.075]);
        for (let k = 0; k < 5; k++) ext_bolt(b, [0.12, 0.3 + k * 0.48, s * 0.13], [s * Math.PI / 2, 0, 0], 0.026, EXT.grey); }
    });

    // ── engine bay ── aft bulkhead, thrust frame, plumbing, gimballed bells. One mount is empty.
    b.frame(null);
    b.add(new THREE.CircleGeometry(1.99, 40), EXT.dark, 'metal', [0, -0.5, 0], [Math.PI / 2, 0, 0]);
    b.add(ext_arcBox(0.0, 1.9, -0.6, -0.52, 0, 360, 24, 0.03), EXT.mid, 'metal');
    b.add(ext_arcBox(1.38, 1.52, -0.68, -0.56, 0, 360, 36, 0.02), EXT.grey, 'metal');
    b.add(AK.lathe([[0.42, -0.56], [0.4, -0.66], [0.24, -0.86], [0.1, -0.92], [0, -0.92]].reverse(), 14), EXT.mid, 'metal');
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; b.add(ext_rb(1.55, 0.09, 0.12, 0.02), EXT.mid, 'metal', [Math.cos(a) * 1.1, -0.64, Math.sin(a) * 1.1], [0, -a, 0]);
      b.add(ext_rb(0.36, 0.05, 0.5, 0.015), EXT.white, 'paint', [Math.cos(a + 0.39) * 1.7, -0.62, Math.sin(a + 0.39) * 1.7], [0, -a - 0.39, 0]); }
    const bells = [], bg = bellGeometry(0.1625, 0.4625, 1.0, 20);
    [45, 135, 225, 315].forEach((deg, i) => {
      const a = deg * RAD, mx = Math.cos(a) * 0.98, mz = Math.sin(a) * 0.98, out = [Math.cos(a), Math.sin(a)];
      b.add(AK.cap(0.26, 0.3, 0.12, 12), EXT.grey, 'metal', [mx, -0.68, mz]); b.add(AK.cap(0.2, 0.17, 0.14, 12), EXT.dark, 'metal', [mx, -0.76, mz]);
      for (let k = 0; k < 6; k++) ext_bolt(b, [mx + Math.cos(k * 1.047) * 0.25, -0.735, mz + Math.sin(k * 1.047) * 0.25], [Math.PI, 0, 0], 0.024, EXT.dark);
      ext_pipe(b, [[out[0] * 0.35, -0.66, out[1] * 0.35], [out[0] * 0.5, -0.86, out[1] * 0.5], [mx - out[0] * 0.2, -0.86, mz - out[1] * 0.2]], 0.045, EXT.copper, 'metal', 8, 7);
      if (!i) { for (let k = 0; k < 3; k++) ext_pipe(b, [[mx + (k - 1) * 0.1, -0.78, mz], [mx + (k - 1) * 0.16, -0.98, mz + 0.03], [mx + (k - 1) * 0.3, -1.12 - k * 0.05, mz + 0.12]], 0.03, k === 1 ? EXT.orange : EXT.copper, 'cloth', 7, 6); return; }   // torn feed lines
      const tilt = i === 2 ? [0.28, 0, -0.22] : [0, 0, 0];
      bells.push([bg, new THREE.Matrix4().compose(new THREE.Vector3(mx, -0.75, mz), new THREE.Quaternion().setFromEuler(new THREE.Euler(...tilt)), new THREE.Vector3(1, 1, 1))]);
      for (const s of [-0.7, 0.7]) ext_tube(b, [mx + Math.cos(a + s) * 0.5, -0.62, mz + Math.sin(a + s) * 0.5], [mx + Math.cos(a + s) * 0.26, -0.98, mz + Math.sin(a + s) * 0.26], 0.03, EXT.grey, 'metal', { n: 6 });   // gimbal struts
    });
    const bm = new THREE.Mesh(ext_mergeColoured(bells), new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 30, specular: 0x2a2622, side: THREE.DoubleSide })); { const L = []; for (const [, m] of bells) { const q = new THREE.CylinderGeometry(0.17, 0.46, 1.0, 9, 1, true).translate(0, -0.5, 0).toNonIndexed().applyMatrix4(m); L.push(...q.attributes.position.array); } ext_castWith(bm, L); } bm.name = 'ext_bells'; g.add(bm);

    // ── landing legs ── four, each folding out of a housing. The two on the upper
    // side are intact; the two it fell on are buckled and pushed into the regolith.
    const leg = (deg, buckled) => {
      const a = deg * RAD; b.frame([Math.cos(a) * HULL_R, 0, Math.sin(a) * HULL_R], [0, -a, 0]);       // +x away from the hull, +y to the nose
      b.add(ext_rb(0.34, 2.45, 0.72, 0.07), EXT.white, 'paint', [0.12, 1.3, 0]); b.add(ext_rb(0.05, 2.1, 0.44, 0.015), EXT.black, 'paint', [0.275, 1.38, 0]);
      b.add(ext_rb(0.36, 0.34, 0.62, 0.08), EXT.white, 'paint', [0.06, 2.6, 0], [0, 0, 0.5]); b.add(ext_rb(0.40, 0.1, 0.75, 0.02), EXT.orange, 'paint', [0.12, 2.24, 0]);
      for (const z of [-1, 1]) { b.add(ext_rb(0.05, 2.0, 0.05, 0.01), EXT.grey, 'metal', [0.3, 1.38, z * 0.24]); for (let k = 0; k < 5; k++) ext_bolt(b, [0.12 - 0.02, 0.4 + k * 0.42, z * 0.36], [z * Math.PI / 2, 0, 0], 0.03, EXT.mid); }
      for (let k = 0; k < 4; k++) b.add(ext_rb(0.03, 0.04, 0.4, 0.008), EXT.mid, 'metal', [0.3, 0.75 + k * 0.42, 0]);
      const hx = 0.3, hy = 0.15; b.add(AK.cap(0.13, 0.13, 0.6, 10), EXT.dark, 'metal', [hx, hy, 0], [Math.PI / 2, 0, 0]); for (const z of [-0.33, 0.33]) b.add(AK.cap(0.09, 0.09, 0.06, 8), EXT.orange, 'paint', [hx, hy, z], [Math.PI / 2, 0, 0]);
      let foot, tilt = 0; const o = { n: 8, collars: 1 };
      if (!buckled) { foot = [1.2, -1.25, 0];
        for (const z of [-0.22, 0.22]) { ext_tube(b, [hx, hy, z], [0.88, -0.75, z * 0.4], 0.085, EXT.white, 'paint', o); ext_tube(b, [0.86, -0.72, z * 0.42], foot, 0.055, EXT.grey, 'metal', { n: 8 }); }
        ext_tube(b, [0.62, -0.32, -0.16], [0.62, -0.32, 0.16], 0.04, EXT.mid, 'metal'); b.add(ext_rb(0.16, 0.2, 0.3, 0.03), EXT.dark, 'metal', [0.88, -0.75, 0], [0, 0, 0.57]);
        ext_tube(b, [0.34, 1.3, 0], [0.55, 0.36, 0], 0.06, EXT.dark, 'metal', { n: 8, caps: 1 }); ext_tube(b, [0.55, 0.36, 0], [0.76, -0.55, 0], 0.036, AK.C.steel, 'metal', { n: 8 });   // damper
      } else { const knee = [0.95, -0.55]; foot = [0.75, -1.15, 0.12]; tilt = 0.9;
        for (const z of [-0.2, 0.2]) ext_tube(b, [hx, hy, z], [knee[0], knee[1], z * 0.6], 0.085, EXT.white, 'paint', o);
        b.add(ext_rb(0.22, 0.2, 0.32, 0.04), EXT.dark, 'metal', [knee[0], knee[1], 0], [0.1, 0, 0.9]); ext_tube(b, [knee[0], knee[1], 0], foot, 0.07, EXT.grey, 'metal', { n: 8 });
        ext_tube(b, [0.34, 1.3, 0], [0.66, 0.42, 0.1], 0.055, EXT.dark, 'metal', { n: 8, caps: 1 }); }
      ext_pipe(b, [[0.3, 0.55, 0.12], [0.5, 0.05, 0.2], [0.75, -0.45, 0.2], [foot[0] - 0.1, foot[1] + 0.2, 0.05]], 0.02, EXT.orange, 'cloth', 10, 5);
      b.add(AK.cap(0.1, 0.1, 0.16, 8), EXT.dark, 'metal', foot); 
      b.add(AK.lathe([[0, -0.06], [0.24, -0.06], [0.36, -0.02], [0.4, 0.06], [0.37, 0.065], [0.33, 0.02], [0.12, 0.0], [0.1, 0.05], [0, 0.06]], 14), EXT.grey, 'metal', [foot[0], foot[1] - 0.1, foot[2]], [0, 0, tilt]);
    };
    leg(135, false); leg(225, false); leg(45, true); leg(315, true);
    b.frame(null); b.build(g); d.build(g);
    // only the plain shape inside answers the camera's ray
    for (const m of g.children) if (m.name !== 'ext_shadow') m.raycast = () => {};

    // ── door leaf dressing ── the hatch is assembled later (see SIDE HATCH), so
    // its extra parts are added once the whole script has run. They ride on the leaf.
    queueMicrotask(() => { try {
      const leaf = hatchAssembly.leaf, lb = ext_batch(2), ld = AK.decals();
      for (const [y0, y1] of [[6.345, 6.45], [7.65, 7.755]]) lb.add(ext_arcBox(2.255, 2.305, y0, y1, 54, 109.5, 10, 0.015), EXT.grey, 'metal');
      for (const [a0, a1] of [[106.5, 109.5], [70.5, 73.5], [54, 57]]) lb.add(ext_arcBox(2.255, 2.3, 6.45, 7.65, a0, a1, 1, 0.015), EXT.grey, 'metal');
      for (const [y0, y1] of [[6.52, 6.82], [7.28, 7.58]]) lb.add(ext_arcBox(2.255, 2.285, y0, y1, 76, 103.5, 5, 0.014), EXT.mid, 'paint');
      ext_on(lb, 93, 7.05, 0.085); lb.add(AK.lathe([[0.2, 0], [0.2, 0.025], [0.175, 0.04], [0.135, 0.04], [0.12, 0.01]], 18), EXT.grey, 'metal', [0, 0, 0], [Math.PI / 2, 0, 0]);
      lb.add(new THREE.SphereGeometry(0.3, 14, 4, 0, Math.PI * 2, 0, 0.45), 0x1a2834, 'gloss', [0, 0, -0.26], [Math.PI / 2, 0, 0]); for (let k = 0; k < 8; k++) ext_bolt(lb, [Math.cos(k * 0.785) * 0.165, Math.sin(k * 0.785) * 0.165, 0.035], [Math.PI / 2, 0, 0], 0.013, EXT.dark);
      ext_on(lb, 80.5, 7.05, 0.1); for (const s of [-1, 1]) lb.add(ext_rb(0.05, 0.04, 0.05, 0.01), EXT.dark, 'metal', [0, s * 0.15, 0]); lb.add(ext_rb(0.035, 0.36, 0.03, 0.01), 0xc9a23a, 'paint', [0, 0, 0.025]);
      lb.frame(null); ext_onDecal(ld, AK.stencil('L-3', { h: 0.17, color: '#ddd6c6' }), 86, 6.67, 0.088, 90); ext_onDecal(ld, AK.stencil('', { h: 0.13, kind: 'arrow', color: '#ddd6c6' }), 90, 7.43, 0.088, 0);
      leaf.material.color.setHex(0x5c5e65);
      lb.build(leaf); ld.build(leaf);
    } catch (e) { console.warn('[hull] door dressing skipped', e); } });

    // ──── LAY ON SIDE ──── nose to +X, engines to -X, 180° becomes the top
    g.rotation.z = -Math.PI / 2;

    // Fields the old landing sequence still names; harmless stand-ins.
    const noopGroup = new THREE.Group();
    g.userData = {
      crewHatchPivot: noopGroup, rampPivot: noopGroup, seg1: noopGroup, seg2: noopGroup, flameOuter: noopGroup, flameInner: noopGroup,
      rampClosedX: 0, rampDeployedX: 0, SEG1_STOWED_Z: 0, SEG1_DEPLOYED_Z: 0, SEG2_STOWED_Z: 0, SEG2_DEPLOYED_Z: 0,
      HULL_R, CARGO_HATCH_BOTTOM_Y: 0, RAMP_SEG_LENGTH: 2, RAMP_TOTAL_LENGTH: 6,
      padPivots: [],   // it rests on its hull, not on landing gear: groundClampLanderFeet skips an empty list
    };
    return g;
  }
