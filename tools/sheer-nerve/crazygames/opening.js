/* ---------- CrazyGames build: the first ride, wording by device, and the portal ---------- */
// Keys or thumbs: the device decides first, then whatever the player really uses
let IN = matchMedia('(hover:hover) and (pointer:fine)').matches ? 'keys' : 'touch', everIn = false;
const T = (keysText, touchText) => IN === 'keys' ? keysText : touchText;
const side1 = () => S.W ? 'right' : 'left', side2 = () => S.W ? 'left' : 'right';
function useInput(m) {
  everIn = true; if (m === IN) return; IN = m; words();
}
function words() {
  document.body.classList.toggle('keys', IN === 'keys'); shownTeach = '';
  $('again1').textContent = T('Press Space to ride again', 'Tap to ride again');
}
addEventListener('keydown', e => { if (!e.metaKey && !e.ctrlKey && !e.altKey) useInput('keys'); }, true);
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') useInput('touch'); else everIn = true; }, true);

/* the lessons. Each shows until it is done or its stretch of trail runs out; nothing here can hurt you */
let lesson = null, leanT = 0, praise = 0, shownTeach = '', waiting = false;
const inSchool = () => !!(K && K.school && R.s < K.school);
const cap = (...k) => k.map(q => '<kbd>' + q + '</kbd>').join('');
const LESSONS = [
  { id:'lean', on:() => R.s < K.L1, keys:() => cap('←','→') + '<span>Lean</span>', touch:() => '<i class="th slide"></i><span>Slide your ' + side2() + ' thumb to lean</span>' },
  { id:'jump', on:() => R.s >= K.L1 && R.s < K.L2, keys:() => cap('Space') + '<span>' + (held ? 'Let go on the white strip' : 'Hold') + '</span>', touch:() => '<i class="th' + (held ? ' lift' : '') + '"></i><span>' + (held ? 'Lift your thumb on the white strip' : 'Hold your ' + side2() + ' thumb down') + '</span>' },
  { id:'flip', on:() => R.air && R.big, keys:() => cap('Space') + '<span>Hold to flip</span>', touch:() => '<i class="th"></i><span>Press and hold to flip</span>' },
  { id:'pedal', on:() => R.s >= K.L3 && !R.air, keys:() => cap('↑') + '<span>Pedal hard</span>', touch:() => '<i class="th up"></i><span>' + (S.W ? 'Right' : 'Left') + ' thumb: press to pedal hard</span>' },
];
let done = {};
function teach(dt) {
  const box = $('teach'), live = inSchool() && R.mode === 'ride' && !home && !waiting;
  $('skip').hidden = !live;
  if (waiting) return;
  if (!live) { if (shownTeach) { shownTeach = ''; box.hidden = true; } return; }
  if (Math.abs(R.st) > .3) leanT += dt;
  const was = done.n || 0;
  if (leanT > .3) done.lean = 1;
  if (R.air && R.pop > 0 && !R.big && R.s >= K.L1) done.jump = 1;
  if (R.big && R.spun && Math.abs(R.turned) > 1.2) done.flip = 1;
  if (R.s >= K.L3 && R.go > .4) done.pedal = 1;
  done.n = (done.lean||0)+(done.jump||0)+(done.flip||0)+(done.pedal||0);
  if (done.n > was) { praise = .9; note('learn', Object.keys(done).filter(k => k !== 'n').pop()); burst(1500, .25, .25, 'bandpass'); }
  praise = Math.max(0, praise-dt);
  const l = LESSONS.find(q => q.on() && !done[q.id]), html = praise ? '<span class="ok">Got it</span>' : l ? l[IN]() : '';
  if (html !== shownTeach) { shownTeach = html; box.innerHTML = html; box.hidden = !html; }
}
/* the end of the lessons: the metres start here. If nobody has touched anything, wait for them */
function leaveSchool() {
  taught.flip = taught.go = taught.jump = 1; $('msg').style.opacity = 0; msgT = 0;
  K.fade = K.school; K.school = 0; run.base = -Math.round(R.s); run.shown = null; $('dist').hidden = $('best').hidden = false;
  if (!everIn) { waiting = true; $('teach').innerHTML = '<span>' + T('Press Space to ride', 'Tap to ride') + '</span>'; $('teach').hidden = false; $('skip').hidden = true; return; }
  if (!stats.school) { stats.school = 1; keep(); } note('learnt', done.n || 0);
  say('Now the real thing. How far can you get?', 2.6);
}
function firstRide() {
  home = false; playing(true); cam.fov = 64; cam.updateProjectionMatrix(); waiting = false; done = {}; leanT = praise = 0; shownTeach = ''; $('teach').hidden = true;
  SCHOOL = true; newRun(); SCHOOL = false; $('dist').hidden = $('best').hidden = true; portal(true);
}
function skipSchool() { stats.school = 1; everIn = true; $('teach').hidden = true; $('skip').blur(); newRun(); }
$('skip').onclick = () => { audio(); skipSchool(); };
$('learn').onclick = () => { audio(); stale = false; panel(false); firstRide(); $('learn').blur(); };
// a helping hand in the first big fall: whatever they do with the flip, it comes round in time
function helpLand(d) {
  const left = Math.max(.03, R.hit.t-R.airT), goal = slope(R.hit.s); let rem = (goal-R.a) % (2*Math.PI); if (rem < 0) rem += 2*Math.PI;
  if (rem > .1 && (!R.spun || rem/left > 5.6)) rem -= rem > Math.PI || rem/left > 5.6 ? 2*Math.PI : 0;
  R.w += (clamp(rem/left, -9, 9)-R.w)*(1-Math.exp(-18*d));
}

/* the portal. Their script is only asked for on their own pages, and never holds up play */
const CG = /(^|\.)crazygames\.com$/.test(location.hostname) || (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]cg=1\b/.test(location.search));
let cgWant = false, cgSent = false, cgOk = false;
function portal(on) {
  cgWant = on; if (!cgOk || cgSent === on) return; cgSent = on;
  try { const g = window.CrazyGames.SDK.game; on ? g.gameplayStart() : g.gameplayStop(); } catch (e) {}
}
if (CG) {
  const e = document.createElement('script'); e.src = 'https://sdk.crazygames.com/crazygames-sdk-v3.js'; e.async = true;
  e.onload = async () => { try { const s = window.CrazyGames.SDK; await s.init(); cgOk = true;
    try { const t = s.user.systemInfo.device.type; if (!everIn && t) { IN = t === 'desktop' ? 'keys' : 'touch'; words(); } } catch (x) {}
    portal(cgWant); } catch (x) {} };
  document.head.appendChild(e);
}
