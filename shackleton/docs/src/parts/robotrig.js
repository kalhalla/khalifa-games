  // ============================================================
  // ROBOT (procedural — built to match user-provided reference)
  // ============================================================
  // Chunky industrial bot: light-grey octagonal body that tapers slightly
  // toward the top, dark charcoal panels and framing, yellow accent details,
  // armored boots on stout legs, two arms with simple grippers, sensor
  // window strip on the front face. About 1m tall. No facial features.

  function buildRobot(accentColor, badgeChar, tool) {
    if (accentColor === undefined) accentColor = 0xe8c850;
    if (!tool) tool = 'double-claw';
    const g = new THREE.Group();

    const bodyMat     = new THREE.MeshPhongMaterial({ color: 0xd6d2ca, shininess: 0, flatShading: true });
    const darkMat     = new THREE.MeshPhongMaterial({ color: 0x3a3b40, shininess: 0, flatShading: true });
    const veryDarkMat = new THREE.MeshPhongMaterial({ color: 0x1a1c20, shininess: 0, flatShading: true });
    const accentMat   = new THREE.MeshPhongMaterial({ color: accentColor, shininess: 0, flatShading: true });
    const eyeMat      = new THREE.MeshBasicMaterial({ color: accentColor });
    const boltMat     = new THREE.MeshPhongMaterial({ color: 0x6a6c72, shininess: 0, flatShading: true });

    // bodyGroup contains body + arms — bobs vertically during walk
    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 0.22;
    g.add(bodyGroup);

    // ── BODY: trapezoidal block ──
    // 4-sided cylinder with top radius < bottom radius gives a square
    // cross-section that tapers upward — the chunky industrial silhouette
    // from the references. radius = face_width/sqrt(2) since the
    // CylinderGeometry "radius" goes corner-to-centre.
    const bodyTopR = 0.36 / Math.SQRT2;
    const bodyBotR = 0.50 / Math.SQRT2;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(bodyTopR, bodyBotR, 0.55, 4),
      bodyMat
    );
    body.position.y = 0.30;
    body.rotation.y = Math.PI / 4;   // align flat face with +Z (front)
    body.castShadow = true; body.receiveShadow = true;
    bodyGroup.add(body);

    // Dark base plinth — short box flush with body's lower rim,
    // slightly wider so it reads as a separate "base plate"
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.10, 0.55),
      darkMat
    );
    plinth.position.y = 0.05;
    bodyGroup.add(plinth);

    // ── HANDLE on top ──
    // Two short dark posts + horizontal accent-coloured bar (the visual
    // colour signature seen on every reference robot).
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.025, 0.06, 0.025),
        darkMat
      );
      post.position.set(sx * 0.10, 0.61, 0);
      bodyGroup.add(post);
    }
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.025, 0.04),
      accentMat
    );
    handle.position.set(0, 0.65, 0);
    bodyGroup.add(handle);

    // Dark inset top panel — flat dark rectangle on top of body where
    // a service hatch would be
    const topInset = new THREE.Mesh(
      new THREE.BoxGeometry(0.30, 0.02, 0.20),
      darkMat
    );
    topInset.position.y = 0.585;
    bodyGroup.add(topInset);

    // ── EYES ──
    // Two square glowing displays on the upper-front face. Eye glow
    // uses MeshBasicMaterial so it ignores lighting and reads as
    // self-illuminated even in shadow.
    const FRONT_Z = 0.205;
    for (const sx of [-1, 1]) {
      // Eye housing (dark frame, slightly recessed appearance)
      const housing = new THREE.Mesh(
        new THREE.BoxGeometry(0.085, 0.080, 0.012),
        veryDarkMat
      );
      housing.position.set(sx * 0.065, 0.42, FRONT_Z);
      bodyGroup.add(housing);
      // Glowing inner panel
      const glow = new THREE.Mesh(
        new THREE.BoxGeometry(0.060, 0.058, 0.006),
        eyeMat
      );
      glow.position.set(sx * 0.065, 0.42, FRONT_Z + 0.008);
      bodyGroup.add(glow);
    }

    // Triangle accent dashes between/below eyes (the small downward-
    // pointing chevrons seen on every reference robot)
    for (const sx of [-1, 0, 1]) {
      const dash = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, 0.012, 0.008),
        accentMat
      );
      dash.position.set(sx * 0.026, 0.36, FRONT_Z + 0.005);
      dash.rotation.z = (sx === 0) ? 0 : (sx > 0 ? -0.4 : 0.4);   // small chevron lean
      bodyGroup.add(dash);
    }

    // ── ACCESS PANEL (front, below eyes) ──
    // Dark recessed rectangle with horizontal grille slats and corner bolts
    const accessPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.20, 0.13, 0.012),
      veryDarkMat
    );
    accessPanel.position.set(0, 0.24, FRONT_Z);
    bodyGroup.add(accessPanel);
    // Accent strip across the top of the access panel
    const accessTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.012, 0.008),
      accentMat
    );
    accessTop.position.set(0, 0.295, FRONT_Z + 0.005);
    bodyGroup.add(accessTop);
    // Smaller dark sub-panel inside
    const subPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.075, 0.060, 0.006),
      darkMat
    );
    subPanel.position.set(0.02, 0.225, FRONT_Z + 0.008);
    bodyGroup.add(subPanel);
    // Bolts on access panel corners
    for (const dx of [-0.085, 0.085]) {
      for (const dy of [-0.05, 0.05]) {
        const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.005, 4, 3), boltMat);
        bolt.position.set(dx, 0.24 + dy, FRONT_Z + 0.008);
        bodyGroup.add(bolt);
      }
    }

    // ── VENT (left side, dark slatted panel) ──
    const ventX = -0.20;
    const ventFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.10, 0.06),
      veryDarkMat
    );
    ventFrame.position.set(ventX, 0.34, 0.05);
    bodyGroup.add(ventFrame);
    // Three horizontal slats inside the vent
    for (const dy of [-0.030, 0, 0.030]) {
      const slat = new THREE.Mesh(
        new THREE.BoxGeometry(0.005, 0.014, 0.05),
        darkMat
      );
      slat.position.set(ventX - 0.004, 0.34 + dy, 0.05);
      bodyGroup.add(slat);
    }

    // ── ID BADGE (front lower-left) ──
    // Dark plate with star + character. The character is drawn via a
    // small canvas texture so each robot reads as its identity letter.
    const badgePlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.04, 0.008),
      veryDarkMat
    );
    badgePlate.position.set(-0.07, 0.155, FRONT_Z + 0.005);
    bodyGroup.add(badgePlate);
    // 5-pointed star (cone with 5 segments rotated)
    const star = new THREE.Mesh(
      new THREE.ConeGeometry(0.013, 0.006, 5),
      accentMat
    );
    star.position.set(-0.10, 0.155, FRONT_Z + 0.010);
    star.rotation.x = -Math.PI / 2;
    bodyGroup.add(star);
    // Letter via canvas texture
    {
      const c = document.createElement('canvas');
      c.width = 64; c.height = 32;
      const cx = c.getContext('2d');
      cx.fillStyle = '#0d0d0d';
      cx.fillRect(0, 0, 64, 32);
      cx.fillStyle = '#' + accentColor.toString(16).padStart(6, '0');
      cx.font = 'bold 22px sans-serif';
      cx.textAlign = 'center';
      cx.textBaseline = 'middle';
      cx.fillText((badgeChar || '?').toString(), 32, 18);
      const tex = new THREE.CanvasTexture(c);
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      const mat = new THREE.MeshBasicMaterial({ map: tex });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.025), mat);
      plane.position.set(-0.058, 0.155, FRONT_Z + 0.010);
      bodyGroup.add(plane);
    }

    // ── ACCENT DIAGONAL on lower body (front face) ──
    // Two small accent dashes hinting at the diagonal stripe in the
    // references
    for (const dx of [0.05, 0.10]) {
      const dash = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.012, 0.008),
        accentMat
      );
      dash.position.set(dx, 0.10, FRONT_Z + 0.005);
      dash.rotation.z = -0.3;
      bodyGroup.add(dash);
    }

    // ============================================================
    // LEGS — two stocky armoured legs, wide chunky feet with accent
    // tile panels. Same pivot structure as the previous robot so the
    // walking animation runs without changes: legPivots → shinAssemblies
    // (Y-scalable for piston compression) → footPivots (Y-positioned
    // per frame to track the compressed shin's bottom).
    // ============================================================
    const legPivots = [];
    const shinAssemblies = [];
    const footPivots = [];
    const toeDropPivots = [];

    for (const sign of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(sign * 0.16, 0.265, 0);
      g.add(pivot);

      // Hip armour cap
      const hipCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.135, 0.04, 0.135),
        darkMat
      );
      hipCap.position.y = -0.005;
      pivot.add(hipCap);

      const shinAssembly = new THREE.Group();
      shinAssembly.position.y = -0.005;
      pivot.add(shinAssembly);

      // Thigh — short upper-leg block
      const thigh = new THREE.Mesh(
        new THREE.BoxGeometry(0.115, 0.07, 0.115),
        darkMat
      );
      thigh.position.y = -0.05;
      thigh.castShadow = true;
      shinAssembly.add(thigh);

      // Knee — accent-coloured band (the visible coloured joint in the
      // references)
      const knee = new THREE.Mesh(
        new THREE.BoxGeometry(0.125, 0.025, 0.125),
        accentMat
      );
      knee.position.y = -0.10;
      shinAssembly.add(knee);

      // Shin — slightly wider armoured block
      const shin = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.10, 0.12),
        darkMat
      );
      shin.position.y = -0.16;
      shin.castShadow = true;
      shinAssembly.add(shin);

      // Bolts on shin sides
      for (const dz of [-0.062, 0.062]) {
        for (const dy of [-0.035, 0.035]) {
          const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.005, 4, 3), boltMat);
          bolt.position.set(0, -0.16 + dy, dz);
          shinAssembly.add(bolt);
        }
      }

      // Foot pivot — translates Y per frame to track compressed shin
      const footPivot = new THREE.Group();
      footPivot.position.y = -0.20;
      pivot.add(footPivot);

      // Ankle (small accent band, just below shin)
      const ankle = new THREE.Mesh(
        new THREE.BoxGeometry(0.10, 0.020, 0.10),
        accentMat
      );
      ankle.position.y = -0.010;
      footPivot.add(ankle);

      // ── FOOT: cross of four hinged wedges ──
      // Reference shows the foot as four chunky wedge-blocks splaying
      // outward in a cross from a central hub, each with an accent tile
      // on its outer top face. When all four are flat (rest pose), they
      // form a + shape that prints a cross into the regolith. When a
      // single wedge is "dropped" (mid-air during walk), its outer tip
      // tilts down — gives the feet visible articulation matching the
      // industrial robot reference.

      // Central hub — small block at the foot centre where the shin
      // meets, all four wedges hinge from its outer faces.
      const hub = new THREE.Mesh(
        new THREE.BoxGeometry(0.085, 0.060, 0.085),
        darkMat
      );
      hub.position.y = -0.045;
      hub.castShadow = true;
      footPivot.add(hub);

      // Four wedges arranged at cardinal directions (0=+Z front, π/2=-X
      // left, π=-Z back, 3π/2=+X right). Each wedge is parented under a
      // toePivot that yaws it to its cardinal direction, then a dropPivot
      // hinges it around its local X — so rotation.x swings the wedge
      // tip downward regardless of which direction it points.
      const myToeDrops = [];
      const directions = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
      const HUB_HALF = 0.0425;     // half hub width — wedge hinges sit on hub face

      // Wedge geometry: trapezoidal block tapering toward the tip in
      // both width AND height. Reference shows each foot-segment slim
      // and shorter at its outer tip than at the hinge — a true wedge,
      // not a box. Eight vertices, six faces. All wedges share one
      // geometry (placed at +Z relative to the hinge by each dropPivot).
      const WEDGE_LEN  = 0.095;
      const HINGE_W = 0.085;   // matches hub face width — flush join
      const HINGE_H = 0.060;   // wedge height at hinge
      const TIP_W   = 0.050;   // narrower tip width
      const TIP_H   = 0.028;   // shallower tip height
      function buildWedgeGeometry() {
        const hw = HINGE_W * 0.5, hh = HINGE_H * 0.5;
        const tw = TIP_W * 0.5,   th = TIP_H * 0.5;
        // Local frame: +Z is outward from hinge. Top of wedge slopes
        // downward toward +Z. Y centre = 0, so hinge spans y ∈ [-hh,+hh]
        // and tip spans y ∈ [-th,+th]; the BOTTOM is flat-ish (slight
        // taper) and the TOP slopes down — set bottoms close to ground
        // and tops sloping by offsetting both surfaces.
        // Vertices (8):
        //   0..3 = hinge face corners (z=0)
        //   4..7 = tip face corners   (z=WEDGE_LEN)
        // Order around each face: BL, BR, TR, TL  (looking outward)
        const bottomY = -0.030;   // bottom face stays roughly flat at y=-0.030 across length
        const positions = new Float32Array([
          // hinge face (z = 0)
          -hw, bottomY,           0,    // 0 BL
           hw, bottomY,           0,    // 1 BR
           hw, bottomY + HINGE_H, 0,    // 2 TR
          -hw, bottomY + HINGE_H, 0,    // 3 TL
          // tip face (z = WEDGE_LEN). Tip top slopes down from hinge top.
          -tw, bottomY,           WEDGE_LEN,    // 4 BL'
           tw, bottomY,           WEDGE_LEN,    // 5 BR'
           tw, bottomY + TIP_H,   WEDGE_LEN,    // 6 TR'
          -tw, bottomY + TIP_H,   WEDGE_LEN,    // 7 TL'
        ]);
        // Faces, wound for outward normals:
        //   tip   (-Z normal? no, +Z normal → CCW from +Z view)  4,5,6 / 4,6,7
        //   hinge (-Z normal → CCW from -Z view)                 0,3,2 / 0,2,1
        //   top   (+Y normal → CCW from +Y view)                 3,7,6 / 3,6,2
        //   bottom (-Y normal → CCW from -Y view)                0,1,5 / 0,5,4
        //   left  (-X normal → CCW from -X view)                 0,4,7 / 0,7,3
        //   right (+X normal → CCW from +X view)                 1,2,6 / 1,6,5
        const indices = [
          4,5,6,  4,6,7,    // tip
          0,3,2,  0,2,1,    // hinge
          3,7,6,  3,6,2,    // top (sloped)
          0,1,5,  0,5,4,    // bottom
          0,4,7,  0,7,3,    // left
          1,2,6,  1,6,5,    // right
        ];
        const geom = new THREE.BufferGeometry();
        geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geom.setIndex(indices);
        geom.computeVertexNormals();
        return geom;
      }
      const wedgeGeo = buildWedgeGeometry();

      for (const dir of directions) {
        // toePivot yaws the wedge to its cardinal direction.
        const toePivot = new THREE.Group();
        toePivot.rotation.y = dir;
        toePivot.position.y = -0.045;
        footPivot.add(toePivot);

        // dropPivot sits at the outer face of the hub, on the hinge line.
        const dropPivot = new THREE.Group();
        dropPivot.position.set(0, 0, HUB_HALF);
        toePivot.add(dropPivot);

        // Wedge body — extends from z=0 (hinge) to z=WEDGE_LEN (tip),
        // tapering in both width and height. Geometry is shared across
        // all four wedges and across all three robots; only the parent
        // material changes per robot.
        const wedge = new THREE.Mesh(wedgeGeo, darkMat);
        wedge.castShadow = true;
        dropPivot.add(wedge);

        // Accent tile on the sloping top face. The top slopes from
        // y = bottomY+HINGE_H (=0.030) at z=0 down to y = bottomY+TIP_H
        // (=-0.002) at z=WEDGE_LEN. Place the tile at z = 0.45 of the
        // length, where the top is at y ≈ 0.018, then tilt the tile to
        // match the slope. Slope angle = atan((HINGE_H - TIP_H) / WEDGE_LEN).
        const slopeAngle = Math.atan((HINGE_H - TIP_H) / WEDGE_LEN);
        const tile = new THREE.Mesh(
          new THREE.BoxGeometry(0.050, 0.006, 0.038),
          accentMat
        );
        const tileZ = WEDGE_LEN * 0.50;
        const topY  = (-0.030 + HINGE_H) - (HINGE_H - TIP_H) * (tileZ / WEDGE_LEN);
        tile.position.set(0, topY + 0.005, tileZ);
        tile.rotation.x = slopeAngle;   // sits flush against sloping top
        dropPivot.add(tile);

        // Bolts — flanking the tile on the same sloped top face.
        for (const dx of [-0.034, 0.034]) {
          const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.005, 4, 3), boltMat);
          bolt.position.set(dx, topY + 0.006, tileZ);
          dropPivot.add(bolt);
        }

        myToeDrops.push(dropPivot);
      }

      // Each leg owns four real drop pivots — the existing walk
      // animation rotates them via toeDropPivots[i].forEach (see
      // applyWalkingPose). When a leg is in its lift phase, all four
      // wedges dip downward by `toeDrop` radians; on plant, they
      // return to horizontal.
      toeDropPivots.push(myToeDrops);

      legPivots.push(pivot);
      shinAssemblies.push(shinAssembly);
      footPivots.push(footPivot);
    }

    // ============================================================
    // ARMS — varies by tool. Each arm uses the same shoulder→upper→
    // elbow→forearm structure, with the END EFFECTOR chosen by the
    // tool parameter:
    //   'single-gripper' (L-07): right arm has long forward gripper,
    //                            left arm is empty (just a shoulder pad)
    //   'double-claw'    (M-08): both arms have articulated 3-finger
    //                            claws — the existing applyClaw
    //                            animation drives them
    //   'drill-saw'      (P-03): left arm = drill, right arm = circular saw
    //
    // In all cases armPivots[0..1] and elbowPivots[0..1] exist so the
    // walking animation runs unchanged. fingerPivots[0..1] exist as
    // real claw pivots only for 'double-claw' (and right-arm of single-
    // gripper has the gripper's pincer pivots wired in); for drill/saw,
    // they're empty Groups so applyClaw rotates nothing visible.
    // ============================================================
    const armPivots = [];
    const elbowPivots = [];
    const fingerPivots = [];

    for (const sign of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(sign * 0.30, 0.42, 0);
      bodyGroup.add(pivot);

      // Resolve which tool this side gets
      let sideTool;
      if (tool === 'single-gripper') {
        sideTool = (sign === 1) ? 'gripper-arm' : 'shoulder-stub';
      } else if (tool === 'double-claw') {
        sideTool = 'claw';
      } else if (tool === 'drill-saw') {
        sideTool = (sign === -1) ? 'drill' : 'saw';
      } else {
        sideTool = 'claw';
      }

      // Shoulder pauldron — common to all variants
      const pauldron = new THREE.Mesh(
        new THREE.BoxGeometry(0.10, 0.06, 0.11),
        darkMat
      );
      pauldron.position.y = -0.02;
      pauldron.castShadow = true;
      pivot.add(pauldron);

      if (sideTool === 'shoulder-stub') {
        // L-07's empty side — just the pauldron, no arm extending down.
        // Empty pivots for the animation contract.
        const elbowPivot = new THREE.Group();
        elbowPivot.position.y = -0.10;
        pivot.add(elbowPivot);
        armPivots.push(pivot);
        elbowPivots.push(elbowPivot);
        fingerPivots.push({
          f1: new THREE.Group(), f2: new THREE.Group(), thumb: new THREE.Group(),
          sign
        });
        continue;
      }

      // Upper arm (all real-arm variants)
      const upper = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 0.13, 0.075),
        darkMat
      );
      upper.position.y = -0.115;
      upper.castShadow = true;
      pivot.add(upper);

      // Accent band on upper arm
      const upperBand = new THREE.Mesh(
        new THREE.BoxGeometry(0.080, 0.014, 0.080),
        accentMat
      );
      upperBand.position.y = -0.060;
      pivot.add(upperBand);

      // Elbow joint (accent block)
      const elbow = new THREE.Mesh(
        new THREE.BoxGeometry(0.085, 0.04, 0.085),
        accentMat
      );
      elbow.position.y = -0.195;
      pivot.add(elbow);

      // ELBOW PIVOT — everything below rotates here for forearm flex
      const elbowPivot = new THREE.Group();
      elbowPivot.position.y = -0.215;
      pivot.add(elbowPivot);

      // Forearm — common across claw/drill/saw/gripper. For gripper-arm
      // it's shorter (the long extension is the gripper itself).
      const forearmLen = (sideTool === 'gripper-arm') ? 0.10 : 0.13;
      const forearm = new THREE.Mesh(
        new THREE.BoxGeometry(0.085, forearmLen, 0.085),
        darkMat
      );
      forearm.position.y = -forearmLen * 0.5;
      forearm.castShadow = true;
      elbowPivot.add(forearm);

      // Wrist / tool-mount
      const wrist = new THREE.Mesh(
        new THREE.BoxGeometry(0.072, 0.022, 0.072),
        veryDarkMat
      );
      wrist.position.y = -forearmLen - 0.010;
      elbowPivot.add(wrist);

      // ── End effector ──
      let f1Pivot = new THREE.Group(), f2Pivot = new THREE.Group(), thumbPivot = new THREE.Group();

      if (sideTool === 'claw') {
        // M-08's articulated claw — palm + 3 finger pivots that the
        // existing applyClaw() animation drives via rotation.z
        const palm = new THREE.Mesh(
          new THREE.BoxGeometry(0.13, 0.06, 0.10),
          darkMat
        );
        palm.position.y = -forearmLen - 0.055;
        palm.castShadow = true;
        elbowPivot.add(palm);
        // Accent rim on palm
        const palmRim = new THREE.Mesh(
          new THREE.BoxGeometry(0.135, 0.012, 0.060),
          accentMat
        );
        palmRim.position.y = -forearmLen - 0.025;
        elbowPivot.add(palmRim);
        // Finger 1 (outer)
        f1Pivot.position.set(-0.030, -forearmLen - 0.085, 0.060);
        elbowPivot.add(f1Pivot);
        const finger1 = new THREE.Mesh(
          new THREE.BoxGeometry(0.040, 0.060, 0.055),
          veryDarkMat
        );
        finger1.position.y = -0.030;
        finger1.castShadow = true;
        f1Pivot.add(finger1);
        // Finger 2 (outer)
        f2Pivot.position.set(0.030, -forearmLen - 0.085, 0.060);
        elbowPivot.add(f2Pivot);
        const finger2 = new THREE.Mesh(
          new THREE.BoxGeometry(0.040, 0.060, 0.055),
          veryDarkMat
        );
        finger2.position.y = -0.030;
        finger2.castShadow = true;
        f2Pivot.add(finger2);
        // Thumb (opposing finger)
        thumbPivot.position.set(-sign * 0.062, -forearmLen - 0.085, -0.010);
        elbowPivot.add(thumbPivot);
        const thumb = new THREE.Mesh(
          new THREE.BoxGeometry(0.040, 0.055, 0.045),
          veryDarkMat
        );
        thumb.position.y = -0.028;
        thumb.castShadow = true;
        thumbPivot.add(thumb);
        // Accent fingertips on each digit
        for (const fp of [f1Pivot, f2Pivot, thumbPivot]) {
          const tip = new THREE.Mesh(
            new THREE.BoxGeometry(0.043, 0.012, 0.045),
            accentMat
          );
          tip.position.y = -0.058;
          fp.add(tip);
        }
      } else if (sideTool === 'gripper-arm') {
        // L-07's long forward gripper — extends in -Z (forward).
        // The arm shape is offset from the wrist toward -Z so the tool
        // is hanging out front of the robot the way the reference shows.
        const gripperShaft = new THREE.Mesh(
          new THREE.BoxGeometry(0.07, 0.07, 0.36),
          darkMat
        );
        gripperShaft.position.set(0, -forearmLen - 0.040, -0.18);
        gripperShaft.castShadow = true;
        elbowPivot.add(gripperShaft);
        // Accent rings along the shaft
        for (let i = 0; i < 3; i++) {
          const ring = new THREE.Mesh(
            new THREE.BoxGeometry(0.080, 0.080, 0.020),
            accentMat
          );
          ring.position.set(0, -forearmLen - 0.040, -0.06 - i * 0.10);
          elbowPivot.add(ring);
        }
        // Gripper head — chunky block at the tip
        const head = new THREE.Mesh(
          new THREE.BoxGeometry(0.10, 0.10, 0.10),
          darkMat
        );
        head.position.set(0, -forearmLen - 0.040, -0.41);
        head.castShadow = true;
        elbowPivot.add(head);
        // Two pincers at the tip
        for (const sx of [-1, 1]) {
          const pincer = new THREE.Mesh(
            new THREE.BoxGeometry(0.025, 0.07, 0.06),
            veryDarkMat
          );
          pincer.position.set(sx * 0.025, -forearmLen - 0.040, -0.49);
          elbowPivot.add(pincer);
        }
        // Accent triangle marker on the head's outer face
        const marker = new THREE.Mesh(
          new THREE.ConeGeometry(0.020, 0.020, 3),
          accentMat
        );
        marker.position.set(0, -forearmLen - 0.040, -0.36);
        marker.rotation.x = -Math.PI / 2;
        elbowPivot.add(marker);
      } else if (sideTool === 'drill') {
        // P-03's drill on the left arm — narrow cylinder pointing forward
        const mount = new THREE.Mesh(
          new THREE.BoxGeometry(0.090, 0.080, 0.090),
          darkMat
        );
        mount.position.y = -forearmLen - 0.060;
        mount.castShadow = true;
        elbowPivot.add(mount);
        // Drill barrel — cylinder with axis along Z (rotated from default Y)
        const barrel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.026, 0.026, 0.20, 8),
          darkMat
        );
        barrel.rotation.x = -Math.PI / 2;
        barrel.position.set(0, -forearmLen - 0.060, -0.15);
        elbowPivot.add(barrel);
        // Accent collar
        for (let i = 0; i < 2; i++) {
          const collar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.030, 0.030, 0.012, 8),
            accentMat
          );
          collar.rotation.x = -Math.PI / 2;
          collar.position.set(0, -forearmLen - 0.060, -0.10 - i * 0.07);
          elbowPivot.add(collar);
        }
        // Sharp drill bit at the tip
        const bit = new THREE.Mesh(
          new THREE.CylinderGeometry(0.004, 0.020, 0.07, 6),
          veryDarkMat
        );
        bit.rotation.x = -Math.PI / 2;
        bit.position.set(0, -forearmLen - 0.060, -0.28);
        elbowPivot.add(bit);
      } else if (sideTool === 'saw') {
        // P-03's circular saw on the right arm — disc on a forward-
        // mounted post
        const mount = new THREE.Mesh(
          new THREE.BoxGeometry(0.080, 0.080, 0.060),
          darkMat
        );
        mount.position.y = -forearmLen - 0.055;
        mount.castShadow = true;
        elbowPivot.add(mount);
        // Forward arm holding the disc
        const sawArm = new THREE.Mesh(
          new THREE.BoxGeometry(0.050, 0.050, 0.100),
          darkMat
        );
        sawArm.position.set(0, -forearmLen - 0.055, -0.080);
        elbowPivot.add(sawArm);
        // Saw disc — flat cylinder with axis along X (rotated from Y)
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.07, 0.07, 0.014, 16),
          bodyMat
        );
        disc.rotation.z = Math.PI / 2;
        disc.position.set(0, -forearmLen - 0.055, -0.165);
        disc.castShadow = true;
        elbowPivot.add(disc);
        // Accent inner hub on the disc
        const hub = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.022, 0.016, 12),
          accentMat
        );
        hub.rotation.z = Math.PI / 2;
        hub.position.set(0, -forearmLen - 0.055, -0.165);
        elbowPivot.add(hub);
      }

      armPivots.push(pivot);
      elbowPivots.push(elbowPivot);
      fingerPivots.push({ f1: f1Pivot, f2: f2Pivot, thumb: thumbPivot, sign });
    }

    // ── STORYBOARD DETAIL PASS ──
    // Surface density to match the concept art, applied to the SAME
    // articulated skeleton — the storyboard gap was never structure,
    // it was bolts-per-square-metre. Everything parents to bodyGroup
    // so it bobs and turns with the body.
    {
      // Corner bolts — six per front/back face edge region.
      const boltGeom = new THREE.CylinderGeometry(0.014, 0.014, 0.02, 6);
      for (const bz of [FRONT_Z, -FRONT_Z]) {
        for (const [bx, by] of [[-0.15, 0.50], [0.15, 0.50],
                                 [-0.19, 0.30], [0.19, 0.30],
                                 [-0.22, 0.10], [0.22, 0.10]]) {
          const bolt = new THREE.Mesh(boltGeom, boltMat);
          bolt.rotation.x = Math.PI / 2;
          bolt.position.set(bx, by, bz + Math.sign(bz) * 0.005);
          bodyGroup.add(bolt);
        }
      }
      // Eye visor recess — dark plate behind the eye region with a
      // raised rim, so the eyes sit IN something instead of ON it.
      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.30, 0.13, 0.015), veryDarkMat
      );
      visor.position.set(0, 0.435, FRONT_Z + 0.002);
      bodyGroup.add(visor);
      const visorRim = new THREE.Mesh(
        new THREE.BoxGeometry(0.33, 0.16, 0.012), darkMat
      );
      visorRim.position.set(0, 0.435, FRONT_Z - 0.004);
      bodyGroup.add(visorRim);
      // Antenna — thin mast with accent tip, offset on the top inset.
      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.008, 0.34, 5), darkMat
      );
      mast.position.set(0.12, 0.78, -0.06);
      bodyGroup.add(mast);
      const mastTip = new THREE.Mesh(
        new THREE.SphereGeometry(0.02, 6, 5), eyeMat
      );
      mastTip.position.set(0.12, 0.96, -0.06);
      bodyGroup.add(mastTip);
      // Back tank — horizontal cylinder with end caps and a strap.
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 0.30, 8), accentMat
      );
      tank.rotation.z = Math.PI / 2;
      tank.position.set(0, 0.42, -FRONT_Z - 0.075);
      bodyGroup.add(tank);
      for (const cx of [-0.155, 0.155]) {
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.085, 0.03, 8), darkMat
        );
        cap.rotation.z = Math.PI / 2;
        cap.position.set(cx, 0.42, -FRONT_Z - 0.075);
        bodyGroup.add(cap);
      }
      const strap = new THREE.Mesh(
        new THREE.BoxGeometry(0.035, 0.19, 0.02), darkMat
      );
      strap.position.set(0, 0.42, -FRONT_Z - 0.005);
      bodyGroup.add(strap);
      // Side vent grille — three slats on the right flank.
      for (let sv = 0; sv < 3; sv++) {
        const slat = new THREE.Mesh(
          new THREE.BoxGeometry(0.012, 0.028, 0.16), veryDarkMat
        );
        slat.position.set(0.225, 0.40 - sv * 0.055, 0.02);
        bodyGroup.add(slat);
      }
      // Front edge trim — two accent strips down the tapering edges.
      for (const tx of [-1, 1]) {
        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(0.022, 0.52, 0.022), accentMat
        );
        trim.position.set(tx * 0.205, 0.30, FRONT_Z - 0.03);
        trim.rotation.z = tx * -0.115;   // follow the body taper
        bodyGroup.add(trim);
      }
    }

    g.userData = { bodyGroup, legPivots, shinAssemblies, footPivots, toeDropPivots, armPivots, elbowPivots, fingerPivots };
    return g;
  }

  // Three robots. Indexed for the emergence cinematic (which animates them
  // through the hatch one at a time) and then they wander the crater
  // independently. `robot` and `robotState` aliases preserve back-compat
  // with collision and gameplay code that referenced a single bot.
  const robots = [];
  const robotStates = [];
  // Final wander home positions — fanned out forward of the ramp
  // endpoint and clear of the crate drop pile (which sits to the left
  // of the ramp foot). Player's gameplay-ready position is (8, _, 12).
  const robotHomePositions = [
    new THREE.Vector3(3,  -CRATER_DEPTH, 8),    // R0 — far front-left, past crates
    new THREE.Vector3(12, -CRATER_DEPTH, 8),    // R1 — front-right
    new THREE.Vector3(8,  -CRATER_DEPTH, 9.5),  // R2 — straight ahead-centre
  ];
  // Per-robot identity: number badge + accent colour. Indices match
  // robots[]/robotStates[] (so unit "1" is robots[0], unit "2" is
  // robots[1], unit "3" is robots[2]).
  const robotConfigs = [
    { number: 1, letter: 'P', color: 0x3498db, tool: 'drill-saw'      },   // unit 1 — P-03 blue
    { number: 2, letter: 'L', color: 0xe8c850, tool: 'single-gripper' },   // unit 2 — L-07 yellow
    { number: 3, letter: 'M', color: 0xe74c3c, tool: 'double-claw'    },   // unit 3 — M-08 red
  ];
  for (let i = 0; i < 3; i++) {
    const cfg = robotConfigs[i];
    const r = buildRobot(cfg.color, cfg.letter, cfg.tool);
    // Spawn at home position, visible from frame 0. The cinematic
    // unveil-from-cargo-bay sequence is deprecated.
    const home = robotHomePositions[i];
    const homeY = shackletonScene.getGroundY(home.x, home.z) + 0.5;
    r.position.set(home.x, homeY, home.z);
    r.visible = true;
    scene.add(r);
    robots.push(r);
    robotStates.push({
      state: 'idle',
      pos: new THREE.Vector3(home.x, homeY, home.z),
      heading: 0,
      target: null,
      stateTimer: 2 + Math.random() * 3,
      walkPhase: Math.random() * Math.PI * 2,
      manipPhase: 0,
      home: robotHomePositions[i],
      number: cfg.number,
    });
  }
  // Aliases for legacy single-bot references
  const robot = robots[0];
  const robotState = robotStates[0];

