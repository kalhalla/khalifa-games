var KIND2 = KIND;
var MARGIN = 20,
  SIZE = 3600,
  PX = SIZE / (F.W + MARGIN * 2),
  { sin: sin9, cos: cos9, abs: abs7, min: min10, max: max10, hypot: hypot7, atan2: atan24, floor: floor6, round: round4, PI: PI8 } = Math,
  TAU4 = PI8 * 2,
  spots = {};
function spot(col) {
  if (spots[col]) return spots[col];
  let s = document.createElement('canvas');
  s.width = s.height = 64;
  let c = s.getContext('2d'),
    g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  return (
    g.addColorStop(0, `rgba(${col},1)`),
    g.addColorStop(0.45, `rgba(${col},.62)`),
    g.addColorStop(1, `rgba(${col},0)`),
    (c.fillStyle = g),
    c.fillRect(0, 0, 64, 64),
    (spots[col] = s)
  );
}
function paintGround(P2, flip, canvas = document.createElement('canvas')) {
  let W = (canvas.width = SIZE),
    H2 = (canvas.height = round4((F.H + MARGIN * 2) * PX)),
    c = canvas.getContext('2d'),
    s = flip ? -1 : 1,
    look2 = P2.look || { dune: 0.6, dir: 0.3, wash: [0.7, 0.45, 0.32], stone: 0.8 },
    q = P2.rocks.reduce((a, m) => (a * 31 + m[0] * 7 + m[1]) | 0, 17) >>> 0,
    r2 = () => (q = (Math.imul(q, 1664525) + 1013904223) >>> 0) / 4294967296,
    pick2 = (a) => a[floor6(r2() * a.length)];
  (c.setTransform(1, 0, 0, 1, 0, 0),
    (c.globalAlpha = 1),
    (c.globalCompositeOperation = 'source-over'),
    c.clearRect(0, 0, W, H2),
    c.setTransform(PX, 0, 0, PX * s, (F.W / 2 + MARGIN) * PX, H2 / 2),
    (c.lineCap = 'round'),
    (c.lineJoin = 'round'));
  let tab2 = Array.from({ length: 512 }, () => r2() * 2 - 1),
    wob = (t) => {
      let i = floor6(t),
        f2 = t - i,
        u = f2 * f2 * (3 - 2 * f2);
      return tab2[i & 511] * (1 - u) + tab2[(i + 1) & 511] * u;
    },
    rocks = MESAS.map((m) => [m[0], m[1] * s, m[2], m[3]]),
    clearAt = (x, y, d) =>
      rocks.every((m) => {
        let a = m[0] - x,
          b = m[1] - y,
          l = m[2] + d;
        return a * a + b * b > l * l;
      }),
    soft = (col, x, y, w, h, ang, al) => {
      (c.save(), c.translate(x, y), c.rotate(ang), (c.globalAlpha = al), c.drawImage(spot(col), -w, -h, w * 2, h * 2), c.restore());
    },
    path = (R, off = 0) => {
      c.beginPath();
      for (let i = 0; i < R.length; i++) {
        let a = R[max10(0, i - 1)],
          b = R[min10(R.length - 1, i + 1)],
          l = hypot7(b[0] - a[0], b[1] - a[1]) || 1,
          x = R[i][0] - ((b[1] - a[1]) / l) * off,
          y = R[i][1] + ((b[0] - a[0]) / l) * off;
        i ? c.lineTo(x, y) : c.moveTo(x, y);
      }
    },
    line = (R, w, col, off = 0, dash) => {
      (path(R, off), (c.lineWidth = w), (c.strokeStyle = col), dash && c.setLineDash(dash), c.stroke(), dash && c.setLineDash([]));
    },
    worn = (R, w, col, off, keep, run2 = 5) => {
      let k0 = r2() * 400,
        on = [],
        go = () => {
          (on.length > 2 && line(on, w, col), (on = []));
        };
      for (let i = 0; i < R.length; i++) {
        let a = R[max10(0, i - 1)],
          b = R[min10(R.length - 1, i + 1)],
          l = hypot7(b[0] - a[0], b[1] - a[1]) || 1;
        wob(k0 + i / run2) * 0.5 + 0.5 < keep ? on.push([R[i][0] - ((b[1] - a[1]) / l) * off, R[i][1] + ((b[0] - a[0]) / l) * off]) : go();
      }
      go();
    },
    ribbon = (R, w, rag, bite, col, tail = 0) => {
      let A = [],
        B2 = [],
        k0 = r2() * 500,
        n = R.length;
      for (let i = 0; i < R.length; i++) {
        let a = R[max10(0, i - 1)],
          b = R[min10(R.length - 1, i + 1)],
          l = hypot7(b[0] - a[0], b[1] - a[1]) || 1,
          nx = -(b[1] - a[1]) / l,
          ny = (b[0] - a[0]) / l,
          t = tail ? min10(1, 0.25 + min10(i, n - 1 - i) / tail) : 1;
        for (let [L, g, z] of [
          [A, 1, 0],
          [B2, -1, 91],
        ]) {
          let o =
            (w / 2) * t +
            rag * (0.55 * wob(k0 + z + i * 0.19) + 0.45 * wob(k0 + z + i * 0.83)) -
            bite * max10(0, wob(k0 + z + i * 0.31) - 0.45) * 1.9;
          L.push([R[i][0] + nx * o * g, R[i][1] + ny * o * g]);
        }
      }
      (c.beginPath(), A.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))));
      for (let i = B2.length - 1; i >= 0; i--) c.lineTo(B2[i][0], B2[i][1]);
      (c.closePath(), (c.fillStyle = col), c.fill());
    },
    blob = (x, y, R, ry, ang, rag, n = 14, add) => {
      add || c.beginPath();
      let k0 = r2() * 400,
        ca = cos9(ang),
        sa = sin9(ang);
      for (let i = 0; i <= n; i++) {
        let a = ((i % n) / n) * TAU4,
          d = 1 + rag * wob(k0 + (i % n) * 1.3),
          u = cos9(a) * R * d,
          v = sin9(a) * ry * d,
          X = x + u * ca - v * sa,
          Y = y + u * sa + v * ca;
        i ? c.lineTo(X, Y) : c.moveTo(X, Y);
      }
      c.closePath();
    },
    crack = (x, y, a, n, st, w, col) => {
      (c.beginPath(), c.moveTo(x, y));
      for (let i = 0; i < n; i++)
        ((a += (r2() - 0.5) * 1.5), (x += cos9(a) * st * (0.5 + r2())), (y += sin9(a) * st * (0.5 + r2())), c.lineTo(x, y));
      ((c.lineWidth = w), (c.strokeStyle = col), c.stroke());
    },
    paving = (x, y, w, h, ang, size2, keep, tone = 0) => {
      (c.save(), c.translate(x, y), c.rotate(ang));
      let nx = max10(1, round4(w / size2)),
        ny = max10(1, round4(h / size2)),
        g = [];
      for (let j = 0; j <= ny; j++)
        for (let i = 0; i <= nx; i++)
          g.push([(i / nx - 0.5) * w + (r2() - 0.5) * size2 * 0.34, (j / ny - 0.5) * h + (r2() - 0.5) * size2 * 0.34]);
      let lots = [[], [], [], []];
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          if (r2() > keep(((i + 0.5) / nx) * 2 - 1, ((j + 0.5) / ny) * 2 - 1)) continue;
          let k = j * (nx + 1) + i;
          lots[floor6(r2() * 4)].push([g[k], g[k + 1], g[k + nx + 2], g[k + nx + 1]]);
        }
      (lots.forEach((L, t) => {
        c.beginPath();
        for (let Q of L) {
          let cut = r2() < 0.4 ? floor6(r2() * 4) : -1,
            e = 0.2 + r2() * 0.3,
            on = 0,
            to = (X, Y) => (on++ ? c.lineTo(X, Y) : c.moveTo(X, Y));
          (Q.forEach((p, i) => {
            if (i !== cut) return to(p[0], p[1]);
            for (let o of [Q[(i + 3) % 4], Q[(i + 1) % 4]]) to(p[0] + (o[0] - p[0]) * e, p[1] + (o[1] - p[1]) * e);
          }),
            c.closePath());
        }
        ((c.fillStyle = (
          tone
            ? ['rgba(148,124,114,.92)', 'rgba(136,112,104,.94)', 'rgba(158,133,120,.9)', 'rgba(126,104,98,.94)']
            : ['rgba(186,154,132,.8)', 'rgba(172,140,120,.82)', 'rgba(200,168,143,.74)', 'rgba(158,128,111,.8)']
        )[t]),
          c.fill(),
          (c.lineWidth = 0.17),
          (c.strokeStyle = 'rgba(84,58,52,.55)'),
          c.stroke());
      }),
        c.restore());
    },
    wash = look2.wash.map((v) => round4(v * 255)).join();
  for (let i = 0; i < 50; i++) {
    let x = (r2() - 0.5) * (F.W + 30),
      e = r2() < 0.6,
      y = e ? (r2() < 0.5 ? -1 : 1) * (F.H * 0.31 + r2() * 46) : (r2() - 0.5) * F.H * 0.69;
    soft(wash, x, y, 16 + r2() * 34, 7 + r2() * 15, look2.dir + (r2() - 0.5) * 0.9, 0.3 + r2() * 0.36);
  }
  for (let i = 0; i < 20; i++)
    soft(
      '255,238,206',
      (r2() - 0.5) * F.W,
      (r2() - 0.5) * F.H,
      12 + r2() * 26,
      5 + r2() * 9,
      look2.dir + (r2() - 0.5) * 0.7,
      0.2 + r2() * 0.22,
    );
  {
    let across = look2.dir + PI8 / 2;
    for (let i = 0; i < 66 + 130 * look2.dune; i++) {
      let x = (r2() - 0.5) * (F.W + 20),
        y = (r2() - 0.5) * (F.H + 20),
        n = 4 + floor6(r2() * 7),
        L = 5 + r2() * 12,
        gap = 1 + r2() * 0.7,
        k0 = r2() * 300;
      if (clearAt(x, y, 2))
        for (let j = 0; j < n; j++) {
          let l = L * (0.5 + 0.5 * sin9(((j + 0.7) / n) * PI8)),
            bx = x + cos9(look2.dir) * j * gap,
            by = y + sin9(look2.dir) * j * gap;
          for (let [o, col, w] of [
            [0, 'rgba(140,80,50,.32)', 0.36],
            [0.38, 'rgba(255,242,216,.42)', 0.32],
          ]) {
            c.beginPath();
            for (let t = 0; t <= 8; t++) {
              let u = (t / 8 - 0.5) * l,
                z = wob(k0 + u * 0.16 + j * 0.12) * 1.7 + o,
                X = bx + cos9(across) * u + cos9(look2.dir) * z,
                Y = by + sin9(across) * u + sin9(look2.dir) * z;
              t ? c.lineTo(X, Y) : c.moveTo(X, Y);
            }
            ((c.lineWidth = w), (c.strokeStyle = col), c.stroke());
          }
        }
    }
  }
  let stone = (x, y, w) => {
      ((c.fillStyle = 'rgba(92,50,40,.5)'),
        c.fillRect(x - w * 0.3, y - w * 0.2, w * 1.5, w * 1.2),
        (c.fillStyle = r2() < 0.5 ? 'rgba(176,112,76,.95)' : 'rgba(214,160,118,.95)'),
        c.fillRect(x - w * 0.5, y - w * 0.5, w, w * 0.8));
    },
    mud = (x, y, w, h, sz) => {
      let nx = round4(w / sz),
        ny = round4(h / sz),
        at = (i, j) => [
          x + (i / nx - 0.5) * w + tab2[(i * 17 + j * 53) & 511] * sz * 0.42,
          y + (j / ny - 0.5) * h + tab2[(i * 71 + j * 29) & 511] * sz * 0.42,
        ];
      c.beginPath();
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          let u = (i / nx) * 2 - 1,
            v = (j / ny) * 2 - 1;
          if (u * u + v * v + tab2[(i * 7 + j * 13) & 511] * 0.3 > 0.95) continue;
          let a = at(i, j);
          for (let b of [at(i + 1, j), at(i, j + 1)])
            r2() < 0.82 &&
              (c.moveTo(a[0], a[1]),
              c.lineTo((a[0] + b[0]) / 2 + (r2() - 0.5) * sz * 0.25, (a[1] + b[1]) / 2 + (r2() - 0.5) * sz * 0.25),
              c.lineTo(b[0], b[1]));
        }
      ((c.lineWidth = 0.26), (c.strokeStyle = 'rgba(96,52,42,.66)'), c.stroke());
    };
  if (P2.mud) {
    let [x, y, w, h] = P2.mud;
    for (let [k, a] of [
      [1.06, 0.24],
      [0.86, 0.3],
      [0.6, 0.26],
    ])
      (blob(x, y, (w / 2) * k, (h / 2) * k, 0, 0.16, 26), (c.fillStyle = `rgba(150,104,80,${a})`), c.fill());
    mud(x, y, w, h, 3.4);
    for (let k of [1.02, 0.93, 0.8])
      (blob(x, y, (w / 2) * k, (h / 2) * k, 0, 0.1, 40), (c.lineWidth = 0.4), (c.strokeStyle = 'rgba(255,240,214,.35)'), c.stroke());
  }
  for (let { w, p } of P2.channels || []) {
    let R = smooth2(p, 2);
    (ribbon(R, w * 1.5, 2.6, 0, 'rgba(150,86,58,.3)'),
      ribbon(R, w, 2, 0, 'rgba(150,92,68,.62)'),
      ribbon(R, w * 0.5, 1.8, 0, 'rgba(222,178,140,.5)'));
    for (let k = 0; k < 5; k++)
      worn(R, 0.3 + r2() * 0.4, k % 2 ? 'rgba(112,64,46,.3)' : 'rgba(255,238,208,.4)', (r2() - 0.5) * w * 0.8, 0.55, 9);
    for (let e of [-1, 1]) worn(R, 0.7, 'rgba(92,46,36,.6)', e * w * 0.52, 0.7, 4);
    for (let i = 4; i < R.length; i += 11) r2() < 0.55 && mud(R[i][0], R[i][1], 8 + r2() * 7, 5 + r2() * 4, 1.7);
    for (let i = 0; i < R.length; i++)
      if (r2() < 0.8) {
        let o = (r2() - 0.5) * w * 1.3,
          j = min10(R.length - 2, i),
          a = atan24(R[j + 1][1] - R[j][1], R[j + 1][0] - R[j][0]);
        stone(R[i][0] - sin9(a) * o, R[i][1] + cos9(a) * o, 0.22 + r2() * r2() * 0.9);
      }
  }
  for (let [x, y, R] of P2.craters || []) {
    for (let i = 0; i < 13; i++) {
      let a = r2() * TAU4,
        l = R * (1.25 + r2() * 1.5);
      (c.beginPath(),
        c.moveTo(x + cos9(a - 0.09) * R, y + sin9(a - 0.09) * R),
        c.lineTo(x + cos9(a) * l, y + sin9(a) * l),
        c.lineTo(x + cos9(a + 0.09) * R, y + sin9(a + 0.09) * R),
        (c.fillStyle = i % 3 ? 'rgba(140,80,56,.1)' : 'rgba(255,242,216,.42)'),
        c.fill());
    }
    (blob(x, y, R * 0.97, R * 0.97, 0, 0.08, 26),
      (c.fillStyle = 'rgba(146,84,60,.5)'),
      c.fill(),
      soft('84,40,36', x - R * 0.32, y - R * 0.26, R * 0.85, R * 0.85, 0, 0.72),
      soft('255,236,204', x + R * 0.42, y + R * 0.34, R * 0.5, R * 0.5, 0, 0.4),
      blob(x, y, R * 1.02, R * 1.02, 0, 0.09, 26),
      (c.lineWidth = 0.8),
      (c.strokeStyle = 'rgba(255,226,190,.2)'),
      c.stroke());
    for (let i = 0; i < R * 7; i++) {
      let a = r2() * TAU4,
        d = R * (0.9 + r2() * r2() * 1.2);
      stone(x + cos9(a) * d, y + sin9(a) * d, 0.2 + r2() * r2() * 0.9);
    }
  }
  if (P2.furrow) {
    let R = smooth2(P2.furrow, 1.5);
    (ribbon(R, 17, 3, 0, 'rgba(120,70,50,.2)'), ribbon(R, 9, 2.4, 0, 'rgba(92,52,42,.42)'), ribbon(R, 4.6, 1.8, 0, 'rgba(56,34,34,.4)'));
    for (let i = 0; i < R.length; i += 2) {
      let a = r2() * TAU4,
        d = 5 + r2() * 9;
      (r2() < 0.6 && stone(R[i][0] + cos9(a) * d, R[i][1] + sin9(a) * d, 0.3 + r2() * 0.9),
        r2() < 0.2 && soft('44,28,30', R[i][0] + (r2() - 0.5) * 6, R[i][1] + (r2() - 0.5) * 6, 3 + r2() * 4, 2 + r2() * 3, r2() * 3, 0.4));
    }
    for (let k = 0; k < 4; k++) worn(R, 0.4, 'rgba(44,28,30,.4)', (r2() - 0.5) * 7, 0.55, 6);
  }
  let roads = P2.roads.map((R) => smooth2(R, 1.2)),
    RW = roads.map((_, i) => P2.roadW?.[i] || 7.8),
    dirt = (i) => P2.trail || RW[i] < 4.7,
    nearest = (x, y, no = -1) => {
      let b = 1e9,
        o = null;
      return (
        roads.forEach((R, i) => {
          if (i !== no)
            for (let k = 0; k < R.length; k += 3) {
              let d = hypot7(R[k][0] - x, R[k][1] - y);
              d < b && ((b = d), (o = [R[k][0], R[k][1], i, k, d]));
            }
        }),
        o
      );
    },
    free2 = (R, skip) => {
      for (let m of rocks) {
        let l = (m[2] + 0.4) ** 2;
        for (let i = 0; i < R.length; i++) {
          let a = m[0] - R[i][0],
            b = m[1] - R[i][1];
          if (a * a + b * b < l) {
            if (skip.some((k) => hypot7(m[0] - k[0], m[1] - k[1]) < k[2])) break;
            return !1;
          }
        }
      }
      return !0;
    },
    trail = (a, b, skip, bend = 0.22) => {
      for (let i = 0; i < 7; i++) {
        let k = (r2() - 0.5) * 2 * bend * (1 + i * 0.35),
          dx = b[0] - a[0],
          dy = b[1] - a[1],
          R = smooth2(
            [
              a,
              [a[0] + dx * 0.35 - dy * k, a[1] + dy * 0.35 + dx * k],
              [a[0] + dx * 0.7 - dy * k * 0.5, a[1] + dy * 0.7 + dx * k * 0.5],
              b,
            ],
            1.5,
          );
        if (free2(R, skip)) return R;
      }
      return null;
    },
    tyres = (R, al, w = 1) => {
      for (let d of [-w, w]) (worn(R, 0.52, `rgba(116,68,46,${al})`, d, 0.86, 8), line(R, 0.16, `rgba(255,238,208,${al * 0.6})`, d + 0.34));
    };
  for (let i = 0; i < 0; i++) {
    let y = -58 + i * 14 + r2() * 9,
      e = nearest(-70 + r2() * 60, y * 0.8 + (r2() - 0.5) * 30),
      R = trail([-166, y * 1.2 + (r2() - 0.5) * 40], [e[0], e[1]], [], 0.12);
    R && tyres(R, 0.2 + r2() * 0.14);
  }
  let B = P2.build.map(([k, x, y, rot]) => {
    let a = (rot * PI8) / 180,
      f2 = KIND2[k].foot;
    return {
      k,
      x,
      y,
      a,
      f: f2,
      low: KIND2[k].low,
      fuel: KIND2[k].fuel,
      L: max10(...f2.map(([d, R]) => abs7(d) + R)),
      w: max10(...f2.map((m) => m[1])),
      c: f2.map(([d, R]) => [x + cos9(a) * d, y + sin9(a) * d, R]),
    };
  });
  for (let [grow, rag, col] of [
    [5.2, 0.2, 'rgba(142,92,66,.16)'],
    [2.7, 0.16, 'rgba(126,82,62,.24)'],
  ]) {
    c.beginPath();
    for (let b of B) if (!b.low) for (let [x, y, R] of b.c) blob(x, y, R + grow, R + grow, r2() * 6, rag, 15, 1);
    ((c.fillStyle = col), c.fill());
  }
  for (let b of B) {
    if (
      !'plant refinery tanks depot hangar court hall block market dome spire tower bunker pump saucer drill array'.includes(b.k) ||
      r2() < 0.16
    )
      continue;
    let m = 1.5 + r2() * 3.5,
      ox = (r2() - 0.5) * 3,
      oy = (r2() - 0.5) * 3,
      e = 0.5 + r2() * 0.45;
    paving(b.x + ox, b.y + oy, (b.L + m) * 2, (b.w + m) * 2, b.a + (r2() - 0.5) * 0.1, 2.6 + r2() * 1.7, (u, v) => {
      let d = max10(abs7(u), abs7(v));
      return d < 0.62 ? 0.96 : e * (1.35 - d * 0.75);
    });
  }
  let door = (b) => [b.x + sin9(b.a) * (b.w + 0.6), b.y - cos9(b.a) * (b.w + 0.6)],
    foot = B.filter((b) => 'house shack market hall court dome block green spire relic statue bunker saucer tower'.includes(b.k));
  for (let b of foot) {
    let d = door(b),
      n = nearest(...d),
      to = [];
    n && n[4] < 34 && to.push([n[0], n[1]]);
    let near2 = foot.filter((o) => o !== b).sort((p, q2) => hypot7(p.x - b.x, p.y - b.y) - hypot7(q2.x - b.x, q2.y - b.y));
    near2[0] && to.push(door(near2[floor6(r2() * min10(3, near2.length))]));
    for (let t of to) {
      let R = trail(d, t, [[b.x, b.y, b.L + 1]], 0.3);
      R && R.length < 60 && (line(R, 1.5, 'rgba(255,236,204,.2)'), worn(R, 0.85, 'rgba(128,78,54,.36)', 0, 0.85, 6));
    }
  }
  for (let b of B)
    if ('rover drill depot stack hangar crane refinery plant pump tanks shuttle array turbine solar mast'.includes(b.k)) {
      let n = nearest(b.x, b.y);
      if (!n || n[4] > 60) continue;
      let a = atan24(n[1] - b.y, n[0] - b.x),
        R = trail([b.x + cos9(a) * (b.w + 0.8), b.y + sin9(a) * (b.w + 0.8)], [n[0], n[1]], [[b.x, b.y, b.L + 1]], 0.35);
      R &&
        (tyres(R, 0.34),
        r2() < 0.5 &&
          tyres(
            R.map(([x, y], i) => [x + wob(i * 0.13) * 1.6, y + wob(i * 0.13 + 50) * 1.6]),
            0.2,
          ));
    }
  if (P2.sill) {
    let R = smooth2(P2.sill, 2);
    ribbon(R, 13, 1.6, 0, 'rgba(96,60,50,.5)');
    for (let i = 0; i < R.length - 3; i += 3) {
      let [x, y] = R[i],
        a = atan24(R[i + 3][1] - y, R[i + 3][0] - x);
      r2() < 0.85 && paving(x, y, 6.6, 7 + r2() * 2.5, a + (r2() - 0.5) * 0.08, 2.9, (u, v) => 1 - abs7(v) * 0.5, 1);
    }
    for (let e of [-1, 1]) worn(R, 0.6, 'rgba(72,48,46,.5)', e * 4.6, 0.6, 5);
  }
  if (P2.runway) {
    let [x0, y0, x1, y1, w] = P2.runway,
      L = hypot7(x1 - x0, y1 - y0),
      a = atan24(y1 - y0, x1 - x0),
      mx = (x0 + x1) / 2,
      my = (y0 + y1) / 2,
      R = [];
    for (let i = 0; i <= L; i += 1.5) R.push([x0 + cos9(a) * i, y0 + sin9(a) * i]);
    (ribbon(R, w + 6, 2, 0, 'rgba(140,92,68,.25)'),
      paving(mx, my, L, w, a, 4.4, (u, v) => 0.93 - 0.5 * max10(0, abs7(v) - 0.5) - 0.45 * max10(0, u - 0.4), 1));
    for (let i = 0; i < 6; i++) worn(R, 0.8, 'rgba(48,36,40,.24)', (r2() - 0.5) * 3.6, 0.6, 10);
    line(R, 0.5, 'rgba(248,232,206,.6)', 0, [5, 4.4]);
    for (let e of [-1, 1]) worn(R, 0.35, 'rgba(248,232,206,.7)', e * (w / 2 - 0.9), 0.62);
    (c.save(), c.translate(x0, y0), c.rotate(a), (c.fillStyle = 'rgba(248,232,206,.7)'));
    for (let i = 0; i < 7; i++) i !== 3 && r2() < 0.9 && c.fillRect(2.5, -w / 2 + 1.3 + (i * (w - 2.6)) / 7, 5 + r2() * 1.5, 0.8);
    c.restore();
    for (let i = 0; i < 9; i++) {
      let u = r2() * L;
      crack(x0 + cos9(a) * u, y0 + sin9(a) * u, r2() * 6, 7, 1.5, 0.2, 'rgba(60,40,40,.6)');
    }
  }
  if (P2.plaza) {
    let [x, y, R] = P2.plaza;
    (blob(x, y, R + 3, R + 3, 0, 0.08, 30), (c.fillStyle = 'rgba(122,80,62,.34)'), c.fill());
    for (let d = 1.8, k = 0; d < R + 1.5; d += 1.9, k++) {
      let n = floor6(d * 2.1) + 3,
        o = r2();
      for (let i = 0; i < n; i++) {
        if (r2() < (d > R - 1 ? 0.55 : 0.1)) continue;
        let a = ((i + o) / n) * TAU4,
          b = ((i + o + 0.93) / n) * TAU4,
          e = d + 1.7 + (r2() - 0.5) * 0.3;
        (c.beginPath(),
          c.arc(x, y, d, a, b),
          c.arc(x, y, e, b, a, !0),
          c.closePath(),
          (c.fillStyle = pick2(
            k % 3 === 1
              ? ['rgba(150,92,72,.9)', 'rgba(138,84,68,.9)']
              : ['rgba(190,158,134,.9)', 'rgba(176,144,122,.9)', 'rgba(202,170,144,.88)'],
          )),
          c.fill());
      }
    }
  }
  for (let [x, y, R] of P2.ore || []) {
    for (let i = 0; i < 16; i++) {
      let a = r2() * TAU4,
        d = R * Math.sqrt(r2()) * 0.8;
      soft(
        '92,84,104',
        x + cos9(a) * d,
        y + sin9(a) * d,
        R * (0.35 + r2() * 0.35),
        R * (0.2 + r2() * 0.25),
        look2.dir + (r2() - 0.5) * 0.6,
        0.3,
      );
    }
    soft('70,62,84', x, y, R * 0.95, R * 0.9, 0, 0.42);
    for (let i = 0; i < R * 26; i++) {
      let a = r2() * TAU4,
        d = R * 1.35 * Math.sqrt(r2()),
        w = 0.12 + r2() * 0.26;
      ((c.fillStyle = r2() < 0.5 ? 'rgba(66,64,88,.8)' : 'rgba(120,120,146,.75)'),
        c.save(),
        c.translate(x + cos9(a) * d, y + sin9(a) * d),
        c.rotate(r2() * 3),
        c.fillRect(-w * 0.6, -w * 0.4, w * 1.2, w * 0.8),
        c.restore());
    }
  }
  (roads.forEach((R, i) => {
    let w = RW[i];
    (ribbon(R, w + 5.5, 1.9, 0, 'rgba(146,96,68,.24)', dirt(i) ? 9 : 4), dirt(i) || ribbon(R, w + 1.3, 1.1, 0.8, 'rgba(104,70,60,.5)'));
  }),
    roads.forEach((R, i) => {
      let w = RW[i];
      if (dirt(i)) {
        ribbon(R, w, 0.9, 0, 'rgba(152,104,78,.5)', 9);
        for (let d of [-1, 1])
          (worn(R, 0.75, 'rgba(106,64,48,.5)', d * 0.98, 0.88, 8), worn(R, 0.3, 'rgba(255,236,204,.42)', d * 1.5, 0.6, 6));
        worn(R, 0.5, 'rgba(236,200,162,.4)', 0, 0.7, 5);
        return;
      }
      ribbon(R, w, 0.75, 1.5, 'rgba(134,110,102,.95)');
    }),
    roads.forEach((R, i) => {
      if (dirt(i)) return;
      let w = RW[i],
        n = R.length,
        at = (k) => {
          let p = R[min10(n - 1, k)],
            b = R[min10(n - 1, k + 1)],
            a = R[max10(0, min10(n - 1, k + 1) - 1)];
          return [p[0], p[1], atan24(b[1] - a[1], b[0] - a[0])];
        };
      for (let k = 5; k < n - 8; k += 12 + floor6(r2() * 26)) {
        let L = R.slice(k, k + 4 + floor6(r2() * 16));
        L.length > 3 && ribbon(L, w * (r2() < 0.5 ? 0.92 : 0.5), 0.35, 0, r2() < 0.55 ? 'rgba(112,92,90,.42)' : 'rgba(164,138,122,.4)');
      }
      for (let d of [-0.24, 0.24])
        (worn(R, w * 0.14, 'rgba(88,68,68,.3)', d * w, 0.8, 9), worn(R, 0.4, 'rgba(66,50,54,.24)', d * w, 0.5, 5));
      for (let k = 0; k < n * 0.34; k++) {
        let [x, y, a] = at(floor6(r2() * n)),
          o = (r2() - 0.5) * w * 0.8;
        (c.save(),
          c.translate(x - sin9(a) * o, y + cos9(a) * o),
          c.rotate(a + (r2() - 0.5) * 0.4),
          blob(0, 0, 0.5 + r2() * 1.7, 0.35 + r2() * 0.8, 0, 0.3, 7),
          (c.fillStyle = pick2(['rgba(86,68,68,.44)', 'rgba(172,146,128,.5)', 'rgba(100,80,76,.5)', 'rgba(206,160,122,.55)'])),
          c.fill(),
          c.restore());
      }
      for (let k = 0; k < n * 0.16; k++) {
        let [x, y, a] = at(floor6(r2() * n));
        crack(
          x - sin9(a) * (r2() - 0.5) * w * 0.7,
          y + cos9(a) * (r2() - 0.5) * w * 0.7,
          a + (r2() < 0.6 ? PI8 / 2 : 0),
          3 + floor6(r2() * 5),
          1,
          0.17,
          'rgba(62,44,46,.6)',
        );
      }
      for (let k = 0; k < n * 0.5; k++) {
        let [x, y, a] = at(floor6(r2() * n)),
          o = (r2() < 0.5 ? -1 : 1) * (w / 2 + 0.2 + r2() * r2() * 2.4);
        (blob(x - sin9(a) * o, y + cos9(a) * o, 0.25 + r2() * 0.6, 0.2 + r2() * 0.4, r2() * 3, 0.3, 6),
          (c.fillStyle = pick2(['rgba(126,102,95,.9)', 'rgba(108,84,80,.8)'])),
          c.fill());
      }
      for (let e of [-1, 1]) worn(R, 0.24, 'rgba(248,230,200,.62)', e * (w / 2 - 0.75), 0.42, 6);
      if (w > 5.5)
        for (let k = 2; k < n - 3; k += 4)
          wob(k * 0.09 + i * 40) > -0.35 && line(R.slice(k, k + 3), 0.27, `rgba(248,230,200,${0.35 + r2() * 0.45})`);
    }),
    roads.forEach((R, i) => {
      for (let k of [0, R.length - 1]) {
        let [x, y] = R[k],
          n = nearest(x, y, i);
        if (!n || n[4] > 5 || abs7(x) > 140 || abs7(y) > 80) continue;
        let p = R[k ? max10(0, k - 9) : min10(R.length - 1, 9)],
          a = atan24(p[1] - y, p[0] - x),
          w = RW[i],
          M = roads[n[2]],
          soil = dirt(i);
        for (let e of [-1, 1]) {
          let t = M[max10(0, min10(M.length - 1, n[3] + e * 10))],
            q2 = [x + cos9(a) * 11, y + sin9(a) * 11],
            C2 = smooth2([[t[0], t[1]], [x + cos9(a) * 1.5, y + sin9(a) * 1.5], q2], 1);
          ribbon(C2, soil ? 2.4 : w * 0.62, 0.5, 0, soil ? 'rgba(140,96,74,.5)' : 'rgba(130,106,99,.9)');
          for (let d of [-1, 1]) worn(C2, 0.4, 'rgba(66,50,54,.34)', d, 0.85);
        }
        (blob(x, y, w * 0.8, w * 0.72, r2() * 3, 0.14, 16), (c.fillStyle = 'rgba(116,94,90,.5)'), c.fill());
        for (let j = 0; j < 4; j++) crack(x + (r2() - 0.5) * 6, y + (r2() - 0.5) * 6, r2() * 6, 5, 1.1, 0.18, 'rgba(62,44,46,.55)');
      }
    }));
  for (let b of B)
    if (b.k === 'hangar') {
      let e = clearAt(b.x + cos9(b.a) * (b.L + 4.5), b.y + sin9(b.a) * (b.L + 4.5), 1) ? 1 : -1;
      (c.save(),
        c.translate(b.x, b.y),
        c.rotate(b.a),
        c.translate(e * (b.L + 2.6), 0),
        (c.fillStyle = 'rgba(146,120,108,.8)'),
        blob(0, 0, 4.4, 5.8, 0, 0.1, 12),
        c.fill(),
        (c.strokeStyle = 'rgba(224,164,58,.8)'),
        (c.lineWidth = 0.42),
        c.setLineDash([3, 0.8, 5, 1.6]),
        c.strokeRect(-3, -4.6, 6, 9.2),
        c.setLineDash([]),
        (c.lineWidth = 0.24));
      for (let i = -4; i < 4.5; i += 1.5) r2() < 0.7 && (c.beginPath(), c.moveTo(-3, i), c.lineTo(3, i + 1.4), c.stroke());
      c.restore();
    }
  for (let [x, y, R] of P2.pads) {
    let age = 0.25 + r2() * 0.6,
      a0 = r2() * 3;
    (c.save(), c.translate(x, y), c.rotate(a0), blob(0, 0, R + 2.6, R + 2.6, 0, 0.07, 24), (c.fillStyle = 'rgba(108,74,62,.4)'), c.fill());
    let n = 9 + floor6(r2() * 6);
    for (let i = 0; i < n; i++)
      for (let [u, v] of [
        [0, 0.52],
        [0.53, 1],
      ]) {
        if (r2() < age * 0.13) continue;
        let a = (i / n) * TAU4,
          b = ((i + 0.97) / n) * TAU4,
          o = v === 1 ? R * (1 - (r2() < age * 0.5 ? r2() * 0.16 : 0)) : R * v;
        (c.beginPath(),
          c.arc(0, 0, R * u, a, b),
          c.arc(0, 0, o, b, a, !0),
          c.closePath(),
          (c.fillStyle = pick2(['rgba(140,120,115,.95)', 'rgba(130,110,106,.95)', 'rgba(150,128,120,.95)'])),
          c.fill());
      }
    let ring = (d, w, col) => {
      for (let a = 0; a < TAU4; a += 0.5)
        r2() > age * 0.5 && (c.beginPath(), c.arc(0, 0, d, a, a + 0.5), (c.lineWidth = w), (c.strokeStyle = col), c.stroke());
    };
    ((c.lineCap = 'butt'),
      ring(R * 0.93, 0.5, 'rgba(246,230,206,.85)'),
      ring(R * 0.62, 0.32, 'rgba(224,164,58,.9)'),
      ring(R * 0.3, 0.5, 'rgba(232,90,60,.8)'),
      (c.lineCap = 'round'));
    for (let i = 0; i < 4; i++)
      (c.save(),
        c.rotate((i * PI8) / 2),
        (c.fillStyle = 'rgba(246,230,206,.8)'),
        r2() > age * 0.3 && c.fillRect(R * 0.68, -0.35, R * 0.2, 0.7),
        c.restore());
    for (let i = 0; i < 5; i++) crack((r2() - 0.5) * R, (r2() - 0.5) * R, r2() * 6, 6, 1.2, 0.17, 'rgba(62,44,46,.6)');
    (c.restore(), soft('40,28,32', x + (r2() - 0.5) * 2, y + (r2() - 0.5) * 2, R * 0.75, R * 0.6, a0, 0.55));
    for (let i = 0; i < 14; i++)
      if (r2() > age * 0.45) {
        let a = (i / 14) * TAU4 + a0;
        (c.beginPath(), c.arc(x + cos9(a) * R * 1.05, y + sin9(a) * R * 1.05, 0.4, 0, 7), (c.fillStyle = 'rgba(255,214,110,1)'), c.fill());
      }
  }
  for (let B0 of BASES) {
    let x = B0.x,
      yy = B0.y;
    (paving(x, yy, 29, 28, 0.04, 3.3, (u, v) => 1.15 - max10(abs7(u), abs7(v)) * 0.5, 1),
      c.save(),
      c.translate(x, yy),
      (c.strokeStyle = 'rgba(250,232,204,.62)'),
      (c.lineWidth = 0.5),
      c.setLineDash([9, 1.2, 4, 2.2]),
      c.strokeRect(-13, -13, 26, 26),
      c.beginPath(),
      c.arc(0, 0, 12, 0, 7),
      (c.lineWidth = 0.35),
      c.stroke(),
      c.setLineDash([]),
      c.restore());
  }
  for (let b of B)
    if (b.fuel > 6 || 'drill depot crane'.includes(b.k))
      for (let i = 0; i < 3 + floor6(r2() * 3); i++) {
        let a = r2() * TAU4,
          d = b.w + r2() * 3.5,
          x = b.x + cos9(b.a) * (r2() - 0.5) * b.L * 1.5 + cos9(a) * d,
          y = b.y + sin9(b.a) * (r2() - 0.5) * b.L * 1.5 + sin9(a) * d,
          R = 0.7 + r2() * 2;
        (blob(x, y, R, R * 0.7, a, 0.34, 11), (c.fillStyle = r2() < 0.7 ? 'rgba(44,30,34,.5)' : 'rgba(120,52,30,.4)'), c.fill());
        let L = smooth2(
          [
            [x, y],
            [x + cos9(a) * 2.5 + r2(), y + sin9(a) * 2.5],
            [x + cos9(a) * 5 + r2() * 2, y + sin9(a) * 4 + r2() * 2],
          ],
          1,
        );
        worn(L, 0.5 + r2() * 0.5, 'rgba(44,30,34,.34)', 0, 0.9);
      }
  for (let i = 0; i < 9; i++) {
    let x = -110 + r2() * 235,
      y = (r2() - 0.5) * 140,
      R = 1.6 + r2() * r2() * 3.4;
    if (!(!clearAt(x, y, R * 0.6) || (P2.ore || []).some((o) => hypot7(x - o[0], y - o[1]) < o[2] + 6))) {
      soft('60,38,38', x, y, R * 1.4, R * (0.7 + r2() * 0.4), r2() * 3, 0.4);
      for (let j = 0; j < 26; j++) {
        let a = r2() * TAU4,
          l = R * Math.sqrt(r2()) * 2;
        ((c.fillStyle = 'rgba(58,38,40,.4)'), c.fillRect(x + cos9(a) * l, y + sin9(a) * l, 0.14 + r2() * 0.2, 0.14 + r2() * 0.2));
      }
    }
  }
  for (let i = 0, k = 0; i < 60 && k < 9; i++) {
    let x = -88 + r2() * 200,
      y = (r2() - 0.5) * 138,
      w = 9 + r2() * 9,
      h = 6 + r2() * 6;
    if (!clearAt(x, y, w * 0.55) || nearest(x, y)[4] < w * 0.6 + 4 || hypot7(x - 112, y) < 24) continue;
    (k++, c.save(), c.translate(x, y), c.rotate(r2() * 3), soft('150,100,76', 0, 0, w * 0.8, h * 0.9, 0, 0.4));
    let m = (r2() - 0.5) * w * 0.5,
      z = (r2() - 0.5) * h * 0.4;
    for (let [a, b, d, e] of [
      [-w / 2, -h / 2, w / 2, -h / 2],
      [w / 2, -h / 2, w / 2, h / 2],
      [w / 2, h / 2, -w / 2, h / 2],
      [-w / 2, h / 2, -w / 2, -h / 2],
      [m, -h / 2, m, h / 2],
      [m, z, w / 2, z],
    ])
      for (let t = 0; t < 1;) {
        let l = 0.12 + r2() * 0.3,
          u = min10(1, t + l);
        if (r2() < 0.74)
          for (let [o, lw, col] of [
            [0.3, 0.8, 'rgba(84,52,46,.4)'],
            [0, 0.62, 'rgba(206,172,144,.95)'],
          ])
            (c.beginPath(),
              c.moveTo(a + (d - a) * t + o, b + (e - b) * t + o),
              c.lineTo(a + (d - a) * u + o, b + (e - b) * u + o),
              (c.lineWidth = lw),
              (c.strokeStyle = col),
              (c.lineCap = 'butt'),
              c.stroke(),
              (c.lineCap = 'round'));
        t = u + 0.03 + r2() * 0.08;
      }
    for (let j = 0; j < 10; j++) stone((r2() - 0.5) * w * 1.3, (r2() - 0.5) * h * 1.3, 0.25 + r2() * 0.6);
    c.restore();
  }
  let wired = B.filter((b) => 'mast array turbine solar plant pump tower bunker drill'.includes(b.k));
  for (let b of wired) {
    let o = B.filter(
      (m) => m !== b && !m.low && m.k !== 'rover' && hypot7(m.x - b.x, m.y - b.y) > b.L + m.L && hypot7(m.x - b.x, m.y - b.y) < 46,
    ).sort((m, n) => hypot7(m.x - b.x, m.y - b.y) - hypot7(n.x - b.x, n.y - b.y))[0];
    if (!o) continue;
    let R = trail(
      [b.x, b.y],
      [o.x, o.y],
      [
        [b.x, b.y, b.L + 1],
        [o.x, o.y, o.L + 1],
      ],
      0.3,
    );
    if (R) {
      (line(R, 0.34, 'rgba(96,54,42,.3)', 0.3), line(R, 0.2, 'rgba(40,30,38,.8)'));
      for (let i = 3; i < R.length; i += 6) ((c.fillStyle = 'rgba(226,196,150,.9)'), c.fillRect(R[i][0] - 0.3, R[i][1] - 0.3, 0.6, 0.6));
    }
  }
  for (let k = 0; k < 3; k++) {
    let x = -70 + r2() * 140,
      y = (r2() < 0.5 ? -1 : 1) * (18 + r2() * 48),
      a = r2() * TAU4,
      L = [];
    for (let i = 0; i < 4; i++)
      (L.push([x, y]), (a += (r2() - 0.5) * 0.6), (x += cos9(a) * (9 + r2() * 8)), (y += sin9(a) * (9 + r2() * 8)));
    (line(L, 0.13, 'rgba(232,90,60,.5)', 0, [1.2, 1.2]),
      L.forEach(([x2, y2], i) => {
        clearAt(x2, y2, 1) &&
          ((c.strokeStyle = i % 2 ? 'rgba(250,236,212,.85)' : 'rgba(232,90,60,.8)'),
          (c.lineWidth = 0.24),
          c.beginPath(),
          c.moveTo(x2 - 1.2, y2),
          c.lineTo(x2 + 1.2, y2),
          c.moveTo(x2, y2 - 1.2),
          c.lineTo(x2, y2 + 1.2),
          i % 2 && (c.moveTo(x2 + 0.8, y2), c.arc(x2, y2, 0.8, 0, 7)),
          c.stroke());
      }));
  }
  for (let m of rocks)
    if (m[3] === 0)
      for (let i = 0; i < m[2] * 7 * look2.stone; i++) {
        let a = r2() * TAU4,
          d = m[2] + 0.6 + r2() * r2() * 8;
        stone(m[0] + cos9(a) * d, m[1] + sin9(a) * d, 0.2 + r2() * r2() * 1.1);
      }
  for (let i = 0; i < 760 * look2.stone; i++) {
    let side = r2() < 0.75,
      k = r2() * r2() * 20,
      x = side ? (r2() - 0.5) * (F.W + 30) : (r2() < 0.5 ? -1 : 1) * (F.W / 2 + 10 - k),
      y = side ? (r2() < 0.5 ? -1 : 1) * (F.H / 2 + 9 - k) : (r2() - 0.5) * F.H;
    wob(x * 0.06 + (side ? 0 : 80)) < -0.15 || stone(x, y, 0.2 + r2() * r2() * 1.2);
  }
  c.globalCompositeOperation = 'destination-out';
  let wind2 = look2.dir;
  roads.forEach((R, i) => {
    let w = RW[i];
    for (let k = 2; k < R.length - 2; k += 2) {
      if (wob(k * 0.06 + i * 70) < 0.12 || r2() < 0.3) continue;
      let a = atan24(R[k + 1][1] - R[k][1], R[k + 1][0] - R[k][0]),
        g = sin9(wind2 - a) > 0 ? -1 : 1,
        l = 3 + r2() * r2() * 10;
      {
        let e = w / 2 + 0.6 - l * 0.3,
          b = r2() < 0.6;
        ((c.fillStyle = `rgba(0,0,0,${0.4 + r2() * 0.5})`),
          blob(
            R[k][0] - sin9(a) * g * e + (r2() - 0.5) * 2,
            R[k][1] + cos9(a) * g * e,
            l * 0.55,
            0.4 + r2() * 1.1,
            wind2 + (r2() - 0.5) * 0.6,
            0.34,
            12,
          ),
          b && c.fill());
      }
      for (let j = 0; j < 2; j++)
        soft(
          '0,0,0',
          R[k][0] - sin9(a) * g * (w / 2 + 1.4 - l * 0.32) + (r2() - 0.5) * 2,
          R[k][1] + cos9(a) * g * (w / 2 + 1.4 - l * 0.32) + (r2() - 0.5) * 2,
          l * (0.4 + r2() * 0.6),
          0.7 + r2() * r2() * 2.6,
          wind2 + (r2() - 0.5) * 1.1,
          0.35 + r2() * 0.6,
        );
    }
  });
  for (let i = 0; i < 640; i++)
    soft(
      '0,0,0',
      (r2() - 0.5) * (F.W + 30),
      (r2() - 0.5) * (F.H + 30),
      3 + r2() * 9,
      0.8 + r2() * 2,
      wind2 + (r2() - 0.5) * 0.5,
      0.12 + r2() * 0.36,
    );
  c.globalCompositeOperation = 'source-over';
  for (let b of B)
    if (!b.low)
      for (let i = 0; i < 3; i++) {
        let d = b.w + 1 + r2() * 5;
        soft(
          '255,236,204',
          b.x + cos9(wind2) * d + (r2() - 0.5) * b.w,
          b.y + sin9(wind2) * d + (r2() - 0.5) * b.w,
          3 + r2() * 5,
          0.6 + r2() * 0.9,
          wind2,
          0.35,
        );
      }
  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 36; i++) soft('0,0,0', -F.W / 2 - 20 + r2() * 5, (i / 35 - 0.5) * (F.H + 50), 26, 9, 0, 0.75);
  for (let i = 0; i < 150; i++) {
    let t = r2(),
      side = r2() < 0.62;
    soft(
      '0,0,0',
      side ? (t - 0.5) * (F.W + 44) : (r2() < 0.5 ? -1 : 1) * (F.W / 2 + 20),
      side ? (r2() < 0.5 ? -1 : 1) * (F.H / 2 + 20) : (t - 0.5) * (F.H + 44),
      13,
      6,
      side ? 0 : PI8 / 2,
      0.9,
    );
  }
  return ((c.globalCompositeOperation = 'source-over'), canvas);
}
