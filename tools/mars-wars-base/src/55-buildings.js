var { PI: PI6, sin: sin7, cos: cos7, max: max8, min: min8, abs: abs5, hypot: hypot5, floor: floor4, round: round2, sqrt: sqrt5 } = Math,
  TAU2 = PI6 * 2,
  hex = (h) => {
    let c = new Color(h);
    return [c.r, c.g, c.b];
  },
  H = (o) => {
    for (let k in o) o[k] = Array.isArray(o[k]) ? o[k].map(hex) : hex(o[k]);
    return o;
  },
  LIT = [1, 0.72, 0.2],
  COOL = [0.5, 0.92, 1],
  K = H({
    RED: 16336940,
    WHITE: 15524822,
    OFF: 13615796,
    METAL: 9538453,
    STEEL: 6972530,
    DARK: 3617085,
    INK: 2761777,
    RUST: 10899759,
    ORANGE: 14711349,
    YELLOW: 14262330,
    TEAL: 5214092,
    BLUE: 3360634,
    NAVY: 2569308,
    GREEN: 7319148,
    LEAF: 5081682,
    PALE: 12180683,
    DUST: 13608580,
    SAND: 14069902,
    DEEP: 5320762,
    TRIM: 8209718,
    CHAR: 2826792,
    EMBER: 8010280,
    STONES: [
      13736564, 15125158, 12417623, 14660748, 12087378, 15654082, 13602904, 14196874, 11101004, 14859668, 13073758, 14267004, 15323060,
    ],
    ROOFS: [14728603, 11821642, 13607550, 10246986, 14266509, 7307132, 15391942, 12880462, 9071202],
    TRIMS: [8209718, 6175290, 9721916, 15325375, 7031364],
    CLOTHS: [10899759, 5214092, 14262330, 11680308, 6254490, 15127212, 8163157],
    PAINTS: [10899759, 5214092, 14262330, 13615796, 14711349, 15524822, 5992335, 9191224],
  });
function createYard() {
  let q = 1,
    r2 = () => {
      q = (q + 1831565813) | 0;
      let t = Math.imul(q ^ (q >>> 15), 1 | q);
      return ((t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t), ((t ^ (t >>> 14)) >>> 0) / 4294967296);
    },
    pick2 = (a) => a[floor4(r2() * a.length)],
    rnd2 = (a, b) => a + (b - a) * r2(),
    ri = (a, b) => floor4(a + (b - a + 1) * r2()),
    chance = (p) => r2() < p,
    P2 = new Float32Array(3 << 17),
    N2 = new Float32Array(3 << 17),
    C2 = new Float32Array(3 << 17),
    n = 0,
    parts = [],
    open = !1,
    M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0],
    J = 1,
    charred = 0,
    SD = 0,
    fresh = !1,
    room4 = (k) => {
      if ((n + k) * 3 > P2.length) {
        let g = (a) => {
          let b = new Float32Array(a.length * 2);
          return (b.set(a), b);
        };
        ((P2 = g(P2)), (N2 = g(N2)), (C2 = g(C2)));
      }
    },
    X = (x, y, z) => [
      M[0] * x + M[1] * y + M[2] * z + M[3],
      M[4] * x + M[5] * y + M[6] * z + M[7],
      M[8] * x + M[9] * y + M[10] * z + M[11],
    ],
    vert2 = (p, nx, ny, nz, c) => {
      let i = n * 3;
      if (
        (n++,
        (P2[i] = p[0]),
        (P2[i + 1] = p[1]),
        (P2[i + 2] = p[2]),
        (N2[i] = nx),
        (N2[i + 1] = ny),
        (N2[i + 2] = nz),
        c[0] > 0.99 || c[2] > 0.99)
      ) {
        ((C2[i] = c[0]), (C2[i + 1] = c[1]), (C2[i + 2] = c[2]));
        return;
      }
      let y = p[1],
        lo = 1 - min8(1, max8(0, y / 1.7)),
        v = J * (1 - 0.13 * (1 - min8(1, max8(0, y / 3.4)))),
        k = 0.36 * lo * lo + (ny > 0.8 ? 0.13 : 0),
        D2 = K.DUST,
        b = charred * (0.55 + 0.45 * r2());
      for (let j = 0; j < 3; j++) {
        let e = c[j] * v;
        ((e += (D2[j] - e) * k), (e += (K.CHAR[j] - e) * b), (C2[i + j] = min8(0.97, e)));
      }
    },
    tri = (a, b, d, c) => {
      let ux = b[0] - a[0],
        uy = b[1] - a[1],
        uz = b[2] - a[2],
        vx = d[0] - a[0],
        vy = d[1] - a[1],
        vz = d[2] - a[2],
        x = uy * vz - uz * vy,
        y = uz * vx - ux * vz,
        z = ux * vy - uy * vx,
        l = hypot5(x, y, z);
      l < 1e-7 || ((x /= l), (y /= l), (z /= l), room4(3), vert2(a, x, y, z, c), vert2(b, x, y, z, c), vert2(d, x, y, z, c));
    },
    quad = (a, b, c0, d, c) => {
      (tri(a, b, c0, c), tri(a, c0, d, c));
    },
    seal = (at2, sm2) => {
      if (n !== at2) {
        if (sm2 == null) {
          let lo = [1e9, 1e9, 1e9],
            hi = [-1e9, -1e9, -1e9];
          for (let i = at2 * 3; i < n * 3; i++) {
            let k = i % 3;
            (P2[i] < lo[k] && (lo[k] = P2[i]), P2[i] > hi[k] && (hi[k] = P2[i]));
          }
          let s = [0, 1, 2].map((k) => hi[k] - lo[k]).sort((a, b) => b - a);
          sm2 = s[0] * s[1] < 2.6 ? 1 : 0;
        }
        parts.push([at2, n - at2, sm2]);
      }
    },
    part = (f2, sm2) => {
      if (open) return f2();
      J = 0.93 + r2() * 0.14;
      let at2 = n;
      ((open = !0), f2(), (open = !1), seal(at2, sm2));
    },
    solid = (f2) => part(f2, 0),
    fine = (f2) => part(f2, 1),
    E = new Euler(),
    Q = new Matrix4(),
    tilt = (x, y, z, rx, ry, rz, f2) => {
      (E.set(rx, ry, rz), Q.makeRotationFromEuler(E));
      let e = Q.elements,
        o = M,
        m = [];
      for (let i = 0; i < 3; i++) {
        let a = o[i * 4],
          b = o[i * 4 + 1],
          c = o[i * 4 + 2];
        ((m[i * 4] = a * e[0] + b * e[1] + c * e[2]),
          (m[i * 4 + 1] = a * e[4] + b * e[5] + c * e[6]),
          (m[i * 4 + 2] = a * e[8] + b * e[9] + c * e[10]),
          (m[i * 4 + 3] = a * x + b * y + c * z + o[i * 4 + 3]));
      }
      ((M = m), f2(), (M = o));
    },
    at = (x, y, z, ry, f2) => tilt(x, y, z, 0, ry, 0, f2),
    box = (w, h, d, c, x = 0, y = 0, z = 0, ry = 0, sk = 32, o) =>
      part(() => {
        let s = sin7(ry),
          k = cos7(ry),
          a = w / 2,
          b = d / 2,
          tx = o?.tx ?? 1,
          tz = o?.tz ?? 1,
          ox = o?.ox || 0,
          oz = o?.oz || 0,
          p = (u, v, e) => X(x + u * k + v * s, y + e, z - u * s + v * k),
          A = p(-a, b, 0),
          B = p(a, b, 0),
          D2 = p(a, -b, 0),
          F3 = p(-a, -b, 0),
          A1 = p(-a * tx + ox, b * tz + oz, h),
          B1 = p(a * tx + ox, b * tz + oz, h),
          D1 = p(a * tx + ox, -b * tz + oz, h),
          F1 = p(-a * tx + ox, -b * tz + oz, h);
        (sk & 4 || quad(A, B, B1, A1, c),
          sk & 1 || quad(B, D2, D1, B1, c),
          sk & 8 || quad(D2, F3, F1, D1, c),
          sk & 2 || quad(F3, A, A1, F1, c),
          sk & 16 || quad(A1, B1, D1, F1, o?.top || c),
          sk & 32 || quad(F3, D2, B, A, c));
      }),
    lathe = (pf, k, c, x = 0, y = 0, z = 0, o = {}) =>
      part(() => {
        let a0 = o.a0 || 0,
          len2 = o.len ?? TAU2,
          m = pf.length,
          flat = o.flat,
          pt = (i, j) => {
            let a = a0 + (j / k) * len2;
            return X(x + cos7(a) * pf[i][0], y + pf[i][1], z + sin7(a) * pf[i][0]);
          },
          nr = [];
        for (let i = 0; i < m; i++) {
          let a = pf[max8(0, i - 1)],
            b = pf[min8(m - 1, i + 1)],
            l = hypot5(b[0] - a[0], b[1] - a[1]) || 1;
          nr.push([(b[1] - a[1]) / l, -(b[0] - a[0]) / l]);
        }
        let nv = (i, j, s) => {
            let a = a0 + (j / k) * len2,
              u = cos7(a) * nr[i][0],
              w = nr[i][1],
              v = sin7(a) * nr[i][0];
            return [(M[0] * u + M[1] * w + M[2] * v) * s, (M[4] * u + M[5] * w + M[6] * v) * s, (M[8] * u + M[9] * w + M[10] * v) * s];
          },
          sm2 = (A, na, B, nb, D2, nd, cc) => {
            (room4(3), vert2(A, ...na, cc), vert2(B, ...nb, cc), vert2(D2, ...nd, cc));
          };
        for (let j = 0; j < k; j++)
          for (let i = 0; i < m - 1; i++) {
            let r0 = pf[i][0] > 1e-4,
              r1 = pf[i + 1][0] > 1e-4,
              cc = (o.band && o.band(i, j)) || c,
              a = pt(i, j),
              b = pt(i, j + 1),
              d = pt(i + 1, j + 1),
              e = pt(i + 1, j);
            if (flat) (r0 && tri(a, d, b, cc), r1 && tri(a, e, d, cc));
            else {
              let na = nv(i, j, 1),
                nb = nv(i, j + 1, 1),
                nd = nv(i + 1, j + 1, 1),
                ne = nv(i + 1, j, 1);
              (r0 && sm2(a, na, d, nd, b, nb, cc), r1 && sm2(a, na, e, ne, d, nd, cc));
            }
            if (o.back) {
              let q0 = o.cb || c;
              (r0 && tri(a, b, d, q0), r1 && tri(a, d, e, q0));
            }
          }
        if (o.cap !== !1 && pf[m - 1][0] > 0.001 && len2 > 6.2)
          for (let j = 1; j < k - 1; j++) tri(pt(m - 1, 0), pt(m - 1, j + 1), pt(m - 1, j), o.top || c);
        if (o.under && pf[0][0] > 0.001) for (let j = 1; j < k - 1; j++) tri(pt(0, 0), pt(0, j), pt(0, j + 1), c);
      }),
    cyl = (r1, r0, h, c, x = 0, y = 0, z = 0, k = 10, o) =>
      lathe(
        [
          [r0, 0],
          [r1, h],
        ],
        k,
        c,
        x,
        y,
        z,
        o,
      ),
    prism = (k, r1, r0, h, c, x = 0, y = 0, z = 0, turn3 = 0, o) =>
      lathe(
        [
          [r0, 0],
          [r1, h],
        ],
        k,
        c,
        x,
        y,
        z,
        { flat: 1, a0: turn3, ...o },
      ),
    arc = (R, sy, m, a = 0, b = PI6 / 2) =>
      Array.from({ length: m + 1 }, (_, i) => {
        let e = a + ((b - a) * i) / m;
        return [max8(0, R * cos7(e)), R * sy * sin7(e)];
      }),
    ball = (R, c, x, y, z, k = 8, m = 4) => lathe(arc(R, 1, (m * 2) >> 0, -PI6 / 2, PI6 / 2), k, c, x, y, z, { cap: !1 }),
    rod = (x0, y0, z0, x1, y1, z1, w, c, k = 4, w1 = w, cap = !1) =>
      part(() => {
        let d = [x1 - x0, y1 - y0, z1 - z0],
          l = hypot5(...d) || 1,
          e = d.map((v2) => v2 / l),
          u0 = abs5(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0],
          u = [e[1] * u0[2] - e[2] * u0[1], e[2] * u0[0] - e[0] * u0[2], e[0] * u0[1] - e[1] * u0[0]],
          ul = hypot5(...u);
        u = u.map((v2) => v2 / ul);
        let v = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]],
          A = [],
          B = [];
        for (let i = 0; i < k; i++) {
          let a = ((i + 0.5) / k) * TAU2,
            s = sin7(a),
            o = cos7(a);
          (A.push(X(x0 + (u[0] * o + v[0] * s) * w, y0 + (u[1] * o + v[1] * s) * w, z0 + (u[2] * o + v[2] * s) * w)),
            B.push(X(x1 + (u[0] * o + v[0] * s) * w1, y1 + (u[1] * o + v[1] * s) * w1, z1 + (u[2] * o + v[2] * s) * w1)));
        }
        for (let i = 0; i < k; i++) {
          let j = (i + 1) % k;
          quad(A[i], A[j], B[j], B[i], c);
        }
        if (cap) for (let i = 1; i < k - 1; i++) (tri(B[0], B[i], B[i + 1], c), tri(A[0], A[i + 1], A[i], c));
      }),
    ext = (pg, d, c, x = 0, y = 0, z = 0, ry = 0, c2) =>
      part(() => {
        let s = sin7(ry),
          k = cos7(ry),
          p = (u, v, e) => X(x + u * k + v * s, y + e, z - u * s + v * k),
          F3 = pg.map(([a, b]) => p(a, d / 2, b)),
          B = pg.map(([a, b]) => p(a, -d / 2, b)),
          m = pg.length;
        for (let i = 1; i < m - 1; i++) (tri(F3[0], F3[i], F3[i + 1], c), tri(B[0], B[i + 1], B[i], c));
        for (let i = 0; i < m; i++) {
          let j = (i + 1) % m;
          quad(F3[i], B[i], B[j], F3[j], c2 || c);
        }
      }),
    plate = (pg, h, c, x = 0, y = 0, z = 0, o) =>
      part(() => {
        let a = 0;
        for (let i = 0; i < pg.length; i++) {
          let p = pg[i],
            e = pg[(i + 1) % pg.length];
          a += p[0] * e[1] - e[0] * p[1];
        }
        let g = a < 0 ? pg : [...pg].reverse(),
          s = o?.s ?? 1,
          U = g.map(([u, v]) => X(x + u * s, y + h, z + v * s)),
          L = g.map(([u, v]) => X(x + u, y, z + v)),
          m = g.length;
        for (let i = 1; i < m - 1; i++) (tri(U[0], U[i], U[i + 1], o?.top || c), o?.under && tri(L[0], L[i + 1], L[i], c));
        for (let i = 0; i < m; i++) {
          let j = (i + 1) % m;
          quad(L[i], L[j], U[j], U[i], c);
        }
      }),
    archw = (w, h, t, hw2, hh, c, x = 0, y = 0, z = 0, ry = 0, fill, sy = 1, k = 5) =>
      part(() =>
        at(x, y, z, ry, () => {
          let a = w / 2,
            b = hw2 / 2,
            f2 = t / 2,
            A = [
              [b, 0],
              [b, hh],
            ];
          for (let i = 1; i < k; i++) {
            let e = (i / k) * PI6;
            A.push([b * cos7(e), hh + b * sy * sin7(e)]);
          }
          A.push([-b, hh], [-b, 0]);
          for (let s of [1, -1]) {
            if (s < 0 && fill) continue;
            let p = (u, v) => X(u * s, v, f2 * s);
            (quad(p(b, 0), p(a, 0), p(a, h), p(b, h), c), quad(p(-a, 0), p(-b, 0), p(-b, h), p(-a, h), c));
            for (let i = 1; i < A.length - 2; i++) {
              let [u, v] = A[i],
                [u1, v1] = A[i + 1];
              quad(p(u, v), p(u, h), p(u1, h), p(u1, v1), c);
            }
          }
          for (let i = 0; i < A.length - 1; i++) {
            let [u, v] = A[i],
              [u1, v1] = A[i + 1];
            quad(X(u, v, -f2), X(u, v, f2), X(u1, v1, f2), X(u1, v1, -f2), K.DEEP);
          }
          if (
            (quad(X(a, 0, f2), X(a, 0, -f2), X(a, h, -f2), X(a, h, f2), c),
            quad(X(-a, 0, -f2), X(-a, 0, f2), X(-a, h, f2), X(-a, h, -f2), c),
            quad(X(-a, h, f2), X(a, h, f2), X(a, h, -f2), X(-a, h, -f2), c),
            fill)
          ) {
            let p = (u, v) => X(u, v, -f2 * 0.5);
            for (let i = 1; i < A.length - 1; i++) tri(p(...A[0]), p(...A[i]), p(...A[i + 1]), fill);
          }
        }),
      ),
    lump = (w, h, d, c, x, y, z, ry = r2() * 3) =>
      part(() => {
        let s = sin7(ry),
          k = cos7(ry),
          j = () => 0.72 + r2() * 0.4,
          p = (u, v, e) => ((u *= (j() * w) / 2), (v *= (j() * d) / 2), X(x + u * k + v * s, y + e * j(), z - u * s + v * k)),
          A = p(-1, 1, 0),
          B = p(1, 1, 0),
          D2 = p(1, -1, 0),
          F3 = p(-1, -1, 0),
          t = 0.8,
          A1 = p(-t, t, h),
          B1 = p(t, t, h),
          D1 = p(t, -t, h),
          F1 = p(-t, -t, h);
        (quad(A, B, B1, A1, c), quad(B, D2, D1, B1, c), quad(D2, F3, F1, D1, c), quad(F3, A, A1, F1, c), quad(A1, B1, D1, F1, c));
      }),
    around = (k, R, f2, a0 = 0) => {
      for (let i = 0; i < k; i++) {
        let a = a0 + (i / k) * TAU2;
        f2(cos7(a) * R, sin7(a) * R, -a + PI6 / 2, i, a);
      }
    },
    flatq = (w, h, c, x, y, z) =>
      part(() => quad(X(x - w / 2, y, z), X(x + w / 2, y, z), X(x + w / 2, y + h, z), X(x - w / 2, y + h, z), c)),
    theme = () => {
      let f2 = fresh,
        g = (a) => (f2 ? a[(SD * (a.length % 2 ? 3 : 1) + a.length) % a.length] : pick2(a));
      fresh = !1;
      let c = g(K.STONES),
        c2 = pick2(K.STONES),
        roof = g(K.ROOFS);
      return {
        c,
        c2: c2 === c ? K.WHITE : c2,
        trim: pick2(K.TRIMS),
        roof,
        roof2: pick2(K.ROOFS),
        cloth: g(K.CLOTHS),
        win: g(['sq', 'arch', 'slot', 'band', 'shut', 'sq', 'arch']),
        lit: rnd2(0.25, 0.6),
      };
    },
    sort = (n2, m = 1) => floor4(SD / (m > 1 ? n2 : 1) + SD * (m - 1)) % n2,
    DRIFTS = !1,
    drift = (...a) => DRIFTS && drift1(...a),
    drift1 = (l, x = 0, z = 0, ry = 0, h = rnd2(0.35, 0.8), w = rnd2(1.2, 2.1)) =>
      fine(() =>
        at(x, 0, z, ry, () => {
          let k = max8(5, round2(l / 0.9)),
            a = [],
            b = [],
            m = rnd2(0.3, 0.7);
          for (let i = 0; i <= k; i++) {
            let u = i / k,
              f2 = sin7(PI6 * (u < m ? u / m / 2 : 0.5 + (u - m) / (1 - m) / 2));
            (a.push(X(-l / 2 + l * u, -0.05 + h * f2 * (0.9 + r2() * 0.2), -0.1)),
              b.push(X(-l / 2 + l * u, -0.05, w * (0.12 + 0.88 * sqrt5(f2)) * (0.92 + r2() * 0.16))));
          }
          let e = (p, q0, t) => {
            room4(3);
            for (let v of [p, q0, t]) vert2(v, 0, 0.96, 0.2, K.SAND);
          };
          for (let i = 0; i < k; i++) (e(b[i], b[i + 1], a[i + 1]), e(b[i], a[i + 1], a[i]));
        }),
      ),
    glass = (st, x, y, w, h, on) => {
      let c = on ? LIT : K.INK,
        z = 0.07;
      st === 'arch'
        ? (flatq(w, h * 0.68, c, x, y, z),
          part(() => {
            let b = w / 2,
              y1 = y + h * 0.68,
              p = [
                [b, 0],
                [b * 0.7, 0.62 * h * 0.32 + 0.1],
                [0, h * 0.32 + 0.1],
                [-b * 0.7, 0.62 * h * 0.32 + 0.1],
                [-b, 0],
              ].map(([u, v]) => X(x + u, y1 + v, z));
            for (let i = 1; i < 4; i++) tri(p[0], p[i], p[i + 1], c);
          }))
        : flatq(w, h, c, x, y, z);
    },
    frame = (st, x, y, w, h, t, cl) => {
      if (st === 'arch') {
        let b = w / 2 + 0.12,
          y1 = y + h * 0.68;
        for (let s of [-1, 1])
          (box(0.2, h * 0.68, 0.3, t, x + s * b, y, 0.1, 0, 40), rod(x + s * b, y1, 0.1, x, y1 + h * 0.32 + 0.25, 0.1, 0.13, t, 4));
        box(w + 0.6, 0.18, 0.42, t, x, y - 0.18, 0.15, 0, 40);
      } else if (st === 'slot') {
        for (let s of [-1, 1]) box(0.18, h + 0.5, 0.36, t, x + s * (w / 2 + 0.09), y - 0.2, 0.12, 0, 40);
        box(w + 0.5, 0.16, 0.3, t, x, y + h, 0.12, 0, 40);
      } else if (st === 'band') {
        (box(w + 0.3, 0.2, 0.42, t, x, y + h, 0.14, 0, 40), box(w + 0.3, 0.18, 0.3, t, x, y - 0.18, 0.1, 0, 40));
        for (let s of [-1, 1]) box(0.12, h, 0.2, t, x + (s * w) / 6, y, 0.06, 0, 40);
      } else if (
        (box(w + 0.55, 0.22, 0.44, t, x, y + h, 0.15, 0, 40), box(w + 0.4, 0.16, 0.36, t, x, y - 0.16, 0.12, 0, 40), st === 'shut')
      )
        for (let s of [-1, 1]) box(w * 0.48, h, 0.12, cl, x + s * w * 0.78, y, 0.1, 0, 40);
      else box(0.1, h, 0.14, t, x, y, 0.05, 0, 40);
    },
    WINS = { sq: [1.05, 1.35], arch: [1, 2], slot: [0.5, 2.1], band: [2.3, 0.95], shut: [0.9, 1.4] },
    door = (x, t, o = {}) => {
      let w = o.w || 2.1,
        h = o.h || 3.2;
      (solid(() => {
        flatq(w, h, K.INK, x, 0, 0.07);
        for (let s of [-1, 1]) box(0.42, h + 0.3, 0.55, t, x + s * (w / 2 + 0.2), 0, 0.18, 0, 40);
        box(w + 1.1, 0.45, 0.7, t, x, h, 0.24, 0, 40);
      }),
        fine(() => {
          (box(w * 0.42, h * 0.86, 0.16, o.leaf || K.TEAL, x - w * 0.24, 0, 0.1, 0, 40),
            box(w * 0.6, 0.24, 0.2, LIT, x, h + 0.12, 0.62, 0, 40),
            box(w + 1.3, 0.3, 1.1, K.OFF, x, -0.05, 0.6, 0, 40));
        }),
        chance(0.5) && tilt(x, h + 0.75, 0.2, 0.28, 0, 0, () => box(w + 1.5, 0.16, 1.5, o.leaf || t, 0, 0, 0.7)));
    },
    facade = (w, h, o) => {
      let k = max8(1, round2(w / (o.pw || 3.3))),
        pw = w / k,
        [ww, wh] = WINS[o.win] || [1, 1],
        sy = o.y ?? 1.35,
        jh = min8(wh, h - sy - 0.6);
      for (let i = 0; i < k; i++) {
        let x = -w / 2 + pw * (i + 0.5),
          dr = o.door === i,
          has = !dr && o.win && pw > ww + 0.4 && chance(o.dens ?? 0.86),
          on = chance(o.lit ?? 0.4),
          c = chance(0.07) ? pick2([K.OFF, K.RUST, o.c2 || o.c]) : o.c;
        (solid(() => {
          (box(pw, h, 0.45, c, x, 0, -0.225, 0, o.sk ?? 32), has && glass(o.win, x, sy, ww, jh, on));
        }),
          fine(() => {
            (has && frame(o.win, x, sy, ww, jh, o.t, o.cl || K.TEAL),
              !dr && h > 2.2 && box(pw + 0.02, 0.55, 0.2, o.c2 || o.t, x, 0, 0.06, 0, 43),
              i && o.pil !== 0 && h > 2.2 && box(0.34, h - 0.1, 0.2, o.t, x - pw / 2, 0, 0.07, 0, 56));
          }),
          dr && door(x, o.t, { leaf: o.cl, w: min8(2.1, pw - 1) }));
      }
    },
    walls = (w, h, d, o, x = 0, y = 0, z = 0, ry = 0) =>
      at(x, y, z, ry, () => {
        for (let k = 0; k < 4; k++) {
          if (o.skip?.includes(k)) continue;
          let l = k % 2 ? d - 0.9 : w,
            a = (k * PI6) / 2,
            e = k % 2 ? w / 2 : d / 2,
            np = max8(1, round2(l / (o.pw || 3.3)));
          at(sin7(a) * e, 0, cos7(a) * e, a, () => facade(l, h, { ...o, door: o.doors?.includes(k) ? (np > 2 ? ri(0, np - 1) : 0) : -1 }));
        }
        if (o.band !== 0)
          for (let k = 0; k < 4; k++) {
            if (o.skip?.includes(k)) continue;
            let a = (k * PI6) / 2,
              l = k % 2 ? d : w + 0.36,
              e = (k % 2 ? w : d) / 2;
            box(l, 0.3, 0.36, o.t, sin7(a) * (e + 0.02), h - 0.3, cos7(a) * (e + 0.02), a, 32);
          }
      }),
    deck = (w, d, y, c, x = 0, z = 0) => {
      let a = max8(1, round2(w / 3.6)),
        b = max8(1, round2(d / 3.6));
      for (let i = 0; i < a; i++)
        for (let j = 0; j < b; j++)
          box(
            w / a - 0.05,
            0.3,
            d / b - 0.05,
            c,
            x - w / 2 + (w / a) * (i + 0.5),
            y - 0.12 + r2() * 0.05,
            z - d / 2 + (d / b) * (j + 0.5),
            0,
            32,
          );
    },
    edge = (w, d, y, c, t, st = 'plain', x = 0, z = 0) =>
      at(x, y, z, 0, () => {
        for (let k = 0; k < 4; k++) {
          let a = (k * PI6) / 2,
            l = k % 2 ? d - 0.8 : w,
            e = (k % 2 ? w : d) / 2 - 0.2;
          at(sin7(a) * e, 0, cos7(a) * e, a, () => {
            if (st === 'rail')
              (fine(() => {
                let m = max8(2, round2(l / 2.2));
                for (let i = 0; i <= m; i++) box(0.1, 1, 0.1, K.DARK, -l / 2 + (l * i) / m, 0, 0, 0, 56);
                for (let u of [0.5, 0.95]) box(l, 0.09, 0.09, K.DARK, 0, u, 0, 0, 35);
              }),
                box(l, 0.25, 0.4, t, 0, 0, 0));
            else if (st === 'low') box(l, 0.45, 0.45, t, 0, 0, 0);
            else {
              let m = max8(1, round2(l / 4.5));
              for (let i = 0; i < m; i++) {
                let x2 = -l / 2 + (l / m) * (i + 0.5);
                if (st === 'broken' && chance(0.3)) {
                  box((l / m) * 0.5, 0.4, 0.4, c, x2 - (l / m) * 0.2, 0, 0);
                  continue;
                }
                solid(() => {
                  (box(l / m, 0.85, 0.4, c, x2, 0, 0), box(l / m, 0.16, 0.56, t, x2, 0.85, 0, 0, 35));
                });
              }
              st === 'cren' &&
                fine(() => {
                  let g = max8(2, round2(l / 1.5));
                  for (let i = 0; i < g; i++) box(0.75, 0.5, 0.42, t, -l / 2 + (l * (i + 0.5)) / g, 1, 0);
                });
            }
          });
        }
      }),
    gable = (w, d, y, h, c, t, x = 0, z = 0, ry = 0, o = {}) =>
      at(x, y, z, ry, () => {
        let k = max8(2, round2(w / 2.6)),
          a = Math.atan2(h, d / 2),
          L = hypot5(h, d / 2) + 0.45;
        for (let s of [1, -1])
          for (let i = 0; i < k; i++) {
            let u = -w / 2 + (w / k) * (i + 0.5),
              gl = o.glass && chance(o.glass),
              cc = chance(0.08) ? K.RUST : c;
            (o.gaps && chance(o.gaps)) ||
              tilt(u, h, 0, 0, s > 0 ? 0 : PI6, 0, () =>
                tilt(0, 0, 0, a, 0, 0, () =>
                  solid(() => {
                    if (gl) box(w / k - 0.03, 0.24, L, cc, 0, 0, L / 2, 0, 40);
                    else
                      for (let e = 0; e < 3; e++)
                        tilt(0, 0.02 + e * 0.02, (L * e) / 3, -0.05, 0, 0, () =>
                          box(w / k - 0.03, 0.24, L / 3 + 0.12, e === 1 ? cc.map((v) => v * 0.93) : cc, 0, 0, L / 6, 0, 40),
                        );
                    gl
                      ? box((w / k) * 0.6, 0.1, L * 0.5, K.PALE, 0, 0.24, L * 0.5)
                      : box(0.16, 0.12, L, t, w / k / 2 - 0.1, 0.24, L / 2, 0, 40);
                  }),
                ),
              );
          }
        for (let s of [1, -1])
          ext(
            s > 0
              ? [
                  [-d / 2, 0],
                  [d / 2, 0],
                  [0, h],
                ]
              : [
                  [-d / 2, 0],
                  [d / 2, 0],
                  [0, h],
                ],
            0.4,
            o.wall || t,
            s * (w / 2 - 0.25),
            0,
            0,
            PI6 / 2,
          );
        box(w + 0.3, 0.22, 0.5, t, 0, h + 0.1, 0);
      }),
    shell = (R, y, c, o = {}, x = 0, z = 0) => {
      let k = o.k || 12,
        g = o.g || 2,
        m = o.m || 5,
        sy = o.sy ?? 1,
        sl = k / g;
      for (let i = 0; i < sl; i++)
        for (let b = 0; b < 2; b++) {
          if (o.open && chance(o.open)) continue;
          let e0 = b ? 0.72 : 0,
            e1 = b ? PI6 / 2 : 0.72,
            p = arc(R, sy, b ? max8(2, m - 2) : 2, e0, e1),
            pc = chance(o.patch || 0) ? pick2([K.RUST, K.OFF, K.METAL, o.c2 || K.ORANGE]) : chance(o.glass || 0) ? K.PALE : c;
          solid(() => lathe(p, g, pc, x, y, z, { a0: (i / sl) * TAU2, len: TAU2 / sl, cap: !1, back: o.back }));
        }
      if (R > 2.4 && o.ribs !== 0) {
        let q2 = R * cos7(0.72) * 1.012;
        for (let i = 0; i < sl; i += 2)
          fine(() => {
            for (let j = 0; j < 2 * g; j++) {
              let a = ((i + j / g) / sl) * TAU2,
                b = ((i + (j + 1) / g) / sl) * TAU2;
              rod(
                x + cos7(a) * q2,
                y + R * sy * sin7(0.72) * 1.012,
                z + sin7(a) * q2,
                x + cos7(b) * q2,
                y + R * sy * sin7(0.72) * 1.012,
                z + sin7(b) * q2,
                0.09,
                o.trim || K.OFF,
                3,
              );
            }
          });
        for (let i = 0; i < sl; i++)
          if (chance(0.55)) {
            let a = ((i + 0.5) / sl) * TAU2,
              e0 = pick2([0.36, 1.02]),
              q3 = R * cos7(e0) * 0.985;
            fine(() =>
              at(x + cos7(a) * q3, y + R * sy * sin7(e0) * 0.985, z + sin7(a) * q3, PI6 / 2 - a, () =>
                tilt(0, 0, 0, PI6 / 2 - Math.atan2(sin7(e0) * 1, cos7(e0) * sy) * 1, 0, 0, () => {
                  let w = rnd2(0.6, 1.1);
                  (box(w, 0.16, w * 0.8, pick2([K.METAL, o.trim || K.OFF, c]), 0, 0, 0),
                    chance(0.4) && box(w * 0.6, 0.1, w * 0.4, K.INK, 0, 0.16, 0));
                }),
              ),
            );
          }
      }
      if (o.ribs !== 0)
        for (let i = 0; i < sl; i++) {
          let a = (i / sl) * TAU2;
          fine(() => {
            for (let b = 0; b < 4; b++) {
              let e = b * 0.37,
                f2 = (b + 1) * 0.37;
              rod(
                x + cos7(a) * R * cos7(e) * 1.01,
                y + R * sy * sin7(e) * 1.01,
                z + sin7(a) * R * cos7(e) * 1.01,
                x + cos7(a) * R * cos7(f2) * 1.01,
                y + R * sy * sin7(f2) * 1.01,
                z + sin7(a) * R * cos7(f2) * 1.01,
                o.rw || 0.13,
                o.trim || K.OFF,
                3,
              );
            }
          });
        }
    },
    barrel = (R, L, y, c, o = {}, x = 0, z = 0, ry = 0) =>
      at(x, y, z, ry, () => {
        let k = o.k || 8,
          sg = max8(1, round2(L / (o.seg || 3))),
          l = L / sg,
          sy = o.sy ?? 1,
          p = (j) => {
            let a = (j / k) * PI6;
            return [cos7(a) * R, sin7(a) * R * sy];
          };
        for (let i = 0; i < sg; i++) {
          let x0 = -L / 2 + l * i,
            two =
              k >= 6
                ? [
                    [0, (k / 2) | 0],
                    [(k / 2) | 0, k],
                  ]
                : [[0, k]];
          for (let [j0, j1] of two) {
            if (o.open && chance(o.open)) continue;
            let pc = chance(o.patch || 0) ? pick2([K.RUST, K.METAL, K.OFF, c]) : c,
              gl = chance(o.glass || 0);
            solid(() => {
              for (let j = j0; j < j1; j++) {
                let [z0, y0] = p(j),
                  [z1, y1] = p(j + 1),
                  cc = gl && j === (j0 || j1 - 1) ? K.PALE : pc;
                (quad(X(x0, y0, z0), X(x0 + l, y0, z0), X(x0 + l, y1, z1), X(x0, y1, z1), cc),
                  o.back && quad(X(x0, y1, z1), X(x0 + l, y1, z1), X(x0 + l, y0, z0), X(x0, y0, z0), o.cb || K.DEEP));
              }
            });
          }
        }
        if (o.ribs !== 0)
          for (let i = 0; i <= sg; i++) {
            let rx = -L / 2 + l * i;
            part(
              () => {
                for (let j = 0; j < k; j++) {
                  let [z0, y0] = p(j),
                    [z1, y1] = p(j + 1),
                    g = 1.045,
                    w = o.rw || 0.2;
                  (quad(
                    X(rx - w, y0 * g, z0 * g),
                    X(rx + w, y0 * g, z0 * g),
                    X(rx + w, y1 * g, z1 * g),
                    X(rx - w, y1 * g, z1 * g),
                    o.trim || K.TRIM,
                  ),
                    o.thin ||
                      (quad(
                        X(rx + w, y0 * g, z0 * g),
                        X(rx + w, y0 * 0.97, z0 * 0.97),
                        X(rx + w, y1 * 0.97, z1 * 0.97),
                        X(rx + w, y1 * g, z1 * g),
                        o.trim || K.TRIM,
                      ),
                      quad(
                        X(rx - w, y0 * 0.97, z0 * 0.97),
                        X(rx - w, y0 * g, z0 * g),
                        X(rx - w, y1 * g, z1 * g),
                        X(rx - w, y1 * 0.97, z1 * 0.97),
                        o.trim || K.TRIM,
                      )));
                }
              },
              o.ribsm ?? (i % 2 ? 1 : 0),
            );
          }
        if (o.ends !== 0)
          for (let s of [1, -1]) {
            if (o.endskip === s) continue;
            let pg = [];
            for (let j = 0; j <= k; j++) pg.push(p(j));
            ext(pg, 0.35, o.end || c, s * (L / 2 - 0.2), 0, 0, PI6 / 2);
          }
      }),
    dish = (x, y, z, R, ry, el = 0.9, c = K.WHITE) => {
      (fine(() => {
        (cyl(0.13, 0.24, R * 0.7, K.STEEL, x, y, z, 5),
          tilt(x, y + R * 0.75, z, 0, ry, 0, () =>
            tilt(0, 0, 0, el, 0, 0, () => {
              (rod(0, 0.1, 0, 0, R * 0.95, 0, 0.05, K.DARK, 3), box(0.22, 0.2, 0.22, K.RED, 0, R * 0.9, 0));
            }),
          ));
      }),
        part(
          () =>
            tilt(x, y + R * 0.75, z, 0, ry, 0, () =>
              tilt(0, 0, 0, el, 0, 0, () =>
                lathe(
                  [
                    [0.12 * R, 0],
                    [0.6 * R, 0.1 * R],
                    [R, 0.36 * R],
                  ],
                  10,
                  K.METAL,
                  0,
                  0,
                  0,
                  { cap: !1, back: 1, cb: c },
                ),
              ),
            ),
          R > 0.9 ? 0 : 1,
        ));
    },
    aerial = (x, y, z, h) =>
      fine(() => {
        (rod(x, y, z, x, y + h, z, 0.07, K.DARK, 3), box(0.24, 0.24, 0.24, K.RED, x, y + h, z));
        for (let u of [0.6, 0.8]) rod(x - 0.5, y + h * u, z, x + 0.5, y + h * u, z, 0.04, K.DARK, 3);
      }),
    tank = (x, y, z, R, h, c = pick2(K.PAINTS)) =>
      part(() => {
        for (let [a, b] of [
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ])
          box(0.14, 0.9, 0.14, K.DARK, x + a * R * 0.6, y, z + b * R * 0.6, 0, 48);
        (lathe(
          [
            [R, 0.8],
            [R, 0.8 + h],
            [R * 0.2, 1.1 + h],
          ],
          8,
          c,
          x,
          y,
          z,
        ),
          cyl(R * 1.05, R * 1.05, 0.14, K.DARK, x, y + 0.8 + h * 0.5, z, 8));
      }),
    ac = (x, y, z, ry = 0) =>
      part(
        () =>
          at(x, y, z, ry, () => {
            (box(1.9, 1.1, 1.4, K.METAL, 0, 0.15, 0),
              cyl(0.5, 0.5, 0.12, K.INK, -0.35, 1.25, 0, 7),
              box(0.5, 0.12, 1, K.DARK, 0.6, 1.25, 0),
              box(2.1, 0.2, 0.2, K.DARK, 0, 0, 0.5),
              box(2.1, 0.2, 0.2, K.DARK, 0, 0, -0.5));
          }),
        0,
      ),
    skylight = (x, y, z, w, d, on) =>
      part(() => {
        (box(w, 0.45, d, K.OFF, x, y, z),
          box(w - 0.35, 0.3, d - 0.35, on ? LIT : K.PALE, x, y + 0.42, z, 0, 32, { tx: 0.8, tz: 0.6 }),
          box(0.12, 0.42, d, K.OFF, x, y + 0.36, z));
      }, 0),
    duct = (x, y, z, l, ry) =>
      part(
        () =>
          at(x, y, z, ry, () => {
            (box(l, 0.6, 0.7, K.METAL, 0, 0.3, 0, 0, 0), box(0.8, 0.95, 0.8, K.METAL, l / 2, 0, 0));
            for (let i = 0; i < 3; i++) box(0.14, 0.72, 0.84, K.STEEL, -l / 2 + (l * (i + 0.5)) / 3.4, 0.24, 0, 0, 32);
          }),
        l > 2.6 ? 0 : 1,
      ),
    vent = (x, y, z, h = rnd2(0.8, 1.8)) =>
      part(() => {
        (cyl(0.22, 0.22, h, K.STEEL, x, y, z, 6, { cap: !1 }),
          lathe(
            [
              [0.5, 0],
              [0.08, 0.4],
            ],
            6,
            K.METAL,
            x,
            y + h - 0.05,
            z,
          ));
      }, 1),
    hut = (x, y, z, c, t, w = 2.6, d = 2.4, h = 2.7) => {
      (solid(() => {
        (box(w, h, d, c, x, y, z), flatq(1, 1.9, K.INK, x, y, z + d / 2 + 0.06));
      }),
        box(w + 0.4, 0.25, d + 0.4, t, x, y + h, z, 0, 32));
    },
    panels = (x, y, z, ry, k = 2) =>
      part(
        () =>
          at(x, y, z, ry, () => {
            for (let i = 0; i < k; i++) {
              let u = (i - (k - 1) / 2) * 1.7;
              (tilt(u, 0.75, 0, 0.5, 0, 0, () => {
                (box(1.55, 0.12, 2, i % 2 ? K.BLUE : K.NAVY, 0, 0, 0), box(0.06, 0.05, 2, K.OFF, 0, 0.12, 0, 0, 47));
              }),
                box(0.1, 0.8, 0.1, K.STEEL, u, 0, -0.4, 0, 48));
            }
          }),
        0,
      ),
    crates = (x, y, z, k = 3) =>
      part(() => {
        for (let i = 0; i < k; i++) {
          let s = rnd2(0.7, 1.3);
          box(
            s,
            s * 0.85,
            s * rnd2(0.8, 1.3),
            pick2([K.OFF, K.RUST, K.TEAL, K.YELLOW, K.STEEL]),
            x + rnd2(-1, 1),
            y + (i > 2 ? 0.8 : 0),
            z + rnd2(-0.8, 0.8),
            r2() * 3,
          );
        }
      }, 1),
    planter = (x, y, z, l) =>
      part(() => {
        box(l, 0.5, 0.9, K.TRIM, x, y, z);
        for (let i = 0; i < l / 0.8; i++)
          lump(0.8, rnd2(0.5, 1), 0.8, chance(0.6) ? K.LEAF : K.GREEN, x - l / 2 + 0.4 + i * 0.8, y + 0.4, z);
      }, 1),
    washing = (x, y, z, l, ry) =>
      fine(() =>
        at(x, y, z, ry, () => {
          for (let s of [-1, 1]) box(0.1, 2.1, 0.1, K.DARK, (s * l) / 2, 0, 0);
          box(l, 0.04, 0.04, K.DARK, 0, 2, 0);
          for (let u = -l / 2 + 0.6; u < l / 2 - 0.4; u += 0.95) box(0.7, rnd2(0.7, 1.2), 0.07, pick2(K.CLOTHS), u, 0.85, 0, 0, 48);
        }),
      ),
    barrels = (x, y, z, k = 3) =>
      part(() => {
        for (let i = 0; i < k; i++)
          cyl(
            0.45,
            0.45,
            1.15,
            pick2([K.ORANGE, K.TEAL, K.RUST, K.STEEL]),
            x + (i % 2) * 0.98,
            y,
            z + (i >> 1) * 0.98 - 0.3 + r2() * 0.15,
            7,
          );
      }, 1),
    shade = (x, y, z, w, d, c, ry = 0, h = 2.3) => {
      (fine(() =>
        at(x, y, z, ry, () => {
          for (let [a, b] of [
            [1, 1],
            [1, -1],
            [-1, 1],
            [-1, -1],
          ])
            box(0.12, h + (b > 0 ? 0 : 0.5), 0.12, K.DARK, a * (w / 2 - 0.15), 0, b * (d / 2 - 0.15), 0, 48);
        }),
      ),
        at(x, y + h, z, ry, () =>
          solid(() => {
            let k = max8(3, round2(w / 1.1));
            tilt(0, 0.25, 0, Math.atan2(0.5, d), 0, 0, () => {
              for (let i = 0; i < k; i++)
                box(w / k, 0.1, d, i % 2 ? K.OFF : c, -w / 2 + (w / k) * (i + 0.5), -0.12 * sin7(((i + 0.5) / k) * PI6), 0, 0, 0);
            });
          }),
        ));
    };
  return {
    r: r2,
    pick: pick2,
    rnd: rnd2,
    ri,
    chance,
    seed(s) {
      ((SD = abs5(s | 0)),
        (fresh = !0),
        (q = (Math.imul(s | 0, 2654435761) ^ 1540483477) | 0),
        (n = 0),
        (parts = []),
        (M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]),
        (open = !1),
        (charred = 0),
        r2(),
        r2());
    },
    char(v) {
      charred = v;
    },
    raw: () => ({ P: P2.slice(0, n * 3), N: N2.slice(0, n * 3), C: C2.slice(0, n * 3), parts }),
    reset() {
      ((n = 0), (parts = []));
    },
    mirror(sx, sz, dx = 0) {
      for (let i = 0; i < n; i++) ((P2[i * 3] = P2[i * 3] * sx + dx), (P2[i * 3 + 2] *= sz), (N2[i * 3] *= sx), (N2[i * 3 + 2] *= sz));
      if (sx * sz < 0)
        for (let i = 0; i < n * 3; i += 9)
          for (let A of [P2, N2, C2])
            for (let j = 0; j < 3; j++) {
              let v = A[i + 3 + j];
              ((A[i + 3 + j] = A[i + 6 + j]), (A[i + 6 + j] = v));
            }
    },
    put(p, nn, c, k) {
      room4(3);
      for (let i = 0; i < 3; i++) {
        let o = n * 3;
        for (let j = 0; j < 3; j++)
          ((P2[o + j] = p[i][j]), (N2[o + j] = nn[i][j]), (C2[o + j] = c[i][j] * (c[i][0] > 0.99 || c[i][2] > 0.99 ? 1 : k)));
        n++;
      }
    },
    take() {
      let g = new BufferGeometry(),
        a = (k, A) => g.setAttribute(k, new BufferAttribute(A.slice(0, n * 3), 3));
      return (a('position', P2), a('normal', N2), a('color', C2), (g.userData = { pieces: parts }), (parts = []), (n = 0), g);
    },
    tri,
    quad,
    X,
    part,
    solid,
    fine,
    tilt,
    at,
    box,
    lathe,
    cyl,
    prism,
    arc,
    ball,
    rod,
    ext,
    plate,
    archw,
    lump,
    around,
    flatq,
    theme,
    drift,
    glass,
    frame,
    door,
    facade,
    walls,
    deck,
    edge,
    gable,
    shell,
    barrel,
    dish,
    aerial,
    tank,
    ac,
    skylight,
    duct,
    vent,
    hut,
    panels,
    crates,
    planter,
    washing,
    barrels,
    shade,
    awning: (w, x, y, c, d = 1.7) =>
      solid(() =>
        tilt(x, y, 0.05, 0.42, 0, 0, () => {
          let k = max8(3, round2(w / 0.9));
          for (let i = 0; i < k; i++) box(w / k, 0.09, d, i % 2 ? K.OFF : c, -w / 2 + (w / k) * (i + 0.5), 0, d / 2, 0, 0);
        }),
      ),
    sign: (x, y, z, w, h, c) =>
      part(
        () => {
          (box(w, h, 0.25, K.INK, x, y, z, 0, 32), box(w - 0.25, h - 0.25, 0.12, c, x, y + 0.12, z + 0.14, 0, 40));
          let u = x - w / 2 + 0.55;
          for (; u < x + w / 2 - 0.4;) {
            let k = ri(0, 3),
              m = chance(0.3) ? LIT : K.WHITE;
            (k === 0
              ? box(0.16, h * 0.5, 0.1, m, u, y + h * 0.25, z + 0.22, 0, 40)
              : k === 1
                ? (box(0.5, 0.16, 0.1, m, u, y + h * 0.62, z + 0.22, 0, 40), box(0.16, h * 0.3, 0.1, m, u, y + h * 0.25, z + 0.22, 0, 40))
                : k === 2
                  ? box(0.42, 0.42, 0.1, m, u, y + h * 0.36, z + 0.22, 0, 40)
                  : (box(0.5, 0.14, 0.1, m, u, y + h * 0.3, z + 0.22, 0, 40), box(0.5, 0.14, 0.1, m, u, y + h * 0.58, z + 0.22, 0, 40)),
              (u += 0.8));
          }
        },
        w > 2.4 ? 0 : 1,
      ),
    banner: (x, y, h, c, w = 1.1) =>
      part(
        () => {
          (box(w + 0.4, 0.12, 0.3, K.DARK, x, y, 0.25, 0, 0),
            ext(
              [
                [-w / 2, -h],
                [0, -h - 0.45],
                [w / 2, -h],
                [w / 2, 0],
                [-w / 2, 0],
              ],
              0.09,
              c,
              x,
              y,
              0.3,
            ),
            box(w * 0.5, w * 0.5, 0.06, K.WHITE, x, y - h * 0.45, 0.37, 0, 40),
            box(w, 0.14, 0.06, K.WHITE, x, y - h * 0.8, 0.37, 0, 40));
        },
        h > 3 ? 0 : 1,
      ),
    stairs: (k, w, c, x = 0, y = 0, z = 0, ry = 0, rise = 0.42, run2 = 0.62) =>
      part(
        () =>
          at(x, y, z, ry, () => {
            for (let i = 0; i < k; i++) box(w, (k - i) * rise, run2, c, 0, 0, i * run2 + run2 / 2, 0, (i === k - 1, 40));
          }),
        k * w > 9 ? 0 : 1,
      ),
    flight: (x, h, c, dir = 1, w = 1.3) => {
      let k = round2(h / 0.55),
        run2 = 0.62;
      (solid(() => {
        for (let i = 0; i < k; i++)
          box(run2, 0.55 * (i + 1) - max8(0, 0.55 * (i - 2)), w, c, x + dir * i * run2, max8(0, 0.55 * (i - 2)), w / 2, 0, 40);
      }),
        fine(() => {
          rod(x, 1.1, w, x + dir * k * run2, h + 1, w, 0.06, K.DARK, 3);
          for (let i = 0; i < k; i += 3) box(0.08, 1, 0.08, K.DARK, x + dir * i * run2, 0.55 * (i + 1), w, 0, 48);
        }));
    },
    ladder: (x, z, h, ry, y = 0) =>
      fine(() =>
        at(x, y, z, ry, () => {
          for (let l of [-0.32, 0.32]) box(0.09, h, 0.09, K.STEEL, l, 0, 0.15, 0, 48);
          for (let e = 0.6; e < h; e += 0.9) box(0.62, 0.08, 0.08, K.STEEL, 0, e, 0.15, 0, 43);
        }),
      ),
    buttress: (x, h, c, t, w = 0.7) =>
      part(
        () => {
          (box(w, h, 0.8, c, x, 0, 0.4, 0, 40, { tz: 0.35, oz: -0.26 }), box(w + 0.2, 0.2, 0.7, t, x, h, 0.1, 0, 40));
        },
        h * w > 2.6 && h > 3 ? 0 : 1,
      ),
    balcony: (x, y, w, c, t) =>
      part(() => {
        (box(w, 0.24, 1.3, t, x, y, 0.65, 0, 8), box(w, 0.8, 0.14, c, x, y + 0.24, 1.2));
        for (let s of [-1, 1]) box(0.14, 0.8, 1.1, c, x + s * (w / 2 - 0.07), y + 0.24, 0.6, 0, 40);
        for (let s of [-1, 1]) box(0.25, 0.7, 0.8, t, x + s * w * 0.3, y - 0.7, 0.4, 0, 40);
      }, 0),
    pipe: (x, h, c = K.METAL) =>
      fine(() => {
        rod(x, 0, 0.25, x, h, 0.25, 0.16, c, 5);
        for (let y = 1; y < h; y += 2.2) box(0.5, 0.14, 0.4, K.DARK, x, y, 0.2, 0, 40);
      }),
    lampw: (x, y) =>
      fine(() => {
        (rod(x, y, 0, x, y + 0.3, 0.8, 0.05, K.DARK, 3), box(0.4, 0.16, 0.4, LIT, x, y + 0.12, 0.85, 0, 0));
      }),
    clutter: (w, d, y, k, t, x = 0, z = 0) => {
      let a = max8(1, floor4(w / 2.9)),
        b = max8(1, floor4(d / 2.9)),
        cells = [];
      for (let i = 0; i < a; i++)
        for (let j = 0; j < b; j++) cells.push([x - w / 2 + (w / a) * (i + 0.5), z - d / 2 + (d / b) * (j + 0.5)]);
      let last = -1,
        th = t || theme();
      k = round2(k * 1.4);
      for (let i = 0; i < k && cells.length; i++) {
        let [u, v] = cells.splice(floor4(r2() * cells.length), 1)[0],
          X0 = u + rnd2(-0.3, 0.3),
          Z = v + rnd2(-0.3, 0.3),
          s = ri(0, 14);
        (s === last && (s = (s + 5) % 15),
          (last = s),
          s === 0
            ? ac(X0, y, Z, pick2([0, PI6 / 2]))
            : s === 1
              ? tank(X0, y, Z, rnd2(0.7, 1), rnd2(1, 1.7))
              : s === 2
                ? skylight(X0, y, Z, rnd2(1.7, 2.4), rnd2(1.3, 1.9), chance(0.4))
                : s === 3
                  ? duct(X0, y, Z, rnd2(1.8, 2.6), pick2([0, PI6 / 2]))
                  : s === 4
                    ? panels(X0, y, Z, rnd2(-0.3, 0.3) + pick2([0, PI6]), 1 + (w > 4))
                    : s === 5
                      ? dish(X0, y, Z, rnd2(0.7, 1.15), r2() * 6, rnd2(0.5, 1.1))
                      : s === 6
                        ? hut(X0, y, Z, th.c, th.trim, 2.1, 2, 2.5)
                        : s === 7
                          ? (vent(X0 - 0.5, y, Z), vent(X0 + 0.4, y, Z + 0.4))
                          : s === 8
                            ? crates(X0, y, Z, ri(2, 4))
                            : s === 9
                              ? planter(X0, y, Z, rnd2(1.6, 2.4))
                              : s === 10
                                ? washing(X0, y, Z, 2.6, r2() * 3)
                                : s === 11
                                  ? barrels(X0 - 0.4, y, Z, ri(2, 4))
                                  : s === 12
                                    ? shade(X0, y, Z, 2.5, 2.2, th.cloth, pick2([0, PI6 / 2, PI6]))
                                    : s === 13
                                      ? aerial(X0, y, Z, rnd2(2, 3.6))
                                      : part(() => {
                                          (cyl(0.8, 0.9, 0.5, K.OFF, X0, y, Z, 8),
                                            lathe(arc(0.8, 0.7, 2), 8, K.PALE, X0, y + 0.5, Z, { cap: !1 }));
                                        }, 0));
      }
    },
    gear: (x, y, z) => {
      let s = ri(0, 5);
      s === 0
        ? ac(x, y, z, pick2([0, PI6 / 2]))
        : s === 1
          ? skylight(x, y, z, rnd2(2, 3), 1.6, chance(0.3))
          : s === 2
            ? duct(x, y, z, rnd2(2.7, 3.6), pick2([0, PI6 / 2]))
            : s === 3
              ? part(() => {
                  for (let i = 0; i < 3; i++)
                    (cyl(0.3, 0.3, 0.7, K.STEEL, x - 1 + i, y, z, 6, { cap: !1 }),
                      lathe(
                        [
                          [0.55, 0],
                          [0.5, 0.3],
                          [0.1, 0.5],
                        ],
                        6,
                        K.METAL,
                        x - 1 + i,
                        y + 0.7,
                        z,
                      ));
                }, 0)
              : s === 4
                ? part(() => {
                    (box(1.4, 0.5, 1.4, K.STEEL, x, y, z),
                      cyl(0.85, 0.65, 0.9, K.OFF, x, y + 0.5, z, 8),
                      cyl(0.7, 0.7, 0.1, K.INK, x, y + 1.36, z, 8));
                  }, 0)
                : tank(x, y, z, 0.7, 1.2);
    },
    sort,
    lumps: (k, R, cs, x = 0, z = 0, y = -0.1, s0 = 0.35, s1 = 1.1) => {
      for (let i = 0; i < k; i++) {
        let a = r2() * TAU2,
          d = sqrt5(r2()) * R,
          s = rnd2(s0, s1);
        lump(s * rnd2(0.8, 1.5), s, s, pick2(cs), x + cos7(a) * d, y, z + sin7(a) * d);
      }
    },
  };
}
var { PI: PI7, sin: sin8, cos: cos8, max: max9, min: min9, abs: abs6, floor: floor5, round: round3, hypot: hypot6 } = Math,
  TAU3 = PI7 * 2,
  { RED, WHITE, OFF, METAL, STEEL, DARK, INK, RUST, ORANGE, YELLOW, TEAL, BLUE, NAVY, GREEN, LEAF, PALE, DUST, DEEP, TRIM, CHAR, EMBER } =
    K,
  OLD = [11887946, 13205338, 10243900, 14064242].map(hex),
  HULL = [14208962, 12168870, 10327194, 14070924, 8362646].map(hex),
  BASALT = hex(4865868),
  BRONZE = hex(9398844),
  PATINA = hex(7315598);
function createKit(seed = 1) {
  let Y = createYard(),
    {
      r: r2,
      pick: pick2,
      rnd: rnd2,
      ri,
      chance,
      at,
      tilt,
      part,
      solid,
      fine,
      box,
      lathe,
      cyl,
      prism,
      arc,
      ball,
      rod,
      ext,
      plate,
      archw,
      lump,
      around,
      flatq,
      theme,
      drift,
      door,
      facade,
      walls,
      deck,
      edge,
      gable,
      shell,
      barrel,
      dish,
      aerial,
      tank,
      ac,
      skylight,
      duct,
      vent,
      hut,
      panels,
      crates,
      planter,
      washing,
      barrels,
      shade,
      awning,
      sign,
      banner,
      stairs,
      flight,
      ladder,
      buttress,
      balcony,
      pipe,
      lampw,
      clutter,
      gear,
      sort,
      lumps,
      quad,
      tri,
      X,
    } = Y;
  Y.seed(seed);
  let SIDE = (w, d, k, f2) =>
      at(sin8((k * PI7) / 2) * (k % 2 ? w / 2 : 0), 0, cos8((k * PI7) / 2) * (k % 2 ? 0 : d / 2), (k * PI7) / 2, () => f2(k % 2 ? d : w)),
    dress = (w, d, h, th, k) => {
      let was = -1;
      for (let i = 0; i < k; i++)
        SIDE(w, d, ri(0, 3), (l) => {
          let x = rnd2(-0.36, 0.36) * l,
            s = ri(0, 11);
          if ((s === was && (s = (s + 4) % 12), (was = s), s === 0)) awning(rnd2(2.2, 3.6), x, min9(h - 0.4, 3.7), th.cloth);
          else if (s === 1) pipe(l * 0.46 * pick2([1, -1]), h + 0.6, pick2([METAL, RUST]));
          else if (s === 2) (lampw(x, 3.4), lampw(-x, 3.4));
          else if (s === 3) sign(x * 0.5, min9(h - 1.5, 3.5), 0.1, rnd2(1.8, 3.2), 1.1, th.cloth);
          else if (s === 4 && h > 4) banner(x, h - 0.6, min9(4.4, h * 0.55), th.cloth);
          else if (s === 5) for (let u of [-1, 1]) buttress(u * l * 0.44, h * 0.8, th.c2, th.trim);
          else
            s === 6
              ? crates(x, 0, 0.7, 3)
              : s === 7
                ? barrels(x, 0, 0.6, 3)
                : s === 8
                  ? ladder(x, 0, h + 0.6, 0)
                  : s === 9 && h > 6.5
                    ? balcony(x, 5, 2.8, th.c2, th.trim)
                    : s === 10
                      ? planter(x, 0, 0.6, 2)
                      : part(() => {
                          (box(1.3, 0.9, 0.7, METAL, x, 2.6, 0.3, 0, 40), box(0.5, 0.5, 0.1, DARK, x - 0.2, 2.8, 0.66, 0, 40));
                        }, 1);
        });
      for (let i = 0; i < 3; i++) chance(0.75) && SIDE(w, d, ri(0, 3), (l) => drift(rnd2(0.35, 0.8) * l, rnd2(-0.2, 0.2) * l));
    },
    ring = (k, R, h, o, y = 0, a0 = 0) => {
      let w = 2 * R * Math.tan(PI7 / k),
        dr = o.door == null ? -1 : o.door;
      around(
        k,
        R,
        (x, z, ry, i) =>
          at(x, y, z, ry, () => {
            (facade(w + 0.02, h, { ...o, pw: w, door: i === dr ? 0 : -1 }),
              o.band !== 0 && box(w + 0.25, 0.3, 0.4, o.t, 0, h - 0.3, 0.05, 0, 32));
          }),
        a0,
      );
    },
    crown = (R, y, th, x = 0, z = 0, s = ri(0, 4), k = 8) => {
      let c = th.roof;
      if (s === 0)
        (lathe(
          [
            [R * 0.9, 0],
            [R * 1.12, R * 0.45],
            [R * 0.95, R * 1],
            [R * 0.4, R * 1.55],
            [0.08, R * 2.3],
          ],
          k,
          c,
          x,
          y,
          z,
          { cap: !1 },
        ),
          fine(() => rod(x, y + R * 2.2, z, x, y + R * 3, z, 0.08, YELLOW, 4)));
      else if (s === 1) {
        for (let i = 0; i < 3; i++)
          prism(k, R * (0.72 - i * 0.22), R * (1.12 - i * 0.26), R * 0.62, i % 2 ? th.trim : c, x, y + i * R * 0.6, z, 0);
        fine(() => rod(x, y + R * 1.8, z, x, y + R * 2.8, z, 0.09, DARK, 4));
      } else
        s === 2
          ? (cyl(R * 0.75, R * 0.8, 0.4, th.trim, x, y, z, k),
            around(5, R * 0.62, (u, v) => box(0.3, R * 1.1, 0.3, th.c2, x + u, y + 0.4, z + v)),
            part(() => cyl(R * 0.34, R * 0.34, R * 0.7, LIT, x, y + 0.5, z, 6), 0),
            lathe(
              [
                [R * 0.95, 0],
                [R * 0.6, R * 0.4],
                [0.1, R * 0.75],
              ],
              k,
              c,
              x,
              y + 0.4 + R * 1.1,
              z,
              { cap: !1 },
            ))
          : s === 3
            ? (lathe(arc(R * 1.02, 0.95, 4), k, c, x, y, z, { cap: !1 }), cyl(0.18, 0.3, R * 0.5, th.trim, x, y + R * 0.92, z, 6))
            : lathe(
                [
                  [R * 1.15, 0],
                  [R * 0.1, R * 2.1],
                ],
                k,
                c,
                x,
                y,
                z,
                { flat: 1 },
              );
    },
    truck = (x, y, z, ry, c = pick2(K.PAINTS), load = ri(0, 3)) =>
      at(x, y, z, ry, () => {
        for (let s of [-1, 1])
          for (let i = 0; i < 3; i++)
            part(
              () =>
                tilt(-2 + i * 2, 0.75, s * 1.12, PI7 / 2, 0, 0, () => {
                  (cyl(0.75, 0.75, 0.55, DARK, 0, -0.27, 0, 8, { under: 1 }), cyl(0.3, 0.3, 0.62, METAL, 0, -0.31, 0, 5, { under: 1 }));
                }),
              i === 1 ? 1 : 0,
            );
        if (
          (box(6.2, 0.5, 1.9, STEEL, 0, 0.85, 0),
          solid(() => {
            (box(1.9, 1.5, 2.3, c, 1.95, 1.35, 0, 0, 32, { tx: 0.72, ox: -0.2, tz: 0.86 }),
              box(0.12, 0.7, 1.8, COOL, 2.72, 1.75, 0, 0, 32));
          }),
          box(0.35, 0.45, 2.1, DARK, 3.1, 0.85, 0),
          fine(() => {
            for (let s of [-1, 1])
              (box(0.12, 0.3, 0.4, LIT, 3.3, 1, s * 0.75),
                box(1.2, 0.55, 0.1, INK, 1.75, 2, s * 1.07, 0, 0),
                box(0.5, 0.14, 0.7, DARK, -2, 1.65, s * 1.15));
            (box(1.1, 0.25, 1.3, STEEL, 1.6, 2.85, 0), rod(0.9, 2.8, -0.8, 0.9, 4.4, -0.8, 0.05, DARK, 3));
          }),
          load === 0)
        )
          (box(3.4, 1.6, 2.2, pick2(K.PAINTS), -1.2, 1.4, 0),
            fine(() => {
              for (let i = 0; i < 4; i++) box(0.13, 1.66, 2.34, DARK, -2.6 + i * 0.95, 1.4, 0);
            }));
        else if (load === 1)
          tilt(-1.2, 2.15, 0, 0, 0, PI7 / 2, () =>
            part(() => {
              cyl(0.95, 0.95, 3.2, OFF, 0, -1.6, 0, 9, { under: 1 });
              for (let u of [-1, 0, 1]) cyl(1.02, 1.02, 0.16, ORANGE, 0, u * 1.1, 0, 9);
            }, 0),
          );
        else if (load === 2) (box(3.4, 0.2, 2.3, STEEL, -1.2, 1.35, 0), crates(-1.9, 1.5, 0, 4), crates(-0.4, 1.5, 0, 3));
        else {
          box(3.3, 0.3, 2.2, STEEL, -1.2, 1.35, 0);
          for (let s of [-1, 1]) box(3.3, 0.8, 0.14, c, -1.2, 1.6, s * 1.05);
          part(() => {
            for (let i = 0; i < 5; i++) lump(1.1, 0.9, 1.1, pick2(OLD), -2.4 + i * 0.6, 1.6, rnd2(-0.4, 0.4));
          }, 0);
        }
      }),
    pot = (x, z, y = 0, s = 1) =>
      part(() => {
        (prism(6, 0.55 * s, 0.4 * s, 0.6 * s, TRIM, x, y, z),
          lump(1.1 * s, 1.2 * s, 1.1 * s, LEAF, x, y + 0.5 * s, z),
          lump(0.7 * s, 0.8 * s, 0.7 * s, GREEN, x + 0.3, y + 1.2 * s, z));
      }, 1),
    rack = (x, z, sx, sz, lv, lh, c, fl = 1) => {
      for (let k = 0; k < lv; k++) {
        let y = k * lh;
        for (let [a, b] of [
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ])
          rod(x + (a * sx) / 2, y, z + (b * sz) / 2, x + (a * sx) / 2, y + lh, z + (b * sz) / 2, 0.17, c, 4);
        (fl && box(sx + 0.5, 0.18, sz + 0.5, STEEL, x, y + lh - 0.1, z),
          fine(() => {
            (rod(x - sx / 2, y, z + sz / 2, x + sx / 2, y + lh, z + sz / 2, 0.08, c, 3),
              rod(x - sx / 2, y + lh, z - sz / 2, x - sx / 2, y, z + sz / 2, 0.08, c, 3),
              rod(x + sx / 2, y, z - sz / 2, x + sx / 2, y + lh, z + sz / 2, 0.08, c, 3));
            for (let s of [-1, 1])
              (box(sx + 0.5, 0.08, 0.08, YELLOW, x, y + lh + 1, z + s * (sz / 2 + 0.2), 0, 32),
                box(0.08, 0.08, sz + 0.5, YELLOW, x + s * (sx / 2 + 0.2), y + lh + 1, z, 0, 32));
          }));
      }
    },
    column = (x, z, R, h, c) => {
      let m = max9(2, round3(h / 3.4)),
        y = 0.3;
      for (let i = 0; i < m; i++)
        (cyl(R * (1 - 0.04 * i), R * (1 - 0.04 * (i - 1)), h / m, i % 3 === 1 ? pick2([c, METAL]) : c, x, y, z, 9, { cap: !1 }),
          (y += h / m),
          i < m - 1 && solid(() => cyl(R + 0.6, R + 0.6, 0.16, STEEL, x, y - 0.1, z, 8, { under: 1 })),
          fine(() => {
            (cyl(R + 0.62, R + 0.62, 0.1, YELLOW, x, y + 0.9, z, 8, { cap: !1, back: 1 }),
              around(4, R + 0.6, (u, v) => box(0.07, 1, 0.07, DARK, x + u, y, z + v, 0, 48), 0.4));
          }));
      (lathe(arc(R * 0.92, 0.7, 2), 9, c, x, y, z, { cap: !1 }),
        ladder(x, z + R, h * 0.9, 0),
        fine(() => rod(x, y + R * 0.5, z, x, y + R * 0.5 + 1.4, z, 0.14, METAL, 4)));
    },
    run2 = (pts, w, c) => {
      for (let i = 1; i < pts.length; i++)
        part(() => {
          rod(...pts[i - 1], ...pts[i], w, c, 6);
          let p = pts[i];
          i < pts.length - 1 && box(w * 2.3, w * 2.3, w * 2.3, c, p[0], p[1] - w * 1.15, p[2]);
        });
    },
    stump = (l, h, t, c) => {
      let k = max9(2, round3(l / 1.7));
      for (let i = 0; i < k; i++) {
        let h0 = h * rnd2(0.35, 1);
        box(l / k + 0.02, h0, t, c, -l / 2 + (l / k) * (i + 0.5), 0, 0, 0, 32, { tx: rnd2(0.6, 1), oz: rnd2(-0.08, 0.08) });
      }
    },
    M = {
      dome() {
        let th = theme(),
          R = rnd2(4.8, 5.4),
          k = pick2([12, 14, 16]),
          h = rnd2(1.8, 3),
          sy = rnd2(0.7, 1),
          c = pick2([WHITE, WHITE, OFF, hex(15258552)]),
          tr = pick2([OFF, TRIM, ORANGE, TEAL, th.trim]),
          y = h + 0.4;
        (lathe(
          [
            [R + 0.7, 0],
            [R + 0.55, 0.5],
          ],
          k,
          OFF,
          0,
          -0.05,
          0,
        ),
          ring(k, R, h, { c: th.c, t: th.trim, c2: th.c2, win: pick2(['sq', 'slot', 'band']), lit: 0.6, y: 0.8, dens: 0.8 }, 0.4),
          lathe(
            [
              [R + 0.35, 0],
              [R + 0.35, 0.3],
              [R - 0.1, 0.4],
            ],
            k,
            th.trim,
            0,
            y - 0.1,
            0,
            { cap: !1 },
          ),
          shell(R - 0.1, y + 0.15, c, { k, g: 2, m: 5, sy, patch: 0.13, glass: 0.12, c2: tr, trim: tr, rw: rnd2(0.1, 0.17) }));
        let ty = y + 0.15 + R * sy;
        chance(0.5)
          ? (cyl(1.2, 1.6, 0.7, METAL, 0, ty - 0.35, 0, 9), solid(() => cyl(0.85, 0.95, 0.3, chance(0.5) ? LIT : PALE, 0, ty + 0.35, 0, 8)))
          : (cyl(1.7, 1.9, 0.4, tr, 0, ty - 0.4, 0, 9),
            around(6, 1.1, (x, z) => box(0.25, 1, 0.25, DARK, x, ty, z)),
            lathe(
              [
                [1.7, 0],
                [1.1, 0.5],
                [0.1, 0.7],
              ],
              9,
              OFF,
              0,
              ty + 0.95,
              0,
              { cap: !1 },
            ));
        let a = pick2([0, PI7 / 2, -PI7 / 2, PI7]) + rnd2(-0.2, 0.2);
        at(0, 0, 0, a, () => {
          (barrel(1.5, 2.2, 1.3, OFF, { k: 6, seg: 1.3, trim: tr }, R + 0.5, 0),
            solid(() => {
              for (let s of [-1, 1]) box(2.2, 1.4, 0.4, th.c, R + 0.5, 0, s * 1.3);
            }),
            at(R + 0.5 + 2.2 / 2 - 0.1, 0, 0, PI7 / 2, () => door(0, th.trim, { w: 1.5, h: 2.2 })));
        });
        for (let i = 0, n = ri(1, 3); i < n; i++) {
          let b = a + 1.1 + i * 1.5 + rnd2(0, 0.4),
            x = cos8(b) * (R - 0.1),
            z = -sin8(b) * (R - 0.1),
            q = rnd2(1.2, 1.7);
          (cyl(q, q + 0.15, 1.7, th.c2, x, 0, z, 8, { cap: !1 }),
            lathe(arc(q, rnd2(0.6, 1), 3), 8, pick2([c, tr, PALE]), x, 1.7, z, { cap: !1 }),
            solid(() => at(x, 0, z, b + PI7 / 2, () => flatq(0.7, 0.6, LIT, 0, 0.7, q + 0.13))));
        }
        (at(0, 0, 0, a + rnd2(2.2, 3.6), () => {
          (tank(R - 0.2, 0, 0.4, 0.8, 1.8), vent(R - 0.4, 0, -1.2, 3));
        }),
          aerial(rnd2(-2, 2), y + R * sy * 0.7, -2.5, 3),
          chance(0.6) && dish(-2.2, y + R * sy * 0.72, 1.8, 1, r2() * 6),
          around(3, R + 0.6, (x, z, ry) => drift(rnd2(2.5, 4.5), x, z, ry), r2() * 6));
      },
      hall() {
        let th = theme(),
          w = 11.4,
          s = sort(4),
          h = rnd2(4.6, 6),
          A = { c: th.c, c2: th.c2, t: th.trim, win: 'arch', lit: 0.55, y: 1.1 };
        plate(
          [
            [-6.6, -5.6],
            [-5.6, -6.6],
            [5.6, -6.6],
            [6.6, -5.6],
            [6.6, 5.6],
            [5.6, 6.6],
            [-5.6, 6.6],
            [-6.6, 5.6],
          ],
          0.6,
          OFF,
          0,
          -0.05,
          0,
        );
        let core = w - 2.2;
        walls(core, h, core, { ...A, band: 0, dens: 0.7 }, 0, 0.5, 0);
        for (let k = 0; k < 4; k++)
          SIDE(w, w, k, () => {
            let pw = w / 5,
              dr = k === 0 || k === 3 || chance(0.3);
            for (let i = 0; i < 5; i++) {
              let x = -w / 2 + pw * (i + 0.5),
                mid = dr && i === 2;
              (archw(pw, h, 0.8, mid ? 1.8 : 1.35, mid ? h * 0.56 : h * 0.48, chance(0.12) ? th.c2 : th.c, x, 0.5, -0.4),
                i && buttress(x - pw / 2, h * 0.72, th.c2, th.trim, 0.5));
            }
            if ((dr && stairs(3, 3, OFF, 0, -0.4, 0.3, 0, 0.36, 0.45), chance(0.6)))
              for (let s2 of [-1, 1]) banner(s2 * pw * 1, h - 0.2, h * 0.5, th.cloth, 0.9);
          });
        for (let k = 0; k < 4; k++)
          SIDE(w, w, k, (l) => {
            for (let u of [-1, 0, 1]) box(w / 3 + 0.12, 0.4, 0.9, th.trim, (u * w) / 3, h + 0.4, -0.3);
          });
        (deck(w - 1, w - 1, h + 0.6, th.roof), edge(w, w, h + 0.7, th.c, th.trim, pick2(['low', 'cren', 'plain'])));
        let y = h + 0.8;
        if (s === 0 || s === 1) {
          let k = s ? 8 : 12,
            R = s ? 3.9 : 4.2;
          (ring(k, R, 2.1, { c: th.c2, t: th.trim, win: 'slot', lit: 0.8, y: 0.35, dens: 1 }, y, PI7 / k),
            lathe(
              [
                [R + 0.5, 0],
                [R + 0.5, 0.3],
                [R * 0.98, 0.4],
              ],
              k,
              th.trim,
              0,
              y + 2,
              0,
              { cap: !1 },
            ),
            shell(R, y + 2.35, th.roof2, { k, g: s ? 1 : 2, sy: rnd2(0.75, 1.15), trim: th.trim, rw: 0.16, patch: 0.08 }),
            crown(1, y + 2.2 + R * 0.95, th, 0, 0, pick2([0, 2, 3])));
          for (let [a, b] of [
            [1, 1],
            [1, -1],
            [-1, 1],
            [-1, -1],
          ])
            (box(1.9, 1.5, 1.9, th.c, a * 4.6, y, b * 4.6), crown(0.95, y + 1.5, th, a * 4.6, b * 4.6, s ? 0 : 3, 6));
        } else if (s === 2) {
          let e = y;
          for (let i = 0; i < 4; i++) {
            let q = 8.6 - i * 2;
            (walls(q, 1.7, q, { ...A, win: i < 3 ? 'sq' : 0, pw: 2.8, y: 0.25, dens: 0.7 }, 0, e, 0),
              deck(q + 0.1, q + 0.1, e + 1.75, i % 2 ? th.roof2 : th.roof),
              (e += 1.8));
          }
          crown(1, e, th);
        } else
          (walls(w - 1.5, 2.4, 6, { ...A, win: 'slot', y: 0.2, dens: 1 }, 0, y, 0),
            barrel(6 / 2, w - 1.5, y + 2.4, th.roof2, { k: 8, seg: 2.4, trim: th.trim, patch: 0.1, end: th.c2 }, 0, 0),
            walls(6 - 0.6, 2.4, w - 1.5, { ...A, win: 'slot', y: 0.2, skip: [1, 3] }, 0, y, 0),
            barrel(6 / 2 - 0.3, w - 1.4, y + 2.4, th.roof2, { k: 8, seg: 2.4, trim: th.trim, end: th.c2 }, 0, 0, PI7 / 2),
            crown(1.4, y + 5, th, 0, 0, pick2([0, 2])));
        for (let i = 0; i < 3; i++) SIDE(w, w, ri(0, 3), (l) => drift(rnd2(3, 6), rnd2(-3, 3), 0.2));
        SIDE(w + 1, w + 1, ri(0, 3), () => {
          (pot(-3.6, 0.2), pot(3.8, 0.3));
        });
      },
      spire() {
        let th = theme(),
          k = [8, 4, 6, 8, 4][sort(5)],
          n = ri(3, 4),
          tw = chance(0.4) ? PI7 / k : 0,
          y = 0,
          R = 4.3;
        plate(
          Array.from({ length: 8 }, (_, i) => [cos8((i * PI7) / 4 + PI7 / 8) * 5.9, sin8((i * PI7) / 4 + PI7 / 8) * 5.9]),
          0.7,
          OFF,
          0,
          -0.1,
          0,
        );
        let h0 = rnd2(3.8, 5);
        (ring(k, k === 4 ? 3.9 : R, h0, { c: th.c, c2: th.c2, t: th.trim, win: th.win, door: (k / 2) | 0, lit: 0.6 }, 0.5, 0),
          (y = 0.5 + h0));
        let tn = pick2([3, 4, 4]),
          rot = PI7 / 4;
        around(
          tn,
          k === 4 ? 5.1 : 4.5,
          (x, z, ry, i) => {
            let h = h0 + rnd2(-1.4, 2.6),
              q2 = rnd2(0.85, 1.2);
            (prism(6, q2 * 0.9, q2, h, th.c2, x, 0.2, z),
              solid(() => at(x, h * 0.6, z, ry, () => flatq(0.45, 1.1, chance(0.6) ? LIT : INK, 0, 0, q2 + 0.02))),
              cyl(q2 * 1.15, q2 * 1.15, 0.3, th.trim, x, h + 0.1, z, 6),
              crown(q2, h + 0.4, th, x, z, i % 2 ? 4 : 0, 6));
          },
          rot,
        );
        for (let i = 0; i < n; i++) {
          let R0 = (k === 4 ? 3.9 : R) * (1 - i * 0.23),
            a0 = (i + 1) * tw,
            R1 = R0 - 0.85,
            h = rnd2(2.8, 4.2);
          (solid(() => prism(k, R0 / cos8(PI7 / k) + 0.35, R0 / cos8(PI7 / k) + 0.45, 0.4, th.trim, 0, y, 0, PI7 / k + i * tw)),
            fine(() => around(k, R0 + 0.05, (x, z) => box(0.5, 0.5, 0.5, th.c2, x, y + 0.4, z), PI7 / k + i * tw)),
            (y += 0.4),
            ring(
              k,
              R1,
              h,
              { c: i % 2 ? th.c2 : th.c, c2: th.c, t: th.trim, win: pick2(['arch', 'slot', 'sq']), lit: 0.6, dens: 0.8, y: 0.7 },
              y,
              a0,
            ),
            chance(0.6) &&
              around(k, R1 + 0.1, (x, z, ry) => at(x, y, z, ry, () => buttress(0, h * 0.5, th.trim, th.c2, 0.45)), a0 + PI7 / k),
            (y += h),
            (R = R));
        }
        let q = max9(1, (k === 4 ? 3.9 : 4.3) * (1 - n * 0.23));
        (cyl(q * 1.2, q * 1.2, 0.35, th.trim, 0, y, 0, k),
          crown(q, y + 0.35, th, 0, 0, sort(5, 2)),
          chance(0.6) && at(0, 0.6, 0, r2() * 6, () => banner(0, h0 + 3, 4.5, th.cloth, 1.3)),
          at(0, 0.5 + h0, 0, r2() * 6, () => aerial(2.6, 0, 0, 4)));
        for (let i = 0; i < 3; i++) {
          let a = r2() * 6;
          drift(3.5, cos8(a) * 4.9, sin8(a) * 4.9, PI7 / 2 - a);
        }
        stairs(3, 2.6, OFF, -4.9, 0, 0, -PI7 / 2, 0.3, 0.5);
      },
      saucer() {
        let th = theme(),
          k = pick2([8, 10, 12]),
          R = rnd2(4.3, 5),
          c = pick2([WHITE, OFF, hex(14469035)]),
          a = pick2([ORANGE, TEAL, RUST, YELLOW, th.cloth]),
          two = sort(2) === 1;
        lathe(
          [
            [R * 0.45, 0],
            [R * 0.92, 0.9],
          ],
          k,
          METAL,
          0,
          1.3,
          0,
          { flat: 1, cap: !1, under: 1 },
        );
        let pl = (y2, R2, h) => {
          (around(k, 1, (x, z, ry, i) => {
            let o = { a0: (i / k) * TAU3, len: TAU3 / k, flat: 1, cap: !1 };
            (solid(() => {
              lathe(
                [
                  [R2 * 0.92, 0],
                  [R2 * 1.02, h * 0.35],
                  [R2 * 1.02, h * 0.62],
                ],
                1,
                i % 4 === 0 ? a : c,
                0,
                y2,
                0,
                o,
              );
            }),
              solid(() =>
                lathe(
                  [
                    [R2 * 1.02, 0],
                    [R2 * 0.56, h * 0.55],
                  ],
                  1,
                  chance(0.14) ? PALE : chance(0.1) ? METAL : c,
                  0,
                  y2 + h * 0.62,
                  0,
                  o,
                ),
              ));
          }),
            fine(() =>
              around(
                k,
                R2 * 1,
                (x, z, ry, i) => {
                  at(x, y2 + h * 0.36, z, ry, () => box(R2 * 0.34, h * 0.22, 0.16, i % 3 ? LIT : INK, 0, 0, -0.04, 0, 40));
                },
                PI7 / k,
              ),
            ),
            fine(() =>
              around(
                k,
                R2 * 0.8,
                (x, z, ry) =>
                  at(x, y2 + h * 0.9, z, ry, () =>
                    tilt(0, 0, 0, Math.atan((h * 0.55) / (R2 * 0.46)), 0, 0, () => box(0.2, 0.16, R2 * 0.5, a, 0, 0, 0)),
                  ),
                0,
              ),
            ));
        };
        pl(2.2, R, 2.6);
        let y = 5.2;
        (cyl(R * 0.5, R * 0.56, 0.3, DARK, 0, 4.7, 0, k),
          two
            ? (solid(() => cyl(R * 0.4, R * 0.44, 0.9, LIT, 0, 5, 0, k)),
              pl(5.7, R * 0.68, 1.9),
              (y = 8),
              cyl(R * 0.36, R * 0.4, 0.4, METAL, 0, 7.6, 0, k))
            : (solid(() => cyl(R * 0.46, R * 0.5, 0.7, LIT, 0, 4.9, 0, k)),
              lathe(arc(R * 0.5, 0.5, 3), k, c, 0, 5.6, 0, { cap: !1 }),
              (y = 5.6 + R * 0.25)),
          cyl(0.5, 0.8, 0.6, DARK, 0, y - 0.1, 0, 7));
        let L = pick2([3, 4, 5]);
        (around(
          L,
          R * 0.8,
          (x, z, ry) =>
            part(() => {
              (rod(x * 0.8, 2.3, z * 0.8, x * 1.2, 0.1, z * 1.2, 0.24, STEEL, 5),
                rod(x * 0.55, 1.6, z * 0.55, x * 1.1, 0.6, z * 1.1, 0.12, METAL, 4),
                cyl(0.55, 0.75, 0.3, DARK, x * 1.2, -0.05, z * 1.2, 7));
            }, 0),
          0.5,
        ),
          at(0, 0, 0, pick2([PI7 / 2, PI7, 0]), () => {
            (solid(() => tilt(R * 0.9, 2.1, 0, 0, 0, -0.62, () => box(3.4, 0.16, 1.8, METAL, 1.5, 0, 0, 0, 0))),
              fine(() => {
                for (let s of [-1, 1]) rod(R * 0.9, 3.1, s * 0.9, R * 0.9 + 2.7, 1.1, s * 0.9, 0.06, YELLOW, 3);
              }));
          }),
          dish(-R * 0.45, 4.4, R * 0.4, 1.1, r2() * 6),
          aerial(R * 0.4, 4.4, -R * 0.35, 3.4),
          crates(-R * 0.5, 0, R * 0.7, 4),
          barrels(R * 0.2, 0, -R * 0.8, 3));
      },
      hangar() {
        let th = theme(),
          s = sort(3),
          L = 24.6,
          W = 11.4,
          b = pick2([OFF, WHITE, th.c, th.c2]),
          rf = pick2([WHITE, OFF, ...K.ROOFS]),
          acc = pick2([YELLOW, ORANGE, TEAL, RUST]);
        box(L + 1.4, 0.35, W + 2, OFF, 0, -0.15, 0);
        let wl = (l, w, h, x = 0, z = 0, sk = [1, 3]) =>
            walls(l, h, w, { c: b, c2: th.c2, t: th.trim, win: pick2(['band', 'sq', 'slot']), pw: 4, lit: 0.4, skip: sk }, x, 0.2, z),
          top;
        if (s === 0) {
          let sy = rnd2(0.72, 0.95);
          (wl(L, W, 1.7),
            barrel(
              W / 2,
              L,
              1.9,
              rf,
              { k: 10, seg: 3.1, sy, trim: acc === RUST ? TRIM : th.trim, patch: 0.12, glass: 0.25, c2: RUST, end: th.c },
              0,
              0,
            ),
            (top = 1.9 + (W / 2) * sy));
          for (let i = 0; i < 6; i++) {
            let x = -9.5 + i * 3.8;
            chance(0.8) && gear(x, top - 0.2, rnd2(-0.4, 0.4));
          }
          (box(L * 0.8, 0.16, 0.9, STEEL, 0, top - 0.35, 2),
            fine(() => {
              for (let q of [1.6, 2.4]) box(L * 0.8, 0.07, 0.07, YELLOW, 0, top + 0.55, q);
            }));
        } else if (s === 1) {
          let x = -L / 2,
            cut = [rnd2(7, 9), rnd2(7, 9)];
          cut.push(L - cut[0] - cut[1]);
          let hs2 = [];
          (cut.forEach((l, i) => {
            let w = [W, W * 0.82, W * 0.92][i],
              h = [2.6, 1.6, 3.4][(i + ri(0, 2)) % 3];
            (hs2.push(h),
              walls(l, h, w, { c: i % 2 ? th.c : b, c2: th.c2, t: th.trim, win: 'band', pw: 4, lit: 0.4, skip: [] }, x + l / 2, 0.2, 0),
              barrel(
                w / 2,
                l,
                h + 0.2,
                i % 2 ? rf : pick2([WHITE, OFF, th.roof]),
                { k: 8, seg: 2.7, sy: 0.7, trim: th.trim, patch: 0.1, glass: 0.2, end: th.c },
                x + l / 2,
                0,
              ),
              (x += l));
          }),
            (top = 6));
          let gx = -L / 2;
          cut.forEach((l, i) => {
            let w = [W, W * 0.82, W * 0.92][i],
              y = hs2[i] + 0.1 + (w / 2) * 0.7;
            for (let u = 1.5; u < l - 1; u += 2.9) chance(0.8) && gear(gx + u, y - 0.15, rnd2(-0.5, 0.5));
            gx += l;
          });
        } else {
          (wl(L, W, 4.6, 0, 0, []), deck(L, W, 4.6 + 0.2, STEEL));
          for (let i = 0; i < 5; i++) {
            let w = L / 5,
              x = -L / 2 + w * (i + 0.5);
            (solid(() => {
              for (let j = 0; j < 1; j++)
                ext(
                  [
                    [-w / 2, 0],
                    [w / 2, 0],
                    [-w / 2 + 0.4, 2.5],
                  ],
                  W - 0.4,
                  rf,
                  x,
                  4.6 + 0.2,
                  0,
                );
            }),
              solid(() => {
                for (let j = 0; j < 4; j++)
                  at(x - w / 2 + 0.15, 4.6 + 0.45, -W / 2 + 1.6 + (j * (W - 3.2)) / 3, -PI7 / 2 - 0.17, () =>
                    box(2.2, 1.7, 0.1, chance(0.3) ? LIT : PALE, 0, 0, 0.1, 0, 40),
                  );
              }),
              fine(() => {
                for (let j = 0; j < 4; j++)
                  tilt(x + 0.1, 4.6 + 1.55, -W / 2 + 2.2 + j * 2.35, 0, 0, -0.545, () => box(w * 0.98, 0.12, 0.16, th.trim, 0, 0, 0));
              }),
              chance(0.8) && gear(x + 0.9, 4.6 + 0.7, rnd2(-3.4, 3.4)),
              chance(0.5) && vent(x - 0.8, 4.6 + 1.6, rnd2(-4, 4), 2));
          }
          top = 4.6 + 2;
        }
        for (let e of [-1, 1])
          at(e * (L / 2 + 0.02), 0.2, 0, (e * PI7) / 2, () => {
            let op = e < 0 || chance(0.5);
            solid(() => {
              (box(7.4, 4.4, 0.3, INK, 0, 0, 0.1, 0, 40), op && flatq(5.4, 3.6, LIT, 0, 0.1, 0.32));
            });
            for (let u of [-1, 1])
              solid(() => {
                (box(2.6, 4.5, 0.35, u > 0 ? acc : METAL, u * (op ? 4 : 1.9), 0, 0.5, 0, 40),
                  box(2.2, 0.2, 0.1, DARK, u * (op ? 4 : 1.9), 2.2, 0.72, 0, 40));
              });
            (box(10, 0.45, 0.7, acc, 0, 4.6, 0.4, 0, 40),
              op &&
                part(() => {
                  (box(1.6, 1.3, 0.8, pick2(K.PAINTS), -1, 0.2, 0.7),
                    box(1.3, 0.5, 0.2, INK, -1, 1, 1.05),
                    box(1.2, 2.2, 0.6, STEEL, 1.2, 0, 0.6));
                }, 1),
              lampw(-3, 5.4),
              lampw(3, 5.4),
              chance(0.6) && sign(0, 5.5, 0.4, 4, 1.3, acc));
          });
        for (let i = 0, n = ri(1, 3); i < n; i++) {
          let e = pick2([-1, 1]),
            x = rnd2(-8, 8),
            l = rnd2(3, 5),
            h = rnd2(2.4, 3.2);
          (walls(l, h, 2, { c: th.c2, c2: th.c, t: th.trim, win: 'sq', skip: [e > 0 ? 2 : 0] }, x, 0, e * (W / 2 + 0.6)),
            tilt(x, h, e * (W / 2 + 0.1), e * 0.22, 0, 0, () => box(l + 0.3, 0.2, 2.6, th.roof2, 0, 0, e * 0.7)));
        }
        (dish(rnd2(-9, -4), top - 1.4, -2.4, 1.3, 4), aerial(rnd2(4, 9), top - 0.6, 1.6, 3.5), dress(L, W, 3, th, 5));
      },
      block() {
        let n = ri(2, 3),
          W = rnd2(16, 17.4),
          cut = [],
          rest = W;
        for (let i = 0; i < n - 1; i++) {
          let c = n === 2 ? rnd2(6.5, 10) : rnd2(4.4, 7);
          (cut.push(c), (rest -= c));
        }
        cut.push(rest);
        let th = theme();
        plate(
          [
            [-W / 2 - 0.7, -5.6],
            [W / 2 + 0.7, -5.6],
            [W / 2 + 0.7, 5.6],
            [-W / 2 - 0.7, 5.6],
          ],
          0.35,
          OFF,
          0,
          -0.05,
          0,
        );
        let st = [],
          p = -1;
        for (let i = 0; i < n; i++) {
          let s = pick2([1, 1, 2, 2, 3, 3, 4]);
          (s === p && (s = s > 2 ? s - ri(1, 2) : s + 1), st.push(s), (p = s));
        }
        max9(...st) < 2 && (st[0] = 3);
        let x = -W / 2;
        (cut.forEach((w, i) => {
          let t = i ? { ...theme(), c: chance(0.5) ? th.c2 : pick2(K.STONES) } : th,
            d = rnd2(8, 10.2),
            z = ((10.2 - d) / 2) * pick2([-1, 1]),
            cx2 = x + w / 2,
            y = 0.3,
            ww = w,
            S = st[i];
          for (let k = 0; k < S; k++) {
            let h = k ? rnd2(3.4, 4) : 4.4;
            if ((k === 2 && chance(0.6)) || (k === S - 1 && S > 1 && chance(0.45))) {
              let nd = d * rnd2(0.6, 0.85),
                nw = ww * rnd2(0.75, 0.95),
                pz = z,
                px = cx2,
                sg = pick2([-1, 1]);
              (deck(ww, d, y, t.roof2, cx2, z),
                edge(ww, d, y + 0.1, t.c, t.trim, pick2(['rail', 'low', 'plain']), cx2, z),
                (z += ((sg * (d - nd)) / 2) * 0.9),
                (cx2 += ((pick2([-1, 1]) * (ww - nw)) / 2) * 0.9),
                (d = nd),
                (ww = nw),
                chance(0.6) &&
                  at(px, y + 0.1, pz - sg * (d * 0.55), 0, () =>
                    pick2([() => pot(0, 0), () => planter(0, 0, 0, 2.4), () => shade(0, 0, 0, 2.4, 2, t.cloth)])(),
                  ));
            }
            let sk = [];
            if (
              (i > 0 && k < st[i - 1] && sk.push(3),
              i < n - 1 && k < st[i + 1] - 0 && sk.push(1),
              walls(
                ww,
                h,
                d,
                {
                  c: k % 2 && chance(0.4) ? t.c2 : t.c,
                  c2: t.c2,
                  t: t.trim,
                  win: k ? t.win : pick2(['sq', 'shut', t.win]),
                  lit: t.lit,
                  cl: t.cloth,
                  skip: sk,
                  doors: k ? [] : [0, 2, i ? 1 : 3],
                },
                cx2,
                y,
                z,
              ),
              k && chance(0.7) && at(cx2, y, z + ((chance(0.5) ? 1 : -1) * d) / 2, 0, () => {}),
              k)
            )
              for (let s of [0, PI7])
                chance(0.55) &&
                  at(cx2, y, z + ((s ? -1 : 1) * d) / 2, s, () => balcony(rnd2(-0.22, 0.22) * ww, 0, rnd2(2.2, 3), t.c2, t.trim));
            y += h;
          }
          let rt = ri(0, 5);
          (rt === 0 && S > 1
            ? gable(ww + 0.4, d + 0.4, y, rnd2(1.8, 2.8), t.roof, t.trim, cx2, z, 0, { glass: 0.2, wall: t.c })
            : rt === 1 && d < 9.4
              ? (edge(ww, d, y + 0.1, t.c, t.trim, 'low', cx2, z),
                deck(ww, d, y, t.roof2, cx2, z),
                barrel(d * 0.36, ww - 1, y + 0.2, t.roof, { k: 7, seg: 2, sy: 0.7, trim: t.trim, glass: 0.3 }, cx2, z))
              : (deck(ww, d, y, t.roof, cx2, z),
                edge(ww, d, y + 0.1, t.c, t.trim, pick2(['plain', 'plain', 'rail', 'cren', 'broken']), cx2, z),
                clutter(ww - 1, d - 1, y + 0.2, ri(3, 6), t, cx2, z),
                rt === 2 &&
                  (cyl(1.8, 1.9, 0.6, t.c2, cx2, y + 0.2, z, 9), lathe(arc(1.8, 0.85, 3), 9, t.roof2, cx2, y + 0.8, z, { cap: !1 }))),
            at(cx2, 0, z, 0, () => dress(ww, d, S * 4, t, 3)),
            (x += w));
        }),
          chance(0.7) && at(rnd2(-5, 2), 0, 5.05, 0, () => flight(0, 4.6, OFF, pick2([1, -1]), 1)),
          awning(rnd2(3, 5), rnd2(-6, 5), 0, th.cloth, 0));
      },
      house() {
        let th = theme(),
          s = sort(7),
          A = { c: th.c, c2: th.c2, t: th.trim, win: th.win, lit: th.lit, cl: th.cloth, doors: [pick2([0, 3]), 2] },
          W = rnd2(6, 7.2),
          D2 = rnd2(5.6, 7),
          h = rnd2(3.7, 4.6);
        if (
          (plate(
            [
              [-W / 2 - 0.6, -D2 / 2 - 0.6],
              [W / 2 + 0.6, -D2 / 2 - 0.6],
              [W / 2 + 0.6, D2 / 2 + 0.6],
              [-W / 2 - 0.6, D2 / 2 + 0.6],
            ],
            0.3,
            OFF,
            0,
            -0.05,
            0,
          ),
          s === 0)
        ) {
          (walls(W, h, D2, A, 0, 0.2, 0), deck(W, D2, h + 0.2, th.roof), edge(W, D2, h + 0.3, th.c, th.trim, 'low'));
          let R = rnd2(2, 2.6);
          (cyl(R, R + 0.1, 0.8, th.c2, 0.3, h + 0.3, -0.2, 10, { cap: !1 }),
            shell(R, h + 1.1, th.roof2, { k: 10, g: 2, sy: rnd2(0.7, 1.1), m: 4, ribs: chance(0.5) ? 1 : 0, trim: th.trim }, 0.3, -0.2),
            crown(0.4, h + 1 + R * 0.8, th, 0.3, -0.2, 3, 6),
            tank(-W / 2 + 0.9, h + 0.2, D2 / 2 - 0.9, 0.6, 0.9));
        } else if (s === 1) {
          let a = W * 0.55;
          (walls(a, h * 1.75, D2, { ...A, pw: 3 }, -W / 2 + a / 2, 0.2, 0),
            deck(a, D2, h * 1.75 + 0.2, th.roof, -W / 2 + a / 2, 0),
            edge(a, D2, h * 1.75 + 0.3, th.c, th.trim, 'plain', -W / 2 + a / 2, 0),
            clutter(a - 0.6, D2 - 1, h * 1.75 + 0.4, 3, th, -W / 2 + a / 2, 0),
            walls(W - a, h * 0.85, D2 * 0.8, { ...A, c: th.c2, skip: [3], doors: [1] }, W / 2 - (W - a) / 2, 0.2, D2 * 0.1),
            deck(W - a, D2 * 0.8, h * 0.85 + 0.2, th.roof2, W / 2 - (W - a) / 2, D2 * 0.1),
            edge(W - a, D2 * 0.8, h * 0.85 + 0.3, th.c2, th.trim, 'rail', W / 2 - (W - a) / 2, D2 * 0.1),
            shade(W / 2 - (W - a) / 2, h * 0.85 + 0.4, D2 * 0.1, W - a - 0.7, 2.4, th.cloth),
            at(-W / 2 + a / 2, 0, -D2 / 2, PI7, () => balcony(0, h + 0.4, 2.4, th.c2, th.trim)));
        } else if (s === 2)
          (walls(W, h * 0.8, D2, A, 0, 0.2, 0),
            gable(W + 0.7, D2 + 0.4, h * 0.8 + 0.2, rnd2(2.2, 3.2), th.roof, th.trim, 0, 0, 0, { glass: 0.15, wall: th.c2, gaps: 0.06 }),
            part(() => {
              (box(0.9, 2.6, 0.9, th.c2, W * 0.25, h * 0.8 + 1.6, -D2 * 0.2),
                box(1.15, 0.25, 1.15, th.trim, W * 0.25, h * 0.8 + 4.2, -D2 * 0.2),
                cyl(0.25, 0.25, 0.5, DARK, W * 0.25, h * 0.8 + 4.4, -D2 * 0.2, 6));
            }, 0),
            vent(-W * 0.2, h * 0.8 + 1.2, D2 * 0.25, 1.5));
        else if (s === 3) {
          let k = pick2([8, 10]),
            R = 3.3;
          (ring(k, R, h, { ...A, door: ri(0, k - 1) }, 0.2),
            lathe(
              [
                [R + 0.4, 0],
                [R + 0.4, 0.3],
              ],
              k,
              th.trim,
              0,
              h,
              0,
            ),
            chance(0.5)
              ? (lathe(
                  [
                    [R + 0.7, 0],
                    [R * 0.62, 1.5],
                  ],
                  k,
                  th.roof,
                  0,
                  h + 0.3,
                  0,
                  { flat: 1 },
                ),
                cyl(R * 0.5, R * 0.55, 0.9, th.c2, 0, h + 1.8, 0, k),
                crown(R * 0.5, h + 2.7, th, 0, 0, 4))
              : (shell(R, h + 0.3, th.roof, { k, g: 1, sy: 0.75, trim: th.trim, patch: 0.12 }), crown(0.6, h + R * 0.72, th, 0, 0, 2, 6)));
          let a = r2() * 6;
          (box(2.6, h * 0.7, 2.4, th.c2, cos8(a) * 3.2, 0.1, -sin8(a) * 3.2, a),
            box(2.9, 0.25, 2.7, th.trim, cos8(a) * 3.2, h * 0.7 + 0.1, -sin8(a) * 3.2, a));
        } else if (s === 4) {
          for (let e of [-1, 1]) {
            let l = W * rnd2(0.85, 1.05),
              q = D2 / 2;
            (walls(l, h * 0.62, q - 0.1, { ...A, c: e > 0 ? th.c : th.c2, skip: [e > 0 ? 2 : 0] }, 0, 0.2, (e * q) / 2),
              barrel(
                q / 2,
                l,
                h * 0.62 + 0.2,
                e > 0 ? th.roof : th.roof2,
                { k: 8, seg: 2.2, sy: 0.95, trim: th.trim, patch: 0.1, glass: 0.12, end: th.c },
                0,
                (e * q) / 2,
              ));
          }
          (tank(W * 0.3, h * 0.62 + 1.2, 0, 0.7, 1.1), vent(-W * 0.2, h * 0.6 + 1.4, D2 * 0.2, 1.6));
        } else if (s === 5) {
          (walls(W, h, D2, { ...A, win: 'band' }, 0, 0.2, 0),
            tilt(0, h + 0.3, 0, 0.14 * pick2([1, -1]), 0, 0.05, () => {
              for (let i = 0; i < 4; i++)
                for (let e of [-1, 1])
                  box(
                    (W + 1.6) / 4 - 0.04,
                    0.3,
                    (D2 + 1.6) / 2 - 0.04,
                    chance(0.12) ? RUST : th.roof,
                    ((W + 1.6) / 4) * (i - 1.5),
                    0.4,
                    (e * (D2 + 1.6)) / 4,
                  );
              (panels(-W * 0.22, 0.7, 0, 0, 2), ac(W * 0.25, 0.7, 0.8));
            }));
          for (let u of [-1, 1]) for (let v of [-1, 1]) box(0.35, h + 1.1, 0.35, th.trim, (u * W) / 2, 0.1, (v * D2) / 2);
        } else {
          let a = W * 0.62,
            b = D2 * 0.6;
          (walls(W, h, b, { ...A, doors: [2] }, 0, 0.2, -D2 / 2 + b / 2),
            deck(W, b, h + 0.2, th.roof, 0, -D2 / 2 + b / 2),
            edge(W, b, h + 0.3, th.c, th.trim, 'plain', 0, -D2 / 2 + b / 2),
            walls(a, h * 0.8, D2 - b, { ...A, c: th.c2, skip: [2], doors: [3] }, W / 2 - a / 2, 0.2, D2 / 2 - (D2 - b) / 2),
            barrel(
              (D2 - b) * 0.62,
              a,
              h * 0.8 + 0.2,
              th.roof2,
              { k: 6, seg: 1.8, sy: 0.8, trim: th.trim, end: th.c2 },
              W / 2 - a / 2,
              D2 / 2 - (D2 - b) / 2,
            ),
            hut(-W / 2 + 1.7, h + 0.3, -D2 / 2 + 1.5, th.c2, th.trim),
            clutter(W - 3.4, b - 0.8, h + 0.4, 2, th, 1.2, -D2 / 2 + b / 2),
            shade(-W / 2 + (W - a) / 2, 0, D2 / 2 - (D2 - b) / 2, W - a - 0.1, D2 - b, th.cloth),
            pot(-W / 2 + 0.6, D2 / 2 - 0.4));
        }
        (dress(W, D2, h, th, 5), chance(0.35) && SIDE(W, D2, pick2([0, 1, 2]), () => flight(-1.5, h - 0.2, OFF, 1, 1)));
      },
      court() {
        let th = theme(),
          w = 20.4,
          d = 12.2,
          q = 3.5,
          A = { c: th.c, c2: th.c2, t: th.trim, win: th.win, lit: th.lit, cl: th.cloth };
        (plate(
          [
            [-w / 2 - 0.5, -d / 2 - 0.5],
            [w / 2 + 0.5, -d / 2 - 0.5],
            [w / 2 + 0.5, d / 2 + 0.5],
            [-w / 2 - 0.5, d / 2 + 0.5],
          ],
          0.3,
          OFF,
          0,
          -0.05,
          0,
        ),
          deck(w - 2 * q, d - q - 1, 0.3, th.roof2, 0, q / 2 - 0.5));
        let rng2 = (l, wd, h, x, z, sk, t) => {
            walls(l, h, wd, { ...A, c: t ? th.c2 : th.c, skip: sk, doors: [0, 2, 3] }, x, 0.2, z);
            let s = ri(0, 3),
              lx = l > wd;
            s === 0
              ? gable(max9(l, wd) + 0.3, min9(l, wd) + 0.4, h + 0.2, 1.6, th.roof, th.trim, x, z, lx ? 0 : PI7 / 2, {
                  gaps: 0.08,
                  wall: th.c,
                })
              : s === 1
                ? barrel(
                    min9(l, wd) / 2,
                    max9(l, wd),
                    h + 0.2,
                    th.roof2,
                    { k: 6, seg: 2.5, sy: 0.7, trim: th.trim, end: th.c },
                    x,
                    z,
                    lx ? 0 : PI7 / 2,
                  )
                : (deck(l, wd, h + 0.2, t ? th.roof2 : th.roof, x, z),
                  edge(l, wd, h + 0.3, th.c, th.trim, pick2(['plain', 'cren', 'broken', 'low']), x, z),
                  clutter(l - 0.8, wd - 0.6, h + 0.4, l > 9 ? 5 : 2, th, x, z));
          },
          fl = pick2([-1, 1]);
        (rng2(w - 2 * q, q, rnd2(3.8, 4.6), 0, -d / 2 + q / 2, [1, 3]),
          rng2(q, d, rnd2(4, 7.4), fl * (w / 2 - q / 2), 0, [], 1),
          rng2(q, d * rnd2(0.6, 0.8), rnd2(3.4, 4.2), -fl * (w / 2 - q / 2), -d * 0.1, []));
        {
          let h = rnd2(7.5, 10),
            x = -fl * (w / 2 - 1.9),
            z = -d / 2 + 1.9;
          (walls(3.4, h, 3.4, { ...A, c: th.c2, win: 'slot', lit: 0.7 }, x, 0.2, z),
            cyl(2.4, 2.4, 0.3, th.trim, x, h + 0.2, z, 8),
            crown(1.7, h + 0.5, th, x, z));
        }
        {
          let l = (w - 2 * q) / 6;
          for (let i = 0; i < 6; i++) {
            let x = -w / 2 + q + l * (i + 0.5);
            if (i === 2 || i === 3) {
              i === 2 && archw(l * 2, 4.6, 0.9, 2.6, 2.4, th.c2, x + l / 2, 0.1, d / 2 - 0.45);
              continue;
            }
            if (chance(0.24)) {
              (at(x, 0, d / 2 - 0.4, 0, () => stump(l, 1.6, 0.7, th.c)), lumps(4, 1.1, [th.c, th.c2], x, d / 2 - 1));
              continue;
            }
            solid(() => {
              (box(l, 3, 0.6, th.c, x, 0.1, d / 2 - 0.4), box(l, 0.25, 0.85, th.trim, x, 3.1, d / 2 - 0.4));
            });
          }
        }
        for (let i = -2; i <= 2; i++) archw(2.5, 3.2, 0.4, 1.4, 1.7, th.c2, i * 2.5, 0.1, -d / 2 + q + 1.2);
        (tilt(0, 3.3, -d / 2 + q, 0.18, 0, 0, () => {
          for (let i = -2; i <= 2; i++) box(2.46, 0.18, 1.6, th.roof, i * 2.5, 0.1, 0.7);
        }),
          chance(0.5)
            ? (prism(8, 1.6, 1.7, 0.7, OFF, 0.5, 0.2, 1.6),
              part(() => prism(8, 1.35, 1.35, 0.1, PALE, 0.5, 0.86, 1.6), 0),
              cyl(0.2, 0.35, 1.3, th.c2, 0.5, 0.8, 1.6, 6))
            : (part(() => {
                rod(0.5, 0.2, 1.6, 0.8, 2.6, 1.4, 0.3, TRIM, 5, 0.18);
                for (let i = 0; i < 6; i++)
                  lump(
                    rnd2(1.4, 2.2),
                    rnd2(1, 1.6),
                    rnd2(1.4, 2.2),
                    i % 2 ? LEAF : GREEN,
                    0.7 + cos8(i) * 1.1,
                    2.2 + rnd2(0, 1.2),
                    1.4 + sin8(i) * 1.1,
                  );
              }, 0),
              prism(8, 1.5, 1.6, 0.5, OFF, 0.5, 0.2, 1.6)),
          pot(-3.6, 3),
          pot(4, 2.6),
          crates(-4.6, 0.3, 0.4, 4),
          dress(w, d, 3.6, th, 6));
      },
      tanks() {
        box(21.6, 0.35, 7.6, OFF, 0, -0.15, 0);
        let ks = [0, 1, 2, 3, 4].sort(() => r2() - 0.5),
          top = [],
          acc = pick2([ORANGE, RUST, YELLOW, TEAL]);
        for (let i = 0; i < 3; i++) {
          let x = (i - 1) * 7,
            c = pick2([WHITE, OFF, hex(14267788), METAL, WHITE]),
            s = ks[i],
            R = rnd2(2.7, 3.2),
            h = 5.4;
          if (s === 0) {
            h = rnd2(4.5, 7);
            for (let k = 0; k < 3; k++)
              solid(() => {
                (cyl(R, R, h / 3, k === 1 && chance(0.4) ? acc : c, x, 0.2 + (k * h) / 3, 0, 12, { cap: !1 }),
                  cyl(R + 0.12, R + 0.12, 0.22, k === 1 ? acc : STEEL, x, 0.2 + ((k + 1) * h) / 3 - 0.2, 0, 12));
              });
            (lathe(arc(R, rnd2(0.25, 0.5), 3), 12, c, x, h + 0.2, 0, { cap: !1 }), ladder(x + 0.8, R - 0.05, h + 0.6, 0.25));
          } else if (s === 1) {
            for (let k = 0; k < 6; k++)
              rod(x + cos8(k) * R * 0.95, 0, sin8(k) * R * 0.95, x + cos8(k) * R * 0.9, 3.6, sin8(k) * R * 0.9, 0.2, STEEL, 4);
            for (let k = 0; k < 4; k++)
              solid(() => {
                (lathe(arc(R, 1, 3, -1.3, 0), 3, c, x, 3.6, 0, { a0: (k * PI7) / 2, len: PI7 / 2, cap: !1 }),
                  lathe(arc(R, 1, 3), 3, k === 1 ? acc : c, x, 3.6, 0, { a0: (k * PI7) / 2, len: PI7 / 2, cap: !1 }));
              });
            (cyl(R + 0.14, R + 0.14, 0.3, acc, x, 3.45, 0, 12), (h = 6.3));
          } else if (s === 2) {
            for (let [y, z] of [
              [1.5, -1.55],
              [1.5, 1.55],
              [4.1, 0],
            ]) {
              for (let k = 0; k < 2; k++)
                tilt(x - 2.9 + k * 2.9, y, z, 0, 0, -PI7 / 2, () =>
                  part(() => {
                    (cyl(1.35, 1.35, 2.9, k ? c : acc === RUST ? OFF : c, 0, 0, 0, 9, { cap: !1 }),
                      cyl(1.42, 1.42, 0.2, acc, 0, k ? 0.3 : 2.4, 0, 9));
                  }, 0),
                );
              for (let e of [-1, 1])
                tilt(x + e * 2.9, y, z, 0, 0, (-e * PI7) / 2, () => lathe(arc(1.35, 0.45, 2), 9, c, 0, 0, 0, { cap: !1 }));
            }
            for (let u of [-2, 2]) box(0.5, 2.8, 5, STEEL, x + u, 0, 0, 0, 32, { tz: 0.5 });
            h = 5.3;
          } else if (s === 3) {
            for (let [a, b] of [
              [1, 1],
              [1, -1],
              [-1, 1],
              [-1, -1],
            ]) {
              let u = x + a * 1.55,
                v = b * 1.55,
                g = rnd2(4.5, 6.5);
              (cyl(1.4, 1.4, g, chance(0.3) ? acc : c, u, 1.1, v, 8, { cap: !1 }),
                lathe(
                  [
                    [1.4, 0],
                    [0.3, 0.9],
                  ],
                  8,
                  METAL,
                  u,
                  1.1 + g,
                  v,
                ),
                lathe(
                  [
                    [0.4, 0],
                    [1.4, 1.1],
                  ],
                  8,
                  STEEL,
                  u,
                  0.1,
                  v,
                  { cap: !1 },
                ));
            }
            h = 6;
          } else {
            (cyl(R + 0.15, R + 0.15, 3, c, x, 0.2, 0, 12, { cap: !1 }),
              lathe(
                [
                  [R + 0.35, 0],
                  [0.7, 2.1],
                  [0.7, 2.6],
                ],
                12,
                acc,
                x,
                3.2,
                0,
              ));
            for (let k = 0; k < 6; k++)
              fine(() =>
                rod(x + cos8(k * 1.05) * R, 3.3, sin8(k * 1.05) * R, x + cos8(k * 1.05) * 0.7, 5.4, sin8(k * 1.05) * 0.7, 0.09, DARK, 3),
              );
            h = 5.4;
          }
          (top.push(h), fine(() => cyl(0.45, 0.45, 0.6, DARK, x, h + 0.9, 0, 6)));
        }
        for (let x of [-3.5, 3.5]) {
          let y = rnd2(5.2, 6.4);
          (box(4.4, 0.16, 1.1, STEEL, x, y, -0.8),
            fine(() => {
              for (let s of [-1, 1]) {
                box(4.4, 0.08, 0.08, YELLOW, x, y + 1, -0.8 + s * 0.5);
                for (let u = -2; u <= 2; u += 1.3) box(0.07, 1, 0.07, DARK, x + u, y, -0.8 + s * 0.5, 0, 48);
              }
            }));
          for (let u of [-1.9, 1.9]) rod(x + u, 0, -0.8, x + u, y, -0.8, 0.13, STEEL, 4);
        }
        (run2(
          [
            [-10, 0.9, -3.3],
            [-3.5, 0.9, -3.3],
            [-3.5, 2, -3.3],
            [10, 2, -3.3],
          ],
          0.26,
          METAL,
        ),
          run2(
            [
              [-9, 0.5, 3.3],
              [2, 0.5, 3.3],
              [2, 1.4, 3.3],
              [9.5, 1.4, 3.3],
            ],
            0.22,
            acc,
          ));
        for (let x of [-7, 0, 7])
          (run2(
            [
              [x, 0.9, -3.3],
              [x, 2.4, -2.6],
            ],
            0.18,
            METAL,
          ),
            fine(() => cyl(0.4, 0.4, 0.1, RED, x + 1, 2.3, -3.3, 7)));
        (part(() => {
          (box(1.7, 1.8, 1.2, YELLOW, 3.5, 0.1, 3), box(1, 0.5, 0.2, LIT, 3.5, 1, 3.6), box(1.8, 0.14, 1.3, DARK, 3.5, 1.9, 3));
        }, 0),
          barrels(-3.6, 0.2, 2.6, 4));
      },
      refinery() {
        let th = theme(),
          fl = pick2([-1, 1]),
          acc = pick2([RUST, ORANGE, YELLOW]);
        box(22, 0.4, 11.4, OFF, -0.4, -0.15, 0);
        let hx = -7.6,
          w = rnd2(6, 7.4),
          h = rnd2(3.8, 7.2);
        (walls(w, h, 5.4, { c: th.c, c2: th.c2, t: th.trim, win: 'band', lit: 0.7, doors: [0, 3] }, hx, 0.2, fl * 2.2),
          deck(w, 5.4, h + 0.2, th.roof, hx, fl * 2.2),
          edge(w, 5.4, h + 0.3, th.c, th.trim, 'rail', hx, fl * 2.2),
          clutter(w - 1, 4.4, h + 0.4, 4, th, hx, fl * 2.2));
        let xs = [-9.4, -6.6, -3.4, -0.6, 2].sort(() => r2() - 0.5).slice(0, 3);
        xs.forEach((x, i) =>
          column(
            x,
            -fl * rnd2(2.6, 3.8),
            rnd2(0.8, 1.35),
            [rnd2(11, 14.5), rnd2(7, 10), rnd2(5, 8)][i],
            pick2([WHITE, OFF, METAL, hex(14267788)]),
          ),
        );
        {
          let lv = ri(2, 3);
          rack(7.6, -fl * 2.2, 4, 4, lv, 3, acc);
          for (let k = 0; k < lv; k++)
            pick2([
              () =>
                part(() => {
                  (cyl(1.1, 1.1, 2, pick2([ORANGE, WHITE, TEAL]), 7.4, k * 3 + 0.1, -fl * 2.2, 9),
                    cyl(1.2, 1.2, 0.2, DARK, 7.4, k * 3 + 1, -fl * 2.2, 9));
                }, 0),
              () => {
                box(2.4, 1.5, 2, METAL, 7.8, k * 3 + 0.1, -fl * 2.2);
              },
              () => crates(7.4, k * 3 + 0.1, -fl * 2.2, 4),
            ])();
          (gear(6.8, lv * 3 + 0.1, -fl * 3), gear(8.5, lv * 3 + 0.1, -fl * 1.3));
        }
        {
          let z = fl * 2.4;
          (solid(() => {
            box(4.6, 3.4, 3.6, EMBER, 1.4, 0.2, z);
            for (let u of [-1.3, 0, 1.3]) flatq(0.8, 1.2, LIT, 1.4 + u, 1, z + 1.86);
          }),
            box(3, 1.8, 2.4, EMBER, 1.4, 3.6, z, 0, 32, { tx: 0.4, tz: 0.45 }),
            cyl(0.55, 0.7, 5.4, STEEL, 1.4, 5.2, z, 8),
            cyl(0.72, 0.72, 0.5, acc, 1.4, 10, z, 8),
            fine(() => {
              for (let u of [-1.9, -0.6, 0.6, 1.9]) box(0.18, 3.5, 3.8, DARK, 1.4 + u, 0.2, z);
            }));
        }
        {
          let z = fl * 3.2,
            x = 7.4;
          for (let u of [-1.5, 1.5])
            solid(() => {
              (box(2.8, 0.9, 3.2, METAL, x + u, 2.2, z), cyl(1.2, 1.2, 0.35, INK, x + u, 3.1, z, 9));
              for (let k = 0; k < 3; k++) box(0.25, 0.1, 2.1, OFF, x + u, 3.45, z, (k * PI7) / 3 + 0.3);
            });
          for (let a of [-2.7, 0, 2.7]) for (let b of [-1.4, 1.4]) rod(x + a, 0, z + b, x + a, 2.2, z + b, 0.14, STEEL, 4);
        }
        {
          let z = -fl * 0.2;
          for (let k = 0; k < 4; k++) rod(10, k * 3.6, z, 10, k * 3.6 + 3.6, z, 0.32 - 0.04 * k, k % 2 ? WHITE : RED, 6);
          (cyl(0.6, 0.35, 0.8, DARK, 10, 14.4, z, 7),
            part(() => {
              lathe(
                [
                  [0.3, 0],
                  [0.6, 0.7],
                  [0, 2.4],
                ],
                6,
                LIT,
                10,
                15,
                z,
                { cap: !1 },
              );
            }, 0));
          for (let [a, b] of [
            [-3, 0],
            [1.2, 2.6],
            [1.2, -2.6],
          ])
            fine(() => rod(10, 11, z, 10 + a, 0, z + b, 0.04, DARK, 3));
        }
        (run2(
          [
            [-9.8, 1.2, 0],
            [-2, 1.2, 0],
            [-2, 3, 0],
            [9, 3, 0],
            [9, 3, -fl * 1],
          ],
          0.26,
          METAL,
        ),
          run2(
            [
              [-5, 0.7, 0.7],
              [4, 0.7, 0.7],
              [4, 3.6, 0.7],
              [8, 3.6, 0.7],
            ],
            0.2,
            acc,
          ),
          run2(
            [
              [xs[0], 4, -fl * 2],
              [xs[0], 4, 0.4],
              [1.4, 4, 0.4],
              [1.4, 4, fl * 1],
            ],
            0.2,
            OFF,
          ),
          run2(
            [
              [-3, 2.2, -0.7],
              [5.6, 2.2, -0.7],
            ],
            0.17,
            TEAL,
          ));
        for (let x of [-4, 1, 5.4]) box(0.26, 3, 2, STEEL, x, 0, 0);
        (cyl(1.4, 1.4, 1.7, OFF, 4.4, 0.2, -fl * 4, 10),
          cyl(1.5, 1.5, 0.2, acc, 4.4, 1.3, -fl * 4, 10),
          dress(w, 5.4, 3, th, 0),
          barrels(-2, 0.2, fl * 4.6, 4));
      },
      green() {
        let s = sort(3),
          L = 23,
          g = pick2([hex(10473401), hex(9225140), hex(11127200)]),
          fr2 = pick2([WHITE, OFF, TEAL]),
          base3 = pick2(K.STONES),
          beds = (x, l, w) => {
            for (let i = -1; i <= 1; i++) {
              box(l, 0.55, w / 4, TRIM, x, 0.1, (i * w) / 3);
              let k = round3(l / 1.25);
              for (let a = 0; a < k; a += 5)
                solid(() => {
                  for (let j = a; j < min9(k, a + 5); j++)
                    lump(
                      1.2,
                      rnd2(0.6, 1.7),
                      w / 4.2,
                      pick2([LEAF, GREEN, GREEN, hex(8824911), ORANGE]),
                      x - l / 2 + ((j + 0.5) * l) / k,
                      0.5,
                      (i * w) / 3,
                      r2() * 0.5,
                    );
                });
            }
          };
        if ((box(L + 0.6, 0.3, 8, OFF, 0, -0.1, 0), s === 0)) {
          beds(0, L - 1.4, 6.2);
          for (let e of [-1, 1]) for (let i = 0; i < 5; i++) box(L / 5 - 0.05, 1, 0.5, base3, -L / 2 + (L / 5) * (i + 0.5), 0, e * 3.6);
          barrel(3.55, L, 0.8, g, {
            k: 8,
            seg: 2.3,
            sy: 0.95,
            trim: fr2,
            open: 0.27,
            rw: 0.12,
            ends: 0,
            thin: 1,
            back: 1,
            cb: PALE,
            ribsm: 1,
          });
          for (let e of [-1, 1])
            (walls(2, 3.4, 4.4, { c: base3, t: TRIM, win: 0, doors: [e > 0 ? 1 : 3] }, e * (L / 2 + 0.1), 0, 0),
              box(2.4, 0.3, 4.8, fr2, e * (L / 2 + 0.1), 3.4, 0));
        } else if (s === 1) {
          beds(0, L - 2, 6.4);
          for (let e of [-1, 1])
            for (let i = 0; i < 8; i++)
              chance(0.15) ||
                solid(() => {
                  (box(L / 8 - 0.06, 0.9, 0.4, base3, -L / 2 + (L / 8) * (i + 0.5), 0, e * 3.6),
                    box(L / 8 - 0.3, 1.5, 0.12, g, -L / 2 + (L / 8) * (i + 0.5), 0.9, e * 3.6),
                    box(0.16, 1.6, 0.24, fr2, -L / 2 + (L / 8) * i, 0.9, e * 3.6));
                });
          gable(L, 7.4, 2.4, 2.2, g, fr2, 0, 0, 0, { gaps: 0.3, wall: g });
          for (let i = 0; i < 4; i++) {
            let e = pick2([-1, 1]);
            at(-8 + i * 4.8 + rnd2(-0.6, 0.6), 3.75, e * 1.35, e > 0 ? 0 : PI7, () =>
              solid(() => {
                tilt(0, 0.15, 0, 0.12, 0, 0, () => box(2, 0.14, 1.6, PALE, 0, 0, 0.8, 0, 0));
                for (let s2 of [-1, 1]) box(0.1, 0.9, 0.1, DARK, s2 * 0.8, -0.5, 1.3, 0, 48);
              }),
            );
          }
          for (let i = 0; i < 3; i++) gear(-7 + i * 6 + rnd2(-1, 1), 4.6, 0);
          for (let i = 0; i <= 8; i++)
            fine(() => {
              for (let e of [-1, 1]) rod(-L / 2 + (L / 8) * i, 2.4, e * 3.6, -L / 2 + (L / 8) * i, 4.6, 0, 0.1, fr2, 4);
            });
          box(2.2, 2.6, 2.6, base3, L / 2 - 0.2, 0, 0);
        } else
          [-7.8, 0, 7.8].forEach((x, i) => {
            let R = [3.7, 3.4, 3.6][(i + ri(0, 2)) % 3];
            (cyl(R + 0.2, R + 0.35, 0.9, base3, x, -0.05, 0, 12),
              part(() => {
                for (let j = 0; j < 9; j++)
                  lump(
                    1.5,
                    rnd2(1, 2.4),
                    1.5,
                    pick2([LEAF, GREEN, hex(8824911)]),
                    x + cos8(j * 2.4) * R * 0.62 * (j / 9 + 0.3),
                    0.8,
                    sin8(j * 2.4) * R * 0.62 * (j / 9 + 0.3),
                  );
              }, 0),
              shell(R, 0.8, g, { k: 12, g: 2, m: 5, sy: rnd2(0.8, 1), trim: fr2, open: i === 1 ? 0.4 : 0.2, back: 1, rw: 0.12 }, x, 0),
              i < 2 && barrel(1.2, 2.2, 0.6, base3, { k: 5, seg: 1.1, trim: fr2 }, x + 3.9, 0));
          });
        for (let x of [-5, 3])
          part(() => {
            (box(1.8, 1.4, 1, METAL, x, 0, 4), cyl(0.4, 0.4, 0.1, INK, x, 1.4, 4, 6), rod(x + 1, 0.7, 4, x + 2.4, 0.7, 3.6, 0.2, METAL, 5));
          }, 0);
        (tank(9.5, 0, 3.7, 0.8, 1.6, TEAL), barrels(-9, 0, 3.7, 3));
      },
      solar() {
        let s = sort(4) > 0,
          cell = (x, z, y, w, d, rx, ry, dead) => {
            tilt(x, y, z, 0, ry, 0, () =>
              tilt(0, 0, 0, rx, 0, 0, () => {
                let a = max9(1, round3(w / 1.5)),
                  half = max9(1, round3(a / 2));
                for (let h = 0; h < 2; h++)
                  solid(() => {
                    let l = w / 2;
                    if (dead && h) {
                      box(l, 0.08, 0.2, METAL, (l / 2) * (h ? 1 : -1), 0, -d * 0.3);
                      return;
                    }
                    box(l - 0.05, 0.14, d, METAL, (l / 2) * (h ? 1 : -1), 0, 0);
                    for (let i = 0; i < half; i++)
                      for (let j = 0; j < 2; j++)
                        box(
                          l / half - 0.14,
                          0.07,
                          d / 2 - 0.12,
                          chance(0.08) ? DUST : (i + j + h) % 2 ? BLUE : NAVY,
                          (h ? 1 : -1) * ((l / half) * (i + 0.5)),
                          0.14,
                          ((j - 0.5) * d) / 2,
                          0,
                          32,
                        );
                  });
              }),
            );
          };
        if (s) {
          let rx = rnd2(0.3, 0.55),
            a = rnd2(-0.12, 0.12),
            x = -11;
          for (; x < 8.5;) {
            let w = rnd2(4.2, 6);
            for (let z of [-2.2, 2.2]) {
              if (chance(0.1)) {
                lumps(4, 1.2, [METAL, NAVY, DARK], x + w / 2, z);
                continue;
              }
              let y = rnd2(1.6, 2.2);
              cell(x + w / 2, z, y, w - 0.3, rnd2(3, 3.6), rx, a, chance(0.12));
              for (let u of [0.22, 0.78]) box(0.2, y, 0.2, STEEL, x + w * u, 0, z, 0, 48);
            }
            x += w + rnd2(0.1, 0.7);
          }
        } else
          for (let i = 0; i < 4; i++) {
            let x = -8.4 + i * 5.6,
              z = (i % 2 ? -1 : 1) * rnd2(0.4, 1.4),
              R = rnd2(2.1, 2.7);
            (cyl(0.25, 0.4, 2.6, STEEL, x, 0, z, 6),
              tilt(x, 3, z, 0, 0.4 + rnd2(-0.2, 0.2), 0, () =>
                tilt(0, 0, 0, 0.7, 0, 0, () => {
                  for (let k = 0; k < 8; k++)
                    solid(() => {
                      (lathe(
                        [
                          [0.3, 0.35],
                          [R, 0.08],
                        ],
                        1,
                        k % 2 ? BLUE : NAVY,
                        0,
                        0,
                        0,
                        { a0: (k * PI7) / 4, len: PI7 / 4 - 0.05, flat: 1, cap: !1, back: 1, cb: METAL },
                      ),
                        rod(0, 0.4, 0, cos8((k * PI7) / 4) * R, 0.14, sin8((k * PI7) / 4) * R, 0.06, OFF, 3));
                    });
                  cyl(0.35, 0.35, 0.4, ORANGE, 0, 0.3, 0, 6);
                }),
              ),
              cyl(0.7, 0.9, 0.3, OFF, x, -0.05, z, 7));
          }
        (run2(
          [
            [-11, 0.2, 0],
            [10.4, 0.2, 0],
          ],
          0.14,
          DARK,
        ),
          part(() => {
            (box(1.3, 1.7, 1, WHITE, 11.2, 0, 0), box(0.6, 0.3, 0.1, LIT, 11.2, 1, 0.55), box(1.5, 0.15, 1.2, DARK, 11.2, 1.7, 0));
          }, 0),
          drift(4, rnd2(-6, 6), 4, 0, 0.5));
      },
      stack() {
        let one2 = (x, y, z, c2, ry, open, w = 5.7) =>
            at(x, y, z, ry, () => {
              let c22 = c2.map((v) => v * 0.7);
              if (open)
                (solid(() => {
                  box(w, 0.2, 2.4, STEEL, 0, 0, 0);
                  for (let s of [-1, 1]) box(w, 2.3, 0.14, c2, 0, 0.2, s * 1.15, 0, 0);
                  box(0.14, 2.3, 2.2, c2, -w / 2 + 0.07, 0.2, 0, 0, 0);
                }),
                  box(w, 0.14, 2.44, c2, 0, 2.42, 0, 0, 0),
                  solid(() => {
                    (box(0.1, 2.3, 1.15, c22, w / 2 + 0.4, 0.1, 1.6, 0.9, 0), box(0.1, 2.3, 1.15, c22, w / 2 + 0.4, 0.1, -1.6, -0.9, 0));
                  }),
                  crates(0.8, 0.2, 0, 4));
              else {
                (solid(() => box(w, 2.5, 2.4, c2, 0, 0, 0)),
                  fine(() => {
                    for (let i2 = -3; i2 <= 3; i2++) box(0.18, 2.2, 2.56, c22, (i2 * w) / 7.4, 0.12, 0, 0, 48);
                    for (let e of [-1, 1])
                      (box(0.1, 2.3, 0.12, OFF, e * (w / 2 + 0.05), 0.1, 0.45), box(0.1, 2.3, 0.12, OFF, e * (w / 2 + 0.05), 0.1, -0.45));
                  }));
                for (let e of [-1, 1]) box(0.22, 2.6, 2.52, c22, e * (w / 2 - 0.05), -0.02, 0);
                chance(0.3) &&
                  at(0, 0.6, 1.24, 0, () =>
                    part(() => {
                      (box(1.3, 1.1, 0.06, WHITE, 0, 0.1, 0, 0, 40), box(0.7, 0.5, 0.06, c22, 0, 0.4, 0.04, 0, 40));
                    }, 1),
                  );
              }
            }),
          P2 = [...K.PAINTS].sort(() => r2() - 0.5),
          i = 0,
          c = () => P2[i++ % 8],
          op = ri(0, 3);
        [
          [-2.9, -1.5],
          [3, -1.4],
          [-2.7, 1.5],
          [3.1, 1.6],
        ].forEach(([x, z], k) => {
          if (k === 3 && chance(0.3)) {
            (crates(3, 0, 1.6, 4), barrels(1.4, 0, 1.6, 4));
            return;
          }
          one2(x + rnd2(-0.3, 0.3), 0, z, c(), rnd2(-0.05, 0.05), k === op);
        });
        for (let [x, z] of [
          [-2.7, -1.4],
          [2.9, -1.3],
          [-2.6, 1.5],
        ])
          chance(0.62) && one2(x + rnd2(-0.6, 0.6), 2.55, z, c(), rnd2(-0.08, 0.08));
        (chance(0.5)
          ? one2(rnd2(-1, 1), 5.1, -1.4, c(), rnd2(-0.2, 0.2))
          : solid(() => {
              ext(
                [
                  [-1.6, 0],
                  [1.6, 0],
                  [1.2, 0.9],
                  [-1.1, 1.1],
                ],
                2.2,
                pick2(K.CLOTHS),
                0,
                2.5,
                1.5,
              );
            }),
          chance(0.4) && one2(5, 0, 0.2, c(), PI7 / 2 + 0.1, !1, 4),
          crates(-6, 0, 0.8, 4));
      },
      shuttle() {
        let s = sort(3),
          c = pick2([WHITE, OFF, hex(14469035)]),
          a = pick2([ORANGE, RUST, TEAL, YELLOW, RED]),
          hull = (x0, pf, k, sy, sz, y, col = c) => {
            for (let i = 1; i < pf.length; i++)
              for (let h of [0, 1])
                tilt(0, y, 0, 0, 0, -PI7 / 2, () =>
                  solid(() => {
                    let p = [pf[i - 1], pf[i]],
                      m = k / 2;
                    for (let j = 0; j < m; j++) {
                      let A = (e) => h * PI7 + PI7 / 2 + (e / m) * PI7,
                        q = (e, u) => X(-(-cos8(A(e))) * p[u][0] * sy, x0 + p[u][1], sin8(A(e)) * p[u][0] * sz),
                        cc = i % 3 === 2 && j === 1 ? a : chance(0.04) ? METAL : col;
                      quad(q(j, 0), q(j, 1), q(j + 1, 1), q(j + 1, 0), cc);
                    }
                  }),
                );
          };
        for (let [x, z] of [
          [4, 0],
          [-3, 2.4],
          [-3, -2.4],
        ])
          part(() => {
            (rod(x, 2, z, x, 0.2, z, 0.24, STEEL, 5),
              cyl(0.65, 0.75, 0.3, DARK, x, -0.05, z, 7),
              rod(x, 1, z, x - 1, 2, z, 0.12, METAL, 4));
          }, 0);
        let eng = (x, y, z, R = 1, l = 3.2) =>
            tilt(x, y, z, 0, 0, PI7 / 2, () => {
              (part(() => {
                (lathe(
                  [
                    [R * 0.75, -l * 0.5],
                    [R, -l * 0.3],
                    [R * 0.95, l * 0.3],
                    [R * 0.7, l * 0.4],
                  ],
                  8,
                  METAL,
                  0,
                  0,
                  0,
                  { cap: !1 },
                ),
                  cyl(R * 1.05, R * 1.05, 0.3, a, 0, -0.2, 0, 8, { cap: !1 }));
              }, 0),
                part(() => {
                  (lathe(
                    [
                      [R * 0.6, 0],
                      [R * 0.95, 0.8],
                    ],
                    8,
                    INK,
                    0,
                    l * 0.4,
                    0,
                    { cap: !1, back: 1, cb: DARK },
                  ),
                    lathe(
                      [
                        [R * 0.55, 0],
                        [0.01, 0.1],
                      ],
                      8,
                      LIT,
                      0,
                      l * 0.4 + 0.15,
                      0,
                      { cap: !1 },
                    ));
                }, 0));
            }),
          fin = (x, y, z, h, l, rx) =>
            tilt(x, y, z, rx, 0, 0, () =>
              solid(() => {
                (ext(
                  [
                    [-l / 2, 0],
                    [l / 2, 0],
                    [-l * 0.12, h],
                    [-l * 0.55, h],
                  ],
                  0.28,
                  a,
                  0,
                  0,
                  0,
                ),
                  ext(
                    [
                      [-l * 0.45, h * 0.72],
                      [l * 0.02, h * 0.72],
                      [-l * 0.1, h * 0.9],
                      [-l * 0.5, h * 0.9],
                    ],
                    0.36,
                    WHITE,
                    0,
                    0,
                    0,
                  ));
              }),
            );
        if (s === 0) {
          hull(
            0,
            [
              [1.7, -5],
              [2, -4],
              [2.1, -1.2],
              [2.1, 1.6],
              [2, 3.4],
              [1.2, 5.2],
              [0.1, 6],
            ],
            8,
            0.95,
            1.1,
            3,
          );
          for (let e of [-1, 1])
            (solid(() =>
              plate(
                [
                  [-4.4, e * 1.8],
                  [1.4, e * 1.8],
                  [-1.6, e * 5],
                  [-3.6, e * 5],
                ],
                0.35,
                OFF,
                0,
                2.7,
                0,
                { under: 1 },
              ),
            ),
              eng(-3.6, 3, e * 3.1),
              fin(-3.4, 3.2, e * 5, 1.8, 2.2, e * 0.1));
          fin(-3.7, 4.8, 0, 2.8, 3.2, 0);
        } else if (s === 1) {
          (solid(() =>
            plate(
              [
                [6, -0.7],
                [6, 0.7],
                [-5, 4.4],
                [-5.6, 0],
                [-5, -4.4],
              ],
              1.1,
              c,
              0,
              1.8,
              0,
              { s: 0.86, under: 1 },
            ),
          ),
            solid(() =>
              plate(
                [
                  [5, -0.5],
                  [5, 0.5],
                  [-4.4, 2.9],
                  [-4.8, 0],
                  [-4.4, -2.9],
                ],
                1.2,
                c,
                0,
                2.9,
                0,
                { s: 0.7 },
              ),
            ),
            solid(() =>
              plate(
                [
                  [1.4, -0.6],
                  [1.4, 0.6],
                  [-3.4, 1.4],
                  [-3.4, -1.4],
                ],
                0.8,
                a,
                0,
                4.1,
                0,
                { s: 0.7 },
              ),
            ));
          for (let e of [-1, 1]) (fin(-3.8, 3, e * 3.4, 2.9, 3, e * 0.35), eng(-4.8, 2.8, e * 1.3, 0.8, 2.2));
        } else {
          hull(
            1,
            [
              [1.9, -3],
              [2.1, -2],
              [2.1, 1],
              [1.6, 3.2],
              [0.2, 4.4],
            ],
            8,
            1,
            1.05,
            3.1,
          );
          for (let e of [-1, 1])
            (tilt(-1, 3.4, e * 3.2, 0, 0, -PI7 / 2, () => {
              for (let k = 0; k < 3; k++) cyl(0.75, 0.8, 2.6, k === 1 ? a : OFF, 0, -4.6 + k * 2.6, 0, 7, { cap: k === 2 });
              lathe(arc(0.75, 1.6, 3), 7, OFF, 0, 3.2, 0, { cap: !1 });
            }),
              eng(-5.6, 3.4, e * 3.2, 0.85, 1.6),
              solid(() => box(3, 0.35, 2.6, c, -0.6, 3.3, e * 2, 0, 0)),
              fin(-5, 4, e * 3.2, 2.1, 2.2, 0));
          box(1.6, 0.3, 6.4, a, -5.4, 5.9, 0, 0, 0);
        }
        (solid(() => {
          (box(1.9, 0.7, 2, INK, 3.6, s === 1 ? 3.7 : 4.3, 0, 0, 32, { tx: 0.55, tz: 0.7, ox: -0.4 }),
            box(0.3, 0.3, 1.5, COOL, 4.35, s === 1 ? 3.9 : 4.5, 0));
        }),
          fine(() => {
            for (let i = 0; i < 4; i++) box(0.6, 0.12, 1.1, DARK, -2.6 + i * 1.3, s === 1 ? 4.2 : 5, ((i % 2) - 0.5) * 0.8);
          }),
          tilt(-5, 1.6, 0, 0, 0, 0.35, () => box(3, 0.16, 1.8, STEEL, -1.2, -0.2, 0, 0, 0)),
          crates(-5.4, 0, 3.4, 4),
          part(() => {
            (box(1.6, 0.9, 1, YELLOW, 1.4, 0, 4), box(0.6, 1.3, 0.8, DARK, 0.6, 0, 4));
          }, 1),
          chance(0.5) &&
            run2(
              [
                [1.4, 0.6, 3.6],
                [1.2, 0.3, 2.2],
                [1, 2.2, 1.8],
              ],
              0.12,
              RED,
            ));
      },
      mast() {
        let k = 3 + sort(2),
          H2 = rnd2(18, 25),
          n = 7,
          w = rnd2(1.5, 2),
          R = (y) => w * (1 - (y / H2) * 0.74),
          a = (i) => (i / k) * TAU3 + PI7 / 4,
          c1 = [RUST, RED, ORANGE][sort(3)],
          c2 = pick2([WHITE, OFF]);
        box(5.2, 0.35, 5.2, OFF, 0, -0.1, 0);
        for (let j = 0; j < n; j++) {
          let y0 = (H2 * j) / n,
            y1 = (H2 * (j + 1)) / n;
          for (let i = 0; i < k; i++) {
            let A = a(i),
              B = a(i + 1);
            (part(() => {
              rod(
                cos8(A) * R(y0) * 1.3,
                y0,
                sin8(A) * R(y0) * 1.3,
                cos8(A) * R(y1) * 1.3,
                y1,
                sin8(A) * R(y1) * 1.3,
                0.15,
                j % 2 ? c1 : c2,
                4,
              );
            }, 0),
              fine(() => {
                (rod(
                  cos8(A) * R(y0) * 1.3,
                  y0,
                  sin8(A) * R(y0) * 1.3,
                  cos8(B) * R(y1) * 1.3,
                  y1,
                  sin8(B) * R(y1) * 1.3,
                  0.08,
                  j % 2 ? c1 : c2,
                  3,
                ),
                  rod(cos8(A) * R(y1) * 1.3, y1, sin8(A) * R(y1) * 1.3, cos8(B) * R(y1) * 1.3, y1, sin8(B) * R(y1) * 1.3, 0.08, STEEL, 3));
              }));
          }
        }
        for (let i = 0; i < ri(3, 5); i++) {
          let y = H2 * rnd2(0.35, 0.92),
            A = r2() * 6;
          dish(cos8(A) * R(y) * 1.5, y - 0.6, sin8(A) * R(y) * 1.5, rnd2(0.8, 1.7), PI7 / 2 - A, rnd2(0.9, 1.4));
        }
        (solid(() => cyl(R(H2 * 0.6) * 2.1, R(H2 * 0.6) * 2.1, 0.2, STEEL, 0, H2 * 0.6, 0, 8, { under: 1 })),
          fine(() => cyl(R(H2 * 0.6) * 2.1, R(H2 * 0.6) * 2.1, 0.1, YELLOW, 0, H2 * 0.6 + 1, 0, 8, { cap: !1, back: 1 })),
          aerial(0, H2, 0, rnd2(3, 5)));
        for (let s of [-0.5, 0.5]) box(0.12, 2.4, 0.3, OFF, s, H2 - 1, 0);
        at(0, 0, 0, (pick2([0, 1, 2, 3]) * PI7) / 2, () => {
          (hut(2.2, 0.1, -1.6, pick2(K.STONES), TRIM, 2.6, 2, 2.4),
            ac(2.2, 2.7, -1.6),
            part(() => {
              (box(1.2, 1.3, 0.8, YELLOW, -2, 0.1, 1.8), box(0.5, 0.3, 0.1, LIT, -2, 0.8, 2.25));
            }, 1));
        });
        for (let i = 0; i < 3; i++) {
          let A = 0.6 + i * 2.1;
          fine(() => {
            (rod(0, H2 * 0.78, 0, cos8(A) * 7, 0, sin8(A) * 7, 0.045, DARK, 3), cyl(0.35, 0.5, 0.5, OFF, cos8(A) * 7, 0, sin8(A) * 7, 5));
          });
        }
      },
      drill() {
        let acc = pick2([RUST, ORANGE, YELLOW]),
          c = pick2([WHITE, OFF, TEAL]),
          H2 = rnd2(13, 17),
          s = sort(3) > 0;
        if (
          (box(9.4, 0.35, 8.4, OFF, 0, -0.1, 0),
          solid(() => {
            (box(5.8, 1.5, 5.8, STEEL, 0, 0.2, 0), box(6.2, 0.25, 6.2, YELLOW, 0, 1.6, 0));
          }),
          fine(() => {
            for (let k of [0, 1, 2, 3])
              at(0, 1.85, 0, (k * PI7) / 2, () => {
                box(6, 0.08, 0.08, DARK, 0, 1, 3);
                for (let u = -2.8; u < 3; u += 1.4) box(0.08, 1, 0.08, DARK, u, 0, 3, 0, 48);
              });
          }),
          s)
        ) {
          let at0 = (y) => 2.5 - (y / H2) * 1.9;
          for (let j = 0; j < 5; j++) {
            let y0 = 1.8 + ((H2 - 1.8) * j) / 5,
              y1 = 1.8 + ((H2 - 1.8) * (j + 1)) / 5,
              p = at0(y0),
              q = at0(y1);
            for (let i = 0; i < 4; i++) {
              let [a, b] = [
                  [1, 1],
                  [1, -1],
                  [-1, -1],
                  [-1, 1],
                ][i],
                [e, f2] = [
                  [1, -1],
                  [-1, -1],
                  [-1, 1],
                  [1, 1],
                ][i];
              (part(() => rod(a * p, y0, b * p, a * q, y1, b * q, 0.18, acc, 4), 0),
                fine(() => {
                  (rod(a * p, y0, b * p, e * q, y1, f2 * q, 0.08, acc, 3), rod(a * q, y1, b * q, e * q, y1, f2 * q, 0.1, acc, 3));
                }));
            }
          }
        } else
          for (let j = 0; j < 4; j++) {
            let h = (H2 - 1.8) / 4,
              w = 2.9 - j * 0.4;
            for (let k of [0, 1, 2, 3])
              at(0, 1.8 + j * h, 0, (k * PI7) / 2, () =>
                solid(() => {
                  (box(w, h - 0.1, 0.25, j % 2 ? c : acc, 0, 0, w / 2),
                    chance(0.4) && flatq(0.8, 0.8, chance(0.5) ? LIT : INK, 0, h * 0.4, w / 2 + 0.2));
                }),
              );
          }
        (solid(() => {
          (box(2, 1, 2, DARK, 0, H2, 0), cyl(0.6, 0.6, 0.7, acc, 0, H2 + 1, 0, 8));
        }),
          rod(0, 1.6, 0, 0, H2, 0, 0.22, METAL, 5),
          part(() => {
            cyl(0.7, 0.7, 1.8, ORANGE, 0, rnd2(4, 8), 0, 8, { under: 1 });
          }, 0),
          aerial(0.6, H2 + 1, 0.6, 2),
          walls(2.8, 2.5, 2.2, { c, c2: RUST, t: DARK, win: 'band', lit: 0.8, doors: [0] }, -3.6, 0.1, -2.9),
          box(3.1, 0.22, 2.5, acc, -3.6, 2.6, -2.9),
          ac(-3.6, 2.8, -2.9),
          part(() => {
            for (let i = 0; i < 4; i++)
              for (let y = 0; y < 2; y++)
                rod(3.4 + i * 0.44, 0.5 + y * 0.42, -3.4, 3.4 + i * 0.44, 0.5 + y * 0.42, 3, 0.18, y ? RUST : METAL, 5, 0.18, !0);
          }, 0));
        for (let z of [-2.4, 2]) box(2, 0.35, 0.3, DARK, 4, 0.1, z);
        (part(() => {
          (cyl(1.4, 1.4, 1.8, TEAL, -3.4, 0.1, 2.7, 9, { cap: !1 }), cyl(1.2, 1.2, 0.1, EMBER, -3.4, 1.5, 2.7, 9));
        }, 0),
          run2(
            [
              [-3.4, 1, 1.4],
              [-3.4, 1, 0],
              [-1.6, 1, 0],
            ],
            0.2,
            METAL,
          ),
          stairs(4, 1.6, STEEL, 0, 0.1, 2.9, 0, 0.42, 0.45),
          lumps(6, 1.2, [EMBER, OLD[0]], 2.6, 3.4));
      },
      crane() {
        let c = [YELLOW, TEAL, ORANGE, OFF, RUST][sort(5)],
          H2 = rnd2(8.6, 10.6),
          tz = rnd2(-1.8, 1.8);
        for (let z of [-3.9, 3.9]) {
          for (let x of [-1.7, 1.7])
            part(() => {
              box(0.5, H2, 0.5, c, x, 0.4, z, 0, 48, { ox: -x * 0.55 });
            }, 0);
          (solid(() => {
            box(4.6, 0.6, 0.9, STEEL, 0, 0.3, z);
            for (let x of [-1.6, 1.6]) box(0.9, 0.7, 0.5, DARK, x, 0, z);
          }),
            fine(() => {
              (rod(-1.3, 2.8, z, 1, H2 * 0.6, z, 0.12, c, 4),
                rod(1.3, 2.8, z, -1, H2 * 0.6, z, 0.12, c, 4),
                box(2.4, 0.25, 0.3, c, 0, H2 * 0.62, z));
            }));
        }
        for (let i = 0; i < 4; i++) box(1.3, 1.1, 3.05, i % 2 ? c : c.map((v) => v * 0.86), 0, H2 + 0.3, -4.6 + i * 3.06);
        (fine(() => {
          for (let i = 0; i < 8; i++) box(1.4, 0.25, 0.3, DARK, 0, H2 + 0.8, -4.9 + i * 1.4);
          for (let s of [-1, 1]) box(0.08, 0.08, 12, DARK, s * 0.6, H2 + 2, 0);
        }),
          solid(() => {
            (box(2.1, 1.1, 2, STEEL, 0, H2 + 1.45, tz), cyl(0.5, 0.5, 0.4, INK, 0, H2 + 2.55, tz, 7));
          }),
          solid(() => {
            (box(1.7, 1.6, 1.5, WHITE, 1.4, H2 - 1.6, -3),
              box(0.1, 0.8, 1.1, COOL, 2.27, H2 - 1.1, -3),
              box(1.9, 0.15, 1.7, c, 1.4, H2, -3));
          }));
        let y = rnd2(2.6, 4.4);
        for (let x of [-0.6, 0.6]) fine(() => rod(x, H2 + 0.4, tz, x, y + 2.4, tz, 0.06, DARK, 3));
        let l = sort(3);
        (l === 0
          ? (box(2.4, 2.4, 5, pick2(K.PAINTS), 0, y, tz * 0.4),
            fine(() => {
              for (let i = -3; i <= 3; i++) box(2.52, 2.2, 0.16, DARK, 0, y + 0.1, tz * 0.4 + i * 0.7);
            }))
          : l === 1
            ? tilt(0, y + 1.2, 0, PI7 / 2, 0, 0, () =>
                part(() => {
                  (cyl(1.2, 1.2, 4.4, OFF, 0, -2.2, 0, 9, { under: 1 }),
                    cyl(1.28, 1.28, 0.3, ORANGE, 0, -1, 0, 9),
                    cyl(1.28, 1.28, 0.3, ORANGE, 0, 1, 0, 9));
                }, 0),
              )
            : (solid(() => {
                for (let i = 0; i < 4; i++) box(0.5, 0.5, 4.6, i % 2 ? RUST : METAL, (i - 1.5) * 0.55, y + 1.4, tz * 0.4);
              }),
              box(2.6, 0.3, 0.4, YELLOW, 0, y + 2, tz * 0.4)),
          aerial(0, H2 + 2.6, tz, 1.6),
          ladder(-1.4, 3.9, H2, -PI7 / 2),
          crates(0.2, 0, -2.4, 4));
      },
      pipe() {
        let a = pick2([OFF, METAL, hex(14267788)]),
          b = pick2([RUST, TEAL, ORANGE]),
          y = rnd2(1.2, 1.8),
          R = rnd2(0.42, 0.58),
          lp = chance(0.5) ? ri(-1, 1) * 4 : 99;
        for (let i = 0; i < 4; i++) {
          let x = -6 + i * 4;
          (x - 2 === lp - 0
            ? run2(
                [
                  [x - 2, y, -0.5],
                  [x - 2, y + 2, -0.5],
                  [x + 2, y + 2, -0.5],
                  [x + 2, y, -0.5],
                ],
                R * 0.9,
                a,
              )
            : part(() => rod(x - 2, y, -0.5, x + 2, y, -0.5, R, chance(0.15) ? RUST : a, 7), 0),
            part(() => rod(x - 2, y - 0.15, 0.65, x + 2, y - 0.15, 0.65, R * 0.68, b, 6), 0),
            fine(() => {
              (rod(x - 2 - 0.13, y, -0.5, x - 2 + 0.13, y, -0.5, R + 0.13, TRIM, 7, R + 0.13, !0),
                rod(x - 0.1, y - 0.15, 0.65, x + 0.1, y - 0.15, 0.65, R * 0.68 + 0.12, DARK, 6, R * 0.68 + 0.12, !0));
            }));
        }
        for (let x of [-6, -2, 2, 6])
          solid(() => {
            (box(0.35, y - 0.3, 2.4, STEEL, x, 0, 0, 0, 32, { tz: 0.8 }), box(0.9, 0.25, 2.9, OFF, x, -0.05, 0));
          });
        let v = ri(-1, 1) * 4;
        (part(() => {
          (box(1, 1.1, 1.1, DARK, v, y - 0.5, -0.5),
            rod(v, y + 0.5, -0.5, v, y + 1.3, -0.5, 0.1, STEEL, 4),
            cyl(0.55, 0.55, 0.12, RED, v, y + 1.3, -0.5, 8, { under: 1 }));
        }, 0),
          chance(0.5) &&
            part(() => {
              (box(1.2, 1.2, 0.5, YELLOW, v + 2, 0, 1.5), box(0.5, 0.3, 0.1, LIT, v + 2, 0.7, 1.8));
            }, 1),
          drift(3, rnd2(-5, 5), 0.9, 0, 0.6));
      },
      wall() {
        let s = sort(3);
        for (let i = 0; i < 5; i++) {
          let x = (i - 2) * 2.55,
            z = rnd2(-0.18, 0.18),
            ry = rnd2(-0.09, 0.09);
          if (chance(0.1)) {
            lumps(4, 0.8, [OFF, METAL], x, z);
            continue;
          }
          at(x, 0, z, ry, () => {
            s === 0 || (s === 2 && i % 2)
              ? (solid(() => {
                  (box(2.35, 0.5, 1.7, i % 2 ? OFF : WHITE, 0, 0, 0, 0, 32, { tz: 0.8 }),
                    box(2.35, 1.35, 1.36, i % 2 ? OFF : WHITE, 0, 0.5, 0, 0, 32, { tz: 0.42 }));
                }),
                fine(() => {
                  for (let k = 0; k < 3; k++) box(0.4, 0.3, 1.42, k % 2 ? DARK : YELLOW, -0.75 + k * 0.75, 0.75, 0, 0, 48, { tz: 0.8 });
                  for (let u of [-0.7, 0.7]) rod(u - 0.15, 1.85, 0, u + 0.15, 1.85, 0, 0.22, DARK, 4);
                }))
              : s === 1
                ? solid(() => {
                    for (let y = 0; y < 4; y++)
                      for (let k = 0; k < 3 - (y > 2 ? 1 : 0); k++)
                        box(
                          0.82,
                          0.42,
                          1.5 - y * 0.22,
                          pick2([hex(13215612), hex(12096618), hex(14137742)]),
                          -0.82 + (k + (y % 2) * 0.5) * 0.82 - 0.1,
                          y * 0.43,
                          0,
                          rnd2(-0.08, 0.08),
                          32,
                          { tx: 0.86, tz: 0.86 },
                        );
                  })
                : (solid(() => {
                    tilt(0, 0, -0.5, -0.12, 0, 0, () => box(2.4, 2.3, 0.28, pick2([METAL, STEEL, RUST]), 0, 0, 0));
                  }),
                  fine(() => {
                    for (let u of [-0.7, 0.7]) rod(u, 1.7, -0.5, u, 0, 0.9, 0.1, DARK, 4);
                    box(1.4, 0.4, 0.1, YELLOW, 0, 1.3, -0.4);
                  }));
          });
        }
        for (let x of [-5.1, 0.1, 5.1])
          chance(0.7) &&
            fine(() => {
              (rod(x + 0.9, 1.6, 0, x + 0.9, 2.9, 0, 0.07, DARK, 4), box(0.34, 0.34, 0.34, LIT, x + 0.9, 2.9, 0, 0, 0));
            });
        (chance(0.5) &&
          fine(() => {
            let p = [-6, 2.1, 0];
            for (let i = 1; i <= 16; i++) {
              let q = [-6 + i * 0.75, 2.1 + 0.3 * sin8(i * 2.2), 0.3 * cos8(i * 2.2)];
              (rod(...p, ...q, 0.05, DARK, 3), (p = q));
            }
          }),
          drift(5, rnd2(-3, 3), 0.7, 0, 0.7),
          drift(4, rnd2(-3, 3), -0.7, PI7, 0.6));
      },
      rover() {
        (truck(0, 0, 0, rnd2(-0.1, 0.1), K.PAINTS[sort(7)], sort(4)), chance(0.4) && crates(-2.4, 0, 1.9, 3));
      },
      tower() {
        let th = theme(),
          s = sort(3),
          n = ri(5, 6),
          A = { c: th.c, c2: th.c2, t: th.trim, win: pick2(['band', 'sq', 'shut', 'slot']), lit: 0.5, cl: th.cloth },
          h = 3.9,
          y = 0.4;
        if (
          (plate(
            Array.from({ length: 8 }, (_, i) => [cos8((i * PI7) / 4 + PI7 / 8) * 6.4, sin8((i * PI7) / 4 + PI7 / 8) * 6.4]),
            0.45,
            OFF,
            0,
            -0.05,
            0,
          ),
          s === 0)
        ) {
          (walls(8.4, 4.6, 8.4, { ...A, win: 'arch', c: th.c2, doors: [0, 3] }, 0, y, 0),
            (y += 4.6),
            deck(8.4, 8.4, y, th.roof2),
            edge(8.4, 8.4, y + 0.1, th.c2, th.trim, 'low'));
          let ox = 0,
            oz = 0;
          for (let k = 1; k < n; k++) {
            let w = rnd2(5.6, 7.2),
              d = rnd2(5.6, 7.2);
            ((ox = rnd2(-0.9, 0.9)), (oz = rnd2(-0.9, 0.9)));
            let c = [th.c, th.c2, th.c, WHITE][k % 4];
            (walls(w, h - 0.3, d, { ...A, c, pw: 3.2 }, ox, y, oz),
              (y += h - 0.3),
              box(w + 1.2, 0.3, d + 1.2, k % 2 ? th.trim : OFF, ox, y, oz),
              (y += 0.3),
              fine(() => {
                let e = pick2([-1, 1]);
                (box(w + 1, 0.08, 0.08, DARK, ox, y + 0.8, oz + e * (d / 2 + 0.5)),
                  box(0.08, 0.08, d + 1, DARK, ox + e * (w / 2 + 0.5), y + 0.8, oz));
              }));
            for (let q of [0, 1, 2, 3])
              chance(0.4) &&
                at(ox, y - h + 0.3, oz, (q * PI7) / 2, () =>
                  at(0, 0, (q % 2 ? w : d) / 2, 0, () => balcony(rnd2(-1.2, 1.2), 0, 2.2, th.c2, th.trim)),
                );
            chance(0.5) && at(ox + w * 0.38, y, oz + d * 0.4, 0, () => pot(0, 0));
          }
          (box(1.9, y + 2.4, 1.9, th.trim, 3.3, 0.2, -3.3),
            solid(() =>
              at(3.3, 0, -3.3, PI7 / 2, () => {
                for (let i = 0; i < n; i++) flatq(0.7, 1.3, i % 3 ? INK : LIT, 0, 3 + i * h, 1.02);
              }),
            ),
            edge(6, 6, y, th.c, th.trim, 'rail', ox, oz),
            clutter(5.4, 5.4, y, 4, th, ox, oz));
        } else if (s === 1) {
          let k = pick2([8, 10]);
          for (let j = 0; j < n; j++) {
            let R = j === 0 ? 5 : 4.3 - (j > n - 2 ? 0.8 : 0) + 0.25 * sin8(j * 2);
            (ring(
              k,
              R,
              h - 0.3,
              { ...A, c: j % 2 ? th.c2 : th.c, win: j ? A.win : 'arch', dens: 0.95, door: j ? null : ri(0, k - 1), band: 0, pw: 9 },
              y,
              j * 0.12,
            ),
              (y += h - 0.3),
              solid(() => cyl(R * 1.16 + 0.2, R * 1.16 + 0.2, 0.3, j % 2 ? th.trim : OFF, 0, y, 0, k, { under: 1 })),
              fine(() => cyl(R * 1.14 + 0.2, R * 1.14 + 0.2, 0.12, DARK, 0, y + 1, 0, k, { cap: !1, back: 1 })),
              (y += 0.3));
            for (let i = 0; i < 2; i++)
              if (chance(0.5)) {
                let a = r2() * 6;
                pot(cos8(a) * R, sin8(a) * R, y, 0.7);
              }
          }
          (shell(3, y, th.roof, { k: 10, g: 2, m: 4, sy: 0.6, trim: th.trim, glass: 0.3 }),
            crown(0.7, y + 1.7, th, 0, 0, 2, 6),
            box(1.7, y, 1.6, th.trim, -4.4, 0.2, 0),
            tank(2.6, y, 2.4, 0.6, 1));
        } else {
          (walls(9.6, 4.4, 7, { ...A, win: 'band', c: th.c2, doors: [0, 3] }, 0, y, 0),
            (y += 4.4),
            deck(9.6, 7, y, th.roof2),
            edge(9.6, 7, y + 0.1, th.c2, th.trim, 'low'));
          let hs2 = [n - 1, n - ri(2, 3)];
          (chance(0.5) && hs2.reverse(),
            hs2.forEach((m, i) => {
              let x = i ? 2.6 : -2.6,
                w = 3.9,
                d = rnd2(5, 6.4),
                e = y;
              for (let k = 0; k < m; k++)
                (walls(w, h, d, { ...A, c: (k + i) % 3 ? th.c : th.c2 }, x, e, 0),
                  chance(0.6) && at(x, e, d / 2, 0, () => balcony(0, 0, 2.6, th.c2, th.trim)),
                  chance(0.5) &&
                    at(x - ((i ? -1 : 1) * w) / 2, e, 0, i ? PI7 / 2 : -PI7 / 2, () => balcony(rnd2(-1, 1), 0, 2.2, th.cloth, th.trim)),
                  (e += h));
              (deck(w, d, e, th.roof, x, 0),
                edge(w, d, e + 0.1, th.c, th.trim, 'plain', x, 0),
                clutter(w - 0.6, d - 0.6, e + 0.2, 2, th, x, 0),
                i === 0 && aerial(x, e, 1.6, 5));
            }));
          let b = y + h * ri(1, min9(...hs2) - 1);
          solid(() => {
            (box(2.4, 2.4, 2, PALE, 0, b, 0), box(2.6, 0.25, 2.3, th.trim, 0, b + 2.4, 0), box(2.6, 0.25, 2.3, th.trim, 0, b - 0.2, 0));
          });
        }
        (dress(8.4, 8.4, 4.4, th, 4),
          at(0, 0, 4.3, 0, () => {
            (banner(-3.4, 14, 5, th.cloth, 1.3), sign(1.5, 4.7, 0.2, 3.4, 1.3, th.cloth));
          }));
      },
      market() {
        let th = theme();
        box(16.6, 0.2, 8.6, th.roof2, 0, -0.1, 0);
        for (let e of [-1, 1]) {
          let x = -8;
          for (; x < 6.6;) {
            let w = rnd2(2.3, 3.8),
              cl = pick2(K.CLOTHS),
              d = rnd2(2.2, 2.9),
              z = e * rnd2(2.5, 2.9),
              h = rnd2(2.3, 3.3);
            if (x + w > 8.2) break;
            let X0 = x + w / 2;
            (at(X0, 0, z, e > 0 ? PI7 : 0, () => {
              chance(0.24)
                ? (walls(w - 0.2, h, d, { c: pick2(K.STONES), t: th.trim, win: 0, pw: 4, doors: [0] }, 0, 0.05, 0),
                  box(w + 0.1, 0.22, d + 0.3, th.roof, 0, h, 0),
                  chance(0.6) ? tank(0, h + 0.2, -0.3, 0.6, 0.7) : crates(0, h + 0.2, 0, 3))
                : (shade(0, 0, 0, w - 0.1, d + rnd2(0.2, 0.9), cl, 0, h),
                  solid(() => {
                    (box(w - 0.7, 0.95, 0.8, TRIM, 0, 0.05, d / 2 - 0.5), box(w - 0.5, 0.12, 1, OFF, 0, 1, d / 2 - 0.5));
                  }),
                  part(() => {
                    for (let i = 0; i < 5; i++)
                      lump(
                        0.5,
                        0.45,
                        0.5,
                        pick2([ORANGE, GREEN, RED, YELLOW, PALE, TEAL]),
                        -w / 2 + 0.6 + (i * (w - 1)) / 4.6,
                        1.1,
                        d / 2 - 0.5,
                      );
                  }, 1),
                  chance(0.5) ? barrels(-w * 0.2, 0, -d / 2 + 0.4, 2) : crates(0, 0, -d / 2 + 0.6, 3));
            }),
              (x += w + rnd2(0.05, 0.5)));
          }
        }
        let a = pick2([-1, 1]);
        archw(5, 5.4, 1.1, 2.6, 2.6, th.c, a * 7.9, 0, 0, PI7 / 2);
        for (let s of [-1, 1]) (prism(6, 0.7, 0.8, 6, th.c2, a * 7.9, 0, s * 2.6), crown(0.7, 6, th, a * 7.9, s * 2.6, 0, 6));
        at(a * 8.5, 0, 0, (a * PI7) / 2, () => sign(0, 4.2, 0, 3.2, 1, th.cloth));
        for (let i = 0; i < 4; i++) {
          let x = -6 + i * 3.9;
          fine(() => {
            (rod(x, 3.4, -1.8, x, 2.9, 0, 0.03, DARK, 3),
              rod(x, 2.9, 0, x, 3.4, 1.8, 0.03, DARK, 3),
              box(0.35, 0.5, 0.35, LIT, x, 2.45, 0, 0, 0));
          });
        }
        for (let i = 0; i < 3; i++)
          chance(0.7) &&
            tilt(rnd2(-5, 5), 3.7, 0, rnd2(-0.1, 0.1), rnd2(-0.15, 0.15), 0, () =>
              box(rnd2(1.4, 2.4), 0.08, 4.4, pick2(K.CLOTHS), 0, 0, 0, 0, 0),
            );
        (pot(-a * 8, 1.6),
          crates(-a * 7.8, 0, -1.6, 4),
          cyl(1.9, 2.1, 0.7, th.c, -a * 3.2, 2.9 + 0.6, -2.9, 8),
          lathe(arc(1.9, 0.9, 3), 8, th.roof, -a * 3.2, 4.2, -2.9, { cap: !1 }),
          walls(3.4, 3.5, 3, { c: th.c, t: th.trim, win: 'arch', lit: 0.7 }, -a * 3.2, 0, -2.9));
      },
      plant() {
        let th = theme(),
          acc = pick2([ORANGE, YELLOW, TEAL]),
          c = pick2([WHITE, OFF]),
          k = 14,
          R = rnd2(4.8, 5.5),
          h = rnd2(5.5, 7.5),
          x = -6.6;
        (box(12.6, 0.4, 12.6, OFF, x, -0.15, 0),
          box(12, 0.4, 10.8, OFF, 6.6, -0.15, 0),
          lathe(
            [
              [R + 0.9, 0],
              [R + 0.5, 1.3],
              [R - 0.6, 1.4],
            ],
            k,
            th.c,
            x,
            0.2,
            0,
            { flat: 1, cap: !1, back: 1, cb: DEEP },
          ));
        for (let i = 0; i < k; i++) {
          let a = (i / k) * TAU3,
            o = { a0: a, len: TAU3 / k, flat: 1, cap: !1 };
          (solid(() => {
            (lathe(
              [
                [R, 0],
                [R, h * 0.5],
              ],
              1,
              i % 5 === 0 ? acc : c,
              x,
              1.5,
              0,
              o,
            ),
              i % 2 &&
                at(x + cos8(a + PI7 / k) * R * cos8(PI7 / k), 2.4, sin8(a + PI7 / k) * R * cos8(PI7 / k), PI7 / 2 - a - PI7 / k, () =>
                  flatq(0.8, 1.7, i % 4 === 1 ? LIT : INK, 0, 0, 0.08),
                ));
          }),
            solid(() =>
              lathe(
                [
                  [R, 0],
                  [R * 0.94, h * 0.5],
                ],
                1,
                chance(0.12) ? METAL : c,
                x,
                1.5 + h * 0.5,
                0,
                o,
              ),
            ),
            part(
              () =>
                at(x + cos8(a) * R, 1.4, sin8(a) * R, PI7 / 2 - a, () => box(0.5, h * 0.95, 0.7, th.trim, 0, 0, 0.05, 0, 40, { tz: 0.6 })),
              i % 2,
            ));
        }
        let y = 1.5 + h;
        (lathe(
          [
            [R + 0.3, 0],
            [R + 0.3, 0.4],
            [R * 0.9, 0.5],
          ],
          k,
          th.trim,
          x,
          y - 0.1,
          0,
          { cap: !1 },
        ),
          shell(
            R * 0.92,
            y + 0.3,
            pick2([c, th.roof, PATINA]),
            { k, g: 2, sy: rnd2(0.45, 0.8), m: 4, trim: acc, rw: 0.16, patch: 0.1 },
            x,
            0,
          ));
        let ty = y + 0.3 + R * 0.45;
        (part(() => {
          (cyl(1.4, 1.7, 1.6, METAL, x, ty, 0, 9), cyl(1.05, 1.05, 0.25, LIT, x, ty + 1.6, 0, 8));
        }, 0),
          around(3, 1.9, (u, v) => vent(x + u, ty - 0.6, v, 3)),
          solid(() => cyl(R + 1.1, R + 1.1, 0.18, STEEL, x, 1.5 + h * 0.5, 0, k, { under: 1 })),
          fine(() => {
            cyl(R + 1.1, R + 1.1, 0.1, YELLOW, x, 2.5 + h * 0.5, 0, k, { cap: !1, back: 1 });
          }));
        let tw = 1 + sort(2),
          pos =
            tw === 2
              ? [
                  [3.6, -2.8, 2.5, 8.6],
                  [8.6, -2.6, 2.1, 7.2],
                ]
              : [[5.2, -1.6, 3.4, rnd2(9.5, 11.5)]];
        for (let [u, v, q, H2] of pos) {
          for (let i = 0; i < 5; i++) {
            let o = { a0: (i / 5) * TAU3, len: TAU3 / 5, cap: !1, back: 1, cb: DEEP };
            (solid(() =>
              lathe(
                [
                  [q, 0.9],
                  [q * 0.76, H2 * 0.5],
                ],
                2,
                i % 2 ? OFF : th.c2,
                u,
                0,
                v,
                o,
              ),
            ),
              solid(() =>
                lathe(
                  [
                    [q * 0.76, 0],
                    [q * 0.72, H2 * 0.22],
                    [q * 0.84, H2 * 0.5],
                  ],
                  2,
                  chance(0.2) ? th.c : OFF,
                  u,
                  H2 * 0.5,
                  v,
                  o,
                ),
              ));
          }
          (cyl(q * 0.88, q * 0.88, 0.25, acc, u, H2 - 0.1, v, 10, { cap: !1, back: 1 }),
            around(6, q * 0.95, (a, b) => fine(() => rod(u + a, 0, v + b, u + a * 1, 1.1, v + b, 0.18, STEEL, 4))),
            part(() => cyl(q * 0.7, q * 0.7, 0.2, PALE, u, H2 * 0.55, v, 10), 0));
        }
        (run2(
          [
            [x + R * 0.7, 2.4, -2],
            [1, 2.4, -2],
            [pos[0][0] - 1, 2.4, pos[0][1]],
          ],
          0.55,
          METAL,
        ),
          run2(
            [
              [x + R * 0.6, 3.6, 2.8],
              [1.2, 3.6, 2.8],
              [1.2, 1.2, 2.8],
              [5, 1.2, 2.8],
            ],
            0.45,
            acc,
          ));
        for (let u of [-0.6, 1]) box(0.4, 2, 1.6, STEEL, u, 0, -2);
        (walls(4.4, 4, 3, { c: th.c, c2: th.c2, t: th.trim, win: 'band', lit: 0.8, doors: [0] }, 4, 0.1, 3.8),
          deck(4.4, 3, 4.1, th.roof, 4, 3.8),
          edge(4.4, 3, 4.2, th.c, th.trim, 'low', 4, 3.8),
          clutter(4, 2.6, 4.3, 2, th, 4, 3.8));
        for (let i = 0; i < 3; i++) {
          let u = 7.4 + i * 1.9;
          (solid(() => {
            box(1.4, 1.7, 1.9, STEEL, u, 0.2, 3.6);
            for (let e of [-1, 1]) box(0.2, 1.4, 2.2, DARK, u + e * 0.45, 0.3, 3.6);
          }),
            fine(() => {
              for (let e of [-0.5, 0, 0.5])
                (cyl(0.12, 0.16, 0.9, OFF, u + e * 0.8, 1.9, 3.6 + e, 5),
                  rod(u + e * 0.8, 2.7, 3.6 + e, u + e * 0.8, 4.6, 5, 0.03, DARK, 3));
            }));
        }
        (part(() => {
          for (let u of [6.6, 12]) box(0.3, 5, 0.3, RUST, u, 0, 5);
          box(5.8, 0.3, 0.3, RUST, 9.3, 4.7, 5);
        }, 0),
          barrels(1, 0.2, 4.6, 4),
          drift(5, -7, 6.1, 0),
          drift(5, -12, 2, -PI7 / 2));
      },
      depot() {
        let th = theme(),
          c = pick2([th.c, OFF, METAL]),
          rf = pick2([RUST, OFF, TEAL, th.roof, STEEL]),
          acc = pick2([YELLOW, ORANGE, RED]),
          L = 20.4,
          n = ri(3, 4),
          bw = L / n,
          h = rnd2(4.6, 5.6),
          zb = -5.2,
          dp = 6.4;
        (box(L + 1, 0.3, 11.6, OFF, 0, -0.12, 0),
          at(0, 0.1, zb, PI7, () => facade(L, h, { c, c2: th.c2, t: th.trim, win: 'band', y: 2.6, lit: 0.3 })));
        for (let e of [-1, 1]) at((e * L) / 2, 0.1, zb + dp / 2, (e * PI7) / 2, () => facade(dp, h, { c, t: th.trim, win: 'sq' }));
        solid(() => flatq(L - 0.6, h - 0.3, DEEP, 0, 0.1, zb + 0.5));
        let hut0 = ri(0, n - 1);
        for (let i = 0; i < n; i++) {
          let x = -L / 2 + bw * (i + 0.5);
          if ((i && box(0.6, h, 0.8, acc, x - bw / 2, 0.1, zb + dp - 0.3), i === hut0)) {
            walls(bw - 0.8, h - 0.6, 3.6, { c: th.c2, t: th.trim, win: 'band', lit: 0.9, doors: [0] }, x, 0.1, zb + dp - 1.7);
            continue;
          }
          if (chance(0.8)) {
            for (let e of [-1, 1]) box(0.35, 3.2, 0.5, YELLOW, x + e * 1.8, 0.1, zb + 3.4);
            let up2 = rnd2(0.2, 1.7);
            (box(3.4, 0.2, 3.4, STEEL, x, up2, zb + 4, 0, 0), truck(x, up2 + 0.1, zb + 4.6, -PI7 / 2));
          } else (box(3, 1, 1.2, TRIM, x, 0.1, zb + 1.4), crates(x, 0.1, zb + 3.4, 5));
          solid(() => box(bw * 0.5, 0.18, 0.3, LIT, x, h - 0.5, zb + dp - 0.4, 0, 0));
        }
        let pit = sort(2),
          m = round3(L / 2.6);
        if (pit)
          for (let i = 0; i < m; i++)
            tilt(-L / 2 + (L / m) * (i + 0.5), h + 0.9, zb + dp * 0.5, 0.12, 0, 0, () =>
              solid(() => {
                let g = chance(0.22);
                (box(L / m - 0.05, 0.25, dp + 1.4, g ? PALE : chance(0.12) ? RUST : rf, 0, 0, 0),
                  box(0.16, 0.14, dp + 1.4, th.trim, L / m / 2, 0.25, 0, 0, 40));
              }),
            );
        else
          for (let i = 0; i < n; i++)
            at(-L / 2 + bw * (i + 0.5), 0, zb + dp / 2 + 0.1, 0, () =>
              barrel((dp + 0.6) / 2, bw - 0.1, h + 0.1, chance(0.3) ? th.roof2 : rf, {
                k: 7,
                seg: 2.5,
                sy: 0.38,
                trim: th.trim,
                glass: 0.4,
                patch: 0.1,
              }),
            );
        for (let i = 0; i < 6; i++) chance(0.85) && gear(-8.4 + i * 3.35, h + 1.2, zb + dp * 0.5 + rnd2(-1.4, 1.2));
        (box(L + 0.6, 0.7, 0.4, acc, 0, h - 0.1, zb + dp + 0.55),
          at(-L / 2 + bw * (hut0 + 0.5), 0, zb + dp + 0.8, 0, () => sign(0, h + 0.3, 0, 3.6, 1.3, acc)),
          aerial(L / 2 - 1, h + 0.8, zb + 1, 4),
          truck(rnd2(4, 7), 0.1, 4.2, PI7 + rnd2(-0.15, 0.15)),
          part(() => {
            for (let i = 0; i < 7; i++)
              tilt(-6 + rnd2(-0.7, 0.7), 0.15 + (i % 4) * 0.5, 3.6 + (i > 3 ? 1.3 : 0), 0, 0, rnd2(-0.1, 0.1), () =>
                lathe(
                  [
                    [0.8, 0],
                    [0.8, 0.45],
                  ],
                  8,
                  DARK,
                  0,
                  0,
                  0,
                ),
              );
          }, 0),
          part(() => {
            (rod(-9, 0, 2.6, -9, 5, 2.6, 0.2, acc, 5),
              rod(-9, 4.8, 2.6, -6.6, 4.8, 3.4, 0.15, acc, 4),
              rod(-6.8, 4.8, 3.4, -6.8, 2.4, 3.4, 0.04, DARK, 3),
              box(1.2, 1, 1.4, METAL, -6.8, 1.4, 3.4));
          }, 0),
          barrels(-2.4, 0, 4.6, 4),
          crates(0, 0, 4.4, 5),
          dress(L, 11, h, th, 0),
          drift(6, -4, -5.4, PI7));
      },
      relic() {
        let c = pick2(OLD),
          c2 = pick2(OLD),
          s = sort(3);
        for (let i = 0; i < 5; i++) lump(rnd2(2.6, 4), rnd2(0.4, 0.8), rnd2(2.4, 3.6), i % 2 ? c : c2, -5 + i * 2.5, -0.3, rnd2(-1, 1));
        for (let i = 0; i < 5; i++)
          for (let z of [-1.3, 1.3])
            chance(0.86) &&
              box(
                rnd2(2.5, 3),
                rnd2(0.25, 0.45),
                rnd2(2.3, 2.9),
                pick2([OLD[3], c]),
                -5.5 + i * 2.75,
                -0.1,
                z + rnd2(-0.15, 0.15),
                rnd2(-0.07, 0.07),
              );
        for (let i = 0; i < 7; i++)
          for (let z of [-1.4, 1.4]) chance(0.7) && box(1.7, 0.2, 2.4, i % 2 ? c : c2, -5.6 + i * 1.87, 0.2, z, rnd2(-0.05, 0.05));
        let col = (x, z, h, R = 0.58) => {
            let m = max9(1, round3(h / 1.4));
            box(R * 2.6, 0.5, R * 2.6, c2, x, 0.1, z, rnd2(-0.05, 0.05));
            for (let i = 0; i < m; i++)
              prism(
                7,
                R * (1 - 0.03 * i),
                R * (1.04 - 0.03 * i),
                h / m - 0.04,
                i % 2 ? c : c2,
                x + rnd2(-0.06, 0.06),
                0.6 + (i * h) / m,
                z,
                r2(),
              );
            h > 5 ? box(R * 2.7, 0.6, R * 2.7, c, x, 0.6 + h, z, rnd2(-0.1, 0.1)) : lump(R * 1.7, 0.6, R * 1.7, c, x, 0.5 + h, z);
          },
          glyph = (w, h, k) => {
            for (let i = 0; i < k; i++) {
              let x = -w / 2 + (w * (i + 0.5)) / k;
              fine(() => {
                let t = ri(0, 3);
                if (t === 0) box((w / k) * 0.6, h * 0.5, 0.2, DEEP, x, h * 0.25, 0.06, 0, 40);
                else if (t === 1) for (let j = 0; j < 3; j++) box((w / k) * 0.6, h * 0.1, 0.2, DEEP, x, h * (0.25 + j * 0.2), 0.06, 0, 40);
                else
                  t === 2
                    ? (box((w / k) * 0.5, h * 0.2, 0.2, DEEP, x, h * 0.55, 0.06, 0, 40),
                      box((w / k) * 0.18, h * 0.3, 0.2, DEEP, x, h * 0.2, 0.06, 0, 40))
                    : around(5, h * 0.2, (u, v) => box(h * 0.1, h * 0.1, 0.2, DEEP, x + u, h * 0.5 + v, 0.06, 0, 40));
              });
            }
          };
        if (s === 0) {
          let h = rnd2(5.5, 7);
          for (let e of [-1, 1]) {
            for (let i = 0; i < 4; i++)
              box(
                1.8 - i * 0.08,
                h / 4 - 0.03,
                2.4 - i * 0.14,
                i % 2 ? c : c2,
                e * 2.6 + rnd2(-0.08, 0.08),
                0.2 + (i * h) / 4,
                0,
                rnd2(-0.03, 0.03),
              );
            (at(e * 2.6, 0.8, 1.2, 0, () => glyph(1.5, h * 0.7, 1)), at(e * 2.6, 0.8, -1.2, PI7, () => glyph(1.5, h * 0.7, 1)));
          }
          (tilt(-0.2, h + 0.2, 0, 0, 0, rnd2(-0.06, 0.06), () => {
            (box(3.9, 1.2, 2.5, c, -1.95, 0, 0),
              box(3, 1.2, 2.4, c2, 1.6, 0.05, 0, 0.05),
              at(0, 0.1, 1.25, 0, () => glyph(5.6, 1, 5)),
              lathe(arc(1.2, 1, 3), 8, c2, 0, 1.1, 0, { cap: !1 }));
          }),
            col(-5.6, rnd2(-1, 1), rnd2(2, 5)),
            col(5.7, rnd2(-1, 1), rnd2(1.4, 3.6)));
        } else if (s === 1) {
          for (let i = 0; i < 4; i++) {
            let x = -5.4 + i * 3.6;
            (col(x, -1.75, i < 2 ? 6.2 : rnd2(1.6, 6.4)), chance(0.75) && col(x, 1.8, rnd2(0.8, 4.5)));
          }
          (box(5.2, 0.8, 1.4, c, -3.6, 7.4, -1.75),
            box(5.4, 0.3, 1.7, OLD[3], -3.6, 8.2, -1.75),
            at(-3.6, 7.4, -1.05, 0, () => glyph(4.8, 0.8, 6)),
            tilt(1.2, 0.75, 0.3, 0, 0.3, PI7 / 2 - 0.05, () =>
              part(() => {
                for (let i = 0; i < 3; i++) cyl(0.72, 0.74, 1.35, i % 2 ? c : c2, 0, -2.2 + i * 1.42, 0, 7, { under: 1 });
              }, 0),
            ),
            box(3.4, 0.9, 1.5, c, 3.4, 0.2, -0.1, 0.3));
        } else {
          for (let i = 0; i < 10; i++) {
            let a = -0.35 + (i / 10) * (PI7 + 0.7),
              q = 2.7 + (i % 2 ? 0.12 : 0);
            (i === 7 && chance(0.6)) ||
              tilt(cos8(a) * q - 0.6, 1.6 + sin8(a) * q, 0, 0, 0, a, () => {
                (box(1.15, 0.95, 1.5, i % 2 ? c : c2, 0, -0.47, 0, 0, 0), fine(() => box(0.5, 0.4, 1.7, DEEP, 0, -0.2, 0, 0, 0)));
              });
          }
          (tilt(-0.6, 1.5, -0.1, 0, 0, 0, () => ball(0.9, pick2([PATINA, c2]), 0, 0.2, 0, 8, 2)),
            at(4, 0, -0.4, -0.25, () => {
              for (let i = 0; i < 3; i++) box(1.5, rnd2(1.6, 4.4), 0.9, i % 2 ? c : c2, -1.5 + i * 1.5, 0, 0, 0, 32, { tx: rnd2(0.6, 1) });
              at(0, 0.4, 0.45, 0, () => glyph(4, 2, 4));
            }),
            col(-5.6, 0.6, rnd2(1.5, 4.5)));
        }
        (lumps(14, 1, [c, c2, OLD[2]], -4, 0, -0.1, 0.4, 1.2),
          lumps(10, 2.4, [c, c2], 3.6, 0, -0.1, 0.4, 1.1),
          drift(5, -3, 1.6, 0, 1.3, 1.4),
          drift(5, 3, -1.6, PI7, 1.2, 1.4));
      },
      hulk() {
        let c = HULL[sort(5)],
          c2 = c.map((v) => v * 0.8),
          a = pick2([ORANGE, RUST, TEAL]),
          k = 12,
          len2 = (x, y, z, ry, rz, L, R0, R1, o) =>
            tilt(x, y, z, 0, ry, rz, () =>
              tilt(0, 0, 0, 0, 0, -PI7 / 2, () => {
                let m = max9(2, round3(L / 2.4)),
                  l = L / m,
                  span = 4.7,
                  a0 = PI7 - span / 2,
                  sg = 8;
                for (let i = 0; i < m; i++) {
                  let r0 = R0 + ((R1 - R0) * i) / m,
                    r1 = R0 + ((R1 - R0) * (i + 1)) / m,
                    y0 = -L / 2 + l * i;
                  for (let j = 0; j < sg; j++) {
                    let top = j > 1 && j < 6;
                    if (
                      !chance((o.gone || 0.2) * (top ? 1.3 : 0.3)) &&
                      (solid(() =>
                        lathe(
                          [
                            [r0, y0],
                            [r1, y0 + l - 0.06],
                          ],
                          1,
                          chance(0.1) ? RUST : chance(0.05) ? a : chance(0.28) ? c2 : c,
                          0,
                          0,
                          0,
                          { a0: a0 + (j / sg) * span, len: span / sg - 0.02, flat: 1, cap: !1, back: 1, cb: DEEP },
                        ),
                      ),
                      top && chance(0.75))
                    ) {
                      let b = a0 + ((j + 0.5) / sg) * span,
                        q = ((r0 + r1) / 2) * 0.985;
                      fine(() =>
                        tilt(cos8(b) * q, y0 + l * 0.5, sin8(b) * q, 0, -b, 0, () => {
                          let g = ri(0, 3);
                          if (g === 0) for (let e = 0; e < 3; e++) box(0.12, 0.14, q * 0.36, DARK, 0, -0.7 + e * 0.6, 0, 0, 0);
                          else if (g === 1)
                            (box(0.3, 1.1, 0.8, pick2([METAL, c2]), 0, -0.5, 0, 0, 0), box(0.4, 0.5, 0.4, INK, 0, -0.25, 0, 0, 0));
                          else if (g === 2) box(0.16, l * 0.8, 0.5, a, 0, -l * 0.4, 0, 0, 0);
                          else for (let e of [-0.45, 0.45]) box(0.14, 0.6, 0.5, INK, 0, -0.3, e, 0, 0);
                        }),
                      );
                    }
                  }
                }
                for (let i = 0; i <= m; i++) {
                  let rr = (R0 + ((R1 - R0) * i) / m) * 0.965,
                    e = i === 0 || i === m;
                  part(
                    () => {
                      let p = null,
                        jag = e ? ri(6, 8) : 8;
                      for (let j = 0; j <= jag; j++) {
                        let b = a0 + (j / 8) * span,
                          q = [cos8(b) * rr, -L / 2 + l * i, sin8(b) * rr];
                        (p && rod(...p, ...q, 0.17, e ? DARK : STEEL, 4), (p = q));
                      }
                    },
                    e ? 0 : 1,
                  );
                }
                for (let q = 0; q < 2; q++) {
                  let w = R0 * 1.5;
                  at(0, 0, 0, 0, () => box(0.16, L * 0.45, w, q ? STEEL : EMBER, 0.3 + rnd2(0, 0.4), -L / 2 + q * L * 0.5, 0, 0, 0));
                }
              }),
            );
        (len2(-8.2, 1.7, rnd2(-0.6, 0.6), rnd2(-0.18, 0.06), -0.1, 9.4, 3.4, 3.9, { gone: 0.14 }),
          len2(1.4, 1.3, rnd2(-0.5, 0.9), rnd2(0.05, 0.2), 0.07, 7.4, 3.9, 3.7, { gone: 0.42 }),
          len2(9.4, 0.9, rnd2(-1.2, 0.2), rnd2(-0.42, -0.14), -0.16, 5.2, 3.5, 2.3, { gone: 0.2 }));
        for (let e of [-1, 1])
          tilt(-12.4, 2.2 + e * 0.2, e * 2, 0, 0, PI7 / 2 + 0.1, () => {
            part(() => {
              (lathe(
                [
                  [1.1, -1.4],
                  [1.3, 0],
                  [0.8, 1],
                  [1.35, 2.2],
                ],
                9,
                METAL,
                0,
                0,
                0,
                { cap: !1, back: 1, cb: INK },
              ),
                cyl(1.4, 1.4, 0.3, a, 0, -0.4, 0, 9, { cap: !1 }));
            }, 0);
          });
        (tilt(-9.6, 5.2, 0.3, rnd2(-0.25, 0.25), 0, 0.1, () => {
          (solid(() =>
            ext(
              [
                [-2.2, 0],
                [2.4, 0],
                [-0.2, 2.2],
                [-1.6, 2.6],
              ],
              0.4,
              c2,
            ),
          ),
            solid(() =>
              ext(
                [
                  [-1.5, 2.65],
                  [-0.3, 2.25],
                  [-1.2, 4.4],
                  [-2.4, 4.2],
                ],
                0.34,
                a,
              ),
            ));
        }),
          solid(() =>
            tilt(12, 1.6, -1, 0, -0.4, -0.25, () => {
              (lathe(
                [
                  [2.2, -1],
                  [1.7, 0.4],
                  [0.5, 1.4],
                ],
                8,
                c,
                0,
                0,
                0,
                { flat: 1 },
              ),
                box(1.6, 0.5, 1.6, INK, 0.9, 0.4, 0));
            }),
          ),
          tilt(-1, 0.25, -4.4, 0.16, 0.3, 0.05, () =>
            solid(() => {
              (plate(
                [
                  [-3, -1.4],
                  [3.4, -0.8],
                  [2, 1.5],
                  [-2.6, 1.6],
                ],
                0.4,
                c,
                0,
                0,
                0,
                { under: 1 },
              ),
                box(4, 0.12, 0.5, a, 0, 0.4, 0.3));
            }),
          ));
        for (let i = 0; i < 8; i++) {
          let u = rnd2(-12, 11),
            v = pick2([-1, 1]) * rnd2(3.2, 5);
          tilt(u, 0.2, v, rnd2(-0.5, 0.5), r2() * 6, rnd2(-0.5, 0.5), () =>
            box(rnd2(1, 2.6), 0.12, rnd2(0.8, 1.8), pick2([c, c2, RUST, METAL]), 0, 0, 0, 0, 0),
          );
        }
        (crates(3.6, 0, 3.4, 5), crates(5.4, 0, -3.4, 4), barrels(-5, 0, 4, 4));
        for (let i = 0; i < 4; i++) drift(rnd2(4, 7), -9 + i * 6.4, rnd2(3, 3.8), 0, 1.5, 1.7);
        for (let i = 0; i < 3; i++) drift(rnd2(4, 7), -7 + i * 7, -3.2, PI7, 1.5, 1.6);
        part(
          () =>
            lathe(
              [
                [3.6, 0],
                [2.6, 1],
                [1, 1.7],
                [0, 1.9],
              ],
              9,
              DUST,
              11.6,
              -0.3,
              -0.6,
              { cap: !1 },
            ),
          0,
        );
      },
      statue() {
        let s = sort(3),
          c = pick2([PATINA, BRONZE, OLD[1], OFF]),
          b = pick2([OFF, BASALT, OLD[0], ...K.STONES]),
          k = pick2([4, 8]),
          T0 = [
            [3.3, 0.5],
            [2.7, 0.5],
            [2.1, 0.45],
          ],
          y = -0.05;
        for (let [R, h] of T0)
          (prism(k, R * (k === 4 ? 1.1 : 1), R * (k === 4 ? 1.12 : 1.02), h, y > 0.5 ? b : OFF, 0, y, 0, k === 4 ? PI7 / 4 : PI7 / 8),
            (y += h));
        if (s === 0)
          (box(2.2, 2, 2.2, b, 0, y, 0, 0, 32, { tx: 0.86, tz: 0.86 }),
            box(2.3, 0.3, 2.3, TRIM, 0, y + 2, 0),
            fine(() => {
              for (let q = 0; q < 4; q++)
                at(0, y + 0.5, 0, (q * PI7) / 2, () => box(1.1, 0.8, 0.1, q === 3 ? YELLOW : DARK, 0, 0, 1.05, 0, 40));
            }),
            (y += 2.3),
            tilt(0, y, 0, 0, -PI7 / 2 + rnd2(-0.3, 0.3), 0, () => {
              for (let e of [-1, 1])
                solid(() => {
                  (box(0.62, 2, 0.7, c, e * 0.42, 0, e * 0.12, 0, 32, { tx: 1.1 }), box(0.68, 0.35, 1, c, e * 0.42, 0, e * 0.12 + 0.15));
                });
              (solid(() => {
                (box(1.6, 1.7, 1, c, 0, 1.9, 0, 0, 32, { tx: 1.15 }),
                  box(1.2, 1.4, 0.5, c, 0, 2.2, -0.7),
                  box(0.7, 0.5, 0.2, b, 0, 2.5, 0.52));
              }),
                ball(0.68, c, 0, 4.25, 0, 8, 3),
                solid(() => box(0.85, 0.5, 0.2, DARK, 0, 4.05, 0.55)),
                solid(() => {
                  (rod(0.95, 3.4, 0, 1.35, 2.5, 0.5, 0.27, c, 5), rod(1.35, 2.5, 0.5, 1.2, 3.2, 1.1, 0.22, c, 5));
                }),
                chance(0.7)
                  ? solid(() => {
                      (rod(-0.95, 3.4, 0, -1.5, 4.4, 0.2, 0.27, c, 5),
                        rod(-1.5, 4.4, 0.2, -1.3, 5.6, 0.4, 0.22, c, 5),
                        ball(0.4, YELLOW, -1.3, 5.9, 0.4, 7, 2));
                    })
                  : lumps(3, 0.3, [c], -1, 0, 3.2, 0.3, 0.4),
                part(() => rod(1.2, 0, 1.2, 1.2, 5.4, 1.2, 0.1, b === BASALT ? BRONZE : DARK, 5), 0),
                solid(() =>
                  ext(
                    [
                      [0, 3.9],
                      [1.5, 4.1],
                      [1.4, 5],
                      [0, 5.2],
                    ],
                    0.12,
                    c,
                    1.25,
                    0,
                    1.2,
                    -0.5,
                  ),
                ));
            }));
        else if (s === 1) {
          (prism(6, 1, 1.5, 2.2, c, 0, y, 0),
            (y += 2.2),
            solid(() => {
              box(1.9, 1.3, 0.9, c, 0, y - 0.1, 0, 0, 32, { tx: 1.2, tz: 1.1 });
            }));
          for (let i = 0; i < 4; i++)
            solid(() => {
              let x = -0.82 + i * 0.55;
              (rod(x, y + 1, 0.1, x * 1.7, y + 2.3, 0.75, 0.26, c, 5),
                rod(x * 1.7, y + 2.3, 0.75, x * 1.35, y + 3.3, 0.35, 0.22, c, 5, 0.15));
            });
          solid(() => {
            (rod(-1, y + 0.4, -0.2, -1.7, y + 1.6, -0.7, 0.28, c, 5), rod(-1.7, y + 1.6, -0.7, -1.1, y + 2.5, -0.75, 0.24, c, 5));
          });
          let R = 1.25;
          for (let i = 0; i < 4; i++)
            solid(() =>
              lathe(arc(R, 1, 6, -PI7 / 2, PI7 / 2), 2, i % 2 ? OLD[1] : OLD[3], 0, y + 2.4, -0.05, {
                a0: (i * PI7) / 2,
                len: PI7 / 2,
                cap: !1,
              }),
            );
          tilt(0, y + 2.4, -0.05, 0.4, 0, 0.3, () =>
            part(() => cyl(R + 0.65, R + 0.65, 0.12, YELLOW, 0, 0, 0, 12, { cap: !1, back: 1 }), 0),
          );
        } else
          tilt(0, y + 0.9, 0, rnd2(-0.2, 0.2), r2() * 6, rnd2(-0.25, 0.25), () => {
            for (let i = 0; i < 6; i++) {
              let f2 = i === 0 || i === 5;
              solid(() => lathe(arc(2, 1.08, 4, -0.5, PI7 / 2), 2, c, 0, 0.4, 0, { a0: (i * PI7) / 3, len: PI7 / 3, cap: !1 }));
            }
            (solid(() => {
              for (let i = 0; i < 3; i++) tilt(0, 0.75, 0, 0, -0.55 + i * 0.55, 0, () => box(0.4, 1.25, 1.12, DARK, 2 * 0.93, 0, 0, 0, 0));
            }),
              box(0.5, 0.3, 3.1, b === c ? TRIM : YELLOW, 2 * 0.72, 2.05, 0, 0, 0));
            for (let e of [-1, 1]) tilt(0, 0.6, e * 2 * 0.98, (e * PI7) / 2, 0, 0, () => cyl(0.6, 0.7, 0.5, c, 0, 0, 0, 8));
            lathe(
              [
                [2 * 1.2, -0.6],
                [2 * 1.1, -0.1],
              ],
              9,
              b,
              0,
              0.1,
              0,
            );
          });
        (lumps(6, 2.8, [b, c], 0, 0), drift(3, 0, 2.8, r2() * 6, 0.7));
      },
      pump() {
        let c = pick2([YELLOW, ORANGE, RUST, TEAL]),
          s = sort(3) > 0;
        if ((box(5, 0.3, 3.4, OFF, 0, -0.1, 0), s)) {
          for (let e of [-1, 1])
            part(() => {
              (rod(-0.9, 0.2, e * 0.9, 0, 4, e * 0.35, 0.17, STEEL, 4), rod(0.9, 0.2, e * 0.9, 0, 4, e * 0.35, 0.17, STEEL, 4));
            }, 0);
          let n = rnd2(-0.22, 0.22);
          (tilt(0, 4.1, 0, 0, 0, n, () => {
            (box(4.6, 0.6, 0.55, c, 0, 0, 0, 0, 0),
              solid(() =>
                ext(
                  [
                    [1.9, -0.9],
                    [2.5, -1.2],
                    [3, -0.2],
                    [2.9, 0.9],
                    [2.2, 1.3],
                    [1.8, 0.7],
                  ],
                  0.7,
                  c,
                ),
              ),
              solid(() => {
                box(1.1, 1.1, 0.9, DARK, -2.1, -0.3, 0, 0, 0);
              }),
              box(0.8, 0.4, 0.9, DARK, 0, -0.2, 0, 0, 0));
          }),
            fine(() => rod(2.6, 3.4, 0, 2.6, 0.9, 0, 0.05, DARK, 3)),
            cyl(0.35, 0.45, 1, RED, 2.2, 0.1, 0, 7),
            solid(() => {
              (box(1.7, 1.2, 1.5, c, -1.9, 0.2, 0), box(1.2, 0.7, 1.2, METAL, -1.9, 1.4, 0));
            }));
          for (let e of [-1, 1])
            part(
              () =>
                tilt(-1.3, 1.8, e * 0.75, PI7 / 2, 0, 0, () => {
                  (cyl(0.85, 0.85, 0.22, STEEL, 0, -0.1, 0, 9, { under: 1 }), box(0.4, 0.3, 1.6, DARK, 0, -0.15, 0, 0.6, 0));
                }),
              0,
            );
          fine(() => {
            (rod(-1.6, 2.2, 0.85, -1.8, 4, 0.3, 0.08, METAL, 4), rod(-1.6, 2.2, -0.85, -1.8, 4, -0.3, 0.08, METAL, 4));
          });
        } else {
          let th = theme();
          (walls(3.4, 2.9, 2.8, { c: th.c, t: th.trim, win: 'sq', doors: [0], lit: 0.8 }, 0, 0.15, 0),
            barrel(1.5, 3.5, 3, th.roof, { k: 6, seg: 1.7, sy: 0.8, trim: th.trim }, 0, 0),
            part(
              () =>
                tilt(0, 1.6, -1.6, PI7 / 2, 0, 0, () => {
                  (cyl(1.2, 1.2, 0.2, c, 0, 0, 0, 10, { under: 1 }),
                    box(2.2, 0.24, 0.2, DARK, 0, 0, 0),
                    box(0.2, 0.24, 2.2, DARK, 0, 0, 0));
                }),
              0,
            ),
            vent(-1, 3.8, 0.5, 1.8),
            cyl(0.5, 0.5, 0.9, c, 1.2, 4, 0, 7));
        }
        (run2(
          [
            [2.3, 0.4, 0],
            [2.3, 0.4, 1.5],
            [-2.2, 0.4, 1.5],
          ],
          0.16,
          METAL,
        ),
          fine(() => {
            (cyl(0.35, 0.35, 0.08, RED, 0.6, 1, 1.5, 7), rod(0.6, 0.4, 1.5, 0.6, 1, 1.5, 0.06, DARK, 3));
          }),
          chance(0.7) && barrels(-1.8, 0.1, -1.3, 3),
          tank(1.4, 0, -1.2, 0.55, 0.8));
      },
      bunker() {
        let c = pick2([OFF, K.STONES[1], K.STONES[6], hex(10720392)]),
          k = [4, 6, 8][sort(3)],
          R = 4.5,
          h = rnd2(2.5, 3.1),
          ap = k === 4 ? 3.6 : R * cos8(PI7 / k),
          two = k > 4 && chance(0.4),
          st = pick2([RUST, TEAL, YELLOW]);
        (around(k, ap + 0.35, (x, z, ry, i) =>
          at(x, 0, z, ry, () => {
            let w = 2 * (ap + 0.35) * Math.tan(PI7 / k),
              gap = (i === 1 && k > 4) || (i === 0 && k === 4);
            for (let j = 0; j < (w > 4.5 ? 2 : 1); j++) {
              let m = w > 4.5 ? 2 : 1,
                pw = w / m,
                u = -w / 2 + pw * (j + 0.5);
              (solid(() => {
                let p = (a, b, e) => X(a, b, e),
                  t = (ap - 0.75) / (ap + 0.35),
                  l = u - pw / 2,
                  q = u + pw / 2,
                  c0 = chance(0.15) ? METAL : c;
                (quad(p(l, 0, 0), p(q, 0, 0), p(q * t, h, -1.1), p(l * t, h, -1.1), c0),
                  quad(p(l * t, h, -1.1), p(q * t, h, -1.1), p(q * t * 0.8, h, -1.9), p(l * t * 0.8, h, -1.9), c0));
              }),
                gap ||
                  solid(() => {
                    let s = 1.1 / h;
                    tilt(u * 0.88, h * 0.52, -0.5, -0.36, 0, 0, () => {
                      (box(pw * 0.62, 0.42, 0.5, INK, 0, 0, -0.05),
                        box(pw * 0.7, 0.24, 0.8, c, 0, 0.42, 0.05),
                        box(pw * 0.7, 0.2, 0.6, c, 0, -0.2, 0.02));
                    });
                  }));
            }
            gap
              ? door(0, TRIM, { w: 1.8, h: 2.2, leaf: st })
              : chance(0.4) &&
                part(() => {
                  for (let y2 = 0; y2 < 3; y2++)
                    for (let a = 0; a < 4 - y2; a++)
                      box(
                        0.85,
                        0.4,
                        0.6,
                        hex(a % 2 ? 13215612 : 12096618),
                        (a - (3 - y2) / 2) * 0.86,
                        y2 * 0.4,
                        0.4 - y2 * 0.06,
                        rnd2(-0.1, 0.1),
                        32,
                        { tx: 0.86, tz: 0.8 },
                      );
                }, 0);
          }),
        ),
          solid(() =>
            prism(k, (ap - 0.7) / cos8(PI7 / k), (ap - 0.5) / cos8(PI7 / k), 0.4, c, 0, h - 0.08, 0, PI7 / k, {
              top: c.map((v) => v * 0.85),
            }),
          ),
          fine(() => around(k, ap - 1.1, (x, z, ry) => box(1.6, 0.14, 0.3, st, x, h + 0.32, z, ry))));
        let y = h + 0.32;
        if (
          (two
            ? (prism(k, 1.7, 2.3, 1.2, c, 0.4, y, 0, PI7 / k),
              solid(() => around(k, 1.95, (x, z, ry) => box(1, 0.3, 0.3, INK, x + 0.4, y + 0.55, z, ry))),
              prism(k, 1.2, 1.9, 0.35, METAL, 0.4, y + 1.2, 0, PI7 / k),
              aerial(0.4, y + 1.5, 0, 2.4))
            : (solid(() => {
                (cyl(1.15, 1.4, 0.8, STEEL, 0.6, y, -0.4, 8), cyl(0.8, 0.9, 0.3, METAL, 0.6, y + 0.8, -0.4, 8));
              }),
              part(() => {
                (rod(0.6, y + 0.6, -0.4, 3, y + 1, -0.8, 0.15, DARK, 5), box(0.9, 0.6, 0.9, STEEL, 0.6, y + 0.5, -0.4));
              }, 0),
              part(() => {
                (cyl(0.6, 0.6, 0.25, DARK, -1.7, y, 1, 8), box(0.9, 0.1, 0.2, YELLOW, -1.7, y + 0.25, 1));
              }, 1),
              vent(-1.4, y, -1.4, 1)),
          chance(0.6))
        ) {
          let cl = pick2([hex(11897436), hex(9206354)]);
          solid(() => {
            for (let i = 0; i < 4; i++)
              tilt(-1.6 + i * 0.2, y + 0.7 + 0.2 * sin8(i * 2), -1.6 + i * 1.05, 0.12 * pick2([1, -1]), 0.2, 0.1, () =>
                box(3, 0.08, 1, i % 2 ? cl : cl.map((v) => v * 0.8), 0, 0, 0, 0, 0),
              );
          });
        }
        (around(4, ap + 0.5, (x, z, ry) => drift(rnd2(2, 4), x, z, ry, rnd2(0.8, 1.5)), 0.6), aerial(-2.2, y, 0.2, 3));
      },
      array() {
        let c = pick2([WHITE, OFF, hex(14469035)]),
          a = pick2([ORANGE, TEAL, RUST]),
          th = theme(),
          R = rnd2(4.6, 5.6),
          el = rnd2(0.55, 0.95),
          ry = pick2([-PI7 / 2, -PI7 / 2, 0, PI7 / 2]) + rnd2(-0.6, 0.6);
        if ((prism(8, 4.2, 4.4, 0.45, OFF, 0, -0.05, 0), sort(2)))
          (cyl(1.7, 2.3, 3.4, th.c, 0, 0.3, 0, 10, { cap: !1 }), cyl(2, 2, 0.35, th.trim, 0, 3.6, 0, 10));
        else {
          for (let i = 0; i < 4; i++) {
            let b = (i * PI7) / 2 + PI7 / 4;
            (part(() => rod(cos8(b) * 3.2, 0.3, sin8(b) * 3.2, cos8(b) * 1.2, 3.7, sin8(b) * 1.2, 0.24, a, 4), 0),
              fine(() => rod(cos8(b) * 3.2, 0.4, sin8(b) * 3.2, cos8(b + PI7 / 2) * 2, 2.2, sin8(b + PI7 / 2) * 2, 0.1, STEEL, 3)));
          }
          cyl(1.7, 1.7, 0.4, STEEL, 0, 3.6, 0, 10);
        }
        (tilt(0, 4, 0, 0, ry, 0, () => {
          for (let e of [-1, 1])
            solid(() =>
              ext(
                [
                  [-1, 0],
                  [1, 0],
                  [0.45, 2.6],
                  [-0.45, 2.6],
                ],
                0.4,
                a,
                0,
                0,
                e * 0,
                PI7 / 2,
                a,
              ),
            );
          (box(2.6, 0.7, 1.4, STEEL, 0, 0, -0.4),
            solid(() => box(1.8, 1, 1.4, METAL, 0, 0.6, -1.5)),
            tilt(0, 2.7, 0, el, 0, 0, () => {
              let pf = [
                [R * 0.12, 0.1],
                [R * 0.42, 0.32],
                [R * 0.74, R * 0.17],
                [R, R * 0.34],
              ];
              cyl(1, 1.2, 0.9, DARK, 0, -0.7, 0, 8);
              for (let i = 0; i < 12; i++)
                chance(0.07) ||
                  solid(() =>
                    lathe(pf, 1, METAL, 0, 0.2, 0, {
                      a0: (i / 12) * TAU3,
                      len: TAU3 / 12,
                      cap: !1,
                      back: 1,
                      cb: chance(0.1) ? a : i % 2 ? c : c.map((v) => v * 0.93),
                    }),
                  );
              for (let i = 0; i < 6; i++) {
                let b = (i / 6) * TAU3;
                fine(() => {
                  rod(cos8(b) * 0.9, -0.4, sin8(b) * 0.9, cos8(b) * R * 0.72, R * 0.17, sin8(b) * R * 0.72, 0.09, STEEL, 3);
                });
              }
              part(() => cyl(R * 1.01, R * 1.01, 0.2, a, 0, R * 0.34 + 0.1, 0, 12, { cap: !1, back: 1 }), 0);
              for (let i = 0; i < 3; i++) {
                let b = (i / 3) * TAU3 + 0.5;
                part(() => rod(cos8(b) * R * 0.7, R * 0.17, sin8(b) * R * 0.7, 0, R * 0.95, 0, 0.09, DARK, 3), 1);
              }
              solid(() => {
                (cyl(0.35, 0.6, 0.9, RED, 0, R * 0.86, 0, 7, { under: 1 }), cyl(0.2, 0.2, 0.8, DARK, 0, R * 0.95, 0, 5));
              });
            }));
        }),
          at(0, 0, 0, ry + rnd2(1.6, 3), () => {
            (walls(2.4, 2.5, 2, { c: th.c2, t: th.trim, win: 'sq', lit: 0.9, doors: [0] }, 0, 0.3, 3),
              box(2.7, 0.22, 2.3, th.roof, 0, 2.8, 3),
              ac(0, 3, 3));
          }));
        for (let i = 0; i < 3; i++) {
          let b = i * 1.7;
          part(() => {
            (box(1, 1.2, 0.8, i ? METAL : YELLOW, cos8(b) * 3.2, 0.3, sin8(b) * 3.2, b),
              box(0.3, 0.3, 0.9, LIT, cos8(b) * 3.2, 0.9, sin8(b) * 3.2, b));
          }, 1);
        }
      },
      shack() {
        let w = rnd2(3.6, 4.6),
          d = rnd2(3.2, 4),
          h = rnd2(2.5, 3.1),
          P2 = [RUST, METAL, TEAL, OFF, STEEL, EMBER, YELLOW, hex(11897436)];
        box(w + 0.6, 0.2, d + 0.6, TRIM, 0, -0.08, 0);
        for (let k = 0; k < 4; k++)
          SIDE(w, d, k, (l) => {
            let m2 = ri(2, 3);
            for (let i = 0; i < m2; i++) {
              let x = -l / 2 + (l / m2) * (i + 0.5),
                gap = k % 3 === 0 && i === 0;
              tilt(x, 0, 0, rnd2(-0.06, 0.04), 0, rnd2(-0.04, 0.04), () =>
                solid(() => {
                  if (gap)
                    (flatq(l / m2 - 0.3, h - 0.6, INK, 0, 0.1, -0.1),
                      box(l / m2, 0.4, 0.2, pick2(P2), 0, h - 0.4, 0),
                      box((l / m2) * 0.7, h - 0.6, 0.12, pick2(P2), (l / m2) * 0.35, 0.05, 0.5, 0.9, 0));
                  else if ((box(l / m2 + 0.1, h * rnd2(0.92, 1.1), 0.16, pick2(P2), 0, 0, 0), chance(0.35)))
                    flatq(0.8, 0.7, chance(0.7) ? LIT : INK, 0, h * 0.45, 0.15);
                  else if (chance(0.5))
                    for (let j = 0; j < 3; j++) box(0.1, h * 0.9, 0.1, DARK, (((j - 1) * l) / m2) * 0.3, 0.05, 0.12, 0, 40);
                }),
              );
            }
          });
        let m = 3,
          sl = rnd2(0.1, 0.24) * pick2([1, -1]);
        (tilt(0, h + 0.25, 0, sl, 0, 0, () => {
          for (let i = 0; i < m; i++)
            tilt(-w / 2 + (w / m) * (i + 0.5), 0.05 * i, rnd2(-0.25, 0.25), 0, rnd2(-0.08, 0.08), 0, () =>
              solid(() => {
                box(w / m + 0.25, 0.12, d + rnd2(0.5, 1.1), pick2(P2), 0, 0, 0);
                for (let u of [-0.3, 0.3]) box(0.1, 0.09, d, DARK, u, 0.12, 0);
              }),
            );
          (part(() => {
            for (let i = 0; i < 3; i++) cyl(0.5, 0.5, 0.3, DARK, rnd2(-1.3, 1.3), 0.15, rnd2(-1, 1), 7);
          }, 0),
            chance(0.6) && panels(0.6, 0.2, -0.4, 0, 1));
        }),
          vent(-w * 0.3, h + 0.2, d * 0.2, 1.8),
          chance(0.6) && aerial(w * 0.35, h, -d * 0.3, 2.6),
          chance(0.6) && at(0, 0, d / 2, 0, () => shade(rnd2(-0.5, 0.5), 0, 0.9, 2.6, 1.6, pick2(K.CLOTHS), 0, 2)),
          barrels(w / 2 + 0.2, 0, -0.8, 3),
          crates(-w / 2 - 0.2, 0, 0.8, 4),
          drift(3, 0, -d / 2, PI7),
          tank(w * 0.2, h + 0.5, 0, 0.5, 0.7));
      },
      turbine() {
        let H2 = rnd2(17, 23),
          B = rnd2(8, 10.5),
          c = pick2([WHITE, OFF]),
          a = pick2([ORANGE, RED, TEAL]),
          yaw = -PI7 / 2 + rnd2(-0.6, 0.6);
        prism(8, 1.9, 2.2, 0.6, OFF, 0, -0.05, 0);
        let m = 5;
        for (let i = 0; i < m; i++)
          cyl(0.8 - 0.09 * (i + 1), 0.8 - 0.09 * i, H2 / m, i === m - 1 ? a : chance(0.15) ? METAL : c, 0, 0.5 + (i * H2) / m, 0, 8, {
            cap: !1,
          });
        (solid(() =>
          at(0, 0.5, 0, yaw, () => {
            (box(1, 2, 0.3, TRIM, 0, 0, 0.7), flatq(0.7, 1.6, INK, 0, 0.1, 0.9));
          }),
        ),
          ladder(0, 0.75, H2 * 0.55, yaw + PI7 / 2),
          fine(() => cyl(1, 1, 0.12, STEEL, 0, H2 * 0.5, 0, 8, { under: 1 })),
          tilt(0, H2 + 0.5, 0, 0, yaw, 0, () => {
            (solid(() => {
              (box(1.5, 1.5, 3.6, c, 0, 0, -0.3, 0, 0, { tx: 0.8, tz: 0.9 }), box(1.3, 0.2, 1.4, a, 0, 1.5, -0.6));
            }),
              tilt(0, 0.75, 1.9, PI7 / 2, 0, 0, () =>
                lathe(
                  [
                    [0.75, -0.4],
                    [0.7, 0.2],
                    [0, 0.9],
                  ],
                  8,
                  a,
                  0,
                  0,
                  0,
                  { cap: !1 },
                ),
              ),
              fine(() => rod(0, 1.5, -1.6, 0, 2.6, -1.6, 0.06, DARK, 3)));
            let t = r2() * 2;
            for (let i = 0; i < 3; i++)
              tilt(0, 0.75, 2.1, 0, 0, t + (i * TAU3) / 3, () => {
                (solid(() =>
                  ext(
                    [
                      [-0.35, 0.5],
                      [0.35, 0.5],
                      [0.75, B * 0.24],
                      [-0.3, B * 0.24],
                    ],
                    0.26,
                    c,
                  ),
                ),
                  solid(() =>
                    ext(
                      [
                        [-0.3, B * 0.24],
                        [0.75, B * 0.24],
                        [0.5, B * 0.62],
                        [-0.2, B * 0.62],
                      ],
                      0.2,
                      c,
                    ),
                  ),
                  solid(() =>
                    ext(
                      [
                        [-0.2, B * 0.62],
                        [0.5, B * 0.62],
                        [0.16, B],
                        [-0.08, B],
                      ],
                      0.14,
                      i === 0 ? a : c,
                    ),
                  ),
                  fine(() => box(0.75, 0.4, 0.3, a, 0.1, B * 0.7, 0, 0, 0)));
              });
          }),
          part(() => {
            (box(1.2, 1.3, 0.9, METAL, 1.6, 0, 0.8), box(0.5, 0.3, 0.1, LIT, 1.6, 0.7, 1.3));
          }, 1),
          drift(2.6, 0, -1.8, PI7, 0.7));
      },
    },
    made = {},
    FOOT = {
      dome: 7,
      hall: 8,
      spire: 6,
      saucer: 5.5,
      hangar: 16,
      block: 10.5,
      house: 5,
      court: 12.5,
      tanks: 11.2,
      refinery: 12.5,
      green: 12.2,
      solar: 12.5,
      stack: 6.1,
      shuttle: 7.5,
      mast: 3.2,
      drill: 5,
      crane: 3.4,
      pipe: 7.8,
      wall: 6.1,
      rover: 2.6,
      tower: 6,
      market: 8.5,
      plant: 13,
      depot: 11,
      relic: 7,
      hulk: 15,
      statue: 3,
      pump: 2.6,
      bunker: 5,
      array: 4.5,
      shack: 3,
      turbine: 2.2,
    },
    HALF = {
      hangar: 7.5,
      block: 6,
      court: 6.5,
      tanks: 4.2,
      refinery: 6.5,
      green: 4.2,
      solar: 4.5,
      stack: 3.6,
      shuttle: 4.5,
      pipe: 1.8,
      wall: 1.6,
      market: 4.5,
      plant: 7,
      depot: 6,
      relic: 3,
      hulk: 6,
    },
    build = (kind, sd) => {
      (Y.seed(sd), (M[kind] || M.house)());
      let odd = { hulk: 1, shuttle: 1 }[kind];
      Y.mirror(!odd && sd % 2 ? -1 : 1, (sd >> 1) % 2 ? -1 : 1, kind === 'refinery' && sd % 2 ? -1.2 : 0);
    },
    wreck = (kind, sd) => {
      build(kind, sd);
      let { P: P2, C: C2, parts } = Y.raw(),
        ax = (FOOT[kind] || 5) * 0.7,
        az = (HALF[kind] || FOOT[kind] || 5) * 0.7,
        bx = 1,
        bz = 1;
      for (let i = 0; i < P2.length; i += 3) P2[i + 1] < 2.2 && ((bx = max9(bx, abs6(P2[i]))), (bz = max9(bz, abs6(P2[i + 2]))));
      let sx = min9(1, (ax * 0.9) / bx),
        sz = min9(1, (az * 0.92) / bz);
      Y.seed(sd + 77);
      let f1 = rnd2(0.5, 0.9),
        f2 = rnd2(0.5, 0.9),
        p1 = r2() * 6,
        p2 = r2() * 6,
        hx = rnd2(-0.5, 0.5) * ax,
        hz = rnd2(-0.4, 0.4) * az,
        cut = (x, z) => {
          let n = sin8(x * f1 + p1) * cos8(z * f2 + p2),
            m = sin8(x * 2.3 + z * 1.9 + p1) * 0.28,
            d = hypot6(x - hx, z - hz) / (min9(ax, az) + 1);
          return max9(0.16, min9(2.35, (0.75 + 1.15 * n + m) * min9(1.15, 0.25 + d) + 0.25));
        },
        loose = [],
        tris = 0;
      for (let [f3, c, sm2] of parts) {
        let lo = 1e9,
          hi = -1e9;
        for (let i = f3; i < f3 + c; i++) {
          let y = P2[i * 3 + 1];
          (y < lo && (lo = y), y > hi && (hi = y));
        }
        if (lo > 0.9 || sm2) {
          !sm2 && c < 240 && loose.push([f3, c]);
          continue;
        }
        if (hi < 0.6 && sm2) continue;
        let at0 = (n0) => {};
        part(
          () => {
            for (let i = f3; i < f3 + c; i += 3) {
              let p = [],
                cc = [],
                over = 0;
              for (let j = 0; j < 3; j++) {
                let q = (i + j) * 3,
                  x = P2[q] * sx,
                  y = P2[q + 1],
                  z = P2[q + 2] * sz,
                  h = cut(x, z);
                (y > h && ((over += y > h + 0.05 ? 1 : 0), (y = h)), p.push([x, y, z]), cc.push([C2[q], C2[q + 1], C2[q + 2]]));
              }
              let ux = p[1][0] - p[0][0],
                uy = p[1][1] - p[0][1],
                uz = p[1][2] - p[0][2],
                vx = p[2][0] - p[0][0],
                vy = p[2][1] - p[0][1],
                vz = p[2][2] - p[0][2],
                a = uy * vz - uz * vy,
                b = uz * vx - ux * vz,
                d = ux * vy - uy * vx,
                l = hypot6(a, b, d);
              if (l < 0.02 || (over === 3 && b / l < 0.5)) continue;
              let nn = [a / l, b / l, d / l],
                lit = cc[0][0] > 0.99 || cc[0][2] > 0.99;
              for (let q of cc) lit && ((q[0] = 0.05), (q[1] = 0.04), (q[2] = 0.05));
              let soot = over ? rnd2(0.3, 0.62) : rnd2(0.6, 0.95);
              (Y.put(p, [nn, nn, nn], cc, soot), tris++);
            }
          },
          hi < 0.7 ? 1 : 0,
        );
      }
      part(() => {
        let R = min9(ax, az) * rnd2(0.5, 0.7);
        plate(
          Array.from({ length: 9 }, (_, i) => {
            let a = (i / 9) * TAU3,
              q = R * rnd2(0.75, 1.1);
            return [hx * 0.6 + cos8(a) * q, hz * 0.6 + sin8(a) * q];
          }),
          0.14,
          CHAR,
          0,
          0.1,
          0,
          { s: 1 },
        );
      }, 0);
      let cols = [];
      for (let i = 0; i < 40 && parts.length; i++) {
        let [f3] = pick2(parts),
          q = f3 * 3;
        C2[q] < 0.98 && C2[q + 2] < 0.98 && cols.push([C2[q], C2[q + 1], C2[q + 2]]);
      }
      cols.length || cols.push(TRIM);
      let area = ax * az,
        k = round3(min9(46, 9 + area * 0.55));
      for (let i = 0; i < k; i++) {
        let a = r2() * TAU3,
          d = Math.pow(r2(), 0.7),
          s = rnd2(0.45, 1.25) * (1.15 - 0.4 * d);
        (Y.char(chance(0.4) ? rnd2(0.4, 0.85) : 0.06),
          lump(
            s * rnd2(1, 1.7),
            s * rnd2(0.6, 1),
            s,
            pick2(cols),
            cos8(a) * ax * 0.8 * d,
            (1 - d) * rnd2(0, 0.8) - 0.1,
            sin8(a) * az * 0.8 * d,
          ));
      }
      let drop = min9(loose.length, round3(min9(16, 5 + area * 0.16)));
      for (let i = 0; i < drop; i++) {
        let [f3, c] = loose.splice(floor5(r2() * loose.length), 1)[0],
          c0 = [0, 0, 0],
          m = [1e9, 1e9, 1e9],
          M1 = [-1e9, -1e9, -1e9];
        for (let j = f3; j < f3 + c; j++)
          for (let q = 0; q < 3; q++) {
            let v = P2[j * 3 + q];
            ((m[q] = min9(m[q], v)), (M1[q] = max9(M1[q], v)));
          }
        for (let q = 0; q < 3; q++) c0[q] = (m[q] + M1[q]) / 2;
        let big = max9(M1[0] - m[0], M1[1] - m[1], M1[2] - m[2]),
          sc = min9(1, 2.6 / big),
          a = r2() * TAU3,
          d = rnd2(0.1, 0.8),
          y = rnd2(0.2, 0.7),
          tone = chance(0.35) ? rnd2(0.22, 0.4) : rnd2(0.6, 0.95);
        part(
          () =>
            tilt(
              cos8(a) * max9(0, ax - 1.5) * d,
              y,
              sin8(a) * max9(0, az - 1.4) * d,
              rnd2(-0.6, 0.6) + (M1[1] - m[1] > 1.6 ? PI7 / 2 : 0),
              r2() * 6,
              rnd2(-0.6, 0.6),
              () => {
                for (let j = f3; j < f3 + c; j += 3) {
                  let p = [],
                    cc = [];
                  for (let e = 0; e < 3; e++) {
                    let q = (j + e) * 3,
                      v = X((P2[q] - c0[0]) * sc, (P2[q + 1] - c0[1]) * sc, (P2[q + 2] - c0[2]) * sc);
                    ((v[1] = min9(2.4, v[1])), p.push(v), cc.push([C2[q], C2[q + 1], C2[q + 2]]));
                  }
                  let ux = p[1][0] - p[0][0],
                    uy = p[1][1] - p[0][1],
                    uz = p[1][2] - p[0][2],
                    vx = p[2][0] - p[0][0],
                    vy = p[2][1] - p[0][1],
                    vz = p[2][2] - p[0][2],
                    a1 = uy * vz - uz * vy,
                    b1 = uz * vx - ux * vz,
                    d1 = ux * vy - uy * vx,
                    l = hypot6(a1, b1, d1);
                  if (l < 1e-4) continue;
                  let nn = [a1 / l, b1 / l, d1 / l];
                  if (cc[0][0] > 0.99 || cc[0][2] > 0.99) for (let q of cc) ((q[0] = 0.06), (q[1] = 0.05), (q[2] = 0.06));
                  Y.put(p, [nn, nn, nn], cc, tone);
                }
              },
            ),
          c > 60 ? 1 : null,
        );
      }
      Y.char(0.55);
      let steel = { dome: 1, hall: 0, house: 0, relic: 0, statue: 0, bunker: 0, court: 0, spire: 0 }[kind] ?? 1;
      for (let i = 0, n = steel ? ri(4, 7) : 2; i < n; i++) {
        let x = rnd2(-0.75, 0.75) * ax,
          z = rnd2(-0.7, 0.7) * az,
          a = r2() * 6,
          l = rnd2(0.7, 1.3);
        part(() => {
          (rod(x, 0, z, x + cos8(a) * l * 0.3, 1.2, z + sin8(a) * l * 0.3, 0.11, steel ? STEEL : RUST, 4),
            rod(
              x + cos8(a) * l * 0.3,
              1.2,
              z + sin8(a) * l * 0.3,
              x + cos8(a) * l,
              rnd2(1.5, 2.3),
              z + sin8(a) * l,
              0.09,
              steel ? RUST : STEEL,
              4,
            ));
        }, 1);
      }
      {
        let x = -hx * 0.8,
          z = -hz * 0.8,
          H2 = rnd2(3.4, 4.8),
          a = r2() * 6;
        ax > 3 &&
          part(() => {
            (rod(x, 0, z, x + cos8(a) * 0.3, H2 * 0.6, z + sin8(a) * 0.3, 0.2, steel ? STEEL : DEEP, 4, 0.15),
              rod(
                x + cos8(a) * 0.3,
                H2 * 0.6,
                z + sin8(a) * 0.3,
                x + cos8(a) * 1.1,
                H2,
                z + sin8(a) * 1.1,
                0.15,
                steel ? STEEL : DEEP,
                4,
                0.05,
              ));
          }, 0);
      }
      extra[kind]?.(ax, az, sd % 2 ? -1 : 1);
    },
    ribs = (R, x, z, y, n, c, sh, cut0 = 2.45) => {
      for (let i = 0; i < n; i++) {
        let a = r2() * 0.5 + (i / n) * TAU3 * 0.62,
          e1 = Math.asin(min9(1, cut0 / R)) * rnd2(0.7, 1);
        (part(() => {
          for (let b = 0; b < 3; b++) {
            let e = (b / 3) * e1,
              f2 = ((b + 1) / 3) * e1;
            rod(
              x + cos8(a) * R * cos8(e),
              y + R * sin8(e),
              z + sin8(a) * R * cos8(e),
              x + cos8(a) * R * cos8(f2),
              y + R * sin8(f2),
              z + sin8(a) * R * cos8(f2),
              0.14,
              c,
              4,
            );
          }
        }, 0),
          sh &&
            chance(0.7) &&
            solid(() =>
              lathe(arc(R * 0.98, 1, 2, 0, e1 * rnd2(0.5, 0.95)), 2, sh, x, y, z, {
                a0: a,
                len: (TAU3 * 0.62) / n,
                cap: !1,
                back: 1,
                cb: DEEP,
              }),
            ));
      }
    },
    extra = {
      dome(a) {
        ribs(a * 0.93, 0, 0, 0.1, 7, STEEL, OFF, 2.2);
      },
      green(a, b) {
        (ribs(b * 0.95, -a * 0.55, 0, 0.1, 5, OFF, PALE, 2.2), ribs(b * 0.95, a * 0.5, 0, 0.1, 4, OFF, PALE, 2.2));
      },
      saucer(a) {
        ribs(a * 0.9, 0, 0, 0.1, 5, STEEL, OFF, 1.8);
      },
      plant(a, b, m) {
        ribs(b * 0.8, -a * 0.46 * m, 0, 0.1, 7, STEEL, OFF, 2.3);
      },
      array(a) {
        solid(() =>
          tilt(0.3, 0.7, 0, 0.5, 1, 0.3, () =>
            lathe(
              [
                [0.4, 0],
                [1.5, 0.3],
                [2.6, 0.9],
              ],
              9,
              METAL,
              0,
              0,
              0,
              { len: 4.4, cap: !1, back: 1, cb: OFF },
            ),
          ),
        );
      },
      hangar(a, b) {
        for (let i = 0; i < 5; i++) {
          let x = -a * 0.85 + i * a * 0.42;
          part(() => {
            let e = chance(0.5) ? 1 : -1,
              p = [x, 0, e * b * 0.84];
            for (let j = 1; j < 4; j++) {
              let g = j * 0.24,
                q = [x + rnd2(-0.2, 0.2), min9(2.4, b * sin8(g) * 0.75), e * b * 0.84 * cos8(g)];
              (rod(...p, ...q, 0.2, i % 2 ? RUST : STEEL, 4), (p = q));
            }
          }, 0);
        }
      },
      hulk(a, b) {
        for (let i = 0; i < 7; i++) {
          let x = -a * 0.85 + i * a * 0.27 + rnd2(-0.5, 0.5);
          part(() => {
            for (let e of [-1, 1]) {
              if (chance(0.4)) continue;
              let p = [x, 0, e * b * 0.84];
              for (let j = 1; j < 4; j++) {
                let g = j * 0.24,
                  q = [x, min9(2.4, b * sin8(g) * 0.9), e * b * 0.84 * cos8(g)];
                (rod(...p, ...q, 0.17, i % 2 ? DARK : STEEL, 4), (p = q));
              }
            }
          }, 0);
        }
      },
      turbine() {
        tilt(0.1, 0.5, 0, 0.1, 1, 0, () => {});
      },
    };
  return {
    make(kind, sd) {
      return ((made[kind] ?? (made[kind] = new Set())).add(sd ?? 0), build(kind, sd ?? 1), Y.take());
    },
    ruin(kind, sd = 1) {
      let s = sd,
        m = made[kind];
      if (m && !m.has(s)) {
        for (let v of m)
          if ((v - s) % 1009 === 0) {
            s = v;
            break;
          }
      }
      return (Y.seed(s), wreck(kind, s), Y.take());
    },
    prop() {
      Y.seed((seed += 7));
      let k = ri(0, 6);
      if (k === 0)
        (box(2.5, 1.9, 2.1, pick2([RUST, TEAL, OFF, YELLOW]), 0, 0, 0, r2()),
          box(2.6, 0.16, 2.2, TRIM, 0, 1.85, 0, r2() * 0.2),
          box(1.5, 1.2, 1.4, pick2([OFF, ORANGE]), 2, 0, 0.7, 0.5),
          crates(-1.6, 0, 1.2, 3));
      else if (k === 1)
        (solid(() => {
          (barrels(-0.8, 0.1, -0.4, 4), barrels(-0.3, 1.25, -0.2, 2));
        }),
          fine(() => box(3.4, 0.18, 2.6, TRIM, 0, -0.05, 0)));
      else if (k === 2)
        for (let i = -1; i <= 1; i++)
          at(i * 2.2, 0, rnd2(-0.15, 0.15), rnd2(-0.12, 0.12), () => {
            (solid(() => {
              (box(2, 0.5, 1.6, OFF, 0, 0, 0, 0, 32, { tz: 0.8 }), box(2, 1.2, 1.28, i ? WHITE : OFF, 0, 0.5, 0, 0, 32, { tz: 0.42 }));
            }),
              fine(() => {
                for (let j = 0; j < 3; j++) box(0.36, 0.3, 1.34, j % 2 ? DARK : YELLOW, -0.65 + j * 0.65, 0.7, 0, 0, 48, { tz: 0.8 });
              }));
          });
      else if (k === 3) {
        part(() => {
          for (let y = 0; y < 3; y++)
            for (let i = 0; i < 4 - y; i++)
              rod(
                -2.2,
                0.35 + y * 0.6,
                (i - (3 - y) / 2) * 0.72,
                2.2 + rnd2(-0.3, 0.3),
                0.35 + y * 0.6,
                (i - (3 - y) / 2) * 0.72,
                0.33,
                pick2([METAL, RUST]),
                6,
                0.33,
                !0,
              );
        }, 0);
        for (let x of [-1.5, 1.5]) box(0.2, 1.5, 3, STEEL, x, 0, 0);
      } else if (k === 4)
        solid(() => {
          for (let y = 0; y < 4; y++)
            for (let i = 0; i < 5 - y; i++)
              box(
                0.85,
                0.42,
                1.4 - y * 0.2,
                hex([13215612, 12096618, 14137742][(i + y) % 3]),
                (i - (4 - y) / 2) * 0.86,
                y * 0.42,
                rnd2(-0.06, 0.06),
                rnd2(-0.1, 0.1),
                32,
                { tx: 0.85, tz: 0.85 },
              );
        });
      else if (k === 5) {
        (solid(() => {
          box(2.6, 0.25, 1.7, STEEL, 0, 0.7, 0);
          for (let s of [-1, 1]) box(2.6, 0.7, 0.12, pick2(K.PAINTS), 0, 0.95, s * 0.8);
        }),
          part(() => {
            for (let i = 0; i < 4; i++) lump(0.9, 0.8, 0.9, pick2(OLD), -0.9 + i * 0.6, 0.9, 0);
          }, 0));
        for (let x of [-0.8, 0.8])
          for (let s of [-1, 1]) tilt(x, 0.5, s * 0.9, PI7 / 2, 0, 0, () => cyl(0.5, 0.5, 0.3, DARK, 0, -0.15, 0, 7, { under: 1 }));
        fine(() => rod(1.3, 0.8, 0, 2.6, 0.5, 0, 0.07, DARK, 4));
      } else
        (crates(0, 0, 0, 5),
          crates(1.4, 0, 0.6, 3),
          solid(() =>
            ext(
              [
                [-1.5, 0],
                [1.4, 0],
                [1, 1.5],
                [-0.7, 1.9],
              ],
              2,
              pick2(K.CLOTHS),
              -1,
              0,
              -0.4,
            ),
          ));
      return Y.take();
    },
    lamp() {
      Y.seed((seed += 7));
      let l = rnd2(-0.05, 0.05),
        two = chance(0.3);
      return (
        tilt(0, 0, 0, l, 0, l, () => {
          (cyl(0.3, 0.42, 0.45, OFF, 0, -0.05, 0, 6), solid(() => rod(0, 0.3, 0, 0, 5.7, 0, 0.13, DARK, 4, 0.09)));
          for (let s of two ? [1, -1] : [1])
            solid(() => {
              (rod(0, 5.5, 0, s * 1.4, 5.9, 0, 0.08, DARK, 4),
                box(1, 0.2, 0.46, DARK, s * 1.6, 5.85, 0),
                box(0.8, 0.1, 0.36, LIT, s * 1.6, 5.76, 0, 0, 16));
            });
          chance(0.3) && at(0, 0, 0.1, 0, () => banner(0, 4.8, 1.8, pick2(K.CLOTHS), 0.8));
        }),
        Y.take()
      );
    },
    rail(L) {
      let c = K.ROOFS[0];
      (box(2.2, 0.8, 3.4, OFF, 0, -0.3, 0),
        prism(6, 0.75, 1.15, 3.4, OFF, 0, 0.4, 0),
        prism(6, 0.95, 0.7, 2.6, OFF, 0, 3.8, 0),
        solid(() => cyl(0.86, 0.86, 0.3, TRIM, 0, 3.6, 0, 6)),
        box(1.7, 0.75, 4, TRIM, 0, 6.4, 0, 0, 0, { tz: 0.7 }));
      let k = max9(2, round3(L / 6));
      for (let i = 0; i < k; i++)
        solid(() => {
          (box(L / k - 0.06, 0.95, 1.4, i % 2 ? c : OFF, (L / k) * (i + 0.5), 7.1, 0, 0, 0, { tz: 0.8 }),
            box(L / k, 0.2, 1.9, STEEL, (L / k) * (i + 0.5), 8.05, 0, 0, 0));
        });
      return (
        fine(() => {
          for (let s of [-1, 1]) box(L, 0.14, 0.12, LIT, L / 2, 7.5, s * 0.78, 0, 32);
          for (let x = 1.5; x < L; x += 3) box(0.25, 0.5, 1.7, DARK, x, 7.3, 0);
        }),
        Y.take()
      );
    },
    train() {
      let a = ORANGE;
      for (let i = 0; i < 3; i++) {
        let x = i * 9.4 - 9.4;
        box(8.8, 0.5, 2.2, DARK, x, 8.3, 0, 0, 0);
        for (let j = 0; j < 3; j++)
          solid(() => {
            let u = x - 2.93 + j * 2.93;
            box(2.9, 1.7, 2.7, i === 1 && j === 1 ? a : WHITE, u, 8.7, 0, 0, 32, { tz: 0.96 });
            for (let s of [0, PI7]) at(u, 9.25, s ? -1.33 : 1.33, s, () => flatq(2.3, 0.75, (i + j) % 3 ? LIT : INK, 0, 0, 0.05));
          });
        barrel(1.3, 8.8, 10.4, OFF, { k: 6, seg: 2.9, sy: 0.55, trim: a, rw: 0.12, ends: 0 }, x, 0);
        for (let s of [-1, 1]) box(8.8, 0.22, 0.1, a, x, 8.85, s * 1.4, 0, 0);
        (box(0.7, 1.6, 1.8, DARK, x + 4.7, 8.7, 0),
          i % 2
            ? ac(x, 11, 0)
            : part(() => {
                (box(2.4, 0.35, 1.4, METAL, x, 11, 0), box(0.2, 1, 0.2, DARK, x - 1.8, 11, 0), box(0.2, 0.1, 1.8, DARK, x - 1.8, 12, 0));
              }, 0));
      }
      for (let s of [-1, 1])
        (part(
          () =>
            tilt(s * 13.8, 9.4, 0, 0, 0, (-s * PI7) / 2, () =>
              lathe(
                [
                  [1.35, 0],
                  [1.25, 0.9],
                  [0.8, 1.7],
                  [0.1, 2.1],
                ],
                8,
                WHITE,
                0,
                0,
                0,
                { cap: !1 },
              ),
            ),
          0,
        ),
          solid(() => box(0.9, 0.7, 1.7, INK, s * 14.7, 9.7, 0, 0, 0)),
          part(() => box(0.3, 0.2, 1.2, LIT, s * 15.6, 9, 0, 0, 0), 1));
      return Y.take();
    },
    beacon() {
      Y.seed(4242);
      let RD = hex(10110514),
        RD2 = hex(12083263),
        BK2 = hex(3813694),
        oct = (R, a = PI7 / 8) => Array.from({ length: 8 }, (_, i) => [cos8((i * PI7) / 4 + a) * R, sin8((i * PI7) / 4 + a) * R]);
      plate(oct(9.4), 0.5, OFF, 0, -0.1, 0);
      let y = 0.35;
      [
        [8.3, 1.5],
        [6.9, 1.7],
        [5.4, 1.9],
        [3.9, 2.1],
      ].forEach(([R, h], t) => {
        let ap = R * cos8(PI7 / 8),
          w = 2 * R * sin8(PI7 / 8);
        (around(8, ap, (x, z, ry, i) =>
          at(x, y, z, ry, () => {
            let diag = i % 2;
            (solid(() => {
              if ((box(w, h, 0.9, t % 2 ? RD2 : RD, 0, 0, -0.45, 0, 40, { tz: 0.7, oz: -0.13 }), diag))
                box(w * 0.56, h * 0.22, 0.14, LIT, 0, h * 0.4, 0, 0, 40);
              else for (let s of [-1, 1]) box(0.2, h * 0.5, 0.14, LIT, s * w * 0.27, h * 0.22, 0, 0, 40);
            }),
              solid(() => box(w + 0.1, 0.3, 0.5, BK2, 0, h - 0.12, -0.18, 0, 40)),
              fine(() => {
                for (let s of [-1, 1]) box(0.34, h + 0.35, 0.5, BK2, s * w * 0.44, 0, 0.05, 0, 40);
                box(w * 0.3, h * 0.55, 0.2, DEEP, 0, h * 0.18, diag ? -0.3 : 0, 0, 40);
              }),
              t < 3 &&
                diag &&
                part(() => {
                  (box(1.1, 0.7, 0.8, BK2, 0, h + 0.2, -0.7), box(0.6, 0.45, 0.3, LIT, 0, h + 0.35, -0.2, 0, 40));
                }, 0));
          }),
        ),
          solid(() => plate(oct(R * 0.97), 0.12, t % 2 ? hex(13142627) : hex(14462596), 0, y + h - 0.02, 0)),
          (y += h + 0.1));
      });
      for (let k = 0; k < 4; k++)
        at(0, 0, 0, (k * PI7) / 2, () => {
          for (let i = 0; i < 9; i++) {
            let u = i / 9;
            box(2.6 - u * 0.9, (i + 1) * 0.62, 0.62, i % 2 ? OFF : hex(14266509), 0, 0.1, 9.1 - i * 0.6, 0, 40);
          }
          for (let s of [-1, 1])
            (solid(() => {
              for (let i = 0; i < 3; i++) box(0.6, 1.4 + i * 1.75, 1.95, BK2, s * (1.75 - i * 0.22), 0.1, 8.6 - i * 1.85);
            }),
              part(() => {
                (cyl(0.42, 0.55, 0.5, BK2, s * 1.75, 1.5, 9.1, 6),
                  lathe(
                    [
                      [0.32, 0],
                      [0.45, 0.35],
                      [0, 1.1],
                    ],
                    6,
                    LIT,
                    s * 1.75,
                    2,
                    9.1,
                    { cap: !1 },
                  ));
              }, 0));
        });
      for (let k = 0; k < 4; k++)
        at(0, 0, 0, (k * PI7) / 2 + PI7 / 4, () => {
          let pt = (u) => {
              let a = u * 1.9;
              return [8.7 - 6.9 * Math.pow(u, 1.9) + 1.5 * sin8(u * PI7), 0.2 + u * 20.5];
            },
            wd = (u) => 2.1 * (1 - u) + 0.28,
            th = (u) => 1.5 * (1 - u) + 0.22;
          for (let i = 0; i < 8; i++) {
            let u = i / 8,
              v = (i + 1) / 8,
              [z0, y0] = pt(u),
              [z1, y1] = pt(v),
              a = wd(u) / 2,
              b = wd(v) / 2,
              c = th(u),
              d = th(v),
              g = 0.05,
              Y1 = y1 - g;
            (solid(() => {
              let col = i % 3 === 1 ? hex(4930889) : BK2,
                A = X(-a, y0, z0 + c / 2),
                B = X(a, y0, z0 + c / 2),
                C1 = X(b, Y1, z1 + d / 2),
                D2 = X(-b, Y1, z1 + d / 2),
                E = X(-a, y0, z0 - c / 2),
                F3 = X(a, y0, z0 - c / 2),
                G2 = X(b, Y1, z1 - d / 2),
                H2 = X(-b, Y1, z1 - d / 2);
              if (
                (quad(A, B, C1, D2, col),
                quad(F3, E, H2, G2, col),
                quad(B, F3, G2, C1, col),
                quad(E, A, D2, H2, col),
                quad(D2, C1, G2, H2, col),
                i > 0)
              ) {
                let q = [
                  [-0.16, y0 + 0.25, z0 + c / 2 + 0.07],
                  [0.16, y0 + 0.25, z0 + c / 2 + 0.07],
                  [0.16, Y1 - 0.1, z1 + d / 2 + 0.07],
                  [-0.16, Y1 - 0.1, z1 + d / 2 + 0.07],
                ].map((p) => X(...p));
                quad(...q, LIT);
                let q2 = [
                  [0.16, y0 + 0.25, z0 - c / 2 - 0.07],
                  [-0.16, y0 + 0.25, z0 - c / 2 - 0.07],
                  [-0.16, Y1 - 0.1, z1 - d / 2 - 0.07],
                  [0.16, Y1 - 0.1, z1 - d / 2 - 0.07],
                ].map((p) => X(...p));
                quad(...q2, LIT);
              }
            }),
              i < 5 &&
                fine(() => {
                  for (let s of [-1, 1]) box(0.22, (y1 - y0) * 0.7, c * 0.6, RD2, s * (a + 0.02), y0 + 0.3, z0 - (z0 - z1) * 0.4);
                  box(wd(u) + 0.35, 0.2, c + 0.35, STEEL, 0, y0, z0, 0, 0);
                }));
          }
          let [z, yy] = pt(1);
          (part(() => {
            ball(0.42, RED, 0, yy + 0.3, z, 7, 3);
          }, 0),
            lump(3.2, 1.1, 3, RD, 0, -0.1, 8.7, 0),
            fine(() => box(2.6, 0.5, 2.4, BK2, 0, 0.9, 8.7)));
        });
      (prism(8, 1.5, 2.6, 1.6, BK2, 0, y, 0, PI7 / 8),
        solid(() => around(8, 2, (x, z, ry) => box(0.4, 0.9, 0.3, LIT, x, y + 0.4, z, ry))),
        (y += 1.6));
      let cy2 = y + 3.4;
      (solid(() => cyl(0.5, 0.75, 1.6, LIT, 0, y, 0, 8)),
        solid(() => {
          lathe(
            [
              [0, -2.3],
              [1.5, -0.4],
              [1.5, 0.5],
              [0, 2.9],
            ],
            8,
            LIT,
            0,
            cy2,
            0,
            { flat: 1, cap: !1 },
          );
        }),
        around(
          4,
          1.75,
          (x, z) =>
            part(() => {
              (rod(x * 0.8, y, z * 0.8, x * 1.15, cy2, z * 1.15, 0.13, BK2, 4),
                rod(x * 1.15, cy2, z * 1.15, x * 0.2, cy2 + 3.2, z * 0.2, 0.13, BK2, 4, 0.07));
            }, 0),
          PI7 / 4,
        ));
      for (let [R, rx, rz, c] of [
        [3.3, 0.32, 0.12, RED],
        [2.6, -0.5, 0.5, BRONZE],
      ])
        tilt(0, cy2, 0, rx, 0, rz, () => {
          for (let i = 0; i < 8; i++)
            solid(() => {
              let o = { a0: (i * PI7) / 4 + 0.04, len: PI7 / 4 - 0.08, cap: !1 };
              lathe(
                [
                  [R - 0.22, -0.18],
                  [R + 0.16, -0.18],
                  [R + 0.16, 0.18],
                  [R - 0.22, 0.18],
                  [R - 0.22, -0.18],
                ],
                2,
                i % 4 ? c : LIT,
                0,
                0,
                0,
                o,
              );
            });
        });
      return (
        part(() => {
          rod(0, cy2 + 2.7, 0, 0, cy2 + 11, 0, 0.2, BK2, 5, 0.06);
          for (let [u, w] of [
            [4.5, 1.3],
            [6.2, 0.9],
            [7.6, 0.6],
          ])
            (box(w * 2, 0.12, 0.12, BK2, 0, cy2 + u, 0), box(0.12, 0.12, w * 2, BK2, 0, cy2 + u, 0));
        }, 0),
        ball(0.4, RED, 0, cy2 + 11.2, 0, 7, 3),
        dish(3.2, y - 5, 3.2, 1.1, 0.8),
        dish(-3.2, y - 5, -3, 0.9, 3.6),
        Y.take()
      );
    },
  };
}
