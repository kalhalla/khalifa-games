// ============================================================ TRACKS
// A track is one closed road built from straights and arcs, and it crosses itself. Position is arc length s, so a crossing is never ambiguous.
// segs: [length] is a straight, [radius, turn] an arc, turn in right angles, positive to the right. Both tracks start on a crossing, heading north-east.
const HW = 7, WALL = 10, Q = Math.SQRT1_2, G = 14, FIELD = 20;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, angd = a => Math.atan2(Math.sin(a), Math.cos(a)), $ = id => document.getElementById(id);
const TRACKS = [
  { name: 'FIGURE OF 8', tag: 'Noon. One crossing.', say: 'Six laps, twelve crossings', laps: 6, price: 0, x: 0, segs: [[35.355], [35.355, 3], [70.711], [35.355, -3], [35.355]], grid: [0, 1], map: 1.5, orbit: [50, 25], ground: [190, 137, 1.27],
    stands: [[0, -39, 0, 34], [0, 39, Math.PI, 34], [-101, 0, Math.PI / 2, 40], [101, 0, -Math.PI / 2, 40]], boards: [[0, -52, 0, 0], [0, 52, Math.PI, 0], [-112, 0, Math.PI / 2, 1], [112, 0, -Math.PI / 2, 2]] },
  // A tight loop, a wide loop and a fast middle: two crossings, each met twice a lap
  { name: 'DOUBLE CROSS', tag: 'Night. Two crossings.', say: 'Four laps, sixteen crossings', laps: 4, price: 1000, night: 1, x: -67.5, segs: [[30], [45, 1], [70], [40, -3], [70], [45, 1], [58], [28, -3], [28]], grid: [1, 2], map: .95, orbit: [74, 34], ground: [340, 190, 1.7],
    stands: [[-67.5, -39, 0, 34], [-67.5, 39, Math.PI, 34], [38.5, -39, 0, 34], [38.5, 39, Math.PI, 34], [-14.5, -51, 0, 30], [-14.5, 51, Math.PI, 30], [-152, 0, Math.PI / 2, 40], [152, 0, -Math.PI / 2, 40]], boards: [[-14.5, -65, 0, 0], [-14.5, 65, Math.PI, 0], [-164, 0, Math.PI / 2, 1], [164, 0, -Math.PI / 2, 2]],
    lamps: [[-110, -42], [-110, 42], [-40, -50], [-40, 50], [12, -50], [12, 50], [70, -54], [70, 54], [-107, 0], [95, 0]] } ];
let TK = null, LEN = 1, LAPS = 6, SAMP = [], PASS = [];
for (const t of TRACKS) {
  let x = t.x, z = 0, h = -Math.PI / 4, s = 0; t.road = []; t.pass = []; const X = [];
  for (const [a, turn] of t.segs) {
    const g = { s, x, z, h, len: turn ? a * Math.abs(turn) * Math.PI / 2 : a, R: turn ? a : 0, k: Math.sign(turn || 0) }; t.road.push(g); s += g.len;
    if (turn) { g.cx = x - Math.sin(h) * a * g.k; g.cz = z + Math.cos(h) * a * g.k; h += turn * Math.PI / 2; x = g.cx + Math.sin(h) * a * g.k; z = g.cz - Math.cos(h) * a * g.k; } else { x += Math.cos(h) * a; z += Math.sin(h) * a; }
  }
  t.len = s; t.samp = []; for (let q = 0; q < s; q += 1.5) t.samp.push(along(t, q));
  // where the road meets itself: two stretches pass each point, and each has its own take-off ramp, on the side away from the cross traffic
  const st = t.samp.map((p, i) => [p, i * 1.5]); for (let i = 0; i < st.length; i++) for (let j = i + 20; j < st.length; j++) { const d = Math.hypot(st[i][0].x - st[j][0].x, st[i][0].z - st[j][0].z); if (d < 1.6 && st.length - j + i > 20 && Math.abs(st[i][0].dx * st[j][0].dx + st[i][0].dz * st[j][0].dz) < .3 && !X.some(q => Math.hypot(q.x - st[i][0].x, q.z - st[i][0].z) < 9)) { const a = st[i][0], b = st[j][0], f = ((b.x - a.x) * b.dz - (b.z - a.z) * b.dx) / (a.dx * b.dz - a.dz * b.dx); const x = a.x + a.dx * f, z = a.z + a.dz * f; X.push({ x, z, at: [(st[i][1] + f + s) % s, (st[j][1] + (x - b.x) * b.dx + (z - b.z) * b.dz + s) % s] }); } }
  t.X = X; X.forEach((q, n) => q.at.forEach(v => t.pass.push({ s: s - v < .01 ? 0 : v, x: q.x, z: q.z, n }))); t.pass.sort((a, b) => a.s - b.s);
  t.pass.forEach((p, i) => { const m = t.pass.findIndex((o, j) => j !== i && o.n === p.n), a = along(t, p.s), b = along(t, t.pass[m].s); p.mate = m; p.dx = a.dx; p.dz = a.dz; p.thr = -b.dx * -a.dz - b.dz * a.dx > 0 ? 1 : -1; p.side = -p.thr; });   // thr 1: they come from the right
}
function along(t, s) { let g = t.road[0]; for (const q of t.road) if (s >= q.s) g = q; else break; const d = s - g.s; if (!g.R) { const c = Math.cos(g.h), n = Math.sin(g.h); return { x: g.x + c * d, z: g.z + n * d, dx: c, dz: n, k: 0 }; } const h = g.h + g.k * d / g.R, c = Math.cos(h), n = Math.sin(h); return { x: g.cx + n * g.R * g.k, z: g.cz - c * g.R * g.k, dx: c, dz: n, k: g.k / g.R }; }
const wrapS = s => ((s % LEN) + LEN) % LEN, at = s => along(TK, wrapS(s));
const pt = (s, d) => { const p = at(s); return { x: p.x - p.dz * d, z: p.z + p.dx * d, h: Math.atan2(p.dz, p.dx) }; };   // d > 0 is right
function nearestCentre(x, z) { let b = 1e9, q = null; for (const p of SAMP) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < b) { b = d; q = p; } } return { d: Math.sqrt(b), p: q }; }
function inside(x, z) { let c = false; for (let i = 0, j = SAMP.length - 1; i < SAMP.length; j = i++) { const a = SAMP[i], b = SAMP[j]; if (a.z > z !== b.z > z && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) c = !c; } return c; }
// The crossing that matters now: distance to it (negative once past, down to -40) and which stretch we are on
const toCross = s => { let m = 1e9; for (const p of PASS) m = Math.min(m, wrapS(p.s - s + 40)); return m - 40; };
const whichCross = s => { let m = 1e9, n = 0; PASS.forEach((p, i) => { const d = wrapS(p.s - s + 40); if (d < m) { m = d; n = i; } }); return n; };
const fromX = (x, z) => { let m = 1e9; for (const q of TK.X) m = Math.min(m, Math.hypot(x - q.x, z - q.z)); return m; };
function bendAt(s) { s = wrapS(s); let i = TK.road.length - 1; while (TK.road[i].s > s) i--; const g = TK.road[i]; if (g.R) return { d: 0, R: g.R, k: g.k }; let d = g.s + g.len - s; for (let n = 1; n < 4; n++) { const q = TK.road[(i + n) % TK.road.length]; if (q.R) return { d, R: q.R, k: q.k }; d += q.len; } return { d, R: 99, k: 1 }; }
const RAMP = { a: -17, b: -11, h: 1.9, d0: 1.0, d1: 6.2, mid: 3.6 };
function rampAt(x, z) {
  for (const p of PASS) { const X = x - p.x, Z = z - p.z, f = X * p.dx + Z * p.dz, r = (-X * p.dz + Z * p.dx) * p.side; if (f > RAMP.a && f < RAMP.b && r > RAMP.d0 && r < RAMP.d1) return { y: (f - RAMP.a) / (RAMP.b - RAMP.a) * RAMP.h, dx: p.dx, dz: p.dz }; }
  return null;
}
const SLOPE = Math.atan(RAMP.h / (RAMP.b - RAMP.a));
