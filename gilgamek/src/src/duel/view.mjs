// Mars Wars view: cliffs and sand, marines as instances, Mars Fleet vehicles as one skinned mesh each, effects and the lens.
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {slab} from '../world.mjs'
import {ink} from '../ink.mjs'
import {createFx} from '../fx.mjs'
import {createBoom} from './boom.mjs'
import {F,TYPES,MESAS,COVER,BASES,LAYOUTS,layout} from './sim.mjs'
import {AURA_R} from './fleet.mjs'
import {buildTerrain,groundAt,clearance} from './terrain.mjs'
import {createKit} from './structures.mjs'
import {paintGround,MARGIN} from './groundmap.mjs'
import {createMarines,NRUN,IDLE,CROUCH,AIM,RUN,PRONE,THROW,DOWN,DRAG} from './marine.mjs'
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
let beaconN=-1,seedR=4411;const rr=()=>((seedR=Math.imul(1664525,seedR)+1013904223>>>0)/4294967296)

export function createView(fleetPack,fleetBuffer,poses,onReady){
 const renderer=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:location.search.includes('capture')})
 document.body.prepend(renderer.domElement)
 const world=new T.Scene(),cam=new T.PerspectiveCamera(40,1,6,900);let rock=null,ground0=null,buildField=null,tiles=[],works=[],fallen=[],paintTex=null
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
 paper.env.haze.value.set(150,.0009);paper.env.clip.value.set(6,900);paper.env.fade.value.set(240,620)
 const F3=createFx(world,fground),sandMat=paper.paint(3),mat=paper.paint(),boom=createBoom(world,fground,paper,F3)
 let portrait=false,quality=1,shake=0,fell=null,mend=null,boomShake=0
 const look={x:0,y:0,d:150}
 // --- land
 ;(()=>{
  const C=c=>new T.Color(c)
  buildField=()=>{
  if(rock){world.remove(rock);rock.geometry.dispose()}if(ground0){world.remove(ground0);ground0.dispose()}
  for(const t of tiles)for(const m of [t.near,t.far,t.rubble])if(m){world.remove(m);m.geometry.dispose()}tiles=[];works=[];fallen=[]
  const L=LAYOUTS[layout()],P=L.place,kit=createKit(311+layout()*7919);seedR=4411+layout()*97
  ground0=buildTerrain(sandMat,P);world.add(ground0)
  // the painted ground
  if(!paintTex){paintTex=new T.CanvasTexture(paintGround(P,L.flip));paintTex.flipY=false;paintTex.premultiplyAlpha=true;paintTex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());sandMat.uniforms.paintMap.value=paintTex;sandMat.uniforms.paintArea.value.set(F.W/2+MARGIN,F.H/2+MARGIN,1,0)}
  else{paintGround(P,L.flip,paintTex.image);paintTex.needsUpdate=true}
  const list=[],plots=new Map()
  const add=(g,col,x,y,z)=>{g=g.toNonIndexed();g.deleteAttribute('uv');const cs=[],k=C(col);for(let i=0;i<g.attributes.position.count;i++)cs.push(k.r,k.g,k.b);g.setAttribute('color',new T.Float32BufferAttribute(cs,3));g.translate(x,y,z);list.push(g)}
  // stand a piece on the field, turned rot degrees from the line to the beacon; pieces are gathered into tiles so far ones can be skipped
  const stand=(g,x,y,rot,h=0,id=-1)=>{const a=rot*PI/180,b=FW(x,y,h),m=new T.Matrix4().makeBasis(V(-sin(a),0,-cos(a)),V(0,1,0),V(cos(a),0,-sin(a))).setPosition(b);const own=id>=0?g.clone():null;g.applyMatrix4(m);const key=floor((x+F.W/2)/58)+':'+floor((y+F.H/2)/54);if(!plots.has(key))plots.set(key,[]);plots.get(key).push({g,id,own,m,pieces:g.userData.pieces||[[0,g.attributes.position.count,0]]})}
  const sg=L.flip?-1:1
  P.build.forEach(([k,x,y,rot],i)=>stand(kit.make(k,i*37+layout()*1009+5),x,y*sg,rot*sg,0,i))
  stand(kit.beacon(),BASES[1].x,0,0)
  // street lamps along the roads
  for(const R of P.roads)for(let i=1;i<R.length;i++){const [ax,ay]=R[i-1],[bx,by]=R[i],d=hypot(bx-ax,by-ay),n=floor(d/24);for(let k=0;k<n;k++){const u=(k+.5)/n,side=k%2?1:-1,x=ax+(bx-ax)*u-(by-ay)/d*5.6*side,y=(ay+(by-ay)*u+(bx-ax)/d*5.6*side)*sg;if(abs(x)<F.W/2&&!MESAS.some(([a,b,r])=>hypot(x-a,y-b)<r+.5)&&hypot(x-BASES[1].x,y)>14)stand(kit.lamp(),x,y,Math.atan2((by-ay)*sg,bx-ax)*180/PI+(side*sg>0?90:-90)+180)}}
  // the monorail: spans between piers, and a train
  if(P.rail){let far=0;for(let i=1;i<P.rail.length;i++){const [ax,ay]=P.rail[i-1],[bx,by]=P.rail[i],d=hypot(bx-ax,by-ay),n=max(1,Math.round(d/18)),rot=Math.atan2((by-ay)*sg,bx-ax)*180/PI;for(let k=0;k<n;k++)stand(kit.rail(d/n),ax+(bx-ax)*k/n,(ay+(by-ay)*k/n)*sg,rot);if(i===2){const u=.45;stand(kit.train(),ax+(bx-ax)*u,(ay+(by-ay)*u)*sg,rot)}}}
  for(const [sx,sy] of COVER){const b=FW(sx,sy),w=1.45+rr()*.75,h=1.9+rr()*1.1
   if(P.build.some(([k,x,y])=>hypot(sx-x,sy-y*sg)<24)&&rr()<.8){stand(kit.prop(),sx,sy,rr()*360);continue}
   // a boulder split into two or three leaning blocks, with chips round it
   const hue=rr()>.5?0x8f5433:0xa06a45,big=1+rr()*.35
   list.push(slab([[b.y-.6,w*1.25*big,w*1.1,.62],[b.y+h*.45,w*1.02*big,w,.92],[b.y+h*.9,w*.86*big,w*.8,1.1,.22],[b.y+h*1.12,w*.5*big,w*.45,1.4,.4]],b.x,b.z,C(hue),6))
   {const a=rr()*6.283,q=.5+rr()*.25;list.push(slab([[b.y-.5,w*q*1.2,w*q,.62],[b.y+h*q*.6,w*q,w*q*.9,1],[b.y+h*q*1.1,w*q*.5,w*q*.6,1.3,.2]],b.x+cos(a)*w*1.25,b.z+sin(a)*w*1.25,C(hue),5))}
   for(let i=0;i<4;i++){const a=rr()*6.283,d=w*(1.4+rr()*1.1),q=.18+rr()*.3;list.push(slab([[b.y-.2,q*1.2,q,.7],[b.y+q*.9,q*.7,q*.8,1.2]],b.x+cos(a)*d,b.z+sin(a)*d,C(hue),5))}}
  // fallen stone gathered along the foot of the cliffs
  for(const [mx,my,r,kind] of MESAS){if(kind)continue
   for(let i=0;i<9;i++){const a=rr()*6.283,d=r+1.2+rr()*3.4,x=mx+cos(a)*d,y=my+sin(a)*d;if(abs(x)>F.W/2+6||abs(y)>F.H/2+5||MESAS.some(([a1,b1,r1])=>hypot(x-a1,y-b1)<r1+.6))continue
    const b=FW(x,y),w=.35+rr()*rr()*1.5,h=w*(.8+rr()*.7);list.push(slab([[b.y-.4,w*1.15,w*1.1,.7],[b.y+h*.55,w,w*.95,1],[b.y+h,w*.55,w*.6,1.25]],b.x,b.z,C(rr()>.4?0xb8693a:0xd59a68),6))}}
  // loose stones scattered on the open sand
  for(let i=0;i<150;i++){const x=(rr()-.5)*F.W*1.05,y=(rr()-.5)*F.H*1.05,w=.18+rr()*rr()*.8;if(P.roads.some(R=>R.some(([a,b])=>hypot(x-a,y-b*sg)<9)))continue;const b=FW(x,y);list.push(slab([[b.y-.2,w*1.2,w,.7],[b.y+w*.8,w*.7,w*.8,1.2]],b.x,b.z,C(rr()>.5?0xb8794e:0x9c6040),5))}
  for(let i=0;i<=24;i++)for(const s of [-1,1]){if(rr()<.45)continue;const b=FW(-F.W/2+(i+(rr()-.5)*.8)*F.W/24,s*(F.H/2+2+rr()*3));add(new T.CylinderGeometry(.5,.8,2,6),0x463b49,b.x,b.y+1,b.z);add(new T.CylinderGeometry(.4,.4,1.6,6),i%2?0xf4dab2:0xb33120,b.x,b.y+2.8,b.z)}
  rock=new T.Mesh(mergeGeometries(list),paper.rock);rock.name='Front_rock';rock.layers.enable(1);world.add(rock)
  // each tile is drawn in full when the camera is near and without its small parts when it is far; shadows always use the simple one
  for(const items of plots.values()){
   const near=new T.Mesh(mergeGeometries(items.map(i=>i.g)),mat);near.name='Works'
   let at=0,af=0;const simple=items.map(i=>{const keep=i.pieces.filter(p=>!p[2]),n=keep.reduce((a,p)=>a+p[1],0),o=new T.BufferGeometry();for(const a of ['position','normal','color']){const src=i.g.attributes[a].array,d=new Float32Array(n*3);let k=0;for(const [f,c] of keep){d.set(src.subarray(f*3,(f+c)*3),k);k+=c*3}o.setAttribute(a,new T.BufferAttribute(d,3))}
    i.n=[at,i.g.attributes.position.count];i.f=[af,n];at+=i.n[1];af+=n;return o})
   const far=new T.Mesh(mergeGeometries(simple),mat);far.name='Works_far';far.layers.set(1);world.add(near,far)
   const tile={near,far,rubble:null,ruins:[]};tiles.push(tile);for(const i of items)if(i.id>=0){const [k]=P.build[i.id];works[i.id]={tile,item:i,ruin:()=>kit.ruin(k,i.id*37+layout()*1009+5)};}
  }
  };buildField()
  // a structure falls: take its triangles out of the tile, throw its parts, and leave the ruin
  fell=(id,t,dir,k)=>{const w=works[id];if(!w||fallen.includes(id))return;fallen.push(id);const {tile,item}=w
   for(const [m,[f,n]] of [[tile.near,item.n],[tile.far,item.f]]){const a=m.geometry.attributes.position;a.array.fill(0,f*3,(f+n)*3);a.needsUpdate=true}
   if(t!=null){item.own.userData=item.g.userData;boom.shatter({geometry:item.own,matrix:item.m,t,dir,k,seed:id})}
   const g=w.ruin().applyMatrix4(item.m);g.userData={};tile.ruins.push(g);if(tile.rubble){world.remove(tile.rubble);tile.rubble.geometry.dispose()}
   tile.rubble=new T.Mesh(mergeGeometries(tile.ruins),mat);tile.rubble.name='Rubble';tile.rubble.layers.enable(1);world.add(tile.rubble)}
  // a new battle on the same ground: stand everything up again
  mend=()=>{for(const id of fallen){const {tile,item}=works[id],src=item.g.attributes.position.array;tile.near.geometry.attributes.position.array.set(src,item.n[0]*3);const far=tile.far.geometry.attributes.position;let k=item.f[0]*3;for(const [f,c,s] of item.pieces)if(!s){far.array.set(src.subarray(f*3,(f+c)*3),k);k+=c*3}
    tile.near.geometry.attributes.position.needsUpdate=far.needsUpdate=true;if(tile.rubble){world.remove(tile.rubble);tile.rubble.geometry.dispose();tile.rubble=null}tile.ruins=[]}fallen=[];boom.clear();boomShake=0}
 })()
 // --- the forces
 const men=createMarines(world,mat,poses,{paper}),fleet=openFleet(fleetPack,fleetBuffer),cars=createVehicles(world,paper,fleet)
 const tracerG=new T.BoxGeometry(1,1,1),tracers=new T.InstancedMesh(tracerG,new T.MeshBasicMaterial({color:0xffffff}),500);tracers.frustumCulled=false;tracers.count=0;world.add(tracers)
 const ringG=new T.RingGeometry(.87,1,20).rotateX(-PI/2),rings=new T.InstancedMesh(ringG,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.5,depthWrite:false}),MAXU);rings.frustumCulled=false;rings.count=0;world.add(rings)
 const col=new T.Color(),M=new T.Matrix4(),M2=new T.Matrix4(),M3=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),S=V(),P=V(),D=V(),Zup=V(0,0,1)
 const frustum=new T.Frustum(),sphere=new T.Sphere()
 // rings, dots and markers: one draw call a shape however many there are
 const marks={};for(const [k,g,n,o] of [['disc',F3.disc,500,.6],['ring',F3.ring,40,.8],['poly',F3.poly,80,1],['ball',F3.ball,240,.55]]){const m=new T.InstancedMesh(g,new T.MeshBasicMaterial({color:0xffffff,transparent:o<1,opacity:o,depthWrite:false}),n);m.name='Marks_'+k;m.frustumCulled=false;m.count=0;m.setColorAt(0,col.setHex(0));m.visible=false;world.add(m);marks[k]=m}
 const mark=(k,c,p,x,y=x,z=x,dir=null,op=1,spin=0)=>{const m=marks[k];if(m.count>=m.instanceMatrix.count)return;S.set(x,y,z);E.set(spin*.64,spin,spin*.16);M3.compose(p,Q.setFromEuler(E),S);m.setMatrixAt(m.count,M3);m.setColorAt(m.count,col.setHex(c));m.count++}
 let now=null
 const muzzle=e=>{const u=e.id!=null&&now?now.units[e.id]:null;if(!u)return FW(e.x,e.y,9.5);const Ty=TYPES[u.type],f=Ty.marine?1.3:Ty.r*1.35;return FW(e.x,e.y,0).setY(groundAt(-e.y,-e.x)+gunH(u)).add(V(-sin(u.turret)*f,0,-cos(u.turret)*f))}
 function events(list,t,sel,s){
  if(s)now=s
  for(const e of list){
   if(e.type==='fire'){boom.burst({kind:'muzzle',t,p:muzzle(e),k:e.k,seed:e.id||0,dir:null,tool:e.tool});}
   else if(e.type==='impact'){boom.burst({kind:e.splash?'shell':'hit',t,p:FW(e.x,e.y,e.base?5:.3),k:e.splash?e.splash/4:e.k,seed:(e.x*31+e.y*17)|0,dir:null});if(e.splash)boom.scar(FW(e.x,e.y,.05),e.splash*.7,(e.x*7+e.y)|0);}
   else if(e.type==='death'){const u=now?.units[e.id],Ty=u&&TYPES[u.type];if(!Ty?.marine||u.kp>1.5)boom.burst({kind:Ty?.marine?'marine':Ty?.air?'air':'vehicle',t,p:u?FW(e.x,e.y,bodyH(u)):FW(e.x,e.y,3),k:Ty?.marine?.34:.7+.75*e.k,seed:e.id,dir:u?V(-u.ky,0,-u.kx):null})
    if(Ty&&!Ty.marine&&!Ty.air)boom.scar(FW(e.x,e.y,.05),Ty.r*1.5,e.id)
    const d=hypot(e.x-look.x,e.y-look.y);shake+=.5*e.k*sat(1-d/look.d)}
   else if(e.type==='collapse'){const dir=V(-e.ky,0,-e.kx);boom.burst({kind:e.fuel>8?'fuel':'building',t,p:FW(e.x,e.y,2),k:e.fuel?e.fuel/8:1.4,seed:e.id*7,dir});fell(e.id,t,dir,e.fuel?1.6:1);const d=hypot(e.x-look.x,e.y-look.y);shake+=1.1*sat(1.2-d/look.d)}
  }
 }
 function basis(){return portrait?{back:V(0,0,1),pitch:.92}:{back:V(1,0,0),pitch:.9}}
 function frame(s,t,dt,alpha,sel){
  const b=basis(),c=FW(look.x,look.y)
  shake=min(1.2,shake)*exp(-dt*6);boomShake=boom.shake();const j=max(shake,boomShake)*look.d*.004
  cam.position.copy(c).addScaledVector(b.back,cos(b.pitch)*look.d);cam.position.y+=sin(b.pitch)*look.d;cam.position.x+=j*sin(t*169);cam.position.y+=j*sin(t*92)
  cam.lookAt(c);cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert()
  frustum.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  // a battle opened part-way (a replay jump, a test) still shows what has fallen
  if(s.works)for(const w of s.works)if(!w.alive&&!fallen.includes(w.id))fell(w.id,null,null,1)
  const plain=look.d>(portrait?190:150);for(const q of tiles){q.near.visible=!plain;if(plain)q.far.layers.enable(0);else q.far.layers.disable(0)}
  F3.begin();boom.begin(t,cam,look);for(const k in marks)marks[k].count=0
  now=s;let nr=0;men.begin(t);cars.begin(t)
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
     if(u.kp>1.5)boom.blob(FW(x,y,.14),1.6,1.6,.45)}
    S.setScalar(1);M.compose(P,Q,S)
    const act=u.act,fr=!u.alive?IDLE:act==='prone'?PRONE:act==='throw'?THROW+(u.actT>.45?1:0):act==='down'?DOWN:act==='drag'?DRAG+((u.phase*NRUN)%NRUN+NRUN)%NRUN:moving?RUN+((u.phase*NRUN)%NRUN+NRUN)%NRUN:(u.cover||co.order==='hold'&&u.target!==-1&&u.id%3)?CROUCH:u.target!==-1?AIM:IDLE
    const tn=u.alive?TONE[u.team]:BURNT;men.put(M,fr,tn[0],tn[1],tn[2],u.alive?sat(1-u.flash*5)*.9:0,cam.position.distanceTo(P),u.id)
    if(u.alive&&sel.has(u.c))ringOn(u,x,y,Ty.r)
    continue}
   const dead=!u.alive,sc=Ty.scale,walker=Ty.type==='Meks',drop=dead&&Ty.air?sat(u.dead/1.3)**2:0
   ground=P.y;P.y+=hi*(1-drop)+(Ty.air&&!dead?.35*sin(t*1.7+u.id):0)
   if(dead){const f=sat(u.dead/(Ty.air?1.3:1.1));E.set(walker?-f*.5:Ty.air?f*.35:0,u.h,walker?f*(u.id%2?1.3:-1.3):f*(hash(u.id)-.5)*.5,'YXZ');P.y-=walker?0:f*.25}else E.set(0,u.h,0,'YXZ')
   const dist=cam.position.distanceTo(P)
   Q.setFromEuler(E);S.setScalar(1);M.compose(P,Q,S)
   const tool=Ty.tool,act=u.kick<min(1.38,Ty.fire)?u.kick/1.38:-1,moving=!dead&&(Ty.air>0||u.walk>.25)
   cars.put(Ty.i,u.team,M,{moving,phase:Ty.air?t/1.12+u.id*.31:u.phase,action:dead?-1:act,yaw:Ty.air?0:wrap(u.turret-u.h),tone:dead?[.16,.14,.15]:WHITE,flash:dead?0:sat(1-u.flash*6)*.75,dist,id:u.id,age:dead?u.dead:undefined,place:dead?(k,m)=>{if(k>0)blow(m,u,k,.55+.4*sc)}:null})
   if(dead){const z0=min(1.15,.45+.55*sc);boom.wreck(FW(x,y,.4+.4*sc),z0,u.dead-(Ty.air?1:0),u.id)
    continue}
   const top=P.y+Ty.h+1.4;ringOn(u,x,y,Ty.r)
   if(Ty.air)boom.blob(FW(x,y,.12),Ty.r*.8,Ty.r*.8,.3)
   // support vehicles show their reach when their squad is picked
   if(Ty.aura&&sel.has(u.c))for(let j=0;j<20;j++){const a=j*.31416+t*.25,q=.32+.1*sin(t*3+j);mark('disc',AURAC[Ty.aura],FW(x+cos(a)*AURA_R,y+sin(a)*AURA_R,.25),q,1,q,null,.85)}
   if(u.mark>s.time)mark('poly',0xffe04a,FW(x,y,0).setY(top),.7,1,.7,null,1,t*3)
   if(!Ty.air&&u.walk>.4)boom.dust(FW(x-cos(u.h)*Ty.r,y-sin(u.h)*Ty.r,.3),(t*1.3+u.id*.37)%1,u.id,.35+.3*sc,1)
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
   if(sh.lob)for(let j=1;j<4;j++){const v2=u-j*.05;if(v2<=0)break;const q=a.clone().lerp(b2,v2);q.y+=arc*4*v2*(1-v2);mark('ball',0xe8d2bb,q,.16+j*.1,.16+j*.1,.16+j*.1,null,.5-j*.12)}}
  tracers.count=k;tracers.instanceMatrix.needsUpdate=true;if(tracers.instanceColor)tracers.instanceColor.needsUpdate=true
  if(s.smokes)for(const m of s.smokes)boom.smoke(FW(m.x,m.y),m.r,m.t,m.T)
  // orders of the selected cohorts
  for(const c of s.cohorts){if(!sel.has(c.id)||!c.alive)continue
   if(!c.arrived){const g=FW(c.gx,c.gy,.2),r=5+sin(t*5)*.6;mark('ring',0xfff0d2,g,r,1,r,null,.9)
    let ax=c.x,ay=c.y;for(const [px,py] of c.path){const d=hypot(px-ax,py-ay),m=max(1,floor(d/9));for(let i=1;i<=m;i++)mark('disc',0xfff0d2,FW(ax+(px-ax)*i/m,ay+(py-ay)*i/m,.2),.9,1,.9,null,.55);ax=px;ay=py}}
  }
  {const bs=s.bases[1],g=FW(bs.x,bs.y,.25);mark('ring',TEAMC[1],g,F.BASE_R+3,1,F.BASE_R+3,null,.35)
   if(bs.hp<bs.maxHp*.6&&bs.hp>0)boom.wreck(FW(bs.x,bs.y,9),.8,3,900)
   if(bs.hp<=0){boom.wreck(FW(bs.x,bs.y,3),2.4,t%1000,901);const n=floor(t*1.6);if(n!==beaconN){beaconN=n;boom.burst({kind:'beacon',t,p:FW(bs.x+hash(n)*12-6,bs.y+hash(n+9)*12-6,3+hash(n+4)*9),k:1.6,seed:n,dir:null})}}}
  // the line the defender must stay behind, shown while a defence is being set
  if(api.zone)for(let y=-F.H/2+2;y<=F.H/2-2;y+=5)mark('disc',0xfff0d2,FW(F.ZONE-4,y,.2),.7,1,.7,null,.6)
  for(const k in marks){const m=marks[k];m.visible=m.count>0;if(m.count){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}}
  F3.end();boom.end()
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
 const api={frame,events,resize,look,info:renderer.info,zone:false,lens:true,get quality(){return quality},set quality(q){quality=q;resize()},men,fleet,setLayout(){boom.clear();buildField()},mend(){mend()},boom,get fallen(){return fallen},clearVehicles(){cars.clear()},get portrait(){return portrait},
  headH(c){const Ty=TYPES[c.kind];return Ty.marine?4.5:airH(Ty,c.mx,c.my)+(Ty.air?Ty.h+1:Ty.h+.5)},
  screen(x,y,h){const q=FW(x,y,h).project(cam);return [(q.x*.5+.5)*innerWidth,(.5-.5*q.y)*innerHeight,q.z<1&&abs(q.x)<1.1&&abs(q.y)<1.1]},
  pick(px,py){ray.setFromCamera({x:px/innerWidth*2-1,y:1-py/innerHeight*2},cam);return ray.ray.intersectPlane(plane,hitP)?[-hitP.z,-hitP.x]:null},
  // the four corners of what the camera sees, as sim positions, for the small map
  corners(){return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>{ray.setFromCamera({x,y},cam);const p=ray.ray.intersectPlane(plane,hitP);return p?[-hitP.z,-hitP.x]:null})},
  // world metres per screen pixel at the look point, along screen x and screen y
  scale(){const m=2*look.d*Math.tan(cam.fov*PI/360)/innerHeight;return [m,m/sin(basis().pitch)]},
  clamp(){look.x=max(-F.W/2-6,min(F.W/2+6,look.x));look.y=max(-F.H/2-6,min(F.H/2+6,look.y));look.d=max(34,min(portrait?430:300,look.d))}}
 setTimeout(()=>onReady&&onReady(api),0)
 return api
}
