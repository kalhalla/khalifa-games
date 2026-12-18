// Three.js presentation of an arena match. Reads sim state, never changes it.
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {refs,pose} from './motion.mjs'
import {land,ground} from './world.mjs'
import {ink} from './ink.mjs'
import {createFx} from './fx.mjs'
import {C,KINDS} from './sim.mjs'
const {sin,cos,atan2,min,max,abs,exp,hypot,PI}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),sat=x=>min(1,max(x,0)),smooth=x=>sat(x)**2*(3-2*sat(x)),wrap=a=>atan2(sin(a),cos(a))
export const CZ=16
// arena (x along the long side, y across) to world: long side runs down the valley
export const W=(x,y,h=0)=>{const wx=-y,wz=CZ-x;return V(wx,ground(wx,wz)+h,wz)}
const Wd=(dx,dy)=>V(-dy,0,-dx)
export const PILOT_HEX=['#f5c66e','#7fe0cf','#ff6a3d','#c79bff'],FOE_HEX='#ff5a4a'
const LIVERY={p0:null,p1:[.5,.66,.4],p2:[.93,.15,.08],p3:[.5,.2,.62],light:[.84,.26,.1],guard:[.16,.34,.42],boss:[.2,.17,.2]}

export function createView(glbBuffer,onReady){
 const renderer=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:location.search.includes('capture')})
 document.body.prepend(renderer.domElement)
 const world=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.28,370),probe=cam.clone()
 const paper=ink(renderer,world,cam),mars=new T.Group();world.add(mars);land(mars,paper)
 const F=createFx(world,ground)
 let source=null,portrait=false,time=0,shake=0,quality=1,reticle=null,chaseNow=-1
 const rigs=new Map(),active=[],marks=new Map()
 const look={c:W(0,0),d:60,ready:false},chase={on:false,yaw:0,pos:V(),aim:V()}
 // --- arena dressing: boundary line, striped posts, cover blocks, repair pack
 const hw=C.W/2,hh=C.H/2
 ;(()=>{
  const pos=[],col=[],put=(g,c)=>{g=g.toNonIndexed();const p=g.attributes.position,k=new T.Color(c);for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));col.push(k.r,k.g,k.b)}}
  const post=(x,y,tall)=>{const b=W(x,y);const cy=(h,r1,r2,len,c)=>put(new T.CylinderGeometry(r1,r2,len,8).translate(b.x,b.y+h,b.z),c)
   cy(.3,.2,.34,.6,0x463b49);for(let k=0;k<(tall?5:3);k++)cy(.75+.3*k,.13,.13,.3,k%2?0xf4dab2:0xb33120);cy(.75+.3*(tall?5:3),.15,.12,.26,0xff8534)}
  for(let i=0;i<=10;i++){const x=-hw+i*C.W/10;post(x,-hh-.6,i%5==0);post(x,hh+.6,i%5==0)}
  for(let i=1;i<6;i++){const y=-hh+i*C.H/6;post(-hw-.6,y);post(hw+.6,y)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals()
  const m=new T.Mesh(g,paper.rock);m.name='Arena_posts';m.layers.enable(1);world.add(m)
  const lp=[],seg=(ax,ay,bx,by)=>{const n=Math.ceil(hypot(bx-ax,by-ay)/1.5);for(let i=0;i<n;i++){
   const a=W(ax+(bx-ax)*i/n,ay+(by-ay)*i/n,.05),b=W(ax+(bx-ax)*(i+1)/n,ay+(by-ay)*(i+1)/n,.05),d=b.clone().sub(a).normalize(),s=V(-d.z,0,d.x).multiplyScalar(.11)
   const q=[a.clone().add(s),a.clone().sub(s),b.clone().sub(s),b.clone().add(s)];for(const j of [0,1,2,0,2,3])lp.push(q[j].x,q[j].y,q[j].z)}}
  seg(-hw,-hh,hw,-hh);seg(hw,-hh,hw,hh);seg(hw,hh,-hw,hh);seg(-hw,hh,-hw,-hh);seg(0,-hh,0,-3.2);seg(0,3.2,0,hh)
  for(let i=0;i<36;i++){const a=i/36*2*PI,b=(i+1)/36*2*PI;seg(cos(a)*3.2,sin(a)*3.2,cos(b)*3.2,sin(b)*3.2)}
  const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(lp,3))
  const line=new T.Mesh(lg,new T.MeshBasicMaterial({color:0xffe6c4,transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide}));line.name='Arena_lines';world.add(line)
 })()
 function block(hwx,hhy){
  // a squat armoured barricade in the colony colours, built like the model: flat vertex colours
  const pos=[],col=[],put=(g,c)=>{g=g.toNonIndexed();const p=g.attributes.position,k=new T.Color(c);for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));col.push(k.r,k.g,k.b)}}
  const w=hhy*2,d=hwx*2,h=3.1
  put(new T.BoxGeometry(w,.5,d).translate(0,.25,0),0x463b49);put(new T.BoxGeometry(w*.92,h-.9,d*.9).translate(0,.5+(h-.9)/2,0),0xc88b67)
  put(new T.BoxGeometry(w*.98,.34,d*.96).translate(0,h-.23,0),0x9d6656);put(new T.BoxGeometry(w*.7,.2,d*.6).translate(0,h,0),0x463b49)
  for(const s of [-1,1]){put(new T.BoxGeometry(w*.5,.5,.08).translate(0,1.35,s*d*.455),0xf4dab2);put(new T.BoxGeometry(w*.5,.14,.1).translate(0,1.35,s*d*.456),0xb33120)
   put(new T.BoxGeometry(.08,.5,d*.5).translate(s*w*.465,1.35,0),0xf4dab2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();return g
 }
 const crates=[]
 function crateMesh(c){
  const mat=paper.paint(),m=new T.Mesh(block(c.hw,c.hh),mat);m.layers.enable(1);m.position.copy(W(c.x,c.y,-.12));world.add(m);crates[c.id]={m,mat,hit:9,hp:3,gone:9};return crates[c.id]
 }
 const pack=new T.Group()
 ;(()=>{const pos=[],col=[],put=(g,c)=>{g=g.toNonIndexed();const p=g.attributes.position,k=new T.Color(c);for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));col.push(k.r,k.g,k.b)}}
  put(new T.BoxGeometry(1.2,1,1.2),0xf4dab2);put(new T.BoxGeometry(1.26,.3,.42),0x22a6a0);put(new T.BoxGeometry(.42,.3,1.26),0x22a6a0);put(new T.BoxGeometry(.42,1.06,.42),0x22a6a0)
  put(new T.BoxGeometry(1.3,.14,1.3).translate(0,-.5,0),0x463b49);put(new T.BoxGeometry(1.3,.14,1.3).translate(0,.5,0),0x463b49)
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals()
  const m=new T.Mesh(g,paper.paint());m.layers.enable(1);pack.add(m);world.add(pack)})()

 new GLTFLoader().parse(glbBuffer,'',g=>{source=g;onReady&&onReady(api)})
 function rig(key,liv,scale,kind){
  let o=rigs.get(key);if(o)return o
  const unit=source.scene.clone(true),r=refs(unit),mat=paper.paint(),tone=LIVERY[liv]
  unit.traverse(m=>{if(!m.isMesh)return
   m.layers.enable(1);m.material=mat
   if(tone){m.geometry=m.geometry.clone();const a=m.geometry.attributes.color
    for(let i=0;i<a.count;i++){let x=a.getX(i),y=a.getY(i),z=a.getZ(i)
     if(x>.28&&x>z*1.34&&y>.14*x){
      if(m.name.startsWith('Shin')||m.name.startsWith('Claw'))x*=.84
      let t=tone;if(liv==='boss'&&!['Turret','Thigh_L','Thigh_R','Carapace'].some(n=>m.name.startsWith(n)))t=[.62,.07,.05]
      a.setXYZ(i,x*t[0],x*t[1],x*t[2])
     }else if(kind!=='pilot'&&z>.67&&x<.62)a.setXYZ(i,1,.28,.091)
    }}})
  if(kind==='light'){r.Recoil.scale.set(.97,.97,.6)}
  if(kind==='guard'){r.Recoil.scale.set(.97,.97,.78);r.Turret.scale.set(1.157,.943,1)}
  if(kind==='boss'){r.Recoil.scale.set(1.32,1.32,.9);r.Carapace.scale.x=1.046;r.Turret.scale.y=1.094}
  unit.scale.setScalar(scale);world.add(unit)
  o={unit,r,mat,scale};rigs.set(key,o);return o
 }
 function fit(points,cx){
  // nearest camera distance that keeps every point inside the safe frame
  const pitch=portrait?.8:.74,back=portrait?V(0,0,1):V(1,0,0)
  probe.fov=cam.fov;probe.aspect=cam.aspect;probe.updateProjectionMatrix()
  const lim=portrait?{x:.8,lo:-.58,hi:.66}:{x:.86,lo:-.7,hi:.6}
  let lo=24,hi=150
  for(let i=0;i<11;i++){
   const d=(lo+hi)/2
   probe.position.copy(cx).addScaledVector(back,cos(pitch)*d);probe.position.y+=sin(pitch)*d;probe.lookAt(cx);probe.updateMatrixWorld()
   let ok=true
   for(const p of points){const q=p.clone().project(probe);if(abs(q.x)>lim.x||q.y<lim.lo||q.y>lim.hi){ok=false;break}}
   if(ok)hi=d;else lo=d
  }
  return {d:hi,pitch,back}
 }
 const fxl={fire:[],boom:[],dust:[],deb:[],ringp:[]}
 function events(list,t){
  for(const e of list){
   const own=e.id===chaseNow // keep the pilot's own smoke and flashes from filling the shoulder view
   if(e.type==='fire'){fxl.fire.push({t,p:W(e.x,e.y,6.7*C.MEK*e.scale),d:Wd(e.dx,e.dy),k:C.MEK*e.scale*(own?.75:1.5)});shake+=.1*e.scale}
   else if(e.type==='hit'){fxl.boom.push({t,p:W(e.x,e.y,5.4*C.MEK*e.scale),k:own?.3:.62,big:false,seed:e.id*7});shake+=own?.4:.16
    if(e.kill){fxl.boom.push({t:t+.05,p:W(e.x,e.y,4*C.MEK*e.scale),k:1.5*e.scale,big:true,seed:e.id*13});fxl.boom.push({t:t+.55,p:W(e.x+.6,e.y-.5,2.4*C.MEK*e.scale),k:1.1*e.scale,big:true,seed:267});shake+=.7}}
   else if(e.type==='crate'||e.type==='break'){fxl.boom.push({t,p:W(e.x,e.y,1.6),k:.5,big:false,seed:e.id*5});const c=crates[e.id];if(c){c.hit=0;c.hp=e.hp}
    if(e.type==='break'){fxl.deb.push({t,p:W(e.cx,e.cy,1.2),k:1,seed:e.id*3});fxl.dust.push({t,p:W(e.cx,e.cy,.3),k:2.2,seed:e.id});shake+=.3}}
   else if(e.type==='wall'||e.type==='fizz')fxl.dust.push({t,p:W(e.x,e.y,.6),k:1.1,seed:(e.x*7+e.y*3)|0})
   else if(e.type==='step'){const a=fxl.last=e;fxl.dust.push({t,p:W(e.x,e.y,.05),k:.6*e.scale,seed:(e.x*9+e.y*5)|0});shake+=.018*e.scale*e.scale}
   else if(e.type==='dash'){if(!own)for(let i=0;i<3;i++)fxl.dust.push({t:t+i*.04,p:W(e.x,e.y,.1),k:1.1,seed:e.id*31+i})}
   else if(e.type==='mortar'){fxl.boom.push({t,p:W(e.x,e.y,.6),k:1.55,big:true,seed:(e.x*11)|0});fxl.dust.push({t,p:W(e.x,e.y,.2),k:2.4,seed:(e.y*17)|0});shake+=.55}
   else if(e.type==='pack'||e.type==='revive')fxl.ringp.push({t,p:W(e.x,e.y,.08),cool:true})
   else if(e.type==='down'&&!e.scale){}
   else if(e.type==='round'){for(const c of crates)if(c){c.hp=3;c.hit=9}}
  }
 }
 function drawFx(t){
  const keep=(l,life,f)=>{for(let i=l.length-1;i>=0;i--){const a=t-l[i].t;if(a>life)l.splice(i,1);else if(a>=0)f(l[i],a)}}
  keep(fxl.fire,1.3,(e,a)=>F.flash(e.p,e.d,a,e.k))
  keep(fxl.boom,3.3,(e,a)=>F.explode(e.p,a,e.k,e.big,e.seed))
  keep(fxl.dust,1.1,(e,a)=>F.dust(e.p,a,e.seed,e.k,1.1))
  keep(fxl.deb,1.4,(e,a)=>F.debris(e.p,a,e.k,e.seed))
  keep(fxl.ringp,.7,(e,a)=>{F.fx(F.ring,0x7ff2e2,e.p,1.2+a*7,1,1.2+a*7,null,.9*(1-a/.7));F.halo(e.p.clone().setY(e.p.y+1.4),5*(1-a/.7),true)})
 }
 function poseRig(o,p,t){
  const k=KINDS[p.kind],recoil=p.kick,shot=recoil<.851?min(1,recoil*21)*exp(-recoil*5.91):0
  const impact=p.flash,stagger=impact<1.33?sin(9*impact)*exp(-impact*3.56):0,collapse=p.alive?0:smooth(p.downT/1.17)
  const idle=1-p.walk
  pose(o.r,p.phase,p.walk,wrap(p.turret-p.heading),.02,shot,.03*sin(t*1.7+p.id)*idle)
  o.mat.uniforms.hit.value=max(sat(1-impact*4.55)*.94,p.safe>0?.35:0)
  const b=W(p.x,p.y);o.unit.position.copy(b);o.unit.rotation.set(0,p.heading+PI,0)
  const lean=p.dashT>0?.3:0
  o.r.Carapace.rotation.x-=.185*stagger+collapse*.326-lean
  o.r.Hips.rotation.z=collapse*(p.id%2?1.68:-1.66)+stagger*.18
  o.r.Hips.position.y-=collapse*1.76
  if(collapse)o.r.Turret.rotation.x+=.36*collapse
  o.unit.updateMatrixWorld(true)
 }
 const tmp=V()
 function frame(s,t,dt,chaseId=-1,aimYaw=null){
  time=t;F.begin();active.length=0;chaseNow=chaseId
  const me=chaseId>=0?s.pilots.find(p=>p.id===chaseId):null
  const used=new Set(),pts=[]
  for(const p of s.pilots){
   const k=KINDS[p.kind],key=p.kind==='pilot'?'p'+p.slot:p.kind+p.slot,o=rig(key,p.kind==='pilot'?'p'+p.slot:p.kind,C.MEK*k.scale,p.kind)
   used.add(key);o.unit.visible=true;poseRig(o,p,t);active.push({p,o})
   const hex=p.kind==='pilot'?PILOT_HEX[p.slot]:FOE_HEX,col=parseInt(hex.slice(1),16),b=W(p.x,p.y,.06)
   if(p.alive){F.fx(F.ring,col,b,k.r*1.25,1,k.r*1.25,null,.8)
    if(p.kind==='pilot'&&p.dashCd<=0)F.fx(F.ring,0xffffff,b,k.r*1.42,1,k.r*1.42,null,.25)}
   else if(p.kind==='pilot'&&s.mode==='coop'){const f=p.revive/C.REVIVE_T;F.fx(F.ring,0x7ff2e2,b,C.REVIVE_R,1,C.REVIVE_R,null,.3+.2*sin(t*5));if(f>0)F.fx(F.disc,0x7ff2e2,b,C.REVIVE_R*f,1,C.REVIVE_R*f,null,.25)}
   for(const tag of ['Foot_L','Foot_R']){o.r[tag].getWorldPosition(tmp);const base=ground(tmp.x,tmp.z),op=.45*sat(1-(tmp.y-base)/(1.31*o.scale*2));F.blob(V(tmp.x,base+.04,tmp.z),.84*o.scale,1.33*o.scale,op)}
   if(p.alive||p.kind==='pilot'){pts.push(W(p.x,p.y),W(p.x,p.y,9.4*C.MEK*k.scale))}
  }
  for(const [key,o] of rigs)if(!used.has(key))o.unit.visible=false
  for(const c of s.crates){const m=crates[c.id]||crateMesh(c);m.hit+=dt;m.m.visible=c.hp>0
   m.m.scale.set(1,[0,.62,.84,1][c.hp]||1,1);m.m.rotation.set(c.hp<3?.05*(c.id%2?1:-1):0,0,c.hp<2?.07:0);m.mat.uniforms.hit.value=sat(1-m.hit*5)*.8}
  pack.visible=s.pack.alive;if(s.pack.alive){pack.position.copy(W(s.pack.x,s.pack.y,1.25+.18*sin(t*2.4)));pack.rotation.y=t*.9
   const b=W(s.pack.x,s.pack.y,.07);F.fx(F.ring,0x7ff2e2,b,1.7+.12*sin(t*3),1,1.7+.12*sin(t*3),null,.7);F.halo(pack.position,2.6,true)}
  for(const b of s.shots){if(b.age<=0)continue;const sc=b.big?1.5:1;F.shell(W(b.x,b.y,6.7*C.MEK*(b.big?1.7:1)),Wd(b.dx,b.dy),.46*sc,b.team===1)}
  for(const m of s.mortars){const b=W(m.x,m.y,.09),f=1-m.t/C.MORTAR_T
   F.fx(F.ring,0xff2d1f,b,m.r,1,m.r,null,.95);F.fx(F.disc,0xff2d1f,b,m.r*f,1,m.r*f,null,.22+.3*f*abs(sin(t*(6+f*14))))
   if(m.t<.5){const h=W(m.x,m.y,m.t*70);F.shell(h,V(0,-1,0),.6,true)}}
  if(me&&me.alive&&aimYaw!=null&&reticle){const g=W(reticle.x,reticle.y,.1),r=reticle.hit==='pilot'?1.5:1.1;F.fx(F.ring,reticle.hit==='pilot'?0xff2d1f:0xfff0d2,g,r,1,r,null,.85)}
  drawFx(t);F.end()
  // over-the-shoulder camera for a device with one pilot: sits behind the Mek and looks where the pilot aims
  if(me&&(me.alive||me.downT<1.2)){
   const want=aimYaw??me.heading
   if(!chase.on)chase.yaw=want
   chase.yaw=wrap(chase.yaw+wrap(want-chase.yaw)*(1-exp(-dt*18)))
   const k=KINDS[me.kind].scale,f=Wd(cos(chase.yaw),sin(chase.yaw)),r=V(-f.z,0,f.x),b=W(me.x,me.y)
   const pos=b.clone().addScaledVector(f,-(portrait?10.4:8.6)*k).addScaledVector(r,(portrait?1.2:2.1)*k);pos.y=max(b.y+(portrait?7.6:6.2)*k,ground(pos.x,pos.z)+2)
   const aim=b.clone().addScaledVector(f,12*k);aim.y=b.y+2.4*k
   if(!chase.on){chase.pos.copy(pos);chase.aim.copy(aim);chase.on=true}
   const a=1-exp(-dt*11);chase.pos.lerp(pos,a);chase.aim.lerp(aim,a)
   shake=min(1.4,shake)*exp(-dt*6.5);const j=shake*.16
   cam.fov=portrait?66:54;cam.updateProjectionMatrix()
   cam.position.copy(chase.pos);cam.position.x+=j*sin(t*169);cam.position.y+=j*sin(92*t+.6);cam.lookAt(chase.aim)
   look.ready=false
  }else if(pts.length){
   if(chase.on){chase.on=false;cam.fov=portrait?46:38;cam.updateProjectionMatrix()}
   const lo=V(1e9,0,1e9),hi=V(-1e9,0,-1e9);for(const q of pts){lo.x=min(lo.x,q.x);lo.z=min(lo.z,q.z);hi.x=max(hi.x,q.x);hi.z=max(hi.z,q.z)}
   const c=V((lo.x+hi.x)/2,0,(lo.z+hi.z)/2);c.y=ground(c.x,c.z)
   const f=fit(pts,c),d=max(f.d,portrait?40:36)
   if(!look.ready){look.c.copy(c);look.d=d;look.ready=true}
   look.c.lerp(c,1-exp(-dt*3.2));look.d+=(d-look.d)*(1-exp(-dt*(d>look.d?5:1.4)))
   shake=min(1.4,shake)*exp(-dt*6.5)
   cam.position.copy(look.c).addScaledVector(f.back,cos(f.pitch)*look.d);cam.position.y+=sin(f.pitch)*look.d
   const j=shake*.35;cam.position.x+=j*sin(t*169);cam.position.y+=j*sin(92*t+.6)
   cam.lookAt(look.c.x,look.c.y+j*.6*cos(63*t),look.c.z)
  }
  cam.updateMatrixWorld();paper.frame(W(0,0,1))
 }
 // title shot: Gilgamek large on the right, Enkidu smaller behind him
 function title(t){
  F.begin()
  const a=rig('p0',null,C.MEK,'pilot'),b=rig('p1','p1',C.MEK,'pilot')
  for(const [key,o] of rigs)o.unit.visible=key==='p0'||key==='p1'
  for(const c of crates)if(c)c.m.visible=false
  pack.visible=false
  const A=W(0,2.5),B=portrait?W(9,7.5):W(-7,10.5)
  pose(a.r,0,0,.42*sin(t*.5)+.25,.04+.03*sin(t*.7),0,.035*sin(t*1.6));a.unit.position.copy(A);a.unit.rotation.set(0,portrait?.5:1.05,0);a.mat.uniforms.hit.value=0
  pose(b.r,0,0,-.5*sin(t*.4+1),.03,0,.035*sin(t*1.5+2));b.unit.position.copy(B);b.unit.rotation.set(0,portrait?.1:.75,0);b.mat.uniforms.hit.value=0
  for(const o of [a,b]){o.unit.updateMatrixWorld(true);for(const tag of ['Foot_L','Foot_R']){o.r[tag].getWorldPosition(tmp);F.blob(V(tmp.x,ground(tmp.x,tmp.z)+.04,tmp.z),.84*o.scale,1.33*o.scale,.45)}}
  F.end()
  const sway=sin(t*.23)*.6
  if(portrait){cam.position.set(A.x+1.2+sway*.4,A.y+2.1,A.z+10.5);cam.lookAt(A.x-.2,A.y+2.9,A.z)}
  else{cam.position.set(A.x+9.4,A.y+1.5+.1*sway,A.z+4.6+sway);cam.lookAt(A.x+1.1,A.y+2.6,A.z+4.1)}
  if(chase.on){chase.on=false;resize()}
  look.ready=false;cam.updateMatrixWorld();paper.frame(A.clone().setY(A.y+1))
 }
 function resize(){
  const w0=innerWidth,h0=innerHeight,ratio=min(devicePixelRatio||1,1.66,Math.sqrt(1936000*quality/(w0*h0)))
  const w=Math.floor(w0*ratio),h=Math.floor(h0*ratio)
  renderer.setSize(w,h,false);renderer.domElement.style.width='100%';renderer.domElement.style.height='100%'
  paper.size(w,h);cam.aspect=w/h;portrait=w0<h0
  const base=portrait?46:38;cam.fov=base;cam.updateProjectionMatrix()
 }
 const api={frame,title,events,resize,set reticle(v){reticle=v},get portrait(){return portrait},get chaseYaw(){return chase.on?chase.yaw:null},
  screen(x,y,h){const q=W(x,y,h).project(cam);return [(q.x*.5+.5)*innerWidth,(.5-.5*q.y)*innerHeight,q.z<1]},
  setQuality(q){quality=q;resize()},reset(){look.ready=false;chase.on=false;resize();for(const k in fxl)if(Array.isArray(fxl[k]))fxl[k].length=0},renderer}
 return api
}
