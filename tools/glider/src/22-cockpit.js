// ---------- 3D cockpit: panel, gauges (live canvas texture), stick ----------
const cockpitGroup = new THREE.Group();
glider.add(cockpitGroup);                       // glider-local coords, follows attitude
cockpitGroup.visible = false;

const cpMat = (color, rough, o) => ATMO.patch(new THREE.MeshStandardMaterial({ color, roughness: rough, envMap: AIRFRAME.paint.envMap, envMapIntensity: 0.55, ...o }));
const darkMat = cpMat(0x15181c, 0.92, { envMapIntensity: 0.15 }), greyMat = cpMat(0x6d747b, 0.75), gelMat = cpMat(0xe9e8e3, 0.28), wallMat = cpMat(0x8b9095, 0.95, { side: THREE.DoubleSide, envMapIntensity: 0.25 }), redMat = new THREE.MeshBasicMaterial({ color: 0xd8261c });

// the glass: nearly nothing, but it carries the sky's reflection where it curves away
const innerGlass = new THREE.Mesh(canopyMesh.geometry, new THREE.MeshStandardMaterial({
  color: 0xd6e6f2, transparent: true, opacity: 0.055, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
cockpitGroup.add(innerGlass);

// a lofted surface: rows of points -> smooth mesh
function loft(rows, mat) {
  const n = rows[0].length, P = [], I = []; for (const r of rows) for (const q of r) P.push(...q);
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < n; i++) { const o = j * n + i; I.push(o, o + 1, o + n, o + 1, o + n + 1, o + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); cockpitGroup.add(m); return m;
}
const spanN = (a, c, n) => Array.from({ length: n + 1 }, (_, i) => a + (c - a) * i / n);
// plan of the cockpit rim: widest at the shoulders, closing to the nose
const rimX = z => 0.235 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, z - 1.25) / 1.42, 2.2))), rimY = z => 0.205 - 0.055 * Math.max(0, z - 1.5);
// the nose ahead of the canopy: one smooth skin, falling away from you
const bothN = cpMat(0xe9e8e3, 0.28, { side: THREE.DoubleSide });
loft(spanN(2.02, 2.92, 14).map(z => { const t = (z - 2.02) / 0.9, w = 0.196 * Math.sqrt(Math.max(0.0004, 1 - Math.pow(t, 2.3))), top = 0.178 - 0.150 * t * t; return spanN(-Math.PI / 2, Math.PI / 2, 16).map(q => [Math.sin(q) * w, top - 0.15 * (1 - Math.cos(q)) * (1 - 0.4 * t), z]); }), bothN);
// rim, wall and floor on either side
for (const sd of [-1, 1]) {
  loft([[0.000, 0.012], [0.006, 0.020], [-0.004, 0.024], [-0.018, 0.020], [-0.022, 0.006], [-0.018, -0.006]].map(([o, y]) => spanN(0.7, 2.42, 22).map(z => [sd * (rimX(z) + o), rimY(z) + y - 0.012, z])), bothN);
  loft([[-0.016, -0.004], [-0.024, -0.05], [-0.030, -0.13], [-0.075, -0.21], [-0.24, -0.24]].map(([o, y]) => spanN(0.7, 2.3, 16).map(z => [sd * Math.max(0, rimX(z) + o), rimY(z) + y, z])), wallMat);
}
// anti-glare hood over the panel, and the pedestal below it
loft(spanN(0, 1, 5).map(t => spanN(-Math.PI / 2, Math.PI / 2, 18).map(q => { const w = 0.166 - 0.014 * t; return [Math.sin(q) * w, 0.226 + 0.090 * Math.pow(Math.max(0, Math.cos(q)), 0.34) - 0.018 * t, 1.885 + 0.17 * t]; })), cpMat(0x101215, 1, { side: THREE.DoubleSide, envMapIntensity: 0.08 }));
const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.22, 0.14), darkMat); pedestal.position.set(0, 0.03, 1.98); cockpitGroup.add(pedestal);

// the yaw string: a bit of red wool taped to the glass, the best instrument in the cockpit
const yawString = new THREE.Group(); yawString.position.set(0, 0.392, 2.02); yawString.rotation.x = 0.50;
{ const tape = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.0008, 0.012), gelMat), P = []; tape.position.z = 0.004;
  for (let i = 0; i <= 8; i++) P.push(new THREE.Vector3(0, 0, -i * 0.0095)); yawString.add(tape, new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 16, 0.0011, 5), redMat)); }
cockpitGroup.add(yawString);

// control stick, animated from input, and the blue lever on the left wall
const stick = new THREE.Group(); stick.position.set(0, 0.0, 1.70);
{ const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0065, 0.12, 10), greyMat); arm.position.y = 0.05;
  const grip = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.0095, 0.001], [0.0115, 0.012], [0.0100, 0.028], [0.0122, 0.044], [0.0118, 0.054], [0.007, 0.060], [0, 0.061]].map(q => new THREE.Vector2(q[0], q[1])), 14), darkMat); grip.position.y = 0.105;
  const ptt = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.004, 8), redMat); ptt.position.y = 0.167; stick.add(arm, grip, ptt); }
const lever = new THREE.Group(); lever.position.set(0.185, 0.12, 1.62);
{ const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.07, 8), greyMat), knob = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 8), cpMat(0x2450a8, 0.45)); arm.position.y = 0.035; knob.position.y = 0.074; lever.add(arm, knob); lever.rotation.x = -0.15; }
cockpitGroup.add(stick, lever);

// ---------- the instrument faces: one live canvas, painted each frame ----------
const ICW = 512, ICH = 320, ICK = ATMO.high ? 2 : 1.5;
const icv = document.createElement('canvas'); icv.width = ICW * ICK; icv.height = ICH * ICK;
const ictx = icv.getContext('2d'); ictx.scale(ICK, ICK);
const istatic = document.createElement('canvas'); istatic.width = ICW * ICK; istatic.height = ICH * ICK;

const G = {  // gauge layout: top row ASI / AI / ALT, bottom row VARIO / HDG
  asi:   { x: 92,  y: 92,  r: 66 },
  ai:    { x: 256, y: 92,  r: 66 },
  alt:   { x: 420, y: 92,  r: 66 },
  vario: { x: 168, y: 240, r: 56 },
  hdg:   { x: 344, y: 240, r: 56 },
};
const rad = d => d * Math.PI / 180;

const IFONT = '"DIN Alternate", Bahnschrift, "Helvetica Neue", Arial, sans-serif';
function face(ctx, g, label, unit) {
  const R = g.r + 7; let q = ctx.createLinearGradient(g.x - R, g.y - R, g.x + R, g.y + R);
  q.addColorStop(0, '#5b6066'); q.addColorStop(0.45, '#23262a'); q.addColorStop(1, '#0c0d0f');
  ctx.fillStyle = q; ctx.beginPath(); ctx.arc(g.x, g.y, R, 0, 7); ctx.fill();
  ctx.fillStyle = '#050607'; ctx.beginPath(); ctx.arc(g.x, g.y, g.r + 2, 0, 7); ctx.fill();
  q = ctx.createRadialGradient(g.x, g.y - g.r * 0.3, 4, g.x, g.y, g.r); q.addColorStop(0, '#1b1d20'); q.addColorStop(1, '#0b0c0e');
  ctx.fillStyle = q; ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, 7); ctx.fill();
  ctx.fillStyle = '#c9cdd0'; ctx.textAlign = 'center'; ctx.font = '600 9.5px ' + IFONT; if (label) ctx.fillText(label, g.x, g.y - g.r * 0.26);
  ctx.font = '8.5px ' + IFONT; if (unit) ctx.fillText(unit, g.x, g.y - g.r * 0.30 + 10);
}
function screw(ctx, x, y) {
  const q = ctx.createLinearGradient(x - 4, y - 4, x + 4, y + 4); q.addColorStop(0, '#8d9297'); q.addColorStop(1, '#33373b');
  ctx.fillStyle = q; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); ctx.strokeStyle = '#15171a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - 2.4, y - 1.6); ctx.lineTo(x + 2.4, y + 1.6); ctx.stroke();
}
// light on the cover glass, painted over needle and all
function glass(ctx, g) {
  ctx.save(); ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, 7); ctx.clip();
  const q = ctx.createLinearGradient(g.x - g.r, g.y - g.r, g.x + g.r * 0.4, g.y + g.r * 0.5); q.addColorStop(0, 'rgba(215,232,250,.20)'); q.addColorStop(0.42, 'rgba(215,232,250,.05)'); q.addColorStop(0.43, 'rgba(215,232,250,0)');
  ctx.fillStyle = q; ctx.fillRect(g.x - g.r, g.y - g.r, g.r * 2, g.r * 2); ctx.restore();
}
function ticks(ctx, g, min, max, a0, a1, step, fmt) {
  ctx.strokeStyle = '#f1f3f4'; ctx.fillStyle = '#f1f3f4'; ctx.font = '600 13px ' + IFONT; ctx.textAlign = 'center';
  for (let v = min; v <= max + 1e-9; v += step) {
    const a = rad(a0 + (v - min) / (max - min) * (a1 - a0));
    const c = Math.cos(a), sn = Math.sin(a);
    const lab = fmt(v), L = lab === '' ? 9 : 13; ctx.lineWidth = lab === '' ? 1.4 : 2.4;
    ctx.beginPath();
    ctx.moveTo(g.x + c * (g.r - L), g.y + sn * (g.r - L));
    ctx.lineTo(g.x + c * (g.r - 3),  g.y + sn * (g.r - 3));
    ctx.stroke();
    if (lab !== '') ctx.fillText(lab, g.x + c * (g.r - 24), g.y + sn * (g.r - 24) + 4);
  }
}
function needleAt(ctx, g, aDeg, len = 0.80, color = '#f6f7f7') {
  ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(rad(aDeg)); ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 3; ctx.shadowOffsetY = 2 * ICK;
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(g.r * len, 0); ctx.lineTo(g.r * len - 9, -2.6); ctx.lineTo(0, -2.1); ctx.lineTo(-g.r * 0.2, -3.2); ctx.lineTo(-g.r * 0.2, 3.2); ctx.lineTo(0, 2.1); ctx.lineTo(g.r * len - 9, 2.6); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.fillStyle = '#26292d'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, 7); ctx.fill(); ctx.restore();
}

function rrPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
{ // prerender everything that never moves — rounded binnacle on transparent corners
  const c = istatic.getContext('2d'); c.scale(ICK, ICK);
  c.clearRect(0, 0, ICW, ICH);
  rrPath(c, 3, 3, ICW - 6, ICH - 6, 54); c.fillStyle = '#2c2f33'; c.fill(); c.save(); c.clip();
  for (let i = 0; i < 9000; i++) { const l = 30 + Math.random() * 44 | 0; c.fillStyle = 'rgba(' + l + ',' + l + ',' + (l + 2) + ',.55)'; c.fillRect(Math.random() * ICW, Math.random() * ICH, 1.3, 1.3); }      // crackle paint
  c.restore(); c.lineWidth = 2; c.strokeStyle = '#3a3e43'; c.stroke();
  for (const [x, y] of [[26, 160], [486, 160], [174, 20], [338, 20], [256, 300], [92, 300], [420, 300]]) screw(c, x, y);
  c.fillStyle = '#d8dadb'; c.fillRect(214, 184, 84, 17); c.fillStyle = '#17191b'; c.font = '600 11px ' + IFONT; c.textAlign = 'center'; c.fillText('G-KHAL', 256, 196.5);
  face(c, G.asi, 'AIRSPEED', 'm/s'); ticks(c, G.asi, 0, 80, 135, 405, 10, v => v % 20 ? '' : v);
  face(c, G.alt, 'ALTITUDE', '100 m'); ticks(c, G.alt, 0, 500, -90, 270, 50, v => v % 100 || v === 500 ? '' : v / 100);
  face(c, G.vario, 'CLIMB', 'm/s');  ticks(c, G.vario, -8, 8, 44, 316, 1, v => v % 4 ? '' : Math.abs(v));
  // airspeed arcs: yellow for care, green for flying, red line
  for (const [v0, v1, col] of [[12, 45, '#3fa34d'], [45, 68, '#e0b020']]) { c.strokeStyle = col; c.lineWidth = 3.5; c.beginPath(); c.arc(G.asi.x, G.asi.y, G.asi.r - 1.5, rad(135 + v0 / 80 * 270), rad(135 + v1 / 80 * 270)); c.stroke(); }
  { const q = rad(135 + 68 / 80 * 270); c.strokeStyle = '#d8342a'; c.lineWidth = 3; c.beginPath(); c.moveTo(G.asi.x + Math.cos(q) * (G.asi.r - 14), G.asi.y + Math.sin(q) * (G.asi.r - 14)); c.lineTo(G.asi.x + Math.cos(q) * G.asi.r, G.asi.y + Math.sin(q) * G.asi.r); c.stroke(); }
  face(c, G.ai, '');          // horizon: fully dynamic
  face(c, G.hdg, '');         // compass: fully dynamic
}

const panelTex = new THREE.CanvasTexture(icv);
panelTex.colorSpace = THREE.SRGBColorSpace;
panelTex.anisotropy = 4;
const panelMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(0.30, 0.1875),
  new THREE.MeshBasicMaterial({ map: panelTex, alphaTest: 0.5, color: 0xd0d0d0 })
);
panelMesh.position.set(0, 0.21, 1.89);
panelMesh.rotation.set(0.24, Math.PI, 0);               // faces the pilot, tilted back
cockpitGroup.add(panelMesh);

function led(ctx, x, y, text, color, big) {      // a number drum behind a small window
  const fs = big ? 17 : 14; ctx.font = '600 ' + fs + 'px ' + IFONT;
  const w = Math.max(big ? 40 : 36, ctx.measureText(text).width + 10), h = fs + 5;
  ctx.fillStyle = '#000'; ctx.fillRect(x - w / 2, y - h / 2, w, h); ctx.lineWidth = 1; ctx.strokeStyle = '#44494e'; ctx.strokeRect(x - w / 2, y - h / 2, w, h);
  ctx.textAlign = 'center'; ctx.fillStyle = color; ctx.fillText(text, x, y + fs * 0.35);
}

function paintInstruments() {
  if (!cockpit) return;
  ictx.clearRect(0, 0, ICW, ICH);
  ictx.drawImage(istatic, 0, 0, ICW, ICH);
  const speed = vel.length();
  const agl = pos.y - Math.max(0, world.height(pos.x, pos.z));
  const clamp01 = (v, a, b) => Math.max(a, Math.min(b, v));

  needleAt(ictx, G.asi, 135 + clamp01(speed, 0, 80) / 80 * 270);
  needleAt(ictx, G.vario, 180 + clamp01(vel.y, -8, 8) * 17);
  needleAt(ictx, G.alt, -90 + (((pos.y % 500) + 500) % 500) / 500 * 360, 0.76);

  led(ictx, G.asi.x, G.asi.y + 27, String(speed | 0), '#f3f4f4', true);
  led(ictx, G.alt.x, G.alt.y + 27, String(Math.max(0, agl) | 0), '#f3f4f4', true);
  led(ictx, G.vario.x + 6, G.vario.y + 24, (vel.y >= 0 ? '+' : '−') + Math.abs(vel.y).toFixed(1), '#f3f4f4', false);

  // artificial horizon
  const bank = Math.atan2(R.y, U.y);
  const pitchDeg = Math.asin(clamp01(F.y, -1, 1)) * 180 / Math.PI;
  const g = G.ai;
  ictx.save();
  ictx.beginPath(); ictx.arc(g.x, g.y, g.r - 3, 0, 7); ictx.clip();
  ictx.translate(g.x, g.y);
  ictx.rotate(-bank);
  ictx.translate(0, clamp01(pitchDeg, -32, 32) / 32 * g.r * 0.85);
  ictx.fillStyle = '#3f78b8'; ictx.fillRect(-160, -200, 320, 200);
  ictx.fillStyle = '#6d4e30'; ictx.fillRect(-160, 0, 320, 200);
  ictx.strokeStyle = '#fff'; ictx.lineWidth = 2;
  ictx.beginPath(); ictx.moveTo(-160, 0); ictx.lineTo(160, 0); ictx.stroke();
  ictx.strokeStyle = '#dce8f0'; ictx.lineWidth = 1;
  for (const pd of [-20, -10, 10, 20]) {
    const yy = -pd / 32 * g.r * 0.85, hw = Math.abs(pd) === 10 ? 14 : 22;
    ictx.beginPath(); ictx.moveTo(-hw, yy); ictx.lineTo(hw, yy); ictx.stroke();
  }
  ictx.restore();
  ictx.strokeStyle = '#ffb13d'; ictx.lineWidth = 3.5; ictx.lineCap = 'round';
  ictx.beginPath();
  ictx.moveTo(g.x - 34, g.y); ictx.lineTo(g.x - 10, g.y); ictx.lineTo(g.x - 4, g.y + 7);
  ictx.lineTo(g.x, g.y); ictx.lineTo(g.x + 4, g.y + 7); ictx.lineTo(g.x + 10, g.y);
  ictx.lineTo(g.x + 34, g.y);
  ictx.stroke();

  // compass card
  const hdg = Math.atan2(-F.x, F.z);
  const h = G.hdg;
  ictx.save();
  ictx.beginPath(); ictx.arc(h.x, h.y, h.r - 3, 0, 7); ictx.clip();
  ictx.translate(h.x, h.y);
  ictx.rotate(-hdg);
  ictx.strokeStyle = '#cfdde4'; ictx.fillStyle = '#cfdde4';
  ictx.font = '600 16px ' + IFONT; ictx.textAlign = 'center';
  for (let d = 0; d < 360; d += 30) {
    const a = rad(d - 90);
    ictx.lineWidth = d % 90 ? 1.5 : 2.5;
    ictx.beginPath();
    ictx.moveTo(Math.cos(a) * (h.r - 14), Math.sin(a) * (h.r - 14));
    ictx.lineTo(Math.cos(a) * (h.r - 5),  Math.sin(a) * (h.r - 5));
    ictx.stroke();
    if (d % 90 === 0) {
      ictx.save();
      ictx.translate(Math.cos(a) * (h.r - 26), Math.sin(a) * (h.r - 26));
      ictx.rotate(rad(d));
      ictx.fillText('NESW'[d / 90], 0, 5);
      ictx.restore();
    }
  }
  ictx.restore();
  ictx.strokeStyle = '#ffd76a'; ictx.lineWidth = 3;
  ictx.beginPath(); ictx.moveTo(h.x, h.y - h.r + 2); ictx.lineTo(h.x, h.y - h.r + 14); ictx.stroke();
  led(ictx, h.x, h.y + 4, String((((hdg * 180 / Math.PI) + 360) % 360) | 0).padStart(3, '0'), '#f3f4f4', false);
  for (const k in G) glass(ictx, G[k]);

  panelTex.needsUpdate = true;
}

// stick and lever follow the player's hands
function updateCockpitProps() {
  if (!cockpit) return;
  stick.rotation.x += (lastPT * 0.28 - stick.rotation.x) * 0.3;
  stick.rotation.z += (lastRT * 0.28 - stick.rotation.z) * 0.3;
  const tucked = keys.ShiftLeft || keys.ShiftRight || touchTuck;
  // wool leans away from the slip and is never quite still
  const slip = vel.lengthSq() > 9 ? Math.max(-0.7, Math.min(0.7, vel.dot(R) / vel.length() * 3)) : 0, tm = performance.now() / 1000;
  yawString.rotation.y += (slip + Math.sin(tm * 9.3) * 0.035 + Math.sin(tm * 15.1) * 0.02 - yawString.rotation.y) * 0.3;
  lever.rotation.x += ((tucked ? -0.6 : -0.15) - lever.rotation.x) * 0.25;
}

// flight-path marker: where the glider is actually going
const vProj = new THREE.Vector3();
function updateVVM() {
  const el = $('vvm');
  if (!cockpit || vel.lengthSq() < 4 || dead) { el.style.display = 'none'; return; }
  vProj.copy(pos).addScaledVector(vTmp.copy(vel).normalize(), 150).project(camera);
  if (vProj.z > 1 || Math.abs(vProj.x) > 1.1 || Math.abs(vProj.y) > 1.1) { el.style.display = 'none'; return; }
  el.style.display = 'block';
  el.style.left = ((vProj.x * 0.5 + 0.5) * innerWidth - 10) + 'px';
  el.style.top = ((-vProj.y * 0.5 + 0.5) * innerHeight - 10) + 'px';
}

