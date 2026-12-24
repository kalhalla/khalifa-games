  // ============================================================
  // BOND (v0.27.0) — the moments between Elias and the robots.
  // Design: docs/ROBOT_MINDS.md (stage 3) and out_bond/DESIGN.md.
  //  - Elias's body only moves when the player presses.
  //  - One moment at a time. Each is a short script (a generator):
  //    `yield 0.5` waits, `yield [fn, max]` waits for fn or max seconds.
  //  - The stick, danger, scenes, memories and blackouts cut it at once.
  //    cut() is the only way out besides the script's own end, and both
  //    go through finish(), which hands every robot back to its mind.
  // ?nobond turns it off.
  // ============================================================
  const bond = (function () {
    const ON = !/[?&]nobond\b/.test(location.search), P0 = 0, L7 = 1, M8 = 2;
    const pp = player.pos, V = () => new THREE.Vector3(), rand = (a, b) => a + Math.random() * (b - a);
    const HOLD = 0.45, MAXT = 11.5;                       // tap or hold; the longest a moment may last (s)
    let T = 0, cur = null, press = null, offer = null, log = [];
    // ── what they remember ──
    const blank = () => ({ pat: 0, hug: 0, freed: 0, thanked: 0, dragged: 0, dragThanked: 0, n: 0 });
    const F = [blank(), blank(), blank()];
    const gifts = [];                                      // pebble kinds, in the order M-08 found them
    const dist = (i, p) => Math.hypot(robotStates[i].pos.x - (p || pp).x, robotStates[i].pos.z - (p || pp).z);
    const tier = (i) => { const a = robotMinds.M[i].affinity; return a < 0.45 ? 0 : a < 0.66 ? 1 : 2; };
    const speed = () => Math.hypot(player.vel.x, player.vel.z);
    const pushing = () => Math.abs(input.forward) > 0.08 || Math.abs(input.strafe) > 0.08 || !!input.jump;
    const o2Bad = () => oxygen.percent / Math.max(1, oxygen.capacity) <= 0.2 && !refill.connected;

    // ── gates ── why nothing may happen now (null = free)
    function blocked(seat) {
      if (level.id !== 'crater' || level.fading || controlMode !== 'walking') return 'level';
      if (cine.phase !== 'gameplay' || opening.active || opening.phase !== 'done' || demoEnd.active) return 'scene';
      if (shackletonMemory.isActive()) return 'memory';
      if (oxygen.dead) return 'blackout';
      if (robotStates[P0].pinned) return 'pinned';         // their friend is stuck: nobody plays
      if (o2Bad()) return 'air';
      if (uiPanelOpen || airlockLock || airlockDrive || aimLock) return 'panel';
      if (interact.carry || reach.active || (scene4.braceHeld && !scene5.done) || scene5.installing) return 'hands';
      if (!seat && (rescueSit.active || astroSeat.want || seatRise.t >= 0 || refill.connected)) return 'seat';
      if (scene6.active && !scene6.done && Math.hypot(pp.x - ICE_POCKET.x, pp.z - ICE_POCKET.z) < 16) return 'puzzle';
      return null;
    }
    // a prompt that is not one of ours is on screen
    const realPrompt = () => { const f = interact.focus; return !!f && !/^(ask|bond)/.test(String(f.key)) && !(f.info && f.key === refillPanel); };

    // ── objective changes and things that have just happened ──
    let objTxt = null, objT = -99, objPoll = 0, solvedT = -99, cheerDue = 0, fellT = -99, wasDead = false, wasSc5 = false, wasSc6 = false, wasFreed = false, sat = false;
    function sync() { wasSc5 = scene5.done; wasSc6 = scene6.done; wasFreed = rescue.done; wasDead = oxygen.dead; cheerDue = 0; }
    let still = 0, faceStill = 0, lastH = 0;
    function perceive(dt) {
      if ((objPoll -= dt) <= 0) { objPoll = 0.5; const o = $('objective-hud'), t = o ? o.textContent : ''; if (t !== objTxt) { objTxt = t; objT = T; } }
      still = speed() < 0.15 && player.grounded ? still + dt : 0;
      let dh = Math.abs(player.heading - lastH) % (Math.PI * 2); if (dh > Math.PI) dh = Math.PI * 2 - dh; lastH = player.heading;
      faceStill = still && dh < 0.02 ? faceStill + dt : 0;
      if (rescue.done && !wasFreed) { wasFreed = true; if (!F[P0].freed) { F[P0].freed = 1; thank.at = T + 1; } }
      if (oxygen.dead && !wasDead) F[L7].dragged++;       // L-07 pulls him home
      if (!oxygen.dead && wasDead && rescueSit.active) sat = true;
      wasDead = oxygen.dead;
      if (scene5.done && !wasSc5) { wasSc5 = true; solvedT = T; cheerDue = T + 1.5; }
      if (scene6.done && !wasSc6) { wasSc6 = true; solvedT = T; cheerDue = T + 1.5; }
      // P-03 stays at the ice pocket until the ice is lit and the ending seen; then it is his friend again, not a prop
      if (scene6.done && demoEnd.done && robotStates[P0].scripted && Math.hypot(robotStates[P0].scripted.x - ICE_POCKET.x, robotStates[P0].scripted.z - ICE_POCKET.z) < 4) robotStates[P0].scripted = null;
      if (cur && cur.direct === undefined && cur.robots.length) robotCues.nudgeT = Math.max(robotCues.nudgeT, 1);
    }

    // ── the moment engine ──
    // m: { id, kind, robots, near } near: he is part of it (it ends if he walks off)
    function start(m, gen) {
      if (cur) return false;
      cur = m; m.t = 0; m.walkT = 0; m.acting = !m.walk; m.x0 = pp.x; m.z0 = pp.z; m.wait = null; m.again = [];
      for (const i of m.robots) robotMinds.hold(i);
      m.gen = gen(m); advance(true); return true;
    }
    function act(m) { m.acting = true; m.x0 = pp.x; m.z0 = pp.z; }   // the walk over is done: the moment proper begins
    function advance(v) {
      const m = cur; let r;
      try { r = m.gen.next(v); } catch (e) { console.warn('[bond]', m.id, e); finish('error'); return; }
      if (cur !== m) return;
      if (r.done) { finish(null); return; }
      const w = r.value; m.wait = Array.isArray(w) ? { fn: w[0], t: w[1] } : { fn: null, t: +w || 0 };
    }
    function finish(cut) {
      const m = cur; if (!m) return; cur = null; offer = null;
      try { m.gen.return(); } catch (e) { }
      if (m.ela && eliasActs.active) eliasActs.stop();
      try { eliasActs.lookAt(null, 0); } catch (e) { }
      for (const i of m.robots) { robotActs.stop(i); robotActs.look(i, null); moodNow[i] = null; robotMinds.release(i); }
      loose.on = false;
      const e = { m: m.id, k: m.kind, r: m.robots.map(i => ROBOT_NAMES[i]).join(' '), v: m.verb, tier: m.tier, s: +m.t.toFixed(1), at: +T.toFixed(1) }; if (cut) e.cut = cut;
      log.push(e); if (log.length > 300) log.shift();
      if (window.shackletonPlaytest) window.shackletonPlaytest.event('bond', e);
      // calm afterwards
      if (m.kind === 'special') { specialDue = T + (!m.acting ? 50 : rand(150, 240)); smallDue = T + rand(40, 80); }
      else if (m.kind === 'small') smallDue = T + rand(35, 75);
      else smallDue = Math.max(smallDue, T + (m.kind === 'direct' ? 20 : 15));
      if (!m.acting && at[m.id] !== undefined) at[m.id] = T - 1e3;        // it never got there: it may try again soon
      if (m.after) m.after(cut);
    }
    function cut(why) { if (cur) finish(why); }
    function run(dt) {
      const m = cur, why = blocked(m.seat);
      if (why) return cut(why);
      for (const i of m.robots) if (robotStates[i].scripted || robotStates[i].pinned) return cut('scene');
      if (m.acting) { m.t += dt; if (m.t > MAXT) return cut('time'); }
      else { m.walkT += dt; if (m.walkT > m.walk) return cut('far'); }
      if (m.direct && (pushing() || speed() > 0.9 || !player.grounded)) return cut('moved');
      m.push = pushing() ? (m.push || 0) + dt : 0;
      if (m.near && m.acting && (m.push > 0.35 || Math.hypot(pp.x - m.x0, pp.z - m.z0) > 3)) return cut('moved');
      if (m.near && !m.acting && m.fixed && Math.hypot(pp.x - m.x0, pp.z - m.z0) > 4) return cut('moved');
      if (m.apart && pushing() && m.robots.some(i => dist(i) < 1.2)) return cut('moved');   // he walks through the middle of it
      if (m.tick) m.tick(dt);
      if (cur !== m) return;
      for (let k = m.again.length - 1; k >= 0; k--) { const g = m.again[k]; if (g.go()) m.again.splice(k, 1); else if ((g.t -= dt) <= 0) { g.k.done = true; m.again.splice(k, 1); } }
      const w = m.wait; w.t -= dt;
      if (w.fn && w.fn()) advance(true); else if (w.t <= 0) advance(!w.fn);
    }

    // ── small verbs for the scripts ──
    // A gesture can be refused for a frame or two (it has only just stopped
    // walking, another is still ending), so both of these keep asking for a
    // moment. The token always settles: hit at the touch, done at the end.
    function gesture(tryIt, name, o, tries) {
      const k = { hit: false, done: false, cut: false, ok: false }, m = cur; o = o || {};
      const opts = Object.assign({}, o, { onContact(x) { if (k.done) return; k.hit = true; if (o.onContact && cur === m) o.onContact(x); }, onDone(c) { k.done = true; k.cut = !!c; } });
      const go = () => { if (k.done) return true; if (tryIt(name, opts)) return (k.ok = true); return false; };
      if (!go()) { if (m && tries !== 0) m.again.push({ go, k, t: tries || 0.6 }); else k.done = true; }
      return k;
    }
    function rob(i, name, o) {
      const a = robotActs.active(i); if (a && a !== 'carry' && a !== 'sit' && a !== name) robotActs.stop(i);     // a new gesture replaces the old
      return gesture((n, q) => robotActs.play(i, n, q), name, o);
    }
    function ela(name, o) { return gesture((n, q) => { const ok = eliasActs.play(n, q); if (ok && cur) cur.ela = true; return ok; }, name, o); }
    const moodNow = [null, null, null];
    function mood(i, n) { if (moodNow[i] !== n) { moodNow[i] = n; robotActs.mood(i, n); } }
    const head = (i) => robotActs.anchor(i, 'head', V());
    const handOf = (i) => () => robotActs.anchor(i, 'handR', V());
    const say = (i, s, gap) => robotMinds.say(i, s, gap === undefined ? 3 : gap);
    const warm = (i, a) => { const m = robotMinds.M[i], again = T - (last[i].t || -99) < 60; robotMinds.helped(i, again ? a * 0.2 : a); };
    const face = (i, at, dur) => robotMinds.stand(i, at, dur || 20);
    // walk to d metres from him, on the robot's own side
    function* come(i, d, max) {
      const dx = robotStates[i].pos.x - pp.x, dz = robotStates[i].pos.z - pp.z, L = Math.hypot(dx, dz) || 1;
      if (L > d + 0.2) { let ok = false; robotMinds.send(i, pp.x + dx / L * Math.max(0.5, d - 0.27), pp.z + dz / L * Math.max(0.5, d - 0.27), pace(i), 'player', () => { ok = true; }); yield [() => ok || dist(i) < d + 0.05, max || 3]; }
      face(i, 'player');
    }
    // a place where he can see it: d metres off, 30 to 50° from straight ahead, on the robot's side
    function front(i, d) {
      const a = Math.atan2(robotStates[i].pos.x - pp.x, robotStates[i].pos.z - pp.z); let k = (a - player.heading) % (Math.PI * 2);
      if (k > Math.PI) k -= Math.PI * 2; if (k < -Math.PI) k += Math.PI * 2; k = player.heading + (k < 0 ? -1 : 1) * Math.max(0.5, Math.min(0.87, Math.abs(k)));   // never dead ahead: he can always walk on
      return { x: pp.x + Math.sin(k) * d, z: pp.z + Math.cos(k) * d };
    }
    const pace = (i) => 0.55 + 0.6 * robotMinds.M[i].affinity;       // the fonder, the sooner they are there
    function* sendTo(i, x, z, v, at, max) { let ok = false; robotMinds.send(i, x, z, v, at, () => { ok = true; }); const r = yield [() => ok, max || 8]; return r; }
    // it holds something out: the prompt is his to take or leave
    function* hold(i, label, secs) { offer = { i, label, took: false }; const o = offer; const r = yield [() => o.took, secs]; offer = null; return r; }

    // ============================================================
    // 1 · DIRECT MOMENTS
    // ============================================================
    // verb: prompt, his gesture, the robot's half of it, how close (m), how long he stays
    const VERB = {
      kneel:  { label: 'kneel by $', ela: 'kneel', d: 1.05, stay: 2.8 },
      pat:    { label: 'pat $', ela: 'pat', d: 0.85 },
      bump:   { label: 'bump fists', ela: 'fistbump', pair: 'fistbump', d: 1.0, keep: 0.8 },
      brush:  { label: 'brush off the dust', ela: 'dustoff', d: 0.88 },
      claw:   { label: 'take its claw', ela: 'holdhand', pair: 'offerhand', d: 0.9, stay: 1.8, keep: 1.7, dur: 5 },
      thank:  { label: 'thank $', ela: 'holdhand', pair: 'offerhand', d: 0.9, stay: 1.8, keep: 1.7, dur: 5 },
      hug:    { label: 'hug $', ela: 'hug', pair: 'hug', d: 0.8, lead: 0.9, stay: 1.8, keep: 1.7, dur: 4.6 },
      sit:    { label: 'sit with $', ela: 'sit', pair: 'sit', side: true, stay: 5, dur: 6.4 },
      salute: { label: 'salute $', ela: 'salute', pair: 'salute', lead: 0.25, keep: 0.8 },
      thumbs: { label: 'thumbs up', ela: 'thumbsup' },
      wave:   { label: 'wave', ela: 'wave' },
    };
    const POOL = [
      [['kneel', 'pat', 'thumbs'], ['bump', 'brush', 'pat', 'kneel'], ['pat', 'claw', 'bump', 'kneel', 'sit']],
      [['salute', 'kneel', 'thumbs', 'pat'], ['brush', 'bump', 'pat', 'salute'], ['claw', 'pat', 'salute', 'hug', 'brush']],
      [['pat', 'kneel', 'bump', 'thumbs'], ['sit', 'claw', 'pat', 'bump'], ['hug', 'sit', 'claw', 'pat', 'kneel']],
    ];
    // the answer: [mood, gesture, words] for new / friend / close. '' = nothing.
    const ANS = [
      { pat: [['surprised', 'flinch', 'busy.'], ['happy', 'shy', ''], ['love', 'tilt', 'you.']],
        kneel: [['curious', 'inspect', 'hm.'], ['happy', 'tilt', ''], ['love', 'nod', 'here.']],
        thumbs: [['curious', 'tilt', ''], ['proud', 'nod', ''], ['happy', 'hop', '']],
        bump: [['curious', 'nod', ''], ['proud', 'nod', 'good.'], ['happy', 'cheer', '']],
        brush: [['surprised', 'shake', 'clean.'], ['happy', 'shy', ''], ['love', 'stretch', 'here too.']],
        claw: [['surprised', 'shake', 'busy.'], ['happy', 'shy', ''], ['love', 'shy', 'path.']],
        sit: [['neutral', '', ''], ['happy', '', ''], ['love', '', 'quiet.']],
        wave: [['curious', 'nod', ''], ['happy', 'wave', ''], ['happy', 'hop', '']] },
      { salute: [['focused', '', 'crew.'], ['proud', 'nod', ''], ['happy', 'hop', '']],
        kneel: [['worried', 'inspect', 'ok?'], ['happy', 'dustoff', ''], ['love', 'dustoff', 'steady.']],
        thumbs: [['focused', 'salute', ''], ['proud', 'nod', ''], ['happy', 'nod', '']],
        pat: [['surprised', 'salute', ''], ['happy', 'nod', ''], ['love', 'tilt', 'with you.']],
        brush: [['surprised', 'inspect', ''], ['proud', 'stretch', 'better.'], ['love', 'dustoff', 'you too.']],
        bump: [['curious', 'tilt', ''], ['proud', 'nod', ''], ['happy', 'hop', '']],
        claw: [['worried', 'nod', 'ok?'], ['happy', 'nod', 'steady.'], ['love', 'nod', 'hold.']],
        thank: [['happy', 'nod', 'always.'], ['love', 'nod', 'always.'], ['love', 'nod', 'always.']],
        hug: [['surprised', '', ''], ['happy', '', ''], ['love', '', 'stay close.']],
        wave: [['focused', 'salute', ''], ['happy', 'wave', ''], ['happy', 'wave', '']] },
      { pat: [['happy', 'giggle', ''], ['happy', 'giggle', ':)'], ['love', 'dance', '']],
        kneel: [['curious', 'peek', ''], ['happy', 'hop', ''], ['love', 'giggle', 'you.']],
        thumbs: [['happy', 'nod', ''], ['happy', 'hop', ''], ['happy', 'cheer', '']],
        bump: [['happy', 'hop', ''], ['happy', 'cheer', 'boom.'], ['mischief', 'cheer', 'boom.']],
        sit: [['happy', '', ''], ['happy', '', 'here.'], ['love', '', 'look.']],
        claw: [['happy', 'nod', ''], ['happy', 'hop', ''], ['love', 'dance', 'us.']],
        brush: [['happy', 'giggle', ''], ['happy', 'giggle', ''], ['love', 'giggle', '']],
        hug: [['happy', '', ''], ['happy', '', ''], ['love', '', 'ours.']],
        wave: [['happy', 'wave', ''], ['happy', 'wave', ''], ['happy', 'hop', '']] },
    ];
    const last = [{ v: '', w: '', t: -99, times: [] }, { v: '', w: '', t: -99, times: [] }, { v: '', w: '', t: -99, times: [] }];
    const pick = [null, null, null];                       // the verb on offer, kept while he stands there
    function verbFor(i) {
      const q = pick[i], ctx = context(i);
      if (q && T - q.seen < 8 && q.ctx === ctx && q.n === F[i].n) { q.seen = T; return q.verb; }
      let v = ctx;
      if (!v) { const pool = POOL[i][tier(i)].filter(x => x !== last[i].v && x !== last[i].w && !(q && x === q.verb)); v = pool[Math.floor(Math.random() * pool.length)]; }
      pick[i] = { verb: v, ctx, seen: T, n: F[i].n, t0: q && T - q.seen < 8 ? q.t0 : T }; return v;
    }
    // what has just happened between them decides first
    function context(i) {
      if (i === L7 && F[L7].dragged > F[L7].dragThanked) return 'thank';
      if (T - solvedT < 75 && last[i].t < solvedT) return 'bump';
      if (T - fellT < 40 && last[i].t < fellT && dist(i) < 3) return 'thumbs';
      const m = robotMinds.M[i], r = robotStates[i];
      if ((r.state === 'manipulating' || (m.intent === 'work' && robotMinds.now - m.since > 6)) && last[i].v !== 'brush') return 'brush';
      return '';
    }
    const one = (t, hint) => '<span style="white-space:nowrap;line-height:1.25">' + t + (hint ? '<br><span style="font-size:11px;opacity:.6">' + hint + '</span>' : '') + '</span>';   // the prompt box is narrow on a phone
    const labelOf = (i, v) => VERB[v].label.replace('$', ROBOT_NAMES[i]);
    // blocks "ask" (which base.html adds when nothing of ours is in reach)
    // without showing a prompt: a candidate just behind him, never chosen
    const nul = { key: 'bondmute', x: 0, z: 0, r: 2, label: '', fire() { } };
    function mute(out) {
      const f = _fwd(); let x = f.x + Math.sin(player.heading), z = f.z + Math.cos(player.heading), L = Math.hypot(x, z);
      if (L < 0.05) { x = f.z; z = -f.x; L = 1; }
      nul.x = pp.x - x / L * 1.3; nul.z = pp.z - z / L * 1.3; out.push(nul);
    }
    function candidates(out) {
      if (!ON || level.id !== 'crater' || !player.grounded || wristPad.open) return;
      // anything useful in reach wins outright, and so does the Flyer's word on the missing brace
      for (const c of out) if ((!c.info || c.key === flyer) && Math.hypot(c.x - pp.x, c.z - pp.z) < c.r) { press = null; return; }
      if (cur && offer) { const o = offer, p = robots[o.i].position; if (dist(o.i) < 2.4) { out.push({ key: 'bondoffer', x: pp.x + (p.x - pp.x) * 0.75, z: pp.z + (p.z - pp.z) * 0.75, y: p.y + 1.35, r: 2.4, label: one(o.label), fire() { o.took = true; } }); return; } }
      if ((cur && cur.direct) || (press && press.t >= 0 && press.up)) { mute(out); return; }
      if (cur && cur.near && cur.robots.some(i => dist(i) < 3)) { mute(out); return; }   // it is busy with him already
      if (blocked()) return;
      const f = _fwd(), hx = Math.sin(player.heading), hz = Math.cos(player.heading);
      let any = false; const rest = [];
      for (let i = 0; i < 3; i++) {
        const p = robots[i].position, dx = p.x - pp.x, dz = p.z - pp.z, d = Math.hypot(dx, dz) || 0.01;
        if (d > 7 || !robots[i].visible || robotStates[i].scripted) continue;
        const cos = Math.max(dx * f.x + dz * f.z, dx * hx + dz * hz) / d, q = pick[i], shown = q && T - q.seen < 0.2;
        const mine = cur && cur.robots.includes(i), ok = (mine || robotMinds.free(i)) && Math.abs(p.y - pp.y) < 0.8;
        if (ok && d < (shown ? 1.95 : 1.7) && cos > (shown ? 0.35 : 0.5) && T - last[i].t > 5) {
          const v = verbFor(i), held = press && press.i === i && press.t > 0.12;
          out.push({ key: 'bond' + i, x: p.x, z: p.z, y: p.y + 1.35, r: 2.2, fire: () => begin(i, v),
            label: held ? one('ask ' + ROBOT_NAMES[i] + '…', 'hold') : one(labelOf(i, v), 'hold to ask') });
          any = true; if (!mine && T - pick[i].t0 < 6 + 5 * tier(i)) robotMinds.linger(i);       // it waits for him a while; then it has work to do
        } else if (d < 3) rest.push(i);
        else if (ok && !cur && d > 3.2 && d < 7 && cos > 0.85 && still > 0.7 && T - last[i].t > 45 && T - waveT > 25) {
          out.push({ key: 'bondwave' + i, x: p.x, z: p.z, y: p.y + 1.35, r: 7, label: VERB.wave.label, fire: () => begin(i, 'wave') }); }
      }
      // ours hides base's "ask" for the other robots near him, so offer it here
      if (any) for (const i of rest) { const p = robots[i].position; out.push({ key: 'ask' + i, x: p.x, z: p.z, y: p.y + 1.5, r: 3, label: 'ask ' + ROBOT_NAMES[i], fire: () => openWristPad(i) }); }
    }
    // pressed: tap = the verb, hold = ask. A press while he is still walking waits a moment for him to stop.
    function begin(i, v) { press = { i, v, t: 0, up: false, buf: 0 }; }
    function pressTick(dt) {
      const q = press;
      if (blocked() || dist(q.i) > 7.5) { press = null; return; }
      if (!q.up) {
        if (interact.down) { q.t += dt; if (q.t >= HOLD && q.v !== 'wave') { press = null; cut('asked'); if (dist(q.i) < 3) openWristPad(q.i); } return; }
        q.up = true;
      }
      if (pushing() || speed() > 0.5) { q.buf += dt; if (q.buf > 0.8) press = null; return; }
      press = null; direct(q.i, q.v);
    }
    function direct(i, v) {
      if (cur) { if (cur.direct) return false; cut('direct'); }
      if (blocked() || !robotMinds.free(i) || eliasActs.active) return false;
      const t = tier(i);
      return start({ id: 'direct', kind: 'direct', verb: v, tier: t, robots: [i], direct: true }, (m) => gDirect(m, i, v, t));
    }
    let waveT = -99;
    function* gDirect(m, i, v, t) {
      const D = VERB[v], me = last[i]; let a = (ANS[i][v] || {})[t] || ['happy', 'nod', ''];
      robotCues.greeted[i] = true;
      me.times = me.times.filter(x => T - x < 40); me.times.push(T);
      const pester = me.times.length >= 4;                 // the fourth time in 40 s
      me.w = me.v; me.v = v; me.t = T; if (v === 'wave') waveT = T;
      const fin = () => { me.t = T; F[i].n++; };
      m.after = fin;
      face(i, 'player'); mood(i, 'curious');
      try { eliasActs.lookAt(() => head(i), 1); } catch (e) { }
      if (D.side) {                                        // beside him, facing where he faces
        const s = (robotStates[i].pos.x - pp.x) * Math.cos(player.heading) - (robotStates[i].pos.z - pp.z) * Math.sin(player.heading) >= 0 ? 1 : -1;
        const hx = Math.sin(player.heading), hz = Math.cos(player.heading);
        yield* sendTo(i, pp.x + hz * s * 1.05, pp.z - hx * s * 1.05, pace(i), { x: pp.x + hx * 30, z: pp.z + hz * 30 }, 3);
        face(i, { x: pp.x + hx * 30, z: pp.z + hz * 30 });
      } else if (D.d) yield* come(i, D.d, 2.6);
      const his = () => ela(D.ela, { robot: i, target: D.pair && D.d ? handOf(i) : () => head(i), hold: D.stay });
      const e = his(); yield [() => e.ok || e.done, 0.8]; if (!e.ok) return;
      if (D.lead) yield D.lead;                            // he goes down on one knee first; the salute is returned, not shared
      const him = D.pair ? rob(i, D.pair, D.ela === 'hug' || D.side ? { dur: D.dur } : { target: () => eliasActs.anchor('handR', V()), dur: D.dur }) : null;
      if (D.side) {
        yield 1.2; mood(i, a[0]); robotActs.look(i, earth.position); try { eliasActs.lookAt(earth.position, 0.8); } catch (x) { }
        yield 1.6; if (a[2]) say(i, a[2]); warm(i, 0.05);
        yield 1.6; robotActs.look(i, () => pp.clone().setY(pp.y + 1.2)); yield 0.9; robotActs.look(i, earth.position);
        yield [() => e.done, 2.2]; return;
      }
      yield [() => e.hit || e.done, 2.6];
      warm(i, v === 'hug' ? 0.08 : 0.05);
      // first pat: its own small scene
      if (v === 'pat' && !F[i].pat) a = [['surprised', 'flinch', ''], ['surprised', 'salute', ''], ['surprised', 'hop', ':)']][i];
      if (pester) a = [['focused', 'shake', 'busy.'], ['neutral', 'nod', 'enough.'], ['mischief', 'giggle', 'again?']][i];
      if (F[i][v] !== undefined) F[i][v]++;
      if (v === 'thank') F[L7].dragThanked = F[L7].dragged;
      mood(i, a[0]);
      if (him) { yield [() => him.done, D.keep || 1]; if (!him.done) robotActs.stop(i); }
      const r = a[1] ? rob(i, a[1], {}) : null;
      yield 0.35; if (a[2]) say(i, a[2]);
      if (r) yield [() => r.done, 2.8];
      // P-03 waves him off, then looks back when it thinks he isn't looking
      if (i === P0 && (t === 0 || pester) && (a[1] === 'flinch' || a[1] === 'shake')) {
        const h = robotStates[i].heading; face(i, { x: robotStates[i].pos.x + Math.sin(h + 2.1) * 4, z: robotStates[i].pos.z + Math.cos(h + 2.1) * 4 });
        yield 1.1; mood(i, 'curious'); face(i, 'player'); const k = rob(i, 'peek', {}); yield [() => k.done, 1.8];
      }
      yield [() => e.done, 2.5];
      yield 0.25;
    }

    // ============================================================
    // 2 · THEY START THINGS
    // ============================================================
    // reactions: something just happened between them
    const thank = { at: -1, tries: 0 };
    const jobs = [];                                       // reactions waiting for their turn: { id, until, go }
    const later = (id, secs, go) => { if (!jobs.some(j => j.id === id)) jobs.push({ id, until: T + secs, go }); };
    function cheer() {
      const who = [0, 1, 2].filter(i => robotMinds.free(i) && dist(i) < 45 && robotMinds.sees(i, pp)).sort((a, b) => dist(a) - dist(b));
      if (!who.length) return false;
      return start({ id: 'cheer', kind: 'react', robots: who }, function* () {
        const k = []; for (const i of who) { face(i, 'player'); mood(i, i === P0 ? 'proud' : 'happy'); k.push(rob(i, i === P0 && tier(P0) < 2 ? 'nod' : i === L7 ? 'cheer' : 'hop', {})); yield 0.45; }
        yield [() => k.every(x => x.done), 3];
        if (who.length > 1) { face(who[0], who[1]); face(who[1], who[0]); robotActs.look(who[0], () => head(who[1])); yield 0.9; }
        for (const i of who) warm(i, 0.02);
      });
    }
    function onMind(i, what) {                             // a mind has just walked up to him
      if (!ON || cur || blocked()) return false;
      if (what === 'fall') { fellT = T; later('fall', 2, () => landed(i)); return true; }
      if (what === 'greet') { if (waiting >= 0) return false; later('greet', 2, () => greet(i)); return true; }
      return false;
    }
    function landed(i) {
      if (!robotMinds.free(i) && robotMinds.M[i].intent !== 'checkOn') return false;
      return start({ id: i === L7 ? 'dustoff' : 'checkover', kind: 'react', robots: [i], near: true }, function* () {
        face(i, 'player'); mood(i, 'worried');
        let k = rob(i, 'inspect', { dur: 2.4 }); yield [() => k.done, 3];
        if (i === L7) { yield* come(i, 0.95, 1.6); k = rob(i, 'dustoff', {}); yield [() => k.hit || k.done, 2]; mood(i, tier(i) ? 'love' : 'neutral'); yield [() => k.done, 2.5]; }
        else { mood(i, 'happy'); k = rob(i, 'nod', {}); yield [() => k.done, 1.8]; }
      });
    }
    function greet(i) {
      if (!robotMinds.free(i)) return false; const t = tier(i);
      return start({ id: 'greet', kind: 'react', robots: [i], near: true, tier: t }, function* () {
        face(i, 'player'); mood(i, 'happy');
        const k = rob(i, [['nod', 'nod', 'wave'], ['salute', 'wave', 'wave'], ['wave', 'hop', 'cheer']][i][t], {}); yield [() => k.done, 2.8]; });
    }
    // P-03's thank-you: the first real bond
    function thankYou() {
      if (!robotMinds.free(P0) || dist(P0) > 26 || pp.y - shackletonScene.getGroundY(pp.x, pp.z) > 0.5) return false;
      thank.at = T + 30;                                   // if he walks off, once more later
      return start({ id: 'thankyou', kind: 'react', robots: [P0], near: true, walk: 16 }, function* (m) {
        mood(P0, 'surprised'); let at = -1;
        // it runs to him, wherever he is going
        for (;;) { const f = front(P0, 1.2), d = dist(P0, f); if (d < 0.5 && !pushing()) break; if (T - at > 0.4) { at = T; robotMinds.send(P0, f.x, f.z, d > 3 ? 2.1 : 1.2, 'player'); } yield 0.1; }
        act(m); face(P0, 'player');
        yield 0.5; mood(P0, 'love'); let k = rob(P0, 'shy', {}); yield 0.7; say(P0, 'you.', 1.5); yield [() => k.done, 1.4];
        k = rob(P0, 'offerhand', { target: () => eliasActs.anchor('handR', V()), dur: 8 });
        const took = yield* hold(P0, 'take its claw', 4);
        F[P0].thanked = 1; thank.at = -1;
        if (took) { const e = ela('holdhand', { robot: P0, target: handOf(P0), hold: 1.2 }); yield [() => e.hit || e.done, 1.3]; robotMinds.helped(P0, 0.1); F[P0].n++; yield 1.0; robotActs.stop(P0); }
        else { robotActs.stop(P0); say(P0, 'busy.', 2); mood(P0, 'neutral'); k = rob(P0, 'shrug', {}); yield [() => k.done, 1.3]; }
        // and back to work: this way
        if (!wreckInterior.entered) { mood(P0, 'proud'); const h = V().set(hatchInteract.x, pp.y + 1, hatchInteract.z); face(P0, h); yield 0.4; rob(P0, 'point', { target: h, dur: 1.6 }); say(P0, 'path.', 1); yield 1.6; }
      });
    }
    // goodbye at the airlock, and somebody waiting outside
    let byeT = -999, waiting = -1, inside = 0, outT = -99, openT = 0;
    function bye() {
      const who = [0, 1, 2].filter(i => robotMinds.free(i) && dist(i) < 16 && robotMinds.sees(i, pp)).sort((a, b) => robotMinds.M[b].affinity - robotMinds.M[a].affinity).slice(0, 2);
      if (!who.length) return false; byeT = T;
      return start({ id: 'goodbye', kind: 'react', robots: who }, function* () {
        const k = []; for (const i of who) { face(i, 'player'); mood(i, i === L7 ? 'worried' : 'happy'); yield 0.4; k.push(rob(i, i === L7 && tier(i) === 0 ? 'salute' : 'wave', { target: () => eliasActs.anchor('head', V()) })); }
        yield [() => k.every(x => x.done), 3.2]; yield 0.5; });
    }
    function waitOutside(dt) {
      if (level.id === 'wreck') {
        inside += dt;
        if (waiting < 0 && inside > 8 && rescue.done && !level.fading) {
          const who = [0, 1, 2].filter(i => { const r = robotStates[i]; return !r.scripted && !r.pinned && Math.abs(r.pos.x - WL_ORIGIN.x) > 300; }).sort((a, b) => robotMinds.M[b].affinity - robotMinds.M[a].affinity);
          if (who.length) {
            const i = who[0], r = robotStates[i], side = hatchInteract.z >= -2 ? 1 : -1, z = -2 + side * 6;   // where exitWreckLevel sets him down
            for (const [ox, oz] of [[2.4, 1.6], [-2.4, 1.6], [2.8, 3.2], [-2.8, 3.2]]) {
              const x = hatchInteract.x + ox, zz = z + side * oz, g = shackletonScene.getGroundY(x, zz);
              if (rockTopAt(x, zz) > g + 0.3 || boxTopAt(x, zz, 1e9) > g + 0.3 || Math.hypot(x - REFILL_PANEL_POS.x, zz - REFILL_PANEL_POS.z) < 2) continue;
              robotMinds.hold(i); r.pos.set(x, g, zz); r.heading = Math.atan2(hatchInteract.x - x, z - zz); waiting = i;   // out of sight: he is indoors
              robotMinds.stand(i, { x: hatchInteract.x, z: z - side * 2 }, 600); break;
            }
            if (waiting < 0) inside = -30;
          }
        }
        if (waiting >= 0) { const r = robotStates[waiting]; if (r.scripted || r.pinned) { robotMinds.release(waiting); waiting = -1; inside = -60; } else if (r.stateTimer < 60) r.stateTimer = 600; }
      } else {
        if (inside > 0) outT = T;
        inside = 0; openT = waiting >= 0 && !blocked() ? openT + dt : 0;       // the airlock has let go of him for good
        if (openT > 0.5 && !cur) { const i = waiting; waiting = -1; robotMinds.release(i); robotMinds.M[i].handled = null; welcome(i); }
        else if (waiting >= 0 && T - outT > 40) { robotMinds.release(waiting); waiting = -1; }
      }
    }
    function welcome(i) {
      return start({ id: 'welcome', kind: 'react', robots: [i], tier: tier(i) }, function* () {
        mood(i, 'sleepy'); let k = rob(i, 'doze', { dur: 1.4 }); yield [() => k.done, 1.6]; if (!k.done) robotActs.stop(i);
        k = rob(i, 'wake', {}); face(i, 'player'); mood(i, 'surprised'); yield [() => k.done, 1.4]; if (!k.done) robotActs.stop(i);
        mood(i, 'happy'); k = rob(i, ['nod', 'salute', 'hop'][i], {}); say(i, ['you.', 'back.', 'back.'][i], 6); robotMinds.helped(i, 0.03); yield [() => k.done, 2.4]; });
    }
    // after a blackout: L-07 sits down beside him until he gets up
    function sitBy() {
      const i = robotMinds.free(L7) && dist(L7) < 30 ? L7 : [M8, P0].find(k => robotMinds.free(k) && dist(k) < 12); sat = false;
      if (i === undefined) return false;
      const hx = Math.sin(player.heading), hz = Math.cos(player.heading);
      // on whichever side is clear of the station's front, a little forward of him
      const s = dist(i, { x: pp.x + hz, z: pp.z - hx }) < dist(i, { x: pp.x - hz, z: pp.z + hx }) ? 1 : -1, x = pp.x + hz * s * 1.25 + hx * 0.35, z = pp.z - hx * s * 1.25 + hz * 0.35;
      return start({ id: 'sitby', kind: 'react', robots: [i], seat: true, walk: 18, tick() { if (!rescueSit.active) cut('moved'); } }, function* (m) {
        mood(i, 'worried'); if (!(yield* sendTo(i, x, z, 1.3, 'player', 17))) return;
        act(m); face(i, 'player'); let k = rob(i, 'inspect', { dur: 2 }); yield [() => k.done, 2.4];
        mood(i, 'love'); face(i, { x: robotStates[i].pos.x + hx * 20, z: robotStates[i].pos.z + hz * 20 }); k = rob(i, 'sit', { dur: 6.5 }); yield 1.5; say(i, i === L7 ? 'steady.' : 'here.', 6); yield [() => k.done, 7]; });
    }

    // ── quiet, unprompted ── each: { id, kind, w, cd, can() -> plan|null, go(plan) }
    const at = {};                                         // id -> when it last ran
    let smallDue = 60, specialDue = 120, tryT = 0;
    const recentIds = [];
    const earthYaw = () => Math.atan2(earth.position.x - pp.x, earth.position.z - pp.z);
    const angle = (a, b) => { const d = (a - b) % (Math.PI * 2); return Math.abs(d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d); };
    const camYawNow = () => { const f = _fwd(); return Math.atan2(f.x, f.z); };
    const freeNear = (d) => [0, 1, 2].filter(i => robotMinds.free(i) && dist(i) < d).sort((a, b) => dist(a) - dist(b));
    const clear = (x, z) => { const o = robotMinds.outsideZones(x, z), g = shackletonScene.getGroundY(x, z); return Math.hypot(o.x - x, o.z - z) < 0.1 && rockTopAt(x, z) < g + 0.3 && boxTopAt(x, z, 1e9) < g + 0.3 && Math.hypot(x - FLYER_ASSEMBLED_POS.x, z - FLYER_ASSEMBLED_POS.z) > 4.8 && Math.hypot(x - REFILL_PANEL_POS.x, z - REFILL_PANEL_POS.z) > 2.6 && Math.hypot(x - hatchInteract.x, z - hatchInteract.z) > 3.5; };
    // he is standing quietly close by: one of them notices
    let watched = 0;
    function* noticed(m, i) {
      if (dist(i) > 7 || still < 2.5 || T - watched < 100) return; watched = T;
      robotActs.stop(i); face(i, 'player'); mood(i, 'surprised'); yield 0.5; mood(i, 'happy'); const k = rob(i, i === L7 ? 'nod' : 'wave', { target: () => eliasActs.anchor('head', V()) }); say(i, 'you.', 4); robotMinds.helped(i, 0.02); yield [() => k.done, 1.8];
    }
    // two free robots within reach of each other
    function pair(max, need) {
      let best = null, bd = max;
      for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) {
        if (need && (a !== need[0] || b !== need[1])) continue; if (!robotMinds.free(a) || !robotMinds.free(b)) continue;
        const A = robotStates[a].pos, B = robotStates[b].pos, d = Math.hypot(A.x - B.x, A.z - B.z), x = (A.x + B.x) / 2, z = (A.z + B.z) / 2, p = Math.hypot(x - pp.x, z - pp.z);
        if (d < bd && p > 2.6 && p < 40 && clear(x, z)) { bd = d; best = { a, b, x, z, d }; }
      }
      return best;
    }
    function* meet(m, q, gap) {                            // both walk to the middle and face each other
      const A = robotStates[q.a].pos, B = robotStates[q.b].pos, L = Math.max(0.1, Math.hypot(A.x - B.x, A.z - B.z)), ux = (A.x - B.x) / L, uz = (A.z - B.z) / L; let n = 0;
      if (L > gap + 0.25) { const h = Math.max(0, gap / 2 - 0.27); robotMinds.send(q.a, q.x + ux * h, q.z + uz * h, 0.7, q.b, () => n++); robotMinds.send(q.b, q.x - ux * h, q.z - uz * h, 0.7, q.a, () => n++); yield [() => n > 1 || Math.hypot(A.x - B.x, A.z - B.z) < gap, 14]; }
      act(m); face(q.a, q.b); face(q.b, q.a); robotActs.look(q.a, () => head(q.b)); robotActs.look(q.b, () => head(q.a)); yield 0.5;
    }
    const apart = (id, robots) => ({ id, kind: 'small', robots, apart: true, walk: 15 });
    const IDEAS = [
      { id: 'earth', w: 4, cd: 200, can() { if (faceStill < 3.5 || (angle(player.heading, earthYaw()) > 0.45 && angle(camYawNow(), earthYaw()) > 0.35)) return null; const f = freeNear(9); return f.length ? { i: f[0] } : null; },
        go: ({ i }) => start({ id: 'earth', kind: 'small', robots: [i], near: true, fixed: true, walk: 9 }, function* (m) {
          const h = earthYaw(), hx = Math.sin(h), hz = Math.cos(h), rx = robotStates[i].pos.x - pp.x, rz = robotStates[i].pos.z - pp.z, s = rx * hz - rz * hx >= 0 ? 1 : -1, far = { x: earth.position.x, z: earth.position.z };
          if (!(yield* sendTo(i, pp.x + hz * s * 1.3, pp.z - hx * s * 1.3, pace(i), far, 9))) return;
          act(m); face(i, far); mood(i, 'curious'); yield 0.8; robotActs.look(i, earth.position); const k = rob(i, 'tilt', {}); yield [() => k.done, 2]; if (i === M8) say(i, 'home?'); else if (i === L7) say(i, 'far.'); mood(i, tier(i) ? 'love' : 'neutral');
          yield 3; robotActs.look(i, () => pp.clone().setY(pp.y + 1.5)); yield 1.2; robotActs.look(i, earth.position); robotMinds.helped(i, 0.02); yield 1.5; }) },
      { id: 'edge', w: 4, cd: 180, can() { if (still < 1.5 || !robotMinds.free(L7) || dist(L7) > 8) return null; const g = shackletonScene.getGroundY, x = Math.sin(player.heading), z = Math.cos(player.heading), y = pp.y;
          return y - g(pp.x + x * 1.6, pp.z + z * 1.6) > 0.9 || y - g(pp.x + x * 2.6, pp.z + z * 2.6) > 1.4 ? {} : null; },
        go: () => start({ id: 'edge', kind: 'small', robots: [L7], near: true, fixed: true, walk: 9 }, function* (m) {
          mood(L7, 'worried'); const hx = Math.sin(player.heading), hz = Math.cos(player.heading), s = (robotStates[L7].pos.x - pp.x) * hz - (robotStates[L7].pos.z - pp.z) * hx >= 0 ? 1 : -1;
          if (!(yield* sendTo(L7, pp.x + hz * s * 0.95, pp.z - hx * s * 0.95, 1.2, 'player', 8))) return;
          act(m); face(L7, 'player'); rob(L7, 'offerhand', { target: () => eliasActs.anchor('handR', V()), dur: 7 }); say(L7, 'hold.', 6);
          if (yield* hold(L7, 'take its claw', 5)) { const e = ela('holdhand', { robot: L7, target: handOf(L7), hold: 2.5 }); yield [() => e.hit || e.done, 1.5]; mood(L7, 'love'); warm(L7, 0.05); F[L7].n++; yield 2.4; } else { robotActs.stop(L7); const n = rob(L7, 'nod', {}); yield [() => n.done, 1.6]; } }) },
      { id: 'stone', w: 3, cd: 240, can() { if (still < 1.5 || !robotMinds.free(P0) || dist(P0) > 9) return null; const x = pp.x + Math.sin(player.heading) * 2.9, z = pp.z + Math.cos(player.heading) * 2.9; return clear(x, z) ? { x, z } : null; },
        go: ({ x, z }) => start({ id: 'stone', kind: 'small', robots: [P0], near: true, fixed: true, walk: 11 }, function* (m) {
          const hx = Math.sin(player.heading), hz = Math.cos(player.heading), s = (robotStates[P0].pos.x - pp.x) * hz - (robotStates[P0].pos.z - pp.z) * hx >= 0 ? 1 : -1, g = shackletonScene.getGroundY;
          mood(P0, 'focused'); if (!(yield* sendTo(P0, x + hz * s * 0.55, z - hx * s * 0.55, 1.0, { x, z }, 10))) return;
          act(m); face(P0, { x, z }); let k = rob(P0, 'inspect', { target: V().set(x, g(x, z), z), dur: 1.4 }); yield [() => k.done, 1.8]; if (!k.done) robotActs.stop(P0);
          spawnDust(x, g(x, z) + 0.05, z, 5, { speed: 0.35, upVel: 0.35, upVar: 0.3, life: 0.9 }); loose.show(7, 1.5, V().set(x, g(x, z) + 0.06, z)); yield 0.35;   // pried out of the ground
          k = rob(P0, 'carry', { mesh: loose.mesh }); loose.hand(P0); mood(P0, 'proud');
          const tx = x + hz * s * 1.9, tz = z - hx * s * 1.9; yield* sendTo(P0, tx, tz, 0.9, null, 2.4);
          robotActs.stop(P0); loose.drop(tx + hz * s * 0.3, tz - hx * s * 0.3); yield 0.5;
          face(P0, 'player'); mood(P0, 'surprised'); yield 0.7; mood(P0, 'neutral'); k = rob(P0, 'shrug', {}); say(P0, 'nothing.', 4); yield [() => k.done, 2]; }) },
      { id: 'farwave', w: 2, cd: 150, can() { if (still < 2) return null; const c = camYawNow(); const f = [M8, L7, P0].find(i => robotMinds.free(i) && tier(i) > (i === P0 ? 1 : 0) && dist(i) > 7 && dist(i) < 22 && angle(Math.atan2(robotStates[i].pos.x - pp.x, robotStates[i].pos.z - pp.z), c) < 0.5 && robotMinds.sees(i, pp)); return f === undefined ? null : { i: f }; },
        go: ({ i }) => start({ id: 'farwave', kind: 'small', robots: [i] }, function* () { face(i, 'player'); yield 0.7; mood(i, 'happy'); const k = rob(i, 'wave', { target: () => eliasActs.anchor('head', V()) }); yield [() => k.done, 3]; if (i === M8) { const h = rob(i, 'hop', {}); yield [() => h.done, 1.6]; } }) },
      // ── 3 · ROBOT TO ROBOT ──
      { id: 'compare', w: 1.4, cd: 200, can: () => pair(12), go: (q) => start(apart('compare', [q.a, q.b]), function* (m) {
          yield* meet(m, q, 1.05); loose.show(2, 0.8, handOf(q.a)()); loose.hand(q.a); rob(q.a, 'carry', { mesh: loose.mesh }); mood(q.a, 'proud'); mood(q.b, 'curious');
          yield 1.1; let j = rob(q.b, 'inspect', { target: handOf(q.a), dur: 2.2 }); yield [() => j.done, 2.4]; j = rob(q.b, q.b === M8 ? 'hop' : 'nod', {}); if (dist(q.b) < 18 && Math.random() < 0.6) say(q.b, 'good.'); yield [() => j.done, 1.8]; robotActs.stop(q.a); loose.on = false; yield* noticed(m, q.b); }) },
      { id: 'highfive', w: 1.6, cd: 200, can: () => pair(10), go: (q) => start(apart('highfive', [q.a, q.b]), function* (m) {
          yield* meet(m, q, 0.95); mood(q.a, 'happy'); mood(q.b, 'happy'); let k = rob(q.a, 'highfive', { with: q.b }), j = robotActs.active(q.b) ? k : rob(q.b, 'highfive', { with: q.a }); yield [() => k.done && j.done, 3];
          k = rob(q.b, q.b === M8 ? 'hop' : 'nod', {}); yield [() => k.done, 1.6]; yield* noticed(m, q.a); }) },
      { id: 'doze', w: 1.6, cd: 220, can: () => { const q = pair(10); if (q && Math.random() < 0.5) { const a = q.a; q.a = q.b; q.b = a; } return q; }, go: (q) => start(apart('doze', [q.a, q.b]), function* (m) {
          const A = robotStates[q.a].pos, B = robotStates[q.b].pos; mood(q.a, 'sleepy'); rob(q.a, 'doze', { dur: 20 }); const L = Math.hypot(A.x - B.x, A.z - B.z) || 1;
          if (!(yield* sendTo(q.b, A.x + (B.x - A.x) / L * 0.68, A.z + (B.z - A.z) / L * 0.68, 0.85, q.a, 14))) return;
          act(m); face(q.b, q.a); mood(q.b, 'mischief'); let k = rob(q.b, 'peek', { target: () => head(q.a) }); yield [() => k.done, 1.8]; k = rob(q.b, 'fistbump', { target: () => robotActs.anchor(q.a, 'chest', V()), with: q.a }); yield [() => k.hit || k.done, 1.5];
          robotActs.stop(q.a); face(q.a, q.b); mood(q.a, 'surprised'); let j = rob(q.a, 'wake', {}); yield [() => j.done, 1.5]; if (dist(q.a) < 18) say(q.a, 'not asleep.'); j = rob(q.a, 'shake', {}); if (q.b === M8) { robotActs.stop(q.b); k = rob(q.b, 'giggle', {}); } yield [() => j.done && k.done, 2]; yield* noticed(m, q.b); }) },
      { id: 'quarrel', w: 1.4, cd: 400, can: () => pair(12, [0, 2]), go: (q) => start(apart('quarrel', [0, 2]), function* (m) {
          yield* meet(m, q, 1.1); const near = dist(P0) < 18, mid = () => handOf(P0)().add(handOf(M8)()).multiplyScalar(0.5);
          mood(P0, 'focused'); mood(M8, 'mischief'); loose.show(3, 1, mid()); loose.at = mid; rob(P0, 'offerhand', { dur: 3.4, target: mid }); rob(M8, 'offerhand', { dur: 3.4, target: mid });
          yield 0.7; if (near) say(P0, 'mine.'); yield 1.5; if (near) say(M8, 'mine.', 1); yield 1.1; robotActs.stop(P0); robotActs.stop(M8);
          mood(M8, 'neutral'); loose.hand(P0); let k = rob(M8, 'shrug', {}); mood(P0, 'surprised'); yield [() => k.done, 1.5];    // it lets go
          mood(P0, 'love'); k = rob(P0, 'give', { target: handOf(M8), mesh: loose.mesh }); yield [() => k.hit || k.done, 1.8]; robotActs.stop(P0); loose.home(); loose.hand(M8); mood(M8, 'love'); k = rob(M8, 'hop', {}); yield [() => k.done, 1.6]; }) },
      { id: 'row', kind: 'special', w: 1, cd: 420, can() { const f = [0, 1, 2].filter(i => robotMinds.free(i)); if (f.length < 3) return null;
          let x = 0, z = 0; for (const i of f) { x += robotStates[i].pos.x / 3; z += robotStates[i].pos.z / 3; } if (f.some(i => dist(i, { x, z }) > 11)) return null;
          const p = Math.hypot(x - pp.x, z - pp.z); if (p < 2.5) { const h = player.heading; x = pp.x + Math.sin(h) * 4; z = pp.z + Math.cos(h) * 4; } return p < 35 && clear(x, z) && clear(x + 1.2, z) && clear(x - 1.2, z) ? { x, z } : null; },
        go: ({ x, z }) => start({ id: 'row', kind: 'special', robots: [0, 1, 2], apart: true, walk: 20 }, function* (m) {
          const h = Math.atan2(earth.position.x - x, earth.position.z - z), hx = Math.sin(h), hz = Math.cos(h), far = { x: earth.position.x, z: earth.position.z }; let n = 0;
          const order = [0, 1, 2].sort((a, b) => (robotStates[a].pos.x * hz - robotStates[a].pos.z * hx) - (robotStates[b].pos.x * hz - robotStates[b].pos.z * hx));   // nobody crosses over
          order.forEach((i, k) => robotMinds.send(i, x + hz * (k - 1) * 1.15, z - hx * (k - 1) * 1.15, 0.8, far, () => n++)); yield [() => n >= 3, 18];
          act(m); for (const i of order) { face(i, far); yield 0.35; robotActs.look(i, earth.position); mood(i, i === M8 ? 'love' : 'neutral'); }
          yield 1.6; rob(order[1], 'tilt', {}); yield 0.8; rob(M8 === order[1] ? order[0] : M8, 'tilt', {}); yield 1.5; if (dist(M8) < 20) say(M8, 'home?'); yield 1.8; yield* noticed(m, order[2]); }) },
      { id: 'gift', kind: 'special', w: 4, cd: 200, can() { return still > 1 && robotMinds.free(M8) && dist(M8) < 11 && gifts.length < 12 ? {} : null; },
        go: () => start({ id: 'gift', kind: 'special', robots: [M8], near: true, fixed: true, walk: 16 }, function* (m) {
          const c = gifts.length % KINDS, r = robotStates[M8], g = shackletonScene.getGroundY;
          m.after = () => { if (m.shown) { gifts.push(c); F[M8].n++; } };                          // taken or not, it keeps it for him
          mood(M8, 'curious'); const sx = r.pos.x + Math.sin(r.heading) * 0.5, sz = r.pos.z + Math.cos(r.heading) * 0.5; let k = rob(M8, 'inspect', { target: V().set(sx, g(sx, sz), sz), dur: 1.8 }); yield [() => k.done, 2.2]; if (!k.done) robotActs.stop(M8);
          loose.show(c, 1, V().set(sx, g(sx, sz) + 0.05, sz)); yield 0.3; mood(M8, 'surprised'); loose.hand(M8); k = rob(M8, 'carry', { mesh: loose.mesh }); yield 0.4;
          const f = front(M8, 1.1); if (dist(M8, f) > 0.4) { mood(M8, 'happy'); if (!(yield* sendTo(M8, f.x, f.z, 1.05, 'player', 11))) return; }
          act(m); m.shown = true; face(M8, 'player'); yield 0.3; k = rob(M8, 'offerhand', { target: () => eliasActs.anchor('handR', V()), dur: 8 }); say(M8, gifts.length ? 'look.' : 'for you.', 4);
          if (yield* hold(M8, 'take the pebble', 5)) {
            const e = ela('holdhand', { robot: M8, target: handOf(M8), hold: 1.2 }); yield [() => e.hit || e.done, 2]; robotActs.stop(M8); loose.home(); loose.at = () => eliasActs.anchor('handR', V()); mood(M8, 'love'); robotMinds.helped(M8, 0.06); const j = rob(M8, 'hop', {}); yield 1.6; loose.on = false; yield [() => j.done, 1];
          } else { robotActs.stop(M8); mood(M8, 'neutral'); k = rob(M8, 'shrug', {}); say(M8, 'later.', 3); yield [() => k.done, 1.6]; } }) },
    ];
    for (const d of IDEAS) d.kind = d.kind || 'small';
    function director(dt) {
      if ((tryT -= dt) > 0) return; tryT = 0.5;
      // reactions first
      for (let k = jobs.length - 1; k >= 0; k--) { const j = jobs[k]; if (T > j.until) { jobs.splice(k, 1); continue; } }
      const seatOnly = blocked() === 'seat' && !blocked(true);
      if (seatOnly && sat && rescueSit.active) { sitBy(); return; }
      if (blocked() || press || wristPad.open || eliasActs.active) return;
      if (jobs.length) { const j = jobs.shift(); if (j.go()) return; }
      if (cheerDue && T >= cheerDue) { if (T - cheerDue > 25) cheerDue = 0; else if (cheer()) { cheerDue = 0; return; } }
      if (F[P0].freed && !F[P0].thanked && thank.at >= 0 && T >= thank.at && player.grounded && thankYou()) return;
      if (T - byeT > 120 && T - outT > 20 && F[P0].freed && Math.hypot(hatchInteract.x - pp.x, hatchInteract.z - pp.z) < 6.5 && speed() < 5.5) {
        const dx = hatchInteract.x - pp.x, dz = hatchInteract.z - pp.z, l = Math.hypot(dx, dz) || 1; if ((dx * Math.sin(player.heading) + dz * Math.cos(player.heading)) / l > 0.6 && bye()) return; }
      // then the quiet ones: never on top of a prompt, a task or a new objective
      if (T - objT < 60 || realPrompt() || !player.grounded || T < smallDue) return;
      const sp = T >= specialDue; let sum = 0; const opts = [];
      for (const d of IDEAS) {
        if ((d.kind === 'special') !== sp && sp && opts.length) continue; if (d.kind === 'special' && !sp) continue; if (T - (at[d.id] === undefined ? -999 : at[d.id]) < d.cd) continue;
        const q = d.can(); if (!q) continue; const w = d.w * (d.kind === 'special' ? 8 : 1) * (still > 3 && /earth|edge|stone|farwave/.test(d.id) ? 1.8 : 1) * (recentIds.includes(d.id) ? 0.25 : 1); sum += w; opts.push([d, q, w]);
      }
      if (!opts.length) return; let u = Math.random() * sum;
      for (const [d, q, w] of opts) if ((u -= w) <= 0 || opts[opts.length - 1][0] === d) { at[d.id] = T; recentIds.push(d.id); if (recentIds.length > 3) recentIds.shift(); d.go(q); return; }
    }

    // ============================================================
    // PEBBLES: one instanced mesh. The row stands on the supply crates
    // by the O₂ station. The one in somebody's hand is a mesh of its own, so
    // robotActs can carry it (opts.mesh) and we place it the rest of the time.
    // ============================================================
    const KINDS = 7, COL = [0x9a5a30, 0x2f7f68, 0x9a968c, 0xa04a18, 0x3a4a92, 0x8a6e1a, 0x7c3048, 0x4a4742];   // 7: a plain grey stone
    const peb = (function () {
      const g = new THREE.DodecahedronGeometry(0.075, 0), p = g.attributes.position;           // lumpy, the same every time
      for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), n = 1 + 0.16 * Math.sin(x * 60 + y * 37 + z * 83); p.setXYZ(k, x * n * 1.15, y * n * 0.8, z * n); }
      g.computeVertexNormals();
      const m = new THREE.InstancedMesh(g, new THREE.MeshPhongMaterial({ color: 0xffffff, flatShading: true, shininess: 40, specular: 0x222222 }), 12);
      m.name = 'bnd_pebbles'; m.castShadow = true; m.frustumCulled = false; m.visible = false;
      const o = new THREE.Object3D(); o.scale.setScalar(0); o.updateMatrix(); const c = new THREE.Color(); for (let k = 0; k < 12; k++) { m.setMatrixAt(k, o.matrix); m.setColorAt(k, c.setHex(0xffffff)); }
      scene.add(m); return { m, o, c, row: 0 };
    })();
    function pebAt(k, p, s, kind, yaw) { const o = peb.o; o.position.copy(p); o.rotation.set(0, yaw || 0, 0); o.scale.setScalar(s); o.updateMatrix(); peb.m.setMatrixAt(k, o.matrix); if (kind !== undefined) { peb.m.setColorAt(k, peb.c.setHex(COL[kind])); peb.m.instanceColor.needsUpdate = true; } peb.m.instanceMatrix.needsUpdate = true; }
    const loose = { on_: false, at: null, s: 1, p: new THREE.Vector3(),
      mesh: new THREE.Mesh(peb.m.geometry, new THREE.MeshPhongMaterial({ color: 0xffffff, flatShading: true, shininess: 40, specular: 0x222222 })),
      get on() { return this.on_; }, set on(v) { this.on_ = v; this.at = null; this.home(); this.mesh.visible = v; },
      home() { if (this.mesh.parent !== scene) scene.add(this.mesh); this.mesh.scale.setScalar(this.s); },
      show(kind, s, p) { this.s = s; this.on = true; this.mesh.material.color.setHex(COL[kind]); this.p.copy(p); this.mesh.position.copy(p); },
      hand(i) { this.at = handOf(i); },                    // follows the claw unless the gesture carries it itself
      drop(x, z) { this.at = null; this.home(); this.p.set(x, shackletonScene.getGroundY(x, z) + 0.05, z); },
      tick() {
        const h = this.mesh.parent; if (!this.on_) return; if (h && h !== scene) return;       // in a robot's hand
        if (!h) this.home(); if (this.at) this.p.lerp(this.at(), 0.35); this.mesh.scale.setScalar(this.s); this.mesh.position.copy(this.p); } };
    loose.mesh.name = 'bnd_pebble'; loose.mesh.castShadow = true; loose.mesh.visible = false; scene.add(loose.mesh);
    function rowPos(k) { const x = REFILL_PANEL_POS.x - 0.27 + (Math.floor(k / 3) % 3) * 1.02 + (k % 3) * 0.25; return V().set(x, shackletonScene.getGroundY(x, 6.5) + CRATE_SIZE + 0.045, REFILL_PANEL_POS.z + (k < 9 ? 3.07 : 3.36) + 0.03 * Math.sin(k * 5.1)); }
    function pebbles() {
      loose.tick();
      // the row grows only while he is away from the station: he comes back and finds it
      if (peb.row !== gifts.length && (peb.row > gifts.length || peb.force || Math.hypot(pp.x - 5, pp.z - 6) > 16 || level.id !== 'crater')) {
        for (let k = 0; k < 12; k++) pebAt(k, rowPos(k), k < gifts.length ? 1.05 + 0.08 * (k * 7 % 4) : 0, gifts[k] || 0, k * 1.7); peb.row = gifts.length; peb.force = false; }
      if (level.id === 'crater') peb.m.visible = peb.row > 0;
    }

    // ── moods between moments ──
    let moodT = 0, elaMood = '';
    function moods(dt) {
      if ((moodT -= dt) > 0) return; moodT = 0.5; if (level.id !== 'crater') return; const bad = o2Bad();
      for (let i = 0; i < 3; i++) if (!cur || !cur.robots.includes(i)) mood(i, bad || robotStates[i].pinned || oxygen.dead ? 'worried' : robotStates[i].state === 'manipulating' ? 'focused' : tier(i) === 2 && dist(i) < 6 ? 'happy' : 'neutral');
      const e = cur && cur.direct ? 'warm' : 'normal'; if (e !== elaMood) { elaMood = e; try { eliasActs.mood(e); } catch (x) { } }
    }
    function onEvent(type) {
      if (type === 'oxygenLow' || type === 'oxygenCritical') { cut('air'); press = null; jobs.length = 0; }
      else if (type === 'hardLanding') { fellT = T; cut('fall'); }
    }
    function tick(dt) {
      if (!ON) return;
      T += dt; perceive(dt);
      if (cur) run(dt);
      if (press) pressTick(dt);
      waitOutside(dt);
      if (!cur) director(dt);
      pebbles(); moods(dt);
    }

    // ── saved with each checkpoint ──
    function save() { return { v: 1, a: robotMinds.M.map(m => +m.affinity.toFixed(3)), b: robotMinds.M.map(m => +m.base.toFixed(3)), f: F.map(f => Object.assign({}, f)), g: gifts.slice() }; }
    function load(d) {
      cut('load'); press = null; jobs.length = 0; sync();
      const num = (x, lo, hi, or) => typeof x === 'number' && isFinite(x) ? Math.max(lo, Math.min(hi, x)) : or;
      if (d && d.v === 1) {
        robotMinds.M.forEach((m, i) => { m.affinity = num((d.a || [])[i], 0, 1, m.affinity); m.base = num((d.b || [])[i], 0, 0.7, m.base); const s = (d.f || [])[i] || {}; for (const k in F[i]) F[i][k] = num(s[k], 0, 1e6, 0); });
        gifts.length = 0; for (const k of Array.isArray(d.g) ? d.g.slice(0, 12) : []) gifts.push(num(k, 0, KINDS - 1, 0) | 0); peb.force = true; peb.row = -1;
      } else if (rescue.done) { F[P0].freed = 1; F[P0].thanked = 1; }   // a save from before friendship was saved: no late thank-you
      if (scene5.done && level.id === 'crater') robots[M8].visible = true;   // Continue after the Flyer left M-08 invisible (it was hidden for the cargo bay)
      thank.at = F[P0].freed && !F[P0].thanked ? T + 5 : -1;
      smallDue = Math.max(smallDue, T + 60); specialDue = Math.max(specialDue, T + 120); objT = T;
    }
    // F, log, direct, idea and state are for the tests
    return { tick, candidates, save, load, onEvent, onMind, direct, cut, blocked, tier, F, gifts, log, VERB, POOL, IDEAS, thankYou, cheer, landed, greet, sitBy, bye,
      get cur() { return cur; }, get offer() { return offer; }, get T() { return T; }, get waiting() { return waiting; }, get press() { return press; } };
  })();

