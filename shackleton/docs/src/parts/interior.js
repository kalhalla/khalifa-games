  // ============================================================
  // WRECK INTERIOR — ITS OWN LEVEL (v0.6.0 blockout)
  //
  // The hatch no longer opens onto rooms built into the crater scene:
  // it fades to black and loads the interior as a separate level with
  // its own floor, walls, lights and SET CAMERAS. Plain shapes only —
  // this build exists to walk the layout and judge the cameras before
  // any detail goes in.
  //
  //   colour key   grey = structure · blue = device / puzzle station
  //                orange = loose part to carry · purple = memory spot
  //                red = blocked
  //
  // Lives 3 km from the crater (WL_ORIGIN) so nothing distance-based
  // in the crater (interactables, robots, panels) can reach in; the
  // crater's top-level objects and sun are hidden while inside.
  //
  // Enabled with ?wreck2 (hatch → this level). ?wreck2=in starts here.
  // Without the flag the v0.5 hull and its puzzles are untouched, so
  // the main progression keeps working while the blockout is judged.
  //
  // Layout along the hull (local +X, 0 → 42 m), floor y = 0 is the
  // collapsed decking 1.2 m above the curved hull bottom; hull radius
  // 4.5 m → walkable chord ±3.05 m, ~7.8 m to the hull top.
  //   S0  0–7    breach — the side rip you came in through
  //   S1  7–17   corridor between fallen deck plates
  //   S2  17–25  life support — O₂ stabiliser (scene 3)
  //   S3  25–36  cargo bay — structural brace (scene 4)
  //   S4  36–41  crew quarters — memory spot
  //   S5  41     tail bulkhead — sealed (engine bay)
  // ============================================================
  const WRECK_LEVEL_FLAG = (location.search.match(/[?&]wreck2(=(\w+))?/) || null);
  // v0.16.0: the new interior is the game's wreck. Going in through the
  // hatch (or walking in through any gap in the hull) loads it. ?oldwreck
  // keeps the old walk-in interior for comparison.
  const WRECK_LEVEL_ENABLED = !/[?&]oldwreck\b/.test(location.search);
  const WL_ORIGIN = new THREE.Vector3(3000, 0, 3000);
  const WL_R = 4.5, WL_AXIS_Y = 3.3, WL_HALF_W = 3.05, WL_LEN = 44;
  // v0.9.0 "TARDIS": the interior is laid out in the design units above,
  // then every plan dimension (X and Z, positions and sizes) is multiplied
  // by WL_K so there is room to move. Heights stay real, except walls.
  const WL_K = 1.5;
  const WL_AXIS_Y2 = WL_AXIS_Y * 1.25;
  const WL_R2 = Math.hypot(WL_HALF_W * WL_K, WL_AXIS_Y2);   // hull still meets the deck edge
  const level = { id: 'crater', fading: false };

  const WL_LIGHT_K = 0.5;   // v0.23.1: wreck room lights, scaled against a darker ambient
  const wreckLevel = (function () {
    const root = new THREE.Group();
    root.position.copy(WL_ORIGIN);
    root.visible = false;
    root.name = 'wreckLevel';
    scene.add(root);

    const M = (c) => new THREE.MeshPhongMaterial({ color: c, flatShading: true, shininess: 0 });
    const matHull = M(0x5d6066), matWall = M(0x7b7f86), matFloor = M(0x4a4d52);
    const matDev = M(0x3f78c8), matPart = M(0xe0832f), matMem = M(0x8a5cc8), matBlock = M(0xb3393a);
    const matPanel = M(0x8f959c), matSeat = M(0x2f3136);
    const boxes = [];   // local colliders → registered on enter

    function box(w, h, d, x, y, z, mat, opts) {
      w *= WL_K; d *= WL_K; x *= WL_K; z *= WL_K;
      if (h >= 5) h *= 1.32;                       // walls and bulkheads reach the taller hull
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y + h / 2, z);
      if (opts && opts.ry) m.rotation.y = opts.ry;
      m.castShadow = true; m.receiveShadow = true;
      root.add(m);
      if (!opts || opts.solid !== false) {
        boxes.push({ x, z, hx: w / 2, hz: d / 2, yaw: (opts && opts.ry) || 0,
                     y0: y, y1: y + h, walkable: !!(opts && opts.walk) });
      }
      return m;
    }
    // Floating label for the walkthrough.
    // Blockout notes. v0.9.6: the tag is sized to its text (long ones were
    // being cropped), drawn at one constant on-screen size from every
    // camera, and only shown when he is near it.
    const labels = [];
    const SHOW_LABELS = /[?&](debug|wreck2)\b/.test(location.search);   // v0.19.1: blockout notes are dev-only
    function label(text, x, y, z, col) {
      const c = document.createElement('canvas');
      let g = c.getContext('2d'); g.font = '30px monospace';
      c.width = Math.ceil(g.measureText(text).width) + 36; c.height = 56;
      g = c.getContext('2d');
      g.fillStyle = 'rgba(10,12,16,0.78)'; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = col || '#f0c674'; g.font = '30px monospace'; g.textAlign = 'center';
      g.fillText(text, c.width / 2, 39);
      const tex = new THREE.CanvasTexture(c);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, sizeAttenuation: false }));
      const hgt = 0.03;
      sp.scale.set(hgt * c.width / c.height, hgt, 1); sp.position.set(x * WL_K, y, z * WL_K); sp.renderOrder = 997;
      if (SHOW_LABELS) { root.add(sp); labels.push(sp); }
      return sp;
    }

    // ── Hull: 14-sided tube seen from inside, lying along X ──
    const hullGeo = new THREE.CylinderGeometry(WL_R2, WL_R2, WL_LEN * WL_K, 14, 1, true);
    hullGeo.rotateZ(Math.PI / 2);
    const hull = new THREE.Mesh(hullGeo, new THREE.MeshPhongMaterial({
      color: 0x5d6066, flatShading: true, shininess: 0, side: THREE.BackSide }));
    hull.position.set(WL_LEN * WL_K / 2, WL_AXIS_Y2, 0);
    hull.receiveShadow = true;
    root.add(hull);
    // Decking floor + side walls (the chord edges) + end caps.
    box(WL_LEN, 0.2, WL_HALF_W * 2, WL_LEN / 2, -0.2, 0, matFloor, { solid: false });
    box(WL_LEN, 8, 0.2, WL_LEN / 2, 0, WL_HALF_W + 0.1, matHull, { solid: true });
    box(WL_LEN, 8, 0.2, WL_LEN / 2, 0, -WL_HALF_W - 0.1, matHull, { solid: true });
    box(0.3, 8, WL_HALF_W * 2, -0.15, 0, 0, matHull);
    // Bulkheads with a doorway (1.7 wide × 2.4 high) at each section break.
    function bulkhead(x, doorZ) {
      const dz = doorZ || 0, half = 0.85;
      const leftW = (WL_HALF_W + dz) - half, rightW = (WL_HALF_W - dz) - half;
      box(0.25, 7.6, leftW, x, 0, -WL_HALF_W + leftW / 2, matWall);
      box(0.25, 7.6, rightW, x, 0, WL_HALF_W - rightW / 2, matWall);
      box(0.25, 5.2, half * 2, x, 2.4, dz, matWall, { solid: false });   // lintel
    }
    // v0.9.2 layout, nose (x = 0) to tail. Upright, this was top to bottom:
    // flight deck, crew quarters, life support, airlock, cargo, engines.
    // The ship was meant to be tipped over as a habitat and crashed
    // half-converted: life support and the airlock have their habitat
    // floor panels down (tidy); the rest is still in flight layout, sideways.
    bulkhead(7, 0.5); bulkhead(14, -0.6); bulkhead(23, 0.4); bulkhead(30, -0.4);
    box(0.4, 8, WL_HALF_W * 2, 43.2, 0, 0, matBlock);
    label('sealed: engine bay', 42.4, 2.6, 0, '#ff8a80');

    // ── Flight deck (new): crushed nose, seats on the wall, the radio ──
    box(1.6, 5.5, 3.4, 0.9, 0, -1.2, matHull, { ry: 0.35 });              // crushed nose structure
    box(1.2, 5.5, 2.6, 0.8, 0, 1.9, matHull, { ry: -0.3 });
    box(1.6, 1.0, 0.8, 3.0, 0, -2.3, matDev);                             // radio console
    // v0.23.5: the 0.5 m slot between the console and the hull wall is too
    // narrow for him, but the two colliders pushed him opposite ways and the
    // console won — he could slide in behind it, half inside the wall.
    boxes.push({ x: 3.0 * WL_K, z: (-2.7 - WL_HALF_W) / 2 * WL_K, hx: 0.8 * WL_K, hz: (WL_HALF_W - 2.7) / 2 * WL_K, yaw: 0, y0: 0, y1: 1.0, walkable: false });
    box(0.9, 1.1, 0.9, 4.4, 2.3, 2.55, matSeat, { solid: false });        // flight seats, bolted to the wall,
    box(0.9, 1.1, 0.9, 4.4, 4.0, 2.55, matSeat, { solid: false });        //   facing the nose
    box(1.3, 0.4, 1.0, 5.3, 0, 0.9, matWall, { walk: true });             // fallen panel
    label('radio', 3.4, 3.0, -1.4, '#9cc4ff');
    label('flight seats', 4.4, 5.4, 1.9, '#c8ccd2');

    // ── Crew quarters: unconverted, a fallen deck plate pinches the way ──
    box(4, 6.5, 0.25, 9.5, 0, -1.3, matWall);                             // deck plate (was a floor)
    box(1.4, 0.42, 1.1, 10.6, 0, 0.6, matWall, { walk: true });           // debris to step over
    box(6.2, 0.16, 0.5, 10.5, 2.9, 0.1, matWall, { solid: false });       // deck ladder, now horizontal
    box(2.0, 0.6, 0.8, 11.2, 2.4, 2.6, matWall, { solid: false });        // bunks, on the wall
    box(2.0, 0.6, 0.8, 11.2, 4.0, 2.6, matWall, { solid: false });
    box(1.6, 0.1, 1.0, 8.6, 3.3, 1.6, matWall, { solid: false });         // fold-down table, hanging
    box(0.8, 1.9, 0.6, 12.8, 0, -2.6, matMem);                            // personal locker — M08 site, dormant in the demo
    label('locker (memory)', 11.4, 3.3, -1.7, '#d2b6ff');

    // ── Life support (Scene 3, Puzzle A): converted, floor panels down ──
    box(8.6, 0.05, 5.7, 18.5, -0.04, 0, matPanel, { solid: false });          // habitat floor panels
    label('Puzzle A: O₂ stabiliser', 14.9, 2.6, 1.6, '#9cc4ff');

    // ── Airlock and suit bay (new): the way in. Converted. ──
    box(6.6, 0.05, 5.7, 26.5, -0.04, 0, matPanel, { solid: false });          // habitat floor panels
    // v0.20.0: no breach — the hull is sealed here; the way in is the airlock chamber (see airlockCycle)
    box(0.7, 1.9, 0.5, 24.3, 0, 2.7, matWall);                            // suit racks
    box(0.7, 1.9, 0.5, 25.3, 0, 2.7, matWall);
    box(0.7, 1.9, 0.5, 26.3, 0, 2.7, matWall);
    box(0.8, 1.4, 0.6, 28.6, 0, 2.65, matDev);                            // suit O₂ refill point
    box(1.2, 0.5, 0.9, 28.9, 0, -1.2, matWall, { walk: true });           // fallen locker (v0.20.0: clear of the airlock chamber)
    label('way out', 26.5, 3.6, -2.2);
    label('← nose        tail →', 26.5, 4.5, 2.4, '#c8ccd2');

    // ── Cargo bay (Scene 4, Puzzle B): unconverted ──
    box(2.2, 1.6, 1.4, 33.4, 0, 2.0, matWall, { walk: false });           // cargo crates
    box(1.4, 0.8, 1.4, 35.6, 0, 2.2, matWall, { walk: true });            // climbable step
    box(11.5, 0.07, 0.3, 36.8, 0, 0.3, matWall, { solid: false });        // cargo lift rail, along the floor
    label('Puzzle B: brace', 37, 3.4, -1.5, '#9cc4ff');

    // ── Lights: dark interior, emergency red/amber, daylight at the rip ──
    const lights = [];
    function pl(c, i, d, x, y, z) {
      const l = new THREE.PointLight(c, i * WL_LIGHT_K, d * WL_K, 2);   // v0.23.1: brighter pools, less ambient
      l.position.set(x * WL_K, y, z * WL_K); root.add(l); lights.push(l); return l;
    }
    // v0.20.1 lighting: the rooms without power run on red emergency
    // light (flight deck, crew quarters, cargo bay, and life support until
    // the stabiliser is fixed — then it comes on white). The suit bay has
    // power: the airlock works. Detail comes from the lit control boards
    // (wreckBoards) and the chest lamp.
    const amb = new THREE.AmbientLight(0x2c2426, 0.32); root.add(amb);     // v0.23.1: was 0.55 — flat; now the lamps make the light
    pl(0xff2a1e, 2.0, 9, 3.6, 5.2, 0);                                   // flight deck — no power
    pl(0xff2a1e, 1.9, 8, 10.5, 5.5, 0.6);                                // crew quarters — no power
    const lsLight = pl(0xff2a1e, 2.0, 9, 18.5, 5.0, -0.3);               // life support — white once fixed
    pl(0xdfe8ff, 1.4, 8, 28.2, 5.0, 1.2);                                // suit bay — powered
    pl(0xff2a1e, 2.0, 10, 34, 5.8, 0.5);                                 // cargo bay — no power
    pl(0xffb347, 1.0, 9, 40, 4.8, 0);                                    //   amber near the sealed tail
    // Helmet lamp — follows the astronaut's head, casts the only moving shadows.
    const lamp = new THREE.SpotLight(0xfff4dc, 1.6, 15, 0.52, 0.55, 1.6);
    lamp.shadow.mapSize.set(512, 512);
    lamp.shadow.bias = -0.0008; lamp.shadow.normalBias = 0.02;        // v0.22.3: no acne under the chest lamp
    lamp.shadow.camera.near = 0.3;
    // v0.9.1: the lamp is a chest light and is on outdoors too. It only
    // casts shadows indoors (a second shadow pass over the whole crater
    // is too dear on phones). It stays visible so entering the wreck does
    // not change the light count; "off" is intensity 0.
    lamp.castShadow = false;
    scene.add(lamp); scene.add(lamp.target);
    // Glare seen when the camera looks into the lamp.
    const flare = (function () {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const g = c.getContext('2d');
      let gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      gr.addColorStop(0, 'rgba(255,252,240,1)'); gr.addColorStop(0.06, 'rgba(255,246,220,0.95)');
      gr.addColorStop(0.2, 'rgba(255,225,170,0.32)'); gr.addColorStop(0.5, 'rgba(255,200,130,0.08)');
      gr.addColorStop(1, 'rgba(255,190,120,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      g.save(); g.translate(128, 128); g.scale(1, 0.045);            // thin horizontal streak
      gr = g.createRadialGradient(0, 0, 0, 0, 0, 128);
      gr.addColorStop(0, 'rgba(255,250,235,0.9)'); gr.addColorStop(1, 'rgba(255,230,190,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 128, 0, Math.PI * 2); g.fill(); g.restore();
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c),
        blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, fog: false, toneMapped: false }));
      sp.renderOrder = 996; sp.visible = false;
      scene.add(sp);
      return sp;
    })();

    // ── Set cameras, one zone per section ──
    // fixed: camera holds a position and turns to keep him framed.
    // rail:  camera slides along X with him, from the side.
    const zones = [
      { name: 'flight deck',   x0: -1, x1: 7,  mode: 'fixed', pos: [6.3, 4.2, 2.4] },
      { name: 'crew quarters', x0: 7,  x1: 14, mode: 'fixed', pos: [13.4, 4.6, 2.4] },
      { name: 'life support',  x0: 14, x1: 23, mode: 'fixed', pos: [22.4, 5.3, 2.5] },
      { name: 'airlock',       x0: 23, x1: 30, mode: 'fixed', pos: [29.4, 4.6, 2.5] },
      { name: 'cargo bay',     x0: 30, x1: 37, mode: 'fixed', pos: [30.6, 5.8, 2.5] },
      { name: 'cargo bay aft', x0: 37, x1: 45, mode: 'fixed', pos: [34.5, 5.2, 2.5] },
    ];
    // Zones are written in design units; convert to metres here.
    for (const q of zones) {
      q.x0 *= WL_K; q.x1 *= WL_K;
      if (q.pos) { q.pos[0] *= WL_K; q.pos[2] *= WL_K; }
      if (q.clamp) { q.clamp[0] *= WL_K; q.clamp[1] *= WL_K; q.z *= WL_K; q.back *= 1.2; }
    }
    const SPAWN = { x: 26.5 * WL_K, z: -1.7 * WL_K, heading: 0 };
    const EXIT = { x: 26.5 * WL_K, z: -2.2 * WL_K };
    return { root, boxes, zones, lights, lsLight, lamp, flare, labels, SPAWN, EXIT };
  })();


  // ============================================================
  // WRECK INTERIOR DRESSING (v0.26.0)
  // Part 1 (wreckDress): live bits only: screens, lamp pools, the turning
  // beacon, and plain stand-in boxes for every solid prop. The stand-ins
  // exist so wreckPropColliders makes exactly the colliders it always has;
  // int_fitOut then removes them and builds the real rooms, merged into a
  // few meshes per room. Nothing in int_fitOut adds or moves a collider.
  // The ship was built to stand on its tail (nose = −x is "up"), so
  // stencils read sideways and seats hang on the bulkhead.
  // ============================================================
  const _wdStartChildren = wreckLevel.root.children.length;
  const wreckDress = (function () {
    const R = wreckLevel.root, K = WL_K, HW = WL_HALF_W * K - 0.02;   // inner wall plane, metres
    const X = (d) => d * K;
    const anim = [];                       // { tick(t) }
    function canvasTex(w, h, draw, rep) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      draw(c.getContext('2d'), w, h);
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
      if (rep) t.repeat.set(rep[0], rep[1]);
      return t;
    }
    const PM = (o) => new THREE.MeshPhongMaterial(Object.assign({ shininess: 0, flatShading: true }, o));
    // ── the blockout: walls, bulkheads, fallen deck and nose stay as dark
    // backing (they show as shadow gaps between panels); the rest is rebuilt ──
    const mBack = PM({ color: 0x1d1f23 });
    R.traverse(o => {
      if (!o.isMesh || !o.material || !o.material.color) return;
      const hex = o.material.color.getHex();
      if (o.geometry.type === 'CylinderGeometry') { o.material = PM({ color: 0x3c3f45, side: THREE.BackSide }); return; }   // hull tube
      if (o.geometry.type !== 'BoxGeometry') return;
      if (hex === 0x4a4d52) { o.position.y -= 0.14; o.material = mBack; }      // floor pan: 14 cm under the deck plates
      else if (o.geometry.parameters.height > 6) o.material = mBack;
      else o.visible = false;
    });
    function add(geo, mat, x, y, z, rx, ry, rz) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0);
      R.add(m); return m;
    }
    // ── stand-ins for solid props: centre x, z, half sizes, bottom, top ──
    const solids = [
      [23.4, -4.155, 0.5, 0.35, 0, 2.4], [24.65, -4.155, 0.5, 0.35, 0, 2.4], [25.9, -4.155, 0.5, 0.35, 0, 2.4], [27.15, -4.155, 0.5, 0.35, 0, 2.4],   // equipment racks
      [31.5, -4.105, 0.32, 0.32, 0, 1.8], [32.3, -4.105, 0.32, 0.32, 0, 1.8], [33.1, -4.105, 0.32, 0.32, 0, 1.8],                                       // scrubbers
      ...[36.45, 37.95, 39.45].flatMap(x => [[x, 4.005, 0.275, 0.19, 1.225, 1.975], [x, 4.005, 0.225, 0.15, 0.75, 1.25], [x, 4.305, 0.25, 0.125, 1.35, 1.95]]),   // hanging suits
      [46.8, 3.6, 0.6037, 0.6037, 0, 1.2], [48.3, 3.3, 0.5038, 0.5038, 0, 1.0], [47.4, 1.8, 0.5175, 0.5175, 0, 0.9], [49.5, -0.9, 0.4257, 0.4257, 0, 0.8],       // crates
      [46.5, -4.055, 0.3, 0.3, -0.005, 0.845], [47.2, -4.055, 0.3, 0.3, -0.005, 0.845], [47.9, -4.055, 0.3, 0.3, -0.005, 0.845],                       // drums
    ].map(([x, z, hx, hz, y0, y1]) => add(new THREE.BoxGeometry(hx * 2, y1 - y0, hz * 2), mBack, x, (y0 + y1) / 2, z));

    function screen(x, y, z, w, h, ry, lines, color) {
      const draw = (g, W, H) => {
        g.fillStyle = '#05100a'; g.fillRect(0, 0, W, H); g.fillStyle = color || '#4fd27a'; g.font = '700 24px monospace';
        (lines || []).forEach((l, i) => g.fillText(l, 12, 34 + i * 32));
        g.fillStyle = 'rgba(0,0,0,0.25)'; for (let yy = 0; yy < H; yy += 4) g.fillRect(0, yy, W, 1);
      }, tex = canvasTex(256, 160, draw);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
      m.material.toneMapped = false; m.position.set(x, y, z); m.rotation.y = ry || 0; R.add(m);
      m.userData.say = (l, c) => { lines = l; color = c; draw(tex.image.getContext('2d'), 256, 160); tex.needsUpdate = true; };      // new text on the same screen
      return m;
    }

    // ── lamp glow: soft additive pools, one mesh per room light and following it ──
    const roomLights = wreckLevel.lights;
    const nearestLight = (x, z) => { let b = null, bd = 1e9; for (const l of roomLights) { const d = Math.hypot(l.position.x - x, l.position.z - z); if (d < bd) { bd = d; b = l; } } return b; };
    const poolTex = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    const poolList = new Map();                    // light → [{ x, y, z, r, rot, k }]
    const follow = [];                             // { m, src, k, min }: materials that track a room light
    function pool(x, y, z, r, rot, src, k) { if (!poolList.has(src)) poolList.set(src, []); poolList.get(src).push({ x, y, z, r, rot, k }); }
    function buildPools(src, list, fixed) {
      const P = [], U = [], C = [], N = [], v = new THREE.Vector3(), e = new THREE.Euler();
      for (const q of list) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
        v.set(a * q.r, b * q.r, 0).applyEuler(e.set(q.rot[0], q.rot[1], q.rot[2])); P.push(v.x + q.x, v.y + q.y, v.z + q.z);
        U.push((a + 1) / 2, (b + 1) / 2); C.push(q.k, q.k, q.k); N.push(0, 1, 0);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      const m = new THREE.MeshBasicMaterial({ map: poolTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3 });
      if (fixed) m.color.setHex(fixed); else follow.push({ m, src, k: 1, min: 0, base: src.intensity });
      const me = add(g, m, 0, 0, 0); me.renderOrder = 2; return me;
    }
    for (const l of roomLights) pool(l.position.x, 0.03, l.position.z, 3.6, [-Math.PI / 2, 0, 0], l, 0.3);   // under each room light
    anim.push({ tick() { for (const q of follow) { const k = q.k * Math.min(1.4, q.src.intensity / Math.max(0.01, q.base)); q.m.color.copy(q.src.color).multiplyScalar(Math.max(q.min, k)); } } });

    // ── turning beacon at the sealed tail ──
    {
      const bl = new THREE.SpotLight(0xff3020, 2.2, 14, 0.35, 0.5, 1.5);
      bl.position.set(X(43.2) - 0.3, 5.4, 0); R.add(bl); R.add(bl.target);
      anim.push({ tick(t) { const a = t * 2.4; bl.target.position.set(bl.position.x - 4 * Math.cos(a), 2, Math.sin(a) * 4); } });
    }
    const t0 = performance.now();
    return { tick() { const t = (performance.now() - t0) / 1000; for (const a of anim) a.tick(t); },
      anim, solids, screen, pool, poolList, buildPools, follow, nearestLight, canvasTex, HW };
  })();

  // v0.21.2: every solid prop the dressing added gets a box collider, so he
  // cannot walk through crates, racks, lockers, drums, seats or consoles.
  // Thin things (cables, screens, strips, stencils, debris) are skipped;
  // low ones are walkable so a crate can be climbed.
  (function wreckPropColliders() {
    const R = wreckLevel.root; R.updateMatrixWorld(true);
    const bb = new THREE.Box3(), sz = new THREE.Vector3(), c = new THREE.Vector3();
    let n = 0;
    for (const o of R.children.slice(_wdStartChildren)) {
      if (o.isLight || o.isSprite || o.isPoints || o.isLine || !o.visible) continue;
      bb.setFromObject(o); if (bb.isEmpty()) continue;
      bb.getSize(sz); bb.getCenter(c);
      if (sz.y < 0.3 || Math.min(sz.x, sz.z) < 0.22 || Math.max(sz.x, sz.z) > 6) continue;
      if (bb.min.y - WL_ORIGIN.y > 1.4) continue;                 // overhead: shelves, bars, strips
      const h = bb.max.y - WL_ORIGIN.y;
      const col = addBoxCollider({ x: c.x, z: c.z, hx: sz.x / 2, hz: sz.z / 2, y0: bb.min.y, y1: bb.max.y, walkable: h < 1.3, tag: 'wreckProps' });
      col.level = 'wreck'; n++;
    }
    console.log('[wreck] prop colliders:', n);
  })();

  // ============================================================
  // WRECK INTERIOR, Part 2: the rooms (v0.26.0). Visual only. Runs after
  // wreckPropColliders on purpose: anything added here gets no collider.
  // Each room is a handful of merged meshes, so rooms out of view cost
  // nothing. Wall detail stands under 12 cm proud at body height.
  // ============================================================
  const int_G = (function () {               // small shape helpers
    // outline of a w×h rectangle with corners of radius r cut in n steps, counter-clockwise
    function ring(w, h, r, n) {
      if (n < 0) return [[w / 2, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2], [w / 2, -h / 2]];
      r = Math.max(0.002, Math.min(r, w / 2 - 0.001, h / 2 - 0.001)); const p = [];
      [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sy, q]) => {
        for (let i = 0; i <= n; i++) { const a = (q + i / n) * Math.PI / 2; p.push([sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r]); } });
      return p;
    }
    // stack of outlines [inset, z], facing +z, back at z = 0 (open)
    function loft(w, h, r, rings, n, cap) {
      if (n == null) n = Math.min(w, h) < 0.4 ? -1 : 1;                    // small ones: square corners
      const P = [], L = rings.map(([i, z]) => ring(w - 2 * i, h - 2 * i, r - i * 0.6, n).map(p => [p[0], p[1], z])), N = L[0].length;
      for (let k = 0; k < L.length - 1; k++) for (let j = 0; j < N; j++) { const a = L[k][j], b = L[k][(j + 1) % N], c = L[k + 1][(j + 1) % N], d = L[k + 1][j]; P.push(...a, ...b, ...c, ...a, ...c, ...d); }
      if (cap !== false) { const t = L[L.length - 1]; for (let j = 1; j < N - 1; j++) P.push(...t[0], ...t[j], ...t[j + 1]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
    }
    const plate = (w, h, t, r, n) => { const b = Math.min(t * 0.6, 0.022); return loft(w, h, r == null ? 0.05 : r, t > 0.08 ? [[0, 0], [0, t - b], [b, t]] : [[0, 0], [b, t]], n); };
    const tub = (w, h, t, r, m, d, n) => { const b = Math.min(t * 0.5, 0.02); return loft(w, h, r, [[0, 0], [b, t], [m, t], [m + d * 0.6, t - d]], n); };      // plate with a sunken middle
    const rim = (w, h, t, r, m, n) => { const b = Math.min(t * 0.5, 0.02); const g = loft(w, h, r, [[0, 0], [b, t], [m, t], [m + 0.01, 0]], n, false); g.userData.open = true; return g; };         // open frame
    const pad = (w, h, t, n) => n === 0 ? loft(w, h, Math.min(w, h) * 0.22, [[0, 0], [t * 1.1, t]], 1) : loft(w, h, Math.min(w, h) * 0.22, [[0, 0], [t * 0.3, t * 0.75], [t * 1.3, t]], n || 2);                                      // cushion
    const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    // bevelled box, but a plain one where the bevel would be under a centimetre or so on screen
    const rb = (w, h, d, v) => { const q = [w, h, d].sort((a, c) => a - c); return q[0] < 0.125 || q[2] < 0.24 ? bx(w, h, d) : AK.rbox(w, h, d, v); };
    const cyl = (r0, r1, h, n, open) => new THREE.CylinderGeometry(r0, r1, h, n || 8, 1, !!open);
    // grating bar across z: top and two sides, top at y = 0
    function bar(w, len, h) { const a = w / 2, z = len / 2, P = []; const q = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
      q([-a, 0, z], [a, 0, z], [a, 0, -z], [-a, 0, -z]); q([a, 0, z], [a, -h, z], [a, -h, -z], [a, 0, -z]); q([-a, 0, -z], [-a, -h, -z], [-a, -h, z], [-a, 0, z]);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; }
    const la = (p, n) => AK.lathe(p, Math.max(6, Math.round((n || 12) * 0.75))), cp = (a, b, h, n, v) => AK.cap(a, b, h, Math.max(5, Math.round((n || 10) * 0.8)), v);
    const tube = (pts, r, seg, rad) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg || 12, r, Math.min(rad || 4, 6), false);
    // extruded outline (x, y points), centred on z
    function slab(pts, d) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; }
    // flat lines drawn on a surface (facing +z): scratches, chalk, tape. paths: lists of [x, y]; w: width; taper: thin ends
    function strokes(paths, w, taper) { const P = []; for (const q of paths) for (let i = 0; i < q.length - 1; i++) { const [a, b] = [q[i], q[i + 1]], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2, ex = dx / l * w * 0.3, ey = dy / l * w * 0.3, k0 = taper && !i ? 0.2 : 1, k1 = taper && i === q.length - 2 ? 0.15 : 1;
        const A = [a[0] + nx * k0 - ex, a[1] + ny * k0 - ey, 0], B = [a[0] - nx * k0 - ex, a[1] - ny * k0 - ey, 0], C = [b[0] - nx * k1 + ex, b[1] - ny * k1 + ey, 0], D = [b[0] + nx * k1 + ex, b[1] + ny * k1 + ey, 0]; P.push(...A, ...B, ...C, ...A, ...C, ...D); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; }
    return { strokes, rb, la, cp, ring, loft, plate, tub, rim, pad, bx, cyl, bar, tube, slab };
  })();
  // darken a merged mesh towards the deck, the wall foot and the roof: cheap contact shade
  function int_shade(out) {
    const HW = WL_HALF_W * WL_K;
    for (const f in out) { if (f === 'glow' || f === 'gloss') continue;
      const p = out[f].geometry.attributes.position, c = out[f].geometry.attributes.color; let k;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = Math.abs(p.getZ(i));
        if (y < 0.03) k = 1 - 0.3 * Math.max(0, Math.min(1, (z - HW + 0.9) / 0.9));
        else k = 0.62 + 0.38 * Math.min(1, y / 1.1);
        if (y > 6) k *= Math.max(0.55, 1 - (y - 6) * 0.2);
        c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } }
    return out;
  }

  // drop triangles nobody can see: slivers, undersides on the deck, backs against a wall, tops of roof pipes
  function int_prune(out) {
    const HW = WL_HALF_W * WL_K, bulk = [7, 14, 23, 30, 43].map(d => d * WL_K);
    for (const f in out) {
      const g = out[f].geometry, A = g.attributes, p = A.position.array, n = p.length / 9, keep = [];
      for (let t = 0; t < n; t++) {
        const i = t * 9, ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2], vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-7) continue; nx /= l; ny /= l; nz /= l;
        const x = (p[i] + p[i + 3] + p[i + 6]) / 3, y = Math.max(p[i + 1], p[i + 4], p[i + 7]), z = (p[i + 2] + p[i + 5] + p[i + 8]) / 3;
        if (ny < -0.8 && y < 0.05) continue;
        if (ny > 0.3 && Math.min(p[i + 1], p[i + 4], p[i + 7]) > 7.7) continue;
        if (nz * Math.sign(z) > 0.6 && Math.abs(z) > HW - 0.32) continue;
        let hid = false; for (const bx of bulk) { const d = x - bx; if (Math.abs(d) < 0.32 && Math.abs(d) > 0.18 && nx * Math.sign(d) < -0.6 && y > 0.4) hid = true; }
        if (!hid) keep.push(t);
      }
      if (keep.length === n) continue;
      for (const k of ['position', 'normal', 'color']) { const a = A[k].array, o = new Float32Array(keep.length * 9); keep.forEach((t, j) => o.set(a.subarray(t * 9, t * 9 + 9), j * 9)); g.setAttribute(k, new THREE.BufferAttribute(o, 3)); }
    }
    return out;
  }

  // ── v0.27.0: the cheap way to draw a room ──
  // int_batch() takes the same add / frame calls as AK.batch, but builds ONE
  // solid mesh (matt paint, metal, glass and cloth differ only by a shine value
  // in the colour's fourth channel) plus one unlit mesh. Triangles no set
  // camera can ever face are dropped. Pieces added through .cast throw shadows,
  // as plain boxes and drums kept at the end of the same buffer: the shadow pass
  // draws only those, the picture only the rest.
  const int_mat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 34, specular: 0x7a7a7a });
  int_mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <specularmap_fragment>', 'float specularStrength = vColor.a;'); };
  int_mat.customProgramCacheKey = () => 'int-solid';
  const int_SHINE = { paint: 0.1, metal: 0.6, gloss: 1, cloth: 0 };
  // where the set cameras can be (metres, inside the level): one box per room, and the doorways other rooms are seen through
  const int_CAM = (function () {
    const K = WL_K, X = { flight: [0, 7], crew: [7, 14], life: [14, 23], air: [23, 30], cargo: [30, 43] }, D = [[7, 0.5], [14, -0.6], [23, 0.4], [30, -0.4]], o = {};
    for (const k in X) { const [a, b] = X[k]; o[k] = [[Math.max(a * K, 2.4) + 0.5, b * K - 0.5, 1.2, 7.7, -4.05, 4.05]];
      for (const [x, z] of D) if (x === a || x === b) o[k].push([x * K, x * K, 0, 2.5, z * K - 1.4, z * K + 1.4]); }
    const cx = 26.5 * K; o.chamber = [[cx - 1.4, cx + 1.4, 1.9, 3.2, -4.3, -0.75]];
    o.air.push([cx - 0.75, cx + 0.75, 0, 2.3, -0.6, -0.5]); o.any = [[0, 65, 0, 8, -4.2, 4.2]];
    return o;
  })();
  // the plain stand-in a piece throws its shadow with: null for anything thin or small
  function int_proxy(geo) {
    if (geo.userData.open) return null;
    const t = geo.type, q = geo.parameters || {};
    if (t === 'TorusGeometry' || t === 'ExtrudeGeometry' || t === 'PlaneGeometry' || t === 'CircleGeometry') return null;
    geo.computeBoundingBox(); const bb = geo.boundingBox, z = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()), o = [z.x, z.y, z.z].sort((a, b) => a - b);
    if (o[0] < 0.045 || o[1] < 0.11 || o[2] < 0.25) return null;
    if (t === 'TubeGeometry') return null;
    if (t === 'SphereGeometry') return new THREE.SphereGeometry(o[2] * 0.47, 6, 4).translate(c.x, c.y, c.z);
    if ((t === 'LatheGeometry' || t === 'CylinderGeometry') && Math.abs(z.x - z.z) < 0.25 * z.x) return new THREE.CylinderGeometry(z.x * 0.45, z.x * 0.47, z.y * 0.97, 7).translate(c.x, c.y, c.z);
    const k = (v) => Math.max(v * 0.517, v - 0.0337); return new THREE.BoxGeometry(k(z.x), k(z.y), k(z.z)).translate(c.x + 0.0011, c.y + 0.0013, c.z + 0.0017);
  }
  function int_batch() {
    const b = AK.batch(), sh = AK.batch(); let casts = false;
    const api = { frame(p, r, s) { b.frame(p, r, s); sh.frame(p, r, s); return api; }, add(...a) { b.add(...a); return api; },
      cast: { frame(p, r, s) { api.frame(p, r, s); return api.cast; }, add(geo, hex, fin, p, r, s) { b.add(geo, hex, fin, p, r, s); if (fin !== 'glow') { const q = int_proxy(geo); if (q) { sh.add(q, 0, 'paint', p, r, s); casts = true; } } return api.cast; } },
      // o.cams: camera boxes for the culling (see int_CAM), o.m: the parent's place in the level, o.shade: darken towards the deck
      build(parent, o) {
        o = o || {}; const out = b.build(null), res = {}; if (out.glow) { res.glow = out.glow; out.glow.castShadow = out.glow.receiveShadow = false; if (parent) parent.add(out.glow); }
        if (o.shade) int_shade(out);
        const P = [], N = [], C = [], I = [], HI = [], cams = o.cams || int_CAM.any, m = o.m, v = new THREE.Vector3(), w = new THREE.Vector3(); let nv = 0;
        const last = [];                                         // the previous triangle's corners: quads share two
        const vert = (p, i, nx, ny, nz, c, a) => { for (const L of last) if (L[0] === p[i] && L[1] === p[i + 1] && L[2] === p[i + 2] && L[3] === nx && L[4] === ny && L[5] === nz) return L[6];
          P.push(p[i], p[i + 1], p[i + 2]); N.push(nx, ny, nz, 0); C.push(c[i] * 255 + 0.5 | 0, c[i + 1] * 255 + 0.5 | 0, c[i + 2] * 255 + 0.5 | 0, a); return nv++; };
        for (const f of ['paint', 'metal', 'gloss', 'cloth']) { if (!out[f]) continue; const g = out[f].geometry.attributes, p = g.position.array, n = g.normal.array, c = g.color.array, flat = f === 'paint' || f === 'metal', a = Math.round(int_SHINE[f] * 255); last.length = 0;
          for (let i = 0; i < p.length; i += 9) {
            const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2], vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2];
            let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); if (l < 1e-7) continue; nx /= l; ny /= l; nz /= l;
            v.set(p[i], p[i + 1], p[i + 2]); w.set(nx, ny, nz); if (m) { v.applyMatrix4(m); w.transformDirection(m); }
            const d = w.dot(v) + 0.005; let see = false;
            for (const q of cams) if ((w.x > 0 ? q[1] : q[0]) * w.x + (w.y > 0 ? q[3] : q[2]) * w.y + (w.z > 0 ? q[5] : q[4]) * w.z > d) { see = true; break; }
            if (!see) continue;
            const F = [Math.round(nx * 127), Math.round(ny * 127), Math.round(nz * 127)], t = [];
            for (let k = 0; k < 9; k += 3) { const r = flat ? F : [Math.round(n[i + k] * 127), Math.round(n[i + k + 1] * 127), Math.round(n[i + k + 2] * 127)], id = vert(p, i + k, r[0], r[1], r[2], c, a); (o.high && Math.min(p[i + 1], p[i + 4], p[i + 7]) > o.high ? HI : I).push(id); t.push([p[i + k], p[i + k + 1], p[i + k + 2], r[0], r[1], r[2], id]); }
            last.length = 0; last.push(...t);
          } out[f].geometry.dispose(); }
        const low = I.length; for (const i of HI) I.push(i); const seen = I.length; let shadow = 0;
        if (casts && o.cast !== false) { const g = sh.build(null).paint.geometry.attributes.position.array; for (let i = 0; i < g.length; i += 3) { P.push(g[i], g[i + 1], g[i + 2]); N.push(0, 127, 0, 0); C.push(0, 0, 0, 0); I.push(nv++); } shadow = I.length - seen; }
        if (!nv) return res;
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(N), 4, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(C), 4, true));
        g.setIndex(new THREE.BufferAttribute(nv > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.setDrawRange(0, seen);
        const me = res.solid = new THREE.Mesh(g, int_mat); me.receiveShadow = true; me.castShadow = shadow > 0; me.name = 'int_solid';
        const rng = me.userData.rng = { low, seen, now: seen }; if (shadow) { me.onBeforeShadow = () => g.setDrawRange(seen, shadow); me.onAfterShadow = () => g.setDrawRange(0, rng.now); }
        if (parent) parent.add(me); return res;
      } };
    return api;
  }

  // ── which rooms can the camera see? ── Its own, and whatever shows through a
  // doorway (through two in a row, if they line up). Meshes of the others are
  // taken off the drawing layer: no picture, no shadow. Lights are never touched
  // (switching a light on or off would rebuild every shader).
  const int_see = (function () {
    const K = WL_K, order = ['flight', 'crew', 'life', 'air', 'cargo'], doors = [[7, 0.5], [14, -0.6], [23, 0.4], [30, -0.4]].map(([x, z]) => [x * K, z * K]), sets = [], on = {};
    const V = Array.from({ length: 8 }, () => new THREE.Vector3()), rooms = {}, ends = [0, ...doors.map(d => d[0]), 65], fr = new THREE.Frustum(), pm = new THREE.Matrix4(), hb = new THREE.Box3();
    // screen rectangle of a doorway (with its frame), cut by the view so far; false when nothing is left of it
    function through(cam, [x, z], r) {
      let near = false, a = 9, b = -9, c = 9, d = -9;
      for (let i = 0; i < 8; i++) { const v = V[i].set(WL_ORIGIN.x + x + (i & 1 ? 0.32 : -0.32), WL_ORIGIN.y + (i & 2 ? 2.85 : -0.15), WL_ORIGIN.z + z + (i & 4 ? 1.7 : -1.7)).applyMatrix4(cam.matrixWorldInverse);
        if (v.z > -0.1) { near = true; continue; } v.applyMatrix4(cam.projectionMatrix); a = Math.min(a, v.x); b = Math.max(b, v.x); c = Math.min(c, v.y); d = Math.max(d, v.y); }
      if (near) { if (a > b) return false; return r; }             // partly behind the camera: don't try to be clever
      const q = [Math.max(a, r[0]), Math.min(b, r[1]), Math.max(c, r[2]), Math.min(d, r[3])]; return q[0] < q[1] && q[2] < q[3] ? q : false;
    }
    function add(mesh, rooms) { sets.push([mesh, rooms, true]); }
    // everything under o goes to the rooms its size reaches into (40 cm or more)
    const bb = new THREE.Box3();
    function auto(o, only) { o.updateWorldMatrix(true, true); o.traverse(m => { if (!(m.isMesh || m.isSprite) || m.userData.intSet) return; m.userData.intSet = 1; if (only) return add(m, only);
      bb.setFromObject(m); const x0 = bb.min.x - WL_ORIGIN.x, x1 = bb.max.x - WL_ORIGIN.x, L = order.filter((k, i) => { const a = i ? doors[i - 1][0] : -9, b = i < 4 ? doors[i][0] : 99; return Math.min(x1, b) - Math.max(x0, a) > Math.min(0.4, (x1 - x0) * 0.5); });
      if (L.length && L.length < 5) add(m, L); }); }
    let late = false;
    function update(cam) {
      if (!late) { late = true; const g = wreckInterior.group; if (g) { auto(wreckInterior.statusLamp.parent, ['life']); auto(wreckInterior.beaconLamp, ['life']); } if (typeof braceV2 !== 'undefined' && braceV2) auto(braceV2.group, ['cargo']); }   // the puzzles are placed after this part runs
      const x = cam.position.x - WL_ORIGIN.x, z = cam.position.z - WL_ORIGIN.z, A = airlockCycle, inBox = Math.abs(x - A.CX) < 1.9 && z < A.ZI + 0.05 && cam.position.y < WL_ORIGIN.y + 3.3, open = A.A.innerT > 0.004 || A.A.innerOpen;
      for (const k of order) on[k] = false; on.chamber = inBox || open;
      if (inBox) on.air = true;                                    // the chamber stands on the suit bay's deck: its grating is part of that room
      if (!inBox || open) { let i = doors.filter(d => d[0] < x).length; on[order[i]] = true;
        let r = [-1, 1, -1, 1]; for (let j = i; j < 4 && (r = through(cam, doors[j], r)); j++) on[order[j + 1]] = true;
        r = [-1, 1, -1, 1]; for (let j = i - 1; j >= 0 && (r = through(cam, doors[j], r)); j--) on[order[j]] = true; }
      // the upper half of a room (above 3.2 m) sits at the end of its buffer: skip it when this view cannot reach that high
      fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const own = doors.filter(d => d[0] < x).length, cy = cam.position.y - WL_ORIGIN.y;
      order.forEach((k, i) => { const m = rooms[k]; if (!m || !on[k]) return; let hi = fr.intersectsBox(hb.set(V[0].set(WL_ORIGIN.x + ends[i], WL_ORIGIN.y + 3.2, WL_ORIGIN.z - 4.7), V[1].set(WL_ORIGIN.x + ends[i + 1], WL_ORIGIN.y + 10.3, WL_ORIGIN.z + 4.7)));
        if (hi && i !== own) { const d = doors[i > own ? i - 1 : i][0], far = i > own ? ends[i + 1] : ends[i], a = Math.abs(d - x) - 0.3; hi = a < 0.1 || cy + (2.75 - cy) * Math.abs(far - x) / a > 3.2; }   // the steepest line through the doorway
        const u = m.userData.rng; u.now = hi ? u.seen : u.low; m.geometry.setDrawRange(0, u.now); });
      for (const s of sets) { let v = false; for (const k of s[1]) if (on[k]) { v = true; break; } if (v !== s[2]) { s[2] = v; s[0].layers.mask = v ? 1 : 0; } }
    }
    const prev = scene.onBeforeRender;
    scene.onBeforeRender = function (r, s, cam, t) { if (prev) prev.call(this, r, s, cam, t); if (level.id === 'wreck') { try { update(cam); } catch (e) { if (!late.warned) { late = { warned: 1 }; console.warn('[wreck view]', e); } } } };
    return { add, auto, on, sets, rooms };
  })();

  const int_fitOut = (function () {
    const D = wreckDress, R = wreckLevel.root, K = WL_K, HW = D.HW, G = int_G, PI = Math.PI, C = AK.C;
    for (const m of D.solids) { R.remove(m); m.geometry.dispose(); }        // colliders are made; the real props follow
    let sd = 90817; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;      // own dice
    const _c = new THREE.Color();
    const tone = (hex, k) => _c.setHex(hex).multiplyScalar(k == null ? 0.93 + rnd() * 0.12 : k).getHex();
    const warm = (hex) => tone(hex);
    const TXT = 'rgba(226,222,208,0.9)', RUST = 'rgba(201,104,34,0.95)', INK = '#26272b', RED = '#b5301f';

    // ── a room: heavy = casts the chest lamp's shadow, deco = does not ──
    const rooms = [];
    function room(name, light) {
      const B = int_batch(), r = { name, light, all: B, heavy: B.cast, deco: B, strips: AK.batch(), dec: AK.decals(), nd: 0, ns: 0, leds: [] };
      r.stripK = 0.9; rooms.push(r); return r;
    }
    const lamps = (r, geo, p, rot, v) => { r.strips.add(geo, tone(0xffffff, v == null ? 1 : v), 'glow', p, rot); r.ns++; };
    const decal = (r, g, p, rot) => { r.dec.add(g, p, rot); r.nd++; };
    // placing on a side wall (side ±1): x along the ship, y up, out = metres proud of the wall
    const onWall = (b, side) => (geo, hex, fin, x, y, out, rz, s) => b.add(geo, hex, fin, [x, y, side * (HW - out)], [0, side > 0 ? PI : 0, rz || 0], s);
    const wallDecal = (r, side, g, x, y, out, rz) => decal(r, g, [x, y, side * (HW - out)], [0, side > 0 ? PI : 0, rz || 0]);
    // sideways lettering: its "up" points at the nose
    const wallText = (r, side, text, x, y, h, col, out) => wallDecal(r, side, AK.stencil(text, { h, color: col || TXT }), x, y, out == null ? 0.066 : out, side > 0 ? -PI / 2 : PI / 2);
    // placing on a bulkhead face (face ±1 = which way it looks along x)
    const onBulk = (b, x, face) => (geo, hex, fin, z, y, out, rz, s) => b.add(geo, hex, fin, [x + face * out, y, z], [0, face * PI / 2, rz || 0], s);
    const bulkDecal = (r, x, face, g, z, y, out, rz) => decal(r, g, [x + face * out, y, z], [0, face * PI / 2, rz || 0]);
    const flat = (b, geo, hex, fin, x, y, z, ry) => b.add(geo, hex, fin, [x, y, z], [-PI / 2, 0, ry || 0]);
    const flatDecal = (r, g, x, y, z, ry) => decal(r, g, [x, y, z], [-PI / 2, 0, ry || 0]);
    const cable = (r, pts, rad, hex, seg) => r.deco.add(G.tube(pts, rad || 0.025, Math.min(seg || 8, 8), 3), hex || 0x151619, 'cloth');
    const led = (r, x, y, z, ry, color, rate, ph) => r.leds.push({ x, y, z, ry, color, rate, ph });
    // screen with a bevelled housing; local z is the way it faces
    function crt(r, x, y, z, w, h, ry, lines, col) {
      const s = Math.sin(ry), c = Math.cos(ry);
      r.deco.add(G.rim(w + 0.14, h + 0.14, 0.06, 0.05, 0.075), C.dark, 'paint', [x - s * 0.02, y, z - c * 0.02], [0, ry, 0]);
      r.deco.add(G.rb(w + 0.12, h + 0.12, 0.05, 0.015), C.black, 'paint', [x - s * 0.04, y, z - c * 0.04], [0, ry, 0]);
      return D.screen(x, y, z, w, h, ry, lines, col);
    }

    const F = room('flight', 0), Q = room('crew', 1), L = room('life', 2), A = room('air', 3), H = room('cargo', 4);

    // ════════ STRUCTURE shared by all rooms ════════
    // ── deck: bevelled plates with dark gaps, and open grating lanes ──
    const boltG = new THREE.ConeGeometry(0.022, 0.012, 5, 1, true);
    function deck(r, x0, x1, hexes, lanes, size) {
      const zs = new Set([-4.56, 4.56]); for (const l of lanes) { zs.add(l[2]); zs.add(l[3]); }
      const edges = [...zs].sort((a, b) => a - b);
      for (let i = 0; i < edges.length - 1; i++) {
        const za = edges[i], zb = edges[i + 1], n = Math.max(1, Math.round((zb - za) / size)), dz = (zb - za) / n;
        for (let j = 0; j < n; j++) {
          const zc = za + (j + 0.5) * dz;
          let spans = [[x0, x1]];
          for (const l of lanes) if (zc > l[2] && zc < l[3]) spans = spans.flatMap(([a, b]) => [[a, Math.min(b, l[0])], [Math.max(a, l[1]), b]].filter(s => s[1] - s[0] > 0.1));
          for (const [a, b] of spans) {
            const m = Math.max(1, Math.round((b - a) / (size * 1.25))), off = m > 1 ? (rnd() - 0.5) * 0.5 : 0;
            for (let k = 0; k < m; k++) {
              const p = a + (b - a) * k / m + (k ? off : 0), q = a + (b - a) * (k + 1) / m + (k < m - 1 ? off : 0), w = q - p - 0.022;
              flat(r.deco, G.loft(w, dz - 0.022, 0.05, [[0, -0.05], [0.017, 0]], -1), tone(hexes[Math.floor(rnd() * hexes.length)]), 'paint', (p + q) / 2, 0, zc);
            }
          }
        }
      }
      for (const [a, b, z0, z1, trim] of lanes) {
        const w = z1 - z0, zc = (z0 + z1) / 2, n = Math.floor((b - a - 0.1) / 0.16), g = G.bar(0.045, w - 0.1, 0.045);
        for (let i = 0; i < n; i++) r.deco.add(g, tone(0x5a5d63, 0.94 + (i % 3) * 0.04), 'metal', [a + 0.1 + (i + 0.3) * (b - a - 0.12) / n, -0.004, zc]);
        for (const z of [z0 + 0.03, z1 - 0.03]) r.deco.add(G.rb(b - a, 0.06, 0.07, 0.012), trim || 0x3a3c41, 'paint', [(a + b) / 2, -0.024, z]);
        for (const x of [a + 0.03, b - 0.03]) r.deco.add(G.rb(0.07, 0.06, w, 0.012), trim || 0x3a3c41, 'paint', [x, -0.022, zc]);
        for (const [z, rad, hex] of [[zc - w * 0.2, 0.035, C.orange], [zc + w * 0.12, 0.028, C.steel]]) r.deco.add(G.cyl(rad, rad, b - a, 6, true), hex, 'paint', [(a + b) / 2, -0.095, z], [0, 0, PI / 2]);
      }
    }
    deck(F, 0.2, 10.3, [0x33363b, 0x393c41, 0x2e3136], [[2.9, 10.15, -0.35, 1.15]], 1.4);
    deck(Q, 10.7, 20.8, [0x39393b, 0x333437, 0x3d3c3b], [[10.85, 20.65, -0.55, 0.65]], 1.45);
    deck(L, 21.2, 34.3, [0x6c7073, 0x65696d, 0x727475], [[22.9, 33.9, -3.05, -2.35, 0x6d3a1c]], 1.75);
    deck(A, 34.7, 44.8, [0x8c8e8f, 0x84878a, 0x929290], [[38.15, 41.35, -0.36, 0.62, C.red], [38.2, 41.3, -4.4, -0.72, 0x4b4e54]], 1.6);
    deck(H, 45.2, 64.6, [0x3e3d3a, 0x37383b, 0x44423e], [[46.2, 53.2, -1.35, -0.45]], 1.6);

    // ── ribs, stringers, ring frames, roof conduits ──
    const ribGap = { '1': [[4.4, 8.5], [20.1, 24.9], [27.5, 31.0]], '-1': [[37.8, 41.7]] };
    const gapAt = (side, x) => ribGap[side].some(([a, b]) => x > a && x < b);
    const frames = [[F, [3.3, 6.9], 0.3, 10.3], [Q, [13.8, 17.4], 10.7, 20.8], [L, [24.3, 27.9, 31.4], 21.2, 34.3], [A, [37.5, 42.6], 34.7, 44.8], [H, [48.6, 53.1, 57.6, 62.1], 45.2, 64.5]];
    const flange = G.rb(0.42, 1, 0.05, 0.015);
    function rib(r, x, side, hex) {
      const y0 = gapAt(side, x) ? 2.95 : 0.02, h = 8.3 - y0, y = (8.3 + y0) / 2, W = onWall(r.deco, side);
      W(G.rb(0.44, h, 0.05, 0.015), tone(hex, 0.8), 'paint', x, y, 0.03);
      W(G.bx(0.16, h + 0.012, 0.2), tone(hex, 0.62), 'paint', x, y - 0.006, 0.1);
      W(G.rb(0.3, h + 0.024, 0.045, 0.016), hex, 'paint', x, y - 0.012, 0.205);
      for (const yy of [0.5, 3.3]) if (yy > y0) { W(G.plate(0.62, 0.42, 0.045, 0.12, -1), tone(hex, 0.85), 'paint', x, yy, 0.05); }
    }
    const RIB = { flight: 0x5a5e65, crew: 0x66625b, life: 0x6b7077, air: 0x9a9a96, cargo: 0x55554f };
    for (const [r, xs, x0, x1] of frames) {
      const hex = RIB[r.name];
      for (const side of [1, -1]) {
        for (const x of xs) rib(r, x, side, hex);
        const W = onWall(r.deco, side), len = x1 - x0, xc = (x0 + x1) / 2;
        for (const y of [3.3, 6.2]) W(G.bx(len, 0.13, 0.14), tone(hex, 0.75), 'paint', xc, y, 0.07);
        // cable tray under the lower stringer: a channel with three cables and clamps
        W(G.bx(len - 0.2, 0.17, 0.02), 0x222428, 'paint', xc, 3.12, 0.03); W(G.rb(len - 0.2, 0.03, 0.09, 0.008), tone(hex, 0.6), 'paint', xc, 3.03, 0.055);
        for (const [y, rad, h2] of [[3.07, 0.022, 0x151619], [3.12, 0.018, 0x7a2a1c], [3.17, 0.024, 0x2c3038]]) W(G.cyl(rad, rad, len - 0.3, 5, true), h2, 'cloth', xc, y, 0.06, PI / 2);
        for (let x = x0 + 0.7; x < x1 - 0.3; x += 3.1) W(G.rb(0.07, 0.2, 0.07, 0.012), 0x8b8f96, 'metal', x, 3.12, 0.073);
        // roof conduits
        r.deco.add(G.cyl(0.11, 0.11, len, 7, true), tone(hex, 0.7), 'paint', [xc, 8.75, side * 3.4], [0, 0, PI / 2]);
      }
      for (let x = Math.ceil(x0 / 4.5) * 4.5; x < x1; x += 9) r.deco.add(new THREE.TorusGeometry(WL_R2 - 0.14, 0.15, 3, 9, PI), tone(hex, 0.7), 'paint', [x, WL_AXIS_Y2, 0], [0, PI / 2, 0]);
    }

    // ── wall panels between the ribs. style: tech | pad | hab | cast | bare ──
    const ventG = new THREE.PlaneGeometry(0.34, 0.02);
    function vent(W, x, y, out, n, hex) { W(G.plate(0.44, n * 0.05 + 0.08, 0.018, 0.03), hex, 'paint', x, y, out); for (let i = 0; i < n; i++) W(ventG, 0x141518, 'paint', x, y + (i - (n - 1) / 2) * 0.05, out + 0.025); }
    function panels(r, side, a, b, st, low) {              // low = first height that may be panelled (boards sit below it)
      const W = onWall(r.deco, side), n = Math.max(1, Math.round((b - a) / 1.75)), w = (b - a) / n;
      for (let i = 0; i < n; i++) {
        const x = a + (i + 0.5) * w, d = rnd(), pw = w - 0.05;
        if (!low) W(G.bx(pw, 0.32, 0.09), tone(st.kick), 'paint', x, 0.2, 0);
        if (low) W(G.plate(pw, 2.4, 0.03, 0.05), tone(st.kick), 'paint', x, 1.3, 0);
        else if (st.kind === 'pad') {
          W(G.plate(pw, 2.42, 0.02, 0.06), tone(st.b), 'paint', x, 1.66, 0);
          for (let v = 0; v < 2; v++) for (let u = 0; u < 2; u++) W(G.pad(pw / 2 - 0.07, 1.12, 0.075, 0), tone(st.a, 0.9 + rnd() * 0.16), 'cloth', x + (u - 0.5) * (pw / 2 - 0.02), 1.07 + v * 1.18, 0.015);
        } else if (st.kind === 'bare') {
          if (d < 0.5) { W(G.tub(pw, 2.4, 0.07, 0.12, 0.13, 0.045), tone(st.a), 'paint', x, 1.65, 0); W(G.bx(pw - 0.34, 0.05, 0.03), tone(st.b), 'paint', x, 1.35, 0.03); W(G.bx(pw - 0.34, 0.05, 0.03), tone(st.b), 'paint', x, 1.95, 0.03); }
          else { const n2 = Math.floor(pw / 0.28); for (let k = 0; k < n2; k++) W(G.rb(0.1, 2.36, 0.05, 0.02), tone(st.b, 0.8), 'paint', x + (k - (n2 - 1) / 2) * 0.28, 1.64, 0.015);
            const l = Math.hypot(pw, 2.2) - 0.1, q = Math.atan2(2.2, pw); for (const s of [1, -1]) W(G.rb(l, 0.09, 0.035, 0.012), tone(st.a), 'paint', x, 1.64, 0.06 + s * 0.012, s * q); }
        } else if (st.kind === 'cast') {
          W(G.loft(pw, 2.42, 0.2, [[0, 0], [0.03, 0.095], [0.12, 0.095], [0.17, 0.045]], 2), tone(st.a), 'paint', x, 1.64, 0);
          if (d < 0.34) { vent(W, x, 0.86, 0.045, 5, tone(st.b)); W(G.plate(pw - 0.62, 0.5, 0.03, 0.08, 2), tone(st.a, 1.02), 'paint', x, 1.9, 0.045); }
          else if (d < 0.67) W(G.plate(pw - 0.6, 1.5, 0.03, 0.12, 2), tone(st.a, 0.97), 'paint', x, 1.64, 0.045);
          else { W(G.tub(pw - 0.6, 0.7, 0.045, 0.09, 0.05, 0.035, 2), tone(st.b), 'paint', x, 1.95, 0.045); W(G.rb(0.3, 0.035, 0.03, 0.01), C.red, 'paint', x, 1.95, 0.07); }
        } else {                                             // tech / hab: equipment doors with a shadow gap, split unevenly
          const s = d < 0.5 ? 0.62 : 0.38, w1 = pw * s - 0.02, w2 = pw * (1 - s) - 0.02;
          W(G.tub(w1, 1.52, 0.075, 0.09, 0.09, 0.03), tone(st.a), 'paint', x - pw / 2 + w1 / 2, 1.18, 0);
          W(G.plate(w2, 0.9, 0.06, 0.07, -1), tone(st.b), 'paint', x + pw / 2 - w2 / 2, 0.87, 0);
          W(G.plate(w2, 0.58, 0.05, 0.07, -1), tone(st.a), 'paint', x + pw / 2 - w2 / 2, 1.65, 0);
          W(G.plate(pw, 0.86, 0.055, 0.06, -1), tone(st.a), 'paint', x, 2.45, 0);
          W(G.rb(0.2, 0.035, 0.03, 0.01), C.steel, 'metal', x - pw / 2 + w1 / 2, 1.7, 0.075);
          if (w2 > 0.5) vent(W, x + pw / 2 - w2 / 2, 0.85, 0.058, 6, tone(st.b, 0.8));
        }
        W(G.plate(pw, 2.62, 0.055, 0.14, i % 2 ? 1 : -1), tone(st.u, 0.88 + rnd() * 0.14), 'paint', x, 4.76, 0);
        if (!(i % 2)) { const w3 = Math.min(w * 2, b - (x - w / 2)) - 0.05; W(G.plate(w3, 1.78, 0.05, 0.2, -1), tone(st.u, 0.75), 'paint', x - w / 2 + 0.025 + w3 / 2, 7.2, 0); }
      }
    }
    const ST = {
      flight: { kind: 'tech', a: 0x4c5057, b: 0x2f3237, u: 0x3c3f45, kick: 0x2b2d31 },
      crew: { kind: 'pad', a: 0x7c705d, b: 0x3f3d38, u: 0x504d46, kick: 0x3a3936 },
      life: { kind: 'hab', a: 0x74797c, b: 0x484d53, u: 0x5c6165, kick: 0x3c3f44 },
      air: { kind: 'cast', a: 0xb4b2ab, b: 0x8d9094, u: 0x9c9c98, kick: 0x4b4e53 },
      cargo: { kind: 'bare', a: 0x5f5c52, b: 0x3f4044, u: 0x45453f, kick: 0x33343a },
    };
    for (const [r, xs, x0, x1] of frames) for (const side of [1, -1]) {
      const cuts = [r === F ? 2.4 : x0, ...xs, x1];
      for (let i = 0; i < cuts.length - 1; i++) {
        const a = cuts[i] + (i ? 0.24 : 0.02), b = cuts[i + 1] - (i < cuts.length - 2 ? 0.24 : 0.02);
        const mid = (a + b) / 2, board = side > 0 && ((mid > 4.2 && mid < 8.6) || (a < 30 && b > 28.5));
        if (r === A && side < 0 && mid > 37.6 && mid < 42.5) { panels(r, side, a, b, Object.assign({}, ST.air, { kind: 'none' }), true); continue; }   // the chamber stands here
        panels(r, side, a, b, ST[r.name], board);
      }
    }

    // ── bulkheads: both faces, with a deep rounded door frame ──
    const hazT = (h, ratio, bg) => AK.stencil('', { kind: 'stripes', px: 32, ratio, h, color: '#d59a22', bg: bg || '#1a1a1c' });
    function bulkhead(xd, dzd, name, rA, rB) {               // rA: room on the −x side, rB on the +x side
      const x = xd * K, dz = dzd * K, dw = 0.85 * K, half = 0.1875;
      for (const [r, face] of [[rA, -1], [rB, 1]]) {
        const st = ST[r.name], B = onBulk(r.deco, x, face), hab = st.kind === 'cast' || st.kind === 'hab';
        for (const [z0, z1] of [[-4.5, dz - dw - 0.3], [dz + dw + 0.3, 4.5]]) {
          const w = z1 - z0, n = Math.max(1, Math.round(w / 1.6)), pw = w / n;
          for (let i = 0; i < n; i++) {
            const z = z0 + (i + 0.5) * pw, wall = face > 0 && ((xd === 7 && z < 0) || (xd === 23 && z < 0) || (xd === 30 && z > 0)) || (xd === 14 && face > 0 && z > 0.6);
            B(G.plate(pw - 0.04, 0.32, 0.04, 0.03), tone(st.kick), 'paint', z, 0.2, half);
            if (wall) B(G.plate(pw - 0.04, 2.5, 0.022, 0.08), tone(st.a, 0.72), 'paint', z, 1.67, half);        // boards and the stabiliser hang here: stay thin
            else if (hab) B(G.loft(pw - 0.04, 2.5, 0.18, [[0, 0], [0.028, 0.075], [0.12, 0.075], [0.16, 0.035]], 2), tone(st.a), 'paint', z, 1.67, half);
            else { B(G.tub(pw - 0.04, 1.6, 0.06, 0.1, 0.12, 0.035), tone(st.a), 'paint', z, 1.22, half); B(G.plate(pw - 0.04, 0.84, 0.05, 0.08), tone(st.b), 'paint', z, 2.5, half); }
          }
        }
        for (let i = 0; i < 5; i++) { const z = -3.6 + i * 1.8; B(G.plate(1.74, 2.3, 0.05, 0.14, -1), tone(st.u, 0.85 + rnd() * 0.15), 'paint', z, 4.95, half); } B(G.plate(8.8, 1.9, 0.05, 0.3), tone(st.u, 0.72), 'paint', 0, 7.12, half);
        B(G.rb(9.0, 0.16, 0.12, 0.03), tone(RIB[r.name], 0.8), 'paint', 0, 3.7, half + 0.04);
        // deck sign over the door
        B(G.plate(1.7, 0.56, 0.05, 0.08, 2), 0x24262a, 'paint', dz, 3.22, half);
        bulkDecal(r, x, face, AK.stencil(name, { h: 0.38, color: 'rgba(230,226,210,0.95)' }), dz, 3.22, half + 0.054);
        for (const s of [-1, 1]) B(boltG, C.steel, 'metal', dz + s * 0.77, 3.22, half + 0.056, 0);
        // hazard edging on the frame, both posts and the header
        for (const s of [-1, 1]) bulkDecal(r, x, face, hazT(0.13, 18), dz + s * (dw + 0.09), 1.2, 0.264, PI / 2);
        bulkDecal(r, x, face, hazT(0.13, 18), dz, 2.52, 0.264);
        for (const s of [-1, 1]) lamps(r, G.bx(0.05, 0.05, 0.34), [x + face * 0.275, 2.72, dz + s * 0.75], [0, 0, 0], 0.8);
      }
      // the frame itself belongs to the +x room
      const b = rB.heavy, post = G.rb(0.52, 2.44, 0.24, 0.035);
      for (const s of [-1, 1]) b.add(post, 0x3b3e43, 'paint', [x, 1.22, dz + s * (dw + 0.09)]);
      b.add(G.rb(0.52, 0.28, dw * 2 + 0.42, 0.035), 0x3b3e43, 'paint', [x, 2.53, dz]);
      b.add(G.rb(0.44, 0.09, dw * 2 + 0.3, 0.02), 0x2a2c30, 'paint', [x, 2.72, dz]);
      const arc = [[0, 0]]; for (let i = 0; i <= 4; i++) { const a = i / 4 * PI / 2; arc.push([0.34 - Math.sin(a) * 0.34, -0.34 + Math.cos(a) * 0.34]); } arc.reverse();
      const fil = G.slab(arc, 0.44); for (const s of [-1, 1]) b.add(fil, 0x34373c, 'paint', [x, 2.4, dz + s * (dw - 0.02)], [0, s > 0 ? PI / 2 : -PI / 2, 0]);
      flat(b, G.loft(0.5, dw * 2 - 0.06, 0.03, [[0, -0.02], [0, 0.004], [0.02, 0.012]]), 0x6d7076, 'metal', x, 0, dz);
      for (const s of [-1, 1]) rB.deco.add(G.rb(0.56, 0.5, 0.05, 0.012), C.amber, 'paint', [x, 1.35, dz + s * (dw + 0.225)]);      // grab plates
    }
    bulkhead(7, 0.5, 'DECK 6', F, Q); bulkhead(14, -0.6, 'DECK 5', Q, L); bulkhead(23, 0.4, 'DECK 4', L, A); bulkhead(30, -0.4, 'DECK 3', A, H);

    // ── caged wall lamps with a halo on the wall and a pool on the deck ──
    const roomAt = (x) => x < 10.5 ? F : x < 21 ? Q : x < 34.5 ? L : x < 45 ? A : H;
    [[2.4, 1], [5.0, -1], [9.6, -1], [12.4, 1], [15.4, -1], [21.2, -1], [17.6, 1], [24.4, 1], [28.8, -1], [31.6, 1], [33.8, -1], [37.2, 1], [40.6, -1]].forEach(([xd, side]) => {
      const x = xd * K, r = roomAt(x), W = onWall(r.deco, side), y = 4.1, src = D.nearestLight(x, side * HW);
      W(G.plate(0.86, 0.44, 0.05, 0.12, 1), 0x2b2d31, 'paint', x, y, 0.05); W(G.bx(0.66, 0.26, 0.1), 0x3a3d42, 'paint', x, y, 0.12);
      lamps(r, G.rb(0.54, 0.16, 0.05, 0.02), [x, y, side * (HW - 0.18)]);
      for (const dx of [-0.13, 0.13]) W(G.bx(0.022, 0.3, 0.03), 0x1a1b1e, 'paint', x + dx, y, 0.215);
      W(G.rb(0.72, 0.05, 0.2, 0.015), 0x2b2d31, 'paint', x, y + 0.17, 0.14);
      D.pool(x, y - 0.4, side * (HW - 0.115), 1.4, [0, side > 0 ? PI : 0, 0], src, 0.45);
      D.pool(x, 0.03, side * (HW - 1.3), 2.0, [-PI / 2, 0, 0], src, 0.32);
    });
    // long light strips in housings (white where there is power, dull red where not)
    function strip(r, x0, x1, y, side, v) { const W = onWall(r.deco, side); W(G.rb(x1 - x0 + 0.16, 0.16, 0.08, 0.025), 0x33363b, 'paint', (x0 + x1) / 2, y, 0.09); lamps(r, G.bx(x1 - x0, 0.06, 0.05), [(x0 + x1) / 2, y, side * (HW - 0.125)], null, v); }
    strip(Q, 11.4, 20.2, 6.42, -1, 0.75); strip(L, 22.0, 33.6, 6.42, -1); strip(L, 22.0, 33.6, 6.42, 1); strip(A, 35.2, 37.0, 3.5, 1); strip(A, 38.0, 42.2, 3.5, 1); strip(A, 35.2, 37.2, 3.5, -1); strip(A, 43.0, 44.4, 3.5, -1);

    // ── small shared props ──
    function hanging(r, x, z, len) { const s = (rnd() - 0.5) * 0.6; cable(r, [[x, 9.6, z], [x + s * 0.3, 9.6 - len * 0.4, z + s * 0.2], [x + s, 9.6 - len * 0.8, z + s * 0.5], [x + s * 1.3, 9.6 - len, z + s]], 0.025 + rnd() * 0.02); }
    for (let i = 0; i < 3; i++) { hanging(F, 2 + i * 2, -2 + rnd() * 4, 2 + rnd() * 2.5); hanging(Q, 12 + i * 2.4, 1 + rnd(), 1.5 + rnd() * 2); hanging(H, 47 + i * 4.5, 1.2, 1.5 + rnd() * 2.5); }
    function pipe(r, x0, x1, y, side, rad, hex, out) {        // pipe along a wall with clamps
      const W = onWall(r.deco, side); out = out || rad + 0.09;
      W(G.cyl(rad, rad, x1 - x0, 8, true), hex, 'cloth', (x0 + x1) / 2, y, out, PI / 2);
      for (let x = x0 + 0.5; x < x1; x += 2.2) { W(G.rb(0.07, rad * 2 + 0.07, rad * 2 + 0.06, 0.015), 0x2d2f34, 'paint', x, y, out); }
      for (const x of [x0, x1]) W(G.cyl(rad * 1.35, rad * 1.35, 0.07, 8), 0x7d8189, 'metal', x, y, out, PI / 2);
    }
    const wheelG = new THREE.TorusGeometry(0.11, 0.018, 3, 8), spokeG = G.bx(0.2, 0.022, 0.02);
    function handwheel(b, p, rot, s, hex) { b.add(wheelG, hex || C.red, 'paint', p, rot, s); b.add(spokeG, hex || C.red, 'paint', p, rot, s); b.add(spokeG, hex || C.red, 'paint', p, [rot[0], rot[1], (rot[2] || 0) + PI / 2], s); }
    function gauge(b, p, ry, rad, val) {                     // round dial with a needle
      const f = (o) => [p[0] + Math.sin(ry) * o, p[1], p[2] + Math.cos(ry) * o];
      b.add(G.loft(rad * 2, rad * 2, rad, [[0, 0], [0, 0.035], [rad * 0.12, 0.045], [rad * 0.2, 0.03]], 2), 0x26282c, 'paint', p, [0, ry, 0]);
      b.add(G.loft(rad * 1.62, rad * 1.62, rad, [[0, 0], [0.001, 0.001]], 2), 0xd8d2c0, 'paint', f(0.036), [0, ry, 0]);
      b.add(G.bx(rad * 0.07, rad * 0.8, 0.006), C.red, 'paint', f(0.043), [0, ry, val]);
    }
    function extinguisher(b, x, y, z, ry) {
      b.add(G.la([[0, 0], [0.066, 0], [0.072, 0.02], [0.072, 0.36], [0.05, 0.42], [0.025, 0.44], [0.025, 0.49], [0, 0.49]], 9), C.red, 'cloth', [x, y, z]);
      b.add(G.cyl(0.0735, 0.0735, 0.09, 9, true), C.bone, 'cloth', [x, y + 0.23, z]); b.add(G.bx(0.03, 0.03, 0.13), C.black, 'paint', [x, y + 0.5, z], [0.2, ry, 0]);
      b.add(G.tube([[x, y + 0.46, z], [x + 0.09, y + 0.4, z], [x + 0.095, y + 0.15, z]], 0.012, 7, 4), C.black, 'cloth');
    }
    function mug(b, x, y, z, hex, tip) { b.add(G.la([[0, 0.012], [0.038, 0.012], [0.04, 0.1], [0.046, 0.1], [0.044, 0], [0, 0]].reverse(), 9), hex, 'paint', [x, y + (tip ? 0.045 : 0), z], tip ? [PI / 2, 0, tip] : null); b.add(new THREE.TorusGeometry(0.03, 0.008, 3, 4, PI), hex, 'paint', [x, y + (tip ? 0.045 : 0.055), z - 0.044], tip ? [PI / 2, 0, tip] : [0, PI / 2, -PI / 2]); }
    function plant(b, x, y, z, s) {
      b.add(G.la([[0, 0], [0.1, 0], [0.135, 0.17], [0.15, 0.17], [0.15, 0.2], [0.12, 0.2], [0.11, 0.17], [0, 0.17]], 9), 0xa85a34, 'paint', [x, y, z], null, s); b.add(G.cyl(0.115, 0.115, 0.01, 9), 0x2a1d14, 'paint', [x, y + 0.172 * s, z], null, s);
      const leaf = new THREE.SphereGeometry(0.5, 5, 4); leaf.scale(0.13, 0.05, 0.36); leaf.translate(0, 0, 0.17);
      for (let i = 0; i < 11; i++) { const a = i * 2.4, up = 0.25 + (i % 4) * 0.28; b.add(leaf, tone([0x4f7f3a, 0x6b9a48, 0x3f6e38][i % 3]), 'cloth', [x, y + (0.2 + (i % 4) * 0.045) * s, z], [-up, a, 0], s * (0.75 + (i % 3) * 0.16)); }
    }
    const noteG = G.bx(0.1, 0.13, 0.004), photoG = G.bx(0.15, 0.11, 0.004);
    function litter(r, x0, x1, z0, z1, n) {                  // small things that fell and stayed
      for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0), a = rnd() * 6.28, k = i % 5;
        if (k === 0) r.deco.add(G.plate(0.35 + rnd() * 0.4, 0.22 + rnd() * 0.3, 0.03, 0.05), tone(0x6d7076), 'paint', [x, 0.004, z], [-PI / 2, 0, a]);
        else if (k === 1) r.deco.add(G.cyl(0.045, 0.045, 0.2, 7), tone(C.bone), 'paint', [x, 0.046, z], [PI / 2, 0, a]);
        else if (k === 2) r.deco.add(noteG, 0xcfcabb, 'paint', [x, 0.008 + rnd() * 0.004, z], [-PI / 2, 0, a], 2);
        else if (k === 3) { r.deco.add(G.rb(0.2, 0.11, 0.28, 0.02), 0x2f3237, 'paint', [x, 0.058, z], [0, a, 0]); r.deco.add(G.rb(0.205, 0.02, 0.05, 0.006), C.orange, 'paint', [x, 0.112, z], [0, a, 0]); }
        else r.deco.add(G.cyl(0.012, 0.012, 0.3, 5), C.steel, 'metal', [x, 0.014, z], [PI / 2, 0, a]); }
    }

    // ════════ FLIGHT DECK: crushed nose, dead cockpit, one live radio ════════
    {
      const r = F, b = r.heavy, d = r.deco;
      // the crushed nose is two leaning blocks: dress each front face with buckled plates and a deep cockpit window
      for (const [px, pz, yaw, hx, wid, winZ, seed] of [[1.35, -1.8, 0.35, 1.2, 5.1, 0.55, 1], [1.2, 2.85, -0.3, 0.9, 3.9, -0.2, 2]]) {
        d.frame([px, 0, pz], [0, yaw, 0]); b.frame([px, 0, pz], [0, yaw, 0]);
        const N = (g, hex, fin, z, y, out, rz, s) => d.add(g, hex, fin, [hx + out, y, z], [0, PI / 2, rz || 0], s);
        N(G.plate(wid - 0.1, 0.36, 0.06, 0.05), 0x2b2d31, 'paint', 0, 0.22, 0);
        const n = seed === 1 ? 3 : 2, w = wid / n;
        for (let i = 0; i < n; i++) {
          const z = (i - (n - 1) / 2) * w;
          N(G.tub(w - 0.08, 0.86, 0.085, 0.1, 0.1, 0.04), tone(0x5d6168), 'paint', z, 0.86, 0, (rnd() - 0.5) * 0.05);
          N(G.plate(w - 0.1, 1.15, 0.06, 0.1), tone(0x4d5056), 'paint', z, 5.0, 0.02, (rnd() - 0.5) * 0.16);
        }
        // instrument shelf: a sloped fascia with keys, toggles and dials
        N(G.rb(wid - 0.3, 0.1, 0.11, 0.025), 0x33363b, 'paint', 0, 1.4, 0.055);
        N(G.tub(wid - 0.3, 0.86, 0.07, 0.08, 0.06, 0.03), 0x34373c, 'paint', 0, 1.92, 0);
        for (let i = 0; i < 20; i++) { const z = (i % 10 - 4.5) * (wid - 0.9) / 10, y = i < 10 ? 1.58 : 1.68; if (rnd() < 0.8) N(G.rb(0.09, 0.055, 0.03, 0.01), [0x8d8a80, 0x5d6067, 0xb5301f, 0x8d8a80, 0xc89a3a][Math.floor(rnd() * 5)], 'paint', z, y, 0.05); }
        for (let i = 0; i < 9; i++) { const z = (i - 4) * (wid - 0.9) / 9; N(G.cyl(0.014, 0.02, 0.06, 5), C.steel, 'metal', z, 2.24, 0.06); N(G.bx(0.06, 0.02, 0.012), 0xb9b4a6, 'paint', z, 2.19, 0.042); }
        const sW = Math.sin(yaw), cW = Math.cos(yaw), world = (z, y, o) => [px + (hx + o) * cW + z * sW, y, pz - (hx + o) * sW + z * cW];
        const p1 = world(-wid * 0.27, 1.95, 0.075), p2 = world(0, 1.95, 0.075), p3 = world(wid * 0.27, 1.95, 0.075), ry = yaw + PI / 2;
        d.frame(null);
        if (seed === 1) { crt(r, ...p1, 0.72, 0.36, ry, ['NAV  --.--', 'ATT  ERR', 'GUID FAIL', '> ABORT?'], '#e35a4a'); crt(r, ...p3, 0.72, 0.36, ry, ['O2   10%', 'PWR  RES', 'COMM RX', 'TX   ---'], '#4fd27a'); gauge(d, p2, ry, 0.17, 0.9); }
        else { gauge(d, p1, ry, 0.15, -0.5); gauge(d, p3, ry, 0.15, 1.9); }
        d.frame([px, 0, pz], [0, yaw, 0]);
        // window: heavy rounded frame, black glass, regolith banked against the outside, a crack
        const ww = Math.min(wid - 0.7, 2.7);
        N(G.rim(ww + 0.5, 1.75, 0.16, 0.36, 0.2, 3), 0x6d7076, 'paint', winZ * 0.3, 3.35, 0); N(G.rim(ww + 0.14, 1.4, 0.1, 0.24, 0.06, 3), 0x1b1c1f, 'paint', winZ * 0.3, 3.35, 0);
        N(G.loft(ww + 0.05, 1.3, 0.2, [[0, 0], [0.002, 0.012]], 3), 0x07090d, 'gloss', winZ * 0.3, 3.35, 0.02);
        const heap = []; for (let i = 0; i <= 9; i++) heap.push([-ww / 2 + i * ww / 9, 0.12 + (seed === 1 ? i / 9 : 1 - i / 9) * 0.42 + rnd() * 0.07]); heap.push([ww / 2, -0.02]); heap.push([-ww / 2, -0.02]);
        N(G.slab(heap.reverse(), 0.01), 0x6b675f, 'paint', winZ * 0.3, 2.74, 0.04);
        for (let i = 0; i < 7; i++) { const a = i * 0.93 + 0.3, l = 0.22 + rnd() * 0.4; N(G.bx(l, 0.009, 0.004), 0x9fb0b8, 'paint', winZ * 0.3 + 0.35 - Math.cos(a) * l / 2, 3.6 + Math.sin(a) * l / 2, 0.037, a); }
        for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + 0.2; d.add(boltG, C.steel, 'metal', [hx + 0.165, 3.35 + Math.sin(a) * 0.79, winZ * 0.3 + Math.cos(a) * (ww / 2 + 0.16)], [0, 0, -PI / 2]); }
        for (const s of [-1, 1]) for (let i = 0; i < 2; i++) for (const [y, h, k] of [[1.3, 2.3, 0x4d5056], [3.75, 2.3, 0x5d6168], [6.1, 2.1, 0x42454b]]) d.add(G.plate(hx - 0.06, h, 0.05, 0.12), tone(k), 'paint', [(i - 0.5) * hx, y, s * wid / 2], [0, s > 0 ? 0 : PI, (rnd() - 0.5) * 0.07]);
        d.frame(null); b.frame(null);
      }
      cable(r, [[2.7, 2.5, 0.75], [3.0, 1.9, 0.95], [2.8, 1.2, 1.05], [2.9, 0.4, 1.0], [3.2, 0.03, 1.3]], 0.03, 0x7a2a1c);
      cable(r, [[2.7, 2.7, 0.8], [2.9, 2.0, 0.85], [2.75, 1.3, 0.95]], 0.022);
      // ── FOCAL: the radio desk (block 2.4 × 1.0 × 1.2 at 4.5, −3.45) ──
      const dx = 4.5, dz = -3.45, fz = dz + 0.6;
      b.add(G.rb(2.4, 0.09, 1.2, 0.03), 0xb48c58, 'paint', [dx, 0.955, dz]);                    // worn desk top
      b.add(G.rb(2.28, 0.82, 1.04, 0.03), 0x3a3d43, 'paint', [dx, 0.5, dz - 0.03]); b.add(G.rb(2.3, 0.1, 1.0, 0.02), 0x222428, 'paint', [dx, 0.05, dz - 0.05]);
      for (let i = 0; i < 3; i++) { const x = dx - 0.75 + i * 0.75; d.add(G.tub(0.69, i === 1 ? 0.72 : 0.33, 0.06, 0.05, 0.05, 0.02), tone(0x5d6168), 'paint', [x, i === 1 ? 0.5 : 0.7, dz + 0.49]);
        if (i !== 1) d.add(G.tub(0.69, 0.33, 0.06, 0.05, 0.05, 0.02), tone(0x5d6168), 'paint', [x, 0.31, dz + 0.49]);
        for (const y of i === 1 ? [0.72] : [0.76, 0.37]) d.add(G.rb(0.24, 0.035, 0.05, 0.012), C.steel, 'metal', [x, y, dz + 0.555]); }
      const rx = 4.35, rz = -3.62;                                                              // the set itself
      b.add(G.rb(1.24, 0.6, 0.46, 0.05), 0x2c4034, 'paint', [rx, 1.31, rz]); d.add(G.rim(1.26, 0.6, 0.06, 0.07, 0.05, 2), 0xb9ae94, 'paint', [rx, 1.31, rz + 0.22]);
      d.add(G.plate(1.12, 0.48, 0.02, 0.04), 0x2f3830, 'paint', [rx, 1.31, rz + 0.22]);
      d.add(G.loft(0.62, 0.13, 0.03, [[0, 0], [0.006, 0.014]]), C.warm, 'glow', [rx - 0.2, 1.46, rz + 0.24]); d.add(G.bx(0.008, 0.12, 0.004), C.red, 'glow', [rx - 0.1, 1.46, rz + 0.258]);   // lit tuning scale
      for (let i = 0; i < 12; i++) d.add(G.bx(0.006, i % 3 ? 0.03 : 0.06, 0.003), 0x3a2410, 'glow', [rx - 0.47 + i * 0.049, 1.43, rz + 0.256]);
      d.add(G.cp(0.085, 0.095, 0.07, 14, 0.012), 0x9a7a45, 'metal', [rx - 0.38, 1.24, rz + 0.27], [PI / 2, 0, 0]); d.add(G.bx(0.012, 0.07, 0.01), C.black, 'paint', [rx - 0.38, 1.27, rz + 0.308]);
      for (const x of [-0.2, -0.08, 0.04]) d.add(G.cp(0.035, 0.04, 0.05, 8, 0.008), C.black, 'paint', [rx + x, 1.2, rz + 0.26], [PI / 2, 0, 0]);
      for (let i = 0; i < 7; i++) d.add(G.bx(0.34, 0.016, 0.02), 0x151715, 'paint', [rx + 0.34, 1.16 + i * 0.045, rz + 0.245]);
      led(r, rx + 0.16, 1.46, rz + 0.25, 0, 0xff3020, 5, 0); led(r, rx + 0.16, 1.38, rz + 0.25, 0, 0xffb347, 1.4, 2);
      for (const s of [-1, 1]) { d.add(G.rb(0.03, 0.26, 0.05, 0.01), C.steel, 'metal', [rx + s * 0.64, 1.33, rz + 0.16]); }
      d.add(G.cyl(0.008, 0.014, 1.5, 5), C.steel, 'metal', [rx - 0.52, 2.3, rz - 0.12], [0, 0, 0.12]);                 // whip antenna
      // handset off its hook, coiled lead
      const hs = [rx + 0.95, 1.05, rz + 0.42]; d.add(G.rb(0.3, 0.04, 0.06, 0.015), C.black, 'paint', hs, [0, 0.5, 0]); for (const s of [-1, 1]) d.add(G.cp(0.045, 0.05, 0.05, 8), C.black, 'paint', [hs[0] + s * 0.12 * Math.cos(0.5), hs[1] - 0.012, hs[2] - s * 0.12 * Math.sin(0.5)]);
      { const pts = []; for (let i = 0; i <= 30; i++) { const a = i * 1.25, t = i / 30; pts.push([rx + 0.62 + t * 0.22, 1.1 + Math.cos(a) * 0.028 - Math.sin(t * 3.1) * 0.05, rz + 0.3 + t * 0.12 + Math.sin(a) * 0.028]); } d.add(G.tube(pts, 0.009, 60, 3), 0x1a1b1e, 'cloth'); }
      crt(r, 5.36, 1.32, -3.6, 0.46, 0.3, -0.25, ['RX  ...', 'SHACKLETON?'], '#e8c050'); d.add(G.rb(0.3, 0.12, 0.24, 0.02), 0x2b2d31, 'paint', [5.38, 1.06, -3.68], [0, -0.25, 0]);
      mug(d, 3.62, 1.0, -3.05, C.orange); d.add(noteG, 0xd8cfae, 'paint', [3.9, 1.004, -3.02], [-PI / 2, 0, 0.3], 2); d.add(noteG, 0xcfcabb, 'paint', [4.12, 1.009, -3.0], [-PI / 2, 0, -0.2], 2); d.add(G.cyl(0.006, 0.006, 0.15, 5), C.red, 'paint', [4.02, 1.018, -2.96], [PI / 2, 0, 1.1]);
      d.add(noteG, 0xe0c860, 'paint', [rx + 0.4, 1.53, rz + 0.245], [0, 0, 0.12]);
      // the wall behind the desk: headsets, checklist rack, extinguisher, handrail
      const W = onWall(d, -1);
      for (let i = 0; i < 4; i++) { W(G.rb(0.24, 0.34, 0.05, 0.015), [0x7a2a1c, 0x35506b, 0x8d8a80, 0x4a5a4c][i], 'paint', 5.0 + i * 0.29, 2.3, 0.08); W(G.bx(0.16, 0.05, 0.01), 0xd8d2c0, 'paint', 5.0 + i * 0.29, 2.37, 0.108); } W(G.rb(1.2, 0.14, 0.1, 0.02), 0x33363b, 'paint', 5.43, 2.16, 0.09);
      extinguisher(d, 6.35, 1.25, -HW + 0.09, 0);
      W(G.cyl(0.02, 0.02, 1.7, 6), C.amber, 'paint', 8.6, 1.15, 0.1, PI / 2); for (const x of [7.8, 9.4]) W(G.rb(0.05, 0.08, 0.1, 0.01), 0x33363b, 'paint', x, 1.15, 0.06);
      // ── flight seats on the aft bulkhead (the old floor), above the doorway ──
      const seat = (y, z) => {
        const x0 = 10.31, at = (g, hex, fin, out, dy, dz2, rot) => b.add(g, hex, fin, [x0 - out, y + dy, z + (dz2 || 0)], rot || [0, -PI / 2, 0]);
        at(G.rb(0.66, 1.3, 0.1, 0.03), 0x3a3d43, 'paint', 0.12, 0.72); for (const s of [-1, 1]) at(G.rb(0.09, 1.26, 0.08, 0.02), 0x8d9096, 'metal', 0.05, 0.72, s * 0.24);
        for (const [dy, h] of [[0.42, 0.36], [0.82, 0.38], [1.18, 0.26]]) at(G.pad(0.52, h, 0.09, 1), 0x24364a, 'cloth', 0.17, dy);
        for (const s of [-1, 1]) at(G.rb(0.09, 1.1, 0.2, 0.03), 0x2b2d31, 'paint', 0.2, 0.75, s * 0.32);
        b.add(G.rb(0.62, 0.1, 0.62, 0.03), 0x3a3d43, 'paint', [x0 - 0.45, y, z]); b.add(G.pad(0.52, 0.54, 0.09, 1), 0x24364a, 'cloth', [x0 - 0.45, y + 0.05, z], [-PI / 2, 0, 0]);
        for (const s of [-1, 1]) { at(G.rb(0.06, 0.95, 0.018, 0.006), C.orange, 'cloth', 0.285, 0.85, s * 0.14, [0, -PI / 2, s * 0.1]); b.add(G.rb(0.5, 0.06, 0.08, 0.02), 0x2b2d31, 'paint', [x0 - 0.42, y + 0.32, z + s * 0.35]); }
        at(G.rb(0.5, 0.06, 0.018, 0.006), C.orange, 'cloth', 0.285, 0.42); at(G.cp(0.05, 0.05, 0.03, 8), C.steel, 'metal', 0.3, 0.42, 0, [0, 0, PI / 2]);
      };
      seat(3.95, 1.75); seat(3.95, 0.05);
      // ── ceiling unit that came down (low step 1.95 × 0.4 × 1.5) ──
      const px = 7.95, pz = 1.35;
      b.add(G.rb(1.95, 0.3, 1.5, 0.04), 0x4d5056, 'paint', [px, 0.15, pz]); for (const s of [-1, 1]) flat(b, G.tub(0.92, 1.4, 0.1, 0.1, 0.12, 0.04), tone(0x73767c), 'paint', px + s * 0.48, 0.3, pz);
      for (let i = 0; i < 6; i++) d.add(G.bx(0.6, 0.03, 0.045), 0x1a1b1e, 'paint', [px - 0.48, 0.372, pz - 0.4 + i * 0.16]); flat(d, G.plate(0.5, 0.9, 0.03, 0.06), C.orange, 'paint', px + 0.48, 0.36, pz);
      flatDecal(r, AK.stencil('LIFT HERE', { h: 0.13, color: INK }), px + 0.48, 0.392, pz, PI / 2);
      for (const [dz2, e] of [[-0.3, 0.6], [0.1, 0.35], [0.4, 0.75]]) cable(r, [[px - 0.95, 0.2, pz + dz2], [px - 1.15, 0.24, pz + dz2 + 0.05], [px - 1.1 - e * 0.4, 0.05, pz + dz2 + 0.1], [px - 1.2 - e * 0.6, 0.03, pz + dz2 - 0.1]], 0.02, dz2 > 0 && e > 0.5 ? 0x7a2a1c : 0x151619);
      litter(r, 3.4, 9.6, -2.8, -1.6, 10);
      wallText(r, 1, 'FLIGHT DECK', 9.55, 4.9, 0.5); wallText(r, -1, 'UP', 3.75, 4.6, 0.5, RUST); wallDecal(r, -1, AK.stencil('', { kind: 'arrow', h: 0.4, color: RUST }), 3.75, 5.3, 0.066, PI);
    }

    // ════════ CREW QUARTERS: padded, lived in, one warm lantern ════════
    {
      const r = Q, b = r.heavy, d = r.deco;
      // ── the fallen deck plate: a floor stood on its side, still with a rug and a hatch on it ──
      const Zf = -1.7625, Zb = -2.1375, P = (g, hex, fin, x, y, out, rz, s) => d.add(g, hex, fin, [x, y, Zf + out], [0, 0, rz || 0], s);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const x = 12.0 + i * 1.5, y = 0.86 + j * 1.66; if (i === 2 && j === 0) continue;
        P(G.plate(1.46, 1.62, 0.045, 0.07), tone(j % 2 ? 0x56544f : 0x5e5b54), 'paint', x, y, 0); if (!(i % 2)) d.add(G.plate(2.96, 1.62, 0.04, 0.07, -1), tone(0x54534f), 'paint', [x + 0.75, y, Zb], [0, PI, 0]); }
      for (const x of [11.25, 17.25]) b.add(G.rb(0.16, 8.6, 0.52, 0.04), 0x4b4a47, 'paint', [x, 4.3, -1.95]);
      for (const y of [1.69, 3.35]) for (let i = 0; i < 4; i++) P(G.bx(0.5, 0.05, 0.02), C.steel, 'metal', 12.0 + i * 1.5, y, 0.03);
      P(G.plate(1.46, 1.62, 0.02, 0.07), 0x54534f, 'paint', 15.0, 0.86, 0);                       // hatch between decks
      d.add(G.la([[0.7, 0], [0.7, 0.06], [0.66, 0.09], [0.56, 0.09], [0.54, 0.04]], 20), 0x3a3c41, 'paint', [15.0, 0.9, Zf + 0.01], [PI / 2, 0, 0]);
      d.add(G.la([[0.54, 0.03], [0.5, 0.06], [0.24, 0.075], [0.2, 0.05], [0, 0.05]], 20), 0x9a6a2c, 'paint', [15.0, 0.9, Zf + 0.01], [PI / 2, 0, 0]);
      handwheel(d, [15.0, 0.9, Zf + 0.095], [0, 0, 0.4], 1.25, C.bone); decal(r, AK.stencil('DECK 6', { h: 0.16, color: INK }), [15.0, 1.215, Zf + 0.096], [0, 0, 0]);
      // rug, strapped to the old floor
      const rug = [0x7a2f22, 0xb98a4a, 0x7a2f22, 0x35506b, 0xc9b48a, 0x35506b, 0x7a2f22, 0xb98a4a, 0x7a2f22];
      rug.forEach((hex, i) => P(G.plate(0.21, 1.2, 0.022, 0.01), tone(hex), 'cloth', 12.35 + i * 0.205, 2.55, 0.045)); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) P(G.bx(0.012, 0.09, 0.006), 0xc9b48a, 'cloth', 12.35 + i * 0.205, 2.55 + s * 0.64, 0.055);
      for (const s of [-1, 1]) P(G.rb(2.0, 0.04, 0.025, 0.006), C.orange, 'cloth', 13.17, 2.55 + s * 0.42, 0.07);
      // photos and notes someone pinned up after the ship lay down
      [[15.9, 1.75, 0xd8a36a, 0.06], [16.12, 1.62, 0x8aa0a8, -0.1], [15.88, 1.52, 0xc9784a, -0.05], [16.2, 1.86, 0xd8cfae, 0.12], [16.42, 1.7, 0x6b8a58, 0.03]].forEach(([x, y, hex, rz], i) => { P(photoG, 0xe0dccf, 'paint', x, y, 0.05, rz, 1.25); P(photoG, hex, 'paint', x, y + 0.008, 0.053, rz, [1.08, 1.0, 1]); P(G.bx(0.05, 0.02, 0.004), 0xb9a878, 'paint', x, y + 0.07, 0.056, rz + 0.1); });
      // ── deck ladder, now overhead ──
      const lx = 15.75, ly = 2.98, lz = 0.15;
      for (const s of [-1, 1]) b.add(G.rb(9.3, 0.13, 0.07, 0.02), 0xc2bba8, 'paint', [lx, ly, lz + s * 0.34]);
      for (let i = 0; i < 29; i++) d.add(G.cyl(0.024, 0.024, 0.64, 5, true), i % 4 ? C.steel : C.amber, 'metal', [lx - 4.48 + i * 0.32, ly, lz], [PI / 2, 0, 0]);
      for (const x of [11.3, 13.6, 18.0, 20.2]) d.add(G.cyl(0.018, 0.018, 5.6, 5, true), 0x5d6067, 'metal', [x, 5.8, lz + 0.34]);
      // string of small warm bulbs along the ladder and over to the bunks
      { const pts = []; for (let i = 0; i <= 22; i++) { const t = i / 22; pts.push([12.4 + t * 6.4, 2.78 - Math.abs(Math.sin(t * PI * 4)) * 0.2, lz + 0.42]); } d.add(G.tube(pts, 0.007, 44, 3), 0x1a1b1e, 'cloth');
        for (let i = 1; i < 22; i++) { const p = pts[i]; d.add(new THREE.OctahedronGeometry(0.032), i % 5 === 3 ? 0x5a4020 : C.warm, 'glow', [p[0], p[1] - 0.045, p[2]], null, [1, 1.35, 1]); } }
      // ── bunks on the +z wall ──
      for (const [y, q, k] of [[2.4, 0x8a4a34, 0], [4.0, 0x2c4866, 1]]) {
        const x = 16.8, z = 3.9;
        b.add(G.rb(3.0, 0.16, 1.2, 0.04), 0x6a665e, 'paint', [x, y + 0.1, z]); for (const s of [-1, 1]) b.add(G.rb(0.09, 0.62, 1.17, 0.03), 0x7d786c, 'paint', [x + s * 1.46, y + 0.32, z]);
        b.add(G.rb(2.86, 0.34, 0.07, 0.025), 0x7d786c, 'paint', [x, y + 0.3, z - 0.57]); d.add(G.rb(0.9, 0.05, 0.03, 0.01), C.amber, 'paint', [x + 0.5, y + 0.4, z - 0.615]);
        b.add(G.pad(2.8, 1.05, 0.2), 0xb3a88f, 'cloth', [x, y + 0.36, z], [-PI / 2, 0, 0]);
        b.add(G.pad(0.5, 0.8, 0.17), 0xcfc8b8, 'cloth', [x - 1.08, y + 0.53, z + 0.02], [-PI / 2, 0.12, 0]);
        for (let i = 0; i < 3; i++) b.add(G.loft(0.74, 1.12, 0.1, [[0, 0], [0.02, 0.05], [0.12, 0.085]], 1), tone(q, 0.92 + (i % 2) * 0.1), 'cloth', [x - 0.24 + i * 0.68, y + 0.52 + (i % 2) * 0.015, z - 0.02], [-PI / 2, (i % 2 - 0.5) * 0.1, (rnd() - 0.5) * 0.08]);
        b.add(G.rb(0.07, 0.03, 1.16, 0.01), C.orange, 'cloth', [x + 0.4, y + 0.67, z - 0.01]);
        d.add(G.loft(0.34, 0.12, 0.05, [[0, 0], [0.012, 0.03]]), C.warm, 'glow', [x - 1.39, y + 0.95, z + 0.35], [0, PI / 2, 0]); b.add(G.rb(0.08, 0.2, 0.44, 0.02), 0x3a3936, 'paint', [x - 1.43, y + 0.95, z + 0.35]);
        const W = onWall(d, 1); for (let i = 0; i < 3; i++) { W(photoG, 0xe0dccf, 'paint', x - 0.7 + i * 0.26, y + 1.0 + (i % 2) * 0.05, 0.1, (i - 1) * 0.08, 1.3); W(photoG, [0x4f7f8a, 0xd8a36a, 0x7a8f5a][(i + k) % 3], 'paint', x - 0.7 + i * 0.26, y + 1.008 + (i % 2) * 0.05, 0.103, (i - 1) * 0.08, [1.1, 0.98, 1]); }
        // privacy curtain, pushed back to one end
        for (let i = 0; i < 5; i++) d.add(G.pad(0.15, 1.12, 0.06, 1), tone(k ? 0x4a3a2c : 0x24364a, 0.88 + (i % 2) * 0.2), 'cloth', [x + 0.72 + i * 0.13, y + 1.0, z - 0.6 + (i % 2) * 0.04], [0, PI, 0]);
        d.add(G.cyl(0.014, 0.014, 3.0, 5, true), C.steel, 'metal', [x, y + 1.57, z - 0.6], [0, 0, PI / 2]);
      }
      for (const s of [-1, 1]) for (const zz of [3.36]) b.add(G.rb(0.07, 3.0, 0.07, 0.015), 0x5d6067, 'metal', [16.8 + s * 1.5, 4.0, zz]);
      // drawers set in the wall under the bunks
      { const W = onWall(d, 1); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = 15.7 + i * 0.75; if (Math.abs(x - 17.4) < 0.2) continue; W(G.tub(0.7, 0.42, 0.12, 0.05, 0.05, 0.015), tone(0x6a665e), 'paint', x, 0.66 + j * 0.46, 0); W(G.rb(0.22, 0.035, 0.03, 0.01), C.steel, 'metal', x, 0.72 + j * 0.46, 0.112); } W(G.rb(3.1, 0.06, 0.12, 0.02), 0xb48c58, 'paint', 16.8, 1.39, 0.06); }
      // ── fold-down table hanging where the ceiling used to be a wall, stools clipped on ──
      b.add(G.rb(2.4, 0.09, 1.5, 0.03), 0xb48c58, 'paint', [12.9, 3.35, 2.4]); b.add(G.rb(2.2, 0.05, 0.12, 0.015), 0x5d6067, 'metal', [12.9, 3.28, 2.4]);
      for (const sx of [-1, 1]) { b.add(G.rb(0.05, 5.2, 0.05, 0.012), 0x5d6067, 'metal', [12.9 + sx * 1.05, 5.95, 1.9]); b.add(G.rb(0.05, 0.05, 1.5, 0.012), 0x5d6067, 'metal', [12.9 + sx * 1.05, 3.24, 3.4]); }
      for (const sx of [-0.55, 0.55]) { b.add(G.cp(0.2, 0.2, 0.08, 10), 0x7a3a2a, 'cloth', [12.9 + sx, 3.2, 2.05]); b.add(G.cyl(0.03, 0.03, 0.3, 6), C.steel, 'metal', [12.9 + sx, 3.1, 2.05]); b.add(G.rb(0.05, 0.12, 0.44, 0.01), C.orange, 'cloth', [12.9 + sx, 3.26, 2.05]); }
      mug(d, 13.6, 3.395, 2.0, 0x3d6a7a); mug(d, 12.5, 3.395, 2.7, C.bone, 1.2);
      // ── stowage trunk on its back: a low step (2.1 × 0.42 × 1.65) ──
      const tx = 15.9, tz = 0.9;
      b.add(G.rb(2.1, 0.33, 1.65, 0.04), 0x3a3834, 'paint', [tx, 0.165, tz]); for (const s of [-1, 1]) flat(b, G.tub(0.98, 1.52, 0.09, 0.09, 0.1, 0.03, 2), tone(0xa39a86), 'paint', tx + s * 0.51, 0.33, tz);
      for (const s of [-1, 1]) { d.add(G.rb(0.05, 0.035, 0.34, 0.012), C.amber, 'paint', [tx + s * 0.1, 0.415, tz]); for (const q of [-0.5, 0.5]) d.add(G.rb(0.1, 0.07, 0.06, 0.012), C.steel, 'metal', [tx + s * 0.55, 0.24, tz + q * 1.72]); }
      flatDecal(r, AK.stencil('CREW STORES', { h: 0.14, color: INK }), tx + 0.62, 0.393, tz, PI / 2);
      [[0.74, 1.02, -0.62, 0.02, 0.09, 0x35506b], [0.7, 0.9, -0.55, 0.06, -0.13, 0x3f5e7c], [0.5, 0.86, -0.7, 0.0, 0.3, 0x35506b]].forEach(([w, h, ox, oz, a, hex], i) => flat(d, G.pad(w, h, 0.055, 0), hex, 'cloth', tx + ox, 0.388 + i * 0.05, tz + oz, a));   // his blanket, folded by someone with claws
      flat(d, G.pad(0.26, 0.4, 0.03, 0), 0xc9b48a, 'cloth', tx - 0.98, 0.36, tz + 0.5, 0.7); for (const q of [-0.16, 0.1]) d.add(G.bx(0.5, 0.006, 0.03), 0xc9b48a, 'cloth', [tx - 0.7, 0.548, tz + q], [0, 0.3, 0]);
      // ── crew lockers behind the fallen deck, doors open ──
      for (let i = 0; i < 4; i++) { const x = 12.6 + i * 0.75, z = -HW + 0.3;
        b.add(G.bx(0.71, 1.8, 0.5), tone(0x4b4a47), 'paint', [x, 2.3, z]); d.add(G.rim(0.71, 1.8, 0.06, 0.04, 0.06), tone(0x7d786c), 'paint', [x, 2.3, z + 0.25]); d.add(G.plate(0.58, 1.66, 0.01, 0.02), 0x151619, 'paint', [x, 2.3, z + 0.25]);
        d.add(G.pad(0.4, 0.7, 0.1), [0x3e5b80, 0xb0a890, 0x6b4a3a, 0x4a5a4c][i], 'cloth', [x + 0.05, 2.35, z + 0.25]); d.add(G.cyl(0.012, 0.012, 0.6, 5), C.steel, 'metal', [x, 2.95, z + 0.3], [0, 0, PI / 2]);
        d.add(G.rb(0.62, 1.7, 0.04, 0.012), tone(0x7d786c), 'paint', [x - 0.3, 2.3, z + 0.5], [0, 1.2 + i * 0.12, 0]); }
      for (let i = 0; i < 8; i++) flat(d, G.pad(0.55, 0.42, 0.06), [0x3e5b80, 0xb0a890, 0x6b4a3a, 0x2f3a48][i % 4], 'cloth', 12.7 + i * 0.5, 0.002, -HW + 0.75 + rnd() * 0.6, rnd() * 3);
      // ── FOCAL: his locker (1.2 × 1.9 × 0.9 at 19.2, −3.9), a lantern, a plant ──
      const kx = 19.2, kz = -3.9, kf = kz + 0.45;
      b.add(G.rb(1.2, 1.84, 0.84, 0.035), 0x4e6470, 'paint', [kx, 0.97, kz - 0.03]); b.add(G.rb(1.1, 0.1, 0.8, 0.02), 0x26282c, 'paint', [kx, 0.05, kz - 0.03]);
      for (const s of [-1, 1]) { d.add(G.loft(0.55, 1.66, 0.07, [[0, 0], [0, 0.03], [0.018, 0.045], [0.06, 0.045], [0.075, 0.028]], 2), tone(0x9fb0b4), 'paint', [kx + s * 0.29, 0.98, kf - 0.06]); for (let i = 0; i < 4; i++) d.add(G.bx(0.26, 0.018, 0.012), 0x1d2529, 'paint', [kx + s * 0.29, 0.36 + i * 0.045, kf - 0.03]); }
      d.add(G.rb(0.045, 0.3, 0.05, 0.014), C.brass, 'metal', [kx - 0.06, 0.98, kf + 0.0]); d.add(G.rb(0.045, 0.3, 0.05, 0.014), C.brass, 'metal', [kx + 0.06, 0.98, kf + 0.0]);
      const photo = D.canvasTex(128, 96, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d8a36a'); gr.addColorStop(1, '#7a4d2e'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(40,24,14,0.85)';
        for (const [cx, t] of [[38, 50], [70, 54], [96, 32]]) { g.beginPath(); g.arc(cx, h - t - 8, t * 0.17, 0, 6.283); g.fill(); g.fillRect(cx - t * 0.16, h - t, t * 0.32, t); }
        g.strokeStyle = '#f2ead8'; g.lineWidth = 6; g.strokeRect(0, 0, w, h); });
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.19), new THREE.MeshPhongMaterial({ map: photo, shininess: 0 })); pm.position.set(kx + 0.29, 1.42, kf + 0.0); R.add(pm);
      d.add(noteG, 0xe0c860, 'paint', [kx - 0.3, 1.45, kf - 0.012], [0, 0, 0.1]); d.add(new THREE.CircleGeometry(0.04, 5), C.amber, 'paint', [kx + 0.45, 1.56, kf - 0.005]);
      d.add(G.plate(0.5, 0.11, 0.015, 0.02), 0xcfc8b8, 'paint', [kx, 1.73, kf + 0.0]); decal(r, AK.stencil('MISSION LEAD', { h: 0.075, color: INK }), [kx, 1.73, kf + 0.018], [0, 0, 0]);
      plant(b, kx + 0.36, 1.89, kz + 0.12, 1.15); mug(d, kx - 0.02, 1.89, kz + 0.3, C.red);
      b.add(G.cp(0.1, 0.12, 0.07, 8), 0x3a3936, 'paint', [kx - 0.36, 1.925, kz + 0.1]); b.add(G.cp(0.05, 0.1, 0.07, 8), 0x3a3936, 'paint', [kx - 0.36, 2.2, kz + 0.1]); d.add(G.cp(0.075, 0.085, 0.2, 8, 0.02), C.warm, 'glow', [kx - 0.36, 2.06, kz + 0.1]);
      for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4; d.add(G.bx(0.014, 0.22, 0.014), 0x26282c, 'paint', [kx - 0.36 + Math.cos(a) * 0.1, 2.06, kz + 0.1 + Math.sin(a) * 0.1]); } d.add(new THREE.TorusGeometry(0.08, 0.008, 4, 10, PI), C.steel, 'metal', [kx - 0.36, 2.24, kz + 0.1]);
      D.buildPools(null, [{ x: kx - 0.36, y: 2.1, z: -HW + 0.13, r: 1.25, rot: [0, 0, 0], k: 0.34 }, { x: kx - 0.3, y: 0.03, z: kf + 0.5, r: 1.2, rot: [-PI / 2, 0, 0], k: 0.16 }], 0xffa850);
      d.add(G.rb(0.36, 0.13, 0.22, 0.03), 0x7a3a2a, 'paint', [kx + 0.32, 0.07, kf + 0.05], [0, 0.1, 0]);       // boots, toes out
      litter(r, 12.5, 20.2, -4.0, -2.6, 7); litter(r, 18.0, 20.2, -2.8, -1.4, 4);
      wallText(r, 1, 'CREW', 13.05, 5.3, 0.6); wallText(r, -1, 'UP', 19.4, 4.7, 0.5, RUST); wallDecal(r, -1, AK.stencil('', { kind: 'arrow', h: 0.4, color: RUST }), 19.4, 5.4, 0.066, PI);
    }

    // ════════ LIFE SUPPORT: tidy plant room, vessels, pipes and a green tube bank ════════
    {
      const r = L, b = r.heavy, d = r.deco, W = onWall(d, -1), W2 = onWall(d, 1);
      // ── four equipment racks (1.0 × 2.4 × 0.7), each a different machine ──
      [23.4, 24.65, 25.9, 27.15].forEach((x, i) => {
        const z = -4.155, f = z + 0.35;
        b.add(G.rb(0.94, 2.32, 0.58, 0.03), 0x2b2e33, 'paint', [x, 1.2, z - 0.05]);
        for (const s of [-1, 1]) b.add(G.bx(0.07, 2.38, 0.7), 0x9a9c9a, 'paint', [x + s * 0.465, 1.19, z]);
        for (const y of [0.06, 2.35]) b.add(G.bx(1.03, 0.1, 0.72), 0x8d9094, 'paint', [x, y, z]);
        const f0 = f - 0.09;
        if (i === 0) for (let j = 0; j < 5; j++) { const y = 0.36 + j * 0.41; d.add(G.plate(0.84, 0.37, 0.06, 0.03), tone(j === 2 ? 0xb4b2ab : 0x747a80), 'paint', [x, y, f0]); for (const s of [-1, 1]) d.add(G.rb(0.025, 0.2, 0.05, 0.008), C.steel, 'metal', [x + s * 0.36, y, f0 + 0.075]);
          for (let k = 0; k < 5; k++) led(r, x - 0.2 + k * 0.1, y + 0.07, f0 + 0.066, 0, [0x4fd27a, 0xe8c050, 0x4fd27a, 0x5cb4f0][(j + k) % 4], 1.3 + (j * 3 + k) % 5 * 0.7, j + k); d.add(G.bx(0.4, 0.02, 0.01), 0x1d1f23, 'paint', [x, y - 0.07, f0 + 0.062]); }
        if (i === 1) for (let j = 0; j < 4; j++) { const y = 0.42 + j * 0.5; d.add(G.la([[0, -0.4], [0.12, -0.38], [0.2, -0.3], [0.2, 0.26], [0.12, 0.34], [0.05, 0.36], [0.05, 0.42]], 10), [0xb4b2ab, 0xb4b2ab, 0x3f7a9a, 0xb4b2ab][j], 'cloth', [x - 0.02, y, f0 + 0.08], [0, 0, -PI / 2]);   // gas bottles on their sides
          for (const s of [-0.18, 0.16]) d.add(G.cyl(0.207, 0.207, 0.045, 10, true), 0x33363b, 'paint', [x + s, y, f0 + 0.08], [0, 0, PI / 2]); d.add(G.rb(0.05, 0.09, 0.05, 0.01), C.brass, 'metal', [x + 0.41, y, f0 + 0.08]); }
        if (i === 2) for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) { const y = 0.47 + j * 0.69, xx = x + (k - 0.5) * 0.43; d.add(G.la([[0.2, 0], [0.2, 0.1], [0.18, 0.13], [0.13, 0.13], [0.12, 0.1], [0, 0.1]], 12), tone(j === 1 && k ? C.orange : 0xa6a59f), 'paint', [xx, y, f0], [PI / 2, 0, 0]); d.add(G.rb(0.2, 0.045, 0.05, 0.012), 0x33363b, 'paint', [xx, y, f0 + 0.12], [0, 0, 0.5 + j * 0.4 + k]); d.add(G.bx(0.12, 0.05, 0.006), 0xe0c860, 'paint', [xx, y - 0.265, f0 + 0.022]); }   // filter canisters
        if (i === 3) { d.add(G.tub(0.84, 1.0, 0.06, 0.07, 0.07, 0.03), 0x747a80, 'paint', [x, 1.72, f0]); gauge(d, [x - 0.19, 1.95, f0 + 0.03], 0, 0.14, 0.7); gauge(d, [x + 0.19, 1.95, f0 + 0.03], 0, 0.14, -0.9); gauge(d, [x - 0.19, 1.58, f0 + 0.03], 0, 0.1, 2.0); for (let k = 0; k < 4; k++) led(r, x + 0.06 + k * 0.09, 1.6, f0 + 0.045, 0, [0xe8c050, 0x4fd27a][k % 2], 1.1 + k * 0.6, k);
          d.add(G.la([[0, -0.3], [0.2, -0.3], [0.24, -0.24], [0.24, 0.12], [0.16, 0.2], [0.16, 0.3], [0, 0.3]], 12), 0x4a7a5a, 'cloth', [x - 0.05, 0.62, f0 + 0.1], [0, 0, PI / 2]); for (let k = 0; k < 5; k++) d.add(G.cyl(0.25, 0.25, 0.02, 12), 0x3c6549, 'paint', [x - 0.02 + k * 0.05, 0.62, f0 + 0.1], [0, 0, PI / 2]); handwheel(d, [x + 0.22, 1.05, f0 + 0.1], [0, 0, 0.3], 0.8); }
        // feed pipes up to the wall mains
        d.add(G.tube([[x + 0.2, 2.38, z], [x + 0.2, 2.7, z], [x + 0.2, 2.85, z - 0.1], [x + 0.2, 3.35, z - 0.24]], 0.045, 8, 6), i % 2 ? C.orange : 0x8b8f96, 'cloth');
      });
      // seedling tray on top of the third rack: someone kept it going
      b.add(G.rb(0.8, 0.12, 0.4, 0.025), 0xcfc8b8, 'paint', [25.8, 2.46, -4.1]); flat(d, G.plate(0.7, 0.3, 0.01, 0.03), 0x2a1d14, 'paint', 25.8, 2.52, -4.1);
      for (let i = 0; i < 8; i++) { const s = new THREE.ConeGeometry(0.055, 0.15 + (i % 3) * 0.05, 5); d.add(s, tone(i % 2 ? 0x6b9a48 : 0x4f7f3a), 'cloth', [25.52 + (i % 4) * 0.18, 2.6, -4.18 + (i >> 2) * 0.16], [0.1, i, 0.1]); }
      // ── FOCAL: three scrubber vessels with a manifold and hand-wheels ──
      [31.5, 32.3, 33.1].forEach((x, i) => { const z = -4.105;
        b.add(G.la([[0, 0.02], [0.2, 0.02], [0.24, 0.1], [0.3, 0.2], [0.3, 1.38], [0.27, 1.5], [0.17, 1.62], [0.09, 1.66], [0.09, 1.8], [0, 1.8]], 14), i === 1 ? 0xb9b6ae : 0xa3a5a4, 'cloth', [x, 0, z]);
        for (const [y, hex] of [[0.24, 0x33363b], [0.8, C.orange], [1.36, 0x33363b]]) b.add(G.cyl(0.322, 0.322, 0.075, 11, true), hex, 'paint', [x, y, z]);
        for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; b.add(G.bx(0.07, 0.24, 0.07), 0x33363b, 'paint', [x + Math.cos(a) * 0.25, 0.12, z + Math.sin(a) * 0.25]); }
        d.add(G.rim(0.13, 0.42, 0.03, 0.06, 0.025, 2), 0x33363b, 'paint', [x, 1.08, z + 0.297]); lamps(r, G.loft(0.08, 0.36, 0.035, [[0, 0], [0.004, 0.012]], 2), [x, 1.08, z + 0.3], [0, 0, 0], 0.55 + i * 0.12);       // sight glass
        gauge(d, [x, 0.5, z + 0.285], 0, 0.085, 0.5 + i);
        b.add(G.cyl(0.065, 0.065, 1.2, 8, true), 0x8b8f96, 'cloth', [x, 2.4, z]); b.add(G.cp(0.11, 0.11, 0.07, 8), 0x33363b, 'paint', [x, 1.95, z]); handwheel(b, [x, 2.25, z + 0.15], [0, 0, i * 0.5], 1.15); b.add(G.cyl(0.02, 0.02, 0.14, 5), C.steel, 'metal', [x, 2.25, z + 0.08], [PI / 2, 0, 0]); });
      b.add(G.cyl(0.13, 0.13, 2.4, 10), 0xa3a5a4, 'cloth', [32.3, 3.0, -4.105], [0, 0, PI / 2]); for (const x of [31.1, 31.9, 32.7, 33.5]) b.add(G.cyl(0.16, 0.16, 0.08, 10), 0x33363b, 'paint', [x, 3.0, -4.105], [0, 0, PI / 2]);
      b.add(G.tube([[31.1, 3.0, -4.1], [30.7, 3.0, -4.1], [30.45, 3.2, -4.15], [30.4, 3.9, -4.25], [30.4, 5.3, -4.3]], 0.11, 12, 8), 0xa3a5a4, 'cloth');
      // ── algae tube bank between racks and vessels ──
      W(G.rim(2.5, 1.9, 0.1, 0.12, 0.1, 2), 0xa6a59f, 'paint', 29.35, 1.5, 0); W(G.plate(2.32, 1.72, 0.02, 0.05), 0x0e1712, 'paint', 29.35, 1.5, 0.065);
      { const tg = G.cyl(0.085, 0.085, 1.4, 8, true); tg.scale(1, 1, 0.42); const fg = G.cyl(0.062, 0.062, 1.2, 6, true); fg.scale(1, 1, 0.4);
        for (let i = 0; i < 9; i++) { const x = 28.35 + i * 0.25, k = [0.62, 0.8, 0.55, 0.9, 0.16, 0.75, 0.6, 0.85, 0.5][i]; d.add(tg, tone(0x2f8a4a, k), 'glow', [x, 1.52, -HW + 0.075]); d.add(G.bx(0.02, 1.36, 0.006), tone(0x9fe6a8, k), 'glow', [x - 0.03, 1.52, -HW + 0.115]); for (const y of [0.8, 2.24]) W(G.rb(0.17, 0.1, 0.09, 0.02), 0x33363b, 'paint', x, y, 0.07); }
        for (const y of [0.68, 2.36]) W(G.rb(2.3, 0.05, 0.08, 0.015), 0x8b8f96, 'metal', 29.35, y, 0.07); W(G.plate(0.7, 0.16, 0.02, 0.03), 0x24262a, 'paint', 29.35, 2.62, 0.06); wallDecal(r, -1, AK.stencil('AIR GARDEN', { h: 0.11, color: '#cfe8c8' }), 29.35, 2.62, 0.083); }
      // ── mains, fan and duct on the upper wall ──
      pipe(r, 21.6, 34.0, 3.52, -1, 0.09, 0x8b8f96, 0.2); pipe(r, 21.6, 34.0, 3.76, -1, 0.06, C.orange, 0.17); pipe(r, 21.6, 34.0, 5.7, 1, 0.11, 0x8b8f96);
      { const fx = 27.6, fy = 5.05; d.add(G.la([[0.62, 0], [0.92, 0], [0.92, 0.2], [0.84, 0.28], [0.72, 0.28], [0.66, 0.12]], 22), 0x9a9c9a, 'paint', [fx, fy, -HW + 0.06], [PI / 2, 0, 0]); W(G.loft(1.3, 1.3, 0.6, [[0, 0], [0.01, 0.01]], 4), 0x0f1012, 'paint', fx, fy, 0.09);
        for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; d.add(G.plate(0.5, 0.2, 0.02, 0.06), 0x5f656b, 'metal', [fx + Math.cos(a) * 0.36, fy + Math.sin(a) * 0.36, -HW + 0.14], [0.35 * Math.sin(a), -0.35 * Math.cos(a), a]); } d.add(G.cp(0.1, 0.13, 0.12, 10), C.orange, 'paint', [fx, fy, -HW + 0.24], [PI / 2, 0, 0]); for (let i = 0; i < 3; i++) W(G.rb(1.6, 0.03, 0.03, 0.008), 0x33363b, 'paint', fx, fy, 0.31, i * PI / 3); }
      for (let i = 0; i < 9; i++) { const x = 22.2 + i * 0.46; d.add(G.cyl(0.25 - (i % 2) * 0.025, 0.25 - (i % 2) * 0.025, 0.47, 9, true), i % 3 === 1 ? 0x8d9094 : 0xa3a5a4, 'cloth', [x, 5.55, -HW + 0.34], [0, 0, PI / 2]); }        // insulated duct into the fan
      D.lifeScreen = crt(r, 25.5, 4.25, -HW + 0.13, 1.1, 0.62, 0, ['LIFE SUPPORT', 'O2 RESERVE LOW', 'SCRUB   OK', 'STAB    FAULT'], '#4fd27a');
      // ── +z wall: tool board, hose reel (flat, clear of the stabiliser) ──
      W2(G.plate(1.7, 1.15, 0.025, 0.06), 0x4b4e53, 'paint', 32.7, 1.75, 0.1);
      [[-0.65, 0.5, 0.035, C.steel, 0], [-0.45, 0.62, 0.04, C.red, 0], [-0.25, 0.42, 0.03, C.steel, 0], [0.62, 0.7, 0.05, C.amber, 0]].forEach(([dx, h, w2, hex]) => { W2(G.rb(w2, h, 0.03, 0.01), hex, 'metal', 32.7 + dx, 1.75, 0.135); W2(G.loft(w2 * 2.6, w2 * 2.6, w2, [[0, 0], [0.006, 0.03]], 2), C.steel, 'metal', 32.7 + dx, 1.75 + h / 2, 0.128); });
      for (const [q, n] of [[0.24, 16], [0.18, 14], [0.12, 12]]) d.add(new THREE.TorusGeometry(q, 0.028, 4, n - 3), C.orange, 'cloth', [32.7 - 0.18, 1.72, HW - 0.15]);
      W2(G.cyl(0.02, 0.02, 1.5, 6), C.amber, 'paint', 32.7, 0.95, 0.09, PI / 2); extinguisher(d, 26.4, 1.05, HW - 0.09, PI);
      // floor lines round the machine space
      for (const x of [23.4, 27.3, 31.2]) flatDecal(r, hazT(0.09, 18), x + 0.9, 0.003, -2.27); flatDecal(r, AK.stencil('KEEP CLEAR', { h: 0.2, color: 'rgba(40,42,46,0.7)' }), 29.4, 0.003, -1.95);
      wallText(r, 1, 'LIFE SUPPORT', 26.1, 4.8, 0.5, 'rgba(38,40,44,0.85)'); wallText(r, -1, 'UP', 22.9, 4.75, 0.45, RUST); wallDecal(r, -1, AK.stencil('', { kind: 'arrow', h: 0.36, color: RUST }), 22.9, 5.15, 0.07, PI);
    }

    // ════════ SUIT BAY: white cast walls, red markings, suits on their rail ════════
    {
      const r = A, b = r.heavy, d = r.deco, W = onWall(d, 1), Wn = onWall(d, -1);
      // ── three suits hanging, backs to the wall ──
      b.add(G.rb(4.6, 0.09, 0.09, 0.02), C.steel, 'metal', [37.95, 2.32, HW - 0.3]); for (const x of [35.8, 37.2, 38.7, 40.1]) W(G.rb(0.08, 0.16, 0.34, 0.02), 0x4b4e53, 'paint', x, 2.34, 0.17);
      [36.45, 37.95, 39.45].forEach((x, i) => { const z = 4.005, w = 0xc4bfb4, acc = [C.orange, 0x3f7a9a, C.red][i];
        b.add(G.rb(0.56, 0.7, 0.36, 0.09), w, 'paint', [x, 1.62, z]); b.add(G.rb(0.46, 0.32, 0.32, 0.08), tone(w, 0.92), 'paint', [x, 1.12, z]); b.add(G.rb(0.5, 0.07, 0.35, 0.02), 0x34363c, 'paint', [x, 1.29, z]);
        b.add(G.la([[0.15, 0], [0.175, 0.02], [0.175, 0.07], [0.15, 0.09]], 12), C.steel, 'metal', [x, 1.96, z]); b.add(G.cyl(0.14, 0.14, 0.02, 12), 0x101114, 'paint', [x, 2.0, z]);
        for (const s of [-1, 1]) { b.add(G.cyl(0.1, 0.095, 0.36, 7), w, 'cloth', [x + s * 0.36, 1.7, z], [0, 0, s * 0.12]); b.add(G.cyl(0.09, 0.08, 0.36, 7), w, 'cloth', [x + s * 0.4, 1.38, z - 0.02], [0.08, 0, s * 0.05]); b.add(G.cyl(0.103, 0.103, 0.05, 8), acc, 'paint', [x + s * 0.385, 1.53, z], [0, 0, s * 0.1]); b.add(G.rb(0.12, 0.17, 0.1, 0.035), 0x34363c, 'paint', [x + s * 0.41, 1.13, z - 0.03]);
          b.add(G.cyl(0.12, 0.11, 0.44, 7), w, 'cloth', [x + s * 0.135, 0.84, z]); b.add(G.cyl(0.11, 0.1, 0.42, 7), tone(w, 0.93), 'cloth', [x + s * 0.135, 0.44, z]); b.add(G.cyl(0.118, 0.118, 0.05, 8), 0x34363c, 'paint', [x + s * 0.135, 0.63, z]); b.add(G.rb(0.19, 0.16, 0.31, 0.05), 0x4b4e53, 'paint', [x + s * 0.135, 0.13, z - 0.04]); }
        b.add(G.rb(0.26, 0.16, 0.07, 0.02), 0x5d6067, 'paint', [x, 1.58, z - 0.2]); d.add(G.bx(0.05, 0.03, 0.01), acc, 'glow', [x - 0.07, 1.61, z - 0.238]); d.add(G.cyl(0.022, 0.022, 0.02, 6), C.red, 'paint', [x + 0.06, 1.58, z - 0.24], [PI / 2, 0, 0]); b.add(G.rb(0.13, 0.05, 0.02, 0.006), acc, 'paint', [x - 0.17, 1.8, z - 0.185]);
        b.add(G.rb(0.5, 0.62, 0.22, 0.05), 0x8d9096, 'paint', [x, 1.64, z + 0.29]); W(G.plate(0.5, 0.16, 0.03, 0.03), 0x24262a, 'paint', x, 2.62, 0.1); wallDecal(r, 1, AK.stencil(['SUIT 1', 'SUIT 2', 'SUIT 3'][i], { h: 0.11, color: TXT }), x, 2.62, 0.133); });
      // helmets on a shelf (their lids look out into the room)
      b.add(G.rb(1.9, 0.06, 0.42, 0.015), C.steel, 'metal', [42.0, 2.4, HW - 0.24]); for (const x of [41.2, 42.8]) W(G.rb(0.05, 0.22, 0.34, 0.01), 0x4b4e53, 'paint', x, 2.28, 0.17);
      [41.4, 42.0, 42.6].forEach((x, i) => { b.add(new THREE.SphereGeometry(0.19, 10, 7), 0xc4bfb4, 'cloth', [x, 2.62, HW - 0.26]); b.add(G.la([[0.14, 0], [0.17, 0.01], [0.17, 0.06], [0.14, 0.07]], 12), 0x34363c, 'paint', [x, 2.43, HW - 0.26]);
        const v = new THREE.SphereGeometry(0.2, 8, 4, PI * 1.18, PI * 0.64, PI * 0.28, PI * 0.38); b.add(v, 0x0b1018, 'gloss', [x, 2.62, HW - 0.265], [0, PI / 2, 0]); b.add(G.rb(0.05, 0.03, 0.26, 0.01), [C.orange, 0x3f7a9a, C.red][i], 'paint', [x, 2.812, HW - 0.26]); });
      // ── O₂ refill point (1.2 × 1.4 × 0.9 at 42.9, 3.975) ──
      { const x = 42.9, z = 3.975, f = z - 0.45; b.add(G.rb(1.2, 0.36, 0.9, 0.04), 0x5d6067, 'paint', [x, 0.18, z]); b.add(G.rb(1.2, 0.12, 0.9, 0.03), 0xb4b2ab, 'paint', [x, 1.34, z]); b.add(G.rb(1.1, 1.0, 0.3, 0.03), 0x34373c, 'paint', [x, 0.82, z + 0.28]); b.add(G.rb(0.1, 1.0, 0.8, 0.02), 0xb4b2ab, 'paint', [x + 0.535, 0.82, z]);
        for (let i = 0; i < 2; i++) { const cx = x - 0.4 + i * 0.36; b.add(G.la([[0, 0], [0.12, 0], [0.155, 0.05], [0.155, 0.66], [0.1, 0.78], [0.04, 0.8], [0.04, 0.88]], 12), i ? 0xb4b2ab : 0x3f7a9a, 'cloth', [cx, 0.37, z - 0.12]); for (const y of [0.55, 0.95]) b.add(G.cyl(0.162, 0.162, 0.05, 12, true), 0x34363c, 'paint', [cx, y, z - 0.12]); }
        b.add(G.tub(0.42, 0.86, 0.06, 0.06, 0.05, 0.03, 2), 0x8d9094, 'paint', [x + 0.28, 0.82, f + 0.16], [0, PI, 0]); b.add(G.rb(0.4, 0.9, 0.5, 0.02), 0x5d6067, 'paint', [x + 0.28, 0.82, f + 0.4]); gauge(d, [x + 0.28, 1.08, f + 0.13], PI, 0.12, 0.8); handwheel(d, [x + 0.28, 0.72, f + 0.1], [0, 0, 0.2], 0.95, C.red);
        crt(r, x, 1.64, HW - 0.2, 0.56, 0.32, PI, ['O2 FILL', 'READY'], '#4fd27a'); d.add(G.tube([[x + 0.1, 0.5, f + 0.12], [x - 0.1, 0.28, f + 0.02], [x - 0.4, 0.12, f + 0.02], [x - 0.62, 0.3, f + 0.08], [x - 0.63, 0.75, f + 0.16]], 0.028, 14, 6), C.orange, 'cloth'); }
      // ── fallen kit locker: low step (1.8 × 0.5 × 1.35 at 43.35, −1.8) ──
      { const x = 43.35, z = -1.8; b.add(G.rb(1.8, 0.42, 1.35, 0.04), 0x8d9094, 'paint', [x, 0.21, z]); for (const s of [-1, 1]) flat(b, G.loft(0.86, 1.26, 0.12, [[0, 0], [0, 0.06], [0.02, 0.08], [0.09, 0.08], [0.12, 0.05]], 3), tone(0xb4b2ab), 'paint', x + s * 0.445, 0.42, z);
        for (const s of [-1, 1]) d.add(G.rb(0.045, 0.04, 0.26, 0.012), C.red, 'paint', [x + s * 0.09, 0.5, z]); flatDecal(r, AK.stencil('KIT 3', { h: 0.2, color: '#b5301f' }), x + 0.45, 0.474, z, PI / 2); for (const q of [-0.4, 0.4]) d.add(G.rb(0.07, 0.1, 0.05, 0.012), C.steel, 'metal', [x - 0.91, 0.3, z + q]); }
      litter(r, 42.3, 44.3, -3.6, -2.7, 7);
      // ── red markings and lettering ──
      wallText(r, 1, 'SUIT BAY', 40.9, 4.8, 0.5, 'rgba(38,40,44,0.85)', 0.07); wallDecal(r, 1, AK.stencil('', { kind: 'arrow', h: 0.3, color: '#b5301f' }), 40.9, 6.0, 0.07, PI);
      Wn(G.rb(0.9, 0.04, 0.02, 0.006), C.red, 'paint', 36.1, 2.98, 0.075); wallDecal(r, -1, AK.stencil('NO NAKED FLAME', { kind: 'sign', h: 0.17, color: '#b5301f', bg: '#cfc8b8' }), 36.1, 1.95, 0.085); extinguisher(d, 37.25, 0.9, -HW + 0.09, 0);
      wallDecal(r, -1, AK.stencil('', { kind: 'tri', h: 0.3, color: '#b5301f' }), 43.7, 2.2, 0.085);
      for (const s of [-1, 1]) flatDecal(r, hazT(0.12, 18), 39.75 + s * 0.02, 0.016, s > 0 ? 0.75 : 0.76); flatDecal(r, AK.stencil('STAND CLEAR OF HATCH', { h: 0.17, color: 'rgba(150,40,26,0.8)' }), 39.75, 0.004, 1.0);

      // ── the airlock chamber from outside: cast shell, roof plant, big red number ──
      const CX = 26.5 * K, x0 = CX - 1.9, x1 = CX + 1.9, zf = -0.45, zb = -4.5, top = 3.32;
      const front = (g, hex, fin, x, y, out, rz) => b.add(g, hex, fin, [x, y, zf + out], [0, 0, rz || 0]);
      const cast = (w, h, t) => G.loft(w, h, 0.18, [[0, 0], [0.028, t], [0.1, t], [0.14, t - 0.035]], 2);
      front(cast(0.98, 2.98, 0.08), 0xb4b2ab, 'paint', x0 + 0.52, 1.62, 0);
      front(G.plate(0.62, 0.62, 0.02, 0.1, 2), C.red, 'paint', x0 + 0.52, 2.55, 0.045); decal(r, AK.stencil('A1', { h: 0.42, color: 'rgba(226,222,208,0.95)' }), [x0 + 0.52, 2.55, zf + 0.068], [0, 0, 0]);
      for (let i = 0; i < 7; i++) front(G.bx(0.5, 0.022, 0.02), 0x3a3d42, 'paint', x0 + 0.52, 0.45 + i * 0.055, 0.052);
      front(G.tub(0.44, 0.62, 0.045, 0.06, 0.05, 0.03, 2), 0x4b4e53, 'paint', x0 + 0.52, 1.42, 0.045); front(G.rb(0.2, 0.12, 0.03, 0.012), C.amber, 'paint', x0 + 0.52, 1.34, 0.07); d.add(G.bx(0.2, 0.06, 0.008), 0x4fd27a, 'glow', [x0 + 0.52, 1.56, zf + 0.066]); decal(r, AK.stencil('CYCLE', { h: 0.08, color: TXT }), [x0 + 0.52, 1.22, zf + 0.064], [0, 0, 0]);
      for (const s of [-1, 1]) decal(r, hazT(0.11, 18), [CX + s * 0.725, 1.12, -0.55 + 0.213], [0, 0, PI / 2]);
      // door pocket: the hatch slides behind this
      b.add(G.rb(1.3, 2.5, 0.09, 0.03), 0x9a9c9a, 'paint', [CX + 1.4, 1.27, zf + 0.075]); b.add(G.rb(0.16, 2.47, 0.36, 0.03), 0x8d9094, 'paint', [CX + 2.0, 1.27, zf - 0.07]);
      front(G.tub(1.02, 2.2, 0.03, 0.14, 0.09, 0.022, 3), 0xb4b2ab, 'paint', CX + 1.41, 1.28, 0.115); decal(r, AK.stencil('AIRLOCK', { h: 0.34, color: '#b5301f' }), [CX + 1.41, 1.35, zf + 0.126], [0, 0, PI / 2]);
      front(cast(1.0, 0.62, 0.07), 0xb4b2ab, 'paint', CX + 1.38, 2.86, 0); front(G.plate(1.5, 0.34, 0.05, 0.08, 2), 0x34373c, 'paint', CX, 2.96, 0);
      for (const [x, s] of [[x0, -1], [x1, 1]]) for (let i = 0; i < 2; i++) { const z = zf - 1.05 - i * 1.98; b.add(cast(1.9, 2.98, 0.08), tone(0xb4b2ab), 'paint', [x, 1.62, z], [0, s * PI / 2, 0]); if (i === 0) { b.add(G.plate(1.2, 1.1, 0.03, 0.14, 2), tone(0xa3a19a), 'paint', [x + s * 0.045, 2.0, z], [0, s * PI / 2, 0]); decal(r, AK.stencil('A1', { h: 0.7, color: '#b5301f' }), [x + s * 0.078, 2.0, z], [0, s * PI / 2, 0]); } d.add(G.cyl(0.02, 0.02, 1.2, 6), C.amber, 'paint', [x + s * 0.11, 1.0, z], [PI / 2, 0, 0]); for (const q of [-0.55, 0.55]) d.add(G.rb(0.09, 0.07, 0.04, 0.01), 0x34373c, 'paint', [x + s * 0.07, 1.0, z + q]); }
      for (const x of [x0 - 0.02, x1 + 0.02]) b.add(G.rb(0.18, 0.25, 4.1, 0.04), 0x4b4e53, 'paint', [x, top - 0.02, (zf + zb) / 2]); b.add(G.rb(4.0, 0.236, 0.2, 0.04), 0x4b4e53, 'paint', [CX, top - 0.02, zf - 0.02]);
      flat(b, G.tub(3.5, 3.7, 0.05, 0.1, 0.12, 0.03), 0x6d7076, 'paint', CX, top, -2.5);
      for (const [x, hex] of [[CX - 0.75, 0xb4b2ab], [CX - 0.05, 0x3f7a9a]]) { b.add(G.la([[0, -1.1], [0.08, -1.05], [0.12, -0.95], [0.12, 0.95], [0.08, 1.05], [0.03, 1.1], [0.03, 1.2], [0, 1.2]], 12), hex, 'cloth', [x, top + 0.14, -2.6], [PI / 2, 0, 0]); for (const z of [-0.6, 0.6]) { b.add(G.cyl(0.13, 0.13, 0.07, 12, true), 0x34363c, 'paint', [x, top + 0.14, -2.6 + z], [PI / 2, 0, 0]); b.add(G.rb(0.3, 0.1, 0.1, 0.02), 0x34363c, 'paint', [x, top + 0.05, -2.6 + z]); } }
      b.add(G.rb(0.8, 0.22, 1.1, 0.05), 0x8d9094, 'paint', [CX + 1.05, top + 0.11, -2.9]); for (let i = 0; i < 6; i++) b.add(G.bx(0.6, 0.02, 0.06), 0x222428, 'paint', [CX + 1.05, top + 0.223, -3.25 + i * 0.13]); b.add(G.rb(0.5, 0.2, 0.5, 0.04), C.orange, 'paint', [CX + 1.05, top + 0.1, -1.7]);
      for (const [q, hex] of [[-0.75, C.orange], [-0.05, 0x2b2d31]]) b.add(G.tube([[CX + q, top + 0.14, -1.4], [CX + q, top + 0.16, -1.15], [CX + q + 0.3, top + 0.1, -0.95], [CX + 0.8, top + 0.08, -1.0], [CX + 1.05, top + 0.18, -1.45]], 0.035, 12, 5), hex, 'cloth');
      b.add(G.tube([[CX + 1.05, top + 0.2, -3.4], [CX + 1.05, top + 0.3, -3.8], [CX + 1.05, top + 1.0, -4.2], [CX + 1.05, 6.1, -4.35]], 0.12, 10, 8), 0x8d9094, 'cloth');
    }

    // ════════ CARGO BAY: bare ribs, strapped freight, the sealed engine door ════════
    {
      const r = H, b = r.heavy, d = r.deco, W = onWall(d, 1), Wn = onWall(d, -1);
      // freight crate: dark core, inset panels, corner castings, lid, straps, stencil
      function crate(w, h, dd, x, y, z, ry, hex, l1, l2) {
        b.frame([x, y, z], [0, ry, 0]); const I = 0.035;
        b.add(G.bx(w - 2 * I, h - 0.02, dd - 2 * I), 0x26272a, 'paint', [0, h / 2, 0]);
        for (const [pw, rot, off] of [[w, 0, dd / 2], [w, PI, dd / 2], [dd, PI / 2, w / 2], [dd, -PI / 2, w / 2]]) b.add(G.tub(pw - 0.16, h - 0.2, 0.04, 0.06, 0.07, 0.022, -1), tone(hex), 'paint', [Math.sin(rot) * (off - 0.04), h / 2 - 0.01, Math.cos(rot) * (off - 0.04)], [0, rot, 0]);
        b.add(G.tub(w - 0.1, dd - 0.1, 0.04, 0.07, 0.09, 0.02), tone(hex, 1.05), 'paint', [0, h - 0.04, 0], [-PI / 2, 0, 0]);
        const cg = G.bx(0.13, 0.13, 0.13); for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const yy of sz * sx > 0 || h > 1 ? [0.065, h - 0.055] : [h - 0.055]) b.add(cg, 0x3a3c41, 'metal', [sx * (w / 2 - 0.055), yy, sz * (dd / 2 - 0.055)]);
        for (const sx of w > 1.3 ? [-0.3, 0.3] : [0.24]) { b.add(G.bx(0.07, h + 0.012, dd + 0.012), C.orange, 'cloth', [sx * w, h / 2, 0]); b.add(G.rb(0.1, 0.08, 0.03, 0.01), C.steel, 'metal', [sx * w, h * 0.72, dd / 2 + 0.01]); b.add(G.rb(0.1, 0.08, 0.03, 0.01), C.steel, 'metal', [sx * w, h * 0.72, -dd / 2 - 0.01]); }
        b.frame(null);
        const c = Math.cos(ry), s = Math.sin(ry), th = Math.min(0.2, h * 0.2, w * 0.95 / l1.length), pt = (lx, yy, lz) => [x + lx * c + lz * s, y + yy, z - lx * s + lz * c];
        for (const [f, rot] of [[1, 0], [-1, PI]]) { const o = f * (dd / 2 - 0.02); decal(r, AK.stencil(l1, { h: th, color: TXT }), pt((w > 1.3 ? 0 : -0.12) * w, h * 0.6, o), [0, ry + rot, 0]); if (l2) decal(r, AK.stencil(l2, { h: th * 0.5, color: TXT, px: 40 }), pt((w > 1.3 ? 0 : -0.12) * w, h * 0.6 - th * 0.95, o), [0, ry + rot, 0]); }
        decal(r, AK.stencil(l1, { h: th, color: TXT }), pt((w > 1.3 ? 0 : -0.12) * w, h - 0.016, 0), [-PI / 2, 0, ry]);
        decal(r, AK.stencil('', { kind: 'arrow', h: th * 0.9, color: RUST }), pt(w / 2 - 0.018, h * 0.5, 0), [0, ry + PI / 2, PI / 2]);
      }
      const yaw = (i) => (rng(i + 78000) - 0.5) * 0.5;                    // same tilt as the colliders were made for
      crate(1.2, 1.2, 1.2, 46.8, 0, 3.6, yaw(0), 0x7a6a48, 'KHAL', 'SURVEY'); crate(1.0, 1.0, 1.0, 48.3, 0, 3.3, yaw(1), 0x4a5f52, 'KHAL', 'FLYER SPARES'); crate(0.9, 0.9, 0.9, 47.4, 0, 1.8, yaw(2), 0x8a4a2c, 'FRAGILE', 'NAV KIT'); crate(0.8, 0.8, 0.8, 49.5, 0, -0.9, yaw(3), 0x7a6a48, 'TOOLS', 'KHAL');
      crate(1.62, 1.6, 2.1, 49.28, 0, 3.0, 0, 0x5d6168, 'P-03', 'CHARGE FRAME'); crate(1.62, 1.6, 2.1, 50.93, 0, 3.0, 0, 0x7a6a48, 'M-08', 'HEAVY LIFT'); crate(2.1, 0.8, 2.1, 53.4, 0, 3.3, 0, 0x4a5f52, 'L-07', 'DRILL STRING');
      b.add(G.rb(0.7, 0.32, 0.45, 0.04), C.red, 'paint', [50.6, 1.77, 3.5], [0, 0.3, 0]); b.add(G.rb(0.3, 0.05, 0.06, 0.015), C.steel, 'metal', [50.6, 1.96, 3.5], [0, 0.3, 0]); flat(d, G.pad(1.2, 0.9, 0.09), 0x6b5a48, 'cloth', 49.3, 1.6, 3.2, 0.3);       // toolbox and a folded tarp on top
      // drums
      [46.5, 47.2, 47.9].forEach((x, i) => { const hex = [0x2f5e7c, 0x8c3a2f, 0x4a4d52][i]; b.add(G.la([[0, 0], [0.28, 0], [0.3, 0.02], [0.285, 0.05], [0.285, 0.4], [0.3, 0.43], [0.285, 0.46], [0.285, 0.8], [0.3, 0.83], [0.28, 0.85], [0.265, 0.82], [0, 0.82]], 14), hex, 'paint', [x, 0, -4.055]);
        b.add(G.cp(0.04, 0.04, 0.03, 7), C.steel, 'metal', [x + 0.12, 0.835, -3.95]); b.add(G.cyl(0.289, 0.289, 0.1, 10, true), C.bone, 'paint', [x, 0.6, -4.055]); });
      d.add(G.tube([[46.3, 0.75, -3.72], [47.2, 0.7, -3.7], [48.1, 0.75, -3.72]], 0.018, 8, 4), C.orange, 'cloth');
      // ── cargo net over soft bags on the +z wall ──
      const nx0 = 54.6, nx1 = 57.3, bags = [[54.98, 0.75, 0.6, 0.72], [55.65, 0.66, 0.66, 0.56], [56.4, 0.8, 0.74, 0.82], [57.0, 0.6, 0.5, 0.5], [55.2, 1.5, 0.8, 0.66], [56.05, 1.62, 0.76, 0.66], [56.85, 1.45, 0.72, 0.72], [55.5, 2.35, 1.1, 0.7], [56.55, 2.35, 0.9, 0.7]];
      bags.forEach(([x, y, w, h], i) => W(G.pad(w, h, 0.06, 1), tone([0x7a6a48, 0x4a5f52, 0x6b4a3a, 0x5d6168][i % 4]), 'cloth', x, y, 0.062, (rnd() - 0.5) * 0.2));
      W(G.plate(2.9, 2.6, 0.02, 0.05), 0x2b2c2e, 'paint', 55.95, 1.55, 0.055);
      for (let i = 0; i <= 8; i++) { const x = nx0 + i * (nx1 - nx0) / 8; cable(r, [[x, 0.3, HW - 0.09], [x + 0.06, 1.1, HW - 0.165], [x - 0.04, 2.0, HW - 0.16], [x, 2.85, HW - 0.09]], 0.014, 0xb98a4a, 6); }
      for (let j = 0; j <= 7; j++) { const y = 0.35 + j * 0.35; cable(r, [[nx0, y, HW - 0.09], [nx0 + 0.9, y - 0.05, HW - 0.17], [nx1 - 0.9, y + 0.04, HW - 0.165], [nx1, y, HW - 0.09]], 0.014, 0xb98a4a, 6); }
      for (const x of [nx0, nx1]) W(G.rb(0.07, 2.7, 0.08, 0.02), C.steel, 'metal', x, 1.57, 0.08);
      // ── lift rail along the deck: a real rail with slots, clips and an end stop ──
      { const x0 = 46.575, len = 17.25, xc = x0 + len / 2, z = 0.45; for (const s of [-1, 1]) { b.add(G.rb(len, 0.07, 0.13, 0.015), 0x6d7076, 'metal', [xc, 0.035, z + s * 0.16]); } b.add(G.bx(len, 0.03, 0.2), 0x1a1b1e, 'paint', [xc, 0.018, z]);
        for (let i = 0; i < 43; i++) d.add(new THREE.PlaneGeometry(0.13, 0.13), 0x7a6a48, 'metal', [x0 + 0.25 + i * 0.4, 0.043, z], [-PI / 2, 0, 0]);                   // chain in the slot
        for (let i = 0; i < 12; i++) for (const s of [-1, 1]) d.add(G.rb(0.18, 0.045, 0.1, 0.012), 0x3a3c41, 'paint', [x0 + 0.7 + i * 1.45, 0.024, z + s * 0.27]); for (const s of [-1, 1]) flatDecal(r, hazT(0.1, 18), 51.5, 0.004, z + s * 0.42); for (const x of [53.5, 59.5, 61.5]) for (const s of [-1, 1]) flatDecal(r, hazT(0.1, 18), x, 0.004, z + s * 0.42); }
      // tie-down rings let into the deck
      for (const [x, z] of [[46, -2.4], [50.8, -2.4], [60, -2.4], [62.4, -2.4], [52.2, 1.6], [55, 1.6], [60.2, 1.6]]) { d.add(new THREE.TorusGeometry(0.075, 0.014, 3, 9), C.amber, 'metal', [x, 0.014, z], [PI / 2, 0, 0]); }
      // ── overhead crane with a hook ──
      b.add(G.rb(17.5, 0.12, 0.34, 0.02), 0x55565a, 'paint', [54.6, 7.6, 0.4]); b.add(G.rb(17.44, 0.3, 0.08, 0.02), 0x44464b, 'paint', [54.6, 7.8, 0.4]); b.add(G.rb(0.9, 0.5, 0.6, 0.06), C.amber, 'paint', [59.8, 7.2, 0.4]); b.add(G.cp(0.2, 0.2, 0.8, 10), 0x34363c, 'paint', [59.8, 6.95, 0.4], [PI / 2, 0, 0]);
      for (const s of [-1, 1]) b.add(G.cyl(0.016, 0.016, 2.2, 5, true), C.steel, 'metal', [59.8 + s * 0.1, 5.8, 0.4], [0, 0, s * 0.02]); b.add(G.rb(0.3, 0.34, 0.2, 0.04), C.amber, 'paint', [59.8, 4.6, 0.4]); b.add(new THREE.TorusGeometry(0.13, 0.035, 6, 12, 4.4), C.steel, 'metal', [59.8, 4.27, 0.4], [0, 0, 2.6]);
      pipe(r, 45.5, 64.2, 5.55, -1, 0.12, 0x7d8189); pipe(r, 45.5, 64.2, 5.25, -1, 0.05, C.orange);
      // shadow board of tools on the −z wall, handrail
      Wn(G.plate(1.5, 1.0, 0.03, 0.06), 0x3a3c41, 'paint', 50.6, 1.7, 0.075); [[-0.55, 0.6, C.steel], [-0.35, 0.5, C.red], [-0.15, 0.7, C.steel], [0.15, 0.55, C.amber], [0.4, 0.66, C.steel]].forEach(([q, h, hex], i) => { Wn(G.rb(0.045, h, 0.03, 0.01), hex, 'metal', 50.6 + q, 1.7, 0.115); Wn(G.loft(0.13, 0.11, 0.03, [[0, 0], [0.008, 0.032]]), C.steel, 'metal', 50.6 + q, 1.7 + h / 2, 0.1); });
      extinguisher(d, 52.2, 1.1, -HW + 0.09, 0); Wn(G.cyl(0.02, 0.02, 2.4, 6), C.amber, 'paint', 61.0 - 1.2, 1.1, 0.1, PI / 2); for (const x of [58.7, 60.9]) Wn(G.rb(0.05, 0.08, 0.1, 0.01), 0x33343a, 'paint', x, 1.1, 0.06);
      // ── FOCAL: the engine-bay door, a great round pressure hatch ──
      const tx = 64.5, ty = 2.75, ax = [0, 0, PI / 2], T = onBulk(b, tx, -1);
      for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) T(G.plate(1.74, 2.0, 0.05, 0.14), tone(j ? 0x56564f : 0x44443f), 'paint', -3.6 + i * 1.8, 1.05 + j * 2.06, 0);
      b.add(G.la([[1.98, 0], [2.36, 0], [2.36, 0.12], [2.28, 0.2], [2.06, 0.2], [1.98, 0.12]], 36), 0x4b4d52, 'paint', [tx - 0.03, ty, 0], ax);                                // collar
      b.add(G.la([[1.98, 0.06], [1.86, 0.14], [1.5, 0.14], [1.44, 0.24], [0.62, 0.3], [0.56, 0.24], [0, 0.24]], 32), 0x8a3220, 'paint', [tx - 0.03, ty, 0], ax);                  // door
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.3927, cy = Math.cos(a), sy = Math.sin(a); b.add(G.bx(0.13, 0.98, 0.17), 0x6d2818, 'paint', [tx - 0.3, ty + cy * 1.02, sy * 1.02], [a, 0, 0]); b.add(G.bx(0.2, 0.44, 0.24), 0xa9a49a, 'metal', [tx - 0.24, ty + cy * 1.95, sy * 1.95], [a, 0, 0]); b.add(G.cyl(0.05, 0.07, 0.08, 6), 0x34363c, 'paint', [tx - 0.36, ty + cy * 1.87, sy * 1.87], ax); }
      for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; d.add(new THREE.ConeGeometry(0.045, 0.03, 6, 1, true), C.steel, 'metal', [tx - 0.24, ty + Math.cos(a) * 2.18, Math.sin(a) * 2.18], ax); }
      b.add(new THREE.TorusGeometry(0.42, 0.045, 6, 20), C.bone, 'metal', [tx - 0.5, ty, 0], [0, PI / 2, 0]); for (let i = 0; i < 3; i++) b.add(G.rb(0.05, 0.8, 0.06, 0.015), C.bone, 'metal', [tx - 0.5, ty, 0], [i * PI / 3, 0, 0]); b.add(G.cp(0.11, 0.14, 0.26, 10), 0x34363c, 'paint', [tx - 0.4, ty, 0], ax);
      for (const s of [-1, 1]) { b.add(G.rb(0.3, 0.5, 0.3, 0.05), 0x34363c, 'paint', [tx - 0.16, ty + s * 0.9, 2.42]); }
      T(G.plate(3.7, 0.52, 0.05, 0.08, 2), 0x24262a, 'paint', 0, 5.7, 0.06); bulkDecal(r, tx, -1, AK.stencil('ENGINE BAY SEALED', { h: 0.36, color: 'rgba(240,235,220,0.95)' }), 0, 5.7, 0.113);
      for (const s of [-1, 1]) { bulkDecal(r, tx, -1, hazT(0.2, 18), s * 2.9, 2.0, 0.056, PI / 2); bulkDecal(r, tx, -1, AK.stencil('', { kind: 'tri', h: 0.5, color: '#d59a22' }), s * 3.6, 3.2, 0.056); }
      T(G.rb(0.44, 0.12, 0.4, 0.03), 0x34363c, 'paint', 0, 5.22, 0.2); d.add(G.cp(0.12, 0.13, 0.2, 10, 0.03), 0xff3020, 'glow', [tx - 0.28, 5.4, 0]); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.78; d.add(G.bx(0.015, 0.24, 0.015), 0x1a1b1e, 'paint', [tx - 0.28 + Math.cos(a) * 0.15, 5.4, Math.sin(a) * 0.15]); }
      wallText(r, 1, 'CARGO', 51.0, 4.8, 0.6); wallText(r, 1, 'UP', 60.0, 4.6, 0.5, RUST); wallDecal(r, 1, AK.stencil('', { kind: 'arrow', h: 0.4, color: RUST }), 60.0, 5.3, 0.066, PI);
      litter(r, 58.8, 63.4, 2.4, 4.0, 6);
    }
    // the plain dark boxes behind the panels: one mesh for the lot
    { const L = R.children.filter(o => o.isMesh && o.visible && o.geometry.type === 'BoxGeometry' && o.material.color && o.material.color.getHex() === 0x1d1f23), b = AK.batch();
      for (const m of L) { b.add(m.geometry, 0x1d1f23, 'paint', m.position.toArray(), [m.rotation.x, m.rotation.y, m.rotation.z]); R.remove(m); }
      const me = b.build(R).paint; me.name = 'int_backing'; for (const o of R.children.filter(o => o.isMesh && !o.visible)) R.remove(o); }
    // ════════ THE WAY ON: glow tape. Pale green, no power needed, so it is the one colour red light can't swallow ════════
    const TAPE = 0x7fb072, TAPE2 = 0x4c6b44;
    [[7, 0.5, F, Q], [14, -0.6, Q, L], [23, 0.4, L, A], [30, -0.4, A, H]].forEach(([xd, dzd, rA, rB]) => { const x = xd * K, dz = dzd * K, dw = 0.85 * K;
      for (const [r, f] of [[rA, -1], [rB, 1]]) { const B = onBulk(r.deco, x, f);
        for (const s of [-1, 1]) { B(G.bx(0.035, 0.5, 0.012), TAPE, 'glow', dz + s * (dw + 0.19), 2.16, 0.272); B(G.bx(0.32, 0.035, 0.012), TAPE, 'glow', dz + s * (dw + 0.045), 2.43, 0.272); B(G.bx(0.035, 0.3, 0.012), TAPE, 'glow', dz + s * (dw + 0.19), 0.24, 0.272); }
        for (let i = 0; i < 3; i++) for (const s of [-1, 1]) r.deco.add(G.bx(0.05, 0.008, 0.26), i ? TAPE2 : TAPE, 'glow', [x + f * (0.55 + i * 0.42) + (s > 0 ? 0 : 0), 0.008, dz + s * 0.095], [0, s * f * 0.7, 0]); } });      // chevrons on the deck, pointing through
    // amber = work here (the brace); the stabiliser's own floor marks are with the machine, and go green when it runs
    for (const [x, z, sx, sz] of [[55.2, -0.5, 1, -1], [59.3, -0.5, -1, -1], [55.2, -4.1, 1, 1], [59.3, -4.1, -1, 1]]) { H.deco.add(G.bx(0.5, 0.008, 0.06), 0xc07a20, 'glow', [x + sx * 0.25, 0.008, z]); H.deco.add(G.bx(0.06, 0.008, 0.44), 0xc07a20, 'glow', [x + sx * 0.03, 0.008, z + sz * 0.25]); }
    // ════════ TRACES: three small robots have lived here for two days ════════
    { const claw = (n, l, w) => G.strokes(Array.from({ length: n }, (_, i) => [[(i - (n - 1) / 2) * w - 0.02, l / 2 - i * 0.012], [(i - (n - 1) / 2) * w + 0.006, 0], [(i - (n - 1) / 2) * w + 0.05, -l / 2 + i * 0.016]]), 0.011, true), SCR = 0xb9b4a8, CHALK = 0xe2dac4;
      // flight deck: the radio drawer they open every day, his mug stood up again beside its old ring
      for (const [x, y, z, a] of [[3.55, 0.6, 0.1, 0], [3.86, 0.52, -0.5, 1], [3.7, 0.36, 0.2, 2]]) F.deco.add(claw(3, 0.17, 0.034), SCR, 'metal', [x, y, -3.45 + 0.566], [0, 0, z]);
      flatDecal(F, AK.stencil('O', { h: 0.12, color: 'rgba(58,34,18,0.8)' }), 3.76, 1.004, -3.1); F.deco.add(G.cyl(0.03, 0.03, 0.006, 8), 0x2a1a10, 'paint', [3.62, 1.05, -3.05]);
      F.deco.add(G.rb(0.62, 0.2, 0.4, 0.02), 0x8a6a44, 'paint', [5.55, 0.1, -2.62], [0, 0.12, 0]); F.deco.add(G.bx(0.5, 0.012, 0.3), 0xb9b4a8, 'paint', [5.55, 0.206, -2.62], [0, 0.12, 0]);   // a box to stand on: the desk is higher than they are
      // crew quarters: four figures scratched low on the fallen deck. One tall, three short
      { const g = [], cx = [0, 0.2, 0.36, 0.52], h = [0.4, 0.2, 0.21, 0.19];
        const O = (x, y, r) => Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * 0.9) * r, y + Math.sin(i * 0.9) * r * 1.06]);
        g.push(O(0, 0.36, 0.045), [[0, 0.31], [0.006, 0.14]], [[0.006, 0.14], [-0.05, 0]], [[0.006, 0.14], [0.06, 0.004]], [[0, 0.27], [-0.09, 0.17]], [[0, 0.27], [0.1, 0.15]]);
        for (let i = 1; i < 4; i++) { const x = cx[i], t = h[i]; g.push([[x - 0.055, 0.03], [x - 0.034, t], [x + 0.036, t - 0.006], [x + 0.058, 0.028], [x - 0.06, 0.034]], [[x - 0.018, t - 0.055], [x - 0.016, t - 0.075]], [[x + 0.016, t - 0.055], [x + 0.018, t - 0.075]], [[x + 0.0, t], [x + 0.008, t + 0.045]], [[x - 0.03, 0.03], [x - 0.03, 0]], [[x + 0.03, 0.03], [x + 0.03, 0]]); g.push([[x - 0.045, t * 0.55], [i === 1 ? 0.1 : x - 0.1, 0.13]]); }
        g.push([[-0.16, -0.012], [0.64, -0.02]]);
        Q.deco.add(G.strokes(g, 0.0105), CHALK, 'metal', [12.95, 0.42, -1.7625 + 0.056], null, 1.25); Q.deco.add(claw(3, 0.13, 0.03), SCR, 'metal', [14.02, 0.66, -1.7625 + 0.056], [0, 0, 0.5]); }
      // life support: three charging mats under the tube bank, edges chewed by small feet
      [[28.65, 0x2f7fb8, 0.03], [29.4, 0xe0b838, -0.02], [30.15, 0xb5301f, 0.04]].forEach(([x, hex, a], i) => { const z = -3.7;
        const o = []; for (let k = 0; k < 16; k++) { const t = k / 16 * 6.283, c = Math.cos(t), q = Math.sin(t), m = 0.31 / Math.max(Math.abs(c), Math.abs(q)); const w = Math.min(m, 0.385) * (0.95 + rnd() * 0.05) - (q < -0.4 && rnd() < 0.5 ? 0.035 : 0); o.push([c * w, q * w]); }
        L.deco.add(G.slab(o, 0.022), 0x24262a, 'cloth', [x, 0.013, z], [-PI / 2, 0, a]);
        for (const s of [-1, 1]) L.deco.add(G.rb(0.15, 0.008, 0.2, 0.002), 0x5a5c60, 'cloth', [x + s * 0.12, 0.027, z + 0.03], [0, a + s * 0.09, 0]);     // where the feet go
        L.deco.add(G.bx(0.34, 0.012, 0.045), hex, 'paint', [x, 0.028, z - 0.24], [0, a, 0]); led(L, x + 0.22, 0.045, z - 0.24, 0, 0x7fe8b0, 0.9, i * 1.4);
        cable(L, [[x, 0.03, z - 0.28], [x + 0.05, 0.03, z - 0.5], [x + 0.02, 0.2, z - 0.72], [x + 0.02, 0.5, z - 0.78]], 0.013, hex, 5); });
      // suit bay: bolts sorted by size on a cloth on the kit locker; heel marks from the day they dragged him out
      flat(A.deco, G.plate(0.34, 1.12, 0.008, 0.02), 0x35506b, 'cloth', 42.93, 0.472, -1.8, 0.03);
      for (let i = 0; i < 8; i++) { const k = 1 - i * 0.085, z = -2.26 + i * 0.13; A.deco.add(G.cyl(0.046 * k, 0.046 * k, 0.03, 6), C.steel, 'metal', [42.86, 0.497, z]); A.deco.add(G.cyl(0.022 * k, 0.022 * k, 0.17 * k, 6), 0xc8ccd2, 'metal', [42.95 + 0.02 * k, 0.5, z], [0, 0, PI / 2]); }
      for (const q of [-0.12, 0.12]) A.deco.add(G.strokes([[[34.95, 0.6 + q], [36.2, 0.35 + q * 0.9], [37.6, -0.35 + q], [38.7, -0.95 + q * 1.1]], [[39.0, -1.02 + q], [39.5, -0.86 + q * 0.8]]], 0.05, true).rotateX(-PI / 2), 0x4a4b4d, 'cloth', [0, 0.012, 0]);
      // cargo bay: the crate they keep going back to, and one tally for each day
      for (const [x, y, z, a] of [[49.36, 0.46, 0.2, 0], [49.7, 0.38, -0.3, 1]]) { H.deco.add(claw(3, 0.16, 0.032), SCR, 'metal', [x, y, -0.9 + 0.425], [0, (rng(78003) - 0.5) * 0.5, z]); }
      H.deco.add(G.strokes([[[0, 0.2], [0.012, 0]], [[0.075, 0.205], [0.07, -0.005]]], 0.016), CHALK, 'metal', [51.75, 0.72, -HW + 0.105]); H.deco.add(claw(3, 0.15, 0.03), SCR, 'metal', [53.95, 0.62, -HW + 0.105], [0, 0, 0.35]);
    }
    // ════════ BUILD ════════
    const ledTick = [];
    for (const r of rooms) {
      if (r.leds.length) { const g = G.bx(0.045, 0.045, 0.02); for (const q of r.leds) r.deco.add(g, 0xffffff, 'glow', [q.x, q.y, q.z], [0, q.ry, 0]); }   // last into the unlit mesh, so their colours sit at its end
      const built = r.all.build(R, { shade: true, cams: int_CAM[r.name], high: 3.2 }); int_see.rooms[r.name] = built.solid; if (r.nd) r.dec.build(R);
      if (r.ns) { const src = wreckLevel.lights[r.light], g = r.strips.build(R).glow; g.name = 'int_strips_' + r.name;
        g.material = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); D.follow.push({ m: g.material, src, k: r.stripK, min: 0.25, base: src.intensity }); }
      if (r.leds.length) {                                 // blinking lamps: colours refreshed 6 times a second
        const col = built.glow.geometry.attributes.color, o0 = col.count - r.leds.length * 36, cs = r.leds.map(q => new THREE.Color(q.color)); let last = -1;
        ledTick.push((t) => { const s = Math.floor(t * 6); if (s === last) return; last = s;
          r.leds.forEach((q, i) => { const k = Math.sin(t * q.rate + q.ph) > 0.3 ? 1 : 0.12, c = cs[i]; for (let v = o0 + i * 36; v < o0 + i * 36 + 36; v++) col.setXYZ(v, c.r * k, c.g * k, c.b * k); }); col.needsUpdate = true; });
      }
    }
    for (const [src, list] of D.poolList) D.buildPools(src, list);
    D.anim.push({ tick(t) { for (const f of ledTick) f(t); } });
    return { rooms };
  })();

  // ============================================================
  // AIRLOCK (v0.20.0) — the one way in and out of the wreck.
  // Outside: press the pad, the outer hatch opens, he walks in, it
  // closes behind him (fade). Inside he stands in a small chamber with
  // the outer hatch at his back: amber, hiss, pressure climbs, green,
  // the inner hatch slides open. From inside the ship you only ever see
  // the inner hatch; from outside, only the outer one. Leaving is the
  // same cycle in reverse.
  // ============================================================
  const airlockCycle = (function () {
    const R = wreckLevel.root, HW = WL_HALF_W * WL_K;
    const CX = 26.5 * WL_K, W = 3.4, X0 = CX - W / 2, X1 = CX + W / 2;
    const ZO = -HW + 0.02, ZI = -0.55, H = 3.2, DW = 1.3, DH = 2.25;
    const mWall = 0x2a2d32, mFrame = 0x34373c, sf = int_batch(), st = int_batch();      // sf: shell and doorway, seen from the suit bay. st: only from inside the chamber
    const boxes = [];
    function add(geo, mat, x, y, z, solid) {
      sf.cast.add(geo, mat, 'paint', [x, y, z]);
      if (solid) { geo.computeBoundingBox(); const bb = geo.boundingBox;
        wreckLevel.boxes.push({ x, z, hx: (bb.max.x - bb.min.x) / 2, hz: (bb.max.z - bb.min.z) / 2, yaw: 0, y0: y + bb.min.y, y1: y + bb.max.y, walkable: false }); }
    }
    const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    // ── chamber shell ──
    add(B(0.2, H, ZI - ZO), mWall, X0 - 0.1, H / 2, (ZO + ZI) / 2, true);
    add(B(0.2, H, ZI - ZO), mWall, X1 + 0.1, H / 2, (ZO + ZI) / 2, true);
    const segW = (W - DW) / 2;
    add(B(segW, H, 0.2), mWall, X0 + segW / 2, H / 2, ZI, true);
    add(B(segW, H, 0.2), mWall, X1 - segW / 2, H / 2, ZI, true);
    add(B(DW, H - DH, 0.2), mWall, CX, DH + (H - DH) / 2, ZI, false);           // lintel
    add(B(W + 0.4, 0.12, ZI - ZO + 0.2), mFrame, CX, H + 0.06, (ZO + ZI) / 2, false);   // ceiling
    // ── v0.26.0: the chamber fit-out. st = everything that stays put, one mesh per finish ──
    const G = int_G, C = AK.C, PI = Math.PI, sd = AK.decals(), WHITE = 0xb4b2ab, PALE = 0x8d9094;
    const hazard = (h, ratio) => AK.stencil('', { kind: 'stripes', px: 32, ratio, h, color: '#d59a22', bg: '#1a1a1c' });
    const castG = (w, h, t) => G.loft(w, h, 0.18, [[0, 0], [0.028, t], [0.1, t], [0.14, t - 0.035]], 2);
    // inner doorway: deep posts and header with rounded corners, hazard edging on both faces
    for (const s of [-1, 1]) sf.cast.add(G.rb(0.2, DH + 0.1, 0.42, 0.035), 0x3b3e43, 'paint', [CX + s * (DW / 2 + 0.07), DH / 2, ZI]);
    sf.cast.add(G.rb(DW + 0.34, 0.24, 0.42, 0.035), 0x3b3e43, 'paint', [CX, DH + 0.09, ZI]);
    { const arc = [[0, 0]]; for (let i = 0; i <= 4; i++) { const a = i / 4 * PI / 2; arc.push([0.26 - Math.sin(a) * 0.26, -0.26 + Math.cos(a) * 0.26]); }
      const fil = G.slab(arc.reverse(), 0.38); for (const s of [-1, 1]) sf.add(fil, 0x34373c, 'paint', [CX + s * (DW / 2 - 0.02), DH - 0.02, ZI], [0, s > 0 ? PI : 0, 0]); }
    { const f = -1, z = ZI + f * 0.213, ry = PI;   // the room side of this edging is with the suit bay's stencils
      for (const s of [-1, 1]) sd.add(hazard(0.11, 18), [CX + s * (DW / 2 + 0.075), 1.12, z], [0, ry, PI / 2]); }
    // side walls: cast panels, handrails, a red line, light strips
    for (const s of [-1, 1]) { const x = s < 0 ? X0 : X1, ry = -s * PI / 2;
      for (let i = 0; i < 2; i++) { const z = ZO + 1.06 + i * 1.9; st.add(castG(1.82, 2.4, 0.085), i ? WHITE : 0xaaa8a1, 'paint', [x, 1.58, z], [0, ry, 0]); st.add(G.plate(1.3, 0.9, 0.03, 0.12, 2), PALE, 'paint', [x - s * 0.05, i ? 2.05 : 1.85, z], [0, ry, 0]); st.add(G.plate(1.82, 0.3, 0.05, 0.04), 0x4b4e53, 'paint', [x, 0.18, z], [0, ry, 0]);
        for (let k = 0; k < 5; k++) st.add(G.bx(0.02, 0.022, 0.7), 0x26282c, 'paint', [x - s * 0.055, 0.62 + k * 0.06, z]); }
      st.add(G.rb(0.14, H, 0.2, 0.03), 0x5d6067, 'paint', [x - s * 0.04, H / 2, ZO + 2.01]);
      st.add(G.cyl(0.02, 0.02, 3.2, 6), C.amber, 'paint', [x - s * 0.105, 1.12, (ZO + ZI) / 2], [PI / 2, 0, 0]); for (const z of [ZO + 0.5, ZO + 1.7, ZO + 2.3, ZI - 0.5]) st.add(G.rb(0.1, 0.07, 0.045, 0.01), 0x34373c, 'paint', [x - s * 0.06, 1.12, z]);
      sd.add(AK.stencil(s < 0 ? 'CHECK SEALS' : 'WAIT FOR GREEN', { h: 0.13, color: '#b5301f' }), [x - s * 0.084, 1.95, s < 0 ? ZO + 2.96 : ZO + 2.96], [0, ry, 0]);
      sd.add(AK.stencil('', { kind: 'arrow', h: 0.22, color: '#b5301f' }), [x - s * 0.084, 1.85, ZO + 1.06], [0, ry, s < 0 ? 0 : PI]); }
    // roof: light panels in a housing, conduit
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xfff1dc, toneMapped: false });
    st.add(G.plate(2.2, 3.4, 0.03, 0.1), 0x5d6067, 'paint', [CX, H - 0.0, (ZO + ZI) / 2], [PI / 2, 0, 0]);
    for (const s of [-1, 1]) { st.add(G.rb(0.3, 0.08, 2.7, 0.025), 0x34373c, 'paint', [CX + s * 0.62, H - 0.05, (ZO + ZI) / 2]); }
    const strips = new THREE.Mesh(B(1.42, 0.03, 2.5), glowMat); strips.position.set(CX, H - 0.095, (ZO + ZI) / 2); R.add(strips);
    st.add(B(1.06, 0.05, 2.52), 0x5d6067, 'paint', [CX, H - 0.1, (ZO + ZI) / 2]);   // one light panel with a dark middle reads as two strips
    // front wall, chamber side: cast panel left, the pressure panel's housing right
    const zf = ZI - 0.1; st.add(castG(0.92, 2.7, 0.07), WHITE, 'paint', [X0 + 0.49, 1.62, zf], [0, PI, 0]); st.add(G.rb(0.34, 0.42, 0.09, 0.03), C.red, 'paint', [X0 + 0.49, 1.6, zf - 0.07]); sd.add(AK.stencil('AID', { h: 0.13, color: 'rgba(230,226,210,0.95)' }), [X0 + 0.49, 1.6, zf - 0.117], [0, PI, 0]);
    st.add(G.rim(0.74, 0.46, 0.07, 0.06, 0.085, 2), 0x34373c, 'paint', [X1 - 0.38, 1.5, zf], [0, PI, 0]); st.add(G.plate(0.72, 0.8, 0.05, 0.08), WHITE, 'paint', [X1 - 0.4, 0.82, zf], [0, PI, 0]); st.add(G.plate(0.72, 1.2, 0.05, 0.08), WHITE, 'paint', [X1 - 0.4, 2.4, zf], [0, PI, 0]);
    for (let i = 0; i < 4; i++) st.add(G.rb(0.09, 0.07, 0.04, 0.012), [C.red, C.bone, C.bone, C.amber][i], 'paint', [X1 - 0.58 + i * 0.13, 1.1, zf - 0.06]);
    // ── inner hatch: slides sideways into the wall ──
    const inner = new THREE.Group(); inner.position.set(CX, 0, ZI); R.add(inner);
    {
      const b = int_batch(), d = AK.decals();
      b.cast.add(G.rb(DW, DH, 0.09, 0.02), 0x4b4e53, 'paint', [0, DH / 2, 0]);
      for (const f of [-1, 1]) {
        const ry = f > 0 ? 0 : PI, k = f > 0 ? 1 : 0.6, P = (g, hex, fin, x, y, z, rz) => b.add(g, hex, fin, [x * f, y, f * z], [0, ry, rz || 0]);
        P(G.loft(1.2, 2.12, 0.3, [[0, 0], [0, 0.03 * k], [0.03, 0.055 * k], [0.1, 0.055 * k], [0.135, 0.03 * k]], 4), WHITE, 'paint', 0, DH / 2, 0.045);
        P(G.rim(0.56, 0.66, 0.08 * k, 0.22, 0.09, 4), 0x34373c, 'paint', 0, 1.6, 0.05); P(G.loft(0.42, 0.52, 0.16, [[0, 0], [0.004, 0.01]], 4), 0x0d1722, 'gloss', 0, 1.6, 0.066);
        P(G.plate(0.86, 0.3, 0.022 * k, 0.08, 2), C.red, 'paint', 0, 0.42, 0.066); d.add(AK.stencil(f > 0 ? 'INNER HATCH' : 'TO SUIT BAY', { h: 0.12, color: 'rgba(232,228,214,0.95)' }), [0, 0.42, f * 0.093], [0, ry, 0]);
        for (const s of [-1, 1]) { P(G.rb(0.05, 0.5, 0.05, 0.015), 0x34373c, 'paint', s * 0.42, 1.55, 0.06); d.add(AK.stencil('', { kind: 'arrow', h: 0.13, color: '#b5301f' }), [s * 0.36 * f, 0.95, f * 0.082], [0, ry, s < 0 ? 0 : PI]); }
        if (f > 0) { b.add(G.cp(0.24, 0.26, 0.03, 18, 0.01), PALE, 'paint', [0, 0.95, 0.085], [PI / 2, 0, 0]); b.add(new THREE.TorusGeometry(0.18, 0.02, 6, 18), C.red, 'paint', [0, 0.95, 0.145]); for (let i = 0; i < 3; i++) b.add(G.rb(0.34, 0.03, 0.02, 0.006), C.red, 'paint', [0, 0.95, 0.14], [0, 0, i * PI / 3]); b.add(G.cp(0.05, 0.06, 0.07, 10), 0x34373c, 'paint', [0, 0.95, 0.125], [PI / 2, 0, 0]); }
        else b.add(G.rb(0.4, 0.05, 0.03, 0.01), C.red, 'paint', [0, 0.95, -0.085]);
      }
      b.build(inner, { cams: int_CAM.air.concat(int_CAM.chamber), m: new THREE.Matrix4().makeTranslation(CX, 0, ZI) }); d.build(inner);
    }
    // ── outer hatch (inside face): heavy, round-cornered look via a dark seam ──
    const OW = 1.5, OH = 2.4; let sky;
    const outer = new THREE.Group(); outer.position.set(CX, 0, ZO + 0.08); R.add(outer);
    {
      const b = int_batch(), d = AK.decals(), P = (g, hex, fin, x, y, z, rz) => b.add(g, hex, fin, [x, y, z], [0, 0, rz || 0]), RD = 0x8f3a22;
      b.add(G.rb(OW, OH, 0.12, 0.03), 0x34373c, 'paint', [0, OH / 2, 0]);
      P(G.loft(1.4, 2.28, 0.4, [[0, 0], [0, 0.05], [0.03, 0.08], [0.09, 0.08], [0.13, 0.045], [0.24, 0.045], [0.28, 0.07]], 5), RD, 'paint', 0, OH / 2, 0.06);
      for (const y of [0.62, 1.86]) P(G.plate(0.78, 0.36, 0.03, 0.1, 3), 0x7d3019, 'paint', 0, y, 0.125);
      b.add(G.la([[0.27, 0], [0.27, 0.05], [0.24, 0.08], [0.19, 0.08], [0.17, 0.02]], 20), 0x34373c, 'paint', [0, 1.86, 0.13], [PI / 2, 0, 0]); b.add(G.la([[0.18, 0.03], [0.1, 0.045], [0, 0.05]], 20), 0x0b1018, 'gloss', [0, 1.86, 0.13], [PI / 2, 0, 0]); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b.add(G.cp(0.016, 0.016, 0.016, 6), C.steel, 'metal', [Math.cos(a) * 0.225, 1.86 + Math.sin(a) * 0.225, 0.215], [PI / 2, 0, 0]); }
      b.add(G.la([[0.34, 0], [0.34, 0.02], [0.3, 0.05], [0.1, 0.05], [0.08, 0.11], [0, 0.11]], 18), PALE, 'paint', [0, 1.2, 0.12], [PI / 2, 0, 0]);
      b.add(new THREE.TorusGeometry(0.26, 0.03, 6, 20), C.amber, 'paint', [0, 1.2, 0.24]); for (let i = 0; i < 3; i++) b.add(G.rb(0.5, 0.045, 0.03, 0.01), C.amber, 'paint', [0, 1.2, 0.235], [0, 0, i * PI / 3 + 0.2]);
      for (const s of [-1, 1]) for (const y of [0.5, 1.2, 1.9]) { P(G.rb(0.26, 0.09, 0.07, 0.02), C.steel, 'metal', s * 0.58, y, 0.155); b.add(G.cp(0.05, 0.05, 0.05, 8), 0x34373c, 'paint', [s * 0.5, y, 0.19], [PI / 2, 0, 0]); }       // locking dogs
      d.add(AK.stencil('OUTER HATCH', { h: 0.12, color: 'rgba(232,228,214,0.95)' }), [0, 0.66, 0.158], [0, 0, 0]); d.add(AK.stencil('VACUUM BEYOND', { h: 0.075, color: '#e0a83a' }), [0, 0.53, 0.158], [0, 0, 0]);
      b.build(outer, { cams: int_CAM.chamber.map(q => [q[0] - 1.6, q[1] + 1.6, ...q.slice(2)]), m: new THREE.Matrix4().makeTranslation(CX, 0, ZO + 0.08) }); d.build(outer);
      // fixed collar round it, black sky behind it
      st.add(G.rim(OW + 0.46, 2.92, 0.27, 0.46, 0.25, 5), 0x4b4e53, 'paint', [CX, 1.17, ZO]); for (const s of [-1, 1]) sd.add(hazard(0.12, 18), [CX + s * (OW / 2 + 0.12), 1.12, ZO + 0.272], [0, 0, PI / 2]);
      sky = new THREE.Mesh(new THREE.PlaneGeometry(OW, OH), new THREE.MeshBasicMaterial({ color: 0x000000 })); sky.position.set(CX, OH / 2, ZO - 0.008); R.add(sky);
      for (const s of [-1, 1]) st.add(G.plate(0.62, 2.9, 0.06, 0.1), WHITE, 'paint', [CX + s * 1.38, 1.6, ZO], [0, 0, 0]);
    }
    // ── status lamps (chamber side and room side) + chamber light ──
    const lampMats = [], lg = AK.batch();
    for (const [z, f] of [[ZI, 1], [ZI, -1], [ZO + 0.08, 1]]) {
      const y = (z === ZI ? DH + 0.32 : OH + 0.32), z2 = z === ZI ? z + f * 0.14 : ZO + 0.29;
      sf.add(G.rb(0.66, 0.17, 0.1, 0.03), mFrame, 'paint', [CX, y, z2 - f * 0.03]); lg.add(G.rb(0.54, 0.08, 0.06, 0.015), 0xffffff, 'glow', [CX, y, z2 + f * 0.02]);
    }
    const lampMesh = lg.build(R).glow; int_see.auto(lampMesh, ['air', 'chamber']); lampMats.push(lampMesh.material = new THREE.MeshBasicMaterial({ color: 0xd23c28 }));   // all three always show the same colour
    const cams = int_CAM.air.concat(int_CAM.chamber); int_see.auto(sf.build(R, { shade: true, cams }).solid, ['air', 'chamber']); int_see.auto(inner, ['air', 'chamber']); const stM = st.build(R, { shade: true, cams: int_CAM.chamber.concat(int_CAM.air) }).solid, sdM = sd.build(R);
    const cl = new THREE.PointLight(0xfff1dc, 0.6, 6, 2); cl.position.set(CX, H - 0.3, (ZO + ZI) / 2); R.add(cl);
    const beacon = new THREE.SpotLight(0xffa020, 0, 7, 0.5, 0.5, 1.3); beacon.position.set(CX - 1.1, H - 0.2, ZI - 0.35); R.add(beacon); R.add(beacon.target);
    const beaconMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 10), new THREE.MeshBasicMaterial({ color: 0x5a3a10 }));
    beaconMesh.position.copy(beacon.position); R.add(beaconMesh);
    // ── pressure panel (chamber side, next to the inner door) ──
    const pc = document.createElement('canvas'); pc.width = 256; pc.height = 128;
    const pTex = new THREE.CanvasTexture(pc);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.28), new THREE.MeshBasicMaterial({ map: pTex, toneMapped: false }));
    panel.position.set(X1 - 0.38, 1.5, ZI - 0.115); panel.rotation.y = Math.PI; R.add(panel);
    for (const o of [stM, sdM, strips, beaconMesh, panel, sky, outer]) int_see.auto(o, ['chamber']);
    let lastP = -1, lastMsg = '';
    function drawPanel(kpa, msg, col) {
      const k = Math.round(kpa); if (k === lastP && msg === lastMsg) return; lastP = k; lastMsg = msg;
      const g = pc.getContext('2d'); g.fillStyle = '#0d1410'; g.fillRect(0, 0, 256, 128);
      g.fillStyle = col; g.font = '700 22px monospace'; g.fillText('AIRLOCK', 14, 30);
      g.font = '20px monospace'; g.fillText(msg, 14, 58);
      g.strokeStyle = col; g.lineWidth = 2; g.strokeRect(14, 76, 228, 22); g.fillRect(16, 78, 224 * Math.min(1, kpa / 101), 18);
      g.fillText(k.toFixed(0).padStart(3, ' ') + ' kPa', 150, 120); pTex.needsUpdate = true;
    }
    drawPanel(101, 'READY', '#4fd27a');
    // ── sounds ──
    function thunk() {
      if (!audioCtx || !masterGain) return; const t0 = audioCtx.currentTime;
      const o = audioCtx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(90, t0); o.frequency.exponentialRampToValueAtTime(38, t0 + 0.25);
      const e = audioCtx.createGain(); e.gain.setValueAtTime(0.0001, t0); e.gain.exponentialRampToValueAtTime(0.22, t0 + 0.01); e.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4);
      o.connect(e); e.connect(masterGain); o.start(t0); o.stop(t0 + 0.45);
    }
    function hiss(secs, rising) {
      if (!audioCtx || !masterGain) return; const t0 = audioCtx.currentTime, n = Math.floor(audioCtx.sampleRate * secs);
      const buf = audioCtx.createBuffer(1, n, audioCtx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const src = audioCtx.createBufferSource(); src.buffer = buf;
      const f = audioCtx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.7;
      f.frequency.setValueAtTime(rising ? 700 : 2600, t0); f.frequency.linearRampToValueAtTime(rising ? 2600 : 600, t0 + secs);
      const e = audioCtx.createGain(); e.gain.setValueAtTime(0, t0); e.gain.linearRampToValueAtTime(0.06, t0 + 0.3); e.gain.setValueAtTime(0.06, t0 + secs - 0.5); e.gain.linearRampToValueAtTime(0, t0 + secs);
      src.connect(f); f.connect(e); e.connect(masterGain); src.start(t0);
    }
    function chime() {
      if (!audioCtx || !masterGain) return; const t0 = audioCtx.currentTime;
      [[880, 0], [1320, 0.14]].forEach(([fq, dt]) => { const o = audioCtx.createOscillator(); o.frequency.value = fq;
        const e = audioCtx.createGain(); e.gain.setValueAtTime(0, t0 + dt); e.gain.linearRampToValueAtTime(0.05, t0 + dt + 0.02); e.gain.exponentialRampToValueAtTime(0.0005, t0 + dt + 0.6);
        o.connect(e); e.connect(masterGain); o.start(t0 + dt); o.stop(t0 + dt + 0.65); });
    }
    // ── state ──
    const A = { state: 'idle', t: 0, innerOpen: false, innerT: 0, outerT: 0, doorCol: null, closeAfter: -1, busy: false };
    const RED = 0xd23c28, AMBER = 0xffa020, GREEN = 0x40e070;
    function lamps(c) { lampMats.forEach(m => m.color.setHex(c)); }
    const SPAWN = { x: CX, z: ZO + 1.3, heading: 0 };
    function inChamber(lx, lz) { return lx > X0 && lx < X1 && lz < ZI + 0.05; }
    // Outside: called from the "enter the wreck" prompt.
    function outsideEnter() {
      if (A.busy || level.id !== 'crater') return;
      A.busy = true; A.state = 'outOpen'; A.t = 0;
      const go = () => { HATCH.open = true; sndHatchServo(true); };
      if (!reach.active) reachStart(hatchAssembly.padWorld, { onContact: go }); else go();
    }
    // Inside: called from the "leave the wreck" prompt at the inner hatch.
    function insideLeave() {
      if (A.busy || level.id !== 'wreck') return;
      A.busy = true; A.state = 'exitIn'; A.t = 0; airlockLock = true;
      A.innerOpen = true; thunk(); lamps(AMBER);
      airlockDrive = { x: WL_ORIGIN.x + CX, z: WL_ORIGIN.z + ZO + 1.3 };
    }
    // enterWreckLevel → he arrives in the chamber.
    function arrive() {
      A.state = 'cycleIn'; A.t = 0; A.busy = true; airlockLock = true; airlockDrive = null;
      A.innerOpen = false; A.innerT = 0; A.outerT = 0; lamps(AMBER); drawPanel(0, 'PRESSURISING', '#ffb347');
    }
    // exitWreckLevel has placed him outside: close the outer hatch behind him.
    function departed() { A.state = 'closeOuter'; A.t = 0; HATCH.open = true; HATCH.t = 1; }
    function doorCollider() {
      if (A.doorCol || !boxColliders.some(b => b.tag === 'wreckLevel')) return;
      A.doorCol = addBoxCollider({ x: WL_ORIGIN.x + CX, z: WL_ORIGIN.z + ZI, hx: DW / 2, hz: 0.1, y0: WL_ORIGIN.y, y1: WL_ORIGIN.y + DH, walkable: false, tag: 'wreckLevel' });
      A.doorCol.level = 'wreck';
    }
    function tick(dt) {
      A.t += dt;
      const p = player.pos, lx = p.x - WL_ORIGIN.x, lz = p.z - WL_ORIGIN.z;
      switch (A.state) {
        case 'outOpen':                                         // outside: wait for the hatch, then walk in
          if (HATCH.open && HATCH.t > 0.9 && !airlockDrive) {
            const side = hatchInteract.z >= -2 ? 1 : -1;
            airlockDrive = { x: (HATCH.WX0 + HATCH.WX1) / 2, z: -2 + side * 2.9 }; airlockLock = true; A.t = 0; A.state = 'outWalk';
          } else if (A.t > 4) { A.state = 'idle'; A.busy = false; }
          break;
        case 'outWalk':
          if ((airlockDrive && airlockDrive.arrived) || A.t > 3.5) { airlockDrive = null; HATCH.open = false; sndHatchServo(false); A.state = 'outClose'; A.t = 0; }
          break;
        case 'outClose':
          if (A.t > 0.9) { A.state = 'fadingIn'; enterWreckLevel(); }
          break;
        case 'cycleIn':
          if (A.t > 0.15 && A.t - dt <= 0.15) thunk();
          if (A.t > 0.5 && A.t - dt <= 0.5) { hiss(2.2, true); speak('SUIT', 'airlock — pressurising', 2.2, { kind: 'system' }); }
          drawPanel(Math.max(0, Math.min(101, (A.t - 0.5) / 2.2 * 101)), A.t < 2.8 ? 'PRESSURISING' : 'EQUALISED', A.t < 2.8 ? '#ffb347' : '#4fd27a');
          if (A.t > 2.8 && !A.innerOpen) { A.innerOpen = true; lamps(GREEN); chime(); }
          if (A.t > 3.3) { airlockLock = false; A.state = 'insideOpen'; A.busy = false; }
          break;
        case 'insideOpen':                                      // inner door open until he has stepped through
          if (level.id === 'wreck' && !inChamber(lx, lz) && lz > ZI + 0.9) { A.state = 'closeInner'; A.t = 0; }
          break;
        case 'closeInner':
          if (A.t > 0.5 && A.innerOpen) { A.innerOpen = false; thunk(); lamps(RED); drawPanel(101, 'READY', '#4fd27a'); A.state = 'idle'; }
          break;
        case 'exitIn':                                          // inside: walk into the chamber
          if ((airlockDrive && airlockDrive.arrived) || A.t > 5) {
            airlockDrive = null; player.heading = Math.PI; A.innerOpen = false; thunk(); A.state = 'cycleOut'; A.t = 0;
            drawPanel(101, 'DEPRESSURISING', '#ffb347');
          }
          break;
        case 'cycleOut':
          if (A.t > 0.5 && A.t - dt <= 0.5) { hiss(2.0, false); speak('SUIT', 'airlock — depressurising', 2.0, { kind: 'system' }); }
          drawPanel(Math.max(0, 101 - (A.t - 0.5) / 2.0 * 101), A.t < 2.6 ? 'DEPRESSURISING' : 'VACUUM', '#ffb347');
          if (A.t > 2.6 && A.t - dt <= 2.6) { lamps(GREEN); sndHatchServo(true); }
          if (A.t > 2.6) A.outerT = Math.min(1, A.outerT + dt * 0.8);
          if (A.t > 3.0) { A.state = 'fadingOut'; exitWreckLevel(); }
          break;
        case 'closeOuter':                                      // a few steps out, the hatch shuts behind him
          if (A.t < dt * 1.5) airlockDrive = { x: p.x + Math.sin(player.heading) * 1.6, z: p.z + Math.cos(player.heading) * 1.6 };
          if (A.t > 0.5 && HATCH.open) { HATCH.open = false; sndHatchServo(false); }
          if (A.t > 1.7) { airlockDrive = null; airlockLock = false; A.busy = false; A.state = 'idle'; A.outerT = 0; lamps(RED); drawPanel(101, 'READY', '#4fd27a'); }
          break;
      }
      // outside, while he walks in: hold the camera back from the doorway
      if (level.id === 'crater' && (A.state === 'outWalk' || A.state === 'outClose' || A.state === 'closeOuter')) {
        const side = hatchInteract.z >= -2 ? 1 : -1, dx = (HATCH.WX0 + HATCH.WX1) / 2, dz = -2 + side * 3.2;
        const gy = shackletonScene.getGroundY(dx + 3.0, -2 + side * 9.5);
        camera.position.set(dx + 3.0, gy + 2.6, -2 + side * 9.5);
        camera.lookAt(dx, shackletonScene.getGroundY(dx, dz + side * 1.5) + 1.2, dz);
      }
      // doors and lights
      doorCollider();
      const it = A.innerOpen ? 1 : 0;
      A.innerT += (it - A.innerT) * Math.min(1, dt * 4);
      inner.position.x = CX + (DW + 0.05) * A.innerT * A.innerT * (3 - 2 * A.innerT);
      if (A.doorCol) A.doorCol.enabled = A.innerT < 0.6;
      outer.position.x = CX - (OW + 0.05) * A.outerT;
      const cycling = A.state === 'cycleIn' || A.state === 'cycleOut' || A.state === 'exitIn';
      beacon.intensity = cycling ? 3.0 : 0;
      beaconMesh.material.color.setHex(cycling ? 0xffa020 : 0x5a3a10);
      if (cycling) { const a = performance.now() * 0.006; beacon.target.position.set(CX - 1.1 + Math.cos(a) * 2, 0.5, ZI - 0.35 + Math.sin(a) * 2); }
      cl.color.setHex(cycling ? 0xffc890 : 0xfff1dc); glowMat.color.copy(cl.color);
    }
    // Camera while he is inside the chamber: high in the outer-hatch corner,
    // looking at him and the inner hatch beyond.
    const _cam = new THREE.Vector3();
    function camFor(px, pz) {
      const lx = px - WL_ORIGIN.x, lz = pz - WL_ORIGIN.z;
      if (level.id !== 'wreck' || !inChamber(lx, lz)) return null;
      if (A.state === 'exitIn' || A.state === 'cycleOut' || A.state === 'fadingOut')   // leaving: look at the outer hatch
        return _cam.set(WL_ORIGIN.x + CX + 1.25, WL_ORIGIN.y + H - 0.45, WL_ORIGIN.z + ZI - 0.35);
      return _cam.set(WL_ORIGIN.x + CX - 1.2, WL_ORIGIN.y + H - 0.45, WL_ORIGIN.z + ZO + 0.35);
    }
    return { A, SPAWN, CX, ZI, ZO, outsideEnter, insideLeave, arrive, departed, tick, camFor, inChamber };
  })();

  // ============================================================
  // CONTROL BOARDS (v0.20.1) — lit detail in the red rooms. Each board
  // is a canvas (buttons, small screens, gauges) on a bulkhead. Rooms
  // without power show only scattered fault lights and a dead screen or
  // two; the life-support board comes alive when the stabiliser is fixed,
  // and the room light goes from red to white with a stutter.
  // ============================================================
  const wreckBoards = (function () {   // (room light levels × WL_LIGHT_K)
    const R = wreckLevel.root;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const boards = [];
    // room: 'flight' | 'crew' | 'life' | 'suit' | 'cargo'
    function board(room, x, z, yaw, w, h, y, title, spill) {
      const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw; R.add(g);
      // v0.26.0: bevelled housing, hood, bolts; keys and levers on the desk
      const hb = int_batch(), G = int_G;
      hb.add(G.rb(w + 0.2, h + 0.2, 0.06, 0.02), 0x25272b, 'paint', [0, 0, -0.045]); hb.add(G.rim(w + 0.26, h + 0.26, 0.1, 0.08, 0.125, 2), 0x4b4e53, 'paint', [0, 0, -0.02]);
      hb.add(G.rb(w + 0.3, 0.06, 0.2, 0.02), 0x34373c, 'paint', [0, h / 2 + 0.14, 0.09], [0.2, 0, 0]);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) hb.add(G.cp(0.018, 0.018, 0.015, 6), 0xa9adb4, 'metal', [sx * (w / 2 + 0.065), sy * (h / 2 + 0.065), 0.084], [Math.PI / 2, 0, 0]);
      const proxyMat = new THREE.MeshBasicMaterial();
      const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      face.position.z = 0.015; g.add(face);
      // a sloped desk lip under the big boards, so it reads as a console
      if (h > 1.2) {
        const lip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.08, 0.45), proxyMat); lip.position.set(0, -h / 2 - 0.02, 0.2); lip.rotation.x = 0.25; g.add(lip);
        // v0.23.5: the desk had nothing under it and no collider, so he walked
        // through it (flight deck and life support). A plinth down to the
        // deck, and a box collider round the whole console.
        const ph = y - h / 2 - 0.1;
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, ph, 0.3), proxyMat); plinth.position.set(0, -y + ph / 2, 0.13); g.add(plinth);
        g.updateMatrixWorld(true);
        const bb = new THREE.Box3().setFromObject(plinth).union(new THREE.Box3().setFromObject(lip)), c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
        const col = addBoxCollider({ x: c.x, z: c.z, hx: sz.x / 2, hz: sz.z / 2, y0: bb.min.y, y1: bb.max.y, walkable: false, tag: 'wreckProps' });
        col.level = 'wreck';
        g.remove(lip); g.remove(plinth);                    // plain boxes only sized the collider; the desk you see:
        const n = Math.round(w / 1.1), pw = (w - 0.1) / n;
        hb.cast.add(G.rb(w - 0.1, ph, 0.27, 0.02), 0x34373c, 'paint', [0, -y + ph / 2, 0.115]); for (let i = 0; i < n; i++) hb.add(G.tub(pw - 0.05, ph - 0.24, 0.04, 0.07, 0.08, 0.025), i % 2 ? 0x5d6168 : 0x6b7077, 'paint', [(i - (n - 1) / 2) * pw, -y + ph / 2 + 0.04, 0.245]);
        hb.frame([0, -h / 2 - 0.02, 0.2], [0.25, 0, 0]); hb.cast.add(G.rb(w + 0.12, 0.09, 0.46, 0.025), 0x4b4e53, 'paint'); hb.add(G.plate(w - 0.1, 0.34, 0.012, 0.04), 0x24262a, 'paint', [0, 0.042, 0.01], [-Math.PI / 2, 0, 0]);
        const kc = [0x8d8a80, 0x8d8a80, 0x5d6067, 0xb5301f, 0x8d8a80, 0xc89a3a, 0x5d6067], kn = Math.floor((w - 0.9) / 0.12);
        for (let q = 0; q < 2; q++) for (let i = 0; i < kn; i++) if ((i + q * 3) % 6 !== 5) hb.add(G.rb(0.088, 0.035, 0.085, 0.012), kc[(i * 5 + q * 3) % 7], 'paint', [(i - (kn - 1) / 2) * 0.12, 0.066, -0.05 + q * 0.115]);
        for (const s of [-1, 1]) { hb.add(G.rb(0.05, 0.02, 0.24, 0.006), 0x0f1012, 'paint', [s * (w / 2 - 0.2), 0.058, 0]); hb.add(G.rb(0.03, 0.15, 0.03, 0.008), 0xa9adb4, 'metal', [s * (w / 2 - 0.2), 0.12, 0.03], [0.4 * s, 0, 0]); hb.add(G.rb(0.12, 0.05, 0.06, 0.015), s > 0 ? 0xb5301f : 0xf0b04a, 'paint', [s * (w / 2 - 0.2), 0.19, 0.03 + 0.03 * s], [0.4 * s, 0, 0]); }
        hb.frame(null);
      }
      g.updateMatrix(); hb.build(g, { cams: int_CAM[room === 'suit' ? 'air' : room], m: g.matrix });
      // layout, generated once
      const L = [], W = c.width, H = c.height;
      L.push({ k: 'title', t: title });
      const cols = Math.max(2, Math.round(w / 0.9));
      for (let i = 0; i < cols; i++) {
        const cx = 14 + i * (W - 28) / cols, cw = (W - 28) / cols - 12;
        if (rnd() < 0.55) L.push({ k: 'screen', x: cx, y: 40, w: cw, h: H * 0.38, seed: rnd(), dead: rnd() < 0.5 });
        else L.push({ k: 'gauge', x: cx + cw / 2, y: 40 + H * 0.19, r: Math.min(cw, H * 0.38) * 0.42, v: rnd() });
        const rows = 2 + Math.floor(rnd() * 3), bc = 4 + Math.floor(rnd() * 3);
        for (let r = 0; r < rows; r++) for (let b = 0; b < bc; b++)
          L.push({ k: 'btn', x: cx + b * cw / bc + 3, y: 52 + H * 0.38 + r * 26, w: cw / bc - 6, h: 16, col: ['#4fd27a', '#ffb347', '#5ab8ff', '#e8e8e0', '#ff5a4a'][Math.floor(rnd() * 5)], ph: rnd() * 6.28, fault: rnd() < 0.12 });
      }
      let light = null;
      if (spill) { light = new THREE.PointLight(0xff5040, 0.4, 3.2, 2); light.position.set(0, 0, 0.6); g.add(light); }
      const b = { room, c, tex, L, light, last: -1 };
      boards.push(b); return b;
    }
    function draw(b, t, on, boot) {
      const g = b.c.getContext('2d'), W = b.c.width, H = b.c.height;
      g.fillStyle = '#16181b'; g.fillRect(0, 0, W, H);
      for (const e of b.L) {
        if (e.k === 'title') { g.fillStyle = on ? '#9aa4ad' : '#5a4a48'; g.font = '700 18px monospace'; g.fillText(e.t, 14, 26); continue; }
        if (e.k === 'btn') {
          const lit = on ? (rnd2(e.ph + Math.floor(t * 0.7)) > 0.25 && e.ph / 6.28 < boot) : (e.fault && Math.sin(t * 5 + e.ph * 3) > 0);
          g.fillStyle = lit ? (on ? e.col : '#ff3b2f') : '#2a2c30'; g.fillRect(e.x, e.y, e.w, e.h);
          if (lit) { g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(e.x, e.y, e.w, 3); }
          continue;
        }
        if (e.k === 'screen') {
          g.fillStyle = '#05080a'; g.fillRect(e.x, e.y, e.w, e.h);
          if (on && e.seed < boot) {
            g.strokeStyle = '#4fd27a'; g.lineWidth = 2; g.beginPath();
            for (let i = 0; i <= 24; i++) { const xx = e.x + 6 + i * (e.w - 12) / 24, yy = e.y + e.h * 0.6 - Math.sin(i * 0.7 + t * 2 + e.seed * 9) * e.h * 0.18 * (0.6 + 0.4 * Math.sin(i * 1.7 + e.seed));
              if (i) g.lineTo(xx, yy); else g.moveTo(xx, yy); } g.stroke();
            g.fillStyle = '#4fd27a'; g.font = '13px monospace'; g.fillText('O2 ' + (98 + Math.sin(t + e.seed) * 1.2).toFixed(1) + '%', e.x + 6, e.y + 16);
          } else if (!on && !e.dead) {
            // dead screen with a weak flicker of a fault line
            if (Math.sin(t * 13 + e.seed * 40) > -0.3) { g.fillStyle = '#ff3b2f'; g.font = '13px monospace'; g.fillText('NO POWER', e.x + 6, e.y + 18); }
          }
          continue;
        }
        if (e.k === 'gauge') {
          g.strokeStyle = on ? '#5a6068' : '#3a3434'; g.lineWidth = 3; g.beginPath(); g.arc(e.x, e.y, e.r, Math.PI * 0.8, Math.PI * 2.2); g.stroke();
          const v = on ? 0.55 + 0.1 * Math.sin(t * 0.8 + e.v * 6) : 0.02;
          const a = Math.PI * 0.8 + v * Math.PI * 1.4;
          g.strokeStyle = on ? '#ffb347' : '#6a3a34'; g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(e.x + Math.cos(a) * e.r * 0.85, e.y + Math.sin(a) * e.r * 0.85); g.stroke();
        }
      }
      b.tex.needsUpdate = true;
    }
    function rnd2(x) { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); }
    const X = (d) => d * WL_K, HW = WL_HALF_W * WL_K, PI = Math.PI;
    // flight deck: the main console across the nose
    board('flight', 6.4, HW - 0.2, PI, 3.6, 1.5, 1.85, 'FLIGHT  —  MAIN BUS OFFLINE', true);   // +z wall (the nose is crushed)
    // crew quarters: environment panel by the forward door
    board('crew', X(7) + 0.22, -2.7, PI / 2, 2.0, 0.9, 1.6, 'CREW DECK  ENV', false);
    // life support: the big board beside the door — wakes with the stabiliser
    const life = board('life', X(19.5), HW - 0.2, PI, 3.0, 1.45, 1.8, 'LIFE SUPPORT', true);   // +z wall, clear of the stabiliser
    // suit bay: suit status, powered
    board('suit', X(23) + 0.22, -2.6, PI / 2, 2.4, 1.0, 1.7, 'SUIT BAY  STATUS', false);
    // cargo bay: manifest terminal
    board('cargo', X(30) + 0.22, 2.6, PI / 2, 2.4, 1.0, 1.7, 'CARGO  MANIFEST', false);
    let lsOn = 0, lsT = -1, acc = 0, time = 0;
    function powered(room) { return room === 'suit' || (room === 'life' && wreckInterior.solved); }
    function tick(dt) {
      time += dt; acc += dt;
      const solved = !!wreckInterior.solved;
      if (solved && lsT < 0) lsT = 0;
      if (lsT >= 0) lsT += dt;
      // the stutter: three blinks, then on
      const stut = lsT < 0 ? 0 : lsT < 0.15 ? 1 : lsT < 0.3 ? 0 : lsT < 0.4 ? 1 : lsT < 0.7 ? 0 : lsT < 0.8 ? 1 : lsT < 0.95 ? 0.3 : 1;
      lsOn = stut;
      const L = wreckLevel.lsLight;
      if (L) { L.color.setHex(lsOn > 0.5 ? 0xdfe8ff : 0xff2a1e); L.intensity = WL_LIGHT_K * (lsOn > 0.5 ? 2.2 : (lsT >= 0 && lsT < 1 ? 0.4 : 2.0)); }
      if (life.light) { life.light.color.setHex(lsOn > 0.5 ? 0x60d0ff : 0xff5040); life.light.intensity = lsOn > 0.5 ? 0.7 : 0.4; }
      if (lsT > 1.6 && !life.told) { life.told = true; wreckDress.lifeScreen.userData.say(['LIFE SUPPORT', 'O2 STABLE', 'SCRUB   OK', 'STAB    OK'], '#7fe8b0'); }   // the wall screen agrees with the machine
      if (acc < 0.2) return; acc = 0;                      // boards redraw at 5 Hz
      for (const b of boards) {
        const on = powered(b.room) && !(b.room === 'life' && lsOn < 0.5);
        const boot = b.room === 'life' ? Math.min(1, Math.max(0, (lsT - 0.9) / 1.5)) : 1;
        draw(b, time, on, boot);
      }
    }
    for (const b of boards) draw(b, 0, powered(b.room), 1);
    for (const o of R.children) int_see.auto(o);                 // every mesh in the level now belongs to the room or rooms it stands in
    return { tick, boards };
  })();

