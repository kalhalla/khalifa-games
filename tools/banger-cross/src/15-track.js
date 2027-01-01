// ============================================================ TRACKS
// A track is one closed road built from straights and arcs, and it crosses itself. Position is arc length s, so a crossing is never ambiguous.
// segs: [length] is a straight, [radius, turn] an arc, turn in right angles, positive to the right. Both tracks start on a crossing, heading north-east.
const HW = 7, WALL = 10, Q = Math.SQRT1_2, G = 14, FIELD = 20;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, angd = a => Math.atan2(Math.sin(a), Math.cos(a)), $ = id => document.getElementById(id);
// Newer tracks are drawn as corners instead: [x, z, radius, loop]. A looped corner goes the long way round and crosses its own road.
// ramps: one letter for each stretch through a crossing, in driving order, repeated as needed. f fixed, t twisted (a barrel roll), s slides
// across the road, l lifts and drops. A capital adds a ring of fire. extra: [distance round the lap, letter, side] puts one on an open straight.
const TRACKS = [
  { name: 'FIGURE OF 8', tag: '1 crossing. Noon.', say: 'Six laps, twelve crossings', laps: 6, price: 0, x: 0, segs: [[35.355], [35.355, 3], [70.711], [35.355, -3], [35.355]], ramps: 'f', theme: 'noon', map: 1.5, orbit: [50, 25], ground: [190, 137, 1.27],
    stands: [[0, -39, 0, 34], [0, 39, Math.PI, 34], [-101, 0, Math.PI / 2, 40], [101, 0, -Math.PI / 2, 40]], boards: [[0, -52, 0, 0], [0, 52, Math.PI, 0], [-112, 0, Math.PI / 2, 1], [112, 0, -Math.PI / 2, 2]] },
  // A tight loop, a wide loop and a fast middle: two crossings, each met twice a lap
  { name: 'DOUBLE CROSS', tag: '2 crossings. Night.', say: 'Four laps, sixteen crossings', laps: 4, price: 1000, x: -67.5, segs: [[30], [45, 1], [70], [40, -3], [70], [45, 1], [58], [28, -3], [28]], ramps: 'Ftf', theme: 'night', map: .95, orbit: [74, 34], ground: [340, 190, 1.7],
    stands: [[-67.5, -39, 0, 34], [-67.5, 39, Math.PI, 34], [38.5, -39, 0, 34], [38.5, 39, Math.PI, 34], [-14.5, -51, 0, 30], [-14.5, 51, Math.PI, 30], [-152, 0, Math.PI / 2, 40], [152, 0, -Math.PI / 2, 40]], boards: [[-14.5, -65, 0, 0], [-14.5, 65, Math.PI, 0], [-164, 0, Math.PI / 2, 1], [164, 0, -Math.PI / 2, 2]],
    lamps: [[-110, -42], [-110, 42], [-40, -50], [-40, 50], [12, -50], [12, 50], [70, -54], [70, 54], [-107, 0], [95, 0]] },
  { name: 'FOUR LEAF', tag: '4 crossings. County fair.', say: 'Three laps, twenty-four crossings', laps: 3, price: 1000, theme: 'fair', ramps: 'tf', poly: [[-38, -38, 27, 1], [38, -38, 27, 1], [38, 38, 27, 1], [-38, 38, 27, 1]] },
  { name: 'COLD SNAP', tag: '2 crossings. Ice, at night.', say: 'Four laps on ice, sixteen crossings', laps: 4, price: 1500, theme: 'ice', grip: .5, lat: .9, ramps: 'fFsf', poly: [[-68, -46, 40], [68, -46, 28, 1], [68, 46, 40], [-68, 46, 28, 1]] },
  { name: 'RUSH HOUR', tag: '3 crossings on one straight.', say: 'Three laps, eighteen crossings', laps: 3, price: 1500, theme: 'dusk', ramps: 'sfF', poly: [[125, 0, 27], [125, 55, 27], [60, 55, 30], [60, -55, 30], [0, -55, 30], [0, 55, 30], [-60, 55, 30], [-60, -55, 30], [-125, -55, 27], [-125, 0, 27]] },
  { name: 'TRIPLE CROSS', tag: '3 crossings. Last light.', say: 'Three laps, eighteen crossings', laps: 3, price: 2000, theme: 'sunset', ramps: 'lfFt', segs: [[27], [40, 1], [54], [40, -1], [57], [30, 3], [57], [40, -1], [54], [40, 1], [57], [30, -3], [30]] },
  { name: 'HELTER SKELTER', tag: '3 crossings. All corkscrews.', say: 'Three laps, eighteen corkscrews', laps: 3, price: 2000, theme: 'fair2', ramps: 't', poly: [[-90, -62, 35], [90, -62, 26, 1], [90, 10, 30], [10, 10, 22, 1], [10, 78, 30], [-90, 78, 26, 1]] },
  { name: 'NOUGHTS AND CROSSES', tag: '4 crossings. Salt flats.', say: 'Three laps, twenty-four crossings', laps: 3, price: 2500, theme: 'salt', ramps: 'fsFl', poly: [[-110, -30, 35], [80, -30, 30], [80, 30, 30], [-30, 30, 26, 1], [-30, -82, 30], [30, -82, 30], [30, 106, 35], [-110, 106, 35]] },
  { name: 'GATOR GULCH', tag: '3 crossings. Moving ramps.', say: 'Three laps, eighteen crossings', laps: 3, price: 3000, theme: 'swamp', ramps: 'slSL', poly: [[-110, -55, 27], [30, -55, 24, 1], [30, 72, 30], [115, 72, 35], [115, 0, 24, 1], [-110, 0, 27]] },
  { name: 'SPAGHETTI', tag: '6 crossings. Everything.', say: 'Two laps, twenty-four crossings', laps: 2, price: 4000, theme: 'storm', ramps: 'fsTlfF', poly: [[120, -30, 30], [120, 30, 30], [-120, 30, 27], [-120, 88, 27], [-60, 88, 30], [-60, -88, 30], [0, -88, 30], [0, 88, 30], [60, 88, 30], [60, -118, 30], [-120, -118, 35], [-120, -30, 30]] } ];
// Corners to straights and arcs, centred on the middle of the picture
for (const t of TRACKS) if (t.poly) {
  const P = t.poly, n = P.length, D = P.map((p, i) => { const q = P[(i + 1) % n]; return [Math.sign(q[0] - p[0]), Math.sign(q[1] - p[1]), Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1])]; }), cut = p => p[3] ? p[2] : -p[2];
  t.segs = []; for (let i = 0; i < n; i++) { const a = D[i], b = D[(i + 1) % n], q = P[(i + 1) % n], turn = Math.sign(a[0] * b[1] - a[1] * b[0]), len = a[2] + cut(P[i]) + cut(q); if (len > .01) t.segs.push([len]); t.segs.push(q[3] ? [q[2], -3 * turn] : [q[2], turn]); }
  t.h = Math.atan2(D[0][1], D[0][0]); t.x = P[0][0] - D[0][0] * cut(P[0]); t.z = P[0][1] - D[0][1] * cut(P[0]);
}
let TK = null, LEN = 1, LAPS = 6, SAMP = [], PASS = [], RAMPS = [], clock = 0;
function lay(t) {
  let x = t.x || 0, z = t.z || 0, h = t.h === undefined ? -Math.PI / 4 : t.h, s = 0; t.road = []; t.pass = []; const X = [];
  for (const [a, turn] of t.segs) {
    const g = { s, x, z, h, len: turn ? a * Math.abs(turn) * Math.PI / 2 : a, R: turn ? a : 0, k: Math.sign(turn || 0) }; t.road.push(g); s += g.len;
    if (turn) { g.cx = x - Math.sin(h) * a * g.k; g.cz = z + Math.cos(h) * a * g.k; h += turn * Math.PI / 2; x = g.cx + Math.sin(h) * a * g.k; z = g.cz - Math.cos(h) * a * g.k; } else { x += Math.cos(h) * a; z += Math.sin(h) * a; }
  }
  t.gap = Math.hypot(x - (t.x || 0), z - (t.z || 0));
  t.len = s; t.samp = []; for (let q = 0; q < s; q += 1.5) t.samp.push(along(t, q));
  // where the road meets itself: two stretches pass each point, and each has its own take-off ramp, on the side away from the cross traffic
  const st = t.samp.map((p, i) => [p, i * 1.5]); for (let i = 0; i < st.length; i++) for (let j = i + 20; j < st.length; j++) { const d = Math.hypot(st[i][0].x - st[j][0].x, st[i][0].z - st[j][0].z); if (d < 1.6 && st.length - j + i > 20 && Math.abs(st[i][0].dx * st[j][0].dx + st[i][0].dz * st[j][0].dz) < .3 && !X.some(q => Math.hypot(q.x - st[i][0].x, q.z - st[i][0].z) < 9)) { const a = st[i][0], b = st[j][0], f = ((b.x - a.x) * b.dz - (b.z - a.z) * b.dx) / (a.dx * b.dz - a.dz * b.dx); const x = a.x + a.dx * f, z = a.z + a.dz * f; X.push({ x, z, at: [(st[i][1] + f + s) % s, (st[j][1] + (x - b.x) * b.dx + (z - b.z) * b.dz + s) % s] }); } }
  t.X = X; X.forEach((q, n) => q.at.forEach(v => t.pass.push({ s: s - v < .01 ? 0 : v, x: q.x, z: q.z, n }))); t.pass.sort((a, b) => a.s - b.s);
  t.pass.forEach((p, i) => { const m = t.pass.findIndex((o, j) => j !== i && o.n === p.n), a = along(t, p.s), b = along(t, t.pass[m].s); p.mate = m; p.dx = a.dx; p.dz = a.dz; p.thr = -b.dx * -a.dz - b.dz * a.dx > 0 ? 1 : -1; p.side = -p.thr; });   // thr 1: they come from the right
  // a ramp for each, and any on the open road. c: how far right of the middle it stands, w: half its width
  const ramp = (q, k) => { const u = k.toLowerCase(), o = { x: q.x, z: q.z, dx: q.dx, dz: q.dz, side: q.side, k: u, ring: k !== u, h: u === 't' ? 2.1 : 1.9, w: u === 's' ? 2.3 : 2.6, ph: t.ramps_.length * 1.7 }; t.ramps_.push(o); return o; }; t.ramps_ = [];
  t.pass.forEach((p, i) => { p.ramp = ramp(p, t.ramps[i % t.ramps.length]); }); for (const [s, k, side] of t.extra || []) { const p = along(t, s); ramp({ ...p, side }, k); }
  // two grids of ten (52 m each), one on each road into the same crossing, clear of every other crossing
  let best = null; const free = (p, d) => { for (let b = d - 2; b < d + 54; b += 2) for (const q of t.pass) { const e = Math.abs(((p.s - b - q.s + s * 1.5) % s) - s / 2); if (e < 12) return false; } return true; }, clear = (p, a, q, b) => { for (let i = 0; i < 54; i += 6) for (let j = 0; j < 54; j += 6) { const u = along(t, (p.s - a - i + s) % s), v = along(t, (q.s - b - j + s) % s); if (Math.hypot(u.x - v.x, u.z - v.z) < 13) return false; } return true; };
  for (const q of X) { const [p, o] = t.pass.map((p, i) => i).filter(i => t.pass[i].n === X.indexOf(q)); for (let a = 24; a < 130; a += 2) for (let b = 24; b < 130; b += 2) { const c = Math.abs(a - 62) * .6 + Math.abs(b - 62) * .6 + Math.abs(a - b) * 4; if (best && c >= best[0]) continue; if (free(t.pass[p], a) && free(t.pass[o], b) && clear(t.pass[p], a, t.pass[o], b)) best = [c, [p, a], [o, b]]; } }
  t.grid = best ? best.slice(1) : null;
}
TRACKS.forEach(lay); for (const t of TRACKS) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of t.samp) { a = Math.min(a, p.x); b = Math.max(b, p.x); c = Math.min(c, p.z); d = Math.max(d, p.z); } if (t.h !== undefined || t.name === 'TRIPLE CROSS') { t.x = (t.x || 0) - (a + b) / 2; t.z = (t.z || 0) - (c + d) / 2; lay(t); } t.w = b - a; t.d = d - c; }
function along(t, s) { let g = t.road[0]; for (const q of t.road) if (s >= q.s) g = q; else break; const d = s - g.s; if (!g.R) { const c = Math.cos(g.h), n = Math.sin(g.h); return { x: g.x + c * d, z: g.z + n * d, dx: c, dz: n, k: 0 }; } const h = g.h + g.k * d / g.R, c = Math.cos(h), n = Math.sin(h); return { x: g.cx + n * g.R * g.k, z: g.cz - c * g.R * g.k, dx: c, dz: n, k: g.k / g.R }; }
const wrapS = s => ((s % LEN) + LEN) % LEN, at = s => along(TK, wrapS(s));
const pt = (s, d) => { const p = at(s); return { x: p.x - p.dz * d, z: p.z + p.dx * d, h: Math.atan2(p.dz, p.dx) }; };   // d > 0 is right
function nearestCentre(x, z) { let b = 1e9, q = null; for (const p of SAMP) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < b) { b = d; q = p; } } return { d: Math.sqrt(b), p: q }; }
function inside(x, z) { let c = false; for (let i = 0, j = SAMP.length - 1; i < SAMP.length; j = i++) { const a = SAMP[i], b = SAMP[j]; if (a.z > z !== b.z > z && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) c = !c; } return c; }
// The crossing that matters now: distance to it (negative once past, down to -PAST) and which stretch we are on
const PAST = 12, toCross = s => { let m = 1e9; for (const p of PASS) m = Math.min(m, wrapS(p.s - s + PAST)); return m - PAST; };
const whichCross = s => { let m = 1e9, n = 0; PASS.forEach((p, i) => { const d = wrapS(p.s - s + PAST); if (d < m) { m = d; n = i; } }); return n; };
const fromX = (x, z) => { let m = 1e9; for (const q of TK.X) m = Math.min(m, Math.hypot(x - q.x, z - q.z)); return m; };
function bendAt(s) { s = wrapS(s); let i = TK.road.length - 1; while (TK.road[i].s > s) i--; const g = TK.road[i]; if (g.R) return { d: 0, R: g.R, k: g.k }; let d = g.s + g.len - s; for (let n = 1; n < 4; n++) { const q = TK.road[(i + n) % TK.road.length]; if (q.R) return { d, R: q.R, k: q.k }; d += q.len; } return { d, R: 99, k: 1 }; }
// Ramps. Where one stands and how high it is can change with the race clock, which every phone shares.
const RAMP = { a: -17, b: -11, mid: 3.6 }, TWIST = .36;
const rampC = (r, t) => r.k === 's' ? 3.7 * Math.sin(t * 1.15 + r.ph) : r.side * RAMP.mid, rampH = (r, t) => r.k === 'l' ? 1.35 + .95 * Math.sin(t * 1.5 + r.ph) : r.h;
function rampAt(x, z) {
  for (const p of RAMPS) { const X = x - p.x, Z = z - p.z, f = X * p.dx + Z * p.dz; if (f <= RAMP.a || f >= RAMP.b) continue; const d = -X * p.dz + Z * p.dx - rampC(p, clock); if (Math.abs(d) >= p.w) continue;
    const h = rampH(p, clock), u = (f - RAMP.a) / (RAMP.b - RAMP.a); return { y: Math.max(0, u * h + (p.k === 't' ? d * p.side * TWIST * u * u : 0)), dx: p.dx, dz: p.dz, sl: Math.atan(h / 6), u, r: p }; }
  return null;
}
