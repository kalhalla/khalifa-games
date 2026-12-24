window.__F = (() => {
  const r3 = v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v, V3 = () => new THREE.Vector3();
  const pos = o => o ? (o.isObject3D ? o.getWorldPosition(V3()) : o) && ['x', 'y', 'z'].map(k => r3((o.isObject3D ? o.getWorldPosition(V3()) : o)[k])) : null;
  const shown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const mats = o => Array.isArray(o.material) ? o.material : [o.material];
  const drawn = o => o.isMesh && o.geometry && o.geometry.attributes.position && shown(o) && mats(o).some(m => m && m.visible !== false && !(m.transparent && m.opacity < 0.02));
  const hex = o => { const m = mats(o)[0]; return m && m.color ? m.color.getHexString() : '-'; };
  const label = o => { const n = []; for (let p = o; p && p !== scene; p = p.parent) if (p.name) n.unshift(p.name); return (n.slice(-3).join('/') || '(no name)') + ' ' + o.geometry.type + ' #' + hex(o); };
  // vertices the mesh really draws (cut GLB parts carry the whole model's vertices, so follow the index), in world space, skinned if need be
  function eachVert(o, fn) { o.updateWorldMatrix(true, false); const g = o.geometry, P = g.attributes.position, I = g.index, v = V3(), seen = I ? new Uint8Array(P.count) : null, n = I ? I.count : P.count;
    for (let k = 0; k < n; k++) { const i = I ? I.getX(k) : k; if (seen) { if (seen[i]) continue; seen[i] = 1; } if (o.isSkinnedMesh) o.getVertexPosition(i, v); else v.fromBufferAttribute(P, i); v.applyMatrix4(o.matrixWorld); fn(v); } }
  // sole of one foot: a mesh of its own, or the vertices a skinned robot ties to that side's foot and toe joints
  function sole(model, sd) { const f = model.getObjectByName('foot_' + sd) || model.getObjectByName('shin_' + sd) || model.getObjectByName('leg_' + sd); if (!f) return null; let lo = 1e9, at = null, n = 0; const re = new RegExp('^(foot|toe)_' + sd + '(_|$)'), v = V3();
    model.updateMatrixWorld(true); model.traverse(o => { if (!drawn(o)) return; if (o.isSkinnedMesh) { o.skeleton.update(); const B = o.skeleton.bones.map(b => { for (let p = b; p && p !== model; p = p.parent) if (re.test(p.name)) return true; return false; }), g = o.geometry, I = g.attributes.skinIndex, W = g.attributes.skinWeight; if (!B.some(Boolean)) return;
        for (let i = 0; i < g.attributes.position.count; i++) { let k = 0; for (let j = 1; j < 4; j++) if (W.getComponent(i, j) > W.getComponent(i, k)) k = j; if (!B[I.getComponent(i, k)]) continue; n++; o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld); if (v.y < lo) { lo = v.y; at = [v.x, v.z]; } } }
      else { let mine = false; for (let p = o; p && p !== model; p = p.parent) if (p === f) mine = true; if (mine) eachVert(o, q => { n++; if (q.y < lo) { lo = q.y; at = [q.x, q.z]; } }); } }); return n ? lo - G(...at) : null; }
  // the two eyes: two meshes, or one mesh whose lit faces fall in two groups left and right of the middle
  function eyes(r) { const f = r.userData.face; if (!f || !f.eyes) return 0; if (f.eyes.length > 1) return f.eyes.filter(e => drawn(e.mesh)).length; const m = f.eyes[0] && f.eyes[0].mesh; if (!m || !drawn(m)) return 0; const p = m.geometry.attributes.position; let l = 0, q = 0, mid = 0; m.geometry.computeBoundingBox(); const w = m.geometry.boundingBox.max.x - m.geometry.boundingBox.min.x, c = (m.geometry.boundingBox.max.x + m.geometry.boundingBox.min.x) / 2; for (let i = 0; i < p.count; i++) { const x = (p.getX(i) - c) / w; if (Math.abs(x) < 0.04) mid++; else if (x < 0) l++; else q++; } return l && q && !mid ? 2 : 1; }
  const span = root => { let lo = 1e9, hi = -1e9, loAt = null, hiBy = null, n = 0; root.updateMatrixWorld(true); root.traverse(o => { if (!drawn(o)) return; n++; if (o.isSkinnedMesh) o.skeleton.update(); eachVert(o, v => { if (v.y < lo) { lo = v.y; loAt = [v.x, v.z]; } if (v.y > hi) { hi = v.y; hiBy = o; } }); }); return { lo, hi, loAt, top: hiBy ? label(hiBy) : null, meshes: n }; };
  const G = (x, z) => shackletonScene.getGroundY(x, z);

  function bodies() {
    const out = { robots: [], astronaut: null };
    robots.forEach((r, i) => { const s = span(r), feet = {};
      const model = r.userData.glb || r;
      for (const sd of ['L', 'R']) { const q = sole(model, sd); feet[sd] = q === null ? null : r3(q); }
      out.robots.push({ who: ['P-03', 'L-07', 'M-08'][i], height: r3(s.hi - s.lo), aboveGround: r3(s.hi - G(r.position.x, r.position.z)), lowest: s.loAt ? r3(s.lo - G(...s.loAt)) : null, feet, topPart: s.top, meshes: s.meshes, built: !!r.userData.glb, eyes: eyes(r) }); });
    const a = span(astronautRoot); out.astronaut = { height: r3(a.hi - a.lo), lowest: r3(a.lo - G(...a.loAt)), topPart: a.top, meshes: a.meshes }; return out;
  }
  function geometry() {
    const bad = [], seen = new Set(); let meshes = 0, vis = 0;
    scene.traverse(o => { if (!o.geometry) return; meshes++; if (o.isMesh && shown(o)) vis++;
      o.updateWorldMatrix(true, false); if (o.matrixWorld.elements.some(e => !isFinite(e))) bad.push({ what: 'NaN world matrix', who: label(o) });
      if (seen.has(o.geometry)) return; seen.add(o.geometry); const g = o.geometry, at = g.attributes;
      for (const k in at) { const A = at[k].array || (at[k].data && at[k].data.array); if (!A) continue; let n = 0; for (let i = 0; i < A.length; i++) if (A[i] !== A[i] || Math.abs(A[i]) === Infinity) n++; if (n) bad.push({ what: 'NaN in ' + k + ' (' + n + ' of ' + A.length + ')', who: label(o), at: pos(o) }); }
      if (!at.position || !at.position.count) { bad.push({ what: 'empty geometry', who: label(o), at: pos(o) }); return; }
      if (g.index) { let mx = 0; const I = g.index.array; for (let i = 0; i < I.length; i++) if (I[i] > mx) mx = I[i]; if (mx >= at.position.count) bad.push({ what: 'index past the last vertex', who: label(o) }); }
      if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere; if (!(s.radius >= 0) || !isFinite(s.center.x + s.center.y + s.center.z + s.radius)) bad.push({ what: 'NaN bounding sphere', who: label(o) });
      if (o.isMesh && !at.normal && !mats(o)[0].flatShading && !mats(o)[0].isMeshBasicMaterial) bad.push({ what: 'no normals (draws black)', who: label(o) }); });
    return { objects: meshes, visibleMeshes: vis, bad };
  }
  // Faces of different colours lying in one plane (within 2 mm) and overlapping. Large ground meshes, instanced rocks,
  // see-through materials and anything with polygon offset are left out. "open" = nothing within 0.5 m in front of it, so it can be seen.
  function coplanar(root, skip) {
    const T = [], c0 = V3(); let ox = null; const a = V3(), b = V3(), c = V3(), e1 = V3(), e2 = V3(), n = V3(), col = new THREE.Color();
    root.traverse(o => { if (!drawn(o) || o.isInstancedMesh || (skip && skip(o))) return; const m = mats(o)[0]; if (mats(o).length > 1 || m.polygonOffset || m.depthWrite === false || m.transparent) return;
      const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); o.updateWorldMatrix(true, false); if (g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() > 60) return;
      if (!ox) ox = o.getWorldPosition(V3()); const P = g.attributes.position, C = m.vertexColors && g.attributes.color, I = g.index, N = Math.min(I ? I.count : P.count, g.drawRange.count), get = o.isSkinnedMesh ? (o.skeleton.update(), (v, i) => o.getVertexPosition(i, v)) : (v, i) => v.fromBufferAttribute(P, i);
      for (let k = 0; k + 2 < N; k += 3) { const i = I ? I.getX(k) : k, j = I ? I.getX(k + 1) : k + 1, l = I ? I.getX(k + 2) : k + 2;
        get(a, i).applyMatrix4(o.matrixWorld).sub(ox); get(b, j).applyMatrix4(o.matrixWorld).sub(ox); get(c, l).applyMatrix4(o.matrixWorld).sub(ox);
        n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a)); const A = n.length() / 2; if (!(A > 1e-4)) continue; n.multiplyScalar(0.5 / A);
        let f = 1; const q = Math.abs(n.x) > 0.02 ? n.x : Math.abs(n.y) > 0.02 ? n.y : n.z; if (q < 0) { f = -1; n.negate(); }
        col.copy(m.color || c0); if (C) { col.r *= C.getX(i); col.g *= C.getY(i); col.b *= C.getZ(i); }
        T.push({ v: [a.toArray(), b.toArray(), c.toArray()], n: n.toArray(), d: n.dot(a), f, o, ds: m.side === THREE.DoubleSide, ck: m.map ? m.map.uuid : null, c: [col.r, col.g, col.b].map(Math.sqrt) }); } });
    const H = new Map(), key = (t, dd) => t.n.map(x => Math.round(x * 40)).join() + '|' + (Math.round(t.d / 0.004) + dd); T.forEach((t, i) => { const k = key(t, 0); (H.get(k) || H.set(k, []).get(k)).push(i); });
    const clip = (A, B) => { let P = A; const s = Math.sign((B[1][0] - B[0][0]) * (B[2][1] - B[0][1]) - (B[1][1] - B[0][1]) * (B[2][0] - B[0][0]));
      for (let i = 0; i < 3 && P.length; i++) { const p = B[i], q = B[(i + 1) % 3], D = r => s * ((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])), O = []; for (let j = 0; j < P.length; j++) { const u = P[j], w = P[(j + 1) % P.length], du = D(u), dw = D(w); if (du >= 0) O.push(u); if (du * dw < 0) { const t = du / (du - dw); O.push([u[0] + (w[0] - u[0]) * t, u[1] + (w[1] - u[1]) * t]); } } P = O; }
      let S = 0, cx = 0, cy = 0; for (let j = 0; j < P.length; j++) { const u = P[j], w = P[(j + 1) % P.length]; S += u[0] * w[1] - u[1] * w[0]; cx += u[0]; cy += u[1]; } return [Math.abs(S) / 2, cx / (P.length || 1), cy / (P.length || 1)]; };
    const pairs = new Map(); let tests = 0;
    const test = (s, t) => { if (s.ck === t.ck && (s.ck || Math.max(...s.c.map((x, i) => Math.abs(x - t.c[i]))) < 0.06) || (s.f !== t.f && !s.ds && !t.ds) || tests > 4e7) return; tests++;
      if (s.n[0] * t.n[0] + s.n[1] * t.n[1] + s.n[2] * t.n[2] < 0.9998) return; for (let k = 0; k < 3; k++) if (Math.abs(s.n[0] * t.v[k][0] + s.n[1] * t.v[k][1] + s.n[2] * t.v[k][2] - s.d) > 0.002) return;
      const ax = Math.abs(s.n[0]) > 0.6 ? 0 : Math.abs(s.n[1]) > 0.6 ? 1 : 2, u = (ax + 1) % 3, w = (ax + 2) % 3, pr = q => q.v.map(p => [p[u], p[w]]);
      const [A, cx, cy] = clip(pr(s), pr(t)), area = A / Math.abs(s.n[ax]); if (area < 2e-4) return; const p = []; p[u] = cx; p[w] = cy; p[ax] = (s.d - s.n[u] * cx - s.n[w] * cy) / s.n[ax];
      const k = s.o.id < t.o.id ? s.o.id + ',' + t.o.id : t.o.id + ',' + s.o.id, e = pairs.get(k) || { a: s.o, b: t.o, area: 0, big: 0 }; e.area += area; if (area > e.big) { e.big = area; e.p = p; e.cols = [s, t].map(q => q.ck ? 'texture' : '#' + q.c.map(x => Math.round(Math.min(1, x) * 255).toString(16).padStart(2, '0')).join('')); e.n = s.n.map(x => x * s.f); } pairs.set(k, e); };
    for (const [k, L] of H) { L.sort((x, y) => x - y); for (let i = 0; i < L.length; i++) { for (let j = i + 1; j < L.length; j++) test(T[L[i]], T[L[j]]); const M = H.get(key(T[L[i]], 1)); if (M) for (const j of M) test(T[L[i]], T[j]); } }
    const list = [...pairs.values()].sort((x, y) => y.area - x.area); let open = 0, openArea = 0; const rows = [];
    for (const e of list.slice(0, 250)) { let near = 1e9; const o = e.p.map((x, k) => x + e.n[k] * 0.004), d = e.n;
      for (const t of T) { const n = t.n, dn = n[0] * d[0] + n[1] * d[1] + n[2] * d[2]; if (Math.abs(dn) < 1e-4) continue; const s = (t.d - n[0] * o[0] - n[1] * o[1] - n[2] * o[2]) / dn; if (s < 0 || s > 0.5 || s > near) continue; const h = [o[0] + d[0] * s, o[1] + d[1] * s, o[2] + d[2] * s];
        let inside = true, sg = 0; for (let k = 0; k < 3; k++) { const p = t.v[k], q = t.v[(k + 1) % 3], x = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], y = [h[0] - p[0], h[1] - p[1], h[2] - p[2]], z = (x[1] * y[2] - x[2] * y[1]) * n[0] + (x[2] * y[0] - x[0] * y[2]) * n[1] + (x[0] * y[1] - x[1] * y[0]) * n[2]; if (z * sg < 0) { inside = false; break; } if (z) sg = Math.sign(z); } if (inside) near = s; }
      const wx = e.p.map((x, k) => x + ox.getComponent(k)), floor = Math.abs(wx[0]) < 1000 ? G(wx[0], wx[2]) : WL_ORIGIN.y; if (wx[1] < floor + 0.5 && e.n[1] < -0.5) near = 0;   // underside resting on the ground
      const isOpen = near > 0.5; if (isOpen) { open++; openArea += e.area; } if (isOpen && rows.length < 25) rows.push({ cm2: Math.round(e.area * 1e4), a: label(e.a), b: label(e.b), seenAs: e.cols.join(' over '), faces: ['x', 'y', 'z'].map((k, i) => Math.abs(e.n[i]) > 0.7 ? (e.n[i] > 0 ? '+' : '-') + k : '').join('') || 'slant', at: e.p.map((x, k) => r3(x + ox.getComponent(k))) }); }
    return { triangles: T.length, pairs: list.length, open, openCm2: Math.round(openArea * 1e4), rows, checked: Math.min(250, list.length), complete: tests <= 4e7 };
  }
  // Drawn ground against the height he walks on, and rocks that float.
  function ground() {
    const big = []; scene.traverse(o => { if (!drawn(o) || o.isInstancedMesh || o === earth) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); o.updateWorldMatrix(true, false); const m = mats(o)[0]; if (m.side === THREE.BackSide) return; if (o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() > 60) big.push(o); });
    const rc = new THREE.Raycaster(), dn = new THREE.Vector3(0, -1, 0), h = [], gaps = [], near = []; let miss = 0;
    for (let i = 0; i < 160; i++) { const a = i * 2.39996, r = 6 + 184 * Math.sqrt(i / 160), x = Math.cos(a) * r, z = Math.sin(a) * r, g = G(x, z); h.push(r3(g)); rc.set(new THREE.Vector3(x, g + 6, z), dn); rc.far = 14; const t = rc.intersectObjects(big, false)[0]; if (!t) miss++; else { const d = t.point.y - g; gaps.push(d); if (r < 100) near.push([r3(d), r3(x), r3(z)]); } }
    near.sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]));
    for (const [x, z] of [[-10, 14], [14, 14], [20, 60], [-28, 8], [-6, 30], [0, 4], [-75, 80], [-35, 5], [8, 8], [-3, 21]]) h.push(r3(G(x, z)));
    gaps.sort((x, y) => x - y); const mean = gaps.reduce((s, v) => s + v, 0) / (gaps.length || 1);
    let rocks = 0; const float = []; const v = V3(); scene.traverse(o => { if (!drawn(o) || o.isInstancedMesh || o.name === 'boulders' || !(mats(o)[0] === boulderFloorMat || mats(o)[0] === boulderMat)) return; const w = o.getWorldPosition(V3()); if (Math.hypot(w.x, w.z) > CRATER_FLOOR - 4) return; rocks++; let low = 1e9; eachVert(o, q => { const t = boxTopAt(q.x, q.z, 1e9), d = q.y - (t > -1e8 && t < q.y + 1 ? Math.max(t, G(q.x, q.z)) : G(q.x, q.z)); if (d < low) low = d; }); if (low > 0.02) float.push({ gap: r3(low), at: pos(o), who: label(o) }); });
    return { groundMeshes: big.map(label), heights: h, points: gaps.length, missed: miss, drawnMinusWalked: { min: r3(gaps[0]), mean: r3(mean), max: r3(gaps[gaps.length - 1]) }, within100m: { points: near.length, over5cm: near.filter(q => Math.abs(q[0]) > 0.05).length, worst: near.slice(0, 5) }, rocks, floating: float.length, floatRows: float.sort((a, b) => b.gap - a.gap).slice(0, 8) };
  }
  const box = b => [b.x, b.z, b.hx, b.hz, Math.atan2(b.s, b.c), b.y0, b.y1].map(r3).concat([b.walkable, b.enabled !== false, b.level || 'crater', b.tag || '']);
  function colliders_() { const f = f => { let s = 0; for (const h of f.h) if (h > -1e8) s++; const R = (f.n - 1) * ROCK_CELL / 2; return [f.x0 + R, f.z0 + R, R, f.top, Math.sqrt(s * ROCK_CELL * ROCK_CELL / Math.PI)].map(r3).concat([f.wall]); };   // centre x z, reach, top, radius of its solid outline, wall
    return { round: colliders.map(c => [c.x, c.z, c.r, c.h].map(r3).concat([!!c.rock])), box: boxColliders.map(box), rock: rockFields.map(f), wreckLocal: wreckLevel.boxes.length, occluders: cameraOccluders.length }; }
  // Names and fields that code looks up by name.
  function names() {
    const keys = (o, d) => { const out = []; for (const k in o) { const v = o[k]; out.push(k + (Array.isArray(v) ? '[' + v.length + ']' : '')); if (d && v && v.constructor === Object) keys(v, d - 1).forEach(x => out.push(k + '.' + x)); } return out.filter(k => !/^_glow|^gait\b|^gait\./.test(k)); };
    const under = r => { const s = []; r.traverse(o => { if (o.name) s.push(o.name); }); return s; }; const b = []; astronautRoot.traverse(o => { if (o.isBone) b.push(o.name); });
    const out = { bones: b, clips: Object.keys(animClips), flyerUD: keys(flyer.userData, 1), shipUD: keys(starship.userData, 0), seatedHead: seatedHeadBone ? [seatedHeadBone.name] : [], hatch: keys(hatchAssembly, 0), cabDoor: keys(flyer.userData.assembled || {}, 0), crateUD: keys(crates[0].userData, 0), wreckParts: Object.keys(wreckInterior.parts), s4: Object.keys(s4), s6: Object.keys(s6), reach: reach.bones ? ['upper', 'fore', 'hand'].map(k => k + ':' + reach.bones[k].name) : [], seat: astroSeat.bones ? Object.keys(astroSeat.bones) : [] };
    robots.forEach((r, i) => { const L = 'PLM'[i]; out['robot' + L + '_UD'] = keys(r.userData, 1).filter(k => !/^gaitCadence/.test(k)); if (r.userData.glb) out['robot' + L + '_nodes'] = under(r.userData.glb).filter(n => /^(arm|forearm|leg|hand|shin|foot|toe|tool)_|^body$/.test(n)); });
    for (const k in out) out[k] = [...new Set(out[k])].sort(); return out;
  }
  // Things the brief freezes: puzzle parts, interaction points, camera, sun, fog, exposure, lights.
  function frozen() {
    const size = o => { const b = new THREE.Box3().setFromObject(o), s = b.getSize(V3()); return [s.x, s.y, s.z].map(r3); }, part = o => o && o.isObject3D ? { p: pos(o), size: size(o) } : null, P = wreckInterior.parts, o = {};
    for (const k in P) if (P[k] && P[k].isObject3D) o['stab.' + k] = part(P[k]); for (const k of ['plating', 'pin', 'panel', 'brace']) o['s4.' + k] = part(s4[k]); for (const k of ['batt', 'chunk', 'dishPivot']) if (s6[k]) o['s6.' + k] = part(s6[k]);
    const xy = q => { const e = {}; for (const k in q) if (typeof q[k] === 'number') e[k] = r3(q[k]); return e; }; const lights = []; scene.traverse(l => { if (l.isLight) lights.push(l.type + ' ' + l.color.getHexString() + (l === wreckLevel.lamp ? ' suit lamp' : ' d' + r3(l.distance || 0) + ' ' + pos(l.parent === scene && l.isDirectionalLight ? { x: 0, y: 0, z: 0 } : l))); });
    return Object.assign(o, { interactables: (wreckInterior.interactables || []).map(q => q.key + ' ' + (q.drag ? pos(q.drag) : '')), hatch: [r3(hatchInteract.x), r3(hatchInteract.z), hatchInteract.r], tanks: pos(refillPanel), flyer: pos(flyerHeading), flyerPose: r3(flyerState.heading), ship: pos(starship).concat(starship.scale.toArray()), stab: xy(STAB_POS), rescueSteps: rescue.steps.concat([rescue.top]).map(s => [s.x, s.z, s.y1].map(r3)), foot: iceV2.FOOT.map(xy), reflector: xy(iceV2.R), braceAt: xy(braceV2.B), grips: (Array.isArray(braceV2.GRIPS) ? braceV2.GRIPS : Object.values(braceV2.GRIPS)).map(xy), cratePositions: cratePositions.map(pos), zones: wreckLevel.zones.map(z => [z.name, r3(z.x0), r3(z.x1)].concat(z.pos || [])), airlock: Object.assign(xy(airlockCycle), airlockCycle.SPAWN),
      exposure: renderer.toneMappingExposure, tone: renderer.toneMapping, fov: camera.fov, fog: scene.fog ? [scene.fog.color.getHexString(), scene.fog.near, scene.fog.far] : null, shadow: renderer.shadowMap.type, lights: lights.sort() });
  }
  return { bodies, geometry, coplanar, ground, colliders: colliders_, names, frozen, span };
})(); 1
