  // ============================================================
  // ROBOT ACTS (v0.27.0) — how the robots move when they feel something.
  // No neck, no mouth: acting is lean, squash through the leg pistons, two
  // square eyes, the arms and a springy antenna.
  //
  // This is a layer over the visible bones only. The hidden joint rig that
  // the game code drives is never written to, so nothing is left behind.
  //   pre(dt)  works out the pose and sets the body bone
  //   (syncRobotGlbs copies the hidden rig onto the bones)
  //   post(dt) arms (with IK to a real point), feet planted by IK, antenna,
  //            eyes, things in the hand
  // Robots: 0 P-03 brisk, sparing, embarrassed by affection. 1 L-07 square,
  // close, watchful; one gripper. 2 M-08 open, slow, holds longest.
  // API: play look mood stop active anchor (see BRIEF2) + emote, reach.
  // ============================================================
  const robotActs = (function () {
    const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
    const v0 = V(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), hv = V(), q0 = Q(), q1 = Q(), q2 = Q(), q3 = Q(), eu = new THREE.Euler(), m0 = new THREE.Matrix4(), X1 = new THREE.Vector3(1, 0, 0), Y1 = new THREE.Vector3(0, 1, 0), Z1 = new THREE.Vector3(0, 0, 1), DN = new THREE.Vector3(0, -1, 0);
    const clamp = (x, a, b) => x < a ? a : x > b ? b : x, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const S = (a, b, t) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
    const env = (t, a, b, c, d) => S(a, b, t) * (1 - S(c, d, t));
    const TAU = Math.PI * 2;
    let seed = 4242; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

    // ── faces ── one row per look; r = what differs in the second eye
    const EX = {
      neutral: {}, soft: { a: 0.46, k: 1.05 }, happy: { a: 1, k: 1.10 }, love: { a: 0.32, k: 1.18, g: -0.05 }, worried: { s: 0.40, k: 1.05, g: -0.08, b: 0.04 },
      sad: { s: 0.42, t: 0.24, dy: -0.35, g: -0.04 }, curious: { k: 1.16, r: { k: 0.88, t: 0.16 } }, sleepy: { t: 0.56, dy: -0.10 }, surprised: { k: 1.34, w: 0.92, g: 0.05 },
      proud: { t: 0.14, b: 0.22, dy: 0.10 }, focused: { t: 0.24, b: 0.20, s: -0.16, g: -0.05 }, mischief: { t: 0.24, s: -0.26, r: { t: 0.02, s: -0.10, k: 1.08 } },
      closed: { t: 0.47, b: 0.45 }, squeeze: { a: 0.35, t: 0.36, b: 0.34 }, wink: { b: 0.10, k: 1.05, r: { t: 0.44, b: 0.40, a: 0.5 } }, glance: { t: 0.30 }, heart: { h: 1, k: 1.22 }, spark: { p: 1, k: 1.30 },
    };
    const EK = ['k', 'w', 't', 'b', 's', 'a'];
    function exInto(E, name, w) { const x = EX[name]; if (!x || w <= 0) return;
      for (const k of EK) for (let q = 0; q < 2; q++) { const d = k === 'k' || k === 'w' ? 1 : 0; let g = x[k] == null ? d : x[k]; if (q && x.r && x.r[k] != null) g = x.r[k]; E[k][q] += (g - E[k][q]) * w; }
      for (const k of ['g', 'dy', 'h', 'p']) E[k] += ((x[k] || 0) - E[k]) * w; }

    // ── moods: how it stands ── rx lean · y height · ant antenna (+ up and forward, - drooping) · arms drawn in · sway
    const MOOD = { neutral: {}, happy: { ex: 'soft', y: 0.006, ant: 0.10, bob: 0.005, f: 1.1 }, love: { ex: 'love', rx: 0.045, ant: 0.10, sway: 0.022, f: 0.35 }, worried: { ex: 'worried', rx: 0.06, y: -0.010, ant: -0.12, arms: 0.55, sway: 0.012, f: 0.9 },
      sad: { ex: 'sad', rx: 0.115, y: -0.022, ant: -0.46 }, curious: { ex: 'curious', rx: 0.075, rz: 0.065, ant: 0.18 }, sleepy: { ex: 'sleepy', rx: 0.075, y: -0.022, ant: -0.30, sway: 0.022, f: 0.22 }, surprised: { ex: 'surprised', rx: -0.07, y: 0.012, ant: 0.22 },
      proud: { ex: 'proud', rx: -0.075, y: 0.016, ant: 0.14 }, focused: { ex: 'focused', rx: 0.065, ant: 0.05 }, mischief: { ex: 'mischief', rx: 0.03, rz: -0.06, ant: 0.08, bob: 0.003, f: 1.6 } };

    // ── one robot's state ── b: the body channels, crossfaded whenever an act starts or ends
    const BX = 0, BY = 1, BZ = 2, RX = 3, RY = 4, RZ = 5, TUCK = 6, F0 = 7 /* foot 0: x lift z */, F1 = 10, STEP = 13 /* a visual half step toward someone, feet and all */, NB = 14;
    const mkArm = () => ({ w: 0, x: 0, out: 0, tw: 0, el: 0, ik: 0, at: V(), pole: 0, open: null, fold: 0, qa: Q(), qf: Q(), sa: Q(), sf: Q(), o: 0, so: 0, fd: 0, sfd: 0, tip: V() });
    const R = robots.map((rb, i) => ({ i, rb, r: robotStates[i], act: null, base: null, carry: null, mood: 'neutral', moodE: 'neutral', look: null, t: 0,
      g: new Float32Array(NB), b: new Float32Array(NB), snap: new Float32Array(NB), k: 1, kT: 0.3, arm: [mkArm(), mkArm()], E: rbt_E0(), Eg: rbt_E0(), ex: null, dart: V(), dartW: 0,
      vyaw: null, feet: null, stand: 0, wk: 1, wkA: [V(), V()], walking: false, sp: { rx: 0, vx: 0, rz: 0, vz: 0, y: 0, vy: 0 }, start: 0, run: 0,
      ant: { x: 0, vx: 0, z: 0, vz: 0, x2: 0, z2: 0, p: V(), v: V(), n: 0, goal: 0 }, idle: { t: 2 + i * 1.7, kind: null, u: 0, d: 0, s: 1, j: 0 }, heartT: 20 + i * 15, heart: 0, gaze: { on: false, p: V() } }));
    R.forEach(s => { s.rb.userData.gaze = s.gaze; });
    const rigOf = (s) => s.rb.userData.glbRig;

    // ── where things are ──
    const his = (k, out) => eliasActs.anchor(k, out || V());
    const kneeling = () => his('head', hv).y - player.pos.y < 1.40;
    function point(o, out) { let q = o; if (typeof q === 'function') q = q(); if (typeof q === 'number') return anchor(q, 'chest', out); if (q === 'player') return his('chest', out); return q ? out.copy(q) : null; }
    function anchor(i, k, out) { out = out || V(); const s = R[i], g = rigOf(s), c = g && g.c; if (!g) { const p = s.rb.position; return out.set(p.x, p.y + (k === 'head' ? 1.1 : 0.6), p.z); }
      if (k === 'handL' || k === 'handR') { const a = g.arms[k === 'handR' ? 1 : 0]; return a.fore.localToWorld(out.copy(a.tip)); }
      const y = k === 'head' ? c.y2 + 0.03 : k === 'eyes' ? c.eye.y : c.y1 + (c.y2 - c.y1) * 0.42, z = k === 'head' ? 0 : k === 'eyes' ? c.d[1] + 0.05 : c.d[0] * 0.9;
      return g.body.localToWorld(out.set(0, y, z)); }
    // the glove he offers: eliasActs always leads with his right
    function hisHand(s, out) { return his('handR', out); }
    // which arm: L-07 has one; the others use the side the thing is on
    function side(s, p) { if (s.i === 1) return 1; if (!p) return 1; const a = s.vyaw || 0, dx = p.x - s.rb.position.x, dz = p.z - s.rb.position.z; return dx * Math.cos(a) - dz * Math.sin(a) < -0.06 ? 0 : 1; }
    // a spot in front of this robot, toward p, on the side of arm j
    function front(s, p, dist, y, off, j, out) { const o = s.rb.position; dist += s.b[STEP]; let dx = p ? p.x - o.x : Math.sin(s.r.heading), dz = p ? p.z - o.z : Math.cos(s.r.heading); const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const k = off * (j ? 1 : -1); return out.set(o.x + dx * dist + dz * k, o.y + y, o.z + dz * dist - dx * k); }

    // ── pose helpers ── j 0 = the -x arm, 1 = the +x arm. All mirrored: x forward/up, out sideways, tw across the chest, el elbow bend
    const arm = (s, j, w, x, out, tw, el, open, fold) => { const a = s.arm[j]; a.w = w; a.x = x; a.out = out; a.tw = tw || 0; a.el = el || 0; if (open != null) a.open = open; a.fold = Math.max(a.fold, (fold || 0) * w); };
    const reach = (s, j, w, p, open, pole) => { const a = s.arm[j]; a.ik = w; a.at.copy(p); a.local = false; a.pole = pole || 0; if (open != null) a.open = open; a.fold = Math.max(a.fold, w); };
    const reachL = (s, j, w, x, y, z, open, pole, fold) => { const a = s.arm[j]; a.ik = w; a.at.set(x * (j ? 1 : -1), y, z); a.local = true; a.pole = pole || 0; if (open != null) a.open = open; a.fold = Math.max(a.fold, w * (fold == null ? 1 : fold)); };
    const ex = (s, name, w) => { exInto(s.Eg, name, w == null ? 1 : w); };
    const glance = (s, x, y, w) => { s.dart.set(x, y, 0); s.dartW = w; };
    const step = (s, d, want, max) => { s.g[STEP] = clamp(d - want, 0, max); };
    const lean = (s, p, w) => { if (!p) return; const o = s.rb.position; let d = Math.hypot(p.x - o.x, p.z - o.z); if (s.i !== 1) step(s, d, s.i ? 0.52 : 0.46, (s.i ? 0.18 : 0.26) * w); d -= s.b[STEP]; s.g[RX] += w * clamp((d - 0.45) * 0.42, 0, 0.24); s.g[BZ] += w * clamp((d - 0.5) * 0.25, 0, 0.06); s.g[BY] += w * clamp((p.y - o.y - 0.85) * 0.25, -0.04, 0.045); };
    // a few low motes from the shared dust pool, made small (the pool's own are bigger than a robot's foot)
    const puff = (x, y, z, n, sp, up, k) => { try { const was = dustParticles.map(p => p.alive); spawnDust(x, y, z, n, { speed: sp, upVel: up, upVar: 0.25, life: 1.2 }); dustParticles.forEach((p, i) => { if (p.alive && !was[i]) { p.mesh.scale.setScalar(k * (0.7 + 0.6 * rnd())); p.mesh.material.opacity = 0.5; } }); } catch (e) { } };
    const dust = (s, x, z, n, sp) => puff(s.rb.position.x + x, s.rb.position.y - 0.03, s.rb.position.z + z, n * 2, sp || 0.45, 0.10, 0.22);
    const once = (a, k, ok) => { if (ok && !a[k]) { a[k] = true; return true; } return false; };
    const at = (s, a, k) => { const o = a.o; return point(o.target, a.p) || (k === 'hand' ? hisHand(s, a.p) : k ? his(k, a.p) : null); };
    const hop = (t, t0, h) => { const T = 2 * Math.sqrt(2 * h / 1.62), u = (t - t0) / T; return u > 0 && u < 1 ? 4 * h * u * (1 - u) : 0; };   // real lunar arc
    const air = (s, h) => { s.g[BY] += h; s.g[F0 + 1] += h; s.g[F1 + 1] += h; };

    // ── the gestures ── d length · c moment of contact · mob: may be done while walking · hold: keeps going for opts.dur
    // f(s, a, t, D, P) with P = 0 P-03, 1 L-07, 2 M-08
    const A = {
      nod: { d: [0.75, 1.2, 1.7], c: 0.3, mob: 1, f(s, a, t, D, P) { const k = P === 0 ? env(t, 0, 0.18, 0.26, 0.6) : P === 1 ? env(t, 0, 0.45, 0.6, 1.15) : env(t, 0, 0.3, 0.38, 0.75) + 0.7 * env(t, 0.75, 1.05, 1.15, 1.6);
        s.g[RX] += k * (P === 0 ? 0.15 : P === 1 ? 0.19 : 0.17); s.g[BY] -= k * 0.012; ex(s, P === 0 ? 'glance' : 'soft', k * 0.9); } },
      shake: { d: [0.9, 1.5, 1.9], c: 0.3, mob: 1, f(s, a, t, D, P) { const w = env(t, 0, 0.2, D - 0.35, D), f = [2.6, 1.35, 1.5][P]; s.g[RY] += w * Math.sin(t * f * TAU) * [0.17, 0.20, 0.23][P]; s.g[RX] += w * 0.03; ex(s, P === 2 ? 'worried' : 'focused', w * 0.8); } },
      tilt: { d: [1.3, 1.7, 2.7], c: 0.4, mob: 1, hold: 1, f(s, a, t, D, P) { const w = env(t, 0, 0.35, D - 0.45, D), z = [0.15, 0.13, 0.24][P] * (a.sg || 1); s.g[RZ] += w * z; s.g[BX] -= w * z * 0.12; s.g[RX] += w * 0.04; s.ant.goal += w * 0.12; ex(s, 'curious', w); } },
      hop: { d: [1.5, 1.55, 1.75], c: 0.3, f(s, a, t, D, P) { const h = [0.10, 0.09, 0.15][P], T = 2 * Math.sqrt(2 * h / 1.62), y = hop(t, 0.28, h);
        s.g[BY] -= 0.055 * env(t, 0, 0.22, 0.24, 0.32); air(s, y); if (once(a, 'land', t > 0.28 + T)) { s.sp.vy -= 0.42; dust(s, 0, 0, 3); }
        const w = env(t, 0.22, 0.45, 0.28 + T, D); arm(s, 1, w * 0.8, 0.25, 0.75, 0, 0.35, 0.6); if (P !== 1) arm(s, 0, w * 0.8, 0.25, 0.75, 0, 0.35, 0.6); ex(s, 'happy', env(t, 0.15, 0.3, D - 0.4, D)); } },
      giggle: { d: [0.95, 1.4, 2.0], c: 0.3, mob: 1, f(s, a, t, D, P) { const w = env(t, 0, 0.15, D - 0.5, D); s.g[BY] += w * (0.012 * Math.abs(Math.sin(t * 5.2 * Math.PI)) - 0.008); s.g[RZ] += w * 0.028 * Math.sin(t * 5.2 * Math.PI); s.g[RX] += w * (P === 2 ? 0.09 : 0.05);
        ex(s, 'happy', w); if (P === 0) { const q = env(t, 0.5, 0.65, D - 0.2, D); s.g[RY] += q * 0.28; ex(s, 'glance', q); glance(s, 1, -0.4, q); }
        if (P === 2) { reachL(s, 0, w * 0.9, 0.055, 0.60, 0.37, 0); reachL(s, 1, w * 0.9, 0.055, 0.60, 0.37, 0); } } },
      shy: { d: [2.0, 2.2, 3.0], c: 0.3, hold: 1, f(s, a, t, D, P) { const w = env(t, 0, 0.45, D - 0.6, D); s.g[RY] += w * [0.52, 0.30, 0.36][P]; s.g[RX] += w * 0.10; s.g[RZ] += w * 0.05; s.g[BY] -= w * 0.015; s.ant.goal -= w * 0.18;
        const pk = env(t, D * 0.45, D * 0.45 + 0.12, D * 0.68, D * 0.68 + 0.12); ex(s, P === 0 ? 'glance' : 'soft', w); glance(s, 0.9 - 1.9 * pk, -0.8 + 0.8 * pk, w);   // looks down and away, and once back
        const sc = env(t, 0.5, 0.8, D - 0.8, D - 0.4); if (P !== 1) { s.g[F1 + 0] += sc * 0.022 * Math.sin(t * 5); s.g[F1 + 2] += sc * (0.02 + 0.022 * Math.cos(t * 5)); s.g[F1 + 1] += sc * 0.012; }   // scuffs a foot
        if (P === 2) { reachL(s, 0, w, 0.05, 0.50, 0.37, 0.1); reachL(s, 1, w, 0.05, 0.50, 0.37, 0.1); } if (P === 1) arm(s, 1, w * 0.7, 0.1, 0.05, 0.2, 0.25, 0.1); } },
      salute: { d: [1.25, 1.9, 2.3], c: 0.45, mob: 1, f(s, a, t, D, P) { const c = rigOf(s).c, w = P === 0 ? env(t, 0, 0.18, D - 0.3, D) : env(t, 0, 0.4, D - 0.5, D); s.g[RX] -= w * 0.05; s.g[BY] += w * 0.018; ex(s, 'proud', w); s.ant.goal += w * 0.1;
        reachL(s, 1, w, c.eye.w + 0.085, c.eye.y + c.eye.h - 0.01, c.d[1] + (P === 1 ? 0.13 : 0.10), 0, 0.5); } },
      offerhand: { d: [3.5, 4, 5], c: 0.5, hold: 1, near: 0.16, f(s, a, t, D, P) { const p = at(s, a, 'hand'), j = a.j == null ? (a.j = side(s, p)) : a.j, w = env(t, 0, [0.35, 0.6, 0.8][P], D - 0.45, D);
        front(s, p, [0.52, 0.72, 0.62][P], [0.66, 0.66, 0.70][P], 0.16, j, a.q); a.q.lerp(p, 0.85 * S(0.85, 0.35, a.q.distanceTo(p))); reach(s, j, w, a.q, P === 0 ? 0 : 0.75 - 0.6 * (a.hit ? S(0, 0.4, t - a.ht) : 0)); lean(s, p, w * 0.8);
        s.g[RZ] += w * (P === 2 ? 0.07 : 0) * (j ? 1 : -1); ex(s, a.hit ? (P === 2 ? 'love' : 'soft') : P === 2 ? 'soft' : 'neutral', w); if (P === 0) glance(s, j ? -0.9 : 0.9, -0.2, w * env(t, 1.2, 1.4, 2.0, 2.2)); } },
      fistbump: { d: [1.5, 1.8, 2.2], c: 0.62, near: 0.15, f(s, a, t, D, P) { const p = at(s, a, 'hand'), j = a.j == null ? (a.j = side(s, p)) : a.j, w = env(t, 0, 0.3, D - 0.45, D), go = S(0.30, 0.60, t) - 0.42 * (a.hit ? S(0.02, 0.30, t - a.ht) : 0);
        front(s, p, 0.20 + 0.34 * go + (P === 1 ? 0.16 : 0), 0.70, 0.20, j, a.q); a.q.lerp(p, go * S(0.95, 0.45, a.q.distanceTo(p))); reach(s, j, w, a.q, P === 2 && a.hit ? env(t - a.ht, 0.05, 0.3, 0.6, 1.0) : -0.12); lean(s, p, go * w);
        ex(s, a.hit ? (P === 0 ? 'glance' : 'happy') : 'focused', w); if (a.hit) { if (once(a, 'bk', 1)) { s.sp.vx -= 0.7; s.sp.vy -= 0.12; } if (P === 0) { s.g[RY] += 0.22 * env(t - a.ht, 0.15, 0.4, 0.7, 1.1); glance(s, 0.9, -0.3, 1); } } } },
      hug: { d: [1.9, 3.2, 4.4], c: 0.75, hold: 1, near: 0.24, f(s, a, t, D, P) { let n, sp = [0.17, 0.20, 0.21][P]; const w = env(t, 0.1, [0.6, 0.8, 1.0][P], D - 0.6, D);
        if (a.o.with != null) { const o = R[a.o.with].rb.position; a.p.set(o.x, o.y + 0.60, o.z); sp = 0.33; } else if (!point(a.o.target, a.p)) { if (kneeling()) { his('chest', a.p); sp = 0.24; } else a.p.set(player.pos.x, player.pos.y + 0.60, player.pos.z); }
        const o = s.rb.position; n = v3.set(a.p.x - o.x, 0, a.p.z - o.z); const d = n.length() || 1; n.divideScalar(d); const past = a.o.with != null ? -0.02 : 0.04;
        for (const j of P === 1 ? [1] : [0, 1]) { const k = (j ? 1 : -1) * (P === 1 ? sp * 0.9 : sp), op = 1 - S(0.35, 0.8, t); reach(s, j, w, v4.set(a.p.x + n.z * k * (1 + op * 0.7) + n.x * past, a.p.y + (j ? 0.03 : -0.05), a.p.z - n.x * k * (1 + op * 0.7) + n.z * past), 0.5 * op, 0.4); }
        step(s, d, a.o.with != null ? (d + 0.68) / 2 : 0.50, 0.30 * S(0, 0.45, t) * (1 - S(D - 0.5, D, t))); const near = clamp(d - s.b[STEP] - 0.42, 0, 0.16); s.g[RX] += w * (a.o.with != null ? 0.11 : 0.05 + near * 0.9); s.g[BZ] += a.o.with != null ? 0 : w * near * 0.4; s.g[RZ] += w * [0, 0.10, 0.09][P]; if (P === 1) s.g[RY] += w * 0.22;          // L-07 leans its shoulder in
        if (P === 0) { const pat = env(t, 0.75, 0.8, 1.25, 1.35) * Math.max(0, Math.sin(t * 3.6 * TAU)); s.arm[1].at.y += pat * 0.05; ex(s, 'surprised', env(t, 0, 0.2, 0.55, 0.7)); ex(s, 'glance', env(t, 0.7, 0.9, D - 0.3, D)); glance(s, 1, 0.2, env(t, 0.7, 0.9, D, D + 1)); }
        else { ex(s, P === 2 ? 'happy' : 'closed', env(t, 0.6, 1.0, D - 0.7, D - 0.3)); s.g[RZ] += w * 0.014 * Math.sin(t * 2.2); s.ant.goal += w * 0.08; } } },
      peek: { d: [1.7, 2.0, 2.4], c: 0.5, hold: 1, f(s, a, t, D, P) { const w = env(t, 0, 0.35, D - 0.3, D), sg = a.o.side || 1, dn = env(t, D * 0.42, D * 0.42 + 0.12, D * 0.56, D * 0.56 + 0.2); s.g[RZ] -= sg * w * 0.24 * (1 - 0.7 * dn); s.g[BX] += sg * w * 0.055 * (1 - dn); s.g[BY] += w * (0.012 - 0.06 * dn); ex(s, 'surprised', w * 0.55); ex(s, 'mischief', w * dn); } },
      doze: { d: [9, 10, 12], c: 0.4, hold: 1, f(s, a, t, D, P) { const w = S(0.4, 3.2, t), n = t % 3.6, drop = w * (0.5 + 0.5 * S(0.4, 2.8, n) * (1 - S(3.15, 3.4, n))), end = D - 0.55;      // the body nods lower, catches itself, nods again
        s.g[RX] += drop * 0.19; s.g[RZ] += w * 0.07 * (P === 1 ? -1 : 1); s.g[BY] -= w * 0.032 + drop * 0.012; s.ant.goal -= w * 0.5; ex(s, 'sleepy', S(0, 0.9, t)); ex(s, 'closed', S(1.4, 2.8, t) * (t > 3.6 ? 1 - 0.45 * env(n, 3.15, 3.3, 3.45, 3.7) : 1));
        arm(s, 1, w * 0.4, 0.05, 0.04, 0, 0.1, 0.25); s.still = w; if (t > end) { ex(s, 'surprised', S(end, end + 0.12, t)); s.g[BY] += 0.035 * S(end, end + 0.12, t); s.g[RX] -= drop * 0.24 * S(end, end + 0.14, t); if (once(a, 'jump', 1)) { s.ant.vx -= 5; s.sp.vy += 0.25; } } } },
      wake: { d: [1.5, 1.6, 2.3], c: 0.2, f(s, a, t, D, P) { ex(s, 'closed', 1 - S(0, 0.14, t)); const w = env(t, 0.05, 0.2, 0.7, 1.0); ex(s, 'surprised', w); s.g[BY] += w * 0.03; s.g[RX] -= w * 0.07; if (once(a, 'j', t > 0.06)) { s.ant.vx -= 5; s.sp.vy += 0.22; }
        const q = env(t, 0.45, 0.6, D - 0.4, D); s.g[RY] += q * 0.24 * Math.sin((t - 0.45) * 5.2); if (P === 2) ex(s, 'happy', env(t, 1.3, 1.6, D - 0.2, D)); else ex(s, 'glance', env(t, 1.0, 1.2, D - 0.1, D) * 0.7); } },
      dustoff: { d: [1.6, 2.6, 3.2], c: 0.5, near: 0.24, f(s, a, t, D, P) { let p = point(a.o.target, a.p); if (!p) { if (kneeling()) p = hisHand(s, a.p).lerp(his('chest', a.q), 0.3); else { p = a.p.set(player.pos.x, player.pos.y + 0.78, player.pos.z); front(s, p, Math.max(0.2, Math.hypot(p.x - s.rb.position.x, p.z - s.rb.position.z) - 0.17), p.y - s.rb.position.y, 0.08, s.i === 1 ? 1 : 1, a.q); p.copy(a.q); } }
        const j = a.j == null ? (a.j = side(s, p)) : a.j, w = env(t, 0, 0.42, D - 0.45, D), f = [2.6, 1.7, 1.45][P], b = env(t, 0.45, 0.55, D - 0.6, D - 0.45), ph = (t - 0.45) * f, st = Math.sin(ph * TAU); a.q.copy(p); a.q.y += b * st * 0.075 + 0.02;
        const dx = p.x - s.rb.position.x, dz = p.z - s.rb.position.z, l = Math.hypot(dx, dz) || 1; const bk = b * 0.035 * Math.max(0, st); a.q.x -= dx / l * bk; a.q.z -= dz / l * bk;
        reach(s, j, w, a.q, P === 0 ? 0 : 0.45); lean(s, p, w); s.g[BY] += w * 0.03; s.g[RZ] -= w * 0.05 * (j ? 1 : -1); s.g[RY] -= b * st * 0.02; ex(s, 'focused', w * 0.9); if (b > 0.6 && Math.floor(ph) !== a.n) { a.n = Math.floor(ph); puff(p.x, p.y - 0.12, p.z, 1, 0.15, -0.05, 0.16); }
        if (P === 0) { const q = env(t, D - 0.6, D - 0.45, D - 0.1, D); s.g[RY] += q * 0.2; glance(s, 1, -0.2, q); } if (P === 2) ex(s, 'soft', S(D - 0.8, D - 0.5, t)); } },
      stretch: { d: [1.9, 2.4, 3.2], c: 0.45, f(s, a, t, D, P) { const w = env(t, 0, D * 0.32, D * 0.66, D * 0.86), z = Math.sin(t * 2.1) * w; s.g[BY] += w * 0.045 - 0.03 * env(t, 0, 0.12, 0.2, 0.4); s.g[RX] -= w * 0.10; s.g[RZ] += z * 0.06; s.ant.goal += w * 0.2; ex(s, 'squeeze', w);
        arm(s, 1, w, P === 1 ? 1.2 : 2.2, 0.55, 0, 0.12, 0.9); if (P !== 1) arm(s, 0, w, 2.2, 0.55, 0, 0.12, 0.9); else arm(s, 0, w, 0.5, 0.6, 0, 0); if (once(a, 'e', t > D * 0.72)) { s.sp.vy -= 0.22; s.sp.vz += 0.5; } } },
      dance: { d: [2.6, 4.2, 5.2], c: 0.2, hold: 1, f(s, a, t, D, P) { const w = env(t, 0, 0.4, D - 0.5, D), f = [1.5, 0.95, 1.05][P], b = Math.sin(t * f * TAU), l = Math.max(0, b), q = Math.max(0, -b), A = [0.4, 0.9, 1][P];
        s.g[RZ] += w * b * 0.12 * A; s.g[BX] += w * b * -0.035 * A; s.g[BY] += w * (Math.abs(b) * 0.018 - 0.022) * A; s.g[F0 + 1] += w * q * 0.045 * A; s.g[F1 + 1] += w * l * 0.045 * A;
        if (P === 2) { s.g[RY] += w * 0.20 * Math.sin(t * f * TAU / 2); arm(s, 0, w, 1.0 + 0.5 * b, 0.35, 0, 0.9, 0.5 + 0.4 * b); arm(s, 1, w, 1.0 - 0.5 * b, 0.35, 0, 0.9, 0.5 - 0.4 * b); } else if (P === 1) { arm(s, 1, w, 0.55 + 0.25 * b, 0.2, 0, 0.3, 0.4 + 0.5 * b); arm(s, 0, w, 0.4 - 0.3 * b, 0.35); if (l + q > 0.95) s.sp.vy -= 0.02; } else { arm(s, 1, w * 0.8, 0.35, 0.05, 0, 0.9 + 0.2 * b, 0, 0.6); arm(s, 0, w * 0.8, 0.35, 0.05, 0, 0.9 - 0.2 * b, 0, 0.6); }
        ex(s, P === 0 ? 'glance' : 'happy', w); } },
      inspect: { d: [2.2, 3.4, 3.6], c: 0.5, hold: 1, f(s, a, t, D, P) { const w = env(t, 0, 0.4, D - 0.45, D), u = S(0.15 * D, 0.45 * D, t) - S(0.55 * D, 0.82 * D, t), near = P === 1 ? 0.03 : 0; s.g[RX] += w * (0.17 * u - 0.09 * (1 - u) + near); s.g[BY] += w * (0.015 - 0.05 * u); s.g[RZ] += w * 0.07 * Math.sin(t * 1.9);
        if (!point(a.o.target, a.p)) a.p.set(player.pos.x, player.pos.y + 1.55 - 1.45 * u, player.pos.z); s.eyeAt = a.p; ex(s, 'curious', w * 0.8); ex(s, 'focused', w * u * 0.6); if (P === 1) arm(s, 1, w, 0.55, 0.05, 0, 0.35, 0.3); } },
      flinch: { d: [0.9, 1.1, 1.3], c: 0.08, mob: 1, f(s, a, t, D, P) { const w = env(t, 0, 0.09, D * 0.45, D); s.g[RX] -= w * (P === 1 ? -0.06 : 0.17); s.g[BY] -= w * 0.05; s.ant.goal -= w * 0.3; if (once(a, 'j', 1)) s.ant.vx += 6; ex(s, 'surprised', env(t, 0, 0.06, 0.35, 0.6)); ex(s, 'worried', env(t, 0.35, 0.6, D - 0.2, D));
        if (P === 1) arm(s, 1, w, 0.75, 0.5, 0, 0.1, 0.9); else if (P === 0) for (const j of [0, 1]) arm(s, j, w, 0.35, 0.55, 0, 1.0, 0); else { reachL(s, 0, w, 0.11, 0.62, 0.40, 0.6); reachL(s, 1, w, 0.11, 0.62, 0.40, 0.6); } } },       // L-07 steps its arm out in front instead of hiding
      cheer: { d: [1.3, 2.4, 3.0], c: 0.35, f(s, a, t, D, P) { const w = env(t, 0.05, 0.32, D - 0.5, D); ex(s, 'happy', w); s.ant.goal += w * 0.15;
        if (P === 0) { const p = env(t, 0.1, 0.3, 0.42, 0.7); arm(s, 1, w, 1.6 + 0.7 * p, 0.15, 0, 1.5 - 0.7 * p, 0, 0.7); s.g[BY] += p * 0.025; glance(s, 1, 0, env(t, 0.75, 0.9, D, D + 1)); return; }     // one small pump, then checks nobody saw
        const h = P === 2 ? 0.11 : 0.055, T = 2 * Math.sqrt(2 * h / 1.62), y = hop(t, 0.28, h) + hop(t, 0.36 + T, h * 0.8); s.g[BY] -= 0.05 * env(t, 0, 0.2, 0.24, 0.32); air(s, y); if (once(a, 'l1', t > 0.28 + T) || once(a, 'l2', t > 0.36 + T * 1.9)) { s.sp.vy -= 0.32; dust(s, 0, 0, 2); }
        const wv = 0.16 * Math.sin(t * 9); arm(s, 1, w, P === 1 ? 1.55 : 2.35 + wv, 0.45 + wv, 0, 0.2, 0.9); if (P === 2) arm(s, 0, w, 2.35 - wv, 0.45 - wv, 0, 0.2, 0.9); else arm(s, 0, w, 1.4, 0.5); } },
      shrug: { d: [1.0, 1.5, 1.9], c: 0.4, mob: 1, f(s, a, t, D, P) { const w = env(t, 0, 0.28, D - 0.5, D - 0.05), A = [0.55, 0.9, 1][P]; s.g[BY] += w * 0.026 * A; s.g[RZ] += w * 0.09 * A; arm(s, 1, w, 0.45 * A, 0.45 * A, 0, 0.85, 0.9); arm(s, 0, w, 0.45 * A, 0.45 * A, 0, 0.85, 0.9); ex(s, P === 0 ? 'glance' : 'curious', w); glance(s, 0, 0.9, w * 0.7); } },
      highfive: { d: [1.5, 1.9, 2.3], c: 0.72, near: 0.17, f(s, a, t, D, P) { const o = a.o.with, w = env(t, 0, 0.35, D - 0.5, D), go = S(0.42, 0.72, t); let p;
        if (o != null) { const L = s.i === 1 || (o !== 1 && s.i === 0) ? s : R[o], M = L === s ? R[o] : s, lp = L.rb.position, mp = M.rb.position; a.j = L === s ? 1 : 0; const dx = mp.x - lp.x, dz = mp.z - lp.z, d = Math.hypot(dx, dz) || 1; p = a.p.set((lp.x + mp.x) / 2 + dz / d * 0.27, Math.max(lp.y, mp.y) + 0.86, (lp.z + mp.z) / 2 - dx / d * 0.27); }
        else { p = at(s, a, 'hand'); if (a.j == null) a.j = side(s, p); }
        front(s, p, 0.30, 1.0, 0.24, a.j, a.q); a.q.lerp(p, go); if (a.hit) a.q.y -= 0.16 * S(0.02, 0.35, t - a.ht); reach(s, a.j, w, a.q, 0.8); if (o != null) { const d = R[o].rb.position.distanceTo(s.rb.position); lean(s, p, w * go); step(s, d, (d + 0.98) / 2, 0.28 * S(0, 0.4, t) * (1 - S(D - 0.5, D, t))); } else lean(s, p, w * go); s.g[RX] -= w * (1 - go) * 0.06; if (a.hit && once(a, 'bk', 1)) { s.sp.vx -= 0.8; s.sp.vy -= 0.15; } ex(s, a.hit ? 'happy' : 'focused', w); } },
      give: { d: [2.0, 2.6, 3.4], c: 0.7, near: 0.2, f(s, a, t, D, P) { const p = at(s, a, 'hand'), w = env(t, 0, 0.6, D - 0.45, D); prop(s, a); front(s, p, [0.46, 0.72, 0.60][P], 0.64, P === 0 ? 0.055 : 0.13, 1, a.q); if (P !== 0) a.q.lerp(p, 0.85 * S(0.85, 0.35, a.q.distanceTo(p))); lean(s, p, w); s.g[RX] += w * 0.02;
        reach(s, 1, w, a.q, a.hit ? 0.9 : 0.30); if (P === 0) reach(s, 0, w, front(s, p, 0.46, 0.64, 0.055, 0, v4), 0); ex(s, P === 0 ? 'glance' : 'soft', w); if (P === 0) glance(s, 0.9, -0.3, S(1.0, 1.2, t)); } },
      wave: { d: [1.5, 2.2, 2.8], c: 0.3, mob: 1, f(s, a, t, D, P) { const w = env(t, 0, [0.22, 0.4, 0.5][P], D - 0.45, D), f = [2.5, 1.3, 1.25][P], b = Math.sin(t * f * TAU); if (P === 1) { arm(s, 1, w, 1.25 + 0.14 * b, 0.35, 0, 0.25, 0.4 + 0.5 * b); s.g[BY] += w * 0.012; }
        else arm(s, 1, w, 0.4, P === 0 ? 2.15 : 2.45, 0, -0.55 + (P === 0 ? 0.28 : 0.42) * b, 0.8, 0.5); s.g[RZ] += w * (P === 2 ? 0.09 + 0.02 * b : 0.035); ex(s, P === 0 ? 'soft' : 'happy', w * (P === 0 ? 0.8 : 1)); } },
      point: { d: [2.2, 2.6, 3.0], c: 0.4, hold: 1, f(s, a, t, D, P) { const w = env(t, 0, 0.35, D - 0.4, D), p = point(a.o.target, a.p) || front(s, null, 4, 0.8, 0, 1, a.p); a.o.look = a.o.look || 0; aim(s, 1, w, p, P); s.g[RX] += w * 0.05; s.g[RY] -= w * 0.10; ex(s, 'neutral', w); s.eyeAt = env(t, D * 0.42, D * 0.42 + 0.05, D * 0.66, D * 0.66 + 0.05) > 0.5 ? null : a.p; } },    // looks there, at him, there again
      // the old emotes (robotEmote): same timing as before
      attention: { d: [2, 2, 2], c: 0.3, mob: 1, f(s, a, t, D, P) { const w = env(t, 0, 0.3, D - 0.35, D); arm(s, 1, w, P === 1 ? 1.5 : 2.75, 0.12, 0, 0.12 * Math.sin(t * 6), 0.8); s.g[BY] += w * 0.03; s.g[RX] -= w * 0.03; s.ant.goal += w * 0.12; ex(s, 'surprised', w * 0.45); } },
      tapPoint: { d: [3.8, 3.8, 3.8], c: 0.35, mob: 1, f(s, a, t, D, P) { const w = env(t, 0, 0.3, 1.25, 1.5), k = env(t, 1.35, 1.75, D - 0.4, D), b = Math.max(0, Math.sin((t - 0.3) * 1.9 * TAU)), c = rigOf(s).c;
        if (t < 1.45) reachL(s, 1, w, P === 1 ? 0.03 : 0.06, P === 1 ? 0.52 : 0.50, c.d[0] + (P === 0 ? 0.105 : 0.075) + 0.075 * (1 - b), 0, 0.2); else { const p = a.o.target && point(a.o.target, a.p) || front(s, null, 4, 0.8, 0, 1, a.p); aim(s, 1, k, p, P); s.eyeAt = env(t, 2.3, 2.35, 2.9, 2.95) > 0.5 ? null : a.p; s.g[RX] += k * 0.05; }
        s.g[RX] += w * 0.05; ex(s, 'soft', w * 0.7); } },
      face: { d: [2.2, 2.2, 2.2], c: 0.3, mob: 1, f(s, a, t, D, P) { const w = env(t, 0, 0.4, D - 0.5, D); s.g[RX] -= w * 0.05; s.g[RZ] += w * [0.02, 0, 0.07][P]; ex(s, 'soft', w * 0.5); } },
    };
    // arm held straight out at a far point (L-07's boom already points forward)
    function aim(s, j, w, p, P) { const g = rigOf(s), S0 = g.arms[j].arm.getWorldPosition(v2), d = v3.subVectors(p, S0); d.y = clamp(d.y, -0.35 * Math.hypot(d.x, d.z), 0.6 * Math.hypot(d.x, d.z)); d.normalize(); reach(s, j, w, v4.copy(S0).addScaledVector(d, [0.43, 0.60, 0.57][P]), -0.05); s.arm[j].fold = 0; }

    // ── things in the hand ──
    let pebG = null, pebM = null;
    function prop(s, a) { const g = rigOf(s); if (a.mesh || a.gone || !g) return; let m = a.o.mesh || (s.carry && s.carry !== a && s.carry.mesh) || null;
      if (!m) { if (!pebG) { pebG = new THREE.IcosahedronGeometry(0.040, 1); const p = pebG.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.86 + 0.24 * Math.abs(Math.sin(Math.round(x * 400) * 1.7 + Math.round(y * 400) * 2.9 + Math.round(z * 400) * 0.7)); p.setXYZ(i, x * k * 1.15, y * k * 0.82, z * k); } pebG.computeVertexNormals(); pebM = new THREE.MeshPhongMaterial({ color: 0x5c5850, flatShading: true, shininess: 4 }); } m = new THREE.Mesh(pebG, pebM); m.castShadow = true; m.userData.pebble = true; }
      a.mesh = m; if (s.carry && s.carry !== a && s.carry.mesh === m) { a.home = s.carry.home; s.carry.mesh = null; } else a.home = m.userData.pebble ? null : { p: m.parent, pos: m.position.clone(), q: m.quaternion.clone(), s: m.scale.clone() };
      m.position.set(0, 0, 0); m.quaternion.identity(); if (s.i === 0) { g.body.add(m); a.two = true; } else { g.arms[1].fore.add(m); m.position.copy(g.arms[1].tip); } }
    function drop(a, given) { const m = a.mesh; if (!m) return; a.mesh = null; a.gone = true; m.removeFromParent(); if (a.home && a.home.p && !given) { a.home.p.add(m); m.position.copy(a.home.pos); m.quaternion.copy(a.home.q); m.scale.copy(a.home.s); } }
    const BASE = { // postures that other gestures can play on top of
      sit: { d: 12, f(s, a, t) { const w = S(0.05, 0.9, t); s.g[TUCK] = w; s.g[RX] -= 0.17 * w; if (once(a, 'pf', t > 0.72)) { s.sp.vy -= 0.30; dust(s, 0, 0, 4, 0.5); } if (s.i === 1) arm(s, 1, w * 0.8, 0.42, 0.12, 0, 0.1, 0.2); else for (const j of [0, 1]) arm(s, j, w * 0.9, 0.62, 0.10, 0.2, 0.55, 0.25, 1); } },
      carry: { d: 1e9, f(s, a, t) { const w = S(0, 0.5, t); prop(s, a); if (s.i === 0) { reachL(s, 0, w, 0.062, 0.52, 0.33, 0); reachL(s, 1, w, 0.062, 0.52, 0.33, 0); } else if (s.i === 1) arm(s, 1, w, 0.35, 0.05, 0.1, 0.30, 0.22); else reachL(s, 1, w, 0.13, 0.55, 0.40, 0.30); s.g[RX] += w * 0.02; } },
    };

    // ── starting, stopping ──
    function fade(s, T) { s.snap.set(s.b); for (const a of s.arm) { a.sa.copy(a.qa); a.sf.copy(a.qf); a.so = a.o; a.sfd = a.fd; } s.k = 0; s.kT = T; }
    function finish(s, slot, cut, T) { const a = s[slot]; if (!a) return; s[slot] = null; fade(s, T || 0.34); drop(a, false); if (a.o.onDone && !a.done) { a.done = true; try { a.o.onDone(!!cut); } catch (e) { console.warn('[acts] onDone', e); } } }
    const busyStory = (s) => !!(s.r.scripted || s.r.pinned) || (typeof cine !== 'undefined' && cine.phase && !['gameplay', 'done', 'survey', 'off'].includes(cine.phase));
    function play(i, name, o, forced) {
      const s = R[i]; o = o || {}; if (!s || !rigOf(s) || !(A[name] || BASE[name]) || !s.rb.visible) return false;
      if (name === 'sit' && s.act) return false;
      if (s.act) { if (s.act.auto && s.act.name === name && s.act.o.with === o.with) { s.act.auto = false; Object.assign(s.act.o, o); return true; } return false; }     // its partner already pulled it in: adopt the callbacks
      if (!forced && (busyStory(s) || s.r.emote)) return false;
      if (BASE[name]) { if (s[name === 'sit' ? 'base' : 'carry'] || (name === 'sit' && s.r._walk)) return false; }
      else if (!forced && !A[name].mob && s.r._walk) return false;
      const d = BASE[name] ? BASE[name].d : A[name].d[i], a = { name, t: 0, o: Object.assign({}, o), D: o.dur || d, hit: false, ht: 0, p: V(), q: V(), n: -1, forced: !!forced, sg: rnd() < 0.5 ? -1 : 1 };
      if (BASE[name]) s[name === 'sit' ? 'base' : 'carry'] = a; else s.act = a;
      if (name !== 'carry') { fade(s, 0.28); s.idle.kind = null; s.idle.t = 2.5 + rnd() * 3; }
      if (o.with != null && !o._auto && (name === 'highfive' || name === 'hug') && R[o.with] && o.with !== i) { if (play(o.with, name, { with: i, dur: o.dur, _auto: true }) && R[o.with].act) { R[o.with].act.auto = true; R[o.with].act.D = a.D = Math.max(a.D, R[o.with].act.D); } }
      return true;
    }
    function stop(i) { const s = R[i]; if (!s) return; finish(s, 'act', true); finish(s, 'base', true, 0.6); finish(s, 'carry', true); }
    function emote(i, kind, target) { const s = R[i]; if (!s || !rigOf(s)) return; finish(s, 'act', true, 0.2); play(i, kind, { target: target ? target.clone() : null, dur: EMOTE_LEN[kind] }, true); }

    // ── little things it does when nothing is happening ──
    function idleLife(s, dt) { const I = s.idle; if (!I.kind) { I.t -= dt; if (I.t > 0) return; const n = rnd(); I.kind = n < 0.36 ? 'shift' : n < 0.58 ? 'glance' : n < 0.80 ? 'tool' : 'scan'; I.u = 0; I.s = rnd() < 0.5 ? -1 : 1; I.d = I.kind === 'shift' ? 2.6 + rnd() * 2 : I.kind === 'scan' ? 3.4 : I.kind === 'tool' ? 1.7 : 1.9;
        I.j = -1; if (I.kind === 'glance') { let b = 12; for (const o of R) if (o !== s && o.rb.visible) { const d = o.rb.position.distanceTo(s.rb.position); if (d < b) { b = d; I.j = o.i; } } if (I.j < 0) I.kind = 'shift'; } if (s.i === 0 && I.kind === 'shift') I.d *= 0.7; }
      I.u += dt; const t = I.u, D = I.d, w = env(t, 0, 0.45, D - 0.5, D), P = s.i; if (t >= D) { I.kind = null; I.t = [3.0, 4.5, 3.8][P] + rnd() * 5; return; }
      if (I.kind === 'shift') { s.g[BX] += w * I.s * 0.022; s.g[RZ] -= w * I.s * [0.022, 0.030, 0.045][P]; }
      else if (I.kind === 'glance') { const o = R[I.j].rb.position; s.eyeAt = v0.set(o.x, o.y + 0.75, o.z).clone(); const h = wrap(Math.atan2(o.x - s.rb.position.x, o.z - s.rb.position.z) - s.r.heading); s.g[RY] += w * clamp(h, -0.26, 0.26); s.g[RZ] += w * (P === 2 ? 0.05 : 0.015); }
      else if (I.kind === 'scan') { const q = Math.sin(t / D * TAU); s.g[RY] += w * q * 0.24 * I.s; glance(s, q * I.s, 0.15, w); if (P === 1) s.g[BY] += w * 0.02; }
      else if (P === 0) { arm(s, 1, w, 0.45, 0.05, 0, 0.9, null, env(t, 0.45, 0.62, 0.95, 1.15)); glance(s, 0.8, -0.9, w); ex(s, 'focused', w * 0.6); }     // flicks its saw shut and open
      else if (P === 1) { arm(s, 1, w, 0.30, 0.02, 0, 0.12, 0.45 * Math.max(0, Math.sin((t - 0.4) * 3 * TAU)) * env(t, 0.4, 0.45, 1.05, 1.1)); glance(s, 0.8, -0.8, w); }
      else { const b = Math.max(0, Math.sin((t - 0.4) * 1.8 * TAU)) * env(t, 0.4, 0.5, 1.3, 1.4); reachL(s, 0, w, 0.07 + 0.03 * b, 0.52, 0.38, 0.1 + 0.3 * b); reachL(s, 1, w, 0.07 + 0.03 * b, 0.52, 0.38, 0.1 + 0.3 * b); glance(s, 0, -0.9, w); ex(s, 'soft', w * 0.7); } }    // taps its claws together

    // ── two-bone reach ── target in body space → shoulder and elbow turns. pole lifts the elbow outward
    const IKa = Q(), IKf = Q();
    function solveArm(rec, T, pole) { const u = rec.el, f = rec.tip, S0 = rec.arm.position; const d = v0.subVectors(T, S0), A0 = u.y * f.y + u.z * f.z, B0 = u.z * f.y - u.y * f.z, Rr = Math.hypot(A0, B0), ph = Math.atan2(B0, A0), k = (x) => clamp(x, -1, 1);
      const max = Math.sqrt(u.lengthSq() + f.lengthSq() + 2 * (u.x * f.x + Rr)) - 0.004, l = clamp(d.length(), 0.10, max), th = Math.max(-2.5, ph - Math.acos(k(((l * l - u.lengthSq() - f.lengthSq()) / 2 - u.x * f.x) / Rr)));
      IKf.setFromAxisAngle(X1, th); const p = v1.copy(f).applyQuaternion(IKf).add(u).normalize(); d.normalize(); q0.setFromUnitVectors(p, d);
      const e = v2.copy(u).applyQuaternion(q0); e.addScaledVector(d, -e.dot(d)); const g = v3.set(rec.sx * (0.7 + pole), -0.8 + pole * 0.6, -0.35); g.addScaledVector(d, -g.dot(d));
      if (e.lengthSq() > 1e-6 && g.lengthSq() > 1e-6) { e.normalize(); g.normalize(); const an = Math.atan2(v4.crossVectors(e, g).dot(d), e.dot(g)); q1.setFromAxisAngle(d, an); q0.premultiply(q1); } IKa.copy(q0); }

    // ── one leg to a planted ankle ── A = ankle in the world. The hip slides up into the skirt when the body sits low
    function solveLeg(s, j, Ax, Ay, Az, yaw, lift, pitch, tuck) { const g = rigOf(s), L = g.legs[j], pz = g.pistons[j], a = g.body.worldToLocal(v0.set(Ax, Ay, Az)), h = v1.copy(L.rest); h.z += tuck * 0.17; const Lm = pz.La - pz.travel, dx = a.x - h.x, dz = a.z - h.z, h2 = dx * dx + dz * dz;
      if (h2 < Lm * Lm) h.y = Math.max(h.y, a.y + Math.sqrt(Lm * Lm - h2)); const d = v2.subVectors(a, h); let len = d.length() || 0.001; d.divideScalar(len); len = clamp(len, Lm, pz.La + 0.058);
      L.node.position.copy(h); L.node.quaternion.setFromUnitVectors(DN, d); pz.shin.position.y = pz.y0 - (len - pz.La); pz.shin.updateWorldMatrix(true, false); levelFoot(pz, yaw, lift * 0.6, false); if (pitch) { pz.foot.quaternion.multiply(q3.setFromAxisAngle(X1, pitch)); pz.foot.updateWorldMatrix(false, false); } setToes(pz, clamp(lift, 0, 1), 1); }
    const legHome = (s) => { const g = rigOf(s); return g.c.hip[1] - g.c.La; };                      // ankle height at rest

    function pre(dt) {
      dt = clamp(dt || 0, 0, 0.1); if (!dt) dt = 1e-4;
      for (const s of R) { const g = rigOf(s); if (!g) continue; const r = s.r, P = s.i, rb = s.rb; s.t += dt; s.dt = dt;
        s.far = !rb.visible || rb.position.distanceToSquared(camera.position) > 3600;
        const walking = !!(rb.userData.gait && performance.now() - rb.userData.gait.time < 120); s.wasWalk = s.walking; s.walking = walking;
        // the story, or its own feet, always win
        if (s.act && !s.act.forced && (busyStory(s) || (walking && !A[s.act.name].mob))) finish(s, 'act', true, 0.2);
        if (s.base && (busyStory(s) || walking)) finish(s, 'base', true, 0.3); if (s.carry && (busyStory(s) || !rb.visible)) finish(s, 'carry', true, 0.2);
        // time and contact
        for (const slot of ['base', 'carry', 'act']) { const a = s[slot]; if (!a) continue; a.t += dt; const def = A[a.name];
          if (!a.hit) { let c = def ? def.c : 0.8, ok = a.t >= c; if (ok && def && def.near && !s.far) { const h = anchor(P, a.j === 0 ? 'handL' : 'handR', v0), q = a.name === 'hug' || a.name === 'highfive' || a.name === 'dustoff' ? a.p : a.o.target ? point(a.o.target, v1) : hisHand(s, v1); ok = !q || h.distanceTo(q) < def.near || (a.name === 'hug' && a.t > 1.1 && h.distanceTo(q) < 0.45); }
            if (ok) { a.hit = true; a.ht = a.t; const m = a.mesh; if (a.name === 'give') drop(a, true); if (a.o.onContact) try { a.o.onContact(m); } catch (e) { console.warn('[acts] onContact', e); } } }
          if (s[slot] === a && a.t >= a.D) finish(s, slot, false); }
        const act = s.act, still = !walking && !r.pinned;
        // turn to whoever it is for, and don't wander off in the middle
        if (act && still && !r.scripted && !act.forced) { if (['idle', 'attend'].includes(r.state)) r.stateTimer = Math.max(r.stateTimer, Math.min(0.6, act.D - act.t + 0.1));
          let p = null; if (act.o.with != null) p = R[act.o.with].rb.position; else if (act.o.target) p = point(act.o.target, v0); else if (['offerhand', 'fistbump', 'hug', 'dustoff', 'give', 'inspect', 'salute', 'wave'].includes(act.name)) p = player.pos;
          if (p && !s.base) { r.heading += wrap(Math.atan2(p.x - r.pos.x, p.z - r.pos.z) - r.heading) * Math.min(1, dt * 4); rb.rotation.y = r.heading; } }
        // the body turns at its own pace, the feet step after it
        const H = rb.rotation.y; if (s.vyaw == null || r.pinned) s.vyaw = H; { const d = wrap(H - s.vyaw); s.vyaw += walking ? d * Math.min(1, dt * 14) : clamp(d * Math.min(1, dt * 9), -[4.2, 2.8, 3.0][P] * dt, [4.2, 2.8, 3.0][P] * dt); if (Math.abs(wrap(H - s.vyaw)) > 2.2) s.vyaw = H - Math.sign(wrap(H - s.vyaw)) * 2.2; }

        // ── the pose for this frame ──
        const G = s.g; G.fill(0); for (const a of s.arm) { a.w = a.ik = 0; a.open = null; a.fold = 0; } s.dartW = 0; s.eyeAt = null; s.still = 0; s.ant.goal = 0;
        for (const k of EK) s.Eg[k][0] = s.Eg[k][1] = k === 'k' || k === 'w' ? 1 : 0; s.Eg.g = s.Eg.dy = s.Eg.h = s.Eg.p = 0;
        const m = MOOD[s.mood] || MOOD.neutral, sc = P === 0 ? 0.8 : 1; if (m.ex) ex(s, m.ex, 1); const sw = Math.sin(s.t * TAU * (m.f || 1)); s.ant.goal += m.ant || 0;
        if (!r.pinned) { G[RX] += (m.rx || 0) * sc; G[RZ] += (m.rz || 0) * sc + (m.sway || 0) * sw; G[BY] += (m.y || 0) + (m.bob || 0) * (P === 0 ? 0.5 : 1) * Math.abs(sw); }
        if (m.arms && !walking && P !== 1) { reachL(s, 0, m.arms, 0.08, 0.50, 0.38, 0.1, 0, 0.8); reachL(s, 1, m.arms, 0.08, 0.50, 0.38, 0.1, 0, 0.8); }
        if (s.heart > 0) { s.heart -= dt; ex(s, P === 0 ? 'spark' : 'heart', env(1.3 - s.heart, 0, 0.2, 1.0, 1.3)); } else if (s.mood === 'love') { s.heartT -= dt; if (s.heartT <= 0) { s.heart = 1.3; s.heartT = 60 + rnd() * 60; } }
        // looking up at him takes the whole body: there is no neck
        const lk = s.look != null ? point(s.look, s.lookP || (s.lookP = V())) : null, near = !walking && !lk && rb.position.distanceToSquared(player.pos) < 9 && level.id === 'crater';
        if (still && !r.scripted && (lk || near)) { const y = lk ? lk.y : player.pos.y + 1.5, x = lk ? lk.x : player.pos.x, z = lk ? lk.z : player.pos.z, d = Math.max(0.6, Math.hypot(x - rb.position.x, z - rb.position.z)); G[RX] -= clamp(Math.atan2(y - rb.position.y - 0.75, d) * 0.16, -0.10, 0.10); if (lk) G[RY] += clamp(wrap(Math.atan2(x - rb.position.x, z - rb.position.z) - H) * 0.6, -0.35, 0.35); }
        if (still && !act && !s.base && !s.carry && r.state !== 'manipulating' && !(r.state === 'studying_rock' && r.subPhase === 'present') && !(r.state === 'investigating_tunnel' && r.subPhase === 'looking')) idleLife(s, dt); else s.idle.kind = null;
        // walking: each has its own way of going
        const run = clamp(((walking ? r.mindSpeed || 0.4 : 0.4) - 0.7) / 0.9, 0, 1); s.run += (run - s.run) * Math.min(1, dt * 4);
        if (walking) { const ph = r.walkPhase || 0, a = Math.sin(ph); G[RZ] += -a * [-0.018, 0.034, 0.020][P]; G[BX] += a * [0.004, 0.016, 0.012][P]; G[RY] += Math.sin(ph - 0.5) * [0.01, 0.02, 0.055][P]; G[RX] += [0.015, 0, 0.01][P] + s.run * [0.13, 0.11, 0.10][P]; G[BY] += s.run * 0.016 * Math.abs(Math.cos(ph));
          if (s.run > 0.02) for (const j of [0, 1]) { const sg = j ? 1 : -1, th = rb.userData.gait.th[j]; arm(s, j, s.run * 0.9, -th * 1.1 + 0.15, 0.12, 0, P === 1 ? 0.15 : 0.95, 0); }
          if (s.run > 0.3) ex(s, 'focused', s.run * 0.5); }
        if (s.base) BASE.sit.f(s, s.base, s.base.t); if (s.carry) BASE.carry.f(s, s.carry, s.carry.t); if (act) A[act.name].f(s, act, act.t, act.D, P);
        if (s.base && act) { G[F0] = G[F0 + 1] = G[F0 + 2] = G[F1] = G[F1 + 1] = G[F1 + 2] = 0; }
        // crossfade from whatever it was doing
        s.k = Math.min(1, s.k + dt / s.kT); const kk = S(0, 1, s.k); for (let n = 0; n < NB; n++) s.b[n] = s.snap[n] + (G[n] - s.snap[n]) * kk; s.kk = kk;
        // weight: springs kicked by starting, stopping and landing
        const sp = s.sp; if (walking && !s.wasWalk) { sp.vx += 0.75; s.wk = 0; } if (!walking && s.wasWalk) { sp.vx += 0.62 + s.run * 0.9; sp.vy -= 0.16 + s.run * 0.2; sp.vz += 0.25 * (P === 0 ? 0.5 : 1); }
        for (let n = Math.ceil(dt / 0.017), h = dt / n; n > 0; n--) { sp.vx += (-95 * sp.rx - [12, 13, 9][P] * sp.vx) * h; sp.rx += sp.vx * h; sp.vz += (-80 * sp.rz - 8 * sp.vz) * h; sp.rz += sp.vz * h; sp.vy += (-140 * sp.y - 13 * sp.vy) * h; sp.y += sp.vy * h; }
        // ── the body bone ── turned about the hips; the skirt never goes into the ground
        const c = g.c, B = g.body, b = s.b, hy = c.hip[1]; q0.setFromEuler(eu.set(b[RX] + sp.rx, b[RY] + (r.pinned ? 0 : wrap(s.vyaw - H)), b[RZ] + sp.rz, 'YXZ')); B.quaternion.copy(q0);
        B.position.set(0, hy, 0).sub(v0.set(0, hy, 0).applyQuaternion(q0)); B.position.x += b[BX]; B.position.z += b[BZ] + b[STEP]; const tk = b[TUCK]; B.position.y += b[BY] + sp.y - tk * 0.26;
        if (!r.pinned && !walking) { const bg = rb.userData.bodyGroup; let lo = 9; for (const x of [-1, 1]) for (const z of [-1, 1]) { v0.set(x * (c.w[0] + 0.02), c.y0, z * (c.d[0] + 0.02)).applyQuaternion(q0).add(B.position); v0.y -= 0.22; v0.applyQuaternion(bg.quaternion); lo = Math.min(lo, v0.y + bg.position.y); }
          const min = 0.105 + (0.006 - 0.105) * tk + Math.min(b[F0 + 1], b[F1 + 1]); if (lo < min) B.position.y += min - lo; }
        // where the eyes go
        const gz = s.gaze; gz.on = false; if (s.eyeAt) { gz.on = true; gz.p.copy(s.eyeAt); } else if (act && act.o.with != null) { gz.on = true; anchor(act.o.with, 'eyes', gz.p); } else if (act && act.forced && act.o.target) { gz.on = false; } else if (lk) { gz.on = true; gz.p.copy(lk); }
        else if (walking && r.target) { const w = s.t % 4.6 < 3.3 || rb.position.distanceToSquared(player.pos) > 49; if (w) { gz.on = true; const h = Math.atan2(r.target.x - r.pos.x, r.target.z - r.pos.z); gz.p.set(r.pos.x + Math.sin(h) * 3, r.pos.y + 0.45, r.pos.z + Math.cos(h) * 3); } }
      }
    }

    const _A = V(), _H = V();
    function legs(s, dt) { const g = rigOf(s), rb = s.rb, r = s.r, B = g.body, b = s.b, ud = rb.userData;
      if (r.pinned) { s.feet = null; return; }
      if (s.walking) { // the gait's own legs, untouched by the acting on the body
        q1.copy(B.quaternion).invert(); g.legs.forEach((L, j) => { L.node.position.copy(L.rest).sub(B.position).applyQuaternion(q1); L.node.quaternion.premultiply(q1); const pz = g.pistons[j], lift = ud.gait.lift[j]; pz.shin.updateWorldMatrix(true, false); levelFoot(pz, rb.rotation.y, lift, false); setToes(pz, lift, 1); });
        if (s.wk < 1) { s.wk = Math.min(1, s.wk + dt / 0.2); if (s.feet) g.legs.forEach((L, j) => { const w = S(0, 1, s.wk), a = g.pistons[j].foot.getWorldPosition(_A); a.lerpVectors(s.wkA[j], a.clone(), w); solveLeg(s, j, a.x, a.y, a.z, rb.rotation.y, ud.gait.lift[j] * w, 0, 0); }); if (s.wk >= 1) s.feet = null; }
        else s.feet = null; s.stand = 0; return; }
      const p = rb.position, yaw = s.vyaw, cy = Math.cos(yaw), sy = Math.sin(yaw), ah = legHome(s); s.stand += dt;
      const st = b[STEP], hx = Math.sin(rb.rotation.y) * st, hz = Math.cos(rb.rotation.y) * st, home = (j) => { const h = g.legs[j].rest; return _H.set(p.x + h.x * cy + h.z * sy + hx, 0, p.z - h.x * sy + h.z * cy + hz); };
      if (s.feet && Math.hypot(s.fp.x - p.x, s.fp.z - p.z) > 0.5) s.feet = null;
      if (!s.feet) { s.feet = [0, 1].map(j => { const h = home(j), f = { x: h.x, z: h.z, yaw, t: -1, u: 0, h: 0, sx: 0, sz: 0, sw: 0 }; if (s.wasWalk) { const a = g.pistons[j].foot.getWorldPosition(_A); if (Math.hypot(a.x - h.x, a.z - h.z) < 0.25) { f.x = a.x; f.z = a.z; f.h = clamp(a.y - p.y - ah, 0, 0.08); f.yaw = rb.rotation.y; } } return f; }); }
      if (!s.fp) s.fp = V(); s.fp.copy(p);
      const F = s.feet, rate = Math.abs(wrap(rb.rotation.y - yaw)); let worst = -1, we = 0;
      for (let j = 0; j < 2; j++) { const f = F[j], h = home(j); f.e = Math.hypot(h.x - f.x, h.z - f.z) + 0.14 * Math.abs(wrap(yaw - f.yaw)); if (f.e > we) { we = f.e; worst = j; } }
      if (F[0].t < 0 && F[1].t < 0 && worst >= 0 && we > (rate < 0.05 && s.stand > 0.12 ? 0.022 : 0.055)) { const f = F[worst]; f.t = 0; f.sx = f.x; f.sz = f.z; f.sw = f.yaw; f.big = clamp(we / 0.12, 0.35, 1); }
      for (let j = 0; j < 2; j++) { const f = F[j]; let up = 0; if (f.t >= 0) { f.t += dt / (rate > 0.4 ? 0.17 : 0.24); const u = Math.min(1, f.t), e = u * u * (3 - 2 * u), h = home(j); f.x = f.sx + (h.x - f.sx) * e; f.z = f.sz + (h.z - f.sz) * e; f.yaw = f.sw + wrap(yaw - f.sw) * e; up = Math.sin(Math.PI * u) * 0.036 * f.big; if (u >= 1) { f.t = -1; s.sp.vz += (j ? -1 : 1) * 0.10; } }
        f.h *= Math.exp(-dt * 14); const o = F0 + j * 3, tk = b[TUCK], fx = b[o] + tk * (j ? 0.025 : -0.025), fz = b[o + 2] + tk * 0.235, lift = Math.max(b[o + 1], up + f.h);
        _A.set(f.x + fx * cy + fz * sy, p.y + ah + lift + tk * 0.028, f.z - fx * sy + fz * cy); s.wkA[j].copy(_A); solveLeg(s, j, _A.x, _A.y, _A.z, f.yaw, clamp(lift / 0.06, 0, 0.8), -0.55 * tk, tk); } }

    function arms(s) { const g = rigOf(s), ud = s.rb.userData; g.body.updateWorldMatrix(true, true);
      g.arms.forEach((rec, j) => { const a = s.arm[j]; a.qa.copy(rec.arm.quaternion); a.qf.copy(rec.fore.quaternion); const sg = rec.sx;
        if (a.w > 0) { q0.setFromEuler(eu.set(-a.x, a.tw * -sg, a.out * sg, 'XYZ')); a.qa.slerp(q0, a.w); q0.setFromAxisAngle(X1, -a.el); a.qf.slerp(q0, a.w); }
        if (a.ik > 0 && rec.fg.length + (rec.tool ? 1 : 0) > 0) { _A.copy(a.at); if (!a.local) g.body.worldToLocal(_A); solveArm(rec, _A, a.pole); a.qa.slerp(IKa, a.ik); a.qf.slerp(IKf, a.ik); }
        if (s.kk < 1) { a.qa.copy(q0.copy(a.sa).slerp(a.qa, s.kk)); a.qf.copy(q0.copy(a.sf).slerp(a.qf, s.kk)); }
        rec.arm.quaternion.copy(a.qa); rec.fore.quaternion.copy(a.qf);
        if (rec.fg.length) { const hid = rec.fp ? -rec.fp.f1.rotation.z : 0; let o = a.open == null ? hid : a.open * 0.55; if (s.kk < 1) o = a.so + (o - a.so) * s.kk; a.o = o; rec.fg.forEach((f, k) => f.node.quaternion.copy(f.rest).multiply(q0.setFromAxisAngle(Z1, k === 0 ? -o : k === 1 ? o : rec.fp.sign * o * 0.8))); }
        if (rec.tool) { let f = a.fold; if (s.kk < 1) f = a.sfd + (f - a.sfd) * s.kk; a.fd = f; rec.tool.quaternion.copy(rec.toolQ).multiply(q0.setFromAxisAngle(X1, f * 1.62)); rec.tool.position.copy(rec.toolP); rec.tool.position.x += f * sg * 0.030; } });
      const h = (s.act && s.act.mesh && s.act.two && s.act) || (s.carry && s.carry.mesh && s.carry.two && s.carry); if (h) { g.body.updateWorldMatrix(true, true); anchor(s.i, 'handL', v0); anchor(s.i, 'handR', v1); h.mesh.position.copy(g.body.worldToLocal(v0.add(v1).multiplyScalar(0.5))); } }

    // ── antenna: two light springs dragged about by the body ──
    function antenna(s, dt) { const g = rigOf(s), a = s.ant, n = g.ant; if (!n) return; n[0].getWorldPosition(v0); v0.y = 0; v1.subVectors(v0, a.p).divideScalar(dt); a.p.copy(v0); if (a.n++ < 2 || v1.lengthSq() > 64) { a.v.set(0, 0, 0); if (a.n < 3 || v1.lengthSq() > 64) return; }
      v2.subVectors(v1, a.v).divideScalar(dt).clampLength(0, 14); a.v.lerp(v1, Math.min(1, dt * 30)); g.body.getWorldQuaternion(q0).invert(); v2.applyQuaternion(q0); const gx = -a.goal * -0.55;
      for (let k = Math.ceil(dt / 0.012), h = dt / k; k > 0; k--) { a.vx += (-190 * (a.x - gx) - 4.2 * a.vx - v2.z * 3.4) * h; a.x = clamp(a.x + a.vx * h, -0.55, 0.55); a.vz += (-190 * a.z - 4.2 * a.vz + v2.x * 3.4) * h; a.z = clamp(a.z + a.vz * h, -0.55, 0.55); a.x2 += (a.x - a.x2) * Math.min(1, h * 16); a.z2 += (a.z - a.z2) * Math.min(1, h * 16); }
      n[0].rotation.set(a.x * 0.65, 0, a.z * 0.65); n[1].rotation.set(a.x2 * 1.3 - a.x * 0.3 + gx * 0.4, 0, a.z2 * 1.3 - a.z * 0.3); }

    function eyes(s, dt) { const f = s.rb.userData.face; if (!f) return; const E = s.E, G = s.Eg; let ch = 0; const k = Math.min(1, dt * 15), mv = (o, q, g) => { const d = g - o[q]; if (Math.abs(d) > 0.0015) { o[q] += d * k; ch = 1; } };
      for (const n of EK) { mv(E[n], 0, G[n][0]); mv(E[n], 1, G[n][1]); } for (const n of ['g', 'dy', 'h', 'p']) mv(E, n, G[n]); if (ch) rbt_eyeWrite(f, E);
      const top = Math.max(E.k[0], E.k[1]) - 1; f.big = Math.max(0, top * f.cfg.size * 0.56); const m = f.eyes[0].mesh, w = s.dartW; if (w > 0) { m.position.x += (s.dart.x * Math.max(0.004, f.room.x - f.big) - m.position.x) * w; m.position.y += (s.dart.y * Math.max(0.002, f.room.y - f.big) - m.position.y) * w; } m.position.y = clamp(m.position.y + E.dy * f.room.y, -f.room.y, f.room.y); }

    function post(dt) { dt = clamp(dt || 0, 0, 0.1) || 1e-4;
      for (const s of R) { const g = rigOf(s); if (!g) continue; const ud = s.rb.userData;
        if (s.i === 1 && ud.bodyGroup.children.length > ud.kids) for (const o of ud.bodyGroup.children.slice(ud.kids)) { o.position.y += 0.22; g.body.add(o); }        // the spare bottle rides on the body, not beside it
        arms(s); legs(s, dt); if (!s.far) { antenna(s, dt); eyes(s, dt); } } }

    return { play: (i, n, o) => play(i, n, o), stop, emote, active: (i) => { const s = R[i]; return (s.act && s.act.name) || (s.base && 'sit') || (s.carry && 'carry') || null; },
      look(i, t) { R[i].look = t == null ? null : t; }, mood(i, n) { if (R[i]) R[i].mood = MOOD[n] ? n : 'neutral'; }, anchor, pre, post, moods: Object.keys(MOOD), acts: Object.keys(A).concat('sit', 'carry'), _r: R };
  })();
