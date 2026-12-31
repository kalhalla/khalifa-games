var { sin: sin2, cos: cos2, hypot: hypot2, PI: PI2, min: min3, max: max3, atan2: atan22 } = Math,
  HARD = [
    {
      name: 'Prospector',
      note: 'A slow rival who lets you find your feet.',
      pace: 0.62,
      think: 3,
      first: 430,
      wave: 4,
      grow: 1.3,
      cap: 14,
      guard: 2,
      badgers: 3,
      slug: !1,
    },
    {
      name: 'Foreman',
      note: 'Even terms. Raids early and keeps coming.',
      pace: 0.95,
      think: 1.3,
      first: 170,
      wave: 6,
      grow: 2.4,
      cap: 28,
      guard: 3,
      badgers: 4,
      slug: !0,
    },
    {
      name: 'Magnate',
      note: 'More ore, better aim, no patience.',
      pace: 1.08,
      think: 0.7,
      first: 125,
      wave: 7,
      grow: 3.4,
      cap: 42,
      guard: 5,
      badgers: 6,
      slug: !0,
    },
  ],
  PLAN = [
    'solar',
    'smelter',
    'muster',
    'foundry',
    'solar',
    'quill',
    'smelter',
    'array',
    'solar',
    'sentry',
    'foundry',
    'solar',
    'gantry',
    'reactor',
    'sentry',
    'quill',
    'link',
    'sentry',
    'foundry',
    'quill',
    'smelter',
  ];
function createAI(team, level) {
  let H2 = HARD[level],
    A = { team, H: H2, level, t: 1, wave: 0, want: H2.wave, mode: 'gather', force: [], next: H2.first, mood: 0, lastDef: -99 };
  return Object.assign(A, {
    think(s, dt) {
      ((A.t -= dt), !(A.t > 0 || s.over) && ((A.t = H2.think * (0.8 + 0.4 * rnd(s))), run(s, A)));
    },
  });
}
function run(s, A) {
  let { team, H: H2 } = A,
    S = s.side[team];
  ((S.wits = A.level ? 2 : 1), (S.reserve = !0));
  let
    me = s.works.filter((w) => w.alive && w.team === team),
    hq = me.find((w) => w.kind === 'keystone');
  if (!hq) return;
  let foe = s.works.find((w) => w.alive && w.team !== team && w.kind === 'keystone'),
    f2 = team ? -1 : 1,
    n = (k) => S.count[k] || 0,
    units = s.units.filter((u) => u.alive && u.team === team),
    army2 = units.filter((u) => !u.K.haul),
    badgers = units.length - army2.length + me.reduce((a, w) => a + w.queue.filter((k) => k === 'badger').length, 0),
    busy = me.filter((w) => w.built < 1).length,
    room = S.make - S.draw,
    got = {},
    want = null;
  if (busy < (A.level ? 2 : 1) + (S.tonnes > 1200 ? 1 : 0)) {
    if (n('smelter') && room < 25 && !me.some((w) => w.built < 1 && w.K.power > 0))
      want = S.has.array && S.tonnes > 700 ? 'reactor' : 'solar';
    else
      for (let k of PLAN)
        if (((got[k] = (got[k] || 0) + 1), !(WORKS[k].gun && n(k) >= H2.guard) && !(k === 'link' && !H2.slug) && n(k) < got[k])) {
          want = k;
          break;
        }
    if (want) {
      let K2 = WORKS[want];
      (!K2.need || S.has[K2.need]) && S.tonnes >= K2.cost && site(s, A, want, hq, f2);
    }
  }
  let saving = want && !WORKS[want].gun && S.tonnes < WORKS[want].cost + 260 && (army2.length > 6 || s.time < 100);
  if (S.has.foundry && badgers < min3(H2.badgers, n('smelter') * 2 + 1) && badgers < 2 + s.time / 90) train(s, team, 'badger');
  else if (!saving || s.time - (S.hurtAt?.[2] ?? -99) < 8) {
    let air = 0,
      men = 0,
      hv = 0;
    for (let u of s.units) u.alive && u.team !== team && (u.K.air ? air++ : u.K.squad ? men++ : u.K.armour === 'heavy' && hv++);
    let mix2 = [
        ['rook', 5],
        ['jackal', 1.5 + air * 1.6 + men * 0.25],
        ['mantis', 2.4],
        ['marine', 1.8 + air],
        ['kestrel', 1 + hv * (A.level ? 0.7 : 0.3)],
        ['harp', A.level ? 2 : 1.2],
        ['petrel', 1.4],
        ['mule', army2.length > 7 && !n('mule') ? 3 : 0],
        ['anvil', 3],
        ['goliath', S.tonnes > 1500 ? 5 : 1.5],
      ].filter(([k]) => (!UNITS[k].need || S.has[UNITS[k].need]) && S.has[UNITS[k].of] && army2.length < H2.cap + 8),
      q = me.filter((w) => (w.kind === 'foundry' || w.kind === 'muster') && w.built >= 1 && w.queue.length < 2);
    if (q.length && mix2.length) {
      let r2 = rnd(s) * mix2.reduce((a, m) => a + m[1], 0);
      for (let [k, w] of mix2)
        if ((r2 -= w) <= 0) {
          q.some((b) => b.kind === UNITS[k].of) && train(s, team, k);
          break;
        }
    }
  }
  for (let w of me) w.built >= 1 && w.hp < w.max * 0.7 && S.tonnes > 300 && (w.fix = !0);
  let gx = hq.x + f2 * 34,
    gy = hq.y - f2 * 4;
  for (let w of me) (w.kind === 'foundry' || w.kind === 'muster') && !w.rally && (w.rally = [gx, gy]);
  if (S.hurtAt && s.time - S.hurtAt[2] < 3 && s.time - A.lastDef > 4) {
    let foes = 0;
    if (
      (near(s, S.hurtAt[0], S.hurtAt[1], 40, (u) => {
        u.team !== team && foes++;
      }),
      foes)
    ) {
      A.lastDef = s.time;
      let home = army2.filter((u) => !A.force.includes(u.id) || hypot2(u.x - hq.x, u.y - hq.y) < 70);
      home.length &&
        order(
          s,
          home.map((u) => u.id),
          'push',
          S.hurtAt[0],
          S.hurtAt[1],
        );
    }
  }
  let living = () => A.force.map((i) => s.byId.get(i)).filter((u) => u?.alive && u.job?.k !== 'heal');
  if (A.mode === 'gather') {
    let ready = army2.filter((u) => hypot2(u.x - gx, u.y - gy) < 48 || hypot2(u.x - hq.x, u.y - hq.y) < 60),
      worth2 = ready.reduce((a, u) => a + (u.K.squad ? 0.34 : u.K.cost / 230), 0),
      tired = s.time - A.next > 80 && worth2 >= min3(A.want, H2.wave * 1.4);
    s.time > A.next &&
      (worth2 >= A.want || tired) &&
      foe &&
      s.time - A.lastDef > 6 &&
      ((A.mode = 'march'),
      (A.force = ready.map((u) => u.id)),
      (A.size = worth2),
      (A.aim = null),
      A.wave++,
      (A.want = min3(H2.cap * 0.8, A.want + H2.grow)));
  }
  if (A.mode === 'march') {
    let alive = living(),
      worth2 = alive.reduce((a, u) => a + (u.K.squad ? 0.34 : u.K.cost / 230) * (0.4 + (0.6 * u.hp) / u.max), 0);
    if (!alive.length || worth2 < A.size * 0.28)
      ((A.mode = 'gather'),
        (A.next = s.time + 35),
        alive.length &&
          order(
            s,
            alive.map((u) => u.id),
            'go',
            gx,
            gy,
          ),
        (A.force = []));
    else {
      let mx = alive.reduce((a, u) => a + u.x, 0) / alive.length,
        my = alive.reduce((a, u) => a + u.y, 0) / alive.length;
      if (!(A.aim && s.byId.get(A.aim))?.alive || s.time - A.aimT > 14) {
        let them = s.works.filter((w) => w.alive && w.team !== team),
          score = (w) =>
            hypot2(w.x - mx, w.y - my) -
            (w.kind === 'keystone' && them.length < 5 ? 80 : 0) -
            (w.kind === 'smelter' && A.wave % 2 ? 34 : 0) -
            (w.K.gun ? 8 : 0) +
            (w.kind === 'solar' ? 6 : 0),
          b = them.sort((p, q) => score(p) - score(q))[0];
        if (b) {
          ((A.aim = b.id), (A.aimT = s.time));
          let a = atan22(my - b.y, mx - b.x);
          order(
            s,
            alive.map((u) => u.id),
            'push',
            b.x + cos2(a) * (b.r + 5),
            b.y + sin2(a) * (b.r + 5),
          );
          let close = alive.filter((u) => hypot2(u.x - b.x, u.y - b.y) < 46 && u.K.vs?.work >= 1);
          close.length &&
            order(
              s,
              close.map((u) => u.id),
              'hit',
              b.x,
              b.y,
              b.id,
            );
        }
      }
    }
  }
  if (H2.slug && S.charge >= 1 && s.time - (A.shot || 0) > 20) {
    let best = null,
      bs = 0;
    for (let w of s.works)
      if (w.alive && w.team !== team) {
        let q = 0;
        for (let o of s.works) o.alive && o.team !== team && hypot2(o.x - w.x, o.y - w.y) < 17 && (q += o.K.cost || 600);
        (near(s, w.x, w.y, 15, (u) => {
          q += u.team === team ? -u.K.cost : u.K.cost;
        }),
          q > bs && ((bs = q), (best = w)));
      }
    best && bs > 500 && (strike(s, team, best.x, best.y), (A.shot = s.time));
  }
}
function site(s, A, kind, hq, f2) {
  let K2 = WORKS[kind],
    team = A.team,
    ax = hq.x,
    ay = hq.y;
  if (kind === 'smelter') {
    let b = null,
      bs2 = 1e9;
    if (
      (s.P.ore.forEach(([x, y, r2], i) => {
        if (s.ore.reduce((a, o) => a + (o.field === i ? o.t : 0), 0) < 500) return;
        let near0 = s.works
            .filter((w) => w.alive && w.team === team && w.kind === 'smelter')
            .reduce((a, w) => a + (hypot2(w.x - x, w.y - y) < 30 ? 60 : 0), 0),
          d = hypot2(x - hq.x, y - hq.y) + near0;
        d < bs2 && ((bs2 = d), (b = [x, y, r2]));
      }),
      b)
    ) {
      let a = atan22(hq.y - b[1], hq.x - b[0]);
      ((ax = b[0] + cos2(a) * (b[2] + 11)), (ay = b[1] + sin2(a) * (b[2] + 11)));
    }
  } else
    K2.gun
      ? ((ax += f2 * (24 + rnd(s) * 14)), (ay += (rnd(s) - 0.5) * 60))
      : kind === 'solar' || kind === 'reactor'
        ? ((ax -= f2 * 8), (ay += (rnd(s) < 0.5 ? -1 : 1) * (18 + rnd(s) * 26)))
        : ((ax += f2 * 12), (ay += (rnd(s) - 0.5) * 40));
  let best = null,
    bs = 1e9;
  for (let i = 0; i < 70; i++) {
    let a = rnd(s) * 2 * PI2,
      d = sqrt01(rnd(s)) * (10 + i * 0.6),
      x = ax + cos2(a) * d,
      y = ay + sin2(a) * d,
      rot = [0, 90, 180, 270][Math.floor(rnd(s) * 4)];
    if (canPlace(s, team, kind, x, y, rot)) continue;
    let q = hypot2(x - ax, y - ay);
    q < bs && ((bs = q), (best = [x, y, rot]));
  }
  best && place(s, team, kind, ...best);
}
