// THE WAR. One base against one landing: what may be built, how a battle starts and ends, and what travels in a link.
// Team 0 is always the attacker in a battle, team 1 the base. On the building screen the base is team 0 (your colours).
//
// A base:   [{ k: kind, x, y, rot, hold }]      x and y whole metres, rot 0 to 3 quarter turns, hold 1 = never leaves its post
// An army:  { rook: 3, marine: 2, ... }
// An order: { t: tick, c: 'push'|'go'|'hit'|'halt'|'free'|'wits', ids, x, y, id }
var VERSION = 1, // raise whenever the field, prices, strengths or rules change: links from before then cannot be replayed
  BUDGET = 3000,
  LIMIT = 300,
  STORM = 100, // seconds until the dust storm; it lasts 42
  RAISE = ['sentry', 'quill', 'muster', 'foundry', 'gantry', 'solar', 'reactor'],
  FIELDED = ['marine', 'jackal', 'rook', 'mantis', 'kestrel', 'harp', 'mule', 'petrel', 'anvil', 'goliath'],
  // the order of this list is the order in links: only ever add to the end
  CODE = ['sentry', 'quill', 'muster', 'foundry', 'gantry', 'solar', 'reactor', ...FIELDED],
  costOf = (k) => (WORKS[k] || UNITS[k]).cost,
  baseCost = (B) => B.reduce((a, b) => a + costOf(b.k), 0),
  armyCost = (A) => FIELDED.reduce((a, k) => a + (A[k] || 0) * costOf(k), 0),
  armySize = (A) => FIELDED.reduce((a, k) => a + (A[k] || 0), 0);
// What differs from Red Tonnage. Buildings that made things to order now send help on a timer, because nobody is home to order it.
Object.assign(WORKS.keystone, { hp: 7500, blurb: 'If it falls, the base falls.' });
Object.assign(WORKS.solar, { cost: 100, blurb: '60 power. Drops to under a third in the dust storm.' });
Object.assign(WORKS.reactor, { cost: 360, blurb: '220 power, storm or not. Goes up hard, so keep it clear.' });
Object.assign(WORKS.sentry, { power: -30, range: 38, need: null, blurb: 'Siege gun. Breaks meks. Cannot hit drones.' });
Object.assign(WORKS.quill, { power: -25, need: null, blurb: 'Rotary guns. For marines and drones.' });
Object.assign(WORKS.gantry, { need: null, blurb: 'Mends every mek that stands beside it.' });
Object.assign(WORKS.muster, { cost: 200, drip: 'marine', every: 35, blurb: 'Sends out fresh marines every 35 seconds.' });
Object.assign(WORKS.foundry, { cost: 380, need: null, drip: 'rook', every: 60, blurb: 'Sends out a new Rook every 60 seconds.' });
Object.assign(UNITS.kestrel, { cost: 380 });
Object.assign(UNITS.goliath, { cost: 1150 });
Object.assign(UNITS.petrel, { cost: 300, hp: 300 });
Object.assign(UNITS.jackal, { hp: 215 });
for (let k of [...FIELDED]) UNITS[k].need = null;

function drip(s, w, dt) {
  let S = s.side[w.team], K2 = w.K, U = UNITS[K2.drip];
  w.wait = (w.wait || 0) + dt * S.power;
  w.prog = w.wait / K2.every;
  if (w.wait < K2.every) return;
  w.wait = 0;
  let p = gate(s, w);
  for (let i = 0; i < (U.squad || 1); i++) {
    let u = spawn(s, w.team, U.id, p[0] + (i ? rnd(s) * 3 - 1.5 : 0), p[1] + (U.squad ? (i - 1) * 1.9 : 0), p[2]),
      [gx, gy] = roost(s, w.x + (w.team ? -1 : 1) * (w.r + 9), w.y, u);
    u.fresh = s.time;
    u.extra = 1;
    set(s, u, 'push', gx, gy, gx, gy, 0);
  }
  s.events.push({ type: 'made', id: w.id, kind: U.id, team: w.team, x: p[0], y: p[1] });
}
function judge(s) {
  let end = (win, why) => {
    s.over = { win, why, t: s.time, tick: s.tick };
    let k = s.works.find((w) => w.kind === 'keystone');
    s.events.push({ type: 'over', win, x: k.x, y: k.y });
  };
  if (s.tick >= s.limit) end(1, 'time');
  else if (!s.units.some((u) => u.alive && u.team === 0) && !s.shots.some((q) => q.team === 0)) end(1, 'wiped');
}
// Why this cannot stand here, or '' if it can. B is the rest of the base.
function canBase(s, B, k, x, y, rot) {
  let W = WORKS[k];
  if (W) {
    let c = footOf(W.foot, x, y, rot * 90);
    if (c.some(([a, b, r2]) => !inField(a, b, r2 + 2))) return 'Off the field';
    if (c.some(([a, , r2]) => a - r2 < ZONE)) return 'Past your line';
    for (let [a, b, r2] of c) {
      for (let m of s.rocks) if (hypot(a - m[0], b - m[1]) < r2 + m[2] + 0.8) return 'Rock in the way';
      let key = s.P.hq[1];
      if (hypot(a - key[0], b - key[1]) < r2 + 9 + 2.6) return 'Too close to the Keystone';
      for (let o of B) {
        let O = WORKS[o.k];
        if (O) {
          for (let q of footOf(O.foot, o.x, o.y, o.rot * 90)) if (hypot(a - q[0], b - q[1]) < r2 + q[2] + 2.6) return 'Too close to the ' + O.name.toLowerCase();
        } else if (hypot(a - o.x, b - o.y) < r2 + UNITS[o.k].r + (UNITS[o.k].squad ? 2.4 : 0.8)) return 'Something is standing there';
      }
    }
    return '';
  }
  let U = UNITS[k], R = U.squad ? 3 : U.r + 0.3;
  if (!inField(x, y, R + 2)) return 'Off the field';
  if (x - R < ZONE) return 'Past your line';
  if (!U.air) for (let m of s.rocks) if (hypot(x - m[0], y - m[1]) < R + m[2] + 0.4) return 'Rock in the way';
  if (!U.air && hypot(x - s.P.hq[1][0], y - s.P.hq[1][1]) < R + 9.6) return 'Too close to the Keystone';
  for (let o of B) {
    let O = WORKS[o.k];
    if (O) {
      if (!U.air) for (let q of footOf(O.foot, o.x, o.y, o.rot * 90)) if (hypot(x - q[0], y - q[1]) < R + q[2] + 0.5) return 'Too close to the ' + O.name.toLowerCase();
    } else {
      let V = UNITS[o.k];
      if (!!V.air === !!U.air && hypot(x - o.x, y - o.y) < R + (V.squad ? 3 : V.r + 0.3)) return 'Something is standing there';
    }
  }
  return '';
}
// A whole base, checked piece by piece in order. Links are only text, so never trust one.
function badBase(B) {
  if (!Array.isArray(B) || !B.length || B.length > 60 || baseCost(B) > BUDGET) return true;
  let s = blank(), done = [];
  for (let b of B) {
    if (canBase(s, done, b.k, b.x, b.y, b.rot)) return true;
    done.push(b);
  }
  return false;
}
var blank0 = null,
  blank = () => (blank0 ||= createMatch({ map: 0, seed: 1, fog: false, tonnes: [0, 0] }));
// Put one piece of a base on the field. Returns the building or the units it became.
function raise(s, team, b) {
  if (WORKS[b.k]) {
    let w = addWork(s, team, b.k, b.x, b.y, b.rot * 90, true);
    w.known = true;
    return [w];
  }
  let U = UNITS[b.k], n = U.squad || 1, out = [];
  for (let i = 0; i < n; i++) {
    let u = spawn(s, team, b.k, b.x + (n > 1 ? [-1.1, 0.9, -1.1][i] : 0), b.y + (n > 1 ? (i - 1) * 2 : 0), team ? PI : 0);
    u.hold = !!b.hold;
    u.postT = -9;
    out.push(u);
  }
  return out;
}
// The building screen: your base in your colours, nothing moving
function makeYard(B) {
  let s = createMatch({ map: 0, seed: 1, fog: false, tonnes: [0, 0] });
  s.storm.next = 1e9;
  s.derived = [];
  let k = addWork(s, 0, 'keystone', ...s.P.hq[1], 180, true);
  k.known = true;
  for (let b of B) s.derived.push(raise(s, 0, b));
  tally(s);
  look(s);
  return s;
}
function makeWar({ seed, base, army }) {
  let s = createMatch({ map: 0, seed, fog: false, tonnes: [0, 0] });
  s.limit = LIMIT * 20;
  s.storm.next = STORM;
  s.side[0].wits = s.side[1].wits = 1;
  addWork(s, 1, 'keystone', ...s.P.hq[1], 180, true).known = true;
  for (let b of base) raise(s, 1, b);
  s.worth = baseCost(base) || 1;
  s.lostT = 0;
  // the landing: short range in front, long range behind
  let kinds = FIELDED.filter((k) => army[k]).sort((p, q) => rankOf(p) - rankOf(q) || FIELDED.indexOf(p) - FIELDED.indexOf(q)),
    [lx, ly] = s.P.hq[0];
  s.landed = [];
  for (let k of kinds)
    for (let i = 0; i < army[k] * (UNITS[k].squad || 1); i++) {
      let u = spawn(s, 0, k, -500, -500),
        [x, y] = roost(s, lx + 12 - rankOf(k) * 7, ly, u);
      u.x = u.px = u.hx = u.gx = u.wx = x;
      u.y = u.py = u.hy = u.gy = u.wy = y;
      s.landed.push(u.id);
    }
  tally(s);
  look(s);
  s.events.length = 0;
  s.sent = s.landed.length;
  return s;
}
var rankOf = (k) => {
  let K2 = UNITS[k];
  return K2.range && K2.range < 10 ? 0 : K2.range > 45 || K2.mend ? 3 : K2.range > 34 && k !== 'goliath' ? 2 : K2.armour === 'heavy' ? 0 : 1;
};
// The one door through which a player's orders reach the rules, live or in a replay, so both do exactly the same thing
function carry(s, o) {
  let ids = s.landed.filter((i) => o.ids.includes(i) && s.byId.get(i)?.alive);
  if (o.c === 'wits') {
    s.side[0].wits = s.side[0].wits ? 0 : 1;
    if (!s.side[0].wits) for (let u of s.units) u.team === 0 && drop0(s, u);
    return;
  }
  if (!ids.length) return;
  if (o.c === 'halt') halt(s, ids);
  else if (o.c === 'free') for (let i of ids) { let u = s.byId.get(i); u.hold = false; u.postT = s.time - 9; }
  else if (o.c === 'hit') {
    let e = s.byId.get(o.id);
    e?.alive && order(s, ids, 'hit', e.x, e.y, e.id);
  } else order(s, ids, o.c, o.x, o.y);
}
// A number that differs if two devices ended a battle even slightly differently
function mark16(s) {
  let h = 2166136261, f = new DataView(new ArrayBuffer(8)),
    add = (v) => { f.setFloat64(0, v); for (let i = 0; i < 8; i++) h = Math.imul(h ^ f.getUint8(i), 16777619); };
  for (let u of s.units) (add(u.x), add(u.y), add(u.hp));
  for (let w of s.works) add(w.hp);
  add(s.seed);
  return (h ^ (h >>> 16)) & 65535;
}
function tell(s) {
  let k = s.works.find((w) => w.kind === 'keystone');
  return {
    win: s.over.win, why: s.over.why, tick: s.over.tick,
    left: s.units.filter((u) => u.alive && u.team === 0).length,
    foes: s.units.filter((u) => u.alive && u.team === 1).length + s.works.filter((w) => w.alive && w.K.gun).length,
    key: k ? ceil((100 * max2(0, k.hp)) / k.max) : 0,
    broke: min2(100, round((100 * s.lostT) / s.worth)),
    mark: mark16(s),
  };
}

// ---------------------------------------------------------------- links
// Bits, then base64url. A 16-bit check at the end catches links a chat app has cut short.
var WHY = ['keystone', 'time', 'wiped'], ACTS = ['push', 'go', 'hit', 'halt', 'free', 'wits'],
  tidy = (v) => [...String(v ?? '').replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 14).join('').trim();
function Bits(src) {
  let a = src || [], n = 0, api = {
    a,
    put(v, w) { for (let i = w - 1; i >= 0; i--) { n % 8 || a.push(0); a[n >> 3] |= ((v >> i) & 1) << (7 - (n % 8)); n++; } return api; },
    get(w) { let v = 0; for (let i = 0; i < w; i++) { if (n >> 3 >= a.length) throw Error('short'); v = v * 2 + ((a[n >> 3] >> (7 - (n % 8))) & 1); n++; } return v; },
    // whole numbers, five bits at a time
    num(v) { do { api.put((v > 31 ? 32 : 0) | (v & 31), 6); v = floor(v / 32); } while (v); return api; },
    big() { let v = 0, k = 1, b; do { b = api.get(6); v += (b & 31) * k; k *= 32; } while (b > 31 && k < 1e9); return v; },
    str(t) { let b = new TextEncoder().encode(t); api.num(b.length); for (let c of b) api.put(c, 8); return api; },
    text() { let L = api.big(), b = []; if (L > 80) throw Error('long'); for (let i = 0; i < L; i++) b.push(api.get(8)); return new TextDecoder().decode(new Uint8Array(b)); },
  };
  return api;
}
var sum16 = (a) => { let h = 2166136261; for (let v of a) h = Math.imul(h ^ v, 16777619); return (h ^ (h >>> 16)) & 65535; },
  seal = (B) => { let c = sum16(B.a), t = ''; for (let v of [...B.a, c >> 8, c & 255]) t += String.fromCharCode(v); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  open0 = (t) => {
    let a = [...atob(t.replace(/-/g, '+').replace(/_/g, '/'))].map((c) => c.charCodeAt(0)), c = a.splice(-2);
    if (a.length < 3 || sum16(a) !== c[0] * 256 + c[1]) throw Error('damaged');
    return Bits(a);
  },
  putBase = (B, base) => { B.num(base.length); for (let b of base) { B.put(CODE.indexOf(b.k), 5).put(b.x - ZONE, 7).put(b.y + 70, 8); WORKS[b.k] ? B.put(b.rot, 2) : B.put(b.hold ? 1 : 0, 1); } return B; },
  getBase = (B) => {
    let n = B.big(), out = [];
    if (n > 60) throw Error('long');
    for (let i = 0; i < n; i++) {
      let k = CODE[B.get(5)], b = { k, x: B.get(7) + ZONE, y: B.get(8) - 70, rot: 0, hold: 0 };
      if (!k) throw Error('kind');
      WORKS[k] ? (b.rot = B.get(2)) : (b.hold = B.get(1));
      out.push(b);
    }
    if (badBase(out)) throw Error('base');
    return out;
  };
// kind: 'b' a base to attack, 'r' a result. Everything the other side needs is inside.
function packBase(d) {
  return 'b=' + seal(putBase(Bits().put(VERSION, 8).str(tidy(d.by)), d.base));
}
function packResult(d) {
  let B = putBase(Bits().put(VERSION, 8).str(tidy(d.by)), d.base).str(tidy(d.from)), r = d.res;
  B.put(d.seed, 24).num(d.go).put(r.win, 1).put(WHY.indexOf(r.why), 2).num(r.tick).num(r.left).num(r.foes).put(r.key, 7).put(r.broke, 7).put(r.mark, 16);
  for (let k of FIELDED) B.num(d.army[k] || 0);
  // orders: the same units are usually sent again, so each different group is written once
  let last = 0, sets = [], ids = d.landed;
  B.num(d.ops.length);
  for (let o of d.ops) {
    B.num(o.t - last).put(ACTS.indexOf(o.c), 3);
    last = o.t;
    if (o.c === 'wits') continue;
    let key = o.ids.join(), i = sets.indexOf(key);
    if (i < 0) { B.num(0); for (let q of ids) B.put(o.ids.includes(q) ? 1 : 0, 1); sets.push(key); } else B.num(i + 1);
    if (o.c === 'hit') B.num(o.id);
    else if (o.c === 'push' || o.c === 'go') B.put(o.x + 110, 8).put(o.y + 70, 8);
  }
  d.mine ? putBase(B.put(1, 1), d.mine) : B.put(0, 1);
  return 'r=' + seal(B);
}
// Returns { kind, by, base, ... }, or { bad: 'old' | 'damaged' }, or null when there is no link
function readLink(hash) {
  let m = /^#?([br])=([\w-]+)$/.exec(hash || '');
  if (!m) return /^#?[br]=/.test(hash || '') ? { bad: 'damaged' } : null;
  try {
    let B = open0(m[2]);
    if (B.get(8) !== VERSION) return { bad: 'old' };
    let d = { kind: m[1], by: tidy(B.text()) || 'A stranger', base: getBase(B) };
    if (m[1] === 'b') return d;
    d.from = tidy(B.text()) || 'A stranger';
    d.seed = B.get(24);
    d.go = B.big();
    d.res = { win: B.get(1), why: WHY[B.get(2)] || 'time', tick: B.big(), left: B.big(), foes: B.big(), key: B.get(7), broke: B.get(7), mark: B.get(16) };
    d.army = {};
    for (let k of FIELDED) { let n = B.big(); n && (d.army[k] = n); }
    if (!armySize(d.army) || armyCost(d.army) > BUDGET) throw Error('army');
    let ids = makeWar(d).landed, n = B.big(), last = 0, sets = [];
    if (n > 3000) throw Error('long');
    d.ops = [];
    for (let i = 0; i < n; i++) {
      let o = { t: (last += B.big()), c: ACTS[B.get(3)], ids: [] };
      if (o.c !== 'wits') {
        let q = B.big();
        q ? (o.ids = sets[q - 1]) : sets.push((o.ids = ids.filter(() => B.get(1))));
        if (o.c === 'hit') o.id = B.big();
        else if (o.c === 'push' || o.c === 'go') ((o.x = B.get(8) - 110), (o.y = B.get(8) - 70));
      }
      if (!o.c || !o.ids) throw Error('order');
      d.ops.push(o);
    }
    d.mine = B.get(1) ? getBase(B) : null;
    return d;
  } catch { return { bad: 'damaged' }; }
}

// ---------------------------------------------------------------- ready-made bases, for practice and for a quick start
var P0 = (k, x, y, o = 0) => ({ k, x, y, rot: WORKS[k] ? o : 0, hold: WORKS[k] ? 0 : o }),
  READY = [
    { name: 'The Gate', note: 'Guns up front, meks behind.', base: [P0('sentry', 34, 8), P0('sentry', 34, -12), P0('quill', 46, -2), P0('quill', 52, 22), P0('solar', 92, 12, 1), P0('solar', 92, -12, 1), P0('gantry', 48, -24), P0('rook', 26, -2), P0('rook', 40, 18), P0('anvil', 40, -20), P0('marine', 28, 14), P0('marine', 28, -20), P0('kestrel', 56, 12)] },
    { name: 'The Barracks', note: 'Few guns. Plenty of company.', base: [P0('foundry', 50, -28), P0('muster', 54, 30), P0('solar', 88, 14, 1), P0('quill', 40, 2), P0('sentry', 44, -12), P0('rook', 30, 8), P0('rook', 30, -6), P0('kestrel', 52, 8), P0('harp', 56, -8), P0('mantis', 24, 14), P0('marine', 24, -14), P0('marine', 36, 16), P0('marine', 36, -14)] },
    { name: 'The Thorn', note: 'One big mek and a ring of guns.', base: [P0('sentry', 44, 14), P0('sentry', 44, -14), P0('sentry', 56, 28), P0('reactor', 94, 14, 1), P0('quill', 40, 0), P0('goliath', 30, 4)] },
  ],
  ARMIES = [
    { name: 'Hammer', army: { anvil: 2, rook: 5, marine: 4, mule: 1 } },
    { name: 'Long arm', army: { harp: 3, kestrel: 2, rook: 4, marine: 2 } },
    { name: 'Swarm', army: { mantis: 5, jackal: 6, marine: 8 } },
  ];
// A plain computer attacker: gather, then take the nearest thing in turn. Used behind the title and for testing.
function foreman(s) {
  let next = 0;
  return () => {
    if (s.time < next || s.over) return null;
    next = s.time + 4;
    let L = s.landed.map((i) => s.byId.get(i)).filter((u) => u?.alive);
    if (!L.length) return null;
    let mx = L.reduce((a, u) => a + u.x, 0) / L.length, my = L.reduce((a, u) => a + u.y, 0) / L.length,
      b = null, bs = 1e9;
    for (let w of s.works) {
      if (!w.alive || w.team !== 1) continue;
      let q = hypot(w.x - mx, w.y - my) - (w.K.gun ? 22 : 0) + (w.K.power > 0 && w.kind !== 'keystone' ? 30 : 0) - (s.time > 170 && w.kind === 'keystone' ? 60 : 0);
      q < bs && ((bs = q), (b = w));
    }
    let d = hypot(b.x - mx, b.y - my), k = max2(0, (d - 14) / d) , go = min2(1, 34 / (d || 1)), t = min2(k, go);
    return { c: 'push', ids: L.map((u) => u.id), x: round(mx + (b.x - mx) * t), y: round(my + (b.y - my) * t) };
  };
}
