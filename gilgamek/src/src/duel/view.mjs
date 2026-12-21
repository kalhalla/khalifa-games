// Mars duel view, adapted from Uruk Front's: one instanced mesh per rigid part of the light M-34, so hundreds of Meks cost 17 draw calls.
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {refs,pose} from '../motion.mjs'
import {slab} from '../world.mjs'
import {ink} from '../ink.mjs'
import {createFx} from '../fx.mjs'
import {F,TYPES,MESAS,COVER,BASES} from './sim.mjs'
import {createMarines,NRUN,IDLE,CROUCH,RUN} from './marine.mjs'
const {sin,cos,atan2,min,max,abs,exp,hypot,PI,floor,sqrt}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),sat=x=>min(1,max(x,0)),wrap=a=>atan2(sin(a),cos(a))
export const fground=(x,z)=>.5*sin(z*.045+x*.031)+.3*sin(x*.07-z*.052)+.12*sin(z*.13+x*.11)
export const FW=(x,y,h=0)=>V(-y,fground(-y,-x)+h,-x)
const MAXU=320,NPH=24,TONE=[[0,0,0],[.93,.15,.08]],TEAMC=[0x7fe0cf,0xff5a4a]
const b64=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
let seedR=4411;const rr=()=>((seedR=Math.imul(1664525,seedR)+1013904223>>>0)/4294967296)

export function createView(glbBuffer,lod,manBuffer,onReady){
 const renderer=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:location.search.includes('capture')})
 document.body.prepend(renderer.domElement)
 const world=new T.Scene(),cam=new T.PerspectiveCamera(40,1,1,1200);let rock=null,buildField=null
 // --- blowing things apart. Everything here is a pure function of the unit and the time since it died, so a replay looks the same.
 const GRAV=5,hash=v=>{const q=sin(v*127.1+311.7)*43758.5453;return q-floor(q)},MU=new T.Matrix4(),RB=new T.Matrix4(),AX=new T.Vector3(),PB=new T.Vector3();let ground=0
 // throw one rigid part of a dead Mek: up and away from the blast, spinning, then lying where it lands
 function blow(m,u,i,sc){
  const k=u.id*13.7+i*5.3,h1=hash(k),h2=hash(k+1.3),h3=hash(k+2.9),h4=hash(k+4.1),pw=.6+.5*u.kp
  PB.setFromMatrixPosition(m);const rest=ground+.45*sc,h0=max(0,PB.y-rest),vy=(3+9*h1)*pw*sqrt(sc),tl=(vy+sqrt(vy*vy+2*GRAV*h0))/GRAV,tt=min(u.dead,tl)
  const sx=(u.kx*(2+5*h2)+(h3-.5)*7)*pw*sc*1.6,sy=(u.ky*(2+5*h2)+(h4-.5)*7)*pw*sc*1.6
  // sim x runs to world -z and sim y to world -x
  PB.x-=sy*tt;PB.z-=sx*tt;PB.y=max(rest,PB.y+vy*tt-.5*GRAV*tt*tt)
  AX.set(h2-.5,h3-.5,h4-.5).normalize();RB.makeRotationAxis(AX,(2+6*h1)*tt+h3*6.283*(tt>=tl?1:0)*0)
  m.setPosition(0,0,0);m.premultiply(RB);m.setPosition(PB)
 }
 const paper=ink(renderer,world,cam)
 paper.env.haze.value.set(70,.002);paper.env.clip.value.set(1,1200);paper.env.fade.value.set(260,900)
 const F3=createFx(world,fground)
 let portrait=false,quality=1,shake=0
 const look={x:0,y:0,d:150}
 // --- land
 ;(()=>{
  const C=c=>new T.Color(c),p=[],c=[],idx=[],n=150
  for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
   const u=(j/n-.5)*2,v=(i/n-.5)*2,x=62*u+400*u**5,z=100*v+420*v**5
   const edge=max(0,max(abs(x)-46,abs(z)-76)),y=fground(x,z)+edge*edge*.003*(6+3*sin(x*.03+z*.02))
   p.push(x,y,z);const tone=.949+.05*rr()+.053*sin(x*.26+z*.09)+.036*sin(z*.5+x*.07),q=C(0xd6794d).multiplyScalar(tone);c.push(q.r,q.g,q.b)
   const a=i*(n+1)+j;if(i<n&&j<n)idx.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(idx);g.computeVertexNormals()
  const land=new T.Mesh(g,paper.sand);land.name='Front_plain';world.add(land)
  buildField=()=>{
  if(rock){world.remove(rock);rock.geometry.dispose()}
  const list=[]
  const add=(g,col,x,y,z)=>{g=g.toNonIndexed();g.deleteAttribute('uv');const cs=[],k=C(col);for(let i=0;i<g.attributes.position.count;i++)cs.push(k.r,k.g,k.b);g.setAttribute('color',new T.Float32BufferAttribute(cs,3));g.translate(x,y,z);list.push(g)}
  const colony=MESAS.some(m=>m[3]===1||m[3]===2)
  for(const [sx,sy,r,kind] of MESAS){const b=FW(sx,sy)
   if(kind===1){ // a habitat dome on a stone drum, with a lit door
    add(new T.CylinderGeometry(r*.86,r*.92,1.6,14),0xb9826a,b.x,b.y+.8,b.z);add(new T.SphereGeometry(r*.8,14,7,0,6.283,0,PI/2),0xead9c6,b.x,b.y+1.6,b.z)
    add(new T.CylinderGeometry(r*.82,r*.82,.35,14),0x8a4a3c,b.x,b.y+1.75,b.z);add(new T.CylinderGeometry(r*.2,r*.26,.8,8),0x463b49,b.x,b.y+1.6+r*.8,b.z)
    add(new T.BoxGeometry(1.6,2.2,1),0x463b49,b.x,b.y+1.1,b.z+r*.86);add(new T.BoxGeometry(1,1.4,.3),0xffd070,b.x,b.y+1,b.z+r*.86+.45);continue}
   if(kind===2){ // a flat-roofed block in red stone with a roof unit and a strip of lit windows
    const w=r*1.5,d=r*1.25,h=3.4+rr()*2.4,st=rr()>.5?0xc98a6c:0xb9785c
    add(new T.BoxGeometry(w,h,d),st,b.x,b.y+h/2,b.z);add(new T.BoxGeometry(w+.5,.4,d+.5),0x8a4a3c,b.x,b.y+h+.2,b.z)
    add(new T.BoxGeometry(w*.35,1.1,d*.4),0xa5644e,b.x-w*.18,b.y+h+.95,b.z);add(new T.BoxGeometry(w*.7,.5,.2),0xffd070,b.x,b.y+h*.6,b.z+d/2+.06)
    add(new T.BoxGeometry(w*.5,h*.45,d*.5),st,b.x+w*.62,b.y+h*.22,b.z+d*.2);continue}
   const wall=kind===3,h=wall?15+r*1.1:5+r*.5,w=r*(wall?.98:.84),off=w*(rr()-.5)*.3,y=b.y-1.5
   const rows=[[-3,w*1.06,w*1.08,.69],[y+h*.2,w*1.0,w*1.02,.86],[y+h*.38,w*.9,w*.94,1.05,off*.3]]
   for(const [h1,k,col] of [[.46,.86,.83],[.58,.8,.99],[.66,.78,1.15],[.74,.7,.71],[.78,.68,1.06],[.94,.6,1],[1,.52,1.48]])rows.push([y+h*h1,(wall?.5+k*.5:k)*w,(wall?.5+k*.5:k+.05)*w,col,off])
   list.push(slab(rows,b.x,b.z,C(wall?(rr()>.5?0x8a3a2c:0xa04a32):rr()>.5?0x984633:0xb85838),11))}
  for(const [sx,sy] of COVER){const b=FW(sx,sy),w=1.9+rr()*.9,h=2+rr()*1.3
   if(colony){add(new T.BoxGeometry(w*1.3,h*.8,w*1.3),rr()>.5?0x6b5a66:0x8a6a5c,b.x,b.y+h*.4,b.z);add(new T.BoxGeometry(w*1.36,.2,w*1.36),0xd9b79a,b.x,b.y+h*.8,b.z);continue}
   list.push(slab([[b.y-.6,w*1.2,w*1.25,.6],[b.y+h*.5,w,w*1.05,.95],[b.y+h*.85,w*.75,w*.8,1.2,.2],[b.y+h,w*.5,w*.55,1.4,.3]],b.x,b.z,C(rr()>.5?0x8a3c30:0xa54e34),7))}
  for(let i=0;i<64;i++){const a=i/64*6.283+rr()*.05,w=14+rr()*24,h=12+rr()*34,k=.3+.5*rr(),x=cos(a)*(150+rr()*60),z=sin(a)*(185+rr()*70)
   list.push(slab([[-6,w*1.4,w*1.3,.52],[h*.32,w,w,.78],[h*.44,w*.8,w*.84,1],[h*.52,w*k,w*.67,.87],[h*.91,w*k*.9,w*.62,1.14],[h,w*k*.83,w*.54,1.15]],x,z,C(i%2?0x884036:0xa54d37),12))}
  {const bs=BASES[1],b=FW(bs.x,bs.y)
   for(let i=0;i<5;i++){const w=11-i*1.9,y=b.y+i*1.7+.85;add(new T.BoxGeometry(w,1.8,w),i%2?0x7a3a3a:0x5a2c33,b.x,y,b.z);add(new T.BoxGeometry(w+.4,.25,w+.4),0x463b49,b.x,y+.9,b.z)}
   add(new T.CylinderGeometry(.12,.3,8,6),0x463b49,b.x,b.y+12.5,b.z);add(new T.CylinderGeometry(.9,1.2,1.6,8),0xff5a4a,b.x,b.y+9.3,b.z)}
  for(let i=0;i<=14;i++)for(const s of [-1,1]){const b=FW(-F.W/2+i*F.W/14,s*(F.H/2+3));add(new T.CylinderGeometry(.5,.8,2,6),0x463b49,b.x,b.y+1,b.z);add(new T.CylinderGeometry(.4,.4,1.6,6),i%2?0xf4dab2:0xb33120,b.x,b.y+2.8,b.z)}
  rock=new T.Mesh(mergeGeometries(list),paper.rock);rock.name='Front_rock';rock.layers.enable(1);world.add(rock)
  };buildField()
 })()
 // --- instanced Meks
 const parts=[],tone=new T.InstancedBufferAttribute(new Float32Array(MAXU*4),4);tone.setUsage(T.DynamicDrawUsage)
 const mat=paper.paint();let tables=null,turretPos=V(),trunPos=V()
 const men=createMarines(world,mat,manBuffer)
 for(const p of lod.parts){
  const g=new T.BufferGeometry(),col=b64(p.col),cf=new Float32Array(col.length);for(let i=0;i<col.length;i++)cf[i]=col[i]/255
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(b64(p.pos).buffer),3));g.setAttribute('color',new T.BufferAttribute(cf,3));g.computeVertexNormals();g.setAttribute('tone',tone)
  const m=new T.InstancedMesh(g,mat,MAXU);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.layers.enable(1);m.count=0;m.name=p.name;world.add(m);parts.push({name:p.name,m,i:parts.length})
 }
 new GLTFLoader().parse(glbBuffer,'',g=>{
  const r=refs(g.scene);turretPos.copy(r.Turret.position);trunPos.copy(r.Trunnion.position)
  const snap=(ph,w)=>{pose(r,ph,w,0,0,0);g.scene.updateMatrixWorld(true);const o={};for(const p of parts)o[p.name]=r[p.name].matrixWorld.clone();return o}
  tables={walk:Array.from({length:NPH},(_,i)=>snap(i/NPH,1)),idle:snap(0,0)};onReady&&onReady(api)})
 const tracerG=new T.BoxGeometry(1,1,1),tracers=new T.InstancedMesh(tracerG,new T.MeshBasicMaterial({color:0xffffff}),500);tracers.frustumCulled=false;tracers.count=0;world.add(tracers)
 const sparks=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending}),400);sparks.frustumCulled=false;sparks.count=0;world.add(sparks)
 const ringG=new T.RingGeometry(.87,1,20).rotateX(-PI/2),rings=new T.InstancedMesh(ringG,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.6,depthWrite:false}),MAXU);rings.frustumCulled=false;rings.count=0;world.add(rings)
 const sparkList=[],boomList=[],col=new T.Color(),M=new T.Matrix4(),M2=new T.Matrix4(),M3=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),S=V(),P=V(),D=V(),Zup=V(0,0,1)
 const frustum=new T.Frustum(),sphere=new T.Sphere()
 function events(list,t,sel){
  for(const e of list){
   if(e.type==='fire'){if(sparkList.length<380)sparkList.push({t,life:.11,p:FW(e.x,e.y,6.7*F.MEK*e.k),k:1.5*e.k,c:0xffc060})}
   else if(e.type==='impact'){if(sparkList.length<380)sparkList.push({t,life:.3,p:FW(e.x,e.y,e.base?5:2),k:(e.splash?e.splash*.9:1.6)*(e.hit===false?.6:1),c:e.hit===false?0xd08a5a:0xff8030})}
   else if(e.type==='death'){boomList.push({t,p:FW(e.x,e.y,3*F.MEK*e.k*2),k:1.3*e.k,seed:e.id});if(boomList.length>9)boomList.shift()
    const d=hypot(e.x-look.x,e.y-look.y);shake+=.5*e.k*sat(1-d/look.d)}
  }
 }
 function basis(){return portrait?{back:V(0,0,1),pitch:.92}:{back:V(1,0,0),pitch:.9}}
 function frame(s,t,dt,alpha,sel){
  const b=basis(),c=FW(look.x,look.y)
  shake=min(1.2,shake)*exp(-dt*6);const j=shake*look.d*.004
  cam.position.copy(c).addScaledVector(b.back,cos(b.pitch)*look.d);cam.position.y+=sin(b.pitch)*look.d;cam.position.x+=j*sin(t*169);cam.position.y+=j*sin(t*92)
  cam.lookAt(c);cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert()
  frustum.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  F3.begin()
  let n=0,nr=0;const ta=tone.array;men.begin()
  if(tables)for(const u of s.units){
   const Ty=TYPES[u.type],sc=F.MEK*Ty.scale
   const x=u.px+(u.x-u.px)*alpha,y=u.py+(u.y-u.py)*alpha;P.copy(FW(x,y))
   sphere.center.copy(P);sphere.center.y+=4*sc;sphere.radius=7*sc;if(!frustum.intersectsSphere(sphere)||n>=MAXU)continue
   const fall=u.alive?0:sat(u.dead/1.1),sink=0
   if(u.type==='marine'){
    // a marine faces what he is shooting at, kneels in cover or when holding under fire, and runs on his own cycle
    const co=s.cohorts[u.c],moving=u.alive&&u.walk>.3,face=moving||u.target===-1?u.h:u.turret
    if(u.alive){E.set(0,face+PI,0,'YXZ');Q.setFromEuler(E)}
    else{ // thrown by what killed him: a low-gravity arc, tumbling if it was a blast, then he lies where he lands
     const h1=hash(u.id*7.3),h2=hash(u.id*3.1+5),vy=(2.5+4*h1)*min(u.kp,1.8),tl=max(.5,2*vy/GRAV),k=sat(u.dead/tl),tt=k*tl,dist=(1.5+4.5*h2)*u.kp*k
     P.copy(FW(x+u.kx*dist,y+u.ky*dist));P.y+=vy*tt-.5*GRAV*tt*tt+.3*k
     E.set(-(1.45*k+(u.kp>1.5?6.283*(1+floor(h1*2))*k:0)),atan2(u.ky,u.kx)+PI+(h2-.5),0,'YXZ');Q.setFromEuler(E)
     if(u.kp>1.5)F3.blob(FW(x,y,.14),1.6,1.6,.45)}
    S.setScalar(1);M.compose(P,Q,S)
    const fr=!u.alive?IDLE:moving?RUN+((floor(u.phase*NRUN)%NRUN)+NRUN)%NRUN:(u.cover||co.order==='hold'&&u.target!==-1)?CROUCH:IDLE
    const tn=u.alive?TONE[u.team]:[.2,.17,.19];men.put(M,fr,tn[0],tn[1],tn[2],u.alive?sat(1-u.flash*5)*.9:0)
    if(u.alive){const picked=sel.has(u.c),rs=Ty.r*(picked?1.45:1.15);P.copy(FW(x,y,.12));S.set(rs,1,rs);M3.compose(P,Q.identity(),S);rings.setMatrixAt(nr,M3);rings.setColorAt(nr,col.setHex(picked?0xfff0d2:TEAMC[u.team]));nr++}
    continue}
   const dead=!u.alive;if(dead){E.set(0,u.h+PI,0,'YXZ');Q.setFromEuler(E);S.setScalar(sc);MU.compose(P,Q,S);ground=P.y}
   E.set(-fall*.5,u.h+PI,fall*(u.id%2?1.25:-1.25),'YXZ');Q.setFromEuler(E);P.y-=fall*1.2*sc+sink*5*sc;S.setScalar(sc)
   M.compose(P,Q,S)
   const tb=u.alive&&u.walk>.3?tables.walk[((floor(u.phase*NPH)%NPH)+NPH)%NPH]:tables.idle
   const kick=u.kick<.85?min(1,u.kick*21)*exp(-u.kick*5.9):0
   M2.multiplyMatrices(dead?MU:M,tb.Carapace);M3.makeRotationY(wrap(u.turret-u.h)).setPosition(turretPos);M2.multiply(M3)
   if(dead)blow(M2,u,99,sc)
   for(const p of parts){
    const a=p.m.instanceMatrix.array
    if(p.name==='Turret')M2.toArray(a,n*16)
    else if(p.name==='Trunnion'){M3.makeTranslation(trunPos.x,trunPos.y,trunPos.z);M3.premultiply(M2);M3.toArray(a,n*16)}
    else if(p.name==='Recoil'){M3.makeTranslation(trunPos.x,trunPos.y,trunPos.z-.52*kick);M3.premultiply(M2);M3.toArray(a,n*16)}
    else if(dead&&p.name!=='Hips'&&p.name!=='Carapace'){M3.multiplyMatrices(MU,tb[p.name]);blow(M3,u,p.i,sc);M3.toArray(a,n*16)}
    else{M3.multiplyMatrices(M,tb[p.name]);M3.toArray(a,n*16)}
   }
   const tn=u.alive?TONE[u.team]:[.2,.17,.19];ta[n*4]=tn[0];ta[n*4+1]=tn[1];ta[n*4+2]=tn[2];ta[n*4+3]=u.alive?sat(1-u.flash*5)*.9:0
   n++
   if(dead){ // the wreck burns, then smoulders for the rest of the battle
    const w=FW(x,y,1.6*sc),burn=1-sat((u.dead-28)/16),id=u.id;F3.blob(FW(x,y,.15),4.2*sc,4.2*sc,.55*sat(u.dead))
    if(burn>0){F3.halo(FW(x,y,2.4*sc),5*sc*burn*(.85+.15*sin(t*13+id)))
     for(let j=0;j<3;j++){const fl=(.8+.35*sin(t*(8+j*2.3)+id+j*2))*sc*burn,q=w.clone();q.x+=sin(t*5+j*2.1+id)*.7*sc+(j-1)*1.1*sc;q.y+=fl*.9+j*.4*sc;F3.fx(F3.ball,[0xff7a1a,0xffc23a,0xff4a12][j],q,fl*.8,fl*1.7,fl*.8,null,1,t*2+j)}}
    for(let j=0;j<3;j++){const ph=(t*.3+j/3+id*.137)%1,q=w.clone();q.y+=(1+ph*9)*sc;q.x+=ph*3.2*sc;q.z+=ph*1.1*sc;const z=(.9+ph*2.1)*sc*(.75+.25*burn);F3.fx(F3.ball,j%2?0x332a39:0x4e3941,q,z,z,z,null,(.3+.25*burn)*(1-ph)*sat(u.dead*.7),ph*2+j)}
   }
   if(u.alive){const picked=sel.has(u.c),rs=Ty.r*(picked?1.45:1.15);P.copy(FW(x,y,.12));S.set(rs,1,rs);M3.compose(P,Q.identity(),S);rings.setMatrixAt(nr,M3);rings.setColorAt(nr,col.setHex(picked?0xfff0d2:TEAMC[u.team]));nr++}
  }
  for(const p of parts){p.m.count=n;p.m.instanceMatrix.needsUpdate=true}
  men.end()
  tone.needsUpdate=true;rings.count=nr;rings.instanceMatrix.needsUpdate=true;if(rings.instanceColor)rings.instanceColor.needsUpdate=true
  // shells in flight
  let k=0
  for(const sh of s.shots){if(k>=500)break
   const u=min(1,(sh.t+alpha*F.DT)/sh.T),h0=sh.by<0?9.5:6.7*F.MEK*sh.k,arc=(sh.splash||sh.high)?min(14,sh.T*16):min(3,sh.T*3)
   const a=FW(sh.x0,sh.y0,h0),b2=FW(sh.x1,sh.y1,sh.to===-2?4.5:2.2*sh.k)
   P.lerpVectors(a,b2,u);P.y+=arc*4*u*(1-u);D.subVectors(b2,a);D.y+=arc*4*(1-2*u);D.normalize()
   Q.setFromUnitVectors(Zup,D);const w=.13*sh.k+(sh.splash?.16:0);S.set(w,w,2.2*sh.k+.8);M3.compose(P,Q,S);tracers.setMatrixAt(k,M3);tracers.setColorAt(k,col.setHex(sh.team?0xff5a2a:0xffd070));k++}
  tracers.count=k;tracers.instanceMatrix.needsUpdate=true;if(tracers.instanceColor)tracers.instanceColor.needsUpdate=true
  k=0
  for(let i=sparkList.length-1;i>=0;i--){const e=sparkList[i],a=(t-e.t)/e.life;if(a>1){sparkList.splice(i,1);continue}
   const r=e.k*(.6+a*1.2)*(1-a*.5);S.setScalar(r);E.set(a*3,e.t*7,0);Q.setFromEuler(E);M3.compose(e.p,Q,S);sparks.setMatrixAt(k,M3);sparks.setColorAt(k,col.setHex(e.c).multiplyScalar(1-a*.7));k++}
  sparks.count=k;sparks.instanceMatrix.needsUpdate=true;if(sparks.instanceColor)sparks.instanceColor.needsUpdate=true
  for(const e of boomList)F3.explode(e.p,t-e.t,e.k*1.6,true,e.seed)
  // orders of the selected cohorts
  for(const c of s.cohorts){if(!sel.has(c.id)||!c.alive)continue
   if(!c.arrived){const g=FW(c.gx,c.gy,.2),r=5+sin(t*5)*.6;F3.fx(F3.ring,0xfff0d2,g,r,1,r,null,.9)
    let ax=c.x,ay=c.y;for(const [px,py] of c.path){const d=hypot(px-ax,py-ay),m=max(1,floor(d/9));for(let i=1;i<=m;i++)F3.fx(F3.disc,0xfff0d2,FW(ax+(px-ax)*i/m,ay+(py-ay)*i/m,.2),.9,1,.9,null,.55);ax=px;ay=py}}
  }
  {const bs=s.bases[1],g=FW(bs.x,bs.y,.25);F3.fx(F3.ring,TEAMC[1],g,F.BASE_R+3,1,F.BASE_R+3,null,.35)
   if(bs.hp<bs.maxHp*.6&&bs.hp>0)F3.dust(FW(bs.x,bs.y,8),(t*.7)%1.2,floor(t*.7),3,1.2)
   if(bs.hp<=0)F3.explode(FW(bs.x,bs.y,6),(t%2.5),4,true,floor(t/2.5))}
  // the line the defender must stay behind, shown while a defence is being set
  if(api.zone)for(let y=-F.H/2+2;y<=F.H/2-2;y+=4)F3.fx(F3.disc,0xfff0d2,FW(F.ZONE-4,y,.2),.7,1,.7,null,.6)
  F3.end()
  // a long way from a small thing: focus on the point looked at, and let near and far go soft
  paper.env.dof.value.set(look.d,api.lens?.034:0)
  paper.frame(c,false,max(46,min(210,look.d*.62)))
 }
 function resize(){
  const w0=innerWidth,h0=innerHeight,ratio=min(devicePixelRatio||1,1.66,Math.sqrt(1936000*quality/(w0*h0))),w=floor(w0*ratio),h=floor(h0*ratio)
  renderer.setSize(w,h,false);renderer.domElement.style.width='100%';renderer.domElement.style.height='100%'
  paper.size(w,h);cam.aspect=w/h;portrait=w0<h0;cam.fov=portrait?44:36;cam.updateProjectionMatrix()
 }
 const ray=new T.Raycaster(),plane=new T.Plane(V(0,1,0),0),hitP=V()
 const api={frame,events,resize,look,zone:false,lens:true,men,setLayout(){buildField()},get portrait(){return portrait},
  screen(x,y,h){const q=FW(x,y,h).project(cam);return [(q.x*.5+.5)*innerWidth,(.5-.5*q.y)*innerHeight,q.z<1&&abs(q.x)<1.1&&abs(q.y)<1.1]},
  pick(px,py){ray.setFromCamera({x:px/innerWidth*2-1,y:1-py/innerHeight*2},cam);return ray.ray.intersectPlane(plane,hitP)?[-hitP.z,-hitP.x]:null},
  // world metres per screen pixel at the look point, along screen x and screen y
  scale(){const m=2*look.d*Math.tan(cam.fov*PI/360)/innerHeight;return [m,m/sin(basis().pitch)]},
  clamp(){look.x=max(-F.W/2-6,min(F.W/2+6,look.x));look.y=max(-F.H/2-6,min(F.H/2+6,look.y));look.d=max(34,min(portrait?260:170,look.d))}}
 return api
}
