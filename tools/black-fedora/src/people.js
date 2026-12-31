// The fedora man (Sunset City's rigged model) as agents, rivals and the target; their guns; and the crowd.
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js'
import {Build,lin,clamp,lerp,ease,rnd,pick,angTo,paintWith} from './kit.js'
import {surf,rim} from './look.js'
const solid=surf()
let G=null,geos={},mats={},flat=null,clips={}
export const SCALE=1.34
// one vertex per corner with face normals; the head and dark cloth lean towards smooth ones (from Sunset City's footFacet)
function facet(g,headJ,cloth){
 const ix=g.index.array,n=ix.length,P=g.attributes.position.array,SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,U=g.attributes._uvc
 const p=new Float32Array(n*3),nm=new Float32Array(n*3),si=new Uint16Array(n*4),sw=new Float32Array(n*4),uv=new Float32Array(n*2),acc=new Float32Array(P.length)
 for(let i=0;i<n;i++){const v=ix[i];p[i*3]=P[v*3];p[i*3+1]=P[v*3+1];p[i*3+2]=P[v*3+2];for(let k=0;k<4;k++){si[i*4+k]=SI.getComponent(v,k);sw[i*4+k]=SW.getComponent(v,k)}uv[i*2]=U.getX(i);uv[i*2+1]=U.getY(i)}
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),N=new T.Vector3()
 for(let i=0;i<n;i+=3){a.fromArray(p,i*3);b.fromArray(p,i*3+3).sub(a);c.fromArray(p,i*3+6).sub(a);N.crossVectors(b,c);for(let j=0;j<3;j++){const v=ix[i+j]*3;acc[v]+=N.x;acc[v+1]+=N.y;acc[v+2]+=N.z}N.normalize();for(let j=0;j<3;j++)N.toArray(nm,(i+j)*3)}
 for(let i=0;i<n;i++){let w=0;for(let k=0;k<4;k++)if(si[i*4+k]===headJ)w+=sw[i*4+k];const f=w>.05?.7*Math.min(1,w):.55*cloth(uv[i*2],uv[i*2+1]);if(f<.02)continue;a.fromArray(acc,ix[i]*3).normalize();N.fromArray(nm,i*3).lerp(a,f).normalize().toArray(nm,i*3)}
 const o=new T.BufferGeometry();o.setAttribute('position',new T.BufferAttribute(p,3));o.setAttribute('normal',new T.BufferAttribute(nm,3));o.setAttribute('uv',new T.BufferAttribute(uv,2));o.setAttribute('skinIndex',new T.BufferAttribute(si,4));o.setAttribute('skinWeight',new T.BufferAttribute(sw,4));o.boundingSphere=new T.Sphere(new T.Vector3(0,.9,0),4);return o}
// dark cloth pulled to one shade (Sunset City's matte cloth), then dyed: black for ours, white for theirs, teal for the man himself
function dye(map,dyes){
 const im=map.image,w=im.width,h=im.height,cv=document.createElement('canvas');cv.width=w;cv.height=h;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const src=x.getImageData(0,0,w,h),mask=new Float32Array(w*h),L=new Float32Array(w*h),sm=(a,b,v)=>ease((v-a)/(b-a))
 for(let i=0,j=0;i<src.data.length;i+=4,j++){const r=src.data[i],g=src.data[i+1],b=src.data[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(r*.299+g*.587+b*.114)/255,sat=mx?(mx-mn)/mx:0,sl=l<.1?.45:.16;L[j]=l;mask[j]=(1-sm(.22,.34,l))*(1-sm(sl,sl+.12,sat))}
 const out={};for(const k in dyes){const d=dyes[k],im2=new ImageData(new Uint8ClampedArray(src.data),w,h),a=im2.data;for(let i=0,j=0;i<a.length;i+=4,j++){const m=mask[j];if(m<.01)continue;const v=1+(L[j]-.095)*d[3];for(let q=0;q<3;q++)a[i+q]=lerp(a[i+q],d[q]*v,m)}
  const c2=document.createElement('canvas');c2.width=w;c2.height=h;c2.getContext('2d').putImageData(im2,0,0);const t=new T.CanvasTexture(c2);t.flipY=map.flipY;t.wrapS=map.wrapS;t.wrapT=map.wrapT;t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=T.LinearFilter;out[k]=t}
 return {out,cloth:(u,v)=>mask[Math.min(h-1,Math.max(0,Math.floor(v*h)))*w+Math.min(w-1,Math.max(0,Math.floor(u*w)))]}}
export async function loadPeople(b64){
 const s=atob(b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i)
 G=await new Promise((ok,no)=>new GLTFLoader().parse(u.buffer,'',ok,no));let mesh;G.scene.traverse(o=>{if(o.isSkinnedMesh)mesh=o})
 const {out,cloth}=dye(mesh.material.map,{black:[19,18,24,1.6],white:[238,230,220,.9],teal:[36,176,170,1.4],cop:[44,84,196,1.5]})
 const geo=facet(mesh.geometry,mesh.skeleton.bones.findIndex(b=>/Head$/.test(b.name)),cloth);for(const k in out)mats[k]=new T.MeshLambertMaterial({map:out[k],emissive:0xffffff,emissiveMap:out[k],emissiveIntensity:k==='black'?.10:.05})
 {geo.computeBoundingBox();const bh=geo.boundingBox.max.y,uv=geo.attributes.uv.array,n=uv.length/6;for(const k in out){const cv=out[k].image,w=cv.width,h=cv.height,d=cv.getContext('2d').getImageData(0,0,w,h).data,col=new Float32Array(n*9);
  for(let i=0;i<n;i++){let r=0,g=0,b=0,c=0;const u=i*6;for(let a=0;a<=4;a++)for(let e=0;e<=4-a;e++){const f=4-a-e,U=(uv[u]*a+uv[u+2]*e+uv[u+4]*f)/4,V=(uv[u+1]*a+uv[u+3]*e+uv[u+5]*f)/4,x=Math.min(w-1,Math.max(0,U*w|0)),y=Math.min(h-1,Math.max(0,V*h|0)),j=(y*w+x)*4;r+=d[j];g+=d[j+1];b+=d[j+2];c++}
   let C=new T.Color(r/c/255,g/c/255,b/c/255);const hs={};C.getHSL(hs);const base={black:[17,16,23],white:[238,230,220],teal:[30,160,156],cop:[40,78,188]}[k].map(v=>v/255);const near=Math.abs(C.r-base[0])+Math.abs(C.g-base[1])+Math.abs(C.b-base[2]);if(near<(k==='white'?.44:.42))C.setRGB(...base.map((v,q)=>lerp([C.r,C.g,C.b][q],v,.88)));{const P=geo.attributes.position.array,N=geo.attributes.normal.array;let X=0,Y=0,nz=0;for(let q=0;q<3;q++){X+=P[(i*3+q)*3]/3;Y+=P[(i*3+q)*3+1]/3;nz+=N[(i*3+q)*3+2]/3}const H=Y/bh,lum=(C.r+C.g+C.b)/3;
    if(k!=='black'){if(H<.052)C.setRGB(.09,.07,.10);else if(H<.50&&near<.5)C.multiplyScalar(.84);if(H>.66&&H<.815&&Math.abs(X)<.032*bh&&nz>.35)C.setRGB(.10,.08,.12);if(H>.928&&H<.948)k==='cop'?C.setRGB(1,.86,.45):C.setRGB(.10,.08,.12)}}
    C.convertSRGBToLinear();for(let q=0;q<3;q++){col[i*9+q*3]=C.r;col[i*9+q*3+1]=C.g;col[i*9+q*3+2]=C.b}}
  const g=new T.BufferGeometry();for(const a in geo.attributes)g.setAttribute(a,geo.attributes[a]);g.setAttribute('color',new T.BufferAttribute(col,3));g.boundingSphere=geo.boundingSphere;geos[k]=g}}
 for(const a of G.animations)clips[a.name]=a
}
const pq=new T.Quaternion(),q1=new T.Quaternion(),q2=new T.Quaternion(),v1=new T.Vector3(),v2=new T.Vector3(),v3=new T.Vector3(),ID=new T.Quaternion(),UP=new T.Vector3(0,1,0)
const wp=(b,o)=>o.setFromMatrixPosition(b.matrixWorld)
// turn a bone by a rotation given in world space
function turn(b,q){b.parent.matrixWorld.decompose(v3,pq,new T.Vector3());b.quaternion.premultiply(q2.copy(pq).invert().multiply(q).multiply(pq));b.updateMatrixWorld(true)}
function aim(b,child,dir,w){wp(child,v1).sub(wp(b,v2)).normalize();q1.setFromUnitVectors(v1,dir);if(w<1)q1.slerpQuaternions(ID,q1.clone(),w);turn(b,q1)}
export class Rig{
 constructor(scene,suit){
  this.root=new T.Group();this.tilt=new T.Group();this.model=clone(G.scene);this.model.scale.set(SCALE*1.13,SCALE,SCALE*1.13);this.root.add(this.tilt);this.tilt.add(this.model);scene.add(this.root);this.scene=scene
  this.model.traverse(o=>{if(o.isSkinnedMesh)this.mesh=o});this.mesh.geometry=geos[suit];this.fine=rim(mats[suit].clone(),.5);this.mesh.material=this.plain=rim(new T.MeshLambertMaterial({vertexColors:true,emissive:0x000000}),suit==='black'?.34:.26);this.mesh.castShadow=this.mesh.receiveShadow=true;this.mesh.receiveShadow=false;this.mesh.frustumCulled=false
  this.B={};this.model.traverse(o=>{if(o.isBone)this.B[o.name.replace(/^mixamorig:?/,'')]=o})
  this.mix=new T.AnimationMixer(this.model);this.act={};for(const k of ['Idle','Walking','Running','GetUp']){const a=this.mix.clipAction(clips[k]);a.play();a.setEffectiveWeight(k==='Idle'?1:0);this.act[k]=a}
  this.act.GetUp.setLoop(T.LoopOnce);this.act.GetUp.clampWhenFinished=true;this.act.Idle.time=rnd(3)
  this.w={Idle:1,Walking:0,Running:0,GetUp:0};this.crouch=0;this.aimW=0;this.gun={p:new T.Vector3(),q:new T.Quaternion()};this.muzzle=new T.Vector3();this.head=new T.Vector3()}
 // s: x y z yaw speed aim(0-1) aimDir crouch lean weapon down(0-1) up(getting up time or -1) recoil
 update(dt,s){
  const {B,w,act}=this,k=Math.min(1,dt*9);const run=clamp((s.speed-(s.stroll?3.7:2.3))/.9),walk=clamp(s.speed/1)*(1-run),lying=s.down>0&&s.up>=0,flat=s.down>0&&s.up<0
  const want={Idle:lying?0:Math.max(0,1-run-walk),Walking:lying?0:walk,Running:lying?0:run,GetUp:lying?1:0};for(const n in w){w[n]=lying?want[n]*Math.min(1,dt*14)+w[n]*(1-Math.min(1,dt*14)):lerp(w[n],want[n],k);act[n].setEffectiveWeight(w[n])}
  act.Running.timeScale=clamp(s.speed/(5*SCALE),.48,2.2);act.Walking.timeScale=clamp(s.speed/(1.5*SCALE),.7,2);if(lying){act.GetUp.paused=true;act.GetUp.time=s.up>=0?Math.min(clips.GetUp.duration-.01,s.up):0}
  this.mix.update(dt)
  this.root.position.set(s.x,s.y,s.z);this.root.rotation.set(0,s.yaw,0);this.tilt.rotation.set(s.lean||0,0,s.roll||0)
  this.crouch=lerp(this.crouch,s.crouch,Math.min(1,dt*10));this.aimW=lerp(this.aimW,s.aim,Math.min(1,dt*(s.gold?7:14)));const c=this.crouch
  this.tilt.position.y=-c*.52*SCALE+(flat?.2*Math.abs(Math.sin(s.lean||0)):0)
  this.root.updateMatrixWorld(true)
  const side=v1.set(Math.cos(s.yaw),0,-Math.sin(s.yaw)).clone(),fwd=new T.Vector3(Math.sin(s.yaw),0,Math.cos(s.yaw))
  if(c>.02){const a=1.12*c;for(const L of ['Left','Right']){const e=L==='Left'?1:.86;turn(B[L+'UpLeg'],q1.setFromAxisAngle(side,-a*e));turn(B[L+'Leg'],q1.setFromAxisAngle(side,2*a*e));turn(B[L+'Foot'],q1.setFromAxisAngle(side,-a*e))}turn(B.Spine,q1.setFromAxisAngle(side,.42*c))}
  const A=this.aimW,W=s.weapon,d=s.aimDir||fwd,g=this.gun
  if(flat){const r=k=>Math.sin(s.sp*7.7+k*3.1),b=Math.cos(s.lean);const F=new T.Vector3(0,0,1).applyQuaternion(this.tilt.getWorldQuaternion(new T.Quaternion()));turn(B.RightArm,q1.setFromAxisAngle(F,1.1+.7*r(1)));turn(B.LeftArm,q1.setFromAxisAngle(F,-1.1-.7*r(2)));turn(B.RightForeArm,q1.setFromAxisAngle(F,.7*r(5)));turn(B.LeftForeArm,q1.setFromAxisAngle(F,.7*r(6)));turn(B.RightUpLeg,q1.setFromAxisAngle(F,.25+.25*r(3)));turn(B.LeftUpLeg,q1.setFromAxisAngle(F,-.25-.25*r(4)));turn(B.LeftLeg,q1.setFromAxisAngle(F,.5+.5*r(7)))}
  if(!lying&&!flat){
   if(W==='pistol'||W==='rifle'){if(A>.02){turn(B.Spine1,q1.setFromAxisAngle(UP,-.25*A));const dr=v3.copy(d).addScaledVector(UP,s.recoil*.35).normalize().clone();aim(B.RightArm,B.RightForeArm,dr,A);aim(B.RightForeArm,B.RightHand,dr,A)
     const l=dr.clone().addScaledVector(side,-.42).addScaledVector(UP,-.12).normalize();aim(B.LeftArm,B.LeftForeArm,l,A*.92);wp(B.RightHand,v2).sub(wp(B.LeftForeArm,v1)).normalize();aim(B.LeftForeArm,B.LeftHand,v2.clone(),A*.92)}
    wp(B.RightHand,g.p);const f=wp(B.RightHand,v1).sub(wp(B.RightForeArm,v2)).normalize().clone();f.lerp(d,A).normalize();g.p.addScaledVector(f,.09);g.q.setFromRotationMatrix(new T.Matrix4().lookAt(f,v2.set(0,0,0),UP))}
   else if(W==='minigun'){const ra=fwd.clone().multiplyScalar(-.35).addScaledVector(UP,-.9).addScaledVector(side,-.25).normalize();aim(B.RightArm,B.RightForeArm,ra,1);aim(B.RightForeArm,B.RightHand,fwd.clone().addScaledVector(UP,-.12).normalize(),1);aim(B.LeftArm,B.LeftForeArm,fwd.clone().multiplyScalar(.45).addScaledVector(UP,-.8).normalize(),1);aim(B.LeftForeArm,B.LeftHand,fwd.clone().addScaledVector(side,-.45).normalize(),1)
    wp(B.RightHand,g.p).addScaledVector(fwd,.18).addScaledVector(UP,-.02);const f=v3.copy(fwd).addScaledVector(UP,-.28*(1-A)+s.recoil*.05).lerp(d,A*.8).normalize();g.q.setFromRotationMatrix(new T.Matrix4().lookAt(f,v2.set(0,0,0),UP))}
   else if(W==='rocket'){const u=fwd.clone().multiplyScalar(.75).addScaledVector(UP,.1).addScaledVector(side,-.35).normalize();aim(B.RightArm,B.RightForeArm,u,1);aim(B.RightForeArm,B.RightHand,fwd.clone().multiplyScalar(.2).addScaledVector(UP,.95).normalize(),1);if(A>.02){aim(B.LeftArm,B.LeftForeArm,fwd.clone().addScaledVector(side,-.3).normalize(),A);aim(B.LeftForeArm,B.LeftHand,fwd.clone().addScaledVector(UP,.6).addScaledVector(side,-.5).normalize(),A)}
    wp(B.RightShoulder,g.p).addScaledVector(UP,.2*SCALE).addScaledVector(side,-.16);const f=v3.copy(fwd).addScaledVector(UP,.35*(1-A)+s.recoil*.3).lerp(d,A*.8).normalize();g.q.setFromRotationMatrix(new T.Matrix4().lookAt(f,v2.set(0,0,0),UP))}
  }else{wp(B.RightHand,g.p)}
  wp(B.Head,this.head).addScaledVector(UP,.16*SCALE)
  if(this.mesh.material===this.plain){const f=s.flash*(s.team===0?.38:.85);this.plain.emissive.setRGB(f,f*.18,0)}
 }
 close(on){const m=on?this.fine:this.plain;if(this.mesh.material!==m)this.mesh.material=m}
 free(){this.scene.remove(this.root);this.plain.dispose();this.fine.dispose();this.mesh.skeleton.dispose()}
}
// --- guns: one instanced mesh for each kind. Barrel along +z, grip at the origin. Drawn large so they read on a phone
const STEEL='#59606c',DARK='#1c1d24',CHROME='#c9d3dc'
function gunGeo(k){const b=new Build,o={vary:0}
 if(k==='pistol'){b.box(0,-.15,-.02,.045,.17,.075,'#3a2215',{rx:.28}).box(0,.035,.075,.045,.06,.24,'#2a2a33').box(0,.0,.06,.04,.05,.16,STEEL).box(0,-.045,.055,.012,.05,.07,DARK).add(new T.CylinderGeometry(.026,.026,.17,8),0,.062,.27,DARK,{rx:Math.PI/2}).box(0,.095,-.02,.012,.016,.02,DARK)}
 if(k==='rifle'){b.box(0,-.05,.2,.07,.1,.95,'#6b4226').add(new T.CylinderGeometry(.03,.03,.9,8),0,.06,.95,CHROME,{rx:Math.PI/2}).add(new T.CylinderGeometry(.05,.05,.34,8),0,.15,.2,DARK,{rx:Math.PI/2}).box(0,-.12,-.4,.07,.2,.3,'#6b4226')}
 if(k==='minigun'){b.box(0,-.12,-.05,.24,.26,.5,STEEL).add(new T.CylinderGeometry(.15,.15,.18,12),0,.02,.26,DARK,{rx:Math.PI/2});for(let i=0;i<6;i++){const a=i/6*6.283;b.add(new T.CylinderGeometry(.032,.032,.95,6),Math.cos(a)*.09,.02+Math.sin(a)*.09,.78,CHROME,{rx:Math.PI/2})}b.add(new T.CylinderGeometry(.14,.14,.06,12),0,.02,1.1,STEEL,{rx:Math.PI/2}).add(new T.CylinderGeometry(.19,.19,.2,12),-.2,-.1,-.05,'#d8a63c',{rz:Math.PI/2}).box(0,.14,.05,.05,.12,.3,DARK)}
 if(k==='rocket'){b.add(new T.CylinderGeometry(.095,.095,1.08,10),0,.05,.02,'#7d8f5a',{rx:Math.PI/2}).add(new T.CylinderGeometry(.095,.155,.22,10),0,.05,-.60,DARK,{rx:Math.PI/2}).add(new T.ConeGeometry(.115,.30,10),0,.05,.70,'#e2483a',{rx:Math.PI/2}).box(0,-.2,.2,.06,.2,.08,DARK).box(-.14,.12,.25,.08,.12,.2,DARK)}
 if(k==='shell'){b.add(new T.CylinderGeometry(.085,.085,.62,10),0,0,0,'#7d8f5a',{rx:Math.PI/2}).add(new T.ConeGeometry(.10,.30,10),0,0,.45,'#e2483a',{rx:Math.PI/2});for(let i=0;i<4;i++)b.box(0,0,-.30,i%2?.34:.02,i%2?.02:.34,.16,DARK)}
 return b.geo()}
export class Guns{
 constructor(scene){this.m={};for(const k of ['pistol','rifle','minigun','rocket','shell']){const m=new T.InstancedMesh(gunGeo(k),solid,14);m.castShadow=true;m.frustumCulled=false;m.count=0;scene.add(m);this.m[k]=m}this.M=new T.Matrix4();this.S=new T.Vector3()}
 begin(){for(const k in this.m)this.m[k].count=0}
 put(k,p,q,s=1.25){const m=this.m[k];if(m.count>=14)return;m.setMatrixAt(m.count++,this.M.compose(p,q,this.S.setScalar(s)))}
 end(){for(const k in this.m){const m=this.m[k];m.visible=m.count>0;m.instanceMatrix.needsUpdate=true}}
}
// --- the crowd: a man and a woman of 1965, one instanced figure each, whose limbs swing in the vertex shader
const FIG={}
function figure(fem){
 const b=new Build,part=[],limb=[],put=(p,l)=>{const n=b.p.length/3;while(part.length<n){part.push(p);limb.push(l)}},o={vary:0}
 // a tube through ellipses [y, half width, half depth, z offset]
 const tube=(R,seg,x=0,cap=true)=>{const f=b.p.length/3,V=(r,i)=>{const a=i/seg*6.28318;return [x+Math.cos(a)*r[1],r[0],(r[3]||0)+Math.sin(a)*r[2]]},N=(r,q,i)=>{const a=i/seg*6.28318,sl=(q[1]-r[1])/((q[0]-r[0])||.001);const v=[Math.cos(a)/r[1],-sl/r[1]*.9,Math.sin(a)/r[2]],l=Math.hypot(...v);return v.map(c=>c/l)}
  const vtx=(p,n)=>{b.p.push(...p);b.n.push(...n);b.c.push(1,1,1);b.k.push(0)};for(let j=0;j<R.length-1;j++)for(let i=0;i<seg;i++){const A=V(R[j],i),B=V(R[j],i+1),C=V(R[j+1],i+1),D=V(R[j+1],i),n0=N(R[j],R[j+1],i),n1=N(R[j],R[j+1],i+1);for(const [q,n] of [[A,n0],[C,n1],[B,n1],[A,n0],[D,n0],[C,n1]])vtx(q,n)}
  if(cap)for(const [r,up] of [[R[0],-1],[R[R.length-1],1]])for(let i=0;i<seg;i++){const A=[x,r[0],r[3]||0],B=V(r,i),C=V(r,i+1);for(const q of up>0?[A,C,B]:[A,B,C])vtx(q,[0,up,0])}return f}
 // parts: 0 skin 1 top 2 lower 3 hair 4 hat 5 shoes 6 shirt or trim 7 bag
 if(fem){tube([[.60,.31,.27],[.70,.29,.25],[.90,.215,.18],[1.03,.150,.120],[1.12,.165,.125],[1.27,.195,.135],[1.36,.175,.115],[1.40,.09,.08]],12);put(1,5);tube([[1.02,.158,.128],[1.06,.156,.126]],12);put(6,0)
  for(const s of [-1,1]){tube([[.09,.040,.048],[.30,.055,.062,-.01],[.47,.052,.056],[.66,.075,.08]],8,s*.085,false);put(0,s<0?1:2);b.box(s*.085,0,.035,.075,.075,.20,'#fff',o);put(5,s<0?1:2);b.box(s*.085,0,-.055,.025,.10,.03,'#fff',o);put(5,s<0?1:2);tube([[1.09,.040,.042],[1.20,.052,.055],[1.36,.062,.06]],8,s*.215);put(1,s<0?3:4);tube([[.80,.026,.03,.02],[.95,.036,.038,.01],[1.10,.036,.038]],7,s*.225,false);put(0,s<0?3:4);b.ball(s*.225,.775,.025,.042,'#fff',{seg:7,rings:5,vary:0});put(0,s<0?3:4)}
  b.box(.265,.60,.03,.07,.17,.23,'#fff',o);put(7,4);b.box(.265,.77,.03,.015,.06,.15,'#fff',o);put(7,4)
 }else{tube([[.80,.185,.135],[.92,.175,.13],[1.06,.178,.13],[1.24,.215,.145],[1.36,.205,.13],[1.41,.10,.09]],12);put(1,0)
  b.plate([[-.055,0],[.055,0],[.075,.26],[-.075,.26]],.02,0,1.13,.142,'#fff',{vary:0,rx:-.06});put(6,0);b.plate([[-.018,0],[.018,0],[.024,.22],[-.024,.22]],.02,0,1.14,.156,'#fff',{vary:0,rx:-.06});put(4,0)
  for(const s of [-1,1]){tube([[.07,.062,.075,.01],[.45,.070,.080],[.84,.098,.105]],8,s*.095,false);put(2,s<0?1:2);b.box(s*.095,0,.045,.095,.085,.27,'#fff',o);put(5,s<0?1:2);tube([[.86,.050,.054,.02],[1.08,.058,.062],[1.28,.074,.072],[1.37,.070,.066]],8,s*.245);put(1,s<0?3:4);b.ball(s*.245,.81,.03,.05,'#fff',{seg:7,rings:5,vary:0});put(0,s<0?3:4)}}
 tube([[1.38,.050,.052],[1.47,.048,.050]],8,0,false);put(0,0)
 b.add(new T.SphereGeometry(.112,14,11).scale(.92,1.16,1),0,1.585,.008,'#fff',{vary:0});put(0,0);b.add(new T.ConeGeometry(.018,.045,5),0,1.575,.122,'#fff',{vary:0,rx:PI2});put(0,0)
 for(const s of [-1,1]){b.box(s*.040,1.600,.108,.022,.012,.012,'#fff',o);put(5,0)}
 if(fem){b.add(new T.SphereGeometry(.150,14,10).scale(1.02,1.02,.98),0,1.655,-.045,'#fff',{vary:0});put(3,0);b.add(new T.SphereGeometry(.105,12,8).scale(1.25,.8,.9),0,1.52,-.085,'#fff',{vary:0});put(3,0);tube([[1.72,.125,.125,-.03],[1.775,.118,.118,-.03],[1.785,.05,.05,-.03]],14);put(4,6)}
 else{b.add(new T.SphereGeometry(.122,14,8,0,6.2832,0,1.75).scale(1,1.12,1.06),0,1.605,-.018,'#fff',{vary:0});put(3,0);tube([[1.665,.215,.235],[1.680,.218,.238]],18);put(4,6);tube([[1.68,.132,.150],[1.76,.122,.142],[1.825,.090,.118],[1.815,.035,.09]],14);put(4,6);tube([[1.682,.136,.154],[1.715,.133,.151]],14,0,false);put(5,6)}
 const g=b.geo();g.setAttribute('aPL',new T.Float32BufferAttribute(part.flatMap((q,i)=>[q,limb[i]]),2));return g}
const PI2=Math.PI/2
export class Crowd{
 constructor(scene,cap=64){this.cap=cap;this.F=[];const C=['cTop','cLeg','cHat','cSkin']
  const head=`attribute vec2 aPL;attribute vec4 aSt;attribute vec3 cTop,cLeg,cHat,cSkin;vec3 rx(vec3 p,float y,float a){float c=cos(a),s=sin(a);p.y-=y;return vec3(p.x,p.y*c-p.z*s+y,p.y*s+p.z*c);}`
  // aSt: phase, stride, arms up, hat
  const body=f=>`{float l=aPL.y,ph=aSt.x,st=aSt.y,s=sin(ph)*st*.62;if(l<.5||l>5.5&&aSt.w>.5){}else if(l<2.5){float a=l<1.5?s:-s,q=l<1.5?cos(ph):-cos(ph);float kn=max(0.,-q)*st*.95;if(pos.y<.47){pos=rx(pos,.47,kn);nor=rx(nor,0.,kn);}pos=rx(pos,.86,-a);nor=rx(nor,0.,-a);}
   else if(l<4.5){float a=(l<3.5?-s:s)*.85;float up=aSt.z;if(pos.y<1.1){float el=-.18-st*.30-up*.5;pos=rx(pos,1.1,el);nor=rx(nor,0.,el);}a=mix(-a,-2.75+.30*sin(ph*2.+l),up);pos=rx(pos,1.33,a);nor=rx(nor,0.,a);}
   else if(l<5.5){float k=max(0.,1.-pos.y);pos.z+=k*sin(ph)*st*.16*sign(pos.x);pos.x*=1.+k*st*.10*cos(ph*2.);}else pos=vec3(0.,1.6,0.);
   pos.y+=abs(cos(ph))*st*.045-.03*st;if(l<.5||l>2.5)pos.z+=(pos.y-.9)*st*.10;
   float p=aPL.x;lin=p<.5?cSkin:p<1.5?cTop:p<2.5?cLeg:p<3.5?cHat*.28+vec3(.02,.01,.01):p<4.5?cHat:p<5.5?vec3(.035,.025,.04):p<6.5?vec3(.86,.78,.70):cHat*.8;}`
  for(const f of [0,1]){const g=figure(f),st=new T.InstancedBufferAttribute(new Float32Array(cap*4),4);st.setUsage(T.DynamicDrawUsage);g.setAttribute('aSt',st);const c=C.map(k=>{const a=new T.InstancedBufferAttribute(new Float32Array(cap*3),3);a.setUsage(T.DynamicDrawUsage);g.setAttribute(k,a);return a})
   const mat=paintWith({head,body:body(f),key:'crowd'+f});const m=new T.InstancedMesh(g,mat,cap);m.castShadow=m.receiveShadow=true;m.customDepthMaterial=mat.userData.depth;m.frustumCulled=false;m.count=0;scene.add(m);this.F.push({m,st,c,n:0})}
  this.D=[];this.M=new T.Matrix4();this.q=new T.Quaternion();this.p=new T.Vector3();this.s=new T.Vector3();this.e=new T.Euler()}
 dress(i,fem){const top=pick(fem?['#ee6f86','#f5b83a','#b9a1e0','#f07f48','#8f78d4','#6f8fd0','#d6455a','#f3a9b8','#e8c79a']:['#4e6a8c','#a8764a','#5c7f69','#7d6a94','#c9ae82','#4a5570','#8c4a48','#e4d3b6']),leg=pick(['#3a4256','#5c4a3a','#454a44','#54495a','#6b5a48']),hat=pick(fem?['#ee6f86','#f4e6d2','#f5b83a','#3b2420','#8f78d4','#8a4a2c']:['#6b5238','#4a5262','#33241e','#8a7450']),skin=pick(['#e3a886','#f0bd9a','#c98a64','#8a5638','#b0714c','#f0bd9a']);this.D[i]={c:[top,leg,hat,skin].map(lin),hat:rnd()<(fem?.45:.72)?1:0,s:fem?rnd(.94,1.01):rnd(1,1.08)}}
 begin(){for(const f of this.F)f.n=0}
 put(i,x,y,z,yaw,pitch,roll,phase,stride,up,fem){const f=this.F[fem?1:0],n=f.n++,d=this.D[i];if(n>=this.cap)return;f.m.setMatrixAt(n,this.M.compose(this.p.set(x,y,z),this.q.setFromEuler(this.e.set(pitch,yaw,roll,'YXZ')),this.s.setScalar(1.10*d.s)));f.st.setXYZW(n,phase,stride,up,d.hat);f.c.forEach((a,k)=>a.setXYZ(n,...d.c[k]))}
 flush(){for(const f of this.F){f.m.count=f.n;f.m.visible=f.n>0;f.m.instanceMatrix.needsUpdate=f.st.needsUpdate=true;for(const a of f.c)a.needsUpdate=true}}
}
// --- pigeons on the square. They leave when the shooting starts
export class Birds{
 constructor(scene,n=26){this.n=n;const b=new Build,w=[],put=v=>{while(w.length<b.p.length/3)w.push(v)};b.add(new T.SphereGeometry(.09,8,6).scale(.8,.8,1.7),0,.12,0,'#8f93ab',{vary:0});put(0);b.ball(0,.23,.13,.055,'#6d7391',{seg:7,rings:5,vary:0});put(0);b.add(new T.ConeGeometry(.018,.05,4),0,.225,.195,'#e08a5a',{rx:PI2,vary:0});put(0);b.box(0,.10,-.20,.09,.02,.14,'#5c617c',{vary:0});put(0)
  for(const s of [-1,1]){b.plate([[0,.09],[.20,.07],[.36,-.03],[.18,-.09],[0,-.08]].map(p=>[p[0]*s,p[1]]),.012,s*.05,.16,0,'#a9adc2',{rx:PI2,vary:0});put(s)}
  const g=b.geo();g.setAttribute('aW',new T.Float32BufferAttribute(w,1));this.st=new T.InstancedBufferAttribute(new Float32Array(n*2),2);g.setAttribute('aSt',this.st)
  const mat=paintWith({head:'attribute float aW;attribute vec2 aSt;',body:`{if(abs(aW)>.5){float f=aSt.y;float a=mix(-1.45,sin(aSt.x)*1.05,f);float x=abs(pos.x)-.05;pos.x=aW*(.05+x*cos(a));pos.y+=x*sin(a);}else if(aSt.y<.5&&pos.y>.17)pos.z+=.03*sin(aSt.x);}`,key:'bird'});this.m=new T.InstancedMesh(g,mat,n);this.m.castShadow=true;this.m.customDepthMaterial=mat.userData.depth;this.m.frustumCulled=false;scene.add(this.m);this.B=[];this.M=new T.Matrix4();this.q=new T.Quaternion();this.v=new T.Vector3();this.s=new T.Vector3(.80,.80,.80);this.e=new T.Euler()}
 reset(){this.B=[];for(let i=0;i<this.n;i++){const g=i<15?[-.4,-103.2]:[1.4,-120],a=rnd(6.28),r=Math.sqrt(rnd())*1.9;this.B.push({x:g[0]+Math.cos(a)*r,z:g[1]+Math.sin(a)*r*.8,y:0,yaw:rnd(6.28),ph:rnd(6),t:rnd(3),up:0,d:rnd(.25)})}}
 step(dt,fright,near){const B=this.B;for(let i=0;i<B.length;i++){const p=B[i];if(!p.up&&(fright||near(p.x,p.z))){p.up=1;p.w=p.d*(fright?1.6:.6);const a=Math.atan2(p.x+.2,p.z+108)+rnd(-.9,.9);p.vx=Math.sin(a)*rnd(4,7);p.vz=Math.cos(a)*rnd(4,7);p.vy=rnd(4.2,6);p.yaw=a}
   if(p.up){p.w-=dt;if(p.w<0){p.ph+=dt*34;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.vy=Math.max(2.4,p.vy-dt*1.4)}}else{p.t-=dt;p.ph+=dt*7;if(p.t<0){p.t=rnd(.4,2.6);p.go=rnd()<.6?.5:0;p.yaw+=rnd(-1.4,1.4)}if(p.go>0){p.go-=dt;p.x+=Math.sin(p.yaw)*dt*.45;p.z+=Math.cos(p.yaw)*dt*.45}}
   this.m.setMatrixAt(i,this.M.compose(this.v.set(p.x,p.y,p.z),this.q.setFromEuler(this.e.set(p.up&&p.w<0?-.25:0,p.yaw,0,'YXZ')),this.s));this.st.setXY(i,p.ph,p.up&&p.w<0?1:0)}
  this.m.count=B.length;this.m.visible=B.length>0&&B[0].y<40;this.m.instanceMatrix.needsUpdate=this.st.needsUpdate=true}
}
