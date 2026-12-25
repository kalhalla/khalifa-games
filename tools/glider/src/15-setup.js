const IS_TOUCH = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

// ---------- portal target: make_portals.py rewrites the next line ----------
const PORTAL = 'web';                            // 'web' | 'poki' | 'crazygames'
// portals forbid external links in-game; the web build keeps the share URL
const SHARE_URL = PORTAL === 'web' ? '\nhttps://khalifa.games/glider/' : '';
const portalHooks = {                            // Phase 2 fills these per SDK
  gameplayStart() {},
  gameplayStop() {},
};

const renderer = new THREE.WebGLRenderer({ antialias: true });
ATMO.renderer = renderer;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
// adaptive resolution: hold ~55+ fps by trading pixels, never effects popping
const DPR_MAX = Math.min(devicePixelRatio, ATMO.high ? 1.75 : 1.6), DPR_MIN = Math.min(DPR_MAX, ATMO.high ? 0.7 : 0.65);
let dprFloor = 0;
let dpr = DPR_MAX, dprEma = 16, dprHold = 120;
renderer.setPixelRatio(dpr);
function adaptResolution(ms) {
  if (ms > 100) return;                          // tab switch, not a slow frame
  dprEma += (ms - dprEma) * 0.05;
  if (--dprHold > 0) return;
  // still slow at the lowest resolution: this machine gets the light tier next time it loads
  if (ATMO.high && dpr <= DPR_MIN + 0.01 && dprEma > 28) { if (++dprFloor === 20) try { localStorage.setItem('glider.slow', '1'); } catch (e) {} } else dprFloor = 0;
  const want = dprEma > 21 ? dpr * 0.88 : dprEma < 17.5 ? dpr * 1.06 : dpr;
  const next = Math.max(DPR_MIN, Math.min(DPR_MAX, want));
  if (Math.abs(next - dpr) > 0.02) { dpr = next; renderer.setPixelRatio(dpr); CLOUDS.budget = Math.pow(dpr / DPR_MAX, 3); dprHold = 90; } else dprHold = 30;
}
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
let seed = 7;                                   // 7 = the fixed "classic" worlds
let wind = windForSeed(THREE, seed);
let mapId = 'alpine';
let world = createWorld(THREE, { seed, wind, map: mapId });
scene.add(world.group);
let air = createAir(THREE, world, { seed, wind, map: mapId });
scene.add(air.group);
let rings = createRings(THREE, world, { seed });
scene.add(rings.group);
let highProps = null;                           // built once, on first visit to the highlands
const hprops = () => (mapId === 'highland' ? (highProps || (highProps = createHighlandProps(THREE))) : null);
const stripOpts = () => ({ seed, wind, props: hprops(), places: seed === 7 ? PLACES[mapId] : null, decorate: s => decorateSite(s) });
let strips = createStrips(THREE, world, stripOpts());
scene.add(strips.group);
world.setTreeMask(strips.covers);

function rebuildWorld(id, newSeed) {
  if (id === mapId && newSeed === seed) return;
  for (const t of ATMO.worldTextures) t.dispose();   // not reachable by the scene walk below
  ATMO.worldTextures.length = 0;
  for (const g of [world.group, air.group, rings.group, strips.group]) {
    scene.remove(g);
    g.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material && o.material.dispose) o.material.dispose();
    });
  }
  mapId = id;
  seed = newSeed;
  wind = windForSeed(THREE, seed);
  world = createWorld(THREE, { seed, wind, map: mapId, props: hprops() });
  scene.add(world.group);
  air = createAir(THREE, world, { seed, wind, map: mapId });
  scene.add(air.group);
  rings = createRings(THREE, world, { seed });
  scene.add(rings.group);
  strips = createStrips(THREE, world, stripOpts());
  scene.add(strips.group);
  world.setTreeMask(strips.covers);
  scene.fog.color.copy(world.colors.skyHorizon);
}
CLOUDS.install(scene);
scene.fog = new THREE.Fog(world.colors.skyHorizon, 230, 3700);  // colour only: the haze curve itself is ATMO.hazeGLSL

const sun = new THREE.DirectionalLight(0xffecd0, 4.5);
sun.castShadow = true;
const SM = IS_TOUCH ? 1024 : 2048;
sun.shadow.mapSize.set(SM, SM);
sun.shadow.camera.left = -280; sun.shadow.camera.right = 280;
sun.shadow.camera.top = 280;   sun.shadow.camera.bottom = -280;
sun.shadow.camera.near = 50;   sun.shadow.camera.far = 1500;
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 1.3;       // flat-shaded low-poly: normal bias beats depth bias for acne
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight(0xc4cedb, 0x7f7a64, 2.0));

const glider = buildGlider();
AIRFRAME.updateEnv(world, mapId);
glider.traverse(o => { if (o.isMesh) o.castShadow = !o.material.transparent; });
scene.add(glider);

const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.5, 6000);

// ---------- view: chase or cockpit ----------
let cockpit = false;
let canopyMesh = null;
glider.traverse(o => { if (o.isMesh && o.material.transparent) canopyMesh = o; });
const Q_FLIP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
function applyView() {
  const nr = cockpit ? 0.1 : 0.5;                      // depth precision: only the cockpit needs a close near plane
  if (camera.near !== nr) { camera.near = nr; camera.updateProjectionMatrix(); }
  document.body.classList.toggle('cockpit', cockpit);
  if (canopyMesh) canopyMesh.visible = !cockpit;       // the glass would block the view
  cockpitGroup.visible = cockpit;
  for (const c of glider.children) if (c !== cockpitGroup) c.visible = !cockpit;
  const b = document.getElementById('btnView');
  if (b) b.textContent = cockpit ? 'CHASE' : 'COCKPIT';
}
function toggleView() { cockpit = !cockpit; applyView(); }

// ---------- pilot assist: on by default; T or the ASSIST button toggles it.
// Real mode is the same physics with the training wheels removed.
let assist = true;
let lastAirspeed = 30;
let lastPT = 0, lastRT = 0;
function applyAssist() {
  air.setAssist(assist);
  if (window.__gliderBooted) hintUntil = performance.now() + 4000;
  const el = document.getElementById('assistState');
  if (el) el.textContent = assist ? 'ON' : 'OFF';
  const btn = document.getElementById('btnAssist');
  if (btn) { btn.textContent = 'ASSIST ' + (assist ? 'ON' : 'OFF'); btn.classList.toggle('on', assist); }
}
function toggleAssist() { assist = !assist; applyAssist(); }

// ---------- flight state ----------
const TUNING = { LIFT: 0.022, DRAG: 0.0015, INDUCED: 0.06, ALIGN: 2.5, TRIM: 1.0, SMOOTH: 8, PITCH: 1.3, ROLL: 1.8, TURN: 1.1 };
const pos = new THREE.Vector3();
const vel = new THREE.Vector3();
const quat = new THREE.Quaternion();
let pitchRate = 0, rollRate = 0;
let distance = 0, flightTime = 0, dead = false, deadTimer = 0, scrapeFlash = 0, lastAir = 0, wasInLift = false;
// scoring: multiplier = 1 + ground-rush bonus + ring/save bonus (the latter decays)
let score = 0, multiplier = 1, grBonus = 0, bonus = 0, decayTimer = 0, chain = 0, peakMult = 1;
let thermalEntryAlt = null, ringFlash = 0, saveFlash = 0, panelShown = false;
// landing: rolling = on the ground bleeding speed; landed = run ended on a strip
let rolling = false, landed = false, landGrade = '', landBonusPct = 0;
const bests = { alpine: { dist: 0, time: 0, score: 0 }, coastal: { dist: 0, time: 0, score: 0 }, highland: { dist: 0, time: 0, score: 0 } };
try {  // persists on a real host; sandboxed previews just skip this
  const saved = JSON.parse(localStorage.getItem('glider.bests') || '{}');
  for (const k of ['alpine', 'coastal', 'highland']) if (saved[k]) Object.assign(bests[k], saved[k]);
} catch (e) {}
function saveBests() { try { localStorage.setItem('glider.bests', JSON.stringify(bests)); } catch (e) {} }

// ---------- daily flight: one seed per UTC day, same sky for everyone ----------
let daily = false;
function dailySeed() {
  const d = new Date();
  return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
}
const dailyMapId = s => (s % 2 ? 'alpine' : 'coastal');
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
function dailyLabel() {
  const d = new Date();
  return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()];
}
function todayStr() { return new Date().toISOString().slice(0, 10); }   // UTC
const MAP_NAMES = { alpine: 'ALPINE VALLEY', coastal: 'COASTAL ARCHIPELAGO', highland: 'HIGHLAND LOCHS' };
let dailyBest = { date: todayStr(), dist: 0, time: 0, score: 0 };
try {
  const s = JSON.parse(localStorage.getItem('glider.daily') || 'null');
  if (s && s.date === todayStr()) dailyBest = s;                        // stale days reset
} catch (e) {}
function saveDaily() { try { localStorage.setItem('glider.daily', JSON.stringify(dailyBest)); } catch (e) {} }
let deathMsg = '';
const pPrev = new THREE.Vector3();

