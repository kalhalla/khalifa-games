var { sin: sin6, cos: cos6, abs: abs4, min: min7, max: max7, hypot: hypot4, floor: floor3, sqrt: sqrt4, exp: exp2, atan2: atan23 } = Math,
  fr = (v) => v - floor3(v),
  sm = (a, b, v) => ((v = min7(1, max7(0, (v - a) / (b - a)))), v * v * (3 - 2 * v)),
  TB = (() => {
    let t = new Float32Array(65536),
      s = 20261224;
    for (let i = 0; i < 65536; i++) ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0), (t[i] = s / 4294967296));
    return t;
  })(),
  vn = (x, y) => {
    let i = floor3(x),
      j = floor3(y),
      a = x - i,
      b = y - j;
    ((a = a * a * (3 - 2 * a)), (b = b * b * (3 - 2 * b)));
    let i0 = i & 255,
      i1 = (i + 1) & 255,
      j0 = (j & 255) << 8,
      j1 = ((j + 1) & 255) << 8,
      p = TB[j0 | i0],
      q = TB[j0 | i1],
      r2 = TB[j1 | i0],
      s = TB[j1 | i1];
    return p + (q - p) * a + (r2 - p) * b + (p - q - r2 + s) * a * b;
  },
  fbm = (x, y) => vn(x, y) * 0.55 + vn(x * 2.1 + 7, y * 2.1 + 3) * 0.3 + vn(x * 4.3 + 1, y * 4.3 + 9) * 0.15,
  ridge = (v) => 1 - abs4(v * 2 - 1),
  base = (x, z) => 0.4 * sin6(z * 0.021 + x * 0.017) + 0.18 * sin6(x * 0.034 - z * 0.027),
  HW = F.W / 2,
  HH = F.H / 2,
  smooth2 = (R, st = 3) => {
    let o = [],
      q = (a2, c, b) => {
        let n = max7(2, Math.ceil((hypot4(c[0] - a2[0], c[1] - a2[1]) + hypot4(b[0] - c[0], b[1] - c[1])) / st));
        for (let i = 0; i < n; i++) {
          let t = i / n,
            u = 1 - t;
          o.push([u * u * a2[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a2[1] + 2 * u * t * c[1] + t * t * b[1]]);
        }
      },
      a = R[0];
    for (let i = 1; i < R.length - 1; i++) {
      let e = i === R.length - 2 ? R[i + 1] : [(R[i][0] + R[i + 1][0]) / 2, (R[i][1] + R[i + 1][1]) / 2];
      (q(a, R[i], e), (a = e));
    }
    return (R.length === 2 && q(a, [(a[0] + R[1][0]) / 2, (a[1] + R[1][1]) / 2], R[1]), o.push(R[R.length - 1]), o);
  },
  GC2 = 3,
  GX0 = -(HW + 172),
  GY0 = -(HH + 166),
  GNX = Math.ceil(((HW + 172) * 2) / GC2),
  GNY = Math.ceil(((HH + 166) * 2) / GC2),
  Near = class {
    constructor() {
      this.d = new Float32Array(GNX * GNY).fill(26);
    }
    stamp(x, y, r2 = 0) {
      let R = 26 + r2,
        i0 = max7(0, floor3((x - R - GX0) / GC2)),
        i1 = min7(GNX - 1, floor3((x + R - GX0) / GC2)),
        j0 = max7(0, floor3((y - R - GY0) / GC2)),
        j1 = min7(GNY - 1, floor3((y + R - GY0) / GC2));
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          let q = hypot4(GX0 + i * GC2 - x, GY0 + j * GC2 - y) - r2,
            k = j * GNX + i;
          q < this.d[k] && (this.d[k] = q);
        }
      return this;
    }
    line(L) {
      for (let [x, y] of smooth2(L, 4)) this.stamp(x, y);
      return this;
    }
    at(x, y) {
      let u = (x - GX0) / GC2,
        v = (y - GY0) / GC2,
        i = floor3(u),
        j = floor3(v);
      if (i < 0 || j < 0 || i > GNX - 2 || j > GNY - 2) return 26;
      let a = u - i,
        b = v - j,
        k = j * GNX + i,
        d = this.d;
      return (d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + GNX] * (1 - a) + d[k + GNX + 1] * a) * b;
    }
  };
function outland(P2, key) {
  let q = (key * 2654435761) >>> 0 || 1,
    r2 = () => (q = (Math.imul(q, 1664525) + 1013904223) >>> 0) / 4294967296,
    rocks = [],
    craters = [],
    tall2 = P2.rimH > 15 ? 1.25 : 1,
    spot2 = (m, i) => {
      for (let n = 0; n < 40; n++) {
        let x = i % 5 < 3 ? HW + m + r2() * 120 : -(HW + 158) + r2() * (HW + 158) * 2,
          y = i % 5 < 3 ? -(HH + 70) + r2() * (HH + 70) * 2 : i % 5 === 3 ? HH + m + r2() * 110 : -(HH + 155) + r2() * (HH + 155) * 2;
        if (abs4(x) > HW + m || abs4(y) > HH + m) return [x, y];
      }
      return [220, 0];
    };
  for (let i = 0; i < 28; i++) {
    let [x, y] = spot2(46, i),
      a = r2() * 6.283,
      R = 6 + r2() * r2() * 17,
      n = 1 + floor3(r2() * 4),
      h = min7((9 + r2() * 17) * tall2, x < -HW ? 9 : 99);
    for (let k = 0; k < n; k++)
      rocks.push([
        x + cos6(a) * k * R * 1.1 + (r2() - 0.5) * R * 0.7,
        y + sin6(a) * k * R * 1.1 + (r2() - 0.5) * R * 0.7,
        R * (1 - 0.16 * k),
        0,
        h * (1 - 0.12 * k),
      ]);
  }
  for (let i = 0; i < 32; i++) {
    let side = r2() < 0.7,
      s = r2() < 0.5 ? -1 : 1,
      R = 2.5 + r2() * r2() * 7,
      x = side ? -(HW - 12) + r2() * (HW - 8) * 2 : s * (HW + 16 + R + r2() * 22),
      y = side ? s * (HH + P2.rim + 5 + R + r2() * 26) : -(HH + 10) + r2() * (HH + 10) * 2;
    rocks.push([x, y, R, 0, min7(3 + r2() * 9 * tall2, x < -HW ? 6 : 99)]);
  }
  for (let i = 0; i < 9; i++) {
    let [x, y] = spot2(36, i);
    craters.push([x, y, 9 + r2() * r2() * 24]);
  }
  return { rocks, craters };
}
var out = [0, 0, 0, 0, 0];
function cliff(d, qx, qy, h, x, y, soft) {
  let big = vn(qx * 0.17 + 5, qy * 0.17 + 2),
    mid = ridge(vn(qx * 0.5 + 9, qy * 0.5)),
    fine = ridge(vn(qx * 1.25, qy * 1.25 + 31)),
    amp = (0.35 + 1.1 * vn(qx * 0.12 + 60, qy * 0.12)) * (1 - soft),
    g = (big - 0.5) * 2.6 + ((mid - 0.5) * 1.7 + (fine - 0.5) * 0.75) * amp,
    D2 = d + g * 0.85 + 0.9,
    fan = min7(0.17, 2 / h) * (1 - sm(-1.5, 8, D2)) ** 2,
    wall2 = sm(0.7, -0.85 - soft * 3, D2 + (mid - 0.5) * 0.5),
    lean = sm(-1, -3, D2 + (big - 0.5) * 2),
    st = sm(-3.4, -4.4 - soft * 3, D2 + (big - 0.5) * 3 + (mid - 0.5) * 1.2),
    two = h > 8 ? 0.32 : 0;
  ((out[0] = h * (0.72 + 0.55 * fbm(x * 0.045 + 3, y * 0.045)) * (fan + (1 - two) * (0.76 * wall2 + 0.1 * lean) + two * 0.86 * st)),
    (out[1] = max7(wall2 * (1 - sm(-1.6, -2.5, D2)), two ? st * (1 - sm(-4.9, -5.8, D2 + (big - 0.5) * 3)) : 0)),
    (out[2] = qx),
    (out[3] = qy),
    (out[4] = two ? max7(sm(-1.5, -2.4, D2) * (1 - sm(-3, -3.7, D2)), sm(-5, -6, D2)) : sm(-1.5, -2.4, D2)));
}
var D = 99,
  fx = 0,
  fy = 0,
  ws = 0,
  hs = 0,
  hw = 0,
  one = (d, qx, qy, h) => {
    let u = max7(0, min7(1, 0.5 + (0.5 * (D - d)) / 1.8));
    D = D + (d - D) * u - 1.8 * u * (1 - u);
    let w = exp2(-max7(-4, d) * 0.75) + 1e-6;
    ((fx += qx * w), (fy += qy * w), (ws += w));
    let hv = exp2(-max7(-6, d) * 0.3) + 1e-6;
    ((hs += h * hv), (hw += hv));
  };
function gather(x, y, wx, wy, L) {
  for (let m of L) {
    let dx = wx - m[0],
      dy = wy - m[1],
      R = m[2] + 12;
    if (dx > R || dx < -R || dy > R || dy < -R) continue;
    let l = hypot4(dx, dy) || 0.01;
    l < R && one(l - m[2], m[0] + (dx / l) * m[2], m[1] + (dy / l) * m[2], m[4]);
  }
}
var NX = 224,
  NZ = 396,
  EX = (u) => (HH + 12) * u + 150 * u ** 5,
  EZ = (v) => (HW + 16) * v + 150 * v ** 5,
  field = null,
  inv = (f2, t) => {
    let a = -1,
      b = 1;
    for (let i = 0; i < 18; i++) {
      let m = (a + b) / 2;
      f2(m) < t ? (a = m) : (b = m);
    }
    return (a + b) / 2;
  },
  ix = null,
  iz = null,
  STEP = 0.5,
  LX = HH + 18,
  LZ = HW + 22;
function groundAt(x, z) {
  if (!field) return base(x, z);
  let u = (x + LX) / STEP,
    v = (z + LZ) / STEP;
  if (u < 0 || v < 0 || u >= ix.length - 1 || v >= iz.length - 1) return base(x, z);
  let i = floor3(u),
    j = floor3(v),
    a = ix[i] + (ix[i + 1] - ix[i]) * (u - i),
    b = iz[j] + (iz[j + 1] - iz[j]) * (v - j),
    p = floor3(a),
    q = floor3(b),
    s = a - p,
    t = b - q,
    k = q * (NX + 1) + p;
  return (field[k] * (1 - s) + field[k + 1] * s) * (1 - t) + (field[k + NX + 1] * (1 - s) + field[k + NX + 2] * s) * t;
}
var tall = [];
function buildTerrain(mat, P2) {
  let look2 = P2.look || { dune: 0.6, dir: 0.3 },
    key = P2.rocks.reduce((a, m2) => (a * 31 + m2[0] * 7 + m2[1]) | 0, 17) >>> 0,
    of = key % 97,
    inner = MESAS.filter((m2) => m2[3] === 0),
    flip = inner.length && P2.rocks.length && inner[0][1] !== P2.rocks[0][1] ? -1 : 1,
    rocks = inner.map(([x, y, r2, k], i) => [x, y, r2 + 0.4, k, P2.rocks[i]?.[3] || 4 + r2 * 0.62]),
    land = outland(P2, key || 1),
    roads = new Near(),
    beds = new Near(),
    built = new Near(),
    gouge = new Near(),
    fl = (L) => (flip < 0 ? L.map(([x, y]) => [x, -y]) : L);
  for (let R of P2.roads) roads.line(fl(R));
  for (let c2 of P2.channels || []) beds.line(fl(c2.p));
  (P2.furrow && gouge.line(fl(P2.furrow)),
    P2.runway &&
      roads.line(
        fl([
          [P2.runway[0], P2.runway[1]],
          [P2.runway[2], P2.runway[3]],
        ]),
      ));
  for (let [x, y, r2, k] of MESAS) k && built.stamp(x, y, r2);
  for (let [x, y, r2] of P2.pads) built.stamp(x, y * flip, r2);
  for (let b of BASES) built.stamp(b.x, b.y, 14);
  for (let [x, y, r2] of P2.ore || []) built.stamp(x, y, r2 * 0.7);
  let bw = (P2.channels?.[0]?.w || 10) / 2,
    pits = (P2.craters || []).map(([x, y, r2]) => [x, y * flip, r2]),
    ca = cos6(look2.dir),
    sa = sin6(look2.dir),
    canyon = P2.rimH > 15;
  if (!ix) {
    ((ix = []), (iz = []));
    for (let x = -LX; x <= LX; x += STEP) ix.push(min7(NX - 0.001, ((inv(EX, x) + 1) / 2) * NX));
    for (let z = -LZ; z <= LZ; z += STEP) iz.push(min7(NZ - 0.001, ((inv(EZ, z) + 1) / 2) * NZ));
  }
  let n = (NX + 1) * (NZ + 1),
    p = new Float32Array(n * 3),
    c = new Float32Array(n * 3),
    w = new Float32Array(n * 4),
    h = new Float32Array(n);
  for (let j = 0, k = 0; j <= NZ; j++)
    for (let i = 0; i <= NX; i++, k++) {
      let wz = EZ((j / NZ) * 2 - 1),
        wX = EX((i / NX) * 2 - 1),
        x = -wz,
        y = -wX,
        eo = max7(abs4(x) - HW, abs4(y) - HH),
        dr = roads.at(x, y),
        db = beds.at(x, y),
        far = sm(30, 75, eo),
        rel = 0;
      {
        let pat = sm(0.36, 0.62, vn(x * 0.021 + of, y * 0.021 + 4)) * look2.dune * (1 + far * 4),
          ph = (x * ca + y * sa) / (12.5 + far * 22) + vn(x * 0.035 + 9, y * 0.035 + of) * 2.6,
          t = fr(ph),
          crest = t < 0.7 ? sm(0, 0.7, t) : 1 - sm(0.7, 1, t);
        rel += pat * (crest - 0.4) * (0.35 + 0.5 * vn(x * 0.07, y * 0.07 + 40)) * 1.05 * sm(3, 9, dr);
        let sh = eo + (fbm(x * 0.05 + of, y * 0.05) - 0.5) * 30;
        rel += 0.62 * sm(-5.2, -3.4, sh) * sm(6, 10, dr);
      }
      for (let [a, b, r2] of eo > 30 ? land.craters : pits) {
        let dx = x - a,
          dy = y - b;
        if (abs4(dx) > r2 * 2 || abs4(dy) > r2 * 2) continue;
        let u = (hypot4(dx, dy) / r2) * (1 + (vn(x * 0.3 + a, y * 0.3) - 0.5) * 0.22),
          big = eo > 30 ? r2 * 0.16 : 0.85;
        u < 2 &&
          (rel =
            rel * sm(0.7, 1.5, u) +
            big *
              ((u < 1 ? -0.95 * (1 - u * u) : 0) +
                0.8 * exp2(-(((u - 1.04) / (u < 1 ? 0.13 : 0.3)) ** 2)) * (0.55 + 0.8 * vn(x * 0.22 + 7, y * 0.22 + a))));
      }
      if (db < 25) {
        let bank = db + (vn(x * 0.13, y * 0.13 + of) - 0.5) * 3.4;
        rel =
          rel * sm(bw * 0.5, bw * 1.3, bank) -
          (0.8 + far * 4) * (1 - sm(bw * 0.62, bw * 0.62 + 2.2 + far * 8, bank)) +
          0.16 * sm(bw * 1.7, bw, bank) * sm(bw * 0.7, bw, bank);
      }
      if (P2.furrow) {
        let g = gouge.at(x, y) + (vn(x * 0.3, y * 0.3) - 0.5) * 1.8;
        rel = rel * sm(5, 11, g) - 0.75 * (1 - sm(1.5, 4.6, g)) + 0.75 * exp2(-(((g - 6.4) / 1.7) ** 2));
      }
      ((rel *= sm(0.6, 5, built.at(x, y))), eo < 6 && (rel = min7(0.85, max7(-0.85, rel))), (D = 99), (fx = fy = ws = hs = hw = 0));
      let soft = sm(10, 60, eo),
        wx = x + (fbm(x * 0.085 + 3, y * 0.085) - 0.5) * 2.6,
        wy = y + (fbm(x * 0.085, y * 0.085 + 17) - 0.5) * 2.6;
      gather(x, y, wx, wy, rocks);
      let ex = abs4(x) - (HW + max7(12, P2.rim)),
        ey = abs4(y) - (HH + P2.rim),
        side = ey > ex,
        e = max7(ex, ey),
        top2 = -99;
      if (e > -12) {
        let open = min7(dr - (side ? 7 : 9), db - bw - 3),
          lie = (vn(x * 0.0145 + of, y * 0.0145 + 7) - (canyon ? 0.2 : 0.47)) * 105 + (vn(x * 0.05, y * 0.05 + of) - 0.5) * 16,
          bay = (canyon ? 20 : 30) * sm(0.4, 0.85, vn(x * 0.021 + 3, y * 0.021 + of)) + 7 * vn(x * 0.075 + of, y * 0.075);
        e = min7(e - bay, lie + (1 - sm(0, 30, e)) * (canyon ? 30 : 8));
        let hr = min7(P2.rimH * (0.6 + 0.8 * vn(x * 0.013 + 40, y * 0.013 + of)), x < -HW - 6 ? 7 : 99) * sm(0, 14, open + 6),
          d = -e + (fbm(x * 0.05, y * 0.05 + 40) - 0.5) * 13 + max7(0, 4 - open);
        (hr > 1.2 &&
          one(
            d,
            side ? wx : Math.sign(x) * (HW + 12) + (wx - Math.sign(x) * (HW + 12)) * soft,
            side ? Math.sign(y) * (HH + P2.rim) + (wy - Math.sign(y) * (HH + P2.rim)) * soft : wy,
            hr,
          ),
          (top2 = e - 13 - 16 * vn(x * 0.045, y * 0.045 + of)));
      }
      let H2 = 0,
        cl = 0,
        qx = x,
        qy = y,
        tp = 0;
      if (
        (D < 10 &&
          (cliff(D, fx / ws, fy / ws, hs / hw, x, y, soft), (H2 = out[0]), (cl = out[1]), (qx = out[2]), (qy = out[3]), (tp = out[4])),
        top2 > -10 && x > -HW - 6)
      ) {
        let h2 =
          P2.rimH *
          (0.5 + 0.5 * vn(x * 0.024 + 7, y * 0.024 + of)) *
          sm(0.34, 0.55, vn(x * 0.013 + of, y * 0.013 + 60)) *
          sm(4, 20, min7(dr, db - bw));
        if (h2 > 1.5) {
          let cx2 = side ? x : Math.sign(x) * (HW + 40),
            cy2 = side ? Math.sign(y) * (HH + 40) : y;
          (cliff(-top2, cx2, cy2, h2, x, y, soft),
            (H2 += out[0]),
            out[1] > cl && ((cl = out[1]), (qx = cx2), (qy = cy2)),
            (tp = min7(1, tp + out[4]) * (1 - out[1])));
        }
      }
      eo > -10 &&
        ((D = 99),
        (fx = fy = ws = hs = hw = 0),
        gather(x, y, wx, wy, land.rocks),
        D < 10 &&
          (cliff(D, fx / ws, fy / ws, hs / hw, x, y, soft * 0.7),
          (H2 += out[0]),
          out[1] > cl && ((cl = out[1]), (qx = out[2]), (qy = out[3])),
          (tp = max7(tp * (1 - out[1]), out[4]))));
      let yy = base(wX, wz) + H2 + rel * (1 - sm(0.5, 2, H2));
      (tp > 0
        ? (yy +=
            tp *
            ((fbm(x * 0.17, y * 0.17) - 0.45) * 3.4 +
              (vn(x * 0.42, y * 0.42) > 0.55 ? 0.55 : 0) +
              (vn(x * 0.8 + 4, y * 0.8) > 0.6 ? 0.3 : 0)) *
            (1 - soft * 0.4))
        : (yy += (1 - cl) * (fbm(x * 0.1 + 2, y * 0.05) - 0.5) * 0.32),
        (h[k] = yy),
        (p[k * 3] = wX),
        (p[k * 3 + 1] = yy),
        (p[k * 3 + 2] = wz),
        (w[k * 4] = qx),
        (w[k * 4 + 1] = qy),
        (w[k * 4 + 2] = cl),
        (w[k * 4 + 3] = tp),
        (c[k * 3] = min7(1, H2 / 14)));
    }
  tall = rocks.map((m2) => m2[4] * 1.15 + 1);
  let idx = new Uint32Array(NX * NZ * 6),
    m = 0;
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      let a = j * (NX + 1) + i,
        b = a + NX + 1;
      abs4(h[a] - h[b + 1]) < abs4(h[a + 1] - h[b])
        ? ((idx[m++] = a), (idx[m++] = b), (idx[m++] = b + 1), (idx[m++] = a), (idx[m++] = b + 1), (idx[m++] = a + 1))
        : ((idx[m++] = a), (idx[m++] = b), (idx[m++] = a + 1), (idx[m++] = a + 1), (idx[m++] = b), (idx[m++] = b + 1));
    }
  let at = { position: new BufferAttribute(p, 3), color: new BufferAttribute(c, 3), flow: new BufferAttribute(w, 4) },
    whole = new BufferGeometry();
  (whole.setAttribute('position', at.position),
    whole.setIndex(new BufferAttribute(idx, 1)),
    whole.computeVertexNormals(),
    (at.normal = whole.attributes.normal),
    (field = h));
  let group = new Group();
  group.name = 'Mars_ground';
  let CX = 8,
    CZ = 12,
    sx = NX / CX,
    sz = NZ / CZ;
  for (let b = 0; b < CZ; b++)
    for (let a = 0; a < CX; a++) {
      let t = new Uint32Array(sx * sz * 6);
      for (let r2 = 0; r2 < sz; r2++)
        t.set(idx.subarray(((b * sz + r2) * NX + a * sx) * 6, ((b * sz + r2) * NX + (a + 1) * sx) * 6), r2 * sx * 6);
      let g = new BufferGeometry();
      for (let n2 in at) g.setAttribute(n2, at[n2]);
      g.setIndex(new BufferAttribute(t, 1));
      let k0 = b * sz * (NX + 1) + a * sx,
        k1 = k0 + sz * (NX + 1) + sx,
        lo = 1e9,
        hi = -1e9;
      for (let r2 = 0; r2 <= sz; r2++)
        for (let q = 0; q <= sx; q++) {
          let y = h[k0 + r2 * (NX + 1) + q];
          ((lo = min7(lo, y)), (hi = max7(hi, y)));
        }
      let box = new Box3(new Vector3(p[k0 * 3], lo, p[k0 * 3 + 2]), new Vector3(p[k1 * 3], hi, p[k1 * 3 + 2]));
      ((g.boundingBox = box), (g.boundingSphere = box.getBoundingSphere(new Sphere())));
      let m2 = new Mesh(g, mat);
      m2.renderOrder = 2;
      let top = 0;
      for (let r2 = 0; r2 <= sz; r2++) for (let q = 0; q <= sx; q++) top = Math.max(top, c[((b * sz + r2) * (NX + 1) + a * sx + q) * 3]);
      (top > 0.03 && m2.layers.enable(1), group.add(m2));
    }
  return (
    (group.dispose = () => {
      for (let m2 of group.children) m2.geometry.dispose();
    }),
    group
  );
}
