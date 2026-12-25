// ---------- input ----------
const keys = {};
let touchPitch = 0, touchRoll = 0, touchTuck = false;   // analog, from the joystick/buttons
let inMenu = false, holdStart = false, newBest = false;
// ---------- pause: explicit (P / button) and automatic (iframe blur) ----------
let paused = false;
function pauseGame() {
  if (paused || inMenu || dead || holdStart) return;
  paused = true;
  document.body.classList.add('paused');
  portalHooks.gameplayStop();
  if (actx) actx.suspend();
}
function resumeGame() {
  if (!paused) return;
  paused = false;
  document.body.classList.remove('paused');
  portalHooks.gameplayStart();
  if (actx) actx.resume();
}
function togglePause() { paused ? resumeGame() : pauseGame(); }
// portals embed the game in an iframe: losing focus must silence and freeze it
function onBlurred() {
  if (!inMenu && !dead && !holdStart) pauseGame();
  else if (actx) actx.suspend();                 // menus go quiet too
}
addEventListener('blur', onBlurred);
document.addEventListener('visibilitychange', () => { if (document.hidden) onBlurred(); });
addEventListener('focus', () => { if (!paused && actx) actx.resume(); });
function openMenu() {
  clearLaunch();
  inMenu = true;
  portalHooks.gameplayStop();
  document.body.classList.add('menu');
  glider.visible = false;
  $('bestAlpine').textContent = bests.alpine.dist > 0 ? 'best ' + (bests.alpine.dist / 1000).toFixed(2) + ' km' : 'not yet flown';
  $('bestCoastal').textContent = bests.coastal.dist > 0 ? 'best ' + (bests.coastal.dist / 1000).toFixed(2) + ' km' : 'not yet flown';
  $('bestHighland').textContent = bests.highland.dist > 0 ? 'best ' + (bests.highland.dist / 1000).toFixed(2) + ' km' : 'new · not yet flown';
  const ds = dailySeed(), dm = dailyMapId(ds);
  $('dailyMeta').textContent = dailyLabel() + ' · ' + MAP_NAMES[dm] + ' · same sky for everyone';
  $('dailyStripe').className = 'mapStripe ' + (dm === 'alpine' ? 'alpineStripe' : 'coastStripe');
  $('bestDaily').textContent = (dailyBest.date === todayStr() && dailyBest.score > 0)
    ? 'today\u2019s best ' + Math.round(dailyBest.score).toLocaleString('en')
    : 'not yet flown today';
  let grad = false;
  try { grad = !!localStorage.getItem('glider.school'); } catch (e) {}
  $('bestSchool').textContent = grad ? '\u2713 graduated' : 'new pilot? start here';
}
function startGame(id, asDaily, asSchool, site) {
  daily = !!asDaily;
  school = !!asSchool;
  holdStart = false;
  document.body.classList.remove('prestart');
  document.body.classList.toggle('school', school);
  document.body.classList.toggle('winch', !school && !daily);
  launchK = site !== undefined ? site : id === 'highland' ? 0 : null;     // chosen in the site picker
  if (school) { assist = true; applyAssist(); }            // training wheels on
  rebuildWorld(id, daily ? dailySeed() : (school ? SCHOOL_SEED : 7));
  inMenu = false;
  document.body.classList.remove('menu');
  $('dailyTag').style.display = daily ? '' : 'none';
  if (daily) $('dailyTagDate').textContent = dailyLabel();
  glider.visible = true;
  respawn();
  applyView();
}
function startDaily() { startGame(dailyMapId(dailySeed()), true); }
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (inMenu) {
    if (sitesFor) { if (e.code === 'Escape' || e.code === 'KeyM' || e.code === 'Backspace') closeSites(); else if (/^Digit[1-9]$/.test(e.code)) { startAudio(); pickSite(+e.code[5] - 1); } return; }
    if (e.code === 'Digit1') startGame('alpine', false, true);
    if (e.code === 'Digit2') { openSites('alpine'); return; }
    if (e.code === 'Digit3') { openSites('coastal'); return; }
    if (e.code === 'Digit4') { openSites('highland'); return; }
    if (e.code === 'Digit5') startDaily();
    return;
  }
  if ((e.code === 'Space' || e.code === 'Enter') && !paused && !e.repeat) { if (launchKey()) e.preventDefault(); }
  if (e.code === 'KeyP') { togglePause(); return; }
  if (paused) { if (e.code === 'KeyM') { resumeGame(); openMenu(); } return; }
  if (e.code === 'KeyR') respawn();
  if (e.code === 'KeyT') toggleAssist();
  if (e.code === 'KeyC') toggleView();
  if (e.code === 'KeyM') openMenu();
});
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ---------- physics ----------
const F = new THREE.Vector3(), U = new THREE.Vector3(), R = new THREE.Vector3();
const qTmp = new THREE.Quaternion(), vTmp = new THREE.Vector3(), acc = new THREE.Vector3();

function physicsStep(dt) {
  trimAfterShot(dt);
  updateBurst(dt);
  if (dead) {
    updateWreck(dt);
    deadTimer -= dt;
    if (deadTimer <= 0 && !panelShown) (landed ? showLandedPanel() : showDeathPanel());
    return;
  }
  if (rolling) { groundRoll(dt); return; }
  if (launch) { launchStep(dt); return; }                  // on the ground or on the wire

  // input → target rates → smoothed actual rates
  const kPitch = ((keys.KeyW || keys.ArrowUp) ? 1 : 0) - ((keys.KeyS || keys.ArrowDown) ? 1 : 0);
  // note: the world flies along +Z, so from the chase camera world +X is on
  // the SCREEN-LEFT. Positive roll (about local +Z) raises the +X wing, which
  // banks toward screen-left — hence D / stick-right maps to positive roll.
  const kRoll = ((keys.KeyD || keys.ArrowRight) ? 1 : 0) - ((keys.KeyA || keys.ArrowLeft) ? 1 : 0);
  let pT = Math.max(-1, Math.min(1, kPitch + touchPitch));
  const rT = Math.max(-1, Math.min(1, kRoll + touchRoll));
  // anti-stall (assist): fade out nose-up authority as airspeed decays AND as
  // the nose rises past ~30°, so a panicked full pull mushes instead of
  // departing into a ballistic zoom-stall. (F still holds last frame's value.)
  if (assist && pT < 0) {
    pT *= Math.max(0, Math.min(1, (lastAirspeed - 10) / 6));
    // speed-aware attitude ceiling: fast = pull as hard as you like (zoom
    // climbs intact); slow = the nose politely refuses to go ballistic
    const maxFy = Math.min(0.95, 0.3 + Math.max(0, lastAirspeed - 14) * 0.03);
    pT *= Math.max(0, Math.min(1, (maxFy - F.y) / 0.25));
  }
  lastPT = pT; lastRT = rT;
  pitchRate += (pT * TUNING.PITCH - pitchRate) * TUNING.SMOOTH * dt;
  rollRate  += (rT * TUNING.ROLL  - rollRate)  * TUNING.SMOOTH * dt;

  F.set(0, 0, 1).applyQuaternion(quat);
  U.set(0, 1, 0).applyQuaternion(quat);
  R.set(1, 0, 0).applyQuaternion(quat);

  const airspeed = Math.max(0, vel.dot(F));
  lastAirspeed = airspeed;
  const authority = Math.min(1, airspeed / 9);          // stall fades controls

  // orientation: local pitch + roll, then coordinated yaw about world up
  quat.multiply(qTmp.setFromAxisAngle(vTmp.set(1, 0, 0), pitchRate * authority * dt));
  quat.multiply(qTmp.setFromAxisAngle(vTmp.set(0, 0, 1), rollRate * authority * dt));
  const yaw = -TUNING.TURN * R.y * Math.min(1.6, airspeed / 22) * dt;
  quat.premultiply(qTmp.setFromAxisAngle(vTmp.set(0, 1, 0), yaw));
  // pitch trim: the nose weathervanes toward the flight path — unless the
  // player is actively pitching, in which case the stick wins
  const trimK = TUNING.TRIM * (assist && airspeed < 14 ? 1.8 : 1) * (1 - Math.min(1, Math.abs(pT)));
  if (vel.lengthSq() > 4 && trimK > 0) {
    qTmp.setFromUnitVectors(F, vTmp.copy(vel).normalize());
    quat.premultiply(new THREE.Quaternion().slerp(qTmp, Math.min(1, trimK * dt)));
  }
  // stall mush: nose drops gently when slow
  if (authority < 1) quat.multiply(qTmp.setFromAxisAngle(vTmp.set(1, 0, 0), 0.5 * (1 - authority) * dt));
  quat.normalize();

  // forces
  acc.set(0, -9.8, 0);
  lastAir = air.sample(pos);
  acc.y += assist ? (lastAir > 0 ? lastAir * 1.25 : lastAir * 0.7) : lastAir;
  const tucked = keys.ShiftLeft || keys.ShiftRight || touchTuck;
  const tkL = tucked ? 0.35 : 1, tkD = tucked ? 0.5 : 1;
  let lift = TUNING.LIFT * airspeed * airspeed * tkL * authority;
  lift *= Math.max(0.4, Math.abs(U.y));                  // banking spills lift
  acc.addScaledVector(U, lift);
  const drag = (TUNING.DRAG * tkD * vel.lengthSq() + lift * TUNING.INDUCED);
  if (vel.lengthSq() > 0.01) acc.addScaledVector(vTmp.copy(vel).normalize(), -drag);
  vel.addScaledVector(acc, dt);

  // the secret ingredient: carve velocity toward the nose
  const speed = vel.length();
  vel.lerp(vTmp.copy(F).multiplyScalar(speed), Math.min(1, TUNING.ALIGN * dt));

  const dz = vel.z * dt;
  pPrev.copy(pos);
  pos.addScaledVector(vel, dt);
  if (dz > 0) distance += dz;
  flightTime += dt;

  // --- scoring: rings, ground-rush, thermal-save, decay ---
  if (!dead) {
    const got = rings.tryConsume(pPrev, pos);
    if (got > 0) {
      chain += got; bonus += 0.5 * got; decayTimer = 5;
      vel.addScaledVector(F, 6 * got);                 // airspeed kick
      ringFlash = 0.6; playChime(chain);
    }
    const aglNow = pos.y - Math.max(0, world.height(pos.x, pos.z));
    if (aglNow > 0.4 && aglNow < 15 && vel.length() > 25) {   // ground rush
      grBonus += 0.1 * dt; decayTimer = 5;
    }
    const inTh = lastAir > 2.5;                          // thermal save
    if (inTh && thermalEntryAlt === null) thermalEntryAlt = pos.y;
    if (!inTh && thermalEntryAlt !== null) {
      if (pos.y - thermalEntryAlt > 100) { bonus += 1; decayTimer = 5; saveFlash = 1.4; }
      thermalEntryAlt = null;
    }
    decayTimer -= dt;
    if (decayTimer <= 0) {                               // bleed bonuses back toward 1x
      grBonus = Math.max(0, grBonus - 0.25 * dt);
      bonus   = Math.max(0, bonus   - 0.40 * dt);
      if (grBonus === 0 && bonus === 0) chain = 0;
    }
    multiplier = 1 + grBonus + bonus;
    if (multiplier > peakMult) peakMult = multiplier;
    if (dz > 0) score += dz * multiplier;
  }
  ringFlash = Math.max(0, ringFlash - dt);
  saveFlash = Math.max(0, saveFlash - dt);

  // wingtips, nose, tail, trees
  if (crash.airframe(dt)) return;

  // ground / water
  const ground = Math.max(0, world.height(pos.x, pos.z)); // water level caps at 0
  if (pos.y < ground + 0.6) {
    // a strip touchdown beats every other outcome: slow sink, wings level
    const onStrip = strips.query(pos.x, pos.z);
    if (onStrip && vel.y > -5.5 && Math.abs(U.y) > 0.85) {
      rolling = true; landStrip = onStrip;
      const sink = -vel.y;
      landGrade = sink < 1.2 ? 'BUTTER' : sink < 2.8 ? 'SMOOTH' : 'FIRM';
      landBonusPct = sink < 1.2 ? 0.10 : sink < 2.8 ? 0.06 : 0.03;
      pos.y = ground + 0.6;
      vel.y = 0;
      scrapeFlash = 0.4;
      spawnBurst(pos, vel, 0.2, false);
      playWhump(0.16 + Math.min(0.2, sink * 0.05));
      return;
    }
    const n = world.surfaceNormal(pos.x, pos.z);
    const gentle = n.y > (assist ? 0.86 : 0.92) && Math.abs(vel.y) < (assist ? 7 : 5) && world.height(pos.x, pos.z) > 0.4;
    if (gentle) {                                          // scrape
      pos.y = ground + 0.6;
      vel.multiplyScalar(0.7);
      if (vel.y < 0) vel.y = 0;
      scrapeFlash = 0.4;
      spawnBurst(pos, vel, 0.22, false);
    } else {
      crash.endRun(0);
    }
  }
}

// ---------- ground roll: friction to a stop, then the landed panel ----------
function groundRoll(dt) {
  const sp = vel.length();
  const decel = Math.min(sp / dt, 3.5 + 0.08 * sp);        // never reverses
  if (sp > 0.01) vel.addScaledVector(vTmp.copy(vel).normalize(), -decel * dt);
  pos.addScaledVector(vel, dt);
  const g = world.height(pos.x, pos.z);
  if (g < 0.4) {                                           // rolled off into water
    rolling = false;
    crash.endRun(0);
    return;
  }
  pos.y = g + 0.6;
  // settle: wings level, nose along the roll direction, slightly down
  if (vel.lengthSq() > 1) {
    qTmp.setFromUnitVectors(vTmp.set(0, 0, 1), F.copy(vel).normalize());
    quat.slerp(qTmp, Math.min(1, 3 * dt));
  }
  flightTime += dt;                                        // the clock runs to wheels-stop
  if (vel.length() < 1.2) {
    vel.set(0, 0, 0);
    rolling = false; landed = true;
    // highlands: reaching a different airfield is the mission — bank a
    // cross-country bonus and fly the next leg from here
    landHop = !!(landStrip && landStrip.k !== null && landStrip.k !== launchK);
    if (landHop) { landBonusPct += 0.25; launchK = landStrip.k; }
    score *= 1 + landBonusPct;                             // bank the run
    dead = true; deadTimer = 0.6; panelShown = false;      // reuse the panel flow, no wreck
    recordRun();
    playChime(2);
  }
}

// shared run-end bookkeeping: bests + daily, used by crash and landing alike
function recordRun() {
  if (school) { newBest = false; return; }                 // practice never counts
  const sc = Math.round(score);
  if (daily) {
    if (dailyBest.date !== todayStr())                     // UTC rolled over mid-session
      dailyBest = { date: todayStr(), dist: 0, time: 0, score: 0 };
    newBest = sc > dailyBest.score;
    dailyBest.dist = Math.max(dailyBest.dist, distance);
    dailyBest.time = Math.max(dailyBest.time, flightTime);
    dailyBest.score = Math.max(dailyBest.score, sc);
    saveDaily();
  } else {
    const best = bests[mapId];
    newBest = sc > best.score;
    best.dist = Math.max(best.dist, distance);
    best.time = Math.max(best.time, flightTime);
    best.score = Math.max(best.score, sc);
    saveBests();
  }
}

// ---------- audio: wind, vario, whump ----------
let actx = null, windGain, windFilter, varioOsc, varioGain, noiseBuf, masterGain;
let muted = false;
try { muted = localStorage.getItem('glider.muted') === '1'; } catch (e) {}
function applyMute() {
  if (masterGain) masterGain.gain.value = muted ? 0 : 1;
  try { localStorage.setItem('glider.muted', muted ? '1' : '0'); } catch (e) {}
  for (const id of ['btnMute', 'menuMute']) {
    const el = document.getElementById(id);
    if (el) el.textContent = muted ? 'SOUND OFF' : 'SOUND ON';
  }
}
function toggleMute() { muted = !muted; applyMute(); }
function startAudio() {
  if (actx) { if (actx.state === 'suspended') actx.resume(); return; }  // iOS re-suspends on backgrounding
  actx = new (window.AudioContext || window.webkitAudioContext)();
  masterGain = actx.createGain();
  masterGain.gain.value = muted ? 0 : 1;
  masterGain.connect(actx.destination);
  noiseBuf = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = actx.createBufferSource();
  src.buffer = noiseBuf; src.loop = true;
  windFilter = actx.createBiquadFilter(); windFilter.type = 'lowpass';
  windGain = actx.createGain(); windGain.gain.value = 0;
  src.connect(windFilter).connect(windGain).connect(masterGain);
  src.start();
  varioOsc = actx.createOscillator(); varioOsc.type = 'sine';
  varioGain = actx.createGain(); varioGain.gain.value = 0;
  varioOsc.connect(varioGain).connect(masterGain);
  varioOsc.start();
  if (actx.state === 'suspended') actx.resume();   // iOS: contexts are born suspended
}
function playWhump(vol = 0.5) {
  if (!actx) return;
  const src = actx.createBufferSource(); src.buffer = noiseBuf;
  const f = actx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 140; f.Q.value = 1.4;
  const g = actx.createGain();
  g.gain.setValueAtTime(0.0001, actx.currentTime);
  g.gain.exponentialRampToValueAtTime(vol, actx.currentTime + 0.06);
  g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.5);
  src.connect(f).connect(g).connect(masterGain);
  src.start(); src.stop(actx.currentTime + 0.6);
}
function playChime(chain) {
  if (!actx) return;
  const o = actx.createOscillator(); o.type = 'triangle';
  const g = actx.createGain();
  const base = 660 * Math.pow(2, Math.min(chain, 9) / 12);
  o.frequency.setValueAtTime(base, actx.currentTime);
  o.frequency.exponentialRampToValueAtTime(base * 1.5, actx.currentTime + 0.12);
  g.gain.setValueAtTime(0.0001, actx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.22, actx.currentTime + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.35);
  o.connect(g).connect(masterGain);
  o.start(); o.stop(actx.currentTime + 0.4);
}
function updateAudio(now) {
  if (!actx) return;
  crash.sound.tick();
  const speed = crash.on ? crash.sound.windSpeed() : vel.length();
  windGain.gain.value = Math.min(0.5, Math.pow(Math.max(0, speed - 8) / 60, 1.4) * 0.55);
  windFilter.frequency.value = 180 + speed * 28;
  const vy = vel.y;
  if (vy > 0.7 && !dead) {                        // rising chirps, faster with climb
    varioOsc.frequency.value = 420 + vy * 55;
    const pulse = Math.sin(now * 0.002 * Math.PI * (2.5 + vy * 0.7));
    varioGain.gain.value = pulse > 0 ? 0.05 : 0;
  } else if (vy < -3.5 && !dead) {                // sink moan
    varioOsc.frequency.value = 170;
    varioGain.gain.value = 0.028;
  } else varioGain.gain.value = 0;
}
addEventListener('keydown', startAudio, { once: false });
addEventListener('pointerdown', startAudio, { once: false });

// Stop the page/iframe from scrolling or bouncing under a drag — the joystick
// uses pointer events, which still fire after this preventDefault.
addEventListener('touchmove', e => e.preventDefault(), { passive: false });
addEventListener('gesturestart', e => e.preventDefault());      // iOS pinch-zoom

// ---------- camera ----------
const camPos = new THREE.Vector3(0, 130, -30);
const look = new THREE.Vector3();

function updateCamera(dt) {
  if (crash.on) { crash.cam.update(); return; }
  const speedNow = vel.length();
  if (cockpit) {
    // rigid attach: head position inside the canopy, attitude = the glider's
    camera.position.copy(pos).add(vTmp.set(0, 0.47, 1.40).applyQuaternion(quat));
    camera.quaternion.copy(quat).multiply(Q_FLIP);     // camera looks down -Z; nose is +Z
    const tF = 72 + 12 * Math.min(1, Math.max(0, (speedNow - 25) / 45));
    camera.fov += (tF - camera.fov) * Math.min(1, 3 * dt);
    camera.updateProjectionMatrix();
    camPos.copy(camera.position);                      // so switching back doesn't snap
    return;
  }
  const dir = vel.lengthSq() > 1 ? vTmp.copy(vel).normalize() : F;
  look.copy(pos).addScaledVector(dir, -11); look.y += 3.4;
  camPos.lerp(look, 1 - Math.exp(-4 * dt));
  camera.position.copy(camPos);
  camera.up.set(Math.sin(-R.y * 0.35), 1, 0).normalize(); // roll-coupled tilt
  camera.lookAt(pos.x + dir.x * 8, pos.y + dir.y * 8, pos.z + dir.z * 8);
  const speed = vel.length();
  const targetFov = 65 + 15 * Math.min(1, Math.max(0, (speed - 25) / 45));
  camera.fov += (targetFov - camera.fov) * Math.min(1, 3 * dt);
  camera.updateProjectionMatrix();
}

// ---------- HUD ----------
const $ = id => document.getElementById(id);
let varioShown = 0, hudTick = 0, hintUntil = 0;
function updateHUD() {
  const agl = pos.y - Math.max(0, world.height(pos.x, pos.z));
  $('dist').textContent = (distance / 1000).toFixed(2) + ' km';
  $('time').textContent = flightTime.toFixed(0) + ' s';
  $('mult').textContent = '×' + multiplier.toFixed(1);
  $('mult').style.color = multiplier > 1.05 ? '#ffd23a' : '';
  $('score').textContent = Math.round(score).toLocaleString();
  $('spd').textContent = vel.length().toFixed(0);
  $('alt').textContent = agl.toFixed(0);
  $('spd').style.color = (vel.dot(F) < 10 && !launch) ? '#ff5050' : '';
  const inLift = lastAir > 2.5 && !dead;
  if (inLift && !wasInLift) playWhump();
  wasInLift = inLift;
  $('msg').textContent = dead ? ''
    : relFlash > 0 ? relText
    : saveFlash > 0 ? '+SAVE  ·  +1×'
    : ringFlash > 0 ? 'RING ×' + chain
    : scrapeFlash > 0 ? 'scrape!'
    : inLift ? '▲ LIFT' : '';
  $('msg').style.color = dead ? '#ffe6b0' : relFlash > 0 ? '#9fdcf5' : (ringFlash > 0 || saveFlash > 0) ? '#ffd23a' : '#ffd9b0';
  updateLaunchHUD();
  // variometer: zero at nine o'clock, climb goes clockwise, like the real one
  varioShown += (Math.max(-8.4, Math.min(8.4, vel.y)) - varioShown) * 0.25;
  { const v = varioShown, a = (180 + v * 17) * Math.PI / 180, big = Math.abs(v * 17) > 180 ? 1 : 0;
    $('vneedle').setAttribute('transform', 'rotate(' + (v * 17).toFixed(1) + ' 50 50)');
    $('vfill').setAttribute('d', 'M6 50A44 44 0 ' + big + ' ' + (v > 0 ? 1 : 0) + ' ' + (50 + 44 * Math.cos(a)).toFixed(1) + ' ' + (50 + 44 * Math.sin(a)).toFixed(1));
    $('vfill').setAttribute('stroke', v >= 0 ? '#7ff09a' : '#ff8a72');
    const n = (vel.y >= 0.05 ? '+' : vel.y <= -0.05 ? '−' : '') + Math.min(99, Math.abs(vel.y)).toFixed(Math.abs(vel.y) < 9.95 ? 1 : 0); if ($('vnum').textContent !== n && (hudTick = (hudTick + 1) % 8) === 0) $('vnum').textContent = n; }
  $('right').classList.toggle('gone', flightTime > 14 && performance.now() > hintUntil);     // the key list has done its job
  // wind arrow relative to heading
  const rel = Math.atan2(air.wind.x, air.wind.z) - Math.atan2(F.x, F.z);
  $('warrow').style.transform = 'rotate(' + (-rel * 180 / Math.PI) + 'deg)';          // arrow drawn pointing up = blowing the way we fly
  // guidance compass: lesson goal in school, nearest thermal otherwise
  let gx = null, gz = null, glabel = 'lift';
  if (school && lesson === 1) { gx = gate.position.x; gz = gate.position.z; glabel = 'gate'; }
  else if (school && lesson === 3) {
    const ns = strips.nearest(pos);
    if (ns) { gx = ns.strip.x; gz = ns.strip.z; glabel = 'strip'; }
  } else {
    const nt = (assist || school) ? air.nearestThermal(pos) : null;
    if (nt) { gx = nt.thermal.x; gz = nt.thermal.z; }
  }
  $('liftbox').style.display = $('lmark').style.display = gx !== null ? '' : 'none';
  if (gx !== null) {
    const trel = Math.atan2(gx - pos.x, gz - pos.z) - Math.atan2(F.x, F.z);
    $('tarrow').style.transform = 'rotate(' + (-trel * 180 / Math.PI) + 'deg)';
    $('lmark').setAttribute('transform', 'rotate(' + (-trel * 180 / Math.PI).toFixed(1) + ' 50 50)');
    $('tlabel').textContent = glabel;
    $('tdist').textContent = (Math.hypot(gx - pos.x, gz - pos.z) | 0) + ' m';
  }
}

