// ---------- catapult: a drop-weight rail launcher ----------
// A lattice track on concrete footings, parallel to the runway on the pilot's right, its muzzle level
// with the far end. Twenty tonnes of iron-bound concrete fall down a tower beside the track; the rope is
// reeved five to one, so the trolley covers 38 m while the block drops 7. Track axis: s = metres from the
// back of the track, +Z of the rig group. One mesh per site: every moving part is a bone of it, so the
// catapult you fly past and the one that throws you are the same object.
LAUNCHERS.catapult = (() => {
  const G9 = 9.8, HI = ATMO.high, sst = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
  const LEN = 64, RAIL = 0.72, SEAT = 0.62;                 // track length, rail height, glider datum above the rail
  const A0 = 39.5, A1 = 53.5, RAMP = 7 * Math.PI / 180, RAD = (A1 - A0) / RAMP;
  const S1 = 55.5, V = 36, PEAK = 2.5 * G9;                  // let go here, at this speed
  const NOSE = 1.75, HIT = 56.5, STOP = 62.2, ARM = 1.5;     // trolley nose, centre at first buffer contact, sheave, countdown seconds
  const RATIO = 5.2, TX = -12.2, TS = 34, TOP = 8.2;         // reeving, tower position, height of the block's foot when cocked
  // rail centre to runway edge: 8 m, or less where the levelled ground is narrow (the rig reaches 14.4 m right of the rail)
  const offOf = site => Math.max(3.4, Math.min(8, (site.apron || (placeByK(site.k) || {}).apron || 34) - 14.5));
  // height and slope of the rail
  const railY = s => RAIL + (s <= A0 ? 0 : s <= A1 ? RAD * (1 - Math.cos((s - A0) / RAD)) : RAD * (1 - Math.cos(RAMP)) + (s - A1) * Math.tan(RAMP));
  const chord = s => Math.atan2(railY(s + 1.3) - railY(s - 1.3), 2.6);   // the trolley sits on two axles

  // ---- the stroke: acceleration comes on in a fifth of a second, sags as the block picks up speed, and is
  // spent exactly at S1, so nothing jumps when the flight model takes over. Tabulated per physics step.
  const STROKE = (() => {
    const f = u => sst(0, 0.11, u) * (1 - 0.20 * u) * (1 - sst(0.76, 1, u)), M = 2000;
    let i1 = 0, i2 = 0, pk = 0;
    for (let i = 0; i < M; i++) { const a = f((i + 0.5) / M); pk = Math.max(pk, a); i1 += a / M; }
    const T = Math.round(V / (PEAK / pk * i1) * 60) / 60, P = V / (T * i1), n = Math.round(T * 60), d = new Float64Array(n + 1), v = new Float64Array(n + 1), a = new Float64Array(n + 1);
    let x = 0, w = 0; const h = T / n / 50;
    for (let k = 1; k <= n; k++) { for (let q = 0; q < 50; q++) { const c = P * f(((k - 1) * 50 + q + 0.5) / (n * 50)); x += w * h + c * h * h / 2; w += c * h; } d[k] = x; v[k] = w; a[k] = P * f(k / n); }
    v[n] = V;
    return { n, d, v, a, T, run: x };
  })();
  const S0 = S1 - STROKE.run;

  // ======================================================================= geometry
  // aE = position on the face and the face's size, metres (edges wear first); aK = surface kind, seed
  const K = { paint: 0, zinc: 1, conc: 2, haz: 3, grease: 4, rust: 5, bright: 6, wood: 7, glass: 8, corr: 9, bed: 10 };
  const BONE = { fix: 0, trolley: 1, weight: 2, ram: 3, front: 4, foot: 5, crown: 6, drum: 7, lever: 8 }, NB = 9;
  let shared = null;
  function buildGeo() {
    const P = [], N = [], C = [], E4 = [], K2 = [], SI = [], I = [];
    const col = new THREE.Color(), M = new THREE.Matrix4(), va = new THREE.Vector3(), rnd = AIRFRAME.rng(1938);
    let kind = 0, bone = 0;
    const use = (k, hex, b = bone) => { kind = k; bone = b; col.setHex(hex); };
    const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => M.makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);
    function vert(p, n, u, v, w, h, sd) {
      va.set(p[0], p[1], p[2]).applyMatrix4(M); P.push(va.x, va.y, va.z);
      va.set(n[0], n[1], n[2]).transformDirection(M); N.push(va.x, va.y, va.z);
      C.push(col.r, col.g, col.b); E4.push(u, v, w, h); K2.push(kind, sd); SI.push(bone, 0, 0, 0); return P.length / 3 - 1;
    }
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(a[0], a[1], a[2]) || 1;
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = len(a); return [a[0] / l, a[1] / l, a[2] / l]; };
    // a→b is the u edge, b→c the v edge; counter-clockwise from outside
    function quad(a, b, c, d, ns) {
      const w = len(sub(b, a)), h = len(sub(d, a)), n = unit(cross(sub(b, a), sub(d, a))), sd = rnd();
      const i = vert(a, ns ? ns[0] : n, 0, 0, w, h, sd); vert(b, ns ? ns[1] : n, w, 0, w, h, sd); vert(c, ns ? ns[2] : n, w, h, w, h, sd); vert(d, ns ? ns[3] : n, 0, h, w, h, sd);
      I.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
    function box(x, y, z, sx, sy, sz, skip = '') {
      const a = x - sx / 2, b = x + sx / 2, c = y - sy / 2, d = y + sy / 2, e = z - sz / 2, f = z + sz / 2;
      if (!skip.includes('f')) quad([a, c, f], [b, c, f], [b, d, f], [a, d, f]);
      if (!skip.includes('k')) quad([b, c, e], [a, c, e], [a, d, e], [b, d, e]);
      if (!skip.includes('l')) quad([b, c, f], [b, c, e], [b, d, e], [b, d, f]);
      if (!skip.includes('r')) quad([a, c, e], [a, c, f], [a, d, f], [a, d, e]);
      if (!skip.includes('t')) quad([a, d, f], [b, d, f], [b, d, e], [a, d, e]);
      if (!skip.includes('b')) quad([a, c, e], [b, c, e], [b, c, f], [a, c, f]);
    }
    // a straight member p→q, w across, h deep
    function beam(p, q, w, h, caps) {
      const d = unit(sub(q, p)), s = unit(cross(Math.abs(d[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], d)), t = cross(d, s);
      const o = (b, i, j) => [b[0] + s[0] * w / 2 * i + t[0] * h / 2 * j, b[1] + s[1] * w / 2 * i + t[1] * h / 2 * j, b[2] + s[2] * w / 2 * i + t[2] * h / 2 * j];
      const R = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (let i = 0; i < 4; i++) { const a = R[i], b = R[(i + 1) % 4]; quad(o(p, ...b), o(p, ...a), o(q, ...a), o(q, ...b)); }
      if (caps) { quad(o(p, -1, -1), o(p, -1, 1), o(p, 1, 1), o(p, 1, -1)); quad(o(q, -1, -1), o(q, 1, -1), o(q, 1, 1), o(q, -1, 1)); }
    }
    function cyl(p, q, r, n, caps = true, r1 = r) {
      const d = unit(sub(q, p)), s = unit(cross(Math.abs(d[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], d)), t = cross(d, s), L = len(sub(q, p));
      const dir = i => { const a = i / n * 2 * Math.PI; return [0, 1, 2].map(k => s[k] * Math.cos(a) + t[k] * Math.sin(a)); }, add = (b, v, k) => [b[0] + v[0] * k, b[1] + v[1] * k, b[2] + v[2] * k];
      for (let i = 0; i < n; i++) { const a = dir(i), b = dir(i + 1); quad(add(p, a, r), add(p, b, r), add(q, b, r1), add(q, a, r1), [a, b, b, a]); }
      if (caps) for (const [c, e, k] of [[p, -1, r], [q, 1, r1]]) {
        const nn = d.map(v => v * e), sd = rnd(), m = vert(c, nn, k, k, 2 * k, 2 * k, sd), ring = [];
        for (let i = 0; i < n; i++) { const a = dir(i); ring.push(vert(add(c, a, k), nn, k, 0.004, 2 * k, 2 * k, sd)); }
        for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n]; e > 0 ? I.push(m, a, b) : I.push(m, b, a); }
      }
      return L;
    }
    // a grooved rope wheel on an x axis, five spokes so you can see it turn
    function sheave(r, w, hex) {
      const n = HI ? 16 : 12;
      use(K.grease, 0x24231f); cyl([-w / 2, 0, 0], [w / 2, 0, 0], r * 0.93, n, false);
      use(K.paint, hex);
      for (const x of [-w / 2, w / 2]) cyl([x - 0.018, 0, 0], [x + 0.018, 0, 0], r, n, true);
      use(K.bright, 0x9a9a94); cyl([-w / 2 - 0.05, 0, 0], [w / 2 + 0.05, 0, 0], r * 0.2, 8);
      use(K.paint, 0x1d1f1e); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832; for (const e of [-1, 1]) { const x = e * (w / 2 + 0.021), k = r * 0.17, c = Math.cos(a), t = Math.sin(a), o = (i, j) => [x, c * r * 0.56 + (c * i - t * j) * k, t * r * 0.56 + (t * i + c * j) * k]; e > 0 ? quad(o(-1, -1), o(1, -1), o(1, 1), o(-1, 1)) : quad(o(-1, 1), o(1, 1), o(1, -1), o(-1, -1)); } }
    }
    const ZN = 0xa2a9aa, GR = 0x788880, YL = 0xb98a1f, RED = 0x8f2f20, CO = 0x99958a, DK = 0x2b2d2c;

    // ---- foundations
    use(K.bed, 0x6d675c, 0); at();
    quad([-1.9, 0.09, LEN + 1.6], [1.9, 0.09, LEN + 1.6], [1.9, 0.09, -2.4], [-1.9, 0.09, -2.4]);                               // oily ballast between the footings
    use(K.conc, CO); box(0, -0.42, S0, 7.4, 1.12, 7.6, 'b');                         // the hard standing where the glider is rigged on
    for (let s = 1.6; s < LEN; s += 3.2) if (Math.abs(s - S0) > 4.2) box(0, -0.4, s, 2.0, 1.32, 0.62, 'b');
    box(0, -0.2, LEN - 1.1, 2.6, 1.9, 2.4, 'b');                                       // the anchor block under the buffers

    // ---- the track: two lattice girders under machined rail heads
    const X = 0.62, bays = 40, dz = LEN / bays;
    for (const sd of [-1, 1]) {
      const x = sd * X;
      const seg = [0, 8, 16, 24, 32, A0]; for (let i = 1; i <= 7; i++) seg.push(A0 + (A1 - A0) * i / 7); seg.push(58.5, LEN);
      for (let i = 0; i < seg.length - 1; i++) {
        const a = seg[i], b = seg[i + 1];
        use(K.paint, GR); beam([x, railY(a) - 0.12, a], [x, railY(b) - 0.12, b], 0.12, 0.17, i === 0 || b === LEN);
        use(K.bright, 0xa9a9a4); beam([x, railY(a) - 0.017, a], [x, railY(b) - 0.017, b], 0.055, 0.034);
        use(K.paint, GR); for (const g of [-0.055]) beam([x, railY(b) - 0.12, b - 0.28], [x, railY(b) - 0.12, b + (b === LEN ? 0 : 0.28)], 0.15, 0.10, true);   // fishplates
      }
      use(K.paint, GR); beam([x, 0.27, 0], [x, 0.27, LEN], 0.09, 0.08, true);
      use(K.zinc, ZN);
      for (let i = 0; i <= bays; i++) {
        const s = i * dz, y = railY(s) - 0.2;
        beam([x, 0.29, s], [x, y, s], 0.055, 0.055);
        if (i < bays) { const u = i % 2, y1 = railY(s + dz) - 0.2; beam([x + sd * 0.03, u ? y : 0.30, s], [x + sd * 0.03, u ? 0.30 : y1, s + dz], 0.022, 0.06); }
      }
    }
    use(K.zinc, ZN);
    for (let i = 0; i <= bays; i++) { const s = i * dz; beam([-X, railY(s) - 0.23, s], [X, railY(s) - 0.23, s], 0.07, 0.05); if (s > A0 && i < bays && HI) beam([i % 2 ? -X : X, 0.3, s], [i % 2 ? X : -X, 0.3, s + dz], 0.05, 0.02); }
    use(K.grease, 0x35322c); for (let s = 24; s < 61; s += s < A0 ? 5 : 2.4) { const y = railY(s) - 0.13; cyl([-0.09, y, s], [0.09, y, s], 0.055, 6); beam([-X, y, s], [X, y, s], 0.03, 0.03); }   // rope rollers
    // striped edge boards: at the back, and all along the muzzle where people might walk into it
    use(K.haz, 0xc79a1c);
    for (const sd of [-1, 1]) for (let s = 48; s < LEN - 0.1; s += 4) beam([sd * (X + 0.085), railY(s) - 0.12, s], [sd * (X + 0.085), railY(s + 4) - 0.12, s + 4], 0.02, 0.24, true);
    box(0, railY(LEN) - 0.14, LEN + 0.02, 1.5, 0.30, 0.10); box(0, RAIL - 0.12, -0.03, 1.5, 0.28, 0.08);
    for (const sd of [-1, 1]) beam([sd * (X + 0.085), RAIL - 0.12, 0], [sd * (X + 0.085), RAIL - 0.12, 3.2], 0.02, 0.24, true);
    // muzzle bents: raked legs carry the ramp end
    use(K.paint, GR); for (const s of [57.6, 63.4]) for (const sd of [-1, 1]) { beam([sd * 1.05, 0.2, s], [sd * X, railY(s) - 0.2, s], 0.11, 0.11); beam([sd * 1.05, 0.5, s], [-sd * X, railY(s) - 0.3, s], 0.05, 0.05); }

    // ---- hydraulic buffers: red cylinders between the rails, rams reaching back for the trolley
    const bz = 61.3, by = railY(bz) + 0.12;
    at(0, by, bz, -RAMP); use(K.paint, RED, 0);
    for (const x of [-0.27, 0.27]) { cyl([x, 0, 0], [x, 0, 2.3], 0.115, HI ? 12 : 8); cyl([x, 0, -0.03], [x, 0, 0.1], 0.145, HI ? 12 : 8); }
    use(K.zinc, ZN); box(0, 0, 2.36, 1.3, 0.36, 0.10); box(0, -0.16, 0.5, 1.3, 0.09, 0.18); box(0, -0.16, 1.7, 1.3, 0.09, 0.18);
    at(); use(K.bright, 0xc9ccca, BONE.ram);
    for (const x of [-0.27, 0.27]) cyl([x, 0, 0], [x, 0, bz - HIT - NOSE + 0.3], 0.052, 8, false);
    use(K.haz, 0xc79a1c); box(0, 0, -0.05, 0.86, 0.24, 0.10); use(K.grease, 0x1b1b1a); for (const x of [-0.27, 0.27]) cyl([x, 0, -0.18], [x, 0, -0.10], 0.10, 8);

    // ---- sheaves and the retrieving winch
    at(); use(K.paint, GR, 0); box(0, 0.33, STOP - 0.05, 0.30, 0.10, 0.9); box(-0.02, 0.33, TS, 0.6, 0.10, 0.7);
    at(); bone = BONE.front; sheave(0.34, 0.09, YL);
    at(); bone = BONE.foot; sheave(0.38, 0.10, YL);
    at(); bone = BONE.crown; for (const x of [-0.42, 0.42]) { at(x, 0, 0); sheave(0.42, 0.12, YL); }
    at(0, 0, 0); use(K.grease, 0x3a352c, BONE.drum); cyl([-0.42, 0, 0], [0.42, 0, 0], 0.15, 10); use(K.paint, YL); for (const x of [-0.44, 0.44]) cyl([x - 0.02, 0, 0], [x + 0.02, 0, 0], 0.27, 12);
    use(K.zinc, ZN); beam([0.5, 0, 0], [0.5, 0.34, 0], 0.03, 0.03); cyl([0.5, 0.34, 0], [0.72, 0.34, 0], 0.02, 6);
    use(K.paint, GR, 0); at(); for (const x of [-0.56, 0.56]) { beam([x, 0.2, 0.9], [x, 1.12, 1.3], 0.06, 0.08); beam([x, 0.2, 1.7], [x, 1.12, 1.3], 0.06, 0.08); }

    // ---- drop-weight tower
    const H = 11.9, w = 1.42, tw = y => w - 0.42 * y / H;
    at(TX, 0, TS); use(K.conc, CO, 0); box(0, -0.35, 0, 4.0, 1.3, 4.0, 'b');
    use(K.grease, 0x26241f); box(0, 0.42, 0, 1.7, 0.26, 1.7, 'b');                    // timber and grease dashpot the block lands on
    const lift = 1.7, nb = 7; use(K.paint, GR);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { beam([a * w, 0.25, b * w], [a * tw(H), H, b * tw(H)], 0.13, 0.13, true); use(K.zinc, ZN); box(a * w, 0.33, b * w, 0.42, 0.08, 0.42, 'b'); use(K.paint, GR); }
    for (let i = 0; i < nb; i++) {
      const y = 0.4 + i * (H - 0.4) / nb, y1 = 0.4 + (i + 1) * (H - 0.4) / nb, a = tw(y), b = tw(y1);
      for (let q = 0; q < 4; q++) {
        const c = q % 2 ? (u, v, r) => [r * (q === 1 ? 1 : -1), v, u] : (u, v, r) => [u, v, r * (q === 0 ? 1 : -1)];
        use(K.paint, GR); beam(c(-b, y1, b), c(b, y1, b), 0.07, 0.07);
        if (q === 3 && i === 0) continue;                                              // the side toward the track is open at the foot for the rope
        use(K.zinc, ZN); beam(c(-a, y, a), c(b, y1, b), 0.02, 0.055); beam(c(a, y, a), c(-b, y1, b), 0.02, 0.055);
      }
    }
    use(K.bright, 0x8f908c); for (const x of [-0.93, 0.93]) beam([x, 0.3, 0], [x, H - 0.1, 0], 0.07, 0.07);          // the block's guide rails
    use(K.paint, GR); for (const z of [-0.5, 0.5]) beam([-1.15, H + 0.08, z], [1.15, H + 0.08, z], 0.14, 0.22, true);       // crown beams
    use(K.wood, 0x8b7a60); box(0, H + 0.02, 0.98, 2.5, 0.05, 0.62); box(0, H + 0.02, -0.98, 2.5, 0.05, 0.62);
    use(K.zinc, ZN); for (const z of [-1.27, 1.27]) { beam([-1.25, H + 1.0, z], [1.25, H + 1.0, z], 0.04, 0.04); beam([-1.25, H + 0.52, z], [1.25, H + 0.52, z], 0.03, 0.03); for (const x of [-1.25, 0, 1.25]) beam([x, H, z], [x, H + 1.0, z], 0.04, 0.04); }
    for (const x of [-0.22, 0.22]) beam([x, 0.3, -w - 0.14], [x, H + 1.0, -tw(H) - 0.1], 0.04, 0.04); if (HI) for (let i = 1; i < 30; i++) { const y = 0.3 + i * 0.4; beam([-0.22, y, -tw(y) - 0.14], [0.22, y, -tw(y) - 0.14], 0.022, 0.022); }
    // the block: concrete cast in an iron cage, a striped band so you can see it move
    at(); use(K.conc, 0xaaa598, BONE.weight); box(0, 1.0, 0, 1.62, 1.9, 1.62);
    use(K.rust, 0x5a3d2b); for (const y of [0.09, 1.91]) box(0, y, 0, 1.72, 0.18, 1.72); for (const a of [-1, 1]) for (const b of [-1, 1]) box(a * 0.8, 1, b * 0.8, 0.13, 1.7, 0.13, 'tb');
    use(K.haz, 0xc79a1c); box(0, 1.0, 0, 1.655, 0.42, 1.655, 'tb');
    use(K.zinc, ZN); box(0, 2.12, 0, 1.2, 0.24, 0.24); for (const x of [-0.93, 0.93]) for (const y of [0.35, 1.65]) box(x * 0.96, y, 0, 0.16, 0.30, 0.24);

    // ---- control: lever stand, signal mast, hut
    at(-9.4, 0, 27.5); use(K.conc, CO, 0); box(0, -0.35, 0, 1.8, 0.96, 1.6, 'b');
    use(K.paint, GR); box(0, 0.62, 0, 0.62, 1.0, 0.42); use(K.zinc, ZN); box(0, 1.14, 0, 0.7, 0.05, 0.5); use(K.paint, 0x23282a); box(0.0, 1.35, -0.12, 0.44, 0.34, 0.06);
    use(K.bright, 0xd8d6cb); for (const x of [-0.11, 0.11]) cyl([x, 1.36, -0.155], [x, 1.36, -0.15], 0.085, 10);          // gauges
    at(); use(K.bright, 0xb7b9b6, BONE.lever); beam([0, 0, 0], [0, 1.0, 0], 0.035, 0.05, true); use(K.paint, RED); cyl([0, 0.98, 0], [0, 1.22, 0], 0.035, 8);
    at(-9.4, 0, 27.5); use(K.bright, 0xb7b9b6, 0); beam([-0.24, 1.1, 0.05], [-0.24, 1.95, -0.32], 0.035, 0.05, true); use(K.paint, 0x2b4a6b); cyl([-0.24, 1.93, -0.31], [-0.24, 2.12, -0.39], 0.035, 8);
    at(-9.0, 0, 38); use(K.conc, CO, 0); box(0, -0.4, 0, 0.8, 1.1, 0.8, 'b'); use(K.zinc, ZN); cyl([0, 0.1, 0.1], [0, 3.9, 0.1], 0.06, 8);
    use(K.paint, 0x161817); box(0, 3.15, 0, 0.62, 1.72, 0.10);                       // backing board and hoods
    use(K.paint, 0xd8d6cb); for (const x of [-0.325, 0.325]) box(x, 3.15, -0.01, 0.035, 1.76, 0.10); for (const y of [2.275, 4.025]) box(0, y, -0.01, 0.685, 0.035, 0.10);
    for (let i = 0; i < 3; i++) { const y = 3.67 - i * 0.52; use(K.paint, 0x161817); beam([0, y + 0.20, -0.02], [0, y + 0.17, -0.34], 0.40, 0.02, true); for (const x of [-0.2, 0.2]) beam([x, y + 0.08, -0.02], [x * 0.96, y + 0.11, -0.30], 0.02, 0.20, true); use(K.glass, [0x3a0c08, 0x3a2706, 0x08301a][i]); cyl([0, y, -0.05], [0, y, -0.075], 0.155, 12); }
    at(-12.65, 0, 22.5); use(K.conc, CO, 0); box(0, -0.4, 0, 3.5, 1.16, 3.1, 'b');
    use(K.corr, 0x76897a); box(0, 1.33, 0, 3.0, 2.3, 2.6, 'tb');                       // corrugated hut
    { const A = [-1.7, 2.45, -1.5], B2 = [-1.7, 2.45, 1.5], Cc = [1.7, 2.45, 1.5], D = [1.7, 2.45, -1.5], r0 = [-1.7, 3.15, 0], r1 = [1.7, 3.15, 0]; use(K.corr, 0x74503c); quad(B2, Cc, r1, r0); quad(D, A, r0, r1); quad(A, D, r1, r0); quad(Cc, B2, r0, r1);
      use(K.corr, 0x76897a); quad([1.5, 2.46, 1.3], [1.5, 2.46, -1.3], [1.5, 3.05, 0.02], [1.5, 3.05, 0.0]); quad([-1.5, 2.46, -1.3], [-1.5, 2.46, 1.3], [-1.5, 3.05, 0.02], [-1.5, 3.05, 0.0]); }
    use(K.glass, 0x1a2226); box(1.51, 1.62, 0.35, 0.04, 0.85, 1.3, 'r'); box(0.5, 1.62, -1.31, 1.1, 0.85, 0.04, 'f');
    use(K.paint, 0xd8d3c4); for (const z of [-0.33, 0.35, 1.03]) box(1.53, 1.62, z, 0.05, 0.95, 0.06); for (const y of [1.17, 2.07]) box(1.53, y, 0.35, 0.06, 0.07, 1.42); for (const x of [-0.08, 0.5, 1.08]) box(x, 1.62, -1.33, 0.06, 0.95, 0.05); for (const y of [1.17, 2.07]) box(0.5, y, -1.33, 1.22, 0.07, 0.06);
    use(K.wood, 0x3f5a4b); box(-0.85, 1.18, -1.32, 0.8, 1.98, 0.05); use(K.rust, 0x4b362b); cyl([-0.9, 2.6, 0.6], [-0.9, 3.9, 0.6], 0.07, 8); cyl([-0.9, 3.9, 0.6], [-0.9, 3.98, 0.6], 0.15, 8, true, 0.03);
    use(K.paint, RED); cyl([1.8, 0.18, -1.2], [1.8, 0.78, -1.2], 0.10, 8); use(K.rust, 0x3c4a55); cyl([-1.0, 0.0, 2.15], [-1.0, 0.92, 2.15], 0.29, 12); cyl([-0.3, 0.0, 2.25], [-0.3, 0.92, 2.25], 0.29, 12);   // extinguisher, drums
    // crew platform and loading ramps at the rigging place
    at(); use(K.wood, 0x8b7a60, 0); box(1.45, 0.60, S0 + 0.3, 1.0, 0.06, 5.2); use(K.zinc, ZN); for (const s of [-2, 0.3, 2.6]) for (const x of [1.05, 1.85]) beam([x, 0.14, S0 + s], [x, 0.58, S0 + s], 0.05, 0.05);
    use(K.wood, 0x7d6c54); box(1.45, 0.36, S0 - 2.55, 0.9, 0.05, 0.36); box(1.45, 0.25, S0 - 2.55, 0.8, 0.2, 0.28, 'tb');

    // ---- the trolley, origin on the rail under its middle
    at(); use(K.paint, YL, BONE.trolley);
    for (const x of [-X, X]) beam([x, 0.24, -1.7], [x, 0.24, 1.7], 0.10, 0.15, true);
    for (const z of [-1.62, -0.75, 0.2, 0.9, 1.62]) box(0, 0.24, z, 1.16, 0.12, 0.10);
    for (const [a, b] of [[-1.62, -0.75], [0.9, 1.62]]) for (const e of [-1, 1]) beam([-X * e, 0.24, a], [X * e, 0.24, b], 0.05, 0.05);
    use(K.haz, 0xc79a1c); box(0, 0.24, 1.70, 1.42, 0.20, 0.08); box(0, 0.24, -1.70, 1.42, 0.20, 0.08);
    use(K.grease, 0x1e1e1c); for (const x of [-0.27, 0.27]) box(x, 0.21, 1.745, 0.24, 0.20, 0.04);
    for (const x of [-X, X]) for (const z of [-1.3, 1.3]) {                             // flanged wheels in cast horn blocks
      use(K.bright, 0x8d8e8a); cyl([x - 0.035, 0.15, z], [x + 0.035, 0.15, z], 0.15, HI ? 14 : 10); cyl([x - Math.sign(x) * 0.05, 0.15, z], [x - Math.sign(x) * 0.035, 0.15, z], 0.18, HI ? 14 : 10);
      use(K.grease, 0x33302b); box(x + Math.sign(x) * 0.075, 0.18, z, 0.06, 0.16, 0.24); cyl([x + Math.sign(x) * 0.06, 0.15, z], [x + Math.sign(x) * 0.13, 0.15, z], 0.05, 8);
      use(K.zinc, ZN); beam([x + Math.sign(x) * 0.09, 0.2, z], [x + Math.sign(x) * 0.09, -0.24, z], 0.02, 0.10);   // claws that hold it down on the rail
    }
    // main-wheel trough, belly cradles, wing saddles
    use(K.paint, YL); for (const x of [-0.11, 0.11]) beam([x, 0.33, 0.05], [x, 0.33, 1.05], 0.03, 0.12, true); beam([-0.11, 0.36, 0.86], [0.11, 0.36, 0.86], 0.05, 0.10);
    const cradle = (z, y, hw) => { use(K.paint, YL); for (const sd of [-1, 1]) { beam([sd * 0.42, 0.28, z], [sd * hw, y + 0.17, z], 0.05, 0.07, true); beam([sd * 0.42, 0.28, z - 0.32], [sd * hw, y + 0.1, z], 0.035, 0.035); } box(0, y - 0.075, z, 0.34, 0.06, 0.16);
      use(K.grease, 0x4a3a2c); for (const sd of [-1, 1]) beam([sd * hw * 0.35, y - 0.03, z], [sd * hw, y + 0.17, z], 0.17, 0.05, true); box(0, y - 0.03, z, hw * 0.75, 0.05, 0.17); };
    cradle(1.7, 0.335, 0.29); cradle(-0.72, 0.60, 0.13);
    for (const sd of [-1, 1]) {
      const x = sd * 1.5, y = 0.575; use(K.paint, YL);
      for (const z of [0.3, 0.95]) { beam([sd * X, 0.28, z], [x, y, z], 0.05, 0.05); beam([sd * X, 0.28, z < 0.5 ? -0.45 : 1.45], [x, y, z], 0.035, 0.035); } beam([sd * 0.3, 0.27, 0.62], [x, y - 0.02, 0.62], 0.05, 0.07);
      box(x, y + 0.015, 0.62, 0.20, 0.05, 0.92); use(K.grease, 0x4a3a2c); box(x, y + 0.055, 0.62, 0.24, 0.05, 0.96);
    }
    use(K.zinc, ZN); beam([0, 0.02, 1.55], [0, 0.24, 1.55], 0.05, 0.12, true); box(0, -0.02, 1.66, 0.10, 0.08, 0.28); box(0, 0.10, -1.72, 0.08, 0.12, 0.16);   // tow hook, tail eye

    const g = new THREE.BufferGeometry(), nv = P.length / 3, sw = new Float32Array(nv * 4); for (let i = 0; i < nv; i++) sw[i * 4] = 1;
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('aE', new THREE.Float32BufferAttribute(E4, 4)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K2, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(I);
    return g;
  }

  // weathered steel, zinc, concrete, timber: everything drawn from the face coordinates, no textures
  function buildMat() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0, envMapIntensity: 0.7 });
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aE; attribute vec2 aK; varying vec4 vE; varying vec2 vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vE = aE; vK = aK;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec4 vE; varying vec2 vK; float cRgh, cMet;
        float cH(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float cN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(cH(i), cH(i + vec2(1, 0)), f.x), mix(cH(i + vec2(0, 1)), cH(i + vec2(1, 1)), f.x), f.y); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        {
          float k = floor(vK.x + 0.5), sd = vK.y * 41.0; vec2 q = vE.xy;
          float px = max(max(fwidth(q.x), fwidth(q.y)), 1e-4), nr = 1.0 - smoothstep(0.012, 0.07, px), md = 1.0 - smoothstep(0.08, 0.5, px);
          float ed = min(min(q.x, vE.z - q.x), min(q.y, vE.w - q.y));
          float n = mix(0.5, cN(q * 2.3 + sd), md), f = mix(0.5, cN(q * 17.0 + sd) * 0.6 + cN(q * 47.0 + sd) * 0.4, nr);
          float st = mix(0.5, cN(vec2(q.x * 11.0 + sd, q.y * 0.8 + sd)), nr);
          vec3 c = diffuseColor.rgb, rust = mix(vec3(0.085, 0.036, 0.018), vec3(0.235, 0.105, 0.046), f);
          float wear = f + 0.34 * exp(-ed * 38.0) * md + 0.42 * (n - 0.5);
          cRgh = 0.62; cMet = 0.0;
          if (k == 3.0) {                                             // black and yellow, 0.2 m bands
            float a = (q.x + q.y) * 3.2, w = fwidth(a) + 1e-3, t = abs(fract(a) - 0.5) * 2.0;
            c = mix(vec3(0.018), c, clamp((t - 0.5) / (w * 2.0) + 0.5, 0.0, 1.0));
          }
          if (k == 0.0 || k == 3.0) {
            c *= 0.80 + 0.34 * n + 0.12 * (f - 0.5);
            c = mix(c, c * vec3(0.62, 0.52, 0.42), 0.55 * smoothstep(0.58, 0.9, st));
            float w = smoothstep(0.80, 0.90, wear); c = mix(c, vec3(0.30, 0.31, 0.30), 0.5 * smoothstep(0.74, 0.80, wear)); c = mix(c, rust, w); cRgh = mix(0.55, 0.92, w);
          } else if (k == 1.0) {                                       // zinc: spangle, white bloom, rust creeping in from the ends
            c *= 0.78 + 0.34 * f + 0.2 * (n - 0.5); float w = smoothstep(0.84, 0.98, wear); c = mix(c, rust, 0.8 * w); cMet = 0.45 * (1.0 - w); cRgh = 0.48 + 0.3 * w;
          } else if (k == 2.0) {
            float big = cN(q * 0.7 + sd); c *= 0.50 + 0.42 * n + 0.30 * (f - 0.5) + 0.12 * big; c = mix(c, c * vec3(0.50, 0.46, 0.40), 0.7 * smoothstep(0.55, 0.85, big * 0.6 + n * 0.4)); c = mix(c, c * vec3(0.72, 0.80, 0.62), smoothstep(0.35, 0.0, ed) * smoothstep(0.4, 0.7, n)); c *= mix(1.0, 0.72, smoothstep(0.6, 0.85, st)); c *= 1.0 - 0.35 * exp(-ed * 30.0) * (1.0 - f); cRgh = 0.95;
          } else if (k == 4.0) { c *= 0.7 + 0.6 * f; cRgh = 0.34 + 0.3 * n; cMet = 0.1; }
          else if (k == 5.0) { c = mix(c, rust, 0.35 + 0.65 * smoothstep(0.3, 0.7, n * 0.5 + f * 0.5)); cRgh = 0.9; }
          else if (k == 6.0) { c *= 0.75 + 0.4 * mix(0.5, cN(vec2(q.x * 60.0, q.y * 1.3) + sd), nr); c = mix(c, vec3(0.05, 0.043, 0.035), 0.5 * smoothstep(0.55, 0.8, n)); cMet = 0.75; cRgh = 0.30 + 0.25 * f; }
          else if (k == 7.0) { float a = q.x * 5.0, g = abs(fract(a) - 0.5) * 2.0; c *= 0.7 + 0.5 * cH(vec2(floor(a), floor(sd))) * md + 0.3 * (cN(vec2(q.x * 60.0, q.y * 3.0) + sd) - 0.5) * nr; c *= 1.0 - 0.7 * smoothstep(0.90, 0.97, g) * md; cRgh = 0.9; }
          else if (k == 8.0) { cRgh = 0.07; c *= 0.6 + 0.4 * n; }
          else if (k == 9.0) {
            float a = sin(q.x * 62.0) * (1.0 - smoothstep(0.02, 0.05, px)); c *= 0.80 + 0.26 * a; c *= 0.80 + 0.3 * n;
            float w = smoothstep(0.80, 0.95, wear + 0.25 * smoothstep(0.6, 0.9, st)); c = mix(c, rust, w); cRgh = 0.75;
          } else if (k == 10.0) { if (ed < 0.10 + 0.55 * (cN(q * 1.7) * 0.6 + cN(q * 6.0) * 0.4)) discard; c *= 0.45 + 0.75 * f + 0.35 * (n - 0.5); c *= 1.0 - 0.45 * exp(-pow((q.x - vE.z * 0.5) * 1.6, 2.0)); cRgh = 1.0; }
          diffuseColor.rgb = c;
        }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = cRgh;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = cMet;');
    };
    m.customProgramCacheKey = () => 'catapult';
    return ATMO.patch(m);
  }

  // ---- signal lamps: lens and halo on one quad each, lit by uOn
  function lampMesh() {
    const p = [], q = [], id = [], ix = [];
    for (let i = 0; i < 3; i++) { const y = 3.67 - i * 0.52, b = i * 4, r = 0.75; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(-9.0 - u * r, y + v * r, 38 - 0.36); q.push(u, v); id.push(i); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q, 2)); g.setAttribute('aI', new THREE.Float32BufferAttribute(id, 1)); g.setIndex(ix);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { uOn: { value: new THREE.Vector3(0.6, 0, 0) } },
      vertexShader: 'attribute float aI; uniform vec3 uOn; varying vec2 q; varying vec3 c; varying float d; void main(){ q = uv; c = aI < 0.5 ? vec3(1.0, 0.10, 0.045) * uOn.x : aI < 1.5 ? vec3(1.0, 0.50, 0.05) * uOn.y : vec3(0.12, 1.0, 0.42) * uOn.z; vec4 v = modelViewMatrix * vec4(position, 1.0); d = exp(v.z / 700.0); gl_Position = projectionMatrix * v; }',
      fragmentShader: 'varying vec2 q; varying vec3 c; varying float d; void main(){ float r = length(q), lens = smoothstep(0.215, 0.185, r), halo = pow(max(0.0, 1.0 - r), 3.2); gl_FragColor = vec4((c * (lens * 1.5 + halo * 0.38) + lens * dot(c, vec3(0.30)) * smoothstep(0.2, 0.0, r)) * d, 1.0); }' });
    const o = new THREE.Mesh(g, m); o.renderOrder = 4; return o;
  }

  // ---- ropes: three-sided tubes rewritten while they move
  // drive (trolley to muzzle sheave), return (back under the track), cross (to the tower), up, four falls, tail (trolley to the hand winch)
  const LINES = [[20, 'z'], [12, 'z'], [6, 'x'], [2, 'y'], [2, 'y'], [2, 'y'], [2, 'y'], [2, 'y'], [28, 'z']], NP = LINES.reduce((a, l) => a + l[0], 0);
  function ropeMesh(mat) {
    const g = new THREE.BufferGeometry(), nrm = new Float32Array(NP * 9), ix = []; let v = 0;
    for (const [n, ax] of LINES) { for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const a = k * 2.0944 + 0.5236, c = Math.cos(a), s = Math.sin(a), o = (v + i * 3 + k) * 3; nrm[o] = ax === 'x' ? 0 : c; nrm[o + 1] = ax === 'y' ? 0 : s; nrm[o + 2] = ax === 'z' ? 0 : ax === 'x' ? c : s; }
      for (let i = 0; i < n - 1; i++) for (let k = 0; k < 3; k++) { const a = v + i * 3 + k, b = v + i * 3 + (k + 1) % 3; ix.push(a, b, b + 3, a, b + 3, a + 3); } v += n * 3; }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 9), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setIndex(ix);
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m;
  }

  // ======================================================================= instances
  const rigs = new Map(), bases = new Map(), keyOf = s => (s.map || mapId) + s.k;
  // height of the rig's datum over site.h: the highest ground under the track, for a field that is not dead flat
  function baseOf(site) {
    const k = keyOf(site); let b = bases.get(k); if (b !== undefined) return b;
    const dx = Math.sin(site.heading), dz = Math.cos(site.heading), a = site.wid / 2 + offOf(site); b = 0;
    for (let i = 0; i <= 8; i++) { const u = site.len / 2 - LEN * i / 8; b = Math.max(b, world.height(site.x + dx * u - dz * a, site.z + dz * u + dx * a) - site.h); }
    b = Math.min(b, 1.0); bases.set(k, b); return b;
  }
  function scenery(site) {
    if (!shared) shared = { geo: buildGeo(), mat: buildMat(), rope: ATMO.patch(new THREE.MeshLambertMaterial({ color: 0x55524c, side: THREE.DoubleSide })) };
    const bones = Array.from({ length: NB }, () => new THREE.Bone()), mesh = new THREE.SkinnedMesh(shared.geo, shared.mat);
    mesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4()); mesh.add(...bones);
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(-6, 5, LEN / 2), 38); mesh.boundingBox = new THREE.Box3(new THREE.Vector3(-17, -1, -3), new THREE.Vector3(5, 14, LEN + 2));
    mesh.castShadow = mesh.receiveShadow = true;
    const g = new THREE.Group(), lamps = lampMesh(), rope = ropeMesh(shared.rope); rope.visible = HI; g.add(mesh, lamps, rope);
    g.position.set(-(site.wid / 2 + offOf(site)), baseOf(site), site.len / 2 - LEN);
    if (AIRFRAME.paint.envMap) shared.mat.envMap = AIRFRAME.paint.envMap;
    const rig = { g, bones, lamps, rope }; rigs.set(keyOf(site), rig); park(rig);
    return g;
  }

  // everything that moves, in rig coordinates
  const st = { key: '', live: false, s: S0, v: 0, drop: 0, vd: 0, ram: 0, tens: 0, whip: 0, wt: 0, lever: 0, lamp: new THREE.Vector3(), post: -1, hit: false, thud: false, spark: 0, dist: 0 };
  function reset() { st.s = S0; st.v = st.drop = st.vd = st.ram = st.tens = st.whip = st.wt = st.lever = 0; st.post = -1; st.hit = st.thud = false; st.spark = st.dist = 0; st.lamp.set(0.55, 0, 0); }
  function park(rig) { const k = st.key, sv = st.live; if (sv) return; reset(); st.key = k; pose(rig); }
  let W = null, wo = 0; const rim = [];
  for (let k = 0; k < 3; k++) { const a = k * 2.0944 + 0.5236; rim.push([Math.cos(a) * 0.015, Math.sin(a) * 0.015]); }
  function pt(ax, x, y, z) { for (let k = 0; k < 3; k++) { const c = rim[k][0], s = rim[k][1]; W[wo++] = x + (ax === 1 ? 0 : c); W[wo++] = y + (ax === 2 ? 0 : s); W[wo++] = z + (ax === 0 ? 0 : ax === 1 ? c : s); } }
  function pose(rig) {
    const B = rig.bones, s = st.s, th = chord(s), y = (railY(s + 1.3) + railY(s - 1.3)) / 2, up = TOP - st.drop, trav = s - S0;
    B[1].position.set(0, y, s); B[1].rotation.x = -th;
    B[2].position.set(TX, up, TS);
    const rs = HIT + NOSE + st.ram; B[3].position.set(0, railY(rs) + 0.21, rs); B[3].rotation.x = -RAMP;
    B[4].position.set(0, railY(STOP) - 0.44, STOP); B[4].rotation.x = trav / 0.32;
    B[5].position.set(TX + 1.1, 0.62, TS); B[5].rotation.set(trav / 0.36, Math.PI / 2, 0, 'YXZ');
    B[6].position.set(TX, 12.35, TS); B[6].rotation.set(st.drop * 2.2, 0, 0);
    B[7].position.set(0, 1.12, 1.3); B[7].rotation.x = trav / 0.15;
    B[8].position.set(-9.18, 1.1, 27.5); B[8].rotation.x = -0.42 + 0.95 * st.lever;
    rig.lamps.material.uniforms.uOn.value.copy(st.lamp);
    // ropes. slack hangs between the rollers, tension pulls it straight, the stop sends a wave down it
    W = rig.rope.geometry.attributes.position.array; wo = 0;
    const slack = 1 - st.tens, w = st.whip, t = st.wt, n0 = s + Math.cos(th) * 1.75, y0 = y + 0.0 + Math.sin(th) * 1.75;
    for (let i = 0; i < 20; i++) { const u = i / 19, z = n0 + (STOP - n0) * u, k = Math.sin(Math.PI * u); pt(0, w * k * 0.10 * Math.sin(u * 14 - t * 30), Math.max(0.12, (railY(z) - 0.06) * (u ? 1 : 0) + (u ? 0 : y0 - 0.02) - slack * 0.07 * Math.abs(Math.sin(u * Math.PI * 6)) * k + w * k * 0.35 * Math.abs(Math.sin(u * 7 - t * 23))), z); }
    for (let i = 0; i < 12; i++) { const u = i / 11, k = Math.sin(Math.PI * u); pt(0, w * k * 0.5 * Math.sin(u * 11 - t * 26), 0.40 + (railY(STOP) - 1.18) * (1 - u) * (1 - u) - slack * 0.10 * k + w * k * 0.16 * Math.sin(u * 17 - t * 31), STOP + (TS - STOP) * u); }
    for (let i = 0; i < 6; i++) { const u = i / 5, k = Math.sin(Math.PI * u); pt(1, (TX + 1.1) * u, 0.40 - 0.13 * u - slack * 0.09 * k + w * k * 0.4 * Math.sin(u * 9 - t * 24), TS + w * k * 0.25 * Math.sin(u * 8 - t * 19)); }
    pt(2, TX + 0.72, 0.62, TS); pt(2, TX + 0.42, 12.35, TS + 0.42);
    for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) { pt(2, TX + x, 12.35, TS + (x > 0 && z > 0 ? 0.3 : z)); pt(2, TX + x * 0.9, up + 2.2, TS + z * 0.25); }
    const e = s - 1.8, ye = y + 0.10 - Math.sin(th) * 1.8, zd = 1.45;
    for (let i = 0; i < 28; i++) { const u = i / 27, z = e + (zd - e) * u, k = Math.sin(Math.PI * u), hang = Math.min(1, 6 * Math.min(u * (e - zd) / 20, 1 - u)); pt(0, w * k * 0.9 * Math.sin(u * 16 + t * 21), Math.max(0.14, (ye * (1 - u) + 1.0 * u) * (1 - hang) + (railY(z) - 0.24) * hang + w * k * 0.9 * Math.abs(Math.sin(u * 10 + t * 17))), z); }
    rig.rope.geometry.attributes.position.needsUpdate = true;
  }

  // ======================================================================= sound
  const snd = (() => {
    let bus = null, roar, rf, rat, tf, creakT = 0, joint = 0;
    function ready() {
      if (!actx || !masterGain) return false;
      if (!bus) {
        bus = actx.createDynamicsCompressor(); bus.threshold.value = -12; bus.ratio.value = 5; bus.attack.value = 0.002; bus.release.value = 0.2; bus.connect(masterGain);
        const loop = (type, f, q) => { const s = actx.createBufferSource(), fl = actx.createBiquadFilter(), g = actx.createGain(); s.buffer = noiseBuf; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(bus); s.start(0, q % 1.7); return [fl, g]; };
        [rf, roar] = loop('lowpass', 200, 0.8); [tf, rat] = loop('bandpass', 900, 3.1);
      }
      return true;
    }
    // a level that dies by itself unless it is renewed every tick: menus and restarts need no special case
    const level = (g, v) => { const t = actx.currentTime, p = g.gain; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, 0.03); p.setTargetAtTime(0, t + 0.14, 0.05); };
    function hiss(at, dur, type, f0, f1, q, vol, att) {
      const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(), t = actx.currentTime + at; s.buffer = noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (att || 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(bus); s.start(t, Math.random() * 1.5, dur + 0.05);
    }
    function tone(at, f0, f1, dur, vol, type) { const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + at; o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.05); }
    return {
      creak(k) { if (!ready()) return; const f = 170 + Math.random() * 120; for (let i = 0; i < 5; i++) hiss(i * (0.05 + Math.random() * 0.03), 0.05, 'bandpass', f * (1 + i * 0.05), f * 1.3, 14, 0.5 * k); },
      idle(dt) { if ((creakT -= dt) < 0) { creakT = 2.6 + Math.random() * 4; this.creak(0.10); } },
      bell() { if (!ready()) return; for (const f of [1180, 2360, 3190]) tone(0, f, f * 0.998, 0.5, f < 2000 ? 0.05 : 0.02); },
      tension() { if (!ready()) return; for (let i = 0; i < 6; i++) hiss(0.35 + i * 0.16, 0.14, 'bandpass', 150 + i * 45, 210 + i * 60, 12, 0.10 + i * 0.05); tone(0.3, 38, 62, 1.1, 0.16); },
      release() { if (!ready()) return; joint = 0; tone(0, 150, 42, 0.28, 0.85); hiss(0, 0.05, 'highpass', 2200, 1400, 0.7, 0.55); hiss(0.01, 0.35, 'bandpass', 620, 240, 2.5, 0.5); },
      run(v, d) {
        if (!ready()) return; const k = v / V; level(roar, 0.05 + 0.52 * k); rf.frequency.setTargetAtTime(140 + 900 * k * k, actx.currentTime, 0.04); level(rat, 0.30 * k); tf.frequency.setTargetAtTime(500 + 1500 * k, actx.currentTime, 0.04);
        const j = (d / 1.6) | 0; if (j !== joint) { joint = j; for (const at of [0, Math.min(0.07, 2.6 / Math.max(v, 8) * 0.5)]) { hiss(at, 0.035, 'bandpass', 1500 + 300 * (j % 3), 900, 5, 0.12 + 0.24 * k); } tone(0, 96, 60, 0.05, 0.22 * k); }
      },
      slam() { if (!ready()) return; tone(0.02, 120, 30, 0.45, 0.75); hiss(0.02, 0.10, 'highpass', 1500, 900, 0.6, 0.40); hiss(0.02, 0.5, 'lowpass', 1300, 110, 0.7, 0.55); for (const f of [310, 517, 842]) tone(0.03, f, f * 0.985, 0.9, 0.07, 'triangle'); hiss(0.30, 0.7, 'lowpass', 500, 90, 0.6, 0.14, 0.05); hiss(0.12, 0.8, 'highpass', 3600, 2200, 0.5, 0.05, 0.05); },
      thud(k) { if (!ready()) return; tone(0.05, 62, 26, 0.6, 0.6 * k); hiss(0.05, 0.4, 'lowpass', 300, 70, 0.6, 0.35 * k); },
      quiet() { if (bus) for (const g of [roar, rat]) { g.gain.cancelScheduledValues(0); g.gain.value = 0; } },
    };
  })();

  // ======================================================================= launch
  const qP = new THREE.Quaternion(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let shook = 0, tickLast = 0;
  // glider on the trolley at track position s, pitched with it. rough: millimetres of rumble through the frame
  function seat(L, s, rough) {
    const th = chord(s), y = (railY(s + 1.3) + railY(s - 1.3)) / 2, h = SEAT - 0.015 * st.tens * (1 - st.v / V), c = Math.cos(th), a = s - Math.sin(th) * h;
    pos.set(L.ox + L.dx * a, L.oy + y + c * h + rough, L.oz + L.dz * a);
    quat.setFromAxisAngle(V_UP, L.heading).multiply(qP.setFromAxisAngle(V_X, -th - rough * 0.35));
    vel.set(L.dx * c * st.v, Math.sin(th) * st.v, L.dz * c * st.v);
  }
  function origin(L) {                             // render-space place of s = 0. Taken once: L.site may be a copy the strips module does not move
    const S = L.site, b = S.wid / 2 + offOf(S), a = S.len / 2 - LEN;
    L.ox = S.x + L.dx * a - L.dz * b; L.oz = S.z + L.dz * a + L.dx * b; L.oy = S.h + baseOf(S);
  }
  function step(L, dt) {
    if (L.phase === 'ready') { st.v = 0; }
    else if (L.phase === 'tension') {
      L.t += dt; const t = L.t;
      st.tens = sst(0.35, 1.25, t); st.lever = sst(ARM - 0.16, ARM + 0.04, t);
      st.lamp.set(t < 0.5 ? 1 : 0, t >= 0.5 && t < 1.05 ? 1 : 0, t >= 1.05 ? 1 : 0);
      if (!L.rung && t > 0.5) { L.rung = true; snd.bell(); }
      st.s = S0 + 0.05 * st.tens; st.drop = 0.05 * st.tens / RATIO;
      if (t >= ARM - 1e-6) { L.phase = 'stroke'; L.i = 0; st.lever = 1; snd.release(); kick(L); }
    } else {
      const i = ++L.i, k = STROKE.v[i] / V;
      st.v = STROKE.v[i]; st.s = S0 + 0.05 * (1 - sst(0, 20, i)) + STROKE.d[i]; st.drop = (st.s - S0) / RATIO; st.vd = st.v / RATIO; L.v = st.v;
      if (st.v > 20) L.phase = 'climb';                       // the wings take their load and bow (crash.flexTick reads this name)
      seat(L, st.s, i >= STROKE.n ? 0 : 0.012 * Math.sin(k * Math.PI) * Math.sin(STROKE.d[i] * 7.9) * (0.6 + 0.4 * Math.sin(STROKE.d[i] * 3.1)));
      aimBasis(); lastAirspeed = st.v;
      if (i >= STROKE.n) { st.post = 0; freeFlight('AWAY'); }
      return;
    }
    seat(L, st.s, 0); aimBasis(); lastAirspeed = 0;
  }
  const at = new THREE.Vector3(), site0 = { dx: 0, dz: 1, x: 0, y: 0, z: 0 };
  const w3 = (x, y, s) => at.set(site0.x + site0.dx * s + site0.dz * x, site0.y + y, site0.z + site0.dz * s - site0.dx * x);   // rig → render space
  const EARTH = [0.47, 0.44, 0.37], SNOW = [0.86, 0.90, 0.96], SMOKE = [0.34, 0.33, 0.32], MIST = [0.80, 0.83, 0.86], SPARK = [5.5, 1.5, 0.16];
  let DUST = EARTH;
  const puff = (x, y, s, vx, vy, vs, size, grow, c, a, T, dr) => { w3(x, y, s); crashFx.emit(1, at.x, at.y, at.z, site0.dx * vs + site0.dz * vx, vy, site0.dz * vs - site0.dx * vx, size, grow, c, a, T, 0, dr, 0.5, 0, 0.05); };
  function kick(L) {                               // the block lets go: dust off the footings and the track bed
    site0.dx = L.dx; site0.dz = L.dz; site0.x = L.ox; site0.y = L.oy; site0.z = L.oz; const r = crashFx.rnd, n = HI ? 18 : 8;
    for (let i = 0; i < n; i++) { const sd = i % 2 ? 1 : -1; puff(sd * (0.7 + r()), 0.2 + r() * 0.3, S0 - 1.5 + r() * 3, sd * (1 + 2.5 * r()), 0.4 + r(), -1 - 4 * r(), 0.45, 1.9 + 1.4 * r(), DUST, 0.85, 1.1 + r() * 0.9, 2.0); }
  }
  function slam() {
    const r = crashFx.rnd, y = railY(HIT + NOSE);
    for (let i = 0; i < (HI ? 46 : 18); i++) { const x = (i % 2 ? 1 : -1) * (0.55 + r() * 0.12), vx = (r() - 0.5) * 7, vs = 5 + r() * 17, vy = 1 + r() * 6; w3(x, y + 0.05 + r() * 0.15, HIT - 1.3 + r() * 3); crashFx.emit(0, at.x, at.y, at.z, site0.dx * vs + site0.dz * vx, vy, site0.dz * vs - site0.dx * vx, 0.035 + r() * 0.03, 0.02, SPARK, 1, 0.3 + r() * 0.6, 9.8, 0.7, 0, 0.45, 0.01); }
    for (let i = 0; i < (HI ? 22 : 9); i++) puff((r() - 0.5) * 1.6, y - 0.1 + r() * 0.4, HIT + r() * 5, (r() - 0.5) * 5, 0.8 + 1.6 * r(), 3 + 5 * r(), 0.35, 1.8 + r() * 1.4, i % 3 ? SMOKE : MIST, 0.8, 0.9 + r(), 2.0);
  }
  function tick(dt0, L) {
    if (shared && AIRFRAME.paint.envMap && shared.mat.envMap !== AIRFRAME.paint.envMap) { const first = !shared.mat.envMap; shared.mat.envMap = AIRFRAME.paint.envMap; if (first) shared.mat.needsUpdate = true; }
    const dt = Math.max(0, Math.min(0.05, (last - tickLast) / 1000)); tickLast = last;        // real time, so a 120 Hz screen sees the same slam
    if (!st.live) return;
    const rig = rigs.get(st.key), r = crashFx.rnd;
    if (L) {
      site0.dx = L.dx; site0.dz = L.dz; site0.x = L.ox; site0.y = L.oy; site0.z = L.oz;
      if (!L.warm) { L.warm = true; crashFx.emit(1, pos.x, pos.y, pos.z, 0, 0, 0, 0.1, 0.1, EARTH, 0, 0.2, 0, 1, 0, 0, 0.1); }     // an unseen puff, so the dust shader is ready before the kick
      if (L.phase === 'ready') { const t = ATMO.uniforms.uTime.value; st.lamp.set(0.62 + 0.10 * Math.sin(t * 2.1), 0, 0); st.tens = 0.10 + 0.06 * Math.sin(t * 0.7); snd.idle(dt); }
      else if (L.phase !== 'tension') {
        const k = st.v / V, a = STROKE.a[Math.min(L.i, STROKE.n)] / PEAK; snd.run(st.v, st.s - S0);
        if (!calm) {                                                                     // the frame shudders through to your eyes, hardest at the start
          const sh = (0.075 * a + 0.03 * k) * Math.sin(st.s * 5.3 + L.i * 1.9), sy = sh - shook; shook = sh; camPos.y += sy; camPos.x += L.dz * sy * 0.6; camPos.z -= L.dx * sy * 0.6;
        }
        camera.fov += 24 * a * dt;
        if (L.i % (HI ? 2 : 5) === 0 && st.v > 2) puff((r() - 0.5) * 1.8, 0.25, st.s - 2, (r() - 0.5) * 3, 0.5 + r(), st.v * 0.22, 0.4, 1.7 + 1.6 * k, DUST, 0.42 + 0.30 * k, 0.8 + r() * 0.7, 1.8);
      }
    } else if (st.post >= 0) {
      st.post += dt; st.dist = Math.hypot(pos.x - site0.x, pos.z - site0.z); shook = 0;
      const nose = S1 + 0;
      for (let q = 0, h = dt / 8; q < 8; q++) {
        if (!st.hit) { if (st.v > 0) { st.s += st.v * h; if (st.s >= HIT) { st.hit = true; st.whip = 1; slam(); snd.slam(); } } }
        else if (st.v > 0) { st.v -= 232 * h; if (st.v < 0) st.v = 0; st.s += st.v * h; st.ram = st.s - HIT; st.back = st.s; }
        else if (st.back) { st.s = st.back - 0.42 * (1 - Math.exp(-5 * Math.max(0, st.wt - 0.16))); st.ram = st.s - HIT; }
        st.drop += st.vd * h; if (st.drop > 7.62) { st.vd -= 46 * h; if (st.vd < 0) { st.vd = 0; if (!st.thud) { st.thud = true; snd.thud(0.7); for (let i = 0; i < (HI ? 10 : 5); i++) { const c = i / 5 * Math.PI; puff(TX + Math.cos(c), 0.4, TS + Math.sin(c), Math.cos(c) * 5, 0.8, Math.sin(c) * 5, 0.5, 2.6, DUST, 0.32, 1.6 + r(), 2.0); } } } }
      }
      if (st.hit) { st.wt += dt; st.whip = Math.exp(-st.wt * 1.5); st.tens = Math.max(0, st.tens - 5 * dt); }
      st.lever = 1 - sst(2.5, 3.2, st.post); if (st.post > 3) st.lamp.set(0.62, 0, 0);
      if (st.post > 40 && st.dist > 500) { st.live = false; reset(); if (rig) pose(rig); return; }          // the crew have hauled it back
      if (st.post > 8) { if (st.settled) return; st.settled = true; st.whip = 0; }
    }
    if (rig) { if (AIRFRAME) pose(rig); if (!HI) rig.rope.visible = true; }
  }
  return {
    arm(L) { L.t = 0; L.i = 0; L.v = 0; L.rung = false; st.key = keyOf(L.site); reset(); st.settled = false; st.back = 0; st.live = true; shook = 0; DUST = (placeByK(L.site.k) || {}).surface === 'snow' ? SNOW : EARTH; origin(L); seat(L, S0, 0); },
    key(L) { if (L.phase === 'ready') { L.phase = 'tension'; L.t = 0; snd.tension(); } },
    step, tick, scenery,
    hud: L => L.phase === 'ready' ? 'CATAPULT · ' + (IS_TOUCH ? 'tap LAUNCH' : 'press SPACE') : L.phase === 'tension' ? (L.t < 1.05 ? 'TAKING UP TENSION' : 'BRACE') : 'HOLD ON',
    button: L => L.phase === 'ready' ? 'LAUNCH' : '',
    rebase(dx, dz) { site0.x -= dx; site0.z -= dz; if (launch && launch.method === 'catapult') { launch.ox -= dx; launch.oz -= dz; } },
    clear() { snd.quiet(); if (!st.live) return; const rig = rigs.get(st.key); st.live = false; reset(); shook = 0; if (rig) { pose(rig); if (!HI) rig.rope.visible = false; } },
    info: () => ({ S0, S1, T: STROKE.T, run: STROKE.run, peak: Math.max(...STROKE.a) / G9, tris: shared && shared.geo.index.count / 3, st }),
  };
})();

