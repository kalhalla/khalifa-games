'use strict';
// Eight Lives '76, test 1. World-building helpers and palette below are copied from Stuntmania '76.
const COL = {
  desertRed:    0xE24A2E,
  burntOrange:  0xC85820,
  mustard:      0xF2C54B,
  turquoise:    0x3CC1C3,
  denim:        0x2C568A,
  cream:        0xF2E0D5,
  dustyTeal:    0x7FB2A6,
  lightGrey:    0xCFC7BD,
  rockShadow:   0x6B2A1A,
  rockMid:      0xB8553A,
  rockLight:    0xD67A55,
  rockHi:       0xE89970,
  wood:         0x8B5A2B,
  woodDark:     0x5D3C1A,
  chrome:       0xB8B8C0,
  tyre:         0x222222,
  skyHi:        0xFFD9A8,
  skyLo:        0xF2E0D5,
  skin:         0xE8B898,
  helmetWhite:  0xF5EFE6,
  hay:          0xD4A75A,
  rocketSilver: 0xCFCAC0,
  fire:         0xFF6A1F,
};

const ENV = {
  // Display colours (what you see under neutral light); converted to linear below.
  haze:      0xD8BABB,   // horizon / fog — the lavender-pink of the far mesas
  skyLow:    0xF3DCC6,
  skyMid:    0xEFE2D8,
  skyTop:    0xD2D7E2,
  sun:       0xFBF1DC,
  cloud:     0xF8EDE3,
  sandTop:   0xE29A5E,
  sandRim:   0xD8854F,
  runway:    0xEBB27A,
  cliffHi:   0xD2663F,
  cliffMid:  0xC0553A,
  cliffLo:   0xA94632,
  cliffDeep: 0x8F3A2B,
  gorge:     0xDDA26C,
  river:     0xF0D9B2,
  outcrop:   0xD47448,
  cactus:    0x6B8A4A,
  cactusDk:  0x557540,
  shrub:     0x9A9545,
  shrubDk:   0x7E7E3A,
};
const linCol = hex => new THREE.Color(hex).convertSRGBToLinear();
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
let wrand = mulberry32(1976);
const wr = (a, b) => a + (b - a) * wrand();
const wpick = arr => arr[Math.floor(wrand() * arr.length)];

// ---------- merged-geometry batches ----------------------------------------
const _bm = new THREE.Matrix4(), _bq = new THREE.Quaternion(), _be = new THREE.Euler();
const _bv = new THREE.Vector3(), _bs = new THREE.Vector3(), _bc = new THREE.Color();

function newBatch() { return { pos: [], col: [] }; }
function batchGeom(b, geom, x, y, z, rx, ry, rz, hex, vary, sx, sy, sz) {
  const g = geom.index ? geom.toNonIndexed() : geom;
  _be.set(rx || 0, ry || 0, rz || 0);
  _bq.setFromEuler(_be);
  _bm.compose(_bv.set(x, y, z), _bq, _bs.set(sx || 1, sy || 1, sz || 1));
  g.applyMatrix4(_bm);
  _bc.setHex(hex).convertSRGBToLinear();
  if (vary) { const k = 1 + (wrand() - 0.5) * vary; _bc.r *= k; _bc.g *= k; _bc.b *= k; }
  const p = g.attributes.position.array;
  for (let i = 0; i < p.length; i += 3) {
    b.pos.push(p[i], p[i + 1], p[i + 2]);
    b.col.push(_bc.r, _bc.g, _bc.b);
  }
  if (g !== geom) g.dispose();
  geom.dispose();
}
function rockBox(b, w, h, d, x, y, z, ry, hex, j, flatTop, vary) {
  const geom = new THREE.BoxGeometry(w, h, d);
  const pos = geom.attributes.position;
  const cache = {};
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
    const key = px.toFixed(3) + ',' + py.toFixed(3) + ',' + pz.toFixed(3);
    let o = cache[key];
    if (!o) {
      const lockY = flatTop && py > 0;
      o = cache[key] = [(wrand() - 0.5) * j, lockY ? 0 : (wrand() - 0.5) * j * 0.6, (wrand() - 0.5) * j];
    }
    pos.setXYZ(i, px + o[0], py + o[1], pz + o[2]);
  }
  batchGeom(b, geom, x, y, z, 0, ry || 0, 0, hex, vary === undefined ? 0.07 : vary);
}
function flushBatch(b, castShadow, receiveShadow) {
  if (!b.pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, new THREE.MeshPhongMaterial({
    color: 0xFFFFFF, vertexColors: true, shininess: 0, flatShading: true,
  }));
  m.castShadow = !!castShadow;
  m.receiveShadow = receiveShadow !== false;
  scene.add(m);
  return m;
}
function farMesa(b, x, z, w, d, topY) {
  const H = topY + 45;
  // Talus apron
  rockBox(b, w * 1.25, H * 0.12, d * 1.25, x, -45 + H * 0.06, z, wr(-0.1, 0.1), ENV.cliffMid, Math.min(4, w * 0.06), false, 0.05);
  // Body in stepped tiers
  const tiers = [[0.62, 1.0], [0.26, 0.86], [0.12, 0.72]];
  let y = -45 + H * 0.08;
  for (const [hf, sf] of tiers) {
    const bh = H * hf;
    rockBox(b, w * sf * wr(0.95, 1.05), bh, d * sf * wr(0.95, 1.05), x + wr(-1, 1), y + bh / 2, z + wr(-1, 1),
      wr(-0.05, 0.05), wpick([ENV.cliffHi, ENV.cliffMid]), Math.min(3, w * 0.05), false, 0.05);
    y += bh;
  }
  // Cap
  rockBox(b, w * 0.7, 1.2, d * 0.7, x, y + 0.4, z, 0, ENV.sandRim, 0.8, false, 0.03);
  // A couple of buttress columns for blocky facets
  for (let i = 0; i < 2; i++) {
    const cw = w * wr(0.12, 0.2), ch = H * wr(0.5, 0.8);
    rockBox(b, cw, ch, cw, x + (wrand() < 0.5 ? -1 : 1) * w * 0.45, -45 + ch / 2, z + d * wr(0.2, 0.5),
      wr(-0.1, 0.1), ENV.cliffMid, cw * 0.15, false, 0.05);
  }
}
function saguaro(b, x, z, h, armCount, ry) {
  const c = () => wpick([ENV.cactus, ENV.cactusDk]);
  batchGeom(b, new THREE.BoxGeometry(0.62, h, 0.62), x, h / 2, z, 0, ry, 0, c(), 0.05);
  batchGeom(b, new THREE.BoxGeometry(0.46, 0.3, 0.46), x, h + 0.15, z, 0, ry, 0, c(), 0.05);
  const sides = armCount >= 2 ? [1, -1] : [wrand() < 0.5 ? 1 : -1];
  for (const s of sides.slice(0, armCount)) {
    const e = h * wr(0.38, 0.6);
    const up = h * wr(0.25, 0.38);
    const dx = Math.cos(ry) * s, dz = -Math.sin(ry) * s;
    batchGeom(b, new THREE.BoxGeometry(0.75, 0.42, 0.42), x + dx * 0.62, e, z + dz * 0.62, 0, ry, 0, c(), 0.05);
    batchGeom(b, new THREE.BoxGeometry(0.44, up, 0.44), x + dx * 0.92, e + up / 2 - 0.1, z + dz * 0.92, 0, ry, 0, c(), 0.05);
  }
}
function shrub(b, x, z, r) {
  batchGeom(b, new THREE.IcosahedronGeometry(1, 0), x, r * 0.35, z, 0, wr(0, 3), 0,
    wpick([ENV.shrub, ENV.shrubDk]), 0.08, r, r * 0.6, r);
}
