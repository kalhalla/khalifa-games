/* PART: people_life. How people, dogs and pigeons MOVE: every frame it poses the joints made by people_rig.js.
   It must not change what characters decide (states, timers, positions, speeds): that is engine behaviour and the bot depends on it.
   Read-only inputs on n: pos, yaw, state, t (seconds in this state), moving, phase (advances with distance walked), kind, def, asleep, busy.
   Human states: mind, distract, look, return, shoo, fume, gloat, walk, sleep. Dog states: rest, shoo, fetch, return, gloat. Pigeon states: peck, fly, away.
   Animation memory lives on n.anim (created in dressNpc). T is the game clock in seconds. cat.pos is the cat.

   HOW IT WORKS (humans): each frame the state writes a TARGET pose into life_q (joint angles in radians, offsets in rig metres),
   then life_applyRig eases every joint towards it, so nothing pops when a state changes. Named poses (life_P) are blended in by weight.
   Sign conventions: arm/leg rotation.x negative = limb swings forward. Left arm rotation.z negative = away from the body (right arm: positive).
   Forearm and shin x: negative bends an elbow forward, positive bends a knee back. Torso/head x positive = bow forward. Root uses YXZ order.

   Optional level fields read here (all visual): npc `seated: false` (a sleeper dozes on his feet), `chair: false` (sits, but no chair is added;
   a chair is also skipped when the level already has a box-shaped seat 0.3 behind him), `gait: 'march'|'stroll'|'jaunty'|'plain'|'promenade'`. */

const life_q = { y: 0, rx: 0, rz: 0, yaw: 0, hy: 0, hz: 0, hx: 0, hry: 0, hrz: 0, tx: 0, ty: 0, tz: 0, nx: 0, ny: 0, nz: 0,
  alx: 0, aly: 0, alz: 0, arx: 0, ary: 0, arz: 0, flx: 0, flz: 0, frx: 0, frz: 0, llx: 0, llz: 0, lrx: 0, lrz: 0, sl: 0, sr: 0, tool: 0, toolx: 0, rate: 12 };
const life_P = {
  akimboL: { alx: 0.1, alz: -0.8, flx: -0.15, flz: 1.6 }, akimboR: { arx: 0.1, arz: 0.8, frx: -0.15, frz: -1.6 },
  shade: { alx: -2.05, alz: 0.45, flx: -1.1 },                                    // left hand shading the eyes
  headL: { alx: -2.6, alz: 0.3, flx: -1.5 }, headR: { arx: -2.6, arz: -0.3, frx: -1.5 },   // hands to head
  wipe: { alx: -0.5, alz: 0.5, flx: -1.0, arx: -0.5, arz: -0.5, frx: -1.0, nx: 0.35, tx: 0.08 },
  stretch: { alx: -2.7, alz: -0.6, flx: -0.5, arx: -1.7, arz: -0.4, frx: -1.9, tx: -0.22, tz: 0.1, nx: -0.4, y: 0.03 },   // a yawn: one arm up, a hand to the mouth
  chin: { alx: -1.0, alz: 0.45, flx: -2.1, nz: 0.2, nx: 0.15 },
  shrug: { alx: -0.3, alz: -0.7, flx: -1.5, arx: -0.3, arz: 0.7, frx: -1.5, nz: 0.24, y: 0.05, tx: -0.06 },
  bend: { tx: 0.95, nx: -0.35, alx: -0.95, arx: -0.95, flx: -0.15, frx: -0.15, alz: -0.15, arz: 0.15 },
  ready: { tx: 0.3, alx: -0.8, alz: -0.4, flx: -1.0, arx: -0.5, arz: 0.3, frx: -1.4 },
  shoulder: { arx: -0.55, arz: 0.1, frx: -2.25 },                               // tool resting on the right shoulder
  dust: { alx: -0.9, alz: 0.45, flx: -1.1, arx: -0.9, arz: -0.45, frx: -1.1 },
  through: { arx: 0.35, arz: -0.7, frx: -0.3, ty: -0.75, tx: 0.42, alx: 0.9, alz: -0.5, llx: 0.55, sl: 0.9, lrx: -0.4, sr: 0.55, rx: 0.12 },
  point: { arx: -1.5, arz: -0.1, frx: -0.05, tx: 0.2, alx: 0.5, alz: -0.4 },
  proud: { tx: -0.14, nx: -0.22 },
  trudge: { tx: 0.24, nx: 0.32, alx: -0.08, arx: -0.08 },
  sitSleep: { tx: -0.2, alx: -0.45, alz: 0.5, flx: -1.25, arx: 0.08, arz: 0.3, frx: -0.1 },
  standSleep: { tx: 0.22, alx: -0.1, arx: -0.1, alz: -0.04, arz: 0.04 },
  rubEyes: { alx: -2.0, alz: 0.55, flx: -1.7, arx: -2.0, arz: -0.55, frx: -1.7, nx: 0.2 },
  flail: { alx: -0.8, alz: -1.0, arx: -0.8, arz: 1.0, flx: -1.6, frx: -1.6, tx: -0.2, nx: -0.3 },
  behind: { alx: 0.5, alz: 0.3, flx: -0.1, flz: 0.9, arx: 0.5, arz: -0.3, frx: -0.1, frz: -0.9 },
  fan: { arx: -1.1, arz: 0.45, frx: -1.7, alz: -0.45, alx: 0.1, flx: -0.3 },
  bow: { tx: 0.6, nx: 0.2, arx: -0.6, arz: 0.9, frx: -0.6, alx: 0.5, alz: -0.3 }
};
let life_dt = 0, life_wood = null, life_straw = null;
const life_fr = x => x - Math.floor(x);
const life_rnd = (i, s) => life_fr(Math.sin(i * 12.9898 + s * 78.233) * 43758.5453);
const life_ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const life_mix = (a, b, t) => a + (b - a) * t;
const life_win = (u, a, b, e) => life_ss(a, a + e, u) * (1 - life_ss(b - e, b, u));       // 0 outside a..b, 1 inside, soft edges of width e
// a value in -1..1 that holds, then drifts to a new one every `period` seconds
function life_wander(t, period, seed) { const i = Math.floor(t / period), f = t / period - i; return life_mix(life_rnd(i - 1, seed), life_rnd(i, seed), life_ss(0, 0.3, f)) * 2 - 1; }
function life_hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10007) / 10007; }
function life_rest() { const q = life_q; for (const k in q) q[k] = 0; q.alz = -0.1; q.arz = 0.1; q.flx = q.frx = -0.12; q.rate = 12; }
function life_pose(P, w) { if (w <= 0) return; const q = life_q; for (const k in P) q[k] += (P[k] - q[k]) * w; }
function life_crouch(a, c) { const q = life_q; q.llx -= c; q.lrx -= c; q.sl += 2 * c; q.sr += 2 * c; q.hy -= a.hipY * (1 - Math.cos(c)); }

/* ---------------- dressing: runs once per character ---------------- */
function dressNpc(n) {
  const d = n.def, seed = life_hash((n.id || '') + n.kind + Math.round(n.home.x * 10) + ',' + Math.round(n.home.z * 10));
  const a = n.anim = { seed, s2: life_fr(seed * 7.13 + 0.31), s3: life_fr(seed * 13.7 + 0.77), prev: n.state, from: '', st: 0, fresh: true, k: 1,
    y: 0, yaw: 0, sit: 0, jolt: 0, take: 9, tool: 0, susp: 0, cy: 0, cp: 0, idle: 0, hipY: 0.86, seatY: 0.52, seated: false, chair: null, checked: true, hasTool: true, style: 0,
    lv: 0, strain: 0, bow: 0, land: 9, headY: 0, headZ: 0, tailX: 0, earX: 0, earZ: 0, dy: 0 };
  if (n.kind === 'pigeons') {
    for (let i = 0; i < n.birds.length; i++) {
      const b = n.birds[i], u = b.userData; b.rotation.order = 'YXZ';
      u.life_y = b.position.y; u.life_s = b.scale.x; u.life_dir = u.a; u.life_x0 = b.position.x; u.life_y0 = b.position.y; u.life_z0 = b.position.z;
      if (u.head) { u.life_hy = u.head.position.y; u.life_hz = u.head.position.z; }
      if (u.wings) for (let j = 0; j < u.wings.length; j++) u.wings[j].userData.life_z = u.wings[j].rotation.z;
    }
    return;
  }
  const r = n.rig; r.root.rotation.order = 'YXZ';
  if (n.kind === 'dog') {
    a.headY = r.head.position.y; a.headZ = r.head.position.z; a.tailX = r.tail.rotation.x;
    if (r.ears && r.ears[0]) { a.earX = r.ears[0].rotation.x; a.earZ = r.ears[0].rotation.z; }
    return;
  }
  a.k = r.root.scale.x; a.hipY = r.hips.position.y; a.hasTool = !(r.look && r.look.tool === 'none');
  const hat = r.look && r.look.hat, G = { plain: 0, march: 1, stroll: 2, jaunty: 3, promenade: 4 };
  if (d.gait && G[d.gait] !== undefined) a.style = G[d.gait];
  else if ((r.look && r.look.mask) || /carn/i.test(L.id || '')) a.style = seed < 0.4 ? 4 : seed < 0.7 ? 2 : 3;
  else a.style = hat === 'bicorne' ? 1 : [0, 2, 3, 0, 3][Math.floor(seed * 5)];
  if (n.kind === 'sleeper' && d.seated !== false) {
    a.seated = true; a.sit = 1; a.checked = false; a.seatY = 0.52;
    if (d.chair !== false) a.chair = life_chair(n, a.k);
  }
}
// a small rush-seated chair, 0.3 behind the sleeper's standing spot. One merged mesh for the frame, one for the seat.
function life_chair(n, k) {
  life_wood = life_wood || shared(M('#5a3826')); life_straw = life_straw || shared(M('#d8b56a'));
  const pos = [], nor = [], idx = [];
  const add = (w, h, dp, x, y, z) => {
    const g = new THREE.BoxGeometry(w, h, dp), p = g.attributes.position.array, nn = g.attributes.normal.array, ix = g.index.array, o = pos.length / 3;
    for (let i = 0; i < p.length; i += 3) { pos.push(p[i] + x, p[i + 1] + y, p[i + 2] + z); nor.push(nn[i], nn[i + 1], nn[i + 2]); }
    for (let i = 0; i < ix.length; i++) idx.push(ix[i] + o);
    g.dispose();
  };
  for (const sx of [-0.25, 0.25]) { add(0.055, 0.37, 0.055, sx, 0.185, -0.1); add(0.055, 1.3, 0.055, sx, 0.65, -0.55); add(0.045, 0.045, 0.4, sx, 0.2, -0.325); }
  add(0.7, 0.14, 0.04, 0, 1.25, -0.55); add(0.5, 0.08, 0.035, 0, 1.0, -0.55); add(0.5, 0.08, 0.035, 0, 0.76, -0.55); add(0.5, 0.045, 0.045, 0, 0.2, -0.1);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
  const g = new THREE.Group(), frame = new THREE.Mesh(geo, life_wood), seat = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.52), life_straw);
  seat.position.set(0, 0.39, -0.32); frame.castShadow = seat.castShadow = true; seat.receiveShadow = true; g.add(frame); g.add(seat);
  g.position.set(n.home.x, n.pos.y, n.home.z); g.rotation.y = n.face; g.scale.setScalar(k); levelGroup.add(g); return g;
}
// first posed frame (the level's own decoration exists by now): if the level already put a box-shaped seat there, sit on that instead
function life_findSeat(n) {
  const a = n.anim, sx = n.home.x - Math.sin(n.face) * 0.3 * a.k, sz = n.home.z - Math.cos(n.face) * 0.3 * a.k, ch = levelGroup.children; a.checked = true;
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i]; if (!c.isMesh || !c.geometry || c.geometry.type !== 'BoxGeometry') continue;
    const p = c.geometry.parameters, top = c.position.y + p.height / 2 - n.pos.y;
    if (top < 0.3 || top > 0.62 || Math.abs(sx - c.position.x) > p.width / 2 || Math.abs(sz - c.position.z) > p.depth / 2) continue;
    a.seatY = top / a.k + 0.1; if (a.chair) a.chair.visible = false; return;
  }
}

/* ---------------- shared human machinery ---------------- */
// eases every joint of a human rig towards life_q. k is the blend for this frame (1 snaps).
function life_applyRig(r, a, k) {
  const q = life_q, h = r.hips, t = r.torso, hd = r.head, AL = r.arms[0], AR = r.arms[1], FL = r.forearms[0], FR = r.forearms[1], LL = r.legs[0], LR = r.legs[1];
  h.position.x += (q.hx - h.position.x) * k; h.position.y += (a.hipY + q.hy - h.position.y) * k; h.position.z += (q.hz - h.position.z) * k;
  h.rotation.y += (q.hry - h.rotation.y) * k; h.rotation.z += (q.hrz - h.rotation.z) * k;
  t.rotation.x += (q.tx - t.rotation.x) * k; t.rotation.y += (q.ty - t.rotation.y) * k; t.rotation.z += (q.tz - t.rotation.z) * k;
  hd.rotation.x += (q.nx - hd.rotation.x) * k; hd.rotation.y += (q.ny - hd.rotation.y) * k; hd.rotation.z += (q.nz - hd.rotation.z) * k;
  AL.rotation.x += (q.alx - AL.rotation.x) * k; AL.rotation.y += (q.aly - AL.rotation.y) * k; AL.rotation.z += (q.alz - AL.rotation.z) * k;
  AR.rotation.x += (q.arx - AR.rotation.x) * k; AR.rotation.y += (q.ary - AR.rotation.y) * k; AR.rotation.z += (q.arz - AR.rotation.z) * k;
  FL.rotation.x += (q.flx - FL.rotation.x) * k; FL.rotation.z += (q.flz - FL.rotation.z) * k;
  FR.rotation.x += (q.frx - FR.rotation.x) * k; FR.rotation.z += (q.frz - FR.rotation.z) * k;
  LL.rotation.x += (q.llx - LL.rotation.x) * k; LL.rotation.z += (q.llz - LL.rotation.z) * k;
  LR.rotation.x += (q.lrx - LR.rotation.x) * k; LR.rotation.z += (q.lrz - LR.rotation.z) * k;
  r.shins[0].rotation.x += (q.sl - r.shins[0].rotation.x) * k; r.shins[1].rotation.x += (q.sr - r.shins[1].rotation.x) * k;
  a.tool += (q.tool - a.tool) * Math.min(1, k * 1.2);
  r.tool.visible = a.tool > 0.04; r.tool.scale.setScalar(Math.max(0.04, a.tool)); r.tool.rotation.x += (q.toolx - r.tool.rotation.x) * k;
}
// one walk or run cycle from n.phase. A stride (thigh swing), K knee lift, lift extra thigh lift, armA arm swing, sway hips, bob bounce.
function life_gait(n, a, A, K, lift, armA, sway, bob) {
  const q = life_q, p = n.phase, s = Math.sin(p), c = Math.cos(p), kn = Math.cos(p + 0.35);
  q.llx = -A * s - lift * Math.max(0, c); q.sl = 0.1 + K * Math.max(0, kn);
  q.lrx = A * s - lift * Math.max(0, -c); q.sr = 0.1 + K * Math.max(0, -kn);
  q.hy -= a.hipY * (1 - Math.cos(A * s)) * 0.9; q.y += bob * (0.5 + 0.5 * Math.cos(2 * p));
  q.alx += armA * s; q.arx -= armA * s; q.flx -= armA * (0.3 + 0.6 * Math.max(0, -s)); q.frx -= armA * (0.3 + 0.6 * Math.max(0, s));
  q.hry += A * 0.3 * s; q.ty -= A * 0.55 * s; q.hrz += sway * c; q.tz -= sway * 0.8 * c; q.hx += sway * 0.4 * c;
  q.rate = 26;
}
// ordinary standing: breathing, shifting weight from foot to foot, the free knee soft
function life_stand(a, amt) {
  const q = life_q, t = T + a.seed * 40, sw = Math.sin(t * 0.5 + Math.sin(t * 0.23) * 1.5) * amt, br = Math.sin(t * 1.7);
  q.hx += 0.04 * sw; q.hrz += 0.06 * sw; q.tz -= 0.08 * sw; q.tx += 0.025 * br; q.alx += 0.03 * br; q.arx += 0.03 * br; q.nx -= 0.02 * br;
  if (sw > 0) { q.llx -= 0.24 * sw; q.sl += 0.46 * sw; } else { q.lrx += 0.24 * sw; q.sr -= 0.46 * sw; }
}
function life_trackCat(w, body) { const q = life_q; if (w <= 0) return; q.ny += (life_cy - q.ny) * w; q.nx += (life_cp - q.nx) * w; q.ty += life_cy * body * w; }
let life_cy = 0, life_cp = 0;

/* ---------------- humans, state by state ---------------- */
function life_mind(n, a, dCat) {
  const q = life_q, sd = a.seed, t = T + sd * 50, sleeper = n.kind === 'sleeper';
  life_stand(a, 1);
  // how worried he is: a little whenever the cat is about, fully as it nears the thing he guards (that is when he will shoo)
  const low = cat.pos.y < CONFIG.npc.reachUp && cat.state !== 'air';
  let s = clamp((7 - dCat) / 6, 0, 0.5);
  if (low && (!n.guardsLoot || loot.state === 'home')) s = Math.max(s, clamp(1 - (Math.hypot(cat.pos.x - n.guard.x, cat.pos.z - n.guard.z) - n.guardRadius) / 2.6, 0, 1));
  a.susp += (s - a.susp) * Math.min(1, 5 * life_dt); s = a.susp;
  q.ny = life_wander(t, 2.3, sd) * 0.75; q.nz = life_wander(t, 3.1, sd + 1) * 0.08;
  const gone = n.guardsLoot && loot.state !== 'home';
  if (gone) {
    // his goods have vanished: hands to head, then a helpless search
    const w = 1 - life_ss(2.2, 3.0, a.st);
    life_pose(life_P.headL, w); life_pose(life_P.headR, w); q.ny = life_mix(q.ny, Math.sin(a.st * 8) * 0.9, w); q.tx -= 0.12 * w; q.y += 0.04 * Math.abs(Math.sin(a.st * 8)) * w;
    if (loot.state === 'stashed') { life_pose(life_P.trudge, 1 - w); q.ny = life_mix(q.ny, Math.sin(T * 2.4) * 0.5, 1 - w); q.alx -= 0.2 * (1 - w); }
    else { life_pose(life_P.shade, 1 - w); life_pose(life_P.akimboR, 1 - w); q.ny = life_mix(q.ny, Math.sin(T * 1.9) * 1.0, 1 - w); }
  } else if (s < 0.22) {
    // small trade business now and then
    const len = 7 + sd * 5, i = Math.floor(t / len), u = t - i * len, w = life_win(u, 0.4, 3.4, 0.45) * (1 - s / 0.22), kind = Math.floor(life_rnd(i, sd + 3) * 4);
    if (w > 0) {
      if (kind === 0) { life_pose(life_P.wipe, w); const rub = Math.sin(u * 12) * 0.14 * w; q.alx += rub; q.arx -= rub; q.flx -= rub; q.frx += rub; q.ny *= 1 - w; }
      else if (kind === 1) { life_pose(life_P.akimboL, w); life_pose(life_P.akimboR, w); q.tx -= 0.1 * w; q.rx += 0.05 * Math.sin(u * 2.4) * w; }
      else if (kind === 2) { life_pose(life_P.stretch, w); q.ny *= 1 - w; q.tz += 0.08 * Math.sin(u * 2) * w; }
      else { life_pose(life_P.chin, w); life_pose(life_P.akimboR, w * 0.8); q.flx += Math.sin(u * 5) * 0.08 * w; }
    }
  }
  // the head finds the cat first, then the shoulders; the engine turns the feet when it is closer still
  const tr = (1 - life_ss(6.5, 8.5, dCat)) * (gone ? 0.5 : 1);
  life_trackCat(tr, 0.3);
  if (!gone) {
    const w1 = life_ss(0.22, 0.45, s) * (1 - life_ss(0.62, 0.85, s)), w2 = life_ss(0.62, 0.9, s);
    life_pose(life_P.akimboL, w1); life_pose(life_P.akimboR, w1); q.tx += 0.12 * w1;
    life_pose(life_P.ready, w2); life_crouch(a, 0.3 * w2); if (a.hasTool && w2 > 0.5) q.tool = 1;
    q.rz += Math.sin(T * 31) * 0.012 * w2; q.nx += 0.1 * w2;
    if (w1 > 0.3) { const tap = Math.max(0, Math.sin(T * 9)); q.llx -= 0.18 * tap * w1; q.sl += 0.1 * tap * w1; }   // impatient foot
  }
  if (sleeper) {
    if (a.from === 'sleep' && a.st < 1.7) { const w = life_win(a.st, 0.25, 1.7, 0.3); life_pose(life_P.rubEyes, w); q.ny = life_mix(q.ny, Math.sin(a.st * 7) * 0.5, w); }
    if (n.awake < 2 && s < 0.3) { const dz = 1 - n.awake / 2; q.nx += dz * (0.45 + 0.15 * Math.sin(T * 3)); q.tx += 0.14 * dz; q.ny *= 1 - dz; }   // nodding off again
  }
}
function life_distract(n, a) {
  const q = life_q;
  if (n.moving) life_gait(n, a, 0.46, 1.0, 0.1, 0.35, 0.05, 0.04); else life_stand(a, 0.5);
  q.tx += 0.2; q.nx -= 0.2; q.ny = Math.sin(a.st * 2.3) * 0.4; life_pose(life_P.shade, 1);
  const t = a.take;
  if (t < 0.8) {   // the double-take: jerk upright with a hop, head whipping there, away and back
    const w = 1 - life_ss(0.5, 0.8, t);
    life_pose(life_P.flail, w * 0.8); q.ny = life_mix(q.ny, Math.sin(t * 19) * 1.0 * (1 - t / 0.8), w); q.y += 0.14 * Math.sin(Math.PI * clamp(t / 0.32, 0, 1)); q.tx -= 0.2 * w; q.rate = 30;
  }
}
function life_look(n, a) {
  const q = life_q, len = n.kind === 'walker' ? 2.2 : n.lookTime, left = len - n.t, per = Math.min(3.9, Math.max(1.2, len - 0.9));
  const u = life_fr(n.t / per) * 3, end = life_ss(1.0, 0.6, left), w = 1 - end;
  life_stand(a, 0.6);
  const w1 = life_win(u, -0.2, 1.05, 0.2) * w + (u > 2.8 ? life_ss(2.8, 3, u) * w : 0), w2 = life_win(u, 0.95, 2.05, 0.22) * w, w3 = life_win(u, 1.95, 2.9, 0.2) * w, sw = Math.sin(n.t * 2.6);
  // peer about under a shading hand
  life_pose(life_P.shade, w1); q.ny += sw * 0.9 * w1; q.ty += Math.sin(n.t * 2.6 - 0.5) * 0.4 * w1; q.tx += 0.14 * w1; q.y += 0.03 * w1;
  // bend to inspect the ground
  life_pose(life_P.bend, w2); life_crouch(a, 0.42 * w2); q.ny += Math.sin(n.t * 3.4) * 0.7 * w2; q.ty += Math.sin(n.t * 3.4 - 0.4) * 0.25 * w2;
  // straighten and scratch the head
  life_pose(life_P.headL, w3); life_pose(life_P.akimboR, w3); q.flx += Math.sin(n.t * 13) * 0.22 * w3; q.nz += 0.22 * w3; q.nx += 0.1 * w3; q.hx += 0.03 * w3;
  // give up with a shrug
  if (end > 0) { const up = Math.sin(Math.PI * clamp((1.0 - left) / 0.7, 0, 1)); life_pose(life_P.shrug, end * (0.55 + 0.45 * up)); q.y += 0.03 * up * end; q.ny += Math.sin(n.t * 6) * 0.25 * end; }
}
function life_return(n, a) {
  const q = life_q, f = a.from;
  if (n.guardsLoot && loot.state !== 'home') {          // robbed: scuttle home with hands on head
    if (n.moving) life_gait(n, a, 0.5, 1.1, 0.15, 0, 0.05, 0.05);
    life_pose(life_P.headL, 1); life_pose(life_P.headR, 1); q.ny = Math.sin(T * 9) * 0.6; q.tx += 0.12; q.nz = Math.sin(T * 4.5) * 0.15;
  } else if (f === 'gloat') {                           // job done: dust the hands, then strut
    if (n.moving) life_gait(n, a, 0.5, 1.0, 0.3, 0.6, 0.08, 0.06);
    life_pose(life_P.proud, 1); const w = 1 - life_ss(1.3, 1.7, a.st), d = Math.sin(T * 15) * 0.32;
    life_pose(life_P.dust, w); q.alx += d * w; q.arx -= d * w; q.flx -= d * 0.5 * w; q.frx += d * 0.5 * w; q.nx += 0.3 * w;
  } else if (f === 'shoo' || f === 'fume') {            // lost it: a last look back and a shaken fist, then a sulky trudge
    if (n.moving) life_gait(n, a, 0.36, 0.8, 0.02, 0.22, 0.04, 0.02);
    life_pose(life_P.trudge, 1); const w = 1 - life_ss(1.2, 1.7, a.st);
    life_trackCat(w, 0.35); q.arx = life_mix(q.arx, -2.3 + Math.sin(T * 16) * 0.25, w); q.frx = life_mix(q.frx, -0.5 - Math.sin(T * 16) * 0.2, w); q.arz = life_mix(q.arz, 0.3, w);
    if (a.hasTool && a.st < 1.3) q.tool = 1;
  } else {                                              // nothing there: back to the stall, shaking his head
    if (n.moving) life_gait(n, a, 0.4, 0.85, 0.05, 0.4, 0.05, 0.03);
    q.tx += 0.1; q.nx += 0.15; q.ny = Math.sin(a.st * 7) * 0.5 * (1 - life_ss(0.7, 1.3, a.st));
  }
}
function life_shoo(n, a) {
  const q = life_q;
  if (n.moving) life_gait(n, a, 0.85, 1.5, 0.35, 0, 0.06, 0.07);
  q.rx = 0.26; q.tx += 0.12; q.nx = -0.28; q.ny = life_cy * 0.6; q.rate = 30;
  const u = life_fr(a.st * 1.7 + 0.25), up = u < 0.62 ? life_ss(0, 0.62, u) : 1 - life_ss(0.62, 0.8, u);   // wind up, then whack down
  if (a.hasTool) {
    q.tool = 1; q.arx = life_mix(-0.85, -2.85, up); q.frx = -0.15 - 0.5 * up; q.arz = 0.15; q.toolx = life_mix(0.25, -0.3, up); q.ty += life_mix(-0.3, 0.2, up); q.tx += life_mix(0.22, -0.1, up);
    q.alx = -1.25 + Math.sin(n.phase) * 0.3; q.alz = -0.35; q.flx = -0.5;
  } else {
    const w = Math.sin(T * 15) * 0.35; q.alx = -2.5 + w; q.arx = -2.5 - w; q.alz = -0.55; q.arz = 0.55; q.flx = -0.5 - w; q.frx = -0.5 + w;
  }
}
function life_gloat(n, a) {
  const q = life_q, t = n.t, f = 1 - life_ss(0.2, 0.42, t), g = 1 - f;
  q.rate = 24; q.ny = life_cy * 0.7; q.nx = life_cp * 0.6;
  if (a.hasTool) { q.tool = 1; life_pose(life_P.through, f); q.toolx = 0.3 * f; life_pose(life_P.shoulder, g); }
  else { life_pose(life_P.point, f); life_pose(life_P.akimboR, g); }
  life_pose(life_P.akimboL, g); life_pose(life_P.proud, g);
  q.nx += Math.max(0, Math.sin((t - 0.45) * 14)) * 0.3 * g; q.y += 0.05 * Math.abs(Math.sin(t * 9)) * g;   // a satisfied nod
}
function life_fume(n, a) {
  const q = life_q, sh = Math.sin(T * 17), ph = a.st * 7.5, pl = Math.max(0, Math.sin(ph)), pr = Math.max(0, -Math.sin(ph));
  q.rate = 28; q.tx = -0.16; q.ny = life_cy; q.nx = life_cp - 0.1;
  q.arx = -2.75 + sh * 0.22; q.frx = -0.25 - sh * 0.22; q.arz = 0.25; q.toolx = sh * 0.3;
  if (a.hasTool) { q.tool = 1; if (Math.sin(a.st * 2.6) > 0) life_pose(life_P.akimboL, 1); else { q.alx = -2.6 - sh * 0.25; q.flx = -0.6 + sh * 0.2; q.alz = -0.3; } }
  else { q.alx = -2.75 - sh * 0.22; q.flx = -0.25 + sh * 0.22; q.alz = -0.25; }
  q.llx = -0.85 * pl * pl; q.sl = 1.35 * pl * pl; q.lrx = -0.85 * pr * pr; q.sr = 1.35 * pr * pr;   // stamping
  q.y = 0.05 * Math.abs(Math.cos(ph)); q.rz = Math.sin(ph) * 0.05;
}
function life_walk(n, a, dCat) {
  const q = life_q, sty = a.style, sd = a.seed, p = n.phase, v1 = 0.85 + 0.3 * a.s2, v2 = 0.8 + 0.4 * a.s3;
  if (n.moving) {
    a.idle = 0;
    if (sty === 4) {          // carnival promenade: swaying, a hand aloft, taking in the square
      life_gait(n, a, 0.34 * v1, 0.7, 0.04, 0.12, 0.11 * v2, 0.03); life_pose(life_P.fan, 1); q.frx += Math.sin(T * 3.2 + sd * 9) * 0.3; q.ny = Math.sin(T * 0.9 + sd * 9) * 0.7; q.nz = Math.sin(T * 0.9 + sd * 9 + 1) * 0.12; q.tx -= 0.08; q.hry += Math.sin(p) * 0.14;
    } else if (sty === 1) {   // the march of a man in livery
      life_gait(n, a, 0.52 * v1, 0.9, 0.28, 0.85 * v2, 0.03, 0.03); q.tx -= 0.08; q.nx -= 0.12; q.flx = -0.06; q.frx = -0.06;
    } else if (sty === 2) {   // a stroll, hands clasped behind
      life_gait(n, a, 0.36 * v1, 0.8, 0.04, 0, 0.07 * v2, 0.025); life_pose(life_P.behind, 1); q.tx += 0.12; q.ny = life_wander(T + sd * 30, 1.9, sd) * 0.8; q.nx -= 0.05;
    } else if (sty === 3) {   // jaunty, bouncing along
      life_gait(n, a, 0.46 * v1, 1.05, 0.16, 0.7 * v2, 0.09, 0.07); q.nz = Math.sin(p) * 0.14; q.tx -= 0.04; q.alz -= 0.12; q.arz += 0.12;
    } else {
      life_gait(n, a, 0.42 * v1, 0.9, 0.08, 0.5 * v2, 0.05, 0.035); q.tx += 0.1 * (a.s2 - 0.4); q.ny = life_wander(T + sd * 30, 2.6, sd) * 0.3;
    }
  } else {                    // waiting at a corner
    a.idle += life_dt; const i = a.idle; life_stand(a, 1);
    q.ny = Math.sin(i * 2.4) * 0.95 * life_win(i, 0.1, 2.6, 0.4) + life_wander(T + sd * 30, 2.2, sd) * 0.5 * life_ss(2.4, 3, i);
    if (sty === 4) { const w = life_win(i, 0.15, 1.5, 0.35); life_pose(life_P.bow, w); life_crouch(a, 0.3 * w); q.ny *= 1 - w; }
    else if (sty === 1) { q.tx -= 0.1; q.nx -= 0.1; }
    else if (sty === 2) { life_pose(life_P.behind, 1); q.rx += Math.sin(i * 2.2) * 0.05; }
    else if (sty === 3) { life_pose(life_P.akimboL, 1); life_pose(life_P.akimboR, 1); }
    else { const w = life_win(i, 0.5, 2.0, 0.35); life_pose(life_P.stretch, w * a.s3); }
  }
  life_trackCat(1 - life_ss(n.sight + 0.5, n.sight + 2.5, dCat), 0.25);
}
function life_sleep(n, a) {
  const q = life_q, br = Math.sin(T * 1.2 + n.pos.x), c = life_fr((T + a.seed * 20) / 9);
  q.rate = 6;
  if (a.seated) {
    // slumped in the chair: the head tips slowly back with each snore, then drops with a nod
    life_pose(life_P.sitSleep, 1); q.tx -= 0.05 * br; q.alx -= 0.06 * br; q.flx -= 0.05 * br;
    q.nx = (c < 0.8 ? life_mix(0.6, -0.5, life_ss(0, 0.8, c)) : life_mix(-0.5, 0.6, life_ss(0.8, 0.87, c))) - 0.06 * br;
    q.nz = Math.sin(T * 0.37 + a.seed * 9) * 0.3; q.ny = Math.sin(T * 0.23 + a.seed * 5) * 0.25; q.arx += Math.sin(T * 0.9) * 0.04; q.tz = Math.sin(T * 0.31 + a.seed * 3) * 0.06;
  } else {
    // dozing on his feet: sinking forward until he catches himself
    const c2 = life_fr((T + a.seed * 20) / 7), lean = (c2 < 0.86 ? life_ss(0, 0.86, c2) : 1 - life_ss(0.86, 0.91, c2)) * 0.3;
    life_pose(life_P.standSleep, 1); life_crouch(a, 0.12 + lean * 0.4); q.rx = 0.03 + lean * 0.5; q.tx += lean * 0.7 - 0.03 * br; q.nx = 0.65 - 0.05 * br; q.nz = Math.sin(T * 0.37 + a.seed * 9) * 0.25; q.alx -= lean; q.arx -= lean; q.rz = Math.sin(T * 0.6) * 0.04;
  }
}

function poseHuman(n, dt, dCat) {
  const r = n.rig, a = n.anim, q = life_q, st = n.state, g = r.root;
  if (st !== a.prev) {
    a.from = a.prev; a.prev = st; a.st = 0;
    if (a.from === 'sleep') a.jolt = 1; else if (st === 'shoo' && a.from !== 'fume' && a.from !== 'gloat') a.jolt = Math.max(a.jolt, 0.6);
    if (st === 'distract' || (st === 'look' && n.kind === 'walker')) a.take = 0;
  }
  a.st += dt; a.take += dt; if (a.jolt > 0) a.jolt = Math.max(0, a.jolt - dt * 2.2);
  if (!a.checked) life_findSeat(n);
  life_dt = dt; life_rest();
  life_cy = clamp(angDiff(Math.atan2(cat.pos.x - n.pos.x, cat.pos.z - n.pos.z), n.yaw), -1.35, 1.35);
  life_cp = clamp(Math.atan2(1.5 * a.k - (cat.pos.y - n.pos.y), Math.max(dCat, 0.7)), -0.9, 0.6);
  if (st === 'sleep') life_sleep(n, a);
  else if (st === 'mind') life_mind(n, a, dCat);
  else if (st === 'walk') life_walk(n, a, dCat);
  else if (st === 'distract') life_distract(n, a);
  else if (st === 'look') { life_look(n, a); if (a.take < 0.5) { const w = 1 - life_ss(0.25, 0.5, a.take); life_pose(life_P.flail, w * 0.7); q.y += 0.1 * Math.sin(Math.PI * clamp(a.take / 0.3, 0, 1)); } }
  else if (st === 'return') life_return(n, a);
  else if (st === 'shoo') life_shoo(n, a);
  else if (st === 'gloat') life_gloat(n, a);
  else if (st === 'fume') life_fume(n, a);
  else life_stand(a, 1);
  if (n.def.showTool) q.tool = 1;
  // a start: woken, or spotting the cat. A hop with the arms flung out.
  if (a.jolt > 0) { const w = a.jolt; life_pose(life_P.flail, w * w); q.y += 0.2 * Math.sin(Math.PI * Math.min(1, (1 - w) * 1.6)); q.rate = 30; }
  // sitting (sleepers): hips back and down onto the seat, legs out, squared up to the chair
  const wantSit = a.seated && (st === 'sleep' || (st === 'mind' && n.awake < 0.7 && a.susp < 0.3)) && Math.hypot(n.pos.x - n.home.x, n.pos.z - n.home.z) < 0.4;
  a.sit += ((wantSit ? 1 : 0) - a.sit) * Math.min(1, (wantSit ? 3.5 : 10) * dt);
  if (a.sit > 0.002) {
    const s = a.sit, e = life_ss(0, 1, s);
    q.hy = life_mix(q.hy, a.seatY - a.hipY, e); q.hz = life_mix(q.hz, -0.3, e); q.hx *= 1 - e; q.hry *= 1 - e; q.hrz *= 1 - e; q.y *= 1 - e; q.rx *= 1 - e;
    q.llx = life_mix(q.llx, -1.25, e); q.sl = life_mix(q.sl, 0.7, e); q.lrx = life_mix(q.lrx, -1.4, e); q.sr = life_mix(q.sr, 1.25, e); q.llz = -0.14 * e; q.lrz = 0.14 * e;
    q.tx += 0.5 * Math.sin(Math.PI * s);   // lean forward on the way up or down
    q.yaw = angDiff(n.face, n.yaw) * life_ss(0, 0.6, s);
  }
  const k = a.fresh ? 1 : 1 - Math.exp(-q.rate * dt); a.fresh = false;
  a.y += (q.y - a.y) * k; a.yaw += angDiff(q.yaw, a.yaw) * k;
  g.position.set(n.pos.x, n.pos.y + a.y * a.k, n.pos.z);
  g.rotation.x += (q.rx - g.rotation.x) * k; g.rotation.z += (q.rz - g.rotation.z) * k; g.rotation.y = n.yaw + a.yaw;
  life_applyRig(r, a, k);
}

/* ---------------- dogs ---------------- */
const life_d = { y: 0, rx: 0, rz: 0, fl: 0, fr: 0, hl: 0, hr: 0, hx: 0, hy: 0, hz: 0, hry: 0, hrz: 0, tx: 0, tz: 0, ex: 0, ez: 0, rate: 12 };
const life_DOG = {
  lie: { y: -0.14, rx: 0, fl: -1.15, fr: -1.15, hl: -1.05, hr: -1.05, hy: -0.15, hz: 0.03, hx: 0.12, tx: -0.75, ex: 0.1, ez: 0 },
  sit: { y: -0.07, rx: -0.42, fl: 0.42, fr: 0.42, hl: -0.75, hr: -0.75, hy: 0, hz: 0, hx: 0.34, tx: -0.6, ex: -0.35, ez: 0.35 },
  tense: { y: -0.03, rx: 0.1, fl: -0.25, fr: -0.25, hl: 0.12, hr: 0.12, hy: -0.07, hz: 0.04, hx: 0.12, tx: 0.35, ex: 0.45, ez: -0.1 },
  bow: { y: -0.06, rx: 0.38, fl: -1.43, fr: -1.43, hl: -0.38, hr: -0.38, hy: 0, hz: 0, hx: -0.55, tx: 0.5, ex: -0.3, ez: 0.4 },
  rear: { y: 0.04, rx: -0.55, fl: -0.5, fr: -0.5, hl: 0.5, hr: 0.5, hy: 0, hz: 0, hx: 0.25, tx: 0.2, ex: 0.3, ez: 0.2 }
};
function life_dpose(P, w) { if (w <= 0) return; const d = life_d; for (const k in P) d[k] += (P[k] - d[k]) * w; }
function poseDog(n, dt) {
  const r = n.rig, a = n.anim, g = r.root, d = life_d, st = n.state, run = n.moving;
  if (st !== a.prev) { a.from = a.prev; a.prev = st; a.st = 0; }
  a.st += dt;
  for (const k in d) d[k] = 0; d.rate = 12;
  const cdx = cat.pos.x - n.pos.x, cdz = cat.pos.z - n.pos.z, dHome = Math.hypot(cat.pos.x - n.home.x, cat.pos.z - n.home.z);
  const low = cat.pos.y < CONFIG.npc.reachUp && cat.state !== 'air', cy = clamp(angDiff(Math.atan2(cdx, cdz), n.yaw), -1.2, 1.2);
  const bark = Math.pow(Math.max(0, Math.sin(T * 13 + a.seed * 9)), 4), wagF = Math.sin(T * 22), ld = Math.hypot(n.pos.x - n.home.x, n.pos.z - n.home.z);
  const strain = st === 'shoo' && ld > n.leash - 0.25 ? 1 : 0; a.strain += (strain - a.strain) * Math.min(1, 8 * dt);
  const playing = (st === 'fetch' && !run) || (st === 'rest' && n.busy > 0 && a.from === 'fetch' && a.st < 1.8) ? 1 : 0; a.bow += (playing - a.bow) * Math.min(1, 7 * dt);
  if (st === 'rest') {
    // lying down far from trouble, sitting up as the cat comes near, on his feet and bristling at the edge of the leash
    let lv = n.busy > 0 ? 0 : dHome < n.leash + (low ? 1.6 : 0.6) ? 2 : dHome < n.leash + 4.5 ? 1 : 0;
    a.lv += (lv - a.lv) * Math.min(1, 4 * dt); lv = a.lv;
    life_dpose(life_DOG.lie, 1); life_dpose(life_DOG.sit, life_ss(0, 1, lv)); life_dpose(life_DOG.tense, life_ss(1, 2, lv));
    const al = life_ss(0.3, 1, lv), calm = 1 - al, t = T + a.seed * 30;
    d.hry = cy * al; if (!low) d.hx -= 0.35 * al;                                 // watches the cat; looks up at it on a roof
    d.y += Math.sin(t * 2) * 0.008 * calm;                                        // breathing
    d.ez += Math.max(0, Math.sin(t * 1.3) - 0.9) * 6 * calm; d.hy += Math.max(0, life_wander(t, 3, a.seed)) * 0.06 * calm; d.hry += life_wander(t, 4, a.seed + 2) * 0.4 * calm;
    d.tz = Math.sin(t * 4) * 0.7 * life_win(life_fr(t / 6), 0.1, 0.5, 0.1) * calm + Math.sin(T * 6) * 0.35 * life_win(lv, 0.5, 1.5, 0.4) + Math.sin(T * 40) * 0.06 * life_ss(1.5, 2, lv);
    d.rz = Math.sin(T * 37) * 0.02 * life_ss(1.5, 2, lv); d.hrz = life_wander(t, 2.5, a.seed + 5) * 0.3 * life_win(lv, 0.6, 1.6, 0.3);   // a puzzled tilt
    if (n.busy > 0) { d.hx += 0.1 + Math.sin(T * 9) * 0.12; d.tz = wagF * 0.6; d.hry = Math.sin(T * 1.1) * 0.2; }   // busy with his ball
  } else if (st === 'gloat') {
    d.rx = -0.18; d.hx = -0.45 + bark * 0.3; d.y = 0.1 * Math.abs(Math.sin(n.t * 9)); d.tz = wagF * 0.9; d.tx = 0.4; d.ex = -0.3; d.fl = d.fr = 0.18; d.hl = d.hr = 0.18; d.rate = 22;
  } else if (run) {
    d.rate = 30;
    if (st === 'return') {     // a trot home: diagonal pairs, head and tail up
      const p = n.phase * 1.3, s = Math.sin(p); d.fl = d.hr = s * 0.6; d.fr = d.hl = -s * 0.6; d.y = Math.abs(s) * 0.035; d.hx = -0.15; d.tx = 0.4; d.tz = Math.sin(T * 9) * 0.5; d.ex = Math.abs(s) * 0.2;
    } else {                   // a bounding gallop, barking; joyful with flapping ears when it is a ball
      const p = n.phase * 1.25, f = Math.sin(p), h = Math.sin(p + 2.4), fun = st === 'fetch' ? 1 : 0;
      d.fl = f * 0.95; d.fr = Math.sin(p + 0.35) * 0.95; d.hl = h * 0.95; d.hr = Math.sin(p + 2.75) * 0.95;
      d.rx = Math.sin(p + 1.0) * 0.17; d.y = 0.07 + Math.sin(p + 0.3) * 0.07; d.hx = -0.15 - bark * 0.3 * (1 - fun) - d.rx; d.hz = bark * 0.05;
      d.tx = fun ? 0.3 : -0.5; d.tz = fun ? wagF * 0.8 : 0; d.ex = 0.5 + Math.sin(p) * (0.3 + 0.3 * fun); d.ez = fun * 0.4 * Math.abs(Math.sin(p));
    }
  } else {                     // standing his ground, barking with little lunges
    d.rate = 22; d.y = bark * 0.07; d.rx = -bark * 0.14; d.hx = -0.1 - bark * 0.35; d.hz = bark * 0.06; d.tx = 0.3; d.tz = Math.sin(T * 30) * 0.1; d.ex = 0.4; d.fl = d.fr = -0.15 - bark * 0.3; d.hry = cy * 0.8;
  }
  if (a.strain > 0.01) {       // at the end of the leash: up on his hind legs, front paws paddling
    const w = a.strain, pd = Math.sin(T * 17); life_dpose(life_DOG.rear, w); d.fl += pd * 0.55 * w; d.fr -= pd * 0.55 * w; d.y += bark * 0.06 * w; d.hx -= bark * 0.3 * w; d.tz = Math.sin(T * 30) * 0.12; d.hry = cy * 0.6;
  }
  if (a.bow > 0.01) {          // play-bow: chest down, rump up, tail going like mad
    const w = a.bow; life_dpose(life_DOG.bow, w); d.tz = wagF * 1.0 * w; d.y += Math.abs(Math.sin(T * 8)) * 0.05 * w; d.rz = Math.sin(T * 8) * 0.06 * w; d.hry = Math.sin(T * 5) * 0.25 * w; d.rate = 20;
  }
  const k = a.fresh ? 1 : 1 - Math.exp(-d.rate * dt), L4 = r.legs, hd = r.head; a.fresh = false;
  a.dy += (d.y - a.dy) * k;
  g.position.set(n.pos.x, n.pos.y + a.dy, n.pos.z); g.rotation.y = n.yaw; g.rotation.x += (d.rx - g.rotation.x) * k; g.rotation.z += (d.rz - g.rotation.z) * k;
  L4[0].rotation.x += (d.fl - L4[0].rotation.x) * k; L4[1].rotation.x += (d.fr - L4[1].rotation.x) * k; L4[2].rotation.x += (d.hl - L4[2].rotation.x) * k; L4[3].rotation.x += (d.hr - L4[3].rotation.x) * k;
  hd.position.y += (a.headY + d.hy - hd.position.y) * k; hd.position.z += (a.headZ + d.hz - hd.position.z) * k;
  hd.rotation.x += (d.hx - hd.rotation.x) * k; hd.rotation.y += (d.hry - hd.rotation.y) * k; hd.rotation.z += (d.hrz - hd.rotation.z) * k;
  r.tail.rotation.x += (a.tailX + d.tx - r.tail.rotation.x) * k; r.tail.rotation.z += (d.tz - r.tail.rotation.z) * Math.min(1, k * 2);
  if (r.ears) for (let i = 0; i < r.ears.length; i++) { const e = r.ears[i]; e.rotation.x += (a.earX + d.ex - e.rotation.x) * k; e.rotation.z += (a.earZ + (i ? 1 : -1) * d.ez - e.rotation.z) * k; }
}

/* ---------------- pigeons ---------------- */
// n.birds: Groups from makeBird, children of n.root (which sits at the flock centre). userData: a (angle), rr (radius), ph (phase), wings, head.
// n.landed is set true by the engine on the frame the flock comes back: the birds then flutter down to where they strut.
function life_wings(u, f) {   // f: 0 folded .. 1 wings fully raised (may be negative for the down-stroke)
  const w = u.wings; if (!w) return;
  for (let j = 0; j < w.length; j++) w[j].rotation.z = w[j].userData.life_z + (j ? 1 : -1) * f;
}
function poseBirds(n, dt) {
  const a = n.anim, st = n.state, B = n.birds;
  if (n.landed) { n.landed = false; a.land = 0; }
  if (st !== a.prev) {
    if (st === 'fly') for (let i = 0; i < B.length; i++) { const b = B[i], u = b.userData; u.life_x0 = b.position.x; u.life_y0 = b.position.y; u.life_z0 = b.position.z; }
    a.prev = st;
  }
  a.land += dt;
  if (st === 'away') return;
  const dC = Math.hypot(cat.pos.x - n.pos.x, cat.pos.z - n.pos.z), wary = 1 - life_ss(2.6, 4.2, dC), catA = Math.atan2(n.pos.x - cat.pos.x, n.pos.z - cat.pos.z), kT = Math.min(1, 10 * dt);
  for (let i = 0; i < B.length; i++) {
    const b = B[i], u = b.userData, hasW = u.wings && u.wings.length > 0, flap = Math.sin(T * 38 + u.ph * 3);
    let x, y, z, dir, pitch = 0, roll = 0, sc = u.life_s, sy = 1, wing = 0, hz = 0, hy = 0;
    if (st === 'fly') {
      // crouch, spring, then climb away outwards on beating wings, each on its own heading
      const t = Math.max(0, n.t - 0.05 * (i % 4)), out = u.a + Math.sin(u.ph * 5.3) * 0.7 + Math.sin(t * 3 + u.ph) * 0.25, dist = 2.6 * t + 0.9 * t * t, wob = Math.sin(t * 9 + u.ph) * 0.14 * Math.min(1, t * 3);
      x = u.life_x0 + Math.cos(out) * dist - Math.sin(out) * wob; z = u.life_z0 + Math.sin(out) * dist + Math.cos(out) * wob;
      y = u.life_y0 + 3.0 * t + 1.3 * t * t + (t > 0 ? flap * 0.03 : -0.02);
      dir = Math.atan2(Math.cos(out), Math.sin(out)); pitch = -0.7 * life_ss(0, 0.25, t) + 0.25 * life_ss(0.6, 1.3, t); roll = Math.sin(t * 5 + u.ph) * 0.3;
      wing = t > 0 ? 0.25 + flap * 1.05 : 0; if (!hasW) sy = 1 + flap * 0.5;
      sc *= 1 - 0.65 * life_ss(0.95, 1.3, n.t);
    } else {
      // strut a few steps, stop to peck, look about, sometimes hop
      const cyc = 4.2 + (u.ph % 1.3), wd = 1.7, tt = T * 0.9 + u.ph * 2.3, ci = Math.floor(tt / cyc), f = tt - ci * cyc, w = ci * wd + Math.min(f, wd);
      const a1 = w * 0.8 + u.ph, a2 = w * 1.1 + u.ph * 1.7, walking = f < wd && wary < 0.5, r0 = Math.min(u.rr + 0.1, n.r * 0.7);
      x = Math.cos(u.a) * r0 + 0.3 * Math.sin(a1); z = Math.sin(u.a) * r0 + 0.3 * Math.sin(a2); y = u.life_y;
      dir = Math.atan2(0.8 * Math.cos(a1), 1.1 * Math.cos(a2));
      if (walking) { hz = Math.sin(w * 26) * 0.022; roll = Math.sin(w * 13) * 0.14; }
      else if (f < wd + 1.5) { const pk = Math.pow(Math.max(0, Math.sin((f - wd) * 13.4)), 3) * (1 - wary); pitch = 0.85 * pk; hz = 0.02 * pk; }
      else {
        const g = f - wd - 1.5; dir += Math.sin(g * 3.1 + u.ph) * 0.7;
        if (ci % 3 === i % 3 && g < 0.32) { const hp = Math.sin(Math.PI * g / 0.32); y += 0.09 * hp; wing = 0.7 * hp; if (!hasW) sy = 1 + 0.25 * hp; }
      }
      if (wary > 0) { dir += angDiff(catA + Math.sin(u.ph * 3) * 0.6, dir) * wary; hy = 0.012 * wary; x += Math.sin(T * 14 + u.ph) * 0.012 * wary; }   // heads up, edging away from the cat
      if (a.land < 1.6) {   // fluttering down after a scare
        const tl = clamp((a.land - 0.08 * (i % 5)) / 0.95, 0, 1), h = 1 - life_ss(0, 1, tl);
        y += 2.6 * h; x += Math.cos(u.a) * 1.5 * h; z += Math.sin(u.a) * 1.5 * h; pitch = -0.6 * h; roll = Math.sin(T * 7 + u.ph) * 0.3 * h;
        if (h > 0.02) { wing = (0.3 + flap * 0.95) * Math.min(1, h * 6); if (!hasW) sy = 1 + flap * 0.45 * Math.min(1, h * 6); dir = Math.atan2(-Math.cos(u.a), -Math.sin(u.a)); }
        sc *= life_mix(0.4, 1, life_ss(0, 0.5, tl));
      }
    }
    u.life_dir += angDiff(dir, u.life_dir) * kT;
    b.position.set(x, y, z); b.rotation.y = u.life_dir; b.rotation.x += (pitch - b.rotation.x) * Math.min(1, 18 * dt); b.rotation.z += (roll - b.rotation.z) * kT;
    b.scale.set(sc, sc * sy, sc); life_wings(u, wing);
    if (u.head && u.life_hz !== undefined) { u.head.position.z = u.life_hz + hz; u.head.position.y = u.life_hy + hy; }
  }
}

/* ---------------- gondoliers ---------------- */
// a gondolier standing on a moving boat. r is the rig from makeHuman; the engine has shown his oar and set arms[1].rotation.x = -0.9.
// He faces along his boat and rows while it moves (the stroke reverses when the boat backs up); at a mooring he rests on the oar.
function life_rider(r) {
  const g = r.root, b = g.parent; g.rotation.order = 'YXZ';
  return r.anim = { seed: life_fr(Math.abs(g.position.x * 0.37 + g.position.z * 0.53 + (b ? b.position.x * 0.11 + b.position.z * 0.07 : 0))), k: g.scale.x, hipY: r.hips.position.y, tool: 1, y0: g.position.y,
    face: Math.abs(g.position.x) + Math.abs(g.position.z) > 0.01 ? Math.atan2(-g.position.x, -g.position.z) : 0, bx: b ? b.position.x : 0, bz: b ? b.position.z : 0, go: 0, dir: 1, ph: 0, fresh: true };
}
function poseRider(r, dt) {
  const a = r.anim || life_rider(r), q = life_q, g = r.root, b = g.parent;
  let v = 0, along = 0;
  if (b && dt > 0) { const dx = b.position.x - a.bx, dz = b.position.z - a.bz; a.bx = b.position.x; a.bz = b.position.z; v = Math.hypot(dx, dz) / dt; along = dx * Math.sin(a.face) + dz * Math.cos(a.face); }
  a.go += ((v > 0.05 ? 1 : 0) - a.go) * Math.min(1, 3 * dt); if (v > 0.05) a.dir += ((along >= 0 ? 1 : -1) - a.dir) * Math.min(1, 4 * dt);
  a.ph += dt * (1.5 + 0.7 * Math.min(v, 2.5)) * a.dir;
  const s = Math.sin(a.ph), c = Math.cos(a.ph), go = a.go, t = T + a.seed * 40;
  life_rest(); life_stand(a, 1 - go);
  // at rest: upright, one hand on the oar, the other on his hip, watching the canal
  life_pose(life_P.akimboL, 1); q.arx = -0.4; q.arz = 0.5; q.frx = -0.2; q.ny = life_wander(t, 2.8, a.seed) * 0.8; q.tool = 1;
  if (go > 0.001) {
    // the stroke: lean into the push with soft knees, both hands driving the oar forward, then swing back
    q.tx = life_mix(q.tx, 0.24 + 0.17 * s, go); q.ty = life_mix(q.ty, -0.2 + 0.14 * c, go); q.tz *= 1 - go;
    q.arx = life_mix(q.arx, -0.72 - 0.28 * s, go); q.arz = life_mix(q.arz, 0.6 + 0.14 * c, go); q.frx = life_mix(q.frx, -0.12 + 0.12 * c, go);
    q.alx = life_mix(q.alx, -0.95 - 0.3 * s, go); q.alz = life_mix(q.alz, 0.8, go); q.flx = life_mix(q.flx, -0.6 + 0.15 * c, go); q.flz *= 1 - go;
    q.nx = life_mix(q.nx, -0.18 - 0.1 * s, go); q.ny *= 1 - 0.6 * go; q.hx += 0.03 * c * go; q.rz = 0.035 * c * go; q.toolx = 0.12 * c * go;
    life_crouch(a, (0.16 + 0.09 * s) * go);
    q.llx -= 0.18 * go; q.lrx += 0.14 * go;   // one foot forward, braced
  }
  const k = a.fresh ? 1 : 1 - Math.exp(-10 * dt); a.fresh = false;
  g.rotation.y = a.face; g.rotation.x += (q.rx - g.rotation.x) * k; g.rotation.z += (q.rz - g.rotation.z) * k;
  g.position.y = a.y0;
  life_applyRig(r, a, k);
}
