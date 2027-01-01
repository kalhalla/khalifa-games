// what each man and each vehicle does by himself. The battle decides where a company is and who it is fighting;
// this decides who takes which wall, who covers while others run, who throws himself flat. No graphics in here.
import * as G from './world.js';
const RES=2.6812,OW=Math.ceil(G.W/RES),OH=Math.ceil(G.H/RES),occ=new Uint8Array(OW*OH);
function fill(pts){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const [x,z] of pts){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
 for(let j=Math.max(0,(z0-G.Z0)/RES|0);j<=Math.min(OH-1,(z1-G.Z0)/RES);j++)for(let i=Math.max(0,(x0-G.X0)/RES|0);i<=Math.min(OW-1,(x1-G.X0)/RES);i++){const x=G.X0+(i+.5)*RES,z=G.Z0+(j+.5)*RES;let c=false;for(let a=0,p=pts.length-1;a<pts.length;p=a++){const A=pts[a],B=pts[p];if((A[1]>z)!==(B[1]>z)&&x<(B[0]-A[0])*(z-A[1])/(B[1]-A[1])+A[0])c=!c;}if(c)occ[j*OW+i]=1;}}
for(const b of G.rects){const c=Math.cos(b.a)/2,s=Math.sin(b.a)/2,w=b.w+1.2,d=b.d+1.2;fill([[b.x+c*w-s*d,b.z+s*w+c*d],[b.x-c*w-s*d,b.z-s*w+c*d],[b.x-c*w+s*d,b.z-s*w-c*d],[b.x+c*w+s*d,b.z+s*w-c*d]]);}
for(const b of G.polys)fill(b.rings[0]);
export const isOcc=(x,z)=>{const i=(x-G.X0)/RES|0,j=(z-G.Z0)/RES|0;return i<0||j<0||i>=OW||j>=OH?1:occ[j*OW+i];};
export const bad=(x,z,r)=>isOcc(x,z)||G.kind(x,z)===3||(r>0&&(isOcc(x+r,z)||isOcc(x-r,z)||isOcc(x,z+r)||isOcc(x,z-r)));
const MEN={inf:1,para:1,at:1,rinf:1,vdv:1};
const R=Math.random,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(v,a,b)=>v<a?a:v>b?b:v;
// shell holes men can use, by 8 m square
const holes=new Map(),hk=(x,z)=>((x-G.X0)/8|0)*4096+((z-G.Z0)/8|0);
export const hole=(x,z)=>{if(holes.size>4000)holes.clear();holes.set(hk(x,z),[x,z]);};export const noHoles=()=>holes.clear();
function free(x,z,r){if(!bad(x,z,r))return [x,z];for(let q=3;q<46;q+=3)for(let k=0;k<8;k++){const a=k*.785+q,X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q;if(!bad(X,Z,r))return [X,Z];}return [x,z];}
// the best place to be near a point, with the danger lying along f
function cover(v,x,z,rad,f){let b=null,bs=-1e9;const fx=Math.sin(f),fz=-Math.cos(f);
 for(let i=0;i<12;i++){const a=R()*6.283,q=i?Math.sqrt(R())*rad:0;let X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q,s=-q*.05+R()*.3,hug=0;if(bad(X,Z,0))continue;
  const h=holes.get(hk(X,Z));if(h){X=h[0]+(R()-.5)*2;Z=h[1]+(R()-.5)*2;s+=1.5;if(bad(X,Z,0))continue;}
  for(let k=1.5;k<8;k+=1.6)if(isOcc(X+fx*k,Z+fz*k)){s+=2.3;hug=1;while(k>2.2&&!isOcc(X+fx*1.9,Z+fz*1.9)){X+=fx*.8;Z+=fz*.8;k-=.8;}break;}
  if(!hug&&(isOcc(X+fz*2.4,Z-fx*2.4)||isOcc(X-fz*2.4,Z+fx*2.4)))s+=.9;if(G.kind(X,Z)===2)s+=.8;if(G.kind(X,Z)===1)s-=.9;
  for(const e of v.e)if(e.px!==undefined&&Math.abs(e.px-X)<1.9&&Math.abs(e.pz-Z)<1.9){s-=2.5;break;}
  if(s>bs){bs=s;b=[X,Z,hug];}}
 if(b)return b;const q=free(x,z,0);return [q[0],q[1],0];}
export function makeView(u){const inf=MEN[u.type],v={e:[],mode:'post',wt:0,hx:u.x,hz:u.z,face:u.h,inf,secs:[],bt:0,acc:0,fresh:1},S=inf?8:1;
 for(let i=0;i<u.n0;i++){const a=R()*6.28,r=Math.sqrt(R())*u.T.ur*.8,[x,z]=free(u.x+Math.cos(a)*r,u.z+Math.sin(a)*r,inf?0:4);v.e.push({x,z,h:u.h,tx:x,tz:z,vx:0,vz:0,sp:0,p:R(),s:i/S|0,k:i,ph:R(),pose:0,pt:0,w:0,go:0,dive:0,wait:0,look:0,lt:0,jt:5+R()*12});}
 for(let i=0;i<Math.ceil(u.n0/S);i++)v.secs.push({i,x:0,z:0,slot:i});return v;}
// where every vehicle is and where it means to stop, in 9 m squares, so that no two want the same ground
const cars=new Map(),ck=(x,z)=>((x-G.X0)/9|0)*4096+((z-G.Z0)/9|0);
function around(x,z,f){for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const l=cars.get(ck(x+i*9,z+j*9));if(l)for(const o of l)if(f(o))return true;}return false;}
const taken=(x,z,e)=>around(x,z,o=>o!==e&&(Math.hypot(o.x-x,o.z-z)<8.5||o.px!==undefined&&Math.hypot(o.px-x,o.pz-z)<8.5));
// vehicles that have ended up too close ease apart, along their tracks if they can. Call once a frame with all the vehicle companies.
export function apart(vs,dt){cars.clear();for(const v of vs)for(const e of v.e){const k=ck(e.x,e.z),l=cars.get(k);l?l.push(e):cars.set(k,[e]);}
 for(const v of vs)for(const e of v.e){let fx=0,fz=0;around(e.x,e.z,o=>{if(o===e)return false;let dx=e.x-o.x,dz=e.z-o.z,d=Math.hypot(dx,dz);if(d>7.4)return false;if(d<.05){dx=e.p-.5;dz=o.p-.5;d=Math.hypot(dx,dz)||1;}const f=(7.4-d)/7.4/d;fx+=dx*f;fz+=dz*f;return false;});
  const m=Math.hypot(fx,fz);let wx=0,wz=0;if(m>.02){const s=Math.min(1.5,m*4+.3),al=(fx*Math.sin(e.h)-fz*Math.cos(e.h))/m,lx=Math.cos(e.h),lz=Math.sin(e.h),la=(fx*lx+fz*lz)/m,A=Math.abs(al)>.25?Math.sign(al)*s:0,L=la*s*.45;wx=Math.sin(e.h)*A+lx*L;wz=-Math.cos(e.h)*A+lz*L;if(bad(e.x+wx*2,e.z+wz*2,0)&&!isOcc(e.x,e.z))wx=wz=0;}
  const k=1-Math.exp(-dt*2.5);e.ax=(e.ax||0)+(wx-(e.ax||0))*k;e.az=(e.az||0)+(wz-(e.az||0))*k;if(Math.abs(e.ax)+Math.abs(e.az)<.01)continue;const X=e.ax*dt,Z=e.az*dt;e.x+=X;e.z+=Z;if(!e.go&&e.px!==undefined){e.tx+=X;e.tz+=Z;e.px+=X;e.pz+=Z;}}}
const gun=u=>u.type==='mor'||u.T.rear;
function slotAt(u,v,j,n){const Rr=u.T.ur;if(v.inf){const nf=Math.ceil(n*.67);return j<nf?[(j-(nf-1)/2)*(Rr*2/nf),7]:[(j-nf-(n-nf-1)/2)*(Rr*1.5/Math.max(1,n-nf)),-22];}
 const gap=gun(u)?Math.max(18,Rr*2/n):Math.min(26,Rr*2.7/n);return [(j-(n-1)/2)*gap,j%2?-13:5];}
const place=(v,s)=>{const c=Math.cos(v.face),q=Math.sin(v.face);return [v.hx+c*s[0]+q*s[1],v.hz+q*s[0]-c*s[1]];};
function deploy(u,v,s,x,z,quick){s.x=x;s.z=z;for(const e of v.e)if(e.s===s.i){if(v.inf){const c=cover(v,x+(R()-.5)*9,z+(R()-.5)*7,10,v.face);e.px=c[0];e.pz=c[1];e.hug=c[2];e.pit=0;}else{let c=null;for(let i=0;i<9;i++){const q=4+i*3;c=free(x+(R()-.5)*q,z+(R()-.5)*q,4.2);if(!taken(c[0],c[1],e))break;}e.px=c[0];e.pz=c[1];}
  e.tx=e.px;e.tz=e.pz;e.rv=0;e.go=1;e.wait=quick?R()*.5:R()*1.3;}}
// sections take the nearest places in the line, so nobody crosses over
function spread(u,v,quick){const live=v.secs.filter(s=>v.e.some(e=>e.s===s.i)),n=live.length,c=Math.cos(v.face),q=Math.sin(v.face);for(const s of live){let a=0,b=0,k=0;for(const e of v.e)if(e.s===s.i){a+=(e.x-v.hx)*c+(e.z-v.hz)*q;b+=(e.x-v.hx)*q-(e.z-v.hz)*c;k++;}s.la=a/k;s.fo=b/k;}
 v.n=n;const nf=v.inf?Math.ceil(n*.67):n,f=[...live].sort((a,b)=>b.fo-a.fo),F=f.slice(0,nf).sort((a,b)=>a.la-b.la),B=f.slice(nf).sort((a,b)=>a.la-b.la);F.forEach((s,i)=>s.slot=i);B.forEach((s,i)=>s.slot=nf+i);
 for(const s of live){const [x,z]=place(v,slotAt(u,v,s.slot,n));deploy(u,v,s,x,z,quick);}}
function manTrench(v){const P=v.t.pts,n=v.e.length,o=[...v.e].sort((a,b)=>(a.x-v.t.x)*v.t.rx+(a.z-v.t.z)*v.t.rz-(b.x-v.t.x)*v.t.rx-(b.z-v.t.z)*v.t.rz);o.forEach((e,i)=>{const p=P[(i*P.length/n|0)%P.length];e.px=e.tx=p[0]+(R()-.5)*.8;e.pz=e.tz=p[1]+(R()-.5)*.8;e.pit=1;e.go=1;e.wait=R();});}
// --- one step for one company. c: {bl: fresh blasts, inc: shells about to land, dig(u): a trench or null, off: nobody is looking}
export function think(u,v,b,dt,c){
 const t=b.t,inf=v.inf;if(c.off){v.acc+=dt;if(v.acc<.3)return;dt=v.acc;v.acc=0;}else if(v.acc){dt+=v.acc;v.acc=0;}if(dt<=0)return;
 const k=1-Math.exp(-dt*5);v.hx+=(u.x-v.hx)*k;v.hz+=(u.z-v.hz)*k;if(Math.hypot(u.x-v.hx,u.z-v.hz)>60){v.hx=u.x;v.hz=u.z;}
 const tg=u.tg&&u.tg.n>0?u.tg:null,hot=!!tg||t-u.hit<4,run=u.st==='broken'||u.ord==='back';if(hot)v.hotT=t;
 const want=!u.mv?'post':u.ord==='rev'&&!inf?'rev':!run&&t-(v.hotT??-9)<5?'bound':'travel';
 if(want!==v.mode){v.wt+=dt;if(v.wt>(v.mode==='travel'?.35:want==='travel'?1.3:.5)||want==='rev'){v.wt=0;const from=v.mode;v.mode=want;
   if(want==='travel'){v.t=null;v.dugIn=0;const q=Math.sin(u.h),r=-Math.cos(u.h);[...v.e].sort((a,b)=>(b.x-a.x)*q+(b.z-a.z)*r).forEach((e,i)=>{e.k=i;e.s=inf?i>>3:e.s;e.pit=0;e.px=undefined;e.wait=R()*.6+(i>>3)*.12;});}
   else if(from==='travel'||from==='rev'){v.face=tg?Math.atan2(tg.x-u.x,-(tg.z-u.z)):u.h;spread(u,v,hot);}
   if(want==='bound'){v.t=null;v.dugIn=0;for(const e of v.e)e.pit=0;}}}else v.wt=0;
 if(v.fresh){v.fresh=0;v.face=u.h;spread(u,v,0);if(!u.path.length)for(const e of v.e){e.x=e.tx;e.z=e.tz;e.wait=0;}}
 if(v.mode==='post'||v.mode==='bound'){
  // turn the line only if the danger has really moved round, and has stayed there
  if(tg){const a=Math.atan2(tg.x-u.x,-(tg.z-u.z));if(Math.abs(wrap(a-v.face))>.95){v.ft=(v.ft||0)+dt;if(v.ft>4&&!v.t){v.ft=0;v.face=a;spread(u,v,0);}}else v.ft=0;}
  if(inf&&!v.dugIn&&v.mode==='post'&&u.dug>.6&&G.urban(u.x,u.z)<.75){v.dugIn=1;v.t=c.dig(u);if(v.t&&v.t.pts.length>8)manTrench(v);else v.t=null;}
  // fire and movement: the section furthest behind runs while the rest keep shooting
  v.bt-=dt;if(!v.t&&v.bt<=0){v.bt=v.mode==='bound'?(inf?.55:1.1)+R()*.4:1;let w=null,wd=inf?15:24;const mv=new Set();for(const e of v.e)if(e.go)mv.add(e.s);const cap=Math.ceil((v.n||1)*(u.ord==='assault'?.6:.45));
   if(mv.size<cap)for(const s of v.secs){if(mv.has(s.i)||!v.e.some(e=>e.s===s.i))continue;const [x,z]=place(v,slotAt(u,v,s.slot,v.n||1)),d=Math.hypot(x-s.x,z-s.z);if(d>wd){wd=d;w=[s,x,z];}}
   if(w){const [s,x,z]=w,d=Math.hypot(x-s.x,z-s.z),f=v.mode==='bound'?Math.min(1,(inf?34:46)/d):1;deploy(u,v,s,s.x+(x-s.x)*f,s.z+(z-s.z)*f,1);}}
 }else if(v.mode==='travel'){
  // the column: everyone walks the ground the man in front walked
  const T=u.trail,P=[[v.hx,v.hz,0]];let l=0;for(let i=T.length-1;i>=0;i--){const q=P[P.length-1],d=Math.hypot(T[i][0]-q[0],T[i][1]-q[1]);if(d<1.5)continue;l+=d;P.push([T[i][0],T[i][1],l]);}
  const at=(s,o)=>{if(s<=0||P.length<2){const q=P[1]||[v.hx-Math.sin(u.h),v.hz+Math.cos(u.h),1],d=Math.hypot(P[0][0]-q[0],P[0][1]-q[1])||1;o[0]=P[0][0]-(P[0][0]-q[0])/d*s;o[1]=P[0][1]-(P[0][1]-q[1])/d*s;return 0;}
   let lo=0,hi=P.length-1;if(s>=l){o[0]=P[hi][0];o[1]=P[hi][1];return s-l;}while(hi-lo>1){const m=lo+hi>>1;if(P[m][2]<=s)lo=m;else hi=m;}const f=(s-P[lo][2])/(P[hi][2]-P[lo][2]);o[0]=P[lo][0]+(P[hi][0]-P[lo][0])*f;o[1]=P[lo][1]+(P[hi][1]-P[lo][1])*f;return 0;};
  const a=[0,0],q=[0,0],m=[0,0];for(const e of v.e){const bk=inf?(e.k>>1)*2.7+(e.k>>3)*7:e.k*(gun(u)?20:23)+4,ov=at(bk,m);at(bk-5,a);at(bk+5,q);let dx=a[0]-q[0],dz=a[1]-q[1];const d=Math.hypot(dx,dz)||1;dx/=d;dz/=d;
   const sd=(inf?(e.k&1?4.4:-4.4)+(e.p-.5)*2.4:e.k&1?2.6:-2.6)*(1+Math.min(ov,60)*.07);e.tx=m[0]-dz*sd-dx*ov*.35;e.tz=m[1]+dx*sd-dz*ov*.35;if(ov>2&&!e.go&&Math.hypot(e.tx-e.x,e.tz-e.z)<14){e.tx=e.x;e.tz=e.z;}}
 }else if(v.mode==='rev'){if(tg)v.face=Math.atan2(tg.x-u.x,-(tg.z-u.z));for(const s of v.secs){const [x,z]=place(v,slotAt(u,v,s.slot,v.n||v.e.length));s.x=x;s.z=z;for(const e of v.e)if(e.s===s.i){e.px=e.tx=x;e.pz=e.tz=z;e.rv=1;}}}
 const bl=c.bl.filter(q=>Math.hypot(q.x-u.x,q.z-u.z)<u.T.ur*2+q.r*3+70),inc=c.inc.filter(q=>Math.hypot(q.x-u.x,q.z-u.z)<u.T.ur*2+70);
 if(inf)for(const e of v.e)man(u,v,e,t,dt,tg,hot,bl,inc,run);else if(u.T.veh)for(const e of v.e)wagon(u,v,e,t,dt,tg,hot);else for(const e of v.e)man(u,v,e,t,dt,tg,hot,bl,inc,run);
}
function man(u,v,e,t,dt,tg,hot,bl,inc,run){
 // flat on the ground when one lands close, or is heard coming
 if(!e.pit&&!run){for(const q of bl)if(q.t>(e.bt||-9)){const d=Math.hypot(q.x-e.x,q.z-e.z);if(d<q.r*1.8+9){e.bt=q.t;e.dive=Math.max(e.dive,t+.9+R()*2.2);e.scare=v.mode!=='travel'&&R()<.55?[q.x,q.z]:null;}}
  if(e.dive<t&&e.p<.8)for(const q of inc)if(Math.hypot(q.x-e.x,q.z-e.z)<q.r*1.3+6){e.dive=q.t1+.5+R()*1.2;break;}}
 const down=e.dive>t;
 if(!down&&e.scare){ // up and away from the hole, to other cover
  const [x,z]=e.scare,d=Math.hypot(e.x-x,e.z-z)||1,c=cover(v,e.x+(e.x-x)/d*13,e.z+(e.z-z)/d*13,9,v.face);e.scare=null;e.px=e.tx=c[0];e.pz=e.tz=c[1];e.hug=c[2];e.go=1;e.wait=0;}
 if(e.wait>0)e.wait-=dt;
 let dx=e.tx-e.x,dz=e.tz-e.z,d=Math.hypot(dx,dz);if(d>(v.acc||u.off?170:420)){e.x=e.tx;e.z=e.tz;e.vx=e.vz=0;d=0;}
 // start late, stop properly: this gap is what keeps them from twitching
 if(e.go){if(d<.45)e.go=0;}else if(d>(v.mode==='travel'?2.2:1.4))e.go=1;
 const top=u.T.spd*(run?1.35:v.mode==='travel'?1.06+clamp((d-4)*.03,-.3,.34):1.32)*(1-u.sup*.25);
 let sx=0,sz=0;if(e.go&&!down&&e.wait<=0&&d>.01){const s=top*clamp(d/1.8,.35,1);let a=Math.atan2(dz,dx);
  // round the corner of a building, and keep to the side first chosen
  if(d>2.5&&(e.gh||0)<t){const L=2.6,hit=q=>bad(e.x+Math.cos(a+q)*L,e.z+Math.sin(a+q)*L,0);if(e.av&&e.avT>t||hit(0)){if(!(e.avT>t))e.av=hit(.9)&&!hit(-.9)?-1:hit(-.9)&&!hit(.9)?1:(e.p<.5?1:-1);if(hit(0))e.avT=t+1.1;let q=0;for(const w of [.6,1.1,1.6,2.1])if(!hit(w*e.av)){q=w*e.av;break;}a+=q;e.stk=(e.stk||0)+dt;if(e.stk>7){e.gh=t+4;e.stk=0;}}else e.stk=0;}
  sx=Math.cos(a)*s;sz=Math.sin(a)*s;}
 const k=1-Math.exp(-dt*(down?9:5.5));e.vx+=(sx-e.vx)*k;e.vz+=(sz-e.vz)*k;const sp=Math.hypot(e.vx,e.vz);let mx=e.vx*dt,mz=e.vz*dt;const ml=Math.hypot(mx,mz);if(e.go&&ml>d&&d>0){mx=dx;mz=dz;}e.x+=mx;e.z+=mz;e.mv=Math.hypot(mx,mz);
 e.run=e.run?sp>.45:sp>.9;
 let want,rate=7;if(e.run){want=Math.atan2(e.vx,-e.vz);e.ph=(e.ph+e.mv/2.5)%1;}
 else{if(t>e.lt){e.lt=t+2.5+R()*5;e.look=(R()-.5)*(hot?.25:1.3);}want=(tg?Math.atan2(tg.x-e.x,-(tg.z-e.z)):v.face)+e.look;rate=2.6;}
 const q=wrap(want-e.h);if(e.run||Math.abs(q)>.14||e.tn){e.tn=Math.abs(q)>.03;e.h+=q*(1-Math.exp(-dt*rate));}
 if(t>e.pt){const r=R();e.pt=t+1.8+R()*3.4;e.pose=u.sup>.5?(r<.72?2:1):hot?(e.hug?(r<.55?1:r<.85?0:2):r<.45?2:r<.9?1:0):u.dug>.3?(r<.35?2:r<.85?1:0):(r<.28?1:0);}
 e.st=down?2:e.run?3:e.pit?4:e.pose;                            // 0 stand 1 kneel 2 flat 3 run 4 trench
}
function wagon(u,v,e,t,dt,tg,hot){
 // under fire a tank does not sit still: back into dead ground, then up again a little to one side
 if(v.mode==='post'&&u.T.arm>=.45&&e.px!==undefined){e.jt-=dt*(t-u.hit<5?1:tg?.3:0);if(e.jt<0){if(!e.rv){e.rv=1;const q=12+R()*9;[e.tx,e.tz]=free(e.px-Math.sin(v.face)*q,e.pz+Math.cos(v.face)*q,3);e.go=1;e.jt=5+R()*4;}else{e.rv=0;const w=(R()-.5)*16;[e.tx,e.tz]=free(e.px+Math.cos(v.face)*w,e.pz+Math.sin(v.face)*w,3);e.go=1;e.jt=12+R()*14;}}}
 if(e.wait>0)e.wait-=dt;let dx=e.tx-e.x,dz=e.tz-e.z,d=Math.hypot(dx,dz);if(d>(v.acc||u.off?200:520)){e.x=e.tx;e.z=e.tz;e.h=u.h;e.sp=0;d=0;}
 if(e.go){if(d<(v.mode==='travel'?3:2))e.go=0;}else if(d>(v.mode==='travel'?8:5.5))e.go=1;
 const max=u.T.spd*(v.mode==='travel'?1.02+clamp((d-10)*.012,-.35,.25):.9),wheel=u.T.wh;let sp=0,want=e.h;
 if(e.go&&e.wait<=0&&d>.01){let a=Math.atan2(dx,-dz);const back=e.rv&&Math.abs(wrap(a-e.h))>1.3;
  if(!back&&d>9&&(e.gh||0)<t){const L=8,hit=q=>bad(e.x+Math.sin(a+q)*L,e.z-Math.cos(a+q)*L,2.2);if(e.avT>t||hit(0)){if(!(e.avT>t))e.av=hit(.8)&&!hit(-.8)?-1:hit(-.8)&&!hit(.8)?1:(e.p<.5?1:-1);if(hit(0))e.avT=t+2;let q=0;for(const w of [.5,.9,1.4,1.9])if(!hit(w*e.av)){q=w*e.av;break;}a+=q;e.stk=(e.stk||0)+dt;if(e.stk>10){e.gh=t+6;e.stk=0;}}else e.stk=0;}
  want=back?a+Math.PI:a;const df=Math.abs(wrap(want-e.h));sp=df>.9?(wheel?2:.35):max*clamp(1.15-df*1.1,.2,1)*clamp(d/14,.22,1);if(back)sp=-Math.min(sp,max*.5);
  // keep a gap to the one in front
  for(const o of v.e)if(o!==e&&(o.k<e.k||!o.go)){const ox=o.x-e.x,oz=o.z-e.z,q=Math.hypot(ox,oz);if(q<15&&q>.1){const f=(ox*Math.sin(e.h)-oz*Math.cos(e.h))*(sp<0?-1:1)/q;if(f>.75){sp*=clamp((q-8)/7,0,1);if(Math.abs(sp)<.1){e.stk=(e.stk||0)+dt;if(e.stk>5)sp=1.5;}}}}
  if(wheel&&d<9&&df>1)e.go=0;
 }else if(v.mode!=='travel'){const q=wrap(v.face-e.h);if(Math.abs(q)>.3||e.tn){want=v.face;e.tn=Math.abs(q)>.05;}}
 const ac=(Math.abs(sp)<Math.abs(e.sp)||sp*e.sp<0?3.4:1.35)*dt;e.sp+=clamp(sp-e.sp,-ac,ac);
 const q=wrap(want-e.h),tr=(wheel?clamp(Math.abs(e.sp)*.11,.0,.5):.42)*(1-Math.exp(-Math.abs(q)*5));e.yw=(e.yw||0)+(Math.sign(q)*tr-(e.yw||0))*(1-Math.exp(-dt*3.5));let dh=e.yw*dt;if(Math.abs(dh)>Math.abs(q)&&q*dh>0)dh=q;e.h+=dh;
 e.x+=Math.sin(e.h)*e.sp*dt;e.z-=Math.cos(e.h)*e.sp*dt;e.mv=Math.abs(e.sp)*dt;e.st=Math.abs(e.sp)>.3?3:0;
}
