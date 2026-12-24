  function updateRobot(robot, r, dt) {
    updateRobotCore(robot, r, dt);
    robotEmoteTick(robot, r, dt);
    robotFaceTick(robot, r, dt);
  }
  function updateRobotCore(robot, r, dt) {
    // v0.15.0: a robot can be pinned in place (wedged in the rescue stack).
    if (r.pinned) {
      r.pos.copy(r.pinned.pos); r._walk = false;
      robot.position.copy(r.pos);
      robot.rotation.set(0, r.pinned.yaw, r.pinned.tilt + Math.sin(performance.now() * 0.004) * 0.05);   // a feeble rocking
      return;
    }
    r.stateTimer -= dt;

    // ── Scripted override (v0.4.5) ──
    // Scene direction pins a robot: walk to (x,z), then face
    // (faceX,faceZ) and optionally loop the manipulation gesture
    // (reads as working/tugging/drilling). Clear r.scripted to
    // release the robot back to its own AI.
    if (r.scripted) {
      const s = r.scripted;
      const sd = Math.hypot(s.x - r.pos.x, s.z - r.pos.z);
      if (sd > 0.35) {
        if (!r._scrTarget) r._scrTarget = new THREE.Vector3();
        r._scrTarget.set(s.x, r.pos.y, s.z);
        r.target = r._scrTarget;
        r.state = 'walking';
        r.stateTimer = 999;
      } else {
        if (s.manip) {
          if (r.state !== 'manipulating') { r.state = 'manipulating'; r.manipPhase = 0; }
          if (r.manipPhase > 6.8) r.manipPhase = 0;   // loop the gesture
        } else {
          r.state = 'idle';
        }
        r.stateTimer = 999;
        if (s.faceX !== undefined) {
          const th = Math.atan2(s.faceX - r.pos.x, s.faceZ - r.pos.z);
          let dH = th - r.heading;
          while (dH >  Math.PI) dH -= Math.PI * 2;
          while (dH < -Math.PI) dH += Math.PI * 2;
          r.heading += dH * Math.min(1, dt * 3);
        }
      }
    } else if (r.stateTimer > 900) {
      r.stateTimer = 0;    // just released from a script — re-decide now
    }

    if (r.state === 'idle' && r.stateTimer <= 0 && robotMinds.ON && !r.scripted && level.id === 'crater') {
      r.stateTimer = 0.5;                                // v0.22.0: the mind decides (robotMinds.tick)
    } else if (r.state === 'idle' && r.stateTimer <= 0) {
      // Specialty pick — robot 1 (blue) studies the outcrop occasionally;
      // robot 2 (yellow) wanders to the tunnel mouth occasionally. Each
      // chance ~1-in-3 per idle decision so it happens often enough to
      // notice but not so often that it dominates.
      let pickedSpecialty = false;
      if (r.number === 1 && Math.random() < 0.32) {
        r.state = 'studying_rock';
        r.subPhase = 'approach';
        r.target = STUDY_APPROACH;
        r.stateTimer = 30;
        pickedSpecialty = true;
      } else if (r.number === 2 && Math.random() < 0.30) {
        r.state = 'investigating_tunnel';
        r.subPhase = 'approach';
        r.target = TUNNEL_APPROACH;
        r.stateTimer = 35;
        pickedSpecialty = true;
      }
      if (!pickedSpecialty) {
        // 40% chance to enter manipulating state, 60% to walk somewhere
        if (Math.random() < 0.40) {
          r.state = 'manipulating';
          r.stateTimer = 6.5;
          r.manipPhase = 0;
        } else {
          r.target = pickRobotWanderTarget(r);
          r.state = 'walking';
          r.stateTimer = 25;
        }
      }
    }

    if (r.state === 'manipulating') {
      r.manipPhase += dt;  // seconds since manipulation started
      if (r.stateTimer <= 0) {
        r.state = 'idle';
        r.stateTimer = 3 + Math.random() * 5;
      }
    }

    // ── Shared walking-locomotion helper for any state with a target ──
    // Returns true if movement happened (caller continues), false if the
    // robot has arrived and the caller should transition.
    const stepWalk = () => {
      if (!r.target) return false;
      const dx = r.target.x - r.pos.x;
      const dz = r.target.z - r.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.30) return false;
      const walkSpeed = r.mindSpeed || 0.40;           // v0.22.0: minds can hurry (escort, check on him)
      let targetH = Math.atan2(dx, dz);
      // v0.22.0: step around rocks rather than through them (outdoors)
      if (level.id === 'crater' && Math.abs(r.pos.x - WL_ORIGIN.x) > 300) {
        const blocked = (h) => { const x = r.pos.x + Math.sin(h) * 0.7, z = r.pos.z + Math.cos(h) * 0.7; return rockTopAt(x, z) > shackletonScene.getGroundY(x, z) + 0.45; };
        if (blocked(targetH)) { for (const o of [0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) { if (!blocked(targetH + o)) { targetH += o; break; } } }
      }
      let dH = targetH - r.heading;
      while (dH >  Math.PI) dH -= Math.PI * 2;
      while (dH < -Math.PI) dH += Math.PI * 2;
      r.heading += dH * Math.min(1, dt * 4);
      r.pos.x += Math.sin(targetH) * walkSpeed * dt;
      r.pos.z += Math.cos(targetH) * walkSpeed * dt;
      r.walkPhase += dt * Math.PI * 2 * (robot.userData.gaitCadence || 1.3) * (walkSpeed / 0.40);   // stride rate follows speed   // v0.18.4: matched to stride so planted feet don't slide
      r.distSinceFootprint = (r.distSinceFootprint || 0) + walkSpeed * dt;
      if (r.distSinceFootprint > 0.42) {
        r.distSinceFootprint = 0;
        spawnRobotFootprint(r);
      }
      return true;
    };

    if (r.state === 'walking' && r.target) {
      if (!stepWalk() || r.stateTimer <= 0) {
        r.state = 'idle';
        r.stateTimer = 3 + Math.random() * 5;
        r.target = null;
      }
    }

    if (r.state === 'studying_rock') {
      if (r.subPhase === 'approach') {
        if (!stepWalk()) {
          // Arrived — switch to studying pose for 8-12s
          r.subPhase = 'present';
          r.studyPhase = 0;
          r.stateTimer = 8 + Math.random() * 4;
          r.target = null;
        }
      } else {
        // 'present' — face the rock, hold pose, decay timer
        r.studyPhase = (r.studyPhase || 0) + dt;
        const targetH = Math.atan2(
          STUDY_ROCK_POS.x - r.pos.x,
          STUDY_ROCK_POS.z - r.pos.z
        );
        let dH = targetH - r.heading;
        while (dH >  Math.PI) dH -= Math.PI * 2;
        while (dH < -Math.PI) dH += Math.PI * 2;
        r.heading += dH * Math.min(1, dt * 3);
        if (r.stateTimer <= 0) {
          r.state = 'idle';
          r.stateTimer = 3 + Math.random() * 5;
        }
      }
    }

    if (r.state === 'investigating_tunnel') {
      if (r.subPhase === 'approach') {
        if (!stepWalk()) {
          r.subPhase = 'looking';
          r.lookPhase = 0;
          r.stateTimer = 10 + Math.random() * 5;
          r.target = null;
        }
      } else {
        r.lookPhase = (r.lookPhase || 0) + dt;
        const targetH = Math.atan2(
          TUNNEL_POS.x - r.pos.x,
          TUNNEL_POS.z - r.pos.z
        );
        let dH = targetH - r.heading;
        while (dH >  Math.PI) dH -= Math.PI * 2;
        while (dH < -Math.PI) dH += Math.PI * 2;
        r.heading += dH * Math.min(1, dt * 3);
        if (r.stateTimer <= 0) {
          r.state = 'idle';
          r.stateTimer = 3 + Math.random() * 5;
        }
      }
    }

    robotMinds.step(robot, r, dt, stepWalk);
    robot.position.x = r.pos.x;
    robot.position.z = r.pos.z;
    // Track terrain Y so the robot's feet plant on the actual ground when it
    // wanders onto the crater wall ramp, not just the flat floor.
    r.pos.y = Math.abs(r.pos.x - WL_ORIGIN.x) < 300 ? WL_ORIGIN.y            // inside the wreck level (v0.11.0)
                                                    : shackletonScene.getGroundY(r.pos.x, r.pos.z);
    robot.position.y = r.pos.y;
    robot.rotation.y = r.heading;

    const ud = robot.userData;
    const moving = (r.state === 'walking') || r.state === 'mind_walk' || ((r.state === 'escort' || r.state === 'lead' || r.state === 'share') && r._moving)
                || ((r.state === 'studying_rock' || r.state === 'investigating_tunnel')
                     && r.subPhase === 'approach');
    r._walk = moving;                                          // v0.27.0: robotActs adds the weight (lean, settle, turning steps, idle life)
    if (!moving && ud.gait) ud.gait.time = -1e9;               // stopped: the feet take their own small steps from here
    if (moving) {
      applyWalkingPose(ud, r.walkPhase);
    } else if (r.state === 'manipulating') {
      // Settle the body to its rest position
      const decay = Math.min(1, dt * 4);
      ud.legPivots.forEach(p => {
        p.rotation.x += (0 - p.rotation.x) * decay;
        p.rotation.y += (0 - p.rotation.y) * decay;
      });
      ud.shinAssemblies.forEach(s => { s.scale.y += (0.80 - s.scale.y) * decay; });
      ud.footPivots.forEach(f => { f.position.y += (-0.165 - f.position.y) * decay; });
      ud.toeDropPivots.forEach(arr => {
        arr.forEach(t => { t.rotation.x += (0 - t.rotation.x) * decay; });
      });
      ud.bodyGroup.position.y += (0.22 - ud.bodyGroup.position.y) * decay;
      ud.bodyGroup.rotation.x += (0 - ud.bodyGroup.rotation.x) * decay;
      ud.bodyGroup.rotation.y += (0 - ud.bodyGroup.rotation.y) * decay;
      ud.bodyGroup.rotation.z += (0 - ud.bodyGroup.rotation.z) * decay;

      // Phase targets — recomputed each frame, smoothed via lerp.
      const t = r.manipPhase;
      let lShoulderX = 0, lShoulderZ = 0, lElbow = 0, lOpen = 0;
      let rShoulderX = 0, rShoulderZ = 0, rElbow = 0, rOpen = 0;

      const L = r.scripted && r.scripted.lift !== undefined ? r.scripted : null;
      if (L) {
        // v0.21.1: LIFTING — both claws hooked under a load. lift 0 = crouched,
        // reaching under the edge; 1 = arms up overhead with the load. strain
        // adds a fine tremble; slip (a timestamp) jerks the arms down and open.
        const lift = Math.max(0, Math.min(1, L.lift));
        const now = performance.now() / 1000;
        const sl = L.slip ? Math.max(0, 1 - (now - L.slip) / 0.45) : 0;      // 1 → 0 over 0.45 s
        const tr = L.strain ? Math.sin(now * 47) * 0.025 + Math.sin(now * 31) * 0.015 : 0;
        lShoulderX = rShoulderX = -(0.95 + 1.05 * lift) + sl * 0.55 + tr;
        lShoulderZ = 0.22; rShoulderZ = -0.22;
        lElbow = rElbow = 0.85 - 0.6 * lift + sl * 0.3;
        lOpen = rOpen = sl > 0.05 ? 0.9 : 0.05;
        // crouch low to get under it, rise with the load; lean back while straining
        const crouch = 0.13 * (1 - lift) + (L.strain ? 0.03 : 0);
        ud.bodyGroup.position.y += ((0.22 - crouch) - ud.bodyGroup.position.y) * Math.min(1, dt * 6);
        ud.bodyGroup.rotation.x += ((L.strain ? -0.10 : 0.12 * (1 - lift)) + sl * 0.1 - ud.bodyGroup.rotation.x) * Math.min(1, dt * 6);
      } else if (t < 0.8) {
        // Phase A: right arm raises out to the side
        const k = Math.min(1, t / 0.8);
        rShoulderZ = k * Math.PI / 2;
      } else if (t < 2.8) {
        // Phase B: arm held out, claw opens and closes 3 times
        rShoulderZ = Math.PI / 2;
        const cycles = 3;
        const beat = ((t - 0.8) / 2.0) * cycles * Math.PI * 2;
        rOpen = (Math.sin(beat - Math.PI/2) + 1) / 2;
      } else if (t < 3.6) {
        // Phase C: right arm comes back down
        const k = Math.min(1, (t - 2.8) / 0.8);
        rShoulderZ = (1 - k) * Math.PI / 2;
      } else if (t < 4.4) {
        // Phase D: BOTH arms come up forward
        const k = Math.min(1, (t - 3.6) / 0.8);
        lShoulderX = -k * 1.4;
        rShoulderX = -k * 1.4;
        lShoulderZ = k * 0.30;
        rShoulderZ = -k * 0.30;
        lElbow = k * 0.5;
        rElbow = k * 0.5;
      } else if (t < 6.0) {
        // Phase E: both claws open and close in sync
        lShoulderX = -1.4;
        rShoulderX = -1.4;
        lShoulderZ = 0.30;
        rShoulderZ = -0.30;
        lElbow = 0.5;
        rElbow = 0.5;
        const cycles = 3;
        const beat = ((t - 4.4) / 1.6) * cycles * Math.PI * 2;
        const o = (Math.sin(beat - Math.PI/2) + 1) / 2;
        lOpen = o; rOpen = o;
      }
      // Phase F: t > 6.0 — everything goes to 0, arms return to rest

      const blend = Math.min(1, dt * 6);
      ud.armPivots[0].rotation.x += (lShoulderX - ud.armPivots[0].rotation.x) * blend;
      ud.armPivots[0].rotation.z += (lShoulderZ - ud.armPivots[0].rotation.z) * blend;
      ud.armPivots[1].rotation.x += (rShoulderX - ud.armPivots[1].rotation.x) * blend;
      ud.armPivots[1].rotation.z += (rShoulderZ - ud.armPivots[1].rotation.z) * blend;
      ud.elbowPivots[0].rotation.x += (lElbow - ud.elbowPivots[0].rotation.x) * blend;
      ud.elbowPivots[1].rotation.x += (rElbow - ud.elbowPivots[1].rotation.x) * blend;

      // Apply claw open amount: fingers swing apart, thumb opposes
      function applyClaw(fp, openAmount) {
        const ang = openAmount * 0.55;
        fp.f1.rotation.z += (-ang - fp.f1.rotation.z) * blend;
        fp.f2.rotation.z += ( ang - fp.f2.rotation.z) * blend;
        fp.thumb.rotation.z += (fp.sign * ang * 0.8 - fp.thumb.rotation.z) * blend;
      }
      applyClaw(ud.fingerPivots[0], lOpen);
      applyClaw(ud.fingerPivots[1], rOpen);
    } else if (r.state === 'studying_rock' && r.subPhase === 'present') {
      // Lean forward over the rock, right arm extended toward it,
      // claw partly open, with a slow scanning sway
      const decay = Math.min(1, dt * 3);
      const t = r.studyPhase || 0;
      const scan = Math.sin(t * 1.3) * 0.12;
      ud.legPivots.forEach(p => {
        p.rotation.x += (0 - p.rotation.x) * decay;
        p.rotation.y += (0 - p.rotation.y) * decay;
      });
      ud.shinAssemblies.forEach(s => { s.scale.y += (0.80 - s.scale.y) * decay; });
      ud.footPivots.forEach(f => { f.position.y += (-0.165 - f.position.y) * decay; });
      ud.toeDropPivots.forEach(arr => {
        arr.forEach(tp => { tp.rotation.x += (0 - tp.rotation.x) * decay; });
      });
      ud.bodyGroup.position.y += (0.20 - ud.bodyGroup.position.y) * decay;
      ud.bodyGroup.rotation.x += (0.45 - ud.bodyGroup.rotation.x) * decay;   // lean forward
      ud.bodyGroup.rotation.y += (0 - ud.bodyGroup.rotation.y) * decay;
      ud.bodyGroup.rotation.z += (0 - ud.bodyGroup.rotation.z) * decay;
      // Left arm: rest down. Right arm: forward + slightly down, claw open, scan sweep
      const blend = Math.min(1, dt * 4);
      ud.armPivots[0].rotation.x += (-0.10 - ud.armPivots[0].rotation.x) * blend;
      ud.armPivots[0].rotation.z += (0 - ud.armPivots[0].rotation.z) * blend;
      ud.armPivots[1].rotation.x += ((-1.20 + scan) - ud.armPivots[1].rotation.x) * blend;
      ud.armPivots[1].rotation.z += (-0.18 - ud.armPivots[1].rotation.z) * blend;
      ud.elbowPivots[0].rotation.x += (0 - ud.elbowPivots[0].rotation.x) * blend;
      ud.elbowPivots[1].rotation.x += (0.55 - ud.elbowPivots[1].rotation.x) * blend;
      // Right claw open ~50%, gentle pulse
      const open = 0.40 + 0.15 * Math.sin(t * 2.1);
      ud.fingerPivots[1].f1.rotation.z += ((-open * 0.55) - ud.fingerPivots[1].f1.rotation.z) * blend;
      ud.fingerPivots[1].f2.rotation.z += (( open * 0.55) - ud.fingerPivots[1].f2.rotation.z) * blend;
      ud.fingerPivots[1].thumb.rotation.z +=
        ((ud.fingerPivots[1].sign * open * 0.55 * 0.8) - ud.fingerPivots[1].thumb.rotation.z) * blend;
      ud.fingerPivots[0].f1.rotation.z += (0 - ud.fingerPivots[0].f1.rotation.z) * blend;
      ud.fingerPivots[0].f2.rotation.z += (0 - ud.fingerPivots[0].f2.rotation.z) * blend;
      ud.fingerPivots[0].thumb.rotation.z += (0 - ud.fingerPivots[0].thumb.rotation.z) * blend;
    } else if (r.state === 'investigating_tunnel' && r.subPhase === 'looking') {
      // Tilt body slightly back to look up at the tunnel mouth, hand
      // raised to shoulder height as if scanning. Periodic head-tilt
      // sway to read as "uncertain, peering".
      const decay = Math.min(1, dt * 3);
      const t = r.lookPhase || 0;
      const headSway = Math.sin(t * 0.7) * 0.15;
      ud.legPivots.forEach(p => {
        p.rotation.x += (0 - p.rotation.x) * decay;
        p.rotation.y += (0 - p.rotation.y) * decay;
      });
      ud.shinAssemblies.forEach(s => { s.scale.y += (0.80 - s.scale.y) * decay; });
      ud.footPivots.forEach(f => { f.position.y += (-0.165 - f.position.y) * decay; });
      ud.toeDropPivots.forEach(arr => {
        arr.forEach(tp => { tp.rotation.x += (0 - tp.rotation.x) * decay; });
      });
      ud.bodyGroup.position.y += (0.22 - ud.bodyGroup.position.y) * decay;
      ud.bodyGroup.rotation.x += ((-0.20) - ud.bodyGroup.rotation.x) * decay;   // lean back to look up
      ud.bodyGroup.rotation.y += (headSway - ud.bodyGroup.rotation.y) * decay;
      ud.bodyGroup.rotation.z += (0 - ud.bodyGroup.rotation.z) * decay;
      // Right arm raised forward, elbow bent — scanning hand at face height
      const blend = Math.min(1, dt * 4);
      ud.armPivots[0].rotation.x += (0 - ud.armPivots[0].rotation.x) * blend;
      ud.armPivots[0].rotation.z += (0 - ud.armPivots[0].rotation.z) * blend;
      ud.armPivots[1].rotation.x += ((-0.95) - ud.armPivots[1].rotation.x) * blend;
      ud.armPivots[1].rotation.z += ((-0.10) - ud.armPivots[1].rotation.z) * blend;
      ud.elbowPivots[0].rotation.x += (0 - ud.elbowPivots[0].rotation.x) * blend;
      ud.elbowPivots[1].rotation.x += (1.20 - ud.elbowPivots[1].rotation.x) * blend;
      ud.fingerPivots.forEach(fp => {
        fp.f1.rotation.z += (0 - fp.f1.rotation.z) * blend;
        fp.f2.rotation.z += (0 - fp.f2.rotation.z) * blend;
        fp.thumb.rotation.z += (0 - fp.thumb.rotation.z) * blend;
      });
    } else {
      // Decay everything back to neutral standing pose
      const decay = Math.min(1, dt * 4);
      ud.legPivots.forEach(p => {
        p.rotation.x += (0 - p.rotation.x) * decay;
        p.rotation.y += (0 - p.rotation.y) * decay;
      });
      ud.armPivots.forEach(p => {
        p.rotation.x += (0 - p.rotation.x) * decay;
        p.rotation.z += (0 - p.rotation.z) * decay;
      });
      ud.elbowPivots.forEach(p => { p.rotation.x += (0 - p.rotation.x) * decay; });
      ud.fingerPivots.forEach(fp => {
        fp.f1.rotation.z += (0 - fp.f1.rotation.z) * decay;
        fp.f2.rotation.z += (0 - fp.f2.rotation.z) * decay;
        fp.thumb.rotation.z += (0 - fp.thumb.rotation.z) * decay;
      });
      // Resting shin scale 0.80 → robot stays in 20% squat
      ud.shinAssemblies.forEach(s => { s.scale.y += (0.80 - s.scale.y) * decay; });
      // Resting foot pivot Y = -0.005 - 0.20*0.80 = -0.165 (foot bottom on ground)
      ud.footPivots.forEach(f => { f.position.y += (-0.165 - f.position.y) * decay; });
      ud.toeDropPivots.forEach(arr => {
        arr.forEach(t => { t.rotation.x += (0 - t.rotation.x) * decay; });
      });
      ud.bodyGroup.position.y += (0.22 - ud.bodyGroup.position.y) * decay;
      ud.bodyGroup.rotation.x += (0 - ud.bodyGroup.rotation.x) * decay;
      ud.bodyGroup.rotation.y += (0 - ud.bodyGroup.rotation.y) * decay;

      // Idle sway (overrides the decayed Z rotation)
      const t = performance.now() * 0.001;
      ud.bodyGroup.rotation.z = Math.sin(t * 0.6) * 0.008;
    }
  }

