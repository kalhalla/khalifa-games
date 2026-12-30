// The fedora man (Sunset City's rigged model) as agents, rivals and the target; their guns; and the crowd.
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js'
import {Build,lin,clamp,lerp,ease,rnd,pick,angTo,solid,paintWith} from './kit.js'
let G=null,geo=null,mats={},clips={}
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
 const {out,cloth}=dye(mesh.material.map,{black:[19,18,24,1.6],white:[238,230,220,.9],teal:[36,176,170,1.4]})
 geo=facet(mesh.geometry,mesh.skeleton.bones.findIndex(b=>/Head$/.test(b.name)),cloth);for(const k in out)mats[k]=new T.MeshLambertMaterial({map:out[k],emissive:0xffffff,emissiveMap:out[k],emissiveIntensity:.05,side:T.DoubleSide})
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
  this.model.traverse(o=>{if(o.isSkinnedMesh)this.mesh=o});this.mesh.geometry=geo;this.mesh.material=mats[suit].clone();this.mesh.castShadow=this.mesh.receiveShadow=true;this.mesh.receiveShadow=false;this.mesh.frustumCulled=false
  this.B={};this.model.traverse(o=>{if(o.isBone)this.B[o.name.replace(/^mixamorig:?/,'')]=o})
  this.mix=new T.AnimationMixer(this.model);this.act={};for(const k of ['Idle','Walking','Running','GetUp']){const a=this.mix.clipAction(clips[k]);a.play();a.setEffectiveWeight(k==='Idle'?1:0);this.act[k]=a}
  this.act.GetUp.setLoop(T.LoopOnce);this.act.GetUp.clampWhenFinished=true;this.act.Idle.time=rnd(3)
  this.w={Idle:1,Walking:0,Running:0,GetUp:0};this.crouch=0;this.aimW=0;this.gun={p:new T.Vector3(),q:new T.Quaternion()};this.muzzle=new T.Vector3();this.head=new T.Vector3()}
 // s: x y z yaw speed aim(0-1) aimDir crouch lean weapon down(0-1) up(getting up time or -1) recoil
 update(dt,s){
  const {B,w,act}=this,k=Math.min(1,dt*9);const run=clamp((s.speed-1.6)/2.2),walk=clamp(s.speed/1)*(1-run),lying=s.down>0&&s.up>=0,flat=s.down>0&&s.up<0
  const want={Idle:lying?0:Math.max(0,1-run-walk),Walking:lying?0:walk,Running:lying?0:run,GetUp:lying?1:0};for(const n in w){w[n]=lying?want[n]*Math.min(1,dt*14)+w[n]*(1-Math.min(1,dt*14)):lerp(w[n],want[n],k);act[n].setEffectiveWeight(w[n])}
  act.Running.timeScale=clamp(s.speed/(5*SCALE),.6,2.2);act.Walking.timeScale=clamp(s.speed/(1.5*SCALE),.7,2);if(lying){act.GetUp.paused=true;act.GetUp.time=s.up>=0?Math.min(clips.GetUp.duration-.01,s.up):0}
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
  this.mesh.material.emissive.setRGB(1+s.flash*14,1+s.flash*10,1+s.flash*8)
 }
 free(){this.scene.remove(this.root);this.mesh.material.dispose();this.mesh.skeleton.dispose()}
}
// --- guns: one instanced mesh for each kind. Barrel along +z, grip at the origin. Drawn large so they read on a phone
const STEEL='#59606c',DARK='#1c1d24',CHROME='#c9d3dc'
function gunGeo(k){const b=new Build,o={vary:0}
 if(k==='pistol'){b.box(0,-.14,-.03,.05,.17,.08,'#3a2215',{rx:.25}).box(0,.03,.1,.065,.085,.36,STEEL).add(new T.CylinderGeometry(.05,.05,.24,8),0,.075,.38,DARK,{rx:Math.PI/2})}
 if(k==='rifle'){b.box(0,-.05,.2,.07,.1,.95,'#6b4226').add(new T.CylinderGeometry(.03,.03,.9,8),0,.06,.95,CHROME,{rx:Math.PI/2}).add(new T.CylinderGeometry(.05,.05,.34,8),0,.15,.2,DARK,{rx:Math.PI/2}).box(0,-.12,-.4,.07,.2,.3,'#6b4226')}
 if(k==='minigun'){b.box(0,-.12,-.05,.24,.26,.5,STEEL).add(new T.CylinderGeometry(.15,.15,.18,12),0,.02,.26,DARK,{rx:Math.PI/2});for(let i=0;i<6;i++){const a=i/6*6.283;b.add(new T.CylinderGeometry(.032,.032,.95,6),Math.cos(a)*.09,.02+Math.sin(a)*.09,.78,CHROME,{rx:Math.PI/2})}b.add(new T.CylinderGeometry(.14,.14,.06,12),0,.02,1.1,STEEL,{rx:Math.PI/2}).add(new T.CylinderGeometry(.19,.19,.2,12),-.2,-.1,-.05,'#d8a63c',{rz:Math.PI/2}).box(0,.14,.05,.05,.12,.3,DARK)}
 if(k==='rocket'){b.add(new T.CylinderGeometry(.12,.12,1.5,10),0,.05,.05,'#7d8f5a',{rx:Math.PI/2}).add(new T.CylinderGeometry(.12,.2,.3,10),0,.05,-.78,DARK,{rx:Math.PI/2}).add(new T.ConeGeometry(.15,.42,10),0,.05,.98,'#e2483a',{rx:Math.PI/2}).box(0,-.2,.2,.06,.2,.08,DARK).box(-.14,.12,.25,.08,.12,.2,DARK)}
 return b.geo()}
export class Guns{
 constructor(scene){this.m={};for(const k of ['pistol','rifle','minigun','rocket']){const m=new T.InstancedMesh(gunGeo(k),solid,14);m.castShadow=true;m.frustumCulled=false;m.count=0;scene.add(m);this.m[k]=m}this.M=new T.Matrix4();this.S=new T.Vector3()}
 begin(){for(const k in this.m)this.m[k].count=0}
 put(k,p,q,s=1.25){const m=this.m[k];if(m.count>=14)return;m.setMatrixAt(m.count++,this.M.compose(p,q,this.S.setScalar(s)))}
 end(){for(const k in this.m){const m=this.m[k];m.visible=m.count>0;m.instanceMatrix.needsUpdate=true}}
}
// --- the crowd: one instanced figure whose limbs swing in the vertex shader
export class Crowd{
 constructor(scene,cap=64){
  const b=new Build,o={vary:0},part=[],limb=[];const put=(p,l)=>{const n=b.p.length/3;while(part.length<n){part.push(p);limb.push(l)}}
  b.box(0,.86,0,.40,.58,.24,'#fff',o);put(1,0);b.cyl(0,.42,0,.36,.20,.52,'#fff',{seg:8,vary:0});put(1,5)
  b.ball(0,1.62,0,.15,'#fff',{seg:8,rings:6,vary:0});put(0,0);b.ball(0,1.67,-.03,.165,'#fff',{seg:8,rings:5,vary:0});put(3,0)
  b.cyl(0,1.74,0,.25,.25,.03,'#fff',{seg:10,vary:0}).cyl(0,1.76,0,.16,.14,.13,'#fff',{seg:10,vary:0});put(4,6)
  for(const s of [-1,1]){b.box(s*.10,.08,0,.14,.80,.16,'#fff',o);put(2,s<0?1:2);b.box(s*.10,0,.04,.13,.09,.27,'#fff',o);put(5,s<0?1:2);b.box(s*.26,.80,0,.11,.60,.13,'#fff',o);put(1,s<0?3:4);b.box(s*.26,.70,0,.09,.12,.10,'#fff',o);put(0,s<0?3:4)}
  const g=b.geo();g.setAttribute('aPL',new T.Float32BufferAttribute(part.flatMap((p,i)=>[p,limb[i]]),2))
  this.st=new T.InstancedBufferAttribute(new Float32Array(cap*4),4);this.st.setUsage(T.DynamicDrawUsage);g.setAttribute('aSt',this.st)
  const C=['cTop','cLeg','cHat'].map(k=>{const a=new T.InstancedBufferAttribute(new Float32Array(cap*3),3);g.setAttribute(k,a);return a});this.C=C
  const head=`attribute vec2 aPL;attribute vec4 aSt;attribute vec3 cTop,cLeg,cHat;
   vec3 rx(vec3 p,float y,float a){float c=cos(a),s=sin(a);p.y-=y;return vec3(p.x,p.y*c-p.z*s+y,p.y*s+p.z*c);}`
  // aSt: phase, stride, arms up, 1 for a dress
  const body=`{float l=aPL.y,s=sin(aSt.x)*aSt.y;if(l<.5){}else if(l<2.5){float a=l<1.5?s:-s;pos=rx(pos,.88,a);nor=rx(nor,0.,a);}else if(l<4.5){float a=(l<3.5?-s:s)*.8;a=mix(a,-2.7+.35*sin(aSt.x*2.+l),aSt.z);pos=rx(pos,1.36,a);nor=rx(nor,0.,a);}
   else if(l<5.5){pos.z+=(1.-pos.y)*s*.25;if(aSt.w<.5)pos=vec3(0.,.9,0.);}else if(aSt.w>.5)pos=vec3((pos.xz*.62).x,pos.y+.02,(pos.xz*.62).y);
   pos.y+=abs(cos(aSt.x))*aSt.y*.06;
   float p=aPL.x;lin=p<.5?vec3(.72,.40,.26):p<1.5?cTop:p<2.5?mix(cLeg,vec3(.72,.40,.26),aSt.w):p<3.5?cHat*.35:p<4.5?cHat:vec3(.03);}`
  // built on the same paint, with the instance matrix applied by Three
  const mat=paintWith({head,body,key:'crowd'});this.mesh=new T.InstancedMesh(g,mat,cap);this.mesh.castShadow=true;this.mesh.receiveShadow=true;this.mesh.customDepthMaterial=mat.userData.depth;this.mesh.frustumCulled=false;this.mesh.count=0;scene.add(this.mesh);this.cap=cap;this.M=new T.Matrix4();this.q=new T.Quaternion();this.p=new T.Vector3();this.s=new T.Vector3();this.e=new T.Euler()}
 dress(i,fem){const top=pick(fem?['#ff8fa8','#ffd24a','#7fd6c8','#ff9d5c','#f6f0e4','#b9a2f0','#6fb7f2']:['#8aa0b8','#c49a6c','#7f9c86','#b7a7c9','#d8c7a4','#6f86a8']),leg=fem?top:pick(['#59657c','#7a6650','#5d6f66','#8a7f8f']),hat=pick(fem?['#ff8fa8','#f6f0e4','#ffd24a','#5b2f22']:['#8a6f52','#6c7788','#4c3528','#a08c6c']);[top,leg,hat].forEach((c,k)=>this.C[k].setXYZ(i,...lin(c)));for(const a of this.C)a.needsUpdate=true}
 put(i,x,y,z,yaw,pitch,roll,phase,stride,up,fem,s=1.08){this.mesh.setMatrixAt(i,this.M.compose(this.p.set(x,y,z),this.q.setFromEuler(this.e.set(pitch,yaw,roll,'YXZ')),this.s.setScalar(s)));this.st.setXYZW(i,phase,stride,up,fem?1:0)}
 flush(n){this.mesh.count=n;this.mesh.instanceMatrix.needsUpdate=true;this.st.needsUpdate=true}
}
