// Uruk Front view: one instanced mesh per rigid part of the light M-34, so hundreds of Meks cost 17 draw calls.
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {refs,pose} from '../motion.mjs'
import {slab} from '../world.mjs'
import {ink} from '../ink.mjs'
import {createFx} from '../fx.mjs'
import {F,TYPES,MESAS,COVER,BASES} from './sim.mjs'
const {sin,cos,atan2,min,max,abs,exp,hypot,PI,floor}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),sat=x=>min(1,max(x,0)),wrap=a=>atan2(sin(a),cos(a))
export const fground=(x,z)=>.5*sin(z*.045+x*.031)+.3*sin(x*.07-z*.052)+.12*sin(z*.13+x*.11)
export const FW=(x,y,h=0)=>V(-y,fground(-y,-x)+h,-x)
const MAXU=320,NPH=24,TONE=[[0,0,0],[.93,.15,.08]],TEAMC=[0x7fe0cf,0xff5a4a]
const b64=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
let seedR=4411;const rr=()=>((seedR=Math.imul(1664525,seedR)+1013904223>>>0)/4294967296)

export function createView(glbBuffer,lod,onReady){
 const renderer=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:location.search.includes('capture')})
 document.body.prepend(renderer.domElement)
 const world=new T.Scene(),cam=new T.PerspectiveCamera(40,1,1,1200)
 const paper=ink(renderer,world,cam)
 paper.env.haze.value.set(70,.0015);paper.env.clip.value.set(1,1200);paper.env.fade.value.set(260,900)
 const F3=createFx(world,fground)
 let portrait=false,quality=1,shake=0
 const look={x:-130,y:0,d:150}
 // --- land
 ;(()=>{
  const C=c=>new T.Color(c),p=[],c=[],idx=[],n=150
  for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
   const u=(j/n-.5)*2,v=(i/n-.5)*2,x=170*u+420*u**5,z=250*v+430*v**5
   const edge=max(0,max(abs(x)-150,abs(z)-232)),y=fground(x,z)+edge*edge*.0016*(6+3*sin(x*.03+z*.02))
   p.push(x,y,z);const tone=.949+.05*rr()+.053*sin(x*.26+z*.09)+.036*sin(z*.5+x*.07),q=C(0xd6794d).multiplyScalar(tone);c.push(q.r,q.g,q.b)
   const a=i*(n+1)+j;if(i<n&&j<n)idx.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(idx);g.computeVertexNormals()
  const land=new T.Mesh(g,paper.sand);land.name='Front_plain';world.add(land)
  const list=[]
  for(const [sx,sy,r] of MESAS){const b=FW(sx,sy),h=9+r*.75,w=r*.84,off=w*(rr()-.5)*.3,y=b.y-1.5
   const rows=[[-3,w*1.06,w*1.08,.69],[y+h*.2,w*1.0,w*1.02,.86],[y+h*.38,w*.9,w*.94,1.05,off*.3]]
   for(const [h1,k,col] of [[.46,.86,.83],[.58,.8,.99],[.66,.78,1.15],[.74,.7,.71],[.78,.68,1.06],[.94,.6,1],[1,.52,1.48]])rows.push([y+h*h1,k*w,(k+.05)*w,col,off])
   list.push(slab(rows,b.x,b.z,C(rr()>.5?0x984633:0xb85838),11))}
  for(const [sx,sy] of COVER){const b=FW(sx,sy),w=1.9+rr()*.9,h=2+rr()*1.3
   list.push(slab([[b.y-.6,w*1.2,w*1.25,.6],[b.y+h*.5,w,w*1.05,.95],[b.y+h*.85,w*.75,w*.8,1.2,.2],[b.y+h,w*.5,w*.55,1.4,.3]],b.x,b.z,C(rr()>.5?0x8a3c30:0xa54e34),7))}
  for(let i=0;i<64;i++){const a=i/64*6.283+rr()*.05,w=22+rr()*40,h=20+rr()*52,k=.3+.5*rr(),x=cos(a)*(330+rr()*90),z=sin(a)*(440+rr()*110)
   list.push(slab([[-6,w*1.4,w*1.3,.52],[h*.32,w,w,.78],[h*.44,w*.8,w*.84,1],[h*.52,w*k,w*.67,.87],[h*.91,w*k*.9,w*.62,1.14],[h,w*k*.83,w*.54,1.15]],x,z,C(i%2?0x884036:0xa54d37),12))}
  const add=(g,col,x,y,z)=>{g=g.toNonIndexed();g.deleteAttribute('uv');const cs=[],k=C(col);for(let i=0;i<g.attributes.position.count;i++)cs.push(k.r,k.g,k.b);g.setAttribute('color',new T.Float32BufferAttribute(cs,3));g.translate(x,y,z);list.push(g)}
  BASES.forEach((bs,t)=>{const b=FW(bs.x,bs.y),A=t?0x7a3a3a:0x9d6656,B=t?0x5a2c33:0xc88b67
   for(let i=0;i<6;i++){const w=27-i*3.9,y=b.y+i*3+1.5;add(new T.BoxGeometry(w,3.2,w),i%2?A:B,b.x,y,b.z);add(new T.BoxGeometry(w+.6,.4,w+.6),0x463b49,b.x,y+1.6,b.z)}
   for(let i=0;i<5;i++){const h=4+rr()*7;add(new T.CylinderGeometry(.1,.3,h,6),0x463b49,b.x+(rr()-.5)*5,b.y+19+h/2,b.z+(rr()-.5)*5)}
   add(new T.CylinderGeometry(1.2,1.6,3,8),t?0xff5a4a:0x7fe0cf,b.x,b.y+20,b.z)})
  for(let i=0;i<=20;i++)for(const s of [-1,1]){const b=FW(-F.W/2+i*F.W/20,s*(F.H/2+3));add(new T.CylinderGeometry(.5,.8,2,6),0x463b49,b.x,b.y+1,b.z);add(new T.CylinderGeometry(.4,.4,1.6,6),i%2?0xf4dab2:0xb33120,b.x,b.y+2.8,b.z)}
  const rock=new T.Mesh(mergeGeometries(list),paper.rock);rock.name='Front_rock';rock.layers.enable(1);world.add(rock)
 })()
 // --- instanced Meks
 const parts=[],tone=new T.InstancedBufferAttribute(new Float32Array(MAXU*4),4);tone.setUsage(T.DynamicDrawUsage)
 const mat=paper.paint();let tables=null,turretPos=V(),trunPos=V()
 for(const p of lod.parts){
  const g=new T.BufferGeometry(),col=b64(p.col),cf=new Float32Array(col.length);for(let i=0;i<col.length;i++)cf[i]=col[i]/255
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(b64(p.pos).buffer),3));g.setAttribute('color',new T.BufferAttribute(cf,3));g.computeVertexNormals();g.setAttribute('tone',tone)
  const m=new T.InstancedMesh(g,mat,MAXU);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.layers.enable(1);m.count=0;m.name=p.name;world.add(m);parts.push({name:p.name,m})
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
   else if(e.type==='impact'){if(sparkList.length<380)sparkList.push({t,life:.3,p:FW(e.x,e.y,e.base?9:2),k:(e.splash?e.splash*.9:1.6)*(e.hit===false?.6:1),c:e.hit===false?0xd08a5a:0xff8030})}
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
  let n=0,nr=0;const ta=tone.array
  if(tables)for(const u of s.units){
   const Ty=TYPES[u.type],sc=F.MEK*Ty.scale
   if(!u.alive&&u.dead>26)continue
   const x=u.px+(u.x-u.px)*alpha,y=u.py+(u.y-u.py)*alpha;P.copy(FW(x,y))
   sphere.center.copy(P);sphere.center.y+=4*sc;sphere.radius=7*sc;if(!frustum.intersectsSphere(sphere)||n>=MAXU)continue
   const fall=u.alive?0:sat(u.dead/1.1),sink=u.alive?0:sat((u.dead-22)/4)
   E.set(-fall*.5,u.h+PI,fall*(u.id%2?1.25:-1.25),'YXZ');Q.setFromEuler(E);P.y-=fall*1.2*sc+sink*5*sc;S.setScalar(sc)
   M.compose(P,Q,S)
   const tb=u.alive&&u.walk>.3?tables.walk[((floor(u.phase*NPH)%NPH)+NPH)%NPH]:tables.idle
   const kick=u.kick<.85?min(1,u.kick*21)*exp(-u.kick*5.9):0
   M2.multiplyMatrices(M,tb.Carapace);M3.makeRotationY(wrap(u.turret-u.h)).setPosition(turretPos);M2.multiply(M3)
   for(const p of parts){
    const a=p.m.instanceMatrix.array
    if(p.name==='Turret')M2.toArray(a,n*16)
    else if(p.name==='Trunnion'){M3.makeTranslation(trunPos.x,trunPos.y,trunPos.z);M3.premultiply(M2);M3.toArray(a,n*16)}
    else if(p.name==='Recoil'){M3.makeTranslation(trunPos.x,trunPos.y,trunPos.z-.52*kick);M3.premultiply(M2);M3.toArray(a,n*16)}
    else{M3.multiplyMatrices(M,tb[p.name]);M3.toArray(a,n*16)}
   }
   const tn=u.alive?TONE[u.team]:[.2,.17,.19];ta[n*4]=tn[0];ta[n*4+1]=tn[1];ta[n*4+2]=tn[2];ta[n*4+3]=u.alive?sat(1-u.flash*5)*.9:0
   n++
   if(u.alive){const picked=sel.has(u.c),rs=Ty.r*(picked?1.45:1.15);P.copy(FW(x,y,.12));S.set(rs,1,rs);M3.compose(P,Q.identity(),S);rings.setMatrixAt(nr,M3);rings.setColorAt(nr,col.setHex(picked?0xfff0d2:TEAMC[u.team]));nr++}
  }
  for(const p of parts){p.m.count=n;p.m.instanceMatrix.needsUpdate=true}
  tone.needsUpdate=true;rings.count=nr;rings.instanceMatrix.needsUpdate=true;if(rings.instanceColor)rings.instanceColor.needsUpdate=true
  // shells in flight
  let k=0
  for(const sh of s.shots){if(k>=500)break
   const u=min(1,(sh.t+alpha*F.DT)/sh.T),h0=sh.by<0?19:6.7*F.MEK*sh.k,arc=(sh.splash||sh.high)?min(14,sh.T*16):min(3,sh.T*3)
   const a=FW(sh.x0,sh.y0,h0),b2=FW(sh.x1,sh.y1,sh.to===-2?8:2.2*sh.k)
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
  for(const bs of s.bases){const g=FW(bs.x,bs.y,.25);F3.fx(F3.ring,TEAMC[bs.team],g,F.REPAIR_R,1,F.REPAIR_R,null,.3)
   if(bs.hp<bs.maxHp*.6&&bs.hp>0)F3.dust(FW(bs.x,bs.y,14),(t*.7+bs.team*.4)%1.2,floor(t*.7)+bs.team,5,1.2)
   if(bs.hp<=0)F3.explode(FW(bs.x,bs.y,10),(t%2.5),7,true,floor(t/2.5))}
  F3.end()
  paper.frame(c,false,max(46,min(210,look.d*.62)))
 }
 function resize(){
  const w0=innerWidth,h0=innerHeight,ratio=min(devicePixelRatio||1,1.66,Math.sqrt(1936000*quality/(w0*h0))),w=floor(w0*ratio),h=floor(h0*ratio)
  renderer.setSize(w,h,false);renderer.domElement.style.width='100%';renderer.domElement.style.height='100%'
  paper.size(w,h);cam.aspect=w/h;portrait=w0<h0;cam.fov=portrait?44:36;cam.updateProjectionMatrix()
 }
 const ray=new T.Raycaster(),plane=new T.Plane(V(0,1,0),0),hitP=V()
 const api={frame,events,resize,look,get portrait(){return portrait},
  screen(x,y,h){const q=FW(x,y,h).project(cam);return [(q.x*.5+.5)*innerWidth,(.5-.5*q.y)*innerHeight,q.z<1&&abs(q.x)<1.1&&abs(q.y)<1.1]},
  pick(px,py){ray.setFromCamera({x:px/innerWidth*2-1,y:1-py/innerHeight*2},cam);return ray.ray.intersectPlane(plane,hitP)?[-hitP.z,-hitP.x]:null},
  // world metres per screen pixel at the look point, along screen x and screen y
  scale(){const m=2*look.d*Math.tan(cam.fov*PI/360)/innerHeight;return [m,m/sin(basis().pitch)]},
  clamp(){look.x=max(-F.W/2-10,min(F.W/2+10,look.x));look.y=max(-F.H/2-10,min(F.H/2+10,look.y));look.d=max(42,min(portrait?520:360,look.d))}}
 return api
}
