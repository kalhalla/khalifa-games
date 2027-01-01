// things thrown by explosions. Each piece flies, lands and stays, worked out by the graphics chip from where and when it started
import * as THREE from 'three';
import * as G from './world.js';
import {Kit} from './kit.js';
import {bodyParts,soldier} from './models.js';
import {puff} from './fx.js';
const D={},R=(a=1)=>(Math.random()-.5)*2*a;let uT,uS={value:1.25};export const setScale=v=>uS.value=v;
class Pool{constructor(scene,geo,n,man,lie){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',geo.attributes.position);g.setAttribute('normal',geo.attributes.normal);g.setAttribute('color',geo.attributes.color);g.instanceCount=0;this.g=g;this.n=n;this.i=0;this.a={};this.man=man;
  for(const k of ['iP','iV','iS','iC']){const b=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,b);this.a[k]=b;}
  const m=new THREE.MeshLambertMaterial({vertexColors:true});m.onBeforeCompile=s=>{s.uniforms.tT=uT;s.uniforms.uS=uS;
   s.vertexShader=`attribute vec4 iP,iV,iS,iC;uniform float tT,uS;varying float vHot;
   vec3 spin(vec3 v,vec3 k,float a){return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a));}
`+s.vertexShader.replace('#include <color_vertex>','vColor=color*iC.rgb;').replace('#include <beginnormal_vertex>',`float T=max(0.,tT-iP.w),tf=min(T,iV.w),bo=clamp(T-iV.w,0.,.45);float h1=fract(iS.w*7.13),h2=fract(iS.w*3.77);
   ${lie?`float a1=h1*6.283;vec3 ax=vec3(cos(a1),0.,sin(a1));float tn=1.5708+6.2832*floor(iV.w*1.1+h2*.6);float an=tn*(iV.w>.05?tf/iV.w:1.);`
        :`vec3 ax=normalize(vec3(h1-.5,h2-.5,fract(iS.w*11.3)-.5)+.001);float an=(tf+bo)*(5.+h2*13.)+iS.w*20.;`}
   vec3 objectNormal=spin(normal,ax,an);${lie?'objectNormal=spin(objectNormal,vec3(0.,1.,0.),iS.w*40.);':''}`)
    .replace('#include <begin_vertex>',`vec3 L=position*iS.xyz${man?'*uS':''};L=spin(L,ax,an);${lie?'L=spin(L,vec3(0.,1.,0.),iS.w*40.);':''}
   vec3 transformed=L+iP.xyz+vec3(iV.x,0.,iV.z)*(tf+bo*.28)+vec3(0.,iV.y*tf-8.*tf*tf+${lie?'.6':'2.6'}*bo*(1.-bo/.45),0.);
   vHot=iC.a*exp(-T*1.1);if(T<=0.)transformed=vec3(0.,-999.,0.);`);
   s.fragmentShader='varying float vHot;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(3.,1.1,.25),clamp(vHot,0.,1.));');};
  const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.receiveShadow=true;scene.add(o);this.lo=n;this.hi=-1;}
 add(x,y,z,vx,vy,vz,sx,sy,sz,c,hot,rest,delay=0){let t=0,X=x,Y=y,Z=z;const st=.05;for(;t<7;t+=st){X=x+vx*t;Z=z+vz*t;Y=y+vy*t-8*t*t;if(Y<G.ground(X,Z)+rest&&(vy-16*t<0||t===0))break;}
  const k=this.i*4,a=this.a;a.iP.array.set([x,y,z,uT.value+delay],k);a.iV.array.set([vx,vy,vz,t],k);a.iS.array.set([sx,sy,sz,Math.random()],k);a.iC.array.set([c[0],c[1],c[2],hot],k);this.lo=Math.min(this.lo,this.i);this.hi=Math.max(this.hi,this.i);this.i=(this.i+1)%this.n;this.g.instanceCount=Math.max(this.g.instanceCount,this.hi+1);return t;}
 flush(){if(this.hi<0)return;for(const k in this.a){const b=this.a[k];b.clearUpdateRanges();b.addUpdateRange(this.lo*4,(this.hi-this.lo+1)*4);b.needsUpdate=true;}this.lo=this.n;this.hi=-1;}
 clear(){this.i=0;this.g.instanceCount=0;}}
export function initDebris(scene,t){uT=t;const b=new Kit();b.box(0,0,0,1,1,1,[1,1,1]);D.chunk=new Pool(scene,b.geo(),4200);
 const p=new Kit();p.prism([[-.5,-.05],[-.3,.07],[.4,.05],[.5,-.06]],1,0,[1,1,1],.2);p.box(.2,.07,0,.2,.08,.5,[.6,.6,.6]);D.plate=new Pool(scene,p.geo(),420);
 const w=new Kit();w.bar([-.2,0,0],[.2,0,0],.36,[.07,.07,.07],12);w.bar([.2,0,0],[.23,0,0],.25,[.2,.21,.17],9);D.wheel=new Pool(scene,w.geo(),240);
 D.man=[0,1].map(s=>{const g=soldier(s,1).clone();g.translate(0,-.9,0);return new Pool(scene,g,420,1,1);});
 D.part=[0,1].map(s=>{const o=bodyParts(s);return {torso:new Pool(scene,o.torso,160,1,1),leg:new Pool(scene,o.leg,320,1,1),arm:new Pool(scene,o.arm,320,1,1),helm:new Pool(scene,o.helm,160,1)};});
 const r=new Kit();r.box(0,0,0,.05,.09,.75,[.08,.08,.08]);r.box(0,-.1,.05,.04,.18,.07,[.08,.08,.08]);D.rifle=new Pool(scene,r.geo(),240,1);}
const all=f=>{for(const k of ['chunk','plate','wheel','rifle'])f(D[k]);for(const m of D.man)f(m);for(const p of D.part)for(const k in p)f(p[k]);};
export const flushDebris=()=>all(p=>p.flush()),clearDebris=()=>all(p=>p.clear());
// a lump that drags smoke and fire behind it along its arc
export function streamer(x,y,z,vx,vy,vz,s,fire){const n=24;for(let i=0;i<n;i++){const t=i*.05;const Y=y+vy*t-8*t*t;if(Y<G.ground(x,z)-2)break;if(fire&&i<14)puff(x+vx*t,Y,z+vz*t,0,0,0,.36,s*(1.25-i/n*.6),2,t);puff(x+vx*t,Y,z+vz*t,0,.6,0,1.3+Math.random(),s*(2.1-i/n*.9),0,t+.03);}}
export const SOIL=[[.12,.095,.075],[.20,.155,.12],[.09,.08,.075],[.62,.66,.72]],BRICK=[[.42,.20,.15],[.55,.44,.31],[.36,.17,.13],[.30,.29,.28],[.14,.14,.16]],METAL=[[.13,.14,.11],[.08,.08,.08],[.19,.20,.16],[.16,.12,.09]];
export function chunks(x,y,z,n,sp,size,pal,hot=0,up=1,delay=0){for(let i=0;i<n;i++){const a=Math.random()*6.283,v=sp*(.25+Math.random()*.9),q=size*(.35+Math.random()*Math.random()*1.7);D.chunk.add(x+R(size),y+Math.random()*size,z+R(size),Math.cos(a)*v,sp*up*(.35+Math.random()*.95),Math.sin(a)*v,q,q*(.4+Math.random()*.6),q*(.5+Math.random()*.9),pal[Math.random()*pal.length|0],Math.random()<hot?1:0,q*.2,delay);}}
// one man caught by a blast. near: torn apart. otherwise thrown, or simply falls
export function manDown(side,x,z,s,bl){const y=G.ground(x,z)+.9*s,W=[1,1,1];
 if(!bl){const a=Math.random()*6.283;D.man[side].add(x,y,z,Math.cos(a)*1.1,1.2,Math.sin(a)*1.1,1,1,1,W,0,.17*s);if(Math.random()<.6)D.rifle.add(x,y,z,R(2),3,R(2),1,1,1,W,0,.06);return 0;}
 const dx=x-bl.x,dz=z-bl.z,d=Math.hypot(dx,dz)||1,f=Math.max(.15,1-d/(bl.r*1.25)),v=bl.r*(.25+f*.62),ux=dx/d,uz=dz/d;
 if(f>.52){const P=D.part[side],go=(p,k,h)=>p.add(x+R(.4),y+R(.4)*s,z+R(.4),ux*v*k+R(v*.45),v*h*(.6+Math.random()*.7),uz*v*k+R(v*.45),1,1,1,W,0,.13*s);
  go(P.torso,.7,.75);go(P.leg,.8,.8);go(P.leg,.6,.95);go(P.arm,.9,1);go(P.arm,.8,1.1);go(P.helm,.8,1.3);go(D.rifle,.8,1.1);return 2;}
 D.man[side].add(x,y,z,ux*v*.75+R(v*.2),v*(.5+Math.random()*.45),uz*v*.75+R(v*.2),1,1,1,W,0,.17*s);D.part[side].helm.add(x,y+.7,z,ux*v+R(3),v*.9,uz*v+R(3),1,1,1,W,0,.1*s);if(Math.random()<.7)D.rifle.add(x,y,z,ux*v+R(4),v*.8,uz*v+R(4),1,1,1,W,0,.06);return 1;}
export function carApart(x,y,z,s,tracked){for(let i=0;i<9;i++){const a=Math.random()*6.283,v=9+Math.random()*19;D.plate.add(x+R(1.5),y+1.2,z+R(1.5),Math.cos(a)*v,12+Math.random()*20,Math.sin(a)*v,(.5+Math.random()*1.4)*s,s,(.6+Math.random()*1.5)*s,METAL[Math.random()*4|0],Math.random()<.5?.9:0,.1);}
 for(let i=0;i<(tracked?5:4);i++){const a=Math.random()*6.283,v=8+Math.random()*15;D.wheel.add(x+Math.cos(a)*2,y+.8,z+Math.sin(a)*2,Math.cos(a)*v,9+Math.random()*15,Math.sin(a)*v,s*(tracked?1:1.6),s*(tracked?1:1.6),s*(tracked?1:1.6),[.8,.8,.8],0,.2*s);}
 chunks(x,y+1,z,34,22,.5*s,METAL,.5,1);for(let i=0;i<8;i++){const a=i*.785+R(.4),v=13+Math.random()*13;streamer(x,y+1.5,z,Math.cos(a)*v,17+Math.random()*15,Math.sin(a)*v,1.5*s*.7,1);}}
