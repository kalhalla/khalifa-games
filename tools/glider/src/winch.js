// ---------- winch: ride the cable up ----------
// A winch at the far end reels the cable in: ground roll, rotate, a steep climb on the wire,
// then release at the top (or early). The climb is flown on rails, a smoothstep height profile
// over the cable run, so it always hands over wings-level with flying speed.
const WINCH = { ACC: 7.5, V_ROT: 21, V_TOP: 30, HEIGHT: 0.52, HEIGHT_MAX: 200, REACH: 0.72 };
let cableFall = 0;
const cableEnd = new THREE.Vector3(), cableVel = new THREE.Vector3(), cableWinch = new THREE.Vector3();
const cable = (() => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9 * 3), 3));   // 9 points: a sagging line
  const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x23272e, transparent: true, opacity: 0.9 }));
  l.frustumCulled = false; l.visible = false;
  return l;
})();
scene.add(cable);
LAUNCHERS.winch = {
  arm(L) {
    const lp = strips.launchPoints(L.site);
    Object.assign(L, { x0: lp.start.x, z0: lp.start.z, run: lp.run, top: Math.min(WINCH.HEIGHT_MAX, lp.run * WINCH.HEIGHT), d: 0, d0: 0, span: 1, u: 0, v: 0 });
    cableWinch.set(lp.winch.x, L.site.h + 1.6, lp.winch.z);
    pos.set(lp.start.x, L.gy, lp.start.z);
    cable.visible = true; cableFall = 0;
  },
  key(L) {
    if (L.phase === 'ready') { L.phase = 'roll'; playWhump(0.25); }
    else if (L.phase === 'climb' && L.u > 0.12) releaseCable(false);
  },
  step: winchStep,
  hud: L => L.phase === 'ready' ? 'WINCH LAUNCH · ' + (IS_TOUCH ? 'tap LAUNCH' : 'press SPACE') : L.phase === 'roll' ? 'ALL OUT — wings level'
    : 'ON THE WIRE · ' + Math.round(pos.y - L.gy) + ' m' + (IS_TOUCH ? '' : ' · SPACE releases'),
  button: L => L.phase === 'ready' ? 'LAUNCH' : L.phase === 'climb' ? 'RELEASE' : '',
  scenery: () => null,                             // the truck is part of the highland airfield kit
  tick: winchCable,
  rebase(dx, dz) { cableWinch.x -= dx; cableWinch.z -= dz; cableEnd.x -= dx; cableEnd.z -= dz; if (launch && launch.method === 'winch') { launch.x0 -= dx; launch.z0 -= dz; } },
  clear() { cable.visible = false; cableFall = 0; },
};
function releaseCable(atTop) {
  const agl = pos.y - launch.gy;
  if (!atTop) {
    // letting go mid-climb: the nose comes down with the release, as a pilot
    // would fly it — hand over in a shallow climb instead of a 45° zoom
    const sp = vel.length(), ca = Math.min(0.16, Math.atan2(vel.y, Math.hypot(vel.x, vel.z)));
    vel.set(launch.dx * Math.cos(ca) * sp, Math.sin(ca) * sp, launch.dz * Math.cos(ca) * sp);
    quat.copy(Q_YAW.setFromAxisAngle(V_UP, launch.heading)).multiply(Q_PITCH.setFromAxisAngle(V_X, -ca));
  }
  freeFlight((atTop ? 'RELEASE  ·  ' : 'RELEASED EARLY  ·  ') + Math.round(agl) + ' m');
  cableFall = 2.4;                                         // the wire drops away on its drogue
  cableEnd.copy(pos); cableVel.copy(vel).multiplyScalar(0.3);
}

function winchStep(L, dt) {
  if (L.phase === 'ready') {
    vel.set(0, 0, 0);
  } else if (L.phase === 'roll') {
    L.v = Math.min(WINCH.V_ROT, L.v + WINCH.ACC * dt);
    L.d += L.v * dt;
    pos.set(L.x0 + L.dx * L.d, L.gy, L.z0 + L.dz * L.d);
    vel.set(L.dx * L.v, 0, L.dz * L.v);
    if (L.v >= WINCH.V_ROT) { L.phase = 'climb'; L.d0 = L.d; L.span = Math.max(60, L.run * WINCH.REACH - L.d); }
  } else {
    L.v = Math.min(WINCH.V_TOP, L.v + 2.4 * dt);
    const slope0 = L.top * 6 * L.u * (1 - L.u) / L.span;               // dy/dx of the profile
    L.u = Math.min(1, L.u + L.v * dt / (L.span * Math.sqrt(1 + slope0 * slope0)));
    const d = L.d0 + L.u * L.span;
    pos.set(L.x0 + L.dx * d, L.gy + L.top * L.u * L.u * (3 - 2 * L.u), L.z0 + L.dz * d);
    const sl = L.top * 6 * L.u * (1 - L.u) / L.span, n = 1 / Math.sqrt(1 + sl * sl);
    vel.set(L.dx * n * L.v, sl * n * L.v, L.dz * n * L.v);
  }
  // attitude: nose along the flight path, a little extra back-stick on the wire
  const climb = Math.atan2(vel.y, Math.hypot(vel.x, vel.z) || 1);
  Q_YAW.setFromAxisAngle(V_UP, L.heading);
  Q_PITCH.setFromAxisAngle(V_X, -(climb + (L.phase === 'climb' ? 0.07 * Math.sin(Math.PI * L.u) : 0)));
  quat.slerp(Q_YAW.multiply(Q_PITCH), Math.min(1, 5 * dt));
  aimBasis();
  lastAirspeed = L.v;
  if (L.phase === 'climb' && L.u >= 1) releaseCable(true);
}

// the wire itself: hook under the nose → winch drum, with a little sag;
// after release the free end drifts down and the line fades
function winchCable(dt, launch) {
  if (!launch && cableFall <= 0) { cable.visible = false; return; }
  cable.visible = true;
  let ex, ey, ez;
  if (launch) {
    vTmp.set(0, -0.45, 1.6).applyQuaternion(quat);
    ex = pos.x + vTmp.x; ey = pos.y + vTmp.y; ez = pos.z + vTmp.z;
    cable.material.opacity = 0.9;
  } else {
    cableFall -= dt;
    cableVel.y -= 6 * dt;
    cableVel.multiplyScalar(1 - 0.6 * dt);
    cableEnd.addScaledVector(cableVel, dt);
    cableEnd.lerp(cableWinch, 0.5 * dt);                   // still being wound in
    ex = cableEnd.x; ey = cableEnd.y; ez = cableEnd.z;
    cable.material.opacity = 0.9 * Math.max(0, Math.min(1, cableFall / 1.2));
  }
  const a = cable.geometry.attributes.position.array;
  const len = Math.hypot(ex - cableWinch.x, ey - cableWinch.y, ez - cableWinch.z);
  const sag = launch ? (launch.phase === 'ready' ? 0.012 : 0.004) * len : 0.05 * len;
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    a[i * 3]     = ex + (cableWinch.x - ex) * t;
    a[i * 3 + 1] = Math.max(cableWinch.y - 1.2, ey + (cableWinch.y - ey) * t - sag * 4 * t * (1 - t));
    a[i * 3 + 2] = ez + (cableWinch.z - ez) * t;
  }
  cable.geometry.attributes.position.needsUpdate = true;
}

