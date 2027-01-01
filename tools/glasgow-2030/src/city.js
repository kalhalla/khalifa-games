// draws the real city under snow
import * as THREE from 'three';
import * as G from './world.js';
import {MASKA,MASKB} from './masks.js';
import {Kit} from './kit.js';
export const U={dmg:{value:null},scorch:{value:null},noise:{value:null},mA:{value:null},mB:{value:null},time:{value:0},shadeK:{value:1}};
const DW=128,DH=Math.ceil(G.NB/128);
const dmgData=new Uint8Array(DW*DH);export const dmgTex=new THREE.DataTexture(dmgData,DW,DH,THREE.RedFormat,THREE.UnsignedByteType);dmgTex.needsUpdate=true;U.dmg.value=dmgTex;
const shown=new Float32Array(DW*DH);
// what is drawn lags what has happened, so a building sags and goes down instead of blinking into a ruin
export function setDamage(a,dt=9){let on=false;for(let i=0;i<a.length;i++){const s=shown[i],q=a[i];if(s===q)continue;const r=s>.43?.17:.9;shown[i]=q<s?q:Math.min(q,s+r*dt);dmgData[i]=shown[i]*255;if(shown[i]!==q)on=true;}dmgTex.needsUpdate=true;return on;}
const SW=1024,SH=Math.round(1024*G.H/G.W),sc=new Uint8Array(SW*SH);export const scTex=new THREE.DataTexture(sc,SW,SH,THREE.RedFormat,THREE.UnsignedByteType);scTex.minFilter=scTex.magFilter=THREE.LinearFilter;scTex.needsUpdate=true;U.scorch.value=scTex;
let scDirty=false,scT=0;
export function scorch(x,z,r,k=1){const s=SW/G.W,cx=(x-G.X0)*s,cy=(z-G.Z0)*s,R=Math.max(1.3,r*s);for(let j=Math.max(0,cy-R|0);j<=Math.min(SH-1,cy+R+1);j++)for(let i=Math.max(0,cx-R|0);i<=Math.min(SW-1,cx+R+1);i++){const d=Math.hypot(i+.5-cx,j+.5-cy)/R;if(d<1){const q=j*SW+i;sc[q]=Math.min(255,sc[q]+(1-d)*(150+((i*7919^j*104729)&63))*k);}}scDirty=true;}
export function cityTick(now){if(scDirty&&now>scT){scT=now+.4;scDirty=false;scTex.needsUpdate=true;}}
export function clearCity(){sc.fill(0);scTex.needsUpdate=true;shown.fill(0);dmgData.fill(0);dmgTex.needsUpdate=true;}
function noiseTex(){const n=256,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),d=x.createImageData(n,n);
 const f=(s,k)=>{const g=new Float32Array(s*s);for(let i=0;i<g.length;i++)g[i]=Math.random();return(u,v)=>{u=u/n*s;v=v/n*s;const i=u|0,j=v|0,a=u-i,b=v-j,p=a*a*(3-2*a),q=b*b*(3-2*b),h=(i,j)=>g[(j%s)*s+i%s];return((h(i,j)*(1-p)+h(i+1,j)*p)*(1-q)+(h(i,j+1)*(1-p)+h(i+1,j+1)*p)*q)*k;};};
 const o=[f(8,.4),f(16,.27),f(32,.17),f(64,.1),f(128,.06)],w=[f(64,.5),f(128,.5)];
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){let s=0;for(const q of o)s+=q(i,j);let t=0;for(const q of w)t+=q(i,j);const k=(j*n+i)*4;d.data[k]=Math.max(0,Math.min(255,(s-.5)*330+128));d.data[k+1]=t*255;d.data[k+2]=Math.random()*255;d.data[k+3]=255;}
 x.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;return t;}
const load=(u)=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=u;});
export let miniMap=null;
export async function buildCity(scene,maxAniso,progress){
 U.noise.value=noiseTex();
 const [ia,ib]=await Promise.all([load(MASKA),load(MASKB)]);
 for(const [k,i] of [['mA',ia],['mB',ib]]){const t=new THREE.Texture(i);t.flipY=false;t.anisotropy=Math.min(4,maxAniso);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.needsUpdate=true;U[k].value=t;}
 makeMini(ia,ib);progress(.35);await 0;
 scene.add(terrain());progress(.5);await 0;
 buildings(scene);progress(.8);await 0;
 landmarks(scene);trees(scene);cars(scene,ia);progress(1);
}
function makeMini(ia,ib){const w=376,h=Math.round(376*G.H/G.W),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(ia,0,0,w,h);const a=x.getImageData(0,0,w,h).data.slice();x.drawImage(ib,0,0,w,h);const o=x.getImageData(0,0,w,h),b=o.data;
 for(let i=0;i<b.length;i+=4){const cx=(i/4%w)/w*G.GW|0,cy=((i/4/w)|0)/h*G.GH|0,d=(G.cells[cy*G.GW+cx]&15)/15;let r=196,g=204,l=212;const k=1-d*.42;r*=k;g*=k*.98;l*=k*.98;const wd=a[i+1]/255;r-=70*wd;g-=50*wd;l-=58*wd;const mj=Math.max(0,Math.min(1,b[i+2]/255*5-2));r-=130*mj;g-=130*mj;l-=122*mj;const wa=a[i+2]/255;r=r*(1-wa)+44*wa;g=g*(1-wa)+66*wa;l=l*(1-wa)+84*wa;b[i]=r;b[i+1]=g;b[i+2]=l;b[i+3]=255;}
 x.putImageData(o,0,0);miniMap=c;}
function terrain(){
 // four extra rings outside the real map carry the land, and the roads, off into the haze
 const E=[2600,1000,380,120],e=E.length,HW=G.HW+e*2,HH=G.HH+e*2,g=new THREE.BufferGeometry(),n=HW*HH,p=new Float32Array(n*3),nn=new Float32Array(n*3),ix=[];
 const ax=(i,N,o)=>i<e?o-E[i]:i>=N+e?o+(N-1)*G.HS+E[N+e*2-1-i]:o+(i-e)*G.HS;
 const Hh=(i,j)=>{const a=i-e,b=j-e,h=G.hAt(a,b),ox=Math.max(0,-a,a-G.HW+1),oz=Math.max(0,-b,b-G.HH+1),o=Math.max(ox,oz)/e;return h*(1-o*.3)+58*o*.3;};
 for(let j=0;j<HH;j++)for(let i=0;i<HW;i++){const k=(j*HW+i)*3;p[k]=ax(i,G.HW,G.X0);p[k+1]=Hh(i,j);p[k+2]=ax(j,G.HH,G.Z0);
  const out=i<e||j<e||i>=G.HW+e||j>=G.HH+e;const a=out?0:(Hh(i-1,j)-Hh(i+1,j))/2/G.HS,b=out?0:(Hh(i,j-1)-Hh(i,j+1))/2/G.HS,l=Math.hypot(a,1,b);nn[k]=a/l;nn[k+1]=1/l;nn[k+2]=b/l;
  if(i<HW-1&&j<HH-1){const q=j*HW+i;ix.push(q,q+HW,q+1,q+1,q+HW,q+HW+1);}}
 g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(nn,3));g.setIndex(ix);
 const m=new THREE.MeshLambertMaterial();m.onBeforeCompile=s=>{Object.assign(s.uniforms,{mA:U.mA,mB:U.mB,nz:U.noise,scx:U.scorch,nr:nearU});
  s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');
  s.fragmentShader='varying vec3 vW;uniform sampler2D mA,mB,nz,scx;uniform float nr;\n'+s.fragmentShader.replace('#include <color_fragment>',`
  vec2 uv=vec2(vW.x/${G.W.toFixed(1)}+.5,vW.z/${G.H.toFixed(1)}+.5);
  vec4 A=texture2D(mA,uv),B=texture2D(mB,uv);float ou=smoothstep(.0,.03,max(abs(uv.x-.5),abs(uv.y-.5))-.5);if(B.b<.5)A.r=mix(A.r,0.,ou);A.g*=1.-ou;A.b*=1.-ou;B.r=mix(B.r,.22,ou);B.g*=1.-ou;
  vec3 n1=texture2D(nz,vW.xz*.0041).rgb,n2=texture2D(nz,vW.xz*.034).rgb,n3=texture2D(nz,vW.xz*.21).rgb;
  float n=n1.r*.5+n2.r*.35+n3.g*.15;
  vec3 snow=vec3(.90,.92,.955)*(.93+.09*n2.r)+.02*n3.g;
  float pv=B.r;
  vec3 yard=mix(vec3(.30,.30,.28),vec3(.20,.205,.215),smoothstep(.6,1.,pv));
  float bare=smoothstep(.62-.30*pv,.80-.24*pv,n+.06)*smoothstep(.12,.4,pv)*.72;
  vec3 c=mix(snow,yard,bare);
  c=mix(c,mix(vec3(.36,.36,.33),snow,.42+.3*n2.g),smoothstep(.35,.75,A.g)*.85);
  float fw=max(fwidth(A.r),.004),fm=max(fwidth(B.b),.004),wob=(n3.g-.5)*.05*nr;
  float rd=smoothstep(.5-fw,.5+fw,A.r+wob),mj=smoothstep(.5-fm,.5+fm,B.b+wob);
  float sd=(A.r-.5)*16.;                                        // metres in from the kerb
  // wheel ruts: pairs of dark lines at a fixed distance from the kerb
  float rut=0.;for(int i=0;i<3;i++){float o=1.15+float(i)*3.1;rut+=smoothstep(.34,.12,abs(sd-o))+smoothstep(.34,.12,abs(sd-o-1.75));}
  rut=clamp(rut,0.,1.)*smoothstep(.18,.5,n2.g*.6+n3.g*.5);
  float bank=smoothstep(-1.5,-.5,sd)*smoothstep(.25,-.3,sd);     // ploughed snow along the kerb
  vec3 slush=mix(vec3(.30,.31,.33),vec3(.62,.65,.70),smoothstep(.36,.66,n2.r*.6+n3.g*.4));
  vec3 tar=mix(vec3(.15,.155,.165),vec3(.44,.46,.49),smoothstep(.50,.78,n2.r*.5+n3.g*.5));
  vec3 rc=mix(slush,tar,mj);rc=mix(rc,vec3(.105,.10,.10),rut*mix(.72,.55,mj));
  c=mix(c,rc,rd);
  c=mix(c,vec3(.90,.93,.98)*(.9+.14*n3.g),bank*.75*nr*(1.-smoothstep(.5,.8,n2.g)*.6));
  // close to, the snow has grain and small drifts that catch the low sun
  float g1=texture2D(nz,vW.xz*.11).r-texture2D(nz,vW.xz*.11+vec2(.006,-.006)).r,g2=texture2D(nz,vW.xz*.9).g-texture2D(nz,vW.xz*.9+vec2(.012,-.012)).g;
  c*=1.+nr*(g1*1.7+g2*.55)*(1.-rd*.5);
  c=mix(c,mix(vec3(.16,.145,.13),vec3(.5,.51,.53),step(.62,n3.g)*.6),smoothstep(.35,.65,B.g)*(1.-mj));
  float wa=smoothstep(.40,.58,A.b);
  rd*=1.;vec3 wat=mix(vec3(.055,.085,.10),vec3(.55,.62,.68),smoothstep(.47,.60,n1.r*.6+n2.r*.4)*.62*smoothstep(1.,.75,A.b+.18*n2.r)+.05);
  c=mix(c,wat,wa*(1.-rd));
  float sc=texture2D(scx,uv).r*step(abs(uv.x-.5),.5)*step(abs(uv.y-.5),.5);sc=smoothstep(.12,.62,sc*(.65+.7*n3.g));
  c=mix(c,vec3(.085,.075,.068)*(.7+n3.g),sc*.93);
  diffuseColor.rgb=c;`);};
 const o=new THREE.Mesh(g,m);o.receiveShadow=true;o.matrixAutoUpdate=false;
 // skirt of plain snow so the edge of the map fades into haze, not into nothing
 const s=new THREE.Mesh(new THREE.RingGeometry(G.H*.35,9000,40,1).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({color:0xc4ccd8}));s.position.y=1;s.scale.setScalar(1.6);const q=new THREE.Group();q.add(o,s);return q;
}
const VHEAD=`attribute vec4 aU;uniform sampler2D dm;varying vec4 vU;varying vec3 vB;varying float vD;
#ifdef USE_INSTANCING
attribute vec4 iA,iB;
#else
attribute vec3 aB;
#endif
`;
// aU for the shared pitched house: tag, lift, side (0 long wall, 1 end wall), slope sign
const VNORM=`
#ifdef USE_INSTANCING
 vec3 objectNormal=normal;if(aU.x>.5&&aU.x<1.5){float rf=iA.w/max(iA.z*.5,.1);objectNormal=normalize(aU.w==0.?vec3(sign(position.x),iB.w>1.5?.8:0.,0.):vec3(0.,1.,rf*aU.w));}
#else
 vec3 objectNormal=normal;
#endif
`;
const VPOS=`
 float bid;
#ifdef USE_INSTANCING
 bid=iB.z;float hipf=iB.w>1.5?min(.5,iA.z*.42/iA.x):0.;float hasCh=mod(iB.w,2.);
 vec3 transformed=vec3(position.x*iA.x,position.y*iA.y,position.z*iA.z);
 if(aU.x>.5&&aU.x<1.5){transformed.y=iA.y+aU.y*iA.w;transformed.x*=1.-aU.y*hipf*2.;transformed.xz*=1.+(1.-aU.y)*.045;}
 if(aU.x>2.5){float e=sign(position.x);transformed=vec3(e*(iA.x*(.5-hipf)-.6)+(position.x-e*.5)*1.1,iA.y+iA.w*.6+position.y*(iA.w*.4+1.9),position.z*min(3.2,iA.z*.3));if(hasCh<.5)transformed=vec3(0.,1.,0.);}
 vU=vec4(aU.z<.5?(position.x+.5)*iA.x:(position.z+.5)*iA.z,aU.x>.5&&aU.x<1.5?400.+(1.-aU.y)*iA.z*.56*(aU.w<0.?-1.:1.):transformed.y,aU.x,iA.y);vB=vec3(iB.x,iB.y,0.);
#else
 bid=aB.z;vec3 transformed=position;vU=aU;vB=vec3(aB.xy,1.);
#endif
 vD=texelFetch(dm,ivec2(int(mod(bid+.5,128.)),int((bid+.5)/128.)),0).r;
 if(vD>.44&&aU.x>.5&&(aU.x<1.5||aU.x>2.5)){float fall=smoothstep(.44,.70,vD);
#ifdef USE_INSTANCING
  transformed.y-=fall*(iA.y*.78+iA.w*.8);transformed.y+=fall*sin(position.x*9.+bid)*1.3;
#else
  transformed.y-=fall*(aU.x>3.5?11.:aU.w*.80);transformed.y+=fall*sin(position.x*.7+position.z*.9+bid)*1.1;
#endif
 }
`;
const FHEAD=`uniform sampler2D nz;uniform float nr,tm;varying vec4 vU;varying vec3 vB;varying float vD;
float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
`;
const FCOL=`
 float st=floor(vB.x+.5),sd=vB.y/255.,u=vU.x,y=vU.y,h=vU.w;vec3 c;float tag=floor(vU.z+.5);
 float n0=texture2D(nz,vec2(u*.03+sd*7.,y*.03+sd*3.)).r,n1=texture2D(nz,vec2(u*.21+sd,y*.21)).g;
 float cq=smoothstep(.44,.70,vD);
 if(vD>.44&&tag<2.5){float top=h*mix(1.25,1.02-vD*.70,cq)+((texture2D(nz,vec2(u*.022+sd*5.,sd)).r-.5)*h*1.0+(texture2D(nz,vec2(u*.16,sd*3.)).g-.5)*1.3)*cq;if(st==3.)top=h*(1.35-vD*.75)+(n0-.5)*h*.4;if(tag>.5&&tag<1.5?(st!=3.?n0*.7+n1*.3<cq*.66:n0<.55):y>max(top,1.2))discard;}
 if(tag>2.5&&vD>.62)discard;
 if(tag<.5||tag>1.5){
  vec3 b;vec4 w;                     // w: storey, bay, window width, window height
  if(st==0.){b=sd<.52?vec3(.43,.225,.17):vec3(.60,.49,.355);w=vec4(3.35,2.7,.44,.56);}
  else if(st==1.){b=sd<.4?vec3(.62,.60,.56):sd<.7?vec3(.50,.43,.36):vec3(.43,.27,.21);w=vec4(2.8,3.1,.42,.42);}
  else if(st==2.){b=sd<.35?vec3(.34,.39,.45):sd<.7?vec3(.52,.54,.56):vec3(.22,.29,.35);b*=.9+.12*step(.5,fract(u*1.1));w=vec4(99.,6.,.0,.0);}
  else if(st==3.){b=mix(vec3(.60,.60,.58),vec3(.44,.40,.38),step(.55,fract(u/9.6)));w=vec4(2.75,2.4,.56,.46);}
  else if(st==4.){b=vec3(.42,.41,.40);w=vec4(3.5,1.7,.80,.52);}
  else if(st==5.){b=vec3(.33,.29,.25);w=vec4(9.,4.4,.26,.66);}
  else if(st==6.){b=vec3(.37,.30,.25);w=vec4(2.7,2.0,.26,.28);}
  else if(st==7.){b=sd<.3?vec3(.40,.22,.17):sd<.75?vec3(.55,.46,.35):vec3(.44,.44,.44);w=vec4(3.6,2.5,.46,.58);}
  else{b=sd<.6?vec3(.47,.36,.28):vec3(.55,.52,.47);w=vec4(2.8,2.9,.46,.44);}
  c=b*(.80+.34*n0+.12*n1);
  if(tag<.5&&w.z>0.){
   vec2 q=vec2(u/w.y,(y+.15)/w.x),f=fract(q)-.5,aa=fwidth(q)*.8+.001;
   float far=clamp(max(aa.x,aa.y)*2.2,0.,1.);
   float inw=smoothstep(w.z*.5+aa.x,w.z*.5-aa.x,abs(f.x))*smoothstep(w.w*.5+aa.y,w.w*.5-aa.y,abs(f.y));
   inw=mix(inw,w.z*w.w,far)*step(y,h-.35)*step(.3,y);
   float r=hs(floor(q)+sd*9.);
   c=mix(c,mix(vec3(.055,.065,.08),vec3(.20,.24,.29),r*r)*(1.-.5*smoothstep(.3,.9,vD+r*.4)),inw);
   if(nr>.01){float cl=(1.-far)*nr;vec2 wq=f/vec2(w.z,w.w);float fr=max(smoothstep(.40,.44,abs(wq.x)),smoothstep(.42,.46,abs(wq.y)));fr=max(fr,smoothstep(.035,.02,abs(wq.y)));if(st!=0.)fr=max(fr,smoothstep(.04,.025,abs(wq.x)));
    vec3 fcol=sd<.5?vec3(.66,.67,.68):vec3(.30,.27,.25);c=mix(c,fcol,inw*fr*cl*(1.-smoothstep(.2,.4,vD)));
    float lin=smoothstep(.06,.0,abs(fract(y/.42)-.5)-.44)*.5;c*=1.-.16*(1.-lin)*cl*step(.5,abs(fract(y/.42)-.5)*2.-.1)*(1.-inw);
    float jn=(st==4.||st==8.||st==3.)?max(smoothstep(.018,.008,abs(fract(u/3.2)-.5)),smoothstep(.022,.01,abs(fract(y/w.x)-.5))):0.;c*=1.-.35*jn*cl*(1.-inw);
    float door=step(y,2.7)*step(.12,y)*step(abs(fract(u/(w.y*4.))-.375),.055)*step(st,1.5);c=mix(c,sd<.3?vec3(.10,.16,.13):sd<.6?vec3(.20,.06,.05):vec3(.07,.08,.10),door*cl);}
   float ck=abs(texture2D(nz,vec2(u*.045+sd,y*.045+sd*2.)).r-.5);c*=1.-.6*smoothstep(.016,.004,ck)*smoothstep(.15,.4,vD)*nr;
   // soot licks up the wall above each burnt window
   if(vD>.13){float so2=smoothstep(.0,.5,f.y+.12)*smoothstep(.5,.1,abs(f.x))*step(.40,r);c*=1.-.78*so2*smoothstep(.13,.34,vD)*(1.-far*.5);}
   if(vD>.17){float fl=step(.62,r)*inw*(.6+.4*sin(tm*9.+r*40.));c=mix(c,vec3(1.9,.72,.16),fl*smoothstep(.9,.45,vD)*.9);}
   float sill=smoothstep(w.z*.5+.04,w.z*.5,abs(f.x))*smoothstep(.05,.0,abs(f.y+w.w*.5+.05))*(1.-far);c=mix(c,vec3(.80,.84,.90),sill*.8);
   if(st==0.||st==7.){c*=1.-.22*smoothstep(.93,.99,fract(y/w.x))*(1.-far);c*=mix(1.,.72+.4*step(.18,fract(u/8.1)),.35);}
  }
  c=mix(c,vec3(.78,.82,.88),smoothstep(1.0,.0,y)*.55);           // drift against the wall
  // shell holes: a ragged dark gap with torn, paler edges
  if(vD>.10&&tag<.5){float hn=texture2D(nz,vec2(u*.033+sd*11.,y*.040+sd*5.)).r+(n1-.5)*.16,lim=.86-min(vD,.45)*.62;c=mix(c,b*1.25,smoothstep(lim-.055,lim-.02,hn)*.8);c=mix(c,vec3(.022,.02,.022)+vec3(.9,.26,.04)*step(.17,vD)*smoothstep(lim+.05,lim+.16,hn)*(.35+.25*sin(tm*7.+u)),smoothstep(lim-.012,lim+.006,hn));}
 }else if(tag<1.5){
  vec3 sl=st==2.?vec3(.30,.33,.36):vec3(.17,.18,.205);
  float e0=n0*.72+n1*.28+(st==2.||vU.y<0.?.1:.0),cv=mix(smoothstep(.30,.46,e0),smoothstep(.385,.405,e0),nr);
  float row=abs(fract(vU.y*1.6)-.5),sl2=abs(fract(u*1.3+floor(vU.y*1.6)*.5)-.5);sl*=1.-nr*.35*(smoothstep(.42,.5,row)+.5*smoothstep(.44,.5,sl2));
  float lip=nr*smoothstep(.40,.405,e0)*smoothstep(.46,.41,e0);c=mix(sl,vec3(.88,.905,.945)*(1.-.10*lip+nr*(n1-.5)*.16),cv*.96);
 }else if(tag>3.5){c=vec3(.46,.45,.43)*(.75+.4*n1);}else c=vec3(.36,.25,.2)*(.7+.5*n1);
 float so=smoothstep(.02,.5,vD);c*=1.-so*.45*smoothstep(.25,.7,n0+.2);if(vD>.44)c*=mix(.38,.75,n1);
 if(!gl_FrontFacing){c*=.42;if(vD>.44&&tag<1.5){float fl2=smoothstep(.10,.03,abs(fract(y/3.1)-.05));c=mix(c*(.7+.6*hs(vec2(floor(u/4.1),floor(y/3.1))+sd)),vec3(.05,.045,.04),fl2);}}
 diffuseColor.rgb=c;`;
function bMat(){const m=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{dm:U.dmg,nz:U.noise,nr:nearU,tm:U.time});
  s.vertexShader=VHEAD+s.vertexShader.replace('#include <beginnormal_vertex>',VNORM).replace('#include <begin_vertex>',VPOS);
  s.fragmentShader=FHEAD+s.fragmentShader.replace('#include <color_fragment>',FCOL);};return m;}
function bDepth(){const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});m.onBeforeCompile=s=>{s.uniforms.dm=U.dmg;s.vertexShader=VHEAD+s.vertexShader.replace('#include <begin_vertex>',VPOS+'if(vD>.44)transformed.y*=max(.22,1.1-vD);');};return m;}
function houseGeo(){ // one pitched building, sized by the instance
 const p=[],n=[],u=[];const v=(x,y,z,N,U)=>{p.push(x,y,z);n.push(...N);u.push(...U);};
 const q=(a,b,c,d,N,U)=>{for(const k of [a,b,c,a,c,d])v(...k,N,U);};
 const W=(s)=>[0,0,s,0];
 q([-.5,0,.5],[.5,0,.5],[.5,1,.5],[-.5,1,.5],[0,0,1],W(0));q([.5,0,-.5],[-.5,0,-.5],[-.5,1,-.5],[.5,1,-.5],[0,0,-1],W(0));
 q([.5,0,.5],[.5,0,-.5],[.5,1,-.5],[.5,1,.5],[1,0,0],W(1));q([-.5,0,-.5],[-.5,0,.5],[-.5,1,.5],[-.5,1,-.5],[-1,0,0],W(1));
 const r=(x,l,z,g)=>v(x,1,z,[0,1,0],[1,l,g===0?1:0,g]);
 r(-.5,0,.5,1);r(.5,0,.5,1);r(.5,1,0,1);r(-.5,0,.5,1);r(.5,1,0,1);r(-.5,1,0,1);
 r(.5,0,-.5,-1);r(-.5,0,-.5,-1);r(-.5,1,0,-1);r(.5,0,-.5,-1);r(-.5,1,0,-1);r(.5,1,0,-1);
 r(.5,0,.5,0);r(.5,0,-.5,0);r(.5,1,0,0);r(-.5,0,-.5,0);r(-.5,0,.5,0);r(-.5,1,0,0);
 for(const e of [-1,1]){const x=e*.5,X=.5,Z=.5,C=[3,0,0,0];const a=(i,j,k)=>[x+i*X*e*e,j,k*Z];
  // keep the sign of x so the shader knows which end
  const s=(i)=>e*(.5+(i>0?.5:-.4999)*1);const P=(i,j,k)=>[s(i),j,k*Z];
  q(P(-1,0,1),P(1,0,1),P(1,1,1),P(-1,1,1),[0,0,1],C);q(P(1,0,-1),P(-1,0,-1),P(-1,1,-1),P(1,1,-1),[0,0,-1],C);q(P(1,0,1),P(1,0,-1),P(1,1,-1),P(1,1,1),[e,0,0],C);q(P(-1,0,-1),P(-1,0,1),P(-1,1,1),P(-1,1,-1),[-e,0,0],C);q(P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1),[0,1,0],C);}
 return {p,n,u};
}
export const chunks=[],nearBits=[],nearU={value:1};
export function nearShow(x,z,d){for(const n of nearBits)n.m.visible=d<n.d&&Math.hypot(n.x-x,n.z-z)<d*1.5+520;}
function buildings(scene){
 const mat=bMat(),dep=bDepth(),S=560,cw=Math.ceil(G.W/S),ch=Math.ceil(G.H/S),hg=houseGeo();
 const cr=Array.from({length:cw*ch},()=>[]),cp=Array.from({length:cw*ch},()=>[]),ck=b=>Math.min(cw-1,Math.max(0,(b.x-G.X0)/S|0))+cw*Math.min(ch-1,Math.max(0,(b.z-G.Z0)/S|0));
 G.rects.forEach(b=>cr[ck(b)].push(b));G.polys.forEach(b=>cp[ck(b)].push(b));
 const M4=new THREE.Matrix4(),Y=new THREE.Vector3(0,1,0),Q=new THREE.Quaternion(),one=new THREE.Vector3(1,1,1);
 const low=(pts)=>{let m=1e9;for(const [x,z] of pts)m=Math.min(m,G.ground(x,z));return m;};
 cr.forEach((L,k)=>{if(!L.length)return;const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(hg.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(hg.n,3));g.setAttribute('aU',new THREE.Float32BufferAttribute(hg.u,4));
  const A=new Float32Array(L.length*4),B=new Float32Array(L.length*4),im=new THREE.InstancedMesh(g,mat,L.length);
  L.forEach((b,i)=>{const c=Math.cos(b.a)/2,s=Math.sin(b.a)/2,y=low([[b.x+c*b.w-s*b.d,b.z+s*b.w+c*b.d],[b.x-c*b.w-s*b.d,b.z-s*b.w+c*b.d],[b.x+c*b.w+s*b.d,b.z+s*b.w-c*b.d],[b.x-c*b.w+s*b.d,b.z-s*b.w-c*b.d]]);
   const lift=G.ground(b.x,b.z)-y;b.y=y;A.set([b.w,b.h+lift,b.d,Math.max(.05,b.rh)],i*4);B.set([b.st,b.seed,b.id,b.chim+b.hip*2],i*4);
   im.setMatrixAt(i,M4.compose(new THREE.Vector3(b.x,y-.2,b.z),Q.setFromAxisAngle(Y,-b.a),one));});
  g.setAttribute('iA',new THREE.InstancedBufferAttribute(A,4));g.setAttribute('iB',new THREE.InstancedBufferAttribute(B,4));fin(im,k);});
 const road=(x,z)=>G.kind(x,z)===1;
 cr.forEach((L,k)=>{const V=[];for(const b of L){if(b.st!==0&&b.st!==7||b.w<7||b.d<7)continue;const c=Math.cos(b.a),s=Math.sin(b.a);let sg=0;for(const q of [7,13,19]){for(const e of [1,-1])if(!sg&&road(b.x-s*e*(b.d/2+q),b.z+c*e*(b.d/2+q)))sg=e;if(sg)break;}if(!sg)continue;
   const n=Math.max(1,Math.round(b.w/7.6));for(let i=0;i<n;i++){const o=((i+.5)/n-.5)*b.w;V.push({x:b.x+c*o-s*sg*(b.d/2+.35),z:b.z+s*o+c*sg*(b.d/2+.35),a:b.a,w:2.9,h:b.h-.5,d:1.5,y:b.y,st:b.st,seed:b.seed,id:b.id});}}
  if(!V.length)return;const g=new THREE.InstancedBufferGeometry();for(const [n,q] of [['position',3],['normal',3],['aU',4]])g.setAttribute(n,new THREE.Float32BufferAttribute(n==='aU'?hg.u:n==='normal'?hg.n:hg.p,q));
  const A=new Float32Array(V.length*4),B=new Float32Array(V.length*4),im=new THREE.InstancedMesh(g,mat,V.length);V.forEach((b,i)=>{A.set([b.w,b.h+Math.max(0,G.ground(b.x,b.z)-b.y),b.d,.05],i*4);B.set([b.st,b.seed,b.id,0],i*4);im.setMatrixAt(i,M4.compose(new THREE.Vector3(b.x,b.y-.2,b.z),Q.setFromAxisAngle(Y,-b.a),one));});
  g.setAttribute('iA',new THREE.InstancedBufferAttribute(A,4));g.setAttribute('iB',new THREE.InstancedBufferAttribute(B,4));fin(im,k);chunks.pop();nearBits.push({m:im,d:1000,x:G.X0+(k%cw+.5)*S,z:G.Z0+((k/cw|0)+.5)*S});});
 cp.forEach((L,k)=>{if(!L.length)return;const p=[],n=[],u=[],b=[];
  for(const o of L){const y0=low(o.rings[0])-.2,top=o.h+Math.max(0,G.ground(o.x,o.z)-y0);o.y=y0;
   const V=o.rings.map((r,ri)=>{let a=0;for(let i=0;i<r.length;i++){const q=r[(i+1)%r.length];a+=r[i][0]*q[1]-q[0]*r[i][1];}return (a>0)===(ri===0)?r:[...r].reverse();});
   for(const r of V){let run=0;for(let i=0;i<r.length;i++){const s=r[i],e=r[(i+1)%r.length],l=Math.hypot(e[0]-s[0],e[1]-s[1]);if(l<.05)continue;const nx=(e[1]-s[1])/l,nz=-(e[0]-s[0])/l;
     const tp=top+.95;for(const [q,Y2,U2] of [[s,0,run],[e,tp,run+l],[e,0,run+l],[s,0,run],[s,tp,run],[e,tp,run+l]]){p.push(q[0],y0+Y2,q[1]);n.push(nx,0,nz);u.push(U2,Y2,0,top);b.push(o.st,o.seed,o.id);}run+=l;}}
   const vv=V.map(r=>r.map(q=>new THREE.Vector2(q[0],q[1])));let f=[];try{f=THREE.ShapeUtils.triangulateShape(vv[0],vv.slice(1));}catch(e){}
   const all=vv.flat();for(const t of f)for(const i of [t[0],t[2],t[1]]){const q=all[i];p.push(q.x,y0+top,q.y);n.push(0,1,0);u.push(q.x,q.y+4000,1,top);b.push(o.st,o.seed,o.id);}
  }
  for(const o of L){if(o.h<8||o.st===2&&o.h<9)continue;const r=o.rings[0],rr=mul(o.id),c=[o.x,o.z],top=o.h+Math.max(0,G.ground(o.x,o.z)-o.y)+o.y;const ins=(x,z)=>{let k=false;for(const R of o.rings)for(let a=0,b=R.length-1;a<R.length;b=a++){const A=R[a],B=R[b];if((A[1]>z)!==(B[1]>z)&&x<(B[0]-A[0])*(z-A[1])/(B[1]-A[1])+A[0])k=!k;}return k;};
   const e=r[1],s=r[0],an=Math.atan2(e[1]-s[1],e[0]-s[0]),ca=Math.cos(an),sa=Math.sin(an);let n2=0;
   for(let t=0;t<26&&n2<7;t++){const q=r[rr()*r.length|0],f=.25+rr()*.6,x=c[0]+(q[0]-c[0])*f,z=c[1]+(q[1]-c[1])*f,big=n2<1,w=big?2.3:.55,d=big?1.7:.5,h=big?2.5:.9;if(![[1,1],[1,-1],[-1,1],[-1,-1]].every(([a,b])=>ins(x+ca*a*(w+1)-sa*b*(d+1),z+sa*a*(w+1)+ca*b*(d+1))))continue;n2++;
    const P=(a,y,b)=>[x+ca*a*w-sa*b*d,top+y*h,z+sa*a*w+ca*b*d],F=(A,B,C,D,N,tg)=>{for(const v of [A,B,C,A,C,D]){p.push(...v);n.push(...N);u.push(v[0],tg===1?v[2]+4000:3,tg,3);b.push(o.st,o.seed,o.id);}};
    F(P(-1,0,1),P(1,0,1),P(1,1,1),P(-1,1,1),[-sa,0,ca],4);F(P(1,0,-1),P(-1,0,-1),P(-1,1,-1),P(1,1,-1),[sa,0,-ca],4);F(P(1,0,1),P(1,0,-1),P(1,1,-1),P(1,1,1),[ca,0,sa],4);F(P(-1,0,-1),P(-1,0,1),P(-1,1,1),P(-1,1,-1),[-ca,0,-sa],4);F(P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1),[0,1,0],1);}}
  // roof points carry x,z as their texture position; shift so the shader still sees a roof
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('aU',new THREE.Float32BufferAttribute(u,4));g.setAttribute('aB',new THREE.Float32BufferAttribute(b,3));fin(new THREE.Mesh(g,mat),k);});
 function fin(m,k){const x=G.X0+(k%cw+.5)*S,z=G.Z0+((k/cw|0)+.5)*S,sp=new THREE.Sphere(new THREE.Vector3(x,50,z),S*.78);m.geometry.boundingSphere=sp;if(m.isInstancedMesh)m.boundingSphere=sp;m.customDepthMaterial=dep;m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false;scene.add(m);chunks.push(m);}
}
export const solidMat=()=>new THREE.MeshLambertMaterial({vertexColors:true});
function landmarks(scene){
 const add=(k,x,z,ry=0,dy=0)=>{const m=new THREE.Mesh(k.geo(),mt);m.position.set(x,G.ground(x,z)+dy,z);m.rotation.y=ry;m.castShadow=m.receiveShadow=true;m.updateMatrix();m.matrixAutoUpdate=false;scene.add(m);return m;},mt=solidMat();
 mt.side=THREE.DoubleSide;
 const P=G.px;let k,x,z;
 // Glasgow Cathedral: long gothic nave, crossing tower and stone spire (68 m), green copper roofs
 {k=new Kit();const s=[.27,.25,.225],r=[.36,.50,.45];const roof=(x,y,z,w,h,d)=>k.at(x,y,z).prism([[-w/2,0],[w/2,0],[0,h]],d,0,r);
  k.at(0,0,0);k.box(0,8.5,0,87,17,10,s);k.box(0,4.5,0,86,9,19,s);k.box(0,8,0,12,16,20,s);
  k.m=null;k.prism([[-5.6,17],[5.6,17],[0,24]],87,0,r);k.prism([[-10.4,16],[10.4,16],[0,16.1]],11,0,r);
  for(const q of [-1,1]){k.m=null;k.prism([[q*4.9,9],[q*9.8,9],[q*4.9,12]],86,0,r);}
  // the prism runs along x already
  for(let i=-7;i<=7;i++)for(const q of [-1,1]){k.box(i*5.7,5.5,q*9.9,1,11,1.2,s);k.bar([i*5.7,11,q*9.9],[i*5.7,13,q*9.9],.5,s,4,.01);k.box(i*5.7+2.8,5.2,q*9.56,2,5,.1,[.08,.09,.11]);k.box(i*5.7+2.8,13.4,q*5.06,1.8,4,.1,[.08,.09,.11]);}
  k.box(1,20,0,10,28,10,s);for(const a of [-1,1])for(const b of [-1,1]){k.bar([1+a*4.6,34,b*4.6],[1+a*4.6,40,b*4.6],.9,s,4,.01);}
  k.bar([1,34,0],[1,68,0],5.1,s,8,.05);[x,z]=P(660,1782);add(k,x,z,-.12);}
 // Necropolis: terraces of tombs round John Knox on his column
 {k=new Kit();const s=[.34,.32,.29];const [cx,cz]=P(790,1812);const g0=G.ground(cx,cz);k.box(0,2,0,7,4,7,s);k.bar([0,4,0],[0,17,0],1.35,s,9,1.1);k.box(0,17.5,0,3.4,1,3.4,s);k.box(0,19.6,0,1.1,3.4,1,[.25,.24,.22]);
  const R=Math.random;for(let i=0;i<620;i++){const a=R()*6.283,r=Math.sqrt(R())*150,dx=Math.cos(a)*r*.95,dz=Math.sin(a)*r*1.25;if(r<9)continue;const y=G.ground(cx+dx,cz+dz)-g0,t=R(),q0=.7+R()*.6,c=s.map(v=>v*q0);
   if(t<.62){k.box(dx,y+.9,dz,1.1,1.9,.4,c);}else if(t<.86){k.box(dx,y+.6,dz,1.6,1.3,1.6,c);k.bar([dx,y+1.2,dz],[dx,y+5+R()*4,dz],.55,c,4,.12);}else if(t<.95){k.box(dx,y+2,dz,4,4,4.6,c);k.m=null;k.prism([[dz-2.4,y+4],[dz+2.4,y+4],[dz,y+5.6]],4.2,dx,c);}else{k.bar([dx,y,dz],[dx,y+4,dz],2.2,c,8);k.bar([dx,y+4,dz],[dx,y+6,dz],2.4,c,8,.2);}}
  add(k,cx,cz);}
 // Celtic Park: a white bowl round the pitch, the tall north stand roofed on two trusses
 {k=new Kit();const seat=[.20,.42,.27],w=[.72,.75,.76],con=[.42,.43,.43],N=44,L=(i,r)=>{const a=i/N*6.2832,c=Math.cos(a),s=Math.sin(a),e=.55;return [Math.sign(c)*Math.pow(Math.abs(c),e)*(58+r),Math.sign(s)*Math.pow(Math.abs(s),e)*(40+r)];};
  for(let i=0;i<N;i++){const n=[(i+.5)/N].map(a=>Math.sin(a*6.2832)<-.1)[0],T=n?30:25,a=L(i,0),b=L(i+1,0),c=L(i,20),d=L(i+1,20),e=L(i,21),f=L(i+1,21),g=L(i,40),h=L(i+1,40);const V=(p,y)=>[p[0],y,p[1]];
   k.quad(V(b,1),V(a,1),V(c,11),V(d,11),seat);k.quad(V(f,14),V(e,14),V(g,T),V(h,T),seat);k.quad(V(h,0),V(g,0),V(g,T+4),V(h,T+4),i%2?w:con);
   k.quad(V(h,T+5),V(g,T+5),V(L(i,12),T+8),V(L(i+1,12),T+8),[.80,.84,.88]);k.quad(V(g,T+4.6),V(h,T+4.6),V(L(i+1,12),T+7.6),V(L(i,12),T+7.6),con);}
  k.box(0,.4,0,105,.4,68,[.74,.80,.80]);for(const q of [-1,1])k.box(q*52,1.4,0,.3,2.4,7.3,[.9,.9,.9]);
  for(const q of [-1,1]){k.bar([-62,44,-52+q*0],[62,44,-52],1,w,5);k.bar([q*62,0,-76],[q*62,46,-52],1.4,w,5);}
  [x,z]=P(2015,2886);add(k,x,z,-.70);}
 // Provan gasholders: two great guide frames with the bells sunk
 for(const [a,b,r,h] of [[1973,1220,44,52],[2034,1192,43,52]]){k=new Kit();const c=[.27,.33,.40],N=24;k.snow=1;k.bar([0,0,0],[0,15,0],r-3,[.33,.30,.28],36);k.bar([0,15,0],[0,18,0],r-3,[.33,.30,.28],36,r*.5);k.snow=0;
  for(let i=0;i<N;i++){const t=i/N*6.2832,u=(i+1)/N*6.2832,p=[Math.cos(t)*r,Math.sin(t)*r],q=[Math.cos(u)*r,Math.sin(u)*r];k.bar([p[0],0,p[1]],[p[0],h,p[1]],.75,c,4);for(const y of [h*.34,h*.67,h-.5])k.bar([p[0],y,p[1]],[q[0],y,q[1]],.45,c,4);for(const [y0,y1] of [[0,h*.34],[h*.34,h*.67],[h*.67,h]]){k.bar([p[0],y0,p[1]],[q[0],y1,q[1]],.16,c,3);k.bar([q[0],y0,q[1]],[p[0],y1,p[1]],.16,c,3);}}
  [x,z]=P(a,b);add(k,x,z);}
 // Royal Infirmary: the black Edwardian front on Castle Street with its domed towers
 {k=new Kit();const s=[.30,.27,.24];k.snow=1;for(const [dx,dz,w,h] of [[0,-46,15,34],[0,0,17,38],[0,46,15,34]]){k.box(dx,h/2,dz,w,h,w,s);k.snow=0;k.bar([dx,h,dz],[dx,h+7,dz],w*.36,s,8,w*.34);k.bar([dx,h+7,dz],[dx,h+13,dz],w*.36,[.30,.40,.37],8,.4);k.snow=1;}
  k.box(0,13,-23,13,26,34,s);k.box(0,13,23,13,26,34,s);for(let y=3;y<25;y+=4.4)for(let q=-38;q<=38;q+=4)for(const e of [-1,1])k.box(e*6.55,y,q,.1,2.6,1.5,[.07,.08,.1]);[x,z]=P(598,1682);add(k,x,z,-.25);}
 // Wellpark Brewery: the silver tanks over Duke Street
 {k=new Kit();for(let i=0;i<14;i++){const a=(i%7)*8.4-25,b=(i/7|0)*9-4;k.bar([a,0,b],[a,20,b],3.7,[.66,.69,.71],14);k.bar([a,20,b],[a,22.4,b],3.7,[.84,.87,.91],14,1);}k.box(0,3,-14,64,6,8,[.32,.12,.12]);[x,z]=P(842,1960);add(k,x,z,-.15);}
 // Nelson's Monument on the Green
 {k=new Kit();k.box(0,2.5,0,8,5,8,[.5,.44,.36]);k.bar([0,5,0],[0,41,0],2.6,[.5,.44,.36],4,1.6);k.bar([0,41,0],[0,44,0],1.6,[.5,.44,.36],4,.01);[x,z]=P(380,2736);add(k,x,z);}
}
function treeTex(){const n=256,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');x.lineCap='round';const R=mul(11);
 const br=(a,b,r,l,w,d)=>{const X=a+Math.sin(r)*l,Y=b-Math.cos(r)*l;x.strokeStyle=d<2?'#4a413b':d<4?'#5b514a':'#756c66';x.lineWidth=Math.max(1.5,w);x.beginPath();x.moveTo(a,b);x.lineTo(X,Y);x.stroke();if(d>2&&R()<.6){x.strokeStyle='#cfd7e2';x.lineWidth=1.5;x.beginPath();x.moveTo(a,b-1.5);x.lineTo(X,Y-1.5);x.stroke();}
  if(d<7){const k=d<2?3:2;for(let i=0;i<k;i++)br(X,Y,r*.86+((i+.5)/k-.5)*1.5+(R()-.5)*.55,l*(.70+R()*.14),w*.64,d+1);}};
 br(128,255,0,58,12,0);br(128,214,.75,40,6,2);br(128,206,-.75,40,6,2);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true;return t;}
function trees(scene){
 const g=new THREE.BufferGeometry(),p=[],n=[],u=[];for(const a of [0,Math.PI/2]){const c=Math.cos(a)*.5,s=Math.sin(a)*.5;for(const [i,j] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){p.push(i*c,j,i*s);n.push(0,1,0);u.push(i*.5+.5,j);}}
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));
 const m=new THREE.MeshLambertMaterial({map:treeTex(),alphaTest:.4,side:THREE.DoubleSide});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','vec4 tx=texture2D(map,vMapUv);float ml=max(0.,log2(max(length(dFdx(vMapUv)),length(dFdy(vMapUv)))*256.));diffuseColor.rgb*=tx.rgb/max(tx.a,.25);diffuseColor.a=tx.a*(1.+ml*.42);')};const R=mul(77),S=1000,cw=Math.ceil(G.W/S),L={};
 const [qx,qz]=G.px(2015,2886);const put=(x,z)=>{if(Math.hypot(x-qx,z-qz)<115)return;const k=((x-G.X0)/S|0)+cw*((z-G.Z0)/S|0);(L[k]=L[k]||[]).push([x,z]);};
 for(let j=0;j<G.GH;j++)for(let i=0;i<G.GW;i++){const c=G.cells[j*G.GW+i],k=c>>4,x=G.X0+(i+R())*G.CS,z=G.Z0+(j+R())*G.CS;if(k===2&&(c&15)<2){if(R()<.62)put(x,z);}else if(k===0&&(c&15)>0&&(c&15)<5&&R()<.045)put(x,z);else if(k===0&&(c&15)===0&&R()<.02)put(x,z);}
 const M4=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0);let tot=0;
 for(const k in L){const l=L[k],im=new THREE.InstancedMesh(g,m,l.length);tot+=l.length;l.forEach(([x,z],i)=>{const s=8+R()*8;im.setMatrixAt(i,M4.compose(new THREE.Vector3(x,G.ground(x,z)-.3,z),q.setFromAxisAngle(Y,R()*3),new THREE.Vector3(s,s*(1+R()*.25),s)));});im.computeBoundingSphere();im.matrixAutoUpdate=false;im.castShadow=false;scene.add(im);}
}
const mul=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
function cars(scene,ia){ // cars left behind under the snow, along the real streets
 const k=new Kit();const b=[1,1,1];k.box(0,.75,0,1.8,.7,4.3,b);k.box(0,1.3,.2,1.6,.55,2.2,[.12,.13,.15]);k.box(0,1.62,.2,1.6,.12,2.3,[1.25,1.3,1.4]);k.box(0,1.13,-1.6,1.7,.08,1,[1.25,1.3,1.4]);
 const g=k.geo(),R=mul(5),L=[];const cx=(i,j)=>i<0||j<0||i>=G.GW||j>=G.GH?0:G.cells[j*G.GW+i]>>4;
 for(let t=0;t<30000&&L.length<1500;t++){const i=R()*G.GW|0,j=R()*G.GH|0;if(cx(i,j)!==1)continue;const h=(cx(i-1,j)===1)+(cx(i+1,j)===1)+(cx(i-2,j)===1)+(cx(i+2,j)===1),v=(cx(i,j-1)===1)+(cx(i,j+1)===1)+(cx(i,j-2)===1)+(cx(i,j+2)===1);if(Math.abs(h-v)<2)continue;L.push([G.X0+(i+.5)*G.CS+(h>v?R()*8:(R()<.5?-3.4:3.4)),G.Z0+(j+.5)*G.CS+(h>v?(R()<.5?-3.4:3.4):R()*8),(h>v?Math.PI/2:0)+(R()-.5)*(R()<.2?1.6:.2)]);}
 const im=new THREE.InstancedMesh(g,solidMat(),L.length),M=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),o=new THREE.Vector3(1.15,1.15,1.15),c=new THREE.Color(),pal=[0x7c828a,0x3a3f46,0x9aa3ad,0x5a2624,0x24384f,0xb5bac0,0x2b2d30];
 L.forEach(([x,z,a],i)=>{im.setMatrixAt(i,M.compose(new THREE.Vector3(x,G.ground(x,z),z),q.setFromAxisAngle(Y,a),o));im.setColorAt(i,c.setHex(pal[R()*7|0]));});im.computeBoundingSphere();im.matrixAutoUpdate=false;im.receiveShadow=true;scene.add(im);
}
