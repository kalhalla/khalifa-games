// ============================================================ SCENE
// PACE runs the whole of the driving faster than the clock: speed, grip, braking, jumps and rivals together, so the balance holds.
// Online everybody must share it, so the slider only counts when racing alone.
const PACE = 1.69, pace = () => NET.on || DAY.live ? PACE : PACE * TUNE.pace;
const PORTAL = false/*@@portal@@*/;      // true in the CrazyGames build
const TUNE = { pace: 1, steer: 1, help: .7, cam: 1, turn: 14, rivals: 1 };
const DISK = (() => { try { const d = PORTAL && window.CGSDK && window.CGSDK.data; if (d && d.getItem && d.setItem) { d.getItem('dd76'); return d; } } catch (e) {} try { return localStorage; } catch (e) { return null; } })();
let store = {}; try { store = JSON.parse(DISK.getItem('dd76') || '{}') || {}; Object.assign(TUNE, store.tune); } catch (e) { store = {}; }
const save = () => { try { DISK.setItem('dd76', JSON.stringify({ ...store, tune: TUNE })); } catch (e) {} };
const scene = new THREE.Scene(); scene.background = new THREE.Color(ENV.haze); scene.fog = new THREE.Fog(linCol(ENV.haze), 130, 620);
const cam = new THREE.PerspectiveCamera(60, 1, .5, 1500);
let ren; try { ren = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true }); } catch (e) {
  if (!/[?&]nodraw\b/.test(location.search)) { $('menu').classList.add('show'); $('sub').textContent = 'THIS BROWSER CANNOT SHOW 3D GRAPHICS. TRY ANOTHER ONE.'; for (const n of ['go', 'friends', 'accept', 'name', 'tuneB']) $(n).hidden = true; return; }
  ren = { setPixelRatio() {}, setSize() {}, render() {}, shadowMap: {}, info: { render: {} } };   // ?nodraw: for testing rooms where there is no graphics card
}
let ratio = Math.min(devicePixelRatio, 2);
ren.setPixelRatio(ratio); ren.outputEncoding = THREE.sRGBEncoding; ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFShadowMap;
function size() { ren.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < 1 ? 66 : 48; cam.updateProjectionMatrix(); }
addEventListener('resize', size); size();
const hemi = new THREE.HemisphereLight(0xFFE8D0, 0xC07050, .62); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xFFE6C0, .95); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0012;
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 260 }); scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight(0xB8B0E0, .24); fill.position.set(-90, 40, 40); scene.add(fill);

function text(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
const FONT = "Anton,Impact,Haettenschweiler,'Arial Narrow Bold',sans-serif";
// ============================================================ WORLD
// One group of scenery for each track, built the first time it is wanted. The night track is the same desert with the lights on.
const LOOK = {
  noon:   { haze: ENV.haze, sky: [ENV.haze, 0xF6C99A, 0xE9C9AE, 0x7FB2B4], disc: [0xFFD877, 80, 190], hemi: [0xFFE8D0, 0xC07050, .62], sun: [0xFFE6C0, .95], fill: [0xB8B0E0, .24] },
  night:  { dark: 1, haze: 0x2A2145, sky: [0x3A2748, 0x6E3A55, 0x2E2550, 0x0A0E2A], disc: [0xF2E8D0, 52, 330], hemi: [0x9AA4E0, 0x6A4A58, .6], sun: [0xFFF0D2, .86], fill: [0x6A78D8, .3] },
  fair:   { haze: 0xCFE3E6, sky: [0xCFE3E6, 0xE9EEDC, 0x9CCBE0, 0x4E9CCB], disc: [0xFFF3C4, 60, 420], hemi: [0xF4F4E4, 0x7A8A50, .62], sun: [0xFFF2D6, .95], fill: [0xB0C4F0, .24], ground: [0x8A5C38, 0xA87347, 0x8FA04A, 0x7FA044], far: [0x6F9A58, .72], plant: 'pine' },
  fair2:  { haze: 0xF3D9A8, sky: [0xF3D9A8, 0xF7E3B4, 0xC9D9B8, 0x6FAEB4], disc: [0xFFE9A0, 80, 240], hemi: [0xFFF0D4, 0x8A8048, .62], sun: [0xFFE7B4, .98], fill: [0xB0B8E8, .24], ground: [0x8A5A3C, 0xA8744A, 0xA89A58, 0xB4AC6A], far: [0xA8A35A, .6], plant: 'hay' },
  ice:    { dark: 1, haze: 0x16283E, sky: [0x1E3C54, 0x2A5A6E, 0x162C4C, 0x060C20], disc: [0xF4F8FF, 44, 420], hemi: [0xA8C8F0, 0x4A6480, .66], sun: [0xF4F8FF, .84], fill: [0x58E0B0, .26], ground: [0x6FA4C4, 0x86B6D2, 0xC8DCEA, 0xD4E2EE], far: [0x86A8C4, .8], plant: 'pine', wall: 0xCFE4EE, lights: 1 },
  dusk:   { haze: 0xC98A9A, sky: [0xC98A9A, 0xF0A07A, 0xA87AA8, 0x3F4A86], disc: [0xFF9A5A, 120, 130], hemi: [0xF0C8D8, 0x80506A, .62], sun: [0xFFC49A, .9], fill: [0x8A90F0, .32], ground: [0x5E5560, 0x75697A, 0xB98A78, 0xC99A80], far: [0x8A5A80, .6] },
  sunset: { haze: 0xE8764A, sky: [0xE8764A, 0xF7A24E, 0xD8605A, 0x6A3A6A], disc: [0xFFE08A, 150, 120], hemi: [0xFFC8A0, 0x8A3A3A, .62], sun: [0xFFB070, 1.0], fill: [0xA070D0, .32], ground: [0x7E4234, 0x9A5540, 0xBE7850, 0xD09464], far: [0xA03A34, .6] },
  salt:   { haze: 0xEDEFEA, sky: [0xEDEFEA, 0xF4F1E6, 0xB9DCE4, 0x58A8C8], disc: [0xFFFFF0, 60, 460], hemi: [0xFFFDF4, 0xB8B0A0, .66], sun: [0xFFF8E6, .88], fill: [0xB0C8F0, .24], ground: [0xA8927A, 0xBBA68C, 0xD3C9B8, 0xDAD3C6], far: [0x9FB4C4, .7], plant: 'none' },
  swamp:  { haze: 0xA9B89A, sky: [0xA9B89A, 0xC9CFA0, 0x8FB09A, 0x4E7F7A], disc: [0xF7EFB0, 70, 240], hemi: [0xE8F0CC, 0x4A5A38, .64], sun: [0xFFF0B8, .84], fill: [0x90C0B0, .28], ground: [0x5A4630, 0x73593A, 0x6F7F3E, 0x5F7A40], far: [0x4F7350, .8], plant: 'pine' },
  storm:  { dark: 1, haze: 0x1C2C3A, sky: [0x24404E, 0x3E6A6E, 0x23384C, 0x0A1420], disc: [0xDCEBE4, 40, 380], hemi: [0x8AB4C8, 0x3A4A50, .6], sun: [0xE8FFF4, .84], fill: [0x58B0C8, .32], ground: [0x6A5A4E, 0x84705E, 0x8A8A6A, 0x8C9078], far: [0x3A5A60, .6] } };
// The newer tracks dress themselves: stands and signs wherever there is room round the outside, floodlights in the gaps
function dress(t) {
  const S = t.samp, near = (x, z) => { let m = 1e9; for (let i = 0; i < S.length; i += 2) m = Math.min(m, (S[i].x - x) ** 2 + (S[i].z - z) ** 2); return Math.sqrt(m); }, hw = t.w / 2 + 11, hd = t.d / 2 + 11; t.stands = []; t.boards = [];
  for (const [nx, nz, ry, L, E] of [[0, -1, 0, hw, hd], [0, 1, Math.PI, hw, hd], [-1, 0, Math.PI / 2, hd, hw], [1, 0, -Math.PI / 2, hd, hw]]) {
    const n = Math.max(1, Math.floor(L * 2 / 62)); for (let i = 0; i < n; i++) { const u = ((i + .5) / n - .5) * L * 2, P = k => [nz ? u : nx * k, nz ? nz * k : u]; let k = E + 7; const ok = k => [-16, -8, 0, 8, 16].every(e => { for (const back of [0, 7]) { const p = P(k + back); if (near(p[0] + (nz ? e : 0), p[1] + (nz ? 0 : e)) < 15.5) return false; } return true; }); if (!ok(k)) continue; while (k > 20 && ok(k - 2)) k -= 2; const [x, z] = P(k); if (t.stands.some(q => Math.hypot(q[0] - x, q[1] - z) < 36)) continue; t.stands.push([x, z, ry, 32]); const b = P(k + 13.5); if (i % 2 === 0) t.boards.push([b[0], b[1], ry, t.boards.length % 3]); } }
  t.lamps = []; if (LOOK[t.theme].dark) for (let n = 0; n < 12; n++) { let best = null; for (let i = 0; i < 160; i++) { const x = wr(-hw - 4, hw + 4), z = wr(-hd - 4, hd + 4), d = near(x, z); if (d < 13.5 || d > 24) continue; const far = Math.min(200, ...t.lamps.map(q => Math.hypot(q[0] - x, q[1] - z)), ...t.stands.map(q => Math.hypot(q[0] - x, q[1] - z) * 1.6)); if (!best || far > best[0]) best = [far, x, z]; } if (best && best[0] > 26) t.lamps.push(best.slice(1)); }
  const W = t.w + 90, H = t.d + 90; t.ground = [W, H, Math.max(1.27, Math.sqrt(W * H / 21500))]; t.map = Math.min(262 / (t.w + 20), 138 / (t.d + 20)); t.orbit = [Math.max(50, Math.max(t.w, t.d) * .3), 24 + Math.max(t.w, t.d) * .05];
}
function setTrack(n) {
  const t = TRACKS[n] || TRACKS[0]; if (t === TK) return; if (TK && TK.world) TK.world.visible = false; TK = t; LEN = t.len; LAPS = t.laps; SAMP = t.samp; PASS = t.pass; RAMPS = t.ramps_;
  // keep the three tracks used last, throw older scenery away: ten of them at once is too much for a phone
  if (!t.world) world(t); setTrack.q = [t, ...(setTrack.q || []).filter(q => q !== t)]; while (setTrack.q.length > 3) { const o = setTrack.q.pop(); scene.remove(o.world); o.world.traverse(m => { if (m.geometry) m.geometry.dispose(); for (const q of [].concat(m.material || [])) { if (q.map) q.map.dispose(); q.dispose(); } }); o.world = null; } t.world.visible = true;
  const A = LOOK[t.theme]; scene.background.setHex(A.haze); scene.fog.color.copy(linCol(A.haze)); hemi.color.copy(linCol(A.hemi[0])); hemi.groundColor.copy(linCol(A.hemi[1])); hemi.intensity = A.hemi[2]; sun.color.copy(linCol(A.sun[0])); sun.intensity = A.sun[1]; fill.color.copy(linCol(A.fill[0])); fill.intensity = A.fill[1];
}
// How much floodlight reaches a spot, and the cold blue where it does not
const seen = new Map();
function lit(t, x, z) { const k = (x >> 1) * 4096 + (z >> 1); let v = seen.get(k); if (v === undefined) seen.set(k, v = litAt(t, (x >> 1) * 2 + 1, (z >> 1) * 2 + 1)); return v; }
function litAt(t, x, z) { const d = nearestCentre(x, z).d; let p = 0; for (const [a, c] of t.lamps) p += Math.exp(-((x - a) ** 2 + (z - c) ** 2) / 700); return clamp(lerp(1, .16, clamp((d - 8) / 34, 0, 1)) * (.9 + .45 * Math.min(1, p)), .15, 1.35); }
function world(t) {
  const W0 = t.world = new THREE.Group(), A = LOOK[t.theme]; t.night = A.dark; scene.add(W0); seen.clear(); if (!t.stands) dress(t); const gr = A.ground || [0x9C5A32, 0xB9713F, 0xCF8550, ENV.sandTop];
  // sky
  const g = new THREE.SphereGeometry(1200, 24, 14, 0, 7, 0, Math.PI / 2), p = g.attributes.position, col = [], K = A.sky.map(linCol);
  for (let i = 0; i < p.count; i++) { const t = clamp(p.getY(i) / 1200, 0, 1), c = t < .05 ? K[0].clone().lerp(K[1], t / .05) : t < .35 ? K[1].clone().lerp(K[2], (t - .05) / .3) : K[2].clone().lerp(K[3], (t - .35) / .65); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); W0.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })));
  const sd = new THREE.Mesh(new THREE.CircleGeometry(A.disc[1], 28), new THREE.MeshBasicMaterial({ color: linCol(A.disc[0]), fog: false })); sd.position.set(-380, A.disc[2], -950); sd.lookAt(0, 0, 0); W0.add(sd);
  if (t.night) { const P = []; for (let i = 0; i < 420; i++) { const a = wr(0, 6.28), e = wr(.1, 1.35); P.push(Math.cos(a) * Math.cos(e) * 1100, Math.sin(e) * 1100, Math.sin(a) * Math.cos(e) * 1100); } const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); W0.add(new THREE.Points(s, new THREE.PointsMaterial({ color: linCol(0xF2E0D5), size: 2, sizeAttenuation: false, fog: false }))); }

  // northern lights: five hanging curtains, green at the hem and violet at the top, that sway (see nightly)
  if (A.lights) { t.curtains = []; for (let n = 0; n < 5; n++) { const P = [], C = [], N = 60, a0 = n * 1.26, R = 1000 - n * 40, hem = 120 + n % 3 * 60, lo = linCol(0x3CF0A0), hi = linCol(0x7A4AD0), at = (u, v) => { const a = a0 + u * 1.5 + Math.sin(u * 9 + n) * .05, h = hem + Math.sin(u * 7 + n * 2) * 34 + v * (210 + Math.sin(u * 23 + n) * 60); P.push(Math.cos(a) * R, h, Math.sin(a) * R); const k = Math.sin(u * Math.PI) * (v ? .0 : .62 + .3 * Math.sin(u * 41 + n * 3)), c = v ? hi : lo; C.push(c.r * k, c.g * k, c.b * k); };
    for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N; at(a, 0); at(b, 0); at(a, 1); at(a, 1); at(b, 0); at(b, 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); t.curtains.push(m); W0.add(m); } }

  // ground: a grid coloured by distance to the track, so there is no overlap to flicker
  const [W, H, cell] = t.ground, gg = new THREE.PlaneGeometry(W, H, Math.round(W / cell), Math.round(H / cell)).toNonIndexed(); gg.rotateX(-Math.PI / 2);
  const gp = gg.attributes.position, gc = [], [rut, dirt, edge, sand] = gr.map(linCol), cold = (k, f) => f ? [.55 + .45 * k, .62 + .38 * k, 1.5 - .5 * k].map(v => v * k) : [1, 1, 1];
  for (let i = 0; i < gp.count; i += 3) {
    const x = (gp.getX(i) + gp.getX(i + 1) + gp.getX(i + 2)) / 3, z = (gp.getZ(i) + gp.getZ(i + 1) + gp.getZ(i + 2)) / 3, d = nearestCentre(x, z).d, k = .95 + wrand() * .1, L = cold(t.night ? lit(t, x, z) : 1, t.night);
    const c = d < 3.4 ? rut : d < HW ? dirt : d < WALL ? edge : sand; for (let j = 0; j < 3; j++) gc.push(c.r * k * L[0], c.g * k * L[1], c.b * k * L[2]);
  }
  gg.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3)); gg.computeVertexNormals();
  const gm = new THREE.Mesh(gg, new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 0 })); gm.receiveShadow = true; W0.add(gm);
  const fc = linCol(gr[3]); if (t.night) { const L = cold(.15, 1); fc.r *= L[0]; fc.g *= L[1]; fc.b *= L[2]; } const far = new THREE.Mesh(new THREE.CircleGeometry(900, 40), new THREE.MeshPhongMaterial({ color: fc, shininess: 0 })); far.rotation.x = -Math.PI / 2; far.position.y = -.12; W0.add(far);

  const b = newBatch(), sh = newBatch();
  const box = (B, w, h, d, x, y, z, ry, hex, v) => batchGeom(B, new THREE.BoxGeometry(w, h, d), x, y, z, 0, ry || 0, 0, hex, v || .06);
  const fx = Math.max(1, (t.w / 2 + 90) / 190); for (let [x, z, w, d, h] of [[-300, -260, 60, 40, 70], [-170, -330, 44, 40, 95], [40, -380, 90, 50, 60], [190, -300, 50, 44, 105], [320, -180, 60, 60, 66], [370, 60, 60, 60, 90], [-360, 0, 60, 60, 80], [250, 300, 70, 50, 70], [-60, 360, 80, 50, 85], [-280, 260, 60, 60, 75]]) { x *= fx; z *= Math.max(1, (t.d / 2 + 90) / 190); farMesa(b, x, z, w, d, h * (t.theme === 'swamp' || t.theme === 'fair' || t.theme === 'fair2' ? .5 : 1)); }
  // what grows here: round about, and in the gaps inside the track
  const pine = (B, x, z, h) => { box(B, h * .09, h * .3, h * .09, x, h * .15, z, 0, COL.woodDark); for (let i = 0; i < 3; i++) batchGeom(B, new THREE.ConeGeometry(h * (.3 - i * .075), h * .42, 6), x, h * (.38 + i * .24), z, 0, wr(0, 2), 0, t.theme === 'ice' ? (i ? 0xE8F2F4 : 0x4A7A68) : t.theme === 'swamp' ? 0x3F6238 : 0x3F7A42, .12); };
  const grow = (B, x, z, i, k) => { const p = A.plant; if (p === 'none') { if (i % 3 === 0) rockBox(B, wr(1, 3), wr(.5, 1.4), wr(1, 3), x, .4, z, wr(0, 3), 0xE6DECF, .5); } else if (p === 'pine') i % 4 ? pine(B, x, z, wr(5, 9) * k) : t.theme === 'ice' ? rockBox(B, wr(2, 4), wr(1, 2), wr(2, 4), x, .6, z, wr(0, 3), 0xF4F8FA, .9) : shrub(B, x, z, wr(.6, 1.6)); else if (p === 'hay') i % 3 ? shrub(B, x, z, wr(.5, 1.3)) : batchGeom(B, new THREE.CylinderGeometry(1.5 * k, 1.5 * k, 1.9, 10), x, 1.5 * k, z, Math.PI / 2, 0, wr(0, 3), COL.hay, .12); else if (t.theme !== 'noon' && i % 5 === 1) rockBox(B, wr(2, 5), wr(1.5, 3.5), wr(2, 4), x, 1, z, wr(0, 3), ENV.outcrop, .9); else i % 3 ? shrub(B, x, z, wr(.6, 1.6)) : saguaro(B, x, z, wr(4, 8) * k, 1 + (i % 2), wr(0, 3)); };
  const big = Math.max(t.w, t.d) / 2; for (let i = 0; i < 90; i++) { const a = wr(0, 6.28), r = wr(big + 13, big + 145), x = Math.cos(a) * r, z = Math.sin(a) * r * (t.ramps === 'f' ? .9 : 1); if (nearestCentre(x, z).d < 26 || t.stands.some(q => Math.hypot(q[0] - x, q[1] - z) < 24)) continue; grow(b, x, z, i, 1); }
  for (let i = 0, n = 0; i < 900 && n < 44; i++) { const x = wr(-t.w / 2, t.w / 2), z = wr(-t.d / 2, t.d / 2); if (nearestCentre(x, z).d < 15 || t.lamps && t.lamps.some(q => Math.hypot(q[0] - x, q[1] - z) < 4) || t.stands.some(q => Math.hypot(q[0] - x, q[1] - z) < 22)) continue; grow(sh, x, z, n++, .7); }
  // walls: straw bales outside, painted tyres and drums inside
  let n = 0;
  for (const side of [-1, 1]) for (let s = 0; s < LEN; s += 2.5) {
    const q = pt(s, side * (WALL + 1)); if (nearestCentre(q.x, q.z).d < WALL + .4) continue; n++;
    const inner = inside(q.x, q.z);
    if (inner) { if (n % 9 === 0) { const c = wpick([COL.denim, COL.desertRed, COL.mustard]); batchGeom(sh, new THREE.CylinderGeometry(.55, .55, 1.5, 9), q.x, .75, q.z, 0, 0, 0, c, .05); batchGeom(sh, new THREE.CylinderGeometry(.58, .58, .3, 9), q.x, .95, q.z, 0, 0, 0, COL.cream); } else batchGeom(sh, new THREE.CylinderGeometry(.8, .85, .8, 8), q.x, .4, q.z, 0, wr(0, 1), 0, n % 2 ? COL.cream : COL.desertRed, .05); }
    else { box(sh, 2.3, 1.1, 1.1, q.x, .55, q.z, -q.h + wr(-.06, .06), A.wall || COL.hay, .16); if (n % 3 === 0) box(sh, 2.1, .9, 1, q.x, 1.5, q.z, -q.h + wr(-.2, .2), A.wall || COL.hay, .16); }
  }
  // chequered lines, one per half of the grid, and the painted crossing
  const flat = (w, d, x, z, ry, hex, y) => box(b, w, .02, d, x, y || .02, z, ry, hex, .01);
  for (const s0 of t.grid.map(([i, a]) => PASS[i].s - a)) for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) { const q = pt(s0 + j, i - 6.5); flat(1, 1, q.x, q.z, -q.h, (i + j) % 2 ? COL.cream : 0x2a1a10); }
  for (const { s: c } of PASS) for (const e of [-1, 1]) for (let i = 0; i < 7; i++) { const q = pt(c + e * 8, i * 2 - 6); flat(.7, 1, q.x, q.z, -q.h, i % 2 ? COL.mustard : 0x2a1a10); }
  for (const { s: c, side, ramp } of PASS) if (ramp.k !== 's') for (let i = 0; i < 3; i++) for (const e of [-1, 1]) { const q = pt(c - 28 - i * 5, side * RAMP.mid + e * .75), o = pt(c - 28, 0); flat(2.1, .4, q.x, q.z, -o.h + e * .65, COL.cream); }
  // ramps: boarded, striped, starred. Built flat to the road at their own crossing, so a moving one is moved by moving its group
  const INK = { f: ['#E24A2E', '#F2E0D5', '#2C568A'], t: ['#F2C54B', '#2a1a10', '#E24A2E'], s: ['#2C568A', '#F2C54B', '#2C568A'], l: ['#3CC1C3', '#F2E0D5', '#E24A2E'] }, decks = {};
  for (const q of t.ramps_) {
    const M = q.m = new THREE.Group(), B = newBatch(), P = [], U = [], n = 10, y = (u, d) => Math.max(0, u * q.h + (q.k === 't' ? d * q.side * TWIST * u * u : 0)), ink = INK[q.k]; M.position.set(q.x, 0, q.z); M.rotation.y = -Math.atan2(q.dz, q.dx); W0.add(M);
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const V = (a, b) => { const u = (i + a) / n, d = (j + b - 1) * q.w; P.push(RAMP.a + u * 6, y(u, d) + .03, d); U.push(u, 1 - (j + b) / 2); }; V(0, 0); V(0, 1); V(1, 0); V(1, 0); V(0, 1); V(1, 1); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); dg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); dg.computeVertexNormals();
    const deck = decks[q.k] = decks[q.k] || text(256, 256, x => { for (let i = 0; i < 5; i++) { x.fillStyle = ink[i % 2]; x.fillRect(0, i * 51.2, 180, 52); } x.fillStyle = ink[2]; x.fillRect(180, 0, 76, 256); x.fillStyle = '#F2E0D5'; if (q.k === 'f') for (let i = 0; i < 4; i++) star(x, 218, 32 + i * 64, 22); else { x.font = '150px ' + FONT; x.textAlign = 'center'; x.save(); x.translate(218, 128); x.rotate(Math.PI / 2); x.font = '64px ' + FONT; x.fillText(q.k === 't' ? 'TWIST' : q.k === 's' ? '← →' : 'UP DOWN', 0, 22, 236); x.restore(); } x.strokeStyle = 'rgba(42,26,16,.35)'; x.lineWidth = 2; for (let i = 1; i < 9; i++) { x.beginPath(); x.moveTo(i * 28, 0); x.lineTo(i * 28, 256); x.stroke(); } });
    const m = new THREE.Mesh(dg, new THREE.MeshPhongMaterial({ map: deck, shininess: 0, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; M.add(m);
    for (let i = 1; i <= 4; i++) for (const d of [-q.w + .2, 0, q.w - .2]) { const h = y(i / 4, d) - .03; if (h > .1) box(B, .22, h, .22, RAMP.a + i * 1.5 - .15, h / 2, d, 0, COL.woodDark); }
    if (q.k === 's') for (const x of [RAMP.a + .6, RAMP.b - .5]) for (const d of [-q.w + .5, q.w - .5]) batchGeom(B, new THREE.CylinderGeometry(.34, .34, .3, 9), x, .34, d, Math.PI / 2, 0, 0, COL.tyre);
    for (const e of [-1, 1]) { const h = y(1, e * q.w); box(B, .16, h + 1.7, .16, RAMP.b, (h + 1.7) / 2, e * (q.w + .15), 0, COL.woodDark); batchGeom(B, new THREE.ConeGeometry(.35, 1, 3), RAMP.b + .4, h + 1.4, e * (q.w + .15), 0, 0, -Math.PI / 2, q.k === 'f' ? COL.mustard : COL.desertRed); }
    const k = flushBatch(B, true, true); M.add(k);
    if (q.k === 's') for (const f of [RAMP.a + .6, RAMP.b - .5]) for (let i = -6; i <= 6; i++) { const o = { x: q.x + q.dx * f - q.dz * i * 1.05, z: q.z + q.dz * f + q.dx * i * 1.05 }; box(b, .5, .03, .8, o.x, .02, o.z, M.rotation.y, i % 2 ? COL.mustard : 0x2a1a10, .01); }
    if (q.ring) { const o = new THREE.Mesh(new THREE.TorusGeometry(2.7, .2, 6, 18), new THREE.MeshBasicMaterial({ color: linCol(0xFF7A1A), fog: false })); o.rotation.y = Math.PI / 2; o.position.set(-2, 4.1, q.side * RAMP.mid); M.add(o); q.hoop = o; for (const e of [-1, 1]) { const u = e * 2.75 + q.side * RAMP.mid, O = [q.x - q.dx * 2 - q.dz * u, q.z - q.dz * 2 + q.dx * u]; box(sh, .2, 4.1, .2, O[0], 2.05, O[1], 0, 0x3a3f55); } }
  }
  moveRamps();
  // grandstands, with a crowd in two halves that bob out of step
  const halves = [newBatch(), newBatch()];
  const stand = (x, z, ry, w) => {
    const P = (lx, lz) => [x + Math.cos(ry) * lx + Math.sin(ry) * lz, z - Math.sin(ry) * lx + Math.cos(ry) * lz];
    for (let t = 0; t < 5; t++) { let q = P(0, -t * 1.4); box(b, w, .2, 1.1, q[0], .8 + t * .95, q[1], ry, t % 2 ? COL.wood : 0x9A6834); q = P(0, -t * 1.4 + .5); box(b, w, .8, .1, q[0], .45 + t * .95, q[1], ry, [COL.desertRed, COL.cream, COL.denim][t % 3]);
      for (let i = 0; i < w / 1.3 - 1; i++) { if (wrand() < .14) continue; q = P(-w / 2 + 1 + i * 1.3, -t * 1.4 - .1); const H = halves[(i * 7 + t * 3) % 2], y = .9 + t * .95; box(H, .6, .9, .5, q[0], y + .45, q[1], ry, wpick([COL.denim, COL.desertRed, COL.mustard, COL.turquoise, COL.cream, COL.burntOrange])); box(H, .42, .42, .42, q[0], y + 1.12, q[1], ry, wpick([COL.skin, 0xC98F68, 0x8A5A3C])); if (wrand() < .35) box(H, .6, .1, .6, q[0], y + 1.36, q[1], ry, wpick([COL.cream, COL.woodDark, COL.desertRed])); } }
    for (const e of [-1, 1]) { const q = P(e * w / 2, -6.2); box(b, .3, 10, .3, q[0], 5, q[1], ry, COL.woodDark); }
    for (let i = 0; i < 14; i++) { const t = (i + .5) / 14, q = P((t - .5) * w, -6.2); batchGeom(b, new THREE.ConeGeometry(.45, 1.1, 3), q[0], 9.2 - Math.sin(t * Math.PI) * 1.5, q[1], Math.PI, 0, 0, [COL.desertRed, COL.cream, COL.denim, COL.mustard][i % 4]); }
  };
  t.stands.forEach(q => stand(...q));
  // signs
  const sign = (x, y, z, w, h, ry, tex) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhongMaterial({ map: tex, shininess: 0 })); m.position.set(x, y, z); box(b, w, h, .12, x - Math.sin(ry) * .12, y, z - Math.cos(ry) * .12, ry, COL.wood, .1); m.rotation.y = ry; W0.add(m); for (const e of [-1, 1]) box(b, .4, y + h / 2, .4, x + Math.cos(ry) * e * w * .42 - Math.sin(ry) * .4, (y + h / 2) / 2, z - Math.sin(ry) * e * w * .42 - Math.cos(ry) * .4, ry, COL.woodDark); };
  const board = (a, c, bg, fg, sub) => text(1024, 320, x => { x.fillStyle = '#2a1a10'; x.fillRect(0, 0, 1024, 320); x.fillStyle = bg; x.fillRect(12, 12, 1000, 296); x.textAlign = 'center'; x.fillStyle = '#2a1a10'; x.font = '170px ' + FONT; x.fillText(a, 518, 186, 940); x.fillStyle = fg; x.fillText(a, 510, 178, 940); x.fillStyle = sub; x.font = '62px ' + FONT; x.fillText(c, 512, 274, 920); });
  const made = [], boards = [() => board("BANGER CROSS '76", '★ THRILLS ★ SPILLS ★ NO BRIDGE ★', '#E24A2E', '#F2E0D5', '#F2C54B'), () => t.boardTxt ? 0 : t.name === 'DOUBLE CROSS' ? board('CROSS TWICE', 'PRAY FOUR TIMES A LAP', '#2C568A', '#F2C54B', '#F2E0D5') : board('LOOK BOTH WAYS', 'THEN PUT YOUR FOOT DOWN', '#2C568A', '#F2C54B', '#F2E0D5'), () => t.night ? board("GASKET'S SCRAP", 'OPEN ALL NIGHT', '#F2C54B', '#E24A2E', '#2a1a10') : board("GASKET'S SCRAP", 'WE TOW WHAT IS LEFT', '#F2C54B', '#E24A2E', '#2a1a10')];
  for (const [x, z, ry, n] of t.boards) sign(x, 13, z, n ? 32 : 34, n ? 10 : 10.6, ry, made[n] = made[n] || boards[n]());
  // floodlights: a tower, a bank of lamps turned to the track, and a soft glow over each
  const glow = []; if (t.night) for (const [x, z] of t.lamps) {
    const q = nearestCentre(x, z).p, ry = Math.atan2(q.x - x, q.z - z); for (const e of [-.7, .7]) box(b, .28, 17, .28, x + Math.cos(ry) * e, 8.5, z - Math.sin(ry) * e, ry, 0x6a6f86); for (let i = 1; i < 6; i++) box(b, 1.6, .16, .16, x, i * 2.9, z, ry, 0x6a6f86);
    box(b, 5.6, 2.6, .4, x, 17.6, z, ry, 0x3a3f55); for (let i = 0; i < 8; i++) { const u = (i % 4 - 1.5) * 1.3, v = 17 + (i >> 2) * 1.2, m = new THREE.Mesh(LAMP.g, LAMP.m); m.position.set(x + Math.cos(ry) * u + Math.sin(ry) * .25, v, z - Math.sin(ry) * u + Math.cos(ry) * .25); m.rotation.y = ry; glow.push(m); } glow.at(-1).userData = [x, z];
  }
  if (glow.length) { const B = newBatch(), P = []; for (const m of glow) { batchGeom(B, LAMP.g.clone(), m.position.x, m.position.y, m.position.z, 0, m.rotation.y, 0, 0xFFF6DC, .01); if (m.userData.length) P.push(m.userData[0], 17.6, m.userData[1]); } const m = flushBatch(B, false, false); m.material = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }); W0.add(m); const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); W0.add(new THREE.Points(s, new THREE.PointsMaterial({ map: text(128, 128, x => { const r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,240,205,.9)'); r.addColorStop(.25, 'rgba(255,225,170,.28)'); r.addColorStop(1, 'rgba(255,210,150,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); }), size: 26, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }))); }
  const put = (B, a, c) => { if (A.far && B === b) { const F = linCol(A.far[0]); for (let i = 0; i < B.pos.length; i += 3) { const d = Math.hypot(B.pos[i], B.pos[i + 2]), k = clamp((d - big - 150) / 60, 0, 1) * A.far[1]; if (k > 0) { const l = (B.col[i] + B.col[i + 1] + B.col[i + 2]) / 3 * 3.2; for (let j = 0; j < 3; j++) B.col[i + j] = lerp(B.col[i + j], [F.r, F.g, F.b][j] * l, k); } } } if (t.night) for (let i = 0; i < B.pos.length; i += 3) { const L = cold(lit(t, B.pos[i], B.pos[i + 2]), 1); for (let j = 0; j < 3; j++) B.col[i + j] *= L[j]; } const m = flushBatch(B, a, c); W0.add(m); return m; };
  put(b, false, true); put(sh, true, true); t.crowd = halves.map(h => put(h, false, false));
}
const LAMP = { g: new THREE.BoxGeometry(1, .9, .2), m: new THREE.MeshBasicMaterial() };
// The moving ones: sliders cross the road, lifts rise and sink. Driven by the race clock, so every phone agrees
function moveRamps() { for (const r of RAMPS) { const c = rampC(r, clock), k = rampH(r, clock) / r.h; for (const o of r.m.children) if (o !== r.hoop) { o.position.z = c; if (r.k === 'l') o.scale.y = k; } if (r.hoop) { r.hoop.rotation.z = T * 3; const e = eye() || cam.position; if (Math.hypot(r.x - e.x, r.z - e.z) < 75 && Math.random() < .55) { const a = Math.random() * 6.28, u = r.side * RAMP.mid + Math.cos(a) * 2.7; emit(fires, r.x - r.dx * 2 - r.dz * u, 4.1 + Math.sin(a) * 2.7, r.z - r.dz * 2 + r.dx * u, 0, rn(1, 3), 0, rn(.3, .55), rn(.25, .5), rp([0xFF6A1F, 0xFFC23A, 0xE8380C]), .5); } } } }
// Headlights: one soft patch of light on the dirt in front of every running car, all in one draw call. And cameras flash in the stands.
const beams = (() => { const g = new THREE.PlaneGeometry(13, 6.4); g.rotateX(-Math.PI / 2); g.translate(8, 0, 0); const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: text(256, 128, x => { const I = x.createImageData(256, 128), D = I.data; for (let j = 0; j < 128; j++) for (let i = 0; i < 256; i++) { const u = i / 256, w = 5 + u * 34; let v = 0; for (const y of [50, 78]) v += Math.exp(-(((j - y - (y - 64) * u * .6) / w) ** 2)); v *= Math.min(1, u * 14) * (1 - u) ** 1.5 * .62 * Math.min(1, j / 14, (127 - j) / 14); D.set([255, 226, 168, 255 * Math.min(1, v)], (j * 256 + i) * 4); } x.putImageData(I, 0, 0); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), FIELD); m.frustumCulled = false; m.count = 0; scene.add(m); return m; })();
function nightly(dt) {
  if (!TK.night) { beams.count = 0; beams.visible = false; return; } let n = 0; for (const c of cars) { if (c.dead || c.y > 2.4 || c.ghost > 0 && (T * 9 | 0) % 2) continue; dummy.position.set(c.x, .07, c.z); dummy.rotation.set(0, -c.h, 0); dummy.scale.set(1, 1, c.f.k === 'bike' ? .5 : 1); dummy.updateMatrix(); beams.setMatrixAt(n++, dummy.matrix); } beams.count = n; beams.visible = n > 0; beams.instanceMatrix.needsUpdate = true;
  if (TK.curtains) TK.curtains.forEach((m, i) => { m.rotation.y = Math.sin(T * .12 + i * 2) * .07; m.material.opacity = .75 + .25 * Math.sin(T * .5 + i * 1.7); });
  if (Math.random() < dt * 7) { const [x, z, ry, w] = rp(TK.stands), u = rn(-.5, .5) * w, r = Math.random() * 5 | 0; emit(fires, x + Math.cos(ry) * u - Math.sin(ry) * r * 1.4, 2.2 + r * .95, z - Math.sin(ry) * u - Math.cos(ry) * r * 1.4, 0, 0, 0, .5, .13, 0xffffff, .5); }
}
function star(x, cx, cy, r) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .42 : r; x.lineTo(cx + Math.cos(a) * k, cy + Math.sin(a) * k); } x.fill(); }

// ============================================================ MODELS (baked from Stuntmania '76)
const M = {};
function un(b64) { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }
for (const id in MODELS) {
  const src = MODELS[id], tex = new THREE.Texture(); tex.flipY = src.img.flip; tex.encoding = THREE.sRGBEncoding; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const im = new Image(); im.onload = () => { tex.image = im; tex.needsUpdate = true; }; im.src = src.img.d;
  M[id] = { tex, parts: {} };
  for (const k in src.parts) { const q = src.parts[k], g = new THREE.BufferGeometry(), I = new Int16Array(un(q.p)), P = new Float32Array(I.length); for (let i = 0; i < I.length; i++) P[i] = I[i] * q.s; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(un(q.u)), 2)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(un(q.i)), 1)); g.computeVertexNormals(); g.computeBoundingSphere(); M[id].parts[k] = { g, pos: q.pos }; }
}
// One texture, many paint jobs: turn the hue of anything colourful, leave chrome and cream alone.
// The garage's own jobs (see PAINTS) swap the colour outright and can lay a pattern over it, worked out from where the panel is on the car.
function paint(tex, hue, job) {
  const m = new THREE.MeshPhongMaterial({ map: tex, shininess: 0, flatShading: true, side: THREE.DoubleSide }), P = PAINTS[job | 0] || PAINTS[0]; if (!P.c) {
    const u = { value: hue }; m.onBeforeCompile = s => { s.uniforms.uHue = u; s.fragmentShader = 'uniform float uHue;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    { vec3 c=diffuseColor.rgb; float sat=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)); vec3 k=vec3(.57735); float cs=cos(uHue),sn=sin(uHue); vec3 t=c*cs+cross(k,c)*sn+k*dot(k,c)*(1.-cs); diffuseColor.rgb=mix(c,max(t,0.),smoothstep(.03,.12,sat)); }`); }; return m; }
  const a = { value: linCol(P.c) }, b = { value: linCol(P.d || P.c) }, k = { value: P.p || 0 }; m.customProgramCacheKey = () => 'job';
  m.onBeforeCompile = s => { s.uniforms.uA = a; s.uniforms.uB = b; s.uniforms.uP = k; s.vertexShader = 'varying vec3 vL;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;');
    s.fragmentShader = 'uniform vec3 uA,uB; uniform float uP; varying vec3 vL;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    { vec3 c=diffuseColor.rgb; float hi=max(c.r,max(c.g,c.b)), sat=hi-min(c.r,min(c.g,c.b)), q=0.; 
      if(uP>3.5) q=step(vL.x,0.); else if(uP>2.5){ float w=abs(fract(vL.y*1.9+vL.z*1.3)-.5)*2.; q=step(.25+w*1.05,vL.x); } else if(uP>1.5) q=mod(floor(vL.x*2.6)+floor(vL.z*2.6)+floor(vL.y*2.6),2.); else if(uP>.5) q=step(.12,abs(vL.z))*step(abs(vL.z),.42);
      diffuseColor.rgb=mix(c,mix(uA,uB,q)*min(1.25,.35+hi*1.5),smoothstep(.03,.12,sat)); }`); };
  return m;
}

// Riders: the first bike on the grid keeps the white suit with red flashes, the rest get leathers of their own. White cloth takes the
// first colour, the red flashes take the second, and boots, visor and trim stay as they are.
const SUITS = [null, [0x2460c8, 0xf6ead8], [0xd6281c, 0xf6ead8], [0xf4bd1c, 0x1c1a1c], [0x26262c, 0xf4bd1c], [0x1f8a5b, 0xf6ead8], [0xf07a1e, 0x1c1a1c], [0x7a3fb0, 0xf4bd1c], [0x3cc1c3, 0xd6281c], [0xd9a520, 0x1c1a1c]];
function leathers(n) {
  const m = new THREE.MeshPhongMaterial({ map: M.rider.tex, shininess: 0, flatShading: true, side: THREE.DoubleSide }), s = SUITS[n % SUITS.length]; if (!s) return m; const a = { value: linCol(s[0]) }, b = { value: linCol(s[1]) };
  m.onBeforeCompile = q => { q.uniforms.uA = a; q.uniforms.uB = b; q.fragmentShader = 'uniform vec3 uA, uB;\n' + q.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    { vec3 c=diffuseColor.rgb; float hi=max(c.r,max(c.g,c.b)), lo=min(c.r,min(c.g,c.b)), cloth=smoothstep(.3,.5,lo), flash=smoothstep(.25,.45,c.r-max(c.g,c.b))*(1.-cloth); diffuseColor.rgb=mix(mix(c,uA*hi,cloth),uB*(.35+.75*c.r),flash); }`); };
  return m;
}

// ============================================================ PARTICLES + SCRAP (one draw call each)
const dummy = new THREE.Object3D(), tcol = new THREE.Color();
function pool(n, geo, basic) { const m = new THREE.InstancedMesh(geo, basic ? new THREE.MeshBasicMaterial() : new THREE.MeshPhongMaterial({ shininess: 0, flatShading: true }), n); m.frustumCulled = false; for (let i = 0; i < n; i++) m.setColorAt(i, tcol.setHex(0xffffff)); dummy.scale.setScalar(0); dummy.updateMatrix(); for (let i = 0; i < n; i++) m.setMatrixAt(i, dummy.matrix); scene.add(m); return { m, n, i: 0, a: [] }; }
const puffs = pool(170, new THREE.IcosahedronGeometry(1, 0)), fires = pool(90, new THREE.IcosahedronGeometry(1, 0), true), bits = pool(110, new THREE.BoxGeometry(1, 1, 1)); bits.m.castShadow = true;
function emit(P, x, y, z, vx, vy, vz, size, life, hex, grow) { const i = P.i++ % P.n; P.a[i] = { x, y, z, vx, vy, vz, s: size, l: 0, m: life, g: grow || 0, r: Math.random() * 6, w: (Math.random() - .5) * 12 }; P.m.setColorAt(i, tcol.setHex(hex).convertSRGBToLinear()); P.m.instanceColor.needsUpdate = true; }
const rn = (a, b) => a + Math.random() * (b - a), rp = a => a[Math.random() * a.length | 0];
const DUST = { noon: [0xE0A878, 0xD69A66, 0xEAC09A], ice: [0xE8F4FA, 0xFFFFFF, 0xC4DEEC], salt: [0xE8E0D2, 0xD8CCB8, 0xF4EEE2], dusk: [0x9A8490, 0xB098A0, 0x80707C], sunset: [0xC87850, 0xB06440, 0xDC9468], swamp: [0x86704E, 0x70603E, 0x9C8660], storm: [0x9A8C78, 0x84786A, 0xB0A48E] };
const dust = (x, z, vx, vz, n) => { for (let i = 0; i < n; i++) emit(puffs, x + rn(-.6, .6), .2, z + rn(-.6, .6), vx * .25 + rn(-1.5, 1.5), rn(.5, 2.2), vz * .25 + rn(-1.5, 1.5), rn(.16, .34), rn(.4, .8), rp(DUST[TK.theme] || DUST.noon), 2); };
const scrap = (x, y, z, vx, vz, n, col) => { for (let i = 0; i < n; i++) emit(bits, x, y + .3, z, vx * .5 + rn(-7, 7), rn(3, 10), vz * .5 + rn(-7, 7), rn(.12, .42), rn(1.6, 3), rp(col), 0); };
const boom = (x, y, z) => { for (let i = 0; i < 20; i++) emit(fires, x, y + .5, z, rn(-6, 6), rn(2, 9), rn(-6, 6), rn(.4, 1), rn(.35, .8), rp([0xFF6A1F, 0xFFC23A, 0xE8380C, 0xFFF4C8]), .8); for (let i = 0; i < 14; i++) emit(puffs, x, y + 1, z, rn(-3, 3), rn(2, 6), rn(-3, 3), rn(.6, 1.1), rn(1, 2.2), rp([0x3b332e, 0x5a4c44, 0x2a2420]), 1.6); };
function stepPool(P, dt, kind) {
  for (let i = 0; i < P.n; i++) { const p = P.a[i]; if (!p) continue; p.l += dt; const t = p.l / p.m;
    if (t >= 1) { P.a[i] = null; dummy.scale.setScalar(0); }
    else { if (kind === 2) { p.vy -= 20 * dt; if (p.y < .1 && p.vy < 0) { p.y = .1; p.vy *= -.35; p.vx *= .6; p.vz *= .6; p.w *= .5; } } else { p.vx *= 1 - 1.6 * dt; p.vz *= 1 - 1.6 * dt; p.vy *= 1 - 1.2 * dt; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.w * dt; dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(p.r, p.r * .7, 0);
      const s = p.s * (1 + p.g * t) * (kind === 2 ? (t > .8 ? (1 - t) * 5 : 1) : t < .15 ? t / .15 : 1 - ((t - .15) / .85) ** 2); kind === 2 ? dummy.scale.set(s * 1.7, s * .35, s) : dummy.scale.setScalar(Math.max(s, 0)); }
    dummy.updateMatrix(); P.m.setMatrixAt(i, dummy.matrix); }
  P.m.instanceMatrix.needsUpdate = true;
}

// ============================================================ SOUND
const SND = (() => {
  let c, out, quiet = false, eng = [], bufs = {}, rk = null, nb;
  function wake() { try { if (!c) { c = new (window.AudioContext || window.webkitAudioContext)(); out = c.createGain(); out.gain.value = quiet ? 0 : .5; out.connect(c.destination); for (const k in ENGINE_MP3) c.decodeAudioData(un(ENGINE_MP3[k]), b => bufs[k] = b, () => {}); nb = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (c.state === 'suspended') c.resume(); } catch (e) {} }
  const loop = k => { if (!bufs[k]) return null; const s = c.createBufferSource(), g = c.createGain(); s.buffer = bufs[k]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(out); s.start(); return { s, g, k }; };
  function engine(kind, t, on) { if (!c) return; const want = kind === 'bike' ? ['twin'] : ['carIdle', 'carMid', 'carHigh']; if (!eng.length || eng[0].k !== want[0]) { eng.forEach(e => e.s.stop()); eng = want.map(loop).filter(Boolean); if (eng.length < want.length) { eng.forEach(e => e.s.stop()); eng = []; return; } }
    const v = kind === 'bike' ? [1] : [clamp(1 - t * 3, 0, 1), clamp(1 - Math.abs(t - .5) * 2.4, 0, 1), clamp(t * 2.4 - 1.2, 0, 1)]; eng.forEach((e, i) => { e.g.gain.setTargetAtTime(on ? v[i] * .32 : 0, c.currentTime, .06); e.s.playbackRate.setTargetAtTime(.75 + t * .6, c.currentTime, .06); }); }
  function rocket(on) { if (!c) return; if (!rk) rk = loop('rocket'); if (rk) rk.g.gain.setTargetAtTime(on ? .6 : 0, c.currentTime, .08); }
  function noise(dur, f, g, to) { if (!c) return; const s = c.createBufferSource(), q = c.createBiquadFilter(), a = c.createGain(), t = c.currentTime; s.buffer = nb; q.type = 'lowpass'; q.frequency.setValueAtTime(f, t); if (to) q.frequency.exponentialRampToValueAtTime(to, t + dur); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(q); q.connect(a); a.connect(out); s.start(t, Math.random() * .4, dur); }
  function tone(f, dur, g, type) { if (!c) return; const o = c.createOscillator(), a = c.createGain(), t = c.currentTime; o.type = type || 'square'; o.frequency.setValueAtTime(f, t); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(a); a.connect(out); o.start(t); o.stop(t + dur); }
  return { wake, engine, rocket, mute(v) { quiet = v; if (out) out.gain.value = v ? 0 : .5; }, tone, crash(p) { p = clamp(p, 0, 1); noise(.25 + p * .7, 900 + p * 3000, p * .9, 90); for (let i = 0; i < 1 + p * 4; i++) tone(rn(180, 900), .12 + p * .25, .05 * p, 'triangle'); }, cheer(p) { noise(1.6, 1500, .25 * p, 700); }, horn() { tone(330, .5, .12); tone(415, .5, .12); } };
})();

// ============================================================ RACERS
// top: flat-out speed. lat: how hard it can corner before it runs wide. grip: how quickly a slide dies.
const KIND = {
  car:    { name: 'BANGER',     tag: 'Corners best. Hard to kill.', bars: [3, 5, 5], mass: 1.3, top: 25, acc: 11.5, yaw: 1.55, lat: 13.7, grip: 4.8, hp: 130, r: .86, c: [-1.2, 0, 1.2], model: 'car', wheels: 4, w: .85, hgt: 1.35 },
  rocket: { name: 'ROCKET CAR', tag: 'One big burn a lap. Slides.', bars: [5, 3, 3], mass: 1.0, top: 26.5, acc: 11, yaw: 1.9,  lat: 12.7, grip: 2.9, hp: 125,  r: .86, c: [-1.2, 0, 1.2], model: 'rocketcar', wheels: 4, w: .85, hgt: 1.35 },
  bike:   { name: 'MOTORBIKE',  tag: 'Flies on straights. Fragile.', bars: [4, 2, 2], mass: .35, top: 29.5, acc: 15, yaw: 1.5,  lat: 11.7, grip: 6,   hp: 120,  r: .42, c: [-.6, .5], model: 'motorbike', wheels: 2, w: .3, hgt: 1.7 }
};
const FOLK = [ // nerve: how small a gap they accept; jump: how often they take the ramp; mean: how keenly they aim at people
  { n: 'BIG LORETTA', k: 'car', nerve: .8, jump: .15, mean: .9, hue: 2.6, no: 8 }, { n: 'BUCK TANNER', k: 'car', nerve: .5, jump: .35, mean: .1, hue: 1.0, no: 22 },
  { n: 'DUKE GASKET', k: 'rocket', mad: 1, nerve: 1, jump: .5, mean: 1, hue: 3.3, no: 7 }, { n: 'EARL GREASE', k: 'car', nerve: .2, jump: .1, mean: 0, hue: 3.6, no: 41 },
  { n: 'TEX MILEAGE', k: 'bike', nerve: .55, jump: .8, mean: 0, hue: 2.4, no: 13 }, { n: 'WANDA WRECK', k: 'car', nerve: .95, jump: .3, mean: 1, hue: 4.6, no: 66 },
  { n: 'HAT DOOLEY', k: 'car', nerve: .4, jump: .5, mean: .2, hue: 5.4, no: 3 }, { n: 'SISTER AXLE', k: 'car', nerve: .6, jump: .45, mean: .4, hue: 1.8, no: 9 },
  { n: 'RUSTY NAIL', k: 'rocket', mad: 1, nerve: 1, jump: .3, mean: 1, hue: 1.6, no: 50 }, { n: 'PEARL DIESEL', k: 'car', nerve: .7, jump: .25, mean: .6, hue: 3.1, no: 18 },
  { n: 'GUS THROTTLE', k: 'bike', nerve: .7, jump: .6, mean: 0, hue: 4.2, no: 71 }, { n: 'DOTTIE DENTS', k: 'car', nerve: .3, jump: .4, mean: 0, hue: .5, no: 30 },
  { n: 'ROMAN CANDLE', k: 'rocket', mad: 1, nerve: 1, jump: .4, mean: 1, hue: .8, no: 5 }, { n: 'CAPTAIN KABOOM', k: 'rocket', mad: 1, nerve: 1, jump: .5, mean: 1, hue: 2.5, no: 11 },
  { n: 'SHORT FUSE SID', k: 'rocket', mad: 1, nerve: 1, jump: .3, mean: 1, hue: 4.3, no: 88 }, { n: 'TICK TICK TINA', k: 'rocket', mad: 1, nerve: 1, jump: .6, mean: 1, hue: 5.3, no: 60 },
  { n: 'SLIM CHANCE', k: 'bike', nerve: .8, jump: .8, mean: 0, hue: 1.2, no: 2 }, { n: 'LOOSE SCREW LOU', k: 'bike', nerve: .9, jump: .5, mean: 0, hue: 3.3, no: 45 },
  { n: 'WINNIE SKID', k: 'bike', nerve: .5, jump: .7, mean: 0, hue: 5.6, no: 37 }, { n: 'TINY MALONE', k: 'car', nerve: .85, jump: .2, mean: .8, hue: 4.0, no: 100 } ];
const SPARES = 3, gone = c => c.dead && !c.spare;   // mad rocket cars come back until their spares run out
const SEAT = [{ hue: 0, no: 76, c: '#3CC1C3' }, { hue: 2.2, no: 21, c: '#B98CF0' }, { hue: 3.9, no: 54, c: '#F2873A' }, { hue: 5.4, no: 99, c: '#7FC96A' }];
let cars = [], me = null, T = 0, phase = 'menu', count = 0, slow = 1, slowT = 0, shake = 0, pick = store.pick || 'car', endT = -1, loot, said = {}, camBlend = 0;

function plate(no) { return text(128, 128, x => { x.fillStyle = '#2a1a10'; x.beginPath(); x.arc(64, 64, 63, 0, 7); x.fill(); x.fillStyle = '#F2E0D5'; x.beginPath(); x.arc(64, 64, 56, 0, 7); x.fill(); x.fillStyle = '#E24A2E'; x.font = '84px ' + FONT; x.textAlign = 'center'; x.fillText(no, 64, 95, 96); }); }
function build(f) {
  const K = KIND[f.k], src = M[K.model], g = new THREE.Group(), tilt = new THREE.Group(), mat = paint(src.tex, f.hue, f.k === 'bike' ? 0 : f.look), o = { g, tilt, mat, wheels: [], own: [], keys: [], hi: new THREE.Group(), lo: new THREE.Group() }; g.add(tilt); tilt.add(o.hi, o.lo); o.lo.visible = false;
  const add = (q, m, own) => { const geo = own ? q.g.clone() : q.g, x = new THREE.Mesh(geo, m); if (own) o.own.push(geo); x.castShadow = true; x.receiveShadow = true; x.position.fromArray(q.pos); return x; };
  for (const k in src.parts) {
    if (k.startsWith('wheel')) { const p = new THREE.Group(), m = add(src.parts[k], mat); p.position.copy(m.position); m.position.set(0, 0, 0); p.add(m); p.userData = { m, front: k[5] === 'F' }; o.hi.add(p); o.wheels.push(p); }
    else { const m = add(src.parts[k], mat, true); o.keys.push(k); o.hi.add(m); if (k === 'body') o.body = m; if (k === 'rocket') o.rocket = m; }
  }
  if (f.k === 'bike') { o.rider = add(M.rider.parts.body, leathers(f.suit | 0)); o.hi.add(o.rider); }
  for (const k in src.parts) { const q = src.parts[k], m = new THREE.Mesh(q.lo = q.lo || coarse(q.g), mat); m.position.fromArray(q.pos); o.lo.add(m); } if (o.rider) { const q = M.rider.parts.body; o.riderLo = new THREE.Mesh(q.lo = q.lo || coarse(q.g), o.rider.material); o.lo.add(o.riderLo); }
  if (f.k === 'car') { const p = new THREE.Mesh(new THREE.CircleGeometry(.5, 20), new THREE.MeshPhongMaterial({ map: plate(f.no), shininess: 0 })); p.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); src.top = src.top || roof(src.parts.body.g, -.3); p.position.set(-.3, src.top + .03, 0); tilt.add(p); o.plate = p; }
  if (f.k === 'rocket') { const fl = new THREE.Group(); [[.42, 4.2, 0xE8380C], [.34, 3.1, 0xFF7A1A], [.24, 2, 0xFFC23A], [.13, 1.1, 0xFFF4C8]].forEach(([r, l, c]) => { const q = new THREE.ConeGeometry(r, l, 8); q.translate(0, l / 2, 0); q.rotateZ(Math.PI / 2); fl.add(new THREE.Mesh(q, new THREE.MeshBasicMaterial({ color: linCol(c), fog: false, transparent: true, opacity: c === 0xE8380C ? .7 : 1 }))); }); fl.position.set(-2.08, 1.79, 0); fl.visible = false; tilt.add(fl); o.flame = fl; }
  scene.add(g); return o;
}
function tagCar(c, name, col) { const t = text(256, 64, x => { x.font = '40px ' + FONT; x.textAlign = 'center'; const w = Math.min(250, x.measureText(name).width + 28); x.fillStyle = '#2a1a10'; x.fillRect(128 - w / 2, 4, w, 56); x.fillStyle = col; x.fillText(name, 128, 47, 236); }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false })); s.scale.set(5, 1.25, 1); s.position.y = 3.4; c.v.g.add(s); c.v.tag = s; }
// Far away nobody counts bolts: snap the points to a grid, drop the triangles that vanish, and give each one left a single colour from its own middle.
function coarse(g, cell = .17) {
  const p = g.attributes.position, t = g.attributes.uv, key = {}, map = [], I = g.index.array, P = [], U = []; for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) / cell) + '_' + Math.round(p.getY(i) / cell) + '_' + Math.round(p.getZ(i) / cell); map[i] = k in key ? key[k] : key[k] = i; }
  for (let i = 0; i < I.length; i += 3) { const q = [I[i], I[i + 1], I[i + 2]], m = q.map(v => map[v]); if (m[0] === m[1] || m[1] === m[2] || m[0] === m[2]) continue; const u = (t.getX(q[0]) + t.getX(q[1]) + t.getX(q[2])) / 3, v = (t.getY(q[0]) + t.getY(q[1]) + t.getY(q[2])) / 3; for (const k of m) { P.push(p.getX(k), p.getY(k), p.getZ(k)); U.push(u, v); } }
  const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); n.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); n.computeVertexNormals(); return n;
}
function roof(g, x) { const p = g.attributes.position; let y = 0; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - x) < .4 && Math.abs(p.getZ(i)) < .4) y = Math.max(y, p.getY(i)); return y; }
function scrapAll() { for (const c of cars) { scene.remove(c.v.g); c.v.own.forEach(g => g.dispose()); c.v.mat.dispose(); if (c.v.plate) { c.v.plate.material.map.dispose(); c.v.plate.material.dispose(); } if (c.v.rider) { scene.remove(c.v.rider); c.v.rider.material.dispose(); } if (c.v.tag) { c.v.tag.material.map.dispose(); c.v.tag.material.dispose(); } } cars = []; for (const P of [puffs, fires, bits]) P.a.forEach((p, i) => { if (p) p.l = p.m; }); }

// humans: ride for each of the four seats, or 0 for a rival. Same seed, same grid, on every phone.
function start(humans, seed, looks) {
  scrapAll(); T = 0; clock = 0; endT = -1; slow = 1; slowT = 0; shake = 0; said = {}; loot = { hits: 0, wrecks: 0, jumped: 0, thread: 0, spins: 0, ring: 0, cash: 0 };
  const rnd = mulberry32(seed || Math.random() * 1e9 | 0), mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }, bots = mix(FOLK.map(f => ({ ...f }))), field = [];
  for (let i = 0; i < FIELD; i++) { const k = humans && humans[i]; field.push(k && KIND[k] ? { look: looks && looks[i] | 0, n: 'PLAYER ' + (i + 1), k, nerve: .6, jump: .3, mean: 0, hue: SEAT[i].hue, no: SEAT[i].no, hum: 1 } : bots.pop()); }
  // Two grids of ten, one on each loop, the same distance from the crossing. People start in the second and third rows, split between the grids.
  const ppl = [], rest = [], hs = mix([[1, 2], [FIELD / 2 + 1, FIELD / 2 + 2]].map(mix)); field.forEach((f, i) => (f.hum ? ppl : rest).push(i)); mix(ppl); const slots = [], free = mix([...Array(FIELD).keys()]);
  ppl.forEach((i, n) => { const q = hs[n % 2][n >> 1]; slots[i] = q; free.splice(free.indexOf(q), 1); }); rest.forEach(i => slots[i] = free.pop());
  const taken = field.filter(f => f.hum && f.k === 'bike').map(f => f.look); let bikes = 0; field.forEach((f, i) => {
    const sl = slots[i], row = sl % (FIELD / 2), gp = TK.grid[sl >= FIELD / 2 ? 1 : 0], base = PASS[gp[0]].s - gp[1] - 2 - row * 5.2, d = row % 2 ? 2.6 : -2.6, p = pt(base, d), K = KIND[f.k];
    if (f.k === 'bike') { if (f.hum) f.suit = f.look; else { while (taken.includes(bikes) && bikes < 9) bikes++; f.suit = bikes++ % 9; } }
    cars.push({ i, f, K, v: build(f), ctl: 'bot', x: p.x, z: p.z, y: 0, h: p.h, vx: 0, vz: 0, vy: 0, w: 0, s: wrapS(base), prog: -row * 5.2 - 2, d, hp: f.mad ? 70 : K.hp, spare: f.mad ? SPARES : 0, back: 0, air: false, pitch: 0, roll: 0, steer: 0, fuel: 1, burn: 0, pull: 0, eng: 1, stuck: 0, rev: 0, off: 0, ghost: 0, lap: 0, rank: i + 1, plan: '', planC: -9, err: 0, dead: false, finT: 0, deadT: 0, lane: rn(-3, 3), over: null, thr: 0, brk: 0, knock: {}, net: null, skill: rn(.94, 1), inv: K.mass * 1.9 });
  });
  cars.forEach(c => { const p = at(c.s); c.d = (c.x - p.x) * -p.dz + (c.z - p.z) * p.dx; });
}
const own = c => !NET.racing || c.ctl !== 'net';   // does this phone decide what happens to it?

// ============================================================ DRIVING
const inp = { on: false, steer: 0, pedal: 0, burn: false, key: {} };
function think(c, dt) {
  const u = c.vx * Math.cos(c.h) + c.vz * Math.sin(c.h), dc = toCross(c.s), ci = whichCross(c.s), side = PASS[ci].side;
  const B = bendAt(c.s), bend = B.d, vc = Math.sqrt(c.K.lat * (TK.lat || 1) * .96 * (B.R - B.k * c.d)) * c.skill * (c.f.mad ? 1.13 : 1);
  let want = Math.min(c.K.top, Math.sqrt(vc * vc + 2 * 11 * Math.max(0, bend - 3))) * (DAY.live ? 1 : TUNE.rivals), lane = c.lane, burn = false; c.lane += rn(-1, 1) * dt * 2; c.lane = clamp(c.lane, -3.5, 3.5);
  const key = ci + ':' + Math.round((c.prog + dc) / 3 + .17), rp_ = PASS[ci].ramp, rc = rampC(rp_, clock + dc / Math.max(u, 8) / pace());
  if (dc > 20 && dc < 78 && c.planC !== key) { c.planC = key; let junk = 0; for (const o of cars) if (o.dead && Math.hypot(o.x - PASS[ci].x, o.z - PASS[ci].z) < 11) junk++; c.plan = Math.random() < c.f.jump + junk * .16 && u > (rp_.k === 't' ? 17 : 12) ? 'jump' : 'drive'; c.err = rn(-1, 1) * (.25 + c.f.nerve * .45); }
  if (c.plan === 'jump' && dc > 10 && dc < 78) { lane = rc; if (dc < 32 && c.f.k === 'rocket' && u > 15 && Math.random() < .02) burn = true; }
  else if (dc > 9 && dc < 60) {
    lane = clamp(lane, -HW, HW); if (rp_.k === 's') lane = rc > 0 ? -4.4 : 4.4; else if (side * lane > -.5) lane = -side * 2.6;   // keep off the ramp
    if (dc > 12) { const tm = dc / Math.max(u, 6);
      for (const o of cars) { if (o === c || o.dead || o.air) continue; const oc = toCross(o.s); if (oc < -7 || oc > 60 || whichCross(o.s) !== PASS[ci].mate) continue; const ou = Math.hypot(o.vx, o.vz), gap = oc / Math.max(ou, 4) - tm + c.err;
        if (c.f.mean > .5 && o.f.hum && Math.abs(gap) < 1.4) { want = clamp(dc / Math.max(oc / Math.max(ou, 4), .3), 12, c.K.top * 1.03); continue; }
        if (c.f.mad) { if (Math.abs(gap) < 1.2) want = clamp(dc / Math.max(oc / Math.max(ou, 4), .3), 14, c.K.top * 1.05); continue; } const need = 1.05 - c.f.nerve * .8; if (Math.abs(gap) < need) want = Math.min(want, gap < 0 ? u * .62 : u * (c.f.nerve > .5 ? 1.05 : .6)); } }
  }
  // steer round trouble
  if (c.f.mad && !c.air && c.fuel >= 1 && u > 12 && Math.random() < .006) burn = true;
  if ((c.plan !== 'jump' || dc > 45 || dc < 5) && !(c.f.mad && T % 3 < 1.6)) for (const o of cars) { if (o === c || Math.abs(o.y - c.y) > 1.2) continue; const rx = o.x - c.x, rz = o.z - c.z, f = rx * Math.cos(c.h) + rz * Math.sin(c.h); if (f < 1 || f > 9 + u * .7) continue; const r = -rx * Math.sin(c.h) + rz * Math.cos(c.h), rel = u - (o.vx * Math.cos(c.h) + o.vz * Math.sin(c.h)); if (rel < 2 || Math.abs(r) > 2.6) continue; const dirn = r > 0 ? -1 : 1; lane = clamp(c.d + dirn * 3.4, -6, 6); if (Math.abs(r) < 1.5 && f < 8) want *= .7; }
  const look = 6 + u * .42, p = pt(c.s + look, lane), a = angd(Math.atan2(p.z - c.z, p.x - c.x) - c.h);
  if (Math.abs(a) > .9) want *= .6;
  if (c.f.k === 'rocket' && !c.air && c.fuel >= 1 && bend > 40 && dc > 18 && c.plan !== 'jump' && Math.random() < .02) burn = true;
  return { steer: clamp(a * 2.4, -1, 1), gas: u < want ? 1 : 0, brake: u > want + 1.2 ? Math.min(1, (u - want) / 5) : 0, burn };
}
function pilot(c) {
  const k = inp.key, ks = (k.ArrowRight || k.KeyD ? 1 : 0) - (k.ArrowLeft || k.KeyA ? 1 : 0), kg = k.ArrowUp || k.KeyW ? 1 : 0, kb = k.ArrowDown || k.KeyS || k.Space ? 1 : 0;
  const u = c.vx * Math.cos(c.h) + c.vz * Math.sin(c.h); let st = inp.on ? inp.steer : ks; st = Math.sign(st) * Math.pow(Math.abs(st), 1.25) * TUNE.steer;
  const p = pt(c.s + 6 + u * .4, clamp(c.d, -5, 5)), a = angd(Math.atan2(p.z - c.z, p.x - c.x) - c.h), help = Math.abs(a) < 1.2 ? clamp(a * 2.2, -1, 1) * TUNE.help * (1 - Math.min(1, Math.abs(st)) * .55) : 0;
  return { steer: clamp(st + help, -1.15, 1.15), gas: Math.max(kb ? 0 : kg, inp.pedal), brake: Math.max(kb, -inp.pedal), burn: inp.burn || k.ShiftLeft || k.ShiftRight || k.KeyX };
}
function drive(c, dt) {
  const K = c.K, ch = Math.cos(c.h), sh = Math.sin(c.h); let u = c.vx * ch + c.vz * sh, v = -c.vx * sh + c.vz * ch;
  let i = { steer: 0, gas: 0, brake: 0, burn: 0 };
  if (!c.dead && phase !== 'count') i = c.ctl === 'me' && !c.finT ? pilot(c) : think(c, dt);
  if (c.dead) { const k = Math.exp(-2.6 * dt); if (!c.air) { c.vx *= k; c.vz *= k; c.w *= k; } }
  else {
    // stuck against something: back out, then get towed
    if (Math.abs(u) < 1.6 && i.gas && !c.air) c.stuck += dt; else if (Math.abs(u) > 4 && !c.rev) c.stuck = Math.max(0, c.stuck - dt * 2);
    if (c.stuck > .8 && !c.rev && c.stuck < 3.4 && c.ctl !== 'me') { c.rev = 1; c.stuck += .5; } if (c.rev) { c.rev -= dt; if (c.rev <= 0) c.rev = 0; }
    const lost = Math.abs(c.d) > 15 || (Math.cos(c.h - Math.atan2(at(c.s).dz, at(c.s).dx)) < -.3 && Math.abs(u) > 2 && !c.rev); c.off = lost ? c.off + dt : 0;
    if (c.stuck > 3.4 || c.off > 2.2) tow(c);
    if (c.rev && !c.air) { u += (-7 - u) * 3 * dt; i.steer = -i.steer; }
    if (!c.air) {
      const rough = Math.abs(c.d) > HW + .4 ? .72 : 1, top = K.top * (.72 + .28 * c.eng) * rough * (.3 + .7 * i.gas);   // the lever asks for a speed, not just a push
      if (!c.rev) { if (i.gas > .04) u += K.acc * (c.eng * .5 + .5) * Math.max(-.35, 1 - u / top) * dt * 1.7; else u -= clamp(u, -1, 1) * (1.6 + Math.abs(u) * .09) * dt; if (i.brake > .04) { if (u > .8) u -= Math.min(u, 21 * i.brake * dt); else if (c.ctl === 'me') u += (-6.5 * i.brake - u) * 2.5 * dt; } }
      // Cornering has a limit: ask for more and it runs wide. Lifting off tucks the nose in, power pushes it out.
      const lim = K.lat * (TK.lat || 1) * (c.burn ? .7 : 1) * (i.brake > .1 ? 1.12 : 1.1 - .1 * i.gas) / Math.max(Math.abs(u), 5), yaw = K.yaw * clamp(u / 5, -1, 1), tgt = clamp(i.steer * yaw, -lim, lim) + c.pull * clamp(u / 20, 0, 1) + (c.f.k === 'rocket' && c.burn ? Math.sin(T * 9) * .14 : 0);
      c.w += (tgt - c.w) * Math.min(1, (Math.abs(c.w) > 2.4 ? 2.2 : 8) * dt); v *= Math.exp(-K.grip * (TK.grip || 1) * (1 - .35 * i.brake) * dt); c.thr = i.gas; c.brk = i.brake;
      if (Math.abs(v) > 3.2 && Math.random() < dt * 22) dust(c.x - ch * 1.3, c.z - sh * 1.3, c.vx, c.vz, 1);
      else if (u > 14 && Math.random() < dt * 9) dust(c.x - ch * 1.5, c.z - sh * 1.5, c.vx, c.vz, 1);
    } else c.w *= Math.exp(-.6 * dt);
    if (i.burn && !c.burn && c.fuel >= 1 && c.f.k === 'rocket' && phase !== 'count') { c.burn = 1.5; c.fuel = 0; if (c === me) call('BURN!', '', 0, .7); }
    if (c.burn > 0) { c.burn -= dt; if (c.burn < 0) c.burn = 0; u += (35 - u) * 1.6 * dt; const y = c.y + 1.8; emit(puffs, c.x - ch * 5, y, c.z - sh * 5, c.vx * .2 + rn(-1, 1), rn(0, 1.5), c.vz * .2 + rn(-1, 1), rn(.35, .6), rn(.6, 1.2), rp([0xEDE3D6, 0xCFC3B4]), 1.8); }
    c.vx = ch * u - sh * v; c.vz = sh * u + ch * v; c.steer += (i.steer - c.steer) * Math.min(1, 12 * dt);
  }
  c.u = u; c.h += c.w * dt;
  const ox = c.x, oz = c.z; c.x += c.vx * dt; c.z += c.vz * dt;
  // height: ramp, flight, ground
  let r = rampAt(c.x, c.z), gy = r ? r.y : 0;
  if (r && !c.air && gy - c.y > .55) { c.x = ox; c.z = oz; const sp = Math.hypot(c.vx, c.vz); c.vx *= -.25; c.vz *= -.25; if (sp > 6) hurt(c, sp * .9, Math.cos(c.h), Math.sin(c.h), null); r = null; gy = c.y; }
  if (!c.air) {
    if (c.y - gy > .35) { c.air = true; const f = c.lastR ? c.vx * c.lastR.dx + c.vz * c.lastR.dz : 0; c.vy = Math.max(0, f) * Math.sin(c.lastR ? c.lastR.sl : 0) * 1.02; c.over = new Set(); c.airT = 0; spin(c, f); if (c === me && f > 12) SND.cheer(.6); }
    else { c.y = gy; c.lastR = r; c.tw = (c.tw || 0) + ((r && r.r.k === 't' ? lean(r) : 0) - (c.tw || 0)) * Math.min(1, 16 * dt); c.pitch += ((r ? r.sl * Math.cos(c.h - Math.atan2(r.dz, r.dx)) : 0) - c.pitch) * Math.min(1, 16 * dt); }
  }
  if (c.air) {
    c.airT += dt; roll(c); if (c === me && !c.hoop) for (const q of RAMPS) if (q.ring) { const X = c.x - q.x, Z = c.z - q.z, f = X * q.dx + Z * q.dz, d = -X * q.dz + Z * q.dx - q.side * RAMP.mid; if (Math.abs(f + 2) < 1 && Math.hypot(d, c.y + .6 - 4.1) < 2.6) { c.hoop = true; loot.ring++; loot.cash += 75; call('RING OF FIRE!', '+£75'); SND.cheer(1); } } c.vy -= G * dt; c.y += c.vy * dt; if (!c.dead) c.pitch += (clamp(Math.atan2(c.vy, Math.max(8, Math.hypot(c.vx, c.vz))) * .8, -.5, .5) - c.pitch) * 3 * dt;
    if (c.over) for (const o of cars) if (o !== c && c.y - o.y > 1 && Math.hypot(o.x - c.x, o.z - c.z) < 3.4) c.over.add(o);
    if (c.y <= gy) {
      const hit = -c.vy; c.y = gy; c.air = false; c.vy = 0; dust(c.x, c.z, c.vx, c.vz, 8); c.hoop = false; const tw = land(c);
      if (tw < 0 && !c.dead) { c.vx *= .6; c.vz *= .6; hurt(c, 34, 0, 0, null); scrap(c.x, .5, c.z, c.vx, c.vz, 12, [COL.chrome, COL.cream, 0x444444]); if (c === me) { shake = .8; SND.crash(.8); if (!c.dead) call('ROOF FIRST', 'Hit it faster', 1); } }
      else if (!c.dead && c.airT > .35) { if (tw > 0 && c === me) { loot.spins++; loot.cash += 100; call('CORKSCREW!', '+£100'); SND.cheer(1); buzz(30); } c.vx *= .95; c.vz *= .95; if (c === me) { shake = Math.max(shake, .35); SND.crash(.25); const n = c.over ? c.over.size : 0; if (n) { loot.jumped += n; loot.cash += n * 100; call(n > 1 ? 'CLEARED ' + n + '!' : 'CLEARED ONE!', '+£' + n * 100); SND.cheer(1); } else if (c.airT > .7 && !(tw > 0)) call('OVER THE TOP', 'Nobody underneath', 0, .9); } if (hit > 9.5) hurt(c, hit * .6, 0, 0, null); }
      c.over = null;
    }
  }
  // walls
  const q = nearestCentre(c.x, c.z); if (q.d > WALL) { const nx = (q.p.x - c.x) / q.d, nz = (q.p.z - c.z) / q.d, vn = c.vx * nx + c.vz * nz; c.x += nx * (q.d - WALL); c.z += nz * (q.d - WALL); if (vn < 0) { c.vx -= nx * vn * 1.35; c.vz -= nz * vn * 1.35; if (vn < -5) { hurt(c, -vn * .8, -nx, -nz, null); scrap(c.x, .5, c.z, 0, 0, 5, [COL.hay, 0xC79A4A]); } } }
  // progress, searched only near where we were
  let bs = 0, bd = 1e9; for (let o = -3; o <= 3; o += .5) { const p = at(c.s + o), D = (p.x - c.x) ** 2 + (p.z - c.z) ** 2; if (D < bd) { bd = D; bs = o; } }
  if (!c.dead) { c.s = wrapS(c.s + bs); c.prog += bs; } const p = at(c.s); c.d = (c.x - p.x) * -p.dz + (c.z - p.z) * p.dx;
  const lap = Math.max(0, Math.floor(c.prog / LEN)); if (lap > c.lap) { c.lap = lap; if (c.f.k === 'rocket') c.fuel = 1; if (lap >= LAPS && !c.finT && !c.dead && phase !== 'menu') { c.finT = clock; if (c === me) { endT = 1.4; call('FLAG!', '', 0, 1.3); SND.cheer(1); } } else if (c === me && !c.finT) call(lap === LAPS - 1 ? 'LAST LAP' : 'LAP ' + (lap + 1), '', 0, .9); }
  if (c.ghost > 0) c.ghost -= dt;
}
// Corkscrews: the twisted ramp leans the car, and the roll carries on once it is off the end. Fast enough and it comes all the way round.
const lean = r => -Math.atan(TWIST * r.u * r.u) * r.r.side;
function spin(c, f) { const r = c.lastR; c.twn = 0; if (!r || r.r.k !== 't' || f < 4) return; const air = (c.vy + Math.sqrt(c.vy * c.vy + 2 * G * Math.max(.1, c.y))) / G; c.tw0 = c.tw || 0; c.tw1 = -r.r.side * Math.PI * 2; c.twn = f > 15.5 ? air * .96 : air * 1.9; }
const roll = c => { if (c.twn) c.tw = lerp(c.tw0, c.tw1, clamp(c.airT / c.twn, 0, 1)); };
function land(c) { if (!c.twn) return 0; const bad = Math.abs(angd(c.tw)) > 1; c.tw = bad ? 0 : angd(c.tw); c.twn = 0; return bad ? -1 : 1; }
function tow(c) { const s = Math.abs(toCross(c.s)) < 26 ? c.s - (30 - toCross(c.s)) : c.s, p = pt(s, 0); if (Math.abs(toCross(c.s)) < 26) c.prog -= 30 - toCross(c.s); Object.assign(c, { s: wrapS(s), x: p.x, z: p.z, y: 0, h: p.h, vx: 0, vz: 0, vy: 0, w: 0, air: false, stuck: 0, off: 0, rev: 0, ghost: 2, pitch: 0, tw: 0, twn: 0 }); if (c === me) call('TOWED', 'Back on the track', 1, 1); }

// ============================================================ CRASHES
const near = (x, z) => { const e = eye(); return e ? clamp(1.4 - Math.hypot(e.x - x, e.z - z) / 60, .08, 1) : 0; };
function contacts() {
  const n = cars.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = cars[i], b = cars[j]; if (a.ghost > 0 || b.ghost > 0 || (a.x - b.x) ** 2 + (a.z - b.z) ** 2 > 18) continue;
    const dy = a.y - b.y; let best = 0, B = null;
    for (const p of a.K.c) for (const q of b.K.c) { const ax = a.x + Math.cos(a.h) * p, az = a.z + Math.sin(a.h) * p, bx = b.x + Math.cos(b.h) * q, bz = b.z + Math.sin(b.h) * q, d = Math.hypot(bx - ax, bz - az) || .01, pen = a.K.r + b.K.r - d; if (pen > best) { best = pen; B = { nx: (bx - ax) / d, nz: (bz - az) / d, px: ax + (bx - ax) / d * a.K.r, pz: az + (bz - az) / d * a.K.r }; } }
    if (!B) continue;
    // Each phone works out only what happens to the cars it runs, then tells the other phone about the hit.
    const oa = own(a), ob = own(b), split = !(oa && ob), t0 = performance.now(), fresh = !split || t0 - (a.knock[b.i] || -1e9) > 420; 
    if (Math.abs(dy) > .75) { // somebody is above somebody
      const [t, u] = dy > 0 ? [a, b] : [b, a]; if (Math.abs(dy) < u.K.hgt && t.vy < 0) { const f = -t.vy; if (own(t)) { t.vy = 4.2; t.y = u.y + u.K.hgt; } if (!fresh) continue; a.knock[b.i] = b.knock[a.i] = t0; scrap(u.x, 1.2, u.z, 0, 0, 10, [0x888888, COL.cream, COL.chrome]); SND.crash(.8 * near(u.x, u.z)); if (t.over) t.over.delete(u); if (!u.dead) { hurt(u, 15 + f, 0, 0, t); if (own(t) && !own(u)) tellHit(u, t, 0, 0, 0, 15 + f, 0, 0); if (t === me) { call('CRUSHED ' + u.f.n, '+£100'); loot.cash += 100; } else if (u === me) call('LANDED ON', 'By ' + t.f.n, 1); if (t.f.k !== 'bike') hurt(t, 5, 0, 0, null); } } continue; }
    const { nx, nz } = B, ma = a.K.mass * (a.dead ? 1.2 : 1), mb = b.K.mass * (b.dead ? 1.2 : 1), rax = B.px - a.x, raz = B.pz - a.z, rbx = B.px - b.x, rbz = B.pz - b.z;
    const sm = 1 / ma + 1 / mb; if (oa) { a.x -= nx * best * (1 / ma) / sm; a.z -= nz * best * (1 / ma) / sm; } if (ob) { b.x += nx * best * (1 / mb) / sm; b.z += nz * best * (1 / mb) / sm; }
    const vax = a.vx - a.w * raz, vaz = a.vz + a.w * rax, vbx = b.vx - b.w * rbz, vbz = b.vz + b.w * rbx, vn = (vax - vbx) * nx + (vaz - vbz) * nz; if (vn <= 0) continue;
    const ca = rax * nz - raz * nx, cb = rbx * nz - rbz * nx, J = 1.25 * vn / (sm + ca * ca / a.inv + cb * cb / b.inv);
    if (oa && (fresh || vn > 1)) { a.vx -= J * nx / ma; a.vz -= J * nz / ma; a.w = clamp(a.w - ca * J / a.inv, -7, 7); } if (ob && (fresh || vn > 1)) { b.vx += J * nx / mb; b.vz += J * nz / mb; b.w = clamp(b.w + cb * J / b.inv, -7, 7); }
    if (vn < 3 || !fresh) continue; if (split) a.knock[b.i] = b.knock[a.i] = t0;
    SND.crash(clamp(vn / 24, 0, 1) * near(B.px, B.pz));
    scrap(B.px, .6, B.pz, (a.vx + b.vx) / 2, (a.vz + b.vz) / 2, clamp(vn, 2, 14) | 0, [COL.chrome, 0x444444, COL.cream, COL.desertRed, COL.mustard]); dust(B.px, B.pz, 0, 0, 4);
    const da = a.dead, db = b.dead, pa = vn * 2 * mb / (ma + mb), pb = vn * 2 * ma / (ma + mb); hurt(a, pa, nx, nz, b); hurt(b, pb, -nx, -nz, a);
    if (oa && !ob && vn > 4) tellHit(b, a, J * nx / mb, J * nz / mb, cb * J / b.inv, pb, -nx, -nz); if (ob && !oa && vn > 4) tellHit(a, b, -J * nx / ma, -J * nz / ma, -ca * J / a.inv, pa, nx, nz);
    if (me && (a === me || b === me) && vn > 7) felt(a === me ? b : a, vn, a === me ? db : da);
  }
}
function felt(o, vn, was) {            // the player was in it
  shake = Math.max(shake, vn / 22); if (vn > 13 && !me.dead && !NET.racing) { slow = .3; slowT = .45; } loot.hits++;
  const mine = Math.abs(angd(Math.atan2(o.z - me.z, o.x - me.x) - me.h)) < .7, theirs = Math.abs(angd(Math.atan2(me.z - o.z, me.x - o.x) - o.h));
  if (was || o.dead || me.dead) return; if (mine && theirs > .9 && theirs < 2.3) call('T-BONED ' + o.f.n, Math.round(vn * 2.6 * pace()) + ' MPH'); else if (!mine && theirs < .7) call('T-BONED', 'By ' + o.f.n, 1);
}
function hurt(c, p, nx, nz, by) {       // n points from the car into whatever it hit
  const f = nx * Math.cos(c.h) + nz * Math.sin(c.h), r = -nx * Math.sin(c.h) + nz * Math.cos(c.h);
  if (nx || nz) dent(c, f, r, clamp(p / 26, .06, .75));
  if (c.dead || p < 3 || !own(c)) return; if (by) { c.by = by; c.byT = T; }
  const zone = f < -.6 ? .45 : Math.abs(r) > .75 ? 1.45 : 1; let dmg = (p - 2.5) * 1.15 * zone; if (by && by.f.mad) dmg *= .4; if (c.f.mad) dmg *= 1.7; if (c === me && !NET.on && !DAY.live && store.n < 3) dmg *= .55;   // go easy on somebody's first two races

  if (phase !== 'count' && !c.finT) c.hp -= dmg;
  if (f > .6) c.eng = Math.max(.2, c.eng - dmg / 110); else if (Math.abs(r) > .75) c.pull = clamp(c.pull + Math.sign(r) * dmg / 420, -.22, .22);
  if (c.hp <= 0) wreck(c);
}
const _p = new THREE.Vector3();
function dent(c, f, r, amt) { const l = Math.hypot(f, r) || 1; f /= l; r /= l; const cx = f * 1.9, cz = r * c.K.w; for (let j = 0; j < c.v.own.length; j++) { const a = c.v.own[j].attributes.position, P = a.array, O = M[c.K.model].parts[c.v.keys[j]].g.attributes.position.array; for (let i = 0; i < P.length; i += 3) { const dx = P[i] - cx, dz = P[i + 2] - cz, D = dx * dx * .6 + dz * dz; if (D < 1.7) { const k = (1 - D / 1.7) * amt * (.6 + .8 * Math.abs(Math.sin(P[i] * 9 + P[i + 1] * 13 + P[i + 2] * 7))); P[i] -= f * k; P[i + 2] -= r * k * .8; P[i + 1] += Math.sin(P[i] * 7 + P[i + 2] * 5) * k * .25; for (let n = 0; n < 3; n++) P[i + n] = clamp(P[i + n], O[i + n] - .34, O[i + n] + .34); } } a.needsUpdate = true; } }
function wreck(c) {
  if (c.dead) return; c.dead = true; c.hp = 0; if (c.spare > 0) { c.spare--; c.back = T + rn(3.5, 6); } c.deadT = c.deadT || clock || .01; c.burn = 0; if (NET.racing && own(c)) nsend({ t: 'k', n: NET.no, i: c.i, b: c.by && T - c.byT < 3 ? c.by.i : -1 }); boom(c.x, c.y, c.z); scrap(c.x, 1, c.z, c.vx, c.vz, 18, [0x333333, COL.chrome, COL.cream, 0x555555]); c.v.mat.color.setHex(0x8a7a70); if (c.v.flame) c.v.flame.visible = false; if (c.v.plate) c.v.plate.visible = false;
  if (!c.air) { c.vy = 3.5; c.air = true; c.y += .05; c.over = null; } c.spin = rn(-2, 2);
  const w = c.v.wheels[Math.random() * c.v.wheels.length | 0]; if (w && c.f.k !== 'bike') w.visible = false;
  if (c.v.rider) { const o = c.v.rider; if (c.v.riderLo) c.v.riderLo.visible = false; scene.attach(o); c.fly = { vx: c.vx * .7 + rn(-4, 4), vy: 9, vz: c.vz * .7 + rn(-4, 4), w: rn(5, 9) }; }
  if (c.f.k === 'rocket') blast(c);
  SND.crash(near(c.x, c.z)); if (phase === 'race') SND.cheer(.7);
  if (me && phase === 'race') {
    if (c === me) { endT = 2.4; if (!NET.racing) { slow = .25; slowT = .9; } shake = 1; buzz(200); call('WRECKED', c.by && T - c.byT < 2 ? 'By ' + c.by.f.n : '', 1, 2.2); }
    else { if (own(c) && c.by === me && T - c.byT < 3) credit(c); lastOne(); }
  }
}
// A rocket car goes up like one: everything close by gets thrown. Each phone moves only the cars it runs.
function blast(c) {
  boom(c.x, c.y + .6, c.z); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; emit(fires, c.x, .5, c.z, Math.cos(a) * 13, rn(1, 4), Math.sin(a) * 13, rn(.5, .9), rn(.3, .55), rp([0xFF6A1F, 0xFFC23A, 0xFFF4C8]), .8); }
  const e = eye(); if (e) shake = Math.max(shake, clamp(1 - Math.hypot(e.x - c.x, e.z - c.z) / 30, 0, .9));
  for (const o of cars) { const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz) || .1; if (o === c || d > 6.5 || o.ghost > 0 || !own(o) || o.y > 2.5) continue; const k = 1 - d / 7; o.vx += dx / d * 9 * k / o.K.mass; o.vz += dz / d * 9 * k / o.K.mass; o.w = clamp(o.w + rn(-3, 3) * k, -7, 7); o.by = c.by && c.by !== o ? c.by : c; o.byT = T; hurt(o, 7 * k, -dx / d, -dz / d, null); }
}
function revive(c) {                                 // a fresh car, back on the track, same driver, no wiser
  const src = M[c.K.model].parts; c.v.own.forEach((g, i) => { g.attributes.position.array.set(src[c.v.keys[i]].g.attributes.position.array); g.attributes.position.needsUpdate = true; }); c.v.mat.color.setHex(0xffffff); c.v.wheels.forEach(w => w.visible = true);
  Object.assign(c, { dead: false, deadT: 0, back: 0, paid: 0, hp: c.f.mad ? 70 : c.K.hp, eng: 1, pull: 0, fuel: 1, burn: 0, roll: 0, pitch: 0, by: null, over: null, fly: null }); if (own(c)) tow(c); for (let i = 0; i < 8; i++) emit(puffs, c.x + rn(-1, 1), .6, c.z + rn(-1, 1), rn(-2, 2), rn(1, 3), rn(-2, 2), rn(.4, .7), .8, 0xEDE3D6, 1.5);
}
function credit(c) { if (!me || c.paid) return; c.paid = 1; loot.wrecks++; loot.cash += 200; call('WRECKED ' + c.f.n, '+£200'); }
function lastOne() { if (me && !me.dead && !me.finT && endT < 0 && cars.every(o => o === me || gone(o))) { endT = 1.6; me.last = true; } }
const buzz = n => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) {} };

// ============================================================ CAMERA + VIEW
const cp = new THREE.Vector3(0, 60, 60), cl = new THREE.Vector3(); let ch = 0, cSnap = true, watch = null;
const done = c => c.dead || c.finT > 0 || c.last;
function eye() { if (!me) return null; if (phase !== 'card' || !NET.racing) return watch = null, me; if (!watch || watch.dead || !cars.includes(watch)) { const l = cars.filter(c => !c.dead && c !== me); watch = l.find(c => c.f.hum && !done(c)) || l.sort((a, b) => b.prog - a.prog)[0] || me; cSnap = true; } return watch; }
function look(dt) {
  if (phase === 'menu' || !me) { const a = T * .07, [o, y] = TK.orbit; cp.set(Math.sin(a) * o, y, Math.cos(a) * o); cl.set(0, (cam.aspect < 1 ? -13 : -8) * o / 50, 0); cam.position.copy(cp); cam.lookAt(cl); return; }
  const e = eye();
  const mv = Math.hypot(e.vx, e.vz), fv = (cam.aspect < 1 ? 66 : 48) + clamp((mv - 9) / 16, 0, 1.4) * 11; cam.fov += (fv - cam.fov) * Math.min(1, 4 * dt); cam.updateProjectionMatrix();   // the view opens up with speed
  const tr = at(e.s), th = Math.atan2(tr.dz, tr.dx); let want = e.dead ? ch : mv > 4 ? Math.atan2(e.vz, e.vx) : e.h; want = e.dead ? ch : th + clamp(angd(want - th), -.6, .6) * .6;
  const dc = toCross(e.s), k = clamp((62 - dc) / 26, 0, 1) * clamp((dc - 2) / 12, 0, 1), sd = PASS[whichCross(e.s)].thr; camBlend += (k - camBlend) * Math.min(1, 3 * dt);
  want += sd * TUNE.turn * Math.PI / 180 * camBlend; if (cSnap) { ch = want; } ch += angd(want - ch) * Math.min(1, 4.2 * dt);
  const por = cam.aspect < 1, back = (por ? 13.5 : 11) * TUNE.cam + camBlend * 5 + e.y * .8, up = (por ? 8.6 : 5.6) * TUNE.cam + camBlend * 5 + e.y * .9, ah = 9 + camBlend * 9;
  const c = Math.cos(ch), s = Math.sin(ch); _p.set(e.x - c * back, up, e.z - s * back); if (cSnap) { cp.copy(_p); cSnap = false; } cp.lerp(_p, Math.min(1, 14 * dt));
  cl.set(e.x + c * ah, 1 + e.y * .4, e.z + s * ah); cam.position.copy(cp); if (shake > 0) { cam.position.x += rn(-1, 1) * shake * .6; cam.position.y += rn(-1, 1) * shake * .5; shake = Math.max(0, shake - dt * 2); } cam.lookAt(cl);
}
function draw(dt) {
  for (const c of cars) { const v = c.v; v.g.position.set(c.x, c.y, c.z); v.g.rotation.y = -c.h; if (c.dead && c.air) c.roll += c.spin * dt; else if (c.dead) c.roll += (clamp(c.roll, -.12, .12) - c.roll) * 6 * dt;
    else { if (v.tag) v.tag.visible = c !== eye(); const lean = c.f.k === 'bike' ? clamp(c.w * (c.u || 0) * .03, -.75, .75) : clamp(-c.w * (c.u || 0) * .006, -.12, .12); c.roll += (lean - c.roll) * Math.min(1, 9 * dt); }
    if (c.dead && c.f.k === 'bike' && !c.air) c.roll = 1.45; v.tilt.rotation.set(c.roll + (c.tw || 0), 0, c.pitch); v.tilt.position.y = c.tw ? (1 - Math.cos(c.tw)) * .75 : 0; v.g.visible = !(c.ghost > 0 && (T * 9 | 0) % 2); const far = v.g.position.distanceToSquared(cam.position) > 1500; v.lo.visible = far; v.hi.visible = !far;
    for (const w of v.wheels) { w.userData.m.rotation.z -= (c.u || 0) / .36 * dt * pace() * (c.dead ? 0 : 1); if (w.userData.front && c.f.k !== 'bike') w.rotation.y = -c.steer * .45; }
    if (v.flame && !c.dead) { v.flame.visible = c.burn > 0; if (c.burn > 0) { v.flame.scale.set(rn(.8, 1.5), rn(.85, 1.15), rn(.85, 1.15)); v.flame.rotation.x = Math.random() * 6; } }
    if (c.fly) { const o = v.rider, f = c.fly; f.vy -= 16 * dt; o.position.x += f.vx * dt; o.position.y += f.vy * dt; o.position.z += f.vz * dt; o.rotateOnAxis(_p.set(.2, .3, .93).normalize(), f.w * dt); if (o.position.y < -.35) { o.position.y = -.35; if (f.vy < -3) dust(o.position.x, o.position.z, 0, 0, 4); f.vy *= -.35; f.vx *= .7; f.vz *= .7; f.w *= .6; if (Math.abs(f.vy) < 1) { f.vy = 0; f.w *= .9; f.vx *= .9; f.vz *= .9; } } }
    if (c.dead && Math.random() < dt * 5) emit(puffs, c.x, c.y + 1, c.z, rn(-.4, .4), rn(1.5, 3), rn(-.4, .4), rn(.3, .6), rn(1.2, 2.2), rp([0x3b332e, 0x5a4c44]), 1.8); if (c.dead && T - 0 > 0 && Math.random() < dt * 4) emit(fires, c.x + rn(-.6, .6), c.y + .9, c.z + rn(-.4, .4), 0, rn(1, 2.4), 0, rn(.15, .35), .5, rp([0xFF6A1F, 0xFFC23A]), .3);
    else if (!c.dead && c.eng < .7 && Math.random() < dt * 14 * (1 - c.eng)) emit(puffs, c.x + Math.cos(c.h) * 1.5, c.y + 1, c.z + Math.sin(c.h) * 1.5, rn(-.4, .4), rn(1, 2.4), rn(-.4, .4), rn(.2, .4), rn(.6, 1.2), c.eng < .4 ? 0x5a4c44 : 0xF5EFE6, 1.8); }
  stepPool(puffs, dt, 0); stepPool(fires, dt, 1); stepPool(bits, dt, 2);
  TK.crowd.forEach((m, i) => m.position.y = Math.max(0, Math.sin(T * 7 + i * 3)) * .28);
  moveRamps(); nightly(dt); const f = eye() || { x: 0, z: 0 }; sun.target.position.set(f.x + Math.cos(ch) * 12, 0, f.z + Math.sin(ch) * 12); sun.position.set(sun.target.position.x + 60, 90, sun.target.position.z + 42);
}
const mx = $('map').getContext('2d'); let mapBg = null;
function ranks() {
  if (NET.order) { NET.order.forEach((i, n) => cars[i].rank = n + 1); return; }
  [...cars].sort((a, b) => (a.finT || 1e9) - (b.finT || 1e9) || (a.dead - b.dead) || (a.dead ? b.deadT - a.deadT : b.prog - a.prog)).forEach((c, i) => c.rank = i + 1);
}
function hud() {
  ranks(); $('pos').textContent = me.rank + '/' + FIELD; $('lap').textContent = Math.min(LAPS, me.lap + 1) + '/' + LAPS; $('hp').style.width = clamp(me.hp / me.K.hp, 0, 1) * 100 + '%'; $('alive').textContent = cars.filter(c => !gone(c)).length; $('fu').style.width = (me.burn ? me.burn / 1.5 : me.fuel) * 100 + '%'; $('burn').classList.toggle('empty', me.fuel < 1);
  $('mph').textContent = Math.round(Math.hypot(me.vx, me.vz) * 2.6 * pace()); $('stick').style.top = (inp.pedal > 0 ? 62 - inp.pedal * 50 : 62 - inp.pedal * 28) + '%';
  const ms = TK.map, X = x => 142 + x * ms, Y = z => 78 + z * ms; mx.clearRect(0, 0, 284, 156); mx.lineWidth = 11.3 * ms; mx.strokeStyle = '#B9713F'; mx.beginPath(); for (let s = 0; s <= LEN; s += 5) { const p = at(s); s ? mx.lineTo(X(p.x), Y(p.z)) : mx.moveTo(X(p.x), Y(p.z)); } mx.closePath(); mx.stroke();
  for (const c of cars) { if (c === me) continue; mx.fillStyle = c.dead ? '#1a0e08' : c.f.hum ? SEAT[c.i].c : '#F2E0D5'; mx.beginPath(); mx.arc(X(c.x), Y(c.z), c.dead ? 5 : c.f.hum ? 9 : 6, 0, 7); mx.fill(); } mx.fillStyle = '#F2C54B'; mx.strokeStyle = '#2a1a10'; mx.lineWidth = 3; mx.beginPath(); mx.arc(X(me.x), Y(me.z), 10, 0, 7); mx.fill(); mx.stroke();
  // side arrows: how badly the next car across will meet you
  let w = 0; const dc = toCross(me.s), ci = whichCross(me.s), u = Math.max(5, Math.hypot(me.vx, me.vz)); if (!me.dead && !me.air && dc > 2 && dc < 55) for (const o of cars) { if (o.dead || o === me || whichCross(o.s) !== PASS[ci].mate) continue; const oc = toCross(o.s); if (oc < -5 || oc > 65) continue; const gap = Math.abs(oc / Math.max(4, Math.hypot(o.vx, o.vz)) - dc / u); w = Math.max(w, clamp(1.35 - gap, 0, 1)); }
  const rt = PASS[ci].thr > 0; $('wl').style.opacity = rt ? 0 : w; $('wr').style.opacity = rt ? w : 0; const z = 'scale(' + (.7 + w * .6) + ')'; $('wl').style.transform = $('wr').style.transform = z;
  // threading the crossing
  const O = fromX(me.x, me.z); if (O < 7 && !me.air && !me.dead) { said.in = true; for (const o of cars) if (o !== me && !o.dead && Math.hypot(o.vx, o.vz) > 8 && !o.air && Math.abs(Math.cos(o.h - me.h)) < .6) said.near = Math.min(said.near || 99, Math.hypot(o.x - me.x, o.z - me.z)); if (said.hits === undefined) said.hits = loot.hits; } else if (said.in && O > 9) { if (said.near < 8.5 && loot.hits === said.hits && !me.dead) { loot.thread++; loot.cash += 50; call('THREADED IT!', '+£50'); SND.cheer(.8); } said.in = false; said.near = 99; said.hits = undefined; }
}
let callT = 0; function call(a, b, bad, t) { if (!me || phase === 'menu') return; const e = $('call'); e.children[0].textContent = a; e.children[0].style.fontSize = Math.min(33, 460 / String(a).length) + 'px'; e.children[1].textContent = b || ''; e.children[1].style.display = b ? '' : 'none'; e.className = 'panel' + (bad ? ' bad' : ''); void e.offsetWidth; e.classList.add('show'); callT = t || 1.3; }

