// turns companies into men and machines on the ground
import * as THREE from 'three';
import * as G from './world.js';
import {HULL,TUR,soldier,apache,ka52,geran,rocket,quadcopter} from './models.js';
import {puff,tracer,boom,column} from './fx.js';
import {scorch} from './city.js';
import * as S from './sound.js';
import {Field} from './ground.js';
const RES=2.6812,OW=Math.ceil(G.W/RES),OH=Math.ceil(G.H/RES),occ=new Uint8Array(OW*OH);
function fill(b,pts){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const [x,z] of pts){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
 for(let j=Math.max(0,(z0-G.Z0)/RES|0);j<=Math.min(OH-1,(z1-G.Z0)/RES);j++)for(let i=Math.max(0,(x0-G.X0)/RES|0);i<=Math.min(OW-1,(x1-G.X0)/RES);i++){const x=G.X0+(i+.5)*RES,z=G.Z0+(j+.5)*RES;let c=false;for(let a=0,p=pts.length-1;a<pts.length;p=a++){const A=pts[a],B=pts[p];if((A[1]>z)!==(B[1]>z)&&x<(B[0]-A[0])*(z-A[1])/(B[1]-A[1])+A[0])c=!c;}if(c)occ[j*OW+i]=1;}}
for(const b of G.rects){const c=Math.cos(b.a)/2,s=Math.sin(b.a)/2,w=b.w+1.2,d=b.d+1.2;fill(b,[[b.x+c*w-s*d,b.z+s*w+c*d],[b.x-c*w-s*d,b.z-s*w+c*d],[b.x-c*w+s*d,b.z-s*w-c*d],[b.x+c*w+s*d,b.z+s*w-c*d]]);}
for(const b of G.polys)fill(b,b.rings[0]);
const isOcc=(x,z)=>{const i=(x-G.X0)/RES|0,j=(z-G.Z0)/RES|0;return i<0||j<0||i>=OW||j>=OH?1:occ[j*OW+i];};
const bad=(x,z,r)=>isOcc(x,z)||G.kind(x,z)===3||(r>0&&(isOcc(x+r,z)||isOcc(x-r,z)||isOcc(x,z+r)||isOcc(x,z-r)));
function spot(x,z,r,hug){if(bad(x,z,r)){for(let q=3;q<40;q+=3)for(let k=0;k<8;k++){const a=k*.785+q,X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q;if(!bad(X,Z,r))return [X,Z];}return [x,z];}
 if(hug)for(let q=3;q<16;q+=2.6)for(let k=0;k<4;k++){const c=[1,0,-1,0][k],s=[0,1,0,-1][k];if(isOcc(x+c*q,z+s*q)&&q>3)return [x+c*(q-2.6),z+s*(q-2.6)];}return [x,z];}
const MEN={inf:1,para:1,at:1,rinf:1,vdv:1};
const h1=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s);};
const M4=new THREE.Matrix4(),V=new THREE.Vector3(),VX=new THREE.Vector3(),VY=new THREE.Vector3(),VZ=new THREE.Vector3(),C=new THREE.Color(),E=new THREE.Euler(),Qn=new THREE.Quaternion(),Sc=new THREE.Vector3();
export class Troops{
 constructor(scene,uTime){this.scene=scene;this.field=new Field(scene,bad);this.meshes={};this.v=new Map();this.corpse=[];this.wreck=[];this.fires=[];this.heli=new Map();this.uTime=uTime;
  const mat=new THREE.MeshLambertMaterial({vertexColors:true});
  for(const k in HULL){const n=k==='mor'?40:90;const h=new THREE.InstancedMesh(HULL[k],mat,n),t=TUR[k]?new THREE.InstancedMesh(TUR[k],mat,n):null;for(const m of [h,t])if(m){m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.setColorAt(0,C.set(1,1,1));m.instanceColor.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;m.count=0;scene.add(m);}this.meshes[k]={h,t,n};}
  const sm=new THREE.MeshLambertMaterial({vertexColors:true});sm.onBeforeCompile=s=>{s.uniforms.tt=uTime;s.vertexShader='attribute float aX;attribute float aW;uniform float tt;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;if(aW>0.&&aX>.5){float w=sin(tt*10.+aW*40.+(aX>1.5?3.14159:0.))*.75;float l=.84-position.y;transformed.z+=sin(w)*l;transformed.y+=(1.-cos(w))*l;}if(aW>0.)transformed.y+=abs(sin(tt*10.+aW*40.))*.05;');};
  this.men=[0,1].map(s=>{const near=soldier(s,false),far=soldier(s,true),m=new THREE.InstancedMesh(near,sm,1700);const w=new THREE.InstancedBufferAttribute(new Float32Array(1700),1).setUsage(THREE.DynamicDrawUsage);near.setAttribute('aW',w);far.setAttribute('aW',w);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.castShadow=true;m.count=0;m.near=near;m.far=far;m.aw=w;scene.add(m);return m;});
  const cg=soldier(0,true).clone();this.dead=new THREE.InstancedMesh(cg,new THREE.MeshLambertMaterial({vertexColors:true}),700);this.dead.count=0;this.dead.frustumCulled=false;this.dead.setColorAt(0,C.set(1,1,1));scene.add(this.dead);
  this.proj={};for(const [k,g,n] of [['rk',rocket(),80],['ger',geran(),16],['fpv',quadcopter(),24]]){const m=new THREE.InstancedMesh(g,mat,n);m.frustumCulled=false;m.count=0;scene.add(m);this.proj[k]=m;}
  this.hg=[apache(),ka52()];const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.translate(64,64);for(let i=0;i<4;i++){x.rotate(Math.PI/2);const g=x.createLinearGradient(0,0,60,0);x.fillStyle='rgba(14,15,18,.72)';x.beginPath();x.moveTo(0,0);x.arc(0,0,62,-.10,.10);x.fill();}x.fillStyle='rgba(20,22,27,.30)';x.beginPath();x.arc(0,0,62,0,7);x.fill();const t=new THREE.CanvasTexture(c);
  this.disc=new THREE.Mesh(new THREE.CircleGeometry(1,28).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,side:THREE.DoubleSide}));this.mat=mat;}
 reset(b){if(b)this.field.reset(b);this.v.clear();this.corpse=[];this.wreck=[];this.fires=[];for(const h of this.heli.values())this.scene.remove(h.g);this.heli.clear();}
 // white smoke from a tank's launchers when it is hit
 smokes(u,v){const e=v.e[Math.random()*v.e.length|0],y=G.ground(e.x,e.z);for(let i=-3;i<=3;i++){const a=e.h+i*.28,d=13+Math.random()*5;for(let k=0;k<2;k++)puff(e.x+Math.sin(a)*d,y+1+k*2,e.z-Math.cos(a)*d,(Math.random()-.5)*3,1.5,(Math.random()-.5)*3,7+Math.random()*3,6+Math.random()*3,6,.1+Math.random()*.3);puff(e.x+Math.sin(a)*3,y+3,e.z-Math.cos(a)*3,Math.sin(a)*26,3,-Math.cos(a)*26,.8,2,6);}}
 count(u){return MEN[u.type]?u.n:u.n;}
 layout(u,v){const inf=MEN[u.type],c=Math.cos(u.h),s=Math.sin(u.h),R=u.T.ur;v.lx=u.x;v.lz=u.z;v.lh=u.h;
  if(inf&&v.t&&v.t.pts.length){const P=v.t.pts,n=v.e.length;for(let i=0;i<n;i++){const p=P[(i*P.length/n|0)%P.length],e=v.e[i];e.tx=p[0]+(e.p-.5)*.9;e.tz=p[1]+(h1(i,2)-.5)*.9;e.pit=1;}return;}
  for(let i=0;i<v.e.length;i++){let a,b;if(inf){a=(h1(i,u.id)*2-1)*R*1.25;b=(h1(i,u.id+9)-.45)*R*1.25;}else{const n=v.e.length,row=i%2,k=(i-(n-1)/2);a=k*Math.min(19,R*2.3/n)+(h1(i,u.id)-.5)*6;b=(row?1:-.4)*20+(h1(i,3+u.id)-.5)*12;}
   const [x,z]=spot(u.x+c*a-s*b,u.z+s*a+c*b,inf?0:4.2,inf&&h1(i,u.id+4)<.75);const e=v.e[i];e.tx=x;e.tz=z;e.pit=0;}}
 view(u){let v=this.v.get(u.id);if(!v){v={e:[],tu:0};if(!u.side&&(u.type==='inf'||u.type==='at')&&!u.path.length&&this.bt<2){v.t=this.field.dig(u,this.bb);v.t0=1;}for(let i=0;i<u.n0;i++){const a=h1(i,u.id)*6.28,r=Math.sqrt(h1(i,u.id+5))*u.T.ur*.8;v.e.push({x:u.x+Math.cos(a)*r,z:u.z+Math.sin(a)*r,h:u.h,tx:u.x,tz:u.z,w:0,p:h1(i,u.id+7)});}this.layout(u,v);if(!u.side&&!u.path.length)for(const e of v.e){e.x=e.tx;e.z=e.tz;}this.v.set(u.id,v);}return v;}
 update(b,dt,cam,dist,real){
  this.bt=b.t;this.bb=b;const now=b.t,ms=Math.max(1.25,Math.min(3.0,dist/330)),vs=Math.max(1.12,Math.min(2.5,dist/560)),cx=cam.x,cz=cam.z,n={},mn=[0,0];for(const k in this.meshes)n[k]=0;const far=dist>620;
  for(const m of this.men){const g=far?m.far:m.near;if(m.geometry!==g)m.geometry=g;}
  for(const u of b.units){const v0=this.v.get(u.id);
   if(u.n<=0&&!v0)continue;const v=this.view(u);
   while(v.e.length>u.n){const e=v.e.pop();const vis=!u.side||u.seen>now-7;if(!vis)continue;if(u.T.veh)this.addWreck(u,e);else{this.corpse.push([e.x,e.z,e.p*6.28,u.side]);if(this.corpse.length>700)this.corpse.shift();this.dDirty=1;}}
   if(!v.e.length){this.v.delete(u.id);continue;}
   const inf=MEN[u.type],moving=u.mv>0;
   if(moving){v.was=1;v.t=null;v.t0=0;const T=u.trail,sp=inf?2.4:u.T.veh?17:6;
    for(let i=0;i<v.e.length;i++){const e=v.e[i];let back=(inf?(i>>1):i)*(inf?2.5:sp),k=T.length-1,x=u.x,z=u.z,px=u.x+Math.sin(u.h),pz=u.z-Math.cos(u.h);
     while(k>=0){const [a,c]=T[k],d=Math.hypot(a-x,c-z);if(d>=back&&d>0){const f=back/d;px=x;pz=z;x+=(a-x)*f;z+=(c-z)*f;back=0;break;}back-=d;px=x;pz=z;x=a;z=c;k--;}
     const dx=px-x,dz=pz-z,l=Math.hypot(dx,dz)||1,sd=inf?((i&1)?4.6:-4.6)+(e.p-.5)*3:(i&1?3.3:-3.3);if(back>0){e.tx=x+(e.p-.5)*50;e.tz=z+(h1(i,3)-.5)*50;}else{e.tx=x-dz/l*sd;e.tz=z+dx/l*sd;}}
   }else if(inf&&!v.t0&&u.dug>.6&&u.st!=='broken'&&G.urban(u.x,u.z)<.75){v.t0=1;v.t=this.field.dig(u,b);this.layout(u,v);}
   else if(v.was||Math.hypot(u.x-v.lx,u.z-v.lz)>16||Math.abs(Math.atan2(Math.sin(u.h-v.lh),Math.cos(u.h-v.lh)))>1){v.was=0;if(!v.t||Math.hypot(u.x-v.t.x,u.z-v.t.z)>110)this.layout(u,v);else{v.lx=u.x;v.lz=u.z;v.lh=u.h;}}
   const hid=u.side&&u.seen<now-6;const off=Math.hypot(u.x-cx,u.z-cz)>dist*2.2+500;
   const lim=(u.T.spd*1.45+(inf?1:2))*dt,tgt=u.tg&&u.tg.n>0?u.tg:null;
   const mesh=inf?null:this.meshes[u.type==='mor'?'mor':u.type];
   for(let i=0;i<v.e.length;i++){const e=v.e[i];let dx=e.tx-e.x,dz=e.tz-e.z,d=Math.hypot(dx,dz);
    if(d>160){e.x=e.tx;e.z=e.tz;d=0;}
    if(d>.6){const s=Math.min(d,lim*(d>30?1.6:1));e.x+=dx/d*s;e.z+=dz/d*s;if(!hid&&!off&&(u.T.veh||i%5===0)){e.td=(e.td||0)+s;const L=u.T.veh?2.5*vs:3.1;for(let q=0;e.td>L&&q<5;q++){e.td-=L;const bx=e.x-dx/d*e.td,bz=e.z-dz/d*e.td,ba=Math.atan2(dx,-dz);if(G.kind(bx,bz)!==3)u.T.veh?this.field.track(bx,bz,ba,3.5*Math.min(vs,1.5),L*1.04):this.field.foot(bx,bz,ba);}}const a=Math.atan2(dx,-dz);let q=a-e.h;q=Math.atan2(Math.sin(q),Math.cos(q));e.h+=q*Math.min(1,real*(inf?9:3.2));e.w=.01+e.p*.9;}
    else{e.w=0;const a=tgt?Math.atan2(tgt.x-e.x,-(tgt.z-e.z)):u.h+(e.p-.5)*.7;let q=a-e.h;q=Math.atan2(Math.sin(q),Math.cos(q));e.h+=q*Math.min(1,real*(inf?5:.7));}
    if(hid||off)continue;
    const y=G.ground(e.x,e.z);
    if(inf){const m=this.men[u.side],k=mn[u.side];if(k>=1700)continue;const pit=e.pit&&e.w===0;const prone=!pit&&e.w===0&&(u.sup>.3||u.dug>.4||tgt)&&e.p<.62;const cs=Math.cos(-e.h)*ms,sn=Math.sin(-e.h)*ms,A=m.instanceMatrix.array,o=k*16;
      if(prone){A[o]=cs;A[o+1]=0;A[o+2]=-sn;A[o+4]=-sn;A[o+5]=.28*ms;A[o+6]=-cs;A[o+8]=sn*.3;A[o+9]=ms*.96;A[o+10]=cs*.3;}
      else{A[o]=cs;A[o+1]=0;A[o+2]=-sn;A[o+4]=0;A[o+5]=ms;A[o+6]=0;A[o+8]=sn;A[o+9]=0;A[o+10]=cs;}
      A[o+3]=A[o+7]=A[o+11]=0;A[o+12]=e.x;A[o+13]=y+(prone?.25:pit?-.62*ms:0);A[o+14]=e.z;A[o+15]=1;m.aw.array[k]=e.w;mn[u.side]++;
    }else{const k=n[u.type]++;if(k>=mesh.n)continue;this.put(mesh,k,e.x,y,e.z,e.h,vs,tgt?Math.atan2(tgt.x-e.x,-(tgt.z-e.z)):e.h,e,real,1);
      if(u.type==='mor')for(let q=0;q<2;q++){const m=this.men[0],kk=mn[0];if(kk>=1700)break;const a=e.p*6+q*2.4;M4.makeRotationY(-a).scale(V.set(ms,ms,ms)).setPosition(e.x+Math.cos(a)*2*ms*.8,y,e.z+Math.sin(a)*2*ms*.8);m.setMatrixAt(kk,M4);m.aw.array[kk]=0;mn[0]++;}}
   }
   if(!hid&&!off&&dt>0&&u.T.arm&&now-u.hit<1&&now>(v.sm||0)){v.sm=now+16+Math.random()*12;this.smokes(u,v);}
   if(!hid&&!off&&dt>0)this.shootFx(u,v,dt,dist,inf,vs);
  }
  for(const w of this.wreck){const m=this.meshes[w.t];const k=n[w.t]++;if(k>=m.n)continue;this.put(m,k,w.x,G.ground(w.x,w.z)-.1,w.z,w.h,vs,w.h+w.r,w,1,.16);}
  for(const k in this.meshes){const m=this.meshes[k],c=Math.min(m.n,n[k]);for(const q of [m.h,m.t])if(q){q.count=c;if(c){q.instanceMatrix.needsUpdate=true;q.instanceColor.needsUpdate=true;}}}
  this.men.forEach((m,s)=>{m.count=mn[s];if(mn[s]){m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,mn[s]*16);m.instanceMatrix.needsUpdate=true;m.aw.clearUpdateRanges();m.aw.addUpdateRange(0,mn[s]);m.aw.needsUpdate=true;}});
  if(this.dDirty||this.ds!==ms){this.dDirty=0;this.ds=ms;this.corpse.forEach(([x,z,a,s],i)=>{M4.makeRotationFromEuler(E.set(-Math.PI/2,0,a,'XYZ'));M4.scale(V.set(ms*.95,ms*.95,ms*.8)).setPosition(x,G.ground(x,z)+.2,z);this.dead.setMatrixAt(i,M4);this.dead.setColorAt(i,s?C.setRGB(.7,.72,.7):C.setRGB(.9,.88,.85));});this.dead.count=this.corpse.length;this.dead.instanceMatrix.needsUpdate=true;this.dead.instanceColor.needsUpdate=true;}
  // fires and smoke columns, nearest first in spirit: anything off screen is skipped
  for(let i=this.fires.length-1;i>=0;i--){const f=this.fires[i];if(f.t<now){this.fires.splice(i,1);continue;}if(dt>0&&Math.random()<dt*f.k*(dist>1500?.45:.9)&&Math.hypot(f.x-cx,f.z-cz)<dist*2.4+700)column(f.x,f.y,f.z,f.s*(1+Math.min(1,dist/2500)),f.f>now);}
  this.field.flush();this.shots(b,dt,dist,cx,cz);this.helis(b,dt,real,dist);
 }
 put(m,k,x,y,z,h,s,th,e,real,shade){ // sit the hull on the slope, turn the turret on the target
  const c=Math.cos(h),n=Math.sin(h),q=3.2;VZ.set(-n,0,c);const f=G.ground(x+n*q,z-c*q),r=G.ground(x-n*q,z+c*q),l=G.ground(x-c*1.6,z-n*1.6),g=G.ground(x+c*1.6,z+n*1.6);
  VZ.set(-n*2*q,r-f,c*2*q).normalize();VX.set(c*3.2,g-l,n*3.2).normalize();VY.crossVectors(VZ,VX).normalize();VX.crossVectors(VY,VZ);
  M4.makeBasis(VX,VY,VZ).scale(V.set(s,s,s)).setPosition(x,(f+r)/2,z);m.h.setMatrixAt(k,M4);m.h.setColorAt(k,C.setRGB(shade,shade*.95,shade*.92));
  if(m.t){let a=th-h;a=Math.atan2(Math.sin(a),Math.cos(a));if(e.tr===undefined)e.tr=0;let d=a-e.tr;d=Math.atan2(Math.sin(d),Math.cos(d));e.tr+=d*Math.min(1,real*1.6);const O=TOFF[m.key]||[0,1.5,0];
   const ca=Math.cos(e.tr),sa=Math.sin(e.tr),ox=O[1],oz=O[2];V.set(x,(f+r)/2,z).addScaledVector(VY,ox*s).addScaledVector(VZ,oz*s);const nx=VX.clone().multiplyScalar(ca).addScaledVector(VZ,sa),nz=VZ.clone().multiplyScalar(ca).addScaledVector(VX,-sa);const p=V.clone();M4.makeBasis(nx,VY,nz).scale(Sc.set(s,s,s)).setPosition(p);m.t.setMatrixAt(k,M4);m.t.setColorAt(k,C.setRGB(shade,shade*.95,shade*.92));}
 }
 addWreck(u,e){this.wreck.push({t:u.type,x:e.x,z:e.z,h:e.h,r:(e.p-.5)*2.4,tr:(e.p-.5)*2.4});if(this.wreck.length>150)this.wreck.shift();const y=G.ground(e.x,e.z);boom(e.x,y+1,e.z,15,1);S.boom(e.x,e.z,.7);scorch(e.x,e.z,9,1);this.fire(e.x,y+2,e.z,5,75,45);}
 fire(x,y,z,s,t,f){if(this.fires.length>64)this.fires.shift();this.fires.push({x,y,z,s,t:this.now+t,f:this.now+f,k:1.5});}
 shootFx(u,v,dt,dist,inf,vs){
  const t=u.tg;if(!u.fire||!t||t.n<=0||!v.e.length)return;const tv=this.v.get(t.id);if(!tv||!tv.e.length)return;const uk=!u.side,rgb=uk?[1.3,.32,.16]:[.42,1.2,.42];
  const pick=()=>{const e=tv.e[Math.random()*tv.e.length|0];return [e.x+(Math.random()-.5)*7,e.z+(Math.random()-.5)*7];};
  const main=u.type==='cr3'||u.type==='t90'||u.type==='t80',mg=inf?13:main?3:16;
  let k=mg*dt*(dist>1300?.5:1);while(k>0&&Math.random()<k){k--;const e=v.e[Math.random()*v.e.length|0],[x,z]=pick(),y=G.ground(e.x,e.z)+(inf?1.6:3),d=Math.hypot(x-e.x,z-e.z);tracer(e.x,y,e.z,x,G.ground(x,z)+1+Math.random()*2,z,d/650,...rgb);if(Math.random()<.3)puff(e.x+Math.sin(e.h)*1.5,y,e.z-Math.cos(e.h)*1.5,0,0,0,.09,inf?1.3:2.4,3);if(Math.random()<.22)puff(x,G.ground(x,z)+.4,z,0,2.5,0,.8,1.7,1);S.crackle(e.x,e.z,inf?0:1);}
  if(main&&Math.random()<dt*v.e.length*.2){const e=v.e[Math.random()*v.e.length|0],[x,z]=pick(),y=G.ground(e.x,e.z)+2.2*vs,a=Math.atan2(x-e.x,-(z-e.z)),mx=e.x+Math.sin(a)*7*vs,mz=e.z-Math.cos(a)*7*vs,d=Math.hypot(x-e.x,z-e.z);tracer(mx,y,mz,x,G.ground(x,z)+1.5,z,d/1500,1.6,1.1,.5,1);puff(mx,y,mz,Math.sin(a)*8,0,-Math.cos(a)*8,.12,7,3);puff(mx,y,mz,Math.sin(a)*14,1,-Math.cos(a)*14,1.7,5,1);puff(e.x,y-1.4,e.z,0,1,0,1.4,7,1);boom(x,G.ground(x,z)+.6,z,7,0);scorch(x,z,4,.5);this.field.crater(x,z,3.4);S.gun(e.x,e.z);}
  if(u.type==='at'&&t.T.veh&&Math.random()<dt*.55){const e=v.e[Math.random()*v.e.length|0],[x,z]=pick();this.jav=(this.jav||[]);this.jav.push({x0:e.x,z0:e.z,x,z,t:0,l:Math.max(1.1,Math.hypot(x-e.x,z-e.z)/330)});puff(e.x,G.ground(e.x,e.z)+1.5,e.z,0,1,0,1.6,4,1);S.whoosh(e.x,e.z);}
 }
 shots(b,dt,dist,cx,cz){
  const n={rk:0,ger:0,fpv:0},t=b.t,big=Math.max(1,Math.min(3.2,dist/520));
  const put=(k,x,y,z,dx,dy,dz,s)=>{const m=this.proj[k];if(n[k]>=m.instanceMatrix.count)return;VZ.set(-dx,-dy,-dz).normalize();VX.set(0,1,0).cross(VZ).normalize();VY.crossVectors(VZ,VX);M4.makeBasis(VX,VY,VZ).scale(V.set(s,s,s)).setPosition(x,y,z);m.setMatrixAt(n[k]++,M4);};
  for(const s of b.shots){if(t<s.t0)continue;const a=Math.min(1,(t-s.t0)/(s.t1-s.t0)),gy=G.ground(s.x,s.z);
   if(s.kind==='he'||s.kind==='mor'){if(!s.str&&s.t1-t<.4){s.str=1;tracer(s.x+40*(s.side?1:-1),gy+(s.kind==='he'?330:240),s.z+(s.side?-60:60),s.x,gy,s.z,.4,1.5,1.2,.8,1);if(s.i%5===0)S.whistle(s.x,s.z);}continue;}
   const pos=q=>{if(s.kind==='isk'){const h=1900*Math.pow(1-q,1.15);return [s.x+(1-q)*900,gy+h,s.z-(1-q)*620];}
    if(s.kind==='kal'||s.kind==='ger'){const f=q<.93?0:(q-.93)/.07,X0=s.kind==='kal'?2500:2300;return [s.x+(1-q)*X0,gy*(f)+(1-f)*(Math.max(gy,60)+(s.kind==='kal'?95:120)),s.z-(1-q)*1700];}
    if(s.kind==='fpv'){const w=Math.sin(q*22+s.ox)*7*(1-q);return [s.x0+(s.x-s.x0)*q+w,G.ground(s.x0+(s.x-s.x0)*q,s.z0+(s.z-s.z0)*q)*1+(q<.88?26:26*(1-q)/.12)+1+w*.4,s.z0+(s.z-s.z0)*q-w];}
    const D=Math.hypot(s.x-s.x0,s.z-s.z0);return [s.x0+(s.x-s.x0)*q,G.ground(s.x0,s.z0)*(1-q)+gy*q+4*q*(1-q)*D*(s.kind==='gm'?.42:s.kind==='tos'?.16:.24),s.z0+(s.z-s.z0)*q];};
   if(s.tu){const u=b.units.find(q=>q.id===s.tu);if(u&&u.n>0){s.x+=(u.x+s.ox-s.x)*Math.min(1,dt*3);s.z+=(u.z+s.oz-s.z)*Math.min(1,dt*3);}}
   const p=pos(a),q=pos(Math.min(1,a+.01)),dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2];s.p=p;if(a>=1)continue;
   if(s.kind==='fpv')put('fpv',p[0],p[1],p[2],dx,dy*.3,dz,2.2*big);else if(s.kind==='ger')put('ger',p[0],p[1],p[2],dx,dy,dz,1.9*big);else put('rk',p[0],p[1],p[2],dx,dy,dz,(s.kind==='isk'?2.6:s.kind==='kal'?1.9:1)*big);
   if(dt>0&&s.kind!=='fpv'&&s.kind!=='ger'&&s.kind!=='kal'){const m=s.kind==='isk'?2:1;for(let i=0;i<m;i++)puff(p[0],p[1],p[2],0,0,0,s.kind==='grad'?.9:1.8,(s.kind==='isk'?9:4)*Math.sqrt(big),1);puff(p[0],p[1],p[2],0,0,0,.12,(s.kind==='isk'?12:5)*Math.sqrt(big),3);}
   if(s.kind==='ger'&&Math.random()<dt*2)S.buzz(p[0],p[2]);
  }
  if(this.jav)for(let i=this.jav.length-1;i>=0;i--){const j=this.jav[i];j.t+=dt/j.l;const q=Math.min(1,j.t),x=j.x0+(j.x-j.x0)*q,z=j.z0+(j.z-j.z0)*q,y=G.ground(j.x0,j.z0)*(1-q)+G.ground(j.x,j.z)*q+4*q*(1-q)*95*(q>.5?1.1:1)+2;puff(x,y,z,0,0,0,.9,2.4,1);puff(x,y,z,0,0,0,.1,3,3);if(j.t>=1){boom(j.x,G.ground(j.x,j.z)+1,j.z,9,0);S.boom(j.x,j.z,.3);this.jav.splice(i,1);}}
  for(const k in n){this.proj[k].count=n[k];if(n[k])this.proj[k].instanceMatrix.needsUpdate=true;}
 }
 helis(b,dt,real,dist){const live=new Set(),s=Math.max(1.5,Math.min(4.2,dist/300));
  for(const h of b.helis){live.add(h.id);let v=this.heli.get(h.id);if(!v){const g=new THREE.Group(),m=new THREE.Mesh(this.hg[h.side],this.mat);m.castShadow=true;g.add(m);const d=this.disc.clone();d.position.set(0,h.side?3.5:3.35,h.side?.5:.6);d.scale.setScalar(7.3);g.add(d);v={g,d:[d],x:h.x,z:h.z,h:h.h,y:120};if(h.side){const e=d.clone();e.position.y=4.6;g.add(e);v.d.push(e);}this.scene.add(g);this.heli.set(h.id,v);}
   const k=Math.min(1,dt*5);v.x+=(h.x-v.x)*k;v.z+=(h.z-v.z)*k;let a=h.h-v.h;a=Math.atan2(Math.sin(a),Math.cos(a));v.h+=a*Math.min(1,dt*4);const y=G.ground(v.x,v.z)+58+h.i*14+Math.sin(b.t*1.3+h.i*2)*2.5;v.y+=(y-v.y)*Math.min(1,dt*1.5);v.g.position.set(v.x,v.y,v.z);v.g.scale.setScalar(s);v.g.rotation.set(-(h.sp||0)*.24,-v.h,a*.5,'YXZ');v.d.forEach((d,i)=>d.rotation.y+=(i?-1:1)*real*29);if(dt>0)S.rotor(v.x,v.z);
   if(h.fire&&h.tg&&dt>0&&Math.random()<dt*9){const t=this.v.get(h.tg.id);if(t&&t.e.length){const e=t.e[Math.random()*t.e.length|0];tracer(v.x,v.y,v.z,e.x+(Math.random()-.5)*9,G.ground(e.x,e.z)+1,e.z+(Math.random()-.5)*9,.35,1.4,.9,.4);S.crackle(v.x,v.z,1);}}}
  for(const [id,v] of this.heli)if(!live.has(id)){this.scene.remove(v.g);this.heli.delete(id);}
 }
 // one-off happenings from the battle
 event(e,b,dist){this.now=b.t;
  if(e.k==='boom'){const y=G.ground(e.x,e.z),big=e.r>24;boom(e.x,y,e.z,e.kind==='mor'?11:e.kind==='fpv'?9:e.r*.82,big);if(e.r>44)for(let i=0;i<10;i++)puff(e.x+(Math.random()-.5)*e.r,y+4,e.z+(Math.random()-.5)*e.r,(Math.random()-.5)*20,20+Math.random()*30,(Math.random()-.5)*20,9+Math.random()*5,e.r*(.5+Math.random()*.4),0,.2);if(e.kind==='tos')for(let i=0;i<14;i++)puff(e.x+(Math.random()-.5)*e.r*1.4,y+3+Math.random()*12,e.z+(Math.random()-.5)*e.r*1.4,0,9,0,1.4+Math.random(),24,2,Math.random()*.3);scorch(e.x,e.z,e.r*.34+3,.7);{const q={he:9,mor:5,gm:12,grad:7,tos:13,isk:26,kal:20,ger:10,fpv:3.6}[e.kind];if(q)this.field.crater(e.x,e.z,q);}S.boom(e.x,e.z,Math.min(1.5,e.r/34));return e.r/40;}
  if(e.k==='burn'){this.field.rubble(e.b);const q=e.b,y=(q.y??G.ground(q.x,q.z));this.fire(q.x,y+Math.min(22,q.h*.55),q.z,Math.min(12,5+q.h*.3),110,60);for(let i=0;i<8;i++)puff(q.x+(Math.random()-.5)*20,y+q.h*.4,q.z+(Math.random()-.5)*20,(Math.random()-.5)*14,5,(Math.random()-.5)*14,4+Math.random()*3,12+q.h*.5,1);}
  if(e.k==='launch'){const s=e.s;if(!s.far&&s.kind!=='fpv'){const u=b.units.find(u=>u.type===SRC[s.kind]&&u.side===s.side&&u.n>0),v=u&&this.v.get(u.id);if(v&&v.e.length){const q=v.e[s.i%v.e.length],y=G.ground(q.x,q.z)+4;s.x0=q.x;s.z0=q.z;puff(q.x,y,q.z,0,0,0,.14,s.kind==='mor'?4:11,3);puff(q.x,y,q.z,(Math.random()-.5)*6,2,(Math.random()-.5)*6,2.2,s.kind==='mor'?3:8,1);S.gun(q.x,q.z,s.kind==='mor'?.4:1);}}
   if(s.kind==='isk')S.siren();}
  if(e.k==='inter'){const p=e.s.p||[e.s.x,300,e.s.z];const u=b.units.find(u=>u.side===0&&u.type==='ad'&&u.n>0);if(u)for(let i=0;i<26;i++){const q=i/26,x=u.x+(p[0]-u.x)*q,z=u.z+(p[2]-u.z)*q,y=G.ground(u.x,u.z)+(p[1]-G.ground(u.x,u.z))*Math.pow(q,.7);puff(x,y,z,0,0,0,2.6,6,1,q*.05);}boom(p[0],p[1],p[2],22,1);S.boom(p[0],p[2],.8);}
  if(e.k==='sam'){const v=this.heli.get(e.h.id);if(v){for(let i=0;i<16;i++){const q=i/16;puff(e.u.x+(v.x-e.u.x)*q,G.ground(e.u.x,e.u.z)+(v.y-G.ground(e.u.x,e.u.z))*q,e.u.z+(v.z-e.u.z)*q,0,0,0,2,3.5,1);}boom(v.x,v.y,v.z,10,0);S.boom(v.x,v.z,.4);}}
  if(e.k==='down'){const v=this.heli.get(e.h.id);if(v){boom(v.x,v.y,v.z,18,1);boom(v.x,G.ground(v.x,v.z),v.z,20,1);S.boom(v.x,v.z,1);this.fire(v.x,G.ground(v.x,v.z)+2,v.z,7,90,50);scorch(v.x,v.z,12,1);}}
  if(e.k==='hell'){const v=this.heli.get(e.h.id),t=this.v.get(e.u.id);if(v&&t&&t.e.length){const q=t.e[Math.random()*t.e.length|0];for(let i=0;i<14;i++){const f=i/14;puff(v.x+(q.x-v.x)*f,v.y+(G.ground(q.x,q.z)-v.y)*f,v.z+(q.z-v.z)*f,0,0,0,1.2,2.6,1,f*.3);}boom(q.x,G.ground(q.x,q.z)+1,q.z,10,0);S.whoosh(v.x,v.z);S.boom(q.x,q.z,.4);}}
  if(e.k==='dud')puff(e.x,G.ground(e.x,e.z)+1,e.z,0,3,0,1.2,4,1);
  return 0;}
}
const SRC={he:'archer',mor:'mor',gm:'mlrs',tos:'tos'};
export const TOFF={cr3:[0,1.55,.1],boxer:[0,2.36,-.6],ajax:[0,1.85,.3],archer:[0,1.7,3.4],mlrs:[0,1.3,.6],ad:[0,1.25,1.2],t90:[0,1.32,-.1],t80:[0,1.32,-.1],bmp3:[0,1.75,-.3],btr:[0,2.0,-.9],tos:[0,1.32,.1]};
export function keyMeshes(t){for(const k in t.meshes)t.meshes[k].key=k;}
