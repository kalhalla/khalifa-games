// what a battle leaves on the ground: craters, tracks, footprints, trenches, wire. Only matters close to
import * as THREE from 'three';
import * as G from './world.js';
import {Kit} from './kit.js';
import {nearBits,solidMat} from './city.js';
const rnd=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;};
const M4=new THREE.Matrix4(),X=new THREE.Vector3(),Y=new THREE.Vector3(),Z=new THREE.Vector3(),S=new THREE.Vector3();
function lay(x,z,a,w,l,up=.05){const q=1.2,y=G.ground(x,z);Y.set(G.ground(x-q,z)-G.ground(x+q,z),2*q,G.ground(x,z-q)-G.ground(x,z+q)).normalize();Z.set(-Math.sin(a),0,Math.cos(a));X.crossVectors(Y,Z).normalize();Z.crossVectors(X,Y);return M4.makeBasis(X,Y,Z).scale(S.set(w,1,l)).setPosition(x,y+up,z);}
class Ring{constructor(scene,tex,n,order){const g=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);this.n=n;this.i=0;this.lo=n;this.hi=-1;
  this.m=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6}),n);this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.m.frustumCulled=false;this.m.receiveShadow=true;this.m.renderOrder=order;this.m.count=0;scene.add(this.m);}
 add(x,z,a,w,l,up){this.m.setMatrixAt(this.i,lay(x,z,a,w,l,up));this.lo=Math.min(this.lo,this.i);this.hi=Math.max(this.hi,this.i);this.i++;this.m.count=Math.max(this.m.count,this.i);if(this.i>=this.n)this.i=0;}
 flush(){if(this.hi<0)return;const a=this.m.instanceMatrix;a.clearUpdateRanges();a.addUpdateRange(this.lo*16,(this.hi-this.lo+1)*16);a.needsUpdate=true;this.lo=this.n;this.hi=-1;}
 clear(){this.i=0;this.m.count=0;}}
function craterTex(){return cv(256,256,x=>{const R=rnd(3);x.translate(128,128);
 for(let i=0;i<620;i++){const a=R()*6.283,r=34+Math.pow(R(),1.9)*92,l=3+R()*13*(1-r/140);x.strokeStyle=`rgba(${34+R()*26|0},${28+R()*20|0},${22+R()*14|0},${.35+R()*.5})`;x.lineWidth=1+R()*3.2*(1-r/150);x.beginPath();x.moveTo(Math.cos(a)*r,Math.sin(a)*r);x.lineTo(Math.cos(a)*(r+l),Math.sin(a)*(r+l));x.stroke();}
 for(let i=0;i<90;i++){const a=i/90*6.283,r=40+R()*9;x.fillStyle=`rgb(${66+R()*30|0},${54+R()*22|0},${42+R()*16|0})`;x.beginPath();x.arc(Math.cos(a)*r,Math.sin(a)*r,5+R()*7,0,7);x.fill();}
 const g=x.createRadialGradient(-7,-9,4,0,0,42);g.addColorStop(0,'#15110e');g.addColorStop(.55,'#241d17');g.addColorStop(1,'#4a3c2f');x.fillStyle=g;x.beginPath();for(let i=0;i<=40;i++){const a=i/40*6.283,r=37+R()*6;x.lineTo(Math.cos(a)*r,Math.sin(a)*r);}x.fill();});}
function ashTex(){return cv(128,128,x=>{const R=rnd(44);for(let i=0;i<1500;i++){const a=R()*6.28,r=Math.sqrt(R())*60,X=64+Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.6)*r,Y=64+Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),.6)*r,k=1-r/64;x.fillStyle=`rgba(${26+R()*36|0},${23+R()*30|0},${21+R()*26|0},${.15+k*.7})`;x.beginPath();x.arc(X,Y,1.5+R()*5*k+1,0,7);x.fill();}});}
function trackTex(){return cv(64,64,x=>{for(const s of [13,51])for(let j=0;j<8;j++){x.fillStyle=`rgba(${86+j%3*9},${86+j%3*8},${92+j%3*8},${.55+(j%2)*.2})`;x.fillRect(s-8,j*8+1,16,5.4);x.fillStyle='rgba(112,117,130,.5)';x.fillRect(s-9,j*8,18,8);}});}
function footTex(){return cv(64,64,x=>{const R=rnd(9);for(let i=0;i<15;i++){x.fillStyle=`rgba(62,68,84,${.45+R()*.35})`;x.beginPath();x.ellipse(8+R()*48,4+R()*56,2.1,3.6,(R()-.5)*.5,0,7);x.fill();}});}
function trenchTex(){return cv(512,256,x=>{const R=rnd(21);
 for(let i=0;i<7000;i++){const e=Math.pow(R(),2.1),up=R()<.5,s=up?96-e*92:160+e*92,l=1-e;x.fillStyle=`rgba(${62+R()*40|0},${50+R()*30|0},${38+R()*24|0},${.12+l*l*.85})`;const X=R()*512,w=1+R()*6*l,h=.8+R()*4*l;for(const o of [0,X<12?512:X>500?-512:0]){x.beginPath();x.ellipse(X+o,s,w,h,(R()-.5)*1.6,0,7);x.fill();}}
 for(let i=0;i<512;i+=3){for(const y of [88,168]){x.fillStyle=`rgb(${72+R()*34|0},${58+R()*26|0},${43+R()*20|0})`;x.beginPath();x.arc(i,y+(R()-.5)*9,6+R()*5,0,7);x.fill();}}
 x.fillStyle='#1b1511';x.fillRect(0,98,512,60);const g=x.createLinearGradient(0,98,0,158);g.addColorStop(0,'rgba(0,0,0,.9)');g.addColorStop(.5,'rgba(0,0,0,.2)');g.addColorStop(1,'rgba(98,78,58,.75)');x.fillStyle=g;x.fillRect(0,98,512,60);
 for(let i=0;i<512;i+=9){x.fillStyle=`rgba(120,98,72,${.2+R()*.35})`;x.fillRect(i,140,2.5,18);x.fillStyle=`rgba(128,106,80,${.25+R()*.2})`;x.fillRect(i,122,6,9);}
 for(let i=0;i<150;i++){x.fillStyle=`rgba(214,222,234,${.35+R()*.5})`;x.beginPath();x.ellipse(R()*512,R()<.5?30+R()*50:176+R()*50,2+R()*7,1+R()*3,0,0,7);x.fill();}});}
function wireTex(){return cv(256,64,x=>{x.lineWidth=2.6;for(let k=0;k<2;k++){x.strokeStyle=k?'#54504d':'#34302f';x.beginPath();for(let i=0;i<=420;i++){const t=i/420,a=t*6.283*14+k;x.lineTo(t*256+Math.cos(a)*15,34+Math.sin(a)*25);}x.stroke();}x.strokeStyle='#2c2724';x.lineWidth=3;for(const p of [32,160]){x.beginPath();x.moveTo(p,2);x.lineTo(p,64);x.stroke();}});}
export class Field{
 constructor(scene,bad){this.scene=scene;this.bad=bad;this.cr=new Ring(scene,craterTex(),900,1);this.tk=new Ring(scene,trackTex(),4200,2);this.ft=new Ring(scene,footTex(),1800,2);this.st=new Ring(scene,cv(64,64,x=>{const R=rnd(8);for(let i=0;i<70;i++){const a=R()*6.28,r=R()*R()*29;x.fillStyle=`rgba(${78+R()*30|0},10,10,${.35+R()*.4})`;x.beginPath();x.arc(32+Math.cos(a)*r,32+Math.sin(a)*r,1+R()*4*(1-r/34),0,7);x.fill();}}),300,2);this.ash=new Ring(scene,ashTex(),260,1);
  {const k=new Kit();k.box(0,.5,0,1,1,1,[1,1,1]);this.rb=new THREE.InstancedMesh(k.geo(),solidMat(),5200);this.rb.count=0;this.ri=0;this.rb.frustumCulled=false;this.rb.castShadow=this.rb.receiveShadow=true;this.rb.setColorAt(0,new THREE.Color(1,1,1));scene.add(this.rb);}
  const t=trenchTex();t.wrapS=THREE.RepeatWrapping;this.tm=new THREE.MeshLambertMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-10});const w=wireTex();w.wrapS=THREE.RepeatWrapping;this.wm=new THREE.MeshLambertMaterial({map:w,alphaTest:.06,transparent:true,side:THREE.DoubleSide});this.tr=[];this.fixed(scene);}
 // what is left inside a building once the roof has gone
 rubble(b){const w=b.w||34,d=b.d||34,c=Math.cos(b.a||0),s=Math.sin(b.a||0),n=Math.min(90,14+w*d*.16|0),C=new THREE.Color(),q=new THREE.Quaternion(),e=new THREE.Euler(),pal=[[.36,.20,.15],[.50,.41,.30],[.20,.19,.19],[.13,.12,.12],[.42,.40,.38],[.25,.18,.13]];
  // stumps of inner walls and charred roof beams leaning in the heap
  const put=(x,y,z,ex,ey,ez,sx,sy,sz,p)=>{M4.compose(X.set(x,y,z),q.setFromEuler(e.set(ex,ey,ez)),S.set(sx,sy,sz));const k=this.ri++%5200;this.rb.setMatrixAt(k,M4);this.rb.setColorAt(k,C.setRGB(p[0],p[1],p[2]));this.rb.count=Math.max(this.rb.count,k+1);};
  const pap=[[.46,.42,.33],[.33,.40,.40],[.48,.35,.30],[.40,.40,.37]];if(b.w&&b.h>4){const m=Math.max(1,Math.round(w/9));for(let i=0;i<m;i++){const u=((i+.5)/m-.5)*w+(Math.random()-.5)*2,hh=b.h*(.16+Math.random()*.34),v=(Math.random()-.5)*d*.3;put(b.x+c*u-s*v,G.ground(b.x+c*u,b.z+s*u)-.3,b.z+s*u+c*v,0,-(b.a||0),(Math.random()-.5)*.12,.3,hh,d*(.35+Math.random()*.4),pap[Math.random()*4|0]);}}
  for(let i=0;i<Math.min(16,5+w*.4|0);i++){const u=(Math.random()-.5)*w*.9,v=(Math.random()-.5)*d*.7,x=b.x+c*u-s*v,z=b.z+s*u+c*v;if(!b.w&&!this.bad(x,z,0))continue;put(x,G.ground(x,z)+.2,z,(Math.random()-.5)*1.5,Math.random()*6.283,(Math.random()-.5)*1.5,.24,3+Math.random()*4,.28,[.05,.042,.038]);}
  this.ash.add(b.x,b.z,b.a||0,w*1.35,d*1.5,.09);
  for(let i=0;i<n;i++){const u=(Math.random()-.5)*w*1.04,v=(Math.random()-.5)*d*1.15,x=b.x+c*u-s*v,z=b.z+s*u+c*v;if(!b.w&&!this.bad(x,z,0))continue;const mid=1-Math.max(Math.abs(u)/w,Math.abs(v)/d)*1.7,l=Math.random()<.16?3+Math.random()*3:.6+Math.random()*1.7,h=l>3?.28:.4+Math.random()*.9;
   M4.compose(X.set(x,G.ground(x,z)-.3+Math.max(0,mid)*Math.random()*2.2,z),q.setFromEuler(e.set((Math.random()-.5)*.9,Math.random()*6,(Math.random()-.5)*.9)),S.set(l,h,l>3?.32:.5+Math.random()*1.5));const k=this.ri++%5200;this.rb.setMatrixAt(k,M4);const p=pal[Math.random()*pal.length|0],g=.7+Math.random()*.5;this.rb.setColorAt(k,C.setRGB(p[0]*g,p[1]*g,p[2]*g));this.rb.count=Math.max(this.rb.count,k+1);}
  this.rb.instanceMatrix.needsUpdate=true;this.rb.instanceColor.needsUpdate=true;}
 reset(b){this.ash.clear();this.st.clear();this.rb.count=0;this.ri=0;this.cr.clear();this.tk.clear();this.ft.clear();for(const t of this.tr)for(const m of t.m){this.scene.remove(m);m.geometry.dispose();}this.tr=[];
  for(const u of b.units)if(!u.side&&(u.type==='inf'||u.type==='at'))this.dig(u,b);
  const R=rnd(5);for(const u of b.units)if(!u.side&&!u.T.rear)for(let i=0;i<26;i++){const a=R()*6.283,r=50+R()*260,x=u.x+Math.cos(a)*r,z=u.z+Math.sin(a)*r;if(!this.bad(x,z,4)&&G.kind(x,z)!==1)this.crater(x,z,3.5+R()*R()*8);}this.flush();}
 crater(x,z,s){if(G.kind(x,z)===3||this.bad(x,z,0))return;this.cr.add(x,z,Math.random()*6.28,(s*=.62+Math.random()*.6)*2.7,s*2.5,.07);}
 stain(x,z){this.st.add(x,z,Math.random()*6.28,2.4+Math.random()*1.6,2+Math.random()*1.6,.06);}
 track(x,z,a,w,l){this.tk.add(x,z,a,w,l,.05);}
 foot(x,z,a){this.ft.add(x,z,a,2.6,3.2,.05);}
 flush(){this.cr.flush();this.tk.flush();this.ft.flush();this.ash.flush();this.st.flush();}
 // a fire trench with traverses, a communication trench back, wire in front; broken where streets and buildings are
 dig(u,b){for(const t of this.tr)if(t.u===u.id&&Math.hypot(t.x-u.x,t.z-u.z)<120)return t;for(const t of this.tr)if(Math.hypot(t.x-u.x,t.z-u.z)<70)return t.side===u.side?t:null;if(this.tr.length>46)return null;
  let e=null,bd=1400;for(const q of b.units)if(q.side!==u.side&&q.n>0){const d=Math.hypot(q.x-u.x,q.z-u.z);if(d<bd){bd=d;e=q;}}
  const R=rnd(u.id*77),a=e?Math.atan2(e.z-u.z,e.x-u.x):u.side?2.4:-.75+(R()-.5)*.5,f=[Math.cos(a),Math.sin(a)],r=[-f[1],f[0]];let best=null,bs=0;
  for(let k=0;k<30;k++){const q=k?22+R()*95:0,g=R()*6.283,cx=u.x+Math.cos(g)*q,cz=u.z+Math.sin(g)*q;let s=0;for(let i=-8;i<=8;i++)s+=this.free(cx+r[0]*i*9,cz+r[1]*i*9)?1:0;s-=q*.02;if(s>bs){bs=s;best=[cx,cz];}}
  if(bs<5)return null;const [cx,cz]=best,L=[],add=(o,p)=>L.push([cx+r[0]*o+f[0]*p,cz+r[1]*o+f[1]*p]);
  const ph=R()*6,am=5+R()*6;for(let i=-6;i<=6;i++){const o=i*13+(R()-.5)*5,p=Math.sin(i*.62+ph)*am+(R()-.5)*7;add(o-1.5,p);add(o+1.5,p+(R()-.5)*3);}
  const D=[],dk=R()<.5?-1:1;for(let i=0;i<6;i++)D.push([cx+r[0]*dk*(40+i*7)+f[0]*(Math.sin((dk*3)*.62+ph)*am*0-2-i*i*1.5),cz+r[1]*dk*(40+i*7)+f[1]*(-2-i*i*1.5)]);
  const C=[];for(let i=0;i<9;i++)C.push([cx-f[0]*(2+i*8)+r[0]*(Math.sin(i*1.3)*6+8),cz-f[1]*(2+i*8)+r[1]*(Math.sin(i*1.3)*6+8)]);
  const W=[];for(let i=-10;i<=10;i++)W.push([cx+r[0]*i*8+f[0]*(25+(R()-.5)*3),cz+r[1]*i*8+f[1]*(25+(R()-.5)*3)]);
  const t={u:u.id,rx:r[0],rz:r[1],x:cx,z:cz,side:u.side,m:[],pts:[]};for(const [P,w] of [[L,11],[C,9],[D,9]]){const m=this.ribbon(P,w);if(m){t.m.push(m);}}const wi=this.fence(W);if(wi)t.m.push(wi);
  for(let i=0;i<L.length-1;i++)for(let k=0;k<4;k++){const q=k/4,x=L[i][0]+(L[i+1][0]-L[i][0])*q,z=L[i][1]+(L[i+1][1]-L[i][1])*q;if(this.free(x,z))t.pts.push([x,z]);}
  for(let i=1;i<C.length;i++)if(this.free(...C[i]))t.pts.push(C[i]);
  this.tr.push(t);return t;}
 free(x,z){return !this.bad(x,z,2.6)&&G.kind(x,z)!==1;}
 ribbon(P,w){const p=[],n=[],uv=[],ix=[];let run=0,prev=null,c=0;
  // round the corners, then step finely so it hugs the ground
  let Q=P;for(let k=0;k<2;k++){const o=[Q[0]];for(let i=0;i<Q.length-1;i++){const a=Q[i],b=Q[i+1];o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]);}o.push(Q[Q.length-1]);Q=o;}
  const PR=[[-.5,0],[-.17,.38],[-.095,.02],[.095,.02],[.17,.38],[.5,0]];
  for(let i=0;i<Q.length;i++){const a=Q[Math.max(0,i-1)],b=Q[Math.min(Q.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l,[x,z]=Q[i];if(i)run+=Math.hypot(x-Q[i-1][0],z-Q[i-1][1]);
   if(!this.free(x,z)){prev=null;continue;}
   for(const [o,h] of PR){const X=x+nx*o*w,Z=z+nz*o*w;p.push(X,G.ground(X,Z)+h+.06,Z);n.push(nx*(h>.2?Math.sign(o)*.5:0),1,nz*(h>.2?Math.sign(o)*.5:0));uv.push(run/22,o+.5);}
   if(prev!==null)for(let k=0;k<PR.length-1;k++)ix.push(prev+k,c+k,prev+k+1,prev+k+1,c+k,c+k+1);prev=c;c+=PR.length;}
  if(!ix.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  // either winding can face up; flip if needed
  {const A=new THREE.Vector3().fromArray(p,ix[0]*3),B=new THREE.Vector3().fromArray(p,ix[1]*3).sub(A),C2=new THREE.Vector3().fromArray(p,ix[2]*3).sub(A);if(B.cross(C2).y<0)for(let i=0;i<ix.length;i+=3){const q=ix[i+1];ix[i+1]=ix[i+2];ix[i+2]=q;}}
  g.setIndex(ix);const m=new THREE.Mesh(g,this.tm);m.receiveShadow=true;m.renderOrder=1;this.scene.add(m);return m;}
 fence(P){const p=[],n=[],uv=[];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];if(!this.free(...a)||!this.free(...b))continue;const ya=G.ground(...a)-.1,yb=G.ground(...b)-.1,h=1.5;for(const [q,y,u,v] of [[a,ya,i,0],[b,yb,i+1,0],[b,yb+h,i+1,1],[a,ya,i,0],[b,yb+h,i+1,1],[a,ya+h,i,1]]){p.push(q[0],y,q[1]);n.push(0,1,0);uv.push(u,v);}}
  if(!p.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));const m=new THREE.Mesh(g,this.wm);m.castShadow=true;this.scene.add(m);return m;}
 // lamp posts on every street, garden hedges, steel hedgehogs on the main roads in
 fixed(scene){const R=rnd(31),post=new Kit(),c=[.30,.31,.32];post.bar([0,0,0],[0,7.6,0],.09,c,5,.06);post.bar([0,7.5,0],[1.5,8,0],.05,c,4);post.box(1.7,8,0,.8,.12,.26,[.42,.43,.44]);
  const hh=new Kit();for(const q of [[1,1],[1,-1],[-1,1]])hh.bar([-.75*q[0],.0,-.75*q[1]],[.75*q[0],1.5,.75*q[1]],.1,[.27,.19,.15],4);
  const he=new Kit();he.box(0,.55,0,1,1.1,1,[.17,.19,.15]);he.box(0,1.14,0,1.04,.12,1.1,[.82,.86,.92]);
  const A=[],B=[],H=[],k=(i,j)=>i<0||j<0||i>=G.GW||j>=G.GH?0:G.cells[j*G.GW+i]>>4;
  for(let j=1;j<G.GH-1;j++)for(let i=1;i<G.GW-1;i++){if(k(i,j)!==1)continue;const x=G.X0+(i+.5)*G.CS,z=G.Z0+(j+.5)*G.CS;if(((i*7+j*13)%5)===0)for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])if(k(i+a,j+b)!==1){const X=x+a*6.4,Z=z+b*6.4;if(!this.bad(X,Z,.6))A.push([X,Z,Math.atan2(b,-a),1]);break;}}
  for(const p of [[720,300],[730,620],[2930,420],[2760,900],[3420,1815],[3240,1830],[3260,1420],[2780,1330],[2440,1745],[3200,2660],[1180,1600],[700,1500]]){const [x,z]=G.px(...p);for(let i=0;i<22;i++){const X=x+(R()-.5)*70,Z=z+(R()-.5)*70;if(G.kind(X,Z)===1&&!this.bad(X,Z,1))B.push([X,Z,R()*3,1.15]);}}
  for(const b of G.rects){if(b.st!==1||b.w<7)continue;const c=Math.cos(b.a),s=Math.sin(b.a);for(const e of [1,-1])if(G.kind(b.x-s*e*(b.d/2+13),b.z+c*e*(b.d/2+13))===1){const o=b.d/2+5;for(const q of [-1,1]){const l=b.w/2-1.1,X=b.x-s*e*o+c*q*(l/2+1.1),Z=b.z+c*e*o+s*q*(l/2+1.1);if(!this.bad(X,Z,1.2)&&G.kind(X,Z)!==1)H.push([X,Z,-b.a,1,l,.8]);}break;}}
  const mat=solidMat(),q=new THREE.Quaternion(),U=new THREE.Vector3(0,1,0),T=560;
  for(const [L,kt,d,sh] of [[A,post,900,1],[B,hh,900,1],[H,he,820,0]]){const ch={},g=kt.geo();for(const o of L){const key=((o[0]-G.X0)/T|0)+'_'+((o[1]-G.Z0)/T|0);(ch[key]=ch[key]||[]).push(o);}
   for(const key in ch){const l=ch[key],m=new THREE.InstancedMesh(g,mat,l.length);l.forEach(([x,z,a,s,w,dd],i)=>m.setMatrixAt(i,M4.compose(X.set(x,G.ground(x,z)-.05,z),q.setFromAxisAngle(U,a),S.set(w||s,s,dd||s))));m.computeBoundingSphere();m.castShadow=!!sh;m.receiveShadow=true;m.matrixAutoUpdate=false;const [i,j]=key.split('_').map(Number);scene.add(m);nearBits.push({m,d,x:G.X0+(i+.5)*T,z:G.Z0+(j+.5)*T});}}}
}
