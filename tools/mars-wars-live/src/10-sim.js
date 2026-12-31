var { sin, cos, atan2, hypot } = XM,
  { min: min2, max: max2, abs, floor, ceil, sqrt, PI } = Math,
  DT = 1 / 20,
  CELL = 2.5,
  GC = ceil(F.W / CELL),
  GR = ceil(F.H / CELL),
  N = GC * GR,
  FOGC = 3,
  FX = ceil(F.W / FOGC),
  FY = ceil(F.H / FOGC),
  wrap = (a) => atan2(sin(a), cos(a)),
  sat = (v) => min2(1, max2(0, v)),
  D2R = PI / 180,
  cellOf = (x, y) => max2(0, min2(GR - 1, floor((y + F.H / 2) / CELL))) * GC + max2(0, min2(GC - 1, floor((x + F.W / 2) / CELL))),
  cx = (c) => ((c % GC) + 0.5) * CELL - F.W / 2,
  cy = (c) => (floor(c / GC) + 0.5) * CELL - F.H / 2,
  footOf = (foot, x, y, rot) => foot.map(([d, r2]) => [x + cos(rot * D2R) * d, y + sin(rot * D2R) * d, r2]),
  inField = (x, y, m = 3) => abs(x) < F.W / 2 - m && abs(y) < F.H / 2 - m;
function createMatch({ map = 0, seed = 1, tonnes = [1400, 1400], pace = [1, 1], fog = !0 } = {}) {
  let P2 = MAPS[map],
    s = {
      map,
      P: P2,
      time: 0,
      tick: 0,
      seed,
      events: [],
      units: [],
      works: [],
      shots: [],
      wrecks: [],
      ore: [],
      slugs: [],
      side: [0, 1].map((i) => ({
        i,
        tonnes: tonnes[i],
        pace: pace[i],
        make: 0,
        draw: 0,
        power: 1,
        has: {},
        charge: 0,
        mined: 0,
        salvaged: 0,
        lost: 0,
        killed: 0,
        made: 0,
        spentAt: 0,
        wits: 2,
      })),
      storm: { on: !1, t: 0, next: 150, k: 0, warned: !1 },
      over: null,
      fogOn: fog,
      nid: 1,
      byId: new Map(),
      // one of each per player: what they have ever seen, and what they see now
      seen: [new Uint8Array(FX * FY), new Uint8Array(FX * FY)],
      vis: [new Uint8Array(FX * FY), new Uint8Array(FX * FY)],
      room: new Float32Array(N),
      solid: new Uint8Array(N),
      fields: new Map(),
      mapV: 0,
      grid: new Map(),
      fogV: 0,
    };
  ((s.derelict = P2.build.map(([k, x, y, rot]) => ({ k, x, y, rot, c: footOf(KIND[k].foot, x, y, rot) }))),
    useRocks([
      ...P2.rocks.map(([x, y, r2]) => [x, y, r2, 0]),
      ...s.derelict.flatMap((d) => d.c.map(([x, y, r2]) => [x, y, r2, KIND[d.k].low ? 2 : 1])),
    ]),
    (s.rocks = MESAS.map((m) => m.slice())));
  for (let [x, y, r2, t] of P2.ore) {
    let nodes = [];
    for (let j = -6; j <= 6; j++)
      for (let i = -6; i <= 6; i++) {
        let a = x + (i + (j & 1) * 0.5) * 2.7 + (rnd(s) - 0.5) * 1.1,
          b = y + j * 2.7 * 0.88 + (rnd(s) - 0.5) * 1.1,
          d = hypot(a - x, b - y);
        d < r2 * (0.86 + rnd(s) * 0.2) &&
          inField(a, b, 4) &&
          !s.rocks.some((m) => hypot(a - m[0], b - m[1]) < m[2] + 1.2) &&
          nodes.push([a, b, 1.35 - (0.75 * d) / r2]);
      }
    let w = nodes.reduce((q, n) => q + n[2], 0);
    for (let [a, b, k] of nodes) {
      let q = (t * k) / w;
      s.ore.push({ id: s.ore.length, x: a, y: b, t: q, max: q, by: 0, field: P2.ore.findIndex((o) => o[0] === x && o[1] === y) });
    }
  }
  return (
    remap(s),
    P2.hq.forEach(([x, y], i) => {
      let w = addWork(s, i, 'keystone', x, y, i ? 180 : 0, !0),
        f2 = i ? -1 : 1;
      spawn(s, i, 'badger', x + f2 * 15, y + 7);
      for (let k = 0; k < 3; k++) spawn(s, i, 'marine', x + f2 * (14 + k * 2), y - 9 + k * 2.4);
      spawn(s, i, 'jackal', x + f2 * 19, y - 3);
    }),
    tally(s),
    look(s),
    s
  );
}
var rnd = (s) => ((s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0), s.seed / 4294967296);
function remap(s) {
  let S = s.solid;
  S.fill(0);
  let stamp = (x, y, r2) => {
    let R2 = r2 + 0.35;
    for (let j = floor((y - R2 + F.H / 2) / CELL); j <= floor((y + R2 + F.H / 2) / CELL); j++)
      for (let i = floor((x - R2 + F.W / 2) / CELL); i <= floor((x + R2 + F.W / 2) / CELL); i++)
        if (i >= 0 && j >= 0 && i < GC && j < GR) {
          let c = j * GC + i;
          hypot(cx(c) - x, cy(c) - y) < R2 + 0.5 && (S[c] = 1);
        }
  };
  for (let [x, y, r2] of s.rocks) stamp(x, y, r2);
  for (let w of s.works) if (w.alive) for (let [x, y, r2] of w.c) stamp(x, y, r2 + 0.35);
  let R = s.room;
  for (let c = 0; c < N; c++) {
    let i = c % GC,
      j = floor(c / GC);
    R[c] = S[c] ? 0 : min2(i, j, GC - 1 - i, GR - 1 - j) * CELL + 1.6;
  }
  for (let c = 0; c < N; c++) {
    let i = c % GC;
    (i && (R[c] = min2(R[c], R[c - 1] + CELL)),
      c >= GC &&
        ((R[c] = min2(R[c], R[c - GC] + CELL)),
        i && (R[c] = min2(R[c], R[c - GC - 1] + CELL * 1.41)),
        i < GC - 1 && (R[c] = min2(R[c], R[c - GC + 1] + CELL * 1.41))));
  }
  for (let c = N - 1; c >= 0; c--) {
    let i = c % GC;
    (i < GC - 1 && (R[c] = min2(R[c], R[c + 1] + CELL)),
      c < N - GC &&
        ((R[c] = min2(R[c], R[c + GC] + CELL)),
        i < GC - 1 && (R[c] = min2(R[c], R[c + GC + 1] + CELL * 1.41)),
        i && (R[c] = min2(R[c], R[c + GC - 1] + CELL * 1.41))));
  }
  (s.fields.clear(), s.mapV++);
}
var HV = new Float32Array(N * 8),
  HC = new Int32Array(N * 8);
function flow(s, goal, big, from = -1) {
  let key = goal * 2 + (big ? 1 : 0),
    f2 = s.fields.get(key),
    lim = 1e9;
  // a field may be part drawn: it is good for anyone nearer the goal than `lim`
  if (f2 && (f2.lim > 1e8 || (from >= 0 && f2.d[from] < f2.lim))) return ((f2.used = s.tick), f2.d);
  if (f2) from = -1;
  if (!f2 && s.fields.size > 90) {
    let o = null,
      k0;
    for (let [k, v] of s.fields) (!o || v.used < o.used) && ((o = v), (k0 = k));
    s.fields.delete(k0);
  }
  let d = new Float32Array(N).fill(1e9),
    need = big ? 2.6 : 1.2,
    R = s.room,
    n = 0,
    push = (v, c) => {
      let i = n++;
      for (; i > 0;) {
        let p = (i - 1) >> 1;
        if (HV[p] <= v) break;
        ((HV[i] = HV[p]), (HC[i] = HC[p]), (i = p));
      }
      ((HV[i] = v), (HC[i] = c));
    };
  for (d[goal] = 0, push(0, goal); n;) {
    let v = HV[0],
      c = HC[0];
    if ((n--, n)) {
      let lv = HV[n],
        lc = HC[n],
        i2 = 0;
      for (;;) {
        let k = i2 * 2 + 1;
        if (k >= n || (k + 1 < n && HV[k + 1] < HV[k] && k++, HV[k] >= lv)) break;
        ((HV[i2] = HV[k]), (HC[i2] = HC[k]), (i2 = k));
      }
      ((HV[i2] = lv), (HC[i2] = lc));
    }
    if (v > d[c]) continue;
    if (v > lim) break;
    c === from && (lim = v + 24);
    let i = c % GC,
      j = floor(c / GC);
    for (let q = 0; q < 8; q++) {
      let a = i + DX[q],
        b = j + DY[q];
      if (a < 0 || b < 0 || a >= GC || b >= GR) continue;
      let e = b * GC + a;
      if ((s.solid[e] && v > 14) || (q > 3 && (s.solid[c + DX[q]] || s.solid[c + DY[q] * GC]) && v > 14)) continue;
      let tight = s.solid[e] ? 5 : R[e] < need ? 6 : R[e] < need + 2.5 ? 1.4 : 1,
        w = v + (q > 3 ? 1.4142 : 1) * CELL * tight;
      w < d[e] - 1e-4 && n < N * 8 - 9 && ((d[e] = w), push(w, e));
    }
  }
  return (s.fields.set(key, { d, used: s.tick, lim: n ? lim : 1e9 }), d);
}
var DX = [1, -1, 0, 0, 1, 1, -1, -1],
  DY = [0, 0, 1, -1, 1, -1, 1, -1];
function walk(s, ax, ay, bx, by, r2) {
  let d = hypot(bx - ax, by - ay),
    n = ceil(d / 1.6);
  for (let i = 1; i <= n; i++) {
    let u = i / n,
      c = cellOf(ax + (bx - ax) * u, ay + (by - ay) * u);
    if (s.solid[c] || s.room[c] < r2) return !1;
  }
  return !0;
}
function wall(s, ax, ay, bx, by) {
  let dx = bx - ax,
    dy = by - ay,
    L = dx * dx + dy * dy || 1;
  for (let [x, y, r2, k] of s.rocks) {
    if (k === 2) continue;
    let t = sat(((x - ax) * dx + (y - ay) * dy) / L),
      a = ax + dx * t - x,
      b = ay + dy * t - y;
    if (a * a + b * b < r2 * r2 * 0.8) return !0;
  }
  return !1;
}
function spawn(s, team, kind, x, y, h = team ? PI : 0) {
  let K2 = UNITS[kind],
    u = {
      id: s.nid++,
      u: 1,
      team,
      kind,
      K: K2,
      x,
      y,
      px: x,
      py: y,
      vx: 0,
      vy: 0,
      h,
      turret: h,
      hp: K2.hp,
      max: K2.hp,
      alive: !0,
      dead: 0,
      order: 'idle',
      gx: x,
      gy: y,
      hx: x,
      hy: y,
      target: 0,
      cool: rnd(s) * 0.5,
      kick: 9,
      flash: 9,
      walk: 0,
      phase: rnd(s),
      stuck: 0,
      scan: floor(rnd(s) * 10),
      load: 0,
      wreck: 0,
      hold: !1,
      kx: 0,
      ky: 0,
      kp: 1,
      wx: x,
      wy: y,
      wt: 0,
    };
  return (K2.haul && ((u.order = 'dig'), (u.job = 'seek'), (u.node = -1)), s.units.push(u), s.byId.set(u.id, u), s.side[team].made++, u);
}
function addWork(s, team, kind, x, y, rot, done = !1) {
  let K2 = WORKS[kind],
    w = {
      id: s.nid++,
      w: 1,
      team,
      kind,
      K: K2,
      x,
      y,
      rot,
      c: footOf(K2.foot, x, y, rot),
      hp: done ? K2.hp : K2.hp * 0.12,
      max: K2.hp,
      alive: !0,
      dead: 0,
      built: done ? 1 : 0,
      queue: [],
      prog: 0,
      rally: null,
      turret: team ? PI : 0,
      h: rot * D2R,
      target: 0,
      cool: 0,
      kick: 9,
      flash: 9,
      kn: [team === 0, team === 1],
      fix: !1,
      scan: 0,
      kx: 1,
      ky: 0,
      kp: 1,
      r: K2.r,
    };
  (s.works.push(w), s.byId.set(w.id, w), remap(s));
  for (let u of s.units) u.alive && !u.K.air && shove(s, u);
  return (tally(s), w);
}
function shove(s, u) {
  for (let w of s.works)
    if (w.alive)
      for (let [x, y, r2] of w.c) {
        let d = hypot(u.x - x, u.y - y),
          R = r2 + u.K.r * 0.7;
        if (d < R) {
          let a = d > 0.05 ? atan2(u.y - y, u.x - x) : u.id;
          ((u.x = x + cos(a) * R), (u.y = y + sin(a) * R));
        }
      }
}
var unlocked = (s, team, K2) => !K2.need || !!s.side[team].has[K2.need];
function canPlace(s, team, kind, x, y, rot) {
  let K2 = WORKS[kind],
    c = footOf(K2.foot, x, y, rot),
    why = '';
  if (c.some(([a, b, r2]) => !inField(a, b, r2 + 2))) return 'Off the field';
  for (let [a, b, r2] of c) {
    for (let m of s.rocks) if (hypot(a - m[0], b - m[1]) < r2 + m[2] + 0.8) return 'Rock in the way';
    for (let w of s.works)
      if (w.alive) {
        for (let q of w.c) if (hypot(a - q[0], b - q[1]) < r2 + q[2] + 2.6) return 'Too close to ' + w.K.name.toLowerCase();
      }
    for (let o of s.ore) if (o.t > 1 && hypot(a - o.x, b - o.y) < r2 + 0.6) return 'Ore under it';
  }
  return s.works.some((w) => w.alive && w.team === team && w.built >= 1 && !w.K.gun && hypot(w.x - x, w.y - y) < REACH + w.r)
    ? s.fogOn && !s.seen[team][fogCell(x, y)]
      ? 'Not scouted yet'
      : why
    : 'Too far from your works';
}
function place(s, team, kind, x, y, rot) {
  let K2 = WORKS[kind],
    S = s.side[team];
  if (!unlocked(s, team, K2) || S.tonnes < K2.cost || canPlace(s, team, kind, x, y, rot)) return null;
  S.tonnes -= K2.cost;
  let w = addWork(s, team, kind, x, y, rot);
  return (s.events.push({ type: 'placed', id: w.id, team, x, y }), w);
}
function train(s, team, kind) {
  let K2 = UNITS[kind],
    S = s.side[team];
  if (!unlocked(s, team, K2) || S.tonnes < K2.cost) return null;
  let w = s.works
    .filter((w2) => w2.alive && w2.team === team && w2.kind === K2.of && w2.built >= 1 && w2.queue.length < 6)
    .sort((a, b) => a.queue.length - b.queue.length)[0];
  return w ? ((S.tonnes -= K2.cost), w.queue.push(kind), w) : null;
}
function cancel(s, team, kind) {
  for (let w of s.works)
    if (w.alive && w.team === team) {
      let i = w.queue.lastIndexOf(kind);
      if (i >= 0) return (w.queue.splice(i, 1), i === 0 && (w.prog = 0), (s.side[team].tonnes += UNITS[kind].cost), !0);
    }
  return !1;
}
var worth = (w) => floor(w.K.cost * (w.built < 1 ? 1 - 0.5 * w.built : (0.5 * w.hp) / w.max));
function recycle(s, w) {
  if (!(!w.alive || w.kind === 'keystone')) {
    s.side[w.team].tonnes += worth(w);
    for (let k of w.queue) s.side[w.team].tonnes += UNITS[k].cost;
    ((w.queue.length = 0), (w.sold = !0), fall(s, w, null));
  }
}
function tally(s) {
  for (let S of s.side) ((S.has = {}), (S.make = S.draw = 0), (S.count = {}), (S.units = 0), (S.men = 0));
  for (let w of s.works) {
    if (!w.alive) continue;
    let S = s.side[w.team];
    ((S.count[w.kind] = (S.count[w.kind] || 0) + 1),
      !(w.built < 1) &&
        ((S.has[w.kind] = (S.has[w.kind] || 0) + 1),
        w.K.power > 0 ? (S.make += w.K.power * (w.K.sun ? 1 - 0.7 * s.storm.k : 1)) : (S.draw -= w.K.power)));
  }
  for (let u of s.units)
    if (u.alive) {
      let S = s.side[u.team];
      (S.units++, (S.count[u.kind] = (S.count[u.kind] || 0) + 1));
    }
  for (let S of s.side) S.power = S.draw > S.make ? max2(0.35, S.make / S.draw) : 1;
}
function order(s, ids, how, x, y, target = 0) {
  let us = ids.map((i) => s.byId.get(i)).filter((u) => u && u.u && u.alive);
  if (!us.length) return;
  let fight = us.filter((u) => !u.K.haul),
    big = max2(...us.map((u) => u.K.r)),
    gap = big * 2 + 2.1,
    mx = 0,
    my = 0;
  for (let u of us) ((mx += u.x), (my += u.y));
  ((mx /= us.length), (my /= us.length));
  let a = atan2(y - my, x - mx),
    wide = max2(1, ceil(sqrt(us.length * 1.9))),
    rank = (u) => (u.K.range && u.K.range < 10 ? 0 : u.K.range > 45 || u.K.mend ? 3 : u.K.range > 34 ? 2 : u.K.armour === 'heavy' ? 0 : 1),
    row = us.slice().sort((p, q) => rank(p) - rank(q) || p.id - q.id),
    slots = [];
  for (let i = 0; i < row.length; i++) {
    let r2 = floor(i / wide),
      inRow = min2(wide, row.length - r2 * wide),
      k = (i % wide) - (inRow - 1) / 2,
      sx = x - cos(a) * r2 * gap - sin(a) * k * gap,
      sy = y - sin(a) * r2 * gap + cos(a) * k * gap;
    (!row[i].K.air && (!inField(sx, sy, 4) || s.solid[cellOf(sx, sy)]) && ([sx, sy] = free(s, sx, sy, row[i].K.r)), slots.push([sx, sy]));
  }
  for (let r2 = 0; r2 * wide < row.length; r2++)
    row
      .slice(r2 * wide, (r2 + 1) * wide)
      .sort((p, q) => -(p.x - mx) * sin(a) + (p.y - my) * cos(a) - (-(q.x - mx) * sin(a) + (q.y - my) * cos(a)))
      .forEach((u, i) => {
        let [sx, sy] = slots[r2 * wide + i];
        set(s, u, how, sx, sy, x, y, target);
      });
  let g = us.length > 1 ? min2(...us.map((u) => u.K.speed)) : 0;
  for (let u of us) u.pace = g && how !== 'go' ? max2(g, u.K.speed * 0.6) : 0;
}
function set(s, u, how, x, y, rx, ry, target) {
  ((u.job = u.K.haul ? u.job : null), (u.spot = null), (u.run = 0), (u.postT = s.time));
  if (((u.hold = !1), (u.stuck = 0), (u.wt = 0), u.K.haul)) {
    let o = s.ore.find((o2) => o2.t > 1 && hypot(o2.x - rx, o2.y - ry) < 7),
      w = s.wrecks.find((w2) => w2.t > 1 && hypot(w2.x - rx, w2.y - ry) < 5);
    if (o || w) {
      ((u.order = 'dig'), (u.job = 'seek'), (u.node = -1), (u.wreck = 0), (u.near = [rx, ry]));
      return;
    }
    let t = target && s.byId.get(target);
    if (t && t.w && (t.kind === 'smelter' || t.kind === 'keystone') && t.team === u.team) {
      ((u.order = 'dig'), (u.job = 'haul'));
      return;
    }
    how = 'go';
  }
  ((u.order = how),
    (u.gx = u.hx = x),
    (u.gy = u.hy = y),
    (u.rx = rx),
    (u.ry = ry),
    (u.target = how === 'hit' ? target : 0),
    (u.goal = target));
}
function halt(s, ids) {
  for (let i of ids) {
    let u = s.byId.get(i);
    u?.u && u.alive && ((u.order = (u.K.haul, 'idle')), (u.hx = u.gx = u.x), (u.hy = u.gy = u.y), (u.target = 0), (u.hold = !0), (u.spot = null), u.K.haul || (u.job = null));
  }
}
function free(s, x, y, r2 = 1.5) {
  ((x = max2(-F.W / 2 + 5, min2(F.W / 2 - 5, x))), (y = max2(-F.H / 2 + 5, min2(F.H / 2 - 5, y))));
  for (let d = 0; d < 40; d += CELL)
    for (let k = 0; k < max2(1, d * 2); k++) {
      let a = (k / max2(1, d * 2)) * 2 * PI,
        p = x + cos(a) * d,
        q = y + sin(a) * d;
      if (!inField(p, q, 4)) continue;
      let c = cellOf(p, q);
      if (!s.solid[c] && s.room[c] >= r2 * 0.8) return [p, q];
    }
  return [x, y];
}
function roost(s, x, y, u) {
  let R = u.K.r,
    own = s.units.filter((o) => o !== u && o.alive && !!o.K.air == !!u.K.air && hypot(o.hx - x, o.hy - y) < 46);
  for (let d = 0; d < 44; d += 1.7) {
    let n = max2(1, ceil(d * 3.6));
    for (let k = 0; k < n; k++) {
      let a = (k / n) * 2 * PI + d,
        p = x + cos(a) * d,
        q = y + sin(a) * d;
      if (!inField(p, q, 4) || s.solid[cellOf(p, q)] || s.room[cellOf(p, q)] < R + 0.6) continue;
      let ok = !0;
      for (let o of own) {
        let g = R + o.K.r + 0.9;
        if (hypot(o.hx - p, o.hy - q) < g || (o.order === 'idle' && hypot(o.x - p, o.y - q) < g)) {
          ok = !1;
          break;
        }
      }
      if (ok) return [p, q];
    }
  }
  return free(s, x, y, R);
}
var BK = 12,
  bk = (x, y) => floor((y + 200) / BK) * 64 + floor((x + 300) / BK);
function rebucket(s) {
  s.grid.clear();
  for (let u of s.units)
    if (u.alive) {
      let k = bk(u.x, u.y),
        a = s.grid.get(k);
      (a || s.grid.set(k, (a = [])), a.push(u));
    }
}
function near(s, x, y, r2, f2) {
  let i0 = floor((x - r2 + 300) / BK),
    i1 = floor((x + r2 + 300) / BK),
    j0 = floor((y - r2 + 200) / BK),
    j1 = floor((y + r2 + 200) / BK);
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      let a = s.grid.get(j * 64 + i);
      if (a)
        for (let u of a) {
          let dx = u.x - x,
            dy = u.y - y;
          dx * dx + dy * dy < r2 * r2 && f2(u, dx * dx + dy * dy);
        }
    }
}
var reachTo = (a, b) => {
    if (b.u) return hypot(a.x - b.x, a.y - b.y) - b.K.r;
    let d = 1e9;
    for (let [x, y, r2] of b.c) d = min2(d, hypot(a.x - x, a.y - y) - r2);
    return d;
  },
  aim = (a, b) => {
    if (b.u) return [b.x, b.y];
    let d = 1e9,
      o = null;
    for (let q of b.c) {
      let e = hypot(a.x - q[0], a.y - q[1]) - q[2];
      e < d && ((d = e), (o = q));
    }
    return o;
  },
  fogCell = (x, y) => max2(0, min2(FY - 1, floor((y + F.H / 2) / FOGC))) * FX + max2(0, min2(FX - 1, floor((x + F.W / 2) / FOGC))),
  sees = (s, team, x, y) => !s.fogOn || s.vis[team][fogCell(x, y)] > 0;
function look(s) {
  (s.vis[0].fill(0), s.vis[1].fill(0));
  let dim = 1 - 0.35 * s.storm.k,
    eye = (V4, x, y, R) => {
      let j0 = max2(0, floor((y - R + F.H / 2) / FOGC)),
        j1 = min2(FY - 1, floor((y + R + F.H / 2) / FOGC)),
        i0 = max2(0, floor((x - R + F.W / 2) / FOGC)),
        i1 = min2(FX - 1, floor((x + R + F.W / 2) / FOGC));
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          let a = (i + 0.5) * FOGC - F.W / 2 - x,
            b = (j + 0.5) * FOGC - F.H / 2 - y;
          a * a + b * b < R * R && (V4[j * FX + i] = 1);
        }
    };
  for (let u of s.units) u.alive && eye(s.vis[u.team], u.x, u.y, u.K.sight * dim);
  for (let w of s.works)
    w.alive &&
      eye(
        s.vis[w.team],
        w.x,
        w.y,
        (w.built < 1 ? 14 : w.K.sight * (w.kind === 'array' && s.side[w.team].power < 1 ? 0.5 : 1)) * dim,
      );
  for (let t of [0, 1]) for (let i = 0; i < FX * FY; i++) s.vis[t][i] && (s.seen[t][i] = 1);
  for (let w of s.works)
    !w.kn[1 - w.team] &&
      (!s.fogOn || w.c.some(([x, y]) => s.vis[1 - w.team][fogCell(x, y)])) &&
      ((w.kn[1 - w.team] = !0), s.events.push({ type: 'found', id: w.id, team: 1 - w.team }));
  s.fogV++;
}
function pick(s, a, R) {
  let K2 = a.K;
  if (!K2.range) return 0;
  let best = 0,
    bs = -1e9;
  near(s, a.x, a.y, R + 4, (u, d2) => {
    if (u.team === a.team) return;
    let v = K2.vs[u.K.armour];
    if (!v || !sees(s, a.team, u.x, u.y)) return;
    let d = sqrt(d2) - u.K.r;
    if (d > R || (K2.min && d < K2.min)) return;
    let sc =
      v * 22 -
      d +
      (u.K.range ? 6 : u.K.haul ? 1 : 0) +
      (1 - u.hp / u.max) * 7 +
      (u.id === a.target ? 5 : 0) +
      (u.eyed > 5 ? -7 : u.eyed > 0 ? 4 : 0) -
      (K2.lob || u.K.air ? 0 : wall(s, a.x, a.y, u.x, u.y) ? (K2.range < 10 ? 6 : 40) : 0);
    sc > bs && ((bs = sc), (best = u.id));
  });
  for (let w of s.works) {
    if (!w.alive || w.team === a.team || !K2.vs.work || abs(w.x - a.x) > R + 16 || abs(w.y - a.y) > R + 16) continue;
    let d = reachTo(a, w);
    if (d > R || (K2.min && d < K2.min) || (s.fogOn && !w.kn[a.team])) continue;
    let sc =
      K2.vs.work * 8 -
      d * 0.8 -
      14 +
      (w.K.gun && w.built >= 1 ? 20 : 0) +
      (w.id === a.target ? 4 : 0) -
      (K2.lob ? 0 : wall(s, a.x, a.y, ...aim(a, w)) ? (K2.range < 10 ? 6 : 40) : 0);
    sc > bs && ((bs = sc), (best = w.id));
  }
  return bs > -60 ? best : 0;
}
function shoot(s, a, b) {
  let K2 = a.K,
    [bx, by] = aim(a, b),
    d = hypot(bx - a.x, by - a.y),
    v = K2.tool === 'rail' ? 260 : K2.lob ? 26 : K2.tool === 'rocket' ? 38 : K2.tool === 'heavy' ? 62 : 88;
  if (((a.cool = K2.rate * (a.w ? 1 / s.side[a.team].power : 1) * (0.94 + 0.12 * rnd(s))), (a.kick = 0), K2.tool === 'claw')) {
    (hurt(s, b, K2.dmg * K2.vs[b.K.armour], a, 0.6), s.events.push({ type: 'claw', x: (a.x + bx) / 2, y: (a.y + by) / 2, id: a.id }));
    return;
  }
  let T = max2(0.05, d / v),
    lead = K2.splash && b.u ? T * 0.8 : 0,
    n = K2.tool === 'rocket' && !K2.lob && !a.K.air ? 2 : 1;
  for (let i = 0; i < n; i++)
    s.shots.push({
      x0: a.x,
      y0: a.y,
      x1: bx + (b.vx || 0) * lead + (i ? rnd(s) * 3 - 1.5 : 0),
      y1: by + (b.vy || 0) * lead + (i ? rnd(s) * 3 - 1.5 : 0),
      t: -i * 0.18,
      T,
      by: a.id,
      to: b.id,
      team: a.team,
      dmg: K2.dmg / n,
      vs: K2.vs,
      splash: K2.splash || 0,
      tool: K2.tool,
      lob: !!K2.lob,
      air: a.K.air || 0,
      side: i ? -1 : 1,
    });
  s.events.push({
    type: 'fire',
    id: a.id,
    x: a.x,
    y: a.y,
    tool: K2.tool,
    k: K2.tool === 'rifle' ? 0.3 : K2.tool === 'burst' ? 0.5 : K2.tool === 'heavy' ? 1.3 : 0.85,
  });
}
function hurt(s, b, dmg, by, kp = 0.5, kx = 0, ky = 0) {
  if (!(!b || !b.alive || b.built === 0)) {
    if (((b.hp -= dmg), (b.flash = 0), by)) {
      let d = hypot(b.x - by.x, b.y - by.y) || 1;
      ((b.kx = (b.x - by.x) / d), (b.ky = (b.y - by.y) / d), (b.hurtBy = by.id), (b.hurtT = s.time));
    } else ((b.kx = kx), (b.ky = ky));
    if (((b.kp = kp), b.w || b.K.haul)) {
      let S = s.side[b.team];
      (s.time - (S.cry || -99) > 9 && ((S.cry = s.time), s.events.push({ type: 'alarm', team: b.team, x: b.x, y: b.y, id: b.id })),
        (S.hurtAt = [b.x, b.y, s.time]));
    }
    b.hp <= 0 && (b.w ? fall(s, b, by) : die(s, b, by));
  }
}
function die(s, u, by) {
  ((u.alive = !1),
    (u.hp = 0),
    (u.dead = 0),
    s.side[u.team].lost++,
    by && s.side[1 - u.team].killed++,
    s.events.push({ type: 'death', id: u.id, x: u.x, y: u.y, k: u.K.squad ? 0.3 : sqrt(u.K.cost / 300) }),
    !u.K.squad &&
      !u.K.air &&
      s.wrecks.push({ id: u.id, x: u.x, y: u.y, t: u.K.cost * 0.38 + u.load, max: u.K.cost * 0.38 + u.load, by: 0, age: 0 }),
    u.node >= 0 && s.ore[u.node]?.by === u.id && (s.ore[u.node].by = 0));
}
function fall(s, w, by) {
  if (
    ((w.alive = !1),
    (w.hp = 0),
    (w.dead = 0),
    by && s.side[1 - w.team].killed++,
    w.sold || s.side[w.team].lost++,
    s.events.push({ type: 'fall', id: w.id, x: w.x, y: w.y, sold: !!w.sold }),
    !w.sold)
  ) {
    let q = w.K.cost * 0.25;
    if ((q > 20 && s.wrecks.push({ id: w.id, x: w.x, y: w.y, t: q, max: q, by: 0, age: 0, work: 1 }), w.K.fuel && w.built >= 1)) {
      let R = w.K.fuel + 6;
      near(s, w.x, w.y, R, (u, d2) => hurt(s, u, 170 * (1 - sqrt(d2) / R), null, 1.4, (u.x - w.x) / R, (u.y - w.y) / R));
      for (let o of s.works) o.alive && o !== w && reachTo(w, o) < R - 2 && hurt(s, o, 190, null, 1);
    }
  }
  (remap(s),
    tally(s),
    w.kind === 'keystone' &&
      !s.over &&
      ((s.over = { win: 1 - w.team, t: s.time }), s.events.push({ type: 'over', win: 1 - w.team, x: w.x, y: w.y })));
}
function burst(s, q) {
  let R = q.splash,
    by = s.byId.get(q.by),
    src = { x: q.x0, y: q.y0, id: q.by };
  if (!R) {
    let b = s.byId.get(q.to);
    b?.alive && hurt(s, b, q.dmg * (q.vs[b.K.armour] || 0) * (b.cov ? 0.55 : b.low ? 0.8 : 1), src, q.tool === 'rail' ? 1.2 : 0.4);
    let p = b ? aim({ x: q.x0, y: q.y0 }, b) : [q.x1, q.y1];
    s.events.push({ type: 'hit', x: p[0], y: p[1], to: q.to, tool: q.tool, k: q.tool === 'rail' ? 1 : 0.4 });
    return;
  }
  near(s, q.x1, q.y1, R + 3, (u, d2) => {
    if (u.team === q.team) return;
    let v = q.vs[u.K.armour];
    if (!v) return;
    let d = max2(0, sqrt(d2) - u.K.r);
    d < R && hurt(s, u, q.dmg * v * (1 - (0.55 * d) / R), src, 1);
  });
  for (let w of s.works)
    if (w.alive && w.team !== q.team && abs(w.x - q.x1) < 30 && abs(w.y - q.y1) < 30) {
      let d = reachTo({ x: q.x1, y: q.y1 }, w);
      d < R && hurt(s, w, q.dmg * q.vs.work * (d <= 0.5 ? 1 : 1 - (0.5 * d) / R), src, 1);
    }
  s.events.push({ type: 'burst', x: q.x1, y: q.y1, r: R, tool: q.tool, air: s.byId.get(q.to)?.K.air || 0 });
}
function strike(s, team, x, y) {
  let S = s.side[team];
  return !S.has.link || S.charge < 1
    ? !1
    : ((S.charge = 0), s.slugs.push({ x, y, t: 0, T: 3.4, team }), s.events.push({ type: 'slug', x, y, team }), !0);
}
function step(s) {
  let dt = DT;
  ((s.time += dt), s.tick++, (s.routes = 0), rebucket(s));
  for (let S of s.side) S.wits && s.tick % 20 === 5 + S.i * 10 && lead(s, S);
  let W = s.storm;
  if (
    ((W.next -= dt),
    !W.on && W.next < 12 && !W.warned && ((W.warned = !0), s.events.push({ type: 'stormSoon' })),
    !W.on && W.next <= 0 && ((W.on = !0), (W.t = 0), s.events.push({ type: 'storm' })),
    W.on && ((W.t += dt), W.t > 42))
  ) {
    ((W.on = !1), (W.warned = !1), (W.next = 140 + rnd(s) * 50), s.events.push({ type: 'calm' }));
    let n = 0;
    for (let o of s.ore) o.t < o.max * 0.6 && rnd(s) < 0.55 && ((o.t = min2(o.max, max2(o.t, 0) + o.max * 0.4)), n++);
  }
  ((W.k += ((W.on ? 1 : 0) - W.k) * dt * 0.35), W.k < 0.004 && !W.on && (W.k = 0), s.tick % 5 === 0 && (tally(s), look(s)));
  for (let S of s.side)
    S.has.link &&
      S.power >= 1 &&
      S.charge < 1 &&
      ((S.charge = min2(1, S.charge + dt / WORKS.link.charge)), S.charge >= 1 && s.events.push({ type: 'charged', team: S.i }));
  for (let q of s.slugs)
    if (((q.t += dt), q.t >= q.T && !q.done)) {
      q.done = !0;
      let R = 17;
      near(s, q.x, q.y, R, (u, d2) => hurt(s, u, 1300 * (1 - (0.7 * sqrt(d2)) / R), null, 2.2, (u.x - q.x) / R, (u.y - q.y) / R));
      for (let w of s.works)
        if (w.alive) {
          let d = reachTo(q, w);
          d < R - 3 && hurt(s, w, 1500 * (1 - (0.6 * max2(0, d)) / R), null, 2);
        }
      s.events.push({ type: 'impact', x: q.x, y: q.y });
    }
  s.slugs = s.slugs.filter((q) => q.t < q.T + 1);
  for (let w of s.works) {
    if (((w.flash += dt), (w.kick += dt), !w.alive)) {
      w.dead += dt;
      continue;
    }
    let S = s.side[w.team],
      K2 = w.K;
    if (w.built < 1) {
      let d = (dt / K2.time) * S.pace;
      if (
        ((w.built = min2(1, w.built + d)),
        (w.hp = min2(w.max, w.hp + K2.hp * 0.88 * d)),
        w.built >= 1 && (tally(s), s.events.push({ type: 'done', id: w.id, team: w.team, x: w.x, y: w.y }), K2.free))
      ) {
        let p = gate(s, w),
          u = spawn(s, w.team, K2.free, p[0], p[1]);
        u.near = [w.x, w.y];
      }
      continue;
    }
    if (w.queue.length) {
      let U = UNITS[w.queue[0]];
      if (((w.prog += (dt / U.time) * S.power * S.pace), w.prog >= 1)) {
        ((w.prog = 0), w.queue.shift());
        let p = gate(s, w);
        for (let i = 0; i < (U.squad || 1); i++) {
          let u = spawn(s, w.team, U.id, p[0] + (i ? rnd(s) * 3 - 1.5 : 0), p[1] + (i - 1) * 1.9 * (U.squad ? 1 : 0), p[2]);
          if (((u.fresh = s.time), U.haul)) w.rally && (u.near = w.rally);
          else {
            let r2 = w.rally || [p[0] + cos(p[2]) * 9, p[1] + sin(p[2]) * 9],
              [gx, gy] = roost(s, r2[0], r2[1], u);
            set(s, u, 'push', gx, gy, gx, gy, 0);
          }
        }
        s.events.push({ type: 'made', id: w.id, kind: U.id, team: w.team, x: p[0], y: p[1] });
      }
    }
    if (
      (K2.mend &&
        S.power > 0 &&
        near(s, w.x, w.y, K2.aura, (u) => {
          u.team === w.team && !u.K.squad && u.hp < u.max && ((u.hp = min2(u.max, u.hp + K2.mend * S.power * dt)), (u.mended = s.time));
        }),
      w.fix)
    )
      if (w.hp >= w.max) w.fix = !1;
      else {
        let q = K2.hp * 0.035 * dt,
          c = (q / K2.hp) * (K2.cost || 900) * 0.4;
        S.tonnes > c && ((S.tonnes -= c), (w.hp = min2(w.max, w.hp + q)));
      }
    K2.gun && gunner(s, w, dt);
  }
  for (let u of s.units) {
    if (((u.flash += dt), (u.kick += dt), !u.alive)) {
      u.dead += dt;
      continue;
    }
    (s.tick % 8 === 0 && (u.eyed = (u.eyed || 0) * 0.5), (u.px = u.x), (u.py = u.y), mind(s, u, dt));
  }
  for (let u of s.units) u.alive && move(s, u, dt);
  for (let q of s.shots) {
    if (((q.t += dt), !q.splash && q.to)) {
      let b = s.byId.get(q.to);
      b?.alive && b.u && ((q.x1 = b.x), (q.y1 = b.y));
    }
    q.t >= q.T && (burst(s, q), (q.gone = !0));
  }
  s.shots.some((q) => q.gone) && (s.shots = s.shots.filter((q) => !q.gone));
  for (let w of s.wrecks) w.age += dt;
  s.tick % 20 === 0 &&
    ((s.wrecks = s.wrecks.filter((w) => w.t > 1 && w.age < 150)),
    (s.units = s.units.filter(
      (u) =>
        u.alive ||
        (u.dead < (u.K.squad ? 7.5 : 150) && (u.K.squad || u.dead < 4 || s.wrecks.some((w) => w.id === u.id))) ||
        (s.byId.delete(u.id), !1),
    )),
    (s.works = s.works.filter((w) => w.alive || w.dead < 40 || (s.byId.delete(w.id), !1))));
}
function gate(s, w) {
  let f2 = w.team ? PI : 0,
    R = w.r + 3.2;
  for (let a of [w.kind === 'foundry' ? w.h : f2, f2, f2 + 0.8, f2 - 0.8, f2 + 1.6, f2 - 1.6, f2 + PI]) {
    let x2 = w.x + cos(a) * R,
      y2 = w.y + sin(a) * R;
    if (inField(x2, y2, 4) && !s.solid[cellOf(x2, y2)] && s.room[cellOf(x2, y2)] > 1.5) return [x2, y2, a];
  }
  let [x, y] = free(s, w.x + cos(f2) * R, w.y + sin(f2) * R);
  return [x, y, f2];
}
function gunner(s, w, dt) {
  ((w.cool -= dt), (++w.scan % 8 === 0 || !s.byId.get(w.target)?.alive) && (w.target = pick(s, w, w.K.range)));
  let b = s.byId.get(w.target);
  if (!b?.alive || reachTo(w, b) > w.K.range) {
    w.turret += wrap((w.team ? PI : 0) + 0.5 * sin(s.time * 0.4 + w.id) - w.turret) * dt * 0.7;
    return;
  }
  let p = aim(w, b),
    a = wrap(atan2(p[1] - w.y, p[0] - w.x) - w.turret),
    m = 3 * dt;
  ((w.turret += max2(-m, min2(m, a))), w.cool <= 0 && abs(a) < 0.15 && s.side[w.team].power >= 0.35 && shoot(s, w, b));
}
function mind(s, u, dt) {
  let K2 = u.K;
  if (((u.cool -= dt), (u.go = null), K2.haul)) return dig(s, u, dt);
  K2.mend &&
    near(s, u.x, u.y, K2.aura, (o) => {
      o !== u && o.team === u.team && !o.K.squad && o.hp < o.max && ((o.hp = min2(o.max, o.hp + K2.mend * dt)), (o.mended = s.time));
    });
  let wit = s.side[u.team].wits,
    act0 = wit ? sense(s, u, dt) : !1,
    b = s.byId.get(u.target);
  if (u.order !== 'idle') u.postT = s.time;
  if ((b && !b.alive && (b = null), u.order === 'hit')) b || ((u.order = 'push'), (u.target = 0));
  else if (++u.scan % 8 === 0 || !b) {
    let leash = u.order === 'push' || (u.order === 'idle' && !u.hold) ? max2(K2.range + 7, min2(K2.sight, K2.range + 14)) : K2.range;
    if (
      ((u.target = K2.range ? pick(s, u, leash) : 0),
      (b = s.byId.get(u.target)),
      b && b.u && (b.eyed = (b.eyed || 0) + 1),
      !b && u.order === 'idle' && !u.hold && K2.range && s.time - (u.hurtT || -9) < 1)
    ) {
      let e = s.byId.get(u.hurtBy);
      e?.alive && hypot(e.x - u.hx, e.y - u.hy) < 46 && K2.vs[e.K.armour] && ((u.target = e.id), (b = e));
    }
  }
  let d = 1e9,
    can = !1;
  if (b) {
    d = reachTo(u, b);
    let p = aim(u, b);
    can = d <= K2.range + 0.4 && !(K2.min && d < K2.min) && (K2.lob || K2.air || b.K.air || !wall(s, u.x, u.y, p[0], p[1]));
    let a = atan2(p[1] - u.y, p[0] - u.x),
      e = wrap(a - u.turret),
      m = (K2.tool === 'claw' ? 9 : 4.2) * dt;
    ((u.turret += max2(-m, min2(m, e))), can && u.cool <= 0 && abs(e) < 0.22 && shoot(s, u, b));
  } else {
    // nothing to shoot: look about
    let e = wrap(u.h + (u.walk < 0.4 && wit ? 0.9 * sin(s.time * 0.35 + u.id * 1.7) * sat(sin(s.time * 0.21 + u.id)) : 0) - u.turret);
    u.turret += max2(-2.4 * dt, min2(2.4 * dt, e));
  }
  if (K2.squad) {
    let p = b && (b.u ? b : { x: b.x, y: b.y });
    u.scan % 8 === 1 && (u.cov = p && u.walk < 1.5 ? cover(s, u.x, u.y, p.x, p.y) : 0);
  }
  if (act0) return;
  if (u.order === 'go') ((u.go = [u.gx, u.gy]), there(s, u, dt) && ((u.order = 'idle'), (u.hx = u.gx), (u.hy = u.gy)));
  else if (b && (u.order === 'push' || u.order === 'hit' || (u.order === 'idle' && !u.hold)))
    if (u.job?.k === 'scout' || (u.order === 'idle' && !u.job && hypot(b.x - u.hx, b.y - u.hy) > K2.range + 26))
      ((u.target = 0), (u.go = hypot(u.x - u.hx, u.y - u.hy) > 3 ? [u.hx, u.hy] : null));
    else if (can) {
      if (K2.range > 30 && b.u && b.K.range && d < K2.range * 0.45 && !K2.air && u.order !== 'hit') {
        let a = atan2(u.y - b.y, u.x - b.x);
        u.go = [u.x + cos(a) * 6, u.y + sin(a) * 6];
      } else if (wit && u.order !== 'hit' && K2.range > 10) {
        // keep finding a better place to shoot from: cover, elbow room, the right distance
        if (s.time > (u.spotT || 0)) ((u.spotT = s.time + 1.7 + rnd(s) * 1.6), (u.spot = perch(s, u, b)));
        u.spot && hypot(u.spot[0] - u.x, u.spot[1] - u.y) > 0.9 && (u.go = u.spot);
      }
    } else {
      let p = aim(u, b);
      if (K2.min && d < K2.min) {
        let a = atan2(u.y - p[1], u.x - p[0]);
        u.go = [u.x + cos(a) * 9, u.y + sin(a) * 9];
      } else u.go = [p[0], p[1]];
    }
  else
    u.order === 'push' || u.order === 'hit'
      ? ((u.go = [u.gx, u.gy]), there(s, u, dt) && ((u.order = 'idle'), (u.hx = u.x), (u.hy = u.y)))
      : u.order === 'idle' && hypot(u.x - u.hx, u.y - u.hy) > (u.hold ? 2 : 4.5) && (u.go = [u.hx, u.hy]);
  b || (u.spot = null);
}
function there(s, u, dt) {
  let d = hypot(u.x - u.gx, u.y - u.gy);
  return d < 1.1
    ? !0
    : (d < 16 && u.walk < u.K.speed * 0.22 ? (u.stuck += dt) : (u.stuck = max2(0, u.stuck - dt)), u.stuck > (d < 6 ? 0.8 : 2.2));
}
function dig(s, u, dt) {
  let K2 = u.K;
  if (u.order !== 'dig') {
    u.order === 'go'
      ? ((u.go = [u.gx, u.gy]), there(s, u, dt) && ((u.order = 'idle'), (u.hx = u.x), (u.hy = u.y), (u.rest = 0)))
      : !u.hold && (u.rest = (u.rest || 0) + dt) > 7 && ((u.order = 'dig'), (u.job = 'seek'), (u.near = null));
    return;
  }
  if (s.side[u.team].wits && s.time - (u.hurtT ?? -99) < 4 && u.job !== 'weigh') {
    let foe = s.byId.get(u.hurtBy);
    if (foe?.alive && hypot(foe.x - u.x, foe.y - u.y) < 48) {
      let h = nearSmelter(s, u);
      if (h && hypot(h.x - u.x, h.y - u.y) > 14) {
        (bark(s, u, 'Badger under fire. Running'), (u.go = dock(s, h)));
        return;
      }
    }
  }
  if (u.job === 'seek') {
    if (u.load >= K2.haul * 0.98) {
      u.job = 'haul';
      return;
    }
    if (s.tick % 4 !== u.id % 4) return;
    let o0 = u.near || [u.x, u.y],
      home = nearSmelter(s, u),
      best = null,
      bs = 1e9,
      others = s.units.filter((o) => o !== u && o.alive && o.K.haul && o.at && (o.job === 'go' || o.job === 'dig')),
      busy = (x, y) => others.some((o) => hypot(o.at[0] - x, o.at[1] - y) < 5.4);
    for (let w of s.wrecks) {
      if ((w.by && w.by !== u.id && s.byId.get(w.by)?.alive) || (s.fogOn && !s.seen[u.team][fogCell(w.x, w.y)]) || busy(w.x, w.y)) continue;
      let d = hypot(w.x - u.x, w.y - u.y) * 0.7 + (home ? hypot(w.x - home.x, w.y - home.y) * 0.45 : 0) + risk(s, u.team, w.x, w.y);
      d < bs && d < 95 && ((bs = d), (best = { w }));
    }
    for (let o of s.ore) {
      if (
        o.t < 2 ||
        (o.by && o.by !== u.id && s.byId.get(o.by)?.alive) ||
        (s.fogOn && !s.seen[u.team][fogCell(o.x, o.y)]) ||
        busy(o.x, o.y)
      )
        continue;
      let d =
        hypot(o.x - o0[0], o.y - o0[1]) * 0.55 +
        hypot(o.x - u.x, o.y - u.y) * 0.4 +
        (home ? hypot(o.x - home.x, o.y - home.y) * 0.6 : 0) +
        risk(s, u.team, o.x, o.y);
      d < bs && ((bs = d), (best = { o }));
    }
    if (!best) {
      u.load > 1 && (u.job = 'haul');
      return;
    }
    (best.o
      ? ((u.node = best.o.id), (best.o.by = u.id), (u.wreck = 0), (u.at = [best.o.x, best.o.y]))
      : ((u.wreck = best.w.id), (best.w.by = u.id), (u.node = -1), (u.at = [best.w.x, best.w.y])),
      (u.job = 'go'),
      (u.wt = 0));
  }
  let src = u.wreck ? s.wrecks.find((w) => w.id === u.wreck) : s.ore[u.node];
  if (u.job === 'go') {
    if (!src || src.t <= 1) {
      u.job = 'seek';
      return;
    }
    ((u.go = u.at),
      (u.wt += dt),
      hypot(u.x - u.at[0], u.y - u.at[1]) < (src.work ? 6 : 3.4)
        ? (u.job = 'dig')
        : u.wt > 40 && (src && (src.by = -1), (u.job = 'seek'), (u.near = null)));
  } else if (u.job === 'dig') {
    if (!src || src.t <= 0) {
      ((u.job = u.load >= K2.haul * 0.75 ? 'haul' : 'seek'), src && (src.by = 0));
      return;
    }
    let e = wrap(atan2(u.at[1] - u.y, u.at[0] - u.x) - u.h);
    u.h += max2(-2 * dt, min2(2 * dt, e));
    let q = min2(15 * dt, src.t, K2.haul - u.load);
    ((src.t -= q),
      (u.load += q),
      (u.digging = s.time),
      u.wreck && (s.side[u.team].salvaged += q),
      u.load >= K2.haul - 0.01
        ? ((src.by = 0), (u.job = 'haul'), u.wreck || (u.near = [src.x, src.y]))
        : src.t <= 0.01 && ((src.by = 0), (src.t = 0), (u.job = 'seek')));
  } else if (u.job === 'haul') {
    let h = nearSmelter(s, u);
    if (!h) return;
    let p = dock(s, h);
    ((u.go = p),
      (hypot(u.x - p[0], u.y - p[1]) < 4.2 || reachTo(u, h) < K2.r + 2.2) &&
        ((u.job = 'weigh'), (u.at = [h.x, h.y]), (u.smelt = h.id), (h.busy = s.time)));
  } else if (u.job === 'weigh') {
    let h = s.byId.get(u.smelt);
    if (!h?.alive) {
      u.job = 'haul';
      return;
    }
    let e = wrap(atan2(u.at[1] - u.y, u.at[0] - u.x) - u.h);
    u.h += max2(-2 * dt, min2(2 * dt, e));
    let q = min2(75 * dt, u.load);
    u.load -= q;
    let S = s.side[u.team];
    ((S.tonnes += q * S.pace * (h.kind === 'keystone' ? 0.5 : 1)),
      (S.mined += q),
      (h.busy = s.time),
      u.load <= 0 && ((u.load = 0), (u.job = 'seek'), s.events.push({ type: 'weighed', team: u.team, x: h.x, y: h.y })));
  }
}
var risk = (s, team, x, y) => {
  let k = 0;
  for (let w of s.works) w.alive && w.team !== team && w.kn[team] && hypot(w.x - x, w.y - y) < 44 && (k += 45);
  return min2(k, 200);
};
function nearSmelter(s, u) {
  let b = null,
    d = 1e9;
  for (let w of s.works)
    if (w.alive && w.team === u.team && (w.kind === 'smelter' || w.kind === 'keystone') && w.built >= 1) {
      let q = hypot(w.x - u.x, w.y - u.y) + (w.kind === 'keystone' ? 400 : 0);
      q < d && ((d = q), (b = w));
    }
  return b;
}
function dock(s, w) {
  if (w.dockV === s.mapV) return w.dock;
  w.dockV = s.mapV;
  let a = w.h + PI / 2;
  for (let k of [a, a + PI, w.h, w.h + PI]) {
    let x = w.x + cos(k) * 9.5,
      y = w.y + sin(k) * 9.5;
    if (inField(x, y, 4) && !s.solid[cellOf(x, y)]) return (w.dock = [x, y]);
  }
  return (w.dock = free(s, w.x, w.y, 2));
}
function move(s, u, dt) {
  let K2 = u.K,
    wx = 0,
    wy = 0,
    want = 0;
  if (u.go) {
    let [tx, ty] = u.go,
      d = hypot(tx - u.x, ty - u.y);
    if (d > 0.6) {
      let ax = tx,
        ay = ty;
      if (!K2.air && !(d < 26 && walk(s, u.x, u.y, tx, ty, K2.r * 0.8))) {
        let gc = cellOf(tx, ty),
          stale = s.tick >= u.wt2 || hypot(u.wx - u.x, u.wy - u.y) < 2.2 || u.wg !== gc,
          key = gc * 2 + (K2.r > 2 ? 1 : 0);
        // a few new routes a tick, so a big order does not stall the frame
        if (stale && !s.fields.has(key)) s.routes > 3 && u.wt2 ? (stale = !1) : s.routes++;
        if (stale) {
          ((u.wg = cellOf(tx, ty)), (u.wt2 = s.tick + 7));
          let c = cellOf(u.x, u.y),
            D2 = flow(s, u.wg, K2.r > 2, c),
            px = u.x,
            py = u.y,
            ok = !1;
          for (let n = 0; n < 9; n++) {
            let b = c,
              bd = D2[c],
              i = c % GC,
              j = floor(c / GC);
            for (let q = 0; q < 8; q++) {
              let a = i + DX[q],
                e = j + DY[q];
              if (a < 0 || e < 0 || a >= GC || e >= GR) continue;
              let k = e * GC + a;
              D2[k] < bd && !(q > 3 && (s.solid[c + DX[q]] || s.solid[c + DY[q] * GC])) && ((bd = D2[k]), (b = k));
            }
            if (b === c) break;
            c = b;
            let qx = cx(c),
              qy = cy(c);
            if (n && !walk(s, u.x, u.y, qx, qy, min2(K2.r * 0.8, 1.7))) break;
            ((px = qx), (py = qy), (ok = !0));
          }
          ((u.wx = ok ? px : tx), (u.wy = ok ? py : ty));
        }
        ((ax = u.wx), (ay = u.wy));
      }
      let l = hypot(ax - u.x, ay - u.y) || 1;
      ((wx = (ax - u.x) / l),
        (wy = (ay - u.y) / l),
        (want = (u.pace && u.order === 'push' && !u.target ? u.pace : K2.speed) * min2(1, 0.25 + d / 4)));
    }
  }
  let sx = 0,
    sy = 0;
  near(s, u.x, u.y, K2.r + 4.5, (o, d2) => {
    if (o === u || !!o.K.air != !!K2.air || (u.slip > s.time && !o.go)) return;
    let d = sqrt(d2) || 0.01,
      g = K2.r + o.K.r + (K2.squad && o.K.squad ? 0.55 : 0.95) - d;
    if (g > 0) {
      let m = o.K.r > K2.r * 1.4 ? 1.6 : o.go || !u.go ? 1 : 0.75,
        q = min2(1.4, g) * m;
      if (((sx += ((u.x - o.x) / d) * q), (sy += ((u.y - o.y) / d) * q), want && (o.x - u.x) * wx + (o.y - u.y) * wy > 0)) {
        let t = (u.id ^ o.id) & 1 ? 1 : -1;
        ((sx += -wy * q * 0.5 * t), (sy += wx * q * 0.5 * t));
      }
      u.go &&
        !o.go &&
        o.team === u.team &&
        o.order === 'idle' &&
        !o.digging &&
        ((o.x += ((o.x - u.x) / d) * q * dt * 2.4), (o.y += ((o.y - u.y) / d) * q * dt * 2.4));
    }
  });
  let turn3 = (K2.squad ? 9 : K2.air ? 3.4 : K2.type === 'Meks' ? 3.6 - K2.r * 0.55 : 2.7) * dt,
    v = 0;
  if (want) {
    let a = atan2(wy + sy * 0.35, wx + sx * 0.35),
      e = wrap(a - u.h);
    ((u.h = wrap(u.h + max2(-turn3, min2(turn3, e)))), (v = want * max2(0, cos(e)) * sqrt(max2(0, cos(e)))), abs(e) > 1.2 && (v = 0));
  }
  u.spd = (u.spd || 0) + (v - (u.spd || 0)) * min2(1, dt * (K2.squad ? 9 : K2.air ? 1.8 : 3.6));
  let sl = hypot(sx, sy),
    sk = sl > 1.6 ? (1.6 / sl) * 4.2 : 4.2,
    vx = cos(u.h) * u.spd + sx * sk,
    vy = sin(u.h) * u.spd + sy * sk,
    ox = u.x,
    oy = u.y;
  ((u.x += vx * dt),
    (u.y += vy * dt),
    (u.jam = want > 1 && hypot(u.x - u.px, u.y - u.py) < want * dt * 0.12 ? (u.jam || 0) + dt : max2(0, (u.jam || 0) - dt * 0.6)),
    u.jam > 1.6 && ((u.slip = s.time + 1.3), (u.jam = 0)));
  let slip = u.slip > s.time;
  if (!K2.air) {
    let r2 = K2.r * 0.8;
    for (let [x, y, R] of s.rocks) {
      let dx = u.x - x,
        dy = u.y - y,
        q = R + r2;
      if (dx * dx + dy * dy < q * q) {
        let d = hypot(dx, dy) || 0.01;
        ((u.x = x + (dx / d) * q), (u.y = y + (dy / d) * q));
      }
    }
    if (!slip) {
      for (let w2 of s.works)
        if (!(!w2.alive || abs(w2.x - u.x) > 20 || abs(w2.y - u.y) > 20))
          for (let [x, y, R] of w2.c) {
            let dx = u.x - x,
              dy = u.y - y,
              q = R + r2 * 0.45;
            if (dx * dx + dy * dy < q * q) {
              let d = hypot(dx, dy) || 0.01;
              ((u.x = x + (dx / d) * q), (u.y = y + (dy / d) * q));
            }
          }
    }
  }
  ((u.x = max2(-F.W / 2 + 3, min2(F.W / 2 - 3, u.x))),
    (u.y = max2(-F.H / 2 + 3, min2(F.H / 2 - 3, u.y))),
    (u.vx = (u.x - ox) / dt),
    (u.vy = (u.y - oy) / dt));
  let w = hypot(u.vx, u.vy);
  ((u.walk += (w - u.walk) * min2(1, dt * 8)), (u.phase += (u.walk * dt) / (K2.squad ? 3.5 : 2.1 * K2.h ** 0.62)));
}
