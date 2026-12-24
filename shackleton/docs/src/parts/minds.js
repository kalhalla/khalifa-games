  // ============================================================
  // ROBOT RADIO + WRIST PAD (v0.19.0) — see claude/SHACKLETON_RADIO_PLAN.md
  // Elias never speaks. He asks by typing short queries on his wrist pad,
  // sent over a short-range link; robots answer over the helmet radio in
  // one to three fragments, often with a gesture. Nothing here can reach
  // Michel. Answers never reveal what a memory reveals later.
  // ============================================================
  const ROBOT_NAMES = ['P-03', 'L-07', 'M-08'];
  // ============================================================
  // ROBOT MINDS (v0.22.0, stage 1) — see claude/SHACKLETON_ROBOT_MINDS.md
  // Each robot scores a few intentions from its drives (mission, protect
  // crew, curiosity, company), its personality and what it has noticed,
  // and runs the best one as a simple action. Story scripts still win.
  // ============================================================
  const robotMinds = (function () {
    const ON = !/[?&]nominds\b/.test(location.search);
    // index: 0 P-03 (blue), 1 L-07 (yellow), 2 M-08 (red)
    // v0.22.1: all three love him. Devotion is the core value they were
    // trained on — protect crew above the mission — so it scales every
    // protective choice; personality decides how they show it.
    const PERS = [
      { mission: 1.0, protect: 0.75, curious: 0.8, company: 0.45, devotion: 0.85, restore: 0.9 },   // P-03: the cutter, the path
      { mission: 0.6, protect: 1.0, curious: 0.5, company: 0.7, devotion: 1.0, restore: 0.45 },     // L-07: the protector
      { mission: 0.7, protect: 0.85, curious: 0.6, company: 1.0, devotion: 0.95, restore: 0.6 },    // M-08: the heart
    ];
    const BARK = {
      hardLanding: [['ok?'], ['careful.', 'ok?'], ['ok?']],
      oxygenLow: [['air.'], ['air.', 'back.'], ['air?']],
      oxygenCritical: [['breathe.'], ['back. now.'], ['air!']],
      pickedUp: [['good.'], ['heavy?'], ['mine?', 'good.']],
      escort: [['path.'], ['with you.'], ['come.']],
      back: [['you.'], ['back.'], ['back.', 'you.']],
      visit: [[''], [''], ['look.']],
      lead: [['this way.'], ['air. this way.'], ['come. air.']],
      wait: [['come.'], ['come. hurry.'], ['come.']],
      high: [['careful.'], ['careful.', 'down.'], ['high.']],
      still: [[''], ['here.'], ['here.', 'with you.']],
      share: [[''], ['air. take.', 'share.'], ['']],
      // v0.23.0 (stage 2)
      look: [['hm.'], ['ok.'], ['look.', 'new.']],
      inspect: [['parts.'], [''], ['home?']],
      inspect2: [['three.'], [''], ['home?']],             // after the brace: "3 parts missing"
      rememberFall: [['loose.'], ['careful.'], ['fell here.']],
      rememberAir: [['air.'], ['careful.'], ['air?']],
    };
    // ── v0.22.2: L-07's spare bottle. After it has dragged him back from a
    // blackout once, L-07 carries a small bottle: one top-up of 15% of his
    // tank — enough to buy time, not to promise he gets home. It refills
    // when L-07 next passes the O₂ station.
    const bottle = { has: false, full: false, mesh: null, hose: null, hoseT: 0 };
    function bottleMesh() {
      if (bottle.mesh) return;
      const ud = robots[1].userData, host = ud.bodyGroup || robots[1];
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.34, 10), new THREE.MeshPhongMaterial({ color: 0xd8dde3, shininess: 60 }));
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.07, 8), new THREE.MeshPhongMaterial({ color: 0xe0782a }));
      cap.position.y = 0.2; g.add(body, cap);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.05, 10), new THREE.MeshBasicMaterial({ color: 0x3ad06a }));
      band.position.y = 0.05; g.add(band); g.userData.band = band;
      g.position.set(-0.16, 0.42, -0.26); g.rotation.z = 0.15; host.add(g);
      bottle.mesh = g;
      const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
      bottle.hose = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xe0782a })); bottle.hose.visible = false; scene.add(bottle.hose);
    }
    function bottleShow() {
      if (!bottle.mesh) return;
      bottle.mesh.visible = bottle.has;
      bottle.mesh.userData.band.material.color.setHex(bottle.full ? 0x3ad06a : 0x55302a);
    }
    function unlockBottle() {
      if (bottle.has) return; bottleMesh(); bottle.has = true; bottle.full = true; bottleShow();
      setTimeout(() => { try { speak('L-07', 'spare. for you.', 2.6, { kind: 'robot' }); } catch (e) { } }, 6500);
    }
    function giveAir(m) {
      if (!bottle.full) return;
      const cap = Math.max(1, oxygen.capacity);
      oxygen.percent = Math.min(cap, oxygen.percent + cap * 0.15);
      bottle.full = false; bottleShow(); bottle.hoseT = 2.4; bottle.hose.visible = true;
      try { if (o2w.el) o2w.el.classList.remove('on'); } catch (e) { }
      lastBark = -99; bark(m, 'share'); helped(1, 0.08);
      speak('SUIT', 'O₂ +15% — from L-07\'s spare bottle', 3.0, { kind: 'system', delay: 0.6 });
      if (audioCtx && masterGain) { const t0 = audioCtx.currentTime, n = audioCtx.sampleRate * 1.6, bf = audioCtx.createBuffer(1, n, audioCtx.sampleRate), d = bf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const sN = audioCtx.createBufferSource(); sN.buffer = bf; const f = audioCtx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400;
        const e = audioCtx.createGain(); e.gain.setValueAtTime(0, t0); e.gain.linearRampToValueAtTime(0.05, t0 + 0.2); e.gain.linearRampToValueAtTime(0, t0 + 1.6); sN.connect(f); f.connect(e); e.connect(masterGain); sN.start(t0); }
    }
    function bottleTick(dt) {
      if (!bottle.has) return;
      // recharge at the station
      if (!bottle.full && Math.hypot(robotStates[1].pos.x - REFILL_PANEL_POS.x, robotStates[1].pos.z - REFILL_PANEL_POS.z) < 6) { bottle.full = true; bottleShow(); }
      if (bottle.hoseT > 0) {
        bottle.hoseT -= dt;
        const a = new THREE.Vector3(); (bottle.mesh || robots[1]).getWorldPosition(a);
        const bpos = bottle.hose.geometry.attributes.position;
        bpos.setXYZ(0, a.x, a.y, a.z); bpos.setXYZ(1, player.pos.x, player.pos.y + 1.1, player.pos.z); bpos.needsUpdate = true;
        if (bottle.hoseT <= 0) bottle.hose.visible = false;
      }
    }
    const M = robotStates.map((r, i) => ({
      i, d: { mission: 0.4 + Math.random() * 0.3, protect: 0.2, curious: 0.3, company: 0.3, restore: 0.2 + Math.random() * 0.2 },
      affinity: 0.35, base: 0.35, intent: 'rest', since: 0, nextThink: 1 + i, events: [], said: {}, label: null,
      mem: [], warnT: -99, dangerT: -99, danger: null,
    }));
    // ── v0.23.0 stage 2: perception. A robot reacts to what it can see
    // (45 m, rocks / ground / the hull block it). The suit's oxygen alarms
    // go out on the radio, so every robot hears those.
    const SIGHT = 45, RADIO = { oxygenLow: 1, oxygenCritical: 1 };
    const NOVEL = { placed: 1, iceDone: 1 };   // changes worth a look (a repair is for 'inspect')
    let _shipB = null;
    function shipBox() { if (!_shipB && typeof starship !== 'undefined' && starship) _shipB = new THREE.Box3().setFromObject(starship); return _shipB; }
    function sees(i, p) {
      const r = robotStates[i]; if (!robots[i].visible || level.id !== 'crater') return false;
      const dx = p.x - r.pos.x, dz = p.z - r.pos.z, L = Math.hypot(dx, dz);
      if (L > SIGHT) return false; if (L < 2) return true;
      const y0 = r.pos.y + 1.0, y1 = p.y + 0.8, n = Math.ceil(L / 1.2), b = shipBox();
      for (let k = 1; k < n; k++) {
        const u = k / n, dd = u * L; if (dd < 0.8 || L - dd < 0.8) continue;
        const x = r.pos.x + dx * u, z = r.pos.z + dz * u, h = y0 + (y1 - y0) * u;
        if (rockTopAt(x, z) > h || shackletonScene.getGroundY(x, z) > h) return false;
        if (b && L - dd > 2.5 && x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && h < b.max.y) return false;
      }
      return true;
    }
    // remembered places: where he fell, where his air ran out, what it has looked at
    function remember(m, kind, x, z) {
      for (const q of m.mem) if (q.kind === kind && Math.hypot(q.x - x, q.z - z) < 3) { q.t = now; return; }
      m.mem.push({ kind, x, z, t: now }); if (m.mem.length > 16) m.mem.shift();
    }
    // affinity from helping: part of every gain stays (the base it relaxes to)
    function helped(i, amt) {
      const m = M[i]; if (!m) return;
      m.affinity = Math.min(1, m.affinity + amt); m.base = Math.min(0.7, m.base + amt * 0.3);
    }
    const ev = [];                                         // { type, t, pos }
    let now = 0, lastBark = -99, escortBy = -1;
    const P = { lastGrounded: true, fallVy: 0, still: 0, o2Low: false, o2Crit: false, wasWreck: false };
    function event(type, pos) {
      const e = { type, t: now, pos: pos ? pos.clone() : player.pos.clone() };
      e.seen = M.map(m => !!RADIO[type] || sees(m.i, e.pos));
      ev.push(e);
      try { bond.onEvent(type, e); } catch (x) { }            // v0.27.0: alarms cut a moment short before the minds react
      if (ev.length > 30) ev.shift();
      for (const m of M) {
        if (!e.seen[m.i]) continue;
        if (type === 'hardLanding') remember(m, 'fall', e.pos.x, e.pos.z);
        if (type === 'oxygenCritical') remember(m, 'air', e.pos.x, e.pos.z);
        if (NOVEL[type]) m.d.curious = Math.min(1, m.d.curious + 0.35);
        if (type === 'repaired') m.d.restore = Math.min(1, m.d.restore + 0.6);
        if (urgent(type) && canThink(m)) m.nextThink = Math.min(m.nextThink, now + 0.3 + m.i * 0.25);
      }
    }
    const urgent = (t) => t === 'hardLanding' || t === 'oxygenLow' || t === 'oxygenCritical' || t === 'pickedUp' || t === 'highUp' || t === 'leftWreck';
    function recent(type, within, m) { for (let k = ev.length - 1; k >= 0; k--) { if (now - ev[k].t > within) break; if (ev[k].type === type && (!m || ev[k].seen[m.i])) return ev[k]; } return null; }
    // the nearest change it saw and hasn't looked at yet
    function novelFor(m) {
      const r = robotStates[m.i]; let best = null, bd = 40;
      for (const e of ev) {
        if (!NOVEL[e.type] || !e.seen[m.i] || now - e.t > 180) continue;
        if (m.mem.some(q => q.kind === 'looked' && q.t >= e.t && Math.hypot(q.x - e.pos.x, q.z - e.pos.z) < 2.5)) continue;
        const d = Math.hypot(e.pos.x - r.pos.x, e.pos.z - r.pos.z); if (d < bd) { bd = d; best = e; }
      }
      return best;
    }
    const flyerBusy = () => (scene4.braceHeld && !scene5.done) || scene5.installing;
    function canThink(m) {
      const r = robotStates[m.i];
      return ON && !m.held && !r.scripted && !r.pinned && robots[m.i].visible && level.id === 'crater' && controlMode === 'walking'
        && !(typeof cine !== 'undefined' && cine.phase && cine.phase !== 'gameplay' && cine.phase !== 'done' && cine.phase !== 'survey' && cine.phase !== 'off');
    }
    function bark(m, key) {
      if (now - lastBark < 12 || (typeof shackletonMemory !== 'undefined' && shackletonMemory.isActive())) return;
      const pool = (BARK[key] || [])[m.i]; if (!pool) return;
      const line = pool[Math.floor(Math.random() * pool.length)]; if (!line) return;
      if (m.said[line] && now - m.said[line] < 120) return;
      m.said[line] = now; lastBark = now;
      speak(ROBOT_NAMES[m.i], line, 2.0, { kind: 'robot' });
    }
    // job sites: each robot's own corner of the camp
    function sites(i) {
      const F = FLYER_ASSEMBLED_POS, R = REFILL_PANEL_POS;
      if (i === 0) return [{ x: F.x + 2.2, z: F.z + 1.6 }, { x: STUDY_APPROACH.x, z: STUDY_APPROACH.z, survey: true }, { x: F.x - 2.5, z: F.z + 2.8 }];
      if (i === 1) return [{ x: R.x + 1.8, z: R.z + 1.2 }, { x: TUNNEL_APPROACH.x, z: TUNNEL_APPROACH.z, survey: true }, { x: F.x + 0.5, z: F.z - 3.0 }];
      return [{ x: F.x - 1.8, z: F.z - 1.4 }, { x: F.x + 3.0, z: F.z - 1.0 }, { x: 14, z: 4 }];
    }
    // no-go: puzzle spots, so an idle robot never blocks a prompt
    const ZONES = () => { const z = [{ x: ICE_POCKET.x, z: ICE_POCKET.z + 2, r: 8 }];
      if (flyerBusy()) z.push({ x: FLYER_ASSEMBLED_POS.x, z: FLYER_ASSEMBLED_POS.z, r: 4.6 });   // v0.23.0: the install prompt
      return z; };
    function outsideZones(x, z) {
      for (const Z of ZONES()) { const d = Math.hypot(x - Z.x, z - Z.z); if (d < Z.r) { const k = Z.r / Math.max(d, 0.01); return { x: Z.x + (x - Z.x) * k, z: Z.z + (z - Z.z) * k }; } }
      return { x, z };
    }
    const fwd = () => ({ x: Math.sin(player.heading), z: Math.cos(player.heading) });
    // ── intentions: score and start ──
    function score(m) {
      const r = robotStates[m.i], p = PERS[m.i], d = m.d;
      const dist = Math.hypot(r.pos.x - player.pos.x, r.pos.z - player.pos.z);
      const out = [];
      const add = (name, s) => out.push({ name, s: s + Math.random() * 0.08 + (name === m.intent ? 0.15 : 0) });   // a little loyalty to what it is doing
      add('work', p.mission * d.mission);
      if (m.i === 1 && bottle.has && !bottle.full) add('refillBottle', 0.55);
      add('rest', 0.12);
      const crit = recent('oxygenCritical', 10, m), low = recent('oxygenLow', 10, m), fall = recent('hardLanding', 8, m);
      if ((crit || low || fall) && dist < 80) add('checkOn', 1.2 * p.protect * p.devotion + (crit ? 0.6 : 0) + (fall ? 0.2 : 0));
      // L-07's spare bottle comes first when he is dangerously low
      const critNow = oxygen.percent / Math.max(1, oxygen.capacity) <= 0.11 && !refill.connected;   // as it is now, not just the alarm
      // L-07 judges it: go now if the air he has left won't get him back to the station
      const ratio = oxygen.percent / Math.max(1, oxygen.capacity), secsLeft = oxygen.percent / Math.max(0.01, OXYGEN_DRAIN_RATE);
      const shortOfAir = !refill.connected && ratio <= 0.25 && o2Dist() / 2.8 > secsLeft * 0.8;
      if (m.i === 1 && bottle.full && (critNow || shortOfAir) && dist < 90) add('share', 3.0);
      // dangerously low and nowhere near air: one of them leads him to it
      if (critNow && o2Dist() > 8 && (leadBy < 0 || leadBy === m.i)) add('lead', 2.2 * p.protect * p.devotion);
      if (recent('highUp', 6, m) && dist < 40) add('spot', 1.0 * p.protect * p.devotion);
      if (recent('leftWreck', 4, m) && dist < 50) add('greet', (0.9 * p.company * p.devotion + 0.2) * (0.6 + m.affinity));
      if (P.still > 20 && dist < 40 && !P.atO2) add('comfort', 0.8 * p.company * p.devotion);
      const act = recent('pickedUp', 5, m) || recent('jumped', 3, m);
      if (act && dist < 18) add('watch', 0.75 * p.curious + 0.2);
      const away = Math.max(0, Math.min(1, (dist - 10) / 25));          // he is heading off on his own
      if (dist < 90 && (escortBy < 0 || escortBy === m.i)) add('escort', p.protect * p.protect * (0.25 + d.protect + away * 0.6) * (0.6 + m.affinity) * (P.still > 6 ? 0.4 : 1));
      add('visit', p.company * d.company * 0.8);
      // v0.23.0 stage 2
      const nov = novelFor(m); if (nov) add('investigate', 0.9 * p.curious * (0.4 + d.curious));
      const F = FLYER_ASSEMBLED_POS, fd = Math.hypot(r.pos.x - F.x, r.pos.z - F.z);
      if (fd < 70 && !flyerBusy()) add('inspect', p.restore * d.restore * (M.some(o => o !== m && o.intent === 'inspect') ? 0.5 : 1));
      if (now - m.dangerT < 6 && dist < 40 && !M.some(o => o !== m && o.intent === 'guard')) add('guard', 1.4 * p.protect * p.devotion);
      out.sort((a, b) => b.s - a.s);
      return out[0].name;
    }
    let leadBy = -1;
    function o2Point() {                                  // nearest air he can reach
      const pts = [{ x: REFILL_PANEL_POS.x, z: REFILL_PANEL_POS.z }];
      if (scene6.done) pts.push({ x: ICE_POCKET.x, z: ICE_POCKET.z });
      pts.sort((a, b) => Math.hypot(a.x - player.pos.x, a.z - player.pos.z) - Math.hypot(b.x - player.pos.x, b.z - player.pos.z));
      return pts[0];
    }
    const o2Dist = () => { const o = o2Point(); return Math.hypot(o.x - player.pos.x, o.z - player.pos.z); };
    function start(m, name) {
      const r = robotStates[m.i];
      if (m.intent === 'escort' && name !== 'escort' && escortBy === m.i) escortBy = -1;
      if (m.intent === 'lead' && name !== 'lead' && leadBy === m.i) leadBy = -1;
      m.intent = name; m.since = now; r.mindSpeed = 0.4; r.after = null; r.onArrive = null;   // v0.27.0: an abandoned walk must not report its arrival later
      if (name === 'work') {
        const list = sites(m.i), s = list[Math.floor(Math.random() * list.length)];
        if (s.survey) { r.state = m.i === 0 ? 'studying_rock' : 'investigating_tunnel'; r.subPhase = 'approach'; r.target = m.i === 0 ? STUDY_APPROACH : TUNNEL_APPROACH; r.stateTimer = 30; }
        else { goTo(r, s.x + (Math.random() - 0.5) * 1.5, s.z + (Math.random() - 0.5) * 1.5, 0.4, { state: 'manipulating', dur: 6 + Math.random() * 4 }); }
        m.d.mission = Math.max(0, m.d.mission - 0.5);
      } else if (name === 'rest') {
        r.state = 'attend'; r.faceAt = null; r.stateTimer = 3 + Math.random() * 3;
      } else if (name === 'checkOn') {
        const f = fwd(); const s = outsideZones(player.pos.x + f.x * 1.4 + (m.i - 1) * 0.9, player.pos.z + f.z * 1.4);
        goTo(r, s.x, s.z, 1.2, { state: 'attend', faceAt: 'player', dur: 4 });
        const crit = recent('oxygenCritical', 10), low = recent('oxygenLow', 10);
        r.onArrive = () => { bark(m, crit ? 'oxygenCritical' : low ? 'oxygenLow' : 'hardLanding'); helped(m.i, 0.04); if (!crit && !low) bondHook(m.i, 'fall'); };
      } else if (name === 'watch') {
        r.state = 'attend'; r.faceAt = 'player'; r.stateTimer = 3.5;
        if (recent('pickedUp', 5)) bark(m, 'pickedUp');
      } else if (name === 'escort') {
        escortBy = m.i; r.state = 'escort'; r.stateTimer = 20 + Math.random() * 15;
        if (Math.random() < 0.3) bark(m, 'escort');
      } else if (name === 'share') {
        r.state = 'share'; r.stateTimer = 60;                 // runs to him, wherever he goes
      } else if (name === 'refillBottle') {
        goTo(r, REFILL_PANEL_POS.x + 1.6, REFILL_PANEL_POS.z + 1.0, 0.45, { state: 'manipulating', dur: 4 });
      } else if (name === 'lead') {
        leadBy = m.i; r.state = 'lead'; r.stateTimer = 90; bark(m, 'lead');
      } else if (name === 'spot') {                       // stand below him while he is up high
        const f = fwd(); goTo(r, player.pos.x + f.x * 2.2 + (m.i - 1), player.pos.z + f.z * 2.2, 1.2, { state: 'attend', faceAt: 'player', dur: 6 });
        r.onArrive = () => { bark(m, 'high'); helped(m.i, 0.03); };
      } else if (name === 'greet') {
        const f = fwd(); goTo(r, player.pos.x + f.x * 2.5 + (m.i - 1) * 1.2, player.pos.z + f.z * 2.5, 1.1, { state: 'attend', faceAt: 'player', dur: 4 });
        r.onArrive = () => { bark(m, 'back'); helped(m.i, 0.02); if (!bondHook(m.i, 'greet') && m.affinity > 0.6) robotEmote(m.i, 'wave', player.pos); };
      } else if (name === 'comfort') {                    // stand beside him, looking where he looks
        const f = fwd(), side = m.i === 2 ? 1 : -1;
        goTo(r, player.pos.x + f.z * side * 1.3, player.pos.z - f.x * side * 1.3, 0.5, { state: 'attend', faceAt: null, dur: 14 });
        r.onArrive = () => { r.heading = player.heading; bark(m, 'still'); helped(m.i, 0.03); };
      } else if (name === 'visit') {
        const others = [0, 1, 2].filter(k => k !== m.i && robots[k].visible && Math.hypot(robotStates[k].pos.x - r.pos.x, robotStates[k].pos.z - r.pos.z) < 45);
        if (!others.length) { r.state = 'attend'; r.faceAt = null; r.stateTimer = 3; return; }
        const k = others[Math.floor(Math.random() * others.length)], o = robotStates[k], a = Math.random() * 6.28;
        goTo(r, o.pos.x + Math.cos(a) * 1.8, o.pos.z + Math.sin(a) * 1.8, 0.45, { state: 'attend', faceAt: k, dur: 5 + Math.random() * 3 });
        m.d.company = Math.max(0, m.d.company - 0.5);
      } else if (name === 'investigate') {                // go and look at something that changed
        const e = novelFor(m); if (!e) { r.state = 'attend'; r.faceAt = null; r.stateTimer = 2; return; }
        const dx = r.pos.x - e.pos.x, dz = r.pos.z - e.pos.z, L = Math.max(0.01, Math.hypot(dx, dz));
        goTo(r, e.pos.x + dx / L * 1.3, e.pos.z + dz / L * 1.3, 0.45, { state: 'attend', faceAt: { x: e.pos.x, z: e.pos.z }, dur: 3 + Math.random() * 2 });
        r.onArrive = () => { remember(m, 'looked', e.pos.x, e.pos.z); m.d.curious = Math.max(0, m.d.curious - 0.5); bark(m, 'look'); };
      } else if (name === 'inspect') {                    // the way home: look the Flyer over
        const F = FLYER_ASSEMBLED_POS, done = flyerRepair.installed, R = done ? 2.9 : 3.8;
        const a = Math.atan2(r.pos.x - F.x, r.pos.z - F.z) + (Math.random() - 0.5) * 1.2;
        const works = done && m.i === 0;                    // P-03 gets its tools on it once the frame holds
        goTo(r, F.x + Math.sin(a) * R, F.z + Math.cos(a) * R, 0.4,
          works ? { state: 'manipulating', dur: 6 + Math.random() * 4 } : { state: 'attend', faceAt: { x: F.x, z: F.z }, dur: 5 + Math.random() * 3 });
        r.onArrive = () => { r.heading = Math.atan2(F.x - r.pos.x, F.z - r.pos.z); m.d.restore = Math.max(0, m.d.restore - 0.6); remember(m, 'flyer', F.x, F.z); bark(m, done ? 'inspect2' : 'inspect'); };
      } else if (name === 'guard') {                      // back where something went wrong: stay close
        const q = m.danger || { kind: 'fall' }, f = fwd(), side = m.i === 1 ? -1 : 1;
        goTo(r, player.pos.x + f.x * 0.8 + f.z * side * 1.4, player.pos.z + f.z * 0.8 - f.x * side * 1.4, 1.0, { state: 'attend', faceAt: 'player', dur: 5 });
        r.onArrive = () => bark(m, q.kind === 'air' ? 'rememberAir' : 'rememberFall');
      }
    }
    // ── v0.27.0: the bond director (bond.js) borrows a robot for a moment.
    // While held the mind neither thinks nor acts; the same walking and
    // facing states carry it, so its guard rails (rocks, Flyer, no-go
    // zones) still apply. Alarms and scenes hand it straight back.
    function bondHook(i, what) { try { return bond.onMind(i, what); } catch (e) { return false; } }
    const BUSY = { share: 1, lead: 1, checkOn: 1, guard: 1, spot: 1, refillBottle: 1 };
    function free(i) { const m = M[i], r = robotStates[i]; return canThink(m) && !r.emote && !(BUSY[m.intent] && (r.state === 'mind_walk' || r.state === 'lead' || r.state === 'share')); }
    function hold(i) {
      const m = M[i], r = robotStates[i]; m.held = true; r.onArrive = null; r.after = null; r._final = null; r._moving = false; r.mindSpeed = 0.4;
      if (escortBy === i) escortBy = -1; if (leadBy === i) leadBy = -1; r._leadNear = false; m.intent = 'moment'; m.since = now;
      stand(i, null, 20);
    }
    function release(i) {
      const m = M[i], r = robotStates[i]; if (!m.held) return; m.held = false; r.onArrive = null; r.after = null; r._final = null;
      m.intent = 'rest'; m.since = now; m.nextThink = now + 1 + i * 0.4;
      if (r.scripted || r.pinned) return;                      // a scene has it already: leave its state alone
      r.state = 'idle'; r.stateTimer = 0.5; r.target = null; r.mindSpeed = 0.4;
    }
    function stand(i, at, dur) { const r = robotStates[i]; if (r.scripted || r.pinned) return; r.state = 'attend'; r.faceAt = at; r.stateTimer = dur || 20; r.target = null; r._moving = false; }
    function send(i, x, z, speed, at, cb) { const r = robotStates[i]; if (r.scripted || r.pinned) return; r._stuckP = null; r._stuckT = 0; goTo(r, x, z, speed, { state: 'attend', faceAt: at, dur: 20 }); r.onArrive = cb || null; }
    // he is standing in front of it: an idle one stays a little and looks at him, instead of plodding off mid-greeting
    function linger(i) { const m = M[i], r = robotStates[i]; if (!canThink(m) || (r.state !== 'idle' && r.state !== 'attend')) return; r.state = 'attend'; r.faceAt = 'player'; r.stateTimer = Math.max(r.stateTimer, 0.8); m.nextThink = Math.max(m.nextThink, now + 0.8); }
    // one robot line; gap = seconds of radio silence it needs
    function say(i, line, gap) {
      const m = M[i]; if (!line || now - lastBark < (gap === undefined ? 12 : gap) || (typeof shackletonMemory !== 'undefined' && shackletonMemory.isActive())) return false;
      if (m.said[line] && now - m.said[line] < 45) return false;
      m.said[line] = now; lastBark = now; speak(ROBOT_NAMES[i], line, 2.0, { kind: 'robot' }); return true;
    }
    function goTo(r, x, z, speed, after) {
      const s = outsideZones(x, z);
      if (!r._mindT) r._mindT = new THREE.Vector3();
      r._mindT.set(s.x, r.pos.y, s.z); r.target = r._mindT; r.state = 'mind_walk'; r.stateTimer = 40; r.mindSpeed = speed; r.after = after;
      // v0.23.0: they steer round rocks, not the Flyer: if the straight line
      // passes too close to it, go round by one waypoint first
      r._final = null;
      const F = FLYER_ASSEMBLED_POS, R = flyerBusy() ? 5.2 : 3.6;
      const ax = r.pos.x, az = r.pos.z, bx = s.x - ax, bz = s.z - az, L2 = bx * bx + bz * bz;
      if (L2 > 1) {
        const u = Math.max(0, Math.min(1, ((F.x - ax) * bx + (F.z - az) * bz) / L2));
        const cx = ax + bx * u - F.x, cz = az + bz * u - F.z, cd = Math.hypot(cx, cz);
        if (cd < R && u > 0.02 && u < 0.98) {
          const L = Math.sqrt(L2); let nx = cd > 0.05 ? cx / cd : -bz / L, nz = cd > 0.05 ? cz / cd : bx / L;
          if (!r._viaT) r._viaT = new THREE.Vector3();
          r._viaT.set(F.x + nx * (R + 0.8), r.pos.y, F.z + nz * (R + 0.8));
          r._final = r._mindT; r.target = r._viaT;
        }
      }
    }
    // ── per-frame: perception, drives, thinking ──
    function tick(dt) {
      if (!ON) return;
      now += dt;
      bottleTick(dt);
      // perception (the player)
      const g = !!player.grounded;
      if (!g) P.fallVy = Math.min(P.fallVy, player.vel.y);
      if (g && !P.lastGrounded) { if (P.fallVy < -3.2) event('hardLanding'); P.fallVy = 0; }
      if (!g && P.lastGrounded && player.vel.y > 1) event('jumped');
      P.lastGrounded = g;
      const sp = Math.hypot(player.vel.x, player.vel.z); P.still = sp < 0.15 ? P.still + dt : 0; P.atO2 = refill.connected;
      // oxygen alarms come from the suit (_o2Warnings, 20% / 10%)
      // up high: standing on a rock well above the ground
      if (g && level.id === 'crater' && player.pos.y - shackletonScene.getGroundY(player.pos.x, player.pos.z) > 2.0) { if (now - (P.highT || -99) > 25) { P.highT = now; event('highUp'); } }
      // never alone for long: if nobody is near him, the most devoted free robot comes
      let nearest = 1e9; for (const m of M) nearest = Math.min(nearest, Math.hypot(robotStates[m.i].pos.x - player.pos.x, robotStates[m.i].pos.z - player.pos.z));
      P.alone = (nearest > 15 && level.id === 'crater' && controlMode === 'walking') ? (P.alone || 0) + dt : 0;
      if (P.alone > 12 && escortBy < 0) {
        let best = null, bs = -1; for (const m of M) { if (!canThink(m) || m.held || ['share', 'lead', 'checkOn'].includes(m.intent)) continue; const sc = PERS[m.i].devotion * (0.6 + m.affinity) - Math.hypot(robotStates[m.i].pos.x - player.pos.x, robotStates[m.i].pos.z - player.pos.z) * 0.004; if (sc > bs) { bs = sc; best = m; } }
        if (best) { start(best, 'escort'); best.nextThink = now + 6; P.alone = 0; }
      }
      const inWreck = level.id === 'wreck';
      if (P.wasWreck && !inWreck) event('leftWreck');
      P.wasWreck = inWreck;
      // drives and thinking
      for (const m of M) {
        const r = robotStates[m.i], d = m.d;
        const near = Math.hypot(r.pos.x - player.pos.x, r.pos.z - player.pos.z) < 6;
        d.mission = Math.min(1, d.mission + dt * 0.02);
        d.company = Math.min(1, Math.max(0, d.company + dt * (near ? -0.03 : 0.012)));
        d.protect = Math.min(1, Math.max(0.1, d.protect + dt * (near ? -0.01 : 0.008)));
        d.curious = Math.min(1, d.curious + dt * 0.004);
        d.restore = Math.min(1, d.restore + dt * (flyerRepair.installed ? 0.012 : 0.008));
        m.affinity += (m.base - m.affinity) * dt * 0.002;
        // he is back where it saw him fall, or nearly run out of air
        if (now - m.warnT > 90 && level.id === 'crater') {
          for (const q of m.mem) if ((q.kind === 'fall' || q.kind === 'air') && Math.hypot(q.x - player.pos.x, q.z - player.pos.z) < 5 && now - q.t > 30) {
            m.warnT = now; m.dangerT = now; m.danger = q; m.nextThink = Math.min(m.nextThink, now + 0.4 + m.i * 0.3); break; }
        }
        if (near) m.affinity = Math.min(1, m.affinity + dt * 0.002);
        if (!canThink(m)) { if (escortBy === m.i && r.scripted) escortBy = -1; continue; }
        // back from the wreck: the ones that like him come to the door
        if (recent('leftWreck', 1.5, m) && m.affinity > 0.4 && !m.said.back) { m.said.back = now; m.nextThink = now + 0.5 + m.i; }
        // an alarm (low oxygen, a fall, a pickup nearby) breaks into whatever it is doing
        for (let k = ev.length - 1; k >= 0 && now - ev[k].t < 2.5; k--) {
          const e = ev[k]; if (!urgent(e.type) || m.handled === e || !e.seen[m.i]) continue;
          m.handled = e; if (now >= ev[k].t + 0.3 + m.i * 0.35) { const pick = score(m); if (['share', 'checkOn', 'watch', 'lead', 'spot', 'greet'].includes(pick) && !(m.intent === 'lead' && pick !== 'lead') && !(m.intent === 'share' && pick !== 'share')) { start(m, pick); m.nextThink = now + 3; } }
          else m.handled = null;
          break;
        }
        const idleish = r.state === 'idle' || r.state === 'attend' || r.state === 'manipulating' || r.state === 'escort' || r.state === 'walking'
          || (now - m.since > 8 && m.intent !== 'checkOn' && m.intent !== 'lead' && m.intent !== 'share'
              && !((m.intent === 'greet' || m.intent === 'guard') && r.state === 'mind_walk'));   // v0.23.0: a greeting or a guard finishes its walk             // any job can be reconsidered after a while
        if (now >= m.nextThink && idleish && now - m.since > 3) {
          const pick = score(m);
          if (pick !== m.intent || r.state === 'idle') start(m, pick);
          m.nextThink = now + 1.5 + Math.random() * 1.5;
        }
        if (m.label) updateLabel(m);
      }
    }
    // ── the robot side: new states run from updateRobotCore ──
    function step(robot, r, dt, stepWalk) {
      if (r.state === 'mind_walk') {
        if (r._final && (r.target !== r._viaT || Math.hypot(r._viaT.x - r.pos.x, r._viaT.z - r.pos.z) < 0.9)) { r.target = r._final; r._final = null; }   // round the Flyer: on to the real spot
        // v0.23.0: no progress for 1.5 s (a leg, a hull, a rock) counts as arrived
        const ox = r._stuckP ? r._stuckP.x : 1e9, oz = r._stuckP ? r._stuckP.z : 1e9;
        if (!r._stuckP || Math.hypot(r.pos.x - ox, r.pos.z - oz) > 0.15) { r._stuckP = { x: r.pos.x, z: r.pos.z }; r._stuckT = 0; } else r._stuckT += dt;
        const stuck = r._stuckT > 1.5 && !r._final; if (r._stuckT > 1.5 && r._final) { r.target = r._final; r._final = null; r._stuckT = 0; }
        if (stuck || !stepWalk() || r.stateTimer <= 0) {
          r._stuckP = null; r._stuckT = 0;
          r.target = null; r.mindSpeed = 0.4;
          if (r.onArrive) { r.onArrive(); r.onArrive = null; }
          const a = r.after; r.after = null;
          if (a && a.state === 'manipulating') { r.state = 'manipulating'; r.manipPhase = 0; r.stateTimer = a.dur; }
          else if (a) { r.state = 'attend'; r.faceAt = a.faceAt; r.stateTimer = a.dur; }
          else { r.state = 'idle'; r.stateTimer = 1; }
        }
        return true;
      }
      if (r.state === 'attend') {
        const f = r.faceAt === 'player' ? player.pos : (typeof r.faceAt === 'number' ? robotStates[r.faceAt].pos : (r.faceAt && typeof r.faceAt === 'object' ? r.faceAt : null));
        if (f) turnTo(r, f.x, f.z, dt);
        if (r.stateTimer <= 0) { r.state = 'idle'; r.stateTimer = 0.5; }
        return true;
      }
      if (r.state === 'share') {
        const dd = Math.hypot(player.pos.x - r.pos.x, player.pos.z - r.pos.z);
        if (dd > 1.5) { if (!r._mindT) r._mindT = new THREE.Vector3(); r._mindT.set(player.pos.x, r.pos.y, player.pos.z); r.target = r._mindT; r.mindSpeed = dd > 6 ? 2.2 : 1.2; stepWalk(); r._moving = true; }
        else { r._moving = false; r.mindSpeed = 0.4; giveAir(M[1]); r.state = 'attend'; r.faceAt = 'player'; r.stateTimer = 3; }
        if (r.stateTimer <= 0 || !bottle.full || level.id !== 'crater' || refill.connected || oxygen.percent / Math.max(1, oxygen.capacity) > 0.3) { r.state = 'idle'; r.stateTimer = 0.5; r._moving = false; r.mindSpeed = 0.4; }
        return true;
      }
      if (r.state === 'lead') {
        // walk ahead of him towards air; wait (and call) when he falls behind
        const o = o2Point(), pd = Math.hypot(r.pos.x - player.pos.x, r.pos.z - player.pos.z);
        const toO = Math.hypot(o.x - player.pos.x, o.z - player.pos.z), ux = (o.x - player.pos.x) / Math.max(toO, 0.01), uz = (o.z - player.pos.z) / Math.max(toO, 0.01);
        const ahead = Math.min(3.5, Math.max(0, toO - 1.5));
        let tx = player.pos.x + ux * ahead, tz = player.pos.z + uz * ahead;
        if (pd < 5) r._leadNear = true;
        if (!r._leadNear) {                                // v0.23.0: reach him first; only then wait for him
          if (!r._mindT) r._mindT = new THREE.Vector3(); r._mindT.set(player.pos.x, r.pos.y, player.pos.z); r.target = r._mindT; r.mindSpeed = 1.5; stepWalk(); r._moving = true;
        } else if (pd > 7 && (r.pos.x - player.pos.x) * ux + (r.pos.z - player.pos.z) * uz > 0) { tx = r.pos.x; tz = r.pos.z; turnTo(r, player.pos.x, player.pos.z, dt); r._moving = false;   // ahead of him: wait
          if (!r._waitT || performance.now() - r._waitT > 6000) { r._waitT = performance.now(); bark(M[r.number - 1], 'wait'); } }
        else {
          const dd = Math.hypot(tx - r.pos.x, tz - r.pos.z);
          if (dd > 0.6) { if (!r._mindT) r._mindT = new THREE.Vector3(); r._mindT.set(tx, r.pos.y, tz); r.target = r._mindT; r.mindSpeed = Math.min(2.0, 0.5 + dd * 0.35); stepWalk(); r._moving = true; }   // v0.23.0: catches up if he outpaces it
          else { r._moving = false; turnTo(r, o.x, o.z, dt); }
        }
        const ratio = oxygen.percent / Math.max(1, oxygen.capacity);
        if ((toO < 3 || refill.connected) && !r._ledHome) { r._ledHome = true; helped(r.number - 1, 0.08); }
        if (toO < 3 || refill.connected || ratio > 0.35 || r.stateTimer <= 0 || level.id !== 'crater') { r._ledHome = false; r._leadNear = false; r.state = 'idle'; r.stateTimer = 0.5; r._moving = false; r.mindSpeed = 0.4; if (leadBy === r.number - 1) leadBy = -1; }
        return true;
      }
      if (r.state === 'escort') {
        // off his shoulder, a little behind; hurry when far; never in his path
        const f = fwd(), side = (r.number % 2 ? 1 : -1);
        const sd = 2.2 - Math.max(0, M[r.number - 1].affinity - 0.35) * 1.4;   // v0.23.0: the fonder, the closer
        let tx = player.pos.x - f.x * 1.8 + f.z * side * sd, tz = player.pos.z - f.z * 1.8 - f.x * side * sd;
        const s = outsideZones(tx, tz); tx = s.x; tz = s.z;
        const inRock = (x, z) => rockTopAt(x, z) > shackletonScene.getGroundY(x, z) + 0.45;
        if (inRock(tx, tz)) { const ax = player.pos.x - f.x * 1.8 - f.z * side * 2.2, az = player.pos.z - f.z * 1.8 + f.x * side * 2.2;   // other shoulder
          if (!inRock(ax, az)) { tx = ax; tz = az; } else { tx = player.pos.x - f.x * 2.6; tz = player.pos.z - f.z * 2.6; } }
        const dd = Math.hypot(tx - r.pos.x, tz - r.pos.z);
        if (dd > 0.8) {
          if (!r._mindT) r._mindT = new THREE.Vector3();
          r._mindT.set(tx, r.pos.y, tz); r.target = r._mindT;
          r.mindSpeed = Math.min(1.3, 0.4 + Math.max(0, dd - 1.5) * 0.25);
          stepWalk(); r._moving = true;
        } else { r._moving = false; turnTo(r, player.pos.x, player.pos.z, dt); }
        if (r.stateTimer <= 0 || level.id !== 'crater') { r.state = 'idle'; r.stateTimer = 0.5; r._moving = false; r.mindSpeed = 0.4; if (escortBy === r.number - 1) escortBy = -1; }
        return true;
      }
      return false;
    }
    function turnTo(r, x, z, dt) {
      const th = Math.atan2(x - r.pos.x, z - r.pos.z); let dH = th - r.heading;
      while (dH > Math.PI) dH -= Math.PI * 2; while (dH < -Math.PI) dH += Math.PI * 2;
      r.heading += dH * Math.min(1, dt * 3);
    }
    // ── ?debug: what each robot is thinking, over its head ──
    const DEBUG = /[?&]debug\b/.test(location.search);
    function updateLabel(m) {
      const r = robotStates[m.i]; const txt = m.intent + ' · ' + r.state + ' · a' + m.affinity.toFixed(2) + ' c' + m.d.curious.toFixed(1) + ' r' + m.d.restore.toFixed(1);
      if (m.labelTxt === txt) return; m.labelTxt = txt;
      const c = m.label.material.map.image, g = c.getContext('2d'); g.clearRect(0, 0, 384, 48);
      g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 0, 384, 48); g.fillStyle = ['#7fb8ff', '#ffe066', '#ff7a6a'][m.i]; g.font = '15px monospace'; g.fillText(txt, 4, 29);
      m.label.material.map.needsUpdate = true;
    }
    if (DEBUG) for (const m of M) {
      const c = document.createElement('canvas'); c.width = 384; c.height = 48;
      m.label = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true }));
      m.label.scale.set(2.4, 0.3, 1); m.label.position.y = 1.9; robots[m.i].add(m.label);
    }
    function asked(i) { M[i].affinity = Math.min(1, M[i].affinity + 0.06); }
    return { tick, step, event, asked, helped, sees, M, ON, free, linger, hold, release, stand, send, say, outsideZones, get now() { return now; }, unlockBottle, bottle, get escortBy() { return escortBy; }, get leadBy() { return leadBy; } };
  })();

  const ROBOT_RADIO_IDX = { 'P-03': 0, 'L-07': 1, 'M-08': 2 };
  const radio = { heardMichel: false };
  const _rdV = new THREE.Vector3();
  function radioDirMark(i) {
    if (!robots[i] || typeof camera === 'undefined') return '';
    _rdV.copy(robots[i].position); _rdV.y += 1; _rdV.project(camera);
    const behind = _rdV.z > 1;
    if (!behind && Math.abs(_rdV.x) < 0.95 && Math.abs(_rdV.y) < 0.95) return '';
    const x = behind ? -_rdV.x : _rdV.x;
    return x < 0 ? '◂' : '▸';
  }
  // Each robot's voice is a tone pattern, about one note per word.
  const CHIRP = { L: { f: 880, type: 'sine', len: 0.11, gap: 0.05 },
                  M: { f: 300, type: 'triangle', len: 0.17, gap: 0.08 },
                  P: { f: 1300, type: 'square', len: 0.06, gap: 0.03 } };
  function robotChirp(letter, text) {
    if (!audioCtx || !masterGain || !CHIRP[letter]) return;
    const c = CHIRP[letter], words = text.split(/\s+/).filter(Boolean);
    const n = Math.max(1, Math.min(4, words.length));
    let t = audioCtx.currentTime + 0.02;
    for (let k = 0; k < n; k++) {
      const w = words[k] || '', h = (w.charCodeAt(0) || 97) + (w.length * 7);
      const f0 = c.f * (0.85 + (h % 7) * 0.05);
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = c.type; o.frequency.setValueAtTime(f0, t);
      const up = /\?|:\)/.test(text) && k === n - 1;               // questions and :) rise at the end
      o.frequency.linearRampToValueAtTime(f0 * (up ? 1.35 : 0.92), t + c.len);
      const peak = c.type === 'square' ? 0.018 : 0.04;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + c.len);
      o.connect(g); g.connect(masterGain); o.start(t); o.stop(t + c.len + 0.02);
      t += c.len + c.gap;
    }
  }
  // What now? — one word for the current objective, and where to point.
  function _objectiveHint(i) {
    for (const f of puzzleHintFns) { const h = f(i); if (h) return h; }
    const el = $('objective-hud'), txt = el ? el.textContent : '';
    const P = (x, z) => new THREE.Vector3(x, player.pos.y, z);
    if (/free P-03/.test(txt)) return { word: i === 0 ? 'stuck.' : 'P-03.', at: i === 0 ? null : robots[0].position.clone() };
    if (/enter the wreck/.test(txt) && typeof hatchInteract !== 'undefined') return { word: 'wreck.', at: P(hatchInteract.x, hatchInteract.z) };
    if (/install/.test(txt) && typeof flyerHeading !== 'undefined') return { word: 'flyer.', at: flyerHeading.position.clone() };
    if (/ice|breathe/.test(txt) && typeof ICE_POCKET !== 'undefined') return { word: 'ice.', at: P(ICE_POCKET.x, ICE_POCKET.z) };
    if (/oxygen|O₂/.test(txt) && typeof refillPanel !== 'undefined') return { word: 'air.', at: refillPanel.position.clone() };
    return { word: ['work.', 'hold.', 'here.'][i] || 'hold.', at: null };
  }
  const ROBOT_QUERIES = [
    { id: 'now', text: 'what now?', repeat: true },
    { id: 'who', text: 'who are you?', ans: { L: ['L-07.', 'yours.'], M: ['M-08.'], P: ['P-03.', 'cutting.'] }, gesture: 'tapSelf' },
    { id: 'where', text: 'where am I?', ans: { L: ['moon.', 'shackleton.'], M: ['crater.'], P: ['deep.'] }, gesture: 'rim' },
    { id: 'what', text: 'what happened?', ans: { L: ['fell.'], M: ['loud.'], P: ['hull.', 'open.'] }, gesture: 'wreck' },
    { id: 'whoami', text: 'who am I?', ans: { L: ['crew.'], M: ['ours.'], P: ['you.'] }, gesture: 'tapYou' },
    { id: 'howlong', text: 'how long?', ans: { L: ['two days.'], M: ['two.'], P: ['48 hours.'] } },
    { id: 'voice', text: 'the voice?', unlock: () => radio.heardMichel, ans: { L: ['calling.'], M: ['far.'], P: ['earth.'] }, gesture: 'sky' },
    { id: 'leave', text: 'can we leave?', unlock: () => typeof scene5 !== 'undefined' && scene5.done, ans: { L: ['almost.'], M: ['home?'], P: ['parts.'] }, gesture: 'flyer' },
  ];
  const wristPad = { open: false, robot: -1, asked: [{}, {}, {}], busyUntil: 0, list: [] };
  function _padChoices(i) {
    const asked = wristPad.asked[i];
    const fresh = ROBOT_QUERIES.filter(q => !q.repeat && !asked[q.id] && (!q.unlock || q.unlock()));
    return [ROBOT_QUERIES[0]].concat(fresh.slice(0, 2));    // what now? + two new ones
  }
  function openWristPad(i) {
    const el = $('wristpad'); if (!el) return;
    if (wristPad.open) { closeWristPad(); return; }
    wristPad.open = true; wristPad.robot = i; wristPad.list = _padChoices(i);
    el.innerHTML = '<div class="wp-head">WRIST PAD ▸ ' + ROBOT_NAMES[i] + '</div>' +
      wristPad.list.map((q, k) => '<button data-k="' + k + '"><span class="k">' + (k + 1) + '</span>' + q.text + '</button>').join('');
    el.querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); askRobot(+b.dataset.k); }));
    el.classList.add('on');
    robotEmote(i, 'face', player.pos.clone().setY(player.pos.y + 1.5));
  }
  function closeWristPad() { wristPad.open = false; const el = $('wristpad'); if (el) el.classList.remove('on'); }
  function askRobot(k) {
    const i = wristPad.robot, q = wristPad.list[k]; if (!q) return;
    closeWristPad();
    const letter = ROBOT_NAMES[i][0], r = robotStates[i], me = player.pos.clone().setY(player.pos.y + 1.5);
    robotMinds.asked(i);
    if (window.shackletonPlaytest) window.shackletonPlaytest.event('asked', { robot: ROBOT_NAMES[i], q: q.id });   // v0.25.0
    speak('PAD', q.text, 2.2, { kind: 'pad' });
    let lines, gesture = q.gesture, target = me;
    if (q.id === 'now') {
      const h = _objectiveHint(i); lines = [h.word];
      if (h.at) { gesture = 'point'; target = h.at; }
    } else {
      wristPad.asked[i][q.id] = true;
      lines = q.ans[letter] || ['...'];
    }
    // gesture
    r.emote = null;
    if (gesture === 'tapSelf') robotEmote(i, 'face', me);
    else if (gesture === 'tapYou') robotEmote(i, 'tapPoint', me);
    else if (gesture === 'wreck') robotEmote(i, 'tapPoint', starship.position.clone());
    else if (gesture === 'rim') robotEmote(i, 'tapPoint', new THREE.Vector3(player.pos.x * 4 + 1, player.pos.y + 30, player.pos.z * 4 + 1));
    else if (gesture === 'sky') robotEmote(i, 'attention', me);
    else if (gesture === 'flyer' && typeof flyerHeading !== 'undefined') robotEmote(i, 'tapPoint', flyerHeading.position.clone());
    else if (gesture === 'point') robotEmote(i, 'tapPoint', target);
    else robotEmote(i, 'face', me);
    lines.forEach((ln, n) => speak(ROBOT_NAMES[i], ln, 2.2, { kind: 'robot', delay: 0.9 + n * 1.7 }));
  }
  function updateWristPad() {
    if (!wristPad.open) return;
    const r = robots[wristPad.robot];
    const gone = !r || r.position.distanceTo(player.pos) > 5 || controlMode !== 'walking' || level.id !== 'crater' ||
      (typeof shackletonMemory !== 'undefined' && shackletonMemory.isActive()) ||
      (typeof opening !== 'undefined' && opening.active);
    if (gone) closeWristPad();
  }
  window.addEventListener('keydown', (e) => {
    if (!wristPad.open) return;
    if (e.key === 'Escape') { closeWristPad(); return; }
    const k = parseInt(e.key, 10);
    if (k >= 1 && k <= wristPad.list.length) askRobot(k - 1);
  });

