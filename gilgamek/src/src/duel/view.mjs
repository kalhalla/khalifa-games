// Mars Wars view: cliffs and sand, marines as instances, Mars Fleet vehicles as one skinned mesh each, effects and the lens.
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {slab} from '../world.mjs'
import {ink} from '../ink.mjs'
import {createFx} from '../fx.mjs'
import {F,TYPES,MESAS,COVER,BASES,LAYOUTS,layout} from './sim.mjs'
import {AURA_R} from './fleet.mjs'
import {buildTerrain,groundAt,clearance} from './terrain.mjs'
import {createMarines,NRUN,IDLE,CROUCH,AIM,RUN} from './marine.mjs'
import {openFleet,createVehicles} from './vehicles.mjs'
const {sin,cos,atan2,min,max,abs,exp,hypot,PI,floor,sqrt}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),sat=x=>min(1,max(x,0)),wrap=a=>atan2(sin(a),cos(a))
export const fground=groundAt
export const FW=(x,y,h=0)=>V(-y,groundAt(-y,-x)+h,-x)
const MAXU=320,TONE=[[.07,.62,.54],[.92,.1,.05]],BURNT=[.17,.14,.14],WHITE=[1,1,1],AURAC={shield:0x8fd8ff,jam:0xc79bff,spot:0xffe28a,repair:0x9dffa8},TEAMC=[0x7fe0cf,0xff5a4a]
// height a flyer keeps, clearing the rock under it
const airH=(T0,x,y)=>T0.air?max(T0.air,clearance(x,y)+1.5):0
// where a unit's shot leaves it and where it is hit
const gunH=u=>{const Ty=TYPES[u.type];return Ty.marine?2:airH(Ty,u.x,u.y)+(Ty.air?2.6:Ty.h*.58)},bodyH=u=>{const Ty=TYPES[u.type];return Ty.marine?1.6:airH(Ty,u.x,u.y)+(Ty.air?3:Ty.h*.42)}
let seedR=4411;const rr=()=>((seedR=Math.imul(1664525,seedR)+1013904223>>>0)/4294967296)

export function createView(fleetPack,fleetBuffer,poses,onReady){
 const renderer=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:location.search.includes('capture')})
 document.body.prepend(renderer.domElement)
 const world=new T.Scene(),cam=new T.PerspectiveCamera(40,1,1,1200);let rock=null,ground0=null,buildField=null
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
 const F3=createFx(world,fground),sandMat=paper.paint(3)
 let portrait=false,quality=1,shake=0
 const look={x:0,y:0,d:150}
 // --- land
 ;(()=>{
  const C=c=>new T.Color(c)
  buildField=()=>{
  if(rock){world.remove(rock);rock.geometry.dispose()}if(ground0){world.remove(ground0);ground0.geometry.dispose()}
  seedR=4411+layout()*97;ground0=buildTerrain(sandMat,LAYOUTS[layout()].name);world.add(ground0)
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
  }
  for(const [sx,sy] of COVER){const b=FW(sx,sy),w=1.45+rr()*.75,h=1.9+rr()*1.1
   if(colony){add(new T.BoxGeometry(w*1.3,h*.8,w*1.3),rr()>.5?0x6b5a66:0x8a6a5c,b.x,b.y+h*.4,b.z);add(new T.BoxGeometry(w*1.36,.2,w*1.36),0xd9b79a,b.x,b.y+h*.8,b.z);continue}
   // a boulder split into two or three leaning blocks, with chips round it
   const hue=rr()>.5?0x8f5433:0xa06a45,big=1+rr()*.35
   list.push(slab([[b.y-.6,w*1.25*big,w*1.1,.62],[b.y+h*.45,w*1.02*big,w,.92],[b.y+h*.9,w*.86*big,w*.8,1.1,.22],[b.y+h*1.12,w*.5*big,w*.45,1.4,.4]],b.x,b.z,C(hue),6))
   {const a=rr()*6.283,q=.5+rr()*.25;list.push(slab([[b.y-.5,w*q*1.2,w*q,.62],[b.y+h*q*.6,w*q,w*q*.9,1],[b.y+h*q*1.1,w*q*.5,w*q*.6,1.3,.2]],b.x+cos(a)*w*1.25,b.z+sin(a)*w*1.25,C(hue),5))}
   for(let i=0;i<4;i++){const a=rr()*6.283,d=w*(1.4+rr()*1.1),q=.18+rr()*.3;list.push(slab([[b.y-.2,q*1.2,q,.7],[b.y+q*.9,q*.7,q*.8,1.2]],b.x+cos(a)*d,b.z+sin(a)*d,C(hue),5))}}
  // fallen stone gathered along the foot of the cliffs
  for(const [mx,my,r,kind] of MESAS){if(kind===1||kind===2)continue
   for(let i=0;i<9;i++){const a=rr()*6.283,d=r+1.2+rr()*3.4,x=mx+cos(a)*d,y=my+sin(a)*d;if(abs(x)>F.W/2+6||abs(y)>F.H/2+5||MESAS.some(([a1,b1,r1])=>hypot(x-a1,y-b1)<r1+.6))continue
    const b=FW(x,y),w=.35+rr()*rr()*1.5,h=w*(.8+rr()*.7);list.push(slab([[b.y-.4,w*1.15,w*1.1,.7],[b.y+h*.55,w,w*.95,1],[b.y+h,w*.55,w*.6,1.25]],b.x,b.z,C(rr()>.4?0xb8693a:0xd59a68),6))}}
  {const bs=BASES[1],b=FW(bs.x,bs.y)
   for(let i=0;i<5;i++){const w=11-i*1.9,y=b.y+i*1.7+.85;add(new T.BoxGeometry(w,1.8,w),i%2?0x8c4a38:0x6b3733,b.x,y,b.z);add(new T.BoxGeometry(w+.4,.25,w+.4),0x463b49,b.x,y+.9,b.z)}
   add(new T.CylinderGeometry(.12,.3,8,6),0x463b49,b.x,b.y+12.5,b.z);add(new T.CylinderGeometry(.9,1.2,1.6,8),0xff5a4a,b.x,b.y+9.3,b.z)}
  for(let i=0;i<=14;i++)for(const s of [-1,1]){const b=FW(-F.W/2+i*F.W/14,s*(F.H/2+3));add(new T.CylinderGeometry(.5,.8,2,6),0x463b49,b.x,b.y+1,b.z);add(new T.CylinderGeometry(.4,.4,1.6,6),i%2?0xf4dab2:0xb33120,b.x,b.y+2.8,b.z)}
  rock=new T.Mesh(mergeGeometries(list),paper.rock);rock.name='Front_rock';rock.layers.enable(1);world.add(rock)
  };buildField()
 })()
 // --- the forces
 const mat=paper.paint(),men=createMarines(world,mat,poses),fleet=openFleet(fleetPack,fleetBuffer),cars=createVehicles(world,paper,fleet)
 const tracerG=new T.BoxGeometry(1,1,1),tracers=new T.InstancedMesh(tracerG,new T.MeshBasicMaterial({color:0xffffff}),500);tracers.frustumCulled=false;tracers.count=0;world.add(tracers)
 const sparks=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending}),400);sparks.frustumCulled=false;sparks.count=0;world.add(sparks)
 const ringG=new T.RingGeometry(.87,1,20).rotateX(-PI/2),rings=new T.InstancedMesh(ringG,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.5,depthWrite:false}),MAXU);rings.frustumCulled=false;rings.count=0;world.add(rings)
 const sparkList=[],boomList=[],col=new T.Color(),M=new T.Matrix4(),M2=new T.Matrix4(),M3=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),S=V(),P=V(),D=V(),Zup=V(0,0,1)
 const frustum=new T.Frustum(),sphere=new T.Sphere()
 let now=null
 const muzzle=e=>{const u=e.id!=null&&now?now.units[e.id]:null;if(!u)return FW(e.x,e.y,9.5);const Ty=TYPES[u.type],f=Ty.marine?1.3:Ty.r*1.35;return FW(e.x,e.y,0).setY(groundAt(-e.y,-e.x)+gunH(u)).add(V(-sin(u.turret)*f,0,-cos(u.turret)*f))}
 function events(list,t,sel,s){
  if(s)now=s
  for(const e of list){
   if(e.type==='fire'){if(sparkList.length<380)sparkList.push({t,life:.11,p:muzzle(e),k:.35+1.35*e.k*(e.tool==='heavy'||e.tool==='rocket'?1.35:e.tool==='burst'?.6:1),c:e.tool==='rail'?0x9fe8ff:0xffc060})}
   else if(e.type==='impact'){if(sparkList.length<380)sparkList.push({t,life:.3,p:FW(e.x,e.y,e.base?5:2),k:(e.splash?e.splash*.9:1.6)*(e.hit===false?.6:1),c:e.hit===false?0xd08a5a:0xff8030})}
   else if(e.type==='death'){boomList.push({t,p:now?FW(e.x,e.y,bodyH(now.units[e.id])):FW(e.x,e.y,3),k:TYPES[now?.units[e.id].type]?.marine?.34:.7+.75*e.k,seed:e.id});if(boomList.length>9)boomList.shift()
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
  now=s;let nr=0;men.begin();cars.begin()
  const ringOn=(u,x,y,r)=>{const picked=sel.has(u.c),rs=r*(picked?1.45:1.15);if(nr>=MAXU)return;P.copy(FW(x,y,.14));S.set(rs,1,rs);M3.compose(P,Q.identity(),S);rings.setMatrixAt(nr,M3);rings.setColorAt(nr,col.setHex(picked?0xfff0d2:TEAMC[u.team]));nr++}
  for(const u of s.units){
   const Ty=TYPES[u.type],x=u.px+(u.x-u.px)*alpha,y=u.py+(u.y-u.py)*alpha;P.copy(FW(x,y))
   const hi=airH(Ty,x,y);sphere.center.copy(P);sphere.center.y+=hi+2;sphere.radius=Ty.marine?6:14;if(!frustum.intersectsSphere(sphere))continue
   if(Ty.marine){
    // a marine faces what he is shooting at, kneels in cover or when holding under fire, shoulders his rifle to shoot, and runs on his own cycle
    const co=s.cohorts[u.c],moving=u.alive&&u.walk>.3,face=moving||u.target===-1?u.h:u.turret
    if(u.alive){E.set(0,face+PI,0,'YXZ');Q.setFromEuler(E)}
    else{ // thrown by what killed him: a low-gravity arc, tumbling if it was a blast, then he lies where he lands
     const h1=hash(u.id*7.3),h2=hash(u.id*3.1+5),vy=(2.5+4*h1)*min(u.kp,1.8),tl=max(.5,2*vy/GRAV),k=sat(u.dead/tl),tt=k*tl,dist=(1.5+4.5*h2)*u.kp*k
     P.copy(FW(x+u.kx*dist,y+u.ky*dist));P.y+=vy*tt-.5*GRAV*tt*tt+.45*k
     E.set(-(1.45*k+(u.kp>1.5?6.283*(1+floor(h1*2))*k:0)),atan2(u.ky,u.kx)+PI+(h2-.5),0,'YXZ');Q.setFromEuler(E)
     if(u.kp>1.5)F3.blob(FW(x,y,.14),1.6,1.6,.45)}
    S.setScalar(1);M.compose(P,Q,S)
    const fr=!u.alive?IDLE:moving?RUN+((floor(u.phase*NRUN)%NRUN)+NRUN)%NRUN:(u.cover||co.order==='hold'&&u.target!==-1&&u.id%3)?CROUCH:u.target!==-1?AIM:IDLE
    const tn=u.alive?TONE[u.team]:BURNT;men.put(M,fr,tn[0],tn[1],tn[2],u.alive?sat(1-u.flash*5)*.9:0)
    if(u.alive)ringOn(u,x,y,Ty.r)
    continue}
   const dead=!u.alive,sc=Ty.scale,walker=Ty.type==='Meks',drop=dead&&Ty.air?sat(u.dead/1.3)**2:0
   ground=P.y;P.y+=hi*(1-drop)+(Ty.air&&!dead?.35*sin(t*1.7+u.id):0)
   if(dead){const f=sat(u.dead/(Ty.air?1.3:1.1));E.set(walker?-f*.5:Ty.air?f*.35:0,u.h,walker?f*(u.id%2?1.3:-1.3):f*(hash(u.id)-.5)*.5,'YXZ');P.y-=walker?0:f*.25}else E.set(0,u.h,0,'YXZ')
   Q.setFromEuler(E);S.setScalar(1);M.compose(P,Q,S)
   const tool=Ty.tool,act=u.kick<min(1.38,Ty.fire)?u.kick/1.38:-1,moving=!dead&&(Ty.air>0||u.walk>.25)
   cars.put(Ty.i,u.team,M,{moving,phase:Ty.air?t/1.12+u.id*.31:u.phase,action:dead?-1:act,yaw:Ty.air?0:wrap(u.turret-u.h),tone:dead?[.16,.14,.15]:WHITE,flash:dead?0:sat(1-u.flash*6)*.75,place:dead?(k,m)=>{if(k>0)blow(m,u,k,.55+.4*sc)}:null})
   if(dead){ // the wreck burns, then smoulders for the rest of the battle
    const w=FW(x,y,.8+.6*sc),burn=(1-sat((u.dead-28)/16))*sat((u.dead-(Ty.air?1:0))*3),id=u.id,z0=min(1.15,.45+.55*sc);F3.blob(FW(x,y,.15),4.4*z0,4.4*z0,.55*sat(u.dead))
    if(burn>0){F3.halo(FW(x,y,2.4*z0),5*z0*burn*(.85+.15*sin(t*13+id)))
     for(let j=0;j<3;j++){const fl=(.8+.35*sin(t*(8+j*2.3)+id+j*2))*z0*burn,q=w.clone();q.x+=sin(t*5+j*2.1+id)*.7*z0+(j-1)*1.1*z0;q.y+=fl*.9+j*.4*z0;F3.fx(F3.ball,[0xff7a1a,0xffc23a,0xff4a12][j],q,fl*.8,fl*1.7,fl*.8,null,1,t*2+j)}}
    for(let j=0;j<3;j++){const ph=(t*.3+j/3+id*.137)%1,q=w.clone();q.y+=(1+ph*9)*z0;q.x+=ph*3.2*z0;q.z+=ph*1.1*z0;const z=(.9+ph*2.1)*z0*(.75+.25*burn);F3.fx(F3.ball,j%2?0x332a39:0x4e3941,q,z,z,z,null,(.3+.25*burn)*(1-ph)*sat(u.dead*.7),ph*2+j)}
    continue}
   const top=P.y+Ty.h+1.4;ringOn(u,x,y,Ty.r)
   if(Ty.air)F3.blob(FW(x,y,.12),Ty.r*.8,Ty.r*.8,.3)
   // support vehicles show their reach when their squad is picked
   if(Ty.aura&&sel.has(u.c))for(let j=0;j<20;j++){const a=j*.31416+t*.25,q=.32+.1*sin(t*3+j);F3.fx(F3.disc,AURAC[Ty.aura],FW(x+cos(a)*AURA_R,y+sin(a)*AURA_R,.25),q,1,q,null,.85)}
   if(u.mark>s.time)F3.fx(F3.poly,0xffe04a,FW(x,y,0).setY(top),.7,1,.7,null,1,t*3)
   if(!Ty.air&&u.walk>.4&&(floor(t*5)+u.id)%2===0)F3.dust(FW(x-cos(u.h)*Ty.r,y-sin(u.h)*Ty.r,.3),(t*1.3+u.id*.37)%1,u.id,.35+.3*sc,1)
  }
  men.end();cars.end()
  rings.count=nr;rings.instanceMatrix.needsUpdate=true;if(rings.instanceColor)rings.instanceColor.needsUpdate=true
  // shells in flight
  let k=0
  for(const sh of s.shots){if(k>=500)break
   const u=min(1,(sh.t+alpha*F.DT)/sh.T),by=sh.by<0?null:s.units[sh.by],to=sh.to>=0?s.units[sh.to]:null,h0=by?gunH(by):9.5,arc=sh.lob?min(20,4+sh.T*15):(sh.splash||sh.high)?min(9,sh.T*12):sh.tool==='rail'?0:min(2,sh.T*2)
   const a=FW(sh.x0,sh.y0,h0),b2=FW(sh.x1,sh.y1,sh.to===-2?4.5:to?(sh.hit?bodyH(to):TYPES[to.type].air?bodyH(to)+1.5:.4):1)
   P.lerpVectors(a,b2,u);P.y+=arc*4*u*(1-u);D.subVectors(b2,a);D.y+=arc*4*(1-2*u);D.normalize()
   Q.setFromUnitVectors(Zup,D);const w=.07+.1*sh.k+(sh.splash?.14:0);S.set(w,w,sh.tool==='rail'?9:1.7*sh.k+.9);M3.compose(P,Q,S);tracers.setMatrixAt(k,M3);tracers.setColorAt(k,col.setHex(sh.tool==='rail'?(sh.team?0xffb0a0:0xb8f4ff):sh.team?0xff5a2a:0xffd070));k++
   if(sh.lob)for(let j=1;j<4;j++){const v2=u-j*.05;if(v2<=0)break;const q=a.clone().lerp(b2,v2);q.y+=arc*4*v2*(1-v2);F3.fx(F3.ball,0xe8d2bb,q,.16+j*.1,.16+j*.1,.16+j*.1,null,.5-j*.12)}}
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
  paper.env.dof.value.set(look.d,api.lens?.017:0)
  paper.frame(c,false,max(46,min(210,look.d*.62)))
 }
 function resize(){
  const w0=innerWidth,h0=innerHeight,ratio=min(devicePixelRatio||1,1.66,Math.sqrt(1936000*quality/(w0*h0))),w=floor(w0*ratio),h=floor(h0*ratio)
  renderer.setSize(w,h,false);renderer.domElement.style.width='100%';renderer.domElement.style.height='100%'
  paper.size(w,h);cam.aspect=w/h;portrait=w0<h0;cam.fov=portrait?44:36;cam.updateProjectionMatrix()
 }
 const ray=new T.Raycaster(),plane=new T.Plane(V(0,1,0),0),hitP=V()
 const api={frame,events,resize,look,info:renderer.info,zone:false,lens:true,get quality(){return quality},set quality(q){quality=q;resize()},men,fleet,setLayout(){buildField()},clearVehicles(){cars.clear()},get portrait(){return portrait},
  headH(c){const Ty=TYPES[c.kind];return Ty.marine?4.5:airH(Ty,c.mx,c.my)+(Ty.air?Ty.h+1:Ty.h+.5)},
  screen(x,y,h){const q=FW(x,y,h).project(cam);return [(q.x*.5+.5)*innerWidth,(.5-.5*q.y)*innerHeight,q.z<1&&abs(q.x)<1.1&&abs(q.y)<1.1]},
  pick(px,py){ray.setFromCamera({x:px/innerWidth*2-1,y:1-py/innerHeight*2},cam);return ray.ray.intersectPlane(plane,hitP)?[-hitP.z,-hitP.x]:null},
  // world metres per screen pixel at the look point, along screen x and screen y
  scale(){const m=2*look.d*Math.tan(cam.fov*PI/360)/innerHeight;return [m,m/sin(basis().pitch)]},
  clamp(){look.x=max(-F.W/2-6,min(F.W/2+6,look.x));look.y=max(-F.H/2-6,min(F.H/2+6,look.y));look.d=max(34,min(portrait?260:170,look.d))}}
 setTimeout(()=>onReady&&onReady(api),0)
 return api
}
