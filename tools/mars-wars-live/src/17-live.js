// TWO PEOPLE. Both devices run this same battle and send each other only orders, so everything here must come out the same
// on both: no Math.random, no clock, no Math.sin (use XM), and no change to the battle except through carry().
var VERSION = 1, // raise whenever rules, prices or fields change: two different versions must never play each other
  OPEN = { tonnes: 2600, pace: 1.6 }, // a brisker start than Red Tonnage, for a match of about ten minutes
  LATE = 540, // seconds. From here both Keystones wear away, so a match always ends
  WEAR = 16, // strength lost a second
  ME = 0; // which side this device plays. Only the picture and the buttons may look at it, never the rules

function makeLive({ map, seed }) {
  let s = createMatch({ map, seed, tonnes: [OPEN.tonnes, OPEN.tonnes], pace: [OPEN.pace, OPEN.pace] });
  s.live = 1;
  return s;
}
function late(s) {
  if (!s.live || s.over) return;
  if (s.tick === (LATE - 60) * 20) s.events.push({ type: 'lateSoon' });
  if (s.tick < LATE * 20) return;
  if (s.tick === LATE * 20) s.events.push({ type: 'late' });
  let k = s.works.filter((w) => w.alive && w.kind === 'keystone');
  if (k.length < 2) return;
  for (let w of k) { w.fix = !1; w.hp -= WEAR * DT; }
  let gone = k.filter((w) => w.hp <= 0).sort((a, b) => a.hp - b.hp || s.side[a.team].killed - s.side[b.team].killed);
  gone[0] && fall(s, gone[0], null);
}
// Unit lists travel as text: how far each number is from the one before, one letter for small steps
var A62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
  putIds = (ids) => {
    let t = '', last = 0;
    for (let i of ids.slice().sort((a, b) => a - b)) { let d = i - last; last = i; t += d < 60 ? A62[d] : '-' + A62[floor(d / 3600) % 60] + A62[floor(d / 60) % 60] + A62[d % 60]; }
    return t;
  },
  getIds = (t) => {
    let out = [], last = 0;
    t = String(t);
    for (let i = 0; i < t.length && out.length < 400; i++) {
      let d = t[i] === '-' ? A62.indexOf(t[++i]) * 3600 + A62.indexOf(t[++i]) * 60 + A62.indexOf(t[++i]) : A62.indexOf(t[i]);
      out.push((last += d));
    }
    return out;
  },
  tenth = (v) => Math.round(v * 10) / 10;
// The one way a person changes the battle. `c` came over the network, so check all of it.
//   ['o', how, x, y, target, ids]  ['h', ids] hold  ['f', ids] free  ['p', kind, x, y, rot] print  ['t', kind] train  ['c', kind] cancel
//   ['r', id, x, y] gather here  ['x', id] repair on or off  ['s', id] recycle  ['k', x, y] slug  ['w'] own judgement on or off  ['q'] give up
function carry(s, team, c) {
  if (!Array.isArray(c) || s.over) return;
  let own = (i) => { let o = s.byId.get(i); return o && o.alive && o.team === team ? o : null; },
    mineOf = (t) => getIds(t).filter((i) => own(i)?.u),
    at = (x, y) => typeof x === 'number' && typeof y === 'number' && abs(x) <= F.W / 2 && abs(y) <= F.H / 2,
    k = c[0];
  if (k === 'o') {
    if (!['push', 'go', 'hit'].includes(c[1])) return;
    let ids = mineOf(c[5]);
    if (c[1] === 'hit') { let e = s.byId.get(c[4]); e?.alive && order(s, ids, 'hit', e.x, e.y, e.id); }
    else at(c[2], c[3]) && order(s, ids, c[1], c[2], c[3]);
  } else if (k === 'h') halt(s, mineOf(c[1]));
  else if (k === 'f') for (let i of mineOf(c[1])) { let u = own(i); u.hold = !1; u.postT = s.time - 9; }
  else if (k === 'p') {
    if (!(BUILD.includes(c[1]) || GUARD.includes(c[1])) || !at(c[2], c[3]) || ![0, 90, 180, 270].includes(c[4])) return;
    place(s, team, c[1], c[2], c[3], c[4]) || s.events.push({ type: 'nope', team, kind: c[1] });
  } else if (k === 't') UNITS[c[1]] && Object.hasOwn(UNITS, c[1]) && train(s, team, c[1]);
  else if (k === 'c') Object.hasOwn(UNITS, c[1]) && cancel(s, team, c[1]);
  else if (k === 'r') { let w = own(c[1]); w?.w && at(c[2], c[3]) && (w.kind === 'foundry' || w.kind === 'muster') && (w.rally = [c[2], c[3]]); }
  else if (k === 'x') { let w = own(c[1]); w?.w && (w.fix = !w.fix); }
  else if (k === 's') { let w = own(c[1]); w?.w && recycle(s, w); }
  else if (k === 'k') at(c[1], c[2]) && strike(s, team, c[1], c[2]);
  else if (k === 'w') { let S = s.side[team]; S.wits = S.wits ? 0 : 2; if (!S.wits) for (let u of s.units) u.team === team && !u.K.haul && drop0(s, u); }
  else if (k === 'q') { s.quit = team; let w = s.works.find((q) => q.alive && q.team === team && q.kind === 'keystone'); w && fall(s, w, null); }
}
// A number that differs if two devices disagree about anything that matters
function mark32(s) {
  let h = 2166136261, f = new DataView(new ArrayBuffer(8)),
    add = (v) => { f.setFloat64(0, v || 0); for (let i = 0; i < 8; i++) h = Math.imul(h ^ f.getUint8(i), 16777619); };
  for (let u of s.units) u.alive && (add(u.id), add(u.x), add(u.y), add(u.hp));
  for (let w of s.works) w.alive && (add(w.id), add(w.hp), add(w.built));
  for (let S of s.side) add(S.tonnes);
  add(s.seed);
  return h >>> 0;
}

// ---------------------------------------------------------------- keeping two devices in step
// The battle is cut into turns of two ticks (a tenth of a second). A turn runs only when both players' orders for it are in,
// and an order given now is booked a few turns ahead so that it has time to cross. A slow line books further ahead by itself.
// Every message repeats whatever the other side has not confirmed yet, so nothing is lost when a line drops and comes back.
var TURN = 2;
function Lockstep({ me, send, now, maxLen = 540 }) {
  let my = [], his = [], L; // turn number -> list of orders
  return (L = {
    me, my, his, k: 0, ahead: 3, ack: 0, queue: [], waited: 0, owed: 0, owedSeen: 0, calmAt: 0, gap: 0, hisGap: 0, sentAt: 0, heardAt: now(), marks: {}, drift: 0, stuckAt: 0,
    say(c) { L.queue.push(c); },
    book() {
      while (my.length <= L.k + L.ahead) {
        let t = [], n = 0;
        while (L.queue.length && (n += JSON.stringify(L.queue[0]).length + 1) < 380) t.push(L.queue.shift());
        my.push(t);
      }
    },
    ready() { return L.k < his.length; },
    // orders for the turn about to run, always side 0 first
    take() { let a = my[L.k] || [], b = his[L.k]; L.k++; return me ? [b, a] : [a, b]; },
    flush(force) {
      let t = now();
      if (!force && t - L.sentAt < 95) return;
      L.sentAt = t;
      let list = [], size = 130, i = L.ack;
      for (; i < my.length; i++) { let q = JSON.stringify(my[i]).length + 1; if (size + q > maxLen) break; size += q; list.push(my[i].length ? my[i] : 0); }
      let ms = Object.entries(L.marks).slice(-1)[0];
      send({ k: 't', n: L.ack, c: list, a: his.length, e: L.k, g: Math.round(L.gap * 10) / 10, w: Math.round(L.waited), m: ms ? [+ms[0], ms[1]] : 0 });
    },
    hear(d) {
      let t = now();
      if (!Array.isArray(d.c) || !Number.isInteger(d.n)) return;
      L.heardAt = t;
      for (let i = 0; i < d.c.length; i++) if (d.n + i === his.length) his.push(Array.isArray(d.c[i]) ? d.c[i] : []);
      if (Number.isInteger(d.a)) L.ack = max2(L.ack, min2(my.length, d.a));
      L.gap = L.k - (+d.e || 0);
      L.hisGap = +d.g || 0;
      // he has been standing still waiting for me: book further ahead. Long quiet: come back in.
      let w = +d.w || 0;
      if (w - L.owedSeen > 50 && t - L.calmAt > 700) { L.ahead = min2(9, L.ahead + 1); L.calmAt = t; L.owedSeen = w; }
      else if (t - L.calmAt > 25000 && L.ahead > 3) { L.ahead--; L.calmAt = t; L.owedSeen = w; }
      if (Array.isArray(d.m) && L.marks[d.m[0]] != null && L.marks[d.m[0]] !== d.m[1] && !L.drift) L.drift = d.m[0] || 1;
    },
    // which of us is running ahead, in turns; the leader eases off
    lead() { return (L.gap - L.hisGap) / 2; },
  });
}
