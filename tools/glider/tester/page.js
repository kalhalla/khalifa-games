// Injected at the end of the game's own module scope (see h.mjs): sees every top-level name of the build.
// Works on the live build too, which has no PLACES / LAUNCHERS.
const _rr = renderer.render.bind(renderer); let _cam = null, _t = performance.now(), __skip = false;
renderer.render = (s, c) => { if (__skip) return; if (_cam && c === camera) { c.position.set(..._cam.slice(0, 3)); c.up.set(0, 1, 0); c.lookAt(..._cam.slice(3, 6)); if (_cam[6]) { c.fov = _cam[6]; c.updateProjectionMatrix(); } c.updateMatrixWorld(); } _rr(s, c); };
window.requestAnimationFrame = () => 0;
{ const l = document.getElementById('loader'); if (l) l.style.display = 'none'; }
document.head.insertAdjacentHTML('beforeend', '<style>body.nohud > *:not(canvas) { display: none !important; }</style>');
const T = window.T = (() => {
  const hasSites = typeof PLACES !== 'undefined' && typeof LAUNCHERS !== 'undefined';
  const r2 = v => Math.round(v * 100) / 100, r1 = v => Math.round(v * 10) / 10;
  const hyp = Math.hypot, grd = (x, z) => Math.max(0, world.height(x, z));
  const errs = []; addEventListener('error', e => errs.push(e.message)); addEventListener('unhandledrejection', e => errs.push(String(e.reason)));

  // tag what a launcher puts at its site, so it can be told from the dressing
  if (hasSites) for (const n in LAUNCHERS) { const f = LAUNCHERS[n].scenery; if (f) LAUNCHERS[n].scenery = function (p) { const o = f.call(this, p); if (o) o.userData.__launcher = n; return o; }; }

  // ---------- trace every physics step ----------
  const TR = { steps: 0, hand: null, worst: 0, prevScore: 0, rec: null };
  const p0 = new THREE.Vector3(), v0 = new THREE.Vector3(), q0 = new THREE.Quaternion();
  const _ps = physicsStep;
  physicsStep = dt => {
    const had = launch, phase = had && had.phase; p0.copy(pos); v0.copy(vel); q0.copy(quat); TR.prevScore = score;
    _ps(dt); TR.steps++;
    const jump = hyp(pos.x - p0.x - (v0.x + vel.x) / 2 * dt, pos.y - p0.y - (v0.y + vel.y) / 2 * dt, pos.z - p0.z - (v0.z + vel.z) / 2 * dt);
    const sp = Math.abs(vel.length() - v0.length()), att = 2 * Math.acos(Math.min(1, Math.abs(quat.dot(q0)))) * 57.2958;
    if (had && !launch) { TR.hand = { jump, sp, att, dv: hyp(vel.x - v0.x, vel.y - v0.y, vel.z - v0.z), speed: vel.length(), agl: pos.y - grd(pos.x, pos.z), after: 0, phase, pitch: Math.asin(Math.max(-1, Math.min(1, F.y))) * 57.3 }; }
    else if (TR.hand && TR.hand.after < 10) { const h = TR.hand; h.after++; h.jump = Math.max(h.jump, jump); h.sp = Math.max(h.sp, sp); h.att = Math.max(h.att, att); }
    if (had) TR.worst = Math.max(TR.worst, jump);
    if (TR.rec) TR.rec(had);
  };
  // n real frames of 1/60 s, nothing drawn; stop early when until() is true. Returns frames run.
  function frames(n, until) { __skip = true; let i = 0; for (; i < n; i++) { if (until && until()) break; _t += 1000 / 60; accum = 1e-7; frame(_t); } __skip = false; return i; }
  function draw() { __skip = false; _t += 1000 / 60; accum = 1e-7; frame(_t); }
  const key = (code, up = true) => { dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true })); if (up) dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })); };

  function place(x, y, z, yaw = 0, speed = 30, pitch = 0) { launch = null; pos.set(x, y, z); quat.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')); vel.set(0, 0, speed).applyQuaternion(quat); pitchRate = rollRate = 0; aimB(); camPos.copy(pos).addScaledVector(vel, -0.36); camPos.y += 3.4; _cam = null; }
  function aimB() { F.set(0, 0, 1).applyQuaternion(quat); U.set(0, 1, 0).applyQuaternion(quat); R.set(1, 0, 0).applyQuaternion(quat); }

  // ---------- sites, read from the build ----------
  const keyOf = p => p.k !== undefined ? p.k : 'p:' + p.id;
  function sites() { const o = []; if (hasSites) for (const m in PLACES) for (const p of PLACES[m]) o.push({ map: m, k: keyOf(p), id: p.id, name: p.name, method: p.method, kind: p.k !== undefined ? 'airfield' : 'place' }); return o; }
  function start(map, k) { startGame(map, false, false, k); frames(3); }

  // ---------- geometry around the wings ----------
  const EXT = [[7.6, 0.42, 0.7], [-7.6, 0.42, 0.7], [0, -0.03, 3.55], [0, 0.2, -3.05], [3.8, 0.2, 0.7], [-3.8, 0.2, 0.7]];
  const TREE = { pine: [0.28, 1.6, 1.3, 5.85, 1.9, 1], scotsPine: [0.28, 5.9, 4.9, 7.9, 2.6, 0], birch: [0.18, 4.7, 2.7, 6.7, 1.45, 0], broadleaf: [0.36, 2.7, 2.1, 6.2, 2.8, 0], tower: [2.4, 20, 0, 0, 0, 0] };
  const e = new THREE.Vector3(), a1 = new THREE.Vector3(), b1 = new THREE.Vector3(), rc = new THREE.Raycaster();
  function extGap() { let g = 1e9; for (const p of EXT) { e.set(...p).applyQuaternion(quat).add(pos); g = Math.min(g, e.y - grd(e.x, e.z)); } return g; }
  function treeHit() {                       // wing line against every solid the game knows of
    const out = [], hits = []; if (world.solids) world.solids(pos.x, pos.z, 25, out);
    a1.set(-7.6, 0.42, 0.7).applyQuaternion(quat).add(pos); b1.set(7.6, 0.42, 0.7).applyQuaternion(quat).add(pos);
    for (const s of out) for (let i = 0; i <= 20; i++) {
      const x = a1.x + (b1.x - a1.x) * i / 20, y = a1.y + (b1.y - a1.y) * i / 20, z = a1.z + (b1.z - a1.z) * i / 20;
      if (s.box) { const dx = x - s.x, dz = z - s.z, u = dx * s.c - dz * s.sn, w = dx * s.sn + dz * s.c; if (Math.abs(u) < s.hx + 0.3 && Math.abs(w) < s.hz + 0.3 && y > s.y && y < s.y + s.top) { hits.push('building'); break; } continue; }
      const t = TREE[s.kind] || TREE.pine, h = (y - s.y) / s.s; let r = h < t[1] ? t[0] : 0;
      if (h > t[2] && h < t[3]) { const f = (h - t[2]) / (t[3] - t[2]); r = Math.max(r, t[4] * (t[5] ? 1 - f : Math.sqrt(1 - (2 * f - 1) ** 2))); }
      if (h > -1 && r > 0 && hyp(x - s.x, z - s.z) < r * s.s + 0.2) { hits.push(s.kind); break; }
    }
    return hits;
  }
  let cast = [];
  function gatherCast() {                    // drawn things near a site that are not ground, sky, glider or lines
    cast = []; const skip = new Set([world.group, air.group, rings.group, glider, motes]);
    const strip = new Set(); for (const g of strips.group.children) if (g.children && g.children[0] && g.children[0].geometry && g.children[0].geometry.attributes.aS) strip.add(g.children[0]);
    const walk = (o, tag) => { if (skip.has(o) || !o.visible) return; if (o.userData.__launcher) tag = 'launcher';
      if (o.isMesh && !strip.has(o) && o.geometry.attributes.position && !(o.material.transparent && o.material.blending === THREE.AdditiveBlending)) cast.push([o, tag]);
      for (const c of o.children) walk(c, tag); };
    for (const c of scene.children) walk(c, c === strips.group ? 'site' : 'loose');
    cast = cast.filter(([o, tag]) => { if (tag !== 'loose') return true; const s = o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere); return s && s.radius < 200; });
    return cast.length;
  }
  const L0 = [[0.15, 0.7], [0.45, 0.7], [0.9, 0.7], [0.45, 1.2]];
  function meshHit(names) {                  // rays along the wing, both ways, at three heights
    scene.updateMatrixWorld();                // nothing is drawn between steps, so three has not done it
    const tags = new Set();
    for (const [y, z] of L0) for (const s of [1, -1]) {
      a1.set(-7.7 * s, y, z).applyQuaternion(quat).add(pos); b1.set(s, 0, 0).applyQuaternion(quat);
      rc.set(a1, b1); rc.far = 15.4;
      for (const [o, tag] of cast) { if (!o.visible) continue; const h = rc.intersectObject(o, false); if (h.length) { const t = tag + (h.some(q => Math.abs(q.distance - 7.7) > 1.2) ? '' : ':centre'); tags.add(t); if (names) names.push(t + ' ' + (o.name || (o.parent && o.parent.name) || o.geometry.type) + ' @' + h[0].distance.toFixed(1)); } }
    }
    return [...tags];
  }

  // ---------- UI ----------
  const vis = id => { const el = document.getElementById(id); return !!el && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0; };
  const rect = el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
  function ui() { return { banner: $('objective').textContent, bannerOn: vis('objective'), btn: $('btnLaunch').textContent, btnOn: vis('btnLaunch'), msg: $('msg').textContent }; }
  function overlaps(id) {                    // which visible HUD boxes cover this one's text
    const el = $(id), rg = document.createRange(); rg.selectNodeContents(el); const q = id === 'btnLaunch' ? el.getBoundingClientRect() : rg.getBoundingClientRect(), out = [];
    if (q.left < 0 || q.right > innerWidth || q.top < 0 || q.bottom > innerHeight) out.push('off screen');
    for (const o of document.querySelectorAll('.hud, .tbtn, #joy, #btnLaunch, #btnPauseHud, #btnTuck, #btnMute, #coach')) {
      if (o === el || o.contains(el) || el.contains(o) || getComputedStyle(o).display === 'none' || getComputedStyle(o).opacity === '0' || !o.textContent.trim() && !o.classList.contains('tbtn') && o.id !== 'joy') continue;
      let rr = o.getBoundingClientRect(); if (o.classList.contains('hud')) { rg.selectNodeContents(o); rr = rg.getBoundingClientRect(); }
      if (rr.width && rr.left < q.right - 1 && rr.right > q.left + 1 && rr.top < q.bottom - 1 && rr.bottom > q.top + 1) out.push(o.id || o.className);
    }
    return out;
  }

  // ---------- what is standing about: for "left behind" checks ----------
  const base = new Set();
  const looseVisible = () => scene.children.filter(o => o.visible && o !== glider && ![world.group, air.group, rings.group, strips.group].includes(o));
  function noteBase() { base.clear(); for (const o of looseVisible()) base.add(o.uuid); }
  const extra = () => looseVisible().filter(o => !base.has(o.uuid)).map(o => (o.name || o.type) + (o.geometry ? ':' + o.geometry.type : ''));

  // relative positions of everything loose, plus site scenery: for the rebase check
  function snap() { scene.updateMatrixWorld(true); const m = {}, c = new THREE.Vector3(); let n = 0;
    const add = (o, id) => { if (!o.visible) return; if ((o.isMesh || o.isLine) && o.geometry.attributes.position) { const g = o.geometry; let x; if (o.isLine || !g.boundingSphere) { const a = g.attributes.position; x = c.set(a.getX(0), a.getY(0), a.getZ(0)); } else x = c.copy(g.boundingSphere.center); x.applyMatrix4(o.matrixWorld); m[id] = [o.name || (o.parent && o.parent.name) || o.geometry.type, x.x - pos.x, x.y - pos.y, x.z - pos.z]; n++; } o.children.forEach((q, i) => add(q, id + '/' + i)); };
    for (const o of looseVisible()) if (!base.has(o.uuid)) add(o, o.uuid); const own = launch && strips.field(launch.site.k); if (own) { if (own.visual) add(own.visual.group, 'strip'); if (own.deco) add(own.deco, 'site'); } m.__cam = ['camera', camPos.x - pos.x, camPos.y - pos.y, camPos.z - pos.z]; return m; }

  function launchState() { return launch && { method: launch.method, phase: launch.phase, k: launch.site.k }; }
  const tug = () => { const L = launch || {}, W = hasSites && LAUNCHERS.tow || {}; for (const o of [L.tug, L.tugPos, W.tug, W.tugPos, W.dbg && W.dbg.T]) { if (!o) continue; const v = typeof o === 'function' ? o() : o, q = v && (v.position || v.pos || v); if (q && q.x !== undefined && q.y !== undefined) return q; } return null; };

  // ---------- autopilot: straight in, flare, let it roll ----------
  let integ = 0;
  const fld = (k, rev) => { const s = strips.field(k); return rev && s ? Object.assign({}, s, { heading: s.heading + Math.PI }) : s; };
  function pilot(s, slope, aim) {
    const dx = Math.sin(s.heading), dz = Math.cos(s.heading), rx = pos.x - s.x, rz = pos.z - s.z;
    const u = rx * dx + rz * dz, w = rx * dz - rz * dx, agl = pos.y - grd(pos.x, pos.z) - 0.6, vh = hyp(vel.x, vel.z), gam = Math.atan2(vel.y, vh);
    const want = s.h + 0.6 + Math.max(0, aim - u) * slope;
    let gD = -Math.atan(slope) + Math.max(-0.12, Math.min(0.12, (want - pos.y) * 0.02));
    if (u > -s.len / 2 - 60 && agl < 9) gD = Math.max(gD, -(0.5 + agl * 0.42) / vh);
    const hd = Math.atan2(vel.x, vel.z); let he = s.heading - Math.max(-0.5, Math.min(0.5, w * 0.02)) - hd; he = Math.atan2(Math.sin(he), Math.cos(he));
    const bank = Math.max(-0.5, Math.min(0.5, -1.6 * he)) * (agl < 6 ? 0.4 : 1);
    integ = Math.max(-0.25, Math.min(0.25, integ + (gam - gD) * 0.03));
    touchPitch = Math.max(-1, Math.min(1, (gam - gD) * 9 + integ)); touchRoll = Math.max(-1, Math.min(1, (bank - R.y) * 3));
    touchTuck = agl > 12 && pos.y - want > 6;
  }
  const hands = () => { touchPitch = touchRoll = 0; touchTuck = false; };
  function approach(k, slope, dist = 500, rev) {  // put the glider on the approach, let the place stream in
    integ = 0; hands(); respawn(); const s0 = fld(k, rev), dx = Math.sin(s0.heading), dz = Math.cos(s0.heading), aim = -s0.len / 2 + Math.min(70, s0.len * 0.28);
    const a = -s0.len / 2 - dist, y = s0.h + 0.6 + (aim - a) * slope;
    const put = () => { const s = fld(k, rev); place(s.x + dx * a, y, s.z + dz * a, s.heading, 28, Math.atan(slope)); };
    put(); frames(50, () => { put(); return false; }); put();
    let clear = 1e9, at = 0; for (let u = a; u < -s0.len / 2; u += 10) { const s = fld(k, rev), c = s0.h + 0.6 + (aim - u) * slope - grd(s.x + dx * u, s.z + dz * u); if (c < clear) { clear = c; at = -s0.len / 2 - u; } }
    distance = 1000; score = 1000; bonus = grBonus = 0; decayTimer = 0;
    return { aim, clear: r1(clear), at: Math.round(at) };
  }
  let ratio = 0;
  function land(k, slope, rev) {
    const ap = approach(k, slope, 500, rev), o = { slope, rev: !!rev, pathClear: ap.clear, clearAt: ap.at }; let touch = null; ratio = 0;
    const n = frames(60 * 60, () => {
      if (dead) return true;
      const s = fld(k, rev); if (!rolling) { pilot(s, slope, ap.aim); if (vel.length() < 5) return true; } else if (!touch) { const dx = Math.sin(s.heading), dz = Math.cos(s.heading), rx = pos.x - s.x, rz = pos.z - s.z; touch = { u: Math.round(rx * dx + rz * dz), w: r1(rx * dz - rz * dx), len: s.len }; }
      return false;
    });
    const end = !landed && { u: 0, agl: r1(pos.y - grd(pos.x, pos.z)), log: dead ? JSON.stringify(crash.state().log.slice(0, 2)).slice(0, 160) : 'still flying or stopped short, v ' + r1(vel.length()) };
    if (end) { const s = fld(k, rev); end.u = Math.round((pos.x - s.x) * Math.sin(s.heading) + (pos.z - s.z) * Math.cos(s.heading)); o.end = end; }
    hands(); frames(50);
    Object.assign(o, { t: r1(n / 60), landed, dead, grade: landGrade, touch, hop: landHop, pct: r2(landBonusPct), ratio: r2(ratio), launchK, panel: panelShown ? { title: $('deathTitle').textContent, sub: $('deathSub').textContent, best: $('deathBest').textContent, on: document.body.classList.contains('dead') } : null });
    return o;
  }
  // score ratio of the landing step
  { const q = groundRoll; groundRoll = dt => { const was = landed, sc = score; q(dt); if (landed && !was) ratio = sc ? score / sc : 0; }; }

  function hash(a) { let h = 2166136261 >>> 0; const f = new Float32Array(1), u = new Uint32Array(f.buffer); for (const v of a) { f[0] = v; h = Math.imul(h ^ u[0], 16777619) >>> 0; } return h.toString(16); }
  function probe() { const o = [], t = [], s = [], v = new THREE.Vector3(); for (let z = -300; z < 9000; z += 71) for (let x = -800; x <= 800; x += 67) o.push(world.height(x, z)); for (let z = 0; z < 9000; z += 170) for (let x = -600; x <= 600; x += 90) { const a = air.sample(v.set(x, 120, z)); t.push(typeof a === 'number' ? a : (a && a.y) || 0); } const n = strips.nearest(pos); if (n) s.push(n.strip.x, n.strip.z, n.strip.h, n.strip.len, n.strip.wid); return { terrain: hash(o), lift: hash(t), strip: hash(s) }; }

  // ---------- composite checks (each returns plain data; the runner judges) ----------
  function checkStart(map, k) {
    start(map, k); gatherCast(); const names = [], L = launch;
    if (!L) return { launch: null };
    frames(60);
    const st = L.site, ov = []; for (let i = -4; i <= 4; i++) { const q = strips.query(st.x + L.dx * st.len * i / 9, st.z + L.dz * st.len * i / 9); if (!q || q.k !== k) ov.push(q ? String(q.k) : 'none'); }
    let rough = 0, wet = 0; for (let i = -10; i <= 10; i++) for (const j of [-0.45, 0, 0.45]) { const x = st.x + L.dx * st.len * i / 20.5 + L.dz * st.wid * j, z = st.z + L.dz * st.len * i / 20.5 - L.dx * st.wid * j, h = world.height(x, z); rough = Math.max(rough, Math.abs(h - st.h)); if (h < 0.5) wet++; }
    return { launch: launchState(), h: r2(pos.y - grd(pos.x, pos.z) - 0.6), rest: r2(pos.y - L.gy), ext: r2(extGap()), trees: treeHit(), mesh: meshHit(names), names: names.slice(0, 4), head: r2(Math.atan2(F.x, F.z) - st.heading), drift: r2(vel.length()), onStrip: (() => { const u = (pos.x - st.x) * L.dx + (pos.z - st.z) * L.dz, w = (pos.x - st.x) * L.dz - (pos.z - st.z) * L.dx; return Math.abs(u) < st.len / 2 + 60 && Math.abs(w) < st.wid / 2 + (launch.method === 'catapult' ? 20 : 0); })(), overlap: ov, rough: r2(rough), wet, ui: ui(), ovBtn: overlaps('btnLaunch'), ovBan: overlaps('objective'), wind: r2(wind.x * L.dx + wind.z * L.dz) };
  }
  // hands-off launch, then 25 s of nobody touching anything
  function checkLaunch(map, k) {
    start(map, k); gatherCast(); if (!launch) return { launch: null };
    const o = { minGap: 1e9, minExt: 1e9, hits: [], phases: [], btn: [], tugMin: null, vmax: 0 }, x0 = pos.x + 0, L = launch; let n = 0, last = ''; TR.worst = 0; TR.hand = null; const G0 = world.height(pos.x, pos.z);
    key('Space');
    const look = () => { o.minGap = Math.min(o.minGap, pos.y - grd(pos.x, pos.z) - 0.6); o.minExt = Math.min(o.minExt, extGap()); const t = tug(); if (t && launch) o.tugMin = Math.min(o.tugMin === null ? 1e9 : o.tugMin, t.y - grd(t.x, t.z)); };
    const t0 = TR.steps;
    n = frames(60 * 120, () => { if (!launch || dead) return true; look(); if (launch.phase !== last) { last = launch.phase; o.phases.push([last, TR.steps - t0]); } if (n++ % 6 === 0) { for (const h of [...treeHit().map(q => 'tree/' + q), ...meshHit()]) if (!h.endsWith(':centre') && !o.hits.some(q => q[0] === h)) o.hits.push([h, r1((TR.steps - t0) / 60)]); } return false; });
    o.steps = TR.steps - t0; o.t = r1(o.steps / 60); o.released = !launch; o.deadInLaunch = dead; o.gaveMsg = $('msg').textContent;
    if (launch) { o.stuck = launch.phase; return o; }
    o.relH = r1(pos.y - L.gy); o.relAgl = r1(pos.y - grd(pos.x, pos.z) - 0.6); o.relV = r1(vel.length()); o.pos = [pos.x, pos.y, pos.z]; o.worst = r2(TR.worst); o.run = Math.round(hyp(pos.x - L.site.x, pos.z - L.site.z));
    const agl = []; let t1 = TR.steps; o.freeGap = 1e9; let nx = 0;
    o.free = frames(1500, () => { const s = TR.steps - t1; if (s >= nx) { agl.push(Math.round(pos.y - grd(pos.x, pos.z) - 0.6)); nx += 300; } o.freeGap = Math.min(o.freeGap, pos.y - grd(pos.x, pos.z) - 0.6); return dead || landed; });
    agl.push(Math.round(pos.y - grd(pos.x, pos.z) - 0.6)); o.agl = agl; o.freeT = r1(o.free / 60); o.freeGap = r1(o.freeGap); o.dead = dead && !landed; o.landed = landed || rolling; o.stop = vel.length() < 4; o.crash = o.dead ? JSON.stringify(crash.state().log.slice(0, 1)).slice(0, 90) : '';
    o.hand = {}; for (const q in TR.hand) o.hand[q] = typeof TR.hand[q] === 'number' ? r2(TR.hand[q]) : TR.hand[q]; o.minGap = r2(o.minGap); o.minExt = r2(o.minExt); o.ui = ui(); return o;
  }
  // launcher visuals against physics on a fast (144 Hz) and a slow (30 Hz) screen: seconds of tick() per second of flight
  function checkRate(map, k, hz) { start(map, k); const W = LAUNCHERS[launch.method], f = W.tick; let sum = 0; W.tick = function (dt, L) { sum += dt; return f.call(this, dt, L); }; const s0 = TR.steps; __skip = true; for (let i = 0; i < hz * 2; i++) { _t += 1000 / hz; frame(_t); } __skip = false; W.tick = f; return r2(sum / ((TR.steps - s0) / 60)); }
  const clean = () => { const b = []; if (launch) b.push('launch still set'); if (vis('btnLaunch')) b.push('button showing'); if (!inMenu) if (document.body.classList.contains('launchReady') || document.body.classList.contains('launchWire')) b.push('body class left'); const x = extra(); if (x.length) b.push('left standing: ' + x.length + ' (' + [...new Set(x)].slice(0, 4).join(', ') + ')'); return b; };
  // release early / mash / restart / menu / pause at step n of a launch
  function runTo(map, k, n) { if (mapId !== map || inMenu) start(map, k); else { launchK = k; key('KeyR'); frames(2); } if (!launch) return 'no launch'; const at = { x: pos.x, y: pos.y, z: pos.z }; if (n > 0) { key('Space'); frames(n, () => !launch); } return at; }
  function checkEarly(map, k, n) {
    runTo(map, k, n); if (!launch) return { n, gone: true }; const ph = launch.phase, h = r1(pos.y - launch.gy); TR.hand = null; key('Space'); const at = !launch; frames(1);
    const o = { n, ph, h, let_go: at || !launch }; if (TR.hand === null && at) o.v = r1(vel.length());
    const m = frames(480, () => dead || landed); o.t = r1(m / 60); o.dead = dead && !landed; o.nan = !isFinite(pos.x + pos.y + pos.z + quat.x); o.end = launch ? 'still ' + launch.phase : landed || rolling ? 'landed' : dead ? 'crashed' : r1(pos.y - grd(pos.x, pos.z)) + ' m'; return o;
  }
  function checkMash(map, k, steps) { runTo(map, k, 0); let i = 0; let free = 0; const n = frames(steps + 300, () => { if (i++ % 4 === 0) key(i % 8 ? 'Enter' : 'Space'); return dead || !launch && ++free > 300; }); return { left: !!launch, dead: dead && !landed, n, agl: r1(pos.y - grd(pos.x, pos.z)), nan: !isFinite(pos.x + pos.y + quat.w) }; }
  function checkRestart(map, k, n) { const a = runTo(map, k, n), ph = launch ? launch.phase : 'free'; key('KeyR'); frames(2); const b = []; if (!launch) b.push('no launch after restart'); else { if (launch.phase !== 'ready') b.push('phase ' + launch.phase); const d = hyp(pos.x - a.x, pos.y - a.y, pos.z - a.z); if (d > 0.02) b.push('start moved ' + r2(d) + ' m'); if (!vis('btnLaunch') || $('btnLaunch').textContent !== 'LAUNCH') b.push('button ' + ui().btn); if (relFlash > 0) b.push('old message'); } return { ph, bad: b }; }
  function checkPause(map, k, n) {
    runTo(map, k, n); const ph = launch && launch.phase, b = []; key('KeyP'); const q = pos.clone(); if (vis('btnLaunch')) b.push('button showing while paused'); key('Space'); if (launch && launch.phase !== ph || !!launch !== !!ph) b.push('Space acted while paused');
    frames(40); if (pos.distanceTo(q) > 0) b.push('moved while paused'); key('KeyP'); frames(ph && ph !== 'ready' ? 240 : 2, () => pos.distanceTo(q) > 0 || !launch); if (ph && n > 0 && !launch && ph !== 'ready') { /* released on its own just now: fine */ } else if (ph && ph !== 'ready' && pos.distanceTo(q) === 0) b.push('did not resume'); if (paused) b.push('still paused'); return { ph: ph || 'free', bad: b };
  }
  function checkMenu(map, k, n) {
    runTo(map, k, n); const ph = launch ? launch.phase : 'free', b = []; key('KeyM'); frames(3); if (!document.body.classList.contains('menu')) b.push('menu did not open'); if (vis('btnLaunch')) b.push('button showing in menu');
    const inM = clean().map(q => 'in menu: ' + q); startGame(map, false, false, null); frames(3); b.push(...clean().map(q => 'after air start: ' + q)); return { ph, inM, bad: b };
  }
  function checkSwitch(map, k, n, to) { runTo(map, k, n); const ph = launch ? launch.phase : 'free'; key('KeyM'); startGame(to, false, false, null); frames(5); const b = clean(); if (mapId !== to) b.push('map ' + mapId); frames(120); if (dead) b.push('dead'); return { ph, bad: b }; }
  // rebase in the middle of a launch: the flight must be the same flight, and everything must come along
  function checkRebase(map, k, at, dummy) {
    const run = when => { runTo(map, k, 0); __rb0(); TR.worst = 0; key('Space'); let i = 0, s = null; const g = []; frames(60 * 120, () => { if (when >= 0 && i === when) { window.__rb = Math.max(world.chunkSize + 1, 1); if (Math.abs(pos.z) < window.__rb && Math.abs(pos.x) < window.__rb) g.push('not far enough'); } else window.__rb = 1e9; if (i === at + 2) s = snap(); i++; return !launch || dead; }); window.__rb = 0; return { i, s, end: [pos.x, pos.y, pos.z], v: vel.length(), g, site: launch ? 0 : 0 }; };
    const a = run(-1), z0 = strips.field(k).z, a2 = a.end[2] - z0, ax = a.end[0] - strips.field(k).x, b = run(at), f = strips.field(k), o = { at, note: b.g[0], shifted: Math.abs(f.z - z0) > 1, dSteps: b.i - a.i, dEnd: r2(hyp(b.end[0] - f.x - ax, b.end[1] - a.end[1], b.end[2] - f.z - a2)), dV: r2(b.v - a.v), dY: r2(b.end[1] - a.end[1]), jump: r2(TR.worst), left: [] };
    if (a.s && b.s) { for (const u in a.s) if (b.s[u]) { const d = hyp(b.s[u][1] - a.s[u][1], b.s[u][2] - a.s[u][2], b.s[u][3] - a.s[u][3]); if (d > (u === '__cam' ? 0.5 : 0.05)) o.left.push(a.s[u][0] + ' by ' + r1(d) + ' m'); } o.compared = Object.keys(a.s).length; }
    o.left = o.left.slice(0, 6); return o;
  }
  const __rb0 = () => { window.__rb = 1e9; };
  function siteObjectFollows() { return launch ? (() => { const f = strips.field(launch.site.k); return r1(hyp(f.x - launch.site.x, f.z - launch.site.z)); })() : null; }

  // is another site (or a dressed highland airfield) standing ahead of a point 1 km past this one?
  function nextAhead(s) { const f = strips.field(s.k), x = f.x + Math.sin(f.heading) * 1000, z = f.z + Math.cos(f.heading) * 1000, c = []; for (const q of sites()) if (q.map === s.map && q.k !== s.k) c.push([q.id, strips.field(q.k)]); if (s.map === 'highland') for (let i = 0; i < 14; i++) if (i !== s.k) c.push(['airfield ' + i, strips.field(i)]);
    for (const [n, q] of c) if (q) { const u = (q.x - x) * Math.sin(f.heading) + (q.z - z) * Math.cos(f.heading); if (u > -300 && Math.hypot(q.x - x, q.z - z) < 3400) return n; } return ''; }
  const info = () => { const r = renderer.info; return { calls: r.render.calls, tris: r.render.triangles, tex: r.memory.textures, geo: r.memory.geometries, programs: r.programs.length }; };
  const setCam = c => { _cam = c; };
  return { hasSites, r1, r2, grd, errs, TR, frames, draw, key, place, sites, start, keyOf, extGap, treeHit, gatherCast, meshHit, vis, rect, ui, overlaps, noteBase, extra, snap, launchState, tug, approach, land, pilot, hands, hash, probe, info, setCam, checkStart, checkLaunch, checkEarly, checkMash, checkRestart, checkPause, checkMenu, checkSwitch, checkRebase, checkRate, nextAhead, siteObjectFollows, clean, runTo, get ratio() { return ratio; }, ev: s => eval(s), get launch() { return launch; } };
})();
