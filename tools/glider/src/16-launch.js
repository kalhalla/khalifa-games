// ---------- launching: one state machine, several ways up ----------
// Every method plugs into LAUNCHERS[name]. While `launch` is set the flight model is
// off and the launcher owns pos / vel / quat; freeFlight() hands over to the real model.
//   arm(L)          put the glider at the start. L already has: site, method, phase 'ready',
//                   heading, dx, dz (unit vector along the runway), gy (glider rest height)
//   key(L)          Space / Enter / the button. Start it, or let go. Return nothing.
//   step(L, dt)     one fixed physics step (1/60). Call aimBasis() after setting quat.
//   hud(L)          banner text        button(L)   'LAUNCH' | 'RELEASE' | '' (hidden)
//   scenery(site)   optional Object3D that always stands at the site. Local axes: +Z along the
//                   runway, +X to its LEFT as you fly, y = 0 at site.h, origin at the strip centre
//   tick(dt, L)     visuals, every step, L = null when not launching with this method
//   rebase(dx, dz)  floating origin moved: subtract from any render-space x/z you keep. L.site is
//                   a private copy that the framework moves for you
//   clear()         restart / world change: hide and reset everything at once
const LAUNCHERS = {};
let launch = null;            // null in free flight
let launchK = null;           // where the next launch starts: null = in the air, a number = highland airfield, 'p:id' = a PLACES site
let landStrip = null, landHop = false;
let relFlash = 0, relText = '', trimT = 99;
const Q_YAW = new THREE.Quaternion(), Q_PITCH = new THREE.Quaternion(), V_UP = new THREE.Vector3(0, 1, 0), V_X = new THREE.Vector3(1, 0, 0);
const placeByK = k => (seed === 7 && PLACES[mapId] || []).find(p => (p.k !== undefined ? p.k : 'p:' + p.id) === k);
const launchMethod = s => s.method || (placeByK(s.k) || {}).method || 'winch';

function aimBasis() {
  F.set(0, 0, 1).applyQuaternion(quat); U.set(0, 1, 0).applyQuaternion(quat); R.set(1, 0, 0).applyQuaternion(quat);
}
function armLaunch() {
  const s = strips.field(launchK);
  if (!s) return false;
  const method = launchMethod(s);
  launch = { site: Object.assign({}, s), method, phase: 'ready', heading: s.heading, dx: Math.sin(s.heading), dz: Math.cos(s.heading), gy: s.h + 0.6 };
  vel.set(0, 0, 0);
  quat.setFromAxisAngle(V_UP, s.heading);
  LAUNCHERS[method].arm(launch);
  aimBasis();
  camPos.set(pos.x - launch.dx * 14, pos.y + 4, pos.z - launch.dz * 14);
  return true;
}
function launchKey() {
  if (!launch || inMenu || dead) return false;
  LAUNCHERS[launch.method].key(launch);
  return true;
}
function launchStep(dt) {
  lastAir = 0; lastPT = lastRT = 0;
  LAUNCHERS[launch.method].step(launch, dt);
}
// hand over to the flight model from the current pos / vel / quat
function freeFlight(text) {
  trimT = launch && launch.method === 'catapult' ? 0 : 99;
  launch = null; pitchRate = rollRate = 0;
  relFlash = 2.2; relText = text || '';
  playChime(1);
}
function clearLaunch() { launch = null; relFlash = 0; trimT = 99; for (const n in LAUNCHERS) LAUNCHERS[n].clear(); }
// A catapult lets go at 36 m/s, where the wings make three times the lift they need: hands off, the
// glider would zoom and wallow. Until the pilot takes the stick (or 7 s pass) hold a shallow climb,
// trading nothing: the speed stays, only its direction is eased.
function trimAfterShot(dt) {
  if (trimT > 7 || launch || dead || rolling) return;
  trimT += dt;
  if (Math.abs(lastPT) > 0.05) { trimT = 99; return; }
  const sp = vel.length(), hz = Math.hypot(vel.x, vel.z); if (sp < 15 || hz < 5) return;
  const now = Math.atan2(vel.y, hz), k = Math.min(1, (7 - trimT) / 3), lo = -0.06, hi = 0.13 - 0.022 * trimT;
  const to = Math.max(lo, Math.min(hi, now)), a = now + (to - now) * Math.min(1, 5 * k * dt);
  const f = Math.cos(a) * sp / hz; vel.set(vel.x * f, Math.sin(a) * sp, vel.z * f);
  aimBasis();
  const nose = Math.asin(Math.max(-1, Math.min(1, F.y)));
  quat.premultiply(Q_PITCH.setFromAxisAngle(V_X.set(-F.z, 0, F.x).normalize(), (Math.max(lo, Math.min(hi, nose)) - nose) * Math.min(1, 5 * k * dt)));
  V_X.set(1, 0, 0);
}
function tickLaunch(dt) {
  relFlash = Math.max(0, relFlash - dt);
  for (const n in LAUNCHERS) LAUNCHERS[n].tick(dt, launch && launch.method === n ? launch : null);
}
function rebaseLaunch(dx, dz) { if (launch) { launch.site.x -= dx; launch.site.z -= dz; } for (const n in LAUNCHERS) LAUNCHERS[n].rebase(dx, dz); }

// everything that stands at a site, built once and shown whenever the strip is live
const siteScenery = new Map();
function decorateSite(s) {
  const key = mapId + s.k;
  let g = siteScenery.get(key);
  if (!g) {
    g = new THREE.Group();
    const p = Object.assign({}, placeByK(s.k), s, { method: launchMethod(s), map: mapId });
    for (const f of [LAUNCHERS[p.method].scenery, typeof dressSite === 'function' && dressSite]) { const o = f && f(p); if (o) g.add(o); }
    // the generator's own fields go on for ever: keep the last few and free the rest
    if (siteScenery.size > 9) for (const [k, o] of siteScenery) if (!o.parent && !o.userData.named) {
      o.traverse(m => { if (m.geometry) m.geometry.dispose(); }); siteScenery.delete(k); break;
    }
    g.userData.named = !!placeByK(s.k);
    siteScenery.set(key, g);
  }
  g.position.set(s.x, s.h, s.z); g.rotation.set(0, s.heading, 0);
  return g;
}

// a site costs a couple of dozen draws: skip it once it is well behind, or too far off to make out
function cullSites() {
  const dx = Math.sin(Math.atan2(vel.x, vel.z)), dz = Math.cos(Math.atan2(vel.x, vel.z));
  for (const g of siteScenery.values()) {
    const x = g.position.x - camera.position.x, z = g.position.z - camera.position.z, d = Math.hypot(x, z);
    g.visible = d < 420 || d < 1500 && (inMenu || x * dx + z * dz > -260);
  }
}

// mission banner + the LAUNCH / RELEASE button
const ARROWS = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
let launchUi = '';
function nextField() {                             // nearest place to land ahead that is not where we started
  let best = null, bd = 1e9;
  const see = f => { if (!f || f.k === launchK || f.z < pos.z + 120) return; const d = Math.hypot(f.x - pos.x, f.z - pos.z); if (d < bd) { bd = d; best = f; } };
  if (mapId === 'highland') { const k = world.airfieldIndex(pos.z); for (let i = 0; i < 3; i++) see(strips.field(k + i)); }
  for (const p of PLACES[mapId]) if (p.k === undefined) see(strips.field('p:' + p.id));
  return best && { f: best, d: bd };
}
function updateLaunchHUD() {
  const L = launch, b = L ? LAUNCHERS[L.method].button(L) : '', ui = b + (L ? L.phase === 'ready' : '');
  if (ui !== launchUi) {
    launchUi = ui;
    document.body.classList.toggle('launchReady', !!L && L.phase === 'ready');
    document.body.classList.toggle('launchWire', !!b && L.phase !== 'ready');
    $('btnLaunch').textContent = b || 'LAUNCH';
  }
  if (school || daily || inMenu) return;
  let t = '';
  if (L) t = LAUNCHERS[L.method].hud(L);
  else {
    const n = nextField();
    if (n) {
      const rel = Math.atan2(n.f.x - pos.x, n.f.z - pos.z) - Math.atan2(F.x, F.z);
      // screen-left is world +X when flying +Z, so a positive bearing points LEFT
      const p = placeByK(n.f.k);
      t = (p ? p.name.toUpperCase() : 'NEXT AIRFIELD') + ' ' + ARROWS[((Math.round(-rel / (Math.PI / 4)) % 8) + 8) % 8] + ' ' + (n.d / 1000).toFixed(1) + ' km';
    }
  }
  if ($('objective').textContent !== t) $('objective').textContent = t;
}

