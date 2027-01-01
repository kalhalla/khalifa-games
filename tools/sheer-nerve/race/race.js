/* ---------- racing friends ----------
   A match is three races: day, dusk, night. Each phone rides its own rider and draws the others; nobody waits for the line.
   Bots are the same ride worked out on every phone from the track number, so they cost no messages and look the same to all.
   Uses the relay Heavy Carat and Snow Cross use (600 characters a message, nothing stored). Codes are SN plus 4. */
const VER = 6, RACES = 3, STAGE = [{ look:1, planet:1, lv:1, name:'Canyon' }, { look:2, planet:1, lv:1, town:1, name:'Town' }, { look:4, planet:2, lv:1, name:'Night canyon' }], POINTS = [4,3,2,1];
const SEAT = [{ n:'Blue', css:'#3f6bff', hex:null }, { n:'Yellow', css:'#ffd21f', hex:0xffc400 }, { n:'Pink', css:'#ff4fa8', hex:0xff2f94 }, { n:'Green', css:'#37d25a', hex:0x14b83c }], BOTS = ['Dusty','Flint','Mesa','Cob'];
const QS = new URLSearchParams(location.search), LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), CANNET = LOCAL || /(^|\.)khalifa\.games$/.test(location.hostname);
const RELAY = LOCAL && QS.get('relay') || 'wss://belt-relay.calhalla.workers.dev/room/', LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', rid = n => { let c = ''; while (n--) c += LETTERS[Math.random()*LETTERS.length|0]; return c; };
const cleanName = s => String(s||'').replace(/[^\p{L}\p{N} '\-]/gu,'').trim().slice(0,10), num = (v, a, b) => { v = +v; return isFinite(v) ? clamp(v,a,b) : 0; }, r2 = v => Math.round(v*100)/100;
const now = () => performance.now(), netNow = () => now()+NET.off, INVITED = (QS.get('join')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8), okCode = c => /^SN[A-Z0-9]{4}$/.test(c), esc = s => String(s).replace(/[&<>"]/g, c => '&#'+c.charCodeAt(0)+';');
const NET = { on:false, host:false, ws:null, code:'', tag:rid(8), seats:[null,null,null,null], my:0, ep:0, hostTag:'', heard:0, off:0, rtt:1e9, to:0, tries:0, joined:false, bots:1, sentAt:0, full:'' };
// RC: the race. phase: off, lobby, grid, ride, board. no: races played in this match so far. fin: seat -> time in seconds
const RC = { on:false, phase:'off', no:0, id:0, seed:0, T0:0, len:1e9, FL:1e9, fin:{}, pts:[0,0,0,0], last:null, order:null, others:[null,null,null,null], done:false, back:0, safe:0, draft:0, fails:{}, auto:null, sim:false, tone:0, boardAt:0, ready:{} };
const tone = (f, len, vol) => { if (!A || RC.sim) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.001,t+len); o.connect(g); g.connect(A.out); o.start(t); o.stop(t+len+.02); };
const buzz = n => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) {} }, nth = n => ['1st','2nd','3rd','4th'][n-1];
const isBot = i => !NET.seats[i] && !!NET.bots, inRace = i => RC.line ? RC.line[i] : !!NET.seats[i] || isBot(i), nameOf = i => i === NET.my ? 'You' : NET.seats[i] ? NET.seats[i].name || SEAT[i].n : RC.names && RC.names[i] || BOTS[i];

/* ---------- the other riders: copies of the bike and rider, posed by the same hands as yours ---------- */
const TINT = SEAT.map(q => { if (q.hex === null) return SK.mesh.geometry; const g = new THREE.BufferGeometry(), o = SK.mesh.geometry; for (const k in o.attributes) g.setAttribute(k, o.attributes[k]); g.setIndex(o.index); const c = bytes(HERO.c, Uint8Array), a = new Float32Array(c.length*3), h = lin(q.hex), col = o.attributes.color.array; for (let i = 0; i < c.length; i++) { const p = c[i]*3, r = HERO.pal[p], b = HERO.pal[p+2], blue = b > r*2.5 && b > 60, k = blue ? (b > 180 ? 1 : .22) : 0; a[i*3] = blue ? h.r*k : col[i*3]; a[i*3+1] = blue ? h.g*k : col[i*3+1]; a[i*3+2] = blue ? h.b*k : col[i*3+2]; } g.setAttribute('color', new THREE.BufferAttribute(a,3)); return g; });
const RIG = [0,1,2].map(() => {
  const root = bike.clone(true), a = [], b = [], map = new Map(); bike.traverse(o => a.push(o)); root.traverse(o => b.push(o)); a.forEach((o,i) => map.set(o,b[i])); b.forEach(o => { o.layers.disable(1); });
  const skin = map.get(SK.mesh), bone = SK.bone.map(q => map.get(q)); skin.bind(new THREE.Skeleton(bone), SK.mesh.bindMatrix); skin.frustumCulled = false; wheels.forEach(w => { const m = map.get(w).children[0]; m.geometry = m.geometry.clone(); });
  const sh = new THREE.Mesh(shade.geometry, M.shade), tag = document.createElement('div'); sh.frustumCulled = false; sh.visible = root.visible = false; scene.add(root, sh); tag.className = 'tag'; tag.hidden = true; $('tags').append(tag);
  return { root, skin, bone, fork:map.get(fork), crank:map.get(crank), pdL:map.get(J.pdL), pdR:map.get(J.pdR), wheels:wheels.map(w => map.get(w)), sh, tag, B:{ ...B } };
});
const hold = { q1:new THREE.Quaternion(), q2:new THREE.Quaternion(), a:v3(), n:v3() };
function bendAt(p, q) {                            // where the wrapped world puts something, and how far it leans away
  const dx = p.x-U.uAnchor.value.x, dz = p.z-U.uAnchor.value.y, r = Math.hypot(dx,dz); if (r < .01) return; const c = Math.abs(V.curve) < 5e-5 ? 5e-5 : V.curve, t = clamp(r*c,-2.2,2.2), nx = dx/r, nz = dz/r;
  p.x = U.uAnchor.value.x+nx*Math.sin(t)/c; p.z = U.uAnchor.value.y+nz*Math.sin(t)/c; p.y -= (1-Math.cos(t))/c; if (q) q.premultiply(hold.q1.setFromAxisAngle(hold.a.set(nz,0,-nx), t));
}
const KEEP = ['mode','go','st','v','vs','vy','airT','burst','squash','rough','air','ped'];
function hiddenBy(w, P) {                          // is the ground between the camera and his helmet? He may be round the curve of the planet
  const D = Math.hypot(P.x-cam.position.x,P.z-cam.position.z), e = (P.y+.9-cam.position.y)/D, ax = U.uAnchor.value.x, az = U.uAnchor.value.y; if (D < 14) return false;
  for (let i = 1; i < 8; i++) { const u = i/8, q = hold.n.set(ax+(w.x-ax)*u,0,az+(w.z-az)*u); q.y = hAt(q.x,q.z); bendAt(q); const d = Math.hypot(q.x-cam.position.x,q.z-cam.position.z); if (d > 6 && (q.y-cam.position.y)/d > e) return true; } return false;
}
function drawOthers(dt) {
  let k = 0; const seen2 = []; if (RC.phase === 'off') { for (const g of RIG) if (g.root.visible) g.root.visible = g.sh.visible = false, g.tag.hidden = true; return; }
  const was = {}, B0 = { ...B }, f0 = fork.rotation.clone(), c0 = crank.rotation.x, p0 = J.pdL.position.clone(), p1 = J.pdR.position.clone(), h0 = held, fr0 = fresh, l0 = nextLip; for (const q of KEEP) was[q] = R[q];
  for (let i = 0; i < 4; i++) { if (i === NET.my) continue; const g = RIG[k++], o = RC.others[i]; if (!o || !inRace(i) || o.gone) { g.root.visible = g.sh.visible = false; g.tag.hidden = true; continue; }
    const W = place(o.s,o.d), dist = Math.hypot(W.x-cam.position.x, W.z-cam.position.z), ahead = o.s-R.s, seen = ahead > -14 && ahead < 260; g.root.visible = seen; g.sh.visible = seen && !inGap(o.s) && !o.down; if (g.seat !== i) { g.seat = i; g.skin.geometry = TINT[i]; g.tag.style.setProperty('--c', SEAT[i].css); g.tag.textContent = ''; } if (!seen) { g.tag.hidden = true; continue; }
    const th0 = W.h+o.p, up = !!o.air, lean = o.st*(up ? .25 : .88), rt = RIDE*Math.sin(lean), sl = up ? 0 : slope(o.s), bw = RIDE*Math.sin(sl), bk = up ? 0 : berm(o.s,o.d);
    Object.assign(B, g.B); Object.assign(R, { mode:o.still ? 'wait' : 'ride', go:o.go, st:o.st, v:o.v, vs:o.v, airT:o.airT||0, burst:false, squash:o.squash||0, rough:false, air:up }); let L = 1e9; for (const q of K.lips) if (q >= o.s) { L = q; break; } nextLip = L; held = up ? !!o.flip : L-o.s < 14 || !o.still; fresh = !!o.flip;
    const rock = pose(dt, lean, up); Object.assign(g.B, B); for (let j = 0; j < SK.bone.length; j++) { g.bone[j].position.copy(SK.bone[j].position); g.bone[j].quaternion.copy(SK.bone[j].quaternion); }
    g.fork.rotation.copy(fork.rotation); g.crank.rotation.x = crank.rotation.x; g.pdL.position.copy(J.pdL.position); g.pdR.position.copy(J.pdR.position); if (!o.still) for (const w of g.wheels) w.rotation.x -= o.v*dt/.4;
    const P = g.root.position; P.set(W.x+rt*Math.cos(th0)-bw*Math.sin(th0), o.y+bk+RIDE*Math.cos(lean)*Math.cos(sl), W.z+rt*Math.sin(th0)+bw*Math.cos(th0)); g.root.rotation.set(o.a, -th0, -lean+rock);
    o.lie = clamp((o.lie||0)+(o.down ? dt/.38 : -dt/.3),0,1); if (o.lie > 0) { const u = smooth(0,1,o.lie); g.root.rotation.z += 1.42*u*(o.d < 0 ? -1 : 1); g.root.rotation.y += (o.down ? o.spin||0 : 0); P.y -= .82*u; }
    bendAt(P, g.root.quaternion);
    if (g.sh.visible) { const gy = hAt(W.x,W.z), l = Math.hypot(SUN.x,SUN.z), h = Math.max(0,o.y-gy), q = g.sh; q.position.set(W.x-SUN.x/l*.8, hAt(W.x-SUN.x/l*.8,W.z-SUN.z/l*.8)+.10, W.z-SUN.z/l*.8); q.visible = h < 12; hold.n.set(hAt(W.x-.6,W.z)-hAt(W.x+.6,W.z),1.2,hAt(W.x,W.z-.6)-hAt(W.x,W.z+.6)).normalize(); q.quaternion.setFromUnitVectors(UP,hold.n).multiply(hold.q2.setFromAxisAngle(UP,Math.atan2(-SUN.x,-SUN.z))); q.scale.set(.5,1,1.7); }
    // the name over his head, smaller with distance, gone when he is on top of you
    const T = hold.a.copy(P); T.y += 1.75; T.project(cam); const show = RC.phase !== 'board' && T.z < 1 && Math.abs(T.x) < .98 && Math.abs(T.y) < .95 && dist > 3; g.tag.hidden = !show; if (show) { if ((g.look = (g.look|0)+1)%6 === 1) g.hid = hiddenBy(W, P); g.see = clamp((g.see||0)+(g.hid ? -dt : dt)*5,0,1); const nm = nameOf(i); if (g.nm !== nm) { g.nm = nm; g.tag.textContent = nm; } const x = (T.x*.5+.5)*innerWidth; let y = (-T.y*.5+.5)*innerHeight; for (const q of seen2) if (Math.abs(q[0]-x) < 62 && Math.abs(q[1]-y) < 26) y = q[1]-27; seen2.push([x,y]); g.lift = (g.lift||0)+((y-(-T.y*.5+.5)*innerHeight)-(g.lift||0))*Math.min(1,dt*9); y = (-T.y*.5+.5)*innerHeight+g.lift; g.tag.style.transform = `translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${clamp(14/dist,.72,1).toFixed(2)})`; g.tag.style.opacity = clamp((220-dist)/60,0,1)*clamp((dist-3)/3,.3,1)*g.see; }
  }
  Object.assign(R, was); Object.assign(B, B0); fork.rotation.copy(f0); fork.updateMatrix(); crank.rotation.x = c0; J.pdL.position.copy(p0); J.pdR.position.copy(p1); held = h0; fresh = fr0; nextLip = l0;
}

/* ---------- where a rider picks himself up: never in a spot he cannot carry on from ---------- */
function restart(s) {
  let key = '', v = 13; for (let n = 0; n < 6; n++) { let hit = null; for (const g of K.gaps) { const lip = K.lips.reduce((q,l) => l <= g.a+1 ? l : q, 0); if (s > lip-46 && s < g.b+1) hit = { a:lip-46, b:g.b+3, k:'g'+(lip|0) }; }
    if (!hit) break; if ((RC.fails[hit.k]||0) >= 2) { s = hit.b; v = 18*SP; break; } key = key || hit.k; s = hit.a; }      // twice short of the same canyon: he starts on the far side
  for (const g of K.drops) if (s > g.s-1 && s < g.s+.6*g.D) s = g.s+.6*g.D; if (key) RC.fails[key] = (RC.fails[key]||0)+1; for (const q of K.pads) if (q.slam < 99 && s >= q.a-1 && s < q.b+4) v = 18.5*SP; return { s:clamp(s,2,RC.FL-3), v };
}
function rise(r, at1, v) { Object.assign(r, { mode:'ride', s:at1, d:lineAt(at1), p:0, st:0, y:H(at1), v, vs:v, vy:0, air:false, airT:0, a:slopeAt(at1), w:0, turned:0, big:false, coyote:0, hit:null, squash:.4, wait:false, pad:null, pop:1, burst:false, spun:false, rough:false, load:0, cz:0 }); }

/* ---------- bots: ridden to the finish before the start, with your own physics. Faster ones pedal harder; most of them fall once ---------- */
function steerTo(off) { const q = lineAt(R.s); if (q) off = q; const k = at(R.s+R.v*.25).k, hp = S.A/100, yaw = (R.v*k-3*R.p-(R.d-off)*6.6/Math.max(R.v,8))-hp*(R.v*at(R.s).k-2.2*R.p), st = clamp(yaw*Math.max(R.v,9)/S.L,-1,1); return Math.sign(st)*Math.pow(Math.abs(st),.8); }
function rideBot(seat, seed) {
  const rn = mulberry(seed*13+seat*977+RC.no), keep = { ...R }, g0 = [held,fresh,charge,thumb,thumbY,anchor,anchorY,keys,keyGo,gasOn], v0 = V.shake, t0 = { ...tally }, au = RC.auto, dn = RC.done; RC.sim = true; RC.done = false; RC.auto = { st:0, go:0 }; keys = keyGo = 0; gasOn = false; held = true; fresh = false; charge = 0; thumb = anchor = thumbY = anchorY = 0; const f0 = RC.fails; RC.fails = {};
  const pace = .06+.16*((seat+RC.no)%3)+.16*rn(), off = [-1.1,1.1,-.4,.5][seat], trip = rn() < .7 ? RC.FL*(.25+.5*rn()) : 1e9; let tripped = false; Object.assign(R, { mode:'ride', go:0, t:0, modeT:0 }); rise(R, 6, 9); lipNow(); const T1 = []; let t = 0, n = 0, dead = 0, flip = false;
  while (t < 200 && R.s < RC.FL) {
    if (n%6 === 0) T1.push([R.s,R.d,R.y,R.a,R.p,R.st,R.go,R.v,(R.air ? 1 : 0)|(dead > 0 ? 2 : 0)|(R.flip ? 4 : 0),R.vy]);
    n++; t += 1/120; if (dead > 0) { if ((dead -= 1/120) <= 0) { const q = restart(R.s); rise(R, q.s, q.v); held = true; fresh = false; lipNow(); } continue; }
    const thin = smooth(3.9,3,wide(R.s)); RC.auto.st = steerTo(off*(1-thin)); let go = pace; const L = nextLip-R.s, pad = padAt(nextLip); if (!R.air && pad && L < R.v*1.9) { const f = verdict(foresee()); go = f === 'fast' ? -1 : f === 'slow' ? 1 : pace; if (L < R.v*1.1) RC.auto.st = steerTo(0); } RC.auto.go = go;
    if (!R.air) { flip = false; held = true; fresh = false; if (L > 0 && L < 1.5) { held = false; hop(); } }
    else if (R.big) { const left = R.hit.t-R.airT, a = slope(R.hit.s), need = (2*Math.PI+a)/FLIP+.12; if (!flip && left < need+.1 && left > need-.25) flip = held = fresh = true; else if (flip && held && R.turned > 2*Math.PI+a-.26) held = fresh = false; else if (!flip) held = fresh = false; }
    else held = fresh = false;
    step(1/120); if (!tripped && R.s > trip && !R.air && kindAt(R.s) !== 'ridge' && L > 60) { tripped = true; R.mode = 'dead'; } if (R.mode !== 'ride') { dead = 2.3; if (!tripped) restart(R.s); }
  }
  const T = t; [held,fresh,charge,thumb,thumbY,anchor,anchorY,keys,keyGo,gasOn] = g0; Object.assign(R, keep); V.shake = v0; Object.assign(tally, t0); RC.sim = false; RC.auto = au; RC.done = dn; RC.fails = f0; lipNow(); return { T, tr:T1, late:.35+.4*rn() };
}
function botAt(o, t) {                             // read the ride back
  const b = o.bot, f = clamp((t-b.late*.4)*20,0,b.tr.length-1.001), i = f|0, u = f-i, a = b.tr[i], c = b.tr[Math.min(i+1,b.tr.length-1)], cut = Math.abs(c[0]-a[0]) > 6, m = j => cut ? a[j] : mix(a[j],c[j],u); o.s = m(0); o.d = m(1); o.y = m(2); o.a = a[3]+wrap(c[3]-a[3])*u; o.p = m(4); o.st = m(5); o.go = m(6); o.v = m(7); const was = o.air; o.air = !!(a[8]&1); o.down = !!(a[8]&2); o.flip = !!(a[8]&4); if (o.air) o.airT = was ? (o.airT||0)+1/60 : 0; if (!o.air) o.y = H(o.s);
}

/* ---------- the race itself ---------- */
function arch() {                                  // a chequered finish, on the ground and overhead
  const P=[],N=[],C=[], dk = lin(0x17110f), wh = lin(0xf6efe2), wood = lin(0x8a6238), box = (x0,x1,y0,y1,z0,z1,c) => { const g = new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2).toNonIndexed().attributes; for (let i = 0; i < 36; i++) { P.push(g.position.getX(i),g.position.getY(i),g.position.getZ(i)); N.push(g.normal.getX(i),g.normal.getY(i),g.normal.getZ(i)); C.push(c.r,c.g,c.b); } };
  for (const x of [-6.6,6.6]) { box(x-.16,x+.16,-3,6.9,-.16,.16,wood); box(x-.5,x+.5,-3,.35,-.5,.5,wood); } for (let i = 0; i < 18; i++) for (let j = 0; j < 3; j++) box(-6.3+i*.7,-5.6+i*.7,5+j*.6,5.6+j*.6,-.05,.05,(i+j)%2 ? dk : wh);
  const s = RC.FL, w = place(s,0), y0 = H(s), th = slopeAt(s); for (let i = 0; i < 14; i++) for (let j = 0; j < 3; j++) { const d = (i-6.5)*.66; box(d-.33,d+.33,berm(s,d)+.0,berm(s,d)+.06,-(j-1)*.66-.33,-(j-1)*.66+.33,(i+j)%2 ? dk : wh); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setAttribute('aTint',new THREE.InstancedBufferAttribute(new Float32Array([1,1,1]),3)); g.setAttribute('aSun',new THREE.InstancedBufferAttribute(new Float32Array([1]),1));
  const m = new THREE.InstancedMesh(g, M.stone, 1); m.setMatrixAt(0, new THREE.Matrix4().compose(v3(w.x,y0,w.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(th,-w.h,0,'YXZ')), v3(1,1,1))); m.frustumCulled = false; world.add(m); chunks.push({ m, a:s-5, b:s+5 });
}
function goRace(m) {                               // the host has called it: same track, same moment, for everyone
  if (RC.id === m.n && RC.phase !== 'lobby') return; if (netNow() > m.T+20000) return; if (!$('panel').hidden) panel(false); NET.my = Math.max(0,seatOf(NET.tag)); home = false; playing(true); if (!m.i) taught.go = taught.flip = 0;
  Object.assign(RC, { on:true, id:m.n, no:m.i|0, seed:m.k|0, T0:+m.T, fin:{}, order:null, done:false, auto:null, back:0, safe:0, draft:0, fails:{}, ready:{}, pts:(m.p||[0,0,0,0]).map(v => num(v,0,99)), line:m.l.map(Boolean), pos:0, beeps:4, first:0, gone:{}, names:[0,1,2,3].map(i => NET.seats[i] ? NET.seats[i].name || SEAT[i].n : BOTS[i]), meT:0, end:null, human:m.l.map(v => v === 1) });
  const G0 = STAGE[RC.no%STAGE.length]; RC.look = G0.look; TOWN = G0.town||0; LV = G0.lv; RC.phase = 'grid'; run = { base:0, dist:0, seed:RC.seed, planet:G0.planet, first:1, wasBest:0 }; $('dist').hidden = $('best').hidden = false; $('teach').hidden = $('skip').hidden = true; waiting = false; crashReset(); buildWorld(RC.seed, G0.planet);
  const big = K.drops[K.drops.length-1]; RC.FL = K.town ? K.town.fl : big.s+1.95*big.D+22; arch(); spawn(false); crashReset(); SK.mesh.geometry = TINT[NET.my]; const lane = [-.8,.8,-2.35,2.35]; for (let i = 0; i < 4; i++) { RC.others[i] = null; if (i === NET.my || !RC.line[i]) continue; const o = RC.others[i] = { s:6, d:lane[i], y:H(6), a:slopeAt(6), p:0, st:0, go:0, v:0, still:true, seen:now() }; if (!RC.human[i]) o.bot = rideBot(i, RC.seed); }
  rise(R, 6, 0); R.d = lane[NET.my]; R.mode = 'wait'; lipNow(); V.white = .8; V.h = null; screen('race'); $('board').hidden = true; note('race', RC.no+1); note('players', RC.human.filter(Boolean).length); hud(); portal(true);
}
function takeHold() { held = pid !== null || !!kd.Space; fresh = false; charge = 0; anchor = thumb; anchorY = thumbY; }
const clock = () => (netNow()-RC.T0)/1000;
function raceTick(dt) {                            // once a picture, before the physics
  if (RC.solo && !$('panel').hidden) { const n = now(); RC.T0 += n-(RC.pz||n); RC.pz = n; return; } RC.pz = 0;      // alone, the clock waits for you
  const t = clock();
  if (RC.phase === 'grid') { const n = Math.ceil(-t); if (n < RC.beeps && n > 0 && n < 4) { RC.beeps = n; tone(440,.18,.16); flash(n); } if (t >= 0) { RC.phase = 'ride'; R.mode = 'ride'; R.v = R.vs = gasOn || keyGo > 0 ? 12 : 9; takeHold(); tone(880,.5,.2); buzz(60); flash('Go'); } }
  if (R.mode === 'wreck' && RC.on && (RC.back -= dt) <= 0 && !RC.done) { crashReset(); const q = restart(RC.fell); rise(R, q.s, q.v); R.modeT = 0; takeHold(); lipNow(); RC.safe = 1.8; V.y = null; V.h = null; V.k = V.kv = 0; V.white = .35; }
  RC.safe = Math.max(0,RC.safe-dt);
  for (let i = 0; i < 4; i++) { const o = RC.others[i]; if (!o || RC.phase === 'grid') continue;
    if (o.t) { if (o.bot || o.net) { o.v = Math.max(0,o.v-22*dt); o.go = -1; o.st *= Math.exp(-3*dt); o.d += (o.lane-o.d)*(1-Math.exp(-1.2*dt)); o.s = Math.min(RC.FL+20, o.s+o.v*dt); o.y = H(o.s); o.a = slopeAt(o.s); o.air = o.down = o.flip = false; o.p = 0; o.still = o.v < .3; } continue; }
    if (o.bot) { o.still = false; botAt(o, Math.max(0,t)); if (t > o.bot.T+o.bot.late*.4) home1(i, o.bot.T+o.bot.late*.4); } else if (o.net) carry(o, dt);
    if (o.down && !o.was) { o.spin = 0; const w = place(o.s,o.d); if (Math.abs(o.s-R.s) < 60) { puff(w.x,o.y,w.z,12,2.4); burst(1500,.3,.14,'bandpass'); } } if (o.down) o.spin = (o.spin||0)+dt*7*Math.exp(-2.4*(o.lieT = (o.lieT||0)+dt)); else o.lieT = 0; o.was = o.down; }
  if (RC.phase === 'ride') { let f = 0; if (R.mode === 'ride' && !R.air) for (const o of RC.others) if (o && !o.t && !o.down) { const a = o.s-R.s; if (a > 2 && a < 15 && Math.abs(o.d-R.d) < 1.5) f = Math.max(f, 1.3*(1-a/18)); } RC.draft = R.v < (CRUISE+11)*SP ? f : 0; ending(t); }
  sendState(t);
}
function raceStep(d) {                             // with every step of the ride: shoulders, the line, rolling to a stop
  if (RC.done) { RC.auto = { st:steerTo(RC.lane), go:-1 }; R.v = Math.max(0, R.v-7*d); if (!R.air && R.v < .4) { R.v = 0; R.mode = 'wait'; R.st = 0; } return; }
  if (R.s >= RC.FL) { RC.meT = Math.max(1, Math.round(clock()*1000)/1000); RC.done = true; held = false; RC.lane = clamp(R.d,-3,3); home1(NET.my, RC.meT); tone(660,.2,.14); setTimeout(() => tone(990,.5,.14), 130); buzz([40,40,90]); return; }
  if (R.air || RC.safe > 0 || wide(R.s) < 3.4) return;
  for (const o of RC.others) { if (!o || o.air || o.down || o.still || o.t) continue; const a = Math.abs(o.s-R.s), b = R.d-o.d; if (a > 1.9 || Math.abs(b) > .85) continue; const w = (1-a/1.9)*(1-Math.abs(b)/.85), q = b < 0 ? -1 : 1; R.p = clamp(R.p+q*w*2.2*d,-.5,.5); R.d += q*w*2.6*d; if (now()-(RC.bump||0) > 500) { RC.bump = now(); thud(.35,150); burst(900,.12,.22,'bandpass'); V.shake = Math.max(V.shake,.14); buzz(25); } }
}
function fell(why) { RC.fell = R.s; RC.back = 1.75; const k = why === 'Clipped a post' || why === 'Straight into a post' ? 'Hit a post' : why; say(k, 1.5); note('fall', why.replace(/ /g,'-')); }
function home1(i, t) { if (RC.fin[i] || RC.phase === 'board') return; RC.fin[i] = t; const o = RC.others[i]; if (o) { o.t = t; o.lane = [-1.6,1.6,-3.2,3.2][i]; } if (!RC.first) RC.first = clock(); const n = Object.keys(RC.fin).length; if (i === NET.my) { RC.place = standing().indexOf(i)+1; say(nth(RC.place)+' over the line', 2.5); $('hud').classList.add('home'); } else say(nameOf(i)+(n === 1 ? ' wins the race' : ' is home'), 1.8); }
// home first by time, then the rest by how far they have got
const far = i => i === NET.my ? R.mode === 'wreck' ? RC.fell : R.s : RC.others[i] && !RC.others[i].gone ? RC.others[i].s : -1;
function standing() { return [0,1,2,3].filter(i => RC.line && RC.line[i]).sort((a,b) => (RC.fin[a]||1e9)-(RC.fin[b]||1e9) || far(b)-far(a)); }
function ending(t) {                               // the host closes the race: everyone home, or 25 seconds after the first
  const left = [0,1,2,3].filter(i => RC.line[i] && !RC.fin[i] && !(RC.others[i] && RC.others[i].gone)); if (RC.first && left.length && !RC.done) { const n = Math.ceil(25-(t-RC.first)); if (n > 0 && n <= 10 && n !== RC.last10) { RC.last10 = n; flash(n); } }
  if (!RC.first && t < 240) return; if (left.length && t-RC.first < 25 && t < 240) return; if (!RC.closing) RC.closing = t; if (!NET.host || t-RC.closing < (NET.seats.filter(Boolean).length > 1 ? .9 : .5)) return;
  const o = standing().map(i => [i, RC.fin[i] ? r2(RC.fin[i]) : 0]), p = RC.pts.slice(); o.forEach(([i],k) => { if (!(RC.others[i] && RC.others[i].gone)) p[i] += POINTS[k]; }); const m = { t:'end', g:NET.tag, n:RC.id, o, p, i:RC.no, x:[0,1,2,3].filter(i => RC.others[i] && RC.others[i].gone) }; RC.sent = m; send(m); board(m);
}
function board(m) {
  if (RC.phase === 'board' || m.n !== RC.id) return; RC.phase = 'board'; RC.closing = 0; RC.pts = m.p.map(v => num(v,0,99)); RC.order = m.o; RC.last = m; RC.boardAt = now(); RC.done = true; RC.auto = RC.auto || { st:0, go:-1 }; if (RC.lane === undefined) RC.lane = 0; const final = RC.no >= RACES-1, mine = m.o.findIndex(q => q[0] === NET.my);
  const left = i => (m.x||[]).includes(i) ? 1 : 0, rank = [0,1,2,3].filter(i => RC.line[i]).sort((a,b) => (left(a)-left(b)) || RC.pts[b]-RC.pts[a] || m.o.findIndex(q => q[0] === a)-m.o.findIndex(q => q[0] === b)), rows = final ? rank : m.o.map(q => q[0]), lead = m.o[0][1];
  $('bk').textContent = final ? 'Match over' : 'Race '+(RC.no+1)+' of '+RACES+', '+STAGE[RC.no].name.toLowerCase(); $('bh').textContent = final ? (rank[0] === NET.my ? 'You win!' : nameOf(rank[0])+' wins') : mine === 0 ? 'You won' : nth(mine+1);
  $('rows').innerHTML = rows.map((i,k) => { const q = m.o.find(z => z[0] === i), t = q[1] ? k && !final && lead ? '+'+(q[1]-lead).toFixed(2) : q[1].toFixed(2) : 'not home'; return `<li class="${i === NET.my ? 'me' : ''}"><b>${k+1}</b><i style="background:${SEAT[i].css}"></i><span>${esc(nameOf(i))}</span><small>${final ? left(i) ? 'left' : '' : t}</small><em>${RC.pts[i]}</em></li>`; }).join('');
  $('msg').style.opacity = 0; { const q = m.o.find(z => z[0] === NET.my), b = quickest(q && q[1]); $('bbest').textContent = b; $('bbest').hidden = !b; } $('board').hidden = false; $('board').classList.toggle('final', final); tone(final ? 520 : 440,.3,.12); if (final) { [660,780,1040].forEach((f,i) => setTimeout(() => tone(f,.5,.13), 160+i*150)); if (rank[0] === NET.my) confetti(); } note(final ? 'match-won-by' : 'place', final ? (rank[0] === NET.my ? 'me' : NET.seats[rank[0]] ? 'friend' : 'bot') : mine+1); againText();
}
function confetti() { const W = place(R.s,R.d); for (let k = 0; k < 6; k++) setTimeout(() => { for (let i = 0; i < 10; i++) mote(W.x+rr(-3,3),R.y+rr(4,7),W.z+rr(-3,3), rr(-1,1),rr(0,2),rr(-1,1), rr(1.4,2.6), rr(.07,.14), true); }, k*260); }
function againText() {
  if (RC.phase !== 'board') return; const final = RC.no >= RACES-1, b = $('next'), wait = NET.seats.map((s,i) => s && !RC.ready[s.tag] ? i : -1).filter(i => i >= 0 && i !== NET.my), mine = RC.ready[NET.tag]; b.textContent = mine ? NET.host && wait.length ? 'Start without them' : 'Ready' : final ? 'New match' : 'Next race'; b.disabled = !!mine && !NET.host;
  $('bwait').textContent = mine && wait.length ? 'Waiting for '+wait.map(nameOf).join(' and ') : !mine && wait.length < NET.seats.filter(Boolean).length-1 ? 'Your friends are ready' : final ? RC.solo ? 'Same tracks again. New ones tomorrow' : 'The next match has new tracks' : 'Next: '+STAGE[RC.no+1].name.toLowerCase()+(RC.no+1 === RACES-1 ? ', and harder' : '');
}
function ready() { if (RC.ready[NET.tag]) { if (NET.host) call(); return; } RC.ready[NET.tag] = 1; if (NET.host) { roster(); allReady(); } else send({ t:'y', g:NET.tag }); againText(); }
const allReady = () => { if (NET.host && RC.phase === 'board' && NET.seats.every(s => !s || RC.ready[s.tag])) call(); };
// today's three tracks: the same for everyone, and the same in practice. A second match with friends gets fresh ones
const today = i => 1+(Math.imul(Math.floor(Date.now()/864e5)*3+i, 2654435761)>>>0)%99998;
function call() {                                  // the host starts the next race, or a new match
  if (!NET.host || RC.phase === 'grid' || RC.phase === 'ride') return; const next = RC.phase === 'board' && RC.no < RACES-1; callRace(next ? RC.no+1 : 0, next ? RC.pts : [0,0,0,0]);
}
function callRace(i, p) {
  const l = [0,1,2,3].map(q => NET.seats[q] ? 1 : NET.bots ? 2 : 0);
  const n = (RC.id|0)+1, m = { t:'go', g:NET.tag, n, i, k:RC.solo || n-i === 1 ? today(i) : 1+(Math.random()*99998|0), T:Math.round(netNow()+4300), l, p }; send(m); if (NET.on) setTimeout(() => send(m), 500); goRace(m);
}
let flashT = 0; function flash(x) { const e = $('count'); e.textContent = x; e.hidden = false; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; clearTimeout(flashT); flashT = setTimeout(() => e.hidden = true, 900); }
function raceHud() {
  const o = standing(), p = RC.place && RC.done ? RC.place : o.indexOf(NET.my)+1, txt = RC.phase === 'grid' ? STAGE[RC.no].name : nth(p) || ''; if (txt !== run.shown) { run.shown = txt; $('dist').textContent = txt; } const b = 'Race '+(RC.no+1)+' of '+RACES; if (b !== RC.hb) { RC.hb = b; $('best').textContent = b; }
  $('gas').classList.toggle('on', gasOn); $('gas').firstChild.style.height = clamp(45+55*(R.go||0),4,100).toFixed(0)+'%'; $('road').hidden = RC.phase === 'board'; for (let i = 0; i < 4; i++) { const e = $('road').children[i+1], on = RC.line && RC.line[i] && !(RC.others[i] && RC.others[i].gone); e.hidden = !on; if (on) { e.style.left = (100*clamp(far(i)/RC.FL,0,1)).toFixed(1)+'%'; e.style.background = SEAT[i].css; e.classList.toggle('me', i === NET.my); } }
}

/* ---------- the line to the others ---------- */
const seatOf = tag => NET.seats.findIndex(s => s && s.tag === tag), live = () => RC.phase === 'grid' || RC.phase === 'ride';
function send(o) { const w = NET.ws; if (!w || w.readyState !== 1) return; const s = JSON.stringify(o); if (s.length <= 600) { try { w.send(s); } catch (e) {} } else console.error('message too long', o.t, s.length); }
function connect() { clearTimeout(NET.to); const old = NET.ws; NET.ws = null; if (old) { old.onclose = null; try { old.close(); } catch (e) {} } if (!NET.on) return; let ws; try { ws = new WebSocket(RELAY+NET.code); } catch (e) { return retry(); }
  NET.ws = ws; ws.onopen = () => { NET.tries = 0; NET.heard = now(); hi(); if (NET.host) roster(); lobby(); }; ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; } try { onNet(m); } catch (e) { console.error(e); } }; ws.onclose = () => { if (NET.ws === ws) { NET.ws = null; lobby(); retry(); } }; }
function retry() { NET.tries++; clearTimeout(NET.to); NET.to = setTimeout(connect, Math.min(5000,500*NET.tries)); }
const hi = () => send({ t:'hi', g:NET.tag, n:S.name||'', v:VER, e:NET.ep });
function roster() { send({ t:'r', e:NET.ep, g:NET.tag, v:VER, q:NET.seats.map(s => s ? [s.tag,s.name] : 0), b:NET.bots, on:live() ? 1 : 0, y:Object.keys(RC.ready) }); lobby(); againText(); }
function openRoom(code, host) { Object.assign(NET, { on:true, host, code, seats:[null,null,null,null], my:0, ep:0, hostTag:host ? NET.tag : '', joined:host, off:0, rtt:1e9, heard:now(), full:'', late:false }); Object.assign(RC, { solo:false, phase:'lobby', no:0, id:0, pts:[0,0,0,0], line:null, others:[null,null,null,null], ready:{}, on:false }); if (host) NET.seats[0] = { tag:NET.tag, name:S.name||'', at:now() }; connect(); }
function leaveRoom() { if (NET.on) send({ t:'bye', g:NET.tag }); NET.on = NET.host = NET.joined = false; clearTimeout(NET.to); const w = NET.ws; NET.ws = null; if (w) { w.onclose = null; setTimeout(() => { try { w.close(); } catch (e) {} }, 150); } Object.assign(RC, { on:false, solo:false, phase:'off', look:0, line:null, done:false, auto:null, draft:0, others:[null,null,null,null] }); SK.mesh.geometry = TINT[0]; $('hud').classList.remove('home'); $('road').hidden = $('count').hidden = $('board').hidden = true; }
function dropSeat(i) { if (i < 0 || !NET.seats[i]) return; const who = NET.seats[i]; NET.seats[i] = null; delete RC.ready[who.tag]; roster(); allReady(); lobby(); }
function gone(i, yes) { const o = RC.others[i]; if (o && !o.bot && !o.t && !!o.gone !== yes) { o.gone = yes; if (yes && live()) say(nameOf(i)+' has gone', 1.6); } }
function takeHost() { NET.host = true; NET.ep++; const was = seatOf(NET.hostTag); NET.hostTag = NET.tag; if (was >= 0 && !live()) NET.seats[was] = null; roster(); allReady(); }
function onNet(m) {
  const d = m.d, t = now(); if (m.t === 'join') { if (NET.host) roster(); else hi(); return; } if (m.t === 'leave') { const s = NET.seats.find(q => q && q.id === m.id); if (s) s.lost = t; return; } if (!d || typeof d !== 'object') return;
  const i = typeof d.g === 'string' ? seatOf(d.g) : NET.seats.findIndex(q => q && q.id === m.f), seat = NET.seats[i]; if (seat) { seat.id = m.f; seat.at = t; seat.lost = 0; gone(i,false); } if (d.g === NET.hostTag || seat && seat.tag === NET.hostTag) NET.heard = t;
  if (d.t === 'r') {                               // the host says who is here
    if (NET.host && !(d.e > NET.ep || d.e === NET.ep && String(d.g) < NET.tag)) return; if (d.e < NET.ep || !Array.isArray(d.q)) return; if (d.v !== VER) { NET.full = 'Your friend has a different version. Reload the page, both of you.'; return lobby(); }
    NET.host = false; NET.ep = d.e|0; NET.hostTag = String(d.g).slice(0,12); NET.heard = t; NET.bots = d.b ? 1 : 0; const prev = NET.seats; NET.seats = [0,1,2,3].map(k => { const q = d.q[k]; if (!Array.isArray(q)) return null; const tag = String(q[0]).slice(0,12); return { ...(prev.find(z => z && z.tag === tag)||{ at:t }), tag, name:cleanName(q[1]) }; }); const h = seatOf(NET.hostTag); if (h >= 0) NET.seats[h].id = m.f;
    RC.ready = {}; for (const y of (d.y||[]).slice(0,4)) RC.ready[String(y).slice(0,12)] = 1; const my = seatOf(NET.tag); if (my < 0) { hi(); return; } if (!NET.joined) { NET.joined = true; note('joined', my); tone(660,.2,.12); } if (!live() && RC.phase !== 'board') NET.my = my; NET.late = d.on && !live(); lobby(); againText(); return; }
  if (d.t === 'q') { if (d.g2 !== NET.tag) return; const rt = t-d.a; NET.rtt *= 1.05; if (rt >= 0 && rt < NET.rtt) { NET.rtt = rt; NET.off = d.b-(d.a+t)/2; } return; }      // clocks: trust the quickest reply
  if (d.t === 's') return onState(d, i, t); if (d.t === 'full' && d.g2 === NET.tag) { NET.full = 'This race already has four riders.'; return lobby(); }
  if (d.t === 'go') { if (NET.host || String(d.g) !== NET.hostTag || !NET.joined || !Array.isArray(d.l)) return; const my = seatOf(NET.tag); if (my < 0 || !d.l[my]) return; NET.late = false; goRace(d); return; }
  if (d.t === 'end') { if (NET.host || !Array.isArray(d.o) || !Array.isArray(d.p) || !live()) return; const o = d.o.slice(0,4).map(q => [q[0]&3, num(q[1],0,900)]); if (!o.some(q => q[0] === NET.my)) return; board({ ...d, o, p:[0,1,2,3].map(k => num(d.p[k],0,99)) }); return; }
  if (!NET.host) return;
  if (d.t === 'hi') { const tag = String(d.g||'').slice(0,12); if (!tag) return; if (d.v !== VER) return roster(); let k = seatOf(tag); if (k < 0) { k = NET.seats.findIndex((s,q) => !s && !(live() && RC.human[q])); if (k < 0) { send({ t:'full', g2:tag }); return; } NET.seats[k] = { tag, id:m.f, at:t }; tone(660,.2,.12); buzz(40); note('joined-mine', NET.seats.filter(Boolean).length); } NET.seats[k].name = cleanName(d.n); roster(); if (RC.phase === 'board' && RC.sent) send(RC.sent); }
  else if (d.t === 'p') send({ t:'q', g:NET.tag, g2:String(d.g).slice(0,12), a:+d.a||0, b:Math.round(t*10)/10 }); else if (d.t === 'bye') { gone(i,true); dropSeat(i); } else if (d.t === 'y' && seat) { RC.ready[seat.tag] = 1; roster(); allReady(); }
}
/* my rider, about twelve times a second: along, across, height, speed, heading, rise, flags, lean, throttle, angle, turning, finish time */
function sendState(t) { if (!NET.on || RC.phase !== 'ride' && !(RC.phase === 'board' && now()-RC.boardAt < 3000)) return; if (now()-NET.sentAt < (RC.done ? 300 : 80) || NET.seats.filter(Boolean).length < 2) return; NET.sentAt = now(); const down = R.mode === 'wreck';
  send({ t:'s', g:NET.tag, n:RC.id, k:r2(t), q:[r2(down ? RC.fell : R.s), r2(R.d), r2(down ? 0 : Math.max(0,R.y-H(R.s))), r2(R.air ? R.vs : R.v), r2(R.p), r2(R.air ? R.vy : 0), (R.air && !down ? 1 : 0)|(down ? 2 : 0)|(R.flip ? 4 : 0), r2(R.st), r2(R.go), r2(wrap(R.a)), r2(R.air ? R.w : 0), RC.meT] }); }
function onState(d, i, t) {
  if (!RC.on || d.n !== RC.id || i < 0 || i === NET.my || !Array.isArray(d.q)) return; const o = RC.others[i], q = d.q; if (!o || o.bot) return; const tm = num(q[11],0,900); if (o.t) return;
  const n = { s:num(q[0],0,K.end-5), d:num(q[1],-20,20), v:num(q[3],0,60), p:num(q[4],-1.4,1.4), vy:num(q[5],-60,30), air:!!(q[6]&1), down:!!(q[6]&2), flip:!!(q[6]&4), st:num(q[7],-1,1), go:num(q[8],-1,1), a:num(q[9],-4,4), w:num(q[10],-12,12), at:t }; n.y = H(n.s)+num(q[2],0,120);
  let lag = clamp(clock()-num(d.k,0,900),0,.6); while (lag > 0) { onward(n, Math.min(lag,1/40)); lag -= 1/40; }      // bring it up to now
  if (!o.net || Math.abs(o.s-n.s) > 12 || o.down !== n.down) { o.es = o.ed = o.ey = 0; o.a = n.a; } else { o.es = o.s-n.s; o.ed = o.d-n.d; o.ey = o.air && n.air ? o.y-n.y : 0; } o.net = n; o.still = false; if (tm) { o.v = n.v; o.s = n.s; o.y = n.y; home1(i, tm); }
}
function onward(n, d) { if (n.down) return; const k = at(n.s).k; n.s = Math.min(K.end-5, n.s+n.v*Math.cos(n.p)/Math.max(.25,1-n.d*k)*(n.air ? 1 : Math.cos(slopeAt(n.s)))*d); n.d = clamp(n.d+n.v*Math.sin(n.p)*d,-20,20); n.p *= Math.exp(-1.6*d); if (n.air) { n.vy -= S.G*d; n.y += n.vy*d; n.a += n.w*d; if (n.y <= H(n.s) && !inGap(n.s)) { n.air = false; n.y = H(n.s); } } else { n.y = H(n.s); n.a += wrap(slopeAt(n.s)-n.a)*(1-Math.exp(-16*d)); } }
function carry(o, d) {                             // someone else's rider: carry on from the last word, and ease out any error
  const n = o.net; if (now()-n.at < 1200) onward(n,d); const e = Math.exp(-8*d), was = o.air; o.es *= e; o.ed *= e; o.ey *= e; o.s = clamp(n.s+o.es,0,K.end-5); o.d = n.d+o.ed; o.air = n.air; o.down = n.down; o.flip = n.flip && n.air; o.y = n.air ? Math.max(n.y+o.ey, inGap(o.s) ? -1e9 : H(o.s)) : H(o.s); o.v = n.v; o.p = n.p; o.st += (n.st-o.st)*(1-Math.exp(-12*d)); o.go += (n.go-o.go)*(1-Math.exp(-9*d)); o.a += wrap(n.a-o.a)*(1-Math.exp(-18*d));
  if (o.air) o.airT = was ? (o.airT||0)+d : 0; else if (was && Math.abs(o.s-R.s) < 70) { o.squash = .7; const w = place(o.s,o.d); puff(w.x,o.y,w.z,8,2); } o.squash = (o.squash||0)*Math.exp(-7*d);
}
/* once a second: keep the line warm, notice who has gone, and if it is the host, let the next one take over */
setInterval(() => { if (!NET.on) return; const t = now(); for (let i = 0; i < 4; i++) { const s = NET.seats[i]; if (s && s.tag !== NET.tag && live() && RC.phase === 'ride' && t-s.at > 6000) gone(i,true); }
  if (!NET.host) { if (!NET.joined || seatOf(NET.tag) < 0) hi(); send({ t:'p', g:NET.tag, a:Math.round(t*10)/10 }); } else { NET.beat = (NET.beat|0)+1; if (!live() || NET.beat%3 === 0) roster(); for (let i = 0; i < 4; i++) { const s = NET.seats[i]; if (s && s.tag !== NET.tag && t-s.at > (s.lost ? 40000 : 80000)) dropSeat(i); } if (RC.phase === 'board' && RC.sent && t-RC.boardAt < 6000) send(RC.sent); if (RC.phase === 'board' && t-RC.boardAt > 45000 && NET.seats.filter(Boolean).length > 1 && NET.seats.some(s => s && s.tag !== NET.tag && RC.ready[s.tag])) call(); }
  if (NET.host || !NET.joined || document.hidden || !NET.ws || t-(NET.woke||0) < 4000) return; if (t-NET.heard > (live() ? 6000 : 25000)) { const first = NET.seats.findIndex(s => s && s.tag !== NET.hostTag && (s.tag === NET.tag || t-s.at < 6000)); if (first === seatOf(NET.tag)) takeHost(); } }, 1000);

/* ---------- practice: the same race against three bots, nobody else, nothing sent ---------- */
function practise() {
  audio(); $('practice').blur(); note('practice', 'open'); Object.assign(NET, { on:false, host:true, joined:true, bots:1, my:0, ep:0, off:0, hostTag:NET.tag, seats:[{ tag:NET.tag, name:S.name||'', at:now() },null,null,null] }); Object.assign(RC, { solo:true, phase:'lobby', no:0, id:0, pts:[0,0,0,0], line:null, ready:{}, on:false, pz:0 }); callRace(0, [0,0,0,0]);
}
function again() { panel(false); leftBoard(); callRace(RC.no, RC.pts); }
const leftBoard = () => { $('board').hidden = true; };
// your quickest time on each of today's tracks, kept on this phone
let mine = {}; try { mine = JSON.parse(localStorage.getItem('sn-race-times')||'{}'); } catch (e) {}
function quickest(t) { if (RC.seed !== today(RC.no)) return ''; const d = Math.floor(Date.now()/864e5); if (mine.d !== d) mine = { d, t:{} }; const old = mine.t[RC.no]; if (t && (!old || t < old)) { mine.t[RC.no] = t; try { localStorage.setItem('sn-race-times', JSON.stringify(mine)); } catch (e) {} } return t && (!old || t < old) ? old ? 'Your best on this track, by '+(old-t).toFixed(2)+' s' : 'Your first time on this track: '+t.toFixed(2) : old ? 'Your best on this track: '+old.toFixed(2) : ''; }

/* ---------- menu, lobby, invitation ---------- */
const linkTo = () => location.origin+location.pathname+'?join='+NET.code+(LOCAL && QS.get('relay') ? '&relay='+encodeURIComponent(QS.get('relay')) : '');
function screen(n) { $('lobby').hidden = n !== 'lobby'; $('home').hidden = n !== 'home'; if (n !== 'race') $('road').hidden = true; $('hud').classList.remove('home'); }
const saveName = () => { S.name = cleanName($('name').value); save(); const i = seatOf(NET.tag); if (i >= 0) NET.seats[i].name = S.name; if (NET.host) roster(); else if (NET.on) hi(); };
function toMenu() { leaveRoom(); if (INVITED) history.replaceState(null,'',location.pathname); goHome(); screen('home'); $('hbest').textContent = stats.best ? 'Best '+stats.best+' m' : 'No best yet'; }
function toLobby(asked) { if (!home) goHome(); screen('lobby'); $('lobby').dataset.asked = asked ? 1 : ''; $('name').value = S.name||''; crowd(); lobby(); }
function crowd() { RC.others = [0,1,2,3].map(i => i === NET.my || !NET.seats[i] ? null : { s:R.s-.5, d:[0,-1.35,1.35,-2.6][(i-NET.my+4)%4], y:H(R.s-.5), a:slopeAt(R.s-.5), p:0, st:0, go:-.5, v:0, still:true }); SK.mesh.geometry = TINT[NET.my]; }
function lobby() {
  if ($('lobby').hidden) return; const asked = $('lobby').dataset.asked, n = NET.seats.filter(Boolean).length, line = NET.ws && NET.ws.readyState === 1; if (NET.on && RC.phase === 'lobby') crowd();
  $('lh').textContent = asked ? 'You\u2019re invited' : NET.full ? 'Can\u2019t join' : !line ? 'Connecting' : !NET.joined ? 'Finding your friend' : n > 1 ? n+' riders in' : 'Invite your friends';
  $('lp').textContent = asked ? 'Three races on today\u2019s tracks. First over the line.' : NET.full || (!line ? NET.tries > 2 ? 'No connection yet. You can still ride against bots.' : 'Hold on a moment.' : !NET.joined ? 'They need this page open.' : NET.late ? 'A race is on. You\u2019re in the next one.' : NET.host ? n > 1 ? n < 4 ? 'Room for '+(4-n)+' more.' : 'Full house.' : 'Send the link. They tap it and they\u2019re in. You\u2019ll race today\u2019s tracks.' : ((NET.seats[seatOf(NET.hostTag)]||{}).name||'Your friend')+' starts the race.');
  const ul = $('seats'); ul.hidden = !!asked; ul.textContent = ''; if (!asked) NET.seats.forEach((s,i) => { const li = document.createElement('li'), dot = document.createElement('i'), nm = document.createElement('span'); dot.style.background = SEAT[i].css; nm.textContent = s ? s.tag === NET.tag ? (s.name ? s.name+' (you)' : 'You') : s.name || SEAT[i].n : NET.joined ? NET.bots ? BOTS[i]+', bot' : 'Empty' : '\u2026'; if (!s) li.className = 'empty'; li.append(dot,nm); ul.append(li); });
  $('accept').hidden = !asked; $('share').hidden = $('copy').hidden = !!asked || !NET.joined || n > 3; $('begin').hidden = !!asked || !NET.host; $('botsw').hidden = !!asked || !NET.host || n > 3; $('botsw').textContent = 'Bots: '+(NET.bots ? 'on' : 'off'); $('begin').disabled = n < 2 ? !NET.bots : !line; $('begin').textContent = n > 1 ? 'Start the match' : 'Start with bots'; $('share').className = n > 1 ? '' : 'big'; $('begin').className = n > 1 ? 'big' : '';
}
$('practice').onclick = practise; $('friends').onclick = () => { audio(); note('invite','open'); openRoom('SN'+rid(4), true); toLobby(false); };
$('accept').onclick = () => { audio(); S.name = cleanName($('name').value); save(); openRoom(INVITED, false); toLobby(false); };
$('begin').onclick = () => { audio(); $('begin').blur(); call(); }; $('next').onclick = () => { audio(); $('next').blur(); ready(); }; $('lback').onclick = $('bleave').onclick = toMenu; $('botsw').onclick = () => { NET.bots = NET.bots ? 0 : 1; roster(); };
const copied = async () => { try { await navigator.clipboard.writeText(linkTo()); $('copy').textContent = 'Link copied'; } catch (e) { $('link').hidden = false; $('link').value = linkTo(); $('link').select(); } setTimeout(() => $('copy').textContent = 'Copy link', 2500); };
$('copy').onclick = () => { note('invite','copy'); copied(); };
$('share').onclick = async () => { note('invite','share'); if (!navigator.share) return copied(); try { await navigator.share({ title:'Sheer Nerve', text:'Race me down the ridges in Sheer Nerve. Tap to join:', url:linkTo() }); } catch (e) { if (e && e.name !== 'AbortError') copied(); } };
for (const ev of ['keydown','keyup']) $('name').addEventListener(ev, k => { k.stopPropagation(); if (k.key === 'Enter') $('name').blur(); }); $('name').addEventListener('change', saveName);
function backAgain() { if (!NET.on) return; NET.woke = now(); if (!NET.ws || NET.ws.readyState > 1) connect(); else { hi(); if (NET.host) roster(); } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) backAgain(); });
