// ---------- death panel + share ----------
function showDeathPanel() {
  panelShown = true;
  portalHooks.gameplayStop();
  const sc = Math.round(score);
  if (school) {
    $('deathTitle').textContent = 'FLIGHT SCHOOL';
    $('deathDist').textContent = 'every pilot bends one';
    $('deathSub').textContent = 'lesson ' + (lesson + 1) + ' of 4 — no harm done';
    $('deathBest').textContent = '';
    $('btnShare').textContent = 'SHARE';
    document.body.classList.add('dead');
    return;
  }
  $('deathTitle').textContent = daily ? 'DAILY FLIGHT · ' + dailyLabel() : MAP_NAMES[mapId];
  $('deathDist').textContent = (distance / 1000).toFixed(2) + ' km';
  $('deathSub').textContent = sc.toLocaleString('en') + ' pts · '
    + Math.round(flightTime) + ' s aloft · peak ×' + peakMult.toFixed(1);
  const b = daily ? dailyBest : bests[mapId];
  const bsc = Math.round(b.score);
  $('deathBest').textContent = newBest ? '\u2605 NEW BEST'
    : 'best ' + bsc.toLocaleString('en') + '  (' + (sc - bsc).toLocaleString('en') + ')';
  $('btnShare').textContent = 'SHARE';
  document.body.classList.add('dead');
}
function showLandedPanel() {
  panelShown = true;
  portalHooks.gameplayStop();
  const sc = Math.round(score);
  if (school) {
    $('deathTitle').textContent = '\u2605 FLIGHT SCHOOL COMPLETE';
    $('deathDist').textContent = landGrade + ' landing';
    $('deathSub').textContent = 'glide · turn · lift · land — you know the sky now';
    $('deathBest').textContent = 'pick a world and fly for real';
    try { localStorage.setItem('glider.school', '1'); } catch (e) {}
  } else {
    $('deathTitle').textContent = (daily ? 'DAILY FLIGHT · ' + dailyLabel() : MAP_NAMES[mapId]) + ' · LANDED';
    $('deathDist').textContent = (distance / 1000).toFixed(2) + ' km';
    $('deathSub').textContent = (landHop ? 'AIRFIELD REACHED · ' : '') + landGrade + ' touchdown +' + Math.round(landBonusPct * 100) + '% · '
      + sc.toLocaleString('en') + ' pts · ' + Math.round(flightTime) + ' s';
    const b = daily ? dailyBest : bests[mapId];
    const bsc = Math.round(b.score);
    $('deathBest').textContent = (newBest ? '\u2605 NEW BEST'
      : 'best ' + bsc.toLocaleString('en') + '  (' + (sc - bsc).toLocaleString('en') + ')')
      + (landHop ? ' · next launch from here' : '');
  }
  $('btnShare').textContent = 'SHARE';
  document.body.classList.add('dead');
}
function shareText() {
  const m = new Date(), mon = MONTHS[m.getUTCMonth()];
  const title = daily
    ? 'GLIDER \u2014 Daily ' + m.getUTCDate() + ' ' + mon.charAt(0) + mon.slice(1).toLowerCase()
    : 'GLIDER \u2014 ' + (mapId === 'alpine' ? 'Alpine Valley' : mapId === 'highland' ? 'Highland Lochs' : 'Coastal Archipelago');
  const stats = '\u{1FA82} ' + (distance / 1000).toFixed(2) + ' km · '
    + Math.round(score).toLocaleString('en') + ' pts · ' + Math.round(flightTime) + ' s aloft'
    + (landed ? ' · landed (' + landGrade.toLowerCase() + (landHop ? ', airfield to airfield' : '') + ')' : '');
  return title + '\n' + stats + (SHARE_URL ? SHARE_URL + (daily ? '?daily' : '') : '');
}
async function doShare() {
  const text = shareText();
  const ok = msg => { $('btnShare').textContent = msg; };
  if (navigator.share) {
    try { await navigator.share({ text }); ok('SHARED \u2713'); return; }
    catch (e) { if (e.name === 'AbortError') return; }    // sheet dismissed: not an error
  }
  try { await navigator.clipboard.writeText(text); ok('COPIED \u2713'); return; } catch (e) {}
  try {                                                    // ancient-browser fallback
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    document.execCommand('copy');
    ta.remove(); ok('COPIED \u2713');
  } catch (e) { ok('COPY FAILED'); }
}

// ---------- main loop ----------
const FIXED_DT = 1 / 60;
let accum = 0, last = performance.now();
function frame(now) {
  accum += Math.min((now - last) / 1000, 0.1);
  adaptResolution(now - last);
  ATMO.uniforms.uTime.value = (now / 1000) % 3600;
  last = now;
  if (inMenu) {
    accum = 0;
    const t = now / 1000 * 0.07;
    world.update(pos, FIXED_DT);
    air.update(pos, FIXED_DT, now / 1000);
    strips.update(pos, FIXED_DT, now / 1000);
    camera.position.set(pos.x + Math.sin(t) * 300, pos.y + 110, pos.z + Math.cos(t) * 300);
    camera.up.set(0, 1, 0);
    camera.lookAt(pos.x, Math.max(20, pos.y - 60), pos.z);
    camera.fov += (58 - camera.fov) * 0.05;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    crash.warmUp();
    hideLoader();
    requestAnimationFrame(frame);
    return;
  }
  if (paused) {                                          // frozen, but still painted
    accum = 0;
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
    return;
  }
  if (holdStart) accum = 0;                              // deep-link pre-start: hold physics
  while (accum >= FIXED_DT) {
    physicsStep(FIXED_DT * (crash.on ? crash.timeScale(FIXED_DT) : 1)); tickLaunch(FIXED_DT);   // slow-mo impact; landings run real time
    scrapeFlash = Math.max(0, scrapeFlash - FIXED_DT);
    accum -= FIXED_DT;
  }
  updateCoach(FIXED_DT);
  glider.position.copy(pos);
  glider.quaternion.copy(quat);
  crash.flexTick(); AIRFRAME.updateEnv(world, mapId);
  world.update(pos, FIXED_DT);
  air.update(pos, FIXED_DT, now / 1000);
  rings.update(pos, FIXED_DT, now / 1000);
  strips.update(pos, FIXED_DT, now / 1000);
  updateSchool(FIXED_DT);
  cullSites();
  updateMotes(FIXED_DT);
  updateAudio(now);
  // floating origin: every ~10 km, teleport the universe back toward zero so
  // float32 render math never degrades. Generation space keeps counting in
  // float64, so the terrain continues seamlessly — bit-exact, no pop.
  if (Math.abs(pos.x) > 10000 || Math.abs(pos.z) > 10000) {
    const dx = Math.trunc(pos.x / world.chunkSize) * world.chunkSize;
    const dz = Math.trunc(pos.z / world.chunkSize) * world.chunkSize;
    world.rebase(dx, dz); air.rebase(dx, dz); rings.rebase(dx, dz); strips.rebase(dx, dz);
    if (gate.visible) { gate.position.x -= dx; gate.position.z -= dz; }
    rebaseLaunch(dx, dz);
    pos.x -= dx; pos.z -= dz;
    camPos.x -= dx; camPos.z -= dz;
    crash.rebase(dx, dz);
  }
  sun.position.copy(pos).addScaledVector(world.sunDir, 560);
  sun.target.position.copy(pos);
  updateCamera(FIXED_DT);
  paintInstruments();
  updateCockpitProps();
  updateVVM();
  updateHUD();
  renderer.render(scene, camera);
  crash.warmUp();
  hideLoader();
  applyAssist();
  applyView();
  requestAnimationFrame(frame);
}
applyAssist();
applyView();
applyMute();
respawn();                                       // seed the menu fly-over position
window.__gliderBooted = true;
let loaderHidden = false;
function hideLoader() {
  if (loaderHidden) return;
  loaderHidden = true;
  $('loader').classList.add('done');
}
$('btnPauseHud').addEventListener('pointerdown', e => { e.preventDefault(); togglePause(); });
$('btnResume').addEventListener('click', resumeGame);
$('btnMute').addEventListener('click', e => { e.stopPropagation(); toggleMute(); });
$('menuMute').addEventListener('click', () => { startAudio(); toggleMute(); });
$('pause').addEventListener('click', e => { if (e.target === $('pause')) resumeGame(); });
$('mapAlpine').addEventListener('click', () => { startAudio(); openSites('alpine'); });
$('mapCoastal').addEventListener('click', () => { startAudio(); openSites('coastal'); });
