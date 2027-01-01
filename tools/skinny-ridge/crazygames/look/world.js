  const LK = setLook(planet), OUT = FACET.slice(1).concat([104,145,210]), cols = [];
  for (let j = -(4+OUT.length); j <= 4+OUT.length; j++) cols.push(j);
  const across = (j, s) => { const a = Math.abs(j), w = wide(s), E = edge(s); return Math.sign(j)*(a < 3 ? a*w/2 : a === 3 ? (w+E)/2 : a === 4 ? E : E+OUT[a-5]); };
  // rows run across the world, not across the trail, so bends can never fold the ground over itself
  const ground = (s,j) => {
    const c = across(j, s), p = at(s), a = Math.abs(c), x = p.x + c*mix(1/Math.cos(p.h), 1, smooth(16,84,a)), z = p.z, k = TRAIL/wide(s);
    if (inCave(s) && Math.abs(j) > 4) return [x, hill(s, a, x), z, s, 20];
    const q = p.h === 0 && at(s-25).h === 0 && at(s+25).h === 0 ? { s, d:c } : project(x, z, s, 45), f = smooth(9,30,Math.abs(q.d));
    const d = Math.abs(j) > 4 ? Math.sign(j)*Math.max(edge(s), Math.abs(q.d)) : q.d;
    return [x, Math.abs(j) > 4 ? land(mix(q.s,s,f), d, x, z) : H(q.s)+berm(q.s,q.d), z, q.s, q.d*k];
  };
  const NR = rows.length, NC = cols.length, NV = NR*NC, GP = new Float32Array(NV*3), GSD = new Float32Array(NV*2), GN = new Float32Array(NV*3), GL = new Uint8Array(NV*2);
  for (let i = 0, k = 0; i < NR; i++) for (let j = 0; j < NC; j++, k++) { const v = ground(rows[i], cols[j]); GP[k*3] = v[0]; GP[k*3+1] = v[1]; GP[k*3+2] = v[2]; GSD[k*2] = v[3]; GSD[k*2+1] = v[4]; }
  // height of the drawn ground anywhere, from the rows themselves: quick enough to trace light and to stand things on it
  const z0 = GP[2], zs = i => GP[i*NC*3+2], zn = Math.ceil(z0-zs(NR-1))+2, zi = new Uint16Array(zn); for (let i = 0, q = 0; q < zn; q++) { while (i < NR-2 && z0-zs(i+1) <= q) i++; zi[q] = i; }
  const rowH = (i, x) => { let a = i*NC, b = a+NC-1; if (x <= GP[a*3]) return GP[a*3+1]; if (x >= GP[b*3]) return GP[b*3+1]; while (b-a > 1) { const c = (a+b)>>1; if (GP[c*3] <= x) a = c; else b = c; } const u = (x-GP[a*3])/Math.max(1e-4, GP[b*3]-GP[a*3]); return GP[a*3+1]+(GP[b*3+1]-GP[a*3+1])*u; };
  hAt = (x, z) => { const q = z0-z; let i = zi[clamp(q|0, 0, zn-1)]; while (i < NR-2 && z0-zs(i+1) < q) i++; const a = zs(i), b = zs(i+1); return mix(rowH(i,x), rowH(i+1,x), clamp((a-z)/Math.max(1e-4,a-b),0,1)); };
  sunAt = (x, y, z) => { let m = 0; for (const r of [1.3,3.2,6.5,12,21,36,60]) { const h = hAt(x+SUN.x*r, z+SUN.z*r)-(y+SUN.y*r); if (h > 0) m = Math.max(m, h/(r*.09+.25)); if (m > 1) return 0; } return 1-m; };
  const LAST = 4+OUT.length-3;   // light is traced on every other row and column and filled in between; the farthest ground is left open
  for (let i = 0, k = 0; i < NR; i++) for (let j = 0; j < NC; j++, k++) {
    const l = (j ? k-1 : k)*3, r = (j < NC-1 ? k+1 : k)*3, u = (i ? k-NC : k)*3, d = (i < NR-1 ? k+NC : k)*3, ax = GP[r]-GP[l], ay = GP[r+1]-GP[l+1], bx = GP[u]-GP[d], by = GP[u+1]-GP[d+1], bz = GP[u+2]-GP[d+2];
    let nx = -ay*bz, ny = ax*bz, nzz = ay*bx-ax*by; if (ny < 0) { nx = -nx; ny = -ny; nzz = -nzz; } const q = 1/(Math.hypot(nx,ny,nzz)||1); GN[k*3] = nx*q; GN[k*3+1] = ny*q; GN[k*3+2] = nzz*q;
    const X0 = GP[k*3], Y0 = GP[k*3+1], Z0 = GP[k*3+2], far = Math.abs(cols[j]) > LAST, skip = (i&1) && i < NR-1 || (j&1) && Math.abs(cols[j]) > 5, cave = rows[i] > K.cave+1 && Math.abs(cols[j]) <= 4;
    if (skip) continue;
    const am = far ? 1 : clamp(1.06-.34*Math.max(0, (hAt(X0-3,Z0)+hAt(X0+3,Z0)+hAt(X0,Z0-3)+hAt(X0,Z0+3))/4-Y0)/3-.42*Math.max(0, (hAt(X0-11,Z0)+hAt(X0+11,Z0)+hAt(X0,Z0-11)+hAt(X0,Z0+11))/4-Y0)/11, .35, 1);
    GL[k*2] = cave ? 0 : far ? 255 : nx*q*SUN.x+ny*q*SUN.y+nzz*q*SUN.z < .02 ? 0 : 255*sunAt(X0+nx*q*.3, Y0+.12, Z0+nzz*q*.3); GL[k*2+1] = 255*am;
  }
  for (let i = 0; i < NR; i += 2) for (let j = 0, k = i*NC; j < NC; j++, k++) if ((j&1) && Math.abs(cols[j]) > 5) for (let c = 0; c < 2; c++) GL[k*2+c] = (GL[k*2-2+c]+GL[k*2+2+c])/2;
  for (let i = 1; i < NR-1; i += 2) for (let k = i*NC*2, e = k+NC*2, n = NC*2; k < e; k++) GL[k] = (GL[k-n]+GL[k+n])/2;
  // one set of points shared by lengths of ground, so only the stretch near the rider is ever drawn
  const at3 = [['position',GP,3],['normal',GN,3],['aSD',GSD,2]].map(([n,a,s]) => [n, new THREE.BufferAttribute(a,s)]).concat([['aL', new THREE.BufferAttribute(GL,2,true)]]);
  for (let i = 0; i < NR-1; i += 40) { const e = Math.min(NR-1, i+40), ix = new Uint32Array((e-i)*(NC-1)*6); let q = 0; for (let a = i; a < e; a++) for (let j = 0; j < NC-1; j++) { const A = a*NC+j, B = A+1, C = A+NC, D = C+1; ix[q++] = A; ix[q++] = B; ix[q++] = C; ix[q++] = B; ix[q++] = D; ix[q++] = C; }
    const g = new THREE.BufferGeometry(); for (const [n,a] of at3) g.setAttribute(n,a); g.setIndex(new THREE.BufferAttribute(ix,1)); chunks.push({ m:add(g, M.land), a:rows[i], b:rows[e], land:true }); }

  // cave: a tube, a roof over it, a face with a hole in it, and daylight at the end
  const inside = rows.filter(s => s >= K.cave && s <= K.end), R = 6.6, arc = [...Array(19)].map((_,i) => Math.PI*i/18);
  const cv1 = add(gridGeo(inside, arc, (s,a) => { const p = place(s, -Math.cos(a)*R), k = 1+.10*Math.sin(a)*(nz(s*.35,a*2.2)-.4)*1.1; return [p.x+(place(s,0).x-p.x)*(1-k), H(s)+Math.sin(a)*(R*.95+1.2*smooth(K.cave,K.cave+20,s))*k-.05, p.z, Math.max(31,s), 20]; }), M.tube);
  const cv2 = add(gridGeo(inside, [-10.3,0,10.3], (s,c) => { const p = at(s), x = p.x+c/Math.cos(p.h); return [x, hill(s, 10, x), p.z, 20, 20]; }), M.tube);
  const face = new THREE.Shape(), by = H(K.cave), jag = [...Array(12)].map((_,i) => [-13+i*26/11, 15+4*nz(i*.9,K.seed%97)]);
  face.moveTo(-13,-3); face.lineTo(13,-3); for (const [x,y] of jag.reverse()) face.lineTo(x,y);
  const hole = new THREE.Path(); hole.moveTo(-R,-.5);
  for (const a of arc) hole.lineTo(-Math.cos(a)*R*.97, Math.sin(a)*R*.92-.05); hole.lineTo(R,-.5); face.holes.push(hole);
  const fg = new THREE.ShapeGeometry(face); fg.translate(at(K.cave).x, by, at(K.cave).z+.05); fg.setAttribute('aSD', new THREE.Float32BufferAttribute(new Array(fg.attributes.position.count*2).fill(22.5), 2)); const cv3 = add(fg, M.tube);
  const ex = new THREE.CircleGeometry(R*1.1, 28); ex.translate(at(K.end).x, K.endY+1, at(K.end).z+.2); const cv4 = add(ex, M.exit);
  for (const m of [cv1,cv2,cv3,cv4]) chunks.push({ m, a:K.cave, b:K.end+40 }); U.uExit.value.set(at(K.end).x, K.endY+2, at(K.end).z, K.cave);

  // plants and stones, where they would really settle: brush on the flats, rubble at the foot of walls, grass along the trail
  let sd = 7+seed%99991; const rnd = () => { sd = (sd*16807)%2147483647; return sd/2147483647; }, BK = 110, bins = {}, o = new THREE.Object3D(), c0 = new THREE.Color(), nn = v3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  const put = (kind, s, x, y, z, n, scale, sy, tint, upright, sink = 0, shadow = 1) => {
    const v = sunAt(x, y+.35, z); nn.set(...n); qa.setFromUnitVectors(UP, nn); if (upright) qa.slerp(kq0, upright); qb.setFromAxisAngle(UP, rnd()*6.28);
    const e = { m:new THREE.Matrix4().compose(v3(x, y-sink, z), qa.clone().multiply(qb), v3(scale*(.85+.3*rnd()), scale*sy, scale*(.85+.3*rnd()))), t:tint, v }; const b = Math.floor(s/BK); ((bins[b] = bins[b] || {})[kind] = bins[b][kind] || []).push(e);
    if (shadow && v > .15 && n[1] > .7) { const h = scale*sy*shadow, len = Math.min(5, h*.95), dx = -SUN.x, dz = -SUN.z, l = Math.hypot(dx,dz), sx = x+dx/l*len*.5, sz = z+dz/l*len*.5; qb.setFromAxisAngle(UP, Math.atan2(dx/l, dz/l)); qa.setFromUnitVectors(UP, nn);
      (bins[b].decal = bins[b].decal || []).push({ m:new THREE.Matrix4().compose(v3(sx, hAt(sx,sz)+.035, sz), qa.clone().multiply(qb), v3(scale*.60*shadow, 1, scale*.42*shadow+len*.52)), v }); }
  };
  const nAt = (x, z) => { const e = .7, a = hAt(x-e,z)-hAt(x+e,z), b = hAt(x,z-e)-hAt(x,z+e), l = 1/Math.hypot(a,2*e,b); return [a*l, 2*e*l, b*l]; };
  const clear = s => !(K.gaps.some(g => s > g.a-4 && s < g.b+4) || K.drops.some(g => s > g.s-3 && s < g.s+.12*g.D) || s > K.cave-16 && s < K.end+30);
  const mixT = (a, b, k) => lin(a).lerp(lin(b), k), rockT = () => c0.copy(U.uC.value[rnd() < .5 ? 0 : 1]).lerp(U.uC.value[2], rnd()*.55).multiplyScalar(.85+.3*rnd()).clone();
  const L0 = K.end+240, few = LOW ? .55 : 1;
  for (let i = 0, N = L0*3.0*few; i < N; i++) {
    const s = -80+rnd()*L0, u = rnd(), a = .4+u*u*u*62, d = (rnd() < .5 ? -1 : 1)*(edge(s)+a), w = place(s, d); if (!clear(s)) continue;
    const q = project(w.x, w.z, s, 90), over = Math.abs(q.d)-edge(q.s); if (over < .3) continue; const n = nAt(w.x, w.z), y = hAt(w.x, w.z), patch = nz(w.x*.07+9, w.z*.07), k = rnd();
    if (n[1] > .74 && k < .20+1.1*patch) {
      const r = rnd(); if (r < .50) put('sage', s, w.x, y, w.z, n, .45+.75*rnd(), .8+.35*rnd(), mixT(LK.sage, LK.grass, rnd()*.45).multiplyScalar(.8+.4*rnd()), .8, .05);
      else if (r < .90) for (let g = 0; g < 2+rnd()*3; g++) { const gx = w.x+(rnd()-.5)*1.5, gz = w.z+(rnd()-.5)*1.5; put('grass', s, gx, hAt(gx,gz), gz, nAt(gx,gz), .45+.5*rnd(), .8+.5*rnd(), mixT(LK.grass, LK.sage, rnd()*.4).multiplyScalar(.85+.35*rnd()), .7, .03, .5); }
      else if (over > 3.5) put('tree', s, w.x, y, w.z, n, 1.2+1.5*rnd(), .8+.4*rnd(), mixT(LK.tree, LK.sage, rnd()*.3).multiplyScalar(.9+.3*rnd()), 1, .12);
    } else if (n[1] > .62 && k < .75) { const z = rnd(), big = n[1] < .80 ? .14+.22*rnd() : z > .965 ? 1.5+2.2*rnd() : z > .7 ? .5+.7*rnd() : .16+.3*rnd(); if (over > big*.9) put(big < .5 ? 'rockC' : rnd() < .55 ? 'rockA' : 'rockB', s, w.x, y, w.z, n, big, .65+.4*rnd(), rockT(), .25, big*.22); }
  }
  // the edge of the trail: small stones kicked aside, and grass that never gets ridden on. Too small to be a hazard
  for (let s = -60; s < K.end+40; s += .6/few) { if (!clear(s)) continue; const w0 = wide(s), e = edge(s); if (e-w0 < .5) continue; const d = (rnd() < .5 ? -1 : 1)*mix(w0+.15, e+.2, Math.pow(rnd(),1.4)), w = place(s, d), y = hAt(w.x,w.z), n = nAt(w.x,w.z), r = rnd(); if (n[1] < .8) continue;
    if (r < .62) put('rockC', s, w.x, y, w.z, n, .07+.16*rnd()*rnd()+.04*rnd(), .7+.3*rnd(), rockT(), 0, .02, .8); else if (Math.abs(d) > w0+2.2 && r > .90) put('sage', s, w.x, y, w.z, n, .30+.28*rnd(), .75+.3*rnd(), mixT(LK.sage, LK.grass, rnd()*.6).multiplyScalar(.8+.4*rnd()), .8, .04); else if (r < .62+.6*nz(s*.05,d) && Math.abs(d) > w0+.6) put('grass', s, w.x, y, w.z, n, .28+.3*rnd(), .7+.5*rnd(), mixT(LK.grass, LK.sage, rnd()*.3).multiplyScalar(.9+.3*rnd()), .7, .02, .5); }
  // the cave mouth: fallen blocks round the arch and piled at its feet
  { const cs = K.cave, C = at(cs), y0 = H(cs), L = bins[Math.floor(cs/BK)] = bins[Math.floor(cs/BK)] || {}, add3 = (kind, x, y, z, k) => { (L[kind] = L[kind] || []).push({ m:new THREE.Matrix4().compose(v3(x,y,z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd()*6,rnd()*6,rnd()*6)), v3(k*(.8+.5*rnd()),k*(.7+.4*rnd()),k*(.8+.4*rnd()))), t:c0.copy(U.uC.value[rnd() < .6 ? 1 : 0]).lerp(U.uC.value[2], rnd()*.3).clone(), v:sunAt(x,y+.5,z+2.5) }); };
    for (let i = 0; i <= 26; i++) { const a = Math.PI*(i+rnd())/27, lowA = 1-Math.sin(a); if (lowA < .62) continue; const k = (.5+1.1*rnd()*rnd())*(1+.9*lowA*rnd()); add3('rockB', C.x-Math.cos(a)*(R+k*.5+rnd()*.5), y0+Math.sin(a)*(R*.95+k*.5+rnd()*.5), C.z-k*.38, k*1.15); }
    for (let i = 0; i < 26; i++) { const sg = i%2 ? 1 : -1, d = sg*(R-.5+rnd()*rnd()*5), z = C.z+.2+rnd()*2.6*(Math.abs(d)-R+1.2 > 1 ? 1 : .3), k = .18+.75*rnd()*rnd(), x = C.x+d; add3('rockA', x, hAt(x,z)+k*.15, z, k); } }
  for (const b in bins) for (const kind in bins[b]) { const L = bins[b][kind], g = PROPS[kind].clone(), im = new THREE.InstancedMesh(g, kind === 'decal' ? M.decal : kind[0] === 'r' ? M.stone : M.leaf, L.length), ti = new Float32Array(L.length*3), sv = new Float32Array(L.length);
    L.forEach((e,i) => { im.setMatrixAt(i, e.m); if (e.t) { ti[i*3] = e.t.r; ti[i*3+1] = e.t.g; ti[i*3+2] = e.t.b; } sv[i] = e.v; }); g.setAttribute('aTint', new THREE.InstancedBufferAttribute(ti,3)); g.setAttribute('aSun', new THREE.InstancedBufferAttribute(sv,1));
    im.frustumCulled = false; im.renderOrder = kind === 'decal' ? 1 : 0; world.add(im); chunks.push({ m:im, a:+b*BK, b:+b*BK+BK, prop:true }); }

  // edge markers: stakes on the straights, chevron boards on the outside of a bend, so the next corner shows over the horizon
  const spots = []; for (let s = 6; s < K.cave-3; s += 7) if (s > (K.school||0) && wide(s) > 4.2 && !K.gaps.some(g => s > g.a-1 && s < g.b+1) && !K.drops.some(g => s > g.s-1 && s < g.s+.12*g.D)) for (const e of [-1,1]) spots.push([s, e*(TRAIL+.9)]);
  const pm = [PROPS.stake, PROPS.boardL, PROPS.boardR].map(g => { const m = new THREE.InstancedMesh(g.clone(), M.stone, spots.length); m.geometry.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(spots.length*3).fill(1),3)); m.geometry.setAttribute('aSun', new THREE.InstancedBufferAttribute(new Float32Array(spots.length),1)); m.frustumCulled = false; world.add(m); return m; });
  const pd = [], none = new THREE.Matrix4().makeScale(0,0,0); K.posts = [];
  spots.forEach(([s,d], i) => { const p = place(s,d), k = at(s).k, out = -d*Math.sign(k) > 0 ? clamp(Math.abs(k)*50,0,1) : 0; o.position.set(p.x, land(s,d,p.x,p.z)-.1, p.z); o.rotation.set(0, -p.h, 0); o.scale.set(.16+out*.75, .8+out*1.5, .16); o.updateMatrix();
    const kind = o.scale.x < .3 ? 0 : k > 0 ? 2 : 1; pm.forEach((m,j) => m.setMatrixAt(i, j === kind ? o.matrix : none)); pm[kind].geometry.attributes.aSun.setX(i, sunAt(p.x, o.position.y+.8, p.z)); { const t1 = o.scale.y, w1 = o.scale.x, l = Math.hypot(SUN.x,SUN.z), sx = -SUN.x/l, sz = -SUN.z/l, len = t1*1.15, n = nAt(p.x,p.z), X1 = p.x+sx*len*.5, Z1 = p.z+sz*len*.5; if (sunAt(p.x,o.position.y+.8,p.z) > .3) pd.push(new THREE.Matrix4().compose(v3(X1,hAt(X1,Z1)+.04,Z1), new THREE.Quaternion().setFromUnitVectors(UP,v3(...n)).multiply(new THREE.Quaternion().setFromAxisAngle(UP,Math.atan2(sx,sz))), v3(.10+w1*(kind ? .22 : .35),1,len*.62))); } K.posts.push({ i, s, d, x:p.x, z:p.z, h:p.h, y:o.position.y, w:o.scale.x, t:o.scale.y, kind }); }); K.pm = pm;
  if (pd.length) { const im = new THREE.InstancedMesh(PROPS.decal.clone(), M.decal, pd.length); pd.forEach((m,i) => im.setMatrixAt(i,m)); im.geometry.setAttribute('aSun', new THREE.InstancedBufferAttribute(new Float32Array(pd.length).fill(1.15),1)); im.frustumCulled = false; im.renderOrder = 1; world.add(im); }
}
