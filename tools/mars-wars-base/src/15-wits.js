// WITS. How meks and marines act for themselves.
//
// Every unit has a POST: the spot you last sent it to. While nobody is ordering it about it may take a JOB, go and do it,
// and come back to its post. An order from the player always wins and clears the job. "Hold" pins a unit: no jobs at all.
// A job works by moving the unit's idle spot (hx, hy), so all the old idle behaviour (fight what comes near) still applies.
//
//   lead()   once a second per side: looks at the whole field and hands out jobs
//   perch()  every couple of seconds per fighting unit: where should I stand to shoot from?
//   cover()  is there a rock or a wreck between me and that shooter?
//
// s.side[i].wits: 0 none, 1 defends itself and its neighbours, 2 also scouts, escorts, pickets and raids.
var CALM = 5, // seconds after an order or arrival before a unit thinks of something to do
  pw = (u) => (u.w ? (u.K.gun && u.built >= 1 ? 1.5 : 0) : (u.K.squad ? 0.34 : u.K.range ? u.K.cost / 230 : 0) * (0.4 + (0.6 * u.hp) / u.max)),
  bark = (s, u, text, gap = 5) => {
    let S = s.side[u.team];
    if (s.time - (u.said || -99) < 9 || s.time - (S.said?.[text] ?? -99) < gap) return;
    ((u.said = s.time), ((S.said ||= {})[text] = s.time), s.events.push({ type: 'bark', id: u.id, team: u.team, text }));
  },
  isFree = (s, u) =>
    u.alive && !u.K.haul && u.order === 'idle' && !u.hold && !u.job && s.time - (u.postT || 0) > CALM && u.hp > u.max * 0.45;
function give(s, u, k, x, y, secs, more) {
  if (!u.job) ((u.bx = u.hx), (u.by = u.hy));
  let [a, b] = k === 'scout' || k === 'heal' ? free(s, x, y, u.K.r) : roost(s, x, y, u);
  ((u.job = { k, x, y, t: s.time, till: s.time + secs, ...more }), (u.hx = u.gx = a), (u.hy = u.gy = b), (u.stuck = 0));
}
function drop0(s, u) {
  u.job && ((u.job = null), (u.hx = u.gx = u.bx), (u.hy = u.gy = u.by), (u.postT = s.time - CALM + 2));
}
// Total strength near a point, and who is there
function tallyAt(s, x, y, R, team, know) {
  let p = 0;
  near(s, x, y, R, (u) => {
    u.team === team && (know == null || sees(s, know, u.x, u.y)) && (p += pw(u));
  });
  for (let w of s.works) w.alive && w.K.gun && w.team === team && hypot(w.x - x, w.y - y) < R + 6 && (know !== 0 || w.known) && (p += pw(w));
  return p;
}
function lead(s, S) {
  let team = S.i,
    all = s.units.filter((u) => u.alive && u.team === team),
    hq = s.works.find((w) => w.alive && w.team === team && w.kind === 'keystone');
  // an attacking army has no Keystone: its landing point stands in for one
  if (!hq && s.limit && !team) hq = { x: s.P.hq[0][0], y: s.P.hq[0][1] };
  if (!hq) return;
  let f2 = team ? -1 : 1,
    fighters = all.filter((u) => u.K.range),
    ready = fighters.filter((u) => isFree(s, u)),
    out = fighters.filter((u) => u.job && u.job.k !== 'heal' && u.job.k !== 'patrol').length,
    // a general keeps most of its army for its own plans
    spare = () => (team && S.reserve ? out < 2 + fighters.length * 0.3 : !0),
    call = (x, y, R, need, k, secs, words, more, ok) => {
      let got = 0,
        first = null;
      for (let u of ready.filter((q) => !q.job && (!ok || ok(q))).sort((p, q) => hypot(p.x - x, p.y - y) - hypot(q.x - x, q.y - y))) {
        if (got >= need || hypot(u.x - x, u.y - y) > R) break;
        (give(s, u, k, x, y, secs, more), (got += pw(u)), (first ||= u), out++);
      }
      return (first && words && bark(s, first, words), got);
    };
  // --- finish or carry on the jobs already out
  for (let u of all) {
    let J = u.job;
    if (!J || u.K.haul) continue;
    if (J.k === 'heal') {
      (u.hp > u.max * 0.88 || s.time > J.till) && drop0(s, u);
      continue;
    }
    if (J.id) {
      let o = s.byId.get(J.id);
      if (!o?.alive || (J.k === 'mend' && o.hp > o.max * 0.97)) {
        drop0(s, u);
        continue;
      }
      if (hypot(o.x - J.x, o.y - J.y) > 5) {
        let a = u.id * 2.4,
          [x, y] = free(s, o.x + cos(a) * (o.K.r + u.K.r + 3), o.y + sin(a) * (o.K.r + u.K.r + 3), u.K.r);
        ((J.x = o.x), (J.y = o.y), (u.hx = x), (u.hy = y));
      }
    }
    // out of its depth: the enemy here is far stronger than us
    if (J.k !== 'mend' && u.target && s.tick % 40 === 0) {
      let us = tallyAt(s, u.x, u.y, 30, team),
        them = tallyAt(s, u.x, u.y, 42, 1 - team, team);
      if (them > us * 2.1 + 0.4 && hypot(u.x - hq.x, u.y - hq.y) > 60) {
        (bark(s, u, 'Too many. Pulling back'), drop0(s, u), (u.run = s.time + 6), (u.postT = s.time + 8));
        continue;
      }
    }
    (J.k === 'aid' || J.k === 'guard' || J.k === 'raid') && u.target && (J.till = max2(J.till, s.time + 5));
    if (s.time > J.till || (J.once && hypot(u.x - u.hx, u.y - u.hy) < 5)) drop0(s, u);
  }
  // --- 1. something of ours is being hit
  if (S.hurtAt && s.time - S.hurtAt[2] < 4) {
    let [x, y] = S.hurtAt,
      them = tallyAt(s, x, y, 44, 1 - team, team),
      us = tallyAt(s, x, y, 30, team);
    them > 0 && us < them * 1.5 && call(x, y, 230, them * 1.6 - us, 'guard', 14, 'On our way');
  }
  // --- 2. march to the sound of the guns
  let fights = [];
  for (let u of fighters) {
    if (!u.target || (u.kick > 2.5 && u.flash > 2)) continue;
    let F0 = fights.find((q) => hypot(q.x - u.x, q.y - u.y) < 28);
    F0 ? F0.n++ : fights.push({ x: u.x, y: u.y, n: 1, u });
  }
  for (let q of fights.slice(0, 4)) {
    let them = tallyAt(s, q.x, q.y, 46, 1 - team, team),
      us = tallyAt(s, q.x, q.y, 34, team);
    if (them > 0.3 && us < them * 1.7) call(q.x, q.y, 105, them * 1.8 - us, 'aid', 9, 'Moving to help', null, (u) => hypot(u.x - q.x, u.y - q.y) > 24);
  }
  // --- 3. Mules look for the wounded
  for (let u of all)
    if (u.K.mend && u.order === 'idle' && !u.hold && !u.job && s.time - (u.postT || 0) > 2) {
      let b = null,
        bs = 1e9;
      for (let o of all) {
        if (o === u || o.K.squad || o.hp > o.max * 0.8 || (o.job && o.job.k === 'heal')) continue;
        let d = hypot(o.x - u.x, o.y - u.y) + (o.hp / o.max) * 50;
        d < bs && d < 170 && ((bs = d), (b = o));
      }
      b && (give(s, u, 'mend', b.x, b.y, 40, { id: b.id }), bark(s, u, 'Hold still, mending'));
    }
  if (S.wits < 2) return;
  // --- 4. eyes out
  let scouts = all.filter((u) => u.job?.k === 'scout').length;
  if (scouts < (all.length > 14 ? 2 : 1) && s.time > 20 && spare()) {
    let u = ready.find((q) => !q.job && q.K.speed > 11 && !q.K.air) || ready.find((q) => !q.job && q.K.air);
    if (u) {
      let b = null,
        bs = -1e9;
      for (let i = 0; i < 26; i++) {
        let o = i < s.P.ore.length ? s.P.ore[i] : [(rnd(s) - 0.5) * (F.W - 20), (rnd(s) - 0.5) * (F.H - 20)],
          c = fogCell(o[0], o[1]),
          last = (S.eyed ||= {})[(floor(o[0] / 30) + 20) * 50 + floor(o[1] / 30)] ?? -200,
          danger = 0;
        for (let w of s.works) w.alive && w.team !== team && (w.known || team) && hypot(w.x - o[0], w.y - o[1]) < 52 && (danger += w.K.gun ? 60 : 25);
        let sc =
          (team === 0 && !s.seen[c] ? 110 : 0) +
          min2(150, s.time - last) * 0.5 -
          hypot(o[0] - u.x, o[1] - u.y) * 0.45 -
          min2(danger, 160) +
          rnd(s) * 14 +
          (i < s.P.ore.length ? 14 : 0);
        sc > bs && ((bs = sc), (b = o));
      }
      b &&
        bs > 0 &&
        ((S.eyed[(floor(b[0] / 30) + 20) * 50 + floor(b[1] / 30)] = s.time),
        give(s, u, 'scout', b[0], b[1], 60, { once: 1 }),
        bark(s, u, 'Scouting ahead', 25));
    }
  }
  // --- 5. somebody should walk with the Badgers
  let far0 = all.filter((u) => u.K.haul && hypot(u.x - hq.x, u.y - hq.y) > 62);
  for (let b of far0) {
    let n = fighters.filter((u) => u.job?.id === b.id).length,
      more = ready.filter((u) => !u.job).length;
    n < 1 && more > 2 && spare() && call(b.x, b.y, 150, 0.6, 'escort', 60, 'Walking with the Badger', { id: b.id }, (u) => u.K.range < 40);
  }
  // --- 6. raids and pickets, a little at a time
  if (s.time < (S.nextJob || 45)) return;
  S.nextJob = s.time + 7;
  let idle = ready.filter((u) => !u.job && u.K.speed > 5);
  if (idle.length < 4 || !spare()) return;
  let cxy = idle.slice().sort((p, q) => (q.x - p.x) * f2)[0],
    band = idle
      .filter((u) => hypot(u.x - cxy.x, u.y - cxy.y) < 50)
      .sort((p, q) => q.K.speed - p.K.speed)
      .slice(0, max2(3, floor(idle.length * (team ? 0.4 : 0.6)))),
    power = band.reduce((a, u) => a + pw(u), 0),
    foe = s.works.find((w) => w.alive && w.team !== team && w.kind === 'keystone'),
    best = null,
    bs = 0;
  // Things worth hitting that the band can clearly beat. Never the Keystone or what stands round it: that is your call.
  let look0 = (o, worth0) => {
    if (foe && hypot(o.x - foe.x, o.y - foe.y) < 55) return;
    let d = hypot(o.x - cxy.x, o.y - cxy.y);
    if (d > 210) return;
    let them = tallyAt(s, o.x, o.y, 44, 1 - team, team);
    if (power < them * 1.5 + 0.8) return;
    let sc = worth0 - d * 0.35 - them * 12;
    sc > bs && ((bs = sc), (best = o));
  };
  for (let w of s.works) w.alive && w.team !== team && (w.known || team) && look0(w, w.kind === 'smelter' ? 120 : 85);
  for (let u of s.units) u.alive && u.team !== team && u.K.haul && sees(s, team, u.x, u.y) && look0(u, 105);
  if (best && s.time > (S.nextRaid || 0)) {
    S.nextRaid = s.time + (team ? 45 : 25);
    for (let u of band) give(s, u, 'raid', best.x, best.y, 40);
    bark(s, band[0], best.K.haul ? 'Badger spotted. After it' : 'Weak spot. Going in');
    return;
  }
  // Stand on the next ore field out, so nobody takes it quietly
  let p0 = null,
    ps = 1e9;
  for (let [x, y] of s.P.ore) {
    let d = hypot(x - hq.x, y - hq.y);
    if (d < 60 || (foe && hypot(x - foe.x, y - foe.y) < d + 20) || fighters.some((u) => hypot(u.hx - x, u.hy - y) < 26)) continue;
    d < ps && ((ps = d), (p0 = [x, y]));
  }
  if (p0 && fighters.filter((u) => u.job?.k === 'picket').length < fighters.length * 0.35) {
    let n = 0;
    for (let u of idle) n < 3 && hypot(u.x - p0[0], u.y - p0[1]) < 190 && u.K.range < 45 && (give(s, u, 'picket', p0[0], p0[1], 70), n++);
    n && bark(s, idle[0], 'Taking that ore field', 20);
    return;
  }
  // Otherwise a pair walks the edge of its ground
  if (fighters.filter((u) => u.job?.k === 'patrol').length < 3) {
    let u = idle[floor(rnd(s) * idle.length)],
      a = rnd(s) * 2 * PI,
      d = 14 + rnd(s) * 16;
    for (let o of idle.filter((q) => hypot(q.hx - u.hx, q.hy - u.hy) < 9).slice(0, 3)) give(s, o, 'patrol', o.hx + cos(a) * d, o.hy + sin(a) * d, 25, { once: 1 });
  }
}
// How well a spot is covered from a shooter: 0 none, 1 good
function cover(s, x, y, fx0, fy0) {
  let d = hypot(fx0 - x, fy0 - y) || 1,
    ax = (fx0 - x) / d,
    ay = (fy0 - y) / d;
  for (let m of s.rocks) {
    let dx = m[0] - x,
      dy = m[1] - y,
      g = m[2] + 3;
    if (dx > g || dx < -g || dy > g || dy < -g) continue;
    let l = hypot(dx, dy) || 0.01;
    if (l < g && (dx * ax + dy * ay) / l > (m[3] === 2 ? 0.35 : -0.15)) return 1;
  }
  for (let w of s.wrecks) {
    if (w.work || w.t <= 1) continue;
    let dx = w.x - x,
      dy = w.y - y,
      l = hypot(dx, dy) || 0.01;
    if (l < 4.6 && (dx * ax + dy * ay) / l > 0.35) return 1;
  }
  return 0;
}
// Where should this unit stand to shoot at b?
function perch(s, u, b) {
  let K2 = u.K,
    [bx, by] = aim(u, b),
    man = !!K2.squad,
    mates = [],
    C0 = [[u.x, u.y, 3.5]];
  near(s, u.x, u.y, 16, (o) => {
    o !== u && o.team === u.team && !!o.K.air === !!K2.air && mates.push([...(o.spot || [o.x, o.y]), o.K.r]);
  });
  if (man) {
    let add = (x, y, r2, low) => {
      if (hypot(x - u.x, y - u.y) > r2 + 15) return;
      let a = atan2(y - by, x - bx);
      for (let k of low ? [0, 0.7, -0.7] : [1.35, -1.35]) C0.push([x + cos(a + k) * (r2 + 1.7), y + sin(a + k) * (r2 + 1.7), 0]);
    };
    for (let m of s.rocks) add(m[0], m[1], m[2], m[3] === 2);
    for (let w of s.wrecks) !w.work && w.t > 1 && add(w.x, w.y, 2, !0);
  }
  let a0 = atan2(u.y - by, u.x - bx);
  for (let i = 0; i < 7; i++) {
    let a = a0 + (rnd(s) < 0.5 ? 1 : -1) * (0.7 + rnd(s) * 1.5),
      d = (man ? 2.5 : 4) + rnd(s) * (man ? 6 : 7);
    C0.push([u.x + cos(a) * d, u.y + sin(a) * d, 0]);
  }
  let best = null,
    bs = -1e9,
    want = K2.range * (K2.range > 34 ? 0.86 : 0.72),
    gap = man ? 3.4 : K2.r * 2 + 3.6;
  for (let [x, y, k] of C0) {
    if (!inField(x, y, 4)) continue;
    let c = cellOf(x, y);
    if (!K2.air && (s.solid[c] || s.room[c] < K2.r * 0.8)) continue;
    let d = b.u ? hypot(x - bx, y - by) - b.K.r : hypot(x - bx, y - by) - 5;
    if (d > K2.range - 1 || (K2.min && d < K2.min + 1)) continue;
    if (!K2.lob && !K2.air && !b.K.air && wall(s, x, y, bx, by)) continue;
    let sc = k - abs(d - want) * 0.22 - hypot(x - u.x, y - u.y) * 0.42 + (man ? 13 * cover(s, x, y, bx, by) : 0);
    for (let [p, q, r2] of mates) {
      let e = hypot(p - x, q - y),
        g = gap + (r2 > 1.2 ? r2 * 0.4 : 0);
      e < g && (sc -= (g - e) * 1.9);
    }
    sc > bs && ((bs = sc), (best = [x, y]));
  }
  return best;
}
// The moment-to-moment part. Returns true when it has already decided where the unit goes.
function sense(s, u, dt) {
  let K2 = u.K,
    S = s.side[u.team],
    calm = s.time - (u.hurtT ?? -99);
  // Get out from under a slug, whatever else is happening
  for (let q of s.slugs) {
    if (q.done || q.t < 0.7 + (u.id % 5) * 0.12) continue;
    let d = hypot(u.x - q.x, u.y - q.y);
    if (d < 19) {
      let a = d > 0.5 ? atan2(u.y - q.y, u.x - q.x) : u.id;
      ((u.go = [u.x + cos(a) * 12, u.y + sin(a) * 12]), bark(s, u, 'Incoming! Scatter', 3));
      return !0;
    }
  }
  if (K2.squad) u.low = calm < 1.3 && !u.cov;
  // Patch up, slowly, when nobody is shooting
  calm > 8 && u.hp < u.max * 0.7 && u.walk < 0.4 && (u.hp += u.max * 0.008 * dt);
  if (u.hold) return !1;
  // Men dive out of the way of shells they can see coming
  if (K2.squad && u.order !== 'go' && (u.dive || 0) < s.time - 3) {
    for (let q of s.shots)
      if (q.lob && q.team !== u.team && q.T - q.t > 0.35 && q.T - q.t < 1.1 && abs(q.x1 - u.x) < 5 && abs(q.y1 - u.y) < 5) {
        let a = atan2(u.y - q.y1, u.x - q.x1);
        ((u.dive = s.time), (u.diveTo = [u.x + cos(a) * 6, u.y + sin(a) * 6]));
        break;
      }
  }
  if (u.dive > s.time - 0.9) return ((u.go = u.diveTo), !0);
  if (u.run > s.time) {
    let h = s.P.hq[u.team];
    return ((u.go = [u.hx === u.bx ? u.hx : h[0], u.hx === u.bx ? u.hy : h[1]]), !0);
  }
  // Badly hurt meks leave the line if there is somewhere to be mended
  if (!K2.squad && K2.range && u.hp < u.max * 0.3 && calm < 4 && u.job?.k !== 'heal' && u.order !== 'hit' && u.order !== 'go' && u.scan % 4 === 0) {
    let b = null,
      bd = 190;
    for (let w of s.works) w.alive && w.team === u.team && w.K.mend && w.built >= 1 && hypot(w.x - u.x, w.y - u.y) < bd && ((bd = hypot(w.x - u.x, w.y - u.y)), (b = w));
    for (let o of s.units) if (o.alive && o.team === u.team && o.K.mend && o !== u && !o.target) {
      let d = hypot(o.x - u.x, o.y - u.y);
      d > 6 && d < min2(bd, 90) && ((bd = d), (b = o));
    }
    if (b) {
      // its post becomes wherever it was being sent, so it goes back to the fight once mended
      u.order === 'push' && ((u.order = 'idle'), (u.hx = u.gx), (u.hy = u.gy));
      let a = atan2(u.y - b.y, u.x - b.x) + (rnd(s) - 0.5) * 1.6,
        R = (b.w ? b.r : b.K.r) + K2.r + 2.5;
      (give(s, u, 'heal', b.x + cos(a) * R, b.y + sin(a) * R, 45), bark(s, u, 'Hit hard. Going for repairs'));
    }
  }
  if (u.job?.k === 'heal') return ((u.go = hypot(u.x - u.hx, u.y - u.hy) > 3 ? [u.hx, u.hy] : null), !0);
  return !1;
}
