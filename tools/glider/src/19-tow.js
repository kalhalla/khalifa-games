// ---------- aerotow: a light tug, forty metres of rope, and you ----------
// The tug flies itself (TOW.fly) and leaves a trail of where it has been. The glider's slot rides that
// trail a rope-length behind, so wherever the tug got through, the glider gets through. The player
// moves the glider around the slot on a damped spring; along the trail the rope is a real one:
// it only ever pulls, it goes slack when you run up on the tug, and it breaks if you swing too far out.
const TOW = (() => {
  const HI = ATMO.high, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const row = AIRFRAME.row;
  const C = {
    ROPE: 41, V: 29, VLO: 26, RUN: 150, CLIMB: 5.6, CLIMB_MAX: 9, TOP: 300, CEIL: 312, FREE: 40, BANK: 0.36, BANK_MAX: 0.62,
    REST: 1.62,                                    // tug origin above its own wheels
    PITCH0: -0.193,                                // nose-up sit on three wheels
    LAT: 25, UP: 17, DOWN: 15,                     // rope breaks at this far out of line, metres
  };

  // ==========================================================================
  // the machine: a low-wing, six-cylinder, single-seat tug. Nose +Z, metres. Span 9.6, length 7.4
  // aS = (kind, u, v): 0 hull (sin angle, z)  1 wing (± chord fraction, |span|)  2 tailplane  3 fin
  //                    4 raw material, u = 0 rubber 1 alloy 2 cockpit dark 3 black steel 4 skin 5 overalls 6 white 7 yellow 8 blade 9 red
  // ==========================================================================
  const HULL = [   // z, width, height, centre y
    [-4.42, 0.05, 0.30, 0.20], [-4.30, 0.09, 0.36, 0.19], [-3.60, 0.20, 0.46, 0.155], [-2.60, 0.38, 0.64, 0.10], [-1.70, 0.60, 0.86, 0.04],
    [-0.80, 0.80, 1.04, 0.00], [0.10, 0.88, 1.10, -0.02], [0.90, 0.90, 1.08, -0.04], [1.50, 0.90, 0.98, -0.05], [2.00, 0.86, 0.86, -0.05],
    [2.24, 0.76, 0.74, -0.05], [2.36, 0.60, 0.58, -0.05], [2.42, 0.42, 0.42, -0.05]];
  const CAN0 = -1.60, CAN1 = 1.02;                 // canopy, aft and forward ends
  const sg = (v, k) => (v < 0 ? -1 : 1) * Math.pow(Math.abs(v), k);
  const hump = z => 0.50 * Math.pow(ss(CAN0, -0.42, z), 0.72) * Math.pow(ss(CAN1, 0.18, z), 0.80);
  function hull0(z, a) { const [w, h, y] = row(HULL, clamp(z, -4.42, 2.42), true), k = 0.80; return [sg(Math.cos(a), k) * w / 2, y + sg(Math.sin(a), k) * h / 2, z]; }
  function hull(z, a) {                            // the cockpit is a sunken deck, so the pilot really sits in it
    const p = hull0(z, a), c = ss(-0.95, -0.80, z) * ss(0.80, 0.66, z);
    if (Math.sin(a) > 0) p[1] = mix(p[1], Math.min(p[1], 0.22), c);
    return p;
  }
  function canopy(z, a, off = 0) { const p = hull0(z, a), s = Math.max(0, Math.sin(a) - 0.42) / 0.58; p[1] += hump(z) * Math.pow(s, 0.62) + off; p[0] *= 1.012 + off * 0.8; return p; }
  // x, LE, TE, y, thickness: a constant centre section, then taper and dihedral
  const WING = [[0, 1.12, -0.58, -0.36, 0.25], [1.25, 1.12, -0.58, -0.34, 0.24], [4.45, 0.92, -0.30, 0.07, 0.125], [4.62, 0.88, -0.27, 0.095, 0.10], [4.74, 0.76, -0.18, 0.112, 0.062], [4.80, 0.52, 0.02, 0.12, 0.012]];
  const STAB = [[0, -3.34, -4.34, 0.27, 0.085], [1.40, -3.62, -4.30, 0.27, 0.060], [1.52, -3.68, -4.24, 0.27, 0.045], [1.60, -3.86, -4.08, 0.27, 0.008]];
  const FIN = [[0.10, -2.75, -4.50, 0, 0.055], [0.42, -3.10, -4.55, 0, 0.085], [0.62, -3.42, -4.58, 0, 0.082], [1.42, -3.88, -4.60, 0, 0.060], [1.55, -3.98, -4.57, 0, 0.045], [1.62, -4.16, -4.46, 0, 0.008]];
  const thick = u => 5 * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u * u * u - 0.1036 * u * u * u * u);
  function foil(tab, x, p, cam) { const [le, te, y, t] = row(tab, Math.abs(x), false), u = Math.abs(p); return [x, y + t * ((p < 0 ? -1 : 1) * thick(u) + cam * 2 * u * (1 - u)), mix(le, te, u)]; }
  const HOOK = [0, 0.02, -4.60];

  const uni = { uAng: { value: new Float32Array(8) }, uGear: { value: 0 }, uBlade: { value: 1 } };
  // uAng: 0 fixed 1 left aileron 2 right aileron 3 elevator 4 rudder 5 main wheels 6 propeller 7 gear legs (translate only)
  function buildBody() {
    const b = AIRFRAME.builder(), PV = [], AX = [], ID = [], NF = HI ? 8 : 5, NR = HI ? 26 : 16;
    const span = (a, c, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, c, i / n));
    const ANG = span(-Math.PI / 2, Math.PI * 1.5, NR);
    const part = (id, piv, ax, fn) => { const n0 = b.P.length / 3; fn(); for (let i = n0; i < b.P.length / 3; i++) { PV.push(...piv); AX.push(...ax); ID.push(id); } };
    const still = fn => part(0, [0, 0, 0], [1, 0, 0], fn);
    const wrapJs = (u1 = 1) => { const a = []; for (let i = NF; i >= 0; i--) a.push(Math.max(1e-6, u1 * (1 - Math.cos(i / NF * Math.PI / 2)))); return [...a, ...a.slice(0, -1).reverse().map(v => -v)]; };
    const raw = (fn, ss_, js, m, flip, v = 0) => b.skin(fn, ss_, js, 4, () => [m, v], null, null, flip);
    const ring = n => span(0, Math.PI * 2, n);
    // tube between two points, elliptical a × c, optionally tapering to k
    function tube(p0, p1, ra, rc, m, n = 6, k = 1) {
      const d = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], l = Math.hypot(...d); d.forEach((v, i) => d[i] = v / l);
      const h = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], e = [d[1] * h[2] - d[2] * h[1], d[2] * h[0] - d[0] * h[2], d[0] * h[1] - d[1] * h[0]], el = Math.hypot(...e); e.forEach((v, i) => e[i] = v / el);
      const f = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
      raw((s, a) => { const q = mix(1, k, s), x = Math.cos(a) * ra * q, y = Math.sin(a) * rc * q; return [0, 1, 2].map(i => p0[i] + d[i] * l * s + e[i] * x + f[i] * y); }, [0, 1], ring(n), m, true);
    }
    const ball = (c, r, m, n = 8, sq = [1, 1, 1], lo = -1, hi = 1) => raw((s, a) => { const q = Math.sqrt(Math.max(0, 1 - s * s)); return [c[0] + Math.cos(a) * q * r * sq[0], c[1] + s * r * sq[1], c[2] + Math.sin(a) * q * r * sq[2]]; }, Array.from({ length: n + 1 }, (_, i) => Math.sin(mix(Math.asin(lo), Math.asin(hi), i / n))), ring(n + 2), m, false);
    const box = (x0, x1, y0, y1, z0, z1, m) => {
      const v = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0];
      b.quad(v(0, 1, 0), v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), 4, m); b.quad(v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1), 4, m);
      b.quad(v(0, 0, 0), v(0, 1, 0), v(1, 1, 0), v(1, 0, 0), 4, m); b.quad(v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1), 4, m);
      b.quad(v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0), 4, m); b.quad(v(1, 0, 0), v(1, 1, 0), v(1, 1, 1), v(1, 0, 1), 4, m);
    };

    still(() => {
      const hz = [-4.42, -4.36, -4.2, -3.9, -3.5, -3.0, -2.5, -2.0, -1.6, -1.2, -0.97, -0.88, -0.79, -0.4, 0, 0.4, 0.67, 0.74, 0.81, 1.05, 1.3, 1.6, 1.85, 2.05, 2.18, 2.28, 2.35, 2.40, 2.42];
      b.skin(hull, HI ? hz : hz.filter((v, i) => i % 2 === 0 || (v > -1 && v < 1) || v > 2.1), ANG, 0, (z, a) => [Math.sin(a), z], null, null, true);
      // cowl face with two cooling inlets and the oil cooler
      for (let i = 0; i < NR; i++) b.tri(hull0(2.42, ANG[i]), hull0(2.42, ANG[i + 1]), [0, -0.05, 2.42], 4, 7);
      for (const s of [1, -1]) raw((r, a) => { const q = [s * 0.235 + Math.cos(a) * 0.125 * r, 0.0 + Math.sin(a) * 0.085 * r]; return [q[0], q[1], 2.435 - 0.05 * r * r - Math.max(0, Math.abs(q[0]) - 0.2) * 0.35]; }, [0, 1], ring(10), 2, false);
      raw((r, a) => [Math.cos(a) * 0.17 * r, -0.40 + Math.sin(a) * 0.075 * r, 2.30 - 0.03 * r], [0, 1], ring(10), 2, false);
      raw((s, a) => [Math.cos(a) * 0.205, -0.41 + Math.sin(a) * 0.115 * (1 - 0.55 * s), 2.33 - s * 0.95], [0, 0.5, 1], ring(10), 7, false);
      // exhausts, step, pitot, aerials, mirror
      for (const s of [1, -1]) { tube([s * 0.24, -0.44, 1.55], [s * 0.31, -0.66, 1.18], 0.042, 0.042, 3, 7); }
      tube([-3.55, 0.0, 0.95], [-3.55, -0.16, 1.02], 0.012, 0.03, 1, 5); tube([-3.55, -0.16, 0.98], [-3.55, -0.16, 1.32], 0.010, 0.010, 1, 5);
      tube([0, 0.50, -2.15], [0, 0.86, -2.36], 0.010, 0.030, 3, 5, 0.5);
      tube([0.43, 0.30, 0.86], [0.58, 0.45, 0.98], 0.010, 0.010, 3, 4); ball([0.63, 0.48, 0.98], 0.075, 3, 6, [1, 0.55, 0.35]);
      raw((r, a) => [0.63 + Math.cos(a) * 0.066 * r, 0.48 + Math.sin(a) * 0.036 * r, 0.948], [0, 1], ring(8), 1, false);
      // canopy frames, thin and standing a hair off the glass
      const arc = span(0.50, Math.PI - 0.50, HI ? 14 : 8);
      for (const [z, w] of [[0.44, 0.028], [-0.62, 0.024]]) raw((s, a) => canopy(z + s * w, a, 0.010), [-1, 1], arc, 6, true);
      raw((s, a) => canopy(s, Math.PI / 2 + a, 0.010), span(-1.5, -0.62, 4), [-0.05, 0.05], 6, true);
      // tow hook, tailwheel on its leaf spring
      box(-0.035, 0.035, -0.04, 0.07, -4.62, -4.44, 3);
      tube([0, 0.00, -3.86], [0, -0.44, -4.22], 0.045, 0.018, 3, 6, 0.8);
      // tail bracing wires
      for (const s of [1, -1]) { tube([s * 1.02, 0.28, -3.86], [0.0, 1.05, -4.05], 0.006, 0.012, 1, 4); tube([s * 1.02, 0.26, -3.86], [s * 0.06, 0.02, -3.80], 0.008, 0.02, 1, 4); }
      // cockpit: seat, coaming, panel, the pilot
      box(-0.20, 0.20, 0.20, 0.64, -0.63, -0.58, 2); box(-0.10, 0.10, 0.64, 0.80, -0.61, -0.57, 2); box(-0.33, 0.33, 0.20, 0.50, 0.52, 0.60, 2);
      ball([0, 0.40, -0.38], 0.25, 5, 7, [1.02, 1.05, 0.62]);
      for (const s of [1, -1]) { ball([s * 0.225, 0.50, -0.36], 0.085, 5, 5); tube([s * 0.24, 0.49, -0.35], [s * 0.19, 0.30, 0.02], 0.055, 0.055, 5, 6, 0.8); }
      tube([0, 0.60, -0.37], [0, 0.72, -0.35], 0.055, 0.055, 4, 6);
      ball([0, 0.80, -0.335], 0.112, 4, 8, [0.86, 1.12, 1]);
      ball([0, 0.835, -0.345], 0.122, 6, 8, [0.92, 0.95, 1.02], 0.05, 1);          // sun hat…
      raw((r, a) => [Math.cos(a) * 0.165 * r, 0.842 - 0.02 * r, -0.33 + Math.sin(a) * 0.175 * r], [0.6, 1], ring(12), 6, false);
      for (const s of [1, -1]) ball([s * 0.108, 0.79, -0.35], 0.046, 3, 5, [0.6, 1.1, 1]);   // …over the headset
    });
    // wings
    const UA = 0.755, X = [0, 0.45, 0.9, 1.25, 2.0, 2.55], WTAG = (x, p) => [p, Math.abs(x)], js = wrapJs(), jsA = wrapJs(UA);
    for (const s of [1, -1]) {
      const W = (x, p) => { const q = foil(WING, x, p, 0.24); q[0] *= s; return q; };
      const XA = [2.55, 3.2, 3.85, 4.42], hinge = x => { const [le, te, y, t] = row(WING, x, false); return [s * x, y + t * 0.1, mix(le, te, UA)]; };
      still(() => {
        b.skin(W, X, js, 1, WTAG, null, null, s > 0);
        b.skin(W, XA, jsA, 1, WTAG, null, null, s > 0);
        b.skin(W, [4.42, 4.52, 4.62, 4.69, 4.74, 4.78, 4.80], js, 1, WTAG, null, null, s > 0);
        for (let i = 0; i < 3; i++) b.quad(W(XA[i], UA), W(XA[i + 1], UA), W(XA[i + 1], -UA), W(XA[i], -UA), 4, 2);
        for (const x of [2.55, 4.42]) b.quad(W(x, UA), W(x, 1), W(x, -1), W(x, -UA), 4, 2);
        // fairing where the wing meets the hull
        raw((t, a) => { const z = mix(1.18, -1.15, t), w = 0.13 * Math.sin(Math.PI * clamp(t, 0, 1)); return [s * (0.40 + w * (1 - Math.sin(a))), -0.27 + 0.02 + w * (1 - Math.cos(a)) + 0.06 * Math.sin(Math.PI * clamp(t, 0, 1)), z]; }, span(0, 1, 7), span(0, Math.PI / 2, 3), 6, s < 0);
        tube([s * 3.3, -0.08, 0.10], [s * 3.3, -0.17, -0.02], 0.012, 0.05, 1, 4);
      });
      const h0 = hinge(2.57), h1 = hinge(4.40), ax = [h1[0] - h0[0], h1[1] - h0[1], h1[2] - h0[2]], l = Math.hypot(...ax) * s;
      part(s > 0 ? 1 : 2, h0, ax.map(v => v / l), () => {
        for (const g of [1, -1]) b.skin((x, p) => W(x, g * p), [2.57, 3.2, 3.85, 4.40], [UA + 0.008, 0.85, 0.93, 0.999], 1, (x, p) => [g * p, x], null, null, (s < 0) !== (g < 0));
        const e = [2.57, 3.2, 3.85, 4.40]; for (let i = 0; i < 3; i++) b.quad(W(e[i], UA + 0.008), W(e[i + 1], UA + 0.008), W(e[i + 1], -UA - 0.008), W(e[i], -UA - 0.008), 4, 6);
      });
    }
    // tailplane + elevator, fin + rudder
    const UE = 0.52, UR = 0.56, TX = [-1.60, -1.57, -1.52, -1.40, -0.7, 0, 0.7, 1.40, 1.52, 1.57, 1.60], tab = (x, p) => [Math.abs(p), Math.abs(x)];
    const st = (x, p) => foil(STAB, x, p, 0), fn = (y, p) => { const q = foil(FIN, y, p, 0); return [q[1], y, q[2]]; };
    const FY = [0.10, 0.26, 0.42, 0.62, 1.0, 1.42, 1.50, 1.55, 1.60, 1.62];
    const rear = u0 => [u0, mix(u0, 1, 0.35), mix(u0, 1, 0.7), 0.999];
    still(() => { b.skin(st, TX, wrapJs(UE), 2, tab, null, null, true); b.skin(fn, FY, wrapJs(UR), 3, (y, p) => [Math.abs(p), y]); });
    part(3, [0, 0.27, -3.86], [1, 0, 0], () => { for (const g of [1, -1]) b.skin((x, p) => st(x, g * p), TX, rear(UE + 0.012), 2, tab, null, null, g > 0); });
    part(4, [0, 0.6, -4.08], [0, 1, 0], () => { for (const g of [1, -1]) b.skin((y, p) => fn(y, g * p), FY, rear(UR + 0.012), 3, (y, p) => [Math.abs(p), y], null, null, g < 0); });
    // spring-steel legs and fat grass tyres
    const WZ = 0.78, WY = -1.30, WR = 0.32;
    for (const s of [1, -1]) {
      part(7, [0, 0, 0], [1, 0, 0], () => {
        tube([s * 0.30, -0.42, 0.70], [s * 1.02, WY + 0.02, WZ], 0.070, 0.024, 6, 8, 0.72);
        tube([s * 0.92, WY, WZ], [s * 1.10, WY, WZ], 0.035, 0.035, 3, 6);
      });
      part(5, [0, WY, WZ], [1, 0, 0], () => {
        const cx = s * 1.14, n = HI ? 20 : 12, P = [[-0.085, 0.17], [-0.105, 0.24], [-0.085, 0.30], [-0.03, WR], [0.03, WR], [0.085, 0.30], [0.105, 0.24], [0.085, 0.17]];
        raw((t, a) => { const i = clamp(Math.floor(t), 0, 6), f = clamp(t - i, 0, 1), x = mix(P[i][0], P[i + 1][0], f), r = mix(P[i][1], P[i + 1][1], f); return [cx + x, WY + Math.sin(a) * r, WZ + Math.cos(a) * r]; }, [0, 1, 2, 3, 4, 5, 6, 7], ring(n), 0, true);
        for (const q of [1, -1]) for (let i = 0; i < 10; i++) {
          const a0 = i / 10 * 6.2832, a1 = (i + 1) / 10 * 6.2832, r = 0.175, x = cx + q * 0.082;
          b.tri([cx + q * 0.05, WY, WZ], [x, WY + Math.sin(a0) * r, WZ + Math.cos(a0) * r], [x, WY + Math.sin(a1) * r, WZ + Math.cos(a1) * r], 4, i & 1 ? 3 : 1);
        }
      });
    }
    still(() => { raw((x, a) => [x, -0.50 + Math.sin(a) * 0.125, -4.26 + Math.cos(a) * 0.125], [-0.045, 0.045], ring(12), 0, true); for (const q of [1, -1]) raw((r, a) => [q * 0.046, -0.50 + Math.sin(a) * 0.125 * r, -4.26 + Math.cos(a) * 0.125 * r], [0, 1], ring(12), 1, q > 0); });
    // spinner and three wide blades
    part(6, [0, -0.05, 2.5], [0, 0, 1], () => {
      raw((t, a) => { const r = 0.205 * Math.sqrt(Math.max(0, 1 - t * t)); return [Math.cos(a) * r, -0.05 + Math.sin(a) * r, 2.44 + 0.44 * t]; }, [0, 0.25, 0.5, 0.7, 0.85, 0.95, 1], ring(HI ? 16 : 10), 7, true, -1);
      for (let k = 0; k < 3; k++) {
        const c = Math.cos(k * 2.0944), s = Math.sin(k * 2.0944);
        raw((r, q) => { const ch = 0.155 * Math.pow(Math.max(0, Math.sin(Math.PI * clamp((r + 0.10) / 1.12, 0, 1))), 0.5), tw = mix(1.0, 0.32, ss(0.1, 0.95, r)), x = r, y = q * ch * Math.cos(tw); return [x * c - y * s, -0.05 + x * s + y * c, 2.55 - q * ch * Math.sin(tw)]; }, [0.12, 0.3, 0.5, 0.7, 0.85, 0.94, 0.965], [-0.5, 0, 0.5], 8, false, 0);
        const n = b.S.length; for (let i = n - 21 * 3; i < n; i += 3) b.S[i + 2] = Math.hypot(b.P[i], b.P[i + 1] + 0.05);
      }
    });
    const g = b.geo();
    g.setAttribute('aPv', new THREE.Float32BufferAttribute(PV, 3)); g.setAttribute('aAx', new THREE.Float32BufferAttribute(AX, 3)); g.setAttribute('aId', new THREE.Float32BufferAttribute(ID, 1));
    g.computeBoundingSphere(); g.boundingSphere.radius += 0.5;
    return g;
  }

  function buildPaint() {
    const base = { color: 0xe6e5df, roughness: HI ? 0.46 : 0.40, metalness: 0, envMap: AIRFRAME.paint.envMap, envMapIntensity: 0.62, side: THREE.DoubleSide };
    const m = HI ? new THREE.MeshPhysicalMaterial({ ...base, clearcoat: 0.7, clearcoatRoughness: 0.16 }) : new THREE.MeshStandardMaterial(base);
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, uni);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec3 aS, aPv, aAx; attribute float aId; varying vec3 vS, vObj; uniform float uAng[8]; uniform float uGear, uBlade;
        vec3 towTurn(vec3 v) { int id = int(aId + 0.5); if (id == 0 || id == 7) return v; float a = uAng[id], c = cos(a), s = sin(a); return v * c + cross(aAx, v) * s + aAx * dot(aAx, v) * (1.0 - c); }`)
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = towTurn(objectNormal);')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vS = aS; vObj = position;
          if (aId > 0.5) {
            vec3 q = position - aPv;
            if (aS.x > 3.5 && aS.y > 7.5 && aS.y < 8.5) q *= uBlade;
            transformed = aPv + towTurn(q);
            if (aId > 6.5 || (aId > 4.5 && aId < 5.5)) transformed.y += uGear * smoothstep(-0.40, -1.0, position.y);
          }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vS, vObj;
        float towH(vec3 p) { return fract(sin(dot(p, vec3(12.9, 78.2, 37.7))) * 43758.5); }
        float towN(vec3 p) { vec3 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(towH(i), towH(i + vec3(1,0,0)), f.x), mix(towH(i + vec3(0,1,0)), towH(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(towH(i + vec3(0,0,1)), towH(i + vec3(1,0,1)), f.x), mix(towH(i + vec3(0,1,1)), towH(i + vec3(1,1,1)), f.x), f.y), f.z); }
        float towL(float e, float w, float a) { return 1.0 - smoothstep(w, w + a, abs(e)); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        float rawM = step(3.5, vS.x), rough = roughness, metal = 0.0, coat = 1.0 - rawM, lineK = 0.0;
        vec3 white = diffuseColor.rgb, yel = vec3(0.80, 0.395, 0.012), dark = vec3(0.026, 0.029, 0.034);
        float au = max(fwidth(vS.y), 1e-4), av = max(fwidth(vS.z), 1e-4), ax = max(fwidth(vObj.x), 1e-4), ay = max(fwidth(vObj.y), 1e-4);
        float n1 = towN(vObj * 2.3), n2 = towN(vObj * vec3(17.0, 17.0, 9.0)), n3 = towN(vObj * 46.0);
        vec3 col = white;
        if (rawM > 0.5) {
          float m = vS.y;
          if (m < 0.5) { col = vec3(0.020) + 0.030 * n2; rough = 0.95; }
          else if (m < 1.5) { col = vec3(0.50, 0.51, 0.52); rough = 0.38; metal = 0.75; }
          else if (m < 2.5) { col = vec3(0.018, 0.020, 0.023); rough = 0.9; }
          else if (m < 3.5) { col = vec3(0.030, 0.029, 0.028) + vec3(0.05, 0.022, 0.008) * n2; rough = 0.62; metal = 0.3; }
          else if (m < 4.5) { col = vec3(0.50, 0.27, 0.17); rough = 0.7; }
          else if (m < 5.5) { col = vec3(0.035, 0.060, 0.125) * (0.8 + 0.4 * n2); rough = 0.95; }
          else if (m < 6.5) { col = white * 0.96; rough = 0.55; }
          else if (m < 7.5) { col = yel; rough = 0.42; }
          else if (m < 8.5) { col = mix(vec3(0.030), yel, smoothstep(0.80 - av, 0.80 + av, vS.z)); rough = 0.45; }
          else { col = vec3(0.55, 0.02, 0.015); }
        } else if (vS.x < 0.5) {
          float z = vS.z, h = vS.y, side = step(0.02, abs(vObj.x));
          // yellow cowling sweeps back into a flank flash, edged in charcoal; the tail end is yellow too
          float e = z - 0.98 - 0.62 * h, flash = abs(h - 0.02 - 0.02 * z) - mix(0.33, 0.07, smoothstep(1.4, -3.3, z));
          float a1 = av + 0.62 * au;
          float yk = max(smoothstep(-a1, a1, e), smoothstep(au, -au, flash) * step(-3.35, z));
          float tail = smoothstep(a1, -a1, z + 3.32 - 0.25 * h);
          yk = max(yk, tail);
          float edge = max(towL(e + 0.03, 0.030, a1), towL(flash - 0.035, 0.030, au) * step(e, 0.0)) * (1.0 - tail) * (1.0 - yk);
          edge = max(edge, towL(z + 3.29 - 0.25 * h, 0.030, a1));
          col = mix(white, yel, yk); col = mix(col, dark, edge);
          // anti-glare panel ahead of the windscreen
          float ag = smoothstep(0.80 - au, 0.80 + au, h) * smoothstep(0.86 - av, 0.86 + av, z);
          col = mix(col, vec3(0.030, 0.032, 0.034), ag); rough = mix(rough, 0.85, ag); coat *= 1.0 - ag;
          // the hole under the glass
          float zc = (z + 0.06) / 0.86, hole = smoothstep(-0.03, 0.03, h - 0.52 - 0.40 * zc * zc * zc * zc) * step(abs(zc), 1.0);
          col = mix(col, vec3(0.020, 0.022, 0.025), hole); rough = mix(rough, 0.95, hole); coat *= 1.0 - hole;
          // panel joints, cowl latches, louvres
          lineK = max(towL(z - 1.30, 0.004, av), max(towL(z - 2.06, 0.003, av), max(towL(z + 1.72, 0.003, av), towL(z + 2.9, 0.003, av))));
          lineK = max(lineK, towL(h - 0.36, 0.006, au) * step(1.30, z) * step(z, 2.06));
          lineK = max(lineK, step(abs(z - 1.62), 0.17) * step(abs(h + 0.10), 0.16) * smoothstep(0.35, 0.65, abs(fract(z * 17.0) - 0.5) * 2.0) * side) * (1.0 - hole);
          // exhaust soot and oil down the belly
          float soot = smoothstep(-0.30, -0.95, h) * smoothstep(1.35, 0.95, z) * smoothstep(-3.6, 0.6, z) * (0.45 + 0.75 * n1);
          col = mix(col, vec3(0.050, 0.044, 0.038), clamp(soot * 0.85, 0.0, 0.8)); rough = mix(rough, 0.8, soot);
        } else {
          float u = abs(vS.y), top = step(0.0, vS.y), sp = vS.z;
          if (vS.x < 1.5) {
            float yk = smoothstep(3.10 - av, 3.10 + av, sp + 0.35 * u);
            col = mix(white, yel, yk); col = mix(col, dark, towL(sp + 0.35 * u - 3.03, 0.045, av));
            lineK = max(step(2.55, sp) * step(sp, 4.42) * towL(u - 0.76, 0.005, au), step(0.76, u) * max(towL(sp - 2.55, 0.006, av), towL(sp - 4.42, 0.006, av)));
            lineK = max(lineK, max(towL(sp - 1.25, 0.004, av), step(sp, 2.55) * step(0.50, sp) * towL(u - 0.72, 0.005, au)));   // centre section, flap
            lineK = max(lineK, 0.35 * max(towL(sp - 1.95, 0.003, av), towL(u - 0.30, 0.003, au)));
            float walk = top * step(0.47, sp) * smoothstep(0.86 + av, 0.86 - av, sp) * smoothstep(0.24 - au, 0.24 + au, u) * smoothstep(0.96 + au, 0.96 - au, u);
            col = mix(col, vec3(0.040) + 0.03 * n3, walk); rough = mix(rough, 0.95, walk); coat *= 1.0 - walk;
          } else if (vS.x < 2.5) {
            lineK = towL(u - 0.526, 0.008, au);
            col = mix(white, yel, smoothstep(1.02 - av, 1.02 + av, sp)); col = mix(col, dark, towL(sp - 0.98, 0.035, av));
          } else {
            lineK = towL(u - 0.566, 0.008, au);
            float d = vObj.y - 0.95 - 0.42 * (u - 0.5);
            col = mix(yel, white, smoothstep(0.19 + ay, 0.19 - ay, abs(d))); col = mix(col, dark, towL(abs(d) - 0.215, 0.022, ay));
          }
          // chipped leading edges, bare alloy showing
          float chip = smoothstep(0.035, 0.0, u) * step(0.60, n3 * 0.7 + n2 * 0.5) * step(0.45, sp);
          col = mix(col, vec3(0.42, 0.43, 0.42), chip * 0.8);
        }
        col *= 1.0 - 0.60 * lineK;
        // a working aeroplane: sun-faded, dusty, streaked
        float worn = 1.0 - rawM;
        col *= mix(1.0, 0.80 + 0.27 * n1, worn); col = mix(col, vec3(0.20, 0.17, 0.12), worn * 0.22 * smoothstep(0.45, 0.85, n1 * 0.7 + n2 * 0.4)); col = mix(col, vec3(dot(col, vec3(0.33))) + 0.03, worn * 0.10 * n1);
        rough += worn * 0.16 * (n2 - 0.4);
        diffuseColor.rgb = col;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rough, 0.05, 1.0);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal;')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n #ifdef USE_CLEARCOAT\n material.clearcoat *= clamp(coat, 0.0, 1.0);\n #endif');
    };
    m.customProgramCacheKey = () => 'tow-paint';
    return ATMO.patch(m);
  }

  // ---------- everything drawable, built on first use ------------------------
  let K = null;
  const NP = HI ? 28 : 16, NRP = 25;
  function kit() {
    if (K) return K;
    const body = buildBody(), paint = buildPaint();
    const cb = AIRFRAME.builder(), span = (a, c, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, c, i / n)), n = HI ? 18 : 10;
    cb.skin((z, a) => canopy(z, a, 0.003), span(CAN0, CAN1, n), span(0.44, Math.PI - 0.44, n), 4, () => [2, 0], null, null, true);
    const cg = cb.geo(); cg.deleteAttribute('aS');
    const glass = ATMO.patch(new THREE.MeshStandardMaterial({ color: 0x2c3f4a, roughness: 0.05, transparent: true, opacity: 0.34, envMap: AIRFRAME.glass.envMap, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false }));
    // propeller disc: smoked, streaked, with the yellow tips smeared into a ring
    const N = 128, d = new Uint8Array(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = (x + 0.5) / N * 2 - 1, v = (y + 0.5) / N * 2 - 1, r = Math.hypot(u, v), a = Math.atan2(v, u), i = (y * N + x) * 4;
      const tip = ss(0.80, 0.86, r) * ss(1.0, 0.94, r), streak = 0.5 + 0.5 * Math.cos(a * 3 + r * 1.2);
      d[i] = mix(38, 205, tip); d[i + 1] = mix(40, 150, tip); d[i + 2] = mix(44, 40, tip);
      d[i + 3] = 255 * ss(0.18, 0.24, r) * ss(1.0, 0.95, r) * (0.13 + 0.10 * (1 - r) + 0.13 * Math.pow(streak, 6) + 0.05 * tip);
    }
    const dt = new THREE.DataTexture(d, N, N); dt.colorSpace = THREE.SRGBColorSpace; dt.magFilter = dt.minFilter = THREE.LinearFilter; dt.needsUpdate = true;
    const disc = new THREE.MeshBasicMaterial({ map: dt, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    // lights: port red, starboard green, white tail, strobe
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute([4.80, 0.12, 0.25, -4.80, 0.12, 0.25, 0, 1.40, -4.64, 0, 1.70, -4.28], 3));
    lg.setAttribute('color', new THREE.Float32BufferAttribute([1, 0.05, 0.03, 0.05, 1, 0.25, 1, 0.95, 0.85, 1, 1, 1], 3));
    const lights = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uS: { value: 0 }, uPx: { value: 500 } },
      vertexShader: 'attribute vec3 color; varying vec3 c; uniform float uS, uPx; void main() { float st = position.y > 1.6 ? uS : 0.0, nav = position.y > 1.6 ? 0.0 : 1.0; vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; float d = max(1.0, -m.z); gl_PointSize = nav * clamp(uPx * 0.22 / d, 2.2, 40.0) + st * clamp(uPx * 0.9 / d, 5.0, 90.0); c = color * (nav * 0.75 + st) * exp(-d / 2500.0); }',
      fragmentShader: 'varying vec3 c; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - r), 2.2) + smoothstep(0.35, 0.1, r); gl_FragColor = vec4(c * a, 1.0); }' });
    lg.computeBoundingSphere();
    // rope: a ribbon that always faces the camera and never thins below about a pixel
    const rg = new THREE.BufferGeometry(), idx = [];
    for (let i = 0; i < NRP - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    const side = new Float32Array(NRP * 2); for (let i = 0; i < side.length; i++) side[i] = i & 1 ? 1 : -1;
    for (const a of ['position', 'aT']) { const q = new THREE.BufferAttribute(new Float32Array(NRP * 6), 3); q.setUsage(THREE.DynamicDrawUsage); rg.setAttribute(a, q); }
    rg.setAttribute('aSide', new THREE.BufferAttribute(side, 1)); rg.setIndex(idx);
    const rope = new THREE.MeshBasicMaterial({ color: 0x9a6a34, side: THREE.DoubleSide }), ropeU = { uPx: { value: 500 } };
    rope.onBeforeCompile = s => {
      s.uniforms.uPx = ropeU.uPx;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aT; attribute float aSide; uniform float uPx;')
        .replace('#include <project_vertex>', `vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
          vec3 rt = (modelViewMatrix * vec4(aT, 0.0)).xyz; vec3 rs = cross(rt, mvPosition.xyz); float rl = length(rs);
          mvPosition.xyz += (rl > 1e-5 ? rs / rl : vec3(0.0)) * aSide * max(0.007, 0.5 * max(0.0, -mvPosition.z) / uPx);
          gl_Position = projectionMatrix * mvPosition;`);
    };
    rope.customProgramCacheKey = () => 'tow-rope';
    // exhaust puffs as the power comes on
    const pg = new THREE.BufferGeometry(), pp = new THREE.BufferAttribute(new Float32Array(NP * 3), 3), pc = new THREE.BufferAttribute(new Float32Array(NP * 4), 4);
    pp.setUsage(THREE.DynamicDrawUsage); pc.setUsage(THREE.DynamicDrawUsage); pg.setAttribute('position', pp); pg.setAttribute('color', pc);
    const M = 32, sd = new Uint8Array(M * M * 4); for (let i = 0; i < M * M; i++) { const r = Math.hypot((i % M + 0.5) / M * 2 - 1, (Math.floor(i / M) + 0.5) / M * 2 - 1); sd.fill(255, i * 4, i * 4 + 3); sd[i * 4 + 3] = 255 * Math.pow(Math.max(0, 1 - r), 1.6); }
    const st = new THREE.DataTexture(sd, M, M); st.magFilter = st.minFilter = THREE.LinearFilter; st.needsUpdate = true;
    const puff = new THREE.PointsMaterial({ map: st, size: 1.1, transparent: true, depthWrite: false, vertexColors: true });

    const root = new THREE.Group(), mk = () => { const g = new THREE.Group(), b = new THREE.Mesh(body, paint), c = new THREE.Mesh(cg, glass); b.castShadow = true; b.receiveShadow = true; c.renderOrder = 2; g.add(b, c); return g; };
    const plane = mk(), discM = new THREE.Mesh(new THREE.CircleGeometry(0.98, 32), disc), lightM = new THREE.Points(lg, lights);
    discM.position.set(0, -0.05, 2.56); discM.renderOrder = 3; lightM.renderOrder = 4; plane.add(discM, lightM);
    plane.rotation.order = 'YXZ';
    const ropeM = new THREE.Mesh(rg, rope), puffM = new THREE.Points(pg, puff); ropeM.frustumCulled = puffM.frustumCulled = false; puffM.renderOrder = 3;
    root.add(plane, ropeM, puffM); root.visible = false; scene.add(root);
    return K = { root, plane, discM, lightM, ropeM, puffM, paint, glass, disc, lights, ropeU, mk, rope };
  }

  // ==========================================================================
  // flying it
  // ==========================================================================
  const T = { on: false, home: '', x: 0, y: 0, z: 0, v: 0, vy: 0, th: 0, bank: 0, pitch: C.PITCH0, roll: 0, y0: 0, thr: 0, air: 0, hx: 0, hz: 0, hh: 0, mode: 'park', wantTh: 0, wantVy: 0, bankMax: C.BANK, prop: 0, wheel: 0, age: 0, bump: 0 };
  // trail: ring buffer of tug states every DS metres of path
  const DS = 0.5, NT = 256, tr = new Float64Array(NT * 5); let arc = 0, head = 0, since = 0;   // arc = path length at sample `head`
  const TH = new Float64Array(5);
  function trailReset(x, y, z, th) { arc = 0; since = 0; head = 0; const sx = Math.sin(th), cz = Math.cos(th); for (let i = 0; i < NT; i++) { const s = -((head - i + NT) % NT) * DS, o = i * 5; tr[o] = x + sx * s; tr[o + 1] = y; tr[o + 2] = z + cz * s; tr[o + 3] = th; tr[o + 4] = 0; } }
  function trailPush(x, y, z, th, bank, step) {
    since += step;
    while (since >= DS) {
      since -= DS; const f = step > 1e-9 ? clamp(1 - since / step, 0, 1) : 1, p = T;
      head = (head + 1) % NT; arc += DS; const o = head * 5;
      tr[o] = mix(p.px, x, f); tr[o + 1] = mix(p.py, y, f); tr[o + 2] = mix(p.pz, z, f); tr[o + 3] = p.pth + wrap(th - p.pth) * f; tr[o + 4] = mix(p.pb, bank, f);
    }
  }
  // state `back` metres behind the tug, along its path → TH
  function trailAt(back) {
    if (back < since) { const f = since > 1e-6 ? back / since : 0, o = head * 5; TH[0] = mix(T.x, tr[o], f); TH[1] = mix(T.y, tr[o + 1], f); TH[2] = mix(T.z, tr[o + 2], f); TH[3] = T.th + wrap(tr[o + 3] - T.th) * f; TH[4] = mix(T.bank, tr[o + 4], f); return; }
    const q = clamp((back - since) / DS, 0, NT - 2.001), i = Math.floor(q), f = q - i, a = ((head - i + NT) % NT) * 5, b = ((head - i - 1 + NT) % NT) * 5;
    for (let k = 0; k < 5; k++) TH[k] = tr[a + k] + (k === 3 ? wrap(tr[b + k] - tr[a + k]) : tr[b + k] - tr[a + k]) * f;
  }
  const gnd = (x, z) => Math.max(0, world.height(x, z));

  // ---- route planning: thirteen headings, one tried per step, best one flown
  const FAN = [0, 0.22, -0.22, 0.45, -0.45, 0.75, -0.75, 1.1, -1.1, 1.6, -1.6, 2.3, -2.3], P = { i: 0, best: 1e18, bestTh: 0, bestLow: 0, bestVy: 0, goal: 0, th: null, caps: new Float64Array(120), nc: 0 };
  let tgt = null;                                  // the thermal we are being taken to
  function goalHeading(L) {
    const agl = T.y - T.y0, left = Math.max(0, (L.top - agl) / C.CLIMB);
    if (agl > 80 && left > 5) {                    // keep looking: they stream in as we go
      let best = 0.30, pick = null; const reach = left * C.V;
      for (const t of air.thermals.values()) {
        if (!t) continue;
        const dx = t.x - T.x, dz = t.z - T.z, d = Math.hypot(dx, dz), off = Math.abs(wrap(Math.atan2(dx, dz) - T.th));
        if (dz < 100 || off > 1.1 || Math.abs(t.x - world.riverCenter(t.z)) > 700) continue;
        const glide = clamp((T.y0 + L.top - (t.top - 60)) * 8, 60, 700);                 // let go here, arrive below its top
        const sc = t.strength / 14 - off * 0.35 - Math.abs(d - reach - glide) / 1100 + (t === tgt ? 0.18 : 0);
        if (sc > best) { best = sc; pick = t; }
      }
      tgt = pick;
    }
    let g;
    if (tgt) g = Math.atan2(tgt.x - T.x, tgt.z - T.z);
    else g = clamp(Math.atan2(world.riverCenter(T.z + 450) - T.x, 450), -1.0, 1.0);
    if (left < 14) g = clamp(g, -0.55, 0.55);
    if (L && L.wave > 0) g = T.th;
    return g;
  }
  function plan(L) {
    if (P.i === 0) {
      P.goal = goalHeading(L); P.best = 1e18; P.nc = 0;
      for (const c of CLOUDS.caps) { const x = c.x - CLOUDS.ox, z = c.z - CLOUDS.oz; if (P.nc < 24 && Math.hypot(x - T.x, z - T.z) < 800) { const o = P.nc++ * 5; P.caps[o] = x; P.caps[o + 1] = z; P.caps[o + 2] = c.half * 0.9 + 10; P.caps[o + 3] = c.y - 14; P.caps[o + 4] = c.y + c.h; } }
    }
    const off = FAN[P.i], th = P.goal + off, rate = 9.8 * Math.tan(C.BANK) / C.V;
    let x = T.x, z = T.z, h = T.th, pen = 0, low = 1e9, need = 0, turn = Math.sign(wrap(th - h)) || 1;
    for (let k = 1; k <= 18; k++) {                // 1.25 s hops: 22 s, 650 m
      const w = wrap(th - h); h += clamp(w, -rate * 1.25, rate * 1.25);
      x += Math.sin(h) * C.V * 1.25; z += Math.cos(h) * C.V * 1.25;
      const g = gnd(x, z), t = k * 1.25, y = T.y + Math.min(6.6 * t, Math.max(8, L.top + 20 - (T.y - T.y0))), c = y - g;
      const short = 68 - c; if (short > 0) pen += short * short * (1.3 - k * 0.04) * (c < 25 ? 6 : 1);
      if (c < low) low = c;
      for (let i = 0; i < P.nc; i++) { const o = i * 5; if (y > P.caps[o + 3] && y < P.caps[o + 4] && Math.hypot(P.caps[o] - x, P.caps[o + 1] - z) < P.caps[o + 2]) pen += 260; }   // round the clouds, not through them
      need = Math.max(need, (g + 66 - T.y) / t);   // climb rate that would clear this point comfortably
    }
    const sc = pen + 1100 * Math.abs(off) + 500 * Math.abs(wrap(th - T.th)) + (P.th === null ? 0 : 900 * Math.abs(wrap(th - P.th)));
    if (sc < P.best) { P.best = sc; P.bestTh = th; P.bestLow = low; P.bestVy = need; }
    if (++P.i === FAN.length) {
      P.i = 0; P.th = P.bestTh; T.wantTh = P.th; T.bankMax = P.bestLow < 30 ? C.BANK_MAX : C.BANK;
      T.wantVy = clamp(P.bestVy, C.CLIMB, C.CLIMB_MAX);
      T.level = clamp(P.bestVy, 1.2, C.CLIMB_MAX);
    }
  }

  // trees and rising ground off the end of the strip decide how hard the first climb is pulled
  const TALL = { pine: 5.9, scotsPine: 7.9, birch: 6.7, broadleaf: 6.2, tower: 21 }, sol = [];
  function departure(L) {
    const dx = L.dx, dz = L.dz, sx = T.x + dx * L.run, sz = T.z + dz * L.run; let vy = 6.8;
    const need = (u, top) => { if (u > 40) vy = Math.max(vy, (top + 5 - T.y0) / (u / 27.5 - 0.75)); };
    for (let u = 45; u < 420; u += 15) for (const w of [-12, 0, 12]) need(u, gnd(sx + dx * u + dz * w, sz + dz * u - dx * w) + Math.min(7, u * 0.05) - 4);
    sol.length = 0; world.solids(sx + dx * 200, sz + dz * 200, 210, sol);
    for (const t of sol) { const rx = t.x - sx, rz = t.z - sz, w = Math.abs(rx * dz - rz * dx); if (w < 14) need(rx * dx + rz * dz, t.y + (t.box ? t.top : (TALL[t.kind] || 8) * t.sy)); }
    sol.length = 0; L.vy0 = Math.min(C.CLIMB_MAX, vy);
  }

  function flyTug(L, dt) {
    T.px = T.x; T.py = T.y; T.pz = T.z; T.pth = T.th; T.pb = T.bank;
    if (L.phase === 'ready') { T.thr += (0.06 - T.thr) * 2 * dt; return; }
    if (L.phase === 'slack') {                     // creep forward until the rope lifts off the grass
      T.thr += (0.22 - T.thr) * 3 * dt; T.v = Math.min(2.4, T.v + 1.9 * dt);
    } else if (!T.air) {
      T.thr += (1 - T.thr) * 1.8 * dt;
      T.v += L.a0 * Math.max(0.05, 1 - T.v * T.v / 900) * (0.25 + 0.75 * T.thr) * dt;
      if (T.v >= C.VLO) T.air = 1e-3;
    } else {
      T.air += dt; T.thr += ((L.wave > 0 ? 0.8 : 1) - T.thr) * 2 * dt;
      T.v += clamp(C.V - T.v, -1, 0.9) * dt;
      const agl = T.y - gnd(T.x, T.z);
      if (T.air > 1 && agl > 14) plan(L);
      const vy = L.wave > 0 ? T.level : agl < 45 || T.air < 7 ? Math.max(T.wantVy, L.vy0) : T.wantVy;
      T.vy += clamp((vy - T.vy) * 1.6, -2.6, 3.4) * dt;
      const e = P.th === null || L.wave > 2.2 && T.bankMax <= C.BANK ? 0 : wrap(T.wantTh - T.th), bm = T.bankMax * ss(12, 55, agl);
      const wb = clamp(e * 1.5, -bm, bm); T.bank += clamp((wb - T.bank) * 1.8, -0.42, 0.42) * dt;
      T.th = wrap(T.th + 9.8 * Math.tan(T.bank) / Math.max(20, T.v) * dt);
    }
    const vh = Math.sqrt(Math.max(0, T.v * T.v - T.vy * T.vy));
    T.x += Math.sin(T.th) * vh * dt; T.z += Math.cos(T.th) * vh * dt; T.y += T.vy * dt;
    if (T.air && T.y < gnd(T.x, T.z) + 6 && T.air > 6) T.y = gnd(T.x, T.z) + 6;
    trailPush(T.x, T.y, T.z, T.th, T.bank, T.v * dt);
  }
  // attitude for looks: tail comes up with speed, rocks its wings to wave you off
  function poseTug(L, dt, time) {
    const g = T.air ? 0 : 1, lift = ss(9, 18, T.v);
    let p = g ? mix(C.PITCH0, 0.02, lift) - 0.10 * ss(C.VLO - 3, C.VLO, T.v) : -Math.asin(clamp(T.vy / Math.max(12, T.v), -0.7, 0.7)) - 0.045 - 0.05 * Math.exp(-T.air);
    if (L && T.air) p += clamp(L.oy / 220, -0.05, 0.08);                    // a glider out of line pulls the tail about
    T.pitch += (p - T.pitch) * Math.min(1, 4 * dt);
    let r = T.air ? 0.016 * Math.sin(time * 1.9) + 0.012 * Math.sin(time * 3.1 + 1) : 0;
    if (L && L.wave > 0 && L.wave < 3.4) r += 0.42 * Math.sin(L.wave * 5.6) * ss(0, 0.35, L.wave) * ss(3.4, 2.8, L.wave);
    T.roll += (r - T.roll) * Math.min(1, 9 * dt);
    T.wheel += (T.air ? T.wheelV = (T.wheelV || 0) * (1 - 0.5 * dt) : T.wheelV = T.v / 0.32) * dt;
    const rough = g * ss(1, 12, T.v) * (1 - 0.75 * ss(20, C.VLO, T.v));
    T.bump += ((T.air ? -0.075 : rough * 0.045 * (Math.sin(arc * 1.7 + since * 1.7) + 0.7 * Math.sin((arc + since) * 0.83))) - T.bump) * Math.min(1, 14 * dt);
  }

  // ---- after the rope is gone: hard left, nose down, home the low way round
  let camD = 0, seen = false; const vp = new THREE.Vector3();
  function flyHome(dt) {
    T.px = T.x; T.py = T.y; T.pz = T.z; T.pth = T.th; T.pb = T.bank; T.age += dt;
    const dx = T.hx - T.x, dz = T.hz - T.z, d = Math.hypot(dx, dz);
    let want = T.age < 5.5 ? T.breakTh + 2.2 : d > 330 ? Math.atan2(dx, dz) : T.th + 0.6;
    let e = wrap(want - T.th); if (T.age < 9 && e < -0.4) e += Math.PI * 2;      // never back across the glider's nose
    const wb = clamp(e * 1.6, -0.85, 0.85); T.bank += clamp((wb - T.bank) * 2.4, -1.15, 1.15) * dt;
    T.v += clamp((T.age < 14 ? 41 : 34) - T.v, -1.5, 2.6) * dt; T.thr += (0.42 - T.thr) * 1.2 * dt;
    T.th = wrap(T.th + 9.8 * Math.tan(T.bank) / T.v * dt);
    let up = -1e9; const sx = Math.sin(T.th) * T.v, sz = Math.cos(T.th) * T.v, tr_ = 9.8 * Math.tan(T.bank) / T.v;
    for (const t of LOOK) { const a = tr_ * t * 0.5, c = Math.cos(a), s = Math.sin(a), g = gnd(T.x + (sx * c + sz * s) * t, T.z + (sz * c - sx * s) * t); up = Math.max(up, (g + 55 - T.y) / Math.max(1, t)); }
    const vy = Math.max(up, clamp((T.y0 + 115 - T.y) * 0.25, -10, 4));
    T.vy += clamp((Math.min(vy, 24) - T.vy) * 2, -9, 14) * dt;
    const vh = Math.sqrt(Math.max(60, T.v * T.v - T.vy * T.vy)); T.x += Math.sin(T.th) * vh * dt; T.z += Math.cos(T.th) * vh * dt; T.y = Math.max(T.y + T.vy * dt, gnd(T.x, T.z) + 15);
    trailPush(T.x, T.y, T.z, T.th, T.bank, T.v * dt);
  }
  const LOOK = [0.5, 1.5, 3, 5, 7];

  // ==========================================================================
  // the glider on the rope
  // ==========================================================================
  const E = new THREE.Euler(0, 0, 0, 'YXZ'), qw = new THREE.Quaternion(), hookG = new THREE.Vector3(), hookT = new THREE.Vector3(), prev = new THREE.Vector3(), before = new THREE.Vector3();
  const rope = { mode: 0, slack: 1, t: 0, tension: 0 };    // 0 none, 1 on tow, 2 trailing behind the tug
  const input = () => {
    const kp = ((keys.KeyW || keys.ArrowUp) ? 1 : 0) - ((keys.KeyS || keys.ArrowDown) ? 1 : 0), kr = ((keys.KeyD || keys.ArrowRight) ? 1 : 0) - ((keys.KeyA || keys.ArrowLeft) ? 1 : 0);
    lastPT = clamp(kp + touchPitch, -1, 1); lastRT = clamp(kr + touchRoll, -1, 1);
  };
  const hurry = L => L.phase === 'climb' && L.agl > 25 && !(L.wave > 0) && (keys.ShiftLeft || keys.ShiftRight || touchTuck);
  function tugHook(out) { E.set(T.pitch, T.th, 0); return out.set(...HOOK).applyQuaternion(qw.setFromEuler(E)).add(vp.set(T.x, T.y, T.z)); }

  function arm(L) {
    const k = kit(), s = L.site, c = s.len / 2;
    T.home = mapId + s.k; T.on = true; T.mode = 'tow';
    const x0 = s.x - L.dx * (c - 14), z0 = s.z - L.dz * (c - 14), g0 = C.ROPE + 7.7 - 3;    // three metres of slack to take out
    pos.set(x0, L.gy, z0);
    Object.assign(T, { x: x0 + L.dx * g0, z: z0 + L.dz * g0, y: L.gy - 0.33 + C.REST, v: 0, vy: 0, th: L.heading, bank: 0, pitch: C.PITCH0, roll: 0, thr: 0.06, air: 0, wantTh: L.heading, wantVy: C.CLIMB, level: 1.2, bankMax: C.BANK, hx: s.x, hz: s.z, age: 0, bump: 0, wheelV: 0 });
    T.y0 = T.y; T.px = T.x; T.py = T.y; T.pz = T.z; T.pth = T.th; T.pb = T.bank;
    // lift off with the far fence still ahead, however short the strip
    const run = clamp(s.len - 14 - g0 - 3 - 14, 95, C.RUN); L.run = run; L.vy0 = 6.8; L.a0 = 900 * 1.39 / (2 * run) * 1.04;
    P.i = 0; P.th = null; tgt = null;
    trailReset(T.x, T.y, T.z, T.th);
    L.top = clamp(C.CEIL - L.gy, 220, C.TOP);      // wave-off comes just under the cloud base (330 m), wherever the field stands
    Object.assign(L, { gap: g0, vg: 0, ox: 0, oy: 0, vx: 0, vyo: 0, t: 0, agl: 0, relx: 0, pit: 0, out: 0, over: 0, wave: 0, up: 0, upv: 0, gone: 0 });
    rope.mode = 1; rope.slack = 3; rope.tension = 0; rope.t = 0; rope.d = 0;
    k.root.visible = k.plane.visible = k.ropeM.visible = true; uni.uBlade.value = 1; puffClear();
  }

  function step(L, dt) {
    input();
    if (L.phase === 'ready') { flyTug(L, dt); poseTug(L, dt, 0); vel.set(0, 0, 0); lastAirspeed = 0; aimBasis(); return; }
    const n = hurry(L) ? 3 : 1; before.copy(pos);
    for (let i = 0; i < n && launch === L; i++) sub(L, dt);
    if (n > 1) camPos.addScaledVector(before.sub(pos), -(n - 1) / n);      // the camera keeps its distance in fast forward
  }

  function sub(L, dt) {
    L.t += dt;
    if (L.gone) { level(L, dt); return; }
    flyTug(L, dt); poseTug(L, dt, L.t);
    const px = Math.cos(T.th), pz = -Math.sin(T.th);
    // --- along the rope: it pulls, it never pushes
    vTmp.set(0, -0.20, 3.10).applyQuaternion(quat); hookG.copy(pos).add(vTmp); tugHook(hookT);
    const d = hookG.distanceTo(hookT), rate = clamp((d - (rope.d || d)) / dt, -12, 12); rope.d = d;
    const st = d - C.ROPE; rope.slack = Math.max(0, -st);
    const pull = st > 0 ? clamp(9 * st + 3.5 * rate, 0, 16) : 0; rope.tension += (pull - rope.tension) * Math.min(1, 20 * dt);
    const drag = L.phase === 'climb' ? 0.62 + 9.8 * vel.y / Math.max(12, L.vg) : L.vg > 0.02 ? 0.35 : 0;
    L.vg = Math.max(0, L.vg + (pull - drag) * dt);
    const g0 = L.gap; L.gap = clamp(L.gap + (T.v - L.vg) * dt, C.ROPE - 9, C.ROPE + 14); L.vg = T.v - (L.gap - g0) / dt;
    if (L.phase === 'slack' && st > -0.06) { L.phase = 'roll'; departure(L); }
    if (L.phase === 'roll' && L.vg > 18.5) { L.phase = 'climb'; L.lift = 0; }

    // --- around the slot: the player's part
    const ground = gnd(pos.x, pos.z); L.agl = Math.max(0, pos.y - Math.max(ground, 0) - 0.6);
    const flying = L.phase === 'climb';
    if (flying) L.lift = Math.min(1, L.lift + dt / 2.2);
    const safe = 1 - ss(58, 85, L.agl), free = flying ? ss(2, 14, L.agl) : 0;           // near the ground the slot holds you
    const soft = assist ? 1 : 0.55, ki = Math.max(Math.abs(lastRT), Math.abs(lastPT));
    const kx = (mix(0.46 * soft, 0.19, Math.abs(lastRT)) + 0.75 * safe), ky = (mix(0.50 * soft, 0.20, Math.abs(lastPT)) + 0.85 * safe);
    L.rr = (L.rr || 0) + ((lastRT * 0.52 * free) - (L.rr || 0)) * Math.min(1, 4.5 * dt);         // bank you ask for
    L.pr = (L.pr || 0) + ((lastPT * free) - (L.pr || 0)) * Math.min(1, 5 * dt);
    // prop-wash: right behind and a little below the tug the air is rough
    const wash = free * Math.exp(-((L.ox / 3.2) ** 2) - (((L.oy + 5.5) / 3) ** 2)), t = L.t; L.wash = wash;
    const nx = wash * (2.6 * Math.sin(t * 7.3) + 1.9 * Math.sin(t * 11.9 + 2)), ny = wash * (2.4 * Math.sin(t * 8.7 + 1) + 1.6 * Math.sin(t * 13.1));
    const airy = free * 0.16;
    const axx = -9.8 * Math.tan(L.rr) - kx * L.ox - 1.9 * Math.sqrt(kx) * L.vx + nx + airy * (Math.sin(t * 0.9) + 0.7 * Math.sin(t * 1.7 + 2));
    const ayy = -4.7 * L.pr - ky * L.oy - 1.9 * Math.sqrt(ky) * L.vyo + ny + airy * (Math.sin(t * 1.2 + 1) + 0.6 * Math.sin(t * 2.3));
    L.vx = clamp(L.vx + axx * dt, -13, 13); L.vyo = clamp(L.vyo + ayy * dt, -10, 10);
    L.ox += L.vx * dt; L.oy += L.vyo * dt;

    // --- where that puts us
    trailAt(L.gap);
    prev.copy(pos);
    if (flying) {                                  // ground coming up under a low glider: ease over it before it matters
      const base = L.gy + L.lift * 1.9 + TH[1] - T.y0, gh = Math.max(gnd(pos.x + F.x * 14, pos.z + F.z * 14), gnd(pos.x + F.x * 28, pos.z + F.z * 28)) + 0.6 + L.lift * 1.3;
      L.upv += clamp((Math.max(0, gh - base) - L.up) * 12 - L.upv * 6, -8, 14) * dt; L.up += L.upv * dt;
    }
    const cx = Math.cos(TH[3]), cz = -Math.sin(TH[3]);                                  // +X at that heading = the pilot's left
    const lift = flying ? ss(0, 1, L.lift) * 1.9 : 0, hi = 1.5 * ss(10, 60, TH[1] - T.y0);
    pos.set(TH[0] + cx * L.ox, L.gy + lift + (TH[1] - T.y0) + hi + L.oy + L.up, TH[2] + cz * L.ox);
    const floor = flying ? Math.max(gnd(pos.x, pos.z) + 0.6 + lift * 0.6, L.phase === 'climb' && TH[1] - T.y0 < 1 ? L.gy : 0) : L.gy;
    if (pos.y < floor) { pos.y = floor; if (L.vyo < 0) L.vyo *= 0.8; if (L.oy < 0) L.oy += (floor - pos.y); }
    vel.copy(pos).sub(prev).divideScalar(dt);
    if (L.t < 3 * dt) vel.set(L.dx * L.vg, 0, L.dz * L.vg);
    lastAirspeed = vel.length();
    attitude(L, dt, TH[4], nx, ny);

    // --- out of line?
    L.out = Math.hypot(L.ox / C.LAT, L.oy / (L.oy > 0 ? C.UP : C.DOWN));
    L.over = L.out > 1 && L.agl > 60 ? L.over + dt : Math.max(0, L.over - dt);
    if (L.over > 0.25) { letGo(L, 'ROPE BROKE', true); return; }
    // --- top of the tow: the tug rocks its wings, and a little later lets you go
    if (!L.wave && (pos.y - L.gy >= L.top || L.t > 69.5 && L.agl > 60)) { L.wave = 1e-6; }
    if (L.wave > 0) { L.wave += dt; if (L.wave > 3.8 && Math.abs(T.bank) < 0.16 || L.wave > 6) letGo(L, 'RELEASE'); }
  }

  function attitude(L, dt, tb, nx, ny) {
    const vh = Math.hypot(vel.x, vel.z);
    if (vh > 1.5) {
      const h = Math.atan2(vel.x, vel.z), climb = Math.atan2(vel.y, vh), fl = L.phase === 'climb' ? 1 : 0;
      const b = fl * clamp(tb + clamp(-L.rr * 0.9 - L.vx * 0.012, -0.6, 0.6) + (L.gone ? 0 : nx * 0.03), -0.95, 0.95);
      E.set(-climb - 0.02 * fl + (L.gone ? 0 : L.pr * 0.10 + ny * 0.008), h, -b);
      quat.slerp(qw.setFromEuler(E), Math.min(1, (fl ? 6.5 : 4) * dt)); quat.normalize();
    }
    aimBasis();
  }

  function letGo(L, text, broke) {
    const h = Math.round(pos.y - L.gy);
    L.text = text + '  ·  ' + h + ' m'; L.gone = 1e-6; L.wave = 0;
    rope.mode = 2; rope.t = 0; ropeNew = true; T.mode = 'home'; T.age = 0; T.breakTh = T.th;
    clunk(broke);
    // wings already near level, or the player is flying: hand straight over
    if (Math.abs(R.y) < 0.10 || Math.abs(lastRT) > 0.3) done(L);
  }
  // otherwise a moment to roll out of the tug's turn, then it is all yours
  function level(L, dt) {
    L.gone += dt;
    const sp = vel.length(), b = Math.asin(clamp(-R.y, -1, 1)) * -1;                    // left bank positive
    const h = Math.atan2(vel.x, vel.z) + 9.8 * Math.tan(b) / Math.max(20, sp) * dt, climb = Math.asin(clamp(vel.y / Math.max(1, sp), -1, 1)) * (1 - 0.5 * dt);
    vel.set(Math.sin(h) * Math.cos(climb) * sp, Math.sin(climb) * sp, Math.cos(h) * Math.cos(climb) * sp);
    pos.addScaledVector(vel, dt); const f = gnd(pos.x, pos.z) + 3; if (pos.y < f) pos.y = f;
    L.rr *= 1 - 5 * dt; L.vx *= 1 - 5 * dt; L.pr *= 1 - 5 * dt; L.wb = (L.wb === undefined ? b : L.wb); L.wb -= clamp(L.wb, -0.9 * dt, 0.9 * dt);
    attitude(L, dt, L.wb, 0, 0); lastAirspeed = sp;
    if (Math.abs(R.y) < 0.09 || L.gone > 1.0 || Math.abs(lastRT) > 0.3 || Math.abs(lastPT) > 0.5) done(L);
  }
  function done(L) { freeFlight(L.text); }

  function key(L) {
    if (L.phase === 'ready') { L.phase = 'slack'; L.t = 0; playWhump(0.12); }
    else if (!L.gone && L.phase === 'climb' && L.agl > C.FREE) letGo(L, L.wave > 0 ? 'RELEASE' : 'RELEASED');
  }
  function hud(L) {
    if (L.phase === 'ready') return 'AEROTOW · ' + (IS_TOUCH ? 'tap LAUNCH' : 'press SPACE');
    if (L.phase === 'slack') return 'TAKING UP SLACK';
    if (L.phase === 'roll') return 'ALL OUT · wings level';
    const h = Math.round(pos.y - L.gy);
    if (L.gone) return 'RELEASED · ' + h + ' m';
    if (L.out > 0.5) return 'BACK IN LINE' + (L.ox > 9 ? ' →' : L.ox < -9 ? ' ←' : L.oy > 6 ? ' ↓' : L.oy < -5 ? ' ↑' : '');
    if (L.wave > 0) return 'TUG WAVES YOU OFF · ' + (IS_TOUCH ? 'tap RELEASE' : 'SPACE releases');
    if (L.agl <= C.FREE) return 'ON TOW · follow the tug · ' + h + ' m';
    if (L.wash > 0.45) return 'PROP WASH · ease up a little';
    return 'RELEASE when you like · ' + h + ' m' + (hurry(L) ? ' · ×3' : IS_TOUCH ? ' · hold TUCK to hurry' : ' · hold SHIFT to hurry');
  }

  // ==========================================================================
  // looks and sound, once a frame
  // ==========================================================================
  const parked = [];
  let lastT = -1, discA = 0;
  function tick(_dt, L) {
    // real seconds, so a 144 Hz screen does not hurry the tug home
    const now = ATMO.uniforms.uTime.value; let dt = lastT < 0 ? 0 : now - lastT; lastT = now; if (dt < 0 || dt > 0.1) dt = dt < 0 ? 0 : 0.1;
    for (const p of parked) {
      if (T.on && T.home === p.key) p.g.visible = false;
      else if (!p.g.visible) { const m = p.o; vp.setFromMatrixPosition(m.matrixWorld).project(camera); if (!m.parent || vp.z > 1 || Math.abs(vp.x) > 1.2 || Math.abs(vp.y) > 1.2 || camera.position.distanceTo(vp.setFromMatrixPosition(m.matrixWorld)) > 700) p.g.visible = true; }
    }
    if (K && K.paint.envMap !== AIRFRAME.paint.envMap) K.paint.envMap = K.glass.envMap = AIRFRAME.paint.envMap;
    if (!T.on) return;
    const k = K;
    if (!L) {
      if (T.mode !== 'home') { clear(); return; }
      flyHome(dt); poseTug(null, dt, T.age); rope.t += dt;
      camD = Math.hypot(T.x - camera.position.x, T.y - camera.position.y, T.z - camera.position.z);
      vp.set(T.x, T.y, T.z).project(camera); seen = vp.z < 1 && Math.abs(vp.x) < 1.15 && Math.abs(vp.y) < 1.2;
      // gone only when nobody can see it go: off the screen, or a speck in the haze
      if ((!seen && camD > 260 && T.age > 8) || camD > 2300) { clear(); return; }
    } else if (L.gone) rope.t += dt;
    const pl = k.plane, a = uni.uAng.value, fast = ss(0.10, 0.34, T.thr);
    pl.position.set(T.x, T.y + (T.air ? 0 : T.bump * 0.6), T.z); pl.rotation.set(T.pitch, T.th, -T.bank - T.roll);
    pl.scale.setScalar(T.mode === 'home' ? 1 - ss(1700, 2300, camD) : 1);
    // on the ground the tail sits low: pivot about the main wheels
    if (!T.air) { const q = T.pitch; pl.position.y += 0.78 * Math.sin(q) + (Math.cos(q) - 1) * 1.62; }
    a[6] = (a[6] + mix(23, 71, fast) * dt) % 6.28318; a[5] = T.wheel % 6.28318;
    const turn = clamp((T.bankP === undefined ? 0 : T.bank + T.roll - T.bankP) / Math.max(dt, 0.004), -1.5, 1.5); T.bankP = T.bank + T.roll;
    a[1] += (turn * 0.26 - a[1]) * 0.2; a[2] += (-turn * 0.26 - a[2]) * 0.2;            // +X aileron rises to roll left
    a[3] += (((T.air ? 0.05 : mix(0.30, -0.06, ss(5, 15, T.v))) - T.vy * 0.004) - a[3]) * 0.12;
    a[4] += ((-T.bank * 0.35 - turn * 0.10 + (T.air ? 0 : 0.05 * Math.sin((arc + since) * 0.21) * ss(3, 12, T.v))) - a[4]) * 0.15;
    uni.uGear.value = T.bump; uni.uBlade.value = 1 - ss(0.35, 0.9, fast) * 0.999;
    discA = 0.12 + 0.88 * fast; k.disc.opacity = discA; k.discM.rotation.z = a[6] * 0.37;
    const px = renderer.domElement.height * 0.5 * camera.projectionMatrix.elements[5]; k.lights.uniforms.uPx.value = px; k.ropeU.uPx.value = px;
    const f = now % 1.25; k.lights.uniforms.uS.value = f < 0.06 || (f > 0.16 && f < 0.22) ? 1 : 0;
    drawRope(L, dt); puffs(dt); engine(L);
  }

  // the rope let go: a chain pinned to the tug. It slides easily along its own length and hardly at all
  // sideways, so it falls, streams out behind and follows the turn; the tug winds it in as it goes.
  const rn = new Float64Array(NRP * 3), rv = new Float64Array(NRP * 3); let ropeNew = false;
  function ropeSim(dt) {
    if (ropeNew) {                                 // start exactly where the taut rope was drawn, moving with the two aircraft
      ropeNew = false; const p = K.ropeM.geometry.attributes.position.array, m = K.ropeM.position;
      for (let i = 0; i < NRP; i++) { const o = i * 3; rn[o] = p[i * 6] + m.x; rn[o + 1] = p[i * 6 + 1] + m.y; rn[o + 2] = p[i * 6 + 2] + m.z; rv[o] = Math.sin(T.th) * T.v; rv[o + 1] = T.vy; rv[o + 2] = Math.cos(T.th) * T.v; }
    }
    const seg = C.ROPE / (NRP - 1) * (1 - 0.88 * ss(1.5, 9, rope.t)), n = 3, h = dt / n;
    if (h <= 0) return;
    const ax = (hookT.x - rn[0]) / n, ay = (hookT.y - rn[1]) / n, az = (hookT.z - rn[2]) / n;
    for (let q = 0; q < n; q++) {
      rn[0] += ax; rn[1] += ay; rn[2] += az;
      for (let i = 1; i < NRP; i++) {
        const o = i * 3, b = o - 3; let tx = rn[b] - rn[o], ty = rn[b + 1] - rn[o + 1], tz = rn[b + 2] - rn[o + 2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
        const a = rv[o] * tx + rv[o + 1] * ty + rv[o + 2] * tz, nx = rv[o] - a * tx, ny = rv[o + 1] - a * ty, nz = rv[o + 2] - a * tz;
        const kn = Math.min(0.6, 0.22 * Math.hypot(nx, ny, nz) * h), ka = Math.min(0.5, 0.010 * Math.abs(a) * h);      // broadside drag, skin drag
        let x = rn[o] + (rv[o] - nx * kn - a * tx * ka) * h, y = rn[o + 1] + (rv[o + 1] - ny * kn - a * ty * ka - 9.8 * h) * h, z = rn[o + 2] + (rv[o + 2] - nz * kn - a * tz * ka) * h;
        const dx = x - rn[b], dy = y - rn[b + 1], dz = z - rn[b + 2], d = Math.hypot(dx, dy, dz);
        if (d > seg) { const f = seg / d; x = rn[b] + dx * f; y = rn[b + 1] + dy * f; z = rn[b + 2] + dz * f; }
        rv[o] = clamp((x - rn[o]) / h, -90, 90); rv[o + 1] = clamp((y - rn[o + 1]) / h, -90, 90); rv[o + 2] = clamp((z - rn[o + 2]) / h, -90, 90);
        rn[o] = x; rn[o + 1] = y; rn[o + 2] = z;
      }
    }
  }

  function drawRope(L, dt) {
    const k = K, m = k.ropeM; if (!rope.mode) { m.visible = false; return; }
    m.visible = true; tugHook(hookT);
    if (T.roll || T.bank) { E.set(T.pitch, T.th, -T.bank - T.roll); hookT.set(...HOOK).applyQuaternion(qw.setFromEuler(E)); hookT.x += T.x; hookT.y += T.y; hookT.z += T.z; }
    if (!T.air) hookT.y += 0.78 * Math.sin(T.pitch);
    if (rope.mode === 2) ropeSim(dt);
    m.position.set(T.x, T.y, T.z);
    const p = m.geometry.attributes.position.array, q = m.geometry.attributes.aT.array;
    if (rope.mode === 1) hookG.set(0, -0.20, 3.10).applyQuaternion(quat).add(pos);
    const ex = hookG.x, ey = hookG.y, ez = hookG.z, dx = ex - hookT.x, dy = ey - hookT.y, dz = ez - hookT.z, d = Math.hypot(dx, dy, dz) || 1;
    const sl = Math.max(0, C.ROPE - d), sag = Math.min(9, Math.sqrt(3 / 8 * d * sl)) + 0.16 + 0.5 / (1 + rope.tension);
    const low = T.y - T.y0 < 25, y0 = T.y0 - C.REST + 0.05;
    for (let i = 0; i < NRP; i++) {
      const t = i / (NRP - 1), s4 = 4 * t * (1 - t);
      let x = hookT.x + dx * t, y = hookT.y + dy * t - sag * s4, z = hookT.z + dz * t;
      if (rope.mode === 1) {
        if (low && y < y0) { y = y0; const w = Math.min(0.55, sl * 0.2) * Math.sin(t * 17) * s4; x += Math.cos(T.th) * w; z -= Math.sin(T.th) * w; }   // slack lies in a lazy S on the grass
      } else { const j = i * 3; x = rn[j]; y = rn[j + 1]; z = rn[j + 2]; }
      const o = i * 6; p[o] = p[o + 3] = x - T.x; p[o + 1] = p[o + 4] = y - T.y; p[o + 2] = p[o + 5] = z - T.z;
    }
    for (let i = 0; i < NRP; i++) { const a = Math.max(0, i - 1) * 6, c = Math.min(NRP - 1, i + 1) * 6, o = i * 6; for (let e = 0; e < 3; e++) q[o + e] = q[o + 3 + e] = p[c + e] - p[a + e]; }
    m.geometry.attributes.position.needsUpdate = m.geometry.attributes.aT.needsUpdate = true;
  }

  // exhaust
  const pv = new Float32Array(NP * 5); let pn = 0, pAcc = 0, pLive = 0;                  // vx vy vz age life
  function puffClear() { if (!K) return; pv.fill(0); pLive = 0; K.puffM.geometry.attributes.color.array.fill(0); K.puffM.geometry.attributes.color.needsUpdate = true; K.puffM.visible = true; }
  function puffs(dt) {
    const P_ = K.puffM.geometry.attributes.position, c = K.puffM.geometry.attributes.color, m = K.puffM; m.position.set(0, 0, 0);
    const rate = T.air || T.mode === 'home' ? 0 : T.v < 0.1 ? 4 : 16 * (1 - ss(8, 22, T.v));
    pAcc += rate * dt;
    if (pAcc >= 1) {
      pAcc -= 1; const s = pn & 1 ? 1 : -1, i = pn++ % NP, sh = Math.sin(T.th), ch = Math.cos(T.th), o = i * 5, u = (pn * 0.618) % 1;
      m.userData.x = m.userData.x === undefined ? T.x : m.userData.x;
      P_.array[i * 3] = T.x + sh * 1.1 + ch * s * 0.33; P_.array[i * 3 + 1] = T.y - 0.75; P_.array[i * 3 + 2] = T.z + ch * 1.1 - sh * s * 0.33;
      const back = 3 + 9 * T.thr; pv[o] = sh * (T.v - back) + ch * s * (0.5 + u); pv[o + 1] = 0.1 + 0.5 * u; pv[o + 2] = ch * (T.v - back) - sh * s * (0.5 + u); pv[o + 3] = 1e-3; pv[o + 4] = 0.7 + 0.6 * u; pLive = 1.5;
    }
    if (pLive <= 0) { m.visible = false; return; }
    m.visible = true; pLive -= dt;
    for (let i = 0; i < NP; i++) {
      const o = i * 5; if (!pv[o + 3]) { c.array[i * 4 + 3] = 0; continue; }
      pv[o + 3] += dt; const f = pv[o + 3] / pv[o + 4]; if (f >= 1) { pv[o + 3] = 0; c.array[i * 4 + 3] = 0; continue; }
      for (let e = 0; e < 3; e++) { P_.array[i * 3 + e] += pv[o + e] * dt; pv[o + e] *= 1 - 1.3 * dt; }
      const g = 0.36; c.array[i * 4] = g; c.array[i * 4 + 1] = g * 1.02; c.array[i * 4 + 2] = g * 1.08; c.array[i * 4 + 3] = 0.20 * (1 - f) * Math.min(1, f * 8);
    }
    P_.needsUpdate = c.needsUpdate = true;
  }

  // engine: firing note, its octave below, propeller blade note, and a band of noise. If the ticks stop
  // (menu, tab gone) every gain is already scheduled to die away.
  let S = null;
  function sound() {
    if (S || !actx || !masterGain) return S;
    const o = (type, det) => { const q = actx.createOscillator(); q.type = type; q.detune.value = det; q.start(); return q; }, g = v => { const q = actx.createGain(); q.gain.value = v; return q; };
    S = { a: o('sawtooth', 0), b: o('sawtooth', 9), c: o('triangle', 0), out: g(0), lp: actx.createBiquadFilter(), n: actx.createBufferSource(), nf: actx.createBiquadFilter(), ng: g(0.5) };
    S.lp.type = 'lowpass'; S.lp.Q.value = 0.8; S.nf.type = 'bandpass'; S.nf.Q.value = 0.9; S.n.buffer = noiseBuf; S.n.loop = true; S.n.start();
    const ga = g(0.42), gb = g(0.30), gc = g(0.75); S.a.connect(ga).connect(S.lp); S.b.connect(gb).connect(S.lp); S.c.connect(gc).connect(S.lp); S.n.connect(S.nf).connect(S.ng).connect(S.lp); S.lp.connect(S.out).connect(masterGain);
    return S;
  }
  let sd0 = 0, dop = 1, sT = 0;
  function engine(L) {
    const s = sound(); if (!s) return;
    const t = actx.currentTime, d = Math.max(6, Math.hypot(T.x - camera.position.x, T.y - camera.position.y, T.z - camera.position.z));
    if (t > sT + 0.005) { const r = clamp((d - sd0) / (t - sT), -80, 80); dop += (340 / (340 + r) - dop) * 0.12; sd0 = d; sT = t; }
    const rpm = mix(720, 2650, Math.pow(T.thr, 0.7)), f = rpm / 20 * dop * (1 + 0.006 * Math.sin(t * 3.1));
    const set = (p, v, k = 0.06) => p.setTargetAtTime(v, t, k);
    set(s.a.frequency, f); set(s.b.frequency, f * 0.5); set(s.c.frequency, rpm / 20 * dop * 0.998);
    set(s.lp.frequency, clamp((380 + 1500 * T.thr) * Math.pow(55 / Math.max(55, d), 0.45), 160, 3000)); set(s.nf.frequency, 260 + 520 * T.thr); set(s.ng.gain, 0.25 + 0.5 * T.thr);
    const v = (0.045 + 0.085 * T.thr) * Math.min(1.3, Math.pow(50 / Math.max(28, d), 1.15)) * (cockpit ? 0.7 : 1);
    s.out.gain.cancelScheduledValues(t); s.out.gain.setTargetAtTime(v, t, 0.08); s.out.gain.setTargetAtTime(0, t + 0.35, 0.10);
  }
  function hush() { if (S && actx) { const t = actx.currentTime; S.out.gain.cancelScheduledValues(t); S.out.gain.setTargetAtTime(0, t, 0.05); } }
  function clunk(broke) {
    if (!actx || !masterGain) return;
    const t = actx.currentTime;
    for (const [f, v, w, q] of broke ? [[2100, 0.5, 0.10, 0.8], [240, 0.35, 0.16, 1.2]] : [[1250, 0.28, 0.045, 3], [310, 0.40, 0.11, 2]]) {
      const n = actx.createBufferSource(), b = actx.createBiquadFilter(), g = actx.createGain(); n.buffer = noiseBuf; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q;
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + w); n.connect(b).connect(g).connect(masterGain); n.start(t, 0.3); n.stop(t + w + 0.02);
    }
  }

  function clear() { T.on = false; T.mode = 'park'; T.home = ''; rope.mode = 0; tgt = null; lastT = -1; T.bankP = undefined; uni.uAng.value.fill(0); uni.uAng.value[6] = 0.5; uni.uGear.value = 0; uni.uBlade.value = 1; if (K) { K.root.visible = false; puffClear(); } hush(); }
  function rebase(dx, dz) {
    T.x -= dx; T.z -= dz; T.px -= dx; T.pz -= dz; T.hx -= dx; T.hz -= dz; hookG.x -= dx; hookG.z -= dz; prev.x -= dx; prev.z -= dz;
    for (let i = 0; i < NRP * 3; i += 3) { rn[i] -= dx; rn[i + 2] -= dz; }
    for (let i = 0; i < NT; i++) { tr[i * 5] -= dx; tr[i * 5 + 2] -= dz; }
    if (K) { const a = K.puffM.geometry.attributes.position.array; for (let i = 0; i < NP; i++) { a[i * 3] -= dx; a[i * 3 + 2] -= dz; } }
  }
  // the same machine, chocked beside the launch end when nobody is being towed
  function scenery(site) {
    const k = kit(), o = new THREE.Group(), g = k.mk(); g.rotation.order = 'YXZ';
    g.position.set(-(site.wid / 2 + 9), C.REST + 0.02 + 0.78 * Math.sin(C.PITCH0) + (Math.cos(C.PITCH0) - 1) * C.REST, -site.len / 2 + 18); g.rotation.set(C.PITCH0, 0.55, 0);
    o.add(g); parked.push({ key: site.map + site.k, g, o: g }); if (!T.on) { uni.uAng.value[6] = 0.5; }
    return o;
  }
  return { arm, key, step, hud, button: L => (L.phase === 'ready' ? 'LAUNCH' : !L.gone && L.phase === 'climb' && L.agl > C.FREE ? 'RELEASE' : ''), scenery, tick, rebase, clear,
    dbg: { T, C, rope, P, get kit() { return kit(); }, get target() { return tgt; }, get sound() { return S; }, get seen() { return seen; }, parked, gnd } };
})();
LAUNCHERS.tow = TOW;

