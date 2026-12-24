  // ============================================================
  // ELIAS ACTS (v0.27.0) — his body language. He never speaks, so this is
  // his voice. Everything here is laid over the clip, after the mixer, the
  // seat, the landing and the reach.
  //
  // How it works. Each frame starts from a neutral set of GOALS (G). The
  // posture (kneel, sit), then the gesture (pat, wave …), then his own small
  // habits write into it. Nothing is keyed: every channel chases its goal on
  // a spring, each with its own stiffness, so the head leads, the chest
  // follows, the hand arrives last, and any act can be cut at any moment
  // without a jump. The result is solved on the bones in this order:
  //   hips → legs (two-bone IK, feet planted) → spine → arms (IK) → head.
  //
  // Body frame: f forward, u up, r his right; metres. Bone turns are worked
  // out from the BIND pose (he faces +X, his right is +Z), so no per-bone
  // axis is guessed.
  // Unknown to the clips: whatever is changed is put back just before the
  // next mixer.update, because the mixer skips channels that did not change.
  // ============================================================
  const eliasActs = (function () {
    const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
    const ela_ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
    const UP = new THREE.Vector3(0, 1, 0), F = V(), R = V(), P = V(), FN = V(), RN = V();
    const BX = new THREE.Vector3(1, 0, 0), PALM = 0.095, PALM_T = 0.048;      // wrist → middle of the palm, and half the glove's thickness
    let seed = 4177; const dice = () => (seed = seed * 16807 % 2147483647) / 2147483647;

    // ── springs ──
    const sp = (x) => ({ x: x || 0, v: 0 });
    function go(s, g, om, z, dt) { const n = Math.max(1, Math.ceil(om * dt / 0.35)), h = dt / n; for (let i = 0; i < n; i++) { s.v += (om * om * (g - s.x) - 2 * z * om * s.v) * h; s.x += s.v * h; } }
    function goV(s, g, om, z, dt) { const n = Math.max(1, Math.ceil(om * dt / 0.35)), h = dt / n; for (let i = 0; i < n; i++) for (const k of ['x', 'y', 'z']) { s.v[k] += (om * om * (g[k] - s.p[k]) - 2 * z * om * s.v[k]) * h; s.p[k] += s.v[k] * h; } }

    // ── the rig ──
    let B = null, bind = null, list = null, dirty = false; const base = new Map(), hipBase = V();
    function rig() {
      if (B) return B;
      if (!astronautRoot || !mixer) return null;
      const b = {}; let skel = null;
      astronautRoot.traverse(o => { if (o.isSkinnedMesh && !skel) skel = o.skeleton; });
      if (!skel) return null;
      bind = {};
      skel.bones.forEach((o, i) => { const n = o.name.replace(/^mixamorig:?/, ''); b[n] = o;
        const m = skel.boneInverses[i].clone().invert(), t = { p: V(), q: Q(), s: V() }; m.decompose(t.p, t.q, t.s); bind[n] = t; });
      for (const n of ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftArm', 'RightArm', 'LeftHand', 'RightHand', 'LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase']) if (!b[n]) return null;
      list = Object.values(b).filter(o => !/_end$/.test(o.name)); list.forEach(o => base.set(o, Q()));
      // put his own pose back before the mixer writes the next one
      const up = mixer.update.bind(mixer); mixer.update = (dt) => { undo(); return up(dt); };
      B = b; return B;
    }
    function undo() { if (!dirty) return; dirty = false; for (const o of list) o.quaternion.copy(base.get(o)); B.Hips.position.copy(hipBase); }
    function keep() { for (const o of list) base.get(o).copy(o.quaternion); hipBase.copy(B.Hips.position); dirty = true; }

    // ── bone maths ──
    const m1 = new THREE.Matrix4(), e1 = V(), e2 = V(), e3 = V(), qa = Q(), qb = Q(), qc = Q(), qd = Q(), qe = Q(), qf = Q();
    function basis(out, a, b) { e1.copy(a).normalize(); e3.crossVectors(e1, b).normalize(); e2.crossVectors(e3, e1); return out.setFromRotationMatrix(m1.makeBasis(e1, e2, e3)); }
    // the turn that takes bind directions (a0, b0) to world (a, b)
    function ori(out, a0, b0, a, b) { basis(qa, a0, b0); basis(qb, a, b); return out.copy(qb).multiply(qa.invert()); }
    function setW(bone, q, w) { bone.parent.getWorldQuaternion(qc).invert(); qc.multiply(q); if (w < 1) bone.quaternion.slerp(qc, w); else bone.quaternion.copy(qc); bone.updateMatrixWorld(true); }
    const wp = (bone, o) => o.setFromMatrixPosition(bone.matrixWorld);
    const bend = (bone, axis, a) => { if (Math.abs(a) > 1e-4) _bendWorld(bone, axis, a); };
    const a_ = V(), c_ = V(), l_ = V(), p_ = V(), k_ = V(), h_ = V(), d1 = V(), d2 = V(), t_ = V(), h0 = V(), q1 = Q(), q2 = Q();
    // Two bones to a point. `abs` 0: only swing from the pose he is in; 1: full bind-true turn, hinge square to the bend.
    function ik(U1, L1, E1, nU, nL, nE, target, pole, pole0, abs, w, soft) {
      wp(U1, a_); const s1 = wp(L1, t_).distanceTo(a_), s2 = wp(E1, c_).distanceTo(t_);
      l_.subVectors(target, a_); let D = clamp(l_.length(), Math.abs(s1 - s2) + 0.10, (s1 + s2) * (soft ? 1.4 : 0.997)); const da = s1 + s2 - 0.055; if (soft && D > da) D = da + 0.053 * (1 - Math.exp((da - D) / 0.055));      // arms: ease into full stretch, or the elbow snaps
      l_.normalize();
      p_.copy(pole).addScaledVector(l_, -pole.dot(l_)); if (p_.lengthSq() < 1e-6) p_.copy(F).addScaledVector(l_, -F.dot(l_)); p_.normalize();
      const ca = clamp((s1 * s1 + D * D - s2 * s2) / (2 * s1 * D), -1, 1), sa = Math.sqrt(1 - ca * ca);
      k_.copy(l_).multiplyScalar(ca * s1).addScaledVector(p_, sa * s1); d1.copy(k_).normalize();
      d2.copy(l_).multiplyScalar(D).sub(k_).normalize(); h_.crossVectors(l_, p_);
      const turn = (bone, child, n, nc, dir) => {
        d_.copy(dir); wp(bone, a_); wp(child, c_).sub(a_).normalize(); q1.setFromUnitVectors(c_, d_); bone.getWorldQuaternion(q2); q1.multiply(q2);
        if (abs > 0) { t_.subVectors(bind[nc].p, bind[n].p).normalize(); h0.crossVectors(t_, pole0); ori(q2, t_, h0, d_, h_).multiply(bind[n].q); q1.slerp(q2, abs); }
        setW(bone, q1, w);
      };
      turn(U1, L1, nU, nL, d1); turn(L1, E1, nL, nE, d2);
    }
    const d_ = V();
    const world = (o, f, u, r) => o.copy(P).addScaledVector(F, f).addScaledVector(UP, u).addScaledVector(R, r);
    const dirW = (o, d) => o.set(0, 0, 0).addScaledVector(F, d.x).addScaledVector(UP, d.y).addScaledVector(R, d.z);
    const toBody = (o, w) => { t_.subVectors(w, P); return o.set(t_.dot(F), t_.y, t_.dot(R)); };
    const dirB = (o, w) => { t_.copy(w); return o.set(t_.dot(F), t_.y, t_.dot(R)); };

    // ── state that is sprung ──
    const S = { hy: sp(), hf: sp(), hs: sp(), hp: sp(), ln: sp(), sd: sp(), tw: sp(), nk: sp(), nt: sp(), shL: sp(), shR: sp(), as: sp(), ad: sp(),
      ly: sp(), lp: sp(), cy: sp(), cp: sp(), lk: sp(), lc: sp() };
    const mkArm = (s) => ({ s, w: 0, p: V(), v: V(), f: V(), n: V(), pole: V(), curl: 0, th: 0, err: 9, on: false, over: 0, q: Q(), roll: 0, age: 0 });
    const mkLeg = (s) => ({ s, k: 0, p: V(), v: V(), pit: sp(), pole: V(), clip: V(), cq: Q() });
    const A = { L: mkArm(-1), R: mkArm(1) }, Lg = { L: mkLeg(-1), R: mkLeg(1) };
    const G = { arm: {}, leg: {} };
    const knee = { L: V(), R: V() }, hipJ = { L: V(), R: V() }, chest = V(), headP = V(), fore = V(); let solved = false;

    // ── what is going on ──
    let post = null, act = null, auto = null, T = 0, still = 0, quick = 0, mood = null, warmT = 0, tiredT = 0, runT = 0, leanCd = 0, idleAt = 7, idleK = 0, shiftAt = 5, shiftS = 0, breath = 0, airWas = 1;
    let look = null, lookW = 1; const gl = { t: 0, hold: 0, w: 0, fn: null, next: 3, earthAt: 40, seen: [0, 0, 0] };
    const L_ = V(), tw_ = V(), goal = V(), v1 = V(), v2 = V(), v3 = V(), v4 = V();
    const has = (fn) => { try { return !!fn(); } catch (e) { return false; } };
    const air = () => oxygen.percent / Math.max(1, oxygen.capacity);
    // whole-body scenes: he is not ours at all
    const taken = () => !astronautRoot || !astronautRoot.visible || controlMode !== 'walking' || oxygen.dead || rescueSit.active || astroSeat.want || astroSeat.w > 0.01 || cine.phase !== 'gameplay' ||
      has(() => opening.active || opening.pending) || has(() => seatRise.t >= 0 && seatRise.t < seatRise.HOLD) || shackletonMemory.isActive() || level.fading || has(() => demoEnd.active);
    const moving = () => Math.abs(input.forward) + Math.abs(input.strafe) > 0.05 || input.jump || Math.hypot(player.vel.x, player.vel.z) > 0.7;
    const danger = () => air() < 0.08 && !refill.connected;
    const busy = () => moving() || !player.grounded || jumpPhase !== null || landSq.a > 0 || reach.active || reach.blend > 0.3 || !!interact.carry || airlockLock || !!airlockDrive || danger();
    const scenery = () => { for (let i = 0; i < robotStates.length; i++) { const r = robotStates[i]; if ((r.pinned || r.scripted) && Math.hypot(r.pos.x - player.pos.x, r.pos.z - player.pos.z) < 14) return true; } return interact.down || airlockLock || !!airlockDrive; };

    const robotOf = (o) => (typeof o.robot === 'number' && robots[o.robot]) ? o.robot : -1;
    function targetOf(a, key, out) {                               // where this act is aimed, world; false if nowhere
      const o = a.o, t = typeof o.target === 'function' ? o.target() : o.target;
      if (t && t.isVector3) { out.copy(t); return true; }
      const i = robotOf(o); if (i < 0) return false;
      const g = robotActs.anchor(i, key, out); if (g && g !== out) out.copy(g); return true;
    }
    const groundAt = (x, z) => clamp(playerGroundY(x, z, player.pos.y), player.pos.y - 0.22, player.pos.y + 0.22) - astroY();
    const astroY = () => astronautRoot.position.y;                 // ground heights below are relative to his drawn feet

    // ── goal helpers ──
    // p, pole, f (fingers), n (palm faces) in the body frame. `surf` true: p is the surface the palm rests on.
    function arm(s, p, f, n, o) { const g = G.arm[s] = Object.assign({ p: p.clone(), f: f.clone().normalize(), n: n.clone().normalize(), pole: null, curl: 0.35, th: 0.1, om: 9, z: 0.82, off: PALM, w: 1 }, o || {}); if (g.surf) g.p.addScaledVector(g.n, -PALM_T); return g; }
    const X = (f, u, r) => new THREE.Vector3(f, u, r);
    const atChest = (f, u, r) => X(f + chest.x - 0.06, u + chest.y, r);
    function leg(s, f, y, r, pit, pole) { G.leg[s] = { p: X(f, y, r), pit: pit || 0, pole: pole || X(1, 0, 0) }; }
    const touch = (a) => { if (a.hit) return; a.hit = true; a.c = a.t; if (a.o.onContact) try { a.o.onContact(); } catch (e) { console.warn('[elias] onContact', e); } };
    const reached = (a, s, lim, late) => a.hit || (A[s].on && A[s].w > 0.85 && A[s].err < lim) || a.t > late;
    // where two hands would meet: on the line between them, nearer the small one
    function meet(a, key, hgt, out) {
      const i = robotOf(a.o); if (a.o.target) { targetOf(a, key, out); if (i < 0 || out.y > robots[i].position.y + 0.33) return false; }      // a hand that just hangs is not an offer: wait at the meeting point instead
      if (i < 0) { out.copy(world(v1, 0.5, chest.y - 0.12, 0.1)); return false; }
      const r = robots[i].position, d = Math.hypot(r.x - P.x, r.z - P.z) || 1; out.copy(P).lerp(r, clamp((d - 0.42) / d, 0.3, 0.6)); out.y = r.y + hgt; out.addScaledVector(R, 0.08);
      const other = robotActs.active(i); let h = robotActs.anchor(i, key, v2); { const h2 = robotActs.anchor(i, key === 'handR' ? 'handL' : 'handR', v4); if (h && h2 && h2.y > h.y + 0.12) h = v2.copy(h2); }   // its hand is on the way: go to the hand itself
      if (other && h && h.distanceTo(out) < 0.34 && h.y > r.y + 0.3) { a.m = Math.min(1, (a.m || 0) + 0.08); out.lerp(h, a.m); }
      return true;
    }
    const facing = (o) => { o.set(tw_.x - P.x, 0, tw_.z - P.z); if (o.lengthSq() < 1e-4) o.copy(F); return dirB(o, o.normalize()); };

    // ── postures ──
    const POSE = {
      // Down on one knee: a look first, a small breath in, the right foot slides back, a slow lunar sink, the left hand finds the knee.
      kneel(p) {
        const t = p.t, i = robotOf(p.o); let d = 1.0; if (targetOf(p, 'eyes', tw_)) d = Math.hypot(tw_.x - P.x, tw_.z - P.z);
        G.look = 'post'; G.nk += 0.05;
        if (t < 0.30) { G.hy += 0.006; G.ln += 0.10; G.hs -= 0.02; return; }
        const hug = act && act.name === 'hug', back = hug ? clamp(0.80 - d, 0, 0.1) : clamp((i >= 0 || p.o.target ? 0.98 - d : 0), 0, 0.22);
        const pf = -0.08 - back + (hug ? 0.04 + clamp(d - 0.80, 0, 0.16) : act && /pat|dustoff/.test(act.name) ? 0.165 : 0), n1 = Math.sin(T * 0.43) * 0.6 + Math.sin(T * 0.29 + 1.7) * 0.4, up = act && (act.name === 'pat' || act.name === 'dustoff') ? 0.105 : hug ? 0.09 : 0;
        const hipY = 0.315 + up + 0.004 * Math.sin(breath);
        G.hy += hipY - 0.695; G.hf += pf - 0.05; G.hs += 0.014 * n1 + 0.012; G.hp += 0.06;
        G.ln += (hug ? 0.24 : 0.17) + 0.012 * Math.sin(breath); G.sd += 0.03 * n1; G.nk += hug ? 0.05 : 0.02; G.nt += 0.05 * n1;
        const kf = Math.sqrt(Math.max(0.01, 0.1105 - Math.pow(hipY - 0.115, 2))), ank = 0.185, sb = Math.sqrt(0.0784 - Math.pow(ank - 0.115, 2));
        leg('R', pf + kf - sb, ank, 0.15, 1.22, X(1, -0.5, 0.05)); leg('L', pf + 0.36, 0.108, -0.165, 0, X(1, 0.6, -0.12));
        G.hipOm = 4.0;
        if (t > 0.75) { const kn = knee.L; arm('L', X(kn.x - 0.015, kn.y + 0.078, kn.z + 0.02), X(0.9, -0.25, 0.35), X(0.1, -1, 0), { surf: true, curl: 0.55, th: 0.3, om: 7, pole: X(-0.5, -0.2, -0.8) }); }
        if (t > 0.95) { v1.lerpVectors(hipJ.R, knee.R, 0.62); arm('R', X(v1.x, v1.y + 0.10, v1.z + 0.03), X(0.95, -0.2, -0.25), X(0, -1, 0.1), { surf: true, curl: 0.5, th: 0.25, om: 6, pole: X(-0.7, 0, 0.7) }); }
      },
      // On the ground, legs out, weight back on his hands, looking at the sky or whoever is beside him.
      sit(p) {
        const t = p.t, n1 = Math.sin(T * 0.33) * 0.6 + Math.sin(T * 0.21 + 2) * 0.4, pf = -0.24;
        if (t < 0.25) { G.ln += 0.12; G.nk += 0.15; return; }
        const dn = ela_ss(0.25, 0.95, t), gp = groundAt(P.x + F.x * pf, P.z + F.z * pf);
        G.hy += (0.185 + gp - 0.695) * (0.55 + 0.45 * dn); G.hf += (pf - 0.05) * (0.7 + 0.3 * dn); G.hp += -0.35 * dn; G.hipOm = 3.6;
        G.ln += dn < 0.7 ? 0.30 : -0.20 + 0.012 * Math.sin(breath); G.nk += dn < 0.7 ? 0 : 0.14; G.hs += 0.008 * n1; G.sd += 0.02 * n1; G.nt += 0.06 * n1;
        const o = dn > 0.6;
        leg('L', o ? pf + 0.575 : 0.14, o ? 0.115 : 0.108, -0.17, o ? -1.05 : 0, X(0.35, 1, -0.05)); leg('R', o ? pf + 0.47 : 0.10, o ? 0.108 : 0.108, 0.19, o ? -0.28 : 0, X(0.3, 1, 0.12));
        for (const k of ['L', 'R']) { const s = k === 'L' ? -1 : 1, f = pf - 0.27, r = s * 0.30; world(v1, f, 0, r); arm(k, X(f, groundAt(v1.x, v1.z) + 0.005, r), X(-0.75, -0.1, s * 0.65), X(0, -1, 0), { surf: true, curl: 0.05, th: -0.2, om: 7, pole: X(-0.7, 0.1, s * 0.7) }); }
      },
    };

    // ── gestures: return true when finished ──
    const HAND = (a) => a.side || (a.side = 'R');
    const ACT = {
      wave(a) {
        const t = a.t, to = targetOf(a, 'eyes', tw_), n = 3, u = (t - 0.55) / 0.62; if (to) facing(v3); else v3.set(1, 0, 0);
        if (t < 0.14) { G.sd += 0.04; return false; }              // weight to the other foot first
        const k = u > 0 && u < n ? Math.sin(u * Math.PI * 2) * (1 - 0.18 * u) : 0, lag = u > 0 && u < n ? Math.sin(u * Math.PI * 2 - 0.7) * (1 - 0.18 * u) : 0;
        const p = atChest(0.20, 0.40, 0.47 + 0.055 * k);
        if (t < 0.36) p.lerp(atChest(0.36, 0.02, 0.44), 1 - ela_ss(0.20, 0.36, t));      // out and round, not up through the shoulder
        arm('R', p, X(0.06, 1, 0.20 + 0.42 * lag), v3, { curl: 0.12, th: -0.35, om: 10, pole: X(-0.25, -0.75, 0.65) });
        G.shR += 0.10; G.sd -= 0.05; G.hs -= 0.018; G.nt += 0.07; G.look = 'act'; if (u > 0) touch(a);
        return t > 0.55 + n * 0.62 + (a.o.hold || 0.12);
      },
      pat(a) {
        const s = HAND(a), t = a.t, sg = s === 'R' ? 1 : -1; if (!targetOf(a, 'head', tw_)) world(tw_, 0.62, 1.1, 0.05);
        facing(v3); G.look = 'act'; G.nt += 0.09 * sg; G.nk += 0.06; G.hs += 0.012 * sg; if (post) { G.tw -= 0.26 * sg; } G.shR += s === 'R' ? 0.05 : 0;
        const pt = toBody(X(0, 0, 0), tw_).addScaledVector(v3, -clamp(Math.hypot(tw_.x - P.x, tw_.z - P.z) - 0.72, 0.02, post ? 0.17 : 0.13)), fd = X(v3.x, -0.10, v3.z - 0.22 * sg), pd = X(0.12, -1, 0), po = { surf: true, curl: 0.16, th: -0.1, om: 9.5, assist: 1, pole: X(-0.35, -0.75, 0.55 * sg) };
        if (t < 0.16) { G.ln -= 0.03; return false; }
        if (!a.hit) { const up = 0.16 * (1 - ela_ss(0.45, 0.80, t)); pt.y += up; arm(s, pt, fd, pd, po); if (up < 0.01 && reached(a, s, 0.035, 1.5)) touch(a); return t > 4; }
        const u = t - a.c, tap = (c) => Math.max(0, 1 - Math.pow((u - c) / 0.17, 2)), up = 0.055 * tap(0.30) + 0.045 * tap(0.72), rest = 0.95 + (a.o.hold == null ? 0.75 : a.o.hold);
        G.nk += 0.05 * (tap(0.40) + tap(0.82));
        if (u > 0.95) { const q = ela_ss(0.95, 1.5, u); fd.z += 0.10 * q * sg; po.curl = 0.34; po.th = 0.2; }                // the rest: fingers settle round the edge
        pt.y += up; po.om = 14; arm(s, pt, fd, pd, po); return u > rest;
      },
      fistbump(a) {
        const t = a.t; meet(a, 'handR', 0.62, tw_); facing(v3); G.look = 'act';
        const pt = toBody(X(0, 0, 0), tw_), fd = X(v3.x, pt.y < chest.y - 0.25 ? -0.25 : 0, v3.z), po = { curl: 1.75, th: 1, om: 10, z: 0.75, off: 0.155, assist: 1, pole: X(-0.6, -0.7, 0.4) }, pd = X(0, -0.75, -0.66);
        if (t < 0.45) { pt.addScaledVector(v3, -0.17); pt.y += 0.03; arm('R', pt, fd, pd, po); G.tw += 0.10; return false; }       // drawn back
        if (!a.hit) { po.om = 13; arm('R', pt, fd, pd, po); if (reached(a, 'R', 0.035, 1.6 + (a.o.hold || 0))) touch(a); return t > 5; }
        const u = t - a.c; pt.addScaledVector(v3, u < 0.22 ? 0 : -0.07); pt.y += u < 0.22 ? 0 : 0.02; G.nk += 0.10 * Math.exp(-Math.pow((u - 0.3) / 0.14, 2)); po.om = 12; arm('R', pt, fd, pd, po);
        return u > 0.62;
      },
      holdhand(a) {
        const t = a.t; meet(a, 'handR', 0.55, tw_); facing(v3); G.look = 'act'; G.nt += 0.07;
        const pt = toBody(X(0, 0, 0), tw_), fd = X(v3.x, -0.12, v3.z - 0.25), pd = X(0.05, 1, -0.22), po = { surf: true, curl: 0.18, th: -0.5, om: 7, assist: 1, pole: X(-0.6, -0.6, 0.5) }, hold = a.o.hold == null ? 2.6 : a.o.hold;
        if (t < 0.12) return false;
        if (!a.hit) { pt.y -= 0.02; arm('R', pt, fd, pd, po); if (t > 0.6 && reached(a, 'R', 0.04, 1.9)) touch(a); return t > 6; }      // open, palm up, waiting
        const u = t - a.c, sq = Math.exp(-Math.pow((u - hold * 0.55) / 0.22, 2));
        po.curl = 0.18 + 0.72 * ela_ss(0.05, 0.45, u) * (1 - ela_ss(hold - 0.35, hold, u)) + 0.16 * sq; po.th = -0.5 + 1.3 * ela_ss(0.10, 0.5, u) * (1 - ela_ss(hold - 0.35, hold, u));
        pt.y += 0.008 * Math.sin(breath) + 0.012 * sq; po.om = 10; G.nk += 0.05 * sq; arm('R', pt, fd, pd, po); return u > hold;
      },
      dustoff(a) {
        const t = a.t, i = robotOf(a.o); if (!targetOf(a, 'chest', tw_)) world(tw_, 0.6, 0.7, 0);
        facing(v3); G.look = 'act'; const pt = toBody(X(0, 0, 0), tw_), side = X(-v3.z, 0, v3.x);
        if (!a.o.target && i >= 0) pt.addScaledVector(v3, -0.02);
        const u = t - 0.55, n = 3, k = Math.floor(u / 0.46), w = u / 0.46 - k, sgn = -1;
        let y = 0.10, off = 0.09, x = 0.12;
        if (u > 0 && k < n) { const st = ela_ss(0.08, 0.62, w), bk = ela_ss(0.66, 1, w); x = 0.13 - 0.25 * st + 0.25 * bk; y = 0.10 - 0.16 * st + 0.13 * bk - 0.03 * k; off = 0.004 + 0.075 * bk + 0.05 * (1 - ela_ss(0, 0.12, w)) * (k ? 0 : 1);
          G.tw += -0.07 * st + 0.07 * bk; if (st > 0.25 && a.k !== k) { a.k = k; touch(a); if (level.id !== 'wreck') { world(v1, pt.x, pt.y, pt.z); kickDust(v1.x, v1.y, v1.z, 22, 0.35, -R.x, -R.z, 0.4); } } }
        if (k >= n) { off = 0.10; y = 0.0; x = -0.08; }
        pt.addScaledVector(side, x).addScaledVector(v3, -off); pt.y += y;
        arm('R', pt, side.clone().multiplyScalar(0.62 * sgn).addScaledVector(UP, 0.70).addScaledVector(v3, 0.25), v3, { surf: true, curl: 0.10, th: -0.1, om: 15, z: 0.9, assist: 1, pole: X(-0.35, -0.6, 0.75) });
        G.nk += 0.06; return t > 0.55 + n * 0.46 + 0.30;
      },
      thumbsup(a) {
        const t = a.t, u = t - 0.5; if (targetOf(a, 'eyes', tw_)) facing(v3); else v3.set(1, 0, 0); G.look = 'act';
        const push = 0.05 * Math.exp(-Math.pow((u - 0.10) / 0.13, 2));
        const p = atChest(0.10, -0.04 + push * 0.5, 0.26).addScaledVector(v3, 0.27 + push); if (t < 0.12) return false;
        arm('R', p, X(v3.x, 0.12, v3.z - 0.10), X(-0.05, 0.05, -1), { curl: 1.85, th: -1.25, om: 10, z: 0.72, pole: X(-0.5, -0.8, 0.35) });
        if (u > 0) touch(a); G.nk += 0.13 * Math.exp(-Math.pow((u - 0.22) / 0.16, 2)); G.nt += 0.04; return u > (a.o.hold || 0.95);
      },
      salute(a) {
        const t = a.t, u = t - 0.62, hold = a.o.hold || 0.7; G.look = 'act'; if (targetOf(a, 'eyes', tw_)) facing(v3);
        if (t < 0.12) return false; G.ln -= 0.05; G.nk -= 0.02;
        const out = ela_ss(hold, hold + 0.22, u), f = X(0.42, 0.52, -0.62).normalize();
        const tip = X(headP.x + 0.20 + 0.16 * out, headP.y + 0.215 + 0.03 * out, headP.z + 0.215 + 0.03 * out).addScaledVector(f, -0.175);
        if (t < 0.40) tip.lerp(atChest(0.32, 0.0, 0.42), 1 - ela_ss(0.22, 0.40, t)); arm('R', tip, f, X(0.35, -0.75, -0.35), { curl: 0.02, th: 0.35, om: 10, z: 0.85, pole: X(-0.05, -0.55, 0.9), fk: 0 }); if (u > 0) touch(a);
        return u > hold + 0.22;
      },
      nod(a) { const t = a.t, k = (c, w) => Math.exp(-Math.pow((t - c) / w, 2)); G.look = 'act'; G.nk += -0.06 * k(0.08, 0.09) + 0.30 * k(0.34, 0.13) + 0.17 * k(0.80, 0.14); G.ln += 0.03 * k(0.42, 0.2); if (t > 0.34) touch(a); return t > 1.05; },
      shrug(a) {
        const t = a.t, k = ela_ss(0.05, 0.4, t) * (1 - ela_ss(1.0 + (a.o.hold || 0), 1.35 + (a.o.hold || 0), t)); G.look = 'act'; G.nt += 0.17 * k; G.nk += 0.05 * k; G.shL += 0.34 * k; G.shR += 0.34 * k; G.ln -= 0.04 * k;
        if (k > 0.05) for (const s of ['L', 'R']) { const g = s === 'L' ? -1 : 1; arm(s, atChest(0.25, -0.17 + 0.05 * k, g * 0.41), X(0.65, 0.05, g * 0.75), X(0.15, 1, 0), { curl: 0.18, th: -0.6, om: 9, z: 0.72, pole: X(-0.7, -0.8, g * 0.15) }); }
        if (t > 0.45) touch(a); return t > 1.35 + (a.o.hold || 0);
      },
      lean(a) {                                                    // hands on knees, getting his breath back
        const t = a.t, hold = a.o.hold || 2.8, b = Math.sin(t * 4.2), k = ela_ss(0, 0.3, t);
        G.hy -= 0.085; G.hf -= 0.10; G.ln += 0.62 + 0.045 * b; G.hp += 0.16; G.nk += 0.02 - 0.05 * b; G.shL += 0.10 + 0.05 * b; G.shR += 0.10 + 0.05 * b; G.hipOm = 5; G.look = t > hold ? null : 'down';
        for (const s of ['L', 'R']) { const g = s === 'L' ? -1 : 1, kn = knee[s], hj = hipJ[s]; v1.lerpVectors(kn, hj, 0.20); if (t > 0.15) arm(s, X(v1.x + 0.075 * k, v1.y + 0.045, v1.z + g * 0.01), X(0.35, -0.85, -g * 0.30), X(-0.72, -0.6, 0), { surf: true, curl: 0.45, th: -0.45, om: 8, pole: X(-0.35, 0.1, g * 0.9) }); }
        if (t > 0.8) touch(a); return t > hold + 0.4;
      },
      hug(a) {
        const t = a.t, i = robotOf(a.o); if (!post || post.name !== 'kneel') { if (a.own) return true; a.own = true; post = { name: 'kneel', t: 0, o: Object.assign({}, a.o, { onDone: null, onContact: null }) }; }
        if (post.t < 0.9 && !a.hit) return false;
        if (a.t0 == null) a.t0 = t; const u0 = t - a.t0;
        if (!targetOf(a, 'chest', tw_)) world(tw_, 0.75, 0.75, 0); if (i >= 0 && !a.o.target) { tw_.x = robots[i].position.x; tw_.z = robots[i].position.z; }
        facing(v3); const c = toBody(X(0, 0, 0), tw_), side = X(-v3.z, 0, v3.x), open = 0.14 * (1 - ela_ss(0.35, 0.85, u0)), hold = a.o.hold == null ? 2.2 : a.o.hold, u = a.hit ? t - a.c : 0;
        const pt = Math.max(0, 1 - Math.pow((u - hold * 0.45) / 0.15, 2)) + Math.max(0, 1 - Math.pow((u - hold * 0.45 - 0.42) / 0.15, 2));
        for (const s of ['L', 'R']) { const g = s === 'L' ? -1 : 1, w = 0.335 + open + (g > 0 && a.hit ? 0.045 * pt : 0); const p = c.clone().addScaledVector(side, g * w).addScaledVector(v3, -0.05 - open * 0.5); p.y = c.y + (g > 0 ? 0.14 : 0.0);
          arm(s, p, v3.clone().addScaledVector(side, -g * 0.42).setY(g > 0 ? 0.12 : -0.08), side.clone().multiplyScalar(-g).addScaledVector(v3, -0.25), { surf: true, curl: 0.42, th: -0.1, om: 8, assist: 1, pole: X(-0.15, -0.35, g * 0.95) }); }
        G.nt += 0.20 * ela_ss(0.6, 1.2, u0); G.nk += 0.10; G.look = 'soft'; G.shL += 0.08; G.shR += 0.08;
        if (!a.hit && u0 > 0.8 && ((A.R.err < 0.05 && A.L.err < 0.06) || u0 > 1.4)) touch(a);
        return a.hit && u > hold;
      },
    };
    // ── his own small habits (never reported as active; anything else wins) ──
    const HABIT = {
      pad(a) {                                                     // a look at the wrist pad, two taps
        const t = a.t, k = Math.floor((t - 1.0) / 0.42), tap = t > 1.0 && k < (a.n || 3) ? Math.max(0, Math.sin((t - 1.0) / 0.42 * Math.PI * 2)) : 0;
        arm('L', atChest(0.27, -0.14, 0.055), X(0.12, 0.10, 1), X(-0.30, -0.9, 0.05), { curl: 0.5, th: 0.2, om: 7, pole: X(-0.1, -0.7, -0.7), fk: 0.6 });
        if (t > 0.45) arm('R', X(fore.x + 0.035, fore.y + 0.155 - 0.03 * tap, fore.z + 0.075), X(0.20, -0.62, -0.75), X(-0.35, -0.55, -0.4), { curl: 0.75, th: 0.4, om: 11, pole: X(-0.4, -0.6, 0.7), off: 0.12 });
        L_.copy(world(v1, fore.x, fore.y, fore.z)); G.look = 'habit'; G.ln += 0.04; return t > (a.dur || 3.6);
      },
      roll(a) { const t = a.t, c = (p) => Math.max(0, Math.sin(clamp((t - p) / 1.0, 0, 1) * Math.PI)); G.shR += 0.26 * c(0.1); G.shL += 0.26 * c(0.75); G.sd += 0.05 * (c(0.1) - c(0.75)); G.nt += 0.13 * (c(0.75) - c(0.1)); G.ln -= 0.07 * c(1.3); G.nk -= 0.05 * c(1.3); G.tw += 0.05 * (c(0.75) - c(0.1)); return t > 2.4; },
      visor(a) {                                                   // the back of the glove across the glass
        const t = a.t, u = ela_ss(0.75, 1.35, t), w = ela_ss(1.5, 2.0, t), x = 0.12 - 0.22 * u + 0.18 * w;
        arm('R', X(headP.x + 0.345 - 0.35 * x * x, headP.y + 0.09 + 0.05 * u - 0.05 * w, headP.z + x + 0.03), X(-0.10, 0.45, -0.9), X(-1, 0, 0.10), { surf: true, curl: 0.2, th: 0.1, om: 11, pole: X(0.1, -0.75, 0.65) }); G.nk += 0.07; G.nt -= 0.04; return t > 2.2;
      },
      look(a) { const t = a.t, y = t < 1.7 ? 0.62 : -0.5; L_.copy(world(v1, 4 * Math.cos(y), 1.45, 4 * Math.sin(y) * a.g)); G.look = 'habit'; return t > 3.3; },
    };

    // ── play / stop ──
    function done(a, cut) { if (!a || a.fin) return; a.fin = true; if (a.o.onDone) try { a.o.onDone(cut ? true : undefined); } catch (e) { console.warn('[elias] onDone', e); } }
    function stop(cut, fast) { const a = act, p = post; act = null; post = null; if (fast) { quick = 0.35; auto = null; } done(a, cut); done(p, cut); }
    function play(name, o) {
      o = o || {}; const isPost = !!POSE[name];
      if (!isPost && !ACT[name]) return false;
      if (act || !rig() || taken() || busy()) return false;
      if (isPost && post) return false;
      { const i = robotOf(o); if (i >= 0 && (robotStates[i].scripted || robotStates[i].pinned)) return false; }
      if (post && post.name === 'sit' && (name === 'hug' || name === 'lean')) return false;
      if (post && post.name === 'kneel' && name === 'lean') return false;
      const a = { name, t: 0, o, hit: false, c: 0 };
      auto = null; still = 0; quick = 0;
      if (isPost) post = a; else act = a;
      return true;
    }

    // ── where he is looking ──
    function chooseLook(dt) {
      gl.t -= dt; const near = 6.5;
      for (let i = 0; i < robots.length; i++) {                    // someone speaks, or moves a hand
        const r = robots[i]; if (!r.visible || r.position.distanceTo(player.pos) > near) continue;
        const f = r.userData.face, sayin = f && f.flash > 0.5, g = robotStates[i].emote || robotActs.active(i);
        gl.seen[i] -= dt;
        if ((sayin || g) && gl.seen[i] <= 0) { gl.seen[i] = sayin ? 5 : 9; if (gl.t < 0.6 || sayin) { gl.t = sayin ? 2.6 : 1.8; gl.w = 0.95; gl.fn = (o) => robotActs.anchor(i, 'eyes', o); } }
      }
      gl.earthAt -= dt * (still > 4 ? 1 : 0.15);
      if (gl.earthAt < 0 && gl.t <= 0 && still > 4 && level.id === 'crater') { gl.earthAt = 55 + 50 * dice(); earth.getWorldPosition(v1); toBody(v2, v1); if (v2.x > 0.25 * Math.hypot(v2.x, v2.z)) { gl.t = 4.2; gl.w = 0.9; gl.fn = (o) => earth.getWorldPosition(o); } }
      gl.next -= dt;
      if (gl.t <= 0 && gl.next < 0 && still > 1.5) {               // or just checks where they are
        gl.next = 5 + 7 * dice(); let b = -1, bd = near; robots.forEach((r, i) => { const d = r.position.distanceTo(player.pos); if (r.visible && d < bd && dice() < 0.75) { b = i; bd = d; } });
        if (b >= 0) { gl.t = 1.5 + dice(); gl.w = 0.8; gl.fn = (o) => robotActs.anchor(b, 'eyes', o); }
      }
      if (gl.t > 0 && gl.fn) { const g = gl.fn(L_); if (g && g !== L_) L_.copy(g); return gl.w; }
      const fc = interact.focus;
      if (fc && !fc.info && Math.hypot(fc.x - player.pos.x, fc.z - player.pos.z) < 2.6) { L_.set(fc.x, fc.y != null ? fc.y : player.pos.y + 0.8, fc.z); return 0.55; }
      return 0;
    }

    function reset() { for (const k in S) { S[k].x = 0; S[k].v = 0; } for (const k of ['L', 'R']) { A[k].w = 0; A[k].on = false; Lg[k].k = 0; } solved = false; auto = null; still = 0; }

    // ── the frame ──
    function tick(dt) {
      if (!rig() || !(dt > 0)) return;
      dt = Math.min(dt, 0.1);
      if (taken()) { if (act || post) stop(true); if (solved || S.lk.x) reset(); return; }
      T += dt; quick = Math.max(0, quick - dt); if (busy()) { if (act || post) stop(true, true); else if (auto || still) { auto = null; quick = 0.35; } still = 0; } else still += dt;
      for (const a of [act, post]) { const i = a ? robotOf(a.o) : -1; if (i >= 0 && (robotStates[i].scripted || robotStates[i].pinned || !robots[i].visible)) { stop(true, true); break; } }      // the story wants that robot
      const speed = Math.hypot(player.vel.x, player.vel.z), ar = air();

      // mood, from what has been happening to him
      if (speed > 3.4) runT = Math.min(30, runT + dt); else runT = Math.max(0, runT - dt * 1.6);
      if (runT > 13) tiredT = 14; tiredT = Math.max(0, tiredT - (speed > 3 ? 0 : dt)); warmT = Math.max(0, warmT - dt); leanCd = Math.max(0, leanCd - dt);
      const md = mood || (ar < 0.20 && !refill.connected ? 'low_air' : tiredT > 0 ? 'tired' : warmT > 0 ? 'warm' : 'normal');
      breath += dt * (md === 'tired' ? 3.4 : md === 'low_air' ? 2.7 : 1.5);

      // goals
      for (const k in S) G[k] = 0; G.arm.L = G.arm.R = G.leg.L = G.leg.R = null; G.look = null; G.hipOm = 5.5;
      const h = player.heading; P.copy(astronautRoot.position); FN.set(Math.sin(h), 0, Math.cos(h)); F.copy(FN); R.set(-F.z, 0, F.x);
      if (!solved) { astronautRoot.updateMatrixWorld(true); measure(); solved = true; }
      const br = Math.sin(breath), free = !busy();
      if (md === 'tired') { G.ln += 0.10 + 0.030 * br; G.nk += 0.05 - 0.02 * br; G.shL += 0.035 * br - 0.05; G.shR += 0.035 * br - 0.05; }
      else if (md === 'low_air') { G.ln += 0.13 + 0.022 * br; G.nk += 0.06; G.shL += 0.03 * br; G.shR += 0.03 * br;
        if (speed < 1.2 && free) arm('L', atChest(0.235, -0.145, -0.075), X(0.10, 0.45, 0.85), X(-1, 0, 0), { surf: true, curl: 0.75, th: 0.5, om: 6, pole: X(-0.2, -0.75, -0.65) }); }
      else if (md === 'cold') { const sh = Math.sin(T * 41) * 0.006 * (0.6 + 0.4 * Math.sin(T * 1.7)); G.ln += 0.12 + sh; G.shL += 0.20 + sh * 2; G.shR += 0.20 - sh * 2; G.nk += 0.08; G.sd += sh;
        if (speed < 0.6 && free) for (const s of ['L', 'R']) { const g = s === 'L' ? -1 : 1; arm(s, atChest(0.25 + (g > 0 ? 0.05 : 0), -0.13 + g * 0.045 + sh, -g * 0.045), X(0, 0.25, -g), X(-1, 0, 0), { surf: true, curl: 0.5, th: 0.3, om: 7, pole: X(-0.1, -0.8, g * 0.6) }); } }
      else if (md === 'warm') { G.ln -= 0.045; G.nk -= 0.02; G.nt += 0.03 * Math.sin(T * 0.7); }
      // standing: his weight goes from one leg to the other
      if (still > 3 && !post && !scenery()) { shiftAt -= dt; if (shiftAt < 0) { shiftAt = 5 + 5 * dice(); shiftS = shiftS > 0 ? -1 : 1; } G.hs += 0.030 * shiftS; G.hy -= 0.006; G.sd -= 0.028 * shiftS; }
      if (!act && !post && !auto && free) {
        if (runT > 11 && still > 0.35 && leanCd <= 0 && !scenery()) { auto = { fn: ACT.lean, t: 0, o: { hold: 3.0 }, c: 0 }; leanCd = 80; runT = 0; idleAt = still + 9; }
        else if (typeof wristPad !== 'undefined' && wristPad.open && still > 0.2) auto = { fn: HABIT.pad, t: 0, o: {}, n: 40, dur: 1e9, pad: true };
        else if (still > idleAt && md !== 'low_air' && !scenery() && !refill.connected && gl.t <= 0) { const k = idleK++ % 5; auto = { fn: [HABIT.roll, HABIT.pad, HABIT.look, HABIT.visor, HABIT.look][k], t: 0, o: {}, g: dice() < 0.5 ? 1 : -1 }; idleAt = still + 8 + 7 * dice(); }
      }
      if (still < 0.1) idleAt = 6.5;
      if (auto && (act || post || (auto.pad && !wristPad.open))) auto = null;
      if (post) { post.t += dt; POSE[post.name](post); if (post.t > 1.6) touch(post); if (post.o.hold && post.t > post.o.hold + 1.2 && !act) { const p = post; post = null; done(p); } }
      if (act) { act.t += dt; const a = act; if (ACT[a.name](a)) { if (act === a) act = null; if (a.own && post) post = null; if (/pat|hug|holdhand|fistbump/.test(a.name) && a.hit) warmT = 11; done(a); } }
      else if (auto) { auto.t += dt; if (auto.fn(auto)) auto = null; }
      // turn on the spot to face what the act is for
      const fa = act || (post && post.name !== 'sit' ? post : null); if (fa && targetOf(fa, 'eyes', v4)) { let dh = Math.atan2(v4.x - P.x, v4.z - P.z) - player.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); const lim = fa.name === 'wave' || fa.name === 'nod' ? 0.9 : 0.05; if (Math.abs(dh) > lim) { player.heading += clamp((Math.abs(dh) - lim) * Math.sign(dh) * 5, -2.2, 2.2) * dt; } }

      // look
      let lw = 0; const press = reach.active && !interact.carry;
      if (press) { L_.copy(reach.target); lw = 0.8; }
      else if (G.look === 'habit') lw = 1;
      else if (G.look === 'soft') { world(L_, 3, headP.y + 0.10, -0.9); lw = 0.9; }
      else if (G.look === 'down') { world(L_, 1.2, 0.0, 0.1); lw = 0.6; }
      else if (look) { const g = typeof look === 'function' ? look() : look; if (g && g.isVector3) { L_.copy(g); lw = lookW; } }
      else if (G.look === 'act' && act && targetOf(act, 'eyes', L_)) { const i = robotOf(act.o); if (i >= 0) { const g = robotActs.anchor(i, 'eyes', L_); if (g && g !== L_) L_.copy(g); } lw = 1; }
      else if (post && post.name === 'kneel' && targetOf(post, 'eyes', L_)) lw = 1;
      if (!lw) lw = chooseLook(dt); else gl.t = Math.min(gl.t, 0.3);

      solve(dt, lw, speed);
    }

    const hv = V(), tq = Q();
    // turn a hand towards an orientation (body frame), easing in and never faster than a wrist can go
    function turnHand(g, k, f, n, rate, dt) { if (Math.abs(f.dot(n)) > 0.97) n.y += 0.4; ori(tq, FB[k], NB, f, n); const a = g.q.angleTo(tq); if (a > 1e-4) g.q.rotateTowards(tq, Math.min(a * (1 - Math.exp(-dt * rate * ela_ss(-0.05, 0.4, g.age))), 7 * dt)); g.f.copy(FB[k]).applyQuaternion(g.q); g.n.copy(NB).applyQuaternion(g.q); }
    function headDir(o) { B.Head.getWorldQuaternion(qa); qb.copy(bind.Head.q).invert(); return o.copy(BX).applyQuaternion(qb).applyQuaternion(qa); }
    function measure() {
      toBody(knee.L, wp(B.LeftLeg, v1)); toBody(knee.R, wp(B.RightLeg, v1)); toBody(hipJ.L, wp(B.LeftUpLeg, v1)); toBody(hipJ.R, wp(B.RightUpLeg, v1)); toBody(chest, wp(B.Spine2, v1)); toBody(headP, wp(B.Head, v1));
      wp(B.LeftForeArm, v1); wp(B.LeftHand, v2); toBody(fore, v1.lerp(v2, 0.55));
    }
    const armBones = { L: ['LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand'], R: ['RightShoulder', 'RightArm', 'RightForeArm', 'RightHand'] }, legBones = { L: ['LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase'], R: ['RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'] };
    const FB = { L: new THREE.Vector3(0, 0, -1), R: new THREE.Vector3(0, 0, 1) }, NB = new THREE.Vector3(0, -1, 0), POLE_A = new THREE.Vector3(-1, 0, 0), RIGHT0 = new THREE.Vector3(0, 0, 1);

    function solve(dt, lw, speed) {
      const fast = quick > 0, Z = 0.85, o = (n, g, om, z) => go(S[n], g, fast ? 15 : om, fast ? 1 : (z || Z), dt);
      // assist: a target just out of reach pulls the chest, then the hips, towards it
      let ov = 0, low = 0; for (const k of ['L', 'R']) if (G.arm[k] && G.arm[k].assist && A[k].on) { ov = Math.max(ov, A[k].over); if (!post) low = Math.max(low, 0.80 - G.arm[k].p.y); }
      const wall = act && robotOf(act.o) >= 0 && headP.y < 1.40 ? headP.x - (Math.hypot(robots[act.o.robot].position.x - P.x, robots[act.o.robot].position.z - P.z) - 0.40) : -1;      // never lean the helmet into the robot
      S.as.x = clamp(S.as.x + (wall > 0 ? -2.5 * clamp(wall * 8, 0, 1) : ov > 0.004 && wall > -0.03 ? 0 : ov > 0.004 ? clamp(ov * 14, 0, 1.2) : ov < -0.03 || !ov ? -0.7 : 0) * dt, 0, 0.62); if (!(G.arm.R && G.arm.R.assist) && !(G.arm.L && G.arm.L.assist)) S.as.x = Math.max(0, S.as.x - 1.1 * dt);
      let ff = 0; for (const k of ['L', 'R']) if (G.arm[k] && G.arm[k].assist && !(act && act.name === 'hug')) ff = Math.max(ff, clamp((G.arm[k].p.x - 0.56 - (post ? 0.10 : 0)) * 0.75, 0, 0.30));      // the part of the lean he can judge beforehand
      const as = S.as.x + ff * (wall > 0 ? 0.6 : 1); G.ln += as; G.hy -= clamp(low, 0, 0.35) * 0.30; G.hf -= post ? 0 : 0.05 * as; G.nk -= 0;
      o('hy', G.hy, G.hipOm); o('hf', G.hf, G.hipOm); o('hs', G.hs, 3.6); o('hp', G.hp, G.hipOm); o('ln', G.ln, 6.5, 0.8); o('sd', G.sd, 5); o('tw', G.tw, 7); o('nk', G.nk, 11, 0.8); o('nt', G.nt, 6.5); o('shL', G.shL, 8); o('shR', G.shR, 8);

      // anything to do at all?
      let on = lw > 0.01 || S.lk.x > 0.004; for (const n of ['hy', 'hf', 'hs', 'hp', 'ln', 'sd', 'tw', 'nk', 'nt', 'shL', 'shR']) if (Math.abs(S[n].x) > 0.0006 || Math.abs(S[n].v) > 0.004) on = true;
      for (const k of ['L', 'R']) if (G.arm[k] || A[k].w > 0 || G.leg[k] || Lg[k].k > 0) on = true;
      if (!on) return;
      keep(); astronautRoot.updateMatrixWorld(true);

      // ── hips and legs ──
      const legsOn = Math.abs(S.hy.x) + Math.abs(S.hf.x) + Math.abs(S.hs.x) + Math.abs(S.hp.x) > 0.0006 || G.leg.L || G.leg.R || Lg.L.k > 0 || Lg.R.k > 0;
      const walkK = 1 - ela_ss(0.3, 1.2, speed);                    // never against a stride
      for (const k of ['L', 'R']) { const n = legBones[k], g = Lg[k]; toBody(g.clip, wp(B[n[2]], v1)); B[n[2]].getWorldQuaternion(g.cq); wp(B[n[1]], v2); wp(B[n[0]], v3); g.kn = (g.kn || V()).copy(v2).sub(v3).addScaledVector(v4.subVectors(v1, v3), -v4.dot(v2.clone().sub(v3)) / Math.max(1e-6, v4.lengthSq())); if (g.kn.lengthSq() < 1e-5) g.kn.copy(F); g.kn.normalize(); }
      if (legsOn) {
        const hk = post || Lg.L.k > 0.02 ? 1 : walkK;
        wp(B.Hips, v1).addScaledVector(F, S.hf.x * hk).addScaledVector(UP, S.hy.x * hk).addScaledVector(R, S.hs.x * hk);
        B.Hips.parent.worldToLocal(v1); B.Hips.position.copy(v1); B.Hips.updateMatrixWorld(true);
        bend(B.Hips, RN.copy(R).negate(), S.hp.x * hk);
        for (const k of ['L', 'R']) {
          const n = legBones[k], g = Lg[k], q = G.leg[k];
          if (q && g.k === 0) { g.p.copy(g.clip); g.v.set(0, 0, 0); g.pit.x = g.pit.v = 0; g.pole.copy(dirB(v1, g.kn)); }
          if (q) { world(v1, q.p.x, 0, q.p.z); v2.copy(q.p); v2.y += post && post.name === 'sit' ? groundAt(v1.x, v1.z) : groundAt(v1.x, v1.z); goV(g, v2, k === 'L' ? 6.5 : 5.2, 0.95, dt); go(g.pit, q.pit, 5.5, 0.9, dt); g.pole.lerp(q.pole, 1 - Math.exp(-dt * 6)); g.k = Math.min(1, g.k + dt * 8); }
          else if (g.k > 0) { goV(g, g.clip, fast ? 16 : 5.2, 0.98, dt); go(g.pit, 0, fast ? 16 : 6, 0.95, dt); g.pole.lerp(dirB(v1, g.kn), 1 - Math.exp(-dt * 6)); const nearly = g.p.distanceTo(g.clip) < 0.03 && Math.abs(S.hy.x) < 0.03; if (fast || nearly || speed > 0.4) g.k = Math.max(0, g.k - dt * (fast ? 7 : 4)); }
          const lift = Math.min(0.06, Math.hypot(g.v.x, g.v.z) * 0.10), kk = g.k;
          world(v1, g.clip.x, g.clip.y, g.clip.z); if (kk > 0) { world(v2, g.p.x, Math.max(g.p.y, 0) + lift, g.p.z); v1.lerp(v2, kk); }
          v2.copy(g.kn); if (kk > 0) v2.lerp(dirW(v3, g.pole), kk);
          ik(B[n[0]], B[n[1]], B[n[2]], n[0], n[1], n[2], v1, v2, BX, kk, 1);
          // the sole: as in the clip, or flat (or toes down / up) once the leg is placed
          q1.copy(g.cq); if (kk > 0) { ori(q2, BX, RIGHT0, v3.copy(F).addScaledVector(R, k === 'L' ? -0.16 : 0.16).normalize(), v4.crossVectors(v3, UP)); qe.setFromAxisAngle(v4.normalize(), -g.pit.x); qe.multiply(q2); qf.copy(qe).multiply(bind[n[2]].q); q1.slerp(qf, kk); setW(B[n[2]], q1, 1);
            if (g.pit.x > 0.05) { qf.copy(q2).multiply(bind[n[3]].q); setW(B[n[3]], qf, kk * Math.min(1, g.pit.x)); } }
          else setW(B[n[2]], q1, 1);
        }
      }

      // ── spine: hinge, side bend, twist, shared up the back ──
      RN.copy(R).negate(); const share = [['Spine', 0.42], ['Spine1', 0.34], ['Spine2', 0.24]];
      const shoulderHold = reach.blend > 0.02 ? 0 : 1;
      for (const [n, k] of share) { bend(B[n], RN, S.ln.x * k); bend(B[n], F, S.sd.x * k); bend(B[n], UP, -S.tw.x * k); }
      // head first, then neck, then chest: three springs on one target
      let yaw = 0, pit = 0; headDir(hv); const y0 = Math.atan2(hv.dot(R), hv.dot(F)), p0 = Math.asin(clamp(hv.y, -1, 1));
      if (lw > 0.01) { wp(B.Head, v1); v1.y += 0.15; v2.subVectors(L_, v1); yaw = Math.atan2(v2.dot(R), v2.dot(F)); pit = Math.atan2(v2.y, Math.hypot(v2.x, v2.z));
        const beh = ela_ss(1.9, 2.6, Math.abs(yaw)); lw *= 1 - beh; yaw = clamp(yaw, -1.22, 1.22); pit = clamp(pit, -0.85, 0.62); S.lc.x = yaw; S.lc.v = pit; } else { yaw = S.lc.x; pit = S.lc.v; }
      const fr = S.lk.x < 0.01; go(S.lk, lw, 5, 1, dt);
      if (fr) { S.ly.x = y0; S.lp.x = p0; S.cy.x = S.cp.x = S.ly.v = S.lp.v = S.cy.v = S.cp.v = 0; }
      go(S.ly, yaw, 8.5, 0.9, dt); go(S.lp, pit, 8.5, 0.9, dt);
      const lk = clamp(S.lk.x, 0, 1), dy = (S.ly.x - y0) * lk, dp = (S.lp.x - p0) * lk, cs = shoulderHold * (speed > 1 ? 0.5 : 1);
      go(S.cy, clamp(dy * 0.30, -0.32, 0.32) * cs, 3.8, 0.9, dt); go(S.cp, clamp(dp * 0.14, -0.10, 0.10) * cs, 3.8, 0.9, dt);
      const cy = S.cy.x, cp = S.cp.x; bend(B.Spine1, UP, -cy * 0.5); bend(B.Spine2, UP, -cy * 0.5); bend(B.Spine2, R, cp);
      // shoulders ride up with a lifted arm
      for (const k of ['L', 'R']) { const g = A[k], q = G.arm[k], sg = k === 'R' ? 1 : -1, lift = g.w * clamp((g.p.y - chest.y) * 0.55, 0, 0.26), fw = g.w * clamp((g.p.x - 0.42) * 0.5, 0, 0.16); bend(B[armBones[k][0]], F, -sg * (S['sh' + k].x + lift)); bend(B[armBones[k][0]], UP, sg * fw); void q; }

      // ── arms ──
      for (const k of ['L', 'R']) {
        const n = armBones[k], g = A[k], hand = B[n[3]], sg = k === 'R' ? 1 : -1; let q = G.arm[k]; if (reach.blend > 0.02 && !fast) q = null;
        if (!q && g.w <= 0) { g.on = false; continue; }
        // where the clip has this hand
        hand.getWorldQuaternion(q1); qe.copy(bind[n[3]].q).invert(); q1.multiply(qe);                      // bind → world turn of the hand
        const cf = v1.copy(FB[k]).applyQuaternion(q1), cn = v2.copy(NB).applyQuaternion(q1); wp(hand, v3).addScaledVector(cf, PALM);
        const cp_ = toBody(goal, v3), cfb = dirB(v3, cf), cnb = dirB(v4, cn);
        if (g.w <= 0) { g.p.copy(cp_); g.v.set(0, 0, 0); g.f.copy(cfb); g.n.copy(cnb); g.pole.set(-0.8, -0.2, sg * 0.5); g.curl = 0.4; g.th = 0.1; g.off = PALM; ori(g.q, FB[k], NB, cfb, cnb); g.roll = 0; g.age = 0; }
        if (!!q !== g.on) g.age = 0; g.age += dt;
        if (q) { goV(g, q.p, fast ? 16 : q.om, q.z, dt); const r = 1 - Math.exp(-dt * 8.5); turnHand(g, k, q.f, q.n, 9.5, dt); if (q.pole) g.pole.lerp(q.pole, 1 - Math.exp(-dt * 6.5)); g.curl += (q.curl - g.curl) * (1 - Math.exp(-dt * 11)); g.th += (q.th - g.th) * (1 - Math.exp(-dt * 11)); g.off += (q.off - g.off) * r; g.fk = q.fk == null ? 0.22 : q.fk; g.w = Math.min(1, g.w + dt * 5.5); g.on = true; }
        else { goV(g, cp_, fast ? 14 : 6.5, 0.95, dt); const r = 1 - Math.exp(-dt * 6); turnHand(g, k, cfb, cnb, 7, dt); void r; g.w = Math.max(0, g.w - dt * (fast || reach.active ? 8 : g.p.distanceTo(cp_) < 0.12 ? 4 : 1.2)); g.on = false; g.fk = 0; }
        const w = g.w * g.w * (3 - 2 * g.w); if (w <= 0.001) continue;
        world(v1, g.p.x, g.p.y, g.p.z); dirW(v2, g.f); v1.addScaledVector(v2, -g.off);
        wp(B[n[1]], v3); g.over = v3.distanceTo(v1) - 0.500;
        ik(B[n[1]], B[n[2]], hand, n[1], n[2], n[3], v1, dirW(v4, g.pole), POLE_A, 1, w, true);
        // hand: fingers and palm where asked, half the roll taken by the forearm
        const fd = v3.copy(d2).lerp(v2, 1 - g.fk).normalize(), nd = dirW(v4, g.n); if (Math.abs(fd.dot(nd)) > 0.97) nd.addScaledVector(UP, 0.4);
        ori(q2, FB[k], NB, fd, nd); qf.copy(q2);
        B[n[2]].getWorldQuaternion(q1); qe.copy(bind[n[2]].q).invert(); q1.multiply(qe).invert(); q1.premultiply(q2);                     // forearm → hand
        let tw = 2 * Math.atan2(q1.x * d2.x + q1.y * d2.y + q1.z * d2.z, q1.w); tw -= 2 * Math.PI * Math.round((tw - g.roll) / (2 * Math.PI)); tw = clamp(tw, -2.6, 2.6); g.roll += clamp(tw - g.roll, -8 * dt, 8 * dt);      // stay on the same side as last frame: no flip
        bend(B[n[2]], d2, g.roll * 0.5 * w); setW(hand, qf.multiply(bind[n[3]].q), w);
        if (g.age <= dt * 1.5 && q && g.w < dt * 6) g.hq = null;                     // a fresh start
        if (g.hq && !fast) { const da = g.hq.angleTo(hand.quaternion), m = 12 * dt; if (da > m) { hand.quaternion.copy(g.hq.clone().rotateTowards(hand.quaternion, m)); } }      // no wrist turns faster than this, even when the blend picks the other way round
        (g.hq || (g.hq = hand.quaternion.clone())).copy(hand.quaternion);
        fingers(k, g.curl, g.th, w);
        if (q) { wp(hand, v3); hand.getWorldQuaternion(q1); qe.copy(bind[n[3]].q).invert(); q1.multiply(qe); v3.addScaledVector(v2.copy(FB[k]).applyQuaternion(q1), g.off); g.err = v3.distanceTo(world(v2, q.p.x, q.p.y, q.p.z)); }
      }

      // ── head: whatever is left of the look, then nod and tilt ──
      if (lk > 0.003) { headDir(hv); const y1 = Math.atan2(hv.dot(R), hv.dot(F)), p1 = Math.asin(clamp(hv.y, -1, 1)); const ry = clamp((S.ly.x - y1) * lk, -1.15, 1.15), rp = clamp((S.lp.x - p1) * lk, -0.75, 0.7);
        bend(B.Neck, UP, -ry * 0.35); bend(B.Head, UP, -ry * 0.65); headDir(hv); v1.set(hv.x, 0, hv.z).normalize(); v2.crossVectors(v1, UP); bend(B.Neck, v2, rp * 0.35); bend(B.Head, v2, rp * 0.65); }
      else { bend(B.Neck, RN, -S.ln.x * 0.35); bend(B.Head, RN, -S.ln.x * 0.35); }                                                        // eyes stay up when he bends
      headDir(hv); v1.set(hv.x, 0, hv.z).normalize(); v2.crossVectors(UP, v1); bend(B.Neck, v2, S.nk.x * 0.4); bend(B.Head, v2, S.nk.x * 0.6); bend(B.Head, v1, S.nt.x);
      measure();
    }

    const fb = {};
    function fingers(k, curl, th, w) {
      const side = k === 'R' ? 'RightHand' : 'LeftHand';
      const set = (name, par, axis, ang, ax2, a2) => { const b = B[side + name]; if (!b) return; const key = side + name; let d = fb[key]; if (!d) { const inv = bind[key].q.clone().invert(); d = fb[key] = { l: bind[side + par].q.clone().invert().multiply(bind[key].q), a: axis.clone().applyQuaternion(inv).normalize(), b: ax2 && ax2.clone().applyQuaternion(inv).normalize() }; }
        qe.copy(d.l); if (d.b && a2) qe.multiply(qf.setFromAxisAngle(d.b, a2)); qe.multiply(qf.setFromAxisAngle(d.a, ang)); b.quaternion.slerp(qe, w); b.updateMatrixWorld(true); };
      const f = FB[k], ax = c_.crossVectors(f, NB).clone(), out = c_.crossVectors(f, BX).clone(), cl = c_.crossVectors(BX, NB).clone();
      set('Index1', '', ax, curl); set('Index2', 'Index1', ax, curl * 0.95);
      set('Thumb1', '', cl, Math.max(0, th) * 0.9, out, Math.max(0, -th) * 0.85); set('Thumb2', 'Thumb1', out, th > 0 ? -th * 0.55 : 0);
    }

    // ── the chest lamp's glare: full strength at a distance, tamer close up, so it does not bleach his whole front ──
    try { const Fl = wreckLevel.flare, vs = V(); Fl.onBeforeRender = function (r, s, cam) { const d = vs.setFromMatrixPosition(this.matrixWorld).distanceTo(cam.position), k = ela_ss(2, 9, d); this.material.color.setScalar(0.34 + 0.46 * k); const z = 0.50 + 0.28 * k; this.matrixWorld.scale(vs.set(z, z, z)); }; } catch (e) { }

    return {
      get active() { return act ? act.name : post ? post.name : null; },
      get posture() { return post ? post.name : null; },
      get habit() { return auto ? Object.keys(HABIT).find(k => HABIT[k] === auto.fn) || 'lean' : null; },
      get moodNow() { return mood || (air() < 0.20 && !refill.connected ? 'low_air' : tiredT > 0 ? 'tired' : warmT > 0 ? 'warm' : 'normal'); },
      play, stop() { stop(true); },
      lookAt(t, w) { look = t || null; lookW = w == null ? 1 : clamp(w, 0, 1); },
      mood(n) { mood = !n || n === 'normal' ? null : n; },
      anchor(k, out) {
        out = out || V(); if (!rig()) return out.set(player.pos.x, player.pos.y + (k === 'head' ? 1.6 : 1.0), player.pos.z);
        const hd = (s) => { const n = s === 'L' ? 'LeftHand' : 'RightHand'; B[n].getWorldQuaternion(q1); qe.copy(bind[n].q).invert(); q1.multiply(qe); return wp(B[n], out).addScaledVector(c_.copy(FB[s]).applyQuaternion(q1), PALM).addScaledVector(c_.copy(NB).applyQuaternion(q1), PALM_T); };
        const hh = player.heading;
        if (k === 'handL') return hd('L'); if (k === 'handR') return hd('R');
        if (k === 'head') { wp(B.Head, out); out.y += 0.16; return out; }
        if (k === 'knee') { wp(B.LeftLeg, out); out.y += 0.07; return out; }
        wp(B.Spine2, out); out.x += Math.sin(hh) * 0.24; out.z += Math.cos(hh) * 0.24; return out;
      },
      tick,
    };
  })();
