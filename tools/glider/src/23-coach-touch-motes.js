// ---------- flight coach: contextual one-liners, assist mode only ----------
let coachTimer = 0, coachCooldown = 6;       // small startup delay
const coachShown = {};
function updateCoach(dt) {
  coachCooldown -= dt;
  if (coachTimer > 0) { coachTimer -= dt; if (coachTimer <= 0) $('coach').style.opacity = 0; }
  if (!assist || dead || launch) { $('coach').style.opacity = 0; coachTimer = 0; return; }
  if (coachCooldown > 0) return;
  const show = (key, msg, once = false) => {
    if (once && coachShown[key]) return;
    coachShown[key] = 1;
    $('coach').textContent = msg;
    $('coach').style.opacity = 1;
    coachTimer = 4.5; coachCooldown = 9;
  };
  const agl = pos.y - Math.max(0, world.height(pos.x, pos.z));
  const nt = air.nearestThermal(pos);
  if (flightTime < 8) show('start', IS_TOUCH
    ? 'Stick back climbs, forward dives — keep your speed up'
    : 'S pulls the nose up, W dives — keep your speed up', true);
  else if (lastAirspeed < 12 && agl > 25) show('stall', 'Too slow — nose down to recover speed');
  else if (lastAir > 2.5) show('lift', 'You are in lift — circle gently to stay inside it', true);
  else if (vel.y < -1.5 && nt && nt.dist > nt.thermal.radius && nt.dist < 650)
    show('seek', 'Sinking — the glowing column ' + (nt.dist | 0) + ' m away is rising air');
  else if (flightTime > 45) show('tuck', (IS_TOUCH ? 'Hold TUCK' : 'Hold SHIFT') + ' in a dive, then pull up to zoom-climb', true);
}

// ---------- flight school: four short lessons, ending on the strip ----------
// glide → turn → lift → land. Fixed seed so every student gets the same
// friendly sky; nothing is recorded to bests — practice never counts.
const SCHOOL_SEED = 41;            // verified: thermal near launch, strip in the first valley
let school = false;
let lesson = -1, lessonDist0 = 0, lessonThermal = null, lessonAlt = 0;

const gate = (() => {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(16, 1.3, 8, 30),
    new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.9 })
  );
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(2.5, 2.5, 220, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffd23a, transparent: true, opacity: 0.10,
      side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
    })
  );
  pillar.position.y = 90;
  g.add(ring, pillar);
  g.visible = false;
  return g;
})();
scene.add(gate);

const LESSON_TEXT = [
  'LESSON 1 · GLIDE — hold a steady nose, fly 350 m',
  'LESSON 2 · TURN — bank through the golden gate',
  'LESSON 3 · LIFT — ride the thermal up',
  'LESSON 4 · LAND — touch down on the strip: slow, wings level',
];
function placeGate() {
  F.set(0, 0, 1).applyQuaternion(quat);
  const hd = Math.atan2(F.x, F.z);
  // open the turn toward the river so the gate stays in the friendly valley
  const side = (world.riverCenter(pos.z + 300) - pos.x) > 0 ? 1 : -1;
  const a = hd + side * 0.55;
  const gx = pos.x + Math.sin(a) * 300, gz = pos.z + Math.cos(a) * 300;
  const gy = Math.max(Math.max(0, world.height(gx, gz)) + 35, pos.y - 30);
  gate.position.set(gx, gy, gz);
  gate.rotation.y = a;                       // ring faces the approach
  gate.visible = true;
}
function startLesson(n) {
  lesson = n;
  gate.visible = false;
  lessonThermal = null;
  if (n === 0) lessonDist0 = distance;
  if (n === 1) placeGate();
  $('objective').textContent = LESSON_TEXT[n] || '';
}
function updateSchool(dt) {
  if (!school || dead || rolling || inMenu || lesson < 0) return;
  if (lesson === 0 && distance - lessonDist0 >= 350) { playChime(1); startLesson(1); }
  else if (lesson === 1) {
    if (pos.distanceTo(gate.position) < 18) { playChime(2); startLesson(2); }
    else if (pos.z > gate.position.z + 280) placeGate();   // sailed past: a fresh gate, no shame
  } else if (lesson === 2) {
    if (!lessonThermal || Math.hypot(pos.x - lessonThermal.x, pos.z - lessonThermal.z) > 950) {
      const nt = air.nearestThermal(pos);
      if (nt) {
        lessonThermal = nt.thermal;
        lessonAlt = Math.min(lessonThermal.top - 30, Math.max(lessonThermal.ground + 140, pos.y + 80));
        $('objective').textContent = 'LESSON 3 · LIFT — circle in the thermal up to ' + Math.round(lessonAlt) + ' m';
      }
    }
    if (lessonThermal && pos.y >= lessonAlt) { playChime(3); startLesson(3); }
  }
  // lesson 4 completes in groundRoll: a landing while in school graduates
}

// ---------- mobile controls ----------
(function setupTouch() {
  if (IS_TOUCH) document.body.classList.add('touch');
  const joy = $('joy'), knob = $('joyKnob'), RAD = 52;
  let joyId = null;
  const recentre = () => { touchPitch = 0; touchRoll = 0; knob.style.transform = 'translate(-50%, -50%)'; };
  function moveJoy(e) {
    const r = joy.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy) || 1, m = Math.min(1, d / RAD);
    dx = dx / d * m * RAD; dy = dy / d * m * RAD;
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    touchRoll = dx / RAD;        // stick right → roll right
    touchPitch = -dy / RAD;      // stick back (down) → pitch up
  }
  joy.addEventListener('pointerdown', e => { joyId = e.pointerId; joy.setPointerCapture(e.pointerId); moveJoy(e); e.preventDefault(); });
  joy.addEventListener('pointermove', e => { if (e.pointerId === joyId) moveJoy(e); });
  const endJoy = e => { if (e.pointerId === joyId) { joyId = null; recentre(); } };
  joy.addEventListener('pointerup', endJoy);
  joy.addEventListener('pointercancel', endJoy);

  function bindHold(el, on, off) {
    el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('pressed'); on(); });
    const up = () => { el.classList.remove('pressed'); off(); };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }
  bindHold($('btnTuck'), () => touchTuck = true, () => touchTuck = false);
  $('btnRestart').addEventListener('pointerdown', e => { e.preventDefault(); respawn(); });
  $('btnMaps').addEventListener('pointerdown', e => { e.preventDefault(); openMenu(); });
  $('btnAssist').addEventListener('pointerdown', e => { e.preventDefault(); toggleAssist(); });
  $('btnView').addEventListener('pointerdown', e => { e.preventDefault(); toggleView(); });
})();

// ---------- dust motes: ambient atmosphere around the glider ----------
const MOTES = 150, MOTE_HALF = 90;
const moteGeo = new THREE.BufferGeometry();
{
  const a = new Float32Array(MOTES * 3);
  for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * MOTE_HALF;
  moteGeo.setAttribute('position', new THREE.BufferAttribute(a, 3));
}
const motes = new THREE.Points(moteGeo, AIRFX.motes);
motes.frustumCulled = false;
scene.add(motes);
const wrap = (v, h) => ((v % (2 * h)) + 3 * h) % (2 * h) - h;
function updateMotes(dt) {
  const a = moteGeo.attributes.position.array;
  for (let i = 0; i < MOTES; i++) {
    a[i * 3]     += wind.x * 0.3 * dt;
    a[i * 3 + 1] += Math.sin(i * 1.7 + a[i * 3]) * 0.25 * dt;   // lazy bob
    a[i * 3 + 2] += wind.z * 0.3 * dt;
    a[i * 3]     = pos.x + wrap(a[i * 3] - pos.x, MOTE_HALF);
    a[i * 3 + 1] = pos.y + wrap(a[i * 3 + 1] - pos.y, MOTE_HALF * 0.6);
    a[i * 3 + 2] = pos.z + wrap(a[i * 3 + 2] - pos.z, MOTE_HALF);
  }
  moteGeo.attributes.position.needsUpdate = true;
}

