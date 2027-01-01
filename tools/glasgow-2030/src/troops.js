// turns companies into men and machines on the ground
import * as THREE from 'three';
import * as G from './world.js';
import {HULL,TUR,HULLN,TURN,soldier,apache,ka52,geran,rocket,quadcopter} from './models.js';
import {puff,tracer,boom,column,flame,flash} from './fx.js';
import {manDown,carApart,chunks,streamer,setScale,SOIL,BRICK,METAL} from './debris.js';
import {scorch,U} from './city.js';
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
  // paint: white wash worn thin over green, road muck low down, snow lying on top, soot on a wreck
  const mv=new THREE.MeshLambertMaterial({vertexColors:true});mv.onBeforeCompile=s=>{s.uniforms.nz=U.noise;s.vertexShader='varying vec3 vL,vN0;varying float vI;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position;vN0=normal;\n#ifdef USE_INSTANCING_COLOR\nvI=instanceColor.r;\n#else\nvI=1.;\n#endif');
   s.fragmentShader='varying vec3 vL,vN0;varying float vI;uniform sampler2D nz;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {vec2 uv=abs(vN0.y)>.6?vL.xz:abs(vN0.x)>.6?vL.zy:vL.xy;float a=texture2D(nz,uv*.060+.13).r,b=texture2D(nz,uv*.33).g,d=texture2D(nz,uv*1.3).g;vec3 c=diffuseColor.rgb;float lum=max(c.r,max(c.g,c.b));
    if(vI>.5){float pt=step(.145,lum)*step(lum,.42);c*=.86+.3*b;c=mix(c,vec3(.66,.69,.72)*(.86+.22*b),pt*smoothstep(.0,.06,a*.66+b*.34-(vI>.97?.47:.56))*smoothstep(.16,.40,d+.1)*.9);
     c=mix(c,vec3(.30,.27,.235)*(.7+.5*b),smoothstep(1.35,.35,vL.y)*smoothstep(.25,.6,b+.2)*.62*step(abs(vN0.y),.7));
     c=mix(c,vec3(.86,.89,.93),smoothstep(.55,.8,vN0.y)*smoothstep(.50,.60,a*.5+b*.5)*.85*step(.9,vL.y+.6));}
    else{c=mix(vec3(.022,.020,.020),vec3(.20,.085,.040),smoothstep(.48,.68,a*.6+b*.4)*.75)*(.6+d*.8);c=mix(c,vec3(.30,.29,.28),smoothstep(.62,.72,b)*.35);}
    diffuseColor.rgb=c;}`);};this.mv=mv;
  const ghost=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});
  const mk=(g,m,n,cast,rec)=>{if(!g)return null;const o=new THREE.InstancedMesh(g,m,n);o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(rec){o.setColorAt(0,C.set(1,1,1));o.instanceColor.setUsage(THREE.DynamicDrawUsage);}o.frustumCulled=false;o.castShadow=cast;o.receiveShadow=rec;o.count=0;scene.add(o);return o;};
  for(const k in HULL){const n=k==='mor'?40:110;this.meshes[k]={key:k,n,h:mk(HULL[k],mv,n,true,true),t:mk(TUR[k],mv,n,true,true)};if(k!=='mor')this.meshes[k].N={key:k,n:36,h:mk(HULLN[k],mv,36,false,true),t:mk(TURN[k],mv,36,false,true),S:{h:mk(HULL[k],ghost,36,true,false),t:mk(TUR[k],ghost,36,true,false)}};}
  const sm=new THREE.MeshLambertMaterial({vertexColors:true});const pose='vec3 transformed=position;'+`if(aW>0.&&aX>.5&&aX<2.5){float w=sin(tt*10.+aW*40.+(aX>1.5?3.14159:0.))*.75;float l=.84-position.y;transformed.z+=sin(w)*l;transformed.y+=(1.-cos(w))*l;if(l>.38&&sin(w)>0.)transformed.y+=(l-.38)*sin(w)*.7;}
    if(aW>0.)transformed.y+=abs(sin(tt*10.+aW*40.))*.05;
    if(aW<-.5&&aW>-1.5){if(aX<.5||aX>2.5)transformed.y-=.40;else if(aX<1.5){if(position.y>.47){float l=.90-position.y;transformed.z=-l+(position.y-.68)*0.;transformed.y=.50-position.z;}else transformed.z-=.43;}else{if(position.y>.47)transformed.y-=.40;else{float l=.47-position.y;transformed.z=.05+l;transformed.y=.09+position.z*.4;}}}
    if(aW<-1.5&&aX>2.5){transformed.y=1.235+(-.24-position.z)+.42;transformed.z=-.30+(position.y-1.235)*.9;}
    if(aW<-1.5&&aX>.5&&aX<2.5)transformed.x+=(aX<1.5?-1.:1.)*(.9-position.y)*.22;`;
  sm.onBeforeCompile=s=>{s.uniforms.tt=uTime;s.uniforms.nz=U.noise;s.vertexShader='attribute float aX;attribute float aW;uniform float tt;varying vec3 vL;\n'+s.vertexShader.replace('#include <begin_vertex>',pose+'vL=position;');
   s.fragmentShader='varying vec3 vL;uniform sampler2D nz;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{float a=texture2D(nz,vec2(vL.x+vL.z,vL.y)*.42).r,b=texture2D(nz,vec2(vL.x-vL.z,vL.y)*1.5).g;diffuseColor.rgb*=.74+.34*smoothstep(.46,.54,a)+.26*b;}');};
  const gd=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});gd.onBeforeCompile=s=>{s.uniforms.tt=uTime;s.vertexShader='attribute float aX;attribute float aW;uniform float tt;\n'+s.vertexShader.replace('#include <begin_vertex>',pose);};
  const mm=(gs,m,n,cast,rec)=>{const o=new THREE.InstancedMesh(gs[0],m,n),w=new THREE.InstancedBufferAttribute(new Float32Array(n),1).setUsage(THREE.DynamicDrawUsage);for(const g of gs)g.setAttribute('aW',w);o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);o.frustumCulled=false;o.castShadow=cast;o.receiveShadow=rec;o.customDepthMaterial=gd;o.count=0;o.aw=w;o.cap=n;o.gs=gs;scene.add(o);return o;};
  this.men=[0,1].map(s=>mm([soldier(s,1),soldier(s,2)],sm,1700,true,false));this.menN=[0,1].map(s=>{const o=mm([soldier(s,0)],sm,420,false,true);o.S=mm([soldier(s,1)],ghost,420,true,false);return o;});
  this.bl=[];this.later=[];this.bf=[];
  this.proj={};for(const [k,g,n] of [['rk',rocket(),80],['ger',geran(),16],['fpv',quadcopter(),24]]){const m=new THREE.InstancedMesh(g,mat,n);m.frustumCulled=false;m.count=0;scene.add(m);this.proj[k]=m;}
  this.hg=[apache(),ka52()];const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.translate(64,64);for(let i=0;i<4;i++){x.rotate(Math.PI/2);const g=x.createLinearGradient(0,0,60,0);x.fillStyle='rgba(14,15,18,.72)';x.beginPath();x.moveTo(0,0);x.arc(0,0,62,-.10,.10);x.fill();}x.fillStyle='rgba(20,22,27,.30)';x.beginPath();x.arc(0,0,62,0,7);x.fill();const t=new THREE.CanvasTexture(c);
  this.disc=new THREE.Mesh(new THREE.CircleGeometry(1,28).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,side:THREE.DoubleSide}));this.mat=mat;}
 reset(b){if(b)this.field.reset(b);this.v.clear();this.bl=[];this.later=[];this.bf=[];this.wreck=[];this.fires=[];for(const h of this.heli.values())this.scene.remove(h.g);this.heli.clear();}
 // white smoke from a tank's launchers when it is hit
 smokes(u,v){const e=v.e[Math.random()*v.e.length|0],y=G.ground(e.x,e.z);for(let i=-3;i<=3;i++){const a=e.h+i*.28,d=13+Math.random()*5;for(let k=0;k<2;k++)puff(e.x+Math.sin(a)*d,y+1+k*2,e.z-Math.cos(a)*d,(Math.random()-.5)*3,1.5,(Math.random()-.5)*3,7+Math.random()*3,6+Math.random()*3,6,.1+Math.random()*.3);puff(e.x+Math.sin(a)*3,y+3,e.z-Math.cos(a)*3,Math.sin(a)*26,3,-Math.cos(a)*26,.8,2,6);}}
 count(u){return MEN[u.type]?u.n:u.n;}
 layout(u,v){const inf=MEN[u.type],c=Math.cos(u.h),s=Math.sin(u.h),R=u.T.ur;v.lx=u.x;v.lz=u.z;v.lh=u.h;
  if(inf&&v.t&&v.t.pts.length){const P=v.t.pts,n=v.e.length;for(let i=0;i<n;i++){const p=P[(i*P.length/n|0)%P.length],e=v.e[i];e.tx=p[0]+(e.p-.5)*.9;e.tz=p[1]+(h1(i,2)-.5)*.9;e.pit=1;}return;}
  for(let i=0;i<v.e.length;i++){let a,b;if(inf){a=(h1(i,u.id)*2-1)*R*1.25;b=(h1(i,u.id+9)-.45)*R*1.25;}else{const n=v.e.length,row=i%2,k=(i-(n-1)/2);a=k*Math.min(19,R*2.3/n)+(h1(i,u.id)-.5)*6;b=(row?1:-.4)*20+(h1(i,3+u.id)-.5)*12;}
   const [x,z]=spot(u.x+c*a-s*b,u.z+s*a+c*b,inf?0:4.2,inf&&h1(i,u.id+4)<.75);const e=v.e[i];e.tx=x;e.tz=z;e.pit=0;}}
 view(u){let v=this.v.get(u.id);if(!v){v={e:[],tu:0};if(!u.side&&(u.type==='inf'||u.type==='at')&&!u.path.length&&this.bt<2){v.t=this.field.dig(u,this.bb);v.t0=1;}for(let i=0;i<u.n0;i++){const a=h1(i,u.id)*6.28,r=Math.sqrt(h1(i,u.id+5))*u.T.ur*.8;v.e.push({x:u.x+Math.cos(a)*r,z:u.z+Math.sin(a)*r,h:u.h,tx:u.x,tz:u.z,w:0,p:h1(i,u.id+7)});}this.layout(u,v);if(!u.side&&!u.path.length)for(const e of v.e){e.x=e.tx;e.z=e.tz;}this.v.set(u.id,v);}return v;}
 update(b,dt,cam,dist,real){
  this.bt=b.t;this.bb=b;const now=b.t,ms=Math.max(1.4,Math.min(3.0,dist/330)),vs=Math.max(1.22,Math.min(2.5,dist/560)),cx=cam.x,cz=cam.z,n={},mn=[0,0];for(const k in this.meshes)n[k]=0;setScale(ms);const fg=dist>620?1:0,nn={},mc=[0,0],nR=dist*1.05+70;for(const k in this.meshes)nn[k]=0;
  for(const m of this.men)if(m.geometry!==m.gs[fg])m.geometry=m.gs[fg];
  for(let i=this.later.length-1;i>=0;i--)if(this.later[i].t<=now){const f=this.later[i].f;this.later.splice(i,1);f();}
  this.bl=this.bl.filter(q=>now-q.t<1.3);
  for(const u of b.units){const v0=this.v.get(u.id);
   if(u.n<=0&&!v0)continue;const v=this.view(u);
   while(v.e.length>u.n){ // the ones nearest the burst are the ones it takes
    let at=-1,hit=null,bq=1.45;for(const q of this.bl)if(Math.hypot(q.x-u.x,q.z-u.z)<u.T.ur*1.6+q.r+30)for(let i=0;i<v.e.length;i++){const d=Math.hypot(v.e[i].x-q.x,v.e[i].z-q.z)/q.r;if(d<bq){bq=d;at=i;hit=q;}}
    if(at<0)at=Math.random()*v.e.length|0;const e=v.e.splice(at,1)[0];if(u.side&&u.seen<=now-7)continue;
    if(u.T.veh)this.addWreck(u,e);else if(MEN[u.type]){if(manDown(u.side,e.x,e.z,ms,hit)===2)this.field.stain(e.x,e.z);}}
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
   const mesh=inf?null:this.meshes[u.type];
   for(let i=0;i<v.e.length;i++){const e=v.e[i];let dx=e.tx-e.x,dz=e.tz-e.z,d=Math.hypot(dx,dz);
    if(d>160){e.x=e.tx;e.z=e.tz;d=0;}
    if(d>.6){const s=Math.min(d,lim*(d>30?1.6:1));e.x+=dx/d*s;e.z+=dz/d*s;if(!hid&&!off&&(u.T.veh||i%5===0)){e.td=(e.td||0)+s;const L=u.T.veh?2.5*vs:3.1;for(let q=0;e.td>L&&q<5;q++){e.td-=L;const bx=e.x-dx/d*e.td,bz=e.z-dz/d*e.td,ba=Math.atan2(dx,-dz);if(G.kind(bx,bz)!==3)u.T.veh?this.field.track(bx,bz,ba,3.5*Math.min(vs,1.5),L*1.04):this.field.foot(bx,bz,ba);}}const a=Math.atan2(dx,-dz);let q=a-e.h;q=Math.atan2(Math.sin(q),Math.cos(q));e.h+=q*Math.min(1,real*(inf?9:3.2));e.w=.01+e.p*.9;}
    else{e.w=0;const a=tgt?Math.atan2(tgt.x-e.x,-(tgt.z-e.z)):u.h+(e.p-.5)*.7;let q=a-e.h;q=Math.atan2(Math.sin(q),Math.cos(q));e.h+=q*Math.min(1,real*(inf?5:.7));}
    if(hid||off)continue;
    const y=G.ground(e.x,e.z);
    const close=dist<250&&Math.hypot(e.x-cx,e.z-cz)<nR;
    if(inf){const nr=close&&mc[u.side]<420,m=nr?this.menN[u.side]:this.men[u.side],k=nr?mc[u.side]++:mn[u.side]++;if(k>=m.cap)continue;const pit=e.pit&&e.w===0;const prone=!pit&&e.w===0&&(u.sup>.3||u.dug>.4||tgt)&&e.p<.5,kneel=!pit&&!prone&&e.w===0&&(tgt||u.sup>.15||u.dug>.2)&&e.p<.84;const cs=Math.cos(-e.h)*ms,sn=Math.sin(-e.h)*ms,A=m.instanceMatrix.array,o=k*16;
      if(prone){A[o]=cs;A[o+1]=0;A[o+2]=-sn;A[o+4]=-sn;A[o+5]=.10*ms;A[o+6]=-cs;A[o+8]=sn*.1;A[o+9]=ms;A[o+10]=cs*.1;}
      else{A[o]=cs;A[o+1]=0;A[o+2]=-sn;A[o+4]=0;A[o+5]=ms;A[o+6]=0;A[o+8]=sn;A[o+9]=0;A[o+10]=cs;}
      A[o+3]=A[o+7]=A[o+11]=0;A[o+12]=e.x;A[o+13]=y+(prone?.22*ms:pit?-.62*ms:0);A[o+14]=e.z;A[o+15]=1;m.aw.array[k]=prone?-2:kneel?-1:e.w;
      if(nr){m.S.instanceMatrix.array.set(A.subarray(o,o+16),o);m.S.aw.array[k]=m.aw.array[k];}
    }else{const nr=close&&mesh.N&&nn[u.type]<36,me=nr?mesh.N:mesh,k=nr?nn[u.type]++:n[u.type]++;if(k>=me.n)continue;this.put(me,k,e.x,y,e.z,e.h,vs,tgt?Math.atan2(tgt.x-e.x,-(tgt.z-e.z)):e.h,e,real,u.side?.94:1);
      if(u.type==='mor')for(let q=0;q<2;q++){const m=this.men[0],kk=mn[0];if(kk>=m.cap)break;const a=e.p*6+q*2.4;M4.makeRotationY(-a).scale(V.set(ms,ms,ms)).setPosition(e.x+Math.cos(a)*2*ms*.8,y,e.z+Math.sin(a)*2*ms*.8);m.setMatrixAt(kk,M4);m.aw.array[kk]=0;mn[0]++;}}
   }
   if(!hid&&!off&&dt>0&&u.T.arm&&now-u.hit<1&&now>(v.sm||0)){v.sm=now+16+Math.random()*12;this.smokes(u,v);}
   if(!hid&&!off&&dt>0)this.shootFx(u,v,dt,dist,inf,vs);
  }
  for(const w of this.wreck){const M=this.meshes[w.t],nr=M.N&&dist<250&&Math.hypot(w.x-cx,w.z-cz)<nR&&nn[w.t]<36,m=nr?M.N:M,k=nr?nn[w.t]++:n[w.t]++;if(k>=m.n)continue;this.put(m,k,w.x,G.ground(w.x,w.z)-.1,w.z,w.h,vs,w.h+w.r,w,1,.16);}
  const fin=(m,c)=>{for(const q of [m.h,m.t,m.S&&m.S.h,m.S&&m.S.t])if(q){q.count=c;if(c){q.instanceMatrix.needsUpdate=true;if(q.instanceColor)q.instanceColor.needsUpdate=true;}}};
  for(const k in this.meshes){const m=this.meshes[k];fin(m,Math.min(m.n,n[k]));if(m.N)fin(m.N,Math.min(36,nn[k]));}
  const fm=(m,c)=>{m.count=c=Math.min(c,m.cap);if(c){m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,c*16);m.instanceMatrix.needsUpdate=true;m.aw.clearUpdateRanges();m.aw.addUpdateRange(0,c);m.aw.needsUpdate=true;}};
  for(const s of [0,1]){fm(this.men[s],mn[s]);fm(this.menN[s],mc[s]);fm(this.menN[s].S,mc[s]);}
  if(dt>0)this.burning(dt,dist,cx,cz,now);
  // fires and smoke columns, nearest first in spirit: anything off screen is skipped
  for(let i=this.fires.length-1;i>=0;i--){const f=this.fires[i];if(f.t<now){this.fires.splice(i,1);continue;}if(dt>0&&Math.random()<dt*f.k*(dist>1500?.45:.9)&&Math.hypot(f.x-cx,f.z-cz)<dist*2.4+700){if(f.lick&&f.f>now&&dist<700)for(let q=0;q<5;q++)flame(f.x+(Math.random()-.5)*4,f.y-.6+Math.random()*1.2,f.z+(Math.random()-.5)*4,1.4+Math.random()*2);column(f.x,f.y,f.z,f.s*(1+Math.min(1,dist/2500)),f.f>now);}}
  this.field.flush();this.shots(b,dt,dist,cx,cz);this.helis(b,dt,real,dist);
 }
 put(m,k,x,y,z,h,s,th,e,real,shade){ // sit the hull on the slope, turn the turret on the target
  const c=Math.cos(h),n=Math.sin(h),q=3.2;VZ.set(-n,0,c);const f=G.ground(x+n*q,z-c*q),r=G.ground(x-n*q,z+c*q),l=G.ground(x-c*1.6,z-n*1.6),g=G.ground(x+c*1.6,z+n*1.6);
  VZ.set(-n*2*q,r-f,c*2*q).normalize();VX.set(c*3.2,g-l,n*3.2).normalize();VY.crossVectors(VZ,VX).normalize();VX.crossVectors(VY,VZ);
  M4.makeBasis(VX,VY,VZ).scale(V.set(s,s,s)).setPosition(x,(f+r)/2,z);m.h.setMatrixAt(k,M4);m.h.setColorAt(k,C.setRGB(shade,shade*.97,shade*.95));if(m.S)m.S.h.setMatrixAt(k,M4);
  if(m.t&&e.fly){ // blown off: it turns over in the air and lies where it fell
   const q=e.fly,t=Math.min(Math.max(0,this.bt-q.t0),q.tl);V.set(q.x+q.vx*t,q.y+q.vy*t-8*t*t,q.z+q.vz*t);Qn.setFromAxisAngle(VX.set(q.ax,0,q.az),q.w*t/q.tl);M4.compose(V,Qn,Sc.set(s,s,s));m.t.setMatrixAt(k,M4);m.t.setColorAt(k,C.setRGB(shade,shade*.97,shade*.95));if(m.S)m.S.t.setMatrixAt(k,M4);return;}
  if(m.t){let a=th-h;a=Math.atan2(Math.sin(a),Math.cos(a));if(e.tr===undefined)e.tr=0;let d=a-e.tr;d=Math.atan2(Math.sin(d),Math.cos(d));e.tr+=d*Math.min(1,real*1.6);const O=TOFF[m.key]||[0,1.5,0];
   const ca=Math.cos(e.tr),sa=Math.sin(e.tr),ox=O[1],oz=O[2];V.set(x,(f+r)/2,z).addScaledVector(VY,ox*s).addScaledVector(VZ,oz*s);const nx=VX.clone().multiplyScalar(ca).addScaledVector(VZ,sa),nz=VZ.clone().multiplyScalar(ca).addScaledVector(VX,-sa);const p=V.clone();M4.makeBasis(nx,VY,nz).scale(Sc.set(s,s,s)).setPosition(p);m.t.setMatrixAt(k,M4);m.t.setColorAt(k,C.setRGB(shade,shade*.97,shade*.95));if(m.S)m.S.t.setMatrixAt(k,M4);}
 }
 addWreck(u,e){const y=G.ground(e.x,e.z),w={t:u.type,x:e.x,z:e.z,h:e.h,r:(e.p-.5)*2.4,tr:(e.p-.5)*2.4},heavy=u.T.arm>=.7,now=this.now=this.bt;this.wreck.push(w);if(this.wreck.length>150)this.wreck.shift();
  const big=heavy?30:24;boom(e.x,y+1,e.z,big,1,1.35);carApart(e.x,y,e.z,1.25,u.type!=='boxer'&&u.type!=='btr');chunks(e.x,y+.5,e.z,18,15,.7,SOIL);S.boom(e.x,e.z,1.3);scorch(e.x,e.z,11,1);this.field.crater(e.x,e.z,6);this.bl.push({x:e.x,z:e.z,r:15,t:now});
  if(TUR[u.type]&&Math.random()<(heavy?.72:.45)){const a=Math.random()*6.283,v=3+Math.random()*9,vy=17+Math.random()*13,q={x:e.x,y:y+2.2,z:e.z,vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy,t0:now,ax:Math.cos(a+1.57),az:Math.sin(a+1.57)};let t=.3;for(;t<6;t+=.04)if(q.y+vy*t-8*t*t<G.ground(q.x+q.vx*t,q.z+q.vz*t)+.55)break;q.tl=t;q.w=(Math.random()<.55?3.1416:6.1)+6.283*(Math.random()*1.6|0);w.fly=q;
   for(let i=0;i<14;i++){const k=i/14*t;puff(q.x+q.vx*k,q.y+vy*k-8*k*k,q.z+q.vz*k,0,1,0,1.6,3.4,0,k);if(i<8)puff(q.x+q.vx*k,q.y+vy*k-8*k*k,q.z+q.vz*k,0,0,0,.45,3,2,k);}
   this.later.push({t:now+t,f:()=>{const X=q.x+q.vx*t,Z=q.z+q.vz*t;chunks(X,G.ground(X,Z),Z,12,8,.5,SOIL);for(let i=0;i<8;i++)puff(X,G.ground(X,Z)+.5,Z,(Math.random()-.5)*16,3,(Math.random()-.5)*16,1.8,4,1);S.boom(X,Z,.35);}});
   // the ammunition burns out through the turret ring
   for(let i=0;i<58;i++){const k=.25+i*.062;puff(e.x+(Math.random()-.5)*.7,y+2.4,e.z+(Math.random()-.5)*.7,(Math.random()-.5)*3,24*(1-i/75)+Math.random()*9,(Math.random()-.5)*3,.55+Math.random()*.35,2.1+Math.random()*1.5,2,k);}}
  for(let i=0;i<(heavy?3:2);i++)this.later.push({t:now+1.4+i*1.9+Math.random()*2.2,f:()=>{const a=Math.random()*6.283;boom(e.x+Math.cos(a),y+1.5,e.z+Math.sin(a),9+Math.random()*6,0,1.3);chunks(e.x,y+2,e.z,10,15,.35,METAL,.8);for(let k=0;k<3;k++){const b=Math.random()*6.283;streamer(e.x,y+2,e.z,Math.cos(b)*13,17+Math.random()*9,Math.sin(b)*13,.8,1);}S.boom(e.x,e.z,.6);}});
  this.fire(e.x,y+2,e.z,5.5,95,70,1);}
 fire(x,y,z,s,t,f,lick){if(this.fires.length>64)this.fires.shift();this.fires.push({x,y,z,s,t:this.now+t,f:this.now+f,k:1.5,lick});}
 // a point on the face of a building: where its windows are
 face(b,up){let x,z,nx,nz;if(b.w){const c=Math.cos(b.a),s=Math.sin(b.a),e=Math.random()<.5?1:-1;if(Math.random()<.82){const o=(Math.random()-.5)*b.w*.92;nx=-s*e;nz=c*e;x=b.x+c*o+nx*b.d/2;z=b.z+s*o+nz*b.d/2;}else{const o=(Math.random()-.5)*b.d*.8;nx=c*e;nz=s*e;x=b.x-s*o+nx*b.w/2;z=b.z+c*o+nz*b.w/2;}}
  else{const r=b.rings[0],i=Math.random()*r.length|0,p=r[i],q=r[(i+1)%r.length],t=Math.random();x=p[0]+(q[0]-p[0])*t;z=p[1]+(q[1]-p[1])*t;const l=Math.hypot(x-b.x,z-b.z)||1;nx=(x-b.x)/l;nz=(z-b.z)/l;}
  const fl=Math.max(1,Math.floor(b.h/3.3)),y=(b.y??G.ground(b.x,b.z))+(Math.floor(Math.random()*fl)+.62)*3.3*up;return [x,y,z,nx,nz];}
 burning(dt,dist,cx,cz,now){const lim=Math.min(1,900/Math.max(300,dist));let live=0;
  for(let i=this.bf.length-1;i>=0;i--){const f=this.bf[i],b=f.b;if(f.t<now){this.bf.splice(i,1);continue;}if(Math.hypot(b.x-cx,b.z-cz)>dist*1.5+160)continue;if(++live>14)break;
   const size=Math.min(2.2,.7+(b.w||30)*(b.d||20)/400),near=dist<750,k=(near?30:5)*size*dt*(f.down?.8:1),y0=b.y??G.ground(b.x,b.z);
   for(let n=k;n>0&&Math.random()<n;n--){
    if(f.down){const w=(b.w||30)*.42,d=(b.d||24)*.42,c=Math.cos(b.a||0),s=Math.sin(b.a||0),u=(Math.random()-.5)*2*w,v=(Math.random()-.5)*2*d,sd=(f.sd=f.sd||Array.from({length:5},()=>[(Math.random()-.5)*2*w,(Math.random()-.5)*2*d]))[Math.random()*5|0],U=sd[0]+(Math.random()-.5)*5,Vv=sd[1]+(Math.random()-.5)*4,x=b.x+c*U-s*Vv,z=b.z+s*U+c*Vv;flame(x,G.ground(x,z)+.3,z,1.4+Math.random()*2.8);if(Math.random()<.22)puff(x,y0+4,z,0,4,0,5+Math.random()*3,5+Math.random()*4,0);}
    else if(Math.random()<.62){if(!f.win||Math.random()<.012)f.win=Array.from({length:9},()=>this.face(b,1));const [x,y,z,nx,nz]=f.win[Math.random()*9|0];flame(x+nx*.4+(Math.random()-.5)*.8,y-1,z+nz*.4+(Math.random()-.5)*.8,1+Math.random()*1.5);if(Math.random()<.26)puff(x+nx*.8,y+2.2,z+nz*.8,nx*2,5,nz*2,3+Math.random()*2,2.2+Math.random()*2.2,0);}
    else{const w=(b.w||24)*.42,c=Math.cos(b.a||0),s=Math.sin(b.a||0),u=(f.seat=f.seat||[Math.random()*2-1,Math.random()*2-1,Math.random()*2-1])[Math.random()*3|0]*w+(Math.random()-.5)*5.5,o=(Math.random()-.5)*4,x=b.x+c*u-s*o,z=b.z+s*u+c*o,y=y0+b.h+(b.rh||0)*(1-Math.abs(o)/5);flame(x,y-.9,z,1.6+Math.random()*3);if(Math.random()<.3)puff(x,y+3,z,0,6,0,7+Math.random()*4,6+Math.random()*6,0);}
    if(Math.random()<.35){const [x,y,z,nx,nz]=this.face(b,1);puff(x,y,z,nx*5,9+Math.random()*9,nz*5,1.4+Math.random(),.22,3);}}}}
 shootFx(u,v,dt,dist,inf,vs){
  const t=u.tg;if(!u.fire||!t||t.n<=0||!v.e.length)return;const tv=this.v.get(t.id);if(!tv||!tv.e.length)return;const uk=!u.side,rgb=uk?[1.3,.32,.16]:[.42,1.2,.42];
  const pick=()=>{const e=tv.e[Math.random()*tv.e.length|0];return [e.x+(Math.random()-.5)*7,e.z+(Math.random()-.5)*7];};
  const main=u.type==='cr3'||u.type==='t90'||u.type==='t80',mg=inf?13:main?3:16;
  let k=mg*dt*(dist>1300?.5:1);while(k>0&&Math.random()<k){k--;const e=v.e[Math.random()*v.e.length|0],[x,z]=pick(),y=G.ground(e.x,e.z)+(inf?1.6:3),d=Math.hypot(x-e.x,z-e.z);tracer(e.x,y,e.z,x,G.ground(x,z)+1+Math.random()*2,z,d/650,...rgb);if(Math.random()<.3)puff(e.x+Math.sin(e.h)*1.5,y,e.z-Math.cos(e.h)*1.5,0,0,0,.09,inf?1.3:2.4,3);if(Math.random()<.22)puff(x,G.ground(x,z)+.4,z,0,2.5,0,.8,1.7,1);S.crackle(e.x,e.z,inf?0:1);}
  if(main&&Math.random()<dt*v.e.length*.2){const e=v.e[Math.random()*v.e.length|0],[x,z]=pick(),y=G.ground(e.x,e.z)+2.2*vs,a=Math.atan2(x-e.x,-(z-e.z)),mx=e.x+Math.sin(a)*7*vs,mz=e.z-Math.cos(a)*7*vs,d=Math.hypot(x-e.x,z-e.z);tracer(mx,y,mz,x,G.ground(x,z)+1.5,z,d/1500,1.6,1.1,.5,1);puff(mx,y,mz,Math.sin(a)*8,0,-Math.cos(a)*8,.12,7,3);puff(mx,y,mz,Math.sin(a)*14,1,-Math.cos(a)*14,1.7,5,1);puff(e.x,y-1.4,e.z,0,1,0,1.4,7,1);boom(x,G.ground(x,z)+.6,z,11,0);chunks(x,G.ground(x,z)+.5,z,9,13,.32,SOIL,.15);this.bl.push({x,z,r:9,t:this.bt});flash(mx,y,mz,260);scorch(x,z,4,.5);this.field.crater(x,z,3.4);S.gun(e.x,e.z);}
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
  if(this.jav)for(let i=this.jav.length-1;i>=0;i--){const j=this.jav[i];j.t+=dt/j.l;const q=Math.min(1,j.t),x=j.x0+(j.x-j.x0)*q,z=j.z0+(j.z-j.z0)*q,y=G.ground(j.x0,j.z0)*(1-q)+G.ground(j.x,j.z)*q+4*q*(1-q)*95*(q>.5?1.1:1)+2;puff(x,y,z,0,0,0,.9,2.4,1);puff(x,y,z,0,0,0,.1,3,3);if(j.t>=1){boom(j.x,G.ground(j.x,j.z)+1,j.z,14,0);this.bl.push({x:j.x,z:j.z,r:10,t:b.t});S.boom(j.x,j.z,.3);this.jav.splice(i,1);}}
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
  if(e.k==='boom'){const y=G.ground(e.x,e.z),big=e.r>24,K={he:34,mor:19,gm:50,grad:31,tos:62,isk:88,kal:74,ger:38,fpv:13}[e.kind]||e.r;boom(e.x,y,e.z,K,big||e.kind==='mor',e.kind==='tos'?1.6:1);this.bl.push({x:e.x,z:e.z,r:Math.max(9,e.r),t:b.t});
   if(dist<1400){chunks(e.x,y+.5,e.z,big?34:13,K*.72,K*.022,SOIL,.12);const n=e.r>40?16:big?8:3;for(let i=0;i<n;i++){const a=i/n*6.283+Math.random()*.6,v=K*(.42+Math.random()*.5);streamer(e.x,y+1,e.z,Math.cos(a)*v,K*(.5+Math.random()*.55),Math.sin(a)*v,K*.038,i%3!==2);}}
   if(e.r>44){ // the great ones: a second roll of fire and a column that stands over the city
    for(let i=0;i<26;i++){const a=Math.random()*6.283,q=Math.random()*K*.35;puff(e.x+Math.cos(a)*q,y+4+Math.random()*K*.25,e.z+Math.sin(a)*q,Math.cos(a)*K*.5,K*(.5+Math.random()*.9),Math.sin(a)*K*.5,1.3+Math.random()*1.1,K*(.2+Math.random()*.2),2,.08+Math.random()*.22);}
    for(let i=0;i<26;i++)puff(e.x+(Math.random()-.5)*K*.35,y+K*.3+i*K*.055,e.z+(Math.random()-.5)*K*.35,(Math.random()-.5)*14,16+Math.random()*26,(Math.random()-.5)*14,11+Math.random()*8,K*(.26+Math.random()*.26),0,.35+i*.05);chunks(e.x,y+1,e.z,60,K*.7,1.5,SOIL,.25);}
   scorch(e.x,e.z,e.r*.34+3,.7);{const q={he:9,mor:5,gm:12,grad:7,tos:13,isk:26,kal:20,ger:10,fpv:3.6}[e.kind];if(q)this.field.crater(e.x,e.z,q);}S.boom(e.x,e.z,Math.min(1.8,e.r/26));return e.r/22;}
  if(e.k==='chip'&&dist<1100){const q=e.b,y=q.y??G.ground(q.x,q.z),dx=e.x-q.x,dz=e.z-q.z,l=Math.hypot(dx,dz)||1,r=Math.min(l,(q.d||20)*.5+1),x=q.x+dx/l*r,z=q.z+dz/l*r,h=y+q.h*(.3+Math.random()*.5);chunks(x,h,z,10+e.v*60|0,10,.42,BRICK,.05,.7);for(let i=0;i<5;i++)puff(x,h,z,dx/l*9+(Math.random()-.5)*8,2,dz/l*9+(Math.random()-.5)*8,2.6+Math.random()*1.6,4+Math.random()*4,1);}
  if(e.k==='alight'){if(this.bf.length>60)this.bf.shift();this.bf.push({b:e.b,t:e.t});}
  if(e.k==='burn'){const q=e.b,y=q.y??G.ground(q.x,q.z),w=q.w||34,d=q.d||28,c=Math.cos(q.a||0),sn=Math.sin(q.a||0),at=(u,v)=>[q.x+c*u-sn*v,q.z+sn*u+c*v],R=Math.random;
   for(let i=this.bf.length-1;i>=0;i--)if(this.bf[i].b===q)this.bf.splice(i,1);this.bf.push({b:q,t:b.t+115,down:0});const F=this.bf[this.bf.length-1];
   // first a burst inside that blows the windows and roof out
   const n=Math.max(1,Math.min(4,Math.round(w/16)));for(let i=0;i<n;i++){const [x,z]=at((i+.5)/n*w-w/2,0);boom(x,y+q.h*.45,z,Math.min(26,10+q.h*.7),i===0,1.2);}
   chunks(q.x,y+q.h*.8,q.z,46,19,.62,BRICK,.12);for(let i=0;i<7;i++){const a=R()*6.283;streamer(q.x,y+q.h,q.z,Math.cos(a)*15,15+R()*13,Math.sin(a)*15,1.3,1);}
   // then it comes down, floor by floor, and the dust rolls up the street
   for(let k=0;k<3;k++)this.later.push({t:b.t+.45+k*.6,f:()=>{for(let i=0;i<4;i++){const [x,z]=at((R()-.5)*w,(R()-.5)*d);chunks(x,y+q.h*(.7-k*.2),z,7,7,.75,BRICK,.05,.5);}for(let i=0;i<9;i++){const [x,z]=at((R()-.5)*w,(R()-.5)*d);puff(x,y+q.h*(.6-k*.18),z,(R()-.5)*18,2,(R()-.5)*18,4+R()*3,5+R()*6,i%3?1:5);}S.boom(q.x,q.z,.55);}});
   this.later.push({t:b.t+1.5,f:()=>{F.down=1;this.field.rubble(q);for(let i=0;i<30;i++){const a=i/30*6.283,[x,z]=at(Math.cos(a)*w*.45,Math.sin(a)*d*.45),v=15+R()*17;puff(x,y+1.5,z,Math.cos(a+(q.a||0))*v,2.5+R()*4,Math.sin(a+(q.a||0))*v,5+R()*4.5,6+R()*7,i%4?1:5);}}});
   this.fire(q.x,y+Math.min(14,q.h*.5),q.z,Math.min(12,5+q.h*.3),150,90);}
  if(e.k==='launch'){const s=e.s;if(!s.far&&s.kind!=='fpv'){const u=b.units.find(u=>u.type===SRC[s.kind]&&u.side===s.side&&u.n>0),v=u&&this.v.get(u.id);if(v&&v.e.length){const q=v.e[s.i%v.e.length],y=G.ground(q.x,q.z)+4;s.x0=q.x;s.z0=q.z;puff(q.x,y,q.z,0,0,0,.14,s.kind==='mor'?4:11,3);puff(q.x,y,q.z,(Math.random()-.5)*6,2,(Math.random()-.5)*6,2.2,s.kind==='mor'?3:8,1);S.gun(q.x,q.z,s.kind==='mor'?.4:1);}}
   if(s.kind==='isk')S.siren();}
  if(e.k==='inter'){const p=e.s.p||[e.s.x,300,e.s.z];const u=b.units.find(u=>u.side===0&&u.type==='ad'&&u.n>0);if(u)for(let i=0;i<26;i++){const q=i/26,x=u.x+(p[0]-u.x)*q,z=u.z+(p[2]-u.z)*q,y=G.ground(u.x,u.z)+(p[1]-G.ground(u.x,u.z))*Math.pow(q,.7);puff(x,y,z,0,0,0,2.6,6,1,q*.05);}boom(p[0],p[1],p[2],22,1);S.boom(p[0],p[2],.8);}
  if(e.k==='sam'){const v=this.heli.get(e.h.id);if(v){for(let i=0;i<16;i++){const q=i/16;puff(e.u.x+(v.x-e.u.x)*q,G.ground(e.u.x,e.u.z)+(v.y-G.ground(e.u.x,e.u.z))*q,e.u.z+(v.z-e.u.z)*q,0,0,0,2,3.5,1);}boom(v.x,v.y,v.z,10,0);S.boom(v.x,v.z,.4);}}
  if(e.k==='down'){const v=this.heli.get(e.h.id);if(v){boom(v.x,v.y,v.z,26,1);carApart(v.x,v.y,v.z,1.4,1);boom(v.x,G.ground(v.x,v.z),v.z,26,1);S.boom(v.x,v.z,1);this.fire(v.x,G.ground(v.x,v.z)+2,v.z,7,90,50);scorch(v.x,v.z,12,1);}}
  if(e.k==='hell'){const v=this.heli.get(e.h.id),t=this.v.get(e.u.id);if(v&&t&&t.e.length){const q=t.e[Math.random()*t.e.length|0];for(let i=0;i<14;i++){const f=i/14;puff(v.x+(q.x-v.x)*f,v.y+(G.ground(q.x,q.z)-v.y)*f,v.z+(q.z-v.z)*f,0,0,0,1.2,2.6,1,f*.3);}boom(q.x,G.ground(q.x,q.z)+1,q.z,16,0);this.bl.push({x:q.x,z:q.z,r:10,t:b.t});S.whoosh(v.x,v.z);S.boom(q.x,q.z,.4);}}
  if(e.k==='dud')puff(e.x,G.ground(e.x,e.z)+1,e.z,0,3,0,1.2,4,1);
  return 0;}
}
const SRC={he:'archer',mor:'mor',gm:'mlrs',tos:'tos'};
export const TOFF={cr3:[0,1.55,.1],boxer:[0,2.36,-.6],ajax:[0,1.85,.3],archer:[0,1.7,3.4],mlrs:[0,1.3,.6],ad:[0,1.25,1.2],t90:[0,1.32,-.1],t80:[0,1.32,-.1],bmp3:[0,1.75,-.3],btr:[0,2.0,-.9],tos:[0,1.32,.1]};
export function keyMeshes(t){for(const k in t.meshes)t.meshes[k].key=k;}
