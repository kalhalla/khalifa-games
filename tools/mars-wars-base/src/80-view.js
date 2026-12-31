var HOUSE = [
  { main: [0.045, 0.4, 0.36], deep: [0.03, 0.17, 0.18], wall: [0.8, 0.75, 0.64], stone: [0.5, 0.47, 0.44], pop: [0.93, 0.55, 0.1] },
  { main: [0.66, 0.06, 0.035], deep: [0.24, 0.03, 0.03], wall: [0.23, 0.2, 0.215], stone: [0.42, 0.36, 0.33], pop: [0.95, 0.62, 0.16] },
];
function repaint(g, team, roof = !1) {
  let a = g.attributes.color.array,
    H2 = HOUSE[team],
    P2 = g.attributes.position.array,
    N2 = g.attributes.normal.array;
  for (let i = 0; i < a.length; i += 3) {
    let r2 = a[i],
      n = a[i + 1],
      b = a[i + 2],
      hi = Math.max(r2, n, b),
      lo = Math.min(r2, n, b),
      s = hi ? (hi - lo) / hi : 0;
    if ((r2 > 0.98 && b < 0.3) || b > 0.98) continue;
    let c = null,
      k = 1;
    (s > 0.62 && r2 > n && n > b * 0.9
      ? r2 < 0.3
        ? ((c = H2.wall), (k = 0.62 + r2 * 1.5))
        : b / r2 > 0.13
          ? ((c = r2 > 0.5 ? H2.wall : H2.stone), (k = 0.62 + r2 * 0.42))
          : n / r2 > 0.42
            ? ((c = H2.pop), (k = 0.75 + r2 * 0.3))
            : ((c = H2.main), (k = 0.7 + r2 * 0.6))
      : s > 0.4 && n >= r2
        ? ((c = H2.main), (k = 0.6 + hi * 0.8))
        : s > 0.4 && b > r2
          ? ((c = H2.deep), (k = 1 + hi))
          : s > 0.3 && hi > 0.3
            ? ((c = H2.wall), (k = 0.72 + hi * 0.3))
            : s > 0.3
              ? ((c = H2.deep), (k = 0.8 + hi * 1.4))
              : team && hi > 0.55 && ((c = H2.stone), (k = 0.8 + hi * 0.3)),
      P2[i + 1] < 0.75 && N2[i + 1] > -0.5 && hi > 0.4
        ? ((c = [0.15, 0.12, 0.135]), (k = 0.85 + hi * 0.3))
        : roof === !0 && N2[i + 1] > 0.72 && P2[i + 1] > 2.2 && hi > 0.24 && c !== H2.pop
          ? ((c = H2.main), (k = 0.72 + hi * 0.45))
          : roof === 'shed' && P2[i + 1] > 2.2 && hi < 0.3 && hi > 0.06 && N2[i + 1] > 0.12 && ((c = H2.main), (k = 0.55 + hi * 1.1)),
      c && ((a[i] = Math.min(0.97, c[0] * k)), (a[i + 1] = Math.min(0.97, c[1] * k)), (a[i + 2] = Math.min(0.97, c[2] * k))));
  }
  return g;
}
function bleach(g) {
  let a = g.attributes.color.array;
  for (let i = 0; i < a.length; i += 3) {
    if (a[i] > 0.98) {
      ((a[i] = 0.05), (a[i + 1] = 0.04), (a[i + 2] = 0.05));
      continue;
    }
    let l = a[i] * 0.4 + a[i + 1] * 0.45 + a[i + 2] * 0.15,
      q = 0.5;
    ((a[i] = a[i] * (1 - q) + (0.12 + l * 0.86) * q),
      (a[i + 1] = a[i + 1] * (1 - q) + (0.075 + l * 0.66) * q),
      (a[i + 2] = a[i + 2] * (1 - q) + (0.05 + l * 0.48) * q));
  }
  return g;
}
var {
    sin: sin11,
    cos: cos11,
    atan2: atan25,
    min: min12,
    max: max12,
    abs: abs9,
    exp: exp3,
    hypot: hypot9,
    PI: PI10,
    floor: floor8,
    sqrt: sqrt7,
  } = Math,
  V3 = (x = 0, y = 0, z = 0) => new Vector3(x, y, z),
  sat4 = (x) => min12(1, max12(x, 0)),
  wrap2 = (a) => atan25(sin11(a), cos11(a)),
  C = (c) => new Color(c),
  FW = (x, y, h = 0) => V3(-y, groundAt(-y, -x) + h, -x),
  TONE = [
    [0.05, 0.5, 0.44],
    [0.72, 0.055, 0.03],
  ],
  BURNT = [0.17, 0.14, 0.14],
  WHITE3 = [1, 1, 1],
  TEAMC = [6283468, 16732726],
  GRAV2 = 5,
  hash2 = (v) => {
    let q = sin11(v * 127.1 + 311.7) * 43758.5453;
    return q - floor8(q);
  },
  LOOK = { dome: 5, solar: 7, refinery: 3, bunker: 4, hangar: 6, array: 3, crane: 1, plant: 7, mast: 2 },
  GROW = `uniform float cut,glow;uniform vec4 ghost;varying float cap;
`,
  GROWB =
    'float hy=pos.y;cap=0.;if(pos.y>cut){pos.y=cut;nor=vec3(0.,1.,0.);lin=mix(lin,vec3(1.,.42,.07),glow);cap=glow;}else if(pos.y>cut-.5)lin=mix(lin,vec3(1.,.33,.05),glow*.7*smoothstep(cut-.5,cut,pos.y));if(ghost.a>0.)lin=mix(lin,ghost.rgb,ghost.a);';
// Teal is always you. When you watch an attack on your own base, `flip` swaps the two sides' colours.
function createView(canvas, data) {
  let flip = 0,
    tc = (t) => (flip ? 1 - t : t);
  let renderer = new WebGLRenderer({
      canvas,
      antialias: !1,
      alpha: !1,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: !!window.CAPTURE,
    }),
    world = new Scene(),
    cam = new PerspectiveCamera(40, 1, 6, 1e3),
    paper = ink(renderer, world, cam);
  (paper.env.haze.value.set(150, 0.0011), paper.env.clip.value.set(6, 1e3), paper.env.fade.value.set(260, 640));
  let F3 = createFx(world, groundAt),
    sandMat = paper.paint(3),
    mat = paper.paint(),
    boom = createBoom(world, groundAt, paper, F3),
    men = createMarines(world, mat, data.poses, { paper, max: 220 }),
    fleet = openFleet(data.pack, data.buffer),
    cars = createVehicles(world, paper, fleet),
    portrait = !1,
    quality = 1,
    shake = 0,
    s = null,
    lens = !1,
    ground = null,
    paintTex = null,
    still = [],
    ores = [],
    flashes = [],
    look2 = { x: 0, y: 0, d: 130, yaw: 0, pitch: 0 },
    aimAt = { x: 0, y: 0, d: 130 },
    fogD = new Uint8Array(FX * FY * 4),
    fogF = new Float32Array(FX * FY * 2),
    fogT = new DataTexture(fogD, FX, FY, RGBAFormat);
  ((fogT.magFilter = fogT.minFilter = LinearFilter), (fogT.needsUpdate = !0), (paper.env.fogMap.value = fogT));
  for (let m of [paper.sand, paper.rock, sandMat, mat]) m.uniforms.fogMap = paper.env.fogMap;
  let fogNew = !0;
  function fog(dt) {
    if ((paper.env.fogArea.value.set(F.W / 2, F.H / 2, s.fogOn ? 1 : 0, 0), !s.fogOn)) return;
    let k = fogNew ? 1 : 1 - exp3(-dt * 3.2);
    fogNew = !1;
    // the wide blur only needs doing when the sight map changes; every frame just eases towards it
    if (fogAt !== s.fogV || fogS !== s) {
      ((fogAt = s.fogV), (fogS = s), (fogEase = 24), blurFog());
    }
    if (fogEase-- <= 0 && k < 1) return;
    for (let c = 0; c < FX * FY * 2; c++) fogF[c] += (fogG[c] - fogF[c]) * k;
    for (let c = 0; c < FX * FY; c++) ((fogD[c * 4] = fogF[c * 2] * 255), (fogD[c * 4 + 1] = fogF[c * 2 + 1] * 255), (fogD[c * 4 + 3] = 255));
    fogT.needsUpdate = !0;
  }
  let fogG = new Float32Array(FX * FY * 2),
    fogAt = -1,
    fogEase = 0,
    fogS = null;
  function blurFog() {
    for (let j = 0; j < FY; j++)
      for (let i = 0; i < FX; i++) {
        let c = j * FX + i,
          a = 0,
          b = 0,
          n = 0;
        for (let y = -2; y <= 2; y++)
          for (let x = -2; x <= 2; x++) {
            let p = i + x,
              q = j + y;
            if (p < 0 || q < 0 || p >= FX || q >= FY) continue;
            let w = (3 - abs9(x)) * (3 - abs9(y)),
              e = q * FX + p;
            ((a += s.seen[e] * w), (b += s.vis[e] * w), (n += w));
          }
        ((fogG[c * 2] = a / n), (fogG[c * 2 + 1] = b / n));
      }
  }
  let seen = (x, y) => !s.fogOn || s.vis[fogCell(x, y)] > 0,
    known = (x, y) => !s.fogOn || s.seen[fogCell(x, y)] > 0,
    shapes = new Map(),
    kit = createKit(977),
    pad = (team, R) => {
      let L = [],
        add = (g2, c, x, y, z, ry = 0) => {
          ((g2 = g2.toNonIndexed()), g2.deleteAttribute('uv'));
          let k = C(c),
            a = [];
          for (let i = 0; i < g2.attributes.position.count; i++) a.push(k.r, k.g, k.b);
          (g2.setAttribute('color', new Float32BufferAttribute(a, 3)), g2.rotateY(ry), g2.translate(x, y, z), L.push(g2));
        };
      (add(new CylinderGeometry(R + 0.9, R + 1.5, 0.7, 8), 9271920, 0, 0.2, 0, 0.39),
        add(new CylinderGeometry(R * 0.62, R * 0.7, 0.35, 8), team ? 8002580 : 1866352, 0, 0.7, 0, 0.39));
      for (let i = 0; i < 8; i++) {
        let a = (i * PI10) / 4,
          x = cos11(a) * (R + 0.6),
          z = sin11(a) * (R + 0.6);
        (add(new BoxGeometry(0.9, 1.5 + (i % 3) * 0.16, R * 0.74), i % 2 ? 13483950 : 12035991, x, 0.9, z, -a),
          add(new BoxGeometry(1.05, 0.26, R * 0.7), i % 4 === 1 ? (team ? 12789274 : 2071692) : 7168104, x, 1.72 + (i % 3) * 0.08, z, -a));
      }
      let g = mergeGeometries(L);
      return ((g.userData = {}), g);
    };
  function shape(kind, team, v) {
    let key = kind + team,
      g = shapes.get(key);
    if (g) return g;
    let K2 = WORKS[kind];
    return (
      (g =
        K2.fleet != null
          ? pad(team, K2.foot[0][1] * 0.86)
          : repaint(kit.make(K2.kind, LOOK[K2.kind]), team, K2.kind === 'hangar' ? 'shed' : /bunker|refinery|crane/.test(K2.kind))),
      K2.scale && g.scale(K2.scale, K2.scale, K2.scale),
      g.computeBoundingBox(),
      (g.userData.top = g.boundingBox.max.y),
      shapes.set(key, g),
      g
    );
  }
  let growMat = () =>
      paper.paintWith({
        head: GROW,
        body: GROWB,
        uniforms: { cut: { value: 999 }, glow: { value: 0 }, ghost: { value: new Vector4(0, 0, 0, 0) } },
      }),
    stand = (m, x, y, rot, h = 0) => {
      let a = (rot * PI10) / 180;
      ((m.matrixAutoUpdate = !1),
        m.matrix.makeBasis(V3(-sin11(a), 0, -cos11(a)), V3(0, 1, 0), V3(cos11(a), 0, -sin11(a))).setPosition(FW(x, y, h)),
        (m.matrixWorldNeedsUpdate = !0));
    },
    built = new Map(),
    ruins = [],
    flag = new Group();
  world.add(flag);
  function house(w) {
    let b = built.get(w.id);
    if (b) return b;
    let g = shape(w.kind, tc(w.team), w.id),
      m = new Mesh(g, growMat());
    return (
      (m.name = 'Work'),
      stand(m, w.x, w.y, w.rot),
      (m.frustumCulled = !0),
      world.add(m),
      paper.hook(m),
      (b = { m, g, top: g.userData.top }),
      built.set(w.id, b),
      b
    );
  }
  function drop(id) {
    let b = built.get(id);
    b && (world.remove(b.m), paper.unhook(b.m), b.m.material.dispose(), built.delete(id));
  }
  function setMatch(match, plain) {
    s = match;
    let P2 = s.P;
    ((fogNew = !0), fogF.fill(0));
    for (let id of [...built.keys()]) drop(id);
    for (let r2 of ruins.splice(0)) world.remove(r2.m);
    if ((boom.clear(), cars.clear(), (flashes = []), plain && ground)) return;
    P2.hq.forEach(([x, y], i) => {
      ((BASES[i].x = x), (BASES[i].y = y));
    });
    let land = { ...P2, build: P2.build };
    (ground && (world.remove(ground), ground.dispose()), (ground = buildTerrain(sandMat, land)), world.add(ground));
    let own = MESAS.slice();
    (MESAS.push(...P2.hq.map(([x, y]) => [x, y, 9, 1])),
      paintTex
        ? (paintGround(land, !1, paintTex.image), (paintTex.needsUpdate = !0))
        : ((paintTex = new CanvasTexture(paintGround(land, !1))),
          (paintTex.flipY = !1),
          (paintTex.premultiplyAlpha = !0),
          (paintTex.anisotropy = min12(8, renderer.capabilities.getMaxAnisotropy())),
          (sandMat.uniforms.paintMap.value = paintTex),
          sandMat.uniforms.paintArea.value.set(F.W / 2 + MARGIN, F.H / 2 + MARGIN, 1, 0)),
      (MESAS.length = 0),
      MESAS.push(...own));
    for (let m of still) (world.remove(m), m.geometry.dispose());
    still = [];
    let L = [],
      R = [],
      q = 4411 + s.map * 97,
      rr = () => (q = (Math.imul(1664525, q) + 1013904223) >>> 0) / 4294967296,
      K2 = createKit(311 + s.map * 7919),
      put = (g, x, y, rot) => {
        let a = (rot * PI10) / 180;
        (bleach(g),
          g.applyMatrix4(
            new Matrix4().makeBasis(V3(-sin11(a), 0, -cos11(a)), V3(0, 1, 0), V3(cos11(a), 0, -sin11(a))).setPosition(FW(x, y, -0.1)),
          ),
          (g.userData = {}),
          L.push(g));
      };
    P2.build.forEach(([k, x, y, rot], i) =>
      put(
        k === 'hulk' || k === 'relic' || k === 'statue' || k === 'wall' || i % 3 ? K2.make(k, i * 37 + 5) : K2.ruin(k, i * 37 + 5),
        x,
        y,
        rot,
      ),
    );
    for (let [x0, y0, r2] of P2.rocks)
      for (let i = 0; i < r2 * 2.2; i++) {
        let a = rr() * 6.283,
          d = r2 + 0.9 + rr() * rr() * 6.5,
          x = x0 + cos11(a) * d,
          y = y0 + sin11(a) * d;
        if (abs9(x) > F.W / 2 + 6 || abs9(y) > F.H / 2 + 6 || P2.rocks.some(([a1, b1, r1]) => hypot9(x - a1, y - b1) < r1 + 0.5)) continue;
        let b = FW(x, y),
          w = (0.3 + rr() * rr() * 1.5) * (1 - (d - r2) * 0.07),
          h = w * (0.7 + rr() * 0.8);
        R.push(
          slab(
            [
              [b.y - 0.4, w * 1.15, w * 1.1, 0.7],
              [b.y + h * 0.55, w, w * 0.95, 1],
              [b.y + h, w * 0.55, w * 0.6, 1.25],
            ],
            b.x,
            b.z,
            C(rr() > 0.4 ? 12085562 : 13998696),
            6,
          ),
        );
      }
    for (let i = 0; i < 270; i++) {
      let x = (rr() - 0.5) * F.W,
        y = (rr() - 0.5) * F.H,
        w = 0.16 + rr() * rr() * 0.7;
      if (P2.ore.some(([a, b2, r2]) => hypot9(x - a, y - b2) < r2 + 3) || P2.hq.some(([a, b2]) => hypot9(x - a, y - b2) < 22)) continue;
      let b = FW(x, y);
      R.push(
        slab(
          [
            [b.y - 0.2, w * 1.2, w, 0.7],
            [b.y + w * 0.8, w * 0.7, w * 0.8, 1.2],
          ],
          b.x,
          b.z,
          C(rr() > 0.5 ? 12089678 : 10248256),
          5,
        ),
      );
    }
    let post = (g, c, x, y, z) => {
      ((g = g.toNonIndexed()), g.deleteAttribute('uv'));
      let k = C(c),
        a = [];
      for (let i = 0; i < g.attributes.position.count; i++) a.push(k.r, k.g, k.b);
      (g.setAttribute('color', new Float32BufferAttribute(a, 3)), g.translate(x, y, z), L.push(g));
    };
    for (let i = 0; i <= 28; i++)
      for (let e of [-1, 1]) {
        let x = -F.W / 2 + (i * F.W) / 28,
          b = FW(x, e * (F.H / 2 + 1.5));
        (post(new CylinderGeometry(0.16, 0.22, 2.6, 5), 4602697, b.x, b.y + 1.2, b.z),
          post(new BoxGeometry(0.5, 0.5, 0.5), i % 2 ? 16046770 : 11743520, b.x, b.y + 2.6, b.z));
      }
    if (L.length) {
      let m = new Mesh(mergeGeometries(L.map((g) => (g.index ? g.toNonIndexed() : g))), mat);
      ((m.name = 'Derelicts'), m.layers.enable(1), world.add(m), still.push(m));
    }
    if (R.length) {
      let m = new Mesh(mergeGeometries(R), paper.rock);
      ((m.name = 'Stones'), m.layers.enable(1), world.add(m), still.push(m));
    }
    layOre();
  }
  let ballA = new IcosahedronGeometry(1, 1),
    oreMats = [],
    oreT = [],
    M = new Matrix4(),
    M3 = new Matrix4(),
    Q = new Quaternion(),
    E = new Euler(),
    S = V3(),
    PP = V3(),
    D2 = V3(),
    Zup = V3(0, 0, 1),
    col = new Color();
  function layOre() {
    for (let o of ores) (world.remove(o.m), o.m.geometry.dispose());
    ((ores = []),
      (oreT = s.ore.map((o) => -1)),
      s.P.ore.forEach((o, f2) => {
        let list2 = s.ore.filter((n2) => n2.field === f2),
          n = list2.length * 9;
        if (!n) return;
        let g = ballA.clone(),
          cs = [],
          gp = g.attributes.position;
        for (let i = 0; i < gp.count; i++) {
          let X = gp.getX(i),
            Y = gp.getY(i),
            Z = gp.getZ(i),
            k = 0.86 + 0.24 * hash2(floor8(X * 40) + floor8(Y * 40) * 7 + floor8(Z * 40) * 13);
          gp.setXYZ(i, X * k, Y * k, Z * k);
        }
        g.computeVertexNormals();
        for (let i = 0; i < gp.count; i += 3) {
          let h = hash2(i * 1.7),
            y = (gp.getY(i) + gp.getY(i + 1) + gp.getY(i + 2)) / 3,
            k = 0.62 + 0.5 * h + 0.18 * y,
            rust = h > 0.86;
          for (let j = 0; j < 3; j++) rust ? cs.push(0.2 * k, 0.1 * k, 0.1 * k) : cs.push(0.1 * k, 0.112 * k, 0.2 * k);
        }
        (g.deleteAttribute('uv'), g.setAttribute('color', new Float32BufferAttribute(cs, 3)));
        let tone = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
        g.setAttribute('tone', tone);
        let m = new InstancedMesh(g, mat, n);
        ((m.name = 'Ore'),
          (m.frustumCulled = !1),
          m.layers.enable(1),
          world.add(m),
          ores.push({ m, list: list2, x: o[0], y: o[1], r: o[2] }));
      }));
  }
  function ore() {
    for (let f2 of ores) {
      let dirty = !1;
      (f2.list.forEach((n, i) => {
        let q = n.t <= 1 ? 0 : Math.ceil((n.t / n.max) * 18);
        if (oreT[n.id] === q) return;
        ((oreT[n.id] = q), (dirty = !0));
        let fill = q / 18;
        for (let k = 0; k < 9; k++) {
          let a = hash2(n.id * 3.1 + k) * 6.283,
            d = k === 0 ? 0.2 : 0.45 + 1.15 * hash2(n.id * 1.7 + k * 2.3),
            R =
              (k < 3 ? 0.52 + 0.34 * hash2(n.id + k * 5.5) : 0.2 + 0.22 * hash2(n.id * 2.2 + k)) *
              (fill > 0 && k / 9 < fill * 1.15 ? 0.62 + 0.38 * fill : 0),
            p = FW(n.x + cos11(a) * d, n.y + sin11(a) * d, R * 0.55);
          (M3.compose(p, Q.identity(), S.setScalar(max12(R, 1e-4))), f2.m.setMatrixAt(i * 9 + k, M3));
        }
      }),
        dirty && (f2.m.instanceMatrix.needsUpdate = !0));
    }
  }
  let flatMat = (o = 1) => new MeshBasicMaterial({ color: 16777215, transparent: o < 1, opacity: o, depthWrite: !1 }),
    pool = (g, m, n, name) => {
      let p = new InstancedMesh(g, m, n);
      return ((p.name = name), (p.frustumCulled = !1), (p.count = 0), p.setColorAt(0, col.setHex(0)), (p.visible = !1), world.add(p), p);
    },
    tr = pool(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ color: 16777215 }), 420, 'Shots'),
    ringG = new RingGeometry(0.88, 1, 36).rotateX(-PI10 / 2),
    marks = {
      ring: pool(ringG, flatMat(0.85), 260, 'Rings'),
      disc: pool(new CircleGeometry(1, 20).rotateX(-PI10 / 2), flatMat(0.6), 420, 'Dots'),
      ball: pool(new IcosahedronGeometry(1, 1), flatMat(0.6), 240, 'Puffs'),
      box: pool(new BoxGeometry(1, 1, 1), flatMat(1), 160, 'Boxes'),
    },
    mark = (k, c, p, x, y = x, z = x, ry = 0) => {
      let m = marks[k];
      m.count >= m.instanceMatrix.count ||
        (M3.compose(p, Q.setFromAxisAngle(V3(0, 1, 0), ry), S.set(x, y, z)),
        m.setMatrixAt(m.count, M3),
        m.setColorAt(m.count++, col.setHex(c)));
    },
    ghost = null;
  function setGhost(kind, x, y, rot, bad) {
    if (!kind) {
      ghost && (world.remove(ghost.m), ghost.t && world.remove(ghost.t), paper.unhook(ghost.m), (ghost = null));
      return;
    }
    if (!ghost || ghost.kind !== kind) {
      setGhost(null);
      let m = new Mesh(shape(kind, 0, s.nid), growMat());
      (world.add(m), paper.hook(m), (ghost = { kind, m }));
    }
    ((ghost.x = x),
      (ghost.y = y),
      (ghost.rot = rot),
      (ghost.bad = bad),
      stand(ghost.m, x, y, rot, 0.15),
      ghost.m.material.uniforms.ghost.value.set(...(bad ? [0.85, 0.06, 0.03] : [0.1, 0.75, 0.62]), bad ? 0.62 : 0.5));
  }
  let gunH = (u) => (u.w ? u.K.h * 0.62 + 0.6 : u.K.squad ? 2 : (u.K.air || 0) + (u.K.air ? 2.2 : u.K.h * 0.6)),
    bodyH = (u) => (u.w ? 3 : u.K.squad ? 1.6 : (u.K.air || 0) + (u.K.air ? 2.6 : u.K.h * 0.45));
  function hear2(list2, t) {
    for (let e of list2) {
      let show = e.x == null || seen(e.x, e.y) || (e.id && s.byId.get(e.id)?.team === 0),
        near2 = e.x == null ? 0 : sat4(1.25 - hypot9(e.x - look2.x, e.y - look2.y) / look2.d);
      if (!show && e.type !== 'impact' && e.type !== 'over') continue;
      let b = e.id && s.byId.get(e.id);
      if (e.type === 'fire' && b) {
        let f2 = b.w ? 3 : b.K.squad ? 1.3 : b.K.r * 1.4,
          p = FW(e.x, e.y, gunH(b)).add(V3(-sin11(b.turret) * f2, 0, -cos11(b.turret) * f2));
        boom.burst({ kind: 'muzzle', t, p, k: e.k, seed: e.id, dir: null, tool: e.tool });
      } else if (e.type === 'hit') {
        let o = s.byId.get(e.to);
        boom.burst({
          kind: 'hit',
          t,
          p: FW(e.x, e.y, o ? (o.K.squad ? 0.8 : bodyH(o) * 0.9) : 0.3),
          k: e.k,
          seed: (e.x * 31 + e.y * 17) | 0,
          dir: null,
        });
      } else if (e.type === 'claw')
        for (let i = 0; i < 2; i++)
          boom.burst({ kind: 'hit', t: t + i * 0.07, p: FW(e.x, e.y, 2.2 + i), k: 1, seed: (e.x * 31 + i * 9) | 0, dir: null });
      else if (e.type === 'burst')
        (boom.burst({
          kind: 'shell',
          t,
          p: FW(e.x, e.y, 0.3 + (e.air || 0)),
          k: e.r / 5 + 0.25,
          seed: (e.x * 31 + e.y * 17) | 0,
          dir: null,
        }),
          e.air || boom.scar(FW(e.x, e.y, 0.05), e.r * 0.6, (e.x * 7 + e.y) | 0));
      else if (e.type === 'death' && b) {
        let K2 = b.K;
        ((!K2.squad || b.kp > 1) &&
          boom.burst({
            kind: K2.squad ? 'marine' : K2.air ? 'air' : 'vehicle',
            t,
            p: FW(e.x, e.y, bodyH(b)),
            k: K2.squad ? 0.34 : 0.55 + 0.55 * e.k,
            seed: e.id,
            dir: V3(-b.ky, 0, -b.kx),
          }),
          !K2.squad && !K2.air && boom.scar(FW(e.x, e.y, 0.05), K2.r * 1.5, e.id),
          (shake += 0.45 * e.k * near2));
      } else if (e.type === 'fall' && b) {
        let h = built.get(b.id);
        if (h) {
          let dir = V3(-b.ky, 0, -b.kx);
          if (e.sold) boom.burst({ kind: 'marine', t, p: FW(b.x, b.y, 2), k: 1, seed: b.id, dir: null });
          else {
            let fuel = b.K.fuel && b.built >= 1;
            (boom.burst({
              kind: fuel ? 'fuel' : 'building',
              t,
              p: FW(b.x, b.y, 2),
              k: fuel ? b.K.fuel / 9 : b.kind === 'keystone' ? 2.2 : b.K.gun ? 0.7 : 1.25,
              seed: b.id * 7,
              dir,
            }),
              b.kind === 'keystone' && boom.burst({ kind: 'fuel', t: t + 0.7, p: FW(b.x, b.y, 2), k: 1.05, seed: b.id * 9, dir }));
          }
          if (
            (boom.shatter({ geometry: h.g, matrix: h.m.matrix.clone(), t, dir, k: e.sold ? 0.7 : b.K.fuel ? 1.5 : 1, seed: b.id }),
            (shake += (e.sold ? 0.2 : 1.2) * near2),
            drop(b.id),
            !e.sold && b.K.kind)
          ) {
            let g = kit.ruin(b.K.kind, LOOK[b.K.kind]);
            g.scale(b.K.scale, b.K.scale, b.K.scale);
            let m = new Mesh(repaint(g, tc(b.team)), mat);
            ((m.name = 'Ruin'),
              stand(m, b.x, b.y, b.rot),
              m.layers.enable(1),
              world.add(m),
              ruins.push({ m, t, x: b.x, y: b.y, rot: b.rot }));
          }
        }
      } else if (e.type === 'impact') {
        let p = FW(e.x, e.y, 1);
        (boom.burst({ kind: 'fuel', t, p, k: 1.7, seed: (e.x * 13) | 0, dir: null }),
          boom.burst({ kind: 'building', t: t + 0.04, p, k: 2.2, seed: (e.y * 17) | 0, dir: null }),
          boom.scar(FW(e.x, e.y, 0.05), 13, 7),
          (shake += 2.6 * max12(0.35, near2)));
      } else
        e.type === 'done' && b
          ? flashes.push({ x: b.x, y: b.y, r: b.r, t, team: b.team })
          : e.type === 'made' && flashes.push({ x: e.x, y: e.y, r: 3.4, t, team: e.team });
    }
  }
  let MB = new Matrix4(),
    AX = V3(),
    PB = V3();
  function blow(m, u, i, sc, floorY) {
    let k = u.id * 13.7 + i * 5.3,
      h1 = hash2(k),
      h2 = hash2(k + 1.3),
      h3 = hash2(k + 2.9),
      h4 = hash2(k + 4.1),
      pw = 0.6 + 0.5 * u.kp;
    PB.setFromMatrixPosition(m);
    let rest = floorY + 0.45 * sc,
      h0 = max12(0, PB.y - rest),
      vy = (3 + 9 * h1) * pw * sqrt7(sc),
      tl = (vy + sqrt7(vy * vy + 2 * GRAV2 * h0)) / GRAV2,
      tt = min12(u.dead, tl),
      sx = (u.kx * (2 + 5 * h2) + (h3 - 0.5) * 7) * pw * sc * 1.5,
      sy = (u.ky * (2 + 5 * h2) + (h4 - 0.5) * 7) * pw * sc * 1.5;
    ((PB.x -= sy * tt),
      (PB.z -= sx * tt),
      (PB.y = max12(rest, PB.y + vy * tt - 0.5 * GRAV2 * tt * tt)),
      AX.set(h2 - 0.5, h3 - 0.5, h4 - 0.5).normalize(),
      MB.makeRotationAxis(AX, (2 + 6 * h1) * tt),
      m.setPosition(0, 0, 0),
      m.premultiply(MB),
      m.setPosition(PB));
  }
  let frustum = new Frustum(),
    sphere = new Sphere(),
    basis = () => (portrait ? { a: 0, pitch: 0.96 } : { a: PI10 / 2, pitch: 0.92 }),
    far = 0;
  function frame(t, dt, alpha, sel, opt = {}) {
    let b = basis(),
      yaw = b.a + look2.yaw,
      pitch = b.pitch + look2.pitch,
      k = 1 - exp3(-dt * 14);
    ((look2.x += (aimAt.x - look2.x) * k), (look2.y += (aimAt.y - look2.y) * k), (look2.d += (aimAt.d - look2.d) * k));
    let c = FW(look2.x, look2.y);
    ((c.y = groundSmooth(c)), (shake = min12(2.4, shake) * exp3(-dt * 5)));
    let j = (shake + boom.shake()) * look2.d * 0.0035;
    (cam.position.set(c.x + sin11(yaw) * cos11(pitch) * look2.d, c.y + sin11(pitch) * look2.d, c.z + cos11(yaw) * cos11(pitch) * look2.d),
      (cam.position.x += j * sin11(t * 169)),
      (cam.position.y += j * sin11(t * 92)),
      cam.lookAt(c),
      cam.updateMatrixWorld(),
      cam.matrixWorldInverse.copy(cam.matrixWorld).invert(),
      frustum.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)),
      fog(dt),
      ore(),
      F3.begin(),
      boom.begin(t, cam, look2));
    for (let q in marks) marks[q].count = 0;
    tr.count = 0;
    let st = s.storm.k;
    paper.env.storm.value.set(st, t);
    let mpp = 2 * look2.d * Math.tan((cam.fov * PI10) / 360);
    (paper.env.drift.value.set(portrait ? -look2.y : look2.x, (portrait ? look2.x : look2.y) / sin11(pitch), mpp),
      paper.env.haze.value.set(150 - 30 * st, 0.0011 + 0.0016 * st),
      men.begin(t),
      cars.begin(t));
    let inView = (x, y, h, r2) => (sphere.center.set(-y, h, -x), (sphere.radius = r2), frustum.intersectsSphere(sphere));
    for (let f2 of ores) f2.m.visible = inView(f2.x, f2.y, 1, f2.r + 7);
    for (let w of s.works) {
      if (!w.alive || !(w.team === 0 || w.known)) continue;
      let q = house(w),
        m = q.m.material.uniforms,
        on = w.built < 1;
      if (
        ((m.cut.value = on ? 0.4 + (q.top + 0.6) * w.built : 999),
        (m.glow.value = on ? 0.75 + 0.25 * sin11(t * 9 + w.id) : (w.flash < 0.12, 0)),
        (q.m.visible = inView(w.x, w.y, q.top / 2, w.r + q.top)),
        !q.m.visible)
      )
        continue;
      if (on) {
        let a = (w.rot * PI10) / 180,
          u = sin11(t * 2.3 + w.id) * w.r * 0.8,
          v = cos11(t * 3.7 + w.id) * w.r * 0.42,
          px = w.x + cos11(a) * u - sin11(a) * v,
          py = w.y + sin11(a) * u + cos11(a) * v,
          top = m.cut.value;
        (PP.copy(FW(px, py, top + 1.3)),
          mark('box', 2892336, PP, 1.5, 0.9, 1.5, -a),
          mark('box', 16760906, FW(px, py, top + 0.5), 0.28, 1.1, 0.28),
          floor8(t * 9 + w.id) !== w.sp &&
            ((w.sp = floor8(t * 9 + w.id)), boom.burst({ kind: 'hit', t, p: FW(px, py, top), k: 0.3, seed: w.sp, dir: null })));
        for (let i = 0; i < w.c.length; i++) {
          let [x, y, r2] = w.c[i];
          mark('ring', 16756800, FW(x, y, 0.16), r2 + 0.7);
        }
      }
      if (w.K.fleet != null && (w.built > 0.35 || !on)) {
        stand2(w, q);
        let act2 = w.kick < min12(1.2, w.K.rate) ? w.kick / 1.38 : -1;
        cars.put(w.K.fleet, tc(w.team), M, {
          moving: !1,
          phase: 0,
          action: act2,
          yaw: wrap2(w.turret - 0),
          tone: on ? [0.5, 0.42, 0.4] : WHITE3,
          flash: sat4(1 - w.flash * 6) * 0.6,
          dist: cam.position.distanceTo(PP),
          id: w.id,
        });
      }
      let hurtK = w.hp / w.max;
      if (!on && hurtK < 0.6) {
        let n = hurtK < 0.3 ? 2 : 1;
        for (let i = 0; i < n; i++) {
          let [x, y, r2] = w.c[(w.id + i) % w.c.length];
          boom.wreck(
            FW(x + cos11(w.id + i) * r2 * 0.35, y + sin11(w.id + i) * r2 * 0.35, q.top * 0.42),
            hurtK < 0.3 ? 0.6 : 0.36,
            hurtK < 0.3 ? 6 : 28,
            w.id * 3 + i,
          );
        }
      }
      if (
        (w.kind === 'smelter' &&
          !on &&
          w.busy > s.time - 2.5 &&
          known(w.x, w.y) &&
          boom.wreck(FW(w.x - cos11(w.h) * 3, w.y - sin11(w.h) * 3, q.top * 0.9), 0.36, 60, w.id * 5),
        w.kind === 'link' && !on)
      ) {
        let S0 = s.side[w.team];
        for (let i = 0; i < 5; i++)
          S0.charge * 5 > i &&
            mark('ball', S0.charge >= 1 && sin11(t * 8) > 0 ? 16777215 : 16760906, FW(w.x, w.y, q.top * (0.3 + i * 0.14)), 0.55);
      }
      if (sel.has(w.id)) {
        for (let [x, y, r2] of w.c) mark('ring', 16774108, FW(x, y, 0.18), r2 + 1);
        (w.K.aura && dots(w.x, w.y, w.K.aura, 10354600, t),
          w.K.range && dots(w.x, w.y, w.K.range, 16774108, t),
          w.rally && (line(w.x, w.y, w.rally[0], w.rally[1], 16774108), mark('ring', 16774108, FW(...w.rally, 0.2), 2)));
      }
    }
    for (let [id] of built) s.byId.get(id) || drop(id);
    for (let i = ruins.length - 1; i >= 0; i--) {
      let r2 = ruins[i],
        a = t - r2.t;
      (a > 26 &&
        (stand(r2.m, r2.x, r2.y, r2.rot, -(a - 26) * 0.55), a > 40 && (world.remove(r2.m), r2.m.geometry.dispose(), ruins.splice(i, 1))),
        (r2.m.visible = known(r2.x, r2.y)));
    }
    for (let i = flashes.length - 1; i >= 0; i--) {
      let f2 = flashes[i],
        a = (t - f2.t) / 0.9;
      if (a > 1 || a < 0) {
        flashes.splice(i, 1);
        continue;
      }
      mark('ring', TEAMC[tc(f2.team)], FW(f2.x, f2.y, 0.3), f2.r * (0.6 + a * 0.9));
    }
    for (let u of s.units) {
      let K2 = u.K,
        x = u.px + (u.x - u.px) * alpha,
        y = u.py + (u.y - u.py) * alpha;
      if (u.team && !(u.alive ? seen(x, y) : known(x, y) && (u.seenDead || (u.seenDead = seen(x, y))))) continue;
      let hi = K2.air || 0;
      if ((PP.copy(FW(x, y)), !inView(x, y, PP.y + hi + 2, K2.squad ? 6 : 14))) continue;
      let flash = u.alive ? sat4(1 - u.flash * 6) * 0.7 : 0,
        picked = sel.has(u.id);
      (u.vh == null && (u.vh = u.h),
        (u.vh += wrap2(u.h - u.vh) * min12(1, dt * 16)),
        u.vt == null && (u.vt = u.turret),
        (u.vt += wrap2(u.turret - u.vt) * min12(1, dt * 18)));
      let hd = u.alive ? u.vh : u.h,
        td = u.vt;
      if (K2.squad) {
        let moving = u.alive && u.walk > 0.6,
          face = moving || !u.target ? hd : td;
        if (u.alive) E.set(0, face + PI10, 0, 'YXZ');
        else {
          let h1 = hash2(u.id * 7.3),
            h2 = hash2(u.id * 3.1 + 5),
            vy = (2.5 + 4 * h1) * min12(u.kp, 1.8),
            tl = max12(0.5, (2 * vy) / GRAV2),
            f2 = sat4(u.dead / tl),
            tt = f2 * tl,
            dd = (1.5 + 4.5 * h2) * u.kp * f2;
          (PP.copy(FW(x + u.kx * dd, y + u.ky * dd)),
            (PP.y += vy * tt - 0.5 * GRAV2 * tt * tt + 0.45 * f2 - max12(0, u.dead - 4.5) * 0.5),
            E.set(-(1.45 * f2 + (u.kp > 0.9 ? 6.283 * (1 + floor8(h1 * 2)) * f2 : 0)), atan25(u.ky, u.kx) + PI10 + (h2 - 0.5), 0, 'YXZ'));
        }
        M.compose(PP, Q.setFromEuler(E), S.setScalar(1));
        let fr2 = u.alive
            ? moving
              ? RUN + ((((u.phase * NRUN) % NRUN) + NRUN) % NRUN)
              : u.low
                ? PRONE
              : u.target
                ? u.cov || u.id % 2
                  ? CROUCH
                  : AIM
                : IDLE
            : IDLE,
          tn = u.alive ? TONE[tc(u.team)] : BURNT;
        (men.put(M, fr2, tn[0], tn[1], tn[2], flash, cam.position.distanceTo(PP), u.id),
          u.alive && picked && mark('ring', opt.bad ? 16732726 : 16774108, PP.setY(PP.y + 0.13), 1.4));
        continue;
      }
      let dead = !u.alive,
        walker = K2.type === 'Meks',
        sc = FLEET[K2.fleet].scale,
        floorY = PP.y,
        near2 = null,
        left = 1;
      if (dead) {
        let w = s.wrecks.find((w2) => w2.id === u.id);
        if (((left = w ? sat4(w.t / w.max) : 0), !w && u.dead > 4 && ((u.sink = (u.sink || 0) + dt), u.sink > 4))) continue;
      }
      if (
        ((PP.y += hi * (1 - (dead ? sat4(u.dead / 1.3) ** 2 : 0)) + (hi && !dead ? 0.35 * sin11(t * 1.7 + u.id) : 0) - (u.sink || 0) * 0.5),
        dead)
      ) {
        let f2 = sat4(u.dead / 1.1);
        E.set(walker ? -f2 * 0.5 : 0, u.h, walker ? f2 * (u.id % 2 ? 1.3 : -1.3) : f2 * (hash2(u.id) - 0.5) * 0.5, 'YXZ');
      } else {
        let a = (u.spd || 0) - (u.vs || 0);
        ((u.vs = (u.vs || 0) + a * min12(1, dt * 5)),
          E.set((hi ? -0.02 * (u.spd || 0) : 0) - sat4(abs9(a) / 6) * 0.12 * Math.sign(a), hd, hi ? wrap2(u.h - hd) * 0.6 : 0, 'YXZ'));
      }
      let dist = cam.position.distanceTo(PP),
        rate = K2.rate || 1,
        cyc = K2.haul ? 1.38 : min12(1.38, rate),
        digging = K2.haul && u.digging > s.time - 0.3,
        act2 = digging ? (t * 0.8) % 1 : u.kick < cyc ? u.kick / cyc : -1;
      if (
        (M.compose(PP, Q.setFromEuler(E), S.setScalar(1)),
        cars.put(K2.fleet, tc(u.team), M, {
          moving: !dead && (hi > 0 || u.walk > 0.35),
          phase: hi ? t / 1.12 + u.id * 0.31 : u.phase * 0.5,
          action: dead ? -1 : act2,
          yaw: hi || K2.haul ? 0 : wrap2(td - hd),
          tone: dead ? [0.16, 0.14, 0.15] : u.fresh > s.time - 0.5 ? [1.25, 1.2, 1.1] : WHITE3,
          flash,
          dist,
          id: u.id,
          age: dead ? u.dead : void 0,
          place: dead
            ? (i, m) => {
                i > 0 && blow(m, u, i, 0.55 + 0.4 * sc, floorY);
              }
            : null,
        }),
        dead)
      ) {
        (!u.sink &&
          u.dead < 15 &&
          boom.fire(
            PP.x,
            floorY + 0.4 + 0.3 * sc,
            PP.z,
            min12(0.62, 0.2 + 0.3 * sc) * (0.5 + 0.5 * left) * (1 - sat4((u.dead - 9) / 6) * 0.7),
            u.dead,
            7,
            u.id,
          ),
          left > 0 && left < 1 && !K2.air && dots(x, y, K2.r + 1.4, 16760906, t, 8));
        continue;
      }
      if (
        (hi && boom.blob(FW(x, y, 0.12), K2.r * 0.8, K2.r * 0.8, 0.34),
        picked && mark('ring', opt.bad ? 16732726 : 16774108, FW(x, y, 0.14), K2.r * 1.45),
        picked && K2.aura && dots(x, y, K2.aura, 10354600, t),
        u.mended > s.time - 0.2 &&
          floor8(t * 3 + u.id) % 3 === 0 &&
          mark('box', 10354600, FW(x, y, K2.h + 1 + ((t * 2 + u.id) % 1) * 1.4), 0.22, 0.7, 0.22),
        digging &&
          floor8(t * 5 + u.id) !== u.sp &&
          ((u.sp = floor8(t * 5 + u.id)),
          boom.burst({
            kind: 'hit',
            t,
            p: FW(x + cos11(u.h) * (K2.r + 0.8), y + sin11(u.h) * (K2.r + 0.8), 0.4),
            k: 0.8,
            seed: u.sp * 7 + u.id,
            dir: null,
          })),
        K2.haul && u.load > 4)
      ) {
        let n = Math.ceil((u.load / K2.haul) * 7);
        for (let i = 0; i < n; i++) {
          let a = i * 2.4,
            r2 = 0.32 * sqrt7(i),
            bx = x - cos11(hd) * (1.25 + cos11(a) * r2) - sin11(hd) * sin11(a) * r2,
            by = y - sin11(hd) * (1.25 + cos11(a) * r2) + cos11(hd) * sin11(a) * r2;
          mark('ball', 4146536, FW(bx, by, 2.7 + (i > 4 ? 0.35 : 0)), 0.34);
        }
      }
      !hi &&
        u.walk > 0.8 &&
        boom.dust(FW(x - cos11(u.h) * K2.r, y - sin11(u.h) * K2.r, 0.3), (t * 1.3 + u.id * 0.37) % 1, u.id, 0.32 + 0.26 * sc, 1);
    }
    (men.end(), cars.end());
    for (let id of sel) {
      let u = s.byId.get(id);
      !u?.u ||
        !u.alive ||
        !(u.order === 'go' || u.order === 'push') ||
        mark('disc', u.order === 'go' ? 10479871 : 16774108, FW(u.gx, u.gy, 0.2), 0.55);
    }
    for (let q of s.shots) {
      if (tr.count >= 400) break;
      let tt = q.t + alpha * 0.05;
      if (tt < 0) continue;
      let u = min12(1, tt / q.T),
        by = s.byId.get(q.by),
        to = s.byId.get(q.to);
      if (!seen(q.x0 + (q.x1 - q.x0) * u, q.y0 + (q.y1 - q.y0) * u)) continue;
      let a = FW(q.x0, q.y0, by ? gunH(by) : 3),
        b2 = FW(q.x1, q.y1, to?.alive ? bodyH(to) : 0.4),
        arc = q.lob ? min12(24, 5 + q.T * 7) : q.tool === 'rocket' ? 1.6 : q.splash ? 1.4 : 0,
        at = (v, o) => {
          if ((o.lerpVectors(a, b2, v), (o.y += arc * 4 * v * (1 - v)), q.tool === 'rocket' && !q.lob)) {
            let n = sin11(v * 9 + q.by) * (1 - v) * 0.7 * q.side;
            ((o.x += n), (o.z += n * 0.4));
          }
          return o;
        };
      (at(u, PP),
        at(min12(1, u + 0.02), D2).sub(PP),
        D2.lengthSq() < 1e-6 && D2.subVectors(b2, a),
        D2.normalize(),
        Q.setFromUnitVectors(Zup, D2));
      let T0 = q.tool,
        wd = T0 === 'rail' ? 0.16 : T0 === 'heavy' ? 0.36 : T0 === 'rocket' ? 0.34 : T0 === 'twin' ? 0.2 : 0.11,
        ln = T0 === 'rail' ? 11 : T0 === 'heavy' ? 1.7 : T0 === 'rocket' ? 1.3 : T0 === 'twin' ? 2.4 : 1.9;
      if (
        (M3.compose(PP, Q, S.set(wd, wd, ln)),
        tr.setMatrixAt(tr.count, M3),
        tr.setColorAt(
          tr.count++,
          col.setHex(T0 === 'rail' ? (tc(q.team) ? 16762032 : 13171711) : T0 === 'rocket' ? 15984338 : tc(q.team) ? 16738868 : 16767091),
        ),
        T0 === 'rocket')
      ) {
        let o = V3();
        for (let i = 1; i < 6; i++) {
          let v = u - ((i * 0.032) / max12(0.3, q.T)) * 1;
          if (v <= 0) break;
          (at(v, o), mark('ball', i === 1 ? 16758346 : 15126456, o, 0.2 + i * 0.09));
        }
      }
    }
    for (let q of s.slugs) {
      if (q.team && s.fogOn && !known(q.x, q.y)) continue;
      let left = 1 - q.t / q.T;
      if (left > 0) {
        for (let i = 0; i < 3; i++) mark('ring', 16730666, FW(q.x, q.y, 0.3), 15 * ((left * 2 + i / 3) % 1) + 1);
        if ((dots(q.x, q.y, 15, 16730666, t, 20), left < 0.16)) {
          let h = (left / 0.16) * 260;
          (PP.copy(FW(q.x + h * 0.22, q.y - h * 0.1, h)),
            M3.compose(PP, Q.setFromUnitVectors(Zup, V3(0.1, 1, -0.22).normalize()), S.set(1.3, 1.3, 70)),
            tr.setMatrixAt(tr.count, M3),
            tr.setColorAt(tr.count++, col.setHex(16773320)));
        }
      }
    }
    if (ghost) {
      let G2 = ghost;
      let K2 = WORKS[G2.kind];
      (K2.range || K2.aura) && dots(G2.x, G2.y, K2.range || K2.aura, 16774108, t);
      for (let [d, r2] of K2.foot)
        mark(
          'ring',
          G2.bad ? 16732726 : 8388576,
          FW(G2.x + cos11((G2.rot * PI10) / 180) * d, G2.y + sin11((G2.rot * PI10) / 180) * d, 0.25),
          r2 + 0.6,
        );
    }
    if (opt.landing) for (let i = 0; i < 3; i++) mark('ring', 16732726, FW(...opt.landing, 0.25), 5 + ((t * 5 + i * 5) % 15));
    for (let e of opt.pings || []) {
      let a = (t - e.t) / 0.6;
      if (a >= 0 && a < 1)
        for (let i = 0; i < 2; i++) {
          let r2 = (1 - a) * (3.4 - i) + 0.5;
          mark('ring', e.c, FW(e.x, e.y, 0.24), r2);
        }
    }
    for (let q of [tr, ...Object.values(marks)])
      ((q.visible = q.count > 0), q.count && ((q.instanceMatrix.needsUpdate = !0), (q.instanceColor.needsUpdate = !0)));
    (F3.end(),
      boom.end(),
      paper.env.dof.value.set(look2.d, lens ? 0.007 : 0),
      paper.frame(c, !1, Math.ceil(max12(46, min12(190, look2.d * (portrait ? 0.66 : 0.72))) / 12) * 12));
  }
  let gy = null,
    groundSmooth = (c) => {
      let g = min12(3, c.y);
      return ((gy = gy == null ? g : gy + (g - gy) * 0.08), gy);
    };
  function stand2(w, q) {
    (PP.copy(FW(w.x, w.y, 0.85 * (w.built < 1 ? w.built : 1))),
      w.built < 1 && (PP.y -= (1 - w.built) * 3),
      M.compose(PP, Q.setFromEuler(E.set(0, 0, 0)), S.setScalar(1)));
  }
  function dots(x, y, r2, c, t, n = 26) {
    for (let i = 0; i < n; i++) {
      let a = (i / n) * 2 * PI10 + t * 0.15;
      mark('disc', c, FW(x + cos11(a) * r2, y + sin11(a) * r2, 0.22), 0.3);
    }
  }
  function line(ax, ay, bx, by, c) {
    let n = max12(2, floor8(hypot9(bx - ax, by - ay) / 2.6));
    for (let i = 1; i < n; i++) mark('disc', c, FW(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n, 0.2), 0.26);
  }
  function resize(w0 = innerWidth, h0 = innerHeight) {
    let ratio = min12(max12(devicePixelRatio || 1, 1.4), 2, sqrt7((23e5 * quality) / (w0 * h0))),
      w = floor8(w0 * ratio),
      h = floor8(h0 * ratio);
    (renderer.setSize(w, h, !1),
      paper.size(w, h),
      (cam.aspect = w / h),
      (portrait = w0 < h0),
      (cam.fov = portrait ? 44 : 34),
      cam.updateProjectionMatrix(),
      (api.w = w0),
      (api.h = h0));
  }
  function portraits(size2 = 168) {
    let r2 = new WebGLRenderer({ antialias: !0, alpha: !0, preserveDrawingBuffer: !0 });
    r2.setSize(size2, size2);
    let sc = new Scene(),
      cm = new PerspectiveCamera(20, 1, 1, 400),
      mt = new MeshStandardMaterial({ vertexColors: !0, flatShading: !0, roughness: 0.72, metalness: 0.05 });
    sc.add(new HemisphereLight(16771538, 8013362, 1.7));
    let k = new DirectionalLight(16773338, 3.4);
    (k.position.set(-5, 8, 6), sc.add(k));
    let rim = new DirectionalLight(16747098, 1.6);
    (rim.position.set(6, 3, -6), sc.add(rim));
    let out2 = {},
      shot = (o, lo, hi, yaw, name) => {
        let c = V3((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, (lo.z + hi.z) / 2),
          R = hypot9(hi.x - lo.x, hi.y - lo.y, hi.z - lo.z) / 2,
          d = (R / sin11((10 * PI10) / 180)) * 0.86;
        (cm.position.set(c.x + sin11(yaw) * d * 0.8, c.y + d * 0.5, c.z + cos11(yaw) * d * 0.8),
          cm.lookAt(c),
          sc.add(o),
          r2.render(sc, cm),
          (out2[name] = r2.domElement.toDataURL('image/webp', 0.85)),
          sc.remove(o));
      };
    for (let id in WORKS) {
      if (WORKS[id].fleet != null) continue;
      let g = shape(id, 0, id.length),
        m = new Mesh(g, mt);
      shot(m, g.boundingBox.min, g.boundingBox.max, 0.7, id);
    }
    let vehicle = (i, name, yaw = PI10 - 0.6) => {
      let m = fleet.mesh(i, 0, mt),
        L = new Matrix4(),
        U = fleet.units[i];
      (m.skeleton.bones.forEach((b, j) => {
        (fleet.part(i, j, 0, 0, 0, L), b.matrixWorld.copy(L));
      }),
        shot(m, V3(...U.lo), V3(...U.hi), yaw, name),
        m.skeleton.dispose());
    };
    for (let id in UNITS) UNITS[id].fleet != null && vehicle(UNITS[id].fleet, id);
    (vehicle(WORKS.sentry.fleet, 'sentry'), vehicle(WORKS.quill.fleet, 'quill'));
    {
      let g = marineGeometries(data.poses, 3, 0)[AIM];
      if (g) {
        (repaintMan(g), g.computeBoundingBox());
        let grp = new Group();
        for (let [x, z, ry] of [
          [0, 0.4, 0.2],
          [-1.5, -0.6, 0.5],
          [1.5, -0.7, -0.2],
        ]) {
          let m = new Mesh(g, mt);
          (m.position.set(x, 0, z), (m.rotation.y = ry), grp.add(m));
        }
        shot(grp, V3(-2, 0, -1), V3(2, 3.1, 1), 0.25, 'marine');
      }
    }
    return (r2.dispose(), r2.forceContextLoss(), out2);
  }
  function repaintMan(g) {
    let a = g.attributes.color.array;
    for (let i = 0; i < a.length; i += 3)
      a[i] > 0.85 && a[i + 1] < 0.5 && a[i + 2] < 0.2 && ((a[i] = 0.05), (a[i + 1] = 0.5), (a[i + 2] = 0.44));
  }
  let ray = new Raycaster(),
    plane = new Plane(V3(0, 1, 0), 0),
    hitP = V3(),
    api = {
      settle() {
        fogNew = !0;
      },
      frame,
      hear: hear2,
      resize,
      look: look2,
      aimAt,
      setMatch,
      setGhost,
      portraits,
      info: renderer.info,
      renderer,
      w: 1,
      h: 1,
      set flip(v) {
        flip = v ? 1 : 0;
      },
      get lens() {
        return lens;
      },
      set lens(v) {
        lens = v;
      },
      get quality() {
        return quality;
      },
      set quality(q) {
        ((quality = q), (paper.smooth = q > 0.55), resize());
      },
      get portrait() {
        return portrait;
      },
      jump(x, y, d) {
        ((aimAt.x = look2.x = x), (aimAt.y = look2.y = y), d && (aimAt.d = look2.d = d), (gy = null));
      },
      shake(v) {
        shake += v;
      },
      screen(x, y, h = 0) {
        let q = FW(x, y, h).project(cam);
        return [(q.x * 0.5 + 0.5) * api.w, (0.5 - 0.5 * q.y) * api.h, q.z < 1];
      },
      pick(px, py) {
        return (
          ray.setFromCamera({ x: (px / api.w) * 2 - 1, y: 1 - (py / api.h) * 2 }, cam),
          (plane.constant = -(gy || 0)),
          ray.ray.intersectPlane(plane, hitP) ? [-hitP.z, -hitP.x] : null
        );
      },
      corners() {
        return [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ].map(([x, y]) => api.pick(x * api.w, y * api.h));
      },
      clamp() {
        ((aimAt.d = max12(46, min12(portrait ? 270 : 190, aimAt.d))),
          (aimAt.x = max12(-F.W / 2 + 4, min12(F.W / 2 - 4, aimAt.x))),
          (aimAt.y = max12(-F.H / 2 + 4, min12(F.H / 2 - 4, aimAt.y))));
      },
    };
  return api;
}
