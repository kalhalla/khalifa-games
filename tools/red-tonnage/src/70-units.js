var V2 = (x = 0, y = 0, z = 0) => new Vector3(x, y, z),
  UP = V2(0, 1, 0),
  SUIT = [0.86, 0.85, 0.82],
  FOLD = [0.5, 0.49, 0.49],
  BAND = [0.9, 0.42, 0.14],
  DARK2 = [0.03, 0.03, 0.04],
  GREY2 = [0.2, 0.2, 0.23],
  METAL2 = [0.42, 0.42, 0.45],
  GOLD = [0.95, 0.66, 0.17],
  SHINE = [1, 0.93, 0.68],
  PACK = [0.72, 0.71, 0.69],
  SOLE = [0.12, 0.12, 0.14],
  LAMP = [0.98, 0.97, 0.9],
  RED2 = [0.7, 0.05, 0.04],
  BLUE2 = [0.06, 0.25, 0.6],
  AMBER = [0.6, 0.4, 0.1],
  NRUN = 10,
  IDLE = 0,
  CROUCH = 1,
  AIM = 2,
  RUN = 3,
  PRONE = RUN + NRUN,
  THROW = PRONE + 1,
  THROWN = THROW + 1,
  DOWN = THROW + 2,
  DRAG = DOWN + 1,
  IDLE2 = DRAG + NRUN,
  CROUCH2 = IDLE2 + 1,
  AIM2 = IDLE2 + 2,
  PRONE2 = IDLE2 + 3,
  DOWN2 = IDLE2 + 4,
  DEAD = IDLE2 + 5,
  DEAD2 = IDLE2 + 6,
  IDLE3 = IDLE2 + 7,
  OTHER = {
    [IDLE]: [IDLE, IDLE2, IDLE3],
    [CROUCH]: [CROUCH, CROUCH2],
    [AIM]: [AIM, AIM2],
    [PRONE]: [PRONE, PRONE2],
    [DOWN]: [DOWN, DOWN2],
  },
  set2 = (J, o) => ({ ...J, ...o }),
  move2 = (J, f2) => Object.fromEntries(Object.entries(J).map(([k, p]) => [k, Array.isArray(p) ? f2(p, k) : p])),
  mirror = (J) =>
    Object.fromEntries(
      Object.entries(J).map(([k, [x, y, z]]) => [k.replace(/^(Left|Right)/, (m) => (m === 'Left' ? 'Right' : 'Left')), [-x, y, z]]),
    );
function allPoses({ idle, crouch, run: run2 }) {
  let lean = (J, k, from = 0.38) => move2(J, ([x, y, z], n) => (/Leg|Foot|Toe/.test(n) ? [x, y, z] : [x, y, z + (y - from) * k])),
    stand2 = set2(
      move2(mirror(idle), ([x, y, z], n) =>
        /Leg|Foot|Toe/.test(n)
          ? [x * (n.startsWith('Left') ? 1.25 : 1), y, z + (n.startsWith('Left') ? 0.06 : -0.03)]
          : [x - 0.02, y - 0.005, z],
      ),
      { hands: { R: [-0.13, 0.5, 0.13], L: [0.12, 0.66, 0.17] }, gun: { to: [0.75, 0.62, 0.2] }, look: [0.45, 0, 1] },
    ),
    stand3 = set2(
      move2(idle, ([x, y, z], n) =>
        /Leg|Foot|Toe/.test(n) ? [x * 1.15, y, z + (n.startsWith('Right') ? 0.07 : -0.02)] : [x + 0.015, y, z],
      ),
      { hands: { R: [-0.24, 0.42, 0.05], L: [0.17, 0.86, 0.13] }, gun: { to: [-0.15, -0.75, 0.65] }, look: [-0.35, 0, 1] },
    ),
    brace = set2(
      lean(
        move2(idle, ([x, y, z], n) =>
          /^Left(Leg|Foot|Toe)/.test(n)
            ? [x, y, z + (n === 'LeftLeg' ? 0.1 : 0.15)]
            : /^Right(Leg|Foot|Toe)/.test(n)
              ? [x * 1.1, y, z - (n === 'RightLeg' ? 0.05 : 0.17)]
              : [x, y - 0.03, z],
        ),
        0.28,
      ),
      { aim: 1 },
    ),
    flat = {
      Hips: [0, 0.1, -0.16],
      Spine1: [0, 0.12, -0.06],
      Spine2: [0, 0.15, 0.03],
      Neck: [0, 0.2, 0.12],
      Head: [0, 0.21, 0.17],
      Head_end: [0, 0.36, 0.3],
      LeftArm: [0.15, 0.17, 0.07],
      RightArm: [-0.15, 0.17, 0.06],
      LeftForeArm: [0.24, 0.06, 0.16],
      RightForeArm: [-0.24, 0.06, 0.14],
      LeftHand: [0.05, 0.13, 0.4],
      RightHand: [-0.06, 0.13, 0.24],
      LeftUpLeg: [0.07, 0.1, -0.19],
      LeftLeg: [0.17, 0.075, -0.36],
      LeftFoot: [0.24, 0.065, -0.52],
      LeftToeBase: [0.31, 0.03, -0.55],
      RightUpLeg: [-0.07, 0.1, -0.19],
      RightLeg: [-0.13, 0.075, -0.37],
      RightFoot: [-0.16, 0.065, -0.54],
      RightToeBase: [-0.24, 0.03, -0.57],
      hands: { R: [-0.06, 0.15, 0.25], L: [0.04, 0.15, 0.42] },
      gun: { to: [0.02, 0.02, 1] },
      look: [0, 0.05, 1],
    },
    flat2 = set2(flat, {
      LeftLeg: [0.25, 0.09, -0.16],
      LeftFoot: [0.22, 0.065, -0.33],
      LeftToeBase: [0.3, 0.03, -0.34],
      Hips: [0.02, 0.11, -0.16],
      RightLeg: [-0.09, 0.075, -0.38],
      RightFoot: [-0.07, 0.065, -0.55],
      RightToeBase: [0, 0.03, -0.58],
    }),
    stride = (J, k) =>
      move2(J, ([x, y, z], n) =>
        /^Left(Leg|Foot|Toe)/.test(n)
          ? [x * 1.1, y, z + (n === 'LeftLeg' ? 0.11 : 0.18) * k]
          : /^Right(Leg|Foot|Toe)/.test(n)
            ? [x * 1.25, y + (n === 'RightFoot' ? 0.03 : 0), z - (n === 'RightLeg' ? 0.04 : 0.2) * k]
            : [x, y - 0.035, z],
      ),
    twist = (J, k) => move2(J, ([x, y, z], n) => (/Arm|Hand/.test(n) ? [x, y, z + x * k] : [x, y, z])),
    wind2 = set2(twist(lean(stride(idle, 1), -0.42), 0.75), {
      hands: { R: [-0.34, 0.93, -0.42], L: [0.2, 0.74, 0.24] },
      gun: 'back',
      look: [0.15, 0.1, 1],
      ball: 1,
    }),
    threw = set2(twist(lean(stride(idle, 1.1), 0.62), -0.75), {
      hands: { R: [-0.02, 0.6, 0.5], L: [0.33, 0.55, -0.12] },
      gun: 'back',
      look: [0, -0.1, 1],
    }),
    sat5 = {
      Hips: [0, 0.1, -0.08],
      Spine1: [0.02, 0.2, -0.13],
      Spine2: [0.04, 0.27, -0.15],
      Neck: [0.07, 0.36, -0.16],
      Head: [0.07, 0.41, -0.13],
      Head_end: [0.05, 0.6, -0.02],
      LeftArm: [0.22, 0.3, -0.2],
      RightArm: [-0.09, 0.36, -0.13],
      LeftForeArm: [0.3, 0.18, -0.2],
      RightForeArm: [-0.18, 0.22, -0.05],
      LeftHand: [0.33, 0.05, -0.26],
      RightHand: [-0.02, 0.2, 0.03],
      LeftUpLeg: [0.07, 0.09, -0.02],
      LeftLeg: [0.17, 0.075, 0.17],
      LeftFoot: [0.24, 0.07, 0.35],
      LeftToeBase: [0.29, 0.15, 0.38],
      RightUpLeg: [-0.07, 0.09, -0.02],
      RightLeg: [-0.15, 0.25, 0.09],
      RightFoot: [-0.17, 0.075, 0.2],
      RightToeBase: [-0.21, 0.01, 0.29],
      hands: { L: [0.35, 0.05, -0.3], R: [0.03, 0.2, 0.02] },
      gun: { at: [-0.33, 0.035, 0.02], to: [0.25, 0, 1] },
      look: [-0.25, -0.35, 1],
    },
    curled = {
      Hips: [-0.02, 0.11, -0.12],
      Spine1: [0.02, 0.12, -0.02],
      Spine2: [0.06, 0.13, 0.06],
      Neck: [0.13, 0.15, 0.14],
      Head: [0.15, 0.15, 0.17],
      Head_end: [0.26, 0.2, 0.32],
      LeftArm: [0.17, 0.07, 0.02],
      RightArm: [0.03, 0.25, 0.12],
      LeftForeArm: [0.25, 0.06, 0.05],
      RightForeArm: [0.12, 0.2, 0.02],
      LeftHand: [0.2, 0.06, -0.03],
      RightHand: [0.14, 0.16, -0.04],
      LeftUpLeg: [0.02, 0.07, -0.15],
      LeftLeg: [0.2, 0.065, -0.17],
      LeftFoot: [0.12, 0.06, -0.33],
      LeftToeBase: [0.19, 0.04, -0.39],
      RightUpLeg: [-0.03, 0.15, -0.16],
      RightLeg: [0.15, 0.17, -0.24],
      RightFoot: [0.02, 0.1, -0.38],
      RightToeBase: [0.09, 0.07, -0.45],
      hands: { L: [0.21, 0.07, -0.05], R: [0.16, 0.17, -0.06] },
      gun: { at: [-0.24, 0.035, 0.12], to: [-0.3, 0, 1] },
      look: [0.8, 0.1, 0.5],
    },
    haul = run2.map((_, k) => {
      let J = run2[(NRUN * 2 - k) % NRUN],
        h = J.Hips;
      return set2(
        move2(J, ([x, y, z], n) => {
          if (!/Leg|Foot|Toe/.test(n)) {
            let up2 = idle[n];
            return [-up2[0], up2[1] - 0.075 + (h[1] - 0.4) * 0.5, -(up2[2] - (up2[1] - 0.38) * 0.55 - 0.02)];
          }
          return [-x * 1.25, y * 0.93, -(z * 0.62 + 0.03)];
        }),
        { hands: { R: [0.075, 0.31, -0.24], L: [-0.075, 0.31, -0.24] }, gun: 'back', look: [0, -0.25, -1] },
      );
    }),
    dead = set2(
      move2(idle, ([x, y, z], n) => [x * (/Leg$/.test(n) && !/Up/.test(n) ? 1.5 : /Foot|Toe/.test(n) ? 2.1 : 1), y, z - 0.02]),
      {
        LeftLeg: [0.2, 0.23, 0.1],
        LeftFoot: [0.13, 0.07, -0.04],
        LeftToeBase: [0.2, 0.03, -0.02],
        hands: { R: [-0.41, 0.83, -0.06], L: [0.36, 0.5, -0.07] },
        gun: { at: [-0.38, 0.3, -0.09], to: [0.35, 1, 0] },
        look: [0.3, 0, 1],
      },
    ),
    dead2 = set2(
      move2(idle, ([x, y, z], n) => [/Foot|Toe/.test(n) ? x * 1.3 + 0.05 : x, y, z - 0.02]),
      {
        RightLeg: [-0.26, 0.27, 0.06],
        RightFoot: [-0.2, 0.12, -0.05],
        RightToeBase: [-0.27, 0.08, 0],
        hands: { R: [-0.2, 0.98, -0.05], L: [0.05, 0.52, 0.16] },
        gun: { at: [0.3, 0.55, -0.09], to: [0.7, -0.8, 0] },
        look: [-0.5, 0, 1],
      },
    );
  return [
    idle,
    crouch,
    set2(idle, { aim: 1 }),
    ...run2.map((J) => set2(J, { run: 1 })),
    flat,
    wind2,
    threw,
    sat5,
    ...haul,
    stand2,
    set2(mirror(crouch), { hands: null }),
    brace,
    flat2,
    curled,
    dead,
    dead2,
    stand3,
  ];
}
function marineGeometries(poses, height = 1, level = 0) {
  let Z0 = level === 0,
    Z2 = level === 2,
    paint = (g, c) => {
      g = g.index ? g.toNonIndexed() : g;
      for (let k of Object.keys(g.attributes)) k !== 'position' && k !== 'normal' && g.deleteAttribute(k);
      let n = g.attributes.position.count,
        a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) a.set(typeof c == 'function' ? c(i, g.attributes.position) : c, i * 3);
      return (g.setAttribute('color', new BufferAttribute(a, 3)), g);
    },
    box = (w, h, d, c, x = 0, y = 0, z = 0) => paint(new BoxGeometry(w, h, d).translate(x, y, z), c),
    ball = (r2, c, sx = 1, sy = 1, sz = 1, a = 9, b = 7) => paint(new SphereGeometry(r2, a, b).scale(sx, sy, sz), c),
    frame = (p, x, y, z) => new Matrix4().makeBasis(x, y, z).setPosition(p),
    join = (a) => mergeGeometries(a.filter(Boolean));
  return allPoses(poses).map((J) => {
    let list2 = [],
      p = (n) => V2(...J[n]),
      add = (g2, m) => list2.push(m ? g2.applyMatrix4(m) : g2),
      limb = (a, b, rows, n = 8) => {
        level && (rows = Z2 ? [rows[0], rows[rows.length - 1]] : rows.filter((r2, i) => i === 0 || i === rows.length - 1 || r2[3]));
        let d = b.clone().sub(a);
        level && ((n = Z2 ? 3 : 5), (a = a.clone().addScaledVector(d, -0.1)), d.multiplyScalar(1.1));
        let L = d.length(),
          pts = rows.map(([t, r2]) => new Vector2(r2 * (Z2 ? 1.2 : 1), t * L)),
          g2 = new LatheGeometry(pts, n).toNonIndexed(),
          c = paint(g2, (i, P2) => {
            let j = Math.floor(i / 3) * 3,
              y = (P2.getY(j) + P2.getY(j + 1) + P2.getY(j + 2)) / 3 / L,
              q = rows[0][2];
            for (let r2 = 0; r2 < rows.length - 1; r2++) y >= rows[r2][0] - 0.001 && (q = rows[r2][2]);
            return q;
          });
        (c.applyMatrix4(new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(UP, d.normalize())).setPosition(a)),
          list2.push(c));
      },
      hips = p('Hips'),
      chest = p('Spine2'),
      neck = p('Neck'),
      spine = neck.clone().sub(hips).normalize(),
      across = p('LeftArm').sub(p('RightArm')).normalize(),
      front = V2().crossVectors(across, spine).normalize(),
      side = V2().crossVectors(spine, front).normalize(),
      body = (at) => frame(at, side, spine, front),
      torso = hips.clone().lerp(neck, 0.62);
    (Z2
      ? (add(box(0.24, 0.25, 0.2, SUIT), body(torso)), add(box(0.2, 0.13, 0.17, FOLD), body(hips)))
      : (add(ball(0.13, SUIT, 1.08, 1.02, 0.82, Z0 ? 10 : 7, Z0 ? 7 : 5), body(torso)),
        add(ball(0.115, SUIT, 1.06, 0.78, 0.86, Z0 ? 10 : 6, Z0 ? 6 : 4), body(hips.clone()))),
      Z0 &&
        (add(paint(new CylinderGeometry(0.112, 0.112, 0.035, 10, 1, !0), FOLD), body(hips.clone().lerp(neck, 0.27))),
        add(paint(new CylinderGeometry(0.118, 0.118, 0.02, 10, 1, !0), BAND), body(hips.clone().lerp(neck, 0.36)))),
      Z2 ||
        add(
          join([
            box(0.13, 0.085, 0.06, PACK, 0, -0.012, 0.115),
            Z0 && box(0.034, 0.022, 0.012, RED2, -0.036, 0.006, 0.148),
            Z0 && box(0.034, 0.022, 0.012, BLUE2, 0.008, 0.006, 0.148),
            Z0 && box(0.02, 0.022, 0.012, GOLD, 0.044, 0.006, 0.148),
            Z0 && box(0.1, 0.016, 0.012, DARK2, 0, -0.032, 0.148),
            Z0 && box(0.024, 0.2, 0.02, GREY2, 0.082, 0.03, 0.092),
            Z0 && box(0.024, 0.2, 0.02, GREY2, -0.082, 0.03, 0.092),
          ]),
          body(torso),
        ),
      Z0 &&
        add(
          join([
            box(0.05, 0.06, 0.045, GREY2, 0.1, 0.02, 0.07),
            box(0.05, 0.06, 0.045, GREY2, -0.1, 0.02, 0.07),
            box(0.06, 0.05, 0.04, PACK, 0.045, 0.02, 0.1),
          ]),
          body(hips),
        ),
      add(
        join(
          Z2
            ? [box(0.24, 0.27, 0.13, BAND, 0, 0.04, -0.16), box(0.25, 0.09, 0.15, BAND, 0, 0.2, -0.16)]
            : [
                box(0.23, 0.27, 0.115, PACK, 0, 0.04, -0.165),
                box(0.235, 0.075, 0.135, BAND, 0, 0.21, -0.158),
                Z0 && box(0.09, 0.02, 0.07, GREY2, -0.04, 0.253, -0.158),
                Z0 && box(0.04, 0.03, 0.04, METAL2, 0.07, 0.255, -0.158),
                box(0.16, 0.11, 0.014, BAND, 0, 0.09, -0.227),
                Z0 && box(0.15, 0.012, 0.014, GREY2, 0, -0.005, -0.227),
                Z0 && box(0.15, 0.012, 0.014, GREY2, 0, -0.03, -0.227),
                Z0 && box(0.15, 0.012, 0.014, GREY2, 0, -0.055, -0.227),
                Z0 && paint(new CylinderGeometry(0.03, 0.03, 0.22, 7).translate(0.128, 0.02, -0.165), METAL2),
                Z0 && paint(new CylinderGeometry(0.03, 0.03, 0.22, 7).translate(-0.128, 0.02, -0.165), METAL2),
                Z0 && paint(new CylinderGeometry(0.004, 0.006, 0.2, 4).translate(0.09, 0.34, -0.17), DARK2),
                Z0 && ball(0.012, RED2, 1, 1, 1, 5, 4).translate(0.09, 0.44, -0.17),
              ],
        ),
        body(torso),
      ));
    let hd = p('Head').lerp(p('Head_end'), 0.44),
      hf = J.look ? V2(...J.look) : front.clone();
    (J.look || (hf.y *= 0.25), hf.normalize());
    let hx = V2().crossVectors(UP, hf).normalize(),
      hy = V2().crossVectors(hf, hx),
      head = frame(hd, hx, hy, hf);
    if (
      (Z0 && add(paint(new CylinderGeometry(0.088, 0.096, 0.03, 12), METAL2), frame(neck.clone().addScaledVector(UP, 0.012), hx, hy, hf)),
      add(ball(Z2 ? 0.13 : 0.122, SUIT, 1, 1.04, 1, Z0 ? 12 : Z2 ? 5 : 8, Z0 ? 9 : Z2 ? 4 : 6), head.clone()),
      Z2)
    )
      add(box(0.17, 0.1, 0.05, GOLD, 0, 0, 0.1), head.clone());
    else {
      let visor = new SphereGeometry(0.118, Z0 ? 12 : 6, Z0 ? 8 : 3, Math.PI * 0.5 - 1.02, 2.04, 0.86, 1.12).scale(1.02, 1.04, 1.13);
      add(
        paint(visor.toNonIndexed(), (i, P2) => {
          let j = Math.floor(i / 3) * 3,
            y = (P2.getY(j) + P2.getY(j + 1) + P2.getY(j + 2)) / 3,
            x = (P2.getX(j) + P2.getX(j + 1) + P2.getX(j + 2)) / 3;
          return y > 0.028 && x > 0.012 && x < 0.07 ? SHINE : y < -0.03 ? AMBER : GOLD;
        }),
        head.clone(),
      );
    }
    (Z0 &&
      (add(paint(new TorusGeometry(0.1, 0.011, 4, 14).scale(1.02, 0.78, 1).translate(0, 0.004, 0.066), SUIT), head.clone()),
      add(
        join([
          box(0.035, 0.03, 0.05, GREY2, 0.118, 0.055, 0.03),
          box(0.035, 0.03, 0.05, GREY2, -0.118, 0.055, 0.03),
          box(0.026, 0.022, 0.012, LAMP, 0.118, 0.055, 0.06),
          box(0.026, 0.022, 0.012, LAMP, -0.118, 0.055, 0.06),
        ]),
        head.clone(),
      )),
      add(
        Z2
          ? box(0.085, 0.03, 0.2, BAND, 0, 0.125, -0.01)
          : paint(new CylinderGeometry(0.134, 0.134, 0.066, Z0 ? 14 : 6, 1, !1, 0.72, 2.5).rotateZ(Math.PI / 2), BAND),
        head.clone(),
      ));
    let A = p('RightArm').distanceTo(p('RightForeArm')) + p('RightForeArm').distanceTo(p('RightHand')),
      reach = 0.31,
      hands = J.hands,
      C2 = chest.clone(),
      up2 = J.aim ? 0.3 : J.run ? -0.02 : 0.02,
      grip = hands
        ? V2(...hands.R)
        : C2.clone()
            .addScaledVector(front, 0.42 * A)
            .addScaledVector(side, -0.24 * A)
            .addScaledVector(spine, (up2 - 0.12) * A),
      fore = hands
        ? V2(...hands.L)
        : C2.clone()
            .addScaledVector(front, 0.98 * A)
            .addScaledVector(side, (J.aim ? -0.06 : 0.12) * A)
            .addScaledVector(spine, (up2 + (J.aim ? 0.06 : J.run ? 0.12 : -0.1)) * A),
      arm = (n, target, sg) => {
        let S = p(n + 'Arm').addScaledVector(side, sg * 0.012),
          l1 = hands ? reach * 0.55 : p(n + 'Arm').distanceTo(p(n + 'ForeArm')),
          l2 = hands ? reach * 0.5 : p(n + 'ForeArm').distanceTo(p(n + 'Hand')) * 1.08,
          to = target.clone().sub(S),
          d = Math.min(to.length(), (l1 + l2) * 0.985),
          dir = to.normalize(),
          a = (l1 * l1 - l2 * l2 + d * d) / (2 * d),
          h = Math.sqrt(Math.max(0, l1 * l1 - a * a)),
          pole = UP.clone()
            .multiplyScalar(-0.8)
            .addScaledVector(side, sg * 0.6);
        pole.addScaledVector(dir, -pole.dot(dir)).normalize();
        let E = S.clone().addScaledVector(dir, a).addScaledVector(pole, h),
          H2 = S.clone().addScaledVector(dir, d),
          out2 = S.clone()
            .addScaledVector(side, sg * 0.012)
            .addScaledVector(spine, 0.014);
        return (
          Z2
            ? add(box(0.115, 0.1, 0.13, BAND), body(out2))
            : (add(ball(Z0 ? 0.078 : 0.092, BAND, 1, 0.92, 1.08, Z0 ? 9 : 6, Z0 ? 6 : 4), body(out2)),
              Z0 && add(box(0.03, 0.02, 0.1, SUIT, 0, 0.066, 0), body(out2))),
          limb(S, E, [
            [0, 0.05, SUIT, 1],
            [0.4, 0.054, BAND],
            [0.62, 0.054, SUIT],
            [0.82, 0.05, FOLD],
            [0.9, 0.043, FOLD],
            [1, 0.046, FOLD],
          ]),
          Z0 && add(ball(0.047, FOLD, 1, 1, 1, 7, 5).translate(E.x, E.y, E.z)),
          limb(E, H2, [
            [0, 0.044, SUIT],
            [0.14, 0.05, SUIT],
            [0.68, 0.045, METAL2, 1],
            [0.8, 0.047, METAL2],
            [0.84, 0.036, GREY2],
            [1, 0.034, GREY2],
          ]),
          Z2 || add((Z0 ? ball(0.041, GREY2, 1, 0.95, 1.15, 7, 5) : box(0.065, 0.065, 0.075, GREY2)).translate(H2.x, H2.y, H2.z)),
          H2
        );
      },
      gh = arm('Right', grip, -1),
      fh = arm('Left', fore, 1);
    {
      let at = gh,
        aim2 = fh.clone().sub(gh).normalize(),
        K2 = A,
        ax = null,
        G2 = J.gun;
      (hands && (K2 = 0.3),
        G2 === 'back'
          ? ((aim2 = side.clone().multiplyScalar(0.62).addScaledVector(spine, 0.78).normalize()),
            (at = torso.clone().addScaledVector(front, -0.255).addScaledVector(aim2, -0.13)),
            (ax = front.clone().multiplyScalar(-1)))
          : G2 && (G2.at && (at = V2(...G2.at)), (aim2 = V2(...G2.to).normalize()), G2.at && (ax = UP.clone())),
        (ax = ax
          ? ax.addScaledVector(aim2, -ax.dot(aim2)).normalize()
          : V2()
              .crossVectors(Math.abs(aim2.y) > 0.97 ? front : UP, aim2)
              .normalize()));
      let ay = V2().crossVectors(aim2, ax),
        b = (w, h, d, c, x, y, z) => box(w * K2, h * K2, d * K2, c, x * K2, y * K2, z * K2);
      if (
        (add(
          join(
            Z2
              ? [b(0.2, 0.3, 1.25, GREY2, 0, 0.04, 0.02), b(0.13, 0.13, 1.1, DARK2, 0, 0.09, 1.2)]
              : Z0
                ? [
                    b(0.17, 0.27, 0.85, GREY2, 0, 0.05, 0.22),
                    b(0.13, 0.25, 0.45, DARK2, 0, 0, -0.42),
                    b(0.1, 0.1, 1, METAL2, 0, 0.09, 1.1),
                    b(0.16, 0.16, 0.26, DARK2, 0, 0.09, 1.66),
                    b(0.11, 0.36, 0.17, DARK2, 0, -0.24, 0.34),
                    b(0.1, 0.13, 0.42, DARK2, 0, 0.27, 0.14),
                    b(0.18, 0.05, 0.36, BAND, 0, 0.12, 0.3),
                    b(0.05, 0.05, 0.06, BLUE2, 0, 0.27, 0.37),
                  ]
                : [
                    b(0.18, 0.27, 1.2, GREY2, 0, 0.05, 0.05),
                    b(0.12, 0.12, 1.15, DARK2, 0, 0.09, 1.2),
                    b(0.11, 0.36, 0.17, DARK2, 0, -0.24, 0.34),
                  ],
          ),
          frame(at, ax, ay, aim2),
        ),
        !Z2)
      ) {
        let r2 = J.ball ? 0.055 : 5e-4;
        add(
          (Z0 ? ball(r2, DARK2, 1, 1.25, 1, 7, 5) : box(r2 * 1.7, r2 * 2.1, r2 * 1.7, DARK2)).translate(
            gh.x,
            gh.y + (J.ball ? 0.045 : 0),
            gh.z,
          ),
        );
      }
    }
    for (let n of ['Left', 'Right']) {
      let U = p(n + 'UpLeg'),
        K2 = p(n + 'Leg'),
        Fo = p(n + 'Foot'),
        To = p(n + 'ToeBase');
      (limb(U, K2, [
        [-0.08, 0.066, SUIT],
        [0.18, 0.077, SUIT, 1],
        [0.5, 0.073, BAND],
        [0.62, 0.071, SUIT],
        [0.84, 0.06, FOLD],
        [0.92, 0.053, FOLD],
        [1, 0.056, FOLD],
      ]),
        Z0 &&
          (add(ball(0.06, SUIT, 1, 1, 1.05, 8, 5).translate(K2.x, K2.y, K2.z + 0.008)),
          add(
            box(0.03, 0.07, 0.06, GREY2, (n === 'Left' ? 1 : -1) * 0.075, 0, 0).applyMatrix4(
              frame(U.clone().lerp(K2, 0.45), side, spine, front),
            ),
          )),
        limb(K2, Fo, [
          [0, 0.054, FOLD],
          [0.12, 0.063, SUIT, 1],
          [0.62, 0.06, FOLD],
          [0.7, 0.066, SUIT],
          [1, 0.062, SUIT],
        ]));
      let f2 = To.clone().sub(Fo),
        flat = V2(f2.x, 0, f2.z).normalize(),
        tilt = Math.min(1.1, Math.max(-1.1, Math.atan2(f2.y + 0.055, Math.hypot(f2.x, f2.z)))),
        fz = flat.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(UP, Math.sin(tilt)).normalize(),
        fx2 = V2().crossVectors(UP, fz).normalize(),
        fy2 = V2().crossVectors(fz, fx2);
      add(
        join([
          !Z2 && box(0.098, 0.056, 0.12, SUIT, 0, 0.002, -0.008),
          Z0 && ball(0.052, SUIT, 0.98, 0.66, 1.35, 8, 5).translate(0, -0.004, 0.062),
          box(0.112, Z2 ? 0.05 : 0.026, 0.215, SOLE, 0, Z2 ? -0.02 : -0.04, 0.024),
          Z0 && box(0.1, 0.02, 0.02, BAND, 0, 0.034, 0.03),
        ]),
        frame(Fo.clone().addScaledVector(UP, -0.004), fx2, fy2, fz),
      );
    }
    let g = mergeGeometries(list2);
    return (g.scale(height, height, height), g);
  });
}
var HEAD = `
 uniform highp usampler2D poseMap;uniform vec2 poseInfo; // corners in a pose, metres in one step of the numbers
 attribute vec4 m0,m1,m2,tone,act; // three rows of the matrix; team colour and hit flash; two poses, how far between, a number of his own
 void corner(int id,out vec3 p,out vec3 n){uvec2 q=texelFetch(poseMap,ivec2(id&1023,id>>10),0).rg;p=(vec3(q.x&65535u,q.x>>16,q.y&65535u)-32768.)*poseInfo.y;
 vec2 o=vec2(q.y>>16&255u,q.y>>24)/127.-1.;n=vec3(o,1.-abs(o.x)-abs(o.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x<0.?-1.:1.,n.y<0.?-1.:1.);n=normalize(n);}
`,
  BODY = `
 {int v=int(position.x),nv=int(poseInfo.x);corner(int(act.x)*nv+v,pos,nor);
 if(act.z>0.){vec3 p2,n2;corner(int(act.y)*nv+v,p2,n2);pos=mix(pos,p2,act.z);nor=mix(nor,n2,act.z);}
 mm=transpose(mat4(m0,m1,m2,vec4(0.,0.,0.,1.)));flashI=tone.a;
 bool gone=tone.r+tone.g+tone.b<.6;
 if(color.r<0.)lin=tone.rgb*(gone?.6:1.);
 else if(gone)lin=lin*.2+vec3(.012,.008,.008); // scorched
 else{lin*=mix(vec3(1.),vec3(.8,.72,.62),act.w*.45);lin=mix(lin,lin*.35+tone.rgb*.4,FARTINT*step(.5,lin.b));lin=mix(vec3(.56,.3,.15)*min(1.,lin.r+.25),lin,smoothstep(-.1,.75,pos.y+act.w*.25));}
 }`,
  SHIFT = 0.22;
function createMarines(world, mat, poses, { max: max14 = 320, height = 3, paper } = {}) {
  let STEP2 = ((2 * height) / 65535) * 1.6,
    SIZE2 = 20,
    levels = [0, 1, 2].map((level) => {
      let G2 = marineGeometries(poses, height, level),
        n = G2[0].attributes.position.count,
        F3 = G2.map((g) => [g.attributes.position.array, g.attributes.normal.array]),
        col = G2[0].attributes.color.array,
        seen2 = new Map(),
        keep = [],
        ix2 = [];
      for (let v = 0; v < n; v++) {
        let key = col[v * 3] + ',' + col[v * 3 + 1];
        for (let f2 of [0, 1, RUN + 3, PRONE, DOWN]) {
          let [p, m] = F3[f2];
          for (let c2 = 0; c2 < 3; c2++) key += ',' + Math.round(p[v * 3 + c2] * 2e3) + ',' + Math.round(m[v * 3 + c2] * 40);
        }
        let k = seen2.get(key);
        (k == null && (seen2.set(key, (k = keep.length)), keep.push(v)), ix2.push(k));
      }
      let nv = keep.length,
        rows = Math.ceil((nv * F3.length) / 1024),
        data = new Uint32Array(rows * 2048),
        byte = (x) => Math.min(254, Math.max(0, Math.round(x * 127 + 127)));
      F3.forEach(([p, m], f2) =>
        keep.forEach((v, k) => {
          let o = (f2 * nv + k) * 2,
            P2 = (c2) => Math.min(65535, Math.max(0, Math.round(p[v * 3 + c2] / STEP2) + 32768)),
            x = m[v * 3],
            y = m[v * 3 + 1],
            z = m[v * 3 + 2],
            l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1,
            a = x / l,
            b = y / l;
          if (z < 0) {
            let q = (1 - Math.abs(b)) * (a < 0 ? -1 : 1);
            ((b = (1 - Math.abs(a)) * (b < 0 ? -1 : 1)), (a = q));
          }
          ((data[o] = (P2(0) | (P2(1) << 16)) >>> 0), (data[o + 1] = (P2(2) | (byte(a) << 16) | (byte(b) << 24)) >>> 0));
        }),
      );
      let tex = new DataTexture(data, 1024, rows, RGIntegerFormat, UnsignedIntType);
      ((tex.internalFormat = 'RG32UI'), (tex.minFilter = tex.magFilter = NearestFilter), (tex.needsUpdate = !0));
      let id = new Float32Array(nv * 3),
        c = new Float32Array(nv * 3);
      return (
        keep.forEach((v, k) => {
          id[k * 3] = k;
          let band = Math.abs(col[v * 3] - BAND[0]) < 1e-4 && Math.abs(col[v * 3 + 1] - BAND[1]) < 1e-4;
          c.set(band ? [-1, 0, 0] : [col[v * 3], col[v * 3 + 1], col[v * 3 + 2]], k * 3);
        }),
        {
          tris: n / 3,
          id: new BufferAttribute(id, 3),
          col: new BufferAttribute(c, 3),
          ix: new BufferAttribute(new Uint16Array(ix2), 1),
          mat: paper.paintWith({
            head: HEAD,
            body: BODY,
            uniforms: { poseMap: { value: tex }, poseInfo: { value: new Vector2(nv, STEP2) } },
            defines: { UNIT: 1, FARTINT: ['.0', '.12', '.5'][level] },
          }),
        }
      );
    }),
    crowd = (L, name) => {
      let g = new InstancedBufferGeometry(),
        buf = new InstancedInterleavedBuffer(new Float32Array(max14 * SIZE2), SIZE2);
      (buf.setUsage(DynamicDrawUsage),
        g.setAttribute('position', L.id),
        g.setAttribute('color', L.col),
        g.setIndex(L.ix),
        ['m0', 'm1', 'm2', 'tone', 'act'].forEach((k, i) => g.setAttribute(k, new InterleavedBufferAttribute(buf, 4, i * 4))),
        (g.instanceCount = 0));
      let mesh = new Mesh(g, L.mat);
      return ((mesh.name = name), (mesh.frustumCulled = !1), (mesh.matrixAutoUpdate = !1), world.add(mesh), { mesh, g, buf, n: 0 });
    },
    seen = levels.map((L, i) => crowd(L, 'Marines_' + i)),
    cast = crowd(levels[2], 'Marines_shadow');
  (paper.hook(cast.mesh), cast.mesh.layers.set(2));
  let was = new Map(),
    all = [...seen, cast],
    t = null;
  return {
    height,
    frames: seen,
    tris: levels.map((L) => L.tris),
    begin(now = null) {
      ((now == null || (t != null && now < t)) && was.clear(), (t = now));
      for (let l of all) l.n = 0;
    },
    put(M, frame, r2, g, b, flash, dist = 0, id = null) {
      let e = M.elements,
        own = id ?? Math.floor(e[12] / 3) * 31 + Math.floor(e[14] / 3) * 17,
        h = Math.sin(own * 127.1 + 311.7) * 43758.5453,
        luck = h - Math.floor(h),
        A = Math.floor(frame),
        B = A,
        k = frame - A,
        o = OTHER[A];
      r2 + g + b < 0.6 ? ((A = B = luck < 0.5 ? DEAD : DEAD2), (k = 0)) : o && (A = B = o[Math.floor(luck * o.length)]);
      let cycle = A >= RUN && A < RUN + NRUN ? RUN : A >= DRAG && A < DRAG + NRUN ? DRAG : -1;
      if ((cycle >= 0 ? (B = cycle + ((A - cycle + 1) % NRUN)) : (k = 0), id != null && t != null)) {
        let kind = cycle >= 0 ? cycle : A,
          w = was.get(id);
        (w || was.set(id, (w = { kind, from: A, t: -9, last: A })),
          w.kind !== kind && ((w.from = w.last), (w.kind = kind), (w.t = t)),
          (w.last = A));
        let q = (t - w.t) / SHIFT;
        q < 1 && ((B = A), (A = w.from), (k = Math.max(0, q * q * (3 - 2 * q))));
      }
      let l = seen[dist < 55 ? 0 : dist < 150 ? 1 : 2];
      for (let c of l === cast ? [l] : [l, cast]) {
        if (c.n >= max14) continue;
        let a = c.buf.array,
          i = c.n++ * SIZE2;
        ((a[i] = e[0]),
          (a[i + 1] = e[4]),
          (a[i + 2] = e[8]),
          (a[i + 3] = e[12]),
          (a[i + 4] = e[1]),
          (a[i + 5] = e[5]),
          (a[i + 6] = e[9]),
          (a[i + 7] = e[13]),
          (a[i + 8] = e[2]),
          (a[i + 9] = e[6]),
          (a[i + 10] = e[10]),
          (a[i + 11] = e[14]),
          (a[i + 12] = r2),
          (a[i + 13] = g),
          (a[i + 14] = b),
          (a[i + 15] = flash),
          (a[i + 16] = A),
          (a[i + 17] = B),
          (a[i + 18] = k),
          (a[i + 19] = luck));
      }
    },
    end() {
      for (let l of all) ((l.g.instanceCount = l.n), (l.mesh.visible = l.n > 0), l.n && (l.buf.needsUpdate = !0));
    },
  };
}
var { sin: sin10, cos: cos10, min: min11, max: max11, floor: floor7, abs: abs8, sqrt: sqrt6, hypot: hypot8, ceil: ceil2, PI: PI9 } = Math,
  ACCENT = new Set([6, 9, 10, 11, 12, 13, 14, 15]),
  CREAM2 = new Set([2, 5]),
  PAINT = [
    { accent: [0.05, 0.5, 0.43], cream: null },
    { accent: [0.72, 0.055, 0.03], cream: 0.74 },
  ],
  PLAIN = 0,
  TEAM = 1,
  CRM = 2,
  LIT2 = 3,
  DIGIT = 8,
  TAN3 = [0.4, 0.27, 0.13],
  CANVAS = [0.23, 0.2, 0.12],
  STEEL2 = [0.17, 0.17, 0.18],
  BLACK = [0.012, 0.012, 0.018],
  LAMP2 = [1, 0.72, 0.3],
  GLASS = [0.25, 0.9, 1],
  WHITE2 = [0.82, 0.76, 0.62];
var DUST2 = [0.56, 0.3, 0.15],
  BARS = [
    [0, 0.92, 1, 0.24],
    [0.4, 0.47, 0.24, 0.8],
    [0.4, -0.47, 0.24, 0.8],
    [0, -0.92, 1, 0.24],
    [-0.4, -0.47, 0.24, 0.8],
    [-0.4, 0.47, 0.24, 0.8],
    [0, 0, 0.8, 0.24],
  ],
  LITBARS = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111],
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len = (a) => hypot8(a[0], a[1], a[2]),
  unit = (a) => {
    let l = len(a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  along = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k],
  smooth3 = (a, b, x) => ((x = min11(1, max11(0, (x - a) / (b - a)))), x * x * (3 - 2 * x));
function halve(P2, F3) {
  let cnt = P2.map(() => 0);
  for (let f2 of F3) for (let q of f2) cnt[q]++;
  let hub = cnt.map((c, q) => (c === F3.length / 4 ? q : -1)).filter((q) => q >= 0);
  if (hub.length !== 2) return null;
  let to = P2.map((_, q) => q),
    near2 = (a, b2) => hypot8(...sub(P2[a], P2[b2])),
    rings = hub.map((h) => {
      let nx = new Map();
      for (let f2 of F3) {
        let j = f2.indexOf(h);
        j >= 0 && nx.set(f2[(j + 1) % 3], f2[(j + 2) % 3]);
      }
      let R = [],
        q = [...nx.keys()][0];
      for (; q != null && !R.includes(q);) (R.push(q), (q = nx.get(q)));
      return R;
    }),
    n = rings[0].length;
  if (n < 8 || n % 2 || rings[1].length !== n) return null;
  let joined = (a, b2) => F3.filter((f2) => f2.includes(a) && f2.includes(b2)).length,
    s = 0,
    b = 1e9;
  rings[1].forEach((q, j) => {
    let d = near2(q, rings[0][0]);
    joined(q, rings[0][0]) && d < b && ((b = d), (s = j));
  });
  for (let j = 1; j < n; j += 2)
    ((to[rings[0][j]] = rings[0][j - 1]), (to[rings[1][(s - j + n * 2) % n]] = rings[1][(s - j + 1 + n * 2) % n]));
  return F3.map((f2) => f2.map((q) => to[q])).filter((f2) => f2[0] !== f2[1] && f2[1] !== f2[2] && f2[0] !== f2[2]);
}
function simplify(P2, F3, want) {
  F3 = F3.map((f2) => f2.slice());
  let Q = P2.map(() => new Float64Array(10));
  for (let f2 of F3) {
    let n = cross(sub(P2[f2[1]], P2[f2[0]]), sub(P2[f2[2]], P2[f2[0]])),
      A = len(n);
    if (A < 1e-12) continue;
    let [a, b, c] = n.map((v) => v / A),
      d = -dot([a, b, c], P2[f2[0]]),
      q = [a * a, a * b, a * c, a * d, b * b, b * c, b * d, c * c, c * d, d * d];
    for (let i of f2) for (let k = 0; k < 10; k++) Q[i][k] += q[k] * A;
  }
  let err = (q, p) => {
    let [x, y, z] = p;
    return (
      q[0] * x * x +
      2 * q[1] * x * y +
      2 * q[2] * x * z +
      2 * q[3] * x +
      q[4] * y * y +
      2 * q[5] * y * z +
      2 * q[6] * y +
      q[7] * z * z +
      2 * q[8] * z +
      q[9]
    );
  };
  for (; F3.length > want;) {
    let best = 1e9,
      bi = -1,
      bj = -1,
      s = new Float64Array(10);
    for (let f2 of F3)
      for (let e = 0; e < 3; e++) {
        let i = f2[e],
          j = f2[(e + 1) % 3];
        for (let k = 0; k < 10; k++) s[k] = Q[i][k] + Q[j][k];
        let L = len(sub(P2[i], P2[j])) * 1e-5,
          c = err(s, P2[j]) + L;
        (c < best && ((best = c), (bi = i), (bj = j)), (c = err(s, P2[i]) + L), c < best && ((best = c), (bi = j), (bj = i)));
      }
    if (bi < 0) break;
    for (let k = 0; k < 10; k++) Q[bj][k] += Q[bi][k];
    F3 = F3.map((f2) => f2.map((i) => (i === bi ? bj : i))).filter((f2) => f2[0] !== f2[1] && f2[1] !== f2[2] && f2[0] !== f2[2]);
  }
  return F3;
}
function openFleet(pack, buffer2) {
  let anim = new Map(),
    models = new Map(),
    cache = new Map(),
    qa = new Quaternion(),
    qb = new Quaternion(),
    pa = new Vector3(),
    pb = new Vector3(),
    sc = new Vector3(),
    qy = new Quaternion(),
    Y = new Vector3(0, 1, 0),
    part = (i, k, clip, ph, yaw, out2) => {
      let U = pack.units[i],
        n = U.parts.length,
        A = anim.get(i);
      A || anim.set(i, (A = new Int16Array(buffer2, U.mv, (1 + pack.NM + pack.NA) * n * 7)));
      let N2 = clip === 1 ? pack.NM : pack.NA,
        s = clip === 1 ? 1 : 1 + pack.NM,
        f2 = (((ph % 1) + 1) % 1) * N2,
        f0 = clip ? s + (floor7(f2) % N2) : 0,
        f1 = clip ? s + ((floor7(f2) + 1) % N2) : 0,
        t = clip ? f2 - floor7(f2) : 0,
        o = (f0 * n + k) * 7,
        w = (f1 * n + k) * 7;
      if (
        (qa.set(A[o], A[o + 1], A[o + 2], A[o + 3]).normalize(),
        pa.set(A[o + 4], A[o + 5], A[o + 6]).multiplyScalar(U.mp),
        t > 0 &&
          (qb.set(A[w], A[w + 1], A[w + 2], A[w + 3]).normalize(),
          qa.slerp(qb, t),
          pb.set(A[w + 4], A[w + 5], A[w + 6]).multiplyScalar(U.mp),
          pa.lerp(pb, t)),
        yaw && U.under[k] && U.ap)
      ) {
        (qy.setFromAxisAngle(Y, yaw), qa.premultiply(qy));
        let x = pa.x - U.ap[0],
          z = pa.z - U.ap[2],
          c = cos10(yaw),
          q = sin10(yaw);
        ((pa.x = U.ap[0] + x * c + z * q), (pa.z = U.ap[2] - x * q + z * c));
      }
      return out2.compose(pa, qa, sc.setScalar(U.ps[k]));
    },
    model = (i) => {
      if (models.has(i)) return models.get(i);
      let U = pack.units[i],
        air = /Drones|Aerostats/.test(U.type),
        pos = new Int16Array(buffer2, U.pos, U.nv * 3),
        meta = new Uint8Array(buffer2, U.meta, U.nv * 2),
        ix2 = new Uint16Array(buffer2, U.idx, U.ni),
        rest = U.parts.map((_, k) => part(i, k, 0, 0, 0, new Matrix4())),
        inv2 = rest.map((m) => m.clone().invert()),
        v = new Vector3(),
        to = (m, p) => (v.set(p[0], p[1], p[2]).applyMatrix4(m), [v.x, v.y, v.z]),
        sd = i * 7919 + 13,
        rnd2 = () => (sd = (Math.imul(1664525, sd) + 1013904223) >>> 0) / 4294967296,
        pick2 = (a) => a[floor7(rnd2() * a.length)],
        par = [],
        find = (a) => {
          for (; par[a] !== a;) a = par[a] = par[par[a]];
          return a;
        },
        seen = new Map();
      for (let a = 0; a < U.nv; a++) {
        let key = meta[a * 2] + ':' + pos[a * 3] + ',' + pos[a * 3 + 1] + ',' + pos[a * 3 + 2];
        seen.has(key) ? (par[a] = seen.get(key)) : (seen.set(key, a), (par[a] = a));
      }
      let weld = par.slice();
      for (let a = 0; a < U.ni; a += 3) {
        let r2 = find(ix2[a]);
        ((par[find(ix2[a + 1])] = r2), (par[find(ix2[a + 2])] = r2));
      }
      let solids = new Map();
      for (let a = 0; a < U.ni; a += 3) {
        let r2 = find(ix2[a]);
        solids.has(r2) || solids.set(r2, { k: meta[ix2[a] * 2], P: [], F: [], C: [], at: new Map() });
        let S2 = solids.get(r2),
          f2 = [];
        for (let e = 0; e < 3; e++) {
          let w = weld[ix2[a + e]];
          (S2.at.has(w) ||
            (S2.at.set(w, S2.P.length), S2.P.push(to(rest[S2.k], [pos[w * 3] * U.q, pos[w * 3 + 1] * U.q, pos[w * 3 + 2] * U.q]))),
            f2.push(S2.at.get(w)));
        }
        (S2.F.push(f2), S2.C.push(meta[ix2[a] * 2 + 1]));
      }
      let S = [...solids.values()];
      for (let s of S) {
        ((s.lo = [0, 1, 2].map((a) => min11(...s.P.map((p) => p[a])))), (s.hi = [0, 1, 2].map((a) => max11(...s.P.map((p) => p[a])))));
        let d = sub(s.hi, s.lo);
        s.size = d[0] * d[1] + d[1] * d[2] + d[0] * d[2];
      }
      let G2 = 0.3,
        X0 = U.lo[0] - 1,
        Z0 = U.lo[2] - 1,
        W = ceil2((U.hi[0] + 1 - X0) / G2),
        D2 = ceil2((U.hi[2] + 1 - Z0) / G2),
        H2 = new Float32Array(W * D2);
      for (let s of S)
        for (let f2 of s.F) {
          let a = s.P[f2[0]],
            b = s.P[f2[1]],
            c = s.P[f2[2]],
            bx = b[0] - a[0],
            by = b[1] - a[1],
            bz = b[2] - a[2],
            cx2 = c[0] - a[0],
            cy2 = c[1] - a[1],
            cz = c[2] - a[2];
          if (bz * cx2 - bx * cz <= 1e-4) continue;
          let n = min11(24, 1 + ceil2((max11(hypot8(bx, bz), hypot8(cx2, cz)) / G2) * 1.5));
          for (let u = 0; u <= n; u++)
            for (let w = 0; w <= n - u; w++) {
              let y = a[1] + (by * u + cy2 * w) / n,
                j = floor7((a[2] + (bz * u + cz * w) / n - Z0) / G2) * W + floor7((a[0] + (bx * u + cx2 * w) / n - X0) / G2);
              y > H2[j] && (H2[j] = y);
            }
        }
      let shut = (p, n) => {
          let o = 0;
          for (let a = 0; a < 8; a++) {
            let x = floor7((p[0] + n[0] * 0.2 + cos10(a * 0.785) * 0.45 - X0) / G2),
              z = floor7((p[2] + n[2] * 0.2 + sin10(a * 0.785) * 0.45 - Z0) / G2);
            x >= 0 && z >= 0 && x < W && z < D2 && (o += min11(1, max11(0, (H2[z * W + x] - p[1] - 0.12) / 1.1)));
          }
          return (1 - (0.5 * o) / 8) * (n[1] < -0.5 ? 0.72 : 1);
        },
        grime = (p) => (air ? 0 : 0.62 * (1 - smooth3(0, 1.35, p[1]))),
        base3 = [],
        mid = [],
        far = [],
        near2 = [],
        tri = (out2, k, a, b, c, rgb, kind = PLAIN, shade = 1, flat = !1) => {
          let n = unit(cross(sub(b, a), sub(c, a))),
            q = [a, b, c];
          out2.push({
            k,
            p: q.flatMap((p) => to(inv2[k], p)),
            n: unit(sub(to(inv2[k], n), to(inv2[k], [0, 0, 0]))),
            rgb,
            kind,
            shade: q.map((p) => min11(1.55, shade * (flat ? 1 : shut(p, n)))),
            dust: q.map(grime),
          });
        },
        kindOf = (c) => (ACCENT.has(c) ? TEAM : CREAM2.has(c) ? CRM : PLAIN),
        rgbOf = (c) => pack.pal[c].map((x) => x / 255),
        solid = (out2, s, F3, C2) => F3.forEach((f2, j) => tri(out2, s.k, s.P[f2[0]], s.P[f2[1]], s.P[f2[2]], rgbOf(C2[j]), kindOf(C2[j])));
      for (let s of S) solid(base3, s, s.F, s.C);
      let order2 = S.slice().sort((a, b) => b.size - a.size);
      for (let [out2, cap, k, least] of [
        [mid, 1500, 0.45, 0.05],
        [far, 560, 0.3, 0.12],
      ])
        for (let s of order2) {
          if (s.size < least || out2.length >= cap) break;
          let F3 =
              s.F.length <= 12 || (s.F.length === 40 && s.size > (out2 === mid ? 3 : 5)) || (out2 === mid && s.size > 3)
                ? s.F
                : halve(s.P, s.F) || simplify(s.P, s.F, max11(12, ceil2(s.F.length * k))),
            vote = {};
          for (let c2 of s.C) vote[c2] = (vote[c2] || 0) + 1;
          let c = +Object.keys(vote).sort((a, b) => vote[b] - vote[a])[0];
          solid(out2, s, F3, F3 === s.F ? s.C : F3.map(() => c));
        }
      let hits = (p, d, reach) => {
          let t0 = 9;
          for (let s of S) {
            let ok = !0;
            for (let a = 0; a < 3 && ok; a++) {
              let q = p[a] + d[a] * 3;
              (max11(p[a], q) < s.lo[a] || min11(p[a], q) > s.hi[a]) && (ok = !1);
            }
            if (ok)
              for (let f2 of s.F) {
                let a = s.P[f2[0]],
                  e = sub(s.P[f2[1]], a),
                  g = sub(s.P[f2[2]], a),
                  h = cross(d, g),
                  q = dot(e, h);
                if (abs8(q) < 1e-9) continue;
                let r2 = sub(p, a),
                  u = dot(r2, h) / q;
                if (u < 0 || u > 1) continue;
                let w = cross(r2, e),
                  x = dot(d, w) / q;
                if (x < 0 || u + x > 1) continue;
                let t = dot(g, w) / q;
                t > 1e-4 && t < 3 && (t < reach || q < 0) && (t0 = min11(t0, t));
              }
          }
          return t0 < 9;
        },
        faces = [];
      for (let s of S) {
        if (s.F.length !== 12) continue;
        let N2 = s.F.map((f2) => unit(cross(sub(s.P[f2[1]], s.P[f2[0]]), sub(s.P[f2[2]], s.P[f2[0]])))),
          used = new Set();
        for (let a = 0; a < 12; a++)
          for (let b = a + 1; b < 12; b++) {
            if (used.has(a) || used.has(b) || dot(N2[a], N2[b]) < 0.9995) continue;
            let sh = s.F[a].filter((q) => s.F[b].includes(q));
            if (sh.length !== 2) continue;
            (used.add(a), used.add(b));
            let A = s.P[s.F[a].find((q) => !sh.includes(q))],
              B = s.P[s.F[b].find((q) => !sh.includes(q))],
              [c, d] = sh.map((q) => s.P[q]),
              n = N2[a],
              e1 = sub(c, A),
              e2 = sub(d, A),
              w1 = min11(len(e1), len(sub(B, d))),
              w2 = min11(len(e2), len(sub(B, c))),
              ref = n[1] > 0.7 ? [0, 0, -1] : [0, 1, 0],
              swap = abs8(dot(unit(e1), ref)) > abs8(dot(unit(e2), ref)),
              vv = unit(swap ? e1 : e2);
            dot(vv, ref) < 0 && (vv = vv.map((x) => -x));
            let u = unit(cross(n, vv));
            ((vv = cross(u, n)),
              faces.push({
                s,
                k: s.k,
                name: U.parts[s.k],
                n,
                u,
                v: vv,
                c: [0, 1, 2].map((q) => (A[q] + B[q] + c[q] + d[q]) / 4),
                w: swap ? w2 : w1,
                h: swap ? w1 : w2,
                col: s.C[a],
                took: [],
              }));
          }
      }
      for (let f2 of faces) f2.area = f2.w * f2.h;
      let spot2 = (f2, x, z) => {
          let o = along(along(f2.c, f2.u, x), f2.v, z),
            at = (a, b, c) => along(along(along(o, f2.u, a), f2.n, b), f2.v, c),
            rgb = rgbOf(f2.col),
            kd = kindOf(f2.col),
            outs = [near2],
            put = (a, b, c, col, kind, shade) => {
              for (let o2 of outs) tri(o2, f2.k, a, b, c, col, kind, shade, !0);
            },
            quad = (a, b, c, d, col, kind, shade) => {
              (dot(cross(sub(b, a), sub(c, a)), sub(a, o)) < 0, put(a, b, c, col, kind, shade), put(a, c, d, col, kind, shade));
            },
            S0 = {
              face: [rgb, kd],
              lod(n) {
                return ((outs = n === 2 ? [near2, mid, far] : n ? [near2, mid] : [near2]), S0);
              },
              flat(x2, y, z2, w, h, col, kind = PLAIN, shade = 1) {
                return (
                  quad(
                    at(x2 - w / 2, y, z2 + h / 2),
                    at(x2 + w / 2, y, z2 + h / 2),
                    at(x2 + w / 2, y, z2 - h / 2),
                    at(x2 - w / 2, y, z2 - h / 2),
                    col,
                    kind,
                    shade,
                  ),
                  S0
                );
              },
              box(x2, y, z2, w, t, h, col, kind = PLAIN, shade = 1, taper = 1) {
                let q = (a, b, c) => {
                  let m = b > 0 ? taper : 1;
                  return at(x2 + ((a * w) / 2) * m, y + ((b + 1) * t) / 2, z2 + ((c * h) / 2) * m);
                };
                return (
                  quad(q(-1, 1, 1), q(1, 1, 1), q(1, 1, -1), q(-1, 1, -1), col, kind, shade * 1.06),
                  quad(q(-1, -1, 1), q(1, -1, 1), q(1, 1, 1), q(-1, 1, 1), col, kind, shade * 0.95),
                  quad(q(1, -1, -1), q(-1, -1, -1), q(-1, 1, -1), q(1, 1, -1), col, kind, shade * 0.85),
                  quad(q(1, -1, 1), q(1, -1, -1), q(1, 1, -1), q(1, 1, 1), col, kind, shade * 0.9),
                  quad(q(-1, -1, -1), q(-1, -1, 1), q(-1, 1, 1), q(-1, 1, -1), col, kind, shade * 0.9),
                  S0
                );
              },
              rod(a, b, r2, col, sides = 6, kind = PLAIN, shade = 1, r22 = r2) {
                let A = at(...a),
                  B = at(...b),
                  d = unit(sub(B, A)),
                  x2 = unit(cross(d, abs8(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])),
                  y = cross(d, x2),
                  ring = (P2, r3) =>
                    Array.from({ length: sides }, (_, j) =>
                      along(along(P2, x2, cos10((j / sides) * 2 * PI9) * r3), y, sin10((j / sides) * 2 * PI9) * r3),
                    ),
                  R0 = ring(A, r2),
                  R1 = ring(B, r22);
                for (let j = 0; j < sides; j++) {
                  let m = (j + 1) % sides;
                  quad(R0[j], R0[m], R1[m], R1[j], col, kind, shade);
                }
                for (let j = 1; j < sides - 1; j++)
                  (put(R1[0], R1[j], R1[j + 1], col, kind, shade), put(R0[0], R0[j + 1], R0[j], col, kind, shade));
                return S0;
              },
            };
          return S0;
        },
        claim = (f2, x, z, w, h, t) => {
          if (
            abs8(x) + w / 2 > f2.w / 2 - 0.02 ||
            abs8(z) + h / 2 > f2.h / 2 - 0.02 ||
            f2.took.some((q) => abs8(q[0] - x) < (q[2] + w) / 2 + 0.03 && abs8(q[1] - z) < (q[3] + h) / 2 + 0.03)
          )
            return null;
          for (let [a, b] of [
            [0, 0],
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
            [0, 1],
            [0, -1],
          ])
            if (hits(along(along(along(f2.c, f2.u, x + a * w * 0.47), f2.v, z + b * h * 0.47), f2.n, 0.02), f2.n, t + 0.06)) return null;
          return (f2.took.push([x, z, w, h]), spot2(f2, x, z));
        },
        tryAt = (f2, w, h, t, n = 7) => {
          for (let j = 0; j < n; j++) {
            let s = claim(f2, (rnd2() - 0.5) * (f2.w - w - 0.08), (rnd2() - 0.5) * (f2.h - h - 0.08), w, h, t);
            if (s) return s;
          }
          return null;
        },
        Z = min11(1.25, max11(0.62, U.scale)),
        hatch = (f2) => {
          let q = 0.62 * Z,
            s = tryAt(f2, q + 0.08, q + 0.08, 0.2);
          return s
            ? (s
                .lod(1)
                .box(0, 0, 0, q + 0.06, 0.07, q + 0.06, ...s.face, 0.55)
                .box(0, 0.05, 0, q - 0.08, 0.1, q - 0.08, ...s.face, 1.12, 0.86),
              s
                .lod(0)
                .box(0, 0.14, -0.12 * Z, 0.2 * Z, 0.05, 0.05, STEEL2)
                .box(-0.2 * Z, 0.04, q / 2, 0.1, 0.09, 0.08, STEEL2)
                .box(0.2 * Z, 0.04, q / 2, 0.1, 0.09, 0.08, STEEL2),
              1)
            : 0;
        },
        vent = (f2) => {
          let w = min11(0.85 * Z, f2.w - 0.12),
            h = 0.5 * Z;
          if (w < 0.3) return 0;
          let s = tryAt(f2, w, h, 0.12);
          if (!s) return 0;
          (s.lod(1).box(0, 0, 0, w, 0.06, h, STEEL2, PLAIN, 0.9), s.flat(0, 0.085, 0, w - 0.1, h - 0.1, BLACK));
          for (let j = 0; j < 4; j++) s.lod(0).box(0, 0.07, (j - 1.5) * h * 0.21, w - 0.12, 0.05, 0.045, STEEL2, PLAIN, 1.5);
          return 1;
        },
        crate = (f2, t) => {
          let w = (0.34 + rnd2() * 0.3) * Z,
            h = (0.3 + rnd2() * 0.25) * Z,
            b = (0.22 + rnd2() * 0.16) * Z,
            s = tryAt(f2, w, h, b);
          if (!s) return 0;
          let c = pick2([TAN3, CANVAS, STEEL2, s.face[0]]),
            k = c === s.face[0] ? s.face[1] : PLAIN;
          return (
            s.lod(1).box(0, 0, 0, w, b, h, c, k, 0.92),
            s
              .lod(0)
              .box(0, b, 0, w + 0.04, 0.035, h + 0.04, c, k, 1.15)
              .box(w * 0.22, 0, h / 2, 0.06, b + 0.05, 0.04, BLACK)
              .box(-w * 0.22, 0, h / 2, 0.06, b + 0.05, 0.04, BLACK),
            1
          );
        },
        cans = (f2) => {
          let n = 2 + floor7(rnd2() * 2),
            w = n * 0.2 * Z,
            h = 0.34 * Z,
            s = tryAt(f2, w, h, 0.42 * Z);
          if (!s) return 0;
          for (let j = 0; j < n; j++)
            s.lod(1).box(
              (j - (n - 1) / 2) * 0.2 * Z,
              0,
              0,
              0.16 * Z,
              0.36 * Z,
              0.3 * Z,
              j === 0 ? TAN3 : CANVAS,
              PLAIN,
              1.1 - j * 0.14,
              0.92,
            );
          return (s.lod(0).box(0, 0.2 * Z, 0, w + 0.02, 0.04, h, BLACK), 1);
        },
        roll = (f2) => {
          let L = min11(f2.w - 0.1, (0.8 + rnd2() * 0.5) * Z),
            r2 = 0.13 * Z;
          if (L < 0.5) return 0;
          let s = tryAt(f2, L, r2 * 2.1, r2 * 2.1);
          if (!s) return 0;
          s.lod(1).rod([-L / 2, r2, 0], [L / 2, r2, 0], r2, pick2([TAN3, CANVAS]), 6);
          for (let x of [-0.3, 0.27]) s.lod(0).box(x * L, 0, 0, 0.06, r2 * 2.1, r2 * 2.12, BLACK);
          return 1;
        },
        seams = (f2) => {
          let s = spot2(f2, 0, 0),
            w = f2.w,
            h = f2.h,
            n = f2.area > 4 ? 3 : f2.area > 1.2 ? 2 : 1;
          s.lod(f2.area > 1.5 ? 1 : 0);
          for (let j = 0; j < n; j++) {
            let cutX = rnd2() < w / (w + h),
              a = (rnd2() - 0.5) * 0.62;
            cutX ? strip(f2, s, a * w, 0, 0.055, h - 0.06, 0.5) : strip(f2, s, 0, a * h, w - 0.06, 0.055, 0.5);
          }
        },
        strip = (f2, s, x, z, w, h, shade) => {
          let long = max11(w, h),
            n = max11(1, ceil2(long / 0.45)),
            lie = w > h,
            run2 = null;
          for (let j = 0; j <= n; j++) {
            let m = (j + 0.5) / n - 0.5,
              free2 =
                j < n &&
                !hits(along(along(along(f2.c, f2.u, x + (lie ? m * w : 0)), f2.v, z + (lie ? 0 : m * h)), f2.n, 0.012), f2.n, 0.08);
            if ((free2 && run2 == null && (run2 = j), !free2 && run2 != null)) {
              let a = run2 / n - 0.5,
                b = j / n - 0.5,
                c = (a + b) / 2;
              (s.flat(x + (lie ? c * w : 0), 0.03, z + (lie ? 0 : c * h), lie ? (b - a) * w : w, lie ? h : (b - a) * h, ...s.face, shade),
                (run2 = null));
            }
          }
        },
        edges = (f2) => {
          let s = spot2(f2, 0, 0).lod(0);
          for (let e of [1, -1])
            (rnd2() < 0.85 && strip(f2, s, e * (f2.w / 2 - 0.035), 0, 0.05, f2.h - 0.04, 1.42),
              rnd2() < 0.85 && strip(f2, s, 0, e * (f2.h / 2 - 0.035), f2.w - 0.04, 0.05, 1.42));
        },
        number = (f2, q) => {
          for (let g of [q, q * 0.75, q * 0.55]) {
            let w = g * 1.5,
              h = g * 1.25,
              s = tryAt(f2, w, h, 0.06, 12);
            if (!s) continue;
            let own = kindOf(f2.col) === TEAM;
            (s.lod(2), own ? s.flat(0, 0.035, 0, w, h, BLACK, PLAIN, 2) : s.flat(0, 0.035, 0, w, h, WHITE2, TEAM), s.lod(1));
            for (let d = 0; d < 2; d++)
              BARS.forEach(([x, y, bw, bh], j) =>
                s.flat(
                  (0.5 - d) * g * 0.66 - x * g * 0.46,
                  0.07,
                  y * g * 0.42,
                  bw * g * 0.46,
                  bh * g * 0.42,
                  WHITE2,
                  DIGIT + d * 7 + j,
                  1.1,
                ),
              );
            return 1;
          }
          return 0;
        },
        band = (f2) => {
          let w = min11(0.34 * Z, f2.w * 0.22),
            z = 0,
            x = (rnd2() < 0.5 ? -1 : 1) * f2.w * (0.12 + rnd2() * 0.2),
            s = spot2(f2, 0, 0).lod(1);
          if (kindOf(f2.col) === TEAM) return;
          let c = s.face;
          ((s.face = [WHITE2, TEAM]), strip(f2, s, x, z, w, f2.h - 0.08, 1), (s.face = c));
        },
        lamps = (f2) => {
          let w = 0.24 * Z,
            n = 0;
          for (let e of [-1, 1]) {
            let s = claim(f2, e * (f2.w / 2 - w * 0.72), min11(f2.h * 0.18, f2.h / 2 - w * 0.55), w, w * 0.8, 0.12);
            s && (n++, s.lod(1).box(0, 0, 0, w, 0.1, w * 0.8, STEEL2), s.box(0, 0.09, 0, w * 0.72, 0.04, w * 0.52, LAMP2, LIT2));
          }
          return n;
        },
        hooks = (f2) => {
          let n = 0;
          for (let e of [-1, 1]) {
            let s = claim(f2, e * f2.w * 0.27, -f2.h / 2 + 0.14, 0.16, 0.2, 0.2);
            s && (n++, s.lod(0).box(0, 0, 0.03, 0.14, 0.16, 0.05, STEEL2, PLAIN, 1.4).box(0, 0.12, -0.03, 0.14, 0.05, 0.12, TAN3, TEAM, 1));
          }
          return n;
        },
        pipes = (f2) => {
          let s = tryAt(f2, 0.52 * Z, 0.34 * Z, 0.3);
          if (!s) return 0;
          for (let e of [-1, 1])
            (s.lod(1).rod([e * 0.14 * Z, 0, -0.05], [e * 0.14 * Z, 0.3 * Z, 0.1 * Z], 0.09 * Z, STEEL2, 6, PLAIN, 1.25),
              s.lod(0).rod([e * 0.14 * Z, 0.3 * Z, 0.1 * Z], [e * 0.14 * Z, 0.31 * Z, 0.105 * Z], 0.06 * Z, BLACK, 6));
          return 1;
        },
        aerial = (f2) => {
          let h = (1.1 + rnd2() * 0.9) * Z,
            s = claim(f2, (rnd2() < 0.5 ? -1 : 1) * (f2.w / 2 - 0.14), -(f2.h / 2 - 0.14), 0.16, 0.16, h);
          return s
            ? (s.lod(1).box(0, 0, 0, 0.14, 0.12, 0.14, STEEL2).rod([0, 0.1, 0], [0.05, h, -0.18], 0.03, BLACK, 4, PLAIN, 1, 0.018),
              s.box(0.05, h, -0.18, 0.07, 0.1, 0.07, WHITE2, TEAM, 1.2),
              1)
            : 0;
        },
        eye = (f2) => {
          let s = tryAt(f2, 0.24 * Z, 0.2 * Z, 0.16);
          return s
            ? (s.lod(1).box(0, 0, 0, 0.24 * Z, 0.14, 0.2 * Z, STEEL2), s.lod(0).box(0, 0.13, 0, 0.15 * Z, 0.03, 0.11 * Z, GLASS, LIT2), 1)
            : 0;
        },
        up2 = faces.filter((f2) => f2.n[1] > 0.72 && min11(f2.w, f2.h) > 0.28).sort((a, b) => b.area - a.area),
        side = faces.filter((f2) => abs8(f2.n[1]) < 0.6 && min11(f2.w, f2.h) > 0.24).sort((a, b) => b.area - a.area),
        body = /Core|Torso|Slew|Frame/,
        left = { number: 2, hatch: 2, vent: 3, crate: 5, cans: 2, roll: 2, aerial: 2, band: 2, eye: 2, lamps: 2, pipes: 1, hooks: 4 },
        go = (n, fn, f2) => (left[n] > 0 && fn(f2) ? (left[n]--, !0) : !1);
      (up2.slice(0, 16).forEach((f2, j) => {
        let main = body.test(f2.name),
          wheel = /Wheel|Fan|Strut|Pincer|Anchor/.test(f2.name);
        (!wheel && f2.area > 0.55
          ? (j < 8 &&
              min11(f2.w, f2.h) > 0.7 &&
              left.number &&
              go('number', (f3) => number(f3, min11(1.15, min11(f3.w / 1.6, f3.h / 1.4)) * 0.8), f2),
            main && min11(f2.w, f2.h) > 0.95 && go('hatch', hatch, f2),
            main && min11(f2.w, f2.h) > 0.62 && go('vent', vent, f2),
            main && f2.area > 0.9 && (go('roll', roll, f2), go('crate', crate, f2), go('crate', crate, f2)),
            main && f2.area > 1.4 && go('cans', cans, f2),
            main && go('aerial', aerial, f2),
            rnd2() < 0.6 && go('eye', eye, f2))
          : !wheel && f2.area > 0.25 && rnd2() < 0.7 && go('crate', crate, f2),
          !wheel && f2.area > 1 && left.band > 0 && f2.w > 0.8 && rnd2() < 0.75 && (band(f2), left.band--),
          f2.area > 0.5 && seams(f2),
          f2.area > 0.3 && edges(f2));
      }),
        side.slice(0, 26).forEach((f2) => {
          let main = body.test(f2.name);
          (main && f2.n[2] < -0.6 && f2.w > 0.6 && f2.c[1] < U.hi[1] * 0.75
            ? (go('lamps', lamps, f2), !air && f2.c[1] < 2 && go('hooks', hooks, f2))
            : main && f2.n[2] > 0.6 && f2.w > 0.6
              ? (go('pipes', pipes, f2),
                !air && f2.c[1] < 2 && go('hooks', hooks, f2),
                go('vent', vent, f2),
                f2.h > 0.45 && go('cans', cans, f2))
              : main && abs8(f2.n[0]) > 0.6 && f2.area > 0.6 && rnd2() < 0.6 && go('crate', crate, f2),
            f2.area > 0.6 && seams(f2));
        }));
      let guns = 4;
      for (let s of order2) {
        if (!guns || s.F.length !== 40 || !/Payload|Arm/.test(U.parts[s.k])) continue;
        let cnt = s.P.map(() => 0);
        for (let f3 of s.F) for (let q of f3) cnt[q]++;
        let ends = cnt.map((c, q) => (c >= 10 ? q : -1)).filter((q) => q >= 0);
        if (ends.length !== 2) continue;
        let [a, b] = ends.map((q) => s.P[q]);
        b[2] > a[2] && ([a, b] = [b, a]);
        let L = len(sub(b, a)),
          r2 = len(sub(s.P[s.F[0].find((q) => !ends.includes(q))], a)),
          rr = min11(r2, min11(...s.P.filter((_, q) => !ends.includes(q)).map((p) => min11(len(sub(p, a)), len(sub(p, b))))));
        if (L < rr * 5 || rr < 0.06) continue;
        guns--;
        let f2 = { k: s.k, c: a, u: [1, 0, 0], n: [0, 1, 0], v: [0, 0, 1], col: 0 },
          w = spot2(f2, 0, 0),
          m = (q) => {
            let p = along(a, sub(b, a), q);
            return [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
          };
        (w.lod(1).rod(m(0.22), m(0.42), rr * 1.28, STEEL2, 8, PLAIN, 1.1), w.rod(m(0.86), m(0.93), rr * 1.22, WHITE2, 8, TEAM));
      }
      if (air)
        for (let j = 0, n = 0; j < 70 && n < (U.type === 'Aerostats' ? 16 : 5); j++) {
          let p = [U.lo[0] + rnd2() * (U.hi[0] - U.lo[0]), U.hi[1] + 0.5, U.lo[2] + rnd2() * (U.hi[2] - U.lo[2])],
            best = 99,
            hf = null,
            hs2 = null;
          for (let s2 of S)
            s2.F.length < 80 ||
              p[0] < s2.lo[0] ||
              p[0] > s2.hi[0] ||
              p[2] < s2.lo[2] ||
              p[2] > s2.hi[2] ||
              min11(s2.hi[0] - s2.lo[0], s2.hi[1] - s2.lo[1], s2.hi[2] - s2.lo[2]) < 0.5 ||
              s2.F.forEach((f3, q) => {
                let a = s2.P[f3[0]],
                  e = sub(s2.P[f3[1]], a),
                  g = sub(s2.P[f3[2]], a),
                  d = [0, -1, 0],
                  h2 = cross(d, g),
                  k = dot(e, h2);
                if (abs8(k) < 1e-9) return;
                let r2 = sub(p, a),
                  u2 = dot(r2, h2) / k;
                if (u2 < 0 || u2 > 1) return;
                let w2 = cross(r2, e),
                  x = dot(d, w2) / k;
                if (x < 0 || u2 + x > 1) return;
                let t = dot(g, w2) / k;
                t > 0 && t < best && ((best = t), (hf = unit(cross(e, g))), (hs2 = [s2, s2.C[q]]));
              });
          if (!hf || hf[1] < 0.35 || !CREAM2.has(hs2[1])) continue;
          let u = unit(cross(hf, [0, 0, -1])),
            big = U.type === 'Aerostats',
            f2 = { k: hs2[0].k, s: hs2[0], n: hf, u, v: cross(u, hf), c: [p[0], p[1] - best, p[2]], w: 3, h: 3, col: hs2[1], took: [] },
            s = spot2(f2, 0, 0);
          if ((n++, n === 1 && big)) {
            ((left.number = 1), number(f2, 1.5));
            continue;
          }
          let w = big ? 0.5 + rnd2() * 0.7 : 0.22,
            h = big ? 0.4 + rnd2() * 0.6 : 0.3;
          hits(along(f2.c, hf, 0.03), hf, 0.1) ||
            (n % 4 === 0
              ? s.lod(1).box(0, 0, 0, 0.3 * Z, 0.14, 0.3 * Z, STEEL2, PLAIN, 1.3, 0.8)
              : s.lod(big ? 1 : 0).box(0, -0.05, 0, w, 0.11, h, ...(n % 5 === 1 ? [WHITE2, TEAM] : s.face), n % 5 === 1 ? 1 : 0.72));
        }
      let M = { lists: [base3.concat(near2), mid, far] };
      return (models.set(i, M), M);
    },
    colour = (t, j, team) => {
      let paint = PAINT[team],
        c = t.rgb;
      return t.kind === LIT2
        ? c
        : (t.kind === TEAM && (paint || c === WHITE2 || c === TAN3)
            ? (c = (paint || PAINT[0]).accent)
            : t.kind === CRM && paint?.cream && (c = [c[0] * paint.cream, c[1] * paint.cream * 0.9, c[2] * paint.cream * 0.84]),
          c.map((x, q) => x * t.shade[j] * (1 - t.dust[j]) + DUST2[q] * t.dust[j]));
    },
    geometry = (i, team) => {
      let key = i + ':' + team;
      if (cache.has(key)) return cache.get(key);
      let no = [floor7((i + 1) / 10), (i + 1) % 10],
        L = model(i).lists[0].filter((t) => t.kind < DIGIT || (LITBARS[no[floor7((t.kind - DIGIT) / 7)]] >> ((t.kind - DIGIT) % 7)) & 1),
        n = L.length * 3,
        p = new Float32Array(n * 3),
        c = new Float32Array(n * 3),
        si = new Float32Array(n * 4),
        sw = new Float32Array(n * 4);
      L.forEach((t, a) => {
        p.set(t.p, a * 9);
        for (let j = 0; j < 3; j++) (c.set(colour(t, j, team), a * 9 + j * 3), (si[(a * 3 + j) * 4] = t.k), (sw[(a * 3 + j) * 4] = 1));
      });
      let g = new BufferGeometry();
      return (
        g.setAttribute('position', new BufferAttribute(p, 3)),
        g.setAttribute('color', new BufferAttribute(c, 3)),
        g.setAttribute('skinIndex', new BufferAttribute(si, 4)),
        g.setAttribute('skinWeight', new BufferAttribute(sw, 4)),
        g.computeVertexNormals(),
        cache.set(key, g),
        g
      );
    },
    mesh = (i, team, mat) => {
      let U = pack.units[i],
        bones = U.parts.map(() => {
          let b = new Bone();
          return ((b.matrixAutoUpdate = !1), b);
        }),
        m = new SkinnedMesh(geometry(i, team), mat);
      return (
        m.bind(
          new Skeleton(
            bones,
            bones.map(() => new Matrix4()),
          ),
          new Matrix4(),
        ),
        (m.frustumCulled = !1),
        m.layers.enable(1),
        m
      );
    };
  return { units: pack.units, mesh, part, model };
}
var HEAD2 = `
 uniform highp usampler2D triMap;uniform highp sampler2D partMap;
 attribute vec2 block; // first corner of the block, first part of the vehicle
 // a tiny random number for a triangle, the same every frame
 float dice(float n){return fract(sin(n*12.9898)*43758.5453);}
`,
  BODY2 = `
 {int id=int(block.x)+int(position.x);uvec4 q=texelFetch(triMap,ivec2(id&2047,id>>11),0);
 int k=int(block.y)+int(q.w>>16&255u),bx=(k&127)*4,by=k>>7;
 vec4 r0=texelFetch(partMap,ivec2(bx,by),0),r1=texelFetch(partMap,ivec2(bx+1,by),0),r2=texelFetch(partMap,ivec2(bx+2,by),0),look=texelFetch(partMap,ivec2(bx+3,by),0);
 // look: brightness, hit flash, seconds since it was wrecked (-1 alive), team + 2 x its number
 pos=(vec3(q.x&65535u,q.x>>16,q.y&65535u)-32768.)*float(q.w>>24)*8e-6;
 vec2 o=vec2(q.y>>16&255u,q.y>>24)/127.-1.;nor=vec3(o,1.-abs(o.x)-abs(o.y));if(nor.z<0.)nor.xy=(1.-abs(nor.yx))*vec2(nor.x<0.?-1.:1.,nor.y<0.?-1.:1.);nor=normalize(nor);
 mm=transpose(mat4(r0,r1,r2,vec4(0.,0.,0.,1.)));
 lin=vec3(q.z&255u,q.z>>8&255u,q.z>>16&255u)/255.;lin*=lin;
 int kind=int(q.z>>24),team=int(look.w)&1,num=int(look.w)>>1;float shade=float(q.w&255u)/160.,dust=float(q.w>>8&255u)/255.;
 if(kind==1)lin=team==0?vec3(.05,.5,.43):vec3(.72,.055,.03);
 else if(kind==2&&team==1)lin*=vec3(.74,.666,.622);
 else if(kind>=8){int d=kind<15?num/10:num%10,bar=(kind-8)%7,lit=d==0?63:d==1?6:d==2?91:d==3?79:d==4?102:d==5?109:d==6?125:d==7?7:d==8?127:111;if((lit>>bar&1)==0)pos=vec3(0.);}
 if(kind!=3)lin=mix(lin*shade,vec3(.56,.3,.15),dust);
 lin*=look.x;flashI=look.y;
 if(look.z>=0.){ // a wreck: buckled plates, soot, rust and pale ash, and plates that glow while it is fresh
  float tri=float(id/3),h=dice(tri),h2=dice(tri+.37),sum=dot(lin,vec3(.33));vec3 w=vec3(num)*.7+pos*2.3;
  pos+=.13*vec3(sin(w.y+w.z*1.7),sin(w.x*1.3+w.z),sin(w.x+w.y*1.9))*min(1.,look.z*3.);
  lin=vec3(.035,.03,.034)+sum*.13;if(h<.24)lin=mix(lin,vec3(.2,.075,.03),.75);else if(h>.86)lin+=.1;
  // the heat runs from corner to corner, so it lies in streaks rather than whole plates
  float at=dice(dot(floor(pos*2.4),vec3(1.,7.3,13.7))),hot=exp(-look.z*.3)*.95-at*1.05-h2*.12;if(hot>0.)lin=mix(lin,vec3(.95,.1+.3*hot,.012),min(1.,hot*2.6));}
 }`,
  BLOCK = 192;
function createVehicles(world, paper, fleet) {
  let data = new Uint32Array(524288),
    top = 0,
    types = new Map(),
    partN = 0,
    rows = 16,
    room = 4096,
    tMap = null,
    pMap = null,
    t = 0,
    uni = { triMap: { value: null }, partMap: { value: null } },
    mat = paper.paintWith({ head: HEAD2, body: BODY2, uniforms: uni, defines: { UNIT: 1 } }),
    L = new Matrix4(),
    W = new Matrix4(),
    corner = new Float32Array(BLOCK * 3);
  for (let i = 0; i < BLOCK; i++) corner[i * 3] = i;
  let layer = (name) => {
      let g = new InstancedBufferGeometry(),
        b = new InstancedBufferAttribute(new Float32Array(room * 2), 2);
      (b.setUsage(DynamicDrawUsage),
        g.setAttribute('position', new BufferAttribute(corner, 3)),
        g.setAttribute('block', b),
        (g.instanceCount = 0));
      let m = new Mesh(g, mat);
      return ((m.name = name), (m.frustumCulled = !1), (m.matrixAutoUpdate = !1), world.add(m), { m, g, b, n: 0 });
    },
    seen = layer('Vehicles'),
    cast = layer('Vehicles_shadow');
  (paper.hook(cast.m), cast.m.layers.set(2));
  let newParts = () => {
      let old = pMap;
      ((pMap = new DataTexture(new Float32Array(512 * rows * 4), 512, rows, RGBAFormat, FloatType)),
        (pMap.minFilter = pMap.magFilter = NearestFilter),
        old && (pMap.image.data.set(old.image.data), old.dispose()),
        (uni.partMap.value = pMap));
    },
    newTris = () => {
      (tMap && tMap.dispose(),
        (tMap = new DataTexture(data, 2048, data.length / 8192, RGBAIntegerFormat, UnsignedIntType)),
        (tMap.internalFormat = 'RGBA32UI'),
        (tMap.minFilter = tMap.magFilter = NearestFilter),
        (tMap.unpackAlignment = 4),
        (uni.triMap.value = tMap));
    };
  (newParts(), newTris());
  let byte = (x) => min11(255, max11(0, Math.round(x)));
  function open(i) {
    if (types.has(i)) return types.get(i);
    let M = fleet.model(i),
      spans = M.lists.map((list2) => {
        let blocks = ceil2(list2.length / 64),
          first = top;
        if (((top += blocks * BLOCK), top * 4 > data.length)) {
          let n = data.length;
          for (; n < top * 4;) n *= 2;
          let d = new Uint32Array(n);
          (d.set(data), (data = d), newTris());
        }
        return (
          data.fill(0, first * 4, top * 4),
          list2.forEach((f2, a) => {
            let big = 0;
            for (let x2 of f2.p) big = max11(big, abs8(x2));
            let q = min11(255, max11(1, ceil2(big / (32700 * 8e-6)))),
              s = 1 / (q * 8e-6),
              [x, y, z] = f2.n,
              l = abs8(x) + abs8(y) + abs8(z),
              ox = x / l,
              oy = y / l;
            if (z < 0) {
              let a2 = (1 - abs8(oy)) * (ox < 0 ? -1 : 1),
                b = (1 - abs8(ox)) * (oy < 0 ? -1 : 1);
              ((ox = a2), (oy = b));
            }
            let nn = byte(ox * 127 + 127) | (byte(oy * 127 + 127) << 8),
              cc = byte(sqrt6(f2.rgb[0]) * 255) | (byte(sqrt6(f2.rgb[1]) * 255) << 8) | (byte(sqrt6(f2.rgb[2]) * 255) << 16);
            for (let j = 0; j < 3; j++) {
              let o = (first + a * 3 + j) * 4,
                P2 = (c) => Math.round(f2.p[j * 3 + c] * s) + 32768;
              ((data[o] = (P2(0) | (P2(1) << 16)) >>> 0),
                (data[o + 1] = (P2(2) | (nn << 16)) >>> 0),
                (data[o + 2] = (cc | (f2.kind << 24)) >>> 0),
                (data[o + 3] = (byte(f2.shade[j] * 160) | (byte(f2.dust[j] * 255) << 8) | (f2.k << 16) | (q << 24)) >>> 0));
            }
          }),
          [first, blocks, list2.length]
        );
      });
    return ((tMap.needsUpdate = !0), types.set(i, spans), spans);
  }
  let add = (l, [first, blocks], part) => {
      for (let j = 0; j < blocks && l.n < room; j++) ((l.b.array[l.n * 2] = first + j * BLOCK), (l.b.array[l.n * 2 + 1] = part), l.n++);
    },
    order2 = 0;
  return {
    fleet,
    begin(now = 0) {
      ((t = now), (partN = 0), (seen.n = cast.n = 0), (order2 = 0));
    },
    put(i, team, M, { moving, phase, action, yaw, tone, flash, place: place2, dist = 0, id = order2, age }) {
      let S = open(i),
        U = fleet.units[i],
        n = U.parts.length;
      if ((order2++, partN + n > rows * 128)) {
        if (rows >= 128) return;
        ((rows *= 2), newParts());
      }
      if (seen.n + S[0][1] > room || cast.n + S[2][1] > room) return;
      let dead = age != null || tone[0] < 0.3,
        A = pMap.image.data,
        look2 = dead ? 1 : tone[0],
        since = dead ? (age ?? 40) : -1,
        no = team + 2 * (((id * 37 + i * 7 + 11) % 89) + 10);
      for (let k = 0, o = partN * 16; k < n; k++, o += 16) {
        let act2 = action >= 0 && (U.under[k] || !moving);
        (fleet.part(i, k, act2 ? 2 : moving ? 1 : 0, act2 ? action : phase, yaw, L), W.multiplyMatrices(M, L), place2 && place2(k, W));
        let e = W.elements;
        ((A[o] = e[0]),
          (A[o + 1] = e[4]),
          (A[o + 2] = e[8]),
          (A[o + 3] = e[12]),
          (A[o + 4] = e[1]),
          (A[o + 5] = e[5]),
          (A[o + 6] = e[9]),
          (A[o + 7] = e[13]),
          (A[o + 8] = e[2]),
          (A[o + 9] = e[6]),
          (A[o + 10] = e[10]),
          (A[o + 11] = e[14]),
          (A[o + 12] = look2),
          (A[o + 13] = flash),
          (A[o + 14] = since),
          (A[o + 15] = no));
      }
      (add(seen, S[dist < 98 ? 0 : dist < 235 ? 1 : 2], partN), add(cast, S[2], partN), (partN += n));
    },
    end() {
      for (let l of [seen, cast]) ((l.g.instanceCount = l.n), (l.m.visible = l.n > 0), (l.b.needsUpdate = !0));
      pMap.needsUpdate = partN > 0;
    },
    clear() {
      (types.clear(), (top = 0), (seen.n = cast.n = 0), this.end());
    },
  };
}
