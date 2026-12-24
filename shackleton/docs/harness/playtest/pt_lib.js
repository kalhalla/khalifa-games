// Page-side helpers for the scripted full run. Evaluated inside the game
// closure through window.__shk (needs ?debug), so it can see game state.
// Everything goes through the game's own interaction code: candidates from
// _gatherCandidates(), their fire(), putDown() for carried parts.
window.__pt = (() => {
  // Freeze the game's own requestAnimationFrame loop: from here on only
  // __step (and frame() for a rendered shot) moves time, so runs repeat.
  if (!window.__rafFrozen) { window.__rafFrozen = true; window.requestAnimationFrame = () => 0; }
  const lab = (c) => typeof c.label === 'function' ? c.label() : c.label;
  const cands = () => _gatherCandidates().map(c => ({ c, label: lab(c) }));
  function floorY(x, z) {
    if (level.id === 'wreck') return WL_ORIGIN.y;
    let y = shackletonScene.getGroundY(x, z);
    try { const t = boxTopAt(x, z, 1e9); if (t > y && t < y + 6) y = t; } catch (e) { }
    return y;
  }
  // Put him `d` metres from (x, z), on the side he is already on, facing it.
  function goNear(x, z, d) {
    let dx = player.pos.x - x, dz = player.pos.z - z; const L = Math.hypot(dx, dz) || 1;
    dx /= L; dz /= L; const px = x + dx * d, pz = z + dz * d;
    player.pos.set(px, floorY(px, pz), pz); player.vel.set(0, 0, 0); player.grounded = true;
    player.heading = Math.atan2(x - px, z - pz); camYaw = player.heading;
    astronautRoot.position.copy(player.pos);
  }
  function place(x, z, heading) {
    player.pos.set(x, floorY(x, z), z); player.vel.set(0, 0, 0); player.grounded = true;
    if (heading != null) { player.heading = heading; camYaw = heading; }
    astronautRoot.position.copy(player.pos);
  }
  // Find a live candidate whose label matches, walk up to it, fire it.
  function act(re, opts) {
    opts = opts || {};
    re = new RegExp(re);
    let hit = cands().find(k => re.test(k.label || ''));
    if (!hit) return { ok: false, why: 'no candidate', have: cands().map(k => k.label) };
    if (!opts.stay) goNear(hit.c.x, hit.c.z, Math.min(0.9, (hit.c.r || 1.5) * 0.5));
    __step(2);
    hit = cands().find(k => re.test(k.label || ''));
    if (!hit) return { ok: false, why: 'gone after approach', have: cands().map(k => k.label) };
    if (!hit.c.fire) return { ok: false, why: 'info only', label: hit.label };
    hit.c.fire();
    return { ok: true, label: hit.label };
  }
  // Step until fn() is true (or n frames). Returns frames used, or -1.
  function until(fn, n) { for (let i = 0; i < (n || 600); i++) { if (fn()) return i; __step(1); } return fn() ? n : -1; }
  function settleReach(n) { return until(() => !reach.active || (reach.mode === 'hold' && !!interact.carry), n || 300); }
  const state = () => ({
    lvl: level.id, obj: (() => { const o = document.getElementById('objective-hud'); return o && o.classList.contains('on') ? o.textContent : ''; })(),
    pos: player.pos.toArray().map(v => +v.toFixed(1)),
    o2: +oxygen.percent.toFixed(0), cap: oxygen.capacity, dead: oxygen.dead,
    rescued: rescue.done, inWreck: wreckInterior.entered, panelReady: !!wreckInterior.panelReady, stab: wreckInterior.solved,
    s4: scene4.active, braceHeld: scene4.braceHeld, flyer: scene5.done,
    s6: scene6.active, power: scene6.power, cleared: scene6.cleared, aligned: scene6.aligned, ice: scene6.done,
    m01: shackletonMemory.hasFired('M01_HANDS'), m02: shackletonMemory.hasFired('M02_COLD_ROOM'), memActive: shackletonMemory.isActive(),
    demoEnd: demoEnd.active, card: demoEnd.card, carry: interact.carry ? interact.carry.name : null,
  });
  // The ice pocket: find the reflector yaw that puts light on the ice,
  // with the mirror on footing 1 aimed at the reflector.
  function solveIce() {
    const A = iceV2.A, F = iceV2.FOOT.find(f => f.id === 1), R = iceV2.R;
    const out = { u: R.u - F.u, v: R.v - F.v }, L = Math.hypot(out.u, out.v); out.u /= L; out.v /= L;
    const n = { u: out.u + 1, v: out.v }, nl = Math.hypot(n.u, n.v);          // bisector of -in (=(1,0)) and out
    A.mYaw = Math.atan2(-n.v / nl, n.u / nl);
    let best = null;
    for (let y = -Math.PI; y < Math.PI; y += 0.005) { A.rYaw = y; if (iceV2.trace().stage === 'r-ice') { best = y; break; } }
    if (best == null) return { ok: false, stage: (A.rYaw = -1.3, iceV2.trace().stage) };
    // centre of the working window
    let hi = best; for (let y = best; y < best + 1; y += 0.005) { A.rYaw = y; if (iceV2.trace().stage === 'r-ice') hi = y; else break; }
    A.rYaw = (best + hi) / 2;
    return { ok: true, mYaw: +A.mYaw.toFixed(3), rYaw: +A.rYaw.toFixed(3) };
  }
  // Walk up to a loose part and pick that one up (when several share a label).
  function pick(mesh) {
    const wp = mesh.getWorldPosition(new THREE.Vector3()); goNear(wp.x, wp.z, 0.9); __step(2);
    pickUp(mesh); return settleReach();
  }
  function shot() { frame(1 / 30); }
  return { pick, shot, cands: () => cands().map(k => k.label), act, until, settleReach, state, goNear, place, floorY, solveIce };
})();
'pt ready';
